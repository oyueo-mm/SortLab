import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { algorithms } from '../src/algorithms.js';
import { generateData } from '../src/data.js';
import { SortEngine } from '../src/engine.js';
import { libraryInputSize } from '../src/library.js';

const state = (engine) => ({
  values: [...engine.values],
  counts: [engine.comparisons, engine.swaps, engine.writes],
});

test('seeking anywhere gives the same state as walking there', () => {
  for (const { id } of algorithms) {
    const algorithm = algorithms.find((a) => a.id === id);
    const input = generateData(libraryInputSize(algorithm), 'random', 0.3);
    const walker = new SortEngine(id, input);
    const jumper = new SortEngine(id, input);
    while (!jumper.sealed) jumper.record();
    const stops = [0, 0.13, 0.5, 0.77, 1].map((part) => Math.round(part * jumper.size));
    const seen = new Map();
    for (const stop of stops) {
      while (walker.position < stop && walker.stepForward());
      seen.set(stop, state(walker));
    }
    for (const stop of [stops[4], stops[1], stops[3], stops[0], stops[2]]) {
      jumper.seek(stop);
      assert.deepEqual(state(jumper), seen.get(stop), `${id} at ${stop}`);
    }
  }
});

test('a weave starts with the input and ends with the sorted values', () => {
  const input = generateData(48, 'random', 0.41);
  const { grid, width, height } = new SortEngine('merge', input).sample(120, 48);
  assert.deepEqual([width, height], [120, 48]);
  // One row per position in the array, one column per moment.
  const column = (x) => Array.from({ length: height }, (_, y) => grid[x * height + y]);
  const rank = (values) => values.map((v) => values.filter((other) => other < v).length);
  assert.deepEqual(rank(column(0)), rank([...input]));
  assert.deepEqual(
    column(119),
    [...column(119)].sort((a, b) => a - b),
  );
});
