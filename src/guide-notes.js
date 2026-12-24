import { NOTES } from './notes.js';

/** Steps and trade-offs, for the sorts that have them. */
export const guideNotes = Object.fromEntries(
  Object.entries(NOTES)
    .filter(([, note]) => note.length > 2)
    .map(([id, [, , ...rest]]) => [
      id,
      { steps: rest.slice(0, 3), strength: rest[3], weakness: rest[4] },
    ]),
);

/** Best and worst cases, listed only where they are certain. */
export const complexityCases = {
  bubble: ['O(n)', 'O(n²)'],
  selection: ['O(n²)', 'O(n²)'],
  insertion: ['O(n)', 'O(n²)'],
  binaryInsertion: ['O(n log n)', 'O(n²)'],
  quickLomuto: ['O(n log n)', 'O(n²)'],
  quickHoare: ['O(n log n)', 'O(n²)'],
  median3Quick: ['O(n log n)', 'O(n²)'],
  randomQuick: ['O(n log n) 기대', 'O(n²)'],
  merge: ['O(n log n)', 'O(n log n)'],
  bottomUpMerge: ['O(n log n)', 'O(n log n)'],
  heap: ['O(n log n)', 'O(n log n)'],
  counting: ['O(n + k)', 'O(n + k)'],
  radixLsd: ['O(d(n + k))', 'O(d(n + k))'],
  radixMsd: ['O(d(n + k))', 'O(d(n + k))'],
  timsort: ['O(n)', 'O(n log n)'],
  introsort: ['O(n log n)', 'O(n log n)'],
  naturalMerge: ['O(n)', 'O(n log n)'],
  cocktail: ['O(n)', 'O(n²)'],
  gnome: ['O(n)', 'O(n²)'],
  oddEven: ['O(n)', 'O(n²)'],
  exchange: ['O(n²)', 'O(n²)'],
  doubleSelection: ['O(n²)', 'O(n²)'],
  pairInsertion: ['O(n)', 'O(n²)'],
  dualPivotQuick: ['O(n log n)', 'O(n²)'],
  threeWayQuick: ['O(n)', 'O(n²)'],
  dropMerge: ['O(n)', 'O(n log n)'],
  powerSort: ['O(n)', 'O(n log n)'],
  tree: ['O(n log n)', 'O(n²)'],
  tournament: ['O(n log n)', 'O(n log n)'],
  weakHeap: ['O(n log n)', 'O(n log n)'],
  cycle: ['O(n²)', 'O(n²)'],
  strand: ['O(n)', 'O(n²)'],
  rankSort: ['O(n²)', 'O(n²)'],
  smoothStyle: ['O(n)', 'O(n log n)'],
  pdqSort: ['O(n) 정렬된 입력', 'O(n log n)'],
  symMerge: ['O(n log n)', '보수적 O(n log² n)'],
  bottomUpHeap: ['O(n log n)', 'O(n log n)'],
  fourAryHeap: ['O(n log n)', 'O(n log n)'],
  avlTree: ['O(n log n)', 'O(n log n)'],
  kWayMerge: ['O(n log n)', 'O(n log n)'],
};
