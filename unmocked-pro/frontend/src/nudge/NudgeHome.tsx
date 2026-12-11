import React, { useState, useCallback, useEffect, useRef } from 'react';
import useAuthStore from '../store/useAuthStore';
import { ExamCategory, EnergyLevel, RecallRating, Question } from './types';
import {
  selectWarmupSet,
  diagnoseWeakTopic,
  updateMasteryFromSession,
  getStats,
  getDailyStudyLog,
  getStudyNotes,
  DailyPackSummary,
  NudgeUser,
  NudgeBootstrapPayload,
  hydrateWorkspaceFromServer,
  setCloudSyncEnabled,
  syncUnmockedUserMirror,
  syncWarmupCompleteToServer,
  getSavedExamPreference,
  saveExamPreference,
  saveExamPreferenceLocal,
  clearNudgeLocalWorkspaceCache,
} from './lib/engine';
import LaunchScreen from './components/LaunchScreen';
import QuestionCard from './components/QuestionCard';
import ResultScreen from './components/ResultScreen';
import NotesModal from './components/NotesModal';
import Interactive3DBackground from './components/Interactive3DBackground';
import LeafCurtainTransition from './components/LeafCurtainTransition';
import LoginScreen from './components/LoginScreen';
import HeaderExamSelector from './components/HeaderExamSelector';
import { NudgeLogoMark } from './components/NudgeLogo';
import { IconUser, IconLogOut } from './components/Icons';

type AppScreen = 'launch' | 'warmup' | 'result';
type AppTheme = 'offwhite' | 'deepsage';

interface SessionResult {
  questionId: string;
  topicId: string;
  prompt: string;
  rating: RecallRating;
  timeSpentSec: number;
}

export default function NudgeHome() {
  const [screen, setScreen] = useState<AppScreen>('launch');
  const [theme, setTheme] = useState<AppTheme>('offwhite');
  const [exam, setExam] = useState<ExamCategory>('all');
  const [stage, setStage] = useState<string>('all');
  const [energy, setEnergy] = useState<EnergyLevel>('neutral');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [results, setResults] = useState<SessionResult[]>([]);
  const [sessionStartTime, setSessionStartTime] = useState(0);
  const [questionStartTime, setQuestionStartTime] = useState(0);
  const [notesTopicHint, setNotesTopicHint] = useState<string>('');
  const [isNotesOpen, setIsNotesOpen] = useState<boolean>(false);
  const [notesCount, setNotesCount] = useState<number>(0);
  const [pinnedTimerTopic, setPinnedTimerTopic] = useState<string>('');
  const [accumulatedTodaySeconds, setAccumulatedTodaySeconds] = useState<number>(0);
  const [isSessionActive, setIsSessionActive] = useState<boolean>(false);
  const [isHomeTimerRunning, setIsHomeTimerRunning] = useState<boolean>(false);
  const [isAuthChecked, setIsAuthChecked] = useState<boolean>(false);
  const [user, setUser] = useState<NudgeUser | null>(null);
  const [dailyPacks, setDailyPacks] = useState<DailyPackSummary[]>([]);
  const [availablePackDates, setAvailablePackDates] = useState<string[]>([]);
  const [selectedDailyDate, setSelectedDailyDate] = useState<string>('');
  const [syncVersion, setSyncVersion] = useState<number>(0);
  const [recommendation, setRecommendation] = useState<{
    topicId?: string;
    topicName: string;
    subjectName: string;
    reason: string;
  } | null>(null);

  const [stats, setStats] = useState({
    streakDays: 0,
    lastSessionDate: null as string | null,
    totalSessionsCompleted: 0,
    totalQuestionsSolved: 0,
  });

  const manualExamOverrideRef = useRef<boolean>(false);
  const hasLoadedThemeRef = useRef<boolean>(false);
  const selectedDailyDateRef = useRef<string>('');
  const userPinnedDateRef = useRef<boolean>(false);

  const bootstrapWorkspace = useCallback(async (targetDate?: string) => {
    try {
      const requestedDate =
        typeof targetDate === 'string' && targetDate.trim()
          ? targetDate.trim()
          : userPinnedDateRef.current
          ? selectedDailyDateRef.current
          : '';
      const qs = requestedDate ? `?date=${encodeURIComponent(requestedDate)}` : '';
      const res = await fetch(`/api/nudge/bootstrap${qs}`, { cache: 'no-store' });
      if (!res.ok) return;
      const payload: NudgeBootstrapPayload = await res.json();
      hydrateWorkspaceFromServer(payload);
      const nextUser = payload.user || null;
      setUser(nextUser);
      useAuthStore.getState().setUser(nextUser);
      setDailyPacks(payload.dailyPacks || []);
      setAvailablePackDates(payload.availablePackDates || []);
      const resolvedDate =
        (typeof targetDate === 'string' && targetDate.trim()) ||
        payload.dailyPacks?.[0]?.packDate ||
        payload.availablePackDates?.[0] ||
        '';
      selectedDailyDateRef.current = resolvedDate;
      setSelectedDailyDate(resolvedDate);

      if (!manualExamOverrideRef.current) {
        if (payload.user && payload.stats?.preferredExam) {
          const srvExam = payload.stats.preferredExam;
          const srvStage = payload.stats.preferredStage || 'all';
          setExam(srvExam);
          setStage(srvStage);
          saveExamPreferenceLocal(srvExam, srvStage, payload.user.id);
        } else {
          const localPref = getSavedExamPreference(payload.user?.id);
          setExam(localPref.exam);
          setStage(localPref.stage);
        }
      }
      if (payload.stats?.preferredEnergy) {
        setEnergy(payload.stats.preferredEnergy);
      }

      const log = getDailyStudyLog();
      setAccumulatedTodaySeconds(log.totalSeconds);
      setStats(getStats());
      setNotesCount(getStudyNotes().length);
      setSyncVersion(v => v + 1);
    } catch {
      const localPref = getSavedExamPreference();
      setExam(localPref.exam);
      setStage(localPref.stage);
    } finally {
      setIsAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    const localPref = getSavedExamPreference();
    setExam(localPref.exam);
    setStage(localPref.stage);
    bootstrapWorkspace();
  }, [bootstrapWorkspace]);

  const handleExamChange = useCallback(
    (nextExam: ExamCategory) => {
      manualExamOverrideRef.current = true;
      setExam(nextExam);
      setStage('all');
      saveExamPreference(nextExam, 'all', user?.id);
    },
    [user?.id]
  );

  const handleStageChange = useCallback(
    (nextStage: string) => {
      manualExamOverrideRef.current = true;
      setStage(nextStage);
      saveExamPreference(exam, nextStage, user?.id);
    },
    [exam, user?.id]
  );

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('nudge_theme');
      if (savedTheme === 'deepsage' || savedTheme === 'offwhite') {
        setTheme(savedTheme);
        document.documentElement.setAttribute('data-theme', savedTheme);
      } else {
        document.documentElement.setAttribute('data-theme', 'offwhite');
      }
    } catch {
      // Ignore storage errors
    } finally {
      hasLoadedThemeRef.current = true;
    }
  }, []);

  useEffect(() => {
    if (!hasLoadedThemeRef.current) return;
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('nudge_theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    const log = getDailyStudyLog();
    setAccumulatedTodaySeconds(log.totalSeconds);
    setStats(getStats());
  }, [screen]);

  const [isTransitionActive, setIsTransitionActive] = useState(false);
  const pendingActionRef = useRef<(() => void) | null>(null);

  const triggerTransition = useCallback((action: () => void) => {
    if (isTransitionActive) return;
    pendingActionRef.current = action;
    setIsTransitionActive(true);
  }, [isTransitionActive]);

  const handleTransitionMidpoint = useCallback(() => {
    if (pendingActionRef.current) {
      pendingActionRef.current();
      pendingActionRef.current = null;
    }
  }, []);

  const handleTransitionComplete = useCallback(() => {
    setIsTransitionActive(false);
  }, []);

  const startSession = useCallback((coldStartSubject = 'all') => {
    const set = selectWarmupSet(exam, stage, coldStartSubject);
    setQuestions(set);
    setCurrentIndex(0);
    setResults([]);
    setSessionStartTime(Date.now());
    setQuestionStartTime(Date.now());
    setIsSessionActive(set.length > 0);
    setScreen('warmup');
  }, [exam, stage]);

  const handleRate = useCallback((rating: RecallRating) => {
    const q = questions[currentIndex];
    const timeSpent = (Date.now() - questionStartTime) / 1000;

    const newResult: SessionResult = {
      questionId: q.id,
      topicId: q.topicId,
      prompt: q.prompt,
      rating,
      timeSpentSec: Math.round(timeSpent),
    };

    const updatedResults = [...results, newResult];
    setResults(updatedResults);

    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setQuestionStartTime(Date.now());
    } else {
      setIsSessionActive(false);
      updateMasteryFromSession(updatedResults);
      syncWarmupCompleteToServer(updatedResults, exam, energy)
        .then((res) => {
          if (typeof res?.xp === 'number') {
            setUser(prev => (prev ? { ...prev, xp: res.xp } : prev));
          }
        })
        .catch(() => {});
      setStats(getStats());
      const diag = diagnoseWeakTopic(updatedResults, exam);
      setRecommendation(diag);
      triggerTransition(() => {
        setScreen('result');
      });
    }
  }, [questions, currentIndex, questionStartTime, results, exam, energy, triggerTransition]);

  const openNotes = useCallback((prefillTopic?: string) => {
    if (prefillTopic) {
      setNotesTopicHint(prefillTopic);
    }
    setIsNotesOpen(true);
  }, []);

  const goHome = useCallback(() => {
    setScreen('launch');
    setQuestions([]);
    setResults([]);
    setCurrentIndex(0);
    setIsSessionActive(false);
  }, []);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'offwhite' ? 'deepsage' : 'offwhite'));
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/nudge/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors cleanly
    }
    setCloudSyncEnabled(false);
    syncUnmockedUserMirror(null);
    useAuthStore.getState().setUser(null);
    clearNudgeLocalWorkspaceCache();
    manualExamOverrideRef.current = false;
    setIsHomeTimerRunning(false);
    setScreen('launch');
    setUser(null);
  };

  return (
    <main className="nudge-app min-h-dvh flex flex-col relative transition-colors duration-300">
      <Interactive3DBackground
        accumulatedSeconds={accumulatedTodaySeconds}
        isTimerRunning={isSessionActive || isHomeTimerRunning || screen === 'warmup'}
        theme={theme}
      />

      <header className="fixed top-4 right-4 z-40 flex items-center gap-2 flex-wrap justify-end">
        {user && (
          <>
            <HeaderExamSelector
              exam={exam}
              stage={stage}
              onExamChange={handleExamChange}
              onStageChange={handleStageChange}
              summaryText="Auto-updates Timer, Cold Start & Syllabus Tray"
            />
            <div className="flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)] shadow-md backdrop-blur-sm">
              <span className="w-5 h-5 rounded-full bg-[var(--sage-soft)] text-[var(--sage)] flex items-center justify-center">
                <IconUser size={12} />
              </span>
              <span className="text-xs font-semibold text-[var(--text-primary)] max-w-[110px] truncate">
                {user.name}
              </span>
              {typeof user.xp === 'number' && user.xp > 0 && (
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-[var(--sage-muted)] text-[var(--sage)]">
                  {user.xp} XP
                </span>
              )}
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="p-1.5 rounded-full text-[var(--text-tertiary)] hover:text-[var(--accent)] hover:bg-[var(--accent-muted)] transition-smooth cursor-pointer"
              >
                <IconLogOut size={13} />
              </button>
            </div>
          </>
        )}

        <button
          onClick={toggleTheme}
          title="Toggle theme"
          aria-label={theme === 'offwhite' ? 'Switch to Deep Sage' : 'Switch to Off-White'}
          className="relative flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-full bg-[var(--surface)] border border-[var(--border)] shadow-md backdrop-blur-sm transition-smooth hover:border-[var(--sage)] hover:shadow-[0_0_12px_rgba(78,115,85,0.18)] active:scale-[0.96]"
        >
          <span
            className="relative flex items-center justify-center w-6 h-6 rounded-full transition-all duration-300 ease-out"
            style={{
              background: theme === 'offwhite'
                ? 'linear-gradient(135deg, #f7f5ed 0%, #e8e2d2 100%)'
                : 'linear-gradient(135deg, #1a221d 0%, #2a3d31 100%)',
              boxShadow: theme === 'offwhite'
                ? '0 1px 4px rgba(78,115,85,0.18), inset 0 1px 0 rgba(255,255,255,0.8)'
                : '0 1px 4px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.08)',
            }}
          >
            <svg
              width="13" height="13" viewBox="0 0 24 24" fill="none"
              className="absolute transition-all duration-300"
              style={{ opacity: theme === 'offwhite' ? 1 : 0, transform: theme === 'offwhite' ? 'scale(1) rotate(0deg)' : 'scale(0.4) rotate(90deg)' }}
            >
              <circle cx="12" cy="12" r="4" fill="#c28830" />
              <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" stroke="#c28830" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <svg
              width="12" height="12" viewBox="0 0 24 24" fill="none"
              className="absolute transition-all duration-300"
              style={{ opacity: theme === 'deepsage' ? 1 : 0, transform: theme === 'deepsage' ? 'scale(1) rotate(0deg)' : 'scale(0.4) rotate(-90deg)' }}
            >
              <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" fill="#6fa079" />
            </svg>
          </span>

          <span className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide">
            {theme === 'offwhite' ? 'Off-White' : 'Deep Sage'}
          </span>
        </button>
      </header>

      <div className="relative flex-1 flex flex-col pt-12">
        {!isAuthChecked ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="inline-flex items-center gap-3 px-5 py-3 rounded-2xl bg-[var(--surface-glass-strong)] border border-[var(--border)] shadow-md backdrop-blur-md">
              <NudgeLogoMark size={26} />
              <span className="text-xs font-bold tracking-wide text-[var(--text-secondary)]">
                Preparing your Nudge workspace...
              </span>
            </div>
          </div>
        ) : !user ? (
          <LoginScreen
            onAuthSuccess={(loggedInUser) =>
              triggerTransition(() => {
                setUser(loggedInUser);
                useAuthStore.getState().setUser(loggedInUser);
                setScreen('launch');
                bootstrapWorkspace();
              })
            }
          />
        ) : (
          <>
            {screen === 'launch' && (
              <LaunchScreen
                exam={exam}
                stage={stage}
                onStart={(coldStartSubject) => triggerTransition(() => startSession(coldStartSubject))}
                onOpenNotes={openNotes}
                notesCount={notesCount}
                onNotesChanged={() => setNotesCount(getStudyNotes().length)}
                pinnedTimerTopic={pinnedTimerTopic}
                user={user}
                dailyPacks={dailyPacks}
                availablePackDates={availablePackDates}
                selectedDailyDate={selectedDailyDate}
                onSelectDailyDate={(nextDate) => {
                  userPinnedDateRef.current = true;
                  bootstrapWorkspace(nextDate);
                }}
                syncVersion={syncVersion}
                onRefreshDaily={(targetDate) => {
                  if (targetDate) userPinnedDateRef.current = true;
                  return bootstrapWorkspace(targetDate);
                }}
                onSessionSaved={(newTotal) => setAccumulatedTodaySeconds(newTotal)}
                onTimerRunningChange={setIsHomeTimerRunning}
                stats={stats}
              />
            )}

            {screen === 'warmup' && (
              questions.length > 0 ? (
                <QuestionCard
                  question={questions[currentIndex]}
                  questionNumber={currentIndex + 1}
                  totalQuestions={questions.length}
                  onRate={handleRate}
                  isDistantRecall={currentIndex === questions.length - 1}
                />
              ) : (
                <div className="flex-1 flex items-center justify-center p-6">
                  <div className="max-w-md w-full p-6 rounded-2xl bg-[var(--surface-raised)] border border-[var(--border)] text-center space-y-3 shadow-sm">
                    <h2 className="text-base font-bold text-[var(--text-primary)]">No Cold Start questions loaded yet</h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Sync your daily study brief via IMAP or add revision checkpoints in Notes first.
                    </p>
                    <button
                      type="button"
                      onClick={() => triggerTransition(goHome)}
                      className="px-4 py-2 rounded-xl bg-[var(--sage)] text-white text-xs font-bold cursor-pointer"
                    >
                      Back to Launchpad
                    </button>
                  </div>
                </div>
              )
            )}

            {screen === 'result' && (
              <ResultScreen
                results={results}
                totalTimeSec={Math.round((Date.now() - sessionStartTime) / 1000)}
                exam={exam}
                stage={stage}
                recommendation={recommendation}
                onOpenNotes={openNotes}
                onGoHome={() => triggerTransition(goHome)}
                stats={stats}
              />
            )}

            <NotesModal
              isOpen={isNotesOpen}
              onClose={() => setIsNotesOpen(false)}
              activeTopicTag={notesTopicHint}
              onSelectTimerTopic={(topicLabel) => {
                setPinnedTimerTopic(topicLabel);
                setScreen('launch');
              }}
              onNotesChanged={(list) => setNotesCount(list.length)}
              syncVersion={syncVersion}
            />
          </>
        )}
      </div>

      <LeafCurtainTransition
        isActive={isTransitionActive}
        onMidpoint={handleTransitionMidpoint}
        onComplete={handleTransitionComplete}
      />
    </main>
  );
}
