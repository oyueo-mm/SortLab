import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { algorithms } from '../src/algorithms.js';
import { generateData } from '../src/data.js';
import { SortEngine } from '../src/engine.js';
import {
  LIBRARY_SPEEDS,
  LIBRARY_COMPLETE_HOLD_MS,
  LIBRARY_BASE_EVENTS_PER_SECOND,
  libraryInputSize,
  libraryEventsPerSecond,
  filterLibraryAlgorithms,
  algorithmsInCollection,
  isExperimentalSort,
  advanceLibraryCard,
} from '../src/library.js';

test('genuine catalog and parody experiments are separated, without duplicates', () => {
  assert.equal(algorithms.length, 107);
  assert.equal(new Set(algorithms.map((a) => a.id)).size, 107);
  assert.equal(filterLibraryAlgorithms(algorithms).length, 93);
  assert.equal(filterLibraryAlgorithms(algorithms, '', '전체', 'experiment').length, 14);
  assert.equal(algorithmsInCollection(algorithms, 'standard').length, 93);
  assert.equal(algorithmsInCollection(algorithms, 'experiment').length, 14);
  assert.ok(algorithmsInCollection(algorithms).every((a) => !isExperimentalSort(a)));
  assert.ok(algorithmsInCollection(algorithms, 'experiment').every(isExperimentalSort));
  assert.deepEqual(filterLibraryAlgorithms(algorithms, '스탈린'), []);
  assert.equal(filterLibraryAlgorithms(algorithms, '스탈린', '전체', 'experiment')[0].id, 'stalin');
  assert.deepEqual(filterLibraryAlgorithms(algorithms, '', '패러디'), []);
});
test('gallery supports Korean and English query and category search together', () => {
  assert.equal(filterLibraryAlgorithms(algorithms, 'bubble')[0].id, 'bubble');
  assert.equal(filterLibraryAlgorithms(algorithms, '버블')[0].id, 'bubble');
  assert.ok(
    filterLibraryAlgorithms(algorithms, '정렬', '기초·교환').every(
      (a) => a.category === '기초·교환',
    ),
  );
  assert.deepEqual(filterLibraryAlgorithms(algorithms, '검색결과없음'), []);
});
test('gallery speed is capped at 2x, default is 24 events per second', () => {
  assert.deepEqual(LIBRARY_SPEEDS, [0.25, 0.5, 1, 2]);
  assert.equal(LIBRARY_BASE_EVENTS_PER_SECOND, 24);
  assert.deepEqual(LIBRARY_SPEEDS.map(libraryEventsPerSecond), [6, 12, 24, 48]);
  assert.equal(libraryEventsPerSecond(100), 24);
  assert.equal(LIBRARY_COMPLETE_HOLD_MS, 2000);
});
test('gallery input respects special algorithm constraints', () => {
  assert.equal(libraryInputSize(algorithms.find((a) => a.id === 'bogo')), 4);
  assert.equal(libraryInputSize(algorithms.find((a) => a.id === 'stooge')), 12);
  assert.equal(libraryInputSize(algorithms.find((a) => a.id === 'bozo')), 4);
  assert.equal(libraryInputSize(algorithms.find((a) => a.id === 'slow')), 8);
  assert.equal(libraryInputSize(algorithms.find((a) => a.id === 'bitonic')), 16);
  assert.equal(libraryInputSize(algorithms.find((a) => a.id === 'quickHoare')), 24);
});
test('gallery preview progresses gradually and pauses without a time update', () => {
  const e = new SortEngine('bubble', generateData(24, 'descending'));
  let fraction = 0;
  for (let i = 0; i < 60; i++) fraction = advanceLibraryCard(e, fraction, 1 / 60, 1);
  assert.ok(e.operations >= 23 && e.operations <= 25, `operations=${e.operations}`);
  const frozen = e.position;
  for (let i = 0; i < 60; i++) fraction = advanceLibraryCard(e, fraction, 0, 1);
  assert.equal(e.position, frozen);
});
test('each gallery preview can finish correctly with selected input size', () => {
  for (const a of algorithms) {
    const e = new SortEngine(a.id, generateData(libraryInputSize(a), 'random', 0.736));
    let budget = 300000;
    while (!e.completed && budget-- > 0) e.stepForward();
    assert.ok(e.completed, `never completed ${a.id}`);
    if (a.mayNotFinish) {
      assert.ok(
        e.failed || e.values.every((v, i, arr) => i === 0 || arr[i - 1] <= v),
        `unexpected failure state ${a.id}`,
      );
    } else {
      assert.ok(!e.failed, `failed ${a.id}`);
      if (!a.altersInput)
        assert.deepEqual(
          e.values,
          [...e.initial].sort((x, y) => x - y),
          `unsorted ${a.id}`,
        );
      else
        assert.ok(
          e.values.every((v, i, arr) => i === 0 || arr[i - 1] <= v),
          `unordered parody ${a.id}`,
        );
    }
  }
});

test('parody-search never leaks into genuine search, and genuine-search never leaks into experiments', () => {
  for (const a of algorithms) {
    const group = isExperimentalSort(a) ? 'experiment' : 'standard';
    const opposite = isExperimentalSort(a) ? 'standard' : 'experiment';
    assert.ok(
      filterLibraryAlgorithms(algorithms, a.name, '전체', group).some((x) => x.id === a.id),
      a.id,
    );
    assert.ok(
      !filterLibraryAlgorithms(algorithms, a.name, '전체', opposite).some((x) => x.id === a.id),
      a.id,
    );
  }
});

test('learning order covers exactly 93 genuine sorts across nine categories', () => {
  const list = algorithmsInCollection(algorithms);
  assert.equal(list.length, 93);
  assert.deepEqual(
    [...new Set(list.map((a) => a.category))],
    [
      '기초·교환',
      '삽입·간격',
      '퀵·분할',
      '병합',
      '힙·트리',
      '분포·기수',
      '하이브리드',
      '정렬 네트워크',
      '이색·비효율',
    ],
  );
  assert.equal(list[0].id, 'bubble');
  assert.equal(list.at(-1).id, 'fordJohnson');
  const sortedByName = filterLibraryAlgorithms(algorithms, '', '전체', 'standard', 'name');
  assert.equal(sortedByName.length, 93);
  assert.notDeepEqual(
    list.map((a) => a.id),
    sortedByName.map((a) => a.id),
  );
});
