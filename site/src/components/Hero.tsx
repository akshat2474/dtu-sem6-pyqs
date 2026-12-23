import { ArrowDown, MagnifyingGlass } from '@phosphor-icons/react';
import type { ArchiveCatalog, SubjectMeta } from '../types';
import { BrandMark } from './Navbar';

interface HeroProps {
  totals: ArchiveCatalog['totals'];
  subjects: SubjectMeta[];
  onPickSubject: (code: string) => void;
  onFocusSearch: () => void;
}

export function Hero({ totals, subjects, onPickSubject, onFocusSearch }: HeroProps) {
  const available = subjects.filter((s) => s.verifiedPaperCount > 0);

  return (
    <section id="top" className="hero wrap">
      <div className="hero-eyebrow">
        <span>dtu b.tech cs</span>
        <span className="sep" aria-hidden="true">·</span>
        <span>6th semester</span>
        <span className="sep" aria-hidden="true">·</span>
        <span>may 2027</span>
      </div>

      <h1 className="hero-title">
        <span>sem 6</span>
        <span className="hero-tile">
          <BrandMark size={30} />
        </span>
        <span>pyqs</span>
      </h1>

      <p className="hero-lede">
        code-separated, ocr-searchable exam papers for{' '}
        {available.map((subj, idx) => (
          <span key={subj.code}>
            <button
              type="button"
              className="code-chip"
              onClick={() => onPickSubject(subj.code)}
            >
              <span className="code-dot" style={{ background: subj.accent }} aria-hidden="true" />
              <span>{subj.code}</span>
            </button>
            {idx < available.length - 2 ? ', ' : idx === available.length - 2 ? ' and ' : '.'}
          </span>
        ))}{' '}
        highlight any question directly inside the pdf or copy clean text while solving.
      </p>

      <div className="hero-actions">
        <a href="#archive" className="btn primary">
          <ArrowDown size={16} weight="bold" aria-hidden="true" />
          <span>browse bundles</span>
        </a>
        <button type="button" className="btn" onClick={onFocusSearch}>
          <MagnifyingGlass size={16} weight="regular" aria-hidden="true" />
          <span>search questions</span>
        </button>
      </div>

      <div className="hero-proof">
        <span>{totals.verifiedPapers} verified papers</span>
        <span aria-hidden="true">·</span>
        <span>{totals.combinedBundles} per-code ocr pdfs</span>
        <span aria-hidden="true">·</span>
        <span>{totals.totalOcrPages} searchable pages</span>
        <span className="hero-proof-pill">{totals.verifiedSolutions} dedicated solution pdf</span>
      </div>
    </section>
  );
}
