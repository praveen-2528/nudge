'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { IconCheckCircle } from './Icons';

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
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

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

  const startTimer = useCallback(() => {
    setHasStarted(true);
    setIsRunning(true);
  }, []);

  const togglePause = useCallback(() => {
    setIsRunning(prev => !prev);
  }, []);

  const handleDurationChange = useCallback((secs: number) => {
    setDuration(secs);
    setRemaining(secs);
    setHasStarted(false);
    setIsRunning(false);
  }, []);

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const progress = duration > 0 ? ((duration - remaining) / duration) * 100 : 0;
  const isComplete = remaining === 0 && hasStarted;

  // Ring geometry
  const radius = 110;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <div className="flex-1 flex flex-col items-center justify-between max-w-lg mx-auto w-full px-5 py-8">
      {/* Header */}
      <div className="text-center pt-4">
        <p className="text-xs font-medium tracking-wide uppercase text-[var(--text-tertiary)] mb-1">
          Focus block
        </p>
        <p className="text-sm text-[var(--text-secondary)]">
          {topicName}
        </p>
      </div>

      {/* Timer ring */}
      <div className="relative flex items-center justify-center my-8">
        <svg width="260" height="260" viewBox="0 0 260 260" className="transform -rotate-90">
          {/* Background track */}
          <circle
            cx="130"
            cy="130"
            r={radius}
            fill="none"
            stroke="var(--border)"
            strokeWidth="4"
          />
          {/* Progress arc */}
          <circle
            cx="130"
            cy="130"
            r={radius}
            fill="none"
            stroke={isComplete ? 'var(--success)' : 'var(--accent)'}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-1000 ease-linear"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {isComplete ? (
            <>
              <div className="w-12 h-12 rounded-2xl bg-[var(--success-muted)] text-[var(--success)] flex items-center justify-center mb-2">
                <IconCheckCircle size={26} />
              </div>
              <span className="text-sm font-semibold text-[var(--success)]">Session complete</span>
            </>
          ) : (
            <>
              <span className="text-5xl font-light tracking-tight text-[var(--text-primary)] tabular-nums">
                {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
              </span>
              {!hasStarted && (
                <span className="text-xs text-[var(--text-tertiary)] mt-2">
                  Choose duration, then start
                </span>
              )}
              {isRunning && (
                <span className="text-xs text-[var(--text-tertiary)] mt-2">
                  Stay focused
                </span>
              )}
              {hasStarted && !isRunning && remaining > 0 && (
                <span className="text-xs text-[var(--warn)] mt-2">
                  Paused
                </span>
              )}
            </>
          )}
        </div>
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
