import {
  ABBREVIATION_PAIRS,
  ACCEPTABLE_EQUIVALENT_GROUPS,
  COMMON_ENGLISH_WORDS,
  CONFUSABLE_GROUPS,
  IRREGULAR_PLURALS,
  NON_PLURAL_S_WORDS,
  UK_US_PAIRS,
} from './dictionaries'
import { numbersMatch, parseSingleNumericToken } from './numbers'
import type { EvaluationOptions, ParsedToken } from './types'

// Build fast lookup indexes once at module load
const acceptableMap = new Map<string, number>()
ACCEPTABLE_EQUIVALENT_GROUPS.forEach((group, idx) => {
  for (const item of group) {
    acceptableMap.set(normalizeEquivalentKey(item), idx)
  }
})

const abbrevPairsSet = new Set<string>()
for (const [abbr, expansions] of ABBREVIATION_PAIRS) {
  for (const exp of expansions) {
    abbrevPairsSet.add(`${abbr}::${exp}`)
    abbrevPairsSet.add(`${exp}::${abbr}`)
  }
}

const ukUsSet = new Set<string>()
for (const [uk, us] of UK_US_PAIRS) {
  ukUsSet.add(`${uk}::${us}`)
  ukUsSet.add(`${us}::${uk}`)
}

const irregularPluralSet = new Set<string>()
for (const [sing, plur] of IRREGULAR_PLURALS) {
  irregularPluralSet.add(`${sing}::${plur}`)
  irregularPluralSet.add(`${plur}::${sing}`)
}

const confusableMap = new Map<string, Set<string>>()
for (const group of CONFUSABLE_GROUPS) {
  for (const word of group) {
    let set = confusableMap.get(word)
    if (!set) {
      set = new Set<string>()
      confusableMap.set(word, set)
    }
    for (const other of group) {
      if (other !== word) set.add(other)
    }
  }
}

function normalizeEquivalentKey(word: string): string {
  return word.toLowerCase().replace(/['’.]/g, '')
}

export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length
  const n = b.length
  if (m === 0) return n
  if (n === 0) return m

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0),
  )

  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let best = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      )
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        best = Math.min(best, dp[i - 2][j - 2] + 1)
      }
      dp[i][j] = best
    }
  }

  return dp[m][n]
}

export function isAcceptableWordVariation(
  masterLower: string,
  typedLower: string,
  acceptUsUkVariants: boolean,
): { matched: boolean; reason?: string } {
  if (masterLower === typedLower) return { matched: false }

  // 1. Honorifics / SSC acceptable equivalents (e.g., Honourable <-> Hon'ble <-> Hon.)
  const mKey = normalizeEquivalentKey(masterLower)
  const tKey = normalizeEquivalentKey(typedLower)
  const mGroup = acceptableMap.get(mKey)
  if (mGroup !== undefined && mGroup === acceptableMap.get(tKey)) {
    return {
      matched: true,
      reason: 'SSC-accepted honorific/standard variation',
    }
  }

  // 2. Hyphenated vs unhyphenated identical letters (e.g. co-operation <-> cooperation)
  if (
    masterLower.includes('-') !== typedLower.includes('-') &&
    masterLower.replace(/-/g, '') === typedLower.replace(/-/g, '')
  ) {
    return {
      matched: true,
      reason: 'Acceptable hyphenation variation',
    }
  }

  // 3. Number digits <-> number words (e.g. 50 <-> fifty, 1st <-> first, 1,000 <-> 1000)
  const mNum = parseSingleNumericToken(masterLower)
  const tNum = parseSingleNumericToken(typedLower)
  if (numbersMatch(mNum, tNum)) {
    return {
      matched: true,
      reason: 'SSC permits numbers in numerals or words',
    }
  }

  // 4. Optional UK/US variants
  if (acceptUsUkVariants && ukUsSet.has(`${masterLower}::${typedLower}`)) {
    return {
      matched: true,
      reason: 'Accepted British/American spelling variant',
    }
  }

  return { matched: false }
}

export function isAbbreviationMismatch(
  masterLower: string,
  typedLower: string,
): boolean {
  const m = masterLower.replace(/\.$/, '')
  const t = typedLower.replace(/\.$/, '')
  return abbrevPairsSet.has(`${m}::${t}`)
}

export function isSingularPluralPair(a: string, b: string): boolean {
  if (a === b) return false
  if (irregularPluralSet.has(`${a}::${b}`)) return true

  const [shorter, longer] = a.length <= b.length ? [a, b] : [b, a]
  if (shorter.length < 3) return false
  if (NON_PLURAL_S_WORDS.has(shorter) && !longer.startsWith(shorter + 'es')) {
    return false
  }

  // regular +s
  if (
    longer === `${shorter}s` &&
    !shorter.endsWith('s') &&
    !NON_PLURAL_S_WORDS.has(longer)
  ) {
    return true
  }

  // regular +es (boxes, classes, branches, dishes, potatoes)
  if (longer === `${shorter}es`) return true

  // -y -> -ies (policy -> policies)
  if (
    shorter.endsWith('y') &&
    shorter.length >= 3 &&
    longer === `${shorter.slice(0, -1)}ies`
  ) {
    return true
  }

  // -f / -fe -> -ves (knife -> knives, leaf -> leaves)
  if (shorter.endsWith('f') && longer === `${shorter.slice(0, -1)}ves`) {
    return true
  }
  if (shorter.endsWith('fe') && longer === `${shorter.slice(0, -2)}ves`) {
    return true
  }

  return false
}

export function isApostropheOnlyDifference(
  masterLower: string,
  typedLower: string,
): boolean {
  if (masterLower === typedLower) return false
  if (!masterLower.includes("'") && !typedLower.includes("'")) return false
  return masterLower.replace(/'/g, '') === typedLower.replace(/'/g, '')
}

export function isLikelySpellingMistake(
  masterLower: string,
  typedLower: string,
): boolean {
  if (masterLower === typedLower) return false

  // Known confusable pair (e.g. affect/effect, form/from, there/their) -> Substitution
  if (confusableMap.get(masterLower)?.has(typedLower)) {
    return false
  }

  // If the typed word is itself a valid distinct common English word, treat as Substitution
  // (except non-letter / UK-US handled elsewhere)
  if (COMMON_ENGLISH_WORDS.has(typedLower)) {
    return false
  }

  const maxLen = Math.max(masterLower.length, typedLower.length)
  if (maxLen <= 2) return false

  // Numbers shouldn't be treated as spelling typos (15 vs 50 is a Substitution!)
  if (/^\d/.test(masterLower) || /^\d/.test(typedLower)) {
    return false
  }

  const dist = damerauLevenshtein(masterLower, typedLower)
  const similarity = 1 - dist / maxLen

  if (maxLen <= 4) {
    return dist === 1 && (masterLower[0] === typedLower[0] || similarity >= 0.66)
  }
  if (maxLen <= 7) {
    return dist <= 2 && similarity >= 0.65
  }
  return dist <= 3 && similarity >= 0.65
}

export type WordMatchClassification =
  | { kind: 'exact' }
  | { kind: 'acceptable'; reason: string }
  | { kind: 'all_caps' }
  | { kind: 'abbreviation' }
  | { kind: 'singular_plural' }
  | { kind: 'apostrophe' }
  | { kind: 'spelling' }
  | { kind: 'substitution' }

export function classifyWordPair(
  master: ParsedToken,
  typed: ParsedToken,
  options: Pick<EvaluationOptions, 'acceptUsUkVariants'>,
): WordMatchClassification {
  const m = master.coreLower
  const t = typed.coreLower

  // 1. ALL CAPS error (e.g. typing "GOVERNMENT" instead of "Government")
  if (typed.isAllCaps && !master.isAllCaps && m === t) {
    return { kind: 'all_caps' }
  }

  // 2. Exact lowercase match (case & punctuation handled separately)
  if (m === t) {
    return { kind: 'exact' }
  }

  // 3. Acceptable SSC variations (numbers <-> words, Hon'ble, hyphenation, optional US/UK)
  const acceptable = isAcceptableWordVariation(m, t, options.acceptUsUkVariants)
  if (acceptable.matched) {
    return { kind: 'acceptable', reason: acceptable.reason! }
  }

  // 4. Unauthorized abbreviations / expansions (Full mistake 1.0)
  if (isAbbreviationMismatch(m, t)) {
    return { kind: 'abbreviation' }
  }

  // 5. ALL CAPS on a non-exact word still flags ALL CAPS or Substitution cleanly
  if (typed.isAllCaps && !master.isAllCaps) {
    return { kind: 'all_caps' }
  }

  // 6. Singular / Plural slip (Half mistake 0.5)
  if (isSingularPluralPair(m, t)) {
    return { kind: 'singular_plural' }
  }

  // 7. Apostrophe-only difference (e.g., India's -> Indias, don't -> dont) (Half mistake 0.5)
  if (isApostropheOnlyDifference(m, t)) {
    return { kind: 'apostrophe' }
  }

  // 8. Spelling mistake vs Full substitution
  if (isLikelySpellingMistake(m, t)) {
    return { kind: 'spelling' }
  }

  return { kind: 'substitution' }
}

/**
 * Alignment score used inside DP to pick the most natural token pairing.
 * Lower cost = stronger preference.
 */
export function pairAlignmentCost(
  master: ParsedToken,
  typed: ParsedToken,
  options: Pick<EvaluationOptions, 'acceptUsUkVariants'>,
): number {
  const cls = classifyWordPair(master, typed, options)
  switch (cls.kind) {
    case 'exact': {
      // Tiny tie-breaker when capitalization & punctuation match identically
      let cost = 0
      if (master.core !== typed.core) cost += 0.02
      if (master.sentenceEndPunct !== typed.sentenceEndPunct) cost += 0.02
      return cost
    }
    case 'acceptable':
      return 0.05
    case 'apostrophe':
    case 'singular_plural':
      return 0.35
    case 'spelling':
      return 0.45
    case 'all_caps':
    case 'abbreviation':
      return 0.85
    case 'substitution':
      // Strictly < 2.0 (omission + addition) so 1-for-1 word mismatch aligns as substitution
      return 1.25
  }
}
