// A one-humped beast of the sands (scenes/dunes.ts): high on thin legs, a deep chest and a drawn-up belly, a neck that goes down from the chest before it goes up; a blanket, a saddle and a load on it. No eyes.
import { along, clamp, hex, lerp, mix, norm, tone, type V3 } from "../models/mesh";
import { loft, type Ring } from "../models/creature";
import { ORYX, beast, type Build, type Clip, type Pose, type Shape } from "./beasts";
import { strideOf } from "./steps";

const TAU = Math.PI * 2, own = (_i: number, _a: number, c: V3) => c;
export const camelOf = (o: { coat: string; blanket: string; load?: string[]; rider?: string; lamp?: boolean }): Build => {
  const COAT = hex(o.coat), DARK = tone(COAT, 0.7), PALE = mix(COAT, hex("#f4e6c8"), 0.45), CLOTH = hex(o.blanket);
  return {
    ...ORYX, back: 1.32, hip: -0.5, shoulder: 0.42, coat: COAT, belly: PALE, legs: mix(COAT, PALE, 0.35),
    trunk: [[-0.74, 0.02, 0.04, 0.06], [-0.68, 0.05, 0.12, 0.14], [-0.52, 0.06, 0.17, 0.2], [-0.32, 0.08, 0.18, 0.21], [-0.1, 0.07, 0.2, 0.27], [0.12, 0.03, 0.21, 0.32], [0.32, -0.02, 0.19, 0.32], [0.48, -0.04, 0.14, 0.24], [0.58, -0.04, 0.06, 0.12]],
    hind: { ...ORYX.hind, len: [0.36, 0.42, 0.4, 0.16], at: [-0.5, 1.3], z: 0.13, r: [[0.075, 0.11], [0.05, 0.062], [0.04, 0.048], [0.07, 0.085]], muscle: [0.1, 0.19] },
    fore: { ...ORYX.fore, len: [0.3, 0.42, 0.36, 0.15], at: [0.4, 1.2], z: 0.12, r: [[0.07, 0.1], [0.056, 0.064], [0.042, 0.048], [0.07, 0.085]], muscle: [0.09, 0.15] },
    neck: { from: [0.5, 1.22, 0], to: [1.0, 1.36, 0], r: [[0.12, 0.2], [0.11, 0.17], [0.1, 0.15], [0.09, 0.13]] },
    head: [[-0.1, 0, 0.02, 0.02], [-0.02, 0, 0.03, 0.03]], tilt: 0,
    more({ solid, lock, H, B, pose, R, flow, sides }) {
      // the rest of its neck, up from the bend, and a long level head carried high (`H` only says where the bend is)
      const at = H(0, 0), nod = (pose.head * Math.PI) / 180, P = (x: number, y: number, z = 0): V3 => [at[0] + x, at[1] + y, z], neck: Ring[] = Array.from({ length: 9 }, (_, i): Ring => { const s = i / 8, x = -0.1 + 0.32 * Math.sin(Math.min(1, s * 1.25) * 1.45) + 0.06 * s * s, y = -0.03 + 0.95 * s ** 1.45; return { c: P(x, y), w: lerp(0.09, 0.052, s ** 0.8), h: lerp(0.13, 0.072, s ** 0.7) }; }), top = neck[8].c, hd = (f: number, u: number, z = 0): V3 => { const a = -0.16 + nod; return [top[0] + Math.cos(a) * f - Math.sin(a) * u, top[1] + Math.sin(a) * f + Math.cos(a) * u, z]; };
      loft(solid, neck, sides, [0, 0, 1], own, COAT);
      loft(solid, ([[-0.09, 0.02, 0.03, 0.04], [-0.02, 0.035, 0.062, 0.075], [0.09, 0.03, 0.062, 0.072], [0.2, 0.01, 0.046, 0.052], [0.3, 0.0, 0.045, 0.05], [0.37, -0.015, 0.04, 0.044], [0.4, -0.02, 0.016, 0.02]] as const).map(([f, u, w, h]): Ring => ({ c: hd(f, u), w, h, col: f > 0.25 ? PALE : COAT })), Math.max(7, sides - 3), [0, 1, 0], own, COAT);
      for (const z of [1, -1]) loft(solid, [{ c: hd(-0.03, 0.09, 0.045 * z), w: 0.016, h: 0.022 }, { c: hd(-0.07, 0.15, 0.075 * z), w: 0.02, h: 0.03 }, { c: hd(-0.1, 0.19, 0.085 * z), w: 0.004, h: 0.005 }], 6, [0, 0, 1], own, DARK);
      // the hump
      loft(solid, ([[-0.36, 1.5, 0.05, 0.06], [-0.27, 1.58, 0.12, 0.15], [-0.12, 1.7, 0.14, 0.22], [0.02, 1.72, 0.14, 0.23], [0.16, 1.6, 0.12, 0.17], [0.28, 1.5, 0.05, 0.07]] as const).map(([x, y, w, h]): Ring => ({ c: B(x, y), w, h, col: tone(COAT, 0.88) })), sides, [0, 1, 0], own, COAT);
      // a blanket down both sides, and what it carries: long bales, slung low on either side, and one across
      const U = 8, W = 16, ids: number[][] = [];
      for (let i = 0; i <= U; i++) { const x = lerp(-0.46, 0.3, i / U); ids.push(Array.from({ length: W + 1 }, (_, k) => { const v = (k / W - 0.5) * 2, a = v * 1.25, r = 0.255 + 0.02 * Math.sin(i * 2 + k), over = 0.17 * Math.exp(-(((x + 0.05) / 0.22) ** 2)), stripe = Math.abs(((Math.abs(v) * 4) % 1) - 0.5) < 0.17, y = 1.44 + Math.cos(a) * 0.21 - 0.42 * Math.max(0, Math.abs(v) - 0.62) + over * Math.max(0, 1 - Math.abs(v) * 1.5), p = B(x, y, Math.sin(a) * r * (Math.abs(v) > 0.6 ? 1.03 : 1)); return solid.v(p, stripe ? mix(CLOTH, hex("#f3e4c0"), 0.7) : CLOTH, norm([0, Math.cos(a) + 0.15, Math.sin(a)])); })); }
      for (let i = 0; i < U; i++) for (let k = 0; k < W; k++) solid.quad(ids[i][k], ids[i + 1][k], ids[i + 1][k + 1], ids[i][k + 1]);
      for (const [j, c] of (o.load ?? []).entries()) { const z = [0.36, -0.36, 0, 0.3, -0.3][j % 5], y = [1.36, 1.36, 1.98, 1.72, 1.72][j % 5], x0 = -0.06, col = hex(c), L = j % 5 === 2 ? 0.26 : 0.4; loft(solid, Array.from({ length: 9 }, (_, i): Ring => { const s = i / 8, r = (j % 5 < 2 ? 0.2 : 0.15) * Math.sin(Math.PI * clamp(0.06 + 0.88 * s)) ** 0.42 * (i % 2 ? 1 : 0.93); return { c: B(x0 - L + 2 * L * s, y, z), w: r * 0.9, h: r, col: i % 4 === 2 ? tone(col, 0.68) : col }; }), 9, [0, 1, 0], own, col); }
      // who rides: a cloak, a wrapped head; nothing of a face
      if (o.rider) {
        const c = hex(o.rider), d = tone(c, 0.7);
        loft(solid, ([[0.0, 1.6, 0.26], [0.0, 1.82, 0.23], [0.01, 2.06, 0.19], [0.02, 2.26, 0.15], [0.03, 2.36, 0.07]] as const).map(([x, y, r], i): Ring => ({ c: B(x, y), w: r, h: r * 0.9, col: i % 2 ? c : d })), 10, [1, 0, 0], own, c);
        loft(solid, ([[0.03, 2.34, 0.06], [0.04, 2.44, 0.115], [0.04, 2.53, 0.12], [0.03, 2.61, 0.07], [0.02, 2.64, 0.01]] as const).map(([x, y, r]): Ring => ({ c: B(x, y), w: r, h: r, col: mix(c, hex("#f3e4c0"), 0.55) })), 9, [1, 0, 0], own, c);
      }
      while (flow.length < (solid.pos.length / 3) * 2) flow.push(0, 0);
      // a short tail, a tuft on the hump, a beard down the neck
      const a = ((pose.tail - 20) * Math.PI) / 180;
      for (let i = 0; i < 8; i++) { const L = 0.5 * (0.7 + 0.4 * R()), z = (R() - 0.5) * 0.04; lock((s) => along(B(-0.72, 1.4, z), [-Math.cos(a), Math.sin(a), 0], L * s, [0, -1, 0], L * 0.25 * s * s), 0.03, norm([0.2, 0.2, i % 2 ? 1 : -1]), L * 0.5, tone(COAT, 0.6 + 0.3 * R())); }
      for (let i = 0; i < 14; i++) { const s = 0.05 + 0.6 * R(), q = neck[Math.floor(s * 8)].c, L = 0.16 + 0.1 * R(); lock((k) => along([q[0] + 0.05, q[1] - 0.03, (R() - 0.5) * 0.02], [0.3, -1, 0], L * k), 0.035, norm([0.4, 0.1, i % 2 ? 1 : -1]), L * 0.3, tone(COAT, 0.62 + 0.3 * R())); }
    },
  };
};
/** 0: walking, by the stride; 1: standing. */
export const CAMELS: Clip[] = [{ poses: 24, loop: true }, { poses: 10, loop: true }];
export const camel = (b: Build, size = 1) => { const step = strideOf(b, size, 1.2, -70), still = step(0.31); return (clip: number, u: number): Shape => { const p: Pose = clip ? { ...still, neck: 0, head: 4 * Math.sin(u * TAU), tail: -76 + 8 * Math.sin(u * TAU * 2), arch: 1, pitch: 0 } : { ...step(u), neck: 3 * Math.sin(u * TAU * 2), head: 3 * Math.sin(u * TAU * 2 + 1) }; return beast(b, p, 2); }; };
