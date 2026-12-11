'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { ExamCategory, FocusTopic } from '../types';
import {
  EXAM_CATEGORIES,
  EXAM_STAGES,
  filterTopicsByExamAndStage,
  getDailyStudyLog,
  getFocusTopics,
  getTodayKey,
  toggleProblemStrike,
  addStudyNote,
  DailyPackSummary,
  NudgeUser,
  getUnmockedTestUrl,
  getColdStartSubjectCounts,
} from '../lib/engine';
import HomeTimerPanel from './HomeTimerPanel';
import SyllabusTray from './SyllabusTray';
import CurrentAffairsModal from './CurrentAffairsModal';
import DailyVocabModal from './DailyVocabModal';
import {
  IconBolt,
  IconBookOpen,
  IconCheckCircle,
  IconClipboardCheck,
  IconExternal,
  IconMail,
  IconPlay,
  IconRefresh,
  IconSparkles,
  IconArrowRight,
} from './Icons';

interface LaunchScreenProps {
  exam: ExamCategory;
  stage: string;
  onStart: (coldStartSubject?: string) => void;
  onOpenNotes: (initialTopic?: string) => void;
  notesCount?: number;
  onNotesChanged?: () => void;
  pinnedTimerTopic?: string;
  user?: NudgeUser | null;
  dailyPacks?: DailyPackSummary[];
  availablePackDates?: string[];
  selectedDailyDate?: string;
  onSelectDailyDate?: (date: string) => Promise<void> | void;
  syncVersion?: number;
  onRefreshDaily?: (targetDate?: string) => Promise<void>;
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
  onOpenNotes,
  notesCount = 0,
  onNotesChanged,
  pinnedTimerTopic,
  user = null,
  dailyPacks = [],
  availablePackDates = [],
  selectedDailyDate = '',
  onSelectDailyDate,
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
  const [selectedColdStartSubject, setSelectedColdStartSubject] = useState<string>('all');
  const [isCaModalOpen, setIsCaModalOpen] = useState<boolean>(false);
  const [isVocabModalOpen, setIsVocabModalOpen] = useState<boolean>(false);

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

  const activeCaPack = useMemo(() => {
    if (activeDailyPack?.currentAffairs && activeDailyPack.currentAffairs.length > 0) {
      return activeDailyPack;
    }
    return (
      dailyPacks.find(
        p =>
          (p.examCategory === exam || p.examCategory === 'all' || exam === 'all') &&
          (p.currentAffairs?.length || 0) > 0
      ) || null
    );
  }, [activeDailyPack, dailyPacks, exam]);

  const countPackVocab = (p?: DailyPackSummary | null) =>
    (p?.vocab?.idioms?.length || 0) +
    (p?.vocab?.oneWordSubstitutions?.length || 0) +
    (p?.vocab?.wordClusters?.length || 0);

  const activeVocabPack = useMemo(() => {
    if (countPackVocab(activeDailyPack) > 0) return activeDailyPack;
    return (
      dailyPacks.find(
        p =>
          (p.examCategory === exam || p.examCategory === 'all' || exam === 'all') &&
          countPackVocab(p) > 0
      ) ||
      activeDailyPack ||
      null
    );
  }, [activeDailyPack, dailyPacks, exam]);

  const activeVocabCount = countPackVocab(activeVocabPack);

  const coldStartSubjects = useMemo(
    () => getColdStartSubjectCounts(dailyPacks, exam),
    [dailyPacks, exam]
  );

  const totalColdStartQuestions = useMemo(
    () => coldStartSubjects.reduce((acc, s) => acc + s.count, 0),
    [coldStartSubjects]
  );

  useEffect(() => {
    if (
      selectedColdStartSubject !== 'all' &&
      selectedColdStartSubject !== 'all_daily' &&
      !coldStartSubjects.some(s => s.subject === selectedColdStartSubject)
    ) {
      setSelectedColdStartSubject('all');
    }
  }, [coldStartSubjects, selectedColdStartSubject]);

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

  useEffect(() => {
    if (pinnedTimerTopic) {
      setIsTopicManuallyPinned(true);
      setActiveTimerTopic(pinnedTimerTopic);
    }
  }, [pinnedTimerTopic]);

  const handleToggleStrike = (topicId: string, problemId: string) => {
    const updated = toggleProblemStrike(topicId, problemId);
    setTopics(updated);
  };

  const handleAddToAgenda = (title: string, _minutes: number) => {
    addStudyNote(title, 'checkbox', selectedExam?.label);
    onNotesChanged?.();
    showToast(`Added "${title.slice(0, 30)}${title.length > 30 ? '...' : ''}" to Notes`);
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
      if (!res.ok) {
        showToast(data.detail || data.error || 'Google Sheet sync failed');
        return;
      }
      const newestSynced =
        Array.isArray(data.dates) &&
        data.dates[0] &&
        (!selectedDailyDate || data.dates[0] > selectedDailyDate)
          ? data.dates[0]
          : selectedDailyDate || undefined;
      if (onRefreshDaily) await onRefreshDaily(newestSynced);
      if (data.skipped) {
        showToast('Google Sheet URL not configured yet (set in /admin -> Daily Sheet)');
      } else if (data.skippedInvalid > 0 && data.imported === 0) {
        showToast(data.rowErrors?.[0] || `Sheet parse error (${data.skippedInvalid} invalid row(s))`);
      } else if (data.imported > 0) {
        const warnNote =
          data.skippedInvalid > 0 ? ` (${data.skippedInvalid} invalid row skipped)` : '';
        showToast(
          `Synced ${data.imported} daily brief${data.imported > 1 ? 's' : ''}${warnNote}`
        );
      } else {
        showToast('Google Sheet is already up to date');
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
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-2xl bg-[var(--surface-raised)] border border-[var(--sage)] shadow-xl text-xs font-bold text-[var(--sage)] flex items-center gap-2 animate-[fadeUp_0.25s_ease-out]">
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
          onOpenNotes={() => onOpenNotes(activeTimerTopic)}
          notesCount={notesCount}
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
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--sage)]">
                      {activeDailyPack
                        ? `${activeDailyPack.packDate === getTodayKey() ? "Today's Brief" : `Daily Brief`} · ${activeDailyPack.examName}`
                        : 'Daily Brief'}
                    </span>
                    {availablePackDates.length > 0 && (
                      <select
                        aria-label="Select Daily Brief and CA Date"
                        value={activeDailyPack?.packDate || selectedDailyDate || availablePackDates[0] || ''}
                        onChange={(e) => onSelectDailyDate?.(e.target.value)}
                        className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-lg bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] focus:outline-none focus:border-[var(--sage)] cursor-pointer"
                      >
                        {availablePackDates.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    )}
                    {activeDailyPack && (
                      <span className="text-[10px] font-mono px-1.5 rounded bg-[var(--surface)] text-[var(--text-secondary)] border border-[var(--border)]">
                        {activeDailyPack.warmupQuestions?.length || 0} Qs
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    {activeDailyPack?.mainTopic || 'Auto-syncs daily study brief & Current Affairs from Google Sheet'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-shrink-0 flex-wrap justify-end">
                {(activeCaPack || availablePackDates.length > 0) && (
                  <button
                    type="button"
                    onClick={() => setIsCaModalOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--sage)] text-white text-[11px] font-bold hover:opacity-95 transition-smooth cursor-pointer shadow-sm"
                  >
                    <IconBookOpen size={12} />
                    <span>CA ({activeCaPack?.currentAffairs?.length || 0})</span>
                  </button>
                )}
                {(activeVocabPack || availablePackDates.length > 0) && (
                  <button
                    type="button"
                    onClick={() => setIsVocabModalOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--sage-border)] text-[var(--sage)] text-[11px] font-bold hover:border-[var(--sage)] transition-smooth cursor-pointer shadow-sm"
                  >
                    <IconSparkles size={12} />
                    <span>Vocab ({activeVocabCount})</span>
                  </button>
                )}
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
                  {totalColdStartQuestions > 5 ? `${totalColdStartQuestions} Daily Traps` : '5 Daily Traps'} · {selectedExam?.label}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed mb-4">
                Everyday brings <strong className="text-[var(--text-primary)]">5 exam-hall traps per subject</strong> that look deceptively simple at first glance but test classic{' '}
                <strong className="text-[var(--text-primary)]">{selectedExam?.label}</strong>
                {selectedStage && selectedStage.id !== 'all' ? ` (${selectedStage.label})` : ''} pitfalls.
              </p>

              {coldStartSubjects.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-4">
                  <button
                    type="button"
                    onClick={() => setSelectedColdStartSubject('all')}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-smooth cursor-pointer ${
                      selectedColdStartSubject === 'all'
                        ? 'bg-[var(--accent)] text-white border-[var(--accent)] shadow-sm'
                        : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--accent)]'
                    }`}
                  >
                    Mixed (5)
                  </button>
                  {totalColdStartQuestions > 5 && (
                    <button
                      type="button"
                      onClick={() => setSelectedColdStartSubject('all_daily')}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-smooth cursor-pointer ${
                        selectedColdStartSubject === 'all_daily'
                          ? 'bg-[var(--accent)] text-white border-[var(--accent)] shadow-sm'
                          : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--accent)]'
                      }`}
                    >
                      All ({totalColdStartQuestions})
                    </button>
                  )}
                  {coldStartSubjects.map(({ subject, count }) => (
                    <button
                      key={subject}
                      type="button"
                      onClick={() => setSelectedColdStartSubject(subject)}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-smooth cursor-pointer ${
                        selectedColdStartSubject === subject
                          ? 'bg-[var(--accent)] text-white border-[var(--accent)] shadow-sm'
                          : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--accent)]'
                      }`}
                    >
                      {subject} ({count})
                    </button>
                  ))}
                </div>
              )}

              {/* Primary Cold Start CTA Button */}
              <button
                type="button"
                onClick={() => onStart(selectedColdStartSubject)}
                className="w-full py-4 px-4 rounded-xl bg-[var(--accent)] text-white font-bold text-sm tracking-tight hover:bg-[var(--accent-hover)] transition-smooth active:scale-[0.98] shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <IconPlay size={15} />
                <span>
                  {selectedColdStartSubject === 'all_daily'
                    ? `Start All ${totalColdStartQuestions} Daily Questions`
                    : selectedColdStartSubject === 'all'
                    ? "Start Today's 5 Mixed Questions"
                    : `Start 5 ${selectedColdStartSubject} Questions`}
                </span>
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

      {/* CURRENT AFFAIRS PARAGRAPH DIGEST MODAL */}
      <CurrentAffairsModal
        isOpen={isCaModalOpen}
        onClose={() => setIsCaModalOpen(false)}
        pack={activeCaPack || activeDailyPack}
        availableDates={availablePackDates}
        selectedDate={activeCaPack?.packDate || activeDailyPack?.packDate || selectedDailyDate || ''}
        onSelectDate={(d) => onSelectDailyDate?.(d)}
        onSyncSheet={handleSyncDailyMail}
        isSyncing={isSyncingMail}
        focusTopics={topics}
        onToggleRead={handleToggleStrike}
        onAddToAgenda={handleAddToAgenda}
        onPinTimer={handleSelectTimerTopic}
        exam={exam}
        stage={stage}
      />

      {/* DAILY VOCABULARY MODAL */}
      <DailyVocabModal
        isOpen={isVocabModalOpen}
        onClose={() => setIsVocabModalOpen(false)}
        pack={activeVocabPack || activeDailyPack}
        availableDates={availablePackDates}
        selectedDate={activeVocabPack?.packDate || activeDailyPack?.packDate || selectedDailyDate || ''}
        onSelectDate={(d) => onSelectDailyDate?.(d)}
        onSyncSheet={handleSyncDailyMail}
        isSyncing={isSyncingMail}
        onAddToAgenda={handleAddToAgenda}
        onPinTimer={handleSelectTimerTopic}
      />
    </div>
  );
}
