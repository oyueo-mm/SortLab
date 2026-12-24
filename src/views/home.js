import { algorithmById } from '../algorithms.js';
import { $, $$, escapeHtml, number, prefersStill } from '../dom.js';
import { SortEngine } from '../engine.js';
import { FAMILIES, parodies, standard } from '../families.js';
import { generateData } from '../data.js';
import { icon } from '../icons.js';
import { colorForValue } from '../palette.js';
import { prefs } from '../store.js';
import { TileSheet } from '../tiles.js';
import { Timeline } from '../timeline.js';
import { drawWeave, weaveBitmap } from '../weave.js';

const SHOWCASE = ['bubble', 'heap', 'quickHoare', 'merge', 'cocktail', 'pancake', 'radixLsd'];
const HERO_LENGTH = 72;
const HERO_MS = 9000;
const HERO_HOLD_MS = 2600;

const LESSON = [7, 3, 9, 1, 6, 10, 2, 8, 5, 4];

const SITUATIONS = [
  {
    question: '거의 정렬되어 있다면',
    pattern: 'nearly',
    ids: ['insertion', 'timsort', 'naturalMerge'],
  },
  {
    question: '같은 값이 많다면',
    pattern: 'duplicates',
    ids: ['threeWayQuick', 'counting', 'bingo'],
  },
  { question: '메모리가 빠듯하다면', pattern: 'random', ids: ['heap', 'shell', 'comb'] },
  {
    question: '최악에도 느려지면 안 된다면',
    pattern: 'descending',
    ids: ['merge', 'heap', 'introsort'],
  },
];

const tile = (id, pattern = 'random') =>
  `<a class="tile" href="#/sort/${id}/${pattern}"><canvas data-weave="${id}" data-pattern="${pattern}" aria-hidden="true"></canvas><span>${escapeHtml(algorithmById[id].name)}</span></a>`;

const markup = () => `
<section class="hero">
  <a class="hero-weave" id="hero-link" href="#/sort/bubble" aria-label="지금 그려지는 정렬을 시뮬레이터에서 열기"><canvas id="hero-canvas"></canvas><span class="hero-tag"><b id="hero-name"></b><span id="hero-step"></span></span></a>
  <div class="hero-pick" role="group" aria-label="무늬 고르기">${SHOWCASE.map(
    (id) =>
      `<button type="button" data-hero="${id}">${escapeHtml(algorithmById[id].name.split(' · ')[0].replace(' 정렬', ''))}</button>`,
  ).join('')}</div>
  <div class="hero-copy"><h1 tabindex="-1">정렬마다<br />무늬가 다르다</h1>
    <div><p>정렬 알고리즘 ${standard.length}가지의 도감이자 시뮬레이터. 실제로 정렬한 과정을 처음부터 끝까지 한 장에 펼쳤습니다.</p>
    <div class="actions"><a class="button primary" href="#/atlas">도감 펼치기</a><a class="button" href="#/sort/${prefs.algo}">시뮬레이터 열기</a></div></div></div>
</section>

<section class="band lesson" aria-labelledby="lesson-title">
  <div class="lesson-copy"><h2 id="lesson-title">무늬 읽는 법</h2>
    <p>줄 하나가 자리 하나, 색이 그 자리에 놓인 값입니다. 왼쪽이 시작, 오른쪽이 끝입니다. 어느 순간이든 세로로 자르면 그때의 배열이 나옵니다. 손잡이를 끌어 보세요.</p>
    <p class="lesson-op" id="lesson-op"></p></div>
  <div class="lesson-figure"><div id="lesson-timeline"></div><ol id="lesson-array" aria-label="지금 배열"></ol></div>
</section>

<section class="band" aria-labelledby="family-title">
  <h2 id="family-title">닮은 방법은 닮은 무늬를 남긴다</h2>
  <div class="families">${FAMILIES.map((family) => {
    const count = standard.filter((a) => a.category === family.category).length;
    return `<a class="family" href="#/atlas/${family.slug}"><span class="family-weaves">${family.faces
      .map((id) => `<canvas data-weave="${id}" data-pattern="random" aria-hidden="true"></canvas>`)
      .join(
        '',
      )}</span><span class="family-name"><b>${family.name}</b><span>${count}가지</span></span><span class="family-note">${family.note}</span></a>`;
  }).join('')}</div>
</section>

<section class="band" aria-labelledby="situation-title">
  <h2 id="situation-title">내 데이터에는 무엇이 맞을까</h2>
  <div class="situations">${SITUATIONS.map(
    ({ question, pattern, ids }) =>
      `<div class="situation"><h3>${question}</h3><div class="tiles">${ids.map((id) => tile(id, pattern)).join('')}</div></div>`,
  ).join('')}</div>
</section>

<section class="band closing">
  <a class="door" href="#/quiz"><canvas data-weave="cocktail" data-pattern="random" aria-hidden="true"></canvas><b>무늬 맞히기 ${icon('arrow', 20)}</b><span>무늬만 보고 어떤 정렬인지 알아맞혀 보세요.</span></a>
  <a class="door" href="#/atlas/parody"><canvas data-weave="stalin" data-pattern="random" aria-hidden="true"></canvas><b>패러디·실험 ${icon('arrow', 20)}</b><span>말 안 듣는 값을 지워 버리는 스탈린 정렬 등 ${parodies.length}가지.</span></a>
</section>`;

export function mountHome(root) {
  root.innerHTML = markup();
  const sheet = new TileSheet();
  sheet.addAll(root);

  const heroInput = generateData(HERO_LENGTH, 'random', 0.62);
  const canvas = $('#hero-canvas', root);
  let hero = null;
  const show = (id) => {
    const engine = new SortEngine(id, heroInput);
    const bitmap = weaveBitmap(engine.sample(1600, HERO_LENGTH), prefs.palette);
    hero = { id, bitmap, size: engine.size, startedAt: performance.now(), drawn: -1 };
    $('#hero-link', root).href = `#/sort/${id}`;
    $('#hero-name', root).textContent = algorithmById[id].name;
    for (const pick of $$('[data-hero]', root))
      pick.setAttribute('aria-pressed', String(pick.dataset.hero === id));
  };
  show(SHOWCASE[0]);

  const lesson = new SortEngine('insertion', LESSON);
  lesson.record();
  const list = $('#lesson-array', root);
  list.innerHTML = LESSON.map(() => '<li></li>').join('');
  let touched = false;
  const timeline = new Timeline($('#lesson-timeline', root), {
    onSeek: (step) => {
      touched = true;
      lesson.seek(step);
    },
  });
  timeline.setEngines([lesson]);
  lesson.seek(Math.round(lesson.size * 0.45));
  let shown = -1;
  let ticking = 0;

  return {
    click(event) {
      const pick = event.target.closest('[data-hero]');
      if (pick) show(pick.dataset.hero);
    },
    frame(dt, now) {
      sheet.frame(now);
      const progress = prefersStill() ? 1 : Math.min(1, (now - hero.startedAt) / HERO_MS);
      const key = `${progress}|${canvas.clientWidth}|${canvas.clientHeight}`;
      if (key !== hero.drawn) {
        hero.drawn = key;
        drawWeave(canvas, hero.bitmap, progress);
        $('#hero-step', root).textContent = `${number(progress * hero.size)}단계`;
      }
      if (!prefersStill() && now - hero.startedAt > HERO_MS + HERO_HOLD_MS)
        show(SHOWCASE[(SHOWCASE.indexOf(hero.id) + 1) % SHOWCASE.length]);

      // The lesson plays by itself until someone takes the handle.
      ticking += dt;
      if (!touched && !prefersStill() && ticking > 0.32) {
        ticking = 0;
        if (lesson.completed) lesson.seek(0);
        else lesson.stepForward();
      }
      timeline.draw(lesson.position);
      if (shown !== lesson.position) {
        shown = lesson.position;
        const op = lesson.highlight;
        [...list.children].forEach((item, index) => {
          const value = lesson.values[index];
          item.textContent = value;
          item.style.setProperty('--value', colorForValue(value, 1, 10, prefs.palette));
          item.classList.toggle('active', index === op?.i || index === op?.j);
        });
        $('#lesson-op', root).textContent = `삽입 정렬 ${lesson.position}단계 / ${lesson.size}`;
      }
    },
    redraw() {
      timeline.drawn = '';
      hero.drawn = -1;
    },
    unmount: () => sheet.clear(),
  };
}
