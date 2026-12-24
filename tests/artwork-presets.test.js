import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync, statSync } from 'node:fs';
import { ART_PRESETS, ART_BY_ID, DEFAULT_ART_BY_MODE } from '../src/art-presets.js';
import { IMAGE_THEMES, normalizeImage } from '../src/image-sort.js';
import { settingsMarkup } from '../src/settings-ui.js';
import { patterns } from '../src/data.js';
test('seven rights-audited masterpieces are locally bundled as valid nonempty WebP files', () => {
  assert.equal(ART_PRESETS.length, 7);
  assert.equal(new Set(ART_PRESETS.map((a) => a.id)).size, 7);
  for (const preset of ART_PRESETS) {
    assert.ok(preset.source.startsWith('https://commons.wikimedia.org/wiki/File:'), preset.id);
    assert.ok(preset.license, preset.id);
    assert.equal(IMAGE_THEMES[preset.id], preset.name);
    const blob = readFileSync(new URL('../' + preset.url, import.meta.url));
    assert.ok(blob.byteLength > 12000, preset.id + ' missing local artwork');
    assert.equal(blob.toString('ascii', 0, 4), 'RIFF');
    assert.equal(blob.toString('ascii', 8, 12), 'WEBP');
  }
});
test('each sorting mode defaults to a famous and recognizable image', () => {
  assert.deepEqual(DEFAULT_ART_BY_MODE, { strips: 'greatwave', tiles: 'monalisa' });
  for (const id of Object.values(DEFAULT_ART_BY_MODE)) assert.ok(ART_BY_ID[id]);
  for (const id of ['lake', 'sunset', 'aurora']) assert.ok(IMAGE_THEMES[id]);
});
test('settings show seven thumbnail buttons, source attribution, legacy examples and file upload', () => {
  const state = {
    style: 'image',
    imageTheme: 'greatwave',
    imageMode: 'strips',
    imageCount: 128,
    count: 100,
    speed: 82,
    pattern: 'random',
    soundOn: true,
    volume: 70,
    soundStyle: 'retro',
    palette: 'rainbow',
  };
  const html = settingsMarkup(state, patterns, [100, 500], ART_BY_ID.greatwave.name);
  assert.equal((html.match(/class="art-preset"/g) || []).length, 7);
  for (const id of ART_PRESETS.map((a) => a.id)) {
    assert.ok(html.includes('data-value="' + id + '"'), id);
    assert.ok(html.includes('assets/art/' + id + '.webp'), id);
  }
  assert.ok(html.includes('art-credit'));
  assert.ok(html.includes('image-upload'));
  assert.ok(html.includes('기존 풍경'));
  assert.ok(html.includes('작품 출처'));
});
test('normalization preserves artwork portrait and landscape ratios rather than center cropping', () => {
  const original = globalThis.document;
  const created = [];
  globalThis.document = {
    createElement: () => {
      const canvas = {
        width: 0,
        height: 0,
        getContext: () => ({ drawImage: (...args) => created.push(args) }),
      };
      return canvas;
    },
  };
  try {
    const portrait = normalizeImage({ naturalWidth: 500, naturalHeight: 750 });
    assert.equal(portrait.height, 600);
    assert.equal(portrait.width, 400);
    const landscape = normalizeImage({ naturalWidth: 1200, naturalHeight: 800 });
    assert.equal(landscape.width, 900);
    assert.equal(landscape.height, 600);
    assert.equal(created.length, 2);
    assert.ok(
      created.every((a) => a.length === 5),
      'normalization should use complete image, not source-crop coordinates',
    );
  } finally {
    globalThis.document = original;
  }
});
