const {
  getTodayDateString,
  parseDailyMailContent,
  saveDailyPackToDb,
} = require('./dailyMailCore');

const SHEET_SETTINGS_KEY = 'google_sheet_url';
const LAST_SYNC_SETTINGS_KEY = 'google_sheet_last_sync';

const MONTH_MAP = {
  jan: '01',
  january: '01',
  feb: '02',
  february: '02',
  mar: '03',
  march: '03',
  apr: '04',
  april: '04',
  may: '05',
  jun: '06',
  june: '06',
  jul: '07',
  july: '07',
  aug: '08',
  august: '08',
  sep: '09',
  sept: '09',
  september: '09',
  oct: '10',
  october: '10',
  nov: '11',
  november: '11',
  dec: '12',
  december: '12',
};

function normalizeSheetDate(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';

  // Direct ISO or ISO with timestamp (e.g. 2026-12-10 or 2026-12-10 00:00:00 or 2026-12-10T06:00:00Z)
  const isoPrefix = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s].*)?$/);
  if (isoPrefix) {
    const m = Number(isoPrefix[2]);
    const d = Number(isoPrefix[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${isoPrefix[1]}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  // Named month formats: "10-Dec-2026", "10 Dec 2026", "Dec 10, 2026"
  const dMonY = s.match(/^(\d{1,2})[\s,-]+([A-Za-z]+)[\s,-]+(\d{4})$/);
  if (dMonY && MONTH_MAP[dMonY[2].toLowerCase()]) {
    const mon = MONTH_MAP[dMonY[2].toLowerCase()];
    const day = Number(dMonY[1]);
    if (day >= 1 && day <= 31) {
      return `${dMonY[3]}-${mon}-${String(day).padStart(2, '0')}`;
    }
  }
  const monDY = s.match(/^([A-Za-z]+)[\s,-]+(\d{1,2})[\s,]+(\d{4})$/);
  if (monDY && MONTH_MAP[monDY[1].toLowerCase()]) {
    const mon = MONTH_MAP[monDY[1].toLowerCase()];
    const day = Number(monDY[2]);
    if (day >= 1 && day <= 31) {
      return `${monDY[3]}-${mon}-${String(day).padStart(2, '0')}`;
    }
  }

  // Numeric slash/dash dates: DD-MM-YYYY or MM/DD/YYYY
  const dmyOrMdy = s.match(/^(\d{1,2})([-/.])(\d{1,2})\2(\d{4})(?:[\sT].*)?$/);
  if (dmyOrMdy) {
    const a = Number(dmyOrMdy[1]);
    const b = Number(dmyOrMdy[3]);
    const year = dmyOrMdy[4];
    // Unambiguous MM/DD/YYYY (e.g. 12/25/2026 exported by US Google Sheets)
    if (b > 12 && a >= 1 && a <= 12) {
      return `${year}-${String(a).padStart(2, '0')}-${String(b).padStart(2, '0')}`;
    }
    // Standard DD-MM-YYYY / DD/MM/YYYY
    if (a >= 1 && a <= 31 && b >= 1 && b <= 12) {
      return `${year}-${String(b).padStart(2, '0')}-${String(a).padStart(2, '0')}`;
    }
  }

  // Excel serial date numbers (e.g., 45658 = 2025-01-01 .. 60000)
  if (/^\d{5}(?:\.\d+)?$/.test(s)) {
    const serial = Math.floor(Number(s));
    if (serial >= 40000 && serial <= 65000) {
      const utcMs = Date.UTC(1899, 11, 30) + serial * 86400000;
      const dt = new Date(utcMs);
      if (!Number.isNaN(dt.getTime())) {
        return dt.toISOString().slice(0, 10);
      }
    }
  }

  return '';
}

function buildGoogleSheetCsvUrls(rawUrl) {
  const input = String(rawUrl || '').trim();
  if (!input) {
    throw new Error('Google Sheet URL is required.');
  }

  let parsed;
  try {
    parsed = new URL(input);
  } catch {
    throw new Error('Invalid Google Sheet URL.');
  }

  const isLocalTestHost =
    parsed.protocol === 'http:' &&
    (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost');

  if (parsed.protocol !== 'https:' && !isLocalTestHost) {
    throw new Error('Google Sheet URL must use https://.');
  }

  // Already a direct CSV export / published CSV URL
  if (
    (parsed.pathname.endsWith('/export') && parsed.searchParams.get('format') === 'csv') ||
    parsed.searchParams.get('output') === 'csv' ||
    parsed.searchParams.get('tqx') === 'out:csv'
  ) {
    return [parsed.toString()];
  }

  // Handle "Publish to web" /pubhtml links by converting to CSV endpoint
  if (parsed.pathname.includes('/spreadsheets/d/') && parsed.pathname.endsWith('/pubhtml')) {
    const pubUrl = new URL(parsed.toString());
    pubUrl.pathname = pubUrl.pathname.replace(/\/pubhtml$/, '/pub');
    pubUrl.searchParams.set('output', 'csv');
    const gid = parsed.searchParams.get('gid') || (parsed.hash || '').match(/gid=(\d+)/)?.[1];
    if (gid && !pubUrl.searchParams.get('gid')) {
      pubUrl.searchParams.set('gid', gid);
    }
    return [pubUrl.toString()];
  }

  const sheetIdMatch = parsed.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (sheetIdMatch) {
    const sheetId = sheetIdMatch[1];
    const sheetName = parsed.searchParams.get('sheet');
    if (sheetName) {
      return [
        `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(sheetName)}`,
        `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`,
      ];
    }

    const gidFromQuery = parsed.searchParams.get('gid');
    const gidFromHash = (parsed.hash || '').match(/gid=(\d+)/)?.[1];
    const gid = gidFromQuery || gidFromHash || '';

    const candidates = [];
    // If user copied a link pointing directly at a specific tab gid, try that tab first
    if (gid) {
      candidates.push(`https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gid}`);
      candidates.push(`https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&headers=1&gid=${gid}`);
    }
    candidates.push(`https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`);
    candidates.push(
      `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&headers=1&sheet=Daily_Payloads`
    );
    candidates.push(
      `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&headers=1&sheet=Daily_Briefs`
    );
    candidates.push(
      `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&headers=1${gid ? `&gid=${gid}` : ''}`
    );
    return [...new Set(candidates)];
  }

  return [parsed.toString()];
}

function buildGoogleSheetCsvUrl(rawUrl) {
  return buildGoogleSheetCsvUrls(rawUrl)[0];
}

function parseCsvRows(csvText) {
  const text = String(csvText || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((r) => r.some((c) => String(c || '').trim() !== ''));
}

function normalizeHeaderName(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

const KNOWN_JSON_PAYLOAD_HINT =
  /"(?:cold_start_by_subject|coldStartBySubject|current_affairs|currentAffairs|main_topic|mainTopic|warmup_questions|warmupQuestions|exam_name|examName|idioms|one_word_substitutions|oneWordSubstitutions|identical_words|word_clusters|wordClusters|vocab)"/;

function detectColumns(firstRow) {
  const normalized = firstRow.map(normalizeHeaderName);
  const hasJsonContent = firstRow.some((c) => KNOWN_JSON_PAYLOAD_HINT.test(String(c || '')));
  if (hasJsonContent) {
    return {
      hasHeader: false,
      dateCol: -1,
      examCol: -1,
      topicCol: -1,
      caCol: -1,
      qaCol: -1,
      vocabCol: -1,
      jsonCol: -1,
    };
  }

  const findHeader = (aliases) => normalized.findIndex((h) => aliases.includes(h));

  const dateCol = findHeader(['date', 'pack_date', 'day', 'study_date']);
  const examCol = findHeader(['exam', 'exam_name', 'category']);
  const topicCol = findHeader(['topic', 'main_topic', 'headline']);
  const caCol = findHeader([
    'currentaffairs',
    'current_affairs',
    'ca',
    'ca_json',
    'current_affair',
    'current_affairs_json',
  ]);
  const qaCol = findHeader([
    'coldstart_qa',
    'cold_start_qa',
    'coldstart',
    'cold_start',
    'qa',
    'qa_json',
    'coldstart_json',
    'warmup_questions',
    'questions',
  ]);
  const vocabCol = findHeader(['vocab', 'vocab_json', 'vocabulary', 'daily_vocab', 'dailyvocab']);
  const jsonCol = findHeader(['json', 'payload', 'daily_json', 'content', 'data', 'brief', 'daily_brief']);

  const looksLikeHeader =
    dateCol >= 0 ||
    examCol >= 0 ||
    topicCol >= 0 ||
    caCol >= 0 ||
    qaCol >= 0 ||
    vocabCol >= 0 ||
    jsonCol >= 0;

  return {
    hasHeader: looksLikeHeader,
    dateCol,
    examCol,
    topicCol,
    caCol,
    qaCol,
    vocabCol,
    jsonCol,
  };
}

function parseSheetCellValue(rawCell) {
  const cleaned = String(rawCell || '')
    .replace(/^\uFEFF/, '')
    .replace(/\u00A0/g, ' ')
    .trim();
  if (!cleaned) return { ok: true, empty: true, value: null };

  const fenced = cleaned.match(/^```(?:json)?\s*([\s\S]*?)```$/i);
  const candidate = fenced ? fenced[1].trim() : cleaned;

  const stripTrailing = (s) => s.replace(/,\s*([}\]])/g, '$1');
  const attempts = [
    () => candidate,
    () => candidate.replace(/[\x00-\x09\x0B\x0C\x0E-\x1F]/g, ' '),
    () => stripTrailing(candidate.replace(/[\x00-\x1F]/g, ' ')),
    () =>
      stripTrailing(
        candidate.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[\x00-\x1F]/g, ' ')
      ),
  ];

  let lastErr = null;
  for (const fn of attempts) {
    try {
      return { ok: true, empty: false, value: JSON.parse(fn()) };
    } catch (err) {
      lastErr = err;
    }
  }
  return { ok: false, empty: false, error: lastErr?.message || 'Invalid JSON syntax' };
}

function extractPacksFromCsv(csvText, lookbackDays = 0) {
  const rows = parseCsvRows(csvText);
  if (rows.length === 0) {
    return { rowsScanned: 0, skippedInvalid: 0, items: [], rowErrors: [] };
  }

  const layout = detectColumns(rows[0]);
  const dataRows = layout.hasHeader ? rows.slice(1) : rows;
  const isSplitFormat = layout.caCol >= 0 || layout.qaCol >= 0 || layout.vocabCol >= 0;

  let cutoffDateStr = '';
  if (lookbackDays > 0) {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - lookbackDays);
    cutoffDateStr = cutoff.toISOString().slice(0, 10);
  }

  let skippedInvalid = 0;
  const rowErrors = [];
  const items = [];

  for (let rowIdx = 0; rowIdx < dataRows.length; rowIdx++) {
    const r = dataRows[rowIdx];
    const displayRowNum = layout.hasHeader ? rowIdx + 2 : rowIdx + 1;
    const rawDateCell = layout.dateCol >= 0 ? String(r[layout.dateCol] || '').trim() : '';
    const fallbackDate = layout.dateCol >= 0 ? normalizeSheetDate(rawDateCell) : '';
    const subjectHint = layout.examCol >= 0 ? String(r[layout.examCol] || '').trim() : '';
    const topicHint = layout.topicCol >= 0 ? String(r[layout.topicCol] || '').trim() : '';

    if (isSplitFormat) {
      const caRaw = layout.caCol >= 0 ? String(r[layout.caCol] || '').trim() : '';
      const qaRaw = layout.qaCol >= 0 ? String(r[layout.qaCol] || '').trim() : '';
      const vocabRaw = layout.vocabCol >= 0 ? String(r[layout.vocabCol] || '').trim() : '';
      const legacyJsonRaw = layout.jsonCol >= 0 ? String(r[layout.jsonCol] || '').trim() : '';

      if (!caRaw && !qaRaw && !vocabRaw && !legacyJsonRaw) {
        continue;
      }

      if (rawDateCell && !fallbackDate) {
        skippedInvalid += 1;
        rowErrors.push(`Row ${displayRowNum}: unrecognized Date "${rawDateCell}" (expected yyyy-mm-dd)`);
        continue;
      }

      let combined = {};
      let parsedParts = 0;
      const cellFailures = [];

      if (legacyJsonRaw) {
        const res = parseSheetCellValue(legacyJsonRaw);
        if (res.ok && res.value && typeof res.value === 'object' && !Array.isArray(res.value)) {
          combined = { ...res.value };
          parsedParts += 1;
        } else if (!res.ok) {
          cellFailures.push(`JSON: ${res.error}`);
        }
      }

      if (qaRaw) {
        const res = parseSheetCellValue(qaRaw);
        if (res.ok && res.value) {
          parsedParts += 1;
          if (Array.isArray(res.value)) {
            combined.warmup_questions = res.value;
          } else if (typeof res.value === 'object') {
            combined = { ...combined, ...res.value };
          }
        } else if (!res.ok) {
          cellFailures.push(`ColdStart_QA: ${res.error}`);
        }
      }

      if (caRaw) {
        const res = parseSheetCellValue(caRaw);
        if (res.ok && res.value) {
          parsedParts += 1;
          if (Array.isArray(res.value)) {
            combined.current_affairs = res.value;
          } else if (typeof res.value === 'object') {
            const arr =
              res.value.current_affairs ||
              res.value.currentAffairs ||
              (res.value.headline || res.value.paragraph ? [res.value] : []);
            combined.current_affairs = arr;
            if (!combined.main_topic && (res.value.main_topic || res.value.mainTopic)) {
              combined.main_topic = res.value.main_topic || res.value.mainTopic;
            }
            if (!combined.exam_name && (res.value.exam_name || res.value.examName)) {
              combined.exam_name = res.value.exam_name || res.value.examName;
            }
            if (!combined.date && (res.value.date || res.value.packDate)) {
              combined.date = res.value.date || res.value.packDate;
            }
          }
        } else if (!res.ok) {
          cellFailures.push(`CurrentAffairs: ${res.error}`);
        }
      }

      if (vocabRaw) {
        const res = parseSheetCellValue(vocabRaw);
        if (res.ok && res.value) {
          parsedParts += 1;
          combined.vocab =
            res.value.vocab && typeof res.value.vocab === 'object' ? res.value.vocab : res.value;
        } else if (!res.ok) {
          cellFailures.push(`Vocab: ${res.error}`);
        }
      }

      if (cellFailures.length > 0) {
        rowErrors.push(
          `Row ${displayRowNum} (${fallbackDate || rawDateCell || 'no date'}): ${cellFailures.join('; ')}`
        );
      }

      if (parsedParts === 0) {
        skippedInvalid += 1;
        continue;
      }

      if (!combined.date && fallbackDate) combined.date = fallbackDate;
      if (!combined.exam_name && subjectHint) combined.exam_name = subjectHint;
      if (!combined.main_topic && topicHint) combined.main_topic = topicHint;
      if (!combined.exam_name && !combined.exam_category) combined.exam_name = 'All Exams';

      const pack = parseDailyMailContent({
        text: JSON.stringify(combined),
        subject: topicHint || subjectHint || 'Google Sheet Daily Brief',
        fallbackDate: fallbackDate || getTodayDateString(),
      });

      if (!pack) {
        skippedInvalid += 1;
        rowErrors.push(`Row ${displayRowNum}: failed to assemble daily pack`);
        continue;
      }

      if (cutoffDateStr && pack.packDate < cutoffDateStr) {
        continue;
      }

      items.push({ pack, subjectHint: topicHint || subjectHint });
      continue;
    }

    // Legacy 2-column (or auto-detected single JSON cell) layout
    let jsonCell = layout.jsonCol >= 0 ? String(r[layout.jsonCol] || '').trim() : '';
    if (!jsonCell) {
      jsonCell =
        r
          .map((c) => String(c || '').trim())
          .find((c) => c.includes('{') && KNOWN_JSON_PAYLOAD_HINT.test(c)) || '';
    }

    if (!jsonCell) {
      continue;
    }

    if (rawDateCell && !fallbackDate) {
      skippedInvalid += 1;
      rowErrors.push(`Row ${displayRowNum}: unrecognized Date "${rawDateCell}" (expected yyyy-mm-dd)`);
      continue;
    }

    const pack = parseDailyMailContent({
      text: jsonCell,
      subject: topicHint || subjectHint || 'Google Sheet Daily Brief',
      fallbackDate,
    });

    if (!pack) {
      skippedInvalid += 1;
      rowErrors.push(
        `Row ${displayRowNum} (${fallbackDate || rawDateCell || 'no date'}): invalid JSON payload (check Excel 32,767-char truncation or quotes)`
      );
      continue;
    }

    if (cutoffDateStr && pack.packDate < cutoffDateStr) {
      continue;
    }

    items.push({ pack, subjectHint: topicHint || subjectHint });
  }

  return {
    rowsScanned: dataRows.length,
    skippedInvalid,
    rowErrors,
    items,
  };
}

async function resolveConfiguredSheetUrl(dbGet) {
  if (typeof dbGet === 'function') {
    try {
      const row = await dbGet('SELECT value FROM global_settings WHERE key = ?', [SHEET_SETTINGS_KEY]);
      const saved = String(row?.value || '').trim();
      if (saved) return saved;
    } catch {
      // Fall back to environment variable if global_settings is unavailable
    }
  }
  return String(process.env.GOOGLE_SHEET_URL || '').trim();
}

async function getLastSyncDiagnostics(dbGet) {
  if (typeof dbGet !== 'function') return null;
  try {
    const row = await dbGet('SELECT value FROM global_settings WHERE key = ?', [LAST_SYNC_SETTINGS_KEY]);
    if (!row?.value) return null;
    return JSON.parse(row.value);
  } catch {
    return null;
  }
}

async function saveSyncDiagnostics(dbRun, statusPayload) {
  if (typeof dbRun !== 'function') return;
  try {
    await dbRun(
      `INSERT INTO global_settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [LAST_SYNC_SETTINGS_KEY, JSON.stringify(statusPayload)]
    );
  } catch {
    // Ignore diagnostics persistence failures cleanly
  }
}

async function fetchSingleCsv(csvUrl) {
  let bustedUrl = csvUrl;
  try {
    const u = new URL(csvUrl);
    u.searchParams.set('_sync', String(Date.now()));
    bustedUrl = u.toString();
  } catch {
    // Keep original URL if non-standard
  }

  const response = await fetch(bustedUrl, {
    method: 'GET',
    redirect: 'follow',
    cache: 'no-store',
    headers: {
      'User-Agent': 'NudgeUnMockedSheetSync/1.0',
      Accept: 'text/csv, text/plain, */*',
      'Cache-Control': 'no-cache, no-store',
      Pragma: 'no-cache',
    },
    signal: AbortSignal.timeout(20000),
  });

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      const authErr = new Error(
        "Google Sheet is not public (401/403). Set Share access to 'Anyone with the link -> Viewer'."
      );
      authErr.isAuthError = true;
      throw authErr;
    }
    throw new Error(`Failed to fetch Google Sheet CSV (HTTP ${response.status}).`);
  }

  const csvText = await response.text();
  if (/^\s*<!doctype\s+html|^\s*<html/i.test(csvText) || response.url.includes('accounts.google.com')) {
    throw new Error(
      "Google Sheet returned an HTML/login page instead of CSV. Set Share access to 'Anyone with the link -> Viewer'."
    );
  }

  return csvText;
}

async function syncGoogleSheetOnce(dbAccess, options = {}) {
  const sheetUrl = String(options.sheetUrl || (await resolveConfiguredSheetUrl(dbAccess.dbGet)) || '').trim();
  const trigger = String(options.trigger || 'manual');

  if (!sheetUrl) {
    return {
      ok: false,
      skipped: true,
      source: 'google_sheet',
      reason: 'GOOGLE_SHEET_URL is not configured',
      rowsScanned: 0,
      imported: 0,
      skippedInvalid: 0,
      rowErrors: [],
      dates: [],
    };
  }

  const csvUrls = buildGoogleSheetCsvUrls(sheetUrl);
  const lookbackDays = Number(options.lookbackDays ?? process.env.GOOGLE_SHEET_LOOKBACK_DAYS ?? '0');

  let lastError = null;
  let lastValidSummary = null;

  try {
    for (const csvUrl of csvUrls) {
      let csvText;
      try {
        csvText = await fetchSingleCsv(csvUrl);
      } catch (err) {
        if (err?.isAuthError) throw err;
        lastError = err;
        continue;
      }

      const parsed = extractPacksFromCsv(csvText, lookbackDays);
      if (parsed.items.length === 0) {
        if (
          !lastValidSummary ||
          parsed.rowErrors.length > 0 ||
          (lastValidSummary.rowsScanned === 0 && parsed.rowsScanned > 0)
        ) {
          lastValidSummary = parsed;
        }
        continue;
      }

      let imported = 0;
      const datesSet = new Set();
      for (const { pack, subjectHint } of parsed.items) {
        await saveDailyPackToDb(dbAccess, pack, {
          subject: pack.mainTopic || subjectHint || 'Google Sheet Daily Brief',
          sender: 'google_sheet',
        });
        imported += 1;
        datesSet.add(pack.packDate);
      }

      const summary = {
        ok: true,
        skipped: false,
        source: 'google_sheet',
        rowsScanned: parsed.rowsScanned,
        imported,
        skippedInvalid: parsed.skippedInvalid,
        rowErrors: parsed.rowErrors.slice(0, 10),
        dates: Array.from(datesSet).sort().reverse(),
      };
      await saveSyncDiagnostics(dbAccess.dbRun, { ...summary, trigger, at: new Date().toISOString() });
      return summary;
    }

    if (lastValidSummary) {
      const summary = {
        ok: lastValidSummary.rowErrors.length === 0,
        skipped: false,
        source: 'google_sheet',
        rowsScanned: lastValidSummary.rowsScanned,
        imported: 0,
        skippedInvalid: lastValidSummary.skippedInvalid,
        rowErrors: lastValidSummary.rowErrors.slice(0, 10),
        dates: [],
      };
      await saveSyncDiagnostics(dbAccess.dbRun, { ...summary, trigger, at: new Date().toISOString() });
      return summary;
    }

    throw lastError || new Error('Failed to fetch Google Sheet CSV.');
  } catch (err) {
    await saveSyncDiagnostics(dbAccess.dbRun, {
      ok: false,
      skipped: false,
      source: 'google_sheet',
      trigger,
      at: new Date().toISOString(),
      imported: 0,
      rowsScanned: 0,
      skippedInvalid: 0,
      rowErrors: [],
      dates: [],
      error: err?.message || String(err),
    });
    throw err;
  }
}

module.exports = {
  SHEET_SETTINGS_KEY,
  LAST_SYNC_SETTINGS_KEY,
  normalizeSheetDate,
  buildGoogleSheetCsvUrl,
  buildGoogleSheetCsvUrls,
  parseCsvRows,
  extractPacksFromCsv,
  resolveConfiguredSheetUrl,
  getLastSyncDiagnostics,
  syncGoogleSheetOnce,
};
