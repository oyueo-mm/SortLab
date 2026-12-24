import { $, number } from './dom.js';
import { fitCanvas, weaveBitmap } from './weave.js';
import { theme } from './theme.js';
import { prefs } from './store.js';

/**
 * The scrubber. Each engine's weave is a track, and track lengths share one scale,
 * so in a comparison the shorter weave is the sort that needed fewer steps.
 */
export class Timeline {
  constructor(root, { onSeek }) {
    root.classList.add('timeline');
    root.innerHTML = `<canvas aria-hidden="true"></canvas>
      <input type="range" min="0" max="1" value="0" step="1" aria-label="정렬 과정 위치" disabled />
      <span class="timeline-wait">과정을 기록하는 중</span>`;
    this.root = root;
    this.canvas = $('canvas', root);
    this.input = $('input', root);
    this.tracks = [];
    this.total = 0;
    this.drawn = '';
    this.input.addEventListener('input', () => onSeek(Number(this.input.value)));
  }

  setEngines(engines) {
    const ready = engines.every((engine) => engine.sealed);
    this.root.classList.toggle('ready', ready);
    this.input.disabled = !ready;
    this.drawn = '';
    this.total = ready ? Math.max(1, ...engines.map((engine) => engine.size)) : 0;
    this.input.max = String(this.total || 1);
    const columns = Math.min(1600, Math.round(this.canvas.clientWidth * 2) || 800);
    this.tracks = ready
      ? engines.map((engine) => ({
          size: engine.size,
          bitmap: weaveBitmap(engine.sample(columns, 96), prefs.palette),
        }))
      : [];
  }

  draw(position) {
    const key = `${position}|${this.total}|${this.canvas.clientWidth}x${this.canvas.clientHeight}`;
    if (key === this.drawn) return;
    this.drawn = key;
    const { context, width, height } = fitCanvas(this.canvas);
    context.clearRect(0, 0, width, height);
    if (!this.total) return;
    const gap = this.tracks.length > 1 ? Math.round(height * 0.05) : 0;
    const tall = (height - gap * (this.tracks.length - 1)) / this.tracks.length;
    const head = Math.round((position / this.total) * width);
    this.tracks.forEach(({ size, bitmap }, index) => {
      const top = Math.round(index * (tall + gap));
      const length = Math.max(2, (size / this.total) * width);
      context.globalAlpha = 0.32;
      context.drawImage(bitmap, 0, top, length, tall);
      context.globalAlpha = 1;
      context.save();
      context.beginPath();
      context.rect(0, top, head, tall);
      context.clip();
      context.drawImage(bitmap, 0, top, length, tall);
      context.restore();
    });
    const line = Math.max(2, Math.round((window.devicePixelRatio || 1) * 1.5));
    context.fillStyle = theme.paper;
    context.fillRect(
      Math.min(width - line * 3, Math.max(0, head - line * 1.5)),
      0,
      line * 3,
      height,
    );
    context.fillStyle = theme.ink;
    context.fillRect(Math.min(width - line * 2, Math.max(line, head - line / 2)), 0, line, height);
    this.input.value = String(position);
    this.input.setAttribute(
      'aria-valuetext',
      `${number(this.total)}단계 중 ${number(position)}단계`,
    );
  }
}
