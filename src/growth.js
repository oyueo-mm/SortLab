import { createSort } from './algorithms.js';
import { generateData } from './data.js';
import { number } from './dom.js';

const SIZES = [16, 32, 64, 128, 256, 512, 1024];
const STEP_BUDGET = 1_500_000;

/** Counts real steps for growing arrays, a slice at a time. Yields null until a size is done. */
export function* measureGrowth(algorithm) {
  let spent = 0;
  for (const n of SIZES) {
    if (n > (algorithm.maxSize || Infinity)) return;
    const { iterator } = createSort(algorithm.id, generateData(n, 'random', 0.37));
    let steps = 0;
    while (!iterator.next().done) {
      if (++spent > STEP_BUDGET) return;
      if ((++steps & 4095) === 0) yield null;
    }
    yield { n, steps };
  }
}

const W = 640;
const H = 320;
const BOX = { left: 80, right: 96, top: 20, bottom: 40 };

/** Log-log chart: a straight line's slope is the exponent, so the shape names the complexity. */
export function growthMarkup(points, name) {
  const first = points[0].n;
  const last = points.at(-1).n;
  const guides = [
    ['n²', (n) => n * n],
    ['n log n', (n) => n * Math.log2(n)],
    ['n', (n) => n],
  ];
  const low = Math.floor(Math.log10(Math.min(first, points[0].steps)));
  const high = Math.ceil(Math.log10(Math.max(last * last, points.at(-1).steps)));
  const x = (n) =>
    BOX.left + (Math.log2(n / first) / Math.log2(last / first)) * (W - BOX.left - BOX.right);
  const y = (steps) =>
    H - BOX.bottom - ((Math.log10(steps) - low) / (high - low)) * (H - BOX.top - BOX.bottom);
  const path = (pairs) =>
    pairs.map(([a, b], i) => `${i ? 'L' : 'M'}${x(a).toFixed(1)} ${y(b).toFixed(1)}`).join('');
  const ns = points.map((point) => point.n);
  const powers = Array.from({ length: high - low + 1 }, (_, i) => 10 ** (low + i));
  const compact = (value) => (value >= 10000 ? `${number(value / 10000)}만` : number(value));
  return `<svg class="growth" viewBox="0 0 ${W} ${H}" role="img" aria-label="${name}의 배열 크기별 연산 수. 아래 표에 같은 값이 있습니다.">
    ${powers.map((p) => `<line class="grid" x1="${BOX.left}" x2="${W - BOX.right}" y1="${y(p)}" y2="${y(p)}" /><text class="tick" x="${BOX.left - 10}" y="${y(p) + 4}" text-anchor="end">${compact(p)}</text>`).join('')}
    ${ns.map((n) => `<text class="tick" x="${x(n)}" y="${H - 14}" text-anchor="middle">${n}</text>`).join('')}
    ${guides.map(([label, f]) => `<path class="guide" d="${path(ns.map((n) => [n, f(n)]))}" /><text class="guide-label" x="${x(last) + 12}" y="${y(f(last)) + 4}">${label}</text>`).join('')}
    <path class="measured" d="${path(points.map((p) => [p.n, p.steps]))}" />
    ${points.map((p) => `<g class="point"><circle class="dot" cx="${x(p.n)}" cy="${y(p.steps)}" r="5" /><circle class="hit" cx="${x(p.n)}" cy="${y(p.steps)}" r="22"><title>${p.n}개: ${number(p.steps)}단계</title></circle></g>`).join('')}
  </svg>
  <div class="table-scroll"><table><tr><th scope="row">배열 크기</th>${points.map((p) => `<td>${number(p.n)}</td>`).join('')}</tr><tr><th scope="row">걸린 단계</th>${points.map((p) => `<td>${number(p.steps)}</td>`).join('')}</tr></table></div>`;
}
