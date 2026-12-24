import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { algorithms, createSort } from '../src/algorithms.js';
import { generateData } from '../src/data.js';
import { sortLibraryAlgorithms, CATALOG_CATEGORIES } from '../src/library.js';
const ids = [
  'librarySort',
  'pairInsertion',
  'doubleInsertion',
  'median3Quick',
  'randomQuick',
  'stableQuick',
  'pdqSort',
  'naturalMerge',
  'threeWayMerge',
  'inplaceMerge',
  'dropMerge',
  'weakHeap',
  'cartesianTree',
  'smoothStyle',
  'americanFlag',
  'flashSort',
  'proxmapSort',
  'interpolationSort',
  'grailStyle',
  'wikiStyle',
  'powerSort',
  'sqrtSort',
  'boseNelson',
  'pairwiseNetwork',
  'fordJohnson',
];
test('exactly 25 additional genuine algorithms are registered', () => {
  assert.equal(ids.length, 25);
  for (const id of ids)
    assert.ok(
      algorithms.some((a) => a.id === id),
      id,
    );
  assert.equal(new Set(algorithms.map((a) => a.id)).size, 107);
  assert.equal(CATALOG_CATEGORIES.length, 9);
  assert.equal(sortLibraryAlgorithms(algorithms.filter((a) => a.category !== '패러디')).length, 93);
});
function verify(id, source) {
  const { data, iterator } = createSort(id, source);
  const values = data.slice();
  let count = 0;
  for (const op of iterator) {
    assert.ok(++count < 2500000, id + ' exceeded event budget (' + source.length + ')');
    assert.ok(['c', 's', 'w', 'p', 'r', 'd'].includes(op.t), id + ' invalid event');
    if (op.t === 's') {
      assert.ok(
        op.i >= 0 && op.i < values.length && op.j >= 0 && op.j < values.length,
        id + ' invalid swap',
      );
      [values[op.i], values[op.j]] = [values[op.j], values[op.i]];
    } else if (op.t === 'w') {
      assert.ok(op.i >= 0 && op.i < values.length, id + ' invalid write');
      values[op.i] = op.v;
    } else if (op.t === 'c') {
      assert.ok(
        op.i >= 0 && op.i < values.length && op.j >= 0 && op.j < values.length,
        id + ' invalid comparison index',
      );
    }
  }
  assert.deepEqual(
    values,
    [...data].sort((a, b) => a - b),
    id + ' failed ' + JSON.stringify(source),
  );
}
for (const id of ids)
  test(id + ' edge cases and seven data distributions', () => {
    for (const arr of [
      [],
      [1],
      [2, 1],
      [1, 1],
      [3, 2, 1],
      [2, 2, 2],
      [3, 1, 2, 1, 3],
      [9, 3, 9, 3, 9, 3, 9],
    ])
      verify(id, arr);
    for (const pattern of [
      'random',
      'ascending',
      'descending',
      'nearly',
      'duplicates',
      'mountain',
      'wave',
    ])
      for (const n of [5, 12, 24, 33]) verify(id, generateData(n, pattern, 0.314159));
  });
for (const id of [
  'median3Quick',
  'randomQuick',
  'stableQuick',
  'pdqSort',
  'naturalMerge',
  'threeWayMerge',
  'cartesianTree',
  'americanFlag',
  'flashSort',
  'proxmapSort',
  'interpolationSort',
  'powerSort',
])
  test(id + ' scales to 512 values', () => {
    verify(id, generateData(512, 'random', 0.45454));
    verify(id, generateData(512, 'duplicates', 0.45454));
  });
