// The shapes of the new lands, by the concept session (its stage/newlands.ts, 2026-12-25; recipes/four-lands.md says what is meant): how high the ground is at a place, and how high water stands there.
// Two of them go by the way: the sea and the canyon lie beside it. So a place is told by where along the way it lies and how far off it: `s` metres into the land (0 to LONG), `d` metres to its right (less than 0: left).
// Nothing within 7 m of the way is steep: it stays the way's own height, give or take a hand.
import { fbm, hash2, smooth, vnoise } from "../vista/common";
import { canyon, canyonOpen } from "./lands/canyon";
import { type LandOf, Dice, chosen, dayOf, timesOf } from "./lands/score";
import { flood } from "./lands/flood";
import { moor } from "./lands/moor";
import { type Laid, apart, laid, solid, stands } from "./leapstones";

export const LONG = 5000;
export interface At { x: number; z: number; base: number; s: number; d: number }
/** Where water stands (its height), or -1e9; and the height of the ground. */
export interface Spot { h: number; level: number }
export type NewShape = (p: At) => Spot;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t, c1 = (t: number) => Math.max(0, Math.min(1, t));
/** A line through points [at, value], straight between them. */
const line = (P: [number, number][], t: number) => { if (t <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (t < P[i][0]) return lerp(P[i - 1][1], P[i][1], (t - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); return P[P.length - 1][1]; };
/** How near a place along the way is to another: 1 there, 0 from `r` metres off, smooth. */
const by = (s: number, at: number, r0: number, r: number) => smooth(r, r0, Math.abs(s - at));

// ---- Sea cliffs, and on most days a fjord at one of their ends -------------------------------------------------------------------------------------------------------------------------
/** The coast of a day. Its sentence: A WHITE WALL OVER THE SEA, AND ONCE ONE STANDS AT ITS FOOT. The day's (metres in): how high it is, where the sea has cut a cleft into it and where one goes down to the sand, in which order; how far its bays lie apart
 * and how far its headlands stand out; and whether there is a fjord, at its end or its beginning. */
export interface Coast { seed: number; go: number; n: number; high: number; /** The way's own height against the sea's. */ sea: number; cleft: number; sand: [number, number]; isle: [number, number]; /** 1: at the end, -1: at the beginning, 0: none; and from which metre on, told as at the end. */ fjord: 1 | -1 | 0; from: number; hangs: [number, number][]; bays: [number, number, number]; way: [number, number][] }
export let COAST: Coast;
/** So far in a place lies as the fjord counts: it is told as the land's last stretch, and where it is the first, from the other end. (Without one: nowhere near.) */
export const fjordAt = (s: number) => (COAST.fjord > 0 ? s : COAST.fjord < 0 ? LONG - s : -1e6);
function layCoast(seed: number, go: number): Coast {
  const nth = timesOf(seed), D = new Dice(Math.imul(seed % 1e8, 5381) + go * 104729 + 41), kind = ((nth % 5) + 5) % 5, fjord = ([1, 0, -1, 1, -1] as const)[kind], first = [0, 1, 1, 1, 0][kind], high = D.from(50, 78), from = D.from(3760, 4120),
    lo = fjord < 0 ? LONG - from + 330 : 220, hi = fjord > 0 ? from - 330 : LONG - 220, down = high / D.from(0.098, 0.106), long = D.from(430, Math.min(980, hi - lo - 2 * down - 640)), spare = hi - lo - 2 * down - long - 520, before = D.from(0.1, 0.9) * spare,
    at = lo + before, sand0 = (first ? at : at + 520 + D.from(0, 0.8) * (spare - before)) + down, sand: [number, number] = [sand0, sand0 + long], cleft = first ? Math.min(hi - 260, sand[1] + down + 260 + D.from(0, 0.9) * Math.max(0, hi - 520 - sand[1] - down)) : Math.min(at + 260, sand0 - down - 260), way: [number, number][] = [[0, high]];
  for (let s = D.from(380, 700); s < LONG - 300; s += D.from(420, 760)) if ((s < sand0 - down - 180 || s > sand[1] + down + 180)) way.push([s, high + D.from(-7, 7)]);
  way.push([sand0 - down, high - 1], [sand0 + 20, 2.4], [sand[1] - 20, 2.4], [sand[1] + down, high - 1], [LONG, high]); way.sort((a, b) => a[0] - b[0]);
  return { seed, go, n: 1000 * D.whole(1, 9000), high, sea: -high, cleft, sand, isle: [(sand[0] + sand[1]) / 2 + D.from(-0.2, 0.2) * long, D.from(210, 370)], fjord, from, hangs: [0, 1, 2].map((i): [number, number] => [from + 290 + 320 * i + D.from(-55, 55), D.pick([D.from(140, 185), D.from(225, 280)])]), bays: [D.from(380, 600), D.from(84, 124), D.from(30, 85)], way };
}
const faultsCoast = (C: Coast): string[] => { const out: string[] = [], [a, b] = C.sand; if (C.cleft > a - 700 && C.cleft < b + 700) out.push("the cleft on the way down to the sand"); if (a < 700 || b > LONG - 700) out.push("the sand at the land's edge"); if (C.fjord && (Math.max(b + 500, C.cleft + 220) > (C.fjord > 0 ? C.from : 1e9) || Math.min(a - 500, C.cleft - 220) < (C.fjord < 0 ? LONG - C.from : -1e9))) out.push("no room for the fjord"); for (let i = 1; i < C.way.length; i++) if (Math.abs(C.way[i][1] - C.way[i - 1][1]) > 0.112 * (C.way[i][0] - C.way[i - 1][0])) { out.push("a steep way"); break; } return out; };
export const COASTLAND: LandOf<Coast> = { name: "Sea cliffs", lay: layCoast, faults: faultsCoast };
export function setCoast(seed: number, go?: number): number { if (COAST?.seed !== seed || (go !== undefined && COAST.go !== go)) COAST = go === undefined ? chosen(COASTLAND, seed).score : layCoast(seed, go); return COAST.go; }
/** How high the way goes over the sea. */
export const coastWay = (s: number) => line(COAST.way, s);
/** How far off the way the edge is, to the right. Bay and headland by turns, 380 to 600 m from one to the next: along the bay, half of the whole, the way goes 13 to 30 m from the edge, and from there one sees the white wall of the headland, which stands out by 90 to 200 m
 * (it swung out evenly: the way was near the edge for a moment only, and the wall, which this land is about, a thin line for three kilometres: 2026-12-29). */
export const coastEdge = (s: number) => { const C = COAST, t = s / C.bays[0] + 0.35 * (vnoise(s / 600, 1.5, 501 + C.n) - 0.5), k = Math.floor(t), bay = 0.5 - 0.5 * Math.cos((t - k) * 6.2832), out = C.bays[1] + C.bays[2] * hash2(k, 1, 502 + C.n), e = 13 + out * bay ** 3 + 9 * (vnoise(s / 47, 2.5, 503 + C.n) - 0.5) * smooth(0.05, 0.3, bay); return lerp(lerp(e, 165, by(s, COAST.cleft, 90, 260)), 19 + 12 * vnoise(s / 130, 3.5, 502 + C.n), smooth(C.from, C.from + 300, fjordAt(s))); };
/** The cleft's sides, from its bottom up. */
const CLEFT: [number, number][] = [[0, 1.8], [6.5, 2], [9.5, 10], [16, 10.4], [19, 19], [25, 19.4], [28, 29], [33, 29.5], [38, 62]];
/** Whether a place is down by the water: under the cliff, or on the flat the tide leaves. */
export const shoreAt = (s: number, d: number) => d > coastEdge(s) + 5 || (d > 7 && bayAt(s, d) > 0.3 && Math.hypot(s - COAST.isle[0], d - COAST.isle[1]) > 74);
/** How much of the bay is there where the tide goes out (0 to 1): its two ends swing out to sea in bends, and it narrows. (They depended on `s` alone: a shore as straight as a ruler, with a ridge of land on it, seen in a mark of the owner's, 2026-12-25.) */
export function bayAt(s: number, d: number) {
  const out = 0.28 * Math.max(0, d - 60), way = smooth(26, 150, d), a = out + way * (260 * (fbm(d / 300, 2.5, 611 + COAST.n, 2) - 0.5) + 60 * (vnoise(d / 62, 4.5, 612) - 0.5)), b = out + way * (260 * (fbm(d / 300, 7.5, 613 + COAST.n, 2) - 0.5) + 60 * (vnoise(d / 62, 9.5, 614) - 0.5));
  return smooth(COAST.sand[0] - 160, COAST.sand[0] + 60, s - a) * smooth(COAST.sand[1] + 160, COAST.sand[1] - 60, s + b);
}
/** Valleys that end high in the fjord's far wall, since the ice went deeper than they did: metres in, how high their floor is there (m over the sea). A fall comes out of each. */
const hangs = () => COAST.hangs;
/** It rises by and by where the fjord begins. */
const grown = (s: number) => smooth(COAST.from - 100, COAST.from + 700, s);
/** Its gullies and valleys lean, and wander as they go up: which of them a place belongs to, in metres in. */
const leaning = (s: number, o: number, x: number, z: number) => s + 90 * (vnoise(o / 190, s / 900, 601 + COAST.n) - 0.5) + 26 * (vnoise(x / 58, z / 58, 602) - 0.5);
/** (Told by the fjord's own metres, `fjordAt`.) The fjord's far wall, `o` metres from its shore: how high over the sea. Buttresses with gullies between, no two as wide or as deep; two ledges with green on them, now broad, now gone; a line of tops with saddles in it. */
export function farWall(s: number, o: number, x: number, z: number) {
  const at = leaning(s, o, x, z),
    cut = (wide: number, k: number) => 2 * Math.abs(vnoise(at / wide, 0.5 + o / 1400, k) - 0.5),
    back = 210 * (fbm(s / 560, 3.5, 607 + COAST.n, 2) - 0.42) + 46 * cut(330, 603) ** 0.7 * (0.4 + 5 * vnoise(s / 610, 1.5, 604 + COAST.n) ** 2) + 58 * cut(110, 605) * (0.25 + 1.5 * vnoise(s / 270, 2.5, 606 + COAST.n)) + 20 * cut(37, 618) * vnoise(s / 140, 9.5, 619 + COAST.n) + 9 * vnoise(at / 17, o / 60, 609),
    e = o - Math.max(0, back) + 14 * (vnoise(x / 23, z / 23, 610) - 0.5), T = 190 + 330 * smooth(0.3, 0.7, fbm(at / 470, o / 1500, 608, 3)) + 0.22 * Math.min(700, Math.max(0, e));
  if (e < 0) return Math.max(-11, 0.5 * e);
  const a = 0.27 + 0.22 * (vnoise(s / 240, 4.5, 611 + COAST.n) - 0.5), b = 0.63 + 0.24 * (vnoise(s / 310, 5.5, 612 + COAST.n) - 0.5), /* (under the mouth of a hanging valley no ledge: its water falls free) */ free = hangs().reduce((a, [q]) => Math.min(a, smooth(34, 95, Math.abs(at - q))), 1), w1 = 4 + 62 * free * smooth(0.42, 0.8, vnoise(s / 120, 6.5, 613 + COAST.n)), w2 = 4 + 80 * free * smooth(0.4, 0.8, vnoise(s / 160, 7.5, 614 + COAST.n)), foot = 0.05 + 0.09 * vnoise(s / 90, 8.5, 615 + COAST.n),
    share = line([[0, 0], [30, foot], [46, a], [46 + w1, a + 0.0011 * w1], [66 + w1, b], [66 + w1 + w2, b + 0.0012 * w2], [104 + w1 + w2, 0.9], [240 + w1 + w2, 1]], e);
  let h = T * share + 9 * (vnoise(x / 11, z / 11, 616) - 0.5) * smooth(0, 30, e);
  for (const [q, lip] of hangs()) { const f = at - q; if (Math.abs(f) < 190 && e > 34) h = Math.min(h, lip + 14 * (Math.abs(f) / 34) ** 2.4 + 0.2 * Math.max(0, e - 80) + 5 * (vnoise(x / 19, z / 19, 617) - 0.5)); }
  return Math.max(h, 0.5);
}
export const coast: NewShape = ({ x, z, base, s, d }) => {
  const sea = base + COAST.sea, f = fjordAt(s), F0 = COAST.from, W = coastWay(s), off = Math.abs(d), low = smooth(40, 6, W),
    rough = 5.5 * (vnoise(x / 17, z / 17, 503) - 0.5) + 2.4 * (vnoise(x / 6, z / 6, 504) - 0.5), bay = bayAt(s, d), e = d - coastEdge(s) + rough - 900 * smooth(0, 0.5, bay) * smooth(62, 30, d), fj = smooth(F0, F0 + 420, f);
  // the land's top: turf that swells, and rises inland; in the fjord a mountain stands behind it
  let h = W + smooth(7, 40, off) * (7 * (fbm(x / 170, z / 170, 505, 2) - 0.5) + 2.2 * (vnoise(x / 34, z / 34, 506) - 0.5)) + 0.05 * Math.min(300, Math.max(0, -d - 12)) * (1 - 0.6 * low);
  // (and it falls gently to its edge, 1 in 5: were it level, the rim would hide the sea from all but a few metres of the way. The artist's, with the sum to it: 2026-12-25)
  h -= 0.2 * Math.min(110, Math.max(0, d - 6)) * (1 - low);
  if (fj > 0) h += fj * 250 * smooth(26, 330, -d) * (0.55 + 0.9 * (1 - 2 * Math.abs(fbm(x / 260, z / 260, 507, 3) - 0.5)));
  // the cliff: down in some six metres, with a ledge where a soft bed has gone back; heaps at its foot, then flat rock with pools, then the sea
  const foot = 1.5 + 6 * vnoise(x / 26, z / 26, 508), top = h, ledge = top * (0.5 + 0.2 * vnoise(x / 90, z / 90, 509));
  if (e > -2 && top > foot + 3) h = e < 1.6 ? lerp(top, ledge, smooth(-2, 1.6, e)) : e < 6 ? lerp(ledge, foot, smooth(3.6, 6, e)) : h;
  const shelf = 0.5 - 1.4 * smooth(0.5, 0.75, vnoise(x / 13, z / 19, 510)) - 0.09 * Math.max(0, e - 26 - 34 * vnoise(s / 160, 5.5, 511 + COAST.n));
  if (e >= 6 || top <= foot + 3) { const under = lerp(foot, 0.7, smooth(6, 21, e)); h = e < 6 ? h : Math.max(-11, e < 21 ? under : shelf); }
  // needles that the sea has left standing
  if (e > 20 && low < 0.5 && f < F0 - 60) { const c = Math.floor(s / 190), q0 = 512 + COAST.n; for (let k = c - 1; k <= c + 1; k++) { if (hash2(k, 3, q0) > 0.62) continue; const ss = (k + 0.25 + 0.5 * hash2(k, 4, q0)) * 190, r = 6 + 9 * hash2(k, 6, q0); if (Math.abs(s - ss) - r + 0.8 * rough >= 5) continue; const dd = coastEdge(ss) + 42 + 150 * hash2(k, 5, q0), H = W * (0.45 + 0.6 * hash2(k, 7, q0)), q = Math.hypot(s - ss, (d - dd) * 1.15) - r + 0.8 * rough; if (q < 5) h = Math.max(h, q < 0 ? H + 1.5 * (vnoise(x / 5, z / 5, 513) - 0.5) : lerp(H * 0.9, 1, smooth(0, 5, q) ** 0.6)); } }
  // the cleft: the sea comes in; its round head lies some 18 m from the way; both its walls go up in steps on which houses can stand
  { const a = s - COAST.cleft - 9 * Math.sin(d / 38), w = 12 + 0.05 * Math.max(0, d - 60) + 22 * smooth(140, 215, d), q = (d < 70 ? Math.hypot(a, d - 70) : Math.abs(a)) - w; if (d > 12 && q < 40) { const g = q < 0 ? Math.max(-5, 1.8 + 2.2 * q) : line(CLEFT, q + 0.55 * rough + 3 * (vnoise(x / 30, z / 30, 520) - 0.5)); h = Math.min(h, g); } }
  // the bay where the sea goes out: a floor of wet sand, water in its hollows; an island one can walk to
  { const wide = bay; if (wide > 0) { const sand = 0.28 + 0.5 * (vnoise(x / 34, z / 15, 514) - 0.5) + 0.12 * (vnoise(x / 6, z / 3, 515) - 0.5), o = Math.hypot(s - COAST.isle[0], d - COAST.isle[1]) + 14 * (vnoise(x / 40, z / 40, 516) - 0.5), isle = 74 * smooth(82, 6, o) ** 0.85 * (1 + 0.12 * (vnoise(x / 9, z / 9, 521) - 0.5)) - 0.5, flat = Math.max(sand - 0.012 * Math.max(0, d - 560 - 300 * (fbm(s / 330, 4.5, 615, 2) - 0.5) - 70 * (vnoise(s / 70, 6.5, 616) - 0.5)), isle); if (d > 7) h = lerp(h, flat, wide * smooth(7, 34, d)); else h = lerp(h, W, wide * smooth(30, 8, off)); } }
  // the fjord's other wall, some 190 m away
  // (it begins in bends too, and rises out of the sea: it stood there at once, along a straight line)
  if (f > F0 - 420) { const o = d - coastEdge(s) - 190 - 60 * (vnoise(s / 300, 7.5, 517 + COAST.n) - 0.5), begins = f - 90 - 460 * (fbm(d / 360, 3.5, 617, 2) - 0.5); if (o > -20 && o < 2600 && grown(begins) > 0) { const ends = smooth(2500, 1500, o + 500 * (fbm(s / 420, 3.5, 524, 2) - 0.5)); h = Math.max(h, -11 + ends * grown(begins) * (11 + farWall(f, o, x, z)) - 11 * (1 - ends)); } }
  // the way itself
  h = lerp(h, W + 0.15 * (vnoise(x / 5, z / 5, 519) - 0.5), smooth(12, 6, off));
  return { h: sea + h, level: sea };
};
// (The great canyon has a file of its own, lands/canyon.ts: it is laid out anew each day.)
// (The misty moor and the flooded forest too: lands/moor.ts, lands/flood.ts.)
// ---- Cliff paths and floating islands, one land -----------------------------------------------------------------------------------------------------------------------------
/** Once it was one wall; its middle broke, and the pieces hang in the air. The way climbs along the wall, the drop to its right; where the wall ends, it goes over by six islands and seven bridges, two and a half kilometres of them (it was half that until 2026-12-25; the owner wanted them larger, no two alike, and awe-inspiring: docs/strata-floating-islands.md); and on along the wall where it begins again, the drop now to its left.
 *  Below: a wide valley of wooded hills, with cloud lying in it. Metres in; the rest in metres from the way's height at the land's edge. */
export const ALOFT = { wall: [420, 1290], back: [3740, 4560], floor: -330, water: -338, cloud: -205 } as const;
/** Clefts in the wall that the way crosses on planks: from, to (metres in). The ground is gone there. */
export let PLANKS: readonly (readonly [number, number])[];
export type IsleKind = "rock" | "meadow" | "orchard" | "lake" | "wood" | "ruin" | "ridge" | "great" | "gardens";
/** An island: where its middle is, how far it reaches (m), how high its top lies, what it is. Those on the way (`way`) have their middle on it, and their two ends just where the bridges want them. No island lies over another, or over a path. */
export interface Aloft { s: number; d: number; r: number; h: number; kind: IsleKind; way?: true }
/** The islands of a day (its sentence: FROM ISLAND TO ISLAND OVER A SEA OF CLOUD). First the way's own six, known by their number, whatever place they have today: a landing, a ridge, the great one, a temple's two halves, the hanging gardens. The landing is always the
 * first one comes to, and the halves lie side by side; the rest go in any order. Then those one only sees, from a needle to a table: higher and lower, near and far, to both sides, dealt anew each day, none over another. */
export let ISLES: readonly Aloft[];
/** The bridges, as one comes to them: from where to where along the way (m), and how much each hangs through in its middle. The last gap has stones as well. */
export let BRIDGES: readonly (readonly [number, number, number])[];
/** How high the way goes: up along the wall, on the islands, and (as a straight line, without its sag) on the bridges; and down. */
let HEIGHTS: [number, number][];
/** The day's own chance for all that goes by metres along the way; the river's swing. */
let AIRN = 0, SWING = 2400;
export interface Isles { seed: number; go: number; n: number; swing: number; /** The six in the order one comes to them. */ order: number[]; isles: Aloft[]; bridges: [number, number, number][]; planks: [number, number][]; heights: [number, number][] }
export let SKY: Isles;
function layIsles(seed: number, go: number): Isles {
  const nth = timesOf(seed), D = new Dice(Math.imul(seed % 1e8, 3571) + go * 104729 + 67), units = [[1], [2], [3, 4], [5]], order = [0]; let q = (((nth * 7) % 24) + 24) % 24; for (let left = 4; left; left--) { order.push(...units.splice(q % left, 1)[0]); q = Math.floor(q / left); }
  const [a, b] = [ALOFT.wall[1], ALOFT.back[0]], R = [D.from(34, 50), 0, 300, D.from(54, 72), D.from(56, 74), 350], KIND: IsleKind[] = ["rock", "ridge", "great", "ruin", "ruin", "gardens"], cleft = D.from(22, 26), last = D.from(106, 118),
    // (five bridges between them, the last gap, and the cleft between the temple's halves: what is left of the way is the ridge's)
    five = Array.from({ length: 5 }, () => D.from(40, 62)), span = five.reduce((p, v) => p + v, 0); R[1] = (b - a - last - cleft - span - 2 * (R[0] + R[2] + R[3] + R[4] + R[5])) / 2;
  const isles: Aloft[] = [], bridges: [number, number, number][] = [], heights: [number, number][] = [[-90, -RAISED], [1240, 62], [a, 62]]; let s = a, h = 62, k0 = -1, k5 = 0;
  for (const k of order) { const gap = k === 4 && k0 === 3 ? cleft : five[k5++], most = Math.min(6, 0.11 * gap); if (gap !== cleft) h = Math.max(62, Math.min(92, h + D.from(-0.45, 1) * most)); bridges.push([s, s + gap, gap === cleft ? 0.8 : 0.049 * gap]); s += gap; isles[k] = { s: s + R[k], d: 0, r: R[k], h, kind: KIND[k], way: true }; heights.push([s + 2, h], [s + 2 * R[k] - 2, h]); s += 2 * R[k]; k0 = k; }
  bridges.push([s, b, 0.043 * (b - s)]); heights.push([b, 80], [b + 50, 80], [5110, -RAISED]);
  // ---- those one only sees. The large ones first, for they find the least room
  const many = D.whole(16, 22), size = Array.from({ length: many }, (_, i) => (i < 3 ? D.from(98, 150) : i < 10 ? D.from(48, 94) : D.from(17, 38))), reach = (k: number, side: 1 | -1) => 1.45 * REACHES[k][side > 0 ? 0 : 1] + 34;
  for (const r of size) for (let t = 0; t < 60; t++) {
    const at = D.from(560, 4220), side: 1 | -1 = at < a + 40 ? 1 : at > b - 40 ? -1 : D.chance(0.5) ? 1 : -1, d = side * D.from(1.5 * r + 62, 1.5 * r + (r > 95 ? 520 : 400)), up = D.from(Math.max(-40, 1.1 * r - 130), 236), m = 1.5 * r;
    // (over no path, before no mountain, clear of the mountain in pieces, and none over another)
    if (Math.abs(d) > 700 || isles.some((o, k) => k < 6 ? Math.abs(at - o.s) < o.r + m + 24 && Math.abs(d) < reach(k, side) + m : Math.hypot(at - o.s, d - o.d) < 1.45 * (o.r + r) + 18) || (side > 0 && Math.abs(at - isles[2].s) < 360 + m) || (d < 0 && Math.hypot(at - CLOVEN[0], d - CLOVEN[1]) < 330 + m)) continue;
    isles.push({ s: at, d, r, h: up, kind: r < 40 ? D.pick(["rock", "rock", "wood", "meadow"] as const) : D.pick(r > 60 ? (["wood", "meadow", "lake", "orchard"] as const) : (["wood", "meadow", "wood"] as const)) }); break;
  }
  const p1 = D.from(640, 860), p2 = D.from(p1 + 150, 1130), p3 = D.from(3890, 3990), p4 = D.from(p3 + 170, 4290), plank = (p: number): [number, number] => [p, p + D.from(30, 44)];
  return { seed, go, n: 1000 * D.whole(1, 9000), swing: D.from(2150, 2700), order, isles, bridges, planks: [p1, p2, p3, p4].map(plank), heights };
}
/** Where the mountain stands that has come apart (../cloven.ts; metres in, metres to the right). */
export const CLOVEN = [2720, -830] as const;
const faultsIsles = (C: Isles): string[] => { const out: string[] = [], r = C.isles[1].r; if (r < 135 || r > 235) out.push("a ridge too short or too long"); if (C.isles.length < 20) out.push("few islands to see"); if (Math.abs(C.heights[C.heights.length - 4][1] - 80) > 11) out.push("the last gap goes up or down too far"); return out; };
export const ISLESLAND: LandOf<Isles> = { name: "Floating islands", lay: layIsles, faults: faultsIsles };
export function setIsles(seed: number, go?: number): number {
  if (SKY?.seed !== seed || (go !== undefined && SKY.go !== go)) SKY = go === undefined ? chosen(ISLESLAND, seed).score : layIsles(seed, go);
  (ISLES = SKY.isles), (BRIDGES = SKY.bridges), (PLANKS = SKY.planks), (HEIGHTS = SKY.heights), (AIRN = SKY.n), (SWING = SKY.swing), (SHARDS.length = 0); return SKY.go;
}
/** So much higher than the land round it lies this country (m), but at its two ends: the way climbs up to it along the wall, out of the cloud, and goes down again when it leaves. (The owner, 2026-12-26: one came down from the pass into a valley, "then in the
 * transition to floating islands they're above clouds. Would probably make more sense to show them climbing up for the entrance, then down for the exit.") */
export const RAISED = 112;
export const aloftWay = (s: number) => line(HEIGHTS, s);
/** The stones that hang free over the last gap, in the order one leaps them: how far along and to the side their middles are, how high their tops lie (as `aloftWay`), and how large they are (m from the middle). Between two of them 1.2 to 2.3 m of
 * air, now a hop, now a long leap with all one has (the owner, 2026-12-26: "the jump probably needs more effort put into it for a stronger leap, especially to cover longer distances during floating islands ... different jump strengths"); before a long
 * one a longer stone, to run up on; in the middle a large one, to wait for the last. (At 5 m nobody believed the leap.) */
export const STONES = (/** How long the gap is today, from edge to edge (m): on most days this land lies shorter than it is planned, and the stones do not (27 December's lay one in the other); and to which hand its right side is. */ long: number, hand: 1 | -1 = 1): { u: number; d: number; h: number; r: number }[] => {
  const [from, to] = BRIDGES[BRIDGES.length - 1], /* (how wide each gap is against the others: before each stone, and after the last) */ wide = [0.85, 1.05, 0.68, 1.22, 0.8, 1.12, 0.7, 1.18, 1.22, 0.74, 1.08, 0.66, 1.2, 0.9], AIR = 1.5,
    of = (n: number, /** by the stones as they are drawn, which are not round */ truly = false) => {
      const rest = n >> 1, w = (i: number) => AIR * (i === n ? 0.85 : wide[i % 14]), size = (i: number, m: number) => m * (i === rest ? 5.4 : 2.55 + 0.7 * hash2(i, 1, 681) + (w(i + 1) > 1.65 ? 0.9 : 0)), side = (i: number) => (i === rest ? 1.2 : 2.5 * Math.sin(1.15 * i + 0.4)),
        lay = (m: number) => {
          const R = Array.from({ length: n }, (_, i) => size(i, m)), U: number[] = [], row = (g: (i: number) => number, after: number) => { let u = 0; for (let i = 0; i < n; i++) { const e = i ? side(i) - side(i - 1) : 0, d = g(i); u += Math.sqrt(Math.max(0.1, d * d - e * e)); U[i] = u; } return u + after; };
          let end = row((i) => (i ? R[i - 1] : 0) + R[i] + w(i), R[n - 1] + w(n));
          if (truly) for (let k = 0; k < 4; k++) { const L = laid(U.map((u, i) => [u, hand * side(i), 0, R[i]])), way = (i: number, j: number, f: (q: Laid, ux: number, uz: number) => number) => { const x = U[j] - U[i], z = hand * (side(j) - side(i)), l = Math.hypot(x, z); return f(L[i], x / l, z / l); }, rim = (q: Laid, ux: number, uz: number) => solid(q, ux, uz, true);
            /* (from where they leap off to where they come down 1.4 m more than the air between two round stones would be, 2.4 to 3.2 m; and between the drawn ones, whose turf rolls down over the edge, a metre of air at least, or as much less, down to three quarters, as makes no leap longer than 3.5 m) */ end = row((i) => (i ? apart(way(i - 1, i, stands) + way(i, i - 1, stands), way(i - 1, i, rim) + way(i, i - 1, rim), w(i)) : apart(stands(L[0], -1, 0) - 0.68, rim(L[0], -1, 0), w(0))), apart(stands(L[n - 1], 1, 0) - 0.68, rim(L[n - 1], 1, 0), w(n))); }
          return { l: U.map((u, i) => { const s = from + (u * (to - from)) / long; return { u, d: side(i), h: aloftWay(s) - (i === rest ? 0.5 : 0.9 * hash2(i, 3, 681)), r: R[i] }; }), end };
        };
      // (the stones so much larger or smaller that the last leap is as long as the others)
      let lo = 0.4, hi = 2.5; for (let q = 0; q < (truly ? 14 : 30); q++) { const m = (lo + hi) / 2; if (lay(m).end > long) hi = m; else lo = m; }
      return { m: lo, l: lay(lo).l };
    };
  // (as many as need the least of that)
  let n = 1, best = of(1).m; for (let k = 2; k < 24; k++) { const m = of(k).m; if (Math.abs(Math.log(m / 1.05)) < Math.abs(Math.log(best / 1.05))) (n = k), (best = m); }
  return of(n, true).l;
};
/** How wide the shelf is on the side of the drop (m from the way): mostly a cart's width, here and there a green place where one can sit down; and wide pastures at both ends of the land. */
const shelfAt = (s: number) => 6.2 + 5 * vnoise(s / 19, 3.5, 638 + AIRN) + 34 * smooth(0.6, 0.86, vnoise(s / 118, 1.5, 621 + AIRN)) + 150 * smooth(470, 90, s) + 150 * smooth(4510, 4890, s);
/** From the rim down, as a share of the whole depth: the wall is upright for 200 m, with two broken ledges, and has a wooded slope of what has fallen at its foot. And from the foot of the upper wall up (m). A page that asks the land every 16 m must find it too: so no step is lower than 60 m. */
const FALL: [number, number][] = [[0, 0], [10, 0.27], [26, 0.31], [38, 0.62], [58, 0.67], [170, 0.92], [330, 1]], RISE: [number, number][] = [[0, 0], [14, 96], [30, 108], [46, 214], [88, 238], [106, 316], [230, 362], [520, 430]];
/** The river's middle (m to the right of the way): it comes out from under the first wall's drop, runs under the islands and on to the other side. */
export const aloftRiver = (s: number) => 380 - 800 * smooth(SWING - 900, SWING + 900, s) + 84 * Math.sin(s / 190 + SWING) + 34 * Math.sin(s / 77 + 1.7 * SWING);
/** How thick the wood stands in the valley and at the walls' feet (0 to 1). */
export const valleyWood = (x: number, z: number) => smooth(0.3, 0.5, 0.65 * vnoise(x / 170, z / 170, 623) + 0.35 * vnoise(x / 52, z / 52, 624));
/** The land below, and the walls. (The islands' tops: `isleTop`.) */
export const aloft: NewShape = ({ x, z, base, s, d }) => {
  const W = aloftWay(s), off = Math.abs(d), first = s < 2515, side = first ? d : -d, /* (more than 0: out over the drop) */ fray = 30 * (vnoise(x / 74, z / 74, 625) - 0.5) + 9 * (vnoise(x / 26, z / 26, 626) - 0.5), deepens = smooth(60, 560, s) * smooth(4940, 4440, s),
    // where the wall breaks off: its broken end runs away from the way, back and forth (more than 0: before the break)
    end = (first ? ALOFT.wall[1] - s : s - ALOFT.back[0]) + smooth(12, 90, off) * (110 * (vnoise(d / 150, first ? 2.5 : 8.5, 634 + AIRN) - 0.62) + 0.7 * fray), v0 = side - shelfAt(s),
    // clefts in the wall: those the way crosses on planks go right through the shelf and up into the wall; between them it stands out in buttresses, a hundred metres and more apart
    cleft = PLANKS.reduce((a, [p, q]) => { const m = (p + q) / 2, wide = (q - p) / 2, lean = 14 * (vnoise(side / 60, m, 635) - 0.5) * smooth(9, 40, off); return Math.max(a, wide + 4 * smooth(0, 50, side) - Math.abs(s - m - lean) - 0.3 * Math.max(0, -9 - side)); }, -99),
    gully = 46 * smooth(0.42, 0.95, 1 - 2 * Math.abs(vnoise(s / 190, first ? 0.5 : 7.5, 627 + AIRN) - 0.5)),
    // the valley: hills with wood on them that stand out of the cloud here and there, and the river between them
    run = d - aloftRiver(s), hills = ((90 + 210 * vnoise(x / 640, z / 640, 639)) * smooth(0.44, 0.74, fbm(x / 420, z / 420, 636, 2)) + 24 * (fbm(x / 130, z / 130, 630, 2) - 0.5)) * smooth(60, 260, Math.abs(run)), floor = lerp(W, ALOFT.floor + Math.max(-3, hills), deepens);
  // how far out from the rim: beside the way, beyond the wall's end, or into a cleft
  /* (buttresses lean on the wall and never stand free of it: that gave needles) */ let out = Math.max(v0 > 0 ? Math.max(0.3 * v0, v0 + 0.8 * fray * smooth(6, 40, v0) - gully * smooth(0, 50, v0)) : v0, -end); if (v0 > 0 && end < 0) out = Math.max(out, Math.hypot(v0, end)); out = Math.max(out, cleft * 1.1);
  let h: number;
  if (out > 0) h = lerp(W, floor, line(FALL, out)); else {
    // on the wall: the shelf, and the upper wall behind it, which ends 50 m before the break: a place to stand and see
    const tall = (0.66 + 0.7 * smooth(0.3, 0.72, fbm(x / 420, z / 420, 628, 2))) * smooth(330, 680, s) * smooth(4680, 4340, s), u = Math.min(-6.5 - 3.5 * vnoise(s / 27, 5.5, 640 + AIRN) - side, end - 52, -cleft + 6), /* (the ledges lie higher here and lower there) */ low = 0.72 + 0.6 * vnoise(s / 240, first ? 1.5 : 6.5, 643 + AIRN);
    h = W + (u <= 0 ? 0 : Math.max(0, line(RISE, Math.max(0, u + 0.7 * fray * smooth(5, 40, u) - gully * smooth(10, 80, u))) * tall * lerp(low, 1, smooth(40, 230, u)) + 7 * (fbm(x / 90, z / 90, 629, 2) - 0.5) * smooth(0, 60, u))); }
  // what fell when it broke: stumps of the old wall below the islands, a little aside, their broken heads out of the cloud
  if (s > 1200 && s < 3840) for (let k = 0; k < 6; k++) { const o = ISLES[k], /* (on the side where the river is not) */ sd = aloftRiver(o.s) > 0 ? -1 : 1, q = Math.hypot(s - o.s - (k % 2 ? 24 : -24), d - sd * (o.r + 74)) - (36 + 0.24 * o.r) + 0.7 * fray, H = -140 + 66 * hash2(k, 1, 631 + AIRN); if (q < 190) h = Math.max(h, q < 0 ? H + 26 * (vnoise(x / 46, z / 46, 632) - 0.5) : lerp(H, floor, line([[0, 0], [12, 0.5], [26, 0.56], [40, 0.82], [190, 1]], q))); }
  // the river, some 70 m wide, or it would be lost from up here; low banks beside it
  if (out > 60) h = Math.min(h, lerp(h, floor + 1.4 * Math.max(0, Math.abs(run) - 50), smooth(60, 110, out)));
  if (h < floor + 20) h = lerp(h, ALOFT.water - 7, smooth(52, 24, Math.abs(run) + 0.4 * fray) * smooth(0.96, 1, deepens));
  // the shelf itself: level across, and never a ditch toward the wall
  if (out <= 0 && (s < ALOFT.wall[1] || s > ALOFT.back[0])) h = lerp(h, W + 0.14 * (vnoise(x / 5, z / 5, 633) - 0.5), smooth(8.5, 5.5, off));
  return { h: base + RAISED + h, level: base + RAISED + ALOFT.water };
};
/** How far an island one only sees reaches toward an angle (0: on along the way). Each is a piece broken out of a wall, and no two alike: four to six sides of its own, some twice as long as wide, one or two bays, here and there a
 * cape. As large as `r` says, whatever its shape; but a lake keeps its round shore on the side where it runs out. (Till 2026-12-25 all twenty were nearly one oval; the owner: "different shapes and sizes so they're a bit less
 * cookie-cutter".) */
const SHARDS: ((a: number) => number)[] = [];
const isleEdge = (k: number, a: number) => (SHARDS[k] ??= shard(k))(a);
function shard(k: number) {
  const { r, kind } = ISLES[k], T = 2 * Math.PI, h = (i: number) => hash2(k, i, 681 + AIRN), n = 4 + Math.floor(2.99 * h(0)), long = Math.sqrt(1 + 1.25 * h(1)), lies = T * h(2),
    sides = Array.from({ length: n }, (_, i) => { const at = (T * (i + 0.7 * (h(10 + i) - 0.5))) / n, d = 0.74 + 0.5 * h(20 + i); return [Math.cos(at) / d, Math.sin(at) / d]; }),
    bays = Array.from({ length: r > 60 ? 2 : h(3) < 0.75 ? 1 : 0 }, (_, i) => [T * (h(4) + (i ? 0.3 + 0.4 * h(30) : 0)), (i ? 0.2 : 0.3) + 0.16 * h(31 + i), 0.24 + 0.2 * h(33 + i)]),
    cape = [T * h(5), h(6) < 0.6 ? 0.22 + 0.2 * h(7) : 0, 0.16 + 0.12 * h(8)],
    off = (a: number, b: number) => Math.abs(((((a - b) / T) % 1) + 1.5) % 1 - 0.5) * T,
    noise = (a: number, f: number, salt: number) => vnoise(Math.cos(a) * f + 9 * k + 5, Math.sin(a) * f + 4 + f, salt) - 0.5,
    round = (a: number) => 1 + 0.62 * (noise(a, 1.3, 641) + 0.08) + 0.16 * noise(a, 4, 642),
    piece = (a: number) => {
      const u = Math.cos(a - lies) / long, v = Math.sin(a - lies) * long;
      let g = 0;
      for (const [x, z] of sides) g += Math.max(0, u * x + v * z) ** 9;
      let e = 1 / g ** (1 / 9);
      for (const [b, deep, wide] of bays) e *= 1 - deep * Math.exp(-((off(a, b) / wide) ** 2));
      e *= 1 + cape[1] * Math.exp(-((off(a, cape[0]) / cape[2]) ** 2)) + 0.24 * noise(a, 1.3, 641) + 0.2 * noise(a, 4, 642) + (r > 45 ? 0.1 * noise(a, 11, 643) : 0);
      // (no tail longer than it can be thick)
      return e > 1.2 ? 1.2 + 0.36 * Math.tanh((e - 1.2) / 0.36) : e;
    },
    size = Math.sqrt(Array.from({ length: 360 }, (_, i) => piece((i / 360) * T) ** 2).reduce((p, q) => p + q, 0) / 360) / 0.96;
  return (a: number) => { const lake = kind === "lake" ? smooth(1.45, 0.95, off(a, T / 4)) : 0, e = piece(a) / size; return r * (e + (Math.max(e, round(a)) - e) * lake); };
}
/** Those on the way: how far they reach to its right and to its left (m). One walks along the edge: up there, in the middle of a meadow, it did not look like an island (the Vista lead, 2026-12-25). So one side is a
 * cliff's edge some steps from the path, with bites out of it that nearly come to one's feet, and the other as wide as what stands there needs it. */
const REACHES: [right: number, left: number][] = [[14, 18], [12, 34], [340, 15], [50, 18], [16, 46], [13, 215]];
const NEAR = 20, /** half of what is left for the bridge at both ends */ END = 5;
/** The edge to one side of the way (`side` 1: the right), `u` m on from the island's middle. */
function isleSide(k: number, u: number, side: 1 | -1) {
  const { r } = ISLES[k], W = REACHES[k][side > 0 ? 0 : 1], left = r - Math.abs(u), salt = 7 * k + side;
  if (left <= 0) return END;
  if (W > NEAR) { const t = Math.abs(u) / r; /* (the great ones have capes and bays) */ const bays = W > 150 ? 1 + 0.5 * (vnoise(u / 105 + 40, salt + 7.5, 655 + AIRN) - 0.5) - (k === 5 ? 0.5 * Math.exp(-(((u - 60) / 74) ** 2)) : 0) : 1; const wide = Math.min(1, 90 / W), e = W > 150 ? 1.75 : 2.6; return END + (W - END) * (1 - t ** e) ** (1 / e) * bays * (1 + 0.34 * wide ** 0.4 * (vnoise(u / 38 + 40, salt + 0.5, 641 + AIRN) - 0.5) + 0.16 * wide * (vnoise(u / 11 + 40, salt + 0.5, 642) - 0.5)); }
  const w = W + 6 * (vnoise(u / 21 + 40, salt + 0.5, 641 + AIRN) - 0.5) + 2.4 * (vnoise(u / 6 + 40, salt + 0.5, 642) - 0.5);
  // (the bites: one to some forty metres)
  let bite = 0; for (let i = -3; i <= 3; i++) { const m = i * 41 + 26 * (hash2(k, i + 9, 652 + AIRN) - 0.5), wide = 4 + 3.5 * hash2(k, i + 9, 653 + AIRN); if (Math.abs(m) < r - 18) bite = Math.max(bite, (0.5 + 0.5 * hash2(k, i + 9, 654)) * Math.exp(-(((u - m) / wide) ** 2))); }
  return END + (Math.max(5.6, w - bite * (w - 5.6)) - END) * smooth(0, 13, left);
}
/** An island's edge all round, as places from its middle on the way: so many metres on, so many to the right; and from where it is told best (each point of the edge is seen from there). */
export function isleOutline(k: number): { edge: [number, number][]; from: [number, number] } {
  const o = ISLES[k], N = 420;
  if (!o.way) return { edge: Array.from({ length: 720 }, (_, i) => (i / 720) * 2 * Math.PI).map((a): [number, number] => [isleEdge(k, a) * Math.cos(a), isleEdge(k, a) * Math.sin(a)]), from: [0, 0] };
  const at = Array.from({ length: N + 1 }, (_, i) => o.r * Math.sin((i / N - 0.5) * Math.PI)), [a, b] = REACHES[k];
  return { edge: [...at.map((u): [number, number] => [u, isleSide(k, u, 1)]), ...at.reverse().map((u): [number, number] => [u, -isleSide(k, u, -1)])], from: [0, (a - b) / 2] };
}
/** So many metres along an island's rim from where the way comes onto it, to one side: metres on from its middle, to the right, and by how much its face is turned from straight out toward straight on. */
export function onRim(k: number, side: 1 | -1, metres: number): { ds: number; dd: number; turn: number } {
  const r = ISLES[k].r, v = (u: number) => isleSide(k, u, side);
  let u = -r + 0.5, left = metres;
  while (left > 0 && u < r - 1) { const step = 0.25, l = Math.hypot(step, v(u + step) - v(u)); left -= l; u += step; }
  // (its line over the breadth of a house: the rim's small notches do not turn one)
  return { ds: u, dd: side * v(u), turn: -side * Math.atan((v(u + 4) - v(u - 4)) / 8) };
}
/** Where the ridge's watch tower stands (m on from the island's middle, m to the right of the way), and how high over the way. */
export const RIDGE = { watch: [-9, -25], high: 35 } as const;
/** On the great island (m on from its middle, m to the right of the way): the crag the castle stands on and how high its head is, the horn behind it, and its lake (how large, and how high its water lies over the way). */
export const GREAT = { crag: [88, 172], high: 106, horn: [70, 276], tall: 224, lake: [-160, 172, 46], shore: 19.6 } as const;
/** The steps that some islands rise in from the way: how high the ground is there, which step it is, and how far across it (0 to 1; its bank from 0.52 on). */
const STEP = 5.2;
export function stepsAt(k: number, ds: number, dd: number) {
  const up = ISLES[k].kind === "great" ? 21 * smooth(24, 108, dd + 34 * (vnoise(ds / 58 + 9, 1.5, 677 + AIRN) - 0.5) * smooth(14, 40, dd)) : 50 * smooth(14, 186, -dd + 30 * (vnoise(ds / 52 + 9, 1.5, 678 + AIRN) - 0.5) * smooth(14, 44, -dd)) * (0.72 + 0.5 * vnoise((ds + 500) / 120, 2.5, 659 + AIRN)), st = up / STEP, i = Math.floor(st);
  return { i, f: st - i, h: STEP * (i + smooth(0.52, 1, st - i)) };
}
/** The place on a step nearest to one asked for: a third of the way across its level part, where a house or somebody with a hoe can stand (m to the side of the way). */
export function onStep(k: number, ds: number, dd: number) {
  let best = dd, least = 1e9;
  for (let e = -14; e <= 14; e++) { const { f } = stepsAt(k, ds, dd + e), w = Math.abs(f - 0.24) * 40 + Math.abs(e); if (w < least) (least = w), (best = dd + e); }
  return best;
}
/** Streams that come down an island's steps, run over the way a hand deep and go out over the edge beyond (the owner, 2026-12-25: "where is the water coming from?"): where they cross the way, to which side they come from, how far off they begin. Level
 * water on every step, and between two steps a fall (what is seen of it is built: `burnfalls`). */
export const BURNS: Record<number, { at: number; from: 1 | -1; begin: number; half: number }> = { 2: { at: -164, from: 1, begin: 140, half: 3.4 }, 5: { at: -84, from: -1, begin: 176, half: 3 } };
/** The middle of an island's stream (m on), so far to the side it comes from. */
export const burnLine = (k: number, out: number) => BURNS[k].at + 9 * (vnoise(out / 24 + 30 * k, 3.5, 672 + AIRN) - 0.5) * smooth(0, 20, out);
/** What an island's stream is at a place: how far off its middle, how high its water lies over the way (or -1e9, where it falls from step to step), and how high the step is it comes over. */
export function burnAt(k: number, ds: number, dd: number) {
  const b = BURNS[k]; if (!b) return undefined;
  const out = dd * b.from; if (out > b.begin || out < -60) return undefined;
  const c = burnLine(k, Math.max(0, out)), off = Math.abs(ds - c); if (off > b.half + 8) return undefined;
  const st = stepsAt(k, c, Math.max(0, out) * b.from);
  return { off, half: b.half, h: st.h, level: st.f < 0.5 ? Math.min(STEP * st.i - 0.12, ISLES[k].kind === "great" ? GREAT.shore : 1e9) : -1e9 };
}
/** The great island's mountain: a horn, and before it a crag with a level head. (No round hill: from afar that was a beehive.) */
function mountain(ds: number, dd: number, x: number, z: number, inside: number) {
  // (beyond its foot there is none: half of the island's making went into reckoning that)
  if (Math.hypot(ds - GREAT.horn[0], dd - GREAT.horn[1]) > 246 && Math.hypot(ds - GREAT.crag[0], dd - GREAT.crag[1]) > 176) return 0;
  const ribs = (px: number, py: number, salt: number) => { const u = ds - px, v = dd - py, D = Math.hypot(u, v), a = Math.atan2(v, u); return { D, w: 1 + 0.62 * (vnoise(Math.cos(a) * 1.7 + 9, Math.sin(a) * 1.7 + 4, salt) - 0.5) + 0.3 * (vnoise(Math.cos(a) * 4.6 + 9, Math.sin(a) * 4.6 + 4, salt + 1) - 0.5) }; },
    crest = 1 - Math.abs(2 * vnoise(x / 47, z / 47, 660) - 1), rough = 0.6 * crest + 0.4 * (1 - Math.abs(2 * vnoise(x / 19, z / 19, 661) - 1)) - 0.5,
    H = ribs(...GREAT.horn, 662 + AIRN), t = H.D / (168 * H.w), horn = GREAT.tall * Math.max(0, 1 - t) ** 1.55 * (1 + 0.1 * smooth(0, 0.3, t)) + 66 * rough * smooth(0.05, 0.24, t) * smooth(1, 0.7, t),
    // (a second, lower tooth beside it)
    H2 = Math.hypot(ds - GREAT.horn[0] + 62, dd - GREAT.horn[1] - 8), tooth = 142 * Math.max(0, 1 - H2 / 96) ** 1.3,
    C = ribs(...GREAT.crag, 664 + AIRN), flank = 34 * smooth(150, 40, C.D) + 14 * rough * smooth(30, 60, C.D) * smooth(176, 140, C.D), wall = (GREAT.high - 34) * smooth(1.32, 0.86, C.D / (46 * C.w)),
    raw = Math.max(horn, tooth, flank + wall), bed = raw / 17, b = Math.floor(bed), h = lerp(raw, 17 * (b + smooth(0.25, 0.7, bed - b)), 0.42);
  return lerp(Math.min(22, h), C.D < 40 ? lerp(GREAT.high, h, smooth(31, 40, C.D)) : h, smooth(6, 46, inside));
}
/** The country an island's top is painted and planted as, where that is another than its own: the gardens are a quilt of fields in flower, step by step; on the great island fields beside the stream and dark green under the crag. */
export function isleLand(k: number, s: number, d: number, x: number, z: number): string | undefined {
  const o = ISLES[k], ds = s - o.s, dd = d - o.d;
  if (o.kind === "gardens" && dd < -20) {
    const { i } = stepsAt(k, ds, dd); if (i < 1) return;
    // (each step has a flower of its own, and here and there a field of another: wherever every field was another one it was a rag rug)
    const of = ["Lavender hills", "Mustard hills", "Lavender hills", "Poppy hills", "Green hills"], field = Math.floor((ds + 400 + 23 * i + 9 * (vnoise(dd / 14, i, 673) - 0.5)) / (70 + 50 * hash2(i, 7, 674))), r = hash2(i, field, 675);
    return r < 0.66 ? of[(i - 1) % 5] : r < 0.86 ? "Green hills" : of[(i + 1) % 5];
  }
  if (o.kind !== "great" || dd < 26) return;
  if (ds < -70 && dd < 112) { const { i } = stepsAt(k, ds, dd), r = hash2(i, Math.floor((ds + 400 + 19 * i) / 82), 676); return r < 0.3 ? "Green hills" : ["Mustard hills", "Lavender hills", "Mustard hills", "Poppy hills", "Green hills"][Math.min(4, i)]; }
  // (snow on the horn: seen from the meadow on)
  if (dd > 150 && Math.hypot(ds - GREAT.horn[0], dd - GREAT.horn[1]) < 90 && mountain(ds, dd, x, z, 99) > 128 + 22 * (vnoise(x / 26, z / 26, 679) - 0.5)) return "High peaks";
}
/** How high an island's top is there (as `aloft`'s heights: from the way's height at the land's edge), and where water stands on it, or -1e9. */
export function isleTop(k: number, s: number, d: number, x: number, z: number, /** How far in from its edge (m), and how far out from its middle (0 to 1 at the edge). */ inside: number, q: number): { h: number; level: number } {
  const o = ISLES[k], ds = s - o.s, dd = d - o.d, on = o.way ? smooth(22, 7, Math.abs(dd)) : 0, r = o.r; let h = 0, level = -1e9;
  const roll = (amp: number, wide: number) => amp * (fbm(x / wide + k, z / wide, 643, 2) - 0.42);
  if (o.kind === "rock") h = roll(0.22 * r, 0.8 * r) + 3 * Math.floor(2.4 * vnoise(x / 24, z / 24, 644));
  else if (o.kind === "meadow") h = roll(0.16 * r, 1.2 * r) + 0.07 * r * (1 - q * q);
  else if (o.kind === "orchard") { /* (on the side where there is room for it, behind the houses) */ const up = 0.15 * r * smooth(0.95, 0.15, o.way ? Math.hypot(ds - 0.6 * r, dd + 0.4 * r) / (0.4 * r) : Math.hypot(ds - 0.1 * r, dd - 0.45 * r) / (0.62 * r)); const st = up / 4.6, i = Math.floor(st); /* (each step 10 m and more deep, its bank 5 m: finer ones fray on a page that asks the land every 2 m) */ h = roll(0.05 * r, r) + 4.6 * (i + smooth(0.5, 1, st - i)); }
  else if (o.kind === "lake") { const m = Math.hypot(ds, (dd - 0.44 * r) * 1.15) / (0.42 * r) + 0.3 * (vnoise(x / 17, z / 17, 645) - 0.5); /* (in the lake and where it runs out, and not wherever the edge has crumbled) */ if (m < 1.3 || (dd > 0.5 * r && Math.abs(ds - 0.06 * r) < 8)) level = o.h - 0.5; h = roll(0.1 * r, r) + 1.2; h = lerp(h, -3.2, smooth(1.08, 0.72, m)); /* (its water goes over the edge, on the side away from the way) */ if (dd > 0.5 * r) h = lerp(h, -0.95, smooth(7, 3, Math.abs(ds - 0.06 * r))); }
  else if (o.kind === "ridge") {
    // a crest beside the way, broken into teeth, with the sky on its other side
    const teeth = 0.45 + 0.9 * vnoise((ds + 400) / 26, 3.5, 656 + AIRN); h = roll(3, 40) + (20 + 9 * vnoise((ds + 400) / 80, 1.5, 657 + AIRN)) * teeth * smooth(-6.5, -15, dd) * smooth(-32, -22, dd) * smooth(r - 6, r - 60, Math.abs(ds));
    // (levelled at its highest for a watch tower)
    h = lerp(RIDGE.high, h, smooth(3.6, 9.5, Math.hypot(ds - RIDGE.watch[0], dd - RIDGE.watch[1])));
  } else if (o.kind === "great") {
    // steps with a town on them by the way, a mountain with a castle behind it, a lake at the mountain's foot
    const [lx, ly, lr] = GREAT.lake, foot = stepsAt(k, ds, dd).h, m = Math.hypot(ds - lx, dd - ly) / lr + 0.26 * (vnoise(x / 19, z / 19, 645) - 0.5);
    h = foot + roll(2.2, 34) * smooth(16, 40, dd); if (dd > 44) h = Math.max(h, (mountain(ds, dd, x, z, inside) + 0.4 * foot) * smooth(44, 84, dd));
    // (level ground about the lake, so that its water has a shore)
    h = lerp(GREAT.shore + 1.3 + roll(1.5, 30), h, smooth(1.2, 1.7, m)); if (m < 1.2) level = o.h + GREAT.shore; h = lerp(h, GREAT.shore - 3.4, smooth(1.06, 0.74, m));
  } else if (o.kind === "gardens") h = stepsAt(k, ds, dd).h + roll(1.2, 30) * smooth(14, 30, -dd);
  else if (o.kind === "wood") h = roll(0.2 * r, 0.9 * r) + 0.13 * r * (1 - q * q);
  else h = roll(0.08 * r, r) + 0.05 * r * smooth(0.8, 0.3, q);
  // the edge has crumbled: it falls by a man's height or two over the last steps, but not where a bridge begins
  h -= (1.2 + 3.4 * vnoise(x / 12, z / 12, 646)) * smooth(7, 0, inside) * (1 - on);
  h = lerp(h, 0.12 * (vnoise(x / 5, z / 5, 647) - 0.5), on);
  // its stream: a bed a hand deep in level pools, a chute where it falls from one step to the next
  const burn = burnAt(k, ds, dd);
  if (burn && level < -1e8) {
    const wet = burn.level > -1e8, bed = wet ? burn.level - 0.3 : burn.h - 0.7;
    h = lerp(bed, h, smooth(burn.half - 0.6, burn.half + (Math.abs(dd) < 12 ? 2.4 : 4.6), burn.off)); if (wet && burn.off < burn.half + 1.6) level = o.h + burn.level;
  }
  return { h: o.h + h, level };
}
// ---- The pass ---------------------------------------------------------------------------------------------------------------------------------------------------------------
/** From one country over into the next (the owner, 2026-12-25: height only "if a route organically had to climb"; "Both" to a pass and a tunnel). One sees the gap from far off, goes up to it for two kilometres and a half, and then down
 * straight toward what one has just seen. Its sentence: UP OUT OF ONE COUNTRY, OVER THE SNOW, DOWN INTO THE NEXT. The day's: `top` and `over`: where the gap is (m in), or the first and the last of two, with a high basin between them; `gap`: how high they lie, `basin`:
 * how far that sinks between; `horns`: the mountains beside them (m in, m to the right, how high over the gap, how wide at the foot); `snow`: from so high over the gap on; `half`: half as wide as the gap is; `range`: how high the range goes on; `lakes`: beside the way up, in the
 * basin, and a large one to look down on (m in, m to the right, how wide, how far under the way beside it); `side`: to which side the land falls away behind it (1: the right). */
export const PASS_LONG = 4500;
export interface Pass { seed: number; go: number; n: number; top: number; over: number; gap: number; basin: number; horns: [number, number, number, number][]; snow: number; half: number; range: number; lakes: [number, number, number, number][]; side: 1 | -1; brook: 1 | -1; line: [number, number][] }
export let PASS: Pass;
function layPass(seed: number, go: number): Pass {
  // (it comes on two days of every four)
  const day = dayOf(seed), nth = 2 * Math.floor(day / 4) + ((((day % 4) + 4) % 4) & 1), D = new Dice(Math.imul(seed % 1e8, 4219) + go * 104729 + 53), two = nth % 2 === 0, gap = D.from(165, two ? 225 : 262), long = two ? D.from(420, 760) : 0, up = gap / D.from(0.076, 0.09), least = Math.max(1650, up + 90), most = PASS_LONG - 80 - gap / 0.124 - long,
    top = least + (most - least) * ((nth * 0.6180339 + D.from(0, 0.15)) % 1), over = top + long, basin = two ? D.from(14, 30) : 0, tall = D.chance(0.5) ? 1 : -1, side: 1 | -1 = two ? tall : tall > 0 ? -1 : 1, brook = D.chance(0.5) ? 1 : -1, horns: Pass["horns"] = [], one = (s: number, k: number, h0: number, h1: number) => { const H = D.from(h0, h1), R = H * D.from(2.1, 2.75); horns.push([s + D.from(-110, 110), k * (0.44 * R + D.from(60, 130)), H, R]); };
  // (the great lake lies on the side of the lower mountain at the last gap: the higher one could hide it all the way down)
  one(top, tall, 310, 430), one(two ? over : top, -tall, 210, 330); if (two) one(over, tall, 170, 280); if (D.chance(0.5)) one(top - D.from(620, 900), -tall, 130, 220);
  const lakes: Pass["lakes"] = []; if (D.chance(0.7)) lakes.push([top - D.from(560, 860), brook * D.from(170, 225), D.from(60, 100), D.from(7, 14)]); if (two) lakes.push([(top + over) / 2, D.pick([-1, 1]) * D.from(120, 165), D.from(52, 78), D.from(4, 8)]); /* (far enough on, and near enough to the way, that it lies in the picture as one comes down: at 640 to 900 m and 300 m to the side it stood 37 degrees off, outside it, 31 December and 5 January) */ lakes.push([Math.min(over + D.from(860, 1120), PASS_LONG - 560), side * D.from(185, 225), D.from(115, 150), D.from(34, 44)]);
  return { seed, go, n: 1000 * D.whole(1, 9000), top, over, gap, basin, horns, snow: D.from(60, 165), half: D.from(24, 36), range: D.from(105, 205), lakes, side, brook, line: [[0, 0], [top - 70, gap], ...(two ? [[top + 70, gap], [(top + over) / 2, gap - basin], [over - 70, gap]] as [number, number][] : []), [over + 60, gap], [Math.max(over + 60 + gap / 0.124, PASS_LONG - 60), 0]] };
}
/** How high the way lies there over the land it comes from and goes to: one in eleven up at most, one in eight down, and no corner in it. (It began 128 m under the land before it, and one fell into it as into a hole, 2026-12-26.) */
const passLine = (s: number) => line(PASS.line, s);
export const passWay = (s: number) => (passLine(s - 150) + passLine(s - 75) + passLine(s) + passLine(s + 75) + passLine(s + 150)) / 5;
const faultsPass = (C: Pass): string[] => { const out: string[] = [], l = C.line; for (let i = 1; i < l.length; i++) { const g = (l[i][1] - l[i - 1][1]) / (l[i][0] - l[i - 1][0]); if (g > 0.092 && l[i][0] < C.top || Math.abs(g) > 0.127) out.push("a steep way"); } if (l[l.length - 1][0] > PASS_LONG + 1) out.push("no room to come down"); return out; };
export const PASSLAND: LandOf<Pass> = { name: "High pass", lay: layPass, faults: faultsPass };
export function setPass(seed: number, go?: number): number { if (PASS?.seed !== seed || (go !== undefined && PASS.go !== go)) PASS = go === undefined ? chosen(PASSLAND, seed).score : layPass(seed, go); return PASS.go; }
/** Metres before the first gap (less than 0) or behind the last; 0 between. */
const fromGap = (s: number) => (s < PASS.top ? s - PASS.top : Math.max(0, s - PASS.over));
/** The mountains by themselves, over the gap (m; far below it where there are none), `s` metres into the land. */
export function passRock(s: number, d: number, x: number, z: number) {
  let h = -1e3; const u = fromGap(s), n = PASS.n;
  const crest = 1 - Math.abs(2 * vnoise(x / 74, z / 74, 690) - 1), rough = 0.8 * crest + 0.2 * (1 - Math.abs(2 * vnoise(x / 27, z / 27, 691) - 1)) - 0.5;
  PASS.horns.forEach(([ps, pd, H, R], k) => {
    const a0 = s - ps, b0 = d - pd, D = Math.hypot(a0, b0); if (D > 2.2 * R) return;
    // (ribs that run down from the top, each with its own length)
    const a = Math.atan2(b0, a0), w = 1 + 0.7 * (vnoise(Math.cos(a) * 1.8 + 9, Math.sin(a) * 1.8 + 4, 692 + 3 * k + n) - 0.5) + 0.34 * (vnoise(Math.cos(a) * 5 + 9, Math.sin(a) * 5 + 4, 693 + 3 * k + n) - 0.5), t = D / (R * w);
    if (t < 1) h = Math.max(h, (H + 190) * (1 - t) ** 1.36 - 190 + 74 * rough * smooth(0.03, 0.22, t) * smooth(1, 0.6, t));
  });
  // the range they stand in: lower, and on to both sides
  const off = Math.abs(d); if (off > 180) { const on = PASS.range + 190 * (fbm(d / 520 + 7, 2.5, 696 + n, 2) - 0.5) + 60 * rough * smooth(700, 300, Math.abs(u)), over = Math.abs(u + 90 * (vnoise(d / 260, 1.5, 697 + n) - 0.5)) + 60 * (fbm(x / 210, z / 210, 707, 2) - 0.5); h = Math.max(h, on - 0.52 * over - 420 * smooth(560, 180, off)); }
  return h;
}
export const pass: NewShape = ({ x, z, base, s, d }) => {
  const off = Math.abs(d), W = passWay(s), u = fromGap(s), side = d * PASS.side, down = smooth(20, 380, u) * smooth(PASS_LONG, PASS_LONG - 800, s), up = smooth(-60, -420, u) * smooth(-60, 620, s), roll = 13 * (fbm(x / 130, z / 130, 698, 2) - 0.5) + 1.1 * (vnoise(x / 11, z / 11, 699) - 0.5);
  // going up one is in a wide trough; going down the slope is to the left, and to the right the land falls away
  let h = W + up * (52 * smooth(24, 420, off) + 40 * smooth(400, 1200, off)) + down * (side < 0 ? 74 * smooth(16, 330, off) : -66 * smooth(6, 170, off) + 48 * smooth(480, 1100, off)) + roll * smooth(10, 70, off) + 88 * (fbm(x / 430, z / 430, 708, 3) - 0.46) * smooth(70, 420, off) * (0.35 + 0.65 * smooth(200, 700, Math.abs(u))) * (side > 0 ? 1 - 0.8 * smooth(40, 300, u) * smooth(620, 420, off) : 1); // (no hill between the way and the great lake: it was hardly ever seen)
  // a brook's bed beside the way on both sides, as water has cut it
  const bed = Math.abs(d - (u < 0 ? 64 * PASS.brook : -58 * PASS.side) - 24 * Math.sin(s / 94) - 9 * Math.sin(s / 31)); h -= 7 * smooth(26, 3, bed) * smooth(120, 460, Math.abs(u)) * smooth(-200, 200, s) * smooth(PASS_LONG, PASS_LONG - 900, s);
  // the mountains, and between them the gap
  const rock = PASS.gap + passRock(s, d, x, z), k = Math.min(1, Math.max(0, 0.5 + (rock - h) / 44)); h = lerp(h, lerp(h, rock, k) + 11 * k * (1 - k), smooth(PASS.half - 6, PASS.half + 74, off + 10 * (vnoise(s / 21, 3.5, 700 + PASS.n) - 0.5)));
  // rocks as large as houses that have come down from them
  { const C = 46, c = Math.floor(x / C), q = Math.floor(z / C), a = hash2(c, q, 701); if (a < 0.3 * smooth(1300, 200, Math.abs(u)) && off > 20) { const R = 3 + 6 * hash2(c, q, 702), o = Math.hypot(x - (c + 0.3 + 0.4 * hash2(c, q, 703)) * C, z - (q + 0.3 + 0.4 * hash2(c, q, 704)) * C) + 2.4 * (vnoise(x / 2.6, z / 2.6, 705) - 0.5); h += 0.8 * R * smooth(R, 0.55 * R, o); } }
  let level = -1e9;
  for (const [ls, ld, R, under] of PASS.lakes) {
    const o = Math.hypot(s - ls, (d - ld) * 1.25);
    // (as wide as it can be at most)
    if (o > 1.32 * R + 130) continue;
    const a = Math.atan2(d - ld, s - ls), r = R * (1 + 0.5 * (vnoise(Math.cos(a) * 1.5 + 9, Math.sin(a) * 1.5 + ls / 100, 709) - 0.5) + 0.12 * (vnoise(x / 13, z / 13, 710) - 0.5)), L = passWay(ls) - under;
    if (o > r + 130) continue;
    // (its shore comes down to it from all sides, steep toward the mountain; and it lies in the ground, not on it: whatever is lower beside it comes up to its rim)
    h = lerp(lerp(L - 5, L + 0.7, smooth(0.35 * r, r, o)), h > L + 0.7 ? h : L + 0.7 + 0.5 * (h - L - 0.7) * smooth(r + 40, r + 130, o), smooth(r, r + 110, o)); if (o < r + 26) level = L;
  }
  // (level at the gap, for what stands there)
  return { h: base + lerp(h, W, Math.max(smooth(14, 2.4, off), smooth(27, 21, off) * smooth(60, 34, Math.abs(u)))), level: level > -1e8 ? base + level : level };
};

/** To which side the land falls away right beside the way, `s` m into a country (1: the right; 0: to none): there one looks out, for it is what that land is about. (To the right as the way would lie unmirrored.) */
export function openSide(name: string, s: number): 1 | -1 | 0 {
  if (name === "Sea cliffs") return s > 150 && s < LONG - 150 && coastEdge(s) < 42 ? 1 : 0;
  if (name === "Great canyon") return canyonOpen(s);
  // (up to the pass one looks where one goes; behind it out over the land)
  if (name === "High pass") return s > PASS.over + 40 && s < PASS_LONG - 700 ? PASS.side : 0;
  if (name !== "Floating islands" || s < 430 || s > 4560) return 0;
  // (from some way before a bridge on already to where the next piece is open: one looks to one side of a bridge)
  const on = s + 45;
  if (on < ALOFT.wall[1]) return 1;
  const k = SKY.order.find((q) => on < ISLES[q].s + ISLES[q].r); if (k === undefined) return -1;
  const [right, left] = REACHES[k];
  return right <= NEAR && left <= NEAR ? 1 : right < left ? 1 : -1;
}
export const NEW: Record<string, NewShape> = { coast, canyon, moor, flood, aloft, pass };
void c1;

// (never without one, so that whoever asks on a day without these lands gets an answer and not an error)
setCoast(20261228);
setPass(20261228);
setIsles(20261228);
