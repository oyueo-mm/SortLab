import { theme } from './theme.js';
import { generateData } from './data.js';
import { ART_PRESETS, ART_BY_ID } from './art-presets.js';
export const IMAGE_MODES = Object.freeze({ strips: '세로 조각', tiles: '타일' });
export const IMAGE_PIECES = Object.freeze({
  strips: [16, 32, 64, 128, 256, 512, 1024, 2048],
  tiles: [16, 64, 256, 1024, 4096, 16384],
});
export const IMAGE_THEMES = Object.freeze({
  ...Object.fromEntries(ART_PRESETS.map(({ id, name }) => [id, name])),
  lake: '호수',
  sunset: '노을',
  aurora: '오로라',
});
export function imageCountFor(mode, preferred = 64, limit = Infinity) {
  const choices =
    mode === 'strips' ? [2, 4, 8, ...IMAGE_PIECES.strips] : [4, ...IMAGE_PIECES.tiles];
  const wanted = Math.min(Number(preferred) || 64, Number.isFinite(limit) ? limit : Infinity);
  return choices.filter((n) => n <= wanted).at(-1) || choices[0];
}
export function imageFrameRect(width, height, sourceWidth, sourceHeight, compact = false) {
  const w = Math.max(1, width),
    h = Math.max(1, height),
    margin = compact ? 4 : Math.min(26, w * 0.04),
    usableW = Math.max(1, w - 2 * margin),
    usableH = Math.max(1, h - 2 * margin),
    aspect = Math.max(1, sourceWidth) / Math.max(1, sourceHeight),
    drawW = Math.min(usableW, usableH * aspect),
    drawH = drawW / aspect;
  return { x: (w - drawW) / 2, y: (h - drawH) / 2, width: drawW, height: drawH };
}
export function imageIndexAt(x, y, frame, count, mode) {
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !count ||
    !frame ||
    x < frame.x ||
    y < frame.y ||
    x >= frame.x + frame.width ||
    y >= frame.y + frame.height
  )
    return -1;
  const col = (x - frame.x) / frame.width;
  if (mode === 'strips') return Math.min(count - 1, Math.floor(col * count + 1e-9));
  const side = Math.round(Math.sqrt(count));
  if (side * side !== count) return -1;
  const row = Math.min(side - 1, Math.floor(((y - frame.y) / frame.height) * side + 1e-9)),
    column = Math.min(side - 1, Math.floor(col * side + 1e-9));
  return row * side + column;
}
export function imageInputFor(_asset, _mode, count, pattern = 'random', seed = Math.random()) {
  const supported = ['ascending', 'descending', 'nearly', 'random'].includes(pattern)
    ? pattern
    : 'random';
  return generateData(count, supported, seed);
}
function artwork(theme) {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 600;
  const c = canvas.getContext('2d');
  const schemes = {
    lake: {
      sky: ['#94d5f5', '#e4ecff', '#fbdbbd'],
      sun: '#fff4d0',
      back: '#747ebb',
      ridge: '#405b91',
      front: '#23456d',
      water: ['#6587aa', '#163c6d'],
      ground: '#18345c',
    },
    sunset: {
      sky: ['#432b72', '#f57b79', '#f4cba0'],
      sun: '#ffe9ae',
      back: '#73508a',
      ridge: '#693f6f',
      front: '#322b58',
      water: ['#d4769b', '#3b3065'],
      ground: '#262547',
    },
    aurora: {
      sky: ['#07162b', '#225377', '#3b7a83'],
      sun: '#a4fde9',
      back: '#1b5271',
      ridge: '#204465',
      front: '#102b4a',
      water: ['#2e8f8a', '#0e2e54'],
      ground: '#0c2842',
    },
  };
  const p = schemes[theme] || schemes.lake;
  let g = c.createLinearGradient(0, 0, 0, 440);
  p.sky.forEach((col, i) => g.addColorStop(i / (p.sky.length - 1), col));
  c.fillStyle = g;
  c.fillRect(0, 0, 960, 600);
  let seed = theme === 'lake' ? 737 : theme === 'sunset' ? 1213 : 991;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  if (theme === 'aurora') {
    for (let j = 0; j < 4; j++) {
      const grad = c.createLinearGradient(150 + j * 145, 0, 640 + j * 75, 440);
      grad.addColorStop(0, 'rgba(70,244,185,0)');
      grad.addColorStop(0.5, 'rgba(104,238,190,.35)');
      grad.addColorStop(1, 'rgba(73,110,231,0)');
      c.fillStyle = grad;
      c.beginPath();
      c.moveTo(-120 + j * 210, 0);
      c.bezierCurveTo(90 + j * 200, 160, 180 + j * 190, 95, 300 + j * 190, 0);
      c.lineTo(400 + j * 190, 0);
      c.bezierCurveTo(240 + j * 180, 130, 150 + j * 200, 220, -10 + j * 220, 0);
      c.fill();
    }
    for (let i = 0; i < 140; i++) {
      c.fillStyle = 'rgba(233,255,255,' + (0.25 + rand() * 0.65) + ')';
      c.fillRect(rand() * 960, rand() * 310, 1 + rand() * 1.7, 1 + rand() * 1.7);
    }
  }
  const sx = theme === 'sunset' ? 650 : 730,
    sy = theme === 'sunset' ? 205 : theme === 'aurora' ? 136 : 165,
    r = theme === 'sunset' ? 74 : theme === 'aurora' ? 23 : 55;
  const glow = c.createRadialGradient(sx, sy, 4, sx, sy, 170);
  glow.addColorStop(0, theme === 'aurora' ? 'rgba(124,255,213,.35)' : 'rgba(255,245,218,.55)');
  glow.addColorStop(1, 'rgba(255,245,218,0)');
  c.fillStyle = glow;
  c.fillRect(sx - 180, sy - 180, 360, 360);
  c.fillStyle = p.sun;
  c.beginPath();
  c.arc(sx, sy, r, 0, Math.PI * 2);
  c.fill();
  const ridge = (base, amp, color, shift, detail) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, 600);
    c.lineTo(0, base);
    for (let x = 0; x <= 960; x += 12) {
      const v =
        Math.sin(x / 135 + shift) * amp * 0.55 +
        Math.sin(x / 65 + shift * 2) * amp * 0.28 +
        Math.sin(x / 29 + shift) * amp * 0.13;
      const peaks = Math.abs(Math.sin(x / 210 + shift)) * amp * 0.75;
      c.lineTo(x, base - v - peaks - (rand() - 0.5) * detail);
    }
    c.lineTo(960, 600);
    c.closePath();
    c.fill();
  };
  ridge(349, 90, p.back, 1.1, 12);
  ridge(407, 89, p.ridge, 3.4, 15);
  const water = c.createLinearGradient(0, 401, 0, 600);
  water.addColorStop(0, p.water[0]);
  water.addColorStop(1, p.water[1]);
  c.fillStyle = water;
  c.fillRect(0, 414, 960, 186);
  for (let i = 0; i < 350; i++) {
    const y = 421 + rand() * 180,
      len = 12 + rand() * 145,
      x = rand() * 960;
    const centerWeight = Math.max(0, 1 - Math.abs(x - sx) / 430);
    c.fillStyle = 'rgba(253,237,206,' + (centerWeight * (0.06 + rand() * 0.21)).toFixed(3) + ')';
    c.fillRect(x, y, len, 1 + rand() * 1.5);
  }
  ridge(536, 26, p.front, 2.7, 2);
  c.fillStyle = p.ground;
  c.beginPath();
  c.moveTo(0, 510);
  c.bezierCurveTo(165, 500, 165, 560, 315, 600);
  c.lineTo(0, 600);
  c.closePath();
  c.fill();
  c.beginPath();
  c.moveTo(960, 505);
  c.bezierCurveTo(800, 505, 790, 560, 710, 600);
  c.lineTo(960, 600);
  c.closePath();
  c.fill();
  for (let i = 0; i < 68; i++) {
    const x = i < 34 ? rand() * 178 : 820 + rand() * 140,
      y = 478 + rand() * 86,
      size = 9 + rand() * 28;
    c.fillStyle = 'rgba(9,40,55,' + (0.42 + rand() * 0.45) + ')';
    c.beginPath();
    c.moveTo(x, y - size);
    c.lineTo(x - size * 0.4, y + size * 0.25);
    c.lineTo(x - size * 0.16, y + size * 0.25);
    c.lineTo(x - size * 0.5, y + size * 0.6);
    c.lineTo(x + size * 0.5, y + size * 0.6);
    c.lineTo(x + size * 0.16, y + size * 0.25);
    c.lineTo(x + size * 0.4, y + size * 0.25);
    c.closePath();
    c.fill();
  }
  return canvas;
}
export function normalizeImage(image) {
  const sw = image.naturalWidth || image.width,
    sh = image.naturalHeight || image.height;
  if (!(sw > 0 && sh > 0)) throw new Error('이미지 크기를 읽을 수 없습니다.');
  const scale = Math.min(960 / sw, 600 / sh),
    canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(sw * scale));
  canvas.height = Math.max(1, Math.round(sh * scale));
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}
export class SortImageAsset {
  constructor(canvas, name = '호수') {
    this.canvas = canvas;
    this.name = name;
  }
  static sample(theme = 'lake') {
    return new SortImageAsset(artwork(theme), IMAGE_THEMES[theme] || '호수');
  }
  static fromImage(image, name = '내 이미지') {
    return new SortImageAsset(normalizeImage(image), name);
  }
  static async preset(theme) {
    if (!ART_BY_ID[theme]) return SortImageAsset.sample(theme);
    const art = ART_BY_ID[theme],
      image = new Image();
    image.decoding = 'async';
    image.crossOrigin = 'anonymous';
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error(art.name + ' 이미지를 불러올 수 없습니다.'));
      image.src = './' + art.url;
    });
    return SortImageAsset.fromImage(image, art.name);
  }
}

// For high-density tiles, copy source pixel blocks in bulk rather than issuing 16,384 drawImage calls per frame.
export function remapTilePixels(
  source,
  side,
  tileSize,
  keys,
  target = new Uint32Array(source.length),
) {
  const rasterWidth = side * tileSize;
  if (
    keys.length !== side * side ||
    source.length !== rasterWidth * rasterWidth ||
    target.length !== source.length
  )
    throw new RangeError('타일 래스터 크기가 맞지 않습니다.');
  for (let index = 0; index < keys.length; index++) {
    const from = Math.round(keys[index]) - 1;
    if (from < 0 || from >= keys.length)
      throw new RangeError('타일 원본 위치가 올바르지 않습니다.');
    const sourceX = (from % side) * tileSize,
      sourceY = Math.floor(from / side) * tileSize,
      targetX = (index % side) * tileSize,
      targetY = Math.floor(index / side) * tileSize;
    for (let row = 0; row < tileSize; row++) {
      const sourceStart = (sourceY + row) * rasterWidth + sourceX,
        targetStart = (targetY + row) * rasterWidth + targetX;
      target.set(source.subarray(sourceStart, sourceStart + tileSize), targetStart);
    }
  }
  return target;
}
export class ImageSortView {
  constructor(canvas, { asset, mode = 'strips', compact = false } = {}) {
    this.canvas = canvas;
    this.asset = asset;
    this.mode = mode;
    this.compact = compact;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.hover = -1;
    this.lastValues = [];
    this.width = 0;
    this.height = 0;
    this.lastSequence = null;
    this.lastCompleted = false;
    this.lastMark = -1;
    this.lastDrawAt = 0;
    this.frame = null;
    this.tileSurface = null;
    this.tileContext = null;
    this.tileSource = null;
    this.tileBuffer = null;
    this.tileTarget = null;
    this.tileSide = 0;
  }
  resize() {
    if (!this.ctx) return false;
    const rect = this.canvas.getBoundingClientRect(),
      w = Math.max(1, rect.width),
      h = Math.max(1, rect.height),
      dpr = Math.min(2, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1);
    const pw = Math.round(w * dpr),
      ph = Math.round(h * dpr),
      changed = this.canvas.width !== pw || this.canvas.height !== ph;
    if (changed) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.width = w;
    this.height = h;
    return changed;
  }
  nearestIndex(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect(),
      frame = imageFrameRect(
        rect.width,
        rect.height,
        this.asset.canvas.width,
        this.asset.canvas.height,
        this.compact,
      );
    return imageIndexAt(
      clientX - rect.left,
      clientY - rect.top,
      frame,
      this.lastValues.length,
      this.mode,
    );
  }
  prepareTileBuffer(side) {
    if (this.tileSurface && this.tileSide === side) return;
    const tilePixels = side >= 128 ? 4 : 8,
      dimension = side * tilePixels,
      sourceCanvas = document.createElement('canvas');
    sourceCanvas.width = dimension;
    sourceCanvas.height = dimension;
    const sourceCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
    sourceCtx.drawImage(this.asset.canvas, 0, 0, dimension, dimension);
    const pixels = sourceCtx.getImageData(0, 0, dimension, dimension);
    this.tileSource = new Uint32Array(pixels.data.buffer);
    this.tileSurface = document.createElement('canvas');
    this.tileSurface.width = dimension;
    this.tileSurface.height = dimension;
    this.tileContext = this.tileSurface.getContext('2d');
    this.tileBuffer = this.tileContext.createImageData(dimension, dimension);
    this.tileTarget = new Uint32Array(this.tileBuffer.data.buffer);
    this.tileSide = side;
  }
  draw(
    values,
    {
      highlight = null,
      completed = false,
      finishedAt = 0,
      now = performance.now(),
      sequence = null,
    } = {},
  ) {
    if (!this.ctx || !this.asset || !values.length) return;
    const resized = this.resize(),
      sweep = completed ? Math.min(1, (now - finishedAt) / 680) : 0,
      mark = completed ? Math.round(sweep * 100) : -1;
    if (
      !resized &&
      this.lastSequence === sequence &&
      this.lastCompleted === completed &&
      this.lastMark === mark
    )
      return;
    const n = values.length;
    if (n >= 4096 && !resized && !completed && this.lastDrawAt && now - this.lastDrawAt < 40)
      return;
    this.lastDrawAt = now;
    this.lastSequence = sequence;
    this.lastCompleted = completed;
    this.lastMark = mark;
    this.lastValues = values;
    const ctx = this.ctx,
      w = this.width,
      h = this.height,
      frame = imageFrameRect(w, h, this.asset.canvas.width, this.asset.canvas.height, this.compact),
      { x, y, width: drawW, height: drawH } = frame;
    this.frame = frame;
    ctx.fillStyle = theme.sheet;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, drawW, drawH, this.compact ? 4 : 10);
    else ctx.rect(x, y, drawW, drawH);
    ctx.clip();
    ctx.fillStyle = '#fff';
    ctx.fillRect(x, y, drawW, drawH);
    if (this.mode === 'strips') {
      const sxw = this.asset.canvas.width / n,
        dw = drawW / n;
      for (let i = 0; i < n; i++) {
        const key = Math.round(values[i]) - 1;
        if (key < 0 || key >= n) continue;
        const dx = x + i * dw,
          dxNext = x + (i + 1) * dw;
        ctx.drawImage(
          this.asset.canvas,
          key * sxw,
          0,
          sxw,
          this.asset.canvas.height,
          dx,
          y,
          dxNext - dx + 0.3,
          drawH,
        );
      }
    } else if (this.mode === 'tiles') {
      const side = Math.round(Math.sqrt(n));
      if (side * side !== n) {
        ctx.restore();
        return;
      }
      if (n >= 4096 && typeof document !== 'undefined') {
        this.prepareTileBuffer(side);
        remapTilePixels(
          this.tileSource,
          side,
          this.tileSurface.width / side,
          values,
          this.tileTarget,
        );
        this.tileContext.putImageData(this.tileBuffer, 0, 0);
        ctx.drawImage(this.tileSurface, x, y, drawW, drawH);
      } else {
        const sw = this.asset.canvas.width / side,
          sh = this.asset.canvas.height / side,
          tw = drawW / side,
          th = drawH / side;
        for (let i = 0; i < n; i++) {
          const key = Math.round(values[i]) - 1;
          if (key < 0 || key >= n) continue;
          ctx.drawImage(
            this.asset.canvas,
            (key % side) * sw,
            Math.floor(key / side) * sh,
            sw,
            sh,
            x + (i % side) * tw,
            y + Math.floor(i / side) * th,
            tw + 0.4,
            th + 0.4,
          );
        }
      }
    }
    if (!completed && highlight) {
      ctx.strokeStyle =
        highlight.t === 's' || highlight.t === 'w'
          ? 'rgba(255,255,255,.96)'
          : 'rgba(255,215,120,.96)';
      ctx.lineWidth = this.compact ? 1.5 : 2;
      const side = Math.round(Math.sqrt(n));
      for (const i of [highlight.i, highlight.j]) {
        if (!Number.isInteger(i) || i < 0 || i >= n) continue;
        if (this.mode === 'strips') {
          const dx = x + (i * drawW) / n;
          ctx.strokeRect(dx + 1, y + 1, Math.max(1, drawW / n - 2), Math.max(1, drawH - 2));
        } else {
          const tw = drawW / side,
            th = drawH / side;
          ctx.strokeRect(
            x + (i % side) * tw + 1,
            y + Math.floor(i / side) * th + 1,
            Math.max(1, tw - 2),
            Math.max(1, th - 2),
          );
        }
      }
    }
    if (completed) {
      ctx.fillStyle = 'rgba(255,255,255,.15)';
      ctx.fillRect(x, y, drawW * sweep, drawH);
    }
    ctx.restore();
    ctx.strokeStyle = completed ? theme.ink : 'rgba(23,21,31,.16)';
    ctx.lineWidth = completed ? 2 : 1;
    ctx.strokeRect(x + 0.5, y + 0.5, drawW - 1, drawH - 1);
  }
}
