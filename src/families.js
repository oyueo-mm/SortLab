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
    note: '둘씩 비교해서 자리 바꾸기. 쉽지만 느린 편',
    faces: ['bubble', 'exchange', 'cocktail', 'oddEven'],
  },
  {
    slug: 'insertion',
    category: '삽입·간격',
    name: '삽입',
    note: '정렬된 구간에 하나씩 끼워 넣기. 거의 정렬된 배열에 강함',
    faces: ['insertion', 'randomizedShell', 'doubleInsertion', 'librarySort'],
  },
  {
    slug: 'quick',
    category: '퀵·분할',
    name: '퀵',
    note: '기준값으로 나누고, 나눈 조각을 또 나누기',
    faces: ['quickLomuto', 'pdqSort', 'blockQuick', 'stableQuick'],
  },
  {
    slug: 'merge',
    category: '병합',
    name: '병합',
    note: '작은 조각부터 정렬해서 합치기',
    faces: ['merge', 'naturalMerge', 'bottomUpMerge', 'dropMerge'],
  },
  {
    slug: 'heap',
    category: '힙·트리',
    name: '힙·트리',
    note: '나무 모양으로 엮어 다음 값 고르기',
    faces: ['heap', 'treap', 'smoothStyle', 'poplarSort'],
  },
  {
    slug: 'radix',
    category: '분포·기수',
    name: '분포·기수',
    note: '비교 없이 값만 보고 자리 정하기',
    faces: ['counting', 'stringRadixQuick', 'radixLsd', 'sampleSort'],
  },
  {
    slug: 'hybrid',
    category: '하이브리드',
    name: '하이브리드',
    note: '잘하는 것끼리 섞기. 파이썬과 C++의 표준 정렬도 이쪽',
    faces: ['timsort', 'quadSort', 'tagSort', 'sqrtSort'],
  },
  {
    slug: 'network',
    category: '정렬 네트워크',
    name: '네트워크',
    note: '어떤 값이 와도 똑같은 비교 순서',
    faces: ['shearSort', 'boseNelson', 'pairwiseNetwork', 'columnSort'],
  },
  {
    slug: 'curious',
    category: '이색·비효율',
    name: '이색',
    note: '카드놀이, 팬케이크, 구슬에서 온 정렬',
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
