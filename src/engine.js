import { createSort } from './algorithms.js';

/**
 * Runs a sort once, records every event it emits, and replays the recording.
 * Because the recording is complete, the playhead can move to any step.
 *
 * Event kinds: c compare, s swap, w write, d delete, p pivot, r range.
 */
const KINDS = ['c', 's', 'w', 'd', 'p', 'r'];
const CODE = Object.fromEntries(KINDS.map((kind, code) => [kind, code]));
const COMPARE = CODE.c;
const SWAP = CODE.s;
const WRITE = CODE.w;
const DELETE = CODE.d;

/** Long enough for every catalogued sort at its own size limit, about 80 MB at worst. */
export const RECORDING_LIMIT = 6_200_000;

export class SortEngine {
  constructor(id, input) {
    this.reset(id, input);
  }

  reset(id, input) {
    const source = createSort(id, input);
    this.id = id;
    this.algorithm = source.algo;
    this.initial = source.data;
    this.generator = source.iterator;

    // Recording side
    this.size = 0;
    this.sealed = false;
    this.overflow = false;
    this.recordingError = '';
    this.tail = {
      values: [...source.data],
      comparisons: 0,
      swaps: 0,
      writes: 0,
    };
    this.kinds = new Uint8Array(1024);
    this.first = new Int32Array(1024);
    this.second = new Float32Array(1024);
    this.before = new Float32Array(1024);
    this.keyframeGap = Math.max(2048, source.data.length * 2);
    this.keyframes = [snapshot(0, this.tail)];

    // Playback side
    this.values = [...source.data];
    this.position = 0;
    this.comparisons = 0;
    this.swaps = 0;
    this.writes = 0;
    this.highlight = null;
    this.completed = false;
    this.failed = false;
    this.error = '';
    this.finishedAt = 0;
  }

  get operations() {
    return this.position;
  }

  /** Pulls more events out of the algorithm. Returns true once the recording is complete. */
  record(count = Infinity, maxTimeMs = Infinity) {
    const deadline = performance.now() + maxTimeMs;
    for (let k = 0; k < count && !this.sealed; k++) {
      if (this.size >= RECORDING_LIMIT) {
        this.overflow = true;
        this.sealed = true;
        break;
      }
      let next;
      try {
        next = this.generator.next();
      } catch (error) {
        this.recordingError = error.message;
        this.sealed = true;
        break;
      }
      if (next.done) {
        this.sealed = true;
        break;
      }
      this.#append(next.value);
      if ((k & 1023) === 1023 && performance.now() > deadline) break;
    }
    return this.sealed;
  }

  #append(op) {
    const at = this.size;
    if (at === this.kinds.length) this.#grow();
    const code = CODE[op.t];
    const { values } = this.tail;
    this.kinds[at] = code;
    this.first[at] = op.i;
    this.second[at] = code === WRITE ? op.v : (op.j ?? -1);
    if (code === WRITE || code === DELETE) this.before[at] = values[op.i];
    applyForward(this.tail, code, op.i, this.second[at]);
    this.size++;
    if (this.size % this.keyframeGap === 0) this.keyframes.push(snapshot(this.size, this.tail));
  }

  #grow() {
    const length = this.kinds.length * 2;
    for (const field of ['kinds', 'first', 'second', 'before']) {
      const larger = new this[field].constructor(length);
      larger.set(this[field]);
      this[field] = larger;
    }
  }

  /** The event at a step, in the same shape the algorithms emit. */
  eventAt(index) {
    if (index < 0 || index >= this.size) return null;
    const t = KINDS[this.kinds[index]];
    const i = this.first[index];
    if (t === 'w') return { t, i, v: this.second[index] };
    if (t === 'd') return { t, i, v: this.before[index] };
    if (t === 'p') return { t, i };
    return { t, i, j: this.second[index] };
  }

  /** Moves the playhead by up to `count` steps without building event objects. */
  #advance(count) {
    let moved = 0;
    while (moved < count) {
      if (this.position === this.size && (this.sealed || this.record(1))) {
        if (this.position === this.size) {
          this.#finish();
          break;
        }
      }
      const at = this.position++;
      applyForward(this, this.kinds[at], this.first[at], this.second[at]);
      moved++;
    }
    if (moved && !this.completed) this.highlight = this.eventAt(this.position - 1);
    return moved;
  }

  stepForward() {
    if (this.completed) return null;
    return this.#advance(1) ? this.highlight : null;
  }

  stepBack() {
    if (this.position === 0) return null;
    const at = --this.position;
    const code = this.kinds[at];
    const i = this.first[at];
    if (code === COMPARE) this.comparisons--;
    else if (code === SWAP) {
      swapItems(this.values, i, this.second[at]);
      this.swaps--;
    } else if (code === WRITE) {
      this.values[i] = this.before[at];
      this.writes--;
    } else if (code === DELETE) this.values.splice(i, 0, this.before[at]);
    this.#reopen();
    return this.eventAt(at);
  }

  /** Jumps to a step, starting from whichever is nearer: the playhead or a keyframe. */
  seek(target) {
    const goal = Math.max(0, Math.min(this.size, Math.round(target)));
    const frame =
      this.keyframes[Math.min(this.keyframes.length - 1, Math.floor(goal / this.keyframeGap))];
    if (goal < this.position || frame.at > this.position) {
      this.values = Array.from(frame.values);
      this.comparisons = frame.comparisons;
      this.swaps = frame.swaps;
      this.writes = frame.writes;
      this.position = frame.at;
    }
    while (this.position < goal) {
      const at = this.position++;
      applyForward(this, this.kinds[at], this.first[at], this.second[at]);
    }
    this.#reopen();
    if (this.sealed && this.position === this.size) this.#finish();
  }

  /** Plays up to `steps` events and returns a few of them, spread out, for the sound. */
  run(steps, maxTimeMs = 8) {
    if (this.completed) return [];
    const heard = [];
    const start = performance.now();
    const stride = Math.max(1, Math.ceil(steps / 4));
    for (let done = 0; done < steps; done += stride) {
      const moved = this.#advance(Math.min(stride, steps - done));
      const op = this.highlight;
      if (moved && op && (op.t === 'c' || op.t === 's' || op.t === 'w'))
        heard.push({ op, value: this.values[op.i] ?? 0 });
      if (this.completed || performance.now() - start > maxTimeMs) break;
    }
    return heard;
  }

  /**
   * Samples the whole run as a grid: one column per moment, one row per position.
   * Positions whose value was deleted are NaN.
   */
  sample(columns, rows = this.initial.length) {
    this.record();
    const height = Math.min(rows, this.initial.length);
    const width = Math.max(2, Math.min(columns, this.size + 1));
    const grid = new Float32Array(width * height);
    const state = { values: [...this.initial], comparisons: 0, swaps: 0, writes: 0 };
    let at = 0;
    for (let column = 0; column < width; column++) {
      const goal = Math.round((column / (width - 1)) * this.size);
      for (; at < goal; at++) applyForward(state, this.kinds[at], this.first[at], this.second[at]);
      for (let row = 0; row < height; row++) {
        const value = state.values[Math.floor((row * this.initial.length) / height)];
        grid[column * height + row] = value === undefined ? NaN : value;
      }
    }
    return { width, height, grid };
  }

  #reopen() {
    this.completed = false;
    this.failed = false;
    this.error = '';
    this.finishedAt = 0;
    this.highlight = this.eventAt(this.position - 1);
  }

  #finish() {
    if (this.completed) return;
    this.completed = true;
    this.failed = this.recordingError !== '';
    this.error = this.recordingError;
    this.finishedAt = performance.now();
    this.highlight = null;
  }
}

function snapshot(at, { values, comparisons, swaps, writes }) {
  return { at, values: Float32Array.from(values), comparisons, swaps, writes };
}

function swapItems(values, i, j) {
  const held = values[i];
  values[i] = values[j];
  values[j] = held;
}

function applyForward(state, code, i, second) {
  if (code === COMPARE) state.comparisons++;
  else if (code === SWAP) {
    swapItems(state.values, i, second);
    state.swaps++;
  } else if (code === WRITE) {
    state.values[i] = second;
    state.writes++;
  } else if (code === DELETE) state.values.splice(i, 1);
}

export const speedToEventsPerSecond = (value) =>
  Math.round(5 * Math.pow(2800, (Math.max(1, Math.min(200, value)) - 1) / 199));
