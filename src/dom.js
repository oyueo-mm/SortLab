export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export const escapeHtml = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (letter) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[letter],
  );

export const number = (value) => Math.round(value).toLocaleString('ko-KR');

/** Catalogue notes are stored without a final period. */
export const sentence = (text) => (/[.!?]$/.test(text) ? text : `${text}.`);

export const prefersStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let timer;
export function toast(message) {
  const host = $('#toast');
  if (!host) return;
  host.textContent = message;
  host.classList.add('show');
  clearTimeout(timer);
  timer = setTimeout(() => host.classList.remove('show'), 4200);
}
