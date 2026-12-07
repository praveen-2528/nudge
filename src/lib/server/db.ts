import fs from 'fs';
import path from 'path';
import sqlite3 from 'sqlite3';

export interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  profile_pic: string | null;
  is_admin: number | boolean;
  xp?: number;
  created_at?: string;
}

const DEFAULT_DB_PATH = path.resolve(process.cwd(), 'data', 'unmocked.db');

export function getDatabasePath(): string {
  return process.env.DATABASE_PATH
    ? path.resolve(process.env.DATABASE_PATH)
    : DEFAULT_DB_PATH;
}

interface GlobalDbHolder {
  __nudgeDb?: sqlite3.Database;
  __nudgeDbInitPromise?: Promise<sqlite3.Database>;
}

const globalHolder = globalThis as unknown as GlobalDbHolder;

function initSchema(db: sqlite3.Database): Promise<sqlite3.Database> {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run('PRAGMA journal_mode = WAL');
      db.run('PRAGMA busy_timeout = 5000');
      db.run('PRAGMA foreign_keys = ON');

      // Shared with unmocked-pro
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          profile_pic TEXT,
          is_admin BOOLEAN DEFAULT 0,
          xp INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Safe migration if connected to an older unmocked.db
      db.run('ALTER TABLE users ADD COLUMN xp INTEGER DEFAULT 0', () => {});

      db.run(`
        CREATE TABLE IF NOT EXISTS reset_tokens (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          token TEXT NOT NULL,
          expires_at DATETIME NOT NULL,
          FOREIGN KEY (user_id) REFERENCES users (id)
        )
      `);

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

      db.run(`
        CREATE TABLE IF NOT EXISTS todos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          title TEXT NOT NULL,
          tag TEXT,
          is_completed BOOLEAN DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id)
        )
      `);

      // Nudge-specific tables (prefixed cleanly inside the same unmocked.db)
      db.run(`
        CREATE TABLE IF NOT EXISTS nudge_email_otps (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          email TEXT NOT NULL,
          otp_hash TEXT NOT NULL,
          attempts INTEGER DEFAULT 0,
          expires_at DATETIME NOT NULL,
          used_at DATETIME,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id)
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS nudge_user_state (
          user_id INTEGER PRIMARY KEY,
          streak_days INTEGER DEFAULT 0,
          last_session_date TEXT,
          total_sessions_completed INTEGER DEFAULT 0,
          total_questions_solved INTEGER DEFAULT 0,
          preferred_exam TEXT DEFAULT 'all',
          preferred_stage TEXT DEFAULT 'all',
          preferred_energy TEXT DEFAULT 'neutral',
          daily_goal_seconds INTEGER DEFAULT 14400,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id)
        )
      `);

      // Safe migration for existing DBs before preferred_stage existed
      db.run("ALTER TABLE nudge_user_state ADD COLUMN preferred_stage TEXT DEFAULT 'all'", () => {});

      db.run(`
        CREATE TABLE IF NOT EXISTS nudge_study_sessions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          client_id TEXT,
          user_id INTEGER NOT NULL,
          study_date TEXT NOT NULL,
          timestamp_label TEXT NOT NULL,
          duration_seconds INTEGER NOT NULL,
          topic_name TEXT NOT NULL,
          mode TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id)
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS nudge_agenda_items (
          id TEXT NOT NULL,
          user_id INTEGER NOT NULL,
          agenda_date TEXT NOT NULL,
          title TEXT NOT NULL,
          estimated_minutes INTEGER DEFAULT 25,
          is_completed BOOLEAN DEFAULT 0,
          is_user_added BOOLEAN DEFAULT 1,
          source_topic_id TEXT,
          created_at INTEGER NOT NULL,
          PRIMARY KEY (user_id, id),
          FOREIGN KEY (user_id) REFERENCES users (id)
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS nudge_syllabus_progress (
          user_id INTEGER NOT NULL,
          problem_id TEXT NOT NULL,
          topic_id TEXT NOT NULL,
          status TEXT DEFAULT 'to_practice',
          is_striked BOOLEAN DEFAULT 0,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (user_id, topic_id, problem_id),
          FOREIGN KEY (user_id) REFERENCES users (id)
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS nudge_custom_topics (
          id TEXT NOT NULL,
          user_id INTEGER NOT NULL,
          topic_json TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (user_id, id),
          FOREIGN KEY (user_id) REFERENCES users (id)
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS nudge_question_history (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          question_id TEXT NOT NULL,
          topic_id TEXT NOT NULL,
          rating TEXT NOT NULL,
          time_spent_sec INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id)
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS nudge_notes (
          id TEXT NOT NULL,
          user_id INTEGER NOT NULL,
          kind TEXT NOT NULL DEFAULT 'note',
          content TEXT NOT NULL,
          topic_tag TEXT,
          is_checked BOOLEAN DEFAULT 0,
          is_pinned BOOLEAN DEFAULT 0,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL,
          PRIMARY KEY (user_id, id),
          FOREIGN KEY (user_id) REFERENCES users (id)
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
      `,
        (err) => {
          if (err) {
            reject(err);
            return;
          }
          migrateCompositeKeys(db)
            .then(() => resolve(db))
            .catch(reject);
        }
      );
    });
  });
}

function rawAll<T = Record<string, unknown>>(db: sqlite3.Database, sql: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    db.all(sql, [], (err, rows) => {
      if (err) reject(err);
      else resolve((rows || []) as T[]);
    });
  });
}

function rawRun(db: sqlite3.Database, sql: string, params: unknown[] = []): Promise<void> {
  return new Promise((resolve, reject) => {
    db.run(sql, params, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

function extractLegacyDailyExamName(content: string): string {
  try {
    const parsed = JSON.parse(content) as Record<string, unknown>;
    const candidate = parsed.exam_name || parsed.exam;
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim();
    }
  } catch {
    // Plain-text fallback
  }
  const match = String(content || '').match(/^(?:Exam|Exam Name)\s*:\s*(.+)$/im);
  return match?.[1]?.trim() || 'General Practice';
}

async function getUniqueIndexColumnSets(db: sqlite3.Database, tableName: string): Promise<string[][]> {
  const indexes = await rawAll<{ name: string; unique: number }>(db, `PRAGMA index_list('${tableName}')`);
  const sets: string[][] = [];
  for (const idx of indexes) {
    if (!idx.unique) continue;
    const idxCols = await rawAll<{ name: string }>(
      db,
      `PRAGMA index_info("${String(idx.name).replace(/"/g, '""')}")`
    );
    sets.push(idxCols.map((c) => c.name));
  }
  return sets;
}

async function migrateCompositeKeys(db: sqlite3.Database): Promise<void> {
  await rawRun(db, 'BEGIN IMMEDIATE');
  try {
    // 1. Migrate nudge_agenda_items to PRIMARY KEY (user_id, id)
    const agendaCols = await rawAll<{ pk: number }>(db, "PRAGMA table_info('nudge_agenda_items')");
    if (agendaCols.filter((c) => c.pk > 0).length < 2) {
      await rawRun(db, 'DROP TABLE IF EXISTS nudge_agenda_items_v2');
      await rawRun(
        db,
        `CREATE TABLE nudge_agenda_items_v2 (
          id TEXT NOT NULL,
          user_id INTEGER NOT NULL,
          agenda_date TEXT NOT NULL,
          title TEXT NOT NULL,
          estimated_minutes INTEGER DEFAULT 25,
          is_completed BOOLEAN DEFAULT 0,
          is_user_added BOOLEAN DEFAULT 1,
          source_topic_id TEXT,
          created_at INTEGER NOT NULL,
          PRIMARY KEY (user_id, id),
          FOREIGN KEY (user_id) REFERENCES users (id)
        )`
      );
      await rawRun(
        db,
        `INSERT OR IGNORE INTO nudge_agenda_items_v2
         (id, user_id, agenda_date, title, estimated_minutes, is_completed, is_user_added, source_topic_id, created_at)
         SELECT id, user_id, agenda_date, title, estimated_minutes, is_completed, is_user_added, source_topic_id, created_at
         FROM nudge_agenda_items`
      );
      await rawRun(db, 'DROP TABLE nudge_agenda_items');
      await rawRun(db, 'ALTER TABLE nudge_agenda_items_v2 RENAME TO nudge_agenda_items');
    }

    // 2. Migrate nudge_custom_topics to PRIMARY KEY (user_id, id)
    const customCols = await rawAll<{ pk: number }>(db, "PRAGMA table_info('nudge_custom_topics')");
    if (customCols.filter((c) => c.pk > 0).length < 2) {
      await rawRun(db, 'DROP TABLE IF EXISTS nudge_custom_topics_v2');
      await rawRun(
        db,
        `CREATE TABLE nudge_custom_topics_v2 (
          id TEXT NOT NULL,
          user_id INTEGER NOT NULL,
          topic_json TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (user_id, id),
          FOREIGN KEY (user_id) REFERENCES users (id)
        )`
      );
      await rawRun(
        db,
        `INSERT OR IGNORE INTO nudge_custom_topics_v2 (id, user_id, topic_json, created_at)
         SELECT id, user_id, topic_json, created_at FROM nudge_custom_topics`
      );
      await rawRun(db, 'DROP TABLE nudge_custom_topics');
      await rawRun(db, 'ALTER TABLE nudge_custom_topics_v2 RENAME TO nudge_custom_topics');
    }

    // 3. Migrate nudge_syllabus_progress to PRIMARY KEY (user_id, topic_id, problem_id)
    const progCols = await rawAll<{ pk: number }>(db, "PRAGMA table_info('nudge_syllabus_progress')");
    if (progCols.filter((c) => c.pk > 0).length < 3) {
      await rawRun(db, 'DROP TABLE IF EXISTS nudge_syllabus_progress_v2');
      await rawRun(
        db,
        `CREATE TABLE nudge_syllabus_progress_v2 (
          user_id INTEGER NOT NULL,
          problem_id TEXT NOT NULL,
          topic_id TEXT NOT NULL,
          status TEXT DEFAULT 'to_practice',
          is_striked BOOLEAN DEFAULT 0,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (user_id, topic_id, problem_id),
          FOREIGN KEY (user_id) REFERENCES users (id)
        )`
      );
      await rawRun(
        db,
        `INSERT OR IGNORE INTO nudge_syllabus_progress_v2 (user_id, problem_id, topic_id, status, is_striked, updated_at)
         SELECT user_id, problem_id, topic_id, status, is_striked, updated_at FROM nudge_syllabus_progress`
      );
      await rawRun(db, 'DROP TABLE nudge_syllabus_progress');
      await rawRun(db, 'ALTER TABLE nudge_syllabus_progress_v2 RENAME TO nudge_syllabus_progress');
    }

    // 4. Upgrade legacy daily_updates (date UNIQUE without exam_name) to UNIQUE(date, exam_name)
    const dailyCols = await rawAll<{ name: string }>(db, "PRAGMA table_info('daily_updates')");
    const hasExamNameCol = dailyCols.some((c) => c.name === 'exam_name');
    const dailyUniqueSets = await getUniqueIndexColumnSets(db, 'daily_updates');
    const hasDateOnlyUnique = dailyUniqueSets.some((cols) => cols.length === 1 && cols[0] === 'date');
    const hasCompositeDailyUnique = dailyUniqueSets.some(
      (cols) => cols.length === 2 && cols.includes('date') && cols.includes('exam_name')
    );

    if (dailyCols.length > 0 && (!hasExamNameCol || hasDateOnlyUnique || !hasCompositeDailyUnique)) {
      const legacyRows = await rawAll<{
        id: number;
        date: string;
        exam_name?: string | null;
        content: string;
        created_at?: string | null;
      }>(
        db,
        hasExamNameCol
          ? 'SELECT id, date, exam_name, content, created_at FROM daily_updates ORDER BY id ASC'
          : 'SELECT id, date, content, created_at FROM daily_updates ORDER BY id ASC'
      );

      await rawRun(db, 'DROP TABLE IF EXISTS daily_updates_v2');
      await rawRun(
        db,
        `CREATE TABLE daily_updates_v2 (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          date TEXT NOT NULL,
          exam_name TEXT NOT NULL,
          content TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(date, exam_name)
        )`
      );

      for (const row of legacyRows) {
        const examName =
          typeof row.exam_name === 'string' && row.exam_name.trim()
            ? row.exam_name.trim()
            : extractLegacyDailyExamName(row.content);
        await rawRun(
          db,
          `INSERT INTO daily_updates_v2 (id, date, exam_name, content, created_at)
           VALUES (?, ?, ?, ?, COALESCE(?, CURRENT_TIMESTAMP))
           ON CONFLICT(date, exam_name) DO UPDATE SET
             content = excluded.content,
             created_at = excluded.created_at`,
          [row.id, row.date, examName, row.content, row.created_at ?? null]
        );
      }

      await rawRun(db, 'DROP TABLE daily_updates');
      await rawRun(db, 'ALTER TABLE daily_updates_v2 RENAME TO daily_updates');
    }

    // 5. Upgrade nudge_daily_packs to include current_affairs_json and UNIQUE(pack_date, exam_category, exam_name)
    const packCols = await rawAll<{ name: string }>(db, "PRAGMA table_info('nudge_daily_packs')");
    const hasCurrentAffairsCol = packCols.some((c) => c.name === 'current_affairs_json');
    const packUniqueSets = await getUniqueIndexColumnSets(db, 'nudge_daily_packs');
    const hasCompositePackUnique = packUniqueSets.some(
      (cols) =>
        cols.length === 3 &&
        cols.includes('pack_date') &&
        cols.includes('exam_category') &&
        cols.includes('exam_name')
    );

    if (packCols.length > 0 && (!hasCurrentAffairsCol || !hasCompositePackUnique)) {
      const caExpr = hasCurrentAffairsCol ? "COALESCE(current_affairs_json, '[]')" : "'[]'";
      await rawRun(db, 'DROP TABLE IF EXISTS nudge_daily_packs_v2');
      await rawRun(
        db,
        `CREATE TABLE nudge_daily_packs_v2 (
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
        )`
      );
      await rawRun(
        db,
        `INSERT OR IGNORE INTO nudge_daily_packs_v2 (
          id, pack_date, exam_category, exam_name, main_topic, subject_name,
          estimated_minutes, warmup_questions_json, focus_patterns_json,
          agenda_tasks_json, current_affairs_json, unmocked_blueprint_id,
          raw_email_subject, source_sender, created_at
        )
        SELECT
          id, pack_date, exam_category, exam_name, main_topic, subject_name,
          estimated_minutes, warmup_questions_json, focus_patterns_json,
          agenda_tasks_json, ${caExpr}, unmocked_blueprint_id,
          raw_email_subject, source_sender, created_at
        FROM nudge_daily_packs`
      );
      await rawRun(db, 'DROP TABLE nudge_daily_packs');
      await rawRun(db, 'ALTER TABLE nudge_daily_packs_v2 RENAME TO nudge_daily_packs');
    }

    await rawRun(db, 'COMMIT');
  } catch (err) {
    try {
      await rawRun(db, 'ROLLBACK');
    } catch {
      // Ignore rollback errors if not in transaction
    }
    throw err;
  }
}

export async function getDb(): Promise<sqlite3.Database> {
  if (globalHolder.__nudgeDbInitPromise) {
    return globalHolder.__nudgeDbInitPromise;
  }

  const dbPath = getDatabasePath();
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  globalHolder.__nudgeDbInitPromise = new Promise((resolve, reject) => {
    const Driver = sqlite3.verbose().Database;
    const db = new Driver(dbPath, (err) => {
      if (err) {
        globalHolder.__nudgeDbInitPromise = undefined;
        reject(err);
        return;
      }
      globalHolder.__nudgeDb = db;
      initSchema(db).then(resolve).catch(reject);
    });
  });

  return globalHolder.__nudgeDbInitPromise;
}

export async function closeDb(): Promise<void> {
  let db = globalHolder.__nudgeDb;
  if (!db && globalHolder.__nudgeDbInitPromise) {
    try {
      db = await globalHolder.__nudgeDbInitPromise;
    } catch {
      db = globalHolder.__nudgeDb;
    }
  }
  globalHolder.__nudgeDbInitPromise = undefined;
  globalHolder.__nudgeDb = undefined;
  if (!db) return;

  await new Promise<void>((resolve) => {
    db!.run('PRAGMA wal_checkpoint(TRUNCATE)', () => {
      db!.close(() => resolve());
    });
  });
}

export async function dbGet<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T | undefined> {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row as T | undefined);
    });
  });
}

export async function dbAll<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve((rows || []) as T[]);
    });
  });
}

export async function dbRun(
  sql: string,
  params: unknown[] = []
): Promise<{ lastID: number; changes: number }> {
  const db = await getDb();
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (this: sqlite3.RunResult, err: Error | null) {
      if (err) reject(err);
      else resolve({ lastID: this?.lastID ?? 0, changes: this?.changes ?? 0 });
    });
  });
}
