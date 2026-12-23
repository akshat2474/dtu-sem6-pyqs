import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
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
import { buildFileUrl, fileBaseName } from './utils/format';
import { searchOcrPages, searchTopicQuestions } from './utils/search';
import { writeClipboardText } from './utils/clipboard';
import {
  loadSolvedSet,
  loadTheme,
  saveSolvedSet,
  saveTheme,
  type ThemeMode,
} from './utils/storage';
import { ReaderDialog, type ActiveDoc } from './components/ReaderDialog';
import { TopicsView } from './components/TopicsView';
import { CodeDirectory } from './components/CodeDirectory';
import { SearchResults } from './components/SearchResults';
import { SlidingTabs } from './components/SlidingTabs';
import { FloatingDock } from './components/FloatingDock';

const DSPACE_URL = 'http://14.139.251.106:8080/jspui/handle/repository/21382';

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

function getRailBadge(
  subjectCode: string,
  viewMode: ViewMode,
  catalog: ArchiveCatalog,
  topicsIndex: TopicsIndex | null,
  solvedSet: Set<string>
): string {
  if (viewMode === 'topic' && topicsIndex?.subjects[subjectCode]) {
    const topics = topicsIndex.subjects[subjectCode].topics;
    const done = topics.filter((t) => solvedSet.has(`topic:${subjectCode}:${t.topicId}`)).length;
    return done > 0 ? `${done}/${topics.length}` : String(topics.length);
  }
  const papers = catalog.files.filter((f) => f.subjectCode === subjectCode && f.category !== 'solutions');
  const done = papers.filter((f) => solvedSet.has(`paper:${f.relativePath}`)).length;
  if (done > 0) return `${done}/${papers.length}`;
  const subj = catalog.subjects.find((s) => s.code === subjectCode);
  return String((subj?.verifiedPaperCount ?? 0) + (subj?.verifiedSolutionCount ?? 0));
}

export function App() {
  const [catalog, setCatalog] = useState<ArchiveCatalog | null>(null);
  const [ocrIndex, setOcrIndex] = useState<OcrPageEntry[]>([]);
  const [topicsIndex, setTopicsIndex] = useState<TopicsIndex | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('code');
  const [examFilter, setExamFilter] = useState<ExamFilter>('ALL');
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [solvedSet, setSolvedSet] = useState<Set<string>>(() => loadSolvedSet());
  const [activeRail, setActiveRail] = useState('CS304n');
  const [showDock, setShowDock] = useState(false);
  const [modalDoc, setModalDoc] = useState<ActiveDoc | null>(null);
  const [modalPage, setModalPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedDspace, setCopiedDspace] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme === 'light' ? 'light' : '';
    saveTheme(theme);
  }, [theme]);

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

  const focusSearch = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => {
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    }, 120);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (modalDoc) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        focusSearch();
        return;
      }
      if (e.key === '/') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalDoc, focusSearch]);

  useEffect(() => {
    const header = headerRef.current;
    if (!header || !catalog) return;
    const obs = new IntersectionObserver(
      ([entry]) => setShowDock(!entry.isIntersecting),
      { threshold: 0.05 }
    );
    obs.observe(header);
    return () => obs.disconnect();
  }, [catalog]);

  useEffect(() => {
    if (!catalog || query.trim().length >= 2) return;
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-subject-section]'));
    if (sections.length === 0) return;

    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const topId = visible[0]?.target.getAttribute('data-subject-section');
        if (topId) setActiveRail(topId);
      },
      { rootMargin: '-18% 0px -65% 0px', threshold: 0 }
    );
    sections.forEach((sec) => obs.observe(sec));
    return () => obs.disconnect();
  }, [catalog, viewMode, query]);

  const pageHits = useMemo(() => searchOcrPages(ocrIndex, query, 'ALL', 24), [ocrIndex, query]);
  const topicHits = useMemo(() => searchTopicQuestions(topicsIndex, query, 14), [topicsIndex, query]);

  const toggleSolved = useCallback((key: string) => {
    setSolvedSet((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      saveSolvedSet(next);
      return next;
    });
  }, []);

  const handleModeChange = useCallback((next: ViewMode) => {
    setViewMode(next);
    setQuery('');
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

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

  const openPageHit = useCallback(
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

  async function copyHitText(e: MouseEvent, id: string, text: string) {
    e.stopPropagation();
    const ok = await writeClipboardText(text);
    if (!ok) return;
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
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
  const totalSolved = solvedSet.size;

  return (
    <>
      <FloatingDock
        visible={showDock && !modalDoc}
        activeSubject={activeRail}
        viewMode={viewMode}
        theme={theme}
        onModeChange={handleModeChange}
        onSearchClick={focusSearch}
        onThemeToggle={toggleTheme}
      />

      <header ref={headerRef} className="sky-header">
        <div className="shell">
          <div className="topbar">
            <a href="#top" className="wordmark">
              sem 6 pyqs
            </a>
            <div className="topbar-meta">
              <span className="topbar-hide-sm">dtu cs · 2016–2026</span>
              <button
                type="button"
                className="theme-toggle-btn"
                onClick={toggleTheme}
                aria-label={
                  theme === 'dark'
                    ? 'Switch to Archival Paper light mode'
                    : 'Switch to Slate Mist dark mode'
                }
              >
                {theme === 'dark' ? 'paper mode' : 'slate mode'}
              </button>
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
              code with topic-wise exam filters, selectable OCR tables, and{' '}
              {catalog.totals.verifiedSolutions} management solutions set.
            </p>

            <div className="search-bar">
              <input
                ref={searchInputRef}
                type="search"
                className="search-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && query) {
                    e.preventDefault();
                    setQuery('');
                  }
                }}
                placeholder={`Search ${ocrIndex.length} OCR pages & ${topicsIndex?.totalQuestionsExtracted ?? 499} questions…`}
                aria-label="Search OCR pages and extracted topic questions"
              />
              <span className="search-shortcut">
                {query ? (
                  <button type="button" className="clear-btn" onClick={() => setQuery('')}>
                    esc
                  </button>
                ) : (
                  <kbd className="keycap">⌘K</kbd>
                )}
              </span>
            </div>

            <SlidingTabs value={viewMode} onChange={handleModeChange} idPrefix="tab-mode" />
          </div>

          <dl className="telemetry-strip" aria-label="Archive telemetry">
            <div className="telemetry-cell">
              <dt>papers</dt>
              <dd>{catalog.totals.verifiedPapers}</dd>
            </div>
            <div className="telemetry-cell">
              <dt>questions</dt>
              <dd>{topicsIndex?.totalQuestionsExtracted ?? '—'}</dd>
            </div>
            <div className="telemetry-cell">
              <dt>ocr pages</dt>
              <dd>{catalog.totals.totalOcrPages}</dd>
            </div>
            <div className="telemetry-cell">
              <dt>checked</dt>
              <dd>{totalSolved}</dd>
            </div>
          </dl>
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
                <small>{getRailBadge(s.code, viewMode, catalog, topicsIndex, solvedSet)}</small>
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
            <button
              type="button"
              className="rail-link rail-top-btn"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            >
              <span>top</span>
              <small>↑</small>
            </button>
          </aside>

          <main className="directory">
            {isSearching ? (
              <SearchResults
                query={query}
                pageHits={pageHits}
                topicHits={topicHits}
                copiedId={copiedId}
                onCopyText={copyHitText}
                onOpenPageHit={openPageHit}
                onOpenQuestion={openQuestion}
              />
            ) : viewMode === 'topic' ? (
              <TopicsView
                subjects={subjects}
                topicsIndex={topicsIndex}
                examFilter={examFilter}
                solvedSet={solvedSet}
                onExamFilterChange={setExamFilter}
                onToggleSolved={toggleSolved}
                onOpenQuestion={openQuestion}
              />
            ) : (
              <CodeDirectory
                catalog={catalog}
                subjects={subjects}
                examFilter={examFilter}
                solvedSet={solvedSet}
                copiedDspace={copiedDspace}
                onExamFilterChange={setExamFilter}
                onToggleSolved={toggleSolved}
                onOpenBundle={openBundle}
                onOpenSolution={openSolution}
                onOpenFile={openFile}
                onCopyDspace={copyDspace}
              />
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
