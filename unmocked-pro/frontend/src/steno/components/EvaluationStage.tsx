import {
  CheckCircle2,
  Download,
  FilePlus2,
  Printer,
  RotateCcw,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { CANDIDATE_CATEGORIES, GRADE_SPECS } from '../engine/sscConstants'
import type {
  AlignedSegment,
  CandidateCategory,
  ErrorCategory,
  EvaluationOptions,
  EvaluationResult,
  ExamGrade,
  PunctuationStrictness,
} from '../engine/types'
import { formatDuration, formatErrorCategoryLabel } from '../utils/formatters'

interface EvaluationStageProps {
  passageTitle: string
  masterText: string
  typedText: string
  dictationWpm: number
  result: EvaluationResult
  onUpdateRules: (patch: Partial<EvaluationOptions>) => void
  onRetrySamePassage: () => void
  onNewTest: () => void
}

type ReportTab = 'diff' | 'ledger' | 'matrix' | 'rules'
type DiffMode = 'inline' | 'side-by-side'
type LedgerFilter = 'all' | 'full' | 'half' | ErrorCategory

export function EvaluationStage({
  passageTitle,
  masterText,
  typedText,
  dictationWpm,
  result,
  onUpdateRules,
  onRetrySamePassage,
  onNewTest,
}: EvaluationStageProps) {
  const [activeTab, setActiveTab] = useState<ReportTab>('diff')
  const [diffMode, setDiffMode] = useState<DiffMode>('inline')
  const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter>('all')
  const [selectedSegIdx, setSelectedSegIdx] = useState<number | null>(() => {
    const firstErr = result.segments.findIndex((s) => s.errors.length > 0)
    return firstErr >= 0 ? firstErr : null
  })

  const filteredErrors = useMemo(() => {
    if (ledgerFilter === 'all') return result.errors
    if (ledgerFilter === 'full') {
      return result.errors.filter((e) => e.severity === 'full')
    }
    if (ledgerFilter === 'half') {
      return result.errors.filter((e) => e.severity === 'half')
    }
    return result.errors.filter((e) => e.category === ledgerFilter)
  }, [result.errors, ledgerFilter])

  const selectedSegment: AlignedSegment | null =
    selectedSegIdx !== null ? (result.segments[selectedSegIdx] ?? null) : null

  const handleExportJson = () => {
    const payload = {
      passageTitle,
      dictationWpm,
      evaluatedAt: new Date().toISOString(),
      masterText,
      typedText,
      summary: {
        masterWordCount: result.masterWordCount,
        typedWordCount: result.typedWordCount,
        fullMistakes: result.fullMistakes,
        halfMistakes: result.halfMistakes,
        totalPenaltyValue: result.totalPenaltyValue,
        errorPercentage: result.errorPercentage,
        qualified: result.selectedVerdict.qualified,
        verdict: result.selectedVerdict,
      },
      errors: result.errors,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ssc-steno-report-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const { selectedVerdict } = result

  return (
    <section aria-label="SSC Evaluation Report">
      {/* Hero Verdict Banner */}
      <div
        className={`verdict-banner ${
          selectedVerdict.qualified ? 'pass' : 'fail'
        }`}
      >
        <div style={{ flex: '1 1 360px' }}>
          <span className="verdict-tag">
            {selectedVerdict.qualified ? (
              <CheckCircle2 size={14} />
            ) : (
              <XCircle size={14} />
            )}
            {selectedVerdict.qualified
              ? 'Qualified (Pass)'
              : 'Not Qualified (Exceeds Cutoff)'}
          </span>
          <h2 style={{ margin: '10px 0 4px', fontSize: '1.35rem' }}>
            {passageTitle || 'SSC Skill Test Evaluation'}
          </h2>
          <p style={{ margin: '0 0 12px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Evaluated under <strong>{selectedVerdict.categoryLabel}</strong> • Cutoff:{' '}
            <strong>&le; {selectedVerdict.maxAllowedPercent.toFixed(2)}%</strong> • Dictated at{' '}
            <strong>{dictationWpm} WPM</strong>
            {result.options.timedOut ? ' • Auto-submitted on Timeout' : ''}
          </p>

          <div className="formula-box">
            SSC Error % = ({result.fullMistakes} + {result.halfMistakes}/2) &times; 100 /{' '}
            {result.masterWordCount} = <strong>{result.errorPercentage.toFixed(2)}%</strong>
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Official SSC Error %
          </div>
          <div
            className="verdict-big-pct"
            style={{
              color: selectedVerdict.qualified ? 'var(--pass)' : 'var(--full)',
            }}
          >
            {result.errorPercentage.toFixed(2)}%
          </div>
          <div style={{ fontSize: '0.84rem', fontWeight: 600, marginTop: 4 }}>
            {selectedVerdict.marginPercent >= 0
              ? `${selectedVerdict.marginPercent.toFixed(2)}% inside limit`
              : `${Math.abs(selectedVerdict.marginPercent).toFixed(2)}% over limit`}
          </div>
        </div>
      </div>

      {/* 4 Key Summary Metric Cards */}
      <div className="summary-grid">
        <div className="stat-card">
          <div className="stat-card-label">Full Mistakes (&times;1.0)</div>
          <div className="stat-card-num" style={{ color: 'var(--full)' }}>
            {result.fullMistakes}
          </div>
          <div className="stat-card-sub">
            Omit: {result.countsByCategory.omission + result.countsByCategory.leftover} • Sub:{' '}
            {result.countsByCategory.substitution} • Add:{' '}
            {result.countsByCategory.addition} • Rep: {result.countsByCategory.repetition}
            {result.countsByCategory.incomplete +
              result.countsByCategory.all_caps +
              result.countsByCategory.abbreviation >
              0 &&
              ` • Other: ${
                result.countsByCategory.incomplete +
                result.countsByCategory.all_caps +
                result.countsByCategory.abbreviation
              }`}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-label">Half Mistakes (&times;0.5)</div>
          <div className="stat-card-num" style={{ color: 'var(--half)' }}>
            {result.halfMistakes}
          </div>
          <div className="stat-card-sub">
            Spell: {result.countsByCategory.spelling} • Case:{' '}
            {result.countsByCategory.capitalization} • Punct:{' '}
            {result.countsByCategory.punctuation} • S/P:{' '}
            {result.countsByCategory.singular_plural}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-label">Words &amp; Accuracy</div>
          <div className="stat-card-num" style={{ color: 'var(--pass)' }}>
            {result.accuracyPercentage.toFixed(2)}%
          </div>
          <div className="stat-card-sub">
            Typed {result.typedWordCount} / {result.masterWordCount} master words • Accepted variations:{' '}
            {result.countsByCategory.acceptable_variation}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-label">Transcription Speed</div>
          <div className="stat-card-num">
            {result.netWpm !== null ? `${result.netWpm} WPM` : '—'}
          </div>
          <div className="stat-card-sub">
            {result.grossWpm !== null
              ? `Gross: ${result.grossWpm} WPM • Time: ${formatDuration(
                  result.timeUsedSeconds ?? 0,
                )}`
              : `Total Penalty Value: ${result.totalPenaltyValue}`}
          </div>
        </div>
      </div>

      {/* Main Detailed Tabs Card */}
      <div className="card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div className="tabs-bar" style={{ borderBottom: 'none', marginBottom: 0, paddingBottom: 0 }}>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'diff' ? 'active' : ''}`}
              onClick={() => setActiveTab('diff')}
            >
              Visual Transcript Diff
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'ledger' ? 'active' : ''}`}
              onClick={() => setActiveTab('ledger')}
            >
              Mistakes Ledger ({result.errors.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'matrix' ? 'active' : ''}`}
              onClick={() => setActiveTab('matrix')}
            >
              All-Category Cutoffs
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'rules' ? 'active' : ''}`}
              onClick={() => setActiveTab('rules')}
            >
              <SlidersHorizontal size={14} style={{ verticalAlign: '-2px', marginRight: 5 }} />
              Adjust SSC Rules
            </button>
          </div>

          <div className="no-print" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => window.print()}
            >
              <Printer size={14} />
              Print / PDF
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleExportJson}
            >
              <Download size={14} />
              Export JSON
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onRetrySamePassage}
            >
              <RotateCcw size={14} />
              Practice Again
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onNewTest}
            >
              <FilePlus2 size={14} />
              New Passage
            </button>
          </div>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '14px 0 18px' }} />

        {/* Tab 1: Visual Diff */}
        {activeTab === 'diff' && (
          <div>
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
              <div className="diff-legend" style={{ marginBottom: 0 }}>
                <span className="legend-item">
                  <span className="legend-swatch" style={{ background: '#fee2e2', border: '1px solid #ef4444' }} />
                  Full Mistake / Omission (1.0)
                </span>
                <span className="legend-item">
                  <span className="legend-swatch" style={{ background: '#fffbeb', border: '1px solid #d97706' }} />
                  Half Mistake (0.5)
                </span>
                <span className="legend-item">
                  <span className="legend-swatch" style={{ background: '#ede9fe', border: '1px solid #7c3aed' }} />
                  Addition / Repetition (1.0)
                </span>
                <span className="legend-item">
                  <span className="legend-swatch" style={{ background: '#e0f2fe', border: '1px solid #0284c7' }} />
                  Accepted Variation (0.0)
                </span>
              </div>

              <div className="no-print" style={{ display: 'inline-flex', gap: 6 }}>
                <button
                  type="button"
                  className={`wpm-pill ${diffMode === 'inline' ? 'active' : ''}`}
                  onClick={() => setDiffMode('inline')}
                >
                  Annotated Inline
                </button>
                <button
                  type="button"
                  className={`wpm-pill ${diffMode === 'side-by-side' ? 'active' : ''}`}
                  onClick={() => setDiffMode('side-by-side')}
                >
                  Side-by-Side
                </button>
              </div>
            </div>

            {diffMode === 'inline' ? (
              <div className="diff-flow">
                {result.segments.map((seg, idx) => {
                  const isSelected = selectedSegIdx === idx
                  const className = `tok tok-${seg.kind} ${
                    isSelected ? 'tok-selected' : ''
                  }`
                  const title =
                    seg.errors.length > 0
                      ? seg.errors.map((e) => e.explanation).join(' | ')
                      : 'Exact match'

                  if (seg.kind === 'omission') {
                    return (
                      <span
                        key={idx}
                        className={className}
                        title={title}
                        onClick={() => setSelectedSegIdx(idx)}
                      >
                        [{seg.displayMaster}]
                      </span>
                    )
                  }

                  if (seg.kind === 'addition') {
                    return (
                      <span
                        key={idx}
                        className={className}
                        title={title}
                        onClick={() => setSelectedSegIdx(idx)}
                      >
                        +{seg.displayTyped}
                      </span>
                    )
                  }

                  if (seg.kind === 'exact') {
                    return (
                      <span
                        key={idx}
                        className={className}
                        onClick={() => setSelectedSegIdx(idx)}
                      >
                        {seg.displayMaster}
                      </span>
                    )
                  }

                  return (
                    <span
                      key={idx}
                      className={className}
                      title={title}
                      onClick={() => setSelectedSegIdx(idx)}
                    >
                      {seg.displayTyped}
                      {seg.displayTyped !== seg.displayMaster && (
                        <small style={{ opacity: 0.75, marginLeft: 3 }}>
                          ({seg.displayMaster})
                        </small>
                      )}
                    </span>
                  )
                })}
              </div>
            ) : (
              <div className="side-by-side-grid">
                <div>
                  <h3 style={{ fontSize: '0.86rem', margin: '0 0 8px', color: 'var(--text-muted)' }}>
                    MASTER PASSAGE ({result.masterWordCount} words)
                  </h3>
                  <div className="diff-flow">
                    {result.segments.map((seg, idx) =>
                      seg.displayMaster ? (
                        <span
                          key={idx}
                          className={`tok tok-${
                            seg.kind === 'addition' ? 'exact' : seg.kind
                          } ${selectedSegIdx === idx ? 'tok-selected' : ''}`}
                          onClick={() => setSelectedSegIdx(idx)}
                        >
                          {seg.displayMaster}
                        </span>
                      ) : null,
                    )}
                  </div>
                </div>

                <div>
                  <h3 style={{ fontSize: '0.86rem', margin: '0 0 8px', color: 'var(--text-muted)' }}>
                    YOUR TRANSCRIPTION ({result.typedWordCount} words)
                  </h3>
                  <div className="diff-flow">
                    {result.segments.map((seg, idx) =>
                      seg.displayTyped ? (
                        <span
                          key={idx}
                          className={`tok tok-${seg.kind} ${
                            selectedSegIdx === idx ? 'tok-selected' : ''
                          }`}
                          onClick={() => setSelectedSegIdx(idx)}
                        >
                          {seg.displayTyped}
                        </span>
                      ) : (
                        <span
                          key={idx}
                          className="tok tok-omission"
                          onClick={() => setSelectedSegIdx(idx)}
                        >
                          ∅
                        </span>
                      ),
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Selected Token Inspector */}
            {selectedSegment && (
              <div className="inspector-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <strong>Master:</strong>{' '}
                    <code>{selectedSegment.displayMaster || '(none)'}</code>
                    {'  •  '}
                    <strong>Your Transcript:</strong>{' '}
                    <code>{selectedSegment.displayTyped || '(omitted)'}</code>
                  </div>
                  <div>
                    {selectedSegment.errors.length === 0 ? (
                      <span className="badge badge-pass">0.0 Penalty — Exact Match</span>
                    ) : (
                      selectedSegment.errors.map((err) => (
                        <span
                          key={err.id}
                          className={`badge ${
                            err.severity === 'full'
                              ? 'badge-full'
                              : err.severity === 'half'
                                ? 'badge-half'
                                : 'badge-info'
                          }`}
                          style={{ marginLeft: 6 }}
                        >
                          {formatErrorCategoryLabel(err.category)} ({err.penalty.toFixed(1)})
                        </span>
                      ))
                    )}
                  </div>
                </div>
                {selectedSegment.errors.length > 0 && (
                  <ul style={{ margin: '8px 0 0', paddingLeft: 18, color: 'var(--text-secondary)' }}>
                    {selectedSegment.errors.map((err) => (
                      <li key={err.id}>{err.explanation}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Mistakes Ledger */}
        {activeTab === 'ledger' && (
          <div>
            <div className="preset-strip">
              {(
                [
                  ['all', `All Mistakes (${result.errors.length})`],
                  ['full', `Full (${result.fullMistakes})`],
                  ['half', `Half (${result.halfMistakes})`],
                  ['omission', 'Omission'],
                  ['leftover', 'Left-over'],
                  ['substitution', 'Substitution'],
                  ['addition', 'Addition'],
                  ['repetition', 'Repetition'],
                  ['spelling', 'Spelling'],
                  ['capitalization', 'Capitalization'],
                  ['punctuation', 'Punctuation'],
                  ['singular_plural', 'Singular/Plural'],
                ] as [LedgerFilter, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`preset-chip ${ledgerFilter === key ? 'active' : ''}`}
                  onClick={() => setLedgerFilter(key)}
                >
                  {label}
                </button>
              ))}
            </div>

            {filteredErrors.length === 0 ? (
              <p style={{ color: 'var(--pass)', fontWeight: 600, padding: '18px 0' }}>
                No mistakes found in this category!
              </p>
            ) : (
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Master Word</th>
                      <th>Your Transcript</th>
                      <th>Error Type</th>
                      <th>Penalty</th>
                      <th>SSC Rule Explanation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredErrors.map((err, i) => (
                      <tr key={err.id}>
                        <td>{i + 1}</td>
                        <td>
                          <code>{err.masterText}</code>
                        </td>
                        <td>
                          <code>{err.typedText}</code>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              err.severity === 'full' ? 'badge-full' : 'badge-half'
                            }`}
                          >
                            {formatErrorCategoryLabel(err.category)}
                          </span>
                        </td>
                        <td>
                          <strong>{err.penalty.toFixed(1)}</strong>
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>
                          {err.explanation}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: All-Category Official Cutoffs Matrix */}
        {activeTab === 'matrix' && (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Exam Grade &amp; Category</th>
                  <th>Max Allowed Error %</th>
                  <th>Your Error %</th>
                  <th>Margin</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {result.allVerdicts.map((v, i) => (
                  <tr key={i}>
                    <td>
                      <strong>{v.categoryLabel}</strong>
                    </td>
                    <td>{v.maxAllowedPercent.toFixed(2)}%</td>
                    <td>{result.errorPercentage.toFixed(2)}%</td>
                    <td
                      style={{
                        color: v.marginPercent >= 0 ? 'var(--pass)' : 'var(--full)',
                        fontWeight: 600,
                      }}
                    >
                      {v.marginPercent >= 0
                        ? `+${v.marginPercent.toFixed(2)}%`
                        : `${v.marginPercent.toFixed(2)}%`}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          v.qualified ? 'badge-pass' : 'badge-full'
                        }`}
                      >
                        {v.qualified ? 'QUALIFIED' : 'NOT QUALIFIED'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 4: Live SSC Rules Adjuster */}
        {activeTab === 'rules' && (
          <div style={{ maxWidth: 640 }}>
            <p className="card-subtitle">
              Re-score your existing transcript instantly under different SSC Grade norms or punctuation rules.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
              <div>
                <label className="field-label" htmlFor="eval-grade">
                  <span>Target Grade</span>
                </label>
                <select
                  id="eval-grade"
                  className="select"
                  value={result.options.grade}
                  onChange={(e) =>
                    onUpdateRules({ grade: e.target.value as ExamGrade })
                  }
                >
                  <option value="grade-d">{GRADE_SPECS['grade-d'].label}</option>
                  <option value="grade-c">{GRADE_SPECS['grade-c'].label}</option>
                </select>
              </div>

              <div>
                <label className="field-label" htmlFor="eval-category">
                  <span>Candidate Category</span>
                </label>
                <select
                  id="eval-category"
                  className="select"
                  value={result.options.category}
                  onChange={(e) =>
                    onUpdateRules({
                      category: e.target.value as CandidateCategory,
                    })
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

            <div className="toggle-row">
              <div>
                <div className="toggle-title">Punctuation Strictness</div>
                <div className="toggle-desc">
                  Official SSC evaluates full stops (0.5); Strict also penalizes missing/extra commas and semicolons.
                </div>
              </div>
              <select
                className="select"
                style={{ width: 170 }}
                value={result.options.punctuationStrictness}
                onChange={(e) =>
                  onUpdateRules({
                    punctuationStrictness: e.target.value as PunctuationStrictness,
                  })
                }
              >
                <option value="official">Official SSC</option>
                <option value="strict">Strict (Include Commas)</option>
              </select>
            </div>

            <div className="toggle-row">
              <div>
                <div className="toggle-title">Count Identical Repeated Misspelling Only Once</div>
                <div className="toggle-desc">
                  If you misspelled the exact same word identically multiple times, count only the first occurrence (0.5).
                </div>
              </div>
              <input
                type="checkbox"
                checked={result.options.repeatedSpellingCountsOnce}
                onChange={(e) =>
                  onUpdateRules({ repeatedSpellingCountsOnce: e.target.checked })
                }
              />
            </div>

            <div className="toggle-row">
              <div>
                <div className="toggle-title">Accept British / American Variants</div>
                <div className="toggle-desc">
                  Treat standard UK/US pairs (e.g. <em>colour/color</em>, <em>programme/program</em>) as 0 penalty.
                </div>
              </div>
              <input
                type="checkbox"
                checked={result.options.acceptUsUkVariants}
                onChange={(e) =>
                  onUpdateRules({ acceptUsUkVariants: e.target.checked })
                }
              />
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
