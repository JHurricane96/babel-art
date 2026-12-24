// Vista grids: the land (land.ts, from a generated world) sampled for the renderer, a band of rows
// at a time (workers build bands in parallel). Per cell: the surface height (ground, or water
// where there is water), its normal and hollowness (for shading), the woods' density, what the
// ground is (KIND) and its biome. The fine grid also says where its trees stand and how far the
// nearest road is.
import { G, GK, biomeAt, ground, kindOf, pickTree, woodsOf } from "./land";
import { type GridSpec, KIND, TREE_KINDS, hash2, hypot2, hypot3, nearest } from "./common";

export interface Band {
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
  /** Fine grid only: trees, 6 floats each (x, y, z, height in metres, kind, variant). */
  trees?: Float32Array;
}

/** How many columns a part of a band has that may be sketched, and every how many points it is then asked for. */
export const PART = 128,
  SPARSE = 4;
/** `wade` (m): in water, put how deep it is where the hollowness goes, 0..255 for 0 to `wade` m (the painted page lays the water over its bed). `sketch`: for each PART columns, whether
 * they need only be sketched for now (1): every fourth point each way, straight between, and no trees; a sixteenth of the work. */
export function buildBand(gi: number, r0: number, r1: number, g: GridSpec, route: number[][], wade = 0, most = g.n, sketch?: Uint8Array): Band {
  // (`most`: how many rows the grid has, where a band is only part of its columns)
  const n = g.n,
    M = 4,
    ra = Math.max(0, r0 - M),
    rb = Math.min(most, r1 + M),
    rows = rb - ra,
    groundH = new Float32Array(rows * n),
    surf = new Float32Array(rows * n),
    wk = new Uint8Array(rows * n),
    DR = new Float32Array(rows * n);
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
      wk[i] = G.level > h ? (G.lava ? 3 : G.glass ? 4 : G.lake || G.sea ? 2 : 1) : 0;
      DR[i] = G.river - G.rw;
    }
  }
  if (sketch)
    for (let part = 0; part < sketch.length; part++) {
      if (!sketch[part]) continue;
      const c0 = part * PART,
        w = PART / SPARSE + 1,
        tall = Math.ceil(rows / SPARSE) + 1,
        H = new Float32Array(w * tall);
      for (let q = 0; q < tall; q++)
        for (let p = 0; p < w; p++) {
          const h = ground(g.x0 + (c0 + p * SPARSE) * g.cell, g.z0 + (ra + q * SPARSE) * g.cell),
            wet = G.level > h ? (G.lava ? 3 : G.glass ? 4 : G.lake || G.sea ? 2 : 1) : 0;
          H[q * w + p] = h;
          for (let y = q * SPARSE; y < Math.min(rows, (q + 1) * SPARSE); y++)
            for (let c = c0 + p * SPARSE; c < Math.min(c0 + PART, n, c0 + (p + 1) * SPARSE); c++) (wk[y * n + c] = wet), (DR[y * n + c] = G.river - G.rw), (surf[y * n + c] = G.level);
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
  for (let r = r0; r < r1; r++) {
    const z = g.z0 + r * cell,
      li = r - ra;
    for (let c = 0; c < n; c++) {
      const x = g.x0 + c * cell,
        i = li * n + c,
        o = (r - r0) * n + c,
        gh = groundH[i],
        xl = c > 0 ? i - 1 : i,
        xr = c < n - 1 ? i + 1 : i,
        zd = li > 0 ? i - n : i,
        zu = li < rows - 1 ? i + n : i,
        hx = (groundH[xr] - groundH[xl]) / ((xr - xl) * cell || 1),
        hz = (groundH[zu] - groundH[zd]) / (((zu - zd) / n) * cell || 1),
        slope = hypot2(hx, hz),
        water = wk[i];
      // Hollowness: how far the ground lies below its neighbours a few metres off.
      let avg = 0,
        cnt = 0;
      // (R cells east, west, north and south, in that order.)
      if (c + R < n) (avg += groundH[i + R]), cnt++;
      if (c - R >= 0) (avg += groundH[i - R]), cnt++;
      if (li + R < rows) (avg += groundH[i + R * n]), cnt++;
      if (li - R >= 0) (avg += groundH[i - R * n]), cnt++;
      const hollow = cnt ? Math.max(0, Math.min(1, 0.5 + (avg / cnt - gh) / (cell * R * 0.6))) : 0.5;
      const nl = hypot3(hx, 1, hz),
        nx = water && !wade ? 0 : -hx / nl,
        nz = water && !wade ? 0 : -hz / nl;
      // What the ground is. (Of what is sketched: as at the last point that was asked for.)
      const rough = !!sketch?.[(c / PART) | 0],
        like = rough && (c % SPARSE || r % SPARSE) ? (r - (r % SPARSE) - r0) * n + c - (c % SPARSE) : -1,
        b = like >= 0 ? kind[like * 2 + 1] : biomeAt(x, z, cell);
      let k: number = KIND.GRASS,
        forest = 0,
        edge = 0;
      if (like >= 0) (k = kind[like * 2]), (forest = nrm[like * 4 + 3] / 255);
      else if (water) k = water === 4 ? KIND.STILL : water === 3 ? KIND.LAVA : water === 2 ? KIND.LAKE : KIND.RIVER;
      else if (DR[i] < 4 && cell <= 16) k = KIND.SHORE;
      else (k = kindOf(x, z, gh, slope, b)), (forest = GK.forest), (edge = GK.edge);
      h[o] = surf[i];
      nrm[o * 4] = Math.round((nx * 0.5 + 0.5) * 255);
      nrm[o * 4 + 1] = Math.round((nz * 0.5 + 0.5) * 255);
      nrm[o * 4 + 2] = Math.round((water && wade ? Math.min(1, Math.max(0.004, (surf[i] - gh) / wade)) : hollow) * 255);
      nrm[o * 4 + 3] = Math.round(forest * 255);
      kind[o * 2] = k;
      kind[o * 2 + 1] = water ? 255 : b;
      // Trees (fine grid): thick in the woods, scattered in the open, by what the biome grows.
      if (gi !== 0 || rough || water || onRoad[o] || slope > 0.9) continue;
      // Trees hang on the world's own cells (not the grid's), so a grid laid elsewhere grows the
      // same trees where it overlaps.
      const t = treeAtCell(c + ac, r + ar, x, z, gh, slope, b, k, forest, edge, cell);
      if (t) trees.push(...t);
    }
  }
  return { gi, r0, r1, h, nrm, road, kind, trees: gi === 0 ? Float32Array.from(trees) : undefined };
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
  const { dense } = woodsOf(bt);
  if (dense <= 0) return null;
  // Thick in the woods, thinning to their edge; outside, a wood thins out into the open over some
  // tens of metres (from a third of its density at its edge), not from all to a few at a line.
  const woods = kt === KIND.FOREST || kt === KIND.CONIFER,
    thick = Math.min(0.24, dense * 2.6),
    open = dense * 0.09,
    want = woods ? p < thick * (0.35 + 0.65 * ft) : p < open + Math.max(0, thick * 0.35 - open) * et * et;
  if (!want) return null;
  const tk = pickTree(bt, hash2(wc, wr, 17), x, z),
    [h0, h1] = TREE_KINDS[tk].h;
  return [x + (hash2(wc, wr, 12) - 0.5) * cell * 0.9, gh - 0.3, z + (hash2(wc, wr, 13) - 0.5) * cell * 0.9, h0 + (h1 - h0) * hash2(wc, wr, 15), tk, Math.floor(hash2(wc, wr, 16) * 720)] as const;
}
