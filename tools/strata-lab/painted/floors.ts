// What the ground of a country is like besides its grass: two kinds of patches for each biome, so that no two look alike underfoot. (Till then all that was not rock, sand or snow was
// one colour of grass, and a red land with a little yellow grass was yellow.)
import { BIOMES } from "../../../engine/strata/biomes";

/** A patch: its colour; how much of the ground it takes (0 to 1); how large its patches are (m); whether grass grows in it, in its colour (1), or none does (0). */
export type Patch = [string, number, number, number];
const F: Record<string, [Patch, Patch]> = {
  // cold
  "Bare peaks through the ice": [["#edf2f7", 0.6, 36, 0], ["#8a9eb4", 0.2, 15, 0]],
  "Frozen coast": [["#b9c9d6", 0.3, 40, 0], ["#8fa6b8", 0.12, 14, 0]],
  "Moss and sedge tundra": [["#b86b46", 0.34, 26, 1], ["#c08a34", 0.24, 11, 1]],
  "Lichen tundra": [["#bfc4a8", 0.42, 15, 0.5], ["#9e634e", 0.2, 24, 0.8]],
  "Permafrost bog": [["#8d4c3e", 0.32, 18, 1], ["#33302c", 0.2, 12, 0]],
  "Shrub tundra": [["#b35542", 0.42, 32, 1], ["#d08a2c", 0.22, 14, 1]],
  "Frozen shore": [["#7d8488", 0.35, 18, 0], ["#aeb8ba", 0.2, 8, 0]],
  "Spruce forest": [["#5d7a2c", 0.42, 14, 0.5], ["#6a4630", 0.26, 20, 0]],
  "Pine and lichen woodland": [["#bcc2a4", 0.38, 17, 0.45], ["#ac6d4e", 0.26, 25, 0.5]],
  "Bog": [["#9d5742", 0.34, 14, 1], ["#2f3230", 0.17, 11, 0]],
  "Birch and alder valley": [["#c49a32", 0.26, 22, 1], ["#4f7a34", 0.3, 16, 1]],
  "Burnt forest and fireweed": [["#2c2927", 0.44, 26, 0.1], ["#b8407e", 0.3, 15, 1]],
  "Larch ridge": [["#c98a22", 0.36, 20, 0.7], ["#7c7a62", 0.2, 12, 0]],
  "Alpine meadow": [["#4f9240", 0.32, 28, 1], ["#a8a49a", 0.14, 9, 0]],
  "Scree slope": [["#7f8690", 0.35, 12, 0], ["#6f7c46", 0.16, 9, 0.5]],
  "Treeline": [["#9b5a48", 0.26, 17, 1], ["#a39f94", 0.2, 10, 0]],
  // mild
  "Oak and beech woods": [["#8f5a30", 0.4, 21, 0.15], ["#4c7a30", 0.24, 12, 1]],
  "Temperate rainforest": [["#5f9a34", 0.45, 12, 0.6], ["#3c3026", 0.22, 17, 0]],
  "Heath and moor": [["#8d4f8c", 0.46, 34, 1], ["#4a3a34", 0.16, 12, 0.2]],
  "Bracken and bluebell glades": [["#6f74cc", 0.3, 19, 1], ["#a8702c", 0.26, 26, 1]],
  "Fen and reedbed": [["#3f6a40", 0.32, 24, 1], ["#b8a45a", 0.26, 16, 1]],
  "River meadow": [["#4c8f34", 0.34, 30, 1], ["#dcc64a", 0.16, 12, 1]],
  "Sea cliffs and coastal grass": [["#d67aa4", 0.2, 10, 1], ["#b9b3a2", 0.18, 13, 0]],
  "Oak and maple woods": [["#b2501f", 0.44, 22, 0.15], ["#d59a2a", 0.22, 11, 0.4]],
  "Birch and aspen groves": [["#dba92c", 0.42, 20, 0.5], ["#7f8f3a", 0.2, 14, 1]],
  "Prairie": [["#b0582c", 0.26, 38, 1], ["#e0c05a", 0.24, 17, 1]],
  "River bottomland": [["#4f3c2c", 0.22, 15, 0], ["#4f8a34", 0.34, 24, 1]],
  "Limestone grassland": [["#e2dcca", 0.24, 9, 0], ["#5f8f42", 0.28, 24, 1]],
  // south
  "Dense scrub": [["#c57b55", 0.36, 13, 0], ["#7f8f6c", 0.28, 9, 1]],
  "Evergreen oak woodland": [["#b8683e", 0.26, 18, 0.1], ["#d8c06a", 0.3, 25, 1]],
  "Bare limestone and herbs": [["#e9e2d2", 0.42, 12, 0], ["#c77752", 0.24, 10, 0]],
  "Pine woods on sand": [["#a8663a", 0.34, 14, 0], ["#7c8a4c", 0.22, 11, 1]],
  "Oleander gully": [["#c8a078", 0.32, 15, 0], ["#5c8a3e", 0.3, 14, 1]],
  // dry grass
  "Steppe in flower": [["#f2684c", 0.3, 24, 1], ["#ecc62e", 0.24, 15, 1]],
  "Grass steppe": [["#dcd3a0", 0.34, 42, 1], ["#96703c", 0.18, 19, 0.6]],
  "Sagebrush": [["#a08478", 0.42, 10, 0.1], ["#8a9c92", 0.26, 14, 1]],
  "Salt steppe": [["#efe9de", 0.42, 20, 0], ["#c56c59", 0.26, 11, 1]],
  "Silt bluffs and ravines": [["#dcbf8c", 0.44, 22, 0], ["#8a8a4c", 0.2, 11, 1]],
  "Riverside poplars": [["#d0a63a", 0.28, 18, 0.7], ["#5c8a3c", 0.3, 22, 1]],
  // desert
  "Dune sea": [["#eebe74", 0.35, 55, 0], ["#c87a3c", 0.18, 24, 0]],
  "Rocky desert": [["#895845", 0.36, 16, 0], ["#d09a6c", 0.24, 11, 0]],
  "Gravel plain": [["#6e5a50", 0.4, 24, 0], ["#dcbb8c", 0.26, 38, 0]],
  "Slickrock canyons": [["#e8b48a", 0.34, 28, 0], ["#9f5539", 0.28, 15, 0]],
  "Badlands": [["#c9a69c", 0.32, 20, 0], ["#7c4a5c", 0.3, 14, 0]],
  "Salt pan": [["#ffffff", 0.45, 9, 0], ["#e6c4b4", 0.2, 45, 0]],
  "Dry wash with acacias": [["#dcc49c", 0.38, 18, 0], ["#8c9446", 0.18, 9, 1]],
  "Oasis": [["#4f8f34", 0.4, 18, 1], ["#d8b27a", 0.24, 13, 0]],
  // hot
  "Tree savanna": [["#ca7247", 0.24, 26, 0.3], ["#e2c266", 0.3, 36, 1]],
  "Thorn scrub": [["#bc6741", 0.46, 17, 0.05], ["#8c8c50", 0.2, 11, 1]],
  "Baobab woodland": [["#c06a36", 0.32, 22, 0.2], ["#d8b04a", 0.26, 30, 1]],
  "Gallery forest": [["#5a3c28", 0.3, 14, 0], ["#4f9434", 0.34, 13, 1]],
  "Seasonal floodplain": [["#3f8a3c", 0.4, 34, 1], ["#a88a5c", 0.16, 18, 0]],
  "Dry deciduous forest": [["#a8602e", 0.42, 16, 0.1], ["#c8a03c", 0.2, 22, 0.8]],
  "Bamboo thickets": [["#c4b264", 0.34, 11, 0.2], ["#5c9034", 0.3, 17, 1]],
  "Red laterite scrub": [["#c55e37", 0.62, 26, 0], ["#d87a3c", 0.2, 11, 0]],
  "Karst hills with figs": [["#cfcabc", 0.24, 11, 0], ["#4c8a30", 0.34, 19, 1]],
  "Monsoon wetland": [["#3c8f50", 0.4, 25, 1], ["#d878a4", 0.14, 9, 1]],
  "Vine tangle and wild bananas": [["#8b4b32", 0.3, 13, 0], ["#6cae2c", 0.34, 13, 1]],
  "Lowland rainforest": [["#67412f", 0.34, 13, 0], ["#2f7a34", 0.36, 15, 1]],
  "Cloud forest": [["#3f8a5c", 0.42, 12, 1], ["#34403a", 0.2, 15, 0]],
  "Mangroves": [["#3a332a", 0.42, 17, 0], ["#6c7a4a", 0.2, 11, 0.5]],
  "Swamp forest": [["#2c3428", 0.34, 14, 0], ["#6f9a30", 0.3, 12, 1]],
  "Jungle among limestone towers": [["#6a4028", 0.26, 12, 0], ["#3f8f34", 0.36, 16, 1]],
  // the regions (regions.ts)
  "Sand dunes": [["#d3a06e", 0.3, 90, 0], ["#b97b4c", 0.14, 40, 0]],
  "Red rock towers": [["#dc7c46", 0.34, 30, 0], ["#a8432a", 0.26, 15, 0]],
  "Mirror flats": [["#ffffff", 0.4, 14, 0], ["#eed6cc", 0.24, 60, 0]],
  "Golden plains": [["#cfa657", 0.34, 44, 1], ["#b9773a", 0.12, 20, 0.6]],
  "Jungle towers": [["#35742f", 0.4, 18, 1], ["#6a9438", 0.24, 13, 1]],
  "Rice terraces": [["#8db347", 0.4, 46, 1], ["#557f34", 0.3, 26, 1]],
  "Fire land": [["#7a4a3a", 0.3, 26, 0], ["#2a262c", 0.4, 15, 0]],
  "Blue ice": [["#cfe6f6", 0.36, 30, 0], ["#a4cfec", 0.18, 12, 0]],
  "Green hills": [["#93a95a", 0.3, 24, 1], ["#ddd4a8", 0.12, 9, 1]],
  "Poppy hills": [["#d8452c", 0.4, 13, 1], ["#7c9a48", 0.3, 17, 1]],
  "Lavender hills": [["#8f6fd0", 0.4, 13, 1], ["#8fa058", 0.28, 17, 1]],
  "Mustard hills": [["#f2cc34", 0.4, 13, 1], ["#93ad48", 0.28, 17, 1]],
  "Giant forest": [["#6d9a34", 0.36, 12, 0.7], ["#5a3a24", 0.32, 17, 0]],
  "Red maple lakes": [["#c4441c", 0.46, 20, 0.2], ["#e0932a", 0.26, 12, 0.4]],
  "High peaks": [["#dfeaf6", 0.3, 34, 0], ["#b9cbe0", 0.16, 14, 0]],
  "Sea cliffs": [["#a8b068", 0.34, 24, 1], ["#e4a8bc", 0.14, 9, 1]],
  "Tidal sand": [["#93796a", 0.44, 26, 0], ["#cdb498", 0.3, 9, 0]],
  "Fjord": [["#789048", 0.36, 22, 1], ["#4a5662", 0.12, 9, 0]],
  "Great canyon": [["#e6cd9e", 0.34, 30, 0], ["#8c9464", 0.2, 12, 0.6]],
  "Canyon gardens": [["#6f9c3c", 0.34, 9, 1], ["#d0b886", 0.12, 6, 0]],
  // (heather in drifts, never everywhere, and dull: a pure violet is the lavender hills')
  "Cavern woods": [["#35563a", 0.35, 24, 1], ["#6d8a4c", 0.25, 16, 1]],
  "Glowing caves": [["#7a6f8a", 0.4, 14, 0], ["#557f84", 0.25, 9, 0]],
  "High meadows": [["#a5a48e", 0.3, 22, 0], ["#8ba254", 0.3, 20, 1]],
  "Misty moor": [["#7a4a70", 0.42, 19, 1], ["#8c8450", 0.3, 26, 1]],
  "Water meadows": [["#7c9a45", 0.4, 20, 1], ["#a9bd62", 0.25, 9, 1]],
  "Flooded forest": [["#7f8c50", 0.4, 14, 1], ["#a89468", 0.2, 9, 0]],
  "Floating islands": [["#b39a80", 0.3, 12, 0], ["#8aa850", 0.35, 20, 1]],
  "Cloud valley": [["#35563a", 0.4, 24, 1], ["#5f7f48", 0.2, 16, 1]],
};
const NONE: [Patch, Patch] = [["#808080", 0, 20, 1], ["#808080", 0, 20, 1]];
for (const k of Object.keys(F)) if (!BIOMES.some((b) => b.name === k)) throw new Error(`no biome ${k}`);
export const floorOf = (biome: number) => F[BIOMES[biome].name] ?? NONE;
/** Stone of its own, and how much of that the rock there is (else: the map's); how much steeper than elsewhere the ground must be before it is bare rock (0.18 is some ten degrees, 1 never);
 * how pure the colour of its grass is (0: it goes over into straw and rust in drifts, 1: not at all); ripples in its sand; a crust that has dried into many-sided plates (below 0: ice, clear and cracked, under blown snow). */
export interface Own { stone?: string; share?: number; bare?: number; pure?: number; ripples?: number; plates?: number }
const OWNS: Record<string, Own> = {
  "Sand dunes": { bare: 1, ripples: 1 },
  "Red rock towers": { stone: "#c0522c", share: 0.85, bare: 0.12, ripples: 0.3 },
  "Mirror flats": { bare: 1, plates: 1 },
  "Golden plains": { stone: "#97796a", share: 0.8 },
  "Jungle towers": { stone: "#94988a", share: 0.85, bare: 0.32, pure: 0.7 },
  "Rice terraces": { bare: 1, pure: 0.8 },
  "Fire land": { stone: "#2e2529", share: 1, bare: 0.2 },
  "Blue ice": { stone: "#6fb6e4", share: 1, bare: 0.1, plates: -1 },
  "Green hills": { bare: 1, pure: 0.5 },
  "Poppy hills": { bare: 1, pure: 0.7 },
  "Lavender hills": { bare: 1, pure: 0.7 },
  "Mustard hills": { bare: 1, pure: 0.7 },
  "Giant forest": { bare: 0.1 },
  "High peaks": { stone: "#6e7488", share: 0.8, bare: 0.08 },
  "Sea cliffs": { stone: "#ece7da", share: 1, bare: 0.3, pure: 0.6 },
  "Tidal sand": { stone: "#ece7da", share: 1, bare: 0.3, ripples: 0.5 },
  "Fjord": { stone: "#56636e", share: 1, bare: 0.45, pure: 0.6 },
  // (more than 1: in bands by height below the rim, ground.ts `bandsAt`)
  "Great canyon": { stone: "#dcb886", share: 2, bare: 0.12, ripples: 0.2 },
  // (share 1: with the canyon's 2 the dust of the beds above lay over all that is green)
  // (its banks break off steeply: pale earth there, not rock in its own shadow, which looked like holes)
  "Water meadows": { stone: "#a89a78", share: 0.6, bare: 0.3, pure: 0.6 },
  "Flooded forest": { stone: "#b8a070", share: 1, bare: 0.55, pure: 1 },
  "Canyon gardens": { stone: "#cfae7c", share: 1, bare: 0.3 },
  "Cavern woods": { stone: "#8d8a86", share: 1, bare: 0.3, pure: 0.6 },
  "Glowing caves": { stone: "#6f6a7e", share: 1, bare: 1 },
  "High meadows": { stone: "#83868f", share: 0.9, bare: 0.4, pure: 0.65 },
  "Misty moor": { stone: "#7f828a", share: 0.8, bare: 0.5, pure: 0.7 },
  "Floating islands": { stone: "#c79a86", share: 1, bare: 0.4, pure: 0.6 },
  "Cloud valley": { stone: "#b8877a", share: 1, bare: 0.2 },
};
for (const k of Object.keys(OWNS)) if (!F[k]) throw new Error(`no floor ${k}`);
export const ownOf = (biome: number): Own => OWNS[BIOMES[biome].name] ?? {};
