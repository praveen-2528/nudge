'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { ExamCategory, FocusTopic } from '../types';
import {
  EXAM_CATEGORIES,
  EXAM_STAGES,
  filterTopicsByExamAndStage,
  getDailyStudyLog,
  getFocusTopics,
  toggleProblemStrike,
  addDailyAgendaItem,
  DailyPackSummary,
  NudgeUser,
  getUnmockedTestUrl,
} from '../lib/engine';
import HomeTimerPanel from './HomeTimerPanel';
import SyllabusTray from './SyllabusTray';
import {
  IconBolt,
  IconBookOpen,
  IconCheckCircle,
  IconClipboardCheck,
  IconExternal,
  IconMail,
  IconPlay,
  IconRefresh,
  IconArrowRight,
} from './Icons';

interface LaunchScreenProps {
  exam: ExamCategory;
  stage: string;
  onStart: () => void;
  onOpenStudyHub: (initialTopic?: string) => void;
  user?: NudgeUser | null;
  dailyPacks?: DailyPackSummary[];
  syncVersion?: number;
  onRefreshDaily?: () => Promise<void>;
  onSessionSaved?: (newTotalSeconds: number) => void;
  onTimerRunningChange?: (running: boolean) => void;
  stats: {
    streakDays: number;
    lastSessionDate: string | null;
    totalSessionsCompleted: number;
    totalQuestionsSolved: number;
  };
}

export default function LaunchScreen({
  exam,
  stage,
  onStart,
  onOpenStudyHub,
  user = null,
  dailyPacks = [],
  syncVersion = 0,
  onRefreshDaily,
  onSessionSaved,
  onTimerRunningChange,
  stats,
}: LaunchScreenProps) {
  const [topics, setTopics] = useState<FocusTopic[]>([]);
  const [isTrayOpen, setIsTrayOpen] = useState<boolean>(false);
  const [activeTimerTopic, setActiveTimerTopic] = useState<string>('Focused Study Session');
  const [isTopicManuallyPinned, setIsTopicManuallyPinned] = useState<boolean>(false);
  const [isTimerRunningLocal, setIsTimerRunningLocal] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSyncingMail, setIsSyncingMail] = useState<boolean>(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  useEffect(() => {
    const list = getFocusTopics();
    setTopics(list);
    getDailyStudyLog();
  }, [syncVersion]);

  const activeDailyPack = useMemo(
    () =>
      dailyPacks.find(p => p.examCategory === exam) ||
      dailyPacks.find(p => exam === 'all' || p.examCategory === 'all') ||
      dailyPacks[0] ||
      null,
    [dailyPacks, exam]
  );

  const filteredTopics = useMemo(
    () => filterTopicsByExamAndStage(topics, exam, stage),
    [topics, exam, stage]
  );

  const allProblemsInScope = useMemo(
    () => filteredTopics.flatMap(t => t.problemTypes),
    [filteredTopics]
  );

  const totalProblemsCount = allProblemsInScope.length;
  const strikedProblemsCount = allProblemsInScope.filter(
    p => p.isStriked || p.status === 'mastered'
  ).length;
  const progressPercent =
    totalProblemsCount > 0 ? Math.round((strikedProblemsCount / totalProblemsCount) * 100) : 0;

  // Reset manual topic pin whenever global exam/stage changes so Timer auto-loads new target cleanly
  useEffect(() => {
    setIsTopicManuallyPinned(false);
  }, [exam, stage]);

  // Auto-load Timer suggested topic when universal Exam or Stage changes (unless running or manually pinned)
  useEffect(() => {
    if (isTimerRunningLocal || isTopicManuallyPinned) return;
    if (activeDailyPack?.mainTopic && (exam === 'all' || activeDailyPack.examCategory === exam)) {
      setActiveTimerTopic(activeDailyPack.mainTopic);
      return;
    }
    if (filteredTopics.length > 0) {
      setActiveTimerTopic(`${filteredTopics[0].subjectName}: ${filteredTopics[0].topicName}`);
    } else {
      setActiveTimerTopic('Focused Study Session');
    }
  }, [exam, stage, activeDailyPack, filteredTopics, isTimerRunningLocal, isTopicManuallyPinned]);

  const selectedExam = EXAM_CATEGORIES.find(e => e.id === exam);
  const stageOptions = EXAM_STAGES[exam] || EXAM_STAGES.all;
  const selectedStage = stageOptions.find(s => s.id === stage) || stageOptions[0];

  const handleToggleStrike = (topicId: string, problemId: string) => {
    const updated = toggleProblemStrike(topicId, problemId);
    setTopics(updated);
  };

  const handleAddToAgenda = (title: string, minutes: number) => {
    addDailyAgendaItem(title, minutes);
    showToast(`Added "${title.slice(0, 30)}${title.length > 30 ? '...' : ''}" to Today's Agenda`);
  };

  const handleSelectTimerTopic = (topicLabel: string) => {
    setIsTopicManuallyPinned(true);
    setActiveTimerTopic(topicLabel);
    setIsTrayOpen(false);
    showToast(`Timer topic set: ${topicLabel.slice(0, 36)}`);
  };

  const handleManualTimerTopicChange = (topicLabel: string) => {
    setIsTopicManuallyPinned(true);
    setActiveTimerTopic(topicLabel);
  };

  const handleSyncDailyMail = async () => {
    if (isSyncingMail) return;
    setIsSyncingMail(true);
    try {
      const res = await fetch('/api/nudge/daily-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (onRefreshDaily) await onRefreshDaily();
      if (data.skipped) {
        showToast('IMAP not configured in .env yet (using synced & local briefs)');
      } else if (data.imported > 0) {
        showToast(`Loaded ${data.imported} daily brief${data.imported > 1 ? 's' : ''} from mailbox`);
      } else {
        showToast('Daily mailbox is already up to date');
      }
    } catch {
      showToast('Could not reach daily sync endpoint');
    } finally {
      setIsSyncingMail(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-center px-4 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-6xl mx-auto w-full">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-2xl bg-[var(--surface-raised)] border border-[var(--sage)] shadow-xl text-xs font-bold text-[var(--sage)] flex items-center gap-2 animate-[fadeUp_0.25s_ease-out]">
          <IconCheckCircle size={15} className="text-[var(--sage)]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ============================================================ */}
      {/* CLEAN 50:50 SPLIT: LEFT TIMER | RIGHT COLD START + UNMOCKED   */}
      {/* ============================================================ */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-7 items-stretch">
        {/* LEFT HALF: LIVE STUDY TIMER PANEL */}
        <HomeTimerPanel
          user={user}
          streakDays={stats.streakDays}
          activeTopicTag={activeTimerTopic}
          onActiveTopicChange={handleManualTimerTopicChange}
          onOpenFullStudyHub={(topic) => onOpenStudyHub(topic)}
          onSessionSaved={onSessionSaved}
          onTimerRunningChange={(running) => {
            setIsTimerRunningLocal(running);
            onTimerRunningChange?.(running);
          }}
          syncVersion={syncVersion}
        />

        {/* RIGHT HALF: DAILY BRIEF, DAILY 5-TRAP COLD START, UNMOCKED PRO, TRAY */}
        <div className="md:col-span-6 flex flex-col justify-between rounded-3xl bg-[var(--surface-glass)] backdrop-blur-[4px] border border-[var(--border)] p-5 lg:p-7 shadow-sm">
          <div>
            {/* Today's Daily Brief Strip (Auto-Filtered to Top Exam) */}
            <div className="px-3.5 py-2.5 rounded-2xl bg-[var(--sage-soft)] border border-[var(--sage-border)] mb-5 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-xl bg-[var(--surface)] text-[var(--sage)] border border-[var(--sage-border)] flex items-center justify-center flex-shrink-0">
                  <IconMail size={14} />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--sage)]">
                      {activeDailyPack ? `Today's Brief · ${activeDailyPack.examName}` : 'Daily Brief'}
                    </span>
                    {activeDailyPack && (
                      <span className="text-[10px] font-mono px-1.5 rounded bg-[var(--surface)] text-[var(--text-secondary)] border border-[var(--border)]">
                        {activeDailyPack.warmupQuestions?.length || 0} Qs
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    {activeDailyPack?.mainTopic || 'Auto-syncs daily study brief & warm-ups via IMAP'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSyncDailyMail}
                disabled={isSyncingMail}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[11px] font-bold text-[var(--text-secondary)] hover:text-[var(--sage)] hover:border-[var(--sage)] transition-smooth cursor-pointer disabled:opacity-60 flex-shrink-0"
              >
                <IconRefresh size={12} className={isSyncingMail ? 'animate-spin' : ''} />
                <span>{isSyncingMail ? 'Syncing' : 'Sync'}</span>
              </button>
            </div>

            {/* DAILY 5-QUESTION COLD START CARD ("Looks Easy, Tricky to Solve") */}
            <div className="p-5 sm:p-6 rounded-2xl bg-[var(--surface-raised)] border border-[var(--border)] mb-5">
              <div className="flex items-center justify-between gap-2 mb-2.5 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-[var(--accent-muted)] text-[var(--accent)] border border-[var(--accent-border)] flex items-center justify-center">
                    <IconBolt size={16} />
                  </span>
                  <h2 className="text-lg font-extrabold tracking-tight text-[var(--text-primary)]">
                    Cold Start
                  </h2>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[var(--accent-muted)] text-[var(--accent)]">
                  5 Daily Traps · {selectedExam?.label}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed mb-5">
                Everyday brings <strong className="text-[var(--text-primary)]">5 exam-hall questions</strong> that look deceptively simple at first glance but test the classic calculation &amp; logic traps played in{' '}
                <strong className="text-[var(--text-primary)]">{selectedExam?.label}</strong>
                {selectedStage && selectedStage.id !== 'all' ? ` (${selectedStage.label})` : ''}.
              </p>

              {/* Single Clean Primary Cold Start CTA Button */}
              <button
                type="button"
                onClick={onStart}
                className="w-full py-4 px-4 rounded-xl bg-[var(--accent)] text-white font-bold text-sm tracking-tight hover:bg-[var(--accent-hover)] transition-smooth active:scale-[0.98] shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <IconPlay size={15} />
                <span>Start Today&apos;s 5 Questions</span>
              </button>
            </div>
          </div>

          {/* Bottom Actions: Open UnMocked Pro + Open Full Subject Tray */}
          <div className="space-y-2.5 pt-3 border-t border-[var(--border-subtle)]">
            <a
              href={getUnmockedTestUrl(exam, undefined, undefined, stage)}
              className="w-full py-3.5 px-4 rounded-2xl bg-[var(--sage)] text-white text-xs sm:text-sm font-bold transition-smooth hover:opacity-95 shadow-sm flex items-center justify-between group active:scale-[0.98]"
            >
              <span className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-xl bg-white/15 flex items-center justify-center">
                  <IconClipboardCheck size={15} />
                </span>
                <span>
                  Open UnMocked Pro
                  <span className="ml-1.5 text-xs font-normal text-white/80 hidden sm:inline">
                    · {selectedExam?.label} ({selectedStage?.label})
                  </span>
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold">
                <span>Launch</span>
                <IconExternal size={14} className="group-hover:translate-x-0.5 transition-transform" />
              </span>
            </a>

            <button
              type="button"
              onClick={() => setIsTrayOpen(true)}
              className="w-full py-2.5 px-4 rounded-2xl bg-[var(--surface-raised)] border border-[var(--border)] hover:border-[var(--sage)] text-xs font-bold text-[var(--text-primary)] transition-smooth flex items-center justify-between cursor-pointer group"
            >
              <span className="flex items-center gap-2">
                <IconBookOpen size={15} className="text-[var(--sage)]" />
                <span>{selectedExam?.label} Topics &amp; Sub-Types Tray</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[var(--sage-soft)] text-[var(--sage)] tabular-nums">
                  {strikedProblemsCount}/{totalProblemsCount} ({progressPercent}%)
                </span>
                <IconArrowRight size={13} className="text-[var(--sage)] group-hover:translate-x-0.5 transition-transform" />
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* SIDE-WISE COLLAPSIBLE SUBJECT & TOPIC SYLLABUS TRAY */}
      <SyllabusTray
        isOpen={isTrayOpen}
        onToggleOpen={() => setIsTrayOpen(prev => !prev)}
        onClose={() => setIsTrayOpen(false)}
        exam={exam}
        stage={stage}
        topics={topics}
        onToggleStrike={handleToggleStrike}
        onAddToAgenda={handleAddToAgenda}
        onSelectTimerTopic={handleSelectTimerTopic}
      />
    </div>
  );
}
