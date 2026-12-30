// The grazing animals of the woods (red deer, a stag and a hind), the north (caribou), the mountains (ibex) and the desert
// (camel). Built and posed as the others are (beast-kit.ts).
import { hex, lerp, mix, smooth, sub, tone, type V3 } from "./mesh";
import { add, each, ears, soft, tail, throat, type Build, type Kit, type Leg, type Slice } from "./beast-kit";

/** A way in the head's own frame: forward, up, out. */
const inHead = (k: Kit, f: number, up: number, z: number): V3 => sub(k.H(f, up, z), k.H(0, 0));
/** An antler on one side: its beam through points of the head's frame, and tines from places along it (0 to 1), each a way and how long. */
function antler(k: Kit, side: number, beam: V3[], tines: [number, V3, number][], thick: number, c: V3) {
  const pts = beam.map(([f, up, z]) => k.H(f, up, z * side)),
    n = pts.length - 1,
    size = (t: number) => thick * (1 - 0.72 * t),
    at = (t: number) => {
      const i = Math.min(n - 1, Math.floor(t * n));
      return mix(pts[i], pts[i + 1], t * n - i);
    };
  k.rod(pts, pts.map((_, i) => (i === n ? thick * 0.12 : size(i / n))), (i) => tone(c, 0.8 + (0.5 * i) / n));
  for (const [t, way, long] of tines) {
    const root = at(t),
      d = inHead(k, way[0], way[1], way[2] * side),
      // they curl up toward their points
      up = inHead(k, 0.12, 1, 0);
    k.rod([root, add(add(root, d, long * 0.5), up, long * 0.04), add(add(root, d, long), up, long * 0.2)], [size(t) * 0.8, size(t) * 0.6, size(t) * 0.1], (i) => tone(c, 0.95 + 0.25 * i));
  }
}
/** The same beast so much bigger or smaller (its hair, horns and marks are its own to give). */
export const sized = (b: Build, k: number, all = false): Build => {
  const slice = (s: Slice): Slice => [s[0] * k, s[1] * k, s[2] * k, s[3] * k, s[4] * k, s[5]],
    leg = (l: Leg): Leg => ({ ...l, at: [l.at[0] * k, l.at[1] * k], z: l.z * k, len: l.len.map((v) => v * k) as Leg["len"], r: l.r.map(([a, c]): [number, number] => [a * k, c * k]) });
  return {
    ...b,
    trunk: b.trunk.map(slice),
    head: b.head.map(slice),
    hind: leg(b.hind),
    fore: leg(b.fore),
    neck: { ...b.neck, at: [b.neck.at[0] * k, b.neck.at[1] * k], long: b.neck.long * k, r: b.neck.r.map((s): Slice => [s[0], s[1] * k, s[2] * k, s[3] * k, s[4] * k, s[5]]) },
    walk: { ...b.walk, stride: b.walk.stride * k, lift: b.walk.lift * k },
    run: { ...b.run, stride: b.run.stride * k, lift: b.run.lift * k, rise: b.run.rise * k },
    ...(all && {
      more: (K) =>
        b.more({
          ...K,
          B: (x, y, z = 0) => K.B(x * k, y * k, z * k),
          on: (x, up, side, off = 0) => K.on(x * k, up, side, off * k),
          N: (s, up, z = 0) => K.N(s, up * k, z * k),
          H: (f, up, z = 0) => K.H(f * k, up * k, z * k),
          rod: (p, r, c, swing = 0, sides) => K.rod(p, r.map((v) => v * k), c, swing * k, sides),
          lock: (root, way, long, thick, c, swing = 0, fall) => K.lock(root, way, long * k, thick * k, c, swing * k, fall),
        }),
    }),
  };
};

// ---- Red deer: a stag of 1.25 m at the shoulder with a dark shaggy neck and twelve points, and a hind a tenth smaller.
const RD = { coat: hex("#6a5b50"), neck: hex("#48403b"), rump: hex("#a8967b"), under: hex("#8b7f70"), leg: hex("#544a43"), nose: hex("#2b2523"), horn: hex("#5b4f45") };
const STAG: Build = {
  coat: RD.coat,
  under: RD.under,
  pale: [-0.5, -0.85],
  trunk: [
    [-0.8, 1.14, 0.04, 0.06, 0.07, RD.rump],
    [-0.76, 1.13, 0.135, 0.13, 0.17, mix(RD.rump, RD.coat, 0.45)],
    [-0.6, 1.11, 0.185, 0.165, 0.22],
    [-0.32, 1.08, 0.19, 0.155, 0.205],
    [-0.04, 1.06, 0.207, 0.165, 0.255],
    [0.24, 1.06, 0.212, 0.19, 0.31],
    [0.44, 1.07, 0.187, 0.2, 0.295],
    [0.6, 1.08, 0.127, 0.15, 0.205],
    [0.69, 1.08, 0.045, 0.06, 0.08],
  ],
  // darker along the back, and toward the neck
  mark: (x, up, own) => mix(mix(own, RD.neck, 0.55 * smooth(0.72, 0.98, up)), RD.neck, 0.75 * smooth(0.36, 0.6, x)),
  hind: { at: [-0.54, 1.07], z: 0.125, len: [0.315, 0.38, 0.36, 0.14], r: [[0.115, 0.2], [0.077, 0.112], [0.036, 0.055], [0.026, 0.032], [0.032, 0.038], [0.036, 0.047]], low: RD.leg, hoof: hex("#231e1c") },
  fore: { at: [0.42, 0.96], z: 0.112, len: [0.245, 0.35, 0.315, 0.135], r: [[0.093, 0.158], [0.069, 0.094], [0.034, 0.041], [0.025, 0.03], [0.032, 0.037], [0.036, 0.046]], low: RD.leg, hoof: hex("#231e1c") },
  neck: { at: [0.46, 1.13], long: 0.66, lie: 32, r: [[-0.16, -0.01, 0.12, 0.12, 0.17, RD.neck], [0.15, 0, 0.13, 0.155, 0.215, RD.neck], [0.45, 0, 0.108, 0.124, 0.18, RD.neck], [0.75, 0, 0.084, 0.095, 0.13, RD.neck], [1, 0, 0.068, 0.078, 0.086, mix(RD.neck, RD.coat, 0.5)]] },
  head: [
    [-0.07, 0.005, 0.045, 0.052, 0.06],
    [0, 0.016, 0.078, 0.083, 0.09],
    [0.1, 0.005, 0.077, 0.077, 0.093],
    [0.21, -0.014, 0.054, 0.055, 0.063, mix(RD.coat, RD.neck, 0.6)],
    [0.31, -0.024, 0.043, 0.041, 0.045, mix(RD.neck, RD.nose, 0.4)],
    [0.365, -0.026, 0.037, 0.033, 0.034, RD.nose],
    [0.38, -0.026, 0.016, 0.014, 0.014, RD.nose],
  ],
  carry: { walk: [44, -26], run: [32, -18], look: [66, -14], graze: -66, stoop: 4 },
  walk: { stride: 1.15, lift: 0.11, seconds: 1.25 },
  run: { stride: 3.6, lift: 0.32, seconds: 0.5, rock: 6, rise: 0.1, bow: 10 },
  more(k) {
    for (const s of [1, -1])
      antler(
        k,
        s,
        [[0, 0.07, 0.04], [-0.05, 0.17, 0.1], [-0.14, 0.32, 0.22], [-0.2, 0.5, 0.32], [-0.18, 0.68, 0.36], [-0.1, 0.84, 0.34], [-0.02, 0.96, 0.29]],
        [
          [0.05, [0.85, 0.42, 0.3], 0.27],
          [0.17, [0.75, 0.5, 0.45], 0.2],
          [0.48, [0.82, 0.5, 0.2], 0.24],
          [0.78, [-0.55, 0.75, 0.35], 0.2],
          [0.86, [0.6, 0.75, 0.25], 0.19],
        ],
        0.036,
        RD.horn,
      );
    ears(k, -0.035, 0.045, 0.055, 0.2, 0.038, tone(RD.coat, 0.95), 0.02);
    // the shag of its throat
    each([6, 14, 34][k.detail], (t) => k.lock(k.N(lerp(0.05, 0.92, t), lerp(-0.17, -0.09, t), 0.13 * (k.R() - 0.5)), [-0.25, -1, 0.5 * (k.R() - 0.5)], 0.13 + 0.08 * k.R(), [0.045, 0.036, 0.028][k.detail], tone(RD.neck, 0.8 + 0.35 * k.R()), 0.08));
    tail(k, -0.78, 1.22, 0.15, 0.024, RD.rump, mix(RD.rump, RD.coat, 0.4), 0.2, 0.06);
  },
};
const HD = 0.9,
  HIND: Build = {
    ...sized(STAG, HD),
    mark: (x, up, own) => mix(own, RD.neck, 0.4 * smooth(0.72, 0.98, up)),
    neck: { at: [0.42, 1.03], long: 0.6, lie: 34, r: [[-0.16, -0.01, 0.092, 0.095, 0.125], [0.15, 0, 0.092, 0.118, 0.14], [0.45, 0, 0.07, 0.083, 0.095], [0.75, 0, 0.058, 0.066, 0.072], [1, 0, 0.053, 0.06, 0.062]] },
    head: STAG.head.map(([f, up, w, u, d, c]): Slice => [f * 0.88, up * 0.88, w * 0.82, u * 0.84, d * 0.84, c]),
    carry: { walk: [48, -28], run: [36, -18], look: [72, -16], graze: -66, stoop: 4 },
    more(k) {
      ears(k, -0.035, 0.04, 0.042, 0.21, 0.038, tone(RD.coat, 0.95), -0.04);
      tail(k, -0.78 * HD, 1.22 * HD, 0.14, 0.022, RD.rump, mix(RD.rump, RD.coat, 0.4), 0.2, 0.06);
    },
  };

// ---- The caribou, 1.15 m at the shoulder: grey brown, with a pale neck and mane carried low, a pale line along the flank, broad
// hooves, and antlers that sweep back, up and over.
const CB = { coat: hex("#62584f"), pale: hex("#b4ac9e"), under: hex("#a29a8c"), leg: hex("#463f3a"), face: hex("#544a43"), nose: hex("#8d857a"), horn: hex("#5f5349") };
const CARIBOU_NECK: Slice[] = [[-0.16, -0.01, 0.12, 0.12, 0.18, mix(CB.pale, CB.coat, 0.3)], [0.15, 0, 0.13, 0.155, 0.22, mix(CB.pale, CB.coat, 0.1)], [0.45, 0, 0.108, 0.126, 0.18, CB.pale], [0.75, 0, 0.088, 0.1, 0.13, mix(CB.pale, CB.coat, 0.25)], [1, 0, 0.074, 0.084, 0.094, mix(CB.pale, CB.coat, 0.6)]];
const CARIBOU: Build = {
  coat: CB.coat,
  under: CB.under,
  pale: [-0.68, -0.86],
  round: [[60, 5, -22, -70], [66, 34, 6, -14, -34, -72], [80, 56, 32, 10, -8, -22, -40, -64, -84]],
  trunk: [
    [-0.8, 1, 0.04, 0.06, 0.08, CB.pale],
    [-0.75, 0.99, 0.14, 0.135, 0.18, mix(CB.pale, CB.coat, 0.4)],
    [-0.58, 0.98, 0.195, 0.165, 0.235],
    [-0.3, 0.96, 0.217, 0.17, 0.265],
    [-0.02, 0.945, 0.232, 0.18, 0.3],
    [0.24, 0.945, 0.227, 0.205, 0.325],
    [0.44, 0.955, 0.192, 0.21, 0.3],
    [0.6, 0.965, 0.132, 0.155, 0.21],
    [0.69, 0.96, 0.045, 0.06, 0.08],
  ],
  mark: (x, up, own) => mix(own, CB.pale, Math.max(0.6 * smooth(-0.62, -0.46, up) * smooth(-0.16, -0.26, up) * smooth(-0.5, -0.25, x), 0.92 * smooth(0.26, 0.66, x - 0.16 * up + 0.03 * Math.sin(up * 9)))),
  hind: { at: [-0.54, 0.945], z: 0.135, len: [0.285, 0.335, 0.305, 0.13], r: [[0.115, 0.195], [0.08, 0.115], [0.04, 0.058], [0.031, 0.037], [0.041, 0.048], [0.054, 0.068]], low: CB.leg, hoof: hex("#231f1d") },
  fore: { at: [0.42, 0.85], z: 0.12, len: [0.225, 0.31, 0.265, 0.13], r: [[0.097, 0.16], [0.074, 0.098], [0.039, 0.045], [0.03, 0.034], [0.041, 0.046], [0.054, 0.067]], low: CB.leg, hoof: hex("#231f1d") },
  neck: { at: [0.46, 1], long: 0.6, lie: 6, r: CARIBOU_NECK },
  head: [
    [-0.07, 0.005, 0.047, 0.054, 0.062, CB.coat],
    [0, 0.015, 0.082, 0.085, 0.095, CB.coat],
    [0.11, 0.005, 0.08, 0.078, 0.092, CB.face],
    [0.23, -0.01, 0.061, 0.061, 0.07, CB.face],
    [0.33, -0.018, 0.056, 0.051, 0.056, tone(CB.face, 0.85)],
    [0.4, -0.02, 0.051, 0.044, 0.044, CB.nose],
    [0.42, -0.02, 0.021, 0.019, 0.019, CB.nose],
  ],
  carry: { walk: [12, -36], run: [16, -24], look: [42, -20], graze: -68, stoop: 3 },
  walk: { stride: 1.1, lift: 0.12, seconds: 1.25 },
  run: { stride: 3.2, lift: 0.3, seconds: 0.5, rock: 5.5, rise: 0.08, bow: 8 },
  more(k) {
    for (const s of [1, -1])
      antler(
        k,
        s,
        [[0, 0.08, 0.04], [-0.1, 0.19, 0.11], [-0.25, 0.34, 0.22], [-0.34, 0.54, 0.32], [-0.32, 0.75, 0.37], [-0.19, 0.93, 0.36], [0, 1.03, 0.3], [0.12, 1.06, 0.25]],
        [
          // the shovel over its brow (one side's), the bez, the one behind, and the hand at the top
          [0.03, [0.95, 0.24, -0.12 * s], s > 0 ? 0.3 : 0.12],
          [0.05, [0.85, 0.5, -0.08 * s], s > 0 ? 0.24 : 0.1],
          [0.19, [0.7, 0.72, 0.35], 0.34],
          [0.27, [0.25, 0.95, 0.4], 0.17],
          [0.46, [-0.9, 0.35, 0.15], 0.13],
          [0.7, [0.1, 1, 0.1], 0.2],
          [0.8, [0.3, 1, 0.05], 0.22],
          [0.9, [0.5, 0.9, 0], 0.18],
        ],
        0.033,
        CB.horn,
      );
    ears(k, -0.045, 0.035, 0.06, 0.13, 0.034, CB.coat, 0.12);
    throat(k, CARIBOU_NECK, [-0.05, 0.93], [9, 28, 84][k.detail], 0.25, [0.052, 0.034, 0.021][k.detail], CB.pale, CB.pale, 0.1);
    tail(k, -0.78, 1.07, 0.14, 0.024, CB.pale, CB.pale, 0.2, 0.06);
  },
};

// ---- The ibex, 0.9 m at the shoulder: thickset on short strong legs, grey brown with dark legs, and long ridged horns in one curve.
const IX = { coat: hex("#7d7265"), dark: hex("#39322e"), under: hex("#a89e8f"), horn: hex("#5d5348") };
const IBEX: Build = {
  coat: IX.coat,
  under: IX.under,
  pale: [-0.5, -0.78],
  trunk: [
    [-0.56, 0.79, 0.03, 0.05, 0.07],
    [-0.52, 0.785, 0.115, 0.115, 0.15],
    [-0.39, 0.775, 0.165, 0.14, 0.2],
    [-0.18, 0.755, 0.177, 0.14, 0.225],
    [0.04, 0.745, 0.187, 0.145, 0.25],
    [0.24, 0.745, 0.182, 0.165, 0.262],
    [0.38, 0.75, 0.157, 0.165, 0.245],
    [0.5, 0.755, 0.1, 0.12, 0.165],
    [0.57, 0.755, 0.035, 0.045, 0.06],
  ],
  // a dark line down the back, and one low on the flank
  mark: (x, up, own) => mix(own, IX.dark, Math.max(0.7 * smooth(0.82, 0.97, up), 0.75 * smooth(-0.66, -0.5, up) * smooth(-0.2, -0.36, up) * smooth(-0.42, -0.25, x) * smooth(0.42, 0.25, x), 0.45 * smooth(0.3, 0.52, x))),
  hind: { at: [-0.37, 0.735], z: 0.105, len: [0.22, 0.255, 0.235, 0.11], r: [[0.09, 0.155], [0.063, 0.088], [0.035, 0.047], [0.027, 0.032], [0.034, 0.039], [0.039, 0.05]], low: IX.dark, hoof: hex("#201c1a") },
  fore: { at: [0.32, 0.66], z: 0.096, len: [0.175, 0.24, 0.2, 0.105], r: [[0.078, 0.128], [0.06, 0.077], [0.035, 0.039], [0.027, 0.031], [0.034, 0.038], [0.039, 0.049]], low: IX.dark, hoof: hex("#201c1a") },
  neck: { at: [0.36, 0.8], long: 0.42, lie: 26, r: [[-0.16, 0, 0.092, 0.1, 0.135], [0.15, 0, 0.102, 0.122, 0.155], [0.45, 0, 0.084, 0.1, 0.118], [0.75, 0, 0.069, 0.08, 0.09], [1, 0, 0.061, 0.07, 0.072]] },
  head: [
    [-0.06, 0.005, 0.04, 0.045, 0.05],
    [0, 0.014, 0.066, 0.07, 0.075],
    [0.085, 0.004, 0.063, 0.062, 0.075],
    [0.17, -0.012, 0.046, 0.045, 0.052, mix(IX.coat, IX.dark, 0.3)],
    [0.245, -0.018, 0.037, 0.034, 0.037, mix(IX.coat, IX.dark, 0.55)],
    [0.285, -0.02, 0.03, 0.026, 0.028, IX.dark],
    [0.296, -0.02, 0.013, 0.011, 0.011, IX.dark],
  ],
  carry: { walk: [38, -28], run: [30, -20], look: [62, -16], graze: -66, stoop: 4.5 },
  walk: { stride: 0.78, lift: 0.085, seconds: 1.05 },
  run: { stride: 2.3, lift: 0.26, seconds: 0.44, rock: 7, rise: 0.09, bow: 10 },
  more(k) {
    for (const s of [1, -1]) {
      // up from the brow, back over the shoulders and down, with knots along the front
      const at = (t: number) => k.H(0.04 - 0.31 * (1 - Math.cos(t * 2.75)), 0.055 + 0.34 * Math.sin(t * 2.75) * (1 - 0.12 * t), (0.032 + 0.13 * t) * s),
        n = 16;
      k.rod(Array.from({ length: n + 1 }, (_, i) => at(i / n)), Array.from({ length: n + 1 }, (_, i) => 0.037 * (1 - 0.88 * (i / n) ** 1.5) * (i % 2 && i < n - 2 ? 1.16 : 0.94)), (i) => tone(IX.horn, i % 2 ? 1.2 : 0.8));
    }
    ears(k, -0.035, 0.02, 0.05, 0.12, 0.024, IX.coat, 0.1);
    each([3, 5, 9][k.detail], (t) => k.lock(k.H(0.1 + 0.05 * t, -0.05, 0.03 * (k.R() - 0.5)), [-0.1, -1, 0], 0.13 + 0.05 * k.R(), [0.024, 0.02, 0.015][k.detail], soft(IX.dark, IX.dark, [0.3, -0.3, k.R() - 0.5]), 0.08));
    tail(k, -0.545, 0.86, 0.12, 0.017, IX.coat, IX.dark, 0.2, 0.05);
  },
};

// ---- The camel, 1.85 m at the shoulder and 2.1 at its one hump: long legs, a neck that dips and rises, wool on hump, throat and shoulder.
export const CM = { coat: hex("#97826b"), wool: hex("#5e4d3f"), under: hex("#a8957d"), leg: hex("#8a7763"), foot: hex("#5b4d42"), nose: hex("#7a6757") };
const CAMEL_NECK: Slice[] = [[-0.2, 0, 0.185, 0.22, 0.3], [0.1, 0, 0.162, 0.185, 0.25], [0.36, 0, 0.115, 0.13, 0.17], [0.7, 0, 0.082, 0.097, 0.11], [1, 0, 0.073, 0.084, 0.085]];
export const camel = (CM: Record<"coat" | "wool" | "under" | "leg" | "foot" | "nose", V3>, laden = false): Build => ({
  coat: CM.coat,
  under: CM.under,
  trunk: [
    [-1, 1.55, 0.05, 0.08, 0.1],
    [-0.94, 1.54, 0.17, 0.15, 0.2],
    [-0.74, 1.52, 0.24, 0.21, 0.25],
    [-0.46, 1.5, 0.28, 0.32, 0.29],
    [-0.16, 1.47, 0.32, 0.61, 0.38],
    [0.08, 1.46, 0.335, 0.6, 0.45],
    [0.36, 1.46, 0.31, 0.37, 0.47],
    [0.6, 1.47, 0.24, 0.29, 0.39],
    [0.8, 1.46, 0.12, 0.16, 0.21],
    [0.87, 1.45, 0.05, 0.07, 0.08],
  ],
  mark: (x, up, own) => mix(own, CM.wool, Math.max(0.9 * smooth(0.1, 0.62, up + 0.05 * Math.sin(x * 31)) * smooth(-0.5, -0.24, x) * smooth(0.34, 0.12, x), 0.6 * smooth(0.36, 0.66, x + 0.1 * up))),
  hind: { at: [-0.68, 1.42], z: 0.165, len: [0.44, 0.51, 0.45, 0.17], r: [[0.135, 0.225], [0.092, 0.13], [0.053, 0.072], [0.037, 0.043], [0.047, 0.054], [0.078, 0.108]], low: CM.leg, hoof: CM.foot },
  fore: { at: [0.52, 1.26], z: 0.17, len: [0.33, 0.49, 0.37, 0.17], r: [[0.115, 0.19], [0.092, 0.118], [0.062, 0.068], [0.039, 0.045], [0.049, 0.054], [0.08, 0.108]], low: CM.leg, hoof: CM.foot },
  neck: { at: [0.68, 1.42], long: 1.15, lie: -16, r: CAMEL_NECK },
  // wool down the underside of its neck
  nape: (s, up, own) => mix(own, CM.wool, Math.max(0.6 * smooth(0.3, 0, s), 0.7 * smooth(-0.1, -0.7, up) * smooth(1, 0.7, s))),
  head: [
    [-0.09, 0, 0.055, 0.068, 0.07],
    [0, 0.015, 0.094, 0.098, 0.1],
    [0.13, 0.01, 0.091, 0.083, 0.1],
    [0.27, -0.005, 0.066, 0.064, 0.076],
    [0.4, -0.012, 0.061, 0.056, 0.062, CM.nose],
    [0.48, -0.02, 0.057, 0.046, 0.052, CM.nose],
    [0.505, -0.02, 0.026, 0.021, 0.023, tone(CM.nose, 0.8)],
  ],
  carry: { walk: [58, -10], run: [36, -8], look: [76, -8], graze: -58, stoop: 2.5 },
  walk: { stride: 1.8, lift: 0.15, seconds: 1.75 },
  run: { stride: 4, lift: 0.36, seconds: 0.66, rock: 4, rise: 0.09, bow: 3 },
  more(k) {
    ears(k, -0.05, 0.075, 0.06, 0.1, 0.028, CM.wool, -0.3);
    // wool on the crown of its hump, along its throat, over its shoulders
    if (!laden) each([5, 14, 36][k.detail], (t) => k.lock(k.B(lerp(-0.2, 0.14, t), 2.025 - 1.6 * (lerp(-0.2, 0.14, t) + 0.04) ** 2, 0.16 * (k.R() - 0.5)), [-0.9, 0.15 - 0.5 * k.R(), 1.2 * (k.R() - 0.5)], 0.11 + 0.06 * k.R(), [0.055, 0.042, 0.032][k.detail], soft(tone(CM.wool, 0.9 + 0.2 * k.R()), CM.wool, [0, 1, 0]), 0.03, 0.5));
    throat(k, CAMEL_NECK, [0, 0.82], (laden ? [5, 13, 39] : [8, 28, 84])[k.detail], 0.23, (laden ? [0.07, 0.048, 0.03] : [0.055, 0.036, 0.022])[k.detail], CM.wool, mix(CM.coat, CM.wool, 0.75));
    each([2, 5, 10][k.detail], (t, i) => k.lock(k.H(0.09 * t - 0.05, 0.065, 0.1 * (((i * 0.618) % 1) - 0.5)), inHead(k, -1, 0.35, 0.8 * (k.R() - 0.5)), 0.08 + 0.03 * k.R(), [0.03, 0.026, 0.02][k.detail], soft(CM.wool, CM.wool, sub(k.H(0, 1), k.H(0, 0))), 0.01, 0.2));
    tail(k, -0.98, 1.62, 0.55, 0.024, CM.coat, CM.wool, 0.6, 0.12);
  },
});

export const FAR_BEASTS: Record<string, Build> = { stag: STAG, hind: HIND, caribou: CARIBOU, ibex: IBEX, camel: camel(CM) };
