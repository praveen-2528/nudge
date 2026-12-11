import {
  Question,
  Topic,
  ExamCategory,
  EnergyLevel,
  RecallRating,
  FocusTopic,
  DailyStudyLog,
  StudySessionRecord,
  ProblemTypeItem,
  DailyAgendaItem,
  CurrentAffairItem,
  DailyVocabPack,
  StudyNoteItem,
  StudyNoteKind,
} from '../types';
import { INITIAL_TOPICS, INITIAL_QUESTIONS } from '../data/starterPacks';
import { DEFAULT_FOCUS_TOPICS } from '../data/focusData';

const STORAGE_KEYS = {
  topics: 'we_topics',
  questions: 'we_questions',
  stats: 'we_stats',
  sessions: 'we_sessions',
  focusTopics: 'we_focus_topics',
  dailyLogs: 'we_daily_logs',
  dailyAgenda: 'we_daily_agenda_',
  caRead: 'nudge_ca_read_v1',
  vocabRead: 'nudge_vocab_read_v1',
};

// --- Storage helpers ---

function load<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function save<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full — degrade silently
  }
}

// --- Basic Entities ---

export function getTopics(): Topic[] {
  const stored = load<Topic[]>(STORAGE_KEYS.topics, []);
  if (stored.length === 0) {
    save(STORAGE_KEYS.topics, INITIAL_TOPICS);
    return INITIAL_TOPICS;
  }

  const storedMap = new Map(stored.map(t => [t.id, t]));
  const mergedDefaults = INITIAL_TOPICS.map(def => {
    const old = storedMap.get(def.id);
    if (!old) return def;
    return {
      ...def,
      masteryScore: old.masteryScore ?? def.masteryScore,
      totalAttempts: old.totalAttempts ?? def.totalAttempts,
      lastReviewedAt: old.lastReviewedAt ?? def.lastReviewedAt,
    };
  });
  const defIds = new Set(INITIAL_TOPICS.map(t => t.id));
  const customTopics = stored.filter(t => !defIds.has(t.id));
  const merged = [...mergedDefaults, ...customTopics];
  save(STORAGE_KEYS.topics, merged);
  return merged;
}

export function getQuestions(): Question[] {
  const stored = load<Question[]>(STORAGE_KEYS.questions, []);
  if (stored.length === 0) {
    save(STORAGE_KEYS.questions, INITIAL_QUESTIONS);
    return INITIAL_QUESTIONS;
  }

  const storedMap = new Map(stored.map(q => [q.id, q]));
  const mergedDefaults = INITIAL_QUESTIONS.map(def => {
    const old = storedMap.get(def.id);
    return old ? { ...def, history: old.history || [] } : def;
  });

  // Preserve custom user questions and daily IMAP brief questions without old legacy placeholder qs
  const defIds = new Set(INITIAL_QUESTIONS.map(q => q.id));
  const preservedExtras = stored.filter(
    q => !defIds.has(q.id) && (q.createdCustom || (q as Question & { isDaily?: boolean }).isDaily || q.id.startsWith('daily_'))
  );
  const merged = [...mergedDefaults, ...preservedExtras];
  save(STORAGE_KEYS.questions, merged);
  return merged;
}

export function getStats() {
  return load(STORAGE_KEYS.stats, {
    streakDays: 0,
    lastSessionDate: null as string | null,
    totalSessionsCompleted: 0,
    totalQuestionsSolved: 0,
  });
}

export function saveStats(stats: ReturnType<typeof getStats>) {
  save(STORAGE_KEYS.stats, stats);
}

export function saveQuestions(questions: Question[]) {
  save(STORAGE_KEYS.questions, questions);
}

export function saveTopics(topics: Topic[]) {
  save(STORAGE_KEYS.topics, topics);
}

// --- Daily Study Time Tracker ---

export function getTodayKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDailyStudyLog(): DailyStudyLog {
  const today = getTodayKey();
  const allLogs = load<Record<string, DailyStudyLog>>(STORAGE_KEYS.dailyLogs, {});

  if (!allLogs[today]) {
    const newLog: DailyStudyLog = {
      date: today,
      totalSeconds: 0,
      dailyGoalSeconds: 14400, // 4 hours default goal
      sessions: [],
    };
    allLogs[today] = newLog;
    save(STORAGE_KEYS.dailyLogs, allLogs);
    return newLog;
  }

  return allLogs[today];
}

export function recordStudySession(
  durationSeconds: number,
  topicName: string,
  mode: 'stopwatch' | 'countdown',
  targetDate?: string
): DailyStudyLog {
  const dateKey = targetDate || getTodayKey();
  const allLogs = load<Record<string, DailyStudyLog>>(STORAGE_KEYS.dailyLogs, {});
  const current = allLogs[dateKey] || {
    date: dateKey,
    totalSeconds: 0,
    dailyGoalSeconds: 14400,
    sessions: [],
  };

  const newSession: StudySessionRecord = {
    id: 'sess_' + Date.now(),
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    durationSeconds,
    topicName: topicName || 'General Practice',
    mode,
  };

  current.totalSeconds += durationSeconds;
  current.sessions.unshift(newSession);
  allLogs[dateKey] = current;
  save(STORAGE_KEYS.dailyLogs, allLogs);
  syncStudySessionToServer(newSession, dateKey);

  return allLogs[getTodayKey()] || current;
}

export function updateDailyGoal(newGoalHours: number): DailyStudyLog {
  const today = getTodayKey();
  const allLogs = load<Record<string, DailyStudyLog>>(STORAGE_KEYS.dailyLogs, {});
  const current = getDailyStudyLog();
  current.dailyGoalSeconds = Math.max(1800, Math.round(newGoalHours * 3600));
  allLogs[today] = current;
  save(STORAGE_KEYS.dailyLogs, allLogs);
  syncDailyGoalToServer(current.dailyGoalSeconds);
  return current;
}

// --- Topic & Problem Types Focus List ---

export function getFocusTopics(): FocusTopic[] {
  const stored = load<FocusTopic[]>(STORAGE_KEYS.focusTopics, []);
  if (stored.length === 0) {
    save(STORAGE_KEYS.focusTopics, DEFAULT_FOCUS_TOPICS);
    return DEFAULT_FOCUS_TOPICS;
  }

  // Merge fresh DEFAULT_FOCUS_TOPICS strictly from current curriculum while carrying over user checkbox progress
  const storedMap = new Map(stored.map(t => [t.id, t]));
  const allStoredProbMap = new Map<string, ProblemTypeItem>();
  for (const t of stored) {
    for (const p of t.problemTypes || []) {
      if (!allStoredProbMap.has(p.id)) allStoredProbMap.set(p.id, p);
    }
  }

  const mergedDefaults: FocusTopic[] = DEFAULT_FOCUS_TOPICS.map(def => {
    const prev = storedMap.get(def.id);
    const prevProbMap = new Map((prev?.problemTypes || []).map(p => [p.id, p]));
    const mergedProblems = def.problemTypes.map(dp => {
      const oldP = prevProbMap.get(dp.id) || allStoredProbMap.get(dp.id);
      if (!oldP) return dp;
      return {
        ...dp,
        isStriked: oldP.isStriked,
        status: oldP.status,
      };
    });

    return {
      ...def,
      problemTypes: mergedProblems,
      isCompleted: mergedProblems.every(p => p.isStriked || p.status === 'mastered'),
    };
  });

  // Retain only explicitly user-created custom topics (discard superseded starter/old syllabus entries)
  const customOnly = stored.filter(
    t => t.id.startsWith('focus_custom_') || t.id.startsWith('daily_focus_')
  );
  const merged = [...customOnly, ...mergedDefaults];
  save(STORAGE_KEYS.focusTopics, merged);
  return merged;
}

export function saveFocusTopics(topics: FocusTopic[]): void {
  save(STORAGE_KEYS.focusTopics, topics);
}

export function syncWeakTopicToFocus(weak: {
  topicId: string;
  topicName: string;
  subjectName: string;
  reason: string;
}): FocusTopic[] {
  const list = getFocusTopics();
  const existingIdx = list.findIndex(t => t.topicId === weak.topicId);

  if (existingIdx !== -1) {
    // Elevate priority and put at top
    const item = { ...list[existingIdx] };
    item.priority = 'critical';
    item.sourceReason = weak.reason;
    const remaining = list.filter((_, idx) => idx !== existingIdx);
    const updated = [item, ...remaining];
    saveFocusTopics(updated);
    return updated;
  }

  // Not in default list -> create custom focus card (prefixed with focus_custom_ so getFocusTopics preserves it)
  const uniqueSuffix = `${weak.topicId}_${Date.now()}`;
  const newFocus: FocusTopic = {
    id: `focus_custom_${uniqueSuffix}`,
    topicId: weak.topicId,
    topicName: weak.topicName,
    subjectName: weak.subjectName,
    examCategory: 'all',
    priority: 'critical',
    sourceReason: weak.reason,
    estimatedMinutes: 30,
    isCompleted: false,
    problemTypes: [
      {
        id: `pt_auto_${uniqueSuffix}_1`,
        title: 'Core Concept & Definition Drill',
        pattern: `Review fundamental properties, definitions, and boundaries for ${weak.topicName}.`,
        drillTip: 'Write down key formulas and caveats from memory before attempting questions.',
        status: 'to_practice',
      },
      {
        id: `pt_auto_${uniqueSuffix}_2`,
        title: 'Previous Year Question (PYQ) Practice',
        pattern: 'Solve 5-8 standard exam questions on this specific pattern.',
        drillTip: 'Analyze why you hesitated in the warm-up and eliminate that hesitation.',
        status: 'to_practice',
      },
    ],
  };

  const updated = [newFocus, ...list];
  saveFocusTopics(updated);
  syncCustomTopicToServer(newFocus);
  return updated;
}

export function toggleProblemTypeStatus(
  topicId: string,
  problemTypeId: string
): FocusTopic[] {
  const list = getFocusTopics();
  let syncedStatus: ProblemTypeItem['status'] | null = null;
  let syncedStriked = false;

  const updated = list.map(topic => {
    if (topic.id !== topicId) return topic;

    const newProblems = topic.problemTypes.map(p => {
      if (p.id !== problemTypeId) return p;
      const nextStatus: ProblemTypeItem['status'] =
        p.status === 'to_practice'
          ? 'in_progress'
          : p.status === 'in_progress'
          ? 'mastered'
          : 'to_practice';
      syncedStatus = nextStatus;
      syncedStriked = nextStatus === 'mastered';
      return { ...p, status: nextStatus, isStriked: syncedStriked };
    });

    const allMastered = newProblems.every(p => p.status === 'mastered');
    return {
      ...topic,
      problemTypes: newProblems,
      isCompleted: allMastered,
    };
  });

  saveFocusTopics(updated);
  if (syncedStatus) {
    syncProblemProgressToServer(topicId, problemTypeId, syncedStatus, syncedStriked);
  }
  return updated;
}

export function toggleProblemStrike(
  topicId: string,
  problemTypeId: string
): FocusTopic[] {
  const list = getFocusTopics();
  let syncedStatus: ProblemTypeItem['status'] | null = null;
  let syncedStriked = false;

  const updated = list.map(topic => {
    if (topic.id !== topicId) return topic;

    const newProblems = topic.problemTypes.map(p => {
      if (p.id !== problemTypeId) return p;
      const nextStriked = !(p.isStriked || p.status === 'mastered');
      const nextStatus: ProblemTypeItem['status'] = nextStriked ? 'mastered' : 'to_practice';
      syncedStatus = nextStatus;
      syncedStriked = nextStriked;
      return {
        ...p,
        isStriked: nextStriked,
        status: nextStatus,
      };
    });

    const allMastered = newProblems.every(p => p.isStriked || p.status === 'mastered');
    return {
      ...topic,
      problemTypes: newProblems,
      isCompleted: allMastered,
    };
  });

  saveFocusTopics(updated);
  if (syncedStatus) {
    syncProblemProgressToServer(topicId, problemTypeId, syncedStatus, syncedStriked);
  }
  return updated;
}

// --- Warm-up selection algorithm ---

// Deterministic daily PRNG hash so every calendar day rotates a fresh 5-question SSC trap set
function dailySeededSort<T>(items: T[], seedInput: string): T[] {
  let seed = 2166136261;
  for (let i = 0; i < seedInput.length; i++) {
    seed ^= seedInput.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    const j = Math.abs(seed) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getMatchingDailyWarmupQuestions(
  dailyPacks: DailyPackSummary[],
  exam: ExamCategory
): Question[] {
  const out: Question[] = [];
  const seenIds = new Set<string>();
  for (const pack of dailyPacks || []) {
    if (exam === 'all' || pack.examCategory === exam || pack.examCategory === 'all') {
      for (const dq of pack.warmupQuestions || []) {
        if (!dq || seenIds.has(dq.id)) continue;
        seenIds.add(dq.id);
        out.push({
          ...dq,
          examCategory: dq.examCategory || pack.examCategory || 'all',
          subjectName: dq.subjectName || pack.subjectName || pack.examName,
          topicName: dq.topicName || pack.mainTopic,
          history: dq.history || [],
        });
      }
    }
  }
  return out;
}

export function getColdStartSubjectCounts(
  dailyPacks: DailyPackSummary[],
  exam: ExamCategory
): { subject: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const q of getMatchingDailyWarmupQuestions(dailyPacks, exam)) {
    const subj = (q.subjectName || '').trim();
    if (!subj) continue;
    counts.set(subj, (counts.get(subj) || 0) + 1);
  }
  return Array.from(counts.entries()).map(([subject, count]) => ({ subject, count }));
}

export function selectWarmupSet(
  exam: ExamCategory,
  stage = 'all',
  coldStartSubject = 'all'
): Question[] {
  const DAILY_COLD_START_COUNT = 5;
  const allQuestions = getQuestions();
  const dailyPacks = getDailyPacks();
  const todaySeed = `${getTodayKey()}::${exam}::${stage}`;

  // Prioritize today's IMAP daily pack questions for the selected exam
  const matchingDailyQuestions = getMatchingDailyWarmupQuestions(dailyPacks, exam);

  if (coldStartSubject === 'all_daily' && matchingDailyQuestions.length > 0) {
    return matchingDailyQuestions.slice(0, 25);
  }

  const normalizedSubj = String(coldStartSubject || 'all').trim().toLowerCase();
  const selected: Question[] = [];
  const usedIds = new Set<string>();
  const usedTopics = new Set<string>();

  if (normalizedSubj !== 'all') {
    // Serve all daily questions (up to 5) matching the chosen subject
    const subjectDaily = matchingDailyQuestions.filter(
      q => (q.subjectName || '').trim().toLowerCase() === normalizedSubj
    );
    for (const dq of subjectDaily.slice(0, DAILY_COLD_START_COUNT)) {
      selected.push(dq);
      usedIds.add(dq.id);
      usedTopics.add(dq.topicId);
    }
    if (selected.length >= DAILY_COLD_START_COUNT) {
      return selected;
    }
  } else if (matchingDailyQuestions.length > 0) {
    // Balanced round-robin across subjects so a 5-Q quick mix samples every subject cleanly
    const bySubject = new Map<string, Question[]>();
    for (const dq of matchingDailyQuestions) {
      const key = (dq.subjectName || 'Daily').trim();
      const bucket = bySubject.get(key) || [];
      bucket.push(dq);
      bySubject.set(key, bucket);
    }
    const queues = Array.from(bySubject.values());
    let round = 0;
    while (selected.length < DAILY_COLD_START_COUNT) {
      let pushedInRound = false;
      for (const qList of queues) {
        if (selected.length >= DAILY_COLD_START_COUNT) break;
        const candidate = qList[round];
        if (candidate && !usedIds.has(candidate.id)) {
          selected.push(candidate);
          usedIds.add(candidate.id);
          usedTopics.add(candidate.topicId);
          pushedInRound = true;
        }
      }
      if (!pushedInRound) break;
      round += 1;
    }
  }

  // Fill any remaining slots from deceptive trap bank (if starter packs are present)
  const examPool = exam === 'all'
    ? allQuestions
    : allQuestions.filter(q => q.examCategory === exam);

  const stageTopicIds = new Set(
    filterTopicsByExamAndStage(getFocusTopics(), exam, stage).map(t => t.topicId)
  );
  const stageFilteredPool =
    stage && stage !== 'all'
      ? examPool.filter(q => stageTopicIds.has(q.topicId))
      : examPool;

  const rotatedPrimary = dailySeededSort(
    stageFilteredPool.length > 0 ? stageFilteredPool : examPool,
    todaySeed
  );
  const rotatedExamFallback = dailySeededSort(examPool, `${todaySeed}::exam`);
  const rotatedGlobalFallback = dailySeededSort(allQuestions, `${todaySeed}::all`);

  for (const candidateList of [rotatedPrimary, rotatedExamFallback, rotatedGlobalFallback]) {
    for (const q of candidateList) {
      if (selected.length >= DAILY_COLD_START_COUNT) break;
      if (!usedIds.has(q.id) && !usedTopics.has(q.topicId)) {
        selected.push(q);
        usedIds.add(q.id);
        usedTopics.add(q.topicId);
      }
    }
    for (const q of candidateList) {
      if (selected.length >= DAILY_COLD_START_COUNT) break;
      if (!usedIds.has(q.id)) {
        selected.push(q);
        usedIds.add(q.id);
      }
    }
  }

  return selected.slice(0, DAILY_COLD_START_COUNT);
}

// --- Diagnosis: find weakest topic ---

function resolveTopicMeta(
  topicId: string,
  topics: Topic[]
): { topicId: string; topicName: string; subjectName: string } | null {
  const exact = topics.find(t => t.id === topicId);
  if (exact) {
    return {
      topicId: exact.id,
      topicName: exact.topicName,
      subjectName: exact.subjectName,
    };
  }
  const focusHit = getFocusTopics().find(ft => ft.topicId === topicId || ft.id === topicId);
  if (focusHit) {
    return {
      topicId: focusHit.topicId,
      topicName: focusHit.topicName,
      subjectName: focusHit.subjectName,
    };
  }
  if (topicId.startsWith('daily_')) {
    const dailyQ = getQuestions().find(q => q.topicId === topicId && (q.topicName || q.subjectName));
    if (dailyQ) {
      return {
        topicId,
        topicName: dailyQ.topicName || dailyQ.subjectName || 'Daily Brief Focus',
        subjectName: dailyQ.subjectName || 'Daily Cold Start',
      };
    }
    const pack = getDailyPacks().find(
      p => topicId === `daily_${p.examCategory}_${p.packDate}` || topicId.startsWith(`daily_${p.examCategory}_${p.packDate}_`)
    );
    if (pack) {
      return {
        topicId,
        topicName: pack.mainTopic || 'Daily Brief Focus',
        subjectName: pack.subjectName || pack.examName || 'Daily Brief',
      };
    }
  }
  return null;
}

export function diagnoseWeakTopic(
  results: { questionId: string; topicId: string; rating: RecallRating }[],
  exam: ExamCategory
): { topicId: string; topicName: string; subjectName: string; reason: string } | null {
  const topics = getTopics();

  // Priority 1: Topics with 'missed' ratings
  const missedTopicIds = results
    .filter(r => r.rating === 'missed')
    .map(r => r.topicId);

  for (const tid of missedTopicIds) {
    const meta = resolveTopicMeta(tid, topics);
    if (meta) {
      return {
        ...meta,
        reason: 'You missed this during warm-up. A focused session today will turn this into high-accuracy points.',
      };
    }
  }

  // Priority 2: Topics with 'unsure' ratings
  const unsureTopicIds = results
    .filter(r => r.rating === 'unsure')
    .map(r => r.topicId);

  for (const tid of unsureTopicIds) {
    const meta = resolveTopicMeta(tid, topics);
    if (meta) {
      return {
        ...meta,
        reason: 'You hesitated here during warm-up. The intuition is there — practicing the specific problem patterns will lock it down.',
      };
    }
  }

  // Priority 3: Lowest mastery topic in exam
  const examTopics = exam === 'all' ? topics : topics.filter(t => t.examCategory === exam);
  const weakest = examTopics.sort((a, b) => a.masteryScore - b.masteryScore)[0];
  if (weakest) {
    return {
      topicId: weakest.id,
      topicName: weakest.topicName,
      subjectName: weakest.subjectName,
      reason: 'All warm-up recall was solid. This is your lowest overall mastery topic in the syllabus — conquer it next.',
    };
  }

  return null;
}

// --- Update mastery after session ---

export function updateMasteryFromSession(
  results: { questionId: string; topicId: string; rating: RecallRating }[]
) {
  const topics = getTopics();
  const questions = getQuestions();

  for (const result of results) {
    const qIdx = questions.findIndex(q => q.id === result.questionId);
    if (qIdx !== -1) {
      questions[qIdx].history.push({
        timestamp: new Date().toISOString(),
        rating: result.rating,
      });
    }

    const tIdx = topics.findIndex(t => t.id === result.topicId);
    if (tIdx !== -1) {
      const delta = result.rating === 'got_it' ? 5 : result.rating === 'unsure' ? -2 : -8;
      topics[tIdx].masteryScore = Math.max(0, Math.min(100, topics[tIdx].masteryScore + delta));
      topics[tIdx].totalAttempts += 1;
      topics[tIdx].lastReviewedAt = new Date().toISOString();
    }
  }

  saveQuestions(questions);
  saveTopics(topics);

  const stats = getStats();
  const today = getTodayKey();

  if (stats.lastSessionDate === today) {
    // Same day
  } else if (stats.lastSessionDate) {
    const lastDate = new Date(stats.lastSessionDate);
    const todayDate = new Date(today);
    const diffDays = Math.floor((todayDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      stats.streakDays += 1;
    } else {
      stats.streakDays = 1;
    }
  } else {
    stats.streakDays = 1;
  }

  stats.lastSessionDate = today;
  stats.totalSessionsCompleted += 1;
  stats.totalQuestionsSolved += results.length;
  saveStats(stats);
}

// --- Exam category metadata ---

export const EXAM_CATEGORIES: { id: ExamCategory; label: string }[] = [
  { id: 'all', label: 'All Exams' },
  { id: 'ssc_cgl', label: 'SSC CGL' },
  { id: 'banking', label: 'Banking' },
  { id: 'gate', label: 'GATE' },
  { id: 'semester', label: 'Semester' },
];

// --- Agenda of the Day (User-Added Focus Tasks) ---

export function getDailyAgenda(): DailyAgendaItem[] {
  const today = getTodayKey();
  const key = `${STORAGE_KEYS.dailyAgenda}${today}`;
  const stored = load<DailyAgendaItem[]>(key, []);
  if (stored.length === 0) {
    const defaults: DailyAgendaItem[] = [
      {
        id: 'agenda_starter_1',
        title: 'Morning 25m Focus: Speed Math & Calculation Drills',
        estimatedMinutes: 25,
        isCompleted: true,
        isUserAdded: true,
        createdAt: Date.now() - 3600000,
      },
      {
        id: 'agenda_starter_2',
        title: 'Linear Algebra: Eigenvalues & Vector Shortcuts',
        estimatedMinutes: 45,
        isCompleted: false,
        isUserAdded: true,
        createdAt: Date.now() - 1800000,
      },
      {
        id: 'agenda_starter_3',
        title: 'Polity: Fundamental Rights Articles 14-32 Quick Revision',
        estimatedMinutes: 30,
        isCompleted: false,
        isUserAdded: true,
        createdAt: Date.now() - 900000,
      },
    ];
    save(key, defaults);
    return defaults;
  }
  return stored;
}

export function saveDailyAgenda(items: DailyAgendaItem[]): void {
  const today = getTodayKey();
  const key = `${STORAGE_KEYS.dailyAgenda}${today}`;
  save(key, items);
}

export function addDailyAgendaItem(
  title: string,
  estimatedMinutes = 25,
  sourceTopicId?: string
): DailyAgendaItem[] {
  const items = getDailyAgenda();
  const newItem: DailyAgendaItem = {
    id: 'user_agenda_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
    title: title.trim(),
    estimatedMinutes,
    isCompleted: false,
    isUserAdded: true,
    createdAt: Date.now(),
    sourceTopicId,
  };
  const updated = [newItem, ...items];
  saveDailyAgenda(updated);
  postCloudSync('/api/nudge/agenda', 'POST', { ...newItem, date: getTodayKey() });
  return updated;
}

export function toggleDailyAgendaItem(id: string): DailyAgendaItem[] {
  const items = getDailyAgenda();
  let toggledCompleted = false;
  const updated = items.map(item => {
    if (item.id === id) {
      toggledCompleted = !item.isCompleted;
      return { ...item, isCompleted: toggledCompleted };
    }
    return item;
  });
  saveDailyAgenda(updated);
  postCloudSync('/api/nudge/agenda', 'PATCH', { id, isCompleted: toggledCompleted });
  return updated;
}

export function removeDailyAgendaItem(id: string): DailyAgendaItem[] {
  const items = getDailyAgenda();
  const updated = items.filter(item => item.id !== id);
  saveDailyAgenda(updated);
  postCloudSync(`/api/nudge/agenda?id=${encodeURIComponent(id)}`, 'DELETE');
  return updated;
}

export function clearCompletedAgendaItems(): DailyAgendaItem[] {
  const items = getDailyAgenda();
  const updated = items.filter(item => !item.isCompleted);
  saveDailyAgenda(updated);
  postCloudSync(`/api/nudge/agenda?clearCompleted=1&date=${encodeURIComponent(getTodayKey())}`, 'DELETE');
  return updated;
}

// ====================================================
// NUDGE SERVER SYNC & DYNAMIC DAILY PACK HYDRATION
// ====================================================

export interface NudgeUser {
  id: number;
  name: string;
  email: string;
  profile_pic?: string | null;
  is_admin?: boolean | number;
  xp?: number;
}

export interface DailyPackSummary {
  id?: number;
  packDate: string;
  examCategory: ExamCategory;
  examName: string;
  mainTopic: string;
  subjectName: string;
  estimatedMinutes: number;
  warmupQuestions: Question[];
  focusPatterns: {
    id: string;
    title: string;
    pattern: string;
    drillTip: string;
    category?: 'must_see' | 'confusing';
    isStriked?: boolean;
    status?: 'to_practice' | 'in_progress' | 'mastered';
  }[];
  agendaTasks: { title: string; estimatedMinutes?: number }[];
  currentAffairs?: CurrentAffairItem[];
  vocab?: DailyVocabPack;
  unmockedBlueprintId?: string | null;
}

export interface PersistedTimerState {
  date: string;
  mode: 'countdown' | 'stopwatch';
  countdownDuration: number;
  accumulatedRunSeconds: number;
  isRunning: boolean;
  startedAtMs: number | null;
  topicTag: string;
  updatedAtMs: number;
}

export interface NudgeBootstrapPayload {
  user: NudgeUser | null;
  dailyPacks?: DailyPackSummary[];
  availablePackDates?: string[];
  activeTimer?: PersistedTimerState | null;
  stats?: {
    streakDays: number;
    lastSessionDate: string | null;
    totalSessionsCompleted: number;
    totalQuestionsSolved: number;
    preferredExam?: ExamCategory;
    preferredStage?: string;
    preferredEnergy?: EnergyLevel;
  };
  dailyLog?: DailyStudyLog;
  agendaItems?: DailyAgendaItem[];
  syllabusProgress?: {
    problem_id: string;
    topic_id: string;
    status: 'to_practice' | 'in_progress' | 'mastered';
    is_striked: number | boolean;
  }[];
  customTopics?: FocusTopic[];
  questionHistory?: Record<string, { timestamp: string; rating: RecallRating }[]>;
  notes?: StudyNoteItem[];
}

const DAILY_PACKS_KEY = 'nudge_daily_packs_cache_v1';
const EXAM_PREF_KEY = 'nudge_exam_stage_pref_v1';
const ACTIVE_USER_KEY = 'nudge_active_user_id_v1';
const STUDY_NOTES_KEY = 'nudge_study_notes_v1';
const ACTIVE_TIMER_KEY = 'nudge_active_timer_v1';
const VALID_EXAM_SET = new Set<ExamCategory>(['all', 'ssc_cgl', 'banking', 'gate', 'semester']);
let cloudSyncActive = false;

function getTimerStorageKey(userId?: number): string {
  return userId ? `${ACTIVE_TIMER_KEY}_${userId}` : ACTIVE_TIMER_KEY;
}

export function getSavedActiveTimer(userId?: number): PersistedTimerState | null {
  if (typeof window === 'undefined') return null;
  const keys = userId ? [getTimerStorageKey(userId), ACTIVE_TIMER_KEY] : [ACTIVE_TIMER_KEY];
  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.countdownDuration === 'number' && typeof parsed.mode === 'string') {
        return parsed as PersistedTimerState;
      }
    } catch {
      // ignore corrupted timer storage
    }
  }
  return null;
}

export function saveActiveTimerLocal(state: PersistedTimerState | null, userId?: number): void {
  if (typeof window === 'undefined') return;
  const keys = userId ? [getTimerStorageKey(userId), ACTIVE_TIMER_KEY] : [ACTIVE_TIMER_KEY];
  try {
    for (const key of keys) {
      if (!state) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(state));
      }
    }
  } catch {
    // ignore storage errors
  }
}

export function syncActiveTimerToServer(state: PersistedTimerState | null, keepalive = false): void {
  if (!cloudSyncActive || typeof window === 'undefined') return;
  try {
    fetch('/api/nudge/study-log', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activeTimer: state }),
      keepalive,
    }).catch(() => {});
  } catch {
    // ignore keepalive failure
  }
}

export function clearNudgeLocalWorkspaceCache(): void {
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove: string[] = [
      STORAGE_KEYS.topics,
      STORAGE_KEYS.questions,
      STORAGE_KEYS.stats,
      STORAGE_KEYS.sessions,
      STORAGE_KEYS.focusTopics,
      STORAGE_KEYS.dailyLogs,
      STORAGE_KEYS.caRead,
      STORAGE_KEYS.vocabRead,
      DAILY_PACKS_KEY,
      ACTIVE_USER_KEY,
      STUDY_NOTES_KEY,
    ];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith(STORAGE_KEYS.dailyAgenda) || k.startsWith(ACTIVE_TIMER_KEY))) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      localStorage.removeItem(k);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getSavedExamPreference(userId?: number): { exam: ExamCategory; stage: string } {
  if (typeof window === 'undefined') return { exam: 'all', stage: 'all' };
  const keys = userId ? [`${EXAM_PREF_KEY}_${userId}`, EXAM_PREF_KEY] : [EXAM_PREF_KEY];
  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      const exam = VALID_EXAM_SET.has(parsed?.exam) ? (parsed.exam as ExamCategory) : 'all';
      const stage = typeof parsed?.stage === 'string' && parsed.stage ? parsed.stage : 'all';
      return { exam, stage };
    } catch {
      // ignore corrupted entry
    }
  }
  return { exam: 'all', stage: 'all' };
}

export function saveExamPreferenceLocal(exam: ExamCategory, stage: string, userId?: number): void {
  if (typeof window === 'undefined') return;
  try {
    const payload = JSON.stringify({ exam, stage });
    localStorage.setItem(EXAM_PREF_KEY, payload);
    if (userId) {
      localStorage.setItem(`${EXAM_PREF_KEY}_${userId}`, payload);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function saveExamPreference(exam: ExamCategory, stage: string, userId?: number): void {
  saveExamPreferenceLocal(exam, stage, userId);
  postCloudSync('/api/nudge/preferences', 'POST', { exam, stage });
}

export function setCloudSyncEnabled(enabled: boolean): void {
  cloudSyncActive = enabled;
}

function postCloudSync(url: string, method: 'POST' | 'PATCH' | 'PUT' | 'DELETE', body?: unknown): void {
  if (!cloudSyncActive || typeof window === 'undefined') return;
  fetch(url, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  }).catch(() => {});
}

export function getDailyPacks(): DailyPackSummary[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(DAILY_PACKS_KEY);
    return raw ? (JSON.parse(raw) as DailyPackSummary[]) : [];
  } catch {
    return [];
  }
}

export function saveDailyPacks(packs: DailyPackSummary[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(DAILY_PACKS_KEY, JSON.stringify(packs || []));
  } catch {
    // Ignore storage quota errors
  }
}

export function syncUnmockedUserMirror(user: NudgeUser | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (user) {
      localStorage.setItem('unmocked_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('unmocked_user');
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function syncStudySessionToServer(
  session: {
    id: string;
    timestamp: string;
    durationSeconds: number;
    topicName: string;
    mode: 'stopwatch' | 'countdown';
  },
  targetDate?: string
): void {
  postCloudSync('/api/nudge/study-log', 'POST', {
    ...session,
    date: targetDate || getTodayKey(),
  });
}

export function syncDailyGoalToServer(dailyGoalSeconds: number): void {
  postCloudSync('/api/nudge/study-log', 'PATCH', { dailyGoalSeconds });
}

function setDailyDigestItemRead(
  storageKey: string,
  topicPrefix: string,
  packDate: string,
  itemId: string,
  isRead: boolean
): Record<string, boolean> {
  const current = { ...load<Record<string, boolean>>(storageKey, {}) };
  if (isRead) {
    current[itemId] = true;
  } else {
    delete current[itemId];
  }
  save(storageKey, current);
  syncProblemProgressToServer(
    `${topicPrefix}${packDate || getTodayKey()}`,
    itemId,
    isRead ? 'mastered' : 'to_practice',
    isRead
  );
  return current;
}

function mergeDailyDigestReadMap(
  storageKey: string,
  topicPrefix: string,
  syllabusProgress: { topic_id?: string; problem_id: string; status: string; is_striked: number | boolean }[]
): void {
  const merged = { ...load<Record<string, boolean>>(storageKey, {}) };
  for (const p of syllabusProgress) {
    if (p.topic_id && p.topic_id.startsWith(topicPrefix)) {
      if (p.is_striked || p.status === 'mastered') {
        merged[p.problem_id] = true;
      } else {
        delete merged[p.problem_id];
      }
    }
  }
  save(storageKey, merged);
}

export function getCaReadIds(): Record<string, boolean> {
  return load<Record<string, boolean>>(STORAGE_KEYS.caRead, {});
}

export function setCaItemRead(
  packDate: string,
  itemId: string,
  isRead: boolean
): Record<string, boolean> {
  return setDailyDigestItemRead(STORAGE_KEYS.caRead, 'daily_ca_', packDate, itemId, isRead);
}

export function getVocabReadIds(): Record<string, boolean> {
  return load<Record<string, boolean>>(STORAGE_KEYS.vocabRead, {});
}

export function setVocabItemRead(
  packDate: string,
  itemId: string,
  isRead: boolean
): Record<string, boolean> {
  return setDailyDigestItemRead(STORAGE_KEYS.vocabRead, 'daily_vocab_', packDate, itemId, isRead);
}

export function syncProblemProgressToServer(
  topicId: string,
  problemId: string,
  status: 'to_practice' | 'in_progress' | 'mastered',
  isStriked: boolean
): void {
  postCloudSync('/api/nudge/syllabus', 'POST', {
    topicId,
    problemId,
    status,
    isStriked,
  });
}

export const EXAM_STAGES: Record<ExamCategory, { id: string; label: string }[]> = {
  all: [
    { id: 'all', label: 'All Stages' },
    { id: 'tier_1', label: 'Stage 1 / Prelims' },
    { id: 'tier_2', label: 'Stage 2 / Mains' },
  ],
  ssc_cgl: [
    { id: 'all', label: 'All Tiers' },
    { id: 'tier_1', label: 'Tier 1 (Prelims)' },
    { id: 'tier_2', label: 'Tier 2 (Mains)' },
  ],
  banking: [
    { id: 'all', label: 'All Stages' },
    { id: 'prelims', label: 'Prelims' },
    { id: 'mains', label: 'Mains' },
  ],
  gate: [
    { id: 'all', label: 'Full Syllabus' },
    { id: 'aptitude_math', label: 'Engg Math & Aptitude' },
    { id: 'core_cs', label: 'Core CS Subjects' },
  ],
  semester: [
    { id: 'all', label: 'Full Semester' },
    { id: 'mid_sem', label: 'Mid-Sem / Unit Tests' },
    { id: 'end_sem', label: 'End-Sem Finals' },
  ],
};

export function filterTopicsByExamAndStage(
  topics: FocusTopic[],
  exam: ExamCategory,
  stage = 'all'
): FocusTopic[] {
  return topics.filter(t => {
    const matchesExam = exam === 'all' || t.examCategory === exam || t.examCategory === 'all';
    if (!matchesExam) return false;
    if (!stage || stage === 'all' || !t.stages || t.stages.length === 0) return true;
    // Cross-exam "all exams" generic stage mapping
    if (exam === 'all') {
      if (stage === 'tier_1') {
        return t.stages.some(s => ['tier_1', 'prelims', 'aptitude_math', 'mid_sem'].includes(s));
      }
      if (stage === 'tier_2') {
        return t.stages.some(s => ['tier_2', 'mains', 'core_cs', 'end_sem'].includes(s));
      }
    }
    return t.stages.includes(stage);
  });
}

export function syncCustomTopicToServer(topic: FocusTopic): void {
  postCloudSync('/api/nudge/syllabus', 'PUT', topic);
}

export function getUnmockedTestUrl(
  exam?: ExamCategory,
  topicName?: string,
  problemType?: string,
  stage?: string,
  subjectName?: string,
  subtypeDetails?: { tags?: string[]; forms?: string[]; tip?: string }
): string {
  const envUrl =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_UNMOCKED_URL as string | undefined)
      : undefined;
  const base = envUrl || '/home';
  const params = new URLSearchParams();
  params.set('from', 'nudge');
  if (exam && exam !== 'all') params.set('exam', exam);
  if (stage && stage !== 'all') params.set('stage', stage);
  if (subjectName) params.set('subject', subjectName);
  if (topicName) params.set('topic', topicName);
  if (problemType) params.set('type', problemType);
  if (subtypeDetails?.tags && subtypeDetails.tags.length > 0) {
    params.set('tags', subtypeDetails.tags.join(','));
  }
  if (subtypeDetails?.forms && subtypeDetails.forms.length > 0) {
    const joined = subtypeDetails.forms
      .slice(0, 3)
      .map(s => s.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .join(' ;; ');
    if (joined) {
      params.set('forms', joined.slice(0, 600));
    }
  }
  if (subtypeDetails?.tip && subtypeDetails.tip.trim()) {
    params.set('tip', subtypeDetails.tip.replace(/\s+/g, ' ').trim().slice(0, 300));
  }
  const sep = base.includes('?') ? '&' : '?';
  return `${base}${sep}${params.toString()}`;
}

export async function syncWarmupCompleteToServer(
  results: { questionId: string; topicId: string; rating: RecallRating; timeSpentSec: number }[],
  exam: ExamCategory,
  energy: EnergyLevel
): Promise<{ xp?: number } | null> {
  if (!cloudSyncActive || typeof window === 'undefined') return null;
  try {
    const res = await fetch('/api/nudge/warmup/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ results, exam, energy, date: getTodayKey() }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    // Silent fallback — local state already persisted
    return null;
  }
}

export function hydrateWorkspaceFromServer(payload: NudgeBootstrapPayload): void {
  if (typeof window === 'undefined' || !payload) return;

  // Reset user-scoped local caches if switching accounts in the same browser
  if (payload.user) {
    try {
      const prevUid = localStorage.getItem(ACTIVE_USER_KEY);
      const nextUid = String(payload.user.id);
      if (prevUid && prevUid !== nextUid) {
        clearNudgeLocalWorkspaceCache();
      }
      localStorage.setItem(ACTIVE_USER_KEY, nextUid);
    } catch {
      // Ignore storage errors
    }
  }

  // 1. Daily IMAP packs apply to both guests & logged-in users
  if (Array.isArray(payload.dailyPacks)) {
    saveDailyPacks(payload.dailyPacks);

    // Merge daily warmup questions into local question pool cleanly without duplicating
    const existingQs = getQuestions();
    const existingQIds = new Set(existingQs.map(q => q.id));
    const additions: Question[] = [];
    for (const pack of payload.dailyPacks) {
      for (const q of pack.warmupQuestions || []) {
        if (!existingQIds.has(q.id)) {
          additions.push({
            ...q,
            examCategory: q.examCategory || pack.examCategory || 'all',
            history: q.history || [],
          });
          existingQIds.add(q.id);
        }
      }
    }
    if (additions.length > 0) {
      saveQuestions([...additions, ...existingQs]);
    }

    // Surface daily focus patterns as a top-pinned Daily Brief FocusTopic
    const currentFocus = getFocusTopics();
    const withoutStaleDaily = currentFocus.filter(ft => !ft.id.startsWith('daily_focus_'));
    const dailyFocusTopics: FocusTopic[] = payload.dailyPacks
      .filter(
        p =>
          p.mainTopic &&
          (p.focusPatterns?.length > 0 ||
            p.warmupQuestions?.length > 0 ||
            (p.currentAffairs?.length || 0) > 0)
      )
      .map((pack, packIdx) => ({
        id: `daily_focus_${pack.packDate}_${pack.examCategory}_${packIdx + 1}`,
        topicId: `daily_${pack.examCategory}_${pack.packDate}`,
        topicName: `Daily Brief: ${pack.mainTopic}`,
        subjectName: pack.subjectName || pack.examName,
        examCategory: pack.examCategory || 'all',
        priority: 'critical',
        sourceReason: `Auto-loaded for ${pack.examName} (${pack.packDate}) via Daily Brief`,
        estimatedMinutes: pack.estimatedMinutes || 30,
        isCompleted: false,
        problemTypes:
          pack.focusPatterns && pack.focusPatterns.length > 0
            ? pack.focusPatterns.map((pt, idx) => ({
                id: pt.id || `daily_pt_${pack.packDate}_${idx + 1}`,
                title: pt.title,
                pattern: pt.pattern,
                drillTip: pt.drillTip,
                category: pt.category || 'must_see',
                status: pt.status || 'to_practice',
                isStriked: Boolean(pt.isStriked),
              }))
            : [
                {
                  id: `daily_pt_${pack.packDate}_overview`,
                  title: pack.mainTopic,
                  pattern: 'Key concepts highlighted in today’s daily digest',
                  drillTip: 'Finish the warm-up recall cards first, then attempt topic mocks in UnMocked Pro.',
                  category: 'must_see',
                  status: 'to_practice',
                  isStriked: false,
                },
              ],
      }));
    if (dailyFocusTopics.length > 0) {
      saveFocusTopics([...dailyFocusTopics, ...withoutStaleDaily]);
    }
  }

  setCloudSyncEnabled(Boolean(payload.user));
  syncUnmockedUserMirror(payload.user);

  if (!payload.user) return;

  // 2. Logged-in user state hydration from shared SQLite DB
  if (payload.stats) {
    saveStats({
      streakDays: payload.stats.streakDays ?? 0,
      lastSessionDate: payload.stats.lastSessionDate ?? null,
      totalSessionsCompleted: payload.stats.totalSessionsCompleted ?? 0,
      totalQuestionsSolved: payload.stats.totalQuestionsSolved ?? 0,
    });
  }

  if (payload.dailyLog) {
    const today = payload.dailyLog.date || getTodayKey();
    const allLogs = load<Record<string, DailyStudyLog>>(STORAGE_KEYS.dailyLogs, {});
    allLogs[today] = payload.dailyLog;
    save(STORAGE_KEYS.dailyLogs, allLogs);
  }

  if (Array.isArray(payload.agendaItems)) {
    const serverAgenda = payload.agendaItems;
    // Also auto-add today's IMAP agenda tasks once if user agenda has zero matching titles
    const existingTitles = new Set(serverAgenda.map(a => a.title.toLowerCase()));
    const dailyAdditions: DailyAgendaItem[] = [];
    for (const pack of payload.dailyPacks || []) {
      for (const task of pack.agendaTasks || []) {
        if (task.title && !existingTitles.has(task.title.toLowerCase())) {
          const item: DailyAgendaItem = {
            id: `daily_ag_${pack.packDate}_${dailyAdditions.length + 1}`,
            title: task.title,
            estimatedMinutes: Number(task.estimatedMinutes || 25),
            isCompleted: false,
            isUserAdded: false,
            createdAt: Date.now(),
          };
          dailyAdditions.push(item);
          existingTitles.add(task.title.toLowerCase());
          postCloudSync('/api/nudge/agenda', 'POST', { ...item, date: getTodayKey() });
        }
      }
    }
    saveDailyAgenda([...serverAgenda, ...dailyAdditions]);
  }

  // Merge explicitly user-created custom topics + syllabus status/strikethrough progress from server DB
  const customTopics = Array.isArray(payload.customTopics) ? payload.customTopics : [];
  const baseTopics = getFocusTopics();
  const baseMap = new Map(baseTopics.map(t => [t.id, t]));
  for (const ct of customTopics) {
    if (!baseMap.has(ct.id) && ct.id.startsWith('focus_custom_')) {
      baseMap.set(ct.id, ct);
    }
  }
  const progressMap = new Map(
    (payload.syllabusProgress || []).map(p => [`${p.topic_id}::${p.problem_id}`, p])
  );
  const problemFallbackMap = new Map(
    (payload.syllabusProgress || []).map(p => [p.problem_id, p])
  );
  const hydratedFocus = Array.from(baseMap.values()).map(topic => {
    const problemTypes = topic.problemTypes.map(pt => {
      const srv =
        progressMap.get(`${topic.id}::${pt.id}`) ||
        (pt.id.startsWith('pt_custom_') ? undefined : problemFallbackMap.get(pt.id));
      if (!srv) return pt;
      return {
        ...pt,
        status: srv.status,
        isStriked: Boolean(srv.is_striked),
      };
    });
    return {
      ...topic,
      problemTypes,
      isCompleted: problemTypes.length > 0 && problemTypes.every(p => p.isStriked || p.status === 'mastered'),
    };
  });
  saveFocusTopics(hydratedFocus);

  // Merge CA brief & Daily Vocab read statuses from syllabusProgress
  const progressRows = payload.syllabusProgress || [];
  mergeDailyDigestReadMap(STORAGE_KEYS.caRead, 'daily_ca_', progressRows);
  mergeDailyDigestReadMap(STORAGE_KEYS.vocabRead, 'daily_vocab_', progressRows);

  // Merge question history
  if (payload.questionHistory) {
    const updatedQs = getQuestions().map(q => {
      const h = payload.questionHistory?.[q.id];
      return h && h.length > 0 ? { ...q, history: h } : q;
    });
    saveQuestions(updatedQs);
  }

  // Merge study notes & checkboxes
  if (Array.isArray(payload.notes)) {
    saveStudyNotes(payload.notes);
  }

  // Reconcile server activeTimer against localStorage (keep whichever was updated more recently)
  if (payload.activeTimer !== undefined) {
    const localTimer = getSavedActiveTimer(payload.user.id);
    const srvTimer = payload.activeTimer;
    if (srvTimer && (!localTimer || (srvTimer.updatedAtMs || 0) >= (localTimer.updatedAtMs || 0))) {
      saveActiveTimerLocal(srvTimer, payload.user.id);
    }
  }
}

// ====================================================
// STUDY NOTES & CHECKBOX POINTS
// ====================================================

export function getStudyNotes(): StudyNoteItem[] {
  return load<StudyNoteItem[]>(STUDY_NOTES_KEY, []);
}

function saveStudyNotes(notes: StudyNoteItem[]): void {
  save(STUDY_NOTES_KEY, notes);
}

export function addStudyNote(
  content: string,
  kind: StudyNoteKind = 'note',
  topicTag?: string
): StudyNoteItem[] {
  const trimmed = content.trim();
  if (!trimmed) return getStudyNotes();
  const now = Date.now();
  const item: StudyNoteItem = {
    id: `note_${now}_${Math.random().toString(36).slice(2, 6)}`,
    kind,
    content: trimmed,
    topicTag: topicTag?.trim() || undefined,
    isChecked: false,
    isPinned: false,
    createdAt: now,
    updatedAt: now,
  };
  const updated = [item, ...getStudyNotes()];
  saveStudyNotes(updated);
  postCloudSync('/api/nudge/notes', 'POST', item);
  return updated;
}

function updateStudyNoteFields(
  id: string,
  patch: Partial<Pick<StudyNoteItem, 'content' | 'kind' | 'topicTag' | 'isChecked' | 'isPinned'>>
): StudyNoteItem[] {
  const now = Date.now();
  const updated = getStudyNotes().map(item =>
    item.id === id
      ? {
          ...item,
          ...patch,
          updatedAt: now,
        }
      : item
  );
  saveStudyNotes(updated);
  postCloudSync('/api/nudge/notes', 'PATCH', { id, ...patch, updatedAt: now });
  return updated;
}

export function toggleStudyNoteCheck(id: string): StudyNoteItem[] {
  const target = getStudyNotes().find(n => n.id === id);
  if (!target) return getStudyNotes();
  return updateStudyNoteFields(id, { isChecked: !target.isChecked });
}

export function toggleStudyNoteKind(id: string): StudyNoteItem[] {
  const target = getStudyNotes().find(n => n.id === id);
  if (!target) return getStudyNotes();
  const nextKind: StudyNoteKind = target.kind === 'checkbox' ? 'note' : 'checkbox';
  return updateStudyNoteFields(id, {
    kind: nextKind,
    isChecked: nextKind === 'note' ? false : target.isChecked,
  });
}

export function toggleStudyNotePin(id: string): StudyNoteItem[] {
  const target = getStudyNotes().find(n => n.id === id);
  if (!target) return getStudyNotes();
  return updateStudyNoteFields(id, { isPinned: !target.isPinned });
}

export function updateStudyNoteContent(
  id: string,
  content: string,
  topicTag?: string
): StudyNoteItem[] {
  const trimmed = content.trim();
  if (!trimmed) return getStudyNotes();
  return updateStudyNoteFields(id, {
    content: trimmed,
    topicTag: topicTag === undefined ? undefined : topicTag.trim() || undefined,
  });
}

export function removeStudyNote(id: string): StudyNoteItem[] {
  const updated = getStudyNotes().filter(item => item.id !== id);
  saveStudyNotes(updated);
  postCloudSync(`/api/nudge/notes?id=${encodeURIComponent(id)}`, 'DELETE');
  return updated;
}

export function clearCheckedStudyNotes(): StudyNoteItem[] {
  const updated = getStudyNotes().filter(item => !item.isChecked);
  saveStudyNotes(updated);
  postCloudSync('/api/nudge/notes?clearChecked=1', 'DELETE');
  return updated;
}
