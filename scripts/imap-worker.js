/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3');
const cron = require('node-cron');
const { syncDailyEmailsOnce } = require('../src/lib/server/dailyMailCore');

function loadEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

loadEnv(path.resolve(process.cwd(), '.env'));
loadEnv(path.resolve(process.cwd(), '.env.local'));

const dbPath = process.env.DATABASE_PATH
  ? path.resolve(process.env.DATABASE_PATH)
  : path.resolve(process.cwd(), 'data', 'unmocked.db');

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

function openWorkerDb() {
  return new Promise((resolve, reject) => {
    const db = new (sqlite3.verbose().Database)(dbPath, (err) => {
      if (err) return reject(err);
      db.serialize(() => {
        db.run('PRAGMA journal_mode = WAL');
        db.run('PRAGMA busy_timeout = 5000');
        db.run('PRAGMA foreign_keys = ON');
        db.run(`
          CREATE TABLE IF NOT EXISTS daily_updates (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            date TEXT NOT NULL,
            exam_name TEXT NOT NULL,
            content TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(date, exam_name)
          )
        `);
        db.run(
          `
          CREATE TABLE IF NOT EXISTS nudge_daily_packs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            pack_date TEXT NOT NULL,
            exam_category TEXT NOT NULL,
            exam_name TEXT NOT NULL,
            main_topic TEXT,
            subject_name TEXT,
            estimated_minutes INTEGER DEFAULT 30,
            warmup_questions_json TEXT NOT NULL DEFAULT '[]',
            focus_patterns_json TEXT NOT NULL DEFAULT '[]',
            agenda_tasks_json TEXT NOT NULL DEFAULT '[]',
            current_affairs_json TEXT NOT NULL DEFAULT '[]',
            unmocked_blueprint_id TEXT,
            raw_email_subject TEXT,
            source_sender TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(pack_date, exam_category, exam_name)
          )
        `
        );
        db.run(
          "ALTER TABLE nudge_daily_packs ADD COLUMN current_affairs_json TEXT NOT NULL DEFAULT '[]'",
          () => resolve(db)
        );
      });
    });
  });
}

async function main() {
  const db = await openWorkerDb();
  const dbRun = (sql, params = []) =>
    new Promise((resolve, reject) => {
      db.run(sql, params, function (err) {
        if (err) reject(err);
        else resolve({ lastID: this?.lastID ?? 0, changes: this?.changes ?? 0 });
      });
    });
  const dbAll = (sql, params = []) =>
    new Promise((resolve, reject) => {
      db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      });
    });

  let isRunning = false;
  async function runSync(trigger) {
    if (isRunning) {
      console.log(`[nudge-imap-worker] (${trigger}) Previous sync still running, skipping.`);
      return;
    }
    isRunning = true;
    try {
      const res = await syncDailyEmailsOnce({ dbRun, dbAll });
      console.log(`[nudge-imap-worker] (${trigger})`, JSON.stringify(res));
    } catch (error) {
      console.error(`[nudge-imap-worker] (${trigger}) Sync failed:`, error?.message || error);
    } finally {
      isRunning = false;
    }
  }

  console.log(`[nudge-imap-worker] Connected to shared SQLite DB: ${dbPath}`);
  await runSync('startup');

  const cronExpr = process.env.IMAP_CRON || '*/30 * * * *';
  const task = cron.schedule(cronExpr, () => {
    runSync('cron');
  });
  console.log(`[nudge-imap-worker] Scheduled IMAP sync with cron "${cronExpr}"`);

  const shutdown = (signal) => {
    console.log(`[nudge-imap-worker] Received ${signal}, shutting down cleanly...`);
    task.stop();
    db.close(() => process.exit(0));
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('[nudge-imap-worker] Fatal startup error:', err);
  process.exit(1);
});
