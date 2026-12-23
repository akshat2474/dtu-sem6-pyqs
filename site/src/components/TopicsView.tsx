import { useRef, useState, type MouseEvent } from 'react';
import type { ExamFilter, SubjectMeta, TopicQuestion, TopicsIndex } from '../types';
import { writeClipboardText } from '../utils/clipboard';
import { formatExamType } from '../utils/format';
import { handleCardPointerMove } from '../utils/pointerSheen';
import {
  filterTopicGroup,
  formatQuestionMeta,
  formatTopicClipboardText,
  sortFilteredTopics,
  type FilteredTopic,
} from '../utils/topicFilters';
import { ExamFilterBar } from './ExamFilterBar';
import { OcrBlocks } from './OcrPaneContent';

interface TopicsViewProps {
  subjects: SubjectMeta[];
  topicsIndex: TopicsIndex | null;
  examFilter: ExamFilter;
  solvedSet: Set<string>;
  onExamFilterChange: (next: ExamFilter) => void;
  onToggleSolved: (key: string) => void;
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
  solved: boolean;
  copiedKey: string | null;
  onToggleSolved: (key: string) => void;
  onCopy: (key: string, text: string) => void;
  onOpenQuestion: (bundleId: string, pageInPdf: number) => void;
}

function TopicAccordion({
  subjectCode,
  topic,
  examFilter,
  solved,
  copiedKey,
  onToggleSolved,
  onCopy,
  onOpenQuestion,
}: TopicAccordionProps) {
  const solveKey = `topic:${subjectCode}:${topic.topicId}`;
  const copyAllKey = `${subjectCode}:${topic.topicId}:all`;
  const isCopiedAll = copiedKey === copyAllKey;

  function handleCopyAll(e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const payload = formatTopicClipboardText(subjectCode, topic.label, examFilter, topic.questions);
    onCopy(copyAllKey, payload);
  }

  return (
    <details
      className={`topic-details sheen-card${solved ? ' is-solved' : ''}`}
      onMouseMove={handleCardPointerMove}
    >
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
          <label
            className="solve-check-wrap"
            title="Mark topic revised"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              type="checkbox"
              className="solve-check"
              checked={solved}
              onChange={() => onToggleSolved(solveKey)}
              aria-label={`Mark ${topic.label} revised`}
            />
          </label>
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

interface SubjectTopicSectionProps {
  subj: SubjectMeta;
  filtered: FilteredTopic[];
  totalPapersAnalyzed: number;
  examFilter: ExamFilter;
  solvedSet: Set<string>;
  copiedKey: string | null;
  onToggleSolved: (key: string) => void;
  onCopy: (key: string, text: string) => void;
  onOpenQuestion: (bundleId: string, pageInPdf: number) => void;
}

function SubjectTopicSection({
  subj,
  filtered,
  totalPapersAnalyzed,
  examFilter,
  solvedSet,
  copiedKey,
  onToggleSolved,
  onCopy,
  onOpenQuestion,
}: SubjectTopicSectionProps) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const [allExpanded, setAllExpanded] = useState(false);

  const matchingPapers = new Set(filtered.flatMap((t) => t.questions.map((q) => q.paperLabel))).size;
  const smallSample = totalPapersAnalyzed <= 5;

  function toggleAll() {
    const next = !allExpanded;
    const nodes = listRef.current?.querySelectorAll<HTMLDetailsElement>(':scope > details');
    nodes?.forEach((d) => {
      d.open = next;
    });
    setAllExpanded(next);
  }

  return (
    <section id={subj.code} className="subject-block" data-subject-section={subj.code}>
      <div className="sec-head">
        <h2>{subj.shortName}</h2>
        <div className="sec-head-right">
          <p>
            {subj.code} · {matchingPapers} {matchingPapers === 1 ? 'paper' : 'papers'}
            {smallSample ? ' · small sample' : ''}
          </p>
          {filtered.length > 1 && (
            <button
              type="button"
              className="row-action muted-action"
              aria-expanded={allExpanded}
              onClick={toggleAll}
            >
              {allExpanded ? 'collapse all' : 'expand all'}
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="topic-empty">
          No {formatExamType(examFilter)} papers archived for {subj.shortName}.
        </p>
      ) : (
        <div ref={listRef} className="topic-list">
          {filtered.map((topic) => (
            <TopicAccordion
              key={topic.topicId}
              subjectCode={subj.code}
              topic={topic}
              examFilter={examFilter}
              solved={solvedSet.has(`topic:${subj.code}:${topic.topicId}`)}
              copiedKey={copiedKey}
              onToggleSolved={onToggleSolved}
              onCopy={onCopy}
              onOpenQuestion={onOpenQuestion}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export function TopicsView({
  subjects,
  topicsIndex,
  examFilter,
  solvedSet,
  onExamFilterChange,
  onToggleSolved,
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
    <div role="tabpanel" aria-labelledby="tab-mode-topic" className="directory-panel">
      <ExamFilterBar
        value={examFilter}
        onChange={onExamFilterChange}
        summaryText={`${topicsIndex.totalPapersAnalyzed} papers · ${topicsIndex.totalQuestionsExtracted} qs`}
      />

      {subjects.map((subj) => {
        const subjectData = topicsIndex.subjects[subj.code];
        if (!subjectData) return null;

        const filtered = sortFilteredTopics(
          subjectData.topics
            .map((t) => filterTopicGroup(t, examFilter))
            .filter((t): t is FilteredTopic => t !== null)
        );

        return (
          <SubjectTopicSection
            key={subj.code}
            subj={subj}
            filtered={filtered}
            totalPapersAnalyzed={subjectData.totalPapersAnalyzed}
            examFilter={examFilter}
            solvedSet={solvedSet}
            copiedKey={copiedKey}
            onToggleSolved={onToggleSolved}
            onCopy={handleCopy}
            onOpenQuestion={onOpenQuestion}
          />
        );
      })}
    </div>
  );
}
