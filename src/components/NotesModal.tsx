'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StudyNoteItem, StudyNoteKind } from '../types';
import {
  addStudyNote,
  clearCheckedStudyNotes,
  getStudyNotes,
  removeStudyNote,
  toggleStudyNoteCheck,
  toggleStudyNoteKind,
  toggleStudyNotePin,
  updateStudyNoteContent,
} from '../lib/engine';
import {
  IconCheck,
  IconClipboardCheck,
  IconClose,
  IconNote,
  IconPin,
  IconPlus,
  IconSearch,
  IconTarget,
  IconTimer,
  IconTrash,
} from './Icons';

interface NotesModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTopicTag?: string;
  onSelectTimerTopic?: (topicLabel: string) => void;
  onNotesChanged?: (notes: StudyNoteItem[]) => void;
  syncVersion?: number;
}

type NotesFilter = 'all' | 'note' | 'checkbox' | 'open' | 'done';

export default function NotesModal({
  isOpen,
  onClose,
  activeTopicTag = '',
  onSelectTimerTopic,
  onNotesChanged,
  syncVersion = 0,
}: NotesModalProps) {
  const [notes, setNotes] = useState<StudyNoteItem[]>([]);
  const [draftContent, setDraftContent] = useState<string>('');
  const [draftTopicTag, setDraftTopicTag] = useState<string>('');
  const [filterMode, setFilterMode] = useState<NotesFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState<string>('');
  const [editingTopicTag, setEditingTopicTag] = useState<string>('');

  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const loaded = getStudyNotes();
    setNotes(loaded);
    onNotesChanged?.(loaded);
  }, [syncVersion, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setTimeout(() => inputRef.current?.focus(), 60);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !editingId) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, editingId]);

  const applyNotesUpdate = (next: StudyNoteItem[]) => {
    setNotes(next);
    onNotesChanged?.(next);
  };

  const handleAdd = (kind: StudyNoteKind) => {
    const raw = draftContent.trim();
    if (!raw) return;
    const tag = draftTopicTag.trim() || undefined;

    if (kind === 'checkbox') {
      // Allow adding multiple bulleted/line-separated checklist points in one paste
      const lines = raw
        .split(/\r?\n/)
        .map(line => line.replace(/^\s*(?:[-*•]|\[\s*\]|\d+[.)])\s+/, '').trim())
        .filter(Boolean);
      let latest = notes;
      for (const line of lines.reverse()) {
        latest = addStudyNote(line, 'checkbox', tag);
      }
      applyNotesUpdate(latest);
    } else {
      applyNotesUpdate(addStudyNote(raw, 'note', tag));
    }

    setDraftContent('');
    inputRef.current?.focus();
  };

  const startEdit = (item: StudyNoteItem) => {
    setEditingId(item.id);
    setEditingContent(item.content);
    setEditingTopicTag(item.topicTag || '');
  };

  const saveEdit = () => {
    if (!editingId) return;
    if (editingContent.trim()) {
      applyNotesUpdate(updateStudyNoteContent(editingId, editingContent, editingTopicTag));
    }
    setEditingId(null);
    setEditingContent('');
    setEditingTopicTag('');
  };

  const totalCheckboxes = useMemo(
    () => notes.filter(n => n.kind === 'checkbox').length,
    [notes]
  );
  const doneCheckboxes = useMemo(
    () => notes.filter(n => n.kind === 'checkbox' && n.isChecked).length,
    [notes]
  );
  const noteOnlyCount = useMemo(
    () => notes.filter(n => n.kind === 'note').length,
    [notes]
  );

  const visibleNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...notes]
      .filter(item => {
        if (filterMode === 'note' && item.kind !== 'note') return false;
        if (filterMode === 'checkbox' && item.kind !== 'checkbox') return false;
        if (filterMode === 'open' && !(item.kind === 'checkbox' && !item.isChecked)) return false;
        if (filterMode === 'done' && !(item.kind === 'checkbox' && item.isChecked)) return false;
        if (!q) return true;
        return (
          item.content.toLowerCase().includes(q) ||
          (item.topicTag || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        if (a.isChecked !== b.isChecked) return a.isChecked ? 1 : -1;
        return b.updatedAt - a.updatedAt;
      });
  }, [notes, filterMode, searchQuery]);

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-50 transition-opacity duration-200"
        style={{ backgroundColor: 'rgba(15, 22, 17, 0.36)', backdropFilter: 'blur(3px)' }}
        onClick={onClose}
      />

      <aside
        aria-label="Study Notes and Checklists"
        className="fixed inset-y-0 right-0 z-[60] w-full sm:w-[560px] lg:w-[640px] max-w-[100vw] flex flex-col border-l border-[var(--border)] shadow-2xl bg-[var(--surface)]"
      >
        {/* Header */}
        <header className="px-5 py-4 bg-[var(--surface-raised)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[var(--sage-soft)] border border-[var(--sage-border)] text-[var(--sage)] flex items-center justify-center flex-shrink-0">
              <IconNote size={17} />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold tracking-tight text-[var(--text-primary)] truncate">
                Study Notes &amp; Checklists
              </h2>
              <p className="text-xs text-[var(--text-secondary)] truncate tabular-nums">
                {noteOnlyCount} note{noteOnlyCount === 1 ? '' : 's'} ·{' '}
                <strong className="text-[var(--sage)]">
                  {doneCheckboxes}/{totalCheckboxes}
                </strong>{' '}
                checkbox{totalCheckboxes === 1 ? '' : 'es'} done
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Notes"
            className="w-8 h-8 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--accent)] hover:border-[var(--accent)] transition-smooth cursor-pointer flex-shrink-0"
          >
            <IconClose size={15} />
          </button>
        </header>

        {/* Composer */}
        <section className="p-4 sm:p-5 bg-[var(--surface-raised-soft)] border-b border-[var(--border-subtle)] space-y-2.5 flex-shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <input
              type="text"
              value={draftTopicTag}
              onChange={e => setDraftTopicTag(e.target.value)}
              placeholder="Optional topic / subject tag..."
              className="flex-1 min-w-[170px] px-3 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--sage)]"
            />
            {activeTopicTag && draftTopicTag !== activeTopicTag && (
              <button
                type="button"
                onClick={() => setDraftTopicTag(activeTopicTag)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--sage-soft)] border border-[var(--sage-border)] text-[11px] font-semibold text-[var(--sage)] hover:opacity-90 transition-smooth cursor-pointer max-w-[200px]"
                title={`Tag with ${activeTopicTag}`}
              >
                <IconTarget size={11} />
                <span className="truncate">{activeTopicTag}</span>
              </button>
            )}
          </div>

          <textarea
            ref={inputRef}
            rows={3}
            value={draftContent}
            onChange={e => setDraftContent(e.target.value)}
            onKeyDown={e => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                handleAdd('note');
              }
            }}
            placeholder="Write down points, tricks, mistakes to remember — or enter one or more lines and add as checkboxes..."
            className="w-full px-3.5 py-2.5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] text-xs sm:text-[13px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--sage)] focus:ring-2 focus:ring-[var(--sage-muted)] resize-y"
          />

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[10.5px] text-[var(--text-tertiary)]">
              Tip: multi-line entries split into separate items when added as checkboxes.
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!draftContent.trim()}
                onClick={() => handleAdd('note')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--surface)] border border-[var(--sage-border)] text-xs font-bold text-[var(--sage)] hover:bg-[var(--sage-soft)] disabled:opacity-45 disabled:cursor-not-allowed transition-smooth cursor-pointer"
              >
                <IconPlus size={13} />
                <span>Add Note</span>
              </button>
              <button
                type="button"
                disabled={!draftContent.trim()}
                onClick={() => handleAdd('checkbox')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--sage)] text-white text-xs font-bold hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed transition-smooth shadow-sm cursor-pointer"
              >
                <IconClipboardCheck size={13} />
                <span>Add Checkbox</span>
              </button>
            </div>
          </div>
        </section>

        {/* Search + Filter Bar */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--surface)] flex flex-col sm:flex-row sm:items-center gap-2 flex-shrink-0">
          <div className="relative flex-1 min-w-0">
            <IconSearch
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search notes & checkboxes..."
              className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--sage)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <IconClose size={11} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 flex-wrap">
            {(
              [
                { id: 'all', label: `All (${notes.length})` },
                { id: 'note', label: `Notes (${noteOnlyCount})` },
                { id: 'checkbox', label: `Checkboxes (${totalCheckboxes})` },
                { id: 'open', label: 'Todo' },
                { id: 'done', label: 'Checked' },
              ] as { id: NotesFilter; label: string }[]
            ).map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-smooth cursor-pointer ${
                  filterMode === tab.id
                    ? 'bg-[var(--sage)] text-white shadow-sm'
                    : 'bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Notes & Checklist Items */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-2.5">
          {visibleNotes.length === 0 ? (
            <div className="py-14 px-4 text-center rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface-raised-soft)]">
              <p className="text-sm font-bold text-[var(--text-primary)] mb-1">
                {notes.length === 0 ? 'No notes or checkboxes yet' : 'No matching items'}
              </p>
              <p className="text-xs text-[var(--text-secondary)] max-w-sm mx-auto">
                {notes.length === 0
                  ? 'Jot down key revision points, grammar traps, formulas, or add checkable tasks above.'
                  : 'Try clearing the search query or switching filter tabs.'}
              </p>
            </div>
          ) : (
            visibleNotes.map(item => {
              const isEditing = editingId === item.id;
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-3.5 transition-smooth ${
                    item.isPinned
                      ? 'bg-[var(--sage-soft)] border-[var(--sage-border)]'
                      : item.kind === 'checkbox' && item.isChecked
                      ? 'bg-[var(--surface-raised-soft)] border-[var(--border-subtle)] opacity-70'
                      : 'bg-[var(--surface-raised)] border-[var(--border)] hover:border-[var(--sage-border)]'
                  }`}
                >
                  {isEditing ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={editingTopicTag}
                        onChange={e => setEditingTopicTag(e.target.value)}
                        placeholder="Topic tag (optional)"
                        className="w-full px-2.5 py-1 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--sage)]"
                      />
                      <textarea
                        rows={3}
                        value={editingContent}
                        onChange={e => setEditingContent(e.target.value)}
                        autoFocus
                        className="w-full px-3 py-2 rounded-xl bg-[var(--surface)] border border-[var(--sage)] text-xs leading-relaxed text-[var(--text-primary)] focus:outline-none"
                      />
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text-secondary)] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={saveEdit}
                          className="px-3 py-1 rounded-lg bg-[var(--sage)] text-white text-xs font-bold cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-3">
                      {item.kind === 'checkbox' ? (
                        <div className="relative flex-shrink-0 mt-0.5 w-[18px] h-[18px]">
                          <input
                            type="checkbox"
                            checked={item.isChecked}
                            onChange={() => applyNotesUpdate(toggleStudyNoteCheck(item.id))}
                            aria-label={`Mark "${item.content.slice(0, 40)}" completed`}
                            className="appearance-none w-[18px] h-[18px] rounded-md border border-[var(--sage-border)] bg-[var(--surface)] checked:bg-[var(--sage)] checked:border-[var(--sage)] transition-smooth cursor-pointer block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sage)]"
                          />
                          {item.isChecked && (
                            <IconCheck
                              size={11}
                              strokeWidth={2.8}
                              className="pointer-events-none absolute inset-0 m-auto text-white"
                            />
                          )}
                        </div>
                      ) : (
                        <span className="mt-1 w-2 h-2 rounded-full bg-[var(--accent)] flex-shrink-0" />
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap mb-1">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md ${
                              item.kind === 'checkbox'
                                ? 'bg-[var(--sage-soft)] text-[var(--sage)]'
                                : 'bg-[var(--accent-muted)] text-[var(--accent)]'
                            }`}
                          >
                            {item.kind === 'checkbox' ? 'Checkbox' : 'Note'}
                          </span>
                          {item.topicTag && (
                            <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-md bg-[var(--surface)] border border-[var(--border)] text-[var(--text-secondary)] max-w-[220px] truncate">
                              {item.topicTag}
                            </span>
                          )}
                          {item.isPinned && (
                            <span className="text-[10px] font-bold text-[var(--sage)]">Pinned</span>
                          )}
                        </div>

                        <p
                          onClick={() => {
                            if (item.kind === 'checkbox') {
                              applyNotesUpdate(toggleStudyNoteCheck(item.id));
                            }
                          }}
                          className={`text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap break-words ${
                            item.kind === 'checkbox' ? 'cursor-pointer' : ''
                          } ${
                            item.kind === 'checkbox' && item.isChecked
                              ? 'line-through text-[var(--text-tertiary)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {item.content}
                        </p>

                        <div className="flex items-center gap-1.5 flex-wrap mt-2">
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="px-2 py-0.5 rounded-md bg-[var(--surface)] border border-[var(--border)] text-[10.5px] font-semibold text-[var(--text-secondary)] hover:border-[var(--sage)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => applyNotesUpdate(toggleStudyNoteKind(item.id))}
                            className="px-2 py-0.5 rounded-md bg-[var(--surface)] border border-[var(--border)] text-[10.5px] font-semibold text-[var(--text-secondary)] hover:border-[var(--sage)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            {item.kind === 'checkbox' ? 'As Note' : 'Add Checkbox'}
                          </button>
                          <button
                            type="button"
                            onClick={() => applyNotesUpdate(toggleStudyNotePin(item.id))}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-semibold cursor-pointer ${
                              item.isPinned
                                ? 'bg-[var(--sage)] text-white border-[var(--sage)]'
                                : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--sage)]'
                            }`}
                          >
                            <IconPin size={10} />
                            <span>{item.isPinned ? 'Unpin' : 'Pin'}</span>
                          </button>
                          {onSelectTimerTopic && (
                            <button
                              type="button"
                              onClick={() => {
                                onSelectTimerTopic(
                                  item.topicTag || item.content.split('\n')[0].slice(0, 40)
                                );
                                onClose();
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--surface)] border border-[var(--border)] text-[10.5px] font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
                            >
                              <IconTimer size={10} />
                              <span>Timer</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => applyNotesUpdate(removeStudyNote(item.id))}
                            title="Delete item"
                            aria-label="Delete item"
                            className="ml-auto p-1 rounded-md text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--danger-muted)] cursor-pointer"
                          >
                            <IconTrash size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <footer className="px-5 py-3 bg-[var(--surface-raised)] border-t border-[var(--border-subtle)] flex items-center justify-between gap-3 flex-shrink-0">
          <span className="text-[11px] text-[var(--text-secondary)]">
            Synced to SQLite for signed-in accounts
          </span>
          {doneCheckboxes > 0 && (
            <button
              type="button"
              onClick={() => applyNotesUpdate(clearCheckedStudyNotes())}
              className="text-xs font-bold text-[var(--accent)] hover:underline cursor-pointer"
            >
              Clear {doneCheckboxes} checked
            </button>
          )}
        </footer>
      </aside>
    </>
  );
}
