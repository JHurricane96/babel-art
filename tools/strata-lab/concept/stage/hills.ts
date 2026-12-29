// The loose hills as a place (scenes/aloft.ts draws them; recipes/loose-hills-way.ts walks over them): where each hill hangs and how its top is shaped, the levels of the water, the houses, and the one way that goes over them all. No drawing here: Node can ask it anything.
import { clamp, hex, lerp, mix, smooth, tone, type V3 } from "../models/mesh";
import { vnoise } from "../../vista/common";
import { edgeOf, stepping, topOf, type Isle } from "./isles";

export type P2 = [number, number];
const n01 = (x: number, z: number, k: number) => vnoise(x + 6000, z + 6000, k);
/** The nearest place on a line of points: how far, which piece, how far along it (0 to 1). */
export const nearest = (l: readonly (readonly number[])[], x: number, z: number, ix = 0, iz = 1) => { let d = 1e9, i = 0, u = 0; for (let k = 0; k < l.length - 1; k++) { const a = l[k], b = l[k + 1], ex = b[ix] - a[ix], ez = b[iz] - a[iz], v = clamp(((x - a[ix]) * ex + (z - a[iz]) * ez) / (ex * ex + ez * ez || 1)), q = Math.hypot(x - a[ix] - ex * v, z - a[iz] - ez * v); if (q < d) (d = q), (i = k), (u = v); } return { d, i, u }; };

export const TOWN: V3 = [64, -20, -128], SPRING: V3 = [54.4, 33, -158.6];
/** The village's water, from the middle of the hill: x, z, half its width, its level. A wide basin that takes the fall, a narrow way out of it over rapids, then the stream, and the lip (the last lies outside, so that the bed runs out over the rim). */
export const RUN: [number, number, number, number][] = [[-15, -12, 8.4, 3.1], [-14.6, -2.6, 3.6, 2.95], [-10.8, 5, 3, 2.05], [-12.8, 14, 2.7, 1.6], [-11.4, 22, 2.9, 1.3], [-12.6, 31, 3.2, 1.05], [-18.6, 45.8, 3.6, 1.05]];
export const BASIN = RUN[0];
export const waterAt = (x: number, z: number) => { let d = 1e9, level = 0; for (let i = 0; i < RUN.length - 1; i++) { const [a, b, r0, l0] = RUN[i], [c, e, r1, l1] = RUN[i + 1], u = clamp(((x - a) * (c - a) + (z - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2)), q = Math.hypot(x - lerp(a, c, u), z - lerp(b, e, u)) - lerp(r0, r1, u); if (q < d) (d = q), (level = lerp(l0, l1, u)); } return { d, level }; };
/** The way over the village, from its middle: x, z, height. In at the left from the stones, over the stream by a footbridge, up a ramp along the first wall, back up a second one, and out at the back to the mills. No steeper than 0.3. */
export const STREET: V3[] = [[-34, 2.0, 11], [-20, 2.35, 15.2], [-17.8, 2.3, 14.8], [-7.6, 2.3, 13.3], [-3, 2.3, 9.5], [0, 2.2, 2.6], [19, 7.4, 1.6], [22.4, 7.7, -1], [13.4, 13.6, -19.4], [16.4, 13.9, -22.6], [23, 13.9, -20.6], [40, 13.6, -22.2]];
/** The footbridge: the piece of the street that has no ground under it. */
export const FORD = 2;
const street = STREET.map(([x, h, z]) => [x, z, h]);
export const streetAt = (x: number, z: number) => { const q = nearest(street, x, z); return { d: q.d, i: q.i, over: q.i === FORD && q.u > 0.12 && q.u < 0.88, h: lerp(street[q.i][2], street[q.i + 1][2], q.u) }; };
export const SIDE: P2[][] = [[[16.4, -22.6], [8, -28]], [[-3, 9.5], [4, 15], [14, 14.4], [24, 9]], [[22.4, -1], [28, 3]], [[9, -13.4], [16.6, -12.8]]];
export const upTown = (x: number, z: number) => 0.62 * x - 0.78 * z + 2.4 * (n01(x / 9, z / 9, 61) - 0.5);
const townShape = (x: number, z: number, h: number) => {
  const s = upTown(x, z), w = waterAt(x, z), land = 0.35 * h + 1.2 + 5.6 * smooth(6.5, 8.6, s) + 6.2 * smooth(20, 22.2, s),
    // by the water the land lies a little over it; round the basin broken rock stands up
    by = lerp(land, w.level + 0.22 + 0.05 * w.d, smooth(11, 2.5, w.d) * (1 - 0.0 * s)), rough = Math.hypot(x - BASIN[0], z - BASIN[1]) - BASIN[2], rock = by + 1.5 * smooth(4.6, 1.4, rough) * smooth(0.1, 1.2, rough) * (n01(x / 1.9, z / 1.9, 68) - 0.25) * smooth(-2, -7, z), t = streetAt(x, z), dry = t.over ? rock : lerp(t.h, rock, smooth(1.75, 2.7, t.d));
  return Math.min(dry, w.level - 0.05 + 60 * smooth(1.2, 9, w.d) + 0.9 * Math.max(-1, w.d));
};
const springShape = (x: number, z: number, h: number) => 0.4 * h + 1 + 19 * Math.exp(-((Math.hypot((x + 3.5) * 1.1, z + 5) / 5.6) ** 2.4)) * (0.8 + 0.5 * n01(x / 3, z / 3, 62)) + 8 * Math.exp(-((Math.hypot(x + 9, z + 1) / 4) ** 2)) - 0.9 * smooth(5, 3.4, Math.hypot(x + 1.2, (z - 4) * 0.9)) - 0.9 * smooth(2.6, 1.4, Math.abs(x + 0.287 * z)) * smooth(3, 5, z);

// What lies on the ground. Grass is never one green: rank and dark in the hollows, gold where it dries on the swells, moss where the spray falls, bare at the rims, flowers in drifts; and each hill has its own mixture.
const DARK = hex("#46683a"), FRESH = hex("#86a04a"), GOLD = hex("#a89050"), RUST = hex("#a9794a"), MOSS = hex("#6f9a34"), EARTH = hex("#8a705a"), HEATH = hex("#8f6a86"), WHITE = hex("#c98a4a"), POPPY = hex("#b8583e"), LANE = hex("#c09c66"), WET = hex("#4b4a4c");
const flowers = (x: number, z: number, k: number, c: V3, much: number, under: V3): V3 => (n01(x / 4.5, z / 4.5, k) > 1 - much && n01(x / 0.55, z / 0.55, k + 1) > 0.52 ? c : under);
export const meadow = (seed: number, o: { gold: number; dark: number; bloom?: V3; much?: number }) => (x: number, z: number): V3 => {
  const a = n01(x / 9 + seed * 7, z / 9, 81), b = n01(x / 3.2 + seed * 3, z / 3.2, 82), c = n01(x / 0.8, z / 0.8, 83); let g = mix(FRESH, DARK, o.dark * smooth(0.42, 0.66, a + 0.25 * (b - 0.5))); g = mix(g, GOLD, o.gold * smooth(0.5, 0.74, n01(x / 7 + 40, z / 7 + seed * 5, 84) + 0.3 * (b - 0.5)));
  g = mix(g, RUST, 0.5 * o.gold * smooth(0.6, 0.8, b)); return tone(o.bloom ? flowers(x, z, 85 + seed, o.bloom, o.much ?? 0.4, g) : g, 0.78 + 0.44 * c);
};
const over = (n: number, f: (x: number, z: number, h: number) => V3) => (x: number, z: number, h: number, up: number): V3 | null => (up < n ? null : f(x, z, h));
const townMeadow = meadow(1, { gold: 0.8, dark: 0.8, bloom: WHITE, much: 0.36 }), laneAt = (x: number, z: number) => Math.min(streetAt(x, z).over ? 9 : streetAt(x, z).d - 0.55, ...SIDE.map((l) => nearest(l, x, z).d));
const townPaint = (x: number, z: number, _h: number, up: number): V3 | null => {
  const w = waterAt(x, z), rough = Math.hypot(x - BASIN[0], z - BASIN[1]) - BASIN[2], wet = smooth(7, 2.6, rough + 2.4 * (n01(x / 2, z / 2, 86) - 0.5)), stone = tone(mix(WET, hex("#6d6a66"), n01(x / 1.3, z / 1.3, 87)), 0.8 + 0.4 * n01(x, z, 88));
  if (wet > 0.5) return stone; if (up < 0.66) return null; if (w.d < 0.9) return mix(hex("#8f8878"), hex("#5f6658"), n01(x, z, 64));
  const l = laneAt(x, z) + 0.7 * (n01(x / 2, z / 2, 65) - 0.5); if (l < 1.25) return tone(LANE, 0.84 + 0.3 * n01(x * 1.3, z * 1.3, 66));
  return mix(mix(townMeadow(x, z), tone(MOSS, 0.75 + 0.5 * n01(x / 1.1, z / 1.1, 89)), smooth(13, 5, rough)), EARTH, 0.55 * smooth(2.1, 1.3, l));
};
const FIELD = [hex("#c9a74e"), hex("#8fa352"), hex("#d8bd6c"), hex("#6f8a44"), hex("#a8763e")];
/** The mills' hill: strips of fields each with its rows, and the way between them. From its middle: in from the village, out to the headland. */
export const MILLWAY: P2[] = [[-24, 6], [-8, 9.5], [4, 3], [14, 4], [34, 11]];
const millPaint = (x: number, z: number, _h: number, up: number): V3 | null => { if (up < 0.7) return null; if (nearest(MILLWAY, x, z).d + 0.6 * (n01(x / 2, z / 2, 65) - 0.5) < 1.6) return tone(LANE, 0.84 + 0.3 * n01(x * 1.3, z * 1.3, 66)); const v = (0.9 * x + 0.5 * z) / 5.2 + 100, b = Math.floor(v), e = v - b, row = 0.86 + 0.22 * smooth(0.3, 0.7, Math.abs((((0.9 * x + 0.5 * z) / 0.9 + 100) % 1) * 2 - 1)); return Math.hypot(x / 1.35, z) > 18.5 ? meadow(4, { gold: 0.9, dark: 0.5 })(x, z) : e < 0.09 ? tone(DARK, 0.9) : tone(FIELD[b % 5], row * (0.88 + 0.24 * n01(x * 1.5, z * 1.5, 63))); };
/** The headland: land again, its foot under the cloud. The way goes on up it by a turn. */
export const HEADWAY: P2[] = [[-46, -13], [-28, -8], [-14, -1], [-2, 8], [14, 5], [40, -8]];
const headShape = (x: number, z: number, h: number) => { const q = nearest(HEADWAY, x, z), way = 1.2 + 0.2 * Math.max(0, x + 30), land = 0.6 * h + 1.2 + 0.24 * Math.max(0, x + 26) + 7 * smooth(0.5, 0.8, n01(x / 15, z / 15, 70)) * smooth(-20, 5, x); return lerp(way, land, smooth(1.8, 6, q.d)); };

export type Hill = Isle & { name: string };
export const ISLES: Hill[] = [
  { name: "town", at: TOWN, r: 36, deep: 50, seed: 1, swell: 0.12, shape: townShape, paint: townPaint, wet: [[Math.atan2(31, -12.6), 4]], fine: 1.7 },
  { name: "spring", at: SPRING, r: 15, deep: 40, seed: 2, shape: springShape, paint: over(0.72, (x, z) => mix(meadow(2, { gold: 0.25, dark: 0.9 })(x, z), tone(MOSS, 0.7 + 0.5 * n01(x, z, 90)), 0.55)), wet: [[1.85, 3.4]], fine: 1.4 },
  { name: "landing", at: [-1, -5.7, -47], r: 7.4, deep: 17, seed: 3, swell: 0.05, fine: 1.5, paint: over(0.72, (x, z) => (Math.min(nearest(LANDWAY, x, z).d, nearest([[1.6, 0.4], [-1.6, 1.4]], x, z).d + 0.5) + 0.5 * (n01(x / 1.3, z / 1.3, 65) - 0.5) < 1.05 ? tone(LANE, 0.8 + 0.35 * n01(x * 2, z * 2, 66)) : meadow(3, { gold: 0.55, dark: 0.75, bloom: POPPY, much: 0.42 })(x, z))) },
  { name: "mills", at: [151, -6, -176], r: 23, deep: 26, seed: 4, long: 1.35, swell: 0.16, paint: millPaint, block: 0.35, fine: 1.3 },
  { name: "head", at: [262, -8, -146], r: 34, deep: 74, seed: 12, long: 1.4, swell: 0.1, block: 1, shape: headShape, fine: 1.2, paint: over(0.7, (x, z) => (nearest(HEADWAY, x, z).d < 1.7 ? LANE : meadow(12, { gold: 1, dark: 0.45, bloom: HEATH, much: 0.45 })(x, z))) },
  { name: "needle", at: [-32, 16, -204], r: 8.5, deep: 84, seed: 5, swell: 0.1, block: 0.55, fine: 1.4, paint: over(0.7, meadow(5, { gold: 1, dark: 0.2 })) },
  { name: "wood", at: [-88, -26, -300], r: 34, deep: 44, seed: 6, swell: 0.3, paint: over(0.66, (x, z) => mix(meadow(6, { gold: 0.2, dark: 1 })(x, z), hex("#5c4a34"), 0.5 * smooth(0.45, 0.7, n01(x / 6, z / 6, 91)))) },
  { name: "crown", at: [14, 82, -520], r: 33, deep: 48, seed: 7, swell: 0.34, long: 1.2, block: 0.45, paint: over(0.66, meadow(7, { gold: 0.7, dark: 0.6 })) },
  { name: "slab", at: [262, 16, -470], r: 46, deep: 44, seed: 8, long: 1.5, swell: 0.08, block: 0.8, paint: over(0.66, meadow(8, { gold: 1, dark: 0.3, bloom: HEATH, much: 0.5 })) },
  { name: "garden", at: [108, -45, -112], r: 9, deep: 15, seed: 11, swell: 0.06, block: 0.3, paint: (x, z, _h, up) => (up < 0.7 ? null : Math.abs(((x * 0.8 + z * 0.6 + 60) / 2.4) % 1 - 0.5) < 0.3 ? tone(hex("#a8b04e"), 0.85 + 0.3 * n01(x, z, 67)) : hex("#7a5a40")) },
];
export const by = (n: string) => ISLES.find((o) => o.name === n)!, onTop = (n: string, x: number, z: number): V3 => { const o = by(n); return [o.at[0] + x, topOf(o, x, z), o.at[2] + z]; }, atEdge = (n: string, a: number, k = 0.97): V3 => { const o = by(n), e = edgeOf(o, a) * k; return onTop(n, Math.cos(a) * e, Math.sin(a) * e); }, toward = (n: string, p: V3) => Math.atan2(p[2] - by(n).at[2], p[0] - by(n).at[0]);
/** Where a line over a hill (from its middle) leaves it. */
const leaves = (n: string, a: P2, b: P2): V3 => { const o = by(n); let u = 0; while (u < 1) { const x = lerp(a[0], b[0], u), z = lerp(a[1], b[1], u); if (Math.hypot(x, z) > 0.965 * edgeOf(o, Math.atan2(z, x))) break; u += 0.004; } return onTop(n, lerp(a[0], b[0], u), lerp(a[1], b[1], u)); }, flat = (p: V3): P2 => [p[0], p[2]];
/** The landing's own way, from its middle. */
export const LANDWAY: P2[] = [[-1.2, 9], [1.4, 3.4], [2.6, -2], [4.6, -9]];

/** The one way, end to end: from our edge, a rope bridge, the landing, planks from stone to stone, the village, a bridge, the mills, a bridge, the headland. A bridge from a to b hangs by its sag: at the part u of its way it is a.y + (b.y - a.y) u - 4 sag u (1 - u) high. */
export const HEAD: V3 = [-7.4, 0.35, -11.4], LAND = leaves("landing", LANDWAY[1], LANDWAY[0]), OFF = leaves("landing", LANDWAY[2], LANDWAY[3]), IN = leaves("town", [STREET[1][0], STREET[1][2]], [STREET[0][0], STREET[0][2]]), OUT = leaves("town", [STREET[10][0], STREET[10][2]], [STREET[11][0], STREET[11][2]]);
export const MILL0 = leaves("mills", MILLWAY[1], MILLWAY[0]), MILL1 = leaves("mills", MILLWAY[3], MILLWAY[4]), HOME = leaves("head", HEADWAY[1], HEADWAY[0]);
export interface Hang { a: V3; b: V3; sag: number; wide: number }
export const BRIDGES: Record<"edge" | "mills" | "home", Hang> = { edge: { a: HEAD, b: LAND, sag: 1.5, wide: 2.4 }, mills: { a: OUT, b: MILL0, sag: 2.6, wide: 2.4 }, home: { a: MILL1, b: HOME, sag: 2.8, wide: 2.4 } };
export const deckAt = (q: Hang, u: number): V3 => [lerp(q.a[0], q.b[0], u), lerp(q.a[1], q.b[1], u) - q.sag * 4 * u * (1 - u), lerp(q.a[2], q.b[2], u)];
export const OVER = stepping(OFF, IN, { n: 7, r: [2, 3.7], seed: 3, bend: 9 });
export const footbridge: Hang = (() => { const [a, b] = [STREET[FORD], STREET[FORD + 1]].map(([x, h, z]): V3 => [TOWN[0] + x, TOWN[1] + h, TOWN[2] + z]); return { a, b, sag: -0.42, wide: 2.6 }; })();
/** Every piece of the way in order, each as points one can tread on, with how it is made. */
export const wholeWay = (): { name: string; p: V3[] }[] => { const fine = (l: V3[], step = 0.5) => { const o: V3[] = []; for (let i = 0; i < l.length - 1; i++) { const n = Math.max(1, Math.round(Math.hypot(l[i + 1][0] - l[i][0], l[i + 1][2] - l[i][2]) / step)); for (let k = 0; k < n; k++) o.push([0, 1, 2].map((c) => lerp(l[i][c], l[i + 1][c], k / n)) as V3); } o.push(l[l.length - 1]); return o; }, hang = (q: Hang) => { const n = Math.round(Math.hypot(q.b[0] - q.a[0], q.b[2] - q.a[2]) / 0.5); return Array.from({ length: n + 1 }, (_, i) => deckAt(q, i / n)); }, ground = (n: string, from: V3, mid: readonly P2[], to: V3) => { const o = by(n); return fine([from, ...mid.map(([x, z]) => [o.at[0] + x, 0, o.at[2] + z] as V3), to]).map((p): V3 => [p[0], topOf(o, p[0] - o.at[0], p[2] - o.at[2]), p[2]]); }, st = STREET.map((p): P2 => [p[0], p[2]]);
  return [{ name: "rope bridge", p: hang(BRIDGES.edge) }, { name: "the landing", p: ground("landing", LAND, LANDWAY.slice(1, 3), OFF) }, { name: "stones and planks", p: fine([OFF, ...OVER.at, IN]) }, { name: "village, to the ford", p: ground("town", IN, st.slice(1, FORD), footbridge.a) }, { name: "footbridge", p: hang(footbridge) }, { name: "village, up to the back", p: ground("town", footbridge.b, st.slice(FORD + 2, -1), OUT) }, { name: "bridge to the mills", p: hang(BRIDGES.mills) }, { name: "the mills", p: ground("mills", MILL0, MILLWAY.slice(1, -1), MILL1) }, { name: "bridge home", p: hang(BRIDGES.home) }, { name: "the headland", p: ground("head", HOME, HEADWAY.slice(1, -1), leaves("head", HEADWAY[4], HEADWAY[5])) }]; };
void flat;

/** Houses of the village: x, z, turn, how wide, how high, colours. */
export const HOUSES: [number, number, number, number, number, number][] = [[9, 20, -20, 6.2, 6, 1], [18, 19, -34, 5.2, 4.8, 0], [12.5, 8.6, -12, 5, 4.6, 2], [24, 13.4, -30, 5.2, 5.2, 0], [-1, 21, 8, 4.6, 4.2, 2], [12.4, -6.4, -20, 5.4, 7.2, 0], [28.6, 1, -46, 5, 5.4, 2], [5.4, -10.2, 10, 4.6, 5.2, 1], [3.4, -16.6, -8, 4.8, 6, 2], [22.6, -13.4, -28, 5, 5.6, 1], [20.6, -27.6, -24, 5.6, 7, 0], [13, -28, -10, 4.8, 5.6, 1]];
/** The hoist: an arm out over the rim of the hill of the spring, from which a basket goes up and down to the village. That is how one gets up there; the way of the walk does not. */
export const HOIST = (() => { const o = by("spring"), a = 0.12, e = edgeOf(o, a), c = Math.cos(a), z = Math.sin(a), root = onTop("spring", c * (e - 2.2), z * (e - 2.2)), tip: V3 = [o.at[0] + c * (e + 3.2), root[1] + 2.6, o.at[2] + z * (e + 3.2)]; return { root, tip, foot: [tip[0] - TOWN[0], tip[2] - TOWN[2]] as P2 }; })();
/** The water's stations in the world: where it comes out of the rock, the pool up there, the lip, where it strikes, and where it goes over for good. A fall this high leaves the lip at some 1.7 m a second and is down after 3.2 s: it lands 5 m out, and no more. */
export const FALL = (() => { const S = by("spring"), T = by("town"), g: P2 = [-0.276, 0.961], rimOf = (o: Hill, x: number, z: number, d: P2): P2 => { while (Math.hypot(x, z) < edgeOf(o, Math.atan2(z, x))) (x += d[0] * 0.1), (z += d[1] * 0.1); return [x, z]; }, pool = S.at[1] + 0.95, l = rimOf(S, -1.2, 4, g), lip: V3 = [S.at[0] + l[0], pool, S.at[2] + l[1]], hit: V3 = [lip[0] + g[0] * 5.2, T.at[1] + BASIN[3], lip[2] + g[1] * 5.2]; let u = 0; const c: P2 = [-3.5, -5], q: P2 = [0.25, 0.968]; while (topOf(S, c[0] + q[0] * u, c[1] + q[1] * u) > S.at[1] + 11) u += 0.05; const spout: V3 = [S.at[0] + c[0] + q[0] * u, S.at[1] + 11, S.at[2] + c[1] + q[1] * u];
  const w: P2 = [RUN[6][0] - RUN[5][0], RUN[6][1] - RUN[5][1]], wl = Math.hypot(...w), out: P2 = [w[0] / wl, w[1] / wl], r = rimOf(T, RUN[5][0], RUN[5][1], out), edge: V3 = [T.at[0] + r[0], T.at[1] + RUN[6][3], T.at[2] + r[1]]; return { pool, lip, lipDir: g, hit, spout, spoutDir: q, edge, edgeDir: out }; })();
