import { algorithmById } from '../algorithms.js';
import { generateData, patterns } from '../data.js';
import { $, $$, escapeHtml, number, toast } from '../dom.js';
import { SortEngine } from '../engine.js';
import { entryFor, entryMarkup } from '../entry-ui.js';
import { reading } from '../families.js';
import { growthMarkup, measureGrowth } from '../growth.js';
import { icon } from '../icons.js';
import { libraryInputSize } from '../library.js';
import { parseCustomArray } from '../settings-ui.js';
import { Simulator, describeEvent, readsKeys, toolsMarkup, transportMarkup } from '../simulator.js';
import { prefs, save } from '../store.js';
import { TileSheet } from '../tiles.js';
import { theme } from '../theme.js';
import { weaveBitmap } from '../weave.js';

const COMPARISON_SIZE = 64;

export function mountSort(root, [id, argument], { openSearch }) {
  const algorithm = algorithmById[id];
  prefs.algo = id;
  let custom = null;
  if (patterns.some((p) => p.id === argument)) prefs.pattern = argument;
  else if (argument) {
    const parsed = parseCustomArray(argument.replace(/-/g, ','));
    if (parsed.values) custom = parsed.values;
  }
  save();

  const at = reading.findIndex((a) => a.id === id);
  const neighbour = (offset, label) => {
    const other = reading[at + offset];
    return other
      ? `<a class="neighbour" href="#/sort/${other.id}"><span>${label}</span><b>${escapeHtml(other.name)}</b></a>`
      : '<span></span>';
  };
  root.innerHTML = `<div class="sim" id="sim">
    <header class="sim-head"><button type="button" class="sim-title" id="change-sort" aria-label="다른 정렬 고르기, 지금은 ${escapeHtml(algorithm.name)}"><h1 tabindex="-1">${escapeHtml(algorithm.name)}</h1>${icon('chevron', 22)}</button>
      <span class="sim-en" lang="en">${escapeHtml(algorithm.en)}</span>
      <div class="tools"><button type="button" class="tool" data-action="save-weave" aria-label="무늬를 이미지로 저장" title="무늬를 이미지로 저장">${icon('download', 20)}</button>${toolsMarkup()}<button type="button" class="tool" data-action="fullscreen" aria-label="전체 화면" title="전체 화면">${icon('expand', 20)}</button></div></header>
    <div class="sim-stage"><canvas id="main-canvas" role="img" aria-label="${escapeHtml(algorithm.name)} 과정"></canvas>
      <p class="narration" id="narration"></p><p class="tally" id="tally"></p><div class="readout" id="readout" hidden></div>
      <div class="result" id="result" hidden></div></div>
    <div class="sim-controls"><div class="timeline-host"></div>${transportMarkup()}</div>
    <aside class="settings-host" aria-label="설정" hidden></aside></div>
  <article class="entry">${entryMarkup(entryFor(id))}<nav class="neighbours" aria-label="앞뒤 정렬">${neighbour(-1, '이전')}${neighbour(1, '다음')}</nav></article>`;
  if (!document.fullscreenEnabled) $('[data-action="fullscreen"]', root).remove();

  const canvas = $('#main-canvas', root);
  const narration = $('#narration', root);
  const tally = $('#tally', root);
  const result = $('#result', root);
  const readout = $('#readout', root);

  const syncAddress = () => {
    const tail = simulator.custom ? `/${simulator.custom.join('-')}` : '';
    history.replaceState(null, '', `#/sort/${id}${tail}`);
  };
  const simulator = new Simulator($('#sim', root), {
    ids: [id],
    canvases: [canvas],
    custom,
    onInput: () => syncAddress(),
    onFrame: ({ player }) => {
      const [engine] = player.engines;
      // Words are only readable when the steps are slow enough to follow.
      const readable = !player.playing || prefs.speed < 45;
      const line = readable ? describeEvent(engine.highlight, algorithm) : '';
      if (narration.textContent !== line) narration.textContent = line;
      const counts = `${readsKeys(algorithm) ? '읽기·비교' : '비교'} ${number(engine.comparisons)}  교환 ${number(engine.swaps)}  쓰기 ${number(engine.writes)}`;
      if (tally.textContent !== counts) tally.textContent = counts;
      if (result.hidden === engine.completed) {
        result.hidden = !engine.completed;
        if (engine.completed) result.innerHTML = resultMarkup(engine);
      }
    },
    onLoad: ({ limited, input }) => {
      if (!limited) return;
      toast(
        algorithm.powerOfTwo && !algorithm.maxSize
          ? `이 정렬은 길이가 2의 거듭제곱이어야 해서 ${number(input.length)}개로 맞췄습니다.`
          : `이 정렬에 맞춰 배열을 ${number(input.length)}개로 줄였습니다.`,
      );
    },
  });
  simulator.settingsOpen = prefs.settingsOpen && matchMedia('(min-width: 1101px)').matches;
  simulator.renderSettings();

  function resultMarkup(engine) {
    const verdict = engine.failed
      ? '정렬하지 못했습니다'
      : algorithm.altersInput
        ? '순서는 맞지만 원래 값이 아닙니다'
        : '정렬 끝';
    const rivals = ['quickHoare', 'merge', 'insertion', 'heap', 'bubble'].filter((x) => x !== id);
    const compare =
      algorithm.category === '패러디'
        ? ''
        : `<a class="button primary" href="#/compare/${[id, ...rivals].slice(0, 4).join(',')}">다른 정렬과 겨루기</a>`;
    return `<b>${verdict}</b><span>${number(engine.size)}단계</span>${compare}`;
  }

  const onHover = (event) => {
    const [view] = simulator.views;
    const [engine] = simulator.player.engines;
    const index = view.nearestIndex(event.clientX, event.clientY);
    view.hover = index;
    readout.hidden = !(index >= 0 && index < engine.values.length);
    if (readout.hidden) return;
    readout.textContent = simulator.showsPicture
      ? `${number(index + 1)}번째 자리, 원래 ${number(engine.values[index])}번째 조각`
      : `${number(index + 1)}번째 자리의 값 ${number(engine.values[index])}`;
    const box = canvas.getBoundingClientRect();
    const x = Math.max(80, Math.min(box.width - 80, event.clientX - box.left));
    readout.style.transform = `translate(${x}px, ${Math.max(44, event.clientY - box.top)}px) translate(-50%, -140%)`;
  };
  canvas.addEventListener('pointermove', onHover);
  canvas.addEventListener('pointerleave', () => {
    simulator.views[0].hover = -1;
    readout.hidden = true;
  });

  const sheet = new TileSheet();
  sheet.addAll(root);
  const drawPatterns = () => {
    const size = Math.min(
      COMPARISON_SIZE,
      algorithm.maxSize || Infinity,
      libraryInputSize(algorithm) < 16 ? libraryInputSize(algorithm) : Infinity,
    );
    const runs = patterns.map((pattern) => {
      const engine = new SortEngine(id, generateData(size, pattern.id, 0.41));
      return {
        ...pattern,
        bitmap: weaveBitmap(engine.sample(900), prefs.palette),
        steps: engine.size,
      };
    });
    const most = Math.max(...runs.map((run) => run.steps), 1);
    const host = $('#entry-patterns', root);
    host.innerHTML = runs
      .map(
        (run) =>
          `<button type="button" class="pattern-row" data-run="${run.id}"><span>${run.name}</span><span class="pattern-track"><span class="pattern-weave" style="width:${Math.max(0.4, (run.steps / most) * 100)}%"></span></span><span>${number(run.steps)}</span></button>`,
      )
      .join('');
    $$('.pattern-weave', host).forEach((slot, index) => slot.append(runs[index].bitmap));
  };
  drawPatterns();

  const counter = measureGrowth(algorithm);
  const points = [];
  let counting = true;
  const countSome = () => {
    const deadline = performance.now() + 5;
    while (performance.now() < deadline) {
      const { value, done } = counter.next();
      if (value) points.push(value);
      if (!done) continue;
      counting = false;
      if (points.length < 3) $('#entry-growth-section', root).remove();
      else $('#entry-growth', root).innerHTML = growthMarkup(points, escapeHtml(algorithm.name));
      return;
    }
  };

  function saveWeave() {
    const [engine] = simulator.player.engines;
    if (!engine.sealed) return toast('과정을 다 기록한 뒤에 저장할 수 있습니다.');
    const poster = document.createElement('canvas');
    poster.width = 2400;
    poster.height = 1600;
    const context = poster.getContext('2d');
    context.fillStyle = theme.paper;
    context.fillRect(0, 0, 2400, 1600);
    context.imageSmoothingEnabled = false;
    context.drawImage(weaveBitmap(engine.sample(2400, 400), prefs.palette), 0, 0, 2400, 1360);
    context.fillStyle = theme.ink;
    context.font = '800 84px "Pretendard Variable", sans-serif';
    context.fillText(algorithm.name, 80, 1510);
    context.fillStyle = theme.mute;
    context.font = '500 36px "Pretendard Variable", sans-serif';
    context.textAlign = 'right';
    context.fillText(
      `값 ${number(engine.initial.length)}개, ${number(engine.size)}단계 · SortLab`,
      2320,
      1506,
    );
    poster.toBlob((blob) => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `sortlab-${id}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    });
  }

  return {
    click(event) {
      if (event.target.closest('#change-sort')) return openSearch();
      const run = event.target.closest('[data-run]');
      if (run) {
        simulator.handle('pattern', run.dataset.run);
        simulator.player.playing = true;
        scrollTo({ top: 0, behavior: 'smooth' });
        syncAddress();
        return;
      }
      const control = event.target.closest('[data-action]');
      if (!control) return;
      const { action, value } = control.dataset;
      if (action === 'save-weave') saveWeave();
      else if (action === 'fullscreen') {
        if (document.fullscreenElement) document.exitFullscreen();
        else $('#sim', root).requestFullscreen();
      } else if (
        simulator.handle(action, value) &&
        ['pattern', 'shuffle', 'count-preset'].includes(action)
      )
        syncAddress();
    },
    key: (event) => simulator.key(event),
    frame(dt, now) {
      simulator.frame(dt, now);
      sheet.frame(now);
      if (counting && !simulator.player.playing && simulator.player.recorded) countSome();
    },
    redraw: () => simulator.restyle(),
    pause: () => (simulator.player.playing = false),
    unmount() {
      simulator.destroy();
      sheet.clear();
    },
  };
}
