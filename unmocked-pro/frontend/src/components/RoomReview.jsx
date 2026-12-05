import React, { useState, useEffect } from 'react';
import { ArrowLeft, Users, CheckCircle, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import QuestionRenderer from './QuestionRenderer';
import DIChartRenderer from './DIChartRenderer';
import { formatRichTextHtml, typesetMath } from '../utils/questionUtils';

export default function RoomReview({ sessionId, onBack, currentUser }) {
  const [roomData, setRoomData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('leaderboard'); // 'leaderboard' or 'questions'
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const navigate = useNavigate();
  
  useEffect(() => {
    fetch(`/api/public/history-rooms/${sessionId}`)
      .then(res => res.json())
      .then(data => {
        setRoomData(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [sessionId]);

  useEffect(() => {
    return typesetMath();
  }, [currentQuestionIdx, roomData, activeTab]);


  if (loading) return <div style={{ padding: '40px', color: 'var(--text-primary)' }}>Loading room details...</div>;
  if (!roomData || !Array.isArray(roomData) || roomData.length === 0) return <div style={{ padding: '40px', color: 'var(--text-primary)' }}>No data found for this room.</div>;

  // Assuming all players took the same test, parse test_data from the first valid submission
  const firstValid = roomData.find(d => d.test_data && d.test_data !== '{}');
  const testData = firstValid ? JSON.parse(firstValid.test_data) : null;
  const examName = roomData[0].exam_name;
  const gameMode = roomData[0].game_mode;

  // Aggregate stats
  let totalScore = 0;
  let maxScore = 0;
  let totalQuestions = 0;
  let correctSum = 0;
  let totalAttempted = 0;

  const parseJSON = (str) => {
    if (!str) return {};
    try { 
      const parsed = JSON.parse(str); 
      return parsed || {}; 
    } 
    catch(e) { return {}; }
  };

  const players = roomData.map(d => {
    totalScore += d.score;
    maxScore = Math.max(maxScore, d.score);
    totalQuestions = d.total_questions;
    correctSum += d.correct;
    totalAttempted += (d.correct + d.incorrect);
    return {
      id: d.user_id,
      name: d.user_name || 'Unknown',
      score: d.score,
      accuracy: d.accuracy,
      correct: d.correct,
      incorrect: d.incorrect,
      time_spent: parseJSON(d.time_spent),
      answers: parseJSON(d.answers)
    };
  }).sort((a, b) => b.score - a.score);

  const avgAccuracy = totalAttempted > 0 ? (correctSum / totalAttempted) * 100 : 0;

  // Flatten all questions for the Question Review tab
  let allQuestions = [];
  if (testData && testData.sections) {
    testData.sections.forEach((sec, sIdx) => {
      sec.questions.forEach((q, qIdx) => {
        allQuestions.push({ ...q, sectionName: sec.name, sIdx, qIdx });
      });
    });
  }

  const formatTime = (secs) => {
    if (!secs) return '0s';
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
  };

  return (
    <div className="animate-fade-in" style={{ padding: '24px' }}>
      <button 
        onClick={onBack}
        style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', marginBottom: '24px', fontSize: '1rem' }}
      >
        <ArrowLeft size={20} /> Back to Rooms
      </button>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h2 style={{ fontSize: '2rem', margin: '0 0 8px 0', color: 'var(--text-primary)' }}>{examName}</h2>
          <div style={{ display: 'flex', gap: '16px', color: 'var(--text-secondary)' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Users size={16} /> {players.length} Players</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><CheckCircle size={16} /> Room Avg Accuracy: {avgAccuracy.toFixed(1)}%</span>
            <span>Room Code: {sessionId}</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button 
            onClick={() => setActiveTab('leaderboard')}
            style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer', background: activeTab === 'leaderboard' ? 'var(--accent-color)' : 'var(--surface-color)', color: activeTab === 'leaderboard' ? '#fff' : 'var(--text-primary)' }}
          >
            Leaderboard
          </button>
          <button 
            onClick={() => {
              if (roomData.length > 0) {
                const myData = roomData.find(d => d.user_id === currentUser?.id);
                const targetId = myData ? myData.id : roomData[0].id;
                navigate(`/review/${targetId}${!myData ? '?clean=true' : ''}`);
              }
            }}
            style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer', background: activeTab === 'questions' ? 'var(--accent-color)' : 'var(--surface-color)', color: activeTab === 'questions' ? '#fff' : 'var(--text-primary)' }}
          >
            Review Questions
          </button>
        </div>
      </div>

      {activeTab === 'leaderboard' && (
        <div className="glass-card" style={{ padding: '0', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: 'var(--surface-raised)', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '16px 24px', color: 'var(--text-secondary)' }}>Rank</th>
                <th style={{ padding: '16px 24px', color: 'var(--text-secondary)' }}>Player</th>
                <th style={{ padding: '16px 24px', color: 'var(--text-secondary)' }}>Score</th>
                <th style={{ padding: '16px 24px', color: 'var(--text-secondary)' }}>Accuracy</th>
                <th style={{ padding: '16px 24px', color: 'var(--text-secondary)' }}>Right / Wrong</th>
              </tr>
            </thead>
            <tbody>
              {players.map((p, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '16px 24px', fontWeight: 'bold', color: idx === 0 ? '#b7791f' : idx === 1 ? 'var(--text-secondary)' : idx === 2 ? '#b45309' : 'var(--text-primary)' }}>
                    #{idx + 1}
                  </td>
                  <td style={{ padding: '16px 24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div className="avatar-placeholder" style={{ width: '32px', height: '32px', fontSize: '0.9rem', background: 'var(--sage)', color: '#fff', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
                        {p.name.charAt(0).toUpperCase()}
                      </div>
                      <span style={{ fontWeight: '500' }}>{p.name}</span>
                    </div>
                  </td>
                  <td style={{ padding: '16px 24px', fontWeight: 'bold', color: 'var(--sage)' }}>{(p.score || 0).toFixed(2)} pts</td>
                  <td style={{ padding: '16px 24px' }}>{(p.accuracy || 0).toFixed(1)}%</td>
                  <td style={{ padding: '16px 24px' }}>
                    <span style={{ color: 'var(--sage)', fontWeight: 600 }}>{p.correct}</span> / <span style={{ color: 'var(--tomato)', fontWeight: 600 }}>{p.incorrect}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'questions' && allQuestions.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '24px' }}>
          {/* Question Viewer */}
          <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px', paddingBottom: '16px', borderBottom: '1px solid var(--glass-border)' }}>
              <h3 style={{ margin: 0, color: 'var(--text-secondary)' }}>{allQuestions[currentQuestionIdx].sectionName} - Question {allQuestions[currentQuestionIdx].qIdx + 1}</h3>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button 
                  onClick={() => setCurrentQuestionIdx(prev => Math.max(0, prev - 1))}
                  disabled={currentQuestionIdx === 0}
                  className="btn btn-secondary" style={{ padding: '6px 12px' }}
                >
                  Prev
                </button>
                <button 
                  onClick={() => setCurrentQuestionIdx(prev => Math.min(allQuestions.length - 1, prev + 1))}
                  disabled={currentQuestionIdx === allQuestions.length - 1}
                  className="btn btn-primary" style={{ padding: '6px 12px' }}
                >
                  Next
                </button>
              </div>
            </div>
            
            {allQuestions[currentQuestionIdx].passage && (
              <div className="math-inline-force" style={{ marginBottom: '20px', padding: '16px', borderRadius: '10px', background: 'var(--surface-raised)', border: '1px solid var(--border)', lineHeight: '1.6' }} dangerouslySetInnerHTML={{ __html: formatRichTextHtml(allQuestions[currentQuestionIdx].passage) }} />
            )}

            {allQuestions[currentQuestionIdx].chartData && (
              <div style={{ marginBottom: '20px' }}>
                <DIChartRenderer chartData={allQuestions[currentQuestionIdx].chartData} />
              </div>
            )}

            <QuestionRenderer text={allQuestions[currentQuestionIdx].text || allQuestions[currentQuestionIdx].question || ''} theme="light" />
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {['A', 'B', 'C', 'D', 'E'].map((opt, optIdx) => {
                const qItem = allQuestions[currentQuestionIdx];
                const optText = Array.isArray(qItem.options) ? qItem.options[optIdx] : qItem[`option${opt}`];
                if (!optText) return null;
                const isCorrect = qItem.answer === opt;
                
                return (
                  <div key={opt} style={{
                    padding: '16px',
                    borderRadius: '10px',
                    border: isCorrect ? '2px solid var(--sage)' : '1px solid var(--border)',
                    background: isCorrect ? 'var(--sage-soft)' : 'var(--surface-raised)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px'
                  }}>
                    <strong style={{ color: isCorrect ? 'var(--sage)' : 'var(--text-secondary)', flexShrink: 0 }}>{opt}.</strong>
                    <span className="math-inline-force" style={{ flex: 1, minWidth: 0 }} dangerouslySetInnerHTML={{ __html: formatRichTextHtml(optText) }} />
                    {isCorrect && <span style={{ marginLeft: 'auto', color: 'var(--sage)', fontSize: '0.9rem', fontWeight: 'bold', flexShrink: 0 }}>✓ Correct Answer</span>}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Participant Breakdown Panel */}
          <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column' }}>
            <h3 style={{ margin: '0 0 16px 0', paddingBottom: '16px', borderBottom: '1px solid var(--border)' }}>Player Responses</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', overflowY: 'auto' }}>
              {players.map(p => {
                const qId = allQuestions[currentQuestionIdx].id;
                const selectedAns = p.answers[qId];
                const timeSpent = p.time_spent[qId] || 0;
                const actualAns = allQuestions[currentQuestionIdx].answer;
                
                let bgColor = 'var(--surface-raised)';
                let borderColor = 'var(--border)';
                let statusText = 'Skipped';
                
                if (selectedAns && selectedAns !== '0') {
                  if (selectedAns === actualAns) {
                    bgColor = 'var(--sage-soft)';
                    borderColor = 'var(--sage)';
                    statusText = `Selected ${selectedAns}`;
                  } else {
                    bgColor = 'var(--tomato-muted)';
                    borderColor = 'var(--tomato)';
                    statusText = `Selected ${selectedAns}`;
                  }
                }
                
                return (
                  <div key={p.id} style={{ 
                    padding: '12px', 
                    borderRadius: '10px', 
                    background: bgColor,
                    border: `1px solid ${borderColor}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: '1.1rem' }}>{p.name}</strong>
                      <span style={{ fontWeight: 'bold', color: selectedAns === actualAns ? 'var(--sage)' : (selectedAns && selectedAns !== '0' ? 'var(--tomato)' : 'var(--text-secondary)') }}>
                        {statusText}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                      <Clock size={14} /> {formatTime(timeSpent)} spent
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
