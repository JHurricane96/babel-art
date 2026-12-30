// What the painted things of particular countries share (painted-dry.ts and its fellows): flat faces with a colour of their
// own, beds of rock, fluted stems, leaves and strokes. (The trees' own kit is painted.ts, the rocks' painted-rocks.ts.)
import { Mesh, UP, add, along, clamp, cross, dot, hex, lerp, len, mix, mul, norm, rng, smooth, sub, tone, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import type { Params } from "./types";

export type Rand = () => number;
export const r_ = (R: Rand, a: number, b: number) => a + (b - a) * R(),
  /** The same number for the same place, 0 to 1. */
  h1 = (x: number) => (((Math.sin(x * 127.1 + 3.3) * 43758.5453) % 1) + 1) % 1,
  habitOf = (seed: number) => ((Math.floor(seed) % 6) + 6) % 6,
  colours = (...c: string[]) => c.map(hex),
  detailOf = (P: Params) => Math.round(clamp(Number(P.detail ?? 1), 0, 2)),
  /** How tall: as asked, or the seed's own between `a` and `b`. (The number is drawn either way: the rest must not change with it.) */
  tall = (P: Params, R: Rand, a: number, b: number) => {
    const own = r_(R, a, b);
    return P.h === undefined ? own : Number(P.h);
  },
  /** Straight across `d`, level. */
  across = (d: V3, az = 0): V3 => (Math.abs(d[1]) > 0.97 ? azel(az + Math.PI / 2, 0) : norm(cross(UP, d)));

/** A smooth curve through points, s from 0 to 1. */
export function curve(ps: V3[], s: number): V3 {
  const x = clamp(s) * (ps.length - 1),
    i = Math.min(ps.length - 2, Math.floor(x)),
    f = x - i,
    q = (k: number) => ps[clamp(k, 0, ps.length - 1)],
    [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)];
  return [0, 1, 2].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * f + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * f * f + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * f ** 3)) as V3;
}

/** A flat face through `ps`, in order round it, on the side `out` looks to. `c`: its colour, or its colour at a place. */
export function facet(m: Mesh, ps: V3[], out: V3, c: V3 | ((p: V3, i: number) => V3), open: number | ((p: V3) => number) = 1, soft = 0) {
  let n: V3 = [0, 0, 0];
  for (let i = 1; i + 1 < ps.length; i++) n = add(n, cross(sub(ps[i], ps[0]), sub(ps[i + 1], ps[0])));
  if (len(n) < 1e-10) return;
  n = norm(n);
  if (dot(n, out) < 0) n = mul(n, -1);
  if (soft) n = norm(add(n, mul(norm(out), soft)));
  const v = ps.map((p, i) => m.v(p, typeof c === "function" ? c(p, i) : c, n, 0, typeof open === "function" ? open(p) : open));
  for (let i = 1; i + 1 < v.length; i++) m.tri(v[0], v[i], v[i + 1]);
}

/** A four-sided face, near enough to need more than one stroke: `n` by `n` pieces, broken in and out by `rough` (m), the same where two meet. */
export function panel(m: Mesh, [a, b, c, d]: V3[], out: V3, col: (p: V3, i: number) => V3, open: number, soft: number, n: number, rough: number) {
  const o = norm(out),
    P = Array.from({ length: n + 1 }, (_, i) =>
      Array.from({ length: n + 1 }, (_, j) => {
        const p = mix(mix(a, b, i / n), mix(d, c, i / n), j / n),
          key = Math.round(p[0] * 97) * 1.31 + Math.round(p[1] * 97) * 2.17 + Math.round(p[2] * 97) * 3.7;
        // (its corners stay: they are the bed's outline)
        return (i % n || j % n) ? along(p, o, rough * 2 * (h1(key) - 0.5)) : p;
      }),
    );
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) facet(m, [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]], out, (p, k) => tone(col(p, k), 0.95 + 0.1 * h1(i * 3.3 + j * 7.1 + a[0] * 5 + a[1] * 9)), open, soft);
}

/** A broken stone, sunk in the ground a little: eight corners pushed about, flat faces. 12 triangles; `plain` 5. */
export function chunk(m: Mesh, c: V3, r: V3, seed: number, col: V3, plain = false) {
  const a0 = h1(seed) * TAU,
    n = plain ? 3 : 4,
    ring = (y: number, k: number, q: number) => Array.from({ length: n }, (_, i): V3 => {
      const a = a0 + ((i + 0.5 * (h1(seed * 3 + i * 7 + k) - 0.5)) / n) * TAU,
        w = q * (0.8 + 0.4 * h1(seed * 5 + i * 3 + k * 11));
      return [c[0] + Math.cos(a) * r[0] * w, c[1] + y * r[1] * (0.85 + 0.3 * h1(seed + i * 5 + k)), c[2] + Math.sin(a) * r[2] * w];
    }),
    lo = ring(-0.8, 1, 1),
    hi = ring(0.7, 2, 0.72),
    shade = (i: number) => (p: V3) => tone(col, (0.88 + 0.24 * h1(seed * 9 + i)) * (1 - 0.3 * (1 - smooth(-0.2, 0.7, (p[1] - c[1]) / r[1]))));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    facet(m, [lo[i], hi[i], hi[j], lo[j]], sub(mix(lo[i], lo[j], 0.5), c), shade(i), 0.8);
  }
  facet(m, hi, UP, shade(9), 1);
}

/** A bed of rock: from height `a` to `b`, how hard (1 stands out, 0 is worn back), its colour. */
export interface Bed {
  a: number;
  b: number;
  hard: number;
  c: V3;
}
/** The colours banded stone comes in, about one of its own: pale, its own, rust, and a dark one. */
export const bandsOf = (tint?: string): V3[] => {
  const c = hex(tint ?? "#87756a");
  return [mix(c, hex("#bdb4a2"), 0.75), mix(c, hex("#a39382"), 0.35), c, mix(c, hex("#715044"), 0.6), mix(c, hex("#473f40"), 0.6)];
};
/** Mottling as a brush leaves it: about 1, softly lighter and darker over patches `size` (m) across. */
export const mottle = (p: V3, size: number, ph: number) => {
  const [x, y, z] = mul(p, 1 / size);
  return 1 + 0.09 * Math.sin(x * 2.3 + y * 1.1 + ph) * Math.sin(z * 2.7 - y * 1.7 + ph * 1.7) + 0.07 * Math.sin(x * 5.1 - y * 3.7 + ph * 2.3) * Math.sin(z * 4.3 + y * 2.9 + ph);
};
/** Beds from `y0` to `y1`: a few massive ones, packs of thin soft ones between, colours wandering up through the bands. */
export function bedded(R: Rand, y0: number, y1: number, n: number, cs: V3[]): Bed[] {
  const w = Array.from({ length: n }, (_, i) => (i % 3 === 1 ? r_(R, 0.16, 0.4) : i % 3 === 2 ? r_(R, 0.3, 0.9) : r_(R, 1.3, 3.2))),
    all = w.reduce((a, b) => a + b);
  let y = y0,
    k = 1.5 + R();
  return w.map((q, i) => {
    const a = y;
    y += ((y1 - y0) * q) / all;
    k = clamp(k + r_(R, -1.3, 1.3), 0, cs.length - 1);
    const soft = i % 3 === 1,
      at = soft ? (R() < 0.6 ? r_(R, 0, 0.3) : r_(R, 0.75, 1)) : k / (cs.length - 1);
    return { a, b: y, hard: soft ? r_(R, 0, 0.35) : i % 3 ? r_(R, 0.4, 0.75) : r_(R, 0.65, 1), c: tone(ramp(cs, at), r_(R, 0.94, 1.05)) };
  });
}
/** The same beds, fewer: neighbours taken together. */
export const fewer = (beds: Bed[], n: number): Bed[] =>
  Array.from({ length: Math.min(n, beds.length) }, (_, i) => {
    const g = beds.slice(Math.round((i * beds.length) / Math.min(n, beds.length)), Math.round(((i + 1) * beds.length) / Math.min(n, beds.length))),
      a = g[0].a,
      b = g[g.length - 1].b,
      by = (f: (x: Bed) => number) => g.reduce((s, x) => s + f(x) * (x.b - x.a), 0) / (b - a);
    return { a, b, hard: by((x) => x.hard), c: [0, 1, 2].map((e) => by((x) => x.c[e])) as V3 };
  });

export interface Stem {
  /** Where its middle is, and how thick it is (m), `s` of the way along. */
  at: (s: number) => V3;
  r: (s: number) => number;
  /** Where along it the rings are, first to last. */
  rows: number[];
  /** How many pleats, how deep (a share of its thickness), and how they turn along it. */
  ribs: number;
  deep: number;
  turn?: number;
  /** Colours from the furrows to the crests. */
  cs: V3[];
  /** What is done to a colour at a place: corky at the foot, scarred. `crest` 1 on a rib, 0 between. */
  mark?: (c: V3, s: number, k: number, crest: number, p: V3) => V3;
  /** Without pleats: this many plain sides. */
  plain?: number;
}
/** A fluted stem, a cactus's: crests in the light, furrows in the dark. */
export function pleated(m: Mesh, S: Stem) {
  const n = S.plain ?? S.ribs * 2,
    rings: number[][] = [];
  let nx: V3 | undefined;
  S.rows.forEach((s, i) => {
    const c = S.at(s),
      t = norm(sub(S.at(Math.min(1, s + 0.02)), S.at(Math.max(0, s - 0.02)))),
      r = S.r(s);
    nx = norm(nx ? sub(nx, mul(t, dot(nx, t))) : cross(t, Math.abs(t[1]) < 0.9 ? UP : [1, 0, 0]));
    const ny = cross(t, nx),
      e = 0.03,
      // how it narrows says how far its side looks up
      fall = clamp((S.r(Math.max(0, s - e)) - S.r(Math.min(1, s + e))) / Math.max(1e-6, len(sub(S.at(Math.min(1, s + e)), S.at(Math.max(0, s - e))))), -2, 6);
    if (r < 0.004) return void rings.push([m.v(c, S.mark ? S.mark(ramp(S.cs, 0.6), s, 0, 0.5, c) : ramp(S.cs, 0.6), t, 0, 1)]);
    rings.push(
      Array.from({ length: n }, (_, k) => {
        const crest = S.plain ? 0.5 : k % 2 ? 0 : 1,
          a = ((k + 0.12 * Math.sin(k * 3.7)) / n) * TAU + (S.turn ?? 0) * s,
          d = along([0, 0, 0], nx!, Math.cos(a), ny, Math.sin(a)),
          p = along(c, d, r * (S.plain ? 1 : crest ? 1 : 1 - S.deep)),
          col = ramp(S.cs, S.plain ? 0.52 : crest ? 0.84 + 0.14 * Math.sin(k * 2.1 + i) : 0.12);
        return m.v(p, S.mark ? S.mark(col, s, k, crest, p) : col, norm(add(d, mul(t, fall))), 0, S.plain ? 0.85 : crest ? 1 : 0.55);
      }),
    );
  });
  for (let i = 0; i + 1 < rings.length; i++) {
    const [a, b] = [rings[i], rings[i + 1]];
    for (let k = 0; k < n; k++) {
      const q = (k + 1) % n;
      if (a.length === 1 && b.length === 1) continue;
      if (b.length === 1) m.tri(a[k], a[q], b[0]);
      else if (a.length === 1) m.tri(a[0], b[q], b[k]);
      else m.quad(a[k], a[q], b[q], b[k]);
    }
  }
}
/** Rings for a stem that ends in a dome: `n` up the shaft, `dome` over its end; its thickness there follows `end` (the share of its length the dome takes). */
export const domed = (n: number, dome: number, end: number, r: (s: number) => number) => ({
  rows: [...Array.from({ length: n + 1 }, (_, i) => ((1 - end) * i) / n), ...Array.from({ length: dome }, (_, i) => 1 - end + end * Math.sin(((i + 1) / dome) * (Math.PI / 2)))],
  r: (s: number) => r(s) * (s <= 1 - end ? 1 : Math.sqrt(Math.max(0, 1 - ((s - 1 + end) / end) ** 2))),
});
/** One triangle: from `a` to `b`, `w` wide at `a`; seen from both sides. */
export function dab(m: Mesh, a: V3, b: V3, side: V3, w: number, n: V3, ca: V3, cb: V3, wa = 0, wb = 0, open = 1) {
  m.tri(m.v(along(a, side, w / 2), ca, n, wa, open), m.v(b, cb, n, wb, open), m.v(along(a, side, -w / 2), ca, n, wa, open));
}
export { lerp, rng };
