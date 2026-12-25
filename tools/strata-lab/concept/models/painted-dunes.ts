// What stands up out of the sand: the bones of something enormous.
// (Everything here is stained by the sand where it goes into it, so that no foot shows: `SAND` is the page's own.)
import { Mesh, UP, add, along, clamp, cross, dot, hex, lerp, len, mix, mul, norm, rng, smooth, sub, tone, type V3 } from "./mesh";
import { TAU, ramp } from "./painted";
import { colours, curve, detailOf, h1, habitOf, mottle, tall } from "./painted-kit";
import type { Model } from "./types";

const SAND = hex("#b98a58"),
  BONE = colours("#6d6152", "#978b79", "#b9b0a0", "#d3cdc0", "#e4e0d6");

// ------------------------------------------------------------ bones

export interface Rod {
  /** Along its middle, from its root to its end. */
  p: V3[];
  /** Half as wide and half as thick, along it. */
  w: (s: number) => number;
  t: (s: number) => number;
  /** Which way its flat side looks. */
  face: V3;
  rows: number;
  sides: number;
}
/** Bleached above, stained by the sand below, cracked along its length, darker where it is hollow. */
const boneWhite = (H: number, ph: number) => (p: V3, line: number, inner: number) => {
  const crack = smooth(0.62, 0.95, Math.sin(line * 5.1 + ph + 0.5 * Math.sin(p[1] * 1.7 + ph)) * Math.sin(p[1] * 0.9 + line * 2.3 + ph * 2)),
    c = ramp(BONE, clamp(0.5 + 0.42 * smooth(0, 0.75 * H, p[1]) - 0.4 * inner - 0.45 * crack));
  return mix(tone(c, mottle(p, 1.1, ph)), SAND, 0.85 * (1 - smooth(0.02 * H, 0.2 * H, p[1] + 0.03 * H * Math.sin(p[0] * 1.9 + p[2] * 2.3 + ph))));
};
/** The colour of bone at a place: which line along it, and how hollow it is there (0 to 1). */
export type White = (p: V3, line: number, inner: number) => V3;
/** A long flat bone, its edges round; worn thin and split where it ends. */
export function rod(m: Mesh, B: Rod, white: White, id: number) {
  const rings: number[][] = [];
  for (let i = 0; i <= B.rows; i++) {
    const s = i / B.rows,
      c = curve(B.p, s),
      t = norm(sub(curve(B.p, Math.min(1, s + 0.02)), curve(B.p, Math.max(0, s - 0.02)))),
      a = norm(sub(B.face, mul(t, dot(B.face, t)))),
      b = cross(t, a),
      [w, h] = [B.w(s), B.t(s)];
    rings.push(
      Array.from({ length: B.sides }, (_, k) => {
        const q = ((k + 0.5) / B.sides) * TAU,
          [x, y] = [Math.cos(q), Math.sin(q)],
          d = norm(add(mul(b, x / w), mul(a, y / h)));
        // (a furrow runs along its inner side)
        return m.v(add(c, add(mul(b, x * w), mul(a, y * h * (y < -0.8 && B.sides > 5 ? 0.6 : 1)))), white(add(c, mul(a, y * h)), k + id * 7, y < -0.5 ? 0.55 : 0), d, 0, y < -0.5 ? 0.7 : 1);
      }),
    );
  }
  for (let i = 0; i < B.rows; i++) for (let k = 0; k < B.sides; k++) m.quad(rings[i][k], rings[i][(k + 1) % B.sides], rings[i + 1][(k + 1) % B.sides], rings[i + 1][k]);
  // where it is broken off one sees the marrow
  const end = curve(B.p, 1),
    t = norm(sub(end, curve(B.p, 0.97))),
    o = m.v(along(end, t, 0.3 * B.t(1)), BONE[0], t, 0, 0.8);
  for (let k = 0; k < B.sides; k++) m.tri(rings[B.rows][k], rings[B.rows][(k + 1) % B.sides], o);
}
/** One of the back's bones: a waisted drum, a blade that stands up from it leaning back, a wing to either side. `d` along the back, `u` up from it. */
export function vertebra(m: Mesh, c: V3, d: V3, u: V3, r: number, half: number, blade: number, wing: number, detail: number, white: White, id: number) {
  const s = norm(cross(d, u)),
    n = [4, 6, 9][detail],
    at = (x: number, y: number, z: number) => add(c, add(mul(d, x * half), add(mul(u, y * r), mul(s, z * r)))),
    prof: [number, number][] = detail ? [[-1, 0.95], [-0.8, 1], [0, 0.7], [0.8, 1], [1, 0.95]] : [[-1, 0.92], [1, 0.92]],
    rings = prof.map(([x, q]) => Array.from({ length: n }, (_, k) => {
      const a = ((k + 0.5) / n) * TAU,
        [y, z] = [Math.sin(a), Math.cos(a)];
      return m.v(at(x, y * q, z * q), white(at(x, y * q, z * q), k + id * 3, q < 0.8 ? 0.35 : 0), norm(add(add(mul(u, y), mul(s, z)), mul(d, x * 0.8))), 0, q < 0.8 ? 0.75 : 1);
    }));
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) m.quad(rings[i][k], rings[i][(k + 1) % n], rings[i + 1][(k + 1) % n], rings[i + 1][k]);
  // its two faces, dished
  if (detail) for (const e of [0, rings.length - 1]) {
    const o = mul(d, e ? 1 : -1),
      mid = m.v(at(e ? 0.85 : -0.85, 0, 0), white(at(0, 0, 0), id, 0.8), o, 0, 0.7),
      rim = Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * TAU; const p = at(prof[e][0], Math.sin(a) * prof[e][1], Math.cos(a) * prof[e][1]); return m.v(p, white(p, k, 0), o, 0, 1); });
    for (let k = 0; k < n; k++) m.tri(rim[k], rim[(k + 1) % n], mid);
  }
  const back = norm(add(u, mul(d, -0.45))),
    rows = [1, 2, 4][detail],
    sides = [3, 4, 6][detail];
  if (blade > 0.3) rod(m, { p: [at(-0.1, 0.8, 0), add(at(-0.1, 0.8, 0), mul(back, blade * r * 0.5)), add(at(-0.2, 0.8, 0), mul(back, blade * r))], w: (q) => r * lerp(0.44, 0.6, q) * (q > 0.95 ? 0.8 : 1), t: (q) => r * lerp(0.17, 0.1, q), face: s, rows, sides }, white, id);
  if (wing > 0.3) for (const e of [-1, 1]) rod(m, { p: [at(0, 0.45, 0.7 * e), at(-0.1, 0.55, (0.8 + 0.5 * wing) * e), at(-0.25, 0.5, (0.8 + wing) * e)], w: (q) => r * lerp(0.34, 0.24, q), t: () => r * 0.12, face: u, rows: Math.max(1, rows - 1), sides: Math.min(sides, 5) }, white, id + e);
}
/** How it lies, by habit. `spine`: the back's middle line, along x, y and z in shares of its height, buried where y is low; ribs from `a` to `b` of the way along it.
 * `up`: it lies on its back, its ribs open to the sky; else they come down from it like rafters. */
interface Lie {
  h: [number, number];
  spine: V3[];
  /** How thick the back's bones are, a share of its height. */
  r: number;
  ribs: { a: number; b: number; n: number; long: number; wide: number; up: boolean; sides: number[]; lost?: number[] };
  blade: number;
}
const LIES: Lie[] = [
  // on its back: a hall without a roof, the tail going off under the sand and up again
  { h: [6, 7.5], spine: [[-1.7, -0.2, 0.25], [-1.1, -0.1, 0.05], [-0.4, -0.06, 0], [0.35, -0.12, 0.02], [0.9, 0.0, 0.15], [1.35, 0.16, 0.4], [1.75, 0.0, 0.75], [2.1, -0.2, 1.05]], r: 0.085, ribs: { a: 0.08, b: 0.56, n: 9, long: 1, wide: 0.56, up: true, sides: [-1, 1], lost: [5, 14] }, blade: 0.9 },
  // as it stood: the back high up, the ribs come down from it, and one can go in under them
  { h: [6.5, 8], spine: [[-1.9, -0.15, 0.3], [-1.45, 0.3, 0.15], [-0.95, 0.66, 0.04], [-0.3, 0.8, 0], [0.4, 0.74, 0], [0.95, 0.46, -0.08], [1.4, 0.1, -0.25], [1.8, -0.2, -0.5]], r: 0.085, ribs: { a: 0.27, b: 0.66, n: 8, long: 0.86, wide: 0.5, up: false, sides: [-1, 1], lost: [6, 13, 15] }, blade: 1.9 },
  // on its side: one row of ribs, leaning over
  { h: [7, 9], spine: [[-1.6, 0.05, -0.2], [-1, 0.02, -0.05], [-0.2, 0.02, 0], [0.5, -0.02, -0.02], [1.1, -0.12, -0.2], [1.5, -0.05, -0.45], [1.8, 0.05, -0.8]], r: 0.075, ribs: { a: 0.1, b: 0.7, n: 11, long: 1.05, wide: 0.62, up: true, sides: [1], lost: [3] }, blade: 0.7 },
  // hardly more than the back: over the sand and under it, three times
  { h: [3.4, 4.4], spine: [[-3.4, -0.3, 0.3], [-2.6, 0.34, 0.1], [-1.9, 0.5, -0.1], [-1.2, -0.2, -0.15], [-0.6, -0.25, 0], [0.2, 0.5, 0.2], [0.9, 0.42, 0.3], [1.5, -0.3, 0.2], [2.2, -0.05, -0.1], [2.7, 0.16, -0.35], [3.3, -0.3, -0.7]], r: 0.15, ribs: { a: 0.44, b: 0.62, n: 4, long: 0.72, wide: 0.42, up: false, sides: [-1, 1], lost: [2, 7] }, blade: 2.6 },
  // a dune has gone over one end of it: ribs from tall to hardly showing
  { h: [7, 8.5], spine: [[-1.5, 0.0, 0.05], [-0.8, -0.04, 0], [0, -0.16, 0], [0.7, -0.38, 0.03], [1.4, -0.66, 0.1]], r: 0.085, ribs: { a: 0.06, b: 0.95, n: 12, long: 1, wide: 0.55, up: true, sides: [-1, 1], lost: [7, 8, 19] }, blade: 0.9 },
  // what is left of one: three great ribs and a few of the back's bones, lying about
  { h: [6.5, 8.5], spine: [[-1.1, -0.02, -0.1], [-0.5, 0.0, 0], [0.1, -0.06, 0.04], [0.8, 0.02, 0.3]], r: 0.095, ribs: { a: 0.12, b: 0.62, n: 4, long: 1, wide: 0.6, up: true, sides: [-1, 1], lost: [2, 3, 5, 7] }, blade: 1 },
];
const bones: Model = (seed, P) => {
  const R = rng(Math.floor(seed) * 947 + 29),
    detail = detailOf(P),
    habit = habitOf(seed),
    L = LIES[habit],
    H = tall(P, R, ...L.h),
    ph = R() * 9,
    m = new Mesh("solid"),
    white = boneWhite(H, ph),
    // (set down about the middle of what shows of it)
    [cx, cz] = [[0, -0.03], [-0.14, 0.05], [0.1, -0.44], [-0.12, -0.3], [-0.16, -0.02], [-0.3, -0.1]][habit],
    line = L.spine.map((p): V3 => [(p[0] - cx) * H, p[1] * H, (p[2] - cz) * H]),
    at = (s: number) => curve(line, s),
    way = (s: number) => norm(sub(at(Math.min(1, s + 0.02)), at(Math.max(0, s - 0.02)))),
    B = L.ribs,
    // it narrows to both ends, more toward the tail
    thick = (s: number) => L.r * H * (0.5 + 0.5 * smooth(0, 0.22, s)) * (1 - 0.62 * smooth(0.5, 1, s)),
    /** Each as long as it is thick, nearly: they touch, and grow small toward the tail. */
    full = line.slice(1).reduce((q, p, i) => q + len(sub(p, line[i])), 0) * 1.06,
    links: { s: number; half: number }[] = [];
  for (let s = 0.004; s < 0.99; ) {
    const half = thick(s) * [1.7, 0.98, 0.92][detail];
    links.push({ s: s + half / full, half });
    s += (2.04 * half) / full;
  }
  links.forEach(({ s, half }, i) => {
    if (s > 1) return;
    const c = at(s),
      r = thick(s) * [1.1, 1, 1][detail];
    if (c[1] < -1.2 * r - (B.up ? 0 : L.blade * r)) return;
    // (each has shifted a little; one or two have rolled away)
    const e = (k: number) => h1(i * 3.1 + k * 1.7 + ph),
      d = norm(add(way(s), [0, 0.1 * (e(1) - 0.5), 0.16 * (e(2) - 0.5)])),
      side = norm(cross(UP, d)),
      roll = 0.35 * (e(3) - 0.5) + (B.up ? (habit === 2 ? 1.2 : Math.PI) : 0),
      up0 = norm(cross(d, side)),
      up1 = mul(up0, up0[1] < 0 ? -1 : 1),
      u = norm(add(mul(up1, Math.cos(roll)), mul(side, Math.sin(roll))));
    vertebra(m, add(c, [0, 0.1 * r * (e(4) - 0.5), 0.16 * r * (e(5) - 0.5)]), d, u, r, half, L.blade * (0.85 + 0.3 * e(6)) * (0.55 + 0.45 * Math.sin(Math.PI * clamp(0.1 + 1.1 * s))), 0.9 * (1 - smooth(0.6, 0.95, s)), detail, white, i);
  });
  // the ribs
  let id = 0;
  for (let i = 0; i < B.n; i++)
    for (const e of B.sides) {
      const lost = B.lost?.includes(id++);
      const u = B.n > 1 ? i / (B.n - 1) : 0.5,
        s = lerp(B.a, B.b, u),
        c = at(s),
        d = way(s),
        o = norm(cross(UP, d)),
        q = (k: number) => h1(i * 5.3 + e * 2.7 + k * 1.3 + ph),
        // longest a third of the way along
        big = (0.62 + 0.38 * Math.sin(Math.PI * clamp(0.18 + 0.72 * u) ** 0.8)) * (0.94 + 0.12 * q(1)),
        long = B.long * H * big,
        wide = B.wide * H * big * (0.92 + 0.16 * q(2)),
        lean = 0.16 * (q(3) - 0.5) - 0.12,
        /** From the back out and round: `x` out to the side, `y` along its height, `z` along the body. */
        to = (x: number, y: number, z = 0): V3 => add(c, add(mul(o, e * x * wide), add([0, y * long * (B.up ? 1 : -1), 0], mul(d, (z + lean * y - 0.24 * y * y) * long)))),
        full = B.up
          ? habit === 2
            ? [to(0, 0), to(0.55, 0.16), to(0.98, 0.48), to(0.95, 0.8), to(0.55, 1.02)]
            : [to(0, 0), to(0.6, 0.06), to(0.98, 0.34), to(0.98, 0.68), to(0.66, 0.96), to(0.4, 1.06)]
          : [to(0, -0.02), to(0.45, 0.02), to(0.9, 0.3), to(1, 0.68), to(0.86, 1.04)],
        // (broken off, or whole)
        cut = lost ? 0.3 + 0.3 * q(4) : q(5) < 0.25 ? 0.82 : 1,
        p = Array.from({ length: 6 }, (_, k) => curve(full, (k / 5) * cut)),
        w = 0.027 * H * (0.8 + 0.4 * big) * [1.25, 1.1, 1][detail];
      rod(m, { p, w: (t) => w * (0.75 + 0.55 * Math.sin(Math.PI * clamp(0.15 + 0.6 * t))) * (1 - 0.72 * smooth(0.62, 1.02, t * cut)), t: (t) => w * 0.62 * (1 - 0.3 * t), face: add(mul(o, e), [0, 0.02, 0]), rows: [4, 8, 15][detail], sides: [3, 5, 8][detail] }, white, id);
      // what broke off lies by it
      if (lost && detail && cut < 0.55) {
        const f = add(c, add(mul(o, e * wide * (1.15 + 0.4 * q(6))), mul(d, long * 0.2 * (q(7) - 0.5)))),
          g = norm(add(mul(d, q(8) - 0.5), mul(o, 0.4 * (q(9) - 0.5)))),
          l = long * 0.24;
        rod(m, { p: [[f[0] - g[0] * l, 0.02 * H, f[2] - g[2] * l], [f[0], 0.075 * H, f[2]], [f[0] + g[0] * l, -0.03 * H, f[2] + g[2] * l]], w: (t) => w * (1.1 - 0.5 * t), t: () => w * 0.5, face: UP, rows: [2, 4, 7][detail], sides: [3, 5, 8][detail] }, white, id + 50);
      }
    }
  return m.done();
};

export const DUNE_BUDGET: Record<string, number[]> = { bones: [1100, 4900, 12500] };
export const DUNE_THINGS: Record<string, Model> = { bones };
