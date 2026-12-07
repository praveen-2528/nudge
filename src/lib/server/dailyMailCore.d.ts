import { ExamCategory, Question, ProblemTypeItem, CurrentAffairItem } from '../../types';

export interface ParsedDailyPack {
  packDate: string;
  examCategory: ExamCategory;
  examName: string;
  mainTopic: string;
  subjectName: string;
  estimatedMinutes: number;
  warmupQuestions: (Question & { isDaily?: boolean })[];
  focusPatterns: ProblemTypeItem[];
  agendaTasks: { title: string; estimatedMinutes: number }[];
  currentAffairs?: CurrentAffairItem[];
  unmockedBlueprintId: string | null;
  rawPayload: Record<string, unknown>;
}

export type DbRunFn = (
  sql: string,
  params?: unknown[]
) => Promise<{ lastID: number; changes: number }>;

export type DbAllFn = <T = Record<string, unknown>>(
  sql: string,
  params?: unknown[]
) => Promise<T[]>;

export type DbAccess = DbRunFn | { dbRun: DbRunFn; dbAll?: DbAllFn };

export function normalizeExamCategory(rawExam?: string): ExamCategory;
export function getTodayDateString(): string;
export function parseDailyMailContent(input: {
  text?: string;
  html?: string;
  subject?: string;
  fallbackDate?: string;
}): ParsedDailyPack | null;
export function parseDailyUpdateRow(row: {
  id?: number;
  date?: string;
  exam_name?: string;
  content?: string;
}): ParsedDailyPack | null;
export function resolveDailyUpdatesMode(
  dbAll?: DbAllFn | null
): Promise<'unknown' | 'legacy_date_only' | 'composite_date_exam' | 'exam_col_date_unique'>;
export function saveDailyPackToDb(
  dbAccess: DbAccess,
  pack: ParsedDailyPack,
  meta?: { subject?: string; sender?: string }
): Promise<void>;
export function syncDailyEmailsOnce(
  dbAccess: DbAccess,
  options?: { lookbackDays?: number }
): Promise<{ ok: boolean; skipped?: boolean; reason?: string; imported: number }>;
