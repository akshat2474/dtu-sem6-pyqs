import { useState, type RefObject } from 'react';
import { ArrowUpRight, Check, Copy, MagnifyingGlass } from '@phosphor-icons/react';
import type { SearchHit } from '../types';
import { writeClipboardText } from '../utils/clipboard';

interface SearchPanelProps {
  query: string;
  onQueryChange: (val: string) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  hits: SearchHit[];
  totalIndexPages: number;
  onOpenHit: (hit: SearchHit) => void;
}

export function SearchPanel({
  query,
  onQueryChange,
  inputRef,
  hits,
  totalIndexPages,
  onOpenHit,
}: SearchPanelProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function handleCopyHit(hit: SearchHit) {
    const ok = await writeClipboardText(hit.entry.text);
    if (!ok) return;
    setCopiedId(hit.entry.id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === hit.entry.id ? null : prev));
    }, 1800);
  }

  return (
    <>
      <div className="search-row">
        <div className="search-box">
          <span className="search-icon" aria-hidden="true">
            <MagnifyingGlass size={18} />
          </span>
          <input
            ref={inputRef}
            type="search"
            className="search-input"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={`Search questions across ${totalIndexPages} OCR pages (e.g. Apriori, Fayol, Bayesian, Lagrange)`}
            aria-label="Search OCR text across all papers and solutions"
          />
          <span className="search-kbd">
            {query ? (
              <button type="button" className="clear-btn" onClick={() => onQueryChange('')}>
                clear
              </button>
            ) : (
              <kbd className="keycap">/</kbd>
            )}
          </span>
        </div>
      </div>

      {query.trim().length >= 2 && (
        <div className="search-results" aria-live="polite">
          <div className="search-results-head">
            <span>
              {hits.length > 0
                ? `${hits.length} matching ${hits.length === 1 ? 'page' : 'pages'}`
                : 'No matching OCR text found'}
            </span>
            <span>click open to jump straight to that page</span>
          </div>

          {hits.length > 0 && (
            <div className="hit-list">
              {hits.map((hit) => {
                const isCopied = copiedId === hit.entry.id;
                return (
                  <div key={hit.entry.id} className="hit-row">
                    <div>
                      <div className="hit-meta">
                        <span className="hit-code">{hit.entry.sourceCode}</span>
                        <span>{hit.entry.paperLabel}</span>
                        <span>·</span>
                        <span>page {hit.entry.pageInPdf}</span>
                        {hit.entry.isSolution && <span className="hit-code">solutions</span>}
                      </div>
                      <p className="hit-snippet">{hit.snippet}</p>
                    </div>

                    <div className="hit-actions">
                      <button
                        type="button"
                        className="btn ghost compact"
                        onClick={() => handleCopyHit(hit)}
                        aria-label={`Copy OCR text from ${hit.entry.paperLabel} page ${hit.entry.pageInPdf}`}
                      >
                        {isCopied ? <Check size={14} /> : <Copy size={14} />}
                        <span>{isCopied ? 'copied' : 'copy text'}</span>
                      </button>
                      <button
                        type="button"
                        className="btn compact"
                        onClick={() => onOpenHit(hit)}
                      >
                        <span>open</span>
                        <ArrowUpRight size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </>
  );
}
