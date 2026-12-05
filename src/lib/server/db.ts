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
          id TEXT PRIMARY KEY,
          user_id INTEGER NOT NULL,
          agenda_date TEXT NOT NULL,
          title TEXT NOT NULL,
          estimated_minutes INTEGER DEFAULT 25,
          is_completed BOOLEAN DEFAULT 0,
          is_user_added BOOLEAN DEFAULT 1,
          source_topic_id TEXT,
          created_at INTEGER NOT NULL,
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
          PRIMARY KEY (user_id, problem_id),
          FOREIGN KEY (user_id) REFERENCES users (id)
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS nudge_custom_topics (
          id TEXT PRIMARY KEY,
          user_id INTEGER NOT NULL,
          topic_json TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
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
          unmocked_blueprint_id TEXT,
          raw_email_subject TEXT,
          source_sender TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(pack_date, exam_category)
        )
      `,
        (err) => {
          if (err) reject(err);
          else resolve(db);
        }
      );
    });
  });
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
