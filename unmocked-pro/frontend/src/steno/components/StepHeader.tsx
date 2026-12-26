import { ArrowLeft, BookOpen, Check, History, Mic, Moon, Sun } from 'lucide-react'
import { Link } from 'react-router-dom'

export type WorkflowStage = 'setup' | 'dictating' | 'transcribing' | 'evaluating'

interface StepHeaderProps {
  stage: WorkflowStage
  historyCount: number
  isDark: boolean
  onToggleTheme: () => void
  onOpenRules: () => void
  onOpenHistory: () => void
}

const STEPS: { id: WorkflowStage; num: number; label: string }[] = [
  { id: 'setup', num: 1, label: 'Passage & WPM' },
  { id: 'dictating', num: 2, label: 'Dictation' },
  { id: 'transcribing', num: 3, label: 'Transcription' },
  { id: 'evaluating', num: 4, label: 'SSC Evaluation' },
]

export function StepHeader({
  stage,
  historyCount,
  isDark,
  onToggleTheme,
  onOpenRules,
  onOpenHistory,
}: StepHeaderProps) {
  const currentIdx = STEPS.findIndex((s) => s.id === stage)

  return (
    <header className="top-header">
      <div className="top-header-inner">
        <div className="brand">
          <Link
            to="/home"
            className="btn btn-secondary btn-sm steno-back-link"
            title="Back to UnMocked Pro"
          >
            <ArrowLeft size={14} />
            <span>UnMocked</span>
          </Link>
          <div className="brand-badge" aria-hidden="true">
            <Mic size={19} />
          </div>
          <div>
            <h1 className="brand-title">SSC Steno Skill Studio</h1>
            <p className="brand-subtitle">
              WPM Dictation &bull; Timed Transcription &bull; Real SSC Evaluator
            </p>
          </div>
        </div>

        <nav className="stepper" aria-label="Test workflow stages">
          {STEPS.map((s, idx) => {
            const isActive = s.id === stage
            const isCompleted = idx < currentIdx
            return (
              <div
                key={s.id}
                className={`step-pill ${isActive ? 'active' : ''} ${
                  isCompleted ? 'completed' : ''
                }`}
              >
                <span className="step-num">
                  {isCompleted ? <Check size={12} /> : s.num}
                </span>
                <span>{s.label}</span>
              </div>
            )
          })}
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onToggleTheme}
            title={isDark ? 'Switch to Steno Light studio' : 'Switch to Deep Sage mode'}
            aria-label={isDark ? 'Switch to Steno Light studio' : 'Switch to Deep Sage mode'}
          >
            {isDark ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onOpenRules}
          >
            <BookOpen size={15} />
            SSC Rules
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onOpenHistory}
          >
            <History size={15} />
            History ({historyCount})
          </button>
        </div>
      </div>
    </header>
  )
}
