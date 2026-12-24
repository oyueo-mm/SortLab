import { algorithmById } from './algorithms.js';
import { generateData } from './data.js';
import { libraryInputSize } from './library.js';
import { prefersStill } from './dom.js';
import { prefs } from './store.js';
import { drawWeave, weaveFor } from './weave.js';

/** Every tile weaves the same shuffled numbers, so differences come from the algorithm alone. */
const TILE_SEED = 0.41;
const TILE_LENGTH = 48;
const UNFOLD_MS = 1500;

export function tileInput(id, pattern = 'random') {
  const algorithm = algorithmById[id];
  const small = libraryInputSize(algorithm);
  const length = small < 24 && !algorithm.powerOfTwo ? small : TILE_LENGTH;
  return generateData(length, pattern, TILE_SEED);
}

/** Draws weave tiles as they scroll into view, a few milliseconds of work at a time. */
export class TileSheet {
  constructor() {
    this.tiles = new Map();
    this.queue = [];
    this.unfolding = new Set();
    this.observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          const tile = this.tiles.get(target);
          if (!tile) continue;
          tile.visible = isIntersecting;
          if (isIntersecting && !tile.bitmap && !this.queue.includes(tile)) this.queue.push(tile);
        }
      },
      { rootMargin: '300px 0px' },
    );
    this.resizer = new ResizeObserver((entries) => {
      for (const { target } of entries) {
        const tile = this.tiles.get(target);
        if (tile?.bitmap) drawWeave(target, tile.bitmap);
      }
    });
  }

  add(canvas, id, pattern) {
    const tile = { canvas, id, pattern, bitmap: null, visible: false };
    this.tiles.set(canvas, tile);
    this.observer.observe(canvas);
    this.resizer.observe(canvas);
    const link = canvas.closest('a, button');
    link?.addEventListener('pointerenter', () => {
      if (tile.bitmap && !prefersStill()) {
        tile.startedAt = performance.now();
        this.unfolding.add(tile);
      }
    });
    return tile;
  }

  addAll(root) {
    for (const canvas of root.querySelectorAll('canvas[data-weave]'))
      this.add(canvas, canvas.dataset.weave, canvas.dataset.pattern);
  }

  clear() {
    this.observer.disconnect();
    this.resizer.disconnect();
    this.tiles.clear();
    this.queue = [];
    this.unfolding.clear();
  }

  frame(now) {
    const deadline = performance.now() + 9;
    while (this.queue.length && performance.now() < deadline) {
      const tile = this.queue.shift();
      tile.bitmap = weaveFor(tile.id, tileInput(tile.id, tile.pattern), {
        palette: prefs.palette,
      }).bitmap;
      drawWeave(tile.canvas, tile.bitmap);
    }
    for (const tile of this.unfolding) {
      const progress = (now - tile.startedAt) / UNFOLD_MS;
      drawWeave(tile.canvas, tile.bitmap, Math.max(0, progress));
      if (progress >= 1) this.unfolding.delete(tile);
    }
  }
}
