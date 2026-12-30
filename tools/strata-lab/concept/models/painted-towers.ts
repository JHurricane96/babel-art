// Rock that the weather has carved, large: how a body of level beds is cut, and the standing stones of the great canyon's plain that are made with it.
import { Mesh, add, clamp, cross, hex, lerp, mix, mul, norm, rng, smooth, sub, tone, type V3 } from "./mesh";
import { chunk, facet, h1, mottle, r_, type Rand } from "./painted-kit";
import type { Model } from "./types";

const TAU = Math.PI * 2;
/** One bed: from a height to a height (m), its colour, and how hard it is (0 worn back, 1 stands out). */
export interface Layer { a: number; b: number; c: V3; hard: number }
/** Beds between two heights, `thick` (m) on the average, none like the next: a massive one now and then, thin ones in rows. */
export function layers(R: Rand, y0: number, y1: number, thick: number, colour: (y: number, i: number) => V3): Layer[] {
  const out: Layer[] = [];
  for (let y = y0, i = 0; y < y1 - 1e-6; i++) {
    const d = thick * (R() < 0.25 ? r_(R, 1.6, 2.6) : r_(R, 0.35, 1.2)), b = y1 - y - d < 0.35 * thick ? y1 : y + d;
    out.push({ a: y, b, c: colour((y + b) / 2, i), hard: R() < 0.4 ? r_(R, 0.7, 1) : r_(R, 0.05, 0.6) }), (y = b);
  }
  return out;
}
export interface Carved {
  beds: Layer[];
  /** Its middle at a height. */
  axis: (y: number) => V3;
  /** How far out it reaches at an angle and a height (m). */
  out: (a: number, y: number) => number;
  seed: number;
  /** How many upright cracks go through it, and points round it far, middle and near. */
  cracks: number;
  sides: [number, number, number];
  /** How far hard beds stand out over soft ones, and how far single blocks do (shares of how far out it reaches). */
  ledge?: number;
  block?: number;
  /** What its face is painted with: its bed's colour there, where, and how much it looks up. */
  skin: (p: V3, own: V3, up: number) => V3;
  /** Closed below, as what overhangs is; how open to the sky it is at a place. */
  under?: boolean;
  /** It hangs: its top is hidden in what it hangs from, its lower end broken off. */
  hang?: boolean;
  /** How much one buttress between two cracks stands out before the next all the way (share), and how much sooner one breaks off than another. */
  rib?: number;
  ends?: number;
  open?: (p: V3, up: number) => number;
}
/** A body of level beds about an axis, cut upright by cracks into blocks, some of which have fallen. */
export function carve(m: Mesh, detail: number, o: Carved) {
  const ph = o.seed * 1.7 + 0.3, n = o.sides[detail], cracks = detail ? o.cracks : 0,
    C = Array.from({ length: cracks }, (_, i) => ((i + 0.7 * (h1(i * 3.7 + ph) - 0.5)) / cracks) * TAU + ph),
    mid = o.beds[o.beds.length >> 1],
    wide = o.out(0, (mid.a + mid.b) / 2),
    gap = Math.min(0.25 * (TAU / Math.max(1, cracks)), (detail === 2 ? 0.045 : 0.07) + 0.12 / Math.max(1, wide));
  // points round it: on each side of a crack and in it, the rest spread between
  const A: { a: number; cut: number; s: number }[] = [];
  if (!cracks) for (let k = 0; k < n; k++) A.push({ a: ((k + 0.3 * (h1(k * 3.1 + ph) - 0.5)) / n) * TAU, cut: 0, s: k });
  else
    for (let i = 0; i < cracks; i++) {
      const from = C[i], to = C[(i + 1) % cracks] + (i + 1 === cracks ? TAU : 0), k = Math.max(0, Math.round((n * (to - from)) / TAU) - (detail === 2 ? 3 : 2));
      if (detail === 2) A.push({ a: from, cut: 1, s: i });
      A.push({ a: from + gap, cut: 0, s: i });
      for (let j = 0; j < k; j++) A.push({ a: lerp(from + gap, to - gap, (j + 1) / (k + 1)), cut: 0, s: i });
      A.push({ a: to - gap, cut: 0, s: i });
    }
  const N = A.length, ledge = o.ledge ?? 0.12, block = o.block ?? 0.06,
    // (where one bed ends and the next begins is not the same height in every block; `q` tells how far up in its bed)
    edge = (i: number, s: number) => (i <= 0 || i >= o.beds.length ? 0 : (h1(i * 2.9 + s * 6.1 + ph) - 0.5) * 0.5 * Math.min(o.beds[i - 1].b - o.beds[i - 1].a, o.beds[i].b - o.beds[i].a)),
    ring = (y0: number, b: Layer, i: number, tuck: number, q: number): V3[] => {
      return A.map((e, k) => {
        const s = e.s, a = e.a + (detail === 2 ? 0.09 * (h1(i * 4.7 + s * 1.3 + ph) - 0.5) : 0), cut = h1(i * 1.9 + s * 3.1 + ph) < 0.4 ? 0.15 * e.cut : e.cut, y = y0 + (detail === 2 ? lerp(edge(i, s), edge(i + 1, s), q) : 0), c = o.axis(y);
        const gone = h1(i * 5.3 + s * 9.1 + ph) < 0.09 ? 0.75 : 0,
          own = (o.rib ?? 0) * (h1(s * 5.7 + ph * 1.3) - 0.6) + ledge * (b.hard - 0.5) * (0.2 + 1.6 * h1(s * 2.3 + i * 0.7 + ph)) + block * (h1(i * 3.3 + s * 7.7 + ph) - 0.5 - gone) * 2 + (detail === 2 ? 0.014 * (h1(k * 5.7 + i * 3.3 + ph) - 0.5) : 0),
          r = o.out(a, o.ends ? y * (1 + o.ends * (h1(s * 8.3 + ph) - 0.25)) : y) * [1.03, 1.01, 1][detail] * (1 + own * [0.4, 0.9, 1][detail]) * (1 - 0.13 * cut * (0.4 + 0.6 * h1(s * 4.4 + ph))) * tuck;
        return [c[0] + Math.cos(a) * r, y, c[2] + Math.sin(a) * r];
      });
    };
  const rings: { p: V3[]; b: Layer; i: number }[] = [], push = (y: number, b: Layer, i: number, tuck: number) => rings.push({ p: ring(y, b, i, tuck, clamp((y - b.a) / (b.b - b.a))), b, i });
  const first = o.beds[0], last = o.beds[o.beds.length - 1], tall = last.b - first.a;
  if (o.under) push(first.a + 0.1 * (first.b - first.a), first, 0, 0.45);
  o.beds.forEach((b, i) => {
    const d = b.b - b.a;
    if (!detail) { if (!i) push(b.a, b, i, 0.98); return void push(b.b, b, i, 0.98); }
    // (what hangs is large and far off: in the middle one ring for each bed will do)
    if (detail === 1 && o.hang && i) return void push(b.b, b, i, 0.985);
    push(b.a, b, i, detail === 2 ? 0.965 : 0.98);
    if (detail === 2 && d > 0.022 * tall) push(b.a + 0.2 * d, b, i, 1), push(b.b - 0.22 * d, b, i, 1.005);
    push(b.b, b, i, detail === 2 ? 0.95 : 0.97);
  });
  const face = (ps: V3[], b: Layer, i: number, k: number) => {
    // (wound the same way all over it, so that way is out)
    const w = cross(sub(ps[1], ps[3]), sub(ps[2], ps[0])), l = Math.hypot(...w); if (l < 1e-9) return;
    const f = mul(w, 1 / l), q = mul(ps.reduce(add), 1 / ps.length), a = o.axis(q[1]), side = norm([q[0] - a[0], 0, q[2] - a[2]]), up = f[1], cut = detail === 2 && (A[k].cut || A[(k + 1) % N].cut);
    facet(m, ps, add(f, mul(side, 0.35)), (p) => tone(o.skin(p, b.c, up), (0.94 + 0.12 * h1(k * 3.3 + i * 7.1 + ph)) * (cut && up < 0.5 ? 0.8 : 1)), o.open ? (p) => o.open!(p, up) : up < -0.4 ? 0.4 : 0.95, [0.6, 0.35, 0.25][detail]);
  };
  if (o.hang) {
    const e = rings[0].p, c = o.axis(first.a), tip: V3 = [c[0], first.a - 0.12 * o.out(0, first.a), c[2]];
    for (let j = 0; j + 1 < rings.length; j++) for (let k = 0; k < N; k++) { const s = rings[j], u = rings[j + 1], q = (k + 1) % N; face([s.p[k], u.p[k], u.p[q], s.p[q]], u.p[0][1] - s.p[0][1] > 0.004 * tall || !j ? u.b : s.b, s.i, k); }
    for (let k = 0; k < N; k++) facet(m, [e[(k + 1) % N], e[k], tip], [0, -1, 0], (p) => o.skin(p, first.c, -1), o.open ? (p) => o.open!(p, -1) : 0.5, 0.3);
    return;
  }
  // its top, worn round
  const t = rings[rings.length - 1], c = o.axis(last.b), rise = 0.1 * o.out(0, last.b);
  rings.push({ p: t.p.map((p) => { const q = mix(p, [c[0], last.b, c[2]], 0.42); return [q[0], last.b + 0.7 * rise, q[2]] as V3; }), b: last, i: 98 });
  for (let j = 0; j + 1 < rings.length; j++) {
    const s = rings[j], u = rings[j + 1], rises = u.p[0][1] - s.p[0][1] > 0.02 * tall;
    for (let k = 0; k < N; k++) { const q = (k + 1) % N; face([s.p[k], u.p[k], u.p[q], s.p[q]], rises || j === 0 ? u.b : s.b, s.i, k); }
  }
  const e = rings[rings.length - 1].p, peak: V3 = [c[0], last.b + rise, c[2]];
  for (let k = 0; k < N; k++) facet(m, [e[k], e[(k + 1) % N], peak], [0, 1, 0], (p) => o.skin(p, last.c, 1), 1, 0.3);
}

// ------------------------------------------------------------ the standing stones of the canyon's plain

/** A row of [share, value] as a soft line. */
const line = (ps: number[][], t: number) => {
  for (let i = 1; i < ps.length; i++) if (t <= ps[i][0]) { const q = clamp((t - ps[i - 1][0]) / (ps[i][0] - ps[i - 1][0])); return lerp(ps[i - 1][1], ps[i][1], q * q * (3 - 2 * q)); }
  return ps[ps.length - 1][1];
};
/** One upright piece: where its foot is, how high it goes, how far its head stands off to the side; how thick it is at each share of its height (m, for the height it is told with); how much
 * thinner it is one way than the other, and turned how; its cap: from which share up, how far out, off to which side. */
interface Standing { at: [number, number]; h: number; /** Fallen over towards -x by so much (radians), its beds with it. */ fell?: number; head: [number, number]; r: number[][]; flat?: number; turn?: number; bow?: number; cap?: { from: number; r: number[][]; off?: [number, number]; flat?: number; turn?: number; /** How it dips along x and z. */ tilt?: [number, number]; /** How far its neck reaches up into it (share), 0.03. */ sunk?: number } }
const STANDING: { h: number; of: Standing[] }[] = [
  // two necks, its cap pushed off its middle
  { h: 27, of: [{ at: [0, 0], h: 27, head: [1.1, -0.4], r: [[0, 6.6], [0.07, 5.3], [0.26, 4.5], [0.4, 3.9], [0.49, 2.5], [0.58, 3.5], [0.7, 3.2], [0.82, 2.2], [0.88, 2.4]], flat: 0.86, turn: 0.5, cap: { from: 0.865, r: [[0, 5], [0.12, 6], [0.8, 6.2], [1, 5.3]], off: [1.3, 0.4], flat: 0.74, tilt: [-0.1, 0.05], turn: 0.2 } }] },
  // a thick one, and a slab that has come down against its shoulder: one sees through beneath
  { h: 23, of: [
    { at: [-2.6, 0.2], h: 23, head: [0.9, -0.5], r: [[0, 5.2], [0.07, 4.2], [0.22, 3.7], [0.42, 3.3], [0.56, 2.5], [0.66, 2.9], [0.82, 1.9], [0.88, 2.1]], flat: 0.84, turn: 1.1, cap: { from: 0.865, r: [[0, 4.1], [0.15, 4.9], [0.8, 5], [1, 4.2]], off: [-1.4, 0.4], flat: 0.72, tilt: [0.13, 0.04], turn: 0.4 } },
    { at: [7.6, -0.8], h: 16, head: [0, 0.2], fell: 0.42, r: [[0, 2.5], [0.1, 2.6], [0.45, 2.3], [0.8, 2.1], [1, 1.3]], flat: 0.6, turn: 1.75, bow: 0 },
  ] },
  // a table: low, and its top far wider than its neck
  { h: 13.5, of: [{ at: [0, 0], h: 13.5, head: [1.5, 0.5], r: [[0, 7.2], [0.12, 5.6], [0.35, 4.1], [0.55, 2.8], [0.7, 2.6], [0.8, 3.1]], flat: 0.78, turn: 1, bow: 0.55, cap: { from: 0.74, r: [[0, 6.2], [0.16, 7.5], [0.75, 7.9], [1, 6.8]], off: [2.1, -0.9], flat: 0.7, tilt: [-0.17, -0.09], sunk: 0.05, turn: 2.2 } }] },
  // a fin: broad from one side, a blade from the other
  { h: 21, of: [{ at: [0, 0], h: 21, head: [-0.6, 0.2], r: [[0, 7.8], [0.08, 6.7], [0.35, 5.7], [0.6, 5.1], [0.76, 4.1], [0.84, 4.5]], flat: 0.34, turn: 0, bow: 0.5, cap: { from: 0.82, r: [[0, 5.8], [0.15, 6.6], [0.8, 6.4], [1, 5.2]], off: [-1.5, 0], flat: 0.44, tilt: [0.09, 0] } }] },
];
/** The canyon's own beds: pale sand, ochre, rose, and one dark band; what caps them is harder and darker. */
const BEDS = ["#dfc593", "#d2ae78", "#c98f74", "#e4cfa4", "#c7a07c", "#b98a86", "#d8b684"].map(hex), DARK = hex("#7b5444"), HARD = ["#a27459", "#98806c", "#ad8465"].map(hex), VARNISH = hex("#5b3f38"), DUST = hex("#e2cb9f");

const rocktower: Model = (seed, P) => {
  const detail = clamp(Math.round(Number(P.detail ?? 2)), 0, 2), habit = ((Math.floor(seed) % STANDING.length) + STANDING.length) % STANDING.length, R = rng(Math.floor(seed) * 4177 + 29), T = STANDING[habit], k = Number(P.h ?? T.h * r_(R, 0.96, 1.04)) / T.h, m = new Mesh("solid"), ph = seed * 1.9 + 0.7, dip = 0.03 * Math.sin(ph * 3),
    // the beds lie across the whole of it, a little tilted, and are the same in both where there are two: one colour goes round it at one height
    dark = r_(R, 0.3, 0.42) * T.h, bed = (y: number, i: number): V3 => (Math.abs(y - dark) < 0.035 * T.h ? (detail ? DARK : mix(DARK, BEDS[1], 0.55)) : mix(BEDS[Math.floor(h1(i * 3.1 + ph) * BEDS.length)], BEDS[Math.floor(h1(Math.floor(y / 4.3) * 5.3 + ph) * BEDS.length)], 0.6)),
    skin = (top: number, hard: boolean) => (p: V3, own: V3, up: number): V3 => {
      const y = p[1] / k, a = Math.atan2(p[2], p[0]), streak = smooth(0.35, 0.9, 0.5 + 0.5 * Math.sin(a * 9 + 1.3 * Math.sin(y * 0.4 + ph)) * Math.sin(a * 4.3 + ph)) * smooth(top * 0.2, top, y);
      let c = mix(own, VARNISH, (hard ? 0.22 : 0.3) * streak * (up > 0.5 ? 0 : 1));
      c = mix(c, DUST, 0.5 * clamp(up) + 0.35 * smooth(2.6, 0, y));
      return tone(c, mottle([p[0], p[1] + dip * p[0], p[2]], 3.2 * k, ph) * [0.98, 0.94, 1][detail]);
    };
  T.of.forEach((q, n) => {
    const before = m.pos.length;
    const s = (v: number) => v * k, foot = -0.09 * T.h, end = q.cap ? q.h * (q.cap.from + (q.cap.sunk ?? 0.03)) : q.h, tq = q.turn ?? 0,
      axis = (y: number): V3 => { const t = clamp(y / s(q.h)), e = t ** 1.25; return [s((q.fell ? 0 : q.at[0]) + q.head[0] * e + 0.25 * Math.sin(t * 6 + ph)), y, s(q.at[1] + q.head[1] * e + (q.bow ?? 0.2) * Math.sin(t * 4 + ph * 1.3))]; },
      // its plan is a worn block's: longer one way than the other, with corners, and not the same all the way up
      plan = (a: number, y: number, flat: number, turn: number) => { const c = Math.cos(a - turn), z = Math.sin(a - turn), t = y / s(q.h); return (1 / Math.hypot(c, z / flat)) * (1 + 0.07 * Math.sin(3 * a + ph + 2 * t) + 0.05 * Math.sin(5 * a + ph * 2.1 - 3 * t) + 0.05 * Math.sin(2 * a + 9 * t + ph) + 0.03 * Math.sin(7 * a + 13 * t + ph * 1.4)); },
      thick = T.h / [6, 16, 16][detail],
      own = rng(Math.floor(seed) * 811 + n * 37 + 3), beds = layers(own, foot, end, thick, bed).map((b) => ({ ...b, a: s(b.a), b: s(b.b) }));
    carve(m, detail, { beds, axis, seed: ph + n * 2.3, cracks: q.h < 12 || (q.flat ?? 1) < 0.5 ? 6 : 8, sides: q.h < 12 ? [6, 12, 24] : [8, 17, 36], ledge: 0.17, block: 0.045, skin: skin(end, false),
      out: (a, y) => { const t = y / s(q.h); return s(line(q.r, t) + (t < 0 ? -t * 9 : 0)) * plan(a, y, q.flat ?? 1, tq); }, open: (p, up) => (up < -0.4 ? 0.45 : 0.96 - 0.25 * smooth(s(end) * 0.8, s(end), p[1]) * (q.cap ? 1 : 0)) });
    if (q.fell) {
      const c = Math.cos(q.fell), z = Math.sin(q.fell);
      for (let i = before; i < m.pos.length; i += 3) { const x = m.pos[i], y = m.pos[i + 1], X = m.nor[i], Y = m.nor[i + 1]; (m.pos[i] = s(q.at[0]) + x * c - y * z), (m.pos[i + 1] = x * z + y * c), (m.nor[i] = X * c - Y * z), (m.nor[i + 1] = X * z + Y * c); }
    }
    if (!q.cap) return;
    const K = q.cap, from = m.pos.length, y0 = q.h * K.from, c1 = HARD[Math.floor(own() * 3)], c2 = HARD[Math.floor(own() * 3)], off = K.off ?? [0, 0],
      tops = layers(own, y0, q.h, (q.h - y0) / [1.6, 3.2, 3.2][detail], (_y, i) => tone(i % 2 ? c2 : c1, 0.95 + 0.12 * h1(i * 4.1 + ph))).map((b) => ({ ...b, a: s(b.a), b: s(b.b), hard: 0.4 + 0.4 * b.hard }));
    carve(m, detail, { beds: tops, axis: (y) => { const a = axis(y); return [a[0] + s(off[0]), y, a[2] + s(off[1])]; }, seed: ph + 7 + n, cracks: 7, sides: [8, 15, 32], ledge: 0.09, block: 0.035, under: true, skin: skin(q.h, true),
      out: (a, y) => { let e = 0; for (let i = 0; i < 6; i++) { const c = Math.cos(a - ((i + 0.55 * (h1(i * 3.9 + ph) - 0.5)) / 6) * TAU) / (0.88 + 0.22 * h1(i * 2.3 + ph * 1.7)); if (c > 0) e += c ** 14; } const g = a - (K.turn ?? tq); return (s(line(K.r, (y / k - y0) / (q.h - y0))) * e ** (-1 / 14)) / Math.hypot(Math.cos(g), Math.sin(g) / (K.flat ?? 0.9)); }, open: (_p, up) => (up < -0.3 ? 0.42 : 0.98) });
    if (K.tilt) { const c = axis(s(y0)); for (let i = from; i < m.pos.length; i += 3) m.pos[i + 1] += K.tilt[0] * (m.pos[i] - c[0]) + K.tilt[1] * (m.pos[i + 2] - c[2]); }
  });
  // what has fallen off it lies about its foot, the largest near by
  if (detail) for (let i = 0, n = detail === 2 ? 26 : 8; i < n; i++) {
    const q = T.of[i % T.of.length], a = i * 2.39996 + ph, big = k * (i < 3 ? r_(R, 1, 1.7) : r_(R, 0.25, 0.8)), d = k * (q.r[0][1] * r_(R, 0.85, 1.25) + (i < 3 ? 1.2 : 0)) / Math.hypot(Math.cos(a - (q.turn ?? 0)), Math.sin(a - (q.turn ?? 0)) / Math.max(0.55, q.flat ?? 1));
    chunk(m, [k * q.at[0] + Math.cos(a) * d, 0.16 * big, k * q.at[1] + Math.sin(a) * d], [big, big * r_(R, 0.45, 0.8), big * r_(R, 0.6, 1)], i * 3.7 + ph, tone(i % 3 ? BEDS[i % BEDS.length] : HARD[i % 3], 0.92 + 0.12 * R()), detail === 1);
  }
  return m.done();
};

export const TOWERS_BUDGET: Record<string, number[]> = { rocktower: [560, 3000, 13000] };
export const TOWERS: Record<string, Model> = { rocktower };

