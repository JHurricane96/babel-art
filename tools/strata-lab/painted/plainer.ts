// The same thing with fewer triangles, for whoever sees it from so far off that what is left out is smaller than a point of the picture (works.ts). All points within a cube `q` m wide become one, at their mean; where a corner
// or an edge runs through a cube its sides keep each their own light and colour, by the area each has there. What becomes too narrow to be a triangle goes. (An island of the day of 27 December has up to half a million triangles;
// it was drawn with all of them from nine kilometres off, a point of the picture for some twenty.)
import type { Built, Site } from "./sites";

/** From how far off the finer version of a house is drawn (m); and of what is larger, as much further. (A floating rock, 70 m high and 300 points in the picture at that distance, went from crags to a smooth cone within 20 m
 * of walking: 12,000 points by up to 136 of 255. A hamlet changes 230 there, by 22.) */
export const FINE = 330,
  HOUSE = 12;
/** From how low to how high it goes (m). */
export function upright(pos: ArrayLike<number>): [number, number] {
  let [low, high] = [1e9, -1e9];
  for (let i = 1; i < pos.length; i += 3) (low = Math.min(low, pos[i])), (high = Math.max(high, pos[i]));
  return [low, high];
}
/** As far as this the finer version is drawn (m). (A floating rock for good: its plain version has other crags and scraps for trees, and there is nothing behind it but the sky.) */
export function fineTo(s: Site) {
  const [low, high] = upright(s.near.pos);
  return s.floats || s.still ? 1e4 : FINE * Math.max(1, (high - low) / HOUSE);
}
/** Is its finer version drawn from so far off that it is worth having with fewer triangles? */
export const lasting = (s: Site) => fineTo(s) > 2 * FINE;
/** One such version: `q`, how wide its cubes are (m). */
export interface Plainer {
  q: number;
  built: Built;
}
/** The versions of a thing, each made of the one before: only of what has many triangles, and only while there are far fewer each time. */
export function plainerOf(b: Built): Plainer[] {
  const o: Plainer[] = [];
  let was = b;
  if (b.idx.length < 3 * 5000) return o;
  for (const q of [0.5, 2, 8]) {
    const now = plainer(was, q);
    if (now.idx.length > 0.7 * was.idx.length) continue;
    o.push({ q, built: (was = now) });
  }
  return o;
}

/** A list of numbers by a key, for a great many of them at once. */
class Known {
  private keys: Float64Array;
  private nth: Int32Array;
  private mask: number;
  n = 0;
  constructor(most: number) {
    const size = 2 ** Math.ceil(Math.log2(Math.max(16, most * 2)));
    this.keys = new Float64Array(size).fill(-1);
    this.nth = new Int32Array(size);
    this.mask = size - 1;
  }
  /** Which one it is; a new one is the `n`-th. */
  of(key: number) {
    let i = (Math.imul(key % 4294967296, 0x9e3779b1) ^ Math.imul(key / 4294967296, 0x85ebca6b)) >>> 0;
    i = (i ^ (i >>> 15)) & this.mask;
    for (; this.keys[i] >= 0; i = (i + 1) & this.mask) if (this.keys[i] === key) return this.nth[i];
    this.keys[i] = key;
    return (this.nth[i] = this.n++);
  }
}
/** With all points of each cube made one. (Falling water stays as it is: its points say how far it has come. And leaves hang loose, each smaller than a cube: made one they were gone, and a crown stood half bare. Of those some stay, each as
 * much larger as makes up for the others.) */
export function plainer(b: Built, q: number): Built {
  const n = b.pos.length / 3,
    T = b.idx.length / 3,
    { pos: P, nor: N, col: C, more: M, idx: I } = b;
  let [x0, y0, z0, x1, z1] = [1e9, 1e9, 1e9, -1e9, -1e9];
  for (let i = 0; i < n * 3; i += 3) (x0 = Math.min(x0, P[i])), (y0 = Math.min(y0, P[i + 1])), (z0 = Math.min(z0, P[i + 2])), (x1 = Math.max(x1, P[i])), (z1 = Math.max(z1, P[i + 2]));
  const w = Math.floor((x1 - x0) / q) + 1,
    d = Math.floor((z1 - z0) / q) + 1,
    cubes = new Known(n),
    /** Which cube each point is in, and where the middle of its points is. */
    of = new Int32Array(n),
    mid = new Float64Array(n * 3),
    count = new Int32Array(n);
  for (let i = 0, lone = 0; i < n; i++) {
    const [x, y, z] = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]],
      // (a leaf or a lamp keeps to its own; what falls, each point)
      sort = M[i * 4] === 128 ? 3 : M[i * 4] ? 1 : M[i * 4 + 3] ? 2 : 0,
      c = cubes.of((sort === 3 ? lone++ : (Math.floor((y - y0) / q) * d + Math.floor((z - z0) / q)) * w + Math.floor((x - x0) / q)) * 4 + sort);
    of[i] = c;
    count[c]++;
    (mid[c * 3] += x), (mid[c * 3 + 1] += y), (mid[c * 3 + 2] += z);
  }
  // each cube's points: one for each of the six ways its sides may face
  const points = new Known(n),
    cube = new Int32Array(n),
    is = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [N[i * 4], N[i * 4 + 1], N[i * 4 + 2]],
      [a, e, f] = [Math.abs(x), Math.abs(y), Math.abs(z)],
      side = e >= a && e >= f ? (y < 0 ? 1 : 0) : a >= f ? (x < 0 ? 3 : 2) : z < 0 ? 5 : 4;
    cube[(is[i] = points.of(of[i] * 6 + side))] = of[i];
  }
  const had = new Known(T),
    m = points.n,
    sum = new Float64Array(m * 11),
    idx = new Uint32Array(T * 3);
  /** The leaves that stay: which triangle, and how much larger. */
  const leaves: number[] = [];
  let t1 = 0;
  for (let t = 0; t < T * 3; t += 3) {
    const [i, j, k] = [I[t], I[t + 1], I[t + 2]],
      [ux, uy, uz, vx, vy, vz] = [P[j * 3] - P[i * 3], P[j * 3 + 1] - P[i * 3 + 1], P[j * 3 + 2] - P[i * 3 + 2], P[k * 3] - P[i * 3], P[k * 3 + 1] - P[i * 3 + 1], P[k * 3 + 2] - P[i * 3 + 2]],
      [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx],
      area = Math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-9;
    if (M[i * 4] === 255) {
      const large = Math.sqrt(area) / (0.45 * q),
        k = Math.min(1, large * large);
      if ((Math.imul(t + 1, 0x9e3779b1) >>> 0) / 4294967296 < k) leaves.push(t, 1 / Math.sqrt(k));
      continue;
    }
    // (what goes still gives its colour to what stays there)
    for (let c = 0; c < 3; c++) {
      const v = I[t + c],
        o = is[v] * 11;
      for (let e = 0; e < 3; e++) (sum[o + e] += area * N[v * 4 + e]), (sum[o + 3 + e] += area * C[v * 3 + e]);
      for (let e = 0; e < 4; e++) sum[o + 6 + e] += area * M[v * 4 + e];
      sum[o + 10] += area;
    }
    if (of[i] === of[j] || of[j] === of[k] || of[i] === of[k]) continue;
    const [a, e, f] = [is[i], is[j], is[k]],
      [p, q1, r] = a < e && a < f ? [a, e, f] : e < f ? [e, f, a] : [f, a, e],
      was = had.n;
    // (three numbers of up to 17 bits fit in one; where there are more points than that, a triangle may be there twice)
    if (m < 131072 && had.of((p * m + q1) * m + r) < was) continue;
    (idx[t1++] = a), (idx[t1++] = e), (idx[t1++] = f);
  }
  // (only the points that are still used)
  const now = new Int32Array(m).fill(-1),
    kept: number[] = [];
  for (let i = 0; i < t1; i++) {
    const p = idx[i];
    if (now[p] < 0) (now[p] = kept.length), kept.push(p);
    idx[i] = now[p];
  }
  const v = kept.length,
    all = v + (leaves.length / 2) * 3,
    ix = new Uint32Array(t1 + all - v),
    o: Built = { pos: new Float32Array(all * 3), nor: new Int8Array(all * 4), col: new Uint16Array(all * 3), more: new Uint8Array(all * 4), idx: ix };
  ix.set(idx.subarray(0, t1));
  for (let i = 0; i < all - v; i++) {
    const t = leaves[Math.floor(i / 3) * 2],
      k = leaves[Math.floor(i / 3) * 2 + 1],
      a = I[t + (i % 3)],
      to = v + i;
    ix[t1 + i] = to;
    for (let e = 0; e < 3; e++) {
      const m = (P[I[t] * 3 + e] + P[I[t + 1] * 3 + e] + P[I[t + 2] * 3 + e]) / 3;
      (o.pos[to * 3 + e] = m + k * (P[a * 3 + e] - m)), (o.col[to * 3 + e] = C[a * 3 + e]);
    }
    for (let e = 0; e < 4; e++) (o.nor[to * 4 + e] = N[a * 4 + e]), (o.more[to * 4 + e] = M[a * 4 + e]);
  }
  kept.forEach((p, i) => {
    const c = cube[p],
      s = p * 11,
      l = Math.hypot(sum[s], sum[s + 1], sum[s + 2]) || 1;
    for (let e = 0; e < 3; e++) (o.pos[i * 3 + e] = mid[c * 3 + e] / count[c]), (o.nor[i * 4 + e] = Math.round((127 * sum[s + e]) / l)), (o.col[i * 3 + e] = Math.round(sum[s + 3 + e] / sum[s + 10]));
    for (let e = 0; e < 4; e++) o.more[i * 4 + e] = Math.round(sum[s + 6 + e] / sum[s + 10]);
  });
  return o;
}
