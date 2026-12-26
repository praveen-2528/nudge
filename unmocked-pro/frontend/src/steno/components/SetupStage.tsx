import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  Eraser,
  FileText,
  PauseCircle,
  Play,
  Radio,
  Sliders,
  Sparkles,
  Trash2,
  Volume2,
  Wand2,
} from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { SAMPLE_PASSAGES } from '../data/samplePassages'
import {
  buildStenoPassagePrompt,
  cleanPastedAiPassage,
  DIFFICULTY_OPTIONS,
  PASSAGE_TOPIC_PRESETS,
  resolveTopicDescription,
  type PassageDifficulty,
  type PassageTopicPresetId,
} from '../dictation/promptBuilder'
import type {
  SpeechEngineMode,
  SpeechVoiceOption,
  SsmlServerVoice,
} from '../dictation/speechEngine'
import {
  autoAnnotateWithSymbols,
  getSymbolPauseDefaultsMs,
  parseSymbolPassage,
  stripDictationMarkup,
  SUPPORTED_WPM_PRESETS,
  type DictationBlock,
} from '../dictation/symbolParser'
import {
  CANDIDATE_CATEGORIES,
  computeTranscriptionSeconds,
  getPermissibleErrorPercent,
  GRADE_SPECS,
  type TranscriptionTimerMode,
} from '../engine/sscConstants'
import type {
  CandidateCategory,
  ExamGrade,
  ExamLanguage,
  PunctuationStrictness,
} from '../engine/types'
import { formatDuration } from '../utils/formatters'

export interface TestConfig {
  passageTitle: string
  masterText: string
  grade: ExamGrade
  category: CandidateCategory
  language: ExamLanguage
  wpm: number
  engineMode: SpeechEngineMode
  ssmlVoiceName: string | null
  browserVoiceURI: string | null
  pitch: number
  announceStart: boolean
  timerMode: TranscriptionTimerMode
  customMinutes: number
  readingMinutes: number
  strictExamTyping: boolean
  punctuationStrictness: PunctuationStrictness
  repeatedSpellingCountsOnce: boolean
  acceptUsUkVariants: boolean
  dictationMinutes: number
  targetWords: number
  topicPresetId: PassageTopicPresetId
  customTopic: string
  difficulty: PassageDifficulty
  includeBreakSymbols: boolean
}

interface SetupStageProps {
  config: TestConfig
  ssmlSupported: boolean
  ssmlVoices: SsmlServerVoice[]
  browserVoices: SpeechVoiceOption[]
  speechSupported: boolean
  onChange: (patch: Partial<TestConfig>) => void
  onTestVoice: () => void
  onTestBlock: (block: DictationBlock) => void
  onStartDictation: () => void
  onSkipToTranscription: () => void
}

const DICTATION_MINUTE_PRESETS = [2, 3, 5, 7, 10]
const WORD_COUNT_PRESETS = [200, 400, 600, 800, 1000]

export function SetupStage({
  config,
  ssmlSupported,
  ssmlVoices,
  browserVoices,
  speechSupported,
  onChange,
  onTestVoice,
  onTestBlock,
  onStartDictation,
  onSkipToTranscription,
}: SetupStageProps) {
  const [setupStep, setSetupStep] = useState<'variables' | 'prompt'>(() =>
    config.masterText.trim().length > 0 ? 'prompt' : 'variables',
  )
  const [passageTab, setPassageTab] = useState<'edit' | 'preview'>('edit')
  const [copiedPrompt, setCopiedPrompt] = useState(false)
  const [clipboardFeedback, setClipboardFeedback] = useState<string | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  const pauseDefaults = useMemo(
    () => getSymbolPauseDefaultsMs(config.wpm),
    [config.wpm],
  )

  const symbolButtons = useMemo(
    () => [
      {
        label: `| (${pauseDefaults.breath}ms)`,
        insert: ' | ',
        hint: `Short phrase gap @ ${config.wpm} WPM (${pauseDefaults.breath}ms)`,
      },
      {
        label: `|| (${pauseDefaults.clause}ms)`,
        insert: ' || ',
        hint: `Clause break @ ${config.wpm} WPM (${pauseDefaults.clause}ms)`,
      },
      {
        label: `||| (${pauseDefaults.sentence}ms)`,
        insert: ' ||| ',
        hint: `Sentence end @ ${config.wpm} WPM (${pauseDefaults.sentence}ms)`,
      },
      {
        label: `¶ (${pauseDefaults.paragraph}ms)`,
        insert: '\n\n¶ ',
        hint: `New paragraph @ ${config.wpm} WPM (${pauseDefaults.paragraph}ms)`,
      },
      {
        label: '~word~ (92%)',
        insert: '~word~',
        hint: 'Slow word slightly for names, figures & tough outlines',
      },
      {
        label: '{Rs.=rupees}',
        insert: '{Rs.=rupees}',
        hint: 'Pronunciation alias: speaks right side, grades left side',
      },
    ],
    [pauseDefaults, config.wpm],
  )

  const parsedPlan = useMemo(
    () => parseSymbolPassage(config.masterText, config.wpm, () => 0.5),
    [config.masterText, config.wpm],
  )

  const transcriptionSecondsForTarget = useMemo(
    () =>
      computeTranscriptionSeconds(
        config.targetWords,
        config.grade,
        config.language,
        config.timerMode,
        config.customMinutes,
      ),
    [
      config.targetWords,
      config.grade,
      config.language,
      config.timerMode,
      config.customMinutes,
    ],
  )

  const transcriptionSeconds = useMemo(
    () =>
      computeTranscriptionSeconds(
        parsedPlan.totalWords || config.targetWords,
        config.grade,
        config.language,
        config.timerMode,
        config.customMinutes,
      ),
    [
      parsedPlan.totalWords,
      config.targetWords,
      config.grade,
      config.language,
      config.timerMode,
      config.customMinutes,
    ],
  )

  const cutoffPercent = getPermissibleErrorPercent(config.grade, config.category)
  const canStart = parsedPlan.totalWords > 0
  const canAudioRun =
    config.engineMode === 'ssml-wav' ? ssmlSupported : speechSupported

  const selectedBrowserVoice =
    browserVoices.find((v) => v.voiceURI === config.browserVoiceURI) ??
    browserVoices[0] ??
    null

  const transcriptionTimeLabel = useMemo(() => {
    if (config.timerMode === 'ssc-full') {
      return `Official ${GRADE_SPECS[config.grade].transcriptionMinutes[config.language]} min (${GRADE_SPECS[config.grade].shortLabel} ${config.language.toUpperCase()})`
    }
    if (config.timerMode === 'custom') {
      return `${config.customMinutes} min (Custom)`
    }
    return `${formatDuration(transcriptionSecondsForTarget)} (SSC Auto-Scaled)`
  }, [
    config.timerMode,
    config.grade,
    config.language,
    config.customMinutes,
    transcriptionSecondsForTarget,
  ])

  const generatedPrompt = useMemo(
    () =>
      buildStenoPassagePrompt({
        grade: config.grade,
        category: config.category,
        language: config.language,
        wpm: config.wpm,
        dictationMinutes: config.dictationMinutes,
        targetWords: config.targetWords,
        transcriptionTimeLabel,
        topicPresetId: config.topicPresetId,
        customTopic: config.customTopic,
        difficulty: config.difficulty,
        includeBreakSymbols: config.includeBreakSymbols,
      }),
    [
      config.grade,
      config.category,
      config.language,
      config.wpm,
      config.dictationMinutes,
      config.targetWords,
      transcriptionTimeLabel,
      config.topicPresetId,
      config.customTopic,
      config.difficulty,
      config.includeBreakSymbols,
    ],
  )

  const handleGradeChange = (grade: ExamGrade) => {
    const nextWpm = GRADE_SPECS[grade].wpm
    onChange({
      grade,
      wpm: nextWpm,
      targetWords: Math.max(40, Math.round(config.dictationMinutes * nextWpm)),
    })
  }

  const handleWpmChange = (nextWpm: number) => {
    onChange({
      wpm: nextWpm,
      targetWords: Math.max(40, Math.round(config.dictationMinutes * nextWpm)),
    })
  }

  const handleDurationChange = (minutes: number) => {
    const safeMin = Math.max(0.5, Math.min(30, minutes))
    onChange({
      dictationMinutes: safeMin,
      targetWords: Math.max(40, Math.round(safeMin * config.wpm)),
    })
  }

  const handleTargetWordsChange = (words: number) => {
    const safeWords = Math.max(40, Math.min(2500, Math.round(words || 40)))
    const approxMin = Math.max(
      0.5,
      Math.round((safeWords / Math.max(40, config.wpm)) * 10) / 10,
    )
    onChange({
      targetWords: safeWords,
      dictationMinutes: approxMin,
    })
  }

  const applyAiPassageText = (rawText: string) => {
    const { title, passage } = cleanPastedAiPassage(rawText)
    const finalPassage =
      passage &&
      config.includeBreakSymbols &&
      !/[|¶]/.test(passage)
        ? autoAnnotateWithSymbols(passage, config.wpm)
        : passage
    const patch: Partial<TestConfig> = { masterText: finalPassage }
    if (title) {
      patch.passageTitle = title
    } else if (
      !config.passageTitle.trim() ||
      config.passageTitle === 'Custom Passage'
    ) {
      patch.passageTitle = resolveTopicDescription(
        config.topicPresetId,
        config.customTopic,
      ).slice(0, 80)
    }
    onChange(patch)
  }

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(generatedPrompt)
      setCopiedPrompt(true)
      window.setTimeout(() => setCopiedPrompt(false), 2400)
    } catch {
      setCopiedPrompt(false)
      setClipboardFeedback('Select & copy the prompt text manually if clipboard permission is blocked.')
    }
  }

  const handlePasteFromClipboard = async () => {
    setClipboardFeedback(null)
    try {
      const clip = await navigator.clipboard.readText()
      if (!clip || !clip.trim()) {
        setClipboardFeedback('Clipboard is empty — copy your AI passage first, or paste with Ctrl+V.')
        return
      }
      applyAiPassageText(clip)
      setPassageTab('edit')
      setClipboardFeedback('Pasted & formatted cleanly!')
      window.setTimeout(() => setClipboardFeedback(null), 2600)
    } catch {
      setClipboardFeedback('Clipboard access blocked by browser — click inside the box below and press Ctrl+V.')
    }
  }

  const handleTextareaPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const raw = e.clipboardData?.getData('text')
    if (!raw) return
    const looksLikeAiOutput =
      /^```/m.test(raw.trim()) ||
      /^(?:\*\*)?TITLE(?:\*\*)?\s*[:\-]/im.test(raw) ||
      /^(sure[,!.:]|here is|here's|below is|certainly[,!.:])/im.test(raw.trim())
    if (looksLikeAiOutput && !config.masterText.trim()) {
      e.preventDefault()
      applyAiPassageText(raw)
    }
  }

  const insertSymbolAtCaret = (snippet: string) => {
    const el = textareaRef.current
    if (!el) {
      onChange({ masterText: `${config.masterText}${snippet}` })
      return
    }
    const start = el.selectionStart ?? config.masterText.length
    const end = el.selectionEnd ?? config.masterText.length
    const selected = config.masterText.slice(start, end)
    let insertion = snippet
    if (snippet === '~word~' && selected) {
      insertion = `~${selected}~`
    } else if (snippet === '{Rs.=rupees}' && selected) {
      insertion = `{${selected}=${selected}}`
    }
    const nextText =
      config.masterText.slice(0, start) +
      insertion +
      config.masterText.slice(end)
    onChange({ masterText: nextText })
    window.requestAnimationFrame(() => {
      el.focus()
      const caret = start + insertion.length
      el.setSelectionRange(caret, caret)
    })
  }

  const loadSampleAndOpenPaste = (sample: (typeof SAMPLE_PASSAGES)[number]) => {
    const sampleWords = parseSymbolPassage(sample.text, sample.recommendedWpm, () => 0.5).totalWords
    onChange({
      masterText: sample.text,
      passageTitle: sample.title,
      grade: sample.recommendedGrade,
      wpm: sample.recommendedWpm,
      targetWords: sampleWords,
      dictationMinutes: Math.max(0.5, Math.round((sampleWords / sample.recommendedWpm) * 10) / 10),
    })
    setSetupStep('prompt')
  }

  const totalPausesCount =
    parsedPlan.symbolCounts.breath +
    parsedPlan.symbolCounts.clause +
    parsedPlan.symbolCounts.sentence +
    parsedPlan.symbolCounts.paragraph

  const targetMatchRatio =
    config.targetWords > 0 ? parsedPlan.totalWords / config.targetWords : 0
  const isWordTargetReady =
    parsedPlan.totalWords > 0 && targetMatchRatio >= 0.75 && targetMatchRatio <= 1.3

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Guided Exam-Style Setup Sub-Stepper (Variables -> AI Prompt & Paste) */}
      <div className="steno-subflow-bar">
        <button
          type="button"
          className={`steno-subflow-tab ${setupStep === 'variables' ? 'active' : ''}`}
          onClick={() => setSetupStep('variables')}
        >
          <span className="steno-subflow-num">1</span>
          <span>Configure Exam Variables &amp; Topic</span>
        </button>
        <ArrowRight size={15} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
        <button
          type="button"
          className={`steno-subflow-tab ${setupStep === 'prompt' ? 'active' : ''}`}
          onClick={() => setSetupStep('prompt')}
        >
          <span className="steno-subflow-num">2</span>
          <span>Copy AI Prompt &amp; Paste Passage</span>
          {parsedPlan.totalWords > 0 && (
            <span className="steno-subflow-count">
              {parsedPlan.totalWords}w
            </span>
          )}
        </button>
        <span style={{ flex: 1 }} />
        <span className="steno-subflow-hint">
          Same UnMocked AI workflow: select exam settings &rarr; copy prompt to any AI &rarr; paste &amp; start!
        </span>
      </div>

      {setupStep === 'variables' ? (
        <div className="setup-grid">
          {/* Left Column: All Exam, Time, Word Count, WPM & Passage Topic Variables */}
          <section className="card" aria-label="Configure Steno Variables">
            <h2 className="card-title">
              <Sliders
                size={18}
                style={{ verticalAlign: '-3px', marginRight: 6 }}
              />
              Step 1: Select Steno Test Variables &amp; Passage Scope
            </h2>
            <p className="card-subtitle">
              Choose WPM speed, dictation length, word count, transcription time, and topic — we will build an exact AI prompt for you to copy.
            </p>

            {/* Exam Grade + Language */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1.6fr 1fr',
                gap: 12,
                marginBottom: 14,
              }}
            >
              <div>
                <span className="field-label">SSC Grade Standard</span>
                <div className="segmented-control">
                  <button
                    type="button"
                    className={`segmented-btn ${
                      config.grade === 'grade-d' ? 'active' : ''
                    }`}
                    onClick={() => handleGradeChange('grade-d')}
                  >
                    <span className="segmented-btn-title">Grade D (80 WPM)</span>
                    <span className="segmented-btn-sub">50m EN &bull; 7% UR</span>
                  </button>
                  <button
                    type="button"
                    className={`segmented-btn ${
                      config.grade === 'grade-c' ? 'active' : ''
                    }`}
                    onClick={() => handleGradeChange('grade-c')}
                  >
                    <span className="segmented-btn-title">Grade C (100 WPM)</span>
                    <span className="segmented-btn-sub">40m EN &bull; 5% UR</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="field-label" htmlFor="steno-lang-select">
                  <span>Language</span>
                </label>
                <select
                  id="steno-lang-select"
                  aria-label="Language"
                  className="select"
                  value={config.language}
                  onChange={(e) =>
                    onChange({ language: e.target.value as ExamLanguage })
                  }
                >
                  <option value="en">English (SSC)</option>
                  <option value="hi">Hindi (Devanagari)</option>
                </select>
                <div style={{ marginTop: 6 }}>
                  <select
                    aria-label="Candidate Category"
                    className="select"
                    value={config.category}
                    onChange={(e) =>
                      onChange({ category: e.target.value as CandidateCategory })
                    }
                  >
                    {CANDIDATE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* WPM Selector */}
            <div className="field-group">
              <div className="field-label">
                <span>Dictation Speed (WPM)</span>
                <span style={{ color: 'var(--accent)', fontWeight: 700 }}>
                  {config.wpm} WPM
                </span>
              </div>
              <div className="wpm-pills">
                {SUPPORTED_WPM_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`wpm-pill ${config.wpm === preset ? 'active' : ''}`}
                    onClick={() => handleWpmChange(preset)}
                  >
                    {preset} WPM
                  </button>
                ))}
              </div>
              <div className="range-row">
                <input
                  type="range"
                  min={50}
                  max={130}
                  step={5}
                  value={config.wpm}
                  onChange={(e) => handleWpmChange(Number(e.target.value))}
                  aria-label="Custom WPM slider"
                />
                <span className="wpm-badge">{config.wpm} WPM</span>
              </div>
            </div>

            {/* Dictation Duration <-> Number of Words */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 12,
                marginBottom: 14,
              }}
            >
              <div>
                <div className="field-label">
                  <span>Dictation Duration</span>
                  <span style={{ color: 'var(--accent)' }}>
                    {config.dictationMinutes} min
                  </span>
                </div>
                <div className="wpm-pills" style={{ marginBottom: 8 }}>
                  {DICTATION_MINUTE_PRESETS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`wpm-pill ${
                        Math.abs(config.dictationMinutes - m) < 0.05 ? 'active' : ''
                      }`}
                      onClick={() => handleDurationChange(m)}
                    >
                      {m}m{m === 10 ? ' (SSC)' : ''}
                    </button>
                  ))}
                </div>
                <input
                  id="dictation-minutes-input"
                  type="number"
                  min={0.5}
                  max={30}
                  step={0.5}
                  className="input"
                  value={config.dictationMinutes}
                  onChange={(e) =>
                    handleDurationChange(Number(e.target.value) || 1)
                  }
                  aria-label="Custom dictation duration in minutes"
                />
              </div>

              <div>
                <div className="field-label">
                  <span>Number of Words</span>
                  <span style={{ color: 'var(--accent)' }}>
                    {config.targetWords} words
                  </span>
                </div>
                <div className="wpm-pills" style={{ marginBottom: 8 }}>
                  {WORD_COUNT_PRESETS.map((w) => (
                    <button
                      key={w}
                      type="button"
                      className={`wpm-pill ${
                        config.targetWords === w ? 'active' : ''
                      }`}
                      onClick={() => handleTargetWordsChange(w)}
                    >
                      {w}w
                    </button>
                  ))}
                </div>
                <input
                  id="target-words-input"
                  type="number"
                  min={40}
                  max={2500}
                  step={20}
                  className="input"
                  value={config.targetWords}
                  onChange={(e) =>
                    handleTargetWordsChange(Number(e.target.value) || 40)
                  }
                  aria-label="Target passage word count"
                />
              </div>
            </div>

            {/* Transcription Time & Reading Time */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 12,
                marginBottom: 14,
              }}
            >
              <div>
                <label className="field-label" htmlFor="timer-mode">
                  <span>Transcription Time</span>
                </label>
                <select
                  id="timer-mode"
                  className="select"
                  value={config.timerMode}
                  onChange={(e) =>
                    onChange({
                      timerMode: e.target.value as TranscriptionTimerMode,
                    })
                  }
                >
                  <option value="ssc-proportional">
                    SSC Auto-Scaled ({formatDuration(transcriptionSecondsForTarget)})
                  </option>
                  <option value="ssc-full">
                    Official Full (
                    {GRADE_SPECS[config.grade].transcriptionMinutes[config.language]}m)
                  </option>
                  <option value="custom">Custom Minutes</option>
                </select>
                {config.timerMode === 'custom' && (
                  <input
                    id="custom-minutes"
                    type="number"
                    min={1}
                    max={120}
                    className="input"
                    style={{ marginTop: 6 }}
                    value={config.customMinutes}
                    onChange={(e) =>
                      onChange({
                        customMinutes: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    placeholder="Minutes"
                  />
                )}
              </div>

              <div>
                <label className="field-label" htmlFor="reading-time">
                  <span>Shorthand Reading Window</span>
                </label>
                <select
                  id="reading-time"
                  className="select"
                  value={config.readingMinutes}
                  onChange={(e) =>
                    onChange({ readingMinutes: Number(e.target.value) })
                  }
                >
                  <option value={0}>None (Type Immediately)</option>
                  <option value={2}>2 min Quick Read</option>
                  <option value={10}>10 min (Official SSC)</option>
                </select>
              </div>
            </div>

            {/* Passage Genre, Topic & Difficulty */}
            <div className="field-group">
              <span className="field-label">Passage Genre &amp; Difficulty</span>
              <div className="preset-strip" style={{ marginBottom: 8 }}>
                {PASSAGE_TOPIC_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className={`preset-chip ${
                      config.topicPresetId === preset.id ? 'active' : ''
                    }`}
                    onClick={() => onChange({ topicPresetId: preset.id })}
                    title={preset.description}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.4fr 1fr',
                  gap: 10,
                }}
              >
                <input
                  id="custom-topic-input"
                  type="text"
                  className="input"
                  value={config.customTopic}
                  onChange={(e) => onChange({ customTopic: e.target.value })}
                  placeholder={
                    config.topicPresetId === 'custom'
                      ? 'Enter exact topic (e.g., AI Governance & Digital Bill)...'
                      : 'Optional focus (e.g., Union Budget, Green Hydrogen)...'
                  }
                />
                <select
                  aria-label="Passage Difficulty"
                  className="select"
                  value={config.difficulty}
                  onChange={(e) =>
                    onChange({ difficulty: e.target.value as PassageDifficulty })
                  }
                >
                  {DIFFICULTY_OPTIONS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* AI Notation & Exam Box Options */}
            <div
              style={{
                borderTop: '1px solid var(--border)',
                paddingTop: 8,
                marginTop: 4,
              }}
            >
              <div className="toggle-row">
                <div>
                  <div className="toggle-title">
                    Include Small Word-Group Gaps (<code>|</code>, <code>||</code>, <code>|||</code>, <code>¶</code>) in AI Prompt
                  </div>
                  <div className="toggle-desc">
                    Keeps voice crisp at all WPMs by spacing gaps (<code>{pauseDefaults.breath}ms</code> per <code>|</code> @ {config.wpm} WPM) instead of dragging words
                  </div>
                </div>
                <input
                  type="checkbox"
                  aria-label="Include Break Symbols in AI Prompt"
                  checked={config.includeBreakSymbols}
                  onChange={(e) =>
                    onChange({ includeBreakSymbols: e.target.checked })
                  }
                />
              </div>

              <div className="toggle-row">
                <div>
                  <div className="toggle-title">Exam-Mode Typing Box</div>
                  <div className="toggle-desc">
                    Disable spellcheck, autocorrect &amp; copy-paste during transcription
                  </div>
                </div>
                <input
                  type="checkbox"
                  aria-label="Exam-Mode Typing Box"
                  checked={config.strictExamTyping}
                  onChange={(e) =>
                    onChange({ strictExamTyping: e.target.checked })
                  }
                />
              </div>

              <div className="toggle-row">
                <div>
                  <div className="toggle-title">Strict Comma / Semicolon Check</div>
                  <div className="toggle-desc">
                    Off = Official SSC (full stops only); On = penalize commas (0.5)
                  </div>
                </div>
                <input
                  type="checkbox"
                  aria-label="Strict Comma Check"
                  checked={config.punctuationStrictness === 'strict'}
                  onChange={(e) =>
                    onChange({
                      punctuationStrictness: e.target.checked
                        ? 'strict'
                        : 'official',
                    })
                  }
                />
              </div>
            </div>
          </section>

          {/* Right Column: Voice Calibration, Summary & Next Step CTA */}
          <aside className="card" aria-label="Voice Settings and Generate Prompt">
            <h2 className="card-title">
              <Volume2
                size={18}
                style={{ verticalAlign: '-3px', marginRight: 6 }}
              />
              Voice &amp; Blueprint Summary
            </h2>
            <p className="card-subtitle">
              Test your dictator voice now, then generate your custom AI passage prompt.
            </p>

            {/* Voice Selection */}
            <div className="field-group">
              <div className="field-label">
                <span>Audio Engine &amp; Voice</span>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  {config.engineMode === 'ssml-wav' && ssmlSupported ? (
                    <span className="badge badge-pass">True SSML &lt;break&gt;</span>
                  ) : selectedBrowserVoice ? (
                    <span className="badge badge-info">
                      {selectedBrowserVoice.tierLabel}
                    </span>
                  ) : null}
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={onTestVoice}
                    disabled={!canAudioRun}
                  >
                    <Volume2 size={14} />
                    Test Voice
                  </button>
                </div>
              </div>

              <select
                aria-label="TTS Engine Mode"
                className="select"
                style={{ marginBottom: 8 }}
                value={config.engineMode}
                onChange={(e) =>
                  onChange({ engineMode: e.target.value as SpeechEngineMode })
                }
              >
                {ssmlSupported && (
                  <option value="ssml-wav">
                    SSML Studio WAV (Exact &lt;break&gt; &amp; Calibration)
                  </option>
                )}
                <option value="browser-tts">
                  Browser Speech (Edge Natural Neural / Chrome Voice)
                </option>
              </select>

              {config.engineMode === 'ssml-wav' && ssmlSupported ? (
                <select
                  aria-label="SSML Voice"
                  className="select"
                  value={config.ssmlVoiceName ?? ''}
                  onChange={(e) =>
                    onChange({ ssmlVoiceName: e.target.value || null })
                  }
                >
                  {ssmlVoices.map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name} ({v.language}, {v.gender})
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  aria-label="Browser Speech Voice"
                  className="select"
                  value={config.browserVoiceURI ?? ''}
                  onChange={(e) =>
                    onChange({ browserVoiceURI: e.target.value || null })
                  }
                  disabled={!speechSupported || browserVoices.length === 0}
                >
                  {browserVoices.length === 0 ? (
                    <option value="">System Default Voice</option>
                  ) : (
                    browserVoices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang}) [{v.tierLabel}]
                      </option>
                    ))
                  )}
                </select>
              )}
            </div>

            {/* Selected Variable Summary Box */}
            <div className="steno-summary-card">
              <div className="steno-summary-row">
                <span>Standard</span>
                <strong>
                  {GRADE_SPECS[config.grade].shortLabel} ({config.category} &le;{' '}
                  {cutoffPercent.toFixed(1)}%)
                </strong>
              </div>
              <div className="steno-summary-row">
                <span>Language &amp; Speed</span>
                <strong>
                  {config.language === 'hi' ? 'Hindi' : 'English'} &bull;{' '}
                  {config.wpm} WPM
                </strong>
              </div>
              <div className="steno-summary-row">
                <span>Dictation Target</span>
                <strong>
                  {config.targetWords} words (~{config.dictationMinutes} min)
                </strong>
              </div>
              <div className="steno-summary-row">
                <span>Transcription Window</span>
                <strong>{transcriptionTimeLabel}</strong>
              </div>
              <div className="steno-summary-row">
                <span>Topic</span>
                <strong style={{ textAlign: 'right', maxWidth: '62%' }}>
                  {resolveTopicDescription(
                    config.topicPresetId,
                    config.customTopic,
                  )}
                </strong>
              </div>
            </div>

            <div className="setup-cta-stack" style={{ marginTop: 16 }}>
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => setSetupStep('prompt')}
              >
                <Sparkles size={18} />
                Generate AI Passage Prompt
                <ArrowRight size={17} />
              </button>

              {canStart && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setSetupStep('prompt')}
                >
                  Open Current Passage ({parsedPlan.totalWords} words)
                </button>
              )}
            </div>

            {/* Built-in Quick Sample Drills */}
            <div
              style={{
                borderTop: '1px solid var(--border)',
                paddingTop: 12,
                marginTop: 16,
              }}
            >
              <div className="field-label" style={{ marginBottom: 8 }}>
                <span>Or Load Built-In SSC Sample Drill</span>
              </div>
              <div className="preset-strip" style={{ marginBottom: 0 }}>
                {SAMPLE_PASSAGES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    className={`preset-chip ${
                      config.masterText === sample.text ? 'active' : ''
                    }`}
                    onClick={() => loadSampleAndOpenPaste(sample)}
                  >
                    <Sparkles
                      size={11}
                      style={{ verticalAlign: '-1px', marginRight: 4 }}
                    />
                    {sample.title.split('—')[0].trim()}
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      ) : (
        /* Step 2: Copy AI Prompt + Paste Passage & Inspect Timing + Launch */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Prompt Generator Card (mirrors UnMocked Dashboard Step 3) */}
          <section className="card" aria-label="AI Passage Prompt Card">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
                marginBottom: 12,
              }}
            >
              <div>
                <h2 className="card-title">
                  <Sparkles
                    size={18}
                    style={{
                      verticalAlign: '-3px',
                      marginRight: 6,
                      color: 'var(--accent)',
                    }}
                  />
                  Step 2A: Copy Prompt for ChatGPT, Gemini, Claude or Any AI
                </h2>
                <p className="card-subtitle" style={{ marginBottom: 0 }}>
                  Generated for{' '}
                  <strong>
                    {config.targetWords} words ({config.dictationMinutes} min @{' '}
                    {config.wpm} WPM)
                  </strong>{' '}
                  &bull; {GRADE_SPECS[config.grade].shortLabel} &bull;{' '}
                  {config.language === 'hi' ? 'Hindi' : 'English'} &bull;{' '}
                  {transcriptionTimeLabel}.
                </p>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setSetupStep('variables')}
                >
                  <ArrowLeft size={14} />
                  Change Variables
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleCopyPrompt}
                >
                  {copiedPrompt ? (
                    <>
                      <Check size={16} />
                      Copied Prompt!
                    </>
                  ) : (
                    <>
                      <Copy size={16} />
                      Copy AI Prompt
                    </>
                  )}
                </button>
              </div>
            </div>

            <pre className="steno-prompt-pre">{generatedPrompt}</pre>
          </section>

          {/* 2-Column Paste / Timing Preview / Launch */}
          <div className="setup-grid">
            <section className="card" aria-label="Paste Passage and Break Symbols">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                  marginBottom: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <h2 className="card-title" style={{ marginBottom: 0 }}>
                    <FileText
                      size={18}
                      style={{ verticalAlign: '-3px', marginRight: 6 }}
                    />
                    Step 2B: Paste AI Passage
                  </h2>
                  <span
                    className={`badge ${
                      parsedPlan.totalWords === 0
                        ? 'badge-info'
                        : isWordTargetReady
                          ? 'badge-pass'
                          : 'badge-half'
                    }`}
                  >
                    {parsedPlan.totalWords > 0 && isWordTargetReady && (
                      <CheckCircle2 size={12} style={{ marginRight: 4 }} />
                    )}
                    {parsedPlan.totalWords} / {config.targetWords} words
                    {parsedPlan.totalWords === 0
                      ? ' waiting'
                      : isWordTargetReady
                        ? ' ready'
                        : parsedPlan.totalWords < config.targetWords
                          ? ' (short)'
                          : ' (long)'}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handlePasteFromClipboard}
                  >
                    <ClipboardPaste size={14} />
                    Paste &amp; Auto-Clean
                  </button>
                  {config.masterText.trim().length > 0 && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() =>
                        onChange({
                          masterText: '',
                          passageTitle: 'Custom Passage',
                        })
                      }
                    >
                      <Trash2 size={14} />
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {clipboardFeedback && (
                <div
                  style={{
                    marginBottom: 8,
                    padding: '6px 10px',
                    borderRadius: 8,
                    background: 'var(--info-bg)',
                    border: '1px solid var(--info-border)',
                    color: 'var(--info)',
                    fontSize: '0.8rem',
                  }}
                >
                  {clipboardFeedback}
                </div>
              )}

              <div className="preset-strip" aria-label="Sample SSC passages">
                {SAMPLE_PASSAGES.map((sample) => {
                  const isSelected = config.masterText === sample.text
                  return (
                    <button
                      key={sample.id}
                      type="button"
                      className={`preset-chip ${isSelected ? 'active' : ''}`}
                      onClick={() => loadSampleAndOpenPaste(sample)}
                    >
                      <Sparkles
                        size={12}
                        style={{ verticalAlign: '-1px', marginRight: 4 }}
                      />
                      {sample.title.split('—')[0].trim()}
                    </button>
                  )
                })}
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="passage-title">
                  <span>Passage Title (auto-filled if TITLE: is pasted)</span>
                </label>
                <input
                  id="passage-title"
                  type="text"
                  className="input"
                  value={config.passageTitle}
                  onChange={(e) => onChange({ passageTitle: e.target.value })}
                  placeholder="e.g., Lok Sabha Debate on Rural Infrastructure"
                />
              </div>

              <div className="field-group" style={{ marginBottom: 0 }}>
                <div className="field-label" style={{ marginBottom: 8 }}>
                  <div style={{ display: 'inline-flex', gap: 6 }}>
                    <button
                      type="button"
                      className={`wpm-pill ${passageTab === 'edit' ? 'active' : ''}`}
                      onClick={() => setPassageTab('edit')}
                    >
                      Edit Passage
                    </button>
                    <button
                      type="button"
                      className={`wpm-pill ${passageTab === 'preview' ? 'active' : ''}`}
                      onClick={() => setPassageTab('preview')}
                    >
                      <Radio
                        size={13}
                        style={{ verticalAlign: '-2px', marginRight: 4 }}
                      />
                      40w Blocks &amp; SSML Preview ({parsedPlan.blocks.length})
                    </button>
                  </div>
                  <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                    {parsedPlan.totalWords} words &bull; {totalPausesCount} break symbols
                  </span>
                </div>

                {passageTab === 'edit' ? (
                  <>
                    <div
                      className="symbol-toolbar"
                      aria-label="Dictation symbol controls"
                    >
                      <span className="symbol-toolbar-label">
                        Gaps ({config.wpm} WPM):
                      </span>
                      {symbolButtons.map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          className="symbol-btn"
                          title={item.hint}
                          onClick={() => insertSymbolAtCaret(item.insert)}
                        >
                          {item.label}
                        </button>
                      ))}
                      <span style={{ flex: 1 }} />
                      <button
                        type="button"
                        className="symbol-btn"
                        style={{
                          background: 'var(--accent-soft)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--accent)',
                        }}
                        title={`Automatically insert | (${pauseDefaults.breath}ms), || (${pauseDefaults.clause}ms), |||, ¶ tuned for ${config.wpm} WPM`}
                        onClick={() =>
                          onChange({
                            masterText: autoAnnotateWithSymbols(
                              config.masterText,
                              config.wpm,
                            ),
                          })
                        }
                      >
                        <Wand2
                          size={12}
                          style={{ verticalAlign: '-1px', marginRight: 4 }}
                        />
                        Auto-Mark Pauses
                      </button>
                      {parsedPlan.hasExplicitSymbols && (
                        <button
                          type="button"
                          className="symbol-btn"
                          title="Remove all dictation symbols leaving clean text"
                          onClick={() =>
                            onChange({
                              masterText: stripDictationMarkup(config.masterText),
                            })
                          }
                        >
                          <Eraser
                            size={12}
                            style={{ verticalAlign: '-1px', marginRight: 4 }}
                          />
                          Strip
                        </button>
                      )}
                    </div>

                    {parsedPlan.totalWords > 0 && !parsedPlan.hasExplicitSymbols && (
                      <div
                        style={{
                          marginBottom: 8,
                          padding: '8px 12px',
                          borderRadius: 8,
                          background: 'var(--half-bg)',
                          border: '1px solid var(--half-border)',
                          fontSize: '0.8rem',
                          color: 'var(--half)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          flexWrap: 'wrap',
                        }}
                      >
                        <span>
                          No break symbols detected yet &mdash; click Auto-Mark Pauses for realistic dictation breathing.
                        </span>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            onChange({
                              masterText: autoAnnotateWithSymbols(
                                config.masterText,
                                config.wpm,
                              ),
                            })
                          }
                        >
                          <Wand2 size={13} />
                          Auto-Mark Pauses Now
                        </button>
                      </div>
                    )}

                    <textarea
                      ref={textareaRef}
                      id="master-passage"
                      className="textarea passage-textarea"
                      value={config.masterText}
                      onPaste={handleTextareaPaste}
                      onChange={(e) => onChange({ masterText: e.target.value })}
                      placeholder="Paste the AI-generated passage here (Ctrl+V or click 'Paste & Auto-Clean' above)..."
                    />
                  </>
                ) : (
                  <div className="speech-flow-panel">
                    <div className="speech-flow-summary">
                      <span>
                        <strong>{parsedPlan.blocks.length}</strong> ~40-word blocks
                      </span>
                      <span>
                        Target:{' '}
                        <strong>
                          {(parsedPlan.targetTimeMs / 1000).toFixed(2)}s
                        </strong>
                      </span>
                      <span>
                        Default Pauses:{' '}
                        <strong>
                          {(parsedPlan.totalDefaultPausesMs / 1000).toFixed(2)}s
                        </strong>
                      </span>
                      <span>
                        Speech Window:{' '}
                        <strong>
                          {(parsedPlan.estimatedSpeechMs / 1000).toFixed(2)}s (~
                          {parsedPlan.estimatedVoiceWpm} WPM)
                        </strong>
                      </span>
                    </div>

                    {parsedPlan.blocks.length === 0 ? (
                      <p
                        style={{
                          color: 'var(--text-muted)',
                          textAlign: 'center',
                          padding: '24px 0',
                        }}
                      >
                        Paste a passage to inspect its ~40-word calibration blocks.
                      </p>
                    ) : (
                      <div className="speech-flow-list">
                        {parsedPlan.blocks.map((blk) => (
                          <div key={blk.index} className="speech-seg-card">
                            <div className="speech-seg-meta">
                              <span>
                                Block {blk.index + 1} &bull; {blk.wordCount} words &bull;
                                Target: {(blk.targetTimeMs / 1000).toFixed(2)}s &bull;
                                Pauses: {(blk.totalDefaultPausesMs / 1000).toFixed(2)}s
                              </span>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                style={{ padding: '2px 8px' }}
                                disabled={!canAudioRun}
                                onClick={() => onTestBlock(blk)}
                              >
                                <Play size={12} />
                                Hear Block
                              </button>
                            </div>
                            <div className="speech-seg-text">
                              {blk.items.map((item, idx) =>
                                item.kind === 'text' ? (
                                  <span
                                    key={idx}
                                    style={
                                      item.isSlow
                                        ? {
                                            background: 'var(--info-bg)',
                                            color: 'var(--info)',
                                            padding: '1px 5px',
                                            borderRadius: 4,
                                            fontWeight: 600,
                                            marginRight: 4,
                                          }
                                        : item.speakText !== item.evalText
                                          ? {
                                              background: 'var(--pass-bg)',
                                              color: 'var(--pass)',
                                              padding: '1px 5px',
                                              borderRadius: 4,
                                              marginRight: 4,
                                            }
                                          : { marginRight: 4 }
                                    }
                                    title={
                                      item.isSlow
                                        ? 'Spoken at 90% speed (~word~)'
                                        : item.speakText !== item.evalText
                                          ? `Evaluated as "${item.evalText}", spoken as "${item.speakText}"`
                                          : undefined
                                    }
                                  >
                                    {item.speakText}
                                    {item.isSlow && (
                                      <small style={{ opacity: 0.8 }}> (90%)</small>
                                    )}
                                  </span>
                                ) : (
                                  <span
                                    key={idx}
                                    className="pause-chip pause-chip-explicit"
                                    style={{
                                      display: 'inline-flex',
                                      marginRight: 5,
                                      marginBottom: 2,
                                    }}
                                  >
                                    <PauseCircle size={11} />
                                    {item.symbol} {item.defaultMs}ms
                                  </span>
                                ),
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="metrics-bar">
                <div className="metric-item">
                  <span className="metric-label">Words / Blocks</span>
                  <span className="metric-value">
                    {parsedPlan.totalWords}w / {parsedPlan.blocks.length}b
                  </span>
                </div>
                <div className="metric-item">
                  <span className="metric-label">Actual @ {config.wpm} WPM</span>
                  <span className="metric-value">
                    {formatDuration(Math.round(parsedPlan.targetTimeMs / 1000))}
                  </span>
                </div>
                <div className="metric-item">
                  <span className="metric-label">Symbol Pauses</span>
                  <span className="metric-value">
                    {(parsedPlan.totalDefaultPausesMs / 1000).toFixed(2)}s
                  </span>
                </div>
                <div className="metric-item">
                  <span className="metric-label">Voice Speed Needed</span>
                  <span className="metric-value" style={{ color: 'var(--accent)' }}>
                    ~{parsedPlan.estimatedVoiceWpm} WPM
                  </span>
                </div>
              </div>
            </section>

            {/* Right Column: Launch Readiness */}
            <aside className="card" aria-label="Launch Dictation">
              <h2 className="card-title">Step 2C: Launch Dictation</h2>
              <p className="card-subtitle">
                Review active settings and start live calibrated dictation or skip straight to typing.
              </p>

              <div className="steno-summary-card">
                <div className="steno-summary-row">
                  <span>Grade &amp; Norm</span>
                  <strong>
                    {GRADE_SPECS[config.grade].shortLabel} ({config.category} &le;{' '}
                    {cutoffPercent.toFixed(1)}%)
                  </strong>
                </div>
                <div className="steno-summary-row">
                  <span>Dictation Speed</span>
                  <strong>{config.wpm} WPM</strong>
                </div>
                <div className="steno-summary-row">
                  <span>Transcription Timer</span>
                  <strong>{formatDuration(transcriptionSeconds)}</strong>
                </div>
                <div className="steno-summary-row">
                  <span>Shorthand Reading</span>
                  <strong>
                    {config.readingMinutes > 0
                      ? `${config.readingMinutes} min`
                      : 'Immediate'}
                  </strong>
                </div>
                <div className="steno-summary-row">
                  <span>Voice Engine</span>
                  <strong>
                    {config.engineMode === 'ssml-wav' && ssmlSupported
                      ? config.ssmlVoiceName || 'WinRT SSML WAV'
                      : selectedBrowserVoice?.name || 'Browser Speech'}
                  </strong>
                </div>
              </div>

              <div style={{ marginTop: 12 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={onTestVoice}
                  disabled={!canAudioRun}
                >
                  <Volume2 size={14} />
                  Test Voice
                </button>
              </div>

              <div className="setup-cta-stack" style={{ marginTop: 14 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  disabled={!canStart || !canAudioRun}
                  onClick={onStartDictation}
                >
                  <Play size={18} />
                  Start Dictation ({config.wpm} WPM)
                </button>

                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={!canStart}
                  onClick={onSkipToTranscription}
                >
                  Skip Dictation &rarr; Go Directly to Retype / Evaluate
                </button>
              </div>
            </aside>
          </div>
        </div>
      )}
    </div>
  )
}
