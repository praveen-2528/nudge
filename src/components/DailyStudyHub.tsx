'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { FocusTopic, DailyStudyLog, ExamCategory, DailyAgendaItem } from '../types';
import {
  getDailyStudyLog,
  recordStudySession,
  updateDailyGoal,
  getFocusTopics,
  saveFocusTopics,
  toggleProblemTypeStatus,
  EXAM_CATEGORIES,
  getDailyAgenda,
  addDailyAgendaItem,
  toggleDailyAgendaItem,
  removeDailyAgendaItem,
  clearCompletedAgendaItems,
  syncCustomTopicToServer,
} from '../lib/engine';
import NudgeLogo from './NudgeLogo';
import {
  ExamIcon,
  IconArrowLeft,
  IconBolt,
  IconTarget,
  IconPlay,
  IconPause,
  IconCheck,
  IconCheckCircle,
  IconStatusDone,
  IconStatusOpen,
  IconClipboardCheck,
  IconClose,
  IconPlus,
  IconCriticalDot,
  IconTimer,
  IconLightbulb,
  IconAlertTriangle,
} from './Icons';

interface DailyStudyHubProps {
  onBackToWarmup: () => void;
  onGoHome?: () => void;
  initialTopicName?: string;
}

export default function DailyStudyHub({
  onBackToWarmup,
  onGoHome,
  initialTopicName,
}: DailyStudyHubProps) {
  // --- Daily Log & Tracker State ---
  const [dailyLog, setDailyLog] = useState<DailyStudyLog>(() => getDailyStudyLog());
  const [focusTopics, setFocusTopics] = useState<FocusTopic[]>(() => getFocusTopics());
  const [agendaItems, setAgendaItems] = useState<DailyAgendaItem[]>(() => getDailyAgenda());

  // --- Active Timer State ---
  const [timerMode, setTimerMode] = useState<'stopwatch' | 'countdown'>('countdown');
  const [countdownDuration, setCountdownDuration] = useState<number>(25 * 60);
  const [elapsedOrRemaining, setElapsedOrRemaining] = useState<number>(25 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [sessionStartTime, setSessionStartTime] = useState<number | null>(null);
  const [activeTopicTag, setActiveTopicTag] = useState<string>(initialTopicName || 'Speed Math & Calculation Drills');
  const [topicFeedbackNotice, setTopicFeedbackNotice] = useState<string | null>(null);

  // --- Agenda Input State ---
  const [newAgendaTitle, setNewAgendaTitle] = useState('');
  const [newAgendaMins, setNewAgendaMins] = useState(25);

  // --- Filter & Add State ---
  const [selectedExam, setSelectedExam] = useState<ExamCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'critical' | 'to_practice' | 'mastered'>('all');
  const [showAddModal, setShowAddModal] = useState<boolean>(false);

  // New topic form state
  const [newTopicName, setNewTopicName] = useState('');
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newExamCat, setNewExamCat] = useState<ExamCategory>('ssc_cgl');
  const [newProblemTitle, setNewProblemTitle] = useState('');
  const [newProblemPattern, setNewProblemPattern] = useState('');
  const [newProblemTip, setNewProblemTip] = useState('');

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Sync log and agenda on mount
  useEffect(() => {
    setDailyLog(getDailyStudyLog());
    setFocusTopics(getFocusTopics());
    setAgendaItems(getDailyAgenda());
  }, []);

  // Timer Tick
  useEffect(() => {
    if (isTimerRunning) {
      timerRef.current = setInterval(() => {
        setElapsedOrRemaining(prev => {
          if (timerMode === 'countdown') {
            if (prev <= 1) {
              handleCompleteSession(countdownDuration);
              return 0;
            }
            return prev - 1;
          } else {
            return prev + 1;
          }
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isTimerRunning, timerMode, countdownDuration]);

  // Start / Pause Timer
  const handleToggleTimer = useCallback(() => {
    if (!isTimerRunning) {
      if (!sessionStartTime) setSessionStartTime(Date.now());
      setIsTimerRunning(true);
    } else {
      setIsTimerRunning(false);
    }
  }, [isTimerRunning, sessionStartTime]);

  // Complete session & log
  const handleCompleteSession = useCallback((overrideSeconds?: number) => {
    setIsTimerRunning(false);
    let secondsStudied = 0;

    if (timerMode === 'countdown') {
      secondsStudied = overrideSeconds || (countdownDuration - elapsedOrRemaining);
    } else {
      secondsStudied = elapsedOrRemaining;
    }

    if (secondsStudied > 10) {
      const updatedLog = recordStudySession(secondsStudied, activeTopicTag, timerMode);
      setDailyLog({ ...updatedLog });
    }

    // Reset session
    setSessionStartTime(null);
    if (timerMode === 'countdown') {
      setElapsedOrRemaining(countdownDuration);
    } else {
      setElapsedOrRemaining(0);
    }
  }, [timerMode, countdownDuration, elapsedOrRemaining, activeTopicTag]);

  // Mode change
  const handleModeChange = (mode: 'stopwatch' | 'countdown') => {
    setIsTimerRunning(false);
    setTimerMode(mode);
    setSessionStartTime(null);
    if (mode === 'countdown') {
      setElapsedOrRemaining(countdownDuration);
    } else {
      setElapsedOrRemaining(0);
    }
  };

  const handleCountdownOption = (secs: number) => {
    setIsTimerRunning(false);
    setCountdownDuration(secs);
    setElapsedOrRemaining(secs);
    setSessionStartTime(null);
  };

  // Toggle problem status in knowledge bank
  const handleToggleProblem = (topicId: string, probId: string) => {
    const updated = toggleProblemTypeStatus(topicId, probId);
    setFocusTopics([...updated]);
  };

  // Set topic active in timer with friendly feedback
  const handleSelectTopicToStudy = (topicName: string, mins?: number) => {
    setActiveTopicTag(topicName);
    if (mins && timerMode === 'countdown') {
      const secs = mins * 60;
      setCountdownDuration(secs);
      setElapsedOrRemaining(secs);
      setIsTimerRunning(false);
    }
    setTopicFeedbackNotice(`Active Focus: ${topicName}`);
    setTimeout(() => setTopicFeedbackNotice(null), 3000);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // --- AGENDA HANDLERS ---
  const handleAddAgendaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAgendaTitle.trim()) return;
    const updated = addDailyAgendaItem(newAgendaTitle, newAgendaMins);
    setAgendaItems([...updated]);
    setNewAgendaTitle('');
  };

  const handleToggleAgenda = (id: string) => {
    const updated = toggleDailyAgendaItem(id);
    setAgendaItems([...updated]);
  };

  const handleRemoveAgenda = (id: string) => {
    const updated = removeDailyAgendaItem(id);
    setAgendaItems([...updated]);
  };

  const handleClearCompletedAgenda = () => {
    const updated = clearCompletedAgendaItems();
    setAgendaItems([...updated]);
  };

  const handleQuickAddAgenda = (title: string, mins = 30) => {
    const updated = addDailyAgendaItem(title, mins);
    setAgendaItems([...updated]);
  };

  // Add custom focus card to knowledge bank
  const handleCreateTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicName.trim()) return;

    const newCard: FocusTopic = {
      id: 'focus_custom_' + Date.now(),
      topicId: 'custom_' + Date.now(),
      topicName: newTopicName.trim(),
      subjectName: newSubjectName.trim() || 'General Syllabus',
      examCategory: newExamCat,
      priority: 'recommended',
      sourceReason: 'Custom study target added by student',
      estimatedMinutes: 40,
      isCompleted: false,
      problemTypes: [
        {
          id: 'pt_custom_1',
          title: newProblemTitle.trim() || 'Core Question Pattern',
          pattern: newProblemPattern.trim() || 'Practice standard model questions from syllabus.',
          drillTip: newProblemTip.trim() || 'Focus on step accuracy before speed.',
          status: 'to_practice',
        },
      ],
    };

    const updated = [newCard, ...focusTopics];
    saveFocusTopics(updated);
    syncCustomTopicToServer(newCard);
    setFocusTopics(updated);

    // Reset form
    setNewTopicName('');
    setNewSubjectName('');
    setNewProblemTitle('');
    setNewProblemPattern('');
    setNewProblemTip('');
    setShowAddModal(false);
  };

  // Formatters
  const formatTimeHoursMins = (totalSecs: number) => {
    const hours = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m`;
  };

  const formatTimerDigits = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Goal & agenda stats
  const goalProgress = Math.min(100, Math.round((dailyLog.totalSeconds / dailyLog.dailyGoalSeconds) * 100));
  const goalHours = (dailyLog.dailyGoalSeconds / 3600).toFixed(1);

  const completedAgendaCount = agendaItems.filter(i => i.isCompleted).length;
  const totalAgendaCount = agendaItems.length;
  const agendaPercent = totalAgendaCount > 0 ? Math.round((completedAgendaCount / totalAgendaCount) * 100) : 0;

  // Filter topics
  const filteredTopics = focusTopics.filter(t => {
    const matchesExam = selectedExam === 'all' || t.examCategory === selectedExam || t.examCategory === 'all';
    if (!matchesExam) return false;

    if (statusFilter === 'critical') return t.priority === 'critical';
    if (statusFilter === 'mastered') return t.isCompleted;
    if (statusFilter === 'to_practice') return !t.isCompleted;
    return true;
  });

  return (
    <div className="flex-1 flex flex-col max-w-7xl mx-auto w-full px-4 sm:px-6 pt-3 pb-24">
      {/* Top Header Bar with Background Blur */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:px-6 sm:py-4 rounded-3xl bg-[var(--surface-header-glass)] backdrop-blur-md border border-[var(--border)] shadow-sm mb-6">
        <div>
          <div className="flex items-center gap-3">
            <NudgeLogo size={34} showWordmark={false} />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black tracking-[-0.02em] uppercase text-[var(--sage)]">Nudge</span>
                <span className="text-[var(--border)]">/</span>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)]">
                  Daily Study Workspace
                </h1>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Whole-day study accumulator & user-driven daily focus agenda
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {onGoHome && (
            <button
              onClick={onGoHome}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--sage)] transition-smooth active:scale-[0.97]"
            >
              <IconArrowLeft size={14} />
              <span>Home</span>
            </button>
          )}
          <button
            onClick={onBackToWarmup}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-xs font-bold text-[var(--text-primary)] transition-smooth hover:border-[var(--accent)] hover:text-[var(--accent)] active:scale-[0.97] shadow-xs"
          >
            <IconBolt size={14} className="text-[var(--accent)]" />
            <span>60s Warm-Up Drill</span>
          </button>
        </div>
      </header>

      {/* Floating feedback toast when setting active topic */}
      {topicFeedbackNotice && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 px-4 py-2.5 rounded-full bg-[var(--foreground)] text-[var(--background)] text-xs font-bold shadow-xl animate-[fadeUp_0.2s_ease-out] flex items-center gap-2">
          <IconTarget size={15} />
          <span>{topicFeedbackNotice}</span>
        </div>
      )}

      {/* ======================================================== */}
      {/* MAIN HERO ROW: 65% STUDY TIMER | 35% AGENDA OF THE DAY */}
      {/* ======================================================== */}
      <div className="flex flex-col lg:flex-row items-start gap-6 mb-12">
        {/* ==================================================== */}
        {/* 65% LEFT PARTITION: STUDY TIMER & CUMULATIVE TIME     */}
        {/* ==================================================== */}
        <div className="w-full lg:w-[65%] flex flex-col gap-6">
          {/* 1. Today's Total Study Time & Goal Progress */}
          <section className="rounded-3xl bg-[var(--surface-glass)] backdrop-blur-[3px] border border-[var(--border)] p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-5 border-b border-[var(--border-subtle)]">
              <div>
                <span className="text-[11px] font-bold tracking-widest uppercase text-[var(--text-tertiary)] block mb-1">
                  Today's Accumulated Study Time
                </span>
                <div className="flex items-baseline gap-3">
                  <span className="text-4xl sm:text-5xl font-light tracking-tight text-[var(--text-primary)] tabular-nums font-mono leading-none">
                    {formatTimeHoursMins(dailyLog.totalSeconds)}
                  </span>
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    of {goalHours}h target ({goalProgress}%)
                  </span>
                </div>

                {/* Progress bar */}
                <div className="w-full sm:w-80 h-2 rounded-full bg-[var(--surface-raised)] mt-3 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-all duration-700 ease-out"
                    style={{ width: `${goalProgress}%` }}
                  />
                </div>
              </div>

              {/* Goal Presets */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-[var(--text-secondary)]">Target:</span>
                {[2, 4, 6, 8].map(hrs => (
                  <button
                    key={hrs}
                    onClick={() => setDailyLog(updateDailyGoal(hrs))}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-smooth ${
                      Math.round(dailyLog.dailyGoalSeconds / 3600) === hrs
                        ? 'bg-[var(--accent-muted)] text-[var(--accent)] border border-[var(--accent)] shadow-xs'
                        : 'bg-[var(--surface-raised)] text-[var(--text-secondary)] border border-[var(--border)] hover:text-[var(--text-primary)] hover:border-[var(--sage)]'
                    }`}
                  >
                    {hrs}h
                  </button>
                ))}
              </div>
            </div>

            {/* Active Topic Banner & Timer Mode Switcher */}
            <div className="pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-[var(--text-tertiary)]">Current Topic:</span>
                <span className="text-xs font-bold text-[var(--accent)] bg-[var(--accent-muted)] px-3 py-1 rounded-lg border border-[var(--accent-border)] truncate max-w-xs">
                  {activeTopicTag}
                </span>
              </div>

              {/* Countdown vs Stopwatch Mode */}
              <div className="flex items-center gap-1 bg-[var(--surface-raised)] p-1 rounded-xl border border-[var(--border)]">
                <button
                  onClick={() => handleModeChange('countdown')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-smooth ${
                    timerMode === 'countdown'
                      ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Focus Block
                </button>
                <button
                  onClick={() => handleModeChange('stopwatch')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-smooth ${
                    timerMode === 'stopwatch'
                      ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Flow / Stopwatch
                </button>
              </div>
            </div>
          </section>

          {/* 2. Main Live Interactive Clock Cockpit */}
          <section className="rounded-3xl bg-[var(--surface-glass-strong)] backdrop-blur-[3px] border border-[var(--border)] p-6 sm:p-8 shadow-sm flex flex-col items-center justify-center text-center">
            {/* Clock digits */}
            <div className="text-6xl sm:text-8xl md:text-9xl font-thin tracking-tight text-[var(--text-primary)] font-mono tabular-nums leading-none my-4">
              {formatTimerDigits(elapsedOrRemaining)}
            </div>

            <p className="text-xs font-bold uppercase tracking-widest text-[var(--text-tertiary)] mb-6">
              {timerMode === 'countdown' ? 'Countdown Block' : 'Open Flow Stopwatch'}
            </p>

            {/* Interval Presets for Focus Block */}
            {timerMode === 'countdown' && !isTimerRunning && (
              <div className="flex items-center justify-center gap-2 mb-6 flex-wrap">
                {[
                  { label: '15m Sprint', sec: 15 * 60 },
                  { label: '25m Pomodoro', sec: 25 * 60 },
                  { label: '45m Deep Work', sec: 45 * 60 },
                  { label: '60m Marathon', sec: 60 * 60 },
                ].map(opt => (
                  <button
                    key={opt.sec}
                    onClick={() => handleCountdownOption(opt.sec)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-smooth ${
                      countdownDuration === opt.sec
                        ? 'bg-[var(--accent)] text-[var(--background)] font-bold shadow-xs'
                        : 'bg-[var(--surface-raised)] text-[var(--text-secondary)] border border-[var(--border)] hover:text-[var(--text-primary)] hover:border-[var(--sage)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {/* Action CTA Buttons */}
            <div className="flex items-center gap-3 flex-wrap justify-center">
              <button
                onClick={handleToggleTimer}
                className={`px-8 py-4 rounded-2xl font-bold text-sm tracking-tight transition-smooth active:scale-[0.97] shadow-md inline-flex items-center gap-2 ${
                  isTimerRunning
                    ? 'bg-[var(--warn)] text-[var(--background)] hover:opacity-90 shadow-[0_4px_16px_rgba(194,136,48,0.3)]'
                    : 'bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] shadow-[0_4px_20px_rgba(226,74,51,0.35)]'
                }`}
              >
                {isTimerRunning ? <IconPause size={16} /> : <IconPlay size={16} />}
                <span>{isTimerRunning ? 'Pause Study' : 'Start Focus Session'}</span>
              </button>

              {(isTimerRunning || (timerMode === 'countdown' ? elapsedOrRemaining < countdownDuration : elapsedOrRemaining > 0)) && (
                <button
                  onClick={() => handleCompleteSession()}
                  className="px-5 py-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent)] transition-smooth active:scale-[0.97] inline-flex items-center gap-1.5"
                >
                  <IconCheck size={14} className="text-[var(--sage)]" />
                  <span>Log & Finish Block</span>
                </button>
              )}
            </div>

            {/* Completed sessions today */}
            {dailyLog.sessions.length > 0 && (
              <div className="w-full pt-8 mt-6 border-t border-[var(--border-subtle)] text-left">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-tertiary)] block mb-2.5">
                  Today's Recorded Sessions ({dailyLog.sessions.length}):
                </span>
                <div className="flex flex-wrap gap-2">
                  {dailyLog.sessions.slice(0, 8).map(sess => (
                    <div
                      key={sess.id}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-xs"
                    >
                      <IconStatusDone size={13} className="text-[var(--success)]" />
                      <span className="font-bold text-[var(--text-primary)] font-mono">
                        {Math.round(sess.durationSeconds / 60)}m
                      </span>
                      <span className="text-[var(--text-secondary)] truncate max-w-[150px]">
                        {sess.topicName}
                      </span>
                      <span className="text-[var(--text-tertiary)] text-[10px]">
                        {sess.timestamp}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* ==================================================== */}
        {/* 35% RIGHT PARTITION: AGENDA OF THE DAY (User-Added)  */}
        {/* ==================================================== */}
        <div className="w-full lg:w-[35%] flex flex-col gap-4 lg:sticky lg:top-16">
          <section className="rounded-3xl bg-[var(--surface-glass-strong)] backdrop-blur-[3px] border border-[var(--border)] p-6 shadow-sm flex flex-col">
            {/* Agenda Header & Completion Progress */}
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)] mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-[var(--sage-muted)] text-[var(--sage)] flex items-center justify-center">
                    <IconClipboardCheck size={14} />
                  </span>
                  <h2 className="text-base font-bold text-[var(--text-primary)]">
                    Agenda of the Day
                  </h2>
                </div>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  Tasks & targets added by you for today
                </p>
              </div>

              {totalAgendaCount > 0 && (
                <div className="text-right">
                  <span className="text-xs font-bold text-[var(--accent)] font-mono">
                    {completedAgendaCount}/{totalAgendaCount} done
                  </span>
                  <span className="text-[10px] text-[var(--text-tertiary)] block">
                    {agendaPercent}% complete
                  </span>
                </div>
              )}
            </div>

            {/* Agenda Progress Bar */}
            {totalAgendaCount > 0 && (
              <div className="w-full h-1.5 rounded-full bg-[var(--surface-raised)] mb-4 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--sage)] transition-all duration-500 ease-out"
                  style={{ width: `${agendaPercent}%` }}
                />
              </div>
            )}

            {/* User Quick Add Task Form */}
            <form onSubmit={handleAddAgendaSubmit} className="space-y-2 mb-5">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  placeholder="+ Add agenda item for today..."
                  value={newAgendaTitle}
                  onChange={e => setNewAgendaTitle(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-xs text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus:border-[var(--accent)] transition-smooth"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2.5 rounded-xl bg-[var(--accent)] text-white font-bold text-xs hover:bg-[var(--accent-hover)] transition-smooth active:scale-[0.96]"
                >
                  Add
                </button>
              </div>

              {/* Duration picker for the new task */}
              <div className="flex items-center gap-1.5 pt-1">
                <span className="text-[10px] font-bold text-[var(--text-tertiary)] uppercase tracking-wider">Est:</span>
                {[15, 25, 45, 60].map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setNewAgendaMins(m)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-smooth ${
                      newAgendaMins === m
                        ? 'bg-[var(--accent-muted)] text-[var(--accent)] border border-[var(--accent-border)]'
                        : 'bg-[var(--surface-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </form>

            {/* Agenda Items List */}
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {agendaItems.length === 0 ? (
                <div className="text-center py-8 px-3 rounded-2xl bg-[var(--surface-raised-soft)] border border-dashed border-[var(--border)]">
                  <p className="text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    No agenda items yet today
                  </p>
                  <p className="text-[11px] text-[var(--text-tertiary)] mb-3">
                    Type a task above or tap a quick starter below:
                  </p>
                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleQuickAddAgenda('Quant: 20 DI & Calculation Drills', 30)}
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[11px] text-left text-[var(--text-secondary)] hover:border-[var(--sage)] hover:text-[var(--text-primary)] transition-smooth"
                    >
                      + Quant: 20 DI & Calculation Drills (30m)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickAddAgenda('GS: Modern Indian History Revision', 45)}
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[11px] text-left text-[var(--text-secondary)] hover:border-[var(--sage)] hover:text-[var(--text-primary)] transition-smooth"
                    >
                      + GS: Modern Indian History Revision (45m)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickAddAgenda('Mock Test 2 Analysis & Formula Notes', 60)}
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[11px] text-left text-[var(--text-secondary)] hover:border-[var(--sage)] hover:text-[var(--text-primary)] transition-smooth"
                    >
                      + Mock Test 2 Analysis & Formula Notes (60m)
                    </button>
                  </div>
                </div>
              ) : (
                agendaItems.map(item => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-2.5 p-3 rounded-xl border transition-smooth ${
                      item.isCompleted
                        ? 'bg-[var(--surface-raised-soft)] border-[var(--border-subtle)] opacity-75'
                        : 'bg-[var(--surface)] border-[var(--border)] hover:border-[var(--sage)]'
                    }`}
                  >
                    {/* Checkbox button */}
                    <button
                      type="button"
                      onClick={() => handleToggleAgenda(item.id)}
                      className={`flex-shrink-0 w-5 h-5 rounded-lg border flex items-center justify-center transition-smooth ${
                        item.isCompleted
                          ? 'bg-[var(--success)] border-[var(--success)] text-white'
                          : 'border-[var(--border)] hover:border-[var(--sage)] bg-[var(--surface)]'
                      }`}
                      title={item.isCompleted ? 'Mark incomplete' : 'Mark completed'}
                    >
                      {item.isCompleted && (
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                          <path d="M2.5 6L5 8.5L9.5 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </button>

                    {/* Task Title & Details */}
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-xs font-semibold leading-snug truncate ${
                          item.isCompleted
                            ? 'line-through text-[var(--text-tertiary)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                        title={item.title}
                      >
                        {item.title}
                      </p>
                      <span className="text-[10px] font-bold text-[var(--text-tertiary)] font-mono">
                        {item.estimatedMinutes}m est
                      </span>
                    </div>

                    {/* Quick 1-click Focus action (sets active topic in 65% timer) */}
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {!item.isCompleted && (
                        <button
                          type="button"
                          onClick={() => handleSelectTopicToStudy(item.title, item.estimatedMinutes)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--accent-muted)] border border-[var(--accent-border)] text-[10px] font-bold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white transition-smooth active:scale-[0.95]"
                          title="Start timer for this task"
                        >
                          <IconBolt size={11} />
                          <span>Focus</span>
                        </button>
                      )}

                      {/* Delete task */}
                      <button
                        type="button"
                        onClick={() => handleRemoveAgenda(item.id)}
                        className="w-6 h-6 rounded-lg text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--danger-muted)] flex items-center justify-center transition-smooth"
                        title="Delete task"
                        aria-label="Delete task"
                      >
                        <IconClose size={13} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Clear Completed Action */}
            {completedAgendaCount > 0 && (
              <div className="pt-3 mt-3 border-t border-[var(--border-subtle)] text-right">
                <button
                  type="button"
                  onClick={handleClearCompletedAgenda}
                  className="text-[11px] font-semibold text-[var(--text-tertiary)] hover:text-[var(--danger)] transition-smooth"
                >
                  Clear {completedAgendaCount} completed
                </button>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* ======================================================== */}
      {/* SECTION 2: TOPICS & PROBLEM TYPES KNOWLEDGE BANK        */}
      {/* ======================================================== */}
      <section className="flex-1 flex flex-col">
        {/* Section Header & Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Syllabus Pattern Knowledge Bank & Focus Queue
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Specific problem patterns, speed drill tips, and one-tap agenda addition
            </p>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--text-tertiary)] active:scale-[0.97]"
          >
            <IconPlus size={14} />
            <span>Add Custom Problem Type</span>
          </button>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-[var(--border)]">
          {/* Exam Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 w-full sm:w-auto">
            {EXAM_CATEGORIES.map(cat => {
              const isSelected = selectedExam === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedExam(cat.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-smooth ${
                    isSelected
                      ? 'bg-[var(--accent)] text-white font-semibold'
                      : 'bg-[var(--surface)] text-[var(--text-secondary)] border border-[var(--border)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <ExamIcon
                    exam={cat.id}
                    size={14}
                    className={isSelected ? 'text-white' : 'text-[var(--sage)]'}
                  />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 self-end sm:self-auto">
            {[
              { id: 'all', label: 'All' },
              { id: 'critical', label: 'Urgent / Weak' },
              { id: 'to_practice', label: 'To Practice' },
              { id: 'mastered', label: 'Mastered' },
            ].map(f => (
              <button
                key={f.id}
                onClick={() => setStatusFilter(f.id as typeof statusFilter)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-smooth ${
                  statusFilter === f.id
                    ? 'bg-[var(--surface-raised)] text-[var(--text-primary)] border border-[var(--text-tertiary)]'
                    : 'text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]'
                }`}
              >
                {f.id === 'critical' && <IconCriticalDot size={12} className="text-[var(--danger)]" />}
                {f.id === 'mastered' && <IconCheck size={12} className="text-[var(--success)]" />}
                <span>{f.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Focus Topic Cards List */}
        {filteredTopics.length === 0 ? (
          <div className="text-center py-12 rounded-2xl bg-[var(--surface)] border border-[var(--border)]">
            <p className="text-sm text-[var(--text-secondary)]">No topics match this filter.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredTopics.map(topic => (
              <div
                key={topic.id}
                className={`rounded-2xl p-5 border transition-smooth ${
                  topic.priority === 'critical'
                    ? 'bg-[var(--surface)] border-[var(--accent)] shadow-md'
                    : topic.isCompleted
                    ? 'bg-[var(--surface-raised)] border-[var(--border-subtle)] opacity-75'
                    : 'bg-[var(--surface)] border-[var(--border)]'
                }`}
              >
                {/* Topic Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[var(--surface-raised)] text-[var(--text-tertiary)]">
                        {topic.subjectName}
                      </span>
                      {topic.priority === 'critical' && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-[var(--danger-muted)] text-[var(--danger)]">
                          <IconCriticalDot size={11} />
                          <span>Critical Weakness</span>
                        </span>
                      )}
                      {topic.isCompleted && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-[var(--success-muted)] text-[var(--success)]">
                          <IconCheck size={11} strokeWidth={2.5} />
                          <span>All Patterns Mastered</span>
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-[var(--text-primary)]">
                      {topic.topicName}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {topic.sourceReason}
                    </p>
                  </div>

                  {/* Actions for this topic */}
                  <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => handleQuickAddAgenda(topic.topicName, topic.estimatedMinutes || 35)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--sage-muted)] border border-[var(--sage-border)] text-xs font-bold text-[var(--sage)] hover:bg-[var(--sage)] hover:text-white transition-smooth active:scale-[0.96]"
                      title="Add this topic to Today's Agenda"
                    >
                      <IconPlus size={12} />
                      <span>Add to Agenda</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectTopicToStudy(topic.topicName, topic.estimatedMinutes || 35)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] active:scale-[0.96]"
                    >
                      <IconTimer size={13} />
                      <span>Set Active in Timer</span>
                    </button>
                  </div>
                </div>

                {/* Problem Types Sub-List: Partitioned into Must-See & Confusing */}
                <div className="space-y-4 pt-3 border-t border-[var(--border-subtle)]">
                  {/* 1. MUST-SEE QUESTION TYPES */}
                  {topic.problemTypes.filter(p => p.category === 'must_see' || !p.category).length > 0 && (
                    <div className="space-y-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--sage)] flex items-center gap-1.5">
                        <IconBolt size={13} />
                        <span>Must-See Question Types (Core Patterns)</span>
                      </span>

                      <div className="space-y-2">
                        {topic.problemTypes.filter(p => p.category === 'must_see' || !p.category).map(prob => {
                          const isStriked = prob.isStriked || prob.status === 'mastered';
                          return (
                            <div
                              key={prob.id}
                              className={`flex flex-col sm:flex-row sm:items-start justify-between gap-3 p-3.5 rounded-xl border transition-smooth ${
                                isStriked
                                  ? 'bg-[var(--surface-raised-soft)] border-[var(--border-subtle)] opacity-60'
                                  : 'bg-[var(--sage-soft)] border-[var(--sage-border)]'
                              }`}
                            >
                              <div className="flex items-start gap-2.5 flex-1 min-w-0">
                                <div className="relative flex-shrink-0 mt-0.5 w-[18px] h-[18px]">
                                  <input
                                    type="checkbox"
                                    checked={isStriked}
                                    onChange={() => handleToggleProblem(topic.id, prob.id)}
                                    aria-label={`Check off ${prob.title}`}
                                    title="Check off / strike progress"
                                    className="appearance-none w-[18px] h-[18px] rounded-md border border-[var(--sage-border)] bg-[var(--surface)] checked:bg-[var(--sage)] checked:border-[var(--sage)] transition-smooth cursor-pointer block"
                                  />
                                  {isStriked && (
                                    <IconCheck
                                      size={12}
                                      strokeWidth={2.8}
                                      className="pointer-events-none absolute inset-0 m-auto text-white"
                                    />
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h4
                                    onClick={() => handleToggleProblem(topic.id, prob.id)}
                                    className={`text-xs font-bold cursor-pointer select-none ${
                                      isStriked
                                        ? 'line-through text-[var(--text-tertiary)]'
                                        : 'text-[var(--text-primary)] hover:text-[var(--sage)]'
                                    }`}
                                  >
                                    {prob.title}
                                  </h4>
                                  <p className={`text-xs leading-relaxed mt-1 ${
                                    isStriked ? 'line-through text-[var(--text-tertiary)]' : 'text-[var(--text-secondary)]'
                                  }`}>
                                    {prob.pattern}
                                  </p>
                                  {prob.drillTip && !isStriked && (
                                    <p className="text-[11px] text-[var(--sage)] font-semibold mt-1.5 flex items-start gap-1.5">
                                      <IconLightbulb size={13} className="mt-0.5 text-[var(--sage)]" />
                                      <span>
                                        <strong>Tip:</strong> {prob.drillTip}
                                      </span>
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-2 self-start sm:self-center flex-shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleQuickAddAgenda(`${topic.topicName}: ${prob.title}`, 25)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-smooth active:scale-[0.95]"
                                  title="Add to Agenda"
                                >
                                  <IconPlus size={11} />
                                  <span>Agenda</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleProblem(topic.id, prob.id)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-transparent transition-smooth active:scale-[0.95] ${
                                    isStriked ? 'bg-[var(--success-muted)] text-[var(--success)]' : 'bg-[var(--surface-raised)] text-[var(--text-secondary)]'
                                  }`}
                                >
                                  {isStriked ? <IconCheckCircle size={13} /> : <IconStatusOpen size={13} />}
                                  <span>{isStriked ? 'Mastered' : 'To Practice'}</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 2. MOST CONFUSING QUESTION TYPES */}
                  {topic.problemTypes.filter(p => p.category === 'confusing').length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent)] flex items-center gap-1.5">
                        <IconAlertTriangle size={13} />
                        <span>Most Confusing Question Types (Pitfalls & Traps)</span>
                      </span>

                      <div className="space-y-2">
                        {topic.problemTypes.filter(p => p.category === 'confusing').map(prob => {
                          const isStriked = prob.isStriked || prob.status === 'mastered';
                          return (
                            <div
                              key={prob.id}
                              className={`flex flex-col sm:flex-row sm:items-start justify-between gap-3 p-3.5 rounded-xl border transition-smooth ${
                                isStriked
                                  ? 'bg-[var(--surface-raised-soft)] border-[var(--border-subtle)] opacity-60'
                                  : 'bg-[var(--accent-soft)] border-[var(--accent-border)]'
                              }`}
                            >
                              <div className="flex items-start gap-2.5 flex-1 min-w-0">
                                <div className="relative flex-shrink-0 mt-0.5 w-[18px] h-[18px]">
                                  <input
                                    type="checkbox"
                                    checked={isStriked}
                                    onChange={() => handleToggleProblem(topic.id, prob.id)}
                                    aria-label={`Check off ${prob.title}`}
                                    title="Check off / strike progress"
                                    className="appearance-none w-[18px] h-[18px] rounded-md border border-[var(--accent-border)] bg-[var(--surface)] checked:bg-[var(--accent)] checked:border-[var(--accent)] transition-smooth cursor-pointer block"
                                  />
                                  {isStriked && (
                                    <IconCheck
                                      size={12}
                                      strokeWidth={2.8}
                                      className="pointer-events-none absolute inset-0 m-auto text-white"
                                    />
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h4
                                    onClick={() => handleToggleProblem(topic.id, prob.id)}
                                    className={`text-xs font-bold cursor-pointer select-none ${
                                      isStriked
                                        ? 'line-through text-[var(--text-tertiary)]'
                                        : 'text-[var(--text-primary)] hover:text-[var(--accent)]'
                                    }`}
                                  >
                                    {prob.title}
                                  </h4>
                                  <p className={`text-xs leading-relaxed mt-1 ${
                                    isStriked ? 'line-through text-[var(--text-tertiary)]' : 'text-[var(--text-secondary)]'
                                  }`}>
                                    {prob.pattern}
                                  </p>
                                  {prob.drillTip && !isStriked && (
                                    <p className="text-[11px] text-[var(--accent)] font-semibold mt-1.5 flex items-start gap-1.5">
                                      <IconAlertTriangle size={13} className="mt-0.5 text-[var(--accent)]" />
                                      <span>
                                        <strong>Trap Warning:</strong> {prob.drillTip}
                                      </span>
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-2 self-start sm:self-center flex-shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleQuickAddAgenda(`${topic.topicName}: ${prob.title}`, 30)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-smooth active:scale-[0.95]"
                                  title="Add to Agenda"
                                >
                                  <IconPlus size={11} />
                                  <span>Agenda</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleProblem(topic.id, prob.id)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-transparent transition-smooth active:scale-[0.95] ${
                                    isStriked ? 'bg-[var(--success-muted)] text-[var(--success)]' : 'bg-[var(--surface-raised)] text-[var(--text-secondary)]'
                                  }`}
                                >
                                  {isStriked ? <IconCheckCircle size={13} /> : <IconStatusOpen size={13} />}
                                  <span>{isStriked ? 'Mastered' : 'To Practice'}</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ======================================================== */}
      {/* MODAL: ADD CUSTOM TOPIC & PROBLEM TYPE                   */}
      {/* ======================================================== */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 shadow-2xl">
            <h3 className="text-base font-bold text-[var(--text-primary)] mb-1">
              Add Topic & Problem Type
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mb-5">
              Add whatever you need to focus on today from coaching or books
            </p>

            <form onSubmit={handleCreateTopic} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Exam Category
                </label>
                <select
                  value={newExamCat}
                  onChange={e => setNewExamCat(e.target.value as ExamCategory)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-xs text-[var(--text-primary)] focus:outline-none"
                >
                  <option value="ssc_cgl">SSC CGL</option>
                  <option value="banking">Banking (IBPS/SBI)</option>
                  <option value="gate">GATE</option>
                  <option value="semester">Semester</option>
                  <option value="all">General</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Topic Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Time & Work (Efficiency Method)"
                  value={newTopicName}
                  onChange={e => setNewTopicName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-xs text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Subject / Subject Area
                </label>
                <input
                  type="text"
                  placeholder="e.g. Quantitative Aptitude"
                  value={newSubjectName}
                  onChange={e => setNewSubjectName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-xs text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Problem Type Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Alternate Days / Pipe Leakage"
                  value={newProblemTitle}
                  onChange={e => setNewProblemTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-xs text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Specific Pattern / What to practice
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. When A leaves 3 days before completion..."
                  value={newProblemPattern}
                  onChange={e => setNewProblemPattern(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-xs text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--border)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[var(--accent)] text-[var(--background)] font-semibold text-xs hover:bg-[var(--accent-hover)]"
                >
                  Save & Add
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
