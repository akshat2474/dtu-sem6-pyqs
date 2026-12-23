import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ArchiveCatalog,
  CombinedBundle,
  IndividualFile,
  OcrPageEntry,
  SearchHit,
} from './types';
import {
  HeroWorkbench,
  buildBundleDoc,
  buildSolutionDoc,
  type ActiveDoc,
} from './components/HeroWorkbench';
import { EditorialStatement } from './components/EditorialStatement';
import { PaperGallery } from './components/PaperGallery';
import { CreamFaqSection } from './components/CreamFaqSection';
import { TwilightFooter } from './components/TwilightFooter';
import { ReaderDialog } from './components/ReaderDialog';

export function App() {
  const [catalog, setCatalog] = useState<ArchiveCatalog | null>(null);
  const [ocrIndex, setOcrIndex] = useState<OcrPageEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [activeDoc, setActiveDoc] = useState<ActiveDoc | null>(null);
  const [activePage, setActivePage] = useState(1);
  const [modalDoc, setModalDoc] = useState<ActiveDoc | null>(null);
  const [modalPage, setModalPage] = useState(1);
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
        // Default live workbench to IT405 (showcases formatted k-means table immediately) or first bundle
        const initial =
          cat.bundles.find((b) => b.sourceCode === 'IT405') ?? cat.bundles[0];
        if (initial) {
          setActiveDoc(buildBundleDoc(initial, idx));
          setActivePage(1);
        }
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

  const handleSelectBundle = useCallback(
    (bundle: CombinedBundle, page = 1) => {
      setActiveDoc(buildBundleDoc(bundle, ocrIndex));
      setActivePage(page);
    },
    [ocrIndex]
  );

  const handleSelectSolution = useCallback(
    (sol: IndividualFile, page = 1) => {
      setActiveDoc(buildSolutionDoc(sol, ocrIndex));
      setActivePage(page);
    },
    [ocrIndex]
  );

  const handleSelectHit = useCallback(
    (hit: SearchHit) => {
      if (!catalog) return;
      if (hit.entry.isSolution) {
        const sol = catalog.files.find((f) => f.relativePath === hit.entry.pdfRelativePath);
        if (sol) handleSelectSolution(sol, hit.entry.pageInPdf);
        return;
      }
      const bundle = catalog.bundles.find((b) => b.bundleId === hit.entry.bundleId);
      if (bundle) handleSelectBundle(bundle, hit.entry.pageInPdf);
    },
    [catalog, handleSelectBundle, handleSelectSolution]
  );

  const handleOpenGalleryBundle = useCallback(
    (bundle: CombinedBundle) => {
      const doc = buildBundleDoc(bundle, ocrIndex);
      setActiveDoc(doc);
      setActivePage(1);
      setModalDoc(doc);
      setModalPage(1);
    },
    [ocrIndex]
  );

  const handleOpenGallerySolution = useCallback(
    (sol: IndividualFile) => {
      const doc = buildSolutionDoc(sol, ocrIndex);
      setActiveDoc(doc);
      setActivePage(1);
      setModalDoc(doc);
      setModalPage(1);
    },
    [ocrIndex]
  );

  if (error) {
    return (
      <main style={{ padding: '64px 24px', maxWidth: '720px', margin: '0 auto' }}>
        <h1>Unable to load exam workbench</h1>
        <p>{error}</p>
      </main>
    );
  }

  if (!catalog || !activeDoc) {
    return (
      <main style={{ padding: '80px 24px', textAlign: 'center' }}>
        <p className="mono" style={{ color: 'var(--ink-faint)' }}>
          loading 86 verified pdfs…
        </p>
      </main>
    );
  }

  return (
    <>
      <main>
        <HeroWorkbench
          catalog={catalog}
          ocrIndex={ocrIndex}
          activeDoc={activeDoc}
          activePage={activePage}
          searchInputRef={searchInputRef}
          onSelectBundle={handleSelectBundle}
          onSelectSolution={handleSelectSolution}
          onSelectHit={handleSelectHit}
          onPageChange={setActivePage}
          onExpandFullscreen={() => {
            setModalDoc(activeDoc);
            setModalPage(activePage);
          }}
        />

        <EditorialStatement />

        <PaperGallery
          catalog={catalog}
          onOpenBundle={handleOpenGalleryBundle}
          onOpenSolution={handleOpenGallerySolution}
        />

        <CreamFaqSection catalog={catalog} />
      </main>

      <TwilightFooter catalog={catalog} />

      <ReaderDialog
        doc={modalDoc}
        initialPage={modalPage}
        onClose={() => setModalDoc(null)}
      />
    </>
  );
}
