import { NextRequest, NextResponse } from 'next/server';
import { dbRun } from '@/lib/server/db';
import { getCurrentUser } from '@/lib/server/auth';
import { getTodayDateString } from '@/lib/server/dailyMailCore';

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: true, guest: true });

  try {
    const item = await req.json();
    const id = String(item?.id || '').trim();
    const title = String(item?.title || '').trim();
    if (!id || !title) {
      return NextResponse.json({ error: 'Agenda id and title are required.' }, { status: 400 });
    }
    const agendaDate = String(item.date || getTodayDateString());
    await dbRun(
      `INSERT INTO nudge_agenda_items
       (id, user_id, agenda_date, title, estimated_minutes, is_completed, is_user_added, source_topic_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, id) DO UPDATE SET
         agenda_date = excluded.agenda_date,
         title = excluded.title,
         estimated_minutes = excluded.estimated_minutes,
         is_completed = excluded.is_completed,
         is_user_added = excluded.is_user_added,
         source_topic_id = excluded.source_topic_id`,
      [
        id,
        user.id,
        agendaDate,
        title,
        Number(item.estimatedMinutes || 25),
        item.isCompleted ? 1 : 0,
        item.isUserAdded === false ? 0 : 1,
        item.sourceTopicId || null,
        Number(item.createdAt || Date.now()),
      ]
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[Nudge Agenda POST Error]:', err);
    return NextResponse.json({ error: 'Failed to save agenda item.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: true, guest: true });

  try {
    const body = await req.json();
    await dbRun(
      'UPDATE nudge_agenda_items SET is_completed = ? WHERE id = ? AND user_id = ?',
      [body.isCompleted ? 1 : 0, String(body.id), user.id]
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[Nudge Agenda PATCH Error]:', err);
    return NextResponse.json({ error: 'Failed to update agenda item.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: true, guest: true });

  try {
    const id = req.nextUrl.searchParams.get('id');
    const clearCompleted = req.nextUrl.searchParams.get('clearCompleted') === '1';
    const agendaDate = req.nextUrl.searchParams.get('date') || getTodayDateString();

    if (clearCompleted) {
      await dbRun(
        'DELETE FROM nudge_agenda_items WHERE user_id = ? AND agenda_date = ? AND is_completed = 1',
        [user.id, agendaDate]
      );
    } else if (id) {
      await dbRun('DELETE FROM nudge_agenda_items WHERE id = ? AND user_id = ?', [id, user.id]);
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[Nudge Agenda DELETE Error]:', err);
    return NextResponse.json({ error: 'Failed to delete agenda item.' }, { status: 500 });
  }
}
