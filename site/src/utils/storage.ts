export type ThemeMode = 'dark' | 'light';

const THEME_KEY = 'pyq_theme';
const SOLVED_KEY = 'pyq_solved_v1';

export function loadTheme(): ThemeMode {
  try {
    return window.localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function loadSolvedSet(): Set<string> {
  try {
    const raw = window.localStorage.getItem(SOLVED_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((v): v is string => typeof v === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export function saveSolvedSet(items: Set<string>): void {
  try {
    window.localStorage.setItem(SOLVED_KEY, JSON.stringify(Array.from(items)));
  } catch {
    // Ignore storage errors
  }
}
