const crypto = require('crypto');
const { spawn } = require('child_process');
const express = require('express');

const MAX_HISTORY_ITEMS = 50;

const POWERSHELL_WORKER_SCRIPT = `
[Console]::InputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'
})[0]

Function Await-WinRt($WinRtTask, $ResultType) {
  $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
  $netTask = $asTask.Invoke($null, @($WinRtTask))
  $netTask.Wait(-1) | Out-Null
  return $netTask.Result
}

[Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime] | Out-Null
$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$allVoices = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices

while ($true) {
  $line = [Console]::In.ReadLine()
  if ($null -eq $line) { break }
  if ([string]::IsNullOrWhiteSpace($line)) { continue }

  $req = $null
  try {
    $req = $line | ConvertFrom-Json
    if ($req.op -eq 'voices') {
      $list = @()
      foreach ($v in $allVoices) {
        $list += [PSCustomObject]@{
          name = $v.DisplayName
          language = $v.Language
          gender = $v.Gender.ToString()
        }
      }
      $resp = [PSCustomObject]@{ id = $req.id; ok = $true; voices = $list }
      [Console]::Out.WriteLine(($resp | ConvertTo-Json -Compress -Depth 4))
      [Console]::Out.Flush()
      continue
    }

    if ($req.op -eq 'synth') {
      if ($req.voiceName) {
        $match = $allVoices | Where-Object { $_.DisplayName -eq $req.voiceName } | Select-Object -First 1
        if ($match) { $synth.Voice = $match }
      }
      $stream = Await-WinRt ($synth.SynthesizeSsmlToStreamAsync([string]$req.ssml)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
      $size = [int]$stream.Size
      $bytes = [byte[]]::new($size)
      $dr = New-Object Windows.Storage.Streams.DataReader($stream)
      Await-WinRt ($dr.LoadAsync([uint32]$size)) ([uint32]) | Out-Null
      $dr.ReadBytes($bytes)

      $byteRate = [BitConverter]::ToInt32($bytes, 28)
      $dataSize = 0
      for ($i = 12; $i -lt $bytes.Length - 8;) {
        $cid = [System.Text.Encoding]::ASCII.GetString($bytes, $i, 4)
        $csz = [BitConverter]::ToInt32($bytes, $i + 4)
        if ($cid -eq 'data') { $dataSize = $csz; break }
        $i += 8 + $csz
      }
      $durationMs = if ($byteRate -gt 0) { [Math]::Round(($dataSize / $byteRate) * 1000) } else { 0 }

      $b64 = if ($req.measureOnly) { $null } else { [Convert]::ToBase64String($bytes) }
      $dr.Dispose()
      $stream.Dispose()

      $resp = [PSCustomObject]@{
        id = $req.id
        ok = $true
        durationMs = $durationMs
        wavBase64 = $b64
      }
      [Console]::Out.WriteLine(($resp | ConvertTo-Json -Compress))
      [Console]::Out.Flush()
      continue
    }

    $errResp = [PSCustomObject]@{ id = $req.id; ok = $false; error = 'Unknown op' }
    [Console]::Out.WriteLine(($errResp | ConvertTo-Json -Compress))
    [Console]::Out.Flush()
  } catch {
    $rid = if ($req -and $req.id) { $req.id } else { '' }
    $errResp = [PSCustomObject]@{ id = $rid; ok = $false; error = $_.Exception.Message }
    [Console]::Out.WriteLine(($errResp | ConvertTo-Json -Compress))
    [Console]::Out.Flush()
  }
}
`;

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function buildBlockSsml(block, voiceRate, pauseScale, language, includeBreaks) {
  const xmlLang = language === 'hi' ? 'hi-IN' : 'en-IN';
  const baseRateStr = Number(voiceRate).toFixed(3);
  const slowRateStr = Math.max(0.5, Number(voiceRate) * 0.9).toFixed(3);

  const fragments = [];
  let insideNormalProsody = false;

  const ensureNormalOpen = () => {
    if (!insideNormalProsody) {
      fragments.push(`<prosody rate="${baseRateStr}">`);
      insideNormalProsody = true;
    }
  };
  const ensureNormalClosed = () => {
    if (insideNormalProsody) {
      fragments.push('</prosody>');
      insideNormalProsody = false;
    }
  };

  const items = Array.isArray(block?.items) ? block.items : [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item && item.kind === 'text') {
      const speakText = String(item.speakText || '');
      const startsWithPunct = /^[.,?!;:।॥]/.test(speakText);
      if (startsWithPunct && fragments.length > 0 && fragments[fragments.length - 1] === ' ') {
        fragments.pop();
      }
      if (item.isSlow) {
        ensureNormalClosed();
        fragments.push(`<prosody rate="${slowRateStr}">${escapeXml(speakText)}</prosody>`);
      } else {
        ensureNormalOpen();
        fragments.push(escapeXml(speakText));
      }
      fragments.push(' ');
    } else if (includeBreaks && item) {
      ensureNormalOpen();
      const scaledMs = Math.max(80, Math.round(Number(item.jitteredMs || 250) * pauseScale));
      fragments.push(`<break time="${scaledMs}ms"/> `);
    }
  }

  ensureNormalClosed();

  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${xmlLang}">${fragments.join('').trim()}</speak>`;
}

class WinRtSsmlWorker {
  constructor() {
    this.proc = null;
    this.reqCounter = 0;
    this.stdoutBuf = '';
    this.pending = new Map();
    this.queue = Promise.resolve();
  }

  ensureStarted() {
    if (this.proc && !this.proc.killed) {
      return this.proc;
    }
    if (process.platform !== 'win32') {
      throw new Error('WinRT SSML worker is available on Windows only.');
    }

    const encodedScript = Buffer.from(POWERSHELL_WORKER_SCRIPT, 'utf16le').toString('base64');
    const child = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-EncodedCommand', encodedScript],
      { stdio: ['pipe', 'pipe', 'pipe'] }
    );

    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      this.stdoutBuf += chunk;
      let nlIdx;
      while ((nlIdx = this.stdoutBuf.indexOf('\n')) !== -1) {
        const line = this.stdoutBuf.slice(0, nlIdx).trim();
        this.stdoutBuf = this.stdoutBuf.slice(nlIdx + 1);
        if (!line) continue;
        try {
          const msg = JSON.parse(line);
          const waiter = this.pending.get(msg.id);
          if (waiter) {
            this.pending.delete(msg.id);
            if (msg.ok) waiter.resolve(msg);
            else waiter.reject(new Error(msg.error || 'SSML worker failed'));
          }
        } catch {
          // Ignore malformed stdout noise
        }
      }
    });

    child.on('error', (err) => {
      for (const [, waiter] of this.pending) {
        waiter.reject(err instanceof Error ? err : new Error('SSML worker spawn failed'));
      }
      this.pending.clear();
      this.proc = null;
    });

    child.on('exit', () => {
      for (const [, waiter] of this.pending) {
        waiter.reject(new Error('SSML worker exited'));
      }
      this.pending.clear();
      this.proc = null;
    });

    this.proc = child;
    return child;
  }

  send(payload) {
    const run = () =>
      new Promise((resolve, reject) => {
        let child;
        try {
          child = this.ensureStarted();
        } catch (err) {
          reject(err instanceof Error ? err : new Error(String(err)));
          return;
        }
        const id = `req-${++this.reqCounter}`;
        const timer = setTimeout(() => {
          this.pending.delete(id);
          reject(new Error('SSML synthesis timed out'));
        }, 20000);

        this.pending.set(id, {
          resolve: (res) => {
            clearTimeout(timer);
            resolve(res);
          },
          reject: (err) => {
            clearTimeout(timer);
            reject(err);
          },
        });

        child.stdin.write(JSON.stringify({ id, ...payload }) + '\n', 'utf8');
      });

    const next = this.queue.then(run, run);
    this.queue = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }

  dispose() {
    if (this.proc && !this.proc.killed) {
      this.proc.kill();
      this.proc = null;
    }
  }
}

function mapAttemptRow(row) {
  let result = null;
  try {
    result = JSON.parse(row.result_json);
  } catch {
    result = null;
  }
  if (!result) return null;
  return {
    id: row.id,
    createdAt: row.created_at,
    passageTitle: row.passage_title,
    masterText: row.master_text,
    typedText: row.typed_text,
    dictationWpm: Number(row.dictation_wpm) || 80,
    result,
  };
}

function registerStenoRoutes(app, server, deps) {
  const { db, verifySessionToken, parseCookies, SESSION_COOKIE_NAME } = deps;
  const worker = new WinRtSsmlWorker();
  const stenoJsonParser = express.json({ limit: '5mb' });

  server?.on?.('close', () => worker.dispose());

  async function requireStenoUser(req, res, next) {
    try {
      const cookies = parseCookies(req);
      const verified = verifySessionToken(cookies[SESSION_COOKIE_NAME]);
      if (!verified || !verified.uid) {
        return res.status(401).json({ error: 'Authentication required for SSC Steno Skill Studio.' });
      }
      const user = await db.qGet('SELECT id, name, email FROM users WHERE id = ?', [verified.uid]);
      if (!user) {
        return res.status(401).json({ error: 'Authentication required for SSC Steno Skill Studio.' });
      }
      req.stenoUser = user;
      next();
    } catch {
      res.status(500).json({ error: 'Failed to verify authentication.' });
    }
  }

  async function fetchUserHistory(userId) {
    const rows = await db.qAll(
      `SELECT * FROM steno_attempts
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT ?`,
      [userId, MAX_HISTORY_ITEMS]
    );
    return rows.map(mapAttemptRow).filter(Boolean);
  }

  // --- SSC Steno SQLite Practice History Endpoints ---

  app.get('/api/steno/history', requireStenoUser, async (req, res) => {
    try {
      const records = await fetchUserHistory(req.stenoUser.id);
      res.json({ records });
    } catch (err) {
      console.error('[Steno History Fetch Error]:', err);
      res.status(500).json({ error: 'Failed to load Steno attempt history.' });
    }
  });

  app.post('/api/steno/history', requireStenoUser, stenoJsonParser, async (req, res) => {
    try {
      const body = req.body || {};
      const result = body.result;
      if (!result || typeof result !== 'object') {
        return res.status(400).json({ error: 'Invalid evaluation result payload.' });
      }

      const id = String(body.id || '').trim() || crypto.randomUUID();
      const createdAt = String(body.createdAt || '').trim() || new Date().toISOString();
      const passageTitle = String(body.passageTitle || 'Custom Passage').slice(0, 240);
      const masterText = String(body.masterText || '');
      const typedText = String(body.typedText || '');
      const dictationWpm = Math.max(40, Math.min(160, Math.round(Number(body.dictationWpm) || 80)));

      if (!masterText.trim()) {
        return res.status(400).json({ error: 'Master passage text is required.' });
      }

      const grade = result?.options?.grade === 'grade-c' ? 'grade-c' : 'grade-d';
      const category = String(result?.options?.category || 'UR').slice(0, 16);
      const language = result?.options?.language === 'hi' ? 'hi' : 'en';
      const errorPercentage = Number(result.errorPercentage) || 0;
      const qualified = result?.selectedVerdict?.qualified ? 1 : 0;
      const masterWordCount = Math.round(Number(result.masterWordCount) || 0);
      const fullMistakes = Math.round(Number(result.fullMistakes) || 0);
      const halfMistakes = Math.round(Number(result.halfMistakes) || 0);
      const resultJson = JSON.stringify(result);

      await db.qRun(
        `INSERT INTO steno_attempts (
          id, user_id, created_at, passage_title, master_text, typed_text,
          dictation_wpm, grade, category, language, error_percentage, qualified,
          master_word_count, full_mistakes, half_mistakes, result_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, id) DO UPDATE SET
          created_at = excluded.created_at,
          passage_title = excluded.passage_title,
          master_text = excluded.master_text,
          typed_text = excluded.typed_text,
          dictation_wpm = excluded.dictation_wpm,
          grade = excluded.grade,
          category = excluded.category,
          language = excluded.language,
          error_percentage = excluded.error_percentage,
          qualified = excluded.qualified,
          master_word_count = excluded.master_word_count,
          full_mistakes = excluded.full_mistakes,
          half_mistakes = excluded.half_mistakes,
          result_json = excluded.result_json`,
        [
          id,
          req.stenoUser.id,
          createdAt,
          passageTitle,
          masterText,
          typedText,
          dictationWpm,
          grade,
          category,
          language,
          errorPercentage,
          qualified,
          masterWordCount,
          fullMistakes,
          halfMistakes,
          resultJson,
        ]
      );

      await db.qRun(
        `DELETE FROM steno_attempts
         WHERE user_id = ?
           AND id NOT IN (
             SELECT id FROM steno_attempts
             WHERE user_id = ?
             ORDER BY created_at DESC
             LIMIT ?
           )`,
        [req.stenoUser.id, req.stenoUser.id, MAX_HISTORY_ITEMS]
      );

      const records = await fetchUserHistory(req.stenoUser.id);
      res.status(201).json({ ok: true, records });
    } catch (err) {
      console.error('[Steno History Save Error]:', err);
      res.status(500).json({ error: 'Failed to save Steno attempt.' });
    }
  });

  app.delete('/api/steno/history/:id', requireStenoUser, async (req, res) => {
    try {
      await db.qRun('DELETE FROM steno_attempts WHERE user_id = ? AND id = ?', [
        req.stenoUser.id,
        String(req.params.id || ''),
      ]);
      const records = await fetchUserHistory(req.stenoUser.id);
      res.json({ ok: true, records });
    } catch (err) {
      console.error('[Steno History Delete Error]:', err);
      res.status(500).json({ error: 'Failed to delete Steno attempt.' });
    }
  });

  app.delete('/api/steno/history', requireStenoUser, async (req, res) => {
    try {
      await db.qRun('DELETE FROM steno_attempts WHERE user_id = ?', [req.stenoUser.id]);
      res.json({ ok: true, records: [] });
    } catch (err) {
      console.error('[Steno History Clear Error]:', err);
      res.status(500).json({ error: 'Failed to clear Steno attempt history.' });
    }
  });

  // --- WinRT SSML Dictation TTS Endpoints (with graceful non-Windows fallback) ---

  app.get('/api/tts/voices', requireStenoUser, async (_req, res) => {
    if (process.platform !== 'win32') {
      return res.json({
        supported: false,
        voices: [],
        reason: 'WinRT SSML worker is available on Windows only; using browser speech synthesis.',
      });
    }
    try {
      const result = await worker.send({ op: 'voices' });
      res.json({ supported: true, voices: result.voices || [] });
    } catch (err) {
      res.json({
        supported: false,
        voices: [],
        reason: err instanceof Error ? err.message : 'SSML voices unavailable',
      });
    }
  });

  app.post('/api/tts/calibrate-block', requireStenoUser, stenoJsonParser, async (req, res) => {
    if (process.platform !== 'win32') {
      return res.status(400).json({
        error: 'WinRT SSML calibration is available on Windows hosts only.',
      });
    }
    try {
      const { block, wpm, language, voiceName, initialRate } = req.body || {};
      if (!block || !Array.isArray(block.items)) {
        return res.status(400).json({ error: 'Invalid dictation block' });
      }

      const safeWordCount = Math.max(1, Number(block.wordCount) || 1);
      const safeWpm = Math.max(40, Number(wpm) || 80);
      const lang = language === 'hi' ? 'hi' : 'en';

      const targetTimeMs = Math.max(500, Math.round((safeWordCount * 60000) / safeWpm));
      const totalPausesMs = Math.max(0, Number(block.totalJitteredPausesMs) || 0);

      const estSpeechMs = Math.max(targetTimeMs * 0.45, targetTimeMs - totalPausesMs);
      const estSpeechWpm = (safeWordCount * 60000) / estSpeechMs;
      let voiceRate = clamp(
        typeof initialRate === 'number' && Number.isFinite(initialRate) ? initialRate : estSpeechWpm / 140,
        0.6,
        2.0
      );

      let speechTimeMs = estSpeechMs;
      let pauseScale = 1.0;
      let iterations = 0;

      for (let attempt = 0; attempt < 5; attempt++) {
        iterations = attempt + 1;
        const speechOnlySsml = buildBlockSsml(block, voiceRate, 1.0, lang, false);
        const measured = await worker.send({
          op: 'synth',
          ssml: speechOnlySsml,
          voiceName,
          measureOnly: true,
        });
        speechTimeMs = Math.max(200, measured.durationMs ?? estSpeechMs);

        if (totalPausesMs === 0) {
          const ratio = speechTimeMs / targetTimeMs;
          if (ratio >= 0.94 && ratio <= 1.06) break;
          voiceRate = clamp(voiceRate * ratio, 0.55, 2.2);
          continue;
        }

        pauseScale = (targetTimeMs - speechTimeMs) / totalPausesMs;
        if (pauseScale >= 0.7 && pauseScale <= 1.5) {
          break;
        }

        const idealSpeechMs = Math.max(targetTimeMs * 0.35, targetTimeMs - totalPausesMs);
        const nextRate = clamp(voiceRate * (speechTimeMs / idealSpeechMs), 0.55, 2.2);
        if (Math.abs(nextRate - voiceRate) < 0.015) break;
        voiceRate = nextRate;
      }

      const clampedPauseScale = totalPausesMs > 0 ? clamp(pauseScale, 0.7, 1.5) : 1.0;
      let breakScale = clampedPauseScale;
      let finalSsml = buildBlockSsml(block, voiceRate, breakScale, lang, true);
      let finalAudio = await worker.send({
        op: 'synth',
        ssml: finalSsml,
        voiceName,
        measureOnly: false,
      });

      let finalDurationMs = finalAudio.durationMs ?? targetTimeMs;
      if (totalPausesMs > 0 && Math.abs(finalDurationMs - targetTimeMs) > 250) {
        const observedPauseSpan = Math.max(200, finalDurationMs - speechTimeMs);
        const desiredPauseSpan = Math.max(150, targetTimeMs - speechTimeMs);
        const overheadRatio = desiredPauseSpan / observedPauseSpan;
        const trimmedBreakScale = clamp(breakScale * overheadRatio, 0.45, 1.65);
        if (Math.abs(trimmedBreakScale - breakScale) >= 0.03) {
          breakScale = trimmedBreakScale;
          finalSsml = buildBlockSsml(block, voiceRate, breakScale, lang, true);
          finalAudio = await worker.send({
            op: 'synth',
            ssml: finalSsml,
            voiceName,
            measureOnly: false,
          });
          finalDurationMs = finalAudio.durationMs ?? finalDurationMs;
          iterations += 1;
        }
      }

      res.json({
        audioBase64: finalAudio.wavBase64,
        durationMs: finalDurationMs,
        speechTimeMs,
        targetTimeMs,
        pauseScale: Number(clampedPauseScale.toFixed(3)),
        unclampedPauseScale: Number(pauseScale.toFixed(3)),
        calibratedRate: Number(voiceRate.toFixed(3)),
        iterations,
        finalSsml,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'SSML synthesis error',
      });
    }
  });
}

module.exports = {
  buildBlockSsml,
  registerStenoRoutes,
};
