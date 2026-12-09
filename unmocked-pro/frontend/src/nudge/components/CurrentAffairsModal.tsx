'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CurrentAffairItem, ExamCategory, FocusTopic } from '../types';
import { DailyPackSummary, getUnmockedTestUrl } from '../lib/engine';
import {
  IconArrowLeft,
  IconArrowRight,
  IconBookOpen,
  IconCheck,
  IconClose,
  IconExternal,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconTimer,
} from './Icons';

interface CurrentAffairsModalProps {
  isOpen: boolean;
  onClose: () => void;
  pack: DailyPackSummary | null;
  availableDates?: string[];
  selectedDate?: string;
  onSelectDate?: (date: string) => void;
  onSyncSheet?: () => Promise<void>;
  isSyncing?: boolean;
  focusTopics: FocusTopic[];
  onToggleRead: (topicId: string, problemId: string) => void;
  onAddToAgenda: (title: string, estimatedMinutes: number) => void;
  onPinTimer: (topicLabel: string) => void;
  exam: ExamCategory;
  stage: string;
}

export default function CurrentAffairsModal({
  isOpen,
  onClose,
  pack,
  availableDates = [],
  selectedDate = '',
  onSelectDate,
  onSyncSheet,
  isSyncing = false,
  focusTopics,
  onToggleRead,
  onAddToAgenda,
  onPinTimer,
  exam,
  stage,
}: CurrentAffairsModalProps) {
  const [selectedType, setSelectedType] = useState<string>('all');
  const [query, setQuery] = useState<string>('');
  const [pageIndex, setPageIndex] = useState<number>(0);
  const [localDoneIds, setLocalDoneIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setSelectedType('all');
    setQuery('');
    setPageIndex(0);
  }, [pack?.packDate, pack?.examName]);

  useEffect(() => {
    setPageIndex(0);
  }, [selectedType, query]);

  const items: CurrentAffairItem[] = useMemo(() => pack?.currentAffairs || [], [pack]);

  const matchedFocusTopic = useMemo(() => {
    if (!pack) return null;
    return (
      focusTopics.find(
        ft =>
          ft.id.startsWith(`daily_focus_${pack.packDate}_${pack.examCategory}`) ||
          ft.topicId === `daily_${pack.examCategory}_${pack.packDate}`
      ) || null
    );
  }, [focusTopics, pack]);

  const doneSet = useMemo(() => {
    const done = new Set<string>();
    if (matchedFocusTopic) {
      for (const pt of matchedFocusTopic.problemTypes || []) {
        if (pt.isStriked || pt.status === 'mastered') {
          done.add(pt.id);
        }
      }
    }
    for (const [id, val] of Object.entries(localDoneIds)) {
      if (val) done.add(id);
    }
    return done;
  }, [matchedFocusTopic, localDoneIds]);

  const typesList = useMemo(() => {
    const seen = new Map<string, number>();
    for (const item of items) {
      const t = item.type || 'Current Affairs';
      seen.set(t, (seen.get(t) || 0) + 1);
    }
    return Array.from(seen.entries()).map(([type, count]) => ({ type, count }));
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(item => {
      if (selectedType !== 'all' && item.type !== selectedType) return false;
      if (!q) return true;
      return (
        item.headline.toLowerCase().includes(q) ||
        item.paragraph.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q) ||
        (item.examHook || '').toLowerCase().includes(q)
      );
    });
  }, [items, selectedType, query]);

  const safePageIndex =
    filteredItems.length > 0 ? Math.min(pageIndex, filteredItems.length - 1) : 0;
  const currentItem = filteredItems[safePageIndex] || null;

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft') {
        setPageIndex(prev => Math.max(0, prev - 1));
      } else if (e.key === 'ArrowRight') {
        setPageIndex(prev => Math.min(Math.max(0, filteredItems.length - 1), prev + 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, filteredItems.length]);

  if (!isOpen || !pack) return null;

  const handleToggleItemDone = (itemId: string) => {
    if (matchedFocusTopic) {
      onToggleRead(matchedFocusTopic.topicId, itemId);
    } else {
      setLocalDoneIds(prev => ({ ...prev, [itemId]: !prev[itemId] }));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/45 backdrop-blur-sm animate-[fadeUp_0.18s_ease-out]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="Daily Current Affairs Digest"
        onClick={e => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[88dvh] flex flex-col rounded-3xl bg-[var(--surface-raised)] border border-[var(--border)] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--border)] bg-[var(--surface)] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[var(--sage-soft)] text-[var(--sage)] border border-[var(--sage-border)]">
                <IconBookOpen size={12} />
                <span>Current Affairs</span>
              </span>
              {availableDates.length > 0 ? (
                <select
                  aria-label="Select Current Affairs Date"
                  value={selectedDate || pack.packDate || availableDates[0]}
                  onChange={e => onSelectDate?.(e.target.value)}
                  className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-lg bg-[var(--surface-raised)] text-[var(--text-primary)] border border-[var(--border)] focus:outline-none focus:border-[var(--sage)] cursor-pointer"
                >
                  {availableDates.map(d => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-[11px] font-mono font-bold text-[var(--sage)]">
                  {pack.packDate}
                </span>
              )}
              {onSyncSheet && (
                <button
                  type="button"
                  onClick={() => onSyncSheet()}
                  disabled={isSyncing}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] text-[11px] font-bold text-[var(--text-secondary)] hover:text-[var(--sage)] hover:border-[var(--sage)] transition-smooth cursor-pointer disabled:opacity-60"
                  title="Pull latest dates from Google Sheet"
                >
                  <IconRefresh size={11} className={isSyncing ? 'animate-spin' : ''} />
                  <span>{isSyncing ? 'Syncing' : 'Pull Sheet'}</span>
                </button>
              )}
              <span className="text-[11px] font-mono text-[var(--text-tertiary)]">
                {doneSet.size}/{items.length} reviewed
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-[var(--text-primary)] leading-snug">
              {pack.mainTopic || 'Daily Current Affairs Digest'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Current Affairs digest"
            className="p-2 rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--sage)] transition-smooth cursor-pointer"
          >
            <IconClose size={16} />
          </button>
        </div>

        {/* Search + Category Pills */}
        <div className="px-5 py-3 border-b border-[var(--border-subtle)] bg-[var(--surface-raised)] space-y-2.5">
          <div className="relative">
            <IconSearch
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]"
            />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search schemes, RBI rates, appointments, indices, places..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--sage)]"
            />
          </div>

          {typesList.length > 1 && (
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              <button
                type="button"
                onClick={() => setSelectedType('all')}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-smooth cursor-pointer ${
                  selectedType === 'all'
                    ? 'bg-[var(--sage)] text-white border-[var(--sage)]'
                    : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--sage)]'
                }`}
              >
                All ({items.length})
              </button>
              {typesList.map(({ type, count }) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSelectedType(type)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-smooth cursor-pointer ${
                    selectedType === type
                      ? 'bg-[var(--sage)] text-white border-[var(--sage)]'
                      : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--sage)]'
                  }`}
                >
                  {type} ({count})
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Single-Page Current Affair View */}
        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col justify-between">
          {!currentItem ? (
            <div className="text-center py-12 text-xs sm:text-sm text-[var(--text-tertiary)]">
              No Current Affairs briefs match your current filter.
            </div>
          ) : (
            (() => {
              const isDone = doneSet.has(currentItem.id);
              return (
                <article
                  key={currentItem.id}
                  className={`p-5 sm:p-6 rounded-2xl border transition-smooth flex flex-col justify-between gap-4 ${
                    isDone
                      ? 'bg-[var(--surface)]/85 border-[var(--sage-border)]'
                      : 'bg-[var(--surface)] border-[var(--border)] shadow-sm'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[var(--accent-muted)] text-[var(--accent)]">
                            {currentItem.type}
                          </span>
                          <span className="text-[11px] font-mono font-bold text-[var(--text-tertiary)]">
                            Page {safePageIndex + 1} of {filteredItems.length}
                          </span>
                        </div>
                        <h3
                          className={`text-base sm:text-lg font-extrabold leading-snug ${
                            isDone ? 'line-through text-[var(--text-secondary)]' : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {currentItem.headline}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleItemDone(currentItem.id)}
                        title={isDone ? 'Mark unread' : 'Mark reviewed'}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-smooth cursor-pointer flex-shrink-0 ${
                          isDone
                            ? 'bg-[var(--sage)] text-white border-[var(--sage)]'
                            : 'bg-[var(--surface-raised)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--sage)] hover:text-[var(--sage)]'
                        }`}
                      >
                        <IconCheck size={12} />
                        <span>{isDone ? 'Reviewed' : 'Mark Read'}</span>
                      </button>
                    </div>

                    <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)] mb-4">
                      {currentItem.paragraph}
                    </p>

                    {currentItem.examHook && (
                      <div className="px-3.5 py-2.5 rounded-xl bg-[var(--sage-soft)] border border-[var(--sage-border)] text-xs text-[var(--text-primary)] leading-relaxed">
                        <strong className="text-[var(--sage)] uppercase tracking-wider text-[10px] mr-1.5">
                          Exam Hook:
                        </strong>
                        <span>{currentItem.examHook}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-[var(--border-subtle)]">
                    <button
                      type="button"
                      onClick={() => onAddToAgenda(`CA (${currentItem.type}): ${currentItem.headline}`, 15)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--sage)] hover:border-[var(--sage)] transition-smooth cursor-pointer"
                    >
                      <IconPlus size={12} />
                      <span>Agenda</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onPinTimer(`${currentItem.type}: ${currentItem.headline}`);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--sage)] hover:border-[var(--sage)] transition-smooth cursor-pointer"
                    >
                      <IconTimer size={12} />
                      <span>Pin to Timer</span>
                    </button>

                    <a
                      href={getUnmockedTestUrl(exam, currentItem.type, currentItem.headline, stage)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] text-[11px] font-semibold text-[var(--sage)] hover:border-[var(--sage)] transition-smooth"
                    >
                      <span>Drill in UnMocked</span>
                      <IconExternal size={11} />
                    </a>
                  </div>
                </article>
              );
            })()
          )}
        </div>

        {/* Page Navigation Footer */}
        {filteredItems.length > 0 && (
          <div className="px-5 py-3 border-t border-[var(--border)] bg-[var(--surface)] flex items-center justify-between gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setPageIndex(prev => Math.max(0, prev - 1))}
              disabled={safePageIndex === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-xs font-bold text-[var(--text-primary)] hover:border-[var(--sage)] hover:text-[var(--sage)] transition-smooth cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <IconArrowLeft size={14} />
              <span>Prev</span>
            </button>

            <div className="flex items-center justify-center gap-1 flex-wrap">
              {filteredItems.map((it, idx) => {
                const isActive = idx === safePageIndex;
                const isReviewed = doneSet.has(it.id);
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => setPageIndex(idx)}
                    aria-label={`Current Affair Page ${idx + 1}`}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-7 h-7 rounded-lg text-[11px] font-mono font-bold border transition-smooth cursor-pointer ${
                      isActive
                        ? 'bg-[var(--sage)] text-white border-[var(--sage)] shadow-sm'
                        : isReviewed
                        ? 'bg-[var(--sage-soft)] text-[var(--sage)] border-[var(--sage-border)] hover:border-[var(--sage)]'
                        : 'bg-[var(--surface-raised)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--sage)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setPageIndex(prev => Math.min(filteredItems.length - 1, prev + 1))}
              disabled={safePageIndex >= filteredItems.length - 1}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--sage)] text-white text-xs font-bold hover:opacity-95 transition-smooth cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span>Next</span>
              <IconArrowRight size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
