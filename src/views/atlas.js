import { algorithmById } from '../algorithms.js';
import { generateData, patterns } from '../data.js';
import { $, $$, escapeHtml } from '../dom.js';
import { SortEngine } from '../engine.js';
import { FAMILIES, parodies, standard } from '../families.js';
import { icon } from '../icons.js';
import {
  LIBRARY_COMPLETE_HOLD_MS,
  LIBRARY_SPEEDS,
  advanceLibraryCard,
  libraryInputSize,
  sortLibraryAlgorithms,
} from '../library.js';
import { GridSortView } from '../grid-view.js';
import { matchScore } from '../search.js';
import { prefs, save } from '../store.js';
import { TileSheet } from '../tiles.js';
import { BarView } from '../visual.js';

const ORDERS = [
  ['learning', '학습 순서'],
  ['name', '이름순'],
  ['complexity', '빠른 순'],
];
const TRAITS = [
  ['stable', '안정 정렬', (a) => a.stable],
  ['constant', '추가 메모리 O(1)', (a) => a.space.startsWith('O(1)')],
  ['large', '1만 개도 가능', (a) => !a.maxSize],
];

const options = (list, selected) =>
  list
    .map(
      ([id, name]) =>
        `<option value="${id}" ${String(id) === String(selected) ? 'selected' : ''}>${name}</option>`,
    )
    .join('');

function card(algorithm, pattern) {
  const facts = [algorithm.avg, algorithm.stable ? '안정' : ''].filter(Boolean).join(' · ');
  return `<li><a class="card" data-id="${algorithm.id}" href="#/sort/${algorithm.id}${pattern === 'random' ? '' : `/${pattern}`}">
    <canvas ${prefs.libraryView === 'weave' ? `data-weave="${algorithm.id}" data-pattern="${pattern}"` : `data-motion="${algorithm.id}"`} aria-hidden="true"></canvas>
    <b>${escapeHtml(algorithm.name)}</b><span lang="en">${escapeHtml(algorithm.en.replace(/ \(.*\)$/, ''))}</span><small>${escapeHtml(facts)}</small></a></li>`;
}

export function mountAtlas(root, [slug]) {
  let query = '';
  let pattern = 'random';
  const traits = new Set();
  root.innerHTML = `<div class="atlas">
  <header class="atlas-head"><h1 tabindex="-1">정렬 도감</h1><p>같은 숫자 48개를 정렬했습니다. 아주 느린 정렬만 숫자를 줄였습니다.</p></header>
  <div class="atlas-tools">
    <label class="field search">${icon('search', 18)}<input type="search" id="atlas-query" placeholder="이름, 영어, 초성 (ㅂㅎ)" aria-label="도감에서 찾기" autocomplete="off" /></label>
    <label class="field"><span>배열</span><select id="atlas-pattern">${options(
      patterns.map((p) => [p.id, p.name]),
      pattern,
    )}</select></label>
    <label class="field"><span>순서</span><select id="atlas-order">${options(ORDERS, prefs.librarySortMode)}</select></label>
    <label class="field"><span>표본</span><select id="atlas-view">${options(
      [
        ['weave', '무늬'],
        ['motion', '움직임'],
      ],
      prefs.libraryView,
    )}</select></label>
    <label class="field" id="atlas-speed-field"><span>속도</span><select id="atlas-speed">${options(
      LIBRARY_SPEEDS.map((n) => [n, `${n}×`]),
      prefs.librarySpeed,
    )}</select></label>
    <div class="traits" role="group" aria-label="성질로 거르기">${TRAITS.map(([id, name]) => `<button type="button" class="choice" data-trait="${id}" aria-pressed="false">${name}</button>`).join('')}</div>
  </div>
  <div class="atlas-body"><nav class="chapters" aria-label="계열">${[
    ...FAMILIES,
    { slug: 'parody', name: '패러디·실험' },
  ]
    .map((f) => `<button type="button" data-chapter="${f.slug}">${f.name}<span></span></button>`)
    .join(
      '',
    )}</nav><div id="atlas-list"></div></div><p class="sr-only" id="atlas-count" role="status"></p></div>`;

  const sheet = new TileSheet();
  const list = $('#atlas-list', root);
  let motion = [];
  let watcher = null;

  const render = () => {
    sheet.clear();
    watcher?.disconnect();
    motion = [];
    const keep = (a) =>
      matchScore(a, query) > 0 && TRAITS.every(([id, , test]) => !traits.has(id) || test(a));
    const chapters = [
      ...FAMILIES.map((family) => ({
        ...family,
        items: standard.filter((a) => a.category === family.category && keep(a)),
      })),
      {
        slug: 'parody',
        name: '패러디·실험',
        note: '정렬이 아닌 것도 있습니다. 값을 지우거나 바꾸고, 끝내 정렬하지 못하기도 합니다.',
        items: parodies.filter(keep),
      },
    ];
    list.innerHTML =
      chapters
        .filter((chapter) => chapter.items.length)
        .map(
          (
            chapter,
          ) => `<section class="chapter" id="chapter-${chapter.slug}" aria-labelledby="title-${chapter.slug}"><h2 id="title-${chapter.slug}">${chapter.name}</h2><p>${chapter.note}</p>
      <ul class="cards">${sortLibraryAlgorithms(chapter.items, prefs.librarySortMode)
        .map((a) => card(a, pattern))
        .join('')}</ul></section>`,
        )
        .join('') ||
      `<div class="empty"><p>“${escapeHtml(query)}”에 맞는 정렬이 없습니다.</p><button type="button" class="button" data-reset>조건 지우기</button></div>`;
    for (const chapter of chapters) {
      const link = $(`[data-chapter="${chapter.slug}"]`, root);
      link.disabled = !chapter.items.length;
      $('span', link).textContent = chapter.items.length;
    }
    const count = chapters.reduce((sum, chapter) => sum + chapter.items.length, 0);
    $('#atlas-count', root).textContent = `${count}가지`;
    $('#atlas-speed-field', root).hidden = prefs.libraryView !== 'motion';
    sheet.addAll(list);
    if (prefs.libraryView === 'motion') startMotion();
  };

  const freshEngine = (id) =>
    new SortEngine(id, generateData(libraryInputSize(algorithmById[id]), pattern));
  const startMotion = () => {
    motion = $$('[data-motion]', list).map((canvas) => {
      const id = canvas.dataset.motion;
      const View = algorithmById[id].grid ? GridSortView : BarView;
      return {
        id,
        canvas,
        view: new View(canvas, { compact: true, palette: prefs.palette }),
        engine: null,
        visible: false,
        pending: 0,
      };
    });
    watcher = new IntersectionObserver((entries) => {
      for (const entry of entries)
        motion.find((m) => m.canvas === entry.target).visible = entry.isIntersecting;
    });
    motion.forEach((m) => watcher.observe(m.canvas));
  };

  const jump = (target, behavior = 'smooth') =>
    $(`#chapter-${target}`, root)?.scrollIntoView({ block: 'start', behavior });

  render();
  // Follow the chapter being read.
  const onScroll = () => {
    const current = $$('.chapter', root)
      .filter((c) => c.getBoundingClientRect().top < 220)
      .at(-1);
    for (const link of $$('[data-chapter]', root))
      link.toggleAttribute('aria-current', `chapter-${link.dataset.chapter}` === current?.id);
  };
  addEventListener('scroll', onScroll, { passive: true });

  const onInput = ({ target }) => {
    if (target.id === 'atlas-query') query = target.value;
    else if (target.id === 'atlas-pattern') pattern = target.value;
    else if (target.id === 'atlas-order') prefs.librarySortMode = target.value;
    else if (target.id === 'atlas-view') prefs.libraryView = target.value;
    else if (target.id === 'atlas-speed') prefs.librarySpeed = Number(target.value);
    else return;
    save();
    if (target.id !== 'atlas-speed') render();
  };
  root.addEventListener('input', onInput);

  return {
    afterMount() {
      if (slug) jump(slug, 'instant');
    },
    click(event) {
      const trait = event.target.closest('[data-trait]');
      const chapter = event.target.closest('[data-chapter]');
      if (chapter) jump(chapter.dataset.chapter);
      if (trait) {
        const id = trait.dataset.trait;
        if (!traits.delete(id)) traits.add(id);
        trait.setAttribute('aria-pressed', String(traits.has(id)));
        render();
      }
      if (event.target.closest('[data-reset]')) {
        query = '';
        traits.clear();
        $('#atlas-query', root).value = '';
        $$('[data-trait]', root).forEach((b) => b.setAttribute('aria-pressed', 'false'));
        render();
      }
    },
    frame(dt, now) {
      sheet.frame(now);
      for (const m of motion) {
        if (!m.visible) continue;
        const held = m.engine?.completed && now - m.engine.finishedAt > LIBRARY_COMPLETE_HOLD_MS;
        if (!m.engine || held) {
          m.engine = freshEngine(m.id);
          m.pending = 0;
        }
        if (!m.engine.completed)
          m.pending = advanceLibraryCard(m.engine, m.pending, dt, prefs.librarySpeed);
        m.view.draw(m.engine.values, {
          highlight: m.engine.highlight,
          completed: m.engine.completed && !m.engine.failed,
          finishedAt: m.engine.finishedAt,
          now,
          signed: m.id === 'burntPancake',
        });
      }
    },
    unmount() {
      sheet.clear();
      watcher?.disconnect();
      removeEventListener('scroll', onScroll);
      root.removeEventListener('input', onInput);
    },
  };
}
