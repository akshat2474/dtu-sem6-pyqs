import type { ExamFilter, TopicGroup, TopicQuestion } from '../types';
import { formatExamType } from './format';

export interface FilteredTopic {
  topicId: string;
  label: string;
  unit: string;
  paperCount: number;
  questionCount: number;
  midSemPapers: number;
  endSemPapers: number;
  suppPapers: number;
  yearRange: string;
  questions: TopicQuestion[];
}

function computeYearRange(questions: TopicQuestion[]): string {
  const years = Array.from(
    new Set(questions.map((q) => Number(q.year)).filter((y) => Number.isFinite(y) && y > 1990))
  ).sort((a, b) => a - b);

  if (years.length === 0) return 'Undated';
  if (years.length === 1) return String(years[0]);
  return `${years[0]}–${years[years.length - 1]}`;
}

export function filterTopicGroup(topic: TopicGroup, examFilter: ExamFilter): FilteredTopic | null {
  const qs =
    examFilter === 'ALL'
      ? topic.questions
      : topic.questions.filter((q) => q.examType === examFilter);

  if (qs.length === 0) return null;

  const paperCount = new Set(qs.map((q) => q.paperLabel)).size;
  return {
    topicId: topic.topicId,
    label: topic.label,
    unit: topic.unit,
    paperCount,
    questionCount: qs.length,
    midSemPapers: topic.midSemPapers,
    endSemPapers: topic.endSemPapers,
    suppPapers: topic.suppPapers,
    yearRange: computeYearRange(qs),
    questions: qs,
  };
}

export function sortFilteredTopics(topics: FilteredTopic[]): FilteredTopic[] {
  return [...topics].sort((a, b) => {
    const aOther = a.topicId === 'other' ? 1 : 0;
    const bOther = b.topicId === 'other' ? 1 : 0;
    if (aOther !== bOther) return aOther - bOther;
    if (b.paperCount !== a.paperCount) return b.paperCount - a.paperCount;
    return b.questionCount - a.questionCount;
  });
}

export function formatQuestionMeta(q: TopicQuestion): string {
  const month = q.monthInfo ? ` ${q.monthInfo.split(' ')[0]}` : '';
  const parts = [`${q.sourceCode}`, `${q.year}${month} ${formatExamType(q.examType)}`, `p. ${q.pageInPdf}`];
  if (q.marks !== null) parts.push(`${q.marks}m`);
  if (q.isRelated) parts.push('related');
  return parts.join(' · ');
}

export function formatTopicClipboardText(
  subjectCode: string,
  topicLabel: string,
  examFilter: ExamFilter,
  questions: TopicQuestion[]
): string {
  const filterNote = examFilter === 'ALL' ? 'All exams' : formatExamType(examFilter);
  const header = `${subjectCode} — ${topicLabel} (${filterNote}, ${questions.length} questions)`;
  const body = questions
    .map((q, idx) => `--- ${idx + 1}. [${formatQuestionMeta(q)}] ---\n${q.text}`)
    .join('\n\n');
  return `${header}\n\n${body}`;
}
