import { Cast, lastChanges } from './cast.js';
import { prefersStill } from './dom.js';
import { colorForValue, inkOn } from './palette.js';
import { theme } from './theme.js';

const UNDERSIDE = '#8a7f78';

const SWEEP_MS = 700;

/** Up to this many bars, each one is drawn as an object that slides to its new place. */
const TRAVEL_LIMIT = 120;
/** Above this many steps a second, sliding would only smear. */
const TRAVEL_RATE = 400;
const LABEL_WIDTH = 19;
const HOP_MS = 260;
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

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
    this.cast = null;
    this.engine = null;
    this.at = 0;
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
  draw(
    values,
    {
      highlight,
      completed,
      finishedAt = 0,
      now = performance.now(),
      signed,
      engine,
      rate = 10,
      marks = !this.compact,
      picked,
    } = {},
  ) {
    if (!this.ctx) return;
    this.resize();
    if (
      engine &&
      this.style === 'bars' &&
      engine.initial.length <= TRAVEL_LIMIT &&
      rate <= TRAVEL_RATE &&
      values.length
    ) {
      this.follow(engine, values, now, rate);
      this.paint(now, {
        active: completed ? null : highlight,
        finishedAt: completed ? finishedAt : 0,
        signed,
        position: engine.position,
        marks,
        picked,
      });
      return;
    }
    this.cast = null;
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

  /** Brings the travelling bars up to the engine's position. */
  follow(engine, values, now, rate) {
    const delta = engine.position - this.at;
    const still = prefersStill();
    if (!this.cast) {
      this.cast = new Cast(values);
      this.pivot = this.range = null;
    } else if (engine !== this.engine) {
      this.send(this.cast.settle(values), now, still ? 0 : 520);
    } else if (delta > 0 && delta <= 24) {
      const time = still ? 0 : Math.max(70, Math.min(420, 1700 / rate));
      for (let at = this.at; at < engine.position; at++) {
        const op = engine.eventAt(at);
        this.send(this.cast.apply(op), now, time, op.t === 's');
        this.note(op);
      }
    } else if (delta) {
      const undone = delta === -1 && engine.eventAt(engine.position);
      if (undone?.t === 's') this.send(this.cast.apply(undone), now, still ? 0 : 260);
      else this.send(this.cast.settle(values), now, still ? 0 : 180);
      this.pivot = this.range = null;
      const from = Math.max(0, engine.position - 600);
      for (let at = from; at < engine.position; at++) this.note(engine.eventAt(at));
    }
    if (engine !== this.engine) {
      this.engine = engine;
      this.settledAt = null;
      this.pivot = this.range = null;
    }
    if (engine.completed && this.cast.held.length) this.send(this.cast.settle(values), now, 180);
    if (!this.settledAt && engine.sealed && engine.size < 60000)
      this.settledAt = lastChanges(engine) || [];
    this.at = engine.position;
  }

  note(op) {
    if (op.t === 'p') this.pivot = this.cast.slots[op.i]?.value ?? null;
    else if (op.t === 'r') this.range = [op.i, op.j];
  }

  /** Starts items sliding to their slots. The first one passes in front, in an arc. */
  send(items, now, time, arc = false) {
    items.forEach((item, index) => {
      item.from = item.x ?? item.slot;
      item.start = now;
      item.time = item.x === undefined ? 0 : time;
      item.arc =
        arc && index === 0 && !this.cast.held.length && Math.abs(item.from - item.slot) > 1.2;
      item.sent = now;
    });
  }

  /**
   * Draws the travelling bars. `hand` is a bar being dragged: { item, x }.
   * Marks: outlined bars are being looked at, the band is the part in work, the
   * dashed line is the pivot, and underlined bars will not move again.
   */
  paint(now, { active, finishedAt = 0, signed, position = 0, marks, hand, picked = [] } = {}) {
    const { ctx, width, height, padding, cast } = this;
    const { slots, held } = cast;
    const count = slots.length;
    this.length = count;
    ctx.fillStyle = theme.sheet;
    ctx.fillRect(0, 0, width, height);
    const step = (width - padding * 2) / count;
    const body = Math.max(1, step * (step > 9 ? 0.8 : 0.86));
    const floor = height - (this.compact ? 12 : 30);
    const room = floor - (this.headroom ?? (this.compact ? 16 : 74));
    let min = Infinity;
    let max = 1;
    for (const item of [...slots, ...held]) {
      if (!item) continue;
      min = Math.min(min, Math.abs(item.value));
      max = Math.max(max, Math.abs(item.value));
    }
    const left = (slot) => padding + slot * step + (step - body) / 2;
    const working = !finishedAt && position > 0;

    if (working && this.range && count > 3 && this.range[1] - this.range[0] < count - 1) {
      const [low, high] = this.range;
      ctx.fillStyle = theme.band;
      ctx.beginPath();
      ctx.roundRect(padding + low * step, 0, (high - low + 1) * step, height, 0);
      ctx.fill();
    }

    const labelled = body >= LABEL_WIDTH && max < 1000;
    const looked = active && (active.t === 'c' || active.t === 's' || active.t === 'w');
    // A sort that has lifted a value out compares with the value in its hands.
    const eyes = looked ? [active.i, active.j].map((i) => slots[i] || held.at(-1)) : [];
    const drawBar = (item, waiting) => {
      const t = item.time ? Math.min(1, (now - item.start) / item.time) : 1;
      const x = item.from === undefined ? item.slot : item.from + (item.slot - item.from) * ease(t);
      item.x = x;
      const held = hand?.item === item;
      const lookedAt = eyes.includes(item) || picked.includes(item) || held;
      const wish = waiting ? 1 : 0;
      item.up = (item.up ?? wish) + (wish - (item.up ?? wish)) * 0.25;
      const raise = lookedAt ? (held ? 16 : this.compact ? 3 : 7) : 0;
      item.raise = (item.raise ?? 0) + (raise - (item.raise ?? 0)) * 0.35;
      const tall = Math.max(4, (Math.abs(item.value) / max) * room);
      const arc = item.arc
        ? Math.sin(Math.PI * t) * Math.min(this.compact ? 12 : 34, room * 0.12)
        : 0;
      const beat = finishedAt ? (now - finishedAt - (item.slot / count) * SWEEP_MS) / HOP_MS : -1;
      const hop = beat > 0 && beat < 1 ? Math.sin(Math.PI * beat) * (this.compact ? 7 : 16) : 0;
      const px = held ? hand.x : left(x);
      const top = floor - tall - item.raise - arc - hop - item.up * Math.min(26, room * 0.1);
      ctx.globalAlpha = 1 - item.up * 0.4;
      ctx.beginPath();
      ctx.roundRect(px, top, body, tall, Math.min(9, body * 0.26, tall / 2));
      const colour = colorForValue(Math.abs(item.value), min, max, this.palette);
      ctx.fillStyle = signed && item.value < 0 ? UNDERSIDE : colour;
      if (t < 1 || held) {
        ctx.strokeStyle = theme.sheet;
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      ctx.fill();
      if (lookedAt) {
        ctx.strokeStyle = theme.ink;
        ctx.lineWidth = Math.max(1.5, Math.min(3, body * 0.12));
        ctx.stroke();
      }
      if (labelled) {
        const inside = tall > 27;
        ctx.font = `700 ${Math.min(17, Math.round(body * 0.52))}px "Pretendard Variable", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = inside && !(signed && item.value < 0) ? inkOn(colour) : theme.ink;
        ctx.fillText(
          String(Math.abs(item.value)),
          px + body / 2,
          inside ? top + tall - 9 : top - 6,
        );
      }
      ctx.globalAlpha = 1;
      if (marks && this.settledAt?.length && position >= this.settledAt[item.slot] && !waiting) {
        ctx.fillStyle = theme.ink;
        ctx.fillRect(px, floor + 9, body, 3);
      }
    };
    const moving = (item) => item.time && now - item.start < item.time;
    const standing = slots.filter(Boolean);
    for (const item of held) drawBar(item, true);
    for (const item of standing) if (!moving(item) && item !== hand?.item) drawBar(item);
    const travellers = standing.filter((item) => moving(item) && item !== hand?.item);
    for (const item of travellers.sort((a, b) => (a.arc ? 1 : 0) - (b.arc ? 1 : 0))) drawBar(item);
    if (hand) drawBar(hand.item);

    if (working && marks && this.pivot) {
      const y = floor - (Math.abs(this.pivot) / max) * room;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(width - padding, y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  nearestIndex(clientX) {
    const rect = this.canvas.getBoundingClientRect();
    const across = (clientX - rect.left - this.padding) / (rect.width - 2 * this.padding);
    return Math.max(0, Math.min(this.length - 1, Math.floor(across * this.length)));
  }
}
