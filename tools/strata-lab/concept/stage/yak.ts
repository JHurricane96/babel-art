// A shaggy beast of burden (scenes/pass.ts): low, broad, a hump over its shoulders, hair to its knees, wide horns; a blanket and a load on it. No eyes.
import { along, clamp, hex, lerp, mix, norm, tone, type V3 } from "../models/mesh";
import { loft, type Ring } from "../models/creature";
import { ORYX, beast, type Build, type Clip, type Pose, type Shape } from "./beasts";
import { strideOf } from "./steps";

const deg = Math.PI / 180, TAU = Math.PI * 2, own = (_i: number, _a: number, c: V3) => c;
export const yakOf = (o: { coat: string; blanket: string; load?: string[]; pale?: string; seed?: number }): Build => {
  const COAT = hex(o.coat), DARK = tone(COAT, 0.62), PALE = hex(o.pale ?? "#8d8072"), HORN = hex("#c9bda4"), CLOTH = hex(o.blanket);
  return {
    ...ORYX, back: 0.92, coat: COAT, belly: DARK, legs: DARK,
    trunk: [[-0.82, 0.0, 0.05, 0.08], [-0.76, 0.02, 0.17, 0.2], [-0.58, 0.03, 0.25, 0.28], [-0.32, 0.02, 0.29, 0.31], [-0.05, 0.01, 0.31, 0.34], [0.2, 0.05, 0.3, 0.39], [0.38, 0.09, 0.26, 0.4], [0.54, 0.05, 0.19, 0.29], [0.64, 0.02, 0.07, 0.12]],
    hind: { ...ORYX.hind, len: [0.28, 0.27, 0.22, 0.14], at: [-0.5, 0.84], z: 0.15, r: [[0.1, 0.15], [0.06, 0.08], [0.055, 0.06], [0.066, 0.07]], muscle: [0.13, 0.2] },
    fore: { ...ORYX.fore, len: [0.22, 0.26, 0.2, 0.13], at: [0.42, 0.8], z: 0.15, r: [[0.09, 0.12], [0.06, 0.066], [0.055, 0.06], [0.066, 0.07]], muscle: [0.11, 0.16] },
    neck: { from: [0.46, 0.94, 0], to: [0.92, 0.9, 0], r: [[0.2, 0.28], [0.19, 0.27], [0.16, 0.22], [0.13, 0.17], [0.11, 0.14]] },
    head: [[-0.1, 0, 0.07, 0.09], [0, 0.01, 0.115, 0.13], [0.12, 0, 0.11, 0.125], [0.26, -0.02, 0.085, 0.095], [0.37, -0.03, 0.085, 0.08, mix(COAT, PALE, 0.8)], [0.44, -0.03, 0.04, 0.045, PALE]],
    tilt: -42,
    more({ solid, lock, H, N, B, pose, R, flow, sides }) {
      for (const z of [1, -1]) {
        const n0 = solid.pos.length / 3; while (flow.length < n0 * 2) flow.push(0, 0);
        loft(solid, Array.from({ length: 10 }, (_, i): Ring => { const s = i / 9; return { c: H(0.0 - 0.1 * s + 0.12 * s * s, 0.08 + 0.05 * s + 0.36 * s ** 2.2, z * (0.08 + 0.42 * Math.sin(Math.min(1.5, s * 1.75)) ** 0.9)), w: lerp(0.052, 0.01, s), h: lerp(0.052, 0.01, s) }; }), Math.max(6, sides - 4), [0, 1, 0], (i, _a, c) => tone(c, i > 6 ? 0.45 : 1), HORN);
        for (let i = n0; i < solid.pos.length / 3; i++) flow.push(0, -0.2);
      }
      // the blanket over its back, and what it carries, tied on
      const n1 = solid.pos.length / 3, U = 10, W = 14, ids: number[][] = [];
      for (let i = 0; i <= U; i++) { const x = lerp(-0.46, 0.12, i / U); ids.push(Array.from({ length: W + 1 }, (_, k) => { const a = lerp(-1.95, 1.95, k / W), h = 0.345 + 0.05 * (x > -0.1 ? (x + 0.1) * 2 : 0), stripe = Math.abs(((k / W) * 7) % 1 - 0.5) < 0.16 || k === 0 || k === W, p = B(x, 0.935 + Math.cos(a) * h, Math.sin(a) * 0.335); return solid.v(p, stripe ? mix(CLOTH, hex("#f0e2c4"), 0.75) : CLOTH, norm([0, Math.cos(a), Math.sin(a)])); })); }
      for (let i = 0; i < U; i++) for (let k = 0; k < W; k++) solid.quad(ids[i][k], ids[i + 1][k], ids[i + 1][k + 1], ids[i][k + 1]);
      for (const [j, c] of (o.load ?? []).entries()) { const z = [0.3, -0.3, 0][j % 3], y = [1.12, 1.12, 1.37][j % 3], x0 = -0.18 + 0.02 * j, col = hex(c); loft(solid, Array.from({ length: 7 }, (_, i): Ring => { const s = i / 6, r = 0.155 * Math.sin(Math.PI * clamp(0.07 + 0.86 * s)) ** 0.4 * (i % 2 ? 1 : 0.93); return { c: B(x0 - 0.27 + 0.54 * s, y, z), w: r, h: r, col: i % 3 === 1 ? tone(col, 0.7) : col }; }), 9, [0, 1, 0], own, col); }
      while (flow.length < (solid.pos.length / 3) * 2) flow.push(0, 0); void n1;
      // hair: a skirt down both sides, thick under its neck, a mop between its horns, a tail like a horse's
      for (let i = 0; i < 132; i++) { const x = lerp(-0.74, 0.56, R()), z = i % 2 ? 1 : -1, y = 0.86 - 0.22 * R(), L = (0.34 + 0.2 * R()) * (1 - 0.35 * Math.abs(x + 0.05)); lock((s) => along(B(x, y - 0.1, z * (0.265 + 0.02 * Math.sin(x * 9))), [-0.16, -1, 0], L * s, [0, 0, 1], z * 0.05 * Math.sin(s * 3)), 0.05, norm([0.15, 0.15, z]), L * 0.32, tone(COAT, 0.75 + 0.5 * R())); }
      for (let i = 0; i < 34; i++) { const t = 0.05 + 0.9 * R(), z = (R() - 0.5) * 0.26, L = 0.26 + 0.12 * R(); lock((s) => along(N(t, -0.1, z), [-0.1, -1, 0], L * s), 0.045, norm([0.2, 0.1, z > 0 ? 1 : -1]), L * 0.35, tone(COAT, 0.7 + 0.4 * R())); }
      for (let i = 0; i < 16; i++) { const z = (R() - 0.5) * 0.16, L = 0.17 + 0.07 * R(); lock((s) => along(H(-0.03, 0.12, z), [0.75, -0.6, 0], L * s, [0, 1, 0], 0.09 * Math.sin(s * 3)), 0.036, norm([0.6, 0.6, z * 4]), L * 0.4, tone(COAT, 0.9 + 0.4 * R())); }
      const a = (pose.tail - 6) * deg; for (let i = 0; i < 16; i++) { const L = 0.62 * (0.75 + 0.4 * R()), z = (R() - 0.5) * 0.06, q = (R() - 0.5) * 0.24; lock((s) => along(B(-0.8, 1.0, z), [-Math.cos(a), Math.sin(a), 0], L * s, [0, -1, 0], L * 0.3 * s * s, [0, 0, 1], q * L * s), 0.045, norm([0.2, 0.2, i % 2 ? 1 : -1]), L * 0.6, tone(COAT, 0.8 + 0.4 * R())); }
    },
  };
};
/** 0: walking, by the stride; 1: standing, its head up, looking (by the look: once round in some seconds). */
export const YAKS: Clip[] = [{ poses: 30, loop: true }, { poses: 14, loop: true }];
export const yak = (b: Build, size: number) => { const step = strideOf(b, size, 1.15, -74), still = step(0.31); return (clip: number, u: number): Shape => { const p: Pose = clip ? { ...still, neck: 21 + 4 * Math.sin(u * TAU), head: 9 + 5 * Math.sin(u * TAU * 2 + 1), tail: -70 + 9 * Math.sin(u * TAU * 3), arch: 1, pitch: 0 } : step(u); return beast(b, p, 2); }; };
