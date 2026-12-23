import type { ArchiveCatalog } from '../types';

export function TwilightFooter({ catalog }: { catalog: ArchiveCatalog }) {
  return (
    <footer className="night-footer">
      <div className="night-inner">
        <h2>Everything you need for sixth semester, in one calm place.</h2>
        <p className="night-sub">
          {catalog.totals.verifiedPapers} verified papers, {catalog.totals.combinedBundles} OCR
          bundles, and 93 pages of management solutions — open source and fast.
        </p>
        <a href="#workbench" className="cta-primary">
          Back to study workbench
        </a>
      </div>

      <div className="night-bar">
        <span>sem 6 pyqs · dtu b.tech cs · may 2027</span>
        <div className="night-links">
          <a
            href="https://github.com/akshat2474/dtu-sem6-pyqs"
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
          <a href="https://dtech2021.vercel.app/" target="_blank" rel="noreferrer">
            dtech2021
          </a>
          <a
            href="http://14.139.251.106:8080/jspui/handle/repository/21382"
            target="_blank"
            rel="noreferrer"
          >
            DTU DSpace
          </a>
          <a href="https://swayam-quiz.vercel.app/" target="_blank" rel="noreferrer">
            SWAYAM
          </a>
        </div>
      </div>
    </footer>
  );
}
