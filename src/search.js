const INITIALS = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';

const normalize = (text) => text.toLocaleLowerCase('ko').replace(/[\s·\-–_()']/g, '');

const initialsOf = (text) =>
  [...text]
    .map((letter) => {
      const code = letter.charCodeAt(0) - 0xac00;
      return code >= 0 && code < 11172 ? INITIALS[Math.floor(code / 588)] : letter;
    })
    .join('');

/** Names people actually type that differ from the catalogue's own names. */
const ALIASES = {
  bubble: '거품 정렬',
  insertion: '카드 정렬',
  shell: '쉘 정렬',
  randomizedShell: '쉘 정렬',
  quickHoare: '퀵소트 quicksort',
  quickLomuto: '퀵소트 quicksort',
  merge: '합병 정렬 머지 소트 mergesort',
  heap: '히프 정렬 힙소트 heapsort',
  counting: '카운팅 정렬 숫자 세기',
  radixLsd: '라딕스',
  radixMsd: '라딕스',
  timsort: '파이썬 python 자바 java',
  dualPivotQuick: '자바 java',
  introsort: 'c++ std sort',
  pdqSort: 'rust 러스트 go',
  powerSort: '파이썬 python',
  cocktail: '셰이커 정렬',
};

/** 0 means no match; larger is better. Accepts Korean, English and 초성 queries. */
export function matchScore(algorithm, query) {
  const key = normalize(query);
  if (!key) return 1;
  const names = [algorithm.name, algorithm.en].map(normalize);
  if (names.some((name) => name.startsWith(key))) return 5;
  if (names.some((name) => name.includes(key))) return 4;
  if (/^[ㄱ-ㅎ]+$/.test(key) && initialsOf(names[0]).includes(key))
    return initialsOf(names[0]).startsWith(key) ? 4 : 3;
  if (normalize(ALIASES[algorithm.id] || '').includes(key)) return 3;
  return normalize(algorithm.category).includes(key) ? 2 : 0;
}

export function searchAlgorithms(algorithms, query) {
  if (!normalize(query)) return algorithms;
  return algorithms
    .map((algorithm, order) => ({ algorithm, order, score: matchScore(algorithm, query) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map((entry) => entry.algorithm);
}
