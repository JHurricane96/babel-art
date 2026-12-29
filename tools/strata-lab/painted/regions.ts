// Regions: a dozen kinds of country that one tells apart at a glance, each some 5 km across, with a shape of land, a ground, a light and living things of its own.
// (The world's 65 biomes were names for tints of one rolling land: a dune sea had no dunes. The owner, 2026-12-23: "it's hard to look at a biome and tell immediately what it is".)
//
// `countries` goes over a made world (engine/strata/world2d.ts): it chooses the day's walk and lays all twelve along it, each beside what it could lie beside, parts the rest of the land
// likewise, and levels or raises what lies under them. `shapeOf` then gives the land its shape at a point; vista/land.ts asks it (its `SHAPER`), so that everything stands on it: the grids, the way, the herds.
import { BIOMES, ZONE } from "../../../engine/strata/biomes";
import { ROCK, WATER, type World2D } from "../../../engine/strata/world2d";
import { KIND, fbm, hash2, hypot2, smooth, vnoise } from "../vista/common";
import { planJourney, pointAt } from "../vista/journey";
import { Top } from "../vista/aloft";
import { CAVE, CAVE_LONG, caveIn, caveOpen, caves, setCave } from "./caves";
import { aloft, ALOFT, COAST, coast, coastEdge, fjordAt, setCoast, setIsles, isleLand, isleOutline, ISLES, isleTop, LONG, type NewShape, openSide, pass, PASS, PASS_LONG, passRock, setPass, shoreAt, aloftWay } from "./newlands";
import { canyon, handAt, layCanyon, setCanyon, springGreen } from "./lands/canyon";
import { flood, floodIn, floodOver, floodStands, floodWood, floodYoung, setFlood } from "./lands/flood";
import { moor, setMoor } from "./lands/moor";
import { G, type LandData, RIVER, type Shaper, WANDER, baseAt, baseRound, ground, landFromWorld, setLand, shaped, tops, wander } from "../vista/land";
import { STEP, bankOf, edgeOf } from "./wade";

const Z = ZONE;
export interface Region {
  /** What it says on the page. */
  name: string;
  /** Its biomes (biomes.ts), as they lie in it by turns; how large those pieces are (m). */
  biomes: string[];
  turn?: number;
  /** How well it suits a climate. */
  zones: Partial<Record<number, number>>;
  /** What is made of the land the world gives it: "level", all of it at one height (water can stand in it); or how much of its hills it keeps (0 to 1), over that height. */
  keep: "level" | number;
  rock: number;
}
export const REGIONS: Region[] = [
  { name: "Sand dunes", biomes: ["Sand dunes", "Oasis"], zones: { [Z.DESERT]: 1.2, [Z.STEPPE]: 0.3, [Z.SALT_FLAT]: 0.4, [Z.SAVANNA]: 0.12 }, keep: 0.12, rock: ROCK.DUNE },
  { name: "Red rock towers", biomes: ["Red rock towers"], zones: { [Z.DESERT]: 1.1, [Z.STEPPE]: 0.5, [Z.SAVANNA]: 0.3, [Z.MEDITERRANEAN]: 0.2 }, keep: 0.12, rock: ROCK.REDBED },
  { name: "Mirror flats", biomes: ["Mirror flats"], zones: { [Z.SALT_FLAT]: 3, [Z.DESERT]: 0.45, [Z.STEPPE]: 0.35 }, keep: "level", rock: ROCK.SALT },
  { name: "Golden plains", biomes: ["Golden plains"], zones: { [Z.SAVANNA]: 1.2, [Z.STEPPE]: 0.35, [Z.MONSOON]: 0.2 }, keep: 0.15, rock: ROCK.GRANITE },
  { name: "Jungle towers", biomes: ["Jungle towers"], zones: { [Z.RAINFOREST]: 1.2, [Z.MONSOON]: 0.8 }, keep: "level", rock: ROCK.LIMESTONE },
  { name: "Rice terraces", biomes: ["Rice terraces"], zones: { [Z.MONSOON]: 1.1, [Z.RAINFOREST]: 0.5, [Z.OCEANIC]: 0.25, [Z.SAVANNA]: 0.15 }, keep: 0.5, rock: ROCK.MUDSTONE },
  { name: "Fire land", biomes: ["Fire land"], zones: { [Z.TUNDRA]: 0.4, [Z.ICE]: 0.3, [Z.SAVANNA]: 0.3, [Z.DESERT]: 0.25, [Z.STEPPE]: 0.25, [Z.MONSOON]: 0.2, [Z.OCEANIC]: 0.2, [Z.ALPINE]: 0.3 }, keep: 0.3, rock: ROCK.BASALT },
  { name: "Blue ice", biomes: ["Blue ice"], zones: { [Z.ICE]: 1.6, [Z.TUNDRA]: 0.7, [Z.ALPINE]: 0.2 }, keep: "level", rock: ROCK.SALT },
  { name: "Flower hills", biomes: ["Poppy hills", "Green hills", "Lavender hills", "Green hills", "Mustard hills"], turn: 330, zones: { [Z.MEDITERRANEAN]: 1.2, [Z.STEPPE]: 0.6, [Z.CONTINENTAL]: 0.4, [Z.OCEANIC]: 0.5, [Z.ALPINE]: 0.15 }, keep: 0.35, rock: ROCK.LIMESTONE },
  { name: "Giant forest", biomes: ["Giant forest"], zones: { [Z.OCEANIC]: 1, [Z.BOREAL]: 0.9, [Z.CONTINENTAL]: 0.4 }, keep: 0.55, rock: ROCK.GRANITE },
  { name: "Red maple lakes", biomes: ["Red maple lakes"], zones: { [Z.CONTINENTAL]: 1.2, [Z.BOREAL]: 0.7, [Z.OCEANIC]: 0.4 }, keep: "level", rock: ROCK.GRANITE },
  { name: "High peaks", biomes: ["High peaks"], zones: { [Z.ALPINE]: 1.4, [Z.ICE]: 0.7, [Z.BOREAL]: 0.25, [Z.TUNDRA]: 0.5 }, keep: 0.6, rock: ROCK.GRANITE },
  // New ones (the owner, 2026-12-25 and 26): three of them in every day (`mixed`), all of them in the trial day, and only along its way. After the twelve, for what is known by its number.
  { name: "Sea cliffs", biomes: ["Sea cliffs", "Tidal sand", "Fjord"], zones: { [Z.OCEANIC]: 1.1, [Z.CONTINENTAL]: 0.4, [Z.MEDITERRANEAN]: 0.4, [Z.BOREAL]: 0.4 }, keep: "level", rock: ROCK.LIMESTONE },
  { name: "Great canyon", biomes: ["Great canyon", "Canyon gardens"], zones: { [Z.DESERT]: 0.9, [Z.STEPPE]: 0.9, [Z.MEDITERRANEAN]: 0.5, [Z.SAVANNA]: 0.3 }, keep: "level", rock: ROCK.SANDSTONE },
  { name: "Misty moor", biomes: ["Misty moor"], zones: { [Z.OCEANIC]: 1.1, [Z.BOREAL]: 0.7, [Z.TUNDRA]: 0.4 }, keep: "level", rock: ROCK.GRANITE },
  { name: "Flooded forest", biomes: ["Flooded forest", "Water meadows"], zones: { [Z.RAINFOREST]: 1, [Z.MONSOON]: 0.9 }, keep: "level", rock: ROCK.MUDSTONE },
  // (cliff paths and floating islands, one land; and what lies below them)
  { name: "Floating islands", biomes: ["Floating islands", "Cloud valley"], zones: { [Z.ALPINE]: 1, [Z.OCEANIC]: 0.6, [Z.CONTINENTAL]: 0.5, [Z.BOREAL]: 0.4 }, keep: "level", rock: ROCK.SANDSTONE },
  // (the way over the mountains from one country into the next: its snow is that of the high peaks)
  { name: "High pass", biomes: ["High meadows", "High peaks"], zones: { [Z.ALPINE]: 1.4, [Z.BOREAL]: 0.5, [Z.TUNDRA]: 0.5, [Z.OCEANIC]: 0.4 }, keep: "level", rock: ROCK.GRANITE },
  // (a tunnel through a ridge, from one country into the next: caves.ts)
  { name: "Glowing caves", biomes: ["Cavern woods", "Glowing caves"], zones: { [Z.OCEANIC]: 1, [Z.CONTINENTAL]: 0.5, [Z.MONSOON]: 0.5, [Z.RAINFOREST]: 0.4 }, keep: "level", rock: ROCK.LIMESTONE },
];
/** The day on which the new ones are looked at: these, in this order, and how long each is (m). The moor has the sunrise, the canyon the low sun of the evening; what lies between them is short. */
/** `four`: without the last, which cannot be walked yet (its bridges are being built): what the owner has to look at. `twelve`: a day of the first twelve and no other, as all were till 26 December. */
export type Trial = false | "new" | "four" | "twelve";
const TRIAL: [name: string, long: number][] = [["Misty moor", 6000], ["High pass", 6200], ["Floating islands", 6800], ["Red maple lakes", 1800], ["Sea cliffs", 6800], ["Rice terraces", 1800], ["Flooded forest", 6400], ["Glowing caves", 5000], ["Great canyon", 6800], ["Red rock towers", 1800]];
// (the islands in the morning, the wood in the water in the early afternoon, the canyon in the late afternoon: at the very end of the day it lay in blue dusk, and nothing in its far wall could be made out. In the evening all that stands on an island is black against the sky)
const id = (name: string) => {
  const i = BIOMES.findIndex((b) => b.name === name);
  if (i < 0) throw new Error(`no biome ${name}`);
  return i;
};
const IDS = REGIONS.map((r) => r.biomes.map(id)),
  AT = Object.fromEntries(REGIONS.map((r, i) => [r.name, i])),
  /** Which region a biome belongs to, or -1. */
  OF = BIOMES.map((_, b) => IDS.findIndex((l) => l.includes(b)));
/** The lands that are laid out anew each day (lands/): each sets its layout for a day, and says which of its tries that was. */
export const LAID: Record<string, (seed: number, go?: number) => number> = { "Great canyon": setCanyon, "Glowing caves": setCave, "Misty moor": setMoor, "Flooded forest": setFlood, "Sea cliffs": setCoast, "High pass": setPass, "Floating islands": setIsles };
export const regionOf = (biome: number) => OF[biome] ?? -1;

// ---- Which lies where ----------------------------------------------------------------------------------------------------------------------------------------------------
// The day's walk passes through all twelve (the owner, 2026-12-23: "some sort of generator with constraints to make sure all biome types are included in the walk"), in an order in which
// each could lie beside the next: ice by peaks, not by sand. Of the many such orders that one is taken which suits best what the climate along the day's way is, and the hours of the day.
/** What may lie beside what. (Written once for each pair.) */
const BESIDE: Record<string, string[]> = {
    "Blue ice": ["High peaks", "Giant forest"],
    "High peaks": ["Giant forest", "Red maple lakes", "Flower hills"],
    "Fire land": ["Giant forest", "Jungle towers", "Golden plains", "Rice terraces"],
    "Giant forest": ["Red maple lakes", "Flower hills", "Rice terraces"],
    "Red maple lakes": ["Flower hills", "Golden plains"],
    "Flower hills": ["Golden plains", "Rice terraces", "Red rock towers"],
    "Rice terraces": ["Jungle towers"],
    "Jungle towers": ["Golden plains"],
    "Golden plains": ["Red rock towers", "Sand dunes", "Mirror flats"],
    "Red rock towers": ["Sand dunes", "Mirror flats"],
    "Sand dunes": ["Mirror flats"],
    "Sea cliffs": ["Flower hills", "Giant forest", "Red maple lakes"],
    "Great canyon": ["Red rock towers", "Golden plains", "Flower hills", "Sand dunes"],
    "Misty moor": ["Sea cliffs", "Giant forest", "High peaks", "Red maple lakes"],
    // (never the giant forest: the owner feared the two would be too alike)
    "Flooded forest": ["Jungle towers", "Rice terraces", "Golden plains"],
    "Floating islands": ["Red maple lakes", "Flower hills", "High peaks", "Giant forest"],
    "Glowing caves": ["Flooded forest", "Great canyon", "Golden plains", "Giant forest", "Red maple lakes", "Jungle towers", "Rice terraces"],
    "High pass": ["Misty moor", "Floating islands", "High peaks", "Giant forest", "Red maple lakes", "Flower hills"],
  },
  /** How warm each is. Those that are next but one to each other, or come within sight, may not lie further apart than `CLASH`: a volcano beyond a narrow range was seen from the ice
   * (the owner, 2026-12-23: "there's literally a fire place next to ice"). */
  WARMTH: Record<string, number> = { "Blue ice": 0, "High peaks": 1, "Giant forest": 2.6, "Red maple lakes": 3, "Flower hills": 4, "Rice terraces": 5, "Golden plains": 5.6, "Jungle towers": 6, "Fire land": 6.4, "Red rock towers": 6.4, "Mirror flats": 6.6, "Sand dunes": 7, "Sea cliffs": 3.4, "Great canyon": 5.8, "Misty moor": 2.4, "Flooded forest": 6.2, "Floating islands": 2.8, "High pass": 2, "Glowing caves": 5 },
  CLASH = 3.7,
  /** How high each lies (m), and how much of a day's way it takes against the others. */
  LIES: Record<string, [number, number]> = {
    "Mirror flats": [70, 0.95], "Sand dunes": [100, 1.1], "Golden plains": [115, 1.05], "Jungle towers": [75, 1.05], "Rice terraces": [150, 1], "Red rock towers": [170, 1.05], "Flower hills": [185, 1], "Red maple lakes": [215, 1],
    "Giant forest": [270, 0.95], "Fire land": [190, 1], "Blue ice": [230, 1], "High peaks": [400, 1.1], "Sea cliffs": [62, 1.05], "Great canyon": [360, 1.1], "Misty moor": [240, 0.7], "Flooded forest": [60, 1], "Floating islands": [420, 1.1], "High pass": [420, 1], "Glowing caves": [88, 1],
  },
  /** At what part of the day (0 to 1) it is at its best, and how much that weighs. */
  HOUR: Record<string, [number, number]> = { "Great canyon": [0.86, 0.35], "Floating islands": [0.34, 0.3], "Misty moor": [0.05, 0.25], "Flooded forest": [0.5, 0.15], "Sea cliffs": [0.5, 0.1], "High pass": [0.36, 0.1], "Mirror flats": [0.02, 0.15], "Fire land": [0.9, 0.12], "Blue ice": [0.97, 0.08], "Golden plains": [0.75, 0.15], "Rice terraces": [0.08, 0.15], "Giant forest": [0.2, 0.1] };
/** The twelve, of which a day is made; what stands after them is on trial. */
const N12 = 12,
  ALL = REGIONS.length;
export const WARM = REGIONS.map((r) => WARMTH[r.name]);
const MAY = Array.from({ length: ALL }, () => new Uint8Array(ALL));
for (const [a, l] of Object.entries(BESIDE)) for (const b of l) MAY[AT[a]][AT[b]] = MAY[AT[b]][AT[a]] = 1;
/** All orders of the twelve in which each may lie beside the next. */
export const ORDERS: number[][] = (() => {
  const out: number[][] = [],
    go = (path: number[], used: number) => {
      if (path.length === N12) return void out.push([...path]);
      for (let q = 0; q < N12; q++) if (!(used & (1 << q)) && (!path.length || MAY[path[path.length - 1]][q]) && (path.length < 2 || Math.abs(WARM[path[path.length - 2]] - WARM[q]) <= CLASH)) path.push(q), go(path, used | (1 << q)), path.pop();
    };
  go([], 0);
  return out;
})();
/** How long a day's walk is (m). */
const DAY = 40000;
/** How long one of the twelve is on a day that has new ones as well (m, by its share). */
const SHORT = 2750;
/** Which of the new ones a day has: one of the three great ones, one of the two still ones, and a way through or over the mountains. By the date, so that three days show nearly all of them. */
export function newOnes(seed: number): string[] {
  const day = Math.round(Date.UTC(Math.floor(seed / 10000), (Math.floor(seed / 100) % 100) - 1, seed % 100) / 864e5) || seed;
  return [["Floating islands", "Great canyon", "Sea cliffs"][day % 3], ["Flooded forest", "Misty moor"][day % 2], ["Glowing caves", "High pass"][Math.floor(day / 2) % 2]];
}
/** Some hundred orders of twelve countries, those three among them, in which each may lie beside the next: made by chance from the date, for there are far too many to go through. A way through the mountains is never the first or the last. */
export function mixed(seed: number): number[][] {
  const news = newOnes(seed).map((n) => AT[n]), all = [...Array.from({ length: N12 }, (_, i) => i), ...news], ways = new Set([AT["Glowing caves"], AT["High pass"]]), out = new Map<string, number[]>();
  for (let go = 0; go < 6000 && out.size < 240; go++) {
    const path: number[] = [];
    while (path.length < N12) {
      const left = N12 - path.length, due = news.filter((q) => !path.includes(q)), a = path[path.length - 1], b = path[path.length - 2],
        may = all.filter((q) => !path.includes(q) && (a === undefined || MAY[a][q]) && (b === undefined || Math.abs(WARM[b] - WARM[q]) <= CLASH) && !(ways.has(q) && (!path.length || left === 1)) && (due.length < left || due.includes(q)));
      if (!may.length) break;
      // (the new ones have few neighbours: where one can go next, it often does)
      const w = may.map((q) => (news.includes(q) ? 2.2 : 1)); let r = hash2(go, path.length, (seed % 100000) + 77) * w.reduce((x, y) => x + y, 0), i = 0; while (i < may.length - 1 && (r -= w[i]) > 0) i++;
      path.push(may[i]);
    }
    if (path.length === N12) out.set(path.join(), path);
  }
  return [...out.values()];
}
/** The day's way over the world, where on it the day begins, and which country lies along which part of it (metres from there, to where). */
export interface Route {
  coarse: [number, number][];
  coarseAt: number[];
  from: number;
  parts: { region: number; to: number }[];
  /** Stretches of it (metres from where the day begins) that the road follows to the letter: a coast and a canyon are laid along them, and so their line is a calm one. */
  led?: [number, number][];
}
/** Chooses the day: where on the world's journey it begins, and the order of the countries. */
function choose(w: World2D, coarse: [number, number][], coarseAt: number[], trial: Trial = false): Route {
  const n = w.n,
    all = coarseAt[coarseAt.length - 1],
    T = TRIAL.filter(([n]) => trial !== "four" || !(n === "Floating islands" || n === "Red maple lakes")),
    tried = trial === "new" || trial === "four", own = tried || trial === "twelve" ? [] : mixed(w.seed),
    /** (where no order can be found with the new ones, it is a day of the twelve) */
    mix = own.length > 0,
    orders = tried ? [T.map(([n]) => AT[n])] : mix ? own : ORDERS,
    seed = w.seed % 100000,
    STEP = 500,
    cell = (x: number, z: number) => Math.min(n - 1, Math.max(0, Math.floor(n - z / w.cell))) * n + Math.min(n - 1, Math.max(0, Math.floor(x / w.cell))),
    pts = Array.from({ length: Math.floor(all / STEP) + 1 }, (_, i) => pointAt(coarse, coarseAt, i * STEP)),
    zone = pts.map(([x, z]) => w.zone[cell(x, z)]),
    /** How long each is (m). */
    share = REGIONS.map((r, i) => (tried || (mix && i >= N12) ? (TRIAL.find(([n]) => n === r.name)?.[1] ?? 0) : mix ? SHORT * LIES[r.name][1] : (DAY * LIES[r.name][1]) / REGIONS.slice(0, N12).reduce((a, q) => a + LIES[q.name][1], 0))),
    longs = orders.map((l) => l.reduce((a, q) => a + share[q], 0)), most1 = Math.max(...longs),
    /** How well a country would do at a place of the way. */
    fits = REGIONS.map((r) => zone.map((z) => Math.min(1.2, r.zones[z] ?? 0))),
    run = fits.map((f) => f.reduce((a, v) => (a.push(a[a.length - 1] + v), a), [0]));
  /** At how many places a country that is laid along the way has another part of the way where its own land should lie, 1200 m out to its open side: its sea or its lake begins there. (Where the way turned back sharply, the sea
   * came up to the flooded forest, and neither had room: on five of nine trial days, 2026-12-25.) */
  // (where the way goes over the canyon, the gorge lies to both sides of it)
  const across = orders.some((l) => l.includes(AT["Great canyon"])) && !!layCanyon(w.seed).crossing;
  const tight = (order: number[], from: number) => {
    let bad = 0, at = 0;
    const ends = order.map((q) => (at += share[q])), long = at;
    order.forEach((q, k) => {
      if (!BYWAY[REGIONS[q].name]) return;
      const side = sideOf(w.seed, q), i0 = Math.ceil((from + (ends[k - 1] ?? 0)) / STEP), i1 = Math.min(pts.length - 1, Math.floor((from + ends[k]) / STEP));
      for (let i = i0 + 1; i < i1; i++) {
        const [px, pz] = pts[i - 1], [nx, nz] = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(nx - px, nz - pz) || 1, x = pts[i][0] + (1200 * side * (nz - pz)) / l, z = pts[i][1] - (1200 * side * (nx - px)) / l;
        for (let j = Math.floor(from / STEP); j < Math.min(pts.length, (from + long) / STEP); j++) if ((j < i0 || j > i1) && Math.hypot(pts[j][0] - x, pts[j][1] - z) < 1200) { bad++; break; }
        // (nor a lake or a sea of the world's own: it keeps its water and its shore, and the country has no land there)
        // (nor may the way come back beside it, on either side: on 27 December it did 2.5 km off, and the giant forest took 900 m out of the middle of the pass: the road fell 170 m there and rose again)
        for (let j = Math.floor(from / STEP); j < Math.min(pts.length, (from + long) / STEP); j++) if (Math.abs(j - i) * STEP > 5000 && Math.hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]) < 2600) { bad++; break; }
        const out = (across && REGIONS[q].name === "Great canyon" ? [-1800, -1200, -600, 0, 600, 1200, 1800] : [-600, 0, 600, 1200, 1800]).some((d) => { const c = cell(pts[i][0] + (d * side * (nz - pz)) / l, pts[i][1] - (d * side * (nx - px)) / l); return w.lake[c] > 0 || w.sea[c]; });
        if (out) bad++;
      }
    });
    return bad;
  };
  let best: Route | undefined,
    most = -1e9;
  for (let from = 0; from + most1 <= all + 1 || !from; from += 3000) {
    // (a way that comes back near itself would lead through one country twice, and past another that does not belong beside it)
    const i0 = from / STEP,
      i1 = Math.min(pts.length - 1, Math.floor((from + most1) / STEP));
    let back = 0,
      wet = 0;
    for (let a = i0; a <= i1; a += 3) {
      for (let b = a + 14; b <= i1; b += 3) if (Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]) < 3600) back++;
      for (let k = 0; k < 8; k++) if (w.lake[cell(pts[a][0] + 900 * Math.cos(k * 0.785), pts[a][1] + 900 * Math.sin(k * 0.785))] > 0 || w.sea[cell(pts[a][0] + 900 * Math.cos(k * 0.785), pts[a][1] + 900 * Math.sin(k * 0.785))]) wet++;
    }
    // (nor where the way folds back along its own line: one walks the same land twice. On 27 December it did so for 3 km right after the pass, and 34 of 46 such places to begin were free of it: every day has many. The old days of twelve
    // countries keep theirs)
    let folds = 0;
    if (trial !== "twelve") for (let a = i0; a <= i1; a++) for (let b = a + 4; b <= i1; b++) if (Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]) < 600) { folds++; break; }
    const base = -0.08 * back - 0.012 * wet - 0.6 * folds;
    for (let o = 0; o < orders.length; o++) {
      const order = orders[o], long = longs[o];
      let at = 0,
        v = base + 0.9 * hash2(o, Math.floor(from / 3000), seed + 5) - 0.12 * tight(order, from);
      for (const q of order) {
        const to = at + share[q],
          a = Math.round((from + at) / STEP),
          b = Math.min(zone.length, Math.max(a + 1, Math.round((from + to) / STEP))),
          h = HOUR[REGIONS[q].name];
        v += (0.55 * (run[q][b] - run[q][a])) / (b - a);
        if (h) v += h[1] * (1 - 2 * Math.abs((at + to) / 2 / long - h[0]));
        at = to;
      }
      if (v <= most) continue;
      most = v;
      at = 0;
      best = { coarse, coarseAt, from, parts: order.map((q) => ({ region: q, to: (at += share[q]) })) };
    }
  }
  // (a trial day does not begin before a turn on the spot: that of 27 December went 880 m into the moor, and the same 880 m back. An ordinary day keeps its beginning until somebody has walked them all)
  if (trial !== "twelve" && best) {
    const way = (m: number) => { const [x0, z0] = pointAt(coarse, coarseAt, m - 120), [x1, z1] = pointAt(coarse, coarseAt, m), [x2, z2] = pointAt(coarse, coarseAt, m + 120), a = Math.hypot(x1 - x0, z1 - z0) || 1, b = Math.hypot(x2 - x1, z2 - z1) || 1; return ((x1 - x0) * (x2 - x1) + (z1 - z0) * (z2 - z1)) / (a * b); };
    let past = 0;
    for (let m = 120; m < 2600; m += 20) if (best.from + m + 200 < all && way(best.from + m) < -0.4) past = m + 140;
    best.from += past;
  }
  return best!;
}
/** The land of a day, in countries: the world as it was made, its journey, the day chosen on it, and the land under all of it readied. Changes `w`. */
export function countries(w: World2D, trial: Trial = false): LandData {
  const L0 = landFromWorld(w);
  setLand(L0);
  shaped();
  const j = planJourney(L0),
    route = calmed(choose(w, j.coarse, j.coarseAt, trial)),
    region = settle(w, route),
    L = landFromWorld(w);
  L.region = region;
  L.route = route;
  for (const [name, set] of Object.entries(LAID)) if (route.parts.some((p) => REGIONS[p.region].name === name)) (L.scores ??= {})[name] = set(w.seed);
  L.rivers = outside(L.rivers, region, w.n, w.cell);
  return L;
}
/** The rivers without what of them lies well inside a country that is laid along the way: they end some 300 m within its border, in its sea or its bog. (They ran on through the open sea between banks, and in a ditch
 * under the ring of stones: on ten of twelve trial days, 2026-12-25.) */
function outside(rivers: Float32Array, region: Uint8Array, n: number, cell: number): Float32Array {
  const led = REGIONS.map((r) => !!BYWAY[r.name]),
    of = (c: number, r: number) => (c < 0 || r < 0 || c >= n || r >= n ? 0 : region[r * n + c]),
    out: number[] = [];
  for (let i = 0; i < rivers.length; i += 7) {
    const c = Math.floor((rivers[i] + rivers[i + 2]) / 2 / cell), r = Math.floor(n - (rivers[i + 1] + rivers[i + 3]) / 2 / cell), k = of(c, r);
    if (k && led[k - 1] && [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, 1], [-1, 1], [1, -1]].every(([a, b]) => of(c + a, r + b) === k)) continue;
    for (let q = 0; q < 7; q++) out.push(rivers[i + q]);
  }
  return out.length === rivers.length ? rivers : Float32Array.from(out);
}

/** The way through the countries that are laid along it, without its kinks: it turns by up to 180 degrees within 100 m, as the world's own journey does, and no coast can follow that. */
function calmed(r: Route): Route {
  if (!r.parts.some((p) => BYWAY[REGIONS[p.region].name])) return r;
  const out: [number, number][] = [],
    at = (s: number) => pointAt(r.coarse, r.coarseAt, r.from + s),
    ends: number[] = [],
    led: [number, number][] = [];
  let long = 0;
  const add = (p: [number, number]) => {
    if (out.length) long += Math.hypot(p[0] - out[out.length - 1][0], p[1] - out[out.length - 1][1]);
    out.push(p);
  };
  for (let i = 0; i < r.coarse.length && r.coarseAt[i] < r.from; i++) add(r.coarse[i]);
  add(at(0));
  const from = long;
  let begun = 0;
  for (const p of r.parts) {
    if (!BYWAY[REGIONS[p.region].name]) r.coarse.forEach((q, i) => r.coarseAt[i] > r.from + begun && r.coarseAt[i] < r.from + p.to && add(q));
    else {
      // (evened out over a kilometre and more, its two ends held)
      let l = Array.from({ length: Math.max(4, Math.round((p.to - begun) / 60)) + 1 }, (_, i, a = Math.max(4, Math.round((p.to - begun) / 60))) => at(begun + ((p.to - begun) * i) / a));
      for (let go = 0; go < 260; go++) l = l.map((q, i) => (i && i < l.length - 1 ? [(l[i - 1][0] + 2 * q[0] + l[i + 1][0]) / 4, (l[i - 1][1] + 2 * q[1] + l[i + 1][1]) / 4] : q));
      const a = long;
      l.slice(out.length ? 1 : 0).forEach(add);
      led.push([a - from, long - from]);
    }
    add(at(p.to));
    ends.push(long - from);
    begun = p.to;
  }
  r.coarse.forEach((q, i) => r.coarseAt[i] > r.from + begun && add(q));
  const coarse = out.filter((p, i) => !i || Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) > 1e-3),
    coarseAt = [0];
  for (let i = 1; i < coarse.length; i++) coarseAt.push(coarseAt[i - 1] + Math.hypot(coarse[i][0] - coarse[i - 1][0], coarse[i][1] - coarse[i - 1][1]));
  return { coarse, coarseAt, from, parts: r.parts.map((p, i) => ({ region: p.region, to: ends[i] })), led };
}
/** How far apart the middles of the pieces lie that countries are put together from (m). */
const APART = 1500;
/** Parts a world into countries and readies its land for them. Changes `w`. Gives which country each cell lies in (1 on; 0: none, water). */
function settle(w: World2D, route: Route): Uint8Array {
  const n = w.n,
    N = n * n,
    P = APART / w.cell,
    m = Math.ceil(n / P) + 1,
    seed = w.seed % 100000,
    wet = (c: number) => w.sea[c] || w.lake[c] > 0 || w.biome[c] === WATER,
    X = (i: number, j: number) => (i + 0.15 + 0.7 * hash2(i, j, seed + 1)) * P,
    Y = (i: number, j: number) => (j + 0.15 + 0.7 * hash2(i, j, seed + 2)) * P,
    /** Which piece a cell lies in: that whose middle is nearest, by a line that wanders. */
    piece = new Int32Array(N),
    K = (m + 1) * (m + 1);
  for (let c = 0; c < N; c++) {
    const x = (c % n) + 5 * (vnoise((c % n) / 7, Math.floor(c / n) / 7, seed + 3) - 0.5),
      y = Math.floor(c / n) + 5 * (vnoise((c % n) / 7, Math.floor(c / n) / 7, seed + 4) - 0.5),
      gi = Math.floor(x / P),
      gj = Math.floor(y / P);
    let best = 1e9;
    for (let j = gj - 1; j <= gj + 1; j++)
      for (let i = gi - 1; i <= gi + 1; i++) {
        const d = (X(i, j) - x) ** 2 + (Y(i, j) - y) ** 2;
        if (d < best) (best = d), (piece[c] = Math.min(m, Math.max(0, j)) * (m + 1) + Math.min(m, Math.max(0, i)));
      }
  }
  // what the climate is like in each, how high it lies, and which others it touches
  const zones = Array.from({ length: K }, () => new Float32Array(16)),
    highs: number[][] = Array.from({ length: K }, () => []),
    touch: Set<number>[] = Array.from({ length: K }, () => new Set());
  for (let c = 0; c < N; c++) {
    if (!wet(c)) (zones[piece[c]][w.zone[c]]++, highs[piece[c]].push(w.h[c]));
    for (const d of [1, n]) if (c + d < N && piece[c] !== piece[c + d]) touch[piece[c]].add(piece[c + d]), touch[piece[c + d]].add(piece[c]);
  }
  const kind = new Int8Array(K).fill(-1),
    there = (k: number) => highs[k].length > 0,
    pts = Array.from({ length: Math.floor((route.parts[route.parts.length - 1].to + 3000) / 200) }, (_, i) => pointAt(route.coarse, route.coarseAt, Math.min(route.coarseAt[route.coarseAt.length - 1], route.from + i * 200))),
    far = new Float32Array(K).fill(1e9),
    partAt = (m: number) => route.parts.find((p) => p.to >= m) ?? route.parts[route.parts.length - 1];
  for (let k = 0; k < K; k++) {
    if (!there(k)) continue;
    const x = X(k % (m + 1), Math.floor(k / (m + 1))) * w.cell,
      z = (n - Y(k % (m + 1), Math.floor(k / (m + 1)))) * w.cell;
    let at = 0;
    pts.forEach(([a, b], i) => {
      const d = Math.hypot(a - x, b - z);
      if (d < far[k]) (far[k] = d), (at = i * 200);
    });
    // along the way: as the day has it
    if (far[k] < 2700) kind[k] = partAt(at).region;
  }
  // (off the cliffs the sea goes on to where one sees no further: another country began behind it, 2.7 km out, and it was a broad river)
  let begun1 = 0;
  for (const p of route.parts) {
    if (p.region === AT["Sea cliffs"]) {
      const [ax, az] = pointAt(route.coarse, route.coarseAt, route.from + begun1), [bx, bz] = pointAt(route.coarse, route.coarseAt, route.from + p.to), l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l, side = sideOf(w.seed, p.region);
      for (let k = 0; k < K; k++) {
        if (!there(k) || kind[k] >= 0) continue;
        const ox = X(k % (m + 1), Math.floor(k / (m + 1))) * w.cell - ax, oz = (n - Y(k % (m + 1), Math.floor(k / (m + 1)))) * w.cell - az, u = ox * dx + oz * dz, v = (ox * dz - oz * dx) * side;
        if (v > 1200 + 0.7 * Math.max(0, -u, u - l) && v < 11000) kind[k] = p.region;
      }
    }
    begun1 = p.to;
  }
  // further off: each goes on for some way, then another that may lie beside all that it touches, and suits the climate
  const suits = (k: number, r: number) => {
      let v = 0,
        all = 0;
      for (let z = 0; z < 16; z++) (v += (REGIONS[r].zones[z] ?? 0) * zones[k][z]), (all += zones[k][z]);
      return v / (all || 1);
    },
    blob = new Int32Array(K).fill(-1),
    size: number[] = [];
  for (const k of Array.from({ length: K }, (_, k) => k).filter((k) => there(k)).sort((a, b) => far[a] - far[b])) {
    const by = [...touch[k]].filter((q) => kind[q] >= 0),
      // (those within sight, too)
      near = kind[k] < 0 ? [...new Set([...touch[k]].flatMap((q) => [...touch[q]]).flatMap((q) => [q, ...touch[q]]))].filter((q) => kind[q] >= 0) : [];
    if (kind[k] < 0) {
      let most = -1e9;
      for (let r = 0; r < N12; r++) {
        const same = by.filter((q) => kind[q] === r),
          bad = by.filter((q) => kind[q] !== r && !MAY[kind[q]][r]).length,
          grown = same.reduce((a, q) => Math.max(a, size[blob[q]] ?? 0), 0),
          clash = near.filter((q) => Math.abs(WARM[kind[q]] - WARM[r]) > CLASH).length,
          v = 0.6 * suits(k, r) - 3 * bad - 0.6 * clash + (same.length ? 0.9 - 0.075 * grown : 0) + 0.5 * hash2(k, r, seed + 9);
        if (v > most) (most = v), (kind[k] = r);
      }
    }
    const own = by.find((q) => kind[q] === kind[k] && blob[q] >= 0);
    if (own !== undefined) blob[k] = blob[own];
    else (blob[k] = size.length), size.push(0);
    size[blob[k]]++;
  }
  // Beside the way itself (some 900 m) each country has just the stretch the day gives it; only further off do its borders go by the pieces. (Those are 1.5 km wide: the flooded forest had lost 850 m of its own road to its neighbour, the islands 700, and
  // on 27 December 2026, where the way came back 2.5 km off, the giant forest had taken 900 m out of the middle of the pass, and the road fell 170 m there.)
  {
    const R = 900 / w.cell, near = new Float32Array(N).fill(1e9), own = new Int32Array(N).fill(-1);
    pts.forEach(([a, b], i) => {
      const u = a / w.cell, v = n - b / w.cell;
      for (let y = Math.max(0, Math.floor(v - R - 2)); y <= Math.min(n - 1, v + R + 2); y++)
        for (let x = Math.max(0, Math.floor(u - R - 2)); x <= Math.min(n - 1, u + R + 2); x++) {
          const d = Math.hypot(x + 0.5 + 2.4 * (vnoise(x / 6, y / 6, seed + 13) - 0.5) - u, y + 0.5 + 2.4 * (vnoise(x / 6, y / 6, seed + 14) - 0.5) - v);
          if (d < R && d < near[y * n + x]) (near[y * n + x] = d), (own[y * n + x] = partAt(i * 200).region);
        }
    });
    for (let c = 0; c < N; c++) {
      if (own[c] < 0 || wet(c) || kind[piece[c]] === own[c]) continue;
      // (it joins the nearest piece of its country, and lies as high as that)
      let best = 4000 / w.cell, k1 = -1;
      const gi = Math.floor((c % n) / P), gj = Math.floor(Math.floor(c / n) / P);
      for (let j = Math.max(0, gj - 3); j <= Math.min(m, gj + 3); j++)
        for (let i = Math.max(0, gi - 3); i <= Math.min(m, gi + 3); i++) {
          const k = j * (m + 1) + i, d = Math.hypot(X(i, j) - (c % n), Y(i, j) - Math.floor(c / n));
          if (there(k) && kind[k] === own[c] && d < best) (best = d), (k1 = k);
        }
      if (k1 >= 0) piece[c] = k1;
    }
    for (let c = 0; c < N; c++) for (const d of [1, n]) if (c + d < N && piece[c] !== piece[c + d]) touch[piece[c]].add(piece[c + d]), touch[piece[c + d]].add(piece[c]);
  }
  const at = new Uint8Array(N);
  for (let c = 0; c < N; c++) if (!wet(c)) at[c] = kind[piece[c]] + 1;
  // How high each piece lies: as its country does, a little as the world has it, and nowhere much higher than the piece beside it
  const lie = new Float32Array(K);
  for (let k = 0; k < K; k++) if (there(k)) lie[k] = LIES[REGIONS[kind[k]].name][0] + Math.max(-30, Math.min(60, 0.1 * (highs[k].sort((a, b) => a - b)[highs[k].length >> 1] - 300)));
  // (a level country is all of one height as far as it hangs together, for water stands in it. Each piece had its own, and most lakes and films lay on a slope: 2 m in 50 at the worst, and all
  // that is mirrored in them was mirrored wrongly, 2026-12-24)
  const one = Array.from({ length: K }, (_, k) => k),
    top = (k: number): number => (one[k] === k ? k : (one[k] = top(one[k]))),
    even = (k: number) => there(k) && REGIONS[kind[k]].keep === "level";
  for (let k = 0; k < K; k++) if (even(k)) for (const q of touch[k]) if (even(q) && kind[q] === kind[k]) one[top(q)] = top(k);
  const level = () => {
    const sum = new Float64Array(K),
      many = new Float64Array(K);
    for (let k = 0; k < K; k++) if (even(k)) (sum[top(k)] += lie[k] * highs[k].length), (many[top(k)] += highs[k].length);
    for (let k = 0; k < K; k++) if (even(k)) lie[k] = sum[top(k)] / many[top(k)];
  };
  level();
  for (let t = 0; t < 40; t++) {
    for (let k = 0; k < K; k++)
      for (const q of touch[k]) {
        const d = lie[k] - lie[q],
          // (what is laid along the way lies about level with what is beside it: its water or its gorge cannot begin on a slope, and that took the first kilometre)
          // (and nothing beside the islands lies lower than they begin: their cloud lies that low, and hung over the land there)
          most = kind[k] === kind[q] ? 0 : kind[k] === ALOFTS ? 3 : BYWAY[REGIONS[Math.max(0, kind[k])].name] || BYWAY[REGIONS[Math.max(0, kind[q])].name] ? 24 : 95;
        if (there(k) && there(q) && d > most) (lie[k] -= 0.4 * (d - most)), (lie[q] += 0.4 * (d - most));
      }
    level();
  }
  // (by the sea the land keeps its own shore)
  const dry = new Float32Array(N).fill(1);
  for (let c = 0; c < N; c++)
    if (w.sea[c])
      for (let dy = -3; dy <= 3; dy++)
        for (let dx = -3; dx <= 3; dx++) {
          const x = (c % n) + dx,
            y = Math.floor(c / n) + dy;
          if (x >= 0 && y >= 0 && x < n && y < n) dry[y * n + x] = Math.min(dry[y * n + x], Math.max(0, (Math.hypot(dx, dy) - 1) / 2.4));
        }
  const low = blurred(w.h, n, 6, 3),
    goal = new Float32Array(N);
  for (let c = 0; c < N; c++) {
    const r = at[c] ? REGIONS[at[c] - 1] : undefined;
    goal[c] = !r ? w.h[c] : r.keep === "level" ? lie[piece[c]] : lie[piece[c]] + Math.max(-60, Math.min(90, (w.h[c] - low[c]) * r.keep));
  }
  // What lakes lie in the land comes down with it, or up: each stood on at its old height, on a table of rock hundreds of metres over all that was round it
  for (let c = 0; c < N; c++) if (w.lake[c] > 0 && !w.sea[c]) goal[c] = NaN;
  const lakes: { cells: number[]; rim: number[] }[] = [],
    seen = new Uint8Array(N);
  for (let c0 = 0; c0 < N; c0++) {
    if (seen[c0] || !(w.lake[c0] > 0) || w.sea[c0]) continue;
    const cells = [c0],
      rim = new Set<number>();
    seen[c0] = 1;
    for (let i = 0; i < cells.length; i++)
      for (const d of [1, -1, n, -n]) {
        const q = cells[i] + d;
        if (q < 0 || q >= N || (Math.abs(d) === 1 && Math.floor(q / n) !== Math.floor(cells[i] / n))) continue;
        if (w.lake[q] > 0 && !w.sea[q]) seen[q] || ((seen[q] = 1), cells.push(q));
        else if (!w.sea[q]) rim.add(q);
      }
    const lies = [...rim].map((q) => goal[q]).filter((v) => v === v).sort((a, b) => a - b),
      to = lies.length ? lies[Math.floor(lies.length * 0.25)] - 3 : w.h[c0] + w.lake[c0];
    for (const c of cells) goal[c] = to;
    lakes.push({ cells, rim: [...rim] });
  }
  // (from one to the next over some 1200 m; but a level country stays level to near its border, and what lies beside it takes up the difference)
  let soft = blurred(goal, n, 3, 2);
  const still: number[] = [];
  for (let y = 1; y < n - 1; y++)
    for (let x = 1; x < n - 1; x++) {
      const c = y * n + x;
      if (at[c] && REGIONS[at[c] - 1].keep === "level" && !(w.lake[c] > 0) && [1, -1, n, -n, n + 1, n - 1, 1 - n, -n - 1].every((d) => at[c + d] === at[c])) still.push(c);
    }
  for (let t = 0; t < 5; t++) {
    for (const c of still) soft[c] = lie[piece[c]];
    if (t < 4) soft = blurred(soft, n, 2, 1);
  }
  // (and round it a low rim, or its water would stand open toward lower land)
  for (const c of still) for (const d of [1, -1, n, -n, n + 1, n - 1, 1 - n, -n - 1]) if (at[c + d] === at[c]) soft[c + d] = Math.max(soft[c + d], lie[piece[c]] + (soft[c + d] === lie[piece[c + d]] ? 0 : 1.2));
  for (const { cells, rim } of lakes) {
    const to = rim.length ? rim.map((q) => soft[q]).sort((a, b) => a - b)[Math.floor(rim.length * 0.15)] - 2 : soft[cells[0]];
    for (const c of cells) w.h[c] = to - w.lake[c];
    // (its shore no lower than its water)
    for (const q of rim) soft[q] = Math.max(soft[q], to + 2);
  }
  for (let c = 0; c < N; c++) {
    if (!at[c]) continue;
    w.h[c] += (soft[c] - w.h[c]) * dry[c];
    const r = REGIONS[at[c] - 1],
      l = IDS[at[c] - 1],
      t = r.turn ? Math.min(l.length - 1, Math.floor(l.length * Math.min(0.999, Math.max(0, 1.7 * (vnoise(((c % n) * w.cell) / r.turn, (Math.floor(c / n) * w.cell) / r.turn, seed + 11) - 0.5) + 0.5)))) : 0;
    w.biome[c] = l[t];
    w.zone[c] = BIOMES[l[t]].zone;
    w.rock[c] = r.rock;
  }
  return at;
}
function blurred(a: Float32Array, n: number, r: number, times: number) {
  let A = Float32Array.from(a);
  for (let t = 0; t < times; t++)
    for (const [sx, sy] of [[1, 0], [0, 1]]) {
      const B = new Float32Array(n * n);
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          let s = 0;
          for (let k = -r; k <= r; k++) s += A[Math.min(n - 1, Math.max(0, y + k * sy)) * n + Math.min(n - 1, Math.max(0, x + k * sx))];
          B[y * n + x] = s / (2 * r + 1);
        }
      A = B;
    }
  return A;
}

// ---- Shapes ------------------------------------------------------------------------------------------------------------------------------------------------------------
/** What the last shape said besides the height: water standing there (its level, or -1e9), and whether it is lava. */
const S = { level: -1e9, lava: false, glass: false, hot: false, shore: -1e9 };
type Shape = (x: number, z: number, base: number) => number;
/** Whether a place lies so many cells of the world (200 m) inside the region whose shape is asked for: what stands up does so well inside its own country, or half of it would stand in the next, in its colours. */
let within: (x: number, z: number, cells: number) => boolean = () => true;
/** The nearest middles on a grid of `C` metres, `inside` their region by so many cells: calls `f` with where from the middle the place is, how far, and dice for it. */
function round(x: number, z: number, C: number, salt: number, chance: number, inside: number, f: (dx: number, dz: number, d: number, dice: (k: number) => number) => void) {
  const c0 = Math.floor(x / C),
    r0 = Math.floor(z / C);
  let m = MIDDLES.get(salt);
  // (the next point mostly has the same nine cells round it: who stands in them, and their dice, are kept)
  if (!m || m.c0 !== c0 || m.r0 !== r0 || m.of !== mine || m.lay !== lay) {
    MIDDLES.set(salt, (m = { c0, r0, of: mine, lay, all: [] }));
    for (let r = r0 - 1; r <= r0 + 1; r++)
      for (let c = c0 - 1; c <= c0 + 1; c++) {
        if (hash2(c, r, salt) >= chance) continue;
        const px = (c + 0.2 + 0.6 * hash2(c, r, salt + 1)) * C,
          pz = (r + 0.2 + 0.6 * hash2(c, r, salt + 2)) * C;
        if (!within(px, pz, inside)) continue;
        const thrown: number[] = [];
        m.all.push({ x: px, z: pz, dice: (k) => (thrown[k] ??= hash2(c, r, salt + 3 + k)) });
      }
  }
  const all = m.all;
  for (let i = 0; i < all.length; i++) {
    const o = all[i],
      dx = x - o.x,
      dz = z - o.z;
    f(dx, dz, hypot2(dx, dz), o.dice);
  }
}
/** By salt: whose middles stand round the cell last asked about. `lay`: of which land. */
const MIDDLES = new Map<number, { c0: number; r0: number; of: number; lay: number; all: { x: number; z: number; dice: (k: number) => number }[] }>();
let lay = 0,
  /** The country whose shape is asked for. */
  mine = 0;
/** A peak with ridges running down from it: `arms` of them, that bend as they go out; `steep` their sides'. */
function horn(dx: number, dz: number, d: number, H: number, R: number, arms: number, turn: number, steep: number, bend: number) {
  if (d > R) return 0;
  let y = 0;
  for (let k = 0; k < arms; k++) {
    const a = turn + (k * 6.2832) / arms + (bend * d) / R,
      along = dx * Math.cos(a) + dz * Math.sin(a),
      off = Math.abs(-dx * Math.sin(a) + dz * Math.cos(a));
    y = Math.max(y, along > 0 ? H * (1 - along / R) ** 1.25 - off * steep : H - d * steep);
  }
  return y;
}
/** Dunes: rows of them across the wind, that bend, sink and rise again; a long back to windward and a steep fall to the lee, with a sharp crest between; lesser ones on their backs; and here and there a great star. */
/** An oasis: a pool in a hollow of the dunes, with green round it. How far one is from the nearest (its own radius: 1), and how high its water stands. */
const OASIS = { d: 9, level: 0 };
const pools = new Map<number, number>();
/** Those that lie by the day's own way: the walk always comes to one. (World metres; set with the land.) */
let springs: [number, number][] = [];
function oasis(x: number, z: number) {
  OASIS.d = 9;
  const one = (dx: number, dz: number, d: number, dice: (k: number) => number) => {
    const R = 46 + 34 * dice(0),
      k = (d + 0.5 * R * (vnoise(x / 34, z / 34, 215) - 0.5)) / R;
    if (k >= OASIS.d) return;
    OASIS.d = k;
    const cx = x - dx,
      cz = z - dz,
      key = Math.round(cx) * 131072 + Math.round(cz);
    let h = pools.get(key);
    if (h === undefined) {
      if (pools.size > 4000) pools.clear();
      // (two that run into one another are one water: a step of 0.65 m went through the middle of theirs, 14.5 km of 20261225)
      const [a, b] = springs.find(([a, b]) => Math.hypot(a - cx, b - cz) < 280) ?? [cx, cz];
      pools.set(key, (h = alongside ? baseAt(a, b) : 0));
    }
    OASIS.level = h;
  };
  round(x, z, 1600, 214, 0.6, 2, one);
  for (const [a, b] of springs) if (Math.abs(x - a) < 400 && Math.abs(z - b) < 400) one(x - a, z - b, Math.hypot(x - a, z - b), (k) => hash2(Math.round(a), Math.round(b), 217 + k));
}
/** Whether there is a world under the shapes (not when one is looked at alone). */
let alongside = false;
const dunes: Shape = (x, z, base) => {
  const u0 = x * 0.82 + z * 0.57,
    v = -x * 0.57 + z * 0.82,
    u = u0 + 150 * (vnoise(v / 430, u0 / 1100, 201) - 0.5) + 44 * (vnoise(v / 125, u0 / 420, 202) - 0.5),
    t = u / 225,
    i = Math.floor(t),
    p = t - i,
    H = 17 + 48 * smooth(0.18, 0.92, vnoise(v / 560 + i * 7.31, i * 3.17, 203)) * (0.55 + 0.45 * vnoise(x / 1500, z / 1500, 204)),
    back = 0.68,
    big = p < back ? Math.sin((p / back) * 1.5708) ** 1.35 : (1 - (p - back) / (1 - back)) ** 1.12;
  let h = H * big;
  const w = u0 * 0.94 - v * 0.34 + 26 * (vnoise(x / 90, z / 90, 205) - 0.5),
    q = w / 54 - Math.floor(w / 54);
  h += (0.6 + 2.6 * vnoise(x / 260, z / 260, 206)) * (p < back ? 1 - 0.5 * big : 0.12) * (q < 0.7 ? Math.sin((q / 0.7) * 1.5708) ** 1.3 : 1 - (q - 0.7) / 0.3);
  round(x, z, 1100, 211, 0.92, 3, (dx, dz, d, dice) => {
    h = Math.max(h, horn(dx, dz, d, 66 + 50 * dice(0), 380 + 140 * dice(1), 3 + Math.floor(2 * dice(2)), 6.28 * dice(3), 0.56, 0.9 - 1.8 * dice(4)));
  });
  oasis(x, z);
  if (OASIS.d < 3.4) {
    // (a bowl: water, a bank, and up to the dunes round it)
    const k = OASIS.d,
      bowl = OASIS.level + (k < 1 ? -2.2 * (1 - k * k) : 1.5 * smooth(1, 1.5, k) + 1.2 * smooth(1.5, 2.4, k));
    if (k < 1.06) S.level = OASIS.level;
    return bowl + (base + h - bowl) * smooth(1.7, 3.4, k);
  }
  return base + h;
};
/** Red rock: a level floor, and on it blocks and pillars as high as houses are long, straight-sided over a skirt of rubble. */
const towers: Shape = (x, z, base) => {
  let h = 5 * (fbm(x / 210, z / 210, 221, 2) - 0.5);
  const block = (d: number, r: number, H: number, skirt: number, frayed: number) => {
    const e = d - r - frayed,
      foot = H * skirt;
    // (a step part of the way up, where a softer bed has gone back)
    if (e < 0) return e > -9 ? H * 0.74 + (H * 0.26) * smooth(-7, -9, e) : H + 1.6 * (vnoise(x / 22, z / 22, 224) - 0.5);
    if (e < 4) return foot + (H * 0.74 - foot) * (1 - smooth(0, 4, e));
    return foot * Math.max(0, 1 - (e - 4) / (foot * 1.7)) ** 1.35;
  };
  round(x, z, 720, 222, 0.7, 3, (dx, dz, d, dice) => {
    const r = 34 + 120 * dice(0) ** 1.6,
      H = 62 + 84 * dice(1);
    if (d > r * 1.6 + H) return;
    const a = 1 + 0.9 * dice(2),
      t = 6.28 * dice(3),
      ex = (dx * Math.cos(t) + dz * Math.sin(t)) / a,
      ez = -dx * Math.sin(t) + dz * Math.cos(t);
    h = Math.max(h, block(Math.hypot(ex, ez), r / Math.sqrt(a), H, 0.36, 0.55 * r * (vnoise(x / (r * 0.7), z / (r * 0.7), 223) - 0.5) + 9 * (vnoise(x / 13, z / 13, 225) - 0.5)));
  });
  round(x, z, 330, 231, 0.26, 2, (_dx, _dz, d, dice) => {
    const r = 7 + 12 * dice(0),
      H = 34 + 58 * dice(1);
    if (d < r + H) h = Math.max(h, block(d, r, H, 0.3, 5 * (vnoise(x / 8, z / 8, 232) - 0.5)));
  });
  return base + h;
};
/** Mirror flats: level to a hand's breadth, a film of water over most of it. */
const mirror: Shape = (x, z, base) => {
  const f = 0.62 * vnoise(x / 330, z / 330, 241) + 0.27 * vnoise(x / 97, z / 97, 242) + 0.11 * vnoise(x / 23, z / 23, 243);
  S.level = base;
  S.glass = true;
  // (a film one walks through; its shores no flatter than a hand's breadth in a few steps: flatter ones a grid of cells cannot draw)
  return base + Math.max(-0.14, Math.min(0.24, (f - 0.61) * 15));
};
/** Golden plains: a wide floor with hardly a swell, and heaps of round granite on it as large as houses. */
const plains: Shape = (x, z, base) => {
  let h = 9 * (fbm(x / 640, z / 640, 251, 2) - 0.5);
  round(x, z, 380, 252, 0.62, 2, (dx, dz, d, dice) => {
    if (d > 90) return;
    const many = 7 + Math.floor(9 * dice(0)),
      R = 6 + 7 * dice(1),
      rough = 1 + 0.5 * (vnoise(x / 6.5, z / 6.5, 253) - 0.5) + 0.3 * (vnoise(x / 2.6, z / 2.6, 254) - 0.5);
    let top = 0;
    for (let k = 0; k < many; k++) {
      const a = 2.4 * k + 6.28 * dice(2),
        o = k ? R * (0.5 + 0.5 * Math.sqrt(k)) : 0,
        r = R * (k ? 0.45 + 0.6 * dice(5 + k) : 1.15),
        lie = 1.57 * dice(20 + k),
        ex = dx - Math.cos(a) * o,
        ez = dz - Math.sin(a) * o * 0.75,
        // (blocks with their corners worn off, not balls; the middle ones lie on top of others)
        e = (Math.abs(ex * Math.cos(lie) + ez * Math.sin(lie)) ** 2.7 + Math.abs(-ex * Math.sin(lie) + ez * Math.cos(lie)) ** 2.7) ** 0.3704;
      if (e < r) top = Math.max(top, ((1 - (e / r) ** 3.2) ** 0.45 * r * (0.75 + 0.5 * dice(30 + k)) + (k < 4 ? R * (0.9 - 0.2 * k) * smooth(1, 0.7, e / r) : 0)) * rough);
    }
    h = Math.max(h, top);
  });
  return base + h;
};
/** Jungle towers: walls of limestone with green on their heads, straight up out of a level floor with still water in it. */
const karst: Shape = (x, z, base) => {
  const f = 0.6 * vnoise(x / 240, z / 240, 261) + 0.4 * vnoise(x / 74, z / 74, 262);
  let h = 1.2 + 7 * (f - 0.42);
  if (h < 0) h = Math.max(-2.2, h * 2.2);
  round(x, z, 330, 263, 0.78, 2, (dx, dz, d, dice) => {
    const r = 34 + 46 * dice(0),
      H = 80 + 170 * dice(1) ** 1.2;
    if (d > r * 1.5 + 26) return;
    const e = d + 0.62 * r * (vnoise(x / (r * 0.8), z / (r * 0.8), 264) - 0.5) + 7 * (vnoise(x / 12, z / 12, 265) - 0.5),
      q = e / r;
    if (q < 1) h = Math.max(h, H * (1 - Math.max(0, q) ** 3.4) ** 0.62 * (0.9 + 0.2 * vnoise(x / 30, z / 30, 266)));
    if (e < r + 26) h = Math.max(h, 8 * smooth(r + 26, r - 4, e));
  });
  S.level = base;
  return base + h;
};
/** The lesser of two, but rounded where they are alike: a cross bank meets the rim in a curve. */
const least = (a: number, b: number) => { const d = Math.abs(a - b), low = a < b ? a : b; if (d >= 0.8) return low; const k = 1 - d / 0.8; return low - 0.2 * k * k; };
/** What `terraces` last said of a place: which step, how far in from its outer edge (m), how deep that step is, how much of it is level, how far off the middle of a cross bank is; and the height it gave. */
const STOOD = { i: NaN, e: 0, m: 0, flat: 0, c: 0, y: 0, crown: 0, wet: false };
/** How much higher or lower the ground really is at the place that was last asked for than the land's points can tell (m): the rim one walks on, the slope down into the water, the shore at the foot of the bank. The concept session's `field`
 * (scenes/rice-edge.ts), word for word. */
export function fieldFine(): number {
  const { i, e, m, flat, c, y, crown, wet } = STOOD;
  if (i !== i || !wet || e >= flat) return 0;
  const E = edgeOf(flat),
    down = (q: number) => (q <= 0 ? 0 : q < E.dry ? -STEP.over * smooth(-0.35 * E.dry, E.dry, q) * (q / E.dry) ** 0.5 : -STEP.over - E.deep * smooth(0, 1, Math.min(1, (q - E.dry) / E.wade)) ** 0.9),
    a = down(e - E.crest), b = (-STEP.over - E.deep) * (1 - smooth(flat - E.inner, flat, e)), h = Math.max(a, b, down(c - 0.28)) + (e < E.crest ? 0.05 * Math.sin((Math.PI * e) / E.crest) : 0);
  void m;
  return STEP.high * i + h + crown - y;
}
/** Rice terraces: hills cut into steps, each a field: water that shows the sky, or young rice. A step ends where the hill under it reaches a whole number of steps, along a line of equal height: so it is known how far off
 * that is from anywhere, and with it where the water ends, on a line, not at the land's points 2 m apart. (It hung over the brink in the air, and later it lay in teeth: the owner, 2026-12-24 and 25.) A field lies level,
 * and the land itself is drawn as its water (ground.ts, `poolAt`): there is no other surface that could hang over or show through. The measures: wade.ts, `edgeOf`. */
const terraces: Shape = (x, z, base) => cutInto(x, z, base);
/** The day's road through the rice (land.ts, `dams`): its pieces from point to point, x, z, x, z, by squares of 16 m; `at`: which of them lie in a square of the box round it all (0: none). */
const DAM = { half: 1.12, over: 0.1, reach: 15, square: 16, ramp: 13 }, dams = { u: 0, v: 0, w: 0, h: 0, at: new Uint16Array(0), of: [[]] as number[][] };
function layDams(all: [number, number][][] = []) {
  const q = DAM.square, far = DAM.reach, low = (k: 0 | 1) => Math.floor((Math.min(...all.flatMap((w) => w.map((p) => p[k]))) - far) / q), high = (k: 0 | 1) => Math.floor((Math.max(...all.flatMap((w) => w.map((p) => p[k]))) + far) / q) + 1;
  Object.assign(dams, all.length ? { u: low(0), v: low(1), w: high(0) - low(0), h: high(1) - low(1) } : { w: 0, h: 0 }, { of: [[]] });
  dams.at = new Uint16Array(dams.w * dams.h);
  for (const w of all) for (let k = 1; k < w.length; k++) {
    const [ax, az] = w[k - 1], [bx, bz] = w[k];
    for (let u = Math.floor((Math.min(ax, bx) - far) / q); u <= (Math.max(ax, bx) + far) / q; u++) for (let v = Math.floor((Math.min(az, bz) - far) / q); v <= (Math.max(az, bz) + far) / q; v++) { const o = (v - dams.v) * dams.w + u - dams.u; if (!dams.at[o]) dams.at[o] = dams.of.push([]) - 1; dams.of[dams.at[o]].push(ax, az, bx, bz); }
  }
}
/** How far off the road a place lies (m), if that goes through the rice; `reach` at most. */
function offRoad(x: number, z: number) {
  const u = Math.floor(x / DAM.square) - dams.u, v = Math.floor(z / DAM.square) - dams.v, o = u >= 0 && v >= 0 && u < dams.w && v < dams.h ? dams.at[v * dams.w + u] : 0;
  if (!o) return DAM.reach;
  const l = dams.of[o];
  let d = DAM.reach * DAM.reach;
  for (let k = 0; k < l.length; k += 4) { const ax = l[k], az = l[k + 1], ux = l[k + 2] - ax, uz = l[k + 3] - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1))), px = x - ax - t * ux, pz = z - az - t * uz; d = Math.min(d, px * px + pz * pz); }
  return Math.sqrt(d);
}
/** The rice's hill as it was before anybody cut steps into it. */
const hill = (x: number, z: number) => 300 * (fbm(x / 640, z / 640, 271, 2) - 0.5) + 26 * (fbm(x / 170, z / 170, 272, 2) - 0.5);
/** Noise as `vnoise` gives it, at three places, times `f`, on to what is in HILL: mostly all three lie in one square of it, whose corners are then asked for once. */
const HILL = new Float64Array(3), BASE = new Float64Array(3), ROUND = 2;
function noise3(x: number, z: number, x1: number, z1: number, s: number, f: number) {
  const ix = Math.floor(x), iz = Math.floor(z), a = hash2(ix, iz, s), b = hash2(ix + 1, iz, s), c = hash2(ix, iz + 1, s), d = hash2(ix + 1, iz + 1, s), fx = x - ix, fz = z - iz, gx = x1 - ix, gz = z1 - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  HILL[0] += f * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v);
  if (gx < 1) { const w = gx * gx * (3 - 2 * gx); HILL[1] += f * (a + (b - a) * w + (c - a) * v + (a - b - c + d) * w * v); } else HILL[1] += f * vnoise(x1, z, s);
  if (gz < 1) { const w = gz * gz * (3 - 2 * gz); HILL[2] += f * (a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w); } else HILL[2] += f * vnoise(x, z1, s);
}
/** `hill` at a place, two metres on along x, and along z, into HILL (to the bit). */
function hillRound(x: number, z: number) {
  const X = x + ROUND, Z = z + ROUND;
  (HILL[0] = HILL[1] = HILL[2] = 0), noise3(x / 640, z / 640, X / 640, Z / 640, 271, 0.5), noise3((x / 640) * 2.03, (z / 640) * 2.03, (X / 640) * 2.03, (Z / 640) * 2.03, 288, 0.25);
  const a = HILL[0], b = HILL[1], c = HILL[2];
  (HILL[0] = HILL[1] = HILL[2] = 0), noise3(x / 170, z / 170, X / 170, Z / 170, 272, 0.5), noise3((x / 170) * 2.03, (z / 170) * 2.03, (X / 170) * 2.03, (Z / 170) * 2.03, 289, 0.25);
  HILL[0] = 300 * (a / 0.75 - 0.5) + 26 * (HILL[0] / 0.75 - 0.5), HILL[1] = 300 * (b / 0.75 - 0.5) + 26 * (HILL[1] / 0.75 - 0.5), HILL[2] = 300 * (c / 0.75 - 0.5) + 26 * (HILL[2] / 0.75 - 0.5);
}
/** Every so often a field ends, along its step: so far (m) from where this falls to 0. */
const ends1 = (x: number, z: number, i: number) => 0.79 - vnoise(x / 118, z / 118, 280 + (i % 7));
function holds(x: number, z: number, i: number, dry: number) {
  const v = ends1(x, z, i);
  return (Math.abs(v) > 0.08 ? (v > 0 ? 9 : -9) : v / Math.max(0.002, hypot2(ends1(x + 2, z, i) - v, ends1(x, z + 2, i) - v) / 2)) - 0.28 - dry;
}
/** `whole`: the height of all of it (above the sea) at any place near by, where it is not this hill alone: at the country's border. */
const cutInto = (x: number, z: number, base: number, whole?: (x: number, z: number) => number) => {
  STOOD.i = NaN;
  if (whole) (HILL[0] = whole(x, z) - base), (HILL[1] = whole(x + ROUND, z) - base), (HILL[2] = whole(x, z + ROUND) - base);
  else hillRound(x, z);
  const s = STEP.high,
    h = HILL[0],
    t = (base + h) / s,
    i = Math.floor(t),
    // how steep the hill is, by its own height and by what lies under it; so many metres to a whole step, and so many of those we are in from its outer edge
    hilly = alongside && !whole ? (baseRound(x, z, ROUND, BASE), true) : false,
    m = Math.min(60, s / Math.max(0.02, hypot2(HILL[1] - h + (hilly ? BASE[1] - BASE[0] : 0), HILL[2] - h + (hilly ? BASE[2] - BASE[0] : 0)) / 2)),
    e = (t - i) * m,
    // (the road goes up to the next step by a ramp of earth, not over its bank: that is as steep as a roof)
    road = offRoad(x, z),
    bank = bankOf(m),
    flat = m - bank - Math.max(0, Math.min(0.8 * m, DAM.ramp) - bank) * smooth(9, DAM.half, road),
    E = edgeOf(flat),
    own = holds(x, z, i, E.dry),
    // (and every field ends along the road, which lies on a bank of its own: broader where it comes near another edge, or a thread of water was left between the two)
    cross = road < DAM.reach ? least(least(e - E.crest - E.dry, m - bank - 0.4 * E.inner - e), own) : 0,
    dam = road < DAM.reach ? road - DAM.half - 0.28 - E.dry - 1.25 * Math.max(0, 1 - Math.abs(cross - road + DAM.half + 0.28 + E.dry) / 5) ** 2 : 1e9,
    // (the shore at the foot of the bank comes up out of the water after this share of itself)
    foot = flat - 0.4 * E.inner;
  // (and a step whose level part is less than two metres wide holds none)
  if (flat >= 2) S.shore = least(least(least(e - E.crest - E.dry, foot - e), own), dam);
  if (flat >= 2 && m - e < 5) S.shore = Math.max(S.shore, least(least(e - m - E.crest - E.dry, holds(x, z, i + 1, E.dry)), road < DAM.reach ? road - DAM.half - 0.28 - E.dry : 1e9));
  if (S.shore > -0.3 && e < flat) (S.level = s * i - STEP.over), (S.glass = true);
  const u = (e - flat) / (m - flat);
  // (a dry field lies as high as the rim, and the middle of the road a little higher)
  const crown = flat >= 2 && e < flat ? DAM.over * smooth(1.3, 0.2, road) * smooth(0, 1.5, e) * smooth(flat, flat - 1.5, e) : 0,
    y = s * i + crown + (e >= flat ? s * (0.12 * u + 0.88 * smooth(0, 1, u)) : (-STEP.over - 0.02) * smooth(-2.5, -0.3, S.shore));
  (STOOD.i = i), (STOOD.e = e), (STOOD.m = m), (STOOD.flat = flat), (STOOD.c = Math.min(own, dam) + 0.28 + E.dry), (STOOD.y = y), (STOOD.crown = crown), (STOOD.wet = flat >= 2 && own > -9);
  return y;
};
/** Fire land: black sand, cones with their heads blown off, and rivers of lava between. */
const fire: Shape = (x, z, base) => {
  let h = 16 * (fbm(x / 330, z / 330, 291, 3) - 0.5),
    cone = 0,
    runs = false;
  round(x, z, 1500, 292, 0.95, 4, (dx, dz, d, dice) => {
    const R = 500 + 280 * dice(0),
      H = 210 + 160 * dice(1);
    if (d > R) return;
    const a = Math.atan2(dz, dx),
      gully = (Math.abs(fbm(a * 5.1 + 40 * dice(2), d / 420, 293, 2) - 0.5) - 0.16) * 60 * smooth(0, 0.35, d / R) * smooth(1, 0.5, d / R),
      y = H * (1 - d / R) ** 1.75 + gully,
      rim = R * 0.085;
    const top = d < rim ? Math.min(y, H * (1 - 0.085) ** 1.75 - 46 * (1 - (d / rim) ** 2)) : y;
    if (top <= cone) return;
    cone = top;
    // (one or two rivers run down it from its mouth)
    runs = S.hot = false;
    for (let k = 0; k < 2; k++) {
      const off = Math.atan2(Math.sin(a - 6.28 * dice(5 + k)), Math.cos(a - 6.28 * dice(5 + k))) + 0.7 * (vnoise(d / 130, 7.7 * dice(6 + k), 294) - 0.5) * smooth(0, 0.3, d / R),
        wide = 5 + 9 * vnoise(d / 60, 3.1 * dice(7 + k), 295) * smooth(0.1, 0.5, d / R);
      if (d < rim * 0.8 || d > R * 0.96) continue;
      if (Math.abs(off) * d < wide) runs = true;
      if (Math.abs(off) * d < wide + 20) S.hot = true;
    }
  });
  round(x, z, 610, 296, 0.45, 2, (dx, dz, d, dice) => {
    const R = 70 + 70 * dice(0),
      H = 22 + 40 * dice(1);
    // (none on the way itself: it went straight over one, 60 m up a slope of 1.6 and down again, 29 December 2026, 26.16 km)
    if (d < R && offWay(x - dx, z - dz) > R + 45) cone = Math.max(cone, d < R * 0.2 ? H * 0.62 - H * 0.3 * (1 - (d / (R * 0.2)) ** 2) : H * (1 - (d - R * 0.2) / (R * 0.8)) ** 1.25 * 0.94);
  });
  h += cone;
  if (runs) {
    S.level = base + h - 0.6;
    S.lava = true;
    return base + h - 2.4;
  }
  // the rivers: where a slow noise passes through its middle, on what lies low; they come and go
  const g = fbm(x / 700, z / 700, 297, 3) - 0.5,
    wide = 0.024 * smooth(0.3, 0.5, vnoise(x / 520, z / 520, 298)) * (1 - smooth(8, 60, cone));
  if (wide > 0.001 && Math.abs(g) < wide * 1.9 + 0.03) S.hot = true;
  if (wide > 0.001 && Math.abs(g) < wide * 1.9) {
    const e = Math.abs(g) / wide,
      y = base + h;
    // (a bank of clinker on both sides)
    h += e < 1 ? -2.6 * (1 - e ** 3) : 1.5 * smooth(1.9, 1.2, e);
    if (e < 1) (S.level = y - 1.1), (S.lava = true);
    S.hot = true;
  }
  return base + h;
};
/** The day's way through the ice and the fire land (world metres), and how far the middle of a block or a cone lies from it: one right by it stood before the camera like a wall. */
let icyWay: [number, number][] = [];
const fromWay = new Map<number, number>();
function offWay(cx: number, cz: number) {
  const key = Math.round(cx) * 131072 + Math.round(cz);
  let d = fromWay.get(key);
  if (d === undefined) {
    if (fromWay.size > 4000) fromWay.clear();
    d = 1e9;
    for (const [a, b] of icyWay) d = Math.min(d, Math.hypot(cx - a, cz - b));
    fromWay.set(key, d);
  }
  return d;
}
/** Blue ice: a frozen sea with ridges where its floes have pushed together, and great broken blocks and tables of ice standing in it. */
const ice: Shape = (x, z, base) => {
  let h = 1.6 * (fbm(x / 60, z / 60, 301, 2) - 0.5);
  const push = Math.abs(fbm(x / 210, z / 210, 302, 2) - 0.5);
  h += 3.4 * Math.max(0, 1 - push * 26) * smooth(0.4, 0.62, vnoise(x / 130, z / 130, 303)) * (0.4 + 1.1 * vnoise(x / 6, z / 6, 304));
  round(x, z, 430, 305, 0.66, 2, (dx, dz, d, dice) => {
    const r = 16 + 74 * dice(0) ** 1.5,
      H = 12 + 44 * dice(1);
    if (d > r * 1.7 || offWay(x - dx, z - dz) < r + 45) return;
    // (broken along straight lines: a many-sided thing, its top leaning)
    let e = -1e9;
    for (let k = 0; k < 6; k++) {
      const a = 1.05 * k + 0.9 * dice(3 + k);
      e = Math.max(e, dx * Math.cos(a) + dz * Math.sin(a) - r * (0.62 + 0.5 * dice(10 + k)));
    }
    e += 13 * (vnoise(x / 23, z / 23, 306) - 0.5) + 5 * (vnoise(x / 7, z / 7, 310) - 0.5);
    if (e > 7) return;
    const lean = (0.1 + 0.4 * dice(20)) * (dx * Math.cos(6.28 * dice(2)) + dz * Math.sin(6.28 * dice(2))),
      split = Math.max(0, 1 - Math.abs(vnoise(x / 34, z / 34, 307) - 0.5) * 22) * 9;
    h = Math.max(h, (Math.max(4, H + lean) - split - 5 * Math.floor(2.4 * vnoise(x / 27, z / 27, 315))) * smooth(7, -1.5, e));
  });
  // open water between floes, here and there
  const lead = Math.abs(fbm(x / 310, z / 310, 308, 2) - 0.5);
  if (h < 1.6 && lead < 0.02 && vnoise(x / 240, z / 240, 309) > 0.56) {
    S.level = base - 0.9;
    return base - 0.9 - 2 * smooth(0.02, 0.01, lead) + 0.6 * smooth(0.012, 0.02, lead);
  }
  return base + h;
};
/** Flower hills: soft round ones, one behind the other. */
const hills: Shape = (x, z, base) => base + 92 * (fbm(x / 390, z / 390, 311, 2) - 0.5) + 60 * (vnoise(x / 1150, z / 1150, 312) - 0.5);
/** A wood of giants stands on uneven ground: humps where they fell, hollows with ferns. */
const woods: Shape = (x, z, base) => base + 30 * (fbm(x / 260, z / 260, 321, 2) - 0.5) + 3.4 * (fbm(x / 26, z / 26, 322, 2) - 0.5);
/** Lakes with islands, and round hills between them. */
const lakes: Shape = (x, z, base) => {
  const f = fbm(x / 520, z / 520, 331, 3) - 0.455;
  S.level = base;
  return base + (f < 0 ? Math.max(-5, f * 90) : 70 * f + 260 * f * f);
};
/** Peaks: horns of rock with ridges as sharp as a roof's, over snow. */
const peaks: Shape = (x, z, base) => {
  let h = 60 * (fbm(x / 520, z / 520, 341, 3) - 0.5);
  const bx = 150 * (fbm(x / 330, z / 330, 344, 3) - 0.5),
    bz = 150 * (fbm(x / 330, z / 330, 345, 3) - 0.5);
  round(x, z, 1150, 342, 0.95, 4, (dx0, dz0, d0, dice) => {
    const f = smooth(60, 300, d0),
      dx = dx0 + bx * f,
      dz = dz0 + bz * f,
      d = Math.hypot(dx, dz),
      y = horn(dx, dz, d, 300 + 280 * dice(0), 620 + 200 * dice(1), 3 + Math.floor(2 * dice(2)), 6.28 * dice(3), 1.02 + 0.3 * dice(4), 0.5 - dice(5));
    if (y > 0) h = Math.max(h, y + 34 * (Math.abs(fbm(x / 95, z / 95, 343, 3) - 0.5) * -2 + 0.5) * smooth(0, 160, y));
  });
  return base + h;
};
/** A place told by the way through a country: metres into it and metres to the way's right (less than 0: left). By the nearest point of the way, looked up by squares of 100 m. */
const EDGE = 850;
class Along {
  private P: [number, number][];
  private near: Int16Array;
  private box: [number, number, number, number];
  /** Its pieces, each: where it begins, how far it goes to the east and north, and the square of its length. */
  private legs: Float64Array;
  /** The place asked for last: several ask for the same one after another. */
  private lastX = NaN;
  private lastZ = NaN;
  s = 0;
  d = 0;
  /** What the shape is told: from its beginning to its end (0 to 5000) between the borders, where one country goes over into the next (`EDGE` m on either side): a fjord told for the last kilometre was lost in that. */
  in = (s: number) => ((s - EDGE) * this.told) / (this.long - 2 * EDGE);
  of = (s: number) => EDGE + (s * (this.long - 2 * EDGE)) / this.told;
  constructor(at: (s: number) => [number, number], readonly long: number, /** How many metres of it are told. */ private told = LONG) {
    const n = Math.max(2, Math.round(long / 20)),
      P = (this.P = Array.from({ length: n + 1 }, (_, i) => at((long * i) / n))),
      x0 = Math.min(...P.map((p) => p[0])) - 3600,
      z0 = Math.min(...P.map((p) => p[1])) - 3600,
      w = Math.ceil((Math.max(...P.map((p) => p[0])) + 3600 - x0) / 100),
      h = Math.ceil((Math.max(...P.map((p) => p[1])) + 3600 - z0) / 100);
    this.box = [x0, z0, w, h];
    this.legs = Float64Array.from({ length: n * 5 }, (_, q) => {
      const [a, b] = [P[Math.floor(q / 5)], P[Math.floor(q / 5) + 1]], vx = b[0] - a[0], vz = b[1] - a[1];
      return [a[0], a[1], vx, vz, vx * vx + vz * vz || 1][q % 5];
    });
    this.near = new Int16Array(w * h);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        let best = 1e18;
        for (let k = 0; k <= n; k += 2) {
          const d = (P[k][0] - x0 - i * 100 - 50) ** 2 + (P[k][1] - z0 - j * 100 - 50) ** 2;
          if (d < best) (best = d), (this.near[j * w + i] = k);
        }
      }
  }
  /** A place on it, and which way it goes there. */
  spot(s: number): [number, number, number, number] {
    const n = this.P.length - 1, t = Math.min(n - 1e-6, Math.max(0, (s * n) / this.long)), i = Math.floor(t), [a, b] = [this.P[i], this.P[i + 1]], [p, q] = [this.P[Math.max(0, i - 2)], this.P[Math.min(n, i + 3)]], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [a[0] + (b[0] - a[0]) * (t - i), a[1] + (b[1] - a[1]) * (t - i), (q[0] - p[0]) / l, (q[1] - p[1]) / l];
  }
  ask(x: number, z: number) {
    if (x === this.lastX && z === this.lastZ) return;
    (this.lastX = x), (this.lastZ = z);
    const [x0, z0, w, h] = this.box,
      L = this.legs,
      n = L.length / 5,
      c = this.near[Math.min(h - 1, Math.max(0, Math.floor((z - z0) / 100))) * w + Math.min(w - 1, Math.max(0, Math.floor((x - x0) / 100)))];
    let best = 1e18;
    for (let i = Math.max(1, c - 7); i <= Math.min(n, c + 8); i++) {
      const o = (i - 1) * 5,
        ax = L[o],
        az = L[o + 1],
        vx = L[o + 2],
        vz = L[o + 3],
        l2 = L[o + 4];
      let t = ((x - ax) * vx + (z - az) * vz) / l2;
      // (before its beginning and beyond its end it goes straight on)
      t = Math.max(i === 1 ? -200 : 0, Math.min(i === n ? 200 : 1, t));
      const dx = x - ax - vx * t,
        dz = z - az - vz * t,
        d2 = dx * dx + dz * dz;
      // (z is north: to the right of (vx, vz) lies (vz, -vx))
      if (d2 < best) (best = d2), (this.s = ((i - 1 + t) * this.long) / n), (this.d = Math.sqrt(d2) * (dx * vz - dz * vx < 0 ? -1 : 1));
    }
  }
}
/** Those of them that are not told for 5000 m. */
const TOLD: Record<string, number | undefined> = { "High pass": PASS_LONG, "Glowing caves": CAVE_LONG };
/** The countries laid along the way: their shapes, asked by where along it one is and how far beside it. */
export const BYWAY: Record<string, NewShape> = { "Sea cliffs": coast, "Great canyon": canyon, "Misty moor": moor, "Flooded forest": flood, "Floating islands": aloft, "High pass": pass, "Glowing caves": caves };
/** How high the sea stands by the cliffs, once it has been asked for (what is sand there goes by it). */
let SEA: number | undefined;
const seaAt = () => {
  if (SEA !== undefined) return SEA;
  const q = placed("Sea cliffs", 2300, 700), was = { ...G };
  SEA = q ? (ground(q.x, q.z), G.level) : -1e9;
  Object.assign(G, was);
  return SEA;
};
/** For the day as it lies: the way through each such country, by its number and 1, and on which side its sea or its gorge lies. */
const sideOf = (seed: number, region: number): 1 | -1 => (hash2(seed % 100000, region, 641) < 0.5 ? 1 : -1);
const ways = new Map<number, { way: Along; side: 1 | -1 }>();
const byway =
  (f: NewShape): Shape =>
  (x, z, base) => {
    const o = ways.get(mine);
    if (!o) return base;
    o.way.ask(x, z);
    const g = f({ x, z, base, s: o.way.in(o.way.s), d: o.way.d * o.side });
    S.level = g.level;
    return g.h;
  };
/** A place in a country laid along the way: metres into it, metres to its side; which way the way goes on there, which way that side lies, and whether that is the right (1) or the left. */
export interface Placed { x: number; z: number; on: [number, number]; out: [number, number]; side: 1 | -1 }
export function placed(name: string, s: number, d: number): Placed | undefined {
  const o = ways.get(AT[name] + 1);
  if (!o) return;
  const [x, z, dx, dz] = o.way.spot(o.way.of(s)), out: [number, number] = [dz * o.side, -dx * o.side];
  return { x: x + out[0] * d, z: z + out[1] * d, on: [dx, dz], out, side: o.side };
}
/** A place in the great canyon, told from the way toward the gorge (`u` metres), whichever side that lies on there (lands/canyon.ts). */
export function inCanyon(s: number, u: number): Placed | undefined {
  const hand = handAt(s), o = placed("Great canyon", s, u * hand);
  return o && (hand > 0 ? o : { ...o, out: [-o.out[0], -o.out[1]], side: -o.side as 1 | -1 });
}
/** The other way round: how far into such a country a place lies, and how far to its side. */
export function told(name: string, x: number, z: number): [s: number, d: number] | undefined {
  const o = ways.get(AT[name] + 1);
  if (!o) return;
  o.way.ask(x, z);
  return [o.way.in(o.way.s), o.way.d * o.side];
}
const COASTS = AT["Sea cliffs"],
  CANYONS = AT["Great canyon"];
const ALOFTS = AT["Floating islands"],
  PASSES = AT["High pass"],
  CAVES = AT["Glowing caves"];
/** To which side of the way the land falls away at a place on it (1: the right, -1: the left, 0: to none), in the countries laid along the way (newlands.ts, `openSide`). */
export function opensTo(x: number, z: number): 1 | -1 | 0 {
  for (const [id, o] of ways) {
    o.way.ask(x, z);
    if (Math.abs(o.way.d) > 60) continue;
    const s = openSide(REGIONS[id - 1].name, o.way.in(o.way.s));
    if (s) return (s * o.side) as 1 | -1;
  }
  return 0;
}
/** The countries the islands' fields are painted as, by name. */
const FIELD: Record<string, number> = Object.fromEntries(["Lavender hills", "Mustard hills", "Poppy hills", "Green hills", "High peaks"].map((n) => [n, id(n)]));
/** The floating islands, for whoever asks from on top of them (../vista/aloft.ts). Those on the way lie in its own measure, for their two ends are where the bridges want them; those one only sees keep their shape however the way bends. */
function islands(): Top[] {
  const o = ways.get(ALOFTS + 1);
  if (!o) return [];
  return ISLES.map((q, k) => {
    const p = placed("Floating islands", q.s, q.d)!;
    // (as high as the land has it at its middle, all of it: water lies level)
    ground(p.x, p.z);
    const base = S.level - ALOFT.water,
      { edge, from } = isleOutline(k),
      of = (x: number, z: number): [number, number] => {
        if (!q.way) return [(x - p.x) * p.on[0] + (z - p.z) * p.on[1], (x - p.x) * p.out[0] + (z - p.z) * p.out[1]];
        o.way.ask(x, z);
        return [o.way.in(o.way.s) - q.s, o.way.d * o.side];
      },
      to = ([u, v]: [number, number]): [number, number] => {
        if (!q.way) return [p.x + u * p.on[0] + v * p.out[0], p.z + u * p.on[1] + v * p.out[1]];
        const e = placed("Floating islands", q.s + u, v)!;
        return [e.x, e.z];
      },
      [mx, mz] = to(from);
    return new Top(mx, mz, IDS[ALOFTS][0], edge.map(to), function (x, z) {
      const [u, v] = of(x, z),
        r = this.rim(Math.atan2(this.z - z, x - this.x)),
        { h, level } = isleTop(k, q.s + u, q.d + v, x, z, this.inside(x, z), Math.hypot(x - this.x, z - this.z) / r);
      return { h: base + h, level: level > -1e8 ? base + level : -1e9 };
    }, !!q.way, p.on, q.kind, of, q.kind === "great" || q.kind === "gardens" ? (x, z) => { const [u, v] = of(x, z), n = isleLand(k, q.s + u, q.d + v, x, z); return n ? FIELD[n] : undefined; } : undefined);
  });
}
const FLOODED = AT["Flooded forest"] + 1;
/** How thick the flooded forest stands at a place (0 to 1; -1: it is not there, or this is not it): none within 10 m of the way, or one walks through crowns some 8 m to each side (a mark of the owner's, 2026-12-25). */
export function floodedAt(x: number, z: number) {
  const o = ways.get(FLOODED);
  if (!o) return -1;
  o.way.ask(x, z);
  const s = o.way.in(o.way.s);
  return s < -400 || s > LONG + 400 || Math.abs(o.way.d) > 2600 ? -1 : floodStands({ x, z, s, d: o.way.d * o.side }) * smooth(10.5 - 2 * floodOver(s), 15 - 4 * floodOver(s), Math.abs(o.way.d));
}
/** Whether half-grown trees may stand there. */
export function floodHalf(x: number, z: number) { const o = ways.get(FLOODED); if (!o) return true; o.way.ask(x, z); return floodYoung(o.way.in(o.way.s)); }
/** How high the great canyon's rim lies (m; far below everything where there is none): its rock is coloured in bands from there down (ground.ts). To be asked once the land is set. */
export function rimOf(route: Route | undefined, ground: (x: number, z: number) => number) {
  let from = 0;
  for (const p of route?.parts ?? []) {
    if (p.region === AT["Great canyon"]) return ground(...pointAt(route!.coarse, route!.coarseAt, route!.from + from + 0.12 * (p.to - from)));
    from = p.to;
  }
  return -1e5;
}
/** So high over the land's edge (m): the islands' points nearly reach it, the deepest dip into it. (`ALOFT.cloud`, -205, left half of the valley to be seen.) */
const CLOUD = -122;
/** The sea of cloud under the floating islands: its middle, how high it lies, and how far from the middle it thins out (m). It is there by place, not by hour. To be asked once the land is set. */
export function cloudUnder(ground: (x: number, z: number) => number) {
  const mid = placed("Floating islands", LONG / 2, 0),
    on = placed("Floating islands", 800, 0);
  return mid && on && { x: mid.x, z: mid.z, h: ground(on.x, on.z) - aloftWay(800) + CLOUD, from: 3200, to: 5200 };
}
const SHAPES: Shape[] = [];
for (const [n, f] of Object.entries<Shape>({ "Sand dunes": dunes, "Red rock towers": towers, "Mirror flats": mirror, "Golden plains": plains, "Jungle towers": karst, "Rice terraces": terraces, "Fire land": fire, "Blue ice": ice, "Flower hills": hills, "Giant forest": woods, "Red maple lakes": lakes, "High peaks": peaks, ...Object.fromEntries(Object.entries(BYWAY).map(([n, f]) => [n, byway(f)])) })) SHAPES[AT[n]] = f;

/** The dunes, by number and 1 (their water stands in oases). */
const DUNES = AT["Sand dunes"] + 1;
/** Which countries are level (by number and 1). */
const LEVEL = [false, ...REGIONS.map((r) => r.keep === "level")];
/** What `shapeOf` looks up by cell. It goes with the land to every worker, made once: each made its own, half a second here and more on a phone. */
interface Tables {
  /** The regions there are. */
  here: number[];
  /** How much of each there is at a cell (0 to 65535), softened over some 500 m: they grow into one another over a kilometre. */
  share: Uint16Array[];
  /** Which of them are anywhere near a cell (a bit each). */
  near: Uint32Array;
  /** How many cells inside its region a cell lies (0: at its border; 5: so many or more, where all of the shape is its own). */
  depth: Uint8Array;
  /** How high water stands in a level country: the same all over it, for water lies level (-1e9: no country of that kind, or too near its border). */
  water: Float32Array;
  /** Where lakes may be as deep as they like: well inside such a country, level all round. */
  bed: Uint8Array;
  /** The biome (and 1) of a cell all round which, as far as a border may wander, it is the same, well inside one country. */
  calm: Uint8Array;
}
/** How far round each cell (at most `most` cells, along rows, columns and between) all are as it is. */
function alike(a: Uint8Array, n: number, most: number) {
  const out = new Uint8Array(n * n);
  for (let k = 1; k <= most; k++)
    for (let y = k; y < n - k; y++)
      for (let c = y * n + k, end = y * n + n - k; c < end; c++) {
        // (all alike so far round, and each neighbour as well)
        if (out[c] !== k - 1) continue;
        const v = a[c],
          up = c - n,
          down = c + n,
          w = k - 1;
        if (a[c - 1] === v && a[c + 1] === v && a[up - 1] === v && a[up] === v && a[up + 1] === v && a[down - 1] === v && a[down] === v && a[down + 1] === v && out[c - 1] >= w && out[c + 1] >= w && out[up - 1] >= w && out[up] >= w && out[up + 1] >= w && out[down - 1] >= w && out[down] >= w && out[down + 1] >= w) out[c] = k;
      }
  return out;
}
/** Those of a land, made if it has none yet. (Called where the land is made or opened, so that they are in it when it is sent on.) */
export const withTables = (L: LandData & { tables?: Tables }, region: Uint8Array) => (L.tables ??= tables(L, region));
function tables(L: LandData, region: Uint8Array): Tables {
  const n = L.n,
    N = n * n,
    seen = new Uint8Array(256),
    here: number[] = [];
  for (let c = 0; c < N; c++) if (!seen[region[c]]) (seen[region[c]] = 1), region[c] > 0 && here.push(region[c]);
  // (a bit for each country: there were sixteen, and the seventeenth had no shape within four cells of its border, 2026-12-25)
  const near = new Uint32Array(N),
    row = new Uint8Array(N),
    share = here.map((r, bit) => {
      // (how many of the 25 cells round each are of it: along the rows, then down the columns; the outermost stand for what lies beyond them)
      const a = new Uint16Array(N),
        by = Uint16Array.from({ length: 26 }, (_, q) => Math.round((q / 25) * 65535)),
        in1 = (i: number) => (region[i] === r ? 1 : 0);
      for (let y = 0; y < n; y++) {
        const o = y * n;
        let s = 3 * in1(o) + in1(o + 1) + in1(o + 2);
        for (let x = 0; x < n; x++) {
          row[o + x] = s;
          s += in1(o + Math.min(n - 1, x + 3)) - in1(o + Math.max(0, x - 2));
        }
      }
      for (let x = 0; x < n; x++) {
        let s = 3 * row[x] + row[n + x] + row[2 * n + x];
        for (let y = 0; y < n; y++) {
          a[y * n + x] = by[s];
          s += row[Math.min(n - 1, y + 3) * n + x] - row[Math.max(0, y - 2) * n + x];
        }
      }
      const b = 1 << bit;
      for (let y = 0; y < n - 1; y++) for (let c = y * n, end = c + n - 1; c < end; c++) if (a[c] | a[c + 1] | a[c + n] | a[c + n + 1]) near[c] |= b;
      return a;
    }),
    same = alike(region, n, 7),
    biome = alike(L.biome, n, 3),
    depth = new Uint8Array(N),
    calm = new Uint8Array(N);
  for (let y = 6; y < n - 6; y++) for (let c = y * n + 6, end = y * n + n - 6; c < end; c++) if (region[c]) depth[c] = Math.min(5, same[c]);
  const water = new Float32Array(N).fill(-1e9);
  // (only where the land was really made level: by the sea it keeps its own heights, fifty metres up and down from cell to cell, and each of them was taken for a water's level)
  const round8 = [1, -1, n, -n, n + 1, n - 1, 1 - n, -n - 1],
    bed = new Uint8Array(N);
  for (let c = 0; c < N; c++) if (same[c] >= 1 && LEVEL[region[c]] && round8.every((d) => same[c + d] < 1 || Math.abs(L.h[c + d] - L.h[c]) < 0.05)) water[c] = L.h[c];
  for (let c = 0; c < N; c++) if (same[c] >= 2 && water[c] > -1e8 && round8.every((d) => water[c + d] > -1e8)) bed[c] = 1;
  // (four cells deep all round, as far as three cells off: seven)
  for (let y = 9; y < n - 9; y++) for (let c = y * n + 9, end = y * n + n - 9; c < end; c++) if (region[c] && same[c] >= 7 && biome[c] >= 3 && L.biome[c] < 255) calm[c] = L.biome[c] + 1;
  return { here, share, near, depth, calm, water, bed };
}
/** The land's shape for vista/land.ts. `region`: as `settle` gave it. */
export function shapeOf(L: LandData, region: Uint8Array): Shaper {
  alongside = true;
  lay++;
  springs = [];
  icyWay = [];
  layDams(L.dams);
  fromWay.clear();
  pools.clear();
  let begun = 0;
  ways.clear();
  SEA = undefined;
  // (the day's layout of a land that is made anew each day: which of its tries it was lies in the day's file)
  for (const [name, set] of Object.entries(LAID)) if (L.route?.parts.some((p) => REGIONS[p.region].name === name)) set(L.seed, L.scores?.[name]);
  for (const p of L.route?.parts ?? []) {
    if (BYWAY[REGIONS[p.region].name]) {
      const a = begun,
        r = L.route!;
      ways.set(p.region + 1, { way: new Along((s) => pointAt(r.coarse, r.coarseAt, r.from + a + s), p.to - a, TOLD[REGIONS[p.region].name]), side: sideOf(L.seed, p.region) });
    }
    if (p.region === AT["Blue ice"] || p.region === AT["Fire land"]) for (let s = begun - 200; s < p.to + 200; s += 20) icyWay.push(pointAt(L.route!.coarse, L.route!.coarseAt, L.route!.from + s));
    if (p.region === AT["Sand dunes"])
      for (const u of [0.36, 0.72]) {
        const s = L.route!.from + begun + (p.to - begun) * u,
          [x0, z0] = pointAt(L.route!.coarse, L.route!.coarseAt, s - 30),
          [x1, z1] = pointAt(L.route!.coarse, L.route!.coarseAt, s + 30),
          l = Math.hypot(x1 - x0, z1 - z0) || 1,
          side = u < 0.5 ? 95 : -95;
        springs.push([(x0 + x1) / 2 + ((z1 - z0) / l) * side, (z0 + z1) / 2 - ((x1 - x0) / l) * side]);
      }
    begun = p.to;
  }
  const n = L.n,
    { here, share, near, depth, calm, water, bed: deepIn } = withTables(L, region);
  /** What the shape says of the water goes by the base there; in a level country it goes by the country's own height instead. */
  const lies = (at: number, base: number) => void (S.level > -1e8 && LEVEL[mine] && (S.level = level(at) > -1e8 ? S.level - base + level(at) : -1e9));
  /** How high it stands in the country asked about, at a cell or right beside it: a lake may reach out of the last cell that knows it. */
  const level = (at: number) => {
    if (region[at] === mine && water[at] > -1e8) return water[at];
    if (at === asked && mine === by) return found;
    (asked = at), (by = mine), (found = -1e9);
    for (let k = 0; k < 8; k++) if (region[at + round[k]] === mine && water[at + round[k]] > -1e8) return (found = water[at + round[k]]);
    return found;
  };
  let asked = -1,
    by = 0,
    found = -1e9;
  const round = [1, -1, n, -n, n + 1, n - 1, 1 - n, -n - 1];
  /** How far (m) inside that part of a level country a place lies whose water's height is known (0: here it has to have ended; below: outside). The cells are square, and so were the lakes that ended with them, in a wall:
   * so it ends some way out of the last of them, where the ground rises, along a line that wanders; and where it falls instead, as to the sea, before the last of them ends. */
  const held = (at: number, x: number, z: number) => {
    if (deepIn[at] && region[at] === mine) return L.cell; // (all round it know)
    const top = level(at) + 0.3,
      knows = (q: number) => (region[q] === mine && water[q] > -1e8 ? 1 : L.h[q] > top ? 0 : -1);
    if (knows(at) > 0 && round.every((d) => knows(at + d) > 0)) return L.cell;
    const u = Math.min(n - 1.001, Math.max(0, x / L.cell - 0.5 + 0.44 * (vnoise(x / 90, z / 90, 351) - 0.5) + 0.2 * (vnoise(x / 27, z / 27, 352) - 0.5))),
      v = Math.min(n - 1.001, Math.max(0, n - z / L.cell - 0.5 + 0.44 * (vnoise(x / 90, z / 90, 353) - 0.5) + 0.2 * (vnoise(x / 27, z / 27, 354) - 0.5))),
      c = Math.floor(v) * n + Math.floor(u),
      a = u % 1,
      b = v % 1,
      [p, q, r, s] = [knows(c), knows(c + 1), knows(c + n), knows(c + n + 1)];
    // (beyond all of them: none of its business)
    return Math.max(p, q, r, s) < 1 ? -1e9 : L.cell * ((p * (1 - a) + q * a) * (1 - b) + (r * (1 - a) + s * a) * b - 0.15);
  };
  const cell = (x: number, z: number) => Math.min(n - 1, Math.max(0, Math.floor(n - z / L.cell))) * n + Math.min(n - 1, Math.max(0, Math.floor(x / L.cell)));
  // (asked for the same few middles again and again: remembered. The border wanders, so it is looked for where the biomes look for it)
  const known = new Map<number, number>();
  within = (x, z, cells) => {
    const key = Math.round(x * 2) * 524288 + Math.round(z * 2);
    let c = known.get(key);
    if (c === undefined) {
      if (known.size > 40000) known.clear();
      // (who asks may be in the middle of a point of its own: what it had in WANDER is put back. Without that `biomeAt` told the land of a place kilometres off, the first time a point by the dunes' border was asked for and never again)
      const [wx, wz] = WANDER;
      wander(x, z);
      const a = cell(x, z),
        b = cell(WANDER[0], WANDER[1]);
      (WANDER[0] = wx), (WANDER[1] = wz);
      known.set(key, (c = region[a] === region[b] ? region[a] * 8 + Math.min(depth[a], depth[b]) : 0));
    }
    return c >> 3 === mine && (c & 7) >= cells;
  };
  /** (Just inside the border the curve through the cells' heights dips below the level of all the rest, by a hand's breadth beside a low rim and by metres at the foot of a mountain: there the water ended in a wall,
   * and a herd in it stood in the sky for whoever came along below. So the ground there is no lower than the level. What lies much lower, a lake's bed, stays.
   * Out of the last cell that knows the level it goes on for half a cell, less and less: it stopped at the cell's edge, a ledge a metre high and straight as a ruler.) */
  const floor = (at: number, base: number, x: number, z: number) => {
    if (!LEVEL[mine]) return base;
    const top = level(at),
      d = top - base;
    if (top < -1e8 || d <= 0 || d > 9) return base;
    const up = d < 5 ? d : d - 2.25 * (d - 5);
    if (region[at] === mine && water[at] > -1e8) return base + up;
    const fx = (x / L.cell) % 1,
      fz = (n - z / L.cell) % 1;
    let far = 1;
    for (let r = -1; r <= 1; r++) for (let c = -1; c <= 1; c++) if (region[at + r * n + c] === mine && water[at + r * n + c] > -1e8) far = Math.min(far, Math.hypot(c < 0 ? fx : c > 0 ? 1 - fx : 0, r < 0 ? fz : r > 0 ? 1 - fz : 0));
    return base + up * smooth(0.5, 0, far);
  };
  /** And how far (m) from where a river ends it: outside of what its valley cuts into land as high as the water (that is done after this: land.ts), which is the wider the deeper it lies. And away from what lakes the world itself has (`still`). */
  const byRiver = (still: number, top: number) => {
    const { off, half, reach, level: low } = RIVER,
      wide = reach - 2 * half,
      by = off - reach + wide * Math.min(0.35, Math.sqrt(1.2 / Math.max(1, top - low))),
      quiet = off < reach ? smooth(half, reach, off) : 1;
    return Math.min(by, still < quiet * 0.999 ? 230 * (still / quiet - 0.93) : 1e9);
  };
  /** The ground `y` where water standing at `top` has to end, `inside` metres on. It has come up to the water by then, from both sides: the water ended in a wall, 3.5 m high and in a straight line at a maple lake of 20261227,
   * 4.9 m beside a river's valley, and an oasis was cut in two. A bank is made only where the ground would lie lower than that: any other shore stays where it is. */
  const ends = (y: number, top: number, inside: number, glassy: boolean, river = 1e9, h = 0) => {
    const t = Math.min(inside, river);
    out.level = t > 0 ? top : -1e9;
    out.lava = false;
    out.glass = glassy && t > 0;
    y = Math.max(y, top - (t > 0 ? 0.35 : river < inside ? -0.12 : -0.5) * t);
    // (between a lake and a river the land is as it is without either, and no lake's bed: that was a ditch four metres below both)
    return river < 0 ? Math.max(y, Math.min(h, top) + 0.5 * Math.min(0, inside)) : y;
  };
  /** How far inside a field's edge a place is where the land lies `off` metres higher or lower than its country has it (by a border, or by a river): two fingers' breadth, and the field has ended. */
  const fits = (shore: number, off: number) => (shore > -1e8 ? Math.min(shore, 9 - 450 * Math.abs(off)) : shore);
  /** Where in `here` the rice is (-1: there is none); and what was last reckoned of the land at its border as one: x, z, how high, how much of it (`all`). */
  const rice = here.indexOf(AT["Rice terraces"] + 1), mixed = new Float64Array(rice >= 0 ? 4 * 8192 : 0).fill(NaN);
  // How high the land lies at the rice's border before its steps are cut, all that have a share in it together, where `h` is its height without any of them. (What one place asks for its slope, two metres on, its neighbours in the grid ask for themselves: so it is remembered.)
  const mixedAt = (h: number) => (x: number, z: number) => {
    const o = (Math.imul((x * 4) | 0, 73856093) ^ Math.imul((z * 4) | 0, 19349663)) >>> 19;
    if (mixed[o * 4] !== x || mixed[o * 4 + 1] !== z) {
      wander(x, z);
      const u = Math.min(n - 1.001, Math.max(0, WANDER[0] / L.cell - 0.5)), v = Math.min(n - 1.001, Math.max(0, n - WANDER[1] / L.cell - 0.5)), iu = Math.floor(u), iv = Math.floor(v), fu = u - iu, fv = v - iv, c = iv * n + iu, at = cell(x, z), base = baseAt(x, z);
      let sum = 0, got = 0;
      for (let k = 0, m = near[c]; m; k++, m >>>= 1) {
        if (!(m & 1)) continue;
        const a = share[k], q = ((a[c] * (1 - fu) + a[c + 1] * fu) * (1 - fv) + (a[c + n] * (1 - fu) + a[c + n + 1] * fu) * fv) / 65535, w = smooth(0.12, 0.88, q);
        if (q < 0.004) continue;
        mine = here[k];
        const low = floor(at, base, x, z);
        (sum += w), (got += w * (k === rice ? low + hill(x, z) : SHAPES[mine - 1](x, z, low)));
      }
      (mixed[o * 4] = x), (mixed[o * 4 + 1] = z), (mixed[o * 4 + 2] = sum > 0 ? got / sum : 0), (mixed[o * 4 + 3] = sum > 0 ? Math.min(1, sum) : -1);
    }
    // (only how high they lie was asked for: a neighbour's water level left behind stood over the banks, ten metres up)
    (S.level = S.shore = -1e9), (S.lava = S.glass = S.hot = false);
    return mixed[o * 4 + 3] >= 0 ? h + (mixed[o * 4 + 2] - h) * mixed[o * 4 + 3] : h;
  };
  const out: Shaper = {
    level: -1e9,
    lava: false,
    glass: false,
    hot: false,
    shore: -1e9,
    at(x, z, base, h, still) {
      out.level = out.shore = S.shore = -1e9;
      out.lava = out.glass = out.hot = false;
      if (still <= 0) return h;
      const at = cell(x, z);
      if (depth[at] >= 5 && (!LEVEL[region[at]] || (deepIn[at] && deepIn[at + 1] && deepIn[at - 1] && deepIn[at + n] && deepIn[at - n] && deepIn[at + n + 1] && deepIn[at + n - 1] && deepIn[at - n + 1] && deepIn[at - n - 1]))) {
        mine = region[at];
        S.level = -1e9;
        S.lava = S.glass = S.hot = false;
        const low = floor(at, base, x, z),
          y = SHAPES[mine - 1](x, z, low);
        lies(at, low);
        out.hot = S.hot;
        if (LEVEL[mine] && S.level > -1e8 && (still < 1 || RIVER.off < RIVER.reach + 20)) return ends(h + (y - h) * still, S.level, L.cell, S.glass, byRiver(still, S.level), h);
        if (still >= 0.98) (out.level = S.level), (out.lava = S.lava), (out.glass = S.glass), (out.shore = fits(S.shore, (h - y) * (1 - still)));
        return still === 1 ? y : h + (y - h) * still;
      }
      // (its border wanders as the biomes' do, and with them: a mountain had the colours of the fields beside it)
      wander(x, z);
      const u = Math.min(n - 1.001, Math.max(0, WANDER[0] / L.cell - 0.5)),
        v = Math.min(n - 1.001, Math.max(0, n - WANDER[1] / L.cell - 0.5)),
        iu = Math.floor(u),
        iv = Math.floor(v),
        fu = u - iu,
        fv = v - iv,
        c = iv * n + iu;
      let m = near[c];
      if (!m) return h;
      // (inside the rice's border its steps are cut into that land, and nothing else is asked for)
      if (rice >= 0 && still === 1 && m & (1 << rice)) {
        let sum = 0, shared = 0;
        for (let k = 0, q = m; q; k++, q >>>= 1) {
          if (!(q & 1)) continue;
          const a = share[k], w = ((a[c] * (1 - fu) + a[c + 1] * fu) * (1 - fv) + (a[c + n] * (1 - fu) + a[c + n + 1] * fu) * fv) / 65535;
          if (w < 0.004) continue;
          const s = smooth(0.12, 0.88, w);
          (sum += s), k === rice && (shared = s);
        }
        const own = shared / sum;
        if (sum >= 0.85 && own >= 0.7 && (own < 0.9995 || sum < 0.9995)) {
          S.level = S.shore = -1e9;
          S.lava = S.glass = S.hot = false;
          const y = cutInto(x, z, 0, mixedAt(h));
          (out.level = S.level), (out.shore = S.shore), (out.glass = S.glass);
          return y;
        }
      }
      let sum = 0,
        got = 0,
        most = 0,
        lay1 = 0,
        // (the water that may have to end here: how high it stands, and how far inside we are, m, of where it has to have ended)
        stands = -1e9,
        inside = 0,
        glassy = false,
        // (and how high the ground would lie there without the neighbours, and how much of that it is to have)
        alone = -1e9,
        own = 0,
        whose = 0,
        shared = 0;
      for (let k = 0; m; k++, m >>>= 1) {
        if (!(m & 1)) continue;
        const a = share[k];
        let w = ((a[c] * (1 - fu) + a[c + 1] * fu) * (1 - fv) + (a[c + n] * (1 - fu) + a[c + n + 1] * fu) * fv) / 65535;
        if (w < 0.004) continue;
        // (in a level country a lake's bed comes up toward the border till it is as high as the shore: water ended there in the middle of a lake, in a wall)
        // (by the cells two deep in it and level all round, softened between their middles: so it is all the way up in every cell at the border, be it only one of another country)
        const in2 = (q: number) => (region[q] === here[k] ? deepIn[q] : 0),
          // (but the way up to the pass begins 128 m under its country's level: taken for a lake's bed it was held up for 700 m and then fell down a wall, people and all: the owner, 2026-12-26)
          deepens = LEVEL[here[k]] && here[k] - 1 !== PASSES ? (in2(c) * (1 - fu) + in2(c + 1) * fu) * (1 - fv) + (in2(c + n) * (1 - fu) + in2(c + n + 1) * fu) * fv : 1,
          bed = smooth(0, 1, deepens);
        // (each keeps to itself: what lies between two is narrow)
        w = smooth(0.12, 0.88, w);
        S.level = -1e9;
        S.lava = S.glass = S.hot = false;
        S.shore = -1e9;
        mine = here[k];
        const low = floor(at, base, x, z),
          deep = SHAPES[mine - 1](x, z, low),
          y = deep < low ? low - (low - deep) * bed : deep;
        lies(at, low);
        if (S.level > -1e8 && w > 0.7 && (LEVEL[mine] || mine === DUNES)) {
          stands = S.level;
          whose = mine;
          glassy = S.glass;
          // (by the border, of whose share a hundredth is some ten metres; by the lake's bed; by the cells. An oasis may lie nearer to the border than a lake: it is a bowl, with a bank all round)
          inside = LEVEL[mine] ? Math.min(1200 * (w - 0.985), L.cell * deepens, held(at, x, z)) : 600 * (w - 0.8);
          if (LEVEL[mine]) (alone = Math.min(y, stands)), (own = smooth(0.955, 0.99, w));
        }
        sum += w;
        got += w * y;
        if (k === rice) shared = w;
        if (S.hot && w > 0.3) out.hot = true;
        // water only well inside its own country, or it would stand on a slope
        if (w > most && w > 0.97 && S.level > -1e8) (out.level = S.level), (out.lava = S.lava), (out.glass = S.glass);
        if (w > most && w > 0.97 && still >= 0.98) (out.shore = S.shore), (lay1 = y);
        most = Math.max(most, w);
      }
      if (sum < 1e-4) return h;
      const w = Math.min(1, sum) * still;
      let y = h + (got / sum - h) * w;
      // (the rice's steps are cut into the hill as it is there with its neighbour's share in it, and so lie level: tilted along with it they held no water, or it hung out over the fields below: the owner's first mark, 2026-12-24)
      const own1 = shared / sum, k = rice >= 0 && still === 1 && shared > 0 ? smooth(0.6, 0.85, sum) * smooth(0.45, 0.7, own1) : 0;
      if (k > 0) {
        const all = mixedAt(h);
        if (k > 0 && (own1 < 0.9995 || sum < 0.9995)) {
          S.level = S.shore = -1e9;
          S.lava = S.glass = false;
          y += (cutInto(x, z, 0, all) - y) * k;
          (out.level = k === 1 ? S.level : -1e9), (out.shore = k === 1 ? S.shore : -1e9), (out.lava = false), (out.glass = k === 1 && S.glass);
          return y;
        }
      }
      // (a neighbour's last hundredth, when it lies eighty metres lower, drew the ground a metre below the water)
      if (alone > y) y += (alone - y) * own * smooth(0.8, 1, still);
      if (stands > -1e8 && (LEVEL[whose] || still >= 0.98)) return LEVEL[whose] ? ends(y, stands, inside, glassy, byRiver(still, stands), h) : ends(y, stands, inside, glassy);
      // (and none where a river or a lake has its own)
      if (still < 0.98) out.level = -1e9;
      if (out.shore > -1e8) out.shore = fits(out.shore, y - lay1);
      return y;
    },
    whole: (x, z) => depth[cell(x, z)] >= 5,
    tops: islands,
    sure(x, z) {
      const c = cell(x, z),
        b = calm[c] - 1;
      // (by the sea: sand under the cliffs and where the tide goes out; and where the fjord begins, its own dark stone and green)
      if (region[c] - 1 === COASTS && depth[c] >= 2) {
        const o = ways.get(region[c]);
        if (o) {
          o.way.ask(x, z);
          const s = o.way.in(o.way.s), d = o.way.d * o.side, f = fjordAt(s);
          // (the wall across the water, too)
          if (f > COAST.from - 260 && d > coastEdge(s) + 110) return IDS[COASTS][2];
          if (shoreAt(s, d)) return IDS[AT["Sea cliffs"]][1];
          if (f + 160 * (vnoise(x / 130, z / 130, 645) - 0.5) + 0.35 * Math.max(0, -d) > COAST.from - 130) return IDS[AT["Sea cliffs"]][2];
        }
      }
      // (the meadows at the flooded forest's two ends)
      if (region[c] === FLOODED && depth[c] >= 1) {
        const o = ways.get(region[c]);
        if (o && (o.way.ask(x, z), floodIn(o.way.in(o.way.s)) + 120 * (vnoise(x / 70, z / 70, 593) - 0.5) < 740)) return IDS[FLOODED - 1][1];
      }
      // (the gardens under the spring)
      if (region[c] - 1 === CANYONS && depth[c] >= 2) {
        const o = ways.get(region[c]);
        if (o && (o.way.ask(x, z), springGreen(o.way.in(o.way.s), o.way.d * o.side, x, z) > 0.42)) return IDS[CANYONS][1];
      }
      // (the wood in the valley under the floating islands, and what is on the cliff paths. What is on the islands they say themselves: `islands`)
      if (region[c] - 1 === ALOFTS && depth[c] >= 2) {
        const o = ways.get(region[c]);
        if (o) {
          o.way.ask(x, z);
          const s = o.way.in(o.way.s), d = o.way.d * o.side, side = s < 2376 ? d : -d;
          return IDS[ALOFTS][(side > 34 || (s > ALOFT.wall[1] && s < ALOFT.back[0])) && s > 560 && s < 4440 ? 1 : 0];
        }
      }
      // (within the caves)
      if (region[c] - 1 === CAVES && depth[c] >= 2) {
        const o = ways.get(region[c]);
        if (o) return o.way.ask(x, z), IDS[CAVES][caveOpen(o.way.in(o.way.s), o.way.d * o.side, caveIn(o.way.in(o.way.s), o.way.d * o.side), 1.2) && o.way.in(o.way.s) > CAVE.mouth + 7 && o.way.in(o.way.s) < CAVE.out - 7 ? 1 : 0];
      }
      // (snow on the pass's mountains, from so high up on; meadows below)
      if (region[c] - 1 === PASSES && depth[c] >= 2) {
        const o = ways.get(region[c]);
        if (o) {
          o.way.ask(x, z);
          const s = o.way.in(o.way.s), d = o.way.d * o.side;
          return IDS[PASSES][Math.abs(d) > 60 && passRock(s, d, x, z) > PASS.snow + 60 * (vnoise(x / 60, z / 60, 706) - 0.5) ? 1 : 0];
        }
      }
      if (b >= 0 && region[c] - 1 === AT["Sand dunes"]) {
        mine = region[c];
        oasis(x, z);
        if (OASIS.d < 1.9 + 0.5 * (vnoise(x / 11, z / 11, 216) - 0.5)) return IDS[AT["Sand dunes"]][1];
      }
      return b;
    },
    pick(x, z, coarse) {
      // Well inside a country there is nothing to choose. Nearer its border the next one comes in: single patches of it, then more, then islands of the first in it.
      const c = cell(WANDER[0], WANDER[1]);
      if (region[c] - 1 === AT["Sand dunes"] && depth[c] >= 1) {
        mine = region[c];
        oasis(x, z);
        if (OASIS.d < 1.9 + 0.5 * (vnoise(x / 11, z / 11, 216) - 0.5)) return IDS[AT["Sand dunes"]][1];
      }
      if (!region[c] || depth[c] >= 4) return -1;
      const u = Math.min(n - 1.001, Math.max(0, WANDER[0] / L.cell - 0.5)),
        v = Math.min(n - 1.001, Math.max(0, n - WANDER[1] / L.cell - 0.5)),
        iu = Math.floor(u),
        iv = Math.floor(v),
        fu = u - iu,
        fv = v - iv,
        q = iv * n + iu;
      let m = near[q],
        most = -1,
        best = 0,
        fields = 0,
        all = 0;
      for (let k = 0; m; k++, m >>>= 1) {
        if (!(m & 1)) continue;
        const a = share[k],
          w = ((a[q] * (1 - fu) + a[q + 1] * fu) * (1 - fv) + (a[q + n] * (1 - fu) + a[q + n + 1] * fu) * fv) / 65535;
        if (w < 0.03) continue;
        const s = 400 + 9 * here[k],
          t = w + Math.min(1, 5 * w) * (0.42 * (vnoise(x / 170, z / 170, s) - 0.5) + (coarse < 40 ? 0.3 * (vnoise(x / 58, z / 58, s + 1) - 0.5) : 0) + (coarse < 10 ? 0.2 * (vnoise(x / 19, z / 19, s + 2) - 0.5) + 0.1 * (vnoise(x / 6, z / 6, s + 3) - 0.5) : 0));
        if (t > most) (most = t), (best = here[k]);
        const p = smooth(0.12, 0.88, w);
        (all += p), here[k] === AT["Rice terraces"] + 1 && (fields = p);
      }
      // (where the rice's steps are cut, at its border too, there is rice: with a neighbour's patches in it their banks were bare rock)
      if (fields > 0.55 * all) best = AT["Rice terraces"] + 1;
      if (!best || best === region[c]) return -1;
      const l = IDS[best - 1];
      if (l.length === 1 || !REGIONS[best - 1].turn) return l[0];
      // (of the several of a country: the one that lies nearest)
      for (let r = 1; r < 6; r++)
        for (let b = -r; b <= r; b++)
          for (let a = -r; a <= r; a++) {
            const o = c + b * n + a;
            if (Math.max(Math.abs(a), Math.abs(b)) === r && region[o] === best) return L.biome[o];
          }
      return l[0];
    },
    kind(x, z, h, slope, b) {
      const r = OF[b] ?? -1;
      if (r < 0 || BIOMES[b].name === "Oasis") return -1;
      switch (REGIONS[r].name) {
        case "Sand dunes":
        case "Mirror flats":
          return KIND.SAND;
        case "Red rock towers":
          return slope > 0.8 ? KIND.ROCK : KIND.SAND;
        case "Fire land":
          return slope > 1 ? KIND.ROCK : KIND.SAND;
        case "Blue ice":
          return slope > 0.9 ? KIND.ROCK : KIND.SNOW;
        case "High peaks":
          // (on the great floating island's horn it holds where it is steeper too: that is a needle, and would have none)
          return slope > (tops().some((t) => t.inside(x, z) > 0) ? 2.1 : 0.92) + 0.3 * (vnoise(x / 40, z / 40, 351) - 0.5) ? KIND.ROCK : KIND.SNOW;
        case "Golden plains":
          return slope > 0.42 ? KIND.ROCK : -1;
        case "Jungle towers":
          return slope > 1.5 + 1.6 * vnoise(x / 26, z / 26, 352) ? KIND.ROCK : slope > 0.6 ? KIND.FOREST : -1;
        case "Rice terraces":
        case "Flower hills":
          return KIND.GRASS;
        case "Sea cliffs":
          return slope > 0.8 ? KIND.ROCK : h < seaAt() + 3 ? KIND.SAND : KIND.GRASS;
        case "Great canyon":
          // (sand, but for the gardens; their banks are green too, where they do not break off)
          return b === IDS[CANYONS][1] ? (slope > 1.1 ? KIND.ROCK : KIND.GRASS) : slope > 0.8 ? KIND.ROCK : KIND.SAND;
        case "Glowing caves":
          return b === IDS[CAVES][1] || slope > 0.85 ? KIND.ROCK : KIND.GRASS;
        case "High pass":
          return slope > 0.85 ? KIND.ROCK : b === IDS[PASSES][1] ? -1 : KIND.GRASS;
        case "Floating islands":
          return slope > 0.9 ? KIND.ROCK : KIND.GRASS;
        case "Misty moor":
          return slope > 1 ? KIND.ROCK : KIND.GRASS;
        case "Giant forest":
        case "Red maple lakes":
          return slope > 0.95 ? KIND.ROCK : -1;
      }
      return -1;
    },
  };
  return out;
}
/** For checks: a region's shape by itself, on level land (landform.ts). */
export const alone = (name: string) => (x: number, z: number) => {
  S.level = -1e9;
  S.lava = S.glass = S.hot = false;
  return { h: SHAPES[AT[name]](x, z, 0), level: S.level, lava: S.lava };
};
