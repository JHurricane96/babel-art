// The land as animals know it, for the day's reckoning (day.ts): in squares of 40 m, as far as `reach` to both sides (close by the road finely, far off by one point a square) of the road. How high and how steep, how deep the water, how good the grass, how much shade, how far it is on foot to where one can drink, and which metre of the road is nearest.
// Asked of the day's own land (../../vista/land.ts), once: some 4 s for a day.
import { BIOMES, ZONE } from "../../../../engine/strata/biomes";
import { vnoise } from "../../vista/common";
import { G, GK, biomeAt, ground as below, kindOf, onTop, tops } from "../../vista/land";
import { sheer } from "../road";

export const CELL = 40;
/** The land as one walks on it: among the floating islands, their tops, where there is one. `G` tells the water, as with the land's own. */
export const ground = (x: number, z: number) => (tops().length && sheer(x, z) ? onTop(() => below(x, z)) : below(x, z));
/** So far from the road (m) the land is asked closely. */
const FINE = 1100;
/** How warm it is at noon and in the shade (degrees), by climate; the hour adds or takes some. */
const WARM: Partial<Record<number, number>> = { [ZONE.ICE]: -14, [ZONE.TUNDRA]: 3, [ZONE.BOREAL]: 11, [ZONE.ALPINE]: 6, [ZONE.OCEANIC]: 16, [ZONE.CONTINENTAL]: 19, [ZONE.MEDITERRANEAN]: 25, [ZONE.STEPPE]: 23, [ZONE.DESERT]: 32, [ZONE.SAVANNA]: 31, [ZONE.MONSOON]: 29, [ZONE.RAINFOREST]: 28, [ZONE.SALT_FLAT]: 30 },
  /** How much there is to graze where all is well (0 to 1). */
  GRASS: Partial<Record<number, number>> = { [ZONE.ICE]: 0.12, [ZONE.TUNDRA]: 0.5, [ZONE.BOREAL]: 0.55, [ZONE.ALPINE]: 0.5, [ZONE.OCEANIC]: 0.9, [ZONE.CONTINENTAL]: 0.8, [ZONE.MEDITERRANEAN]: 0.7, [ZONE.STEPPE]: 0.7, [ZONE.DESERT]: 0.15, [ZONE.SAVANNA]: 0.85, [ZONE.MONSOON]: 0.9, [ZONE.RAINFOREST]: 0.6, [ZONE.SALT_FLAT]: 0.1 };
export const warmth = (biome: number, hour: number) => (WARM[BIOMES[biome]?.zone ?? -1] ?? 16) + 5 * Math.cos(((hour - 14.5) / 12) * Math.PI) - 1;

export interface Range {
  x0: number;
  z0: number;
  w: number;
  h: number;
  /** For each square: its height (m), how steep it is (rise by run), how deep the water (m; 0: none), its biome, how much there is to graze and how thick the wood is (0 to 1). */
  high: Float32Array;
  steep: Float32Array;
  deep: Float32Array;
  biome: Uint8Array;
  grass: Float32Array;
  wood: Float32Array;
  /** 0: beyond the strip; 1: one goes there, if it is not too steep for one; 2: water one swims; 4: the sea. */
  is: Uint8Array;
  /** Metres on foot to where one can drink (1e9: nowhere), and the square to go to next. */
  water: Float32Array;
  toWater: Int32Array;
  /** Metres to the road, and which metre of it is nearest. */
  off: Float32Array;
  near: Float32Array;
  cells: number;
  /** The road itself, by the metre. */
  at: (s: number) => [number, number];
}
export const cellOf = (R: Range, x: number, z: number) => {
  const i = Math.floor((x - R.x0) / CELL), j = Math.floor((z - R.z0) / CELL);
  return i < 0 || j < 0 || i >= R.w || j >= R.h ? -1 : j * R.w + i;
};
export const middle = (R: Range, c: number): [number, number] => [R.x0 + ((c % R.w) + 0.5) * CELL, R.z0 + (Math.floor(c / R.w) + 0.5) * CELL];

/** `at(s)`: the road, by the metre. */
/** Whether each group of animals has its own row of chances, by its place and the minute, and the scout by the meeting (docs/strata-animals-steady.md): then a small change of the land changes the day only near it (`sums/upset.ts`), and not for everybody. Not yet switched on: it changes every day's animals once, and wants a quiet moment. */
export const STEADY = { on: false };
export function range(at: (s: number) => [number, number], end: number, reach = 3000): Range {
  const pts: [number, number, number][] = [];
  for (let s = 0; s <= end; s += CELL) pts.push([...at(s), s]);
  // (its squares lie where they lie, wherever the road's furthest bend is)
  const from = (k: 0 | 1) => { const v = Math.min(...pts.map((p) => p[k])) - reach; return STEADY.on ? 625 * Math.floor(v / 625) : v; },
    x0 = from(0), z0 = from(1),
    w = Math.ceil((Math.max(...pts.map((p) => p[0])) + reach - x0) / CELL), h = Math.ceil((Math.max(...pts.map((p) => p[1])) + reach - z0) / CELL), n = w * h,
    F = () => new Float32Array(n),
    R: Range = { x0, z0, w, h, high: F(), steep: F(), deep: F(), biome: new Uint8Array(n).fill(255), grass: F(), wood: F(), is: new Uint8Array(n), water: F().fill(1e9), toWater: new Int32Array(n).fill(-1), off: F().fill(1e9), near: F(), cells: 0, at };
  // how far off the road each lies (in rows across each of its points: a circle's width in every row)
  for (const [x, z, s] of pts) {
    const j0 = Math.max(0, Math.floor((z - reach - z0) / CELL)), j1 = Math.min(h - 1, Math.floor((z + reach - z0) / CELL));
    for (let j = j0; j <= j1; j++) {
      const dz = z0 + (j + 0.5) * CELL - z, half = Math.sqrt(Math.max(0, reach * reach - dz * dz));
      for (let i = Math.max(0, Math.floor((x - half - x0) / CELL)); i <= Math.min(w - 1, Math.floor((x + half - x0) / CELL)); i++) {
        const d = Math.hypot(x0 + (i + 0.5) * CELL - x, dz), c = j * w + i;
        if (d < R.off[c]) (R.off[c] = d), (R.near[c] = s);
      }
    }
  }
  // the land itself
  const nine = new Float32Array(9);
  for (let c = 0; c < n; c++) {
    if (R.off[c] > reach) continue;
    R.cells++;
    const [x, z] = middle(R, c);
    let deep = 0, sea = false, sum = 0, wet = 0, most = 0;
    // (far off, by its middle alone)
    if (R.off[c] > FINE) {
      const y = ground(x, z), d = G.level - y, sea1 = G.sea, wet1 = d > 0.02;
      R.deep[c] = wet1 ? d : 0;
      R.high[c] = wet1 ? G.level : y;
      R.steep[c] = wet1 ? 0 : Math.abs(ground(x + 14, z + 14) - y) / 16;
      R.biome[c] = biomeAt(x, z);
      R.is[c] = sea1 && wet1 ? 4 : wet1 && d > 0.8 ? 2 : 1;
      continue;
    }
    // (nine points of it, 13 m apart: a river is narrower than a square, and so is a cliff)
    for (let k = 0; k < 9; k++) {
      const y = ground(x + ((k % 3) - 1) * 13.3, z + (Math.floor(k / 3) - 1) * 13.3), d = G.level - y;
      if (d > 0.02) wet++, (deep = Math.max(deep, d)), (sea ||= G.sea);
      nine[k] = d > 0.02 ? G.level : y;
      sum += nine[k];
    }
    for (let k = 0; k < 9; k++) {
      if (k % 3 < 2) most = Math.max(most, Math.abs(nine[k + 1] - nine[k]));
      if (k < 6) most = Math.max(most, Math.abs(nine[k + 3] - nine[k]));
    }
    R.deep[c] = deep;
    R.high[c] = sum / 9;
    R.biome[c] = onTop(() => biomeAt(x, z));
    R.steep[c] = most / 13.3;
    R.is[c] = sea && wet > 4 ? 4 : deep > 0.8 ? 2 : 1;
  }
  for (let c = 0; c < n; c++) {
    if (R.is[c] !== 1) continue;
    const [x, z] = middle(R, c), b = R.biome[c], flat = Math.max(0, 1 - R.steep[c] / 0.8);
    kindOf(x, z, R.high[c], R.steep[c], b);
    R.wood[c] = Math.min(1, GK.forest);
    R.grass[c] = (GRASS[BIOMES[b]?.zone ?? -1] ?? 0.6) * flat * (1 - 0.6 * R.wood[c]) * (0.35 + 1.1 * vnoise(x / 260, z / 260, 811)) * (R.deep[c] > 0 ? 0.4 : 1);
  }
  // the way to the water: from where one can stand and drink outward over all that one can walk
  const heap: [number, number][] = [], sides = [-1, 1, -w, w, -w - 1, -w + 1, w - 1, w + 1],
    push = (d: number, c: number) => { let i = heap.length; heap.push([d, c]); while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= d) break; (heap[i] = heap[p]), (i = p); } heap[i] = [d, c]; },
    pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[k][0] >= last[0]) break; (heap[i] = heap[k]), (i = k); } heap[i] = last; } return top; };
  for (let c = 0; c < n; c++) if (R.is[c] === 1 && R.steep[c] < 0.45 && (R.deep[c] > 0.05 || sides.some((o) => R.is[c + o] === 2))) (R.water[c] = 0), (R.toWater[c] = c), push(0, c);
  while (heap.length) {
    const [d, c] = pop();
    if (d > R.water[c]) continue;
    for (const o of sides) {
      const q = c + o;
      if (q < 0 || q >= n || R.is[q] !== 1 || R.steep[q] > 0.7) continue;
      // (rounded as it is kept: else what was rounded up is "nearer" each time it is asked, every square is gone over again and again, and a day with land far from any water never came to an end: 2 January 2027)
      const e = Math.fround(d + CELL * (Math.abs(o) === 1 || Math.abs(o) === w ? 1 : 1.414) * (1 + 2 * R.steep[q]));
      if (e < R.water[q]) (R.water[q] = e), (R.toWater[q] = c), push(e, q);
    }
  }
  return R;
}
/** Whether one sees from a place `up` over its ground to another: over the squares between, and through what wood stands in them (0: not at all, 1: all open). */
export function open(R: Range, x0: number, z0: number, y0: number, x1: number, z1: number, y1: number) {
  const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(d / 30));
  let clear = 1;
  for (let k = 1; k < n; k++) {
    const t = k / n, c = cellOf(R, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t);
    if (c < 0) return 0;
    if (R.high[c] > y0 + (y1 - y0) * t + 0.5) return 0;
    // (few trees stand in what is called a wood here: one sees some hundred metres into the thickest)
    clear *= 1 - 0.18 * R.wood[c];
  }
  return clear;
}
