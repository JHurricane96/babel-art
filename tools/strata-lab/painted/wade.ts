/** How deep (m) water's bed can be told to lie: only its edges matter. */
export const WADE = 6;

/** How wrong the land's shape gets if only every 2nd, 4th or 8th point of a grid is drawn (m, at most): for each square of 32 such steps. A band is 128 rows
 * high, so the squares of every 8th point come in halves. (The last few rows of a band, whose next points lie in another, are left out.) */
export const STEPS = [2, 4, 8];
export function coarser(h: Float32Array, n: number): Float32Array[] {
  const rows = h.length / n;
  return STEPS.map((k) => {
    const w = 32 * k,
      tall = Math.min(w, 128),
      out = new Float32Array((n / w) * (rows / tall));
    for (let r = 0; r + k < rows; r += k)
      for (let c = 0; c + k < n; c += k) {
        const a = h[r * n + c],
          b = h[r * n + c + k],
          d = h[(r + k) * n + c],
          e = h[(r + k) * n + c + k];
        let most = 0;
        for (let y = 0; y < k; y++)
          for (let x = 0; x < k; x++) {
            const u = x / k,
              v = y / k,
              off = Math.abs(h[(r + y) * n + c + x] - ((a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + e * u) * v));
            if (off > most) most = off;
          }
        const i = Math.floor(r / tall) * (n / w) + Math.floor(c / w);
        if (most > out[i]) out[i] = most;
      }
    return out;
  });
}
