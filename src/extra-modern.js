// Modern families. Names mark educational variants where a hardware-level or library implementation cannot be reproduced in Canvas.
const C = (i, j) => ({ t: 'c', i, j }),
  S = (i, j) => ({ t: 's', i, j }),
  W = (i, v) => ({ t: 'w', i, v }),
  P = (i) => ({ t: 'p', i });
function* sw(a, i, j) {
  if (i === j) return;
  [a[i], a[j]] = [a[j], a[i]];
  yield S(i, j);
}
function* wr(a, i, v) {
  a[i] = v;
  yield W(i, v);
}
function* insertion(a, lo, hi) {
  for (let i = lo + 1; i < hi; i++) {
    const v = a[i];
    let j = i;
    while (j > lo) {
      yield C(j - 1, j);
      if (a[j - 1] <= v) break;
      yield* wr(a, j, a[j - 1]);
      j--;
    }
    yield* wr(a, j, v);
  }
}
function* heapRange(a, lo, hi) {
  const n = hi - lo;
  function* sift(i, end) {
    while (2 * i + 1 < end) {
      let c = 2 * i + 1;
      if (c + 1 < end) {
        yield C(lo + c, lo + c + 1);
        if (a[lo + c + 1] > a[lo + c]) c++;
      }
      yield C(lo + i, lo + c);
      if (a[lo + i] >= a[lo + c]) return;
      yield* sw(a, lo + i, lo + c);
      i = c;
    }
  }
  for (let i = (n >> 1) - 1; i >= 0; i--) yield* sift(i, n);
  for (let i = n - 1; i > 0; i--) {
    yield* sw(a, lo, lo + i);
    yield* sift(0, i);
  }
}
function* merge(a, lo, mid, hi) {
  if (mid >= hi) return;
  yield C(mid - 1, mid);
  if (a[mid - 1] <= a[mid]) return;
  const l = a.slice(lo, mid),
    r = a.slice(mid, hi);
  let i = 0,
    j = 0,
    k = lo;
  while (i < l.length && j < r.length) {
    yield C(Math.min(mid - 1, lo + i), Math.min(hi - 1, mid + j));
    yield* wr(a, k++, l[i] <= r[j] ? l[i++] : r[j++]);
  }
  while (i < l.length) yield* wr(a, k++, l[i++]);
  while (j < r.length) yield* wr(a, k++, r[j++]);
}
function* blockQuick(a) {
  function* sort(lo, hi, depth) {
    while (hi - lo > 22) {
      if (depth-- <= 0) {
        yield* heapRange(a, lo, hi);
        return;
      }
      const mid = (lo + hi) >> 1;
      yield C(lo, mid);
      if (a[lo] > a[mid]) yield* sw(a, lo, mid);
      yield C(mid, hi - 1);
      if (a[mid] > a[hi - 1]) yield* sw(a, mid, hi - 1);
      yield C(lo, mid);
      if (a[lo] > a[mid]) yield* sw(a, lo, mid);
      yield* sw(a, mid, hi - 1);
      const pivot = a[hi - 1];
      yield P(hi - 1);
      let boundary = lo;
      for (let start = lo; start < hi - 1; start += 16) {
        const pending = [];
        for (let j = start; j < Math.min(start + 16, hi - 1); j++) {
          yield C(j, hi - 1);
          if (a[j] < pivot) pending.push(j);
        }
        for (const pos of pending) yield* sw(a, boundary++, pos);
      }
      yield* sw(a, boundary, hi - 1);
      if (boundary - lo < hi - boundary - 1) {
        yield* sort(lo, boundary, depth);
        lo = boundary + 1;
      } else {
        yield* sort(boundary + 1, hi, depth);
        hi = boundary;
      }
    }
    yield* insertion(a, lo, hi);
  }
  yield* sort(0, a.length, 2 * Math.floor(Math.log2(Math.max(a.length, 2))));
}
function* quadSort(a) {
  const n = a.length;
  for (let start = 0; start < n; start += 4) yield* insertion(a, start, Math.min(n, start + 4));
  for (let width = 4; width < n; width *= 2)
    for (let lo = 0; lo < n; lo += width * 2)
      yield* merge(a, lo, Math.min(n, lo + width), Math.min(n, lo + 2 * width));
}
function* stableFlux(a) {
  function* q(lo, hi, depth) {
    if (hi - lo <= 24) {
      yield* insertion(a, lo, hi);
      return;
    }
    if (depth === 0) {
      for (let size = 1; size < hi - lo; size *= 2)
        for (let start = lo; start < hi; start += size * 2)
          yield* merge(a, start, Math.min(hi, start + size), Math.min(hi, start + 2 * size));
      return;
    }
    const mid = (lo + hi) >> 1,
      tri = [a[lo], a[mid], a[hi - 1]].sort((x, y) => x - y),
      pivot = tri[1],
      small = [],
      equal = [],
      large = [];
    yield P(mid);
    for (let i = lo; i < hi; i++) {
      yield C(i, mid);
      if (a[i] < pivot) small.push(a[i]);
      else if (a[i] > pivot) large.push(a[i]);
      else equal.push(a[i]);
    }
    let k = lo;
    for (const v of small) yield* wr(a, k++, v);
    for (const v of equal) yield* wr(a, k++, v);
    for (const v of large) yield* wr(a, k++, v);
    yield* q(lo, lo + small.length, depth - 1);
    yield* q(hi - large.length, hi, depth - 1);
  }
  yield* q(0, a.length, 2 * Math.floor(Math.log2(Math.max(2, a.length))));
}
function* crumSort(a) {
  function* sort(lo, hi, depth) {
    while (hi - lo > 24) {
      if (depth-- <= 0) {
        yield* heapRange(a, lo, hi);
        return;
      }
      let ordered = true;
      for (let k = lo + 1; k < hi; k++) {
        yield C(k - 1, k);
        if (a[k] < a[k - 1]) {
          ordered = false;
          break;
        }
      }
      if (ordered) return;
      const n = hi - lo,
        indices = [lo, lo + (n >> 2), lo + (n >> 1), lo + Math.floor((n * 3) / 4), hi - 1],
        vals = indices.map((i) => a[i]).sort((x, y) => x - y),
        pivot = vals[2];
      yield P(indices[2]);
      let lt = lo,
        i = lo,
        gt = hi - 1;
      while (i <= gt) {
        yield C(i, indices[2]);
        if (a[i] < pivot) yield* sw(a, lt++, i++);
        else if (a[i] > pivot) yield* sw(a, i, gt--);
        else i++;
      }
      if (lt - lo < hi - gt - 1) {
        yield* sort(lo, lt, depth);
        lo = gt + 1;
      } else {
        yield* sort(gt + 1, hi, depth);
        hi = lt;
      }
    }
    yield* insertion(a, lo, hi);
  }
  yield* sort(0, a.length, 2 * Math.floor(Math.log2(Math.max(2, a.length))));
}
function* spreadsort(a) {
  const n = a.length;
  if (n < 2) return;
  const offset = Math.min(0, ...a),
    max = Math.max(0, ...a.map((v) => v - offset));
  const initial = Math.max(0, Math.floor(Math.log2(Math.max(1, max)) / 4) * 4);
  function* distribute(lo, hi, shift) {
    const len = hi - lo;
    if (len <= 24 || shift < 0) {
      yield* insertion(a, lo, hi);
      return;
    }
    const buckets = Array.from({ length: 16 }, () => []);
    for (let i = lo; i < hi; i++) {
      const b = Math.floor((a[i] - offset) / 2 ** shift) % 16;
      buckets[b].push(a[i]);
      yield C(i, Math.min(hi - 1, lo + b));
    }
    let out = lo;
    for (const b of buckets) for (const v of b) yield* wr(a, out++, v);
    let pos = lo;
    for (const b of buckets) {
      if (b.length > 1) yield* distribute(pos, pos + b.length, shift - 4);
      pos += b.length;
    }
  }
  yield* distribute(0, n, initial);
}
function* splayTree(a) {
  const R = (n) => {
      const x = n.left;
      n.left = x.right;
      x.right = n;
      return x;
    },
    L = (n) => {
      const x = n.right;
      n.right = x.left;
      x.left = n;
      return x;
    };
  function* splay(node, value, idx) {
    if (!node) return node;
    yield C(idx, node.index);
    if (value < node.v) {
      if (!node.left) return node;
      yield C(idx, node.left.index);
      if (value < node.left.v) {
        node.left.left = yield* splay(node.left.left, value, idx);
        node = R(node);
      } else if (value > node.left.v) {
        node.left.right = yield* splay(node.left.right, value, idx);
        if (node.left.right) node.left = L(node.left);
      }
      return node.left ? R(node) : node;
    }
    if (value > node.v) {
      if (!node.right) return node;
      yield C(idx, node.right.index);
      if (value > node.right.v) {
        node.right.right = yield* splay(node.right.right, value, idx);
        node = L(node);
      } else if (value < node.right.v) {
        node.right.left = yield* splay(node.right.left, value, idx);
        if (node.right.left) node.right = R(node.right);
      }
      return node.right ? L(node) : node;
    }
    return node;
  }
  let root = null;
  for (let i = 0; i < a.length; i++) {
    const val = a[i];
    if (!root) {
      root = { v: val, index: i, count: 1, left: null, right: null };
      continue;
    }
    root = yield* splay(root, val, i);
    if (root.v === val) {
      root.count++;
      continue;
    }
    const node = { v: val, index: i, count: 1, left: null, right: null };
    if (val < root.v) {
      node.left = root.left;
      node.right = root;
      root.left = null;
    } else {
      node.right = root.right;
      node.left = root;
      root.right = null;
    }
    root = node;
  }
  let k = 0;
  function* output(node) {
    if (!node) return;
    yield* output(node.left);
    for (let i = 0; i < node.count; i++) yield* wr(a, k++, node.v);
    yield* output(node.right);
  }
  yield* output(root);
}
export const extraModern = [
  {
    id: 'blockQuick',
    name: '블록 퀵 정렬',
    en: 'BlockQuicksort (buffered-partition educational)',
    category: '퀵·분할',
    avg: 'O(n log n)',
    space: 'O(log n) + 블록 버퍼',
    stable: false,
    fn: blockQuick,
  },
  {
    id: 'quadSort',
    name: '쿼드 정렬',
    en: 'Quad-Based Adaptive Merge (educational)',
    category: '하이브리드',
    avg: 'O(n log n)',
    space: 'O(n)',
    stable: true,
    fn: quadSort,
  },
  {
    id: 'fluxSort',
    name: '플럭스 정렬',
    en: 'Fluxsort-Inspired Stable Partition (educational)',
    category: '하이브리드',
    avg: 'O(n log n)',
    space: 'O(n)',
    stable: true,
    fn: stableFlux,
  },
  {
    id: 'crumSort',
    name: '크럼 정렬',
    en: 'Crumsort-Inspired Partition Hybrid (educational)',
    category: '하이브리드',
    avg: 'O(n log n)',
    space: 'O(log n)',
    stable: false,
    fn: crumSort,
  },
  {
    id: 'spreadsort',
    name: '스프레드 정렬',
    en: 'Spreadsort-Inspired Numeric Radix (educational)',
    category: '분포·기수',
    avg: 'O(bn) 키 길이에 비례',
    space: 'O(n)',
    stable: true,
    fn: spreadsort,
  },
  {
    id: 'splayTree',
    name: '스플레이 트리 정렬',
    en: 'Splay Tree Sort',
    category: '힙·트리',
    avg: '상각 O(n log n)',
    space: 'O(n)',
    stable: true,
    fn: splayTree,
  },
];
