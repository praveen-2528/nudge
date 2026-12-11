'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CurrentAffairItem, ExamCategory, FocusTopic } from '../types';
import { DailyPackSummary, getCaReadIds, getUnmockedTestUrl, setCaItemRead } from '../lib/engine';
import {
  IconArrowLeft,
  IconArrowRight,
  IconBookOpen,
  IconCheck,
  IconClose,
  IconCollapse,
  IconExpand,
  IconExternal,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconTimer,
} from './Icons';

const ABBREVIATION_ENDINGS = /(?:^|\s)(?:Rs|No|Dr|Mr|Ms|Mrs|St|Prof|vs|etc|i\.e|e\.g|U\.S|U\.K|[A-Z])\.$/i;

function splitIntoReadableParagraphs(text: string): string[] {
  const cleaned = String(text || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];

  const tokens = cleaned.split(' ');
  const sentences: string[] = [];
  let buffer: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const word = tokens[i];
    buffer.push(word);
    const endsSentence = /[.!?]["')\]]*$/.test(word) && !ABBREVIATION_ENDINGS.test(buffer.join(' '));
    const nextWord = tokens[i + 1];
    if (endsSentence && (!nextWord || /^[A-Z0-9“"'(]/.test(nextWord))) {
      sentences.push(buffer.join(' '));
      buffer = [];
    }
  }
  if (buffer.length > 0) {
    sentences.push(buffer.join(' '));
  }

  if (sentences.length <= 1) {
    return sentences;
  }

  const paragraphs: string[] = [];
  for (let i = 0; i < sentences.length; i++) {
    const cur = sentences[i];
    if (paragraphs.length === 0) {
      paragraphs.push(cur);
    } else if (cur.length < 150 && paragraphs[paragraphs.length - 1].length < 220 && paragraphs.length > 1) {
      paragraphs[paragraphs.length - 1] = `${paragraphs[paragraphs.length - 1]} ${cur}`;
    } else {
      paragraphs.push(cur);
    }
  }
  return paragraphs;
}

function estimateReadMinutes(text: string): number {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}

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
  const [localDoneIds, setLocalDoneIds] = useState<Record<string, boolean>>(() => getCaReadIds());
  const [comfortText, setComfortText] = useState<boolean>(false);
  const [isFullScreen, setIsFullScreen] = useState<boolean>(false);
  const [isIndexCollapsed, setIsIndexCollapsed] = useState<boolean>(false);
  const activeNavRef = useRef<HTMLButtonElement | null>(null);
  const readerScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSelectedType('all');
    setQuery('');
    setPageIndex(0);
    setLocalDoneIds(getCaReadIds());
  }, [pack?.packDate, pack?.examName, isOpen]);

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
        if (isFullScreen) {
          setIsFullScreen(false);
        } else {
          onClose();
        }
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        setIsFullScreen(prev => !prev);
      } else if ((e.key === 'i' || e.key === 'I') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        setIsIndexCollapsed(prev => !prev);
      } else if (e.key === 'ArrowLeft') {
        setPageIndex(prev => Math.max(0, prev - 1));
      } else if (e.key === 'ArrowRight') {
        setPageIndex(prev => Math.min(Math.max(0, filteredItems.length - 1), prev + 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isFullScreen, onClose, filteredItems.length]);

  useEffect(() => {
    activeNavRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    if (readerScrollRef.current) {
      readerScrollRef.current.scrollTop = 0;
    }
  }, [safePageIndex, isOpen]);

  if (!isOpen || !pack) return null;

  const markItemDone = (itemId: string, desiredDone: boolean) => {
    const currentlyDone = doneSet.has(itemId);
    if (currentlyDone === desiredDone) return;
    const updated = setCaItemRead(pack.packDate, itemId, desiredDone);
    setLocalDoneIds({ ...updated });
    if (matchedFocusTopic?.problemTypes?.some(pt => pt.id === itemId)) {
      onToggleRead(matchedFocusTopic.topicId, itemId);
    }
  };

  const handleToggleItemDone = (itemId: string) => {
    markItemDone(itemId, !doneSet.has(itemId));
  };

  const handleMarkAndAdvance = () => {
    if (!currentItem) return;
    markItemDone(currentItem.id, true);
    if (safePageIndex < filteredItems.length - 1) {
      setPageIndex(safePageIndex + 1);
    }
  };

  const reviewedPct = items.length > 0 ? Math.round((doneSet.size / items.length) * 100) : 0;
  const paragraphs = currentItem ? splitIntoReadableParagraphs(currentItem.paragraph) : [];
  const readMins = currentItem ? estimateReadMinutes(`${currentItem.paragraph} ${currentItem.examHook || ''}`) : 1;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center animate-[fadeUp_0.18s_ease-out] ${
        isFullScreen ? 'p-0 bg-[var(--surface)]' : 'p-2.5 sm:p-5 bg-black/50 backdrop-blur-sm'
      }`}
      onClick={isFullScreen ? undefined : onClose}
    >
      <div
        role="dialog"
        aria-label="Daily Current Affairs Digest"
        data-fullscreen={isFullScreen ? 'true' : 'false'}
        onClick={e => e.stopPropagation()}
        className={`flex flex-col bg-[var(--surface)] overflow-hidden transition-all duration-200 ${
          isFullScreen
            ? 'w-screen h-[100dvh] max-w-none rounded-none border-0 shadow-none'
            : 'w-full max-w-5xl h-[90dvh] sm:h-[85dvh] rounded-3xl border border-[var(--border)] shadow-2xl'
        }`}
      >
        {/* Editorial Masthead Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-[var(--border)] bg-[var(--surface-raised)]/70 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] px-2.5 py-0.5 rounded-full bg-[var(--sage-soft)] text-[var(--sage)] border border-[var(--sage-border)]">
                <IconBookOpen size={11} />
                <span>Morning Brief</span>
              </span>

              {availableDates.length > 0 ? (
                <select
                  aria-label="Select Current Affairs Date"
                  value={selectedDate || pack.packDate || availableDates[0]}
                  onChange={e => onSelectDate?.(e.target.value)}
                  className="text-xs font-semibold tabular-nums px-2 py-0.5 rounded-lg bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] focus:outline-none focus:border-[var(--sage)] cursor-pointer"
                >
                  {availableDates.map(d => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-[11px] font-semibold tabular-nums text-[var(--sage)]">
                  {pack.packDate}
                </span>
              )}

              {onSyncSheet && (
                <button
                  type="button"
                  onClick={() => onSyncSheet()}
                  disabled={isSyncing}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--sage)] hover:border-[var(--sage)] transition-smooth cursor-pointer disabled:opacity-60"
                  title="Pull latest dates from Google Sheet"
                >
                  <IconRefresh size={11} className={isSyncing ? 'animate-spin' : ''} />
                  <span>{isSyncing ? 'Syncing' : 'Pull Sheet'}</span>
                </button>
              )}

              <div className="hidden sm:flex items-center gap-2 ml-1">
                <div className="w-16 h-1.5 rounded-full bg-[var(--border)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--sage)] transition-all duration-300"
                    style={{ width: `${reviewedPct}%` }}
                  />
                </div>
                <span className="text-[11px] font-medium tabular-nums text-[var(--text-tertiary)]">
                  {doneSet.size}/{items.length} read
                </span>
              </div>
            </div>

            <h2 className="text-sm sm:text-[15px] font-bold text-[var(--text-primary)] truncate">
              {pack.mainTopic || 'Daily Current Affairs Digest'}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => setIsIndexCollapsed(v => !v)}
              aria-label={isIndexCollapsed ? 'Show briefs index' : 'Hide briefs index'}
              title={isIndexCollapsed ? 'Show briefs index (I)' : 'Collapse briefs index (I)'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-smooth cursor-pointer ${
                isIndexCollapsed
                  ? 'bg-[var(--sage-soft)] border-[var(--sage-border)] text-[var(--sage)]'
                  : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--sage)] hover:text-[var(--sage)]'
              }`}
            >
              <IconBookOpen size={13} />
              <span className="hidden sm:inline">{isIndexCollapsed ? 'Show Index' : 'Hide Index'}</span>
            </button>
            <button
              type="button"
              onClick={() => setComfortText(v => !v)}
              title={comfortText ? 'Switch to standard reading size' : 'Increase reading text size'}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-smooth cursor-pointer ${
                comfortText
                  ? 'bg-[var(--sage-soft)] border-[var(--sage-border)] text-[var(--sage)]'
                  : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--sage)]'
              }`}
            >
              Aa
            </button>
            <button
              type="button"
              onClick={() => setIsFullScreen(v => !v)}
              aria-label={isFullScreen ? 'Exit full screen reading mode' : 'Enter full screen reading mode'}
              title={isFullScreen ? 'Exit full screen (F or Esc)' : 'Full screen reading mode (F)'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-smooth cursor-pointer ${
                isFullScreen
                  ? 'bg-[var(--sage)] text-white border-[var(--sage)] shadow-sm'
                  : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--sage)] hover:text-[var(--sage)]'
              }`}
            >
              {isFullScreen ? <IconCollapse size={14} /> : <IconExpand size={14} />}
              <span className="hidden sm:inline">{isFullScreen ? 'Exit Full' : 'Full Screen'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Current Affairs digest"
              className="p-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--sage)] transition-smooth cursor-pointer"
            >
              <IconClose size={16} />
            </button>
          </div>
        </div>

        {/* 2-Column Editorial Reading Desk */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          {/* Collapsible Left Rail: Compact Search + Category Selector + Issue Outline */}
          {!isIndexCollapsed && (
            <aside className="w-full md:w-[290px] lg:w-[310px] border-b md:border-b-0 md:border-r border-[var(--border)] bg-[var(--surface-raised)]/45 flex flex-col min-h-0 flex-shrink-0">
              <div className="p-3 border-b border-[var(--border-subtle)] space-y-2">
                <div className="relative">
                  <IconSearch
                    size={13}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]"
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder="Search briefs, schemes, indices..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--sage)]"
                  />
                </div>

              <div className="flex items-center gap-2">
                {typesList.length > 1 && (
                  <select
                    aria-label="Filter Current Affairs Category"
                    value={selectedType}
                    onChange={e => setSelectedType(e.target.value)}
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[11px] font-semibold text-[var(--text-primary)] focus:outline-none focus:border-[var(--sage)] cursor-pointer truncate"
                  >
                    <option value="all">All Categories ({items.length})</option>
                    {typesList.map(({ type, count }) => (
                      <option key={type} value={type}>
                        {type} ({count})
                      </option>
                    ))}
                  </select>
                )}

                {/* Mobile quick brief switcher */}
                {filteredItems.length > 0 && (
                  <select
                    aria-label="Jump to Brief"
                    value={safePageIndex}
                    onChange={e => setPageIndex(Number(e.target.value))}
                    className="md:hidden flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[11px] font-semibold text-[var(--sage)] focus:outline-none cursor-pointer truncate"
                  >
                    {filteredItems.map((it, idx) => (
                      <option key={it.id} value={idx}>
                        {String(idx + 1).padStart(2, '0')}. {it.headline}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {/* Desktop Briefs Index List */}
            <div className="hidden md:flex flex-col flex-1 overflow-y-auto divide-y divide-[var(--border-subtle)]">
              {filteredItems.length === 0 ? (
                <div className="p-5 text-xs text-[var(--text-tertiary)] text-center">
                  No matching briefs.
                </div>
              ) : (
                filteredItems.map((it, idx) => {
                  const isActive = idx === safePageIndex;
                  const isItemDone = doneSet.has(it.id);
                  return (
                    <button
                      key={it.id}
                      ref={isActive ? activeNavRef : undefined}
                      type="button"
                      onClick={() => setPageIndex(idx)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full text-left px-3.5 py-3 transition-smooth cursor-pointer flex items-start gap-2.5 border-l-[3px] ${
                        isActive
                          ? 'border-l-[var(--sage)] bg-[var(--surface)]'
                          : 'border-l-transparent hover:bg-[var(--surface)]/65'
                      }`}
                    >
                      <span
                        className={`mt-0.5 text-[10px] font-bold tabular-nums w-5 flex-shrink-0 ${
                          isActive ? 'text-[var(--sage)]' : 'text-[var(--text-tertiary)]'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5 mb-0.5">
                          <span className="text-[9.5px] font-bold uppercase tracking-wider text-[var(--text-tertiary)] truncate">
                            {it.type}
                          </span>
                          {isItemDone && (
                            <span className="w-4 h-4 rounded-full bg-[var(--sage-soft)] text-[var(--sage)] inline-flex items-center justify-center flex-shrink-0">
                              <IconCheck size={10} />
                            </span>
                          )}
                        </div>
                        <p
                          className={`text-xs leading-snug line-clamp-2 ${
                            isActive
                              ? 'font-bold text-[var(--text-primary)]'
                              : isItemDone
                              ? 'font-medium text-[var(--text-tertiary)]'
                              : 'font-semibold text-[var(--text-secondary)]'
                          }`}
                        >
                          {it.headline}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>
          )}

          {/* Main Reading Pane */}
          <div
            ref={readerScrollRef}
            className={`flex-1 overflow-y-auto bg-[var(--surface)] ${
              isFullScreen
                ? 'px-5 sm:px-10 lg:px-14 py-7 sm:py-9'
                : 'px-5 sm:px-8 py-6 sm:py-8'
            }`}
          >
            {!currentItem ? (
              <div className="w-full text-center py-16 text-sm text-[var(--text-tertiary)]">
                No Current Affairs briefs match your current filter.
              </div>
            ) : (
              (() => {
                const isDone = doneSet.has(currentItem.id);
                return (
                  <article key={currentItem.id} className="w-full max-w-none">
                    {/* Story Eyebrow & Mark Reviewed */}
                    <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-bold tabular-nums text-[var(--sage)]">
                          Brief {String(safePageIndex + 1).padStart(2, '0')} / {String(filteredItems.length).padStart(2, '0')}
                        </span>
                        <span className="text-[var(--text-tertiary)]">·</span>
                        <span className="text-[10.5px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[var(--accent-muted)] text-[var(--accent)]">
                          {currentItem.type}
                        </span>
                        <span className="text-[11px] text-[var(--text-tertiary)]">
                          · {readMins} min read
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleItemDone(currentItem.id)}
                        title={isDone ? 'Mark unread' : 'Mark reviewed'}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-[11px] font-bold border transition-smooth cursor-pointer ${
                          isDone
                            ? 'bg-[var(--sage)] text-white border-[var(--sage)]'
                            : 'bg-[var(--surface-raised)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--sage)] hover:text-[var(--sage)]'
                        }`}
                      >
                        <IconCheck size={12} />
                        <span>{isDone ? 'Reviewed' : 'Mark Read'}</span>
                      </button>
                    </div>

                    {/* Authoritative Editorial Headline */}
                    <h3 className="ca-editorial-headline text-[23px] sm:text-[28px] leading-[1.24] font-semibold tracking-tight text-[var(--text-primary)] mb-4">
                      {currentItem.headline}
                    </h3>

                    <div className="w-12 h-[2px] rounded-full bg-[var(--sage)]/75 mb-6" />

                    {/* Breathable Paragraph Sequence */}
                    <div className="space-y-4">
                      {paragraphs.map((para, idx) => (
                        <p
                          key={idx}
                          className={`${
                            comfortText
                              ? 'text-[16.5px] sm:text-[17.5px] leading-[1.82]'
                              : 'text-[15px] sm:text-[16px] leading-[1.78]'
                          } ${idx === 0 ? 'text-[var(--text-primary)] font-medium' : 'text-[var(--text-secondary)]'}`}
                        >
                          {para}
                        </p>
                      ))}
                    </div>

                    {/* Dedicated Exam Angle Takeaway */}
                    {currentItem.examHook && (
                      <aside className="mt-7 pl-4 pr-5 py-4 rounded-r-2xl border-l-[3px] border-[var(--sage)] bg-[var(--sage-soft)]">
                        <div className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[var(--sage)] mb-1.5">
                          Exam Angle · Prelims &amp; Static Recall
                        </div>
                        <p
                          className={`${
                            comfortText
                              ? 'text-[15px] sm:text-[15.5px] leading-[1.72]'
                              : 'text-[13.5px] sm:text-[14.5px] leading-[1.68]'
                          } text-[var(--text-primary)]`}
                        >
                          {currentItem.examHook}
                        </p>
                      </aside>
                    )}

                    {/* Quick Study Actions */}
                    <div className="mt-7 pt-5 border-t border-[var(--border-subtle)] flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => onAddToAgenda(`CA (${currentItem.type}): ${currentItem.headline}`, 15)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--sage)] hover:border-[var(--sage)] transition-smooth cursor-pointer"
                      >
                        <IconPlus size={13} />
                        <span>Add to Agenda</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onPinTimer(`${currentItem.type}: ${currentItem.headline}`);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--sage)] hover:border-[var(--sage)] transition-smooth cursor-pointer"
                      >
                        <IconTimer size={13} />
                        <span>Pin to Timer</span>
                      </button>

                      <a
                        href={getUnmockedTestUrl(exam, currentItem.type, currentItem.headline, stage)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-xs font-semibold text-[var(--sage)] hover:border-[var(--sage)] transition-smooth"
                      >
                        <span>Drill in UnMocked</span>
                        <IconExternal size={12} />
                      </a>
                    </div>
                  </article>
                );
              })()
            )}
          </div>
        </div>

        {/* Clean Bottom Reading Navigation Footer */}
        {filteredItems.length > 0 && (
          <div className="px-4 sm:px-6 py-3 border-t border-[var(--border)] bg-[var(--surface-raised)]/80 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setPageIndex(prev => Math.max(0, prev - 1))}
              disabled={safePageIndex === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs font-bold text-[var(--text-primary)] hover:border-[var(--sage)] hover:text-[var(--sage)] transition-smooth cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <IconArrowLeft size={14} />
              <span>Previous</span>
            </button>

            <span className="text-[11px] font-medium tabular-nums text-[var(--text-tertiary)] hidden sm:inline">
              Story {safePageIndex + 1} of {filteredItems.length} · ← / → keys
            </span>

            <div className="flex items-center gap-2">
              {currentItem && !doneSet.has(currentItem.id) && (
                <button
                  type="button"
                  onClick={handleMarkAndAdvance}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--sage)] text-white text-xs font-bold hover:opacity-95 transition-smooth cursor-pointer shadow-sm"
                >
                  <IconCheck size={13} />
                  <span>{safePageIndex < filteredItems.length - 1 ? 'Mark Read & Next' : 'Finish Issue'}</span>
                </button>
              )}

              {(doneSet.has(currentItem?.id || '') || safePageIndex < filteredItems.length - 1) && (
                <button
                  type="button"
                  onClick={() => setPageIndex(prev => Math.min(filteredItems.length - 1, prev + 1))}
                  disabled={safePageIndex >= filteredItems.length - 1}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-smooth cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    currentItem && doneSet.has(currentItem.id)
                      ? 'bg-[var(--sage)] text-white hover:opacity-95 shadow-sm'
                      : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--sage)] hover:text-[var(--sage)]'
                  }`}
                >
                  <span>Next</span>
                  <IconArrowRight size={14} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
