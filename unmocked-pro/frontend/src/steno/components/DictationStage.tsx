import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import {
  WpmDictationController,
  type DictationProgress,
} from '../dictation/speechEngine'
import { GRADE_SPECS } from '../engine/sscConstants'
import { formatDuration } from '../utils/formatters'
import type { TestConfig } from './SetupStage'

interface DictationStageProps {
  config: TestConfig
  onBackToSetup: () => void
  onProceedToTranscription: () => void
}

export function DictationStage({
  config,
  onBackToSetup,
  onProceedToTranscription,
}: DictationStageProps) {
  const controllerRef = useRef<WpmDictationController | null>(null)
  const [showCue, setShowCue] = useState(false)
  const [inReadingPhase, setInReadingPhase] = useState(false)
  const [readingRemainingSec, setReadingRemainingSec] = useState(
    config.readingMinutes * 60,
  )

  const [progress, setProgress] = useState<DictationProgress>({
    state: 'idle',
    engineMode: config.engineMode,
    currentBlockIndex: 0,
    totalBlocks: 0,
    wordsDictated: 0,
    totalWords: 0,
    elapsedMs: 0,
    expectedTotalMs: 0,
    effectiveWpm: config.wpm,
    currentRate: 1.0,
    currentPauseScale: 1.0,
    currentChunkText: '',
    activeBreakLabel: '',
    lastCalibration: null,
  })

  useEffect(() => {
    const ctrl = new WpmDictationController(
      (p) => setProgress(p),
      () => {
        if (config.readingMinutes > 0) {
          setReadingRemainingSec(config.readingMinutes * 60)
          setInReadingPhase(true)
        }
      },
    )
    controllerRef.current = ctrl
    ctrl.start({
      passageText: config.masterText,
      wpm: config.wpm,
      language: config.language,
      engineMode: config.engineMode,
      ssmlVoiceName: config.ssmlVoiceName,
      browserVoiceURI: config.browserVoiceURI,
      announceStart: config.announceStart,
      pitch: config.pitch,
    })

    return () => {
      ctrl.stop()
      controllerRef.current = null
    }
  }, [config])

  useEffect(() => {
    if (!inReadingPhase) return
    const endAt = Date.now() + readingRemainingSec * 1000

    const interval = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000))
      setReadingRemainingSec(left)
      if (left <= 0) {
        window.clearInterval(interval)
        onProceedToTranscription()
      }
    }, 250)

    return () => window.clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inReadingPhase])

  const pct =
    progress.expectedTotalMs > 0
      ? Math.min(
          100,
          Math.round((progress.elapsedMs / progress.expectedTotalMs) * 100),
        )
      : progress.state === 'completed'
        ? 100
        : 0

  const handleRestart = () => {
    setInReadingPhase(false)
    controllerRef.current?.start({
      passageText: config.masterText,
      wpm: config.wpm,
      language: config.language,
      engineMode: config.engineMode,
      ssmlVoiceName: config.ssmlVoiceName,
      browserVoiceURI: config.browserVoiceURI,
      announceStart: config.announceStart,
      pitch: config.pitch,
    })
  }

  const handleStopAndProceed = () => {
    controllerRef.current?.stop()
    onProceedToTranscription()
  }

  if (inReadingPhase) {
    return (
      <section className="dictation-studio" aria-label="Shorthand Reading Time">
        <div className="studio-top">
          <span className="live-badge done">
            <Clock size={14} />
            Dictation Completed — Shorthand Reading Phase
          </span>
          <span style={{ color: '#94a3b8', fontSize: '0.86rem' }}>
            {GRADE_SPECS[config.grade].label} • {config.wpm} WPM
          </span>
        </div>

        <p style={{ textAlign: 'center', color: '#cbd5e1', marginBottom: 4 }}>
          Read through your shorthand notes and check outlines before typing starts.
        </p>

        <div className="studio-clock">{formatDuration(readingRemainingSec)}</div>
        <div className="studio-subclock">
          Transcription will start automatically when reading time reaches 00:00
        </div>

        <div className="studio-controls">
          <button
            type="button"
            className="btn btn-success btn-lg"
            onClick={onProceedToTranscription}
          >
            Start Timed Transcription Now
            <ArrowRight size={18} />
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleRestart}
          >
            <RotateCcw size={16} />
            Re-dictate Passage
          </button>
        </div>
      </section>
    )
  }

  const isSpeaking =
    progress.state === 'dictating' || progress.state === 'intro'
  const isActiveDictation =
    isSpeaking ||
    progress.state === 'breathing' ||
    progress.state === 'calibrating'

  return (
    <section className="dictation-studio" aria-label="Live WPM Dictation">
      <div className="studio-top">
        <span
          className={`live-badge ${
            progress.state === 'paused'
              ? 'paused'
              : progress.state === 'completed'
                ? 'done'
                : ''
          }`}
        >
          {isActiveDictation && <span className="pulse-dot" />}
          {progress.state === 'calibrating' &&
            `Calibrating Block ${progress.currentBlockIndex + 1} / ${Math.max(1, progress.totalBlocks)}...`}
          {progress.state === 'intro' && 'Announcement — Get Ready'}
          {progress.state === 'dictating' &&
            `Dictating Block ${progress.currentBlockIndex + 1}/${Math.max(1, progress.totalBlocks)} @ ${config.wpm} WPM`}
          {progress.state === 'breathing' &&
            (progress.activeBreakLabel || `Pause (${config.wpm} WPM)`)}
          {progress.state === 'paused' && 'Dictation Paused'}
          {progress.state === 'completed' && 'Dictation Complete!'}
          {progress.state === 'error' && 'Audio Error'}
          {progress.state === 'idle' && 'Preparing Audio...'}
        </span>

        <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>
          {progress.engineMode === 'ssml-wav' ? 'SSML WAV' : 'Browser Voice'} •{' '}
          {GRADE_SPECS[config.grade].label} • {progress.totalWords} words
        </span>
      </div>

      <div
        className={`wave-bars ${isSpeaking ? 'speaking' : ''}`}
        aria-hidden="true"
      >
        <div className="wave-bar" />
        <div className="wave-bar" />
        <div className="wave-bar" />
        <div className="wave-bar" />
        <div className="wave-bar" />
        <div className="wave-bar" />
        <div className="wave-bar" />
      </div>

      <div className="studio-clock">
        {formatDuration(progress.elapsedMs / 1000)}
      </div>
      <div className="studio-subclock">
        Target Total Duration: {(progress.expectedTotalMs / 1000).toFixed(2)}s (
        {formatDuration(progress.expectedTotalMs / 1000)})
      </div>

      <div className="progress-track" aria-label="Dictation progress">
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>

      <div className="studio-stats">
        <div className="studio-stat-box">
          <div className="studio-stat-label">Words Dictated</div>
          <div className="studio-stat-val">
            {progress.wordsDictated} / {progress.totalWords}
          </div>
        </div>
        <div className="studio-stat-box">
          <div className="studio-stat-label">Pause Scale [0.7–1.5]</div>
          <div className="studio-stat-val">
            {progress.currentPauseScale.toFixed(2)}×
          </div>
        </div>
        <div className="studio-stat-box">
          <div className="studio-stat-label">Voice Rate</div>
          <div className="studio-stat-val">
            {progress.currentRate.toFixed(2)}×
          </div>
        </div>
      </div>

      {progress.lastCalibration && (
        <div
          style={{
            textAlign: 'center',
            fontSize: '0.78rem',
            color: '#94a3b8',
            marginBottom: 14,
          }}
        >
          Block {progress.lastCalibration.blockIndex + 1} Calibration:{' '}
          <strong>
            {(progress.lastCalibration.speechTimeMs / 1000).toFixed(2)}s
          </strong>{' '}
          speech + pauses ={' '}
          <strong>
            {(progress.lastCalibration.totalDurationMs / 1000).toFixed(2)}s
          </strong>{' '}
          (Target {(progress.lastCalibration.targetTimeMs / 1000).toFixed(2)}s)
          {progress.lastCalibration.iterations
            ? ` • Converged in ${progress.lastCalibration.iterations} pass${
                progress.lastCalibration.iterations > 1 ? 'es' : ''
              }`
            : ''}
        </div>
      )}

      {progress.errorMessage ? (
        <div
          className="cue-box"
          style={{ borderColor: '#ef4444', color: '#fecaca' }}
        >
          <strong>{progress.errorMessage}</strong>
        </div>
      ) : (
        <div className="cue-box">
          {progress.state === 'completed' ? (
            <>
              <strong style={{ color: '#6ee7b7' }}>
                All {progress.totalWords} words have been dictated!
              </strong>
              <span style={{ fontSize: '0.84rem', color: '#cbd5e1' }}>
                Place your shorthand pad beside your keyboard and click below when ready to start the transcription timer.
              </span>
            </>
          ) : showCue ? (
            <span style={{ fontSize: '0.96rem', color: '#e2e8f0' }}>
              &ldquo;{progress.currentChunkText || '...'}&rdquo;
            </span>
          ) : (
            <span style={{ fontSize: '0.84rem', color: '#94a3b8' }}>
              Master passage hidden (Exam Hall Mode) — focus on taking shorthand notes.
            </span>
          )}

          {progress.state !== 'completed' && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ color: '#93c5fd' }}
              onClick={() => setShowCue((v) => !v)}
            >
              {showCue ? <EyeOff size={14} /> : <Eye size={14} />}
              {showCue ? 'Hide Live Block' : 'Peek Live Block'}
            </button>
          )}
        </div>
      )}

      <div className="studio-controls">
        {progress.state === 'completed' ? (
          <button
            type="button"
            className="btn btn-success btn-lg"
            onClick={handleStopAndProceed}
          >
            Start Timed Transcription
            <ArrowRight size={18} />
          </button>
        ) : (
          <>
            {progress.state === 'paused' ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => controllerRef.current?.resume()}
              >
                <Play size={16} />
                Resume
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => controllerRef.current?.pause()}
                disabled={progress.state === 'idle' || progress.state === 'error'}
              >
                <Pause size={16} />
                Pause
              </button>
            )}

            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleRestart}
            >
              <RotateCcw size={16} />
              Restart
            </button>

            <button
              type="button"
              className="btn btn-success"
              onClick={handleStopAndProceed}
            >
              Finish &amp; Retype
              <ArrowRight size={16} />
            </button>
          </>
        )}

        <button
          type="button"
          className="btn btn-ghost"
          style={{ color: '#cbd5e1' }}
          onClick={() => {
            controllerRef.current?.stop()
            onBackToSetup()
          }}
        >
          <ArrowLeft size={16} />
          Back to Setup
        </button>
      </div>
    </section>
  )
}
