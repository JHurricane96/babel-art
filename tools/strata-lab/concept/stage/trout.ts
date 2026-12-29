// Fish that swim (scenes/brook.ts): brook trout that hold their place in the current, wander, chase, sip at the surface, bolt, and now and then leap a step in the stream. Nothing of it is a
// loop: each fish is moved by what a fish can do (push, slow down and turn, in water that runs), so that it lies head to the current by itself, and its tail beats as hard as it swims through the
// water, not over the ground. The whole of what it does is worked out beforehand and drawn as one clip of poses (beasts.ts).
import { Mesh, clamp, hex, lerp, mix, norm, smooth, type V3 } from "../models/mesh";
import { loft, setFine } from "../models/creature";
import { shape, type Shape } from "./beasts";
import { through, type Knot } from "./steps";
import { vnoise } from "../../vista/common";

const TAU = Math.PI * 2, wander = (t: number, k: number) => 2 * vnoise(t + 500, k * 7.3 + 100, 77) - 1;

/** How it holds itself: where its tail is in its beat (turns), how wide it beats (1: as in a steady swim), and how far it is bent to its right (a turn; 1: a third of a circle). */
export interface Bent { beat: number; wide: number; bend: number }
export interface Coat { back: string; side: string; belly: string; fins: string }
export const TROUT: Coat = { back: "#20261f", side: "#4f452b", belly: "#c9b486", fins: "#6a4424" };
/** A trout, 1 long from nose to tail, its middle at the origin, seen best from above and beside. */
export const trout = (b: Bent, detail: number, coat: Coat = TROUT): Shape => {
  setFine(detail);
  const m = new Mesh("solid", true), [over, side, pale, fins] = [coat.back, coat.side, coat.belly, coat.fins].map(hex), w = b.beat * TAU,
    // the wave that runs down it, wider toward the tail; and the bend of a turn, nose and tail both to the inside
    Z = (x: number) => b.wide * (0.012 + 0.085 * clamp((0.42 - x) / 0.92) ** 1.9) * Math.sin(w - (0.5 - x) * 5.6) + 0.62 * b.bend * (x - 0.06) ** 2,
    at = (x: number, y: number, z = 0): V3 => { const s = (Z(x + 0.01) - Z(x - 0.01)) / 0.02, l = Math.hypot(1, s); return [x - (z * s) / l, y, Z(x) + z / l]; },
    rings: [number, number, number][] = [[0.5, 0.006, 0.01], [0.47, 0.026, 0.032], [0.4, 0.046, 0.06], [0.28, 0.06, 0.086], [0.12, 0.064, 0.1], [-0.04, 0.058, 0.094], [-0.18, 0.043, 0.07], [-0.3, 0.026, 0.044], [-0.375, 0.017, 0.034]];
  loft(m, rings.map(([x, a, h]) => ({ c: at(x, 0), w: a, h, col: x > 0.38 ? mix(side, over, 0.55) : side })), 12, [0, 1, 0], (_i, a, c) => (a > 0.09 && a < 0.41 ? over : a > 0.62 && a < 0.88 ? pale : c), side);
  const fin = (p: V3[], c: V3) => { const i = p.map((q) => m.v(q, c, [0, 0.35, 1])); for (let k = 1; k < i.length - 1; k++) m.tri(i[0], i[k], i[k + 1]); };
  fin([at(-0.35, 0), at(-0.36, 0.034), at(-0.5, 0.098), at(-0.478, 0), at(-0.5, -0.098), at(-0.36, -0.034)], mix(fins, over, 0.4));
  fin([at(0.1, 0.09), at(0.02, 0.168), at(-0.07, 0.146), at(-0.08, 0.08)], mix(fins, over, 0.5));
  fin([at(-0.23, 0.05), at(-0.29, 0.085), at(-0.285, 0.04)], fins);
  fin([at(-0.13, -0.07), at(-0.2, -0.135), at(-0.22, -0.055)], fins);
  for (const z of [1, -1]) fin([at(0.27, -0.055, 0.045 * z), at(0.15, -0.075, 0.15 * z), at(0.13, -0.062, 0.1 * z), at(0.2, -0.06, 0.05 * z)], fins), fin([at(-0.01, -0.085, 0.03 * z), at(-0.09, -0.11, 0.09 * z), at(-0.09, -0.08, 0.035 * z)], fins);
  return shape([m.done()]);
};

/** From when (s) it wants to be where (x, z), how deep (its middle, m under the surface), and how much it wants it: 0 drifts there, 1 swims, 2 bolts. */
export type Wish = [number, number, number, number, number];
export interface Shoal {
  size: number[];
  wishes: Wish[][];
  /** The water's own way (m/s), its surface, and the ground under it. */
  current: (x: number, z: number) => [number, number];
  level: number;
  floor: (x: number, z: number) => number;
  from: number;
  to: number;
}
export interface Swimmer { root: (t: number) => { p: V3; go: V3; up: V3 }; bent: (t: number) => Bent; /** How fast it swims through the water (m/s). */ speed: (t: number) => number }
const H = 1 / 120, HASTE = [{ v: 0.3, a: 0.8, k: 0.9, c: 2.4 }, { v: 0.9, a: 3, k: 2.2, c: 4 }, { v: 3.6, a: 26, k: 5, c: 11 }];

/** Where each of a shoal is over the time, as they swim to where they want to be and keep out of one another's way. */
export function shoal(o: Shoal): Swimmer[] {
  const N = Math.ceil((o.to - o.from) / H), SET = 1200, n = o.wishes.length, P = o.wishes.map((w): V3 => [w[0][1], o.level - w[0][3], w[0][2]]), V = P.map((): V3 => [0, 0, 0]), lines = P.map((): V3[] => []);
  for (let i = -SET; i <= N; i++) {
    const t = o.from + i * H;
    for (let k = 0; k < n; k++) {
      const l = o.wishes[k]; let j = l.length - 1; while (j > 0 && l[j][0] > t) j--;
      const [t0, x, z, deep, haste] = l[j], q = HASTE[haste > 1 && t - t0 > 0.9 ? 1 : haste], loose = haste > 1 ? smooth(0.8, 2, t - t0) : 1, p = P[k], v = V[k],
        to: V3 = [x + 0.16 * loose * wander(t * 0.23, k), o.level - deep + 0.035 * wander(t * 0.3, k + 20), z + 0.2 * loose * wander(t * 0.19, k + 40)], d = [0, 1, 2].map((e) => (to[e] - p[e]) * q.k), far = Math.hypot(...d), cap = Math.min(1, q.v / Math.max(1e-6, far)),
        a = [0, 1, 2].map((e) => (d[e] * cap - v[e]) * q.c);
      for (let m = 0; m < n; m++) if (m !== k) { const [ax, az] = [p[0] - P[m][0], p[2] - P[m][2]], r = Math.hypot(ax, az), near = 1.1 * o.size[k]; if (r < near && r > 1e-4) { const f = 3.2 * (1 - r / near) ** 2; (a[0] += (ax / r) * f), (a[2] += (az / r) * f); } }
      const hard = Math.min(1, q.a / Math.max(1e-6, Math.hypot(...a)));
      for (let e = 0; e < 3; e++) (v[e] += a[e] * hard * H), (p[e] += v[e] * H);
      // (over the ground, and under the surface)
      p[1] = clamp(p[1], Math.min(o.floor(p[0], p[2]) + 0.14 * o.size[k], o.level - 0.06 * o.size[k]), o.level - 0.06 * o.size[k]);
      if (i >= 0) lines[k].push([...p] as V3);
    }
  }
  return lines.map((l, k) => swims((t) => { const u = clamp((t - o.from) / H, 0, N - 1e-6), i = Math.floor(u); return [0, 1, 2].map((e) => lerp(l[i][e], l[i + 1][e], u - i)) as V3; }, { size: o.size[k], current: o.current, from: o.from, to: o.to, seed: k }));
}

/** How a fish holds itself that goes a given way: it points where it swims through the water, bends into its turns, and beats its tail as it needs to. `air`: when it is out of the water. */
export function swims(at: (t: number) => V3, o: { size: number; current: (x: number, z: number) => [number, number]; from: number; to: number; seed?: number; air?: [number, number]; lean?: number }): Swimmer {
  const N = Math.ceil((o.to - o.from) / H), e = 0.02, rows: { yaw: number; tip: number; beat: number; wide: number; bend: number; v: number; roll: number }[] = [];
  let yaw = 0, rate = 0, tip = 0, beat = (o.seed ?? 0) * 0.37, wide = 0.6, bend = 0, v0 = 0, roll = 0;
  for (let i = -240; i <= N; i++) {
    const t = Math.max(o.from, o.from + i * H), a = at(t - e), b = at(t + e), p = at(t), out = o.air && t > o.air[0] && t < o.air[1], c = out ? [0, 0] : o.current(p[0], p[2]), g = [0, 1, 2].map((k) => (b[k] - a[k]) / (2 * e)), r = [g[0] - c[0], g[2] - c[1]], v = Math.hypot(r[0], g[1], r[1]),
      // (hardly moving through the water it keeps its nose to it)
      still = smooth(0.12, 0.03, v), want = Math.atan2(r[1] - 0.2 * still * c[1], r[0] - 0.2 * still * c[0]), wn = lerp(4.5, 26, smooth(0.6, 2.6, v));
    if (i === -240) yaw = want;
    const off = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
    (rate += (wn * wn * off - 2 * wn * rate) * H), (yaw += rate * H);
    tip += (Math.atan2(g[1], Math.max(0.28, Math.hypot(r[0], r[1]))) - tip) * Math.min(1, H * (o.air ? 40 : 7));
    const L = v / o.size, push = Math.max(0, (v - v0) / H), dry = out ? smooth(o.air![0], o.air![0] + 0.3, t) : 0;
    v0 = v;
    beat += Math.min(7, 1.05 + 0.85 * L) * (1 - 0.45 * dry) * H;
    wide += (clamp(0.5 + 0.13 * L + 0.05 * Math.min(push, 14), 0.5, 1.5) * (1 - 0.5 * dry) - wide) * Math.min(1, H * 9);
    bend += (clamp((0.6 * rate * o.size) / (0.4 + 0.3 * v), -0.75, 0.75) - bend) * Math.min(1, H * 16);
    roll += ((out ? (o.lean ?? 0.5) : 0.35 * clamp(rate * 0.2, -1, 1)) - roll) * Math.min(1, H * 6);
    if (i >= 0) rows.push({ yaw, tip, beat, wide, bend, v, roll });
  }
  const read = (t: number) => { const u = clamp((t - o.from) / H, 0, N - 1e-6), i = Math.floor(u), f = u - i, a = rows[i], b = rows[i + 1]; return { yaw: lerp(a.yaw, b.yaw, f), tip: lerp(a.tip, b.tip, f), beat: lerp(a.beat, b.beat, f), wide: lerp(a.wide, b.wide, f), bend: lerp(a.bend, b.bend, f), v: lerp(a.v, b.v, f), roll: lerp(a.roll, b.roll, f) }; };
  return {
    root: (t) => { const q = read(t), go: V3 = [Math.cos(q.yaw) * Math.cos(q.tip), Math.sin(q.tip), Math.sin(q.yaw) * Math.cos(q.tip)], flat = norm([-go[2], 0, go[0]]), up = norm([-go[1] * go[0], 1 - go[1] * go[1], -go[1] * go[2]]); return { p: at(t), go, up: norm([0, 1, 2].map((k) => up[k] * Math.cos(q.roll) + flat[k] * Math.sin(q.roll)) as V3) }; },
    bent: (t) => { const q = read(t); return { beat: q.beat, wide: q.wide, bend: q.bend }; },
    speed: (t) => read(t).v,
  };
}

/** A leap up a step in the stream: it lies somewhere in the pool, swims towards it, drives up through the water and out, goes over in one arc, nose first all the way, and swims on above. `t`: as it breaks the surface; `lean`: how far it
 * lies over on its side in the air (radians; which way: its sign). */
export function leapt(o: { size: number; t: number; lies: V3; out: V3; over: V3; on: V3; g: number; high: number; lean?: number; current: (x: number, z: number) => [number, number]; from: number; to: number }) {
  // (`high`: how far over the upper water it goes)
  const { t, lies, out, over, on, g } = o, top = over[1] + o.high - out[1], vy = Math.sqrt(2 * g * top), T = vy / g + Math.sqrt((2 * o.high) / g), v: V3 = [(over[0] - out[0]) / T, vy, (over[2] - out[2]) / T], end = vy - g * T,
    // (where it begins to drive: back along its way, and deep)
    run = [out[0] - v[0] * 0.2, Math.min(lies[1], out[1] - 0.42), out[2] - v[2] * 0.2], before = [0, 1, 2].map((e) => through([[t - 2.6, lies[e], 0], [t - 0.42, run[e], [v[0] * 0.24, 0, v[2] * 0.24][e]], [t, out[e], v[e]]] as Knot[])),
    after = [0, 1, 2].map((e) => through([[t + T, over[e], [v[0], end, v[2]][e]], [t + T + 0.22, over[e] + [v[0] * 0.17, -0.2, v[2] * 0.17][e], [v[0] * 0.5, 0, v[2] * 0.5][e]], [t + T + 1.5, on[e], [0, 0, -0.2][e]]] as Knot[])),
    at = (q: number): V3 => (q < t ? (before.map((f) => f(q)) as V3) : q < t + T ? [out[0] + v[0] * (q - t), out[1] + vy * (q - t) - 0.5 * g * (q - t) ** 2, out[2] + v[2] * (q - t)] : (after.map((f) => f(q)) as V3));
  return { ...swims(at, { size: o.size, current: o.current, from: o.from, to: o.to, air: [t, t + T], lean: o.lean, seed: 3 }), T, v };
}
