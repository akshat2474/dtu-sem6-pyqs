import { useState } from 'react';
import { ArrowUpRight, Check, Copy } from '@phosphor-icons/react';
import type { ArchiveCatalog } from '../types';
import { writeClipboardText } from '../utils/clipboard';

const DSPACE_URL = 'http://14.139.251.106:8080/jspui/handle/repository/21382';

export function GapsSection({ catalog }: { catalog: ArchiveCatalog }) {
  const [copiedUrl, setCopiedUrl] = useState(false);

  async function handleCopyDspace() {
    const ok = await writeClipboardText(DSPACE_URL);
    if (!ok) return;
    setCopiedUrl(true);
    window.setTimeout(() => setCopiedUrl(false), 1800);
  }

  return (
    <section id="gaps" className="section-block wrap">
      <div className="section-head">
        <h2 className="section-h2">what is missing, and where to look next</h2>
        <p className="section-sub">
          every registered subject from your 6th semester slip is accounted for. two subjects are
          absent from public archives, and two mislabeled 2010 source scans were removed after OCR
          verification.
        </p>
      </div>

      <div className="steps-grid">
        <article className="step-card">
          <span className="step-num">01 · CS302a</span>
          <h3>LLMs &amp; Prompt Engineering</h3>
          <p>
            Not found on dtech2021 or open public DTU mirrors yet. Because it is a newer curriculum
            subject, older codes like CO302 (Compiler Design) and CS302 (Network Security) are
            unrelated and were excluded.
          </p>
        </article>

        <article className="step-card">
          <span className="step-num">02 · DTU Library DSpace</span>
          <h3>Official exam papers repository</h3>
          <p>
            Open this link directly in your desktop browser to check year-wise 2024 to 2026 uploads
            for CS302a, HU308, and HU328.
          </p>
          <div className="dspace-box">
            <span className="dspace-url">{DSPACE_URL}</span>
            <button
              type="button"
              className="icon-btn"
              onClick={handleCopyDspace}
              aria-label="Copy DTU DSpace URL"
            >
              {copiedUrl ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
          <div>
            <a
              className="btn compact"
              href={DSPACE_URL}
              target="_blank"
              rel="noreferrer"
            >
              <span>open dspace</span>
              <ArrowUpRight size={14} />
            </a>
          </div>
        </article>

        <article className="step-card">
          <span className="step-num">03 · MOOC306 &amp; Audit</span>
          <h3>MOOC course + OCR exclusions</h3>
          <p>
            MOOC306 has no DTU written exam PYQs; practice SWAYAM quizzes at{' '}
            <a
              href="https://swayam-quiz.vercel.app/"
              target="_blank"
              rel="noreferrer"
              style={{ textDecoration: 'underline', textUnderlineOffset: '3px', color: '#fff' }}
            >
              swayam-quiz.vercel.app
            </a>
            . Also excluded {catalog.excludedMislabeled.length} mislabeled 2010 scans caught by OCR
            (Automata under CO404, Digital System Design under IT405).
          </p>
        </article>
      </div>
    </section>
  );
}
