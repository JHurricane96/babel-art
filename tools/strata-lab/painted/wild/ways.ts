// What each animal is like, for the day's reckoning (day.ts): how fast and how far, what it eats and fears, when it is about; and what it is known to do (`DOES`), each with how often and under what. All of them numbers to turn, nothing else.
import type { Doing, Size } from "./kinds";

export interface Way {
  /** Going somewhere, and at the utmost (m/s); how long it keeps that up before it tires (s). */
  walk: number;
  run: number;
  long: number;
  /** How far it notices a hunter in the open (m). */
  sees: number;
  /** After how many hours it is hungry, and thirsty where it is mild (0: it never goes to drink). */
  hungry: number;
  thirsty: number;
  /** Above how many degrees it looks for shade or water. */
  hot: number;
  /** When it is about: all day, in the first and last light, or by night too. */
  about: "day" | "dusk" | "night";
  /** How large (a hare 0, an elephant 5): who gives way to whom at the water, and whom hunters leave alone. */
  big: number;
  /** It goes through deep water of so many metres across (0: never), and up slopes so steep (rise by run). */
  swims: number;
  climbs: number;
  /** So many of them close up and stand instead of running. */
  stands?: number;
  /** What it hunts, and how gladly. */
  hunts?: Record<string, number>;
  /** It likes to lie or stand in water; rain does not send it under the trees. */
  bathes?: boolean;
  rain?: boolean;
  /** Its males measure themselves against others: how gladly. */
  rivals?: number;
  /** How gladly it goes far, all together, to other pastures. */
  treks?: number;
  /** It belongs to people, and stays near where it is. */
  tame?: boolean;
  /** It lives at the water's edge and in its shallows (if it swims well, further in), and nowhere else. */
  wet?: "edge";
}
/** Whose bodies have still to be made: they are left out of the day till then. **When a body is there, its name goes from this list, and that is all.** */
export const AWAITS = new Set("crane salmon turtle otter beaver".split(" "));
const w = (walk: number, run: number, long: number, sees: number, hungry: number, thirsty: number, hot: number, about: Way["about"], big: number, swims: number, climbs: number, more: Partial<Way> = {}): Way => ({ walk, run, long, sees, hungry, thirsty, hot, about, big, swims, climbs, ...more });
export const WAYS: Record<string, Way> = {
  caribou: w(1.5, 18, 70, 380, 3, 9, 14, "day", 3, 200, 0.6, { rivals: 0.5, treks: 0.8, rain: true }),
  muskox: w(1, 11, 40, 260, 3.5, 12, 8, "day", 4, 60, 0.6, { stands: 5, rivals: 0.6, rain: true }),
  seal: w(0.4, 1.6, 20, 160, 5, 0, 12, "day", 2, 999, 0.3, { wet: "edge", rain: true }),
  wolf: w(1.9, 16, 95, 600, 9, 9, 24, "night", 2, 120, 0.7, { hunts: { caribou: 1, deer: 1, muskox: 0.45, bison: 0.5, ibex: 0.5, sheep: 0.7, hare: 0.3, boar: 0.4, pronghorn: 0.5 }, treks: 0.35, rain: true }),
  bear: w(1.2, 12, 35, 350, 5, 8, 22, "day", 4, 120, 0.8, { hunts: { deer: 0.35, hare: 0.2, ibex: 0.2 }, bathes: true, rain: true }),
  "bear-white": w(1.3, 11, 30, 450, 7, 0, 8, "day", 4, 999, 0.6, { hunts: { seal: 1, caribou: 0.2 }, bathes: true, rain: true }),
  fox: w(1.3, 13, 40, 220, 5, 8, 26, "dusk", 1, 0, 0.8, { hunts: { hare: 1 }, rain: true }),
  hare: w(0.6, 17, 25, 130, 3, 0, 30, "dusk", 0, 0, 0.8),
  deer: w(1.2, 17, 55, 300, 3.5, 7, 24, "dusk", 3, 120, 0.7, { rivals: 1, bathes: true, rain: true }),
  boar: w(1, 13, 35, 160, 3.5, 6, 24, "dusk", 2, 80, 0.7, { stands: 4, bathes: true, rain: true }),
  ibex: w(0.9, 14, 40, 380, 3.5, 9, 28, "day", 2, 0, 1.6, { rivals: 0.9 }),
  bison: w(1.2, 15, 70, 260, 3, 7, 27, "day", 4, 160, 0.5, { stands: 9, rivals: 0.7, treks: 0.6, rain: true }),
  pronghorn: w(1.3, 24, 130, 500, 3.5, 10, 32, "day", 2, 0, 0.5, { rivals: 0.5 }),
  horse: w(1.6, 18, 90, 420, 3, 6, 29, "day", 3, 100, 0.6, { rivals: 0.8, treks: 0.4, bathes: true, rain: true }),
  elephant: w(1.6, 9, 60, 260, 2.5, 5, 29, "day", 5, 150, 0.5, { stands: 2, rivals: 0.3, treks: 0.5, bathes: true, rain: true }),
  giraffe: w(1.4, 14, 60, 600, 3, 10, 34, "day", 4, 0, 0.4, { rivals: 0.6 }),
  zebra: w(1.3, 17, 70, 380, 3, 6, 32, "day", 3, 120, 0.5, { rivals: 0.6, treks: 0.6 }),
  wildebeest: w(1.4, 18, 80, 300, 3, 6, 31, "day", 3, 160, 0.5, { rivals: 0.4, treks: 0.9 }),
  gazelle: w(1.1, 22, 70, 420, 3.5, 11, 34, "day", 1, 0, 0.6, { rivals: 0.7 }),
  oryx: w(1.1, 16, 80, 450, 4, 14, 38, "day", 3, 0, 0.6, { rivals: 0.8 }),
  camel: w(1.1, 14, 80, 400, 4, 12, 40, "day", 4, 0, 0.5, { rivals: 0.5 }),
  cow: w(0.8, 8, 40, 200, 3, 6, 25, "day", 4, 60, 0.5, { tame: true, rain: true, bathes: true }),
  buffalo: w(0.9, 11, 40, 200, 3, 4, 24, "day", 4, 200, 0.4, { tame: true, rain: true, bathes: true, wet: "edge" }),
  sheep: w(0.8, 9, 30, 220, 3, 8, 24, "day", 1, 0, 0.8, { tame: true, rain: true }),
  goat: w(0.9, 10, 30, 260, 3, 8, 27, "day", 1, 0, 1.4, { tame: true, rivals: 0.7 }),
  heron: w(0.5, 12, 60, 200, 3, 0, 36, "day", 1, 0, 0.5, { wet: "edge", rain: true }),
  egret: w(0.6, 12, 60, 180, 3, 0, 36, "day", 1, 0, 0.5, { wet: "edge", rain: true }),
  flamingo: w(0.5, 12, 60, 260, 3, 0, 40, "day", 1, 0, 0.3, { wet: "edge", rain: true }),
  // (known on the page as birds of the air, life.ts; on the ground they have still to be made)
  crane: w(0.7, 12, 60, 400, 3, 8, 28, "day", 1, 0, 0.5, { rivals: 0.3, rain: true }),
  eagle: w(0.4, 40, 200, 1500, 6, 0, 40, "day", 1, 0, 9, { hunts: { hare: 0.8 } }),
  // -- new bodies, a family at a time (docs/strata-animals.md, "Many more kinds"): in the table before they are made
  peacock: w(0.7, 6, 20, 200, 3, 6, 33, "day", 1, 0, 0.6, { rain: true, rivals: 0.3 }),
  // cats: near by stealth, very fast, and soon out of breath
  lion: w(1.2, 18, 16, 500, 8, 8, 27, "dusk", 4, 40, 0.5, { hunts: { wildebeest: 1, zebra: 0.9, gazelle: 0.4, warthog: 0.6, giraffe: 0.12, buffalo: 0.3, elephant: 0.15 } }),
  cheetah: w(1.3, 29, 18, 700, 7, 12, 31, "day", 2, 0, 0.5, { hunts: { gazelle: 1, pronghorn: 0.8, wildebeest: 0.3, hare: 0.3 } }),
  leopard: w(1.1, 17, 14, 400, 8, 9, 30, "dusk", 2, 60, 1.2, { hunts: { gazelle: 0.8, deer: 0.7, boar: 0.6, monkey: 0.8, peacock: 0.7, warthog: 0.5, goat: 0.6 }, rain: true }),
  jaguar: w(1.1, 17, 14, 400, 8, 7, 30, "dusk", 3, 200, 1, { hunts: { deer: 0.7, boar: 0.8, tapir: 0.8, crocodile: 0.4, monkey: 0.4 }, bathes: true, rain: true }),
  tiger: w(1.2, 17, 15, 420, 9, 6, 27, "dusk", 4, 200, 0.8, { hunts: { deer: 1, boar: 0.9, buffalo: 0.25, peacock: 0.5, monkey: 0.4, tapir: 0.6 }, bathes: true, rain: true }),
  "snow-leopard": w(1.1, 18, 15, 500, 9, 14, 12, "dusk", 2, 0, 1.8, { hunts: { ibex: 1, goat: 0.8, hare: 0.4, marmot: 0.8, yak: 0.1 }, rain: true }),
  puma: w(1.2, 20, 15, 450, 9, 12, 27, "dusk", 2, 0, 1.6, { hunts: { deer: 1, ibex: 0.8, hare: 0.4, horse: 0.35, pronghorn: 0.4 }, rain: true }),
  lynx: w(1, 17, 14, 350, 7, 10, 22, "dusk", 1, 0, 1.2, { hunts: { hare: 1, peacock: 0.5, deer: 0.15 }, rain: true }),
  caracal: w(1, 19, 14, 350, 7, 16, 34, "dusk", 1, 0, 1, { hunts: { hare: 1, gazelle: 0.4 } }),
  // dogs and hyenas: they run others down, and come where somebody has eaten
  jackal: w(1.6, 15, 60, 350, 5, 10, 33, "dusk", 1, 0, 0.7, { hunts: { hare: 0.9, gazelle: 0.2 } }),
  coyote: w(1.6, 17, 60, 380, 5, 10, 31, "dusk", 1, 40, 0.8, { hunts: { hare: 1, "prairie-dog": 1, pronghorn: 0.2 }, rain: true }),
  hyena: w(1.6, 16, 110, 500, 6, 8, 29, "dusk", 3, 60, 0.6, { hunts: { wildebeest: 0.8, zebra: 0.6, gazelle: 0.5, warthog: 0.4 } }),
  // great birds
  vulture: w(0.6, 15, 200, 2500, 9, 14, 42, "day", 1, 0, 1.5),
  owl: w(0.3, 14, 60, 500, 8, 0, 30, "night", 1, 0, 9, { hunts: { hare: 0.4 } }),
  ostrich: w(1.3, 19, 120, 600, 3, 14, 37, "day", 3, 0, 0.5, { rivals: 0.5 }),
  pelican: w(0.4, 14, 90, 250, 4, 0, 38, "day", 1, 999, 0.3, { wet: "edge", rain: true }),
  // heavy ones
  rhino: w(1, 13, 30, 160, 3, 7, 28, "day", 5, 0, 0.4, { stands: 1, rivals: 0.3, bathes: true, rain: true }),
  hippo: w(0.7, 8, 20, 160, 6, 0, 26, "dusk", 5, 999, 0.3, { stands: 1, rivals: 0.7, bathes: true, rain: true, wet: "edge" }),
  moose: w(1.1, 14, 50, 280, 3.5, 5, 16, "dusk", 4, 300, 0.6, { stands: 1, rivals: 0.6, bathes: true, rain: true }),
  yak: w(0.9, 10, 40, 240, 3, 9, 12, "day", 4, 60, 0.8, { stands: 5, rivals: 0.5, rain: true }),
  tapir: w(0.9, 12, 30, 180, 4, 4, 28, "dusk", 3, 200, 0.7, { bathes: true, rain: true }),
  warthog: w(1, 13, 35, 200, 3, 6, 31, "day", 2, 0, 0.6, { bathes: true }),
  panda: w(0.6, 7, 20, 150, 2, 8, 22, "day", 3, 0, 1, { rain: true }),
  // of the water
  crocodile: w(0.3, 5, 6, 60, 9, 0, 34, "day", 3, 999, 0.3, { wet: "edge", rain: true }),
  otter: w(0.8, 6, 20, 180, 3, 0, 26, "day", 1, 999, 0.6, { wet: "edge", rain: true }),
  beaver: w(0.5, 4, 20, 140, 4, 0, 24, "dusk", 1, 999, 0.4, { wet: "edge", rain: true }),
  turtle: w(0.15, 0.4, 60, 60, 9, 0, 36, "day", 0, 999, 0.3, { wet: "edge", rain: true }),
  // small ones in groups
  meerkat: w(0.6, 8, 15, 300, 2.5, 0, 38, "day", 0, 0, 0.5),
  marmot: w(0.5, 6, 12, 300, 3, 0, 22, "day", 0, 0, 1),
  "prairie-dog": w(0.5, 8, 12, 300, 3, 0, 34, "day", 0, 0, 0.5),
  monkey: w(0.8, 8, 30, 250, 2.5, 6, 33, "day", 1, 0, 1.2),
};
/** The kind behind a name of herds.ts: "horse-bay" and "horse-dun" are horses, stag and hind are deer. */
const SAME: Record<string, string> = { stag: "deer", hind: "deer", piglet: "boar", "red-fox": "fox", "brown-hare": "hare", "wild-boar": "boar", "wild-piglet": "boar", "seal-pale": "seal", "cow-pied": "cow", "goat-tawny": "goat", "bear-white-cub": "bear-white", "buffalo-egret": "buffalo", "buffalo-lying": "buffalo", lioness: "lion", "lion-cub": "lion", "lion-lying": "lion", "lioness-lying": "lion", "caribou-calf": "caribou", "muskox-calf": "muskox", peahen: "peacock", "monkey-sitting": "monkey", "moose-cow": "moose", "ostrich-hen": "ostrich", "horse-bay": "horse", "horse-dun": "horse", "horse-grey": "horse", "horse-black": "horse" };
export const kindOfName = (name: string) => SAME[name] ?? name;
export const wayOf = (name: string): Way | undefined => WAYS[kindOfName(name)];

/** Who else lives where, by the names of herds.ts, `WHO`: hunters and those that have still to be made. How many groups for each one of that land's others. */
export const ALSO: Record<string, [of: [string, number, number][], often: number][]> = {
  savanna: [[[["lion", 1, 1], ["lioness", 2, 4], ["lion-cub", 0, 3]], 0.14], [[["cheetah", 1, 3]], 0.08], [[["hyena", 3, 6]], 0.08], [[["leopard", 1, 1]], 0.05], [[["jackal", 1, 2]], 0.06], [[["vulture", 4, 9]], 0.06], [[["rhino", 1, 2]], 0.08], [[["hippo", 3, 8]], 0.08], [[["warthog", 2, 5]], 0.1], [[["ostrich", 3, 7]], 0.1], [[["crocodile", 1, 3]], 0.05]],
  monsoon: [[[["peacock", 1, 2], ["peahen", 1, 4]], 0.3], [[["monkey", 5, 12]], 0.25], [[["tiger", 1, 1]], 0.14], [[["leopard", 1, 1]], 0.1], [[["rhino", 1, 2]], 0.06]],
  jungle: [[[["peacock", 1, 2], ["peahen", 1, 4]], 0.3], [[["monkey", 5, 12]], 0.3], [[["jaguar", 1, 1]], 0.2], [[["tapir", 1, 2]], 0.25]],
  paddy: [[[["peacock", 1, 1], ["peahen", 1, 3]], 0.25], [[["buffalo", 2, 4], ["buffalo-egret", 1, 1]], 0.4], [[["monkey", 5, 10]], 0.12]],
  flood: [[[["buffalo", 2, 4], ["buffalo-egret", 1, 1]], 0.6], [[["egret", 2, 6]], 0.5], [[["crocodile", 1, 3]], 0.25], [[["hippo", 3, 8]], 0.2], [[["jaguar", 1, 1]], 0.15], [[["tapir", 1, 2]], 0.2], [[["monkey", 5, 12]], 0.2], [[["otter", 2, 5]], 0.2], [[["pelican", 4, 10]], 0.2]],
  moor: [[[["crane", 2, 9]], 0.4], [[["wolf", 3, 5]], 0.08], [[["red-fox", 1, 1]], 0.2], [[["owl", 1, 1]], 0.06]],
  alpine: [[[["eagle", 1, 2]], 0.12], [[["wolf", 3, 5]], 0.08], [[["snow-leopard", 1, 1]], 0.16], [[["yak", 4, 10]], 0.2], [[["marmot", 3, 7]], 0.2]],
  canyon: [[[["eagle", 1, 2]], 0.12], [[["brown-hare", 2, 4]], 0.2], [[["puma", 1, 1]], 0.14], [[["coyote", 1, 2]], 0.12]],
  mustangs: [[[["eagle", 1, 2]], 0.08], [[["brown-hare", 2, 4]], 0.2], [[["wolf", 3, 5]], 0.06], [[["puma", 1, 1]], 0.12], [[["coyote", 1, 2]], 0.12], [[["prairie-dog", 4, 9]], 0.12]],
  prairie: [[[["coyote", 1, 2]], 0.12], [[["prairie-dog", 4, 9]], 0.2], [[["wolf", 3, 6]], 0.08]],
  sage: [[[["coyote", 1, 2]], 0.15], [[["puma", 1, 1]], 0.08], [[["prairie-dog", 4, 9]], 0.15]],
  coast: [[[["horse-bay", 1, 3], ["horse-dun", 1, 3]], 0.25], [[["goat", 2, 6], ["goat-tawny", 1, 3]], 0.25], [[["stag", 1, 1], ["hind", 2, 6]], 0.2], [[["eagle", 1, 2]], 0.12], [[["red-fox", 1, 1]], 0.25], [[["otter", 1, 3]], 0.1]],
  fjord: [[[["eagle", 1, 2]], 0.15], [[["seal", 3, 6], ["seal-pale", 2, 4]], 0.3], [[["otter", 1, 3]], 0.15]],
  deer: [[[["wolf", 3, 6]], 0.12], [[["crane", 2, 7]], 0.15], [[["lynx", 1, 1]], 0.08], [[["moose", 1, 2]], 0.15], [[["beaver", 2, 4]], 0.12]],
  boreal: [[[["moose", 1, 2]], 0.2], [[["lynx", 1, 1]], 0.1], [[["owl", 1, 1]], 0.06], [[["beaver", 2, 4]], 0.08]],
  meadow: [[[["wolf", 3, 5]], 0.07], [[["crane", 2, 7]], 0.12]],
  dunes: [[[["red-fox", 1, 2]], 0.2], [[["gazelle", 5, 12]], 0.3], [[["caracal", 1, 1]], 0.12], [[["jackal", 1, 2]], 0.1], [[["meerkat", 5, 11]], 0.2], [[["ostrich", 3, 7]], 0.15]],
  dry: [[[["caracal", 1, 1]], 0.12], [[["jackal", 1, 2]], 0.12], [[["meerkat", 5, 11]], 0.2], [[["cheetah", 1, 2]], 0.08]],
  white: [[[["flamingo", 9, 26]], 0.5], [[["jackal", 1, 2]], 0.12], [[["pelican", 4, 10]], 0.1]],
  tide: [[[["pelican", 4, 10]], 0.2], [[["turtle", 1, 3]], 0.2]],
};
/** People and what they drive: they live by other clocks than these. */
export const FOLK = /^(folk|camel-|dogteam)/;

/** What a group does by itself, on its own or with the land and the weather: a scene for each. `per`: how often in an hour that it is about `doing` (and what else is asked holds). */
export interface Does {
  what: string;
  of: string[];
  size: Size;
  doing: Doing[];
  per: number;
  ends: [string, number][];
  /** At least so many of them. */
  least?: number;
  /** Where water is, on open ground, under trees, on a slope, on snow. */
  at?: "water" | "open" | "wood" | "steep" | "snow";
  /** Only in rain, or not in it. */
  rain?: boolean;
  hours?: [number, number];
  /** So warm at least. */
  warm?: number;
  /** From so many on it is a great one, to stop for. */
  grand?: number;
  /** Who else comes into it. */
  with?: [string, number][];
}
const one: [string, number][] = [["done", 1]], duel: [string, number][] = [["first won", 5], ["second won", 4], ["parted", 3]], pounce: [string, number][] = [["caught", 1], ["missed", 2]];
export const DOES: Does[] = [
  // small ones, near the way
  { what: "mousing", of: ["fox", "jackal", "coyote"], size: "small", doing: ["graze", "hunt", "watch"], per: 5, ends: pounce, at: "open" },
  { what: "boxing", of: ["hare"], size: "small", doing: ["graze", "court"], per: 3, ends: [["parted", 2], ["chase", 1]], least: 2 },
  { what: "freeze and dash", of: ["hare"], size: "small", doing: ["graze", "watch"], per: 2, ends: one },
  { what: "strike", of: ["heron", "egret"], size: "small", doing: ["graze", "drink"], per: 5, ends: pounce, at: "water" },
  { what: "quarrel", of: ["heron", "egret"], size: "small", doing: ["graze", "drink"], per: 1.5, ends: duel, least: 2, at: "water" },
  { what: "roll", of: ["horse", "zebra", "camel", "bison", "caribou"], size: "small", doing: ["rest", "graze"], per: 1.6, ends: one, rain: false, at: "open" },
  { what: "chase of the young", of: ["horse", "deer", "ibex", "caribou", "goat", "sheep", "bison", "zebra", "gazelle", "pronghorn", "wildebeest", "oryx", "camel"], size: "small", doing: ["graze", "rest"], per: 1.4, ends: one, least: 4 },
  { what: "suckle", of: ["horse", "deer", "sheep", "goat", "cow", "camel", "bison", "elephant"], size: "small", doing: ["graze", "rest"], per: 0.8, ends: one, least: 3 },
  { what: "groom", of: ["zebra", "horse", "cow"], size: "small", doing: ["rest", "graze"], per: 1.4, ends: one, least: 2 },
  { what: "rub", of: ["bear", "bison", "boar", "elephant"], size: "small", doing: ["graze", "rest", "watch"], per: 1.5, ends: one, at: "wood" },
  { what: "wallow", of: ["boar", "buffalo", "bison"], size: "small", doing: ["bathe", "drink"], per: 5, ends: one, at: "water" },
  { what: "root", of: ["boar"], size: "small", doing: ["graze"], per: 3, ends: one },
  { what: "bound over", of: ["deer", "gazelle"], size: "small", doing: ["trek", "drink", "flee"], per: 2, ends: one, at: "water" },
  { what: "stiff leaps", of: ["gazelle", "pronghorn"], size: "small", doing: ["graze", "watch", "flee"], per: 1.8, ends: one, least: 3 },
  { what: "wrestle", of: ["bear", "bear-white"], size: "small", doing: ["rest", "graze"], per: 1.8, ends: duel, least: 2 },
  { what: "stand up", of: ["bear", "bear-white"], size: "small", doing: ["graze", "watch", "trek"], per: 1.6, ends: one },
  { what: "slide in", of: ["seal", "crocodile"], size: "small", doing: ["rest", "watch"], per: 2, ends: one, at: "water" },
  { what: "play", of: ["wolf", "lion", "cheetah", "otter", "hyena"], size: "small", doing: ["rest"], per: 2, ends: one, least: 3 },
  { what: "kneel and rise", of: ["camel"], size: "small", doing: ["rest", "graze"], per: 1.4, ends: one },
  { what: "spread to drink", of: ["giraffe"], size: "small", doing: ["drink"], per: 8, ends: one, at: "water" },
  { what: "pull down a branch", of: ["elephant"], size: "small", doing: ["graze"], per: 2.5, ends: one, at: "wood" },
  { what: "scratch in the grass", of: ["egret", "cow", "buffalo"], size: "small", doing: ["graze"], per: 0.8, ends: one },
  { what: "call", of: ["peacock"], size: "small", doing: ["rest", "watch", "graze"], per: 1.2, ends: one },
  { what: "from tree to tree", of: ["monkey"], size: "small", doing: ["trek", "graze", "flee"], per: 2.5, ends: one, at: "wood" },
  { what: "claws locked", of: ["eagle"], size: "small", doing: ["watch", "graze", "rest"], per: 1, ends: one, least: 2, rain: false },
  { what: "look out", of: ["meerkat", "marmot", "prairie-dog"], size: "small", doing: ["graze", "rest", "watch"], per: 5, ends: [["down again", 2], ["all gone", 1]], least: 3 },
  { what: "lie on a branch", of: ["leopard", "jaguar", "puma", "lynx", "panda"], size: "small", doing: ["rest", "watch"], per: 4, ends: one, at: "wood" },
  { what: "yawn", of: ["hippo", "lion", "crocodile"], size: "small", doing: ["rest", "bathe", "graze"], per: 3, ends: one },
  { what: "wallow", of: ["rhino", "hippo", "warthog", "tapir"], size: "small", doing: ["bathe", "drink", "rest"], per: 4, ends: one, at: "water" },
  { what: "wade and feed", of: ["moose", "tapir"], size: "small", doing: ["bathe", "drink", "graze"], per: 5, ends: one, at: "water" },
  { what: "gnaw", of: ["beaver", "panda"], size: "small", doing: ["graze", "rest"], per: 5, ends: one },
  { what: "swim", of: ["otter", "beaver", "tiger", "turtle", "pelican"], size: "small", doing: ["bathe", "drink", "graze", "rest"], per: 3, ends: one, at: "water" },
  { what: "wings spread", of: ["vulture", "pelican", "ostrich"], size: "small", doing: ["rest", "watch", "graze"], per: 2, ends: one, rain: false },
  { what: "from a high place", of: ["puma", "snow-leopard", "leopard", "lynx", "caracal", "owl"], size: "small", doing: ["watch", "rest"], per: 4, ends: one },
  { what: "leap at a bird", of: ["caracal", "lynx"], size: "small", doing: ["hunt", "watch", "graze"], per: 3, ends: pounce, at: "open" },
  // middle ones
  { what: "rivals", of: ["deer", "ibex", "goat", "caribou", "gazelle", "oryx", "pronghorn", "muskox", "bison", "horse", "zebra", "giraffe", "camel", "wildebeest", "elephant", "moose", "yak", "rhino", "hippo", "ostrich"], size: "middle", doing: ["court", "fight"], per: 7, ends: duel, least: 2 },
  { what: "bathing", of: ["elephant", "buffalo", "hippo", "rhino"], size: "middle", grand: 7, doing: ["bathe", "drink"], per: 8, ends: one, least: 2, at: "water" },
  { what: "dust bath", of: ["elephant"], size: "middle", doing: ["graze", "rest"], per: 3, ends: one, rain: false, at: "open", warm: 24 },
  { what: "howl", of: ["wolf"], size: "middle", doing: ["rest", "watch", "trek"], per: 4, ends: one, least: 3 },
  { what: "in file", of: ["ibex", "goat"], size: "middle", doing: ["trek", "graze"], per: 2, ends: one, least: 4, at: "steep" },
  { what: "in file", of: ["caribou", "elephant", "wolf", "bison", "wildebeest", "muskox", "yak", "warthog", "hyena"], size: "middle", grand: 14, doing: ["trek"], per: 9, ends: one, least: 4 },
  { what: "dance", of: ["crane"], size: "middle", doing: ["graze", "court", "rest"], per: 3, ends: one, least: 2 },
  { what: "in step", of: ["flamingo"], size: "middle", grand: 14, doing: ["graze", "court", "rest"], per: 4, ends: one, least: 9, at: "water" },
  { what: "dance in the rain", of: ["peacock"], size: "middle", doing: ["court", "graze", "rest", "watch", "drink"], per: 12, ends: one, rain: true },
  { what: "dance", of: ["peacock"], size: "middle", doing: ["court"], per: 1, ends: one, rain: false },
  { what: "shake", of: ["muskox", "bison", "wolf", "bear", "horse"], size: "small", doing: ["graze", "rest", "watch", "drink", "bathe"], per: 6, ends: one, rain: true },
  { what: "a long drink", of: ["camel", "oryx", "wildebeest", "zebra", "horse", "elephant", "bison", "deer", "gazelle", "yak"], size: "middle", grand: 12, doing: ["drink"], per: 9, ends: one, least: 4, at: "water" },
  { what: "fishing", of: ["bear"], size: "middle", doing: ["drink", "bathe", "graze"], per: 4, ends: [["caught", 2], ["missed", 1]], at: "water", with: [["salmon", 6]] },
  { what: "gallop", of: ["horse", "pronghorn", "zebra", "wildebeest", "gazelle"], size: "middle", grand: 9, doing: ["graze", "trek", "watch"], per: 1.4, ends: one, least: 5, at: "open" },
];
