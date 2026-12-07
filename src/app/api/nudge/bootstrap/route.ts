import { NextRequest, NextResponse } from 'next/server';
import { dbAll, dbGet, dbRun } from '@/lib/server/db';
import { getCurrentUser } from '@/lib/server/auth';
import { getTodayDateString, parseDailyUpdateRow } from '@/lib/server/dailyMailCore';
import { CurrentAffairItem, ExamCategory, ProblemTypeItem, Question } from '@/types';

interface DailyPackRow {
  id: number;
  pack_date: string;
  exam_category: string;
  exam_name: string;
  main_topic: string | null;
  subject_name: string | null;
  estimated_minutes: number;
  warmup_questions_json: string;
  focus_patterns_json: string;
  agenda_tasks_json: string;
  current_affairs_json?: string | null;
  unmocked_blueprint_id: string | null;
  created_at: string;
}

interface UnmockedDailyUpdateRow {
  id: number;
  date: string;
  exam_name?: string;
  content: string;
  created_at?: string;
}

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface BootstrapDailyPack {
  id: number;
  packDate: string;
  examCategory: ExamCategory | string;
  examName: string;
  mainTopic: string;
  subjectName: string;
  estimatedMinutes: number;
  warmupQuestions: (Question & { isDaily?: boolean })[];
  focusPatterns: ProblemTypeItem[];
  agendaTasks: { title: string; estimatedMinutes?: number }[];
  currentAffairs: CurrentAffairItem[];
  unmockedBlueprintId: string | null;
}

function mapPackRow(r: DailyPackRow): BootstrapDailyPack {
  return {
    id: r.id,
    packDate: r.pack_date,
    examCategory: r.exam_category,
    examName: r.exam_name,
    mainTopic: r.main_topic || '',
    subjectName: r.subject_name || 'Daily Focus',
    estimatedMinutes: r.estimated_minutes || 30,
    warmupQuestions: safeJsonParse<(Question & { isDaily?: boolean })[]>(r.warmup_questions_json, []),
    focusPatterns: safeJsonParse<ProblemTypeItem[]>(r.focus_patterns_json, []),
    agendaTasks: safeJsonParse<{ title: string; estimatedMinutes?: number }[]>(r.agenda_tasks_json, []),
    currentAffairs: safeJsonParse<CurrentAffairItem[]>(r.current_affairs_json, []),
    unmockedBlueprintId: r.unmocked_blueprint_id,
  };
}

function mapUnmockedUpdateRows(rows: UnmockedDailyUpdateRow[]): BootstrapDailyPack[] {
  return rows
    .map((row) => {
      const parsed = parseDailyUpdateRow(row);
      if (!parsed) return null;
      return {
        id: row.id,
        packDate: parsed.packDate,
        examCategory: parsed.examCategory,
        examName: parsed.examName,
        mainTopic: parsed.mainTopic,
        subjectName: parsed.subjectName,
        estimatedMinutes: parsed.estimatedMinutes,
        warmupQuestions: parsed.warmupQuestions,
        focusPatterns: parsed.focusPatterns,
        agendaTasks: parsed.agendaTasks,
        currentAffairs: parsed.currentAffairs || [],
        unmockedBlueprintId: parsed.unmockedBlueprintId,
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
}

export async function GET(req: NextRequest) {
  try {
    const today = req.nextUrl.searchParams.get('date') || getTodayDateString();
    const user = await getCurrentUser();

    // Load latest daily packs for today from BOTH nudge_daily_packs and UnMocked Pro daily_updates
    const packRows = await dbAll<DailyPackRow>(
      'SELECT * FROM nudge_daily_packs WHERE pack_date = ? ORDER BY id DESC',
      [today]
    );
    const todayUnmocked = await dbAll<UnmockedDailyUpdateRow>(
      'SELECT * FROM daily_updates WHERE date = ? ORDER BY id DESC',
      [today]
    );

    const nudgeTodayPacks = packRows.map(mapPackRow);
    const unmockedTodayPacks = mapUnmockedUpdateRows(todayUnmocked);

    const packDedupKey = (p: BootstrapDailyPack) =>
      `${p.examCategory}::${String(p.examName || '').trim().toLowerCase()}`;
    const seenPackKeys = new Set(nudgeTodayPacks.map(packDedupKey));
    let dailyPacks: BootstrapDailyPack[] = [...nudgeTodayPacks];
    for (const up of unmockedTodayPacks) {
      if (!seenPackKeys.has(packDedupKey(up))) {
        dailyPacks.push(up);
        seenPackKeys.add(packDedupKey(up));
      }
    }

    if (dailyPacks.length === 0) {
      const latestNudge = await dbGet<{ pack_date: string }>(
        'SELECT pack_date FROM nudge_daily_packs ORDER BY pack_date DESC LIMIT 1'
      );
      const latestUnmocked = await dbGet<{ date: string }>(
        'SELECT date FROM daily_updates ORDER BY date DESC LIMIT 1'
      );
      const useUnmockedLatest =
        latestUnmocked?.date &&
        (!latestNudge?.pack_date || latestUnmocked.date > latestNudge.pack_date);

      if (useUnmockedLatest && latestUnmocked?.date) {
        const unmockedRows = await dbAll<UnmockedDailyUpdateRow>(
          'SELECT * FROM daily_updates WHERE date = ? ORDER BY id DESC',
          [latestUnmocked.date]
        );
        dailyPacks = mapUnmockedUpdateRows(unmockedRows);
      } else if (latestNudge?.pack_date) {
        const latestPackRows = await dbAll<DailyPackRow>(
          'SELECT * FROM nudge_daily_packs WHERE pack_date = ? ORDER BY id DESC',
          [latestNudge.pack_date]
        );
        dailyPacks = latestPackRows.map(mapPackRow);
      }
    }

    if (!user) {
      return NextResponse.json({ user: null, dailyPacks });
    }

    await dbRun('INSERT OR IGNORE INTO nudge_user_state (user_id) VALUES (?)', [user.id]);

    const stateRow = await dbGet<{
      streak_days: number;
      last_session_date: string | null;
      total_sessions_completed: number;
      total_questions_solved: number;
      preferred_exam: string;
      preferred_stage: string;
      preferred_energy: string;
      daily_goal_seconds: number;
    }>('SELECT * FROM nudge_user_state WHERE user_id = ?', [user.id]);

    const sessionsRows = await dbAll<{
      id: number;
      client_id: string | null;
      timestamp_label: string;
      duration_seconds: number;
      topic_name: string;
      mode: 'stopwatch' | 'countdown';
    }>(
      'SELECT id, client_id, timestamp_label, duration_seconds, topic_name, mode FROM nudge_study_sessions WHERE user_id = ? AND study_date = ? ORDER BY id DESC',
      [user.id, today]
    );

    const totalSeconds = sessionsRows.reduce((acc, s) => acc + Number(s.duration_seconds || 0), 0);

    const agendaRows = await dbAll<{
      id: string;
      title: string;
      estimated_minutes: number;
      is_completed: number;
      is_user_added: number;
      source_topic_id: string | null;
      created_at: number;
    }>(
      'SELECT * FROM nudge_agenda_items WHERE user_id = ? AND agenda_date = ? ORDER BY is_completed ASC, created_at DESC',
      [user.id, today]
    );

    const progressRows = await dbAll<{
      problem_id: string;
      topic_id: string;
      status: 'to_practice' | 'in_progress' | 'mastered';
      is_striked: number;
    }>('SELECT problem_id, topic_id, status, is_striked FROM nudge_syllabus_progress WHERE user_id = ?', [user.id]);

    const customTopicRows = await dbAll<{ topic_json: string }>(
      'SELECT topic_json FROM nudge_custom_topics WHERE user_id = ? ORDER BY created_at DESC',
      [user.id]
    );

    const historyRows = await dbAll<{
      question_id: string;
      rating: 'got_it' | 'unsure' | 'missed';
      created_at: string;
    }>(
      'SELECT question_id, rating, created_at FROM nudge_question_history WHERE user_id = ? ORDER BY id ASC',
      [user.id]
    );

    const noteRows = await dbAll<{
      id: string;
      kind: 'note' | 'checkbox';
      content: string;
      topic_tag: string | null;
      is_checked: number;
      is_pinned: number;
      created_at: number;
      updated_at: number;
    }>(
      'SELECT id, kind, content, topic_tag, is_checked, is_pinned, created_at, updated_at FROM nudge_notes WHERE user_id = ? ORDER BY is_pinned DESC, is_checked ASC, updated_at DESC',
      [user.id]
    );

    const questionHistory: Record<string, { timestamp: string; rating: 'got_it' | 'unsure' | 'missed' }[]> = {};
    historyRows.forEach((h) => {
      if (!questionHistory[h.question_id]) questionHistory[h.question_id] = [];
      questionHistory[h.question_id].push({ timestamp: h.created_at, rating: h.rating });
    });

    return NextResponse.json({
      user,
      dailyPacks,
      stats: {
        streakDays: stateRow?.streak_days ?? 0,
        lastSessionDate: stateRow?.last_session_date ?? null,
        totalSessionsCompleted: stateRow?.total_sessions_completed ?? 0,
        totalQuestionsSolved: stateRow?.total_questions_solved ?? 0,
        preferredExam: stateRow?.preferred_exam ?? 'all',
        preferredStage: stateRow?.preferred_stage ?? 'all',
        preferredEnergy: stateRow?.preferred_energy ?? 'neutral',
      },
      dailyLog: {
        date: today,
        totalSeconds,
        dailyGoalSeconds: stateRow?.daily_goal_seconds ?? 14400,
        sessions: sessionsRows.map((s) => ({
          id: s.client_id || `srv_sess_${s.id}`,
          timestamp: s.timestamp_label,
          durationSeconds: s.duration_seconds,
          topicName: s.topic_name,
          mode: s.mode,
        })),
      },
      agendaItems: agendaRows.map((a) => ({
        id: a.id,
        title: a.title,
        estimatedMinutes: a.estimated_minutes,
        isCompleted: a.is_completed === 1,
        isUserAdded: a.is_user_added === 1,
        sourceTopicId: a.source_topic_id || undefined,
        createdAt: a.created_at,
      })),
      syllabusProgress: progressRows,
      customTopics: customTopicRows
        .map((c) => safeJsonParse<Record<string, unknown> | null>(c.topic_json, null))
        .filter((item): item is Record<string, unknown> => Boolean(item)),
      questionHistory,
      notes: noteRows.map((n) => ({
        id: n.id,
        kind: n.kind === 'checkbox' ? 'checkbox' : 'note',
        content: n.content,
        topicTag: n.topic_tag || undefined,
        isChecked: n.is_checked === 1,
        isPinned: n.is_pinned === 1,
        createdAt: Number(n.created_at),
        updatedAt: Number(n.updated_at),
      })),
    });
  } catch (err) {
    console.error('[Nudge Bootstrap Error]:', err);
    return NextResponse.json({ error: 'Failed to load workspace data.' }, { status: 500 });
  }
}
