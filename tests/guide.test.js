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
import { entryFor, entryMarkup, guideMarkup } from '../src/entry-ui.js';
/** A sort's page: the guide beside the stage, then the entry below it. */
const page = (id) => guideMarkup(entryFor(id)) + entryMarkup(entryFor(id));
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
test('every entry, parodies included, renders its facts, steps and source without holes', () => {
  for (const { id, name } of algorithms) {
    const html = page(id);
    assert.ok(!/undefined|null|NaN/.test(html.replace(/<pre[\s\S]*?<\/pre>/g, '')), id);
    assert.ok(html.includes('<dt>추가 메모리</dt>'), id);
    assert.ok(html.includes('<pre tabindex="0">'), id);
    assert.equal(html.includes('class="steps"'), standard.includes(algorithmById[id]), name);
  }
  const insertion = page('insertion');
  for (const marker of ['O(n²)', '유지됨 (안정 정렬)', '2,000개까지', '잘하는 것', '못하는 것'])
    assert.ok(insertion.includes(marker), marker);
  assert.equal((insertion.match(/<li>/g) || []).length, 3);
  assert.equal(page('no-such-sort'), '');
});
test('sorts that cheat or may never finish say so', () => {
  assert.ok(page('stalin').includes('정렬이 아닙니다'));
  assert.ok(!page('merge').includes('class="notice"'));
});
test('unverified best/worst complexities are not invented', () => {
  const bubble = getGuideEntry('bubble', algorithmById, algorithmDescriptions, standard);
  assert.equal(bubble.best, 'O(n)');
  assert.equal(bubble.worst, 'O(n²)');
  const slow = getGuideEntry('smoothStyle', algorithmById, algorithmDescriptions, standard);
  assert.equal(slow.best, 'O(n)');
  assert.equal(slow.worst, 'O(n log n)');
  assert.ok(entryMarkup(slow).includes('가장 나쁠 때'));
  assert.ok(Object.keys(complexityCases).length < standard.length);
});
