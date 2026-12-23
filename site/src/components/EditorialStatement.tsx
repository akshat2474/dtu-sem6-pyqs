import { useEffect, useRef, useState } from 'react';

const SEGMENTS: Array<{ text: string; chip?: boolean }> = [
  { text: 'Every' },
  { text: 'DTU' },
  { text: 'paper' },
  { text: 'across' },
  { text: 'CS304n', chip: true },
  { text: 'MG302n', chip: true },
  { text: 'IT308', chip: true },
  { text: 'HU308', chip: true },
  { text: 'and' },
  { text: 'HU328', chip: true },
  { text: 'is' },
  { text: 'verified' },
  { text: 'by' },
  { text: 'page-one' },
  { text: 'OCR,' },
  { text: 'separated' },
  { text: 'by' },
  { text: 'exact' },
  { text: 'code,' },
  { text: 'and' },
  { text: 'rebuilt' },
  { text: 'with' },
  { text: 'copyable' },
  { text: 'tables' },
  { text: '—' },
  { text: 'so' },
  { text: 'exam' },
  { text: 'week' },
  { text: 'stays' },
  { text: 'calm.' },
];

export function EditorialStatement() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [litCount, setLitCount] = useState(0);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setLitCount(SEGMENTS.length);
      return;
    }

    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const progress = Math.min(1, Math.max(0, (vh * 0.85 - rect.top) / (vh * 0.72)));
      setLitCount(Math.round(progress * SEGMENTS.length));
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section ref={sectionRef} className="story-band" aria-label="Archive statement">
      <div className="story-inner">
        <p className="story-text">
          {SEGMENTS.map((seg, idx) => (
            <span
              key={`${seg.text}-${idx}`}
              className={`story-word${idx < litCount ? ' lit' : ''}`}
            >
              {seg.chip ? <span className="story-chip">{seg.text}</span> : seg.text}{' '}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
