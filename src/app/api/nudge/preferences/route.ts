import { NextRequest, NextResponse } from 'next/server';
import { dbRun } from '@/lib/server/db';
import { getCurrentUser } from '@/lib/server/auth';

const VALID_EXAMS = new Set(['all', 'ssc_cgl', 'banking', 'gate', 'semester']);

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: true, guest: true });
  }

  try {
    const body = await req.json();
    const rawExam = String(body.exam || 'all').trim();
    const exam = VALID_EXAMS.has(rawExam) ? rawExam : 'all';
    const stage = String(body.stage || 'all').trim().slice(0, 40) || 'all';

    await dbRun('INSERT OR IGNORE INTO nudge_user_state (user_id) VALUES (?)', [user.id]);
    await dbRun(
      `UPDATE nudge_user_state
       SET preferred_exam = ?,
           preferred_stage = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE user_id = ?`,
      [exam, stage, user.id]
    );

    return NextResponse.json({ ok: true, exam, stage });
  } catch (err) {
    console.error('[Nudge Preferences Error]:', err);
    return NextResponse.json({ error: 'Failed to save exam preference.' }, { status: 500 });
  }
}
