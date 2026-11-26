/**
 * Theme rules for Tashena.
 * - Default: by the visitor's LOCAL time. Light 07:00 to 18:59, dark 19:00 to 06:59.
 * - A click on the toggle is a manual override for the rest of the session (sessionStorage),
 *   so the next visit starts from the clock again.
 * - While the page is open with no override, re-check once a minute and switch (with the reveal) at 07:00 / 19:00.
 */
export type Theme = 'light' | 'dark';

export const DAY_START_HOUR = 7;
export const NIGHT_START_HOUR = 19;
export const OVERRIDE_KEY = 'tashena-theme';

export function themeForTime(date: Date = new Date()): Theme {
  const h = date.getHours();
  return h >= DAY_START_HOUR && h < NIGHT_START_HOUR ? 'light' : 'dark';
}

export function readOverride(): Theme | null {
  try {
    const v = sessionStorage.getItem(OVERRIDE_KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch {
    return null;
  }
}

export function writeOverride(t: Theme) {
  try {
    sessionStorage.setItem(OVERRIDE_KEY, t);
  } catch {
    /* private mode: ignore */
  }
}

/**
 * Inline script for <head>, run before first paint so the page never flashes the wrong theme.
 * Render it with <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} /> in app/layout.tsx.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var o=sessionStorage.getItem('${OVERRIDE_KEY}');var h=new Date().getHours();var t=(o==='light'||o==='dark')?o:(h>=${DAY_START_HOUR}&&h<${NIGHT_START_HOUR}?'light':'dark');document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme='light';}})();`;
