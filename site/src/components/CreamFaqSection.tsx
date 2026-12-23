import { useState } from 'react';
import type { ArchiveCatalog } from '../types';
import { writeClipboardText } from '../utils/clipboard';

const DSPACE_URL = 'http://14.139.251.106:8080/jspui/handle/repository/21382';

export function CreamFaqSection({ catalog }: { catalog: ArchiveCatalog }) {
  const [copiedUrl, setCopiedUrl] = useState(false);

  async function handleCopy() {
    const ok = await writeClipboardText(DSPACE_URL);
    if (!ok) return;
    setCopiedUrl(true);
    window.setTimeout(() => setCopiedUrl(false), 1800);
  }

  return (
    <section id="faq" className="cream-band" aria-labelledby="faq-title">
      <div className="cream-grid">
        <div className="cream-left">
          <h2 id="faq-title">Missing papers &amp; archive notes</h2>
          <p>
            Every subject from your DTU 6th semester registration slip is accounted for, along with
            verified exclusions and official library links.
          </p>
        </div>

        <div className="faq-list">
          <details className="faq-item" open>
            <summary>
              <span>Where is CS302a (LLMs &amp; Prompt Engineering)?</span>
              <span className="faq-plus" aria-hidden="true">+</span>
            </summary>
            <div className="faq-body">
              <p>
                CS302a is a newly introduced curriculum subject and does not exist yet on dtech2021
                or open public DTU mirrors. Older codes like CO302 (Compiler Design) and CS302
                (Network Security) cover unrelated subjects and were excluded so nothing wrong mixes
                into your revision.
              </p>
            </div>
          </details>

          <details className="faq-item">
            <summary>
              <span>Why are there no written exam PYQs for MOOC306?</span>
              <span className="faq-plus" aria-hidden="true">+</span>
            </summary>
            <div className="faq-body">
              <p>
                MOOC306 is evaluated through SWAYAM / NPTEL coursework rather than DTU written exam
                papers.
              </p>
              <div className="faq-actions">
                <a
                  className="cream-link"
                  href="https://swayam-quiz.vercel.app/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Open SWAYAM quiz practice ↗
                </a>
              </div>
            </div>
          </details>

          <details className="faq-item">
            <summary>
              <span>How do I check the official DTU Library DSpace repository?</span>
              <span className="faq-plus" aria-hidden="true">+</span>
            </summary>
            <div className="faq-body">
              <p>
                The DTU Central Library hosts year-wise exam papers on DSpace. Open the direct link
                below in a standard desktop browser to search newer 2024–2026 sessions for CS302a,
                HU308, or HU328.
              </p>
              <div className="faq-actions">
                <a className="cream-link" href={DSPACE_URL} target="_blank" rel="noreferrer">
                  Open DTU DSpace ↗
                </a>
                <button type="button" className="cream-link" onClick={handleCopy}>
                  {copiedUrl ? 'URL copied' : 'Copy DSpace URL'}
                </button>
              </div>
            </div>
          </details>

          <details className="faq-item">
            <summary>
              <span>Why are legacy codes like CO404, IT405, and SE417 kept in separate PDFs?</span>
              <span className="faq-plus" aria-hidden="true">+</span>
            </summary>
            <div className="faq-body">
              <p>
                Each department and curriculum revision slightly shifts syllabus emphasis and exam
                structure. Keeping all {catalog.totals.combinedBundles} codes in separate combined
                PDFs lets you prioritize your exact branch code first while still drawing practice
                problems from sibling DTU codes.
              </p>
            </div>
          </details>

          <details className="faq-item">
            <summary>
              <span>What happened to the {catalog.excludedMislabeled.length} mislabeled 2010 papers?</span>
              <span className="faq-plus" aria-hidden="true">+</span>
            </summary>
            <div className="faq-body">
              <p>
                Page-1 OCR verification caught two misfiled 2010 papers on dtech2021: CO404 Sept
                2010 is actually Theory of Automata &amp; Formal Language, and IT405 Sept 2010 is
                Advances in Digital System Design. Both were excluded from the archive.
              </p>
            </div>
          </details>

          <details className="faq-item">
            <summary>
              <span>Can I copy questions and tables directly from the downloaded PDFs too?</span>
              <span className="faq-plus" aria-hidden="true">+</span>
            </summary>
            <div className="faq-body">
              <p>
                Yes. All 23 combined PDFs have an embedded invisible Apple Vision OCR layer across
                every page plus PDF outline bookmarks per exam paper — and the right-hand reader
                pane renders reconstructed tables and reflowed prose ready for one-click copying.
              </p>
            </div>
          </details>
        </div>
      </div>
    </section>
  );
}
