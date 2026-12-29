// The painted land's bear and wolf, and its two giants, the elephant and the giraffe. Built and posed as the others are (beast-kit.ts).
import { clamp, hex, lerp, mix, norm, smooth, sub, tone, type V3 } from "./mesh";
import { add, each, tail, type Build, type Kit } from "./beast-kit";
import { sized } from "./painted-beasts-far";

const DEG = Math.PI / 180,
  h1 = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

// ---- The brown bear, 1.1 m at the shoulder and higher at its hump: heavy, low headed, grizzled over the back.
const BR = { coat: hex("#50463e"), dark: hex("#332c28"), grizzle: hex("#81735f"), nose: hex("#242120"), muzzle: hex("#756657") };
const bear = (BR: Record<"coat" | "dark" | "grizzle" | "nose" | "muzzle", V3>, ear = 1): Build => ({
  melt: 0.13,
  coat: BR.coat,
  under: BR.dark,
  trunk: [
    [-1, 0.82, 0.06, 0.1, 0.12],
    [-0.92, 0.82, 0.23, 0.24, 0.27],
    [-0.68, 0.82, 0.33, 0.31, 0.36],
    [-0.34, 0.8, 0.355, 0.3, 0.37],
    [0.02, 0.79, 0.365, 0.33, 0.37],
    [0.32, 0.8, 0.35, 0.42, 0.37],
    [0.56, 0.82, 0.29, 0.38, 0.35],
    [0.74, 0.82, 0.18, 0.25, 0.25],
    [0.82, 0.81, 0.06, 0.09, 0.1],
  ],
  shag: () => 0.017,
  mark: (x, up, own) => mix(own, BR.grizzle, 0.6 * smooth(0.25, 0.95, up + 0.1 * Math.sin(x * 23)) * smooth(-0.9, 0.1, x)),
  nape: (s, up, own) => mix(own, BR.grizzle, 0.45 * smooth(0.2, 0.9, up) * smooth(0, 0.3, s)),
  hind: { at: [-0.7, 0.76], z: 0.19, len: [0.31, 0.28, 0.1, 0.13], r: [[0.19, 0.29], [0.15, 0.19], [0.108, 0.125], [0.09, 0.098], [0.095, 0.115], [0.105, 0.15]], low: BR.dark, hoof: tone(BR.dark, 0.8), hock: -10, lean: 1.2 },
  tall: 0.015,
  crouch: 0.1,
  fore: { at: [0.42, 0.7], z: 0.2, len: [0.24, 0.26, 0.12, 0.12], r: [[0.16, 0.25], [0.135, 0.165], [0.105, 0.118], [0.092, 0.1], [0.098, 0.115], [0.115, 0.15]], low: BR.dark, hoof: tone(BR.dark, 0.8), lean: 1 },
  neck: { at: [0.55, 0.86], long: 0.42, lie: 2, r: [[-0.2, 0, 0.27, 0.33, 0.32], [0.3, 0, 0.26, 0.28, 0.29], [0.7, 0, 0.22, 0.225, 0.235], [1, 0, 0.17, 0.165, 0.175]] },
  head: [
    [-0.13, 0, 0.13, 0.14, 0.15],
    [-0.02, 0.02, 0.21, 0.185, 0.2],
    [0.1, 0.02, 0.2, 0.17, 0.19],
    [0.19, -0.01, 0.13, 0.115, 0.145, mix(BR.coat, BR.muzzle, 0.5)],
    [0.27, -0.03, 0.098, 0.082, 0.115, BR.muzzle],
    [0.345, -0.035, 0.085, 0.07, 0.09, mix(BR.muzzle, BR.nose, 0.35)],
    [0.375, -0.03, 0.05, 0.045, 0.045, BR.nose],
  ],
  carry: { walk: [-12, -34], run: [-6, -22], look: [26, -10], graze: -70, stoop: 4, tug: 6 },
  walk: { stride: 0.86, lift: 0.1, seconds: 1.2 },
  run: { stride: 2.3, lift: 0.2, seconds: 0.58, rock: 7, rise: 0.06, bow: 11 },
  more(k) {
    for (const s of [1, -1]) k.rod([[-0.05, 0.13, 0.12], [-0.06, 0.18, 0.14], [-0.065, 0.215, 0.148], [-0.067, 0.235, 0.148]].map(([x, y, z]) => k.H(x, ear < 1 ? 0.06 + (y - 0.1) * ear : y, (ear < 1 ? 0.1 + (z - 0.12) * ear : z) * s)), [0.052, 0.058, 0.046, 0.014].map((v) => v * ear), (i) => tone(BR.coat, i ? 0.95 : 0.7));
    // hair standing off its hump and its back, hanging from its belly, its throat and behind its legs
    each([5, 16, 42][k.detail], (t, i) => k.lock(k.on(lerp(-0.85, 0.62, t), 0.93 + 0.06 * h1(i + 2), i % 2 ? 1 : -1, -0.02), [-1, 0.12, 0.5 * (h1(i + 9) - 0.5)], 0.13 + 0.05 * k.R(), [0.055, 0.042, 0.03][k.detail], mix(BR.coat, BR.grizzle, 0.3 + 0.6 * k.R()), 0.02, 0.35));
    each([5, 16, 40][k.detail], (t, i) => k.lock(k.on(lerp(-0.5, 0.55, t), -0.8 - 0.18 * h1(i + 3), i % 2 ? 1 : -1, -0.02), [-0.7, -1, 0], 0.09 + 0.05 * k.R(), [0.05, 0.036, 0.026][k.detail], tone(BR.dark, 0.9 + 0.35 * k.R()), 0.04));
    each([3, 10, 24][k.detail], (t, i) => k.lock(k.N(lerp(0, 0.9, t), lerp(-0.26, -0.16, t), 0.2 * (h1(i + 5) - 0.5)), sub(k.N(t - 0.35, -0.3), k.N(t, -0.1)), 0.1 + 0.04 * k.R(), [0.05, 0.036, 0.026][k.detail], tone(BR.coat, 0.75 + 0.3 * k.R()), 0.05));
    each([2, 4, 8][k.detail], () => k.lock(k.B(-0.96, 0.95, 0.06 * (k.R() - 0.5)), [-1, -1.1, 0.5 * (k.R() - 0.5)], 0.11, 0.035, tone(BR.coat, 0.85), 0.03));
  },
});
const BEAR = bear(BR);
// ---- The white bear, 1.3 m at the shoulder: longer than the brown one, highest at its haunches, its neck long and its head narrow; cream,
// yellower than the snow it walks on, dark only at nose, eye and foot.
const WH = { coat: hex("#dcd6c8"), dark: hex("#b9b2a4"), grizzle: hex("#f0ece1"), nose: hex("#1f1d20"), muzzle: hex("#c6bfb1") };
const WHITE: Build = sized(
  {
    ...bear(WH, 0.62),
    trunk: [
      [-1, 0.74, 0.06, 0.1, 0.12],
      [-0.94, 0.77, 0.2, 0.21, 0.27],
      [-0.78, 0.82, 0.32, 0.31, 0.38],
      [-0.52, 0.83, 0.37, 0.37, 0.41],
      [-0.18, 0.79, 0.385, 0.34, 0.43],
      [0.16, 0.77, 0.375, 0.3, 0.42],
      [0.44, 0.78, 0.31, 0.28, 0.37],
      [0.68, 0.79, 0.2, 0.21, 0.26],
      [0.8, 0.78, 0.06, 0.08, 0.1],
    ],
    neck: { at: [0.52, 0.8], long: 0.62, lie: -4, r: [[-0.45, 0, 0.16, 0.16, 0.2], [0, 0, 0.27, 0.262, 0.335], [0.35, 0, 0.245, 0.235, 0.285], [0.7, 0, 0.2, 0.185, 0.225], [1, 0, 0.165, 0.152, 0.175]] },
    head: [
      [-0.13, 0, 0.12, 0.12, 0.14],
      [-0.02, 0.015, 0.175, 0.145, 0.165],
      [0.1, 0.01, 0.168, 0.132, 0.16],
      [0.2, -0.004, 0.118, 0.1, 0.128],
      [0.29, -0.018, 0.095, 0.08, 0.106, WH.muzzle],
      [0.36, -0.024, 0.082, 0.066, 0.084, mix(WH.muzzle, WH.nose, 0.6)],
      [0.388, -0.02, 0.05, 0.046, 0.044, WH.nose],
    ],
    carry: { walk: [-8, -24], run: [-4, -18], look: [15, -6], graze: -58, stoop: 4, tug: 6 },
    pale: [-0.2, -0.8],
    limb: (t, own) => mix(own, WH.dark, 0.25 * smooth(0.6, 1, t)),
  },
  1.16,
  true,
);

// ---- The wolf, 0.8 m at the shoulder: long legged and narrow, dark over the back, pale below and on its legs and cheeks.
// (pale with a dark line along the back: whatever ground it is seen on, one of the two stands out from it. It was dark grey, and lost before bushes and in the shade; tried in the page side by side, 2026-12-29)
const WF = { coat: hex("#a39c8f"), dark: hex("#26262a"), pale: hex("#d0c9bb"), nose: hex("#222223"), warm: hex("#a59c8e") };
/** `edge`: from where to where round it the dark of its back comes in (0 level, 1 on top). */
export const wolf = (WF: Record<"coat" | "dark" | "pale" | "nose" | "warm", V3>, edge: [number, number] = [0.12, 0.66], low: [number, number] = [-0.25, -0.65]): Build => ({
  melt: 0.08,
  coat: WF.coat,
  under: WF.pale,
  pale: low,
  round: [[60, 14, -22, -65], [68, 38, 10, -14, -40, -74], [80, 56, 34, 12, -8, -28, -52, -80]],
  trunk: [
    [-0.53, 0.65, 0.03, 0.05, 0.06],
    [-0.48, 0.65, 0.1, 0.1, 0.12],
    [-0.34, 0.645, 0.125, 0.112, 0.135],
    [-0.12, 0.635, 0.128, 0.115, 0.135],
    [0.1, 0.63, 0.14, 0.13, 0.185],
    [0.27, 0.63, 0.132, 0.15, 0.21],
    [0.39, 0.64, 0.1, 0.13, 0.16],
    [0.46, 0.64, 0.03, 0.05, 0.06],
  ],
  shag: () => 0.007,
  mark: (x, up, own) => mix(own, WF.dark, 0.85 * smooth(edge[0], edge[1], up + 0.12 * Math.sin(x * 19) + 0.25 * smooth(0, 0.3, x))),
  nape: (s, up, own) => mix(own, WF.dark, 0.75 * smooth(0.2, 0.7, up) * smooth(1.1, 0.5, s)),
  face: (s, up, own) => mix(own, WF.pale, 0.75 * smooth(0, -0.4, up) * smooth(-0.02, 0.05, s) * smooth(0.24, 0.2, s)),
  hind: { at: [-0.37, 0.63], z: 0.082, len: [0.21, 0.225, 0.2, 0.07], r: [[0.075, 0.13], [0.052, 0.078], [0.026, 0.037], [0.0205, 0.025], [0.025, 0.028], [0.033, 0.047]], low: WF.pale, hoof: mix(WF.pale, WF.dark, 0.25), lean: 1.1 },
  tall: 0.012,
  crouch: 0.11,
  fore: { at: [0.28, 0.57], z: 0.075, len: [0.17, 0.215, 0.16, 0.075], r: [[0.062, 0.105], [0.045, 0.06], [0.028, 0.033], [0.022, 0.025], [0.026, 0.029], [0.035, 0.048]], low: WF.pale, hoof: mix(WF.pale, WF.dark, 0.25), lean: 1.1 },
  neck: { at: [0.33, 0.68], long: 0.35, lie: 16, r: [[-0.2, 0, 0.115, 0.12, 0.175], [0.25, 0, 0.12, 0.13, 0.16], [0.65, 0, 0.105, 0.108, 0.128], [1, 0, 0.082, 0.084, 0.092]] },
  head: [
    [-0.07, 0, 0.042, 0.05, 0.055],
    [0, 0.015, 0.082, 0.07, 0.074],
    [0.07, 0.01, 0.075, 0.056, 0.066],
    [0.125, -0.01, 0.045, 0.037, 0.046, WF.warm],
    [0.2, -0.022, 0.033, 0.026, 0.033, mix(WF.warm, WF.pale, 0.4)],
    [0.255, -0.026, 0.026, 0.02, 0.025, WF.nose],
    [0.27, -0.022, 0.012, 0.011, 0.011, WF.nose],
  ],
  carry: { walk: [4, -12], run: [2, -8], look: [44, -8], graze: -56, stoop: 9, tug: 4 },
  walk: { stride: 0.84, lift: 0.08, seconds: 0.9 },
  run: { stride: 2.5, lift: 0.2, seconds: 0.42, rock: 7, rise: 0.06, bow: 15 },
  more(k) {
    for (const s of [1, -1]) {
      k.rod([k.H(-0.035, 0.05, 0.05 * s), k.H(-0.045, 0.1, 0.058 * s), k.H(-0.05, 0.14, 0.06 * s), k.H(-0.05, 0.168, 0.058 * s)], [0.032, 0.03, 0.018, 0.003], (i) => tone(WF.dark, i ? 1.1 : 1.5));
      // the ruff at its cheeks
      each([3, 6, 13][k.detail], (t) => k.lock(k.H(lerp(0.03, -0.05, t), lerp(0.02, -0.06, t), 0.07 * s), sub(k.H(-1, lerp(-0.2, -0.8, t), 0.5 * s), k.H(0, 0)), 0.085 + 0.02 * k.R(), [0.034, 0.026, 0.018][k.detail], mix(WF.pale, WF.coat, 0.3 + 0.4 * k.R()), 0.02));
    }
    // the mane over its shoulders and down its throat
    each([5, 14, 34][k.detail], (t, i) => k.lock(k.N(lerp(-0.12, 0.92, t), lerp(0.1, 0.066, t), 0.1 * (h1(i) - 0.5)), sub(k.N(lerp(-0.12, 0.92, t) - 0.2, 0.125), k.N(lerp(-0.12, 0.92, t), 0.1)), 0.08 + 0.03 * k.R(), [0.034, 0.026, 0.018][k.detail], tone(mix(WF.dark, WF.coat, 0.6 * k.R()), 1), 0.02));
    each([4, 11, 26][k.detail], (t, i) => k.lock(k.N(lerp(0, 0.95, t), lerp(-0.13, -0.075, t), 0.12 * (h1(i + 4) - 0.5)), sub(k.N(t - 0.25, -0.2), k.N(t, -0.1)), 0.06 + 0.03 * k.R(), [0.034, 0.026, 0.018][k.detail], mix(WF.pale, WF.coat, 0.6 * k.R()), 0.03));
    // its brush, thickest half way down, dark at the tip
    const out = clamp(k.pose.tail, 0, 1) * 66 * DEG + 14 * DEG,
      root = k.B(-0.49, 0.7),
      long = 0.42,
      at = (s: number): V3 => {
        const a = out + 0.5 * (1 - smooth(0, 0.4, s));
        return [root[0] - Math.sin(a) * long * s, root[1] - Math.cos(a) * long * s, root[2] + (k.pose.tail < 0.5 ? 1.2 * k.pose.tail * long * s * s : 0)];
      },
      col = (s: number) => mix(mix(WF.coat, WF.dark, 0.4), WF.dark, smooth(0.6, 0.9, s));
    k.rod([0, 0.25, 0.5, 0.75, 1].map(at), [0.04, 0.05, 0.058, 0.044, 0.008], (i) => col(i / 4), long * 0.4);
    each([5, 14, 36][k.detail], (t, i) => {
      const s = lerp(0.05, 0.86, t),
        d = norm(sub(at(s + 0.05), at(s)));
      k.lock(add(at(s), [0, 0, 1], 0.03 * (h1(i) - 0.5)), add(d, [h1(i + 2) - 0.5, 0, h1(i + 7) - 0.5], 0.7), 0.1 + 0.03 * k.R(), [0.03, 0.022, 0.016][k.detail], tone(col(s), 0.85 + 0.35 * k.R()), long * 0.4 * s + 0.03);
    });
  },
});
export const WOLF: Build = wolf(WF, [0.2, 0.78], [-0.05, -0.45]);

// ---- The elephant, 3.1 m at the shoulder: a wall of grey with a dip in its back, great ears, a trunk that hangs, feeds and curls, tusks.
const EL = { coat: hex("#696665"), dark: hex("#4f4b4b"), dust: hex("#81766b"), tusk: hex("#cfc4ad"), nail: hex("#8d8378") };
const folds = (n: number, own: V3) => tone(own, 1 + 0.05 * Math.sin(n) + 0.03 * Math.sin(n * 2.7 + 1));
/** Its trunk from where the head ends: how it points (degrees) at s along it, hanging, feeding, and bringing what it tore to its mouth. */
function trunk(k: Kit) {
  const n = [8, 12, 20][k.detail],
    long = 1.92,
    p = k.pose,
    a0 = p.nose - 4,
    sway = 5 * Math.sin((p.tail / 0.1) * 1.3) * (1 - p.feed),
    ang = (s: number) => {
      const hangs = lerp(a0, -90 + sway, smooth(0, 0.34, s)) + 62 * smooth(0.72, 1, s),
        feeds = lerp(a0, -72, smooth(0, 0.3, s)) - 26 * smooth(0.35, 0.72, s) + 128 * smooth(0.76, 1, s),
        brings = lerp(a0, -70, smooth(0, 0.18, s)) - 34 * smooth(0.18, 0.4, s) - 172 * smooth(0.38, 0.9, s);
      return lerp(lerp(hangs, feeds, p.feed), brings, p.bring) * DEG;
    },
    t = p.turn * 1.15 * DEG,
    pts: V3[] = [k.H(0.7, -0.01)],
    r: number[] = [0.215];
  for (let i = 1; i <= n; i++) {
    const s = i / n,
      a = ang(s - 0.5 / n),
      q = pts[i - 1],
      rad = lerp(0.2, 0.062, s ** 0.72) * (1 - 0.12 * smooth(0.96, 1, s));
    pts.push([q[0] + Math.cos(a) * Math.cos(t) * (long / n), Math.max(rad * 0.9, q[1] + Math.sin(a) * (long / n)), q[2] + Math.cos(a) * Math.sin(t) * (long / n)]);
    r.push(rad);
  }
  k.rod(pts, r, (i) => folds(i * 2.2, mix(EL.coat, EL.dark, 0.3 * (i / n))), 0.1, [6, 8, 12][k.detail]);
}
const ELEPHANT: Build = {
  melt: 0.3,
  coat: EL.coat,
  under: tone(EL.coat, 0.84),
  pale: [-0.3, -0.95],
  trunk: [
    [-1.46, 2.05, 0.08, 0.14, 0.2],
    [-1.38, 2.05, 0.38, 0.42, 0.52],
    [-1.1, 2.06, 0.58, 0.69, 0.66],
    [-0.62, 2.05, 0.7, 0.84, 0.76],
    [-0.06, 2.03, 0.76, 0.81, 0.83],
    [0.46, 2.06, 0.71, 0.92, 0.8],
    [0.86, 2.1, 0.56, 0.9, 0.7],
    [1.14, 2.14, 0.4, 0.66, 0.54],
    [1.28, 2.15, 0.14, 0.24, 0.24],
  ],
  mark: (x, up, own) => mix(folds(x * 13 + 3 * up, own), EL.dust, 0.5 * smooth(0.1, 0.95, up + 0.12 * Math.sin(x * 7))),
  nape: (s, up, own) => mix(own, EL.dust, 0.4 * smooth(0.2, 0.9, up) * smooth(1.2, 0.2, s)),
  limb: (t, own) => folds(t * 44, own),
  hind: { at: [-1, 1.72], z: 0.36, len: [0.76, 0.66, 0.22, 0.17], r: [[0.33, 0.44], [0.25, 0.3], [0.18, 0.2], [0.168, 0.18], [0.185, 0.2], [0.21, 0.225]], low: tone(EL.coat, 0.9), hoof: EL.nail, hock: -4, lean: 0.3, soft: true },
  tall: 0.03,
  fore: { at: [0.7, 1.74], z: 0.36, len: [0.66, 0.6, 0.4, 0.17], r: [[0.3, 0.37], [0.225, 0.255], [0.185, 0.2], [0.168, 0.18], [0.185, 0.2], [0.215, 0.23]], low: tone(EL.coat, 0.9), hoof: EL.nail, lean: 0.3, soft: true },
  neck: { at: [0.98, 2.3], long: 0.56, lie: 8, r: [[-0.25, 0, 0.42, 0.54, 0.56], [0.3, 0, 0.42, 0.5, 0.54], [0.7, 0, 0.4, 0.44, 0.48], [1, 0, 0.37, 0.38, 0.42]] },
  head: [
    [-0.34, 0.04, 0.2, 0.2, 0.24],
    [-0.16, 0.07, 0.37, 0.34, 0.36],
    [0.1, 0.05, 0.43, 0.37, 0.42],
    [0.36, 0.01, 0.37, 0.32, 0.4],
    [0.6, -0.02, 0.28, 0.255, 0.33],
    [0.82, -0.02, 0.215, 0.2, 0.225],
    [0.96, -0.02, 0.13, 0.13, 0.13],
  ],
  carry: { walk: [8, -58], run: [14, -46], look: [20, -48], graze: -64, stoop: 1, feed: [-2, -66], tug: 3 },
  walk: { stride: 1.8, lift: 0.17, seconds: 1.6, fold: [0.1, 0.2] },
  run: { stride: 2.25, lift: 0.26, seconds: 0.88, amble: true, rock: 2, rise: 0.04, bow: 0 },
  more(k) {
    trunk(k);
    const flap = 9 * Math.sin((k.pose.tail / 0.1) * 1.4) * DEG * (k.pose.tail < 0.3 ? 1 : 0) + (k.pose.tail > 0.3 ? 0.3 : 0);
    for (const s of [1, -1]) {
      // tusks: down and forward past the trunk, curving up
      const tk = (t: number) => k.H(0.52 + 0.98 * t, -0.17 + 0.04 * t + 0.44 * t * t, (0.2 + 0.17 * Math.sin(t * 2.2)) * s),
        n = [3, 5, 8][k.detail];
      k.rod(Array.from({ length: n + 1 }, (_, i) => tk(i / n)), Array.from({ length: n + 1 }, (_, i) => 0.066 * (1 - 0.88 * (i / n) ** 1.8)), (i) => tone(EL.tusk, 0.82 + 0.18 * (i / n)));
      // an ear: held along the side of the head, broad behind, coming to a point below; it hangs from the head however that tips
      const J = [4, 7, 11][k.detail],
        I = [2, 3, 5][k.detail],
        rim: [number, number][] = [[0.22, 0.26], [0.66, 0.33], [1, 0.14], [1.06, -0.2], [0.88, -0.56], [0.58, -0.88], [0.26, -1.12], [0.1, -0.78]],
        rows = Array.from({ length: J + 1 }, (_, j) => {
          const v = j / J,
            q = v * (rim.length - 1),
            i0 = Math.min(rim.length - 2, Math.floor(q)),
            e = [0, 1].map((c) => lerp(rim[i0][c], rim[i0 + 1][c], q - i0)),
            hold = k.H(lerp(-0.26, 0.14, v), lerp(0.22, -0.1, v), lerp(0.33, 0.4, v) * s);
          return Array.from({ length: I + 1 }, (_, i): V3 => {
            const o = i / I,
              back = e[0] * o,
              out = back * Math.sin(0.46 + flap) + 0.1 * Math.sin(Math.PI * o) + 0.045 * o * Math.sin(v * 15);
            return [hold[0] - back * Math.cos(0.46 + flap), hold[1] + e[1] * o ** 0.9 - 0.04, hold[2] + out * s];
          });
        });
      k.sheet(rows, 0.045, (o, d) => tone(mix(EL.coat, mix(EL.dark, hex("#7d6a60"), 0.4), 0.25 + 0.4 * o), 0.96 + 0.08 * Math.sin(d * 19 + o * 5)), 0.16);
    }
    tail(k, -1.42, 2.42, 1.25, 0.036, EL.coat, EL.dark, 0.82, 0.2);
  },
};

// ---- The giraffe, 3 m at the withers and near 5 at the horns: a sloping back, chestnut patches in a pale net, pale legs.
const GF = { pale: hex("#aa9d87"), patch: hex("#6a4f3a"), dark: hex("#44332a"), leg: hex("#b1a693"), mane: hex("#5c4132"), nose: hex("#665a4e") };
/** The net: patches over a sheet `a` along and `b` across (m), `size` across, pale where two of them meet. */
function net(a: number, b: number, size: number, own: V3, k = 1) {
  const x = a / size,
    y = b / size;
  let f1 = 9,
    f2 = 9,
    id = 0;
  for (let i = Math.floor(x) - 1; i <= Math.floor(x) + 1; i++)
    for (let j = Math.floor(y) - 1; j <= Math.floor(y) + 1; j++) {
      const n = i * 17.3 + j * 5.9,
        d = Math.hypot(i + 0.5 + 0.55 * (h1(n) - 0.5) + (j & 1 ? 0.25 : -0.25) - x, j + 0.5 + 0.55 * (h1(n + 3.1) - 0.5) - y);
      if (d < f1) (f2 = f1), (f1 = d), (id = n);
      else if (d < f2) f2 = d;
    }
  return mix(own, tone(mix(GF.patch, GF.dark, 0.35 * smooth(0.4, 0, f1)), 0.88 + 0.26 * h1(id + 7)), k * smooth(0.09, 0.25, f2 - f1));
}
const GIRAFFE: Build = {
  coat: GF.pale,
  under: GF.leg,
  fine: [3, 3, 5],
  round: [[60, 14, -28, -70], [74, 48, 24, 2, -20, -46, -76], [84, 67, 51, 36, 22, 8, -6, -20, -35, -51, -68, -85]],
  trunk: [
    [-1, 2.08, 0.05, 0.07, 0.1],
    [-0.94, 2.08, 0.2, 0.2, 0.27],
    [-0.7, 2.11, 0.3, 0.3, 0.36],
    [-0.34, 2.16, 0.34, 0.35, 0.44],
    [0.02, 2.22, 0.37, 0.44, 0.52],
    [0.36, 2.28, 0.345, 0.58, 0.56],
    [0.62, 2.34, 0.27, 0.58, 0.54],
    [0.8, 2.37, 0.165, 0.38, 0.4],
    [0.9, 2.37, 0.05, 0.1, 0.12],
  ],
  mark: (x, up, own) => net(x + 7, Math.asin(clamp(up, -1, 1)) * 0.42 + 9, 0.43, own, smooth(-1, -0.7, up)),
  nape: (s, up, own) => net(s * 1.95 + 3, Math.asin(clamp(up, -1, 1)) * lerp(0.3, 0.12, clamp(s)) + 5, lerp(0.4, 0.25, clamp(s)), own),
  limb: (t, own, up) => net(t * 2.3 + 2, up * 0.16 + 4, 0.3, own, smooth(0.56, 0.4, t)),
  tall: 0.03,
  hind: { at: [-0.72, 1.97], z: 0.16, len: [0.59, 0.7, 0.65, 0.2], r: [[0.16, 0.27], [0.108, 0.16], [0.064, 0.088], [0.044, 0.052], [0.058, 0.066], [0.08, 0.1]], low: GF.leg, hoof: hex("#4a4038") },
  fore: { at: [0.5, 2.06], z: 0.155, len: [0.47, 0.78, 0.72, 0.2], r: [[0.14, 0.2], [0.105, 0.135], [0.077, 0.085], [0.047, 0.052], [0.058, 0.066], [0.083, 0.102]], low: GF.leg, hoof: hex("#4a4038") },
  neck: { at: [0.6, 2.56], long: 1.95, lie: 52, r: [[-0.14, -0.02, 0.17, 0.26, 0.42], [0.06, 0, 0.165, 0.24, 0.34], [0.26, 0, 0.13, 0.18, 0.23], [0.55, 0, 0.1, 0.135, 0.155], [0.82, 0, 0.083, 0.108, 0.118], [1, 0, 0.077, 0.1, 0.1]] },
  head: [
    [-0.1, 0, 0.055, 0.08, 0.08],
    [0, 0.02, 0.105, 0.12, 0.12],
    [0.13, 0.015, 0.108, 0.105, 0.13, mix(GF.pale, GF.patch, 0.45)],
    [0.29, -0.002, 0.073, 0.076, 0.092, mix(GF.pale, GF.patch, 0.35)],
    [0.45, -0.012, 0.056, 0.056, 0.066, mix(GF.pale, GF.nose, 0.4)],
    [0.57, -0.02, 0.057, 0.047, 0.06, GF.nose],
    [0.61, -0.02, 0.027, 0.022, 0.027, tone(GF.nose, 0.8)],
  ],
  carry: { walk: [54, -30], run: [44, -20], look: [70, -24], graze: 0, stoop: 0, feed: [60, 6], tug: 8 },
  walk: { stride: 2, lift: 0.2, seconds: 1.55, land: [0, 0.5, 0.17, 0.67], fold: [0.24, 0.34] },
  run: { stride: 4.6, lift: 0.42, seconds: 0.86, rock: 4, rise: 0.1, bow: 2 },
  more(k) {
    for (const s of [1, -1]) {
      k.rod([k.H(0.02, 0.1, 0.05 * s), k.H(-0.03, 0.2, 0.06 * s), k.H(-0.065, 0.27, 0.064 * s), k.H(-0.08, 0.3, 0.065 * s)], [0.032, 0.025, 0.033, 0.02], (i) => (i > 1 ? GF.dark : GF.patch));
      const a = k.H(-0.04, 0.05, 0.09 * s),
        e = k.H(-0.13, 0.1, 0.28 * s);
      k.rod([a, mix(a, e, 0.45), mix(a, e, 0.8), e], [0.02, 0.043, 0.028, 0.004], (i) => tone(GF.pale, i ? 1 : 0.75));
    }
    // the short stiff mane
    each([10, 20, 36][k.detail], (t, i) => {
      const s = lerp(0.0, 1.02, t),
        up = s < 0.26 ? lerp(0.24, 0.18, s / 0.26) : s < 0.55 ? lerp(0.18, 0.135, (s - 0.26) / 0.29) : lerp(0.135, 0.1, (s - 0.55) / 0.45);
      k.lock(k.N(s, up - 0.02, 0.012 * (h1(i) - 0.5)), sub(k.N(s - 0.12, 0.3), k.N(s, 0)), 0.13 + 0.02 * k.R(), [0.1, 0.055, 0.036][k.detail], tone(GF.mane, 0.85 + 0.35 * k.R()), 0.01);
    });
    tail(k, -0.97, 2.22, 1.0, 0.024, GF.pale, GF.dark, 0.62, 0.34);
  },
};

// (a cub of the year: less than half as long, its head and its legs large for it, its steps quick)
const CUB: Build = (() => {
  // (it stands a little lower on them, so that every foot stays down when it looks up)
  const c = sized({ ...WHITE, crouch: 0.13, tall: 0 }, 0.46, true),
    big = 1.22;
  return { ...c, head: c.head.map((s) => [s[0] * 1.05, s[1], s[2] * big, s[3] * big, s[4] * big, s[5]]), walk: { ...c.walk, seconds: 0.72 }, run: { ...c.run, seconds: 0.42 } };
})();
export const GREAT_BEASTS: Record<string, Build> = { bear: BEAR, "bear-white": WHITE, "bear-white-cub": CUB, wolf: WOLF, elephant: ELEPHANT, giraffe: GIRAFFE };
