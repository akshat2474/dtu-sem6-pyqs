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
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { SearchPanel } from './components/SearchPanel';
import { SubjectTabs } from './components/SubjectTabs';
import { SubjectSection } from './components/SubjectSection';
import { ReaderDialog } from './components/ReaderDialog';
import { GapsSection } from './components/GapsSection';
import { Footer } from './components/Footer';

export function App() {
  const [catalog, setCatalog] = useState<ArchiveCatalog | null>(null);
  const [ocrIndex, setOcrIndex] = useState<OcrPageEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [activeSubject, setActiveSubject] = useState('ALL');
  const [query, setQuery] = useState('');
  const [readerTarget, setReaderTarget] = useState<ReaderTarget | null>(null);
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

  const searchHits = useMemo(
    () => searchOcrPages(ocrIndex, query, activeSubject),
    [ocrIndex, query, activeSubject]
  );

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
      if (bundle) {
        openBundleReader(bundle, file.startPageInBundle ?? 1);
      }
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
      if (bundle) {
        openBundleReader(bundle, hit.entry.pageInPdf);
      }
    },
    [catalog, openBundleReader, openSolutionReader]
  );

  const focusSearch = useCallback(() => {
    document.getElementById('archive')?.scrollIntoView({ behavior: 'smooth' });
    window.setTimeout(() => searchInputRef.current?.focus(), 250);
  }, []);

  const pickSubject = useCallback((code: string) => {
    setActiveSubject(code);
    document.getElementById('archive')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  if (error) {
    return (
      <main className="wrap" style={{ padding: '64px 24px' }}>
        <h1 style={{ color: '#fff' }}>Unable to load exam catalog</h1>
        <p>{error}</p>
      </main>
    );
  }

  if (!catalog) {
    return (
      <main className="wrap" style={{ padding: '80px 24px', textAlign: 'center' }}>
        <p className="mono">Loading 86 verified PDFs and OCR search index…</p>
      </main>
    );
  }

  const visibleSubjects = catalog.subjects.filter((s) => {
    if (s.verifiedPaperCount === 0) return false;
    return activeSubject === 'ALL' || s.code === activeSubject;
  });

  return (
    <>
      <Navbar onBrowse={() => document.getElementById('archive')?.scrollIntoView({ behavior: 'smooth' })} />

      <main>
        <Hero
          totals={catalog.totals}
          subjects={catalog.subjects}
          onPickSubject={pickSubject}
          onFocusSearch={focusSearch}
        />

        <section id="archive" className="stage-wrap" aria-label="Exam papers archive">
          <div className="stage-frame">
            <div className="stage-top">
              <SearchPanel
                query={query}
                onQueryChange={setQuery}
                inputRef={searchInputRef}
                hits={searchHits}
                totalIndexPages={ocrIndex.length}
                onOpenHit={openSearchHit}
              />

              <SubjectTabs
                subjects={catalog.subjects}
                activeCode={activeSubject}
                totalPapers={catalog.totals.totalVerifiedPdfs}
                onSelect={setActiveSubject}
              />
            </div>

            <div className="subject-stack" role="tabpanel">
              {visibleSubjects.map((subj) => (
                <SubjectSection
                  key={subj.code}
                  subject={subj}
                  bundles={catalog.bundles.filter((b) => b.subjectCode === subj.code)}
                  files={catalog.files.filter((f) => f.subjectCode === subj.code)}
                  onOpenBundle={openBundleReader}
                  onOpenFile={openFileViaBundle}
                  onOpenSolution={openSolutionReader}
                />
              ))}
            </div>
          </div>
        </section>

        <GapsSection catalog={catalog} />
      </main>

      <Footer catalog={catalog} />

      <ReaderDialog target={readerTarget} onClose={() => setReaderTarget(null)} />
    </>
  );
}
