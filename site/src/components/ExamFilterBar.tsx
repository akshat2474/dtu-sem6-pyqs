import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { ExamFilter } from '../types';

const EXAM_FILTERS: Array<{ id: ExamFilter; label: string }> = [
  { id: 'ALL', label: 'All exams' },
  { id: 'MidSem', label: 'Mid Sem' },
  { id: 'EndSem', label: 'End Sem' },
  { id: 'Supplementary', label: 'Supp' },
];

interface ExamFilterBarProps {
  value: ExamFilter;
  onChange: (next: ExamFilter) => void;
  summaryText: string;
}

export function ExamFilterBar({ value, onChange, summaryText }: ExamFilterBarProps) {
  const groupRef = useRef<HTMLDivElement | null>(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, ready: false });

  const syncIndicator = useCallback(() => {
    const group = groupRef.current;
    if (!group) return;
    const active = group.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if (!active) return;
    setIndicator({ left: active.offsetLeft, width: active.offsetWidth, ready: true });
  }, []);

  useLayoutEffect(() => {
    syncIndicator();
    window.addEventListener('resize', syncIndicator);
    document.fonts?.ready.then(syncIndicator);
    return () => window.removeEventListener('resize', syncIndicator);
  }, [value, syncIndicator]);

  return (
    <div className="exam-filter-bar" role="group" aria-label="Filter by exam type">
      <div ref={groupRef} className="exam-filter-buttons">
        {EXAM_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className="exam-filter-btn"
            aria-pressed={value === f.id}
            onClick={() => onChange(f.id)}
          >
            {f.label}
          </button>
        ))}
        <span
          className={`sliding-underline${indicator.ready ? ' ready' : ''}`}
          style={{
            transform: `translateX(${indicator.left}px)`,
            width: `${indicator.width}px`,
          }}
          aria-hidden="true"
        />
      </div>
      <span className="exam-filter-meta">{summaryText}</span>
    </div>
  );
}
