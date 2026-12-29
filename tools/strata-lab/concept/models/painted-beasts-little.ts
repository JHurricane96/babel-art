// The fox, the hare, the boar and her young, as `Build`s (beast-kit.ts), so that they hang on the skeleton all four-legged ones share. In the colours,
// sizes and outlines of those in creature.ts, which stay as they are; these have names of their own.
import { hex, lerp, mix, norm, smooth, sub, tone, type V3 } from "./mesh";
import { add, each, type Build, type Leg, type Slice } from "./beast-kit";
import { body, brush, shell } from "./painted-beasts-more";

const DEG = Math.PI / 180,
  h1 = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

// ---- The red fox, 0.37 m at the shoulder: long and low, great dark ears, white bib and cheeks, black legs, a thick brush with a white tip.
const FX = { coat: hex("#83502f"), back: hex("#74432a"), white: hex("#d8d0c2"), dark: hex("#231c19") },
  FOX: Build = {
    light: true,
    melt: 0.04,
    coat: FX.coat,
    under: mix(FX.coat, FX.white, 0.55),
    pale: [-0.55, -0.85],
    round: [[60, 14, -22, -65], [68, 38, 10, -14, -40, -74], [80, 56, 34, 12, -8, -28, -52, -80]],
    trunk: body([[-0.27, 0.33, 0.27, 0.012], [-0.245, 0.352, 0.243, 0.042], [-0.17, 0.366, 0.225, 0.054], [-0.05, 0.36, 0.215, 0.054], [0.06, 0.36, 0.2, 0.059], [0.15, 0.37, 0.194, 0.055], [0.2, 0.362, 0.22, 0.04], [0.235, 0.33, 0.26, 0.012]]),
    shag: () => 0.004,
    mark: (x, up, own) => mix(mix(own, FX.back, 0.7 * smooth(0.3, 0.9, up)), FX.white, 0.95 * smooth(0.1, 0.16, x) * smooth(-0.2, -0.5, up)),
    nape: (s, up, own) => mix(own, FX.white, 0.95 * smooth(0, -0.35, up) * smooth(-0.2, 0.1, s)),
    limb: (t, own) => mix(own, FX.dark, smooth(0.34, 0.5, t)),
    face: (f, up, own) => mix(own, FX.white, 0.95 * smooth(0.02, -0.2, up) * smooth(-0.01, 0.02, f) * smooth(0.128, 0.115, f)),
    hind: { at: [-0.185, 0.3], z: 0.036, len: [0.1, 0.11, 0.09, 0.034], r: [[0.033, 0.062], [0.023, 0.035], [0.0125, 0.0175], [0.0108, 0.0128], [0.0125, 0.014], [0.0155, 0.022]], low: FX.dark, hoof: FX.dark, lean: 1.1 },
    fore: { at: [0.145, 0.275], z: 0.034, len: [0.082, 0.107, 0.078, 0.034], r: [[0.028, 0.05], [0.02, 0.026], [0.013, 0.0155], [0.0112, 0.0128], [0.0125, 0.014], [0.0155, 0.022]], low: FX.dark, hoof: FX.dark, lean: 1.1 },
    neck: { at: [0.165, 0.318], long: 0.155, lie: 24, r: [[-0.35, 0, 0.034, 0.036, 0.05], [0.2, 0, 0.042, 0.044, 0.056], [0.7, 0, 0.038, 0.039, 0.046], [1, 0, 0.034, 0.034, 0.037]] },
    head: ([[-0.03, 0, 0.02, 0.024, 0.026], [0, 0.006, 0.042, 0.034, 0.036], [0.035, 0.004, 0.04, 0.027, 0.032], [0.06, -0.006, 0.025, 0.019, 0.021], [0.1, -0.012, 0.0145, 0.0115, 0.0135], [0.136, -0.014, 0.0095, 0.0085, 0.009, FX.dark], [0.144, -0.013, 0.005, 0.005, 0.005, FX.dark]] as Slice[]),
    carry: { walk: [24, -18], run: [10, -8], look: [48, -6], graze: -56, stoop: 6, tug: 4 },
    tall: 0.004,
    crouch: 0.03,
    walk: { stride: 0.41, lift: 0.04, seconds: 0.55 },
    run: { stride: 1.35, lift: 0.1, seconds: 0.36, rock: 8, rise: 0.035, bow: 22 },
    limber: 34,
    more(k) {
      shell(k, -0.006, 0.026, 0.027, 0.085, 0.056, 0.3, FX.dark, mix(FX.white, FX.dark, 0.45), 1);
      // white tufts at its cheeks
      for (const s of [1, -1]) each([2, 5, 11][k.detail], (t) => k.lock(k.H(lerp(0.03, -0.012, t), lerp(-0.004, -0.024, t), 0.036 * s), sub(k.H(-1, -0.5, 0.45 * s), k.H(0, 0)), 0.038, [0.015, 0.011, 0.007][k.detail], tone(FX.white, 0.85 + 0.2 * k.R()), 0.006));
      brush(k, [-0.25, 0.325], 0.4, 0.056, (s) => mix(mix(FX.coat, FX.back, 0.3 * s), FX.white, smooth(0.74, 0.8, s)), 34, 52);
    },
  };

// ---- The hare, half a metre long: a round back over folded hind legs, ears as long as its head with black tips, a white tail. It sits up at the end of `raise`.
const HA = { coat: hex("#7d694d"), back: hex("#6a583f"), under: hex("#c5b9a4"), dark: hex("#2a221c"), white: hex("#d2ccbf") },
  HARE: Build = {
    light: true,
    melt: 0.026,
    coat: HA.coat,
    under: HA.under,
    pale: [-0.45, -0.85],
    trunk: body([[-0.215, 0.11, 0.06, 0.012], [-0.2, 0.155, 0.036, 0.045], [-0.145, 0.198, 0.028, 0.063], [-0.06, 0.21, 0.034, 0.063], [0.03, 0.192, 0.046, 0.053], [0.1, 0.176, 0.054, 0.045], [0.145, 0.158, 0.066, 0.032], [0.165, 0.13, 0.09, 0.01]]),
    shag: () => 0.003,
    mark: (x, up, own) => mix(own, HA.back, 0.6 * smooth(0.1, 0.8, up + 0.15 * Math.sin(x * 60))),
    hind: { at: [-0.125, 0.135], z: 0.045, len: [0.1, 0.12, 0.08, 0.052], r: [[0.034, 0.066], [0.024, 0.036], [0.0115, 0.0155], [0.0105, 0.012], [0.0115, 0.013], [0.0125, 0.021]], low: HA.under, hoof: HA.under, hock: -30, lean: 1.7 },
    fore: { at: [0.105, 0.118], z: 0.03, len: [0.066, 0.082, 0.02, 0.022], r: [[0.02, 0.034], [0.0135, 0.018], [0.0095, 0.0105], [0.009, 0.0095], [0.0095, 0.0105], [0.0105, 0.016]], low: HA.under, hoof: HA.under, lean: 1.5 },
    neck: { at: [0.115, 0.135], long: 0.085, lie: 26, r: [[-0.5, 0, 0.032, 0.034, 0.042], [0.1, 0, 0.036, 0.037, 0.044], [0.6, 0, 0.032, 0.032, 0.036], [1, 0, 0.028, 0.028, 0.03]] },
    head: ([[-0.03, 0, 0.017, 0.02, 0.022], [0, 0.007, 0.032, 0.03, 0.031], [0.035, 0.005, 0.031, 0.026, 0.031], [0.065, -0.004, 0.024, 0.019, 0.025], [0.088, -0.011, 0.018, 0.014, 0.018], [0.1, -0.012, 0.009, 0.008, 0.01]] as Slice[]),
    carry: { walk: [30, -16], run: [14, -8], look: [62, -6], graze: -58, stoop: 5, tug: 10 },
    tall: 0,
    crouch: 0.006,
    sits: 0.86,
    walk: { stride: 0.27, lift: 0.045, seconds: 0.6, land: [0, 0.05, 0.5, 0.57], fold: [0.25, 0.3] },
    run: { stride: 0.95, lift: 0.1, seconds: 0.23, rock: 11, rise: 0.045, bow: 30, up: 0.062 },
    limber: 40,
    more(k) {
      // ears: up when it listens, laid back as it runs
      const back = lerp(16, 66, smooth(0.25, 0.7, k.pose.tail)) * DEG,
        n = [3, 5, 8][k.detail];
      for (const s of [1, -1]) {
        const at = (t: number, side: number) => { const w = 0.0165 * Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * t) ** 0.8) * side; return k.H(-0.002 - 0.145 * t * Math.sin(back) + w * Math.cos(back), 0.026 + 0.145 * t * Math.cos(back) + w * Math.sin(back), (0.013 + 0.034 * t) * s); };
        k.sheet([-1, 1].map((side) => Array.from({ length: n + 1 }, (_, i) => at(i / n, side))), 0.006, (o, _d, face) => mix(face * s > 0 ? mix(HA.coat, HA.under, 0.5) : HA.back, HA.dark, smooth(0.66, 0.76, o)));
      }
      each([4, 9, 20][k.detail], (_t, i) => {
        const a = i * 2.4;
        k.lock(k.B(-0.2, 0.125 + 0.012 * Math.sin(a), 0.014 * Math.cos(a)), sub(k.B(-1, 0.45 + 0.7 * Math.sin(a), 0.7 * Math.cos(a)), k.B(0, 0)), 0.036, [0.026, 0.02, 0.013][k.detail], Math.sin(a) > 0.75 ? HA.dark : tone(HA.white, 0.85 + 0.2 * k.R()), 0.004);
      });
    },
  };

// ---- The wild boar, 0.95 m at the shoulder: a wedge. A huge head held low, a high shoulder, a narrow rump; bristles on end down its back. Her young, a third as large, pale with stripes along them.
const BO = { coat: hex("#453b34"), dark: hex("#26201d"), grizzle: hex("#6a5c4f"), ivory: hex("#cfc6ae"), young: hex("#86633f"), stripe: hex("#c4ae84") };
function boar(S: number, young: boolean): Build {
  const u = (v: number) => v * S,
    coat = young ? BO.young : BO.coat,
    dark = young ? tone(BO.young, 0.62) : BO.dark,
    // a piglet's head is less of it, its hump not yet there, its body slighter
    hs = young ? 0.92 : 1,
    hump = young ? 0.09 : 0,
    leg = (at: [number, number], z: number, len: number[], r: number[][]): Leg => ({ at: [u(at[0]), u(at[1])], z: u(z), len: len.map(u) as Leg["len"], r: r.map(([a, b]): [number, number] => [u(a), u(b)]), low: dark, hoof: BO.dark });
  return {
    light: true,
    melt: u(0.1),
    coat,
    under: young ? mix(BO.young, BO.stripe, 0.35) : BO.dark,
    pale: [-0.4, -0.9],
    round: young ? [[60, 14, -28, -70], [72, 50, 28, 6, -30, -72], [82, 66, 50, 34, 18, 2, -16, -42, -76]] : undefined,
    trunk: body([[-0.74, 0.62, 0.5, 0.035], [-0.68, 0.74, 0.42, 0.135], [-0.5, 0.82, 0.36, 0.195], [-0.2, 0.88, 0.33, 0.225], [0.1, 0.97 - 0.6 * hump, 0.32, 0.24], [0.32, 1.0 - hump, 0.33, 0.225], [0.46, 0.94 - hump, 0.38, 0.175], [0.56, 0.8, 0.5, 0.055]], S),
    shag: () => u(0.011),
    mark: (x, up, own) => {
      if (!young) return mix(own, BO.grizzle, 0.4 * smooth(0, 0.7, up + 0.15 * Math.sin((x / S) * 23)));
      const g = Math.asin(Math.max(-1, Math.min(1, up))) / DEG;
      return mix(own, BO.stripe, 0.9 * smooth(0.25, 0.7, Math.cos(((g - 50) / 32) * 2 * Math.PI)) * smooth(-16, -4, g) * smooth(84, 74, g));
    },
    hind: leg([-0.5, 0.63], 0.115, [0.2, 0.225, 0.18, 0.09], [[0.1, 0.17], [0.068, 0.094], [0.036, 0.047], [0.029, 0.034], [0.035, 0.039], [0.04, 0.05]]),
    fore: leg([0.32, 0.57], 0.11, [0.17, 0.215, 0.155, 0.09], [[0.092, 0.15], [0.062, 0.078], [0.038, 0.043], [0.03, 0.034], [0.035, 0.039], [0.041, 0.05]]),
    neck: { at: [u(0.42), u(0.68)], long: u(0.26), lie: -4, r: [[-0.7, 0, 0.14, 0.16, 0.19], [0, 0, 0.18, 0.225 - 0.5 * hump, 0.24], [0.5, 0, 0.155, 0.175 - 0.3 * hump, 0.2], [1, 0, 0.12, 0.125, 0.15]].map(([s, o, w, a, d]): Slice => [s, u(o), u(w * (young ? 0.92 : 1)), u(a), u(d * (young ? 0.86 : 1))]) },
    head: ([[-0.1, 0, 0.07, 0.08, 0.1], [0, 0.015, 0.128, 0.118, 0.148], [0.12, 0.005, 0.114, 0.09, 0.124], [0.25, -0.015, 0.082, 0.067, 0.088], [0.37, -0.03, 0.06, 0.05, 0.061], [0.46, -0.038, 0.054, 0.046, 0.047], [0.5, -0.038, 0.054, 0.047, 0.045, dark], [0.512, -0.038, 0.037, 0.032, 0.03, dark]] as Slice[]).map(([f, o, w, a, d, c]) => [u(f * hs * (young ? 0.9 : 1)), u(o * hs), u(w * hs), u(a * hs), u(d * hs), c]),
    carry: { walk: [-8, -36], run: [-2, -24], look: [14, -18], graze: -62, stoop: 5, tug: 11 },
    tall: u(0.008),
    walk: { stride: young ? 0.275 : 0.8, lift: u(0.08), seconds: young ? 0.45 : 0.95 },
    run: { stride: young ? 0.82 : 2.3, lift: u(0.19), seconds: young ? 0.3 : 0.48, rock: 7, rise: u(0.06), bow: 9 },
    more(k) {
      shell(k, u(-0.02), u(0.09), u(0.085), u(0.15), u(0.095), 0.4, young ? tone(coat, 0.8) : BO.dark, dark, 0.8);
      if (!young)
        for (const s of [1, -1]) k.rod([k.H(0.36, -0.05, 0.05 * s), k.H(0.39, -0.01, 0.085 * s), k.H(0.375, 0.05, 0.092 * s)], [0.017, 0.013, 0.003], BO.ivory);
      // bristles from the brow to the loin, and a coat that hangs a little at its belly
      each(young ? [4, 10, 22] [k.detail] : [9, 26, 62][k.detail], (t, i) => {
        const on = t < 0.36 ? k.N(lerp(0.95, 0, t / 0.36), u(lerp(0.12, 0.2 - 0.45 * hump, t / 0.36)), u(0.06) * (h1(i) - 0.5)) : k.B(u(lerp(0.4, -0.42, (t - 0.36) / 0.64)), u(lerp(0.97 - hump, 0.83, (t - 0.36) / 0.64)), u(0.07) * (h1(i) - 0.5));
        k.lock(on, [-0.85, 0.42, 0.4 * (h1(i + 3) - 0.5)], u((young ? 0.06 : 0.13) * (0.8 + 0.4 * k.R())), u([0.05, 0.035, 0.022][k.detail]), tone(young ? coat : mix(BO.dark, BO.grizzle, 0.5 * h1(i + 6)), 0.85 + 0.35 * k.R()), u(0.015));
      });
      // a thin tail with a tuft: hangs, goes up when it runs
      const a = lerp(-74, 58, smooth(0.25, 0.7, k.pose.tail)) * DEG,
        root = k.B(u(-0.72), u(0.62)),
        at = (s: number): V3 => [root[0] - Math.cos(a) * u(0.24) * s, root[1] + Math.sin(a) * u(0.24) * s, root[2] + (k.pose.tail < 0.5 ? 0.8 * k.pose.tail * u(1) * s * s : 0)];
      k.rod([0, 0.4, 0.75, 1].map(at), [0.022, 0.016, 0.012, 0.008].map(u), dark, u(0.08));
      each([2, 4, 8][k.detail], (_t, i) => k.lock(at(0.95), add(norm(sub(at(1), at(0.8))), [h1(i) - 0.5, h1(i + 2) - 0.5, h1(i + 4) - 0.5], 0.6), u(0.08), u([0.03, 0.022, 0.014][k.detail]), BO.dark, u(0.08)));
    },
  };
}
export const LITTLE_BEASTS: Record<string, Build> = { "red-fox": FOX, "brown-hare": HARE, "wild-boar": boar(0.98, false), "wild-piglet": boar(0.35, true) };
