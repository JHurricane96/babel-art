// A floating island one can walk on, by itself: its body, from its top's turf over the broken rim to the rock that hangs below (docs/strata-islands.md). In its own metres: x and z from its middle, y from the height its
// top lies at on the whole. `ISLE.top` says how high the ground is on it at a place, for whoever will stand there. One shape at any distance: it does not change as one comes near.
import type { MeshData, Model } from "../concept/models/types";
import { fbm, hash2, smooth, vnoise } from "../vista/common";

type V3 = [number, number, number];
const TAU = 6.283185307,
  mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  tone = (c: V3, k: number): V3 => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)],
  hex = (h: string): V3 => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as V3;
/** What an island is by its number, `wide` metres across. */
export class Isle {
  readonly R: number;
  /** The masses that hang below: where, how deep (m), how wide. */
  private hangs: [number, number, number, number][];
  private o: number;
  constructor(readonly seed: number, readonly wide: number) {
    const h = (k: number) => hash2(seed, k, 911);
    this.R = wide / 2;
    this.o = 37.7 * h(0) + 100;
    const n = 4 + Math.floor(3 * h(1)),
      a0 = TAU * h(2);
    this.hangs = Array.from({ length: n }, (_, i) => {
      const a = a0 + (i * TAU) / Math.max(1, n - 1) + 0.7 * h(10 + i),
        far = i ? this.R * (0.3 + 0.3 * h(20 + i)) : this.R * 0.14;
      return [Math.cos(a) * far, Math.sin(a) * far, this.R * (i ? 0.3 + 0.32 * h(30 + i) : 0.74), this.R * (i ? 0.3 + 0.2 * h(40 + i) : 0.85)];
    });
  }
  /** How far out its edge is that way: no circle, with bays, and bitten where blocks have fallen. */
  edge(a: number) {
    const c = Math.cos(a), s = Math.sin(a), o = this.o,
      slow = fbm(c * 1.15 + o, s * 1.15 + o, 912, 3) - 0.5,
      bite = Math.max(0, vnoise(c * 5.5 + o, s * 5.5 - o, 913) - 0.62) * 0.36,
      small = 0.05 * (vnoise(c * 15 + o, s * 15, 914) - 0.5);
    return this.R * (0.88 + 0.42 * slow - bite + small);
  }
  /** How high its ground is at a place (m): a slope to one side, swells, and lower toward the rim. */
  top(x: number, z: number) {
    const o = this.o * 9, q = Math.hypot(x, z) / this.edge(Math.atan2(z, x));
    return 0.09 * this.R * (fbm(x / 46 + o, z / 46, 915, 2) - 0.5) * 2 + 1.1 * (vnoise(x / 11 + o, z / 11, 916) - 0.5) - 1.6 * smooth(0.82, 1, q);
  }
  /** How far below its rim the rock ends there (m). */
  under(x: number, z: number) {
    let d = 0;
    for (const [cx, cz, deep, w] of this.hangs) {
      const k = Math.max(0, 1 - Math.hypot(x - cx, z - cz) / w);
      d = Math.max(d, deep * k ** 1.35) + 0.12 * Math.min(d, deep * k);
    }
    // (ribs and clefts that run down it, and beds that stand out)
    const o = this.o * 5, rib = 1 - 2 * Math.abs(fbm(x / 17 + o, z / 17, 917, 3) - 0.5);
    d = d * (0.72 + 0.42 * rib) + 3 * (vnoise(x / 6 + o, z / 6, 918) - 0.5);
    const bed = 7.5, f = d / bed, i = Math.floor(f);
    return Math.max(0, 0.45 * d + 0.55 * bed * (i + smooth(0.15, 0.75, f - i)));
  }
  /** How thick it is at the rim (m). */
  thick(a: number) {
    return this.R * (0.1 + 0.11 * vnoise(Math.cos(a) * 3 + this.o, Math.sin(a) * 3, 919));
  }
}
/** `wide`: metres across; `grass`, `dry`, `soil`, `rock`: its colours. */
export const isle: Model = (seed, P) => {
  const I = new Isle(seed, Number(P.wide ?? 120)),
    fine = Number(P.detail ?? 1) > 0 ? 1 : 0.5,
    N = Math.round(I.R * 2.9 * fine),
    pos: number[] = [], col: number[] = [], nor: number[] = [], open: number[] = [],
    grass = hex(String(P.grass ?? "#a99a45")), dry = hex(String(P.dry ?? "#c9b35c")), soil = hex(String(P.soil ?? "#7b5a3c")), rock = hex(String(P.rock ?? "#a88f74")), pale = hex("#cdb898"), deep = hex("#6d5f5a"), moss = hex("#5f7436"),
    /** Rows of points round it, each with its colour and how open it is to the sky; and between two of them faces, each nearly flat. */
    faces = (A: { p: V3; c: V3; o: number }[], B: { p: V3; c: V3; o: number }[], flat: number, smoothN: (p: V3) => V3) => {
      for (let i = 0; i < A.length; i++) {
        const j = (i + 1) % A.length;
        for (const t of [[A[i], A[j], B[j]], [A[i], B[j], B[i]]]) {
          const [a, b, c] = t.map((q) => q.p),
            u: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
            n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
          if (l < 1e-6) continue;
          // (its front is outside, whichever way its corners were told)
          const s0 = smoothN(a);
          if (n[0] * s0[0] + n[1] * s0[1] + n[2] * s0[2] < 0) (n[0] = -n[0]), (n[1] = -n[1]), (n[2] = -n[2]), t.reverse();
          for (const q of t) {
            const s = smoothN(q.p), w: V3 = [0, 1, 2].map((k) => (flat * n[k]) / l + (1 - flat) * s[k]) as V3, m = Math.hypot(...w) || 1;
            pos.push(...q.p), col.push(...q.c), nor.push(w[0] / m, w[1] / m, w[2] / m), open.push(q.o);
          }
        }
      }
    },
    angle = (i: number) => (i / N) * TAU,
    edges = Array.from({ length: N }, (_, i) => I.edge(angle(i)));
  // the top, ring by ring, closer toward the rim
  {
    const rings = Math.round((I.R / 4.2) * fine),
      row = (k: number) => Array.from({ length: N }, (_, i) => {
        const q = 1 - (1 - k / rings) ** 1.25, a = angle(i), x = Math.cos(a) * edges[i] * q, z = Math.sin(a) * edges[i] * q,
          c = mix(grass, dry, smooth(0.35, 0.7, vnoise(x / 13 + 50, z / 13, 921))),
          bare = smooth(0.9, 0.99, q + 0.12 * (vnoise(x / 4, z / 4, 922) - 0.5));
        return { p: [x, I.top(x, z), z] as V3, c: tone(mix(c, soil, bare), 0.9 + 0.2 * vnoise(x / 2.3, z / 2.3, 923)), o: 1 };
      }),
      up = (p: V3): V3 => { const e = 1.5, y = I.top(p[0], p[2]), n: V3 = [y - I.top(p[0] + e, p[2]), e, y - I.top(p[0], p[2] + e)], l = Math.hypot(...n); return [n[0] / l, n[1] / l, n[2] / l]; };
    let was = row(0);
    for (let k = 1; k <= rings; k++) {
      const now = row(k);
      faces(now, was, 0.1, up);
      was = now;
    }
  }
  // the rim: a lip of turf that hangs over, the face of its beds, and under it the rock that hangs
  {
    const say = (x: number, y: number, z: number, o: number) => {
        const f = y / 5.2 + 0.5 * vnoise(x / 31, z / 31, 924), i = Math.floor(f), c = mix(mix(rock, pale, hash2(i, seed, 925)), deep, smooth(-8, -0.62 * I.R, y));
        return { p: [x, y, z] as V3, c: tone(mix(c, moss, 0.55 * smooth(0.52, 0.75, vnoise(x / 7, z / 7, 926)) * smooth(-0.3 * I.R, -2, y)), (f - i > 0.86 ? 0.72 : 1) * (0.9 + 0.2 * hash2(Math.round(x * 3), Math.round(z * 3 + y), 927))), o };
      },
      out = (p: V3): V3 => { const l = Math.hypot(p[0], p[2]) || 1; return [p[0] / l, -0.35, p[2] / l]; },
      face = 6,
      rows: { p: V3; c: V3; o: number }[][] = [];
    for (let k = 0; k <= face; k++)
      rows.push(Array.from({ length: N }, (_, i) => {
        const a = angle(i), t = k / face, T = I.thick(a), e = edges[i], y0 = I.top(Math.cos(a) * e, Math.sin(a) * e),
          y = y0 - T * t, bed = y / 4.1 + vnoise(a * 3, 5.5, 928), r = e + (k === 1 ? 0.7 : k ? 1.9 * (vnoise(a * I.R * 0.16, y / 3.1, 929) - 0.5) - 1.5 * t + 1.1 * ((bed - Math.floor(bed)) - 0.5) : 0);
        return k < 2 ? { p: [Math.cos(a) * r, k ? y0 - 0.9 - 0.8 * hash2(i, 3, 930) : y0, Math.sin(a) * r] as V3, c: tone(mix(soil, moss, 0.5), 0.9 + 0.2 * hash2(i, k, 931)), o: 0.9 } : say(Math.cos(a) * r, y, Math.sin(a) * r, 0.75 - 0.2 * t);
      }));
    const rings = Math.round((I.R / 3.1) * fine), foot = rows[face];
    for (let k = 1; k <= rings; k++)
      rows.push(Array.from({ length: N }, (_, i) => {
        const q = 1 - k / rings, x = foot[i].p[0] * q, z = foot[i].p[2] * q;
        return say(x, foot[i].p[1] * (1 - (1 - q) ** 2) - I.thick(0) * (1 - q) ** 2 - I.under(x, z), z, 0.5 - 0.28 * (1 - q));
      }));
    for (let k = 1; k < rows.length; k++) faces(rows[k - 1], rows[k], 0.72, out);
  }
  const m: MeshData = { positions: Float32Array.from(pos), colors: Float32Array.from(col), normals: Float32Array.from(nor), open: Float32Array.from(open), kind: "solid" };
  return m;
};
