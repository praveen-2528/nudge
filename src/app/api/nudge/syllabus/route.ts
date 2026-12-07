import { NextRequest, NextResponse } from 'next/server';
import { dbRun } from '@/lib/server/db';
import { getCurrentUser } from '@/lib/server/auth';

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: true, guest: true });

  try {
    const body = await req.json();
    const problemId = String(body.problemId || '').trim();
    const topicId = String(body.topicId || '').trim();
    if (!problemId || !topicId) {
      return NextResponse.json({ error: 'topicId and problemId are required.' }, { status: 400 });
    }
    await dbRun(
      `INSERT INTO nudge_syllabus_progress (user_id, problem_id, topic_id, status, is_striked, updated_at)
       VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(user_id, topic_id, problem_id) DO UPDATE SET
         status = excluded.status,
         is_striked = excluded.is_striked,
         updated_at = CURRENT_TIMESTAMP`,
      [
        user.id,
        problemId,
        topicId,
        String(body.status || 'to_practice'),
        body.isStriked ? 1 : 0,
      ]
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[Nudge Syllabus POST Error]:', err);
    return NextResponse.json({ error: 'Failed to save syllabus progress.' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: true, guest: true });

  try {
    const topic = await req.json();
    const topicId = String(topic?.id || '').trim();
    if (!topicId) {
      return NextResponse.json({ error: 'Topic id is required.' }, { status: 400 });
    }
    await dbRun(
      `INSERT INTO nudge_custom_topics (id, user_id, topic_json)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id, id) DO UPDATE SET
         topic_json = excluded.topic_json`,
      [topicId, user.id, JSON.stringify(topic)]
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[Nudge Syllabus PUT Error]:', err);
    return NextResponse.json({ error: 'Failed to save custom topic.' }, { status: 500 });
  }
}
