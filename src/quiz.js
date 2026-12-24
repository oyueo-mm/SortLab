import { generateData } from './data.js';
import { SortEngine } from './engine.js';

/** Sorts that can be told apart by watching, easiest first, with what gives each away. */
export const TELLS = {
  bubble: '큰 값부터 오른쪽 끝에 차곡차곡',
  selection: '작은 값부터 왼쪽 끝에 하나씩',
  insertion: '왼쪽만 정렬되고 오른쪽은 처음 그대로',
  pancake: '앞부분이 통째로 뒤집힘',
  merge: '정렬된 조각 둘이 하나로',
  quickHoare: '기준 하나를 두고 양쪽에서 맞교환',
  heap: '큰 값이 맨 앞에 왔다가 맨 뒤로',
  cocktail: '오른쪽 끝과 왼쪽 끝이 번갈아 정리',
  stooge: '같은 구간을 하고 또 하고',
  stalin: '줄 안 맞는 막대가 사라짐',
  radixLsd: '비교 없이 여러 번 전체를 다시 배치',
  counting: '비교 없이 한 번에 처음부터 끝까지',
  shell: '멀리 떨어진 막대끼리 먼저',
  comb: '넓은 간격으로 훑다가 점점 좁게',
  oddEven: '이웃한 쌍이 한 칸씩 어긋나며 교환',
  doubleSelection: '양 끝이 동시에 채워짐',
  quickLomuto: '맨 끝이 기준, 작은 값이 앞으로 모임',
  radixMsd: '큰 덩어리로 갈리고 그 안에서 또 갈림',
  bottomUpMerge: '둘, 넷, 여덟 개씩 커지는 조각',
  cycle: '한 번 옮긴 막대는 다시 안 움직임',
  timsort: '짧은 배열에서는 삽입 정렬 그대로',
  strand: '오르막 한 줄씩 골라 앞쪽에 합침',
  bitonic: '산 모양을 만들었다가 정해진 거리로 비교',
  shearSort: '격자의 가로줄과 세로줄을 번갈아',
};
export const QUIZ_POOL = Object.keys(TELLS);

/** Pairs that differ in code but hardly in the picture. Never offered in one question. */
const LOOKALIKES = [
  ['merge', 'bottomUpMerge'],
  ['quickLomuto', 'quickHoare'],
  ['selection', 'doubleSelection'],
  ['bubble', 'cocktail', 'oddEven'],
  ['counting', 'radixLsd', 'radixMsd'],
  ['insertion', 'timsort'],
];
const clash = (a, b) => LOOKALIKES.some((group) => group.includes(a) && group.includes(b));

/** The same text always gives the same numbers, so everyone gets the same daily questions. */
export function seeded(text) {
  let state = 2166136261;
  for (const letter of text) state = Math.imul(state ^ letter.codePointAt(0), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(items, random) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
const oneOf = (items, random) => items[Math.floor(random() * items.length)];

function optionsFor(answer, pool, size, random) {
  const options = [answer];
  for (const id of shuffled(pool, random)) {
    if (options.length === size) break;
    if (!options.includes(id) && options.every((other) => !clash(other, id))) options.push(id);
  }
  return shuffled(options, random);
}

/* Which sort is this? ------------------------------------------------------ */

function watchQuestion(random, { level = 1, avoid = [] } = {}) {
  const pool = QUIZ_POOL.slice(0, [10, 16, QUIZ_POOL.length][level]);
  const fresh = pool.filter((id) => !avoid.includes(id));
  const answer = oneOf(fresh.length ? fresh : pool, random);
  return { answer, options: optionsFor(answer, pool, 4, random), seed: random() };
}

/* Which sort got from here to there? --------------------------------------- */

const FROZEN = ['bubble', 'selection', 'insertion', 'cocktail', 'quickHoare', 'heap', 'merge'];
const FROZEN_LENGTH = 10;

function frozenQuestion(random, { avoid = [] } = {}) {
  for (;;) {
    const fresh = FROZEN.filter((id) => !avoid.includes(id));
    const answer = oneOf(fresh.length ? fresh : FROZEN, random);
    const input = generateData(FROZEN_LENGTH, 'random', random());
    const engine = new SortEngine(answer, input);
    engine.record();
    const at = Math.floor(engine.size * (0.35 + random() * 0.35));
    engine.seek(at);
    const now = [...engine.values];
    // Mid-write the array holds a value twice, which no one could read.
    if (new Set(now).size !== now.length) continue;
    if (now.filter((value, i) => value !== input[i]).length < 5) continue;
    if (now.every((value, i) => !i || now[i - 1] <= value)) continue;
    const options = optionsFor(answer, FROZEN, 3, random);
    if (options.some((id) => id !== answer && passes(id, input, now))) continue;
    return { answer, options, input, at, now };
  }
}

/** Whether a sort ever leaves the array looking like `picture`. */
export function passes(id, input, picture) {
  const engine = new SortEngine(id, input);
  engine.record();
  engine.seek(0);
  for (let step = 0; step < engine.size; step++) {
    engine.stepForward();
    if (picture.every((value, i) => engine.values[i] === value)) return true;
  }
  return false;
}

/* Which one finishes first? ------------------------------------------------- */

const RACERS = [
  'bubble',
  'selection',
  'insertion',
  'merge',
  'quickHoare',
  'heap',
  'timsort',
  'shell',
  'quickLomuto',
];
const RACE_PATTERNS = {
  random: '완전히 뒤섞인 배열',
  nearly: '몇 개만 어긋난 배열',
  descending: '거꾸로 놓인 배열',
  duplicates: '같은 값이 많은 배열',
};
const RACE_LENGTH = 32;
/** The winner has to win clearly, or the question is a coin toss. */
export const RACE_MARGIN = 0.75;

function raceQuestion(random) {
  for (;;) {
    const pattern = oneOf(Object.keys(RACE_PATTERNS), random);
    const input = generateData(RACE_LENGTH, pattern, random());
    const field = shuffled(RACERS, random).slice(0, 3);
    if (field.some((id, i) => field.some((other, j) => j > i && clash(id, other)))) continue;
    const sizes = field.map((id) => {
      const engine = new SortEngine(id, input);
      engine.record();
      return engine.size;
    });
    const [first, second] = [...sizes].sort((a, b) => a - b);
    if (first > second * RACE_MARGIN) continue;
    const answer = field[sizes.indexOf(first)];
    return { answer, options: field, input, sizes, note: RACE_PATTERNS[pattern] };
  }
}

/* What moves next? ---------------------------------------------------------- */

/** Sorts whose next exchange can be worked out by looking, with the rule to do it by. */
export const NEXT_RULES = {
  bubble: '왼쪽부터 이웃끼리 비교, 앞이 더 크면 교환',
  selection: '남은 것 중 가장 작은 막대를 맨 앞과 교환',
  cocktail: '왼쪽부터 이웃끼리 비교, 앞이 더 크면 교환',
};

/**
 * Questions about the next move: the engine stands where a scan begins (`at`), and the
 * answer is the `pair` of positions its recording exchanges next, done at step `to`.
 */
export function makeNextQuestion(id, input) {
  const engine = new SortEngine(id, input);
  engine.record();
  const starts = [];
  for (let at = 0; at < engine.size; at++) {
    const op = engine.eventAt(at);
    const before = at ? engine.eventAt(at - 1) : null;
    const scanBegins =
      id === 'selection'
        ? op.t === 'c' && (!before || before.t === 's')
        : op.t === 'c' && op.i === 0 && op.j === 1;
    if (!scanBegins) continue;
    let next = at;
    while (next < engine.size && engine.eventAt(next).t !== 's') next++;
    if (next === engine.size) continue;
    const { i, j } = engine.eventAt(next);
    // On its way back a cocktail sort compares from the right, which the rule does not cover.
    const rising = id === 'selection' || engine.eventAt(next - 1).i < engine.eventAt(next - 1).j;
    if (rising) starts.push({ at, to: next + 1, pair: [Math.min(i, j), Math.max(i, j)] });
  }
  return { engine, starts };
}

function nextQuestion(random, { avoid = [] } = {}) {
  const rules = Object.keys(NEXT_RULES);
  const fresh = rules.filter((id) => !avoid.includes(id));
  for (;;) {
    const answer = oneOf(fresh.length ? fresh : rules, random);
    const input = generateData(8, 'random', random());
    const early = makeNextQuestion(answer, input).starts.slice(0, 4);
    if (early.length)
      return { answer, input, rule: NEXT_RULES[answer], moves: [oneOf(early, random)] };
  }
}

/* Be the algorithm ---------------------------------------------------------- */

export const FOLLOW_RULES = {
  bubble: '왼쪽부터 이웃끼리 비교, 앞이 더 크면 교환. 끝까지 가면 다시 처음부터',
  selection: '남은 것 중 가장 작은 막대를 맨 앞과 교환',
};

/** Every exchange of the whole sort, in order. */
export function movesOf(id, input) {
  const engine = new SortEngine(id, input);
  engine.record();
  const moves = [];
  let at = 0;
  for (let step = 0; step < engine.size; step++) {
    const op = engine.eventAt(step);
    if (op.t !== 's') continue;
    moves.push({ at, to: step + 1, pair: [Math.min(op.i, op.j), Math.max(op.i, op.j)] });
    at = step + 1;
  }
  return moves;
}

function followQuestion(random) {
  for (;;) {
    const answer = oneOf(Object.keys(FOLLOW_RULES), random);
    const input = generateData(answer === 'bubble' ? 5 : 6, 'random', random());
    const moves = movesOf(answer, input);
    if (moves.length >= 3 && moves.length <= 5)
      return { answer, input, rule: FOLLOW_RULES[answer], moves };
  }
}

/* Sets ---------------------------------------------------------------------- */

const MAKERS = {
  watch: watchQuestion,
  frozen: frozenQuestion,
  race: raceQuestion,
  next: nextQuestion,
  follow: followQuestion,
};
export const KINDS = Object.keys(MAKERS);

export const makeQuestion = (kind, random = Math.random, options = {}) => ({
  kind,
  ...MAKERS[kind](random, options),
});

/** One question of each listed kind, without asking about the same sort twice in a row of its kind. */
export function makeSet(kinds, random = Math.random, level = 1) {
  const asked = {};
  return kinds.map((kind) => {
    const avoid = (asked[kind] ??= []);
    const question = makeQuestion(kind, random, { level, avoid });
    avoid.push(question.answer);
    return question;
  });
}

const DAILY = ['watch', 'next', 'frozen', 'race', 'follow', 'watch'];
export const DAILY_LENGTH = DAILY.length;
export const makeDaily = (day) => makeSet(DAILY, seeded(`sortlab ${day}`));

/** Endless play: kinds take turns in a fresh order each lap, and the pool widens as it goes. */
export function* endless(random = Math.random) {
  const recent = [];
  for (let asked = 0; ;) {
    for (const kind of shuffled(['watch', 'watch', 'frozen', 'race', 'next', 'follow'], random)) {
      const level = asked < 5 ? 0 : asked < 12 ? 1 : 2;
      const question = makeQuestion(kind, random, { level, avoid: recent });
      recent.push(question.answer);
      if (recent.length > 4) recent.shift();
      asked++;
      yield question;
    }
  }
}
