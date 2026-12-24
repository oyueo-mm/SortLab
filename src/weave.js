import { pixelTable } from './palette.js';
import { SortEngine } from './engine.js';

/*
 * A weave is the whole run in one picture: time runs left to right, each row is
 * a position in the array, and colour is the value sitting there at that moment.
 */

/** Turns a sampled run into a canvas with one pixel per moment and position. */
export function weaveBitmap({ width, height, grid }, palette = 'rainbow') {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const image = context.createImageData(width, height);
  const pixels = new Uint32Array(image.data.buffer);
  const table = pixelTable(palette);
  let min = Infinity;
  let max = -Infinity;
  for (const raw of grid) {
    const value = Math.abs(raw);
    if (value < min) min = value;
    if (value > max) max = value;
  }
  const scale = max > min ? 255 / (max - min) : 0;
  for (let x = 0; x < width; x++)
    for (let y = 0; y < height; y++) {
      const value = Math.abs(grid[x * height + y]);
      // Deleted values stay transparent, so a missing thread reads as a hole.
      if (value === value)
        pixels[y * width + x] = table[scale ? Math.round((value - min) * scale) : 128];
    }
  context.putImageData(image, 0, 0);
  return canvas;
}

export function weaveFor(id, input, { columns = 480, rows = 128, palette } = {}) {
  const engine = new SortEngine(id, input);
  const bitmap = weaveBitmap(engine.sample(columns, rows), palette);
  return { engine, bitmap };
}

/** Matches the drawing buffer to the displayed size and returns the context. */
export function fitCanvas(canvas) {
  const rect = canvas.getBoundingClientRect();
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const width = Math.max(1, Math.round(rect.width * ratio));
  const height = Math.max(1, Math.round(rect.height * ratio));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const context = canvas.getContext('2d');
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.imageSmoothingEnabled = false;
  return { context, width, height };
}

/**
 * Draws the weave up to `progress` (0..1). What has not happened yet is drawn as
 * the current array carried forward, faded, so the threads always reach the edge.
 */
export function drawWeave(canvas, bitmap, progress = 1, { ahead = 'carry' } = {}) {
  const { context, width, height } = fitCanvas(canvas);
  context.clearRect(0, 0, width, height);
  if (progress >= 1) {
    context.drawImage(bitmap, 0, 0, width, height);
    return;
  }
  const edge = Math.round(width * progress);
  const column = Math.min(bitmap.width - 1, Math.floor(progress * (bitmap.width - 1)));
  if (ahead === 'carry') {
    context.globalAlpha = 0.22;
    context.drawImage(bitmap, column, 0, 1, bitmap.height, edge, 0, width - edge, height);
  } else {
    context.globalAlpha = 0.3;
    context.drawImage(bitmap, 0, 0, width, height);
    context.clearRect(0, 0, edge, height);
  }
  context.globalAlpha = 1;
  context.save();
  context.beginPath();
  context.rect(0, 0, edge, height);
  context.clip();
  context.drawImage(bitmap, 0, 0, width, height);
  context.restore();
}
