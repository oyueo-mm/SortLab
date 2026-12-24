// Refined advanced algorithms. Smoothsort follows Leonardo-heap sift/trinkle; others are documented pedagogical adaptations.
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
function* insertion(a, lo, hi, budget = Infinity) {
  let moves = 0;
  for (let i = lo + 1; i < hi; i++) {
    const value = a[i];
    let j = i;
    while (j > lo) {
      yield C(j - 1, j);
      if (a[j - 1] <= value) break;
      yield* write(a, j, a[j - 1]);
      j--;
      moves++;
    }
    yield* write(a, j, value);
    if (moves > budget) return false;
  }
  return true;
}
function* heapRange(a, lo, hi) {
  const n = hi - lo;
  function* sift(i, end) {
    while (2 * i + 1 < end) {
      let j = 2 * i + 1;
      if (j + 1 < end) {
        yield C(lo + j, lo + j + 1);
        if (a[lo + j] < a[lo + j + 1]) j++;
      }
      yield C(lo + i, lo + j);
      if (a[lo + i] >= a[lo + j]) break;
      yield* swap(a, lo + i, lo + j);
      i = j;
    }
  }
  for (let i = (n >> 1) - 1; i >= 0; i--) yield* sift(i, n);
  for (let i = n - 1; i > 0; i--) {
    yield* swap(a, lo, lo + i);
    yield* sift(0, i);
  }
}
function* improvedPDQ(a) {
  function* quick(lo, hi, bad) {
    while (hi - lo > 20) {
      if (bad === 0) {
        yield* heapRange(a, lo, hi);
        return;
      }
      const nearly = yield* insertion(a, lo, hi, 10);
      if (nearly) return;
      const n = hi - lo,
        mid = (lo + hi) >> 1;
      yield C(lo, mid);
      if (a[lo] > a[mid]) yield* swap(a, lo, mid);
      yield C(mid, hi - 1);
      if (a[mid] > a[hi - 1]) yield* swap(a, mid, hi - 1);
      yield C(lo, mid);
      if (a[lo] > a[mid]) yield* swap(a, lo, mid);
      const pivot = a[mid];
      yield P(mid);
      let lt = lo,
        j = lo,
        gt = hi - 1;
      while (j <= gt) {
        yield C(j, mid);
        if (a[j] < pivot) yield* swap(a, lt++, j++);
        else if (a[j] > pivot) yield* swap(a, j, gt--);
        else j++;
      }
      const l = lt - lo,
        r = hi - gt - 1;
      if (Math.min(l, r) * 8 < n) {
        bad--;
        if (bad > 0 && n > 40) {
          const x = lo + (n >> 2),
            y = hi - 1 - (n >> 2);
          if (x < lt - 1) yield* swap(a, lo, x);
          if (y > gt + 1) yield* swap(a, hi - 1, y);
        }
      }
      if (l < r) {
        yield* quick(lo, lt, bad);
        lo = gt + 1;
      } else {
        yield* quick(gt + 1, hi, bad);
        hi = lt;
      }
    }
    yield* insertion(a, lo, hi);
  }
  yield* quick(0, a.length, Math.max(1, 2 * Math.floor(Math.log2(Math.max(2, a.length)))));
}
function* actualSmoothsort(a) {
  const n = a.length;
  if (n <= 1) return;
  const lp = [
    1, 1, 3, 5, 9, 15, 25, 41, 67, 109, 177, 287, 465, 753, 1219, 1973, 3193, 5167, 8361, 13529,
    21891, 35421, 57313,
  ];
  function* sift(pshift, head) {
    while (pshift > 1) {
      const right = head - 1,
        left = head - 1 - lp[pshift - 2];
      yield C(head, left);
      yield C(head, right);
      if (a[head] >= a[left] && a[head] >= a[right]) break;
      yield C(left, right);
      if (a[left] >= a[right]) {
        yield* swap(a, head, left);
        head = left;
        pshift--;
      } else {
        yield* swap(a, head, right);
        head = right;
        pshift -= 2;
      }
    }
  }
  function ntz(v) {
    let z = 0;
    while ((v & 1) === 0) {
      v >>= 1;
      z++;
    }
    return z;
  }
  function* trinkle(p, pshift, head, trusty) {
    while (p !== 1) {
      const stepson = head - lp[pshift];
      yield C(stepson, head);
      if (a[stepson] <= a[head]) break;
      if (!trusty && pshift > 1) {
        const right = head - 1,
          left = head - 1 - lp[pshift - 2];
        yield C(right, stepson);
        yield C(left, stepson);
        if (a[right] >= a[stepson] || a[left] >= a[stepson]) break;
      }
      yield* swap(a, head, stepson);
      head = stepson;
      const trail = ntz(p & ~1);
      p >>= trail;
      pshift += trail;
      trusty = false;
    }
    if (!trusty) yield* sift(pshift, head);
  }
  let p = 1,
    pshift = 1,
    head = 0;
  while (head < n - 1) {
    if ((p & 3) === 3) {
      yield* sift(pshift, head);
      p >>= 2;
      pshift += 2;
    } else {
      if (lp[pshift - 1] >= n - 1 - head) yield* trinkle(p, pshift, head, false);
      else yield* sift(pshift, head);
      if (pshift === 1) {
        p <<= 1;
        pshift--;
      } else {
        p <<= pshift - 1;
        pshift = 1;
      }
    }
    p |= 1;
    head++;
  }
  yield* trinkle(p, pshift, head, false);
  while (pshift !== 1 || p !== 1) {
    if (pshift <= 1) {
      const trail = ntz(p & ~1);
      p >>= trail;
      pshift += trail;
    } else {
      p <<= 2;
      p ^= 7;
      pshift -= 2;
      yield* trinkle(p >> 1, pshift + 1, head - lp[pshift] - 1, true);
      yield* trinkle(p, pshift, head - 1, true);
    }
    head--;
  }
}
function* bufferedBlockMerge(a) {
  const n = a.length,
    block = Math.max(8, Math.ceil(Math.sqrt(n))),
    bufferLimit = block;
  function* reverse(lo, hi) {
    for (let i = lo, j = hi - 1; i < j; i++, j--) yield* swap(a, i, j);
  }
  function* rotate(lo, mid, hi) {
    if (lo === mid || mid === hi) return;
    yield* reverse(lo, mid);
    yield* reverse(mid, hi);
    yield* reverse(lo, hi);
  }
  function* merge(lo, mid, hi) {
    if (lo >= mid || mid >= hi) return;
    yield C(mid - 1, mid);
    if (a[mid - 1] <= a[mid]) return;
    const lenL = mid - lo,
      lenR = hi - mid;
    if (lenL <= bufferLimit) {
      const buffer = a.slice(lo, mid);
      let i = 0,
        j = mid,
        k = lo;
      while (i < buffer.length && j < hi) {
        yield C(Math.min(mid - 1, lo + i), j);
        yield* write(a, k++, buffer[i] <= a[j] ? buffer[i++] : a[j++]);
      }
      while (i < buffer.length) yield* write(a, k++, buffer[i++]);
      return;
    }
    if (lenR <= bufferLimit) {
      const buffer = a.slice(mid, hi);
      let i = mid - 1,
        j = buffer.length - 1,
        k = hi - 1;
      while (i >= lo && j >= 0) {
        yield C(i, Math.max(mid, hi - buffer.length + j));
        yield* write(a, k--, a[i] > buffer[j] ? a[i--] : buffer[j--]);
      }
      while (j >= 0) yield* write(a, k--, buffer[j--]);
      return;
    }
    let x, y;
    if (lenL >= lenR) {
      x = lo + (lenL >> 1);
      let l = mid,
        r = hi;
      while (l < r) {
        const k = (l + r) >> 1;
        yield C(x, k);
        if (a[k] < a[x]) l = k + 1;
        else r = k;
      }
      y = l;
    } else {
      y = mid + (lenR >> 1);
      let l = lo,
        r = mid;
      while (l < r) {
        const k = (l + r) >> 1;
        yield C(k, y);
        if (a[k] <= a[y]) l = k + 1;
        else r = k;
      }
      x = l;
    }
    const middle = x + y - mid;
    yield* rotate(x, mid, y);
    yield* merge(lo, x, middle);
    yield* merge(middle, y, hi);
  }
  for (let start = 0; start < n; start += block)
    yield* insertion(a, start, Math.min(n, start + block));
  for (let width = block; width < n; width *= 2)
    for (let lo = 0; lo < n; lo += 2 * width)
      yield* merge(lo, Math.min(n, lo + width), Math.min(n, lo + 2 * width));
}
function* inPlaceRotationMerge(a) {
  const n = a.length;
  function* reverse(lo, hi) {
    for (let i = lo, j = hi - 1; i < j; i++, j--) yield* swap(a, i, j);
  }
  function* rotate(lo, mid, hi) {
    yield* reverse(lo, mid);
    yield* reverse(mid, hi);
    yield* reverse(lo, hi);
  }
  function* merge(lo, mid, hi) {
    let i = lo;
    while (i < mid && mid < hi) {
      yield C(i, mid);
      if (a[i] <= a[mid]) {
        i++;
        continue;
      }
      let l = mid,
        r = hi;
      while (l < r) {
        const k = (l + r) >> 1;
        yield C(k, i);
        if (a[k] < a[i]) l = k + 1;
        else r = k;
      }
      const moved = l - mid;
      yield* rotate(i, mid, l);
      i += moved;
      mid = l;
    }
  }
  for (let width = 1; width < n; width *= 2)
    for (let lo = 0; lo < n; lo += width * 2)
      yield* merge(lo, Math.min(n, lo + width), Math.min(n, lo + 2 * width));
}
export const advancedRefinements = {
  pdqSort: {
    name: 'PDQ 정렬 · 개선형',
    en: 'Pattern-Defeating Quick Sort (enhanced educational)',
    avg: 'O(n log n) 최악 보장',
    space: 'O(log n)',
    fn: improvedPDQ,
  },
  smoothStyle: {
    name: '스무스 정렬',
    en: 'Smoothsort (Leonardo heaps)',
    avg: 'O(n log n), 정렬 입력 O(n)',
    space: 'O(1)',
    fn: actualSmoothsort,
    maxSize: 3000,
  },
  grailStyle: {
    name: '그레일 버퍼 정렬 · 개선형',
    en: 'Grail-Inspired √n-Buffered Block Merge (educational)',
    avg: '보수적 상한 O(n²)',
    space: 'O(√n)',
    fn: bufferedBlockMerge,
    maxSize: 2000,
  },
  wikiStyle: {
    name: '위키 제자리 병합 정렬 · 개선형',
    en: 'Wiki-Inspired Constant-Space Rotation Merge (educational)',
    avg: '보수적 상한 O(n²)',
    space: 'O(1)',
    fn: inPlaceRotationMerge,
    maxSize: 2000,
  },
};
