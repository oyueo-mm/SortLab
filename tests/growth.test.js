import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { algorithmById, createSort } from '../src/algorithms.js';
import { patterns, generateData } from '../src/data.js';
import { measureGrowth } from '../src/growth.js';
import { SortEngine } from '../src/engine.js';

const steps = (id, input) => {
  const { iterator } = createSort(id, [...input]);
  let count = 0;
  while (!iterator.next().done) count++;
  return count;
};

test('sorts listed as O(n log n) really grow that way', () => {
  // Doubling n costs a little over 2x for n log n and 4x for n².
  for (const id of ['merge', 'heap', 'fourAryHeap', 'powerSort', 'timsort', 'quickHoare', 'tree']) {
    const small = steps(id, generateData(1000, 'random', 0.37));
    const large = steps(id, generateData(2000, 'random', 0.37));
    assert.ok(large / small < 2.7, `${id} grew ${(large / small).toFixed(2)}x`);
  }
});

test('drop-merge stays cheap when only a few values are out of place', () => {
  const input = Array.from({ length: 2000 }, (_, i) => i + 1);
  for (let i = 50; i < 2000; i += 100) input[i] = 2000 - i;
  assert.ok(steps('dropMerge', input) < 2000 * 12);
});

test('sorts that were repaired still sort every pattern', () => {
  for (const id of ['fourAryHeap', 'powerSort', 'dropMerge', 'tree'])
    for (const { id: pattern } of patterns)
      for (const n of [1, 2, 3, 17, 300]) {
        const input = generateData(n, pattern, 0.2);
        const engine = new SortEngine(id, input);
        engine.record();
        while (!engine.sealed) engine.record();
        engine.seek(engine.size);
        assert.deepEqual(
          [...engine.values],
          [...input].sort((a, b) => a - b),
          `${id} ${pattern} ${n}`,
        );
      }
});

test('the growth chart counts the same steps the simulator plays', () => {
  const points = [...measureGrowth(algorithmById.merge)].filter(Boolean);
  assert.equal(points[0].n, 16);
  for (const { n, steps: measured } of points.slice(0, 4))
    assert.equal(measured, steps('merge', generateData(n, 'random', 0.37)));
  for (const point of [...measureGrowth(algorithmById.bogo)].filter(Boolean))
    assert.ok(point.n <= algorithmById.bogo.maxSize);
});
