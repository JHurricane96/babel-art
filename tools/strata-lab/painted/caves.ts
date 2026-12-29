// The tunnel through the glowing caves (the owner, 2026-12-25: "Maybe if a route organically had to climb/go in to a tunnel (with the underground glowing caves for example) it would look better"; "Both" to it and to the pass).
// A ridge closes off the whole land, and the road goes in where the river comes out of it. Behind the first bend it glows; then a great hall with a lake, an island in its middle under the one hole in the roof; and out on the other
// side into another country. (The concept session's measures: recipes/road-height.md on its branch.) The land tells the floor and the walls, as a cut in the ridge; the roof over it is a shape of its own (`caveRoof`), as over the
// canyon's dwellings (canyon.ts). It is laid out anew each day (lands/score.ts), as `CAVE`. Metres in, metres to the side, as in newlands.ts.
import { fbm, hash2, smooth, vnoise } from "../vista/common";
import { type LandOf, Dice, chosen, dayOf } from "./lands/score";
import type { NewShape } from "./newlands";

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const line = (P: [number, number][], t: number) => { if (t <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (t < P[i][0]) return lerp(P[i - 1][1], P[i][1], (t - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); return P[P.length - 1][1]; };
/** How many metres of it are told (the others have 5000). */
export const CAVE_LONG = 3300;
/** A hall: from, to; its middle and half as long as it is; how far to the side its middle lies, half its width, how high it is. */
export interface Hall { from: number; to: number; mid: number; reach: number; d: number; w: number; high: number }
/** The caves of a day. Their sentence: ONE GOES THROUGH A MOUNTAIN, PAST LIGHT THAT GROWS. The day's: where the road goes in and comes out, its bends, one hall or two, what the great one holds (`kind`: a lake from wall to wall, a lake on one side, or
 * dry ground with a pool round the island), whether the road goes over the island under the hole in the roof or past it, where the light stands, whether somebody lives there. */
export interface Cave {
  seed: number; go: number; n: number; kind: "lake" | "shore" | "pools";
  /** Where the road goes in and comes out; the passages' half width and height; how high the land is over it; how high the water stands against the way before it. */
  mouth: number; out: number; half: number; high: number; ridge: number; lake: number;
  halls: Hall[]; great: Hall;
  /** Where the hole in the roof is, how wide, how wide the island under it; where the ray of day falls (from there). */
  mid: number; hd: number; hole: number; isle: number; foot: [number, number];
  /** The road's line inside: metres in, metres to the side; between them it goes over softly. To which side of it the river runs, and dry ground lies. */
  line: [number, number][]; river: 1 | -1; dry: 1 | -1;
  caps: Cap[]; lamps: { t: number; i: number; s: number; d: number }[]; huts: [s: number, d: number, seed: number, round: number][];
}
/** A group of toadstools: metres into the country, metres to the side, how high the highest is (m), whether they stand in water, and how they are turned. */
export interface Cap { s: number; d: number; h: number; wet?: boolean; round?: number }
export let CAVE: Cave;
/** How far to the side the road runs inside. */
export const caveLine = (s: number, C = CAVE) => { const l = C.line; if (s <= l[0][0]) return 0; for (let i = 1; i < l.length; i++) if (s < l[i][0]) return lerp(l[i - 1][1], l[i][1], smooth(l[i - 1][0], l[i][0], s)); return 0; };
/** Half as wide as a hall is there (0: outside it). */
const wideAt = (h: Hall, s: number) => h.w * Math.sqrt(Math.max(0, 1 - ((s - h.mid) / (h.reach + 26)) ** 2));
/** The hall one is in there, if any, and half its width. */
export const hallAt = (s: number, C = CAVE): { h: Hall; W: number } | undefined => { for (const h of C.halls) { const W = wideAt(h, s); if (W > 0) return { h, W }; } return undefined; };
/** How far within the cave a place is (m; less than 0: in the rock). */
export function caveIn(s: number, d: number, C = CAVE): number {
  if (s < C.mouth - 160 || s > C.out + 160) return -1e3;
  const rag = 6 * (vnoise(s / 17, d / 17 + 40, 720 + C.n) - 0.5) + 2.6 * (vnoise(s / 5.5, d / 5.5 + 90, 721 + C.n) - 0.5), mouth = 9 * smooth(60, 0, s - C.mouth) + 9 * smooth(60, 0, C.out - s),
    passage = C.half + mouth - Math.abs(d - caveLine(s, C)) + 0.6 * rag, at = hallAt(s, C), hall = at ? at.W - Math.abs(d - at.h.d) + (2.2 * rag + 26 * (vnoise(s / 70, Math.sign(d - at.h.d) * 3.5 + 20, 722 + C.n) - 0.5)) * Math.min(1, at.h.w / 130) : -1e3;
  // (and the edge where a passage's wall goes over into the hall's is rounded: sharp, one flat mesh stood in it as a pale wedge, 29 December 2026)
  const near = Math.max(0, 7 - Math.abs(passage - hall)); return Math.max(passage, hall) + (near * near) / 28;
}
/** The ridge's own surface over the way (m): steep where the road goes in, with a broad shelf over the mouth; no roof is thinner than its rock. */
export function ridgeAt(s: number, d: number, x: number, z: number): number {
  const on = Math.abs(d), bow = 70 * (fbm(d / 640 + 3, 1.5, 723 + CAVE.n, 2) - 0.5) + 26 * (vnoise(d / 120, 2.5, 724 + CAVE.n) - 0.5), a = s - CAVE.mouth - bow * smooth(46, 170, on), b = CAVE.out - s - 0.7 * bow * smooth(46, 170, on),
    rough = 1 - Math.abs(2 * vnoise(x / 58, z / 58, 725) - 1), top = CAVE.ridge * (0.62 + 0.7 * fbm(x / 520, z / 520, 726, 3)) + 24 * rough,
    // (a foot of what has fallen down, which leaves the road and the river free; walls with ledges between them, that come and go along it; ribs)
    foot = smooth(24, 74, on), rib = 26 * (vnoise(d / 46, 6.5, 741 + CAVE.n) - 0.5) + 11 * (vnoise(x / 17, z / 17, 727) - 0.5), ledge = 0.5 + 0.5 * smooth(0.35, 0.7, vnoise(d / 150, 9.5, 742 + CAVE.n)), l1 = 58 + 50 * vnoise(d / 190, 4.5, 743 + CAVE.n), l2 = l1 + 34 + 60 * vnoise(d / 230, 7.5, 744 + CAVE.n),
    face = (q0: number) => { const q = q0 + rib * smooth(6, 40, Math.max(0, on - 40) + Math.max(0, q0)); return line([[-150, 0], [-30, 11 * foot], [-2, 26 * foot], [2, 40], [12, l1], [12 + 34 * ledge, l1 + 9], [22 + 34 * ledge, l2], [60 + 40 * ledge, l2 + 16], [200, 236], [430, 300]], q); };
  // (the lesser of its front, its back and its top)
  const h = Math.min(face(a), face(b)); return Math.min(h, lerp(h, top, 0.8));
}
/** How far off the road the lake's shore lies in a hall with a lake on one side: here at one's feet, there 26 m off (it went along the road as straight as a quay, 29 December 2026). */
const shoreOff = (s: number, C = CAVE) => 27 * smooth(0.3, 0.72, vnoise(s / 58, 8.5, 753 + C.n));
/** How high the floor is over the way's own height before the ridge. */
function floorAt(s: number, d: number, x: number, z: number, inside: number): number {
  const C = CAVE, l = caveLine(s), off = Math.abs(d - l), at = hallAt(s), H = at?.h, W = at?.W ?? 0, hall = H && s > H.from - 8 && s < H.to + 8 ? smooth(24, 46, W) : 0, bumps = 0.5 * (vnoise(x / 6, z / 6, 728) - 0.5), low = C.lake - 4.5, wild = 14 * (vnoise(x / 24, z / 24, 729) - 0.5);
  // in the hall: water, its shore under the walls, the causeway, and the island it goes over
  let h = lerp(low, 2.4 + 3 * bumps, smooth(26, 5, inside + wild));
  if (H === C.great) {
    const o = Math.hypot(s - C.mid, d - C.hd); h = Math.max(h, lerp(low, 2.9 + bumps, smooth(C.isle + 7, C.isle - 5, o + 6 * (vnoise(x / 9, z / 9, 730) - 0.5))));
    // (dry ground on one side of the road; or everywhere but round the island)
    if (C.kind !== "lake") h = Math.max(h, lerp(low, 0.35 + 1.4 * bumps + 1.6 * smooth(0.5, 0.8, vnoise(x / 19, z / 19, 747)), C.kind === "shore" ? smooth(-3, 11, (d - l) * C.dry + 0.8 * wild + shoreOff(s, C)) : smooth(C.isle + 24, C.isle + 38, o + 1.3 * wild)));
  } else h = Math.max(h, 0.3 + 1.2 * bumps + 1.8 * smooth(0.5, 0.8, vnoise(x / 17, z / 17, 748)) * smooth(5, 14, off));
  h = Math.max(h, lerp(low, 0.25, smooth(8.5, 3.6, off + 1.4 * (vnoise(x / 4, z / 4, 731) - 0.5))));
  // in the passage: level, the river beside the road on the way in, dry on the way out
  const dry = 0.1 + bumps * smooth(2, 7, off), wet = s < C.great.mid ? smooth(4.4, 2.6, Math.abs((d - l) * C.river - 11)) : 0;
  if (H && H !== C.great) h = lerp(h, C.lake - 1.6, wet);
  // (what has fallen from the vault lies along its foot, as high as the vault is not painted as rock (cavelight.ts: under some 4 m, where people and toadstools are), nor by the road)
  const fallen = 4.4 * smooth(9.5, 1.5, inside) * (0.75 + 0.5 * vnoise(x / 9, z / 9, 754)) * (wet > 0 && off > 11 ? smooth(11.5, 14.5, off) : smooth(7, 11.5, off) * (1 - wet)); // (on the river's far bank down to the water)
  // (the road itself goes evenly, up on to the island and down again: it took its edge in a step)
  const o = Math.hypot(s - C.mid, l - C.hd), road = 0.2 + 2.6 * smooth(C.isle + 13, C.isle - 11, o); return lerp(lerp(lerp(dry, C.lake - 1.6, wet), h, hall) + fallen, road + 0.4 * bumps, smooth(6.4, 3.4, off));
}
/** The ravine that leads up to the ridge, and the one that leads away from it: how near the rock one is (0 at the country's edge, 1 where the road goes in or comes out), how wide its floor is to a side of the way (m), and how high its walls
 * stand. (The owner, 2026-12-26: "glowing caverns is great, but entrance and exit are plain": a meadow lay before it, and one saw the mouth from a kilometre off.) */
export function ravine(s: number, d: number, x: number, z: number): { near: number; half: number; high: number } {
  const near = s < CAVE.great.mid ? smooth(-250, CAVE.mouth - 90, s) : smooth(CAVE_LONG + 380, CAVE.out + 240, s), out = 46 * (vnoise(s / 85, Math.sign(d) * 3.5 + 9, 750 + CAVE.n) - 0.5) + 16 * (vnoise(x / 24, z / 24, 751) - 0.5);
  return { near, half: lerp(210, 40, near) + (s < CAVE.great.mid && d * CAVE.river > 0 ? 30 : 0) + out * lerp(1.6, 0.8, near), high: lerp(8, 96, near) * (0.75 + 0.5 * vnoise(s / 140, Math.sign(d) * 2.5 + 4, 752 + CAVE.n)) };
}
/** The river before the ridge: how far one is from its middle (m). It comes out of the mouth beside the road. */
export const riverOff = (s: number, d: number) => Math.abs(-d * CAVE.river + 11 + 27 * smooth(CAVE.mouth - 20, CAVE.mouth - 260, s) + 15 * Math.sin(s / 88) * smooth(CAVE.mouth - 60, CAVE.mouth - 300, s));
/** How high the way lies: level up to the ridge and through it, then down into the next country. */
export const caveWay = (s: number) => -22 * smooth(CAVE.out + 60, CAVE_LONG, s);
/** Whether the land is cut out there: in the cave and some way behind the vault's own wall, so that no cliff of the land stands before it. Told along the way as well as across it: where a hall ends its wall stands across the way, and 7 m across were 3 m along (its foot
 * was bare slabs and pointed teeth, 29 December 2026). Not at the two mouths, where one sees it from outside. `inside`: `caveIn` there. */
export function caveOpen(s: number, d: number, inside: number, least = 0): boolean {
  if (inside > least) return true;
  const back = smooth(14, 44, s - CAVE.mouth) * smooth(14, 44, CAVE.out - s); if (inside > least - 7 * back) return true;
  return back > 0.99 && (caveIn(s - 8, d) > 0 || caveIn(s + 8, d) > 0);
}
export const caves: NewShape = ({ x, z, base, s, d }) => {
  const off = Math.abs(d), inside = caveIn(s, d), W = caveWay(s), before = smooth(CAVE.mouth + 10, CAVE.mouth - 40, s);
  // (the land is cut out some way behind the vault's own wall: cut at the wall itself, its cliff stood before the vault wherever a hall ends, one flat board to each square of the ground; 29 December 2026. Not at the two mouths, where one sees it from outside)
  if (s > CAVE.mouth - 30 && s < CAVE.out + 30 && caveOpen(s, d, inside) && s > CAVE.mouth - 30 && s < CAVE.out + 30) return { h: base + floorAt(s, d, x, z, inside), level: base + CAVE.lake };
  // the land before it and behind it: meadows that swell, higher away from the road
  const swell = 34 * (fbm(x / 330, z / 330, 732, 3) - 0.4) * smooth(50, 300, off) + 1.2 * (vnoise(x / 14, z / 14, 733) - 0.5) * smooth(4, 20, off);
  // (its walls: a slope of what has fallen, a wall, a ledge with trees on it, and a wall again)
  const { near, half, high } = ravine(s, d, x, z), up = off - half, wall = high * line([[0, 0], [0.22, 0.16], [0.34, 0.5], [0.56, 0.58], [0.68, 0.9], [1, 1]], up / lerp(190, 78, near));
  let h = W + 0.8 + swell * lerp(1, 0.4, near) + 22 * smooth(90, 700, off) + wall;
  const r = riverOff(s, d); if (before > 0) h = lerp(h, Math.min(h, lerp(CAVE.lake - 2.2, h, smooth(8, 24, r))), before);
  h = lerp(h, W + 0.1, smooth(9, 2.4, off) * (s < CAVE.mouth || s > CAVE.out ? 1 : 0));
  // the ridge
  const rock = ridgeAt(s, d, x, z); if (rock > 0.5) h = Math.max(h, h * smooth(40, 0, rock) + rock);
  // (blocks at its foot)
  { const C = 34, c = Math.floor(x / C), q = Math.floor(z / C), fell = Math.max(smooth(150, 30, Math.min(Math.abs(CAVE.mouth - s), Math.abs(s - CAVE.out))), 0.8 * near * smooth(40, 6, Math.abs(up))); if (hash2(c, q, 734) < 0.34 * fell && off > 30 && r > 16) { const R = 2 + 5 * hash2(c, q, 735), o = Math.hypot(x - (c + 0.5) * C, z - (q + 0.5) * C) + 1.6 * (vnoise(x / 2.4, z / 2.4, 736) - 0.5); h += 0.9 * R * smooth(R, 0.5 * R, o); } }
  return { h: base + h, level: r < 26 && before > 0.5 ? base + CAVE.lake : -1e9 };
};
/** The roof over a place in the cave, over the way's own height before the ridge: its upper side, which is the ridge's, and its lower one. Undefined where there is none: under the open sky, in the rock (from `lap` m on), and in the hole. */
export function caveRoof(s: number, d: number, x: number, z: number, lap = 7): { top: number; under: number } | undefined {
  const inside = caveIn(s, d); if (inside < -lap) return;
  const hole = Math.hypot(s - CAVE.mid, d - CAVE.hd) + 3.5 * (vnoise(x / 6, z / 6, 737) - 0.5); if (hole < CAVE.hole) return;
  const at = hallAt(s), W = at?.W ?? 0, hall = at ? smooth(20, Math.min(90, 0.85 * at.h.w), W) : 0, wide = lerp(CAVE.half + 2, Math.max(CAVE.half, W), hall), t = Math.min(1, Math.max(0, inside - 2.8) / wide), arch = Math.sqrt(1 - (1 - t) ** 2),
    drips = hall * 15 * smooth(0.62, 0.95, vnoise(x / 13, z / 13, 738)) * smooth(0.1, 0.4, t) * smooth(CAVE.hole + 16, CAVE.hole + 52, hole), rough = 2.6 * (vnoise(x / 7, z / 7, 739) - 0.5) + 5 * hall * (vnoise(x / 31, z / 31, 740) - 0.5),
    under = -4.5 + (lerp(CAVE.high, at?.h.high ?? CAVE.high, hall) + 4.5) * arch * (1 + 0.16 * smooth(CAVE.hole + 60, CAVE.hole, hole)) + rough * smooth(0, 0.3, t) - drips, top = ridgeAt(s, d, x, z),
    // (its foot leans out: it rose 20 m within the first 3, and where that met the floor the net's lines stood as a row of teeth)
    foot = Math.min(under, -4.5 + 2.4 * Math.max(0, inside) + 0.04 * Math.max(0, inside) ** 2);
  return top > foot + 1.5 ? { top, under: foot } : undefined;
}

// ---- How a day is laid out ------------------------------------------------------------------------------------------------------------------------------------------------
const KINDS = ["lake", "shore", "pools"] as const;
function lay(seed: number, go: number): Cave {
  // (it comes on two days of every four: which kind it is goes round, and so does where the smaller halls lie. The road comes out near the country's end: 1.5 km of plain meadow lay behind it, 2026-12-29)
  const day = dayOf(seed), nth = 2 * Math.floor(day / 4) + (((day % 4) + 4) % 4 & 1), D = new Dice(Math.imul(seed % 1e8, 6373) + go * 104729 + 29), kind = KINDS[((nth % 3) + 3) % 3], second = (["both", "two before", "after", "both", "two after", "before"] as const)[((nth % 6) + 6) % 6], turn = D.chance(0.5) ? 1 : -1,
    halls: Hall[] = [], line: [number, number][] = [], half = D.from(16.5, 20.5), small = () => ({ long: D.from(140, 225), w: D.from(54, 86), high: D.from(36, 48) }), big = { long: D.from(460, 680), w: D.from(112, 176), high: D.from(50, 72) },
    list = [...Array.from({ length: { both: 1, before: 1, "two before": 2, after: 0, "two after": 0 }[second] }, small), big, ...Array.from({ length: { both: 1, after: 1, "two after": 2, before: 0, "two before": 0 }[second] }, small)], ways = Array.from({ length: list.length + 1 }, () => D.from(135, 215)), all = list.reduce((a, q) => a + q.long, 0) + ways.reduce((a, q) => a + q, 0), mouth = D.from(Math.max(860, 2560 - all), Math.max(880, 2920 - all));
  let s = mouth, v = 0, hand = turn; line.push([mouth - 20, 0]);
  list.forEach((q, i) => {
    // (a bend that hides the hall one comes to; through it, or along one of its walls)
    s += ways[i]; const a = v + hand * D.from(0.19, 0.25) * ways[i] * (i ? 0.8 : 1), over = q === big ? (D.chance(0.6) ? -a * D.from(0.7, 1.25) : a * D.from(0.4, 1.1)) : a + hand * D.from(-18, 6), from = s, to = s + q.long; line.push([from + 12, a]);
    const mid = (from + to) / 2, h: Hall = { from, to, mid, reach: q.long / 2, d: q === big ? 0 : (a + over) / 2, w: q.w, high: q.high }; halls.push(h); line.push([to - 12, over]); v = over; s = to; hand = v > 0 ? -1 : 1;
  });
  const out = s + ways[ways.length - 1], great = halls[list.indexOf(big)], C = { seed, go, n: 1000 * D.whole(1, 9000), kind, mouth, out, half, high: D.from(23, 27), ridge: D.from(205, 290), lake: -1.7, halls, great, line, river: D.chance(0.5) ? 1 : -1, dry: D.chance(0.5) ? 1 : -1, hole: D.from(11.5, 19), isle: D.from(25, 34), caps: [], lamps: [], huts: [] } as unknown as Cave;
  line.push([out + 20, 0]);
  C.mid = great.mid + D.from(-0.14, 0.14) * big.long; const l = caveLine(C.mid, C), over = kind === "lake" && D.chance(0.55); C.hd = over ? l : l + (kind === "shore" ? -C.dry : l > 0 ? -1 : 1) * D.from(46, Math.max(50, 0.42 * great.w)); C.foot = [D.from(-9, 9), D.pick([-1, 1]) * D.from(9, 15)];
  // ---- the light: toadstools in every passage and hall, more of them the further in; none in the rock, in the road or on the island
  const wets = (s: number, d: number) => kind === "lake" ? true : kind === "shore" ? (d - caveLine(s, C)) * C.dry < -9 - shoreOff(s, C) : Math.abs(Math.hypot(s - C.mid, d - C.hd) - C.isle - 12) < 8,
    // (none on the shore's very line, nor in the river: half under water, only their caps looked out)
    cap = (from: number, to: number, side: number, h0: number, h1: number, inHall?: Hall) => { for (let i = 0; i < 50; i++) { const s = D.from(from, to), h = D.from(h0, h1), at = caveLine(s, C), sign = D.chance(0.5) ? 1 : -1, d = inHall ? inHall.d + D.from(-0.92, 0.92) * side : at + sign * D.from(8.6, side), off = Math.abs(d - at); if (off < 0.85 * h + 3.6 || [[-0.8 * h, 0], [0.8 * h, 0], [0, 0.8 * h], [0, -0.8 * h], [0, 0]].some(([a, b]) => caveIn(s + a, d + b, C) < 2 + 0.25 * h) || (inHall === great && Math.hypot(s - C.mid, d - C.hd) < C.isle + 0.9 * h + 4) || (kind === "shore" && inHall === great && Math.abs((d - at) * C.dry + shoreOff(s, C) + 2) < 7) || (s < great.mid && inHall !== great && Math.abs((d - at) * C.river - 11) < 5.2) || (kind === "pools" && inHall === great && Math.abs(Math.hypot(s - C.mid, d - C.hd) - C.isle - 30) < 11) || C.caps.some((q) => Math.hypot(q.s - s, q.d - d) < 1.1 * (q.h + h) + 6)) continue; C.caps.push({ s, d, h, round: D.from(0, 6.28), ...(inHall === great && wets(s, d) ? { wet: true } : {}) }); return; } };
  let at = mouth + 30; for (const h of halls) { for (let q = at; q < h.from - 20; q += 62) cap(q, Math.min(h.from, q + 50), 11.5, 3.6, 5.6); const many = h === great ? D.whole(8, 11) : D.whole(4, 7); for (let i = 0; i < many; i++) cap(h.from + 20, h.to - 20, h.w, h === great ? 6.5 : 5, h === great ? 14 : 10, h); at = h.to + 20; } for (let q = at; q < out - 50; q += 74) cap(q, Math.min(out - 30, q + 60), 11.5, 3.4, 5.2);
  // ---- lamps by the road, to its right and to its left by turns
  const every = Math.max(60, (out - mouth) / 19); C.lamps = [0, 1, 2].flatMap((t) => Array.from({ length: 30 }, (_, i) => mouth + 46 + every * i).filter((s, i) => i % 3 === t && s < out - 20 && Math.hypot(s - C.mid, caveLine(s, C) - C.hd) > C.isle + 3).map((s, i) => ({ t, i, s, d: caveLine(s, C) + ((i + t) % 2 ? 3.7 : -3.7) })));
  // ---- and who lives by the water: huts on stilts, close together under a wall
  if (kind !== "pools" && D.chance(0.72)) { const n = D.whole(4, 7); for (let t = 0; t < 40 && C.huts.length < 3; t++) { C.huts = []; const s0 = D.from(great.from + 70, great.to - 70), d0 = D.from(-0.75, 0.75) * great.w; for (let i = 0; i < 60 && C.huts.length < n; i++) { const s = s0 + D.from(-60, 60), d = d0 + D.from(-20, 20); if (caveIn(s, d, C) > 20 && wets(s, d) && Math.abs(d - caveLine(s, C)) > 26 && Math.hypot(s - C.mid, d - C.hd) > C.isle + 18 && C.caps.every((q) => Math.hypot(q.s - s, q.d - d) > q.h + 9) && C.huts.every((q) => Math.hypot(q[0] - s, q[1] - d) > 18)) C.huts.push([s, d, C.huts.length % 4, (d > caveLine(s, C) ? 3.1 : 0) + D.from(-0.4, 0.4)]); } } if (C.huts.length < 3) C.huts = []; }
  return C;
}
const faults = (C: Cave): string[] => {
  const out: string[] = [], inHalls = C.halls.filter((h) => C.caps.filter((q) => q.s > h.from && q.s < h.to).length < 3); if (inHalls.length) out.push("a dark hall"); if (C.out > 2960) out.push("no room behind it");
  for (let s = C.mouth; s < C.out; s += 10) { if (caveIn(s, caveLine(s, C), C) < 9) { out.push("the road too near the rock"); break; } if (Math.abs(caveLine(s + 10, C) - caveLine(s, C)) > 4.3) { out.push("a sharp bend"); break; } }
  if (caveIn(C.mid, C.hd, C) < C.isle + 14) out.push("the island in the wall"); return out;
};
export const CAVELAND: LandOf<Cave> = { name: "Glowing caves", lay, faults };
export function setCave(seed: number, go?: number): number { if (CAVE?.seed !== seed || (go !== undefined && CAVE.go !== go)) CAVE = go === undefined ? chosen(CAVELAND, seed).score : lay(seed, go); return CAVE.go; }

// (never without one, so that whoever asks on a day without this land gets an answer and not an error)
setCave(20261228);
