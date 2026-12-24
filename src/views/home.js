import { algorithmById } from '../algorithms.js';
import { algorithmDescriptions } from '../descriptions.js';
import { $, $$, escapeHtml, number, prefersStill, sentence } from '../dom.js';
import { SortEngine } from '../engine.js';
import { FAMILIES, parodies, reading, standard } from '../families.js';
import { generateData } from '../data.js';
import { HandSort, announce } from '../hand.js';
import { icon } from '../icons.js';
import { MotionSheet } from '../motion.js';
import { colorForValue } from '../palette.js';
import { prefs } from '../store.js';
import { describeEvent } from '../simulator.js';
import { theme } from '../theme.js';
import { BarView } from '../visual.js';

const PICKS = ['selection', 'bubble', 'insertion', 'merge', 'quickHoare', 'heap'];
const STAGE_LENGTH = 12;
const STAGE_SEED = 0.77;
const STAGE_RATE = 5.5;
const FAST_RATE = 11;
const HOLD_MS = 2600;

const PATH = ['selection', 'bubble', 'insertion', 'merge', 'quickHoare', 'heap'];

const RACERS = ['quickHoare', 'merge', 'heap', 'bubble'];
const RACE_LENGTH = 32;
const RACE_RATE = 75;

const SITUATIONS = [
  {
    question: '거의 정렬되어 있다',
    pattern: 'nearly',
    ids: ['insertion', 'timsort', 'naturalMerge'],
    rival: 'heap',
    why: '이미 놓인 순서를 이용하는 정렬은 할 일이 거의 없습니다.',
  },
  {
    question: '같은 값이 많다',
    pattern: 'duplicates',
    ids: ['counting', 'threeWayQuick', 'merge'],
    rival: 'selection',
    why: '같은 값을 한 묶음으로 다루면 다시 볼 필요가 없습니다.',
  },
  {
    question: '거꾸로 놓여 있다',
    pattern: 'descending',
    ids: ['timsort', 'merge', 'heap'],
    rival: 'bubble',
    why: '팀 정렬은 거꾸로 선 줄을 알아보고 통째로 뒤집습니다.',
  },
  {
    question: '완전히 뒤섞여 있다',
    pattern: 'random',
    ids: ['radixLsd', 'quickHoare', 'merge'],
    rival: 'bubble',
    why: '나누어 풀거나, 아예 비교하지 않으면 단계가 크게 줄어듭니다.',
  },
];
const SITUATION_LENGTH = 100;

const short = (id) => escapeHtml(algorithmById[id].name.split(' · ')[0]);

const markup = () => `
<section class="opening">
  <div class="stage" id="stage">
    <h1 tabindex="-1">뒤죽박죽이 가지런해지는<br />${reading.length}가지 방법</h1>
    <canvas id="stage-canvas" tabindex="0" role="img" aria-label="막대 ${STAGE_LENGTH}개. 끌어서 직접 정렬할 수 있습니다. 키보드로는 화살표로 고르고 스페이스로 들었다 놓습니다."></canvas>
    <p class="sr-only" id="stage-says" role="status"></p>
    <div class="stage-foot"><p class="stage-line" id="stage-line"></p>
      <div class="stage-tools"><button type="button" class="button" id="stage-hand">${icon('hand', 20)}<span>내가 정렬하기</span></button><button type="button" class="tool" id="stage-pause" aria-label="멈추기">${icon('pause', 20)}</button></div></div>
  </div>
  <div class="opening-row"><div class="picks" role="group" aria-label="보여 줄 정렬">${PICKS.map((id) => `<button type="button" class="choice" data-pick="${id}">${short(id).replace(' 정렬', '')}</button>`).join('')}</div>
    <div class="actions"><a class="button primary" id="stage-open" href="#/sort/${prefs.algo}">시뮬레이터에서 보기</a><a class="button" href="#/atlas">도감 펼치기</a></div></div>
</section>

<section class="band" aria-labelledby="path-title">
  <h2 id="path-title">처음이라면 이 순서로</h2>
  <ol class="path">${PATH.map((id) => `<li><a class="step-card" href="#/sort/${id}"><canvas data-motion="${id}" aria-hidden="true"></canvas><b>${short(id)}</b><span>${escapeHtml(sentence(algorithmDescriptions[id].summary))}</span></a></li>`).join('')}</ol>
</section>

<section class="band" aria-labelledby="race-title">
  <h2 id="race-title">똑같이 출발해도 끝은 다르다</h2>
  <div class="derby" id="derby">${RACERS.map((id, index) => `<div class="derby-lane"><p><b>${short(id)}</b><span id="derby-${index}"></span></p><canvas id="derby-canvas-${index}" role="img" aria-label="${short(id)} 과정"></canvas></div>`).join('')}</div>
  <p class="band-link"><a class="button" href="#/compare">직접 겨루게 하기</a></p>
</section>

<section class="band" aria-labelledby="family-title">
  <h2 id="family-title">아홉 가지 발상</h2>
  <div class="families">${FAMILIES.map((family) => `<a class="family" href="#/atlas/${family.slug}"><img data-family="${family.slug}" alt="${family.name} 계열 ${standard.filter((a) => a.category === family.category).length}가지. ${family.note}" width="272" height="236" loading="lazy" /></a>`).join('')}</div>
</section>

<section class="band" aria-labelledby="situation-title">
  <h2 id="situation-title">내 데이터에는 무엇이 맞을까</h2>
  <div class="situation"><div class="situation-tabs" role="group" aria-label="데이터의 상태">${SITUATIONS.map(({ question }, index) => `<button type="button" data-situation="${index}" aria-pressed="${!index}">${question}</button>`).join('')}</div>
    <div class="situation-body" id="situation-body" aria-live="polite"></div></div>
</section>

<section class="band closing">
  <a class="door" href="#/quiz"><canvas data-motion="cocktail" aria-hidden="true"></canvas><b>퀴즈 풀기 ${icon('arrow', 20)}</b><span>움직임만 보고 어떤 정렬인지 맞혀 보세요.</span></a>
  <a class="door" href="#/atlas/parody"><canvas data-motion="stalin" aria-hidden="true"></canvas><b>패러디·실험 ${icon('arrow', 20)}</b><span>말 안 듣는 값을 지워 버리는 스탈린 정렬 등 ${parodies.length}가지.</span></a>
</section>`;

/** A value set as a small tile in its own colour, so words and bars match up. */
const lit = (text, values) => {
  const max = Math.max(...values.map(Math.abs));
  return escapeHtml(text).replace(/\d+(?=[가-힣]*)/, (n) =>
    Number(n) <= max
      ? `<i style="--value:${colorForValue(Number(n), 1, max, prefs.palette)}"></i>${n}`
      : n,
  );
};

export function mountHome(root) {
  root.innerHTML = markup();
  const sheet = new MotionSheet();
  sheet.addAll(root);

  // The stage: a sort that plays by itself until someone picks up a bar.
  const canvas = $('#stage-canvas', root);
  const line = $('#stage-line', root);
  const view = new BarView(canvas, { palette: prefs.palette });
  const input = generateData(STAGE_LENGTH, 'random', STAGE_SEED);
  let engine;
  let picked;
  let pending = 0;
  let paused = prefersStill();
  let said = '';
  const say = (html) => {
    if (html !== said) line.innerHTML = said = html;
  };
  const showPaused = () => {
    const button = $('#stage-pause', root);
    button.innerHTML = icon(paused ? 'play' : 'pause', 20);
    button.setAttribute('aria-label', paused ? '재생' : '멈추기');
  };
  const show = (id) => {
    hand.stop();
    picked = id;
    engine = new SortEngine(id, input);
    engine.record();
    if (prefersStill()) engine.seek(engine.size * 0.5);
    pending = -5;
    $('#stage', root).classList.remove('by-hand');
    $('#stage-hand span', root).textContent = '내가 정렬하기';
    $('#stage-open', root).href = `#/sort/${id}`;
    for (const pick of $$('[data-pick]', root))
      pick.setAttribute('aria-pressed', String(pick.dataset.pick === id));
    showPaused();
  };
  const hand = new HandSort(view, {
    onGrab: () => {
      if (engine.completed || engine.position)
        view.send(view.cast.settle(input), performance.now(), prefersStill() ? 0 : 300);
      $('#stage', root).classList.add('by-hand');
      $('#stage-hand span', root).textContent = '다시 섞기';
      for (const pick of $$('[data-pick]', root)) pick.setAttribute('aria-pressed', 'false');
      say('막대를 끌어 낮은 것부터 놓아 보세요.');
    },
    onMove: (moves) => say(`${moves}번 옮겼습니다.`),
    onDone: (moves, best) => {
      const rival = new SortEngine('bubble', input);
      rival.record();
      let swaps = 0;
      for (let at = 0; at < rival.size; at++) swaps += rival.eventAt(at).t === 's';
      const praise =
        moves <= best
          ? `<b>${moves}번 만에 끝!</b> 이보다 적게 옮길 수는 없습니다.`
          : `<b>${moves}번 만에 끝!</b> 가장 적게는 ${best}번이면 됩니다.`;
      say(`${praise} 버블 정렬은 ${number(swaps)}번 자리를 바꿉니다.`);
      announce(root, line.textContent);
    },
  });
  show(PICKS[0]);

  // The race: four sorts, one array, one clock.
  const race = RACERS.map((id, index) => ({
    id,
    view: new BarView($(`#derby-canvas-${index}`, root), { compact: true, palette: prefs.palette }),
    label: $(`#derby-${index}`, root),
  }));
  const raceInput = generateData(RACE_LENGTH, 'random', 0.41);
  let raceStep = 0;
  let raceEnd = 0;
  let raceVisible = false;
  const startRace = () => {
    for (const lane of race) {
      lane.engine = new SortEngine(lane.id, raceInput);
      lane.engine.record();
      lane.label.textContent = '';
    }
    raceEnd = Math.max(...race.map((lane) => lane.engine.size));
    raceStep = prefersStill() ? raceEnd : -RACE_RATE * 0.9;
  };
  startRace();
  const places = race.map((lane) => lane.engine.size).sort((a, b) => a - b);
  const raceWatcher = new IntersectionObserver(([entry]) => (raceVisible = entry.isIntersecting));
  raceWatcher.observe($('#derby', root));

  const showSituation = (index) => {
    const { pattern, ids, rival, why } = SITUATIONS[index];
    for (const tab of $$('[data-situation]', root))
      tab.setAttribute('aria-pressed', String(tab.dataset.situation === String(index)));
    const data = generateData(SITUATION_LENGTH, pattern, 0.41);
    const runs = [...ids, rival].map((id) => {
      const run = new SortEngine(id, data);
      run.record();
      return { id, steps: run.size };
    });
    const most = Math.max(...runs.map((run) => run.steps));
    const max = Math.max(...data);
    const bars = Array.from({ length: 50 }, (_, i) => data[i * 2])
      .map(
        (v, i) =>
          `<rect x="${i * 6}" y="${100 - (v / max) * 96}" width="5" height="${(v / max) * 96}" rx="1.5" fill="${colorForValue(v, 1, max, prefs.palette)}"/>`,
      )
      .join('');
    $('#situation-body', root).innerHTML =
      `<div class="situation-data"><svg viewBox="0 0 300 100" role="img" aria-label="${SITUATIONS[index].question}">${bars}</svg><p>${why}</p></div>
      <ul>${runs
        .sort((a, b) => a.steps - b.steps)
        .map(
          ({ id, steps }) =>
            `<li><a href="#/sort/${id}/${pattern}"><b>${short(id)}</b><span class="meter"><span style="width:${Math.max(1, (steps / most) * 100)}%"></span></span><span>${number(steps)}단계</span></a></li>`,
        )
        .join('')}</ul>`;
  };
  showSituation(0);

  const dressFamilies = () => {
    for (const image of $$('[data-family]', root))
      image.src = `./docs/readme/family-${image.dataset.family}-${theme.dark ? 'dark' : 'light'}.svg`;
  };
  dressFamilies();

  return {
    click(event) {
      const pick = event.target.closest('[data-pick]');
      const situation = event.target.closest('[data-situation]');
      if (pick) {
        paused = false;
        show(pick.dataset.pick);
      } else if (situation) showSituation(Number(situation.dataset.situation));
      else if (event.target.closest('#stage-pause')) {
        paused = !paused;
        if (!paused && prefersStill()) engine.seek(0);
        showPaused();
      } else if (event.target.closest('#stage-hand')) {
        if (hand.active) {
          hand.stop();
          view.send(view.cast.settle(input), performance.now(), prefersStill() ? 0 : 500);
        }
        hand.start();
        canvas.focus({ preventScroll: true });
      }
    },
    key(event) {
      if (event.target !== canvas) return false;
      const used = hand.key(event);
      if (used && hand.active && !hand.finishedAt) announce(root, hand.describe());
      return used;
    },
    frame(dt, now) {
      sheet.frame(dt, now);
      view.headroom = canvas.clientHeight * (canvas.clientWidth < 620 ? 0.08 : 0.02) + 22;
      if (hand.active) {
        view.resize();
        hand.paint(now);
      } else {
        const rate = engine.size > 80 ? FAST_RATE : STAGE_RATE;
        if (!paused && !engine.completed) {
          pending += dt * rate;
          if (pending >= 1) {
            engine.stepForward();
            pending -= 1;
          }
        }
        // stepForward reports the end only when asked once more.
        if (!engine.completed && engine.position === engine.size) engine.seek(engine.size);
        view.draw(engine.values, {
          highlight: engine.highlight,
          completed: engine.completed,
          finishedAt: engine.finishedAt,
          now,
          engine,
          rate: 5,
          marks: false,
        });
        const { algorithm } = engine;
        const text = engine.completed
          ? `${engine.size}단계 만에 끝났습니다`
          : describeEvent(engine.highlight, algorithm, engine.values) ||
            '같은 막대 열두 개로 시작합니다';
        say(`<b>${short(picked)}</b> ${lit(text, input)}`);
        if (engine.completed && !paused && !prefersStill() && now - engine.finishedAt > HOLD_MS)
          show(PICKS[(PICKS.indexOf(picked) + 1) % PICKS.length]);
      }
      if (!raceVisible) return;
      if (raceStep < raceEnd + RACE_RATE * 3.2) raceStep += dt * RACE_RATE;
      else if (!prefersStill()) startRace();
      race.forEach((lane) => {
        const goal = Math.max(0, Math.min(lane.engine.size, Math.floor(raceStep)));
        if (goal > lane.engine.position) {
          lane.engine.run(goal - lane.engine.position, 3);
          if (lane.engine.position === lane.engine.size && !lane.engine.completed)
            lane.engine.seek(lane.engine.size);
        }
        const done = lane.engine.completed;
        const text = done
          ? `${number(lane.engine.size)}단계 · ${places.indexOf(lane.engine.size) + 1}등`
          : number(lane.engine.position);
        if (lane.label.textContent !== text) lane.label.textContent = text;
        lane.view.draw(lane.engine.values, {
          highlight: lane.engine.highlight,
          completed: done,
          finishedAt: lane.engine.finishedAt,
          now,
          engine: lane.engine,
          rate: RACE_RATE,
        });
      });
    },
    redraw: dressFamilies,
    unmount() {
      sheet.clear();
      raceWatcher.disconnect();
    },
  };
}
