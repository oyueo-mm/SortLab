import { algorithmById } from '../algorithms.js';
import { $, $$, escapeHtml, number, toast } from '../dom.js';
import { icon } from '../icons.js';
import { Simulator, toolsMarkup, transportMarkup } from '../simulator.js';
import { prefs, save, validCompareIds } from '../store.js';

const MATCHES = [
  ['기본기', ['bubble', 'selection', 'insertion', 'shell']],
  ['빠른 정렬끼리', ['quickHoare', 'merge', 'heap', 'timsort']],
  ['퀵의 갈래', ['quickLomuto', 'quickHoare', 'threeWayQuick', 'dualPivotQuick']],
  ['표준 라이브러리', ['timsort', 'introsort', 'pdqSort', 'powerSort']],
  ['비교하지 않는 정렬', ['counting', 'radixLsd', 'radixMsd', 'bucket']],
];

export function mountCompare(root, [list], { openSearch }) {
  const ids = validCompareIds(list?.split(',')) || prefs.compareIds;
  prefs.compareIds = [...ids];
  save();
  root.innerHTML = `<div class="sim versus" id="sim"><header class="sim-head"><h1 tabindex="-1">겨루기</h1>
    <label class="field match"><span>대진</span><select id="match"><option value="">직접 고름</option>${MATCHES.map(
      ([name, set]) =>
        `<option value="${set.join(',')}" ${set.join() === ids.join() ? 'selected' : ''}>${name}</option>`,
    ).join('')}</select></label><div class="tools">${toolsMarkup()}</div></header>
    <div class="lanes">${ids
      .map(
        (id, index) =>
          `<section class="lane" aria-label="${escapeHtml(algorithmById[id].name)}"><header><button type="button" class="lane-name" data-lane="${index}" aria-label="${escapeHtml(algorithmById[id].name)} 바꾸기">${escapeHtml(algorithmById[id].name)}${icon('chevron', 16)}</button><button type="button" class="tool" data-listen="${index}" aria-pressed="${index === 0}" aria-label="${escapeHtml(algorithmById[id].name)} 소리 듣기" title="이 정렬의 소리 듣기">${icon('headphones', 18)}</button></header><div class="lane-stage"><canvas id="compare-${index}" role="img" aria-label="${escapeHtml(algorithmById[id].name)} 과정"></canvas><p class="lane-count" id="count-${index}"></p><p class="lane-place" id="place-${index}"></p></div></section>`,
      )
      .join('')}</div>
    <div class="sim-controls"><div class="race"><ol class="race-names" aria-hidden="true">${ids.map((id) => `<li>${escapeHtml(algorithmById[id].name)}</li>`).join('')}</ol><div class="timeline-host"></div></div>${transportMarkup()}</div>
    <aside class="settings-host" aria-label="설정" hidden></aside></div>`;

  const simulator = new Simulator($('#sim', root), {
    ids,
    canvases: ids.map((_, index) => $(`#compare-${index}`, root)),
    compact: true,
    onLoad: ({ limited, input }) => {
      if (limited)
        toast(`네 정렬이 모두 할 수 있는 크기인 ${number(input.length)}개로 맞췄습니다.`);
    },
    onFrame: ({ player }) => {
      const order = player.engines.map((engine) => engine.size).sort((a, b) => a - b);
      player.engines.forEach((engine, index) => {
        const place =
          engine.completed && player.recorded ? `${order.indexOf(engine.size) + 1}등` : '';
        const badge = $(`#place-${index}`, root);
        if (badge.textContent !== place) badge.textContent = place;
        if (badge.dataset.place !== place.slice(0, 1)) badge.dataset.place = place.slice(0, 1);
        const text = `${number(engine.position)}단계`;
        const count = $(`#count-${index}`, root);
        if (count.textContent !== text) count.textContent = text;
      });
    },
  });
  simulator.renderSettings();

  const go = (next) => (location.hash = `#/compare/${next.join(',')}`);
  const onChange = ({ target }) => {
    if (target.id === 'match' && target.value) go(target.value.split(','));
  };
  root.addEventListener('change', onChange);

  return {
    click(event) {
      const lane = event.target.closest('[data-lane]');
      const listen = event.target.closest('[data-listen]');
      const control = event.target.closest('[data-action]');
      if (lane)
        openSearch({
          title: '비교할 정렬 고르기',
          parody: false,
          onPick: (id) =>
            go(ids.map((old, index) => (index === Number(lane.dataset.lane) ? id : old))),
        });
      if (listen) {
        simulator.soundIndex = Number(listen.dataset.listen);
        for (const other of $$('[data-listen]', root))
          other.setAttribute('aria-pressed', String(other === listen));
      }
      if (control) simulator.handle(control.dataset.action, control.dataset.value);
    },
    key: (event) => simulator.key(event),
    frame: (dt, now) => simulator.frame(dt, now),
    redraw: () => simulator.restyle(),
    pause: () => (simulator.player.playing = false),
    unmount() {
      simulator.destroy();
      root.removeEventListener('change', onChange);
    },
  };
}
