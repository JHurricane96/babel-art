// The shapes of the new lands, by the concept session (its stage/newlands.ts, 2026-12-25; recipes/four-lands.md says what is meant): how high the ground is at a place, and how high water stands there.
// Two of them go by the way: the sea and the canyon lie beside it. So a place is told by where along the way it lies and how far off it: `s` metres into the land (0 to LONG), `d` metres to its right (less than 0: left).
// Nothing within 7 m of the way is steep: it stays the way's own height, give or take a hand.
import { fbm, hash2, smooth, vnoise } from "../vista/common";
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

// ---- Sea cliffs, with the fjord as its last stretch -------------------------------------------------------------------------------------------------------------------------
/** What lies where along it (m). */
export const COAST = { cleft: 1500, beach: 2350, sand: [2900, 3700], isle: [3300, 330], fjord: [4000, 5000], sea: -62 } as const;
/** How high the way goes over the sea. */
/* (such lists are made once: the land is asked at millions of places) */ const COASTWAY: [number, number][] = [[0, 62], [900, 70], [1500, 58], [2100, 66], [2350, 60], [2920, 2.4], [3680, 2.4], [4250, 54], [5000, 62]];
export const coastWay = (s: number) => line(COASTWAY, s);
/** How far off the way the edge is, to the right. Bay and headland by turns, some 430 m from one to the next: in the bay the way goes 13 m from the edge, and from there one sees the white wall of the headland, which stands out by 90 to 150 m. */
export const coastEdge = (s: number) => { const t = s / 430 + 0.35 * (vnoise(s / 600, 1.5, 501) - 0.5), k = Math.floor(t), bay = 0.5 - 0.5 * Math.cos((t - k) * 6.2832), out = 90 + 60 * hash2(k, 1, 502), e = 14 + out * bay ** 1.5 + 9 * (vnoise(s / 47, 2.5, 503) - 0.5) * smooth(0.05, 0.3, bay); return lerp(lerp(e, 165, by(s, COAST.cleft, 90, 260)), 19 + 12 * vnoise(s / 130, 3.5, 502), smooth(COAST.fjord[0], COAST.fjord[0] + 300, s)); };
/** The cleft's sides, from its bottom up. */
const CLEFT: [number, number][] = [[0, 1.8], [6.5, 2], [9.5, 10], [16, 10.4], [19, 19], [25, 19.4], [28, 29], [33, 29.5], [38, 62]];
/** Whether a place is down by the water: under the cliff, or on the flat the tide leaves. */
export const shoreAt = (s: number, d: number) => d > coastEdge(s) + 5 || (d > 7 && bayAt(s, d) > 0.3 && Math.hypot(s - COAST.isle[0], d - COAST.isle[1]) > 74);
/** How much of the bay is there where the tide goes out (0 to 1): its two ends swing out to sea in bends, and it narrows. (They depended on `s` alone: a shore as straight as a ruler, with a ridge of land on it, seen in a mark of the owner's, 2026-12-25.) */
export function bayAt(s: number, d: number) {
  const out = 0.28 * Math.max(0, d - 60), way = smooth(26, 150, d), a = out + way * (260 * (fbm(d / 300, 2.5, 611, 2) - 0.5) + 60 * (vnoise(d / 62, 4.5, 612) - 0.5)), b = out + way * (260 * (fbm(d / 300, 7.5, 613, 2) - 0.5) + 60 * (vnoise(d / 62, 9.5, 614) - 0.5));
  return smooth(COAST.sand[0] - 160, COAST.sand[0] + 60, s - a) * smooth(COAST.sand[1] + 160, COAST.sand[1] - 60, s + b);
}
/** Valleys that end high in the fjord's far wall, since the ice went deeper than they did: metres in, how high their floor is there (m over the sea). A fall comes out of each. */
export const HANGS: readonly (readonly [number, number])[] = [[4290, 236], [4655, 158], [4930, 262]];
/** It rises by and by where the fjord begins. */
const grown = (s: number) => smooth(COAST.fjord[0] - 100, COAST.fjord[0] + 700, s);
/** Its gullies and valleys lean, and wander as they go up: which of them a place belongs to, in metres in. */
const leaning = (s: number, o: number, x: number, z: number) => s + 90 * (vnoise(o / 190, s / 900, 601) - 0.5) + 26 * (vnoise(x / 58, z / 58, 602) - 0.5);
/** The fjord's far wall, `o` metres from its shore: how high over the sea. Buttresses with gullies between, no two as wide or as deep; two ledges with green on them, now broad, now gone; a line of tops with saddles in it. */
export function farWall(s: number, o: number, x: number, z: number) {
  const at = leaning(s, o, x, z),
    cut = (wide: number, k: number) => 2 * Math.abs(vnoise(at / wide, 0.5 + o / 1400, k) - 0.5),
    back = 210 * (fbm(s / 560, 3.5, 607, 2) - 0.42) + 46 * cut(330, 603) ** 0.7 * (0.4 + 5 * vnoise(s / 610, 1.5, 604) ** 2) + 58 * cut(110, 605) * (0.25 + 1.5 * vnoise(s / 270, 2.5, 606)) + 20 * cut(37, 618) * vnoise(s / 140, 9.5, 619) + 9 * vnoise(at / 17, o / 60, 609),
    e = o - Math.max(0, back) + 14 * (vnoise(x / 23, z / 23, 610) - 0.5), T = 190 + 330 * smooth(0.3, 0.7, fbm(at / 470, o / 1500, 608, 3)) + 0.22 * Math.min(700, Math.max(0, e));
  if (e < 0) return Math.max(-11, 0.5 * e);
  const a = 0.27 + 0.22 * (vnoise(s / 240, 4.5, 611) - 0.5), b = 0.63 + 0.24 * (vnoise(s / 310, 5.5, 612) - 0.5), /* (under the mouth of a hanging valley no ledge: its water falls free) */ free = HANGS.reduce((a, [q]) => Math.min(a, smooth(34, 95, Math.abs(at - q))), 1), w1 = 4 + 62 * free * smooth(0.42, 0.8, vnoise(s / 120, 6.5, 613)), w2 = 4 + 80 * free * smooth(0.4, 0.8, vnoise(s / 160, 7.5, 614)), foot = 0.05 + 0.09 * vnoise(s / 90, 8.5, 615),
    share = line([[0, 0], [30, foot], [46, a], [46 + w1, a + 0.0011 * w1], [66 + w1, b], [66 + w1 + w2, b + 0.0012 * w2], [104 + w1 + w2, 0.9], [240 + w1 + w2, 1]], e);
  let h = T * share + 9 * (vnoise(x / 11, z / 11, 616) - 0.5) * smooth(0, 30, e);
  for (const [q, lip] of HANGS) { const f = at - q; if (Math.abs(f) < 190 && e > 34) h = Math.min(h, lip + 14 * (Math.abs(f) / 34) ** 2.4 + 0.2 * Math.max(0, e - 80) + 5 * (vnoise(x / 19, z / 19, 617) - 0.5)); }
  return Math.max(h, 0.5);
}
/** Where the water of a hanging valley goes over: metres in, metres to the right, how high over the sea; `world` says where such a place lies. (Along the valley's own middle, from the shore up, till the wall gives way to its floor.) */
export function hangLip(k: number, world: (s: number, d: number) => [number, number]): { s: number; d: number; h: number } | undefined {
  const [q, lip] = HANGS[k];
  for (let o = 20; o < 420; o += 3) {
    let s0 = q, off = 1e9; for (let s = q - 90; s <= q + 90; s += 3) { const [x, z] = world(s, coastEdge(s) + 190 + o), f = Math.abs(leaning(s, o, x, z) - q); if (f < off) (off = f), (s0 = s); }
    const d = coastEdge(s0) + 190 + 60 * (vnoise(s0 / 300, 7.5, 517) - 0.5) + o, [x, z] = world(s0, d), h = farWall(s0, o, x, z); if (h > lip - 7) return { s: s0, d, h: -11 + (11 + h) * grown(s0) };
  }
  return undefined;
}
export const coast: NewShape = ({ x, z, base, s, d }) => {
  const sea = base + COAST.sea, W = coastWay(s), off = Math.abs(d), low = smooth(40, 6, W),
    rough = 5.5 * (vnoise(x / 17, z / 17, 503) - 0.5) + 2.4 * (vnoise(x / 6, z / 6, 504) - 0.5), bay = bayAt(s, d), e = d - coastEdge(s) + rough - 900 * smooth(0, 0.5, bay) * smooth(62, 30, d), fj = smooth(COAST.fjord[0], COAST.fjord[0] + 420, s);
  // the land's top: turf that swells, and rises inland; in the fjord a mountain stands behind it
  let h = W + smooth(7, 40, off) * (7 * (fbm(x / 170, z / 170, 505, 2) - 0.5) + 2.2 * (vnoise(x / 34, z / 34, 506) - 0.5)) + 0.05 * Math.min(300, Math.max(0, -d - 12)) * (1 - 0.6 * low);
  // (and it falls gently to its edge, 1 in 5: were it level, the rim would hide the sea from all but a few metres of the way. The artist's, with the sum to it: 2026-12-25)
  h -= 0.2 * Math.min(110, Math.max(0, d - 6)) * (1 - low);
  if (fj > 0) h += fj * 250 * smooth(26, 330, -d) * (0.55 + 0.9 * (1 - 2 * Math.abs(fbm(x / 260, z / 260, 507, 3) - 0.5)));
  // the cliff: down in some six metres, with a ledge where a soft bed has gone back; heaps at its foot, then flat rock with pools, then the sea
  const foot = 1.5 + 6 * vnoise(x / 26, z / 26, 508), top = h, ledge = top * (0.5 + 0.2 * vnoise(x / 90, z / 90, 509));
  if (e > -2 && top > foot + 3) h = e < 1.6 ? lerp(top, ledge, smooth(-2, 1.6, e)) : e < 6 ? lerp(ledge, foot, smooth(3.6, 6, e)) : h;
  const shelf = 0.5 - 1.4 * smooth(0.5, 0.75, vnoise(x / 13, z / 19, 510)) - 0.09 * Math.max(0, e - 26 - 34 * vnoise(s / 160, 5.5, 511));
  if (e >= 6 || top <= foot + 3) { const under = lerp(foot, 0.7, smooth(6, 21, e)); h = e < 6 ? h : Math.max(-11, e < 21 ? under : shelf); }
  // needles that the sea has left standing
  if (e > 20 && low < 0.5 && s < COAST.fjord[0] - 60) { const c = Math.floor(s / 190); for (let k = c - 1; k <= c + 1; k++) { if (hash2(k, 3, 512) > 0.62) continue; const ss = (k + 0.25 + 0.5 * hash2(k, 4, 512)) * 190, r = 6 + 9 * hash2(k, 6, 512); if (Math.abs(s - ss) - r + 0.8 * rough >= 5) continue; const dd = coastEdge(ss) + 42 + 150 * hash2(k, 5, 512), H = W * (0.45 + 0.6 * hash2(k, 7, 512)), q = Math.hypot(s - ss, (d - dd) * 1.15) - r + 0.8 * rough; if (q < 5) h = Math.max(h, q < 0 ? H + 1.5 * (vnoise(x / 5, z / 5, 513) - 0.5) : lerp(H * 0.9, 1, smooth(0, 5, q) ** 0.6)); } }
  // the cleft: the sea comes in; its round head lies some 18 m from the way; both its walls go up in steps on which houses can stand
  { const a = s - COAST.cleft - 9 * Math.sin(d / 38), w = 12 + 0.05 * Math.max(0, d - 60) + 22 * smooth(140, 215, d), q = (d < 70 ? Math.hypot(a, d - 70) : Math.abs(a)) - w; if (d > 12 && q < 40) { const g = q < 0 ? Math.max(-5, 1.8 + 2.2 * q) : line(CLEFT, q + 0.55 * rough + 3 * (vnoise(x / 30, z / 30, 520) - 0.5)); h = Math.min(h, g); } }
  // the bay where the sea goes out: a floor of wet sand, water in its hollows; an island one can walk to
  { const f = bay; if (f > 0) { const sand = 0.28 + 0.5 * (vnoise(x / 34, z / 15, 514) - 0.5) + 0.12 * (vnoise(x / 6, z / 3, 515) - 0.5), o = Math.hypot(s - COAST.isle[0], d - COAST.isle[1]) + 14 * (vnoise(x / 40, z / 40, 516) - 0.5), isle = 74 * smooth(82, 6, o) ** 0.85 * (1 + 0.12 * (vnoise(x / 9, z / 9, 521) - 0.5)) - 0.5, flat = Math.max(sand - 0.012 * Math.max(0, d - 560 - 300 * (fbm(s / 330, 4.5, 615, 2) - 0.5) - 70 * (vnoise(s / 70, 6.5, 616) - 0.5)), isle); if (d > 7) h = lerp(h, flat, f * smooth(7, 34, d)); else h = lerp(h, W, f * smooth(30, 8, off)); } }
  // the fjord's other wall, some 190 m away
  // (it begins in bends too, and rises out of the sea: it stood there at once, along a straight line)
  if (s > COAST.fjord[0] - 420) { const o = d - coastEdge(s) - 190 - 60 * (vnoise(s / 300, 7.5, 517) - 0.5), begins = s - 90 - 460 * (fbm(d / 360, 3.5, 617, 2) - 0.5); if (o > -20 && o < 2600 && grown(begins) > 0) { const ends = smooth(2500, 1500, o + 500 * (fbm(s / 420, 3.5, 524, 2) - 0.5)); h = Math.max(h, -11 + ends * grown(begins) * (11 + farWall(s, o, x, z)) - 11 * (1 - ends)); } }
  // the way itself
  h = lerp(h, W + 0.15 * (vnoise(x / 5, z / 5, 519) - 0.5), smooth(12, 6, off));
  return { h: sea + h, level: sea };
};
// ---- Great canyon ---------------------------------------------------------------------------------------------------------------------------------------------------------
/** The way starts and ends on the rim; between, it goes down to a broad bench in the wall, along it, and up again. */
export const CANYON = { bench: -118, river: -330, down: [1330, 2420], up: [3350, 4500], spring: 3240, town: 2950, /** A long narrow piece of the plain left standing beside the rim: metres in to its middle, how thick it is (half), how wide the gap to it is, and how far before and after its middle a rope bridge hangs over that gap: over one, along its top, back over the other. (There was one bridge, out and back: a dead end, which the owner finds dull, 2026-12-25. Both bridges lie where the rim runs close by the way, `rimAt` under 20 m: further out the way's bends move the metres so much that the second one's end was not level.) */ lookout: [1034, 21, 38, 42], /** Where the bones of the great beast lie in the wall: that wall stands upright. */ bones: 2760 } as const;
const DOWNUP: [number, number][] = [[0, 0], [CANYON.down[0], 0], [CANYON.down[1], CANYON.bench], [CANYON.up[0], CANYON.bench], [CANYON.up[1], 0], [LONG, 0]];
export const canyonWay = (s: number) => line(DOWNUP, s);
/** The wall in steps, from the rim down: [metres out from the rim, height]. Hard beds stand upright, soft ones slope. */
const STEPS: [number, number][] = [[0, 0], [5, -34], [22, -44], [27, -76], [52, -92], [58, -118], [104, -122], [110, -168], [150, -190], [157, -236], [214, -262], [221, -306], [262, -330]];
/** How far the rim lies to the right of the way: on the rim close by; on the bench it is behind us, to the left. */
export const rimAt = (s: number) => { const t = s / 520 + 0.3 * (vnoise(s / 700, 1.5, 531) - 0.5), k = Math.floor(t), bay = 0.5 - 0.5 * Math.cos((t - k) * 6.2832), on = 15 + (60 + 70 * hash2(k, 1, 532)) * bay ** 1.6; return lerp(on, -84, smooth(CANYON.down[0], CANYON.down[0] + 420, s) * smooth(CANYON.up[1], CANYON.up[1] - 420, s)); };
/** How wide the canyon is there, and where in it (metres to the right of the way) its river runs. */
const wideAt = (s: number) => 560 + 160 * (vnoise(s / 900, 3.5, 535) - 0.5);
const riverIn = (s: number, rim: number, wide: number) => rim + wide / 2 + 58 * Math.sin(s / 190 + 0.6) + 26 * Math.sin(s / 77);
export const riverAt = (s: number) => riverIn(s, rimAt(s), wideAt(s));
/** Dry beds that come over the plain, cross the way in a shallow dip and go over the edge in a notch: metres in. */
export const DRY: readonly number[] = [430, 4760];
// (Standing stones on the plain are models, not land: the land is told every 16 m from some 300 m on, and there a stone 15 m across was a wedge. What is made of land is 60 m across or lies low.)
const bedAt = (s: number, d: number) => { let k = 0; for (const q of DRY) k = Math.max(k, smooth(8.5 + 3 * vnoise(d / 30, q, 545), 2.5, Math.abs(s - q - 0.35 * d - 15 * Math.sin(d / 41) - 6 * Math.sin(d / 15)))); return k; };
/** What lies on the plain beside the way: ledges of bare rock, a hand to a man high, that run in long bent lines; the dry beds. */
function rimLand(s: number, d: number, x: number, z: number) {
  const off = smooth(9, 40, Math.abs(d)); let h = 0;
  if (d < 40) { const f = 5.5 * fbm(x / 170, z / 120, 546, 2) + 0.14 * vnoise(x / 13, z / 13, 547), i = Math.floor(f); h += 2.3 * (i + smooth(0.9, 0.98, f - i) - 2.7) * off * smooth(40, 14, d); }
  h -= bedAt(s, d) * (0.5 + 1.5 * off);
  return h;
}
// ---- The spring: a bay in the wall beside the way, where it is still level. Water breaks out of the wall 40 m up, falls into a pool, and runs down over five garden steps, under the way, over the edge and to the river.
/** In metres from the bay's middle along the way (`ds`) and to the right of the way (`d`, all of it less than 0); heights as the canyon's. `steps`: where each bank begins (d) and how high the garden over it lies. */
export const SPRING = { half: 118, back: -122, top: -99.6, mouth: -59, pool: [6, -104, 17, 9], steps: [[-17, -115.2], [-37, -111.6], [-57, -107.8], [-76, -103.8], [-93, -99.6]], /** Good level places: a house, a second, palms. */ house: [-34, -43], hut: [40, -68], palms: [[-52, -44], [-47, -50], [-20, -86], [58, -62], [30, -30], [-70, -64]],
  /** The rock over the mouth, a model: it hangs over the ledge the water comes out on, which makes a hollow of it. Its middle, and how long (along the way), high and deep it is (m). */ brow: { at: [6, -127], size: [38, 13, 13], foot: -47 } } as const;
/** Where the water runs: metres from the bay's middle along the way, for a place `d` to the right of the way. */
export const springRun = (d: number) => 6 + 13 * Math.sin((d + 104) / 21) * smooth(-104, -84, d);
/** How far inside the bay a place is (m; less than 0: outside, in the rock). */
const bayIn = (ds: number, d: number, x: number, z: number) => { const E = Math.hypot(ds / SPRING.half, Math.min(0, d + 6) / (SPRING.back + 6)), a = Math.atan2(-d, ds); return (1 - E) * 112 + 15 * (vnoise(a * 2.6 + 3, 1.5, 651) - 0.5) * smooth(-10, -40, d) + 3 * (vnoise(x / 8, z / 8, 652) - 0.5); };
/** The bay: how high it is there and where its water stands, and how much of the wall it takes the place of (0 to 1). */
function springBay(s: number, d: number, x: number, z: number, wall: number): { h: number; level: number } | undefined {
  const ds = s - CANYON.spring; if (Math.abs(ds) > 150 || d > 24 || d < -150) return undefined;
  const m = d > -6 ? (Math.abs(ds) < SPRING.half ? 99 : -99) : bayIn(ds, d, x, z), bend = d + 5 * Math.sin(ds / 31) * smooth(-8, -20, d); let g: number = CANYON.bench, under: number = CANYON.bench;
  for (const [q, top] of SPRING.steps) { const k = smooth(q + 2.4, q - 2.4, bend); if (k > 0.5) under = top; g = lerp(g, top, k); }
  // the garden steps lean a hand's breadth toward the water, and rise to rubble at the foot of the wall
  g += 0.25 * (vnoise(x / 9, z / 9, 653) - 0.5) + 5 * smooth(13, 1, m) * vnoise(x / 11, z / 11, 654) * smooth(-14, -26, d);
  // the wall: upright, but for the ledge on which the water comes out
  const lip = smooth(17, 11, Math.abs(ds - 6) + 2 * (vnoise(ds / 3, d / 3, 655) - 0.5)) * (d < -80 ? 1 : 0), up = lerp(wall, g, smooth(0, 6, m)), ledge = m < -4 ? lerp(wall, SPRING.mouth, smooth(-14, -9, m)) : lerp(SPRING.mouth, g, smooth(3, 8, m));
  let h = lerp(up, ledge, lip), level = -1e9;
  const [ps, pd, a, b] = SPRING.pool, q = Math.hypot((ds - ps) / a, (d - pd) / b) + 0.14 * (vnoise(x / 4, z / 4, 656) - 0.5), across = Math.abs(ds - springRun(d));
  if (q < 1.35 && d < -90) { h = lerp(h, SPRING.top - 2.2, smooth(1.08, 0.8, q)); level = SPRING.top - 0.35; }
  else if (d > pd && d < 24 && across < 9) {
    // (on the banks themselves lies no water of the land's: drawn from cell to cell it hung there like washing. What runs down them is built, canyon.ts, `canyonfalls`)
    const steep = SPRING.steps.some(([q]) => Math.abs(bend - q) < 4.6);
    h -= (steep ? 0.5 : 1.15) * smooth(4.2, 2.4, across); if (across < 5 && !steep) level = under - 0.4;
  }
  return { h, level };
}
/** How green it is there (0 to 1): the gardens, most of all along the water and round the pool; bare again at the foot of the wall and beside the way. */
export function springGreen(s: number, d: number, x: number, z: number): number {
  const ds = s - CANYON.spring; if (Math.abs(ds) > 130 || d > 22 || d < -130) return 0;
  const m = d > -6 ? 40 : bayIn(ds, d, x, z), across = Math.abs(ds - springRun(d)); return Math.max(smooth(4, 14, m) * smooth(-13, -19, d) * smooth(0.22, 0.4, vnoise(x / 15, z / 15, 657) + 0.25 * smooth(60, 10, across)), smooth(11, 4, across) * smooth(22, 14, d) * 0.9);
}
/** The water's whole way, from the pool to the river: [metres in, metres to the right, height], every 2 m. Where two of them lie more than a metre apart in height it falls. `land`: how high the land is there (`canyon`'s own h, from the way's height at the land's edge). */
export function springWater(land: (s: number, d: number) => number): [number, number, number][] {
  const out: [number, number, number][] = [], s0 = CANYON.spring; let h = SPRING.top - 0.35; const end = riverAt(s0) - 16; for (let d = SPRING.pool[1] + 8; d < end; d += 2) { const s = s0 + springRun(Math.min(d, 24)) + 0.06 * Math.max(0, d - 24); h = Math.min(h, land(s, d) + 0.6); out.push([s, d, h]); } return out;
}
/** The way crosses that water on planks: from, to (metres in). */
export const SPRINGPLANKS: readonly [number, number] = [CANYON.spring + springRun(0) - 5.5, CANYON.spring + springRun(0) + 5.5];
// ---- The long overhang in the far wall, for dwellings. Seen from the path that goes down in the near wall, 380 to 560 m away and 30 to 70 m under the eye, from about 1870 to 2230 m in.
/** Its middle (metres in), half its length, and from the far rim inward (`q`, m): where its back wall stands, where the upper floor ends, how far the roof comes over, where the lower floor ends and the drop begins; how high the two floors and the roof lie, and how much room is over the lower floor at the brow. */
export const OVERHANG = { s: 2290, half: 130, back: 30, upto: 50, brow: 67, edge: 82, floor: -104, upper: -97.5, clear: 24, roof: -43 } as const;
const overRim = rimAt(OVERHANG.s) + wideAt(OVERHANG.s), overBend = (ds: number) => 20 * Math.cos((Math.min(170, Math.abs(ds)) / 170) * 1.5708) + 9 * (vnoise(ds / 45 + 40, 0.5, 667) - 0.5);
/** Where a place in it lies: `ds` metres along from its middle, `q` metres in from the rim: [metres in, metres to the right of the way]. The wall bends in there, like an open hand. */
export const overhangAt = (ds: number, q: number): [number, number] => [OVERHANG.s + ds, overRim + overBend(ds) - q];
const OVERWALL: [number, number][] = [[0, 14], [5, -20], [17, -30], [23, -44], [24.5, -52], [OVERHANG.back, OVERHANG.upper], [OVERHANG.upto - 2, OVERHANG.upper], [OVERHANG.upto + 2, OVERHANG.floor], [OVERHANG.edge, OVERHANG.floor], [OVERHANG.edge + 7, -158], [126, -176], [133, -222], [190, -248], [197, -292], [238, -316]];
/** The roof is no land but a model: a rock 260 m long, 44 m deep and 25 to 40 m thick, that sits on the wall and hangs over the floor; at 48 m a pier of it comes down to the floor. How high its top and its underside lie at a place, or nothing where there is none. Its ends come down to the floor; its brow is broken, not straight. */
export function overhangRoof(ds: number, q: number): { top: number; under: number } | undefined {
  const c = 1 - (ds / OVERHANG.half) ** 2; if (c <= 0) return undefined;
  /* (highest to one side, and parted by a pier of rock: an even bow with a row of houses in it looked like a mouth with teeth) */ const k = Math.sqrt(c) * (0.8 - 0.42 * (ds / OVERHANG.half)) ** 0.7, pier = smooth(11, 6, Math.abs(ds - 48) + 4 * (vnoise(q / 7, 3.5, 668) - 0.5)), front = OVERHANG.brow - 20 * (1 - Math.min(1, k)) + 5 * pier + 8 * (vnoise(ds / 19 + 40, 1.5, 661) - 0.5) + 3 * (vnoise(ds / 5 + 40, 2.5, 662) - 0.5); if (q > front || q < 22) return undefined;
  const u = (q - 22) / (front - 22), under = OVERHANG.floor - 1 + (1 - pier) * (1 + (6.5 + (OVERHANG.clear - 6.5) * k) * lerp(1, Math.min(1, k), 0.6) * (0.55 + 0.45 * smooth(0.2, 0.8, u)) * (0.8 + 0.4 * vnoise(ds / 24 + 40, q / 14, 663))), top = OVERHANG.roof - 5 * smooth(0.12, 0, u) - 6 * smooth(0.8, 1, Math.abs(ds / OVERHANG.half)) - 13 * u ** 1.6 + 3 * (vnoise(ds / 21 + 40, q / 9, 664) - 0.5);
  return { top: lerp(Math.max(top, under + 5), under + 3, smooth(0.86, 1, u)), under };
}
/** Where dwellings can stand: metres along, metres in, how wide, how high, and on what height. Round ones are towers. The back row stands on the upper floor and looks over the front one. */
export const DWELLINGS: readonly { ds: number; q: number; w: number; h: number; up: number; round?: true }[] = [
  ...[[-96, 6, 4], [-85, 9, 6], [-72, 8, 9], [-61, 10, 7], [-47, 9, 10], [-35, 8, 7], [-22, 11, 11], [-8, 9, 8], [4, 9, 12], [17, 10, 8], [30, 8, 10], [42, 9, 7], [55, 10, 9], [68, 8, 6], [80, 9, 7], [92, 7, 4]].map(([ds, w, h], i) => ({ ds, q: 40 + 2 * ((i * 7) % 3), w, h: Math.min(h, 0.86 * ((overhangRoof(ds, 38)?.under ?? -99) - OVERHANG.upper)), up: OVERHANG.upper })),
  ...[[-80, 6, 6, 0], [-66, 6, 11, 1], [-52, 8, 6, 0], [-28, 9, 7, 0], [-14, 7, 15, 1], [12, 8, 6, 0], [25, 6, 13, 1], [38, 9, 6, 0], [60, 7, 7, 0], [74, 6, 10, 1]].map(([ds, w, h, t], i) => ({ ds, q: 59 + (i % 3), w, h: Math.min(h, 0.86 * ((overhangRoof(ds, 57)?.under ?? -99) - OVERHANG.floor)), up: OVERHANG.floor, ...(t ? { round: true as const } : {}) })),
].filter((b) => b.h > 3 && Math.abs(b.ds - 48) > 11 + b.w / 2);
// ---- The town in the canyon's own wall, through which the way goes: a hollow under an overhang, 180 m long. The street runs along the drop, a low wall beside it; one row of houses stands on the street, another on a step behind them, and the rock comes out over both and over the way.
/** Its middle (metres in), half its length; where the step behind the first row begins (m to the side of the way) and how high it is; where the drop begins. `pier`: where the rock comes down to the ground between the houses (it parts the town in two; an even bow with a row of houses in it looks like a mouth with teeth). */
export const TOWN = { s: CANYON.town, half: 92, step: 5.5, edge: 5.6, pier: [-34, -14] } as const;
const townOpen = (ds: number) => Math.min(1, 1.3 * Math.sqrt(Math.max(0, 1 - (ds / TOWN.half) ** 2)));
/** Where its back wall stands, and where the step begins (m to the side of the way). */
export const townBack = (ds: number) => -26 - 17 * townOpen(ds) + 5 * (vnoise(ds / 36 + 40, 0.5, 671) - 0.5), townStep = (ds: number) => townBack(ds) + 16 * smooth(0.5, 0.75, townOpen(ds)) + 1.6 * (vnoise(ds / 17 + 40, 1.5, 672) - 0.5);
/** How far back into the wall the rock over it begins. */
export const TOWNFROM = -62;
/** Its roof is no land but a model: how high its top and its underside lie at a place (over the canyon's 0, its rim), or nothing where there is none. Highest beyond the middle; its brow is broken, and ends some metres out over the way. */
export function townRoof(ds: number, d: number): { top: number; under: number } | undefined {
  const c = townOpen(ds), front = lerp(-27, 4.5, c ** 1.4) + 7 * (vnoise(ds / 23 + 40, 1.5, 673) - 0.5) + 2.4 * (vnoise(ds / 6 + 40, 2.5, 674) - 0.5), from = TOWNFROM; if (c <= 0 || d > front || d < from) return undefined;
  const u = (d - from) / (front - from), brow = (front - d) / Math.max(1, front - from), pier = smooth(8.5, 5, Math.abs(ds - TOWN.pier[0]) + 3 * (vnoise(d / 6, 3.5, 675) - 0.5)) * smooth(TOWN.pier[1], TOWN.pier[1] - 5, d),
    under = CANYON.bench + lerp(lerp(17, 22.5, smooth(-42, -4, d)) * (0.5 + 0.5 * c) * (0.92 + 0.2 * (ds / TOWN.half)) + 3 * (vnoise(ds / 21 + 40, d / 12, 676) - 0.5) + 1.2 * (vnoise(ds / 6 + 40, d / 5, 677) - 0.5), -1, pier), /* (the wall itself bulges out over it, bed upon bed: as a slab that lay on the wall it was a table with one leg, from across the gorge) */ wall = line([[-62, 72], [-57, 44], [-32, 27], [-26, 0]], d), bulge = line([[0, 29], [0.05, 36], [0.2, 41], [0.24, 48], [0.5, 53], [0.55, 60], [0.85, 65], [1, 73]], brow + 0.05 * (vnoise(ds / 13 + 40, 4.5, 678) - 0.5)), top = CANYON.bench + lerp(wall + 1.5, bulge + 9 * (vnoise(ds / 31 + 40, 0.5, 685) - 0.5) * smooth(0.02, 0.3, brow), smooth(0.25, 1, c)) + 2.6 * (vnoise(ds / 11 + 40, d / 7, 679) - 0.5);
  return { top: lerp(Math.max(top, under + 5), under + 2.5, smooth(0.94, 1, u)), under };
}
export const canyon: NewShape = ({ x, z, base, s, d }) => {
  const W = canyonWay(s), off = Math.abs(d), rough = 8 * (vnoise(x / 34, z / 34, 533) - 0.5) + 4 * (vnoise(x / 11, z / 11, 534) - 0.5), wide = wideAt(s), rim = rimAt(s),
    // gullies run back into both walls, and spurs stand out between them
    /* (the spurs between them are round at their ends, some 50 m broad: with a kink there they came to needles) */ gully = 92 * (Math.sqrt((fbm(s / 240, d / 900, 536, 2) - 0.5) ** 2 * 4 + 0.05) - 0.224) - 24, e = d - rim + rough - gully * smooth(20, 90, Math.abs(d)) * smooth(-10, 60, d), far = rim + wide - d + rough * 1.6 - 1.7 * gully;
  const prof = (q: number) => line(STEPS, q) + (q > 0 && q < 262 ? 2.2 * (vnoise(x / 19, z / 19, 537) - 0.5) : 0), plain = 3.2 * (fbm(x / 210, z / 210, 538, 2) - 0.5) + rimLand(s, d, x, z);
  // (a dry bed has cut its notch back into the rim, down to the first ledge)
  const notch = smooth(9, 17, d) * bedAt(s, d) * smooth(60, 0, d - rim);
  let h = Math.max(Math.min(e > 0 ? Math.min(prof(e), plain) : plain, notch > 0 ? lerp(plain, -13, notch * smooth(-26, -2, e)) : 1e9), far > 0 ? prof(far) + 14 : plain + 14);
  // pieces of the plain that were left standing, their tops as high as the rim
  { const c = Math.floor(s / 330); for (let k = c - 1; k <= c + 1; k++) { if (hash2(k, 2, 540) > 0.72) continue; const ss = (k + 0.2 + 0.6 * hash2(k, 3, 540)) * 330, r = 31 + 40 * hash2(k, 4, 540) ** 2; /* (none reaches further, however it is frayed: most places are far from all of them) */ if (Math.abs(s - ss) - r > 260) continue; const dd0 = rimAt(ss) + 150 + 230 * hash2(k, 5, 540), /* (beside the river, never in its way: where it ran through one, it left a needle) */ run = riverAt(ss), dd = Math.abs(dd0 - run) < r + 78 ? run + (dd0 < run ? -1 : 1) * (r + 78) : dd0, o = Math.hypot(s - ss, d - dd), /* (its head stays flat and 40 m across: the fraying begins outside of that) */ q = o - r + 1.2 * rough * smooth(20, r, o) + 9 * (vnoise(Math.atan2(d - dd, s - ss) * 1.7 + 9, k + 0.5, 541) - 0.5) * smooth(20, r, o), H = -4 - 58 * hash2(k, 6, 540); if (q < 240) h = Math.max(h, q < 0 ? H + 1.6 * (vnoise(x / 13, z / 13, 542) - 0.5) - 3 * smooth(0.45, 0.7, vnoise(x / 24, z / 24, 543)) * smooth(-24, -8, q) : H + line(STEPS, q * 1.25)); } }
  // a long one stands close by the rim and as high as it, both edges of the gap between level and clean where the two rope bridges hang
  if (Math.abs(s - CANYON.lookout[0]) < CANYON.lookout[3] + 60) { const [ss, r, gap, by] = CANYON.lookout, on = Math.max(ss - by, Math.min(ss + by, s)), dd = rimAt(on) + gap + r, a = Math.abs(Math.abs(s - ss) - by); if (Math.abs(s - ss) < by + 60 && d > dd - gap - r - 30 && d < dd + 160) { const q = Math.hypot(s - on, d - dd) - r + 0.4 * rough * smooth(6, 16, a), in1 = d - rimAt(ss), level = smooth(15, 9, a);
      const top = h; if (q < 190) h = Math.max(in1 > 0 && in1 < gap && Math.abs(s - ss) < by + 26 ? Math.min(h, prof(Math.min(in1, gap - in1) * 3)) : h, q < 0 ? 0 : line(STEPS, q * 1.7)); if (in1 <= 1.2 && in1 > -12) h = lerp(top, 0, level); } }
  // the long overhang in the far wall: a level floor and an upright back, the gullies gone; its roof is a model
  { const ds = s - OVERHANG.s, a = Math.abs(ds) + 1.4 * rough; if (a < 185 && d > 60) { const q = overRim + overBend(ds) - d; if (q > -20 && q < 250) { const lip = q + 0.3 * rough * (smooth(OVERHANG.edge, OVERHANG.edge + 8, q) + smooth(20, 6, q)), o = line(OVERWALL, Math.max(0, lip)) + (q > OVERHANG.back + 1 && q < OVERHANG.edge - 1 ? 0.2 * (vnoise(x / 7, z / 7, 665) - 0.5) : 0);
      // (above and below it the wall stays as it is, gullies and all: only where rock is missing behind the roof it is filled, and only what stands before the floor is taken away)
      h = lerp(h, q < 25 ? Math.max(h, o) : q > OVERHANG.edge ? Math.min(h, o) : o, smooth(172, 142, a)); } } }
  // the river, in a bed of its own that winds
  const mid = d - riverIn(s, rim, wide), bed = CANYON.river - 6 * smooth(34, 14, Math.abs(mid)); h = Math.max(bed, h); if (Math.abs(mid) < 60) h = Math.min(h, lerp(bed, h, smooth(22, 60, Math.abs(mid))));
  // where the way is cut into the wall: a shelf with the wall over it on the left and the drop on the right; never a ditch between it and the wall, and the wall no higher than the plain (where the way begins to go down it stood 38 m over it: a wedge, seen for a kilometre)
  if (s > CANYON.down[0] && s < CANYON.up[1] && d < 0 && d > -70) h = Math.max(h, Math.min(plain, W + 0.75 * Math.max(0, -d - 9)));
  // (where the beast's bones lie: a level floor and an upright wall, both going over into what is beside them; the artist's numbers)
  { const by = smooth(75, 33, Math.abs(s - CANYON.bones)); if (by > 0 && d < -7 && d > -60) h = Math.max(lerp(h, W, by * smooth(20, 17.5, -d)), W + 30 * smooth(17.2, 18.9, -d) * by); }
  // the town: a level floor, a step in it, an upright back; and the drop comes close to the way
  { const ds = s - TOWN.s, t = smooth(TOWN.half + 22, TOWN.half - 2, Math.abs(ds)); if (t > 0 && d > -80 && d < 60) {
    /* (a point every 2 m: the land keeps so far behind the walls that are built before it, or its corners come through) */ const back = townBack(ds) - 1.7, step = townStep(ds) - 1.7, floor = W + (d < step ? TOWN.step * smooth(step, step - 1.6, d) : 0) + 0.15 * (vnoise(x / 4, z / 4, 679) - 0.5), wall = Math.min(plain, W + 34 + 1.5 * (vnoise(x / 9, z / 9, 680) - 0.5));
    h = lerp(h, d < back ? Math.max(h, lerp(floor, wall, smooth(back, back - 2.6, d))) : d <= TOWN.edge ? floor : Math.min(h, W + line([[0, 0], [2.5, -9], [6, -34], [16, -50]], d - TOWN.edge)), t); } }
  // the bay with the spring; under the planks the water has its bed
  const bay = springBay(s, d, x, z, h), dry = bay && bay.level > -1e8 && d > -14 ? 0 : 1; if (bay) h = bay.h;
  h = lerp(h, W - 0.5 * bedAt(s, 0) + 0.15 * (vnoise(x / 5, z / 5, 539) - 0.5), smooth(lerp(s < CANYON.down[0] || s > CANYON.up[1] ? 14 : 34, 11, smooth(3, 9, Math.abs(h - W))), 6, off) * dry);
  return { h: base + h, level: base + (bay && bay.level > -1e8 ? bay.level : CANYON.river + 0.5) };
};
// ---- Misty moor -----------------------------------------------------------------------------------------------------------------------------------------------------------
/** Metres in, metres to the right, what: the ring of stones, the castle on its hill, the brook with its bridge, the bog with its planks. */
export const MOOR = { bog: [350, 1250], ring: [1750, 46], brook: 2500, castle: [3350, -112], water: -0.3 } as const;
export const moor: NewShape = ({ x, z, base, s, d }) => {
  const off = Math.abs(d), wet = smooth(MOOR.bog[0] - 150, MOOR.bog[0] + 60, s) * smooth(MOOR.bog[1] + 150, MOOR.bog[1] - 60, s);
  // low swells of heath, a long way from one to the next; a hand's breadth of tussock on them
  const swell = 24 * smooth(0.44, 0.8, fbm(x / 640, z / 640, 551, 2)) * smooth(10, 120, off) + 5 * (fbm(x / 150, z / 150, 552, 2) - 0.42), fine = 0.35 * (vnoise(x / 3.1, z / 3.1, 553) - 0.5);
  let h = 1.4 + Math.max(0, swell) + fine;
  // pools of black water: many in the bog, one here and there elsewhere, all at one height, since they are one water
  const f = 0.64 * vnoise(x / 23, z / 16, 554) + 0.36 * vnoise(x / 7.5, z / 6, 555), pool = lerp(0.33, 0.5, wet), low = lerp(h, 0.45 + fine, wet * smooth(260, 120, off)); h = low; if (h < 2.6) h = lerp(h, -1.3, smooth(pool, pool - lerp(0.16, 0.07, wet), f) * smooth(2.6, 1.6, h));
  // granite that has come through on the high places: blocks on blocks, as large as houses
  { const C = 540, c0 = Math.floor(x / C), r0 = Math.floor(z / C); for (let c = c0 - 1; c <= c0 + 1; c++) for (let q = r0 - 1; q <= r0 + 1; q++) { if (hash2(c, q, 556) > 0.55) continue; const dx = x - (c + 0.2 + 0.6 * hash2(c, q, 557)) * C, dz = z - (q + 0.2 + 0.6 * hash2(c, q, 558)) * C, o = Math.hypot(dx, dz); if (o > 120 || off < 34) continue; const R = 8 + 8 * hash2(c, q, 559), rag = 5 * (vnoise(x / 5, z / 5, 560) - 0.5), near = smooth(34, 84, off), up = 9 * smooth(110, 10, o) * near; h += up; // (its foot comes to an end before the way does)
      for (const [k, H] of [[1, 3.2], [0.66, 7], [0.36, 10.5]]) if (o + rag < R * k) h = Math.max(h, 1.4 + swell + up + H * near + 0.8 * (vnoise(x / 4, z / 4, 561) - 0.5)); } }
  // the castle's hill: steep on the side one sees, with a flat head 46 m across
  { const o = Math.hypot(s - MOOR.castle[0], (d - MOOR.castle[1]) * 1.1) + 16 * (vnoise(x / 34, z / 34, 562) - 0.5), k = smooth(135, 26, o); const crag = h + 33 * k ** 1.3 + 4.5 * smooth(0.15, 0.5, k) * smooth(0.98, 0.7, k) * (Math.floor(3 * vnoise(x / 15, z / 15, 565)) + 1.2 * vnoise(x / 4, z / 4, 566) - 1.4); h = lerp(crag, 38, smooth(36, 27, o)); }
  // the ring stands on a level swell
  { const o = Math.hypot(s - MOOR.ring[0], d - MOOR.ring[1]); h = lerp(h, 5.4, smooth(58, 26, o)); }
  // the brook: it comes from the left and goes under the bridge
  { const m = Math.abs(s - MOOR.brook - 22 * Math.sin(d / 46) - 9 * Math.sin(d / 17)); h = lerp(h, 1.6, smooth(40, 14, m)); h = lerp(h, -1.1, smooth(6.5, 2.6, m)); if (off < 9 && m < 9) return { h: base + h, level: base + MOOR.water }; }
  // far off, a long ridge on both sides
  h += 78 * smooth(520, 1500, off) * (0.4 + 0.9 * fbm(x / 900, z / 900, 563, 3));
  const W = lerp(1.6, 0.6, wet) + 3.8 * smooth(140, 30, Math.abs(s - MOOR.ring[0]));
  h = lerp(h, W + 0.4 * fine, smooth(lerp(16, 4.6, wet) + 2.6 * (vnoise(x / 3.4, z / 3.4, 564) - 0.5), 1.6, off));
  return { h: base + h, level: base + MOOR.water };
};

// ---- Flooded forest -------------------------------------------------------------------------------------------------------------------------------------------------------
/** The lake (from, to), the drowned stair (metres in, to the right, half as wide as), and how often a channel crosses the bank one walks on. */
export const FLOOD = { lake: [1900, 2800], stair: [3650, 74, 27], /** The village on stilts: metres in, metres to the right. */ village: [2330, 44], channel: 270 } as const;
/** How thick the wood stands at a place (0 to 1): it leaves the lake open, and lanes of water between its stands. */
export const floodWood = (p: { x: number; z: number; s: number; d: number }) => { const o = Math.min(p.s - FLOOD.lake[0], FLOOD.lake[1] - p.s) + 90 * (vnoise(p.d / 130, 1.5, 571) - 0.5), lake = smooth(0, 60, o) * smooth(230, 170, Math.abs(p.d - 215) + 60 * (vnoise(p.s / 120, 2.5, 572) - 0.5)); /* (and the drowned stair stands free, with open water from the way to it) */ const by = smooth(38, 66, Math.hypot(p.s - FLOOD.stair[0], p.d - FLOOD.stair[1])) * (p.d > -4 && p.d < FLOOD.stair[1] ? smooth(26, 52, Math.abs(p.s - FLOOD.stair[0] + 0.5 * (p.d - FLOOD.stair[1]))) : 1), /* (nor does a tree stand among the huts, or between them and the way: they were hidden behind three) */ open = smooth(58, 92, Math.hypot(p.s - FLOOD.village[0], p.d - FLOOD.village[1])) * (p.d > -4 && p.d < FLOOD.village[1] ? smooth(80, 120, Math.abs(p.s - FLOOD.village[0])) : 1); return by * open * (1 - lake) * smooth(0.36, 0.5, 0.6 * vnoise(p.x / 120, p.z / 120, 573) + 0.4 * vnoise(p.x / 38, p.z / 38, 574)) * smooth(44, 86, Math.hypot(p.s - FLOOD.stair[0], p.d - FLOOD.stair[1])); };
/** The meadow that drowns: how one comes into it and goes out (the owner chose it from three, 26 December 2026: the wall of trees with one free lane through it was "shoehorned"). Ponds between the grass, then more and more water, single giants far apart in it, and
 * the wood only behind them. (The owner, 2026-12-26, 23:04 UTC, of the ways in and out on the trial page: "Yes".) */
/** Metres in from the nearer of its two ends. */
export const floodIn = (s: number) => Math.min(s, LONG - s);
const GIANTS: readonly (readonly [number, number])[] = [[-262, 74], [-148, -58], [-40, 92], [96, -76], [188, 66], [262, -84], [330, 205], [405, 62], [452, -165], [528, -48], [566, 128], [622, -122], [676, 44], [724, -62], [748, 160]];
/** Whether its half-grown trees may stand there: not before the wood itself begins. */
export const floodYoung = (s: number) => floodIn(s) > 760;
/** Where a tree of it may stand (0 to 1): in stands some twenty to forty metres across, each of a few trees, with open water between them. (Its floor and its mud lie as if the wood were everywhere: `floodWood`. A tree every 12 m
 * all over was too dense for the owner, looked the same everywhere, and made the page slow: 2026-12-25.) */
export const floodStands = (p: { x: number; z: number; s: number; d: number }) => {
  const C = 64, c = Math.floor(p.x / C), r = Math.floor(p.z / C); let best = 0;
  for (let i = c - 1; i <= c + 1; i++) for (let j = r - 1; j <= r + 1; j++) { const thick = smooth(0.3, 0.68, vnoise(i / 4.2, j / 4.2, 586)); /* (thick stretches some 250 m long, and open ones where a few stand by themselves) */ if (hash2(i, j, 581) > 0.36 + 0.6 * thick) continue; const R = 7 + (8 + 20 * thick) * hash2(i, j, 582) ** 1.3, q = Math.hypot(p.x - (i + 0.2 + 0.6 * hash2(i, j, 583)) * C, p.z - (j + 0.2 + 0.6 * hash2(i, j, 584)) * C) + 5 * (vnoise(p.x / 14, p.z / 14, 585) - 0.5); best = Math.max(best, smooth(R + 2, R - 2, q)); }
  // (and for a stretch they come close on both sides, so that one goes under them)
  const off = Math.abs(p.d), over = smooth(860, 930, p.s) * smooth(1640, 1560, p.s) * smooth(9, 11, off) * smooth(24, 19, off);
  best = best > 0 ? best * smooth(0.12, 0.3, floodWood(p)) : 0;
  // (and none beyond its two ends, where the land is dry)
  const u = floodIn(p.s); best *= smooth(720, 920, u); for (const [gu, gd] of GIANTS) best = Math.max(best, smooth(9.5, 6.5, Math.hypot(u - gu, p.d - (p.s < LONG / 2 ? gd : -gd))));
  return Math.max(best, over * (vnoise(p.s / 38, p.d > 0 ? 3.5 : 7.5, 588) > 0.36 ? 0.9 : 0));
};
/** Where planks lead over a channel, by its number: metres in. */
export const floodPlanks = (k: number) => (k + 0.3 + 0.4 * hash2(k, 1, 575)) * FLOOD.channel;
export const flood: NewShape = ({ x, z, base, s, d }) => {
  const off = Math.abs(d), wood = floodWood({ x, z, s, d });
  // a floor of sand and leaves a man's height under the water, deeper where nothing grows; banks of mud that just come out
  let h = -3.4 + 1.5 * wood + 1.1 * (fbm(x / 60, z / 60, 576, 2) - 0.5); const bank = 0.6 * vnoise(x / 90, z / 90, 577) + 0.4 * vnoise(x / 27, z / 27, 578); h = lerp(h, 0.35 + 0.3 * vnoise(x / 6, z / 6, 579), smooth(0.66, 0.74, bank) * smooth(0.2, 0.5, wood));
  // the drowned stair is built (the artist's `drownedstair`, marks.ts): the floor lies level and low under it
  h = lerp(h, -2.6, smooth(38, 31, Math.hypot(s - FLOOD.stair[0], d - FLOOD.stair[1])));
  const u = floodIn(s);
  {
    // (ponds from the very first metres on, some of them right beside the way: without them it was half a kilometre of lawn before the first water)
    const t = smooth(-120, 780, u + 130 * (vnoise(d / 190, 3.5, 591) - 0.5)), m = lerp(1.7, -2.1, t) + 5.2 * (fbm(x / 64, z / 64, 592, 3) - 0.5), pond = smooth(0.54, 0.68, vnoise(x / 44, z / 44, 594) + 0.1 * (vnoise(x / 11, z / 11, 595) - 0.5)) * smooth(-10, 70, u);
    h = lerp(lerp(m, Math.min(m, -1.1), pond), h, smooth(700, 960, u));
  }
  // the bank one walks on, three to eight metres wide, its edges eaten away; a channel through it now and then
  const k = Math.floor(s / FLOOD.channel), sway = 5 * Math.sin(d / 21), m = Math.min(Math.abs(s - floodPlanks(k - 1) - sway), Math.abs(s - floodPlanks(k) - sway), Math.abs(s - floodPlanks(k + 1) - sway)), W = 0.5 + 0.16 * (vnoise(x / 4, z / 4, 580) - 0.5);
  // (it goes down into the water as a flat beach, and only then to the bottom: broken off steeply, its edge was a row of black holes)
  const out = off + 3.4 * (vnoise(x / 9, z / 9, 581) - 0.5) + 1.2 * (vnoise(x / 3, z / 3, 582) - 0.5);
  h = Math.max(h, lerp(-0.85, W, smooth(8.2, 2.2, out)) - 2.4 * smooth(7.2, 14, out)); h = lerp(h, Math.min(h, -1.7), smooth(7.5, 4, m) * smooth(420, 520, u));
  return { h: base + h, level: base };
};
// ---- Cliff paths and floating islands, one land -----------------------------------------------------------------------------------------------------------------------------
/** Once it was one wall; its middle broke, and the pieces hang in the air. The way climbs along the wall, the drop to its right; where the wall ends, it goes over by six islands and seven bridges, two and a half kilometres of them (it was half that until 2026-12-25; the owner wanted them larger, no two alike, and awe-inspiring: docs/strata-floating-islands.md); and on along the wall where it begins again, the drop now to its left.
 *  Below: a wide valley of wooded hills, with cloud lying in it. Metres in; the rest in metres from the way's height at the land's edge. */
export const ALOFT = { wall: [420, 1290], back: [3740, 4560], floor: -330, water: -338, cloud: -205 } as const;
/** Clefts in the wall that the way crosses on planks: from, to (metres in). The ground is gone there. */
export const PLANKS: readonly (readonly [number, number])[] = [[905, 941], [1136, 1180], [3946, 3978], [4236, 4276]];
export type IsleKind = "rock" | "meadow" | "orchard" | "lake" | "wood" | "ruin" | "ridge" | "great" | "gardens";
/** An island: where its middle is, how far it reaches (m), how high its top lies, what it is. Those on the way (`way`) have their middle on it, and their two ends just where the bridges want them. No island lies over another, or over a path. */
export interface Aloft { s: number; d: number; r: number; h: number; kind: IsleKind; way?: true }
export const ISLES: readonly Aloft[] = [
  // the way's own six, known by their number: a landing, a ridge, the great one, a temple's two halves, the hanging gardens
  { s: 1378, d: 0, r: 40, h: 66, kind: "rock", way: true }, { s: 1664, d: 0, r: 190, h: 72, kind: "ridge", way: true }, { s: 2216, d: 0, r: 300, h: 84, kind: "great", way: true },
  { s: 2634, d: 0, r: 62, h: 90, kind: "ruin", way: true }, { s: 2790, d: 0, r: 70, h: 90, kind: "ruin", way: true }, { s: 3274, d: 0, r: 350, h: 86, kind: "gardens", way: true },
  // and those one only sees, from a needle to a table: higher and lower, near and far, to both sides, none over another
  { s: 640, d: 210, r: 50, h: 128, kind: "wood" }, { s: 980, d: 340, r: 74, h: 190, kind: "meadow" }, { s: 1190, d: 190, r: 26, h: 96, kind: "rock" },
  { s: 1500, d: 340, r: 17, h: 150, kind: "rock" }, { s: 1560, d: 230, r: 30, h: 22, kind: "rock" }, { s: 1560, d: -640, r: 150, h: 44, kind: "wood" }, { s: 1770, d: 420, r: 92, h: -34, kind: "lake" }, { s: 2010, d: -170, r: 34, h: 40, kind: "meadow" },
  { s: 2170, d: 560, r: 58, h: 236, kind: "wood" }, { s: 3620, d: -640, r: 104, h: 132, kind: "lake" }, { s: 2520, d: -150, r: 22, h: 108, kind: "rock" }, { s: 2720, d: 230, r: 80, h: 158, kind: "orchard" }, { s: 2700, d: -260, r: 44, h: 10, kind: "wood" },
  { s: 2960, d: 340, r: 128, h: 30, kind: "lake" }, { s: 3130, d: 130, r: 28, h: -26, kind: "rock" }, { s: 3390, d: 250, r: 84, h: 128, kind: "meadow" }, { s: 3560, d: 120, r: 20, h: 112, kind: "rock" }, { s: 3300, d: -480, r: 70, h: 176, kind: "wood" }, { s: 3900, d: -230, r: 52, h: 96, kind: "wood" }, { s: 4130, d: -360, r: 90, h: 4, kind: "meadow" },
];
/** The bridges: from where to where along the way (m), and how much each hangs through in its middle. */
export const BRIDGES: readonly (readonly [number, number, number])[] = [[1290, 1338, 2.2], [1418, 1474, 2.6], [1854, 1916, 3.2], [2516, 2572, 2.8], [2696, 2720, 0.8], [2860, 2924, 3], [3624, 3740, 5]];
/** So much higher than the land round it lies this country (m), but at its two ends: the way climbs up to it along the wall, out of the cloud, and goes down again when it leaves. (The owner, 2026-12-26: one came down from the pass into a valley, "then in the
 * transition to floating islands they're above clouds. Would probably make more sense to show them climbing up for the entrance, then down for the exit.") */
export const RAISED = 112;
/** How high the way goes: up along the wall, on the islands, and (as a straight line, without its sag) on the bridges; and down. */
const HEIGHTS: [number, number][] = [[-90, -RAISED], [1240, 62], [1290, 62], ...ISLES.filter((o) => o.way).flatMap((o): [number, number][] => [[o.s - o.r + 2, o.h], [o.s + o.r - 2, o.h]]), [3740, 80], [3790, 80], [5110, -RAISED]];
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
const shelfAt = (s: number) => 6.2 + 5 * vnoise(s / 19, 3.5, 638) + 34 * smooth(0.6, 0.86, vnoise(s / 118, 1.5, 621)) + 150 * smooth(470, 90, s) + 150 * smooth(4510, 4890, s);
/** From the rim down, as a share of the whole depth: the wall is upright for 200 m, with two broken ledges, and has a wooded slope of what has fallen at its foot. And from the foot of the upper wall up (m). A page that asks the land every 16 m must find it too: so no step is lower than 60 m. */
const FALL: [number, number][] = [[0, 0], [10, 0.27], [26, 0.31], [38, 0.62], [58, 0.67], [170, 0.92], [330, 1]], RISE: [number, number][] = [[0, 0], [14, 96], [30, 108], [46, 214], [88, 238], [106, 316], [230, 362], [520, 430]];
/** The river's middle (m to the right of the way): it comes out from under the first wall's drop, runs under the islands and on to the other side. */
export const aloftRiver = (s: number) => 380 - 800 * smooth(1500, 3300, s) + 84 * Math.sin(s / 190 + 1) + 34 * Math.sin(s / 77);
/** How thick the wood stands in the valley and at the walls' feet (0 to 1). */
export const valleyWood = (x: number, z: number) => smooth(0.3, 0.5, 0.65 * vnoise(x / 170, z / 170, 623) + 0.35 * vnoise(x / 52, z / 52, 624));
/** The land below, and the walls. (The islands' tops: `isleTop`.) */
export const aloft: NewShape = ({ x, z, base, s, d }) => {
  const W = aloftWay(s), off = Math.abs(d), first = s < 2515, side = first ? d : -d, /* (more than 0: out over the drop) */ fray = 30 * (vnoise(x / 74, z / 74, 625) - 0.5) + 9 * (vnoise(x / 26, z / 26, 626) - 0.5), deepens = smooth(60, 560, s) * smooth(4940, 4440, s),
    // where the wall breaks off: its broken end runs away from the way, back and forth (more than 0: before the break)
    end = (first ? ALOFT.wall[1] - s : s - ALOFT.back[0]) + smooth(12, 90, off) * (110 * (vnoise(d / 150, first ? 2.5 : 8.5, 634) - 0.62) + 0.7 * fray), v0 = side - shelfAt(s),
    // clefts in the wall: those the way crosses on planks go right through the shelf and up into the wall; between them it stands out in buttresses, a hundred metres and more apart
    cleft = PLANKS.reduce((a, [p, q]) => { const m = (p + q) / 2, wide = (q - p) / 2, lean = 14 * (vnoise(side / 60, m, 635) - 0.5) * smooth(9, 40, off); return Math.max(a, wide + 4 * smooth(0, 50, side) - Math.abs(s - m - lean) - 0.3 * Math.max(0, -9 - side)); }, -99),
    gully = 46 * smooth(0.42, 0.95, 1 - 2 * Math.abs(vnoise(s / 190, first ? 0.5 : 7.5, 627) - 0.5)),
    // the valley: hills with wood on them that stand out of the cloud here and there, and the river between them
    run = d - aloftRiver(s), hills = ((90 + 210 * vnoise(x / 640, z / 640, 639)) * smooth(0.44, 0.74, fbm(x / 420, z / 420, 636, 2)) + 24 * (fbm(x / 130, z / 130, 630, 2) - 0.5)) * smooth(60, 260, Math.abs(run)), floor = lerp(W, ALOFT.floor + Math.max(-3, hills), deepens);
  // how far out from the rim: beside the way, beyond the wall's end, or into a cleft
  /* (buttresses lean on the wall and never stand free of it: that gave needles) */ let out = Math.max(v0 > 0 ? Math.max(0.3 * v0, v0 + 0.8 * fray * smooth(6, 40, v0) - gully * smooth(0, 50, v0)) : v0, -end); if (v0 > 0 && end < 0) out = Math.max(out, Math.hypot(v0, end)); out = Math.max(out, cleft * 1.1);
  let h: number;
  if (out > 0) h = lerp(W, floor, line(FALL, out)); else {
    // on the wall: the shelf, and the upper wall behind it, which ends 50 m before the break: a place to stand and see
    const tall = (0.66 + 0.7 * smooth(0.3, 0.72, fbm(x / 420, z / 420, 628, 2))) * smooth(330, 680, s) * smooth(4680, 4340, s), u = Math.min(-6.5 - 3.5 * vnoise(s / 27, 5.5, 640) - side, end - 52, -cleft + 6), /* (the ledges lie higher here and lower there) */ low = 0.72 + 0.6 * vnoise(s / 240, first ? 1.5 : 6.5, 643);
    h = W + (u <= 0 ? 0 : Math.max(0, line(RISE, Math.max(0, u + 0.7 * fray * smooth(5, 40, u) - gully * smooth(10, 80, u))) * tall * lerp(low, 1, smooth(40, 230, u)) + 7 * (fbm(x / 90, z / 90, 629, 2) - 0.5) * smooth(0, 60, u))); }
  // what fell when it broke: stumps of the old wall below the islands, a little aside, their broken heads out of the cloud
  if (s > 1200 && s < 3840) for (let k = 0; k < 6; k++) { const o = ISLES[k], /* (on the side where the river is not) */ sd = aloftRiver(o.s) > 0 ? -1 : 1, q = Math.hypot(s - o.s - (k % 2 ? 24 : -24), d - sd * (o.r + 74)) - (36 + 0.24 * o.r) + 0.7 * fray, H = -140 + 66 * hash2(k, 1, 631); if (q < 190) h = Math.max(h, q < 0 ? H + 26 * (vnoise(x / 46, z / 46, 632) - 0.5) : lerp(H, floor, line([[0, 0], [12, 0.5], [26, 0.56], [40, 0.82], [190, 1]], q))); }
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
  const { r, kind } = ISLES[k], T = 2 * Math.PI, h = (i: number) => hash2(k, i, k === 7 ? 690 : 681), n = 4 + Math.floor(2.99 * h(0)), long = Math.sqrt(1 + 1.25 * h(1)), lies = T * h(2),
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
  if (W > NEAR) { const t = Math.abs(u) / r; /* (the great ones have capes and bays) */ const bays = W > 150 ? 1 + 0.5 * (vnoise(u / 105 + 40, salt + 7.5, 655) - 0.5) - (k === 5 ? 0.5 * Math.exp(-(((u - 60) / 74) ** 2)) : 0) : 1; const wide = Math.min(1, 90 / W), e = W > 150 ? 1.75 : 2.6; return END + (W - END) * (1 - t ** e) ** (1 / e) * bays * (1 + 0.34 * wide ** 0.4 * (vnoise(u / 38 + 40, salt + 0.5, 641) - 0.5) + 0.16 * wide * (vnoise(u / 11 + 40, salt + 0.5, 642) - 0.5)); }
  const w = W + 6 * (vnoise(u / 21 + 40, salt + 0.5, 641) - 0.5) + 2.4 * (vnoise(u / 6 + 40, salt + 0.5, 642) - 0.5);
  // (the bites: one to some forty metres)
  let bite = 0; for (let i = -3; i <= 3; i++) { const m = i * 41 + 26 * (hash2(k, i + 9, 652) - 0.5), wide = 4 + 3.5 * hash2(k, i + 9, 653); if (Math.abs(m) < r - 18) bite = Math.max(bite, (0.5 + 0.5 * hash2(k, i + 9, 654)) * Math.exp(-(((u - m) / wide) ** 2))); }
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
  const up = ISLES[k].kind === "great" ? 21 * smooth(24, 108, dd + 34 * (vnoise(ds / 58 + 9, 1.5, 677) - 0.5) * smooth(14, 40, dd)) : 50 * smooth(14, 186, -dd + 30 * (vnoise(ds / 52 + 9, 1.5, 678) - 0.5) * smooth(14, 44, -dd)) * (0.72 + 0.5 * vnoise((ds + 500) / 120, 2.5, 659)), st = up / STEP, i = Math.floor(st);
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
export const burnLine = (k: number, out: number) => BURNS[k].at + 9 * (vnoise(out / 24 + 30 * k, 3.5, 672) - 0.5) * smooth(0, 20, out);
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
    H = ribs(...GREAT.horn, 662), t = H.D / (168 * H.w), horn = GREAT.tall * Math.max(0, 1 - t) ** 1.55 * (1 + 0.1 * smooth(0, 0.3, t)) + 66 * rough * smooth(0.05, 0.24, t) * smooth(1, 0.7, t),
    // (a second, lower tooth beside it)
    H2 = Math.hypot(ds - GREAT.horn[0] + 62, dd - GREAT.horn[1] - 8), tooth = 142 * Math.max(0, 1 - H2 / 96) ** 1.3,
    C = ribs(...GREAT.crag, 664), flank = 34 * smooth(150, 40, C.D) + 14 * rough * smooth(30, 60, C.D) * smooth(176, 140, C.D), wall = (GREAT.high - 34) * smooth(1.32, 0.86, C.D / (46 * C.w)),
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
    const teeth = 0.45 + 0.9 * vnoise((ds + 400) / 26, 3.5, 656); h = roll(3, 40) + (20 + 9 * vnoise((ds + 400) / 80, 1.5, 657)) * teeth * smooth(-6.5, -15, dd) * smooth(-32, -22, dd) * smooth(r - 6, r - 60, Math.abs(ds));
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
 * straight toward what one has just seen. `lakes`: one beside the way up, dark under the mountain, and a large one to look down on (m in, m to the right, how wide, how far under the way beside it). `top`: where the gap is (m in); `horns`: the two mountains beside it (m on from the gap, m to the right, how high over the gap, how wide at the foot); `snow`: from so high over the gap on. */
export const PASS = { long: 4500, top: 2700, gap: 215, horns: [[-60, -455, 372, 860], [70, 430, 290, 720]], snow: 128, half: 26, lakes: [[1980, 196, 92, 9], [3290, 330, 150, 46]] } as const;
/** How high the way lies there over the land it comes from and goes to: one in twelve up, one in eight down, and no corner in it. (It began 128 m under the land before it, and one fell into it as into a hole, 2026-12-26.) */
const OVER: [number, number][] = [[0, 0], [PASS.top - 70, PASS.gap], [PASS.top + 60, PASS.gap], [PASS.long - 60, 0]];
const passLine = (s: number) => line(OVER, s);
export const passWay = (s: number) => (passLine(s - 150) + passLine(s - 75) + passLine(s) + passLine(s + 75) + passLine(s + 150)) / 5;
/** The mountains by themselves, over the gap (m; far below it where there are none). */
export function passRock(u: number, d: number, x: number, z: number) {
  let h = -1e3;
  const crest = 1 - Math.abs(2 * vnoise(x / 74, z / 74, 690) - 1), rough = 0.8 * crest + 0.2 * (1 - Math.abs(2 * vnoise(x / 27, z / 27, 691) - 1)) - 0.5;
  PASS.horns.forEach(([pu, pd, H, R], k) => {
    const a0 = u - pu, b0 = d - pd, D = Math.hypot(a0, b0); if (D > 2.2 * R) return;
    // (ribs that run down from the top, each with its own length)
    const a = Math.atan2(b0, a0), w = 1 + 0.7 * (vnoise(Math.cos(a) * 1.8 + 9, Math.sin(a) * 1.8 + 4, 692 + 3 * k) - 0.5) + 0.34 * (vnoise(Math.cos(a) * 5 + 9, Math.sin(a) * 5 + 4, 693 + 3 * k) - 0.5), t = D / (R * w);
    if (t < 1) h = Math.max(h, (H + 190) * (1 - t) ** 1.36 - 190 + 74 * rough * smooth(0.03, 0.22, t) * smooth(1, 0.6, t));
  });
  // the range they stand in: lower, and on to both sides
  const off = Math.abs(d); if (off > 180) { const on = 150 + 190 * (fbm(d / 520 + 7, 2.5, 696, 2) - 0.5) + 60 * rough * smooth(700, 300, Math.abs(u)), over = Math.abs(u + 90 * (vnoise(d / 260, 1.5, 697) - 0.5)) + 60 * (fbm(x / 210, z / 210, 707, 2) - 0.5); h = Math.max(h, on - 0.52 * over - 420 * smooth(560, 180, off)); }
  return h;
}
export const pass: NewShape = ({ x, z, base, s, d }) => {
  const off = Math.abs(d), W = passWay(s), u = s - PASS.top, down = smooth(40, 520, u) * smooth(PASS.long, 3500, s), up = smooth(-60, -420, u) * smooth(-60, 620, s), roll = 13 * (fbm(x / 130, z / 130, 698, 2) - 0.5) + 1.1 * (vnoise(x / 11, z / 11, 699) - 0.5);
  // going up one is in a wide trough; going down the slope is to the left, and to the right the land falls away
  let h = W + up * (52 * smooth(24, 420, off) + 40 * smooth(400, 1200, off)) + down * (d < 0 ? 74 * smooth(16, 330, off) : -58 * smooth(14, 300, off) + 40 * smooth(420, 1100, off)) + roll * smooth(10, 70, off) + 88 * (fbm(x / 430, z / 430, 708, 3) - 0.46) * smooth(70, 420, off) * (0.35 + 0.65 * smooth(200, 700, Math.abs(u)));
  // a brook's bed beside the way on both sides, as water has cut it
  const bed = Math.abs(d - (u < 0 ? 64 : -58) - 24 * Math.sin(s / 94) - 9 * Math.sin(s / 31)); h -= 7 * smooth(26, 3, bed) * smooth(120, 460, Math.abs(u)) * smooth(-200, 200, s) * smooth(PASS.long, 3600, s);
  // the mountains, and between them the gap
  const rock = PASS.gap + passRock(u, d, x, z), k = Math.min(1, Math.max(0, 0.5 + (rock - h) / 44)); h = lerp(h, lerp(h, rock, k) + 11 * k * (1 - k), smooth(PASS.half - 6, PASS.half + 74, off + 10 * (vnoise(s / 21, 3.5, 700) - 0.5)));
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
  if (name === "Great canyon") return s > 60 && s < 2600 && rimAt(s) < 42 ? 1 : 0;
  // (up to the pass one looks where one goes; behind it out over the land)
  if (name === "High pass") return s > PASS.top + 40 && s < 3700 ? 1 : 0;
  if (name !== "Floating islands" || s < 430 || s > 4560) return 0;
  // (from some way before a bridge on already to where the next piece is open: one looks to one side of a bridge)
  const on = s + 45;
  if (on < ALOFT.wall[1]) return 1;
  if (on > ISLES[5].s + ISLES[5].r) return -1;
  const k = Math.max(0, ISLES.findIndex((o) => o.way && on < o.s + o.r)), [right, left] = REACHES[Math.min(5, k)];
  return right <= NEAR && left <= NEAR ? 1 : right < left ? 1 : -1;
}
export const NEW: Record<string, NewShape> = { coast, canyon, moor, flood, aloft, pass };
void c1;
