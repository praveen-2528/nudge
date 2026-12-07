import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import sqlite3 from 'sqlite3';
import { NextRequest, NextResponse } from 'next/server';
import { closeDb, dbAll, dbGet, dbRun, getDatabasePath, getDb } from '@/lib/server/db';
import { signInternalAction } from '@/lib/server/auth';
import {
  getUploadDeletionTargets,
  getUploadLockPath,
  isUploadLocked,
  resolveExpectedUploadToken,
  verifyUploadToken,
} from '../../../upload-db/setupHelper';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_DB_BYTES = 100 * 1024 * 1024;
const SQLITE_MAGIC = 'SQLite format 3\0';

function getUnmockedInternalBaseUrl(): string {
  const explicit = process.env.UNMOCKED_INTERNAL_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, '');
  const port = process.env.UNMOCKED_PORT || '3001';
  return `http://127.0.0.1:${port}`;
}

async function notifyUnmockedDb(action: 'quiesce' | 'reopen'): Promise<{ reachable: boolean }> {
  const ts = Date.now();
  const sig = signInternalAction(action, ts);
  try {
    const res = await fetch(`${getUnmockedInternalBaseUrl()}/api/internal/db-${action}`, {
      method: 'POST',
      headers: {
        'x-nudge-internal-ts': String(ts),
        'x-nudge-internal-sig': sig,
      },
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`unmocked-api ${action} failed (${res.status}): ${text}`);
    }
    return { reachable: true };
  } catch (err) {
    const code = (err as { cause?: { code?: string }; code?: string })?.cause?.code ||
      (err as { code?: string })?.code;
    if (code === 'ECONNREFUSED') {
      return { reachable: false };
    }
    throw err;
  }
}

async function inspectUploadedSqlite(filePath: string): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const conn = new sqlite3.Database(filePath, sqlite3.OPEN_READONLY, (openErr) => {
      if (openErr) {
        reject(new Error(`Invalid SQLite database: ${openErr.message}`));
        return;
      }

      conn.get('PRAGMA integrity_check', (intErr, intRow: { integrity_check?: string } | undefined) => {
        const checkVal = intRow ? Object.values(intRow)[0] : '';
        if (intErr || checkVal !== 'ok') {
          conn.close(() => reject(new Error('Uploaded database failed SQLite integrity check.')));
          return;
        }

        conn.all(
          "SELECT name FROM sqlite_master WHERE type='table'",
          (tblErr, rows: { name: string }[]) => {
            if (tblErr) {
              conn.close(() => reject(new Error('Unable to inspect tables in uploaded database.')));
              return;
            }
            const names = new Set((rows || []).map(r => r.name));
            const required = ['users', 'blueprints', 'test_results'];
            const missing = required.filter(t => !names.has(t));
            conn.close(() => {
              if (missing.length > 0) {
                reject(
                  new Error(
                    `Uploaded file is missing required UnMocked tables: ${missing.join(', ')}.`
                  )
                );
              } else {
                resolve();
              }
            });
          }
        );
      });
    });
  });
}

function removeWalSidecars(dbPath: string): void {
  fs.rmSync(`${dbPath}-wal`, { force: true });
  fs.rmSync(`${dbPath}-shm`, { force: true });
}

interface PreservedDailyPackRow {
  pack_date: string;
  exam_category: string;
  exam_name: string;
  main_topic: string | null;
  subject_name: string | null;
  estimated_minutes: number;
  warmup_questions_json: string;
  focus_patterns_json: string;
  agenda_tasks_json: string;
  current_affairs_json: string;
  unmocked_blueprint_id: string | null;
  raw_email_subject: string | null;
  source_sender: string | null;
}

interface PreservedDailyUpdateRow {
  date: string;
  exam_name: string;
  content: string;
}

async function capturePreUploadDailyRows(): Promise<{
  nudgePacks: PreservedDailyPackRow[];
  dailyUpdates: PreservedDailyUpdateRow[];
}> {
  let nudgePacks: PreservedDailyPackRow[] = [];
  let dailyUpdates: PreservedDailyUpdateRow[] = [];
  try {
    nudgePacks = await dbAll<PreservedDailyPackRow>(
      'SELECT pack_date, exam_category, exam_name, main_topic, subject_name, estimated_minutes, warmup_questions_json, focus_patterns_json, agenda_tasks_json, current_affairs_json, unmocked_blueprint_id, raw_email_subject, source_sender FROM nudge_daily_packs'
    );
  } catch {
    nudgePacks = [];
  }
  try {
    dailyUpdates = await dbAll<PreservedDailyUpdateRow>(
      'SELECT date, exam_name, content FROM daily_updates'
    );
  } catch {
    dailyUpdates = [];
  }
  return { nudgePacks, dailyUpdates };
}

export async function GET() {
  const dbPath = getDatabasePath();
  if (isUploadLocked(dbPath)) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }
  const tokenInfo = resolveExpectedUploadToken();
  return NextResponse.json({
    available: true,
    configured: tokenInfo.configured,
    tokenMode: tokenInfo.mode,
    targetDbFilename: path.basename(dbPath),
  });
}

export async function POST(req: NextRequest) {
  const dbPath = getDatabasePath();
  if (isUploadLocked(dbPath)) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  const tokenInfo = resolveExpectedUploadToken();
  if (!tokenInfo.configured) {
    return NextResponse.json(
      { error: 'Set DB_UPLOAD_TOKEN or NUDGE_AUTH_SECRET in .env before uploading.' },
      { status: 403 }
    );
  }

  let stagingPath = '';
  let backupPath = '';
  let expressQuiesced = false;
  let swapped = false;

  try {
    const formData = await req.formData();
    const providedToken = String(
      req.headers.get('x-db-upload-token') || formData.get('token') || ''
    );
    if (!providedToken || !verifyUploadToken(providedToken, tokenInfo.token)) {
      return NextResponse.json({ error: 'Invalid setup token.' }, { status: 401 });
    }

    const uploaded = formData.get('file');
    if (!uploaded || typeof (uploaded as File).arrayBuffer !== 'function') {
      return NextResponse.json({ error: 'Missing SQLite database file.' }, { status: 400 });
    }

    const buf = Buffer.from(await (uploaded as File).arrayBuffer());
    if (buf.length < 4096 || buf.length > MAX_DB_BYTES) {
      return NextResponse.json(
        { error: 'Database file size must be between 4 KB and 100 MB.' },
        { status: 400 }
      );
    }
    if (buf.subarray(0, 16).toString('utf8') !== SQLITE_MAGIC) {
      return NextResponse.json(
        { error: 'File is not a valid SQLite 3 database.' },
        { status: 400 }
      );
    }

    const dbDir = path.dirname(dbPath);
    fs.mkdirSync(dbDir, { recursive: true });
    stagingPath = path.join(
      dbDir,
      `.upload-staging-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.db`
    );
    fs.writeFileSync(stagingPath, buf);

    await inspectUploadedSqlite(stagingPath);

    const preservedDaily = fs.existsSync(dbPath)
      ? await capturePreUploadDailyRows()
      : { nudgePacks: [], dailyUpdates: [] };

    const quiesceRes = await notifyUnmockedDb('quiesce');
    expressQuiesced = quiesceRes.reachable;
    await closeDb();

    if (fs.existsSync(dbPath)) {
      backupPath = `${dbPath}.pre-upload-${Date.now()}.bak`;
      fs.copyFileSync(dbPath, backupPath);
    }
    removeWalSidecars(dbPath);

    swapped = true;
    fs.renameSync(stagingPath, dbPath);
    stagingPath = '';

    await getDb();

    for (const pack of preservedDaily.nudgePacks) {
      await dbRun(
        `INSERT OR IGNORE INTO nudge_daily_packs
         (pack_date, exam_category, exam_name, main_topic, subject_name, estimated_minutes, warmup_questions_json, focus_patterns_json, agenda_tasks_json, current_affairs_json, unmocked_blueprint_id, raw_email_subject, source_sender)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          pack.pack_date,
          pack.exam_category,
          pack.exam_name,
          pack.main_topic,
          pack.subject_name,
          pack.estimated_minutes,
          pack.warmup_questions_json,
          pack.focus_patterns_json,
          pack.agenda_tasks_json,
          pack.current_affairs_json,
          pack.unmocked_blueprint_id,
          pack.raw_email_subject,
          pack.source_sender,
        ]
      );
    }
    for (const upd of preservedDaily.dailyUpdates) {
      await dbRun(
        'INSERT OR IGNORE INTO daily_updates (date, exam_name, content) VALUES (?, ?, ?)',
        [upd.date, upd.exam_name, upd.content]
      );
    }

    const reopenRes = await notifyUnmockedDb('reopen');

    const userCount = (await dbGet<{ c: number }>('SELECT COUNT(*) AS c FROM users'))?.c ?? 0;
    const resultCount =
      (await dbGet<{ c: number }>('SELECT COUNT(*) AS c FROM test_results'))?.c ?? 0;
    const blueprintCount =
      (await dbGet<{ c: number }>('SELECT COUNT(*) AS c FROM blueprints'))?.c ?? 0;
    const nudgeTables = await dbAll<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'nudge_%'"
    );
    const integRow = await dbGet<Record<string, string>>('PRAGMA integrity_check');
    const integrity = integRow ? String(Object.values(integRow)[0] || '') : 'unknown';

    const stats = {
      users: userCount,
      testResults: resultCount,
      blueprints: blueprintCount,
      nudgeTablesCount: nudgeTables.length,
      integrity,
    };

    const deletedPaths: string[] = [];
    const deletionTargets = getUploadDeletionTargets();
    fs.writeFileSync(
      getUploadLockPath(dbPath),
      JSON.stringify(
        {
          completedAt: new Date().toISOString(),
          expressSynced: reopenRes.reachable,
          stats,
        },
        null,
        2
      )
    );
    for (const target of deletionTargets) {
      if (fs.existsSync(target)) {
        fs.rmSync(target, { recursive: true, force: true });
        deletedPaths.push(path.relative(process.cwd(), target).replace(/\\/g, '/'));
      }
    }

    return NextResponse.json({
      ok: true,
      stats,
      expressSynced: reopenRes.reachable,
      deletedPaths,
    });
  } catch (err) {
    if (stagingPath && fs.existsSync(stagingPath)) {
      fs.rmSync(stagingPath, { force: true });
    }
    if (swapped && backupPath && fs.existsSync(backupPath)) {
      try {
        await closeDb();
        removeWalSidecars(dbPath);
        fs.copyFileSync(backupPath, dbPath);
        await getDb();
      } catch {
        // Best-effort restore
      }
    }
    if (expressQuiesced || swapped) {
      await notifyUnmockedDb('reopen').catch(() => {});
    }

    const message = err instanceof Error ? err.message : 'Database upload failed.';
    const status = /Invalid SQLite|missing required|between 4 KB|not a valid SQLite|Missing SQLite/i.test(
      message
    )
      ? 400
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
