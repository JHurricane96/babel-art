// What stands at one place in a new country and nowhere else: the arch at a headland, the ring of stones, the beast's bones in the canyon's wall. The countries laid along the way (regions.ts, `BYWAY`)
// know where they want them: `s` metres into the land (0 to 5000), `d` metres to the side its sea or gorge lies on. The road takes them up among all that is built (road.ts, `plots`).
import { G, ground } from "../vista/land";
import type { Params } from "../concept/models/types";
import { CAVE, caveLine } from "./caves";
import { canyonMarks } from "./lands/canyon-things";
import { floodMarks } from "./lands/flood";
import { loom, moorMarks } from "./lands/moor";
import { CLOVEN, COAST, LONG, SKY, fjordAt, GREAT, ISLES, onRim, onStep, PASS, PASS_LONG, RIDGE, aloftWay, coastEdge } from "./newlands";
import { hash2 } from "../vista/common";
import { ropeWay } from "../concept/models/painted-canyon";
import { type Placed, inCanyon, placed } from "./regions";

/** One piece: how it is turned: its x goes on along the way, or out to the side (as `d` does), and so far round from there (radians); whether its foot is on the ground or at the water; and how much higher or lower. */
export interface Piece { model: string; seed?: number; params?: Params; s: number; d: number; /** ("world": as the world lies, for what is told in it: canyon.ts) */ to?: "on" | "out" | "world"; round?: number; /** As high as the ground so many metres behind it. */ foot?: number; /** ("rim": as high as the way is there; "air": as high as the way of the cliffs and islands is there, bridge or not) */ at?: "ground" | "water" | "rim" | "air"; up?: number; size?: number; afloat?: boolean; /** How far it reaches, where that is not what `REACH` says of its kind: the camera keeps clear of just that. */ reach?: number }
/** A house that hangs out over an island's edge, so many metres along its rim from where the way comes onto it (its foot as high as the turf two metres in). */
const rimHouse = (k: number, side: 1 | -1, metres: number, seed: number): Piece => { const { ds, dd, turn } = onRim(k, side, metres); return { model: "edgehouse", seed, params: { lit: 0.6 }, s: ISLES[k].s + ds, d: ISLES[k].d + dd, to: "out", round: turn + (side < 0 ? Math.PI : 0), size: 1.3, foot: 2.6 }; };
/** A pine that grows out over an island's edge. */
const rimPine = (k: number, side: 1 | -1, metres: number, seed: number): Piece => ({ ...rimHouse(k, side, metres, seed), model: "onetree", params: { kind: "cliff-pine", h: 8 + 3 * hash2(seed, k, 672) }, size: 1, foot: 0.8 });
const ring = (n: number, r: number, s: number, d: number, p: (i: number) => Partial<Piece>): Piece[] => Array.from({ length: n }, (_, i) => ({ model: "menhir", s: s + r * Math.cos((i * 6.2832) / n), d: d + r * Math.sin((i * 6.2832) / n), round: (i * 6.2832) / n, ...p(i) }));
/** The bay within so many metres of a place along the coast, where the edge comes nearest to the way. What stands in the sea stands off a bay: the way runs 65 m over the water, and from anywhere else the turf hides it
 * (the artist's sum, 2026-12-25: an arch set into a headland was seen from no point of the way). */
const bay = (s: number, by: number) => { let best = s; for (let k = s - by; k <= s + by; k += 10) if (coastEdge(k) < coastEdge(best)) best = k; return best; };
const stack = (s: number, d: number, seed: number, h: number): Piece => ({ model: "seastack", seed, params: { h }, s, d, at: "water", round: seed });
/** The headland within so many metres of a place along the coast, where the land goes out furthest. */
const head = (s: number, by: number) => { let best = s; for (let k = s - by; k <= s + by; k += 10) if (coastEdge(k) > coastEdge(best)) best = k; return best; };
/** The rope bridge over a gap: how long it is, for it lies on both its edges; so far along it (-0.5 to 0.5) how far out that is; and how high its planks are over the rim at so many metres from its middle. (The land is
 * drawn from a point every 2 m, and an edge gives way that much before it. So it begins 2 m behind each, a step up, and hangs through no more than so that it is level with the rim where that ends.) */
export const ROPE = (rim: number, gap: number) => {
  const span = gap + 4,
    sag = 0.04 * span,
    up = 0.32,
    y = ropeWay(span, sag);
  return { span, sag, up, out: (k: number) => rim + gap / 2 + k * span, at: (u: number) => up + y(u) };
};
/** The town at the foot of the great island's mountain: a house to each level place on its steps, their doors to the way and to the drop. */
const town = (): Piece[] => ([[-62, 38, 1], [-40, 41, 0], [-16, 36, 2], [8, 40, 3], [30, 37, 1], [54, 42, 0], [82, 38, 2], [-52, 58, 3], [-26, 62, 1], [2, 58, 0], [26, 63, 2], [50, 60, 3], [76, 64, 1], [-34, 82, 0], [-6, 84, 2], [22, 83, 1], [48, 86, 3], [72, 84, 0], [104, 46, 3], [112, 70, 2]] as const).map(([ds, d, seed], i): Piece => { const u = ds + 5 * (hash2(i, 1, 692) - 0.5); return { model: "timberhouse", seed, params: { lit: 0.25 + 0.5 * hash2(i, 3, 692) }, s: ISLES[2].s + u, d: onStep(2, u, d), to: "out", round: Math.PI + 0.5 * (hash2(i, 4, 692) - 0.5) }; });
/** Somebody on an island's steps, so many metres on from its middle and to the side of the way. */
const who = (k: 2 | 5, model: string, ds: number, d: number, round = 0): Piece => ({ model, s: ISLES[k].s + ds, d: Math.abs(d) > 20 ? onStep(k, ds, d) : d, to: "out", round });
/** Pieces of rock that hang between the islands, from the size of a house to that of a table, clear of the islands, the bridges and the walls. */
const loose = (): Piece[] => Array.from({ length: 120 }, (_, i): Piece => {
  const big = hash2(i, 1, 691 + SKY.n) ** 1.8, s = 1240 + 2550 * hash2(i, 2, 691 + SKY.n);
  return { model: "skystone", seed: 40 + i, params: { size: 3.2 + 12 * big, trees: big > 0.6 ? 1 : 0, isle: 1 }, s, d: (hash2(i, 3, 691 + SKY.n) < 0.5 ? -1 : 1) * (30 + 120 * hash2(i, 4, 691 + SKY.n) ** 1.4), at: "air", up: -58 + 105 * hash2(i, 5, 691 + SKY.n), round: i };
}).filter((p) => ISLES.every((o) => Math.hypot(p.s - o.s, p.d - o.d) > o.r * 1.25 + 2 * Number(p.params!.size))).filter((p) => !(Math.abs(p.s - ISLES[2].s) < 335 && p.d > 0 && p.d < 380) && !(Math.abs(p.s - ISLES[5].s) < 376 && p.d < 0)).slice(0, 44);
const MARKS: Record<string, () => Piece[][]> = {
  "Sea cliffs": () => {
    const C = COAST, [a, b] = C.sand, down = 520, R = (i: number, x: number, y: number) => x + (y - x) * hash2(i, 5, 690 + C.n), fj = (f: number) => (C.fjord < 0 ? LONG - f : f),
      // (where the wall stands over the sea: neither at the sand, nor by the cleft, nor in the fjord)
      free = Array.from({ length: 230 }, (_, i) => 200 + 20 * i).filter((s) => (s < a - down || s > b + down) && Math.abs(s - C.cleft) > 230 && fjordAt(s) < C.from - 160), clearOf = (l: number[], from: number) => l.filter((s) => Math.abs(s - from) > 420),
      pick = (l: number[], i: number) => l[Math.min(l.length - 1, Math.floor(l.length * hash2(i, 1, 690 + C.n)))], h1 = bay(pick(free, 1), 200), rest = clearOf(free, h1), h2 = rest.length ? bay(pick(rest, 2), 200) : undefined, f1 = head(pick(free, 3), 200), rest2 = free.filter((s) => Math.abs(s - f1) > 700), f2 = rest2.length ? head(pick(rest2, 4), 160) : undefined, f0 = C.from,
      seat = (f: number) => fj(f);
    return [
      [{ model: "seaarch", seed: 1 + (C.seed % 3), params: { free: 1 }, s: h1 + 60, d: R(6, 180, 250), to: "on", round: R(7, -0.5, 0.5), at: "water" }],
      [stack(h1 - 95, R(8, 160, 215), C.seed % 6, R(9, 32, 52)), ...(hash2(1, 2, 690 + C.n) < 0.7 ? [stack(h1 - 60, 250, 1, 28)] : [])],
      ...(h2 === undefined ? [] : [[0, 1, 2].slice(0, 1 + Math.floor(3 * hash2(3, 2, 690 + C.n))).map((i): Piece => stack(h2 + [30, 85, -55][i] + R(10 + i, -15, 15), [170, 235, 260][i] + R(14 + i, -20, 30), 2 + i + (C.seed % 5), [55, 36, 25][i] * R(18 + i, 0.8, 1.15)))]),
      // (a shepherd by a wall, landward of the way)
      ((s) => [{ model: "fieldwall", seed: 1, s, d: -34 }, { model: "folk-shepherd", s: s - 8, d: -26, round: 0.8 }])(pick(free, 5)),
      // (the island one can walk to)
      [{ model: "ruin", seed: C.seed % 5, s: C.isle[0], d: C.isle[1], size: 1.5 }, { model: "standing", seed: 1, s: C.isle[0] - 22, d: C.isle[1] - 9 }],
      // (boats that the sea has left lying)
      [0, 1, 2].slice(0, 1 + Math.floor(3 * hash2(4, 2, 690 + C.n))).map((i): Piece => ({ model: "sailboat", seed: 1 + 3 * i, s: R(22 + i, a + 60, b - 60), d: 44 + 27 * i, round: 0.6 + 1.5 * i, up: -0.5 })),
      // (a farm in the fjord: by the path, looking at the water; and its neighbours' on a ledge across, in a hanging valley)
      ...(C.fjord ? [[{ model: "fjordhouse", seed: 0, s: seat(f0 + 470), d: -44, to: "out", round: 0.15 }, { model: "fjordhouse", seed: 1, s: seat(f0 + 494), d: -50, to: "out", round: -0.2 }, { model: "hayrack", seed: 0, s: seat(f0 + 452), d: -34, round: 0.3 }] as Piece[]] : []),
      // (a light for the boats on one headland, its fire burning; on another, far from it, one that is cold for good. Half as large again and more: at its own 4 to 5 m, alone on an open headland, it looked like somebody sitting there)
      [{ model: "lighttower", seed: 1, params: { lit: 1 }, s: f1, d: coastEdge(f1) - 14, to: "out", round: 2.4, size: 1.3 }],
      ...(f2 === undefined ? [] : [[{ model: "lighttower", seed: 3, s: f2, d: coastEdge(f2) - 14, to: "out", round: -Math.PI / 2, size: 1.2 }] as Piece[]]),
    ];
  },
  "Great canyon": canyonMarks,
  "Misty moor": moorMarks,
  "Flooded forest": floodMarks,
  // (the roof over the caves lies by the ground in the middle of their hall: cavern.ts)
  "Glowing caves": () => [
    [{ model: "caveroof", s: CAVE.mid, d: 0, to: "world" }],
    [{ model: "cairn", seed: 1, s: CAVE.mouth - 320, d: 9 }, { model: "polelantern", seed: 0, params: { lit: 1 }, s: CAVE.mouth - 8, d: 9 }, { model: "polelantern", seed: 1, params: { lit: 1 }, s: CAVE.out + 10, d: -8 }],
    // lamps along the causeway and in the passages, by turns to the right and to the left
    ...[0, 1, 2].map((t): Piece[] => CAVE.lamps.filter((l) => l.t === t).map(({ i, s, d }): Piece => ({ model: "polelantern", seed: (t + i) % 4, params: { lit: 1 }, s, d, round: i }))),
    // toadstools as high as houses, which light the place (cavelight.ts), each group for itself: they are far apart
    ...CAVE.caps.map(({ s, d, h, wet, round }, i): Piece[] => [{ model: "glowcaps", seed: i, params: { h }, s, d, round: round ?? i, ...(wet ? { at: "water" as const } : {}) }]),
    // who lives by the lake: huts on stilts under the far wall, their nets and boats
    ...[0, 1].map((t): Piece[] => CAVE.huts.filter((_, i) => i % 2 === t).map(([s, d, seed, round]): Piece => ({ model: "stilthut", seed, params: { lit: 1 }, s, d, to: "out", round, at: "water" }))),
    ...(CAVE.huts.length ? [((): Piece[] => { const [s, d] = CAVE.huts[0], in1 = d > caveLine(s) ? -1 : 1; return [{ model: "levernet", seed: 0, params: { up: 0.6 }, s: s - 12, d: d + 24 * in1, to: "out", at: "water" }, ...[0, 1, 2].map((i): Piece => ({ model: "flatboat", seed: i, s: s + 26 * (i - 0.6), d: d + in1 * (21 + 4 * i), round: 0.5 + 1.3 * i, at: "water", afloat: true }))]; })()] : []),
    // on the island, under the hole in the roof, the one tree there is
    ((): Piece[] => { const over = Math.abs(CAVE.hd - caveLine(CAVE.mid)) < 20, side = CAVE.foot[1] > 0 ? 1 : -1; return [{ model: "ancient-oak", seed: CAVE.seed % 7, s: CAVE.mid + 2, d: CAVE.hd + (over ? 0.78 * CAVE.isle * side : 0), size: 1.5 }, { model: "shrine", seed: 1, params: { lit: 1 }, s: CAVE.mid - 8, d: CAVE.hd - 14 * side, to: "out", round: side > 0 ? 0 : Math.PI }]; })(),
    // lanterns along the ravine that leads up to the mouth, nearer to each other the nearer one is; and away from it on the other side
    ...[[-600, 450, -340], [250, -170, 100], [90, -180, 300], [-240, 370]].map((l, t) => l.map((m) => Math.sign(m) * ((t < 2 ? CAVE.mouth - Math.abs(m) : CAVE.out + Math.abs(m))))).map((l, t): Piece[] => l.map((m, i): Piece => ({ model: "polelantern", seed: (t + i) % 4, params: { lit: 1 }, s: Math.abs(m), d: m > 0 ? 4.4 : -4.4, round: i }))),
  ],
  "High pass": () => {
    const P = PASS, two = P.over > P.top + 1, great = P.lakes[P.lakes.length - 1], small = P.lakes[0] !== great && P.lakes[0][0] < P.top ? P.lakes[0] : undefined, R = (i: number, a: number, b: number) => a + (b - a) * hash2(i, 5, 695 + P.n), K = P.side, face = (d: number, t: number) => (d < 0 ? Math.PI : 0) + t;
    return [
    // in the gap: the tower one has seen from the moor on, and the heap of stones whoever comes over adds one to
    [{ model: "lighttower", seed: 0, params: { lit: 1 }, s: P.over - 6, d: -17.5, to: "out", round: 0.5, size: 1.3 }, { model: "lookout", seed: 0, s: P.over + 4, d: 9.5, to: "out" }],
    // (an older tower across from it, fallen in; small flags from one to the other, over the road)
    [{ model: "lighttower", seed: 3, s: P.over - 4, d: 17.5, to: "out", round: Math.PI, size: 1.15 }, ...[0, 1].map((i): Piece => ({ model: "flagline", seed: i, params: { span: 27, sag: 0.07 }, s: P.over - 6 + 2.6 * i, d: 0.4, to: "out", up: 11.4 - 0.9 * i }))],
    // behind it, where the land opens
    [{ model: "lookout", seed: 1, s: P.over + 34, d: 11 * K, to: "out", round: K < 0 ? Math.PI : 0 }],
    // (at the first of two gaps only a heap of stones, and flags)
    ...(two ? [[{ model: "cairn", seed: 1, s: P.top, d: 9, size: 1.3 }, { model: "cairn", seed: 3, s: P.top + 7, d: -10 }] as Piece[]] : []),
    // the last hut before the top, and its beasts' shed; and one by the lake
    ((s): Piece[] => [{ model: "timberhouse", seed: P.seed % 4, params: { lit: 0.7 }, s, d: -46, to: "out", round: 0.3 }, { model: "hayrack", seed: 1, s: s + 22, d: -38, round: 0.7 }, { model: "cairn", seed: 1, s: s - 34, d: 9 }])(P.top * R(1, 0.38, 0.56)),
    ...(small ? [[{ model: "moorhut", seed: 1, params: { lit: 1 }, s: small[0] - 60, d: Math.sign(small[1]) * 88, to: "out", round: face(small[1], 0.4) }] as Piece[]] : []),
    [{ model: "cairn", seed: 2, s: P.top * 0.24, d: -9 }, { model: "cairn", seed: 0, s: P.top * 0.82, d: -9 }],
    // on the way down: a hamlet above the great lake
    [0, 1, 2, 3].slice(0, 2 + Math.floor(3 * hash2(2, 5, 695 + P.n))).map((i): Piece => ({ model: i === 3 ? "hayrack" : "timberhouse", seed: (i + P.seed) % 4, params: { lit: 0.6 }, s: great[0] - 108 + 42 * i - (i === 3 ? 100 : 0), d: K * (i === 3 ? 104 : 118 + 14 * (i % 2)), to: "out", round: face(K, 0.2 - 0.3 * (i % 2)) })),
    [{ model: "ruin", seed: 3, s: Math.min(PASS_LONG - 500, great[0] + 350), d: -34 * K, size: 1.4, to: "out" }],
    // (and beside the way, up to the gap and down from it, something every 120 to 220 m: over 2.5 km of meadow one saw the same two mountains and nothing near, 4 January 2027)
    ...passLooms().map((p) => loom(p, P.seed)),
  ]; },
  // (each island its own: newlands.ts, `ISLES`, whose middles lie on the way at 1835, 1989, 2229, 2505, 2723 and 2901 m. Doors look at the way; the orchard's steps and the lake lie on its other side)
  "Floating islands": () => {
    const at = (k: number, ds: number) => ISLES[k].s + ds, [land, , , t1, t2] = ISLES, e = land.r / 40, far = ISLES.slice(6), N = SKY.n,
      // (on those one only sees: the larger ones, each with something else on it; where it stands from its island's middle, in shares of how far that reaches, toward the way)
      seen = far.filter((o) => (o.kind === "wood" || o.kind === "meadow" || o.kind === "orchard") && o.r > 42).slice(0, 6), on = (o: (typeof far)[number], u: number, v: number) => ({ s: o.s + u * o.r, d: o.d - Math.sign(o.d) * v * o.r });
    return [
    ...islesLooms().map((p) => loom(p, N)),
    // the landing: a shrine for whoever has come over
    [{ model: "shrine", seed: 3, params: { lit: 1 }, s: land.s + 8 * e, d: -8, to: "out" }, { model: "cairn", seed: 1, s: land.s - 14 * e, d: 9 }, { model: "polelantern", seed: 0, params: { lit: 1 }, s: land.s - 0.8 * land.r, d: -5 }],
    // the ridge: a watchman's fire on its crest, a hoist on its edge
    [{ model: "lighttower", seed: 0, params: { lit: 1 }, s: at(1, RIDGE.watch[0]), d: RIDGE.watch[1], size: 1.2, round: 1.2 }, { model: "cairn", seed: 2, s: at(1, -62), d: 7 }],
    [{ model: "hoist", seed: 0, params: { drop: 14 }, s: at(1, -4), d: 10.6, to: "out" }],
    // the great island: the town on its steps, by thirds
    ...[0, 1, 2].map((t): Piece[] => town().filter((_, i) => i % 3 === t)),
    // (and who lives there: at the well, with pails, before the doors, children on the green; in the fields)
    [who(2, "folk-well", 16, 19, 2.6), who(2, "folk-pails", 2, 15, 1.2), who(2, "folk-pails-2", 36, 17.5, 4.1), who(2, "folk-child", -12, 14, 0.4), who(2, "folk-child-2", -14, 16, 1.2), who(2, "folk-sit", -34, 24, 3.4), who(2, "folk-tea", 60, 18, 3.1)],
    [who(2, "folk-hoe", -84, 32, 0.8), who(2, "folk-hoe-2", -96, 50, 2.2), who(2, "folk-hoe", -128, 34, 1.6), who(2, "folk-hoe-2", -204, 30, 0.2)],
    // (houses that hang out over its edge, seen from the bridge onto it; washing between two of them)
    [rimHouse(2, 1, 74, 4), rimHouse(2, 1, 87, 1)], [rimHouse(2, 1, 112, 0), rimHouse(2, 1, 122, 3)], [rimHouse(5, -1, 46, 2)],
    // (two kites: one over the town's green, one over the gardens; and pines that grow out over an edge)
    [{ model: "kitepost", seed: 0, params: { long: 46 }, s: at(2, -26), d: 22, size: 1.3 }], [{ model: "kitepost", seed: 3, params: { long: 42 }, s: at(5, 96), d: -14, size: 1.3 }],
    [rimPine(1, 1, 26, 0)], [rimPine(1, -1, 70, 2)], [rimPine(2, 1, 150, 1)], [rimPine(5, 1, 60, 3)], [rimPine(4, -1, 34, 4)],
    [{ model: "windmill", seed: 2, params: { lit: 0.5 }, s: at(2, 176), d: onStep(2, 176, 86), to: "out", size: 1.25 }, { model: "hayrack", seed: 0, s: at(2, 154), d: 60, round: 0.4 }, { model: "hayrack", seed: 1, s: at(2, 186), d: 54, round: 1.2 }],
    [{ model: "castle", seed: 0, s: at(2, GREAT.crag[0]), d: GREAT.crag[1], to: "out", round: Math.PI, size: 1.35 }],
    [{ model: "ancient-oak", seed: 0, s: at(2, -118), d: 92, size: 2.6 }],
    [{ model: "stilthut", seed: 3, s: at(2, GREAT.lake[0] + 22), d: GREAT.lake[1] - 34, to: "out", round: Math.PI, at: "water" }, { model: "flatboat", seed: 0, s: at(2, GREAT.lake[0] + 4), d: GREAT.lake[1] - 12, at: "water", round: 0.7, afloat: true }],
    [{ model: "hoist", seed: 1, params: { drop: 16 }, s: at(2, -66), d: -12.5, to: "out", round: Math.PI }, { model: "polelantern", seed: 1, params: { lit: 1 }, s: at(2, -78), d: -7 }],
    [{ model: "hoist", seed: 2, params: { drop: 12 }, s: at(2, 114), d: -12.5, to: "out", round: Math.PI }],
    // the temple that broke in two with its island: what stands on one side of the gap goes on on the other
    // (one walks through its gate: across the way, with nothing lying in it. It stood along the way until 2026-12-26, one pillar behind the other, and eye and travelers went through both: `touch` looks)
    [{ model: "ruin", seed: 4, s: t1.s + t1.r - 20, d: 12, size: 1.7 }, { model: "ruin", seed: 0, params: { swept: 1 }, s: t1.s + t1.r - 10, d: 0, size: 1.9 }, { model: "ruin", seed: 1, s: at(3, 16), d: 34, size: 1.7, to: "out" }],
    [{ model: "ruin", seed: 4, s: t2.s - t2.r + 22, d: -12, size: 1.7 }, { model: "ruin", seed: 5, s: t2.s - t2.r + 32, d: -30, size: 1.8, round: 0.5 }, { model: "ruin", seed: 3, s: at(4, 16), d: -26, size: 1.6, to: "out" }],
    // the hanging gardens: who tends them, and their bees
    [{ model: "timberhouse", seed: 2, params: { lit: 0.3 }, s: at(5, -148), d: -58, to: "out" }, { model: "beehive", seed: 4, s: at(5, -170), d: -42, to: "out" }, { model: "beehive", seed: 2, s: at(5, -162), d: -38, to: "out" }, { model: "hayrack", seed: 1, s: at(5, -128), d: -36, round: 0.3 }],
    [{ model: "timberhouse", seed: 0, params: { lit: 0.3 }, s: at(5, 154), d: -74, to: "out", round: 0.3 }, { model: "timberhouse", seed: 3, params: { lit: 0.3 }, s: at(5, 178), d: -52, to: "out", round: -0.2 }, { model: "beehive", seed: 1, s: at(5, 134), d: -44, to: "out" }],
    // (picking, step by step)
    [who(5, "folk-hoe-2", -150, -27, 0.6), who(5, "folk-hoe", -132, -40, 2.1), who(5, "folk-pails", -112, -12, 1.5), who(5, "folk-hoe-2", -60, -30, 3.6)],
    [who(5, "folk-hoe", 24, -28, 1.1), who(5, "folk-hoe-2", 44, -44, 2.7), who(5, "folk-sit-2", 66, -24, 1.4), who(5, "folk-child", 58, -15, 4.4), who(5, "folk-hoe", 108, -32, 0.3)],
    [{ model: "windmill", seed: 1, params: { lit: 0.4 }, s: at(5, -6), d: onStep(5, -6, -128), to: "out", size: 1.1 }],
    [{ model: "moorhut", seed: 1, params: { lit: 1 }, s: at(5, 286), d: -36, to: "out" }],
    // the mountain that has come apart: seen from the first bridge on (the concept session's idea, 2026-12-25; it stands here so that one can judge it at its size, and goes again if the owner takes another)
    [{ model: "cloven", s: CLOVEN[0], d: CLOVEN[1], at: "air", up: -90 }],
    // (and lights on some that one only sees)
    ...seen.map((o, i): Piece[] => [
      [{ model: "timberhouse", seed: 1, params: { lit: 0.6 }, ...on(o, -0.08, 0.4), to: "out" as const, round: 0.4 }, { model: "timberhouse", seed: 3, params: { lit: 0.6 }, ...on(o, 0.16, 0.32), to: "out" as const, round: 1 }, ...(o.r > 60 ? [{ model: "firetower", seed: 3, params: { lit: 1 }, ...on(o, 0.3, 0.42), size: 1.5 }] : [])],
      [{ model: "castle", seed: 1, ...on(o, 0, 0), size: 0.9 }],
      [{ model: "windmill", seed: 5, ...on(o, 0, 0.2), to: "out" as const, size: 1.2 }],
      [{ model: "ruin", seed: 1, ...on(o, 0, 0.18), size: 2 }],
      [{ model: "timberhouse", seed: 0, params: { lit: 0.6 }, ...on(o, -0.2, 0.2), to: "out" as const }, { model: "timberhouse", seed: 2, params: { lit: 0.6 }, ...on(o, 0.1, 0.36), to: "out" as const, round: 0.7 }],
    ][(i + N / 1000) % 5]),
    // (by quarters of the way over: each is drawn as finely as it is near)
    ...[0, 1, 2, 3].map((k) => loose().filter((p) => Math.floor((p.s - 1240) / 638) === k)),
  ]; },
};
export interface Stood { model: string; seed: number; params: Params; x: number; y: number; z: number; fx: number; fz: number; size: number; afloat?: boolean; r: number }
/** A group of them as it stands, by its name ("Sea cliffs/0"). */
export function marksOf(name: string): Stood[] | undefined {
  const [land, nth] = name.split("/"),
    l = MARKS[land]?.()[Number(nth)];
  return l?.flatMap((p) => {
    // (in the canyon `d` goes toward the gorge, whichever side that lies on there)
    const o = land === "Great canyon" ? inCanyon(p.s, p.d) : placed(land, p.s, p.d);
    if (!o) return [];
    const [ax, az] = p.to === "world" ? [1, 0] : p.to === "out" ? o.out : o.on,
      // (what is told by the side has its other side where that is mirrored: seen from the way it is the same)
      t = (p.round ?? 0) * o.side, c = Math.cos(t), s = Math.sin(t), k = p.to === "out" || p.to === "world" ? 1 : o.side,
      h = p.foot ? ground(o.x - k * (ax * c - az * s) * p.foot, o.z - k * (ax * s + az * c) * p.foot) : ground(o.x, o.z), wet = (d: number) => { const q = placed(land, p.s, d)!, g = ground(q.x, q.z); return G.level > g ? G.level : undefined; },
      // (what leans on the cliff has its foot in it, and the water before it)
      level = p.at === "water" ? [0, 25, 45, 65, 90].map((m) => wet(p.d + m)).find((v) => v !== undefined) : undefined;
    // (what belongs in the water is not put up on land: near a country's border its sea has not begun yet)
    if (p.at === "water" && level === undefined) return [];
    const rim = p.at === "rim" ? ground(...((q: Placed) => [q.x, q.z] as [number, number])(placed(land, p.s, 0)!)) : 0,
      y = p.at === "water" ? level! : p.at === "rim" ? rim : p.at === "air" ? ((q: Placed) => ground(q.x, q.z))(placed(land, 800, 0)!) - aloftWay(800) + aloftWay(p.s) : h;
    // (nor does a stone hang inside a wall or an island, or just over one)
    if (p.at === "air" && h > y - 2.5 * Number(p.params?.size ?? 0) - 6) return [];
    return [{ model: p.model, seed: p.seed ?? 0, params: p.params ?? {}, x: o.x, y: y + (p.up ?? 0), z: o.z, fx: k * (ax * c - az * s), fz: k * (ax * s + az * c), size: p.size ?? 1, afloat: p.afloat, r: p.reach ?? REACH[p.model] ?? 4 }];
  });
}
/** What stands beside the way over the pass: blocks that have come down, pines bent by the wind, a wall of a sheepfold, a heap of stones, never the same twice running. Not in the gap, not in the brook (some 64 m off), not in a lake nor before the great one, nor where somebody lives. */
export function passLooms(): Parameters<typeof loom>[0][] {
  const P = PASS, out: Parameters<typeof loom>[0][] = [], KINDS = ["blocks", "grove", "oldwall", "blocks", "pine", "cairn", "grove", "wall"] as const, FAR = { blocks: [14, 27], grove: [15, 24], oldwall: [8, 13], pine: [10, 20], cairn: [8, 11], wall: [15, 26] }, HALF: Record<string, number> = { oldwall: 34, blocks: 20, grove: 30 };
  let was = "", i = 0; for (let s = -520 + 90 * hash2(0, 1, 697 + P.n); s < PASS_LONG + 500; i++) {
    const R = (k: number) => hash2(i, k, 697 + P.n), kind = KINDS[Math.floor(KINDS.length * R(2))], half = HALF[kind] ?? 8, off = FAR[kind][0] + (FAR[kind][1] - FAR[kind][0]) * R(3), k = s > P.over && s < P.over + 1300 ? -P.side : R(4) < 0.5 ? -1 : 1;
    if ([P.top, P.over].some((g) => Math.abs(s - g) < 110 + half)) { s += 30; continue; }
    if (kind === was || P.lakes.some((l) => Math.sign(l[1]) === k && Math.hypot(s - l[0], (k * off - l[1]) * 1.25) < 1.35 * l[2] + 20)) { s += 6; continue; }
    out.push({ s, d: k * off, kind, seed: Math.floor(6 * R(5)) }); was = kind; s += 2 * half + 95 + 95 * R(6);
  }
  return out;
}
/** What stands on the plain before the wall at the islands and behind it, in the country's borders too (half a kilometre at each end): pines, a wall that is left of a house, a heap of stones, every 110 to 190 m (a kilometre of bare meadow lay behind the last wall, 2 and 5 January 2027). */
export function islesLooms(): Parameters<typeof loom>[0][] {
  const N = SKY.n, out: Parameters<typeof loom>[0][] = [], KINDS = ["grove", "wall", "pine", "oldwall", "grove", "cairn"] as const, FAR = { grove: [15, 24], oldwall: [8, 13], pine: [10, 20], cairn: [8, 11], wall: [15, 26] };
  let was = -1, i = 0; for (const [from, to] of [[-540, 380], [4600, 5540]]) for (let s = from + 70 * hash2(i, 1, 698 + N); s < to; i++) { let k = Math.floor(KINDS.length * hash2(i, 2, 698 + N)); if (k === was) k = (k + 1) % KINDS.length; const kind = KINDS[k], [a, b] = FAR[kind], half = kind === "grove" || kind === "oldwall" ? 30 : 8; out.push({ s: s + half, d: (hash2(i, 4, 698 + N) < 0.5 ? -1 : 1) * (a + (b - a) * hash2(i, 3, 698 + N)), kind, seed: Math.floor(6 * hash2(i, 5, 698 + N)) }); was = k; s += 2 * half + 80 + 80 * hash2(i, 6, 698 + N); }
  return out;
}
/** How far they reach (m): nothing else is built there, and nothing grows. */
const REACH: Record<string, number> = { caveroof: 0, glowcaps: 2, skystone: 0, cloven: 0, canyonroof: 60, townvault: 88, townwork: 0, stall: 2, pots: 1, crates: 1, handcart: 1.5, canyonlights: 1, canyonbrow: 20, canyonfalls: 5, edgehouse: 5, kitepost: 1, flagline: 0, washline: 0, lookout: 2, onetree: 1.5, mudhouse: 6, seaarch: 30, seastack: 14, giantbones: 30, ropebridge: 20, rocktower: 14, "painted-peatcut": 5, "painted-moorhut": 6, "painted-waystone": 1, fjordhouse: 7, hayrack: 4, stilthut: 7, levernet: 6, polelantern: 1, fishtrap: 6, drownedshrine: 2, menhir: 1.6, trilithon: 3, ruin: 9, castle: 24, drownedstair: 30, sailboat: 5, firetower: 7, windmill: 7, timberhouse: 7, beehive: 3, shrine: 1.5, cairn: 2, flatboat: 4, lotusbed: 6 };
/** All there are in this day, by name. */
export const marksHere = (): string[] => Object.entries(MARKS).flatMap(([land, l]) => (placed(land, 0, 0) ? l().map((_, i) => `${land}/${i}`) : []));
