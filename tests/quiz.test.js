import assert from 'node:assert/strict';
import test from 'node:test';
import { algorithmById } from '../src/algorithms.js';
import { SortEngine } from '../src/engine.js';
import { NOTES } from '../src/notes.js';
import { dayKey, daysInRow, readLog, withDaily } from '../src/quiz-log.js';
import {
  DAILY_LENGTH,
  KINDS,
  QUIZ_POOL,
  RACE_MARGIN,
  endless,
  makeDaily,
  makeSet,
  passes,
  seeded,
} from '../src/quiz.js';

const many = (kind, count) => makeSet(Array(count).fill(kind), seeded(kind), 2);

test('every question with options has one answer among different sorts', () => {
  assert.ok(QUIZ_POOL.every((id) => algorithmById[id]));
  for (const [kind, size] of [
    ['watch', 4],
    ['frozen', 3],
    ['race', 3],
  ])
    for (const { answer, options } of many(kind, 60)) {
      assert.equal(new Set(options).size, size);
      assert.ok(options.includes(answer));
    }
  assert.equal(new Set(many('watch', QUIZ_POOL.length).map((q) => q.answer)).size, 24);
});

test('a frozen picture can only come from its answer', () => {
  for (const { answer, options, input, now, at } of many('frozen', 60)) {
    const engine = new SortEngine(answer, input);
    engine.record();
    engine.seek(at);
    assert.deepEqual([...engine.values], now);
    for (const id of options) assert.equal(passes(id, input, now), id === answer, id);
  }
});

test('the winner of a race wins clearly', () => {
  for (const { answer, options, sizes } of many('race', 60)) {
    const [first, second] = [...sizes].sort((a, b) => a - b);
    assert.equal(options[sizes.indexOf(first)], answer);
    assert.ok(first <= second * RACE_MARGIN);
  }
});

test('following every move sorts the bars', () => {
  for (const { input, moves } of many('follow', 60)) {
    const values = [...input];
    for (const {
      pair: [i, j],
    } of moves)
      [values[i], values[j]] = [values[j], values[i]];
    assert.deepEqual(
      values,
      [...input].sort((a, b) => a - b),
    );
  }
});

test('a day has the same questions for everyone, and another day has others', () => {
  const plain = (day) => JSON.stringify(makeDaily(day));
  assert.equal(makeDaily('2026-12-24').length, DAILY_LENGTH);
  assert.equal(plain('2026-12-24'), plain('2026-12-24'));
  assert.notEqual(plain('2026-12-24'), plain('2026-12-25'));
  for (let day = 1; day <= 28; day++) plain(`2027-02-${String(day).padStart(2, '0')}`);
});

test('endless play brings every kind and starts with the well-known sorts', () => {
  const source = endless(seeded('endless'));
  const asked = Array.from({ length: 30 }, () => source.next().value);
  assert.deepEqual(new Set(asked.map((q) => q.kind)), new Set(KINDS));
  const early = asked.slice(0, 5).filter((q) => q.kind === 'watch');
  assert.ok(early.every((q) => QUIZ_POOL.indexOf(q.answer) < 10));
});

test('days in a row are counted, and only the first try of a day', () => {
  let log = readLog(null);
  log = withDaily(log, '2026-12-30', [true, false]);
  log = withDaily(log, '2026-12-31', [true, true]);
  log = withDaily(log, '2027-01-01', [false, true]);
  assert.deepEqual([log.days, log.marks], [3, [false, true]]);
  assert.equal(withDaily(log, '2027-01-01', [true, true]), log);
  assert.equal(daysInRow(log, '2027-01-02'), 3);
  assert.equal(daysInRow(log, '2027-01-03'), 0);
  assert.equal(withDaily(log, '2027-01-05', [true]).days, 1);
  assert.equal(dayKey(new Date(2026, 0, 5)), '2026-01-05');
});

test('a damaged quiz log is repaired', () => {
  const log = readLog({ best: -2, day: 'x', marks: 'y', days: 9, known: ['bubble', 'nope'] });
  assert.deepEqual(log, { best: 0, day: '', marks: [], days: 0, known: ['bubble'] });
});

test('notes stay in short phrases', () => {
  for (const [id, lines] of Object.entries(NOTES))
    for (const line of lines) {
      assert.ok(line.length <= 52, `${id}: ${line}`);
      assert.doesNotMatch(line, /(니다|한다|된다|이다|세요|\.)$/, `${id}: ${line}`);
    }
});
