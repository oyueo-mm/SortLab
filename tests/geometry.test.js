import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { algorithms, algorithmById, createSort } from '../src/algorithms.js';
import { generateData } from '../src/data.js';
import { SortEngine } from '../src/engine.js';
import { algorithmDescriptions } from '../src/descriptions.js';
import { guideNotes } from '../src/guide-notes.js';
import { gridShapeFor } from '../src/grid-view.js';
const fresh = [
    'shearSort',
    'columnSort',
    'loserTreeMerge',
    'pairingHeap',
    'redBlackTree',
    'treap',
    'rankSort',
    'randomizedShell',
    'tagSort',
    'stringRadixQuick',
  ],
  experiments = ['annealingSort', 'spinBottle'];
function validate(id, input, limit = 1400000) {
  const { data, iterator } = createSort(id, input),
    values = data.slice(),
    history = [];
  let steps = 0;
  for (const e of iterator) {
    assert.ok(++steps < limit, id + ' too many operations ' + data.length);
    assert.ok(
      ['c', 's', 'w', 'p', 'r', 'd'].includes(e.t),
      id + ' unexpected ' + JSON.stringify(e),
    );
    if (e.t === 'c' || e.t === 's') {
      assert.ok(
        Number.isInteger(e.i) && e.i >= 0 && e.i < values.length,
        id + ' bad left index ' + e.i,
      );
      assert.ok(
        Number.isInteger(e.j) && e.j >= 0 && e.j < values.length,
        id + ' bad right index ' + e.j,
      );
    }
    if (e.t === 'p') assert.ok(e.i >= 0 && e.i < values.length, id + ' invalid pivot ' + e.i);
    if (e.t === 's') {
      [values[e.i], values[e.j]] = [values[e.j], values[e.i]];
    }
    if (e.t === 'w') {
      assert.ok(e.i >= 0 && e.i < values.length, id + ' invalid write');
      values[e.i] = e.v;
    }
  }
  assert.deepEqual(
    values,
    [...data].sort((x, y) => x - y),
    id + ' failed on ' + JSON.stringify(data),
  );
  return steps;
}
test('all 107 distinct algorithms have descriptions, ten new general and two experiments', () => {
  assert.equal(algorithms.length, 107);
  assert.equal(new Set(algorithms.map((a) => a.id)).size, 107);
  assert.equal(new Set(algorithms.map((a) => a.name)).size, 107);
  assert.equal(algorithms.filter((a) => a.category !== '패러디').length, 93);
  assert.equal(algorithms.filter((a) => a.category === '패러디').length, 14);
  for (const id of [...fresh, ...experiments]) {
    assert.ok(algorithmById[id], id);
    assert.ok(algorithmDescriptions[id]?.summary && algorithmDescriptions[id]?.detail, id);
    if (fresh.includes(id)) assert.ok(guideNotes[id]?.steps?.length === 3, id);
  }
});
for (const id of fresh)
  test(id + ' sorts seven patterns, duplicates, negatives, primes and rectangles', () => {
    for (const a of [
      [],
      [1],
      [2, 1],
      [1, 1],
      [3, 2, 1],
      [3, 1, 2, 1, 3],
      [-3, 0, -7, 15, 2, -3, 99, 0],
      [16, 16, 16, 16, 16, 16],
    ])
      validate(id, a);
    for (const pat of [
      'random',
      'ascending',
      'descending',
      'nearly',
      'duplicates',
      'mountain',
      'wave',
    ])
      for (const n of [5, 12, 16, 24, 33, 60, 64, 97, 128])
        validate(id, generateData(n, pat, 0.582));
  });
for (const id of [
  'shearSort',
  'columnSort',
  'loserTreeMerge',
  'pairingHeap',
  'redBlackTree',
  'treap',
  'tagSort',
  'stringRadixQuick',
])
  test(id + ' sorts 512-element and 257-element stress arrays', () => {
    for (const n of [257, 512])
      for (const pattern of ['random', 'duplicates'])
        validate(id, generateData(n, pattern, 0.687), 3400000);
  });
for (const id of fresh)
  test(id + ' emits fully reversible state changes', () => {
    const input = generateData(32, 'random', 0.377),
      engine = new SortEngine(id, input);
    for (let i = 0; i < 90 && !engine.completed; i++) engine.stepForward();
    const mid = engine.values.slice(),
      position = engine.position;
    while (engine.position > 0) engine.stepBack();
    assert.deepEqual(engine.values, engine.initial, id + ' undo mismatch');
    for (let i = 0; i < position && !engine.completed; i++) engine.stepForward();
    assert.deepEqual(engine.values, mid, id + ' redo mismatch');
    let steps = 0;
    while (!engine.completed && steps++ < 1100000) engine.stepForward();
    assert.ok(engine.completed && !engine.failed, id + ' failed to finish');
    assert.deepEqual(
      engine.values,
      [...input].sort((x, y) => x - y),
      id + ' final mismatch',
    );
  });
test('grid shape fills exactly the original array and does not pad visible elements', () => {
  for (const n of [1, 3, 12, 24, 25, 27, 64, 97, 512]) {
    const { rows, cols } = gridShapeFor(n);
    assert.equal(rows * cols, n);
    assert.ok(rows >= 1 && cols >= 1);
  }
});
for (const id of experiments)
  test(id + ' always reaches success or explicit safe failure within a finite budget', () => {
    const e = new SortEngine(id, generateData(8, 'descending', 0.13));
    let count = 0;
    while (!e.completed && count++ < 130000) e.stepForward();
    assert.ok(e.completed, id + ' did not finish or signal error');
    if (e.failed) assert.ok(e.error.length > 8);
    else assert.deepEqual(e.values, [1, 2, 3, 4, 5, 6, 7, 8]);
    assert.equal(e.algorithm.mayNotFinish, true);
  });
