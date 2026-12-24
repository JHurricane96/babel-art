// A first land to look at, soon: exact round a place, and further off only every so many-th point asked for and the rest drawn between them. After a jump the page showed nothing until some
// eight million points had been worked out (the owner, 2026-12-24: "painful due to load times"); near by one needs all of them, half a kilometre off hardly one in sixteen for the few
// seconds until the true land is laid behind it, as it is on the way.
import { type Band, buildBand } from "../vista/grids";
import type { GridSpec } from "../vista/common";

/** Exact within `r` metres of x, z (a square); elsewhere every `every`-th point (a power of 2, and the band's rows a multiple of it). */
export interface Rough { x: number; z: number; r: number; every: number }

export function roughBand(gi: number, r0: number, r1: number, g: GridSpec, route: number[][], wade: number, o: Rough): Band {
  const n = g.n,
    k = o.every,
    rows = r1 - r0,
    // the thin land: one row and one column more than fit, so that there is always a next point (its trees are not asked for: 1 for the grid)
    m = n / k,
    thin = buildBand(1, r0 / k, r1 / k + 1, { x0: g.x0, z0: g.z0, cell: g.cell * k, n: m + 1 }, [], wade),
    h = new Float32Array(rows * n),
    nrm = new Uint8Array(rows * n * 4),
    kind = new Uint8Array(rows * n * 2),
    road = new Uint8Array(rows * n).fill(255);
  const H = thin.h,
    N = thin.nrm,
    K = thin.kind,
    w = m + 1;
  for (let r = 0; r < rows; r++) {
    const a = Math.floor(r / k),
      v = r / k - a,
      near = v < 0.5 ? a : a + 1;
    for (let c = 0; c < n; c++) {
      const b = Math.floor(c / k),
        u = c / k - b,
        i = a * w + b,
        at = r * n + c,
        // (what the ground is, and how deep the water: as the nearest point has it)
        q = near * w + (u < 0.5 ? b : b + 1),
        w0 = (1 - u) * (1 - v),
        w1 = u * (1 - v),
        w2 = (1 - u) * v,
        w3 = u * v;
      h[at] = H[i] * w0 + H[i + 1] * w1 + H[i + w] * w2 + H[i + w + 1] * w3;
      for (let e = 0; e < 4; e++) nrm[at * 4 + e] = e === 2 ? N[q * 4 + 2] : N[i * 4 + e] * w0 + N[(i + 1) * 4 + e] * w1 + N[(i + w) * 4 + e] * w2 + N[(i + w + 1) * 4 + e] * w3 + 0.5;
      kind[at * 2] = K[q * 2];
      kind[at * 2 + 1] = K[q * 2 + 1];
    }
  }
  // the exact land round the place: worked out with a few points more to the sides, so that its slopes are right to its edge
  let trees: Float32Array | undefined = gi === 0 ? new Float32Array(0) : undefined;
  const P = 4,
    c0 = Math.max(0, Math.floor((o.x - o.r - g.x0) / g.cell)),
    c1 = Math.min(n, Math.ceil((o.x + o.r - g.x0) / g.cell)),
    q0 = Math.max(r0, Math.floor((o.z - o.r - g.z0) / g.cell)),
    q1 = Math.min(r1, Math.ceil((o.z + o.r - g.z0) / g.cell));
  if (c1 > c0 && q1 > q0) {
    const from = Math.max(0, c0 - P),
      wide = Math.min(n, c1 + P) - from,
      // (rows are counted from the grid's own first, and may not go beyond its last)
      fine = buildBand(gi, q0, q1, { x0: g.x0 + from * g.cell, z0: g.z0, cell: g.cell, n: wide }, route, wade, n);
    for (let r = q0; r < q1; r++) {
      const s = (r - q0) * wide + c0 - from,
        e = s + c1 - c0,
        at = (r - r0) * n + c0;
      h.set(fine.h.subarray(s, e), at);
      nrm.set(fine.nrm.subarray(s * 4, e * 4), at * 4);
      kind.set(fine.kind.subarray(s * 2, e * 2), at * 2);
      road.set(fine.road.subarray(s, e), at);
    }
    if (fine.trees) {
      const T = fine.trees,
        keep: number[] = [],
        x0 = g.x0 + (c0 - 0.5) * g.cell,
        x1 = g.x0 + (c1 - 0.5) * g.cell;
      for (let i = 0; i < T.length; i += 6) if (T[i] >= x0 && T[i] < x1) for (let e = 0; e < 6; e++) keep.push(T[i + e]);
      trees = Float32Array.from(keep);
    }
  }
  return { gi, r0, r1, h, nrm, road, kind, trees };
}
