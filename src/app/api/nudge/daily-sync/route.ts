import { NextRequest, NextResponse } from 'next/server';
import { dbAll, dbRun } from '@/lib/server/db';
import { getCurrentUser } from '@/lib/server/auth';
import {
  parseDailyMailContent,
  saveDailyPackToDb,
  syncDailyEmailsOnce,
} from '@/lib/server/dailyMailCore';

export async function GET() {
  try {
    const rows = await dbAll(
      'SELECT pack_date, exam_category, exam_name, main_topic, subject_name, estimated_minutes, warmup_questions_json, focus_patterns_json, agenda_tasks_json, current_affairs_json, unmocked_blueprint_id, created_at FROM nudge_daily_packs ORDER BY pack_date DESC, id DESC LIMIT 10'
    );
    return NextResponse.json({ packs: rows });
  } catch (err) {
    console.error('[Nudge DailySync GET Error]:', err);
    return NextResponse.json({ error: 'Failed to load daily packs.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const syncSecret = (process.env.NUDGE_SYNC_SECRET || '').trim();
    const headerSecret =
      req.headers.get('x-nudge-sync-secret') ||
      req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim() ||
      '';
    const hasValidSecret = Boolean(syncSecret && headerSecret && headerSecret === syncSecret);
    const user = hasValidSecret ? null : await getCurrentUser();

    if (!hasValidSecret && !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));

    // Option 1: Direct sample / webhook mail ingestion (requires sync secret when configured, or authenticated user)
    if (body.rawEmailText) {
      if (syncSecret && !hasValidSecret && !user?.is_admin) {
        return NextResponse.json({ error: 'Forbidden: sync secret or admin required.' }, { status: 403 });
      }
      const pack = parseDailyMailContent({
        text: String(body.rawEmailText),
        subject: String(body.subject || 'Daily Nudge Digest'),
      });
      if (!pack) {
        return NextResponse.json(
          { error: 'Could not recognize daily mail structure in the provided content.' },
          { status: 400 }
        );
      }
      await saveDailyPackToDb({ dbRun, dbAll }, pack, {
        subject: String(body.subject || 'Manual / Sample Daily Mail'),
        sender: String(body.sender || 'manual'),
      });
      return NextResponse.json({ ok: true, imported: 1, pack });
    }

    // Option 2: Live IMAP mailbox sync
    const res = await syncDailyEmailsOnce({ dbRun, dbAll }, {
      lookbackDays: Number(body.lookbackDays || 2),
    });
    return NextResponse.json(res);
  } catch (err) {
    console.error('[Nudge DailySync POST Error]:', err);
    return NextResponse.json(
      { error: 'Failed to sync daily email.', detail: (err as Error).message },
      { status: 500 }
    );
  }
}
