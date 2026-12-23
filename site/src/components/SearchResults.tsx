import type { MouseEvent } from 'react';
import type { SearchHit } from '../types';
import { splitHighlightedParts, type TopicSearchHit } from '../utils/search';
import { formatQuestionMeta } from '../utils/topicFilters';
import { handleCardPointerMove } from '../utils/pointerSheen';

interface HighlightTextProps {
  text: string;
  query: string;
}

function HighlightText({ text, query }: HighlightTextProps) {
  const chunks = splitHighlightedParts(text, query);
  return (
    <>
      {chunks.map((c, idx) =>
        c.match ? (
          <mark key={idx} className="hit-mark">
            {c.text}
          </mark>
        ) : (
          <span key={idx}>{c.text}</span>
        )
      )}
    </>
  );
}

interface SearchResultsProps {
  query: string;
  pageHits: SearchHit[];
  topicHits: TopicSearchHit[];
  copiedId: string | null;
  onCopyText: (e: MouseEvent, id: string, text: string) => void;
  onOpenPageHit: (hit: SearchHit) => void;
  onOpenQuestion: (bundleId: string, pageInPdf: number) => void;
}

export function SearchResults({
  query,
  pageHits,
  topicHits,
  copiedId,
  onCopyText,
  onOpenPageHit,
  onOpenQuestion,
}: SearchResultsProps) {
  const totalCount = topicHits.length + pageHits.length;

  return (
    <section aria-live="polite" aria-label="Search results" className="directory-panel">
      <div>
        <div className="sec-head">
          <h2>Search results</h2>
          <p>
            {topicHits.length} {topicHits.length === 1 ? 'question' : 'questions'} ·{' '}
            {pageHits.length} {pageHits.length === 1 ? 'page' : 'pages'}
          </p>
        </div>

        {totalCount === 0 && (
          <p className="topic-empty">No OCR pages or extracted questions matched "{query.trim()}".</p>
        )}

        {topicHits.length > 0 && (
          <div className="search-group">
            <p className="search-group-label">Extracted topic questions</p>
            <div className="row-list">
              {topicHits.map((hit) => (
                <article
                  key={`tq-${hit.question.id}`}
                  className="hit-row sheen-card"
                  role="button"
                  tabIndex={0}
                  onMouseMove={handleCardPointerMove}
                  onClick={() => onOpenQuestion(hit.question.bundleId, hit.question.pageInPdf)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenQuestion(hit.question.bundleId, hit.question.pageInPdf);
                    }
                  }}
                >
                  <span className="row-code">{hit.question.sourceCode}</span>
                  <div className="row-main">
                    <span className="hit-meta">
                      {hit.topicLabel} · {formatQuestionMeta(hit.question)}
                    </span>
                    <p className="hit-snippet">
                      <HighlightText text={hit.snippet} query={query} />
                    </p>
                  </div>
                  <div className="row-right">
                    <button
                      type="button"
                      className="row-action muted-action"
                      onClick={(e) => onCopyText(e, `tq-${hit.question.id}`, hit.question.text)}
                    >
                      {copiedId === `tq-${hit.question.id}` ? 'copied' : 'copy'}
                    </button>
                    <span className="row-action">open ↗</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {pageHits.length > 0 && (
          <div className="search-group">
            <p className="search-group-label">Full OCR pages &amp; solutions</p>
            <div className="row-list">
              {pageHits.map((hit) => (
                <article
                  key={hit.entry.id}
                  className="hit-row sheen-card"
                  role="button"
                  tabIndex={0}
                  onMouseMove={handleCardPointerMove}
                  onClick={() => onOpenPageHit(hit)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenPageHit(hit);
                    }
                  }}
                >
                  <span className="row-code">{hit.entry.sourceCode}</span>
                  <div className="row-main">
                    <span className="hit-meta">
                      {hit.entry.paperLabel} · page {hit.entry.pageInPdf}
                    </span>
                    <p className="hit-snippet">
                      <HighlightText text={hit.snippet} query={query} />
                    </p>
                  </div>
                  <div className="row-right">
                    <button
                      type="button"
                      className="row-action muted-action"
                      onClick={(e) => onCopyText(e, hit.entry.id, hit.entry.text)}
                    >
                      {copiedId === hit.entry.id ? 'copied' : 'copy'}
                    </button>
                    <span className="row-action">open ↗</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
