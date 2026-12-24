export const PALETTES = Object.freeze({
  rainbow: [
    [49, 58, 166],
    [33, 134, 214],
    [42, 184, 160],
    [245, 199, 72],
    [240, 98, 72],
  ],
  blue: [
    [190, 216, 252],
    [84, 146, 240],
    [22, 48, 132],
  ],
  purple: [
    [72, 62, 190],
    [186, 88, 212],
    [255, 158, 142],
  ],
});
export const PALETTE_LABELS = Object.freeze({ rainbow: '레인보우', blue: '블루', purple: '퍼플' });

function channels(ratio, stops) {
  const x = ratio * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  const t = x - i;
  return stops[i].map((v, c) => Math.round(v + (stops[i + 1][c] - v) * t));
}

export function colorForValue(value, min, max, palette = 'rainbow') {
  const ratio = max > min ? Math.max(0, Math.min(1, (value - min) / (max - min))) : 0.5;
  return `rgb(${channels(ratio, PALETTES[palette] || PALETTES.rainbow).join(',')})`;
}

/** Dark or white lettering, whichever reads better on a bar of this colour. */
export function inkOn(colour) {
  const [r, g, b] = colour.match(/\d+/g).map((part) => {
    const c = part / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.19 ? '#17151f' : '#ffffff';
}

/** 256 packed RGBA pixels, for writing weaves straight into image data. */
const tables = new Map();
export function pixelTable(palette = 'rainbow') {
  if (!tables.has(palette)) {
    const bytes = new Uint8ClampedArray(256 * 4);
    for (let i = 0; i < 256; i++)
      bytes.set([...channels(i / 255, PALETTES[palette] || PALETTES.rainbow), 255], i * 4);
    tables.set(palette, new Uint32Array(bytes.buffer));
  }
  return tables.get(palette);
}
