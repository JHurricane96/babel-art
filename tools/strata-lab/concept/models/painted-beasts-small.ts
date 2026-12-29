// The yak, the tapir and the panda; the otter and the beaver; and the small ones that live in groups: meerkat, marmot, prairie dog.
// Built and posed as the others are (beast-kit.ts). The last three sit up on their hind legs at the end of `raise`.
import { clamp, hex, lerp, mix, smooth, sub, tone, type V3 } from "./mesh";
import { each, ears, tail, type Build, type Kit, type Leg, type Slice } from "./beast-kit";
import { body, shell } from "./painted-beasts-more";

const h1 = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

// ---- The yak, 1.6 m at its hump: a dark curtain of hair to its hocks, a white muzzle, horns out and up.
const YK = { coat: hex("#3b322d"), warm: hex("#5a4639"), pale: hex("#a89c8c"), horn: hex("#8b8375"), hoof: hex("#1f1b19") },
  YAK: Build = {
    melt: 0.14,
    tucks: true,
    coat: YK.coat,
    under: YK.coat,
    round: [[62, 20, -20, -62], [70, 40, 12, -16, -46, -76], [80, 58, 36, 14, -8, -30, -54, -80]],
    trunk: body([[-1.0, 1.22, 0.8, 0.06], [-0.93, 1.3, 0.62, 0.23], [-0.7, 1.35, 0.5, 0.33], [-0.35, 1.34, 0.46, 0.37], [0, 1.4, 0.44, 0.385], [0.32, 1.56, 0.44, 0.37], [0.54, 1.6, 0.48, 0.31], [0.74, 1.46, 0.6, 0.21], [0.84, 1.26, 0.8, 0.07]]),
    mark: (x, up, own) => mix(own, YK.warm, 0.7 * smooth(0.2, 0.9, up + 0.12 * Math.sin(x * 21))),
    shag: (x) => 0.018 + 0.014 * smooth(-0.2, 0.4, x),
    hind: { at: [-0.64, 1.02], z: 0.17, len: [0.3, 0.36, 0.32, 0.13], r: [[0.14, 0.22], [0.1, 0.14], [0.058, 0.078], [0.048, 0.054], [0.056, 0.062], [0.07, 0.084]], low: YK.coat, hoof: YK.hoof },
    fore: { at: [0.46, 0.92], z: 0.165, len: [0.24, 0.33, 0.27, 0.13], r: [[0.13, 0.2], [0.094, 0.12], [0.06, 0.068], [0.05, 0.054], [0.058, 0.062], [0.072, 0.086]], low: YK.coat, hoof: YK.hoof },
    neck: { at: [0.6, 1.12], long: 0.46, lie: -6, r: [[-0.5, 0, 0.18, 0.22, 0.3], [-0.1, 0, 0.23, 0.26, 0.38], [0.4, 0, 0.2, 0.2, 0.32], [1, 0, 0.14, 0.13, 0.19]] },
    head: [[-0.1, 0, 0.08, 0.09, 0.11], [0, 0.02, 0.14, 0.12, 0.15], [0.13, 0.01, 0.13, 0.095, 0.14], [0.28, -0.01, 0.095, 0.078, 0.1], [0.4, -0.02, 0.088, 0.07, 0.08, YK.pale], [0.47, -0.025, 0.076, 0.055, 0.062, YK.pale], [0.49, -0.025, 0.04, 0.03, 0.034, tone(YK.pale, 0.6)]],
    carry: { walk: [-14, -50], run: [-6, -38], look: [10, -32], graze: -72, stoop: 3 },
    walk: { stride: 1.05, lift: 0.09, seconds: 1.4 },
    run: { stride: 2.4, lift: 0.22, seconds: 0.58, rock: 6, rise: 0.07, bow: 5 },
    more(k) {
      for (const s of [1, -1]) {
        const at = (t: number) => k.H(0.0 - 0.02 * t + 0.1 * Math.sin(t * 3), 0.1 + 0.02 * t + 0.34 * t * t, (0.1 + 0.3 * Math.sin(t * 2)) * s);
        k.rod([0, 0.2, 0.4, 0.6, 0.8, 1].map(at), [0.046, 0.043, 0.036, 0.027, 0.016, 0.004], (i) => tone(YK.horn, 0.95 - 0.11 * i));
        // the curtain along its flanks and over its shoulder
        const J = [9, 18, 34][k.detail],
          I = [2, 3, 5][k.detail],
          own = Array.from({ length: J + 1 }, () => [k.R(), k.R(), k.R()]);
        k.sheet(own.map(([a, b, c], j) => {
          const x = lerp(-0.92, 0.7, j / J),
            long = lerp(0.42, 0.62, a) * (j % 2 ? 0.86 : 1);
          return Array.from({ length: I + 1 }, (_, i): V3 => { const t = i / I, q = k.on(x, 0.5 - 0.8 * Math.min(1, t * 1.6), s, lerp(-0.035, 0.03 + 0.025 * b, smooth(0, 0.35, t))); const g = Math.max(0, t - 0.4) / 0.6; return [q[0] - 0.05 * g * (c - 0.3), Math.max(0.16, q[1] - long * g), q[2] + 0.02 * s * Math.sin(j * 1.7) * t]; });
        }), 0.02, (o, d) => tone(mix(YK.warm, YK.coat, smooth(-0.3, 0.4, o)), lerp(1, 0.8 + 0.4 * h1(Math.round(d * J) + 3), smooth(0.1, 0.6, o))), 0.16);
      }
      ears(k, -0.05, -0.01, 0.12, 0.13, 0.034, YK.coat, 0.35);
      each([4, 12, 30][k.detail], (t, i) => k.lock(k.N(lerp(-0.1, 0.9, t), lerp(-0.3, -0.16, t), 0.2 * (h1(i) - 0.5)), [-0.1, -1, 0.1 * (h1(i + 2) - 0.5)], 0.22 + 0.08 * k.R(), [0.075, 0.052, 0.036][k.detail], tone(YK.coat, 0.9 + 0.35 * k.R()), 0.12));
      each([4, 12, 30][k.detail], (t, i) => k.lock(k.B(lerp(0.7, -0.1, t), lerp(1.5, 1.37, t), 0.14 * (h1(i) - 0.5)), [-0.8, -0.1, (h1(i + 3) - 0.5) * 1.6], 0.2 + 0.06 * k.R(), [0.08, 0.055, 0.038][k.detail], tone(YK.warm, 0.8 + 0.35 * k.R()), 0.05, 0.5));
      // a tail like a horse's
      tail(k, -0.98, 1.24, 0.66, 0.035, YK.coat, YK.coat, 0.12, 0.34);
    },
  };

// ---- The tapir, 1 m: high behind, round eared, black before and behind with a white cloth over its back; its nose a short trunk.
const TP = { black: hex("#2f2c2d"), white: hex("#b7b1a6") },
  TAPIR: Build = {
    melt: 0.02,
    coat: TP.black,
    under: TP.black,
    fine: [2, 3, 5],
    round: [[60, 14, -28, -70], [72, 42, 12, -16, -44, -76], [82, 62, 40, 18, -4, -26, -50, -80]],
    trunk: body([[-0.76, 0.86, 0.66, 0.05], [-0.7, 0.96, 0.54, 0.18], [-0.5, 1.03, 0.44, 0.25], [-0.18, 1.04, 0.39, 0.28], [0.16, 1.0, 0.38, 0.28], [0.42, 0.98, 0.41, 0.24], [0.6, 0.94, 0.48, 0.17], [0.68, 0.82, 0.6, 0.06]]),
    mark: (x, up, own) => mix(own, TP.white, smooth(-0.62, -0.5, up + 0.5 * smooth(0.02, 0.2, x) * 0.4) * smooth(-0.72, -0.64, x) * smooth(0.17, 0.09, x + 0.05 * up)),
    limb: (t, own) => mix(TP.black, own, smooth(0.3, 0.2, t) * 0),
    hind: { at: [-0.5, 0.74], z: 0.14, len: [0.24, 0.26, 0.2, 0.1], r: [[0.12, 0.2], [0.085, 0.115], [0.05, 0.062], [0.042, 0.047], [0.048, 0.052], [0.058, 0.07]], low: TP.black, hoof: hex("#4a4644") },
    fore: { at: [0.4, 0.66], z: 0.135, len: [0.18, 0.25, 0.18, 0.1], r: [[0.11, 0.16], [0.076, 0.094], [0.05, 0.056], [0.042, 0.046], [0.048, 0.052], [0.058, 0.07]], low: TP.black, hoof: hex("#4a4644") },
    neck: { at: [0.5, 0.76], long: 0.36, lie: 10, r: [[-0.6, 0, 0.14, 0.15, 0.17], [0, 0, 0.17, 0.19, 0.23], [0.5, 0, 0.145, 0.16, 0.18], [1, 0, 0.115, 0.125, 0.135]] },
    head: [[-0.1, 0, 0.065, 0.075, 0.08], [0, 0.02, 0.115, 0.115, 0.125], [0.12, 0.012, 0.105, 0.09, 0.115], [0.24, -0.008, 0.075, 0.07, 0.082], [0.32, -0.022, 0.058, 0.06, 0.066], [0.385, -0.05, 0.047, 0.05, 0.052], [0.425, -0.085, 0.038, 0.04, 0.036], [0.435, -0.108, 0.02, 0.022, 0.018]],
    carry: { walk: [8, -30], run: [4, -22], look: [24, -16], graze: -60, stoop: 5 },
    walk: { stride: 0.85, lift: 0.08, seconds: 1.05 },
    run: { stride: 2.2, lift: 0.18, seconds: 0.48, rock: 6, rise: 0.06, bow: 8 },
    more(k) {
      shell(k, -0.05, 0.085, 0.07, 0.1, 0.085, 0.35, TP.black, TP.white);
      tail(k, -0.74, 0.86, 0.09, 0.03, TP.black, TP.black, 0.5, 0.03);
    },
  };

// ---- The panda, 0.75 m at the shoulder: round, white, with black legs, a black band over the shoulders and black ears on a great round head.
const PD = { white: hex("#cbc4b6"), shade: hex("#a59d8f"), black: hex("#2c2928") },
  PANDA: Build = {
    coat: PD.white,
    under: PD.shade,
    fine: [2, 3, 5],
    pale: [-0.4, -0.95],
    trunk: body([[-0.68, 0.6, 0.44, 0.05], [-0.62, 0.7, 0.33, 0.19], [-0.42, 0.77, 0.24, 0.275], [-0.12, 0.79, 0.21, 0.305], [0.18, 0.78, 0.23, 0.29], [0.38, 0.77, 0.28, 0.24], [0.52, 0.7, 0.36, 0.16], [0.6, 0.6, 0.46, 0.05]]),
    shag: () => 0.012,
    mark: (x, _up, own) => mix(own, PD.black, smooth(0.13, 0.21, x) * smooth(0.52, 0.42, x)),
    nape: (s, _up, own) => mix(own, PD.black, smooth(0.12, -0.05, s)),
    limb: () => PD.black,
    face: (f, up, own) => mix(own, PD.black, Math.max(0.95 * smooth(0.225, 0.25, f) * smooth(-0.3, 0.1, up), 0.72 * smooth(1.25, 0.35, Math.hypot((f - 0.125) / 0.062, (up - 0.22) / 0.42)))),
    hind: { at: [-0.42, 0.52], z: 0.15, len: [0.2, 0.19, 0.08, 0.1], r: [[0.14, 0.2], [0.11, 0.135], [0.085, 0.096], [0.074, 0.08], [0.078, 0.092], [0.086, 0.118]], low: PD.black, hoof: PD.black, hock: -10, lean: 1.2 },
    fore: { at: [0.33, 0.5], z: 0.155, len: [0.17, 0.19, 0.09, 0.09], r: [[0.13, 0.175], [0.108, 0.125], [0.086, 0.094], [0.076, 0.082], [0.08, 0.092], [0.09, 0.118]], low: PD.black, hoof: PD.black, lean: 1.1 },
    neck: { at: [0.4, 0.58], long: 0.26, lie: 8, r: [[-0.4, 0, 0.18, 0.18, 0.2], [0.2, 0, 0.19, 0.19, 0.2], [1, 0, 0.165, 0.16, 0.165]] },
    head: [[-0.11, 0.01, 0.1, 0.11, 0.11], [-0.02, 0.025, 0.18, 0.165, 0.165], [0.08, 0.02, 0.182, 0.15, 0.165], [0.16, -0.005, 0.13, 0.1, 0.13], [0.215, -0.025, 0.085, 0.068, 0.09], [0.26, -0.03, 0.058, 0.046, 0.055], [0.275, -0.03, 0.03, 0.024, 0.028]],
    carry: { walk: [0, -26], run: [2, -18], look: [22, -12], graze: -62, stoop: 4, tug: 8 },
    walk: { stride: 0.62, lift: 0.07, seconds: 1.15 },
    run: { stride: 1.3, lift: 0.14, seconds: 0.55, rock: 8, rise: 0.05, bow: 9 },
    tall: 0,
    crouch: 0.03,
    more(k) {
      shell(k, -0.03, 0.12, 0.115, 0.1, 0.11, 0.4, PD.black, PD.black);
      tail(k, -0.65, 0.6, 0.09, 0.045, PD.white, PD.white, 0.3, 0.05);
    },
  };

/** A small round body on short legs, by a few measures (m): its shoulder's height, length of trunk, half width, legs, head, tail. */
interface Small { tall: number; long: number; wide: number; belly: number; coat: V3; back: V3; under: V3; foot: V3; head: number; muzzle: number; neck: number; thick: number; ear: number; stride: number; up?: boolean; shag?: number; tail: (k: Kit) => void; more?: (k: Kit) => void; mark?: Build["mark"]; face?: Build["face"] }
function small(o: Small): Build {
  const T = o.tall,
    L = o.long,
    W = o.wide,
    leg = (at: [number, number], hind: boolean): Leg => {
      const h = at[1];
      return { at, z: W * 0.62, len: hind ? [h * 0.41, h * 0.39, h * 0.19, h * 0.2] : [h * 0.39, h * 0.43, h * 0.16, h * 0.18], r: (hind ? [[0.42, 0.62], [0.3, 0.4], [0.16, 0.2], [0.14, 0.16], [0.16, 0.18], [0.19, 0.3]] : [[0.36, 0.5], [0.25, 0.3], [0.16, 0.18], [0.14, 0.15], [0.16, 0.17], [0.19, 0.26]]).map(([a, b]): [number, number] => [a * W, b * W]), low: o.foot, hoof: o.foot, hock: -18, lean: 1.5 };
    };
  return {
    melt: 0.13 * T,
    coat: o.coat,
    under: o.under,
    pale: [-0.2, -0.7],
    trunk: body([[-0.51 * L, 0.52 * T, 0.38 * T, W * 0.14], [-0.47 * L, 0.7 * T, lerp(0.42 * T, o.belly, 0.5), W * 0.55], [-0.36 * L, 0.89 * T, lerp(0.42 * T, o.belly, 0.85), W * 0.88], [-0.2 * L, 1.0 * T, o.belly, W], [0, T, o.belly, W * 0.97], [0.2 * L, 0.94 * T, lerp(o.belly, 0.4 * T, 0.1), W * 0.86], [0.35 * L, 0.88 * T, lerp(o.belly, 0.45 * T, 0.35), W * 0.7], [0.46 * L, 0.8 * T, 0.42 * T, W * 0.42], [0.51 * L, 0.7 * T, 0.54 * T, W * 0.13]]),
    shag: () => o.shag ?? 0.007 * T,
    mark: o.mark ?? ((_x, up, own) => mix(own, o.back, 0.7 * smooth(0.3, 0.9, up))),
    face: o.face,
    hind: leg([-0.3 * L, 0.6 * T], true),
    fore: leg([0.3 * L, 0.56 * T], false),
    neck: { at: [0.36 * L, 0.74 * T], long: o.neck, lie: 20, r: [[-0.9, -0.0, 0.7, 0.7, 0.8], [-0.2, 0, 0.95, 0.9, 1], [0.5, 0, 0.88, 0.84, 0.92], [1, 0, 0.7, 0.68, 0.72]].map(([s, a, w, u, d]): Slice => [s, a, w * o.thick, u * o.thick, d * o.thick]) },
    head: [[-0.4, 0, 0.4, 0.4, 0.42], [-0.05, 0.08, 0.74, 0.66, 0.64], [0.4, 0.05, 0.72, 0.56, 0.6], [0.85, -0.1, 0.48, 0.36, 0.46], [0.85 + 0.45 * o.muzzle, -0.16, 0.32, 0.26, 0.32], [0.95 + 0.6 * o.muzzle, -0.16, 0.18, 0.14, 0.18, hex("#2a2422")]].map(([f, u, w, a, d, c]) => [(f as number) * o.head, (u as number) * o.head, (w as number) * o.head, (a as number) * o.head, (d as number) * o.head, c as V3 | undefined]),
    carry: { walk: [14, -16], run: [10, -10], look: [48, -8], graze: -52, stoop: 6, tug: 12 },
    walk: { stride: o.stride, lift: 0.12 * T, seconds: 0.42 * Math.sqrt(o.stride / 0.3) + 0.1 },
    run: { stride: o.stride * 1.85, lift: 0.26 * T, seconds: 0.3, rock: 9, rise: 0.12 * T, bow: 24 },
    crouch: 0.03 * T,
    ...(o.up && { sits: true }),
    more(k) {
      shell(k, -0.05 * o.head, 0.5 * o.head, 0.5 * o.head, o.ear, o.ear * 1.1, 0.5, tone(o.coat, 0.8), tone(o.coat, 0.6));
      o.tail(k);
      o.more?.(k);
    },
  };
}
/** A tail that lies along behind it, round or flat, over the ground. */
const trail = (long: number, r: (t: number) => number, x: number, y: number, c: (t: number) => V3, flat = 0) => (k: Kit) => {
  const n = [6, 11, 20][k.detail],
    side = k.pose.tail < 0.5 ? k.pose.tail : 0,
    up = smooth(0.3, 0.7, k.pose.tail),
    root = k.B(x, y),
    at = (t: number): V3 => [root[0] - long * t * lerp(0.94, 1, up), (() => { const low = flat ? 0.02 : r(t) + 0.005, down = low + Math.max(0, root[1] - low) * Math.exp(-(((2.1 * long * t) / Math.max(0.05, root[1])) ** 1.35)); return lerp(down, Math.max(low, root[1] - 0.12 * long * t), up); })(), root[2] + 1.6 * side * long * t * t];
  if (!flat) return k.rod(Array.from({ length: n + 1 }, (_, i) => at(i / n)), Array.from({ length: n + 1 }, (_, i) => r(i / n)), (i) => c(i / n), 0.06);
  const J = [2, 4, 6][k.detail];
  k.sheet(Array.from({ length: J + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i): V3 => { const t = i / n, q = at(t), w = r(t) * flat * Math.sqrt(Math.max(0.02, 1 - Math.max(0, (t - 0.72) / 0.28) ** 2)); return [q[0], q[1] + 0.02, q[2] + (2 * j / J - 1) * w]; })), 0.03, (o) => c(o));
};
const OT = { coat: hex("#5b4838"), back: hex("#46372c"), under: hex("#a4917a") },
  BV = { coat: hex("#5e4633"), back: hex("#4a3728"), under: hex("#6f5843"), tail: hex("#38332f") },
  MT = { coat: hex("#a08a6c"), back: hex("#7e6a52"), under: hex("#b9a88c"), dark: hex("#3b302a") },
  MM = { coat: hex("#84705a"), back: hex("#625546"), under: hex("#a87e55"), dark: hex("#41372f") },
  PR = { coat: hex("#a38763"), back: hex("#8d7352"), under: hex("#bfab8a") };
export const SMALL_BEASTS: Record<string, Build> = {
  yak: YAK,
  tapir: TAPIR,
  panda: PANDA,
  // long and low, thick necked, a tail as thick as a leg
  otter: small({ tall: 0.27, long: 0.66, wide: 0.085, belly: 0.07, ...OT, foot: OT.back, head: 0.095, muzzle: 0.4, neck: 0.17, thick: 0.075, ear: 0.022, stride: 0.24, tail: trail(0.46, (t) => lerp(0.05, 0.012, t), -0.31, 0.19, () => OT.back) }),
  // a hump of fur with a paddle
  beaver: small({ tall: 0.4, long: 0.72, wide: 0.165, belly: 0.06, ...BV, foot: hex("#3a302a"), head: 0.125, muzzle: 0.2, neck: 0.11, thick: 0.115, ear: 0.035, stride: 0.27, shag: 0.004, tail: trail(0.36, (t) => lerp(0.05, 0.085, smooth(0, 0.5, t)), -0.33, 0.14, (t) => mix(BV.coat, BV.tail, smooth(0.05, 0.25, t)), 1) }),
  meerkat: small({ up: true, tall: 0.17, long: 0.27, wide: 0.042, belly: 0.075, ...MT, foot: MT.coat, head: 0.05, muzzle: 0.75, neck: 0.07, thick: 0.033, ear: 0.018, stride: 0.13, tail: trail(0.21, (t) => lerp(0.012, 0.005, t), -0.125, 0.13, (t) => mix(MT.coat, MT.dark, smooth(0.75, 0.95, t))),
    // bars over its back, dark round where its eyes would be
    mark: (x, up, own) => mix(own, MT.back, smooth(0.1, 0.7, up) * (0.35 + 0.65 * smooth(0.1, 0.7, Math.sin(x * 190)) * smooth(0.05, -0.02, x))), face: (f, up, own) => mix(own, MT.dark, 0.85 * smooth(0.014, 0.006, Math.abs(f - 0.026)) * smooth(0.35, 0.15, Math.abs(up - 0.25))) }),
  marmot: small({ up: true, tall: 0.24, long: 0.42, wide: 0.105, belly: 0.05, ...MM, foot: MM.dark, head: 0.078, muzzle: 0.4, neck: 0.07, thick: 0.072, ear: 0.022, stride: 0.185, shag: 0.003, tail: trail(0.17, (t) => lerp(0.028, 0.022, t), -0.19, 0.12, (t) => mix(MM.back, MM.dark, t)), face: (f, _up, own) => mix(own, MM.dark, 0.6 * smooth(0.03, -0.01, f)) }),
  "prairie-dog": small({ up: true, tall: 0.17, long: 0.29, wide: 0.066, belly: 0.04, ...PR, foot: PR.under, head: 0.055, muzzle: 0.4, neck: 0.05, thick: 0.05, ear: 0.012, stride: 0.13, tail: trail(0.09, (t) => lerp(0.014, 0.012, t), -0.135, 0.09, (t) => mix(PR.coat, hex("#3d342c"), smooth(0.6, 0.9, t))) }),
};
