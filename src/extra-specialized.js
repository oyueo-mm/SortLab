// Specialized demonstrators; hardware-level families are transparently labeled sequential adaptations.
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
function* insert(a, lo, hi) {
  for (let i = lo + 1; i < hi; i++) {
    const val = a[i];
    let j = i;
    while (j > lo) {
      yield C(j - 1, j);
      if (a[j - 1] <= val) break;
      yield* wr(a, j, a[j - 1]);
      j--;
    }
    yield* wr(a, j, val);
  }
}
function* poplarForest(a) {
  const forest = [];
  function* combine(x, y) {
    yield C(x.index, y.index);
    const upper = x.v >= y.v ? x : y,
      lower = x.v >= y.v ? y : x;
    upper.children.push(lower);
    upper.rank++;
    return upper;
  }
  function* add(node) {
    let rank = node.rank;
    while (forest[rank]) {
      node = yield* combine(forest[rank], node);
      forest[rank] = null;
      rank = node.rank;
    }
    forest[rank] = node;
  }
  for (let i = 0; i < a.length; i++) yield* add({ v: a[i], index: i, rank: 0, children: [] });
  for (let out = a.length - 1; out >= 0; out--) {
    let best = -1;
    for (let rank = 0; rank < forest.length; rank++) {
      if (!forest[rank]) continue;
      if (best < 0) best = rank;
      else {
        yield C(forest[rank].index, forest[best].index);
        if (forest[rank].v > forest[best].v) best = rank;
      }
    }
    const root = forest[best];
    forest[best] = null;
    yield* wr(a, out, root.v);
    for (let i = root.children.length - 1; i >= 0; i--) yield* add(root.children[i]);
  }
}
function* burstNumeric(a) {
  if (a.length <= 1) return;
  const offset = Math.min(0, ...a),
    max = Math.max(0, ...a.map((v) => v - offset)),
    width = Math.max(1, String(max).length),
    limit = 8,
    root = { depth: 0, bins: new Map() };
  const key = (v) => String(v - offset).padStart(width, '0');
  function* add(node, item) {
    const ch = item.key[node.depth] || '0',
      bucket = node.bins.get(ch);
    if (!bucket) {
      node.bins.set(ch, [item]);
      return;
    }
    if (Array.isArray(bucket)) {
      bucket.push(item);
      if (bucket.length > limit && node.depth < width - 1) {
        const branch = { depth: node.depth + 1, bins: new Map() };
        node.bins.set(ch, branch);
        for (const it of bucket) yield* add(branch, it);
      }
    } else yield* add(bucket, item);
  }
  for (let i = 0; i < a.length; i++) {
    if (i) yield C(i - 1, i);
    yield* add(root, { v: a[i], index: i, key: key(a[i]) });
  }
  let out = 0;
  function* visit(node) {
    for (const ch of [...node.bins.keys()].sort()) {
      const bucket = node.bins.get(ch);
      if (Array.isArray(bucket)) {
        for (let i = 1; i < bucket.length; i++) {
          const item = bucket[i];
          let j = i;
          while (j > 0) {
            yield C(bucket[j - 1].index, item.index);
            if (bucket[j - 1].key <= item.key) break;
            bucket[j] = bucket[j - 1];
            j--;
          }
          bucket[j] = item;
        }
        for (const item of bucket) yield* wr(a, out++, item.v);
      } else yield* visit(bucket);
    }
  }
  yield* visit(root);
}
function* ips4oDemo(a) {
  function* sort(lo, hi, depth) {
    const len = hi - lo;
    if (len <= 24) {
      yield* insert(a, lo, hi);
      return;
    }
    if (depth > 16) {
      yield* insert(a, lo, hi);
      return;
    }
    const samples = Math.min(7, Math.max(2, Math.floor(Math.sqrt(len) / 2))),
      pivots = [];
    for (let i = 1; i <= samples; i++)
      pivots.push(a[lo + Math.min(len - 1, Math.floor(((len - 1) * i) / (samples + 1)))]);
    pivots.sort((x, y) => x - y);
    const split = pivots.filter((v, i) => i === 0 || v !== pivots[i - 1]);
    const k = split.length + 1,
      counts = Array(k).fill(0),
      bucket = (v) => {
        let b = 0;
        while (b < split.length && v > split[b]) b++;
        return b;
      };
    for (let i = lo; i < hi; i++) {
      const b = bucket(a[i]);
      counts[b]++;
      yield C(i, Math.min(hi - 1, lo + b));
    }
    if (counts.some((n) => n === len)) {
      yield* insert(a, lo, hi);
      return;
    }
    const start = Array(k).fill(0),
      end = Array(k).fill(0),
      next = Array(k).fill(0);
    let pos = lo;
    for (let j = 0; j < k; j++) {
      start[j] = next[j] = pos;
      pos += counts[j];
      end[j] = pos;
    }
    for (let j = 0; j < k; j++) {
      let i = start[j];
      while (i < end[j]) {
        const b = bucket(a[i]);
        yield C(i, Math.min(hi - 1, start[b]));
        if (b === j) i++;
        else yield* sw(a, i, next[b]++);
      }
      next[j] = end[j];
    }
    for (let j = 0; j < k; j++) yield* sort(start[j], end[j], depth + 1);
  }
  yield* sort(0, a.length, 0);
}
function* blitSort(a) {
  const n = a.length;
  function* reverse(lo, hi) {
    for (let i = lo, j = hi - 1; i < j; i++, j--) yield* sw(a, i, j);
  }
  function* rotate(lo, mid, hi) {
    yield* reverse(lo, mid);
    yield* reverse(mid, hi);
    yield* reverse(lo, hi);
  }
  for (let start = 0; start < n; start += 8) yield* insert(a, start, Math.min(n, start + 8));
  for (let width = 8; width < n; width *= 2)
    for (let lo = 0; lo < n; lo += width * 2) {
      let mid = Math.min(lo + width, n),
        hi = Math.min(lo + 2 * width, n),
        i = lo;
      while (i < mid && mid < hi) {
        yield C(i, mid);
        if (a[i] <= a[mid]) {
          i++;
          continue;
        }
        let left = mid,
          right = hi;
        while (left < right) {
          const p = (left + right) >> 1;
          yield C(i, p);
          if (a[p] < a[i]) left = p + 1;
          else right = p;
        }
        const cut = left;
        yield* rotate(i, mid, cut);
        const taken = cut - mid;
        mid = cut;
        i += taken;
      }
    }
}
export const extraSpecialized = [
  {
    id: 'poplarSort',
    name: '팝라 정렬',
    en: 'Poplar-Inspired Heap Forest (educational binomial variant)',
    category: '힙·트리',
    avg: 'O(n log n)',
    space: 'O(n)',
    stable: false,
    fn: poplarForest,
  },
  {
    id: 'burstsort',
    name: '버스트 정렬',
    en: 'Burstsort (numeric-string trie adaptation)',
    category: '분포·기수',
    avg: 'O(n · d) 키 길이에 비례',
    space: 'O(n · d)',
    stable: true,
    fn: burstNumeric,
    maxSize: 2000,
  },
  {
    id: 'ips4o',
    name: 'IPS⁴o 표본 정렬',
    en: 'IPS4o-Inspired Sequential In-Place Samplesort (educational)',
    category: '분포·기수',
    avg: '분포에 따라 다름',
    space: 'O(log n) + 분할 표본',
    stable: false,
    fn: ips4oDemo,
    maxSize: 2000,
  },
  {
    id: 'blitsort',
    name: '블리트 정렬',
    en: 'Blitsort-Inspired Rotation Merge (educational)',
    category: '하이브리드',
    avg: '이 구현 최악 O(n² log n)',
    space: 'O(1) 추가 배열',
    stable: true,
    fn: blitSort,
    maxSize: 1500,
  },
];
