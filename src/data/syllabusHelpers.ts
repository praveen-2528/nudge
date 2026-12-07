import { ExamCategory, FocusTopic, ProblemTypeItem, QuestionTag } from '../types';
import { MATHS_EXAMINER_TIPS } from './examinerNotesMaths';
import { ENGLISH_EXAMINER_TIPS } from './examinerNotesEnglish';
import { GA_EXAMINER_TIPS } from './examinerNotesGa';
import { COMPUTER_EXAMINER_TIPS } from './examinerNotesComputer';

const ALL_EXAMINER_TIPS: Record<string, string> = {
  ...MATHS_EXAMINER_TIPS,
  ...ENGLISH_EXAMINER_TIPS,
  ...GA_EXAMINER_TIPS,
  ...COMPUTER_EXAMINER_TIPS,
};

export interface SubtypeSpec {
  id: string;
  title: string;
  tags: QuestionTag[];
  forms: string[];
  drillTip?: string;
}

export interface TopicBuilderInput {
  id: string;
  subjectName: string;
  topicName: string;
  sourceReason: string;
  estimatedMinutes: number;
  priority: 'critical' | 'recommended' | 'routine';
  examCategory?: ExamCategory;
  stages?: string[];
  specs: SubtypeSpec[];
}

export function makeSubtype(spec: SubtypeSpec): ProblemTypeItem {
  return {
    id: spec.id,
    title: spec.title,
    pattern: spec.forms.join(' • '),
    forms: spec.forms,
    drillTip: ALL_EXAMINER_TIPS[spec.id] || spec.drillTip || '',
    tags: spec.tags,
    specialAttention: spec.tags.includes('TRAP'),
    category: spec.tags.includes('TRAP') ? 'confusing' : 'must_see',
    status: 'to_practice',
    isStriked: false,
  };
}

export function makeCurriculumTopic(input: TopicBuilderInput): FocusTopic {
  return {
    id: input.id,
    topicId: input.id,
    topicName: input.topicName,
    subjectName: input.subjectName,
    examCategory: input.examCategory || 'ssc_cgl',
    stages: input.stages || ['tier_2'],
    priority: input.priority,
    sourceReason: input.sourceReason,
    estimatedMinutes: input.estimatedMinutes,
    isCompleted: false,
    problemTypes: input.specs.map(makeSubtype),
  };
}
