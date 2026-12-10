'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { DailyStudyLog } from '../types';
import {
  getDailyStudyLog,
  recordStudySession,
  updateDailyGoal,
  NudgeUser,
} from '../lib/engine';
import {
  getSavedTickSoundEnabled,
  playClockTick,
  playSessionChime,
  saveTickSoundEnabled,
  unlockClockAudio,
} from '../lib/clockAudio';
import CosmicRollingClock from './CosmicRollingClock';
import NudgeLogo from './NudgeLogo';
import {
  IconCheck,
  IconCheckCircle,
  IconFlame,
  IconNote,
  IconPause,
  IconPlay,
  IconTarget,
  IconTimer,
  IconVolumeOff,
  IconVolumeOn,
} from './Icons';

interface HomeTimerPanelProps {
  user: NudgeUser | null;
  streakDays: number;
  activeTopicTag: string;
  onActiveTopicChange: (topic: string) => void;
  onOpenNotes: () => void;
  notesCount?: number;
  onSessionSaved?: (newTotalSeconds: number) => void;
  onTimerRunningChange?: (running: boolean) => void;
  syncVersion?: number;
}

const TIMER_PRESETS = [
  { label: '15m', sec: 15 * 60 },
  { label: '25m', sec: 25 * 60 },
  { label: '45m', sec: 45 * 60 },
  { label: '60m', sec: 60 * 60 },
];

export default function HomeTimerPanel({
  user,
  streakDays,
  activeTopicTag,
  onActiveTopicChange,
  onOpenNotes,
  notesCount = 0,
  onSessionSaved,
  onTimerRunningChange,
  syncVersion = 0,
}: HomeTimerPanelProps) {
  const [dailyLog, setDailyLog] = useState<DailyStudyLog>({
    date: '',
    totalSeconds: 0,
    dailyGoalSeconds: 14400,
    sessions: [],
  });
  const [timerMode, setTimerMode] = useState<'countdown' | 'stopwatch'>('countdown');
  const [countdownDuration, setCountdownDuration] = useState<number>(25 * 60);
  const [elapsedOrRemaining, setElapsedOrRemaining] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isEditingTopic, setIsEditingTopic] = useState<boolean>(false);
  const [draftTopic, setDraftTopic] = useState<string>(activeTopicTag);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [tickSoundEnabled, setTickSoundEnabled] = useState<boolean>(() => getSavedTickSoundEnabled());

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastTickedSecondRef = useRef<number | null>(null);

  useEffect(() => {
    setDailyLog(getDailyStudyLog());
  }, [syncVersion]);

  useEffect(() => {
    setDraftTopic(activeTopicTag);
  }, [activeTopicTag]);

  useEffect(() => {
    onTimerRunningChange?.(isRunning);
  }, [isRunning, onTimerRunningChange]);

  const handleCompleteSession = useCallback(
    (overrideSeconds?: number) => {
      setIsRunning(false);
      const secondsStudied =
        timerMode === 'countdown'
          ? overrideSeconds || countdownDuration - elapsedOrRemaining
          : elapsedOrRemaining;

      if (secondsStudied >= 10) {
        const updated = recordStudySession(secondsStudied, activeTopicTag || 'Focused Study', timerMode);
        setDailyLog({ ...updated });
        onSessionSaved?.(updated.totalSeconds);
        const mins = Math.max(1, Math.round(secondsStudied / 60));
        setSavedNotice(`Logged ${mins}m on "${activeTopicTag || 'Focused Study'}"`);
        setTimeout(() => setSavedNotice(null), 3200);
      } else {
        setSavedNotice('Study at least 10 seconds to save a log block.');
        setTimeout(() => setSavedNotice(null), 2600);
      }

      setElapsedOrRemaining(timerMode === 'countdown' ? countdownDuration : 0);
    },
    [timerMode, countdownDuration, elapsedOrRemaining, activeTopicTag, onSessionSaved]
  );

  useEffect(() => {
    if (!isRunning) return;
    timerRef.current = setInterval(() => {
      setElapsedOrRemaining(prev => {
        if (timerMode === 'countdown') {
          return prev <= 1 ? 0 : prev - 1;
        }
        return prev + 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, timerMode]);

  useEffect(() => {
    if (!isRunning) {
      lastTickedSecondRef.current = null;
      return;
    }
    if (
      tickSoundEnabled &&
      lastTickedSecondRef.current !== null &&
      lastTickedSecondRef.current !== elapsedOrRemaining
    ) {
      playClockTick(elapsedOrRemaining);
    }
    lastTickedSecondRef.current = elapsedOrRemaining;
  }, [isRunning, elapsedOrRemaining, tickSoundEnabled]);

  useEffect(() => {
    if (isRunning && timerMode === 'countdown' && elapsedOrRemaining === 0) {
      if (tickSoundEnabled) playSessionChime();
      handleCompleteSession(countdownDuration);
    }
  }, [isRunning, timerMode, elapsedOrRemaining, countdownDuration, tickSoundEnabled, handleCompleteSession]);

  const handleToggleRunning = () => {
    const nextRunning = !isRunning;
    if (nextRunning) {
      unlockClockAudio();
      if (tickSoundEnabled) {
        playClockTick(elapsedOrRemaining);
      }
      lastTickedSecondRef.current = elapsedOrRemaining;
    }
    setIsRunning(nextRunning);
  };

  const handleToggleTickSound = () => {
    const next = !tickSoundEnabled;
    setTickSoundEnabled(next);
    saveTickSoundEnabled(next);
    if (next) {
      unlockClockAudio();
      playClockTick(elapsedOrRemaining);
    }
  };

  const handleModeSwitch = (mode: 'countdown' | 'stopwatch') => {
    if (isRunning) return;
    setTimerMode(mode);
    setElapsedOrRemaining(mode === 'countdown' ? countdownDuration : 0);
  };

  const handlePresetSelect = (sec: number) => {
    if (isRunning) return;
    setCountdownDuration(sec);
    if (timerMode === 'countdown') {
      setElapsedOrRemaining(sec);
    }
  };

  const handleReset = () => {
    setIsRunning(false);
    setElapsedOrRemaining(timerMode === 'countdown' ? countdownDuration : 0);
  };

  const handleGoalChange = (hrs: number) => {
    const updated = updateDailyGoal(hrs);
    setDailyLog({ ...updated });
  };

  const progressFraction =
    timerMode === 'countdown'
      ? Math.max(0, Math.min(1, (countdownDuration - elapsedOrRemaining) / Math.max(1, countdownDuration)))
      : Math.min(1, (elapsedOrRemaining % 3600) / 3600);

  const goalHours = Math.max(1, Math.round(dailyLog.dailyGoalSeconds / 3600));
  const goalProgress = Math.min(100, Math.round((dailyLog.totalSeconds / Math.max(1, dailyLog.dailyGoalSeconds)) * 100));
  const formatHoursMins = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  };

  const hasStartedBlock =
    isRunning || (timerMode === 'countdown' ? elapsedOrRemaining < countdownDuration : elapsedOrRemaining > 0);

  return (
    <div className="md:col-span-6 flex flex-col justify-between rounded-3xl bg-[var(--surface-glass)] backdrop-blur-[4px] border border-[var(--border)] p-5 lg:p-7 shadow-sm">
      <div>
        {/* Top Row: Nudge Brand + Streak + Expand Study Hub Link */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-[var(--border-subtle)]">
          <NudgeLogo
            size={36}
            showWordmark
            subtitle={user ? `Hi, ${user.name.split(' ')[0]}` : 'Focus Timer'}
          />

          <div className="flex items-center gap-2">
            {streakDays > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--accent-muted)] border border-[var(--accent-border)] text-[11px] font-bold text-[var(--accent)]">
                <IconFlame size={13} />
                <span>{streakDays}d</span>
              </span>
            )}
            <button
              type="button"
              onClick={onOpenNotes}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--sage-soft)] border border-[var(--sage-border)] text-[11px] font-bold text-[var(--sage)] hover:bg-[var(--sage)] hover:text-white transition-smooth cursor-pointer shadow-sm"
            >
              <IconNote size={13} />
              <span>Notes</span>
              {notesCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[var(--surface)] text-[var(--sage)] text-[10px] font-mono leading-none tabular-nums">
                  {notesCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mode Switcher & Current Topic Pill */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="inline-flex items-center p-1 rounded-xl bg-[var(--surface-raised)] border border-[var(--border)]">
            <button
              type="button"
              onClick={() => handleModeSwitch('countdown')}
              disabled={isRunning}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-smooth cursor-pointer ${
                timerMode === 'countdown'
                  ? 'bg-[var(--sage)] text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Focus Timer
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('stopwatch')}
              disabled={isRunning}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-smooth cursor-pointer ${
                timerMode === 'stopwatch'
                  ? 'bg-[var(--sage)] text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Stopwatch
            </button>
          </div>

          {isEditingTopic ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (draftTopic.trim()) onActiveTopicChange(draftTopic.trim());
                setIsEditingTopic(false);
              }}
              className="flex items-center gap-1.5"
            >
              <input
                type="text"
                value={draftTopic}
                onChange={(e) => setDraftTopic(e.target.value)}
                onBlur={() => {
                  if (draftTopic.trim()) onActiveTopicChange(draftTopic.trim());
                  setIsEditingTopic(false);
                }}
                autoFocus
                className="px-2.5 py-1 rounded-lg text-xs bg-[var(--surface)] border border-[var(--sage)] text-[var(--text-primary)] outline-none w-44"
              />
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setIsEditingTopic(true)}
              title="Click to rename active study topic"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[var(--sage-soft)] border border-[var(--sage-border)] text-[11px] font-semibold text-[var(--sage)] hover:border-[var(--sage)] transition-smooth max-w-[230px] cursor-pointer"
            >
              <IconTarget size={12} className="flex-shrink-0" />
              <span className="truncate">{activeTopicTag}</span>
            </button>
          )}
        </div>

        {/* Center Cosmic Rolling Clock Display */}
        <div className="relative rounded-2xl bg-[var(--surface-raised)] border border-[var(--border)] py-4 px-4 flex flex-col items-center justify-center mb-4">
          <button
            type="button"
            onClick={handleToggleTickSound}
            aria-label={tickSoundEnabled ? 'Mute clock ticking sound' : 'Enable clock ticking sound'}
            title={tickSoundEnabled ? 'Clock tick sound: On' : 'Clock tick sound: Muted'}
            className={`absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-1 rounded-xl text-[10px] font-bold border transition-smooth cursor-pointer ${
              tickSoundEnabled
                ? 'bg-[var(--sage-soft)] border-[var(--sage-border)] text-[var(--sage)]'
                : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {tickSoundEnabled ? <IconVolumeOn size={12} /> : <IconVolumeOff size={12} />}
            <span>{tickSoundEnabled ? 'Tick On' : 'Muted'}</span>
          </button>

          <div className="mb-3">
            <CosmicRollingClock
              totalSeconds={elapsedOrRemaining}
              progressFraction={progressFraction}
              isRunning={isRunning}
              label={
                isRunning
                  ? 'Focusing'
                  : timerMode === 'countdown'
                  ? 'Countdown'
                  : 'Open Flow'
              }
              size="compact"
            />
          </div>

          {/* Preset Pills */}
          {timerMode === 'countdown' && !isRunning && (
            <div className="flex items-center justify-center gap-1.5 mb-3.5 flex-wrap">
              {TIMER_PRESETS.map(p => (
                <button
                  key={p.sec}
                  type="button"
                  onClick={() => handlePresetSelect(p.sec)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-smooth cursor-pointer ${
                    countdownDuration === p.sec
                      ? 'bg-[var(--sage)] text-white shadow-sm'
                      : 'bg-[var(--surface)] text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--sage)]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}

          {/* Start / Pause + Log Controls */}
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleToggleRunning}
              className={`px-5 py-2.5 rounded-xl font-bold text-xs tracking-wide transition-smooth active:scale-[0.97] inline-flex items-center gap-2 shadow-sm cursor-pointer ${
                isRunning
                  ? 'bg-[var(--warn)] text-[var(--background)]'
                  : 'bg-[var(--sage)] text-white hover:opacity-95'
              }`}
            >
              {isRunning ? <IconPause size={14} /> : <IconPlay size={14} />}
              <span>{isRunning ? 'Pause Timer' : hasStartedBlock ? 'Resume' : 'Start Timer'}</span>
            </button>

            {hasStartedBlock && (
              <>
                <button
                  type="button"
                  onClick={() => handleCompleteSession()}
                  className="px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs font-bold text-[var(--text-primary)] hover:border-[var(--sage)] hover:text-[var(--sage)] transition-smooth inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <IconCheck size={13} className="text-[var(--sage)]" />
                  <span>Save Block</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-3 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[11px] font-semibold text-[var(--text-tertiary)] hover:text-[var(--accent)] transition-smooth cursor-pointer"
                >
                  Reset
                </button>
              </>
            )}
          </div>

          {savedNotice && (
            <div className="mt-3 px-3 py-1.5 rounded-xl bg-[var(--sage-soft)] border border-[var(--sage-border)] text-[11px] font-semibold text-[var(--sage)] inline-flex items-center gap-1.5">
              <IconCheckCircle size={13} />
              <span>{savedNotice}</span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Today Progress & Quick Goal Presets */}
      <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
            <IconTimer size={14} className="text-[var(--sage)]" />
            <span>
              Today: <strong className="font-mono text-[var(--text-primary)]">{formatHoursMins(dailyLog.totalSeconds)}</strong>
              <span className="text-[var(--text-tertiary)]"> / {goalHours}h goal ({goalProgress}%)</span>
            </span>
          </div>

          <div className="flex items-center gap-1">
            {[2, 4, 6].map(hrs => (
              <button
                key={hrs}
                type="button"
                onClick={() => handleGoalChange(hrs)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-smooth cursor-pointer ${
                  goalHours === hrs
                    ? 'bg-[var(--sage-muted)] text-[var(--sage)] border border-[var(--sage-border)]'
                    : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {hrs}h
              </button>
            ))}
          </div>
        </div>

        <div className="w-full h-1.5 rounded-full bg-[var(--surface-raised)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--sage)] transition-all duration-500 ease-out"
            style={{ width: `${goalProgress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
