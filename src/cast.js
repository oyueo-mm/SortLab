/**
 * Treats every value as one object that travels, instead of a number that is
 * overwritten. A view can then slide the bar that moved. Slots may be empty for a
 * moment while a sort holds a value in its hands; those wait in `held`,
 * and there are always as many of them as there are empty slots.
 */
export class Cast {
  constructor(values) {
    this.slots = [];
    this.held = [];
    this.settle(values);
  }

  /** Follows one event. Returns the items whose slot changed, the one that travels in front first. */
  apply(op) {
    const { slots } = this;
    if (op.t === 's') {
      if (op.i === op.j) return [];
      [slots[op.i], slots[op.j]] = [slots[op.j], slots[op.i]];
      return this.#place(op.i, op.j);
    }
    if (op.t === 'w') {
      if (slots[op.i]?.value === op.v) return [];
      const item = this.#take(op.v, op.i);
      if (slots[op.i]) this.held.push(slots[op.i]);
      slots[op.i] = item;
      return this.#place(op.i);
    }
    if (op.t === 'd') {
      slots.splice(op.i, 1);
      return this.#place(...slots.keys());
    }
    return [];
  }

  /** Rearranges into `values`, keeping every item that still has a value to stand for. */
  settle(values) {
    const spare = new Map();
    const old = this.slots;
    const keep = (item) => {
      if (!item) return;
      if (!spare.has(item.value)) spare.set(item.value, []);
      spare.get(item.value).push(item);
    };
    const next = Array.from(values, (value, index) =>
      old[index]?.value === value ? old[index] : null,
    );
    old.forEach((item, index) => item !== next[index] && keep(item));
    this.held.forEach(keep);
    this.held = [];
    this.slots = next.map((item, index) => {
      if (item) return item;
      const value = values[index];
      return spare.get(value)?.shift() || { value, slot: index };
    });
    return this.#place(...this.slots.keys());
  }

  #place(...indexes) {
    const moved = [];
    for (const index of indexes) {
      const item = this.slots[index];
      if (!item || item.slot === index) continue;
      item.slot = index;
      moved.push(item);
    }
    if (this.held.length) moved.push(...this.#wait());
    return moved;
  }

  /** Every value in hand waits over an empty slot, so nothing covers anything else. */
  #wait() {
    const { slots, held } = this;
    const empty = [];
    for (let i = 0; i < slots.length; i++) if (!slots[i]) empty.push(i);
    const moved = [];
    held
      .sort((a, b) => a.slot - b.slot)
      .forEach((item, k) => {
        const slot = empty[k] ?? item.slot;
        if (slot === item.slot) return;
        item.slot = slot;
        moved.push(item);
      });
    return moved;
  }

  /** The held item with this value, else the nearest standing one, else a new one. */
  #take(value, near) {
    const found = this.#find(value, near);
    if (found) return found;
    // A burnt pancake turned over is the same pancake.
    const turned = this.#find(-value, near);
    if (turned) turned.value = value;
    return turned || { value, slot: -1 };
  }

  #find(value, near) {
    const at = this.held.findIndex((item) => item.value === value);
    if (at >= 0) return this.held.splice(at, 1)[0];
    let best = -1;
    this.slots.forEach((item, index) => {
      if (item?.value === value && (best < 0 || Math.abs(index - near) < Math.abs(best - near)))
        best = index;
    });
    if (best < 0) return null;
    const item = this.slots[best];
    this.slots[best] = undefined;
    return item;
  }
}

/** For each slot, the step after which it never changes again. Null when slots themselves vanish. */
export function lastChanges(engine) {
  const last = new Uint32Array(engine.initial.length);
  for (let at = 0; at < engine.size; at++) {
    const op = engine.eventAt(at);
    if (op.t === 'd') return null;
    if (op.t === 's' && op.i !== op.j) last[op.i] = last[op.j] = at + 1;
    else if (op.t === 'w' && engine.before[at] !== op.v) last[op.i] = at + 1;
  }
  return last;
}
