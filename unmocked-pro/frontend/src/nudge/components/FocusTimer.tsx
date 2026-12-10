'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  getSavedTickSoundEnabled,
  playClockTick,
  playSessionChime,
  saveTickSoundEnabled,
  unlockClockAudio,
} from '../lib/clockAudio';
import CosmicRollingClock from './CosmicRollingClock';
import { IconCheckCircle, IconVolumeOff, IconVolumeOn } from './Icons';

interface FocusTimerProps {
  topicName: string;
  onFinish: () => void;
}

const DURATION_OPTIONS = [
  { label: '15 min', seconds: 15 * 60 },
  { label: '25 min', seconds: 25 * 60 },
  { label: '45 min', seconds: 45 * 60 },
];

export default function FocusTimer({ topicName, onFinish }: FocusTimerProps) {
  const [duration, setDuration] = useState(25 * 60);
  const [remaining, setRemaining] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [tickSoundEnabled, setTickSoundEnabled] = useState<boolean>(() => getSavedTickSoundEnabled());
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastTickedRef = useRef<number | null>(null);

  useEffect(() => {
    if (isRunning && remaining > 0) {
      intervalRef.current = setInterval(() => {
        setRemaining(prev => {
          if (prev <= 1) {
            setIsRunning(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, remaining]);

  useEffect(() => {
    if (!isRunning) {
      if (hasStarted && remaining === 0 && tickSoundEnabled && lastTickedRef.current !== 0) {
        playSessionChime();
      }
      lastTickedRef.current = remaining === 0 ? 0 : null;
      return;
    }
    if (tickSoundEnabled && lastTickedRef.current !== null && lastTickedRef.current !== remaining) {
      playClockTick(remaining);
    }
    lastTickedRef.current = remaining;
  }, [isRunning, remaining, hasStarted, tickSoundEnabled]);

  const startTimer = useCallback(() => {
    unlockClockAudio();
    if (tickSoundEnabled) playClockTick(remaining);
    lastTickedRef.current = remaining;
    setHasStarted(true);
    setIsRunning(true);
  }, [tickSoundEnabled, remaining]);

  const togglePause = useCallback(() => {
    setIsRunning(prev => {
      const next = !prev;
      if (next) {
        unlockClockAudio();
        if (tickSoundEnabled) playClockTick(remaining);
        lastTickedRef.current = remaining;
      }
      return next;
    });
  }, [tickSoundEnabled, remaining]);

  const toggleTickSound = useCallback(() => {
    const next = !tickSoundEnabled;
    setTickSoundEnabled(next);
    saveTickSoundEnabled(next);
    if (next) {
      unlockClockAudio();
      playClockTick(remaining);
    }
  }, [tickSoundEnabled, remaining]);

  const handleDurationChange = useCallback((secs: number) => {
    setDuration(secs);
    setRemaining(secs);
    setHasStarted(false);
    setIsRunning(false);
  }, []);

  const progressFraction = duration > 0 ? Math.max(0, Math.min(1, (duration - remaining) / duration)) : 0;
  const isComplete = remaining === 0 && hasStarted;

  return (
    <div className="flex-1 flex flex-col items-center justify-between max-w-lg mx-auto w-full px-5 py-8">
      {/* Header */}
      <div className="text-center pt-4 flex flex-col items-center gap-2">
        <div>
          <p className="text-xs font-medium tracking-wide uppercase text-[var(--text-tertiary)] mb-1">
            Focus block
          </p>
          <p className="text-sm text-[var(--text-secondary)]">
            {topicName}
          </p>
        </div>
        <button
          type="button"
          onClick={toggleTickSound}
          aria-label={tickSoundEnabled ? 'Mute clock ticking sound' : 'Enable clock ticking sound'}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-smooth cursor-pointer ${
            tickSoundEnabled
              ? 'bg-[var(--sage-soft)] border-[var(--sage-border)] text-[var(--sage)]'
              : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-tertiary)]'
          }`}
        >
          {tickSoundEnabled ? <IconVolumeOn size={12} /> : <IconVolumeOff size={12} />}
          <span>{tickSoundEnabled ? 'Tick Sound On' : 'Muted'}</span>
        </button>
      </div>

      {/* Cosmic Rolling Timer Clock */}
      <div className="relative flex flex-col items-center justify-center my-8">
        {isComplete ? (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="w-14 h-14 rounded-2xl bg-[var(--success-muted)] text-[var(--success)] flex items-center justify-center mb-3">
              <IconCheckCircle size={30} />
            </div>
            <span className="text-base font-semibold text-[var(--success)]">Session complete</span>
          </div>
        ) : (
          <CosmicRollingClock
            totalSeconds={remaining}
            progressFraction={progressFraction}
            isRunning={isRunning}
            label={
              isRunning
                ? 'Stay Focused'
                : hasStarted
                ? 'Paused'
                : 'Ready'
            }
            size="large"
          />
        )}
      </div>

      {/* Controls */}
      <div className="w-full space-y-4 pb-4">
        {/* Duration pills (only before start) */}
        {!hasStarted && (
          <div className="flex justify-center gap-2 mb-4">
            {DURATION_OPTIONS.map(opt => (
              <button
                key={opt.seconds}
                onClick={() => handleDurationChange(opt.seconds)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-smooth active:scale-[0.95]
                  ${duration === opt.seconds
                    ? 'bg-[var(--accent-muted)] text-[var(--accent)] border border-[var(--accent)]'
                    : 'bg-[var(--surface)] text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--text-tertiary)]'
                  }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {isComplete ? (
          <button
            onClick={onFinish}
            className="w-full py-3.5 rounded-2xl bg-[var(--success)] text-[var(--background)] font-semibold text-sm transition-smooth hover:opacity-90 active:scale-[0.97]"
          >
            Finish session
          </button>
        ) : !hasStarted ? (
          <button
            onClick={startTimer}
            className="w-full py-3.5 rounded-2xl bg-[var(--accent)] text-[var(--background)] font-semibold text-sm transition-smooth hover:bg-[var(--accent-hover)] active:scale-[0.97]"
          >
            Start focus timer
          </button>
        ) : (
          <div className="flex gap-2.5">
            <button
              onClick={togglePause}
              className="flex-1 py-3.5 rounded-2xl border border-[var(--border)] text-[var(--text-primary)] font-medium text-sm transition-smooth hover:bg-[var(--surface)] active:scale-[0.97]"
            >
              {isRunning ? 'Pause' : 'Resume'}
            </button>
            <button
              onClick={onFinish}
              className="py-3.5 px-6 rounded-2xl border border-[var(--border)] text-[var(--text-tertiary)] font-medium text-sm transition-smooth hover:bg-[var(--surface)] hover:text-[var(--text-secondary)] active:scale-[0.97]"
            >
              End
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
