import assert from 'node:assert/strict';
import test from 'node:test';
import { algorithmById, algorithms } from '../src/algorithms.js';
import { Cast, lastChanges } from '../src/cast.js';
import { generateData } from '../src/data.js';
import { SortEngine } from '../src/engine.js';
import { fewestMoves } from '../src/hand.js';
import { libraryInputSize } from '../src/library.js';
import { NEXT_RULES, makeNextQuestion } from '../src/quiz.js';
import { describeEvent } from '../src/simulator.js';
import { readPrefs } from '../src/store.js';

test('every bar can be followed through every sort without covering another', () => {
  for (const algorithm of algorithms)
    for (const pattern of ['random', 'duplicates']) {
      const input = generateData(Math.min(16, libraryInputSize(algorithm)), pattern, 0.41);
      const engine = new SortEngine(algorithm.id, input);
      engine.record(4000);
      const cast = new Cast(input);
      const original = new Set(cast.slots);
      const mirror = new SortEngine(algorithm.id, input);
      for (let at = 0; at < engine.size; at++) {
        cast.apply(engine.eventAt(at));
        mirror.stepForward();
        cast.slots.forEach((item, index) => {
          if (item) assert.equal(item.value, mirror.values[index], `${algorithm.id} step ${at}`);
        });
        const all = [...cast.slots.filter(Boolean), ...cast.held];
        assert.equal(new Set(all.map((item) => item.slot)).size, all.length, algorithm.id);
        if (!algorithm.altersInput) assert.ok(all.every((item) => original.has(item)));
      }
    }
});

test('a settled slot really never changes again', () => {
  const engine = new SortEngine('quickHoare', generateData(24, 'random', 0.3));
  engine.record();
  const last = lastChanges(engine);
  const end = [...engine.initial].sort((a, b) => a - b);
  for (let step = 0; step <= engine.size; step++) {
    engine.seek(step);
    last.forEach((when, slot) => {
      if (step >= when) assert.equal(engine.values[slot], end[slot]);
    });
  }
});

test('the next move asked about is the one its rule gives', () => {
  for (const id of Object.keys(NEXT_RULES))
    for (let k = 1; k <= 60; k++) {
      const { engine, starts } = makeNextQuestion(id, generateData(8, 'random', k / 61));
      for (const { at, pair } of starts) {
        engine.seek(at);
        const { values } = engine;
        let expected;
        if (id === 'selection') {
          const sorted = [...values].sort((a, b) => a - b);
          const front = values.findIndex((v, i) => v !== sorted[i]);
          expected = [front, values.indexOf(sorted[front])];
        } else {
          const first = values.findIndex((v, i) => v > values[i + 1]);
          expected = [first, first + 1];
        }
        assert.deepEqual(pair, expected);
      }
    }
});

test('fewest moves counts what lies outside the longest rising run', () => {
  assert.equal(fewestMoves([1, 2, 3]), 0);
  assert.equal(fewestMoves([3, 1, 2]), 1);
  assert.equal(fewestMoves([4, 3, 2, 1]), 3);
  assert.equal(fewestMoves([2, 2, 1, 2]), 1);
});

test('events are told by value, with the right particles', () => {
  const { bubble, radixLsd } = algorithmById;
  assert.equal(describeEvent({ t: 'c', i: 0, j: 1 }, bubble, [12, 7]), '12가 7보다 큽니다');
  assert.equal(describeEvent({ t: 'c', i: 0, j: 1 }, bubble, [3, 10]), '3이 10보다 작습니다');
  assert.equal(describeEvent({ t: 's', i: 0, j: 1 }, bubble, [6, 9]), '6과 9의 자리를 바꿉니다');
  assert.equal(describeEvent({ t: 'c', i: 0, j: 0 }, radixLsd, [5]), '5를 읽습니다');
});

test('old defaults saved in the browser give way, real choices stay', () => {
  const old = readPrefs({ count: 100, speed: 96, libraryView: 'weave', settingsOpen: true });
  assert.deepEqual([old.count, old.libraryView, old.settingsOpen], [24, 'motion', false]);
  assert.equal(readPrefs({ count: 500 }).count, 500);
  assert.equal(readPrefs({ ...old, count: 100 }).count, 100);
});
