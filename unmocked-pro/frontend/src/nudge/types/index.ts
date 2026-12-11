export type ExamCategory = 'all' | 'ssc_cgl' | 'banking' | 'gate' | 'semester';

export type Difficulty = 1 | 2 | 3; // 1 = Trivial (Slot 1 momentum builder), 2 = Standard recall, 3 = Core concept

export type RecallRating = 'got_it' | 'unsure' | 'missed';

export type EnergyLevel = 'sharp' | 'neutral' | 'tired';

export interface QuestionHistoryItem {
  timestamp: string;
  rating: RecallRating;
}

export interface Question {
  id: string;
  topicId: string;
  examCategory: ExamCategory;
  subjectName?: string;
  topicName?: string;
  difficulty: Difficulty;
  prompt: string;
  answer: string;
  explanation: string;
  quickTrick?: string; // e.g. "Speed trick: (N * (N+1)) for numbers ending in 5"
  history: QuestionHistoryItem[];
  createdCustom?: boolean;
  isDaily?: boolean;
}

export interface CurrentAffairItem {
  id: string;
  type: string;
  headline: string;
  paragraph: string;
  examHook?: string;
}

export interface VocabIdiomItem {
  id: string;
  phrase: string;
  meaning: string;
  example?: string;
}

export interface VocabOneWordItem {
  id: string;
  word: string;
  phrase: string;
  meaning?: string;
  example?: string;
}

export interface VocabWordVariant {
  word: string;
  meaning: string;
  purpose?: string;
  example?: string;
}

export interface VocabWordClusterItem {
  id: string;
  baseWord: string;
  coreMeaning: string;
  variants: VocabWordVariant[];
}

export interface DailyVocabPack {
  idioms: VocabIdiomItem[];
  oneWordSubstitutions: VocabOneWordItem[];
  wordClusters: VocabWordClusterItem[];
}

export interface ExamStageOption {
  id: string;
  label: string;
  shortLabel?: string;
}

export interface Topic {
  id: string;
  examCategory: ExamCategory;
  stages?: string[]; // e.g. ['tier_1', 'tier_2'], ['prelims'], ['core_cs']
  subjectName: string; // e.g., "Quantitative Aptitude", "Engineering Math"
  topicName: string;   // e.g., "Percentage & Ratio", "Eigenvalues & Vectors"
  masteryScore: number; // 0 - 100
  totalAttempts: number;
  lastReviewedAt: string | null;
  syllabusSnippet?: string;
}

export interface SessionResultItem {
  questionId: string;
  topicId: string;
  prompt: string;
  rating: RecallRating;
  timeSpentSec: number;
}

export interface WarmupSession {
  id: string;
  timestamp: string;
  energyLevel: EnergyLevel;
  examCategory: ExamCategory;
  results: SessionResultItem[];
  recommendedTopicId: string;
  totalTimeSec: number;
}

export interface UserStats {
  streakDays: number;
  lastSessionDate: string | null;
  totalSessionsCompleted: number;
  totalQuestionsSolved: number;
}

// --- Daily Study & Focus Tracker Types ---

export type QuestionTag = 'EASY' | 'HARD' | 'TRAP' | 'CONCEPT';

export interface ProblemTypeItem {
  id: string;
  title: string;
  pattern: string;
  forms?: string[]; // Individual bulleted sub-forms asked under this question type
  drillTip: string;
  example?: string; // Concrete solved mini-example or case illustration
  tags?: QuestionTag[]; // Difficulty / trap classification (EASY, HARD, TRAP, CONCEPT)
  specialAttention?: boolean; // Highlighted when prone to exam-hall traps or negative marking
  category?: 'must_see' | 'confusing' | 'standard';
  isStriked?: boolean;
  status: 'to_practice' | 'in_progress' | 'mastered';
}

export interface FocusTopic {
  id: string;
  topicId: string;
  topicName: string;
  subjectName: string;
  examCategory: ExamCategory;
  stages?: string[]; // Stage / Tier applicability for universal top filter
  priority: 'critical' | 'recommended' | 'routine';
  sourceReason: string;
  problemTypes: ProblemTypeItem[];
  estimatedMinutes: number;
  isCompleted: boolean;
}

export interface StudySessionRecord {
  id: string;
  timestamp: string;
  durationSeconds: number;
  topicName: string;
  mode: 'stopwatch' | 'countdown';
}

export interface DailyStudyLog {
  date: string; // YYYY-MM-DD
  totalSeconds: number;
  dailyGoalSeconds: number;
  sessions: StudySessionRecord[];
}

export interface DailyAgendaItem {
  id: string;
  title: string;
  estimatedMinutes: number;
  isCompleted: boolean;
  isUserAdded: boolean;
  createdAt: number;
  sourceTopicId?: string;
}

export type StudyNoteKind = 'note' | 'checkbox';

export interface StudyNoteItem {
  id: string;
  kind: StudyNoteKind;
  content: string;
  topicTag?: string;
  isChecked: boolean;
  isPinned: boolean;
  createdAt: number;
  updatedAt: number;
}
