// Who lives where: the groups of each kind of land, as the page puts them beside the way (../herds.ts) and as the day is reckoned (day.ts). Nothing but tables, so that a worker and Node have it without the drawings.
import { BIOMES, ZONE } from "../../../../engine/strata/biomes";

export type Group = [string, number, number][];
export const HERONS: Group = [["heron", 1, 3]],
  // the cats: lions together, mostly lying in the grass by day; all others alone
  PRIDE: Group = [["lioness-lying", 2, 4], ["lion-lying", 1, 1], ["lion-cub", 0, 3]],
  LIONS: Group = [["lioness", 2, 5], ["lion", 1, 1], ["lion-cub", 1, 4]],
  TIGER: Group = [["tiger", 1, 1]],
  LEOPARD: Group = [["leopard", 1, 1]],
  PUMA: Group = [["puma", 1, 1]],
  LYNX: Group = [["lynx", 1, 1]],
  EAGLE: Group = [["eagle", 1, 1]],
  COYOTE: Group = [["coyote", 1, 2]],
  MOOSE: Group = [["moose", 1, 1], ["moose-cow", 1, 2]],
  PEACOCKS: Group = [["peacock", 1, 2], ["peahen", 2, 4]],
  YAKS: Group = [["yak", 3, 9]],
  MONKEYS: Group = [["monkey", 4, 9], ["monkey-sitting", 1, 4]],
  CARIBOU: Group = [["caribou", 16, 34], ["caribou-calf", 2, 6]],
  MUSKOXEN: Group = [["muskox", 6, 13], ["muskox-calf", 1, 3]],
  FLAMINGOS: Group = [["flamingo", 9, 26]],
  // at the water, now and then instead of herons or flamingos (herds.ts, `atBank`)
  PELICANS: Group = [["pelican", 4, 11]],
  HIPPOS: Group = [["hippo", 3, 7]],
  CROCODILES: Group = [["crocodile", 1, 4]],
  OTTERS: Group = [["otter", 2, 4]],
  BEAVERS: Group = [["beaver", 1, 3]],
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
    caribou: [CARIBOU, CARIBOU, MUSKOXEN, [["red-fox", 1, 1]], [["brown-hare", 2, 5]], WOLVES, BEAR],
    ice: [[["seal", 3, 6], ["seal-pale", 2, 4]], CARIBOU, [["seal", 2, 4], ["seal-pale", 2, 5]], [["brown-hare", 2, 5]], WOLVES, [["bear-white", 1, 1], ["bear-white-cub", 1, 2]], MUSKOXEN, DOGTEAM, HAULER],
    deer: [DEER, DEER, MOOSE, LYNX, [["stag", 2, 3]], [["wild-boar", 1, 2], ["wild-piglet", 3, 6]], [["red-fox", 1, 1]], [["brown-hare", 2, 5]]],
    boreal: [DEER, MOOSE, LYNX, BEAR, [["owl", 1, 1]], WOLVES, [["stag", 2, 3]], [["red-fox", 1, 1]], [["brown-hare", 2, 5]]],
    meadow: [DEER, [["brown-hare", 3, 6]], [["red-fox", 1, 2]], ...HORSES],
    ibex: [[["ibex", 5, 13]], [["ibex", 5, 13]], [["brown-hare", 2, 4]]],
    alpine: [[["ibex", 5, 13]], [["ibex", 5, 13]], YAKS, [["snow-leopard", 1, 1]], EAGLE, [["marmot", 5, 12]], [["brown-hare", 2, 4]], BEAR],
    jungle: [[["wild-boar", 1, 3], ["wild-piglet", 2, 5]], [["jaguar", 1, 1]], MONKEYS, [["tapir", 1, 2]]],
    bison: [[["bison", 14, 34]], [["bison", 12, 28]], WOLVES, ...HORSES],
    monsoon: [ELEPHANTS, PEACOCKS, TIGER, DEER, MONKEYS, LEOPARD, PEACOCKS, [["wild-boar", 1, 2], ["wild-piglet", 3, 6]]],
    prairie: [[["bison", 14, 34]], [["pronghorn", 6, 16]], [["bison", 8, 16], ["pronghorn", 4, 8]], COYOTE, [["prairie-dog", 6, 14]], ...HORSES],
    sage: [[["pronghorn", 6, 18]], [["bison", 7, 14]], COYOTE, ...HORSES],
    camel: [[["camel", 4, 9]]],
    dunes: [CARAVAN, [["camel", 4, 9]], CARAVAN, [["oryx", 5, 11]]],
    dry: [[["gazelle", 8, 20]], [["camel", 4, 9]], [["caracal", 1, 1]], [["jackal", 2, 2]], [["meerkat", 5, 12]]],
    savanna: [[["wildebeest", 18, 38], ["zebra", 6, 14]], PRIDE, [["zebra", 9, 20]], GIRAFFES, [["gazelle", 14, 34]], ELEPHANTS, [["wildebeest", 18, 38]], LIONS, [["gazelle", 10, 20], ["zebra", 5, 10]], [["ostrich", 1, 1], ["ostrich-hen", 2, 5]], ELEPHANTS, [["warthog", 2, 5]], GIRAFFES, [["hyena", 3, 7]], [["rhino", 1, 2]], [["cheetah", 1, 2]], [["jackal", 2, 2]], [["leopard", 1, 1]]],
    gazelle: [[["gazelle", 8, 20]]],
    paddy: [[["cow", 2, 4], ["cow-pied", 1, 2]], PEACOCKS, TIGER, [["panda", 1, 2]], [["heron", 3, 7]], [["cow-pied", 2, 5]]],
    ash: [[["ibex", 4, 9]], [["wolf", 3, 6]], [["ibex", 5, 11]]],
    white: [[["camel", 5, 11]], [["gazelle", 6, 14]], [["horse-grey", 4, 9]]],
    coast: [[["sheep", 6, 14]], [["brown-hare", 2, 5]], [["sheep", 4, 9]]],
    tide: [[["seal", 3, 6], ["seal-pale", 2, 4]], HERONS],
    fjord: [[["goat", 4, 9]], [["goat-tawny", 3, 7]], [["stag", 1, 1], ["hind", 3, 6]]],
    canyon: [[["ibex", 5, 12]], PUMA, EAGLE, ...HORSES],
    moor: [[["stag", 1, 1], ["hind", 3, 7]], [["cow", 3, 6]], HERONS, [["brown-hare", 2, 4]], [["stag", 1, 2]]],
    // (herons come wherever a bank is, whatever else there is)
    flood: [BOAT, BOAT2, BOAT, BOAT2, HERONS],
    mustangs: [...HORSES, ...HORSES, [["ibex", 5, 12]], PUMA, COYOTE, EAGLE],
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
