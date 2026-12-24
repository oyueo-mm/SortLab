import { algorithmById } from './algorithms.js';
import { getGuideEntry } from './catalog.js';
import { algorithmDescriptions } from './descriptions.js';
import { escapeHtml, number } from './dom.js';
import { growthInWords } from './facts.js';
import { familyOf, standard } from './families.js';

const NOTICES = [
  ['altersInput', '진짜 정렬 아님. 값을 지우거나 바꾸는 방식'],
  ['mayNotFinish', '끝내 실패할 수도 있음. 정해진 횟수까지만 시도'],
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
    ['보통', algo.avg, growthInWords(algo.avg)],
    ['가장 좋을 때', best, growthInWords(best)],
    ['가장 나쁠 때', worst, growthInWords(worst)],
    ['추가 메모리', algo.space],
    [
      '같은 값의 순서',
      algo.altersInput ? '해당 없음' : algo.stable ? '유지됨 (안정 정렬)' : '보장 안 됨 (비안정)',
    ],
    ['이 시뮬레이터의 한도', limits.join(', ')],
  ].filter(([, value]) => value);
}

/** Lines break between phrases before they break inside one. */
const inPhrases = (text) =>
  text
    .split(/(?<=,) /)
    .map((phrase) => `<span class="phrase">${escapeHtml(phrase)}</span>`)
    .join(' ');

/** What a newcomer needs beside the moving bars: the idea, how it goes, how to read the picture. */
export function guideMarkup(entry) {
  if (!entry) return '';
  const { algo, summary, detail, steps } = entry;
  const family = familyOf(algo);
  const notice = NOTICES.find(([flag]) => algo[flag])?.[1];
  return `<a class="entry-family" href="#/atlas/${family.slug}">${family.name} 계열</a>
    <h2>${inPhrases(summary)}</h2>
    ${steps.length ? `<ol class="steps">${steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol>` : `<p>${escapeHtml(detail)}</p>`}
    ${notice ? `<p class="notice">${notice}</p>` : ''}
    <ul class="legend" id="legend"></ul>`;
}

export function entryMarkup(entry) {
  if (!entry) return '';
  const { algo, detail, steps, strength, weakness, related } = entry;
  const source = algo.fn.toString();
  return `<section class="entry-lead"><div><h2>얼마나 빠를까</h2>
    ${steps.length ? `<p>${escapeHtml(detail)}</p>` : ''}</div>
    <dl class="facts">${facts(entry)
      .map(
        ([label, value, words]) =>
          `<div><dt>${label}</dt><dd>${escapeHtml(value)}${words ? `<small>${words}</small>` : ''}</dd></div>`,
      )
      .join('')}</dl></section>
  <section><h2>배열이 달라지면</h2><p class="section-note">짧을수록 빠름. 누르면 그 배열로 재생</p><div id="entry-patterns" class="pattern-rows"></div></section>
  <section id="entry-growth-section"><h2>배열이 커지면</h2><p class="section-note">방금 이 브라우저에서 무작위 배열로 센 단계 수</p><div id="entry-growth"><p class="waiting">세는 중</p></div></section>
  ${strength ? `<section class="merits"><div><h2>잘하는 것</h2><p>${escapeHtml(strength)}</p></div><div><h2>못하는 것</h2><p>${escapeHtml(weakness)}</p></div></section>` : ''}
  <section><h2>처음부터 끝까지 한 장으로</h2><p class="section-note">왼쪽이 시작, 오른쪽이 끝. 한 줄이 한 자리, 색은 그 자리의 값</p>
    <canvas class="poster" id="poster" role="img" aria-label="${escapeHtml(algo.name)}의 전 과정"></canvas><button type="button" class="button" data-action="save-weave">이미지로 저장</button></section>
  <section><h2>실제로 실행되는 코드</h2><p class="section-note">화면을 움직이는 바로 그 함수. <code>C</code> 비교, <code>S</code>·<code>swap</code> 교환, <code>W</code>·<code>write</code> 쓰기</p>
    <details class="source"><summary>${escapeHtml(algo.fn.name)}() · ${source.split('\n').length}줄</summary><pre tabindex="0"><code>${escapeHtml(source)}</code></pre></details></section>
  ${related.length ? `<section><h2>같은 계열</h2><div class="tiles">${related.map((a) => `<a class="tile" href="#/sort/${a.id}"><canvas data-motion="${a.id}" aria-hidden="true"></canvas><span>${escapeHtml(a.name)}</span></a>`).join('')}</div></section>` : ''}`;
}
