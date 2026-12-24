import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import {
  IMAGE_MODES,
  IMAGE_PIECES,
  imageCountFor,
  imageInputFor,
  imageFrameRect,
  imageIndexAt,
  ImageSortView,
  remapTilePixels,
} from '../src/image-sort.js';
import { settingsMarkup } from '../src/settings-ui.js';
import { patterns, generateData } from '../src/data.js';
import { algorithmById } from '../src/algorithms.js';
test('only original-image restoration remains: strips up to 2048 and tiles up to 128x128', () => {
  assert.deepEqual(IMAGE_PIECES.strips, [16, 32, 64, 128, 256, 512, 1024, 2048]);
  assert.deepEqual(IMAGE_PIECES.tiles, [16, 64, 256, 1024, 4096, 16384]);
  assert.deepEqual(Object.keys(IMAGE_MODES), ['strips', 'tiles']);
  assert.equal(imageCountFor('strips', 2048), 2048);
  assert.equal(imageCountFor('tiles', 16384), 16384);
  assert.equal(imageCountFor('tiles', 16384, algorithmById.bubble.maxSize), 1024);
  assert.equal(imageCountFor('tiles', 4096, algorithmById.bubble.maxSize), 1024);
});
test('artworks retain their ratio and stay centered inside the stage without cropping', () => {
  for (const [sw, sh] of [
    [960, 600],
    [595, 900],
    [960, 760],
  ]) {
    const f = imageFrameRect(1100, 510, sw, sh, false);
    assert.ok(f.x >= 0 && f.y >= 0);
    assert.ok(f.width <= 1100 && f.height <= 510);
    assert.ok(Math.abs(f.width / f.height - sw / sh) < 1e-8);
    assert.ok(Math.abs(1100 - f.x * 2 - f.width) < 1e-8);
    assert.ok(Math.abs(510 - f.y * 2 - f.height) < 1e-8);
  }
  assert.ok(imageFrameRect(1100, 510, 595, 900).x > 200);
});
test('blank stage margins never become sortable fragments, even for 128x128 tiles', () => {
  for (const mode of ['strips', 'tiles']) {
    const count = mode === 'strips' ? 2048 : 16384;
    for (const aspect of [
      [595, 900],
      [960, 600],
    ]) {
      const f = imageFrameRect(1000, 500, ...aspect),
        p = (x, y) => imageIndexAt(x, y, f, count, mode);
      assert.equal(p(f.x - 1, 250), -1);
      assert.equal(p(f.x + f.width + 1, 250), -1);
      assert.equal(p(500, f.y - 1), -1);
      assert.equal(p(500, f.y + f.height + 1), -1);
      assert.equal(p(f.x, f.y), 0);
      assert.equal(p(f.x + f.width - 0.001, f.y + f.height - 0.001), count - 1);
      assert.equal(p(f.x + f.width, f.y + f.height / 2), -1);
      assert.equal(p(f.x + f.width / 2, f.y + f.height), -1);
      assert.equal(p(NaN, 100), -1);
      assert.equal(p(f.x + f.width / 2, Infinity), -1);
    }
  }
});
test('row and column coordinates select the correct original tile', () => {
  const f = imageFrameRect(1000, 600, 500, 750),
    n = 16384,
    x = f.x + f.width / 4,
    y = f.y + f.height / 4;
  assert.equal(imageIndexAt(x, y, f, n, 'tiles'), 32 * 128 + 32);
  assert.equal(imageIndexAt(x, y + f.height / 2, f, n, 'tiles'), 96 * 128 + 32);
  assert.equal(imageIndexAt(x, y, f, n, 'strips'), n / 4);
});
function mockCanvas(width = 1000, height = 500, left = 40, top = 30) {
  const methods = [
    'setTransform',
    'fillRect',
    'strokeRect',
    'save',
    'restore',
    'beginPath',
    'rect',
    'roundRect',
    'clip',
    'drawImage',
  ];
  const ctx = Object.fromEntries(methods.map((name) => [name, () => {}]));
  return {
    width: 0,
    height: 0,
    getContext: () => ctx,
    getBoundingClientRect: () => ({ width, height, left, top }),
  };
}
test('image-only hit detection returns -1 in surrounding portrait-image whitespace', () => {
  for (const mode of ['strips', 'tiles']) {
    const cv = mockCanvas(),
      asset = { canvas: { width: 595, height: 900 } },
      view = new ImageSortView(cv, { asset, mode }),
      n = mode === 'strips' ? 128 : 256;
    view.lastValues = Array.from({ length: n }, (_, i) => i + 1);
    const f = imageFrameRect(1000, 500, 595, 900);
    assert.equal(view.nearestIndex(42, 280), -1);
    assert.equal(view.nearestIndex(540, 32), -1);
    assert.equal(
      view.nearestIndex(40 + f.x + f.width / 2, 30 + f.y + f.height / 2),
      mode === 'strips' ? 64 : 136,
    );
    assert.equal(view.nearestIndex(40 + f.x + f.width + 2, 280), -1);
  }
});
test('tile raster remapping moves original image regions rather than sorting their colors', () => {
  const source = new Uint32Array(16),
    side = 2,
    tileSize = 2;
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 4; x++) source[y * 4 + x] = 1 + Math.floor(y / 2) * 2 + Math.floor(x / 2);
  const restored = remapTilePixels(source, side, tileSize, [1, 2, 3, 4]);
  assert.deepEqual(restored, source);
  const shuffled = remapTilePixels(source, side, tileSize, [4, 3, 2, 1]);
  assert.deepEqual([...shuffled], [4, 4, 3, 3, 4, 4, 3, 3, 2, 2, 1, 1, 2, 2, 1, 1]);
  assert.deepEqual(remapTilePixels(source, side, tileSize, [1, 2, 3, 4]), source);
  assert.throws(() => remapTilePixels(source, side, tileSize, [1, 2, 5, 4]), RangeError);
});
test('128x128 tile remapping restores all 16,384 distinct source positions exactly', () => {
  const side = 128,
    tileSize = 4,
    width = side * tileSize,
    source = new Uint32Array(width * width);
  for (let row = 0; row < side; row++)
    for (let col = 0; col < side; col++)
      for (let dy = 0; dy < tileSize; dy++)
        source.fill(
          row * side + col + 1,
          (row * tileSize + dy) * width + col * tileSize,
          (row * tileSize + dy) * width + (col + 1) * tileSize,
        );
  const shuffledKeys = generateData(side * side, 'random', 0.295),
    shuffled = remapTilePixels(source, side, tileSize, shuffledKeys),
    restored = remapTilePixels(
      source,
      side,
      tileSize,
      Array.from({ length: side * side }, (_, i) => i + 1),
    );
  assert.deepEqual(restored, source);
  assert.notDeepEqual(shuffled, source);
  assert.equal(shuffled[0], shuffledKeys[0]);
  assert.equal(shuffled[(width - 1) * width + width - 1], shuffledKeys.at(-1));
  assert.deepEqual(
    imageInputFor(null, 'tiles', side * side, 'ascending'),
    Array.from({ length: side * side }, (_, i) => i + 1),
  );
});
test('128x128 is available in settings and effective limits are displayed discreetly', () => {
  const base = {
    style: 'image',
    palette: 'rainbow',
    imageMode: 'tiles',
    imageCount: 16384,
    imageEffectiveCount: 1024,
    imageTheme: 'starrynight',
    count: 100,
    speed: 82,
    pattern: 'random',
    soundOn: true,
    volume: 70,
    soundStyle: 'retro',
  };
  const html = settingsMarkup(base, patterns, [100, 500, 1000], '별이 빛나는 밤');
  assert.ok(html.includes('128×128'));
  assert.ok(html.includes('64×64'));
  assert.ok(html.includes('실제 적용 32×32'));
  assert.ok(html.includes('알고리즘 제한'));
  assert.ok(!html.includes('data-value="pixels"'));
  assert.ok(!html.includes('픽셀 정렬 기준'));
  const unlimited = settingsMarkup(
    { ...base, imageEffectiveCount: 16384 },
    patterns,
    [100, 500, 1000],
    '별이 빛나는 밤',
  );
  assert.ok(!unlimited.includes('image-size-limit'));
});
