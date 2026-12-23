// What people have built beside the way, and what floats over it: the artist's houses, boats and rocks (../concept/models), chosen by the country and stood on the land by rule,
// each site one mesh. Made by the worker; works.ts draws it. World metres: x east, z north.
import { BIOMES, ZONE } from "../../../engine/strata/biomes";
import { MODELS } from "../concept/models";
import { flues } from "../concept/models/house";
import { LANDS } from "../concept/models/painted-lands";
import type { MeshData, Params } from "../concept/models/types";
import { hash2 } from "../vista/common";
import { G, biomeAt, ground } from "../vista/land";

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
  /** Where nothing may grow: x, z, r. */
  clear: [number, number, number][];
  /** Chimneys, from the middle. */
  smoke: [number, number, number][];
  /** It hangs in the air. */
  floats: boolean;
}
interface Part {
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
  /** Near by, in how much detail (1). */
  fine?: number;
}
const srgb = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
function merge(parts: Part[], detail: (p: Part) => number, ox: number, oy: number, oz: number): Built {
  const all: { m: MeshData; p: Part }[] = parts.flatMap((p) => [(LANDS[p.model] ?? MODELS[p.model])(p.seed, { ...p.params, detail: detail(p) })].flat().map((m) => ({ m, p }))),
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
      leaf = m.kind === "foliage" ? 255 : 0,
      glow = m.kind === "emissive" ? 255 : 0;
    for (let i = 0; i < k; i++) {
      const [x, y, z] = [m.positions[i * 3], m.positions[i * 3 + 1], m.positions[i * 3 + 2]],
        [a, b, d] = m.normals ? [m.normals[i * 3], m.normals[i * 3 + 1], m.normals[i * 3 + 2]] : [0, 1, 0],
        j = v + i;
      o.pos[j * 3] = p.x - ox + e * (x * c - z * s);
      o.pos[j * 3 + 1] = p.y - oy + e * y;
      o.pos[j * 3 + 2] = -(p.z - oz) + e * (x * s + z * c);
      o.nor[j * 4] = Math.round(127 * (a * c - d * s)), (o.nor[j * 4 + 1] = Math.round(127 * b)), (o.nor[j * 4 + 2] = Math.round(127 * (a * s + d * c)));
      for (let q = 0; q < 3; q++) o.col[j * 3 + q] = Math.round(65535 * Math.min(1, srgb(Math.max(0, m.colors[i * 3 + q]))));
      o.more.set([leaf, Math.round(255 * Math.min(1, m.wind?.[i] ?? 0)), Math.round(255 * Math.min(1, m.open?.[i] ?? 1)), glow], j * 4);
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
/** What people build in a country: the model, its shape, how large its foot is. */
type Home = { model: string; params: Params[]; r: number; steep: number; along: number; extras: string[]; /** How many stand together. */ n?: [number, number]; /** Where its smoke comes out (m up), if it has no chimney of its own. */ top?: number };
const HOMES: Record<string, Home> = {
  cottage: { model: "house", params: [{ shape: "cottage" }, { shape: "cottage", roof: "thatch" }, { shape: "inn" }, { shape: "cottage" }], r: 4.4, steep: 1.7, along: 13, extras: ["washing", "handcart", "crates", "barrel", "pots"] },
  north: { model: "house", params: [{ shape: "cottage", roof: "shingle" }, { shape: "netloft", roof: "shingle" }, { shape: "cottage", roof: "slate" }], r: 4.2, steep: 1.7, along: 13, extras: ["crates", "barrel", "washing"] },
  ger: { model: "ger", params: [{}], r: 3.9, steep: 1, along: 15, extras: ["handcart", "crates", "washing"], n: [2, 6], top: 3.3 },
  mud: { model: "mudhouse", params: [{}], r: 4.8, steep: 1.3, along: 13, extras: ["barrel", "crates", "handcart", "pots"], n: [2, 6] },
  hide: { model: "hidetent", params: [{}], r: 3.8, steep: 1.1, along: 13, extras: ["crates"], n: [2, 5], top: 4.6 },
  log: { model: "logcabin", params: [{}], r: 4.6, steep: 1.3, along: 15, extras: ["barrel", "crates", "handcart"], n: [1, 4] },
  stilt: { model: "house", params: [{ shape: "stilt", roof: "thatch" }, { shape: "stilt", roof: "shingle" }], r: 3.8, steep: 2.4, along: 12, extras: ["creels", "washing", "netrack", "pots"] },
  town: { model: "townhouse", params: [{}], r: 3.4, steep: 2.6, along: 8.6, extras: ["pots", "handcart", "stall", "crates"] },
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
const clearOfWay = (way: [number, number][], x: number, z: number, r: number) => way.every(([a, b]) => Math.hypot(a - x, b - z) > r);

/** A site by a stretch of the way (`way`: points some 6 m apart), or none if the land has no room for it. `kind`: what is wanted, else what suits the country. */
export function site(way: [number, number][], seed: number, kind?: string): Site | undefined {
  const R = (k: number) => hash2(seed, k, 821),
    [mx, mz] = way[way.length >> 1],
    biome = biomeAt(mx, mz),
    zone = BIOMES[biome]?.zone ?? -1,
    parts: Part[] = [],
    taken: [number, number, number][] = [],
    smoke: [number, number, number][] = [],
    free = (x: number, z: number, r: number) => taken.every(([a, b, c]) => Math.hypot(a - x, b - z) > r + c);
  // (a floating rock is a wonder: two or three a day. It finds room anywhere, the others do not, so it is drawn far more often than its share of the tries)
  kind ??= R(0) < 0.035 ? "skystone" : R(0) < 0.46 ? "hamlet" : R(0) < 0.64 ? "lone" : "wayside";
  if (kind === "skystone") {
    const n = 1 + Math.floor(2.6 * R(1));
    for (let i = 0; i < n; i++) {
      const p = beside(way, 0.3 + 0.5 * R(10 + i), (R(20) < 0.5 ? -1 : 1) * (i ? -1 : 1) * (45 + 70 * R(30 + i))),
        size = (i ? 9 : 17) + 9 * R(40 + i),
        a = 6.283 * R(60 + i);
      parts.push({ model: "skystone", seed: seed + i, params: { size, trees: R(70 + i) < 0.85 ? 1 : 0 }, x: p.x, y: Math.max(ground(p.x, p.z), ground(mx, mz)) + size * 1.5 + 12 + 18 * R(50 + i), z: p.z, fx: Math.cos(a), fz: Math.sin(a), fine: i ? 1 : 2 });
    }
  } else if (kind === "wayside") {
    const l = WAYSIDE[zone];
    if (!l) return undefined;
    const what = l[Math.floor(R(1) * l.length * 0.999)],
      r = { ruin: 4, standing: 2.6, shrine: 1.4, cairn: 1.4 }[what]!;
    for (let k = 0; k < 40 && !parts.length; k++) {
      const side = R(100 + k) < 0.5 ? -1 : 1,
        p = beside(way, 0.2 + 0.6 * R(200 + k), side * (r + 3 + (what === "ruin" ? 22 : 9) * R(300 + k) ** 1.3)),
        g = under(p.x, p.z, r);
      if (!g.dry || g.hi - g.lo > 0.5 * r + 0.3 || !clearOfWay(way, p.x, p.z, r + 1.8)) continue;
      const a = Math.atan2(p.dx * side, -p.dz * side) + 0.9 * (R(400 + k) - 0.5);
      parts.push({ model: what, seed: Math.floor(6 * R(2)), params: { lit: 1 }, x: p.x, y: g.lo * 0.6 + g.hi * 0.4, z: p.z, fx: Math.cos(a), fz: Math.sin(a), fine: 2, size: what === "ruin" ? 1.15 : 1.1 });
      taken.push([p.x, p.z, r]);
    }
    if (!parts.length) return undefined;
  } else {
    const l = HOME[zone] ?? [],
      home = HOMES[l[Math.floor(R(3) * l.length * 0.999)] ?? ""];
    if (!home) return undefined;
    const [least, most] = home.n ?? [3, 7],
      n = kind === "lone" ? 1 : Math.max(2, least) + Math.floor((most - Math.max(2, least) + 0.99) * R(1)),
      side0 = R(2) < 0.5 ? -1 : 1,
      put = (p: Part, r: number, smokes = false) => {
        parts.push(p);
        taken.push([p.x, p.z, r]);
        if (smokes)
          for (const [a, b, c] of flues(p.seed, p.params)) smoke.push([p.x + a * p.fx - c * p.fz, p.y + b, p.z + a * p.fz + c * p.fx]);
      };
    let homes = 0;
    for (let k = 0; k < n * 14 && homes < n; k++) {
      const side = kind === "lone" ? side0 : R(100 + k) < 0.68 ? side0 : -side0,
        p = beside(way, 0.5 + ((homes % 2 ? 1 : -1) * (Math.ceil(homes / 2) * home.along + 5 * R(200 + k))) / (6 * way.length), side * (home.r + 5.5 + (kind === "lone" ? 26 : 15) * R(300 + k))),
        g = under(p.x, p.z, home.r);
      if (!g.dry || g.hi - g.lo > home.steep || !free(p.x, p.z, home.r + 0.8) || !clearOfWay(way, p.x, p.z, home.r + 2.6)) continue;
      // (its front to the way, a little askew)
      const a = Math.atan2(p.dx * side, -p.dz * side) + 0.5 * (R(400 + k) - 0.5) + (R(500 + k) < 0.25 ? 1.57 : 0),
        params = { ...home.params[Math.floor(R(600 + k) * home.params.length * 0.999)], lit: 0.5 };
      put({ model: home.model, seed: LANDS[home.model] ? Math.floor(6 * R(700 + k)) : 1 + Math.floor(9000 * R(700 + k)), params, x: p.x, y: g.lo * 0.75 + g.hi * 0.25, z: p.z, fx: Math.cos(a), fz: Math.sin(a), fine: LANDS[home.model] ? 2 : 1 }, home.r, home.model === "house" && R(800 + k) < 0.8);
      if (home.top && R(850 + k) < 0.7) smoke.push([p.x, g.lo * 0.75 + g.hi * 0.25 + home.top, p.z]);
      homes++;
    }
    if (!homes || (kind === "hamlet" && homes < 2)) return undefined;
    // what stands about: near a house, not in the way
    const houses = taken.slice();
    for (let k = 0, m = 0; k < 40 && m < (kind === "lone" ? 3 : 3 + homes); k++) {
      const [hx, hz, hr] = houses[Math.floor(R(900 + k) * houses.length * 0.999)],
        a = 6.283 * R(950 + k),
        what = home.extras[Math.floor(R(1000 + k) * home.extras.length * 0.999)],
        r = { washing: 2.9, netrack: 2.7, stall: 1.8, handcart: 1.4 }[what] ?? 0.9,
        x = hx + Math.cos(a) * (hr + r + 0.4 + 2 * R(1050 + k)),
        z = hz + Math.sin(a) * (hr + r + 0.4 + 2 * R(1050 + k)),
        g = under(x, z, r);
      if (!g.dry || g.hi - g.lo > 0.55 * r + 0.2 || !free(x, z, r) || !clearOfWay(way, x, z, r + 1.3)) continue;
      const b = 6.283 * R(1100 + k);
      put({ model: what, seed: 1 + Math.floor(9000 * R(1150 + k)), params: {}, x, y: (g.lo + g.hi) / 2 - 0.03, z, fx: Math.cos(b), fz: Math.sin(b) }, r);
      m++;
    }
  }
  const x = parts.reduce((a, p) => a + p.x, 0) / parts.length,
    z = parts.reduce((a, p) => a + p.z, 0) / parts.length,
    y = ground(x, z),
    r = parts.reduce((a, p) => Math.max(a, Math.hypot(p.x - x, p.z - z)), 0) + 6;
  return {
    kind, biome, x, y, z, r,
    near: merge(parts, (p) => p.fine ?? 1, x, y, z),
    far: merge(parts, () => 0, x, y, z),
    clear: taken.map(([a, b, c]) => [a, b, c + 1.2]),
    smoke: smoke.map(([a, b, c]) => [a - x, b - y, -(c - z)]),
    floats: kind === "skystone",
  };
}
