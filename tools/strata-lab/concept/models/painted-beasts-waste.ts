// Beasts of the emptiest countries, in the form of beast-kit.ts: the oryx of the dunes, pale with dark legs and two long
// straight horns, and the musk ox of the snow, a dark low shape with hair down to its hocks.
import { type Build, add, ears, each, tail } from "./beast-kit";
import { type V3, hex, lerp, mix, norm, smooth, sub, tone } from "./mesh";

// ---- The oryx, 1.15 m at the shoulder, its horns 0.85 m: nearly white against the sand, legs, face and a line along its flank dark.
const OX = { coat: hex("#d8d0c1"), under: hex("#ece7dc"), dark: hex("#41332b"), leg: hex("#4c3b30"), horn: hex("#2f2925"), nose: hex("#3a302b") };
const ORYX: Build = {
  coat: OX.coat,
  under: OX.under,
  pale: [-0.62, -0.86],
  round: [[60, 12, -26, -44, -76], [66, 34, 6, -14, -30, -42, -76], [80, 56, 32, 8, -10, -22, -34, -44, -60, -82]],
  trunk: [
    [-0.75, 1.07, 0.035, 0.06, 0.09],
    [-0.7, 1.06, 0.135, 0.13, 0.19],
    [-0.54, 1.04, 0.19, 0.16, 0.24],
    [-0.28, 1.01, 0.2, 0.155, 0.25],
    [0, 1, 0.212, 0.165, 0.285],
    [0.26, 1.0, 0.205, 0.205, 0.31],
    [0.44, 1.02, 0.17, 0.2, 0.29],
    [0.58, 1.05, 0.11, 0.14, 0.2],
    [0.66, 1.06, 0.04, 0.055, 0.075],
  ],
  mark: (x, up, own) => mix(own, OX.dark, 0.92 * smooth(-0.7, -0.6, up) * smooth(-0.4, -0.48, up) * smooth(-0.44, -0.3, x) * smooth(0.46, 0.34, x)),
  // the dark comes up the legs to just under the body
  limb: (t, own) => mix(own, OX.leg, smooth(0.32, 0.42, t)),
  face: (s, up, own) => mix(own, OX.dark, Math.max(smooth(0.04, 0.08, s) * smooth(0.31, 0.26, s) * smooth(0.05, 0.4, up), smooth(0.03, 0.05, s) * smooth(0.17, 0.12, s) * smooth(-0.75, -0.55, up))),
  hind: { at: [-0.5, 1.0], z: 0.125, len: [0.29, 0.355, 0.33, 0.13], r: [[0.11, 0.19], [0.074, 0.108], [0.037, 0.054], [0.027, 0.034], [0.035, 0.04], [0.041, 0.054]], low: OX.leg, hoof: hex("#26201c") },
  fore: { at: [0.4, 0.9], z: 0.11, len: [0.225, 0.33, 0.285, 0.125], r: [[0.09, 0.15], [0.068, 0.088], [0.037, 0.043], [0.028, 0.032], [0.035, 0.039], [0.041, 0.053]], low: OX.leg, hoof: hex("#26201c") },
  neck: { at: [0.47, 1.12], long: 0.6, lie: 30, r: [[-0.16, 0, 0.1, 0.07, 0.17], [0.15, 0, 0.118, 0.145, 0.18], [0.45, 0, 0.094, 0.12, 0.14], [0.75, 0, 0.077, 0.094, 0.108], [1, 0, 0.066, 0.076, 0.082]] },
  head: [
    [-0.06, 0.005, 0.042, 0.048, 0.055],
    [0, 0.014, 0.07, 0.072, 0.082],
    [0.1, 0.002, 0.066, 0.062, 0.08],
    [0.21, -0.016, 0.048, 0.044, 0.054],
    [0.31, -0.026, 0.038, 0.035, 0.038, OX.under],
    [0.355, -0.028, 0.031, 0.027, 0.029, OX.nose],
    [0.368, -0.028, 0.014, 0.012, 0.012, OX.nose],
  ],
  carry: { walk: [40, -34], run: [30, -24], look: [58, -22], graze: -68, stoop: 4 },
  walk: { stride: 1.15, lift: 0.11, seconds: 1.15 },
  run: { stride: 3.4, lift: 0.3, seconds: 0.48, rock: 5, rise: 0.09, bow: 9 },
  more(k) {
    for (const s of [1, -1]) {
      // straight back from the brow, and nearly side by side
      const at = (t: number) => k.H(-0.005 - 0.6 * t - 0.03 * Math.sin(Math.PI * t), 0.062 + 0.56 * t + 0.03 * Math.sin(Math.PI * t), (0.03 + 0.09 * t) * s),
        n = [7, 12, 20][k.detail];
      k.rod(Array.from({ length: n + 1 }, (_, i) => at(i / n)), Array.from({ length: n + 1 }, (_, i) => [0.026, 0.022, 0.02][k.detail] * (1 - 0.86 * (i / n) ** 1.3) * (i % 2 && i < 0.6 * n ? 1.12 : 1)), (i) => tone(OX.horn, i % 2 && i < 0.6 * n ? 1.35 : 0.95));
    }
    ears(k, -0.03, 0.02, 0.045, 0.15, 0.03, OX.coat, 0.05);
    tail(k, -0.73, 1.13, 0.52, 0.017, OX.coat, OX.dark, 0.42, 0.14);
  },
};

// ---- The musk ox, 1.3 m at the shoulder: a hump, a head carried low, horns from a pale plate over the brow down past the cheeks and out,
// a pale saddle, pale stockings under a skirt of long hair.
const MX = { coat: hex("#3f322b"), warm: hex("#5d483a"), saddle: hex("#a48d70"), leg: hex("#94826a"), horn: hex("#cfc2a6"), tip: hex("#4a4038"), nose: hex("#8d8072") };
const MUSK: Build = {
  tucks: true,
  coat: MX.coat,
  under: MX.coat,
  round: [[62, 20, -20, -62], [70, 40, 12, -16, -46, -76], [80, 58, 36, 14, -8, -30, -54, -80]],
  trunk: [
    [-0.9, 1.0, 0.06, 0.09, 0.2],
    [-0.84, 0.99, 0.23, 0.17, 0.4],
    [-0.64, 0.97, 0.325, 0.215, 0.49],
    [-0.34, 0.96, 0.365, 0.23, 0.53],
    [-0.02, 0.97, 0.375, 0.255, 0.55],
    [0.28, 0.99, 0.355, 0.33, 0.56],
    [0.5, 0.99, 0.3, 0.315, 0.53],
    [0.68, 0.96, 0.2, 0.22, 0.42],
    [0.77, 0.94, 0.07, 0.09, 0.16],
  ],
  mark: (x, up, own) => mix(mix(own, MX.warm, 0.7 * smooth(-0.2, 0.5, up + 0.12 * Math.sin(x * 23))), MX.saddle, 0.92 * smooth(0.5, 0.74, up + 0.06 * Math.sin(x * 31)) * smooth(-0.62, -0.42, x) * smooth(0.18, 0.02, x)),
  shag: (x) => 0.02 + 0.012 * smooth(-0.2, 0.4, x),
  limb: (t, own) => mix(own, MX.leg, smooth(0.36, 0.46, t)),
  hind: { at: [-0.56, 0.86], z: 0.16, len: [0.25, 0.3, 0.27, 0.11], r: [[0.13, 0.2], [0.09, 0.13], [0.056, 0.072], [0.046, 0.05], [0.052, 0.056], [0.064, 0.078]], low: MX.leg, hoof: hex("#2a2420") },
  fore: { at: [0.42, 0.78], z: 0.155, len: [0.2, 0.28, 0.23, 0.11], r: [[0.12, 0.18], [0.088, 0.11], [0.056, 0.064], [0.047, 0.05], [0.054, 0.057], [0.066, 0.08]], low: MX.leg, hoof: hex("#2a2420") },
  neck: { at: [0.56, 0.98], long: 0.42, lie: 4, r: [[-0.2, 0, 0.25, 0.27, 0.42], [0.2, 0, 0.245, 0.25, 0.4], [0.6, 0, 0.2, 0.18, 0.33], [1, 0, 0.14, 0.125, 0.2]] },
  head: [
    [-0.1, 0.0, 0.08, 0.08, 0.12],
    [0, 0.02, 0.145, 0.115, 0.17],
    [0.12, 0.01, 0.135, 0.095, 0.16],
    [0.26, -0.01, 0.105, 0.075, 0.115],
    [0.38, -0.025, 0.085, 0.064, 0.082, mix(MX.coat, MX.nose, 0.45)],
    [0.45, -0.035, 0.068, 0.05, 0.06, MX.nose],
    [0.468, -0.035, 0.03, 0.022, 0.028, MX.nose],
  ],
  carry: { walk: [-14, -52], run: [-6, -40], look: [10, -34], graze: -72, stoop: 4 },
  walk: { stride: 0.95, lift: 0.08, seconds: 1.3 },
  run: { stride: 2.2, lift: 0.2, seconds: 0.55, rock: 6, rise: 0.07, bow: 5 },
  more(k) {
    for (const s of [1, -1]) {
      // the plate over the brow, down close to the cheek, out and up to a dark point
      const P = [[0.0, 0.13, 0.012], [0.015, 0.125, 0.09], [0.03, 0.03, 0.172], [0.06, -0.12, 0.2], [0.13, -0.19, 0.235], [0.21, -0.15, 0.285], [0.25, -0.06, 0.31]].map(([f, u, z]) => k.H(f, u, z * s)),
        n = [6, 10, 18][k.detail],
        at = (t: number): V3 => { const x = t * (P.length - 1), i = Math.min(P.length - 2, Math.floor(x)); return mix(P[i], P[i + 1], x - i); };
      k.rod(Array.from({ length: n + 1 }, (_, i) => at(i / n)), Array.from({ length: n + 1 }, (_, i) => lerp(0.062, 0.008, (i / n) ** 1.2)), (i) => mix(MX.horn, MX.tip, smooth(0.62, 0.95, i / n)));
    }
    ears(k, -0.06, -0.01, 0.12, 0.12, 0.034, MX.coat, 0.3);
    // the skirt: hair that hangs from the middle of its sides to the hocks as one curtain, in hanks of uneven depth and length
    for (const s of [1, -1]) {
      const J = [9, 19, 38][k.detail],
        I = [2, 3, 5][k.detail],
        own = Array.from({ length: J + 1 }, () => [k.R(), k.R(), k.R(), k.R()]),
        rows = own.map(([a, b, c, d], j) => {
          const x = lerp(-0.87, 0.7, j / J) + (0.7 * (a - 0.5)) / J,
            hank = 0.5 + 0.5 * Math.sin(x * 10 + s * 1.3) * Math.sin(x * 4.3 + 2 * s),
            // (nearly every other one ends short: that is what makes the edge ragged)
            long = (0.12 + 0.15 * hank + 0.13 * b) * (j % 2 ? 1 : 0.35 + 0.5 * c) * (0.6 + 0.4 * smooth(0, 0.12, j / J) * smooth(1, 0.9, j / J)),
            deep = 0.012 + 0.036 * d,
            hem = k.on(x, -0.72, s, deep);
          return Array.from({ length: I + 1 }, (_, i): V3 => {
            const t = i / I,
              q = t / 0.56;
            if (q < 1) return k.on(x, lerp(0.16 - 0.42 * c, -0.72, q), s, lerp(-0.012, deep, smooth(0, 0.7, q)));
            const e = (t - 0.56) / 0.44;
            return add(hem, [-0.05 * e * (0.4 + a), -long * e, s * (0.012 - 0.05 * e * e)]);
          });
        });
      k.sheet(rows, 0.014, (down, along) => { const [a, , c, d] = own[Math.round(along * J)]; return tone(mix(MX.coat, MX.warm, (0.55 - 0.4 * down) * (0.4 + 0.8 * a)), (0.74 + 0.36 * d + 0.1 * c) * lerp(1, 0.86, down)); }, 0.09);
    }
    each([4, 11, 22][k.detail], (t) => k.lock(k.N(lerp(0, 1, t), lerp(-0.36, -0.17, t), 0.2 * (k.R() - 0.5)), [-0.15, -1, 0.3 * (k.R() - 0.5)], 0.16 + 0.07 * k.R(), [0.07, 0.05, 0.032][k.detail], tone(MX.coat, 0.85 + 0.4 * k.R()), 0.08));
    each([3, 8, 18][k.detail], (t) => k.lock(k.on(lerp(0.56, 0.12, t), lerp(0.99, 0.8, k.R()), k.R() < 0.5 ? 1 : -1, -0.01), [-0.9, -0.28, 0.5 * (k.R() - 0.5)], 0.13 + 0.05 * k.R(), [0.05, 0.03, 0.026][k.detail], mix(MX.coat, MX.warm, k.R()), 0.03, 0.35));
  },
};
export const WASTE_BEASTS: Record<string, Build> = { oryx: ORYX, muskox: MUSK };
