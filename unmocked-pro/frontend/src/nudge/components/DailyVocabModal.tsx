'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { DailyVocabPack } from '../types';
import { DailyPackSummary, getVocabReadIds, setVocabItemRead } from '../lib/engine';
import {
  IconBookOpen,
  IconCheck,
  IconClose,
  IconLightbulb,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconSparkles,
  IconTimer,
} from './Icons';

interface DailyVocabModalProps {
  isOpen: boolean;
  onClose: () => void;
  pack: DailyPackSummary | null;
  availableDates?: string[];
  selectedDate?: string;
  onSelectDate?: (date: string) => void;
  onSyncSheet?: () => Promise<void>;
  isSyncing?: boolean;
  onAddToAgenda: (title: string, estimatedMinutes: number) => void;
  onPinTimer: (topicLabel: string) => void;
}

type VocabTab = 'idioms' | 'ows' | 'clusters';

export default function DailyVocabModal({
  isOpen,
  onClose,
  pack,
  availableDates = [],
  selectedDate = '',
  onSelectDate,
  onSyncSheet,
  isSyncing = false,
  onAddToAgenda,
  onPinTimer,
}: DailyVocabModalProps) {
  const [activeTab, setActiveTab] = useState<VocabTab>('idioms');
  const [query, setQuery] = useState<string>('');
  const [quizHideAnswers, setQuizHideAnswers] = useState<boolean>(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [learnedMap, setLearnedMap] = useState<Record<string, boolean>>(() => getVocabReadIds());

  useEffect(() => {
    setQuery('');
    setRevealedIds({});
    setLearnedMap(getVocabReadIds());
  }, [pack?.packDate, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const vocab: DailyVocabPack = useMemo(
    () => pack?.vocab || { idioms: [], oneWordSubstitutions: [], wordClusters: [] },
    [pack]
  );

  useEffect(() => {
    if (!isOpen) return;
    if (vocab.idioms.length > 0) setActiveTab('idioms');
    else if (vocab.oneWordSubstitutions.length > 0) setActiveTab('ows');
    else if (vocab.wordClusters.length > 0) setActiveTab('clusters');
  }, [isOpen, pack?.packDate, vocab.idioms.length, vocab.oneWordSubstitutions.length, vocab.wordClusters.length]);

  const allItemIds = useMemo(
    () => [
      ...vocab.idioms.map((i) => i.id),
      ...vocab.oneWordSubstitutions.map((o) => o.id),
      ...vocab.wordClusters.map((c) => c.id),
    ],
    [vocab]
  );

  const learnedCount = useMemo(
    () => allItemIds.filter((id) => Boolean(learnedMap[id])).length,
    [allItemIds, learnedMap]
  );

  const q = query.trim().toLowerCase();

  const filteredIdioms = useMemo(() => {
    if (!q) return vocab.idioms;
    return vocab.idioms.filter(
      (it) =>
        it.phrase.toLowerCase().includes(q) ||
        it.meaning.toLowerCase().includes(q) ||
        (it.example || '').toLowerCase().includes(q)
    );
  }, [vocab.idioms, q]);

  const filteredOws = useMemo(() => {
    if (!q) return vocab.oneWordSubstitutions;
    return vocab.oneWordSubstitutions.filter(
      (it) =>
        it.word.toLowerCase().includes(q) ||
        it.phrase.toLowerCase().includes(q) ||
        (it.meaning || '').toLowerCase().includes(q) ||
        (it.example || '').toLowerCase().includes(q)
    );
  }, [vocab.oneWordSubstitutions, q]);

  const filteredClusters = useMemo(() => {
    if (!q) return vocab.wordClusters;
    return vocab.wordClusters.filter(
      (cl) =>
        cl.baseWord.toLowerCase().includes(q) ||
        cl.coreMeaning.toLowerCase().includes(q) ||
        cl.variants.some(
          (v) =>
            v.word.toLowerCase().includes(q) ||
            v.meaning.toLowerCase().includes(q) ||
            (v.purpose || '').toLowerCase().includes(q)
        )
    );
  }, [vocab.wordClusters, q]);

  if (!isOpen || !pack) return null;

  const totalCount = allItemIds.length;
  const progressPct = totalCount > 0 ? Math.round((learnedCount / totalCount) * 100) : 0;

  const toggleLearned = (id: string) => {
    const nextState = !learnedMap[id];
    const updated = setVocabItemRead(pack.packDate, id, nextState);
    setLearnedMap({ ...updated });
  };

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-black/50 backdrop-blur-sm animate-[fadeUp_0.18s_ease-out]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="Daily Vocabulary Booster"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl h-[90dvh] sm:h-[85dvh] flex flex-col rounded-3xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl overflow-hidden"
      >
        {/* Masthead Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-[var(--border)] bg-[var(--surface-raised)]/70 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] px-2.5 py-0.5 rounded-full bg-[var(--sage-soft)] text-[var(--sage)] border border-[var(--sage-border)]">
                <IconSparkles size={11} />
                <span>Daily Vocab</span>
              </span>

              {availableDates.length > 0 ? (
                <select
                  aria-label="Select Daily Vocab Date"
                  value={selectedDate || pack.packDate || availableDates[0]}
                  onChange={(e) => onSelectDate?.(e.target.value)}
                  className="text-xs font-semibold tabular-nums px-2 py-0.5 rounded-lg bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] focus:outline-none focus:border-[var(--sage)] cursor-pointer"
                >
                  {availableDates.map((d) => (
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
                >
                  <IconRefresh size={11} className={isSyncing ? 'animate-spin' : ''} />
                  <span>{isSyncing ? 'Syncing' : 'Pull Sheet'}</span>
                </button>
              )}

              <div className="hidden sm:flex items-center gap-2 ml-1">
                <div className="w-16 h-1.5 rounded-full bg-[var(--border)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--sage)] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <span className="text-[11px] font-medium tabular-nums text-[var(--text-tertiary)]">
                  {learnedCount}/{totalCount} mastered
                </span>
              </div>
            </div>

            <h2 className="text-sm sm:text-[15px] font-bold text-[var(--text-primary)] truncate">
              10 Idioms · 10 One-Word Substitutions · 10 Contextual Word Families
            </h2>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => {
                setQuizHideAnswers((v) => !v);
                setRevealedIds({});
              }}
              title="Blur meanings/answers so you can test yourself"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-smooth cursor-pointer ${
                quizHideAnswers
                  ? 'bg-[var(--sage)] text-white border-[var(--sage)] shadow-sm'
                  : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--sage)]'
              }`}
            >
              <IconLightbulb size={12} />
              <span>{quizHideAnswers ? 'Quiz Mode: On' : 'Quiz Mode'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Daily Vocab dialog"
              className="p-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--sage)] transition-smooth cursor-pointer"
            >
              <IconClose size={16} />
            </button>
          </div>
        </div>

        {/* Navigation Tabs + Search */}
        <div className="px-4 sm:px-6 py-3 border-b border-[var(--border-subtle)] bg-[var(--surface-raised)]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveTab('idioms')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-smooth cursor-pointer ${
                activeTab === 'idioms'
                  ? 'bg-[var(--sage)] text-white border-[var(--sage)] shadow-sm'
                  : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--sage)]'
              }`}
            >
              Idioms ({vocab.idioms.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ows')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-smooth cursor-pointer ${
                activeTab === 'ows'
                  ? 'bg-[var(--sage)] text-white border-[var(--sage)] shadow-sm'
                  : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--sage)]'
              }`}
            >
              One-Word Subs ({vocab.oneWordSubstitutions.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('clusters')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-smooth cursor-pointer ${
                activeTab === 'clusters'
                  ? 'bg-[var(--sage)] text-white border-[var(--sage)] shadow-sm'
                  : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--sage)]'
              }`}
            >
              Identical / Purpose Words ({vocab.wordClusters.length})
            </button>
          </div>

          <div className="relative sm:w-64">
            <IconSearch
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter idioms, words, meanings..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--sage)]"
            />
          </div>
        </div>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-7 py-5 bg-[var(--surface)]">
          {totalCount === 0 ? (
            <div className="max-w-xl mx-auto text-center py-12 px-4 rounded-2xl bg-[var(--surface-raised)]/50 border border-[var(--border)]">
              <IconBookOpen size={24} className="mx-auto mb-2.5 text-[var(--sage)]" />
              <h3 className="text-sm font-bold text-[var(--text-primary)] mb-1">
                No Daily Vocab synced for {pack.packDate}
              </h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Add a <strong>Vocab</strong> column in your sheet alongside <strong>Date</strong>,{' '}
                <strong>CurrentAffairs</strong>, and <strong>ColdStart_QA</strong> containing 10 idioms,
                10 one-word substitutions, and 10 contextual word clusters, then click{' '}
                <strong>Pull Sheet</strong>.
              </p>
            </div>
          ) : activeTab === 'idioms' ? (
            <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredIdioms.length === 0 ? (
                <div className="col-span-full text-center py-10 text-xs text-[var(--text-tertiary)]">
                  No idioms match "{query}".
                </div>
              ) : (
                filteredIdioms.map((it, idx) => {
                  const isDone = Boolean(learnedMap[it.id]);
                  const isMasked = quizHideAnswers && !revealedIds[it.id];
                  return (
                    <div
                      key={it.id}
                      onClick={() => isMasked && toggleReveal(it.id)}
                      className={`p-4 rounded-2xl border transition-smooth flex flex-col justify-between gap-3 ${
                        isDone
                          ? 'bg-[var(--sage-soft)]/70 border-[var(--sage-border)]'
                          : 'bg-[var(--surface-raised)]/40 border-[var(--border)] hover:border-[var(--sage)]/60'
                      } ${isMasked ? 'cursor-pointer' : ''}`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--sage)] tabular-nums">
                            Idiom {String(idx + 1).padStart(2, '0')}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleLearned(it.id);
                            }}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-smooth cursor-pointer ${
                              isDone
                                ? 'bg-[var(--sage)] text-white border-[var(--sage)]'
                                : 'bg-[var(--surface)] text-[var(--text-tertiary)] border-[var(--border)] hover:border-[var(--sage)] hover:text-[var(--sage)]'
                            }`}
                          >
                            <IconCheck size={10} />
                            <span>{isDone ? 'Mastered' : 'Mark'}</span>
                          </button>
                        </div>

                        <h3 className="ca-editorial-headline text-lg font-semibold text-[var(--text-primary)] leading-snug mb-2">
                          {it.phrase}
                        </h3>

                        <div
                          className={`transition-all ${
                            isMasked ? 'blur-[5px] select-none opacity-65' : ''
                          }`}
                        >
                          <p className="text-[13.5px] leading-relaxed text-[var(--text-primary)] font-medium">
                            {it.meaning}
                          </p>
                          {it.example && (
                            <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)] italic">
                              “{it.example}”
                            </p>
                          )}
                        </div>
                        {isMasked && (
                          <p className="mt-1.5 text-[10.5px] font-semibold text-[var(--sage)]">
                            Click card to reveal meaning
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 pt-2 border-t border-[var(--border-subtle)]">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onAddToAgenda(`Idiom: ${it.phrase} — ${it.meaning}`, 10);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[10.5px] font-semibold text-[var(--text-secondary)] hover:text-[var(--sage)] transition-smooth cursor-pointer"
                        >
                          <IconPlus size={11} />
                          <span>Agenda</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : activeTab === 'ows' ? (
            <div className="max-w-4xl mx-auto space-y-2.5">
              {filteredOws.length === 0 ? (
                <div className="text-center py-10 text-xs text-[var(--text-tertiary)]">
                  No one-word substitutions match "{query}".
                </div>
              ) : (
                filteredOws.map((it, idx) => {
                  const isDone = Boolean(learnedMap[it.id]);
                  const isMasked = quizHideAnswers && !revealedIds[it.id];
                  return (
                    <div
                      key={it.id}
                      onClick={() => isMasked && toggleReveal(it.id)}
                      className={`p-4 rounded-2xl border transition-smooth flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isDone
                          ? 'bg-[var(--sage-soft)]/70 border-[var(--sage-border)]'
                          : 'bg-[var(--surface-raised)]/40 border-[var(--border)] hover:border-[var(--sage)]/60'
                      } ${isMasked ? 'cursor-pointer' : ''}`}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-bold tabular-nums uppercase tracking-wider text-[var(--text-tertiary)]">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-extrabold bg-[var(--sage-soft)] border border-[var(--sage-border)] text-[var(--sage)] transition-all ${
                              isMasked ? 'blur-[6px] select-none' : ''
                            }`}
                          >
                            {it.word}
                          </span>
                          {isMasked && (
                            <span className="text-[10px] font-semibold text-[var(--sage)]">
                              (click to reveal word)
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-medium text-[var(--text-primary)] leading-relaxed">
                          {it.phrase}
                        </p>
                        {(it.meaning || it.example) && (
                          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                            {[it.meaning, it.example ? `“${it.example}”` : ''].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onAddToAgenda(`OWS: ${it.word} (${it.phrase})`, 10);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--sage)] transition-smooth cursor-pointer"
                        >
                          <IconPlus size={11} />
                          <span>Agenda</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleLearned(it.id);
                          }}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-smooth cursor-pointer ${
                            isDone
                              ? 'bg-[var(--sage)] text-white border-[var(--sage)]'
                              : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--sage)] hover:text-[var(--sage)]'
                          }`}
                        >
                          <IconCheck size={11} />
                          <span>{isDone ? 'Mastered' : 'Mark'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="max-w-4xl mx-auto space-y-4">
              {filteredClusters.length === 0 ? (
                <div className="text-center py-10 text-xs text-[var(--text-tertiary)]">
                  No word families match "{query}".
                </div>
              ) : (
                filteredClusters.map((cluster, idx) => {
                  const isDone = Boolean(learnedMap[cluster.id]);
                  const isMasked = quizHideAnswers && !revealedIds[cluster.id];
                  return (
                    <section
                      key={cluster.id}
                      onClick={() => isMasked && toggleReveal(cluster.id)}
                      className={`p-5 rounded-2xl border transition-smooth ${
                        isDone
                          ? 'bg-[var(--sage-soft)]/50 border-[var(--sage-border)]'
                          : 'bg-[var(--surface-raised)]/35 border-[var(--border)]'
                      } ${isMasked ? 'cursor-pointer' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-3 flex-wrap mb-3 pb-3 border-b border-[var(--border-subtle)]">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--sage)] tabular-nums">
                              Family {String(idx + 1).padStart(2, '0')} · {cluster.variants.length} contextual words
                            </span>
                          </div>
                          <h3 className="ca-editorial-headline text-xl font-semibold text-[var(--text-primary)]">
                            {cluster.baseWord}
                          </h3>
                          {cluster.coreMeaning && (
                            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                              Core sense: {cluster.coreMeaning}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onPinTimer(`Vocab Family: ${cluster.baseWord}`);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--sage)] transition-smooth cursor-pointer"
                          >
                            <IconTimer size={12} />
                            <span>Pin</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleLearned(cluster.id);
                            }}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-smooth cursor-pointer ${
                              isDone
                                ? 'bg-[var(--sage)] text-white border-[var(--sage)]'
                                : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--sage)] hover:text-[var(--sage)]'
                            }`}
                          >
                            <IconCheck size={11} />
                            <span>{isDone ? 'Mastered' : 'Mark'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {cluster.variants.map((v, vIdx) => (
                          <div
                            key={`${cluster.id}-${vIdx}`}
                            className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex flex-col gap-1"
                          >
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="text-sm font-bold text-[var(--text-primary)]">
                                {v.word}
                              </span>
                              {v.purpose && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--sage-soft)] text-[var(--sage)] border border-[var(--sage-border)]">
                                  {v.purpose}
                                </span>
                              )}
                            </div>
                            <div
                              className={`transition-all ${
                                isMasked ? 'blur-[5px] select-none opacity-65' : ''
                              }`}
                            >
                              {v.meaning && (
                                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                                  {v.meaning}
                                </p>
                              )}
                              {v.example && (
                                <p className="text-[11px] leading-relaxed text-[var(--text-tertiary)] italic mt-1">
                                  “{v.example}”
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
