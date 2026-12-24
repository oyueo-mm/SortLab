import { speedToEventsPerSecond } from './engine.js';
import { prefs } from './store.js';

/** Steps per second for the chosen speed. Large arrays take far more steps, so they run faster. */
export function stepsPerSecond(length, speed = prefs.speed) {
  return Math.round(
    speedToEventsPerSecond(speed) * Math.max(1, Math.min(400, (length / 100) ** 1.6)),
  );
}

/** One playhead over one or more engines. Every engine takes the same number of steps. */
export class Player {
  constructor(engines, speed = () => prefs.speed) {
    this.engines = engines;
    this.speed = speed;
    this.playing = false;
    this.pending = 0;
  }
  get position() {
    return Math.max(...this.engines.map((engine) => engine.position));
  }
  get total() {
    return Math.max(...this.engines.map((engine) => engine.size));
  }
  get rate() {
    return stepsPerSecond(this.engines[0].initial.length, this.speed());
  }
  get recorded() {
    return this.engines.every((engine) => engine.sealed);
  }
  get finished() {
    return this.engines.every((engine) => engine.completed);
  }

  /** Spends up to `budgetMs` finishing the recordings. Returns true when this call completed them. */
  record(budgetMs) {
    if (this.recorded) return false;
    const share = budgetMs / this.engines.filter((engine) => !engine.sealed).length;
    for (const engine of this.engines) if (!engine.sealed) engine.record(Infinity, share);
    return this.recorded;
  }

  toggle() {
    if (this.finished) this.seek(0);
    this.playing = !this.playing;
  }
  step(direction) {
    this.playing = false;
    const position = this.position;
    for (const engine of this.engines) {
      if (direction > 0) engine.stepForward();
      // Engines that finished early wait until the shared playhead reaches them again.
      else if (engine.position === position) engine.stepBack();
    }
  }
  seek(target) {
    for (const engine of this.engines) engine.seek(target);
  }

  /** Advances by `dt` seconds. Returns the events each engine played, for the sound. */
  frame(dt) {
    if (!this.playing) return null;
    this.pending += dt * this.rate;
    const steps = Math.min(10000, Math.floor(this.pending));
    this.pending -= steps;
    const played = this.engines.map((engine) => engine.run(steps, 10 / this.engines.length));
    if (this.finished) this.playing = false;
    return played;
  }
}
