import { $, number, prefersStill } from './dom.js';

/** The fewest single moves that can sort these values: everything outside a longest rising run. */
export function fewestMoves(values) {
  const tails = [];
  for (const value of values) {
    let low = 0;
    let high = tails.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (tails[mid] <= value) low = mid + 1;
      else high = mid;
    }
    tails[low] = value;
  }
  return values.length - tails.length;
}

export const isSorted = (values) => values.every((v, i) => !i || values[i - 1] <= v);

/** Lets someone sort the bars of a BarView by dragging them, or with the arrow keys. */
export class HandSort {
  constructor(view, { onGrab, onMove, onDone }) {
    this.view = view;
    this.onGrab = onGrab;
    this.onMove = onMove;
    this.onDone = onDone;
    this.grip = null;
    this.cursor = -1;
    this.active = false;
    this.moves = 0;
    const { canvas } = view;
    canvas.addEventListener('pointerdown', (event) => this.down(event));
    canvas.addEventListener('pointermove', (event) => this.drag(event));
    for (const type of ['pointerup', 'pointercancel'])
      canvas.addEventListener(type, () => this.drop());
    canvas.addEventListener('blur', () => (this.cursor = -1));
  }

  get slots() {
    return this.view.cast.slots;
  }
  get values() {
    return this.slots.map((item) => item.value);
  }

  start() {
    if (!this.active) {
      this.onGrab();
      this.active = true;
      this.moves = 0;
      this.best = fewestMoves(this.values);
      this.finishedAt = 0;
    }
  }
  stop() {
    this.active = false;
    this.grip = null;
    this.cursor = -1;
  }

  down(event) {
    if (event.button > 0 || this.finishedAt) return;
    // A finger may only be scrolling past, so it takes hold once it moves sideways.
    if (event.pointerType === 'touch' && !this.active) {
      this.touched = event;
      return;
    }
    this.take(event);
  }
  take(event) {
    const index = this.view.nearestIndex(event.clientX);
    this.start();
    const item = this.slots[index];
    if (!item) return;
    this.view.canvas.setPointerCapture(event.pointerId);
    this.grip = { item, from: index, x: 0 };
    this.cursor = -1;
    this.drag(event);
  }
  drag(event) {
    if (this.touched && Math.abs(event.clientX - this.touched.clientX) > 6) {
      const first = this.touched;
      this.touched = null;
      this.take(first);
    }
    if (!this.grip || this.cursor >= 0) return;
    const rect = this.view.canvas.getBoundingClientRect();
    const step = (rect.width - this.view.padding * 2) / this.slots.length;
    const x = event.clientX - rect.left;
    this.grip.x = Math.max(0, Math.min(rect.width - step * 0.8, x - step * 0.4));
    this.shift(this.view.nearestIndex(event.clientX));
  }
  /** Moves the held bar to another slot; the ones between step aside. */
  shift(to) {
    const { slots } = this;
    const from = slots.indexOf(this.grip.item);
    if (to === from) return;
    slots.splice(to, 0, slots.splice(from, 1)[0]);
    const moved = slots.filter((item, index) => item.slot !== index);
    slots.forEach((item, index) => (item.slot = index));
    this.view.send(moved, performance.now(), prefersStill() ? 0 : 170);
  }
  drop() {
    this.touched = null;
    if (!this.grip) return;
    const { item, from, x } = this.grip;
    this.grip = null;
    if (this.cursor < 0) {
      const { padding, width } = this.view;
      const step = (width - padding * 2) / this.slots.length;
      item.x = (x - padding - step * 0.1) / step;
      this.view.send([item], performance.now(), prefersStill() ? 0 : 150);
      item.arc = false;
    }
    if (this.slots.indexOf(item) !== from) {
      this.moves++;
      this.onMove(this.moves);
    }
    if (isSorted(this.values)) {
      this.finishedAt = performance.now();
      this.onDone(this.moves, this.best);
    }
  }

  key(event) {
    const last = this.slots.length - 1;
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (this.finishedAt) return false;
    if (step) {
      this.start();
      this.cursor = Math.max(0, Math.min(last, this.cursor < 0 ? 0 : this.cursor + step));
      if (this.grip) this.shift(this.cursor);
    } else if (event.key === ' ' || event.key === 'Enter') {
      this.start();
      if (this.grip) this.drop();
      else {
        this.cursor = Math.max(0, this.cursor);
        this.grip = { item: this.slots[this.cursor], from: this.cursor };
      }
    } else return false;
    return true;
  }

  /** Spoken position for screen readers. */
  describe() {
    if (this.cursor < 0) return '';
    const { value } = this.slots[this.cursor];
    return `${number(this.cursor + 1)}번째, 값 ${value}${this.grip ? ', 들고 있음' : ''}`;
  }

  paint(now) {
    const byPointer = this.grip && this.cursor < 0;
    this.view.paint(now, {
      hand: byPointer ? this.grip : undefined,
      picked: this.cursor >= 0 ? [this.slots[this.cursor]] : [],
      finishedAt: this.finishedAt && !prefersStill() ? this.finishedAt : 0,
    });
  }
}
export const announce = (root, text) => {
  const host = $('#stage-says', root);
  if (host && host.textContent !== text) host.textContent = text;
};
