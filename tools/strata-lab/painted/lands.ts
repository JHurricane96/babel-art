// What grows and stands in particular countries (../concept/models/painted-lands.ts: cacti, hoodoos, arches, termite mounds, bamboo, mangroves, kapoks...): which where, how
// thick, how tall. What stands tall goes with the trees and is seen from far off, the rest with what lies low. Placed on cells of the world, so that every laying finds the same.
import { BIOMES } from "../../../engine/strata/biomes";
import { type GridSpec, KIND, TREE_KINDS, hash2, vnoise } from "../vista/common";
import type { Point } from "../vista/grids";
import { floodedAt, floodHalf } from "./regions";
import { G, ground as landAt } from "../vista/land";

/** Numbered on from 400. (New ones at the end.) */
const NAMES = ["saguaro", "organpipe", "candelabra", "pricklypear", "barrel", "hoodoo", "arch", "termite", "bamboo", "mangrove", "kapok", "heliconia", "serac", "lichen-boulder", "krummholz", "snow-spruce", "snow-fir", "snow-pine",
  "spinifex", "tussock", "cottongrass", "bluebell", "bracken", "poppy", "mosshummock", "waterlily", "lotus", "pampas", "drybush", "deadstalks", "thicket", "rootwood", "thrift", "windthorn", "tallwood", "youngwood", "deadwood", "fallenwood", "flamewood", "cottonwood", "ledgejuniper", "halfwood"];
/** The trees that stand in deep water: how tall each of the six is by itself (m), and how far it goes on under the water. */
const FLOODED: Record<string, { h: number[]; under: number }> = {
  rootwood: { h: [16.1, 12.7, 17.4, 17.5, 16.1, 10.8], under: 2.4 }, tallwood: { h: [34, 30, 32, 39, 30, 28], under: 2.4 }, youngwood: { h: [4.6, 4.9, 4.2, 3.9, 5.8, 4.3], under: 1.2 },
  deadwood: { h: [14.4, 20.1, 15.6, 8.1, 12.8, 14.6], under: 2.4 }, fallenwood: { h: [8.2, 9.4, 5.6, 8.5, 5.3, 8.4], under: 1.8 } };
export const LAND_NAMES: Record<number, string> = Object.fromEntries(NAMES.map((n, i) => [400 + i, n]));
const kindOf = (n: string) => 400 + NAMES.indexOf(n);
/** Those that no wind moves, and what they are asked for besides. */
export const isStiff = (kind: number) => ["saguaro", "organpipe", "candelabra", "pricklypear", "barrel", "hoodoo", "arch", "termite", "serac", "lichen-boulder", "mosshummock", "waterlily"].includes(LAND_NAMES[kind]),
  landParams = (kind: number): Record<string, string> => (["hoodoo", "arch"].includes(LAND_NAMES[kind]) ? { tint: "#b5623c" } : LAND_NAMES[kind] === "termite" ? { earth: "#a4552f" } : {});
/** How far from its foot a point may lie, in heights of the plant, and still be packed. (It was 2; bilberry, fern, cottongrass, bluebells, moss and lilies reach up to 2.63, so their outermost leaves moved at each change of version. 4 to 9 mm fine on the tallest tree.) */
export const REACHES = 3;
/** What reaches much further to the sides than up: it is made, and stands here, as if it were so many times as tall (trees.ts packs no point further out than `REACHES` heights). */
const WIDE: Record<string, number> = { spinifex: 1.3, cottongrass: 1.9, bluebell: 2.4, bracken: 1.6, poppy: 1.7, mosshummock: 3.9, thrift: 3, waterlily: 8.5, drybush: 1.4, thicket: 1.1, krummholz: 1.5, windthorn: 1.5 };
/** Shaped by the wind, which comes from their -x: all of a slope are turned the same way (plants.ts), and they reach nearly three times their height to the sides. */
export const isBent = (kind: number) => LAND_NAMES[kind] === "krummholz" || LAND_NAMES[kind] === "windthorn";
/** How far from its middle each of the six drawings of what floats reaches, in its own heights. */
const SPREAD: Record<string, number[]> = { waterlily: [13.8, 18.4, 13, 17.4, 24.7, 13.6], lotus: [1.5, 1.9, 1.2, 2, 1.6, 1.5] };
export const wideOf = (kind: number) => WIDE[LAND_NAMES[kind]] ?? 1;
/** How much further than others one keeps from its middle (m): a thicket is ten metres long. */
const THICKET = kindOf("thicket");
export const ROOTWOOD = kindOf("rootwood");
/** How far (m) the boughs of the six shapes hang out at most at the height of the eye, 4.6 m up, whatever their size (a little more for the slimmest: the road through the water lies higher than their feet); measured on the shapes (`sums/boughs.ts` holds the road against them). All half-grown trees kept 4.5 m from the road, and the walk
 * went through 54 of them on the trial day, one filled half the picture (29.01 km, 2026-12-25). */
const HANGS: Record<string, number[]> = { halfwood: [7.2, 8.5, 5.6, 6.9, 7.8, 7], bamboo: [5, 3.9, 6.8, 6.3, 4.6, 5.2] };
/** The same of the six trees on stilts between knee and just over the eye (0.5 to 5.8 m up), at 6, 8, ... 24 m of height. All of them kept 7.5 m from the road, and the eye went through one of 10 m and one of 18 m on 27 December 2026 (35.79 and 36.02 km). */
const BOUGHS = [[5.2, 6.9, 8.6, 7.1, 5, 6.2, 6.9, 7.7, 8.5, 9.3], [7.1, 9.5, 9.8, 8.5, 9.9, 11.4, 12.8, 11, 12.1, 13.2], [4.3, 5.8, 3.3, 4, 4.6, 5.3, 5.9, 6.6, 7.9, 8.6], [5.2, 6.9, 8.7, 8.2, 7.1, 8, 8.7, 8.1, 8.9, 9.7], [6.6, 8.8, 9.8, 11.8, 9.5, 10.9, 12.3, 13.5, 11.1, 12.1], [5.5, 7.4, 9.2, 10.3, 11.1, 8.4, 9.4, 10.5, 11.5, 12.6]],
  boughs = (seed: number, tall: number) => { const k = Math.max(0, Math.min(8.999, (tall - 6) / 2)), i = Math.floor(k); return Math.max(7.5, 0.8 + Math.max(BOUGHS[seed][i], BOUGHS[seed][i + 1])); };
export const roomOf = (kind: number) => (kind === THICKET ? 3.6 : 0);
interface Rule {
  of: string;
  /** One to a cell of so many metres, with this chance; so many together, within so many metres. */
  cell: number;
  p: number;
  h: [number, number];
  n?: [number, number];
  spread?: number;
  /** Only in patches so large (m), and how much of the land those are (0 to 1). */
  patch?: [number, number];
  /** The steepest it stands on (0.5), and whether it stands in shallow water too. */
  steep?: number;
  wet?: boolean;
  /** On the water itself, near its bank: not where it is deep, or they are rafts out on the open lake. */
  float?: boolean;
  /** Small, and seen only from near by: no further from the way than this (m). */
  near?: number;
  /** On snow. */
  snow?: boolean;
  /** All of a group are the same one. */
  same?: boolean;
  tall: boolean;
}
const t = (of: string, cell: number, p: number, h: [number, number], o: Partial<Rule> = {}): Rule => ({ of, cell, p, h, tall: true, ...o }),
  l = (of: string, cell: number, p: number, h: [number, number], o: Partial<Rule> = {}): Rule => ({ of, cell, p, h, tall: false, ...o });
const PEAR = (p: number) => l("pricklypear", 17, p, [0.8, 1.7], { n: [1, 4], spread: 3.4 }),
  BARREL = (p: number) => l("barrel", 13, p, [0.5, 1.2], { n: [1, 3], spread: 2 }),
  ROCKS = (p: number) => t("hoodoo", 150, p, [5, 14], { n: [2, 7], spread: 30, steep: 0.8 }),
  ARCH = (p: number) => t("arch", 850, p, [8, 15], { steep: 0.35 });
/** Drifts of small things: so many together in each, where the land has patches of it. */
const drift = (of: string, p: number, h: [number, number], n: [number, number], share: number, o: Partial<Rule> = {}) => l(of, 19, p, h, { n, spread: 8.5, patch: [75, share], near: 290, ...o }),
  LILIES = (p: number) => l("waterlily", 11, p, [0.14, 0.22], { float: true, n: [1, 4], spread: 6, patch: [50, 0.45], near: 290 }),
  LOTUS = (p: number) => l("lotus", 9, p, [0.9, 1.5], { float: true, n: [3, 9], spread: 5, patch: [45, 0.4], near: 290 }),
  MOSS = (share: number) => drift("mosshummock", 0.6, [0.24, 0.42], [2, 7], share),
  BRACKEN = (share: number) => drift("bracken", 0.7, [0.8, 1.5], [3, 9], share, { steep: 0.7 }),
  POPPIES = (share: number) => drift("poppy", 0.7, [0.5, 0.8], [6, 14], share),
  COTTON = (share: number) => drift("cottongrass", 0.75, [0.4, 0.68], [6, 14], share),
  TUSSOCK = (share: number) => drift("tussock", 0.8, [0.6, 1.2], [5, 13], share),
  SPINIFEX = (p: number) => l("spinifex", 7, p, [0.45, 0.9], { patch: [90, 0.55], near: 290 }),
  PAMPAS = (p: number) => l("pampas", 24, p, [2, 3.3], { n: [1, 5], spread: 7, patch: [110, 0.5] });
/** What covers the ground in one country and not in the next (the artist's painted-cover.ts). */
const COVER: Record<string, Rule[]> = {
  "Moss and sedge tundra": [COTTON(0.45), MOSS(0.3)],
  "Permafrost bog": [COTTON(0.6), MOSS(0.3)],
  "Shrub tundra": [COTTON(0.25)],
  "Frozen shore": [COTTON(0.25)],
  "Bog": [COTTON(0.55), MOSS(0.45)],
  "Spruce forest": [MOSS(0.5), BRACKEN(0.15)],
  "Birch and alder valley": [MOSS(0.35), BRACKEN(0.25)],
  "Temperate rainforest": [MOSS(0.6), BRACKEN(0.4)],
  "Cloud forest": [MOSS(0.55)],
  "Oak and beech woods": [drift("bluebell", 0.85, [0.4, 0.6], [9, 16], 0.34), BRACKEN(0.25), LILIES(0.6)],
  "Bracken and bluebell glades": [drift("bluebell", 0.9, [0.4, 0.6], [9, 16], 0.55), BRACKEN(0.5)],
  "Heath and moor": [BRACKEN(0.35), COTTON(0.15)],
  "Fen and reedbed": [LILIES(0.9), COTTON(0.2)],
  "River meadow": [LILIES(0.7), POPPIES(0.2)],
  "Limestone grassland": [POPPIES(0.35)],
  "Oak and maple woods": [BRACKEN(0.3), LILIES(0.6)],
  "River bottomland": [LILIES(0.8), PAMPAS(0.35)],
  "Prairie": [PAMPAS(0.3), TUSSOCK(0.2)],
  "Pine woods on sand": [BRACKEN(0.3), POPPIES(0.15)],
  "Evergreen oak woodland": [POPPIES(0.25)],
  "Bare limestone and herbs": [POPPIES(0.3), TUSSOCK(0.2)],
  "Oleander gully": [POPPIES(0.2), PAMPAS(0.3)],
  "Steppe in flower": [POPPIES(0.6)],
  "Grass steppe": [TUSSOCK(0.4), POPPIES(0.12)],
  "Sagebrush": [TUSSOCK(0.35)],
  "Salt steppe": [TUSSOCK(0.4)],
  "Silt bluffs and ravines": [TUSSOCK(0.35)],
  "Dune sea": [SPINIFEX(0.16)],
  "Rocky desert": [SPINIFEX(0.35)],
  "Gravel plain": [SPINIFEX(0.4)],
  "Slickrock canyons": [SPINIFEX(0.3)],
  "Dry wash with acacias": [SPINIFEX(0.4), TUSSOCK(0.2)],
  "Red laterite scrub": [SPINIFEX(0.45)],
  "Tree savanna": [TUSSOCK(0.4)],
  "Thorn scrub": [TUSSOCK(0.3), SPINIFEX(0.2)],
  "Baobab woodland": [TUSSOCK(0.35)],
  "Oasis": [LOTUS(0.6)],
  "Seasonal floodplain": [LOTUS(0.7), LILIES(0.5), TUSSOCK(0.2)],
  "Monsoon wetland": [LOTUS(0.85), LILIES(0.7)],
  "Gallery forest": [LILIES(0.6)],
  "Bamboo thickets": [LOTUS(0.6)],
  "Dry deciduous forest": [LOTUS(0.5)],
  "Swamp forest": [LOTUS(0.7), LILIES(0.9)],
  "Lowland rainforest": [LILIES(0.6)],
  "Jungle among limestone towers": [LOTUS(0.6), LILIES(0.6)],
  // the regions (regions.ts)
  "Red rock towers": [SPINIFEX(0.3)],
  // (the owner, 2026-12-24, on pictures of both: "a few big thickets", not loose bushes. So nothing else is sprinkled there but dead stalks)
  "Golden plains": [l("deadstalks", 21, 0.5, [1.3, 2.4], { n: [2, 5], spread: 2.6, patch: [85, 0.4], near: 290, same: true })],
  "Jungle towers": [LOTUS(0.7), LILIES(0.8)],
  "Rice terraces": [],
  "Poppy hills": [drift("poppy", 0.9, [0.55, 0.9], [8, 16], 0.8)],
  "Lavender hills": [drift("bluebell", 0.9, [0.5, 0.75], [9, 16], 0.8)],
  "Mustard hills": [],
  "Green hills": [POPPIES(0.3)],
  "Giant forest": [MOSS(0.5), BRACKEN(0.7)],
  "Red maple lakes": [LILIES(0.8), BRACKEN(0.25)],
  "Sea cliffs": [TUSSOCK(0.3), drift("thrift", 0.8, [0.2, 0.3], [5, 12], 0.4)],
  "Great canyon": [SPINIFEX(0.12), TUSSOCK(0.1)],
  "Cavern woods": [BRACKEN(0.8), MOSS(0.7)],
  "High meadows": [TUSSOCK(0.25), MOSS(0.2)],
  "Misty moor": [COTTON(0.5), TUSSOCK(0.5), BRACKEN(0.3), MOSS(0.15)],
  "Flooded forest": [LOTUS(0.9), LILIES(0.8)],
  // (and where its ends are dry, for water cannot stand between two countries: white tufts and high plumes, or it is a lawn)
  "Water meadows": [LOTUS(0.9), LILIES(0.8), drift("cottongrass", 0.75, [0.5, 0.85], [4, 12], 0.42), l("pampas", 23, 0.42, [1.7, 2.7], { n: [2, 6], spread: 5, patch: [60, 0.5], near: 290 })],
  "Floating islands": [TUSSOCK(0.35)],
};
const RULES: Record<string, Rule[]> = {
  "Ice sheet": [t("serac", 210, 0.5, [3, 9], { n: [4, 12], spread: 16, steep: 0.8, snow: true })],
  "Bare peaks through the ice": [t("serac", 170, 0.5, [3, 10], { n: [4, 11], spread: 15, steep: 0.9, snow: true }), l("lichen-boulder", 40, 0.2, [0.9, 2.4], { snow: true })],
  "Frozen coast": [t("serac", 150, 0.5, [3, 8], { n: [3, 10], spread: 18, snow: true })],
  "Snowfield": [t("snow-spruce", 26, 0.5, [13, 22], { patch: [90, 0.36], steep: 0.6, snow: true }), t("snow-fir", 30, 0.4, [13, 21], { patch: [90, 0.36], steep: 0.6, snow: true }), t("krummholz", 12, 0.4, [1, 2.6], { patch: [40, 0.3], snow: true, steep: 0.8 })],
  "Moss and sedge tundra": [l("lichen-boulder", 30, 0.4, [0.9, 2.2])],
  "Lichen tundra": [l("lichen-boulder", 22, 0.5, [0.9, 2.4]), t("krummholz", 14, 0.3, [1, 2.2], { patch: [50, 0.2] })],
  "Shrub tundra": [l("lichen-boulder", 32, 0.4, [0.9, 2.2]), t("krummholz", 12, 0.35, [1, 2.4], { patch: [45, 0.26] })],
  "Frozen shore": [l("lichen-boulder", 26, 0.4, [0.9, 2])],
  "Pine and lichen woodland": [l("lichen-boulder", 30, 0.42, [0.9, 2.2])],
  "Larch ridge": [l("lichen-boulder", 34, 0.35, [0.9, 2.4]), t("krummholz", 12, 0.3, [1, 2.4], { patch: [50, 0.2], steep: 0.8 })],
  "Treeline": [t("krummholz", 11, 0.5, [1, 2.6], { patch: [45, 0.45], steep: 0.8 }), l("lichen-boulder", 30, 0.35, [0.9, 2.4])],
  "Alpine meadow": [l("lichen-boulder", 40, 0.3, [0.9, 2.2])],
  "Scree slope": [l("lichen-boulder", 34, 0.3, [0.9, 2.4], { steep: 0.8 })],
  "Rocky desert": [t("saguaro", 26, 0.3, [3, 9]), t("organpipe", 46, 0.3, [2.6, 4.6]), PEAR(0.35), BARREL(0.3), ROCKS(0.22), ARCH(0.5)],
  "Gravel plain": [t("saguaro", 24, 0.42, [3, 9]), t("organpipe", 42, 0.32, [2.6, 4.6]), PEAR(0.3), BARREL(0.34)],
  "Slickrock canyons": [t("saguaro", 34, 0.24, [3, 8]), PEAR(0.3), BARREL(0.2), ROCKS(0.6), ARCH(0.75)],
  "Badlands": [ROCKS(0.8), BARREL(0.16), ARCH(0.4)],
  "Dry wash with acacias": [t("saguaro", 28, 0.34, [3, 9]), t("organpipe", 44, 0.3, [2.6, 4.6]), PEAR(0.34), BARREL(0.3), ROCKS(0.1)],
  "Dune sea": [ROCKS(0.05)],
  "Thorn scrub": [t("candelabra", 58, 0.34, [4.5, 8]), t("termite", 52, 0.4, [1.6, 3.8]), PEAR(0.2)],
  "Tree savanna": [t("termite", 46, 0.42, [1.6, 3.8]), t("candelabra", 90, 0.24, [4.5, 8])],
  "Baobab woodland": [t("termite", 50, 0.4, [1.6, 3.8]), t("candelabra", 80, 0.24, [4.5, 8])],
  "Dense scrub": [PEAR(0.24)],
  "Red laterite scrub": [t("termite", 40, 0.45, [1.8, 3.8]), t("candelabra", 70, 0.24, [4.5, 7])],
  "Bamboo thickets": [t("bamboo", 8, 0.78, [6, 12], { patch: [46, 0.55], steep: 0.7 })],
  "Dry deciduous forest": [t("bamboo", 10, 0.6, [6, 11], { patch: [70, 0.2], steep: 0.7 })],
  "Karst hills with figs": [t("bamboo", 10, 0.55, [6, 11], { patch: [60, 0.24], steep: 0.7 }), l("heliconia", 9, 0.5, [1.6, 3.2], { patch: [24, 0.2], n: [1, 3], spread: 3 })],
  "Monsoon wetland": [t("bamboo", 10, 0.55, [6, 11], { patch: [60, 0.18] }), l("heliconia", 9, 0.4, [1.6, 3.2], { patch: [24, 0.2], n: [1, 3], spread: 3 })],
  "Gallery forest": [t("kapok", 120, 0.45, [26, 32]), t("bamboo", 10, 0.5, [6, 11], { patch: [50, 0.2] }), l("heliconia", 9, 0.5, [1.6, 3.4], { patch: [22, 0.3], n: [1, 3], spread: 3 })],
  "Mangroves": [t("mangrove", 7.5, 0.6, [4, 9], { wet: true, patch: [70, 0.7] })],
  "Swamp forest": [t("kapok", 110, 0.4, [26, 33]), l("heliconia", 9, 0.5, [1.6, 3.4], { patch: [22, 0.34], n: [1, 3], spread: 3 })],
  "Lowland rainforest": [t("kapok", 90, 0.6, [28, 35], { steep: 0.6 }), l("heliconia", 8, 0.6, [1.6, 3.6], { patch: [22, 0.4], n: [1, 4], spread: 3.4 })],
  "Vine tangle and wild bananas": [t("kapok", 130, 0.4, [26, 32]), l("heliconia", 8, 0.65, [1.8, 3.6], { patch: [24, 0.5], n: [2, 4], spread: 3.4 }), t("bamboo", 10, 0.5, [6, 11], { patch: [60, 0.16] })],
  "Cloud forest": [l("heliconia", 10, 0.35, [1.6, 2.8], { patch: [26, 0.25], n: [1, 3], spread: 3 })],
  "Jungle among limestone towers": [t("kapok", 110, 0.45, [26, 33], { steep: 0.7 }), l("heliconia", 8, 0.55, [1.6, 3.4], { patch: [22, 0.36], n: [1, 3], spread: 3 })],
};
Object.assign(RULES, {
  // (low scrub the sea wind has cut, in patches; the bent pine that stood here read as a person in a cloak: two marks of the owner's, 2026-12-25)
  "Sea cliffs": [t("windthorn", 11, 0.42, [0.8, 1.7], { patch: [70, 0.3], steep: 0.6 })],
  // (where they stand is for `floodedAt` to say)
  "Water meadows": [t("rootwood", 11.5, 0.8, [5, 20], { wet: true })],
  "Flooded forest": [t("rootwood", 11.5, 0.8, [5, 20], { wet: true }), t("youngwood", 14, 0.6, [3, 6], { wet: true, n: [1, 3], spread: 6 }), t("tallwood", 118, 0.45, [28, 40], { wet: true }), t("deadwood", 131, 0.4, [8, 20], { wet: true }), t("fallenwood", 97, 0.4, [5, 10], { wet: true }), t("halfwood", 9, 0.5, [5, 10], { wet: true })],
  "Great canyon": [PEAR(0.12), t("ledgejuniper", 46, 0.5, [3.4, 5.6], { patch: [230, 0.55] })],
  "Canyon gardens": [t("cottonwood", 27, 0.6, [13, 18])],
  "Red rock towers": [t("saguaro", 34, 0.3, [3, 8]), PEAR(0.3), BARREL(0.2), ARCH(0.8)],
  "Golden plains": [t("termite", 60, 0.3, [1.6, 3.8]), t("thicket", 56, 0.5, [2.6, 4.3], { n: [1, 2], patch: [190, 0.6] })],
  "Jungle towers": [t("kapok", 130, 0.5, [26, 34], { steep: 0.6 }), t("bamboo", 10, 0.55, [6, 12], { patch: [60, 0.2], steep: 0.7 }), l("heliconia", 9, 0.5, [1.6, 3.4], { patch: [22, 0.3], n: [1, 3], spread: 3 })],
  "Rice terraces": [t("bamboo", 9, 0.7, [7, 12], { patch: [42, 0.14], steep: 1 })],
  "Blue ice": [t("serac", 120, 0.6, [2, 7], { n: [3, 10], spread: 16, steep: 0.5, snow: true })],
  "High peaks": [t("snow-spruce", 26, 0.5, [13, 24], { patch: [110, 0.34], steep: 0.6, snow: true }), t("snow-fir", 30, 0.45, [13, 22], { patch: [110, 0.34], steep: 0.6, snow: true }), t("serac", 260, 0.3, [3, 8], { n: [3, 8], spread: 14, steep: 0.8, snow: true })],
} satisfies Record<string, Rule[]>);
const byBiome = BIOMES.map((b) => [...(RULES[b.name] ?? []), ...(COVER[b.name] ?? [])]);
// (a name that is not in the list had no number: the page stopped where the first of it was wanted, 24 km into a day)
for (const r of byBiome.flat()) if (!Object.values(LAND_NAMES).includes(r.of)) throw new Error(`no kind ${r.of}: put it at the end of NAMES`);
for (const k of [...Object.keys(RULES), ...Object.keys(COVER)]) if (!BIOMES.some((b) => b.name === k)) throw new Error(`no biome ${k}`);
/** Trees that have turned are numbered 50 on from their kind. */
export const AUTUMN = 50;
/** Whether it goes with the trees, not with what lies low. */
export const isTall = (kind: number) => byBiome.some((rules) => rules.some((r) => r.tall && r.of === LAND_NAMES[kind]));
/** Where they turn, and how much of the wood has: whole stands of it, not one here and one there. */
const TURNED: Record<string, number> = { "Red maple lakes": 1.2, "Oak and maple woods": 0.8, "Birch and aspen groves": 0.85, "River bottomland": 0.4, "Prairie": 0.7, "Larch ridge": 0.95, "Birch and alder valley": 0.55, "Riverside poplars": 0.75, "Oak and beech woods": 0.22, "Treeline": 0.5, "Pine and lichen woodland": 0.5, "Bog": 0.6, "Bracken and bluebell glades": 0.3 },
  TURNS = new Set(TREE_KINDS.flatMap((t, i) => (t.turns ? [i] : [])));
/** How far out (of its height) the boughs of a giant hang between 3 and 8.5 m up, where the eye goes; the others have none so low. (Measured on their shapes: tests/strata-vista.test.js holds them against this.) */
export const REACH: Record<string, number> = { spruce: 0.29, fir: 0.385, larch: 0.43 };
/** How tall a giant is where it stands: it was given its place as a tree of common height, and has its boughs further out than that. The eye went through a fir of 63 m that stood 19 m from the way (20261229, 30.65 km). `clear`: whether the way is further off than so many metres. */
export function fitting(kind: number, tall: number, clear: (r: number) => boolean): number {
  const out = REACH[TREE_KINDS[kind]?.name] ?? 0;
  for (let k = 0; k < 8 && out && !clear(1.5 + out * tall); k++) tall *= 0.9;
  return tall;
}
/** A tree of the world's that is another kind where it stands: the map has bamboo and mangroves, drawn till now as what came nearest. */
export function native(biome: number, kind: number, x: number, z: number): { kind: number; h?: [number, number] } {
  const n = BIOMES[biome]?.name;
  if (n === "Bamboo thickets" && hash2(Math.floor(x), Math.floor(z), 341) < 0.85) return { kind: kindOf("bamboo"), h: [6, 12] };
  if (n === "Mangroves") return { kind: kindOf("mangrove"), h: [4, 9] };
  if (n === "Giant forest") return { kind, h: TREE_KINDS[kind]?.name === "tree-fern" ? [4, 8] : [44, 72] };
  if (n === "Golden plains") return { kind, h: TREE_KINDS[kind]?.name === "baobab" ? [14, 22] : [8, 14] };
  if (TURNS.has(kind) && 0.75 * vnoise(x / 95, z / 95, 347) + 0.25 * vnoise(x / 21, z / 21, 349) > 0.74 - 0.5 * (TURNED[n] ?? -1)) return { kind: kind + AUTUMN };
  return { kind };
}

/** How tall the artist's six thickets are (m, to the top of whatever stands out of them): they differ on purpose, and are as long as they are tall for. */
const THICKETS = [4.23, 3.78, 3.43, 2.64, 3.8, 3.16];
/** How much a place is inside a patch of what comes in patches some `wide` metres across. */
const patch = (wide: number, x: number, z: number, salt: number) => 0.7 * vnoise(x / wide, z / wide, salt + 3) + 0.3 * vnoise(x / (wide * 0.31), z / (wide * 0.31), salt + 4);
/** All of it in a band of the fine grid: what goes with the trees, and what with the low things (each x, its foot's height, z, how tall, kind, which one). `clear`: far enough from the way. */
export function landsIn(s: GridSpec, r0: number, r1: number, h: Float32Array, kinds: Uint8Array, nrm: Uint8Array, wade: number, clear: (x: number, z: number, r: number) => boolean, sketched?: (o: number) => Point | undefined): { tall: number[]; low: number[] } {
  const out = { tall: [] as number[], low: [] as number[] },
    n = s.n,
    at = (x: number, z: number) => Math.min(r1 - r0 - 1, Math.max(0, Math.round((z - s.z0) / s.cell) - r0)) * n + Math.min(n - 1, Math.max(0, Math.round((x - s.x0) / s.cell))),
    // (what is tall stands, on a part of the land that is only sketched yet, as it will when that is made in full: ../vista/grids.ts. What is low is not seen from so far)
    exact = (o: number) => (tallish ? sketched?.(o) : undefined),
    high = (o: number) => exact?.(o)?.h ?? h[o],
    what = (o: number) => exact?.(o)?.more().kind ?? kinds[o * 2],
    land = (o: number) => exact?.(o)?.biome ?? kinds[o * 2 + 1],
    depth = (o: number) => exact?.(o)?.deep ?? nrm[o * 4 + 2],
    steep = (x: number, z: number) => Math.hypot(high(at(x + 4, z)) - high(at(x - 4, z)), high(at(x, z + 4)) - high(at(x, z - 4))) / 8,
    inside = (x: number, z: number) => x > s.x0 + 6 && x < s.x0 + n * s.cell - 6 && z >= s.z0 + r0 * s.cell && z < s.z0 + r1 * s.cell,
    here = new Set<number>();
  let tallish = false;
  for (let i = 1; i < kinds.length; i += 2 * 37) if (kinds[i] !== 255) here.add(kinds[i]);
  /** A thicket, some ten metres long: on level ground only, or one end of it would float. */
  const thicket = (x: number, z: number, which: number, u: number) => {
    if (!inside(x, z)) return;
    const j = at(x, z),
      k = what(j);
    if (land(j) === 255 || k === KIND.PATH || k === KIND.ROCK || k === KIND.SCREE || steep(x, z) > 0.07 || !clear(x, z, 8.5)) return;
    const id = kindOf("thicket");
    out.tall.push(x, high(j) - 0.2, z, THICKETS[which] * (0.93 + 0.14 * u) * wideOf(id), id, which);
  };
  const rules = new Map<string, Rule>();
  for (const b of here) for (const q of byBiome[b] ?? []) rules.set(`${q.of} ${q.cell}`, q);
  for (const [key, any] of rules) {
    const id = kindOf(any.of),
      C = any.cell,
      m = any.spread ?? 0,
      salt = 2000 + 20 * NAMES.indexOf(any.of) + (Math.round(C) % 17),
      // (the same in all countries that have it; and no cell has one that is less likely than `most`, or `patchy` in all of them, in any)
      like = byBiome.flatMap((l) => l.filter((e) => `${e.of} ${e.cell}` === key)),
      most = any.of === "thicket" ? 0.9 : Math.max(...like.map((e) => e.p)),
      patchy = any.of !== "thicket" && like.every((e) => e.patch && e.patch[0] === any.patch?.[0]) ? 0.72 - 0.44 * Math.max(...like.map((e) => e.patch![1])) : undefined;
    tallish = any.of === "termite" || like.some((e) => e.tall);
    for (let r = Math.floor((s.z0 + r0 * s.cell - m) / C); r * C < s.z0 + r1 * s.cell + m; r++)
      for (let c = Math.floor((s.x0 - m) / C); c * C < s.x0 + n * s.cell + m; c++) {
        if (hash2(c, r, salt + 2) >= most) continue;
        const x = (c + 0.1 + 0.8 * hash2(c, r, salt)) * C,
          z = (r + 0.1 + 0.8 * hash2(c, r, salt + 1)) * C;
        // (the wood that stands in the water leaves lanes and a lake open; and is in no other water)
        if (FLOODED[any.of]) {
          // (a stand is one kind in all its ages: the old in its middle, the young at its edge and just outside; the others stand here and there. One of each beside the other was "a bunch of trees thrown together": the owner, 2026-12-25)
          const stand = floodedAt(x, z);
          if (any.of === "youngwood" ? stand > 0.55 || Math.max(stand, floodedAt(x + 9, z), floodedAt(x - 9, z), floodedAt(x, z + 9), floodedAt(x, z - 9)) < 0.12 : hash2(c, r, salt + 12) > stand * (any.of === "rootwood" ? 1 : 2.5)) continue;
        }
        if (any.of === "halfwood" && !floodHalf(x, z)) continue;
        if (patchy !== undefined && patch(any.patch![0], x, z, salt) < patchy) continue;
        const i = at(x, z),
          water = land(i) === 255,
          b = water ? -1 : land(i),
          // (over water: as the land beside it has it)
          q = water ? (any.wet || any.float ? any : undefined) : any.float ? undefined : byBiome[b]?.find((e) => `${e.of} ${e.cell}` === key);
        // (thickets come more often near the way: the owner chose them on pictures with four within a hundred metres)
        const by = q?.of === "thicket" && !clear(x, z, 110);
        if (!q || hash2(c, r, salt + 2) >= (by ? 0.9 : q.p) || (q.near && clear(x, z, q.near))) continue;
        if (q.patch && !by && patch(q.patch[0], x, z, salt) < 0.72 - 0.44 * q.patch[1]) continue;
        if (q.of === "thicket") {
          // (alone, or two with a gap between them; what stands next is another of the six)
          const which = (((c + 2 * r) % 6) + 6) % 6,
            a = 6.283 * hash2(c, r, salt + 6),
            d = 15 + 14 * hash2(c, r, salt + 7);
          thicket(x, z, which, hash2(c, r, salt + 8));
          if (hash2(c, r, salt + 5) < 0.45) thicket(x + Math.cos(a) * d, z + Math.sin(a) * d, (which + 3) % 6, hash2(c, r, salt + 9));
          continue;
        }
        const many = q.n ? q.n[0] + Math.floor((q.n[1] - q.n[0] + 0.99) * hash2(c, r, salt + 5) ** 1.4) : 1;
        for (let k = 0; k < many; k++) {
          const a = 6.283 * hash2(c * 31 + k, r, salt + 6),
            d = k ? (q.spread ?? 0) * (0.3 + 0.7 * hash2(c * 31 + k, r, salt + 7)) : 0,
            px = x + Math.cos(a) * d,
            pz = z + Math.sin(a) * d;
          if (!inside(px, pz)) continue;
          const j = at(px, pz),
            sunk = land(j) === 255,
            deep = sunk ? (depth(j) / 255) * wade : 0,
            up = q.float ? 0 : steep(px, pz),
            ground = what(j);
          if ((q.float ? !sunk || deep < 0.12 || deep > (floodedAt(px, pz) >= 0 ? 3.6 : 1.7) : sunk && !(q.wet && deep < (q.of === "youngwood" ? 1.6 : FLOODED[q.of] ? 3.4 : 1))) || up > (q.steep ?? 0.5) || (ground === KIND.SNOW && !q.snow) || ground === KIND.PATH) continue;
          // (the first of a group the tallest, as a rule)
          const u = hash2(c * 31 + k, r, salt + 8),
            seed0 = Math.floor(6 * hash2(c * 31 + (q.same ? 0 : k), r, salt + 9)),
            // (where its boughs would hang into the road, the slimmest of its kind stands in its place, or none)
            hangs = HANGS[q.of],
            old = q.of === "rootwood" ? (6.5 + 14.5 * Math.min(1, Math.max(0, floodedAt(px, pz)) / 0.75)) * (0.84 + 0.3 * u) : 0,
            seed = old ? ([seed0, 2, 0, 3].find((e) => clear(px, pz, boughs(e, old))) ?? -1) : hangs ? ([seed0, hangs.indexOf(Math.min(...hangs))].find((e) => clear(px, pz, hangs[e] + 1.1)) ?? -1) : seed0,
            // (in a field only as big as it has room for, leaves and all: a lily whose middle was in the water lay with half its leaves on the bank)
            room = q.float && ground === KIND.POOL ? (landAt(px, pz), G.shore) / (SPREAD[q.of][seed] * q.h[1]) : 1,
            tall = Math.min(1, room) * (old ? old : q.h[0] + (q.h[1] - q.h[0]) * (k ? u * 0.75 : 0.35 + 0.65 * u));
          if (seed < 0 || room < 0.45) continue;
          if (!clear(px, pz, any.of === "arch" ? tall * 1.3 : any.of === "kapok" ? 6 : any.of === "rootwood" ? 7.5 : any.of === "fallenwood" ? 13 : any.of === "tallwood" ? 9 : any.of === "youngwood" ? 4 : any.of === "halfwood" ? 4.5 : any.of === "serac" ? 0.7 + 1.02 * tall : isBent(id) ? 1.5 + 2.6 * tall : 2.4 + 0.28 * tall)) continue;
          const big = any.of === "hoodoo" || any.of === "arch" || any.of === "serac";
          // (and one in three of the termites' hills has a thicket at its side)
          if (q.of === "termite" && BIOMES[b]?.name === "Golden plains" && hash2(c, r, salt + 10) < 0.34) thicket(px + Math.cos(a) * 5.2, pz + Math.sin(a) * 5.2, Math.floor(6 * hash2(c, r, salt + 11)), u);
          const wood = FLOODED[q.of];
          if (wood) {
            // (its own height, a little more or less; what it has for the water goes under it, and only deeper water takes it down)
            const own = wood.h[seed], size = q.of === "rootwood" ? tall : own * (0.92 + 0.16 * u);
            out.tall.push(px, high(j) - Math.max(0, deep - (wood.under * size) / own), pz, size, q.of === "rootwood" && hash2(c * 31 + k, r, salt + 13) < 0.1 ? kindOf("flamewood") : id, seed);
            continue;
          }
          (q.tall ? out.tall : out.low).push(px, q.float ? high(j) : high(j) - deep - (big ? tall * 0.1 + up * 2 : 0.05 + 0.4 * up), pz, tall * wideOf(id), id, seed);
        }
      }
  }
  return out;
}
