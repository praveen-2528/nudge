'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Question, RecallRating } from '../types';
import { getTopics, getDailyPacks } from '../lib/engine';
import { IconBolt, IconArrowDown, IconCheck, IconClose } from './Icons';
import { NudgeLogoMark } from './NudgeLogo';

interface QuestionCardProps {
  question: Question;
  questionNumber: number;
  totalQuestions: number;
  onRate: (rating: RecallRating) => void;
  isDistantRecall: boolean;
}

export default function QuestionCard({
  question,
  questionNumber,
  totalQuestions,
  onRate,
  isDistantRecall,
}: QuestionCardProps) {
  const [revealed, setRevealed] = useState(false);
  const [entering, setEntering] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const topics = getTopics();
  const topic = topics.find(t => t.id === question.topicId);
  const dailyPack = !topic && question.topicId.startsWith('daily_')
    ? getDailyPacks().find(
        p =>
          question.topicId === `daily_${p.examCategory}_${p.packDate}` ||
          question.topicId.startsWith(`daily_${p.examCategory}_${p.packDate}_`)
      )
    : undefined;
  const subjectLabel = question.subjectName || topic?.subjectName || dailyPack?.subjectName || dailyPack?.examName || 'General';
  const topicLabel = question.topicName || topic?.topicName || dailyPack?.mainTopic || '';
  const progress = (questionNumber / totalQuestions) * 100;

  // Handle card entrance animation
  useEffect(() => {
    setRevealed(false);
    setIsSubmitting(false);
    setEntering(true);
    if (cardRef.current) {
      cardRef.current.style.opacity = '';
      cardRef.current.style.transform = '';
    }
    const timer = setTimeout(() => setEntering(false), 50);
    return () => clearTimeout(timer);
  }, [question.id]);

  const handleRate = (rating: RecallRating) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    // Brief exit before transition
    if (cardRef.current) {
      cardRef.current.style.opacity = '0';
      cardRef.current.style.transform = 'translateY(-8px)';
    }
    setTimeout(() => onRate(rating), 180);
  };

  return (
    <div className="flex-1 flex flex-col max-w-lg mx-auto w-full">
      {/* Progress bar + Nudge compact brand mark */}
      <div className="px-5 pt-5 pb-3">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2">
            <NudgeLogoMark size={22} />
            <span className="text-xs font-bold text-[var(--text-primary)] tracking-tight">Nudge</span>
            <span className="text-[var(--border)]">/</span>
            <span className="text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
              Question {questionNumber} <span className="text-[var(--text-tertiary)] font-normal">of {totalQuestions}</span>
            </span>
          </div>
          {isDistantRecall && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] bg-[var(--accent-muted)] px-2.5 py-0.5 rounded-full">
              <IconBolt size={12} />
              <span>Memory flashback</span>
            </span>
          )}
        </div>
        {/* Thicker, more visible progress bar */}
        <div className="w-full h-1.5 rounded-full bg-[var(--border)]">
          <div
            className="h-full rounded-full bg-[var(--accent)] transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Card — glass panel over 3D background */}
      <div className="flex-1 flex flex-col px-5 pb-5">
        <div
          ref={cardRef}
          className="flex-1 flex flex-col rounded-2xl bg-[var(--surface-glass-strong)] backdrop-blur-[4px] border border-[var(--border)] overflow-hidden shadow-sm transition-all duration-300 ease-out"
          style={{
            opacity: entering ? 0 : 1,
            transform: entering ? 'translateY(14px)' : 'translateY(0)',
          }}
        >
          {/* Topic label */}
          <div className="px-5 pt-5 pb-0 flex items-center gap-2 flex-wrap">
            <span className="inline-block text-[11px] font-bold tracking-widest uppercase text-[var(--sage)] bg-[var(--sage-muted)] px-2.5 py-1 rounded-md">
              {subjectLabel}
            </span>
            {topicLabel && (
              <span className="text-xs text-[var(--text-tertiary)]">
                {topicLabel}
              </span>
            )}
          </div>

          {/* Question prompt */}
          <div className="flex-1 flex items-center px-5 py-8">
            <p className="text-[1.1rem] font-semibold leading-relaxed text-[var(--text-primary)] whitespace-pre-line">
              {question.prompt}
            </p>
          </div>

          {/* Answer section */}
          {!revealed ? (
            <div className="px-5 pb-5">
              <button
                onClick={() => setRevealed(true)}
                className="w-full py-3.5 rounded-xl border-2 border-dashed border-[var(--border)] text-[var(--text-secondary)] text-sm font-semibold transition-smooth hover:bg-[var(--sage-muted)] hover:text-[var(--sage)] hover:border-[var(--sage)] active:scale-[0.98] inline-flex items-center justify-center gap-2"
              >
                <span>Reveal answer</span>
                <IconArrowDown size={15} />
              </button>
            </div>
          ) : (
            <div className="px-5 pb-5 space-y-4">
              {/* Answer — slides in */}
              <div className="p-4 rounded-xl bg-[var(--surface-raised-soft)] border border-[var(--border-subtle)] animate-[slideDown_0.25s_ease-out]">
                <p className="text-sm font-bold text-[var(--text-primary)] mb-1.5">
                  {question.answer}
                </p>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {question.explanation}
                </p>
                {question.quickTrick && (
                  <div className="mt-3 pt-3 border-t border-[var(--border-subtle)]">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent)] mb-0.5 inline-flex items-center gap-1.5">
                      <IconBolt size={12} />
                      <span>Speed trick</span>
                    </p>
                    <p className="text-sm text-[var(--text-secondary)] mt-0.5">
                      {question.quickTrick}
                    </p>
                  </div>
                )}
              </div>

              {/* Rating buttons — with strong tactile press */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleRate('got_it')}
                  className="flex flex-col items-center gap-1.5 py-3.5 rounded-xl bg-[var(--success-muted)] border-2 border-transparent text-[var(--success)] transition-smooth hover:border-[var(--success)] hover:shadow-sm active:scale-[0.92] disabled:opacity-60"
                >
                  <IconCheck size={20} strokeWidth={2.4} />
                  <span className="text-xs font-bold">Got it</span>
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleRate('unsure')}
                  className="flex flex-col items-center gap-1.5 py-3.5 rounded-xl bg-[var(--warn-muted)] border-2 border-transparent text-[var(--warn)] transition-smooth hover:border-[var(--warn)] hover:shadow-sm active:scale-[0.92] disabled:opacity-60"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity="0.14" />
                    <path d="M12 8.2V12.6" />
                    <circle cx="12" cy="15.8" r="0.9" fill="currentColor" stroke="none" />
                  </svg>
                  <span className="text-xs font-bold">Unsure</span>
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleRate('missed')}
                  className="flex flex-col items-center gap-1.5 py-3.5 rounded-xl bg-[var(--danger-muted)] border-2 border-transparent text-[var(--danger)] transition-smooth hover:border-[var(--danger)] hover:shadow-sm active:scale-[0.92] disabled:opacity-60"
                >
                  <IconClose size={20} strokeWidth={2.4} />
                  <span className="text-xs font-bold">Missed</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
