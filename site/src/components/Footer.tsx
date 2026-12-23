import type { ArchiveCatalog } from '../types';
import { BrandMark } from './Navbar';

export function Footer({ catalog }: { catalog: ArchiveCatalog }) {
  return (
    <footer className="foot">
      <div className="wrap foot-grid">
        <div>
          <div className="brand" style={{ marginBottom: '12px' }}>
            <span className="brand-mark">
              <BrandMark size={16} />
            </span>
            <span>sem 6 pyqs</span>
          </div>
          <p style={{ maxWidth: '380px', margin: 0 }}>
            DTU B.Tech Computer Science 6th semester exam archive. Built from{' '}
            {catalog.totals.totalVerifiedPdfs} verified PDFs, bundled by exact subject code with
            invisible Apple Vision OCR layers and outline bookmarks.
          </p>
        </div>

        <div>
          <h2>subjects</h2>
          <ul>
            {catalog.subjects
              .filter((s) => s.verifiedPaperCount > 0)
              .map((s) => (
                <li key={s.code}>
                  <a href={`#subject-${s.code}`}>
                    <span className="mono">{s.code}</span> · {s.shortName}
                  </a>
                </li>
              ))}
          </ul>
        </div>

        <div>
          <h2>sources audited</h2>
          <ul>
            <li>
              <a href="https://dtech2021.vercel.app/" target="_blank" rel="noreferrer">
                dtech2021.vercel.app
              </a>
            </li>
            <li>
              <a
                href="http://14.139.251.106:8080/jspui/handle/repository/21382"
                target="_blank"
                rel="noreferrer"
              >
                dtu library dspace
              </a>
            </li>
            <li>
              <a href="https://swayam-quiz.vercel.app/" target="_blank" rel="noreferrer">
                swayam quiz practice
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
