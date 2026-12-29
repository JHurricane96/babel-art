// Vista grids: the land (land.ts, from a generated world) sampled for the renderer, a band of rows
// at a time (workers build bands in parallel). Per cell: the surface height (ground, or water
// where there is water), its normal and hollowness (for shading), the woods' density, what the
// ground is (KIND) and its biome. The fine grid also says where its trees stand and how far the
// nearest road is.
import { LEDGE } from "./aloft";
import { G, GK, biomeAt, ground, kindOf, pickTree, tops, woodsOf } from "./land";
import { type GridSpec, KIND, TREE_KINDS, hash2, hypot2, hypot3, nearest } from "./common";

export interface Band {
  /** Where it is a floating island's (not 0), if there is one in it. */
  aloft?: Uint8Array;
  /** Points by a cliff's edge to be told as part of it (below). */
  corners?: number[];
  gi: number;
  r0: number;
  r1: number;
  /** Surface height: ground, or the water's surface. */
  h: Float32Array;
  /** RGBA8: normal x and z (0..255 for -1..1), hollowness, woods' density. */
  nrm: Uint8Array;
  /** Fine grid: distance to the nearest road, 0.05 m a step (so roads have smooth edges). */
  road: Uint8Array;
  /** Two bytes a cell: the kind of ground, and the biome (255 for water). */
  kind: Uint8Array;
  /** Fine grid of the painted page: how far each point lies inside the edge of a pool (`shored`). */
  shore?: Uint8Array;
  /** Fine grid only: trees, 6 floats each (x, y, z, height in metres, kind, variant). */
  trees?: Float32Array;
  /** Of a band that is partly sketched: what a point of a sketched part is when it is made in full (undefined: it is so already). Points are counted as in `h`. */
  exact?: (o: number) => Point | undefined;
}
/** A point of the land made in full: the same as `h`, `kind` and `nrm` say of it then, and what a tree there asks besides. */
export interface Point {
  h: number;
  /** (255: water) */
  biome: number;
  /** The third of `nrm`: how deep the water is (of land: nothing). */
  deep: number;
  gh: number;
  /** What the ground is there, how steep, and the woods. (Asks the ground four times more: only when it is wanted.) */
  more: () => { kind: number; woods: number; slope: number; forest: number; edge: number };
}

/** How far (m) a place lies inside a pool's edge as a byte: 3 cm a step, 4 m either way (0: no pool near). */
export const shored = (m: number) => Math.max(0, Math.min(255, Math.round(m * 32) + 128));
/** How deep a field's water is (m), so far inside its edge: the land there is told as high as the water, for it is drawn as that (../painted/ground.ts). */
const waded = (m: number) => 0.28 * Math.max(0, Math.min(1, m / 1.4));
/** How many columns a part of a band has that may be sketched. */
export const PART = 128;
/** `wade` (m): in water, put how deep it is where the hollowness goes, 0..255 for 0 to `wade` m (the painted page lays the water over its bed). `sketch`: for each PART columns, whether
 * they need only be sketched for now: 0, or every how many points each way the ground is asked (4: a sixteenth of the work; 2: a quarter), straight between. The trees on it stand where they will when it is made in full, to the last bit:
 * the ground is asked in full where one may stand (`exact`). */
export function buildBand(gi: number, r0: number, r1: number, g: GridSpec, route: number[][], wade = 0, most = g.n, sketch?: Uint8Array): Band {
  // (`most`: how many rows the grid has, where a band is only part of its columns)
  // (floating islands, for who asks from on top, `onTop`: 1 where the ground is an island's, 2 where that is bare, at its edge and beyond. Their parts are never only sketched)
  const lofty = gi ? [] : tops().filter(({ x, z, reach }) => x + reach > g.x0 && x - reach < g.x0 + g.n * g.cell && z + reach > g.z0 + (r0 - 4) * g.cell && z - reach < g.z0 + (r1 + 4) * g.cell);
  if (sketch && lofty.length) sketch = sketch.map((v, part) => (lofty.some(({ x, z, reach }) => x + reach > g.x0 + part * PART * g.cell && x - reach < g.x0 + (part + 1) * PART * g.cell) ? 0 : v));
  const n = g.n,
    M = 4,
    ra = Math.max(0, r0 - M),
    rb = Math.min(most, r1 + M),
    rows = rb - ra,
    groundH = new Float32Array(rows * n),
    surf = new Float32Array(rows * n),
    wk = new Uint8Array(rows * n),
    DR = new Float32Array(rows * n),
    lies = new Uint8Array((r1 - r0) * n),
    /** How far inside a pool's edge each point lies, for the finest grid of the painted page. */
    SH = gi === 0 && wade ? new Uint8Array(rows * n) : undefined;
  const up = lofty.length ? new Uint8Array(rows * n) : undefined,
    /** Whether two points are both on an island, or both below. */
    alike = (i: number, j: number) => !up || !up[i] === !up[j];
  for (const t of lofty)
    for (let r = Math.max(ra, Math.floor((t.z - t.reach - g.z0) / g.cell)); r < Math.min(rb, (t.z + t.reach - g.z0) / g.cell); r++)
      for (let c = Math.max(0, Math.floor((t.x - t.reach - g.x0) / g.cell)); c < Math.min(n, (t.x + t.reach - g.x0) / g.cell); c++) {
        const i = t.inside(g.x0 + c * g.cell, g.z0 + r * g.cell);
        if (i > -LEDGE) up![(r - ra) * n + c] = i < 0.5 ? 2 : 1;
      }
  for (let r = ra; r < rb; r++) {
    const z = g.z0 + r * g.cell;
    for (let c = 0; c < n; c++) {
      if (sketch?.[(c / PART) | 0]) {
        c += PART - 1;
        continue;
      }
      const x = g.x0 + c * g.cell,
        i = (r - ra) * n + c,
        h = ground(x, z);
      groundH[i] = h;
      surf[i] = Math.max(h, G.level);
      wk[i] = G.level > h ? (G.lava ? 3 : G.glass ? (SH && G.shore > -1e8 ? 5 : 4) : G.lake || G.sea ? 2 : 1) : 0;
      if (SH) SH[i] = shored(G.shore);
      DR[i] = G.river - G.rw;
      // (which country it is, while what its height was reckoned from is still at hand; in water nobody asks)
      if (!wk[i] && r >= r0 && r < r1) lies[(r - r0) * n + c] = biomeAt(x, z, g.cell);
    }
  }
  if (sketch)
    for (let part = 0; part < sketch.length; part++) {
      if (!sketch[part]) continue;
      const SPARSE = sketch[part],
        c0 = part * PART,
        w = PART / SPARSE + 1,
        tall = Math.ceil(rows / SPARSE) + 1,
        H = new Float32Array(w * tall);
      for (let q = 0; q < tall; q++)
        for (let p = 0; p < w; p++) {
          const h = ground(g.x0 + (c0 + p * SPARSE) * g.cell, g.z0 + (ra + q * SPARSE) * g.cell),
            wet = G.level > h ? (G.lava ? 3 : G.glass ? (SH && G.shore > -1e8 ? 5 : 4) : G.lake || G.sea ? 2 : 1) : 0,
            edge = shored(G.shore);
          H[q * w + p] = h;
          for (let y = q * SPARSE; y < Math.min(rows, (q + 1) * SPARSE); y++)
            for (let c = c0 + p * SPARSE; c < Math.min(c0 + PART, n, c0 + (p + 1) * SPARSE); c++) (wk[y * n + c] = wet), SH && (SH[y * n + c] = edge), (DR[y * n + c] = G.river - G.rw), (surf[y * n + c] = G.level);
        }
      for (let y = 0; y < rows; y++)
        for (let c = c0; c < Math.min(c0 + PART, n); c++) {
          const v = (y % SPARSE) / SPARSE,
            u = ((c - c0) % SPARSE) / SPARSE,
            a = Math.floor(y / SPARSE) * w + Math.floor((c - c0) / SPARSE),
            h = (H[a] * (1 - u) + H[a + 1] * u) * (1 - v) + (H[a + w] * (1 - u) + H[a + w + 1] * u) * v;
          groundH[y * n + c] = h;
          surf[y * n + c] = wk[y * n + c] ? Math.max(h, surf[y * n + c]) : h;
        }
    }
  // The day's route, on the fine grid: its distance (for the path's edges, drawn when asked) and no
  // trees on it.
  const out = r1 - r0,
    road = new Uint8Array(out * n).fill(255),
    onRoad = new Uint8Array(out * n);
  if (gi === 0)
    for (let k = 0; k < route.length - 1; k++) {
      const [ax, az] = route[k],
        [bx, bz] = route[k + 1],
        c0 = Math.max(0, Math.floor((Math.min(ax, bx) - 13 - g.x0) / g.cell)),
        c1 = Math.min(n - 1, Math.ceil((Math.max(ax, bx) + 13 - g.x0) / g.cell)),
        q0 = Math.max(r0, Math.floor((Math.min(az, bz) - 13 - g.z0) / g.cell)),
        q1 = Math.min(r1 - 1, Math.ceil((Math.max(az, bz) + 13 - g.z0) / g.cell));
      for (let r = q0; r <= q1; r++)
        for (let c = c0; c <= c1; c++) {
          const d = nearest([route[k], route[k + 1]], g.x0 + c * g.cell, g.z0 + r * g.cell),
            o = (r - r0) * n + c;
          road[o] = Math.min(road[o], Math.round(Math.min(12.7, d) * 20));
          if (d < 5) onRoad[o] = 1;
        }
    }
  const h = new Float32Array(out * n),
    nrm = new Uint8Array(out * n * 4),
    kind = new Uint8Array(out * n * 2),
    trees: number[] = [],
    cell = g.cell,
    R = Math.max(1, Math.round(6 / cell)),
    ac = Math.round(g.x0 / cell),
    ar = Math.round(g.z0 / cell);
  /** A point of a sketched part in full: as the loop below has it where nothing is sketched. */
  const known = new Map<number, Point>(),
    full = (r: number, c: number): Point => {
      const o = (r - r0) * n + c,
        had = known.get(o);
      if (had) return had;
      const x = g.x0 + c * cell,
        z = g.z0 + r * cell,
        whole = ground(x, z),
        gh = Math.fround(whole),
        surf = Math.fround(Math.max(whole, G.level)),
        water = G.level > whole ? (G.lava ? 3 : G.glass ? (SH && G.shore > -1e8 ? 5 : 4) : G.lake || G.sea ? 2 : 1) : 0,
        shore = Math.fround(G.river - G.rw) < 4 && cell <= 16,
        b = biomeAt(x, z, cell),
        up = (a: number, b: number) => Math.fround(ground(g.x0 + a * cell, g.z0 + b * cell));
      let so: ReturnType<Point["more"]> | undefined;
      const more = () => {
        if (so) return so;
        const [xl, xr] = [c > 0 ? c - 1 : c, c < n - 1 ? c + 1 : c],
          [zd, zu] = [r > ra ? r - 1 : r, r < rb - 1 ? r + 1 : r],
          slope = hypot2((up(xr, r) - up(xl, r)) / ((xr - xl) * cell || 1), (up(c, zu) - up(c, zd)) / ((zu - zd) * cell || 1));
        let kind: number = water === 5 ? KIND.POOL : water === 4 ? KIND.STILL : water === 3 ? KIND.LAVA : water === 2 ? KIND.LAKE : KIND.RIVER,
          forest = 0,
          edge = 0;
        if (!water) shore ? (kind = KIND.SHORE) : ((kind = kindOf(x, z, gh, slope, b)), (forest = GK.forest), (edge = GK.edge));
        return (so = { kind, woods: Math.round(forest * 255), slope, forest, edge });
      };
      const p = { h: surf, biome: water ? 255 : b, deep: water && wade ? Math.round(Math.min(1, Math.max(0.004, (water === 5 ? waded(G.shore) : surf - gh) / wade)) * 255) : 0, gh, more };
      known.set(o, p);
      return p;
    },
    // (how likely a tree is at most on each part: by the thickest woods of any country on it, or within the 25 m that they mix over)
    likely = sketch && gi === 0 ? Array.from(sketch, (on, part) => {
      let most = 0;
      if (on) for (let r = r0 - 16; r <= r1 + 16; r += 16) for (let c = part * PART - 16; c <= (part + 1) * PART + 16; c += 16) most = Math.max(most, woodsOf(biomeAt(g.x0 + c * cell, g.z0 + r * cell)).dense);
      return Math.min(0.24, most * 2.6);
    }) : [];
  for (let r = r0; r < r1; r++) {
    const z = g.z0 + r * cell,
      li = r - ra;
    for (let c = 0; c < n; c++) {
      const x = g.x0 + c * cell,
        i = li * n + c,
        o = (r - r0) * n + c,
        gh = groundH[i],
        xl = c > 0 && alike(i, i - 1) ? i - 1 : i,
        xr = c < n - 1 && alike(i, i + 1) ? i + 1 : i,
        zd = li > 0 && alike(i, i - n) ? i - n : i,
        zu = li < rows - 1 && alike(i, i + n) ? i + n : i,
        hx = (groundH[xr] - groundH[xl]) / ((xr - xl) * cell || 1),
        hz = (groundH[zu] - groundH[zd]) / (((zu - zd) / n) * cell || 1),
        slope = hypot2(hx, hz),
        water = wk[i];
      // Hollowness: how far the ground lies below its neighbours a few metres off.
      let avg = 0,
        cnt = 0;
      // (R cells east, west, north and south, in that order.)
      if (c + R < n && alike(i, i + R)) (avg += groundH[i + R]), cnt++;
      if (c - R >= 0 && alike(i, i - R)) (avg += groundH[i - R]), cnt++;
      if (li + R < rows && alike(i, i + R * n)) (avg += groundH[i + R * n]), cnt++;
      if (li - R >= 0 && alike(i, i - R * n)) (avg += groundH[i - R * n]), cnt++;
      const hollow = cnt ? Math.max(0, Math.min(1, 0.5 + (avg / cnt - gh) / (cell * R * 0.6))) : 0.5;
      const nl = hypot3(hx, 1, hz),
        nx = water && !wade ? 0 : -hx / nl,
        nz = water && !wade ? 0 : -hz / nl;
      // What the ground is. (Of what is sketched: as at the last point that was asked for.)
      const rough = sketch?.[(c / PART) | 0] ?? 0,
        like = rough && (c % rough || r % rough) ? (r - (r % rough) - r0) * n + c - (c % rough) : -1,
        b = like >= 0 ? kind[like * 2 + 1] : rough ? biomeAt(x, z, cell) : lies[o];
      let k: number = KIND.GRASS,
        forest = 0,
        edge = 0;
      if (like >= 0) (k = kind[like * 2]), (forest = nrm[like * 4 + 3] / 255);
      else if (water) k = water === 5 ? KIND.POOL : water === 4 ? KIND.STILL : water === 3 ? KIND.LAVA : water === 2 ? KIND.LAKE : KIND.RIVER;
      else if (DR[i] < 4 && cell <= 16) k = KIND.SHORE;
      else (k = kindOf(x, z, gh, slope, b)), (forest = GK.forest), (edge = GK.edge);
      if (up?.[i] === 2) (k = KIND.SAND), (forest = edge = 0);
      h[o] = surf[i];
      nrm[o * 4] = Math.round((nx * 0.5 + 0.5) * 255);
      nrm[o * 4 + 1] = Math.round((nz * 0.5 + 0.5) * 255);
      nrm[o * 4 + 2] = Math.round((water && wade ? Math.min(1, Math.max(0.004, (water === 5 ? waded((SH![i] - 128) / 32) : surf[i] - gh) / wade)) : hollow) * 255);
      nrm[o * 4 + 3] = Math.round(forest * 255);
      kind[o * 2] = k;
      kind[o * 2 + 1] = water ? 255 : b;
      // Trees (fine grid): thick in the woods, scattered in the open, by what the biome grows.
      if (gi !== 0 || onRoad[o]) continue;
      if (rough) {
        const drawn = hash2(c + ac, r + ar, 11);
        if (drawn >= likely[(c / PART) | 0] || !mayGrow(drawn, c + ac, r + ar, x, z, gh, biomeAt(x, z, cell))) continue;
        const p = full(r, c);
        if (p.biome === 255) continue;
        const m = p.more();
        if (m.slope > 0.9) continue;
        const t = treeAtCell(c + ac, r + ar, x, z, p.gh, m.slope, p.biome, m.kind, m.forest, m.edge, cell);
        if (t) trees.push(...t);
        continue;
      }
      if (water || slope > 0.9) continue;
      // Trees hang on the world's own cells (not the grid's), so a grid laid elsewhere grows the
      // same trees where it overlaps.
      const t = treeAtCell(c + ac, r + ar, x, z, gh, slope, b, k, forest, edge, cell);
      if (t) trees.push(...t);
    }
  }
  // Where the edge of a cliff runs aslant across the grid, a point can have level ground to all four sides and the drop only across a corner. It counted as level, and the triangle that hangs from it down the wall (or
  // stands up it from its foot) was as green as the meadow: a row of teeth. It is told with that slope, and what the ground is on it, as everywhere else along the edge. (Four numbers each: which point, how it leans to
  // the east and north, its kind. The caller puts them in once it has planted: what grows goes by the point itself.)
  const corners: number[] = [];
  if (gi < 2)
    for (let r = Math.max(r0, ra + 1); r < Math.min(r1, rb - 1); r++)
      for (let c = 1; c < n - 1; c++) {
        const i = (r - ra) * n + c,
          y = groundH[i];
        let most = 2.83 * cell,
          u = 0,
          v = 0;
        for (let k = 0; k < 4; k++) {
          const a = k & 1 ? 1 : -1, b = k & 2 ? 1 : -1, d = Math.abs(groundH[i + a + b * n] - y);
          if (d > most && alike(i, i + a + b * n)) (most = d), (u = a), (v = b);
        }
        if (!u || wk[i] || sketch?.[(c / PART) | 0]) continue;
        if (hypot2(groundH[i + 1] - groundH[i - 1], groundH[i + n] - groundH[i - n]) > 2.4 * cell) continue;
        const s = (groundH[i + u + v * n] - y) / (2 * cell), nl = hypot3(s, 1, s), x = g.x0 + c * cell, z = g.z0 + r * cell;
        corners.push((r - r0) * n + c, Math.round(((-u * s) / nl) * 127.5 + 127.5), Math.round(((-v * s) / nl) * 127.5 + 127.5), kindOf(x, z, y, most / (1.414 * cell), kind[((r - r0) * n + c) * 2 + 1]));
      }
  return { gi, r0, r1, h, nrm, road, kind, shore: SH?.slice((r0 - ra) * n, (r1 - ra) * n), corners, trees: gi === 0 ? Float32Array.from(trees) : undefined, aloft: up?.slice((r0 - ra) * n, (r1 - ra) * n), exact: sketch && ((o) => (sketch[((o % n) / PART) | 0] ? full(r0 + Math.floor(o / n), o % n) : undefined)) };
}

/** Whether a cell grows a tree, if it is drawn `p` (0 to 1) there: thick in the woods, thinning to their edge; outside, a wood thins out into the open over some tens of metres (from a third of its density
 * at its edge), not from all to a few at a line. */
function grows(p: number, b: number, k: number, forest: number, edge: number) {
  const { dense } = woodsOf(b);
  if (dense <= 0) return false;
  const thick = Math.min(0.24, dense * 2.6),
    open = dense * 0.09;
  return k === KIND.FOREST || k === KIND.CONIFER ? p < thick * (0.35 + 0.65 * forest) : p < open + Math.max(0, thick * 0.35 - open) * edge * edge;
}
/** Whether `treeAtCell` could say yes there, whatever the slope: to know that the ground is asked five times, and 24 cells in 25 that are drawn low enough grow nothing for want of a wood.
 * (Level and steep: woods stand on the steep sides of some lands only.) */
function mayGrow(p: number, wc: number, wr: number, x: number, z: number, gh: number, b: number) {
  const bo = biomeAt(x + (hash2(wc, wr, 18) - 0.5) * 50, z + (hash2(wc, wr, 19) - 0.5) * 50);
  for (const c of bo === b ? [b] : [b, bo]) {
    if (p >= woodsOf(c).dense * 2.6) continue;
    for (const slope of [0, 0.7]) if (grows(p, c, kindOf(x, z, gh, slope, c), GK.forest, GK.edge)) return true;
  }
  return false;
}
/** The tree a world cell of the fine grid grows (cells `cell` apart, counted from 0), if any: where
 * it stands, its foot's height, its height, its kind (TREE_KINDS) and which drawing (any number:
 * main.ts takes it modulo the kind's drawings). Thick in the woods, scattered in the open, by what
 * the biome grows. The caller says where none grow (water, the walked line, slopes over 0.9) and
 * what the ground is there (b, k, and GK's forest and edge from kindOf). buildBand grows the trees
 * with it, and Find (main.ts) asks it where a kind grows beyond the fine grid. */
export function treeAtCell(wc: number, wr: number, x: number, z: number, gh: number, slope: number, b: number, k: number, forest: number, edge: number, cell: number) {
  const p = hash2(wc, wr, 11);
  // (No tree is likelier than this anywhere: below.)
  if (p >= 0.24) return null;
  // Where two biomes meet, their trees mix over some 50 m (each cell's from a point up to 25 m
  // off), as their cover does: woods stopped at the line, and the open land's few trees began.
  let bt = b,
    kt = k,
    ft = forest,
    et = edge;
  const bo = biomeAt(x + (hash2(wc, wr, 18) - 0.5) * 50, z + (hash2(wc, wr, 19) - 0.5) * 50);
  if (bo !== b && k !== KIND.SHORE) (bt = bo), (kt = kindOf(x, z, gh, slope, bo)), (ft = GK.forest), (et = GK.edge);
  if (!grows(p, bt, kt, ft, et)) return null;
  const tk = pickTree(bt, hash2(wc, wr, 17), x, z),
    [h0, h1] = TREE_KINDS[tk].h;
  return [x + (hash2(wc, wr, 12) - 0.5) * cell * 0.9, gh - 0.3, z + (hash2(wc, wr, 13) - 0.5) * cell * 0.9, h0 + (h1 - h0) * hash2(wc, wr, 15), tk, Math.floor(hash2(wc, wr, 16) * 720)] as const;
}
