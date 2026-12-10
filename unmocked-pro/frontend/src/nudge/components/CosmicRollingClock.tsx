'use client';

import React, { useEffect, useRef, useState } from 'react';

interface CosmicRollingClockProps {
  totalSeconds: number;
  progressFraction: number;
  isRunning: boolean;
  label: string;
  size?: 'compact' | 'large';
}

interface RollingDigitProps {
  char: string;
  size: 'compact' | 'large';
}

function RollingDigit({ char, size }: RollingDigitProps) {
  const [state, setState] = useState<{ current: string; prev: string | null; key: number }>({
    current: char,
    prev: null,
    key: 0,
  });
  const latestRef = useRef<string>(char);

  useEffect(() => {
    if (char !== latestRef.current) {
      const oldVal = latestRef.current;
      latestRef.current = char;
      setState(s => ({ current: char, prev: oldVal, key: s.key + 1 }));
    }
  }, [char]);

  const boxDims = size === 'large' ? 'w-[1.8rem] sm:w-[2.1rem] h-[3.1rem] sm:h-[3.5rem]' : 'w-[1.45rem] h-[2.5rem]';
  const textDims = size === 'large' ? 'text-[2.75rem] sm:text-[3.1rem]' : 'text-[2.2rem]';

  return (
    <span className={`relative inline-flex items-center justify-center overflow-hidden ${boxDims}`}>
      {state.prev !== null && (
        <span
          key={`out-${state.key}`}
          aria-hidden="true"
          className={`digit-roll-out clock-numeral-font absolute inset-0 flex items-center justify-center font-semibold leading-none text-[var(--text-primary)] select-none ${textDims}`}
        >
          {state.prev}
        </span>
      )}
      <span
        key={`in-${state.key}`}
        className={`${state.prev !== null ? 'digit-roll-in' : ''} clock-numeral-font absolute inset-0 flex items-center justify-center font-semibold leading-none text-[var(--text-primary)] ${textDims}`}
      >
        {state.current}
      </span>
    </span>
  );
}

export default function CosmicRollingClock({
  totalSeconds,
  progressFraction,
  isRunning,
  label,
  size = 'compact',
}: CosmicRollingClockProps) {
  const safeSecs = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safeSecs / 60);
  const secs = safeSecs % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const chars = formatted.split('');

  const clampedFraction = Math.max(0, Math.min(1, progressFraction));
  const isLarge = size === 'large';

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border backdrop-blur-xl flex flex-col items-center justify-center text-center select-none transition-all duration-300 ${
        isLarge ? 'px-10 py-6 min-w-[290px] sm:min-w-[330px]' : 'px-8 py-5 min-w-[238px]'
      }`}
      style={{
        background: 'var(--clock-glass-bg)',
        borderColor: isRunning ? 'var(--sage-border)' : 'var(--clock-glass-border)',
        boxShadow: 'var(--clock-glass-shadow)',
      }}
      aria-label={`${formatted} ${label}`}
      data-clock-time={formatted}
    >
      {/* Rolling Bottom-to-Top Digits */}
      <div className="relative z-10 flex flex-col items-center justify-center">
        <div className="flex items-center justify-center" aria-hidden="true">
          {chars.map((ch, idx) =>
            ch === ':' ? (
              <span
                key={`colon-${idx}`}
                className={`clock-numeral-font font-semibold text-[var(--sage)] px-1 pb-0.5 leading-none transition-opacity duration-300 ${
                  isLarge ? 'text-[2.45rem] sm:text-[2.75rem]' : 'text-[1.95rem]'
                } ${isRunning ? 'opacity-100' : 'opacity-65'}`}
              >
                :
              </span>
            ) : (
              <RollingDigit key={`slot-${idx}`} char={ch} size={size} />
            )
          )}
        </div>

        <span
          className={`font-semibold uppercase tracking-[0.2em] mt-2 ${
            isLarge ? 'text-[11px]' : 'text-[9.5px]'
          } ${isRunning ? 'text-[var(--sage)]' : 'text-[var(--text-tertiary)]'}`}
        >
          {label}
        </span>
      </div>

      {/* Subtle Bottom Progress Hairline inside the Rectangle */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[var(--border-subtle)]"
      >
        <div
          className="h-full bg-[var(--sage)] transition-all duration-500 ease-out"
          style={{ width: `${clampedFraction * 100}%` }}
        />
      </div>
    </div>
  );
}
