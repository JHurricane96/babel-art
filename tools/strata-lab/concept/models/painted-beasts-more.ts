// More of the painted land's animals: the dogs of open country (jackal, coyote) and the hyena; the heavy ones of the plains and the
// woods (rhino, hippo, warthog, moose). Built and posed as the others are (beast-kit.ts).
import { clamp, hex, lerp, mix, norm, smooth, sub, tone, type V3 } from "./mesh";
import { add, each, ears, tail, type Build, type Kit, type Slice } from "./beast-kit";
import { solid } from "./painted-cats";

const DEG = Math.PI / 180,
  h1 = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); },
  /** A trunk by its outline: x along it, the line of its back, of its belly, half its width (m), and its colour there. */
  body = (line: [number, number, number, number, V3?][], k = 1): Slice[] => line.map(([x, hi, lo, w, c]) => { const y = lerp(lo, hi, 0.54); return [x * k, y * k, w * k, (hi - y) * k, (y - lo) * k, c]; }),
  /** A round ear, or a pointed one, standing up from the head: where it is held, how high, how wide. */
  shell = (k: Kit, f: number, up: number, z: number, high: number, wide: number, out: number, c: V3, inner: V3, sharp = 0) => {
    for (const s of [1, -1]) {
      const J = [2, 4, 6][k.detail],
        I = [1, 2, 3][k.detail];
      k.sheet(
        Array.from({ length: J + 1 }, (_, j) => {
          const v = j / J - 0.5,
            rim = lerp(Math.sqrt(Math.max(0.08, 1 - 4 * v * v)), Math.max(0.1, 1 - 0.95 * Math.abs(2 * v) ** 1.3), sharp);
          return Array.from({ length: I + 1 }, (_, i) => {
            const t = i / I,
              y = high * rim * t;
            return k.H(f - v * wide * 0.7 - 0.25 * y - 0.25 * wide * (1 - 4 * v * v), up + y - 0.3 * wide * Math.abs(v), (z + v * wide * 0.8 + out * y) * s);
          });
        }),
        0.012 + 0.05 * wide,
        (o, _d, face) => (face * s > 0 ? tone(inner, 0.75 + 0.3 * o) : c),
      );
    }
  },
  /** A full tail like a dog's: hangs, and streams a little when it runs. */
  brush = (k: Kit, at: [number, number], long: number, thick: number, col: (s: number) => V3, lift = 66, low = 14) => {
    const out = clamp(k.pose.tail, 0, 1) * lift * DEG + low * DEG,
      root = k.B(at[0], at[1]),
      p = (s: number): V3 => {
        const a = out + 0.5 * (1 - smooth(0, 0.4, s));
        return [root[0] - Math.sin(a) * long * s, root[1] - Math.cos(a) * long * s, root[2] + (k.pose.tail < 0.5 ? 1.2 * k.pose.tail * long * s * s : 0)];
      };
    k.rod([0, 0.25, 0.5, 0.75, 1].map(p), [0.6, 0.85, 1, 0.75, 0.14].map((v) => v * thick), (i) => col(i / 4), long * 0.4);
    each([5, 12, 28][k.detail], (t, i) => {
      const s = lerp(0.05, 0.86, t);
      k.lock(add(p(s), [0, 0, 1], thick * 0.5 * (h1(i) - 0.5)), add(norm(sub(p(s + 0.05), p(s))), [h1(i + 2) - 0.5, 0, h1(i + 7) - 0.5], 0.7), long * (0.24 + 0.07 * k.R()), thick * [0.52, 0.38, 0.28][k.detail], tone(col(s), 0.85 + 0.35 * k.R()), long * 0.4 * s + 0.03);
    });
  };

// ---- Dogs: slighter than the wolf, longer in the leg, with great ears and a thin muzzle.
interface Dog { tall: number; coat: V3; back: V3; pale: V3; leg: V3; ear: number; brush: number; fur: number; saddle: boolean }
function dog(d: Dog): Build {
  const S = d.tall,
    u = (v: number) => v * S,
    nose = hex("#26211f"),
    paw = tone(d.leg, 0.9);
  return {
    melt: u(0.1),
    coat: d.coat,
    under: d.pale,
    pale: [-0.3, -0.7],
    round: [[60, 14, -22, -65], [68, 38, 10, -14, -40, -74], [80, 56, 34, 12, -8, -28, -52, -80]],
    trunk: body([[-0.68, 0.9, 0.78, 0.03], [-0.62, 0.95, 0.72, 0.1], [-0.45, 0.975, 0.66, 0.135], [-0.18, 0.95, 0.65, 0.135], [0.08, 0.95, 0.59, 0.15], [0.32, 0.985, 0.55, 0.145], [0.48, 0.98, 0.6, 0.11], [0.57, 0.9, 0.72, 0.035]], S),
    shag: () => u(0.01 * d.fur),
    // a black saddle with an edge, or only a darker back
    mark: (x, up, own) => (d.saddle ? mix(own, tone(d.back, 1 + 0.5 * Math.max(0, Math.sin(x * 160 + up * 21)) * smooth(0.95, 0.4, up)), smooth(0.0, 0.18, up - 0.28 * smooth(u(0.2), u(-0.6), x) + 0.05 * Math.sin((x / S) * 31))) : mix(own, d.back, 0.7 * smooth(0.2, 0.75, up + 0.12 * Math.sin((x / S) * 15)))),
    nape: (s, up, own) => mix(own, d.back, (d.saddle ? 0.8 : 0.5) * smooth(0.3, 0.75, up) * smooth(1, 0.4, s)),
    face: (s, up, own) => mix(own, d.pale, 0.8 * smooth(0, -0.4, up) * smooth(u(-0.02), u(0.06), s) * smooth(u(0.31), u(0.27), s)),
    hind: { at: [u(-0.47), u(0.8)], z: u(0.095), len: [u(0.265), u(0.29), u(0.25), u(0.085)], r: [[0.085, 0.155], [0.058, 0.088], [0.028, 0.042], [0.022, 0.028], [0.027, 0.031], [0.036, 0.055]].map(([a, b]) => [u(a), u(b)]), low: d.leg, hoof: paw, lean: 1.1 },
    fore: { at: [u(0.35), u(0.73)], z: u(0.088), len: [u(0.215), u(0.28), u(0.205), u(0.09)], r: [[0.072, 0.125], [0.05, 0.066], [0.031, 0.037], [0.024, 0.028], [0.028, 0.032], [0.038, 0.056]].map(([a, b]) => [u(a), u(b)]), low: d.leg, hoof: paw, lean: 1.1 },
    tall: u(0.012),
    crouch: u(0.13),
    neck: { at: [u(0.42), u(0.85)], long: u(0.44), lie: 24, r: [[-0.2, 0, 0.12, 0.13, 0.2], [0.25, 0, 0.125, 0.13, 0.165], [0.65, 0, 0.105, 0.108, 0.13], [1, 0, 0.085, 0.09, 0.096]].map(([s, o, w, a, b]): Slice => [s, o, u(w), u(a), u(b)]) },
    head: ([[-0.075, 0, 0.045, 0.055, 0.06], [0, 0.015, 0.088, 0.078, 0.08], [0.075, 0.01, 0.08, 0.06, 0.07], [0.135, -0.012, 0.046, 0.038, 0.046], [0.23, -0.026, 0.03, 0.025, 0.03], [0.305, -0.03, 0.024, 0.021, 0.022, nose], [0.322, -0.026, 0.012, 0.012, 0.012, nose]] as Slice[]).map(([f, o, w, a, b, c]) => [u(f), u(o), u(w), u(a), u(b), c]),
    carry: { walk: [16, -16], run: [6, -10], look: [52, -8], graze: -56, stoop: 8, tug: 4 },
    walk: { stride: u(1.08), lift: u(0.1), seconds: 0.95 * Math.sqrt(S) },
    run: { stride: u(3.4), lift: u(0.26), seconds: 0.46 * S ** 0.4, rock: 7, rise: u(0.08), bow: 17 },
    more(k) {
      shell(k, u(-0.02), u(0.055), u(0.06), u(d.ear), u(d.ear * 0.75), 0.28, mix(d.coat, d.back, 0.15), d.pale, 1);
      each([4, 12, 26][k.detail], (t, i) => k.lock(k.N(lerp(0, 0.95, t), u(lerp(0.105, 0.075, t)), u(0.1) * (h1(i) - 0.5)), sub(k.N(t - 0.3, u(0.13)), k.N(t, u(0.1))), u(0.1 + 0.04 * k.R()), u([0.045, 0.034, 0.024][k.detail]), tone(mix(d.back, d.coat, 0.6 * k.R()), 1.05), u(0.02)));
      each([3, 9, 20][k.detail], (t, i) => k.lock(k.N(lerp(0, 0.95, t), u(lerp(-0.15, -0.08, t)), u(0.12) * (h1(i + 4) - 0.5)), sub(k.N(t - 0.25, u(-0.2)), k.N(t, u(-0.1))), u(0.08 + 0.03 * k.R()), u([0.045, 0.034, 0.024][k.detail]), mix(d.pale, d.coat, 0.6 * k.R()), u(0.03)));
      brush(k, [u(-0.63), u(0.9)], u(d.brush), u(0.082), (s) => mix(mix(d.coat, d.back, 0.35), tone(d.back, 0.8), smooth(0.6, 0.88, s)));
    },
  };
}
const JACKAL = dog({ tall: 0.44, coat: hex("#8a6b4e"), back: hex("#37332f"), pale: hex("#c0ad92"), leg: hex("#93714f"), ear: 0.25, brush: 0.68, fur: 0.7, saddle: true }),
  COYOTE = dog({ tall: 0.58, coat: hex("#8b7861"), back: hex("#5a4d42"), pale: hex("#b8ab97"), leg: hex("#9d7d5c"), ear: 0.21, brush: 0.66, fur: 1.1, saddle: false });

// ---- The spotted hyena, 0.86 m at the shoulder and a fifth lower behind: a sloping back, a neck as thick as its head, round ears.
const HY = { coat: hex("#8f7c61"), dark: hex("#3b302a"), pale: hex("#a8977c"), mane: hex("#6b5945") },
  HYENA0: Build = {
    melt: 0.08,
    coat: HY.coat,
    under: HY.pale,
    pale: [-0.5, -0.9],
    round: [[60, 14, -28, -70], [72, 42, 12, -16, -44, -76], [82, 60, 38, 16, -6, -28, -52, -80]],
    trunk: body([[-0.56, 0.62, 0.5, 0.03], [-0.52, 0.68, 0.44, 0.1], [-0.4, 0.715, 0.39, 0.142], [-0.18, 0.74, 0.38, 0.15], [0.06, 0.79, 0.37, 0.165], [0.26, 0.85, 0.37, 0.165], [0.4, 0.87, 0.42, 0.135], [0.5, 0.82, 0.52, 0.06]]),
    shag: () => 0.006,
    mark: (_x, up, own) => mix(own, HY.mane, 0.6 * smooth(0.6, 0.97, up)),
    face: (s, up, own) => mix(own, HY.dark, Math.max(0.9 * smooth(0.16, 0.24, s), 0.25 * smooth(0.6, 0.9, up))),
    hind: { at: [-0.4, 0.56], z: 0.095, len: [0.185, 0.2, 0.155, 0.075], r: [[0.09, 0.145], [0.062, 0.088], [0.031, 0.043], [0.026, 0.031], [0.032, 0.036], [0.042, 0.058]], low: HY.mane, hoof: HY.dark, lean: 1.1 },
    fore: { at: [0.29, 0.6], z: 0.092, len: [0.17, 0.245, 0.165, 0.08], r: [[0.085, 0.14], [0.06, 0.077], [0.037, 0.042], [0.031, 0.034], [0.036, 0.04], [0.046, 0.06]], low: HY.mane, hoof: HY.dark, lean: 1.1 },
    tall: 0.01,
    crouch: 0.1,
    neck: { at: [0.35, 0.72], long: 0.42, lie: 28, r: [[-0.25, 0, 0.12, 0.13, 0.21], [0.15, 0, 0.13, 0.145, 0.19], [0.6, 0, 0.122, 0.128, 0.15], [1, 0, 0.105, 0.105, 0.115]] },
    head: [[-0.09, 0, 0.06, 0.065, 0.07], [-0.01, 0.015, 0.112, 0.094, 0.1], [0.075, 0.014, 0.108, 0.078, 0.1], [0.145, -0.005, 0.074, 0.056, 0.078], [0.21, -0.02, 0.058, 0.046, 0.062], [0.265, -0.026, 0.048, 0.037, 0.048], [0.28, -0.024, 0.026, 0.022, 0.026]],
    carry: { walk: [8, -22], run: [10, -16], look: [30, -14], graze: -58, stoop: 7, tug: 8 },
    walk: { stride: 0.7, lift: 0.075, seconds: 0.9 },
    run: { stride: 2.3, lift: 0.18, seconds: 0.46, rock: 9, rise: 0.06, bow: 10 },
    more(k) {
      shell(k, -0.03, 0.06, 0.066, 0.115, 0.105, 0.35, HY.dark, HY.pale);
      // the ridge of hair that stands on its neck and slopes back over the shoulder
      each([7, 18, 40][k.detail], (t, i) => k.lock(k.N(lerp(-0.2, 1, t), lerp(0.125, 0.09, t), 0.025 * (h1(i) - 0.5)), sub(k.N(t - 0.3, 0.32), k.N(t, 0.1)), 0.1 + 0.03 * k.R(), [0.042, 0.03, 0.02][k.detail], tone(HY.mane, 0.8 + 0.4 * k.R()), 0.02));
      each([3, 8, 18][k.detail], (t, i) => k.lock(k.B(lerp(0.32, -0.2, t), lerp(0.855, 0.735, t), 0.03 * (h1(i) - 0.5)), [-0.8, 0.45, 0], 0.09 + 0.02 * k.R(), [0.04, 0.03, 0.02][k.detail], tone(HY.mane, 0.8 + 0.4 * k.R()), 0.02));
      brush(k, [-0.53, 0.63], 0.3, 0.03, (s) => mix(HY.coat, HY.dark, smooth(0.3, 0.6, s)), 40);
    },
  },
  HYENA: Build = { ...HYENA0, dabs: solid(0.115, 0.56, HY.dark, { neck: 0.95, leg: 0.8, head: 0, low: 0.5 }, 0.15)!(HYENA0, 0.86) };

// ---- The rhino of the grass, 1.75 m at the shoulder: a grey wall with its great square head near the ground, a hump over the neck, two horns.
const RH = { coat: hex("#77726c"), dark: hex("#55504c"), mud: hex("#8e7f6c"), horn: hex("#4b443d") },
  hide = (own: V3, n: number) => tone(own, 1 + 0.045 * Math.sin(n) + 0.03 * Math.sin(n * 2.3 + 1)),
  RHINO: Build = {
    melt: 0.17,
    tucks: true,
    coat: RH.coat,
    under: RH.dark,
    pale: [-0.4, -1],
    trunk: body([[-1.32, 1.4, 1.02, 0.07], [-1.24, 1.55, 0.86, 0.31], [-1.02, 1.67, 0.68, 0.47], [-0.62, 1.67, 0.6, 0.55], [-0.12, 1.58, 0.57, 0.59], [0.38, 1.59, 0.58, 0.57], [0.72, 1.71, 0.64, 0.5], [0.98, 1.7, 0.76, 0.37], [1.14, 1.48, 1.0, 0.12]]),
    // the folds behind the shoulder and before the thigh, dust above
    mark: (x, up, own) => mix(tone(mix(hide(own, x * 11 + up * 4), RH.mud, 0.55 * smooth(0.1, 0.9, up)), 1 - 0.3 * Math.max(smooth(0.07, 0, Math.abs(x - 0.36 - 0.1 * up)), smooth(0.06, 0, Math.abs(x + 0.66 + 0.08 * up)))), own, 0),
    limb: (t, own) => hide(own, t * 46),
    hind: { at: [-0.94, 1.22], z: 0.28, len: [0.5, 0.46, 0.2, 0.14], r: [[0.27, 0.4], [0.2, 0.27], [0.135, 0.155], [0.125, 0.135], [0.145, 0.16], [0.165, 0.19]], low: RH.dark, hoof: hex("#6b645c"), hock: -10, lean: 0.4, soft: true },
    fore: { at: [0.7, 1.1], z: 0.29, len: [0.4, 0.42, 0.24, 0.13], r: [[0.24, 0.34], [0.18, 0.22], [0.135, 0.15], [0.125, 0.135], [0.145, 0.16], [0.17, 0.195]], low: RH.dark, hoof: hex("#6b645c"), lean: 0.4, soft: true },
    neck: { at: [0.84, 1.24], long: 0.72, lie: 4, r: [[-0.62, -0.02, 0.27, 0.32, 0.36], [-0.2, 0, 0.35, 0.43, 0.44], [0.25, 0.02, 0.33, 0.44, 0.38], [0.65, 0.01, 0.27, 0.33, 0.31], [1, 0, 0.2, 0.2, 0.225]] },
    head: [[-0.14, 0.02, 0.14, 0.15, 0.17], [0, 0.04, 0.215, 0.2, 0.24], [0.2, 0.02, 0.2, 0.15, 0.25], [0.42, -0.03, 0.165, 0.125, 0.2], [0.62, -0.05, 0.165, 0.14, 0.165], [0.76, -0.06, 0.165, 0.12, 0.13], [0.81, -0.06, 0.1, 0.075, 0.08]],
    carry: { walk: [-16, -50], run: [-10, -34], look: [6, -28], graze: -64, stoop: 2, tug: 5 },
    walk: { stride: 1.4, lift: 0.13, seconds: 1.35, fold: [0.16, 0.28] },
    run: { stride: 3.1, lift: 0.26, seconds: 0.6, rock: 5, rise: 0.05, bow: 3 },
    more(k) {
      const horn = (f: number, up: number, high: number, thick: number, back: number) => k.rod([0, 0.12, 0.35, 0.6, 0.85, 1].map((t) => k.H(f + high * (0.3 * t - back * t * t), up + high * 0.94 * t)), [1, 0.86, 0.62, 0.42, 0.2, 0.04].map((v) => v * thick), (i) => tone(RH.horn, 0.85 + 0.12 * i));
      horn(0.64, 0.05, 0.62, 0.115, 0.4);
      horn(0.38, 0.06, 0.32, 0.095, 0.3);
      shell(k, -0.06, 0.16, 0.13, 0.24, 0.13, 0.2, RH.coat, RH.dark, 0.75);
      tail(k, -1.26, 1.42, 0.62, 0.026, RH.coat, RH.dark, 0.75, 0.14);
    },
  };

// ---- The hippo, 1.45 m: a barrel on short legs, a head like a trunk of wood, broadest at its muzzle; grey brown, rosy beneath.
const HP = { coat: hex("#665a59"), pink: hex("#977468"), dark: hex("#4a4142") },
  HIPPO: Build = {
    melt: 0.17,
    tucks: true,
    coat: HP.coat,
    under: HP.pink,
    pale: [-0.2, -0.85],
    trunk: body([[-1.42, 1.1, 0.78, 0.08], [-1.33, 1.28, 0.6, 0.33], [-1.08, 1.43, 0.42, 0.52], [-0.62, 1.47, 0.34, 0.63], [-0.1, 1.44, 0.3, 0.67], [0.42, 1.42, 0.34, 0.63], [0.78, 1.42, 0.44, 0.52], [1.02, 1.34, 0.56, 0.4], [1.16, 1.18, 0.76, 0.14]]),
    mark: (x, up, own) => tone(hide(own, x * 7 + up * 3), 1 + 0.12 * smooth(0.55, 0.95, up)),
    face: (s, up, own) => mix(own, HP.pink, 0.55 * smooth(-0.1, -0.6, up) + 0.25 * smooth(0.5, 0.7, s)),
    hind: { at: [-0.98, 0.86], z: 0.33, len: [0.34, 0.32, 0.15, 0.12], r: [[0.27, 0.36], [0.2, 0.25], [0.14, 0.155], [0.13, 0.14], [0.15, 0.165], [0.175, 0.2]], low: HP.dark, hoof: HP.dark, hock: -8, lean: 0.4, soft: true },
    fore: { at: [0.72, 0.8], z: 0.33, len: [0.29, 0.3, 0.16, 0.12], r: [[0.24, 0.3], [0.18, 0.21], [0.14, 0.155], [0.13, 0.14], [0.15, 0.165], [0.175, 0.2]], low: HP.dark, hoof: HP.dark, lean: 0.4, soft: true },
    neck: { at: [0.88, 0.98], long: 0.46, lie: 4, r: [[-0.9, -0.02, 0.36, 0.34, 0.4], [-0.3, 0, 0.42, 0.4, 0.45], [0.25, 0, 0.38, 0.36, 0.4], [0.7, 0, 0.32, 0.3, 0.34], [1, 0, 0.25, 0.215, 0.255]] },
    head: [[-0.14, 0, 0.17, 0.16, 0.18], [0, 0.03, 0.27, 0.23, 0.27], [0.18, 0.03, 0.255, 0.2, 0.28], [0.38, -0.01, 0.215, 0.165, 0.26], [0.56, -0.03, 0.26, 0.19, 0.25], [0.7, -0.04, 0.275, 0.18, 0.22], [0.78, -0.05, 0.18, 0.11, 0.14]],
    carry: { walk: [-6, -26], run: [0, -16], look: [16, -10], graze: -52, stoop: 2.5, tug: 5 },
    walk: { stride: 1.1, lift: 0.1, seconds: 1.15, fold: [0.14, 0.24] },
    run: { stride: 1.24, lift: 0.17, seconds: 0.48, amble: true, rock: 3, rise: 0.04, bow: 0 },
    more(k) {
      // small ears; the bumps over the eyes and at the nostrils, which are what stays above water
      shell(k, -0.07, 0.17, 0.17, 0.11, 0.1, 0.35, HP.coat, HP.pink);
      for (const s of [1, -1]) {
        k.rod([k.H(0.02, 0.17, 0.15 * s), k.H(0.1, 0.235, 0.155 * s), k.H(0.2, 0.17, 0.14 * s)], [0.05, 0.062, 0.03], HP.coat);
        k.rod([k.H(0.54, 0.1, 0.13 * s), k.H(0.65, 0.125, 0.135 * s), k.H(0.74, 0.06, 0.12 * s)], [0.04, 0.062, 0.035], tone(HP.coat, 0.92));
      }
      tail(k, -1.36, 1.2, 0.36, 0.04, HP.coat, HP.dark, 0.8, 0.07);
    },
  };

// ---- The warthog, 0.72 m: a great flat head on a body a size too small, tusks that curl up, a long thin mane, its tail straight up when it runs.
const WH = { coat: hex("#6d5f55"), dark: hex("#4a3f39"), mane: hex("#7d5a3e"), tusk: hex("#cfc4ad") },
  WARTHOG: Build = {
    melt: 0.07,
    coat: WH.coat,
    under: WH.dark,
    trunk: body([[-0.52, 0.56, 0.46, 0.03], [-0.48, 0.63, 0.4, 0.105], [-0.36, 0.675, 0.35, 0.15], [-0.14, 0.68, 0.315, 0.17], [0.1, 0.695, 0.3, 0.178], [0.28, 0.72, 0.31, 0.165], [0.4, 0.7, 0.36, 0.125], [0.47, 0.62, 0.46, 0.045]]),
    mark: (x, up, own) => hide(own, x * 31 + up * 4),
    hind: { at: [-0.36, 0.52], z: 0.095, len: [0.165, 0.18, 0.145, 0.075], r: [[0.085, 0.135], [0.057, 0.075], [0.03, 0.038], [0.024, 0.028], [0.029, 0.032], [0.033, 0.041]], low: WH.dark, hoof: hex("#2a2422") },
    fore: { at: [0.28, 0.48], z: 0.09, len: [0.135, 0.18, 0.125, 0.075], r: [[0.075, 0.115], [0.05, 0.062], [0.031, 0.035], [0.025, 0.028], [0.029, 0.032], [0.034, 0.041]], low: WH.dark, hoof: hex("#2a2422") },
    neck: { at: [0.34, 0.55], long: 0.24, lie: 4, r: [[-0.25, 0, 0.12, 0.13, 0.18], [0.3, 0, 0.122, 0.128, 0.16], [0.7, 0, 0.112, 0.115, 0.14], [1, 0, 0.1, 0.1, 0.12]] },
    head: [[-0.07, 0, 0.06, 0.065, 0.08], [0.01, 0.015, 0.11, 0.09, 0.125], [0.1, 0.015, 0.125, 0.072, 0.125], [0.2, -0.005, 0.098, 0.056, 0.095], [0.29, -0.022, 0.07, 0.046, 0.068], [0.37, -0.034, 0.062, 0.047, 0.056], [0.41, -0.036, 0.06, 0.047, 0.05, WH.dark], [0.42, -0.036, 0.042, 0.032, 0.034, WH.dark]],
    carry: { walk: [-2, -40], run: [6, -26], look: [22, -24], graze: -66, stoop: 6, tug: 9 },
    walk: { stride: 0.61, lift: 0.06, seconds: 0.74 },
    run: { stride: 1.9, lift: 0.15, seconds: 0.4, rock: 6, rise: 0.05, bow: 6 },
    more(k) {
      for (const s of [1, -1]) {
        const tk = (t: number) => k.H(0.31 + 0.045 * Math.sin(t * 3), -0.05 + 0.2 * t ** 1.5, (0.055 + 0.145 * Math.sin(t * 2)) * s);
        k.rod([0, 0.2, 0.4, 0.6, 0.8, 1].map(tk), [0.02, 0.021, 0.018, 0.014, 0.009, 0.002], (i) => tone(WH.tusk, 0.85 + 0.04 * i));
        // the warts beside its brow and its cheek
        k.rod([k.H(0.13, 0.0, 0.1 * s), k.H(0.145, -0.005, 0.15 * s), k.H(0.15, -0.01, 0.175 * s)], [0.038, 0.032, 0.008], tone(WH.coat, 0.85));
        // pale bristles along its jaw
        each([2, 6, 14][k.detail], (t) => k.lock(k.H(lerp(0.03, 0.2, t), -0.09, 0.095 * s), sub(k.H(-0.4, -0.8, 0.7 * s), k.H(0, 0)), 0.07, [0.026, 0.018, 0.012][k.detail], tone(WH.tusk, 0.8), 0.01));
      }
      shell(k, -0.03, 0.07, 0.07, 0.12, 0.075, 0.5, WH.coat, WH.dark, 0.7);
      each([9, 24, 56][k.detail], (t, i) => {
        const on = t < 0.42 ? k.N(lerp(0.95, -0.1, t / 0.42), 0.115, 0.02 * (h1(i) - 0.5)) : k.B(lerp(0.34, -0.3, (t - 0.42) / 0.58), lerp(0.715, 0.675, (t - 0.42) / 0.58), 0.02 * (h1(i) - 0.5));
        k.lock(on, [-0.7, 0.8, (i % 2 ? 1 : -1) * 0.75], (0.2 + 0.07 * k.R()) * (1 - 0.45 * t), [0.05, 0.034, 0.022][k.detail], tone(WH.mane, 0.75 + 0.45 * k.R()), 0.05, 0.75);
      });
      // its tail: hangs, and stands up like a flag when it runs
      const up = smooth(0.2, 0.7, k.pose.tail),
        a = lerp(-78, 82, up) * DEG,
        root = k.B(-0.5, 0.6),
        at = (s: number): V3 => [root[0] - Math.cos(a) * 0.36 * s - 0.03 * Math.sin(Math.PI * Math.min(1, s * 1.6)), root[1] + Math.sin(a) * 0.36 * s, root[2] + (up < 0.5 ? 0.5 * k.pose.tail * s * s : 0)];
      k.rod([0, 0.3, 0.65, 1].map(at), [0.017, 0.012, 0.01, 0.007], WH.coat, 0.1);
      each([2, 5, 10][k.detail], (t, i) => k.lock(at(0.9 + 0.1 * t), add(norm(sub(at(1), at(0.8))), [h1(i) - 0.5, h1(i + 2) - 0.5, h1(i + 4) - 0.5], 0.7), 0.075, [0.026, 0.02, 0.014][k.detail], WH.dark, 0.1));
    },
  };

// ---- The moose, 1.95 m at the shoulder: high on pale thin legs, a hump, a long face with a great hanging lip, a bell under the throat; the bull with palms for antlers.
const MO = { coat: hex("#46382f"), dark: hex("#2e2622"), leg: hex("#8f8577"), warm: hex("#5d4a3c"), horn: hex("#8a7355"), pale: hex("#b09c7a"), nose: hex("#5e5148") };
const moose = (bull: boolean): Build => {
  const g = bull ? 1 : 0.93,
    v = (n: number[]) => n.map((q) => q * g),
    rr = (r: [number, number][]) => r.map(([a, b]): [number, number] => [a * g, b * g]),
    coat = bull ? MO.coat : mix(MO.coat, MO.warm, 0.5);
  return {
    melt: 0.18,
    coat,
    under: MO.dark,
    trunk: body([[-1.02, 1.6, 1.4, 0.05], [-0.96, 1.7, 1.26, 0.18], [-0.76, 1.77, 1.12, 0.26], [-0.42, 1.76, 1.06, 0.285], [-0.06, 1.79, 1.0, 0.31], [0.24, 1.9, 0.96, 0.305], [0.46, 1.97, 0.97, 0.265], [0.64, 1.88, 1.07, 0.19], [0.76, 1.68, 1.26, 0.06]], g),
    shag: (x) => 0.006 + 0.008 * smooth(-0.2, 0.4, x),
    mark: (_x, up, own) => mix(own, MO.warm, 0.6 * smooth(0.4, 0.95, up)),
    hind: { at: v([-0.72, 1.5]) as [number, number], z: 0.165 * g, len: v([0.42, 0.52, 0.5, 0.2]) as [number, number, number, number], r: rr([[0.155, 0.27], [0.1, 0.15], [0.05, 0.075], [0.036, 0.044], [0.047, 0.054], [0.058, 0.075]]), low: MO.leg, hoof: hex("#2a2320") },
    fore: { at: v([0.48, 1.36]) as [number, number], z: 0.155 * g, len: v([0.33, 0.53, 0.45, 0.19]) as [number, number, number, number], r: rr([[0.135, 0.23], [0.098, 0.13], [0.052, 0.06], [0.037, 0.042], [0.048, 0.053], [0.06, 0.076]]), low: MO.leg, hoof: hex("#2a2320") },
    neck: { at: v([0.58, 1.56]) as [number, number], long: 0.58 * g, lie: 6, r: ([[-0.55, -0.02, 0.13, 0.15, 0.22], [-0.15, 0, 0.175, 0.215, 0.31], [0.25, 0, 0.18, 0.21, 0.27], [0.65, 0, 0.15, 0.17, 0.2], [1, 0, 0.125, 0.14, 0.15]] as Slice[]).map(([s, o, w, a, b]) => [s, o, w * g, a * g, b * g]) },
    head: ([[-0.1, 0, 0.07, 0.08, 0.09], [0.0, 0.02, 0.125, 0.115, 0.13], [0.16, 0.01, 0.115, 0.09, 0.13], [0.32, 0, 0.085, 0.085, 0.112], [0.46, -0.005, 0.09, 0.098, 0.12, MO.nose], [0.56, -0.02, 0.094, 0.09, 0.128, MO.nose], [0.615, -0.045, 0.076, 0.07, 0.105, tone(MO.nose, 0.85)], [0.635, -0.06, 0.045, 0.045, 0.065, tone(MO.nose, 0.8)]] as Slice[]).map(([f, o, w, a, b, c]) => [f * g, o * g, w * g, a * g, b * g, c]),
    // (its legs are too long for grass: it browses, its nose at the height of a bush)
    carry: { walk: [6, -36], run: [6, -26], look: [30, -22], graze: 0, stoop: 2, feed: [-28, -52], tug: 6 },
    walk: { stride: 1.75 * g, lift: 0.22 * g, seconds: 1.45 },
    run: { stride: 2.05 * g, lift: 0.34 * g, seconds: 0.7, amble: true, rock: 3, rise: 0.05, bow: 0 },
    more(k) {
      for (const s of [1, -1]) {
        if (!bull) continue;
        // a short beam straight out, the palm back and up from it like a dish, points along its outer edge
        const J = [3, 6, 10][k.detail],
          I = [1, 2, 3][k.detail],
          foot = (v: number) => [lerp(0.13, -0.34, v), lerp(0.14, 0.2, v), lerp(0.34, 0.42, v)],
          edge = (v: number) => [lerp(0.3, -0.66, v), lerp(0.24, 0.4, v) + 0.13 * Math.sin(Math.PI * v), lerp(0.62, 0.74, v) + 0.2 * Math.sin(Math.PI * v)],
          rows = Array.from({ length: J + 1 }, (_, j) => Array.from({ length: I + 1 }, (_, i) => {
            const a = foot(j / J), e = edge(j / J), t = i / I;
            return k.H(lerp(a[0], e[0], t), lerp(a[1], e[1], t) - 0.07 * Math.sin(Math.PI * t), lerp(a[2], e[2], t) * s);
          }));
        k.rod([k.H(-0.01, 0.09, 0.07 * s), k.H(-0.02, 0.13, 0.22 * s), k.H(-0.06, 0.18, 0.42 * s)], [0.042, 0.036, 0.04], MO.horn);
        k.sheet(rows, 0.035, (o) => mix(MO.horn, MO.pale, 0.6 * o));
        for (let i = 0; i < 7; i++) {
          const q = i / 6, e = edge(q), long = [0.24, 0.2, 0.17, 0.18, 0.17, 0.15, 0.13][i],
            dir = [lerp(0.8, -0.75, q), 0.75, lerp(0.15, 0.4, q)];
          k.rod([k.H(e[0] - dir[0] * 0.05, e[1] - 0.05, e[2] * s), k.H(e[0] + dir[0] * long * 0.55, e[1] + dir[1] * long * 0.5, (e[2] + dir[2] * long * 0.6) * s), k.H(e[0] + dir[0] * long * 0.8, e[1] + dir[1] * long, (e[2] + dir[2] * long * 0.7) * s)], [0.034, 0.022, 0.004], (j) => mix(MO.horn, MO.pale, 0.4 + 0.3 * j));
        }
      }
      shell(k, -0.06, 0.09, 0.08, 0.25, 0.11, 0.65, coat, MO.warm, 0.8);
      // the bell, and the hair of its hump and its throat
      k.rod([k.N(0.82, -0.12), add(k.N(0.8, -0.14), [0, -0.14, 0]), add(k.N(0.8, -0.14), [0, bull ? -0.3 : -0.2, 0])], [0.05, 0.042, 0.014], MO.dark, 0.12);
      each([4, 12, 28][k.detail], (t, i) => k.lock(k.B(lerp(0.6, -0.1, t) * g, lerp(1.92, 1.8, t) * g, 0.1 * (h1(i) - 0.5)), [-1, -0.12, h1(i + 3) - 0.5], 0.14 + 0.05 * k.R(), [0.06, 0.042, 0.03][k.detail], tone(MO.warm, 0.8 + 0.35 * k.R()), 0.02, 0.3));
      each([3, 9, 22][k.detail], (t, i) => k.lock(k.N(lerp(0, 0.75, t), lerp(-0.26, -0.15, t) * g, 0.1 * (h1(i) - 0.5)), [-0.2, -1, 0], 0.12 + 0.05 * k.R(), [0.055, 0.04, 0.028][k.detail], tone(MO.dark, 0.9 + 0.35 * k.R()), 0.06));
      tail(k, -1.0 * g, 1.6 * g, 0.1, 0.03, coat, MO.dark, 0.2, 0.06);
    },
  };
};
export { body, shell, brush };
export const MORE_BEASTS: Record<string, Build> = { jackal: JACKAL, coyote: COYOTE, hyena: HYENA, rhino: RHINO, hippo: HIPPO, warthog: WARTHOG, moose: moose(true), "moose-cow": moose(false) };
