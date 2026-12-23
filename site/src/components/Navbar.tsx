import { List } from '@phosphor-icons/react';

export function BrandMark({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 7h14M5 12h9.5M5 17h14" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="18.5" cy="12" r="2.2" fill="#ff5a1f" />
    </svg>
  );
}

export function Navbar({ onBrowse }: { onBrowse: () => void }) {
  return (
    <header className="bar-wrap">
      <div className="bar">
        <a href="#top" className="brand">
          <span className="brand-mark">
            <BrandMark size={16} />
          </span>
          <span>sem 6 pyqs</span>
        </a>

        <nav className="nav-links" aria-label="Primary">
          <a className="nav-link" href="#archive">archive</a>
          <a className="nav-link" href="#gaps">gaps &amp; dspace</a>
          <button type="button" className="btn primary compact" onClick={onBrowse}>
            open archive
          </button>
        </nav>

        <details className="mobile-menu">
          <summary aria-label="Open navigation menu">
            <List size={18} weight="bold" aria-hidden="true" />
          </summary>
          <div className="mobile-sheet">
            <a href="#archive">archive</a>
            <a href="#gaps">gaps &amp; dspace</a>
          </div>
        </details>
      </div>
    </header>
  );
}
