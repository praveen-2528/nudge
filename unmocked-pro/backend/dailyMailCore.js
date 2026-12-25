const { ImapFlow } = require('imapflow');
const { simpleParser } = require('mailparser');

function normalizeExamCategory(rawExam) {
  const s = String(rawExam || '').trim().toLowerCase();
  if (!s || s === 'all' || s.includes('all exam')) return 'all';
  if (s.includes('ssc')) return 'ssc_cgl';
  if (s.includes('bank') || s.includes('ibps') || s.includes('sbi')) return 'banking';
  if (s.includes('gate')) return 'gate';
  if (s.includes('sem')) return 'semester';
  return 'all';
}

function getTodayDateString() {
  const tz = (process.env.DAILY_SYNC_TZ || process.env.IMAP_TZ || 'Asia/Kolkata').trim();
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}

function decodeMailEntities(rawText) {
  return String(rawText || '')
    .replace(/\u00A0/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&amp;/gi, '&')
    .replace(/\r\n/g, '\n');
}

function cleanMailText(rawText) {
  return decodeMailEntities(rawText)
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");
}

function stripHtmlTags(html) {
  return String(html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '');
}

const DAILY_JSON_KEY_PATTERN =
  /\{[\s\S]*["“](?:cold_start_by_subject|coldStartBySubject|current_affairs|currentAffairs|main_topic|mainTopic|warmup_questions|warmupQuestions|exam_name|examName|idioms|one_word_substitutions|oneWordSubstitutions|identical_words|word_clusters|wordClusters|vocab)["”][\s\S]*\}/;

function stripTrailingJsonCommas(str) {
  return String(str || '').replace(/,\s*([}\]])/g, '$1');
}

function balanceUnclosedJsonDelimiters(str) {
  const stack = [];
  let inString = false;
  let escape = false;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (inString) {
      if (escape) {
        escape = false;
        continue;
      }
      if (ch === '\\') {
        escape = true;
        continue;
      }
      if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === '{') stack.push('}');
    else if (ch === '[') stack.push(']');
    else if (ch === '}' || ch === ']') {
      if (stack.length > 0 && stack[stack.length - 1] === ch) {
        stack.pop();
      }
    }
  }
  if (inString || stack.length === 0 || stack.length > 4) return str;
  return str + stack.reverse().join('');
}

function tryParseJsonCandidate(candidate) {
  const base = String(candidate || '').trim();
  const attempts = [
    () => base,
    () => base.replace(/[\x00-\x09\x0B\x0C\x0E-\x1F]/g, ' '),
    () => stripTrailingJsonCommas(base.replace(/[\x00-\x1F]/g, ' ')),
    () =>
      balanceUnclosedJsonDelimiters(
        stripTrailingJsonCommas(base.replace(/[\x00-\x1F]/g, ' '))
      ),
    () =>
      balanceUnclosedJsonDelimiters(
        stripTrailingJsonCommas(
          base.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[\x00-\x1F]/g, ' ')
        )
      ),
  ];

  let lastErr = null;
  for (const buildJson of attempts) {
    try {
      return JSON.parse(buildJson());
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

function parseJsonFromMailBody(rawBody) {
  const entityDecoded = decodeMailEntities(rawBody).replace(/^\uFEFF/, '');
  const fenced = entityDecoded.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced
    ? fenced[1].trim()
    : (entityDecoded.match(DAILY_JSON_KEY_PATTERN) || [])[0];

  if (!candidate) return null;
  return tryParseJsonCandidate(candidate);
}

function normalizeDailyVocab(rawInput, packDate, examCategory) {
  const empty = { idioms: [], oneWordSubstitutions: [], wordClusters: [] };
  if (!rawInput || typeof rawInput !== 'object') return empty;

  const src =
    rawInput.vocab && typeof rawInput.vocab === 'object' && !Array.isArray(rawInput.vocab)
      ? rawInput.vocab
      : rawInput.daily_vocab && typeof rawInput.daily_vocab === 'object'
      ? rawInput.daily_vocab
      : rawInput;

  const rawIdioms = Array.isArray(src.idioms)
    ? src.idioms
    : Array.isArray(src.idioms_phrases)
    ? src.idioms_phrases
    : [];
  const idioms = rawIdioms
    .filter((item) => item && (item.phrase || item.idiom || item.term || item.expression))
    .map((item, idx) => ({
      id: String(item.id || `daily_vocab_idiom_${packDate}_${examCategory}_${idx + 1}`),
      phrase: String(item.phrase || item.idiom || item.term || item.expression || '').trim(),
      meaning: String(item.meaning || item.definition || item.explanation || '').trim(),
      example: String(item.example || item.usage || item.sentence || '').trim() || undefined,
    }));

  const rawOws = Array.isArray(src.one_word_substitutions)
    ? src.one_word_substitutions
    : Array.isArray(src.oneWordSubstitutions)
    ? src.oneWordSubstitutions
    : Array.isArray(src.ows)
    ? src.ows
    : Array.isArray(src.substitutions)
    ? src.substitutions
    : [];
  const oneWordSubstitutions = rawOws
    .filter((item) => item && (item.word || item.substitution || item.term || item.answer || item.phrase))
    .map((item, idx) => {
      const phrase = String(
        item.phrase || item.definition || item.description || item.clue || item.meaning || ''
      ).trim();
      const rawNote = String(item.meaning || item.note || '').trim();
      return {
        id: String(item.id || `daily_vocab_ows_${packDate}_${examCategory}_${idx + 1}`),
        word: String(item.word || item.substitution || item.term || item.answer || '').trim(),
        phrase,
        meaning: rawNote && rawNote !== phrase ? rawNote : undefined,
        example: String(item.example || item.usage || '').trim() || undefined,
      };
    });

  const rawClusters = Array.isArray(src.identical_words)
    ? src.identical_words
    : Array.isArray(src.identicalWords)
    ? src.identicalWords
    : Array.isArray(src.word_clusters)
    ? src.word_clusters
    : Array.isArray(src.wordClusters)
    ? src.wordClusters
    : Array.isArray(src.word_groups)
    ? src.word_groups
    : Array.isArray(src.similar_words)
    ? src.similar_words
    : Array.isArray(src.nuance_words)
    ? src.nuance_words
    : [];

  const wordClusters = rawClusters
    .filter(
      (group) =>
        group &&
        (group.base_word ||
          group.baseWord ||
          group.word ||
          group.group ||
          group.concept ||
          group.title ||
          group.label)
    )
    .map((group, idx) => {
      const rawVariants = Array.isArray(group.variants)
        ? group.variants
        : Array.isArray(group.identical_words)
        ? group.identical_words
        : Array.isArray(group.identicalWords)
        ? group.identicalWords
        : Array.isArray(group.words)
        ? group.words
        : Array.isArray(group.items)
        ? group.items
        : Array.isArray(group.synonyms)
        ? group.synonyms
        : [];
      const variants = rawVariants
        .filter((v) => v && (v.word || v.term || v.label || typeof v === 'string'))
        .map((v) => {
          if (typeof v === 'string') return { word: v.trim(), meaning: '' };
          const rawMeaning = String(v.meaning || v.definition || '').trim();
          const rawUsage = String(v.usage || '').trim();
          const rawExample = String(v.example || '').trim();
          return {
            word: String(v.word || v.term || v.label || '').trim(),
            meaning: rawMeaning || rawUsage,
            purpose: String(v.purpose || v.nuance || v.context || v.use_case || '').trim() || undefined,
            example: (rawExample || (rawMeaning && rawUsage ? rawUsage : '')).trim() || undefined,
          };
        });
      return {
        id: String(group.id || `daily_vocab_cluster_${packDate}_${examCategory}_${idx + 1}`),
        baseWord: String(
          group.base_word ||
            group.baseWord ||
            group.word ||
            group.group ||
            group.concept ||
            group.title ||
            group.label ||
            ''
        ).trim(),
        coreMeaning: String(
          group.core_meaning ||
            group.coreMeaning ||
            group.core_sense ||
            group.sense ||
            group.nuance ||
            group.meaning ||
            group.description ||
            ''
        ).trim(),
        variants,
      };
    });

  return { idioms, oneWordSubstitutions, wordClusters };
}

function splitSubtopicsString(raw) {
  const input = String(raw || '').trim();
  if (!input) return [];
  const items = [];
  let current = '';
  let depth = 0;
  for (const ch of input) {
    if (ch === '(' || ch === '[') depth += 1;
    else if ((ch === ')' || ch === ']') && depth > 0) depth -= 1;
    if (ch === ',' && depth === 0) {
      const trimmed = current.trim();
      if (trimmed) items.push(trimmed);
      current = '';
    } else {
      current += ch;
    }
  }
  const tail = current.trim();
  if (tail) items.push(tail);
  return items;
}

function slugifyToken(raw) {
  return String(raw || 'general')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'general';
}

function mapWarmupQuestion(q, { id, topicId, examCategory, subjectName, idx = 0 }) {
  const rawTrick = q.quickTrick || q.quick_trick || q.trick || q.trap;
  return {
    id,
    topicId,
    examCategory: normalizeExamCategory(q.examCategory || examCategory),
    subjectName: q.subject ? String(q.subject).trim() : subjectName,
    topicName: q.topic ? String(q.topic).trim() : subjectName,
    difficulty: [1, 2, 3].includes(Number(q.difficulty)) ? Number(q.difficulty) : idx === 0 ? 1 : 2,
    prompt: String(q.prompt || q.q || q.question || '').trim(),
    answer: String(q.answer).trim(),
    explanation: String(q.explanation || 'Review the core shortcut from today’s brief.').trim(),
    quickTrick: rawTrick ? String(rawTrick).trim() : undefined,
    history: [],
    isDaily: true,
  };
}

/**
 * Parses a daily Nudge / UnMocked Pro email body.
 * Supports:
 * 1) JSON payload (fenced ```json ... ``` or raw JSON object with `cold_start_by_subject`, `current_affairs`, `main_topic`, `warmup_questions`, or `exam_name`)
 * 2) Clean structured Key-Value plain-text fallback (`Date:`, `Exam:`, `Topic:`, `Q1:`, `Answer:`, etc.)
 */
function parseDailyMailContent({ text = '', html = '', subject = '', fallbackDate = '' }) {
  const normalized = cleanMailText(text || stripHtmlTags(html));

  // Strategy 1: JSON block extraction (try text first, then stripped HTML fallback if needed)
  let parsed = null;
  const rawSources = [text, stripHtmlTags(html)].filter((s) => String(s || '').trim());
  for (const src of rawSources) {
    try {
      const result = parseJsonFromMailBody(src);
      if (result) {
        parsed = result;
        break;
      }
    } catch (err) {
      if (src === rawSources[rawSources.length - 1]) {
        console.error('[Nudge MailParser] JSON parse failed:', err.message);
      }
    }
  }

  if (parsed) {
    try {

      const examName = parsed.exam_name || parsed.examName || parsed.exam || 'General Practice';
      const examCategory = normalizeExamCategory(parsed.exam_category || parsed.examCategory || examName);
      const packDate = parsed.date || parsed.packDate || fallbackDate || getTodayDateString();

      const rawCaArray = Array.isArray(parsed.current_affairs)
        ? parsed.current_affairs
        : Array.isArray(parsed.currentAffairs)
        ? parsed.currentAffairs
        : [];

      const currentAffairs = rawCaArray
        .filter((ca) => ca && (ca.headline || ca.paragraph))
        .map((ca, idx) => ({
          id: ca.id || `daily_ca_${packDate}_${examCategory}_${idx + 1}`,
          type: String(ca.type || ca.category || 'Current Affairs').trim(),
          headline: String(ca.headline || ca.title || `Brief #${idx + 1}`).trim(),
          paragraph: String(ca.paragraph || ca.summary || '').trim(),
          examHook: String(ca.exam_hook || ca.examHook || '').trim(),
        }));

      const vocab = normalizeDailyVocab(parsed, packDate, examCategory);

      const mainTopic =
        parsed.main_topic ||
        parsed.mainTopic ||
        parsed.topic ||
        (currentAffairs[0]?.headline ? currentAffairs[0].headline : '') ||
        subject ||
        'Daily Study Brief';

      const warmupQuestions = [];
      const coldStartBySubject =
        parsed.cold_start_by_subject && typeof parsed.cold_start_by_subject === 'object' && !Array.isArray(parsed.cold_start_by_subject)
          ? parsed.cold_start_by_subject
          : parsed.coldStartBySubject && typeof parsed.coldStartBySubject === 'object' && !Array.isArray(parsed.coldStartBySubject)
          ? parsed.coldStartBySubject
          : null;
      const coldStartSubjects = [];

      if (coldStartBySubject) {
        for (const [subjectKey, list] of Object.entries(coldStartBySubject)) {
          if (!Array.isArray(list)) continue;
          const cleanSubject = String(subjectKey).trim();
          const subjSlug = slugifyToken(cleanSubject);
          const validQs = list.filter((q) => q && (q.prompt || q.q || q.question) && q.answer !== undefined && q.answer !== null && String(q.answer).trim() !== '');
          if (validQs.length > 0) {
            coldStartSubjects.push(cleanSubject);
          }
          validQs.forEach((q, idx) => {
            warmupQuestions.push(
              mapWarmupQuestion(q, {
                id: q.id || `daily_${packDate}_${examCategory}_${subjSlug}_${idx + 1}`,
                topicId: q.topicId || `daily_${examCategory}_${packDate}_${subjSlug}`,
                examCategory,
                subjectName: cleanSubject,
                idx,
              })
            );
          });
        }
      }

      const rawQuestions = Array.isArray(parsed.warmup_questions)
        ? parsed.warmup_questions
        : Array.isArray(parsed.warmupQuestions)
        ? parsed.warmupQuestions
        : Array.isArray(parsed.questions)
        ? parsed.questions
        : [];

      rawQuestions
        .filter((q) => q && (q.prompt || q.q || q.question) && q.answer !== undefined && q.answer !== null && String(q.answer).trim() !== '')
        .forEach((q, idx) => {
          const itemSubj = String(q.subject || parsed.subject_name || parsed.subject || 'Daily Warm-Up').trim();
          warmupQuestions.push(
            mapWarmupQuestion(q, {
              id: q.id || `daily_${packDate}_${examCategory}_${idx + 1}`,
              topicId: q.topicId || `daily_${examCategory}_${packDate}`,
              examCategory,
              subjectName: itemSubj,
              idx,
            })
          );
        });

      const subjectName =
        parsed.subject_name ||
        parsed.subject ||
        (coldStartSubjects.length > 0
          ? coldStartSubjects.join(' · ')
          : currentAffairs.length > 0
          ? `Current Affairs (${currentAffairs.length} briefs)`
          : parsed.exam_weightage
          ? `${examName} (${parsed.exam_weightage})`
          : 'Daily Focus');
      const estimatedMinutes = Number(
        parsed.estimated_minutes ||
          parsed.estimatedMinutes ||
          (parsed.daily_pk_hours ? Number(parsed.daily_pk_hours) * 60 : 30)
      );

      const focusPatterns = [];
      if (Array.isArray(parsed.focus_patterns)) {
        parsed.focus_patterns.forEach((p, idx) => {
          if (p && p.title) {
            focusPatterns.push({
              id: p.id || `daily_pt_${packDate}_${idx + 1}`,
              title: String(p.title),
              pattern: String(p.pattern || ''),
              drillTip: String(p.drillTip || p.tip || ''),
              category: p.category === 'confusing' ? 'confusing' : 'must_see',
              isStriked: false,
              status: 'to_practice',
            });
          }
        });
      }
      if (parsed.must_see_pattern && parsed.must_see_pattern.title) {
        focusPatterns.push({
          id: `daily_must_${packDate}_${examCategory}`,
          title: String(parsed.must_see_pattern.title),
          pattern: String(parsed.must_see_pattern.pattern || ''),
          drillTip: String(parsed.must_see_pattern.drillTip || parsed.must_see_pattern.tip || ''),
          category: 'must_see',
          isStriked: false,
          status: 'to_practice',
        });
      }
      if (parsed.confusing_trap && parsed.confusing_trap.title) {
        focusPatterns.push({
          id: `daily_trap_${packDate}_${examCategory}`,
          title: String(parsed.confusing_trap.title),
          pattern: String(parsed.confusing_trap.pattern || ''),
          drillTip: String(parsed.confusing_trap.trapWarning || parsed.confusing_trap.drillTip || ''),
          category: 'confusing',
          isStriked: false,
          status: 'to_practice',
        });
      }

      // If current_affairs items exist and no explicit focus_patterns were supplied, surface them cleanly
      if (focusPatterns.length === 0 && currentAffairs.length > 0) {
        currentAffairs.forEach((ca, idx) => {
          focusPatterns.push({
            id: ca.id,
            title: ca.headline,
            pattern: `[${ca.type}] ${ca.paragraph}`,
            drillTip: ca.examHook || 'Link with static GK, Articles, or policy benchmarks.',
            category: idx < 5 ? 'must_see' : 'standard',
            isStriked: false,
            status: 'to_practice',
          });
        });
      }

      // Support real UnMocked Pro daily_updates payload (`subtopics`, `exam_weightage`, `complexity`, `dedicated_sources`)
      if (focusPatterns.length === 0 && parsed.subtopics) {
        const subtopicList = Array.isArray(parsed.subtopics)
          ? parsed.subtopics.map((s) => String(s).trim()).filter(Boolean)
          : splitSubtopicsString(parsed.subtopics);
        const weightage = parsed.exam_weightage ? `Weightage: ${parsed.exam_weightage}` : '';
        const complexity = parsed.complexity ? `Complexity: ${parsed.complexity}` : '';
        const metaSummary = [weightage, complexity].filter(Boolean).join(' • ') || 'High-priority daily topic';
        const firstSource =
          Array.isArray(parsed.dedicated_sources) && parsed.dedicated_sources[0]?.source_name
            ? `Ref: ${parsed.dedicated_sources[0].source_name}`
            : 'Review core definitions and solve topic mock questions in UnMocked Pro.';

        subtopicList.forEach((sub, idx) => {
          focusPatterns.push({
            id: `daily_sub_${packDate}_${examCategory}_${idx + 1}`,
            title: sub,
            pattern: `${mainTopic} — ${metaSummary}`,
            drillTip: firstSource,
            category: idx === 0 || String(parsed.complexity).toLowerCase() === 'high' ? 'must_see' : 'standard',
            isStriked: false,
            status: 'to_practice',
          });
        });
      }

      const vocabTotalCount =
        vocab.idioms.length + vocab.oneWordSubstitutions.length + vocab.wordClusters.length;

      let agendaTasks;
      if (Array.isArray(parsed.agenda_tasks)) {
        agendaTasks = parsed.agenda_tasks.map((t) =>
          typeof t === 'string'
            ? { title: t, estimatedMinutes }
            : {
                title: String(t.title || mainTopic),
                estimatedMinutes: Number(t.estimatedMinutes || t.minutes || 25),
              }
        );
      } else if (coldStartSubjects.length > 0 || currentAffairs.length > 0 || vocabTotalCount > 0) {
        agendaTasks = [];
        if (warmupQuestions.length > 0) {
          agendaTasks.push({
            title: `Cold Start: ${warmupQuestions.length} Daily Traps (${coldStartSubjects.length || 1} subjects)`,
            estimatedMinutes: Math.max(15, warmupQuestions.length),
          });
        }
        if (currentAffairs.length > 0) {
          agendaTasks.push({
            title: `Current Affairs Digest (${currentAffairs.length} briefs)`,
            estimatedMinutes: Math.max(20, currentAffairs.length * 3),
          });
        }
        if (vocabTotalCount > 0) {
          agendaTasks.push({
            title: `Daily Vocab (${vocab.idioms.length} idioms, ${vocab.oneWordSubstitutions.length} OWS, ${vocab.wordClusters.length} clusters)`,
            estimatedMinutes: 20,
          });
        }
      } else {
        agendaTasks = [{ title: `${examName}: ${mainTopic}`, estimatedMinutes }];
      }

      return {
        packDate,
        examCategory,
        examName,
        mainTopic,
        subjectName,
        estimatedMinutes,
        warmupQuestions,
        focusPatterns,
        agendaTasks,
        currentAffairs,
        vocab,
        unmockedBlueprintId: parsed.unmocked_blueprint_id || null,
        rawPayload: { ...parsed, vocab },
      };
    } catch (err) {
      console.error('[Nudge MailParser] JSON parse failed:', err.message);
    }
  }

  // Strategy 2: Structured Plain-Text Key-Value Fallback
  const topicMatch = normalized.match(/^(?:Topic|Main Topic)\s*:\s*(.+)$/im);
  const examMatch = normalized.match(/^(?:Exam|Exam Name)\s*:\s*(.+)$/im);
  const dateMatch = normalized.match(/^Date\s*:\s*(\d{4}-\d{2}-\d{2})/im);

  if (topicMatch || /Q\d*\s*:/im.test(normalized)) {
    const examName = examMatch ? examMatch[1].trim() : 'General Practice';
    const examCategory = normalizeExamCategory(examName);
    const packDate = dateMatch ? dateMatch[1].trim() : getTodayDateString();
    const mainTopic = topicMatch ? topicMatch[1].trim() : subject || 'Daily Warm-Up';

    const blocks = normalized.split(/(?=^Q\d*\s*:)/gim);
    const warmupQuestions = [];
    blocks.forEach((block, idx) => {
      const qm = block.match(/^Q\d*\s*:\s*(.+)$/im);
      const am = block.match(/^Answer\s*:\s*(.+)$/im);
      const em = block.match(/^Explanation\s*:\s*(.+)$/im);
      const tm = block.match(/^Trick\s*:\s*(.+)$/im);
      if (qm && am) {
        warmupQuestions.push({
          id: `daily_txt_${packDate}_${examCategory}_${idx + 1}`,
          topicId: `daily_${examCategory}_${packDate}`,
          examCategory,
          difficulty: idx === 0 ? 1 : 2,
          prompt: qm[1].trim(),
          answer: am[1].trim(),
          explanation: em ? em[1].trim() : 'Solve cleanly using the daily method.',
          quickTrick: tm ? tm[1].trim() : undefined,
          history: [],
          isDaily: true,
        });
      }
    });

    if (warmupQuestions.length > 0 || topicMatch) {
      return {
        packDate,
        examCategory,
        examName,
        mainTopic,
        subjectName: 'Daily Digest',
        estimatedMinutes: 30,
        warmupQuestions,
        focusPatterns: [],
        agendaTasks: [{ title: `${examName}: ${mainTopic}`, estimatedMinutes: 30 }],
        currentAffairs: [],
        vocab: { idioms: [], oneWordSubstitutions: [], wordClusters: [] },
        unmockedBlueprintId: null,
        rawPayload: {
          date: packDate,
          exam_name: examName,
          main_topic: mainTopic,
          warmup_questions: warmupQuestions,
        },
      };
    }
  }

  return null;
}

function normalizeDbAccess(dbOrAccess) {
  if (typeof dbOrAccess === 'function') {
    return { dbRun: dbOrAccess, dbAll: null };
  }
  return {
    dbRun: dbOrAccess?.dbRun,
    dbAll: typeof dbOrAccess?.dbAll === 'function' ? dbOrAccess.dbAll : null,
  };
}

async function resolveDailyUpdatesMode(dbAll) {
  if (!dbAll) return 'unknown';
  try {
    const cols = await dbAll("PRAGMA table_info('daily_updates')");
    if (!cols || cols.length === 0) return 'composite_date_exam';
    const hasExamName = cols.some((c) => c.name === 'exam_name');
    if (!hasExamName) return 'legacy_date_only';

    const indexes = await dbAll("PRAGMA index_list('daily_updates')");
    let hasDateOnlyUnique = false;
    let hasDateExamUnique = false;
    for (const idx of indexes || []) {
      if (!idx.unique) continue;
      const idxCols = await dbAll(`PRAGMA index_info("${String(idx.name).replace(/"/g, '""')}")`);
      const names = (idxCols || []).map((ic) => ic.name);
      if (names.length === 1 && names[0] === 'date') hasDateOnlyUnique = true;
      if (names.length === 2 && names.includes('date') && names.includes('exam_name')) {
        hasDateExamUnique = true;
      }
    }
    if (hasDateExamUnique && !hasDateOnlyUnique) return 'composite_date_exam';
    return 'exam_col_date_unique';
  } catch {
    return 'unknown';
  }
}

function parseDailyUpdateRow(row) {
  if (!row || !row.content) return null;
  return parseDailyMailContent({
    text: String(row.content),
    subject: row.exam_name ? String(row.exam_name) : '',
    fallbackDate: row.date ? String(row.date) : '',
  });
}

async function saveDailyPackToDb(dbAccess, pack, meta = {}) {
  const { dbRun, dbAll } = normalizeDbAccess(dbAccess);
  const serializedVocab = JSON.stringify(
    pack.vocab || { idioms: [], oneWordSubstitutions: [], wordClusters: [] }
  );
  const commonParams = [
    pack.packDate,
    pack.examCategory,
    pack.examName,
    pack.mainTopic,
    pack.subjectName,
    pack.estimatedMinutes,
    JSON.stringify(pack.warmupQuestions || []),
    JSON.stringify(pack.focusPatterns || []),
    JSON.stringify(pack.agendaTasks || []),
    JSON.stringify(pack.currentAffairs || []),
    serializedVocab,
    pack.unmockedBlueprintId,
    meta.subject || null,
    meta.sender || null,
  ];

  try {
    await dbRun(
      `
      INSERT INTO nudge_daily_packs (
        pack_date, exam_category, exam_name, main_topic, subject_name,
        estimated_minutes, warmup_questions_json, focus_patterns_json,
        agenda_tasks_json, current_affairs_json, vocab_json, unmocked_blueprint_id,
        raw_email_subject, source_sender
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(pack_date, exam_category, exam_name) DO UPDATE SET
        main_topic = excluded.main_topic,
        subject_name = excluded.subject_name,
        estimated_minutes = excluded.estimated_minutes,
        warmup_questions_json = excluded.warmup_questions_json,
        focus_patterns_json = excluded.focus_patterns_json,
        agenda_tasks_json = excluded.agenda_tasks_json,
        current_affairs_json = excluded.current_affairs_json,
        vocab_json = excluded.vocab_json,
        unmocked_blueprint_id = excluded.unmocked_blueprint_id,
        raw_email_subject = excluded.raw_email_subject,
        source_sender = excluded.source_sender,
        created_at = CURRENT_TIMESTAMP
    `,
      commonParams
    );
  } catch (err) {
    const msg = String(err?.message || '');
    if (msg.includes('ON CONFLICT clause does not match')) {
      await dbRun(
        `
        INSERT INTO nudge_daily_packs (
          pack_date, exam_category, exam_name, main_topic, subject_name,
          estimated_minutes, warmup_questions_json, focus_patterns_json,
          agenda_tasks_json, current_affairs_json, vocab_json, unmocked_blueprint_id,
          raw_email_subject, source_sender
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(pack_date, exam_category) DO UPDATE SET
          exam_name = excluded.exam_name,
          main_topic = excluded.main_topic,
          subject_name = excluded.subject_name,
          estimated_minutes = excluded.estimated_minutes,
          warmup_questions_json = excluded.warmup_questions_json,
          focus_patterns_json = excluded.focus_patterns_json,
          agenda_tasks_json = excluded.agenda_tasks_json,
          current_affairs_json = excluded.current_affairs_json,
          vocab_json = excluded.vocab_json,
          unmocked_blueprint_id = excluded.unmocked_blueprint_id,
          raw_email_subject = excluded.raw_email_subject,
          source_sender = excluded.source_sender,
          created_at = CURRENT_TIMESTAMP
      `,
        commonParams
      );
    } else if (msg.includes('no column named vocab_json') || msg.includes('has no column named vocab_json')) {
      const noVocabParams = [
        pack.packDate,
        pack.examCategory,
        pack.examName,
        pack.mainTopic,
        pack.subjectName,
        pack.estimatedMinutes,
        JSON.stringify(pack.warmupQuestions || []),
        JSON.stringify(pack.focusPatterns || []),
        JSON.stringify(pack.agendaTasks || []),
        JSON.stringify(pack.currentAffairs || []),
        pack.unmockedBlueprintId,
        meta.subject || null,
        meta.sender || null,
      ];
      await dbRun(
        `
        INSERT INTO nudge_daily_packs (
          pack_date, exam_category, exam_name, main_topic, subject_name,
          estimated_minutes, warmup_questions_json, focus_patterns_json,
          agenda_tasks_json, current_affairs_json, unmocked_blueprint_id,
          raw_email_subject, source_sender
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(pack_date, exam_category, exam_name) DO UPDATE SET
          main_topic = excluded.main_topic,
          subject_name = excluded.subject_name,
          estimated_minutes = excluded.estimated_minutes,
          warmup_questions_json = excluded.warmup_questions_json,
          focus_patterns_json = excluded.focus_patterns_json,
          agenda_tasks_json = excluded.agenda_tasks_json,
          current_affairs_json = excluded.current_affairs_json,
          unmocked_blueprint_id = excluded.unmocked_blueprint_id,
          raw_email_subject = excluded.raw_email_subject,
          source_sender = excluded.source_sender,
          created_at = CURRENT_TIMESTAMP
      `,
        noVocabParams
      );
    } else if (msg.includes('no column named current_affairs_json') || msg.includes('has no column named current_affairs_json')) {
      await dbRun(
        `
        INSERT INTO nudge_daily_packs (
          pack_date, exam_category, exam_name, main_topic, subject_name,
          estimated_minutes, warmup_questions_json, focus_patterns_json,
          agenda_tasks_json, unmocked_blueprint_id, raw_email_subject, source_sender
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(pack_date, exam_category) DO UPDATE SET
          exam_name = excluded.exam_name,
          main_topic = excluded.main_topic,
          subject_name = excluded.subject_name,
          estimated_minutes = excluded.estimated_minutes,
          warmup_questions_json = excluded.warmup_questions_json,
          focus_patterns_json = excluded.focus_patterns_json,
          agenda_tasks_json = excluded.agenda_tasks_json,
          unmocked_blueprint_id = excluded.unmocked_blueprint_id,
          raw_email_subject = excluded.raw_email_subject,
          source_sender = excluded.source_sender,
          created_at = CURRENT_TIMESTAMP
      `,
        [
          pack.packDate,
          pack.examCategory,
          pack.examName,
          pack.mainTopic,
          pack.subjectName,
          pack.estimatedMinutes,
          JSON.stringify(pack.warmupQuestions || []),
          JSON.stringify(pack.focusPatterns || []),
          JSON.stringify(pack.agendaTasks || []),
          pack.unmockedBlueprintId,
          meta.subject || null,
          meta.sender || null,
        ]
      );
    } else {
      throw err;
    }
  }

  // Also keep UnMocked Pro's daily_updates table in sync seamlessly across both legacy (date UNIQUE) and newer (date, exam_name) schemas
  const contentJson = JSON.stringify(pack.rawPayload);
  const mode = await resolveDailyUpdatesMode(dbAll);

  if (mode === 'legacy_date_only') {
    await dbRun(
      `
      INSERT INTO daily_updates (date, content)
      VALUES (?, ?)
      ON CONFLICT(date) DO UPDATE SET
        content = excluded.content,
        created_at = CURRENT_TIMESTAMP
    `,
      [pack.packDate, contentJson]
    );
    return;
  }

  if (mode === 'exam_col_date_unique') {
    await dbRun(
      `
      INSERT INTO daily_updates (date, exam_name, content)
      VALUES (?, ?, ?)
      ON CONFLICT(date) DO UPDATE SET
        exam_name = excluded.exam_name,
        content = excluded.content,
        created_at = CURRENT_TIMESTAMP
    `,
      [pack.packDate, pack.examName, contentJson]
    );
    return;
  }

  try {
    await dbRun(
      `
      INSERT INTO daily_updates (date, exam_name, content)
      VALUES (?, ?, ?)
      ON CONFLICT(date, exam_name) DO UPDATE SET
        content = excluded.content,
        created_at = CURRENT_TIMESTAMP
    `,
      [pack.packDate, pack.examName, contentJson]
    );
  } catch (err) {
    const msg = String(err?.message || '');
    if (msg.includes('no column named exam_name') || msg.includes('has no column named exam_name')) {
      await dbRun(
        `
        INSERT INTO daily_updates (date, content)
        VALUES (?, ?)
        ON CONFLICT(date) DO UPDATE SET
          content = excluded.content,
          created_at = CURRENT_TIMESTAMP
      `,
        [pack.packDate, contentJson]
      );
    } else if (msg.includes('ON CONFLICT clause does not match')) {
      await dbRun(
        `
        INSERT INTO daily_updates (date, exam_name, content)
        VALUES (?, ?, ?)
        ON CONFLICT(date) DO UPDATE SET
          exam_name = excluded.exam_name,
          content = excluded.content,
          created_at = CURRENT_TIMESTAMP
      `,
        [pack.packDate, pack.examName, contentJson]
      );
    } else {
      throw err;
    }
  }
}

async function syncDailyEmailsOnce(dbAccess, options = {}) {
  const user = process.env.IMAP_USER || '';
  const pass = process.env.IMAP_PASS || '';
  const host = process.env.IMAP_HOST || 'imap.gmail.com';
  const port = Number(process.env.IMAP_PORT || '993');
  const allowedSender = process.env.IMAP_ALLOWED_SENDER || '';
  const lookbackDays = Number(options.lookbackDays || process.env.IMAP_LOOKBACK_DAYS || '2');

  if (!user || !pass || user.includes('your-email')) {
    return { ok: false, skipped: true, reason: 'IMAP_USER / IMAP_PASS not configured', imported: 0 };
  }

  const client = new ImapFlow({
    host,
    port,
    secure: port === 993,
    auth: { user, pass },
    logger: false,
  });
  client.on('error', (err) => {
    console.error('[Nudge MailSync] IMAP client error:', err?.message || err);
  });

  let imported = 0;
  try {
    await client.connect();
    const lock = await client.getMailboxLock('INBOX');
    try {
      const since = new Date();
      since.setDate(since.getDate() - lookbackDays);

      const query = allowedSender ? { since, from: allowedSender } : { since };
      for await (const message of client.fetch(query, { source: true, uid: true })) {
        const parsed = await simpleParser(message.source);
        const pack = parseDailyMailContent({
          text: parsed.text || '',
          html: parsed.html || '',
          subject: parsed.subject || '',
        });

        if (pack) {
          await saveDailyPackToDb(dbAccess, pack, {
            subject: parsed.subject || '',
            sender: parsed.from?.text || allowedSender || '',
          });
          imported += 1;
          await client.messageFlagsAdd({ uid: message.uid }, ['\\Seen']);
        }
      }
    } finally {
      lock.release();
    }

    return { ok: true, skipped: false, imported };
  } finally {
    await client.logout().catch(() => {});
  }
}

module.exports = {
  normalizeExamCategory,
  getTodayDateString,
  tryParseJsonCandidate,
  normalizeDailyVocab,
  parseDailyMailContent,
  parseDailyUpdateRow,
  resolveDailyUpdatesMode,
  saveDailyPackToDb,
  syncDailyEmailsOnce,
};
