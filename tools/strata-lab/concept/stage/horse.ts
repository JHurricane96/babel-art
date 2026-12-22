// A wild horse at the gallop, facing +x, about 1.6 m at the shoulder: one-off, for herds that run (flow.ts).
// Made in any phase of its stride (0 to 1) with the same points every time, so that poses can be blended. Its
// colours are not colours: red is how light the coat is there, green how far it is the dark of the legs, blue
// 1 for hair, so that every horse of a herd can have a coat of its own.
import { Mesh, along, clamp, cross, lerp, mix, norm, rng, smooth, sub, type V3 } from "../models/mesh";
import { loft, setFine, type Ring } from "../models/creature";
import type { MeshData } from "../models/types";

const deg = Math.PI / 180;
/** A curve through values at given phases, round and round. */
const cycle = (keys: [number, number][]) => (p0: number) => {
  const n = keys.length,
    p = ((p0 % 1) + 1) % 1,
    k = (i: number): [number, number] => {
      const q = keys[((i % n) + n) % n];
      return [q[0] + Math.floor(i / n), q[1]];
    };
  let i = 0;
  while (i < n && k(i + 1)[0] <= p) i++;
  if (k(i)[0] > p) i--;
  const [a, b, c, d] = [k(i - 1), k(i), k(i + 1), k(i + 2)],
    h = c[0] - b[0],
    t = (p - b[0]) / h,
    m0 = ((c[1] - a[1]) / (c[0] - a[0])) * h,
    m1 = ((d[1] - b[1]) / (d[0] - b[0])) * h;
  return b[1] * (1 + 2 * t) * (1 - t) ** 2 + m0 * t * (1 - t) ** 2 + c[1] * t * t * (3 - 2 * t) + m1 * t * t * (t - 1);
};
// How each bone leans through a leg's own stride (0 is when the hoof lands), degrees forward of hanging straight
// down. After the photographs of horses at the gallop: the leg reaches, takes the weight, pushes off, folds.
const curve = (v: number[]) => cycle([0, 0.11, 0.22, 0.35, 0.5, 0.65, 0.8, 0.92].map((p, i) => [p, v[i]]));
const FORE = [curve([32, 3, -30, -18, 18, 52, 60, 46]), curve([30, 0, -34, -95, -88, -48, 12, 40]), curve([44, 52, -14, -138, -132, -84, 4, 48])];
const HIND = [curve([46, 26, -4, 6, 36, 56, 60, 55]), curve([-12, -33, -42, -68, -62, -44, -24, -13]), curve([25, 3, -36, -60, -40, -4, 30, 36]), curve([40, 50, -26, -108, -90, -28, 28, 44])];
/** When each hoof lands: left hind, right hind, left fore, right fore; then all four are off the ground. */
const LAND = [0, 0.12, 0.36, 0.5];

export interface Horse {
  /** The body, and the hair, whose points also have how far along the lock they are (0 at the root) and which lock. */
  body: MeshData;
  hair: MeshData;
  flow: Float32Array;
}
export function horse(phase: number, detail = 2, seed = 5): Horse {
  const TAU = Math.PI * 2,
    m = new Mesh("solid", true),
    sides = [6, 9, 13][detail];
  setFine(detail);
  // The body rocks: down in front as the fore legs land, and gathered under itself in the air.
  const w = phase * TAU,
    pitch = 4.5 * deg * Math.sin(w - 0.5 - 0.42 * TAU),
    rise = 0.07 * Math.sin(w - 1.9 - 0.5 * TAU),
    flex = 0.5 + 0.5 * Math.cos(w - 0.86 * TAU), // 1 gathered, 0 stretched
    cp = Math.cos(pitch),
    sp = Math.sin(pitch),
    B = (x: number, y: number, z = 0): V3 => {
      const u = y + flex * (0.035 * Math.cos(x * 2.2) - 0.06 * smooth(-0.35, -0.95, x));
      return [x * cp - (u - 1.2) * sp, 1.2 + x * sp + (u - 1.2) * cp + rise, z];
    },
    COAT: V3 = [0.5, 0, 0],
    coat = (k: number, dark = 0): V3 => [clamp(0.5 * k), dark, 0],
    // paler under the belly, darker along the back
    body = (_i: number, a: number, own: V3): V3 => {
      const s = Math.sin(a * TAU);
      return [clamp(own[0] * (1 + 0.16 * Math.max(0, -s) - 0.1 * smooth(0.6, 1, s))), own[1], 0];
    },
    limb = (_i: number, _a: number, own: V3) => own;
  const trunk: Ring[] = [
    [-0.93, 1.33, 0.05, 0.08],
    [-0.88, 1.3, 0.14, 0.19],
    [-0.74, 1.28, 0.235, 0.275],
    [-0.55, 1.3, 0.265, 0.29],
    [-0.3, 1.305, 0.24, 0.245],
    [-0.02, 1.25, 0.265, 0.295],
    [0.26, 1.215, 0.27, 0.35],
    [0.48, 1.24, 0.235, 0.38],
    [0.66, 1.25, 0.195, 0.3],
    [0.8, 1.25, 0.13, 0.19],
    [0.86, 1.25, 0.05, 0.08],
  ].map(([x, y, a, b]) => ({ c: B(x, y), w: a, h: b }));
  loft(m, trunk, sides, [0, 1, 0], body, COAT);
  // The neck reaches out and down as the fore legs land.
  const nod = 0.075 * Math.sin(w - 0.25 * TAU),
    neck: [number, number, number, number][] = [
      [0.3, 1.27, 0.16, 0.27],
      [0.5, 1.38, 0.15, 0.285],
      [0.7, 1.51, 0.118, 0.235],
      [0.9, 1.66, 0.092, 0.185],
      [1.08, 1.8, 0.076, 0.148],
      [1.2, 1.9, 0.068, 0.12],
    ],
    N = (x: number, y: number, z = 0) => {
      const t = clamp((x - 0.45) / 0.8);
      return B(x + 0.05 * nod * t, y + nod * t * t * 1.4, z);
    };
  loft(m, neck.map(([x, y, a, b]) => ({ c: N(x, y), w: a, h: b })), sides, norm([-0.62, 0.78, 0]), body, COAT);
  const tilt = (-36 + 60 * nod) * deg,
    hd: [number, number] = [Math.cos(tilt), Math.sin(tilt)],
    H = (f: number, up: number, z = 0) => N(1.2 + hd[0] * f - hd[1] * up, 1.93 + hd[1] * f + hd[0] * up, z);
  const head: Ring[] = [
    [-0.09, -0.02, 0.045, 0.07, 0],
    [0, -0.005, 0.082, 0.115, 0],
    [0.12, -0.035, 0.095, 0.15, 0],
    [0.25, -0.03, 0.078, 0.115, 0],
    [0.38, -0.015, 0.06, 0.082, 0.1],
    [0.5, -0.015, 0.06, 0.074, 0.55],
    [0.565, -0.02, 0.05, 0.06, 0.8],
    [0.595, -0.022, 0.018, 0.024, 0.9],
  ].map(([f, u, a, b, d]) => ({ c: H(f, u), w: a, h: b, col: coat(1, d) }));
  loft(m, head, Math.max(6, sides - 2), norm(sub(H(0.2, 1), H(0.2, 0))), limb, COAT);
  for (const z of [1, -1]) {
    const a = H(-0.015, 0.095, 0.05 * z),
      b = H(-0.1, 0.25, 0.075 * z);
    loft(m, [{ c: a, w: 0.028, h: 0.034 }, { c: mix(a, b, 0.45), w: 0.033, h: 0.03 }, { c: b, w: 0.004, h: 0.004, col: coat(0.9, 0.6) }], 6, [0, 0, 1], limb, COAT);
  }
  // ---- The legs. Each bone hangs from the one before; the thigh and the shoulder lie on the body.
  const turn = (d: number): V3 => [Math.sin(d * deg), -Math.cos(d * deg), 0];
  for (const side of [1, -1]) {
    const ph = phase - LAND[side > 0 ? 0 : 1],
      [a0, a1, a2, a3] = HIND.map((f) => f(ph)),
      z = 0.135 * side,
      hip = B(-0.58, 1.2, z * 0.9),
      stifle = along(hip, turn(a0), 0.38),
      hock = along(stifle, turn(a1), 0.43),
      fet = along(hock, turn(a2), 0.37),
      toe = along(fet, turn(a3), 0.12),
      end = along(toe, turn(a3 * 0.75), 0.085),
      out = (p: V3, k: number): V3 => [p[0], p[1], p[2] + k * side];
    loft(m, [
      { c: along(B(-0.6, 1.42, z * 0.55), [0, 0, 1], 0), w: 0.06, h: 0.1 },
      { c: along(B(-0.6, 1.3, z * 0.85), [0, 0, 1], 0), w: 0.125, h: 0.2 },
      { c: out(mix(hip, stifle, 0.35), 0.012), w: 0.125, h: 0.225 },
      { c: out(stifle, 0.01), w: 0.1, h: 0.16 },
      { c: mix(stifle, hock, 0.4), w: 0.068, h: 0.1 },
      { c: mix(stifle, hock, 0.78), w: 0.042, h: 0.06, col: coat(1, 0.35) },
      { c: hock, w: 0.046, h: 0.068, col: coat(0.95, 0.75) },
      { c: mix(hock, fet, 0.3), w: 0.034, h: 0.05, col: coat(0.95, 0.95) },
      { c: mix(hock, fet, 0.75), w: 0.031, h: 0.043, col: coat(0.95, 1) },
      { c: fet, w: 0.042, h: 0.052, col: coat(0.95, 1) },
      { c: mix(fet, toe, 0.6), w: 0.034, h: 0.042, col: coat(0.95, 1) },
      { c: toe, w: 0.048, h: 0.058, col: coat(0.7, 1) },
      { c: end, w: 0.058, h: 0.07, col: coat(0.5, 1) },
    ], Math.max(5, sides - 3), [1, 0, 0], limb, COAT);
  }
  for (const side of [1, -1]) {
    const ph = phase - LAND[side > 0 ? 2 : 3],
      [a0, a1, a2] = FORE.map((f) => f(ph)),
      z = 0.115 * side,
      elbow = B(0.43 + 0.0016 * a0, 0.95 + 0.0009 * Math.max(0, a0), z),
      knee = along(elbow, turn(a0), 0.42),
      fet = along(knee, turn(a1), 0.29),
      toe = along(fet, turn(a2), 0.12),
      end = along(toe, turn(a2 * 0.75), 0.08);
    loft(m, [
      { c: B(0.4, 1.42, z * 0.75), w: 0.05, h: 0.09 },
      { c: B(0.52 + 0.0008 * a0, 1.27, z * 1.0), w: 0.1, h: 0.17 },
      { c: B(0.56 + 0.0012 * a0, 1.1, z * 1.12), w: 0.098, h: 0.165 },
      { c: mix(elbow, knee, 0.02), w: 0.082, h: 0.13 },
      { c: mix(elbow, knee, 0.35), w: 0.062, h: 0.088 },
      { c: mix(elbow, knee, 0.8), w: 0.042, h: 0.052, col: coat(1, 0.4) },
      { c: knee, w: 0.046, h: 0.056, col: coat(0.95, 0.8) },
      { c: mix(knee, fet, 0.3), w: 0.033, h: 0.042, col: coat(0.95, 0.95) },
      { c: mix(knee, fet, 0.78), w: 0.031, h: 0.04, col: coat(0.95, 1) },
      { c: fet, w: 0.041, h: 0.05, col: coat(0.95, 1) },
      { c: mix(fet, toe, 0.6), w: 0.034, h: 0.042, col: coat(0.95, 1) },
      { c: toe, w: 0.046, h: 0.056, col: coat(0.7, 1) },
      { c: end, w: 0.056, h: 0.068, col: coat(0.5, 1) },
    ], Math.max(5, sides - 3), [1, 0, 0], limb, COAT);
  }
  // ---- Mane and tail: locks that stream back; flow.ts sends waves down them.
  const h = new Mesh("foliage", true),
    flow: number[] = [],
    R = rng(seed),
    seg = [3, 5, 8][detail],
    /** A lock: `p(s)` its middle, `wide` at the root, `face` the way its flat side looks. */
    lock = (p: (s: number) => V3, wide: number, face: V3, k: number, c: number) => {
      const row: [number, number][] = [],
        id = R();
      for (let i = 0; i <= seg; i++) {
        const s = i / seg,
          q = p(s),
          t = norm(sub(p(s + 0.02), p(s - 0.02))),
          e = norm(cross(t, face)),
          wd = wide * (0.7 + 0.9 * s * (1 - s)) * (1 - smooth(0.55, 1, s) * 0.93),
          n = norm(along(face, [0, 1, 0], 0.5)),
          col: V3 = [clamp(0.5 * c * (0.78 + 0.4 * s)), 0, 1];
        row.push([h.v(along(q, e, wd), col, norm(along(n, e, 0.5)), 0, 1), h.v(along(q, e, -wd), col, norm(along(n, e, -0.5)), 0, 1)]);
        flow.push(s * k, id, s * k, id);
      }
      for (let i = 0; i < seg; i++) h.quad(row[i][0], row[i][1], row[i + 1][1], row[i + 1][0]);
    };
  const locks = [12, 22, 40][detail];
  for (let i = 0; i < locks; i++) {
    const t = i / (locks - 1),
      z = (R() - 0.5) * 0.06,
      x = lerp(1.17, 0.42, t),
      crest = lerp(1.985, 1.585, t ** 0.9) + 0.035 * Math.sin(t * 3.1),
      L = lerp(0.42, 0.62, Math.sin(t * 2.6)) * (0.75 + 0.5 * R()),
      up = 0.1 + 0.42 * R(),
      out = (R() - 0.5) * 0.5;
    lock((s) => along(N(x, crest - 0.03, z), [-1, 0, 0], L * s * (1 - 0.1 * s), [0, 1, 0], L * (up * s - 0.42 * s * s), [0, 0, 1], L * out * s), 0.036 + 0.02 * R(), norm([0.1, 0.35 * (R() - 0.5), R() < 0.5 ? 1 : -1]), L, 0.75 + 0.5 * R());
  }
  for (let i = 0; i < [2, 4, 6][detail]; i++) {
    const L = 0.3 * (0.8 + 0.4 * R()),
      out = (R() - 0.5) * 0.7;
    lock((s) => along(H(0.02 + 0.05 * R() * 0, 0.1), [-1, 0, 0], L * s, [0, 1, 0], L * (0.45 * s - 0.35 * s * s), [0, 0, 1], L * out * s), 0.03, norm([0, 0.5, i % 2 ? 1 : -1]), L, 0.8 + 0.4 * R());
  }
  for (let i = 0; i < [8, 16, 34][detail]; i++) {
    const L = 1.05 * (0.65 + 0.5 * R()),
      out = (R() - 0.5) * 0.42,
      up = 0.3 + 0.28 * R(),
      z = (R() - 0.5) * 0.07;
    lock((s) => along(B(-0.9, 1.45 - 0.05 * R() * 0, z), [-1, 0, 0], L * (0.93 * s - 0.1 * s * s), [0, 1, 0], L * (up * s - (0.62 + 0.3 * up) * s * s), [0, 0, 1], L * out * s), 0.05 + 0.03 * R(), norm([0.2, 0.5 * (R() - 0.5), R() < 0.5 ? 1 : -1]), L, 0.7 + 0.5 * R());
  }
  return { body: m.done(), hair: h.done(), flow: Float32Array.from(flow) };
}
