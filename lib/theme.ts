// lib/theme.ts
// Colours are CSS variables (defined in app/globals.css), so switching theme is instant,
// has no hydration mismatch and no "dark flash" on load.
export type ThemeName = 'dark' | 'light';
export const THEME_KEY = 'thirteen_theme';

export const palette = {
  bg: 'var(--bg)',
  surface: 'var(--surface)',
  text: 'var(--text)',
  muted: 'var(--muted)',
  border: 'var(--border)',
  input: 'var(--input)',
} as const;

export function readTheme(): ThemeName {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

export function applyTheme(theme: ThemeName): void {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* private mode etc. - theme just won't persist */
  }
}
