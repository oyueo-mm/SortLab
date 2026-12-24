import { $, number } from './dom.js';
import { colorForValue } from './palette.js';
import { prefs } from './store.js';
import { theme } from './theme.js';
import { fitCanvas } from './weave.js';

/** Bars per picture. More would be too thin to read at this size. */
const FRAME_ROWS = 24;

/**
 * The scrubber. One sort is shown as a film strip: small pictures of the array from
 * start to end. Several sorts are shown as bars whose length is the number of steps.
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
    this.engines = [];
    this.total = 0;
    this.drawn = '';
    this.input.addEventListener('input', () => onSeek(Number(this.input.value)));
  }

  setEngines(engines) {
    const ready = engines.every((engine) => engine.sealed);
    this.root.classList.toggle('ready', ready);
    this.input.disabled = !ready;
    this.drawn = '';
    this.film = null;
    this.engines = ready ? engines : [];
    this.total = ready ? Math.max(1, ...engines.map((engine) => engine.size)) : 0;
    this.input.max = String(this.total || 1);
  }

  /** Draws the strip once per size, so moving the playhead only copies it. */
  develop(width, height) {
    if (this.film?.width === width && this.film.height === height) return this.film;
    const film = document.createElement('canvas');
    film.width = width;
    film.height = height;
    const context = film.getContext('2d');
    const frames = Math.max(5, Math.round(width / (height * 1.7)));
    const { grid, width: columns, height: rows } = this.engines[0].sample(frames, FRAME_ROWS);
    let max = 1;
    let min = Infinity;
    for (const raw of grid) {
      if (raw !== raw) continue;
      max = Math.max(max, Math.abs(raw));
      min = Math.min(min, Math.abs(raw));
    }
    const cell = width / columns;
    const inset = height * 0.14;
    const bar = (cell - inset * 1.4) / rows;
    for (let frame = 0; frame < columns; frame++)
      for (let row = 0; row < rows; row++) {
        const value = Math.abs(grid[frame * rows + row]);
        if (value !== value) continue;
        const tall = Math.max(1, (value / max) * (height - inset * 2));
        context.fillStyle = colorForValue(value, min, max, prefs.palette);
        context.fillRect(
          frame * cell + inset * 0.7 + row * bar,
          height - inset - tall,
          Math.max(1, bar * 0.82),
          tall,
        );
      }
    this.film = film;
    return film;
  }

  draw(position) {
    const key = `${position}|${this.total}|${this.canvas.clientWidth}x${this.canvas.clientHeight}`;
    if (key === this.drawn) return;
    this.drawn = key;
    const { context, width, height } = fitCanvas(this.canvas);
    context.clearRect(0, 0, width, height);
    if (!this.total) return;
    const head = (position / this.total) * width;
    if (this.engines.length > 1) this.drawLanes(context, width, height, head);
    else {
      const film = this.develop(width, height);
      context.globalAlpha = 0.3;
      context.drawImage(film, 0, 0);
      context.globalAlpha = 1;
      if (head >= 1) context.drawImage(film, 0, 0, head, height, 0, 0, head, height);
    }
    const line = Math.round((window.devicePixelRatio || 1) * 2);
    const x = Math.min(width - line * 1.5, Math.max(line * 1.5, head));
    context.fillStyle = theme.paper;
    context.fillRect(x - line * 1.5, 0, line * 3, height);
    context.fillStyle = theme.ink;
    context.fillRect(x - line / 2, 0, line, height);
    this.input.value = String(position);
    this.input.setAttribute(
      'aria-valuetext',
      `${number(this.total)}단계 중 ${number(position)}단계`,
    );
  }

  drawLanes(context, width, height, head) {
    const lane = height / this.engines.length;
    const thick = Math.min(lane * 0.42, 14 * (window.devicePixelRatio || 1));
    this.engines.forEach(({ size }, index) => {
      const top = index * lane + (lane - thick) / 2;
      const length = Math.max(thick, (size / this.total) * width);
      const fill = (colour, wide) => {
        if (wide <= 0) return;
        context.fillStyle = colour;
        context.beginPath();
        context.roundRect(0, top, wide, thick, Math.min(thick, wide) / 2);
        context.fill();
      };
      fill(theme.band, length);
      fill(theme.ink, Math.min(head, length));
    });
  }
}
