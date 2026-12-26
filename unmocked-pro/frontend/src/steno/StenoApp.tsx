import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useAuthStore from '../store/useAuthStore'
import { DictationStage } from './components/DictationStage'
import { EvaluationStage } from './components/EvaluationStage'
import { HistoryModal, RulesModal } from './components/Modals'
import { SetupStage, type TestConfig } from './components/SetupStage'
import { StenoLeavesOverlay } from './components/StenoLeavesOverlay'
import { StepHeader, type WorkflowStage } from './components/StepHeader'
import { TranscriptionStage } from './components/TranscriptionStage'
import { SAMPLE_PASSAGES } from './data/samplePassages'
import {
  fetchSsmlServerVoices,
  getSortedVoices,
  isSpeechSynthesisSupported,
  WpmDictationController,
  type SpeechVoiceOption,
  type SsmlServerVoice,
} from './dictation/speechEngine'
import type { DictationBlock } from './dictation/symbolParser'
import { evaluateTranscription } from './engine/evaluator'
import type { EvaluationOptions, EvaluationResult } from './engine/types'
import {
  clearAttemptHistory,
  deleteAttemptRecord,
  loadAttemptHistory,
  loadSetupDraft,
  saveAttemptRecord,
  saveSetupDraft,
  StenoUnauthorizedError,
  type AttemptRecord,
} from './storage/historyStore'
import './steno.css'

function getInitialConfig(userId?: string | number | null): TestConfig {
  const draft = loadSetupDraft(userId)
  const initialWpm = draft?.wpm ?? 80
  const initialMinutes = draft?.dictationMinutes ?? 5
  return {
    passageTitle: draft?.passageTitle ?? 'Custom Passage',
    masterText: draft?.masterText ?? '',
    grade: draft?.grade ?? 'grade-d',
    category: draft?.category ?? 'UR',
    language: draft?.language ?? 'en',
    wpm: initialWpm,
    engineMode: draft?.engineMode ?? 'ssml-wav',
    ssmlVoiceName: draft?.ssmlVoiceName ?? null,
    browserVoiceURI: draft?.browserVoiceURI ?? null,
    pitch: draft?.pitch ?? 1.0,
    announceStart: true,
    timerMode: 'ssc-proportional',
    customMinutes: 15,
    readingMinutes: 0,
    strictExamTyping: true,
    punctuationStrictness: 'official',
    repeatedSpellingCountsOnce: false,
    acceptUsUkVariants: false,
    dictationMinutes: initialMinutes,
    targetWords: draft?.targetWords ?? Math.max(40, Math.round(initialMinutes * initialWpm)),
    topicPresetId:
      (draft?.topicPresetId as TestConfig['topicPresetId']) ?? 'parliamentary',
    customTopic: draft?.customTopic ?? '',
    difficulty: (draft?.difficulty as TestConfig['difficulty']) ?? 'ssc-official',
    includeBreakSymbols: draft?.includeBreakSymbols ?? true,
  }
}

export default function StenoApp() {
  const navigate = useNavigate()
  const authUser = useAuthStore((state) => state.user)
  const setUser = useAuthStore((state) => state.setUser)
  const logout = useAuthStore((state) => state.logout)

  const [authStatus, setAuthStatus] = useState<'checking' | 'ready'>('checking')
  const [historyError, setHistoryError] = useState<string | null>(null)
  const [stage, setStage] = useState<WorkflowStage>('setup')
  const [config, setConfig] = useState<TestConfig>(() =>
    getInitialConfig(authUser?.id),
  )

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('nudge_theme') === 'deepsage'
    } catch {
      return false
    }
  })

  const [ssmlSupported, setSsmlSupported] = useState<boolean>(false)
  const [ssmlVoices, setSsmlVoices] = useState<SsmlServerVoice[]>([])
  const [browserVoices, setBrowserVoices] = useState<SpeechVoiceOption[]>([])
  const [speechSupported] = useState<boolean>(() => isSpeechSynthesisSupported())

  const [typedText, setTypedText] = useState('')
  const [evalResult, setEvalResult] = useState<EvaluationResult | null>(null)
  const [currentRecordId, setCurrentRecordId] = useState<string | null>(null)
  const [activeSubmissionMeta, setActiveSubmissionMeta] = useState<{
    createdAt: string
    timedOut: boolean
    timeUsedSeconds: number
    allottedTimeSeconds: number
  } | null>(null)

  const [history, setHistory] = useState<AttemptRecord[]>([])
  const [rulesOpen, setRulesOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)

  const redirectToLogin = useCallback(() => {
    logout()
    navigate('/login', { replace: true, state: { from: '/steno' } })
  }, [logout, navigate])

  const handleToggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev
      try {
        if (next) {
          document.documentElement.setAttribute('data-theme', 'deepsage')
          localStorage.setItem('nudge_theme', 'deepsage')
        } else {
          document.documentElement.removeAttribute('data-theme')
          localStorage.setItem('nudge_theme', 'offwhite')
        }
      } catch {
        // Ignore storage errors
      }
      return next
    })
  }, [])

  // Require valid UnMocked session and load attempt history strictly from SQLite
  useEffect(() => {
    let active = true

    async function verifySessionAndLoadHistory() {
      try {
        let currentUserId = authUser?.id
        if (!currentUserId) {
          const meRes = await fetch('/api/nudge/auth/me', {
            credentials: 'same-origin',
          })
          const meData = await meRes.json().catch(() => ({}))
          if (!active) return
          if (!meData?.user?.id) {
            redirectToLogin()
            return
          }
          setUser(meData.user)
          currentUserId = meData.user.id
          setConfig(getInitialConfig(currentUserId))
        }

        const records = await loadAttemptHistory()
        if (!active) return
        setHistory(records)
        setHistoryError(null)
        setAuthStatus('ready')
      } catch (err) {
        if (!active) return
        if (err instanceof StenoUnauthorizedError) {
          redirectToLogin()
          return
        }
        setHistoryError(
          err instanceof Error
            ? err.message
            : 'Unable to load practice history from SQLite.',
        )
        setAuthStatus('ready')
      }
    }

    verifySessionAndLoadHistory()
    return () => {
      active = false
    }
  }, [authUser?.id, redirectToLogin, setUser])

  // Probe WinRT SSML WAV server voices once session is ready
  useEffect(() => {
    if (authStatus !== 'ready') return
    let active = true
    void fetchSsmlServerVoices(config.language).then(({ supported, voices }) => {
      if (!active) return
      setSsmlSupported(supported && voices.length > 0)
      setSsmlVoices(voices)
      setConfig((prev) => {
        const nextMode =
          supported && voices.length > 0 ? prev.engineMode : 'browser-tts'
        const validSsml =
          prev.ssmlVoiceName && voices.some((v) => v.name === prev.ssmlVoiceName)
            ? prev.ssmlVoiceName
            : (voices[0]?.name ?? null)
        return {
          ...prev,
          engineMode: nextMode,
          ssmlVoiceName: validSsml,
        }
      })
    })
    return () => {
      active = false
    }
  }, [authStatus, config.language])

  // Discover browser TTS voices
  useEffect(() => {
    if (authStatus !== 'ready' || !speechSupported) return
    const refreshVoices = () => {
      const sorted = getSortedVoices(config.language)
      setBrowserVoices(sorted)
      setConfig((prev) => {
        if (
          prev.browserVoiceURI &&
          sorted.some((v) => v.voiceURI === prev.browserVoiceURI)
        ) {
          return prev
        }
        return { ...prev, browserVoiceURI: sorted[0]?.voiceURI ?? null }
      })
    }

    refreshVoices()
    window.speechSynthesis.addEventListener('voiceschanged', refreshVoices)
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', refreshVoices)
    }
  }, [authStatus, config.language, speechSupported])

  useEffect(() => {
    if (authStatus !== 'ready') return
    saveSetupDraft(
      {
        masterText: config.masterText,
        passageTitle: config.passageTitle,
        wpm: config.wpm,
        grade: config.grade,
        category: config.category,
        language: config.language,
        engineMode: config.engineMode,
        ssmlVoiceName: config.ssmlVoiceName,
        browserVoiceURI: config.browserVoiceURI,
        pitch: config.pitch,
        dictationMinutes: config.dictationMinutes,
        targetWords: config.targetWords,
        topicPresetId: config.topicPresetId,
        customTopic: config.customTopic,
        difficulty: config.difficulty,
        includeBreakSymbols: config.includeBreakSymbols,
      },
      authUser?.id,
    )
  }, [
    authStatus,
    authUser?.id,
    config.masterText,
    config.passageTitle,
    config.wpm,
    config.grade,
    config.category,
    config.language,
    config.engineMode,
    config.ssmlVoiceName,
    config.browserVoiceURI,
    config.pitch,
    config.dictationMinutes,
    config.targetWords,
    config.topicPresetId,
    config.customTopic,
    config.difficulty,
    config.includeBreakSymbols,
  ])

  const updateConfig = useCallback((patch: Partial<TestConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }))
  }, [])

  const previewCtrl = useMemo(
    () =>
      new WpmDictationController(
        () => {},
        () => {},
      ),
    [],
  )

  useEffect(() => {
    return () => {
      previewCtrl.stop()
    }
  }, [previewCtrl])

  const handleTestVoice = useCallback(() => {
    void previewCtrl.previewSample({
      passageText: config.masterText,
      wpm: config.wpm,
      language: config.language,
      engineMode: config.engineMode,
      ssmlVoiceName: config.ssmlVoiceName,
      browserVoiceURI: config.browserVoiceURI,
      pitch: config.pitch,
    })
  }, [
    previewCtrl,
    config.masterText,
    config.wpm,
    config.language,
    config.engineMode,
    config.ssmlVoiceName,
    config.browserVoiceURI,
    config.pitch,
  ])

  const handleTestBlock = useCallback(
    (block: DictationBlock) => {
      void previewCtrl.previewSingleBlock(block, {
        wpm: config.wpm,
        language: config.language,
        engineMode: config.engineMode,
        ssmlVoiceName: config.ssmlVoiceName,
        browserVoiceURI: config.browserVoiceURI,
        pitch: config.pitch,
      })
    },
    [
      previewCtrl,
      config.wpm,
      config.language,
      config.engineMode,
      config.ssmlVoiceName,
      config.browserVoiceURI,
      config.pitch,
    ],
  )

  const handleSubmitTranscription = useCallback(
    async (payload: {
      typedText: string
      timedOut: boolean
      timeUsedSeconds: number
      allottedTimeSeconds: number
    }) => {
      const opts: EvaluationOptions = {
        grade: config.grade,
        language: config.language,
        category: config.category,
        punctuationStrictness: config.punctuationStrictness,
        repeatedSpellingCountsOnce: config.repeatedSpellingCountsOnce,
        acceptUsUkVariants: config.acceptUsUkVariants,
        timedOut: payload.timedOut,
        timeUsedSeconds: payload.timeUsedSeconds,
        allottedTimeSeconds: payload.allottedTimeSeconds,
      }

      const result = evaluateTranscription(
        config.masterText,
        payload.typedText,
        opts,
      )
      const recordId = `attempt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      const createdAt = new Date().toISOString()
      const record: AttemptRecord = {
        id: recordId,
        createdAt,
        passageTitle: config.passageTitle || 'Custom Passage',
        masterText: config.masterText,
        typedText: payload.typedText,
        dictationWpm: config.wpm,
        result,
      }

      setTypedText(payload.typedText)
      setActiveSubmissionMeta({
        createdAt,
        timedOut: payload.timedOut,
        timeUsedSeconds: payload.timeUsedSeconds,
        allottedTimeSeconds: payload.allottedTimeSeconds,
      })
      setEvalResult(result)
      setCurrentRecordId(recordId)
      setStage('evaluating')

      try {
        const updated = await saveAttemptRecord(record)
        setHistory(updated)
        setHistoryError(null)
      } catch (err) {
        if (err instanceof StenoUnauthorizedError) {
          redirectToLogin()
          return
        }
        setHistoryError(
          err instanceof Error
            ? err.message
            : 'Evaluation finished, but saving attempt to SQLite failed.',
        )
      }
    },
    [config, redirectToLogin],
  )

  const handleUpdateRulesOnReport = useCallback(
    async (patch: Partial<EvaluationOptions>) => {
      if (!evalResult) return
      const nextOpts: EvaluationOptions = {
        ...evalResult.options,
        ...patch,
        timedOut: activeSubmissionMeta?.timedOut ?? evalResult.options.timedOut,
        timeUsedSeconds:
          activeSubmissionMeta?.timeUsedSeconds ??
          evalResult.options.timeUsedSeconds,
        allottedTimeSeconds:
          activeSubmissionMeta?.allottedTimeSeconds ??
          evalResult.options.allottedTimeSeconds,
      }
      const nextResult = evaluateTranscription(
        config.masterText,
        typedText,
        nextOpts,
      )
      setEvalResult(nextResult)

      if (currentRecordId) {
        const updatedRecord: AttemptRecord = {
          id: currentRecordId,
          createdAt: activeSubmissionMeta?.createdAt ?? new Date().toISOString(),
          passageTitle: config.passageTitle || 'Custom Passage',
          masterText: config.masterText,
          typedText,
          dictationWpm: config.wpm,
          result: nextResult,
        }
        try {
          const updated = await saveAttemptRecord(updatedRecord)
          setHistory(updated)
          setHistoryError(null)
        } catch (err) {
          if (err instanceof StenoUnauthorizedError) {
            redirectToLogin()
            return
          }
          setHistoryError(
            err instanceof Error
              ? err.message
              : 'Failed to update attempt rules in SQLite.',
          )
        }
      }
    },
    [
      evalResult,
      activeSubmissionMeta,
      config.masterText,
      config.passageTitle,
      config.wpm,
      typedText,
      currentRecordId,
      redirectToLogin,
    ],
  )

  const handleOpenHistoryRecord = useCallback((rec: AttemptRecord) => {
    setConfig((prev) => ({
      ...prev,
      passageTitle: rec.passageTitle,
      masterText: rec.masterText,
      wpm: rec.dictationWpm,
      grade: rec.result.options.grade,
      category: rec.result.options.category,
      language: rec.result.options.language,
      punctuationStrictness: rec.result.options.punctuationStrictness,
      repeatedSpellingCountsOnce: rec.result.options.repeatedSpellingCountsOnce,
      acceptUsUkVariants: rec.result.options.acceptUsUkVariants,
    }))
    setTypedText(rec.typedText)
    setEvalResult(rec.result)
    setCurrentRecordId(rec.id)
    setActiveSubmissionMeta({
      createdAt: rec.createdAt,
      timedOut: Boolean(rec.result.options.timedOut),
      timeUsedSeconds: rec.result.timeUsedSeconds ?? 0,
      allottedTimeSeconds: rec.result.allottedTimeSeconds ?? 0,
    })
    setStage('evaluating')
  }, [])

  const handleDeleteHistoryRecord = useCallback(
    async (id: string) => {
      try {
        const updated = await deleteAttemptRecord(id)
        setHistory(updated)
        setHistoryError(null)
      } catch (err) {
        if (err instanceof StenoUnauthorizedError) {
          redirectToLogin()
          return
        }
        setHistoryError(
          err instanceof Error ? err.message : 'Failed to delete attempt.',
        )
      }
    },
    [redirectToLogin],
  )

  const handleClearHistory = useCallback(async () => {
    try {
      const updated = await clearAttemptHistory()
      setHistory(updated)
      setHistoryError(null)
    } catch (err) {
      if (err instanceof StenoUnauthorizedError) {
        redirectToLogin()
        return
      }
      setHistoryError(
        err instanceof Error ? err.message : 'Failed to clear history.',
      )
    }
  }, [redirectToLogin])

  if (authStatus === 'checking') {
    return (
      <div className="steno-app">
        <div
          className="app-shell"
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            padding: 32,
            minHeight: '100vh',
          }}
        >
          <div className="card" style={{ maxWidth: 420, textAlign: 'center' }}>
            <h2 className="card-title">SSC Steno Skill Studio</h2>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              Verifying UnMocked session &amp; loading SQLite practice history...
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="steno-app">
      <StenoLeavesOverlay
        isDark={isDark}
        isActive={stage === 'dictating' || stage === 'transcribing'}
      />
      <div className="app-shell">
        <StepHeader
          stage={stage}
          historyCount={history.length}
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
          onOpenRules={() => setRulesOpen(true)}
          onOpenHistory={() => setHistoryOpen(true)}
        />

        <main className="main-content">
          {historyError && (
            <div
              className="card"
              style={{
                marginBottom: 16,
                background: 'var(--full-bg)',
                borderColor: 'var(--full-border)',
                color: 'var(--full)',
                padding: '12px 16px',
                fontSize: '0.86rem',
              }}
            >
              {historyError}
            </div>
          )}

          {stage === 'setup' && (
            <SetupStage
              config={config}
              ssmlSupported={ssmlSupported}
              ssmlVoices={ssmlVoices}
              browserVoices={browserVoices}
              speechSupported={speechSupported}
              onChange={updateConfig}
              onTestVoice={handleTestVoice}
              onTestBlock={handleTestBlock}
              onStartDictation={() => {
                previewCtrl.stop()
                setTypedText('')
                setStage('dictating')
              }}
              onSkipToTranscription={() => {
                previewCtrl.stop()
                setTypedText('')
                setStage('transcribing')
              }}
            />
          )}

          {stage === 'dictating' && (
            <DictationStage
              config={config}
              onBackToSetup={() => setStage('setup')}
              onProceedToTranscription={() => {
                setTypedText('')
                setStage('transcribing')
              }}
            />
          )}

          {stage === 'transcribing' && (
            <TranscriptionStage
              config={config}
              userId={authUser?.id}
              initialTypedText={typedText}
              onBackToSetup={() => setStage('setup')}
              onSubmitTranscription={handleSubmitTranscription}
            />
          )}

          {stage === 'evaluating' && evalResult && (
            <EvaluationStage
              passageTitle={config.passageTitle}
              masterText={config.masterText}
              typedText={typedText}
              dictationWpm={config.wpm}
              result={evalResult}
              onUpdateRules={handleUpdateRulesOnReport}
              onRetrySamePassage={() => {
                setTypedText('')
                setStage('dictating')
              }}
              onNewTest={() => {
                setTypedText('')
                setEvalResult(null)
                setStage('setup')
              }}
            />
          )}
        </main>

        <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />

        <HistoryModal
          open={historyOpen}
          records={history}
          onClose={() => setHistoryOpen(false)}
          onSelectRecord={handleOpenHistoryRecord}
          onDeleteRecord={handleDeleteHistoryRecord}
          onClearAll={handleClearHistory}
        />
      </div>
    </div>
  )
}
