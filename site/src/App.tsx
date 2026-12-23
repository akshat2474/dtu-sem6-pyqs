import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent } from 'react';
import type {
  ArchiveCatalog,
  CombinedBundle,
  ExamFilter,
  IndividualFile,
  OcrPageEntry,
  SearchHit,
  TopicsIndex,
  ViewMode,
} from './types';
import { buildFileUrl, fileBaseName, formatBytes, formatExamType } from './utils/format';
import { searchOcrPages } from './utils/search';
import { writeClipboardText } from './utils/clipboard';
import { ReaderDialog, type ActiveDoc } from './components/ReaderDialog';
import { TopicsView } from './components/TopicsView';

const DSPACE_URL = 'http://14.139.251.106:8080/jspui/handle/repository/21382';

function stopProp(e: MouseEvent) {
  e.stopPropagation();
}

function summarizeExams(bundle: CombinedBundle): string {
  const preview = bundle.papers
    .slice(0, 4)
    .map((p) => `${p.year} ${formatExamType(p.examType)}`)
    .join(' · ');
  const extra = bundle.papers.length - 4;
  return extra > 0 ? `${preview} · +${extra} more` : preview;
}

function buildBundleDoc(bundle: CombinedBundle, ocrIndex: OcrPageEntry[]): ActiveDoc {
  const pages = ocrIndex
    .filter((e) => e.bundleId === bundle.bundleId)
    .sort((a, b) => a.pageInPdf - b.pageInPdf)
    .map((e) => ({ pageNumber: e.pageInPdf, label: e.paperLabel, text: e.text }));

  return {
    id: bundle.bundleId,
    title: `${bundle.sourceCode} · Combined OCR PDF`,
    subtitle: `${bundle.subjectCode} · ${bundle.papers.length} ${bundle.papers.length === 1 ? 'paper' : 'papers'} · ${bundle.totalPages} pages`,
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

function buildSolutionDoc(sol: IndividualFile, ocrIndex: OcrPageEntry[]): ActiveDoc {
  const pages = ocrIndex
    .filter((e) => e.isSolution && e.pdfRelativePath === sol.relativePath)
    .sort((a, b) => a.pageInPdf - b.pageInPdf)
    .map((e) => ({ pageNumber: e.pageInPdf, label: e.paperLabel, text: e.text }));

  return {
    id: 'MG302n_SOLUTIONS',
    title: `${sol.sourceCode} · Dedicated PYQ Solutions`,
    subtitle: `${sol.subjectCode} · till 2023 · ${sol.pageCount} pages`,
    pdfUrl: buildFileUrl(sol.relativePath),
    downloadName: fileBaseName(sol.relativePath),
    totalPages: sol.pageCount,
    bookmarks: [],
    ocrPages: pages,
  };
}

export function App() {
  const [catalog, setCatalog] = useState<ArchiveCatalog | null>(null);
  const [ocrIndex, setOcrIndex] = useState<OcrPageEntry[]>([]);
  const [topicsIndex, setTopicsIndex] = useState<TopicsIndex | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('code');
  const [examFilter, setExamFilter] = useState<ExamFilter>('ALL');
  const [activeRail, setActiveRail] = useState('CS304n');
  const [modalDoc, setModalDoc] = useState<ActiveDoc | null>(null);
  const [modalPage, setModalPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedDspace, setCopiedDspace] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    Promise.all([
      fetch('/data/catalog.json').then((r) => {
        if (!r.ok) throw new Error(`Catalog HTTP ${r.status}`);
        return r.json();
      }),
      fetch('/data/ocr-index.json').then((r) => {
        if (!r.ok) throw new Error(`OCR Index HTTP ${r.status}`);
        return r.json();
      }),
      fetch('/data/topics-index.json').then((r) => {
        if (!r.ok) throw new Error(`Topics Index HTTP ${r.status}`);
        return r.json();
      }),
    ])
      .then(([cat, idx, topics]: [ArchiveCatalog, OcrPageEntry[], TopicsIndex]) => {
        setCatalog(cat);
        setOcrIndex(idx);
        setTopicsIndex(topics);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || modalDoc) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      e.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalDoc]);

  const hits = useMemo(() => searchOcrPages(ocrIndex, query, 'ALL', 30), [ocrIndex, query]);

  const openBundle = useCallback(
    (bundle: CombinedBundle, page = 1) => {
      setModalDoc(buildBundleDoc(bundle, ocrIndex));
      setModalPage(page);
    },
    [ocrIndex]
  );

  const openSolution = useCallback(
    (sol: IndividualFile, page = 1) => {
      setModalDoc(buildSolutionDoc(sol, ocrIndex));
      setModalPage(page);
    },
    [ocrIndex]
  );

  const openFile = useCallback(
    (file: IndividualFile) => {
      if (!catalog) return;
      const bundle = catalog.bundles.find((b) => b.bundleId === file.bundleId);
      if (bundle) openBundle(bundle, file.startPageInBundle ?? 1);
    },
    [catalog, openBundle]
  );

  const openQuestion = useCallback(
    (bundleId: string, pageInPdf: number) => {
      if (!catalog) return;
      const bundle = catalog.bundles.find((b) => b.bundleId === bundleId);
      if (bundle) openBundle(bundle, pageInPdf);
    },
    [catalog, openBundle]
  );

  function handleModeKeyDown(e: ReactKeyboardEvent<HTMLDivElement>) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const next: ViewMode = viewMode === 'code' ? 'topic' : 'code';
    setViewMode(next);
    setQuery('');
    const targetId = next === 'code' ? 'tab-mode-code' : 'tab-mode-topic';
    document.getElementById(targetId)?.focus();
  }

  const openHit = useCallback(
    (hit: SearchHit) => {
      if (!catalog) return;
      if (hit.entry.isSolution) {
        const sol = catalog.files.find((f) => f.relativePath === hit.entry.pdfRelativePath);
        if (sol) openSolution(sol, hit.entry.pageInPdf);
        return;
      }
      const bundle = catalog.bundles.find((b) => b.bundleId === hit.entry.bundleId);
      if (bundle) openBundle(bundle, hit.entry.pageInPdf);
    },
    [catalog, openBundle, openSolution]
  );

  async function copyHitText(e: MouseEvent, hit: SearchHit) {
    e.stopPropagation();
    const ok = await writeClipboardText(hit.entry.text);
    if (!ok) return;
    setCopiedId(hit.entry.id);
    window.setTimeout(() => setCopiedId((prev) => (prev === hit.entry.id ? null : prev)), 1800);
  }

  async function copyDspace() {
    const ok = await writeClipboardText(DSPACE_URL);
    if (!ok) return;
    setCopiedDspace(true);
    window.setTimeout(() => setCopiedDspace(false), 1800);
  }

  if (error) {
    return (
      <main className="archive-shell">
        <h1>Unable to load archive</h1>
        <p>{error}</p>
      </main>
    );
  }

  if (!catalog) {
    return (
      <main className="archive-shell">
        <p className="mono" style={{ color: 'var(--faint)' }}>
          loading 86 verified pdfs…
        </p>
      </main>
    );
  }

  const subjects = catalog.subjects.filter((s) => s.verifiedPaperCount > 0);
  const isSearching = query.trim().length >= 2;

  return (
    <>
      <header className="sky-header">
        <div className="shell">
          <div className="topbar">
            <a href="#top" className="wordmark">
              sem 6 pyqs
            </a>
            <div className="topbar-meta">
              <span>pdfs [ {catalog.totals.totalVerifiedPdfs} ]</span>
              <span className="topbar-hide-sm">ocr [ {catalog.totals.totalOcrPages} pp ]</span>
              <a
                href="https://github.com/akshat2474/dtu-sem6-pyqs"
                target="_blank"
                rel="noreferrer"
              >
                github ↗
              </a>
            </div>
          </div>

          <div id="top" className="hero-block">
            <h1>Sixth semester pyqs</h1>
            <p className="hero-sub">
              DTU B.Tech CS · {catalog.totals.verifiedPapers} verified papers bundled by subject
              code with selectable OCR tables and {catalog.totals.verifiedSolutions} management
              solutions set.
            </p>

            <div className="search-bar">
              <input
                ref={searchInputRef}
                type="search"
                className="search-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${ocrIndex.length} OCR pages (k-means, Apriori, Fayol, Bayesian)…`}
                aria-label="Search OCR text across all papers and solutions"
              />
              <span className="search-shortcut">
                {query ? (
                  <button type="button" className="clear-btn" onClick={() => setQuery('')}>
                    clear
                  </button>
                ) : (
                  <kbd className="keycap">/</kbd>
                )}
              </span>
            </div>

            <div
              className="mode-tabs"
              role="tablist"
              aria-label="Browse archive mode"
              onKeyDown={handleModeKeyDown}
            >
              <button
                id="tab-mode-code"
                type="button"
                role="tab"
                className="mode-tab"
                aria-selected={viewMode === 'code'}
                tabIndex={viewMode === 'code' ? 0 : -1}
                onClick={() => {
                  setViewMode('code');
                  setQuery('');
                }}
              >
                By code
              </button>
              <button
                id="tab-mode-topic"
                type="button"
                role="tab"
                className="mode-tab"
                aria-selected={viewMode === 'topic'}
                tabIndex={viewMode === 'topic' ? 0 : -1}
                onClick={() => {
                  setViewMode('topic');
                  setQuery('');
                }}
              >
                By topic
              </button>
            </div>
          </div>
        </div>
      </header>

      <div id="workbench" className="archive-shell">
        <div className="directory-layout">
          <aside className="rail" aria-label="Subjects">
            {subjects.map((s) => (
              <a
                key={s.code}
                href={`#${s.code}`}
                className={`rail-link${activeRail === s.code ? ' active' : ''}`}
                onClick={() => {
                  setQuery('');
                  setActiveRail(s.code);
                }}
              >
                <span>{s.code}</span>
                <small>{s.verifiedPaperCount + s.verifiedSolutionCount}</small>
              </a>
            ))}
            <div className="rail-divider" aria-hidden="true" />
            <a
              href="#missing"
              className={`rail-link${activeRail === 'missing' ? ' active' : ''}`}
              onClick={() => {
                setQuery('');
                setViewMode('code');
                setActiveRail('missing');
              }}
            >
              <span>Missing</span>
              <small>2</small>
            </a>
          </aside>

          <main className="directory">
            {isSearching ? (
              <section aria-live="polite" aria-label="Search results">
                <div className="sec-head">
                  <h2>Search results</h2>
                  <p>
                    {hits.length} matching {hits.length === 1 ? 'page' : 'pages'}
                  </p>
                </div>
                {hits.length === 0 ? (
                  <p style={{ color: 'var(--muted)' }}>
                    No OCR text matched "{query.trim()}".
                  </p>
                ) : (
                  <div className="row-list">
                    {hits.map((hit) => (
                      <article
                        key={hit.entry.id}
                        className="hit-row"
                        role="button"
                        tabIndex={0}
                        onClick={() => openHit(hit)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openHit(hit);
                          }
                        }}
                      >
                        <span className="row-code">{hit.entry.sourceCode}</span>
                        <div className="row-main">
                          <span className="hit-meta">
                            {hit.entry.paperLabel} · page {hit.entry.pageInPdf}
                          </span>
                          <p className="hit-snippet">{hit.snippet}</p>
                        </div>
                        <div className="row-right">
                          <button
                            type="button"
                            className="row-action muted-action"
                            onClick={(e) => copyHitText(e, hit)}
                          >
                            {copiedId === hit.entry.id ? 'copied' : 'copy'}
                          </button>
                          <span className="row-action">open ↗</span>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            ) : viewMode === 'topic' ? (
              <div role="tabpanel" aria-labelledby="tab-mode-topic" className="directory-panel">
                <TopicsView
                  subjects={subjects}
                  topicsIndex={topicsIndex}
                  examFilter={examFilter}
                  onExamFilterChange={setExamFilter}
                  onOpenQuestion={openQuestion}
                />
              </div>
            ) : (
              <div role="tabpanel" aria-labelledby="tab-mode-code" className="directory-panel">
                {subjects.map((subj) => {
                  const bundles = catalog.bundles.filter((b) => b.subjectCode === subj.code);
                  const sols = catalog.files.filter(
                    (f) => f.subjectCode === subj.code && f.category === 'solutions'
                  );
                  const papers = catalog.files.filter(
                    (f) => f.subjectCode === subj.code && f.category !== 'solutions'
                  );

                  return (
                    <section key={subj.code} id={subj.code} className="subject-block">
                      <div className="sec-head">
                        <h2>{subj.shortName}</h2>
                        <p>
                          {subj.code} · {bundles.length}{' '}
                          {bundles.length === 1 ? 'bundle' : 'bundles'}
                        </p>
                      </div>

                      <div className="row-list">
                        {sols.map((sol) => (
                          <article
                            key={sol.relativePath}
                            className="paper-row solution-row"
                            role="button"
                            tabIndex={0}
                            onClick={() => openSolution(sol, 1)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                openSolution(sol, 1);
                              }
                            }}
                          >
                            <img
                              className="mini-sheet"
                              src="/thumbs/MG302n_SOLUTIONS.jpg"
                              alt=""
                              loading="lazy"
                            />
                            <span className="row-code">{sol.sourceCode}</span>
                            <div className="row-main">
                              <span className="row-title">Dedicated PYQ Solutions (till 2023)</span>
                              <span className="row-desc">
                                Unit-wise solved answer bank · native searchable text
                              </span>
                            </div>
                            <div className="row-right">
                              <span>
                                {sol.pageCount} pp · {formatBytes(sol.sizeBytes)}
                              </span>
                              <a
                                className="row-action"
                                href={buildFileUrl(sol.relativePath)}
                                download={fileBaseName(sol.relativePath)}
                                onClick={stopProp}
                              >
                                pdf ↗
                              </a>
                            </div>
                          </article>
                        ))}

                        {bundles.map((bundle) => (
                          <article
                            key={bundle.bundleId}
                            className="paper-row"
                            role="button"
                            tabIndex={0}
                            onClick={() => openBundle(bundle, 1)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                openBundle(bundle, 1);
                              }
                            }}
                          >
                            <img
                              className="mini-sheet"
                              src={`/thumbs/${bundle.bundleId}.jpg`}
                              alt=""
                              loading="lazy"
                            />
                            <span className="row-code">{bundle.sourceCode}</span>
                            <div className="row-main">
                              <span className="row-title">
                                {bundle.papers.length}{' '}
                                {bundle.papers.length === 1 ? 'paper' : 'papers'} ({bundle.yearRange})
                                {bundle.isRelated ? ' · related' : ''}
                              </span>
                              <span className="row-desc">{summarizeExams(bundle)}</span>
                            </div>
                            <div className="row-right">
                              <span>
                                {bundle.totalPages} pp · {formatBytes(bundle.sizeBytes)}
                              </span>
                              <a
                                className="row-action"
                                href={buildFileUrl(bundle.outputRelativePath)}
                                download={fileBaseName(bundle.outputRelativePath)}
                                onClick={stopProp}
                              >
                                pdf ↗
                              </a>
                            </div>
                          </article>
                        ))}
                      </div>

                      {papers.length > 0 && (
                        <details className="indiv-details">
                          <summary>Individual papers ({papers.length})</summary>
                          <div className="indiv-table">
                            {papers.map((file) => (
                              <div key={file.relativePath} className="indiv-row">
                                <span className="row-code">{file.sourceCode}</span>
                                <span>
                                  {file.year} · {file.monthInfo} · {formatExamType(file.examType)}{' '}
                                  <span
                                    className="mono"
                                    style={{ color: 'var(--faint)', fontSize: '12px' }}
                                  >
                                    ({file.pageCount} pp)
                                  </span>
                                </span>
                                <div className="indiv-actions">
                                  <button
                                    type="button"
                                    className="row-action"
                                    onClick={() => openFile(file)}
                                  >
                                    open ocr
                                  </button>
                                  <a
                                    className="row-action muted-action"
                                    href={file.driveViewUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    source ↗
                                  </a>
                                </div>
                              </div>
                            ))}
                          </div>
                        </details>
                      )}
                    </section>
                  );
                })}

                <section id="missing" className="subject-block">
                  <div className="sec-head">
                    <h2>Missing &amp; DSpace</h2>
                    <p>2 subjects absent</p>
                  </div>
                  <div className="row-list">
                    <article className="paper-row note-row">
                      <span className="row-code">CS302a</span>
                      <div className="row-main">
                        <span className="row-title">LLMs &amp; Prompt Engineering</span>
                        <span className="row-desc">
                          Not in public DTU archives yet (CO302 Compiler Design and CS302 Network
                          Security excluded).
                        </span>
                      </div>
                      <div className="row-right">
                        <span>absent</span>
                      </div>
                    </article>

                    <article className="paper-row note-row">
                      <span className="row-code">MOOC306</span>
                      <div className="row-main">
                        <span className="row-title">MOOC Course</span>
                        <span className="row-desc">Evaluated via SWAYAM / NPTEL, no DTU PYQs.</span>
                      </div>
                      <div className="row-right">
                        <a
                          className="row-action"
                          href="https://swayam-quiz.vercel.app/"
                          target="_blank"
                          rel="noreferrer"
                        >
                          swayam ↗
                        </a>
                      </div>
                    </article>

                    <article className="paper-row note-row">
                      <span className="row-code">DSpace</span>
                      <div className="row-main">
                        <span className="row-title">DTU Library Exam Papers</span>
                        <span className="row-desc">
                          Official year-wise repository for newer 2024–2026 uploads (open in desktop
                          browser).
                        </span>
                      </div>
                      <div className="row-right">
                        <button
                          type="button"
                          className="row-action muted-action"
                          onClick={copyDspace}
                        >
                          {copiedDspace ? 'copied' : 'copy url'}
                        </button>
                        <a className="row-action" href={DSPACE_URL} target="_blank" rel="noreferrer">
                          open ↗
                        </a>
                      </div>
                    </article>
                  </div>
                </section>
              </div>
            )}
          </main>
        </div>

        <footer className="foot">
          <span>
            dtu b.tech cs · {catalog.totals.combinedBundles} per-code ocr pdfs ·{' '}
            {catalog.totals.excludedMislabeled} mislabeled 2010 scans excluded
          </span>
          <div className="foot-links">
            <a href="https://dtech2021.vercel.app/" target="_blank" rel="noreferrer">
              dtech2021
            </a>
            <a href={DSPACE_URL} target="_blank" rel="noreferrer">
              dspace
            </a>
            <a
              href="https://github.com/akshat2474/dtu-sem6-pyqs"
              target="_blank"
              rel="noreferrer"
            >
              github
            </a>
          </div>
        </footer>
      </div>

      <ReaderDialog doc={modalDoc} initialPage={modalPage} onClose={() => setModalDoc(null)} />
    </>
  );
}
