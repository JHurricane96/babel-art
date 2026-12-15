// Growing and shrinking a drawing by whole rows and columns (the scale lab's method, for Vista).
//
// From a drawing, an order in which to take its rows (and columns) out: spread evenly over the
// drawing (a van der Corput sequence, so any number taken out leaves it in proportion), each time
// the line least unlike its neighbour within one line of where the next is due. A height h keeps
// the rows not among the first (rows - h) taken out, so one pixel of growth puts back exactly one
// row and nothing is redrawn.
import type { Img } from "./sprites";

export interface Order {
  rows: number[];
  cols: number[];
}

function lineDiff(im: Img, a: number, b: number, rows: boolean) {
  let d = 0;
  const n = rows ? im.w : im.h;
  for (let k = 0; k < n; k++) {
    const i = rows ? (a * im.w + k) * 4 : (k * im.w + a) * 4,
      j = rows ? (b * im.w + k) * 4 : (k * im.w + b) * 4;
    const ai = im.data[i + 3] > 127,
      bj = im.data[j + 3] > 127;
    if (ai !== bj) d += 3;
    else if (ai) d += (Math.abs(im.data[i] - im.data[j]) + Math.abs(im.data[i + 1] - im.data[j + 1]) + Math.abs(im.data[i + 2] - im.data[j + 2])) / 255;
  }
  return d;
}
/** Van der Corput: 1/2, 1/4, 3/4, 1/8 ... any prefix spread evenly over [0, 1). */
export function vdc(k: number) {
  let v = 0,
    b = 0.5;
  while (k) {
    if (k & 1) v += b;
    k >>= 1;
    b *= 0.5;
  }
  return v;
}
// (Buffers reused from one test to the next: the band's three lines, and its pieces before and after.)
let bandA = new Uint8Array(0),
  bandY = new Uint8Array(0),
  bandB = new Uint8Array(0),
  ufP = new Int32Array(0),
  ufQ = new Int32Array(0);
/**
 * Whether taking out alive[j] (a row if `rows`, a column if not) splits what it joined, as the
 * image stands with `other` lines kept across: pixels on the lines either side of it, joined
 * through it, no longer touching once those lines are neighbours (8-connected, in the lines kept).
 * Judged in that band of lines alone, so it may see a split that a way round elsewhere would mend.
 * With `count`, how many more pieces it makes (0 for none); else 1 for any.
 */
function splits(op: Uint8Array, W: number, rows: boolean, alive: number[], j: number, other: number[], count = false) {
  const m = other.length,
    la = j > 0 ? alive[j - 1] : -1,
    ly = alive[j],
    lb = j < alive.length - 1 ? alive[j + 1] : -1;
  if (bandA.length < m) (bandA = new Uint8Array(m * 2)), (bandY = new Uint8Array(m * 2)), (bandB = new Uint8Array(m * 2)), (ufP = new Int32Array(m * 6)), (ufQ = new Int32Array(m * 4));
  const at = (l: number, i: number) => (l < 0 ? 0 : rows ? op[l * W + other[i]] : op[other[i] * W + l]);
  // The line itself first: nothing on it, or every pixel on it with one straight either side, and
  // no way through it is lost.
  let first = -1,
    last = -1,
    held = true;
  for (let i = 0; i < m; i++) {
    if (!at(ly, i)) continue;
    if (first < 0) first = i;
    last = i;
    held &&= at(la, i) === 1 && at(lb, i) === 1;
  }
  if (first < 0 || held) return 0;
  // Else the band from a pixel before its first to one past its last (beyond, nothing joins through
  // it, and the lines either side only come to touch more).
  const lo = Math.max(0, first - 1),
    n = Math.min(m - 1, last + 1) - lo + 1,
    A = bandA,
    Y = bandY,
    B = bandB;
  for (let i = 0; i < n; i++) (A[i] = at(la, lo + i)), (Y[i] = at(ly, lo + i)), (B[i] = at(lb, lo + i));
  const P = ufP,
    Q = ufQ,
    line = [A, Y, B],
    find = (U: Int32Array, a: number) => {
      while (U[a] !== a) a = U[a] = U[U[a]];
      return a;
    };
  for (let k = 0; k < 3 * n; k++) P[k] = k;
  for (let k = 0; k < 2 * n; k++) Q[k] = k;
  // Before: the three lines as they stand.
  for (let li = 0; li < 3; li++) {
    const L = line[li];
    for (let i = 0; i < n; i++) {
      if (!L[i]) continue;
      if (i > 0 && L[i - 1]) P[find(P, li * n + i)] = find(P, li * n + i - 1);
      if (li > 0) {
        const U = line[li - 1];
        for (let d = -1; d <= 1; d++) if (i + d >= 0 && i + d < n && U[i + d]) P[find(P, li * n + i)] = find(P, (li - 1) * n + i + d);
      }
    }
  }
  // After: the two lines either side, now neighbours.
  for (let i = 0; i < n; i++) {
    if (A[i] && i > 0 && A[i - 1]) Q[find(Q, i)] = find(Q, i - 1);
    if (!B[i]) continue;
    if (i > 0 && B[i - 1]) Q[find(Q, n + i)] = find(Q, n + i - 1);
    for (let d = -1; d <= 1; d++) if (i + d >= 0 && i + d < n && A[i + d]) Q[find(Q, n + i)] = find(Q, i + d);
  }
  // Each piece before should keep what it held on those lines in one piece after.
  const pairs: number[] = [];
  for (let k = 0; k < 2; k++) {
    const L = k ? B : A;
    for (let i = 0; i < n; i++) if (L[i]) pairs.push(find(P, k * 2 * n + i) * 4 * n + find(Q, k * n + i));
  }
  pairs.sort((a, b) => a - b);
  let more = 0;
  for (let k = 1; k < pairs.length; k++) {
    if (pairs[k] === pairs[k - 1]) continue;
    if (Math.floor(pairs[k] / (4 * n)) === Math.floor(pairs[k - 1] / (4 * n))) {
      if (!count) return 1;
      more++;
    }
  }
  return more;
}
/** One step of taking lines out (rows or columns): the k-th, due at vdc(k) of the way along. Of the
 * lines within one of where it is due, the least unlike its neighbour, unless taking it out would
 * split the sprite: then the next best that does not, up to four lines either side; failing that,
 * the one that splits it least (thin fronds and twigs break wherever a line goes). */
function removeOne(im: Img, op: Uint8Array, rows: boolean, alive: number[], k: number, keep: number, other: number[]) {
  const n = rows ? im.h : im.w,
    target = vdc(k) * n;
  let jt = 0;
  while (jt < alive.length - 1 && alive[jt + 1] <= target) jt++;
  const costed = (lo: number, hi: number) => {
    const out: { j: number; c: number }[] = [];
    for (let j = Math.max(0, lo); j <= Math.min(alive.length - 1, hi); j++) {
      if (alive[j] === keep) continue;
      const up = j > 0 ? lineDiff(im, alive[j], alive[j - 1], rows) : 1e9,
        dn = j < alive.length - 1 ? lineDiff(im, alive[j], alive[j + 1], rows) : 1e9;
      out.push({ j, c: Math.min(up, dn) + Math.abs(alive[j] - target) * 0.01 });
    }
    return out.sort((a, b) => a.c - b.c);
  };
  const near = costed(jt - 1, jt + 1);
  if (!near.length) return -1;
  for (const e of near) if (!splits(op, im.w, rows, alive, e.j, other)) return e.j;
  const far = [...costed(jt - 4, jt - 2), ...costed(jt + 2, jt + 4)].sort((a, b) => a.c - b.c);
  for (const e of far) if (!splits(op, im.w, rows, alive, e.j, other)) return e.j;
  let best = near[0],
    least = Infinity;
  for (const e of [...near, ...far]) {
    const c = splits(op, im.w, rows, alive, e.j, other, true);
    if (c < least) (least = c), (best = e);
  }
  return best.j;
}
/** The order to take an image's lines out in, never taking out row keepRow or column keepCol.
 * Rows and columns are taken out together, as the sizes drawn use them (each number of rows with
 * colsFor of it): so whether a line splits the sprite is judged as it stands at each size. */
export function orderOf(im: Img, keepRow = im.h - 1, keepCol = Math.min(im.w - 1, Math.max(0, im.ax))): Order {
  const aliveR = Array.from({ length: im.h }, (_, i) => i),
    aliveC = Array.from({ length: im.w }, (_, i) => i),
    op = new Uint8Array(im.w * im.h),
    out: Order = { rows: [], cols: [] };
  for (let i = 0; i < im.w * im.h; i++) op[i] = im.data[i * 4 + 3] > 127 ? 1 : 0;
  let kr = 1,
    kc = 1;
  const takeCol = () => {
    const j = removeOne(im, op, false, aliveC, kc++, keepCol, aliveR);
    if (j < 0) return false;
    out.cols.push(aliveC[j]);
    aliveC.splice(j, 1);
    return true;
  };
  for (let r = im.h - 1; r >= 1; r--) {
    const j = removeOne(im, op, true, aliveR, kr++, keepRow, aliveC);
    if (j < 0) break;
    out.rows.push(aliveR[j]);
    aliveR.splice(j, 1);
    while (aliveC.length > colsFor(im, r) && takeCol());
  }
  // (The rest, past the narrowest any size keeps: kept() asks for them only with fewer columns.)
  while (aliveC.length > 1 && takeCol());
  return out;
}
/** The rows and columns kept when rowsKept rows (and colsKept columns) are left. */
export function kept(im: Img, o: Order, rowsKept: number, colsKept: number) {
  const goneR = new Set(o.rows.slice(0, Math.max(0, im.h - rowsKept))),
    goneC = new Set(o.cols.slice(0, Math.max(0, im.w - colsKept))),
    rows: number[] = [],
    cols: number[] = [];
  for (let y = 0; y < im.h; y++) if (!goneR.has(y)) rows.push(y);
  for (let x = 0; x < im.w; x++) if (!goneC.has(x)) cols.push(x);
  return { rows, cols };
}
/** Columns to keep for a number of rows: the drawing's proportions. */
export const colsFor = (im: Img, rowsKept: number) => Math.max(1, Math.round((im.w * rowsKept) / im.h));
/** The image made of the given rows and columns, its foot moved with them (where as many kept
 * lines lie before it as before the old: not all those below the foot need be kept). */
export function cut(im: Img, rows: number[], cols: number[]): Img {
  const data = new Uint8ClampedArray(rows.length * cols.length * 4);
  rows.forEach((sy, y) => cols.forEach((sx, x) => data.set(im.data.subarray((sy * im.w + sx) * 4, (sy * im.w + sx) * 4 + 4), (y * cols.length + x) * 4)));
  return { w: cols.length, h: rows.length, ax: before(cols, im.ax), ay: before(rows, im.ay), data };
}
/** How many of the kept lines come before line `at`. */
export const before = (kept: ArrayLike<number>, at: number) => {
  let n = 0;
  for (let i = 0; i < kept.length; i++) if (kept[i] < at) n++;
  return n;
};
