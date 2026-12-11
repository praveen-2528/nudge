'use client';

import React from 'react';
import { ExamCategory, EnergyLevel } from '../types';

export interface IconProps {
  size?: number;
  className?: string;
  strokeWidth?: number;
  duotone?: boolean;
}

const baseProps = (size: number, strokeWidth: number, className: string) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  className: `flex-shrink-0 ${className}`,
  'aria-hidden': true as const,
});

// ====================================================
// BRAND, NATURE & MOTIVATION ICONS
// ====================================================

export function IconLeaf({ size = 16, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path
        d="M19.5 4.5C13 4.5 7 8 5.5 14.5C4.8 17.5 6.5 19.5 9.5 18.8C16 17.3 19.5 11.3 19.5 4.5Z"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.16 : 0}
      />
      <path d="M5 19.5C7.5 16.5 11 12.8 15.5 8.5" />
    </svg>
  );
}

export function IconFlame({ size = 16, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path
        d="M12.5 2.8C13.5 6.2 17.5 8.3 17.5 13.3C17.5 17 14.9 20 11.8 20C8.7 20 6.5 17.5 6.5 14.2C6.5 11.5 8 9.7 9 8.7C9.1 10.3 10.2 11.3 11.3 11.3C10.5 8.4 10.7 5.5 12.5 2.8Z"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.18 : 0}
      />
      <path d="M12 19.8C10.4 19.8 9.4 18.6 9.4 17.1C9.4 15.6 10.6 14.3 12 13.3C13.4 14.3 14.6 15.6 14.6 17.1C14.6 18.6 13.6 19.8 12 19.8Z" />
    </svg>
  );
}

export function IconBolt({ size = 16, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path
        d="M13.2 2.5L4.8 13.5H11.5L10.3 21.5L19.2 10.2H12.5L13.2 2.5Z"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.18 : 0}
      />
    </svg>
  );
}

export function IconTarget({ size = 16, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <circle cx="12" cy="12" r="8.5" />
      <circle
        cx="12"
        cy="12"
        r="4.5"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.14 : 0}
      />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconBrain({ size = 16, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path
        d="M9.5 4.2C7.4 4.2 5.8 5.6 5.5 7.5C4.1 8 3.2 9.4 3.4 11C3.5 12 4.1 12.9 4.8 13.5C4.5 14.5 4.7 15.7 5.4 16.6C6.3 17.8 7.8 18.4 9.5 18.2V4.2Z"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.15 : 0}
      />
      <path
        d="M14.5 4.2C16.6 4.2 18.2 5.6 18.5 7.5C19.9 8 20.8 9.4 20.6 11C20.5 12 19.9 12.9 19.2 13.5C19.5 14.5 19.3 15.7 18.6 16.6C17.7 17.8 16.2 18.4 14.5 18.2V4.2Z"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.15 : 0}
      />
      <path d="M12 4.5V19.5" />
      <path d="M7.5 9.5C8.5 9.5 9.2 10.2 9.2 11.2" />
      <path d="M16.5 9.5C15.5 9.5 14.8 10.2 14.8 11.2" />
    </svg>
  );
}

export function IconLightbulb({ size = 16, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path
        d="M9 17.2H15M9.8 20.2H14.2M12 3.2C8.7 3.2 6.2 5.7 6.2 8.9C6.2 11.1 7.4 12.8 8.7 14C9.1 14.4 9.4 14.9 9.5 15.5H14.5C14.6 14.9 14.9 14.4 15.3 14C16.6 12.8 17.8 11.1 17.8 8.9C17.8 5.7 15.3 3.2 12 3.2Z"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.14 : 0}
      />
    </svg>
  );
}

export function IconAlertTriangle({ size = 16, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path
        d="M10.4 4.2L3.2 16.9C2.5 18.1 3.4 19.6 4.8 19.6H19.2C20.6 19.6 21.5 18.1 20.8 16.9L13.6 4.2C12.9 3 11.1 3 10.4 4.2Z"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.14 : 0}
      />
      <path d="M12 9.4V13.2" />
      <circle cx="12" cy="16.2" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconCriticalDot({ size = 14, className = '', strokeWidth = 1.85 }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <circle cx="12" cy="12" r="8" strokeOpacity="0.35" fill="currentColor" fillOpacity="0.16" />
      <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />
    </svg>
  );
}

// ====================================================
// TIME, CONTROLS & STATUS ICONS
// ====================================================

export function IconTimer({ size = 16, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <circle
        cx="12"
        cy="13.2"
        r="7.5"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.12 : 0}
      />
      <path d="M12 9.5V13.2L14.8 14.8" />
      <path d="M9.5 2.8H14.5" />
      <path d="M12 2.8V5.5" />
      <path d="M17.8 7L19.4 5.4" />
    </svg>
  );
}

export function IconPlay({ size = 16, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path
        d="M7.5 5.4C7.5 4.4 8.6 3.8 9.5 4.4L18.5 10.5C19.3 11 19.3 12.2 18.5 12.7L9.5 18.8C8.6 19.4 7.5 18.8 7.5 17.8V5.4Z"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.25 : 0}
      />
    </svg>
  );
}

export function IconPause({ size = 16, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <rect
        x="6.5"
        y="5"
        width="3.8"
        height="14"
        rx="1.2"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.25 : 0}
      />
      <rect
        x="13.7"
        y="5"
        width="3.8"
        height="14"
        rx="1.2"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.25 : 0}
      />
    </svg>
  );
}

export function IconCheck({ size = 14, className = '', strokeWidth = 2.2 }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path d="M5 12.5L9.5 17L19 7.5" />
    </svg>
  );
}

export function IconCheckCircle({ size = 16, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <circle
        cx="12"
        cy="12"
        r="8.5"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.16 : 0}
      />
      <path d="M8.5 12.2L10.9 14.6L15.8 9.5" />
    </svg>
  );
}

export function IconStatusDone({ size = 14, className = '', strokeWidth = 2 }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <circle cx="12" cy="12" r="8.2" fill="currentColor" fillOpacity="0.22" />
      <circle cx="12" cy="12" r="3.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconStatusHalf({ size = 14, className = '', strokeWidth = 1.9 }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 3.8A8.2 8.2 0 0 1 12 20.2Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconStatusOpen({ size = 14, className = '', strokeWidth = 1.9 }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <circle cx="12" cy="12" r="8.2" strokeDasharray="3.2 2.4" />
    </svg>
  );
}

export function IconPlus({ size = 14, className = '', strokeWidth = 2.1 }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path d="M12 5V19M5 12H19" />
    </svg>
  );
}

export function IconClose({ size = 14, className = '', strokeWidth = 2.1 }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path d="M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5" />
    </svg>
  );
}

export function IconArrowLeft({ size = 15, className = '', strokeWidth = 2 }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path d="M18 12H6M6 12L11 7M6 12L11 17" />
    </svg>
  );
}

export function IconArrowRight({ size = 15, className = '', strokeWidth = 2 }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path d="M6 12H18M18 12L13 7M18 12L13 17" />
    </svg>
  );
}

export function IconArrowDown({ size = 15, className = '', strokeWidth = 2 }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path d="M12 6V18M12 18L7 13M12 18L17 13" />
    </svg>
  );
}

export function IconChevronDown({ size = 14, className = '', strokeWidth = 2 }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path d="M6 9.5L12 15.5L18 9.5" />
    </svg>
  );
}

// ====================================================
// STUDY, SYLLABUS & WORKSPACE ICONS
// ====================================================

export function IconBookOpen({ size = 16, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path
        d="M2.8 6.2C2.8 5.2 3.6 4.5 4.6 4.6C7.3 4.8 10 5.6 12 7.2C14 5.6 16.7 4.8 19.4 4.6C20.4 4.5 21.2 5.2 21.2 6.2V17.4C21.2 18.3 20.5 19 19.6 19.1C16.8 19.3 14.1 20 12 21.2C9.9 20 7.2 19.3 4.4 19.1C3.5 19 2.8 18.3 2.8 17.4V6.2Z"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.12 : 0}
      />
      <path d="M12 7.2V21.2" />
    </svg>
  );
}

export function IconClipboardCheck({ size = 16, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <rect
        x="4.5"
        y="4.5"
        width="15"
        height="16.5"
        rx="2.6"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.12 : 0}
      />
      <path d="M8.8 4.5C8.8 3.5 9.6 2.8 10.6 2.8H13.4C14.4 2.8 15.2 3.5 15.2 4.5V5.5C15.2 6.1 14.7 6.5 14.1 6.5H9.9C9.3 6.5 8.8 6.1 8.8 5.5V4.5Z" />
      <path d="M8.8 13L11.1 15.3L15.6 10.6" />
    </svg>
  );
}

export function IconNote({ size = 16, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path
        d="M5 4.2C5 3.4 5.6 2.8 6.4 2.8H17.6C18.4 2.8 19 3.4 19 4.2V16L14.5 20.8H6.4C5.6 20.8 5 20.2 5 19.4V4.2Z"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.12 : 0}
      />
      <path d="M14.5 20.8V16.8C14.5 16.2 15 15.8 15.6 15.8H19" />
      <path d="M8.5 8.2H15.5M8.5 11.8H15.5M8.5 15.4H12" />
    </svg>
  );
}

export function IconPin({ size = 14, className = '', strokeWidth = 1.85, duotone = false }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path
        d="M9 4H15L14 10L17 13V14.5H7V13L10 10L9 4Z"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.2 : 0}
      />
      <path d="M12 14.5V20.5" />
    </svg>
  );
}

export function IconTrash({ size = 14, className = '', strokeWidth = 1.85 }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path d="M4.5 7H19.5" />
      <path d="M9.5 7V4.5H14.5V7" />
      <path d="M6.5 7L7.5 19.2C7.6 19.9 8.1 20.5 8.8 20.5H15.2C15.9 20.5 16.4 19.9 16.5 19.2L17.5 7" />
      <path d="M10 10.5V16.5M14 10.5V16.5" />
    </svg>
  );
}

// ====================================================
// EXAM & ENERGY SELECTOR ICONS
// ====================================================

export function IconLayers({ size = 17, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path
        d="M12 3.5L3.5 8L12 12.5L20.5 8L12 3.5Z"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.18 : 0}
      />
      <path d="M3.5 12.5L12 17L20.5 12.5" />
      <path d="M3.5 17L12 21.2L20.5 17" />
    </svg>
  );
}

export function IconLandmark({ size = 17, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path
        d="M3.5 9.2L12 3.8L20.5 9.2H3.5Z"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.18 : 0}
      />
      <path d="M6 9.5V17.5M10 9.5V17.5M14 9.5V17.5M18 9.5V17.5" />
      <path d="M3.5 20.2H20.5" />
      <path d="M4.8 17.5H19.2" />
    </svg>
  );
}

export function IconBank({ size = 17, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <rect
        x="4.5"
        y="5"
        width="15"
        height="15"
        rx="2.6"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.14 : 0}
      />
      <circle cx="12" cy="12.5" r="3.4" />
      <circle cx="12" cy="12.5" r="1" fill="currentColor" stroke="none" />
      <path d="M7.5 12.5H8.5M15.5 12.5H16.5" />
    </svg>
  );
}

export function IconChip({ size = 17, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <rect
        x="6.2"
        y="6.2"
        width="11.6"
        height="11.6"
        rx="2.4"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.16 : 0}
      />
      <rect x="9.8" y="9.8" width="4.4" height="4.4" rx="1" />
      <path d="M9.5 3V6M14.5 3V6M9.5 18V21M14.5 18V21M3 9.5H6M3 14.5H6M18 9.5H21M18 14.5H21" />
    </svg>
  );
}

export function IconGraduationCap({ size = 17, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path
        d="M2.5 9.5L12 4.8L21.5 9.5L12 14.2L2.5 9.5Z"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.18 : 0}
      />
      <path d="M6.2 11.4V16.4C6.2 17.8 8.8 19.2 12 19.2C15.2 19.2 17.8 17.8 17.8 16.4V11.4" />
      <path d="M20.2 10.2V15.5" />
    </svg>
  );
}

export function IconMoon({ size = 20, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path
        d="M19.2 14.1A7.6 7.6 0 0 1 9.9 4.8C9.9 4.4 9.9 4 10 3.7A8 8 0 1 0 20.3 14C20 14.1 19.6 14.1 19.2 14.1Z"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.18 : 0}
      />
      <path d="M17.5 4.8V7.2M16.3 6H18.7" />
    </svg>
  );
}

export function IconSun({ size = 20, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <circle
        cx="12"
        cy="12"
        r="4.2"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.2 : 0}
      />
      <path d="M12 2.8V4.8M12 19.2V21.2M4.8 12H2.8M21.2 12H19.2M5.5 5.5L6.9 6.9M17.1 17.1L18.5 18.5M18.5 5.5L17.1 6.9M6.9 17.1L5.5 18.5" />
    </svg>
  );
}

export function ExamIcon({ exam, size = 16, className = '' }: { exam: ExamCategory; size?: number; className?: string }) {
  switch (exam) {
    case 'all':
      return <IconLayers size={size} className={className} />;
    case 'ssc_cgl':
      return <IconLandmark size={size} className={className} />;
    case 'banking':
      return <IconBank size={size} className={className} />;
    case 'gate':
      return <IconChip size={size} className={className} />;
    case 'semester':
      return <IconGraduationCap size={size} className={className} />;
  }
}

export function EnergyIcon({ energy, size = 20, className = '' }: { energy: EnergyLevel; size?: number; className?: string }) {
  switch (energy) {
    case 'tired':
      return <IconMoon size={size} className={className} />;
    case 'neutral':
      return <IconSun size={size} className={className} />;
    case 'sharp':
      return <IconBolt size={size} className={className} />;
  }
}

// ====================================================
// ACCOUNT, AUTHENTICATION, DAILY SYNC & TEST PORTAL
// ====================================================

export function IconUser({ size = 16, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <circle
        cx="12"
        cy="8.2"
        r="3.6"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.16 : 0}
      />
      <path d="M5 19.8C5.6 16.4 8.5 14.5 12 14.5C15.5 14.5 18.4 16.4 19 19.8" />
    </svg>
  );
}

export function IconMail({ size = 16, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <rect
        x="3.2"
        y="5.2"
        width="17.6"
        height="13.6"
        rx="2.6"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.14 : 0}
      />
      <path d="M4.2 6.8L12 12.6L19.8 6.8" />
    </svg>
  );
}

export function IconLock({ size = 16, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <rect
        x="5"
        y="10.4"
        width="14"
        height="9.8"
        rx="2.4"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.15 : 0}
      />
      <path d="M8.2 10.4V7.6C8.2 5.4 9.9 3.8 12 3.8C14.1 3.8 15.8 5.4 15.8 7.6V10.4" />
      <circle cx="12" cy="15.2" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconLogOut({ size = 15, className = '', strokeWidth = 1.9 }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path d="M9.5 4.5H6C4.9 4.5 4 5.4 4 6.5V17.5C4 18.6 4.9 19.5 6 19.5H9.5" />
      <path d="M15.5 16L19.5 12L15.5 8" />
      <path d="M19.2 12H9.5" />
    </svg>
  );
}

export function IconRefresh({ size = 15, className = '', strokeWidth = 1.9 }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path d="M19.5 12A7.5 7.5 0 1 1 17.3 6.7" />
      <path d="M19.8 4.2V7.8H16.2" />
    </svg>
  );
}

export function IconExternal({ size = 15, className = '', strokeWidth = 1.9 }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path d="M14 4.5H19.5V10" />
      <path d="M10.5 13.5L19.5 4.5" />
      <path d="M18.5 13.8V17.8C18.5 18.9 17.6 19.8 16.5 19.8H6.2C5.1 19.8 4.2 18.9 4.2 17.8V7.5C4.2 6.4 5.1 5.5 6.2 5.5H10.2" />
    </svg>
  );
}

export function IconSparkles({ size = 16, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path
        d="M12 3.2L13.9 8.7L19.4 10.6L13.9 12.5L12 18L10.1 12.5L4.6 10.6L10.1 8.7L12 3.2Z"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.18 : 0}
      />
      <path d="M18.5 16.2V19.6M16.8 17.9H20.2" />
    </svg>
  );
}

export function IconSearch({ size = 15, className = '', strokeWidth = 1.85, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <circle
        cx="10.8"
        cy="10.8"
        r="6.6"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.1 : 0}
      />
      <path d="M15.8 15.8L20 20" />
    </svg>
  );
}

export function IconVolumeOn({ size = 14, className = '', strokeWidth = 1.9, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path
        d="M11 5.5L6.5 9.2H3.8V14.8H6.5L11 18.5V5.5Z"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.18 : 0}
      />
      <path d="M14.8 9.2C15.9 10.1 16.5 11.4 16.5 12C16.5 12.6 15.9 13.9 14.8 14.8" />
      <path d="M17.6 6.8C19.3 8.2 20.2 10 20.2 12C20.2 14 19.3 15.8 17.6 17.2" />
    </svg>
  );
}

export function IconVolumeOff({ size = 14, className = '', strokeWidth = 1.9, duotone = true }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path
        d="M11 5.5L6.5 9.2H3.8V14.8H6.5L11 18.5V5.5Z"
        fill={duotone ? 'currentColor' : 'none'}
        fillOpacity={duotone ? 0.15 : 0}
      />
      <path d="M15.5 9.5L20 14.5M20 9.5L15.5 14.5" />
    </svg>
  );
}

export function IconExpand({ size = 15, className = '', strokeWidth = 1.9 }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path d="M15 4.2H19.8V9" />
      <path d="M9 19.8H4.2V15" />
      <path d="M19.5 4.5L14 10" />
      <path d="M4.5 19.5L10 14" />
    </svg>
  );
}

export function IconCollapse({ size = 15, className = '', strokeWidth = 1.9 }: IconProps) {
  return (
    <svg {...baseProps(size, strokeWidth, className)}>
      <path d="M4.5 9.5H9.5V4.5" />
      <path d="M19.5 14.5H14.5V19.5" />
      <path d="M9.2 9.2L4.2 4.2" />
      <path d="M14.8 14.8L19.8 19.8" />
    </svg>
  );
}
