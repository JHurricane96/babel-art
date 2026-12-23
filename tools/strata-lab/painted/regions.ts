// Regions: a dozen kinds of country that one tells apart at a glance, each some 5 km across, with a shape of land, a ground, a light and living things of its own.
// (The world's 65 biomes were names for tints of one rolling land: a dune sea had no dunes. The owner, 2026-12-23: "it's hard to look at a biome and tell immediately what it is".)
//
// `settle` goes over a made world (engine/strata/world2d.ts): it parts the land into regions, each of a kind that suits the climate there and not the kind of its neighbours, and
// levels or raises what lies under them. `shapeOf` then gives the land its shape at a point; vista/land.ts asks it (its `SHAPER`), so that everything stands on it: the grids, the way, the herds.
import { BIOMES, ZONE } from "../../../engine/strata/biomes";
import { ROCK, WATER, type World2D } from "../../../engine/strata/world2d";
import { KIND, fbm, hash2, smooth, vnoise } from "../vista/common";
import { type LandData, type Shaper, WANDER, wander } from "../vista/land";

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
  { name: "Sand dunes", biomes: ["Sand dunes"], zones: { [Z.DESERT]: 1.2, [Z.STEPPE]: 0.3, [Z.SALT_FLAT]: 0.4, [Z.SAVANNA]: 0.12 }, keep: 0.12, rock: ROCK.DUNE },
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
];
const id = (name: string) => {
  const i = BIOMES.findIndex((b) => b.name === name);
  if (i < 0) throw new Error(`no biome ${name}`);
  return i;
};
const IDS = REGIONS.map((r) => r.biomes.map(id)),
  AT = Object.fromEntries(REGIONS.map((r, i) => [r.name, i])),
  /** Which region a biome belongs to, or -1. */
  OF = BIOMES.map((_, b) => IDS.findIndex((l) => l.includes(b)));
export const regionOf = (biome: number) => OF[biome] ?? -1;

/** How far apart the middles of the regions lie (m). */
const APART = 5200;
/** Parts a world into regions and readies its land for them. Changes `w`. Gives which region each cell lies in (1 on; 0: none, water). */
export function settle(w: World2D): Uint8Array {
  const n = w.n,
    N = n * n,
    P = APART / w.cell,
    m = Math.ceil(n / P) + 1,
    seed = w.seed % 100000,
    wet = (c: number) => w.sea[c] || w.lake[c] > 0 || w.biome[c] === WATER,
    X = (i: number, j: number) => (i + 0.15 + 0.7 * hash2(i, j, seed + 1)) * P,
    Y = (i: number, j: number) => (j + 0.15 + 0.7 * hash2(i, j, seed + 2)) * P,
    /** Which piece a cell lies in: that whose middle is nearest, by a line that wanders. */
    piece = new Int32Array(N);
  for (let c = 0; c < N; c++) {
    const x = (c % n) + 7 * (vnoise((c % n) / 9, Math.floor(c / n) / 9, seed + 3) - 0.5),
      y = Math.floor(c / n) + 7 * (vnoise((c % n) / 9, Math.floor(c / n) / 9, seed + 4) - 0.5),
      gi = Math.floor(x / P),
      gj = Math.floor(y / P);
    let best = 1e9;
    for (let j = gj - 1; j <= gj + 1; j++)
      for (let i = gi - 1; i <= gi + 1; i++) {
        const d = (X(i, j) - x) ** 2 + (Y(i, j) - y) ** 2;
        if (d < best) (best = d), (piece[c] = Math.min(m, Math.max(0, j)) * (m + 1) + Math.min(m, Math.max(0, i)));
      }
  }
  // what the climate is like in each, and how high it lies
  const K = (m + 1) * (m + 1),
    zones = Array.from({ length: K }, () => new Float32Array(16)),
    highs: number[][] = Array.from({ length: K }, () => []);
  for (let c = 0; c < N; c++) if (!wet(c)) (zones[piece[c]][w.zone[c]]++, highs[piece[c]].push(w.h[c]));
  const kind = new Int8Array(K).fill(-1),
    order = Array.from({ length: K }, (_, k) => k).filter((k) => highs[k].length > 12);
  for (const k of order) {
    const near = [-1, 0, 1].flatMap((b) => [-1, 0, 1].map((a) => k + b * (m + 1) + a)).filter((q) => q >= 0 && q < K && q !== k),
      all = highs[k].length;
    let best = 0;
    REGIONS.forEach((r, i) => {
      let v = 0;
      for (let z = 0; z < 16; z++) v += ((r.zones[z] ?? 0) * zones[k][z]) / all;
      if (v <= 0) return;
      // (never beside its own kind; seldom one step on; and the dice)
      if (near.some((q) => kind[q] === i)) v *= 0.02;
      const n2 = [-2, 0, 2].flatMap((b) => [-2, 0, 2].map((a) => k + b * (m + 1) + a)).filter((q) => q >= 0 && q < K && q !== k && kind[q] === i).length;
      v *= 0.62 ** n2 * (0.45 + 0.9 * hash2(k, i, seed + 7));
      if (v > best) (best = v), (kind[k] = i);
    });
  }
  const at = new Uint8Array(N);
  for (let c = 0; c < N; c++) if (!wet(c)) at[c] = kind[piece[c]] + 1;
  // the land under them: leveled, or its hills made lower, and as it was by the world's own water
  const level = highs.map((l) => (l.length ? l.sort((a, b) => a - b)[Math.floor(l.length * 0.42)] : 0)),
    dry = new Float32Array(N).fill(1);
  for (let c = 0; c < N; c++)
    if (w.sea[c] || w.lake[c] > 0)
      for (let dy = -3; dy <= 3; dy++)
        for (let dx = -3; dx <= 3; dx++) {
          const x = (c % n) + dx,
            y = Math.floor(c / n) + dy;
          if (x >= 0 && y >= 0 && x < n && y < n) dry[y * n + x] = Math.min(dry[y * n + x], Math.max(0, (Math.hypot(dx, dy) - 1) / 2.4));
        }
  const low = blurred(w.h, n, 6, 3),
    /** (Countries lie at heights of their own, one looks down on the next; but not as far as mountains did, on whose sides they lay askew, a patchwork from afar.) */
    lie = (k: number) => 40 + 0.62 * level[k],
    goal = new Float32Array(N);
  for (let c = 0; c < N; c++) {
    const r = at[c] ? REGIONS[at[c] - 1] : undefined;
    goal[c] = !r ? w.h[c] : r.keep === "level" ? lie(piece[c]) : lie(piece[c]) + Math.max(-90, Math.min(140, (low[c] - level[piece[c]]) * 0.25 * r.keep + (w.h[c] - low[c]) * r.keep));
  }
  // (from one to the next over some 800 m)
  const soft = blurred(goal, n, 2, 2);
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
const S = { level: -1e9, lava: false, glass: false, hot: false };
type Shape = (x: number, z: number, base: number) => number;
/** Whether a place lies so many cells of the world (200 m) inside the region whose shape is asked for: what stands up does so well inside its own country, or half of it would stand in the next, in its colours. */
let within: (x: number, z: number, cells: number) => boolean = () => true;
/** The nearest middles on a grid of `C` metres, `inside` their region by so many cells: calls `f` with where from the middle the place is, how far, and dice for it. */
function round(x: number, z: number, C: number, salt: number, chance: number, inside: number, f: (dx: number, dz: number, d: number, dice: (k: number) => number) => void) {
  const c0 = Math.floor(x / C),
    r0 = Math.floor(z / C);
  for (let r = r0 - 1; r <= r0 + 1; r++)
    for (let c = c0 - 1; c <= c0 + 1; c++) {
      if (hash2(c, r, salt) >= chance) continue;
      const dx = x - (c + 0.2 + 0.6 * hash2(c, r, salt + 1)) * C,
        dz = z - (r + 0.2 + 0.6 * hash2(c, r, salt + 2)) * C;
      if (!within(x - dx, z - dz, inside)) continue;
      f(dx, dz, Math.hypot(dx, dz), (k) => hash2(c, r, salt + 3 + k));
    }
}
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
const dunes: Shape = (x, z, base) => {
  const u0 = x * 0.82 + z * 0.57,
    v = -x * 0.57 + z * 0.82,
    u = u0 + 150 * (vnoise(v / 430, u0 / 1100, 201) - 0.5) + 44 * (vnoise(v / 125, u0 / 420, 202) - 0.5),
    t = u / 225,
    i = Math.floor(t),
    p = t - i,
    H = 13 + 42 * smooth(0.18, 0.92, vnoise(v / 560 + i * 7.31, i * 3.17, 203)) * (0.55 + 0.45 * vnoise(x / 1500, z / 1500, 204)),
    back = 0.68,
    big = p < back ? Math.sin((p / back) * 1.5708) ** 1.35 : (1 - (p - back) / (1 - back)) ** 1.12;
  let h = H * big;
  const w = u0 * 0.94 - v * 0.34 + 26 * (vnoise(x / 90, z / 90, 205) - 0.5),
    q = w / 54 - Math.floor(w / 54);
  h += (0.6 + 2.6 * vnoise(x / 260, z / 260, 206)) * (p < back ? 1 - 0.5 * big : 0.12) * (q < 0.7 ? Math.sin((q / 0.7) * 1.5708) ** 1.3 : 1 - (q - 0.7) / 0.3);
  round(x, z, 1900, 211, 0.75, 3, (dx, dz, d, dice) => {
    h = Math.max(h, horn(dx, dz, d, 62 + 48 * dice(0), 470 + 160 * dice(1), 3 + Math.floor(2 * dice(2)), 6.28 * dice(3), 0.56, 0.9 - 1.8 * dice(4)));
  });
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
  round(x, z, 720, 222, 0.66, 2, (dx, dz, d, dice) => {
    const r = 34 + 120 * dice(0) ** 1.6,
      H = 62 + 84 * dice(1);
    if (d > r * 1.6 + H) return;
    const a = 1 + 0.9 * dice(2),
      t = 6.28 * dice(3),
      ex = (dx * Math.cos(t) + dz * Math.sin(t)) / a,
      ez = -dx * Math.sin(t) + dz * Math.cos(t);
    h = Math.max(h, block(Math.hypot(ex, ez), r / Math.sqrt(a), H, 0.36, 0.55 * r * (vnoise(x / (r * 0.7), z / (r * 0.7), 223) - 0.5) + 9 * (vnoise(x / 13, z / 13, 225) - 0.5)));
  });
  round(x, z, 330, 231, 0.24, 1, (_dx, _dz, d, dice) => {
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
  round(x, z, 380, 252, 0.62, 1, (dx, dz, d, dice) => {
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
  round(x, z, 330, 263, 0.74, 1, (dx, dz, d, dice) => {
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
/** Rice terraces: hills cut into steps, each a field: water that shows the sky, or young rice. */
const terraces: Shape = (x, z, base) => {
  const H = base + 190 * (fbm(x / 720, z / 720, 271, 2) - 0.5) + 22 * (fbm(x / 170, z / 170, 272, 2) - 0.5),
    s = 3.1,
    t = H / s,
    i = Math.floor(t),
    f = t - i;
  // (a low rim holds the water; every so often a field ends, along its step)
  if (vnoise(x / 118, z / 118, 280 + (i % 7)) < 0.66 && f < 0.72) (S.level = s * i + 0.2), (S.glass = true);
  return s * (i + smooth(0.8, 0.98, f)) + (f > 0.7 && f < 0.82 ? 0.55 : 0);
};
export const isPaddy = (x: number, z: number, h: number) => vnoise(x / 118, z / 118, 280 + (Math.floor(h / 3.1 + 0.02) % 7));
/** Fire land: black sand, cones with their heads blown off, and rivers of lava between. */
const fire: Shape = (x, z, base) => {
  let h = 16 * (fbm(x / 330, z / 330, 291, 3) - 0.5),
    cone = 0,
    runs = false;
  round(x, z, 1750, 292, 0.9, 4, (dx, dz, d, dice) => {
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
  round(x, z, 610, 296, 0.42, 1, (_dx, _dz, d, dice) => {
    const R = 70 + 70 * dice(0),
      H = 22 + 40 * dice(1);
    if (d < R) cone = Math.max(cone, d < R * 0.2 ? H * 0.62 - H * 0.3 * (1 - (d / (R * 0.2)) ** 2) : H * (1 - (d - R * 0.2) / (R * 0.8)) ** 1.25 * 0.94);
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
/** Blue ice: a frozen sea with ridges where its floes have pushed together, and great broken blocks and tables of ice standing in it. */
const ice: Shape = (x, z, base) => {
  let h = 1.6 * (fbm(x / 60, z / 60, 301, 2) - 0.5);
  const push = Math.abs(fbm(x / 210, z / 210, 302, 2) - 0.5);
  h += 3.4 * Math.max(0, 1 - push * 26) * smooth(0.4, 0.62, vnoise(x / 130, z / 130, 303)) * (0.4 + 1.1 * vnoise(x / 6, z / 6, 304));
  round(x, z, 430, 305, 0.62, 1, (dx, dz, d, dice) => {
    const r = 16 + 74 * dice(0) ** 1.5,
      H = 12 + 44 * dice(1);
    if (d > r * 1.7) return;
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
  round(x, z, 1400, 342, 0.92, 5, (dx0, dz0, d0, dice) => {
    const f = smooth(60, 300, d0),
      dx = dx0 + bx * f,
      dz = dz0 + bz * f,
      d = Math.hypot(dx, dz),
      y = horn(dx, dz, d, 310 + 300 * dice(0), 700 + 260 * dice(1), 3 + Math.floor(2 * dice(2)), 6.28 * dice(3), 1.02 + 0.3 * dice(4), 0.5 - dice(5));
    if (y > 0) h = Math.max(h, y + 34 * (Math.abs(fbm(x / 95, z / 95, 343, 3) - 0.5) * -2 + 0.5) * smooth(0, 160, y));
  });
  return base + h;
};
const SHAPES: Shape[] = [];
for (const [n, f] of Object.entries<Shape>({ "Sand dunes": dunes, "Red rock towers": towers, "Mirror flats": mirror, "Golden plains": plains, "Jungle towers": karst, "Rice terraces": terraces, "Fire land": fire, "Blue ice": ice, "Flower hills": hills, "Giant forest": woods, "Red maple lakes": lakes, "High peaks": peaks })) SHAPES[AT[n]] = f;

/** The land's shape for vista/land.ts. `region`: as `settle` gave it. */
export function shapeOf(L: LandData, region: Uint8Array): Shaper {
  const n = L.n,
    here = [...new Set(region)].filter((r) => r > 0),
    /** How much of each region there is at a cell (0 to 65535), softened over some 500 m. */
    share = here.map((r) => {
      const a = new Float32Array(n * n);
      for (let c = 0; c < a.length; c++) a[c] = region[c] === r ? 1 : 0;
      const b = blurred(a, n, 1, 1);
      return Uint16Array.from(b, (v) => Math.round(v * 65535));
    }),
    /** Which of them are anywhere near a cell. */
    near = new Uint16Array(n * n);
  share.forEach((a, k) => {
    for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) if (a[y * n + x] || a[y * n + x + 1] || a[y * n + n + x] || a[y * n + n + x + 1]) near[y * n + x] |= 1 << k;
  });
  /** How many cells inside its region a cell lies (0: at its border; 5: so many or more, where all of the shape is its own). */
  const depth = new Uint8Array(n * n);
  for (let y = 6; y < n - 6; y++)
    for (let x = 6; x < n - 6; x++) {
      const r = region[y * n + x];
      let k = r > 0 ? 1 : 0;
      for (; k > 0 && k <= 5; k++) {
        let all = true;
        for (let a = -k; a <= k && all; a++) all = region[(y - k) * n + x + a] === r && region[(y + k) * n + x + a] === r && region[(y + a) * n + x - k] === r && region[(y + a) * n + x + k] === r;
        if (!all) break;
      }
      depth[y * n + x] = Math.max(0, k - 1);
    }
  const cell = (x: number, z: number) => Math.min(n - 1, Math.max(0, Math.floor(n - z / L.cell))) * n + Math.min(n - 1, Math.max(0, Math.floor(x / L.cell)));
  let mine = 0;
  // (asked for the same few middles again and again: remembered. The border wanders, so it is looked for where the biomes look for it)
  const known = new Map<number, number>();
  within = (x, z, cells) => {
    const key = Math.round(x * 2) * 524288 + Math.round(z * 2);
    let c = known.get(key);
    if (c === undefined) {
      if (known.size > 40000) known.clear();
      wander(x, z);
      const a = cell(x, z),
        b = cell(WANDER[0], WANDER[1]);
      known.set(key, (c = region[a] === region[b] ? region[a] * 8 + Math.min(depth[a], depth[b]) : 0));
    }
    return c >> 3 === mine && (c & 7) >= cells;
  };
  const out: Shaper = {
    level: -1e9,
    lava: false,
    glass: false,
    hot: false,
    at(x, z, base, h, still) {
      out.level = -1e9;
      out.lava = out.glass = out.hot = false;
      if (still <= 0) return h;
      const at = cell(x, z);
      if (depth[at] >= 5) {
        mine = region[at];
        S.level = -1e9;
        S.lava = S.glass = S.hot = false;
        const y = SHAPES[mine - 1](x, z, base);
        if (still >= 0.98) (out.level = S.level), (out.lava = S.lava), (out.glass = S.glass);
        out.hot = S.hot;
        return h + (y - h) * still;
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
      let sum = 0,
        got = 0,
        most = 0;
      for (let k = 0; m; k++, m >>= 1) {
        if (!(m & 1)) continue;
        const a = share[k];
        let w = ((a[c] * (1 - fu) + a[c + 1] * fu) * (1 - fv) + (a[c + n] * (1 - fu) + a[c + n + 1] * fu) * fv) / 65535;
        if (w < 0.004) continue;
        // (each keeps to itself: what lies between two is narrow)
        w = smooth(0.12, 0.88, w);
        S.level = -1e9;
        S.lava = S.glass = S.hot = false;
        mine = here[k];
        const y = SHAPES[mine - 1](x, z, base);
        sum += w;
        got += w * y;
        if (S.hot && w > 0.3) out.hot = true;
        // water only well inside its own country, or it would stand on a slope
        if (w > most && w > 0.97 && S.level > -1e8) (out.level = S.level), (out.lava = S.lava), (out.glass = S.glass);
        most = Math.max(most, w);
      }
      if (sum < 1e-4) return h;
      const w = Math.min(1, sum) * still,
        y = h + (got / sum - h) * w;
      // (and none where a river or a lake has its own)
      if (still < 0.98) out.level = -1e9;
      return y;
    },
    kind(x, z, h, slope, b) {
      const r = OF[b] ?? -1;
      if (r < 0) return -1;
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
          return slope > 0.92 + 0.3 * (vnoise(x / 40, z / 40, 351) - 0.5) ? KIND.ROCK : KIND.SNOW;
        case "Golden plains":
          return slope > 0.42 ? KIND.ROCK : -1;
        case "Jungle towers":
          return slope > 1.5 + 1.6 * vnoise(x / 26, z / 26, 352) ? KIND.ROCK : slope > 0.6 ? KIND.FOREST : -1;
        case "Rice terraces":
        case "Flower hills":
          return KIND.GRASS;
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
