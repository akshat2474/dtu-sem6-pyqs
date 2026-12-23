import { useState, type MouseEvent } from 'react';
import type { ExamFilter, SubjectMeta, TopicQuestion, TopicsIndex } from '../types';
import { writeClipboardText } from '../utils/clipboard';
import { formatExamType } from '../utils/format';
import {
  filterTopicGroup,
  formatQuestionMeta,
  formatTopicClipboardText,
  sortFilteredTopics,
  type FilteredTopic,
} from '../utils/topicFilters';
import { OcrBlocks } from './OcrPaneContent';

const EXAM_FILTERS: Array<{ id: ExamFilter; label: string }> = [
  { id: 'ALL', label: 'All exams' },
  { id: 'MidSem', label: 'Mid Sem' },
  { id: 'EndSem', label: 'End Sem' },
  { id: 'Supplementary', label: 'Supp' },
];

interface TopicsViewProps {
  subjects: SubjectMeta[];
  topicsIndex: TopicsIndex | null;
  examFilter: ExamFilter;
  onExamFilterChange: (next: ExamFilter) => void;
  onOpenQuestion: (bundleId: string, pageInPdf: number) => void;
}

function buildExamBreakdown(topic: FilteredTopic, examFilter: ExamFilter): string {
  if (examFilter !== 'ALL') return topic.yearRange;
  const parts: string[] = [];
  if (topic.midSemPapers > 0) parts.push(`M:${topic.midSemPapers}`);
  if (topic.endSemPapers > 0) parts.push(`E:${topic.endSemPapers}`);
  if (topic.suppPapers > 0) parts.push(`S:${topic.suppPapers}`);
  return parts.length > 0 ? `${parts.join(' ')} · ${topic.yearRange}` : topic.yearRange;
}

interface QuestionItemProps {
  question: TopicQuestion;
  copiedKey: string | null;
  onCopy: (key: string, text: string) => void;
  onOpenQuestion: (bundleId: string, pageInPdf: number) => void;
}

function QuestionItem({ question, copiedKey, onCopy, onOpenQuestion }: QuestionItemProps) {
  const isCopied = copiedKey === question.id;

  return (
    <article className="topic-q-card">
      <div className="topic-q-head">
        <span className="topic-q-meta">{formatQuestionMeta(question)}</span>
        <div className="topic-q-actions">
          <button
            type="button"
            className="row-action muted-action"
            onClick={() => onCopy(question.id, question.text)}
          >
            {isCopied ? 'copied' : 'copy'}
          </button>
          <button
            type="button"
            className="row-action"
            onClick={() => onOpenQuestion(question.bundleId, question.pageInPdf)}
          >
            open pdf ↗
          </button>
        </div>
      </div>
      <OcrBlocks text={question.text} />
    </article>
  );
}

interface TopicAccordionProps {
  subjectCode: string;
  topic: FilteredTopic;
  examFilter: ExamFilter;
  copiedKey: string | null;
  onCopy: (key: string, text: string) => void;
  onOpenQuestion: (bundleId: string, pageInPdf: number) => void;
}

function TopicAccordion({
  subjectCode,
  topic,
  examFilter,
  copiedKey,
  onCopy,
  onOpenQuestion,
}: TopicAccordionProps) {
  const copyAllKey = `${subjectCode}:${topic.topicId}:all`;
  const isCopiedAll = copiedKey === copyAllKey;

  function handleCopyAll(e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const payload = formatTopicClipboardText(subjectCode, topic.label, examFilter, topic.questions);
    onCopy(copyAllKey, payload);
  }

  return (
    <details className="topic-details">
      <summary className="topic-summary">
        <span className="topic-summary-main">
          <span className="topic-label">{topic.label}</span>
          <span className="topic-sub">
            {topic.unit} · {buildExamBreakdown(topic, examFilter)}
          </span>
        </span>
        <span className="topic-summary-right">
          <span>
            {topic.paperCount} {topic.paperCount === 1 ? 'paper' : 'papers'} · {topic.questionCount}{' '}
            {topic.questionCount === 1 ? 'q' : 'qs'}
          </span>
        </span>
      </summary>

      <div className="topic-body">
        <div className="topic-body-bar">
          <span>
            {topic.questionCount} extracted {topic.questionCount === 1 ? 'question' : 'questions'} ·{' '}
            sorted newest first
          </span>
          <button type="button" className="row-action" onClick={handleCopyAll}>
            {isCopiedAll ? 'copied all' : `copy all (${topic.questionCount})`}
          </button>
        </div>

        <div className="topic-q-list">
          {topic.questions.map((q) => (
            <QuestionItem
              key={q.id}
              question={q}
              copiedKey={copiedKey}
              onCopy={onCopy}
              onOpenQuestion={onOpenQuestion}
            />
          ))}
        </div>
      </div>
    </details>
  );
}

export function TopicsView({
  subjects,
  topicsIndex,
  examFilter,
  onExamFilterChange,
  onOpenQuestion,
}: TopicsViewProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  async function handleCopy(key: string, text: string) {
    const ok = await writeClipboardText(text);
    if (!ok) return;
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
  }

  if (!topicsIndex) {
    return (
      <p className="mono" style={{ color: 'var(--faint)' }}>
        loading topic analysis…
      </p>
    );
  }

  return (
    <>
      <div className="exam-filter-bar" role="group" aria-label="Filter topics by exam type">
        <div className="exam-filter-buttons">
          {EXAM_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className="exam-filter-btn"
              aria-pressed={examFilter === f.id}
              onClick={() => onExamFilterChange(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <span className="exam-filter-meta">
          {topicsIndex.totalPapersAnalyzed} papers · {topicsIndex.totalQuestionsExtracted} qs
        </span>
      </div>

      {subjects.map((subj) => {
        const subjectData = topicsIndex.subjects[subj.code];
        if (!subjectData) return null;

        const filtered = sortFilteredTopics(
          subjectData.topics
            .map((t) => filterTopicGroup(t, examFilter))
            .filter((t): t is FilteredTopic => t !== null)
        );

        const matchingPapers = new Set(
          filtered.flatMap((t) => t.questions.map((q) => q.paperLabel))
        ).size;
        const smallSample = subjectData.totalPapersAnalyzed <= 5;

        return (
          <section key={subj.code} id={subj.code} className="subject-block">
            <div className="sec-head">
              <h2>{subj.shortName}</h2>
              <p>
                {subj.code} · {matchingPapers}{' '}
                {matchingPapers === 1 ? 'paper' : 'papers'}
                {smallSample ? ' · small sample' : ''}
              </p>
            </div>

            {filtered.length === 0 ? (
              <p className="topic-empty">
                No {formatExamType(examFilter)} papers archived for {subj.shortName}.
              </p>
            ) : (
              <div className="topic-list">
                {filtered.map((topic) => (
                  <TopicAccordion
                    key={topic.topicId}
                    subjectCode={subj.code}
                    topic={topic}
                    examFilter={examFilter}
                    copiedKey={copiedKey}
                    onCopy={handleCopy}
                    onOpenQuestion={onOpenQuestion}
                  />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </>
  );
}
