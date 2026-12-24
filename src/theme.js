/**
 * Colour belongs to values; the interface draws with ink on a sheet.
 * Canvases cannot read CSS variables, so the two they need are mirrored here.
 */
const LIGHT = {
  ink: '#17151f',
  paper: '#ffffff',
  sheet: '#f3f3f9',
  band: '#e3e3ee',
  mute: '#5b5968',
};
const DARK = {
  ink: '#f4f3f8',
  paper: '#131218',
  sheet: '#1d1b25',
  band: '#2d2a39',
  mute: '#a5a3b3',
};
const KEY = 'sortlab:theme';

export const theme = { ...LIGHT, dark: false };

const system = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;

export function applyTheme() {
  let chosen = null;
  try {
    chosen = localStorage.getItem(KEY);
  } catch {
    /* private browsing */
  }
  const dark = chosen ? chosen === 'dark' : Boolean(system?.matches);
  Object.assign(theme, dark ? DARK : LIGHT, { dark });
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.paper);
}

export function toggleTheme() {
  try {
    localStorage.setItem(KEY, theme.dark ? 'light' : 'dark');
  } catch {
    /* private browsing */
  }
  applyTheme();
}

export const onSystemTheme = (callback) => system?.addEventListener('change', callback);
