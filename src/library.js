export const CATALOG_CATEGORIES = [
  '기초·교환',
  '삽입·간격',
  '퀵·분할',
  '병합',
  '힙·트리',
  '분포·기수',
  '하이브리드',
  '정렬 네트워크',
  '이색·비효율',
];
const LEARNING_PATH = [
  'bubble',
  'selection',
  'exchange',
  'cocktail',
  'comb',
  'gnome',
  'oddEven',
  'doubleSelection',
  'bingo',
  'insertion',
  'randomizedShell',
  'binaryInsertion',
  'pairInsertion',
  'doubleInsertion',
  'shell',
  'librarySort',
  'quickLomuto',
  'quickHoare',
  'blockQuick',
  'median3Quick',
  'randomQuick',
  'threeWayQuick',
  'dualPivotQuick',
  'stableQuick',
  'pdqSort',
  'merge',
  'loserTreeMerge',
  'bottomUpMerge',
  'naturalMerge',
  'peeksort',
  'adaptiveShivers',
  'threeWayMerge',
  'symMerge',
  'kWayMerge',
  'inplaceMerge',
  'dropMerge',
  'heap',
  'pairingHeap',
  'redBlackTree',
  'treap',
  'bottomUpHeap',
  'fourAryHeap',
  'poplarSort',
  'tree',
  'avlTree',
  'splayTree',
  'tournament',
  'weakHeap',
  'cartesianTree',
  'smoothStyle',
  'counting',
  'bucket',
  'pigeonhole',
  'burstsort',
  'stringRadixQuick',
  'sampleSort',
  'ips4o',
  'spreadsort',
  'radixLsd',
  'radixMsd',
  'binaryQuick',
  'americanFlag',
  'flashSort',
  'proxmapSort',
  'interpolationSort',
  'timsort',
  'tagSort',
  'quadSort',
  'fluxSort',
  'crumSort',
  'blitsort',
  'introsort',
  'blockInsertion',
  'grailStyle',
  'wikiStyle',
  'powerSort',
  'sqrtSort',
  'shearSort',
  'columnSort',
  'bitonic',
  'oddEvenMerge',
  'boseNelson',
  'pairwiseNetwork',
  'rankSort',
  'cycle',
  'pancake',
  'circle',
  'patience',
  'strand',
  'bead',
  'stooge',
  'bead',
  'bogo',
  'fordJohnson',
];
const priority = new Map(LEARNING_PATH.map((id, i) => [id, i]));
export function sortLibraryAlgorithms(algorithms, mode = 'learning') {
  if (mode === 'name') return [...algorithms].sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  if (mode === 'complexity') {
    const rank = (a) =>
      /n·n!|초다항식/.test(a.avg)
        ? 8
        : /n\^2\.71/.test(a.avg)
          ? 7
          : /n²|n\^2/.test(a.avg)
            ? 5
            : /n log²|log²/.test(a.avg)
              ? 4
              : /n log n/.test(a.avg)
                ? 3
                : /n \+ k|dn|d\(n/.test(a.avg)
                  ? 2
                  : /O\(n\)/.test(a.avg)
                    ? 1
                    : 6;
    return [...algorithms].sort(
      (a, b) => rank(a) - rank(b) || (priority.get(a.id) ?? 999) - (priority.get(b.id) ?? 999),
    );
  }
  return [...algorithms].sort((a, b) => (priority.get(a.id) ?? 999) - (priority.get(b.id) ?? 999));
}
// Library preview policy is intentionally separate from the main visualizer speed.
export const LIBRARY_DEFAULT_SPEED = 1;
export const LIBRARY_SPEEDS = [0.25, 0.5, 1, 2];
export const LIBRARY_COMPLETE_HOLD_MS = 2000;
export const LIBRARY_BASE_EVENTS_PER_SECOND = 24;
export function libraryInputSize(algo) {
  if (algo.id === 'bogo' || algo.id === 'bozo' || algo.id === 'bogobogo') return 4;
  if (algo.id === 'sillySort') return 7;
  if (algo.id === 'annealingSort' || algo.id === 'spinBottle') return 12;
  if (algo.id === 'burntPancake') return 16;
  if (algo.id === 'stooge') return 12;
  if (algo.id === 'slow') return 8;
  if (algo.id === 'miracle') return 8;
  if (algo.powerOfTwo) return 16;
  return Math.min(24, algo.maxSize || 24);
}
export function libraryEventsPerSecond(speed = LIBRARY_DEFAULT_SPEED) {
  const safe = LIBRARY_SPEEDS.includes(Number(speed)) ? Number(speed) : LIBRARY_DEFAULT_SPEED;
  return LIBRARY_BASE_EVENTS_PER_SECOND * safe;
}
export function isExperimentalSort(a) {
  return a.category === '패러디';
}
export function algorithmsInCollection(algorithms, collection = 'standard') {
  return collection === 'experiment'
    ? algorithms.filter(isExperimentalSort)
    : sortLibraryAlgorithms(algorithms.filter((a) => !isExperimentalSort(a)));
}
export function filterLibraryAlgorithms(
  algorithms,
  query = '',
  category = '전체',
  collection = 'standard',
  sortMode = 'learning',
) {
  const q = String(query).toLowerCase().trim();
  return sortLibraryAlgorithms(
    algorithmsInCollection(algorithms, collection).filter(
      (a) =>
        (category === '전체' || category === a.category) &&
        `${a.name} ${a.en} ${a.category}`.toLowerCase().includes(q),
    ),
    sortMode,
  );
}
export function advanceLibraryCard(engine, accumulator, dt, speed = LIBRARY_DEFAULT_SPEED) {
  if (engine.completed) return 0;
  const next = accumulator + Math.max(0, Math.min(0.05, dt)) * libraryEventsPerSecond(speed);
  const ops = Math.min(8, Math.floor(next));
  if (ops) engine.run(ops, 2);
  return Math.min(8, next - ops);
}
