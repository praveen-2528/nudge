import type { CandidateCategory, ExamGrade, ExamLanguage } from './types'

export interface GradeSpec {
  id: ExamGrade
  label: string
  shortLabel: string
  wpm: number
  dictationMinutes: number
  standardWords: number
  transcriptionMinutes: Record<ExamLanguage, number>
  readingMinutes: number
}

export const GRADE_SPECS: Record<ExamGrade, GradeSpec> = {
  'grade-d': {
    id: 'grade-d',
    label: 'Grade D (80 WPM)',
    shortLabel: 'Grade D',
    wpm: 80,
    dictationMinutes: 10,
    standardWords: 800,
    transcriptionMinutes: {
      en: 50,
      hi: 65,
    },
    readingMinutes: 10,
  },
  'grade-c': {
    id: 'grade-c',
    label: 'Grade C (100 WPM)',
    shortLabel: 'Grade C',
    wpm: 100,
    dictationMinutes: 10,
    standardWords: 1000,
    transcriptionMinutes: {
      en: 40,
      hi: 55,
    },
    readingMinutes: 10,
  },
}

export const CANDIDATE_CATEGORIES: { id: CandidateCategory; label: string }[] = [
  { id: 'UR', label: 'UR (General / Unreserved)' },
  { id: 'OBC', label: 'OBC' },
  { id: 'EWS', label: 'EWS' },
  { id: 'SC', label: 'SC' },
  { id: 'ST', label: 'ST' },
  { id: 'ESM', label: 'ESM (Ex-Servicemen)' },
  { id: 'PwBD', label: 'PwBD (Persons with Benchmark Disabilities)' },
]

/**
 * Official SSC Stenographer permissible error thresholds (%).
 * Grade D: UR 7%, all reserved/PwBD 10%
 * Grade C: UR 5%, OBC/EWS/SC/ST/ESM 7%, PwBD 10%
 */
export function getPermissibleErrorPercent(
  grade: ExamGrade,
  category: CandidateCategory,
): number {
  if (grade === 'grade-d') {
    return category === 'UR' ? 7 : 10
  }
  if (category === 'UR') return 5
  if (category === 'PwBD') return 10
  return 7
}

export type TranscriptionTimerMode = 'ssc-proportional' | 'ssc-full' | 'custom'

/**
 * Computes transcription duration in seconds.
 * In 'ssc-proportional' mode, scales official transcription time linearly
 * with word count (e.g. 50 min / 800 words = 3.75 s/word for Grade D English),
 * clamped to a sensible minimum of 60 seconds for short practice snippets.
 */
export function computeTranscriptionSeconds(
  wordCount: number,
  grade: ExamGrade,
  language: ExamLanguage,
  mode: TranscriptionTimerMode,
  customMinutes = 15,
): number {
  const spec = GRADE_SPECS[grade]
  const fullSeconds = spec.transcriptionMinutes[language] * 60

  if (mode === 'ssc-full') {
    return fullSeconds
  }
  if (mode === 'custom') {
    return Math.max(30, Math.round(customMinutes * 60))
  }

  const secondsPerWord = fullSeconds / spec.standardWords
  return Math.max(60, Math.round(Math.max(1, wordCount) * secondsPerWord))
}

export function roundToTwoDecimals(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}
