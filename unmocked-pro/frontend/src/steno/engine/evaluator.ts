import { alignTokens } from './aligner'
import { stripDictationMarkup } from '../dictation/symbolParser'
import {
  CANDIDATE_CATEGORIES,
  getPermissibleErrorPercent,
  GRADE_SPECS,
  roundToTwoDecimals,
} from './sscConstants'
import { tokenizePassage } from './tokenizer'
import type {
  AlignedSegment,
  CategoryVerdict,
  ErrorCategory,
  ErrorItem,
  EvaluationOptions,
  EvaluationResult,
  ExamGrade,
  ParsedToken,
} from './types'
import { classifyWordPair } from './wordClassifier'

function createEmptyCategoryCounts(): Record<ErrorCategory, number> {
  return {
    omission: 0,
    leftover: 0,
    addition: 0,
    repetition: 0,
    substitution: 0,
    incomplete: 0,
    abbreviation: 0,
    all_caps: 0,
    spelling: 0,
    singular_plural: 0,
    capitalization: 0,
    punctuation: 0,
    acceptable_variation: 0,
    info_punctuation: 0,
  }
}

function startsWithUpper(word: string): boolean {
  if (!word) return false
  const ch = word[0]
  return ch !== ch.toLowerCase() && ch === ch.toUpperCase()
}

function startsWithLower(word: string): boolean {
  if (!word) return false
  const ch = word[0]
  return ch !== ch.toUpperCase() && ch === ch.toLowerCase()
}

function buildVerdict(
  grade: ExamGrade,
  categoryLabel: string,
  maxAllowedPercent: number,
  errorPercentage: number,
): CategoryVerdict {
  const marginPercent = roundToTwoDecimals(maxAllowedPercent - errorPercentage)
  return {
    grade,
    categoryLabel,
    maxAllowedPercent,
    qualified: errorPercentage <= maxAllowedPercent,
    marginPercent,
  }
}

/**
 * Evaluates a user's transcription against the Master Passage according to
 * official SSC Stenographer Skill Test (Grade C & Grade D) evaluation guidelines.
 */
export function evaluateTranscription(
  masterText: string,
  typedText: string,
  options: EvaluationOptions,
): EvaluationResult {
  const masterTokens = tokenizePassage(stripDictationMarkup(masterText))
  const typedTokens = tokenizePassage(typedText)
  const ops = alignTokens(masterTokens, typedTokens, options)

  const countsByCategory = createEmptyCategoryCounts()
  const errors: ErrorItem[] = []
  const segments: AlignedSegment[] = []
  const seenSpellingKeys = new Set<string>()

  let errorCounter = 0
  const nextId = () => `err-${++errorCounter}`

  // Identify trailing unmatched master tokens when time expired (Left-over matter)
  let lastTypedOpIndex = -1
  for (let k = ops.length - 1; k >= 0; k--) {
    if (ops[k].typedLen > 0) {
      lastTypedOpIndex = k
      break
    }
  }

  let correctWordCount = 0

  for (let opIdx = 0; opIdx < ops.length; opIdx++) {
    const op = ops[opIdx]

    if (op.type === 'omission') {
      const mTok = masterTokens[op.masterStart]
      const isLeftover = Boolean(options.timedOut) && opIdx > lastTypedOpIndex
      const cat: ErrorCategory = isLeftover ? 'leftover' : 'omission'
      const item: ErrorItem = {
        id: nextId(),
        severity: 'full',
        category: cat,
        penalty: 1.0,
        masterText: mTok.raw,
        typedText: '—',
        masterIndex: mTok.index,
        typedIndex: null,
        explanation: isLeftover
          ? `Left-over untyped word "${mTok.core}" when timer ended`
          : `Omitted dictated word "${mTok.core}"`,
      }
      countsByCategory[cat] += 1
      errors.push(item)
      segments.push({
        kind: 'omission',
        masterToken: mTok,
        typedToken: null,
        displayMaster: mTok.raw,
        displayTyped: '',
        errors: [item],
      })
      continue
    }

    if (op.type === 'addition') {
      const tTok = typedTokens[op.typedStart]
      const prevTyped = op.typedStart > 0 ? typedTokens[op.typedStart - 1] : null
      const nextTyped =
        op.typedStart + 1 < typedTokens.length
          ? typedTokens[op.typedStart + 1]
          : null

      const isRepetition =
        (prevTyped && prevTyped.coreLower === tTok.coreLower) ||
        (nextTyped && nextTyped.coreLower === tTok.coreLower)

      const cat: ErrorCategory = isRepetition ? 'repetition' : 'addition'
      const item: ErrorItem = {
        id: nextId(),
        severity: 'full',
        category: cat,
        penalty: 1.0,
        masterText: '—',
        typedText: tTok.raw,
        masterIndex: null,
        typedIndex: tTok.index,
        explanation: isRepetition
          ? `Repeated word "${tTok.core}"`
          : `Added extra word "${tTok.core}" not in master passage`,
      }
      countsByCategory[cat] += 1
      errors.push(item)
      segments.push({
        kind: 'addition',
        masterToken: null,
        typedToken: tTok,
        displayMaster: '',
        displayTyped: tTok.raw,
        errors: [item],
      })
      continue
    }

    if (op.type === 'phrase_pair') {
      const mSlice = masterTokens.slice(op.masterStart, op.masterStart + op.masterLen)
      const tSlice = typedTokens.slice(op.typedStart, op.typedStart + op.typedLen)
      const mRaw = mSlice.map((t) => t.raw).join(' ')
      const tRaw = tSlice.map((t) => t.raw).join(' ')
      const segErrors: ErrorItem[] = []

      const acceptItem: ErrorItem = {
        id: nextId(),
        severity: 'acceptable',
        category: 'acceptable_variation',
        penalty: 0,
        masterText: mRaw,
        typedText: tRaw,
        masterIndex: mSlice[0].index,
        typedIndex: tSlice[0].index,
        explanation: op.phraseReason ?? 'Acceptable SSC expression equivalent',
      }
      countsByCategory.acceptable_variation += 1
      segErrors.push(acceptItem)

      // Check capitalization on non-numeric acceptable phrases (e.g. "All right" vs "alright")
      const mFirst = mSlice[0]
      const tFirst = tSlice[0]
      if (
        mFirst.hasLetters &&
        tFirst.hasLetters &&
        !mFirst.isNumericToken &&
        !tFirst.isNumericToken
      ) {
        if (startsWithUpper(mFirst.core) && startsWithLower(tFirst.core)) {
          const capItem: ErrorItem = {
            id: nextId(),
            severity: 'half',
            category: 'capitalization',
            penalty: 0.5,
            masterText: mFirst.raw,
            typedText: tFirst.raw,
            masterIndex: mFirst.index,
            typedIndex: tFirst.index,
            explanation: mFirst.isSentenceStart
              ? `Small letter at start of sentence ("${tFirst.core}" instead of "${mFirst.core}")`
              : `Missing capital letter on "${mFirst.core}"`,
          }
          countsByCategory.capitalization += 1
          errors.push(capItem)
          segErrors.push(capItem)
        } else if (startsWithLower(mFirst.core) && startsWithUpper(tFirst.core)) {
          const capItem: ErrorItem = {
            id: nextId(),
            severity: 'half',
            category: 'capitalization',
            penalty: 0.5,
            masterText: mFirst.raw,
            typedText: tFirst.raw,
            masterIndex: mFirst.index,
            typedIndex: tFirst.index,
            explanation: `Unnecessary capital letter on "${tFirst.core}" (expected "${mFirst.core}")`,
          }
          countsByCategory.capitalization += 1
          errors.push(capItem)
          segErrors.push(capItem)
        }
      }

      // Check sentence-end punctuation on the last token of each span
      const mLast = mSlice[mSlice.length - 1]
      const tLast = tSlice[tSlice.length - 1]
      const punctItem = evaluatePunctuation(
        mLast,
        tLast,
        options,
        nextId,
        countsByCategory,
      )
      if (punctItem) {
        if (punctItem.penalty > 0) errors.push(punctItem)
        segErrors.push(punctItem)
      }

      correctWordCount += op.masterLen
      segments.push({
        kind: segErrors.some((e) => e.severity === 'half') ? 'half' : 'acceptable',
        masterToken: mSlice[0],
        typedToken: tSlice[0],
        masterSpanEnd: mLast.index,
        typedSpanEnd: tLast.index,
        displayMaster: mRaw,
        displayTyped: tRaw,
        errors: segErrors,
      })
      continue
    }

    // Standard 1:1 token pair
    const mTok = masterTokens[op.masterStart]
    const tTok = typedTokens[op.typedStart]
    const segErrors: ErrorItem[] = []

    // Special check for Incomplete Word on timeout (last typed token cut off mid-word)
    const isLastTypedToken = tTok.index === typedTokens.length - 1
    const isIncompleteTimeoutWord =
      Boolean(options.timedOut) &&
      isLastTypedToken &&
      tTok.coreLower.length >= 2 &&
      tTok.coreLower.length < mTok.coreLower.length &&
      mTok.coreLower.startsWith(tTok.coreLower)

    if (isIncompleteTimeoutWord) {
      const item: ErrorItem = {
        id: nextId(),
        severity: 'full',
        category: 'incomplete',
        penalty: 1.0,
        masterText: mTok.raw,
        typedText: tTok.raw,
        masterIndex: mTok.index,
        typedIndex: tTok.index,
        explanation: `Incomplete word "${tTok.core}" for "${mTok.core}" when time expired`,
      }
      countsByCategory.incomplete += 1
      errors.push(item)
      segErrors.push(item)
      segments.push({
        kind: 'full',
        masterToken: mTok,
        typedToken: tTok,
        displayMaster: mTok.raw,
        displayTyped: tTok.raw,
        errors: segErrors,
      })
      continue
    }

    const cls = classifyWordPair(mTok, tTok, options)
    let wordPenaltyCounted = false

    switch (cls.kind) {
      case 'exact': {
        correctWordCount += 1
        break
      }
      case 'acceptable': {
        correctWordCount += 1
        const acceptItem: ErrorItem = {
          id: nextId(),
          severity: 'acceptable',
          category: 'acceptable_variation',
          penalty: 0,
          masterText: mTok.raw,
          typedText: tTok.raw,
          masterIndex: mTok.index,
          typedIndex: tTok.index,
          explanation: cls.reason,
        }
        countsByCategory.acceptable_variation += 1
        segErrors.push(acceptItem)
        break
      }
      case 'all_caps': {
        wordPenaltyCounted = true
        const item: ErrorItem = {
          id: nextId(),
          severity: 'full',
          category: 'all_caps',
          penalty: 1.0,
          masterText: mTok.raw,
          typedText: tTok.raw,
          masterIndex: mTok.index,
          typedIndex: tTok.index,
          explanation: `Word "${tTok.core}" typed entirely in ALL CAPS instead of "${mTok.core}"`,
        }
        countsByCategory.all_caps += 1
        errors.push(item)
        segErrors.push(item)
        break
      }
      case 'abbreviation': {
        wordPenaltyCounted = true
        const item: ErrorItem = {
          id: nextId(),
          severity: 'full',
          category: 'abbreviation',
          penalty: 1.0,
          masterText: mTok.raw,
          typedText: tTok.raw,
          masterIndex: mTok.index,
          typedIndex: tTok.index,
          explanation: `Abbreviation/expansion mismatch ("${tTok.core}" instead of "${mTok.core}")`,
        }
        countsByCategory.abbreviation += 1
        errors.push(item)
        segErrors.push(item)
        break
      }
      case 'substitution': {
        wordPenaltyCounted = true
        const item: ErrorItem = {
          id: nextId(),
          severity: 'full',
          category: 'substitution',
          penalty: 1.0,
          masterText: mTok.raw,
          typedText: tTok.raw,
          masterIndex: mTok.index,
          typedIndex: tTok.index,
          explanation: `Substituted "${mTok.core}" with "${tTok.core}"`,
        }
        countsByCategory.substitution += 1
        errors.push(item)
        segErrors.push(item)
        break
      }
      case 'singular_plural': {
        wordPenaltyCounted = true
        const item: ErrorItem = {
          id: nextId(),
          severity: 'half',
          category: 'singular_plural',
          penalty: 0.5,
          masterText: mTok.raw,
          typedText: tTok.raw,
          masterIndex: mTok.index,
          typedIndex: tTok.index,
          explanation: `Singular/plural mismatch ("${tTok.core}" instead of "${mTok.core}")`,
        }
        countsByCategory.singular_plural += 1
        errors.push(item)
        segErrors.push(item)
        break
      }
      case 'apostrophe': {
        wordPenaltyCounted = true
        const item: ErrorItem = {
          id: nextId(),
          severity: 'half',
          category: 'punctuation',
          penalty: 0.5,
          masterText: mTok.raw,
          typedText: tTok.raw,
          masterIndex: mTok.index,
          typedIndex: tTok.index,
          explanation: `Apostrophe omission/slip ("${tTok.core}" vs "${mTok.core}")`,
        }
        countsByCategory.punctuation += 1
        errors.push(item)
        segErrors.push(item)
        break
      }
      case 'spelling': {
        wordPenaltyCounted = true
        const spellKey = `${mTok.coreLower}::${tTok.coreLower}`
        const isRepeatedMisspelling =
          options.repeatedSpellingCountsOnce && seenSpellingKeys.has(spellKey)
        seenSpellingKeys.add(spellKey)

        if (isRepeatedMisspelling) {
          const infoItem: ErrorItem = {
            id: nextId(),
            severity: 'info',
            category: 'spelling',
            penalty: 0,
            masterText: mTok.raw,
            typedText: tTok.raw,
            masterIndex: mTok.index,
            typedIndex: tTok.index,
            explanation: `Repeated identical spelling slip "${tTok.core}" (counted once under selected rule)`,
          }
          segErrors.push(infoItem)
        } else {
          const item: ErrorItem = {
            id: nextId(),
            severity: 'half',
            category: 'spelling',
            penalty: 0.5,
            masterText: mTok.raw,
            typedText: tTok.raw,
            masterIndex: mTok.index,
            typedIndex: tTok.index,
            explanation: `Spelling mistake: typed "${tTok.core}" for "${mTok.core}"`,
          }
          countsByCategory.spelling += 1
          errors.push(item)
          segErrors.push(item)
        }
        break
      }
    }

    // Capitalization check on exact / spelling / singular_plural / apostrophe pairs
    // (Skip for acceptable number-word conversions like "Fifty" vs "50" and full substitutions)
    const shouldCheckCase =
      cls.kind !== 'acceptable' &&
      cls.kind !== 'all_caps' &&
      cls.kind !== 'abbreviation' &&
      cls.kind !== 'substitution' &&
      mTok.hasLetters &&
      tTok.hasLetters

    if (shouldCheckCase) {
      const mStartsUpper = startsWithUpper(mTok.core)
      const tStartsLower = startsWithLower(tTok.core)
      const mStartsLower = startsWithLower(mTok.core)
      const tStartsUpper = startsWithUpper(tTok.core)

      if (mStartsUpper && tStartsLower) {
        const capReason = mTok.isSentenceStart
          ? `Small letter at start of sentence ("${tTok.core}" instead of "${mTok.core}")`
          : `Missing capital letter on "${mTok.core}"`
        const item: ErrorItem = {
          id: nextId(),
          severity: 'half',
          category: 'capitalization',
          penalty: 0.5,
          masterText: mTok.raw,
          typedText: tTok.raw,
          masterIndex: mTok.index,
          typedIndex: tTok.index,
          explanation: capReason,
        }
        countsByCategory.capitalization += 1
        errors.push(item)
        segErrors.push(item)
      } else if (mStartsLower && tStartsUpper) {
        const item: ErrorItem = {
          id: nextId(),
          severity: 'half',
          category: 'capitalization',
          penalty: 0.5,
          masterText: mTok.raw,
          typedText: tTok.raw,
          masterIndex: mTok.index,
          typedIndex: tTok.index,
          explanation: `Unnecessary capital letter on "${tTok.core}" (expected "${mTok.core}")`,
        }
        countsByCategory.capitalization += 1
        errors.push(item)
        segErrors.push(item)
      }
    }

    // Punctuation check (Full Stops / Sentence Enders & optional minor punctuation)
    if (cls.kind !== 'substitution') {
      const punctItem = evaluatePunctuation(
        mTok,
        tTok,
        options,
        nextId,
        countsByCategory,
        cls.kind === 'acceptable',
      )
      if (punctItem) {
        if (punctItem.penalty > 0) errors.push(punctItem)
        segErrors.push(punctItem)
      }
    }

    let segKind: AlignedSegment['kind'] = 'exact'
    if (segErrors.some((e) => e.severity === 'full')) {
      segKind = 'full'
    } else if (segErrors.some((e) => e.severity === 'half')) {
      segKind = 'half'
    } else if (cls.kind === 'acceptable') {
      segKind = 'acceptable'
    } else if (!wordPenaltyCounted && segErrors.length === 0) {
      segKind = 'exact'
    }

    segments.push({
      kind: segKind,
      masterToken: mTok,
      typedToken: tTok,
      displayMaster: mTok.raw,
      displayTyped: tTok.raw,
      errors: segErrors,
    })
  }

  let fullMistakes = 0
  let halfMistakes = 0
  for (const err of errors) {
    if (err.severity === 'full') fullMistakes += 1
    else if (err.severity === 'half') halfMistakes += 1
  }

  const masterWordCount = masterTokens.length
  const typedWordCount = typedTokens.length
  const totalPenaltyValue = fullMistakes + halfMistakes / 2

  const rawErrorPercentage =
    masterWordCount > 0 ? (totalPenaltyValue * 100) / masterWordCount : 0
  const errorPercentage = roundToTwoDecimals(rawErrorPercentage)
  const accuracyPercentage = roundToTwoDecimals(Math.max(0, 100 - errorPercentage))

  const selectedMaxAllowed = getPermissibleErrorPercent(
    options.grade,
    options.category,
  )
  const selectedCategoryLabel =
    CANDIDATE_CATEGORIES.find((c) => c.id === options.category)?.label ??
    options.category

  const selectedVerdict = buildVerdict(
    options.grade,
    `${GRADE_SPECS[options.grade].shortLabel} — ${selectedCategoryLabel}`,
    selectedMaxAllowed,
    errorPercentage,
  )

  const allVerdicts: CategoryVerdict[] = [
    buildVerdict('grade-d', 'Grade D (80 WPM) — UR / General', 7, errorPercentage),
    buildVerdict('grade-d', 'Grade D (80 WPM) — OBC / EWS / SC / ST / ESM / PwBD', 10, errorPercentage),
    buildVerdict('grade-c', 'Grade C (100 WPM) — UR / General', 5, errorPercentage),
    buildVerdict('grade-c', 'Grade C (100 WPM) — OBC / EWS / SC / ST / ESM', 7, errorPercentage),
    buildVerdict('grade-c', 'Grade C (100 WPM) — PwBD', 10, errorPercentage),
  ]

  const timeUsedSeconds =
    options.timeUsedSeconds !== undefined && options.timeUsedSeconds > 0
      ? options.timeUsedSeconds
      : null
  const allottedTimeSeconds = options.allottedTimeSeconds ?? null

  const grossWpm =
    timeUsedSeconds !== null && timeUsedSeconds > 0
      ? roundToTwoDecimals((typedWordCount * 60) / timeUsedSeconds)
      : null
  const netWpm =
    timeUsedSeconds !== null && timeUsedSeconds > 0
      ? roundToTwoDecimals(
          Math.max(0, ((typedWordCount - totalPenaltyValue) * 60) / timeUsedSeconds),
        )
      : null

  return {
    masterWordCount,
    typedWordCount,
    correctWordCount,
    fullMistakes,
    halfMistakes,
    totalPenaltyValue,
    rawErrorPercentage,
    errorPercentage,
    accuracyPercentage,
    selectedVerdict,
    allVerdicts,
    countsByCategory,
    errors,
    segments,
    grossWpm,
    netWpm,
    timeUsedSeconds,
    allottedTimeSeconds,
    options,
  }
}

function evaluatePunctuation(
  mTok: ParsedToken,
  tTok: ParsedToken,
  options: Pick<EvaluationOptions, 'punctuationStrictness'>,
  nextId: () => string,
  countsByCategory: Record<ErrorCategory, number>,
  ignoreAbbrevDot = false,
): ErrorItem | null {
  // 1. Sentence-ending punctuation (. ? ! ।) — always a Half Mistake in SSC
  if (mTok.sentenceEndPunct !== tTok.sentenceEndPunct) {
    let explanation = ''
    if (mTok.sentenceEndPunct && !tTok.sentenceEndPunct) {
      explanation = `Missing sentence-ending "${mTok.sentenceEndPunct}" after "${mTok.core}"`
    } else if (!mTok.sentenceEndPunct && tTok.sentenceEndPunct) {
      explanation = `Inserted extra "${tTok.sentenceEndPunct}" after "${tTok.core}"`
    } else {
      explanation = `Wrong punctuation "${tTok.sentenceEndPunct}" instead of "${mTok.sentenceEndPunct}" after "${mTok.core}"`
    }
    countsByCategory.punctuation += 1
    return {
      id: nextId(),
      severity: 'half',
      category: 'punctuation',
      penalty: 0.5,
      masterText: mTok.raw,
      typedText: tTok.raw,
      masterIndex: mTok.index,
      typedIndex: tTok.index,
      explanation,
    }
  }

  // 2. Minor punctuation (commas, semicolons, colons, quotes)
  if (mTok.minorPunct !== tTok.minorPunct) {
    if (
      ignoreAbbrevDot &&
      mTok.minorPunct.replace(/\./g, '') === tTok.minorPunct.replace(/\./g, '')
    ) {
      return null
    }
    if (options.punctuationStrictness === 'strict') {
      countsByCategory.punctuation += 1
      return {
        id: nextId(),
        severity: 'half',
        category: 'punctuation',
        penalty: 0.5,
        masterText: mTok.raw,
        typedText: tTok.raw,
        masterIndex: mTok.index,
        typedIndex: tTok.index,
        explanation: `Minor punctuation difference ("${tTok.minorPunct || 'none'}" vs "${mTok.minorPunct || 'none'}")`,
      }
    }
    countsByCategory.info_punctuation += 1
    return {
      id: nextId(),
      severity: 'info',
      category: 'info_punctuation',
      penalty: 0,
      masterText: mTok.raw,
      typedText: tTok.raw,
      masterIndex: mTok.index,
      typedIndex: tTok.index,
      explanation: `Minor punctuation note ("${tTok.minorPunct || 'none'}" vs "${mTok.minorPunct || 'none'}") — 0 penalty in Official SSC mode`,
    }
  }

  return null
}
