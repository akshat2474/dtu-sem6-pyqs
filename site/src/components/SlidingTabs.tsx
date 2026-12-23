import { useCallback, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { ViewMode } from '../types';

interface SlidingTabsProps {
  value: ViewMode;
  onChange: (next: ViewMode) => void;
  idPrefix: string;
  compact?: boolean;
}

const MODES: Array<{ id: ViewMode; label: string }> = [
  { id: 'code', label: 'By code' },
  { id: 'topic', label: 'By topic' },
];

export function SlidingTabs({ value, onChange, idPrefix, compact = false }: SlidingTabsProps) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, ready: false });

  const syncIndicator = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const active = list.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    if (!active) return;
    setIndicator({ left: active.offsetLeft, width: active.offsetWidth, ready: true });
  }, []);

  useLayoutEffect(() => {
    syncIndicator();
    window.addEventListener('resize', syncIndicator);
    document.fonts?.ready.then(syncIndicator);
    return () => window.removeEventListener('resize', syncIndicator);
  }, [value, syncIndicator]);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const next: ViewMode = value === 'code' ? 'topic' : 'code';
    onChange(next);
    document.getElementById(`${idPrefix}-${next}`)?.focus();
  }

  return (
    <div
      ref={listRef}
      className={`mode-tabs${compact ? ' mode-tabs-compact' : ''}`}
      role="tablist"
      aria-label="Browse archive mode"
      onKeyDown={onKeyDown}
    >
      {MODES.map((m) => (
        <button
          key={m.id}
          id={`${idPrefix}-${m.id}`}
          type="button"
          role="tab"
          className="mode-tab"
          aria-selected={value === m.id}
          tabIndex={value === m.id ? 0 : -1}
          onClick={() => onChange(m.id)}
        >
          {m.label}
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
  );
}
