import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { algorithms, algorithmById, createSort } from '../src/algorithms.js';
import { generateData } from '../src/data.js';
import { SortEngine } from '../src/engine.js';
import { CATALOG_CATEGORIES, sortLibraryAlgorithms, libraryInputSize } from '../src/library.js';
import { guideNotes } from '../src/guide-notes.js';
import { algorithmDescriptions } from '../src/descriptions.js';
const newGenuine = [
  'peeksort',
  'adaptiveShivers',
  'symMerge',
  'kWayMerge',
  'bottomUpHeap',
  'fourAryHeap',
  'sampleSort',
  'avlTree',
  'blockQuick',
  'quadSort',
  'fluxSort',
  'crumSort',
  'spreadsort',
  'splayTree',
  'poplarSort',
  'burstsort',
  'ips4o',
  'blitsort',
];
const upgraded = ['pdqSort', 'smoothStyle', 'grailStyle', 'wikiStyle'];
const newExperiment = ['bogobogo', 'sillySort', 'burntPancake'];
function verify(id, input, maxEvents = 1500000) {
  const { data, iterator } = createSort(id, input),
    output = data.slice(),
    events = [];
  let steps = 0;
  for (const op of iterator) {
    assert.ok(++steps < maxEvents, id + ' exceeded event budget for ' + data.length);
    assert.ok(op && ['c', 's', 'w', 'p', 'r', 'd'].includes(op.t), id + ' unexpected event');
    if (op.t === 'c' || op.t === 's') {
      assert.ok(
        Number.isInteger(op.i) && op.i >= 0 && op.i < output.length,
        id + ' bad left index ' + op.i,
      );
      assert.ok(
        Number.isInteger(op.j) && op.j >= 0 && op.j < output.length,
        id + ' bad right index ' + op.j,
      );
    }
    if (op.t === 's') {
      [output[op.i], output[op.j]] = [output[op.j], output[op.i]];
    } else if (op.t === 'w') {
      assert.ok(op.i >= 0 && op.i < output.length, id + ' bad write index');
      output[op.i] = op.v;
    } else if (op.t === 'p') {
      assert.ok(op.i >= 0 && op.i < output.length, id + ' bad pivot index');
    }
    events.push(op);
  }
  assert.deepEqual(
    output,
    [...data].sort((a, b) => a - b),
    id + ' incorrectly sorted ' + JSON.stringify(data),
  );
  assert.ok(steps >= 0);
  return steps;
}
test('all 107 distinct algorithms are registered in 93 genuine and 12 experiments', () => {
  assert.equal(algorithms.length, 107);
  assert.equal(new Set(algorithms.map((a) => a.id)).size, 107);
  assert.equal(new Set(algorithms.map((a) => a.name)).size, 107);
  assert.equal(algorithms.filter((a) => a.category === '패러디').length, 14);
  assert.equal(algorithms.filter((a) => a.category !== '패러디').length, 93);
  assert.equal(newGenuine.length, 18);
  assert.equal(newExperiment.length, 3);
  assert.equal(CATALOG_CATEGORIES.length, 9);
  assert.equal(
    new Set(
      sortLibraryAlgorithms(algorithms.filter((a) => a.category !== '패러디')).map((a) => a.id),
    ).size,
    93,
  );
  for (const id of [...newGenuine, ...newExperiment]) {
    assert.ok(algorithmById[id], id);
    assert.ok(algorithmDescriptions[id]?.detail, id);
    if (newGenuine.includes(id)) assert.ok(guideNotes[id]?.steps?.length === 3, id);
  }
});
for (const id of newGenuine)
  test(id + ' sorts all patterns, duplicate keys and irregular sizes', () => {
    for (const x of [
      [],
      [1],
      [2, 1],
      [1, 1],
      [3, 2, 1],
      [2, 2, 2],
      [3, 1, 2, 1, 3],
      [-4, -1, -4, 6, 0, 2, -9, 9],
    ])
      verify(id, x);
    for (const p of [
      'random',
      'ascending',
      'descending',
      'nearly',
      'duplicates',
      'mountain',
      'wave',
    ])
      for (const n of [5, 12, 24, 33, 64, 97]) verify(id, generateData(n, p, 0.2141));
  });
for (const id of upgraded)
  test(id + ' remains correct after algorithmic refinement', () => {
    for (const x of [[], [1], [2, 1], [1, 1], [3, 2, 1], [3, 1, 2, 1, 3], [-5, 7, 3, -2, 6, 0]])
      verify(id, x);
    for (const p of [
      'random',
      'ascending',
      'descending',
      'nearly',
      'duplicates',
      'mountain',
      'wave',
    ])
      for (const n of [5, 12, 24, 33, 64, 97, 128]) verify(id, generateData(n, p, 0.6124));
  });
for (const id of [
  'peeksort',
  'adaptiveShivers',
  'symMerge',
  'kWayMerge',
  'bottomUpHeap',
  'fourAryHeap',
  'sampleSort',
  'avlTree',
  'blockQuick',
  'quadSort',
  'fluxSort',
  'crumSort',
  'spreadsort',
  'splayTree',
  'poplarSort',
  'burstsort',
  'ips4o',
  'blitsort',
  'pdqSort',
  'smoothStyle',
  'grailStyle',
  'wikiStyle',
])
  test(id + ' passes 512-element stress and duplicates', () => {
    verify(id, generateData(512, 'random', 0.4777), 4500000);
    verify(id, generateData(512, 'duplicates', 0.4848), 4500000);
  });
test('all new sorting engines undo and redo their emitted events without changing the original dataset', () => {
  for (const id of [...newGenuine, ...upgraded]) {
    const seed = generateData(27, 'random', 0.57),
      e = new SortEngine(id, seed);
    const original = e.initial.slice();
    for (let i = 0; i < Math.min(60, 700); i++) if (!e.completed) e.stepForward();
    const current = e.values.slice();
    while (e.position > 0) e.stepBack();
    assert.deepEqual(e.values, original, id + ' undo');
    for (let i = 0; i < Math.min(60, 700); i++) if (!e.completed) e.stepForward();
    assert.deepEqual(e.values, current, id + ' redo');
    let budget = 800000;
    while (!e.completed && budget-- > 0) e.stepForward();
    assert.ok(e.completed && !e.failed, id + ' incomplete');
    assert.deepEqual(
      e.values,
      [...original].sort((a, b) => a - b),
      id + ' engine mismatch',
    );
  }
});
test('Smoothsort uses Leonardo heaps and does not reorder an already sorted array', () => {
  const a = algorithmById.smoothStyle;
  assert.match(a.en, /Leonardo/);
  const events = createSort(
    'smoothStyle',
    Array.from({ length: 96 }, (_, i) => i + 1),
  ).iterator;
  let writes = 0,
    swaps = 0;
  for (const e of events) {
    if (e.t === 's') swaps++;
    if (e.t === 'w') writes++;
  }
  assert.equal(writes + swaps, 0);
});
test('Silly Sort and Burnt Pancake Sort preserve all values and finish on bounded inputs', () => {
  for (const id of ['sillySort', 'burntPancake']) {
    assert.equal(algorithmById[id].category, '패러디');
    for (const arr of [
      [4, 3, 2, 1],
      [1, 1, 3, 2, 2],
      Array.from(
        { length: libraryInputSize(algorithmById[id]) },
        (_, i) => libraryInputSize(algorithmById[id]) - i,
      ),
    ])
      verify(id, arr, 150000);
  }
});
test('Burnt Pancake Sort includes signed intermediate orientations and restores exact initial input after undo', () => {
  const e = new SortEngine('burntPancake', [9, 3, 6, 1, 7]);
  let back = false;
  while (!e.completed) {
    e.stepForward();
    if (e.values.some((x) => x < 0)) back = true;
  }
  assert.ok(back, 'burnt faces never appeared');
  assert.deepEqual(e.values, [1, 3, 6, 7, 9]);
  assert.equal(e.algorithm.signed, true);
  while (e.position > 0) e.stepBack();
  assert.deepEqual(e.values, [9, 3, 6, 1, 7]);
});
test('Bogobogo respects its safety cap and reports failures instead of falsely claiming success', () => {
  const e = new SortEngine('bogobogo', [4, 3, 2, 1]);
  let budget = 120000;
  while (!e.completed && budget-- > 0) e.stepForward();
  assert.ok(e.completed, 'Bogobogo did not stop');
  if (!e.failed) assert.deepEqual(e.values, [1, 2, 3, 4]);
  else assert.ok(e.error.includes('한도') || e.error.includes('시도'));
  assert.equal(e.algorithm.mayNotFinish, true);
});
