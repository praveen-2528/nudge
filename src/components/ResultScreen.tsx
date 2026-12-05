'use client';

import React, { useEffect } from 'react';
import { ExamCategory, RecallRating } from '../types';
import { getUnmockedTestUrl, syncWeakTopicToFocus } from '../lib/engine';
import NudgeLogo from './NudgeLogo';
import {
  IconTarget,
  IconBolt,
  IconFlame,
  IconStatusDone,
  IconStatusHalf,
  IconStatusOpen,
  IconArrowRight,
  IconArrowLeft,
  IconExternal,
} from './Icons';

interface SessionResult {
  questionId: string;
  topicId: string;
  prompt: string;
  rating: RecallRating;
  timeSpentSec: number;
}

interface ResultScreenProps {
  results: SessionResult[];
  totalTimeSec: number;
  exam?: ExamCategory;
  stage?: string;
  recommendation: {
    topicId?: string;
    topicName: string;
    subjectName: string;
    reason: string;
  } | null;
  onOpenStudyHub: (prefillTopic?: string) => void;
  onGoHome: () => void;
  stats: {
    streakDays: number;
    lastSessionDate: string | null;
    totalSessionsCompleted: number;
    totalQuestionsSolved: number;
  };
}

export default function ResultScreen({
  results,
  totalTimeSec,
  exam = 'all',
  stage = 'all',
  recommendation,
  onOpenStudyHub,
  onGoHome,
  stats,
}: ResultScreenProps) {
  // Sync weak topic to the focus list so it's prioritized today
  useEffect(() => {
    if (recommendation) {
      syncWeakTopicToFocus({
        topicId: recommendation.topicId || 'weak_' + Date.now(),
        topicName: recommendation.topicName,
        subjectName: recommendation.subjectName,
        reason: recommendation.reason,
      });
    }
  }, [recommendation]);

  const gotIt = results.filter(r => r.rating === 'got_it').length;
  const unsure = results.filter(r => r.rating === 'unsure').length;
  const missed = results.filter(r => r.rating === 'missed').length;

  const minutes = Math.floor(totalTimeSec / 60);
  const seconds = totalTimeSec % 60;
  const timeDisplay = minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;

  const ratingIcon = (rating: RecallRating) => {
    switch (rating) {
      case 'got_it': return <IconStatusDone size={15} />;
      case 'unsure': return <IconStatusHalf size={15} />;
      case 'missed': return <IconStatusOpen size={15} />;
    }
  };

  const ratingColor = (rating: RecallRating) => {
    switch (rating) {
      case 'got_it': return 'text-[var(--success)]';
      case 'unsure': return 'text-[var(--warn)]';
      case 'missed': return 'text-[var(--danger)]';
    }
  };

  return (
    <div className="flex-1 flex flex-col max-w-lg mx-auto w-full px-5 py-8">
      {/* Brand bar */}
      <div className="mb-4">
        <NudgeLogo size={26} />
      </div>

      {/* Header */}
      <div className="text-center mb-8">
        <div
          className={`w-12 h-12 rounded-2xl mx-auto mb-3 flex items-center justify-center border ${
            missed === 0
              ? 'bg-[var(--sage-muted)] border-[var(--sage-border)] text-[var(--sage)]'
              : 'bg-[var(--accent-muted)] border-[var(--accent-border)] text-[var(--accent)]'
          }`}
        >
          {missed === 0 ? <IconTarget size={24} /> : <IconBolt size={24} />}
        </div>
        <h2 className="text-3xl font-black tracking-tight text-[var(--text-primary)] mb-2 leading-tight">
          {missed === 0 ? 'Flawless!' : 'Warm-Up Complete'}
        </h2>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          {results.length} questions · {timeDisplay} · Brain is active.
        </p>
      </div>

      {/* Score summary */}
      <div className="grid grid-cols-3 gap-2 mb-6">
        <div className="flex flex-col items-center py-3 rounded-xl bg-[var(--success-muted)]">
          <span className="text-lg font-bold text-[var(--success)] tabular-nums">{gotIt}</span>
          <span className="text-xs text-[var(--text-secondary)] mt-0.5">Got it</span>
        </div>
        <div className="flex flex-col items-center py-3 rounded-xl bg-[var(--warn-muted)]">
          <span className="text-lg font-bold text-[var(--warn)] tabular-nums">{unsure}</span>
          <span className="text-xs text-[var(--text-secondary)] mt-0.5">Unsure</span>
        </div>
        <div className="flex flex-col items-center py-3 rounded-xl bg-[var(--danger-muted)]">
          <span className="text-lg font-bold text-[var(--danger)] tabular-nums">{missed}</span>
          <span className="text-xs text-[var(--text-secondary)] mt-0.5">Missed</span>
        </div>
      </div>

      {/* Question breakdown */}
      <div className="space-y-1.5 mb-8">
        {results.map((r) => (
          <div
            key={r.questionId}
            className="flex items-start gap-3 py-2.5 px-3 rounded-xl bg-[var(--surface-raised)] border border-[var(--border-subtle)]"
          >
            <span className={`mt-0.5 ${ratingColor(r.rating)}`}>
              {ratingIcon(r.rating)}
            </span>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed flex-1 line-clamp-2">
              {r.prompt}
            </p>
            <span className="text-xs text-[var(--text-tertiary)] tabular-nums whitespace-nowrap mt-0.5 font-mono">
              {r.timeSpentSec}s
            </span>
          </div>
        ))}
      </div>

      {/* Recommendation card */}
      {recommendation && (
        <div className="rounded-2xl bg-[var(--surface-glass-strong)] backdrop-blur-[3px] border-2 border-[var(--accent)] p-5 mb-6 shadow-lg">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-muted)] text-[var(--accent)] flex items-center justify-center flex-shrink-0 mt-0.5">
              <IconTarget size={19} />
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent)] block mb-1">
                Direct Study Target Identified
              </span>
              <p className="text-base font-bold text-[var(--text-primary)] mb-0.5">
                {recommendation.topicName}
              </p>
              <p className="text-xs text-[var(--text-tertiary)] mb-2">
                {recommendation.subjectName}
              </p>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {recommendation.reason}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Streak notice */}
      {stats.streakDays > 0 && (
        <div className="flex items-center justify-center gap-2 mb-6">
          <IconFlame size={17} className="text-[var(--accent)]" />
          <span className="text-sm font-semibold text-[var(--accent)]">
            {stats.streakDays} day streak active
          </span>
        </div>
      )}

      {/* Actions */}
      <div className="mt-auto space-y-2.5">
        <button
          onClick={() => onOpenStudyHub(recommendation?.topicName)}
          className="w-full py-4 rounded-2xl bg-[var(--accent)] text-white font-bold text-sm tracking-tight transition-smooth hover:bg-[var(--accent-hover)] active:scale-[0.97] inline-flex items-center justify-center gap-2 shadow-md"
        >
          <span>
            {recommendation
              ? `Start Day's Study: ${recommendation.topicName}`
              : "Open Daily Study Workspace & Timer"}
          </span>
          <IconArrowRight size={16} />
        </button>

        <a
          href={getUnmockedTestUrl(exam, recommendation?.topicName, undefined, stage, recommendation?.subjectName)}
          className="w-full py-3 rounded-2xl border border-[var(--sage-border)] bg-[var(--sage-soft)] text-[var(--sage)] font-bold text-xs transition-smooth hover:bg-[var(--sage)] hover:text-white active:scale-[0.97] inline-flex items-center justify-center gap-2"
        >
          <span>
            {recommendation
              ? `Take ${recommendation.topicName} Mock Test`
              : 'Open Mock Tests in UnMocked Pro'}
          </span>
          <IconExternal size={14} />
        </a>

        <button
          onClick={() => onOpenStudyHub()}
          className="w-full py-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-glass)] text-[var(--text-secondary)] font-medium text-xs transition-smooth hover:bg-[var(--surface)] hover:text-[var(--text-primary)] active:scale-[0.97]"
        >
          View All Topics & Problem Types Focus List
        </button>

        <button
          onClick={onGoHome}
          className="w-full py-2.5 text-[var(--text-tertiary)] font-medium text-xs transition-smooth hover:text-[var(--text-secondary)] inline-flex items-center justify-center gap-1.5"
        >
          <IconArrowLeft size={13} />
          <span>Back to Nudge Home</span>
        </button>
      </div>
    </div>
  );
}
