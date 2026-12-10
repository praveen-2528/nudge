'use client';

import React, { useEffect, useId, useRef, useState } from 'react';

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
  { top: '16%', left: '24%', size: 2, delay: '0s' },
  { top: '21%', left: '72%', size: 2.5, delay: '0.7s' },
  { top: '31%', left: '16%', size: 1.5, delay: '1.3s' },
  { top: '28%', left: '83%', size: 2, delay: '0.3s' },
  { top: '68%', left: '19%', size: 2, delay: '1.1s' },
  { top: '74%', left: '77%', size: 2.5, delay: '0.5s' },
  { top: '81%', left: '34%', size: 1.5, delay: '1.7s' },
  { top: '79%', left: '61%', size: 2, delay: '0.9s' },
];

export default function CosmicRollingClock({
  totalSeconds,
  progressFraction,
  isRunning,
  label,
  size = 'compact',
}: CosmicRollingClockProps) {
  const gradId = useId();
  const safeSecs = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safeSecs / 60);
  const secs = safeSecs % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const chars = formatted.split('');

  const svgSize = size === 'large' ? 256 : 196;
  const center = svgSize / 2;
  const ringRadius = size === 'large' ? 114 : 84;
  const circumference = 2 * Math.PI * ringRadius;
  const clampedFraction = Math.max(0, Math.min(1, progressFraction));
  const strokeDashoffset = circumference * (1 - clampedFraction);

  // Orbiting comet dot position along progress arc (-90deg starts at 12 o'clock)
  const angleRad = (clampedFraction * 360 - 90) * (Math.PI / 180);
  const cometX = center + ringRadius * Math.cos(angleRad);
  const cometY = center + ringRadius * Math.sin(angleRad);

  return (
    <div
      className="relative flex items-center justify-center select-none"
      style={{ width: `${svgSize}px`, height: `${svgSize}px` }}
      aria-label={`${formatted} ${label}`}
      data-clock-time={formatted}
    >
      {/* Deep Space Cosmic Observatory Backdrop */}
      <div
        aria-hidden="true"
        className={`absolute rounded-full overflow-hidden border transition-all duration-700 ${
          isRunning
            ? 'border-[#78b892]/45 shadow-[0_0_28px_rgba(111,160,121,0.28),inset_0_0_26px_rgba(56,189,248,0.12)]'
            : 'border-[#33483b]/60 shadow-[0_8px_22px_rgba(10,18,14,0.28),inset_0_0_20px_rgba(125,211,252,0.08)]'
        }`}
        style={{
          inset: size === 'large' ? '18px' : '15px',
          background:
            'radial-gradient(circle at 30% 24%, rgba(79, 134, 108, 0.34) 0%, rgba(18, 32, 34, 0.94) 48%, #091015 100%)',
        }}
      >
        {/* Subtle Orbital Nebula Ring */}
        <div
          className={`absolute rounded-full border border-dashed border-[#a5d6b5]/20 ${
            isRunning ? 'cosmic-orbit-spin' : ''
          }`}
          style={{ inset: size === 'large' ? '14px' : '11px' }}
        />

        {/* Twinkling Cosmic Stars */}
        {STAR_POINTS.map((st, idx) => (
          <span
            key={idx}
            className="cosmic-star-twinkle absolute rounded-full bg-[#e6f7ed]"
            style={{
              top: st.top,
              left: st.left,
              width: `${st.size}px`,
              height: `${st.size}px`,
              animationDelay: st.delay,
              opacity: isRunning ? 0.85 : 0.4,
            }}
          />
        ))}
      </div>

      {/* Celestial Orbital SVG Ring */}
      <svg
        width={svgSize}
        height={svgSize}
        viewBox={`0 0 ${svgSize} ${svgSize}`}
        className="relative z-10 pointer-events-none"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7dd3fc" />
            <stop offset="50%" stopColor="#86efac" />
            <stop offset="100%" stopColor={isRunning ? '#ff7b61' : '#6fa079'} />
          </linearGradient>
        </defs>

        <circle
          cx={center}
          cy={center}
          r={ringRadius}
          fill="none"
          stroke="rgba(165, 204, 179, 0.22)"
          strokeWidth={size === 'large' ? 5 : 4.5}
        />

        <circle
          cx={center}
          cy={center}
          r={ringRadius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={size === 'large' ? 5.5 : 5}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          transform={`rotate(-90 ${center} ${center})`}
          className="transition-all duration-500 ease-out"
        />

        {(isRunning || clampedFraction > 0) && (
          <circle
            cx={cometX}
            cy={cometY}
            r={size === 'large' ? 5 : 4.2}
            fill="#f7f5ee"
            stroke="#7dd3fc"
            strokeWidth="2"
          />
        )}
      </svg>

      {/* Rolling Bottom-to-Top Cosmic Digits */}
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center px-3">
        <div className="flex items-center justify-center gap-0.5" aria-hidden="true">
          {chars.map((ch, idx) =>
            ch === ':' ? (
              <span
                key={`colon-${idx}`}
                className={`font-mono font-bold text-[#a7dfc0] px-0.5 leading-none transition-opacity duration-300 ${
                  size === 'large' ? 'text-3xl' : 'text-2xl'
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
          className={`font-bold uppercase tracking-[0.18em] mt-2 ${
            size === 'large' ? 'text-[11px]' : 'text-[9.5px]'
          } ${isRunning ? 'text-[#9ce0b9]' : 'text-[#9ab3a3]'}`}
        >
          {label}
        </span>
      </div>
    </div>
  );
}
