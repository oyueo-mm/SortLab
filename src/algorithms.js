import { extraClassic } from './extra-classic.js';
import { extraAdvanced } from './extra-advanced.js';
import { extraFrontier } from './extra-frontier.js';
import { extraModern } from './extra-modern.js';
import { extraSpecialized } from './extra-specialized.js';
import { extraExperimental } from './extra-experimental.js';
import { advancedRefinements } from './refined-core.js';
import { extraGeometry } from './extra-geometry.js';
import { extraRandomExperiments } from './extra-random-experiments.js';
/**
 * All algorithms are generators of replayable events. Their own private array is
 * the source of truth; the renderer applies swap/write events to its own copy.
 * {t:'c',i,j} compare, {t:'s',i,j} swap, {t:'w',i,v} write,
 * {t:'p',i} pivot, {t:'r',i,j} range.
 */
const C = (i, j) => ({ t: 'c', i, j });
const S = (i, j) => ({ t: 's', i, j });
const W = (i, v) => ({ t: 'w', i, v });
const P = (i) => ({ t: 'p', i });
const R = (i, j) => ({ t: 'r', i, j });

function* swap(a, i, j) {
  if (i === j) return;
  [a[i], a[j]] = [a[j], a[i]];
  yield S(i, j);
}
function* write(a, i, v) {
  a[i] = v;
  yield W(i, v);
}

function* bubble(a) {
  for (let end = a.length - 1; end > 0; end--) {
    let dirty = false;
    for (let j = 0; j < end; j++) {
      yield C(j, j + 1);
      if (a[j] > a[j + 1]) {
        yield* swap(a, j, j + 1);
        dirty = true;
      }
    }
    if (!dirty) break;
  }
}
function* selection(a) {
  for (let i = 0; i < a.length - 1; i++) {
    let min = i;
    for (let j = i + 1; j < a.length; j++) {
      yield C(min, j);
      if (a[j] < a[min]) min = j;
    }
    yield* swap(a, i, min);
  }
}
function* insertion(a) {
  for (let i = 1; i < a.length; i++) {
    const value = a[i];
    let j = i - 1;
    while (j >= 0) {
      yield C(j, j + 1);
      if (a[j] <= value) break;
      yield* write(a, j + 1, a[j]);
      j--;
    }
    yield* write(a, j + 1, value);
  }
}
function* binaryInsertion(a) {
  for (let i = 1; i < a.length; i++) {
    const val = a[i];
    let lo = 0,
      hi = i;
    while (lo < hi) {
      const m = (lo + hi) >>> 1;
      yield C(m, i);
      if (a[m] <= val) lo = m + 1;
      else hi = m;
    }
    for (let j = i; j > lo; j--) yield* write(a, j, a[j - 1]);
    yield* write(a, lo, val);
  }
}
function* cocktail(a) {
  let start = 0,
    end = a.length - 1,
    dirty = true;
  while (dirty && start < end) {
    dirty = false;
    for (let i = start; i < end; i++) {
      yield C(i, i + 1);
      if (a[i] > a[i + 1]) {
        yield* swap(a, i, i + 1);
        dirty = true;
      }
    }
    if (!dirty) break;
    end--;
    dirty = false;
    for (let i = end; i > start; i--) {
      yield C(i - 1, i);
      if (a[i - 1] > a[i]) {
        yield* swap(a, i - 1, i);
        dirty = true;
      }
    }
    start++;
  }
}
function* comb(a) {
  let gap = a.length,
    dirty = true;
  while (gap > 1 || dirty) {
    gap = Math.max(1, Math.floor(gap / 1.3));
    dirty = false;
    for (let i = 0; i + gap < a.length; i++) {
      yield C(i, i + gap);
      if (a[i] > a[i + gap]) {
        yield* swap(a, i, i + gap);
        dirty = true;
      }
    }
  }
}
function* gnome(a) {
  let i = 1;
  while (i < a.length) {
    yield C(i - 1, i);
    if (a[i - 1] <= a[i]) i++;
    else {
      yield* swap(a, i - 1, i);
      i = Math.max(1, i - 1);
    }
  }
}
function* oddEven(a) {
  let dirty = true;
  while (dirty) {
    dirty = false;
    for (let parity = 1; parity >= 0; parity--)
      for (let i = parity; i + 1 < a.length; i += 2) {
        yield C(i, i + 1);
        if (a[i] > a[i + 1]) {
          yield* swap(a, i, i + 1);
          dirty = true;
        }
      }
  }
}
function* shell(a) {
  for (let gap = Math.floor(a.length / 2); gap > 0; gap = Math.floor(gap / 2))
    for (let i = gap; i < a.length; i++) {
      const v = a[i];
      let j = i;
      while (j >= gap) {
        yield C(j - gap, j);
        if (a[j - gap] <= v) break;
        yield* write(a, j, a[j - gap]);
        j -= gap;
      }
      yield* write(a, j, v);
    }
}
function* quickLomuto(a) {
  function* sort(lo, hi) {
    if (lo >= hi) return;
    const pivot = a[hi];
    yield P(hi);
    let i = lo;
    for (let j = lo; j < hi; j++) {
      yield C(j, hi);
      if (a[j] <= pivot) {
        yield* swap(a, i, j);
        i++;
      }
    }
    yield* swap(a, i, hi);
    yield* sort(lo, i - 1);
    yield* sort(i + 1, hi);
  }
  yield* sort(0, a.length - 1);
}
function* quickHoare(a) {
  function* sort(lo, hi) {
    if (lo >= hi) return;
    const m = (lo + hi) >> 1,
      pivot = a[m];
    yield P(m);
    let i = lo - 1,
      j = hi + 1;
    while (true) {
      do {
        i++;
        yield C(i, m);
      } while (a[i] < pivot);
      do {
        j--;
        yield C(j, m);
      } while (a[j] > pivot);
      if (i >= j) break;
      yield* swap(a, i, j);
    }
    yield* sort(lo, j);
    yield* sort(j + 1, hi);
  }
  yield* sort(0, a.length - 1);
}
function* heap(a) {
  function* sift(root, end) {
    while (2 * root + 1 <= end) {
      let child = 2 * root + 1;
      if (child + 1 <= end) {
        yield C(child, child + 1);
        if (a[child] < a[child + 1]) child++;
      }
      yield C(root, child);
      if (a[root] >= a[child]) return;
      yield* swap(a, root, child);
      root = child;
    }
  }
  for (let i = Math.floor(a.length / 2) - 1; i >= 0; i--) yield* sift(i, a.length - 1);
  for (let end = a.length - 1; end > 0; end--) {
    yield* swap(a, 0, end);
    yield* sift(0, end - 1);
  }
}
function* mergeSort(a) {
  function* merge(lo, mid, hi) {
    const left = a.slice(lo, mid),
      right = a.slice(mid, hi);
    let i = 0,
      j = 0,
      k = lo;
    while (i < left.length && j < right.length) {
      yield C(lo + i, mid + j);
      if (left[i] <= right[j]) yield* write(a, k++, left[i++]);
      else yield* write(a, k++, right[j++]);
    }
    while (i < left.length) yield* write(a, k++, left[i++]);
    while (j < right.length) yield* write(a, k++, right[j++]);
  }
  function* sort(lo, hi) {
    if (hi - lo <= 1) return;
    const mid = (lo + hi) >> 1;
    yield* sort(lo, mid);
    yield* sort(mid, hi);
    yield R(lo, hi - 1);
    yield* merge(lo, mid, hi);
  }
  yield* sort(0, a.length);
}
function* tree(a) {
  let root = null;
  for (let i = 0; i < a.length; i++) {
    const node = { value: a[i], index: i, count: 1, left: null, right: null };
    if (!root) {
      root = node;
      continue;
    }
    let at = root;
    while (true) {
      yield C(i, at.index);
      if (node.value === at.value) {
        at.count++;
        break;
      }
      const side = node.value < at.value ? 'left' : 'right';
      if (!at[side]) {
        at[side] = node;
        break;
      }
      at = at[side];
    }
  }
  // An explicit stack: a sorted input makes the tree as deep as the array is long.
  const stack = [];
  let node = root;
  let k = 0;
  while (node || stack.length) {
    while (node) {
      stack.push(node);
      node = node.left;
    }
    node = stack.pop();
    for (let copy = 0; copy < node.count; copy++) yield* write(a, k++, node.value);
    node = node.right;
  }
}
function* cycle(a) {
  for (let start = 0; start < a.length - 1; start++) {
    let item = a[start],
      pos = start;
    for (let i = start + 1; i < a.length; i++) {
      yield C(start, i);
      if (a[i] < item) pos++;
    }
    if (pos === start) continue;
    while (item === a[pos]) pos++;
    let temp = a[pos];
    yield* write(a, pos, item);
    item = temp;
    while (pos !== start) {
      pos = start;
      for (let i = start + 1; i < a.length; i++) {
        yield C(start, i);
        if (a[i] < item) pos++;
      }
      while (item === a[pos]) pos++;
      temp = a[pos];
      yield* write(a, pos, item);
      item = temp;
    }
  }
}
function* pancake(a) {
  function* flip(k) {
    for (let i = 0; i < (k + 1) / 2; i++) yield* swap(a, i, k - i);
  }
  for (let size = a.length; size > 1; size--) {
    let max = 0;
    for (let i = 1; i < size; i++) {
      yield C(max, i);
      if (a[i] > a[max]) max = i;
    }
    if (max === size - 1) continue;
    if (max !== 0) yield* flip(max);
    yield* flip(size - 1);
  }
}
function* counting(a) {
  const min = Math.min(...a),
    max = Math.max(...a),
    counts = Array(max - min + 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    counts[a[i] - min]++;
    if (i > 0) yield C(i - 1, i);
  }
  let k = 0;
  for (let i = 0; i < counts.length; i++)
    for (let j = 0; j < counts[i]; j++) yield* write(a, k++, i + min);
}
function* radixLsd(a) {
  const max = Math.max(...a),
    base = 10;
  for (let exp = 1; Math.floor(max / exp) > 0; exp *= base) {
    const bins = Array.from({ length: base }, () => []);
    for (let i = 0; i < a.length; i++) {
      bins[Math.floor(a[i] / exp) % base].push(a[i]);
      if (i > 0) yield C(i - 1, i);
    }
    let k = 0;
    for (const bin of bins) for (const v of bin) yield* write(a, k++, v);
  }
}
function* radixMsd(a) {
  function* sort(lo, hi, exp) {
    if (exp < 1 || hi - lo <= 1) return;
    const bins = Array.from({ length: 10 }, () => []);
    for (let i = lo; i < hi; i++) {
      bins[Math.floor(a[i] / exp) % 10].push(a[i]);
      yield C(i, lo);
    }
    let at = lo;
    for (const bin of bins) {
      const start = at;
      for (const v of bin) yield* write(a, at++, v);
      yield* sort(start, at, Math.floor(exp / 10));
    }
  }
  const exp = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, ...a))));
  yield* sort(0, a.length, exp);
}
function* bucket(a) {
  const count = Math.max(2, Math.floor(Math.sqrt(a.length)));
  const max = Math.max(...a),
    min = Math.min(...a),
    bins = Array.from({ length: count }, () => []);
  for (let i = 0; i < a.length; i++) {
    const b = Math.min(count - 1, Math.floor(((a[i] - min) / (max - min + 1)) * count));
    bins[b].push(a[i]);
    yield C(i, Math.min(a.length - 1, b));
  }
  let k = 0;
  for (const bin of bins) {
    for (let i = 1; i < bin.length; i++) {
      const v = bin[i];
      let j = i;
      while (j > 0 && bin[j - 1] > v) {
        bin[j] = bin[j - 1];
        j--;
      }
      bin[j] = v;
    }
    for (const v of bin) yield* write(a, k++, v);
  }
}
function* pigeonhole(a) {
  const min = Math.min(...a),
    max = Math.max(...a),
    holes = Array.from({ length: max - min + 1 }, () => []);
  for (let i = 0; i < a.length; i++) {
    holes[a[i] - min].push(a[i]);
    yield C(i, 0);
  }
  let k = 0;
  for (const hole of holes) for (const v of hole) yield* write(a, k++, v);
}
function* timsort(a) {
  const minRun = (n) => {
    let r = 0;
    while (n >= 64) {
      r |= n & 1;
      n >>= 1;
    }
    return n + r;
  };
  const MIN = minRun(a.length);
  const stack = [];
  function* mergeRuns(left, right) {
    const temp = a.slice(left.lo, right.hi);
    let i = 0,
      j = left.hi - left.lo,
      k = left.lo;
    const mid = j;
    while (i < mid && j < temp.length) {
      yield C(left.lo + i, left.lo + j);
      if (temp[i] <= temp[j]) yield* write(a, k++, temp[i++]);
      else yield* write(a, k++, temp[j++]);
    }
    while (i < mid) yield* write(a, k++, temp[i++]);
    while (j < temp.length) yield* write(a, k++, temp[j++]);
    return { lo: left.lo, hi: right.hi };
  }
  function* combineAt(i) {
    const merged = yield* mergeRuns(stack[i], stack[i + 1]);
    stack.splice(i, 2, merged);
  }
  function* collapse() {
    while (stack.length > 1) {
      const n = stack.length;
      if (
        n >= 3 &&
        stack[n - 3].hi - stack[n - 3].lo <=
          stack[n - 2].hi - stack[n - 2].lo + (stack[n - 1].hi - stack[n - 1].lo)
      )
        yield* combineAt(
          n >= 4 && stack[n - 4].hi - stack[n - 4].lo < stack[n - 1].hi - stack[n - 1].lo
            ? n - 3
            : n - 2,
        );
      else if (stack[n - 2].hi - stack[n - 2].lo <= stack[n - 1].hi - stack[n - 1].lo)
        yield* combineAt(n - 2);
      else break;
    }
  }
  let i = 0;
  while (i < a.length) {
    const start = i++;
    if (i < a.length) {
      const descending = a[i] < a[i - 1];
      while (i < a.length) {
        yield C(i - 1, i);
        if (a[i] < a[i - 1] !== descending) break;
        i++;
      }
      if (descending) {
        for (let l = start, r = i - 1; l < r; l++, r--) yield* swap(a, l, r);
      }
    }
    const hi = Math.min(a.length, Math.max(i, start + MIN));
    for (let j = i; j < hi; j++) {
      const v = a[j];
      let k = j;
      while (k > start) {
        yield C(k - 1, k);
        if (a[k - 1] <= v) break;
        yield* write(a, k, a[k - 1]);
        k--;
      }
      yield* write(a, k, v);
    }
    stack.push({ lo: start, hi });
    i = hi;
    yield* collapse();
  }
  while (stack.length > 1) yield* combineAt(stack.length - 2);
}
function* introsort(a) {
  function* heapRange(lo, hi) {
    const n = hi - lo;
    function* sift(root, end) {
      while (root * 2 + 1 <= end) {
        let child = root * 2 + 1;
        if (child + 1 <= end) {
          yield C(lo + child, lo + child + 1);
          if (a[lo + child] < a[lo + child + 1]) child++;
        }
        yield C(lo + root, lo + child);
        if (a[lo + root] >= a[lo + child]) break;
        yield* swap(a, lo + root, lo + child);
        root = child;
      }
    }
    for (let i = Math.floor(n / 2) - 1; i >= 0; i--) yield* sift(i, n - 1);
    for (let end = n - 1; end > 0; end--) {
      yield* swap(a, lo, lo + end);
      yield* sift(0, end - 1);
    }
  }
  function* sort(lo, hi, depth) {
    if (hi - lo <= 1) return;
    if (depth === 0) {
      yield* heapRange(lo, hi);
      return;
    }
    if (hi - lo <= 16) {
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
      return;
    }
    const pivot = a[(lo + hi) >> 1];
    let i = lo,
      j = hi - 1;
    yield P((lo + hi) >> 1);
    while (i <= j) {
      while (a[i] < pivot) {
        yield C(i, (lo + hi) >> 1);
        i++;
      }
      while (a[j] > pivot) {
        yield C(j, (lo + hi) >> 1);
        j--;
      }
      if (i <= j) {
        yield* swap(a, i, j);
        i++;
        j--;
      }
    }
    if (lo < i) yield* sort(lo, i, depth - 1);
    if (i < hi) yield* sort(i, hi, depth - 1);
  }
  yield* sort(0, a.length, Math.floor(2 * Math.log2(Math.max(2, a.length))));
}
function* dualPivotQuick(a) {
  function* sort(l, r) {
    if (l >= r) return;
    yield C(l, r);
    if (a[l] > a[r]) yield* swap(a, l, r);
    let p = a[l],
      q = a[r],
      lt = l + 1,
      gt = r - 1,
      k = lt;
    yield P(l);
    while (k <= gt) {
      yield C(k, l);
      if (a[k] < p) {
        yield* swap(a, k, lt);
        lt++;
      } else {
        yield C(k, r);
        if (a[k] >= q) {
          while (a[gt] > q && k < gt) {
            yield C(gt, r);
            gt--;
          }
          yield* swap(a, k, gt);
          gt--;
          yield C(k, l);
          if (a[k] < p) {
            yield* swap(a, k, lt);
            lt++;
          }
        }
      }
      k++;
    }
    lt--;
    gt++;
    yield* swap(a, l, lt);
    yield* swap(a, r, gt);
    yield* sort(l, lt - 1);
    if (p < q) yield* sort(lt + 1, gt - 1);
    yield* sort(gt + 1, r);
  }
  yield* sort(0, a.length - 1);
}
function* bottomUpMerge(a) {
  for (let size = 1; size < a.length; size *= 2)
    for (let lo = 0; lo < a.length; lo += size * 2) {
      const mid = Math.min(a.length, lo + size),
        hi = Math.min(a.length, lo + 2 * size),
        left = a.slice(lo, mid),
        right = a.slice(mid, hi);
      let i = 0,
        j = 0,
        k = lo;
      while (i < left.length && j < right.length) {
        yield C(lo + i, mid + j);
        if (left[i] <= right[j]) yield* write(a, k++, left[i++]);
        else yield* write(a, k++, right[j++]);
      }
      while (i < left.length) yield* write(a, k++, left[i++]);
      while (j < right.length) yield* write(a, k++, right[j++]);
    }
}
function* bitonic(a) {
  function* merge(lo, n, up) {
    if (n <= 1) return;
    const m = n >> 1;
    for (let i = lo; i < lo + m; i++) {
      yield C(i, i + m);
      if (a[i] > a[i + m] === up) yield* swap(a, i, i + m);
    }
    yield* merge(lo, m, up);
    yield* merge(lo + m, m, up);
  }
  function* sort(lo, n, up) {
    if (n <= 1) return;
    const m = n >> 1;
    yield* sort(lo, m, true);
    yield* sort(lo + m, m, false);
    yield* merge(lo, n, up);
  }
  yield* sort(0, a.length, true);
}
function* stooge(a) {
  function* sort(lo, hi) {
    if (lo >= hi) return;
    yield C(lo, hi);
    if (a[lo] > a[hi]) yield* swap(a, lo, hi);
    if (hi - lo + 1 > 2) {
      const t = Math.floor((hi - lo + 1) / 3);
      yield* sort(lo, hi - t);
      yield* sort(lo + t, hi);
      yield* sort(lo, hi - t);
    }
  }
  yield* sort(0, a.length - 1);
}
function* bogo(a) {
  let state = a.reduce((s, v, i) => (s * 31 + v + i) >>> 0, 1234567) >>> 0 || 1234567;
  const rand = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
  const sorted = function* () {
    for (let i = 1; i < a.length; i++) {
      yield C(i - 1, i);
      if (a[i - 1] > a[i]) return false;
    }
    return true;
  };
  for (let attempts = 0; attempts < 150000; attempts++) {
    if (yield* sorted()) return;
    for (let i = a.length - 1; i > 0; i--) yield* swap(a, i, Math.floor(rand() * (i + 1)));
  }
  throw new Error('보고 정렬의 최대 시도 횟수를 초과했습니다.');
}
function* strand(a) {
  const remaining = a.slice();
  const output = [];
  while (remaining.length) {
    const strand = [remaining.shift()];
    for (let i = 0; i < remaining.length;) {
      yield C(Math.min(a.length - 1, i), Math.min(a.length - 1, strand.length - 1));
      if (remaining[i] >= strand[strand.length - 1]) strand.push(remaining.splice(i, 1)[0]);
      else i++;
    }
    const merged = [];
    let i = 0,
      j = 0;
    while (i < output.length && j < strand.length) {
      yield C(Math.min(a.length - 1, i), Math.min(a.length - 1, j));
      merged.push(output[i] <= strand[j] ? output[i++] : strand[j++]);
    }
    while (i < output.length) merged.push(output[i++]);
    while (j < strand.length) merged.push(strand[j++]);
    output.splice(0, output.length, ...merged);
    for (let k = 0; k < output.length; k++) yield* write(a, k, output[k]);
  }
}
function* bead(a) {
  const max = Math.max(...a);
  const counts = Array.from({ length: max }, (_, col) => a.filter((v) => v > col).length);
  const sorted = Array.from(
    { length: a.length },
    (_, row) => counts.filter((v) => v > a.length - row - 1).length,
  );
  for (let i = 0; i < sorted.length; i++) {
    if (i) yield C(i - 1, i);
    yield* write(a, i, sorted[i]);
  }
}

// Additional real sorts; each yields the same reversible events as the original catalog.
function* exchangeSort(a) {
  for (let i = 0; i < a.length - 1; i++)
    for (let j = i + 1; j < a.length; j++) {
      yield C(i, j);
      if (a[i] > a[j]) yield* swap(a, i, j);
    }
}
function* doubleSelection(a) {
  for (let lo = 0, hi = a.length - 1; lo < hi; lo++, hi--) {
    let min = lo,
      max = lo;
    for (let i = lo + 1; i <= hi; i++) {
      yield C(i, min);
      if (a[i] < a[min]) min = i;
      yield C(i, max);
      if (a[i] > a[max]) max = i;
    }
    yield* swap(a, lo, min);
    if (max === lo) max = min;
    yield* swap(a, hi, max);
  }
}
function* bingoSort(a) {
  let at = 0;
  while (at < a.length) {
    let min = Infinity;
    for (let i = at; i < a.length; i++) {
      yield C(at, i);
      if (a[i] < min) min = a[i];
    }
    for (let i = at; i < a.length; i++) {
      yield C(at, i);
      if (a[i] === min) {
        yield* swap(a, at, i);
        at++;
      }
    }
  }
}
function* circleSort(a) {
  function* pass(lo, hi) {
    if (lo >= hi) return false;
    let left = lo,
      right = hi,
      changed = false;
    while (left < right) {
      yield C(left, right);
      if (a[left] > a[right]) {
        yield* swap(a, left, right);
        changed = true;
      }
      left++;
      right--;
    }
    if (left === right && right + 1 <= hi) {
      yield C(left, right + 1);
      if (a[left] > a[right + 1]) {
        yield* swap(a, left, right + 1);
        changed = true;
      }
    }
    const mid = Math.floor((hi - lo) / 2);
    const one = yield* pass(lo, lo + mid);
    const two = yield* pass(lo + mid + 1, hi);
    return changed || one || two;
  }
  while (yield* pass(0, a.length - 1)) {}
}
function* oddEvenMergeSort(a) {
  function* cmp(i, j) {
    yield C(i, j);
    if (a[i] > a[j]) yield* swap(a, i, j);
  }
  function* merge(lo, n, r) {
    const m = r * 2;
    if (m < n) {
      yield* merge(lo, n, m);
      yield* merge(lo + r, n, m);
      for (let i = lo + r; i + r < lo + n; i += m) yield* cmp(i, i + r);
    } else yield* cmp(lo, lo + r);
  }
  function* sort(lo, n) {
    if (n <= 1) return;
    const half = n / 2;
    yield* sort(lo, half);
    yield* sort(lo + half, half);
    yield* merge(lo, n, 1);
  }
  yield* sort(0, a.length);
}
function* patienceSort(a) {
  const piles = [];
  for (let i = 0; i < a.length; i++) {
    const v = a[i];
    let lo = 0,
      hi = piles.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      yield C(i, Math.min(a.length - 1, mid));
      if (piles[mid][piles[mid].length - 1] >= v) hi = mid;
      else lo = mid + 1;
    }
    if (!piles[lo]) piles[lo] = [];
    piles[lo].push(v);
  }
  for (let k = 0; k < a.length; k++) {
    let chosen = -1;
    for (let i = 0; i < piles.length; i++)
      if (piles[i].length) {
        if (chosen >= 0) yield C(Math.min(k, a.length - 1), Math.min(a.length - 1, i));
        if (chosen < 0 || piles[i][piles[i].length - 1] < piles[chosen][piles[chosen].length - 1])
          chosen = i;
      }
    yield* write(a, k, piles[chosen].pop());
  }
}
function* tournamentSort(a) {
  const n = a.length,
    cap = 2 ** Math.ceil(Math.log2(Math.max(1, n))),
    source = [...a],
    tree = Array(2 * cap).fill(-1);
  const choose = (x, y) => (x < 0 ? y : y < 0 ? x : source[x] <= source[y] ? x : y);
  for (let i = 0; i < n; i++) tree[cap + i] = i;
  for (let i = cap - 1; i > 0; i--) {
    if (tree[2 * i] >= 0 && tree[2 * i + 1] >= 0) yield C(tree[2 * i], tree[2 * i + 1]);
    tree[i] = choose(tree[2 * i], tree[2 * i + 1]);
  }
  for (let k = 0; k < n; k++) {
    const win = tree[1];
    yield* write(a, k, source[win]);
    let idx = cap + win;
    tree[idx] = -1;
    for (idx >>= 1; idx > 0; idx >>= 1) {
      if (tree[2 * idx] >= 0 && tree[2 * idx + 1] >= 0) yield C(tree[2 * idx], tree[2 * idx + 1]);
      tree[idx] = choose(tree[2 * idx], tree[2 * idx + 1]);
    }
  }
}
function* threeWayQuick(a) {
  function* sort(lo, hi) {
    if (lo >= hi) return;
    const pivot = a[lo];
    yield P(lo);
    let lt = lo,
      i = lo + 1,
      gt = hi;
    while (i <= gt) {
      yield C(i, lt);
      if (a[i] < pivot) {
        yield* swap(a, lt++, i++);
      } else if (a[i] > pivot) {
        yield* swap(a, i, gt--);
      } else i++;
    }
    yield* sort(lo, lt - 1);
    yield* sort(gt + 1, hi);
  }
  yield* sort(0, a.length - 1);
}
function* binaryQuick(a) {
  const max = Math.max(0, ...a);
  function* sort(lo, hi, bit) {
    if (hi - lo <= 1 || bit < 0) return;
    let i = lo,
      j = hi - 1;
    while (i <= j) {
      while (i <= j && ((a[i] >> bit) & 1) === 0) {
        yield C(i, Math.max(lo, j));
        i++;
      }
      while (i <= j && ((a[j] >> bit) & 1) === 1) {
        yield C(Math.min(i, hi - 1), j);
        j--;
      }
      if (i < j) yield* swap(a, i++, j--);
    }
    yield* sort(lo, i, bit - 1);
    yield* sort(i, hi, bit - 1);
  }
  yield* sort(0, a.length, Math.floor(Math.log2(Math.max(1, max))));
}
function* blockInsertionSort(a) {
  const block = 8;
  for (let lo = 0; lo < a.length; lo += block) {
    const hi = Math.min(a.length, lo + block);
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
  for (let size = block; size < a.length; size *= 2)
    for (let lo = 0; lo < a.length; lo += size * 2) {
      const mid = Math.min(a.length, lo + size),
        hi = Math.min(a.length, lo + 2 * size),
        left = a.slice(lo, mid),
        right = a.slice(mid, hi);
      let i = 0,
        j = 0,
        k = lo;
      while (i < left.length && j < right.length) {
        yield C(lo + i, mid + j);
        yield* write(a, k++, left[i] <= right[j] ? left[i++] : right[j++]);
      }
      while (i < left.length) yield* write(a, k++, left[i++]);
      while (j < right.length) yield* write(a, k++, right[j++]);
    }
}
// These satirical algorithms are explicitly labeled; some violate the permutation invariant of sorting.
const satireRandom = (a) => {
  let seed = a.reduce((s, v, i) => (Math.imul(s, 1664525) + v + i + 1013904223) >>> 0, 123456789);
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
};
const D = (i) => ({ t: 'd', i });
function* stalinSort(a) {
  let i = 1;
  while (i < a.length) {
    yield C(i - 1, i);
    if (a[i] < a[i - 1]) {
      a.splice(i, 1);
      yield D(i);
    } else i++;
  }
}
function* thanosSort(a) {
  const rand = satireRandom(a);
  while (a.length > 1) {
    let sorted = true;
    for (let i = 1; i < a.length; i++) {
      yield C(i - 1, i);
      if (a[i - 1] > a[i]) sorted = false;
    }
    if (sorted) return;
    const remove = Math.floor(a.length / 2);
    const indices = Array.from({ length: a.length }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    for (const index of indices.slice(0, remove).sort((x, y) => y - x)) {
      a.splice(index, 1);
      yield D(index);
    }
  }
}
function* socialismSort(a) {
  const mean = Math.round(a.reduce((s, v) => s + v, 0) / Math.max(1, a.length));
  for (let i = 0; i < a.length; i++) {
    yield C(i, Math.max(0, i - 1));
    yield* write(a, i, mean);
  }
}
function* capitalismSort(a) {
  for (let end = a.length - 1; end > 0; end--) {
    let richest = 0;
    for (let i = 1; i <= end; i++) {
      yield C(richest, i);
      if (a[i] > a[richest]) richest = i;
    }
    yield* swap(a, richest, end);
  }
}
function* sleepSortDemo(a) {
  const schedule = a.map((v, i) => ({ v, i })).sort((x, y) => x.v - y.v || x.i - y.i);
  let tick = 0;
  for (const job of schedule) {
    if (job.v !== tick) {
      yield C(job.i, job.i);
      tick = job.v;
    }
  }
  for (let i = 0; i < schedule.length; i++) yield* write(a, i, schedule[i].v);
}
function* bozoSort(a) {
  const rand = satireRandom(a);
  for (let tries = 0; tries < 80000; tries++) {
    let sorted = true;
    for (let i = 1; i < a.length; i++) {
      yield C(i - 1, i);
      if (a[i - 1] > a[i]) sorted = false;
    }
    if (sorted) return;
    const i = Math.floor(rand() * a.length),
      j = Math.floor(rand() * a.length);
    yield* swap(a, i, j);
  }
  throw new Error('보조 정렬의 시도 한도에 도달했습니다.');
}
function* miracleSort(a) {
  for (let attempt = 0; attempt < 72; attempt++) {
    let sorted = true;
    for (let i = 1; i < a.length; i++) {
      yield C(i - 1, i);
      if (a[i - 1] > a[i]) sorted = false;
    }
    if (sorted) return;
  }
  throw new Error('기적이 일어나지 않아 정렬을 종료했습니다.');
}
function* quantumBogoDemo(a) {
  const sorted = [...a].sort((x, y) => x - y);
  for (let i = 0; i < a.length; i++) {
    yield P(i);
    yield* write(a, i, sorted[i]);
  }
}
function* slowSort(a) {
  function* sort(lo, hi) {
    if (lo >= hi) return;
    const mid = (lo + hi) >> 1;
    yield* sort(lo, mid);
    yield* sort(mid + 1, hi);
    yield C(mid, hi);
    if (a[mid] > a[hi]) yield* swap(a, mid, hi);
    yield* sort(lo, hi - 1);
  }
  yield* sort(0, a.length - 1);
}

export const algorithms = [
  {
    id: 'bubble',
    name: '버블 정렬',
    en: 'Bubble Sort',
    category: '기초·교환',
    avg: 'O(n²)',
    space: 'O(1)',
    stable: true,
    fn: bubble,
  },
  {
    id: 'selection',
    name: '선택 정렬',
    en: 'Selection Sort',
    category: '기초·교환',
    avg: 'O(n²)',
    space: 'O(1)',
    stable: false,
    fn: selection,
  },
  {
    id: 'insertion',
    name: '삽입 정렬',
    en: 'Insertion Sort',
    category: '삽입·간격',
    avg: 'O(n²)',
    space: 'O(1)',
    stable: true,
    fn: insertion,
  },
  {
    id: 'binaryInsertion',
    name: '이진 삽입 정렬',
    en: 'Binary Insertion Sort',
    category: '삽입·간격',
    avg: 'O(n²)',
    space: 'O(1)',
    stable: true,
    fn: binaryInsertion,
  },
  {
    id: 'cocktail',
    name: '칵테일 정렬',
    en: 'Cocktail Shaker Sort',
    category: '기초·교환',
    avg: 'O(n²)',
    space: 'O(1)',
    stable: true,
    fn: cocktail,
  },
  {
    id: 'comb',
    name: '빗 정렬',
    en: 'Comb Sort',
    category: '기초·교환',
    avg: 'O(n²)',
    space: 'O(1)',
    stable: false,
    fn: comb,
  },
  {
    id: 'gnome',
    name: '그놈 정렬',
    en: 'Gnome Sort',
    category: '기초·교환',
    avg: 'O(n²)',
    space: 'O(1)',
    stable: true,
    fn: gnome,
  },
  {
    id: 'oddEven',
    name: '홀짝 정렬',
    en: 'Odd-Even Sort',
    category: '기초·교환',
    avg: 'O(n²)',
    space: 'O(1)',
    stable: true,
    fn: oddEven,
  },
  {
    id: 'shell',
    name: '셸 정렬',
    en: 'Shell Sort',
    category: '삽입·간격',
    avg: '간격에 따라 다름',
    space: 'O(1)',
    stable: false,
    fn: shell,
  },
  {
    id: 'quickLomuto',
    name: '퀵 정렬 · Lomuto',
    en: 'Quick Sort · Lomuto',
    category: '퀵·분할',
    avg: 'O(n log n)',
    space: 'O(log n)',
    stable: false,
    fn: quickLomuto,
  },
  {
    id: 'quickHoare',
    name: '퀵 정렬 · Hoare',
    en: 'Quick Sort · Hoare',
    category: '퀵·분할',
    avg: 'O(n log n)',
    space: 'O(log n)',
    stable: false,
    fn: quickHoare,
  },
  {
    id: 'heap',
    name: '힙 정렬',
    en: 'Heap Sort',
    category: '힙·트리',
    avg: 'O(n log n)',
    space: 'O(1)',
    stable: false,
    fn: heap,
  },
  {
    id: 'merge',
    name: '병합 정렬',
    en: 'Merge Sort',
    category: '병합',
    avg: 'O(n log n)',
    space: 'O(n)',
    stable: true,
    fn: mergeSort,
  },
  {
    id: 'tree',
    name: '트리 정렬',
    en: 'Tree Sort',
    category: '힙·트리',
    avg: 'O(n log n)',
    space: 'O(n)',
    stable: true,
    fn: tree,
  },
  {
    id: 'cycle',
    name: '사이클 정렬',
    en: 'Cycle Sort',
    category: '이색·비효율',
    avg: 'O(n²)',
    space: 'O(1)',
    stable: false,
    fn: cycle,
  },
  {
    id: 'pancake',
    name: '팬케이크 정렬',
    en: 'Pancake Sort',
    category: '이색·비효율',
    avg: 'O(n²)',
    space: 'O(1)',
    stable: false,
    fn: pancake,
  },
  {
    id: 'counting',
    name: '계수 정렬',
    en: 'Counting Sort',
    category: '분포·기수',
    avg: 'O(n + k)',
    space: 'O(k)',
    stable: false,
    fn: counting,
  },
  {
    id: 'radixLsd',
    name: '기수 정렬 · LSD',
    en: 'Radix Sort · LSD',
    category: '분포·기수',
    avg: 'O(d(n + k))',
    space: 'O(n + k)',
    stable: true,
    fn: radixLsd,
  },
  {
    id: 'radixMsd',
    name: '기수 정렬 · MSD',
    en: 'Radix Sort · MSD',
    category: '분포·기수',
    avg: 'O(d(n + k))',
    space: 'O(n + k)',
    stable: true,
    fn: radixMsd,
  },
  {
    id: 'bucket',
    name: '버킷 정렬',
    en: 'Bucket Sort',
    category: '분포·기수',
    avg: '평균 O(n + k)',
    space: 'O(n + k)',
    stable: true,
    fn: bucket,
  },
  {
    id: 'pigeonhole',
    name: '비둘기집 정렬',
    en: 'Pigeonhole Sort',
    category: '분포·기수',
    avg: 'O(n + k)',
    space: 'O(n + k)',
    stable: true,
    fn: pigeonhole,
  },
  {
    id: 'timsort',
    name: '팀 정렬',
    en: 'TimSort',
    category: '하이브리드',
    avg: 'O(n log n)',
    space: 'O(n)',
    stable: true,
    fn: timsort,
  },
  {
    id: 'introsort',
    name: '인트로 정렬',
    en: 'Intro Sort',
    category: '하이브리드',
    avg: 'O(n log n)',
    space: 'O(log n)',
    stable: false,
    fn: introsort,
  },
  {
    id: 'dualPivotQuick',
    name: '듀얼 피벗 퀵 정렬',
    en: 'Dual-Pivot Quick Sort',
    category: '퀵·분할',
    avg: 'O(n log n)',
    space: 'O(log n)',
    stable: false,
    fn: dualPivotQuick,
  },
  {
    id: 'bottomUpMerge',
    name: '상향식 병합 정렬',
    en: 'Bottom-Up Merge Sort',
    category: '병합',
    avg: 'O(n log n)',
    space: 'O(n)',
    stable: true,
    fn: bottomUpMerge,
  },
  {
    id: 'bitonic',
    name: '비토닉 정렬',
    en: 'Bitonic Sort',
    category: '정렬 네트워크',
    avg: 'O(n log² n)',
    space: 'O(log n)',
    stable: false,
    fn: bitonic,
    powerOfTwo: true,
  },
  {
    id: 'stooge',
    name: '스투지 정렬',
    en: 'Stooge Sort',
    category: '이색·비효율',
    avg: 'O(n^2.71)',
    space: 'O(log n)',
    stable: false,
    fn: stooge,
    maxSize: 64,
  },
  {
    id: 'bogo',
    name: '보고 정렬',
    en: 'Bogo Sort',
    category: '이색·비효율',
    avg: 'O(n·n!)',
    space: 'O(1)',
    stable: false,
    fn: bogo,
    maxSize: 5,
  },
  {
    id: 'strand',
    name: '스트랜드 정렬',
    en: 'Strand Sort',
    category: '이색·비효율',
    avg: 'O(n²)',
    space: 'O(n)',
    stable: true,
    fn: strand,
  },

  {
    id: 'exchange',
    name: '교환 정렬',
    en: 'Exchange Sort',
    category: '기초·교환',
    avg: 'O(n²)',
    space: 'O(1)',
    stable: false,
    fn: exchangeSort,
  },
  {
    id: 'doubleSelection',
    name: '양방향 선택 정렬',
    en: 'Double Selection Sort',
    category: '기초·교환',
    avg: 'O(n²)',
    space: 'O(1)',
    stable: false,
    fn: doubleSelection,
  },
  {
    id: 'bingo',
    name: '빙고 정렬',
    en: 'Bingo Sort',
    category: '기초·교환',
    avg: 'O(n²)',
    space: 'O(1)',
    stable: false,
    fn: bingoSort,
  },
  {
    id: 'circle',
    name: '원형 정렬',
    en: 'Circle Sort',
    category: '이색·비효율',
    avg: 'O(n log² n)~O(n²)',
    space: 'O(log n)',
    stable: false,
    fn: circleSort,
  },
  {
    id: 'oddEvenMerge',
    name: '홀짝 병합 네트워크 정렬',
    en: 'Odd-Even Merge Sort',
    category: '정렬 네트워크',
    avg: 'O(n log² n)',
    space: 'O(log n)',
    stable: false,
    fn: oddEvenMergeSort,
    powerOfTwo: true,
  },
  {
    id: 'patience',
    name: '패이션스 정렬',
    en: 'Patience Sort',
    category: '이색·비효율',
    avg: '이 구현: O(n²)',
    space: 'O(n)',
    stable: false,
    fn: patienceSort,
  },
  {
    id: 'tournament',
    name: '토너먼트 정렬',
    en: 'Tournament Sort',
    category: '힙·트리',
    avg: 'O(n log n)',
    space: 'O(n)',
    stable: false,
    fn: tournamentSort,
  },
  {
    id: 'threeWayQuick',
    name: '3방향 퀵 정렬',
    en: 'Three-Way Quick Sort',
    category: '퀵·분할',
    avg: 'O(n log n)',
    space: 'O(log n)',
    stable: false,
    fn: threeWayQuick,
  },
  {
    id: 'binaryQuick',
    name: '이진 퀵 정렬',
    en: 'Binary Quick Sort',
    category: '분포·기수',
    avg: 'O(bn)',
    space: 'O(b)',
    stable: false,
    fn: binaryQuick,
  },
  {
    id: 'blockInsertion',
    name: '블록 삽입 병합 정렬',
    en: 'Block Insertion Merge Sort',
    category: '하이브리드',
    avg: 'O(n log n)',
    space: 'O(n)',
    stable: true,
    fn: blockInsertionSort,
  },
  ...extraClassic.map((a) =>
    advancedRefinements[a.id] ? { ...a, ...advancedRefinements[a.id] } : a,
  ),
  ...extraAdvanced.map((a) =>
    advancedRefinements[a.id] ? { ...a, ...advancedRefinements[a.id] } : a,
  ),
  ...extraFrontier,
  ...extraModern,
  ...extraSpecialized,
  ...extraGeometry,
  {
    id: 'stalin',
    name: '스탈린 정렬',
    en: 'Stalin Sort',
    category: '패러디',
    avg: 'O(n)',
    space: 'O(1)',
    stable: true,
    fn: stalinSort,
    altersInput: true,
    maxSize: 100,
  },
  {
    id: 'thanos',
    name: '타노스 정렬',
    en: 'Thanos Sort',
    category: '패러디',
    avg: '비교 횟수는 입력에 따라 변동',
    space: 'O(n)',
    stable: false,
    fn: thanosSort,
    altersInput: true,
    maxSize: 100,
  },
  {
    id: 'socialism',
    name: '사회주의 정렬',
    en: 'Socialism Sort (SortLab parody)',
    category: '패러디',
    avg: 'O(n)',
    space: 'O(1)',
    stable: false,
    fn: socialismSort,
    altersInput: true,
    customParody: true,
  },
  {
    id: 'capitalism',
    name: '자본주의 정렬',
    en: 'Capitalism Sort (SortLab parody)',
    category: '패러디',
    avg: 'O(n²)',
    space: 'O(1)',
    stable: false,
    fn: capitalismSort,
    customParody: true,
  },
  {
    id: 'sleep',
    name: '수면 정렬',
    en: 'Sleep Sort (simulated)',
    category: '패러디',
    avg: '이 시뮬레이션: O(n log n)',
    space: 'O(n)',
    stable: false,
    fn: sleepSortDemo,
    customParody: true,
  },
  {
    id: 'bozo',
    name: '보조 정렬',
    en: 'Bozo Sort',
    category: '패러디',
    avg: '무작위 반복 · 비효율적',
    space: 'O(1)',
    stable: false,
    fn: bozoSort,
    maxSize: 5,
  },
  {
    id: 'miracle',
    name: '기적 정렬',
    en: 'Miracle Sort',
    category: '패러디',
    avg: '실행 종료 보장 없음',
    space: 'O(1)',
    stable: false,
    fn: miracleSort,
    mayNotFinish: true,
    maxSize: 48,
  },
  {
    id: 'quantumBogo',
    name: '양자 보고 정렬',
    en: 'Quantum Bogo Sort (simulation)',
    category: '패러디',
    avg: '개념적 농담 · 이 구현 O(n log n)',
    space: 'O(n)',
    stable: false,
    fn: quantumBogoDemo,
    customParody: true,
  },
  {
    id: 'slow',
    name: '슬로 정렬',
    en: 'Slowsort',
    category: '패러디',
    avg: '초다항식',
    space: 'O(n)',
    stable: false,
    fn: slowSort,
    maxSize: 12,
  },
  {
    id: 'bead',
    name: '비드 정렬',
    en: 'Bead Sort',
    category: '이색·비효율',
    avg: '구현 방식에 따라 다름',
    space: 'O(n + k)',
    stable: false,
    fn: bead,
    maxSize: 80,
  },
  ...extraExperimental,
  ...extraRandomExperiments,
];

const quadraticIds = new Set([
  'tree',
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
  'binaryInsertion',
  'cycle',
  'pancake',
  'circle',
  'patience',
  'strand',
  'librarySort',
  'pairInsertion',
  'doubleInsertion',
  'inplaceMerge',
  'grailStyle',
  'wikiStyle',
  'sqrtSort',
  'flashSort',
]);
for (const algo of algorithms)
  if (quadraticIds.has(algo.id)) algo.maxSize = Math.min(algo.maxSize || Infinity, 2000);
export const algorithmById = Object.fromEntries(algorithms.map((a) => [a.id, a]));

export function fitArrayForAlgorithm(input, algo) {
  let data = [...input];
  if (algo.powerOfTwo && data.length & (data.length - 1)) {
    const size = 2 ** Math.floor(Math.log2(data.length));
    data = data.slice(0, Math.max(2, size));
  }
  if (algo.maxSize && data.length > algo.maxSize) data = data.slice(0, algo.maxSize);
  return data;
}

export function createSort(id, input) {
  const algo = algorithmById[id];
  if (!algo) throw new Error(`알 수 없는 정렬 알고리즘: ${id}`);
  const data = fitArrayForAlgorithm(input, algo);
  return { algo, data, iterator: algo.fn([...data]) };
}
