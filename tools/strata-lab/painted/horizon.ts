// What hides what: for each way we look, how high the land stands up to each distance. What lies further off and lower is behind a hill, and need not be
// drawn. Worked out from the land's heights, on the processor, each time we have gone a step.
const COLS = 256,
  NEAR = 36;
const DIST: number[] = [];
for (let d = NEAR; d < 70000; d *= 1.13) DIST.push(d);
const K = DIST.length;
/** How far (as a slope) a thing must lie under the ridge before it is taken for hidden: we go a step before this is asked again, and between two lines of sight
 * there may be a notch. */
const SPARE = 0.02;
/** How far up (m) we may go before what is hidden is asked again: the hills are looked at from so much higher than we are. */
export const RISE = 2;
export class Horizon {
  /** For each line of sight, the highest slope met up to each distance. */
  private top = new Float32Array(COLS * K).fill(-1e9);
  private at = { x: 1e9, y: 0, z: 0, yaw: 0 };
  private wide = 1;
  on = true;
  /** Look round from a place in the world (`y` the eye's height), `half` the view's half width (radians). */
  look(x: number, y: number, z: number, yaw: number, half: number, height: (x: number, z: number) => number, anew: boolean) {
    const a = this.at,
      turned = Math.abs(Math.atan2(Math.sin(yaw - a.yaw), Math.cos(yaw - a.yaw)));
    if (!anew && Math.hypot(x - a.x, z - a.z) < 0.6 && Math.abs(y + RISE - a.y) < 0.4 && turned < 0.05) return;
    y += RISE;
    Object.assign(a, { x, y, z, yaw });
    this.wide = half + 0.3;
    for (let c = 0; c < COLS; c++) {
      const w = yaw + ((c + 0.5) / COLS - 0.5) * 2 * this.wide,
        s = Math.sin(w),
        o = Math.cos(w);
      let top = -1e9;
      for (let k = 0; k < K; k++) {
        // (what is hidden at a distance is hidden by what stands before it)
        this.top[c * K + k] = top;
        const t = (height(x + s * DIST[k], z + o * DIST[k]) - y) / DIST[k];
        if (t > top) top = t;
      }
    }
  }
  /** Whether a thing is behind the hills: from us (east, north) to its middle, how far it reaches round that, and the height of its top (m, in the world). */
  hides(ex: number, ez: number, r: number, top: number) {
    const d = Math.hypot(ex, ez) - r;
    if (!this.on || d < NEAR * 1.3) return false;
    const a = Math.atan2(ex, ez) - this.at.yaw,
      m = Math.atan2(Math.sin(a), Math.cos(a)),
      w = Math.asin(Math.min(1, r / (d + r))),
      c0 = Math.floor(((m - w) / (2 * this.wide) + 0.5) * COLS) - 1,
      c1 = Math.ceil(((m + w) / (2 * this.wide) + 0.5) * COLS) + 1;
    if (c0 < 0 || c1 >= COLS) return false;
    const k = Math.min(K - 1, Math.floor(Math.log(d / NEAR) / Math.log(1.13))),
      up = top - this.at.y,
      // (the slope of its top is steepest at its near edge if that is above us, at its far edge if below)
      slope = up / (up > 0 ? d : d + 2 * r) + SPARE;
    for (let c = c0; c <= c1; c++) if (this.top[c * K + k] < slope) return false;
    return true;
  }
}
