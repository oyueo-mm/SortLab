import { algorithmById } from './algorithms.js';
import { getGuideEntry } from './catalog.js';
import { algorithmDescriptions } from './descriptions.js';
import { escapeHtml, number, sentence } from './dom.js';
import { familyOf, standard } from './families.js';

const NOTICES = [
  ['altersInput', '정렬이 아닙니다. 값을 지우거나 바꿔서 순서를 맞춥니다.'],
  ['mayNotFinish', '끝내 정렬하지 못할 수 있습니다. 정해진 횟수가 지나면 멈춥니다.'],
];

/** Everything the atlas knows about one sort, as facts for the reader. */
export function entryFor(id) {
  const algo = algorithmById[id];
  if (!algo) return null;
  const guide = getGuideEntry(id, algorithmById, algorithmDescriptions, standard);
  const { summary, detail } = algorithmDescriptions[id];
  return { algo, summary, detail, steps: [], related: [], ...guide };
}

function facts({ algo, best, worst }) {
  const limits = [
    algo.maxSize ? `${number(algo.maxSize)}개까지` : '',
    algo.powerOfTwo ? '길이는 2의 거듭제곱' : '',
  ].filter(Boolean);
  return [
    ['평균 시간', algo.avg],
    ['최선 시간', best],
    ['최악 시간', worst],
    ['추가 메모리', algo.space],
    [
      '같은 값의 순서',
      algo.altersInput ? '해당 없음' : algo.stable ? '유지됨 (안정 정렬)' : '보장 안 됨 (비안정)',
    ],
    ['이 시뮬레이터의 한도', limits.join(', ')],
  ].filter(([, value]) => value);
}

export function entryMarkup(entry) {
  if (!entry) return '';
  const { algo, summary, detail, steps, strength, weakness, related } = entry;
  const notice = NOTICES.find(([flag]) => algo[flag])?.[1];
  const source = algo.fn.toString();
  return `<section class="entry-lead"><div>
      <a class="entry-family" href="#/atlas/${familyOf(algo).slug}">${familyOf(algo).name}</a>
      <h2>${escapeHtml(sentence(summary))}</h2><p>${escapeHtml(sentence(detail))}</p>${notice ? `<p class="notice">${notice}</p>` : ''}</div>
    <dl class="facts">${facts(entry)
      .map(([label, value]) => `<div><dt>${label}</dt><dd>${escapeHtml(value)}</dd></div>`)
      .join('')}</dl></section>
  ${steps.length ? `<section><h2>어떻게 움직이나</h2><ol class="steps">${steps.map((step) => `<li>${escapeHtml(sentence(step))}</li>`).join('')}</ol></section>` : ''}
  <section><h2>배열이 달라지면</h2><p class="section-note">가로 길이가 걸린 단계 수입니다. 누르면 위에서 그 배열로 재생합니다.</p><div id="entry-patterns" class="pattern-rows"></div></section>
  <section id="entry-growth-section"><h2>배열이 커지면</h2><p class="section-note">무작위 배열을 지금 이 브라우저에서 정렬해 센 값입니다. 점선과 기울기를 비교해 보세요.</p><div id="entry-growth"><p class="waiting">세는 중</p></div></section>
  ${strength ? `<section class="merits"><div><h2>잘하는 것</h2><p>${escapeHtml(sentence(strength))}</p></div><div><h2>못하는 것</h2><p>${escapeHtml(sentence(weakness))}</p></div></section>` : ''}
  <section><h2>실제로 실행되는 코드</h2><p class="section-note">위 화면을 움직이는 함수 그대로입니다. <code>C</code>는 비교, <code>S</code>·<code>swap</code>은 교환, <code>W</code>·<code>write</code>는 쓰기를 기록합니다.</p>
    <details class="source"><summary>${escapeHtml(algo.fn.name)}() · ${source.split('\n').length}줄</summary><pre tabindex="0"><code>${escapeHtml(source)}</code></pre></details></section>
  ${related.length ? `<section><h2>같은 계열</h2><div class="tiles">${related.map((a) => `<a class="tile" href="#/sort/${a.id}"><canvas data-weave="${a.id}" data-pattern="random" aria-hidden="true"></canvas><span>${escapeHtml(a.name)}</span></a>`).join('')}</div></section>` : ''}`;
}
