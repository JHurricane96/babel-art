/** How deep (m) water's bed can be told to lie: only its edges matter. */
export const WADE = 6;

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
