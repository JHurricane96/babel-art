// The tunnel through the glowing caves (the owner, 2026-12-25: "Maybe if a route organically had to climb/go in to a tunnel (with the underground glowing caves for example) it would look better"; "Both" to it and to the pass).
// A ridge closes off the whole land, and the road goes in where the river comes out of it. Behind the first bend it glows; then a great hall with a lake, an island in its middle under the one hole in the roof; and out on the other
// side into another country. (The concept session's measures: recipes/road-height.md on its branch.) The land tells the floor and the walls, as a cut in the ridge; the roof over it is a shape of its own (`caveRoof`), as over the
// canyon's dwellings (canyon.ts). Metres in, metres to the side, as in newlands.ts.
import { fbm, hash2, smooth, vnoise } from "../vista/common";
import type { NewShape } from "./newlands";

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const line = (P: [number, number][], t: number) => { if (t <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (t < P[i][0]) return lerp(P[i - 1][1], P[i][1], (t - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); return P[P.length - 1][1]; };
/** `long`: how many metres of it are told (the others have 5000). `mouth`, `out`: where the road goes in and comes out. `hall`: from, to. `half`: a passage's half width; `high`: how high it is, and the hall. `ridge`: how high the land is over
 * it. `lake`: how high the water stands against the way before it. `isle`: the island in the hall (how wide); `hole`: how wide the hole over it. */
export const CAVE = { long: 3300, mouth: 1300, out: 2260, hall: [1480, 2050], half: 18, high: [25, 66], ridge: 250, lake: -1.7, isle: 31, hole: 15 } as const;
const MID = (CAVE.hall[0] + CAVE.hall[1]) / 2, REACH = (CAVE.hall[1] - CAVE.hall[0]) / 2;
/** How far to the side the road runs inside: a bend to the right that hides the hall, over the lake from one side to the other, and a bend back out. */
export const caveLine = (s: number) => 46 * smooth(CAVE.mouth - 20, CAVE.hall[0] + 10, s) - 92 * smooth(CAVE.hall[0] + 40, CAVE.hall[1] - 40, s) + 46 * smooth(CAVE.hall[1] - 10, CAVE.out + 20, s);
/** Half as wide as the hall is there (0: outside it). */
export const hallAt = (s: number) => 168 * Math.sqrt(Math.max(0, 1 - ((s - MID) / (REACH + 26)) ** 2));
/** How far within the cave a place is (m; less than 0: in the rock). */
export function caveIn(s: number, d: number): number {
  if (s < CAVE.mouth - 160 || s > CAVE.out + 160) return -1e3;
  const rag = 6 * (vnoise(s / 17, d / 17 + 40, 720) - 0.5) + 2.6 * (vnoise(s / 5.5, d / 5.5 + 90, 721) - 0.5), mouth = 9 * smooth(60, 0, s - CAVE.mouth) + 9 * smooth(60, 0, CAVE.out - s),
    passage = CAVE.half + mouth - Math.abs(d - caveLine(s)) + 0.6 * rag, W = hallAt(s), hall = W > 0 ? W - Math.abs(d) + 2.2 * rag + 26 * (vnoise(s / 70, Math.sign(d) * 3.5 + 20, 722) - 0.5) : -1e3;
  return Math.max(passage, hall);
}
/** The ridge's own surface over the way (m): steep where the road goes in, with a broad shelf over the mouth; no roof is thinner than its rock. */
export function ridgeAt(s: number, d: number, x: number, z: number): number {
  const on = Math.abs(d), bow = 70 * (fbm(d / 640 + 3, 1.5, 723, 2) - 0.5) + 26 * (vnoise(d / 120, 2.5, 724) - 0.5), a = s - CAVE.mouth - bow * smooth(20, 160, on), b = CAVE.out - s - 0.7 * bow * smooth(20, 160, on),
    rough = 1 - Math.abs(2 * vnoise(x / 58, z / 58, 725) - 1), top = CAVE.ridge * (0.62 + 0.7 * fbm(x / 520, z / 520, 726, 3)) + 24 * rough,
    // (a foot of what has fallen down, which leaves the road and the river free; walls with ledges between them, that come and go along it; ribs)
    foot = smooth(24, 74, on), rib = 26 * (vnoise(d / 46, 6.5, 741) - 0.5) + 11 * (vnoise(x / 17, z / 17, 727) - 0.5), ledge = 0.5 + 0.5 * smooth(0.35, 0.7, vnoise(d / 150, 9.5, 742)), l1 = 58 + 50 * vnoise(d / 190, 4.5, 743), l2 = l1 + 34 + 60 * vnoise(d / 230, 7.5, 744),
    face = (q0: number) => { const q = q0 + rib * smooth(6, 40, on + Math.max(0, q0)); return line([[-150, 0], [-30, 11 * foot], [-2, 26 * foot], [2, 40], [12, l1], [12 + 34 * ledge, l1 + 9], [22 + 34 * ledge, l2], [60 + 40 * ledge, l2 + 16], [200, 236], [430, 300]], q); };
  // (the lesser of its front, its back and its top)
  const h = Math.min(face(a), face(b)); return Math.min(h, lerp(h, top, 0.8));
}
/** How high the floor is over the way's own height before the ridge. */
function floorAt(s: number, d: number, x: number, z: number, inside: number): number {
  const off = Math.abs(d - caveLine(s)), W = hallAt(s), hall = W > 0 && s > CAVE.hall[0] - 8 && s < CAVE.hall[1] + 8 ? smooth(24, 46, W) : 0, bumps = 0.5 * (vnoise(x / 6, z / 6, 728) - 0.5);
  // in the hall: water, its shore under the walls, the causeway, and the island it goes over
  let h = lerp(CAVE.lake - 4.5, 2.4 + 3 * bumps, smooth(26, 5, inside + 14 * (vnoise(x / 24, z / 24, 729) - 0.5))); h = Math.max(h, lerp(CAVE.lake - 4.5, 2.9 + bumps, smooth(CAVE.isle + 7, CAVE.isle - 5, Math.hypot(s - MID, d) + 6 * (vnoise(x / 9, z / 9, 730) - 0.5))));
  h = Math.max(h, lerp(CAVE.lake - 4.5, 0.25, smooth(8.5, 3.6, off + 1.4 * (vnoise(x / 4, z / 4, 731) - 0.5))));
  // in the passage: level, the river beside the road on the way in, dry on the way out
  const dry = 0.1 + bumps * smooth(2, 7, off) + 3 * smooth(5, 0, inside), wet = s < MID ? smooth(4.4, 2.6, Math.abs(d - caveLine(s) + 11)) : 0;
  return lerp(lerp(dry, CAVE.lake - 1.6, wet), h, hall);
}
/** The ravine that leads up to the ridge, and the one that leads away from it: how near the rock one is (0 at the country's edge, 1 where the road goes in or comes out), how wide its floor is to a side of the way (m), and how high its walls
 * stand. (The owner, 2026-12-26: "glowing caverns is great, but entrance and exit are plain": a meadow lay before it, and one saw the mouth from a kilometre off.) */
export function ravine(s: number, d: number, x: number, z: number): { near: number; half: number; high: number } {
  const near = s < MID ? smooth(-250, CAVE.mouth - 90, s) : smooth(CAVE.long + 380, CAVE.out + 240, s), out = 46 * (vnoise(s / 85, Math.sign(d) * 3.5 + 9, 750) - 0.5) + 16 * (vnoise(x / 24, z / 24, 751) - 0.5);
  return { near, half: lerp(210, 40, near) + (s < MID && d < 0 ? 30 : 0) + out * lerp(1.6, 0.8, near), high: lerp(8, 96, near) * (0.75 + 0.5 * vnoise(s / 140, Math.sign(d) * 2.5 + 4, 752)) };
}
/** The river before the ridge: how far one is from its middle (m). It comes out of the mouth on the left. */
export const riverOff = (s: number, d: number) => Math.abs(d + 11 + 27 * smooth(CAVE.mouth - 20, CAVE.mouth - 260, s) + 15 * Math.sin(s / 88) * smooth(CAVE.mouth - 60, CAVE.mouth - 300, s));
/** How high the way lies: level up to the ridge and through it, then down into the next country. */
export const caveWay = (s: number) => -22 * smooth(CAVE.out + 60, CAVE.long, s);
export const caves: NewShape = ({ x, z, base, s, d }) => {
  const off = Math.abs(d), inside = caveIn(s, d), W = caveWay(s), before = smooth(CAVE.mouth + 10, CAVE.mouth - 40, s);
  if (inside > 0 && s > CAVE.mouth - 30 && s < CAVE.out + 30) return { h: base + floorAt(s, d, x, z, inside), level: base + CAVE.lake };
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
  const hole = Math.hypot(s - MID, d) + 3.5 * (vnoise(x / 6, z / 6, 737) - 0.5); if (hole < CAVE.hole) return;
  const W = hallAt(s), hall = smooth(20, 90, W), wide = lerp(CAVE.half + 2, Math.max(CAVE.half, W), hall), t = Math.min(1, Math.max(0, inside - 2.8) / wide), arch = Math.sqrt(1 - (1 - t) ** 2),
    drips = hall * 15 * smooth(0.62, 0.95, vnoise(x / 13, z / 13, 738)) * smooth(0.1, 0.4, t) * smooth(CAVE.hole + 16, CAVE.hole + 52, hole), rough = 2.6 * (vnoise(x / 7, z / 7, 739) - 0.5) + 5 * hall * (vnoise(x / 31, z / 31, 740) - 0.5),
    under = -4.5 + (lerp(CAVE.high[0], CAVE.high[1], hall) + 4.5) * arch * (1 + 0.16 * smooth(CAVE.hole + 60, CAVE.hole, hole)) + rough * smooth(0, 0.3, t) - drips, top = ridgeAt(s, d, x, z);
  return top > under + 1.5 ? { top, under } : undefined;
}
/** The toadstools: groups of them, metres into the country, metres to the side, how high the highest is (m), whether they stand in the lake, and how they are turned: by the walls so that no cap is stuck in the rock. Seen ahead one behind the other: at the first bend, along the hall's shore, by the way out. */
export const CAPS: { s: number; d: number; h: number; wet?: boolean; round?: number }[] = [
  { s: 1392, d: caveLine(1392) + 10, h: 5, round: 2.2 }, { s: 1446, d: caveLine(1446) - 13, h: 6.5, round: 0 }, { s: 1478, d: caveLine(1478) + 8, h: 8.5, round: 0 },
  { s: 1540, d: 8, h: 8, wet: true }, { s: 1548, d: 84, h: 10, wet: true }, { s: 1612, d: -34, h: 12, wet: true }, { s: 1676, d: -88, h: 14, wet: true }, { s: 1706, d: 52, h: 6.5, wet: true },
  { s: 1822, d: 62, h: 11, wet: true }, { s: 1846, d: -74, h: 12, wet: true }, { s: 1902, d: 26, h: 8, wet: true }, { s: 1936, d: -84, h: 9, wet: true }, { s: 1962, d: 40, h: 12, wet: true },
  { s: 2068, d: caveLine(2068) - 10, h: 6, round: 1.4 }, { s: 2142, d: caveLine(2142) + 12, h: 4.5, round: 4.2 },
];
/** The lamps on the road, to its right and to its left by turns (which of three pieces each belongs to: `t`). */
export const LAMPS = [0, 1, 2].flatMap((t) => Array.from({ length: 15 }, (_, i) => CAVE.mouth + 50 + 62 * i).filter((s, i) => i % 3 === t && s < CAVE.out - 20 && Math.abs(s - MID) > 34).map((s, i) => ({ t, i, s, d: caveLine(s) + ((i + t) % 2 ? 3.7 : -3.7) })));
/** And the huts by the lake. */
export const HUTS: [s: number, d: number, seed: number, round: number][] = [[1610, 92, 0, 3.0], [1640, 112, 1, 3.4], [1668, 88, 2, 2.7], [1700, 116, 3, 3.2], [1728, 94, 0, 2.9], [1582, 96, 2, 3.5]];
