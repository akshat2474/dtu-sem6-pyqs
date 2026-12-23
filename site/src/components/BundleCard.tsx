import { BookOpenText, DownloadSimple } from '@phosphor-icons/react';
import type { CombinedBundle } from '../types';
import { buildFileUrl, fileBaseName, formatBytes } from '../utils/format';

interface BundleCardProps {
  bundle: CombinedBundle;
  accent: string;
  onOpen: (bundle: CombinedBundle, startPage?: number) => void;
}

export function BundleCard({ bundle, accent, onOpen }: BundleCardProps) {
  const url = buildFileUrl(bundle.outputRelativePath);
  const previewPapers = bundle.papers.slice(0, 5);
  const extraCount = bundle.papers.length - previewPapers.length;

  return (
    <article className="bundle-card">
      <div>
        <div className="bundle-top">
          <div className="bundle-code-row">
            <span className="code-dot" style={{ background: accent }} aria-hidden="true" />
            <span className="bundle-code">{bundle.sourceCode}</span>
            <span className="bundle-tag ocr">ocr copyable</span>
            {bundle.isRelated && <span className="bundle-tag">related code</span>}
          </div>
          <span className="bundle-tag">{bundle.yearRange}</span>
        </div>

        <div className="bundle-stats">
          <span>
            {bundle.papers.length} {bundle.papers.length === 1 ? 'paper' : 'papers'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {bundle.totalPages} {bundle.totalPages === 1 ? 'page' : 'pages'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{formatBytes(bundle.sizeBytes)}</span>
        </div>
      </div>

      <div className="bookmark-preview" aria-label={`Papers inside ${bundle.sourceCode}`}>
        {previewPapers.map((p) => (
          <button
            key={p.relativePath}
            type="button"
            className="bookmark-chip"
            onClick={() => onOpen(bundle, p.startPage)}
            title={`Jump to ${p.label} (page ${p.startPage})`}
          >
            {p.year} {p.monthInfo.split(' ')[0]} · {p.examType === 'Supplementary' ? 'Supp' : p.examType}
          </button>
        ))}
        {extraCount > 0 && (
          <button
            type="button"
            className="bookmark-chip"
            onClick={() => onOpen(bundle, 1)}
          >
            +{extraCount} more
          </button>
        )}
      </div>

      <div className="bundle-actions">
        <button type="button" className="btn primary compact" onClick={() => onOpen(bundle, 1)}>
          <BookOpenText size={15} weight="bold" aria-hidden="true" />
          <span>open &amp; copy</span>
        </button>
        <a className="btn compact" href={url} download={fileBaseName(bundle.outputRelativePath)}>
          <DownloadSimple size={15} weight="bold" aria-hidden="true" />
          <span>download ocr pdf</span>
        </a>
      </div>
    </article>
  );
}
