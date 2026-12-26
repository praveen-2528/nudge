/**
 * Bidirectional English number / ordinal / percentage equivalence helpers.
 * Official SSC rule: writing spoken numbers in digits ('50') or words ('fifty')
 * is fully acceptable and counts as 0 mistakes.
 */

const ONES: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
}

const ORDINAL_ONES: Record<string, number> = {
  zeroth: 0,
  first: 1,
  second: 2,
  third: 3,
  fourth: 4,
  fifth: 5,
  sixth: 6,
  seventh: 7,
  eighth: 8,
  ninth: 9,
  tenth: 10,
  eleventh: 11,
  twelfth: 12,
  thirteenth: 13,
  fourteenth: 14,
  fifteenth: 15,
  sixteenth: 16,
  seventeenth: 17,
  eighteenth: 18,
  nineteenth: 19,
}

const TENS: Record<string, number> = {
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
}

const ORDINAL_TENS: Record<string, number> = {
  twentieth: 20,
  thirtieth: 30,
  fortieth: 40,
  fiftieth: 50,
  sixtieth: 60,
  seventieth: 70,
  eightieth: 80,
  ninetieth: 90,
}

const SCALES: Record<string, number> = {
  hundred: 100,
  thousand: 1000,
  lakh: 100_000,
  lakhs: 100_000,
  million: 1_000_000,
  millions: 1_000_000,
  crore: 10_000_000,
  crores: 10_000_000,
  billion: 1_000_000_000,
  billions: 1_000_000_000,
}

const ORDINAL_SCALES: Record<string, number> = {
  hundredth: 100,
  thousandth: 1000,
  millionth: 1_000_000,
  billionth: 1_000_000_000,
}

export interface ParsedNumberValue {
  kind: 'cardinal' | 'ordinal' | 'percent'
  value: number
}

const DIGIT_CARDINAL_RE = /^\d+(?:,\d+)*(?:\.\d+)?$/
const DIGIT_ORDINAL_RE = /^(\d+)(?:st|nd|rd|th)$/i
const DIGIT_PERCENT_RE = /^(\d+(?:,\d+)*(?:\.\d+)?)%$/

export function parseSingleNumericToken(rawLower: string): ParsedNumberValue | null {
  const clean = rawLower.trim()
  if (!clean) return null

  const percentMatch = clean.match(DIGIT_PERCENT_RE)
  if (percentMatch) {
    const num = Number(percentMatch[1].replace(/,/g, ''))
    if (!Number.isNaN(num)) return { kind: 'percent', value: num }
  }

  const ordMatch = clean.match(DIGIT_ORDINAL_RE)
  if (ordMatch) {
    const num = Number(ordMatch[1])
    if (!Number.isNaN(num)) return { kind: 'ordinal', value: num }
  }

  if (DIGIT_CARDINAL_RE.test(clean)) {
    const num = Number(clean.replace(/,/g, ''))
    if (!Number.isNaN(num)) return { kind: 'cardinal', value: num }
  }

  // Handle hyphenated word forms such as "twenty-five" or "twenty-first"
  if (clean.includes('-')) {
    const parts = clean.split('-').filter(Boolean)
    const parsed = parseWordNumberTokens(parts)
    if (parsed) return parsed
  }

  return parseWordNumberTokens([clean])
}

/**
 * Parses a sequence of lowercase word tokens representing a number or ordinal.
 * Handles standard Western & Indian scales (hundred, thousand, lakh, million, crore),
 * optional 'and', and trailing 'percent' / 'per cent'.
 */
export function parseWordNumberTokens(words: string[]): ParsedNumberValue | null {
  if (words.length === 0) return null

  // Expand hyphenated parts cleanly inside sequence
  const flat: string[] = []
  for (const w of words) {
    if (w.includes('-')) {
      for (const p of w.split('-')) {
        if (p) flat.push(p)
      }
    } else {
      flat.push(w)
    }
  }
  if (flat.length === 0) return null

  // Check for trailing "percent" or "per cent"
  let isPercent = false
  if (flat[flat.length - 1] === 'percent') {
    isPercent = true
    flat.pop()
  } else if (
    flat.length >= 3 &&
    flat[flat.length - 2] === 'per' &&
    flat[flat.length - 1] === 'cent'
  ) {
    isPercent = true
    flat.pop()
    flat.pop()
  }

  if (flat.length === 0) return null

  // Special case: single numeric token + "percent"/"per cent" (e.g. ["50", "percent"])
  if (flat.length === 1 && DIGIT_CARDINAL_RE.test(flat[0])) {
    const num = Number(flat[0].replace(/,/g, ''))
    if (!Number.isNaN(num)) {
      return { kind: isPercent ? 'percent' : 'cardinal', value: num }
    }
  }

  // Special case: spoken year like "nineteen forty seven" or "twenty twenty six"
  if (!isPercent && flat.length >= 2 && flat.length <= 3) {
    const first = ONES[flat[0]] ?? TENS[flat[0]]
    if (first !== undefined && first >= 11 && first <= 29) {
      const restVal = parseSimpleUnder100(flat.slice(1))
      if (restVal !== null && restVal >= 10 && restVal <= 99) {
        return { kind: 'cardinal', value: first * 100 + restVal }
      }
    }
  }

  let total = 0
  let current = 0
  let sawNumericWord = false
  let isOrdinal = false

  for (let i = 0; i < flat.length; i++) {
    const word = flat[i]
    if (word === 'and') {
      // 'and' is only valid inside a multi-word number if we already saw a number word
      if (!sawNumericWord || i === flat.length - 1) return null
      continue
    }

    if (word in ONES) {
      current += ONES[word]
      sawNumericWord = true
    } else if (word in ORDINAL_ONES && i === flat.length - 1) {
      current += ORDINAL_ONES[word]
      sawNumericWord = true
      isOrdinal = true
    } else if (word in TENS) {
      current += TENS[word]
      sawNumericWord = true
    } else if (word in ORDINAL_TENS && i === flat.length - 1) {
      current += ORDINAL_TENS[word]
      sawNumericWord = true
      isOrdinal = true
    } else if (word === 'hundred' || (word === 'hundredth' && i === flat.length - 1)) {
      current = (current === 0 ? 1 : current) * 100
      sawNumericWord = true
      if (word === 'hundredth') isOrdinal = true
    } else if (word in SCALES) {
      const scale = SCALES[word]
      total += (current === 0 ? 1 : current) * scale
      current = 0
      sawNumericWord = true
    } else if (word in ORDINAL_SCALES && i === flat.length - 1) {
      const scale = ORDINAL_SCALES[word]
      total += (current === 0 ? 1 : current) * scale
      current = 0
      sawNumericWord = true
      isOrdinal = true
    } else {
      return null
    }
  }

  if (!sawNumericWord) return null
  if (isPercent && isOrdinal) return null

  return {
    kind: isPercent ? 'percent' : isOrdinal ? 'ordinal' : 'cardinal',
    value: total + current,
  }
}

function parseSimpleUnder100(tokens: string[]): number | null {
  if (tokens.length === 1) {
    if (tokens[0] in ONES) return ONES[tokens[0]]
    if (tokens[0] in TENS) return TENS[tokens[0]]
    return null
  }
  if (tokens.length === 2 && tokens[0] in TENS && tokens[1] in ONES) {
    const onesVal = ONES[tokens[1]]
    if (onesVal >= 1 && onesVal <= 9) return TENS[tokens[0]] + onesVal
  }
  return null
}

export function numbersMatch(a: ParsedNumberValue | null, b: ParsedNumberValue | null): boolean {
  if (!a || !b) return false
  return a.kind === b.kind && a.value === b.value
}
