/**
 * Which theme the app is showing. Light unless the user chose dark in
 * Settings; the operating system's preference is deliberately not consulted.
 *
 * The choice is applied as `data-theme` on <html>, which `theme.css` keys off.
 * `index.html` applies a saved dark choice before first paint, so the key and
 * the attribute here must match the inline script there.
 */
import { useSyncExternalStore } from 'react';
import { getFlag, setFlag } from '../lib/safeStorage';

export type Theme = 'light' | 'dark';

const THEME_KEY = 'stitchworks.theme';
const listeners = new Set<() => void>();
let current: Theme = getFlag(THEME_KEY) === 'dark' ? 'dark' : 'light';

function apply(theme: Theme) {
  if (theme === 'dark') document.documentElement.dataset.theme = 'dark';
  else delete document.documentElement.dataset.theme;
}

export function setTheme(theme: Theme): void {
  current = theme;
  setFlag(THEME_KEY, theme);
  apply(theme);
  listeners.forEach((notify) => notify());
}

/** Put the saved theme on the page. Called once at boot. */
export function startTheme(): void {
  apply(current);
}

export function useTheme(): Theme {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => current,
  );
}
