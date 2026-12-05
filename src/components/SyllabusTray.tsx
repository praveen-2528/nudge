'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ExamCategory, FocusTopic, ProblemTypeItem, QuestionTag } from '../types';
import {
  EXAM_CATEGORIES,
  EXAM_STAGES,
  filterTopicsByExamAndStage,
  getUnmockedTestUrl,
} from '../lib/engine';
import {
  ExamIcon,
  IconArrowLeft,
  IconArrowRight,
  IconBookOpen,
  IconCheck,
  IconClose,
  IconExternal,
  IconLayers,
  IconPlus,
  IconSearch,
  IconTimer,
} from './Icons';

interface SyllabusTrayProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  exam: ExamCategory;
  stage: string;
  topics: FocusTopic[];
  onToggleStrike: (topicId: string, problemId: string) => void;
  onAddToAgenda: (title: string, estimatedMinutes: number) => void;
  onSelectTimerTopic: (topicLabel: string) => void;
}

type TrayFilter = 'all' | QuestionTag | 'pending' | 'done';
type ViewMode = 'focus' | 'stream';

const TAG_ORDER: QuestionTag[] = ['EASY', 'TRAP', 'HARD', 'CONCEPT'];

const TAG_PILL_STYLES: Record<QuestionTag, { idle: string; active: string }> = {
  EASY: {
    idle: 'bg-[var(--sage-soft)] text-[var(--tag-easy-ink)] border border-[var(--sage-border)] hover:border-[var(--sage)]',
    active: 'bg-[var(--sage)] text-white border border-[var(--sage)] shadow-xs',
  },
  TRAP: {
    idle: 'bg-[var(--accent-soft)] text-[var(--tag-trap-ink)] border border-[var(--accent-border)] hover:border-[var(--accent)]',
    active: 'bg-[var(--accent)] text-white border border-[var(--accent)] shadow-xs',
  },
  HARD: {
    idle: 'bg-[var(--warn-muted)] text-[var(--tag-hard-ink)] border border-[#c28830]/35 hover:border-[#c28830]',
    active: 'bg-[#b37416] text-white border border-[#b37416] shadow-xs',
  },
  CONCEPT: {
    idle: 'bg-[var(--surface)] text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--text-secondary)]',
    active: 'bg-[var(--text-primary)] text-[var(--surface)] border border-[var(--text-primary)] shadow-xs',
  },
};

function isProbDone(prob: ProblemTypeItem): boolean {
  return Boolean(prob.isStriked || prob.status === 'mastered');
}

function getFormsList(prob: ProblemTypeItem): string[] {
  if (prob.forms && prob.forms.length > 0) return prob.forms;
  if (!prob.pattern || prob.pattern === prob.title) return [];
  return prob.pattern
    .split(' • ')
    .map(s => s.trim())
    .filter(Boolean);
}

export default function SyllabusTray({
  isOpen,
  onToggleOpen,
  onClose,
  exam,
  stage,
  topics,
  onToggleStrike,
  onAddToAgenda,
  onSelectTimerTopic,
}: SyllabusTrayProps) {
  const [selectedModule, setSelectedModule] = useState<string>('all');
  const [activeTopicId, setActiveTopicId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterMode, setFilterMode] = useState<TrayFilter>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('focus');

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const detailPaneRef = useRef<HTMLDivElement | null>(null);

  // Scoped topics by universal top exam/stage bar
  const scopedTopics = useMemo(
    () => filterTopicsByExamAndStage(topics, exam, stage),
    [topics, exam, stage]
  );

  const allScopedProblems = useMemo(
    () => scopedTopics.flatMap(t => t.problemTypes),
    [scopedTopics]
  );

  const totalCount = allScopedProblems.length;
  const doneCount = allScopedProblems.filter(isProbDone).length;
  const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const tagCounts = useMemo(
    () => ({
      EASY: allScopedProblems.filter(p => p.tags?.includes('EASY')).length,
      TRAP: allScopedProblems.filter(p => p.tags?.includes('TRAP')).length,
      HARD: allScopedProblems.filter(p => p.tags?.includes('HARD')).length,
      CONCEPT: allScopedProblems.filter(p => p.tags?.includes('CONCEPT')).length,
    }),
    [allScopedProblems]
  );

  // Distinct modules in curriculum order (1. Arithmetic .. 6. Statistics and data)
  const moduleTabs = useMemo(() => {
    const map = new Map<string, { name: string; topicsCount: number; subtypesCount: number; doneCount: number }>();
    for (const t of scopedTopics) {
      const name = t.subjectName || 'Other';
      const existing = map.get(name) || { name, topicsCount: 0, subtypesCount: 0, doneCount: 0 };
      existing.topicsCount += 1;
      existing.subtypesCount += t.problemTypes.length;
      existing.doneCount += t.problemTypes.filter(isProbDone).length;
      map.set(name, existing);
    }
    return Array.from(map.values());
  }, [scopedTopics]);

  // Reset invalid selectedModule when exam/stage changes
  useEffect(() => {
    if (selectedModule !== 'all' && !moduleTabs.some(m => m.name === selectedModule)) {
      setSelectedModule('all');
    }
  }, [moduleTabs, selectedModule]);

  // Filtered topics after Module tab + Tag/Status filter + Search query
  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return scopedTopics
      .filter(t => selectedModule === 'all' || (t.subjectName || 'Other') === selectedModule)
      .map(t => {
        const topicMatchesSearch =
          q.length > 0 &&
          (t.topicName.toLowerCase().includes(q) || (t.subjectName || '').toLowerCase().includes(q));

        const matchedProblems = t.problemTypes.filter(p => {
          // Status / tag filter
          if (filterMode === 'pending' && isProbDone(p)) return false;
          if (filterMode === 'done' && !isProbDone(p)) return false;
          if (
            (filterMode === 'EASY' ||
              filterMode === 'HARD' ||
              filterMode === 'TRAP' ||
              filterMode === 'CONCEPT') &&
            !p.tags?.includes(filterMode)
          ) {
            return false;
          }

          // Text search filter (if query does not already match topic header)
          if (!q || topicMatchesSearch) return true;
          const formsText = getFormsList(p).join(' ').toLowerCase();
          return (
            p.title.toLowerCase().includes(q) ||
            formsText.includes(q) ||
            (p.drillTip || '').toLowerCase().includes(q)
          );
        });

        return {
          ...t,
          problemTypes: matchedProblems,
        };
      })
      .filter(t => t.problemTypes.length > 0);
  }, [scopedTopics, selectedModule, filterMode, searchQuery]);

  // Group filtered topics by module for Left Navigation Rail & Stream View
  const filteredModuleGroups = useMemo(() => {
    const groups: { moduleName: string; topics: FocusTopic[] }[] = [];
    const byName = new Map<string, FocusTopic[]>();
    for (const t of filteredTopics) {
      const mod = t.subjectName || 'Other';
      if (!byName.has(mod)) {
        const arr: FocusTopic[] = [];
        byName.set(mod, arr);
        groups.push({ moduleName: mod, topics: arr });
      }
      byName.get(mod)!.push(t);
    }
    return groups;
  }, [filteredTopics]);

  // Ensure activeTopicId always points to a valid visible topic
  useEffect(() => {
    if (filteredTopics.length === 0) {
      setActiveTopicId('');
      return;
    }
    if (!filteredTopics.some(t => t.id === activeTopicId)) {
      setActiveTopicId(filteredTopics[0].id);
    }
  }, [filteredTopics, activeTopicId]);

  // Automatically switch to stream when searching or filtering by a specific tag, or stay focus if user clicks a topic
  const prevFilterSignature = useRef('');
  useEffect(() => {
    const sig = `${searchQuery.trim()}::${filterMode}`;
    if (sig !== prevFilterSignature.current) {
      prevFilterSignature.current = sig;
      if (searchQuery.trim().length > 0 || filterMode !== 'all') {
        setViewMode('stream');
      } else {
        setViewMode('focus');
      }
    }
  }, [searchQuery, filterMode]);

  const activeIndex = filteredTopics.findIndex(t => t.id === activeTopicId);
  const activeTopic = activeIndex >= 0 ? filteredTopics[activeIndex] : filteredTopics[0] || null;
  const prevTopic = activeIndex > 0 ? filteredTopics[activeIndex - 1] : null;
  const nextTopic =
    activeIndex >= 0 && activeIndex < filteredTopics.length - 1
      ? filteredTopics[activeIndex + 1]
      : null;

  const filteredSubtypesCount = useMemo(
    () => filteredTopics.reduce((sum, t) => sum + t.problemTypes.length, 0),
    [filteredTopics]
  );

  // Scroll detail pane to top when selecting a topic or module
  const selectTopic = (topicId: string) => {
    setActiveTopicId(topicId);
    setViewMode('focus');
    if (detailPaneRef.current) {
      detailPaneRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const selectModule = (moduleName: string) => {
    setSelectedModule(moduleName);
    if (detailPaneRef.current) {
      detailPaneRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Keyboard shortcuts when tray is open: "/" focuses search, Escape clears search or closes tray
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      if (e.key === 'Escape') {
        if (isInput && searchQuery) {
          setSearchQuery('');
        } else {
          onClose();
        }
        return;
      }
      if (e.key === '/' && !isInput) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, searchQuery, onClose]);

  const selectedExamLabel = EXAM_CATEGORIES.find(e => e.id === exam)?.label || 'All Exams';
  const stageOptions = EXAM_STAGES[exam] || EXAM_STAGES.all;
  const selectedStageLabel = stageOptions.find(s => s.id === stage)?.label || 'All Stages';
  const isSscMathsHeader = exam === 'ssc_cgl' || exam === 'all';

  const renderSubtypeRows = (topic: FocusTopic) => {
    const effectiveExam = exam !== 'all' ? exam : topic.examCategory;
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border-subtle)] overflow-hidden">
        {topic.problemTypes.map(prob => {
          const done = isProbDone(prob);
          const hasTrap = Boolean(prob.tags?.includes('TRAP'));
          const forms = getFormsList(prob);

          return (
            <div
              key={prob.id}
              className={`px-4 py-3.5 transition-smooth ${
                done
                  ? 'bg-[var(--surface-raised-soft)] opacity-60'
                  : hasTrap
                  ? 'bg-[var(--accent-soft)]'
                  : 'bg-[var(--surface)] hover:bg-[var(--surface-raised-soft)]/50'
              }`}
            >
              <div className="flex items-start gap-3">
                {/* Markable Checkbox */}
                <div className="relative flex-shrink-0 mt-0.5 w-[18px] h-[18px]">
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() => onToggleStrike(topic.id, prob.id)}
                    aria-label={`Mark ${prob.title} completed`}
                    className="appearance-none w-[18px] h-[18px] rounded-md border border-[var(--sage-border)] bg-[var(--surface)] checked:bg-[var(--sage)] checked:border-[var(--sage)] transition-smooth cursor-pointer block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sage)]"
                  />
                  {done && (
                    <IconCheck
                      size={11}
                      strokeWidth={2.8}
                      className="pointer-events-none absolute inset-0 m-auto text-white"
                    />
                  )}
                </div>

                {/* Subtype Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2.5 flex-wrap">
                    <h5
                      onClick={() => onToggleStrike(topic.id, prob.id)}
                      className={`text-[13.5px] font-bold cursor-pointer select-none leading-snug ${
                        done
                          ? 'line-through text-[var(--text-tertiary)]'
                          : 'text-[var(--text-primary)] hover:text-[var(--sage)]'
                      }`}
                    >
                      {prob.title}
                    </h5>

                    {prob.tags && prob.tags.length > 0 && (
                      <div className="flex items-center gap-1 flex-wrap flex-shrink-0">
                        {prob.tags.map(tag => (
                          <span
                            key={tag}
                            className={`inline-flex items-center text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-md ${
                              tag === 'TRAP'
                                ? done
                                  ? TAG_PILL_STYLES.TRAP.idle
                                  : TAG_PILL_STYLES.TRAP.active
                                : TAG_PILL_STYLES[tag].idle
                            }`}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Clean Bulleted Forms */}
                  {forms.length > 0 && (
                    <ul
                      className={`mt-2 space-y-1 pl-4 text-xs leading-relaxed list-disc marker:text-[var(--sage-light)] ${
                        done ? 'line-through text-[var(--text-tertiary)]' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {forms.map((formLine, fIdx) => (
                        <li key={fIdx}>{formLine}</li>
                      ))}
                    </ul>
                  )}

                  {/* Specific TRAP / Key Note (shown only when present and unchecked) */}
                  {!done && prob.drillTip && (
                    <p
                      className={`mt-2 text-[11.5px] leading-relaxed px-2.5 py-1.5 rounded-lg border ${
                        hasTrap
                          ? 'bg-[var(--surface)] border-[var(--accent-border)] text-[var(--text-primary)]'
                          : 'bg-[var(--surface-raised-soft)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {prob.drillTip}
                    </p>
                  )}

                  {/* Subtle Inline Action Links */}
                  <div className="flex items-center flex-wrap gap-1.5 mt-2.5">
                    <a
                      href={getUnmockedTestUrl(
                        effectiveExam,
                        topic.topicName,
                        prob.title,
                        stage,
                        topic.subjectName
                      )}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--sage-soft)] border border-[var(--sage-border)] text-[11px] font-semibold text-[var(--tag-easy-ink)] hover:bg-[var(--sage)] hover:text-white hover:border-[var(--sage)] transition-smooth"
                    >
                      <span>Mock Subtype</span>
                      <IconExternal size={10} />
                    </a>
                    <button
                      type="button"
                      onClick={() => onSelectTimerTopic(`${topic.topicName}: ${prob.title}`)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--sage)] hover:text-[var(--text-primary)] transition-smooth cursor-pointer"
                    >
                      <IconTimer size={10} />
                      <span>Timer</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddToAgenda(`${topic.topicName}: ${prob.title}`, 25)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] transition-smooth cursor-pointer"
                    >
                      <IconPlus size={10} />
                      <span>Agenda</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <>
      {/* Collapsed Right-Edge Handle */}
      {!isOpen && (
        <button
          type="button"
          onClick={onToggleOpen}
          aria-label="Open Exam Syllabus Tray"
          title={`Open ${selectedExamLabel} Syllabus Navigator`}
          className="fixed right-0 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-2 px-2.5 py-4 rounded-l-2xl bg-[var(--surface-glass-strong)] backdrop-blur-md border border-r-0 border-[var(--border)] shadow-lg hover:border-[var(--sage)] hover:pr-3.5 transition-all cursor-pointer group"
        >
          <IconArrowLeft size={14} className="text-[var(--sage)] group-hover:-translate-x-0.5 transition-transform" />
          <IconBookOpen size={16} className="text-[var(--sage)]" />
          <span
            className="text-[11px] font-bold tracking-wider uppercase text-[var(--text-primary)]"
            style={{ writingMode: 'vertical-rl' }}
          >
            Syllabus
          </span>
          <span className="px-1.5 py-0.5 rounded-full bg-[var(--sage-soft)] text-[var(--sage)] text-[10px] font-mono font-bold tabular-nums">
            {doneCount}/{totalCount}
          </span>
        </button>
      )}

      {/* Dim Click-Away Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 transition-opacity duration-200"
          style={{ backgroundColor: 'rgba(15, 22, 17, 0.32)', backdropFilter: 'blur(2px)' }}
          onClick={onClose}
        />
      )}

      {/* Dual-Pane Curriculum Navigator Drawer */}
      <aside
        aria-label="Exam Syllabus Navigator Tray"
        aria-hidden={!isOpen}
        className={`fixed inset-y-0 right-0 z-50 w-full md:w-[820px] lg:w-[960px] max-w-[100vw] flex flex-col border-l border-[var(--border)] shadow-2xl transition-transform duration-200 ease-out bg-[var(--surface)] ${
          isOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
        }`}
      >
        {/* TOP NAVIGATOR HEADER */}
        <header className="bg-[var(--surface-raised)] border-b border-[var(--border-subtle)] flex-shrink-0">
          <div className="px-4 sm:px-6 pt-4 pb-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-[var(--surface)] border border-[var(--sage-border)] text-[var(--sage)] flex items-center justify-center flex-shrink-0 shadow-2xs">
                <ExamIcon exam={exam} size={17} />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-[var(--text-primary)] truncate">
                  {exam === 'ssc_cgl' && stage === 'tier_1'
                    ? 'SSC CGL Tier 1 · Maths Question Types'
                    : isSscMathsHeader
                    ? 'SSC CGL Tier 2 · Maths Question Types'
                    : `${selectedExamLabel} · ${selectedStageLabel}`}
                </h2>
                <p className="text-xs text-[var(--text-secondary)] truncate tabular-nums">
                  {moduleTabs.length} Modules · {scopedTopics.length} Topics ·{' '}
                  <strong className="text-[var(--sage)]">{doneCount}/{totalCount}</strong> Subtypes Completed ({progressPct}%)
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Syllabus Tray"
              className="w-8 h-8 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--accent)] hover:border-[var(--accent)] transition-smooth cursor-pointer flex-shrink-0"
            >
              <IconClose size={15} />
            </button>
          </div>

          {/* Search + Judgment Filters */}
          <div className="px-4 sm:px-6 pb-3 flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="relative flex-1 min-w-0">
              <IconSearch
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] pointer-events-none"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search topic, formula, or trap (press /)..."
                className="w-full pl-8 pr-8 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--sage)] focus:ring-2 focus:ring-[var(--sage-muted)] transition-smooth"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <IconClose size={12} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-smooth cursor-pointer ${
                  filterMode === 'all'
                    ? 'bg-[var(--sage)] text-white shadow-xs'
                    : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                All
              </button>
              {TAG_ORDER.map(tag => {
                const count = tagCounts[tag];
                if (count === 0) return null;
                const active = filterMode === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setFilterMode(active ? 'all' : tag)}
                    className={`px-2 py-1 rounded-lg text-[10.5px] font-bold transition-smooth cursor-pointer tabular-nums ${
                      active ? TAG_PILL_STYLES[tag].active : TAG_PILL_STYLES[tag].idle
                    }`}
                  >
                    {tag} ({count})
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setFilterMode(filterMode === 'pending' ? 'all' : 'pending')}
                className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold transition-smooth cursor-pointer ${
                  filterMode === 'pending'
                    ? 'bg-[var(--text-primary)] text-[var(--surface)]'
                    : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Todo
              </button>
              <button
                type="button"
                onClick={() => setFilterMode(filterMode === 'done' ? 'all' : 'done')}
                className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold transition-smooth cursor-pointer ${
                  filterMode === 'done'
                    ? 'bg-[var(--sage)] text-white'
                    : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Done
              </button>
            </div>
          </div>

          {/* Horizontal Quick Module Tabs */}
          {moduleTabs.length > 0 && (
            <div className="px-4 sm:px-6 pb-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => selectModule('all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-smooth cursor-pointer flex-shrink-0 ${
                  selectedModule === 'all'
                    ? 'bg-[var(--text-primary)] text-[var(--surface)]'
                    : 'bg-[var(--surface)] text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--sage)]'
                }`}
              >
                All Modules ({scopedTopics.length})
              </button>
              {moduleTabs.map(mod => {
                const active = selectedModule === mod.name;
                return (
                  <button
                    key={mod.name}
                    type="button"
                    onClick={() => selectModule(mod.name)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-smooth cursor-pointer flex-shrink-0 inline-flex items-center gap-1.5 tabular-nums ${
                      active
                        ? 'bg-[var(--sage)] text-white shadow-xs'
                        : 'bg-[var(--surface)] text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--sage)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span>{mod.name}</span>
                    <span className={`text-[10px] ${active ? 'text-white/80' : 'text-[var(--text-tertiary)]'}`}>
                      {mod.doneCount}/{mod.subtypesCount}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Hairline Overall Progress Bar */}
          <div className="w-full h-1 bg-[var(--border)]">
            <div
              className="h-full bg-[var(--sage)] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </header>

        {/* BODY: DUAL-PANE MASTER-DETAIL WORKSPACE */}
        {scopedTopics.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <span className="w-12 h-12 rounded-2xl bg-[var(--sage-soft)] text-[var(--sage)] border border-[var(--sage-border)] flex items-center justify-center mb-3">
              <IconLayers size={22} />
            </span>
            <h3 className="text-sm font-bold text-[var(--text-primary)] mb-1">
              No syllabus items for {selectedExamLabel} ({selectedStageLabel})
            </h3>
            <p className="text-xs text-[var(--text-secondary)] max-w-sm">
              Your tray contains the 6-module, 32-topic SSC CGL Tier 2 Maths syllabus. Select SSC CGL · Tier 2 (or All Tiers) in the top bar to browse it.
            </p>
          </div>
        ) : filteredTopics.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <h3 className="text-sm font-bold text-[var(--text-primary)] mb-1">
              No matching question types found
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mb-3">
              Try clearing your search or switching back to &quot;All&quot; filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setFilterMode('all');
                setSelectedModule('all');
              }}
              className="px-3 py-1.5 rounded-xl bg-[var(--sage)] text-white text-xs font-bold cursor-pointer hover:opacity-95"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
            {/* MOBILE TOPIC JUMP STRIP (< md) */}
            <div className="md:hidden px-4 py-2.5 bg-[var(--surface-raised-soft)] border-b border-[var(--border-subtle)] flex items-center gap-2 overflow-x-auto no-scrollbar flex-shrink-0">
              <button
                type="button"
                onClick={() => setViewMode(viewMode === 'stream' ? 'focus' : 'stream')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap border flex-shrink-0 cursor-pointer ${
                  viewMode === 'stream'
                    ? 'bg-[var(--text-primary)] text-[var(--surface)] border-[var(--text-primary)]'
                    : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)]'
                }`}
              >
                {viewMode === 'stream' ? 'Showing All' : `View All (${filteredTopics.length})`}
              </button>
              {filteredTopics.map(t => {
                const active = viewMode === 'focus' && activeTopic?.id === t.id;
                const tDone = t.problemTypes.filter(isProbDone).length;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => selectTopic(t.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap border flex-shrink-0 inline-flex items-center gap-1.5 cursor-pointer tabular-nums ${
                      active
                        ? 'bg-[var(--sage-soft)] text-[var(--sage)] border-[var(--sage)] font-bold'
                        : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)]'
                    }`}
                  >
                    <span>{t.topicName}</span>
                    <span className="text-[10px] opacity-75">{tDone}/{t.problemTypes.length}</span>
                  </button>
                );
              })}
            </div>

            {/* DESKTOP LEFT TOPIC INDEX RAIL (md+) */}
            <nav
              aria-label="Topic Navigation Index"
              className="hidden md:flex md:w-64 lg:w-72 flex-col border-r border-[var(--border-subtle)] bg-[var(--surface-raised-soft)] min-h-0 flex-shrink-0"
            >
              {/* View Mode Switch */}
              <div className="p-2.5 border-b border-[var(--border-subtle)] flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setViewMode('focus')}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-smooth cursor-pointer ${
                    viewMode === 'focus'
                      ? 'bg-[var(--surface)] text-[var(--sage)] shadow-2xs border border-[var(--border)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Single Topic
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('stream')}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-smooth cursor-pointer tabular-nums ${
                    viewMode === 'stream'
                      ? 'bg-[var(--surface)] text-[var(--sage)] shadow-2xs border border-[var(--border)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  All ({filteredSubtypesCount})
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-2.5 space-y-4">
                {filteredModuleGroups.map(group => (
                  <div key={group.moduleName}>
                    <div className="px-2 pb-1.5 flex items-center justify-between">
                      <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--sage)]">
                        {group.moduleName}
                      </span>
                      <span className="text-[10px] font-mono text-[var(--text-tertiary)] tabular-nums">
                        {group.topics.length}
                      </span>
                    </div>
                    <div className="space-y-0.5">
                      {group.topics.map(t => {
                        const isSelected = viewMode === 'focus' && activeTopic?.id === t.id;
                        const tDone = t.problemTypes.filter(isProbDone).length;
                        const hasOpenTrap = t.problemTypes.some(
                          p => !isProbDone(p) && p.tags?.includes('TRAP')
                        );
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => selectTopic(t.id)}
                            className={`w-full px-2.5 py-2 rounded-xl text-left flex items-center justify-between gap-2 transition-smooth cursor-pointer ${
                              isSelected
                                ? 'bg-[var(--surface)] border border-[var(--sage-border)] text-[var(--sage)] font-bold shadow-2xs'
                                : 'border border-transparent text-[var(--text-primary)] hover:bg-[var(--surface)]/70'
                            }`}
                          >
                            <span className="text-xs leading-snug truncate flex items-center gap-1.5 min-w-0">
                              {hasOpenTrap && (
                                <span
                                  className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] flex-shrink-0"
                                  title="Contains unchecked TRAP question types"
                                />
                              )}
                              <span className="truncate">{t.topicName}</span>
                            </span>
                            <span
                              className={`text-[10px] font-mono tabular-nums flex-shrink-0 ${
                                tDone === t.problemTypes.length
                                  ? 'text-[var(--sage)] font-bold'
                                  : 'text-[var(--text-tertiary)]'
                              }`}
                            >
                              {tDone}/{t.problemTypes.length}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </nav>

            {/* RIGHT READING & CHECKLIST PANE */}
            <div ref={detailPaneRef} className="flex-1 min-h-0 overflow-y-auto bg-[var(--surface)] p-4 sm:p-6">
              {/* Compact Tier-2 Strategy Reference Line */}
              <div className="mb-4 px-3.5 py-2 rounded-xl bg-[var(--surface-raised-soft)] border border-[var(--border-subtle)] text-[11.5px] text-[var(--text-secondary)] leading-snug">
                <strong className="text-[var(--text-primary)]">30 Qs in 30 min · -1 wrong:</strong>{' '}
                solve <span className="font-semibold text-[var(--tag-easy-ink)]">EASY</span> first, attempt{' '}
                <span className="font-semibold text-[var(--tag-hard-ink)]">HARD</span> last, and re-read wording on{' '}
                <span className="font-semibold text-[var(--tag-trap-ink)]">TRAP</span> types before marking.
              </div>

              {viewMode === 'focus' && activeTopic ? (
                <div className="space-y-4">
                  {/* Focused Topic Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => setSelectedModule(activeTopic.subjectName)}
                        className="text-[11px] font-bold text-[var(--sage)] hover:underline cursor-pointer"
                      >
                        {activeTopic.subjectName}
                      </button>
                      <div className="flex items-center gap-2.5 mt-0.5 flex-wrap">
                        <h3 className="text-lg sm:text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
                          {activeTopic.topicName}
                        </h3>
                        <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-[var(--sage-soft)] text-[var(--sage)] border border-[var(--sage-border)] tabular-nums">
                          {activeTopic.problemTypes.filter(isProbDone).length}/{activeTopic.problemTypes.length} Done
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap flex-shrink-0">
                      <a
                        href={getUnmockedTestUrl(
                          exam !== 'all' ? exam : activeTopic.examCategory,
                          activeTopic.topicName,
                          undefined,
                          stage,
                          activeTopic.subjectName
                        )}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--sage)] text-white text-xs font-bold hover:opacity-95 transition-smooth shadow-2xs"
                      >
                        <span>Topic Mock</span>
                        <IconExternal size={11} />
                      </a>
                      <button
                        type="button"
                        onClick={() => onSelectTimerTopic(activeTopic.topicName)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--sage)] hover:text-[var(--text-primary)] transition-smooth cursor-pointer"
                      >
                        <IconTimer size={12} />
                        <span>Timer</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onAddToAgenda(activeTopic.topicName, activeTopic.estimatedMinutes || 30)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] transition-smooth cursor-pointer"
                      >
                        <IconPlus size={12} />
                        <span>Agenda</span>
                      </button>
                    </div>
                  </div>

                  {/* Clean Checklist Container */}
                  {renderSubtypeRows(activeTopic)}
                </div>
              ) : (
                /* STREAM VIEW: Shows all filtered topics/subtypes across modules cleanly */
                <div className="space-y-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
                      Showing <strong className="text-[var(--text-primary)]">{filteredSubtypesCount}</strong> matching question types across{' '}
                      <strong className="text-[var(--text-primary)]">{filteredTopics.length}</strong> topic{filteredTopics.length === 1 ? '' : 's'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setViewMode('focus')}
                      className="text-xs font-bold text-[var(--sage)] hover:underline cursor-pointer"
                    >
                      Back to Single Topic View
                    </button>
                  </div>

                  {filteredModuleGroups.map(group => (
                    <section key={group.moduleName} className="space-y-4">
                      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[var(--sage-border)]">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--sage)]">
                          {group.moduleName}
                        </h3>
                        <a
                          href={getUnmockedTestUrl(exam, undefined, undefined, stage, group.moduleName)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--sage)] hover:underline"
                        >
                          <span>Module Mock</span>
                          <IconExternal size={10} />
                        </a>
                      </div>

                      {group.topics.map(topic => (
                        <div key={topic.id} className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => selectTopic(topic.id)}
                              className="text-sm font-bold text-[var(--text-primary)] hover:text-[var(--sage)] transition-smooth text-left cursor-pointer"
                            >
                              {topic.topicName} →
                            </button>
                            <span className="text-[11px] font-mono text-[var(--text-tertiary)] tabular-nums">
                              {topic.problemTypes.filter(isProbDone).length}/{topic.problemTypes.length}
                            </span>
                          </div>
                          {renderSubtypeRows(topic)}
                        </div>
                      ))}
                    </section>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STICKY FOOTER TOPIC STEPPER + UNMOCKED LAUNCH */}
        <footer className="px-4 sm:px-6 py-3 border-t border-[var(--border-subtle)] bg-[var(--surface-raised)] flex items-center justify-between gap-3 flex-shrink-0">
          {viewMode === 'focus' && filteredTopics.length > 1 ? (
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                disabled={!prevTopic}
                onClick={() => prevTopic && selectTopic(prevTopic.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs font-semibold text-[var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed hover:border-[var(--sage)] cursor-pointer max-w-[150px] sm:max-w-[200px]"
              >
                <IconArrowLeft size={12} className="flex-shrink-0" />
                <span className="truncate">{prevTopic ? prevTopic.topicName : 'Start'}</span>
              </button>
              <span className="text-[11px] font-mono text-[var(--text-tertiary)] px-1.5 tabular-nums flex-shrink-0">
                {activeIndex + 1}/{filteredTopics.length}
              </span>
              <button
                type="button"
                disabled={!nextTopic}
                onClick={() => nextTopic && selectTopic(nextTopic.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs font-semibold text-[var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed hover:border-[var(--sage)] cursor-pointer max-w-[150px] sm:max-w-[200px]"
              >
                <span className="truncate">{nextTopic ? nextTopic.topicName : 'End'}</span>
                <IconArrowRight size={12} className="flex-shrink-0" />
              </button>
            </div>
          ) : (
            <span className="text-xs text-[var(--text-secondary)] truncate">
              {selectedExamLabel} · {selectedStageLabel}
            </span>
          )}

          <a
            href={getUnmockedTestUrl(exam, activeTopic?.topicName, undefined, stage, activeTopic?.subjectName)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--sage)] text-white text-xs font-bold hover:opacity-95 transition-smooth shadow-sm flex-shrink-0"
          >
            <span>Open UnMocked Pro</span>
            <IconExternal size={12} />
          </a>
        </footer>
      </aside>
    </>
  );
}
