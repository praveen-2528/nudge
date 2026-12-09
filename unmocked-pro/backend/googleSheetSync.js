const {
  parseDailyMailContent,
  saveDailyPackToDb,
} = require('./dailyMailCore');

const SHEET_SETTINGS_KEY = 'google_sheet_url';

function normalizeSheetDate(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const slashIso = s.match(/^(\d{4})[/.](\d{1,2})[/.](\d{1,2})$/);
  if (slashIso) {
    return `${slashIso[1]}-${slashIso[2].padStart(2, '0')}-${slashIso[3].padStart(2, '0')}`;
  }
  const dmy = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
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

  const sheetIdMatch = parsed.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (sheetIdMatch) {
    const sheetId = sheetIdMatch[1];
    const sheetName = parsed.searchParams.get('sheet');
    if (sheetName) {
      return [
        `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`,
      ];
    }

    const gidFromQuery = parsed.searchParams.get('gid');
    const gidFromHash = (parsed.hash || '').match(/gid=(\d+)/)?.[1];
    const gid = gidFromQuery || gidFromHash || '';
    const isDriveBackedExcel =
      parsed.searchParams.get('rtpof') === 'true' || parsed.searchParams.get('sd') === 'true';

    const candidates = [];
    if (gid && !isDriveBackedExcel) {
      candidates.push(`https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gid}`);
    }
    candidates.push(`https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`);
    candidates.push(
      `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&sheet=Daily_Payloads`
    );
    candidates.push(
      `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv${gid ? `&gid=${gid}` : ''}`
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

function detectColumns(firstRow) {
  const normalized = firstRow.map((c) => String(c || '').trim().toLowerCase());
  const hasJsonContent = firstRow.some((c) => /"cold_start_by_subject"|"current_affairs"|"main_topic"|"warmup_questions"|"exam_name"/.test(String(c || '')));
  if (hasJsonContent) {
    return { hasHeader: false, jsonCol: -1, dateCol: -1, examCol: -1 };
  }

  const jsonCol = normalized.findIndex((h) =>
    ['json', 'payload', 'daily_json', 'content', 'data', 'brief', 'daily_brief'].includes(h)
  );
  const dateCol = normalized.findIndex((h) => ['date', 'pack_date', 'day'].includes(h));
  const examCol = normalized.findIndex((h) => ['exam', 'exam_name', 'category'].includes(h));
  const looksLikeHeader = jsonCol >= 0 || dateCol >= 0 || examCol >= 0;

  return {
    hasHeader: looksLikeHeader,
    jsonCol,
    dateCol,
    examCol,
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

async function fetchSingleCsv(csvUrl) {
  const response = await fetch(csvUrl, {
    method: 'GET',
    redirect: 'follow',
    headers: {
      'User-Agent': 'NudgeUnMockedSheetSync/1.0',
      Accept: 'text/csv, text/plain, */*',
    },
    signal: AbortSignal.timeout(20000),
  });

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      const authErr = new Error("Google Sheet is not public (401/403). Set Share access to 'Anyone with the link -> Viewer'.");
      authErr.isAuthError = true;
      throw authErr;
    }
    throw new Error(`Failed to fetch Google Sheet CSV (HTTP ${response.status}).`);
  }

  const csvText = await response.text();
  if (/^\s*<!doctype\s+html|^\s*<html/i.test(csvText) || response.url.includes('accounts.google.com')) {
    throw new Error("Google Sheet returned an HTML/login page instead of CSV. Set Share access to 'Anyone with the link -> Viewer'.");
  }

  return csvText;
}

function extractPacksFromCsv(csvText, lookbackDays = 0) {
  const rows = parseCsvRows(csvText);
  if (rows.length === 0) {
    return { rowsScanned: 0, skippedInvalid: 0, items: [] };
  }

  const layout = detectColumns(rows[0]);
  const dataRows = layout.hasHeader ? rows.slice(1) : rows;

  let cutoffDateStr = '';
  if (lookbackDays > 0) {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - lookbackDays);
    cutoffDateStr = cutoff.toISOString().slice(0, 10);
  }

  let skippedInvalid = 0;
  const items = [];

  for (const r of dataRows) {
    const fallbackDate = layout.dateCol >= 0 ? normalizeSheetDate(r[layout.dateCol]) : '';
    const subjectHint = layout.examCol >= 0 ? String(r[layout.examCol] || '').trim() : '';

    let jsonCell = layout.jsonCol >= 0 ? String(r[layout.jsonCol] || '').trim() : '';
    if (!jsonCell) {
      jsonCell =
        r
          .map((c) => String(c || '').trim())
          .find(
            (c) =>
              c.includes('{') &&
              /cold_start_by_subject|current_affairs|main_topic|warmup_questions|exam_name/.test(c)
          ) || '';
    }

    if (!jsonCell) {
      continue;
    }

    const pack = parseDailyMailContent({
      text: jsonCell,
      subject: subjectHint || 'Google Sheet Daily Brief',
      fallbackDate,
    });

    if (!pack) {
      skippedInvalid += 1;
      continue;
    }

    if (cutoffDateStr && pack.packDate < cutoffDateStr) {
      continue;
    }

    items.push({ pack, subjectHint });
  }

  return {
    rowsScanned: dataRows.length,
    skippedInvalid,
    items,
  };
}

async function syncGoogleSheetOnce(dbAccess, options = {}) {
  const sheetUrl = String(options.sheetUrl || (await resolveConfiguredSheetUrl(dbAccess.dbGet)) || '').trim();
  if (!sheetUrl) {
    return {
      ok: false,
      skipped: true,
      source: 'google_sheet',
      reason: 'GOOGLE_SHEET_URL is not configured',
      rowsScanned: 0,
      imported: 0,
      dates: [],
    };
  }

  const csvUrls = buildGoogleSheetCsvUrls(sheetUrl);
  const lookbackDays = Number(options.lookbackDays ?? process.env.GOOGLE_SHEET_LOOKBACK_DAYS ?? '0');

  let lastError = null;
  let lastValidSummary = null;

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
      lastValidSummary = parsed;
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

    return {
      ok: true,
      skipped: false,
      source: 'google_sheet',
      rowsScanned: parsed.rowsScanned,
      imported,
      skippedInvalid: parsed.skippedInvalid,
      dates: Array.from(datesSet).sort().reverse(),
    };
  }

  if (lastValidSummary) {
    return {
      ok: true,
      skipped: false,
      source: 'google_sheet',
      rowsScanned: lastValidSummary.rowsScanned,
      imported: 0,
      skippedInvalid: lastValidSummary.skippedInvalid,
      dates: [],
    };
  }

  throw lastError || new Error('Failed to fetch Google Sheet CSV.');
}

module.exports = {
  SHEET_SETTINGS_KEY,
  buildGoogleSheetCsvUrl,
  buildGoogleSheetCsvUrls,
  parseCsvRows,
  resolveConfiguredSheetUrl,
  syncGoogleSheetOnce,
};
