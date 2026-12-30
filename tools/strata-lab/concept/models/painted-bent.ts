// Scrub that the wind keeps low: the bent pine of the high countries (`krummholz`) and blackthorn on the cliffs (`windthorn`). The wind comes from -x.
// One closed body, down to the ground all round, at least twice as wide as it is high, rising slowly from the side of the wind and falling behind; no stem of it shows,
// nothing stands out of it and nothing hangs from it: what has a back, a head or a cloak is taken for somebody. All three versions are cut from the same shape.
import { Mesh, UP, add, along, clamp, cross, dot, len, lerp, mix, mul, norm, rng, smooth, sub, tone, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import { colours, dab, detailOf, h1, habitOf, r_, tall } from "./painted-kit";
import type { Model } from "./types";

/** What a body is made of: middle, half length along the wind, half width, height (shares of the height). */
type Lobe = [x: number, z: number, rx: number, rz: number, h: number];
const BODIES: Lobe[][] = [
  // one, close
  [[0.25, 0, 1.05, 0.95, 1], [-0.75, 0.45, 0.85, 0.8, 0.62], [-0.6, -0.7, 0.8, 0.7, 0.5], [0.75, 0.95, 0.75, 0.7, 0.66], [0.95, -0.75, 0.7, 0.75, 0.74]],
  // a mat, higher behind
  [[1.05, 0.1, 0.95, 0.95, 1], [0.1, -0.6, 0.9, 0.8, 0.72], [0.15, 0.75, 0.85, 0.75, 0.6], [-0.95, 0.1, 0.95, 0.85, 0.54], [-1.65, -0.6, 0.7, 0.65, 0.34], [1.35, -0.95, 0.65, 0.65, 0.62]],
  // a hedge across the wind
  [[0.1, -1.6, 0.8, 0.75, 0.58], [0.25, -0.75, 0.95, 0.85, 0.9], [-0.05, 0.2, 0.95, 0.85, 0.76], [0.3, 1, 0.9, 0.85, 1], [-0.1, 1.85, 0.75, 0.7, 0.5], [-0.75, -0.3, 0.7, 0.8, 0.42]],
  // two, grown together, with a dip between them
  [[1.05, 0.35, 0.95, 0.95, 1], [0.7, -0.6, 0.8, 0.7, 0.7], [-0.15, 0.25, 0.75, 0.75, 0.46], [-1.1, -0.15, 0.9, 0.95, 0.74], [-1.5, 0.75, 0.65, 0.6, 0.4]],
  // broad and low, one hump on it
  [[-0.2, 0, 1.2, 1.1, 0.62], [0.75, 0.55, 0.85, 0.8, 1], [0.95, -0.75, 0.9, 0.85, 0.7], [-1.35, 0.6, 0.8, 0.75, 0.46], [-0.95, -1, 0.85, 0.7, 0.5], [0, 1.4, 0.8, 0.65, 0.52]],
  // aslant
  [[-1.2, -0.95, 0.8, 0.7, 0.46], [-0.35, -0.45, 0.9, 0.8, 0.7], [0.5, 0.2, 0.95, 0.9, 1], [1.15, 0.95, 0.85, 0.75, 0.72], [-0.35, 0.65, 0.75, 0.65, 0.5], [1.05, -0.55, 0.7, 0.6, 0.56]],
];
interface Look {
  h: [number, number];
  most: [number, number, number];
  leaf: V3[];
  /** What the wind has burnt, on the side it comes from; and how far that goes. */
  burnt: V3;
  scorch: number;
  /** How wide the pads are that it is made of (share of its height). */
  pad: number;
  /** How deep the folds between them are. */
  fold: number;
  /** One shoot near by: what is drawn at `p` along `d`, `l` long, looking to `n`. How many triangles it takes. */
  shoot: (m: Mesh, p: V3, d: V3, n: V3, l: number, c: (k: number) => V3, i: number) => void;
  per: number;
  /** A shoot's length (m) for a plant 1.5 m high. */
  long: number;
}
const bent = (K: Look): Model => (seed, P) => {
  const detail = detailOf(P), R = rng(Math.floor(seed) * 2741 + 13), H = tall(P, R, K.h[0], K.h[1]), ph = h1(seed * 3.1) * 50, flip = Math.floor(seed / 6) % 2 ? -1 : 1,
    of = BODIES[habitOf(seed)].map(([x, z, a, b, h]): Lobe => [x + r_(R, -0.08, 0.08), flip * z + r_(R, -0.08, 0.08), a * r_(R, 0.94, 1.08), b * r_(R, 0.94, 1.08), h]),
    // (all in shares of the height, until it is drawn)
    // (no lobe of it is round)
    rag = (a: number, p: number) => 1 + 0.13 * Math.sin(2 * a + p * 9 + ph) + 0.1 * Math.sin(3 * a + p * 5) + 0.06 * Math.sin(7 * a + p * 3),
    lobe = ([cx, cz, a, b, h]: Lobe, x: number, z: number) => { const u = (x - cx) / a, w = (z - cz) / b, q = Math.hypot(u, w) / rag(Math.atan2(w, u), cx + cz); return q < 1 ? h * (1 - q ** 3) ** 0.62 * lerp(0.55, 1, clamp((u + 1) / 1.4)) : 0; },
    body = (x: number, z: number) => of.reduce((y, l) => Math.max(y, lobe(l, x, z)), 0),
    // the flat pads its top is made of, like shingles, each a little higher behind
    pads = Array.from({ length: Math.round(64 * (0.44 / K.pad) ** 2) }, (_, i, l = Math.round(64 * (0.44 / K.pad) ** 2)) => { const a = i * 2.39996 + ph, d = 2.9 * Math.sqrt((i + 0.5) / l); return { x: Math.cos(a) * d, z: Math.sin(a) * d * 0.9, r: K.pad * r_(R, 0.8, 1.35), t: R() }; }),
    /** How much of its height it has at a place, and where that is in a pad: 0 in the fold between, 1 on its top. */
    at = (x: number, z: number): [number, number, number] => {
      let k = 0, t = 0.5; for (const p of pads) { const u = (x - p.x) / (1.35 * p.r), v = (z - p.z) / p.r, q = u * u + v * v; if (q < 1) { const s = Math.sqrt(1 - q) * (0.8 + 0.25 * u); if (s > k) (k = s), (t = p.t); } }
      return [1 - K.fold * (1 - Math.min(1, k)) ** 1.3, Math.min(1, k), t];
    },
    e = 0.1, slope = (f: (x: number, z: number) => number, x: number, z: number): V3 => norm([f(x - e, z) - f(x + e, z), 2 * e, f(x, z - e) - f(x, z + e)]),
    peak = Math.max(...of.map((o) => o[4])), left = Math.min(...of.map((o) => o[0] - o[2])), right = Math.max(...of.map((o) => o[0] + o[2])),
    colour = (x: number, y: number, z: number, k: number, t: number, n: V3, up: number): V3 => {
      const c = ramp(K.leaf, clamp(-0.1 + 0.6 * k ** 1.6 + 0.2 * clamp(n[1]) + 0.16 * (y / peak) + 0.36 * (t - 0.5) + up)), w = clamp((x - left) / (right - left));
      return tone(mix(c, K.burnt, K.scorch * smooth(0.3, 0, w) * (0.3 + 0.7 * t)), lerp(0.62, 1, smooth(0, 0.42, y / peak)));
    },
    m = new Mesh("foliage"), [n, rows] = [[6, 2], [9, 3], [14, 5]][detail], back = [0.99, 0.95, 0.9][detail], under = [0, -0.05, -0.14][detail], open = (y: number) => lerp(0.62, 0.98, smooth(0, 0.5, y / peak)),
    /** A place on a lobe: which way from its middle, how far out (1 its foot), how high (1 its top there); which way it faces, by itself and as part of the whole. */
    on = (l: Lobe, a: number, q: number, up: number) => {
      const o: V3 = [Math.cos(a), 0, Math.sin(a)], w = q * rag(a, l[0] + l[1]), x = l[0] + o[0] * l[2] * w, z = l[1] + o[2] * l[3] * w, [f, k, t] = at(x, z), y = lobe(l, x, z) * f * up, own = norm(add([o[0] / l[2], 0, o[2] / l[3]].map((v) => v * q ** 2.2 * 1.5) as V3, [0, lerp(1, 0.12, q ** 5), 0])), n = norm(add(own, mul(slope(body, x, z), 0.55)));
      return { x, y, z, k, t, own, n };
    };
  // the body, a little within its shoots and nearly of their colour: what is seen between them is more of it
  for (const l of of) {
    const id = Array.from({ length: rows }, (_, j) => Array.from({ length: n }, (_, i) => { const u = (j + 1) / rows, p = on(l, ((i + 0.5 * (j % 2) + 0.3 * (h1(i * 3.7 + ph + l[0]) - 0.5)) / n) * TAU, 0.97 * Math.sin(u * Math.PI * 0.5) ** 0.9, back), y = u === 1 ? -0.03 : p.y; return m.v(mul([p.x, y, p.z], H), colour(p.x, y, p.z, p.k, p.t, p.n, under), p.n, 0.1 * p.y, open(y)); })), c = on(l, 0, 0, back), c0 = m.v(mul([c.x, c.y, c.z], H), colour(c.x, c.y, c.z, c.k, c.t, c.n, under), c.n, 0.1 * c.y, open(c.y));
    for (let i = 0; i < n; i++) { m.tri(c0, id[0][(i + 1) % n], id[0][i]); for (let j = 0; j + 1 < rows; j++) { const b = j % 2 ? 1 : 0, A = id[j], B = id[j + 1], i1 = (i + 1) % n; if (b) m.tri(A[i], A[i1], B[i1]), m.tri(A[i], B[i1], B[i]); else m.tri(A[i], A[i1], B[i]), m.tri(A[i1], B[i1], B[i]); } }
  }
  // shoots over every lobe where it is not inside another, close along it, laid the way the wind goes
  const per = [1, 1, K.per][detail], room = Math.floor((K.most[detail] - m.tris) / per), l0 = K.long * Math.sqrt(H / 1.5) * [1.9, 1.35, 1][detail], all: [Lobe, number, number, number, number][] = [];
  for (const [w, l] of of.entries()) {
    const many = Math.ceil(room * 0.42 * l[2] * l[3] * (0.6 + l[4]));
    for (let i = 0; i < many; i++) { const v = (i + 0.5) / many, rim = v > 0.42, q = rim ? r_(R, 0.88, 0.99) : 0.88 * Math.sqrt(v / 0.42), up = rim ? 0.06 + 0.94 * R() ** 1.25 : 1, a = i * 2.39996 + w + 0.3 * h1(i * 5.3), p = on(l, a, q, up); if (p.y > 0.93 * body(p.x, p.z) * at(p.x, p.z)[0] * (rim ? up : 1) && !of.some((b) => b !== l && lobe(b, p.x, p.z) > p.y * 1.06)) all.push([l, a, q, up, i + w * 977]); }
  }
  const skip = Math.max(1, all.length / Math.max(1, room));
  for (let f = 0; Math.floor(f) < all.length && m.tris + per <= K.most[detail]; f += skip) {
    const [L, a, q, up, i] = all[Math.floor(f)], { x, y, z, k, t, own: g, n: soft } = on(L, a, q, up), e2 = h1(i * 2.7 + ph), o: V3 = [Math.cos(a), 0, Math.sin(a)], w = add(add([0.8, 0, 0], mul(o, 0.45 * q)), mul(azel(e2 * 40, 0), 0.6)), flat = sub(w, mul(g, dot(w, g))), d1 = add(norm(len(flat) > 0.05 ? flat : [1, 0, 0.1]), mul(g, (0.2 + 0.75 * e2 * k) * [0.4, 0.7, 1][detail])), d: V3 = norm([d1[0], Math.max(d1[1], -0.25), d1[2]]), l = l0 * (0.7 + 0.6 * h1(i * 7.9)) * lerp(0.72, 1, smooth(0, 0.5, y)),
      p = along(mul([x, y, z], H), d, [-0.62, -0.5, -0.4][detail] * l), s: V3 = [p[0], Math.max(0.02, p[1]), p[2]], shade = (u: number) => colour(x, y, z, k, t, soft, lerp(-0.12, 0.2, u) + 0.16 * (e2 - 0.5));
    if (detail === 2) K.shoot(m, s, d, soft, l, shade, i); else dab(m, s, along(s, d, l), norm(cross(d, g)), l * [0.56, 0.42][detail], soft, shade(0.1), shade(0.8), 0.1, 0.25, open(y));
  }
  return [m.done()];
};

export const BENT_BUDGET: Record<string, [number, number, number]> = { krummholz: [190, 900, 6400], windthorn: [190, 900, 6400] };
export const BENT: Record<string, Model> = {
  // needles in flat fans, the newest palest
  krummholz: bent({
    h: [0.9, 1.9], most: BENT_BUDGET.krummholz, leaf: colours("#1b2a22", "#2f4630", "#4c653d", "#7a8b54"), burnt: colours("#6f6644")[0], scorch: 0.45, pad: 0.36, fold: 0.6, per: 5, long: 0.42,
    shoot: (m, p, d, n, l, c, i) => { const s = norm(cross(d, n)); for (let k = 0; k < 5; k++) { const a = (k - 2) * 0.36 + 0.2 * (h1(i + k * 3) - 0.5), o = add(mul(d, Math.cos(a)), mul(s, Math.sin(a))), f = along(p, d, l * (0.12 + 0.1 * (2 - Math.abs(k - 2)))); dab(m, f, along(f, o, l * (0.8 - 0.07 * Math.abs(k - 2))), norm(cross(o, n)), l * 0.13, norm(add(n, mul(s, 0.25 * (k - 2)))), c(0), c(0.6 + 0.12 * (k % 3)), 0.1, 0.25, 0.92); } },
  }),
  // small leaves close along each twig
  windthorn: bent({
    h: [0.8, 1.7], most: BENT_BUDGET.windthorn, leaf: colours("#272d20", "#424b2d", "#666e3f", "#94945a"), burnt: colours("#70665a")[0], scorch: 0.7, pad: 0.28, fold: 0.5, per: 5, long: 0.38,
    shoot: (m, p, d, n, l, c, i) => { const s = norm(cross(d, n)); for (let k = 0; k < 5; k++) { const w = k % 2 ? 1 : -1, f = along(p, d, l * (0.02 + 0.15 * k)), o = norm(add(add(mul(d, 0.7), mul(s, k === 4 ? 0.1 : 0.85 * w)), mul(n, 0.12 + 0.4 * h1(i + k)))); dab(m, f, along(f, o, l * 0.46), norm(cross(o, n)), l * 0.23, norm(add(n, mul(s, 0.45 * w))), c(0.08 + 0.05 * k), c(0.6 + 0.12 * (k % 3)), 0.1, 0.25, 0.92); } },
  }),
};
