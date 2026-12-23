// What hides what: for each way we look, how high the land stands up to each distance. What lies further off and lower is behind a hill, and need not be
// drawn. Worked out from the land's heights, on the processor, a few lines of sight a frame as we go.
const COLS = 900,
  NEAR = 36;
const DIST: number[] = [];
for (let d = NEAR; d < 70000; d *= 1.13) DIST.push(d);
const K = DIST.length;
/** How far (as a slope) a thing must lie under the ridge before it is taken for hidden: we go on before a line is looked along again, and between two lines
 * there may be a notch. */
const SPARE = 0.02;
/** How far up (m) we may go before what is hidden is asked again: the hills are looked at from so much higher than we are. */
export const RISE = 2;
/** How far (m) from where a line was looked along it still tells. */
const STILL = 1.7;
export class Horizon {
  /** For each line of sight (from north round by east), the highest slope met up to each distance; and where from. */
  private top = new Float32Array(COLS * K).fill(-1e9);
  private from = new Float64Array(COLS * 3).fill(1e12);
  private next = 0;
  private at = { x: 0, y: 0, z: 0 };
  on = true;
  /** Look round from a place in the world (`y` the eye's height), `half` the view's half width (radians). `anew`: all of it, and at once. */
  look(x: number, y: number, z: number, yaw: number, half: number, height: (x: number, z: number) => number, anew: boolean) {
    this.at = { x, y, z };
    const c0 = Math.floor(((yaw - half - 0.3) / 6.283185307) * COLS),
      n = Math.min(COLS, Math.ceil(((2 * half + 0.6) / 6.283185307) * COLS)),
      F = this.from;
    // those that do not tell any more, and a few of the others in turn
    let some = Math.ceil(n / 14);
    const old: number[] = [];
    for (let i = 0; i < n; i++) {
      const c = (((c0 + i) % COLS) + COLS) % COLS;
      if (anew || Math.abs(F[c * 3] - x) + Math.abs(F[c * 3 + 2] - z) > STILL * 0.8 || Math.abs(F[c * 3 + 1] - y) > RISE * 0.5) old.push(c);
    }
    for (const c of old) this.along(c, x, y, z, height);
    some -= old.length;
    for (; some > 0; some--) this.along((((c0 + (this.next++ % n)) % COLS) + COLS) % COLS, x, y, z, height);
  }
  private along(c: number, x: number, y: number, z: number, height: (x: number, z: number) => number) {
    const w = ((c + 0.5) / COLS) * 6.283185307,
      s = Math.sin(w),
      o = Math.cos(w),
      up = y + RISE;
    let top = -1e9;
    for (let k = 0; k < K; k++) {
      // (what is hidden at a distance is hidden by what stands before it)
      this.top[c * K + k] = top;
      const t = (height(x + s * DIST[k], z + o * DIST[k]) - up) / DIST[k];
      if (t > top) top = t;
    }
    (this.from[c * 3] = x), (this.from[c * 3 + 1] = y), (this.from[c * 3 + 2] = z);
  }
  /** Whether a thing is behind the hills: from us (east, north) to its middle, how far it reaches round that, and the height of its top (m, in the world). `stay`: for how far
   * (radians) to both sides of it that must be so, if the answer is to serve while we go on some metres: a hillside close by moves far across what lies behind it. */
  hides(ex: number, ez: number, r: number, top: number, stay = 0) {
    const d = Math.hypot(ex, ez) - r;
    if (!this.on || d < NEAR * 1.3) return false;
    const m = Math.atan2(ex, ez),
      w = Math.asin(Math.min(1, r / (d + r))) + stay,
      c0 = Math.floor(((m - w) / 6.283185307) * COLS) - 1,
      c1 = Math.ceil(((m + w) / 6.283185307) * COLS) + 1;
    if (c1 - c0 > COLS / 2) return false;
    const k = Math.min(K - 1, Math.floor(Math.log(d / NEAR) / Math.log(1.13))),
      F = this.from,
      { x, y, z } = this.at;
    for (let i = c0; i <= c1; i++) {
      const c = ((i % COLS) + COLS) % COLS,
        up = top - F[c * 3 + 1] - RISE;
      // (nobody has looked that way of late)
      if (Math.abs(F[c * 3] - x) + Math.abs(F[c * 3 + 2] - z) > STILL || Math.abs(F[c * 3 + 1] - y) > RISE) return false;
      // (the slope of its top is steepest at its near edge if that is above us, at its far edge if below)
      if (this.top[c * K + k] < up / (up > 0 ? d : d + 2 * r) + SPARE) return false;
    }
    return true;
  }
}
