// The water buffalo of the flooded forest, 1.36 m at the shoulder: a barrel of a body, slate grey, hardly a hair on it, dried mud over its
// back and dark where the water reached; its nose held out level, and horns like a flat crescent lying back over its neck. It stands in water
// to its belly, some 0.6 to 0.75 m, and feeds on what grows at the top of it (`graze`); lying (`-lying`) it is under to its spine, and only the ridge
// of its back, its head and its horns are out. `buffalo-egret` has a small white egret standing on its back.
import { hex, lerp, mix, smooth, sub, tone, type V3 } from "./mesh";
import { add, each, ears, tail, type Build, type Kit } from "./beast-kit";

const BF = { coat: hex("#413d3f"), wet: hex("#28262b"), mud: hex("#75695a"), pale: hex("#827a70"), horn: hex("#4c463f"), tip: hex("#211f20"), nose: hex("#2b282b"), hoof: hex("#232022") },
  round = (half: number) => Array.from({ length: half }, (_, i) => -90 + ((i + 0.5) * 180) / half),
  /** Where mud dried on it: broad, with a crackled edge. */
  caked = (x: number, up: number) => smooth(-0.1, 1.25, Math.sin(x * 2.3 + 0.9) * 0.4 + 0.35 * Math.sin(x * 6.3 + up * 5) + 0.75 * up + 0.22 * Math.sin(x * 17 + up * 9)),
  /** The line the water left. */
  soaked = (x: number, up: number) => smooth(0.12, -0.12, up + 0.05 * Math.sin(x * 9) + 0.03 * Math.sin(x * 23));

/** The egret on its back: white, hunched, its neck drawn in and put up again as the beast swings its head. */
function egret(k: Kit) {
  const f = k.on(0.12, 1, 1, -0.01),
    look = smooth(-7, 7, k.pose.turn) - 0.5,
    P = (x: number, y: number, z = 0): V3 => add(add(add(f, [0, 1, 0], y), [Math.cos(0.5 * look), 0, Math.sin(0.5 * look)], x), [-Math.sin(0.5 * look), 0, Math.cos(0.5 * look)], z),
    white = hex("#c9c6bd"),
    shade = hex("#a3a4a4"),
    bill = hex("#a8853c"),
    n = [3, 3, 7][k.detail],
    sag = 0.03 * k.pose.feed;
  for (const s of [1, -1]) k.rod([P(0.005, -0.005, 0.022 * s), P(-0.012, 0.075, 0.022 * s), P(0.012, 0.15, 0.018 * s)], [0.0065, 0.0065, 0.011], hex("#37322f"), 0, 3);
  // tail, wings over the back, breast
  k.rod([P(-0.2, 0.135), P(-0.12, 0.17), P(-0.03, 0.2), P(0.055, 0.225), P(0.105, 0.245), P(0.125, 0.262)], [0.012, 0.044, 0.063, 0.062, 0.042, 0.02], (i) => (i < 2 ? shade : white), 0, n);
  k.rod([P(0.07, 0.235), P(0.125, 0.285 - sag), P(0.115, 0.335 - sag), P(0.083, 0.375 - sag), P(0.098, 0.415 - sag)], [0.045, 0.031, 0.023, 0.02, 0.02], white, 0, n);
  const h = P(0.11, 0.43 - sag);
  k.rod([P(0.075, 0.425 - sag), P(0.1, 0.43 - sag), P(0.135, 0.427 - sag), P(0.15, 0.424 - sag)], [0.012, 0.028, 0.022, 0.011], white, 0, n);
  k.rod([add(h, sub(P(0.03, 0), P(0, 0.005)), 1), P(0.18, 0.418 - sag), P(0.222, 0.408 - sag)], [0.0115, 0.0085, 0.002], bill, 0, 4);
  if (k.detail) each([0, 1, 8][k.detail], (t) => k.lock(P(-0.03 - 0.05 * k.R(), 0.235 - 0.05 * t, 0.07 * (k.R() - 0.5)), sub(P(-1, -0.42), P(0, 0)), 0.13 + 0.04 * k.R(), 0.012, tone(mix(white, shade, 0.5 * k.R()), 1.02), 0.01));
}

const buffalo = (rider: boolean): Build => ({
  coat: BF.coat,
  under: BF.wet,
  pale: [-0.7, -0.95],
  // (a falling rump, hips that stand out, a hollow before them, a deep barrel, high at the shoulder)
  trunk: [
    [-1.02, 0.98, 0.05, 0.07, 0.12],
    [-0.97, 1.0, 0.16, 0.17, 0.24],
    [-0.8, 1.03, 0.3, 0.29, 0.36],
    [-0.62, 1.02, 0.315, 0.31, 0.38],
    [-0.42, 0.98, 0.315, 0.285, 0.41],
    [-0.1, 0.94, 0.395, 0.315, 0.45],
    [0.2, 0.95, 0.375, 0.36, 0.43],
    [0.44, 0.99, 0.29, 0.385, 0.42],
    [0.64, 1.01, 0.2, 0.29, 0.37],
    [0.77, 1.01, 0.08, 0.12, 0.16],
  ],
  fine: [1, 3, 5],
  round: [round(4), round(7), round(12)],
  mark: (x, up, own) => {
    const hide = tone(own, 1 + 0.05 * Math.sin(x * 47 + 3 * Math.sin(up * 7)) + 0.04 * Math.sin(x * 19 + up * 11));
    return mix(mix(hide, BF.mud, 0.7 * caked(x, up)), BF.wet, 0.85 * soaked(x, up));
  },
  // the pale bar across its throat
  nape: (s, up, own) => mix(mix(own, BF.mud, 0.3 * smooth(0.3, 0.9, up) * (0.5 + 0.5 * Math.sin(s * 17))), BF.pale, 0.75 * smooth(0.1, 0.04, Math.abs(s - 0.62 - 0.12 * up)) * smooth(-0.1, -0.45, up)),
  limb: (t, own) => mix(own, BF.pale, 0.5 * smooth(0.56, 0.7, t) * smooth(0.96, 0.9, t)),
  hind: { at: [-0.74, 1.02], z: 0.19, len: [0.32, 0.36, 0.31, 0.15], r: [[0.16, 0.27], [0.11, 0.15], [0.066, 0.085], [0.05, 0.057], [0.06, 0.066], [0.078, 0.09]], low: BF.coat, hoof: BF.hoof },
  fore: { at: [0.46, 0.88], z: 0.18, len: [0.24, 0.32, 0.26, 0.14], r: [[0.145, 0.22], [0.105, 0.13], [0.069, 0.076], [0.051, 0.057], [0.06, 0.066], [0.078, 0.09]], low: BF.coat, hoof: BF.hoof },
  neck: { at: [0.56, 1.1], long: 0.6, lie: 4, r: [[-0.16, 0, 0.215, 0.22, 0.34], [0.15, 0, 0.185, 0.2, 0.3], [0.45, 0, 0.145, 0.165, 0.215], [0.75, 0, 0.12, 0.14, 0.165], [1, 0, 0.108, 0.125, 0.135]] },
  head: [
    [-0.09, 0.0, 0.09, 0.1, 0.12, BF.coat],
    [0, 0.018, 0.138, 0.125, 0.165, BF.coat],
    [0.12, 0.002, 0.132, 0.112, 0.185, BF.coat],
    [0.25, -0.022, 0.104, 0.09, 0.145, tone(BF.coat, 0.96)],
    [0.36, -0.036, 0.094, 0.078, 0.108, tone(BF.coat, 0.98)],
    [0.43, -0.042, 0.106, 0.076, 0.1, mix(BF.coat, BF.pale, 0.35)],
    [0.485, -0.044, 0.094, 0.064, 0.082, BF.nose],
    [0.51, -0.044, 0.05, 0.038, 0.046, tone(BF.nose, 0.8)],
  ],
  // (its nose at the top of water 0.62 m deep)
  carry: { walk: [8, -22], run: [12, -14], look: [30, -10], graze: -40, feed: [-14, -38], tug: 7, stoop: 1 },
  walk: { stride: 1.15, lift: 0.1, seconds: 2.0 },
  run: { stride: 2.5, lift: 0.24, seconds: 0.66, rock: 5, rise: 0.06, bow: 5 },
  more(k) {
    for (const s of [1, -1]) {
      // the horns: out, back and in again, in one flat bow, ringed at the root
      const n = [5, 7, 12][k.detail],
        at = (t: number): V3 => { const a = 0.12 + 2.15 * t; return k.H(-0.02 - 0.33 * (1 - Math.cos(a)), 0.09 + 0.03 * Math.sin(a) + 0.13 * t * t, s * (0.04 + 0.41 * Math.sin(a))); };
      k.rod(Array.from({ length: n + 1 }, (_, i) => at(i / n)), Array.from({ length: n + 1 }, (_, i) => lerp(0.064, 0.007, (i / n) ** 1.15) * (1 + (k.detail && i / n < 0.6 ? 0.05 * (i % 2 ? 1 : -1) : 0))), (i) => mix(tone(BF.horn, i % 2 ? 1.12 : 0.88), BF.tip, smooth(0.5, 0.95, i / n)), 0, [4, 5, 6][k.detail]);
      // hip bone, last rib and shoulder blade under the hide
      k.rod([k.on(-0.9, 0.62, s, -0.03), k.on(-0.74, 0.7, s, -0.024), k.on(-0.62, 0.66, s, -0.03), k.on(-0.5, 0.45, s, -0.05)], [0.012, 0.05, 0.06, 0.012], mix(BF.coat, BF.mud, 0.35));
      if (k.detail) for (const x of k.detail > 1 ? [-0.24, -0.1, 0.04] : [-0.12]) k.rod([k.on(x + 0.03, 0.62, s, -0.02), k.on(x, 0.25, s, -0.012), k.on(x - 0.05, -0.1, s, -0.025)], [0.008, 0.021, 0.008], mix(BF.coat, BF.mud, 0.3), 0, 4);
      if (k.detail) k.rod([k.on(0.36, 0.78, s, -0.03), k.on(0.42, 0.5, s, -0.022), k.on(0.5, 0.1, s, -0.05)], [0.012, 0.045, 0.012], mix(BF.coat, BF.mud, 0.2));
    }
    ears(k, -0.03, 0.01, 0.12, 0.24, 0.058, tone(BF.coat, 1.08), 0.85);
    // sparse stiff hair along the crest of its neck, lying back, and on the brow
    each([0, 4, 12][k.detail], (t, i) => { const u = lerp(0.0, 0.92, t) + 0.05 * k.R(); k.lock(k.N(u, lerp(0.19, 0.115, u), 0.05 * (k.R() - 0.5)), sub(k.N(u - 0.4, 0.13 - 0.05 * (i % 3)), k.N(u, 0)), 0.08 + 0.05 * k.R(), [0.03, 0.018, 0.011][k.detail], tone(BF.wet, 0.95 + 0.4 * k.R()), 0.01); });
    each([1, 3, 8][k.detail], (t) => k.lock(k.H(0.02 * k.R(), 0.125, 0.11 * (t - 0.5)), sub(k.H(1, 0.12, t - 0.5), k.H(0, 0)), 0.06 + 0.03 * k.R(), [0.03, 0.02, 0.013][k.detail], tone(BF.wet, 0.9 + 0.4 * k.R()), 0.01));
    tail(k, -1.0, 1.17, 0.66, 0.02, BF.coat, BF.wet, 0.8, 0.13);
    if (rider) egret(k);
  },
});
export const WET_BEASTS: Record<string, Build> = { buffalo: buffalo(false), "buffalo-egret": buffalo(true) };
