// Who lives where: the groups of each kind of land, as the page puts them beside the way (../herds.ts) and as the day is reckoned (day.ts). Nothing but tables, so that a worker and Node have it without the drawings.
import { BIOMES, ZONE } from "../../../../engine/strata/biomes";

export type Group = [string, number, number][];
export const HERONS: Group = [["heron", 1, 3]],
  FLAMINGOS: Group = [["flamingo", 9, 26]],
  /** In the flooded forest: white egrets in the shallows, and buffalo to their bellies in the water, now and then with an egret on its back. */
  EGRETS: Group = [["egret", 2, 6]],
  BUFFALO: Group = [["buffalo", 2, 4], ["buffalo-egret", 1, 1]],
  BATHING: Group = [["buffalo-lying", 2, 4], ["buffalo", 1, 2]],
  ELEPHANTS: Group = [["elephant", 4, 10]],
  GIRAFFES: Group = [["giraffe", 2, 6]],
  // (each coat a kind of its own, so that no two stand together the same)
  HORSES: Group[] = [[["horse-bay", 4, 9], ["horse-dun", 2, 6], ["horse-grey", 1, 2]], [["horse-dun", 4, 9], ["horse-bay", 2, 5], ["horse-black", 1, 2]]],
  WOLVES: Group = [["wolf", 3, 7]],
  BEAR: Group = [["bear", 1, 2]],
  DEER: Group = [["stag", 1, 1], ["hind", 5, 9]],
  /** Over the ice, each by itself: dogs before a sled, or somebody who hauls one (`crossing`). */
  DOGTEAM: Group = [["dogteam", 1, 1]],
  HAULER: Group = [["folk-hauler", 1, 1]],
  /** Laden camels in single file over a crest, somebody on foot before them, a rider first and one last (`caravan`). How many of each is for that to say. */
  CARAVAN: Group = [["camel-rider", 1, 1], ["folk-leader", 1, 1], ["camel-pack", 1, 1], ["camel-pack-pale", 1, 1], ["camel-pack-dark", 1, 1], ["camel-rider-2", 1, 1]],
  /** Somebody who poles a flat boat over the water of the flooded forest, each by itself (`rowing`). */
  BOAT: Group = [["folk-poler", 1, 1]],
  BOAT2: Group = [["folk-poler-2", 1, 1]],
  BY: Record<string, Group[]> = {
    caribou: [[["caribou", 14, 30]], [["caribou", 14, 30]], [["fox", 1, 1]], [["hare", 2, 5]], WOLVES, BEAR],
    ice: [[["seal", 3, 6], ["seal-pale", 2, 4]], [["caribou", 14, 30]], [["seal", 2, 4], ["seal-pale", 2, 5]], [["hare", 2, 5]], WOLVES, [["bear-white", 1, 1], ["bear-white-cub", 1, 2]], [["muskox", 5, 12]], DOGTEAM, HAULER],
    deer: [DEER, DEER, [["stag", 2, 3]], [["boar", 1, 2], ["piglet", 3, 6]], [["fox", 1, 1]], [["hare", 2, 5]]],
    boreal: [DEER, BEAR, WOLVES, [["stag", 2, 3]], [["fox", 1, 1]], [["hare", 2, 5]]],
    meadow: [DEER, [["hare", 3, 6]], [["fox", 1, 2]], ...HORSES],
    ibex: [[["ibex", 5, 13]], [["ibex", 5, 13]], [["hare", 2, 4]]],
    alpine: [[["ibex", 5, 13]], [["ibex", 5, 13]], [["hare", 2, 4]], BEAR],
    jungle: [[["boar", 1, 3], ["piglet", 2, 5]]],
    bison: [[["bison", 9, 24]], [["bison", 9, 24]], WOLVES, ...HORSES],
    monsoon: [ELEPHANTS, DEER, [["boar", 1, 2], ["piglet", 3, 6]]],
    prairie: [[["bison", 9, 24]], [["pronghorn", 6, 16]], [["bison", 8, 16], ["pronghorn", 4, 8]], ...HORSES],
    sage: [[["pronghorn", 6, 18]], [["bison", 7, 14]], ...HORSES],
    camel: [[["camel", 4, 9]]],
    dunes: [CARAVAN, [["camel", 4, 9]], CARAVAN, [["oryx", 5, 11]]],
    dry: [[["gazelle", 8, 20]], [["camel", 4, 9]]],
    savanna: [[["wildebeest", 12, 26], ["zebra", 5, 10]], [["zebra", 7, 14]], [["gazelle", 10, 26]], [["wildebeest", 14, 30]], [["gazelle", 8, 14], ["zebra", 4, 8]], ELEPHANTS, GIRAFFES, GIRAFFES],
    gazelle: [[["gazelle", 8, 20]]],
    paddy: [[["cow", 2, 4], ["cow-pied", 1, 2]], [["heron", 3, 7]], [["cow-pied", 2, 5]]],
    ash: [[["ibex", 4, 9]], [["wolf", 3, 6]], [["ibex", 5, 11]]],
    white: [[["camel", 5, 11]], [["gazelle", 6, 14]], [["horse-grey", 4, 9]]],
    coast: [[["sheep", 6, 14]], [["hare", 2, 5]], [["sheep", 4, 9]]],
    tide: [[["seal", 3, 6], ["seal-pale", 2, 4]], HERONS],
    fjord: [[["goat", 4, 9]], [["goat-tawny", 3, 7]], [["stag", 1, 1], ["hind", 3, 6]]],
    canyon: [[["ibex", 5, 12]], ...HORSES],
    moor: [[["stag", 1, 1], ["hind", 3, 7]], [["cow", 3, 6]], HERONS, [["hare", 2, 4]], [["stag", 1, 2]]],
    // (herons come wherever a bank is, whatever else there is)
    flood: [BOAT, BOAT2, BOAT, BOAT2, HERONS],
    mustangs: [...HORSES, ...HORSES, [["ibex", 5, 12]]],
  },
  /** By biome, or by its climate; "": none. */
  WHO: Record<string, string> = {
    "Bog": "caribou", "Pine and lichen woodland": "caribou", "Fen and reedbed": "deer", "River meadow": "meadow", "Heath and moor": "meadow", "Limestone grassland": "meadow", "Bracken and bluebell glades": "meadow", "Sea cliffs and coastal grass": "ibex", "Prairie": "prairie", "Dense scrub": "ibex", "Bare limestone and herbs": "ibex", "Oleander gully": "ibex", "Steppe in flower": "sage",
    "Grass steppe": "bison", "Sagebrush": "sage", "Salt steppe": "gazelle", "Silt bluffs and ravines": "sage", "Riverside poplars": "bison", "Dune sea": "camel", "Rocky desert": "ibex", "Gravel plain": "dry", "Slickrock canyons": "ibex", "Badlands": "ibex", "Salt pan": "",
    "Dry wash with acacias": "dry", "Oasis": "camel",
    "Sand dunes": "dunes", "Red rock towers": "mustangs", "Mirror flats": "white", "Golden plains": "savanna", "Jungle towers": "monsoon", "Rice terraces": "paddy", "Fire land": "ash", "Blue ice": "ice", "Poppy hills": "meadow", "Lavender hills": "meadow", "Mustard hills": "meadow", "Green hills": "meadow", "Giant forest": "boreal", "Red maple lakes": "deer", "High peaks": "alpine", "High meadows": "alpine", "Cavern woods": "deer", "Glowing caves": "", "Sea cliffs": "coast", "Tidal sand": "tide", "Fjord": "fjord", "Great canyon": "canyon", "Canyon gardens": "", "Misty moor": "moor", "Flooded forest": "flood", "Water meadows": "flood", "Floating islands": "coast", "Cloud valley": "", "Gallery forest": "", "Ice sheet": "", "Frozen coast": "",
  },
  ZONES: Partial<Record<number, string>> = { [ZONE.TUNDRA]: "caribou", [ZONE.BOREAL]: "boreal", [ZONE.ALPINE]: "alpine", [ZONE.OCEANIC]: "deer", [ZONE.CONTINENTAL]: "deer", [ZONE.MEDITERRANEAN]: "deer", [ZONE.SAVANNA]: "savanna", [ZONE.MONSOON]: "monsoon", [ZONE.RAINFOREST]: "jungle", [ZONE.ICE]: "" };
/** What is met in a biome. */
export const groupsOf = (biome: number): Group[] => BY[WHO[BIOMES[biome]?.name ?? ""] ?? ZONES[BIOMES[biome]?.zone ?? -1] ?? ""] ?? [];
