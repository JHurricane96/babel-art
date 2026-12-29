// What people have built beside the way, and what floats over it: the artist's houses, boats and rocks (../concept/models), chosen by the country and stood on the land by rule,
// each site one mesh. Made by the worker; works.ts draws it. World metres: x east, z north.
import { marksOf } from "./marks";
import { crewAt, wonderAt } from "./wonders";
import { towerFire } from "../concept/models/painted-headland";
import { lightFire } from "../concept/models/painted-lighttower";
import type { Tied } from "./kites";
import type { Plainer } from "./plainer";
import { edgeFlue } from "../concept/models/painted-overhang";
import { BIOMES, ZONE } from "../../../engine/strata/biomes";
import { MODELS } from "../concept/models";
import { flues } from "../concept/models/house";
import { timberFlue } from "../concept/models/painted-timber";
import { LANDS, turning } from "../concept/models/painted-lands";
import type { MeshData, Model, Params } from "../concept/models/types";
import { burnfalls, chutes, outlets, pour } from "./falls";
import { isle } from "./island";
import { cloven } from "./cloven";
import { laid } from "./leapstones";
import { caveroof, glowcaps } from "./cavern";
import { canyonbrow, canyonfalls, canyonlights, canyonroof, onetree, townvault, townwork } from "./canyon";
import { hash2 } from "../vista/common";
import { G, biomeAt, ground, tops } from "../vista/land";

/** A mesh ready for the card (the scene's axes: z south), from the site's own middle. */
export interface Built {
  pos: Float32Array;
  nor: Int8Array;
  /** Linear. */
  col: Uint16Array;
  /** Leaf or cloth; how far the wind moves it; how open to the sky; whether it glows. */
  more: Uint8Array;
  idx: Uint32Array;
}
export interface Site {
  kind: string;
  biome: number;
  /** Its middle, and how high the ground is there; how far it reaches (m). */
  x: number;
  y: number;
  z: number;
  r: number;
  near: Built;
  far: Built;
  /** `near` with fewer and fewer triangles, for from further and further off (plainer.ts). */
  plainer?: Plainer[];
  /** Where nothing may grow: x, z, r. */
  clear: [number, number, number][];
  /** Chimneys, from the middle. */
  /** (With a 1 at its end: steam.) */
  smoke: [x: number, y: number, z: number, steam?: number][];
  /** What it is worth to look at, and from how far off (looks.ts), if that is not told by its kind. */
  worth?: [number, number];
  /** Kites that are tied to a post here (kites.ts), from the middle. */
  kites?: Tied[];
  /** It hangs in the air. */
  floats: boolean;
  /** One shape at any distance, though it does not float up and down. */
  still?: boolean;
  /** A bridge: from where to where (x, z, x, z), and how high its planks are. */
  over?: [number, number, number, number, number];
  /** What turns (a mill's sails, its wheel): about which point (from the middle), about what axis, how fast (radians a second). In the scene's directions. */
  /** Who is about: at work, or sitting by a door; where, and which way they look. */
  folk: { kind: string; x: number; z: number; fx: number; fz: number }[];
  /** The animals they keep: kinds and how many (herds.ts), where, and how far they may go from there: in a walled field along and across it (`ux`, `uz`: along), or all round. */
  flocks: { group: [string, number, number][]; x: number; z: number; ux: number; uz: number; along: number; across: number }[];
  /** Where the grass is kept short: x, z, how far round, by how much (0 to 1). */
  mown: [number, number, number, number][];
  turns: { built: Built; at: [number, number, number]; axis: [number, number, number]; speed: number }[];
}
interface Part {
  /** Afloat: it rides on the water. */
  afloat?: boolean;
  model: string;
  seed: number;
  params: Params;
  x: number;
  y: number;
  z: number;
  /** Which way its front looks (world; a unit). */
  fx: number;
  fz: number;
  size?: number;
  /** How much it rises along its own x (m a metre). */
  slope?: number;
  /** Near by, in how much detail (1). */
  fine?: number;
  /** A part of a model that turns: where it sits on that, and along what its axle (its own x) lies. */
  on?: { at: number[]; axis: number[] };
}
const srgb = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
/** Shapes that are the page's own: what one is to stand on. */
const OWN: Record<string, Model> = { caveroof, glowcaps, isle, pour, burnfalls, cloven, canyonroof, townvault, townwork, canyonbrow, canyonfalls, canyonlights, onetree };
function merge(parts: Part[], detail: (p: Part) => number, ox: number, oy: number, oz: number): Built {
  const all: { m: MeshData; p: Part }[] = parts.flatMap((p) => [(OWN[p.model] ?? LANDS[p.model] ?? MODELS[p.model])(p.seed, { ...p.params, detail: detail(p) })].flat().map((m) => ({ m, p }))),
    n = all.reduce((a, { m }) => a + m.positions.length / 3, 0),
    o: Built = { pos: new Float32Array(n * 3), nor: new Int8Array(n * 4), col: new Uint16Array(n * 3), more: new Uint8Array(n * 4), idx: new Uint32Array(all.reduce((a, { m }) => a + (m.indices?.length ?? m.positions.length / 3), 0)) };
  let v = 0,
    t = 0;
  for (const { m, p } of all) {
    const k = m.positions.length / 3,
      // (the scene's z goes south)
      c = p.fx,
      s = -p.fz,
      e = p.size ?? 1,
      // (falling water, half as much: works.ts, `POURS`. Its `wind` is how far down it has come. And water that stands, a quarter: `STANDS`)
      leaf = m.kind === "foliage" ? 255 : m.kind === "water" ? 128 : m.kind === "pool" ? 64 : 0,
      glow = m.kind === "emissive" ? 255 : 0,
      X = p.on?.axis,
      lay = (u: number, v: number, w: number, at: number[]): [number, number, number] => {
        // (its x along the axle, its y as near to up as that lets it)
        const l = Math.hypot(X![0], X![2]) || 1,
          Z = [-X![2] / l, 0, X![0] / l],
          Y = [Z[1] * X![2] - Z[2] * X![1], Z[2] * X![0] - Z[0] * X![2], Z[0] * X![1] - Z[1] * X![0]];
        return [0, 1, 2].map((e) => at[e] + u * X![e] + v * Y[e] + w * Z[e]) as [number, number, number];
      };
    for (let i = 0; i < k; i++) {
      let [x, y, z] = [m.positions[i * 3], m.positions[i * 3 + 1], m.positions[i * 3 + 2]],
        [a, b, d] = m.normals ? [m.normals[i * 3], m.normals[i * 3 + 1], m.normals[i * 3 + 2]] : [0, 1, 0];
      if (X) ([x, y, z] = lay(x, y, z, p.on!.at)), ([a, b, d] = lay(a, b, d, [0, 0, 0]));
      const j = v + i;
      o.pos[j * 3] = p.x - ox + e * (x * c - z * s);
      o.pos[j * 3 + 1] = p.y - oy + e * (y + x * (p.slope ?? 0));
      o.pos[j * 3 + 2] = -(p.z - oz) + e * (x * s + z * c);
      o.nor[j * 4] = Math.round(127 * (a * c - d * s)), (o.nor[j * 4 + 1] = Math.round(127 * b)), (o.nor[j * 4 + 2] = Math.round(127 * (a * s + d * c)));
      for (let q = 0; q < 3; q++) o.col[j * 3 + q] = Math.round(65535 * Math.min(1, srgb(Math.max(0, m.colors[i * 3 + q]))));
      o.more.set(p.afloat ? [0, 255, Math.round(255 * Math.min(1, m.open?.[i] ?? 1)), glow] : [leaf, leaf ? Math.round(255 * Math.min(1, m.wind?.[i] ?? 0)) : 0, Math.round(255 * Math.min(1, m.open?.[i] ?? 1)), glow], j * 4);
    }
    const I = m.indices;
    if (I) for (let i = 0; i < I.length; i++) o.idx[t + i] = I[i] + v;
    else for (let i = 0; i < k; i++) o.idx[t + i] = i + v;
    t += I?.length ?? k;
    v += k;
  }
  return o;
}
/** How low and how high the ground is under something `r` m round, and whether it is dry. */
function under(x: number, z: number, r: number) {
  let lo = 1e9,
    hi = -1e9,
    dry = true;
  for (let k = 0; k < 9; k++) {
    const h = ground(x + (k ? Math.cos(k * 0.785) * r : 0), z + (k ? Math.sin(k * 0.785) * r : 0));
    if (G.level > h - 0.35) dry = false;
    lo = Math.min(lo, h);
    hi = Math.max(hi, h);
  }
  return { lo, hi, dry };
}
/** How deep the water stands at a place (m; far under 0 where there is none: the land knows a level only where water lies). */
const deep = (x: number, z: number) => {
  const h = ground(x, z);
  // (no jetty by a lake of lava, nor in a film of water)
  return G.lava || G.glass ? -9 : G.level - h;
};
/** Enough water by a place to put boats on, and a bank to put things by: points on the bank, each with the way out on to the water. */
function shores(x: number, z: number, R: (k: number) => number): { x: number; z: number; dx: number; dz: number; level: number }[] {
  const out: { x: number; z: number; dx: number; dz: number; level: number }[] = [];
  for (let k = 0; k < 160 && out.length < 6; k++) {
    const a = 6.283 * R(1300 + k),
      d = 14 + 150 * R(1400 + k),
      px = x + Math.cos(a) * d,
      pz = z + Math.sin(a) * d;
    if (deep(px, pz) > 0) continue;
    const h = ground(px, pz);
    for (let j = 0; j < 8; j++) {
      const dx = Math.cos(j * 0.785),
        dz = Math.sin(j * 0.785);
      // (water from three metres on, deep enough for a keel, and wide)
      if (deep(px + dx * 4, pz + dz * 4) > 0.15 && deep(px + dx * 11, pz + dz * 11) > 0.7 && deep(px + dx * 24, pz + dz * 24) > 0.7) {
        const level = ground(px + dx * 11, pz + dz * 11) + deep(px + dx * 11, pz + dz * 11);
        if (h - level > 2.2) break; // (too high a bank)
        // (up to its very edge)
        let e = 0;
        while (e < 4 && deep(px + dx * e, pz + dz * e) < 0) e += 0.25;
        out.push({ x: px + dx * e, z: pz + dz * e, dx, dz, level });
        break;
      }
    }
  }
  return out;
}
/** What people build in a country: the model, its shape, how large its foot is. */
type Home = { model: string; params: Params[]; r: number; steep: number; along: number; extras: string[]; /** How many stand together. */ n?: [number, number]; /** How many unlike ones there are (6); and whether they stand by the ground at their middle, and not by its lowest. */ many?: number; mid?: boolean; /** Where its smoke comes out (m up), if it has no chimney of its own. */ top?: number; /** They stand wall to wall, each so wide (m). */ row?: number };
/** What is made and waits for the owner's yes: left out of the world until then (docs/strata-roadmap.md, "How we work"); `&new=NAME,NAME` on the page's address lets it in. Once they say yes, it goes
 * from here. (Timber houses and wells: yes, 2026-12-24; the houses "might have to modify as we add civilizations".) */
export const WAITING = new Set<string>([]);
const HOMES: Record<string, Home> = {
  cottage: { model: "house", params: [{ shape: "cottage" }, { shape: "cottage", roof: "thatch" }, { shape: "inn" }, { shape: "cottage" }], r: 4.4, steep: 1.7, along: 13, extras: ["washing", "handcart", "crates", "barrel", "pots"] },
  north: { model: "house", params: [{ shape: "cottage", roof: "shingle" }, { shape: "netloft", roof: "shingle" }, { shape: "cottage", roof: "slate" }], r: 4.2, steep: 1.7, along: 13, extras: ["crates", "barrel", "washing"] },
  ger: { model: "ger", params: [{}], r: 3.9, steep: 1, along: 15, extras: ["handcart", "crates", "washing"], n: [2, 6], top: 3.3 },
  mud: { model: "mudhouse", params: [{}], r: 4.8, steep: 1.3, along: 13, extras: ["barrel", "crates", "handcart", "pots"], n: [2, 6] },
  hide: { model: "hidetent", params: [{}], r: 3.8, steep: 1.1, along: 13, extras: ["crates"], n: [2, 5], top: 4.6 },
  log: { model: "logcabin", params: [{}], r: 4.6, steep: 1.3, along: 15, extras: ["barrel", "crates", "handcart"], n: [1, 4] },
  // (on stone feet that go two metres down: they stand on a slope as others on the level)
  timber: { model: "timberhouse", params: [{ snow: 1, lit: 0.3 }], r: 5, steep: 3.2, along: 15, extras: ["barrel", "crates"], n: [3, 6], many: 12, mid: true },
  // (the same without snow, for green meadows: under the high pass they stood snowed in among flowers, 27 December 2026)
  meadowhouse: { model: "timberhouse", params: [{ lit: 0.3 }], r: 5, steep: 3.2, along: 15, extras: ["barrel", "crates"], n: [3, 6], many: 12, mid: true },
  stilt: { model: "house", params: [{ shape: "stilt", roof: "thatch" }, { shape: "stilt", roof: "shingle" }], r: 3.8, steep: 2.4, along: 12, extras: ["creels", "washing", "netrack", "pots"] },
  town: { model: "townhouse", params: [{}], r: 3.4, steep: 2.6, along: 8.6, extras: ["pots", "handcart", "stall", "crates", "pots"], row: 5.2 },
};
/** By climate, and which of them when there is a choice. */
const HOME: Partial<Record<number, string[]>> = {
    [ZONE.OCEANIC]: ["cottage"], [ZONE.CONTINENTAL]: ["cottage", "cottage", "log"], [ZONE.BOREAL]: ["log", "log", "north"], [ZONE.ALPINE]: ["log", "north"], [ZONE.TUNDRA]: ["hide"], [ZONE.STEPPE]: ["ger"], [ZONE.MEDITERRANEAN]: ["town"],
    [ZONE.DESERT]: ["mud"], [ZONE.SAVANNA]: ["mud"], [ZONE.MONSOON]: ["stilt"], [ZONE.RAINFOREST]: ["stilt"], [ZONE.SALT_FLAT]: ["mud"],
  },
  /** What stands by the way itself: set stones, cairns, shrines, ruins; some more than once, as they are more common. */
  WAYSIDE: Partial<Record<number, string[]>> = {
    [ZONE.OCEANIC]: ["ruin", "standing", "standing", "cairn"], [ZONE.CONTINENTAL]: ["ruin", "ruin", "standing", "shrine"], [ZONE.BOREAL]: ["cairn", "shrine", "standing"], [ZONE.ALPINE]: ["cairn", "shrine", "cairn"], [ZONE.TUNDRA]: ["cairn", "cairn", "standing"],
    [ZONE.STEPPE]: ["standing", "shrine", "cairn"], [ZONE.MEDITERRANEAN]: ["ruin", "ruin", "shrine"], [ZONE.DESERT]: ["ruin", "cairn"], [ZONE.SAVANNA]: ["standing", "ruin", "cairn"], [ZONE.MONSOON]: ["shrine", "ruin"], [ZONE.RAINFOREST]: ["ruin", "shrine"], [ZONE.ICE]: ["cairn"], [ZONE.SALT_FLAT]: ["cairn"],
  };
/** The regions' own (regions.ts): what people build is part of what one knows a country by. */
const OWN_HOME: Record<string, string[]> = {
    "Poppy hills": ["cottage"], "Lavender hills": ["cottage"], "Mustard hills": ["cottage"], "Green hills": ["cottage"], "Fire land": ["hide"], "Blue ice": ["hide"], "Mirror flats": ["ger"], "Red maple lakes": ["log", "cottage"], "Giant forest": ["log"], "High peaks": ["timber", "timber", "log"], "High meadows": ["meadowhouse", "log"], "Cavern woods": ["log"],
  },
  homesOf = (biome: number) => (OWN_HOME[BIOMES[biome]?.name ?? ""] ?? HOME[BIOMES[biome]?.zone ?? -1]),
  milled = (biome: number) => /^(Poppy|Lavender|Mustard|Green) hills$/.test(BIOMES[biome]?.name ?? "");
/** Great things that stand alone in empty country (the artist's; the owner, 2026-12-23: dunes and ice are "too plain"): how far each reaches (m), how uneven the ground under it may be, how far from the way at least,
 * how many of a kind together, whether it lies along the way (its x) or faces it (its z). */
interface Great { r: number; up: number; off: number; n?: [number, number]; faces?: boolean; /** Turned half to us as we come: along the way an arch is a pillar. */ askew?: boolean; sink?: number; /** A handful of them close together, all of one size and unlike, their doors (their x) to us. */ close?: boolean }
const NO_SKYSTONE = new Set(["Great canyon", "Canyon gardens", "Sea cliffs", "Fjord", "Tidal sand", "Misty moor", "Flooded forest", "Floating islands", "Cloud valley", "Glowing caves", "Cavern woods"]);
const GREAT: Record<string, Record<string, Great>> = {
  "Sand dunes": {
    // (the owner, 2026-12-24: "ship in desert is weird", and of the ice arch, spires and fall: "I don't know what they are": none of those)
    bones: { r: 13, up: 4.5, off: 24, sink: 0.4, askew: true }, drownedcity: { r: 9, up: 3.5, off: 20, n: [1, 2], sink: 0.5 }, desertcamp: { r: 8, up: 1.3, off: 16, faces: true }, windrock: { r: 4, up: 1.8, off: 14, n: [2, 3], sink: 0.3 },
  },
  "Oasis": { desertcamp: { r: 8, up: 1.3, off: 15, faces: true } },
  "Blue ice": {
    iceship: { r: 15, up: 3, off: 28 }, snowhouse: { r: 5, up: 1.3, off: 22, n: [3, 5], sink: 0.15, close: true }, dogsled: { r: 6, up: 0.9, off: 11 },
  },
};
/** Whether a kind of site ("hamlet:ger") is at home in a country. */
export function belongs(kind: string, biome: number) {
  const [k, of] = kind.split(":"),
    zone = BIOMES[biome]?.zone ?? -1;
  if (k === "great") return !!GREAT[BIOMES[biome]?.name ?? ""]?.[of];
  return k === "skystone" || k === "boats" || !of || !!(k === "wayside" ? WAYSIDE[zone] : homesOf(biome))?.includes(of);
}
/** Somewhere to put things: beside the way at a point of it. */
function beside(way: [number, number][], u: number, off: number) {
  const i = Math.max(1, Math.min(way.length - 2, Math.round(u * (way.length - 1)))),
    [ax, az] = way[i - 1],
    [bx, bz] = way[i + 1],
    l = Math.hypot(bx - ax, bz - az) || 1,
    dx = (bx - ax) / l,
    dz = (bz - az) / l;
  return { x: way[i][0] + dz * off, z: way[i][1] - dx * off, dx, dz };
}
/** A mill, and what turns on it. */
function mill(name: "windmill" | "watermill", p: Omit<Part, "model" | "params">, params: Params): Part[] {
  const wind = name === "windmill",
    { at, axis } = turning(name, p.seed, params);
  return [
    { ...p, model: name, params: { ...params, [wind ? "sails" : "wheel"]: 0 } },
    // (a worn-out windmill stands still: it is drawn whole, below)
    { ...p, model: wind ? "windsails" : "millwheel", params, on: { at, axis } },
  ];
}
const clearOfWay = (way: [number, number][], x: number, z: number, r: number) => way.every(([a, b]) => Math.hypot(a - x, b - z) > r);

/** A site by a stretch of the way (`way`: points some 6 m apart), or none if the land has no room for it. `kind`: what is wanted, else what suits the country. `plan`: only
 * whether it finds room and where, nothing made. `nth`: of those that one walk comes to, so that the great things take turns. */
export function site(way: [number, number][], seed: number, kind?: string, plan = false, nth = seed, /** Where nobody may stand in the way: points of the walk, near and further on (it may come back to here), and of the line the eye takes in its bends. */ lane = way): Site | undefined {
  const R = (k: number) => hash2(seed, k, 821),
    [mx, mz] = way[way.length >> 1],
    biome = biomeAt(mx, mz),
    zone = BIOMES[biome]?.zone ?? -1,
    parts: Part[] = [],
    taken: [number, number, number][] = [],
    smoke: Site["smoke"] = [],
    folk: Site["folk"] = [],
    flocks: Site["flocks"] = [],
    mown: Site["mown"] = [],
    free = (x: number, z: number, r: number) => taken.every(([a, b, c]) => Math.hypot(a - x, b - z) > r + c);
  // (a floating rock is a wonder: two or three a day. It finds room anywhere, the others do not, so it is drawn far more often than its share of the tries)
  // ("hamlet:ger": one of that kind, wherever it is, to look at it)
  let of: string | undefined;
  // (at its first colon only: what comes after may have more of them, as the great things and the lookouts have)
  if (kind) { const at = kind.indexOf(":"); if (at > 0) (of = kind.slice(at + 1)), (kind = kind.slice(0, at)); }
  // (by the water boats come before anything else)
  const banks = kind === undefined || kind === "boats" ? shores(mx, mz, R) : [];
  if (kind === undefined && banks.length >= 2 && R(4) < 0.9) kind = "boats";
  const great = GREAT[BIOMES[biome]?.name ?? ""];
  if (kind === undefined && great && R(6) < 0.8) kind = "great";
  kind ??= R(0) < 0.035 ? "skystone" : R(0) < 0.46 ? "hamlet" : R(0) < 0.64 ? "lone" : "wayside";
  // (nobody pitches a tent on the canyon's rim, before the view: its town comes with the peoples)
  if ((kind === "hamlet" || kind === "lone") && ["Great canyon", "Canyon gardens", "Floating islands", "Cloud valley", "Glowing caves"].includes(BIOMES[biome]?.name ?? "")) kind = "wayside";
  // (and no rock hangs before its wall, or in the fjord: each of these has a great thing of its own)
  if (kind === "skystone" && NO_SKYSTONE.has(BIOMES[biome]?.name ?? "")) return undefined;
  if (kind === "mark" && of!.startsWith("lookout:")) {
    // (at the top of a climb: road.ts, `plots`. The land is seen toward its x)
    const [q, az, x, z] = of!.split(":").slice(1).map(Number);
    parts.push({ model: "painted-lookout", seed: q, params: {}, x, y: ground(x, z), z, fx: Math.sin(az), fz: Math.cos(az), fine: 2 });
    taken.push([x, z, 2.4]);
  } else if (kind === "mark" && of!.startsWith("crew:")) {
    // (a row of people at work, and nothing built: wonders.ts, `crewsOn`)
    for (const h of crewAt(of!.slice(5))) if (clearOfWay(lane, h.x, h.z, 1.6)) folk.push(h);
    if (!folk.length) return undefined;
    // (and the baskets the young rice comes in, behind them)
    { const [, , az, x, z] = of!.split(":").map(Number), bx = x - 3.2 * Math.sin(az), bz = z - 3.2 * Math.cos(az); parts.push({ model: "creels", seed: 1 + (seed % 900), params: {}, x: bx, y: ground(bx, bz) - 0.03, z: bz, fx: Math.sin(az), fz: Math.cos(az) }), taken.push([bx, bz, 1]); }
  } else if (kind === "mark" && of!.startsWith("wonder:")) {
    // (a country's great thing: wonders.ts says where, and of what pieces)
    const o = wonderAt(of!.slice(7)); if (!o) return undefined;
    const turned = (t: number): [number, number] => [Math.sin(o.az + t), Math.cos(o.az + t)];
    for (const [i, q] of o.m.pieces.entries()) {
      const [x, z] = o.at(q.u, q.v), size = q.size ?? 1, r = q.r * size, g = under(x, z, r), [fx, fz] = turned(q.turn ?? 0);
      if (q.deep && !(deep(x, z) > q.deep[0] && deep(x, z) < q.deep[1])) continue;
      const level = q.level === undefined ? undefined : (([a, b]) => ground(a, b) + deep(a, b))(o.at(q.u + q.level, q.v));
      if (i && ((!g.dry && !q.wet) || g.hi - g.lo > (q.up ?? 0.5 * r + 0.4) || !clearOfWay(lane, x, z, Math.max(r, q.long ?? 0) + 2) || !free(x, z, 0.8 * r))) continue;
      parts.push({ model: q.model, seed: q.seed, params: q.params ?? {}, x, y: (level ?? (q.mid ? ground(x, z) : g.lo * 0.7 + g.hi * 0.3)) - (q.sink ?? 0), z, fx, fz, fine: q.fine ?? (i ? 1 : 2), size });
      taken.push([x, z, r]);
    }
    if (parts[0]) for (const [a, b, c] of o.m.smoke ?? []) smoke.push([parts[0].x + a * parts[0].fx + c * parts[0].fz, parts[0].y + b, parts[0].z + a * parts[0].fz - c * parts[0].fx, o.m.steam ? 1 : 0]);
    for (const q of o.m.folk ?? []) {
      const [x, z] = o.at(q.u, q.v), g = under(x, z, 0.6), [fx, fz] = turned(q.turn);
      if (g.dry && g.hi - g.lo < 0.5 && clearOfWay(lane, x, z, 2.2) && free(x, z, 0.4)) folk.push({ kind: q.kind, x, z, fx, fz }), taken.push([x, z, 0.4]);
    }
    for (const q of o.m.flocks ?? []) { const [x, z] = o.at(q.u, q.v), g = under(x, z, 3); if (g.dry && g.hi - g.lo < 1.8 && clearOfWay(lane, x, z, 5)) flocks.push({ group: q.group, x, z, ux: 1, uz: 0, along: q.room, across: q.room }); }
    // (what faces the water is seen from ahead, and by the time one is nearest one has its back: the gap is where the way sees its front, 90 and 50 m before or after)
    if (o.w.glade) {
      const front = ([x, z]: [number, number]) => ((x - o.x) * Math.sin(o.az) + (z - o.z) * Math.cos(o.az)) / Math.hypot(x - o.x, z - o.z), mid = way.length >> 1, ends = o.w.lie === "shore" ? [[0, mid - 8], [way.length - 1, mid + 8]].map((q) => q.map((i) => way[Math.max(0, Math.min(way.length - 1, i))])).sort((p, q) => front(q[0]) - front(p[0]))[0].filter((q) => front(q) > 0.25) : [];
      for (const [x, z] of ends.length ? ends : [way[mid]]) { const l = Math.hypot(x - o.x, z - o.z); for (let d = o.m.r; d < l - 3; d += 7) taken.push([o.x + ((x - o.x) * d) / l, o.z + ((z - o.z) * d) / l, 6 + (6 * d) / l]); }
    }
  } else if (kind === "mark") {
    const l = marksOf(of!);
    if (!l?.length) return undefined;
    for (const { r, ...p } of l) p.model.startsWith("folk-") ? folk.push({ kind: p.model, x: p.x, z: p.z, fx: p.fx, fz: p.fz }) : (p.model === "windmill" ? parts.push(...mill("windmill", { ...p, fine: 2 }, p.params)) : parts.push({ ...p, fine: 2 }), taken.push([p.x, p.z, r]));
    // (whose hearth smokes, and the fire of a tower)
    for (const p of l) {
      const f = p.model === "timberhouse" && p.params.lit ? timberFlue(p.seed, p.params) : p.model === "edgehouse" && p.params.lit ? edgeFlue(p.seed, p.params) : p.model === "firetower" && p.params.lit ? towerFire(p.seed) : p.model === "lighttower" && p.params.lit ? lightFire(p.seed) : undefined;
      if (f) smoke.push([p.x + p.size * (f[0] * p.fx + f[2] * p.fz), p.y + p.size * f[1], p.z + p.size * (f[0] * p.fz - f[2] * p.fx)]);
    }
  } else if (kind === "skystone") {
    const n = 1 + Math.floor(2.6 * R(1));
    for (let i = 0; i < n; i++) {
      const p = beside(way, 0.3 + 0.5 * R(10 + i), (R(20) < 0.5 ? -1 : 1) * (i ? -1 : 1) * (45 + 70 * R(30 + i))),
        size = (i ? 9 : 17) + 9 * R(40 + i),
        a = 6.283 * R(60 + i);
      parts.push({ model: "skystone", seed: seed + i, params: { size, trees: R(70 + i) < 0.85 ? 1 : 0 }, x: p.x, y: Math.max(ground(p.x, p.z), ground(mx, mz)) + size * 1.5 + 12 + 18 * R(50 + i), z: p.z, fx: Math.cos(a), fz: Math.sin(a), fine: i ? 1 : 2 });
    }
  } else if (kind === "boats") {
    if (!banks.length) return undefined;
    const put = (p: Part, r: number) => (parts.push(p), taken.push([p.x, p.z, r])),
      cold = zone === ZONE.TUNDRA || zone === ZONE.ICE;
    banks.slice(0, 1 + Math.floor(2.5 * R(5))).forEach((b, i) => {
      if (taken.some(([a, c]) => Math.hypot(a - b.x, c - b.z) < 14)) return;
      const level = b.level,
        q = (k: number) => R(1500 + 40 * i + k),
        jetty = i === 0 && q(0) < 0.75;
      // a jetty out from the bank, and a boat or two beside it; or a boat drawn up
      if (jetty) put({ model: "jetty", seed: 1 + Math.floor(900 * q(1)), params: {}, x: b.x - b.dx * 0.6, y: level - 1.55, z: b.z - b.dz * 0.6, fx: b.dx, fz: b.dz }, 3);
      for (let k = 0; k < (jetty ? 1 + Math.floor(1.9 * q(2)) : 1); k++) {
        const side = k ? -1 : 1,
          far = jetty ? 5.5 + 1.5 * q(3 + k) : 4 + 2 * q(3 + k),
          x = b.x + b.dx * far + b.dz * side * (jetty ? 2.1 : 0.5),
          z = b.z + b.dz * far - b.dx * side * (jetty ? 2.1 : 0.5),
          a = Math.atan2(b.dz, b.dx) + 0.3 * (q(6 + k) - 0.5) + (q(8 + k) < 0.5 ? 3.14 : 0);
        put({ model: "boat", seed: 1 + Math.floor(900 * q(10 + k)), params: { kind: zone === ZONE.RAINFOREST || zone === ZONE.MONSOON ? "punt" : "skiff" }, x, y: level - 0.2, z, fx: Math.cos(a), fz: Math.sin(a), afloat: true }, 2.5);
      }
      // on the bank: one keel up, creels, nets
      for (const [what, r, params] of [["boat", 2.4, { kind: "skiff", turned: 1 }], ["creels", 1, {}], ["netrack", 2.8, {}], ["barrel", 0.8, {}]] as [string, number, Params][]) {
        if (q(20 + r) > (cold ? 0.3 : 0.62)) continue;
        const u = (q(21 + r) - 0.5) * 13,
          x = b.x - b.dx * (r + 1.6 + 2 * q(22 + r)) + b.dz * u,
          z = b.z - b.dz * (r + 1.6 + 2 * q(22 + r)) - b.dx * u,
          g = under(x, z, r);
        if (!g.dry || g.hi - g.lo > 0.6 * r + 0.3 || !free(x, z, r) || !clearOfWay(lane, x, z, r + 1.2)) continue;
        const a = 6.283 * q(23 + r);
        put({ model: what, seed: 1 + Math.floor(900 * q(24 + r)), params, x, y: (g.lo + g.hi) / 2, z, fx: Math.cos(a), fz: Math.sin(a) }, r);
      }
    });
    // a water mill, its wheel in the stream
    if ([ZONE.OCEANIC, ZONE.CONTINENTAL, ZONE.MEDITERRANEAN, ZONE.BOREAL, ZONE.ALPINE].includes(zone as never) && R(2) < 0.6)
      for (const b of banks.slice().reverse()) {
        const seed = Math.floor(6 * R(3)),
          reach = turning("watermill", seed, {}).at[0],
          // (the house ends at the bank)
          x = b.x - b.dx * (reach - 1.1),
          z = b.z - b.dz * (reach - 1.1),
          g = under(x - 1.4 * b.dx, z - 1.4 * b.dz, 2.5),
          // (it stands on the bank, and its wheel hangs as low as the water is)
          y = Math.max(b.level + 0.4, g.hi - 0.5);
        if (!g.dry || g.lo < y - 1.1 || y > b.level + 1.5 || !free(x, z, 4.5) || !clearOfWay(lane, x, z, 9)) continue;
        parts.push(...mill("watermill", { seed, x, y, z, fx: b.dx, fz: b.dz, fine: 2 }, { lit: 0.6, water: b.level - y }));
        taken.push([x, z, 6]);
        break;
      }
    // and out on the water one or two under sail, where there is room
    let out = 0;
    for (let k = 0; k < 60; k++) {
      const a = 6.283 * R(1700 + k),
        d = 60 + 200 * R(1800 + k),
        x = mx + Math.cos(a) * d,
        z = mz + Math.sin(a) * d;
      if (!free(x, z, 9)) continue;
      if (![0, 1, 2, 3, 4, 5, 6, 7].every((j) => deep(x + 16 * Math.cos(j * 0.785), z + 16 * Math.sin(j * 0.785)) > 0.8)) continue;
      const level = ground(x, z) + deep(x, z),
        b = 6.283 * R(6 + 5 * out);
      put({ model: "sailboat", seed: [0, 1, 2, 4, 5][Math.floor(4.99 * R(7 + out))], params: {}, x, y: level, z, fx: Math.cos(b), fz: Math.sin(b), afloat: true, fine: 2 }, 9);
      if (++out > 2 * R(9)) break;
    }
    if (!parts.length) return undefined;
  } else if (kind === "bridge") {
    // over a stream: `way` is its two banks. Planks on logs, as many lengths as it takes, end to end
    const [[ax, az], [bx, bz]] = way,
      l = Math.hypot(bx - ax, bz - az),
      n = Math.max(1, Math.ceil(l / 13)),
      ya = ground(ax, az),
      yb = ground(bx, bz),
      deck = Math.max(ya, yb, ground(mx, mz) + deep(mx, mz) + 0.55) + 0.1;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      parts.push({ model: BIOMES[biome]?.name === "Misty moor" ? "stonebridge" : "plankbridge", seed: Math.floor(6 * R(1)), params: { span: l / n + 0.1 }, x: ax + (bx - ax) * u, y: deck, z: az + (bz - az) * u, fx: (bx - ax) / l, fz: (bz - az) / l, size: 1, fine: 2 });
    }
  } else if (kind === "isle") {
    // (a floating island: the land says which there are, ../vista/aloft.ts)
    const k = Number(of), t = tops()[k];
    if (!t) return undefined;
    parts.push({ model: "isle", seed, params: { k }, x: t.x, y: t.ground(t.x, t.z).h, z: t.z, fx: 1, fz: 0, fine: t.trodden ? 1 : 0 });
    // (its stream falls from step to step)
    if (chutes(k).length) parts.push({ model: "burnfalls", seed, params: { k }, x: t.x, y: t.ground(t.x, t.z).h, z: t.z, fx: 1, fz: 0, fine: 1 });
    // (its water goes over the edge wherever it comes to it)
    for (const [i, o] of outlets(t).entries()) parts.push({ model: "pour", seed: seed + i, params: { wide: o.wide, drop: o.y - Math.max(ground(o.x + 6 * o.out[0], o.z + 6 * o.out[1]), G.level) }, x: o.x, y: o.y, z: o.z, fx: o.out[0], fz: o.out[1], fine: t.trodden ? 1 : 0 });
  } else if (kind === "ropes") {
    // (a bridge the road goes over from one place to another that may lie higher: road.ts, `bridges`)
    const [ax, az, ya, bx, bz, yb, sag] = of!.split(",").map(Number), span = Math.hypot(bx - ax, bz - az);
    parts.push({ model: "ropebridge", seed, params: { span, sag }, x: (ax + bx) / 2, y: (ya + yb) / 2, z: (az + bz) / 2, fx: (bx - ax) / span, fz: (bz - az) / span, slope: (yb - ya) / span, fine: 2 });
  } else if (kind === "stones") {
    // (stones that hang free, to be leapt on: road.ts, `leapt`. The artist's eight, painted-isles.ts, each as long as this one reaches along the way, no two neighbours alike and the large one with turf on it; small floating rocks till they are there)
    const all = of!.split(";").map((o) => o.split(",").map(Number)), own = "leapstone" in LANDS, lies = laid(all);
    all.forEach(([x, z, y, r], i) => {
      const q = lies[i], a = 2.4 * i;
      parts.push(own ? { model: "leapstone", seed: q.k, params: {}, x, y, z, fx: q.fx, fz: q.fz, size: q.size, fine: 2 } : { model: "skystone", seed: seed + i, params: { size: r / 0.84, trees: 0, isle: 1 }, x, y: y - 0.05 * r, z, fx: Math.cos(a), fz: Math.sin(a), fine: 2 });
    });
  } else if (kind === "trunk") {
    // (what the road goes over: decks.ts, and road.ts, which has found its place and says how high its rims are)
    const [[ax, az], [bx, bz]] = [way[(way.length >> 1) - 1], way[(way.length >> 1) + 1]],
      l = Math.hypot(bx - ax, bz - az);
    parts.push({ model: "giant", seed, params: { span: 34 }, x: mx, y: Number(of), z: mz, fx: (bx - ax) / l, fz: (bz - az) / l, size: 1, fine: 2 });
  } else if (kind === "great") {
    if (!great) return undefined;
    const names = Object.keys(great),
      what = of ?? names[nth % names.length],
      o = great[what];
    if (!o) return undefined;
    const many = o.n ? o.n[0] + Math.floor((o.n[1] - o.n[0] + 0.99) * R(1)) : 1,
      side0 = R(5) < 0.5 ? -1 : 1;
    for (let k = 0; k < 90 && parts.length < many; k++) {
      const side = parts.length || R(100 + k) < 0.7 ? side0 : -side0,
        first = o.close ? parts[0] : undefined,
        p0 = beside(way, 0.12 + 0.76 * R(200 + k), side * (o.off + 30 * R(300 + k) ** 1.4)),
        p = first ? { ...p0, x: first.x + Math.cos(6.283 * R(200 + k)) * (12 + 12 * R(300 + k)), z: first.z + Math.sin(6.283 * R(200 + k)) * (12 + 12 * R(300 + k)) } : p0,
        // (the smaller ones of a group stand by the first)
        size = parts.length && !o.close ? 0.55 + 0.35 * R(700 + k) : 1,
        r = o.r * size,
        g = under(p.x, p.z, r);
      if (!g.dry || g.hi - g.lo > o.up || !clearOfWay(lane, p.x, p.z, r + 4) || !free(p.x, p.z, 0.7 * r)) continue;
      // (its x along the way, a little askew; what is open to one side, to us)
      const a = o.close ? (first ? Math.atan2(first.fz, first.fx) : Math.atan2(-side * p.dx, side * p.dz)) + 0.8 * (R(400 + k) - 0.5) : o.faces ? Math.atan2(-side * p.dz, -side * p.dx) + 0.5 * (R(400 + k) - 0.5) : Math.atan2(p.dz, p.dx) + (R(500 + k) < 0.5 ? Math.PI : 0) + 0.7 * (R(400 + k) - 0.5) + (o.askew ? 0.95 * side : 0);
      parts.push({ model: what, seed: o.close ? (Math.floor(6 * R(2)) + parts.length) % 6 : Math.floor(6 * R(2 + 40 * parts.length)), params: { lit: what === "snowhouse" ? 0.5 : 1 }, x: p.x, y: g.lo + 0.35 * (g.hi - g.lo) - (o.sink ?? 0), z: p.z, fx: Math.cos(a), fz: Math.sin(a), fine: 2, size });
      taken.push([p.x, p.z, r]);
      if (what === "snowhouse") {
        // (by the half-built one somebody saws snow; and beside the first, some way off, somebody fishes)
        const half = parts[parts.length - 1].seed === 2;
        for (let q = 0; (half || parts.length === 1) && q < 14; q++) {
          const b = 6.283 * R(900 + q + 20 * parts.length),
            l = half ? 6.5 : 13 + 5 * R(960 + q),
            x = p.x + Math.cos(b) * l,
            z = p.z + Math.sin(b) * l,
            u = under(x, z, 1.6);
          if (!u.dry || u.hi - u.lo > 0.4 || !clearOfWay(lane, x, z, 4) || !free(x, z, 1.5)) continue;
          folk.push({ kind: half ? "folk-cutter" : "folk-fisher", x, z, fx: Math.cos(b + 1.9), fz: Math.sin(b + 1.9) });
          taken.push([x, z, 2.5]);
          break;
        }
      }
      if (what === "desertcamp") {
        // somebody is at home, and their camels lie about
        const [tx, tz] = [Math.sin(a), -Math.cos(a)];
        for (const [i, who] of ["folk-tea", "folk-sit"].entries()) {
          const x = p.x + tx * (r + 1) + tz * (i ? -2.2 : 2),
            z = p.z + tz * (r + 1) - tx * (i ? -2.2 : 2),
            u = under(x, z, 0.6);
          if (u.dry && u.hi - u.lo < 0.5 && clearOfWay(lane, x, z, 2.2)) folk.push({ kind: who, x, z, fx: tx * (i ? -1 : 1), fz: tz * (i ? -1 : 1) });
        }
        for (let q = 0; q < 12; q++) {
          const b = 6.283 * R(800 + q),
            x = p.x + Math.cos(b) * (r + 13),
            z = p.z + Math.sin(b) * (r + 13),
            u = under(x, z, 4);
          if (!u.dry || u.hi - u.lo > 2.4 || !clearOfWay(lane, x, z, 7)) continue;
          flocks.push({ group: [["camel-lying", 1, 3], ["camel-pack-lying", 1, 2], ["camel-pack-pale-lying", 1, 1], ["camel", 1, 2]], x, z, ux: 1, uz: 0, along: 13, across: 13 });
          break;
        }
      }
    }
    if (!parts.length) return undefined;
  } else if (kind === "wayside") {
    const l = WAYSIDE[zone];
    if (!l && !of) return undefined;
    const what = of ?? l![Math.floor(R(1) * l!.length * 0.999)],
      r = { ruin: 4, standing: 2.6, shrine: 1.4, cairn: 1.4 }[what]!;
    for (let k = 0; k < 40 && !parts.length; k++) {
      const side = R(100 + k) < 0.5 ? -1 : 1,
        p = beside(way, 0.2 + 0.6 * R(200 + k), side * (r + 3 + (what === "ruin" ? 22 : 9) * R(300 + k) ** 1.3)),
        g = under(p.x, p.z, r);
      if (!g.dry || g.hi - g.lo > 0.5 * r + 0.3 || !clearOfWay(lane, p.x, p.z, r + 1.8)) continue;
      const a = Math.atan2(p.dx * side, -p.dz * side) + 0.9 * (R(400 + k) - 0.5);
      parts.push({ model: what, seed: Math.floor(6 * R(2)), params: { lit: 1 }, x: p.x, y: g.lo * 0.6 + g.hi * 0.4, z: p.z, fx: Math.cos(a), fz: Math.sin(a), fine: 2, size: what === "ruin" ? 1.15 : 1.1 });
      taken.push([p.x, p.z, r]);
    }
    if (!parts.length) return undefined;
  } else {
    const l = homesOf(biome) ?? [],
      home = HOMES[of ?? l[Math.floor(R(3) * l.length * 0.999)] ?? ""];
    if (!home) return undefined;
    const [least, most] = home.n ?? [3, 7],
      n = kind === "lone" ? 1 : Math.max(2, least) + Math.floor((most - Math.max(2, least) + 0.99) * R(1)),
      side0 = R(2) < 0.5 ? -1 : 1,
      put = (p: Part, r: number, smokes = false) => {
        parts.push(p);
        taken.push([p.x, p.z, r]);
        if (smokes)
          for (const [a, b, c] of flues(p.seed, p.params)) smoke.push([p.x + a * p.fx + c * p.fz, p.y + b, p.z + a * p.fz - c * p.fx]);
      };
    let homes = 0;
    if (home.row) {
      // a street's side, or two that face each other over the way: wall to wall, stepping with the ground
      const w = home.row,
        long = kind === "lone" ? 2 : 3 + Math.floor(3 * R(1));
      for (const side of R(5) < 0.55 && kind !== "lone" ? [side0, -side0] : [side0])
        for (let k = 0; k < 24; k++) {
          const p = beside(way, 0.3 + 0.4 * R(100 + k + 50 * side), side * (6.4 + 9 * R(140 + k + 50 * side))),
            spots = Array.from({ length: long }, (_, i) => ({ x: p.x + p.dx * (i - (long - 1) / 2) * w, z: p.z + p.dz * (i - (long - 1) / 2) * w })),
            // (the model's front wall stands at its origin, the house goes back from there)
            back = spots.map((q) => ({ x: q.x + p.dz * side * 3, z: q.z - p.dx * side * 3 })),
            g = back.map((q) => under(q.x, q.z, 3.4));
          if (!g.every((q) => q.dry && q.hi - q.lo < home.steep) || !back.every((q) => free(q.x, q.z, 3) && clearOfWay(lane, q.x, q.z, 6)) || !spots.every((q) => clearOfWay(lane, q.x, q.z, 4))) continue;
          if (g.some((q, i) => i > 0 && Math.abs(q.lo - g[i - 1].lo) > 1.6)) continue;
          spots.forEach((q, i) => {
            put({ model: home.model, seed: 1 + Math.floor(9000 * R(700 + k + 60 * i + 7 * side)), params: { lit: 0.5, wide: w }, x: q.x, y: ground(q.x, q.z) + 0.05, z: q.z, fx: -p.dz * side, fz: p.dx * side, fine: 1 }, 3);
            taken[taken.length - 1] = [back[i].x, back[i].z, 3.4];
            homes++;
          });
          break;
        }
    }
    for (let k = 0; k < n * 14 && homes < n && !home.row; k++) {
      const side = kind === "lone" ? side0 : R(100 + k) < 0.68 ? side0 : -side0,
        p = beside(way, 0.5 + ((homes % 2 ? 1 : -1) * (Math.ceil(homes / 2) * home.along + 5 * R(200 + k))) / (6 * way.length), side * (home.r + 5.5 + (kind === "lone" ? 26 : 15) * R(300 + k))),
        g = under(p.x, p.z, home.r);
      if (!g.dry || g.hi - g.lo > home.steep || !free(p.x, p.z, home.r + 0.8) || !clearOfWay(lane, p.x, p.z, home.r + 2.6)) continue;
      // (its front to the way, a little askew)
      const a = Math.atan2(p.dx * side, -p.dz * side) + 0.5 * (R(400 + k) - 0.5) + (R(500 + k) < 0.25 ? 1.57 : 0),
        params = { lit: 0.5, ...home.params[Math.floor(R(600 + k) * home.params.length * 0.999)] },
        seed = LANDS[home.model] ? Math.floor((home.many ?? 6) * R(700 + k)) : 1 + Math.floor(9000 * R(700 + k)),
        y = home.mid ? ground(p.x, p.z) : g.lo * 0.75 + g.hi * 0.25,
        flue = home.model === "timberhouse" ? timberFlue(seed, params) : undefined;
      put({ model: home.model, seed, params, x: p.x, y, z: p.z, fx: Math.cos(a), fz: Math.sin(a), fine: LANDS[home.model] ? 2 : 1 }, home.r, home.model === "house" && R(800 + k) < 0.8);
      if (home.top && R(850 + k) < 0.7) smoke.push([p.x, g.lo * 0.75 + g.hi * 0.25 + home.top, p.z]);
      if (flue && R(850 + k) < 0.75) smoke.push([p.x + flue[0] * Math.cos(a) + flue[2] * Math.sin(a), y + flue[1], p.z + flue[0] * Math.sin(a) - flue[2] * Math.cos(a)]);
      homes++;
    }
    if (!homes || (kind === "hamlet" && homes < 2)) return undefined;
    const houses = taken.slice(),
      style = of ?? Object.keys(HOMES).find((k) => HOMES[k] === home)!;
    // a windmill on the best rise near by, with nothing tall round it
    const mills = { cottage: [0, 2, 4, 3], town: [1, 5], mud: [1, 5] }[style];
    if (kind === "hamlet" && mills && R(1200) < (milled(biome) ? 0.95 : 0.55)) {
      let best: [number, number, number, number] | undefined;
      for (let k = 0; k < 40; k++) {
        const p = beside(way, 0.1 + 0.8 * R(1210 + k), (R(1260 + k) < 0.5 ? -1 : 1) * (24 + 55 * R(1310 + k))),
          g = under(p.x, p.z, 4);
        if (g.dry && g.hi - g.lo < 1.6 && free(p.x, p.z, 11) && clearOfWay(lane, p.x, p.z, 14) && (!best || g.lo > best[2])) best = [p.x, p.z, g.lo, g.hi];
      }
      if (best) {
        const [x, z, lo, hi] = best,
          // (its sails toward the way, more or less)
          a = Math.atan2(mz - z, mx - x) + 1.1 * (R(1360) - 0.5),
          seed = mills[Math.floor(R(1361) * mills.length * 0.999)],
          at = { seed, x, y: lo * 0.75 + hi * 0.25, z, fx: Math.cos(a), fz: Math.sin(a), fine: 2 };
        parts.push(...(seed === 3 ? [{ ...at, model: "windmill", params: { lit: 0 } }] : mill("windmill", at, { lit: 0.5 })));
        taken.push([x, z, 13]);
      }
    }
    // stores, a few of a kind
    const stores = { mud: [0, 1, 5], stilt: [3], cottage: [2, 4], log: [2], town: [4] }[style];
    if (stores && R(1370) < 0.7)
      for (let k = 0, m = 0, most = 1 + Math.floor(2.6 * R(1371)), seed = stores[Math.floor(R(1372) * stores.length * 0.999)]; k < 24 && m < most; k++) {
        const [hx, hz, hr] = houses[Math.floor(R(1380 + k) * houses.length * 0.999)],
          a = 6.283 * R(1410 + k),
          x = hx + Math.cos(a) * (hr + 4 + 5 * R(1440 + k)),
          z = hz + Math.sin(a) * (hr + 4 + 5 * R(1440 + k)),
          g = under(x, z, 2);
        if (!g.dry || g.hi - g.lo > 1 || !free(x, z, 2) || !clearOfWay(lane, x, z, 4)) continue;
        const b = Math.atan2(hz - z, hx - x);
        put({ model: "beehive", seed, params: {}, x, y: g.lo * 0.7 + g.hi * 0.3, z, fx: Math.cos(b), fz: Math.sin(b), fine: 2 }, 2);
        m++;
      }
    // a field with a wall round it, over whatever ground there is, open toward the houses
    if (kind === "hamlet" && ["cottage", "log", "town", "north"].includes(style) && R(1470) < 0.7)
      for (let k = 0; k < 14; k++) {
        const side = R(1480 + k) < 0.5 ? -1 : 1,
          p = beside(way, 0.15 + 0.7 * R(1500 + k), side * (22 + 24 * R(1520 + k))),
          [nx, nz] = [3 + Math.floor(3 * R(1540 + k)), 2 + Math.floor(2.5 * R(1560 + k))],
          to = (u: number, v: number): [number, number] => [p.x + p.dx * u + p.dz * side * v, p.z + p.dz * u - p.dx * side * v],
          W = nx * 3,
          D = nz * 3;
        if (![[0, 0], [W, D], [-W, D], [W, -D], [-W, -D], [W, 0], [-W, 0], [0, D], [0, -D]].every(([u, v]) => { const [x, z] = to(u, v); return deep(x, z) < 0 && clearOfWay(lane, x, z, 6); }) || !free(p.x, p.z, Math.min(W, D) + 1)) continue;
        const seed = Math.floor(6 * R(1580)),
          facing = 6.283 * R(1581);
        // one or two hoeing, some way apart, much the same way round
        // (or sheep, instead)
        const sheep = R(1590) < 0.6;
        if (sheep) flocks.push({ group: [["sheep", 7, 15], ["sheep-brown", 1, 2]], x: p.x, z: p.z, ux: p.dx, uz: p.dz, along: W - 1.4, across: D - 1.4 });
        mown.push([p.x, p.z, 0.5 * (W + D) + 1, sheep ? 0.78 : 0.7]);
        for (let i = 0; i < 1 + Math.floor(1.8 * R(1582)) && !sheep; i++) {
          const [x, z] = to((R(1583 + i) - 0.5) * 2 * (W - 3.5), (i ? 0.45 : -0.35) * (D - 2)),
            a = facing + 0.5 * (R(1586 + i) - 0.5);
          folk.push({ kind: i === Math.floor(1.99 * R(1589)) ? "folk-hoe" : "folk-hoe-2", x, z, fx: Math.cos(a), fz: Math.sin(a) });
        }
        for (let e = 0; e < 4; e++) {
          const n = e % 2 ? nz : nx,
            gap = Math.floor(n * R(1590 + e));
          for (let i = 0; i < n; i++) {
            if (e === 0 && i === gap) continue;
            const s = -n * 3 + 6 * i,
              [ax, az] = e % 2 ? to(e === 1 ? W : -W, s) : to(s, e === 0 ? -D : D),
              [bx, bz] = e % 2 ? to(e === 1 ? W : -W, s + 6) : to(s + 6, e === 0 ? -D : D),
              [x, z] = [(ax + bx) / 2, (az + bz) / 2];
            if (!houses.every(([a, b, c]) => Math.hypot(a - x, b - z) > c + 3)) continue;
            // (it runs along its own z, which goes the other way from the world's)
            const ha = ground(ax, az),
              hb = ground(bx, bz);
            parts.push({ model: "fieldwall", seed: (seed + (i === 1 ? e : 0)) % 6, params: { span: 6.1, rise: hb - ha }, x, y: (ha + hb) / 2, z, fx: -(bz - az) / 6, fz: (bx - ax) / 6 });
            taken.push([x, z, 2.2]);
          }
        }
        // (nothing grows wild in it)
        taken.push([p.x, p.z, Math.min(W, D) - 1]);
        break;
      }
    // people: by a door, with their back to the wall; with pails, on the way to one; children between the houses
    const fronts = parts.filter((p) => p.model === home.model),
      stand = (kind: string, x: number, z: number, fx: number, fz: number, r = 0.6) => {
        const g = under(x, z, r);
        if (!g.dry || g.hi - g.lo > 0.5 || !clearOfWay(lane, x, z, 2.2)) return false;
        folk.push({ kind, x, z, fx, fz });
        taken.push([x, z, 0.2]);
        return true;
      };
    for (let i = 0, m = 0; i < fronts.length && m < (kind === "lone" ? 1 : 2); i++) {
      const p = fronts[i],
        off = home.row ? 0.9 : home.r + 0.3,
        side = (R(1610 + i) < 0.5 ? -1 : 1) * 1.5;
      if (R(1600 + i) < 0.55 && stand(m ? "folk-sit" : "folk-sit-2", p.x + p.fx * off - p.fz * side, p.z + p.fz * off + p.fx * side, p.fx, p.fz)) {
        mown.push([p.x + p.fx * (off + 1.5), p.z + p.fz * (off + 1.5), 4.6, 0.86]);
        // hens on the trodden ground before the door
        if (!m && R(1605) < 0.75) flocks.push({ group: [["hen", 2, 5], ["cock", 1, 1], ["hen-pale", 1, 3]], x: p.x + p.fx * (off + 2.6) + p.fz * side, z: p.z + p.fz * (off + 2.6) - p.fx * side, ux: 1, uz: 0, along: 4, across: 4 });
        m++;
      }
    }
    // and larger ones about the houses
    {
      const cattle = ({ cottage: [["cow", 1, 3], ["cow-pied", 1, 2]], log: [["cow-pied", 1, 2]], north: [["goat", 3, 6]], town: [["goat", 2, 5], ["goat-tawny", 1, 4]], mud: [["goat-tawny", 3, 7], ["goat", 1, 4]], ger: [["sheep", 8, 18], ["goat", 2, 5]], stilt: [["cow", 1, 3]] } as Record<string, [string, number, number][]>)[style];
      const beast = (group: [string, number, number][], chance: number, k0: number, from: number, to: number, room: number) => {
        for (let k = 0; k < 16 && R(k0) < chance; k++) {
          const [hx, hz, hr] = houses[Math.floor(R(k0 + 1 + k) * houses.length * 0.999)],
            a = 6.283 * R(k0 + 20 + k),
            d = hr + from + (to - from) * R(k0 + 40 + k),
            [x, z] = [hx + Math.cos(a) * d, hz + Math.sin(a) * d],
            g = under(x, z, 3);
          if (!g.dry || g.hi - g.lo > 1.6 || !free(x, z, 2.5) || !clearOfWay(lane, x, z, 5)) continue;
          flocks.push({ group, x, z, ux: 1, uz: 0, along: room, across: room });
          mown.push([x, z, room + 2, 0.55]);
          return;
        }
      };
      if (cattle && kind === "hamlet") beast(cattle, 0.7, 1760, 7, 24, 14);
      if (style !== "hide") beast([[R(1830) < 0.5 ? "donkey" : "donkey-pack", 1, 1]], 0.4, 1840, 2, 5, 3);
    }
    // a well, and somebody who draws water: in dry country with a long weighted pole, else with a rope under a small roof
    if (kind === "hamlet" && style !== "hide") {
      const pole = style === "mud" || style === "ger",
        r = pole ? 3.6 : 1.7;
      for (let q = 0; q < 50; q++) {
        const [hx, hz, hr] = houses[Math.floor(R(2000 + q) * houses.length * 0.999)],
          a = 6.283 * R(2060 + q),
          l = hr + r + 1 + 6 * R(2120 + q),
          x = hx + Math.cos(a) * l,
          z = hz + Math.sin(a) * l,
          g = under(x, z, r),
          // (seen from the side)
          b = Math.atan2(mz - z, mx - x) + (R(2180 + q) < 0.5 ? 1.57 : -1.57) + 0.5 * (R(2240 + q) - 0.5);
        if (!g.dry || g.hi - g.lo > (pole ? 0.3 : 0.22) || !free(x, z, r) || !clearOfWay(lane, x, z, r + 1.8)) continue;
        folk.push({ kind: pole ? "folk-sweep" : "folk-well", x, z, fx: Math.cos(b), fz: Math.sin(b) });
        taken.push([x, z, r + 0.6]);
        mown.push([x, z, r + 1.6, 0.8]);
        break;
      }
    }
    for (const [kind2, chance, n] of [["folk-pails", 0.5, 1], ["folk-child", 0.6, 2]] as [string, number, number][]) {
      if (kind === "lone" || R(1620 + n) > chance) continue;
      for (let k = 0; k < 14; k++) {
        const [hx, hz, hr] = houses[Math.floor(R(1630 + k + 20 * n) * houses.length * 0.999)],
          a = 6.283 * R(1670 + k + 20 * n),
          x = hx + Math.cos(a) * (hr + 2.5 + 4 * R(1710 + k)),
          z = hz + Math.sin(a) * (hr + 2.5 + 4 * R(1710 + k)),
          b = 6.283 * R(1730 + k);
        if (!free(x, z, 1.6) || !stand(kind2 + (n < 2 && R(1740) < 0.5 ? "-2" : ""), x, z, Math.cos(b), Math.sin(b), 1)) continue;
        if (n > 1) stand("folk-child-2", x - 1.5 * Math.cos(b) + 0.5 * Math.sin(b), z - 1.5 * Math.sin(b) - 0.5 * Math.cos(b), Math.cos(b), Math.sin(b));
        break;
      }
    }
    // what stands about: near a house, not in the way
    for (let k = 0, m = 0; k < 40 && m < (kind === "lone" ? 3 : 3 + homes); k++) {
      const [hx, hz, hr] = houses[Math.floor(R(900 + k) * houses.length * 0.999)],
        a = 6.283 * R(950 + k),
        what = home.extras[Math.floor(R(1000 + k) * home.extras.length * 0.999)],
        r = { washing: 2.9, netrack: 2.7, stall: 1.8, handcart: 1.4 }[what] ?? 0.9,
        x = hx + Math.cos(a) * (hr + r + 0.4 + 2 * R(1050 + k)),
        z = hz + Math.sin(a) * (hr + r + 0.4 + 2 * R(1050 + k)),
        g = under(x, z, r);
      if (!g.dry || g.hi - g.lo > 0.55 * r + 0.2 || !free(x, z, r) || !clearOfWay(lane, x, z, r + 1.3)) continue;
      const b = 6.283 * R(1100 + k);
      put({ model: what, seed: 1 + Math.floor(9000 * R(1150 + k)), params: {}, x, y: (g.lo + g.hi) / 2 - 0.03, z, fx: Math.cos(b), fz: Math.sin(b) }, r);
      m++;
    }
  }
  const all = parts.length ? parts : folk,
    x = all.reduce((a, p) => a + p.x, 0) / all.length,
    z = all.reduce((a, p) => a + p.z, 0) / all.length,
    y = ground(x, z),
    r = parts.reduce((a, p) => Math.max(a, Math.hypot(p.x - x, p.z - z)), 0) + 6,
    still = parts.filter((p) => !p.on),
    made = (l: Part[], d: (p: Part) => number) => merge(plan ? [] : l, d, x, y, z);
  return {
    kind, biome, x, y, z, r,
    near: made(still, (p) => p.fine ?? 1),
    far: made(still, () => 0),
    turns: parts.filter((p) => p.on).map((p) => {
      const { at, axis } = p.on!,
        turn = (a: number, d: number): [number, number] => [a * p.fx + d * p.fz, -a * p.fz + d * p.fx],
        [ax, az] = turn(at[0], at[2]),
        [dx, dz] = turn(axis[0], axis[2]);
      return { built: made([p], () => 1), at: [p.x - x + ax, p.y - y + at[1], -(p.z - z) + az], axis: [dx, axis[1], dz], speed: (p.model === "windsails" ? 0.55 : 0.42) * (0.85 + 0.3 * hash2(p.seed, 3, 811)) };
    }),
    clear: taken.map(([a, b, c]) => [a, b, c + 1.2]),
    smoke: smoke.map(([a, b, c, d]) => [a - x, b - y, -(c - z), d]),
    ...(kind === "mark" && of!.startsWith("wonder:") && { worth: [2.6, 900] as [number, number] }),
    kites: parts.filter((p) => p.model === "kitepost").map((p) => ({ at: [p.x - x, p.y - y, -(p.z - z)], seed: p.seed, long: Number(p.params?.long ?? 42), size: p.size ?? 1 })),
    floats: kind === "skystone",
    still: kind === "isle" || undefined,
    folk,
    flocks,
    mown,
    ...(kind === "bridge" ? { over: [way[0][0], way[0][1], way[1][0], way[1][1], parts[0].y] as Site["over"] } : {}),
  };
}
