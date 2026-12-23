import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ArchiveCatalog,
  CombinedBundle,
  IndividualFile,
  OcrPageEntry,
  ReaderTarget,
  SearchHit,
} from './types';
import { buildFileUrl, fileBaseName } from './utils/format';
import { searchOcrPages } from './utils/search';
import { DirectorySection } from './components/DirectorySection';
import { MissingSection } from './components/MissingSection';
import { SearchResults } from './components/SearchPanel';
import { ReaderDialog } from './components/ReaderDialog';

type ThemeMode = 'dark' | 'paper';

export function App() {
  const [catalog, setCatalog] = useState<ArchiveCatalog | null>(null);
  const [ocrIndex, setOcrIndex] = useState<OcrPageEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [activeRail, setActiveRail] = useState('CS304n');
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = window.localStorage.getItem('pyqs-theme');
    return saved === 'paper' ? 'paper' : 'dark';
  });
  const [readerTarget, setReaderTarget] = useState<ReaderTarget | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme === 'paper' ? 'paper' : '';
    window.localStorage.setItem('pyqs-theme', theme);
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
    ])
      .then(([cat, idx]: [ArchiveCatalog, OcrPageEntry[]]) => {
        setCatalog(cat);
        setOcrIndex(idx);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || readerTarget) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      e.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [readerTarget]);

  const searchHits = useMemo(() => searchOcrPages(ocrIndex, query, 'ALL', 30), [ocrIndex, query]);

  const openBundleReader = useCallback(
    (bundle: CombinedBundle, startPage = 1) => {
      const pages = ocrIndex
        .filter((e) => e.bundleId === bundle.bundleId)
        .sort((a, b) => a.pageInPdf - b.pageInPdf)
        .map((e) => ({ pageNumber: e.pageInPdf, label: e.paperLabel, text: e.text }));

      setReaderTarget({
        title: `${bundle.sourceCode} · Combined OCR PDF`,
        subtitle: `${bundle.subjectCode} · ${bundle.papers.length} ${bundle.papers.length === 1 ? 'paper' : 'papers'} · ${bundle.totalPages} pages`,
        subjectCode: bundle.subjectCode,
        sourceCode: bundle.sourceCode,
        pdfUrl: buildFileUrl(bundle.outputRelativePath),
        downloadName: fileBaseName(bundle.outputRelativePath),
        initialPage: startPage,
        totalPages: bundle.totalPages,
        bookmarks: bundle.papers.map((p) => ({
          label: `${p.year} ${p.monthInfo.split(' ')[0]} · ${p.examType === 'Supplementary' ? 'Supp' : p.examType}`,
          page: p.startPage,
          pageCount: p.pageCount,
        })),
        ocrPages: pages,
      });
    },
    [ocrIndex]
  );

  const openSolutionReader = useCallback(
    (sol: IndividualFile, initialPage = 1) => {
      const pages = ocrIndex
        .filter((e) => e.isSolution && e.pdfRelativePath === sol.relativePath)
        .sort((a, b) => a.pageInPdf - b.pageInPdf)
        .map((e) => ({ pageNumber: e.pageInPdf, label: e.paperLabel, text: e.text }));

      setReaderTarget({
        title: `${sol.sourceCode} · Dedicated PYQ Solutions`,
        subtitle: `${sol.subjectCode} · cutoff till 2023 · ${sol.pageCount} pages`,
        subjectCode: sol.subjectCode,
        sourceCode: sol.sourceCode,
        pdfUrl: buildFileUrl(sol.relativePath),
        downloadName: fileBaseName(sol.relativePath),
        initialPage,
        totalPages: sol.pageCount,
        bookmarks: [],
        ocrPages: pages,
      });
    },
    [ocrIndex]
  );

  const openFileViaBundle = useCallback(
    (file: IndividualFile) => {
      if (!catalog) return;
      const bundle = catalog.bundles.find((b) => b.bundleId === file.bundleId);
      if (bundle) openBundleReader(bundle, file.startPageInBundle ?? 1);
    },
    [catalog, openBundleReader]
  );

  const openSearchHit = useCallback(
    (hit: SearchHit) => {
      if (!catalog) return;
      if (hit.entry.isSolution) {
        const sol = catalog.files.find((f) => f.relativePath === hit.entry.pdfRelativePath);
        if (sol) openSolutionReader(sol, hit.entry.pageInPdf);
        return;
      }
      const bundle = catalog.bundles.find((b) => b.bundleId === hit.entry.bundleId);
      if (bundle) openBundleReader(bundle, hit.entry.pageInPdf);
    },
    [catalog, openBundleReader, openSolutionReader]
  );

  if (error) {
    return (
      <main className="site-shell">
        <h1>Unable to load exam catalog</h1>
        <p className="hero-lede">{error}</p>
      </main>
    );
  }

  if (!catalog) {
    return (
      <main className="site-shell">
        <p className="mono" style={{ color: 'var(--faint)' }}>
          loading 86 verified pdfs…
        </p>
      </main>
    );
  }

  const availableSubjects = catalog.subjects.filter((s) => s.verifiedPaperCount > 0);
  const isSearching = query.trim().length >= 2;

  return (
    <div className="site-shell">
      <header className="topbar">
        <div className="topbar-left">
          <span>dtu · b.tech cs · sem 6</span>
        </div>
        <div className="topbar-right">
          <span>pdfs [ {catalog.totals.totalVerifiedPdfs} ]</span>
          <span className="topbar-hide-sm">ocr [ {catalog.totals.totalOcrPages} pp ]</span>
          <a className="topbar-link topbar-hide-sm" href="#missing">
            missing
          </a>
          <button
            type="button"
            className="theme-toggle"
            onClick={() => setTheme((t) => (t === 'dark' ? 'paper' : 'dark'))}
          >
            theme: {theme}
          </button>
        </div>
      </header>

      <section className="hero" aria-labelledby="hero-title">
        <p className="eyebrow">even semester · may 2027</p>
        <h1 id="hero-title">sem 6 pyqs</h1>
        <p className="hero-lede">
          A quiet, OCR-searchable archive of DTU 6th semester papers bundled strictly by subject
          code, with copyable question text and dedicated management solutions.
        </p>

        <div className="search-bar">
          <input
            ref={searchInputRef}
            type="search"
            className="search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${ocrIndex.length} OCR pages (Apriori, Bayesian, Fayol, Lagrange)…`}
            aria-label="Search OCR text across all papers and solutions"
          />
          <span className="search-shortcut">
            {query ? (
              <button
                type="button"
                className="clear-text-btn"
                onClick={() => setQuery('')}
              >
                clear
              </button>
            ) : (
              <kbd className="keycap">/</kbd>
            )}
          </span>
        </div>
      </section>

      <div id="directory" className="directory-layout">
        <aside className="category-rail" aria-label="Subjects">
          {availableSubjects.map((s) => (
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
              setActiveRail('missing');
            }}
          >
            <span>Missing</span>
            <small>2</small>
          </a>
        </aside>

        <main className="directory">
          {isSearching ? (
            <SearchResults query={query} hits={searchHits} onOpenHit={openSearchHit} />
          ) : (
            <>
              {availableSubjects.map((subj) => (
                <DirectorySection
                  key={subj.code}
                  subject={subj}
                  bundles={catalog.bundles.filter((b) => b.subjectCode === subj.code)}
                  files={catalog.files.filter((f) => f.subjectCode === subj.code)}
                  onOpenBundle={openBundleReader}
                  onOpenFile={openFileViaBundle}
                  onOpenSolution={openSolutionReader}
                />
              ))}
              <MissingSection catalog={catalog} />
            </>
          )}
        </main>
      </div>

      <footer className="foot">
        <span>
          dtu b.tech cs · {catalog.totals.combinedBundles} per-code ocr bundles ·{' '}
          {catalog.totals.verifiedSolutions} dedicated solution pdf
        </span>
        <div className="foot-links">
          <a href="https://dtech2021.vercel.app/" target="_blank" rel="noreferrer">
            dtech2021
          </a>
          <a
            href="http://14.139.251.106:8080/jspui/handle/repository/21382"
            target="_blank"
            rel="noreferrer"
          >
            dtu dspace
          </a>
          <a href="https://swayam-quiz.vercel.app/" target="_blank" rel="noreferrer">
            swayam
          </a>
        </div>
      </footer>

      <ReaderDialog target={readerTarget} onClose={() => setReaderTarget(null)} />
    </div>
  );
}
