// Cliff paths and floating islands as I first gave them to the lead (commit 4196f6c), for the viewer (scenes/four.ts) alone. What the world uses is in newlands.ts and in the speed session's islands.
import { fbm, hash2, smooth, vnoise } from "../../vista/common";
import type { NewShape } from "./newlands";
const lerp = (a: number, b: number, t: number) => a + (b - a) * t, c1 = (t: number) => Math.max(0, Math.min(1, t));
const line = (P: [number, number][], t: number) => { if (t <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (t < P[i][0]) return lerp(P[i - 1][1], P[i][1], (t - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); return P[P.length - 1][1]; };
// ---- Cliff paths and floating islands, one land -----------------------------------------------------------------------------------------------------------------------------
/** Once it was one wall; its middle broke, and the pieces hang in the air. The way climbs along the wall, the drop to its right; where the wall ends, it goes over by six islands and seven bridges; and on along the wall where it begins again, the drop now to its left.
 *  Below: a wide valley of wooded hills, with cloud lying in it. Metres in; the rest in metres from the way's height at the land's edge. */
export const ALOFT = { wall: [420, 1742], back: [3010, 4560], floor: -330, water: -338, cloud: -205 } as const;
/** Clefts in the wall that the way crosses on planks: from, to (metres in). The ground is gone there. */
export const PLANKS: readonly (readonly [number, number])[] = [[905, 941], [1392, 1446], [3392, 3440], [3946, 3978]];
export type IsleKind = "rock" | "meadow" | "orchard" | "lake" | "wood" | "ruin";
/** An island: where its middle is, how far it reaches (m), how high its top lies, what it is. Those on the way (`way`) have their middle on it, and their two ends just where the bridges want them. No island lies over another, or over a path. */
export interface Aloft { s: number; d: number; r: number; h: number; kind: IsleKind; way?: true }
export const ISLES: readonly Aloft[] = [
  { s: 1835, d: 0, r: 46, h: 66, kind: "rock", way: true }, { s: 1989, d: 0, r: 64, h: 72, kind: "meadow", way: true }, { s: 2229, d: 0, r: 118, h: 80, kind: "orchard", way: true },
  { s: 2505, d: 0, r: 96, h: 87, kind: "lake", way: true }, { s: 2723, d: 0, r: 70, h: 86, kind: "wood", way: true }, { s: 2901, d: 0, r: 52, h: 82, kind: "ruin", way: true },
  // and those one only sees: higher and lower, near and far, to both sides
  { s: 1560, d: 205, r: 44, h: 30, kind: "rock" }, { s: 1800, d: 178, r: 40, h: 150, kind: "wood" }, { s: 1935, d: -206, r: 62, h: 126, kind: "meadow" }, { s: 2030, d: 240, r: 84, h: 26, kind: "wood" }, { s: 2310, d: -290, r: 54, h: 188, kind: "rock" }, { s: 2330, d: 325, r: 104, h: 172, kind: "lake" },
  { s: 2640, d: 262, r: 72, h: -20, kind: "meadow" }, { s: 2790, d: -252, r: 88, h: 36, kind: "orchard" }, { s: 2660, d: -470, r: 48, h: 152, kind: "wood" }, { s: 3160, d: -230, r: 42, h: 128, kind: "rock" }, { s: 3420, d: -290, r: 66, h: 24, kind: "wood" },
];
/** The bridges: from where to where along the way (m), and how much each hangs through in its middle. */
export const BRIDGES: readonly (readonly [number, number, number])[] = [[1742, 1791, 2.2], [1879, 1927, 2.2], [2051, 2113, 3.2], [2345, 2411, 3.4], [2599, 2655, 2.8], [2791, 2851, 3], [2951, 3010, 3]];
/** How high the way goes: on the walls, on the islands, and (as a straight line, without its sag) on the bridges. */
export const aloftWay = (s: number) => line([[0, 0], [420, 6], [1690, 62], [1742, 62], ...ISLES.filter((o) => o.way).flatMap((o): [number, number][] => [[o.s - o.r + 2, o.h], [o.s + o.r - 2, o.h]]), [3010, 80], [3062, 80], [4560, 6], [5000, 0]], s);
/** How wide the shelf is on the side of the drop (m from the way): mostly a cart's width, here and there a green place where one can sit down; and wide pastures at both ends of the land. */
const shelfAt = (s: number) => 6.2 + 5 * vnoise(s / 19, 3.5, 638) + 34 * smooth(0.6, 0.86, vnoise(s / 118, 1.5, 621)) + 150 * smooth(470, 90, s) + 150 * smooth(4510, 4890, s);
/** From the rim down, as a share of the whole depth: the wall is upright for 200 m, with two broken ledges, and has a wooded slope of what has fallen at its foot. And from the foot of the upper wall up (m). A page that asks the land every 16 m must find it too: so no step is lower than 60 m. */
const FALL: [number, number][] = [[0, 0], [10, 0.27], [26, 0.31], [38, 0.62], [58, 0.67], [170, 0.92], [330, 1]], RISE: [number, number][] = [[0, 0], [14, 96], [30, 108], [46, 214], [88, 238], [106, 316], [230, 362], [520, 430]];
/** The river's middle (m to the right of the way): it comes out from under the first wall's drop, runs under the islands and on to the other side. */
export const aloftRiver = (s: number) => 380 - 800 * smooth(1500, 3300, s) + 84 * Math.sin(s / 190 + 1) + 34 * Math.sin(s / 77);
/** How thick the wood stands in the valley and at the walls' feet (0 to 1). */
export const valleyWood = (x: number, z: number) => smooth(0.3, 0.5, 0.65 * vnoise(x / 170, z / 170, 623) + 0.35 * vnoise(x / 52, z / 52, 624));
/** The land below, and the walls. (The islands' tops: `isleTop`.) */
export const aloft: NewShape = ({ x, z, base, s, d }) => {
  const W = aloftWay(s), off = Math.abs(d), first = s < 2376, side = first ? d : -d, /* (more than 0: out over the drop) */ fray = 30 * (vnoise(x / 74, z / 74, 625) - 0.5) + 9 * (vnoise(x / 26, z / 26, 626) - 0.5), deepens = smooth(60, 560, s) * smooth(4940, 4440, s),
    // where the wall breaks off: its broken end runs away from the way, back and forth (more than 0: before the break)
    end = (first ? ALOFT.wall[1] - s : s - ALOFT.back[0]) + smooth(12, 90, off) * (110 * (vnoise(d / 150, first ? 2.5 : 8.5, 634) - 0.62) + 0.7 * fray), v0 = side - shelfAt(s),
    // clefts in the wall: those the way crosses on planks go right through the shelf and up into the wall; between them it stands out in buttresses, a hundred metres and more apart
    cleft = PLANKS.reduce((a, [p, q]) => { const m = (p + q) / 2, wide = (q - p) / 2, lean = 14 * (vnoise(side / 60, m, 635) - 0.5) * smooth(9, 40, off); return Math.max(a, wide + 4 * smooth(0, 50, side) - Math.abs(s - m - lean) - 0.3 * Math.max(0, -9 - side)); }, -99),
    gully = 46 * smooth(0.42, 0.95, 1 - 2 * Math.abs(vnoise(s / 190, first ? 0.5 : 7.5, 627) - 0.5)),
    // the valley: hills with wood on them that stand out of the cloud here and there, and the river between them
    run = d - aloftRiver(s), hills = ((90 + 210 * vnoise(x / 640, z / 640, 639)) * smooth(0.44, 0.74, fbm(x / 420, z / 420, 636, 2)) + 24 * (fbm(x / 130, z / 130, 630, 2) - 0.5)) * smooth(60, 260, Math.abs(run)), floor = (ALOFT.floor + Math.max(-3, hills)) * deepens;
  // how far out from the rim: beside the way, beyond the wall's end, or into a cleft
  /* (buttresses lean on the wall and never stand free of it: that gave needles) */ let out = Math.max(v0 > 0 ? Math.max(0.3 * v0, v0 + 0.8 * fray * smooth(6, 40, v0) - gully * smooth(0, 50, v0)) : v0, -end); if (v0 > 0 && end < 0) out = Math.max(out, Math.hypot(v0, end)); out = Math.max(out, cleft * 1.1);
  let h: number;
  if (out > 0) h = lerp(W, floor, line(FALL, out)); else {
    // on the wall: the shelf, and the upper wall behind it, which ends 50 m before the break: a place to stand and see
    const tall = (0.66 + 0.7 * smooth(0.3, 0.72, fbm(x / 420, z / 420, 628, 2))) * smooth(330, 680, s) * smooth(4680, 4340, s), u = Math.min(-6.5 - 3.5 * vnoise(s / 27, 5.5, 640) - side, end - 52, -cleft + 6), /* (the ledges lie higher here and lower there) */ low = 0.72 + 0.6 * vnoise(s / 240, first ? 1.5 : 6.5, 643);
    h = W + (u <= 0 ? 0 : Math.max(0, line(RISE, Math.max(0, u + 0.7 * fray * smooth(5, 40, u) - gully * smooth(10, 80, u))) * tall * lerp(low, 1, smooth(40, 230, u)) + 7 * (fbm(x / 90, z / 90, 629, 2) - 0.5) * smooth(0, 60, u))); }
  // what fell when it broke: stumps of the old wall below the islands, a little aside, their broken heads out of the cloud
  if (s > 1650 && s < 3100) for (let k = 0; k < 6; k++) { const o = ISLES[k], /* (on the side where the river is not) */ sd = aloftRiver(o.s) > 0 ? -1 : 1, q = Math.hypot(s - o.s - (k % 2 ? 24 : -24), d - sd * (o.r + 74)) - (36 + 0.24 * o.r) + 0.7 * fray, H = -140 + 66 * hash2(k, 1, 631); if (q < 190) h = Math.max(h, q < 0 ? H + 26 * (vnoise(x / 46, z / 46, 632) - 0.5) : lerp(H, floor, line([[0, 0], [12, 0.5], [26, 0.56], [40, 0.82], [190, 1]], q))); }
  // the river, some 70 m wide, or it would be lost from up here; low banks beside it
  if (out > 60) h = Math.min(h, lerp(h, floor + 1.4 * Math.max(0, Math.abs(run) - 50), smooth(60, 110, out)));
  if (h < floor + 20) h = lerp(h, ALOFT.water - 7, smooth(52, 24, Math.abs(run) + 0.4 * fray) * smooth(0.96, 1, deepens));
  // the shelf itself: level across, and never a ditch toward the wall
  if (out <= 0 && (s < ALOFT.wall[1] || s > ALOFT.back[0])) h = lerp(h, W + 0.14 * (vnoise(x / 5, z / 5, 633) - 0.5), smooth(8.5, 5.5, off));
  return { h: base + h, level: base + ALOFT.water };
};
/** How far an island reaches toward an angle (0: on along the way): its two ends on the way are where the bridges want them, for the rest it is no circle. */
export const isleEdge = (k: number, a: number) => { const o = ISLES[k], f = o.way ? Math.sin(a) ** 2 : 1; return o.r * (1 + f * (0.62 * (vnoise(Math.cos(a) * 1.3 + 9 * k + 5, Math.sin(a) * 1.3 + 4, 641) - 0.42) + 0.16 * (vnoise(Math.cos(a) * 4 + 5 * k + 9, Math.sin(a) * 4 + 9, 642) - 0.5))); };
/** Which island a place belongs to, and how far out on it (0 its middle, 1 its edge); or none. */
export function isleOf(s: number, d: number): { k: number; q: number } | undefined {
  for (let k = 0; k < ISLES.length; k++) { const o = ISLES[k], ds = s - o.s, dd = d - o.d, far = Math.hypot(ds, dd); if (far > o.r * 1.6) continue; const q = far / isleEdge(k, Math.atan2(dd, ds)); if (q < 1) return { k, q }; }
  return undefined;
}
/** How high an island's top is there (as `aloft`'s heights: from the way's height at the land's edge), and where water stands on it, or -1e9. */
export function isleTop(k: number, s: number, d: number, x: number, z: number): { h: number; level: number } {
  const o = ISLES[k], ds = s - o.s, dd = d - o.d, a = Math.atan2(dd, ds), q = Math.hypot(ds, dd) / isleEdge(k, a), on = o.way ? smooth(22, 7, Math.abs(dd)) : 0, r = o.r; let h = 0, level = -1e9;
  const roll = (amp: number, wide: number) => amp * (fbm(x / wide + k, z / wide, 643, 2) - 0.42);
  if (o.kind === "rock") h = roll(0.22 * r, 0.8 * r) + 3 * Math.floor(2.4 * vnoise(x / 24, z / 24, 644));
  else if (o.kind === "meadow") h = roll(0.16 * r, 1.2 * r) + 0.07 * r * (1 - q * q);
  else if (o.kind === "orchard") { const up = 0.15 * r * smooth(0.95, 0.15, Math.hypot(ds - 0.1 * r, dd - 0.45 * r) / (0.62 * r)); const st = up / 4.6, i = Math.floor(st); /* (each step 10 m and more deep, its bank 5 m: finer ones fray on a page that asks the land every 2 m) */ h = roll(0.05 * r, r) + 4.6 * (i + smooth(0.5, 1, st - i)); }
  else if (o.kind === "lake") { const m = Math.hypot(ds, (dd - 0.44 * r) * 1.15) / (0.42 * r) + 0.3 * (vnoise(x / 17, z / 17, 645) - 0.5); level = o.h - 0.5; h = roll(0.1 * r, r) + 1.2; h = lerp(h, -3.2, smooth(1.08, 0.72, m)); /* (its water goes over the edge, on the side away from the way) */ if (dd > 0.5 * r) h = lerp(h, -0.95, smooth(7, 3, Math.abs(ds - 0.06 * r))); }
  else if (o.kind === "wood") h = roll(0.2 * r, 0.9 * r) + 0.13 * r * (1 - q * q);
  else h = roll(0.08 * r, r) + 0.05 * r * smooth(0.8, 0.3, q);
  // the edge has crumbled: it falls by a man's height or two over the last steps, but not where a bridge begins
  h -= (1.2 + 3.4 * vnoise(x / 12, z / 12, 646)) * smooth(0.9, 1, q) * (1 - on);
  return { h: o.h + lerp(h, 0.12 * (vnoise(x / 5, z / 5, 647) - 0.5), on), level };
}
/** How far the rock hangs down (m under its top) at a place `q` out from an island's middle (1: its edge), toward the angle `a`. Four outlines, so that no two in a row are alike: a slab with a few uneven tongues; a keel, deepest at one end; two masses, one much deeper; a tall block, broken off slantwise. */
export const isleRoot = (k: number, q: number, a: number) => {
  const o = ISLES[k], kind = o.r < 56 ? 3 : k % 3, c = Math.cos(a - k), t = Math.sin(a - k), n = vnoise(Math.cos(a) * 2 + k * 7 + 20, Math.sin(a) * 2 + 20, 649), m = vnoise(q * c * 2.6 + k * 5 + 30, q * t * 2.6 + 30, 650), p = Math.max(0, 1 - q), r = o.r;
  const deep = kind === 0 ? 0.42 * smooth(0, 0.16, p) + 0.95 * smooth(0.5, 0.74, m) * smooth(0.05, 0.3, p) : kind === 1 ? (0.25 + 1.15 * smooth(-0.9, 0.8, q * c)) * smooth(1, 0.35, Math.abs(q * t) * 1.5) * smooth(0, 0.3, p) + 0.12 * smooth(0, 0.1, p)
    : kind === 2 ? 0.36 * smooth(0, 0.14, p) + 1.25 * smooth(0.52, 0.2, Math.hypot(q * c - 0.42, q * t)) + 0.7 * smooth(0.44, 0.18, Math.hypot(q * c + 0.5, q * t + 0.1)) : (2 + 0.5 * q * c) * smooth(0, 0.42, p) * (0.8 + 0.2 * smooth(0.3, 0.8, p));
  return 5 + 0.05 * r * n + r * deep * (0.82 + 0.36 * n);
};
