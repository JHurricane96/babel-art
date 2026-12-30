// The ground: flat, with a slow stream wound across it, a path, and a carpet of each tree's own
// leaves under it.
import { type V3, clamp, col, mix, mul, smooth, vnoise } from "./kit";

export const LEVEL = -0.32;
/** The stream: [x, z, half width]. */
const STREAM: [number, number, number][] = [
  [9, -5, 1.6],
  [5.5, -9.5, 2.6],
  [2.2, -14, 3.6],
  [0.6, -19.5, 4.6],
  [3.8, -25.5, 5.2],
  [7.5, -31, 4.2],
  [4.5, -38, 3.6],
  [-2.5, -45, 4.2],
  [-8, -55, 5],
  [-6, -72, 7],
  [-14, -100, 9],
];
/** Metres outside the water's edge (negative in it). */
export function shore(x: number, z: number) {
  let d = 1e9;
  for (let i = 1; i < STREAM.length; i++) {
    const [ax, az, aw] = STREAM[i - 1],
      [bx, bz, bw] = STREAM[i],
      ux = bx - ax,
      uz = bz - az,
      h = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz)),
      e = Math.hypot(x - ax - ux * h, z - az - uz * h) - (aw + (bw - aw) * h);
    const k = 2.5,
      m = Math.max(k - Math.abs(d - e), 0) / k;
    d = Math.min(d, e) - m * m * k * 0.25;
  }
  return d + 1.5 * (vnoise(x / 2.6, z / 2.6, 11) - 0.5) + 0.7 * (vnoise(x / 0.9, z / 0.9, 12) - 0.5);
}
const PATH: [number, number][] = [
  [-13, -4],
  [-9, -11],
  [-7.6, -16],
  [-8.2, -21],
  [-9.4, -25.5],
];
const PATH2: [number, number][] = [
  [-7.7, -17.5],
  [-5.6, -20.2],
  [-3.6, -21.4],
];
function near(ps: [number, number][], x: number, z: number) {
  let d = 1e9;
  for (let i = 1; i < ps.length; i++) {
    const [ax, az] = ps[i - 1],
      [bx, bz] = ps[i],
      ux = bx - ax,
      uz = bz - az,
      h = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz));
    d = Math.min(d, Math.hypot(x - ax - ux * h, z - az - uz * h));
  }
  return d;
}
export const path = (x: number, z: number) => Math.min(near(PATH, x, z) - 0.75, near(PATH2, x, z) - 0.5) + 0.5 * (vnoise(x * 1.1, z * 1.1, 31) - 0.5);

export function y(x: number, z: number) {
  const s = shore(x, z),
    roll = 0.55 * (vnoise(x / 9, z / 9, 1) - 0.5) + 0.18 * (vnoise(x / 2.7, z / 2.7, 2) - 0.5),
    dry = 0.12 + roll * smooth(0, 4, s),
    p = path(x, z);
  return (s > 0 ? -0.42 + (dry + 0.42) * smooth(0, 1.5, s) : -0.42 - 1.0 * smooth(0, -3.2, s)) - 0.07 * smooth(0.25, -0.3, p);
}

/** 0 in the shade at the picture's foot, 1 in the open. */
export const shade = (x: number, z: number) => smooth(-12.2, -17.5, z + 1.6 * (vnoise(x / 2.3, z / 2.3, 61) - 0.5) - 0.16 * Math.max(0, x + 6));
export type Carpet = { x: number; z: number; r: number; c: V3; k: number };
export const carpets: Carpet[] = [];
const G = ["#4f6a2a", "#6d8a34", "#93a240", "#5f7a3a", "#3f5f34"].map(col),
  MUD = col("#6d5a40"),
  DIRT = col("#a88a5e"),
  SAND = col("#8d8258");
export function colour(x: number, z: number): V3 {
  const a = vnoise(x / 6.5, z / 6.5, 21),
    b = vnoise(x / 2.1, z / 2.1, 22),
    s = shore(x, z);
  let c = mix(mix(G[0], G[1], a), G[2], smooth(0.5, 0.85, b) * 0.6);
  c = mix(c, G[4], smooth(0.6, 0.8, vnoise(x / 4 + 9, z / 4, 23)) * 0.7);
  for (const k of carpets) {
    const d = Math.hypot(x - k.x, z - k.z) / k.r;
    if (d < 1.25) c = mix(c, k.c, k.k * smooth(1.2, 0.25, d + 0.5 * (vnoise(x * 1.7, z * 1.7, 24) - 0.5) + 0.3 * (vnoise(x * 5, z * 5, 25) - 0.5)));
  }
  c = mix(c, DIRT, 0.85 * smooth(0.22, -0.3, path(x, z)));
  c = mix(c, SAND, smooth(0.55, 0.1, s) * 0.6);
  return mul(mix(c, mul(MUD, 0.8), smooth(0.12, -0.6, s)), 0.68 + 0.32 * shade(x, z));
}
