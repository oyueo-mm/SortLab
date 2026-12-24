const paths = {
  panel: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z"/><path d="M9 21v-8h6v8"/>',
  bars: '<path d="M4 20V12M9 20V7M14 20V4M19 20V10"/>',
  compare:
    '<rect x="2" y="3" width="9" height="18" rx="1.5"/><rect x="13" y="3" width="9" height="18" rx="1.5"/>',
  guide: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  book: '<path d="M12 7c-3-2-6-2-10-2v15c4 0 7 0 10 2 3-2 6-2 10-2V5c-4 0-7 0-10 2Zm0 0v15"/>',
  settings: '<path d="M4 7h16M4 17h16M8 4v6M16 14v6"/>',
  volume: '<path d="M11 5 6 9H3v6h3l5 4V5ZM15 9a5 5 0 0 1 0 6M18 6a9 9 0 0 1 0 12"/>',
  mute: '<path d="M11 5 6 9H3v6h3l5 4V5ZM17 9l5 6m0-6-5 6"/>',
  play: '<path d="m8 5 12 7-12 7V5Z"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>',
  shuffle:
    '<path d="M3 7h3c6 0 6 10 12 10h3M18 14l3 3-3 3M3 17h3c2 0 3-1 4-3M18 4l3 3-3 3M14 10c1-2 2-3 4-3h3"/>',
  'step-back': '<path d="M5 5v14m14-14L8 12l11 7V5Z"/>',
  'step-forward': '<path d="M19 5v14M5 5l11 7-11 7V5Z"/>',
  reset: '<path d="M3 10a9 9 0 1 1 3 8M3 4v6h6"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  shrink: '<path d="M3 8h5V3m13 5h-5V3M8 21v-5H3m13 5v-5h5"/>',
  close: '<path d="m18 6-12 12M6 6l12 12"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
  github:
    '<path d="M9 19c-4 1-4-2-6-2m13 4v-3a3 3 0 0 0-.8-2.4c3.1-.3 6.4-1.5 6.4-7a5.5 5.5 0 0 0-1.5-3.7c.2-1.1.2-2.3-.2-3.4 0 0-1.2-.4-3.9 1.5a13 13 0 0 0-7 0C6.3 1 5.1 1.4 5.1 1.4c-.4 1.1-.4 2.3-.2 3.4A5.5 5.5 0 0 0 3.4 8.5c0 5.5 3.3 6.7 6.4 7A3 3 0 0 0 9 18v3"/>',
  dots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  arrow: '<path d="M5 12h14m-7-7 7 7-7 7"/>',
  headphones: '<path d="M3 15v-3a9 9 0 0 1 18 0v3M3 15v4h4v-7H3Zm14-3v7h4v-7Z"/>',
  square: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
  filter: '<path d="M4 6h16M7 12h10m-7 6h4"/>',
  copy: '<rect x="7" y="7" width="14" height="14" rx="2"/><path d="M17 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h2"/>',
  sparkles:
    '<path d="m12 3 1.8 6.2L20 11l-6.2 1.8L12 19l-1.8-6.2L4 11l6.2-1.8L12 3Zm7 14 .6 2.4L22 20l-2.4.6L19 23l-.6-2.4L16 20l2.4-.6L19 17Z"/>',
  sound: '<path d="M3 16V8m4 11V5m4 15V4m4 12V8m4 13V3"/>',
  hand: '<path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11m0-6.5a1.5 1.5 0 0 1 3 0V11m0-4.5a1.5 1.5 0 0 1 3 0V12m0-2.5a1.5 1.5 0 0 1 3 0V15a6.5 6.5 0 0 1-6.5 6.5c-3 0-4.5-1.2-6-3.5l-3-4.8a1.5 1.5 0 0 1 2.4-1.7L8 13.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>',
  download: '<path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/>',
  quiz: '<path d="M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 17.5h.01"/><circle cx="12" cy="12" r="9.5"/>',
};
export function icon(name, size = 19) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name] || paths.dots}</svg>`;
}
