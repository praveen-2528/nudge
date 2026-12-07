import { NextRequest, NextResponse } from 'next/server';
import { dbAll, dbGet, dbRun } from '@/lib/server/db';
import { getCurrentUser } from '@/lib/server/auth';

interface NoteRow {
  id: string;
  kind: 'note' | 'checkbox';
  content: string;
  topic_tag: string | null;
  is_checked: number;
  is_pinned: number;
  created_at: number;
  updated_at: number;
}

function mapNoteRow(row: NoteRow) {
  return {
    id: row.id,
    kind: row.kind === 'checkbox' ? 'checkbox' : 'note',
    content: row.content,
    topicTag: row.topic_tag || undefined,
    isChecked: row.is_checked === 1,
    isPinned: row.is_pinned === 1,
    createdAt: Number(row.created_at),
    updatedAt: Number(row.updated_at),
  };
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ notes: [], guest: true });

  try {
    const rows = await dbAll<NoteRow>(
      'SELECT * FROM nudge_notes WHERE user_id = ? ORDER BY is_pinned DESC, is_checked ASC, updated_at DESC',
      [user.id]
    );
    return NextResponse.json({ notes: rows.map(mapNoteRow) });
  } catch (err) {
    console.error('[Nudge Notes GET Error]:', err);
    return NextResponse.json({ error: 'Failed to load notes.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: true, guest: true });

  try {
    const body = await req.json();
    const id = String(body?.id || '').trim();
    const content = String(body?.content || '').trim();
    const kind = body?.kind === 'checkbox' ? 'checkbox' : 'note';
    if (!id || !content) {
      return NextResponse.json({ error: 'Note id and content are required.' }, { status: 400 });
    }
    const now = Date.now();
    await dbRun(
      `INSERT INTO nudge_notes
       (id, user_id, kind, content, topic_tag, is_checked, is_pinned, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, id) DO UPDATE SET
         kind = excluded.kind,
         content = excluded.content,
         topic_tag = excluded.topic_tag,
         is_checked = excluded.is_checked,
         is_pinned = excluded.is_pinned,
         updated_at = excluded.updated_at`,
      [
        id,
        user.id,
        kind,
        content,
        body?.topicTag ? String(body.topicTag).trim() : null,
        body?.isChecked ? 1 : 0,
        body?.isPinned ? 1 : 0,
        Number(body?.createdAt || now),
        Number(body?.updatedAt || now),
      ]
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[Nudge Notes POST Error]:', err);
    return NextResponse.json({ error: 'Failed to save note.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: true, guest: true });

  try {
    const body = await req.json();
    const id = String(body?.id || '').trim();
    if (!id) {
      return NextResponse.json({ error: 'Note id is required.' }, { status: 400 });
    }
    const existing = await dbGet<NoteRow>(
      'SELECT * FROM nudge_notes WHERE id = ? AND user_id = ?',
      [id, user.id]
    );
    if (!existing) {
      return NextResponse.json({ error: 'Note not found.' }, { status: 404 });
    }

    const nextKind =
      body.kind === 'checkbox' || body.kind === 'note' ? body.kind : existing.kind;
    const nextContent =
      typeof body.content === 'string' && body.content.trim()
        ? body.content.trim()
        : existing.content;
    const nextTopicTag =
      body.topicTag === undefined
        ? existing.topic_tag
        : body.topicTag
        ? String(body.topicTag).trim()
        : null;
    const nextChecked =
      typeof body.isChecked === 'boolean' ? (body.isChecked ? 1 : 0) : existing.is_checked;
    const nextPinned =
      typeof body.isPinned === 'boolean' ? (body.isPinned ? 1 : 0) : existing.is_pinned;

    await dbRun(
      `UPDATE nudge_notes
       SET kind = ?, content = ?, topic_tag = ?, is_checked = ?, is_pinned = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`,
      [
        nextKind,
        nextContent,
        nextTopicTag,
        nextChecked,
        nextPinned,
        Number(body.updatedAt || Date.now()),
        id,
        user.id,
      ]
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[Nudge Notes PATCH Error]:', err);
    return NextResponse.json({ error: 'Failed to update note.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: true, guest: true });

  try {
    const id = req.nextUrl.searchParams.get('id');
    const clearChecked = req.nextUrl.searchParams.get('clearChecked') === '1';

    if (clearChecked) {
      await dbRun('DELETE FROM nudge_notes WHERE user_id = ? AND is_checked = 1', [user.id]);
    } else if (id) {
      await dbRun('DELETE FROM nudge_notes WHERE id = ? AND user_id = ?', [id, user.id]);
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[Nudge Notes DELETE Error]:', err);
    return NextResponse.json({ error: 'Failed to delete note.' }, { status: 500 });
  }
}
