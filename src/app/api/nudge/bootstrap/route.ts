import { NextRequest, NextResponse } from 'next/server';
import { dbAll, dbGet, dbRun } from '@/lib/server/db';
import { getCurrentUser } from '@/lib/server/auth';
import { getTodayDateString, parseDailyUpdateRow } from '@/lib/server/dailyMailCore';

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

export async function GET(req: NextRequest) {
  try {
    const today = req.nextUrl.searchParams.get('date') || getTodayDateString();
    const user = await getCurrentUser();

    // Load latest daily packs (prioritize today in nudge_daily_packs, then UnMocked Pro daily_updates, then latest date)
    let packRows = await dbAll<DailyPackRow>(
      'SELECT * FROM nudge_daily_packs WHERE pack_date = ? ORDER BY id DESC',
      [today]
    );

    let dailyPacks = packRows.map((r) => ({
      id: r.id,
      packDate: r.pack_date,
      examCategory: r.exam_category,
      examName: r.exam_name,
      mainTopic: r.main_topic || '',
      subjectName: r.subject_name || 'Daily Focus',
      estimatedMinutes: r.estimated_minutes || 30,
      warmupQuestions: JSON.parse(r.warmup_questions_json || '[]'),
      focusPatterns: JSON.parse(r.focus_patterns_json || '[]'),
      agendaTasks: JSON.parse(r.agenda_tasks_json || '[]'),
      unmockedBlueprintId: r.unmocked_blueprint_id,
    }));

    if (dailyPacks.length === 0) {
      const todayUnmocked = await dbAll<UnmockedDailyUpdateRow>(
        'SELECT * FROM daily_updates WHERE date = ? ORDER BY id DESC',
        [today]
      );
      if (todayUnmocked.length > 0) {
        dailyPacks = todayUnmocked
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
              unmockedBlueprintId: parsed.unmockedBlueprintId,
            };
          })
          .filter((item): item is NonNullable<typeof item> => Boolean(item));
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
        dailyPacks = unmockedRows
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
              unmockedBlueprintId: parsed.unmockedBlueprintId,
            };
          })
          .filter((item): item is NonNullable<typeof item> => Boolean(item));
      } else if (latestNudge?.pack_date) {
        packRows = await dbAll<DailyPackRow>(
          'SELECT * FROM nudge_daily_packs WHERE pack_date = ? ORDER BY id DESC',
          [latestNudge.pack_date]
        );
        dailyPacks = packRows.map((r) => ({
          id: r.id,
          packDate: r.pack_date,
          examCategory: r.exam_category,
          examName: r.exam_name,
          mainTopic: r.main_topic || '',
          subjectName: r.subject_name || 'Daily Focus',
          estimatedMinutes: r.estimated_minutes || 30,
          warmupQuestions: JSON.parse(r.warmup_questions_json || '[]'),
          focusPatterns: JSON.parse(r.focus_patterns_json || '[]'),
          agendaTasks: JSON.parse(r.agenda_tasks_json || '[]'),
          unmockedBlueprintId: r.unmocked_blueprint_id,
        }));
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
      customTopics: customTopicRows.map((c) => JSON.parse(c.topic_json)),
      questionHistory,
    });
  } catch (err) {
    console.error('[Nudge Bootstrap Error]:', err);
    return NextResponse.json({ error: 'Failed to load workspace data.' }, { status: 500 });
  }
}
