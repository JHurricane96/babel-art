// Shapes that no block or tube will make, as a sculptor has them: lumps joined and worn into one another, hollows cut out of them.
// What is solid is given as a field (how far a place is from the surface, less than 0 inside); `carve` draws its skin in flat strokes,
// as fine as its triangles allow. The field also says how thick the thing is behind a place, and how shut in the place is.
import { type Mesh, add, along, clamp, cross, dot, len, mix, mul, norm, smooth, sub, tone, type V3 } from "./mesh";
import { h1 } from "./painted-kit";

/** How far a place is from the surface (m, near enough): less than 0 inside. */
export type Field = (p: V3) => number;

/** Two lumps as one, run together over `k` metres; `wedge`: what both have (a lump cut by a plane), its edge worn over `k`. */
export const join = (a: number, b: number, k: number) => Math.min(a, b) - (k > 0 ? (Math.max(k - Math.abs(a - b), 0) ** 2 / k) * 0.25 : 0),
  wedge = (a: number, b: number, k: number) => -join(-a, -b, k),
  /** An egg: its middle and half sizes. */
  egg = (p: V3, c: V3, r: V3) => {
    const q = sub(p, c),
      a = len([q[0] / r[0], q[1] / r[1], q[2] / r[2]]),
      b = len([q[0] / r[0] ** 2, q[1] / r[1] ** 2, q[2] / r[2] ** 2]);
    return b < 1e-9 ? -Math.min(...r) : (a * (a - 1)) / b;
  },
  /** A bone: from `a` to `b`, `ra` thick there and `rb` here. */
  bone = (p: V3, a: V3, b: V3, ra: number, rb: number) => {
    const d = sub(b, a),
      t = clamp(dot(sub(p, a), d) / Math.max(1e-9, dot(d, d)));
    return len(sub(p, along(a, d, t))) - (ra + (rb - ra) * t);
  },
  /** A box with worn edges, turned by `f` (its own x, y and z), `r` its half sizes. */
  crate = (p: V3, c: V3, r: V3, f: [V3, V3, V3], worn: number) => {
    const q = sub(p, c),
      d = f.map((x, i) => Math.abs(dot(q, x)) - r[i] + worn);
    return Math.hypot(Math.max(d[0], 0), Math.max(d[1], 0), Math.max(d[2], 0)) + Math.min(Math.max(d[0], d[1], d[2]), 0) - worn;
  };

const at3 = (x: number, y: number, z: number, s: number) => {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) + Math.imul(s, 1442695041)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
/** A soft wandering of a number through space, -1 to 1, over about a metre. */
export function drift([x, y, z]: V3, s = 0): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)],
    e = (t: number) => t * t * (3 - 2 * t),
    [u, v, w] = [e(x - i), e(y - j), e(z - k)];
  let n = 0;
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) n += at3(i + a, j + b, k + c, s) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w);
  return 2 * n - 1;
}
/** Hollows side by side with ridges between them, as melting or blown sand leaves: 0 on a ridge, up to 1 in the middle of a hollow; about a metre each. */
export function cups([x, y, z]: V3, s = 0): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  let one = 9,
    two = 9;
  for (let a = -1; a < 2; a++)
    for (let b = -1; b < 2; b++)
      for (let c = -1; c < 2; c++) {
        const [X, Y, Z] = [i + a, j + b, k + c],
          d = (X + at3(X, Y, Z, s) - x) ** 2 + (Y + at3(X, Y, Z, s + 1) - y) ** 2 + (Z + at3(X, Y, Z, s + 2) - z) ** 2;
        if (d < one) (two = one), (one = d);
        else if (d < two) two = d;
      }
  return clamp(Math.sqrt(two) - Math.sqrt(one));
}

/** How far a place is off a surface broken into flat faces, each tipped its own way, with steps between them: about -0.5 to 0.5; a face is about a metre across. */
export function chips([x, y, z]: V3, s = 0): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  let best = 9,
    out = 0;
  for (let a = -1; a < 2; a++)
    for (let b = -1; b < 2; b++)
      for (let c = -1; c < 2; c++) {
        const [X, Y, Z] = [i + a, j + b, k + c],
          d: V3 = [x - X - at3(X, Y, Z, s), y - Y - at3(X, Y, Z, s + 1), z - Z - at3(X, Y, Z, s + 2)],
          l = dot(d, d);
        if (l < best) (best = l), (out = dot(d, norm([at3(X, Y, Z, s + 3) - 0.5, at3(X, Y, Z, s + 4) - 0.5, at3(X, Y, Z, s + 5) - 0.5])) + 0.35 * (at3(X, Y, Z, s + 6) - 0.5));
      }
  return out;
}

export interface Skin {
  /** The colour at a place: which way it looks, how thick the thing is behind it (m, up to `through`), how open to the sky it is (0 to 1), which stroke. */
  look: (p: V3, n: V3, thick: number, open: number, k: number) => V3;
  /** How far in to look for its other side (m); 0 if nobody asks. */
  through?: number;
  /** 0: every stroke flat; 1: as smooth as the field. */
  soft?: number;
  /** How far strokes differ from one another in tone. */
  play?: number;
  /** The same thing without its small work: enough to ask how thick it is and how shut in, and much quicker. */
  rough?: Field;
  /** How wide the hollows are that count as shut in (m). */
  shut?: number;
  /** How much darker a place is for being shut in (0.5). */
  dim?: number;
  /** Pieces that touch neither the ground nor the rest may stay (they lie on something drawn another way). */
  loose?: boolean;
  /** Which way a place looks, if not straight out. */
  lean?: (p: V3, n: V3, thick: number) => V3;
}
/** Draws the skin of `f` between two corners in at most `most` triangles. What the corners cut off is left open: it is under the ground. */
export function carve(m: Mesh, f: Field, lo: V3, hi: V3, most: number, S: Skin) {
  const size = sub(hi, lo);
  let h = Math.cbrt((size[0] * size[1] * size[2]) / 24000),
    N: number[] = [],
    v = new Float32Array(0),
    first: { v: Float32Array; N: number[]; h: number } | undefined;
  const at = (i: number, j: number, k: number) => (i * (N[1] + 1) + j) * (N[2] + 1) + k,
    fill = () => {
      N = size.map((s) => Math.max(2, Math.ceil(s / h)));
      v = new Float32Array((N[0] + 1) * (N[1] + 1) * (N[2] + 1));
      // (far from its skin what the first, coarse look found is good enough)
      const q = first && first.h / h,
        near = (a: number, e: number) => Math.min(first!.N[e], Math.round(a / q!));
      for (let i = 0; i <= N[0]; i++) for (let j = 0; j <= N[1]; j++) for (let k = 0; k <= N[2]; k++) {
        const was = first ? first.v[(near(i, 0) * (first.N[1] + 1) + near(j, 1)) * (first.N[2] + 1) + near(k, 2)] : 0;
        v[at(i, j, k)] = first && Math.abs(was) > 2.4 * first.h ? was : f([lo[0] + i * h, lo[1] + j * h, lo[2] + k * h]);
        // (what comes to the end of its box is closed there: never a hole to look into)
        if (i < 2 || k < 2 || i === N[0] || j === N[1] || k === N[2]) v[at(i, j, k)] = Math.max(v[at(i, j, k)], 0.3 * h);
      }
      first ??= { v, N, h };
      let n = 0;
      for (let i = 1; i < N[0]; i++) for (let j = 1; j < N[1]; j++) for (let k = 1; k < N[2]; k++) {
        const a = v[at(i, j, k)] < 0;
        n += +(a !== v[at(i + 1, j, k)] < 0) + +(a !== v[at(i, j + 1, k)] < 0) + +(a !== v[at(i, j, k + 1)] < 0);
      }
      return n * 2;
    };
  // as fine as it may be: how many it takes goes with the square of how fine
  for (let t = 0, n = fill(); t < 5 && (n > most || (n < 0.8 * most && t < 3)); t++) (h *= Math.sqrt(n / (0.95 * most))), (n = fill());
  if (!S.loose) {
    // nothing floats: a chip that hangs on nothing is let go
    const seen = new Uint8Array(v.length),
      todo: number[] = [],
      [a, b] = [(N[1] + 1) * (N[2] + 1), N[2] + 1],
      low = Math.max(0, Math.ceil((0.12 - lo[1]) / h)),
      take = (q: number) => v[q] < 0 && !seen[q] && ((seen[q] = 1), todo.push(q));
    for (let i = 0; i <= N[0]; i++) for (let j = 0; j <= Math.min(N[1], low); j++) for (let k = 0; k <= N[2]; k++) take(at(i, j, k));
    while (todo.length) {
      const q = todo.pop()!,
        [i, j, k] = [Math.floor(q / a), Math.floor(q / b) % (N[1] + 1), q % b];
      if (i) take(q - a);
      if (i < N[0]) take(q + a);
      if (j) take(q - b);
      if (j < N[1]) take(q + b);
      if (k) take(q - 1);
      if (k < N[2]) take(q + 1);
    }
    for (let q = 0; q < v.length; q++) if (v[q] < 0 && !seen[q]) v[q] = 0.01 * h;
  }
  const g = S.rough ?? f,
    slope = (p: V3, e: number, d: number): V3 => norm([f([p[0] + e, p[1], p[2]]) - d, f([p[0], p[1] + e, p[2]]) - d, f([p[0], p[1], p[2] + e]) - d]),
    made = new Map<number, { p: V3; n: V3; thick: number; open: number }>(),
    /** The one point that a cell of the grid has on the skin. */
    point = (i: number, j: number, k: number) => {
      const key = at(i, j, k),
        was = made.get(key);
      if (was) return was;
      let p: V3 = [0, 0, 0],
        c = 0;
      const corner = (q: number): [V3, number] => {
        const [a, b, d] = [q & 1, (q >> 1) & 1, q >> 2];
        return [[a, b, d], v[at(i + a, j + b, k + d)]];
      };
      for (let q = 0; q < 8; q++) for (const e of [1, 2, 4]) {
        if (q & e) continue;
        const [A, x] = corner(q),
          [B, y] = corner(q | e);
        if (x < 0 !== y < 0) (p = add(p, mix(A, B, x / (x - y)))), c++;
      }
      p = [lo[0] + (i + p[0] / c) * h, lo[1] + (j + p[1] / c) * h, lo[2] + (k + p[2] / c) * h];
      // (on to the surface itself, which gives its edges back)
      for (let t = 0; t < 2; t++) {
        const d = f(p);
        if (Math.abs(d) > 0.02 * h) p = along(p, slope(p, h * 0.2, d), -clamp(d, -0.45 * h, 0.45 * h));
      }
      let n = slope(p, h * 0.3, f(p));
      const w = S.shut ?? 1.4,
        e = 0.6 * h;
      // (where it is thinner than one step of the grid its slope may point back into it)
      if (f(along(p, n, e)) < 0 && f(along(p, n, -e)) > 0) n = mul(n, -1);
      let open = 1,
        thick = S.through ?? 0;
      for (const [t, k] of [[0.18, 0.3], [0.45, 0.3], [1, 0.4]]) open -= (k * Math.max(0, w * t - g(along(p, n, w * t)))) / (w * t);
      if (S.through) for (let t = 1; t <= 6; t++) if (g(along(p, n, (-S.through * t) / 6)) > 0) {
        thick = (S.through * (t - 0.5)) / 6;
        break;
      }
      const o = { p, n, thick, open: clamp(open) };
      made.set(key, o);
      return o;
    },
    soft = S.soft ?? 0.4,
    play = S.play ?? 0.1;
  for (let i = 1; i < N[0]; i++) for (let j = 1; j < N[1]; j++) for (let k = 1; k < N[2]; k++) {
    const a = v[at(i, j, k)] < 0;
    for (const [e, b] of [[0, v[at(i + 1, j, k)]], [1, v[at(i, j + 1, k)]], [2, v[at(i, j, k + 1)]]]) {
      if (a === b < 0) continue;
      const q = e === 0 ? [point(i, j - 1, k - 1), point(i, j, k - 1), point(i, j, k), point(i, j - 1, k)] : e === 1 ? [point(i - 1, j, k - 1), point(i, j, k - 1), point(i, j, k), point(i - 1, j, k)] : [point(i - 1, j - 1, k), point(i, j - 1, k), point(i, j, k), point(i - 1, j, k)];
      // (which way round its corners go, seen from outside, is known from the grid, however thin it is there)
      const s = a === (e !== 1) ? 1 : -1,
        face = (A: number, B: number, C: number) => mul(cross(sub(q[B].p, q[A].p), sub(q[C].p, q[A].p)), s),
        id = i * 7.3 + j * 3.1 + k * 5.7 + e * 1.9,
        own = 1 + play * (h1(id) - 0.5),
        all = norm(mul(cross(sub(q[2].p, q[0].p), sub(q[3].p, q[1].p)), s)),
        V = q.map((x) => {
          const d = norm(mix(all, x.n, soft));
          return { x, to: S.lean ? S.lean(x.p, d, x.thick) : d, c: tone(S.look(x.p, x.n, x.thick, x.open, id), own), at: -1 };
        }),
        flat = ([A, B, C]: number[], [D, E, F]: number[]) => dot(norm(face(A, B, C)), norm(face(D, E, F))),
        [one, two] = [[[0, 1, 2], [0, 2, 3]], [[0, 1, 3], [1, 2, 3]]];
      // folded along whichever way across it lies flatter
      for (const t of flat(one[0], one[1]) >= flat(two[0], two[1]) ? one : two) {
        const n = face(t[0], t[1], t[2]);
        if (len(n) < 1e-10) continue;
        const [A, B, C] = t.map((c) => {
          const o = V[c],
            off = dot(o.to, norm(n)),
            put = (to: V3) => m.v(o.x.p, o.c, to, 0, 1 - (S.dim ?? 0.5) * (1 - o.x.open));
          // (a normal that points away from its own face would have it turned over and lit from behind)
          if (off < 0.12) return put(norm(along(o.to, norm(n), 0.12 - off)));
          return o.at < 0 ? (o.at = put(o.to)) : o.at;
        });
        m.tri(A, B, C);
      }
    }
  }
}
/** The first place where a line from `p` along `d` goes into it, or nothing within `far` metres. */
export function meet(f: Field, p: V3, d: V3, far: number): V3 | undefined {
  for (let t = 0; t < far; ) {
    const q = along(p, d, t),
      s = f(q);
    if (s < 0.01) return q;
    t += Math.max(0.03, 0.7 * s);
  }
  return undefined;
}
export { smooth };
