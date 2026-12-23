import type { KeyboardEvent } from 'react';
import type { SubjectMeta } from '../types';

interface SubjectTabsProps {
  subjects: SubjectMeta[];
  activeCode: string;
  totalPapers: number;
  onSelect: (code: string) => void;
}

export function SubjectTabs({ subjects, activeCode, totalPapers, onSelect }: SubjectTabsProps) {
  const tabs = [
    { code: 'ALL', label: 'All subjects', count: totalPapers, accent: '#ff5a1f' },
    ...subjects
      .filter((s) => s.verifiedPaperCount > 0)
      .map((s) => ({
        code: s.code,
        label: s.code,
        count: s.verifiedPaperCount + s.verifiedSolutionCount,
        accent: s.accent,
      })),
  ];

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const idx = tabs.findIndex((t) => t.code === activeCode);
    if (idx === -1) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      onSelect(tabs[(idx + 1) % tabs.length].code);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onSelect(tabs[(idx - 1 + tabs.length) % tabs.length].code);
    }
  }

  return (
    <div
      className="tablist-scroller"
      role="tablist"
      aria-label="Filter PYQ archive by subject"
      onKeyDown={handleKeyDown}
    >
      {tabs.map((tab) => {
        const selected = tab.code === activeCode;
        return (
          <button
            key={tab.code}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            className="subject-tab"
            onClick={() => onSelect(tab.code)}
          >
            {tab.code !== 'ALL' && (
              <span className="code-dot" style={{ background: tab.accent }} aria-hidden="true" />
            )}
            <span>{tab.label}</span>
            <span className="tab-count">{tab.count}</span>
          </button>
        );
      })}
    </div>
  );
}
