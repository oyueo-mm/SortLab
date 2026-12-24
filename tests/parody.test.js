import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { SortEngine } from '../src/engine.js';
import { algorithms, createSort } from '../src/algorithms.js';
import { algorithmDescriptions } from '../src/descriptions.js';
import { filterLibraryAlgorithms } from '../src/library.js';
test('107 algorithms each have a distinct Korean name and an accurate description', () => {
  assert.equal(algorithms.length, 107);
  assert.equal(Object.keys(algorithmDescriptions).length, 107);
  assert.equal(new Set(algorithms.map((a) => a.name)).size, 107);
  for (const a of algorithms) {
    assert.ok(a.name.includes('정렬'), a.id);
    assert.ok(algorithmDescriptions[a.id]?.summary, a.id);
    assert.ok(algorithmDescriptions[a.id]?.detail, a.id);
  }
  assert.equal(filterLibraryAlgorithms(algorithms, '스탈린', '전체', 'experiment')[0].id, 'stalin');
  assert.equal(
    filterLibraryAlgorithms(algorithms, 'socialism', '전체', 'experiment')[0].id,
    'socialism',
  );
});
test('Stalin Sort deletes offending values and undo restores exact input', () => {
  const input = [1, 4, 2, 3, 6, 5, 5, 7, 7],
    e = new SortEngine('stalin', input);
  while (!e.completed) e.stepForward();
  assert.deepEqual(e.values, [1, 4, 6, 7, 7]);
  assert.ok(Array.from({ length: e.size }, (_, k) => e.eventAt(k)).some((op) => op.t === 'd'));
  const events = e.operations;
  for (let i = 0; i < events; i++) e.stepBack();
  assert.deepEqual(e.values, input);
  for (let i = 0; i < events; i++) e.stepForward();
  assert.deepEqual(e.values, [1, 4, 6, 7, 7]);
});
test('Thanos deletes elements with reversible operations', () => {
  const input = [9, 2, 8, 1, 7, 3, 6, 4, 5],
    e = new SortEngine('thanos', input);
  while (!e.completed) e.stepForward();
  assert.ok(e.values.length < input.length);
  assert.ok(e.values.every((v, i, a) => i === 0 || a[i - 1] <= v));
  const operations = e.operations;
  for (let i = 0; i < operations; i++) e.stepBack();
  assert.deepEqual(e.values, input);
});
test('Socialism changes all heights and does not claim original data preservation', () => {
  const input = [3, 9, 12, 20],
    e = new SortEngine('socialism', input);
  while (!e.completed) e.stepForward();
  assert.deepEqual(e.values, [11, 11, 11, 11]);
  assert.equal(e.algorithm.altersInput, true);
});
test('Capitalism and sleep-simulated sort retain original multiset', () => {
  for (const id of ['capitalism', 'sleep', 'quantumBogo']) {
    const e = new SortEngine(id, [4, 2, 6, 2, 5]);
    while (!e.completed) e.stepForward();
    assert.deepEqual(e.values, [2, 2, 4, 5, 6]);
    assert.equal(e.algorithm.altersInput, undefined);
  }
});
test('Miracle Sort visibly fails instead of falsely reporting successful sorting', () => {
  const e = new SortEngine('miracle', [4, 1, 3, 2]);
  let events = 0;
  while (!e.completed && events++ < 400) e.stepForward();
  assert.equal(e.completed, true);
  assert.equal(e.failed, true);
  assert.deepEqual(e.values, [4, 1, 3, 2]);
});
test('Parodies that destroy values are never flagged as genuine permutations', () => {
  for (const a of algorithms.filter((x) => x.altersInput)) assert.equal(a.category, '패러디');
  for (const id of ['socialism', 'capitalism'])
    assert.equal(algorithms.find((x) => x.id === id).customParody, true);
});
