import { SortEngine } from './engine.js';

/** Sorts whose weaves are distinct enough to be told apart by eye. */
export const QUIZ_POOL = [
  'bubble',
  'selection',
  'insertion',
  'cocktail',
  'comb',
  'oddEven',
  'shell',
  'quickLomuto',
  'quickHoare',
  'merge',
  'bottomUpMerge',
  'heap',
  'radixLsd',
  'radixMsd',
  'counting',
  'pancake',
  'cycle',
  'stooge',
  'bitonic',
  'timsort',
  'strand',
  'doubleSelection',
  'stalin',
  'shearSort',
];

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

export function makeQuiz(rounds = 8, random = Math.random) {
  const shuffled = (items) => {
    const list = [...items];
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  };
  return shuffled(QUIZ_POOL)
    .slice(0, rounds)
    .map((answer) => {
      const options = [answer];
      for (const id of shuffled(QUIZ_POOL)) {
        if (options.length === 4) break;
        if (!options.includes(id) && options.every((other) => !clash(other, id))) options.push(id);
      }
      return { answer, options: shuffled(options) };
    });
}

/** Sorts whose next exchange can be worked out by looking, with the rule to do it by. */
export const NEXT_RULES = {
  bubble: '왼쪽부터 이웃한 둘씩 견줍니다. 앞이 더 크면 바꿉니다.',
  selection: '아직 정렬되지 않은 막대 중 가장 작은 것을 맨 앞과 바꿉니다.',
  cocktail: '왼쪽부터 이웃한 둘씩 견줍니다. 앞이 더 크면 바꿉니다.',
};

/**
 * A question about the next move: the engine stands where a scan begins, and the
 * answer is the pair of positions its recording exchanges next.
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
    // A scan that ends without an exchange belongs to another question.
    const { i, j } = engine.eventAt(next);
    const rising = id === 'selection' || engine.eventAt(next - 1).i < engine.eventAt(next - 1).j;
    if (rising) starts.push({ at, pair: [Math.min(i, j), Math.max(i, j)] });
  }
  return { engine, starts };
}
