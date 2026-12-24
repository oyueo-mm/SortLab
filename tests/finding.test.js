import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { algorithms, algorithmById } from '../src/algorithms.js';
import { FAMILIES, parodies, reading, standard } from '../src/families.js';
import { makeQuiz, QUIZ_POOL } from '../src/quiz.js';
import { parseRoute } from '../src/router.js';
import { searchAlgorithms } from '../src/search.js';
import { parseCustomArray } from '../src/settings-ui.js';
import { readPrefs, validCompareIds } from '../src/store.js';

const first = (query) => searchAlgorithms(algorithms, query)[0]?.id;

test('sorts are found by Korean, English, initials and the names people use', () => {
  assert.equal(first('버블'), 'bubble');
  assert.equal(first('BUBBLE sort'), 'bubble');
  assert.equal(first('ㅂㅂ'), 'bubble');
  assert.equal(first('ㅂㅎ'), 'merge');
  assert.equal(first('거품'), 'bubble');
  assert.ok(searchAlgorithms(algorithms, '파이썬').some((a) => a.id === 'timsort'));
  assert.deepEqual(searchAlgorithms(algorithms, 'zzzz'), []);
  assert.equal(searchAlgorithms(algorithms, '  ').length, algorithms.length);
});

test('the reading order visits every sort once', () => {
  assert.equal(standard.length + parodies.length, algorithms.length);
  assert.equal(new Set(reading.map((a) => a.id)).size, algorithms.length);
  for (const { faces, category } of FAMILIES)
    for (const id of faces) assert.equal(algorithmById[id]?.category, category, id);
});

test('addresses lead somewhere even when they are wrong', () => {
  assert.deepEqual(parseRoute(''), { page: 'home', args: [] });
  assert.deepEqual(parseRoute('#/sort/merge/nearly'), { page: 'sort', args: ['merge', 'nearly'] });
  assert.deepEqual(parseRoute('#/sort', 'heap'), { page: 'sort', args: ['heap'] });
  for (const bad of ['#/nope', '#/sort/constructor', '#/sort/nope'])
    assert.equal(parseRoute(bad).unknown, true, bad);
  assert.equal(parseRoute('#/%E0%A4%A').page, 'home');
});

test('typed arrays are read or explained', () => {
  assert.deepEqual(parseCustomArray('5, 3  8\n1').values, [5, 3, 8, 1]);
  for (const bad of ['', '7', '1, -2', '1, 2.5', '0, 3', '1, 10000', 'a b', '1 '.repeat(201)])
    assert.ok(parseCustomArray(bad).error, bad);
});

test('settings saved by older versions are repaired', () => {
  assert.equal(readPrefs({ imageMode: 'pixels' }).imageMode, 'tiles');
  const broken = readPrefs({
    algo: 'gone',
    count: 'many',
    speed: 9000,
    style: 3,
    compareIds: ['bubble'],
  });
  assert.equal(broken.algo, 'quickHoare');
  assert.equal(broken.count, 100);
  assert.equal(broken.speed, 200);
  assert.equal(broken.style, 'bars');
  assert.equal(broken.compareIds.length, 4);
  assert.equal(readPrefs(null).algo, 'quickHoare');
  assert.equal(validCompareIds(['bubble', 'heap', 'merge', 'stalin']), null);
});

test('quiz questions have one answer among four different sorts', () => {
  for (let round = 0; round < 50; round++) {
    const quiz = makeQuiz(8);
    assert.equal(new Set(quiz.map((q) => q.answer)).size, 8);
    for (const { answer, options } of quiz) {
      assert.equal(new Set(options).size, 4);
      assert.ok(options.includes(answer));
    }
  }
  assert.ok(QUIZ_POOL.every((id) => algorithmById[id]));
});
