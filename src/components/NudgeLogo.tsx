'use client';

import React, { useId } from 'react';

interface NudgeLogoProps {
  size?: number;
  showWordmark?: boolean;
  subtitle?: string;
  className?: string;
}

/**
 * Brand mark for Nudge:
 * A grounded Sage Green seal featuring an off-white geometric "N"
 * whose rising stem transforms into a Tomato Red kinetic bamboo leaf/spark,
 * symbolizing calm momentum breaking study inertia.
 */
export function NudgeLogoMark({
  size = 36,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const badgeGradId = `nudge-badge-${uid}`;
  const sparkGradId = `nudge-spark-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`flex-shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={badgeGradId} x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#588260" />
          <stop offset="100%" stopColor="#3b5a41" />
        </linearGradient>
        <linearGradient id={sparkGradId} x1="26" y1="19" x2="37" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e24a33" />
          <stop offset="100%" stopColor="#ff745c" />
        </linearGradient>
      </defs>

      {/* Tactile organic squircle badge */}
      <rect
        x="2"
        y="2"
        width="44"
        height="44"
        rx="13"
        fill={`url(#${badgeGradId})`}
      />
      {/* Subtle inner highlight ring */}
      <rect
        x="2.6"
        y="2.6"
        width="42.8"
        height="42.8"
        rx="12.4"
        stroke="rgba(247, 245, 237, 0.22)"
        strokeWidth="1.2"
      />

      {/* Geometric grounded "N" */}
      <path
        d="M14 33.5V16.2C14 15.1 15.3 14.6 16 15.5L27.5 31.3C28.2 32.2 29.5 31.7 29.5 30.6V21.5"
        stroke="#f7f5ed"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Subtle bamboo node notch accent on left pillar */}
      <line
        x1="12.2"
        y1="25"
        x2="15.8"
        y2="25"
        stroke="#4b7052"
        strokeWidth="1.1"
        strokeLinecap="round"
      />

      {/* Kinetic Tomato-Red Nudge leaf/spark launching upward-right */}
      <path
        d="M26.5 18.2C27.1 13.1 31.5 10.6 36.8 11C36.3 16.2 32.2 19.2 26.5 18.2Z"
        fill={`url(#${sparkGradId})`}
      />
      <path
        d="M28.6 16.7L33.6 13.2"
        stroke="rgba(255, 255, 255, 0.7)"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function NudgeLogo({
  size = 36,
  showWordmark = true,
  subtitle,
  className = '',
}: NudgeLogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 group ${className}`}>
      <NudgeLogoMark
        size={size}
        className="transition-transform duration-300 ease-out group-hover:scale-[1.04] group-hover:-rotate-2 drop-shadow-sm"
      />
      {showWordmark && (
        <div className="flex flex-col leading-none">
          <div className="flex items-center gap-1.5">
            <span className="text-lg sm:text-xl font-black tracking-[-0.03em] text-[var(--text-primary)]">
              Nudge
            </span>
            <span
              className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] translate-y-[1px]"
              aria-hidden="true"
            />
          </div>
          {subtitle && (
            <span className="text-[10px] font-semibold tracking-wider uppercase text-[var(--text-tertiary)] mt-0.5">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
