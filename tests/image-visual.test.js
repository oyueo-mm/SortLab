import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { colorForValue, PALETTES } from '../src/palette.js';
import {
  IMAGE_MODES,
  IMAGE_PIECES,
  imageCountFor,
  imageInputFor,
  ImageSortView,
} from '../src/image-sort.js';
import { settingsMarkup } from '../src/settings-ui.js';
import { patterns } from '../src/data.js';
import { SortEngine } from '../src/engine.js';
test('height palettes remain deterministic and distinct at the extremes', () => {
  assert.equal(Object.keys(PALETTES).length, 3);
  for (const p of Object.keys(PALETTES)) {
    const low = colorForValue(1, 1, 100, p),
      high = colorForValue(100, 1, 100, p);
    assert.notEqual(low, high);
    assert.equal(colorForValue(25, 1, 100, p), colorForValue(25, 1, 100, p));
    assert.ok(/^rgb\(\d+,\d+,\d+\)$/.test(low));
    assert.ok(/^rgb\(\d+,\d+,\d+\)$/.test(high));
  }
});
test('only strips and tiles remain; both respect algorithm-specific limits', () => {
  assert.deepEqual(Object.keys(IMAGE_MODES), ['strips', 'tiles']);
  assert.deepEqual(Object.keys(IMAGE_PIECES), ['strips', 'tiles']);
  assert.equal(imageCountFor('strips', 512, 80), 64);
  assert.equal(imageCountFor('tiles', 256, 100), 64);
  assert.equal(imageCountFor('tiles', 16384), 16384);
  assert.equal(imageCountFor('tiles', 16384, 2000), 1024);
  for (const n of IMAGE_PIECES.tiles) assert.equal(Math.sqrt(n) % 1, 0);
});
const asset = { canvas: { width: 960, height: 600 } };
test('both restoration modes preserve one unique source position for every fragment', () => {
  for (const mode of ['strips', 'tiles'])
    for (const n of IMAGE_PIECES[mode]) {
      const original = imageInputFor(asset, mode, n, 'random', 0.23);
      assert.equal(original.length, n);
      assert.deepEqual(
        [...original].sort((a, b) => a - b),
        Array.from({ length: n }, (_, i) => i + 1),
      );
      assert.deepEqual(
        imageInputFor(asset, mode, n, 'ascending', 0.23),
        Array.from({ length: n }, (_, i) => i + 1),
      );
    }
});
test('four algorithms can restore the same tile-permutation input independently', () => {
  for (const mode of ['strips', 'tiles']) {
    const input = imageInputFor(asset, mode, 64, 'random', 0.433),
      engines = ['bubble', 'quickHoare', 'merge', 'heap'].map((id) => new SortEngine(id, input));
    for (const e of engines) {
      assert.deepEqual(e.initial, input);
      let budget = 20000;
      while (!e.completed && budget-- > 0) e.stepForward();
      assert.ok(e.completed && !e.failed, e.id);
      assert.deepEqual(
        e.values,
        [...input].sort((a, b) => a - b),
        e.id,
      );
    }
  }
});
function fakeCanvas() {
  const calls = [];
  const ctx = {
    setTransform() {},
    fillRect(...args) {
      calls.push({ name: 'fillRect', args });
    },
    strokeRect() {},
    save() {},
    restore() {},
    beginPath() {},
    rect() {},
    roundRect() {},
    clip() {},
    drawImage(...args) {
      calls.push({ name: 'drawImage', args });
    },
  };
  return {
    calls,
    width: 0,
    height: 0,
    getContext: () => ctx,
    getBoundingClientRect: () => ({ width: 600, height: 360, left: 0, top: 0 }),
  };
}
test('vertical strip renderer uses original fragment key rather than destination index', () => {
  const cv = fakeCanvas(),
    v = new ImageSortView(cv, { asset, mode: 'strips' });
  v.draw([4, 1, 3, 2], { sequence: 1 });
  const images = cv.calls.filter((call) => call.name === 'drawImage');
  assert.equal(images.length, 4);
  assert.equal(images[0].args[1], 720);
  assert.equal(images[1].args[1], 0);
  assert.equal(images[2].args[1], 480);
  assert.equal(images[3].args[1], 240);
  v.draw([4, 1, 3, 2], { sequence: 1 });
  assert.equal(cv.calls.filter((call) => call.name === 'drawImage').length, 4);
  v.draw([1, 2, 3, 4], { sequence: 2, completed: true, finishedAt: 0, now: 800 });
  assert.equal(cv.calls.filter((call) => call.name === 'drawImage').length, 8);
});
test('tile renderer uses original source coordinates and restores all four image pieces', () => {
  const cv = fakeCanvas(),
    v = new ImageSortView(cv, { asset, mode: 'tiles' });
  v.draw([4, 1, 3, 2], { sequence: 1 });
  const images = cv.calls.filter((call) => call.name === 'drawImage');
  assert.equal(images.length, 4);
  assert.equal(images[0].args[1], 480);
  assert.equal(images[0].args[2], 300);
  assert.equal(images[1].args[1], 0);
  assert.equal(images[1].args[2], 0);
  v.draw([1, 2, 3, 4], { sequence: 2 });
  assert.equal(cv.calls.filter((call) => call.name === 'drawImage').length, 8);
});
test('settings expose only two image restoration modes, artwork uploads and original data patterns', () => {
  const base = {
    style: 'bars',
    palette: 'rainbow',
    imageMode: 'strips',
    imageCount: 64,
    imageTheme: 'lake',
    count: 100,
    speed: 82,
    pattern: 'random',
    soundOn: true,
    volume: 70,
    soundStyle: 'retro',
  };
  const regular = settingsMarkup(base, patterns, [100, 500, 1000], '호수');
  assert.ok(regular.includes('data-action="palette"'));
  assert.ok(regular.includes('count-range'));
  const image = settingsMarkup({ ...base, style: 'image' }, patterns, [100, 500, 1000], '내 사진');
  for (const name of [
    'data-action="image-mode"',
    'data-action="image-count"',
    'image-upload',
    'image-source-name',
    '사진은 이 기기 밖으로 나가지 않음',
    'data-action="pattern"',
  ])
    assert.ok(image.includes(name), name);
  assert.equal((image.match(/data-action="image-mode"/g) || []).length, 2);
  assert.ok(!image.includes('data-action="image-metric"'));
  assert.ok(!image.includes('data-value="pixels"'));
});
