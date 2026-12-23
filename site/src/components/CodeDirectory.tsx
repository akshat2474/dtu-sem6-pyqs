import type { MouseEvent } from 'react';
import type {
  ArchiveCatalog,
  BundlePaperBookmark,
  CombinedBundle,
  ExamFilter,
  IndividualFile,
  SubjectMeta,
} from '../types';
import { buildFileUrl, fileBaseName, formatBytes, formatExamType } from '../utils/format';
import { handleCardPointerMove } from '../utils/pointerSheen';
import { ExamFilterBar } from './ExamFilterBar';

const DSPACE_URL = 'http://14.139.251.106:8080/jspui/handle/repository/21382';

function stopProp(e: MouseEvent) {
  e.stopPropagation();
}

function summarizePaperList(papers: BundlePaperBookmark[]): string {
  const preview = papers
    .slice(0, 4)
    .map((p) => `${p.year} ${formatExamType(p.examType)}`)
    .join(' · ');
  const extra = papers.length - 4;
  return extra > 0 ? `${preview} · +${extra} more` : preview;
}

function PaperStackThumb({ src, count }: { src: string; count: number }) {
  const stackClass = count >= 3 ? 'mini-stack stack-3' : count === 2 ? 'mini-stack stack-2' : 'mini-stack';
  return (
    <span className={stackClass} aria-hidden="true">
      {count >= 3 && <span className="stack-leaf stack-leaf-back" />}
      {count >= 2 && <span className="stack-leaf stack-leaf-mid" />}
      <img className="mini-sheet" src={src} alt="" decoding="async" />
    </span>
  );
}

interface CodeDirectoryProps {
  catalog: ArchiveCatalog;
  subjects: SubjectMeta[];
  examFilter: ExamFilter;
  solvedSet: Set<string>;
  copiedDspace: boolean;
  onExamFilterChange: (next: ExamFilter) => void;
  onToggleSolved: (key: string) => void;
  onOpenBundle: (bundle: CombinedBundle, page?: number) => void;
  onOpenSolution: (sol: IndividualFile, page?: number) => void;
  onOpenFile: (file: IndividualFile) => void;
  onCopyDspace: () => void;
}

export function CodeDirectory({
  catalog,
  subjects,
  examFilter,
  solvedSet,
  copiedDspace,
  onExamFilterChange,
  onToggleSolved,
  onOpenBundle,
  onOpenSolution,
  onOpenFile,
  onCopyDspace,
}: CodeDirectoryProps) {
  const filteredTotalPapers =
    examFilter === 'ALL'
      ? catalog.totals.verifiedPapers
      : catalog.files.filter((f) => f.category !== 'solutions' && f.examType === examFilter).length;

  return (
    <div role="tabpanel" aria-labelledby="tab-mode-code" className="directory-panel">
      <ExamFilterBar
        value={examFilter}
        onChange={onExamFilterChange}
        summaryText={`${filteredTotalPapers} ${filteredTotalPapers === 1 ? 'paper' : 'papers'} · ${catalog.totals.combinedBundles} bundles`}
      />

      {subjects.map((subj) => {
        const allBundles = catalog.bundles.filter((b) => b.subjectCode === subj.code);
        const visibleBundles = allBundles
          .map((bundle) => {
            const matching =
              examFilter === 'ALL'
                ? bundle.papers
                : bundle.papers.filter((p) => p.examType === examFilter);
            return { bundle, matching };
          })
          .filter((item) => item.matching.length > 0);

        const sols =
          examFilter === 'ALL'
            ? catalog.files.filter((f) => f.subjectCode === subj.code && f.category === 'solutions')
            : [];

        const papers = catalog.files.filter(
          (f) =>
            f.subjectCode === subj.code &&
            f.category !== 'solutions' &&
            (examFilter === 'ALL' || f.examType === examFilter)
        );
        const solvedCount = papers.filter((f) => solvedSet.has(`paper:${f.relativePath}`)).length;

        return (
          <section key={subj.code} id={subj.code} className="subject-block" data-subject-section={subj.code}>
            <div className="sec-head">
              <h2>{subj.shortName}</h2>
              <p>
                {subj.code} · {visibleBundles.length}{' '}
                {visibleBundles.length === 1 ? 'bundle' : 'bundles'}
                {solvedCount > 0 ? ` · ${solvedCount}/${papers.length} solved` : ''}
              </p>
            </div>

            {visibleBundles.length === 0 && sols.length === 0 ? (
              <p className="topic-empty">
                No {formatExamType(examFilter)} papers archived for {subj.shortName}.
              </p>
            ) : (
              <div className="row-list">
                {sols.map((sol) => (
                  <article
                    key={sol.relativePath}
                    className="paper-row solution-row sheen-card"
                    role="button"
                    tabIndex={0}
                    onMouseMove={handleCardPointerMove}
                    onClick={() => onOpenSolution(sol, 1)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenSolution(sol, 1);
                      }
                    }}
                  >
                    <PaperStackThumb src="/thumbs/MG302n_SOLUTIONS.jpg" count={3} />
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

                {visibleBundles.map(({ bundle, matching }) => {
                  const firstPage = matching[0]?.startPage ?? 1;
                  return (
                    <article
                      key={bundle.bundleId}
                      className="paper-row sheen-card"
                      role="button"
                      tabIndex={0}
                      onMouseMove={handleCardPointerMove}
                      onClick={() => onOpenBundle(bundle, firstPage)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onOpenBundle(bundle, firstPage);
                        }
                      }}
                    >
                      <PaperStackThumb src={`/thumbs/${bundle.bundleId}.jpg`} count={matching.length} />
                      <span className="row-code">{bundle.sourceCode}</span>
                      <div className="row-main">
                        <span className="row-title">
                          {matching.length} {matching.length === 1 ? 'paper' : 'papers'} (
                          {bundle.yearRange}){bundle.isRelated ? ' · related' : ''}
                        </span>
                        <span className="row-desc">{summarizePaperList(matching)}</span>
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
                  );
                })}
              </div>
            )}

            {papers.length > 0 && (
              <details className="indiv-details">
                <summary>
                  Individual papers ({papers.length}
                  {solvedCount > 0 ? ` · ${solvedCount} solved` : ''})
                </summary>
                <div className="indiv-table">
                  {papers.map((file) => {
                    const key = `paper:${file.relativePath}`;
                    const solved = solvedSet.has(key);
                    return (
                      <div key={file.relativePath} className={`indiv-row${solved ? ' is-solved' : ''}`}>
                        <label className="solve-check-wrap" title="Mark paper solved">
                          <input
                            type="checkbox"
                            className="solve-check"
                            checked={solved}
                            onChange={() => onToggleSolved(key)}
                            aria-label={`Mark ${file.sourceCode} ${file.year} ${formatExamType(file.examType)} as solved`}
                          />
                        </label>
                        <span className="row-code">{file.sourceCode}</span>
                        <span className="indiv-meta">
                          {file.year} · {file.monthInfo} · {formatExamType(file.examType)}{' '}
                          <span className="mono" style={{ color: 'var(--faint)', fontSize: '12px' }}>
                            ({file.pageCount} pp)
                          </span>
                        </span>
                        <div className="indiv-actions">
                          <button type="button" className="row-action" onClick={() => onOpenFile(file)}>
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
                    );
                  })}
                </div>
              </details>
            )}
          </section>
        );
      })}

      <section id="missing" className="subject-block" data-subject-section="missing">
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
                Not in public DTU archives yet (CO302 Compiler Design and CS302 Network Security
                excluded).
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
                Official year-wise repository for newer 2024–2026 uploads (open in desktop browser).
              </span>
            </div>
            <div className="row-right">
              <button type="button" className="row-action muted-action" onClick={onCopyDspace}>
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
  );
}
