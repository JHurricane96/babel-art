// The shapes of the new lands, by the concept session (its stage/newlands.ts, 2026-12-25; recipes/four-lands.md says what is meant): how high the ground is at a place, and how high water stands there.
// Two of them go by the way: the sea and the canyon lie beside it. So a place is told by where along the way it lies and how far off it: `s` metres into the land (0 to LONG), `d` metres to its right (less than 0: left).
// Nothing within 7 m of the way is steep: it stays the way's own height, give or take a hand.
import { fbm, hash2, smooth, vnoise } from "../../vista/common";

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
export const coastWay = (s: number) => line([[0, 62], [900, 70], [1500, 58], [2100, 66], [2350, 60], [2920, 2.4], [3680, 2.4], [4250, 54], [5000, 62]], s);
/** How far off the way the edge is, to the right. Bay and headland by turns, some 430 m from one to the next: in the bay the way goes 13 m from the edge, and from there one sees the white wall of the headland, which stands out by 90 to 150 m. */
export const coastEdge = (s: number) => { const t = s / 430 + 0.35 * (vnoise(s / 600, 1.5, 501) - 0.5), k = Math.floor(t), bay = 0.5 - 0.5 * Math.cos((t - k) * 6.2832), out = 90 + 60 * hash2(k, 1, 502), e = 14 + out * bay ** 1.5 + 9 * (vnoise(s / 47, 2.5, 503) - 0.5) * smooth(0.05, 0.3, bay); return lerp(lerp(e, 165, by(s, COAST.cleft, 90, 260)), 19 + 12 * vnoise(s / 130, 3.5, 502), smooth(COAST.fjord[0], COAST.fjord[0] + 300, s)); };
/** Whether a place is down by the water: under the cliff, or on the flat the tide leaves. */
export const shoreAt = (s: number, d: number) => d > coastEdge(s) + 5 || (d > 7 && s > COAST.sand[0] - 40 && s < COAST.sand[1] + 40 && Math.hypot(s - COAST.isle[0], d - COAST.isle[1]) > 74);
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
    rough = 5.5 * (vnoise(x / 17, z / 17, 503) - 0.5) + 2.4 * (vnoise(x / 6, z / 6, 504) - 0.5), bay = smooth(COAST.sand[0] - 160, COAST.sand[0] + 60, s) * smooth(COAST.sand[1] + 160, COAST.sand[1] - 60, s), e = d - coastEdge(s) + rough - 900 * smooth(0, 0.5, bay), fj = smooth(COAST.fjord[0], COAST.fjord[0] + 420, s);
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
  if (e > 20 && low < 0.5 && s < COAST.fjord[0] - 60) { const c = Math.floor(s / 190); for (let k = c - 1; k <= c + 1; k++) { if (hash2(k, 3, 512) > 0.62) continue; const ss = (k + 0.25 + 0.5 * hash2(k, 4, 512)) * 190, dd = coastEdge(ss) + 42 + 150 * hash2(k, 5, 512), r = 6 + 9 * hash2(k, 6, 512), H = W * (0.45 + 0.6 * hash2(k, 7, 512)), q = Math.hypot(s - ss, (d - dd) * 1.15) - r + 0.8 * rough; if (q < 5) h = Math.max(h, q < 0 ? H + 1.5 * (vnoise(x / 5, z / 5, 513) - 0.5) : lerp(H * 0.9, 1, smooth(0, 5, q) ** 0.6)); } }
  // the cleft: the sea comes in; its round head lies some 18 m from the way; both its walls go up in steps on which houses can stand
  { const a = s - COAST.cleft - 9 * Math.sin(d / 38), w = 12 + 0.05 * Math.max(0, d - 60) + 22 * smooth(140, 215, d), q = (d < 70 ? Math.hypot(a, d - 70) : Math.abs(a)) - w; if (d > 12 && q < 40) { const T: [number, number][] = [[0, 1.8], [6.5, 2], [9.5, 10], [16, 10.4], [19, 19], [25, 19.4], [28, 29], [33, 29.5], [38, 62]], g = q < 0 ? Math.max(-5, 1.8 + 2.2 * q) : line(T, q + 0.55 * rough + 3 * (vnoise(x / 30, z / 30, 520) - 0.5)); h = Math.min(h, g); } }
  // the bay where the sea goes out: a floor of wet sand, water in its hollows; an island one can walk to
  { const f = bay; if (f > 0) { const sand = 0.28 + 0.5 * (vnoise(x / 34, z / 15, 514) - 0.5) + 0.12 * (vnoise(x / 6, z / 3, 515) - 0.5), o = Math.hypot(s - COAST.isle[0], d - COAST.isle[1]) + 14 * (vnoise(x / 40, z / 40, 516) - 0.5), isle = 74 * smooth(82, 6, o) ** 0.85 * (1 + 0.12 * (vnoise(x / 9, z / 9, 521) - 0.5)) - 0.5, flat = Math.max(sand - 0.012 * Math.max(0, d - 620), isle); if (d > 7) h = lerp(h, flat, f * smooth(7, 34, d)); else h = lerp(h, W, f * smooth(30, 8, off)); } }
  // the fjord's other wall, some 190 m away
  if (fj > 0) { const o = d - coastEdge(s) - 190 - 60 * (vnoise(s / 300, 7.5, 517) - 0.5); if (o > -20 && o < 2600) { const ends = smooth(2500, 1500, o + 500 * (fbm(s / 420, 3.5, 524, 2) - 0.5)); h = Math.max(h, -11 + ends * grown(s) * (11 + farWall(s, o, x, z)) - 11 * (1 - ends)); } }
  // the way itself
  h = lerp(h, W + 0.15 * (vnoise(x / 5, z / 5, 519) - 0.5), smooth(12, 6, off));
  return { h: sea + h, level: sea };
};
// ---- Great canyon ---------------------------------------------------------------------------------------------------------------------------------------------------------
/** The way starts and ends on the rim; between, it goes down to a broad bench in the wall, along it, and up again. */
export const CANYON = { bench: -118, river: -330, down: [1330, 2420], up: [3350, 4500], spring: 2620, town: 2950, /** A piece of the plain left standing by the rim: metres in, how thick it is (half), and how wide the gap to it is, where a rope bridge hangs. */ lookout: [1130, 22, 38], /** Where the bones of the great beast lie in the wall: that wall stands upright. */ bones: 2760 } as const;
export const canyonWay = (s: number) => line([[0, 0], [CANYON.down[0], 0], [CANYON.down[1], CANYON.bench], [CANYON.up[0], CANYON.bench], [CANYON.up[1], 0], [LONG, 0]], s);
/** The wall in steps, from the rim down: [metres out from the rim, height]. Hard beds stand upright, soft ones slope. */
const STEPS: [number, number][] = [[0, 0], [5, -34], [22, -44], [27, -76], [52, -92], [58, -118], [104, -122], [110, -168], [150, -190], [157, -236], [214, -262], [221, -306], [262, -330]];
/** How far the rim lies to the right of the way: on the rim close by; on the bench it is behind us, to the left. */
export const rimAt = (s: number) => { const t = s / 520 + 0.3 * (vnoise(s / 700, 1.5, 531) - 0.5), k = Math.floor(t), bay = 0.5 - 0.5 * Math.cos((t - k) * 6.2832), on = 15 + (60 + 70 * hash2(k, 1, 532)) * bay ** 1.6; return lerp(on, -84, smooth(CANYON.down[0], CANYON.down[0] + 420, s) * smooth(CANYON.up[1], CANYON.up[1] - 420, s)); };
/** How wide the canyon is there, and where in it (metres to the right of the way) its river runs. */
const wideAt = (s: number) => 560 + 160 * (vnoise(s / 900, 3.5, 535) - 0.5);
export const riverAt = (s: number) => rimAt(s) + wideAt(s) / 2 + 58 * Math.sin(s / 190 + 0.6) + 26 * Math.sin(s / 77);
/** Dry beds that come over the plain, cross the way in a shallow dip and go over the edge in a notch: metres in. */
export const DRY: readonly number[] = [430, 4760];
/** Stones that were left standing on the plain, of the canyon's own beds: metres in, metres to the right (less than 0: left), half as thick as, how high. */
export const LEFT: readonly (readonly [number, number, number, number])[] = [[250, -64, 11, 19], [296, -96, 7, 12], [745, -128, 15, 27], [4690, -78, 12, 22]];
const bedAt = (s: number, d: number) => { let k = 0; for (const q of DRY) k = Math.max(k, smooth(8.5 + 3 * vnoise(d / 30, q, 545), 2.5, Math.abs(s - q - 0.35 * d - 15 * Math.sin(d / 41) - 6 * Math.sin(d / 15)))); return k; };
/** What lies on the plain beside the way: ledges of bare rock, a hand to a man high, that run in long bent lines; the dry beds; the standing stones. */
function rimLand(s: number, d: number, x: number, z: number) {
  const off = smooth(9, 40, Math.abs(d)); let h = 0;
  if (d < 40) { const f = 5.5 * fbm(x / 170, z / 120, 546, 2) + 0.14 * vnoise(x / 13, z / 13, 547), i = Math.floor(f); h += 2.3 * (i + smooth(0.9, 0.98, f - i) - 2.7) * off * smooth(40, 14, d); }
  h -= bedAt(s, d) * (0.5 + 1.5 * off);
  for (const [ss, dd, R, H] of LEFT) { const o = Math.hypot(s - ss, d - dd); if (o > R * 3.4) continue; const rag = o + 0.42 * R * (vnoise(x / (R * 0.8), z / (R * 0.8), 548) - 0.5) + 1.6 * (vnoise(x / 3, z / 3, 549) - 0.5); h = Math.max(h, line([[0, H], [R * 0.62, H * 0.97], [R * 0.7, H * 0.6], [R * 0.95, H * 0.54], [R * 1.05, H * 0.2], [R * 2.1, H * 0.05], [R * 3, 0]], rag)); }
  return h;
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
  { const c = Math.floor(s / 330); for (let k = c - 1; k <= c + 1; k++) { if (hash2(k, 2, 540) > 0.72) continue; const ss = (k + 0.2 + 0.6 * hash2(k, 3, 540)) * 330, r = 31 + 40 * hash2(k, 4, 540) ** 2, dd0 = rimAt(ss) + 150 + 230 * hash2(k, 5, 540), /* (beside the river, never in its way: where it ran through one, it left a needle) */ run = riverAt(ss), dd = Math.abs(dd0 - run) < r + 78 ? run + (dd0 < run ? -1 : 1) * (r + 78) : dd0, o = Math.hypot(s - ss, d - dd), /* (its head stays flat and 40 m across: the fraying begins outside of that) */ q = o - r + 1.2 * rough * smooth(20, r, o) + 9 * (vnoise(Math.atan2(d - dd, s - ss) * 1.7 + 9, k + 0.5, 541) - 0.5) * smooth(20, r, o), H = -4 - 58 * hash2(k, 6, 540); if (q < 240) h = Math.max(h, q < 0 ? H + 1.6 * (vnoise(x / 13, z / 13, 542) - 0.5) - 3 * smooth(0.45, 0.7, vnoise(x / 24, z / 24, 543)) * smooth(-24, -8, q) : H + line(STEPS, q * 1.25)); } }
  // one stands close by the rim and as high as it, both edges of the gap between level and clean: a rope bridge hangs there
  { const [ss, r, gap] = CANYON.lookout, dd = rimAt(ss) + gap + r, a = Math.abs(s - ss); if (a < 60 && d > dd - gap - r - 30 && d < dd + 160) { const q = Math.hypot(s - ss, d - dd) - r + 0.4 * rough * smooth(6, 16, a), in1 = d - rimAt(ss), level = smooth(9, 5, a);
      const top = h; if (q < 190) h = Math.max(in1 > 0 && in1 < gap && a < 26 ? Math.min(h, prof(Math.min(in1, gap - in1) * 3)) : h, q < 0 ? 0 : line(STEPS, q * 1.7)); if (in1 <= 0 && in1 > -12) h = lerp(top, 0, level); } }
  // the river, in a bed of its own that winds
  const mid = d - riverAt(s), bed = CANYON.river - 6 * smooth(34, 14, Math.abs(mid)); h = Math.max(bed, h); if (Math.abs(mid) < 60) h = Math.min(h, lerp(bed, h, smooth(22, 60, Math.abs(mid))));
  // where the way is cut into the wall: a shelf with the wall over it on the left and the drop on the right; never a ditch between it and the wall
  if (s > CANYON.down[0] && s < CANYON.up[1] && d < 0 && d > -70) h = Math.max(h, W + 0.75 * Math.max(0, -d - 9));
  // (where the beast's bones lie: a level floor and an upright wall, both going over into what is beside them; the artist's numbers)
  { const by = smooth(75, 33, Math.abs(s - CANYON.bones)); if (by > 0 && d < -7 && d > -60) h = Math.max(lerp(h, W, by * smooth(20, 17.5, -d)), W + 30 * smooth(17.2, 18.9, -d) * by); }
  h = lerp(h, W - 0.5 * bedAt(s, 0) + 0.15 * (vnoise(x / 5, z / 5, 539) - 0.5), smooth(lerp(s < CANYON.down[0] || s > CANYON.up[1] ? 14 : 34, 11, smooth(3, 9, Math.abs(h - W))), 6, off));
  return { h: base + h, level: base + CANYON.river + 0.5 };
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
export const FLOOD = { lake: [1900, 2800], stair: [3650, 74, 27], channel: 270 } as const;
/** How thick the wood stands at a place (0 to 1): it leaves the lake open, and lanes of water between its stands. */
export const floodWood = (p: { x: number; z: number; s: number; d: number }) => { const o = Math.min(p.s - FLOOD.lake[0], FLOOD.lake[1] - p.s) + 90 * (vnoise(p.d / 130, 1.5, 571) - 0.5), lake = smooth(0, 60, o) * smooth(230, 170, Math.abs(p.d - 215) + 60 * (vnoise(p.s / 120, 2.5, 572) - 0.5)); /* (and the drowned stair stands free, with open water from the way to it) */ const by = smooth(38, 66, Math.hypot(p.s - FLOOD.stair[0], p.d - FLOOD.stair[1])) * (p.d > -4 && p.d < FLOOD.stair[1] ? smooth(26, 52, Math.abs(p.s - FLOOD.stair[0] + 0.5 * (p.d - FLOOD.stair[1]))) : 1); return by * (1 - lake) * smooth(0.36, 0.5, 0.6 * vnoise(p.x / 120, p.z / 120, 573) + 0.4 * vnoise(p.x / 38, p.z / 38, 574)) * smooth(44, 86, Math.hypot(p.s - FLOOD.stair[0], p.d - FLOOD.stair[1])); };
/** Where planks lead over a channel, by its number: metres in. */
export const floodPlanks = (k: number) => (k + 0.3 + 0.4 * hash2(k, 1, 575)) * FLOOD.channel;
export const flood: NewShape = ({ x, z, base, s, d }) => {
  const off = Math.abs(d), wood = floodWood({ x, z, s, d });
  // a floor of sand and leaves a man's height under the water, deeper where nothing grows; banks of mud that just come out
  let h = -3.4 + 1.5 * wood + 1.1 * (fbm(x / 60, z / 60, 576, 2) - 0.5); const bank = 0.6 * vnoise(x / 90, z / 90, 577) + 0.4 * vnoise(x / 27, z / 27, 578); h = lerp(h, 0.35 + 0.3 * vnoise(x / 6, z / 6, 579), smooth(0.66, 0.74, bank) * smooth(0.2, 0.5, wood));
  // the drowned stair is built (the artist's `drownedstair`, marks.ts): the floor lies level and low under it
  h = lerp(h, -2.6, smooth(38, 31, Math.hypot(s - FLOOD.stair[0], d - FLOOD.stair[1])));
  // the bank one walks on, three to eight metres wide, its edges eaten away; a channel through it now and then
  const k = Math.floor(s / FLOOD.channel), m = Math.min(...[k - 1, k, k + 1].map((q) => Math.abs(s - floodPlanks(q) - 5 * Math.sin(d / 21)))), W = 0.5 + 0.16 * (vnoise(x / 4, z / 4, 580) - 0.5);
  h = Math.max(h, lerp(-3.2, W, smooth(7.4, 2.4, off + 3.4 * (vnoise(x / 9, z / 9, 581) - 0.5) + 2 * (vnoise(x / 3, z / 3, 582) - 0.5)))); h = lerp(h, Math.min(h, -1.7), smooth(7.5, 4, m));
  return { h: base + h, level: base };
};
export const NEW: Record<string, NewShape> = { coast, canyon, moor, flood };
void c1;
