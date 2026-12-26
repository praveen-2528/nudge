import { numbersMatch, parseSingleNumericToken, parseWordNumberTokens } from './numbers'
import type { EvaluationOptions, ParsedToken } from './types'
import { pairAlignmentCost } from './wordClassifier'

export interface SpanMatchCandidate {
  spanLen: number
  kind: 'number' | 'compound'
  valueKey: string
  reason: string
}

export interface AlignedOp {
  type: 'pair' | 'phrase_pair' | 'omission' | 'addition'
  masterStart: number
  masterLen: number
  typedStart: number
  typedLen: number
  phraseReason?: string
}

const MAX_PHRASE_SPAN = 6

/**
 * Precomputes multi-token phrase candidates (e.g. "twenty five" -> "25",
 * "per cent" -> "percent", "co operation" -> "co-operation") starting at each token index.
 */
function buildPhraseCandidates(tokens: ParsedToken[]): SpanMatchCandidate[][] {
  const result: SpanMatchCandidate[][] = Array.from(
    { length: tokens.length },
    () => [],
  )

  for (let i = 0; i < tokens.length; i++) {
    const maxLen = Math.min(MAX_PHRASE_SPAN, tokens.length - i)
    const sliceWords: string[] = []

    for (let len = 1; len <= maxLen; len++) {
      sliceWords.push(tokens[i + len - 1].coreLower)
      if (len === 1) continue

      const numVal = parseWordNumberTokens(sliceWords)
      if (numVal) {
        result[i].push({
          spanLen: len,
          kind: 'number',
          valueKey: `${numVal.kind}:${numVal.value}`,
          reason: 'SSC permits numbers in numerals or words',
        })
      }

      if (len <= 3) {
        const joined = sliceWords.join('')
        const hyphenated = sliceWords.join('-')
        if (joined === 'percent') {
          result[i].push({
            spanLen: len,
            kind: 'compound',
            valueKey: 'compound:percent',
            reason: 'Acceptable variant ("per cent" / "percent")',
          })
        } else if (joined === 'allright') {
          result[i].push({
            spanLen: len,
            kind: 'compound',
            valueKey: 'compound:alright',
            reason: 'Acceptable variant ("all right" / "alright")',
          })
        } else {
          result[i].push({
            spanLen: len,
            kind: 'compound',
            valueKey: `hyphen:${hyphenated}`,
            reason: 'Acceptable compound / hyphenation form',
          })
        }
      }
    }
  }

  return result
}

function singleTokenSpanKey(token: ParsedToken): string[] {
  const keys: string[] = []
  const numVal = parseSingleNumericToken(token.coreLower)
  if (numVal) {
    keys.push(`${numVal.kind}:${numVal.value}`)
  }
  if (token.coreLower === 'percent') {
    keys.push('compound:percent')
  }
  if (token.coreLower === 'alright') {
    keys.push('compound:alright')
  }
  if (token.coreLower.includes('-')) {
    keys.push(`hyphen:${token.coreLower}`)
  }
  return keys
}

export function alignTokens(
  master: ParsedToken[],
  typed: ParsedToken[],
  options: Pick<EvaluationOptions, 'acceptUsUkVariants'>,
): AlignedOp[] {
  const M = master.length
  const T = typed.length

  if (M === 0 && T === 0) return []
  if (M === 0) {
    return typed.map((_, j) => ({
      type: 'addition',
      masterStart: 0,
      masterLen: 0,
      typedStart: j,
      typedLen: 1,
    }))
  }
  if (T === 0) {
    return master.map((_, i) => ({
      type: 'omission',
      masterStart: i,
      masterLen: 1,
      typedStart: 0,
      typedLen: 0,
    }))
  }

  const masterPhraseCands = buildPhraseCandidates(master)
  const typedPhraseCands = buildPhraseCandidates(typed)
  const masterSingleKeys = master.map(singleTokenSpanKey)
  const typedSingleKeys = typed.map(singleTokenSpanKey)

  // Fast lookup sets for single-token span keys to avoid array allocation/scans in DP loop
  const masterHasSingleKey = masterSingleKeys.map((arr) => arr.length > 0)
  const typedSingleKeySet = typedSingleKeys.map((arr) =>
    arr.length > 0 ? new Set(arr) : null,
  )
  const masterSingleKeySet = masterSingleKeys.map((arr) =>
    arr.length > 0 ? new Set(arr) : null,
  )
  const typedHasSingleKey = typedSingleKeys.map((arr) => arr.length > 0)

  // Precompute 2-word spoken numbers for fast 2:2 numeric phrase checks
  const masterTwoWordNum = master.map((_, i) =>
    i + 1 < M
      ? parseWordNumberTokens([master[i].coreLower, master[i + 1].coreLower])
      : null,
  )
  const typedTwoWordNum = typed.map((_, j) =>
    j + 1 < T
      ? parseWordNumberTokens([typed[j].coreLower, typed[j + 1].coreLower])
      : null,
  )

  // Memoize pair alignment costs by (mCoreLower, tCoreLower, flags) for O(1) repeats
  const pairCostCache = new Map<string, number>()
  const getPairCost = (mTok: ParsedToken, tTok: ParsedToken): number => {
    if (mTok.coreLower === tTok.coreLower && !(tTok.isAllCaps && !mTok.isAllCaps)) {
      let cost = 0
      if (mTok.core !== tTok.core) cost += 0.02
      if (mTok.sentenceEndPunct !== tTok.sentenceEndPunct) cost += 0.02
      return cost
    }
    const cacheKey = `${mTok.coreLower}\u0000${tTok.coreLower}\u0000${mTok.isAllCaps ? 1 : 0}${tTok.isAllCaps ? 1 : 0}`
    let base = pairCostCache.get(cacheKey)
    if (base === undefined) {
      base = pairAlignmentCost(mTok, tTok, options)
      pairCostCache.set(cacheKey, base)
    }
    return base
  }

  // Use banded DP for large passages (> 400 tokens) to guarantee fast evaluation
  const useBand = M * T > 160_000
  const halfBand = useBand ? Math.max(120, Math.abs(M - T) + 80) : T + 1

  const cols = T + 1
  const dp = new Float64Array((M + 1) * cols)
  const action = new Uint8Array((M + 1) * cols)
  dp.fill(Infinity)
  dp[0] = 0

  for (let i = 0; i <= M; i++) {
    const rowBase = i * cols
    const centerJ = useBand ? Math.round((i * T) / M) : 0
    const jMin = useBand ? Math.max(0, centerJ - halfBand) : 0
    const jMax = useBand ? Math.min(T, centerJ + halfBand) : T

    for (let j = jMin; j <= jMax; j++) {
      const cur = dp[rowBase + j]
      if (!Number.isFinite(cur)) continue

      // Transition: Omit master[i]
      if (i < M) {
        const nextIdx = (i + 1) * cols + j
        const nextCost = cur + 1.0
        if (nextCost < dp[nextIdx]) {
          dp[nextIdx] = nextCost
          action[nextIdx] = 1
        }
      }

      // Transition: Add typed[j] (tiny tie-breaker 0.99 when adjacent duplicate so repetitions don't shift neighboring words)
      if (j < T) {
        const nextIdx = rowBase + (j + 1)
        const isAdjacentDuplicate =
          (j > 0 && typed[j].coreLower === typed[j - 1].coreLower) ||
          (j + 1 < T && typed[j].coreLower === typed[j + 1].coreLower)
        const nextCost = cur + (isAdjacentDuplicate ? 0.99 : 1.0)
        if (nextCost < dp[nextIdx]) {
          dp[nextIdx] = nextCost
          action[nextIdx] = 2
        }
      }

      // Transition: 1:1 pair (master[i], typed[j])
      if (i < M && j < T) {
        const nextIdx = (i + 1) * cols + (j + 1)
        const nextCost = cur + getPairCost(master[i], typed[j])
        if (nextCost < dp[nextIdx]) {
          dp[nextIdx] = nextCost
          action[nextIdx] = 3
        }
      }

      // Transition: master multi-word phrase <-> single typed token
      if (i < M && j < T && typedHasSingleKey[j] && masterPhraseCands[i].length > 0) {
        const tSet = typedSingleKeySet[j]!
        for (const cand of masterPhraseCands[i]) {
          if (i + cand.spanLen <= M && tSet.has(cand.valueKey)) {
            const nextIdx = (i + cand.spanLen) * cols + (j + 1)
            const nextCost = cur + 0.04
            if (nextCost < dp[nextIdx]) {
              dp[nextIdx] = nextCost
              action[nextIdx] = 10 + cand.spanLen
            }
          }
        }
      }

      // Transition: single master token <-> typed multi-word phrase
      if (i < M && j < T && masterHasSingleKey[i] && typedPhraseCands[j].length > 0) {
        const mSet = masterSingleKeySet[i]!
        for (const cand of typedPhraseCands[j]) {
          if (j + cand.spanLen <= T && mSet.has(cand.valueKey)) {
            const nextIdx = (i + 1) * cols + (j + cand.spanLen)
            const nextCost = cur + 0.04
            if (nextCost < dp[nextIdx]) {
              dp[nextIdx] = nextCost
              action[nextIdx] = 20 + cand.spanLen
            }
          }
        }
      }

      // Transition: 2-word spoken number vs 2-word spoken number
      const mPair = i + 1 < M ? masterTwoWordNum[i] : null
      const tPair = j + 1 < T ? typedTwoWordNum[j] : null
      if (mPair && tPair && numbersMatch(mPair, tPair)) {
        const nextIdx = (i + 2) * cols + (j + 2)
        const nextCost = cur + 0.04
        if (nextCost < dp[nextIdx]) {
          dp[nextIdx] = nextCost
          action[nextIdx] = 32
        }
      }
    }
  }

  // Reconstruct ops backwards
  const ops: AlignedOp[] = []
  let i = M
  let j = T
  while (i > 0 || j > 0) {
    const code = action[i * cols + j]
    if (code === 1) {
      i -= 1
      ops.push({
        type: 'omission',
        masterStart: i,
        masterLen: 1,
        typedStart: j,
        typedLen: 0,
      })
    } else if (code === 2) {
      j -= 1
      ops.push({
        type: 'addition',
        masterStart: i,
        masterLen: 0,
        typedStart: j,
        typedLen: 1,
      })
    } else if (code === 3) {
      i -= 1
      j -= 1
      ops.push({
        type: 'pair',
        masterStart: i,
        masterLen: 1,
        typedStart: j,
        typedLen: 1,
      })
    } else if (code >= 10 && code < 20) {
      const len = code - 10
      i -= len
      j -= 1
      const cand = masterPhraseCands[i].find((c) => c.spanLen === len)
      ops.push({
        type: 'phrase_pair',
        masterStart: i,
        masterLen: len,
        typedStart: j,
        typedLen: 1,
        phraseReason: cand?.reason ?? 'Equivalent phrase variation',
      })
    } else if (code >= 20 && code < 30) {
      const len = code - 20
      i -= 1
      j -= len
      const cand = typedPhraseCands[j].find((c) => c.spanLen === len)
      ops.push({
        type: 'phrase_pair',
        masterStart: i,
        masterLen: 1,
        typedStart: j,
        typedLen: len,
        phraseReason: cand?.reason ?? 'Equivalent phrase variation',
      })
    } else if (code === 32) {
      i -= 2
      j -= 2
      ops.push({
        type: 'phrase_pair',
        masterStart: i,
        masterLen: 2,
        typedStart: j,
        typedLen: 2,
        phraseReason: 'Equivalent numeric expression',
      })
    } else {
      if (i > 0) {
        i -= 1
        ops.push({
          type: 'omission',
          masterStart: i,
          masterLen: 1,
          typedStart: j,
          typedLen: 0,
        })
      } else {
        j -= 1
        ops.push({
          type: 'addition',
          masterStart: i,
          masterLen: 0,
          typedStart: j,
          typedLen: 1,
        })
      }
    }
  }

  ops.reverse()
  return ops
}
