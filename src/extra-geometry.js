// Matrix and tree sorting families. All comparisons and mutations emit replayable SortLab events.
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
function gridShape(n) {
  let rows = Math.floor(Math.sqrt(n));
  while (rows > 1 && n % rows) rows--;
  return { rows: Math.max(1, rows), cols: Math.floor(n / Math.max(1, rows)) };
}
function* shearSort(a) {
  const n = a.length;
  if (n < 2) return;
  const { rows, cols } = gridShape(n);
  function* row(r, up) {
    for (let j = 1; j < cols; j++)
      for (let k = j; k > 0; k--) {
        const x = r * cols + k - 1,
          y = x + 1;
        yield C(x, y);
        if (a[x] > a[y] === up) yield* sw(a, x, y);
        else break;
      }
  }
  function* columns() {
    for (let col = 0; col < cols; col++)
      for (let j = 1; j < rows; j++)
        for (let k = j; k > 0; k--) {
          const x = (k - 1) * cols + col,
            y = k * cols + col;
          yield C(x, y);
          if (a[x] > a[y]) yield* sw(a, x, y);
          else break;
        }
  }
  for (let round = 0; round < Math.ceil(Math.log2(Math.max(rows, 2))) + 2; round++) {
    for (let r = 0; r < rows; r++) yield* row(r, r % 2 === 0);
    yield* columns();
  }
  for (let r = 0; r < rows; r++) yield* row(r, r % 2 === 0);
  for (let r = 1; r < rows; r += 2)
    for (let i = 0; i < Math.floor(cols / 2); i++)
      yield* sw(a, r * cols + i, (r + 1) * cols - 1 - i);
}
function* columnSortDemo(a) {
  const n = a.length;
  if (n < 2) return;
  const { rows, cols } = gridShape(n);
  for (let col = 0; col < cols; col++)
    for (let row = 1; row < rows; row++) {
      const value = a[row * cols + col];
      let j = row;
      while (j > 0) {
        const prev = (j - 1) * cols + col;
        yield C(prev, j * cols + col);
        if (a[prev] <= value) break;
        yield* wr(a, j * cols + col, a[prev]);
        j--;
      }
      yield* wr(a, j * cols + col, value);
    }
  const sources = Array.from({ length: cols }, (_, col) =>
      Array.from({ length: rows }, (_, row) => ({
        v: a[row * cols + col],
        original: row * cols + col,
      })),
    ),
    pos = Array(cols).fill(0);
  for (let out = 0; out < n; out++) {
    let best = -1;
    for (let col = 0; col < cols; col++) {
      if (pos[col] === rows) continue;
      if (best < 0) best = col;
      else {
        const x = sources[col][pos[col]],
          y = sources[best][pos[best]];
        yield C(x.original, y.original);
        if (x.v < y.v || (x.v === y.v && x.original < y.original)) best = col;
      }
    }
    yield* wr(a, out, sources[best][pos[best]++].v);
  }
}
function* loserTreeMerge(a) {
  const n = a.length;
  if (n < 2) return;
  const runWidth = 8,
    k = Math.ceil(n / runWidth);
  for (let lo = 0; lo < n; lo += runWidth)
    for (let i = lo + 1; i < Math.min(n, lo + runWidth); i++) {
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
  const runs = Array.from({ length: k }, (_, r) =>
      Array.from({ length: Math.min(runWidth, n - r * runWidth) }, (_, j) => ({
        v: a[r * runWidth + j],
        source: r * runWidth + j,
      })),
    ),
    pos = Array(k).fill(0),
    size = 2 ** Math.ceil(Math.log2(k)),
    winners = Array(size * 2).fill(-1),
    losers = Array(size * 2).fill(-1);
  for (let r = 0; r < k; r++) winners[size + r] = r;
  function* better(x, y) {
    if (x < 0) return y;
    if (y < 0) return x;
    if (pos[x] >= runs[x].length) return y;
    if (pos[y] >= runs[y].length) return x;
    const l = runs[x][pos[x]],
      r = runs[y][pos[y]];
    yield C(l.source, r.source);
    return l.v < r.v || (l.v === r.v && l.source < r.source) ? x : y;
  }
  function* update(node) {
    const x = winners[node * 2],
      y = winners[node * 2 + 1];
    winners[node] = yield* better(x, y);
    losers[node] = winners[node] === x ? y : x;
  }
  for (let node = size - 1; node > 0; node--) yield* update(node);
  for (let i = 0; i < n; i++) {
    const winner = winners[1];
    if (winner < 0) throw Error('Loser tree winner missing');
    yield* wr(a, i, runs[winner][pos[winner]++].v);
    let at = (size + winner) >> 1;
    winners[size + winner] = pos[winner] < runs[winner].length ? winner : -1;
    while (at > 0) {
      yield* update(at);
      at >>= 1;
    }
  }
}
function* pairingHeapSort(a) {
  let heap = null;
  function* meld(x, y) {
    if (!x) return y;
    if (!y) return x;
    yield C(x.index, y.index);
    if (x.v > y.v || (x.v === y.v && x.index > y.index)) [x, y] = [y, x];
    y.next = x.child;
    x.child = y;
    return x;
  }
  for (let i = 0; i < a.length; i++)
    heap = yield* meld(heap, { v: a[i], index: i, child: null, next: null });
  for (let out = 0; heap; out++) {
    yield* wr(a, out, heap.v);
    const pairs = [],
      children = [];
    let node = heap.child;
    while (node) {
      const next = node.next;
      node.next = null;
      children.push(node);
      node = next;
    }
    for (let i = 0; i < children.length; i += 2)
      pairs.push(yield* meld(children[i], children[i + 1] || null));
    heap = null;
    for (let i = pairs.length - 1; i >= 0; i--) heap = yield* meld(heap, pairs[i]);
  }
}
function* redBlackSort(a) {
  const RED = 1,
    BLACK = 0;
  let root = null;
  const color = (node) => (node ? node.color : BLACK);
  function* rotL(x) {
    const y = x.right;
    x.right = y.left;
    if (y.left) y.left.parent = x;
    y.parent = x.parent;
    if (!x.parent) root = y;
    else if (x === x.parent.left) x.parent.left = y;
    else x.parent.right = y;
    y.left = x;
    x.parent = y;
    yield P(x.index);
  }
  function* rotR(x) {
    const y = x.left;
    x.left = y.right;
    if (y.right) y.right.parent = x;
    y.parent = x.parent;
    if (!x.parent) root = y;
    else if (x === x.parent.left) x.parent.left = y;
    else x.parent.right = y;
    y.right = x;
    x.parent = y;
    yield P(x.index);
  }
  for (let i = 0; i < a.length; i++) {
    const v = a[i];
    let parent = null,
      at = root;
    while (at) {
      parent = at;
      yield C(i, at.index);
      if (v === at.v) {
        at.count++;
        break;
      }
      at = v < at.v ? at.left : at.right;
    }
    if (at) continue;
    let z = { v, index: i, color: RED, count: 1, parent, left: null, right: null };
    if (!parent) root = z;
    else if (v < parent.v) parent.left = z;
    else parent.right = z;
    while (z.parent && color(z.parent) === RED) {
      const grand = z.parent.parent;
      if (z.parent === grand.left) {
        const uncle = grand.right;
        if (color(uncle) === RED) {
          z.parent.color = BLACK;
          uncle.color = BLACK;
          grand.color = RED;
          z = grand;
        } else {
          if (z === z.parent.right) {
            z = z.parent;
            yield* rotL(z);
          }
          z.parent.color = BLACK;
          grand.color = RED;
          yield* rotR(grand);
        }
      } else {
        const uncle = grand.left;
        if (color(uncle) === RED) {
          z.parent.color = BLACK;
          uncle.color = BLACK;
          grand.color = RED;
          z = grand;
        } else {
          if (z === z.parent.left) {
            z = z.parent;
            yield* rotR(z);
          }
          z.parent.color = BLACK;
          grand.color = RED;
          yield* rotL(grand);
        }
      }
    }
    root.color = BLACK;
  }
  let out = 0;
  function* visit(node) {
    if (!node) return;
    yield* visit(node.left);
    for (let i = 0; i < node.count; i++) yield* wr(a, out++, node.v);
    yield* visit(node.right);
  }
  yield* visit(root);
}
function* treapSort(a) {
  let seed = 0x43522a12;
  const random = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return seed >>> 0;
  };
  function* rotateR(y) {
    const x = y.left;
    y.left = x.right;
    x.right = y;
    yield P(y.index);
    return x;
  }
  function* rotateL(x) {
    const y = x.right;
    x.right = y.left;
    y.left = x;
    yield P(x.index);
    return y;
  }
  function* insert(root, node) {
    if (!root) return node;
    yield C(node.index, root.index);
    if (node.v === root.v) {
      root.count++;
      return root;
    }
    if (node.v < root.v) {
      root.left = yield* insert(root.left, node);
      if (root.left.priority > root.priority) root = yield* rotateR(root);
    } else {
      root.right = yield* insert(root.right, node);
      if (root.right.priority > root.priority) root = yield* rotateL(root);
    }
    return root;
  }
  let root = null;
  for (let i = 0; i < a.length; i++)
    root = yield* insert(root, {
      v: a[i],
      index: i,
      priority: random(),
      count: 1,
      left: null,
      right: null,
    });
  let out = 0;
  function* inorder(node) {
    if (!node) return;
    yield* inorder(node.left);
    for (let i = 0; i < node.count; i++) yield* wr(a, out++, node.v);
    yield* inorder(node.right);
  }
  yield* inorder(root);
}
function* rankSort(a) {
  const source = a.slice(),
    n = a.length;
  for (let i = 0; i < n; i++) {
    let rank = 0;
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      yield C(i, j);
      if (source[j] < source[i] || (source[j] === source[i] && j < i)) rank++;
    }
    yield* wr(a, rank, source[i]);
  }
}
function* randomizedShell(a) {
  let seed = a.reduce((h, v) => (Math.imul(h, 1664525) + v + 1013904223) >>> 0, 0x45a129c9);
  const rnd = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return seed >>> 0;
  };
  for (let gap = Math.floor(a.length / 2); gap >= 1; gap = Math.floor(gap / 2)) {
    const residues = Array.from({ length: gap }, (_, i) => i);
    for (let i = gap - 1; i > 0; i--) {
      const j = rnd() % (i + 1);
      [residues[i], residues[j]] = [residues[j], residues[i]];
    }
    for (const offset of residues)
      for (let i = offset + gap; i < a.length; i += gap) {
        const v = a[i];
        let j = i;
        while (j >= offset + gap) {
          yield C(j - gap, j);
          if (a[j - gap] <= v) break;
          yield* wr(a, j, a[j - gap]);
          j -= gap;
        }
        yield* wr(a, j, v);
      }
  }
}
function* tagSort(a) {
  const source = a.slice(),
    indices = source.map((_, i) => i);
  function* sort(lo, hi) {
    if (hi - lo <= 1) return;
    const mid = (lo + hi) >> 1;
    yield* sort(lo, mid);
    yield* sort(mid, hi);
    const left = indices.slice(lo, mid),
      right = indices.slice(mid, hi);
    let i = 0,
      j = 0,
      k = lo;
    while (i < left.length && j < right.length) {
      const x = left[i],
        y = right[j];
      yield C(x, y);
      indices[k++] =
        source[x] < source[y] || (source[x] === source[y] && x < y) ? left[i++] : right[j++];
    }
    while (i < left.length) indices[k++] = left[i++];
    while (j < right.length) indices[k++] = right[j++];
  }
  yield* sort(0, indices.length);
  const n = a.length,
    position = Array.from({ length: n }, (_, i) => i),
    at = Array.from({ length: n }, (_, i) => i);
  for (let i = 0; i < n; i++) {
    const wanted = indices[i],
      j = position[wanted];
    if (i === j) continue;
    const displaced = at[i];
    yield* sw(a, i, j);
    at[i] = wanted;
    at[j] = displaced;
    position[wanted] = i;
    position[displaced] = j;
  }
}
function* stringRadixQuick(a) {
  if (a.length < 2) return;
  const min = Math.min(...a),
    offset = min < 0 ? -min : 0,
    max = Math.max(...a.map((v) => v + offset)),
    width = String(max).length,
    keys = a.map((v) => String(v + offset).padStart(width, '0'));
  const code = (i, d) => (d < keys[i].length ? keys[i].charCodeAt(d) : -1);
  function* swapKeys(i, j) {
    [keys[i], keys[j]] = [keys[j], keys[i]];
    yield* sw(a, i, j);
  }
  function* sort(lo, hi, d) {
    if (hi - lo <= 1) return;
    let lt = lo,
      gt = hi - 1,
      i = lo;
    const pivot = code(lo, d);
    yield P(lo);
    while (i <= gt) {
      yield C(i, lo);
      const char = code(i, d);
      if (char < pivot) yield* swapKeys(lt++, i++);
      else if (char > pivot) yield* swapKeys(i, gt--);
      else i++;
    }
    yield* sort(lo, lt, d);
    if (pivot >= 0) yield* sort(lt, gt + 1, d + 1);
    yield* sort(gt + 1, hi, d);
  }
  yield* sort(0, a.length, 0);
}
export const extraGeometry = [
  {
    id: 'shearSort',
    name: '시어 정렬',
    en: 'Shear Sort (sequential snake-grid)',
    category: '정렬 네트워크',
    avg: '순차 구현 최악 O(n² log n)',
    space: 'O(1)',
    stable: false,
    fn: shearSort,
    maxSize: 1024,
    grid: true,
  },
  {
    id: 'columnSort',
    name: '컬럼 정렬',
    en: 'Column-wise Sort and Merge (educational Columnsort adaptation)',
    category: '정렬 네트워크',
    avg: 'O(n²) 이 구현 상한',
    space: 'O(n)',
    stable: false,
    fn: columnSortDemo,
    maxSize: 1024,
    grid: true,
  },
  {
    id: 'loserTreeMerge',
    name: '루저 트리 병합 정렬',
    en: 'Loser Tree K-Way Merge Sort',
    category: '병합',
    avg: 'O(n log n)',
    space: 'O(n)',
    stable: true,
    fn: loserTreeMerge,
  },
  {
    id: 'pairingHeap',
    name: '페어링 힙 정렬',
    en: 'Pairing Heap Sort',
    category: '힙·트리',
    avg: '상각 O(n log n)',
    space: 'O(n)',
    stable: false,
    fn: pairingHeapSort,
  },
  {
    id: 'redBlackTree',
    name: '레드블랙 트리 정렬',
    en: 'Red-Black Tree Sort',
    category: '힙·트리',
    avg: 'O(n log n)',
    space: 'O(n)',
    stable: true,
    fn: redBlackSort,
  },
  {
    id: 'treap',
    name: '트립 정렬',
    en: 'Treap Sort',
    category: '힙·트리',
    avg: '기대 O(n log n)',
    space: 'O(n)',
    stable: true,
    fn: treapSort,
  },
  {
    id: 'rankSort',
    name: '랭크 정렬',
    en: 'Rank Sort (stable index ranking)',
    category: '이색·비효율',
    avg: 'O(n²)',
    space: 'O(n)',
    stable: true,
    fn: rankSort,
    maxSize: 1500,
  },
  {
    id: 'randomizedShell',
    name: '무작위 셸 정렬',
    en: 'Randomized Shell Sort (educational gap variant)',
    category: '삽입·간격',
    avg: '간격 수열에 따라 다름',
    space: 'O(n)',
    stable: false,
    fn: randomizedShell,
  },
  {
    id: 'tagSort',
    name: '태그 정렬',
    en: 'Tag Sort (stable indirect sort)',
    category: '하이브리드',
    avg: 'O(n log n)',
    space: 'O(n)',
    stable: true,
    fn: tagSort,
  },
  {
    id: 'stringRadixQuick',
    name: '문자열 3방향 기수 퀵 정렬',
    en: '3-Way String Radix Quick Sort (numeric-string adaptation)',
    category: '분포·기수',
    avg: '평균 O(n·d)',
    space: 'O(n·d)',
    stable: false,
    fn: stringRadixQuick,
    maxSize: 2048,
  },
];
