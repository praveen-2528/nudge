import { NextRequest, NextResponse } from 'next/server';
import { dbRun } from '@/lib/server/db';
import { getCurrentUser } from '@/lib/server/auth';
import { getTodayDateString } from '@/lib/server/dailyMailCore';

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: true, guest: true });
  }

  try {
    const body = await req.json();
    const durationSeconds = Math.max(1, Number(body.durationSeconds || 0));
    const topicName = String(body.topicName || 'General Practice');
    const mode = body.mode === 'stopwatch' ? 'stopwatch' : 'countdown';
    const studyDate = String(body.date || getTodayDateString());
    const timestampLabel = String(
      body.timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    );
    const clientId = String(body.id || `sess_${Date.now()}`);

    await dbRun(
      `INSERT INTO nudge_study_sessions (client_id, user_id, study_date, timestamp_label, duration_seconds, topic_name, mode)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [clientId, user.id, studyDate, timestampLabel, durationSeconds, topicName, mode]
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[Nudge Study Log Error]:', err);
    return NextResponse.json({ error: 'Failed to save study session.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: true, guest: true });
  }

  try {
    const body = await req.json();
    const dailyGoalSeconds = Math.max(1800, Number(body.dailyGoalSeconds || 14400));
    await dbRun('INSERT OR IGNORE INTO nudge_user_state (user_id) VALUES (?)', [user.id]);
    await dbRun(
      'UPDATE nudge_user_state SET daily_goal_seconds = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
      [dailyGoalSeconds, user.id]
    );
    return NextResponse.json({ ok: true, dailyGoalSeconds });
  } catch (err) {
    console.error('[Nudge Goal Update Error]:', err);
    return NextResponse.json({ error: 'Failed to update daily goal.' }, { status: 500 });
  }
}
