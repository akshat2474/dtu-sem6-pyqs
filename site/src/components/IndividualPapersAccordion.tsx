import { ArrowUpRight, Plus } from '@phosphor-icons/react';
import type { IndividualFile } from '../types';
import { formatBytes, formatExamType } from '../utils/format';

interface IndividualPapersAccordionProps {
  subjectCode: string;
  files: IndividualFile[];
  onOpenFile: (file: IndividualFile) => void;
}

export function IndividualPapersAccordion({
  subjectCode,
  files,
  onOpenFile,
}: IndividualPapersAccordionProps) {
  const papers = files.filter((f) => f.category !== 'solutions');
  if (papers.length === 0) return null;

  return (
    <details className="papers-accordion">
      <summary>
        <span>
          Individual papers indexed for {subjectCode}{' '}
          <span className="tab-count">
            ({papers.length} {papers.length === 1 ? 'paper' : 'papers'})
          </span>
        </span>
        <span className="accordion-plus" aria-hidden="true">
          <Plus size={15} weight="bold" />
        </span>
      </summary>

      <div className="papers-list">
        {papers.map((file) => (
          <div key={file.relativePath} className="paper-row">
            <span className="paper-code">{file.sourceCode}</span>
            <div className="paper-info">
              <span>
                {file.year} · {file.monthInfo} · {formatExamType(file.examType)}
              </span>
              <span className="paper-meta">
                {file.pageCount} {file.pageCount === 1 ? 'page' : 'pages'} · {formatBytes(file.sizeBytes)}
              </span>
            </div>
            <div className="paper-row-actions">
              <button
                type="button"
                className="btn ghost compact"
                onClick={() => onOpenFile(file)}
              >
                <span>open ocr</span>
                <ArrowUpRight size={14} />
              </button>
              <a
                className="btn compact"
                href={file.driveViewUrl}
                target="_blank"
                rel="noreferrer"
              >
                <span>source</span>
                <ArrowUpRight size={14} />
              </a>
            </div>
          </div>
        ))}
      </div>
    </details>
  );
}
