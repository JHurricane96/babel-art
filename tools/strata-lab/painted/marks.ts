// What stands at one place in a new country and nowhere else: the arch at a headland, the ring of stones, the beast's bones in the canyon's wall. The countries laid along the way (regions.ts, `BYWAY`)
// know where they want them: `s` metres into the land (0 to 5000), `d` metres to the side its sea or gorge lies on. The road takes them up among all that is built (road.ts, `plots`).
import { G, ground } from "../vista/land";
import type { Params } from "../concept/models/types";
import { CAPS, CAVE, HUTS, LAMPS } from "./caves";
import { CANYON, COAST, DWELLINGS, TOWN, GREAT, ISLES, onRim, onStep, PASS, RIDGE, aloftWay, FLOOD, MOOR, OVERHANG, SPRING, canyonWay, coastEdge, overhangAt, rimAt, springGreen, springRun } from "./newlands";
import { hash2 } from "../vista/common";
import { ropeWay } from "../concept/models/painted-canyon";
import { type Placed, placed } from "./regions";

/** One piece: how it is turned: its x goes on along the way, or out to the side (as `d` does), and so far round from there (radians); whether its foot is on the ground or at the water; and how much higher or lower. */
interface Piece { model: string; seed?: number; params?: Params; s: number; d: number; /** ("world": as the world lies, for what is told in it: canyon.ts) */ to?: "on" | "out" | "world"; round?: number; /** As high as the ground so many metres behind it. */ foot?: number; /** ("rim": as high as the way is there; "air": as high as the way of the cliffs and islands is there, bridge or not) */ at?: "ground" | "water" | "rim" | "air"; up?: number; size?: number; afloat?: boolean }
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
/** The houses of the town in the canyon's near wall: metres from its middle, metres to the side, which, how large (a round one is a tower). */
const townHouses = (): Piece[] => ([[-77, -14.5, 1, 1.1], [-46, -16, 3, 1.25], [-19, -16.4, 0, 1.3], [-3, -17, 4, 1.2], [25, -16, 2, 1.25], [39.5, -17.4, 1, 1.3], [53, -15, -1, 1.55], [67, -15.4, 3, 1.15], [-52, -33.5, 4, 1.15], [-17, -34.4, 1, 1.2], [-3.5, -33, -1, 1.9], [23, -34.6, 0, 1.25], [36, -33.4, 3, 1.2], [49, -34.4, -1, 1.7], [60, -32.6, 1, 1.05]] as const)
  .map(([ds, d, seed, size], i): Piece => (seed < 0 ? { model: "beehive", seed: 5, s: TOWN.s + ds, d, to: "out", size } : { model: "mudhouse", seed, params: { lit: 1, earth: ["#efdcb4", "#e2bf92", "#f2e2c2", "#d9a987"][i % 4] }, s: TOWN.s + ds, d, to: "out", round: 0.22 * (hash2(i, 5, 682) - 0.5), size }));
/** Where the canyon's own models are told from: metres in, metres to the side, height over the rim. */
export const SITS = { town: [CANYON.town, -20, CANYON.bench + 20], roof: [OVERHANG.s, overhangAt(0, 40)[1], OVERHANG.roof], spring: [CANYON.spring, -60, CANYON.bench] } as const;
const sits = (model: string, [s, d, h]: readonly [number, number, number]): Piece => ({ model, s, d, to: "world", at: "rim", up: h - canyonWay(s) });
/** The town at the foot of the great island's mountain: a house to each level place on its steps, their doors to the way and to the drop. */
const GREATS = 2216, GARDENS = 3274;
const town = (): Piece[] => ([[-62, 38, 1], [-40, 41, 0], [-16, 36, 2], [8, 40, 3], [30, 37, 1], [54, 42, 0], [82, 38, 2], [-52, 58, 3], [-26, 62, 1], [2, 58, 0], [26, 63, 2], [50, 60, 3], [76, 64, 1], [-34, 82, 0], [-6, 84, 2], [22, 83, 1], [48, 86, 3], [72, 84, 0], [104, 46, 3], [112, 70, 2]] as const).map(([ds, d, seed], i): Piece => { const u = ds + 5 * (hash2(i, 1, 692) - 0.5); return { model: "timberhouse", seed, params: { lit: 0.25 + 0.5 * hash2(i, 3, 692) }, s: GREATS + u, d: onStep(2, u, d), to: "out", round: Math.PI + 0.5 * (hash2(i, 4, 692) - 0.5) }; });
/** Somebody on an island's steps, so many metres on from its middle and to the side of the way. */
const who = (k: 2 | 5, model: string, ds: number, d: number, round = 0): Piece => ({ model, s: (k === 2 ? GREATS : GARDENS) + ds, d: Math.abs(d) > 20 ? onStep(k, ds, d) : d, to: "out", round });
/** Pieces of rock that hang between the islands, from the size of a house to that of a table, clear of the islands, the bridges and the walls. */
const loose = (): Piece[] => Array.from({ length: 120 }, (_, i): Piece => {
  const big = hash2(i, 1, 691) ** 1.8, s = 1240 + 2550 * hash2(i, 2, 691);
  return { model: "skystone", seed: 40 + i, params: { size: 3.2 + 12 * big, trees: big > 0.6 ? 1 : 0, isle: 1 }, s, d: (hash2(i, 3, 691) < 0.5 ? -1 : 1) * (30 + 120 * hash2(i, 4, 691) ** 1.4), at: "air", up: -58 + 105 * hash2(i, 5, 691), round: i };
}).filter((p) => ISLES.every((o) => Math.hypot(p.s - o.s, p.d - o.d) > o.r * 1.25 + 2 * Number(p.params!.size))).filter((p) => !(p.s > 1880 && p.s < 2550 && p.d > 0 && p.d < 380) && !(p.s > 2900 && p.s < 3650 && p.d < 0)).slice(0, 44);
/** Bananas and reeds on the garden steps, by the water and away from it, never in it nor by the house. */
const garden = (): Piece[] => Array.from({ length: 90 }, (_, i): [number, number] => [-104 + 208 * hash2(i, 1, 671), -20 - 84 * hash2(i, 2, 671)]).filter(([a, d]) => springGreen(CANYON.spring + a, d, a, d) > 0.6 && Math.abs(a - springRun(d)) > 5 && Math.hypot(a - SPRING.house[0], d - SPRING.house[1]) > 11 && Math.hypot(a - SPRING.hut[0], d - SPRING.hut[1]) > 9)
  .slice(0, 26).map(([a, d], i) => ({ model: "onetree", seed: i % 6, params: { kind: "banana", h: 2.4 + 2 * hash2(i, 3, 671) }, s: CANYON.spring + a, d, round: i }));
const MARKS: Record<string, () => Piece[][]> = {
  "Sea cliffs": () => {
    const h1 = bay(900, 250), h2 = bay(2050, 250), f1 = head(1390, 30), f2 = head(2480, 40);
    return [
      [{ model: "seaarch", seed: 1, params: { free: 1 }, s: h1 + 60, d: 215, to: "on", round: 0.3, at: "water" }],
      [stack(h1 - 95, 190, 0, 44), stack(h1 - 60, 250, 1, 28)],
      [stack(h2 + 30, 170, 2, 55), stack(h2 + 85, 235, 3, 36), stack(h2 - 55, 260, 4, 25)],
      // (a shepherd by a wall, landward of the way)
      [{ model: "fieldwall", seed: 1, s: 1330, d: -34 }, { model: "folk-shepherd", s: 1322, d: -26, round: 0.8 }],
      // (the island one can walk to)
      [{ model: "ruin", seed: 2, s: COAST.isle[0], d: COAST.isle[1], size: 1.5 }, { model: "standing", seed: 1, s: COAST.isle[0] - 22, d: COAST.isle[1] - 9 }],
      // (boats that the sea has left lying)
      [{ model: "sailboat", seed: 1, s: 3090, d: 46, round: 0.6, up: -0.5 }, { model: "sailboat", seed: 4, s: 3132, d: 72, round: 2.1, up: -0.5 }],
      // (a farm in the fjord: by the path, looking at the water; and its neighbours' on a ledge across, 155 m up in a hanging valley, with a ladder down)
      [{ model: "fjordhouse", seed: 0, s: 4470, d: -44, to: "out", round: 0.15 }, { model: "fjordhouse", seed: 1, s: 4494, d: -50, to: "out", round: -0.2 }, { model: "hayrack", seed: 0, s: 4452, d: -34, round: 0.3 }],
      [{ model: "fjordhouse", seed: 3, s: 4675, d: coastEdge(4660) + 313, to: "out", round: Math.PI }, { model: "fjordhouse", seed: 2, s: 4691, d: coastEdge(4660) + 312, to: "out", round: Math.PI - 0.3 }, { model: "hayrack", seed: 1, s: 4661, d: coastEdge(4660) + 315 }],
      // (a light for the boats on one headland, its fire burning; on another, far from it, one that is cold for good. Half as large again and more: at its own 4 to 5 m, alone on an open headland, it looked like somebody sitting there)
      [{ model: "lighttower", seed: 1, params: { lit: 1 }, s: f1, d: coastEdge(f1) - 14, to: "out", round: 2.4, size: 1.3 }],
      [{ model: "lighttower", seed: 3, s: f2, d: coastEdge(f2) - 14, to: "out", round: -Math.PI / 2, size: 1.2 }],
    ];
  },
  "Great canyon": () => [
    // (its wall's face lies 1.5 m behind its middle; one sees it from the bench)
    [{ model: "giantbones", seed: 0, params: { wall: 0 }, s: CANYON.bones, d: -17.2, up: -0.4 },
      // (and who digs them out)
      { model: "folk-hoe", s: CANYON.bones - 11, d: -7.5, round: 2.4 }, { model: "folk-hoe-2", s: CANYON.bones + 5, d: -8.5, round: 1.7 }, { model: "folk-pails", s: CANYON.bones + 15, d: -6, round: 0.4 }],
    // (from the rim over to a piece of the plain that was left standing: newlands.ts, `CANYON.lookout`)
    ...[-1, 1].map((k): Piece[] => { const [ss, , gap, by] = CANYON.lookout, { span, sag, up, out } = ROPE(rimAt(ss + k * by), gap); return [{ model: "ropebridge", seed: 0, params: { span, sag }, up, s: ss + k * by, d: out(0), to: "out", at: "rim" }]; }),
    [{ model: "cairn", seed: 2, s: CANYON.lookout[0] + 14, d: rimAt(CANYON.lookout[0] + 14) + CANYON.lookout[2] + 33, size: 1.4 }],
    // (standing stones of the canyon's own beds, on the plain across from the rim, each alone in sight. Models, not land: newlands.ts, at `DRY`)
    [{ model: "rocktower", seed: 1, s: 262, d: -66, round: 0.6 }],
    [{ model: "rocktower", seed: 0, s: 745, d: -118, round: 2 }],
    [{ model: "rocktower", seed: 3, s: 4690, d: -80, round: 1.2 }],
    // (the spring that breaks out of the wall, and the gardens on the steps under it: a house, a store, palms, somebody at work)
    [sits("canyonfalls", SITS.spring), { ...sits("canyonbrow", SITS.spring) }, ...SPRING.palms.map(([a, d], i): Piece => ({ model: "onetree", seed: i, params: { kind: "palm", h: 9 + 5 * hash2(i, 4, 671) }, s: CANYON.spring + a, d, round: i * 2 })), ...garden(),
      { model: "mudhouse", seed: 2, params: { lit: 0.4 }, s: CANYON.spring + SPRING.house[0], d: SPRING.house[1], to: "out", round: 0.3 }, { model: "mudhouse", seed: 5, s: CANYON.spring + SPRING.hut[0], d: SPRING.hut[1], to: "out", round: -0.4 },
      { model: "folk-hoe", s: CANYON.spring - 24, d: -27, round: 1.1 }, { model: "folk-hoe-2", s: CANYON.spring + 34, d: -47, round: 2.4 }, { model: "folk-pails", s: CANYON.spring - 14, d: -31, round: 0.2 }],
    // the town in the near wall, through which one walks (newlands.ts, `TOWN`): its roof and its walls; the houses on the street and on the step behind them, by halves; what hangs out over the drop; what goes on there
    [sits("townvault", SITS.town), sits("townwork", SITS.town)],
    ...[-1, 1].map((k) => townHouses().filter((p) => Math.sign(p.s - TOWN.s + 0.5) === k)),
    ...([[-66, 1, 22], [57, 2, 30]] as const).map(([ds, seed, drop]): Piece[] => [{ model: "hoist", seed, params: { drop }, s: TOWN.s + ds, d: TOWN.edge + 3, to: "out", foot: 4.5 }]),
    [...[-46, 14, 40].map((ds, i): Piece => ({ model: "flagline", seed: i, params: { span: 19 + 2 * i, sag: 0.08 }, s: TOWN.s + ds, d: -3.5, to: "out", round: 0.16 * (i - 1), up: 11.2 + 0.7 * i })), ...[-76, -19, 26, 49, 74].map((ds, i): Piece => ({ model: "polelantern", seed: i, params: { lit: 1 }, s: TOWN.s + ds, d: i % 2 ? 6.2 : -7.4, to: "out", round: i % 2 ? Math.PI : 0 })), ...[-60, -27, 6, 43, 70].map((ds, i): Piece => ({ model: "polelantern", seed: i + 2, params: { lit: 1 }, s: TOWN.s + ds, d: i < 1 || i > 3 ? -21 : -29.6, to: "out" })), { model: "washline", seed: 1, s: TOWN.s - 9.5, d: -26.8, up: 7.6 }, { model: "washline", seed: 3, s: TOWN.s + 46, d: -9.4, up: 4.1, size: 0.9 }],
    [["folk-tea", -14, -8.4, 0.2], ["folk-sit", -47, -8.2, 0.4], ["folk-pails", -27, -6.2, 0.1], ["folk-child", 5, -7, 2.2], ["folk-child-2", 7, -8.4, 0.6], ["folk-well", 30, -8.8, 1.2], ["folk-sit-2", 41, 3.9, 3.3], ["folk-pails-2", 62, -6.4, 3], ["folk-tea", 20, -27.6, 0.3], ["folk-sit", -70, 3.8, 3]].map(([model, ds, d, round]): Piece => ({ model: String(model), s: TOWN.s + Number(ds), d: Number(d), to: "out", round: Number(round) })),
    [["stall", -24, -8.6, 0], ["pots", -20.5, -7.6, 1], ["crates", 27, -8.2, 0.4], ["stall", 34.5, -8.4, 0], ["pots", 37.6, -7.8, 2], ["handcart", -52, -7.2, 1.3], ["pots", 65, -8.6, 0.5], ["crates", -71, -8, 0.2]].map(([model, ds, d, round], i): Piece => ({ model: String(model), seed: i, s: TOWN.s + Number(ds), d: Number(d), to: "out", round: Number(round), size: 1.15 })),
    // (the dwellings under the long overhang in the far wall, seen from the path across the gorge; lights in every one, for they are 380 m away and more)
    [sits("canyonroof", SITS.roof), sits("canyonlights", SITS.roof), ...DWELLINGS.map(({ ds, q, w, h, round }, i): Piece => { const [s, d] = overhangAt(ds, q); return round ? { model: "beehive", seed: 5, s, d, to: "out", round: Math.PI, size: h / 4.4 } : { model: "mudhouse", seed: h > 8 ? 2 : i % 5, params: { lit: 1, earth: ["#efdcb4", "#e6cba0", "#f2e2c2"][i % 3] }, s, d, to: "out", round: Math.PI + 0.24 * (hash2(i, 5, 671) - 0.5), size: Math.max(w / 6, h / 8) }; })],
  ],
  "Misty moor": () => [
    [...ring(9, 13.5, MOOR.ring[0], MOOR.ring[1], (i) => ({ seed: i % 6, params: { h: 3.4 + ((i * 7) % 5) * 0.4 } })), { model: "trilithon", seed: 1, s: MOOR.ring[0], d: MOOR.ring[1], round: 0.5 }],
    // (two rows of stones that lead to it)
    Array.from({ length: 12 }, (_, i) => ({ model: "menhir", seed: (i * 5) % 6, params: { h: 2 + ((i * 3) % 4) * 0.3 }, s: 1390 + 24 * (i >> 1), d: i % 2 ? 8 : -8, round: i })),
    // (its gate looks at the way)
    [{ model: "castle", seed: 0, s: MOOR.castle[0], d: MOOR.castle[1], to: "out" }],
    // (the brook and the flooded forest's channels are bridged by works.ts, as every stream across the way is)
    // (peat is dug by the bog, and dries in rows; an old cutting further on; a hut by the brook; stones with lines cut into them, where ways part)
    [{ model: "painted-peatcut", seed: 0, s: 1096, d: -20, to: "out", round: Math.PI }, { model: "painted-peatcut", seed: 1, s: 1110, d: -26, round: 0.4 }, { model: "painted-peatcut", seed: 3, s: 1084, d: -28, round: 0.2 }],
    [{ model: "painted-moorhut", seed: 0, s: 2390, d: -34, to: "out", round: 0.2 }, { model: "painted-peatcut", seed: 1, s: 2408, d: -40, round: 1.2 }],
    [{ model: "painted-waystone", seed: 0, s: 640, d: -6.5, to: "out" }], [{ model: "painted-waystone", seed: 1, s: 2860, d: 6.2, to: "out", round: Math.PI }], [{ model: "painted-waystone", seed: 2, s: 4420, d: -7, to: "out" }],
  ],
  "Flooded forest": () => [
    // (its flight of steps looks at the way)
    [{ model: "drownedstair", seed: 0, s: FLOOD.stair[0], d: FLOOD.stair[1], to: "out", round: Math.PI, at: "water" }],
    [{ model: "flatboat", seed: 0, s: 2060, d: 34, at: "water", round: 0.5, afloat: true }, { model: "flatboat", seed: 2, s: 2110, d: 58, at: "water", round: 2, afloat: true }],
    [{ model: "flatboat", seed: 1, s: 2560, d: 40, at: "water", round: 1.1, afloat: true }],
    [{ model: "lotusbed", seed: 0, s: 2300, d: 22, at: "water" }, { model: "lotusbed", seed: 1, s: 2326, d: 31, at: "water" }, { model: "lotusbed", seed: 2, s: 2350, d: 20, at: "water" }],
    // (a village on stilts at the lake's near side, its nets and traps, a light for the evening; and a shrine by itself, half drowned)
    [{ model: "stilthut", seed: 0, s: 2330, d: 38, to: "out", round: Math.PI, at: "water" }, { model: "stilthut", seed: 1, s: 2354, d: 50, to: "out", round: 2.6, at: "water" }, { model: "stilthut", seed: 2, s: 2306, d: 54, to: "out", round: 3.6, at: "water" }, { model: "stilthut", seed: 3, s: 2378, d: 36, to: "out", round: 2.9, at: "water" },
      { model: "levernet", seed: 0, params: { up: 0.6 }, s: 2286, d: 32, to: "out", at: "water" }, { model: "polelantern", seed: 0, params: { lit: 1 }, s: 2343, d: 27, at: "water" }, { model: "fishtrap", seed: 1, s: 2402, d: 46, at: "water" }, { model: "fishtrap", seed: 2, s: 2266, d: 50, round: 0.8, at: "water" },
      // (further out: two more houses, and two more nets, one down and one up)
      { model: "stilthut", seed: 1, s: 2296, d: 84, to: "out", round: 3.4, at: "water" }, { model: "stilthut", seed: 0, s: 2352, d: 88, to: "out", round: 2.8, at: "water" }, { model: "levernet", seed: 1, params: { up: 0.1 }, s: 2436, d: 30, to: "out", round: 0.3, at: "water" }, { model: "levernet", seed: 2, params: { up: 0.9 }, s: 2222, d: 36, to: "out", round: -0.2, at: "water" },
      { model: "flatboat", seed: 2, s: 2338, d: 33, at: "water", round: 1.2, afloat: true }, { model: "flatboat", seed: 1, s: 2362, d: 43, at: "water", round: 2.6, afloat: true }] as Piece[],
    // (their gardens float before the village, side by side, with lanes between them for a boat)
    [...[0, 1, 2, 3, 4, 5].map((i): Piece => ({ model: "floatgarden", seed: i, s: 2452 + 5.6 * i + (i % 2), d: 34 + 3 * ((i * 2) % 3), to: "out", round: Math.PI / 2 + 0.05 * (i % 3), at: "water" })), { model: "flatboat", seed: 0, s: 2466.4, d: 30, round: 1.5, at: "water", afloat: true }],
    [...[0, 1, 2, 3].map((i): Piece => ({ model: "floatgarden", seed: i + 2, s: 2176 + 5.8 * i, d: 46 + 2 * (i % 3), to: "out", round: Math.PI / 2 - 0.06 * (i % 2), at: "water" })), { model: "flatboat", seed: 1, s: 2184.7, d: 36, round: 1.7, at: "water", afloat: true }],
    [{ model: "drownedshrine", seed: 1, s: 1700, d: 26, to: "out", round: Math.PI, at: "water" }, { model: "polelantern", seed: 1, params: { lit: 1 }, s: 1690, d: 19, at: "water" }, { model: "polelantern", seed: 3, params: { lit: 1 }, s: 1713, d: 21, at: "water" }],
    // (the lotus is harvested before the drowned stair)
    [{ model: "lotusbed", seed: 3, s: 3622, d: 24, at: "water" }, { model: "lotusbed", seed: 4, s: 3646, d: 33, at: "water" }, { model: "lotusbed", seed: 5, s: 3672, d: 23, at: "water" }, { model: "flatboat", seed: 0, s: 3634, d: 29, round: 0.6, at: "water", afloat: true }, { model: "flatboat", seed: 1, s: 3660, d: 27, round: 2.3, at: "water", afloat: true }, { model: "flatboat", seed: 2, s: 3648, d: 45, round: 1.4, at: "water", afloat: true }],
  ],
  // (the roof over the caves lies by the ground in the middle of their hall: cavern.ts)
  "Glowing caves": () => [
    [{ model: "caveroof", s: (CAVE.hall[0] + CAVE.hall[1]) / 2, d: 0, to: "world" }],
    [{ model: "cairn", seed: 1, s: 980, d: 9 }, { model: "polelantern", seed: 0, params: { lit: 1 }, s: CAVE.mouth - 8, d: 9 }, { model: "polelantern", seed: 1, params: { lit: 1 }, s: CAVE.out + 10, d: -8 }],
    // lamps along the causeway and in the passages, by turns to the right and to the left
    ...[0, 1, 2].map((t): Piece[] => LAMPS.filter((l) => l.t === t).map(({ i, s, d }): Piece => ({ model: "polelantern", seed: (t + i) % 4, params: { lit: 1 }, s, d, round: i }))),
    // toadstools as high as houses, which light the place (cavelight.ts), each group for itself: they are far apart
    ...CAPS.map(({ s, d, h, wet, round }, i): Piece[] => [{ model: "glowcaps", seed: i, params: { h }, s, d, round: round ?? i, ...(wet ? { at: "water" as const } : {}) }]),
    // who lives by the lake: huts on stilts under the far wall, their nets and boats
    ...[0, 1].map((t): Piece[] => HUTS.filter((_, i) => i % 2 === t).map(([s, d, seed, round]): Piece => ({ model: "stilthut", seed, params: { lit: 1 }, s, d, to: "out", round, at: "water" }))),
    [{ model: "levernet", seed: 0, params: { up: 0.6 }, s: 1655, d: 66, to: "out", at: "water" }, { model: "flatboat", seed: 0, s: 1690, d: 62, round: 0.5, at: "water", afloat: true }, { model: "flatboat", seed: 2, s: 1622, d: 58, round: 2.1, at: "water", afloat: true }, { model: "flatboat", seed: 1, s: 1880, d: 40, round: 1.2, at: "water", afloat: true }],
    // on the island, under the hole in the roof, the one tree there is
    [{ model: "ancient-oak", seed: 1, s: (CAVE.hall[0] + CAVE.hall[1]) / 2 + 2, d: -25, size: 1.5 }, { model: "shrine", seed: 1, params: { lit: 1 }, s: (CAVE.hall[0] + CAVE.hall[1]) / 2 - 8, d: 14, to: "out", round: Math.PI }],
    // lanterns along the ravine that leads up to the mouth, nearer to each other the nearer one is; and away from it on the other side
    ...[[700, -850, 960], [-1050, 1130, -1200], [2350, -2440, 2560], [-2720, 2900]].map((l, t): Piece[] => l.map((m, i): Piece => ({ model: "polelantern", seed: (t + i) % 4, params: { lit: 1 }, s: Math.abs(m), d: m > 0 ? 4.4 : -4.4, round: i }))),
  ],
  "High pass": () => [
    // in the gap: the tower one has seen from the moor on, and the heap of stones whoever comes over adds one to
    [{ model: "lighttower", seed: 0, params: { lit: 1 }, s: PASS.top - 6, d: -17.5, to: "out", round: 0.5, size: 1.3 }, { model: "lookout", seed: 0, s: PASS.top + 4, d: 9.5, to: "out" }],
    // (an older tower across from it, fallen in; small flags from one to the other, over the road)
    [{ model: "lighttower", seed: 3, s: PASS.top - 4, d: 17.5, to: "out", round: Math.PI, size: 1.15 }, ...[0, 1].map((i): Piece => ({ model: "flagline", seed: i, params: { span: 27, sag: 0.07 }, s: PASS.top - 6 + 2.6 * i, d: 0.4, to: "out", up: 11.4 - 0.9 * i }))],
    // behind it, where the land opens
    [{ model: "lookout", seed: 1, s: PASS.top + 34, d: 11, to: "out" }],
    // the last hut before the top, and its beasts' shed; and one by the lake
    [{ model: "timberhouse", seed: 3, params: { lit: 0.7 }, s: 1330, d: -46, to: "out", round: 0.3 }, { model: "hayrack", seed: 1, s: 1352, d: -38, round: 0.7 }, { model: "cairn", seed: 1, s: 1296, d: 9 }],
    [{ model: "moorhut", seed: 1, params: { lit: 1 }, s: 1886, d: 74, to: "out", round: 0.4 }],
    [{ model: "cairn", seed: 2, s: 640, d: -9 }, { model: "cairn", seed: 0, s: 2210, d: -9 }],
    // on the way down: a hamlet above the great lake
    [{ model: "timberhouse", seed: 0, params: { lit: 0.6 }, s: 3182, d: 118, to: "out", round: 0.2 }, { model: "timberhouse", seed: 2, params: { lit: 0.6 }, s: 3222, d: 134, to: "out", round: -0.3 }, { model: "timberhouse", seed: 1, params: { lit: 0.6 }, s: 3266, d: 122, to: "out", round: 0.1 }, { model: "hayrack", seed: 0, s: 3206, d: 104, round: 0.4 }],
    [{ model: "ruin", seed: 3, s: 3640, d: -34, size: 1.4, to: "out" }],
  ],
  // (each island its own: newlands.ts, `ISLES`, whose middles lie on the way at 1835, 1989, 2229, 2505, 2723 and 2901 m. Doors look at the way; the orchard's steps and the lake lie on its other side)
  "Floating islands": () => [
    // the landing: a shrine for whoever has come over
    [{ model: "shrine", seed: 3, params: { lit: 1 }, s: 1386, d: -8, to: "out" }, { model: "cairn", seed: 1, s: 1364, d: 9 }, { model: "polelantern", seed: 0, params: { lit: 1 }, s: 1346, d: -5 }],
    // the ridge: a watchman's fire on its crest, a hoist on its edge
    [{ model: "lighttower", seed: 0, params: { lit: 1 }, s: 1664 + RIDGE.watch[0], d: RIDGE.watch[1], size: 1.2, round: 1.2 }, { model: "cairn", seed: 2, s: 1602, d: 7 }],
    [{ model: "hoist", seed: 0, params: { drop: 14 }, s: 1660, d: 10.6, to: "out" }],
    // the great island: the town on its steps, by thirds
    ...[0, 1, 2].map((t): Piece[] => town().filter((_, i) => i % 3 === t)),
    // (and who lives there: at the well, with pails, before the doors, children on the green; in the fields)
    [who(2, "folk-well", 16, 19, 2.6), who(2, "folk-pails", 2, 15, 1.2), who(2, "folk-pails-2", 36, 17.5, 4.1), who(2, "folk-child", -12, 14, 0.4), who(2, "folk-child-2", -14, 16, 1.2), who(2, "folk-sit", -34, 24, 3.4), who(2, "folk-tea", 60, 18, 3.1)],
    [who(2, "folk-hoe", -84, 32, 0.8), who(2, "folk-hoe-2", -96, 50, 2.2), who(2, "folk-hoe", -128, 34, 1.6), who(2, "folk-hoe-2", -204, 30, 0.2)],
    // (houses that hang out over its edge, seen from the bridge onto it; washing between two of them)
    [rimHouse(2, 1, 74, 4), rimHouse(2, 1, 87, 1)], [rimHouse(2, 1, 112, 0), rimHouse(2, 1, 122, 3)], [rimHouse(5, -1, 46, 2)],
    // (two kites: one over the town's green, one over the gardens; and pines that grow out over an edge)
    [{ model: "kitepost", seed: 0, params: { long: 46 }, s: 2216 - 26, d: 22, size: 1.3 }], [{ model: "kitepost", seed: 3, params: { long: 42 }, s: 3274 + 96, d: -14, size: 1.3 }],
    [rimPine(1, 1, 26, 0)], [rimPine(1, -1, 70, 2)], [rimPine(2, 1, 150, 1)], [rimPine(5, 1, 60, 3)], [rimPine(4, -1, 34, 4)],
    [{ model: "windmill", seed: 2, params: { lit: 0.5 }, s: 2392, d: 86, to: "out", size: 1.25 }, { model: "hayrack", seed: 0, s: 2370, d: 60, round: 0.4 }, { model: "hayrack", seed: 1, s: 2402, d: 54, round: 1.2 }],
    [{ model: "castle", seed: 0, s: 2216 + GREAT.crag[0], d: GREAT.crag[1], to: "out", round: Math.PI, size: 1.35 }],
    [{ model: "ancient-oak", seed: 0, s: 2098, d: 92, size: 2.6 }],
    [{ model: "stilthut", seed: 3, s: 2216 + GREAT.lake[0] + 22, d: GREAT.lake[1] - 34, to: "out", round: Math.PI, at: "water" }, { model: "flatboat", seed: 0, s: 2216 + GREAT.lake[0] + 4, d: GREAT.lake[1] - 12, at: "water", round: 0.7, afloat: true }],
    [{ model: "hoist", seed: 1, params: { drop: 16 }, s: 2150, d: -12.5, to: "out", round: Math.PI }, { model: "polelantern", seed: 1, params: { lit: 1 }, s: 2138, d: -7 }],
    [{ model: "hoist", seed: 2, params: { drop: 12 }, s: 2330, d: -12.5, to: "out", round: Math.PI }],
    // the temple that broke in two with its island: what stands on one side of the gap goes on on the other
    // (one walks through its gate: across the way, with nothing lying in it. It stood along the way until 2026-12-26, one pillar behind the other, and eye and travelers went through both: `touch` looks)
    [{ model: "ruin", seed: 4, s: 2676, d: 12, size: 1.7 }, { model: "ruin", seed: 0, params: { swept: 1 }, s: 2686, d: 0, size: 1.9 }, { model: "ruin", seed: 1, s: 2650, d: 34, size: 1.7, to: "out" }],
    [{ model: "ruin", seed: 4, s: 2742, d: -12, size: 1.7 }, { model: "ruin", seed: 5, s: 2752, d: -30, size: 1.8, round: 0.5 }, { model: "ruin", seed: 3, s: 2806, d: -26, size: 1.6, to: "out" }],
    // the hanging gardens: who tends them, and their bees
    [{ model: "timberhouse", seed: 2, params: { lit: 0.3 }, s: 3126, d: -58, to: "out" }, { model: "beehive", seed: 4, s: 3104, d: -42, to: "out" }, { model: "beehive", seed: 2, s: 3112, d: -38, to: "out" }, { model: "hayrack", seed: 1, s: 3146, d: -36, round: 0.3 }],
    [{ model: "timberhouse", seed: 0, params: { lit: 0.3 }, s: 3428, d: -74, to: "out", round: 0.3 }, { model: "timberhouse", seed: 3, params: { lit: 0.3 }, s: 3452, d: -52, to: "out", round: -0.2 }, { model: "beehive", seed: 1, s: 3408, d: -44, to: "out" }],
    // (picking, step by step)
    [who(5, "folk-hoe-2", -150, -27, 0.6), who(5, "folk-hoe", -132, -40, 2.1), who(5, "folk-pails", -112, -12, 1.5), who(5, "folk-hoe-2", -60, -30, 3.6)],
    [who(5, "folk-hoe", 24, -28, 1.1), who(5, "folk-hoe-2", 44, -44, 2.7), who(5, "folk-sit-2", 66, -24, 1.4), who(5, "folk-child", 58, -15, 4.4), who(5, "folk-hoe", 108, -32, 0.3)],
    [{ model: "windmill", seed: 1, params: { lit: 0.4 }, s: 3268, d: onStep(5, -6, -128), to: "out", size: 1.1 }],
    [{ model: "moorhut", seed: 1, params: { lit: 1 }, s: 3560, d: -36, to: "out" }],
    // the mountain that has come apart: seen from the first bridge on (the concept session's idea, 2026-12-25; it stands here so that one can judge it at its size, and goes again if the owner takes another)
    [{ model: "cloven", s: 2720, d: -830, at: "air", up: -90 }],
    // (and lights on some that one only sees)
    [{ model: "timberhouse", seed: 1, params: { lit: 0.6 }, s: 1548, d: -574, to: "out", round: 0.4 }, { model: "timberhouse", seed: 3, params: { lit: 0.6 }, s: 1584, d: -588, to: "out", round: 1 }, { model: "firetower", seed: 3, params: { lit: 1 }, s: 1614, d: -556, size: 1.5 }],
    [{ model: "timberhouse", seed: 0, params: { lit: 0.6 }, s: 3576, d: -662, to: "out" }, { model: "timberhouse", seed: 2, params: { lit: 0.6 }, s: 3592, d: -688, to: "out", round: 0.7 }],
    [{ model: "castle", seed: 1, s: 2170, d: 560, size: 0.9 }],
    [{ model: "windmill", seed: 5, s: 2722, d: 214, to: "out", size: 1.2 }],
    [{ model: "ruin", seed: 1, s: 980, d: 326, size: 2 }],
    // (by quarters of the way over: each is drawn as finely as it is near)
    ...[0, 1, 2, 3].map((k) => loose().filter((p) => Math.floor((p.s - 1240) / 638) === k)),
  ],
};
export interface Stood { model: string; seed: number; params: Params; x: number; y: number; z: number; fx: number; fz: number; size: number; afloat?: boolean; r: number }
/** A group of them as it stands, by its name ("Sea cliffs/0"). */
export function marksOf(name: string): Stood[] | undefined {
  const [land, nth] = name.split("/"),
    l = MARKS[land]?.()[Number(nth)];
  return l?.flatMap((p) => {
    const o = placed(land, p.s, p.d);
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
    return [{ model: p.model, seed: p.seed ?? 0, params: p.params ?? {}, x: o.x, y: y + (p.up ?? 0), z: o.z, fx: k * (ax * c - az * s), fz: k * (ax * s + az * c), size: p.size ?? 1, afloat: p.afloat, r: REACH[p.model] ?? 4 }];
  });
}
/** How far they reach (m): nothing else is built there, and nothing grows. */
const REACH: Record<string, number> = { caveroof: 0, glowcaps: 2, skystone: 0, cloven: 0, canyonroof: 60, townvault: 88, townwork: 0, stall: 2, pots: 1, crates: 1, handcart: 1.5, canyonlights: 1, canyonbrow: 20, canyonfalls: 5, edgehouse: 5, kitepost: 1, flagline: 0, washline: 0, lookout: 2, onetree: 1.5, mudhouse: 6, seaarch: 30, seastack: 14, giantbones: 30, ropebridge: 20, rocktower: 14, "painted-peatcut": 5, "painted-moorhut": 6, "painted-waystone": 1, fjordhouse: 7, hayrack: 4, stilthut: 7, levernet: 6, polelantern: 1, fishtrap: 6, drownedshrine: 2, menhir: 1.6, trilithon: 3, ruin: 9, castle: 24, drownedstair: 30, sailboat: 5, firetower: 7, windmill: 7, timberhouse: 7, beehive: 3, shrine: 1.5, cairn: 2, flatboat: 4, lotusbed: 6 };
/** All there are in this day, by name. */
export const marksHere = (): string[] => Object.entries(MARKS).flatMap(([land, l]) => (placed(land, 0, 0) ? l().map((_, i) => `${land}/${i}`) : []));
