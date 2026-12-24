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
