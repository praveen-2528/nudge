import { Trash2, X } from 'lucide-react'
import type { AttemptRecord } from '../storage/historyStore'
import { formatDuration } from '../utils/formatters'

interface RulesModalProps {
  open: boolean
  onClose: () => void
}

export function RulesModal({ open, onClose }: RulesModalProps) {
  if (!open) return null

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Official SSC Evaluation Rules">
      <div className="modal-card">
        <div className="modal-header">
          <h2 className="card-title">Official SSC Stenographer Skill Test Rules</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">
          <div className="formula-box" style={{ marginBottom: 16 }}>
            Error % = ((Full Mistakes + Half Mistakes / 2) × 100) / Master Words
          </div>

          <h3 style={{ marginTop: 0, fontSize: '0.95rem' }}>1. Full Mistakes (1.0 Penalty Each)</h3>
          <ul style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', paddingLeft: 20 }}>
            <li><strong>Omission:</strong> Every omitted word or figure (including left-over untyped words at timeout).</li>
            <li><strong>Substitution:</strong> Typing a wrong/different word or figure (e.g., <em>effect</em> for <em>affect</em>, <em>15</em> for <em>50</em>).</li>
            <li><strong>Addition:</strong> Inserting any extra word or figure not in the dictated passage.</li>
            <li><strong>Repetition:</strong> Repeating a word unnecessarily (e.g., <em>&ldquo;shall shall&rdquo;</em>).</li>
            <li><strong>Incomplete Word:</strong> Half-typed word when time expires.</li>
            <li><strong>Abbreviations / Expansions:</strong> Using <em>Dr.</em> for <em>Doctor</em> or vice versa.</li>
            <li><strong>ALL CAPS:</strong> Typing an entire word in CAPITAL LETTERS when not capitalized that way in the master passage.</li>
          </ul>

          <h3 style={{ fontSize: '0.95rem' }}>2. Half Mistakes (0.5 Penalty Each)</h3>
          <ul style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', paddingLeft: 20 }}>
            <li><strong>Spelling Errors:</strong> Misspelling a word (e.g., <em>goverment</em> for <em>government</em>).</li>
            <li><strong>Singular / Plural Slips:</strong> Typing singular for plural or vice versa (<em>student</em> vs <em>students</em>).</li>
            <li><strong>Capitalization Slips:</strong> Lowercase at sentence start or on proper nouns, or wrong capitalization.</li>
            <li><strong>Full Stop / Sentence End:</strong> Omitting or misplacing a full stop (<code>.</code>) at sentence end.</li>
          </ul>

          <h3 style={{ marginTop: 14, fontSize: '0.95rem' }}>3. Acceptable Variations (0 Penalty)</h3>
          <ul style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', paddingLeft: 20 }}>
            <li><strong>Numerals vs Words:</strong> Typing <em>50</em> or <em>fifty</em> (and <em>1st</em> vs <em>first</em>, <em>50%</em> vs <em>fifty percent</em>).</li>
            <li><strong>Standard Honorifics:</strong> <em>Honourable</em>, <em>Hon&rsquo;ble</em>, and <em>Hon.</em> are all treated as correct.</li>
          </ul>

          <h3 style={{ marginTop: 14, fontSize: '0.95rem' }}>4. Exam Standards & Permissible Error Cutoffs</h3>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Grade</th>
                  <th>Speed &amp; Words</th>
                  <th>Transcription Time</th>
                  <th>UR Cutoff</th>
                  <th>OBC/EWS/SC/ST/ESM</th>
                  <th>PwBD</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Grade D</strong></td>
                  <td>80 WPM (800 words / 10m)</td>
                  <td>50m (EN) / 65m (HI)</td>
                  <td>&le; 7.00%</td>
                  <td>&le; 10.00%</td>
                  <td>&le; 10.00%</td>
                </tr>
                <tr>
                  <td><strong>Grade C</strong></td>
                  <td>100 WPM (1,000 words / 10m)</td>
                  <td>40m (EN) / 55m (HI)</td>
                  <td>&le; 5.00%</td>
                  <td>&le; 7.00%</td>
                  <td>&le; 10.00%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Got It
          </button>
        </div>
      </div>
    </div>
  )
}

interface HistoryModalProps {
  open: boolean
  records: AttemptRecord[]
  onClose: () => void
  onSelectRecord: (rec: AttemptRecord) => void
  onDeleteRecord: (id: string) => void
  onClearAll: () => void
}

export function HistoryModal({
  open,
  records,
  onClose,
  onSelectRecord,
  onDeleteRecord,
  onClearAll,
}: HistoryModalProps) {
  if (!open) return null

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Practice Attempt History">
      <div className="modal-card">
        <div className="modal-header">
          <h2 className="card-title">Practice History ({records.length})</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">
          {records.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '24px 0' }}>
              No completed tests yet. Finish a dictation &amp; transcription test to track your progress here.
            </p>
          ) : (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Passage</th>
                    <th>WPM / Grade</th>
                    <th>Error %</th>
                    <th>Result</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((rec) => (
                    <tr key={rec.id}>
                      <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {new Date(rec.createdAt).toLocaleDateString()}
                        <br />
                        {rec.result.timeUsedSeconds
                          ? formatDuration(rec.result.timeUsedSeconds)
                          : '—'}
                      </td>
                      <td>
                        <strong>{rec.passageTitle || 'Custom Passage'}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {rec.result.masterWordCount} words • {rec.result.fullMistakes}F / {rec.result.halfMistakes}H
                        </div>
                      </td>
                      <td style={{ fontSize: '0.82rem' }}>
                        {rec.dictationWpm} WPM
                        <div style={{ color: 'var(--text-muted)' }}>
                          {rec.result.options.grade === 'grade-c' ? 'Grade C' : 'Grade D'} ({rec.result.options.category})
                        </div>
                      </td>
                      <td>
                        <strong>{rec.result.errorPercentage.toFixed(2)}%</strong>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            rec.result.selectedVerdict.qualified
                              ? 'badge-pass'
                              : 'badge-full'
                          }`}
                        >
                          {rec.result.selectedVerdict.qualified ? 'QUALIFIED' : 'NOT QUALIFIED'}
                        </span>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            onSelectRecord(rec)
                            onClose()
                          }}
                          style={{ marginRight: 6 }}
                        >
                          Open
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => onDeleteRecord(rec.id)}
                          aria-label="Delete attempt"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="modal-footer">
          {records.length > 0 && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClearAll}>
              Clear All History
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
