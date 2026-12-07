import { NextRequest, NextResponse } from 'next/server';
import { dbGet, dbRun } from '@/lib/server/db';
import { getCurrentUser } from '@/lib/server/auth';
import { getTodayDateString } from '@/lib/server/dailyMailCore';

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: true, guest: true });
  }

  try {
    const body = await req.json();
    const results = Array.isArray(body.results) ? body.results : [];
    const exam = String(body.exam || 'all');
    const energy = String(body.energy || 'neutral');
    const today = String(body.date || getTodayDateString());

    for (const r of results) {
      await dbRun(
        `INSERT INTO nudge_question_history (user_id, question_id, topic_id, rating, time_spent_sec)
         VALUES (?, ?, ?, ?, ?)`,
        [user.id, String(r.questionId), String(r.topicId), String(r.rating), Number(r.timeSpentSec || 0)]
      );
    }

    await dbRun('INSERT OR IGNORE INTO nudge_user_state (user_id) VALUES (?)', [user.id]);
    const state = await dbGet<{
      streak_days: number;
      last_session_date: string | null;
      total_sessions_completed: number;
      total_questions_solved: number;
    }>('SELECT * FROM nudge_user_state WHERE user_id = ?', [user.id]);

    let nextStreak = state?.streak_days || 0;
    const lastDate = state?.last_session_date || null;

    if (lastDate !== today) {
      if (lastDate) {
        const diffDays = Math.floor(
          (new Date(today).getTime() - new Date(lastDate).getTime()) / (1000 * 60 * 60 * 24)
        );
        nextStreak = diffDays === 1 ? nextStreak + 1 : 1;
      } else {
        nextStreak = 1;
      }
    } else if (nextStreak === 0) {
      nextStreak = 1;
    }

    await dbRun(
      `UPDATE nudge_user_state
       SET streak_days = ?,
           last_session_date = ?,
           total_sessions_completed = total_sessions_completed + 1,
           total_questions_solved = total_questions_solved + ?,
           preferred_exam = ?,
           preferred_energy = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE user_id = ?`,
      [nextStreak, today, results.length, exam, energy, user.id]
    );

    // Reward gentle XP into shared UnMocked Pro users table as well (+15 XP per completed warm-up!)
    await dbRun('UPDATE users SET xp = COALESCE(xp, 0) + 15 WHERE id = ?', [user.id]);
    const updatedUser = await dbGet<{ xp: number }>('SELECT xp FROM users WHERE id = ?', [user.id]);

    return NextResponse.json({
      ok: true,
      streakDays: nextStreak,
      totalSessionsCompleted: (state?.total_sessions_completed || 0) + 1,
      totalQuestionsSolved: (state?.total_questions_solved || 0) + results.length,
      xp: updatedUser?.xp ?? (user.xp || 0) + 15,
    });
  } catch (err) {
    console.error('[Nudge Warmup Complete Error]:', err);
    return NextResponse.json({ error: 'Failed to save warm-up session.' }, { status: 500 });
  }
}
