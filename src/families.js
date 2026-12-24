import { algorithms } from './algorithms.js';
import { algorithmsInCollection } from './library.js';

/**
 * The atlas chapters: a short slug for links, a name, and what the family has in common.
 * `faces` are the four members whose weaves differ most from one another.
 */
export const FAMILIES = [
  {
    slug: 'exchange',
    category: '기초·교환',
    name: '교환',
    note: '가까운 둘을 비교하고 자리를 바꿉니다. 결이 촘촘하고 느립니다.',
    faces: ['bubble', 'exchange', 'cocktail', 'oddEven'],
  },
  {
    slug: 'insertion',
    category: '삽입·간격',
    name: '삽입',
    note: '정렬된 구간에 하나씩 끼워 넣습니다. 거의 정렬된 배열에 강합니다.',
    faces: ['insertion', 'randomizedShell', 'doubleInsertion', 'librarySort'],
  },
  {
    slug: 'quick',
    category: '퀵·분할',
    name: '퀵',
    note: '기준값으로 나누고, 나눈 조각을 다시 나눕니다.',
    faces: ['quickLomuto', 'pdqSort', 'blockQuick', 'stableQuick'],
  },
  {
    slug: 'merge',
    category: '병합',
    name: '병합',
    note: '정렬된 조각을 합칩니다. 조각의 경계가 비스듬한 선으로 남습니다.',
    faces: ['merge', 'naturalMerge', 'bottomUpMerge', 'dropMerge'],
  },
  {
    slug: 'heap',
    category: '힙·트리',
    name: '힙·트리',
    note: '나무 모양 자료구조가 다음에 놓을 값을 골라 줍니다.',
    faces: ['heap', 'treap', 'smoothStyle', 'poplarSort'],
  },
  {
    slug: 'radix',
    category: '분포·기수',
    name: '분포·기수',
    note: '값끼리 비교하는 대신 값 자체를 읽어 자리를 정합니다.',
    faces: ['counting', 'stringRadixQuick', 'radixLsd', 'sampleSort'],
  },
  {
    slug: 'hybrid',
    category: '하이브리드',
    name: '하이브리드',
    note: '여러 방법을 섞습니다. 실제 언어의 표준 정렬이 여기에 속합니다.',
    faces: ['timsort', 'quadSort', 'tagSort', 'sqrtSort'],
  },
  {
    slug: 'network',
    category: '정렬 네트워크',
    name: '네트워크',
    note: '값과 상관없이 비교할 자리가 미리 정해져 있습니다.',
    faces: ['shearSort', 'boseNelson', 'pairwiseNetwork', 'columnSort'],
  },
  {
    slug: 'curious',
    category: '이색·비효율',
    name: '이색',
    note: '카드놀이, 팬케이크, 구슬에서 온 발상들입니다.',
    faces: ['rankSort', 'pancake', 'circle', 'strand'],
  },
];

export const standard = algorithmsInCollection(algorithms);
export const parodies = algorithmsInCollection(algorithms, 'experiment');

export const familyOf = (algorithm) =>
  FAMILIES.find((family) => family.category === algorithm.category) || {
    slug: 'parody',
    category: '패러디',
    name: '패러디·실험',
  };

/** The catalogue in reading order, for previous and next links. */
export const reading = [
  ...FAMILIES.flatMap((family) => standard.filter((a) => a.category === family.category)),
  ...parodies,
];
