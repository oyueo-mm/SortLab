// Value-preserving and replayable frontier algorithms. See metadata for adaptation notices.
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
function* insert(a, lo, hi) {
  for (let i = lo + 1; i < hi; i++) {
    const value = a[i];
    let j = i;
    while (j > lo) {
      yield C(j - 1, j);
      if (a[j - 1] <= value) break;
      yield* write(a, j, a[j - 1]);
      j--;
    }
    yield* write(a, j, value);
  }
}
function* runs(a) {
  const result = [];
  for (let i = 0; i < a.length;) {
    const start = i++;
    if (i < a.length) {
      yield C(i - 1, i);
      const downward = a[i] < a[i - 1];
      while (i < a.length) {
        yield C(i - 1, i);
        if (downward ? a[i] >= a[i - 1] : a[i] < a[i - 1]) break;
        i++;
      }
      if (downward) for (let l = start, r = i - 1; l < r; l++, r--) yield* swap(a, l, r);
    }
    result.push([start, i]);
  }
  return result;
}
function* merge(a, lo, mid, hi) {
  if (mid === hi) return;
  yield C(mid - 1, mid);
  if (a[mid - 1] <= a[mid]) return;
  const left = a.slice(lo, mid),
    right = a.slice(mid, hi);
  let i = 0,
    j = 0,
    k = lo;
  while (i < left.length && j < right.length) {
    yield C(Math.min(mid - 1, lo + i), Math.min(hi - 1, mid + j));
    yield* write(a, k++, left[i] <= right[j] ? left[i++] : right[j++]);
  }
  while (i < left.length) yield* write(a, k++, left[i++]);
  while (j < right.length) yield* write(a, k++, right[j++]);
}
function* peeksort(a) {
  const parts = yield* runs(a);
  function* sort(lo, hi) {
    if (hi - lo <= 1) return;
    const middle = (parts[lo][0] + parts[hi - 1][1]) / 2;
    let cut = lo + 1,
      best = Infinity;
    for (let j = lo + 1; j < hi; j++) {
      const delta = Math.abs(parts[j][0] - middle);
      if (delta < best) {
        best = delta;
        cut = j;
      }
    }
    yield* sort(lo, cut);
    yield* sort(cut, hi);
    yield* merge(a, parts[lo][0], parts[cut][0], parts[hi - 1][1]);
  }
  yield* sort(0, parts.length);
}
function* adaptiveShivers(a) {
  const parts = yield* runs(a),
    stack = [];
  function* collapse() {
    const right = stack.pop(),
      left = stack.pop();
    yield* merge(a, left.lo, left.hi, right.hi);
    stack.push({ lo: left.lo, hi: right.hi });
  }
  for (const [lo, hi] of parts) {
    stack.push({ lo, hi });
    while (stack.length >= 3) {
      const z = stack.at(-1),
        y = stack.at(-2),
        x = stack.at(-3),
        lz = z.hi - z.lo,
        ly = y.hi - y.lo,
        lx = x.hi - x.lo;
      if (lx > ly + lz && ly > lz) break;
      if (lx < lz) {
        const last = stack.pop();
        yield* collapse();
        stack.push(last);
      } else yield* collapse();
    }
    while (
      stack.length >= 2 &&
      stack.at(-2).hi - stack.at(-2).lo <= stack.at(-1).hi - stack.at(-1).lo
    )
      yield* collapse();
  }
  while (stack.length > 1) yield* collapse();
}
function* symMergeSort(a) {
  function* reverse(lo, hi) {
    for (let i = lo, j = hi - 1; i < j; i++, j--) yield* swap(a, i, j);
  }
  function* rotate(lo, mid, hi) {
    if (lo === mid || mid === hi) return;
    yield* reverse(lo, mid);
    yield* reverse(mid, hi);
    yield* reverse(lo, hi);
  }
  function* sym(lo, mid, hi) {
    if (lo >= mid || mid >= hi) return;
    yield C(mid - 1, mid);
    if (a[mid - 1] <= a[mid]) return;
    if (hi - lo === 2) {
      yield* swap(a, lo, mid);
      return;
    }
    let i, j;
    if (mid - lo >= hi - mid) {
      i = lo + Math.floor((mid - lo) / 2);
      let l = mid,
        r = hi;
      while (l < r) {
        const m = (l + r) >> 1;
        yield C(i, m);
        if (a[m] < a[i]) l = m + 1;
        else r = m;
      }
      j = l;
    } else {
      j = mid + Math.floor((hi - mid) / 2);
      let l = lo,
        r = mid;
      while (l < r) {
        const m = (l + r) >> 1;
        yield C(m, j);
        if (a[m] <= a[j]) l = m + 1;
        else r = m;
      }
      i = l;
    }
    const middle = i + j - mid;
    yield* rotate(i, mid, j);
    yield* sym(lo, i, middle);
    yield* sym(middle, j, hi);
  }
  function* sort(lo, hi) {
    if (hi - lo <= 1) return;
    const m = (lo + hi) >> 1;
    yield* sort(lo, m);
    yield* sort(m, hi);
    yield* sym(lo, m, hi);
  }
  yield* sort(0, a.length);
}
function* kWayMerge(a) {
  function* sort(lo, hi) {
    if (hi - lo <= 1) return;
    const len = hi - lo,
      k = Math.min(4, len),
      bound = [lo];
    for (let j = 1; j <= k; j++) bound.push(lo + Math.floor((j * len) / k));
    for (let j = 0; j < k; j++) yield* sort(bound[j], bound[j + 1]);
    const slices = Array.from({ length: k }, (_, j) => a.slice(bound[j], bound[j + 1])),
      pos = Array(k).fill(0);
    for (let out = lo; out < hi; out++) {
      let winner = -1;
      for (let j = 0; j < k; j++) {
        if (pos[j] === slices[j].length) continue;
        if (winner < 0) winner = j;
        else {
          yield C(
            Math.min(hi - 1, bound[j] + pos[j]),
            Math.min(hi - 1, bound[winner] + pos[winner]),
          );
          if (slices[j][pos[j]] < slices[winner][pos[winner]]) winner = j;
        }
      }
      yield* write(a, out, slices[winner][pos[winner]++]);
    }
  }
  yield* sort(0, a.length);
}
function* bottomUpHeap(a) {
  const n = a.length;
  function* sift(i, end) {
    while (2 * i + 1 < end) {
      let child = 2 * i + 1;
      if (child + 1 < end) {
        yield C(child, child + 1);
        if (a[child + 1] > a[child]) child++;
      }
      yield C(i, child);
      if (a[i] >= a[child]) return;
      yield* swap(a, i, child);
      i = child;
    }
  }
  for (let i = (n >> 1) - 1; i >= 0; i--) yield* sift(i, n);
  for (let end = n - 1; end > 0; end--) {
    yield* swap(a, 0, end);
    const value = a[0];
    let node = 0;
    while (2 * node + 1 < end) {
      let child = 2 * node + 1;
      if (child + 1 < end) {
        yield C(child, child + 1);
        if (a[child + 1] > a[child]) child++;
      }
      yield* write(a, node, a[child]);
      node = child;
    }
    while (node > 0) {
      const parent = (node - 1) >> 1;
      yield C(parent, node);
      if (a[parent] >= value) break;
      yield* write(a, node, a[parent]);
      node = parent;
    }
    yield* write(a, node, value);
  }
}
function* fourAryHeap(a) {
  const n = a.length;
  function* sift(i, end) {
    while (4 * i + 1 < end) {
      const first = 4 * i + 1;
      let best = first;
      for (let k = first + 1; k < Math.min(end, first + 4); k++) {
        yield C(k, best);
        if (a[k] > a[best]) best = k;
      }
      yield C(i, best);
      if (a[i] >= a[best]) break;
      yield* swap(a, i, best);
      i = best;
    }
  }
  for (let i = Math.floor((n - 2) / 4); i >= 0; i--) yield* sift(i, n);
  for (let end = n - 1; end > 0; end--) {
    yield* swap(a, 0, end);
    yield* sift(0, end);
  }
}
function* sampleSort(a) {
  function* sort(lo, hi, depth) {
    const len = hi - lo;
    if (len < 24 || depth > 20) {
      yield* insert(a, lo, hi);
      return;
    }
    const samples = Math.min(7, Math.max(2, Math.floor(Math.sqrt(len) / 2))),
      keys = [];
    for (let i = 1; i <= samples; i++)
      keys.push(a[lo + Math.min(len - 1, Math.floor(((len - 1) * i) / (samples + 1)))]);
    keys.sort((x, y) => x - y);
    const split = keys.filter((x, i) => i === 0 || x !== keys[i - 1]);
    if (!split.length || (split.length === 1 && a.slice(lo, hi).every((v) => v === split[0])))
      return;
    const bins = Array.from({ length: split.length + 1 }, () => []);
    for (let i = lo; i < hi; i++) {
      let b = 0;
      while (b < split.length) {
        yield C(i, lo + Math.floor(((b + 1) * len) / (split.length + 1)) - 1);
        if (a[i] <= split[b]) break;
        b++;
      }
      bins[b].push(a[i]);
    }
    if (bins.some((b) => b.length === len)) {
      yield* insert(a, lo, hi);
      return;
    }
    let cur = lo;
    for (const bin of bins) for (const v of bin) yield* write(a, cur++, v);
    cur = lo;
    for (const bin of bins) {
      yield* sort(cur, cur + bin.length, depth + 1);
      cur += bin.length;
    }
  }
  yield* sort(0, a.length, 0);
}
function* avlTreeSort(a) {
  const height = (n) => (n ? n.h : 0);
  const fix = (n) => {
    n.h = 1 + Math.max(height(n.left), height(n.right));
    return n;
  };
  const right = (n) => {
    const x = n.left;
    n.left = x.right;
    x.right = n;
    fix(n);
    return fix(x);
  };
  const left = (n) => {
    const x = n.right;
    n.right = x.left;
    x.left = n;
    fix(n);
    return fix(x);
  };
  function* add(node, v, index) {
    if (!node) return { v, index, count: 1, left: null, right: null, h: 1 };
    yield C(index, node.index);
    if (v === node.v) {
      node.count++;
      return node;
    }
    if (v < node.v) node.left = yield* add(node.left, v, index);
    else node.right = yield* add(node.right, v, index);
    fix(node);
    const d = height(node.left) - height(node.right);
    if (d > 1) {
      if (v > node.left.v) node.left = left(node.left);
      return right(node);
    }
    if (d < -1) {
      if (v < node.right.v) node.right = right(node.right);
      return left(node);
    }
    return node;
  }
  let root = null;
  for (let i = 0; i < a.length; i++) root = yield* add(root, a[i], i);
  let out = 0;
  function* walk(node) {
    if (!node) return;
    yield* walk(node.left);
    for (let k = 0; k < node.count; k++) yield* write(a, out++, node.v);
    yield* walk(node.right);
  }
  yield* walk(root);
}
export const extraFrontier = [
  {
    id: 'peeksort',
    name: '피크 정렬',
    en: 'PeekSort (run-aware educational)',
    category: '병합',
    avg: 'O(n log n)',
    space: 'O(n)',
    stable: true,
    fn: peeksort,
  },
  {
    id: 'adaptiveShivers',
    name: '적응형 시버스 정렬',
    en: 'Adaptive ShiversSort (invariant-inspired)',
    category: '병합',
    avg: 'O(n log n)',
    space: 'O(n)',
    stable: true,
    fn: adaptiveShivers,
  },
  {
    id: 'symMerge',
    name: '대칭 병합 정렬',
    en: 'Symmetric In-Place Merge Sort',
    category: '병합',
    avg: 'O(n log² n) 비교 상한',
    space: 'O(log n)',
    stable: true,
    fn: symMergeSort,
    maxSize: 2000,
  },
  {
    id: 'kWayMerge',
    name: '4방향 병합 정렬',
    en: '4-Way Merge Sort',
    category: '병합',
    avg: 'O(n log n)',
    space: 'O(n)',
    stable: true,
    fn: kWayMerge,
  },
  {
    id: 'bottomUpHeap',
    name: '상향식 힙 정렬',
    en: 'Bottom-up Heapsort',
    category: '힙·트리',
    avg: 'O(n log n)',
    space: 'O(1)',
    stable: false,
    fn: bottomUpHeap,
  },
  {
    id: 'fourAryHeap',
    name: '4진 힙 정렬',
    en: '4-ary Heapsort',
    category: '힙·트리',
    avg: 'O(n log n)',
    space: 'O(1)',
    stable: false,
    fn: fourAryHeap,
  },
  {
    id: 'sampleSort',
    name: '샘플 정렬',
    en: 'Sample Sort (sequential bucket variant)',
    category: '분포·기수',
    avg: '평균 O(n log n) 목표',
    space: 'O(n)',
    stable: true,
    fn: sampleSort,
    maxSize: 2000,
  },
  {
    id: 'avlTree',
    name: 'AVL 트리 정렬',
    en: 'AVL Tree Sort',
    category: '힙·트리',
    avg: 'O(n log n)',
    space: 'O(n)',
    stable: true,
    fn: avlTreeSort,
  },
];
