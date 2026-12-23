import { useMemo, useRef, useState } from 'react';
import type {
  ArchiveCatalog,
  CombinedBundle,
  IndividualFile,
  OcrPageEntry,
  SearchHit,
} from '../types';
import { buildFileUrl, fileBaseName } from '../utils/format';
import { searchOcrPages } from '../utils/search';
import { writeClipboardText } from '../utils/clipboard';
import { OcrPaneContent } from './OcrPaneContent';

export interface ActiveDoc {
  id: string;
  title: string;
  subtitle: string;
  pdfUrl: string;
  downloadName: string;
  totalPages: number;
  bookmarks: Array<{ label: string; page: number; pageCount: number }>;
  ocrPages: Array<{ pageNumber: number; label: string; text: string }>;
}

interface HeroWorkbenchProps {
  catalog: ArchiveCatalog;
  ocrIndex: OcrPageEntry[];
  activeDoc: ActiveDoc;
  activePage: number;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onSelectBundle: (bundle: CombinedBundle, page?: number) => void;
  onSelectSolution: (sol: IndividualFile, page?: number) => void;
  onSelectHit: (hit: SearchHit) => void;
  onPageChange: (page: number) => void;
  onExpandFullscreen: () => void;
}

export function HeroWorkbench({
  catalog,
  ocrIndex,
  activeDoc,
  activePage,
  searchInputRef,
  onSelectBundle,
  onSelectSolution,
  onSelectHit,
  onPageChange,
  onExpandFullscreen,
}: HeroWorkbenchProps) {
  const [query, setQuery] = useState('');
  const [mobilePane, setMobilePane] = useState<'ocr' | 'pdf'>('ocr');
  const [copyStatus, setCopyStatus] = useState('');
  const timerRef = useRef<number | null>(null);
  const lastMsg = useRef('');

  const hits = useMemo(() => searchOcrPages(ocrIndex, query, 'ALL', 14), [ocrIndex, query]);
  const currentOcr =
    activeDoc.ocrPages.find((p) => p.pageNumber === activePage) ?? activeDoc.ocrPages[0];
  const iframeSrc = `${activeDoc.pdfUrl}#page=${activePage}&navpanes=0&view=FitH`;

  const subjects = catalog.subjects.filter((s) => s.verifiedPaperCount > 0);
  const mgSolution = catalog.files.find((f) => f.category === 'solutions') ?? null;

  async function handleCopy() {
    const ok = await writeClipboardText(currentOcr?.text ?? '');
    if (timerRef.current) window.clearTimeout(timerRef.current);
    let msg = ok ? 'copied' : 'failed';
    if (msg === lastMsg.current) msg += '\u00A0';
    lastMsg.current = msg;
    setCopyStatus(msg);
    timerRef.current = window.setTimeout(() => setCopyStatus(''), 1800);
  }

  return (
    <section className="hero-band">
      <header className="topbar">
        <a href="#top" className="wordmark">
          sem 6 pyqs
        </a>
        <nav className="topbar-nav" aria-label="Primary">
          <a href="#workbench" className="topbar-hide-sm">
            workbench
          </a>
          <a href="#gallery">papers</a>
          <a href="#faq">notes</a>
          <span className="topbar-meta">{catalog.totals.totalVerifiedPdfs} pdfs</span>
        </nav>
      </header>

      <div id="top" className="hero-copy">
        <h1>Sixth semester papers, ready to solve.</h1>
        <p className="hero-sub">
          {catalog.totals.verifiedPapers} verified DTU papers and 93 pages of management solutions —
          grouped strictly by subject code with searchable OCR text and formatted tables.
        </p>
        <div className="hero-actions">
          <a href="#gallery" className="cta-primary">
            Browse all {catalog.totals.combinedBundles} OCR bundles
          </a>
          <a
            href="https://github.com/akshat2474/dtu-sem6-pyqs"
            target="_blank"
            rel="noreferrer"
            className="cta-secondary"
          >
            GitHub repo ↗
          </a>
        </div>
      </div>

      <div id="workbench" className="workbench-shell">
        <div className="workbench-window" aria-label="Live PDF and OCR study workbench">
          <div className="wb-titlebar">
            <div className="wb-lights">
              <span className="traffic-dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className="wb-window-label">{activeDoc.title}</span>
            </div>

            <div className="wb-search-wrap">
              <input
                ref={searchInputRef}
                type="search"
                className="wb-search-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${ocrIndex.length} OCR pages (k-means, Apriori, Fayol, Bayesian)…`}
                aria-label="Search OCR text across all papers"
              />
              {query ? (
                <button type="button" className="wb-clear" onClick={() => setQuery('')}>
                  clear
                </button>
              ) : (
                <kbd className="wb-kbd">/</kbd>
              )}

              {query.trim().length >= 2 && (
                <div className="wb-search-popover" role="region" aria-label="Search matches">
                  {hits.length === 0 ? (
                    <div className="wb-hit" style={{ cursor: 'default' }}>
                      <span className="wb-hit-snippet">No matching OCR text found.</span>
                    </div>
                  ) : (
                    hits.map((hit) => (
                      <button
                        key={hit.entry.id}
                        type="button"
                        className="wb-hit"
                        onClick={() => {
                          onSelectHit(hit);
                          setQuery('');
                        }}
                      >
                        <span className="wb-hit-head">
                          <span>
                            {hit.entry.sourceCode} · {hit.entry.paperLabel}
                          </span>
                          <span>page {hit.entry.pageInPdf}</span>
                        </span>
                        <span className="wb-hit-snippet">{hit.snippet}</span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="wb-titlebar-actions">
              <button
                type="button"
                className="wb-chip-btn wb-mobile-toggle"
                onClick={() => setMobilePane((p) => (p === 'ocr' ? 'pdf' : 'ocr'))}
              >
                {mobilePane === 'ocr' ? 'show pdf' : 'show ocr'}
              </button>
              <a
                className="wb-chip-btn"
                href={activeDoc.pdfUrl}
                download={activeDoc.downloadName}
              >
                pdf ↗
              </a>
              <button type="button" className="wb-chip-btn" onClick={onExpandFullscreen}>
                expand
              </button>
            </div>
          </div>

          <div className="wb-body" data-pane={mobilePane}>
            <aside className="wb-sidebar" aria-label="Subject codes">
              {subjects.map((subj) => {
                const bundles = catalog.bundles.filter((b) => b.subjectCode === subj.code);
                return (
                  <div key={subj.code} className="wb-group">
                    <div className="wb-group-label">
                      <span>{subj.code}</span>
                      <span>{subj.verifiedPaperCount + subj.verifiedSolutionCount}</span>
                    </div>
                    {subj.code === 'MG302n' && mgSolution && (
                      <button
                        type="button"
                        className={`wb-nav-item${activeDoc.id === 'MG302n_SOLUTIONS' ? ' active' : ''}`}
                        onClick={() => onSelectSolution(mgSolution, 1)}
                      >
                        <span>MG301-302 Sol</span>
                        <small>{mgSolution.pageCount}p</small>
                      </button>
                    )}
                    {bundles.map((b) => (
                      <button
                        key={b.bundleId}
                        type="button"
                        className={`wb-nav-item${activeDoc.id === b.bundleId ? ' active' : ''}`}
                        onClick={() => onSelectBundle(b, 1)}
                      >
                        <span>{b.sourceCode}</span>
                        <small>{b.papers.length}</small>
                      </button>
                    ))}
                  </div>
                );
              })}
            </aside>

            <div className="wb-pdf-col">
              {activeDoc.bookmarks.length > 1 && (
                <div className="wb-bookmarks" aria-label="Exam papers in this bundle">
                  {activeDoc.bookmarks.map((bm) => {
                    const isCurrent =
                      activePage >= bm.page && activePage < bm.page + bm.pageCount;
                    return (
                      <button
                        key={`${bm.label}-${bm.page}`}
                        type="button"
                        className={`bm-tab${isCurrent ? ' active' : ''}`}
                        onClick={() => onPageChange(bm.page)}
                      >
                        {bm.label}
                      </button>
                    );
                  })}
                </div>
              )}
              <iframe
                key={iframeSrc}
                title={activeDoc.title}
                src={iframeSrc}
                className="wb-iframe"
              />
            </div>

            <div className="wb-ocr-col">
              <div className="wb-ocr-bar">
                <div className="page-stepper">
                  <button
                    type="button"
                    className="step-btn"
                    disabled={activePage <= 1}
                    onClick={() => onPageChange(Math.max(1, activePage - 1))}
                    aria-label="Previous page"
                  >
                    ←
                  </button>
                  <span>
                    {activePage} / {activeDoc.totalPages}
                  </span>
                  <button
                    type="button"
                    className="step-btn"
                    disabled={activePage >= activeDoc.totalPages}
                    onClick={() => onPageChange(Math.min(activeDoc.totalPages, activePage + 1))}
                    aria-label="Next page"
                  >
                    →
                  </button>
                </div>

                <div className="copy-group">
                  <span className={`copy-status${copyStatus ? ' visible' : ''}`} role="status">
                    {copyStatus}
                  </span>
                  <button type="button" className="wb-chip-btn" onClick={handleCopy}>
                    copy page
                  </button>
                </div>
              </div>

              <OcrPaneContent
                label={currentOcr?.label ?? activeDoc.title}
                text={currentOcr?.text ?? ''}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function buildBundleDoc(
  bundle: CombinedBundle,
  ocrIndex: OcrPageEntry[]
): ActiveDoc {
  const pages = ocrIndex
    .filter((e) => e.bundleId === bundle.bundleId)
    .sort((a, b) => a.pageInPdf - b.pageInPdf)
    .map((e) => ({ pageNumber: e.pageInPdf, label: e.paperLabel, text: e.text }));

  return {
    id: bundle.bundleId,
    title: `${bundle.sourceCode} · ${bundle.papers.length} ${bundle.papers.length === 1 ? 'paper' : 'papers'}`,
    subtitle: `${bundle.subjectCode} · ${bundle.yearRange} · ${bundle.totalPages} pages`,
    pdfUrl: buildFileUrl(bundle.outputRelativePath),
    downloadName: fileBaseName(bundle.outputRelativePath),
    totalPages: bundle.totalPages,
    bookmarks: bundle.papers.map((p) => ({
      label: `${p.year} ${p.monthInfo.split(' ')[0]} · ${p.examType === 'Supplementary' ? 'Supp' : p.examType}`,
      page: p.startPage,
      pageCount: p.pageCount,
    })),
    ocrPages: pages,
  };
}

export function buildSolutionDoc(
  sol: IndividualFile,
  ocrIndex: OcrPageEntry[]
): ActiveDoc {
  const pages = ocrIndex
    .filter((e) => e.isSolution && e.pdfRelativePath === sol.relativePath)
    .sort((a, b) => a.pageInPdf - b.pageInPdf)
    .map((e) => ({ pageNumber: e.pageInPdf, label: e.paperLabel, text: e.text }));

  return {
    id: 'MG302n_SOLUTIONS',
    title: `${sol.sourceCode} · Dedicated PYQ Solutions`,
    subtitle: `${sol.subjectCode} · cutoff till 2023 · ${sol.pageCount} pages`,
    pdfUrl: buildFileUrl(sol.relativePath),
    downloadName: fileBaseName(sol.relativePath),
    totalPages: sol.pageCount,
    bookmarks: [],
    ocrPages: pages,
  };
}
