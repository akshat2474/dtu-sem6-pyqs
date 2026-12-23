import { useState, type MouseEvent } from 'react';
import type { ArchiveCatalog, CombinedBundle, IndividualFile } from '../types';
import { buildFileUrl, fileBaseName, formatBytes } from '../utils/format';

interface PaperGalleryProps {
  catalog: ArchiveCatalog;
  onOpenBundle: (bundle: CombinedBundle) => void;
  onOpenSolution: (sol: IndividualFile) => void;
}

function stopProp(e: MouseEvent) {
  e.stopPropagation();
}

export function PaperGallery({ catalog, onOpenBundle, onOpenSolution }: PaperGalleryProps) {
  const [activeTab, setActiveTab] = useState('ALL');
  const availableSubjects = catalog.subjects.filter((s) => s.verifiedPaperCount > 0);
  const mgSolution = catalog.files.find((f) => f.category === 'solutions') ?? null;

  const visibleBundles = catalog.bundles.filter(
    (b) => activeTab === 'ALL' || b.subjectCode === activeTab
  );
  const showSolution =
    mgSolution !== null && (activeTab === 'ALL' || activeTab === 'MG302n');

  return (
    <section id="gallery" className="gallery-band" aria-labelledby="gallery-title">
      <div className="gallery-wrap">
        <div className="gallery-head">
          <div>
            <h2 id="gallery-title">Every bundle, by exact code.</h2>
            <p>
              Actual first-page previews of each OCR-searchable bundle. Click any sheet to open the
              full split-pane reader, or download the combined PDF offline.
            </p>
          </div>
        </div>

        <div className="filter-tabs" role="tablist" aria-label="Filter bundles by subject">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'ALL'}
            className="filter-tab"
            onClick={() => setActiveTab('ALL')}
          >
            <span>All subjects</span>
            <small>{catalog.bundles.length + (mgSolution ? 1 : 0)}</small>
          </button>
          {availableSubjects.map((s) => (
            <button
              key={s.code}
              type="button"
              role="tab"
              aria-selected={activeTab === s.code}
              className="filter-tab"
              onClick={() => setActiveTab(s.code)}
            >
              <span>{s.code}</span>
              <small>
                {catalog.bundles.filter((b) => b.subjectCode === s.code).length +
                  (s.code === 'MG302n' && mgSolution ? 1 : 0)}
              </small>
            </button>
          ))}
        </div>

        <div className="paper-grid" role="tabpanel">
          {showSolution && mgSolution && (
            <article
              className="paper-card"
              role="button"
              tabIndex={0}
              onClick={() => onOpenSolution(mgSolution)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenSolution(mgSolution);
                }
              }}
            >
              <div className="paper-stage">
                <img
                  className="paper-sheet"
                  src="/thumbs/MG302n_SOLUTIONS.jpg"
                  alt="First page preview of MG301-302 Dedicated PYQ Solutions"
                  loading="lazy"
                />
              </div>
              <div className="paper-caption">
                <div className="paper-cap-top">
                  <span className="paper-code">MG301-302 Solutions</span>
                  <span className="paper-subject-tag">MG302n</span>
                </div>
                <span className="paper-cap-sub">Dedicated PYQ solutions bank (till 2023)</span>
                <div className="paper-cap-foot">
                  <span>
                    {mgSolution.pageCount} pp · {formatBytes(mgSolution.sizeBytes)}
                  </span>
                  <a
                    className="card-dl"
                    href={buildFileUrl(mgSolution.relativePath)}
                    download={fileBaseName(mgSolution.relativePath)}
                    onClick={stopProp}
                  >
                    download ↗
                  </a>
                </div>
              </div>
            </article>
          )}

          {visibleBundles.map((bundle) => {
            const subj = catalog.subjects.find((s) => s.code === bundle.subjectCode);
            const url = buildFileUrl(bundle.outputRelativePath);
            return (
              <article
                key={bundle.bundleId}
                className="paper-card"
                role="button"
                tabIndex={0}
                onClick={() => onOpenBundle(bundle)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenBundle(bundle);
                  }
                }}
              >
                <div className="paper-stage">
                  <img
                    className="paper-sheet"
                    src={`/thumbs/${bundle.bundleId}.jpg`}
                    alt={`First page preview of ${bundle.sourceCode} combined OCR paper`}
                    loading="lazy"
                  />
                </div>
                <div className="paper-caption">
                  <div className="paper-cap-top">
                    <span className="paper-code">{bundle.sourceCode}</span>
                    <span className="paper-subject-tag">
                      {bundle.subjectCode}
                      {bundle.isRelated ? ' · related' : ''}
                    </span>
                  </div>
                  <span className="paper-cap-sub">
                    {subj?.shortName} · {bundle.papers.length}{' '}
                    {bundle.papers.length === 1 ? 'paper' : 'papers'} ({bundle.yearRange})
                  </span>
                  <div className="paper-cap-foot">
                    <span>
                      {bundle.totalPages} pp · {formatBytes(bundle.sizeBytes)}
                    </span>
                    <a
                      className="card-dl"
                      href={url}
                      download={fileBaseName(bundle.outputRelativePath)}
                      onClick={stopProp}
                    >
                      download ↗
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
