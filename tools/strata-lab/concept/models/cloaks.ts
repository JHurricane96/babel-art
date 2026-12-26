// The cloaks of the three travellers (travellers.ts). Each is cut flat, as a tailor would, laid round the neck of one who stands still, and let fall: its folds are those of the cloth and nobody drew them.
// Who moves the cloth (../../painted/motion) starts from `rest`, keeps the lengths `across` and `down` (and those of `cut` from corner to corner), and holds the points `held` to the chest.
//
// Everything in metres of a body 1.75 m tall: x ahead, y up (the hips at 0.9), z to their right. A cloak is a grid: columns from its left front edge round the back to its right front edge, rows from the collar down.
import { Mesh, type V3, add, along, clamp, cross, dot, hex, lerp, mix, mul, norm, rng, smooth, sub, tone } from "./mesh";
import type { MeshData } from "./types";

export const HIPS = 0.9;
/** Something the cloth lies on: a round bar from a to b. */
export type Bar = [a: V3, b: V3, r: number];
export interface Cloak {
  cols: number;
  rows: number;
  /** Each point as it hangs from one who stands, arms a little out, and where it lies in the flat cloth (two numbers each). */
  rest: number[];
  cut: number[];
  /** The true lengths, for each point: to the next column, and to the next row (0 where there is none). Those of `cut`, eased over the shoulders by the collar as a tailor would, so that nothing is stretched as it hangs. */
  across: number[];
  down: number[];
  colour: number[];
  /** The outside's colour anywhere: u from the left edge to the right, v from the collar to the hem (0 to 1). Sharper than the points where the cloth is drawn finer. */
  tint(u: number, v: number): V3;
  /** What is seen of the inside. */
  lining(u: number, v: number): V3;
  /** Points fast on the chest. */
  held: number[];
  /** How heavy the cloth is beside a middling one (1): more swings slower and lifts later. */
  weight: number;
}
interface Cut {
  cols: number;
  rows: number;
  /** The collar's line: how far round the neck (radians from ahead, to their right positive) at q from 0 to 1, how high over the hips, how far off the body. */
  round: [number, number];
  high(a: number): number;
  off: number;
  /** How much wider the cloth gets on its way down, all in all (radians), and where: over the shoulders most. */
  fan: number;
  /** How closely the folds follow each other (radians from column to column). */
  folds: number;
  /** How long it is at q (m): short at the front edges, so that the arms come out freely. */
  long(q: number): number;
  broad?: number;
  weight: number;
  /** Rows that lie under something stiff in the middle of the back (a hood), and are fast there too, with the collar's. */
  under?: number;
  /** The band over the chest is fast with its first three rows as far as this (q), so that it does not fold up under the chin. */
  band?: number;
  bags: Bar[];
  /** `h`: metres from the hem, `e`: metres from the nearer front edge, `s`: metres along the collar's line from the middle of the back. */
  dye(o: { u: number; v: number; h: number; e: number; s: number }): V3;
  lining: V3;
}

// ---- The body under it.

/** The bones of the three (travellers.ts), a grown man's: hip joint to the side, thigh, shin, ankle over the ground, from the ankle back to the heel and ahead to the ball, shoulder joint from the hips, upper arm, forearm to the middle of the hand, and up the back: waist, chest, neck. */
export const MAN = { hip: 0.092, thigh: 0.435, shin: 0.425, ankle: 0.08, heel: 0.062, ball: 0.135, shoulder: [-0.015, 0.462, 0.186] as V3, upper: 0.305, fore: 0.335, waist: 0.12, chest: 0.3, neck: 0.56 };
/** The coat in rows: height over the hips, middle, how far to the front, to the back, half as wide. It is loose: it hangs from the shoulders, bags over the belt and falls wide below it, and says nothing of the man in it (the owner, 2026-12-26: not "buff", "baggier clothes"). */
export const TORSO = [
  [-0.3, 0, 0.16, 0.142, 0.204], [-0.17, 0, 0.152, 0.15, 0.204], [-0.1, -0.002, 0.143, 0.148, 0.195], [-0.02, -0.002, 0.128, 0.138, 0.178], [0.05, 0, 0.113, 0.117, 0.16], [0.095, 0, 0.101, 0.103, 0.146], [0.135, 0, 0.118, 0.115, 0.16], [0.18, 0, 0.126, 0.12, 0.168],
  [0.27, -0.002, 0.124, 0.12, 0.17], [0.36, -0.005, 0.119, 0.118, 0.172], [0.42, -0.008, 0.111, 0.114, 0.174], [0.47, -0.012, 0.095, 0.104, 0.167], [0.505, -0.014, 0.08, 0.092, 0.137], [0.535, -0.014, 0.07, 0.078, 0.1], [0.56, -0.012, 0.063, 0.07, 0.074], [0.59, -0.01, 0.06, 0.066, 0.066],
];
/** How thick arms and legs are in their loose clothes, as cloth feels them (radius, m). */
export const LOOSE = { shoulder: 0.046, upper: 0.058, fore: 0.07, thigh: 0.122, shin: 0.1 };
/** The same as the cloth feels it: height, middle, half as deep, half as wide. */
export const COAT = TORSO.map(([y, x, f, b, w]) => [y, x + (f - b) / 2, (f + b) / 2, w]);
const coat = (y: number) => {
    let i = 0;
    while (i < COAT.length - 2 && y > COAT[i + 1][0]) i++;
    const [a, b] = [COAT[i], COAT[i + 1]], t = clamp((y - a[0]) / (b[0] - a[0]));
    return a.map((x, e) => lerp(x, b[e], t));
  };
/** How the coat is at a height over the hips: its middle, half as deep, half as wide. */
export const girth = (y: number): [number, number, number] => { const [, m, d, w] = coat(y); return [m, d, w]; };
const JOINT: V3 = [MAN.shoulder[0], HIPS + MAN.shoulder[1], MAN.shoulder[2]],
  sided = (p: V3, s: number): V3 => [p[0], p[1], p[2] * s];
/** Shoulders, arms a little out, legs. */
const LIMBS: Bar[] = [1, -1].flatMap((s): Bar[] => {
  const elbow: V3 = [-0.06, HIPS + 0.165, 0.222], wrist: V3 = [0.02, HIPS - 0.155, 0.235];
  return [
    [[-0.012, HIPS + 0.49, 0.06 * s], sided(JOINT, s), LOOSE.shoulder],
    [sided(JOINT, s), sided(elbow, s), LOOSE.upper],
    [sided(elbow, s), sided(wrist, s), LOOSE.fore],
    [[0, HIPS - 0.02, 0.092 * s], [0.01, HIPS - 0.43, 0.12 * s], LOOSE.thigh],
    [[0.01, HIPS - 0.43, 0.12 * s], [-0.02, 0.05, 0.135 * s], LOOSE.shin],
  ];
});
/** Point k of P out of the body and what hangs on it, `gap` m off; true if it was in it. */
function out(P: Float64Array, k: number, bars: Float64Array, broad: number, gap: number): boolean {
  let hit = false, x = P[k], y = P[k + 1], z = P[k + 2];
  const h = y - HIPS;
  if (h > COAT[0][0] && h < 0.62) {
    let i = 0;
    while (i < COAT.length - 2 && h > COAT[i + 1][0]) i++;
    const a = COAT[i], b = COAT[i + 1], t = clamp((h - a[0]) / (b[0] - a[0])), m = lerp(a[1], b[1], t), e = ((x - m) / (lerp(a[2], b[2], t) + gap)) ** 2 + (z / (lerp(a[3], b[3], t) * broad + gap)) ** 2;
    if (e < 1 && e > 1e-9) { const q = 1 / Math.sqrt(e); x = m + (x - m) * q; z *= q; hit = true; }
  }
  for (let i = 0; i < bars.length; i += 8) {
    const gx = x - bars[i], gy = y - bars[i + 1], gz = z - bars[i + 2], t = clamp((gx * bars[i + 3] + gy * bars[i + 4] + gz * bars[i + 5]) * bars[i + 7]), r = bars[i + 6] + gap, dx = gx - bars[i + 3] * t, dy = gy - bars[i + 4] * t, dz = gz - bars[i + 5] * t, l2 = dx * dx + dy * dy + dz * dz;
    if (l2 < r * r && l2 > 1e-12) { const q = r / Math.sqrt(l2) - 1; x += dx * q; y += dy * q; z += dz * q; hit = true; }
  }
  if (hit) (P[k] = x), (P[k + 1] = y), (P[k + 2] = z);
  return hit;
}

// ---- Cutting it, and letting it fall.

/** The flat cloth and the collar's line on the body. */
function pattern(c: Cut) {
  const n = c.cols, broad = c.broad ?? 1, neck: V3[] = [], cut: [number, number][][] = [], N = 24 * (n - 1);
  const place = (q: number): V3 => { const a = lerp(c.round[0], c.round[1], q), y = c.high(a), [, m, d, w] = coat(y); return [m + (d + c.off) * Math.cos(a), HIPS + y, (w * broad + c.off) * Math.sin(a)]; };
  // evenly spaced along the line
  const fine = Array.from({ length: N + 1 }, (_, i) => place(i / N)), run = [0];
  for (let i = 1; i <= N; i++) run.push(run[i - 1] + Math.hypot(...sub(fine[i], fine[i - 1])));
  const all = run[N];
  for (let i = 0, j = 0; i < n; i++) { const s = (all * i) / (n - 1); while (j < N - 1 && run[j + 1] < s) j++; neck.push(mix(fine[j], fine[j + 1], clamp((s - run[j]) / (run[j + 1] - run[j])))); }
  // the shoulders take most of the width
  const share = Array.from({ length: n - 1 }, (_, i) => { const p = mix(neck[i], neck[i + 1], 0.5); return 0.35 + smooth(0.03, 0.12, Math.abs(p[2])); }), sum = share.reduce((x, y) => x + y, 0);
  let x = 0, y = 0, f = -c.fan / 2;
  for (let i = 0; i < n; i++) {
    const L = c.long(i / (n - 1));
    cut.push(Array.from({ length: c.rows }, (_, j) => { const r = (L * j) / (c.rows - 1); return [x + r * Math.sin(f), y - r * Math.cos(f)]; }));
    if (i < n - 1) { const g = (c.fan * share[i]) / sum, l = Math.hypot(...sub(neck[i + 1], neck[i])); f += g / 2; (x += l * Math.cos(f)), (y += l * Math.sin(f)), (f += g / 2); }
  }
  return { neck, cut, all };
}
/** How it lies after `seconds` in a wind (m/s, from where it goes to), let go from a cone round the neck. */
function fall(c: Cut, seconds: number, wind?: (t: number) => V3) {
  const { neck, cut, all } = pattern(c), n = c.cols, R = c.rows, N = n * R, P = new Float64Array(N * 3), tie: number[] = [], roll = rng(n * 7 + R);
  const bars = Float64Array.from([...LIMBS, ...c.bags].flatMap(([a, b, r]) => { const d = sub(b, a); return [...a, ...d, r, 1 / dot(d, d)]; }));
  for (let j = 0; j < R; j++) for (let i = 0; i < n; i++) {
    const a = neck[i], o = norm([a[0] * 1.6 - 0.02, 0, a[2]]), r = (c.long(i / (n - 1)) * j) / (R - 1), s = Math.min(r, 0.15 + 0.17 * Math.abs(o[2]) ** 1.5), w = 0.93 * s + 0.06 * (r - s) + (0.13 * (r - s) + 0.02) * Math.sin(i * c.folds + 1.1 * Math.sin(i * 0.7 + n)) * smooth(1, 5, j) + 0.02 * (roll() - 0.5) * smooth(1, 4, j);
    P.set([a[0] + o[0] * w, a[1] - 0.36 * s - 0.96 * (r - s), a[2] + o[2] * w], (j * n + i) * 3);
  }
  // Threads: pulled, they hold; pushed together, they give way (`soft`), and so the cloth falls into folds.
  const add2 = (i: number, j: number, u: number, v: number, k: number, soft: number) => { if (u < 0 || u >= n || v >= R) return; const p = cut[i][j], q = cut[u][v]; tie.push(j * n + i, v * n + u, Math.hypot(p[0] - q[0], p[1] - q[1]), k, soft); };
  for (let j = 0; j < R; j++) for (let i = 0; i < n; i++) { add2(i, j, i + 1, j, 1, 0.004), add2(i, j, i, j + 1, 1, 0.3), add2(i, j, i + 1, j + 1, 0.25, 0.002), add2(i, j, i - 1, j + 1, 0.25, 0.002), add2(i, j, i + 2, j, 0, 0.0012), add2(i, j, i, j + 2, 0, 0.1); }
  const T = Float64Array.from(tie), Q = P.slice(), V = new Float64Array(N * 3), H = 1 / 60, held = n * 3;
  for (let t = 0; t < seconds; t += H) {
    V.fill(0);
    if (wind) {
      const w = wind(t);
      for (let j = 0; j + 1 < R; j++) for (let i = 0; i + 1 < n; i++) {
        const q = [j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i].map((k) => k * 3), p = q.map((k): V3 => [P[k], P[k + 1], P[k + 2]]), g = cross(sub(p[2], p[0]), sub(p[3], p[1])), l = Math.hypot(...g) || 1;
        const v = [0, 1, 2].map((e) => q.reduce((x, k) => x + P[k + e] - Q[k + e], 0) / 4 / H) as V3, f = (dot(sub(w, v), g) / l / l) * (0.62 / c.weight) * H * H;
        for (const k of q) for (const e of [0, 1, 2]) V[k + e] += g[e] * f;
      }
    }
    for (let k = held; k < P.length; k++) { const v = (P[k] - Q[k]) * (wind ? 0.99 : 0.965) + V[k]; Q[k] = P[k]; P[k] += v - (k % 3 === 1 ? 9.8 * H * H : 0); }
    for (let s = 0; s < 12; s++) {
      for (let e = 0; e < T.length; e += 5) {
        const a = T[e] * 3, b = T[e + 1] * 3, dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2], r = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, wa = a < held ? 0 : 1, wb = b < held ? 0 : 1;
        if (!(wa + wb)) continue;
        const g = (((r - T[e + 2]) / r) * (r > T[e + 2] ? T[e + 3] : T[e + 4])) / (wa + wb);
        (P[a] += dx * g * wa), (P[a + 1] += dy * g * wa), (P[a + 2] += dz * g * wa), (P[b] -= dx * g * wb), (P[b + 1] -= dy * g * wb), (P[b + 2] -= dz * g * wb);
      }
      if (s % 3 === 2) for (let k = held; k < P.length; k += 3) if (out(P, k, bars, c.broad ?? 1, 0.02)) for (const e of [0, 1, 2]) Q[k + e] = lerp(Q[k + e], P[k + e], 0.1);
    }
  }
  return { P: [...P], cut, all };
}

// ---- The three.

const MADDER = hex("#94302a"), OCHRE = hex("#a97d39"), WOAD = hex("#2c568e");
/** Cloth out of the loom and worn: threads that took the dye a little differently, dust from the way toward the hem. */
const worn = (c: V3, o: { u: number; h: number; s: number }, dust: V3, up: number): V3 => {
  const thread = 0.035 * Math.sin(o.u * 61 + 2 * Math.sin(o.u * 23)) + 0.03 * Math.sin(o.u * 17 + 1.3), edge = o.h + 0.03 * Math.sin(o.u * 31) + 0.02 * Math.sin(o.u * 71 + 1);
  return tone(mix(c, dust, 0.42 * smooth(up, 0, edge)), 1 + thread);
};
/** A stripe from `a` to `b` metres over the hem, its edges as soft as the cloth is finely drawn. */
const stripe = (h: number, a: number, b: number) => smooth(a - 0.012, a + 0.012, h) * smooth(b + 0.012, b - 0.012, h);
/** Both front corners rounded away: `near` m long at the edge, `far` in the middle. */
const cutaway = (near: number, far: number, by = 0.26) => (q: number) => lerp(near, far, smooth(0, by, Math.min(q, 1 - q)) ** 0.8);
/** What hangs at the hip (the bag; then a gourd), as cloth feels it: how far round (radians from ahead, to their right positive), how high over the hips its middle is, half its width, height and depth. */
export interface Bag { a: number; y: number; w: number; h: number; d: number }
export const BAGS: Record<string, Bag[]> = {
  "walker-red": [{ a: -2.25, y: -0.07, w: 0.125, h: 0.1, d: 0.042 }],
  "walker-ochre": [{ a: 2.35, y: -0.08, w: 0.14, h: 0.125, d: 0.052 }, { a: -2.3, y: -0.12, w: 0.04, h: 0.07, d: 0.05 }],
  "walker-blue": [{ a: 2.3, y: -0.08, w: 0.105, h: 0.08, d: 0.036 }],
};
/** Where a bag is: its middle, outward, along. */
export function bagAt(b: Bag, broad = 1): { c: V3; o: V3; w: V3 } {
  const [, m, d, w] = coat(b.y), p: V3 = [m + d * Math.cos(b.a), HIPS + b.y, w * broad * Math.sin(b.a)], o = norm([Math.cos(b.a) / d, 0, Math.sin(b.a) / (w * broad)]);
  return { c: along(p, o, b.d + 0.012), o, w: [-o[2], 0, o[0]] };
}
const barsOf = (name: string, broad = 1): Bar[] => BAGS[name].flatMap((b): Bar[] => { const { c, w } = bagAt(b, broad), l = b.w - 0.3 * b.d; return [-0.75, 0, 0.75].map((e): Bar => [add(along(c, w, -l), [0, e * b.h, 0]), add(along(c, w, l), [0, e * b.h, 0]), b.d + 0.02]); });
const CUTS: Record<string, Cut> = {
  // the longest, wide, almost to the ankle, clasped under the throat; a dark border with one pale thread over it
  "walker-red": {
    cols: 27, rows: 20, round: [-0.62, 0.62 - 2 * Math.PI], off: 0.016, high: (a) => lerp(0.475, 0.565, smooth(0.5, 1.5, Math.abs(a > -Math.PI ? a : a + 2 * Math.PI))),
    fan: 1.75, folds: 1.9, long: cutaway(1.08, 1.31, 0.24), weight: 1.1, under: 3, bags: barsOf("walker-red", 0.97), lining: hex("#5b2622"),
    dye: (o) => { const c = worn(MADDER, o, hex("#8d7258"), 0.3); return mix(tone(c, lerp(1, 0.62, smooth(0.094, 0.07, o.h))), hex("#d8b98a"), 0.8 * stripe(o.h, 0.082, 0.106)); },
  },
  // broad and heavy, to the middle of the calf, off an old blanket: two dark woven stripes along the hem
  "walker-ochre": {
    cols: 25, rows: 18, round: [-0.85, 0.85 - 2 * Math.PI], off: 0.02, high: (a) => lerp(0.47, 0.56, smooth(0.7, 1.6, Math.abs(a > -Math.PI ? a : a + 2 * Math.PI))),
    fan: 1.6, folds: 1.7, long: cutaway(0.98, 1.18, 0.24), broad: 1.03, weight: 1.5, under: 3, bags: barsOf("walker-ochre", 1.03), lining: hex("#77592c"),
    dye: (o) => { const c = worn(OCHRE, o, hex("#8f7a5c"), 0.22); return mix(c, hex("#4d3524"), 0.85 * Math.max(stripe(o.h, 0.045, 0.082), stripe(o.h, 0.12, 0.175))); },
  },
  // light, over the left shoulder and pinned on the right one: that arm is free, the hem runs up toward it from the calf on the left; a pale border all round
  "walker-blue": {
    cols: 27, rows: 18, round: [1.02, 1.12 - 2 * Math.PI], off: 0.016, high: (a) => lerp(0.44, 0.56, smooth(0.55, 1.7, -a) * smooth(-5.3, -4.5, a) + 0.45 * smooth(0.2, 1.02, a) + 0.45 * smooth(-4.7, -5.16, a) * 1),
    fan: 1.6, folds: 1.8, long: (q) => lerp(0.13, 1.2, smooth(0.12, 0.42, q)) - 0.16 * smooth(0.62, 1, q), weight: 0.8, under: 3, band: 0.2, bags: barsOf("walker-blue", 0.95), lining: hex("#23406a"),
    dye: (o) => { const c = worn(WOAD, o, hex("#77756c"), 0.16); return mix(c, hex("#a9b7bd"), 0.62 * smooth(0.046, 0.026, Math.min(o.h, o.e))); },
  },
};
const made = new Map<string, Cloak>();
export function cloakOf(name: string, seconds = 5, wind?: (t: number) => V3): Cloak {
  const had = made.get(name);
  if (had && !wind) return had;
  const c = CUTS[name], { P, cut, all } = fall(c, seconds, wind), [n, R] = [c.cols, c.rows],
    dye = (u: number, v: number): V3 => {
      // (how far it is to the front edge: along the cloth, which is wider below)
      const L = c.long(u), e = Math.min(u, 1 - u), i = clamp(Math.floor(u * (n - 1)), 0, n - 2), j = Math.round(v * (R - 1)), wide = Math.hypot(cut[i + 1][j][0] - cut[i][j][0], cut[i + 1][j][1] - cut[i][j][1]) * (n - 1);
      return c.dye({ u, v, h: L * (1 - v), e: e * wide, s: (u - 0.5) * all });
    },
    o: Cloak = {
      cols: n, rows: R, rest: P, cut: Array.from({ length: R }, (_, j) => cut.map((q) => q[j]).flat()).flat(), across: [], down: [], colour: [], tint: dye,
      lining: (u, v) => tone(mix(c.lining, dye(u, v), 0.25), 0.9 + 0.1 * Math.sin(u * 47)), held: Array.from({ length: n * 3 }, (_, k) => k).filter((k) => k < n || (c.under ?? 0) > Math.floor(k / n) && Math.abs((k % n) / (n - 1) - 0.5) < 0.22 || (k % n) / (n - 1) < (c.band ?? 0)), weight: c.weight,
    };
  const far = (A: number[], p: number, q: number, w: number) => Math.hypot(...Array.from({ length: w }, (_, e) => A[p * w + e] - A[q * w + e])), long = (p: number, q: number) => Math.max(far(o.cut, p, q, 2), 0.985 * far(P, p, q, 3));
  for (let j = 0; j < R; j++) for (let i = 0; i < n; i++) { const p = j * n + i; o.colour.push(...dye(i / (n - 1), j / (R - 1))); o.across.push(i + 1 < n ? long(p, p + 1) : 0); o.down.push(j + 1 < R ? long(p, p + n) : 0); }
  if (!wind) made.set(name, o);
  return o;
}
/** The cloak as a mesh, `fine` squares to each of its own, curved between the points: both sides of it. */
export function cloakMesh(c: Cloak, fine = 3): MeshData {
  const m = new Mesh("solid"), [nu, nv] = [(c.cols - 1) * fine, (c.rows - 1) * fine],
    at = (i: number, j: number): V3 => { const k = (clamp(j, 0, c.rows - 1) * c.cols + clamp(i, 0, c.cols - 1)) * 3; return [c.rest[k], c.rest[k + 1], c.rest[k + 2]]; },
    curve = (a: V3, b: V3, d: V3, e: V3, t: number): V3 => [0, 1, 2].map((x) => b[x] + 0.5 * t * (d[x] - a[x] + t * (2 * a[x] - 5 * b[x] + 4 * d[x] - e[x] + t * (3 * (b[x] - d[x]) + e[x] - a[x])))) as V3,
    P = Array.from({ length: nv + 1 }, (_, j) => Array.from({ length: nu + 1 }, (_, i) => { const x = Math.min(c.cols - 2, Math.floor(i / fine)), y = Math.min(c.rows - 2, Math.floor(j / fine)), s = i / fine - x, t = j / fine - y, row = (r: number) => curve(at(x - 1, r), at(x, r), at(x + 1, r), at(x + 2, r), s); return curve(row(y - 1), row(y), row(y + 1), row(y + 2), t); }));
  for (const s of [1, -1]) {
    const id = P.map((row, j) => row.map((p, i) => { const g = norm(cross(sub(P[Math.min(nv, j + 1)][i], P[Math.max(0, j - 1)][i]), sub(row[Math.min(nu, i + 1)], row[Math.max(0, i - 1)]))); return m.v(along(p, g, s > 0 ? 0.003 : -0.003), (s > 0 ? c.tint : c.lining)(i / nu, j / nv), mul(g, s), 0, 1); }));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) s > 0 ? m.quad(id[j][i], id[j + 1][i], id[j + 1][i + 1], id[j][i + 1]) : m.quad(id[j][i], id[j][i + 1], id[j + 1][i + 1], id[j + 1][i]);
  }
  // (a triangle keeps its side whatever way it is folded in `rest`: it is drawn in other folds)
  for (let t = 0; t < m.idx.length; t += 3) m.wound.add(t);
  return m.done();
}
