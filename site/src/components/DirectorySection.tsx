import type { MouseEvent } from 'react';
import type { CombinedBundle, IndividualFile, SubjectMeta } from '../types';
import { buildFileUrl, fileBaseName, formatBytes, formatExamType } from '../utils/format';

interface DirectorySectionProps {
  subject: SubjectMeta;
  bundles: CombinedBundle[];
  files: IndividualFile[];
  onOpenBundle: (bundle: CombinedBundle, startPage?: number) => void;
  onOpenFile: (file: IndividualFile) => void;
  onOpenSolution: (file: IndividualFile) => void;
}

function summarizeExams(bundle: CombinedBundle): string {
  const preview = bundle.papers
    .slice(0, 4)
    .map((p) => `${p.year} ${formatExamType(p.examType)}`)
    .join(' · ');
  const extra = bundle.papers.length - 4;
  return extra > 0 ? `${preview} · +${extra} more` : preview;
}

function stopProp(e: MouseEvent) {
  e.stopPropagation();
}

export function DirectorySection({
  subject,
  bundles,
  files,
  onOpenBundle,
  onOpenFile,
  onOpenSolution,
}: DirectorySectionProps) {
  const solutions = files.filter((f) => f.category === 'solutions');
  const papers = files.filter((f) => f.category !== 'solutions');
  const countLabel = `${subject.code} · ${bundles.length} ${bundles.length === 1 ? 'bundle' : 'bundles'}`;

  return (
    <section
      id={subject.code}
      className="directory-section"
      aria-labelledby={`${subject.code}-title`}
    >
      <div className="section-heading">
        <h2 id={`${subject.code}-title`}>{subject.shortName}</h2>
        <p>{countLabel}</p>
      </div>

      <div className="row-list">
        {solutions.map((sol) => {
          const url = buildFileUrl(sol.relativePath);
          return (
            <article
              key={sol.relativePath}
              className="dir-row solution-row"
              role="button"
              tabIndex={0}
              onClick={() => onOpenSolution(sol)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenSolution(sol);
                }
              }}
            >
              <span className="row-code">{sol.sourceCode}</span>
              <div className="row-main">
                <span className="row-title">Dedicated PYQ Solutions (till 2023)</span>
                <span className="row-desc">
                  Unit-wise solved answer bank compiled by Madhav Gupta · native searchable text
                </span>
              </div>
              <div className="row-right">
                <span>
                  {sol.pageCount} pp · {formatBytes(sol.sizeBytes)}
                </span>
                <a
                  className="row-action"
                  href={url}
                  download={fileBaseName(sol.relativePath)}
                  onClick={stopProp}
                >
                  pdf ↗
                </a>
              </div>
            </article>
          );
        })}

        {bundles.map((bundle) => {
          const url = buildFileUrl(bundle.outputRelativePath);
          const count = `${bundle.papers.length} ${bundle.papers.length === 1 ? 'paper' : 'papers'}`;
          const relatedNote = bundle.isRelated ? ' · related code' : '';
          return (
            <article
              key={bundle.bundleId}
              className="dir-row"
              role="button"
              tabIndex={0}
              onClick={() => onOpenBundle(bundle, 1)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenBundle(bundle, 1);
                }
              }}
            >
              <span className="row-code">{bundle.sourceCode}</span>
              <div className="row-main">
                <span className="row-title">
                  {count} ({bundle.yearRange}){relatedNote}
                </span>
                <span className="row-desc">{summarizeExams(bundle)}</span>
              </div>
              <div className="row-right">
                <span>
                  {bundle.totalPages} pp · {formatBytes(bundle.sizeBytes)}
                </span>
                <a
                  className="row-action"
                  href={url}
                  download={fileBaseName(bundle.outputRelativePath)}
                  onClick={stopProp}
                >
                  pdf ↗
                </a>
              </div>
            </article>
          );
        })}
      </div>

      {papers.length > 0 && (
        <details className="indiv-details">
          <summary>
            <span>
              Individual papers ({papers.length})
            </span>
          </summary>

          <div className="indiv-table">
            {papers.map((file) => (
              <div key={file.relativePath} className="indiv-row">
                <span className="row-code">{file.sourceCode}</span>
                <span>
                  {file.year} · {file.monthInfo} · {formatExamType(file.examType)}{' '}
                  <span className="mono" style={{ color: 'var(--faint)', fontSize: '12px' }}>
                    ({file.pageCount} pp)
                  </span>
                </span>
                <div className="indiv-actions">
                  <button
                    type="button"
                    className="row-action"
                    onClick={() => onOpenFile(file)}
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
}
