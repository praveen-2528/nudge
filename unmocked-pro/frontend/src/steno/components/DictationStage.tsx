import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Volume2,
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
            Dictation Completed &mdash; Shorthand Reading Phase
          </span>
          <span className="studio-meta-text">
            {GRADE_SPECS[config.grade].label} &bull; {config.wpm} WPM
          </span>
        </div>

        <div className="studio-orb-wrap state-breathing" aria-hidden="true">
          <span className="studio-halo" />
          <span className="studio-zen-ring" />
          <div className="studio-orb-core">
            <Clock size={30} />
          </div>
        </div>

        <p className="studio-lead-text">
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
  const isBreathing = progress.state === 'breathing'
  const isCalibrating = progress.state === 'calibrating'
  const isActiveDictation = isSpeaking || isBreathing || isCalibrating

  const SPECTRUM_WEIGHTS = [
    0.26, 0.36, 0.48, 0.62, 0.78, 0.9, 0.72, 0.96, 0.84, 1.0, 0.88,
    1.0, 0.84, 0.96, 0.72, 0.9, 0.78, 0.62, 0.48, 0.36, 0.26,
  ]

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

        <span className="studio-meta-text">
          {progress.engineMode === 'ssml-wav' ? 'SSML WAV' : 'Browser Voice'} &bull;{' '}
          {GRADE_SPECS[config.grade].label} &bull; {progress.totalWords} words
        </span>
      </div>

      {/* Concentric Stenographer Acoustic Sanctuary & Harmonics Visualizer */}
      <div className="studio-visualizer-stage" aria-hidden="true">
        <div className={`studio-orb-wrap state-${progress.state}`}>
          <span className="studio-halo" />
          <span className="studio-ripple studio-ripple-1" />
          <span className="studio-ripple studio-ripple-2" />
          <span className="studio-orbit-ring" />
          <span className="studio-zen-ring" />
          <div className="studio-orb-core">
            {progress.state === 'completed' ? (
              <CheckCircle2 size={32} />
            ) : progress.state === 'paused' ? (
              <Pause size={30} />
            ) : isBreathing ? (
              <Clock size={30} />
            ) : isCalibrating ? (
              <Volume2 size={30} />
            ) : (
              <Mic size={30} />
            )}
          </div>
        </div>

        <div className="studio-phase-caption">
          {progress.state === 'calibrating' && 'Tuning voice pacing & pause intervals...'}
          {progress.state === 'intro' && 'Dictation announcement starting...'}
          {progress.state === 'dictating' && `Speaking phrase cleanly at ${config.wpm} WPM`}
          {progress.state === 'breathing' && `Phrase Gap — Breathe & finish stroke (${progress.activeBreakLabel || 'Pause'})`}
          {progress.state === 'paused' && 'Paused — resume when ready'}
          {progress.state === 'completed' && 'Dictation finished smoothly'}
          {progress.state === 'idle' && 'Initializing studio audio...'}
          {progress.state === 'error' && 'Audio engine interrupted'}
        </div>

        <div
          className={`wave-spectrum ${
            isSpeaking
              ? 'speaking'
              : isBreathing
                ? 'breathing'
                : isCalibrating
                  ? 'calibrating'
                  : progress.state === 'completed'
                    ? 'done'
                    : ''
          }`}
        >
          {SPECTRUM_WEIGHTS.map((weight, i) => (
            <div
              key={i}
              className="wave-spectrum-bar"
              style={{
                ['--bar-scale' as string]: weight,
                ['--bar-delay' as string]: `${((i % 7) * 0.09).toFixed(2)}s`,
              }}
            />
          ))}
        </div>
      </div>

      <div className="studio-clock">
        {formatDuration(progress.elapsedMs / 1000)}
      </div>
      <div className="studio-subclock">
        Target Total Duration: {(progress.expectedTotalMs / 1000).toFixed(2)}s (
        {formatDuration(progress.expectedTotalMs / 1000)})
      </div>

      <div className="progress-track" aria-label="Dictation progress">
        <div
          className={`progress-fill ${isActiveDictation ? 'active' : ''}`}
          style={{ width: `${pct}%` }}
        >
          {pct > 2 && <span className="progress-bead" />}
        </div>
      </div>

      <div className="studio-stats">
        <div className="studio-stat-box">
          <div className="studio-stat-label">Words Dictated</div>
          <div className="studio-stat-val">
            {progress.wordsDictated} / {progress.totalWords}
          </div>
        </div>
        <div className="studio-stat-box">
          <div className="studio-stat-label">Gap Scale (WPM)</div>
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
        <div className="studio-calibration-note">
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
        <div className="cue-box cue-box-error">
          <strong>{progress.errorMessage}</strong>
        </div>
      ) : (
        <div className="cue-box">
          {progress.state === 'completed' ? (
            <>
              <strong className="studio-done-heading">
                All {progress.totalWords} words have been dictated!
              </strong>
              <span className="studio-cue-subtext">
                Place your shorthand pad beside your keyboard and click below when ready to start the transcription timer.
              </span>
            </>
          ) : showCue ? (
            <span className="studio-cue-live">
              &ldquo;{progress.currentChunkText || '...'}&rdquo;
            </span>
          ) : (
            <span className="studio-cue-muted">
              Master passage hidden (Exam Hall Mode) &mdash; focus on taking shorthand notes.
            </span>
          )}

          {progress.state !== 'completed' && (
            <button
              type="button"
              className="btn btn-ghost btn-sm studio-peek-btn"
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
          className="btn btn-ghost studio-back-btn"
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
