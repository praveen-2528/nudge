const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3');
const multer = require('multer');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..');
const DB_UPLOAD_LOCK_FILENAME = '.db-upload-completed.lock';
const MAX_DB_BYTES = 100 * 1024 * 1024;
const SQLITE_MAGIC = 'SQLite format 3\0';

let completedInProcess = false;

function getUploadLockPath(dbPath) {
  return path.join(path.dirname(dbPath), DB_UPLOAD_LOCK_FILENAME);
}

function getUploadDeletionTargets() {
  return [
    path.join(PROJECT_ROOT, 'unmocked-pro', 'frontend', 'src', 'pages', 'UploadDb.jsx'),
    path.join(PROJECT_ROOT, 'unmocked-pro', 'backend', 'nudgeUploadHandler.js'),
  ];
}

function isUploadLocked(dbPath) {
  if (completedInProcess) return true;
  if (fs.existsSync(getUploadLockPath(dbPath))) return true;
  const pageFile = path.join(
    PROJECT_ROOT,
    'unmocked-pro',
    'frontend',
    'src',
    'pages',
    'UploadDb.jsx'
  );
  if (!fs.existsSync(pageFile)) return true;
  return false;
}

function isUsableSecret(val) {
  if (!val || typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (trimmed.length < 16) return false;
  if (/^change[-_]?me/i.test(trimmed)) return false;
  return true;
}

function resolveExpectedUploadToken() {
  if (isUsableSecret(process.env.DB_UPLOAD_TOKEN)) {
    return {
      configured: true,
      mode: 'DB_UPLOAD_TOKEN',
      token: process.env.DB_UPLOAD_TOKEN.trim(),
    };
  }
  if (isUsableSecret(process.env.NUDGE_AUTH_SECRET)) {
    return {
      configured: true,
      mode: 'NUDGE_AUTH_SECRET',
      token: process.env.NUDGE_AUTH_SECRET.trim(),
    };
  }
  return {
    configured: false,
    mode: 'none',
    token: '',
  };
}

function verifyUploadToken(provided, expected) {
  const a = crypto.createHash('sha256').update(String(provided || '').trim()).digest();
  const b = crypto.createHash('sha256').update(String(expected || '').trim()).digest();
  return crypto.timingSafeEqual(a, b);
}

function removeWalSidecars(dbPath) {
  fs.rmSync(`${dbPath}-wal`, { force: true });
  fs.rmSync(`${dbPath}-shm`, { force: true });
}

function inspectUploadedSqlite(filePath) {
  return new Promise((resolve, reject) => {
    const conn = new sqlite3.Database(filePath, sqlite3.OPEN_READONLY, (openErr) => {
      if (openErr) {
        reject(new Error(`Invalid SQLite database: ${openErr.message}`));
        return;
      }

      conn.get('PRAGMA integrity_check', (intErr, intRow) => {
        const checkVal = intRow ? Object.values(intRow)[0] : '';
        if (intErr || checkVal !== 'ok') {
          conn.close(() => reject(new Error('Uploaded database failed SQLite integrity check.')));
          return;
        }

        conn.all("SELECT name FROM sqlite_master WHERE type='table'", (tblErr, rows) => {
          if (tblErr) {
            conn.close(() => reject(new Error('Unable to inspect tables in uploaded database.')));
            return;
          }
          const names = new Set((rows || []).map((r) => r.name));
          const missing = ['users', 'blueprints', 'test_results'].filter((t) => !names.has(t));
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
        });
      });
    });
  });
}

async function capturePreUploadDailyRows(db) {
  let nudgePacks = [];
  let dailyUpdates = [];
  try {
    nudgePacks = await db.qAll(
      'SELECT pack_date, exam_category, exam_name, main_topic, subject_name, estimated_minutes, warmup_questions_json, focus_patterns_json, agenda_tasks_json, current_affairs_json, unmocked_blueprint_id, raw_email_subject, source_sender FROM nudge_daily_packs'
    );
  } catch {
    nudgePacks = [];
  }
  try {
    dailyUpdates = await db.qAll('SELECT date, exam_name, content FROM daily_updates');
  } catch {
    dailyUpdates = [];
  }
  return { nudgePacks, dailyUpdates };
}

const uploadMem = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_DB_BYTES },
});

function registerUploadDbRoutes(app, db) {
  app.use('/upload-db', (req, res, next) => {
    if (isUploadLocked(db.getDbPath())) {
      return res.status(404).send('Not Found');
    }
    next();
  });

  app.get('/api/nudge/upload-db', (req, res) => {
    const dbPath = db.getDbPath();
    if (isUploadLocked(dbPath)) {
      return res.status(404).json({ error: 'Not Found' });
    }
    const tokenInfo = resolveExpectedUploadToken();
    res.json({
      available: true,
      configured: tokenInfo.configured,
      tokenMode: tokenInfo.mode,
      targetDbFilename: path.basename(dbPath),
    });
  });

  app.post('/api/nudge/upload-db', (req, res) => {
    const dbPath = db.getDbPath();
    if (isUploadLocked(dbPath)) {
      return res.status(404).json({ error: 'Not Found' });
    }

    const tokenInfo = resolveExpectedUploadToken();
    if (!tokenInfo.configured) {
      return res.status(403).json({
        error: 'Set DB_UPLOAD_TOKEN or NUDGE_AUTH_SECRET in .env before uploading.',
      });
    }

    uploadMem.single('file')(req, res, async (multerErr) => {
      if (multerErr) {
        return res.status(400).json({ error: multerErr.message || 'File upload failed.' });
      }

      let stagingPath = '';
      let backupPath = '';
      let swapped = false;

      try {
        const providedToken = String(
          req.headers['x-db-upload-token'] || req.body?.token || ''
        );
        if (!providedToken || !verifyUploadToken(providedToken, tokenInfo.token)) {
          return res.status(401).json({ error: 'Invalid setup token.' });
        }

        if (!req.file || !req.file.buffer) {
          return res.status(400).json({ error: 'Missing SQLite database file.' });
        }

        const buf = req.file.buffer;
        if (buf.length < 4096 || buf.length > MAX_DB_BYTES) {
          return res.status(400).json({
            error: 'Database file size must be between 4 KB and 100 MB.',
          });
        }
        if (buf.subarray(0, 16).toString('utf8') !== SQLITE_MAGIC) {
          return res.status(400).json({ error: 'File is not a valid SQLite 3 database.' });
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
          ? await capturePreUploadDailyRows(db)
          : { nudgePacks: [], dailyUpdates: [] };

        await db.__closeActiveConnection();

        if (fs.existsSync(dbPath)) {
          backupPath = `${dbPath}.pre-upload-${Date.now()}.bak`;
          fs.copyFileSync(dbPath, backupPath);
        }
        removeWalSidecars(dbPath);

        swapped = true;
        fs.renameSync(stagingPath, dbPath);
        stagingPath = '';

        await db.__reopenConnection();

        for (const pack of preservedDaily.nudgePacks) {
          await db.qRun(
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
          await db.qRun(
            'INSERT OR IGNORE INTO daily_updates (date, exam_name, content) VALUES (?, ?, ?)',
            [upd.date, upd.exam_name, upd.content]
          );
        }

        const userCount = (await db.qGet('SELECT COUNT(*) AS c FROM users'))?.c ?? 0;
        const resultCount = (await db.qGet('SELECT COUNT(*) AS c FROM test_results'))?.c ?? 0;
        const blueprintCount = (await db.qGet('SELECT COUNT(*) AS c FROM blueprints'))?.c ?? 0;
        const nudgeTables = await db.qAll(
          "SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'nudge_%'"
        );
        const integRow = await db.qGet('PRAGMA integrity_check');
        const integrity = integRow ? String(Object.values(integRow)[0] || '') : 'unknown';

        const stats = {
          users: userCount,
          testResults: resultCount,
          blueprints: blueprintCount,
          nudgeTablesCount: nudgeTables.length,
          integrity,
        };

        completedInProcess = true;
        fs.writeFileSync(
          getUploadLockPath(dbPath),
          JSON.stringify(
            {
              completedAt: new Date().toISOString(),
              stats,
            },
            null,
            2
          )
        );

        const deletedPaths = [];
        for (const target of getUploadDeletionTargets()) {
          if (fs.existsSync(target)) {
            fs.rmSync(target, { recursive: true, force: true });
            deletedPaths.push(path.relative(PROJECT_ROOT, target).replace(/\\/g, '/'));
          }
        }

        return res.json({
          ok: true,
          stats,
          expressSynced: true,
          deletedPaths,
        });
      } catch (err) {
        if (stagingPath && fs.existsSync(stagingPath)) {
          fs.rmSync(stagingPath, { force: true });
        }
        if (swapped && backupPath && fs.existsSync(backupPath)) {
          try {
            await db.__closeActiveConnection();
            removeWalSidecars(dbPath);
            fs.copyFileSync(backupPath, dbPath);
            await db.__reopenConnection();
          } catch {
            // Best-effort rollback
          }
        } else {
          await db.__reopenConnection().catch(() => {});
        }

        const message = err instanceof Error ? err.message : 'Database upload failed.';
        const status = /Invalid SQLite|missing required|between 4 KB|not a valid SQLite|Missing SQLite/i.test(
          message
        )
          ? 400
          : 500;
        return res.status(status).json({ error: message });
      }
    });
  });
}

module.exports = { registerUploadDbRoutes, isUploadLocked };
