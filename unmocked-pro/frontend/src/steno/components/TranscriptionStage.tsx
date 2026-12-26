import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  ShieldAlert,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { stripDictationMarkup } from '../dictation/symbolParser'
import { computeTranscriptionSeconds, GRADE_SPECS } from '../engine/sscConstants'
import { tokenizePassage } from '../engine/tokenizer'
import { formatDuration } from '../utils/formatters'
import type { TestConfig } from './SetupStage'

interface TranscriptionStageProps {
  config: TestConfig
  initialTypedText?: string
  onBackToSetup: () => void
  onSubmitTranscription: (payload: {
    typedText: string
    timedOut: boolean
    timeUsedSeconds: number
    allottedTimeSeconds: number
  }) => void
}

export function TranscriptionStage({
  config,
  initialTypedText = '',
  onBackToSetup,
  onSubmitTranscription,
}: TranscriptionStageProps) {
  const masterWordCount = useMemo(
    () => tokenizePassage(stripDictationMarkup(config.masterText)).length,
    [config.masterText],
  )
  const allottedSeconds = useMemo(
    () =>
      computeTranscriptionSeconds(
        masterWordCount,
        config.grade,
        config.language,
        config.timerMode,
        config.customMinutes,
      ),
    [
      masterWordCount,
      config.grade,
      config.language,
      config.timerMode,
      config.customMinutes,
    ],
  )

  const [typedText, setTypedText] = useState(initialTypedText)
  const [remainingSeconds, setRemainingSeconds] = useState(allottedSeconds)
  const [fontSizePx, setFontSizePx] = useState(16)
  const [pasteNotice, setPasteNotice] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const startTimestampRef = useRef<number>(Date.now())
  const latestTextRef = useRef<string>(typedText)
  const submittedRef = useRef<boolean>(false)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  latestTextRef.current = typedText

  useEffect(() => {
    textareaRef.current?.focus()
  }, [])

  useEffect(() => {
    startTimestampRef.current = Date.now()
    const deadlineMs = startTimestampRef.current + allottedSeconds * 1000

    const interval = window.setInterval(() => {
      if (submittedRef.current) return
      const leftSec = Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000))
      setRemainingSeconds(leftSec)
      if (leftSec <= 0) {
        submittedRef.current = true
        window.clearInterval(interval)
        onSubmitTranscription({
          typedText: latestTextRef.current,
          timedOut: true,
          timeUsedSeconds: allottedSeconds,
          allottedTimeSeconds: allottedSeconds,
        })
      }
    }, 250)

    return () => window.clearInterval(interval)
  }, [allottedSeconds, onSubmitTranscription])

  const typedWordCount = useMemo(
    () => tokenizePassage(typedText).length,
    [typedText],
  )

  const timerToneClass =
    remainingSeconds <= 60
      ? 'danger'
      : remainingSeconds <= 300
        ? 'warning'
        : ''

  const handleFinalSubmit = () => {
    if (submittedRef.current) return
    submittedRef.current = true
    const used = Math.max(
      1,
      Math.min(
        allottedSeconds,
        Math.round((Date.now() - startTimestampRef.current) / 1000),
      ),
    )
    onSubmitTranscription({
      typedText,
      timedOut: false,
      timeUsedSeconds: used,
      allottedTimeSeconds: allottedSeconds,
    })
  }

  return (
    <section aria-label="Timed Transcription Console">
      <div className="exam-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <div className={`timer-pill ${timerToneClass}`}>
            <Clock size={20} />
            <span>{formatDuration(remainingSeconds)}</span>
          </div>

          <div>
            <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>
              {config.passageTitle || 'SSC Transcription Test'}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {GRADE_SPECS[config.grade].label} • Allotted: {formatDuration(allottedSeconds)}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span className="badge badge-info">
            Typed: {typedWordCount} / {masterWordCount} words
          </span>

          {config.strictExamTyping && (
            <span className="badge badge-half" title="Spellcheck, autocorrect, and paste disabled">
              <Lock size={12} style={{ marginRight: 4 }} />
              Exam Mode
            </span>
          )}

          <div style={{ display: 'inline-flex', gap: 4 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setFontSizePx((s) => Math.max(13, s - 1))}
              aria-label="Decrease font size"
            >
              A-
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setFontSizePx((s) => Math.min(22, s + 1))}
              aria-label="Increase font size"
            >
              A+
            </button>
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onBackToSetup}
          >
            <ArrowLeft size={15} />
            Cancel
          </button>

          <button
            type="button"
            className="btn btn-success"
            onClick={() => setConfirmOpen(true)}
          >
            <CheckCircle2 size={16} />
            Submit &amp; Evaluate
          </button>
        </div>
      </div>

      {pasteNotice && (
        <div
          className="card"
          style={{
            background: 'var(--half-bg)',
            borderColor: 'var(--half-border)',
            padding: '10px 14px',
            marginBottom: 12,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: '0.86rem',
            color: 'var(--half)',
          }}
        >
          <ShieldAlert size={17} />
          <span>
            Paste is disabled in Exam Mode. To evaluate an already-typed text, disable &ldquo;Exam-Mode Typing Box&rdquo; in Setup.
          </span>
        </div>
      )}

      <textarea
        ref={textareaRef}
        className="exam-textarea"
        style={{ fontSize: `${fontSizePx}px` }}
        value={typedText}
        onChange={(e) => setTypedText(e.target.value)}
        placeholder="Begin transcribing your shorthand notes here. Watch punctuation, singular/plural forms, spelling, and capitalization..."
        spellCheck={!config.strictExamTyping}
        autoComplete={config.strictExamTyping ? 'off' : 'on'}
        autoCorrect={config.strictExamTyping ? 'off' : 'on'}
        autoCapitalize={config.strictExamTyping ? 'off' : 'on'}
        onPaste={(e) => {
          if (config.strictExamTyping) {
            e.preventDefault()
            setPasteNotice(true)
            window.setTimeout(() => setPasteNotice(false), 4500)
          }
        }}
        aria-label="Transcription editor"
      />

      {confirmOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Confirm submission">
          <div className="modal-card" style={{ maxWidth: 460 }}>
            <div className="modal-header">
              <h2 className="card-title">
                <AlertTriangle
                  size={18}
                  style={{ verticalAlign: '-3px', marginRight: 6, color: 'var(--half)' }}
                />
                Submit Transcription?
              </h2>
            </div>
            <div className="modal-body">
              <p style={{ marginTop: 0, fontSize: '0.92rem' }}>
                You have typed <strong>{typedWordCount}</strong> words out of{' '}
                <strong>{masterWordCount}</strong> master words, with{' '}
                <strong>{formatDuration(remainingSeconds)}</strong> remaining on the clock.
              </p>
              {typedWordCount < masterWordCount && (
                <p style={{ fontSize: '0.86rem', color: 'var(--full)', marginBottom: 0 }}>
                  Note: Any untyped words at the end will be counted as Omissions (1.0 Full Mistake each) under SSC rules.
                </p>
              )}
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmOpen(false)}
              >
                Keep Typing
              </button>
              <button
                type="button"
                className="btn btn-success"
                onClick={handleFinalSubmit}
              >
                Confirm &amp; Evaluate
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
