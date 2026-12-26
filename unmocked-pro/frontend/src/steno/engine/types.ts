export type ExamGrade = 'grade-d' | 'grade-c'

export type ExamLanguage = 'en' | 'hi'

export type CandidateCategory = 'UR' | 'OBC' | 'EWS' | 'SC' | 'ST' | 'ESM' | 'PwBD'

export type PunctuationStrictness = 'official' | 'strict'

export type ErrorSeverity = 'full' | 'half' | 'acceptable' | 'info'

export type ErrorCategory =
  | 'omission'
  | 'leftover'
  | 'addition'
  | 'repetition'
  | 'substitution'
  | 'incomplete'
  | 'abbreviation'
  | 'all_caps'
  | 'spelling'
  | 'singular_plural'
  | 'capitalization'
  | 'punctuation'
  | 'acceptable_variation'
  | 'info_punctuation'

export interface ParsedToken {
  index: number
  raw: string
  leadingPunct: string
  core: string
  coreLower: string
  trailingPunct: string
  sentenceEndPunct: string // '.', '?', '!' or ''
  minorPunct: string // ',', ';', ':', quotes, etc.
  paragraphIndex: number
  isSentenceStart: boolean
  isAllCaps: boolean
  hasLetters: boolean
  isNumericToken: boolean
}

export interface EvaluationOptions {
  grade: ExamGrade
  language: ExamLanguage
  category: CandidateCategory
  punctuationStrictness: PunctuationStrictness
  repeatedSpellingCountsOnce: boolean
  acceptUsUkVariants: boolean
  timedOut?: boolean
  timeUsedSeconds?: number
  allottedTimeSeconds?: number
}

export interface ErrorItem {
  id: string
  severity: ErrorSeverity
  category: ErrorCategory
  penalty: number
  masterText: string
  typedText: string
  masterIndex: number | null
  typedIndex: number | null
  explanation: string
}

export interface AlignedSegment {
  kind: 'exact' | 'acceptable' | 'half' | 'full' | 'omission' | 'addition'
  masterToken: ParsedToken | null
  typedToken: ParsedToken | null
  masterSpanEnd?: number
  typedSpanEnd?: number
  displayMaster: string
  displayTyped: string
  errors: ErrorItem[]
}

export interface CategoryVerdict {
  grade: ExamGrade
  categoryLabel: string
  maxAllowedPercent: number
  qualified: boolean
  marginPercent: number
}

export interface EvaluationResult {
  masterWordCount: number
  typedWordCount: number
  correctWordCount: number
  fullMistakes: number
  halfMistakes: number
  totalPenaltyValue: number
  rawErrorPercentage: number
  errorPercentage: number
  accuracyPercentage: number
  selectedVerdict: CategoryVerdict
  allVerdicts: CategoryVerdict[]
  countsByCategory: Record<ErrorCategory, number>
  errors: ErrorItem[]
  segments: AlignedSegment[]
  grossWpm: number | null
  netWpm: number | null
  timeUsedSeconds: number | null
  allottedTimeSeconds: number | null
  options: EvaluationOptions
}
