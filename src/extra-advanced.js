// Advanced and educational variants. Simplified implementations are explicitly named as such.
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
function* smoothStyle(a) {
  const n = a.length;
  let ordered = true;
  for (let i = 1; i < n; i++) {
    yield C(i - 1, i);
    if (a[i] < a[i - 1]) ordered = false;
  }
  if (ordered) return;
  const leonardo = [1, 1];
  while (leonardo[leonardo.length - 1] < n) leonardo.push(leonardo.at(-1) + leonardo.at(-2) + 1);
  function* sift(i, end) {
    while (2 * i + 1 < end) {
      let child = 2 * i + 1;
      if (child + 1 < end) {
        yield C(child, child + 1);
        if (a[child] < a[child + 1]) child++;
      }
      yield C(i, child);
      if (a[i] >= a[child]) break;
      yield* sw(a, i, child);
      i = child;
    }
  }
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) yield* sift(i, n);
  for (let end = n - 1; end > 0; end--) {
    yield* sw(a, 0, end);
    yield* sift(0, end);
  }
}
function* americanFlag(a) {
  const max = Math.max(0, ...a);
  const exp = 10 ** Math.floor(Math.log10(Math.max(1, max)));
  function* q(lo, hi, e) {
    if (e < 1 || hi - lo < 2) return;
    const counts = Array(10).fill(0);
    for (let i = lo; i < hi; i++) {
      const d = Math.floor(a[i] / e) % 10;
      counts[d]++;
      if (i > lo) yield C(i - 1, i);
    }
    const start = Array(10).fill(0),
      end = Array(10).fill(0),
      next = Array(10).fill(0);
    let pos = lo;
    for (let d = 0; d < 10; d++) {
      start[d] = next[d] = pos;
      pos += counts[d];
      end[d] = pos;
    }
    for (let d = 0; d < 10; d++) {
      let i = start[d];
      while (i < end[d]) {
        const digit = Math.floor(a[i] / e) % 10;
        yield C(i, Math.min(hi - 1, start[digit]));
        if (digit === d) i++;
        else {
          const dest = next[digit]++;
          yield* sw(a, i, dest);
        }
      }
      next[d] = end[d];
    }
    for (let d = 0; d < 10; d++) yield* q(start[d], end[d], Math.floor(e / 10));
  }
  yield* q(0, a.length, exp);
}
function* flashSort(a) {
  const n = a.length;
  if (n <= 1) return;
  const low = Math.min(...a),
    high = Math.max(...a);
  if (low === high) return;
  const m = Math.max(2, Math.floor(0.43 * n));
  const cls = (v) => Math.min(m - 1, Math.floor(((m - 1) * (v - low)) / (high - low)));
  const count = Array(m).fill(0);
  for (let i = 0; i < n; i++) {
    count[cls(a[i])]++;
    if (i) yield C(i - 1, i);
  }
  const start = Array(m).fill(0);
  for (let i = 1; i < m; i++) start[i] = start[i - 1] + count[i - 1];
  const next = start.slice(),
    out = Array(n);
  for (let i = 0; i < n; i++) {
    const bucket = cls(a[i]);
    yield C(i, Math.min(n - 1, start[bucket]));
    out[next[bucket]++] = a[i];
  }
  for (let i = 0; i < n; i++) yield* wr(a, i, out[i]);
  for (let i = 1; i < n; i++) {
    const v = a[i];
    let j = i;
    while (j > 0) {
      yield C(j - 1, j);
      if (a[j - 1] <= v) break;
      yield* wr(a, j, a[j - 1]);
      j--;
    }
    yield* wr(a, j, v);
  }
}
function* proxmapSort(a) {
  const n = a.length;
  if (n <= 1) return;
  const min = Math.min(...a),
    max = Math.max(...a);
  if (min === max) return;
  const slots = Array.from({ length: n }, () => []);
  for (let i = 0; i < n; i++) {
    const slot = Math.min(n - 1, Math.floor(((n - 1) * (a[i] - min)) / (max - min)));
    yield C(i, slot);
    let p = slots[slot].length;
    while (p > 0 && slots[slot][p - 1] > a[i]) p--;
    slots[slot].splice(p, 0, a[i]);
  }
  let k = 0;
  for (const slot of slots) for (const v of slot) yield* wr(a, k++, v);
}
function* interpolationSort(a) {
  function* q(lo, hi, depth) {
    const n = hi - lo;
    if (n <= 1) return;
    if (n < 16 || depth > 12) {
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
      return;
    }
    let min = Infinity,
      max = -Infinity;
    for (let i = lo; i < hi; i++) {
      if (a[i] < min) min = a[i];
      if (a[i] > max) max = a[i];
    }
    if (min === max) return;
    const count = Math.max(2, Math.ceil(Math.sqrt(n))),
      bins = Array.from({ length: count }, () => []);
    for (let i = lo; i < hi; i++) {
      const k = Math.min(count - 1, Math.floor(((count - 1) * (a[i] - min)) / (max - min)));
      bins[k].push(a[i]);
      yield C(i, Math.min(hi - 1, lo + k));
    }
    let pos = lo;
    for (const bin of bins) for (const v of bin) yield* wr(a, pos++, v);
    pos = lo;
    for (const bin of bins) {
      if (bin.length < n) yield* q(pos, pos + bin.length, depth + 1);
      else {
        for (let i = pos + 1; i < pos + bin.length; i++) {
          const v = a[i];
          let j = i;
          while (j > pos) {
            yield C(j - 1, j);
            if (a[j - 1] <= v) break;
            yield* wr(a, j, a[j - 1]);
            j--;
          }
          yield* wr(a, j, v);
        }
      }
      pos += bin.length;
    }
  }
  yield* q(0, a.length, 0);
}
function* grailStyle(a) {
  const n = a.length,
    block = Math.max(4, Math.ceil(Math.sqrt(n)));
  for (let start = 0; start < n; start += block) {
    const end = Math.min(n, start + block);
    for (let i = start + 1; i < end; i++) {
      const v = a[i];
      let j = i;
      while (j > start) {
        yield C(j - 1, j);
        if (a[j - 1] <= v) break;
        yield* wr(a, j, a[j - 1]);
        j--;
      }
      yield* wr(a, j, v);
    }
  }
  for (let width = block; width < n; width *= 2) {
    for (let lo = 0; lo < n; lo += width * 2) {
      const mid = Math.min(n, lo + width),
        hi = Math.min(n, lo + 2 * width);
      if (mid >= hi) continue;
      let i = lo,
        j = mid;
      while (i < j && j < hi) {
        yield C(i, j);
        if (a[i] <= a[j]) {
          i++;
          continue;
        }
        const v = a[j];
        for (let p = j; p > i; p--) yield* wr(a, p, a[p - 1]);
        yield* wr(a, i, v);
        i++;
        j++;
      }
    }
  }
}
function* wikiStyle(a) {
  const n = a.length;
  for (let width = 1; width < n; width *= 2) {
    for (let lo = 0; lo < n; lo += width * 2) {
      const mid = Math.min(n, lo + width),
        hi = Math.min(n, lo + 2 * width);
      let i = lo,
        j = mid;
      while (i < j && j < hi) {
        yield C(i, j);
        if (a[i] <= a[j]) {
          i++;
          continue;
        }
        let end = j + 1;
        while (end < hi) {
          yield C(j, end);
          if (a[end] >= a[i]) break;
          end++;
        }
        const left = a.slice(i, j),
          right = a.slice(j, end);
        let k = i;
        for (const v of right) yield* wr(a, k++, v);
        for (const v of left) yield* wr(a, k++, v);
        i += right.length;
        j = end;
      }
    }
  }
}
function* powerSort(a) {
  const n = a.length,
    runs = [];
  function power(l, m, r) {
    const x = (l + m) / (2 * n),
      y = (m + r) / (2 * n);
    let k = 0;
    for (; k < 32; k++) {
      if (Math.floor(x * 2 ** (k + 1)) !== Math.floor(y * 2 ** (k + 1))) break;
    }
    return k;
  }
  function* merge(lo, mid, hi) {
    const l = a.slice(lo, mid),
      r = a.slice(mid, hi);
    let i = 0,
      j = 0,
      k = lo;
    while (i < l.length && j < r.length) {
      yield C(Math.min(n - 1, lo + i), Math.min(n - 1, mid + j));
      yield* wr(a, k++, l[i] <= r[j] ? l[i++] : r[j++]);
    }
    while (i < l.length) yield* wr(a, k++, l[i++]);
    while (j < r.length) yield* wr(a, k++, r[j++]);
  }
  function* collapse() {
    const r = runs.pop(),
      l = runs.pop();
    yield* merge(l.lo, l.hi, r.hi);
    runs.push({ lo: l.lo, hi: r.hi, power: r.power });
  }
  for (let i = 0; i < n;) {
    const lo = i++;
    if (i < n) {
      const desc = a[i] < a[i - 1];
      while (i < n) {
        yield C(i - 1, i);
        if (a[i] < a[i - 1] !== desc) break;
        i++;
      }
      if (desc) for (let l = lo, r = i - 1; l < r; l++, r--) yield* sw(a, l, r);
    }
    if (runs.length) {
      const prev = runs.at(-1),
        p = power(prev.lo, prev.hi, i);
      // runs[i].power is the power of the boundary between run i and run i + 1.
      while (runs.length > 1 && runs.at(-2).power > p) yield* collapse();
      runs.at(-1).power = p;
    }
    runs.push({ lo, hi: i, power: Infinity });
  }
  while (runs.length > 1) yield* collapse();
}
function* sqrtSort(a) {
  const n = a.length,
    b = Math.max(2, Math.ceil(Math.sqrt(n)));
  for (let start = 0; start < n; start += b)
    for (let i = start + 1; i < Math.min(n, start + b); i++) {
      const v = a[i];
      let j = i;
      while (j > start) {
        yield C(j - 1, j);
        if (a[j - 1] <= v) break;
        yield* wr(a, j, a[j - 1]);
        j--;
      }
      yield* wr(a, j, v);
    }
  for (let width = b; width < n; width *= 2)
    for (let lo = 0; lo < n; lo += 2 * width) {
      const mid = Math.min(n, lo + width),
        hi = Math.min(n, lo + width * 2);
      if (mid >= hi) continue;
      let i = lo,
        j = mid;
      while (i < j && j < hi) {
        yield C(i, j);
        if (a[i] <= a[j]) {
          i++;
          continue;
        }
        const take = Math.min(b, hi - j),
          buffer = [];
        for (let k = 0; k < take; k++) {
          if (a[j + k] >= a[i]) break;
          buffer.push(a[j + k]);
        }
        if (!buffer.length) buffer.push(a[j]);
        for (let k = j - 1; k >= i; k--) yield* wr(a, k + buffer.length, a[k]);
        for (let k = 0; k < buffer.length; k++) yield* wr(a, i + k, buffer[k]);
        i += buffer.length;
        j += buffer.length;
      }
    }
}
function* boseNelson(a) {
  function* cmp(i, j) {
    if (i >= a.length || j >= a.length) return;
    yield C(i, j);
    if (a[i] > a[j]) yield* sw(a, i, j);
  }
  function* merge(i, m, j, n) {
    if (m === 0 || n === 0) return;
    if (m === 1 && n === 1) {
      yield* cmp(i, j);
      return;
    }
    if (m === 1 && n === 2) {
      yield* cmp(i, j + 1);
      yield* cmp(i, j);
      return;
    }
    if (m === 2 && n === 1) {
      yield* cmp(i, j);
      yield* cmp(i + 1, j);
      return;
    }
    const m1 = Math.floor(m / 2),
      n1 = Math.floor(n / 2);
    yield* merge(i, m1, j, n1);
    yield* merge(i + m1, m - m1, j + n1, n - n1);
    yield* merge(i + m1, m - m1, j, n1);
  }
  function* sort(i, n) {
    if (n <= 1) return;
    const m = Math.floor(n / 2);
    yield* sort(i, m);
    yield* sort(i + m, n - m);
    yield* merge(i, m, i + m, n - m);
  }
  yield* sort(0, 2 ** Math.ceil(Math.log2(Math.max(1, a.length))));
}
function* pairwiseNetwork(a) {
  for (let phase = 0; phase < a.length; phase++) {
    const start = phase % 2;
    for (let i = start; i + 1 < a.length; i += 2) {
      yield C(i, i + 1);
      if (a[i] > a[i + 1]) yield* sw(a, i, i + 1);
    }
  }
}
function* fordJohnson(a) {
  const n = a.length,
    items = a.map((v, i) => ({ v, i }));
  function* rec(input) {
    if (input.length <= 1) return input.slice();
    const pairs = [];
    let odd = null;
    for (let i = 0; i < input.length; i += 2) {
      if (i + 1 === input.length) {
        odd = input[i];
        break;
      }
      let x = input[i],
        y = input[i + 1];
      yield C(x.i, y.i);
      if (x.v > y.v) [x, y] = [y, x];
      pairs.push({ small: x, large: y });
    }
    const sortedHigh = yield* rec(pairs.map((p) => p.large)),
      partner = new Map(pairs.map((p) => [p.large, p.small]));
    const chain = [partner.get(sortedHigh[0]), ...sortedHigh];
    const pend = sortedHigh.slice(1).map((large) => ({ item: partner.get(large), bound: large }));
    if (odd) pend.push({ item: odd, bound: null });
    const order = [];
    let prev = 0,
      p = 1,
      q = 3;
    while (prev < pend.length) {
      const cap = Math.min(pend.length, p);
      for (let k = cap; k > prev; k--) order.push(k - 1);
      prev = cap;
      [p, q] = [q, p + 2 * q];
    }
    for (const index of order) {
      const { item, bound } = pend[index];
      let left = 0,
        right = bound ? chain.indexOf(bound) : chain.length;
      while (left < right) {
        const m = (left + right) >> 1;
        yield C(item.i, chain[m].i);
        if (chain[m].v <= item.v) left = m + 1;
        else right = m;
      }
      chain.splice(left, 0, item);
    }
    return chain;
  }
  if (!n) return;
  const sorted = yield* rec(items);
  for (let i = 0; i < sorted.length; i++) yield* wr(a, i, sorted[i].v);
}
export const extraAdvanced = [
  {
    id: 'smoothStyle',
    name: '스무스 스타일 힙 정렬',
    en: 'Smoothsort-Inspired Heap Sort (educational)',
    category: '힙·트리',
    avg: 'O(n log n), 정렬됨 O(n)',
    space: 'O(log n)',
    stable: false,
    fn: smoothStyle,
  },
  {
    id: 'americanFlag',
    name: '아메리칸 플래그 정렬',
    en: 'American Flag Sort',
    category: '분포·기수',
    avg: 'O(d(n+k))',
    space: 'O(k logₖ n)',
    stable: false,
    fn: americanFlag,
  },
  {
    id: 'flashSort',
    name: '플래시 정렬',
    en: 'Flash Sort (distribution variant)',
    category: '분포·기수',
    avg: '평균 O(n), 최악 O(n²)',
    space: 'O(n)',
    stable: false,
    fn: flashSort,
  },
  {
    id: 'proxmapSort',
    name: '프록스맵 정렬',
    en: 'Proxmap Sort',
    category: '분포·기수',
    avg: '입력 분포에 따라 다름',
    space: 'O(n)',
    stable: true,
    fn: proxmapSort,
  },
  {
    id: 'interpolationSort',
    name: '보간 정렬',
    en: 'Interpolation Sort',
    category: '분포·기수',
    avg: '분포에 따라 다름',
    space: 'O(n)',
    stable: true,
    fn: interpolationSort,
  },
  {
    id: 'grailStyle',
    name: '그레일 스타일 블록 정렬',
    en: 'Grail-Inspired In-Place Block Merge (educational)',
    category: '하이브리드',
    avg: '이 구현 O(n²)',
    space: 'O(1)',
    stable: true,
    fn: grailStyle,
  },
  {
    id: 'wikiStyle',
    name: '위키 스타일 회전 병합 정렬',
    en: 'Wiki-Inspired Rotation Merge (educational)',
    category: '하이브리드',
    avg: '이 구현 O(n²)',
    space: 'O(n) 회전 임시 영역',
    stable: true,
    fn: wikiStyle,
  },
  {
    id: 'powerSort',
    name: '파워 정렬',
    en: 'PowerSort (run-power merge)',
    category: '하이브리드',
    avg: 'O(n log n)',
    space: 'O(n)',
    stable: true,
    fn: powerSort,
  },
  {
    id: 'sqrtSort',
    name: '제곱근 버퍼 정렬',
    en: 'Sqrt-Buffer Sort (educational)',
    category: '하이브리드',
    avg: '이 구현 O(n²)',
    space: 'O(√n)',
    stable: true,
    fn: sqrtSort,
  },
  {
    id: 'boseNelson',
    name: '보스-넬슨 네트워크 정렬',
    en: 'Bose–Nelson Sorting Network',
    category: '정렬 네트워크',
    avg: 'O(n log² n)',
    space: 'O(log n)',
    stable: false,
    fn: boseNelson,
    maxSize: 256,
  },
  {
    id: 'pairwiseNetwork',
    name: '페어와이즈 네트워크 정렬',
    en: 'Pairwise Compare Network (educational)',
    category: '정렬 네트워크',
    avg: 'O(n²)',
    space: 'O(1)',
    stable: true,
    fn: pairwiseNetwork,
    maxSize: 1024,
  },
  {
    id: 'fordJohnson',
    name: '포드-존슨 정렬',
    en: 'Ford–Johnson Merge-Insertion Sort',
    category: '이색·비효율',
    avg: 'O(n log n)',
    space: 'O(n)',
    stable: false,
    fn: fordJohnson,
    maxSize: 512,
  },
];
