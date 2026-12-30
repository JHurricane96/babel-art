// The animals of a hamlet: sheep (white, and a brown one here and there), goats (pied, and tawny), cows (red with a white face, and
// black and white), a donkey under a pack, hens and a cock. Built and posed as the painted land's other animals are (beast-kit.ts), the
// birds as its waders are (painted-waders.ts).
import { hex, lerp, mix, smooth, sub, tone, type V3 } from "./mesh";
import { add, each, ears, soft, tail, type Build, type Kit, type Leg, type Slice } from "./beast-kit";
import { sized } from "./painted-beasts-far";
import { HORSES } from "./painted-horses";
import type { Wader } from "./painted-waders";

const h1 = (n: number) => { const s = Math.sin(n * 91.7 + 4.1) * 43758.5453; return s - Math.floor(s); };
/** Points evenly round a skin, twice `half` of them (degrees up one side; the kit mirrors them). */
const round = (half: number) => Array.from({ length: half }, (_, i) => -90 + ((i + 0.5) * 180) / half);
/** A leg of the ibex's make: a joint so high, muscle and bone so thick beside its height. */
const legOf = (hind: boolean, at: [number, number], z: number, k: number, low: V3, hoof: V3): Leg => {
  const h = at[1];
  return hind
    ? { at, z, len: [0.3 * h, 0.347 * h, 0.32 * h, 0.15 * h], r: [[0.122 * h, 0.21 * h], [0.086 * h, 0.12 * h], [0.048 * h, 0.064 * h], [0.037 * h, 0.044 * h], [0.046 * h, 0.053 * h], [0.053 * h, 0.068 * h]].map(([a, b]): [number, number] => [a * k, b * k]), low, hoof }
    : { at, z, len: [0.265 * h, 0.364 * h, 0.303 * h, 0.159 * h], r: [[0.118 * h, 0.194 * h], [0.091 * h, 0.117 * h], [0.053 * h, 0.059 * h], [0.041 * h, 0.047 * h], [0.051 * h, 0.057 * h], [0.059 * h, 0.074 * h]].map(([a, b]): [number, number] => [a * k, b * k]), low, hoof };
};

// ---- Sheep, 0.7 m at the shoulder in the fleece: a deep woolly barrel on thin dark legs, a bare dark face, ears out level.
const sheep = (wool: V3, shade: V3, face: V3): Build => ({
  coat: wool,
  under: shade,
  pale: [-0.1, -0.75],
  trunk: [
    [-0.52, 0.5, 0.05, 0.07, 0.1],
    [-0.48, 0.505, 0.155, 0.145, 0.19],
    [-0.36, 0.51, 0.215, 0.18, 0.235],
    [-0.14, 0.505, 0.24, 0.185, 0.258],
    [0.1, 0.5, 0.236, 0.187, 0.258],
    [0.27, 0.51, 0.205, 0.188, 0.236],
    [0.39, 0.53, 0.15, 0.15, 0.19],
    [0.46, 0.54, 0.055, 0.07, 0.09],
  ],
  shag: () => 0.013,
  fine: [1, 3, 5],
  round: [round(4), round(6), round(10)],
  // the staple of the fleece: short curls in rows, their hollows darker
  mark: (x, up, own) => tone(own, 1 + 0.09 * Math.sin(x * 62 + 2.2 * Math.sin(up * 6 + x * 5)) * Math.sin(up * 11 + 2 * Math.sin(x * 17)) - 0.05 * Math.sin(x * 23 + up * 4)),
  nape: (s, up, own) => tone(own, 1 + 0.08 * Math.sin(s * 23 + up * 5) * Math.sin(up * 9 + s * 4)),
  // the wool ends above the knee
  limb: (t, own) => (t < 0.93 ? mix(wool, own, smooth(0.36, 0.46, t)) : own),
  hind: legOf(true, [-0.34, 0.5], 0.1, 0.98, face, hex("#211e1d")),
  fore: legOf(false, [0.27, 0.455], 0.095, 0.98, face, hex("#211e1d")),
  neck: { at: [0.29, 0.585], long: 0.285, lie: 22, r: [[-0.16, 0, 0.14, 0.13, 0.17], [0.15, 0, 0.135, 0.134, 0.17], [0.45, 0, 0.116, 0.12, 0.15], [0.78, 0, 0.095, 0.1, 0.117], [1, 0, 0.074, 0.08, 0.084, mix(wool, face, 0.25)]] },
  head: [
    [-0.05, 0.012, 0.045, 0.045, 0.045, wool],
    [0, 0.016, 0.066, 0.068, 0.068, mix(wool, face, 0.35)],
    [0.05, 0.008, 0.058, 0.056, 0.068, face],
    [0.12, -0.006, 0.046, 0.045, 0.054, face],
    [0.19, -0.016, 0.036, 0.035, 0.04, face],
    [0.232, -0.02, 0.029, 0.025, 0.029, tone(face, 0.72)],
    [0.244, -0.02, 0.012, 0.011, 0.012, tone(face, 0.6)],
  ],
  carry: { walk: [28, -42], run: [22, -30], look: [54, -24], graze: -66, stoop: 5 },
  walk: { stride: 0.6, lift: 0.055, seconds: 0.98 },
  run: { stride: 1.65, lift: 0.17, seconds: 0.42, rock: 7, rise: 0.06, bow: 8 },
  more(k) {
    ears(k, -0.012, 0.022, 0.052, 0.125, 0.024, tone(face, 1.1), 0.5);
    // the fleece's ends, where it hangs clear: along the belly, under the throat, over the brow
    each([12, 34, 72][k.detail], (_t, i) => {
      const s = i % 2 ? 1 : -1,
        x = lerp(-0.47, 0.4, (i * 0.618034) % 1),
        up = -0.68 - 0.27 * h1(i + 1);
      k.lock(k.on(x, up, s, -0.036), [-0.4 + 0.5 * h1(i + 7), -1, 0.1 * s], 0.075 + 0.03 * k.R(), [0.044, 0.032, 0.023][k.detail], soft(tone(mix(wool, shade, 0.75 * smooth(-0.1, -0.75, up)), 0.98 + 0.1 * k.R()), mix(wool, shade, 0.75 * smooth(-0.1, -0.75, up)), [0, 0.3 * up, s]), 0.008, 0.1);
    });
    each([3, 8, 18][k.detail], (t, i) => k.lock(k.N(lerp(-0.05, 0.92, t), lerp(-0.13, -0.075, t), 0.06 * (h1(i + 5) - 0.5)), [-0.35, -1, 0.4 * (h1(i + 9) - 0.5)], 0.045 + 0.03 * k.R(), [0.044, 0.034, 0.026][k.detail], tone(mix(wool, shade, 0.4), 0.95 + 0.16 * k.R()), 0.01, 0.1));
    each([2, 5, 11][k.detail], (t) => k.lock(k.H(-0.035, 0.05, 0.07 * (t - 0.5)), sub(k.H(1, 0.1, 0.8 * (t - 0.5)), k.H(0, 0)), 0.065 + 0.02 * k.R(), [0.036, 0.029, 0.024][k.detail], soft(tone(wool, 1 + 0.08 * k.R()), wool, sub(k.H(0.3, 1), k.H(0, 0))), 0, 0.15));
    k.rod([k.B(-0.5, 0.62), k.B(-0.545, 0.55), k.B(-0.55, 0.46), k.B(-0.545, 0.4)], [0.04, 0.042, 0.036, 0.012], (i) => tone(wool, 0.95 - 0.06 * i), 0.05);
  },
});

// ---- Goats, 0.75 m at the shoulder: lean, long hair on flank and haunch, a beard, horns back in one curve.
interface Hide { coat: V3; under: V3; low: V3; hair: V3; head: V3; mark: NonNullable<Build["mark"]> }
const HORN = hex("#4f473f");
const goat = (C: Hide): Build => ({
  coat: C.coat,
  under: C.under,
  pale: [-0.5, -0.85],
  trunk: [
    [-0.5, 0.67, 0.03, 0.045, 0.06],
    [-0.46, 0.665, 0.1, 0.1, 0.13],
    [-0.34, 0.65, 0.135, 0.12, 0.175],
    [-0.14, 0.63, 0.16, 0.12, 0.21],
    [0.06, 0.625, 0.162, 0.125, 0.222],
    [0.23, 0.635, 0.145, 0.13, 0.215],
    [0.34, 0.65, 0.118, 0.125, 0.185],
    [0.43, 0.66, 0.05, 0.065, 0.09],
  ],
  mark: C.mark,
  hind: legOf(true, [-0.32, 0.62], 0.088, 0.9, C.low, hex("#242120")),
  fore: legOf(false, [0.27, 0.56], 0.08, 0.9, C.low, hex("#242120")),
  neck: { at: [0.31, 0.7], long: 0.36, lie: 34, r: [[-0.16, 0, 0.08, 0.085, 0.12], [0.15, 0, 0.078, 0.092, 0.118], [0.45, 0, 0.062, 0.076, 0.09], [0.75, 0, 0.052, 0.062, 0.07], [1, 0, 0.047, 0.055, 0.056]].map((r): Slice => [r[0], r[1], r[2], r[3], r[4], C.mark(0.4, 0, C.coat)]) },
  head: [
    [-0.05, 0.004, 0.032, 0.036, 0.04, C.head],
    [0, 0.012, 0.055, 0.058, 0.062, C.head],
    [0.07, 0.003, 0.05, 0.05, 0.062, C.head],
    [0.14, -0.01, 0.037, 0.036, 0.043, C.head],
    [0.2, -0.016, 0.031, 0.029, 0.032, mix(C.head, C.under, 0.35)],
    [0.236, -0.018, 0.025, 0.022, 0.024, tone(C.head, 0.7)],
    [0.246, -0.018, 0.011, 0.01, 0.01, tone(C.head, 0.6)],
  ],
  carry: { walk: [46, -34], run: [36, -24], look: [68, -20], graze: -66, stoop: 5 },
  walk: { stride: 0.66, lift: 0.075, seconds: 0.95 },
  run: { stride: 1.95, lift: 0.23, seconds: 0.42, rock: 7, rise: 0.08, bow: 10 },
  more(k) {
    for (const s of [1, -1]) {
      const at = (t: number) => k.H(0.02 - 0.05 * t - 0.17 * t * t, 0.05 + 0.15 * Math.sin(t * 1.75), (0.024 + 0.1 * t ** 1.6) * s);
      k.rod(Array.from({ length: 9 }, (_, i) => at(i / 8)), Array.from({ length: 9 }, (_, i) => 0.0235 * (1 - 0.88 * (i / 8) ** 1.4) * (i % 2 ? 1.1 : 0.93)), (i) => tone(HORN, i % 2 ? 1.15 : 0.85));
      // the long hair of flank and haunch, in a fringe
      each([5, 16, 48][k.detail], (t, i) => {
        const x = lerp(-0.42, 0.3, t),
          up = -0.52 - 0.33 * h1(i + 2);
        k.lock(k.on(x, up, s, -0.01), [-0.3 + 0.3 * k.R(), -1, 0.02 * s], 0.12 + 0.08 * k.R(), [0.034, 0.025, 0.018][k.detail], soft(tone(C.mark(x, up, C.hair), 0.98 + 0.12 * k.R()), C.mark(x, up, C.coat), [0, 0.25 - 0.2 * up, s]), 0.04, 0.1);
      });
    }
    // rough along the spine
    each([5, 12, 26][k.detail], (t) => k.lock(k.on(lerp(-0.42, 0.33, t), 0.97, k.R() < 0.5 ? 1 : -1, -0.012), [-1, 0, 0.5 * (k.R() - 0.5)], 0.08 + 0.03 * k.R(), [0.028, 0.021, 0.016][k.detail], soft(tone(C.mark(lerp(-0.44, 0.33, t), 0.97, C.hair), 0.9 + 0.15 * k.R()), C.mark(lerp(-0.44, 0.33, t), 0.97, C.coat), [0, 1, 0]), 0.01, 0.15));
    ears(k, -0.03, 0.022, 0.042, 0.125, 0.022, tone(C.head, 1.05), 0.42);
    each([2, 5, 11][k.detail], (t) => k.lock(k.H(0.125 + 0.04 * t, -0.03, 0.02 * (k.R() - 0.5)), [-0.12, -1, 0], 0.12 + 0.04 * k.R(), [0.022, 0.017, 0.013][k.detail], soft(tone(C.hair, 0.85 + 0.15 * k.R()), C.head, [0.3, -0.3, k.R() - 0.5]), 0.07));
    // the scut, up
    k.rod([k.B(-0.475, 0.73), k.B(-0.52, 0.79), k.B(-0.555, 0.83)], [0.02, 0.024, 0.006], tone(C.hair, 0.9));
  },
});
const GT = { white: hex("#a5a29c"), dark: hex("#38322f"), tawny: hex("#7d6a58"), black: hex("#2d2a2b") },
  patch = (x: number, up: number) => 0.09 * Math.sin(up * 3.1 + 0.6) + 0.04 * Math.sin(up * 9 + x * 14);

// ---- The cow, 1.32 m at the shoulder: a long level back, a deep belly, a loose fold under the throat, short horns out and forward, an udder.
const cow = (C: Hide & { nose: V3 }): Build => ({
  coat: C.coat,
  under: C.under,
  pale: [-0.62, -0.86],
  trunk: [
    [-1.0, 1.1, 0.06, 0.08, 0.12],
    [-0.94, 1.09, 0.2, 0.19, 0.25],
    [-0.76, 1.08, 0.27, 0.235, 0.35],
    [-0.46, 1.03, 0.295, 0.262, 0.385],
    [-0.12, 0.99, 0.335, 0.292, 0.42],
    [0.2, 0.99, 0.32, 0.302, 0.4],
    [0.46, 1.02, 0.262, 0.29, 0.385],
    [0.64, 1.04, 0.185, 0.235, 0.33],
    [0.74, 1.04, 0.07, 0.1, 0.14],
  ],
  fine: [1, 3, 8],
  round: [round(4), round(7), round(13)],
  mark: C.mark,
  hind: { at: [-0.74, 1.05], z: 0.165, len: [0.33, 0.37, 0.32, 0.15], r: [[0.135, 0.25], [0.092, 0.135], [0.053, 0.074], [0.039, 0.047], [0.05, 0.057], [0.063, 0.076]], low: C.low, hoof: hex("#2a2523") },
  fore: { at: [0.44, 0.9], z: 0.155, len: [0.245, 0.33, 0.265, 0.14], r: [[0.12, 0.2], [0.088, 0.115], [0.056, 0.063], [0.04, 0.046], [0.05, 0.056], [0.064, 0.075]], low: C.low, hoof: hex("#2a2523") },
  neck: { at: [0.54, 1.12], long: 0.6, lie: 14, r: [[-0.16, 0, 0.18, 0.19, 0.32], [0.15, 0, 0.158, 0.178, 0.31], [0.45, 0, 0.125, 0.152, 0.235], [0.75, 0, 0.106, 0.13, 0.165], [1, 0, 0.096, 0.115, 0.125]] },
  head: [
    [-0.09, 0.01, 0.07, 0.08, 0.08, C.coat],
    [0, 0.022, 0.118, 0.105, 0.118, C.head],
    [0.12, 0.004, 0.12, 0.09, 0.135, C.head],
    [0.26, -0.018, 0.09, 0.072, 0.1, C.head],
    [0.38, -0.03, 0.074, 0.06, 0.075, C.head],
    [0.455, -0.036, 0.074, 0.054, 0.064, C.nose],
    [0.488, -0.038, 0.038, 0.03, 0.034, tone(C.nose, 0.85)],
  ],
  carry: { walk: [12, -46], run: [14, -34], look: [42, -30], graze: -68, stoop: 3 },
  walk: { stride: 1.2, lift: 0.085, seconds: 1.55 },
  run: { stride: 2.9, lift: 0.26, seconds: 0.58, rock: 4.5, rise: 0.055, bow: 5 },
  more(k) {
    for (const s of [1, -1]) {
      const at = (t: number) => k.H(-0.03 + 0.05 * t * t, 0.085 + 0.02 * t + 0.16 * t ** 2.2, (0.07 + 0.19 * Math.sin(t * 1.75)) * s);
      k.rod([at(0), at(0.3), at(0.6), at(0.85), at(1)], [0.033, 0.03, 0.023, 0.013, 0.004], (i) => (i > 2 ? hex("#3a3431") : hex("#8d8472")));
      // hip bone and shoulder blade stand out a little under the hide
      k.rod([k.on(-0.78, 0.72, s, -0.035), k.on(-0.72, 0.62, s, -0.022), k.on(-0.62, 0.6, s, -0.04)], [0.01, 0.05, 0.01], C.mark(-0.72, 0.62, C.coat));
      // teats
      for (const x of [-0.5, -0.4]) k.rod([k.B(x, 0.545, 0.05 * s), k.B(x, 0.475, 0.055 * s)], [0.017, 0.01], hex("#8f6f66"));
    }
    ears(k, -0.045, 0.045, 0.1, 0.17, 0.042, tone(C.coat, 1.05), 0.5);
    k.rod([k.B(-0.68, 0.7), k.B(-0.6, 0.64), k.B(-0.47, 0.61), k.B(-0.36, 0.63), k.B(-0.28, 0.68)], [0.02, 0.1, 0.118, 0.09, 0.02], hex("#9c837a"), 0, [5, 7, 10][k.detail]);
    // the fold that hangs from throat to brisket
    const n = [3, 5, 8][k.detail];
    k.sheet(
      Array.from({ length: 3 }, (_, j) => Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n,
          drop = (0.025 + 0.075 * Math.sin(Math.PI * Math.min(1, t * 1.05)) + 0.012 * Math.sin(t * 19)) * (j / 2);
        return add(add(k.N(lerp(0.82, -0.12, t), lerp(-0.145, -0.29, t ** 0.8)), [0, -1, 0], drop), [0, 0, 1], 0.012 * Math.sin(t * 11 + j));
      })),
      0.028,
      () => tone(C.coat, 0.88),
      0.02,
    );
    // curls on its brow
    each([2, 5, 12][k.detail], (t) => k.lock(k.H(-0.03 + 0.05 * k.R(), 0.115, 0.12 * (t - 0.5)), sub(k.H(1, 0.15, t - 0.5), k.H(0, 0)), 0.07 + 0.03 * k.R(), [0.04, 0.028, 0.02][k.detail], tone(C.head, 0.85 + 0.2 * k.R()), 0.01));
    tail(k, -0.985, 1.22, 0.72, 0.019, C.coat, C.hair, 0.78, 0.17);
  },
});
const CW = { red: hex("#4b3e3b"), dark: hex("#362d2c"), white: hex("#a8a49d"), black: hex("#2a292c"), nose: hex("#7d6862") };
/** The patches of a pied cow: broad, with a clean uneven edge. */
const pied = (x: number, up: number, own: V3) => mix(own, CW.white, Math.max(smooth(-0.02, 0.03, 0.1 - Math.abs(x + 0.32 + 0.1 * Math.sin(up * 2.4 + 0.8) + 0.03 * Math.sin(up * 7))), smooth(-0.02, 0.03, 0.09 - Math.abs(x - 0.42 + 0.14 * up + 0.04 * Math.sin(up * 5))), smooth(-0.35, -0.5, up + 0.12 * Math.sin(x * 9)), smooth(-0.86, -0.92, x)));

// ---- The donkey, 1.13 m at the shoulder: grey, pale round the muzzle and under the belly, a dark cross over the shoulders, a mane that stands.
const DK = { coat: hex("#6c6763"), pale: hex("#9f9a92"), dark: hex("#393432"), blanket: hex("#69433c"), stripe: hex("#94897a"), cane: hex("#6b6051"), sack: hex("#878074") };
const Q = 0.765,
  ASS = sized(HORSES["horse-dun"], Q);
/** Its load: a striped blanket, a pannier on each side, a rolled hide across the top, a girth. */
function load(k: Kit) {
  const rows = [2, 4, 9][k.detail],
    cols = [4, 6, 13][k.detail],
    // over the back from one side to the other
    over = (t: number, x: number, off: number): V3 => {
      const a = lerp(-0.28, Math.PI + 0.28, t);
      return k.on(x, Math.sin(a), Math.cos(a) >= 0 ? 1 : -1, off);
    };
  k.sheet(Array.from({ length: rows }, (_, j) => Array.from({ length: cols + 1 }, (_, i) => over(i / cols, lerp(-0.36, 0.2, j / (rows - 1)), 0.022))), 0.016, (o, d) => tone(Math.abs(d - 0.5) > 0.38 || Math.abs(o - 0.5) > 0.44 ? DK.stripe : DK.blanket, 0.95 + 0.08 * Math.sin(o * 60)));
  const loop = (x: number, off: number, a0: number, a1: number, r: number, c: V3) => {
    const n = [4, 8, 12][k.detail];
    k.rod(Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return k.on(x, Math.sin(a), Math.cos(a) >= 0 ? 1 : -1, off); }), Array.from({ length: n + 1 }, () => r), c, 0, 3);
  };
  for (const x of [-0.24, 0.08]) loop(x, 0.03, -Math.PI / 2, 1.5 * Math.PI, 0.012, DK.dark);
  const n = [5, 6, 10][k.detail];
  for (const s of [1, -1]) {
    const z = 0.335 * s,
      x = -0.08;
    // a deep basket, wider at its mouth, and what is in it
    const y = [0.56, 0.565, 0.68, 0.8, 0.9, 0.905],
      r = [0.02, 0.115, 0.14, 0.152, 0.158, 0.16];
    k.rod(y.map((v) => k.B(x, v, z)), r, (i) => tone(DK.cane, 0.75 + 0.09 * i), 0, n);
    for (const v of [[], [0.88], [0.67, 0.9]][k.detail]) k.rod(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2, q = lerp(0.135, 0.163, (v - 0.64) / 0.26); return k.B(x + q * Math.cos(a), v, z + q * Math.sin(a)); }), Array.from({ length: n + 1 }, () => 0.0105), tone(DK.cane, 1.2), 0, 3);
    const what = s > 0 ? DK.sack : hex("#6d7449");
    k.rod([k.B(x, 0.88, z), k.B(x, 0.925, z), k.B(x, 0.975, z), k.B(x, 0.995, z)], [0.15, 0.14, 0.085, 0.01], (i) => tone(what, 0.8 + 0.12 * i), 0, n);
    each([3, 5, 12][k.detail], (_t, i) => {
      const a = i * 2.4,
        q = 0.12 * Math.sqrt(h1(i + (s > 0 ? 1 : 40)));
      k.lock(k.B(x + q * Math.cos(a), 0.94 + 0.05 * (1 - q / 0.12), z + q * Math.sin(a)), s > 0 ? [Math.cos(a), 0.35, Math.sin(a)] : [0.5 * Math.cos(a), 1, 0.5 * Math.sin(a)], s > 0 ? 0.055 : 0.11, [0.05, 0.036, 0.026][k.detail], tone(what, 0.8 + 0.45 * k.R()), s > 0 ? 0 : 0.02, 0.3);
    });
    // the cords it hangs by
    for (const dx of k.detail > 1 ? [-0.1, 0.1] : []) k.rod([k.B(x + dx, 0.9, z + 0.05 * s), k.on(x + dx, 0.75, s, 0.045), k.on(x + dx, 0.99, s, 0.04)], [0.01, 0.01, 0.01], DK.dark, 0, 3);
  }
  const y = 1.15;
  k.rod([-0.36, -0.355, -0.2, 0, 0.2, 0.355, 0.36].map((z) => k.B(-0.08 + 0.01 * Math.sin(z * 9), y - 0.05 * (z / 0.36) ** 2, z)), [0.01, 0.072, 0.078, 0.076, 0.078, 0.072, 0.01], (i) => tone(DK.sack, i % 6 ? 1 : 0.6), 0, n);
  for (const z of [-0.18, 0.18]) k.rod(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return k.B(-0.08 + 0.083 * Math.cos(a), y - 0.012 + 0.083 * Math.sin(a), z); }), Array.from({ length: 9 }, () => 0.011), DK.dark, 0, 3);
}
const donkey = (pack: boolean): Build => ({
  ...ASS,
  coat: DK.coat,
  under: DK.pale,
  pale: [-0.42, -0.72],
  mark: (x, up, own) => mix(own, DK.dark, 0.85 * Math.max(smooth(0.955, 0.985, up), smooth(0.035, 0.018, Math.abs(x - 0.31)) * smooth(-0.15, 0.15, up))),
  nape: undefined,
  limb: (t, own) => (t < 0.93 ? mix(own, DK.pale, 0.35 * smooth(0.3, 0.6, t)) : own),
  hind: { ...ASS.hind, low: mix(DK.coat, DK.pale, 0.3) },
  fore: { ...ASS.fore, low: mix(DK.coat, DK.pale, 0.3) },
  neck: { at: [0.39, 0.965], long: 0.5, lie: 34, r: ASS.neck.r.map(([s, o, w, u, d]): Slice => [s, o, w * 0.98, u * 0.86, d * 0.9]) },
  head: [
    [-0.065, 0, 0.04, 0.058, 0.06],
    [0, 0, 0.07, 0.086, 0.1],
    [0.1, 0, 0.08, 0.078, 0.13],
    [0.22, 0, 0.062, 0.066, 0.092],
    [0.33, 0, 0.05, 0.055, 0.066, mix(DK.coat, DK.pale, 0.7)],
    [0.415, 0, 0.052, 0.05, 0.06, DK.pale],
    [0.455, -0.005, 0.031, 0.028, 0.036, tone(DK.dark, 1.4)],
  ],
  carry: { walk: [30, -44], run: [26, -28], look: [54, -36], graze: -72, stoop: 5 },
  walk: { stride: 0.98, lift: 0.075, seconds: 1.12 },
  run: { stride: 2.5, lift: 0.24, seconds: 0.48, rock: 5, rise: 0.055, bow: 6 },
  more(k) {
    // the ears are half as long as the head, and stand
    for (const s of [1, -1]) {
      const at = (t: number) => k.H(-0.035 - 0.07 * t, 0.07 + 0.25 * t, (0.036 + 0.075 * t) * s);
      k.rod([at(0), at(0.3), at(0.62), at(0.88), at(1)], [0.02, 0.034, 0.036, 0.022, 0.005], (i) => (i > 2 ? DK.dark : tone(DK.coat, 1.02)), 0.02);
    }
    // a short mane that stands up
    each([6, 10, 30][k.detail], (t) => k.lock(k.N(lerp(-0.05, 0.98, t), lerp(0.13, 0.072, t), 0.012 * (k.R() - 0.5)), sub(k.N(lerp(-0.05, 0.98, t) - 0.12, 0.4), k.N(lerp(-0.05, 0.98, t), 0)), 0.075 + 0.02 * k.R(), [0.036, 0.026, 0.018][k.detail], tone(DK.dark, 0.85 + 0.4 * k.R()), 0.01));
    tail(k, -0.7, 0.96, 0.5, 0.02, tone(DK.coat, 0.92), DK.dark, 0.62, 0.18);
    if (pack) load(k);
  },
});

export const TAME_BEASTS: Record<string, Build> = {
  sheep: sheep(hex("#a3a097"), hex("#77726b"), hex("#38332f")),
  "sheep-brown": sheep(hex("#54463d"), hex("#3b322d"), hex("#2b2624")),
  goat: goat({ coat: GT.dark, under: GT.white, low: GT.dark, hair: GT.dark, head: GT.dark, mark: (x, up, own) => mix(own, GT.white, smooth(0.08, 0.02, x + patch(x, up)) * smooth(-0.46, -0.4, x + 0.3 * patch(x, up))) }),
  "goat-tawny": goat({ coat: GT.tawny, under: hex("#93826e"), low: GT.black, hair: GT.tawny, head: tone(GT.tawny, 0.92), mark: (x, up, own) => mix(own, GT.black, Math.max(0.9 * smooth(0.88, 0.96, up), 0.55 * smooth(-0.3, -0.75, up))) }),
  cow: cow({ coat: CW.red, under: CW.white, low: CW.white, hair: CW.white, head: CW.white, nose: CW.nose, mark: (x, up, own) => mix(mix(own, CW.dark, 0.35 * smooth(0.3, 0.95, up)), CW.white, 0.92 * smooth(-0.42, -0.56, up + 0.06 * Math.sin(x * 11) - 0.35 * smooth(0.5, 0.72, x))) }),
  "cow-pied": cow({ coat: CW.black, under: CW.white, low: CW.white, hair: CW.white, head: CW.black, nose: CW.nose, mark: pied }),
  donkey: donkey(false),
  "donkey-pack": donkey(true),
};

// ---- Hens, 0.4 m: a boat of a body with its tail cocked up, a red comb; they peck three times and look round. The cock is taller, with a sickle tail.
interface Plumage { body: V3; neck: V3; wing: V3; tail: V3; cock?: boolean }
const COMB = hex("#6f2e2a"),
  hen = (C: Plumage): Wader => {
    const q = C.cock ? 1.16 : 1,
      S = (r: [number, number, number, number, number, V3][]): Slice[] => r.map(([x, y, w, u, d, c]) => [x * q, y * q, w * q, u * q, d * q, c]);
    return {
      body: S([
        [-0.19, 0.115, 0.012, 0.03, 0.02, C.tail],
        [-0.14, 0.085, 0.045, 0.06, 0.05, mix(C.body, C.tail, 0.4)],
        [-0.06, 0.055, 0.08, 0.075, 0.085, C.body],
        [0.03, 0.05, 0.09, 0.078, 0.1, C.body],
        [0.1, 0.07, 0.072, 0.075, 0.092, C.body],
        [0.135, 0.088, 0.042, 0.05, 0.062, C.body],
        [0.15, 0.092, 0.014, 0.02, 0.025, C.body],
      ]),
      wing: S([
        [-0.15, 0.06, 0.006, 0.012, 0.012, C.tail],
        [-0.1, 0.055, 0.016, 0.034, 0.034, C.wing],
        [-0.02, 0.055, 0.024, 0.05, 0.052, C.wing],
        [0.06, 0.065, 0.02, 0.042, 0.045, mix(C.wing, C.body, 0.4)],
        [0.1, 0.07, 0.008, 0.016, 0.018, C.body],
      ]),
      out: 0.068 * q,
      hip: 0.185 * q,
      side: 0.035 * q,
      leg: [0.095 * q, 0.105 * q],
      thin: [0.032 * q, 0.011 * q, 0.0085 * q, 0.0095 * q],
      toe: 0.06 * q,
      legs: hex("#8f7a4c"),
      neck: { at: [0.115 * q, 0.1 * q], long: 0.155 * q, w: (s) => q * lerp(0.056, 0.026, smooth(0, 0.85, s)), col: (s, up) => tone(mix(C.body, C.neck, smooth(0.02, 0.3 - 0.12 * up, s)), (1 - 0.1 * smooth(0.2, -0.8, up))) },
      head: S([
        [-0.022, 0, 0.01, 0.012, 0.012, C.neck],
        [0, 0.004, 0.023, 0.025, 0.024, C.neck],
        [0.02, 0.003, 0.021, 0.021, 0.022, mix(C.neck, COMB, 0.6)],
        [0.036, -0.001, 0.011, 0.011, 0.012, hex("#96803f")],
        [0.062, -0.01, 0.002, 0.003, 0.003, hex("#7a6632")],
      ]),
      walk: { stride: 0.2 * q, lift: 0.04, seconds: 0.72 },
      run: { stride: 0.46 * q, lift: 0.07, seconds: 0.34 },
      hold: {
        walk: { neck: [62, 80, 82, 66, 20], bill: -10, tilt: 4 },
        run: { neck: [30, 44, 50, 40, 8], bill: -4, tilt: -8 },
        look: { neck: [74, 90, 92, 80, 30], bill: -2, tilt: 12 },
        // over the ground, and down to it
        feed: { neck: [10, -10, -26, -36, -44], bill: -48, tilt: -14 },
        strike: { neck: [-26, -58, -70, -72, -70], bill: -74, tilt: -24 },
      },
      pecks: C.cock ? 2 : 3,
      sweep: 14,
      more(k) {
        const size = [2, 1.35, 1][k.detail];
        // the comb, in points, and the wattles under the bill
        each(C.cock ? [3, 5, 6][k.detail] : [2, 3, 5][k.detail], (t, i) => k.rod([k.H(lerp(-0.018, 0.024, t) * q, 0.022 * q), k.H((lerp(-0.018, 0.024, t) - 0.008) * q, (0.036 + (C.cock ? 0.022 : 0.008) * (0.6 + 0.4 * Math.sin(i * 2 + 1))) * q)], [0.0095 * q * Math.min(1.5, size), 0.004 * q], COMB));
        for (const s of [1, -1]) k.rod([k.H(0.024 * q, -0.018 * q, 0.007 * s * q), k.H(0.022 * q, (C.cock ? -0.052 : -0.036) * q, 0.009 * s * q)], [0.007 * q, 0.01 * q], COMB);
        // its feathers lie in rows down the side; the hackle over the shoulders
        for (const s of [1, -1])
          each([3, 8, 20][k.detail], (t, i) => {
            const x = lerp(0.09, -0.13, t),
              up = 0.05 - 0.085 * h1(i + 2);
            k.lock(k.B(x * q, (0.062 + up) * q, s * (0.09 - 0.35 * Math.abs(up) - 0.1 * Math.max(0, -x - 0.05)) * q), sub(k.B(-1, -0.16 + 0.35 * smooth(0, -0.13, x), 0.05 * s), k.B(0, 0, 0)), (0.05 + 0.02 * k.R()) * q, 0.0135 * size * q, tone(mix(C.wing, C.body, h1(i + 5)), 0.85 + 0.3 * k.R()), 0.004, 0.15);
          });
        // the tail: a fan stood on edge; the cock's bends over and down in long sickles
        each(C.cock ? [4, 8, 15][k.detail] : [4, 7, 13][k.detail], (t, i) => {
          const a = lerp(20, 78, t) * (Math.PI / 180),
            s = (i % 3) - 1,
            long = C.cock ? 0.15 + 0.13 * t : 0.1 + 0.035 * Math.sin(Math.PI * t),
            root: [number, number] = [-0.16 + 0.03 * t, 0.12 + 0.02 * t],
            at = (v: number) => { const b = a - (C.cock ? 1.75 * v * v * (0.5 + 0.5 * t) : 0.12 * v); return k.B((root[0] - Math.cos(b) * long * v) * q, (root[1] + Math.sin(b) * long * v) * q, 0.014 * s * (0.3 + v) * q); };
          const n = [3, 4, C.cock ? 6 : 5][k.detail];
          k.rod(Array.from({ length: n + 1 }, (_, j) => at(j / n)), Array.from({ length: n + 1 }, (_, j) => (0.006 + 0.0075 * Math.sin(Math.PI * Math.min(1, 0.15 + 0.85 * (j / n)))) * q * Math.min(1.7, size) * (j === n ? 0.4 : 1)), (j) => tone(C.tail, 0.8 + (0.4 * j) / n + 0.16 * (i % 2)), 0.02, 3);
        });
      },
    };
  };
export const TAME_BIRDS: Record<string, Wader> = {
  hen: hen({ body: hex("#5c463c"), neck: hex("#77604b"), wing: hex("#4c3a33"), tail: hex("#33292a") }),
  "hen-pale": hen({ body: hex("#a8a196"), neck: hex("#8d8780"), wing: hex("#979086"), tail: hex("#4a4748") }),
  cock: hen({ body: hex("#3a2b2b"), neck: hex("#9a6a35"), wing: hex("#6d3d2c"), tail: hex("#23302f"), cock: true }),
};
