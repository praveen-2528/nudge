import { GRADE_SPECS } from '../engine/sscConstants'
import type { CandidateCategory, ExamGrade, ExamLanguage } from '../engine/types'
import { getSymbolPauseDefaultsMs } from './symbolParser'

export type PassageTopicPresetId =
  | 'parliamentary'
  | 'editorial'
  | 'legal'
  | 'economy'
  | 'administrative'
  | 'custom'

export type PassageDifficulty = 'foundation' | 'ssc-official' | 'challenging'

export interface PassageTopicPreset {
  id: PassageTopicPresetId
  label: string
  description: string
  defaultTopic: string
}

export const PASSAGE_TOPIC_PRESETS: PassageTopicPreset[] = [
  {
    id: 'parliamentary',
    label: 'Parliamentary & Debate',
    description: 'House address, legislative bills, Honourable Speaker & Member interventions',
    defaultTopic: 'Lok Sabha debate on rural infrastructure, youth skilling & agricultural resilience',
  },
  {
    id: 'editorial',
    label: 'Editorial & Current Affairs',
    description: 'National newspaper editorial register, policy analysis & public governance',
    defaultTopic: 'Digital public infrastructure, clean energy transition & cooperative federalism in India',
  },
  {
    id: 'legal',
    label: 'Legal & Judicial Order',
    description: 'High Court / Supreme Court constitutional reasoning & statutory language',
    defaultTopic: 'Constitutional principles of natural justice, speedy trial & tribunal accountability',
  },
  {
    id: 'economy',
    label: 'Economy, Finance & RBI',
    description: 'Monetary policy, inflation, fiscal deficit, banking & MSME credit flows',
    defaultTopic: 'Reserve Bank inflation targeting, MSME formalization & public capital expenditure',
  },
  {
    id: 'administrative',
    label: 'Administrative & Official',
    description: 'Government circulars, committee recommendations & civil service notes',
    defaultTopic: 'Administrative Reforms Commission recommendations on e-governance & grievance redressal',
  },
  {
    id: 'custom',
    label: 'Custom Topic',
    description: 'Specify your own exact subject, ministry, bill or article theme',
    defaultTopic: '',
  },
]

export const DIFFICULTY_OPTIONS: {
  id: PassageDifficulty
  label: string
  promptNote: string
}[] = [
  {
    id: 'foundation',
    label: 'Foundation (Clear Phrases)',
    promptNote: 'Clear sentence structure, familiar high-frequency official vocabulary, moderate clause length (14–20 words per sentence).',
  },
  {
    id: 'ssc-official',
    label: 'Official SSC Standard',
    promptNote: 'Authentic SSC Grade C/D skill test mix of formal parliamentary/editorial phrasing, compound sentences, dates/figures, and standard titles.',
  },
  {
    id: 'challenging',
    label: 'High-Speed Advanced',
    promptNote: 'Dense multi-clause formal prose with nuanced legal/economic terminology, tricky homophones, figures, percentages, and formal transitions.',
  },
]

export interface StenoPromptParams {
  grade: ExamGrade
  category: CandidateCategory
  language: ExamLanguage
  wpm: number
  dictationMinutes: number
  targetWords: number
  transcriptionTimeLabel: string
  topicPresetId: PassageTopicPresetId
  customTopic: string
  difficulty: PassageDifficulty
  includeBreakSymbols: boolean
}

export function resolveTopicDescription(
  presetId: PassageTopicPresetId,
  customTopic: string,
): string {
  const trimmed = customTopic.trim()
  if (presetId === 'custom') {
    return trimmed || 'General Indian Parliamentary, Governance & Economic Affairs'
  }
  const preset = PASSAGE_TOPIC_PRESETS.find((p) => p.id === presetId)
  if (trimmed) {
    return `${preset?.label ?? 'Formal SSC'}: ${trimmed}`
  }
  return preset?.defaultTopic ?? 'Parliamentary debate on national development'
}

export function buildStenoPassagePrompt(params: StenoPromptParams): string {
  const spec = GRADE_SPECS[params.grade]
  const langLabel =
    params.language === 'hi' ? 'Hindi (Devanagari script)' : 'English (Indian Official / British spelling)'
  const topicText = resolveTopicDescription(params.topicPresetId, params.customTopic)
  const diffMeta =
    DIFFICULTY_OPTIONS.find((d) => d.id === params.difficulty) ?? DIFFICULTY_OPTIONS[1]
  const presetMeta =
    PASSAGE_TOPIC_PRESETS.find((p) => p.id === params.topicPresetId) ?? PASSAGE_TOPIC_PRESETS[0]

  const minWords = Math.max(40, params.targetWords - Math.max(15, Math.round(params.targetWords * 0.04)))
  const maxWords = params.targetWords + Math.max(15, Math.round(params.targetWords * 0.04))
  const approxParagraphs = Math.max(2, Math.min(8, Math.round(params.targetWords / 140)))
  const pauseMs = getSymbolPauseDefaultsMs(params.wpm)
  const phraseGapRule =
    params.wpm <= 75
      ? `Every 3–5 words (frequent short phrase gaps so slow ${params.wpm} WPM comes from steady pauses while spoken words stay crisp and natural)`
      : params.wpm <= 90
        ? `Every 4–6 words at natural short phrase boundaries`
        : `Every 5–8 words at natural phrase boundaries so brisk delivery flows cleanly`

  const symbolInstructions = params.includeBreakSymbols
    ? [
        `DICTATION BREAK SYMBOLS & WORD-GROUP GAPS (MANDATORY FOR VOICE ENGINE):`,
        `- Our voice dictator speaks every phrase at a crisp, natural human rate and hits ${params.wpm} WPM by pausing at your markers (${pauseMs.breath}ms for \`|\`, ${pauseMs.clause}ms for \`||\`, ${pauseMs.sentence}ms for \`|||\`, ${pauseMs.paragraph}ms for \`¶\`).`,
        `- Use \`|\` as small breathing gaps between short word groups rather than writing long unbroken stretches:`,
        `  1) \`|\`  -> Short phrase-group gap (${pauseMs.breath}ms): ${phraseGapRule}. NEVER split articles/prepositions/auxiliaries from the word they introduce (never "the |", "of |", "to |", "in |", "is |").`,
        `  2) \`||\` -> Clause break (${pauseMs.clause}ms): right before subordinate conjunctions/transitions such as "which", "but", "because", "however", "whereas", "therefore".`,
        `  3) \`|||\` -> Full sentence end pause (${pauseMs.sentence}ms): right after a sentence-ending full stop (.) or question mark (?).`,
        `  4) \`¶\`  -> Start every new paragraph (after the first) with \`¶ \` on a new double-newline block (${pauseMs.paragraph}ms).`,
        `  5) Optional \`~word~\` for rare/difficult proper nouns or complex figures that should be spoken slightly slower.`,
        params.language === 'en'
          ? `  6) Write abbreviations cleanly as standard words/forms matching how they should be transcribed (avoid hidden bracketed aliases so the listener is never penalized for spelling what they hear).`
          : `  6) Keep Devanagari numerals or Hindi words crisp without English annotations.`,
        `  Example style: "Honourable Speaker Sir, | I rise to place | before this House | the annual report | on rural connectivity, || which demonstrates steady progress | across all districts. |||\\n\\n¶ In the second quarter, | allocations of rupees 500 crore | were disbursed cleanly | without any delay. |||"`,
      ].join('\n')
    : [
        `TEXT FORMATTING:`,
        `- Output clean flowing dictation prose without any pause symbols, bullets, or brackets.`,
        `- Separate the ${approxParagraphs} paragraphs with blank lines (\\n\\n).`,
      ].join('\n')

  return [
    `Act as an official SSC Stenographer Skill Test passage author and senior dictator.`,
    `Generate ONE original, exam-authentic dictation passage tailored to the exact specifications below:`,
    ``,
    `EXAM PARAMETERS:`,
    `- Standard: ${spec.label} (${params.category} error norm)`,
    `- Language: ${langLabel}`,
    `- Dictation Speed: ${params.wpm} WPM`,
    `- Planned Dictation Duration: ${params.dictationMinutes} minute(s)`,
    `- Strict Word Count Target: ${params.targetWords} words (acceptable clean word range: ${minWords}–${maxWords} words, EXCLUDING any dictation symbols like |, ||, |||, ¶)`,
    `- Transcription Window: ${params.transcriptionTimeLabel}`,
    `- Genre & Register: ${presetMeta.label} (${presetMeta.description})`,
    `- Topic Focus: ${topicText}`,
    `- Difficulty & Style: ${diffMeta.promptNote}`,
    `- Paragraphs: ~${approxParagraphs} cohesive paragraphs`,
    ``,
    symbolInstructions,
    ``,
    `CRITICAL OUTPUT RULES:`,
    `1. Line 1 MUST be strictly: TITLE: <Short 4-8 word passage title>`,
    `2. Line 2 MUST be a blank line, followed immediately by the complete passage text.`,
    `3. Do NOT include any conversational intro ("Sure!", "Here is..."), disclaimers, markdown code blocks (\`\`\`), bullet lists, numbered headings, or trailing word-count notes.`,
    `4. Never write spoken punctuation labels like "comma" or "full stop" as words; use authentic punctuation marks.`,
    params.language === 'hi'
      ? `5. Write purely in formal, grammatically accurate Hindi (Devanagari) suitable for SSC Stenographer Hindi skill test.`
      : `5. Maintain formal Indian official/parliamentary English throughout (no bullet points or casual slang).`,
  ].join('\n')
}

export function cleanPastedAiPassage(raw: string): {
  title: string | null
  passage: string
} {
  let text = String(raw || '').replace(/\r\n?/g, '\n').trim()
  if (!text) return { title: null, passage: '' }

  // Strip wrapping markdown code fence if user copied whole block
  const fenceMatch = text.match(/^```[a-zA-Z0-9_-]*\n([\s\S]*?)\n```$/)
  if (fenceMatch) {
    text = fenceMatch[1].trim()
  }

  const lines = text.split('\n')

  // Drop conversational AI preamble lines at top
  while (
    lines.length > 1 &&
    /^(sure[,!.:]|here is|here's|below is|certainly[,!.:]|of course[,!.:]|i have prepared)/i.test(
      lines[0].trim(),
    )
  ) {
    lines.shift()
  }

  // Extract TITLE: ... if present in the first 3 non-empty lines
  let extractedTitle: string | null = null
  for (let i = 0; i < Math.min(3, lines.length); i++) {
    const trimmed = lines[i].trim()
    if (!trimmed) continue
    const titleMatch = trimmed.match(/^(?:\*\*)?TITLE(?:\*\*)?\s*[:\-]\s*(.+)$/i)
    if (titleMatch) {
      extractedTitle = titleMatch[1].replace(/^\*\*|\*\*$/g, '').trim()
      lines.splice(i, 1)
      break
    }
    break
  }

  // Strip trailing AI word-count summary lines if appended at bottom
  while (
    lines.length > 1 &&
    /^(?:\[?\s*(?:total\s*)?word\s*count\s*[:\-]|---\s*$|\*\*\s*word\s*count)/i.test(
      lines[lines.length - 1].trim(),
    )
  ) {
    lines.pop()
  }

  const passage = lines.join('\n').replace(/^\n+/, '').trim()
  return { title: extractedTitle, passage }
}
