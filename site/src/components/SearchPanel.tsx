import { useState, type MouseEvent } from 'react';
import type { SearchHit } from '../types';
import { writeClipboardText } from '../utils/clipboard';

interface SearchResultsProps {
  query: string;
  hits: SearchHit[];
  onOpenHit: (hit: SearchHit) => void;
}

export function SearchResults({ query, hits, onOpenHit }: SearchResultsProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (query.trim().length < 2) return null;

  async function handleCopy(e: MouseEvent, hit: SearchHit) {
    e.stopPropagation();
    const ok = await writeClipboardText(hit.entry.text);
    if (!ok) return;
    setCopiedId(hit.entry.id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === hit.entry.id ? null : prev));
    }, 1800);
  }

  return (
    <section className="search-section" aria-live="polite" aria-label="Search results">
      <div className="section-heading">
        <h2>Search results</h2>
        <p>
          {hits.length} matching {hits.length === 1 ? 'page' : 'pages'}
        </p>
      </div>

      {hits.length === 0 ? (
        <p className="hero-lede" style={{ marginTop: 0 }}>
          No OCR text matched "{query.trim()}". Try a topic keyword like Apriori, Fayol, Bayesian,
          Lagrange, or a subject code.
        </p>
      ) : (
        <div className="row-list">
          {hits.map((hit) => {
            const isCopied = copiedId === hit.entry.id;
            return (
              <article
                key={hit.entry.id}
                className="hit-row"
                role="button"
                tabIndex={0}
                onClick={() => onOpenHit(hit)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenHit(hit);
                  }
                }}
              >
                <span className="row-code">{hit.entry.sourceCode}</span>
                <div className="row-main">
                  <span className="hit-sub">
                    {hit.entry.paperLabel} · page {hit.entry.pageInPdf}
                  </span>
                  <p className="hit-snippet">{hit.snippet}</p>
                </div>
                <div className="row-right">
                  <button
                    type="button"
                    className="row-action muted-action"
                    onClick={(e) => handleCopy(e, hit)}
                  >
                    {isCopied ? 'copied' : 'copy'}
                  </button>
                  <span className="row-action">open ↗</span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
