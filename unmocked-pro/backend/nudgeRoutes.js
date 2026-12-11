const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const {
  getTodayDateString,
  normalizeDailyVocab,
  parseDailyMailContent,
  parseDailyUpdateRow,
  saveDailyPackToDb,
  syncDailyEmailsOnce,
} = require('./dailyMailCore');
const {
  SHEET_SETTINGS_KEY,
  buildGoogleSheetCsvUrl,
  getLastSyncDiagnostics,
  resolveConfiguredSheetUrl,
  syncGoogleSheetOnce,
} = require('./googleSheetSync');
const { sendPasswordResetOtpEmail } = require('./nudgeMailer');

const VALID_EXAMS = new Set(['all', 'ssc_cgl', 'banking', 'gate', 'semester']);

function safeJsonParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function sanitizeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    profile_pic: row.profile_pic ?? null,
    is_admin: row.is_admin === 1 || row.is_admin === true,
    xp: typeof row.xp === 'number' ? row.xp : 0,
  };
}

function mapPackRow(r) {
  return {
    id: r.id,
    packDate: r.pack_date,
    examCategory: r.exam_category,
    examName: r.exam_name,
    mainTopic: r.main_topic || '',
    subjectName: r.subject_name || 'Daily Focus',
    estimatedMinutes: r.estimated_minutes || 30,
    warmupQuestions: safeJsonParse(r.warmup_questions_json, []),
    focusPatterns: safeJsonParse(r.focus_patterns_json, []),
    agendaTasks: safeJsonParse(r.agenda_tasks_json, []),
    currentAffairs: safeJsonParse(r.current_affairs_json, []),
    vocab: normalizeDailyVocab(safeJsonParse(r.vocab_json, {}), r.pack_date, r.exam_category),
    unmockedBlueprintId: r.unmocked_blueprint_id,
  };
}

function mapUnmockedUpdateRows(rows) {
  return rows
    .map((row) => {
      const parsed = parseDailyUpdateRow(row);
      if (!parsed) return null;
      return {
        id: row.id,
        packDate: parsed.packDate,
        examCategory: parsed.examCategory,
        examName: parsed.examName,
        mainTopic: parsed.mainTopic,
        subjectName: parsed.subjectName,
        estimatedMinutes: parsed.estimatedMinutes,
        warmupQuestions: parsed.warmupQuestions,
        focusPatterns: parsed.focusPatterns,
        agendaTasks: parsed.agendaTasks,
        currentAffairs: parsed.currentAffairs || [],
        vocab: parsed.vocab || { idioms: [], oneWordSubstitutions: [], wordClusters: [] },
        unmockedBlueprintId: parsed.unmockedBlueprintId,
      };
    })
    .filter(Boolean);
}

function mapNoteRow(row) {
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

function registerNudgeRoutes(app, deps) {
  const {
    db,
    getSessionSecret,
    verifySessionToken,
    parseCookies,
    attachSessionCookie,
    SESSION_COOKIE_NAME,
  } = deps;

  function hashOtp(email, otp) {
    return crypto
      .createHmac('sha256', getSessionSecret())
      .update(`${email.trim().toLowerCase()}:${otp.trim()}`)
      .digest('hex');
  }

  function verifyOtpHash(email, otp, expectedHash) {
    const actualHash = hashOtp(email, otp);
    const a = Buffer.from(actualHash, 'hex');
    const b = Buffer.from(String(expectedHash || ''), 'hex');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  async function getCurrentNudgeUser(req) {
    try {
      const cookies = parseCookies(req);
      const verified = verifySessionToken(cookies[SESSION_COOKIE_NAME]);
      if (!verified || !verified.uid) return null;

      const user = await db.qGet(
        'SELECT id, name, email, password_hash, profile_pic, is_admin, xp FROM users WHERE id = ?',
        [verified.uid]
      );
      if (!user) return null;
      return sanitizeUser(user);
    } catch {
      return null;
    }
  }

  // --- Auth Endpoints ---

  app.get('/api/nudge/auth/me', async (req, res) => {
    const user = await getCurrentNudgeUser(req);
    res.json({ user });
  });

  app.post('/api/nudge/auth/login', async (req, res) => {
    try {
      const rawEmail = String(req.body?.email || '').trim();
      const email = rawEmail.toLowerCase();
      const password = String(req.body?.password || '');

      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required.' });
      }

      const candidates = await db.qAll(
        `SELECT id, name, email, password_hash, profile_pic, is_admin, xp
         FROM users
         WHERE LOWER(TRIM(email)) = ?
         ORDER BY CASE WHEN email = ? THEN 0 ELSE 1 END, id ASC`,
        [email, rawEmail]
      );

      let matchedRow = null;
      for (const candidate of candidates) {
        if (await bcrypt.compare(password, candidate.password_hash)) {
          matchedRow = candidate;
          break;
        }
      }

      if (!matchedRow) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }

      await db.qRun('INSERT OR IGNORE INTO nudge_user_state (user_id) VALUES (?)', [matchedRow.id]);

      const user = sanitizeUser(matchedRow);
      attachSessionCookie(res, user);
      res.json({ user });
    } catch (err) {
      console.error('[Nudge Login Error]:', err);
      res.status(500).json({ error: 'Server error during sign in.' });
    }
  });

  app.post('/api/nudge/auth/signup', async (req, res) => {
    try {
      const name = String(req.body?.name || '').trim();
      const email = String(req.body?.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');

      if (!name || !email || password.length < 6) {
        return res.status(400).json({
          error: 'Name, valid email, and password (min 6 chars) are required.',
        });
      }

      const existing = await db.qGet('SELECT id FROM users WHERE LOWER(email) = ?', [email]);
      if (existing) {
        return res.status(409).json({ error: 'An account with this email already exists.' });
      }

      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);
      const result = await db.qRun(
        'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
        [name, email, passwordHash]
      );

      const newUserId = result.lastID;
      await db.qRun('INSERT OR IGNORE INTO nudge_user_state (user_id) VALUES (?)', [newUserId]);

      const userRow = await db.qGet(
        'SELECT id, name, email, password_hash, profile_pic, is_admin, xp FROM users WHERE id = ?',
        [newUserId]
      );
      if (!userRow) {
        return res.status(500).json({ error: 'Failed to load created account.' });
      }

      const user = sanitizeUser(userRow);
      attachSessionCookie(res, user);
      res.status(201).json({ user });
    } catch (err) {
      console.error('[Nudge Signup Error]:', err);
      res.status(500).json({ error: 'Server error during sign up.' });
    }
  });

  app.post('/api/nudge/auth/logout', (req, res) => {
    res.cookie(SESSION_COOKIE_NAME, '', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.COOKIE_SECURE === 'true',
      path: '/',
      maxAge: 0,
    });
    res.json({ ok: true });
  });

  app.post('/api/nudge/auth/forgot-password', async (req, res) => {
    try {
      const rawEmail = String(req.body?.email || '').trim();
      const email = rawEmail.toLowerCase();

      if (!email || !email.includes('@')) {
        return res.status(400).json({ error: 'Please enter a valid email address.' });
      }

      const user = await db.qGet(
        `SELECT id, name, email
         FROM users
         WHERE LOWER(TRIM(email)) = ?
         ORDER BY CASE WHEN email = ? THEN 0 ELSE 1 END, id ASC`,
        [email, rawEmail]
      );

      if (!user) {
        return res.json({
          ok: true,
          message: 'If an account matches this email, a 6-digit OTP has been sent.',
        });
      }

      await db.qRun(
        'UPDATE nudge_email_otps SET used_at = CURRENT_TIMESTAMP WHERE user_id = ? AND used_at IS NULL',
        [user.id]
      );

      const otp = crypto.randomInt(100000, 1000000).toString();
      const otpHash = hashOtp(email, otp);
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

      await db.qRun(
        'INSERT INTO nudge_email_otps (user_id, email, otp_hash, expires_at) VALUES (?, ?, ?, ?)',
        [user.id, email, otpHash, expiresAt]
      );

      const mailRes = await sendPasswordResetOtpEmail(user.email, user.name, otp);

      res.json({
        ok: true,
        mailDelivered: mailRes.sent,
        message: mailRes.sent
          ? 'A 6-digit OTP has been sent to your email. Check your inbox (and spam folder).'
          : 'SMTP credentials are not configured in .env yet — check server console logs for the test OTP.',
      });
    } catch (err) {
      console.error('[Nudge Forgot Password Error]:', err);
      res.status(500).json({ error: 'Could not send OTP email. Check SMTP/IMAP settings.' });
    }
  });

  app.post('/api/nudge/auth/reset-password', async (req, res) => {
    try {
      const email = String(req.body?.email || '').trim().toLowerCase();
      const otp = String(req.body?.otp || '').trim();
      const newPassword = String(req.body?.newPassword || '');

      if (!email || !otp || newPassword.length < 6) {
        return res.status(400).json({
          error: 'Email, 6-digit OTP, and new password (min 6 chars) are required.',
        });
      }

      const tokenRow = await db.qGet(
        `SELECT id, user_id, otp_hash, attempts, expires_at
         FROM nudge_email_otps
         WHERE LOWER(email) = ? AND used_at IS NULL
         ORDER BY id DESC LIMIT 1`,
        [email]
      );

      if (!tokenRow) {
        return res.status(400).json({ error: 'No active OTP found. Request a new code.' });
      }
      if (tokenRow.attempts >= 5) {
        return res.status(429).json({
          error: 'Too many invalid attempts. Please request a fresh OTP.',
        });
      }
      if (new Date(tokenRow.expires_at).getTime() < Date.now()) {
        return res.status(400).json({ error: 'This OTP has expired. Request a new code.' });
      }

      if (!verifyOtpHash(email, otp, tokenRow.otp_hash)) {
        await db.qRun('UPDATE nudge_email_otps SET attempts = attempts + 1 WHERE id = ?', [tokenRow.id]);
        return res.status(401).json({ error: 'Invalid OTP code. Please check and try again.' });
      }

      const salt = await bcrypt.genSalt(10);
      const newHash = await bcrypt.hash(newPassword, salt);
      await db.qRun('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, tokenRow.user_id]);
      await db.qRun('UPDATE nudge_email_otps SET used_at = CURRENT_TIMESTAMP WHERE id = ?', [tokenRow.id]);
      await db.qRun('DELETE FROM reset_tokens WHERE user_id = ?', [tokenRow.user_id]);

      res.json({
        ok: true,
        message: 'Password updated cleanly! You can sign in now.',
      });
    } catch (err) {
      console.error('[Nudge Reset Password Error]:', err);
      res.status(500).json({ error: 'Failed to reset password.' });
    }
  });

  async function listAvailablePackDates() {
    const rows = await db.qAll(
      `SELECT d FROM (
         SELECT DISTINCT pack_date AS d FROM nudge_daily_packs
         UNION
         SELECT DISTINCT date AS d FROM daily_updates
       )
       WHERE d IS NOT NULL AND TRIM(d) != ''
       ORDER BY d DESC`
    );
    return rows.map((r) => String(r.d));
  }

  async function loadDailyPacksForDate(requestedDate) {
    const loadForExactDate = async (targetDate) => {
      const packRows = await db.qAll(
        'SELECT * FROM nudge_daily_packs WHERE pack_date = ? ORDER BY id DESC',
        [targetDate]
      );
      const unmockedRows = await db.qAll(
        'SELECT * FROM daily_updates WHERE date = ? ORDER BY id DESC',
        [targetDate]
      );
      const nudgePacks = packRows.map(mapPackRow);
      const unmockedPacks = mapUnmockedUpdateRows(unmockedRows);
      const packDedupKey = (p) =>
        `${p.examCategory}::${String(p.examName || '').trim().toLowerCase()}`;
      const seenPackKeys = new Set(nudgePacks.map(packDedupKey));
      const merged = [...nudgePacks];
      for (const up of unmockedPacks) {
        if (!seenPackKeys.has(packDedupKey(up))) {
          merged.push(up);
          seenPackKeys.add(packDedupKey(up));
        }
      }
      return merged;
    };

    let dailyPacks = await loadForExactDate(requestedDate);
    if (dailyPacks.length === 0) {
      const availableDates = await listAvailablePackDates();
      if (availableDates.length > 0) {
        dailyPacks = await loadForExactDate(availableDates[0]);
      }
    }
    return dailyPacks;
  }

  // --- Workspace Bootstrap ---

  app.get('/api/nudge/bootstrap', async (req, res) => {
    try {
      const today = getTodayDateString();
      const rawDate = String(req.query.date || '').trim();
      const requestedPackDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : today;
      const user = await getCurrentNudgeUser(req);

      const availablePackDates = await listAvailablePackDates();
      const dailyPacks = await loadDailyPacksForDate(requestedPackDate);

      if (!user) {
        return res.json({ user: null, dailyPacks, availablePackDates });
      }

      await db.qRun('INSERT OR IGNORE INTO nudge_user_state (user_id) VALUES (?)', [user.id]);

      const stateRow = await db.qGet('SELECT * FROM nudge_user_state WHERE user_id = ?', [user.id]);
      const sessionsRows = await db.qAll(
        'SELECT id, client_id, timestamp_label, duration_seconds, topic_name, mode FROM nudge_study_sessions WHERE user_id = ? AND study_date = ? ORDER BY id DESC',
        [user.id, today]
      );
      const totalSeconds = sessionsRows.reduce((acc, s) => acc + Number(s.duration_seconds || 0), 0);

      const agendaRows = await db.qAll(
        'SELECT * FROM nudge_agenda_items WHERE user_id = ? AND agenda_date = ? ORDER BY is_completed ASC, created_at DESC',
        [user.id, today]
      );
      const progressRows = await db.qAll(
        'SELECT problem_id, topic_id, status, is_striked FROM nudge_syllabus_progress WHERE user_id = ?',
        [user.id]
      );
      const customTopicRows = await db.qAll(
        'SELECT topic_json FROM nudge_custom_topics WHERE user_id = ? ORDER BY created_at DESC',
        [user.id]
      );
      const historyRows = await db.qAll(
        'SELECT question_id, rating, created_at FROM nudge_question_history WHERE user_id = ? ORDER BY id ASC',
        [user.id]
      );
      const noteRows = await db.qAll(
        'SELECT id, kind, content, topic_tag, is_checked, is_pinned, created_at, updated_at FROM nudge_notes WHERE user_id = ? ORDER BY is_pinned DESC, is_checked ASC, updated_at DESC',
        [user.id]
      );

      const questionHistory = {};
      historyRows.forEach((h) => {
        if (!questionHistory[h.question_id]) questionHistory[h.question_id] = [];
        questionHistory[h.question_id].push({ timestamp: h.created_at, rating: h.rating });
      });

      const activeTimer = safeJsonParse(stateRow?.active_timer_json, null);

      res.json({
        user,
        dailyPacks,
        availablePackDates,
        activeTimer,
        stats: {
          streakDays: stateRow?.streak_days ?? 0,
          lastSessionDate: stateRow?.last_session_date ?? null,
          totalSessionsCompleted: stateRow?.total_sessions_completed ?? 0,
          totalQuestionsSolved: stateRow?.total_questions_solved ?? 0,
          preferredExam: stateRow?.preferred_exam ?? 'all',
          preferredStage: stateRow?.preferred_stage ?? 'all',
          preferredEnergy: stateRow?.preferred_energy ?? 'neutral',
        },
        dailyLog: {
          date: today,
          totalSeconds,
          dailyGoalSeconds: stateRow?.daily_goal_seconds ?? 14400,
          sessions: sessionsRows.map((s) => ({
            id: s.client_id || `srv_sess_${s.id}`,
            timestamp: s.timestamp_label,
            durationSeconds: s.duration_seconds,
            topicName: s.topic_name,
            mode: s.mode,
          })),
        },
        agendaItems: agendaRows.map((a) => ({
          id: a.id,
          title: a.title,
          estimatedMinutes: a.estimated_minutes,
          isCompleted: a.is_completed === 1,
          isUserAdded: a.is_user_added === 1,
          sourceTopicId: a.source_topic_id || undefined,
          createdAt: a.created_at,
        })),
        syllabusProgress: progressRows,
        customTopics: customTopicRows
          .map((c) => safeJsonParse(c.topic_json, null))
          .filter(Boolean),
        questionHistory,
        notes: noteRows.map(mapNoteRow),
      });
    } catch (err) {
      console.error('[Nudge Bootstrap Error]:', err);
      res.status(500).json({ error: 'Failed to load workspace data.' });
    }
  });

  // --- Notes & Checklists ---

  app.get('/api/nudge/notes', async (req, res) => {
    const user = await getCurrentNudgeUser(req);
    if (!user) return res.json({ notes: [], guest: true });

    try {
      const rows = await db.qAll(
        'SELECT * FROM nudge_notes WHERE user_id = ? ORDER BY is_pinned DESC, is_checked ASC, updated_at DESC',
        [user.id]
      );
      res.json({ notes: rows.map(mapNoteRow) });
    } catch (err) {
      console.error('[Nudge Notes GET Error]:', err);
      res.status(500).json({ error: 'Failed to load notes.' });
    }
  });

  app.post('/api/nudge/notes', async (req, res) => {
    const user = await getCurrentNudgeUser(req);
    if (!user) return res.json({ ok: true, guest: true });

    try {
      const body = req.body || {};
      const id = String(body.id || '').trim();
      const content = String(body.content || '').trim();
      const kind = body.kind === 'checkbox' ? 'checkbox' : 'note';
      if (!id || !content) {
        return res.status(400).json({ error: 'Note id and content are required.' });
      }
      const now = Date.now();
      await db.qRun(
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
          body.topicTag ? String(body.topicTag).trim() : null,
          body.isChecked ? 1 : 0,
          body.isPinned ? 1 : 0,
          Number(body.createdAt || now),
          Number(body.updatedAt || now),
        ]
      );
      res.json({ ok: true });
    } catch (err) {
      console.error('[Nudge Notes POST Error]:', err);
      res.status(500).json({ error: 'Failed to save note.' });
    }
  });

  app.patch('/api/nudge/notes', async (req, res) => {
    const user = await getCurrentNudgeUser(req);
    if (!user) return res.json({ ok: true, guest: true });

    try {
      const body = req.body || {};
      const id = String(body.id || '').trim();
      if (!id) {
        return res.status(400).json({ error: 'Note id is required.' });
      }
      const existing = await db.qGet(
        'SELECT * FROM nudge_notes WHERE id = ? AND user_id = ?',
        [id, user.id]
      );
      if (!existing) {
        return res.status(404).json({ error: 'Note not found.' });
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

      await db.qRun(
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
      res.json({ ok: true });
    } catch (err) {
      console.error('[Nudge Notes PATCH Error]:', err);
      res.status(500).json({ error: 'Failed to update note.' });
    }
  });

  app.delete('/api/nudge/notes', async (req, res) => {
    const user = await getCurrentNudgeUser(req);
    if (!user) return res.json({ ok: true, guest: true });

    try {
      const id = req.query.id ? String(req.query.id) : '';
      const clearChecked = req.query.clearChecked === '1';

      if (clearChecked) {
        await db.qRun('DELETE FROM nudge_notes WHERE user_id = ? AND is_checked = 1', [user.id]);
      } else if (id) {
        await db.qRun('DELETE FROM nudge_notes WHERE id = ? AND user_id = ?', [id, user.id]);
      }
      res.json({ ok: true });
    } catch (err) {
      console.error('[Nudge Notes DELETE Error]:', err);
      res.status(500).json({ error: 'Failed to delete note.' });
    }
  });

  // --- Agenda ---

  app.post('/api/nudge/agenda', async (req, res) => {
    const user = await getCurrentNudgeUser(req);
    if (!user) return res.json({ ok: true, guest: true });

    try {
      const item = req.body || {};
      const id = String(item.id || '').trim();
      const title = String(item.title || '').trim();
      if (!id || !title) {
        return res.status(400).json({ error: 'Agenda id and title are required.' });
      }
      const agendaDate = String(item.date || getTodayDateString());
      await db.qRun(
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
      res.json({ ok: true });
    } catch (err) {
      console.error('[Nudge Agenda POST Error]:', err);
      res.status(500).json({ error: 'Failed to save agenda item.' });
    }
  });

  app.patch('/api/nudge/agenda', async (req, res) => {
    const user = await getCurrentNudgeUser(req);
    if (!user) return res.json({ ok: true, guest: true });

    try {
      const body = req.body || {};
      await db.qRun(
        'UPDATE nudge_agenda_items SET is_completed = ? WHERE id = ? AND user_id = ?',
        [body.isCompleted ? 1 : 0, String(body.id), user.id]
      );
      res.json({ ok: true });
    } catch (err) {
      console.error('[Nudge Agenda PATCH Error]:', err);
      res.status(500).json({ error: 'Failed to update agenda item.' });
    }
  });

  app.delete('/api/nudge/agenda', async (req, res) => {
    const user = await getCurrentNudgeUser(req);
    if (!user) return res.json({ ok: true, guest: true });

    try {
      const id = req.query.id ? String(req.query.id) : '';
      const clearCompleted = req.query.clearCompleted === '1';
      const agendaDate = String(req.query.date || '') || getTodayDateString();

      if (clearCompleted) {
        await db.qRun(
          'DELETE FROM nudge_agenda_items WHERE user_id = ? AND agenda_date = ? AND is_completed = 1',
          [user.id, agendaDate]
        );
      } else if (id) {
        await db.qRun('DELETE FROM nudge_agenda_items WHERE id = ? AND user_id = ?', [id, user.id]);
      }
      res.json({ ok: true });
    } catch (err) {
      console.error('[Nudge Agenda DELETE Error]:', err);
      res.status(500).json({ error: 'Failed to delete agenda item.' });
    }
  });

  // --- Study Log, Preferences, Syllabus, Warm-Up ---

  app.post('/api/nudge/study-log', async (req, res) => {
    const user = await getCurrentNudgeUser(req);
    if (!user) return res.json({ ok: true, guest: true });

    try {
      const body = req.body || {};
      const durationSeconds = Math.max(1, Number(body.durationSeconds || 0));
      const topicName = String(body.topicName || 'General Practice');
      const mode = body.mode === 'stopwatch' ? 'stopwatch' : 'countdown';
      const studyDate = String(body.date || getTodayDateString());
      const timestampLabel = String(
        body.timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
      const clientId = String(body.id || `sess_${Date.now()}`);

      await db.qRun(
        `INSERT INTO nudge_study_sessions (client_id, user_id, study_date, timestamp_label, duration_seconds, topic_name, mode)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [clientId, user.id, studyDate, timestampLabel, durationSeconds, topicName, mode]
      );
      res.json({ ok: true });
    } catch (err) {
      console.error('[Nudge Study Log Error]:', err);
      res.status(500).json({ error: 'Failed to save study session.' });
    }
  });

  app.patch('/api/nudge/study-log', async (req, res) => {
    const user = await getCurrentNudgeUser(req);
    if (!user) return res.json({ ok: true, guest: true });

    try {
      const body = req.body || {};
      await db.qRun('INSERT OR IGNORE INTO nudge_user_state (user_id) VALUES (?)', [user.id]);

      if (Object.prototype.hasOwnProperty.call(body, 'activeTimer')) {
        const serializedTimer = body.activeTimer ? JSON.stringify(body.activeTimer) : null;
        await db.qRun(
          'UPDATE nudge_user_state SET active_timer_json = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
          [serializedTimer, user.id]
        );
      }

      let dailyGoalSeconds;
      if (body.dailyGoalSeconds !== undefined) {
        dailyGoalSeconds = Math.max(1800, Number(body.dailyGoalSeconds || 14400));
        await db.qRun(
          'UPDATE nudge_user_state SET daily_goal_seconds = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
          [dailyGoalSeconds, user.id]
        );
      }

      res.json({ ok: true, ...(dailyGoalSeconds !== undefined ? { dailyGoalSeconds } : {}) });
    } catch (err) {
      console.error('[Nudge Goal Update Error]:', err);
      res.status(500).json({ error: 'Failed to update study timer state.' });
    }
  });

  app.post('/api/nudge/preferences', async (req, res) => {
    const user = await getCurrentNudgeUser(req);
    if (!user) return res.json({ ok: true, guest: true });

    try {
      const rawExam = String(req.body?.exam || 'all').trim();
      const exam = VALID_EXAMS.has(rawExam) ? rawExam : 'all';
      const stage = String(req.body?.stage || 'all').trim().slice(0, 40) || 'all';

      await db.qRun('INSERT OR IGNORE INTO nudge_user_state (user_id) VALUES (?)', [user.id]);
      await db.qRun(
        `UPDATE nudge_user_state
         SET preferred_exam = ?,
             preferred_stage = ?,
             updated_at = CURRENT_TIMESTAMP
         WHERE user_id = ?`,
        [exam, stage, user.id]
      );
      res.json({ ok: true, exam, stage });
    } catch (err) {
      console.error('[Nudge Preferences Error]:', err);
      res.status(500).json({ error: 'Failed to save exam preference.' });
    }
  });

  app.post('/api/nudge/syllabus', async (req, res) => {
    const user = await getCurrentNudgeUser(req);
    if (!user) return res.json({ ok: true, guest: true });

    try {
      const problemId = String(req.body?.problemId || '').trim();
      const topicId = String(req.body?.topicId || '').trim();
      if (!problemId || !topicId) {
        return res.status(400).json({ error: 'topicId and problemId are required.' });
      }
      await db.qRun(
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
          String(req.body?.status || 'to_practice'),
          req.body?.isStriked ? 1 : 0,
        ]
      );
      res.json({ ok: true });
    } catch (err) {
      console.error('[Nudge Syllabus POST Error]:', err);
      res.status(500).json({ error: 'Failed to save syllabus progress.' });
    }
  });

  app.put('/api/nudge/syllabus', async (req, res) => {
    const user = await getCurrentNudgeUser(req);
    if (!user) return res.json({ ok: true, guest: true });

    try {
      const topic = req.body || {};
      const topicId = String(topic.id || '').trim();
      if (!topicId) {
        return res.status(400).json({ error: 'Topic id is required.' });
      }
      await db.qRun(
        `INSERT INTO nudge_custom_topics (id, user_id, topic_json)
         VALUES (?, ?, ?)
         ON CONFLICT(user_id, id) DO UPDATE SET
           topic_json = excluded.topic_json`,
        [topicId, user.id, JSON.stringify(topic)]
      );
      res.json({ ok: true });
    } catch (err) {
      console.error('[Nudge Syllabus PUT Error]:', err);
      res.status(500).json({ error: 'Failed to save custom topic.' });
    }
  });

  app.post('/api/nudge/warmup/complete', async (req, res) => {
    const user = await getCurrentNudgeUser(req);
    if (!user) return res.json({ ok: true, guest: true });

    try {
      const body = req.body || {};
      const results = Array.isArray(body.results) ? body.results : [];
      const exam = String(body.exam || 'all');
      const energy = String(body.energy || 'neutral');
      const today = String(body.date || getTodayDateString());

      for (const r of results) {
        await db.qRun(
          `INSERT INTO nudge_question_history (user_id, question_id, topic_id, rating, time_spent_sec)
           VALUES (?, ?, ?, ?, ?)`,
          [user.id, String(r.questionId), String(r.topicId), String(r.rating), Number(r.timeSpentSec || 0)]
        );
      }

      await db.qRun('INSERT OR IGNORE INTO nudge_user_state (user_id) VALUES (?)', [user.id]);
      const state = await db.qGet('SELECT * FROM nudge_user_state WHERE user_id = ?', [user.id]);

      let nextStreak = state?.streak_days || 0;
      const lastDate = state?.last_session_date || null;

      if (lastDate !== today) {
        if (lastDate) {
          const diffDays = Math.floor(
            (new Date(today).getTime() - new Date(lastDate).getTime()) / (1000 * 60 * 60 * 24)
          );
          nextStreak = diffDays === 1 ? nextStreak + 1 : 1;
        } else {
          nextStreak = 1;
        }
      } else if (nextStreak === 0) {
        nextStreak = 1;
      }

      await db.qRun(
        `UPDATE nudge_user_state
         SET streak_days = ?,
             last_session_date = ?,
             total_sessions_completed = total_sessions_completed + 1,
             total_questions_solved = total_questions_solved + ?,
             preferred_exam = ?,
             preferred_energy = ?,
             updated_at = CURRENT_TIMESTAMP
         WHERE user_id = ?`,
        [nextStreak, today, results.length, exam, energy, user.id]
      );

      await db.qRun('UPDATE users SET xp = COALESCE(xp, 0) + 15 WHERE id = ?', [user.id]);
      const updatedUser = await db.qGet('SELECT xp FROM users WHERE id = ?', [user.id]);

      res.json({
        ok: true,
        streakDays: nextStreak,
        totalSessionsCompleted: (state?.total_sessions_completed || 0) + 1,
        totalQuestionsSolved: (state?.total_questions_solved || 0) + results.length,
        xp: updatedUser?.xp ?? (user.xp || 0) + 15,
      });
    } catch (err) {
      console.error('[Nudge Warmup Complete Error]:', err);
      res.status(500).json({ error: 'Failed to save warm-up session.' });
    }
  });

  // --- Daily Brief Sync ---

  app.get('/api/nudge/daily-sync', async (req, res) => {
    try {
      const requestedDate = String(req.query.date || '').trim();
      const availableDates = await listAvailablePackDates();
      if (/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)) {
        const packs = await loadDailyPacksForDate(requestedDate);
        return res.json({ packs, availableDates, date: requestedDate });
      }
      const rows = await db.qAll(
        'SELECT * FROM nudge_daily_packs ORDER BY pack_date DESC, id DESC LIMIT 20'
      );
      res.json({ packs: rows.map(mapPackRow), availableDates });
    } catch (err) {
      console.error('[Nudge DailySync GET Error]:', err);
      res.status(500).json({ error: 'Failed to load daily packs.' });
    }
  });

  app.post('/api/nudge/daily-sync', async (req, res) => {
    try {
      const syncSecret = (process.env.NUDGE_SYNC_SECRET || '').trim();
      const authHeader = String(req.headers.authorization || '');
      const headerSecret =
        String(req.headers['x-nudge-sync-secret'] || '') ||
        authHeader.replace(/^Bearer\s+/i, '').trim() ||
        '';
      const hasValidSecret = Boolean(syncSecret && headerSecret && headerSecret === syncSecret);
      const user = hasValidSecret ? null : await getCurrentNudgeUser(req);

      if (!hasValidSecret && !user) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const body = req.body || {};

      if (body.rawEmailText) {
        if (syncSecret && !hasValidSecret && !user?.is_admin) {
          return res.status(403).json({ error: 'Forbidden: sync secret or admin required.' });
        }
        const pack = parseDailyMailContent({
          text: String(body.rawEmailText),
          subject: String(body.subject || 'Daily Nudge Digest'),
        });
        if (!pack) {
          return res.status(400).json({
            error: 'Could not recognize daily mail structure in the provided content.',
          });
        }
        await saveDailyPackToDb({ dbRun: db.qRun, dbAll: db.qAll }, pack, {
          subject: String(body.subject || 'Manual / Sample Daily Mail'),
          sender: String(body.sender || 'manual'),
        });
        return res.json({ ok: true, imported: 1, pack });
      }

      const sheetUrlOverride =
        (hasValidSecret || user?.is_admin) && body.sheetUrl ? String(body.sheetUrl).trim() : undefined;

      const sheetSyncRes = await syncGoogleSheetOnce(
        { dbRun: db.qRun, dbAll: db.qAll, dbGet: db.qGet },
        {
          sheetUrl: sheetUrlOverride,
          trigger: 'manual',
          lookbackDays: body.lookbackDays !== undefined ? Number(body.lookbackDays) : undefined,
        }
      );

      if (!sheetSyncRes.skipped || sheetUrlOverride || process.env.ENABLE_IMAP_DAILY_SYNC !== 'true') {
        const availableDates = await listAvailablePackDates();
        return res.json({ ...sheetSyncRes, availableDates });
      }

      const syncRes = await syncDailyEmailsOnce({ dbRun: db.qRun, dbAll: db.qAll }, {
        lookbackDays: Number(body.lookbackDays || 2),
      });
      const availableDates = await listAvailablePackDates();
      res.json({ ...syncRes, availableDates });
    } catch (err) {
      console.error('[Nudge DailySync POST Error]:', err);
      res.status(500).json({
        error: 'Failed to sync daily briefs.',
        detail: err?.message || String(err),
      });
    }
  });

  // --- Admin Daily Google Sheet Settings & Sync ---

  async function loadRecentPacksSummary() {
    const rows = await db.qAll(
      'SELECT pack_date, exam_category, exam_name, main_topic, warmup_questions_json, current_affairs_json, vocab_json, source_sender, created_at FROM nudge_daily_packs ORDER BY pack_date DESC, id DESC LIMIT 12'
    );
    return rows.map((r) => {
      const vocab = normalizeDailyVocab(safeJsonParse(r.vocab_json, {}), r.pack_date, r.exam_category);
      const vocabCount =
        vocab.idioms.length + vocab.oneWordSubstitutions.length + vocab.wordClusters.length;
      return {
        packDate: r.pack_date,
        examCategory: r.exam_category,
        examName: r.exam_name,
        mainTopic: r.main_topic,
        warmupCount: safeJsonParse(r.warmup_questions_json, []).length,
        currentAffairsCount: safeJsonParse(r.current_affairs_json, []).length,
        vocabCount,
        vocabBreakdown: {
          idioms: vocab.idioms.length,
          ows: vocab.oneWordSubstitutions.length,
          clusters: vocab.wordClusters.length,
        },
        source: r.source_sender || 'sync',
        updatedAt: r.created_at,
      };
    });
  }

  app.get('/api/admin/daily-sheet', async (req, res) => {
    try {
      const user = await getCurrentNudgeUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      if (!user.is_admin) return res.status(403).json({ error: 'Admin access required.' });

      const savedRow = await db
        .qGet('SELECT value FROM global_settings WHERE key = ?', [SHEET_SETTINGS_KEY])
        .catch(() => null);
      const savedSheetUrl = String(savedRow?.value || '').trim();
      const envSheetUrl = String(process.env.GOOGLE_SHEET_URL || '').trim();
      const sheetUrl = savedSheetUrl || envSheetUrl;
      const recentPacks = await loadRecentPacksSummary();
      const lastSync = await getLastSyncDiagnostics(db.qGet);

      res.json({
        sheetUrl,
        savedSheetUrl,
        envSheetUrl,
        recentPacks,
        lastSync,
      });
    } catch (err) {
      console.error('[Admin DailySheet GET Error]:', err);
      res.status(500).json({ error: 'Failed to load daily Google Sheet settings.' });
    }
  });

  app.post('/api/admin/daily-sheet', async (req, res) => {
    try {
      const user = await getCurrentNudgeUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      if (!user.is_admin) return res.status(403).json({ error: 'Admin access required.' });

      const rawInput = req.body?.sheetUrl;
      const hasInputField = rawInput !== undefined;
      const cleanedInput = hasInputField ? String(rawInput || '').trim() : null;

      if (hasInputField) {
        if (cleanedInput === '') {
          await db.qRun('DELETE FROM global_settings WHERE key = ?', [SHEET_SETTINGS_KEY]);
          const fallbackUrl = await resolveConfiguredSheetUrl(db.qGet);
          const recentPacks = await loadRecentPacksSummary();
          const lastSync = await getLastSyncDiagnostics(db.qGet);
          return res.json({
            ok: true,
            cleared: true,
            sheetUrl: fallbackUrl,
            imported: 0,
            rowsScanned: 0,
            dates: [],
            recentPacks,
            lastSync,
          });
        }

        // Validate URL format before saving
        buildGoogleSheetCsvUrl(cleanedInput);
        await db.qRun(
          `INSERT INTO global_settings (key, value) VALUES (?, ?)
           ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
          [SHEET_SETTINGS_KEY, cleanedInput]
        );
      }

      const activeUrl = cleanedInput || (await resolveConfiguredSheetUrl(db.qGet));
      const syncRes = await syncGoogleSheetOnce(
        { dbRun: db.qRun, dbAll: db.qAll, dbGet: db.qGet },
        { sheetUrl: activeUrl, trigger: 'admin' }
      );
      const recentPacks = await loadRecentPacksSummary();
      const lastSync = await getLastSyncDiagnostics(db.qGet);

      res.json({
        ...syncRes,
        sheetUrl: activeUrl,
        recentPacks,
        lastSync,
      });
    } catch (err) {
      console.error('[Admin DailySheet POST Error]:', err);
      const msg = err?.message || 'Failed to sync Google Sheet.';
      const status = /Invalid Google Sheet|must use https|not public|HTML\/login|required/i.test(msg)
        ? 400
        : 500;
      res.status(status).json({ error: msg });
    }
  });

  // --- One-time self-deleting DB Upload route (only active until deleted on disk) ---
  const uploadModulePath = path.join(__dirname, 'nudgeUploadHandler.js');
  if (fs.existsSync(uploadModulePath)) {
    const { registerUploadDbRoutes } = require('./nudgeUploadHandler');
    registerUploadDbRoutes(app, db);
  } else {
    app.use('/upload-db', (req, res) => res.status(404).send('Not Found'));
    app.all('/api/nudge/upload-db', (req, res) => res.status(404).json({ error: 'Not Found' }));
  }
}

module.exports = { registerNudgeRoutes };
