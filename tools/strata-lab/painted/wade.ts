/** How deep (m) water's bed can be told to lie: only its edges matter. */
export const WADE = 6;
/** The rice's steps, by the concept session (its recipes/rice-edge.md, 2026-12-25). `high`: from one to the next (m); `over`: how high the rim stands over the water, everywhere; the damp and the dry earth between water and grass, where a step is wide. */
export const STEP = { high: 4.2, over: 0.15, damp: 0.35, dry: 0.7 } as const;
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A field across, from its outer edge inward (m), by how wide the flat of the step is. `crest`: the rim one walks on; `dry`: from there down to the water's edge; `wade`: on under the water till it is `deep`; `inner`: the shore at the foot of the next bank. */
export function edgeOf(flat: number) { const k = smooth(2, 9, flat); return { crest: 0.35 + (0.8 - 0.35) * k, dry: 0.28 + (0.7 - 0.28) * k, wade: 0.45 + (1.4 - 0.45) * k, inner: 0.3 + (1.1 - 0.3) * k, deep: 0.2 + (0.28 - 0.2) * k }; }
/** How deep the bank up to the next step is (m), in a step `w` metres deep in all: some 50 degrees. */
export const bankOf = (w: number) => Math.max(2.6, Math.min(4, 0.34 * w));

/** How wrong the land's shape gets if only every 2nd, 4th or 8th point of a grid is drawn (m, at most): for each square of 16 such steps, as many as a band's 128 rows hold
 * of the last. (The last few rows of a band, whose next points lie in another, are left out.) `cell`, if given: how far (m) from one point to the next, to say how far the
 * surface is out across itself and not straight up: the face of a cliff that is 4 m too high is but 1 m from where it should be seen. */
export const STEPS = [2, 4, 8],
  BLOCK = 16;
export function coarser(h: Float32Array, n: number, cell = 0): Float32Array[] {
  const rows = h.length / n;
  return STEPS.map((k) => {
    const w = BLOCK * k,
      out = new Float32Array((n / w) * (rows / w));
    for (let r = 0; r + k < rows; r += k)
      for (let c = 0; c + k < n; c += k) {
        const a = h[r * n + c],
          b = h[r * n + c + k],
          d = h[(r + k) * n + c],
          e = h[(r + k) * n + c + k];
        let most = 0;
        const steep = cell ? Math.hypot(1, (b - a + e - d) / (2 * k * cell), (d - a + e - b) / (2 * k * cell)) : 1;
        for (let y = 0; y < k; y++)
          for (let x = 0; x < k; x++) {
            const u = x / k,
              v = y / k,
              off = Math.abs(h[(r + y) * n + c + x] - ((a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + e * u) * v));
            if (off > most) most = off;
          }
        const i = Math.floor(r / w) * (n / w) + Math.floor(c / w);
        if (most > out[i] * steep) out[i] = most / steep;
      }
    return out;
  });
}

/** The largest patch (m): the whole world and more. */
export const ROOT = 131072;
/** The same for the far grid, whose points do not fall on the patches' own: for patches of 128 m between points, 256 and so on up. (A fifth of a second's work: a worker does it, but for the first time.) */
export function farther(H: Float32Array, g: { cell: number; n: number }): Float32Array[] {
  const X0 = (g.cell * g.n) / 2 - ROOT / 2,
    at = (x: number, z: number) => {
      const u = Math.min(g.n - 1.001, Math.max(0, x / g.cell)),
        v = Math.min(g.n - 1.001, Math.max(0, z / g.cell)),
        c = u | 0,
        r = v | 0,
        i = r * g.n + c;
      return (H[i] * (1 - u + c) + H[i + 1] * (u - c)) * (1 - v + r) + (H[i + g.n] * (1 - u + c) + H[i + g.n + 1] * (u - c)) * (v - r);
    };
  return [0, 1, 2, 3, 4, 5].map((j) => {
    const sp = 128 << j,
      m = ROOT / sp,
      V = new Float32Array((m + 1) * (m + 1)),
      out = new Float32Array((m / BLOCK) ** 2);
    for (let r = 0; r <= m; r++) for (let c = 0; c <= m; c++) V[r * (m + 1) + c] = at(X0 + c * sp, X0 + r * sp);
    for (let r = 0; r < g.n; r++)
      for (let c = 0; c < g.n; c++) {
        const u = (c * g.cell - X0) / sp,
          v = (r * g.cell - X0) / sp,
          a = u | 0,
          b = v | 0,
          i = b * (m + 1) + a,
          off = Math.abs(H[r * g.n + c] - ((V[i] * (1 - u + a) + V[i + 1] * (u - a)) * (1 - v + b) + (V[i + m + 1] * (1 - u + a) + V[i + m + 2] * (u - a)) * (v - b))),
          o = Math.floor(b / BLOCK) * (m / BLOCK) + Math.floor(a / BLOCK);
        if (off > out[o]) out[o] = off;
      }
    return out;
  });
}
