import { DOT_ABBREVIATIONS } from './dictionaries'
import type { ParsedToken } from './types'

const SENTENCE_END_CHARS = new Set(['.', '?', '!', '।', '॥'])
const LEADING_PUNCT_RE = /^["'“‘(\[{]+/
const TRAILING_PUNCT_RE = /[.,?!;:।॥…"'”’)\]}]+$/

/**
 * Normalizes smart quotes, non-breaking spaces, and Unicode dashes
 * so pasted passages from PDFs/Word docs compare cleanly with keyboard input.
 */
export function normalizeInputText(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u00A0/g, ' ')
    .trim()
}

export function tokenizePassage(rawText: string): ParsedToken[] {
  const normalized = normalizeInputText(rawText)
  if (!normalized) return []

  const tokens: ParsedToken[] = []
  const paragraphs = normalized.split(/\n+/)
  let expectSentenceStart = true

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
    const rawWords = paragraphs[pIdx].trim().split(/\s+/).filter(Boolean)
    if (rawWords.length === 0) continue

    for (let wIdx = 0; wIdx < rawWords.length; wIdx++) {
      const raw = rawWords[wIdx]
      const { leadingPunct, core, trailingPunct } = splitAffixPunctuation(raw)

      // Skip standalone punctuation-only tokens unless there's no core (e.g., standalone '-')
      if (!core) {
        if (trailingPunct && tokens.length > 0) {
          tokens[tokens.length - 1].trailingPunct += trailingPunct
          const endChar = extractSentenceEnd(trailingPunct)
          if (endChar) {
            tokens[tokens.length - 1].sentenceEndPunct = endChar
            expectSentenceStart = true
          }
        }
        continue
      }

      const coreLower = core.toLowerCase()
      const isKnownDotAbbrev =
        trailingPunct === '.' && DOT_ABBREVIATIONS.has(coreLower)

      let sentenceEndPunct = ''
      let minorPunct = ''

      for (const ch of trailingPunct) {
        if (SENTENCE_END_CHARS.has(ch)) {
          if (ch === '.' && isKnownDotAbbrev && wIdx < rawWords.length - 1) {
            // Keep period on abbreviations like "Mr. Sharma" as abbreviation punctuation
            minorPunct += ch
          } else {
            sentenceEndPunct = ch
          }
        } else {
          minorPunct += ch
        }
      }

      const lettersOnly = core.replace(/[^\p{L}]/gu, '')
      const hasLetters = lettersOnly.length > 0
      const isAllCaps =
        lettersOnly.length > 1 &&
        lettersOnly === lettersOnly.toUpperCase() &&
        lettersOnly !== lettersOnly.toLowerCase()

      const isNumericToken = /^\d+(?:[.,]\d+)*(?:st|nd|rd|th|%)?$/i.test(core)

      const token: ParsedToken = {
        index: tokens.length,
        raw,
        leadingPunct,
        core,
        coreLower,
        trailingPunct,
        sentenceEndPunct,
        minorPunct,
        paragraphIndex: pIdx,
        isSentenceStart: expectSentenceStart,
        isAllCaps,
        hasLetters,
        isNumericToken,
      }

      tokens.push(token)
      expectSentenceStart = sentenceEndPunct.length > 0
    }

    // Paragraph breaks behave as sentence starts for the next paragraph if no mid-sentence wrap
    if (tokens.length > 0 && !expectSentenceStart) {
      expectSentenceStart = true
    }
  }

  return tokens
}

function splitAffixPunctuation(raw: string): {
  leadingPunct: string
  core: string
  trailingPunct: string
} {
  let working = raw
  let leadingPunct = ''
  let trailingPunct = ''

  const leadMatch = working.match(LEADING_PUNCT_RE)
  if (leadMatch) {
    leadingPunct = leadMatch[0]
    working = working.slice(leadingPunct.length)
  }

  // Preserve '%' attached to numbers like "50%" inside core, while pulling trailing .,?!;: quotes
  const trailMatch = working.match(TRAILING_PUNCT_RE)
  if (trailMatch) {
    trailingPunct = trailMatch[0]
    working = working.slice(0, working.length - trailingPunct.length)
  }

  return { leadingPunct, core: working, trailingPunct }
}

function extractSentenceEnd(punct: string): string {
  for (const ch of punct) {
    if (SENTENCE_END_CHARS.has(ch)) return ch
  }
  return ''
}
