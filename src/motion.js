import { algorithmById } from './algorithms.js';
import { generateData } from './data.js';
import { $$, prefersStill } from './dom.js';
import { SortEngine } from './engine.js';
import { GridSortView } from './grid-view.js';
import { LIBRARY_COMPLETE_HOLD_MS, libraryInputSize } from './library.js';
import { prefs } from './store.js';
import { BarView } from './visual.js';

/** Few enough bars that the eye can follow one of them. */
const TILE_LENGTH = 16;
const TILE_SEED = 0.41;
const RUN_SECONDS = 7;

/** Small stages that sort over and over while they are on screen: <canvas data-motion="merge">. */
export class MotionSheet {
  constructor({ speed = () => 1 } = {}) {
    this.speed = speed;
    this.stages = new Map();
    this.observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        const stage = this.stages.get(target);
        if (stage) stage.visible = isIntersecting;
      }
    });
  }

  addAll(root) {
    for (const canvas of $$('canvas[data-motion]', root)) {
      const id = canvas.dataset.motion;
      const View = algorithmById[id].grid ? GridSortView : BarView;
      this.stages.set(canvas, {
        id,
        pattern: canvas.dataset.pattern || 'random',
        view: new View(canvas, { compact: true, palette: prefs.palette }),
        engine: null,
        visible: false,
        pending: 0,
      });
      this.observer.observe(canvas);
    }
  }

  clear() {
    this.observer.disconnect();
    this.stages.clear();
  }

  frame(dt, now) {
    for (const stage of this.stages.values()) {
      if (!stage.visible) continue;
      const { engine } = stage;
      if (
        !engine ||
        (engine.completed && now - engine.finishedAt > LIBRARY_COMPLETE_HOLD_MS && !prefersStill())
      ) {
        const length = Math.min(TILE_LENGTH, libraryInputSize(algorithmById[stage.id]));
        stage.engine = new SortEngine(stage.id, generateData(length, stage.pattern, TILE_SEED));
        stage.engine.record(200000);
        stage.rate = Math.max(9, Math.min(70, stage.engine.size / RUN_SECONDS));
        // Everyone starts with a moment to look at the unsorted bars.
        stage.pending = -0.8 * stage.rate;
        if (prefersStill()) stage.engine.seek(stage.engine.size * 0.5);
      }
      if (!prefersStill() && !stage.engine.completed) {
        stage.pending += dt * stage.rate * this.speed();
        const steps = Math.floor(stage.pending);
        if (steps > 0) {
          stage.engine.run(steps, 2);
          stage.pending -= steps;
        }
      }
      stage.view.draw(stage.engine.values, {
        highlight: stage.engine.highlight,
        completed: stage.engine.completed && !stage.engine.failed,
        finishedAt: stage.engine.finishedAt,
        now,
        engine: stage.engine,
        rate: stage.rate * this.speed(),
        signed: stage.id === 'burntPancake',
      });
    }
  }
}
