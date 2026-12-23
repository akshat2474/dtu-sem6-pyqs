import { BookOpenText, Database, DownloadSimple, Graph, MaskHappy, Scales, Briefcase } from '@phosphor-icons/react';
import type { CombinedBundle, IndividualFile, SubjectMeta } from '../types';
import { buildFileUrl, fileBaseName, formatBytes } from '../utils/format';
import { BundleCard } from './BundleCard';
import { IndividualPapersAccordion } from './IndividualPapersAccordion';

interface SubjectSectionProps {
  subject: SubjectMeta;
  bundles: CombinedBundle[];
  files: IndividualFile[];
  onOpenBundle: (bundle: CombinedBundle, startPage?: number) => void;
  onOpenFile: (file: IndividualFile) => void;
  onOpenSolution: (file: IndividualFile) => void;
}

function SubjectGlyph({ code }: { code: string }) {
  if (code === 'CS304n') return <Database size={18} weight="regular" aria-hidden="true" />;
  if (code === 'MG302n') return <Briefcase size={18} weight="regular" aria-hidden="true" />;
  if (code === 'IT308') return <Graph size={18} weight="regular" aria-hidden="true" />;
  if (code === 'HU308') return <Scales size={18} weight="regular" aria-hidden="true" />;
  return <MaskHappy size={18} weight="regular" aria-hidden="true" />;
}

export function SubjectSection({
  subject,
  bundles,
  files,
  onOpenBundle,
  onOpenFile,
  onOpenSolution,
}: SubjectSectionProps) {
  const solutions = files.filter((f) => f.category === 'solutions');

  return (
    <section id={`subject-${subject.code}`} className="subject-section">
      <div className="subject-head">
        <div>
          <div className="subject-title-group">
            <span
              className="subject-icon"
              style={{
                background: `color-mix(in oklab, ${subject.accent} 16%, transparent)`,
                color: subject.accent,
              }}
            >
              <SubjectGlyph code={subject.code} />
            </span>
            <div>
              <div className="subject-code-line">
                <span>{subject.code}</span>
                <span aria-hidden="true">·</span>
                <span>{subject.type.toLowerCase()}</span>
                <span aria-hidden="true">·</span>
                <span>{subject.credits} credits</span>
              </div>
              <h2 className="subject-h2">{subject.shortName}</h2>
            </div>
          </div>
        </div>

        <div className="hero-proof" style={{ justifyContent: 'flex-start' }}>
          <span>
            {bundles.length} {bundles.length === 1 ? 'code bundle' : 'code bundles'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {subject.verifiedPaperCount} {subject.verifiedPaperCount === 1 ? 'paper' : 'papers'}
          </span>
          {solutions.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="hero-proof-pill">solutions included</span>
            </>
          )}
        </div>
      </div>

      <p className="subject-note">{subject.notes}</p>

      <div className="bundle-grid">
        {solutions.map((sol) => {
          const url = buildFileUrl(sol.relativePath);
          return (
            <article key={sol.relativePath} className="bundle-card solution-card">
              <div>
                <div className="bundle-top">
                  <div className="bundle-code-row">
                    <span className="code-dot" style={{ background: '#3db5ff' }} aria-hidden="true" />
                    <span className="bundle-code">{sol.sourceCode} Solutions</span>
                    <span className="bundle-tag ocr">native text</span>
                  </div>
                  <span className="bundle-tag">till 2023</span>
                </div>
                <div className="bundle-stats">
                  <span>dedicated pyq solutions</span>
                  <span aria-hidden="true">·</span>
                  <span>{sol.pageCount} pages</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatBytes(sol.sizeBytes)}</span>
                </div>
              </div>

              <p className="subject-note">
                Unit-wise solved DTU Fundamentals of Management PYQ bank compiled by Madhav Gupta
                (dtech2021). Directly searchable and copyable.
              </p>

              <div className="bundle-actions">
                <button
                  type="button"
                  className="btn primary compact"
                  onClick={() => onOpenSolution(sol)}
                >
                  <BookOpenText size={15} weight="bold" aria-hidden="true" />
                  <span>open solutions</span>
                </button>
                <a className="btn compact" href={url} download={fileBaseName(sol.relativePath)}>
                  <DownloadSimple size={15} weight="bold" aria-hidden="true" />
                  <span>download pdf</span>
                </a>
              </div>
            </article>
          );
        })}

        {bundles.map((bundle) => (
          <BundleCard
            key={bundle.bundleId}
            bundle={bundle}
            accent={subject.accent}
            onOpen={onOpenBundle}
          />
        ))}
      </div>

      <IndividualPapersAccordion
        subjectCode={subject.code}
        files={files}
        onOpenFile={onOpenFile}
      />
    </section>
  );
}
