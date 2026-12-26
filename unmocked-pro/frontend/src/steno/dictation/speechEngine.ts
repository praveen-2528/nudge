import {
  buildBlockSsml,
  parseSymbolPassage,
  stripDictationMarkup,
  type DictationBlock,
  type ParsedSymbolPassage,
} from './symbolParser'

export type VoiceQualityTier = 'ssml-wav' | 'neural' | 'google' | 'system'
export type SpeechEngineMode = 'ssml-wav' | 'browser-tts'

export interface SsmlServerVoice {
  name: string
  language: string
  gender: string
}

export interface SpeechVoiceOption {
  voiceURI: string
  name: string
  lang: string
  localService: boolean
  tier: VoiceQualityTier
  tierLabel: string
  raw: SpeechSynthesisVoice
}

export type DictationPhaseState =
  | 'idle'
  | 'calibrating'
  | 'intro'
  | 'dictating'
  | 'breathing'
  | 'paused'
  | 'completed'
  | 'error'

export interface BlockCalibrationInfo {
  blockIndex: number
  totalBlocks: number
  wordCount: number
  targetTimeMs: number
  speechTimeMs: number
  pauseScale: number
  calibratedRate: number
  totalDurationMs: number
  iterations?: number
}

export interface DictationProgress {
  state: DictationPhaseState
  engineMode: SpeechEngineMode
  currentBlockIndex: number
  totalBlocks: number
  wordsDictated: number
  totalWords: number
  elapsedMs: number
  expectedTotalMs: number
  effectiveWpm: number
  currentRate: number
  currentPauseScale: number
  currentChunkText: string
  activeBreakLabel: string
  lastCalibration: BlockCalibrationInfo | null
  errorMessage?: string
}

export interface StartDictationConfig {
  passageText: string
  wpm: number
  language: 'en' | 'hi'
  engineMode: SpeechEngineMode
  ssmlVoiceName: string | null
  browserVoiceURI: string | null
  announceStart: boolean
  pitch?: number
  volume?: number
}

interface CalibratedBlockAudio {
  block: DictationBlock
  blobUrl: string
  durationMs: number
  calibration: BlockCalibrationInfo
}

const NEURAL_VOICE_RE =
  /natural|neural|online|wavenet|chirp|journey|studio|enhanced|premium|siri/i
const GOOGLE_VOICE_RE = /\bgoogle\b/i

const PREFERRED_VOICE_NAMES = [
  'neerja',
  'prabhat',
  'swara',
  'madhur',
  'libby',
  'sonia',
  'ryan',
  'aria',
  'jenny',
  'guy',
  'heera',
  'ravi',
  'uk english female',
  'uk english male',
  'us english',
]

export function classifyVoiceTier(voice: SpeechSynthesisVoice): {
  tier: VoiceQualityTier
  tierLabel: string
} {
  if (NEURAL_VOICE_RE.test(voice.name)) {
    return { tier: 'neural', tierLabel: 'Natural Neural' }
  }
  if (GOOGLE_VOICE_RE.test(voice.name)) {
    return { tier: 'google', tierLabel: 'Google Voice' }
  }
  return { tier: 'system', tierLabel: 'System Voice' }
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  )
}

export async function fetchSsmlServerVoices(
  language: 'en' | 'hi',
): Promise<{ supported: boolean; voices: SsmlServerVoice[] }> {
  try {
    const res = await fetch('/api/tts/voices')
    if (!res.ok) return { supported: false, voices: [] }
    const data = (await res.json()) as {
      supported?: boolean
      voices?: SsmlServerVoice[]
    }
    if (!data.supported || !Array.isArray(data.voices)) {
      return { supported: false, voices: [] }
    }
    const sorted = [...data.voices].sort((a, b) => {
      const rank = (v: SsmlServerVoice) => {
        const l = v.language.toLowerCase()
        if (language === 'hi') {
          if (l.startsWith('hi-in')) return 0
          if (l.startsWith('en-in')) return 1
          return 2
        }
        if (l === 'en-in') return 0
        if (l === 'en-gb') return 1
        if (l === 'en-us') return 2
        return 3
      }
      const rDiff = rank(a) - rank(b)
      if (rDiff !== 0) return rDiff
      return a.name.localeCompare(b.name)
    })
    return { supported: true, voices: sorted }
  } catch {
    return { supported: false, voices: [] }
  }
}

export function getSortedVoices(language: 'en' | 'hi'): SpeechVoiceOption[] {
  if (!isSpeechSynthesisSupported()) return []
  const voices = window.speechSynthesis.getVoices()

  const tierScore = (tier: VoiceQualityTier): number => {
    if (tier === 'neural') return 0
    if (tier === 'google') return 1
    return 2
  }

  const localeScore = (lang: string): number => {
    const l = lang.toLowerCase()
    if (language === 'hi') {
      if (l.startsWith('hi-in')) return 0
      if (l.startsWith('hi')) return 1
      if (l.startsWith('en-in')) return 2
      return 4
    }
    if (l === 'en-in') return 0
    if (l === 'en-gb') return 1
    if (l === 'en-us') return 2
    if (l.startsWith('en')) return 3
    return 5
  }

  const preferredNameScore = (name: string): number => {
    const lower = name.toLowerCase()
    const idx = PREFERRED_VOICE_NAMES.findIndex((p) => lower.includes(p))
    return idx === -1 ? 99 : idx
  }

  return voices
    .filter((v) => {
      const l = v.lang.toLowerCase()
      return language === 'hi'
        ? l.startsWith('hi') || l.startsWith('en')
        : l.startsWith('en')
    })
    .map((v) => {
      const { tier, tierLabel } = classifyVoiceTier(v)
      return {
        voiceURI: v.voiceURI,
        name: v.name,
        lang: v.lang,
        localService: v.localService,
        tier,
        tierLabel,
        raw: v,
      }
    })
    .sort((a, b) => {
      const tDiff = tierScore(a.tier) - tierScore(b.tier)
      if (tDiff !== 0) return tDiff
      const lDiff = localeScore(a.lang) - localeScore(b.lang)
      if (lDiff !== 0) return lDiff
      const pDiff = preferredNameScore(a.name) - preferredNameScore(b.name)
      if (pDiff !== 0) return pDiff
      return a.name.localeCompare(b.name)
    })
}

function base64ToWavBlobUrl(base64: string): string {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  const blob = new Blob([bytes], { type: 'audio/wav' })
  return URL.createObjectURL(blob)
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val))
}

export class WpmDictationController {
  private plan: ParsedSymbolPassage | null = null
  private config: StartDictationConfig | null = null
  private state: DictationPhaseState = 'idle'
  private blockIndex = 0
  private currentRate = 1.05
  private currentPauseScale = 1.0
  private lastCalibration: BlockCalibrationInfo | null = null
  private wordsCompletedBeforeBlock = 0
  private activeBreakLabel = ''

  // Timers & tokens
  private runToken = 0
  private activeTimer: number | null = null
  private watchdogTimer: number | null = null
  private tickerTimer: number | null = null
  private activeStartTimestamp = 0
  private accumulatedElapsedMs = 0

  // SSML WAV playback & pre-buffer cache
  private activeAudio: HTMLAudioElement | null = null
  private blockCache = new Map<number, Promise<CalibratedBlockAudio>>()
  private createdBlobUrls: string[] = []

  // Browser fallback state within active block
  private browserPauseCarryScale = 1.0
  private browserBlockSpeechAccumMs = 0
  private browserItemIdx = 0

  private onProgress: (progress: DictationProgress) => void
  private onComplete: () => void

  constructor(
    onProgress: (progress: DictationProgress) => void,
    onComplete: () => void,
  ) {
    this.onProgress = onProgress
    this.onComplete = onComplete
  }

  public start(config: StartDictationConfig): void {
    this.stopInternal(false)
    this.config = config

    const plan = parseSymbolPassage(config.passageText, config.wpm)
    if (plan.totalWords === 0 || plan.blocks.length === 0) {
      this.state = 'error'
      this.emitProgress(
        'Passage is empty. Please paste text before starting dictation.',
      )
      return
    }

    this.plan = plan
    this.blockIndex = 0
    this.wordsCompletedBeforeBlock = 0
    this.accumulatedElapsedMs = 0
    this.currentPauseScale = 1.0
    this.browserPauseCarryScale = 1.0
    this.lastCalibration = null
    this.activeBreakLabel = ''
    this.currentRate = clamp(plan.estimatedVoiceWpm / 140, 0.90, 1.65)
    this.runToken += 1
    const token = this.runToken

    if (isSpeechSynthesisSupported()) {
      window.speechSynthesis.cancel()
    }

    this.tickerTimer = window.setInterval(() => {
      if (
        this.state === 'dictating' ||
        this.state === 'breathing' ||
        this.state === 'calibrating'
      ) {
        this.emitProgress()
      }
    }, 200)

    if (config.engineMode === 'ssml-wav') {
      void this.startSsmlWorkflow(token)
    } else {
      if (!isSpeechSynthesisSupported()) {
        this.state = 'error'
        this.emitProgress(
          'Browser speech synthesis is unavailable. Switch to SSML Studio WAV mode or use Edge/Chrome.',
        )
        return
      }
      this.startBrowserWorkflow(token)
    }
  }

  public pause(): void {
    if (
      this.state !== 'dictating' &&
      this.state !== 'breathing' &&
      this.state !== 'intro' &&
      this.state !== 'calibrating'
    ) {
      return
    }

    if (this.config?.engineMode === 'ssml-wav' && this.activeAudio) {
      this.activeAudio.pause()
      this.state = 'paused'
      this.emitProgress()
      return
    }

    this.runToken += 1
    this.clearTimers()
    if (this.state === 'dictating' || this.state === 'breathing') {
      this.accumulatedElapsedMs += performance.now() - this.activeStartTimestamp
    }
    this.state = 'paused'
    if (isSpeechSynthesisSupported()) {
      window.speechSynthesis.cancel()
    }
    this.emitProgress()
  }

  public resume(): void {
    if (this.state !== 'paused' || !this.config || !this.plan) return

    if (this.config.engineMode === 'ssml-wav' && this.activeAudio) {
      this.state = 'dictating'
      this.emitProgress()
      void this.activeAudio.play()
      return
    }

    this.runToken += 1
    const token = this.runToken
    this.activeStartTimestamp = performance.now()
    this.state = 'dictating'
    this.emitProgress()
    this.runBrowserBlockItem(token)
  }

  public stop(): void {
    this.stopInternal(true)
  }

  public async previewSample(config: {
    passageText: string
    wpm: number
    language: 'en' | 'hi'
    engineMode: SpeechEngineMode
    ssmlVoiceName: string | null
    browserVoiceURI: string | null
    pitch?: number
  }): Promise<void> {
    this.stopInternal(false)
    const plan = parseSymbolPassage(config.passageText, config.wpm)
    const firstBlock = plan.blocks[0]
    if (!firstBlock) return

    if (config.engineMode === 'ssml-wav') {
      try {
        const res = await fetch('/api/tts/calibrate-block', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            block: firstBlock,
            wpm: config.wpm,
            language: config.language,
            voiceName: config.ssmlVoiceName,
            initialRate: clamp(plan.estimatedVoiceWpm / 140, 0.90, 1.8),
          }),
        })
        if (!res.ok) return
        const data = (await res.json()) as { audioBase64?: string }
        if (!data.audioBase64) return
        const url = base64ToWavBlobUrl(data.audioBase64)
        this.createdBlobUrls.push(url)
        const audio = new Audio(url)
        this.activeAudio = audio
        await audio.play()
      } catch {
        // Ignore preview error
      }
      return
    }

    if (!isSpeechSynthesisSupported()) return
    window.speechSynthesis.cancel()
    const cleanSample = stripDictationMarkup(firstBlock.cleanText)
    const utt = new SpeechSynthesisUtterance(cleanSample)
    const voice = this.findBrowserVoice(config.browserVoiceURI, config.language)
    if (voice) {
      utt.voice = voice
      utt.lang = voice.lang
    } else {
      utt.lang = config.language === 'hi' ? 'hi-IN' : 'en-IN'
    }
    utt.rate = clamp(plan.estimatedVoiceWpm / 140, 0.90, 1.6)
    utt.pitch = config.pitch ?? 1.0
    window.speechSynthesis.speak(utt)
  }

  public async previewSingleBlock(
    block: DictationBlock,
    config: {
      wpm: number
      language: 'en' | 'hi'
      engineMode: SpeechEngineMode
      ssmlVoiceName: string | null
      browserVoiceURI: string | null
      pitch?: number
    },
  ): Promise<void> {
    this.stopInternal(false)
    if (config.engineMode === 'ssml-wav') {
      try {
        const res = await fetch('/api/tts/calibrate-block', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            block,
            wpm: config.wpm,
            language: config.language,
            voiceName: config.ssmlVoiceName,
          }),
        })
        if (!res.ok) return
        const data = (await res.json()) as { audioBase64?: string }
        if (!data.audioBase64) return
        const url = base64ToWavBlobUrl(data.audioBase64)
        this.createdBlobUrls.push(url)
        const audio = new Audio(url)
        this.activeAudio = audio
        await audio.play()
      } catch {
        // Ignore preview error
      }
      return
    }

    if (!isSpeechSynthesisSupported()) return
    window.speechSynthesis.cancel()
    this.runToken += 1
    const token = this.runToken
    const speechMsEst = Math.max(
      1200,
      block.targetTimeMs - block.totalDefaultPausesMs,
    )
    const blockVoiceWpm =
      block.wordCount > 0 ? (block.wordCount * 60_000) / speechMsEst : 120
    const blockRate = clamp(blockVoiceWpm / 140, 0.90, 1.65)

    const items = block.items
    let idx = 0
    const playNext = () => {
      if (this.runToken !== token || idx >= items.length) return
      const it = items[idx++]
      if (it.kind === 'pause') {
        this.activeTimer = window.setTimeout(
          playNext,
          Math.max(80, Math.round(it.jitteredMs)),
        )
        return
      }
      const rate = it.isSlow ? clamp(blockRate * 0.92, 0.84, 1.65) : blockRate
      this.speakBrowserUtterance(it.speakText, rate, token, playNext)
    }
    playNext()
  }

  // =========================================================================
  // SSML WAV ENGINE (~40-word blocks, pre-measured length, pauseScale [0.7, 1.5])
  // =========================================================================

  private async startSsmlWorkflow(token: number): Promise<void> {
    if (!this.plan || !this.config) return

    this.state = 'calibrating'
    this.emitProgress()

    try {
      // Optional brief lead-in using SSML WAV
      if (this.config.announceStart) {
        this.state = 'intro'
        this.emitProgress()
        const introBlock: DictationBlock = {
          index: -1,
          wordCount: 9,
          targetTimeMs: 4200,
          totalDefaultPausesMs: 900,
          totalJitteredPausesMs: 900,
          cleanText: `Dictation at ${this.config.wpm} words per minute begins now.`,
          items: [
            {
              kind: 'text',
              speakText: `Attention please. Dictation at ${this.config.wpm} words per minute begins now.`,
              evalText: '',
              isSlow: false,
              wordCount: 11,
            },
            {
              kind: 'pause',
              symbol: '|||',
              symbolType: 'sentence',
              label: 'Lead-in pause',
              defaultMs: 900,
              jitteredMs: 900,
            },
          ],
        }
        // Start calibrating Block 0 concurrently while intro plays
        const block0Promise = this.calibrateAndFetchBlock(0, this.currentRate)
        this.blockCache.set(0, block0Promise)

        const introWav = await this.requestRawSsmlWav(
          buildBlockSsml(introBlock, 1.0, 1.0, this.config.language, true),
        )
        if (this.runToken !== token) return
        await this.playWavOnce(introWav.blobUrl, token)
        if (this.runToken !== token) return
      }

      await this.playSsmlBlock(0, token)
    } catch (err) {
      if (this.runToken !== token) return
      this.state = 'error'
      this.emitProgress(
        err instanceof Error ? err.message : 'Failed to synthesize SSML audio',
      )
    }
  }

  private async requestRawSsmlWav(
    ssml: string,
  ): Promise<{ blobUrl: string; durationMs: number }> {
    const dummyBlock: DictationBlock = {
      index: -1,
      wordCount: 10,
      targetTimeMs: 4500,
      totalDefaultPausesMs: 0,
      totalJitteredPausesMs: 0,
      cleanText: '',
      items: [],
    }
    void ssml
    // Reuse calibrate-block cleanly for intro phrase
    const introBlock: DictationBlock = {
      ...dummyBlock,
      items: [
        {
          kind: 'text',
          speakText: `Attention please. Dictation at ${this.config?.wpm ?? 80} words per minute begins now.`,
          evalText: '',
          isSlow: false,
          wordCount: 11,
        },
        {
          kind: 'pause',
          symbol: '|||',
          symbolType: 'sentence',
          label: 'Lead-in pause',
          defaultMs: 900,
          jitteredMs: 900,
        },
      ],
      totalDefaultPausesMs: 900,
      totalJitteredPausesMs: 900,
    }
    const res = await fetch('/api/tts/calibrate-block', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        block: introBlock,
        wpm: 115,
        language: this.config?.language ?? 'en',
        voiceName: this.config?.ssmlVoiceName ?? undefined,
        initialRate: 1.0,
      }),
    })
    if (!res.ok) throw new Error('SSML server returned an error')
    const data = (await res.json()) as {
      audioBase64: string
      durationMs: number
    }
    const blobUrl = base64ToWavBlobUrl(data.audioBase64)
    this.createdBlobUrls.push(blobUrl)
    return { blobUrl, durationMs: data.durationMs }
  }

  private calibrateAndFetchBlock(
    index: number,
    seedRate: number,
  ): Promise<CalibratedBlockAudio> {
    if (!this.plan || !this.config) {
      return Promise.reject(new Error('No active plan'))
    }
    const block = this.plan.blocks[index]
    return fetch('/api/tts/calibrate-block', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        block,
        wpm: this.config.wpm,
        language: this.config.language,
        voiceName: this.config.ssmlVoiceName ?? undefined,
        initialRate: seedRate,
      }),
    }).then(async (res) => {
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string }
        throw new Error(err.error || `Block ${index + 1} calibration failed`)
      }
      const data = (await res.json()) as {
        audioBase64: string
        durationMs: number
        speechTimeMs: number
        targetTimeMs: number
        pauseScale: number
        calibratedRate: number
        iterations?: number
      }
      const blobUrl = base64ToWavBlobUrl(data.audioBase64)
      this.createdBlobUrls.push(blobUrl)
      return {
        block,
        blobUrl,
        durationMs: data.durationMs,
        calibration: {
          blockIndex: index,
          totalBlocks: this.plan!.blocks.length,
          wordCount: block.wordCount,
          targetTimeMs: data.targetTimeMs,
          speechTimeMs: data.speechTimeMs,
          pauseScale: data.pauseScale,
          calibratedRate: data.calibratedRate,
          totalDurationMs: data.durationMs,
          iterations: data.iterations,
        },
      }
    })
  }

  private async playSsmlBlock(index: number, token: number): Promise<void> {
    if (this.runToken !== token || !this.plan || !this.config) return

    if (index >= this.plan.blocks.length) {
      this.finishDictation()
      return
    }

    this.blockIndex = index
    this.state = 'calibrating'
    this.emitProgress()

    let cachedPromise = this.blockCache.get(index)
    if (!cachedPromise) {
      cachedPromise = this.calibrateAndFetchBlock(index, this.currentRate)
      this.blockCache.set(index, cachedPromise)
    }

    const prepared = await cachedPromise
    if (this.runToken !== token) return

    this.currentRate = prepared.calibration.calibratedRate
    this.currentPauseScale = prepared.calibration.pauseScale
    this.lastCalibration = prepared.calibration

    // Pre-buffer next block in the background while current block plays
    if (index + 1 < this.plan.blocks.length && !this.blockCache.has(index + 1)) {
      this.blockCache.set(
        index + 1,
        this.calibrateAndFetchBlock(index + 1, this.currentRate),
      )
    }

    this.state = 'dictating'
    this.emitProgress()

    await this.playWavOnce(prepared.blobUrl, token)
    if (this.runToken !== token) return

    this.accumulatedElapsedMs += prepared.durationMs
    this.wordsCompletedBeforeBlock += prepared.block.wordCount

    await this.playSsmlBlock(index + 1, token)
  }

  private playWavOnce(blobUrl: string, token: number): Promise<void> {
    return new Promise((resolve, reject) => {
      const audio = new Audio(blobUrl)
      audio.volume = this.config?.volume ?? 1.0
      this.activeAudio = audio

      audio.onended = () => {
        if (this.activeAudio === audio) this.activeAudio = null
        resolve()
      }
      audio.onerror = () => {
        if (this.activeAudio === audio) this.activeAudio = null
        if (this.runToken === token) {
          reject(new Error('Audio playback failed'))
        } else {
          resolve()
        }
      }

      audio.play().catch((err) => {
        if (this.runToken === token) reject(err)
        else resolve()
      })
    })
  }

  // =========================================================================
  // BROWSER WEB SPEECH FALLBACK (uses same 40-word blocks & symbol pauses)
  // =========================================================================

  private startBrowserWorkflow(token: number): void {
    if (!this.config || !this.plan) return

    this.activeStartTimestamp = performance.now()
    if (this.config.announceStart) {
      this.state = 'intro'
      this.emitProgress()
      const introText = `Attention please. Dictation at ${this.config.wpm} words per minute begins now.`
      this.speakBrowserUtterance(introText, 1.0, token, () => {
        if (this.runToken !== token) return
        this.activeTimer = window.setTimeout(() => {
          if (this.runToken !== token) return
          this.beginBrowserBlock(0, token)
        }, 900)
      })
    } else {
      this.beginBrowserBlock(0, token)
    }
  }

  private beginBrowserBlock(index: number, token: number): void {
    if (this.runToken !== token || !this.plan) return
    if (index >= this.plan.blocks.length) {
      this.finishDictation()
      return
    }
    this.blockIndex = index
    this.browserItemIdx = 0
    this.browserBlockSpeechAccumMs = 0
    this.activeStartTimestamp = performance.now()
    this.state = 'dictating'
    this.emitProgress()
    this.runBrowserBlockItem(token)
  }

  private runBrowserBlockItem(token: number): void {
    if (this.runToken !== token || !this.plan || !this.config) return

    const block = this.plan.blocks[this.blockIndex]
    if (!block) {
      this.finishDictation()
      return
    }

    if (this.browserItemIdx >= block.items.length) {
      // Block finished: compute observed speechTimeMs & pauseScale in [0.7, 1.5] for next block
      const totalPauses = Math.max(1, block.totalJitteredPausesMs)
      const observedScale =
        block.totalJitteredPausesMs > 0
          ? (block.targetTimeMs - this.browserBlockSpeechAccumMs) / totalPauses
          : 1.0

      if (observedScale < 0.65 || observedScale > 2.8) {
        const idealSpeech = Math.max(
          block.targetTimeMs * 0.4,
          block.targetTimeMs - block.totalJitteredPausesMs,
        )
        this.currentRate = clamp(
          this.currentRate * (this.browserBlockSpeechAccumMs / idealSpeech),
          0.90,
          1.8,
        )
      }
      this.browserPauseCarryScale = clamp(observedScale, 0.65, 3.4)
      this.currentPauseScale = this.browserPauseCarryScale
      this.lastCalibration = {
        blockIndex: this.blockIndex,
        totalBlocks: this.plan.blocks.length,
        wordCount: block.wordCount,
        targetTimeMs: block.targetTimeMs,
        speechTimeMs: Math.round(this.browserBlockSpeechAccumMs),
        pauseScale: Number(this.browserPauseCarryScale.toFixed(3)),
        calibratedRate: Number(this.currentRate.toFixed(3)),
        totalDurationMs: Math.round(
          this.browserBlockSpeechAccumMs +
            block.totalJitteredPausesMs * this.browserPauseCarryScale,
        ),
      }

      const elapsedBlockMs = performance.now() - this.activeStartTimestamp
      const remainingPadMs =
        block.totalJitteredPausesMs === 0 && elapsedBlockMs < block.targetTimeMs - 200
          ? Math.min(4000, Math.round(block.targetTimeMs - elapsedBlockMs))
          : 0

      const advanceBlock = () => {
        if (this.runToken !== token) return
        this.accumulatedElapsedMs += performance.now() - this.activeStartTimestamp
        this.wordsCompletedBeforeBlock += block.wordCount
        this.beginBrowserBlock(this.blockIndex + 1, token)
      }

      if (remainingPadMs > 0) {
        this.state = 'breathing'
        this.activeBreakLabel = 'Target pacing gap'
        this.emitProgress()
        this.activeTimer = window.setTimeout(advanceBlock, remainingPadMs)
      } else {
        advanceBlock()
      }
      return
    }

    const item = block.items[this.browserItemIdx]
    if (item.kind === 'pause') {
      this.state = 'breathing'
      this.activeBreakLabel = item.label
      const waitMs = Math.max(
        60,
        Math.round(item.jitteredMs * this.browserPauseCarryScale),
      )
      this.emitProgress()
      this.browserItemIdx += 1
      this.activeTimer = window.setTimeout(() => {
        if (this.runToken !== token) return
        this.runBrowserBlockItem(token)
      }, waitMs)
      return
    }

    // Group consecutive non-slow text items between explicit pauses if any
    this.state = 'dictating'
    this.activeBreakLabel = ''
    const phraseRate = item.isSlow
      ? clamp(this.currentRate * 0.92, 0.84, 1.8)
      : this.currentRate
    const speakStart = performance.now()
    this.emitProgress()

    this.speakBrowserUtterance(item.speakText, phraseRate, token, () => {
      if (this.runToken !== token) return
      this.browserBlockSpeechAccumMs += performance.now() - speakStart
      this.browserItemIdx += 1
      this.runBrowserBlockItem(token)
    })
  }

  private speakBrowserUtterance(
    text: string,
    rate: number,
    token: number,
    onDone: () => void,
  ): void {
    if (!this.config || !isSpeechSynthesisSupported()) return

    const utt = new SpeechSynthesisUtterance(text)
    const voice = this.findBrowserVoice(
      this.config.browserVoiceURI,
      this.config.language,
    )
    if (voice) {
      utt.voice = voice
      utt.lang = voice.lang
    } else {
      utt.lang = this.config.language === 'hi' ? 'hi-IN' : 'en-IN'
    }
    utt.rate = rate
    utt.pitch = this.config.pitch ?? 1.0
    utt.volume = this.config.volume ?? 1.0

    let settled = false
    const finishOnce = () => {
      if (settled) return
      settled = true
      if (this.watchdogTimer !== null) {
        window.clearTimeout(this.watchdogTimer)
        this.watchdogTimer = null
      }
      if (this.runToken === token) onDone()
    }

    utt.onend = finishOnce
    utt.onerror = (ev) => {
      if (ev.error === 'interrupted' || ev.error === 'canceled') return
      finishOnce()
    }

    const wc = text.split(/\s+/).length
    this.watchdogTimer = window.setTimeout(
      finishOnce,
      Math.max(10_000, Math.round((wc / 40) * 60_000 + 6000)),
    )
    window.speechSynthesis.speak(utt)
  }

  private findBrowserVoice(
    voiceURI: string | null,
    language: 'en' | 'hi',
  ): SpeechSynthesisVoice | null {
    const voices = window.speechSynthesis.getVoices()
    if (voiceURI) {
      const exact = voices.find((v) => v.voiceURI === voiceURI)
      if (exact) return exact
    }
    return getSortedVoices(language)[0]?.raw ?? null
  }

  private finishDictation(): void {
    this.clearTimers()
    if (this.tickerTimer !== null) {
      window.clearInterval(this.tickerTimer)
      this.tickerTimer = null
    }
    this.state = 'completed'
    this.emitProgress()
    this.onComplete()
  }

  private stopInternal(emitIdle: boolean): void {
    this.runToken += 1
    this.clearTimers()
    if (this.tickerTimer !== null) {
      window.clearInterval(this.tickerTimer)
      this.tickerTimer = null
    }
    if (this.activeAudio) {
      this.activeAudio.pause()
      this.activeAudio.src = ''
      this.activeAudio = null
    }
    for (const url of this.createdBlobUrls) {
      URL.revokeObjectURL(url)
    }
    this.createdBlobUrls = []
    this.blockCache.clear()

    if (isSpeechSynthesisSupported()) {
      window.speechSynthesis.cancel()
    }
    if (emitIdle) {
      this.state = 'idle'
      this.blockIndex = 0
      this.wordsCompletedBeforeBlock = 0
      this.accumulatedElapsedMs = 0
      this.emitProgress()
    }
  }

  private clearTimers(): void {
    if (this.activeTimer !== null) {
      window.clearTimeout(this.activeTimer)
      this.activeTimer = null
    }
    if (this.watchdogTimer !== null) {
      window.clearTimeout(this.watchdogTimer)
      this.watchdogTimer = null
    }
  }

  private emitProgress(errorMessage?: string): void {
    const plan = this.plan
    const totalWords = plan?.totalWords ?? 0
    const expectedTotalMs = plan?.targetTimeMs ?? 0
    const totalBlocks = plan?.blocks.length ?? 0

    let elapsedMs = this.accumulatedElapsedMs
    let wordsDictated = this.wordsCompletedBeforeBlock

    if (this.state === 'completed') {
      wordsDictated = totalWords
      elapsedMs = Math.max(elapsedMs, expectedTotalMs)
    } else if (
      this.config?.engineMode === 'ssml-wav' &&
      this.activeAudio &&
      this.state === 'dictating'
    ) {
      const audioPosMs = (this.activeAudio.currentTime || 0) * 1000
      const audioDurMs =
        Number.isFinite(this.activeAudio.duration) &&
        this.activeAudio.duration > 0
          ? this.activeAudio.duration * 1000
          : (this.lastCalibration?.totalDurationMs ?? 1)
      elapsedMs += audioPosMs
      const blockWords = plan?.blocks[this.blockIndex]?.wordCount ?? 0
      const frac = clamp(audioPosMs / Math.max(1, audioDurMs), 0, 1)
      wordsDictated = Math.min(
        totalWords,
        this.wordsCompletedBeforeBlock + Math.floor(blockWords * frac),
      )
    } else if (
      this.config?.engineMode === 'browser-tts' &&
      (this.state === 'dictating' || this.state === 'breathing')
    ) {
      elapsedMs += performance.now() - this.activeStartTimestamp
      const block = plan?.blocks[this.blockIndex]
      if (block) {
        let blockWordsDone = 0
        for (let k = 0; k < this.browserItemIdx && k < block.items.length; k++) {
          const it = block.items[k]
          if (it.kind === 'text') blockWordsDone += it.wordCount
        }
        wordsDictated = Math.min(
          totalWords,
          this.wordsCompletedBeforeBlock + blockWordsDone,
        )
      }
    }

    const effectiveWpm =
      elapsedMs > 4000 && wordsDictated > 0
        ? Math.round((wordsDictated * 60_000) / elapsedMs)
        : (this.config?.wpm ?? 0)

    const currentBlock = plan?.blocks[this.blockIndex]

    this.onProgress({
      state: this.state,
      engineMode: this.config?.engineMode ?? 'ssml-wav',
      currentBlockIndex: this.blockIndex,
      totalBlocks,
      wordsDictated,
      totalWords,
      elapsedMs: Math.round(elapsedMs),
      expectedTotalMs,
      effectiveWpm,
      currentRate: this.currentRate,
      currentPauseScale: this.currentPauseScale,
      currentChunkText: currentBlock?.cleanText ?? '',
      activeBreakLabel: this.activeBreakLabel,
      lastCalibration: this.lastCalibration,
      errorMessage,
    })
  }
}
