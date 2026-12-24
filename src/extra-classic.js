// Additional algorithms use the same replayable event protocol as algorithms.js.
const C = (i, j) => ({ t: 'c', i, j }),
  S = (i, j) => ({ t: 's', i, j }),
  W = (i, v) => ({ t: 'w', i, v }),
  P = (i) => ({ t: 'p', i });
function* swap(a, i, j) {
  if (i === j) return;
  [a[i], a[j]] = [a[j], a[i]];
  yield S(i, j);
}
function* write(a, i, v) {
  a[i] = v;
  yield W(i, v);
}
function* librarySort(a) {
  const source = a.slice(),
    gaps = Array(Math.max(4, source.length * 3 + 1)).fill(null);
  function rebalance() {
    const previous = gaps.filter((x) => x !== null);
    gaps.fill(null);
    for (let i = 0; i < previous.length; i++)
      gaps[Math.floor(((i + 1) * gaps.length) / (previous.length + 1))] = previous[i];
  }
  for (let t = 0; t < source.length; t++) {
    let slot = -1;
    for (let pass = 0; pass < 3 && slot < 0; pass++) {
      let before = -1,
        after = gaps.length;
      for (let i = 0; i < gaps.length; i++) {
        if (gaps[i] === null) continue;
        yield C(t, Math.min(source.length - 1, Math.floor(i / 3)));
        if (gaps[i] > source[t]) {
          after = i;
          break;
        }
        before = i;
      }
      if (before + 1 < after) slot = before + 1;
      else rebalance();
    }
    if (slot < 0) throw Error('Library Sort gap allocation failed');
    gaps[slot] = source[t];
    const ordered = gaps.filter((v) => v !== null);
    for (let i = 0; i < ordered.length; i++) yield* write(a, i, ordered[i]);
  }
}
function* pairInsertion(a) {
  for (let i = 0; i < a.length; i += 2) {
    if (i + 1 < a.length) {
      yield C(i, i + 1);
      if (a[i] > a[i + 1]) yield* swap(a, i, i + 1);
    }
    for (let j = i; j > 0; j--) {
      yield C(j - 1, j);
      if (a[j - 1] <= a[j]) break;
      yield* swap(a, j - 1, j);
    }
    if (i + 1 < a.length)
      for (let j = i + 1; j > 0; j--) {
        yield C(j - 1, j);
        if (a[j - 1] <= a[j]) break;
        yield* swap(a, j - 1, j);
      }
  }
}
function* doubleInsertion(a) {
  const source = a.slice(),
    sorted = [];
  let l = 0,
    r = source.length - 1;
  while (l <= r) {
    for (const side of [0, 1]) {
      if (l > r) break;
      const v = side ? source[r--] : source[l++];
      let lo = 0,
        hi = sorted.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        yield C(Math.min(source.length - 1, mid), Math.min(source.length - 1, sorted.length));
        if (sorted[mid] <= v) lo = mid + 1;
        else hi = mid;
      }
      sorted.splice(lo, 0, v);
      for (let i = 0; i < sorted.length; i++) yield* write(a, i, sorted[i]);
    }
  }
}
function* median3Quick(a) {
  function* q(lo, hi) {
    if (lo >= hi) return;
    const mid = (lo + hi) >> 1;
    yield C(lo, mid);
    if (a[lo] > a[mid]) yield* swap(a, lo, mid);
    yield C(mid, hi);
    if (a[mid] > a[hi]) yield* swap(a, mid, hi);
    yield C(lo, mid);
    if (a[lo] > a[mid]) yield* swap(a, lo, mid);
    yield* swap(a, mid, hi);
    const pivot = a[hi];
    yield P(hi);
    let p = lo;
    for (let i = lo; i < hi; i++) {
      yield C(i, hi);
      if (a[i] <= pivot) {
        yield* swap(a, p, i);
        p++;
      }
    }
    yield* swap(a, p, hi);
    yield* q(lo, p - 1);
    yield* q(p + 1, hi);
  }
  yield* q(0, a.length - 1);
}
function* randomQuick(a) {
  let state = (a.length * 2654435761) >>> 0;
  const rnd = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return state >>> 0;
  };
  function* q(lo, hi) {
    if (lo >= hi) return;
    const at = lo + (rnd() % (hi - lo + 1));
    yield* swap(a, at, hi);
    yield P(hi);
    const pivot = a[hi];
    let p = lo;
    for (let j = lo; j < hi; j++) {
      yield C(j, hi);
      if (a[j] < pivot) {
        yield* swap(a, p, j);
        p++;
      }
    }
    yield* swap(a, p, hi);
    yield* q(lo, p - 1);
    yield* q(p + 1, hi);
  }
  yield* q(0, a.length - 1);
}
function* stableQuick(a) {
  function* q(lo, hi) {
    if (hi - lo <= 1) return;
    const pivot = a[(lo + hi) >> 1];
    yield P((lo + hi) >> 1);
    const less = [],
      equal = [],
      greater = [];
    for (let i = lo; i < hi; i++) {
      yield C(i, (lo + hi) >> 1);
      if (a[i] < pivot) less.push(a[i]);
      else if (a[i] > pivot) greater.push(a[i]);
      else equal.push(a[i]);
    }
    let k = lo;
    for (const v of [...less, ...equal, ...greater]) yield* write(a, k++, v);
    yield* q(lo, lo + less.length);
    yield* q(lo + less.length + equal.length, hi);
  }
  yield* q(0, a.length);
}
function* pdqSort(a) {
  function* sift(lo, n, i) {
    while (2 * i + 1 < n) {
      let j = 2 * i + 1;
      if (j + 1 < n) {
        yield C(lo + j, lo + j + 1);
        if (a[lo + j] < a[lo + j + 1]) j++;
      }
      yield C(lo + i, lo + j);
      if (a[lo + i] >= a[lo + j]) break;
      yield* swap(a, lo + i, lo + j);
      i = j;
    }
  }
  function* heap(lo, hi) {
    const n = hi - lo;
    for (let i = Math.floor(n / 2) - 1; i >= 0; i--) yield* sift(lo, n, i);
    for (let i = n - 1; i > 0; i--) {
      yield* swap(a, lo, lo + i);
      yield* sift(lo, i, 0);
    }
  }
  function* q(lo, hi, bad) {
    while (hi - lo > 16) {
      if (bad <= 0) {
        yield* heap(lo, hi);
        return;
      }
      const mid = (lo + hi) >> 1;
      yield C(lo, mid);
      if (a[lo] > a[mid]) yield* swap(a, lo, mid);
      yield C(mid, hi - 1);
      if (a[mid] > a[hi - 1]) yield* swap(a, mid, hi - 1);
      yield C(lo, mid);
      if (a[lo] > a[mid]) yield* swap(a, lo, mid);
      const pivot = a[mid];
      yield P(mid);
      let lt = lo,
        i = lo,
        gt = hi - 1;
      while (i <= gt) {
        yield C(i, mid);
        if (a[i] < pivot) {
          yield* swap(a, i, lt);
          lt++;
          i++;
        } else if (a[i] > pivot) {
          yield* swap(a, i, gt);
          gt--;
        } else i++;
      }
      const left = lt - lo,
        right = hi - (gt + 1);
      if (Math.min(left, right) < (hi - lo) / 8) bad--;
      if (left < right) {
        yield* q(lo, lt, bad);
        lo = gt + 1;
      } else {
        yield* q(gt + 1, hi, bad);
        hi = lt;
      }
    }
    for (let i = lo + 1; i < hi; i++) {
      const v = a[i];
      let j = i;
      while (j > lo) {
        yield C(j - 1, j);
        if (a[j - 1] <= v) break;
        yield* write(a, j, a[j - 1]);
        j--;
      }
      yield* write(a, j, v);
    }
  }
  yield* q(0, a.length, Math.floor(Math.log2(Math.max(2, a.length))));
}
function* naturalMerge(a) {
  const n = a.length;
  let runs = [];
  for (let i = 0; i < n;) {
    const start = i++;
    if (i < n) {
      const desc = a[i] < a[i - 1];
      while (i < n) {
        yield C(i - 1, i);
        if (a[i] < a[i - 1] !== desc || (!desc && a[i] < a[i - 1])) break;
        i++;
      }
      if (desc) for (let l = start, r = i - 1; l < r; l++, r--) yield* swap(a, l, r);
    }
    runs.push([start, i]);
  }
  while (runs.length > 1) {
    const next = [];
    for (let k = 0; k < runs.length; k += 2) {
      if (k + 1 >= runs.length) {
        next.push(runs[k]);
        continue;
      }
      const [lo, mid] = runs[k],
        [_, hi] = runs[k + 1],
        left = a.slice(lo, mid),
        right = a.slice(mid, hi);
      let i = 0,
        j = 0,
        p = lo;
      while (i < left.length && j < right.length) {
        yield C(Math.min(n - 1, lo + i), Math.min(n - 1, mid + j));
        yield* write(a, p++, left[i] <= right[j] ? left[i++] : right[j++]);
      }
      while (i < left.length) yield* write(a, p++, left[i++]);
      while (j < right.length) yield* write(a, p++, right[j++]);
      next.push([lo, hi]);
    }
    runs = next;
  }
}
function* threeWayMerge(a) {
  function* q(lo, hi) {
    if (hi - lo < 2) return;
    const m1 = lo + Math.floor((hi - lo) / 3),
      m2 = lo + Math.floor((2 * (hi - lo)) / 3);
    if (m1 === lo || m2 === m1) {
      const v = a[hi - 1];
      let i = hi - 2;
      while (i >= lo) {
        yield C(i, i + 1);
        if (a[i] <= v) break;
        yield* write(a, i + 1, a[i]);
        i--;
      }
      yield* write(a, i + 1, v);
      return;
    }
    yield* q(lo, m1);
    yield* q(m1, m2);
    yield* q(m2, hi);
    const pieces = [a.slice(lo, m1), a.slice(m1, m2), a.slice(m2, hi)],
      p = [0, 0, 0];
    for (let out = lo; out < hi; out++) {
      let chosen = -1;
      for (let k = 0; k < 3; k++) {
        if (p[k] >= pieces[k].length) continue;
        if (chosen < 0) chosen = k;
        else {
          yield C(Math.min(hi - 1, lo + p[k]), Math.min(hi - 1, lo + p[chosen]));
          if (pieces[k][p[k]] < pieces[chosen][p[chosen]]) chosen = k;
        }
      }
      yield* write(a, out, pieces[chosen][p[chosen]++]);
    }
  }
  yield* q(0, a.length);
}
function* inplaceMerge(a) {
  function* q(lo, hi) {
    if (hi - lo <= 1) return;
    const mid = (lo + hi) >> 1;
    yield* q(lo, mid);
    yield* q(mid, hi);
    let l = lo,
      r = mid;
    while (l < r && r < hi) {
      yield C(l, r);
      if (a[l] <= a[r]) {
        l++;
        continue;
      }
      const v = a[r];
      for (let k = r; k > l; k--) yield* write(a, k, a[k - 1]);
      yield* write(a, l, v);
      l++;
      r++;
    }
  }
  yield* q(0, a.length);
}
function* dropMerge(a) {
  const last = a.length - 1;
  const kept = [];
  let dropped = [];
  for (let i = 0; i < a.length; i++) {
    if (kept.length) yield C(Math.max(0, i - 1), i);
    if (!kept.length || a[i] >= kept[kept.length - 1]) kept.push(a[i]);
    else dropped.push(a[i]);
  }
  // Only the dropped values need a full sort, so nearly sorted input stays close to O(n).
  for (let width = 1; width < dropped.length; width *= 2) {
    const merged = [];
    for (let lo = 0; lo < dropped.length; lo += width * 2) {
      const mid = Math.min(dropped.length, lo + width);
      const hi = Math.min(dropped.length, lo + width * 2);
      let l = lo;
      let r = mid;
      while (l < mid && r < hi) {
        yield C(Math.min(last, l), Math.min(last, r));
        merged.push(dropped[l] <= dropped[r] ? dropped[l++] : dropped[r++]);
      }
      while (l < mid) merged.push(dropped[l++]);
      while (r < hi) merged.push(dropped[r++]);
    }
    dropped = merged;
  }
  let i = 0;
  let j = 0;
  let k = 0;
  while (i < kept.length && j < dropped.length) {
    yield C(Math.min(last, i), Math.min(last, j));
    yield* write(a, k++, kept[i] <= dropped[j] ? kept[i++] : dropped[j++]);
  }
  while (i < kept.length) yield* write(a, k++, kept[i++]);
  while (j < dropped.length) yield* write(a, k++, dropped[j++]);
}
function* weakHeap(a) {
  const n = a.length,
    bits = Array(n).fill(0);
  function ancestor(j) {
    let k = j;
    while (k > 1 && (k & 1) === bits[k >> 1]) k >>= 1;
    return k >> 1;
  }
  function* meld(i, j) {
    yield C(i, j);
    if (a[i] < a[j]) {
      yield* swap(a, i, j);
      bits[j] ^= 1;
    }
  }
  for (let i = n - 1; i >= 1; i--) yield* meld(ancestor(i), i);
  for (let end = n - 1; end > 0; end--) {
    yield* swap(a, 0, end);
    let j = 1;
    while ((j << 1) + bits[j] < end) j = (j << 1) + bits[j];
    while (j >= end && j > 0) j >>= 1;
    while (j > 0) {
      yield* meld(0, j);
      j >>= 1;
    }
  }
}
function* cartesianTree(a) {
  if (a.length === 0) return;
  const nodes = a.map((v, i) => ({ v, i, left: null, right: null })),
    stack = [];
  for (let i = 0; i < nodes.length; i++) {
    let last = null;
    while (stack.length) {
      yield C(stack[stack.length - 1].i, i);
      if (stack[stack.length - 1].v <= nodes[i].v) break;
      last = stack.pop();
    }
    nodes[i].left = last;
    if (stack.length) stack[stack.length - 1].right = nodes[i];
    stack.push(nodes[i]);
  }
  const root = stack[0],
    heap = [];
  function* push(node) {
    if (!node) return;
    heap.push(node);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      yield C(Math.min(a.length - 1, heap[i].i), Math.min(a.length - 1, heap[p].i));
      if (heap[p].v <= heap[i].v) break;
      [heap[i], heap[p]] = [heap[p], heap[i]];
      i = p;
    }
  }
  function* pop() {
    const out = heap[0],
      last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      while (2 * i + 1 < heap.length) {
        let j = 2 * i + 1;
        if (j + 1 < heap.length && heap[j + 1].v < heap[j].v) j++;
        yield C(Math.min(a.length - 1, heap[i].i), Math.min(a.length - 1, heap[j].i));
        if (heap[i].v <= heap[j].v) break;
        [heap[i], heap[j]] = [heap[j], heap[i]];
        i = j;
      }
    }
    return out;
  }
  yield* push(root);
  let i = 0;
  while (heap.length) {
    const cur = yield* pop();
    yield* write(a, i++, cur.v);
    yield* push(cur.left);
    yield* push(cur.right);
  }
}
export const extraClassic = [
  {
    id: 'librarySort',
    name: '라이브러리 정렬',
    en: 'Library Sort (educational)',
    category: '삽입·간격',
    avg: '이 구현 O(n²)',
    space: 'O(n)',
    stable: true,
    fn: librarySort,
  },
  {
    id: 'pairInsertion',
    name: '쌍 삽입 정렬',
    en: 'Pair Insertion Sort',
    category: '삽입·간격',
    avg: 'O(n²)',
    space: 'O(1)',
    stable: true,
    fn: pairInsertion,
  },
  {
    id: 'doubleInsertion',
    name: '이중 삽입 정렬',
    en: 'Double Insertion Sort',
    category: '삽입·간격',
    avg: 'O(n²)',
    space: 'O(n)',
    stable: false,
    fn: doubleInsertion,
  },
  {
    id: 'median3Quick',
    name: '중앙값 3개 퀵 정렬',
    en: 'Median-of-Three Quick Sort',
    category: '퀵·분할',
    avg: 'O(n log n)',
    space: 'O(log n)',
    stable: false,
    fn: median3Quick,
  },
  {
    id: 'randomQuick',
    name: '무작위 피벗 퀵 정렬',
    en: 'Random-Pivot Quick Sort',
    category: '퀵·분할',
    avg: 'O(n log n) 기대',
    space: 'O(log n)',
    stable: false,
    fn: randomQuick,
  },
  {
    id: 'stableQuick',
    name: '안정 퀵 정렬',
    en: 'Stable Quick Sort',
    category: '퀵·분할',
    avg: 'O(n log n)',
    space: 'O(n)',
    stable: true,
    fn: stableQuick,
  },
  {
    id: 'pdqSort',
    name: 'PDQ 스타일 정렬',
    en: 'Pattern-Defeating Quick Sort (educational variant)',
    category: '퀵·분할',
    avg: 'O(n log n)',
    space: 'O(log n)',
    stable: false,
    fn: pdqSort,
  },
  {
    id: 'naturalMerge',
    name: '자연 병합 정렬',
    en: 'Natural Merge Sort',
    category: '병합',
    avg: 'O(n log n)',
    space: 'O(n)',
    stable: true,
    fn: naturalMerge,
  },
  {
    id: 'threeWayMerge',
    name: '3방향 병합 정렬',
    en: 'Three-Way Merge Sort',
    category: '병합',
    avg: 'O(n log n)',
    space: 'O(n)',
    stable: true,
    fn: threeWayMerge,
  },
  {
    id: 'inplaceMerge',
    name: '제자리 병합 정렬',
    en: 'In-Place Merge Sort',
    category: '병합',
    avg: 'O(n²) 이 구현',
    space: 'O(log n)',
    stable: true,
    fn: inplaceMerge,
  },
  {
    id: 'dropMerge',
    name: '드롭 병합 정렬',
    en: 'Drop-Merge Sort',
    category: '병합',
    avg: 'O(n + k log k)',
    space: 'O(n)',
    stable: true,
    fn: dropMerge,
  },
  {
    id: 'weakHeap',
    name: '약한 힙 정렬',
    en: 'Weak Heap Sort',
    category: '힙·트리',
    avg: 'O(n log n)',
    space: 'O(n)',
    stable: false,
    fn: weakHeap,
  },
  {
    id: 'cartesianTree',
    name: '카르테시안 트리 정렬',
    en: 'Cartesian Tree Sort',
    category: '힙·트리',
    avg: 'O(n log n)',
    space: 'O(n)',
    stable: false,
    fn: cartesianTree,
  },
];
