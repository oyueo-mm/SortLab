import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { algorithms, algorithmById } from '../src/algorithms.js';
import { algorithmDescriptions } from '../src/descriptions.js';
import {
  algorithmsInCollection,
  filterLibraryAlgorithms,
  CATALOG_CATEGORIES,
} from '../src/library.js';
import { CATEGORY_TITLES, groupCatalogAlgorithms, getGuideEntry } from '../src/catalog.js';
import { guideNotes, complexityCases } from '../src/guide-notes.js';
import { guideIndexMarkup, guideArticleMarkup } from '../src/guide-ui.js';
const standard = algorithmsInCollection(algorithms);
test('all 93 standard algorithms have individual explanations with three steps and strengths/limitations', () => {
  assert.equal(standard.length, 93);
  assert.equal(Object.keys(guideNotes).length, 93);
  for (const a of standard) {
    const g = getGuideEntry(a.id, algorithmById, algorithmDescriptions, standard);
    assert.ok(g, a.id);
    assert.equal(g.steps.length, 3, a.id);
    assert.ok(
      g.steps.every((step) => typeof step === 'string' && step.length >= 6),
      a.id,
    );
    assert.ok(g.strength.length >= 8, a.id);
    assert.ok(g.weakness.length >= 8, a.id);
    assert.equal(g.algo.id, a.id);
    assert.ok(
      g.related.every((rel) => rel.id !== a.id && rel.category === a.category),
      a.id,
    );
  }
  assert.equal(getGuideEntry('stalin', algorithmById, algorithmDescriptions, standard), null);
  assert.equal(getGuideEntry('not-an-id', algorithmById, algorithmDescriptions, standard), null);
});
test('nine chapter groups cover all 93 sorts exactly once in the configured learning order', () => {
  const groups = groupCatalogAlgorithms(standard);
  assert.equal(groups.length, CATALOG_CATEGORIES.length);
  assert.deepEqual(
    groups.map((g) => g.category),
    CATALOG_CATEGORIES,
  );
  assert.deepEqual(
    groups.flatMap((g) => g.items.map((a) => a.id)).sort(),
    standard.map((a) => a.id).sort(),
  );
  assert.ok(groups.every((g) => g.title === CATEGORY_TITLES[g.category] && g.items.length));
});
test('name, complexity, category filtering and search remain grouped without rearranging sections', () => {
  for (const mode of ['learning', 'name', 'complexity']) {
    const items = filterLibraryAlgorithms(algorithms, '', '전체', 'standard', mode),
      groups = groupCatalogAlgorithms(items);
    assert.equal(groups.flatMap((g) => g.items).length, 93);
    assert.deepEqual(
      groups.map((g) => g.category),
      CATALOG_CATEGORIES,
    );
    const within = groups.flatMap((g) => g.items);
    assert.deepEqual(within.map((a) => a.id).sort(), standard.map((a) => a.id).sort());
  }
  const quick = filterLibraryAlgorithms(algorithms, '', '퀵·분할', 'standard', 'name');
  assert.equal(groupCatalogAlgorithms(quick).length, 1);
  const found = filterLibraryAlgorithms(algorithms, 'Hoare', '전체', 'standard');
  assert.ok(found.some((a) => a.id === 'quickHoare'));
  assert.equal(groupCatalogAlgorithms([]).length, 0);
});
test('article template renders step instructions, complexity, animation controls and related algorithm links', () => {
  const entry = getGuideEntry('insertion', algorithmById, algorithmDescriptions, standard);
  const html = guideArticleMarkup(entry);
  for (const marker of [
    '작동 원리',
    '복잡도',
    '장점과 한계',
    'guide-canvas',
    'data-action="guide-play"',
    'data-action="guide-back"',
    'data-action="guide-visual"',
    'O(n²)',
    'Insertion Sort',
  ])
    assert.ok(html.includes(marker), marker);
  assert.equal((html.match(/<li>/g) || []).length, 3);
  assert.ok(!html.includes('undefined'));
  assert.ok(guideArticleMarkup(null).includes('선택'));
});
test('guide index separates categories, preserves active choice and filters Korean/English names', () => {
  const html = guideIndexMarkup(standard, 'quickHoare');
  assert.equal((html.match(/class="guide-index-chapter"/g) || []).length, 9);
  assert.equal((html.match(/data-action="guide-select"/g) || []).length, 93);
  assert.ok(html.includes('data-id="quickHoare" aria-current="true"'));
  const filtered = guideIndexMarkup(standard, 'quickHoare', 'hoare');
  assert.equal((filtered.match(/data-action="guide-select"/g) || []).length, 1);
  assert.ok(!filtered.includes('버블 정렬'));
  assert.ok(guideIndexMarkup(standard, 'quickHoare', 'abcdefg-qqq').includes('검색 결과'));
});
test('unverified best/worst complexities are not invented', () => {
  const bubble = getGuideEntry('bubble', algorithmById, algorithmDescriptions, standard);
  assert.equal(bubble.best, 'O(n)');
  assert.equal(bubble.worst, 'O(n²)');
  const slow = getGuideEntry('smoothStyle', algorithmById, algorithmDescriptions, standard);
  assert.equal(slow.best, 'O(n)');
  assert.equal(slow.worst, 'O(n log n)');
  assert.ok(guideArticleMarkup(slow).includes('최악 시간'));
  assert.ok(Object.keys(complexityCases).length < standard.length);
});
