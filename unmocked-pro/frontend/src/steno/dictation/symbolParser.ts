import { DOT_ABBREVIATIONS } from '../engine/dictionaries'
import { normalizeInputText } from '../engine/tokenizer'

export type SymbolPauseType = 'breath' | 'clause' | 'sentence' | 'paragraph'

export const SYMBOL_PAUSE_DEFAULTS_MS: Record<SymbolPauseType, number> = {
  breath: 250, // | baseline @ 100 WPM
  clause: 500, // || baseline @ 100 WPM
  sentence: 900, // ||| baseline @ 100 WPM
  paragraph: 1500, // ¶ baseline @ 100 WPM
}

/**
 * Scales default gap timings dynamically by target dictation WPM so slower WPMs
 * lengthen inter-phrase breathing pauses cleanly rather than dragging spoken syllables.
 */
export function getSymbolPauseDefaultsMs(
  wpm: number,
): Record<SymbolPauseType, number> {
  const safeWpm = Math.max(40, Math.min(160, Number.isFinite(wpm) ? wpm : 80))
  const factor =
    safeWpm >= 100
      ? Math.max(0.75, 100 / safeWpm)
      : Math.min(4.0, 1 + ((100 - safeWpm) / 20) * 1.15)
  return {
    breath: Math.round(SYMBOL_PAUSE_DEFAULTS_MS.breath * factor),
    clause: Math.round(SYMBOL_PAUSE_DEFAULTS_MS.clause * factor),
    sentence: Math.round(SYMBOL_PAUSE_DEFAULTS_MS.sentence * factor),
    paragraph: Math.round(SYMBOL_PAUSE_DEFAULTS_MS.paragraph * factor),
  }
}

export const SUPPORTED_WPM_PRESETS = [60, 70, 80, 90, 100, 110] as const

export interface BlockTextItem {
  kind: 'text'
  speakText: string
  evalText: string
  isSlow: boolean
  wordCount: number
}

export interface BlockPauseItem {
  kind: 'pause'
  symbol: '|' | '||' | '|||' | '¶'
  symbolType: SymbolPauseType
  label: string
  defaultMs: number
  jitteredMs: number
}

export type BlockItem = BlockTextItem | BlockPauseItem

export interface DictationBlock {
  index: number
  wordCount: number
  targetTimeMs: number
  items: BlockItem[]
  totalDefaultPausesMs: number
  totalJitteredPausesMs: number
  cleanText: string
}

export interface SymbolCounts {
  breath: number
  clause: number
  sentence: number
  paragraph: number
  slowWords: number
  pronunciations: number
}

export interface ParsedSymbolPassage {
  cleanMasterText: string
  totalWords: number
  targetTimeMs: number
  totalDefaultPausesMs: number
  totalJitteredPausesMs: number
  estimatedSpeechMs: number
  estimatedVoiceWpm: number
  hasExplicitSymbols: boolean
  symbolCounts: SymbolCounts
  blocks: DictationBlock[]
}

/**
 * Words that bind tightly to the word immediately following them.
 * Never place a `|` short-breath break right after these words.
 */
const NO_BREAK_AFTER_WORDS = new Set([
  // Articles & determiners
  'a', 'an', 'the', 'this', 'that', 'these', 'those', 'my', 'our', 'your',
  'his', 'her', 'its', 'their', 'every', 'each', 'some', 'any', 'no', 'all',
  'both', 'such', 'many', 'several', 'few', 'much', 'more', 'most', 'other',
  'another', 'one', 'two', 'three', 'four', 'five', 'first', 'second', 'third',
  // Prepositions
  'of', 'in', 'on', 'at', 'to', 'for', 'by', 'with', 'from', 'into', 'onto',
  'across', 'under', 'over', 'between', 'among', 'through', 'during', 'about',
  'against', 'without', 'within', 'upon', 'toward', 'towards', 'around', 'per',
  // Auxiliaries, modals, linking verbs
  'is', 'am', 'are', 'was', 'were', 'be', 'been', 'being', 'has', 'have',
  'had', 'do', 'does', 'did', 'will', 'shall', 'would', 'should', 'can',
  'could', 'may', 'might', 'must',
  // Negations, intensifiers & titles
  'not', 'never', 'very', 'quite', 'too', 'so', 'as', 'mr.', 'mrs.', 'ms.',
  'dr.', 'prof.', 'hon.', "hon'ble", 'shri', 'smt.', 'honourable', 'central',
  'annual', 'public', 'digital', 'indian', 'prime', 'chief', 'finance',
])

const NO_BREAK_BEFORE_WORDS = new Set([
  'to', 'of', 'in', 'and', 'or', 'is', 'are', 'was', 'were', 'be', 'been',
])

const CLAUSE_BREAK_BEFORE_WORDS = new Set([
  'which', 'but', 'because', 'although', 'though', 'whereas', 'however',
  'therefore', 'unless', 'while', 'since',
])

const SENTENCE_END_RE = /[.?!।]+["'”’)\]}]*$/

function countWords(text: string): number {
  const trimmed = text.trim()
  if (!trimmed) return 0
  return trimmed
    .split(/\s+/)
    .filter((tok) => /[\p{L}\p{N}]/u.test(tok)).length
}

function describeSymbol(symbolType: SymbolPauseType): string {
  switch (symbolType) {
    case 'breath':
      return 'Short breath (|)'
    case 'clause':
      return 'Clause break (||)'
    case 'sentence':
      return 'Sentence end (|||)'
    case 'paragraph':
      return 'New paragraph (¶)'
  }
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/**
 * Strips all dictation notation (`|`, `||`, `|||`, `¶`, `~word~`, `{written=spoken}`)
 * to produce the clean Master Passage for SSC evaluation and word counting.
 */
export function stripDictationMarkup(rawText: string): string {
  const normalized = normalizeInputText(rawText)
  if (!normalized) return ''

  let out = normalized
    // {Rs.=rupees} -> Rs.
    .replace(/\{([^={}\n]+)=([^={}\n]+)\}/g, '$1')
    // ~word~ -> word
    .replace(/~([^~\n]+)~/g, '$1')
    // ¶ -> paragraph break
    .replace(/\s*¶\s*/g, '\n\n')
    // |||, ||, | -> space
    .replace(/\s*\|\|\|\s*|\s*\|\|\s*|\s*\|\s*/g, ' ')

  // Clean spaces within each paragraph while keeping \n\n paragraph breaks
  const paragraphs = out
    .split(/\n{2,}/)
    .map((p) =>
      p
        .replace(/[ \t]*\n[ \t]*/g, ' ')
        .replace(/\s+/g, ' ')
        .replace(/\s+([.,?!;:।॥])/g, '$1')
        .trim(),
    )
    .filter(Boolean)

  return paragraphs.join('\n\n')
}

function isSentenceEndWord(token: string): boolean {
  if (!SENTENCE_END_RE.test(token)) return false
  const stripped = token.replace(/["'”’)\]}]+$/, '')
  const core = stripped.replace(/[^A-Za-z.]/g, '').replace(/\.+$/, '').toLowerCase()
  if (stripped.endsWith('.') && DOT_ABBREVIATIONS.has(core)) {
    return false
  }
  return true
}

/**
 * Automatically inserts human dictation symbols (`|`, `||`, `|||`, `¶`) into a plain
 * pasted paragraph while never breaking closely linked words (e.g. "the | Minister").
 * Lower WPM targets insert slightly more frequent short phrase gaps (`|`) so speech remains natural.
 */
export function autoAnnotateWithSymbols(rawText: string, wpm = 80): string {
  const clean = stripDictationMarkup(rawText)
  if (!clean) return ''

  const safeWpm = Math.max(40, Math.min(160, Number.isFinite(wpm) ? wpm : 80))
  const idealBreakWords = safeWpm <= 70 ? 4 : safeWpm <= 85 ? 5 : 6
  const hardBreakWords = safeWpm <= 70 ? 5 : safeWpm <= 85 ? 6 : 8

  const paragraphs = clean.split(/\n{2,}/).filter(Boolean)
  const annotatedParagraphs: string[] = []

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
    const words = paragraphs[pIdx].trim().split(/\s+/).filter(Boolean)
    const out: string[] = []
    let wordsSinceBreak = 0

    for (let i = 0; i < words.length; i++) {
      const w = words[i]
      const nextWord = words[i + 1]
      const wClean = w.toLowerCase().replace(/^[("']+|[.,?!;:)"']+$/g, '')
      const nextClean = nextWord
        ? nextWord.toLowerCase().replace(/^[("']+|[.,?!;:)"']+$/g, '')
        : ''

      // Insert `||` before subordinating/coordinating clause starters if preceded by >= 3 words
      if (
        out.length > 0 &&
        wordsSinceBreak >= 3 &&
        CLAUSE_BREAK_BEFORE_WORDS.has(wClean) &&
        !out[out.length - 1].endsWith('|')
      ) {
        out.push('||')
        wordsSinceBreak = 0
      }

      out.push(w)
      wordsSinceBreak += 1

      if (!nextWord) {
        // End of paragraph
        if (pIdx < paragraphs.length - 1) {
          out.push('¶')
        } else if (isSentenceEndWord(w)) {
          out.push('|||')
        }
        continue
      }

      // 1. Sentence ending -> `|||`
      if (isSentenceEndWord(w)) {
        out.push('|||')
        wordsSinceBreak = 0
        continue
      }

      // 2. Look ahead: if next word triggers `||`, don't put `|` right before it
      if (wordsSinceBreak >= 3 && CLAUSE_BREAK_BEFORE_WORDS.has(nextClean)) {
        continue
      }

      // 3. Natural phrase break `|` every 4–8 words (or after comma/semicolon when >= 2 words)
      const hasCommaPause = /[,;:]$/.test(w)
      const canBreakAfterWord =
        !NO_BREAK_AFTER_WORDS.has(wClean) &&
        !NO_BREAK_BEFORE_WORDS.has(nextClean)

      if (hasCommaPause && (wordsSinceBreak >= 2 || /^(sir|madam|speaker|chairman),$/i.test(w)) && canBreakAfterWord) {
        out.push('|')
        wordsSinceBreak = 0
      } else if (wordsSinceBreak >= idealBreakWords && canBreakAfterWord) {
        out.push('|')
        wordsSinceBreak = 0
      } else if (wordsSinceBreak >= hardBreakWords && !NO_BREAK_AFTER_WORDS.has(wClean)) {
        out.push('|')
        wordsSinceBreak = 0
      }
    }

    annotatedParagraphs.push(out.join(' '))
  }

  return annotatedParagraphs.join('\n\n')
}

interface RawParsedItem {
  kind: 'text' | 'pause'
  speakText?: string
  evalText?: string
  isSlow?: boolean
  wordCount?: number
  symbol?: '|' | '||' | '|||' | '¶'
  symbolType?: SymbolPauseType
  defaultMs?: number
}

const TOKEN_SCAN_RE =
  /(\|\|\||\|\||\|)|¶|(\{[^={}\n]+=[^={}\n]+\})|(~[^~\n]+~)/g

/**
 * Parses a passage with user-defined dictation symbols (`|`, `||`, `|||`, `¶`, `~word~`, `{Rs.=rupees}`)
 * into ~40-word sentence-aligned calibration blocks with ±10% pause jitter and exact timing budgets.
 *
 * Punctuation alone does NOT create pauses — only explicit symbols do.
 */
export function parseSymbolPassage(
  rawText: string,
  wpm: number,
  randomFn: () => number = Math.random,
): ParsedSymbolPassage {
  const normalized = normalizeInputText(rawText)
  const cleanMasterText = stripDictationMarkup(normalized)

  if (!normalized || !cleanMasterText) {
    return {
      cleanMasterText: '',
      totalWords: 0,
      targetTimeMs: 0,
      totalDefaultPausesMs: 0,
      totalJitteredPausesMs: 0,
      estimatedSpeechMs: 0,
      estimatedVoiceWpm: wpm,
      hasExplicitSymbols: false,
      symbolCounts: {
        breath: 0,
        clause: 0,
        sentence: 0,
        paragraph: 0,
        slowWords: 0,
        pronunciations: 0,
      },
      blocks: [],
    }
  }

  const symbolCounts: SymbolCounts = {
    breath: 0,
    clause: 0,
    sentence: 0,
    paragraph: 0,
    slowWords: 0,
    pronunciations: 0,
  }

  const safeWpm = Math.max(40, Math.min(160, Number.isFinite(wpm) ? wpm : 80))
  const pauseDefaults = getSymbolPauseDefaultsMs(safeWpm)

  const rawItems: RawParsedItem[] = []
  let lastIndex = 0
  TOKEN_SCAN_RE.lastIndex = 0

  const pushPlainText = (fragment: string) => {
    const cleaned = fragment.replace(/\s+/g, ' ').trim()
    if (!cleaned) return
    const wc = countWords(cleaned)
    rawItems.push({
      kind: 'text',
      speakText: cleaned,
      evalText: cleaned,
      isSlow: false,
      wordCount: wc,
    })
  }

  let match: RegExpExecArray | null
  while ((match = TOKEN_SCAN_RE.exec(normalized)) !== null) {
    if (match.index > lastIndex) {
      pushPlainText(normalized.slice(lastIndex, match.index))
    }

    const full = match[0]
    if (full === '|||' || full === '||' || full === '|' || full === '¶') {
      const symbolType: SymbolPauseType =
        full === '¶'
          ? 'paragraph'
          : full === '|||'
            ? 'sentence'
            : full === '||'
              ? 'clause'
              : 'breath'
      if (symbolType === 'breath') symbolCounts.breath += 1
      else if (symbolType === 'clause') symbolCounts.clause += 1
      else if (symbolType === 'sentence') symbolCounts.sentence += 1
      else symbolCounts.paragraph += 1

      rawItems.push({
        kind: 'pause',
        symbol: full as '|' | '||' | '|||' | '¶',
        symbolType,
        defaultMs: pauseDefaults[symbolType],
      })
    } else if (full.startsWith('{') && full.endsWith('}')) {
      const eqIdx = full.indexOf('=')
      const written = full.slice(1, eqIdx).trim()
      const spoken = full.slice(eqIdx + 1, -1).trim()
      symbolCounts.pronunciations += 1
      rawItems.push({
        kind: 'text',
        speakText: spoken || written,
        evalText: written || spoken,
        isSlow: false,
        wordCount: countWords(written || spoken),
      })
    } else if (full.startsWith('~') && full.endsWith('~')) {
      const inner = full.slice(1, -1).trim()
      if (inner) {
        symbolCounts.slowWords += 1
        rawItems.push({
          kind: 'text',
          speakText: inner,
          evalText: inner,
          isSlow: true,
          wordCount: countWords(inner),
        })
      }
    }

    lastIndex = match.index + full.length
  }

  if (lastIndex < normalized.length) {
    pushPlainText(normalized.slice(lastIndex))
  }

  const hasExplicitSymbols =
    symbolCounts.breath +
      symbolCounts.clause +
      symbolCounts.sentence +
      symbolCounts.paragraph +
      symbolCounts.slowWords +
      symbolCounts.pronunciations >
    0

  // Group rawItems into sentence units (delimited by `|||` or `¶`) for ~40-word blocks
  interface SentenceUnit {
    items: RawParsedItem[]
    wordCount: number
  }

  const sentenceUnits: SentenceUnit[] = []
  let currentSentence: RawParsedItem[] = []
  let currentSentenceWords = 0

  for (const item of rawItems) {
    currentSentence.push(item)
    if (item.kind === 'text') {
      currentSentenceWords += item.wordCount ?? 0
    } else if (
      item.symbolType === 'sentence' ||
      item.symbolType === 'paragraph'
    ) {
      sentenceUnits.push({
        items: currentSentence,
        wordCount: currentSentenceWords,
      })
      currentSentence = []
      currentSentenceWords = 0
    }
  }
  if (currentSentence.length > 0) {
    sentenceUnits.push({
      items: currentSentence,
      wordCount: currentSentenceWords,
    })
  }

  // Merge sentences into ~40-word blocks ending cleanly at sentence boundaries
  const TARGET_BLOCK_WORDS = 40
  const MAX_BLOCK_WORDS = 52
  const groupedBlocks: SentenceUnit[] = []
  let curBlockItems: RawParsedItem[] = []
  let curBlockWords = 0

  for (const unit of sentenceUnits) {
    const wouldExceed = curBlockWords + unit.wordCount > MAX_BLOCK_WORDS
    const alreadySubstantial = curBlockWords >= 28

    if (
      curBlockItems.length > 0 &&
      (wouldExceed ||
        (curBlockWords >= TARGET_BLOCK_WORDS && alreadySubstantial))
    ) {
      groupedBlocks.push({ items: curBlockItems, wordCount: curBlockWords })
      curBlockItems = []
      curBlockWords = 0
    }

    curBlockItems.push(...unit.items)
    curBlockWords += unit.wordCount
  }
  if (curBlockItems.length > 0) {
    groupedBlocks.push({ items: curBlockItems, wordCount: curBlockWords })
  }

  let totalWords = 0
  let totalDefaultPausesMs = 0
  let totalJitteredPausesMs = 0

  const blocks: DictationBlock[] = groupedBlocks.map((gb, idx) => {
    const blockWordCount = gb.wordCount
    totalWords += blockWordCount

    let blockDefaultMs = 0
    let blockJitteredMs = 0
    const evalParts: string[] = []

    const items: BlockItem[] = gb.items.map((raw) => {
      if (raw.kind === 'text') {
        evalParts.push(raw.evalText ?? '')
        return {
          kind: 'text',
          speakText: raw.speakText ?? '',
          evalText: raw.evalText ?? '',
          isSlow: Boolean(raw.isSlow),
          wordCount: raw.wordCount ?? 0,
        }
      }

      const defaultMs = raw.defaultMs ?? 250
      // Vary each pause randomly by ±10% before scaling
      const jitterFactor = 0.9 + randomFn() * 0.2
      const jitteredMs = Math.round(defaultMs * jitterFactor)
      blockDefaultMs += defaultMs
      blockJitteredMs += jitteredMs

      return {
        kind: 'pause',
        symbol: raw.symbol!,
        symbolType: raw.symbolType!,
        label: describeSymbol(raw.symbolType!),
        defaultMs,
        jitteredMs,
      }
    })

    totalDefaultPausesMs += blockDefaultMs
    totalJitteredPausesMs += blockJitteredMs

    return {
      index: idx,
      wordCount: blockWordCount,
      targetTimeMs: Math.round((blockWordCount * 60_000) / safeWpm),
      items,
      totalDefaultPausesMs: blockDefaultMs,
      totalJitteredPausesMs: blockJitteredMs,
      cleanText: evalParts.join(' ').replace(/\s+([.,?!;:।॥])/g, '$1').trim(),
    }
  })

  const targetTimeMs = Math.round((totalWords * 60_000) / safeWpm)
  const estimatedSpeechMs = Math.max(
    Math.round(targetTimeMs * 0.35),
    targetTimeMs - totalDefaultPausesMs,
  )
  const estimatedVoiceWpm =
    totalWords > 0 && estimatedSpeechMs > 0
      ? Math.round((totalWords * 60_000) / estimatedSpeechMs)
      : safeWpm

  return {
    cleanMasterText,
    totalWords,
    targetTimeMs,
    totalDefaultPausesMs,
    totalJitteredPausesMs,
    estimatedSpeechMs,
    estimatedVoiceWpm,
    hasExplicitSymbols,
    symbolCounts,
    blocks,
  }
}

/**
 * Builds complete W3C SSML for an entire ~40-word block (sending whole sentences
 * continuously rather than chopping small fragments).
 *
 * When `includeBreaks` is false, omits `<break>` pauses so the caller can measure
 * pure `speechTimeMs` accurately before computing `pauseScale`.
 */
export function buildBlockSsml(
  block: DictationBlock,
  voiceRate: number,
  pauseScale: number,
  language: 'en' | 'hi',
  includeBreaks: boolean,
): string {
  const xmlLang = language === 'hi' ? 'hi-IN' : 'en-IN'
  const baseRateStr = voiceRate.toFixed(3)
  const slowRateStr = Math.max(0.84, voiceRate * 0.92).toFixed(3)

  const fragments: string[] = []
  let insideNormalProsody = false

  const ensureNormalOpen = () => {
    if (!insideNormalProsody) {
      fragments.push(`<prosody rate="${baseRateStr}">`)
      insideNormalProsody = true
    }
  }
  const ensureNormalClosed = () => {
    if (insideNormalProsody) {
      fragments.push('</prosody>')
      insideNormalProsody = false
    }
  }

  for (let i = 0; i < block.items.length; i++) {
    const item = block.items[i]
    if (item.kind === 'text') {
      const startsWithPunct = /^[.,?!;:।॥]/.test(item.speakText)
      if (startsWithPunct && fragments.length > 0 && fragments[fragments.length - 1] === ' ') {
        fragments.pop()
      }
      if (item.isSlow) {
        ensureNormalClosed()
        fragments.push(
          `<prosody rate="${slowRateStr}">${escapeXml(item.speakText)}</prosody>`,
        )
      } else {
        ensureNormalOpen()
        fragments.push(escapeXml(item.speakText))
      }
      fragments.push(' ')
    } else if (includeBreaks) {
      ensureNormalOpen()
      const scaledMs = Math.max(80, Math.round(item.jitteredMs * pauseScale))
      fragments.push(`<break time="${scaledMs}ms"/> `)
    }
  }

  ensureNormalClosed()

  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${xmlLang}">${fragments.join('').trim()}</speak>`
}
