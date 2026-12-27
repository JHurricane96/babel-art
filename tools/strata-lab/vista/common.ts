// Vista's common pieces: the three grids the land is sampled into (a 2 m and a 16 m grid laid
// over the place being walked, a 100 m grid over the whole world), noise, the kinds of ground and
// of tree, and walking a route.
//
// Metres throughout: x east, z north, y up.

export interface GridSpec {
  x0: number;
  z0: number;
  cell: number;
  n: number;
}
export const FINE: GridSpec = { x0: 0, z0: 0, cell: 2, n: 2048 };
export const MID: GridSpec = { x0: -14000, z0: -12000, cell: 16, n: 2048 };
export const FAR: GridSpec = { x0: -40000, z0: -30000, cell: 96, n: 1024 };
export const GRIDS = [FINE, MID, FAR];
/** Lay the grids over a world `size` metres a side: the far grid over all of it, the mid and fine
 * grids centred on (x, z), kept inside the world. */
export function placeGrids(x: number, z: number, size: number) {
  FAR.x0 = 0;
  FAR.z0 = 0;
  FAR.cell = size / FAR.n;
  for (const g of [MID, FINE]) {
    const span = g.cell * g.n;
    g.x0 = Math.min(size - span, Math.max(0, x - span / 2));
    g.z0 = Math.min(size - span, Math.max(0, z - span / 2));
  }
}

// ---- Noise -------------------------------------------------------------------------
export function hash2(ix: number, iz: number, s: number) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export function vnoise(x: number, z: number, s: number) {
  const ix = Math.floor(x),
    iz = Math.floor(z),
    fx = x - ix,
    fz = z - iz,
    u = fx * fx * (3 - 2 * fx),
    v = fz * fz * (3 - 2 * fz),
    a = hash2(ix, iz, s),
    b = hash2(ix + 1, iz, s),
    c = hash2(ix, iz + 1, s),
    d = hash2(ix + 1, iz + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
/** Two noises at one place, `vnoise(x, z, s)` and `vnoise(x, z, t)`, into PAIR: what both share is reckoned once. (Where a border wanders is asked for at every point of the land, a noise for each of its two ways.) */
export const PAIR = new Float64Array(2);
export function pair(x: number, z: number, s: number, t: number) {
  const ix = Math.floor(x),
    iz = Math.floor(z),
    fx = x - ix,
    fz = z - iz,
    u = fx * fx * (3 - 2 * fx),
    v = fz * fz * (3 - 2 * fz),
    a = hash2(ix, iz, s),
    b = hash2(ix + 1, iz, s),
    c = hash2(ix, iz + 1, s),
    d = hash2(ix + 1, iz + 1, s),
    e = hash2(ix, iz, t),
    f = hash2(ix + 1, iz, t),
    g = hash2(ix, iz + 1, t),
    h = hash2(ix + 1, iz + 1, t);
  PAIR[0] = a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  PAIR[1] = e + (f - e) * u + (g - e) * v + (e - f - g + h) * u * v;
}
export function fbm(x: number, z: number, s: number, oct: number) {
  let t = 0,
    a = 0.5,
    f = 1,
    n = 0;
  for (let i = 0; i < oct; i++) {
    t += a * vnoise(x * f, z * f, s + i * 17);
    n += a;
    a *= 0.5;
    f *= 2.03;
  }
  return t / n;
}
/**
 * Math.hypot as V8 computes it (each value scaled by the largest, squared and summed with Kahan's
 * compensation, the root taken and scaled back): the same bits, but inlined, so several times
 * faster (V8 does not inline Math.hypot). For finite values; others go to Math.hypot.
 */
export function hypot2(a: number, b: number) {
  a = Math.abs(a);
  b = Math.abs(b);
  const m = a > b ? a : b;
  if (!(m > 0 && m < Infinity) || b !== b) return Math.hypot(a, b);
  const x = a / m,
    y = b / m;
  return Math.sqrt(x * x + y * y) * m;
}
export function hypot3(a: number, b: number, c: number) {
  a = Math.abs(a);
  b = Math.abs(b);
  c = Math.abs(c);
  let m = a > b ? a : b;
  if (c > m) m = c;
  if (!(m > 0 && m < Infinity) || a !== a || b !== b || c !== c) return Math.hypot(a, b, c);
  const x = a / m,
    y = b / m,
    z = c / m,
    s1 = x * x,
    q = y * y,
    s2 = s1 + q,
    comp = s2 - s1 - q;
  return Math.sqrt(s2 + (z * z - comp)) * m;
}
export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export function mulberry(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The route walked at the place being visited (main.ts plans it). */
export const ROUTE: [number, number][] = [];

/** Distance from (x, z) to a polyline, and where along it (segment, fraction). */
export const near = { d: 0, i: 0, t: 0 };
export function nearest(pts: number[][], x: number, z: number) {
  let best = 1e18;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0],
      az = pts[i][1],
      vx = pts[i + 1][0] - ax,
      vz = pts[i + 1][1] - az,
      L2 = vx * vx + vz * vz;
    let t = ((x - ax) * vx + (z - az) * vz) / L2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = ax + vx * t - x,
      pz = az + vz * t - z,
      d2 = px * px + pz * pz;
    if (d2 < best) {
      best = d2;
      near.i = i;
      near.t = t;
    }
  }
  near.d = Math.sqrt(best);
  return near.d;
}

// ---- What the ground is -------------------------------------------------------------------
export const KIND = {
  GRASS: 0,
  ALPINE: 1,
  FOREST: 2,
  CONIFER: 3,
  ROCK: 4,
  SCREE: 5,
  SNOW: 6,
  RIVER: 7,
  LAKE: 8,
  PATH: 9,
  SHORE: 10,
  SAND: 11,
  /** Only on the painted page (../painted/regions.ts). */
  LAVA: 12,
  /** Water as still as glass. */
  STILL: 13,
  /** Such water in a field: beside its depth it is known how far its edge is. */
  POOL: 14,
} as const;
export const KIND_COUNT = 12;

/** The trees Vista draws (trees.ts): heights in metres, how many drawings, leaf and bark colours,
 * whether the leaves turn in autumn (a few clumps, or "whole": the larch and the willow, whose clumps
 * are tiers or hanging boughs, so turning some would stripe them; they turn all over, gold). Slot names are `${name} ${drawing}`, so a name is one word.
 * The common forest trees have six drawings each, so a wood of one kind does not repeat itself. */
export const TREE_KINDS: { name: string; h: [number, number]; n: number; leaf: string; bark: string; turns?: true | "whole" }[] = [
  { name: "oak", h: [13, 21], n: 6, leaf: "#4a7428", bark: "#5a4636", turns: true },
  { name: "beech", h: [18, 28], n: 6, leaf: "#5d8a2e", bark: "#8a8478", turns: true },
  { name: "maple", h: [11, 17], n: 6, leaf: "#527c2a", bark: "#5e4c3e", turns: true },
  { name: "birch", h: [12, 19], n: 6, leaf: "#86a23e", bark: "#e4e0d4", turns: true },
  { name: "spruce", h: [17, 30], n: 6, leaf: "#24402f", bark: "#4a3a2e" },
  { name: "fir", h: [15, 26], n: 6, leaf: "#2a4a3a", bark: "#4a3a30" },
  { name: "pine", h: [13, 22], n: 6, leaf: "#2f4a2c", bark: "#9a6040" },
  { name: "stone-pine", h: [10, 18], n: 2, leaf: "#35552e", bark: "#8a5a3a" },
  { name: "larch", h: [16, 28], n: 6, leaf: "#6a9a3c", bark: "#6a4a36", turns: "whole" },
  { name: "palm", h: [10, 20], n: 3, leaf: "#4f7f2f", bark: "#8a7a62" },
  { name: "fan-palm", h: [8, 16], n: 2, leaf: "#5a8236", bark: "#7a6a54" },
  { name: "acacia", h: [6, 11], n: 3, leaf: "#5c7a30", bark: "#5a4a3a" },
  { name: "juniper", h: [3, 7], n: 3, leaf: "#3f5c44", bark: "#6a4a38" },
  { name: "cypress", h: [12, 22], n: 2, leaf: "#2c4a2e", bark: "#5a4636" },
  { name: "poplar", h: [18, 30], n: 6, leaf: "#5e8a30", bark: "#8a8478", turns: true },
  { name: "willow", h: [9, 15], n: 2, leaf: "#7a9a3a", bark: "#5e5040", turns: "whole" },
  { name: "olive", h: [4, 8], n: 2, leaf: "#7a8a5e", bark: "#6a6050" },
  { name: "baobab", h: [10, 18], n: 2, leaf: "#5a7a30", bark: "#9a8a7a" },
  { name: "joshua-tree", h: [4, 9], n: 2, leaf: "#6a7a3a", bark: "#6a5a48" },
  { name: "tree-fern", h: [3, 7], n: 2, leaf: "#4f8a34", bark: "#4a3a2a" },
  { name: "banana", h: [3, 6], n: 2, leaf: "#6a9a34", bark: "#6a7a3a" },
  { name: "snag", h: [8, 18], n: 2, leaf: "#4a5a30", bark: "#8a8274" },
];
/** The trees the biomes name (biomes.ts `trees`), as what Vista draws for them. */
export const TREE_OF: Record<string, string> = {
  oak: "oak", "cork oak": "oak", fig: "oak", beech: "beech", kapok: "beech", "canopy tree": "beech", teak: "beech",
  maple: "maple", alder: "maple", mangrove: "maple", birch: "birch", aspen: "birch", spruce: "spruce", fir: "fir", redwood: "fir",
  pine: "pine", "stone pine": "stone-pine", larch: "larch", palm: "palm", "fan palm": "fan-palm", acacia: "acacia",
  "dragon tree": "acacia", juniper: "juniper", cypress: "cypress", poplar: "poplar", bamboo: "poplar", willow: "willow",
  olive: "olive", baobab: "baobab", "joshua tree": "joshua-tree", "tree fern": "tree-fern", banana: "banana", snag: "snag",
};

/** Bushes by species (what each biome grows: BUSHES_OF): heights in metres (none: the drawing's
 * own, as for sage and rosettes), how many drawings, the leaf colour (each plant one of 16 shades
 * of it, whatever the biome), and the old drawing that stands in, at the species' size and colour,
 * until the species has a recipe live (art/). The leaf colours are the sprite artist's to change. */
export const BUSH_KINDS: { name: string; h?: [number, number]; n: number; leaf: string; stand: "shrub" | "shrub2" | "sage" | "rosette" }[] = [
  { name: "sage", n: 3, leaf: "#7e8a76", stand: "sage" },
  { name: "rosette", n: 3, leaf: "#6a7a5c", stand: "rosette" },
  { name: "gorse", h: [0.6, 1.8], n: 3, leaf: "#38562a", stand: "shrub2" },
  { name: "mastic", h: [1, 2.5], n: 3, leaf: "#46592f", stand: "shrub" },
  { name: "lavender", h: [0.3, 0.7], n: 3, leaf: "#8d9b84", stand: "sage" },
  { name: "rabbitbrush", h: [0.5, 1.3], n: 3, leaf: "#869468", stand: "sage" },
  { name: "thornbush", h: [1.5, 3.5], n: 3, leaf: "#74865a", stand: "shrub" },
  { name: "dwarf-birch", h: [0.3, 1], n: 3, leaf: "#607e38", stand: "shrub2" },
  { name: "mountain-pine", h: [1, 2.5], n: 3, leaf: "#2c4e38", stand: "shrub" },
  { name: "bramble", h: [0.5, 1.3], n: 3, leaf: "#33582a", stand: "shrub2" },
  { name: "lantana", h: [0.8, 1.8], n: 3, leaf: "#4c8636", stand: "shrub2" },
  { name: "aroid", h: [0.8, 1.8], n: 3, leaf: "#3f8a3a", stand: "rosette" },
  { name: "bilberry", h: [0.15, 0.4], n: 3, leaf: "#5a8a34", stand: "shrub2" },
  { name: "juniper-shrub", h: [0.5, 1.5], n: 3, leaf: "#4a6656", stand: "shrub2" },
  { name: "alder", h: [2, 4], n: 3, leaf: "#3a5a2c", stand: "shrub" },
  { name: "alpine-rose", h: [0.4, 0.9], n: 3, leaf: "#34502c", stand: "shrub2" },
  { name: "holly", h: [2, 5], n: 3, leaf: "#2a4a28", stand: "shrub" },
  { name: "hazel", h: [2, 5], n: 3, leaf: "#5a7e32", stand: "shrub" },
  { name: "hawthorn", h: [2, 4.5], n: 3, leaf: "#4f7030", stand: "shrub" },
  { name: "wild-rose", h: [0.8, 2], n: 3, leaf: "#4f6e34", stand: "shrub2" },
  { name: "oleander", h: [1.5, 3.5], n: 3, leaf: "#566e48", stand: "shrub" },
  { name: "saltbush", h: [0.3, 1], n: 3, leaf: "#8a9488", stand: "sage" },
  { name: "creosote", h: [1, 2.2], n: 3, leaf: "#6e7a3a", stand: "shrub2" },
  { name: "brittlebush", h: [0.4, 0.9], n: 3, leaf: "#9aa088", stand: "sage" },
  { name: "willow-scrub", h: [0.6, 2], n: 3, leaf: "#6a7e58", stand: "shrub2" },
  { name: "palmetto", h: [1, 2.5], n: 3, leaf: "#4a7a3a", stand: "rosette" },
];
/** The bushes each biome grows (by biome name), with weights, as Vista draws them: species from
 * BUSH_KINDS, heather and ferns. (biomes.ts names its bushes more loosely, "bush" for any.) A biome
 * not listed grows its zone's bush (BUSH_OF_ZONE) where biomes.ts says "bush". */
export const BUSHES_OF: Record<string, string> = {
  "Moss and sedge tundra": "heather 1, dwarf-birch 1, bilberry 1",
  "Lichen tundra": "dwarf-birch 1, bilberry 1",
  "Permafrost bog": "bilberry 2, dwarf-birch 1",
  "Shrub tundra": "dwarf-birch 3, willow-scrub 2, heather 1",
  "Spruce forest": "bilberry 2, fern 1",
  Bog: "heather 2, bilberry 1",
  "Birch and alder valley": "alder 2, fern 1",
  Treeline: "mountain-pine 2, alpine-rose 1, juniper-shrub 1",
  "Oak and beech woods": "holly 1, hazel 1, bramble 1, fern 2",
  "Temperate rainforest": "fern 3, bilberry 1",
  "Heath and moor": "heather 4, gorse 1.5, bilberry 1",
  "Bracken and bluebell glades": "fern 3, bramble 1",
  "Fen and reedbed": "willow-scrub 1",
  "Sea cliffs and coastal grass": "gorse 1, heather 1",
  "Sea cliffs": "gorse 2, heather 1",
  "Fjord": "heather 1, bilberry 1",
  "Great canyon": "sage 2, rabbitbrush 2, juniper-shrub 1",
  "Cavern woods": "fern 1",
  "High meadows": "heather 2, juniper-shrub 2, bilberry 1",
  "Misty moor": "heather 6, bilberry 1",
  "Flooded forest": "fern 1",
  "Floating islands": "heather 1, wild-rose 1, juniper-shrub 1",
  "Cloud valley": "fern 1",
  "Oak and maple woods": "hazel 1, hawthorn 1, fern 1",
  "Birch and aspen groves": "wild-rose 1, fern 1",
  Prairie: "wild-rose 1",
  "Limestone grassland": "hawthorn 1, juniper-shrub 1",
  "Dense scrub": "mastic 2, lavender 2, rosette 0.3",
  "Evergreen oak woodland": "mastic 1, lavender 1",
  "Bare limestone and herbs": "lavender 3, rosette 0.5",
  "Pine woods on sand": "mastic 1, lavender 1",
  "Oleander gully": "oleander 3, mastic 1",
  "Steppe in flower": "rabbitbrush 1, sage 1",
  "Grass steppe": "sage 1, rabbitbrush 1",
  Sagebrush: "sage 4, rabbitbrush 1",
  "Salt steppe": "saltbush 2, sage 0.5",
  "Silt bluffs and ravines": "sage 1, saltbush 1",
  "Gravel plain": "creosote 2, brittlebush 1, rosette 0.5",
  "Dry wash with acacias": "brittlebush 1, creosote 1, rosette 0.5",
  Oasis: "oleander 1, rosette 1",
  "Tree savanna": "thornbush 1",
  "Thorn scrub": "thornbush 2, rosette 1",
  "Dry deciduous forest": "lantana 2",
  "Bamboo thickets": "fern 1, lantana 1",
  "Red laterite scrub": "lantana 2, thornbush 1, rosette 1",
  "Vine tangle and wild bananas": "fern 3, aroid 1",
  "Lowland rainforest": "fern 3, aroid 1, palmetto 1",
  // the painted page's regions
  "Red rock towers": "sage 1, rabbitbrush 1, creosote 1, brittlebush 1, rosette 0.5",
  "Golden plains": "rabbitbrush 1",
  "Jungle towers": "fern 2, aroid 2, palmetto 1, lantana 1",
  "Giant forest": "fern 4, holly 0.4, bilberry 1, bramble 0.6",
  "Red maple lakes": "hazel 0.8, wild-rose 1, hawthorn 0.5, bramble 0.7, fern 1",
  "Poppy hills": "wild-rose 1, lavender 1",
  "Green hills": "wild-rose 1, hawthorn 0.6, lavender 1",
};
/** Rocks by what they are made of: the shapes a rock takes come from the bedrock under it
 * (world2d ROCKS, by index), in five families, each with its own drawings where the artist has made
 * them (kind `${role}-${lithology}`, as "boulder-granite"), else the plain role's. */
export const LITHOLOGIES = ["granite", "sandstone", "limestone", "basalt", "shale"] as const;
export const LITHOLOGY_OF_ROCK: Record<string, (typeof LITHOLOGIES)[number]> = {
  "Basement gneiss": "granite",
  Granite: "granite",
  Basalt: "basalt",
  "Volcanic ash": "sandstone",
  Limestone: "limestone",
  Shale: "shale",
  Sandstone: "sandstone",
  Mudstone: "shale",
  "Red beds": "sandstone",
  "Dune sandstone": "sandstone",
  Coal: "shale",
  Conglomerate: "sandstone",
  "Glacial till": "granite",
  Salt: "limestone",
  "Gravel and silt": "granite",
};

// ---- Walking the route ----------------------------------------------------------------------
export function cumulative(pts: [number, number][]) {
  const c = [0];
  for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return c;
}
export function along(pts: [number, number][], cum: number[], s: number) {
  const total = cum[cum.length - 1];
  if (s < 0) s = 0;
  if (s > total) s = total;
  // (Binary search: a day's walk has thousands of points.)
  let i = 0,
    hi = cum.length - 1;
  while (hi - i > 1) {
    const m = (i + hi) >> 1;
    if (cum[m] < s) i = m;
    else hi = m;
  }
  i = Math.min(i, Math.max(0, cum.length - 2));
  const L = cum[i + 1] - cum[i],
    t = L > 0 ? (s - cum[i]) / L : 0,
    a = pts[i],
    b = pts[i + 1];
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, i, hx: (b[0] - a[0]) / L, hz: (b[1] - a[1]) / L };
}
