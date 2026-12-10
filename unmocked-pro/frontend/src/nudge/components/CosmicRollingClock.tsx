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

  const boxDims = size === 'large' ? 'w-[1.65rem] sm:w-[1.9rem] h-[2.7rem] sm:h-[3.1rem]' : 'w-[1.22rem] h-[2.1rem]';
  const textDims = size === 'large' ? 'text-[2.15rem] sm:text-[2.45rem]' : 'text-[1.72rem]';

  return (
    <span
      className={`relative inline-flex items-center justify-center overflow-hidden rounded-lg bg-white/[0.06] border border-white/[0.11] shadow-[inset_0_1px_4px_rgba(0,0,0,0.45)] ${boxDims}`}
    >
      {state.prev !== null && (
        <span
          key={`out-${state.key}`}
          aria-hidden="true"
          className={`cosmic-digit-out absolute inset-0 flex items-center justify-center font-mono font-semibold tabular-nums leading-none text-[#e4f0e8] select-none ${textDims}`}
        >
          {state.prev}
        </span>
      )}
      <span
        key={`in-${state.key}`}
        className={`${state.prev !== null ? 'cosmic-digit-in' : ''} absolute inset-0 flex items-center justify-center font-mono font-semibold tabular-nums leading-none text-[#f4faf6] drop-shadow-[0_0_8px_rgba(167,227,191,0.35)] ${textDims}`}
      >
        {state.current}
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-2 bg-gradient-to-b from-[#091216]/75 to-transparent"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-2 bg-gradient-to-t from-[#091216]/75 to-transparent"
      />
    </span>
  );
}

const STAR_POINTS = [
  { top: '14%', left: '8%', size: 2, delay: '0s' },
  { top: '20%', left: '90%', size: 2.5, delay: '0.7s' },
  { top: '52%', left: '5%', size: 1.5, delay: '1.3s' },
  { top: '48%', left: '94%', size: 2, delay: '0.3s' },
  { top: '80%', left: '11%', size: 2, delay: '1.1s' },
  { top: '82%', left: '87%', size: 2, delay: '0.5s' },
];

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
      className={`relative overflow-hidden rounded-2xl border backdrop-blur-xl flex flex-col items-center justify-center text-center select-none transition-all duration-500 ${
        isLarge ? 'px-9 py-6 min-w-[288px] sm:min-w-[324px]' : 'px-7 py-5 min-w-[238px]'
      } ${
        isRunning
          ? 'border-white/25 bg-[linear-gradient(135deg,rgba(26,48,43,0.74)_0%,rgba(12,24,27,0.82)_55%,rgba(17,34,30,0.76)_100%)] shadow-[0_14px_34px_rgba(6,16,12,0.34),0_0_24px_rgba(111,160,121,0.18),inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-1px_0_rgba(255,255,255,0.06)]'
          : 'border-white/15 bg-[linear-gradient(135deg,rgba(22,38,35,0.68)_0%,rgba(11,20,23,0.76)_55%,rgba(16,30,27,0.70)_100%)] shadow-[0_10px_28px_rgba(6,14,11,0.26),inset_0_1px_0_rgba(255,255,255,0.16),inset_0_-1px_0_rgba(255,255,255,0.05)]'
      }`}
      aria-label={`${formatted} ${label}`}
      data-clock-time={formatted}
    >
      {/* Glassmorphic Top Specular Reflection & Ambient Cosmic Tint */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_24%_0%,rgba(167,243,208,0.16)_0%,transparent_60%)]"
      />

      {/* Twinkling Cosmic Stars */}
      {STAR_POINTS.map((st, idx) => (
        <span
          key={idx}
          aria-hidden="true"
          className="cosmic-star-twinkle pointer-events-none absolute rounded-full bg-[#e6f7ed]"
          style={{
            top: st.top,
            left: st.left,
            width: `${st.size}px`,
            height: `${st.size}px`,
            animationDelay: st.delay,
            opacity: isRunning ? 0.78 : 0.36,
          }}
        />
      ))}

      {/* Rolling Bottom-to-Top Cosmic Digits */}
      <div className="relative z-10 flex flex-col items-center justify-center">
        <div className="flex items-center justify-center gap-0.5" aria-hidden="true">
          {chars.map((ch, idx) =>
            ch === ':' ? (
              <span
                key={`colon-${idx}`}
                className={`font-mono font-bold text-[#a7dfc0] px-0.5 leading-none transition-opacity duration-300 ${
                  isLarge ? 'text-3xl' : 'text-2xl'
                } ${isRunning ? 'animate-pulse' : 'opacity-80'}`}
              >
                :
              </span>
            ) : (
              <RollingDigit key={`slot-${idx}`} char={ch} size={size} />
            )
          )}
        </div>

        <span
          className={`font-bold uppercase tracking-[0.18em] mt-2.5 ${
            isLarge ? 'text-[11px]' : 'text-[9.5px]'
          } ${isRunning ? 'text-[#9ce0b9]' : 'text-[#9ab3a3]'}`}
        >
          {label}
        </span>
      </div>

      {/* Subtle Bottom Progress Hairline inside the Rectangle */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] bg-white/[0.06]"
      >
        <div
          className="h-full transition-all duration-500 ease-out"
          style={{
            width: `${clampedFraction * 100}%`,
            background: isRunning
              ? 'linear-gradient(90deg, #7dd3fc 0%, #86efac 55%, #ff7b61 100%)'
              : 'linear-gradient(90deg, #7dd3fc 0%, #6fa079 100%)',
          }}
        />
      </div>
    </div>
  );
}
