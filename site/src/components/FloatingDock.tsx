import type { ViewMode } from '../types';
import type { ThemeMode } from '../utils/storage';
import { SlidingTabs } from './SlidingTabs';

interface FloatingDockProps {
  visible: boolean;
  activeSubject: string;
  viewMode: ViewMode;
  theme: ThemeMode;
  onModeChange: (next: ViewMode) => void;
  onSearchClick: () => void;
  onThemeToggle: () => void;
}

export function FloatingDock({
  visible,
  activeSubject,
  viewMode,
  theme,
  onModeChange,
  onSearchClick,
  onThemeToggle,
}: FloatingDockProps) {
  return (
    <div className={`floating-dock-wrap${visible ? ' visible' : ''}`} aria-hidden={!visible}>
      <nav className="floating-dock" aria-label="Quick navigation bar">
        <a href="#top" className="dock-brand" tabIndex={visible ? 0 : -1}>
          <span>sem 6</span>
          <span className="dock-sep" aria-hidden="true">
            /
          </span>
          <span className="dock-active">{activeSubject}</span>
        </a>

        <div className="dock-center">
          <SlidingTabs value={viewMode} onChange={onModeChange} idPrefix="dock-tab" compact />
        </div>

        <div className="dock-actions">
          <button
            type="button"
            className="dock-btn"
            tabIndex={visible ? 0 : -1}
            onClick={onSearchClick}
          >
            <span>search</span>
            <kbd className="dock-kbd">⌘K</kbd>
          </button>
          <button
            type="button"
            className="dock-btn dock-theme-btn"
            tabIndex={visible ? 0 : -1}
            onClick={onThemeToggle}
            aria-label={theme === 'dark' ? 'Switch to Archival Paper light mode' : 'Switch to Slate Mist dark mode'}
          >
            {theme === 'dark' ? 'paper' : 'slate'}
          </button>
        </div>
      </nav>
    </div>
  );
}
