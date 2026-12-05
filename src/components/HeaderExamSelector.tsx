'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ExamCategory } from '../types';
import { EXAM_CATEGORIES, EXAM_STAGES } from '../lib/engine';
import { ExamIcon, IconChevronDown, IconCheck } from './Icons';

interface HeaderExamSelectorProps {
  exam: ExamCategory;
  stage: string;
  onExamChange: (exam: ExamCategory) => void;
  onStageChange: (stage: string) => void;
  summaryText?: string;
}

export default function HeaderExamSelector({
  exam,
  stage,
  onExamChange,
  onStageChange,
  summaryText,
}: HeaderExamSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const selectedExam = EXAM_CATEGORIES.find(c => c.id === exam);
  const stageOptions = EXAM_STAGES[exam] || EXAM_STAGES.all;
  const selectedStage = stageOptions.find(s => s.id === stage) || stageOptions[0];

  const compactStageLabel =
    selectedStage && selectedStage.id !== 'all'
      ? selectedStage.label.replace(/\s*\(.*?\)\s*/g, '').trim()
      : null;

  return (
    <div ref={containerRef} className="relative">
      {/* Compact Header Trigger Pill */}
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        aria-expanded={isOpen}
        aria-label="Select exam and stage"
        title="Click to switch Target Exam & Stage"
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--surface)] border shadow-md backdrop-blur-sm text-xs font-semibold transition-smooth cursor-pointer active:scale-[0.97] ${
          isOpen
            ? 'border-[var(--sage)] text-[var(--sage)] ring-2 ring-[var(--sage-soft)]'
            : 'border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--sage)]'
        }`}
      >
        <ExamIcon exam={exam} size={13} className="text-[var(--sage)]" />
        <span className="max-w-[140px] sm:max-w-[190px] truncate">
          {selectedExam?.label || 'All Exams'}
          {compactStageLabel && (
            <span className="text-[var(--accent)] font-bold"> · {compactStageLabel}</span>
          )}
        </span>
        <IconChevronDown
          size={12}
          className={`text-[var(--text-tertiary)] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Expandable Popover Panel */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Exam and stage switcher"
          className="absolute right-0 mt-2 w-[300px] sm:w-[340px] rounded-2xl border border-[var(--border)] shadow-2xl p-3.5 animate-[fadeUp_0.16s_ease-out]"
          style={{
            backgroundColor: 'var(--surface)',
            backdropFilter: 'blur(24px) saturate(150%)',
            WebkitBackdropFilter: 'blur(24px) saturate(150%)',
          }}
        >
          <div className="mb-3">
            <span className="block text-[10px] font-bold uppercase tracking-widest text-[var(--text-tertiary)] mb-1.5">
              Target Exam
            </span>
            <div className="flex flex-wrap gap-1.5">
              {EXAM_CATEGORIES.map(cat => {
                const active = cat.id === exam;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      onExamChange(cat.id);
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-smooth cursor-pointer ${
                      active
                        ? 'bg-[var(--sage)] text-white border-[var(--sage)] shadow-2xs'
                        : 'bg-[var(--surface-raised)] border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--sage)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <ExamIcon exam={cat.id} size={12} className={active ? 'text-white' : 'text-[var(--sage)]'} />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2.5 border-t border-[var(--border-subtle)] mb-2.5">
            <span className="block text-[10px] font-bold uppercase tracking-widest text-[var(--text-tertiary)] mb-1.5">
              Exam Stage
            </span>
            <div className="flex flex-wrap gap-1.5">
              {stageOptions.map(st => {
                const active = st.id === stage;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      onStageChange(st.id);
                      setIsOpen(false);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-smooth cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)] text-white shadow-2xs'
                        : 'bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {active && <IconCheck size={10} strokeWidth={2.8} />}
                    <span>{st.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {summaryText && (
            <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-[10px] text-[var(--text-tertiary)]">
              <span>{summaryText}</span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="font-bold text-[var(--sage)] hover:underline cursor-pointer"
              >
                Done
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
