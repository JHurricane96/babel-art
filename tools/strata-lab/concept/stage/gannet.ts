// White sea birds that fish from the air (scenes/coast.ts): they wheel over the water on long black-tipped wings, tip over, fall, and shut their wings a moment before they go in like darts.
import { Mesh, clamp, hex, lerp, mix, norm, rng, smooth, type V3 } from "../models/mesh";
import { loft, setFine } from "../models/creature";
import { beasts, shape, type Clip, type Now, type Shape } from "./beasts";
import type { Hit } from "./river";

const TAU = Math.PI * 2;
/** Clip 0: gliding, with a few beats; clip 1: from open wings (0) to shut (1). 1 long. */
export const GANNET: Clip[] = [{ poses: 24, loop: true }, { poses: 12, loop: false }];
export const gannet = (detail: number) => (clip: number, u: number): Shape => {
  setFine(detail);
  const m = new Mesh("solid", true), white = hex("#f3f1e8"), shade = hex("#c9d2d6"), black = hex("#23262a"), buff = hex("#e0c690"), bill = hex("#aeb8bd"), shut = clip ? u : 0, w = u * TAU, on = clip ? 0 : smooth(0.05, 0.2, u) * smooth(0.62, 0.45, u), beat = on * Math.sin((u - 0.05) * TAU * 5), late = on * Math.sin((u - 0.05) * TAU * 5 - 0.9);
  loft(m, [[-0.5, 0, 0.008, 0.008, white], [-0.36, 0, 0.035, 0.03, white], [-0.18, 0, 0.07, 0.065, white], [0.02, 0, 0.082, 0.085, white], [0.18, 0.005, 0.055, 0.06, white], [0.27, 0.01, 0.042, 0.045, buff], [0.35, 0.012, 0.036, 0.037, buff], [0.41, 0.006, 0.016, 0.018, bill], [0.52, -0.004, 0.003, 0.003, bill]].map(([x, y, a, b, c]) => ({ c: [x as number, (y as number) - 0.03 * beat, 0] as V3, w: a as number, h: b as number, col: c as V3 })), 8, [0, 1, 0], (_i, _a, c) => c, white);
  for (const z of [1, -1]) {
    // arm out and hand back; as it falls the elbow draws in, the hand lies along the tail
    const S = 10, C = 3, ids: number[][] = [], a1 = 0.1 + 0.55 * beat - 0.1 * shut, a2 = -0.03 + 0.35 * beat + 0.55 * late, arm = lerp(0.42, 0.17, shut), hand = lerp(0.66, 0.6, shut), sweepA = lerp(0.12, -0.25, shut), sweepH = lerp(-0.5, -1.45, shut);
    for (let i = 0; i <= S; i++) {
      const s = i / S, f = Math.min(1, s / 0.42), h = Math.max(0, (s - 0.42) / 0.58), p: V3 = [0.12 + Math.sin(sweepA) * arm * f + Math.sin(sweepH) * hand * h, 0.03 - 0.03 * beat + Math.sin(a1) * arm * f + Math.sin(a2) * hand * h * Math.cos(sweepH), z * (0.05 + Math.cos(sweepA) * arm * f + Math.cos(sweepH) * hand * h)], chord = lerp(0.2, 0.155, f) * (1 - 0.86 * h ** 1.7) * lerp(1, 0.75, shut), row: number[] = [];
      for (let j = 0; j <= C; j++) { const t = j / C, col = mix(mix(white, shade, 0.5 * t), black, smooth(0.34, 0.5, h)); row.push(m.v([p[0] - chord * t, p[1] + 0.012 * Math.sin(t * 3) - 0.01 * t, p[2]], col, norm([0, 1, -z * 0.3 * Math.sin(h ? a2 : a1)]), 0, 1)); }
      ids.push(row);
    }
    for (let i = 0; i < S; i++) for (let j = 0; j < C; j++) z > 0 ? m.quad(ids[i][j], ids[i + 1][j], ids[i + 1][j + 1], ids[i][j + 1]) : m.quad(ids[i][j], ids[i][j + 1], ids[i + 1][j + 1], ids[i + 1][j]);
  }
  void w;
  return shape([m.done()]);
};

export interface Fishing {
  n: number;
  /** Where they wheel: its middle, how far out, between which heights. */
  over: V3;
  wide: number;
  high: [number, number];
  size: number;
  /** When each of the first of them falls (s), and where it goes in, or anywhere within `wide`. */
  dives: { t: number; at?: [number, number] }[];
  /** The water's height at a place and time. */
  water: (x: number, z: number, t: number) => number;
  seed?: number;
  /** They shy from here at this moment (a whale comes up among them). */
  shy?: { t: number; at: [number, number]; r: number };
  /** Whose eye they do not pass close by. */
  clear?: { of: V3; by: number };
  /** True where a bird would hide what is to be seen: one that ever gets there is made anew. */
  hides?: (p: V3, t: number) => boolean;
}
/** The birds, and where they strike the water. */
export function fishing(o: Fishing) {
  const R = rng(o.seed ?? 3), V = 12.5, FALL = 13, one = (i: number) => {
    const d = o.dives[i], r = 9 + 15 * R(), turn = R() < 0.72 ? 1 : -1, a0 = R() * TAU, h = lerp(o.high[0], o.high[1], R()), q = Math.sqrt(R()) * o.wide, b = R() * TAU, c: [number, number] = [o.over[0] + q * Math.cos(b) * 1.5, o.over[2] + q * Math.sin(b)], bob = R() * TAU;
    // (it goes in where it is asked to: the ring it wheels on is moved so that it leaves it at the right place)
    if (d?.at) { const a = a0 + (turn * V * d.t) / r, u = Math.sqrt((2 * h) / FALL), go = (V * (1 - Math.exp(-0.9 * u))) / 0.9; (c[0] = d.at[0] - r * Math.cos(a) + Math.sin(a) * turn * go), (c[1] = d.at[1] - r * Math.sin(a) - Math.cos(a) * turn * go); }
    return { d, r, turn, a0, h, c, bob, id: R() };
  };
  const ring = (b: ReturnType<typeof one>, t: number): { p: V3; v: V3; up: V3 } => { const a = b.a0 + (b.turn * V * t) / b.r, e = 1.6 * Math.sin(t * 0.7 + b.bob), s = o.shy, p: V3 = [b.c[0] + b.r * Math.cos(a), b.h + e, b.c[1] + b.r * Math.sin(a)]; if (s) { const d = Math.hypot(p[0] - s.at[0], p[2] - s.at[1]), k = smooth(s.t - 0.2, s.t + 1.8, t) * smooth(s.r, s.r * 0.2, d); (p[1] += 14 * k), (p[0] += ((p[0] - s.at[0]) / (d + 1)) * 9 * k), (p[2] += ((p[2] - s.at[1]) / (d + 1)) * 9 * k); } const lean = Math.min(0.85, (V * V) / (b.r * 9.8 * 1.5)); return { p, v: [-Math.sin(a) * b.turn * V, 1.1 * Math.cos(t * 0.7 + b.bob), Math.cos(a) * b.turn * V], up: norm([-Math.cos(a) * lean, 1, -Math.sin(a) * lean]) }; };
  // (one that would pass close by us is made anew)
  const near = (b: ReturnType<typeof one>) => { if (!o.clear && !o.hides) return false; for (let t = 0; t < 21; t += 0.12) { const p = ring(b, t).p; if (o.hides?.(p, t)) return true; if (o.clear && Math.hypot(p[0] - o.clear.of[0], p[1] - o.clear.of[1], p[2] - o.clear.of[2]) < o.clear.by) return true; } return false; }, birds = Array.from({ length: o.n }, (_, i) => { let b = one(i); for (let k = 0; k < 40 && near(b); k++) b = one(i); return b; });
  const entry = birds.map((b) => { if (!b.d) return undefined; const s = ring(b, b.d.t); let u = 0; const at = (u: number): V3 => [s.p[0] + (s.v[0] * (1 - Math.exp(-0.9 * u))) / 0.9, s.p[1] - 0.5 * FALL * u * u + s.v[1] * u, s.p[2] + (s.v[2] * (1 - Math.exp(-0.9 * u))) / 0.9]; while (u < 6 && at(u)[1] > o.water(at(u)[0], at(u)[2], b.d.t + u) + 0.2) u += 0.02; return { s, u, at }; });
  const at = (i: number, t: number): Now => {
    const b = birds[i], e = entry[i];
    if (!e || t < b.d.t) { const q = ring(b, t); return { p: q.p, go: norm(q.v), up: q.up, clip: 0, u: t * 0.33 + b.id * 7 }; }
    const u = t - b.d.t, k = clamp(u / e.u), p = e.at(Math.min(u, e.u)), v: V3 = [e.s.v[0] * Math.exp(-0.9 * u), e.s.v[1] - FALL * u, e.s.v[2] * Math.exp(-0.9 * u)], go = norm(v), side = norm([-e.s.v[2], 0, e.s.v[0]]), over: V3 = norm([side[1] * go[2] - side[2] * go[1], side[2] * go[0] - side[0] * go[2], side[0] * go[1] - side[1] * go[0]]);
    // (open wings, half shut as it tips over, shut as it goes in)
    return { p, go, up: norm(mix(e.s.up, over, smooth(0, 0.35, k))), clip: 0, u: b.d.t * 0.33 + b.id * 7, to: [1, 0.55 * smooth(0.05, 0.5, k) + 0.45 * smooth(0.72, 0.97, k), smooth(0, 0.16, k)], gone: u > e.u + 0.05 };
  };
  const hits: Hit[] = birds.flatMap((b, i) => { const e = entry[i]; if (!e) return []; const p = e.at(e.u); return [{ at: [p[0], o.water(p[0], p[2], b.d.t + e.u), p[2]] as V3, t: b.d.t + e.u, go: [0, 0] as [number, number], hard: 2.3 }]; });
  return { live: beasts({ clips: GANNET, make: gannet(2), tints: birds.map((b) => (b.id < 0.12 ? "#b8b2a4" : "#ffffff")), sizes: birds.map((b) => o.size * (0.92 + 0.16 * b.id)), at, wet: [9, 30], pull: 0.35, front: 0.5, rear: -0.5, middle: 0, head: 0.24, swing: 0, open: true, thin: true } as Parameters<typeof beasts>[0]), hits };
}
