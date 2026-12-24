import { colorForValue } from './palette.js';
export function gridShapeFor(n) {
  if (!Number.isInteger(n) || n <= 0) return { rows: 1, cols: 1 };
  let rows = Math.floor(Math.sqrt(n));
  while (rows > 1 && n % rows !== 0) rows--;
  return { rows, cols: n / rows };
}
export class GridSortView {
  constructor(canvas, { compact = false, palette = 'rainbow' } = {}) {
    this.canvas = canvas;
    this.canvas.dataset && (this.canvas.dataset.viewType = 'grid');
    this.compact = compact;
    this.palette = palette;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.lastValues = [];
    this.width = 1;
    this.height = 1;
    this.hover = -1;
  }
  resize() {
    if (!this.ctx) return;
    const r = this.canvas.getBoundingClientRect(),
      w = Math.max(1, r.width),
      h = Math.max(1, r.height),
      dpr = Math.min(2, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1),
      cw = Math.round(w * dpr),
      ch = Math.round(h * dpr);
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw;
      this.canvas.height = ch;
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.width = w;
    this.height = h;
  }
  draw(
    values,
    { highlight = null, completed = false, finishedAt = 0, now = performance.now() } = {},
  ) {
    if (!this.ctx) return;
    this.resize();
    const ctx = this.ctx,
      w = this.width,
      h = this.height;
    ctx.fillStyle = this.compact ? '#f5f7fb' : '#ffffff';
    ctx.fillRect(0, 0, w, h);
    if (!values.length) return;
    this.lastValues = values;
    const { rows, cols } = gridShapeFor(values.length),
      margin = this.compact ? 7 : Math.min(26, w * 0.05),
      maxW = w - 2 * margin,
      maxH = h - 2 * margin,
      side = Math.max(1, Math.min(maxW / cols, maxH / rows)),
      dw = side * cols,
      dh = side * rows,
      x0 = (w - dw) / 2,
      y0 = (h - dh) / 2,
      max = Math.max(...values, 1),
      min = Math.min(...values),
      gap = side >= 7 ? 1.5 : side >= 3 ? 0.65 : 0;
    ctx.fillStyle = this.compact ? '#ebeff6' : '#f4f7fb';
    ctx.fillRect(x0 - 2, y0 - 2, dw + 4, dh + 4);
    const fraction = completed ? Math.min(1, Math.max(0, (now - finishedAt) / 650)) : 0;
    for (let i = 0; i < values.length; i++) {
      const row = Math.floor(i / cols),
        col = i % cols,
        x = x0 + col * side,
        y = y0 + row * side;
      ctx.fillStyle = colorForValue(values[i], min, max, this.palette);
      ctx.fillRect(x + gap / 2, y + gap / 2, Math.max(0.5, side - gap), Math.max(0.5, side - gap));
      if (!completed && (highlight?.i === i || highlight?.j === i)) {
        ctx.strokeStyle = highlight.t === 's' || highlight.t === 'w' ? '#2563eb' : '#f59e0b';
        ctx.lineWidth = side > 9 ? 2 : 1;
        ctx.strokeRect(
          x + gap / 2 + 0.5,
          y + gap / 2 + 0.5,
          Math.max(1, side - gap - 1),
          Math.max(1, side - gap - 1),
        );
      }
      if (completed && i / values.length <= fraction) {
        ctx.fillStyle = 'rgba(255,255,255,.27)';
        ctx.fillRect(x, y, side, side);
      }
    }
    if (!this.compact && rows > 1 && side > 8) {
      ctx.fillStyle = '#93a0b2';
      ctx.font = '10px sans-serif';
      for (let r = 0; r < rows; r++)
        ctx.fillText(r % 2 ? '←' : '→', Math.max(2, x0 - 17), y0 + (r + 0.65) * side);
    }
  }
  nearestIndex(clientX) {
    const rect = this.canvas.getBoundingClientRect(),
      { rows, cols } = gridShapeFor(this.lastValues.length),
      side = Math.max(
        1,
        Math.min(
          (this.width - (this.compact ? 14 : 52)) / cols,
          (this.height - (this.compact ? 14 : 52)) / rows,
        ),
      );
    return Math.max(
      0,
      Math.min(
        this.lastValues.length - 1,
        Math.floor((clientX - rect.left - (this.width - side * cols) / 2) / side),
      ),
    );
  }
}
