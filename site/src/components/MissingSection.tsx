import { useState } from 'react';
import type { ArchiveCatalog } from '../types';
import { writeClipboardText } from '../utils/clipboard';

const DSPACE_URL = 'http://14.139.251.106:8080/jspui/handle/repository/21382';

export function MissingSection({ catalog }: { catalog: ArchiveCatalog }) {
  const [copied, setCopied] = useState(false);

  async function handleCopyDspace() {
    const ok = await writeClipboardText(DSPACE_URL);
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <section id="missing" className="directory-section" aria-labelledby="missing-title">
      <div className="section-heading">
        <h2 id="missing-title">Missing &amp; Notes</h2>
        <p>2 subjects · {catalog.excludedMislabeled.length} excluded scans</p>
      </div>

      <div className="row-list">
        <article className="dir-row static-row">
          <span className="row-code">CS302a</span>
          <div className="row-main">
            <span className="row-title">LLMs &amp; Prompt Engineering</span>
            <span className="row-desc">
              Not found in public DTU archives yet. Unrelated legacy codes CO302 (Compiler Design)
              and CS302 (Network Security) were excluded.
            </span>
          </div>
          <div className="row-right">
            <span>absent</span>
          </div>
        </article>

        <article className="dir-row static-row">
          <span className="row-code">MOOC306</span>
          <div className="row-main">
            <span className="row-title">MOOC Course</span>
            <span className="row-desc">
              Evaluated through SWAYAM / NPTEL rather than written DTU university papers.
            </span>
          </div>
          <div className="row-right">
            <a
              className="row-action"
              href="https://swayam-quiz.vercel.app/"
              target="_blank"
              rel="noreferrer"
            >
              swayam quiz ↗
            </a>
          </div>
        </article>

        <article className="dir-row static-row">
          <span className="row-code">DSpace</span>
          <div className="row-main">
            <span className="row-title">DTU Central Library Exam Papers</span>
            <span className="row-desc">
              Official year-wise repository for checking newer 2024–2026 uploads directly in a
              desktop browser.
            </span>
          </div>
          <div className="row-right">
            <button type="button" className="row-action muted-action" onClick={handleCopyDspace}>
              {copied ? 'copied' : 'copy url'}
            </button>
            <a className="row-action" href={DSPACE_URL} target="_blank" rel="noreferrer">
              open ↗
            </a>
          </div>
        </article>

        <article className="dir-row static-row">
          <span className="row-code">Excluded</span>
          <div className="row-main">
            <span className="row-title">
              {catalog.excludedMislabeled.length} mislabeled 2010 source scans removed
            </span>
            <span className="row-desc">
              Page-1 OCR caught CO404 Sept 2010 (Theory of Automata) and IT405 Sept 2010 (Advances
              in Digital System Design) misfiled under DWDM on dtech2021.
            </span>
          </div>
          <div className="row-right">
            <span>verified</span>
          </div>
        </article>
      </div>
    </section>
  );
}
