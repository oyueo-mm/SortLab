import { colorForValue } from './palette.js';
import { theme } from './theme.js';

const UNDERSIDE = '#8a7f78';

const SWEEP_MS = 700;

export class BarView {
  constructor(canvas, { compact = false, style = 'bars', palette = 'rainbow' } = {}) {
    this.canvas = canvas;
    this.compact = compact;
    this.style = compact ? 'bars' : style;
    this.palette = palette;
    this.hover = -1;
    this.width = 1;
    this.height = 1;
    this.length = 0;
    this.ctx = canvas.getContext('2d', { alpha: false });
  }

  get padding() {
    return this.compact ? 8 : Math.min(28, this.width * 0.03);
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);
    const width = Math.round(this.width * ratio);
    const height = Math.round(this.height * ratio);
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  /** `signed` marks values whose sign is an orientation, as in burnt pancake sorting. */
  draw(values, { highlight, completed, finishedAt = 0, now = performance.now(), signed } = {}) {
    if (!this.ctx) return;
    this.resize();
    const { ctx, width, height, padding } = this;
    ctx.fillStyle = theme.sheet;
    ctx.fillRect(0, 0, width, height);
    this.length = values.length;
    if (!values.length) return;

    let min = Infinity;
    let max = 1;
    for (const raw of values) {
      const value = Math.abs(raw);
      if (value < min) min = value;
      if (value > max) max = value;
    }

    // With more values than pixels, each column shows the largest value that falls in it.
    const total = values.length;
    const columns = Math.min(total, Math.max(24, Math.floor((width - padding * 2) * 1.5)));
    const columnOf = (index) =>
      index === undefined || index < 0
        ? -1
        : Math.min(columns - 1, Math.floor((index * columns) / total));
    let shown = values;
    if (total > columns) {
      shown = new Float64Array(columns);
      for (let i = 0; i < total; i++) {
        const column = columnOf(i);
        shown[column] = Math.max(shown[column], Math.abs(values[i]));
      }
    }

    const step = (width - padding * 2) / columns;
    const gap = step > 8 ? Math.max(1.5, step * 0.14) : step > 3 ? 1 : 0;
    const body = Math.max(0.6, step - gap);
    const floor = height - (this.compact ? 8 : 26);
    const room = floor - (this.compact ? 34 : 60);
    const active = completed ? [] : [columnOf(highlight?.i), columnOf(highlight?.j)];
    const moving = highlight?.t === 's' || highlight?.t === 'w';
    const sweep = completed ? ((now - finishedAt) / SWEEP_MS) * (columns + 12) - 6 : -99;

    for (let i = 0; i < columns; i++) {
      const value = Math.abs(shown[i]);
      const x = padding + i * step + gap / 2;
      const isActive = i === active[0] || i === active[1];
      const flipped = signed && shown[i] < 0;
      ctx.fillStyle = flipped ? UNDERSIDE : colorForValue(value, min, max, this.palette);
      if (isActive && moving) ctx.fillStyle = theme.ink;

      if (this.style === 'circle') {
        const angle = ((i + 0.5) / columns) * Math.PI * 2 - Math.PI / 2;
        const inner = Math.min(width, height) * 0.1;
        const outer = inner + (value / max) * Math.min(width, height) * 0.36;
        ctx.strokeStyle = isActive ? theme.ink : ctx.fillStyle;
        ctx.lineWidth = Math.max(1, Math.min(9, ((outer * Math.PI * 2) / columns) * 0.7));
        ctx.beginPath();
        ctx.moveTo(width / 2 + Math.cos(angle) * inner, height / 2 + Math.sin(angle) * inner);
        ctx.lineTo(width / 2 + Math.cos(angle) * outer, height / 2 + Math.sin(angle) * outer);
        ctx.stroke();
        continue;
      }

      const tall = Math.max(2, (value / max) * room);
      if (this.style === 'dots') {
        ctx.beginPath();
        ctx.arc(x + body / 2, floor - tall, Math.max(1.4, Math.min(7, body / 2)), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(x, floor - tall, body, tall);
        if (isActive && !moving) {
          const line = Math.max(1.5, Math.min(3, body * 0.18));
          ctx.strokeStyle = theme.ink;
          ctx.lineWidth = line;
          ctx.strokeRect(
            x + line / 2,
            floor - tall + line / 2,
            Math.max(0.6, body - line),
            tall - line,
          );
        }
      }
      if (!this.compact && isActive) {
        ctx.fillStyle = theme.ink;
        ctx.fillRect(x + body / 2 - Math.max(3, body / 2), floor + 6, Math.max(6, body), 3);
      }
      const glow = 1 - Math.abs(i - sweep) / 6;
      if (glow > 0) {
        ctx.fillStyle = `rgba(255,255,255,${(glow * 0.6).toFixed(2)})`;
        ctx.fillRect(x, floor - tall, body, tall);
      }
      if (!this.compact && i === columnOf(this.hover)) {
        ctx.fillStyle = theme.ink;
        ctx.fillRect(x, floor + 6, body, 1);
      }
    }
  }

  nearestIndex(clientX) {
    const rect = this.canvas.getBoundingClientRect();
    const across = (clientX - rect.left - this.padding) / (rect.width - 2 * this.padding);
    return Math.max(0, Math.min(this.length - 1, Math.floor(across * this.length)));
  }
}
