// Vista's land: a generated world (engine/strata/world2d.ts) as heights, water, ground and trees at
// any point, in metres.
//
// The world is a map of 512 cells of 200 m; Vista draws down to 2 m. In between:
// - heights: the world's, interpolated smoothly, with relief added in proportion to how rugged the
//   world is there (crags in the mountains, swells on the plains), quieted near water so rivers and
//   shores stay level; and rock standing out, as a game world has it: mesas and buttes in the dry
//   lands, crags and tors elsewhere, and in patches the land stepped into benches and cliffs where
//   its beds show;
// - rivers: the world's drainage, traced where enough water gathers, smoothed into curves and cut
//   as channels with a flat floodplain, wider downstream;
// - lakes and the sea at the world's levels;
// - ground: the world's biome at each point (its borders wander), and from the biome's look, the
//   slope and the height, what kind of ground it is and how wooded; which trees grow there.
//
// Vista's axes: x east, z north (the world map's rows run south, so they are turned over).
import { BIOMES as BIOME_DEFS, ZONE } from "../../../engine/strata/biomes";
import { WATER, type World2D } from "../../../engine/strata/world2d";
import { Bench, type Climb } from "./bench";
import { LEDGE, type Top } from "./aloft";
import { Cut, type Gorge } from "./gorge";
import { PAIR, pair, KIND, TREE_KINDS, TREE_OF, fbm, hash2, smooth, vnoise } from "./common";

export interface Place {
  name: string;
  x: number;
  z: number;
}
export interface LandData {
  seed: number;
  n: number;
  cell: number;
  h: Float32Array;
  /** Water surface per world cell (lake or sea level), or -1e9. */
  wet: Float32Array;
  sea: Uint8Array;
  biome: Uint8Array;
  zone: Uint8Array;
  /** How rugged (0 plains .. 1 crags). */
  rough: Float32Array;
  /** The rock at the surface per world cell (world2d ROCKS: a bedrock, or SEDIMENT). */
  rock: Uint8Array;
  /** River segments, 7 floats each: ax, az, bx, bz, level at a, level at b, half-width. */
  rivers: Float32Array;
  places: Place[];
  /** Which region each cell lies in, if the land has any (../painted/regions.ts). */
  region?: Uint8Array;
  /** The day's way over it, if it has been chosen with the land (../painted/regions.ts, Route). */
  route?: { coarse: [number, number][]; coarseAt: number[]; from: number; parts: { region: number; to: number }[]; led?: [number, number][] };
  /** Paths cut into it, each up to a high place of the day's walk (../painted/climb.ts). */
  climbs?: Climb[];
  /** Where the road goes up or down too steeply, the land is eased under it (../painted/eased.ts): paths, as the climbs have. */
  eased?: Climb["path"][];
  /** A gorge cut into it across the road, for a trunk to lie over (../painted/road.ts). */
  gorge?: Gorge;
  /** Where its road goes through the rice (world metres, piece by piece): a dry bank lies under it there (../painted/regions.ts, `cutInto`). */
  dams?: [number, number][][];
  /** Which of its tries the layout of a land is that is made anew each day, by the land's name (../painted/lands/score.ts). */
  scores?: Record<string, number>;
  /** What setLand works out from the rest (kept with the land once worked out, so the threads it
   * is sent to need not work it out again). */
  derived?: { terr: Float32Array; mesa: Float32Array; bucketN: number; bucketStart: Int32Array; bucketList: Int32Array };
}

const smoothChain = (pts: number[][]) => {
  let p = pts;
  for (let it = 0; it < 2; it++) {
    const q: number[][] = [p[0]];
    for (let k = 0; k < p.length - 1; k++) {
      const [ax, az, al, aw] = p[k],
        [bx, bz, bl, bw] = p[k + 1];
      q.push([0.75 * ax + 0.25 * bx, 0.75 * az + 0.25 * bz, 0.75 * al + 0.25 * bl, 0.75 * aw + 0.25 * bw]);
      q.push([0.25 * ax + 0.75 * bx, 0.25 * az + 0.75 * bz, 0.25 * al + 0.75 * bl, 0.25 * aw + 0.75 * bw]);
    }
    q.push(p[p.length - 1]);
    p = q;
  }
  return p;
};

/** What Vista needs from a world (made once, in the main thread, then sent to the workers). */
export function landFromWorld(w: World2D): LandData {
  const n = w.n,
    cell = w.cell,
    N = n * n,
    wet = new Float32Array(N).fill(-1e9),
    rough = new Float32Array(N),
    X = (c: number) => ((c % n) + 0.5) * cell,
    Z = (c: number) => (n - Math.floor(c / n) - 0.5) * cell;
  for (let i = 0; i < N; i++) {
    if (w.sea[i]) wet[i] = 0;
    else if (w.lake[i] > 0) wet[i] = w.h[i] + w.lake[i];
    const x = i % n,
      y = (i / n) | 0;
    let lo = 1e9,
      hi = -1e9;
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const v = w.h[Math.min(n - 1, Math.max(0, y + dy)) * n + Math.min(n - 1, Math.max(0, x + dx))];
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
    rough[i] = Math.min(1, Math.max(0, (hi - lo - 40) / 900));
  }
  // Rivers: chains down the drainage from where enough water gathers; smoothed; level a little
  // under the world's valley floor; wider as they grow.
  const F = 2.5e7,
    on = (c: number) => c >= 0 && w.flow[c] > F && !w.sea[c] && !(w.lake[c] > 0),
    seen = new Uint8Array(N),
    order = Array.from({ length: N }, (_, i) => i).filter(on).sort((a, b) => w.flow[a] - w.flow[b]),
    segs: number[] = [];
  for (const c0 of order) {
    if (seen[c0]) continue;
    const pts: number[][] = [];
    let c = c0;
    for (;;) {
      seen[c] = 1;
      pts.push([X(c), Z(c), w.h[c] - 1, Math.min(28, 2 + 2.2 * Math.sqrt(w.flow[c] / F))]);
      const r = w.rec[c];
      if (r < 0) break;
      if (!on(r) || seen[r]) {
        // Into a lake, the sea, or a river already traced: end there.
        pts.push([X(r), Z(r), Math.min(w.h[r] - 1, pts[pts.length - 1][2]), pts[pts.length - 1][3]]);
        break;
      }
      c = r;
    }
    if (pts.length < 2) continue;
    // Downhill all the way (a level never rises downstream).
    for (let k = 1; k < pts.length; k++) pts[k][2] = Math.min(pts[k][2], pts[k - 1][2]);
    const sm = smoothChain(pts);
    for (let k = 0; k < sm.length - 1; k++) segs.push(sm[k][0], sm[k][1], sm[k + 1][0], sm[k + 1][1], sm[k][2], sm[k + 1][2], (sm[k][3] + sm[k + 1][3]) / 2);
  }
  // Places to visit: where the most lies within a walk: several biomes, a rise and fall of the land,
  // some water, rock. Spots a km or so apart are scored; the best are taken, well apart, those of a
  // climate not yet visited first; each named for what grows most there.
  // (Distances in cells of a 512 map, ~200 m, scaled to this one's.)
  const sc = n / 512,
    cands: { c: number; score: number; zone: number; names: number[] }[] = [],
    RAD = Math.max(3, Math.round(10 * sc)),
    ds = RAD >= 6 ? 2 : 1,
    edge = Math.max(RAD + 1, Math.round(14 * sc)),
    stepC = Math.max(1, Math.round(6 * sc));
  for (let y = edge; y < n - edge; y += stepC)
    for (let x = edge; x < n - edge; x += stepC) {
      const c0 = y * n + x;
      if (w.sea[c0] || w.lake[c0] > 0 || w.biome[c0] === WATER) continue;
      const count = new Map<number, number>();
      let dry = 0,
        wetN = 0,
        lo = 1e9,
        hi = -1e9,
        rg = 0;
      for (let dy = -RAD; dy <= RAD; dy += ds)
        for (let dx = -RAD; dx <= RAD; dx += ds) {
          if (dx * dx + dy * dy > RAD * RAD) continue;
          const c = (y + dy) * n + x + dx;
          if (w.sea[c] || w.lake[c] > 0 || w.biome[c] === WATER) {
            wetN++;
            continue;
          }
          dry++;
          count.set(w.biome[c], (count.get(w.biome[c]) ?? 0) + 1);
          lo = Math.min(lo, w.h[c]);
          hi = Math.max(hi, w.h[c]);
          rg += rough[c];
        }
      if (dry < (dry + wetN) * 0.65) continue;
      const ranked = [...count].sort((p, q) => q[1] - p[1]),
        many = ranked.filter(([, k]) => k >= dry * 0.06).length,
        wf = wetN / (dry + wetN),
        score = many + Math.min(3, (hi - lo) / 300) + (wf > 0.02 ? 1.2 : 0) + (2 * rg) / dry;
      cands.push({ c: c0, score, zone: BIOME_DEFS[ranked[0][0]].zone, names: ranked.slice(0, 2).map(([b]) => b) });
    }
  cands.sort((p, q) => q.score - p.score);
  const places: Place[] = [],
    zones = new Set<number>(),
    groups = new Set<number>(),
    // Cold, temperate, dry, hot and wet: one of each first if there is one.
    groupOf = (z: number) =>
      z === ZONE.ICE || z === ZONE.TUNDRA || z === ZONE.ALPINE || z === ZONE.BOREAL ? 0
      : z === ZONE.STEPPE || z === ZONE.DESERT || z === ZONE.SALT_FLAT || z === ZONE.SAVANNA ? 2
      : z === ZONE.MONSOON || z === ZONE.RAINFOREST ? 3 : 1,
    taken: number[] = [];
  for (let k = 0; k < 8; k++) {
    let best: (typeof cands)[number] | null = null,
      bs = -1e9;
    for (const cd of cands) {
      const cx = cd.c % n,
        cy = Math.floor(cd.c / n);
      if (taken.some((t) => Math.hypot((t % n) - cx, Math.floor(t / n) - cy) < 60 * sc)) continue;
      const v = cd.score + (zones.has(cd.zone) ? 0 : 1.5) + (groups.has(groupOf(cd.zone)) ? 0 : 4);
      if (v > bs) (bs = v), (best = cd);
    }
    if (!best) break;
    taken.push(best.c);
    zones.add(best.zone);
    groups.add(groupOf(best.zone));
    const [b0, b1] = best.names;
    let name = BIOME_DEFS[b0].name;
    if (places.some((p) => p.name === name) && b1 !== undefined) name = `${name} and ${BIOME_DEFS[b1].name.toLowerCase()}`;
    if (places.some((p) => p.name === name)) name = `${name} (${k + 1})`;
    places.push({ name, x: X(best.c), z: Z(best.c) });
  }
  return { seed: w.seed, n, cell, h: w.h, wet, sea: w.sea, biome: w.biome, zone: w.zone, rough, rock: w.rock, rivers: Float32Array.from(segs), places };
}

/** Gives regions a shape of their own (../painted/regions.ts). The old Vista has none. */
export interface Shaper {
  /** The height at a point: `base` the world's, `h` with all of its relief; `still` (1 to 0): how near water it is that keeps its own shore. */
  at(x: number, z: number, base: number, h: number, still: number): number;
  /** What the last `at` said besides: water standing there (its level), and whether it is lava, or as still as glass. */
  level: number;
  lava: boolean;
  glass: boolean;
  /** How far (m) a place lies inside the edge of a pool whose shore is known as a line (below 0: outside it, by so much); -1e9: there is none. */
  shore: number;
  /** Too near lava to go. */
  hot: boolean;
  /** Whether a place lies so deep in a country that all of its shape is that country's. */
  whole(x: number, z: number): boolean;
  /** The biome of a place so far from any border that none can wander there; -1: it has to be looked for. */
  sure(x: number, z: number): number;
  /** Which biome it is there, where two countries grow into one another; -1: as the map has it. `cell`: how far apart the points are that ask (m): nothing smaller is told. Asked with WANDER set for the point. */
  pick(x: number, z: number, cell: number): number;
  /** What kind of ground it is there (KIND), or -1: as everywhere. */
  kind(x: number, z: number, h: number, slope: number, b: number): number;
  /** Its floating islands, if it has any. */
  tops?(): Top[];
}
let shaper: Shaper | undefined;
export const shaped = (s?: Shaper) => void ((shaper = s), (islands = undefined));

// ---- Asking about a point -----------------------------------------------------------------------
let L: LandData | null = null;
/** Per world cell, smoothed: how much the land breaks into benches and cliffs, and into mesas. */
let TERR: Float32Array = new Float32Array(0),
  MESA: Float32Array = new Float32Array(0);
/** Per world cell: the highest lake or sea whose bank can reach a point in it (from the cell
 * before to two cells after, as ground looks), -1e9 for none. */
let WETTOP: Float32Array = new Float32Array(0);
const BUCKET = 400;
let bucketN = 0,
  bucketStart: Int32Array = new Int32Array(0),
  bucketList: Int32Array = new Int32Array(0);
/** The path cut into this land, if there is one; and the land without it, for as long as something is worked out that has to come out the same with it and without (../painted/road.ts). */
let benches: Bench[] = [],
  gorge: Cut | undefined;
export function uncut<T>(f: () => T): T {
  const was = benches,
    deep = gorge;
  benches = [];
  gorge = undefined;
  try {
    return f();
  } finally {
    benches = was;
    gorge = deep;
  }
}
/** The floating islands of this land (aloft.ts), and whether who asks now asks from on top of them. */
let islands: Top[] | undefined,
  high = false;
export const tops = (): Top[] => {
  if (!islands) {
    // (they are told by the land below them)
    const was = high;
    high = false;
    islands = [];
    islands = shaper?.tops?.() ?? [];
    high = was;
    isles = [Infinity, Infinity, -Infinity, -Infinity];
    for (const { x, z, reach } of islands) isles = [Math.min(isles[0], x - reach), Math.min(isles[1], z - reach), Math.max(isles[2], x + reach), Math.max(isles[3], z + reach)];
  }
  return islands;
};
/** From where to where any of them reach: most places lie outside of that. */
let isles = [0, 0, 0, 0];
/** The island whose top or edge is at a place, and into `inIsle` how far inside its edge that is. */
const islandAt = (x: number, z: number): Top | undefined => {
  const all = tops();
  if (x < isles[0] || z < isles[1] || x > isles[2] || z > isles[3]) return;
  for (const t of all) if ((inIsle = t.inside(x, z)) > -LEDGE) return t;
};
let inIsle = 0;
/** The ground and the country as they are on top of the islands, where there is one; without this, as they are below. */
export function onTop<T>(f: () => T): T {
  const was = high;
  high = true;
  try {
    return f();
  } finally {
    high = was;
  }
}
/** Use this land (in each thread that asks). */
export function setLand(d: LandData) {
  L = d;
  benches = [...(d.climbs ?? []), ...(d.eased ?? []).map((path) => ({ path }))].map((c) => new Bench(c));
  gorge = d.gorge && new Cut(d.gorge);
  WETTOP = new Float32Array(d.n * d.n).fill(-1e9);
  for (let i = 0; i < d.n * d.n; i++)
    if (d.wet[i] > -1e8) {
      const x = i % d.n,
        y = (i / d.n) | 0;
      for (let dy = -2; dy <= 1; dy++)
        for (let dx = -2; dx <= 1; dx++) {
          const o = clampI(y + dy, d.n) * d.n + clampI(x + dx, d.n);
          WETTOP[o] = Math.max(WETTOP[o], d.wet[i]);
        }
    }
  if (d.derived) {
    ({ terr: TERR, mesa: MESA, bucketN, bucketStart, bucketList } = d.derived);
    return;
  }
  const n = d.n,
    blur = (A: Float32Array) => {
      for (let pass = 0; pass < 2; pass++)
        for (const [sx, sy] of [[1, 0], [0, 1]]) {
          const B = A.slice();
          for (let y = 0; y < n; y++)
            for (let x = 0; x < n; x++) {
              let t = 0;
              for (let k = -2; k <= 2; k++) t += B[Math.min(n - 1, Math.max(0, y + k * sy)) * n + Math.min(n - 1, Math.max(0, x + k * sx))];
              A[y * n + x] = t / 5;
            }
        }
      return A;
    };
  TERR = new Float32Array(n * n);
  MESA = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) {
    const z = d.zone[i],
      dry = z === ZONE.DESERT || z === ZONE.STEPPE || z === ZONE.SAVANNA || z === ZONE.MEDITERRANEAN || z === ZONE.SALT_FLAT,
      cold = z === ZONE.ALPINE || z === ZONE.ICE || z === ZONE.TUNDRA;
    TERR[i] = dry ? 1 : cold ? 0.75 : Math.min(1, 0.2 + 0.8 * d.rough[i]);
    MESA[i] = dry ? 1 : cold ? 0.5 : 0.3;
  }
  blur(TERR);
  blur(MESA);
  const size = d.n * d.cell;
  bucketN = Math.ceil(size / BUCKET) + 1;
  const lists: number[][] = Array.from({ length: bucketN * bucketN }, () => []),
    S = d.rivers;
  for (let k = 0; k < S.length / 7; k++) {
    const m = S[k * 7 + 6] * 4 + 60 + MEANDER,
      x0 = Math.max(0, Math.floor((Math.min(S[k * 7], S[k * 7 + 2]) - m) / BUCKET)),
      x1 = Math.min(bucketN - 1, Math.floor((Math.max(S[k * 7], S[k * 7 + 2]) + m) / BUCKET)),
      z0 = Math.max(0, Math.floor((Math.min(S[k * 7 + 1], S[k * 7 + 3]) - m) / BUCKET)),
      z1 = Math.min(bucketN - 1, Math.floor((Math.max(S[k * 7 + 1], S[k * 7 + 3]) + m) / BUCKET));
    for (let bz = z0; bz <= z1; bz++) for (let bx = x0; bx <= x1; bx++) lists[bz * bucketN + bx].push(k);
  }
  bucketStart = new Int32Array(lists.length + 1);
  for (let b = 0; b < lists.length; b++) bucketStart[b + 1] = bucketStart[b] + lists[b].length;
  bucketList = Int32Array.from(lists.flat());
  d.derived = { terr: TERR, mesa: MESA, bucketN, bucketStart, bucketList };
}
export const land = () => L!;
export const worldSize = () => (L ? L.n * L.cell : 0);

/** How far (m) a river wanders from the straight pieces it is kept as (setLand's buckets allow for it). */
const MEANDER = 62;
/** What the last ground() call learnt besides the height. */
export const G = { level: -1e9, river: 1e9, rw: 0, lake: false, sea: false, rough: 0, lava: false, glass: false, hot: false, shore: -1e9 };

const cr = (p0: number, p1: number, p2: number, p3: number, t: number) =>
  p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
/** A cell index clamped into 0..n-1. */
const clampI = (i: number, n: number) => Math.min(n - 1, Math.max(0, i));
function cubic(A: Float32Array, n: number, u: number, v: number) {
  const iu = Math.floor(u),
    iv = Math.floor(v),
    fu = u - iu,
    fv = v - iv,
    x0 = clampI(iu - 1, n),
    x1 = clampI(iu, n),
    x2 = clampI(iu + 1, n),
    x3 = clampI(iu + 2, n),
    y0 = clampI(iv - 1, n) * n,
    y1 = clampI(iv, n) * n,
    y2 = clampI(iv + 1, n) * n,
    y3 = clampI(iv + 2, n) * n;
  return cr(
    cr(A[y0 + x0], A[y0 + x1], A[y0 + x2], A[y0 + x3], fu),
    cr(A[y1 + x0], A[y1 + x1], A[y1 + x2], A[y1 + x3], fu),
    cr(A[y2 + x0], A[y2 + x1], A[y2 + x2], A[y2 + x3], fu),
    cr(A[y3 + x0], A[y3 + x1], A[y3 + x2], A[y3 + x3], fu),
    fv,
  );
}
function lin(A: Float32Array, n: number, u: number, v: number) {
  const iu = Math.floor(u),
    iv = Math.floor(v),
    fu = u - iu,
    fv = v - iv,
    x0 = clampI(iu, n),
    x1 = clampI(iu + 1, n),
    y0 = clampI(iv, n) * n,
    y1 = clampI(iv + 1, n) * n;
  return (A[y0 + x0] * (1 - fu) + A[y0 + x1] * fu) * (1 - fv) + (A[y1 + x0] * (1 - fu) + A[y1 + x1] * fu) * fv;
}

/** The world's own height at a point, with none of the relief that is added to it. */
export const baseAt = (x: number, z: number) => cubic(L!.h, L!.n, x / L!.cell - 0.5, L!.n - z / L!.cell - 0.5);
/** The same there, `d` metres on along x, and `d` metres on along z, into `out`: to the bit what `baseAt` gives, for little more than one of them. */
export function baseRound(x: number, z: number, d: number, out: Float64Array) {
  const A = L!.h, n = L!.n, c = L!.cell, u = x / c - 0.5, v = n - z / c - 0.5, u1 = (x + d) / c - 0.5, v1 = n - (z + d) / c - 0.5, iu = Math.floor(u), iv = Math.floor(v), one = Math.floor(u1) === iu;
  const x0 = clampI(iu - 1, n), x1 = clampI(iu, n), x2 = clampI(iu + 1, n), x3 = clampI(iu + 2, n);
  let a = 0, b = 0, e = 0, f = 0, a1 = 0, b1 = 0, e1 = 0, f1 = 0;
  for (let k = 0; k < 4; k++) {
    const y = clampI(iv - 1 + k, n) * n, p = A[y + x0], q = A[y + x1], r = A[y + x2], s = A[y + x3], g = cr(p, q, r, s, u - iu), g1 = one ? cr(p, q, r, s, u1 - iu) : 0;
    if (k === 0) (a = g), (a1 = g1); else if (k === 1) (b = g), (b1 = g1); else if (k === 2) (e = g), (e1 = g1); else (f = g), (f1 = g1);
  }
  out[0] = cr(a, b, e, f, v - iv);
  out[1] = one ? cr(a1, b1, e1, f1, v - iv) : cubic(A, n, u1, v);
  out[2] = Math.floor(v1) === iv ? cr(a, b, e, f, v1 - iv) : cubic(A, n, u, v1);
}
/** The bank where a lake's or the sea's reach ends (see ground), into BANK: how much the land at
 * (u, v) rises to the water's level (0 to 1), and that level. False where none reaches. */
const BANK = new Float64Array(2);
function bank(d: LandData, x: number, z: number, u: number, v: number) {
  const n = d.n,
    iu = Math.floor(u),
    iv = Math.floor(v);
  let dmin = 9,
    tw = 0,
    tl = 0;
  for (let cv = iv - 1; cv <= iv + 2; cv++)
    for (let cu = iu - 1; cu <= iu + 2; cu++) {
      const wl = d.wet[clampI(cv, n) * n + clampI(cu, n)];
      if (wl < -1e8) continue;
      const dc = Math.max(Math.abs(u - cu), Math.abs(v - cv));
      dmin = Math.min(dmin, dc);
      if (dc < 1.6) (tw += 1.6 - dc), (tl += (1.6 - dc) * wl);
    }
  if (dmin >= 1.6) return false;
  const lo = 0.3 + 0.55 * vnoise(x / 80, z / 80, 105);
  BANK[0] = dmin < 1 ? 1 - (1 - smooth(lo, 1, dmin)) ** 3 : 1 - smooth(1, 1.6, dmin);
  BANK[1] = tl / tw;
  return true;
}
/** The ground's height at (x, z); the water there (G.level) and the nearest river (G.river, G.rw). */
export function ground(x: number, z: number) {
  if (high) {
    const t = islandAt(x, z),
      i = inIsle;
    if (t) {
      const { h, level } = t.ground(x, z);
      // (its water ends where it does)
      Object.assign(G, { level: i > 0.5 ? level : -1e9, river: 1e9, rw: 0, lake: true, sea: false, lava: false, glass: false, hot: false, rough: 0 });
      return h;
    }
  }
  if (!byPath(x, z)) return sharp(x, z);
  // (By a path that is cut into a slope the land has edges, and it is drawn from a point every two metres: an edge that runs across that lattice stood in teeth, a point of the lattice being now on the one side of it
  // and now on the other. So there it is the mean of as much ground as a point stands for.)
  let h = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (i || j) h += (i && j ? 1 : 2) * sharp(x + i * 1.3, z + j * 1.3);
  return (h + 4 * sharp(x, z)) / 16;
}
function byPath(x: number, z: number) {
  for (const b of benches) if (b.near(x, z)) return true;
  return false;
}
function sharp(x: number, z: number) {
  const d = L!,
    n = d.n,
    u = x / d.cell - 0.5,
    v = n - z / d.cell - 0.5;
  const base = cubic(d.h, n, u, v),
    rough = lin(d.rough, n, u, v);
  // Water close by: lakes and the sea, from the four cells round the point.
  const iu = Math.floor(u),
    iv = Math.floor(v);
  let lake = -1e9,
    sea = false,
    wet = 0;
  for (let k = 0; k < 4; k++) {
    // (The corners (0, 0), (1, 0), (0, 1), (1, 1).)
    const c = clampI(iv + (k >> 1), n) * n + clampI(iu + (k & 1), n),
      wl = d.wet[c];
    if (wl > -1e8) {
      wet += (k & 1 ? u - iu : 1 - u + iu) * (k >> 1 ? v - iv : 1 - v + iv);
      if (d.sea[c]) sea = true;
      else lake = Math.max(lake, wl);
    }
  }
  // The nearest river.
  let dr = 1e9,
    lv = 0,
    rw = 0;
  const bx = Math.min(bucketN - 1, Math.max(0, Math.floor(x / BUCKET))),
    bz = Math.min(bucketN - 1, Math.max(0, Math.floor(z / BUCKET))),
    b = bz * bucketN + bx,
    S = d.rivers;
  // (Kept as straight pieces between the world's cells, rivers ran like canals. Asked for from a place a little off, that
  // wanders in long bends and small ones, the channel, its banks and its water all meander together: widely on plains, little in gorges.)
  let rx = x,
    rz = z;
  if (bucketStart[b + 1] > bucketStart[b]) {
    const far = 1 - 0.72 * rough;
    pair(x / 270, z / 270, 111, 112);
    const wide = 84 * (PAIR[0] - 0.5),
      wideZ = 84 * (PAIR[1] - 0.5);
    pair(x / 83, z / 83, 113, 114);
    rx += far * (wide + 30 * (PAIR[0] - 0.5));
    rz += far * (wideZ + 30 * (PAIR[1] - 0.5));
  }
  for (let q = bucketStart[b]; q < bucketStart[b + 1]; q++) {
    const k = bucketList[q] * 7,
      ax = S[k],
      az = S[k + 1],
      vx = S[k + 2] - ax,
      vz = S[k + 3] - az,
      l2 = vx * vx + vz * vz || 1;
    let t = ((rx - ax) * vx + (rz - az) * vz) / l2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = ax + vx * t - rx,
      pz = az + vz * t - rz,
      dd = Math.sqrt(px * px + pz * pz) - S[k + 6];
    if (dd < dr - rw) {
      dr = dd + S[k + 6];
      lv = S[k + 4] + (S[k + 5] - S[k + 4]) * t;
      rw = S[k + 6];
    }
  }
  // Relief the world is too coarse to hold: more where it is rugged, quiet by water.
  const fp = rw * 3 + 45,
        // (Quiet by how much the wet corners weigh: by how many there were, it stepped at cells' edges.)
    quiet = (dr < fp ? smooth(rw, fp, dr) : 1) * (1 - 0.88 * wet),
    // (deep in a country the land is all its own shape, and nothing would be left of this)
    whole = !!shaper && quiet === 1 && shaper.whole(x, z),
    detail = whole ? 0 :
      (14 + 150 * rough) * (fbm(x / 1100, z / 1100, 61, 3) - 0.5) +
      (3 + 42 * rough) * (Math.abs(fbm(x / 260, z / 260, 63, 3) - 0.5) * -2 + 0.5) +
      (0.8 + 8 * rough) * (fbm(x / 60, z / 60, 65, 3) - 0.5) +
      0.9 * (fbm(x / 14, z / 14, 67, 2) - 0.5);
  let h = base + detail * quiet;
  // Rock standing out: blocks with steep sides (mesas and buttes, or crags and tors), and in
  // patches the land stepped into benches, with cliffs between where the beds show.
  // (land in regions has shapes of its own: none of these, or halves of them stand where two regions meet)
  const mw = shaper ? 0 : lin(MESA, n, u, v) * quiet,
    // Benches only on rugged ground (on gentle slopes they would be long, even stripes).
    tw = shaper ? 0 : lin(TERR, n, u, v) * quiet * smooth(0.1, 0.4, rough);
  if (mw > 0.01) {
    const m = fbm(x / 1300, z / 1300, 91, 3),
      thr = 0.64 - 0.05 * mw;
    if (m > thr) h += mw * smooth(thr, thr + 0.02, m) * (30 + 50 * vnoise(x / 2700, z / 2700, 93));
  }
  if (tw > 0.01) {
    const patch = smooth(0.5, 0.62, fbm(x / 3200, z / 3200, 99, 2));
    if (patch > 0) {
      // Each bench its own: along it the step sharpens into a cliff and eases off into a slope.
      const S = 14 + 24 * vnoise(x / 2300, z / 2300, 95),
        off = 0.5 * vnoise(x / 650, z / 650, 97),
        t = h / S + off,
        i = Math.floor(t),
        f = t - i,
        e = Math.min(0.84, 0.3 + 0.75 * vnoise(x / 380 + i * 3.7, z / 380 - i * 1.3, 101));
      // (And each comes and goes along its length, some hardly there: all of them, evenly spaced over a whole mountainside, were like ruled lines from afar.)
      h += (S * (i + smooth(e, 1, f) - off) - h) * tw * patch * smooth(0.42, 0.68, 0.6 * vnoise(x / 520 + i * 7.3, z / 520 - i * 4.1, 107) + 0.4 * vnoise(i * 3.7, 0.5, 109));
    }
  }
  if (shaper) (RIVER.off = dr), (RIVER.half = rw), (RIVER.reach = fp), (RIVER.level = lv), (h = shaper.at(x, z, base, h, quiet));
  // A river has its level from the coarse world, and hollows have come since: across one its water stood over the land on both sides, up to 20 m, with
  // walls. So the land is filled there, to a floor that falls gently away from the river. (Not into a lake or the sea it runs to.)
  const reach = rw * 4 + 56;
  if (dr < reach && wet < 0.5) {
    const low = lv + 1.4 - (0.15 + 0.14 * vnoise(x / 150, z / 150, 115)) * Math.max(0, dr - rw - 4) - h;
    if (low > -3) h += (low > 3 ? low : (low + 3) ** 2 / 12) * smooth(0, 0.35, 1 - dr / reach) * smooth(0, 0.45, 0.5 - wet);
  }
  // Where the water's reach ends (more than a cell from a lake's or the sea's cell), lower land
  // stood under a wall of water along the cell's edge. The land rises over the water towards that
  // edge, from a wandering line so the shore does not run straight, and falls back beyond it.
  // (Only on land low enough for it to raise, or that the river may cut below the water; worked
  // out apart, so that ground stays quick everywhere else.)
  const wtop = WETTOP[clampI(iv, n) * n + clampI(iu, n)];
  let bankB = 0,
    bankH = 0,
    bankW = 0;
  if (wtop > -1e8 && (h < wtop + 1.5 || (dr < fp && lv < wtop)) && bank(d, x, z, u, v)) {
    (bankB = BANK[0]), (bankW = BANK[1]);
    if (h < bankW + 1.5) h += (bankW + 1.5 - h) * bankB;
    bankH = h;
  }
  // The river: a flat floodplain, then the channel.
  // (The bank slopes over a few metres: it was a step of 1.5 m at the water's edge, which on a grid of cells makes teeth.)
  if (dr < fp) h = Math.min(h, lv - 0.3 + 1.5 * smooth(rw - 0.5, rw + 4.5, dr) + Math.max(0, dr - rw) * 0.05 + (h - lv) * smooth(rw * 2, fp, dr));
  if (dr < rw) h = Math.min(h, lv - 0.3 - 1.8 * (1 - (dr / rw) ** 2));
  // (A river in a hollow below the water beside it would cut the bank, and that water stand over it.)
  if (bankB > 0 && h < bankH) h += (bankH - h) * bankB * smooth(0, 1, bankW - 0.3 - lv);
  for (const b of benches) if (b.near(x, z)) h = b.height(x, z, h);
  const deep = gorge?.near(x, z) ? gorge : undefined;
  if (deep) h = deep.height(x, z, h);
  let level = -1e9;
  if (lake > -1e8 && h < lake) level = lake;
  if (sea && h < 0) level = Math.max(level, 0);
  if (dr < rw + 2.5 && h < lv) level = Math.max(level, lv);
  // (the stream at the bottom of the gorge)
  if (deep && deep.level > h) level = Math.max(level, deep.level);
  // (standing water of a region's own: a lake like any other)
  const own = shaper && shaper.level > h && shaper.level > level;
  if (own) level = lake = shaper!.level;
  G.lava = !!own && shaper!.lava;
  G.glass = !!own && shaper!.glass;
  G.hot = !!shaper && shaper.hot;
  // (and none on what stands higher than the water there, a way's bank)
  G.shore = !shaper ? -1e9 : own ? shaper.shore : Math.min(shaper.shore, -0.05);
  G.level = level;
  G.river = dr;
  G.rw = rw;
  G.lake = level > -1e8 && level === lake;
  G.sea = level === 0 && sea;
  G.rough = rough;
  return h;
}

/** Where the border of a biome or a region is looked for, for a point: some way off, by a wander of its own. (The map's cells are 200 m squares: their edges wander at every scale from kilometres down to a
 * few metres, or seen from afar a staircase of cells was a long straight line, and blocks of colour.) Into WANDER. */
export const WANDER = [0, 0];
/** The river nearest to the point the shaper is asked about: how far off its middle is, half its width, how far its valley reaches (m), and how high it lies. */
export const RIVER = { off: 1e9, half: 0, reach: 0, level: 0 };
let wanderedX = NaN,
  wanderedZ = NaN;
export function wander(x: number, z: number) {
  // (the height of a place asks for it, and then what grows there)
  if (x === wanderedX && z === wanderedZ) return;
  (wanderedX = x), (wanderedZ = z);
  let a = x,
    b = z;
  pair(x / 1600, z / 1600, 61, 63), (a += 500 * (PAIR[0] - 0.5)), (b += 500 * (PAIR[1] - 0.5));
  pair(x / 430, z / 430, 71, 73), (a += 280 * (PAIR[0] - 0.5)), (b += 280 * (PAIR[1] - 0.5));
  pair(x / 150, z / 150, 75, 77), (a += 120 * (PAIR[0] - 0.5)), (b += 120 * (PAIR[1] - 0.5));
  pair(x / 55, z / 55, 91, 93), (a += 50 * (PAIR[0] - 0.5)), (b += 50 * (PAIR[1] - 0.5));
  pair(x / 19, z / 19, 95, 97), (a += 20 * (PAIR[0] - 0.5)), (b += 20 * (PAIR[1] - 0.5));
  (WANDER[0] = a), (WANDER[1] = b);
}
/** The biome at a point (its borders wander a little), never water. */
export function biomeAt(x: number, z: number, cell = 2) {
  const t = high ? islandAt(x, z) : undefined;
  if (t) return t.land?.(x, z) ?? t.biome;
  const sure = shaper ? shaper.sure(x, z) : -1;
  if (sure >= 0) return sure;
  wander(x, z);
  const own = shaper ? shaper.pick(x, z, cell) : -1;
  if (own >= 0) return own;
  const d = L!,
    n = d.n,
    wx = WANDER[0],
    wz = WANDER[1],
    u = Math.round(wx / d.cell - 0.5),
    v = Math.round(n - wz / d.cell - 0.5);
  for (let r = 0; r < 4; r++)
    for (let dv = -r; dv <= r; dv++)
      for (let du = -r; du <= r; du++) {
        if (Math.max(Math.abs(du), Math.abs(dv)) !== r) continue;
        const c = Math.min(n - 1, Math.max(0, v + dv)) * n + Math.min(n - 1, Math.max(0, u + du));
        if (d.biome[c] !== WATER) return d.biome[c];
      }
  return 0;
}

/** The rock at the surface near a point (world2d ROCKS): its cell's, the boundaries between cells
 * wandering as the biomes' do, and frayed (`jitter`, 0..1, moves the point up to 150 m). */
export function rockAt(x: number, z: number, jitter = 0) {
  const d = L!,
    n = d.n,
    wx = x + 280 * (vnoise(x / 430, z / 430, 81) - 0.5) + 300 * (jitter - 0.5),
    wz = z + 280 * (vnoise(x / 430, z / 430, 83) - 0.5) + 300 * (((jitter * 7.31) % 1) - 0.5),
    u = Math.min(n - 1, Math.max(0, Math.round(wx / d.cell - 0.5))),
    v = Math.min(n - 1, Math.max(0, Math.round(n - wz / d.cell - 0.5)));
  return d.rock[v * n + u];
}

/** How wooded a biome is (trees per 2 m cell in its woods), and the woods' kind. */
export function woodsOf(b: number) {
  return WOODS[b];
}
const WOODS: readonly { readonly dense: number; readonly conifer: boolean }[] = BIOME_DEFS.map((L0) => ({
  dense: L0.pines + L0.broad + L0.giants,
  conifer: L0.pines > L0.broad + L0.giants,
}));
/** What kind of ground a point is, and how dense its woods (0..1). */
export function groundKind(x: number, z: number, h: number, slope: number, b: number): [number, number] {
  const k = kindOf(x, z, h, slope, b);
  return [k, GK.forest];
}
/** What the last kindOf() call learnt besides the kind: how dense the woods are (0..1), and
 * outside them, how near their edge (1 at it, 0 some tens of metres out, and away from woods). */
export const GK = { forest: 0, edge: 0 };
/** What kind of ground a point is (and in GK, how dense its woods): groundKind without the array. */
export function kindOf(x: number, z: number, h: number, slope: number, b: number): number {
  const look = BIOME_DEFS[b],
    zone = look.zone,
    nz5 = vnoise(x / 180, z / 180, 5);
  GK.forest = 0;
  GK.edge = 0;
  const own = shaper ? shaper.kind(x, z, h, slope, b) : -1;
  if (own === KIND.FOREST) GK.forest = 0.8;
  if (own >= 0) return own;
  if (look.ground === "snow") return slope > 0.6 ? KIND.ROCK : slope > 0.35 && nz5 > 0.55 ? KIND.SCREE : KIND.SNOW;
  if (slope > 0.95) return KIND.ROCK;
  if (look.ground === "rock") return slope > 0.5 ? KIND.ROCK : KIND.SCREE;
  if (look.ground === "gravel" || look.ground === "ash") return KIND.SCREE;
  // Scree comes in patches that thicken with the slope, a few metres across: at one slope it left
  // grey islands wherever the ground wavered across it; picked cell by cell, a lone cell of it
  // showed as a smudge.
  // (The noise only where it can matter: it lies between 0 and 1.)
  if (slope > 0.58 && slope > 0.58 + 0.3 * (0.55 * vnoise(x / 4, z / 4, 41) + 0.45 * vnoise(x / 11, z / 11, 43))) return KIND.SCREE;
  const { dense, conifer } = woodsOf(b);
  if (dense > 0.004) {
    const fm = fbm(x / 380, z / 380, 21, 4),
      thr = Math.min(0.7, 0.66 - 3.2 * dense);
    if (fm > thr) {
      GK.forest = smooth(thr, thr + 0.1, fm);
      return conifer ? KIND.CONIFER : KIND.FOREST;
    }
    // (Just outside, trees thin out into the open: grids.ts.)
    GK.edge = smooth(thr - 0.08, thr, fm);
  }
  if (look.ground === "sand") return KIND.SAND;
  return zone === ZONE.ALPINE || zone === ZONE.TUNDRA || (zone === ZONE.ICE && nz5 > 0.3) ? KIND.ALPINE : KIND.GRASS;
}

// Trees: the biome's species, as what Vista draws for them (common.ts TREE_OF).
const treeMix = new Map<number, [number, number][]>();
/** The tree kinds a biome grows, with weights. */
export function treesOf(b: number): [number, number][] {
  let m = treeMix.get(b);
  if (m) return m;
  const look = BIOME_DEFS[b],
    w = new Map<number, number>();
  for (const part of look.trees.split(",")) {
    const t = part.trim().match(/^(.*?)\s+([\d.]+)$/);
    if (!t) continue;
    const k = TREE_KINDS.findIndex((tk) => tk.name === TREE_OF[t[1]]);
    if (k >= 0) w.set(k, (w.get(k) ?? 0) + Number(t[2]));
  }
  if (!w.size) w.set(look.pines > look.broad ? 4 : 0, 1);
  m = [...w];
  treeMix.set(b, m);
  return m;
}
/**
 * Which kind of tree grows at (x, z), by the biome's mix (r in [0, 1)), in groves: each kind is
 * weighted up where its own slow noise is high (patches some 50 to 150 m across) and down where
 * it is low, so a mixed wood is stands of one kind blending into the next, not a scatter of all.
 * (Weighted more sharply than it was: a wood's few birches or larches stood alone among the
 * spruces one in five times, a light tree peppered in the dark; now one in ten.)
 */
export function pickTree(b: number, r: number, x: number, z: number) {
  const m = treesOf(b);
  if (m.length === 1) return m[0][0];
  let total = 0;
  const w = m.map(([k, v]) => {
    const n = vnoise(x / 70, z / 70, 1000 + k * 77) * 0.85 + vnoise(x / 23, z / 23, 2000 + k * 77) * 0.15,
      e = v * Math.exp(9 * (n - 0.5));
    total += e;
    return e;
  });
  let t = r * total;
  for (let i = 0; i < m.length; i++) if ((t -= w[i]) < 0) return m[i][0];
  return m[m.length - 1][0];
}
void hash2;
