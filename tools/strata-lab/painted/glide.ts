// How high the camera goes on the walk. It used to follow the ground under it as close as its speed allowed, and where the way went over a wall, or a gorge, it hopped: at 30x 12 m up and down again within
// a second (the tester, 2026-12-24: 20261224, 5.296 km). Now it looks along the way, and climbs betimes and evenly, as a string would lie that is drawn tight over the land: over a gorge it goes straight
// across. It is never nearer to the land than it was when it followed it (`foot`).

/** How far ahead the camera looks, in seconds of walk: at 1x 1.6 s, 2 m; at 30x 6 s, 240 m. */
export const outlook = (going: number) => 1.5 + 0.11 * going;
/** One look ahead every so many seconds of it. */
export const LOOK = 0.15;
export class Glide {
  /** As high as it would be if it only followed the ground; and how much higher it is. */
  private foot?: number;
  private over = 0;
  /** How fast it climbs (m/s). */
  v = 0;
  /** Somewhere else at once. */
  land() {
    this.foot = undefined;
    this.over = this.v = 0;
  }
  /** `here`: where the eye should be over the ground it is on now, `least`: no lower than that; `going`: m/s; `ahead`: where it should be in 1, 2, 3... times LOOK seconds, if one walks. */
  step(dt: number, here: number, least: number, going: number, ahead?: ArrayLike<number>): number {
    if (this.foot === undefined || dt > 1) return (this.over = this.v = 0), (this.foot = here);
    const was = this.foot;
    this.foot = Math.max(least, was + (here - was) * (1 - Math.exp(-dt * (2.5 + going * 0.3))));
    if (!dt) return this.foot + this.over;
    if (!ahead?.length) {
      // (standing: down to where one stands, if one stopped high over a gorge, and no faster than a lift)
      this.v = 0;
      this.over = Math.max(0, this.over - Math.min(6, this.over / 1.2) * dt);
      return this.foot + this.over;
    }
    let y = was + this.over,
      // (as fast as it must climb to be over everything in time; what comes into sight only just now counts little yet, or each hill would give a push as it came up)
      up = (here - y) / 0.35;
    const T = ahead.length * LOOK;
    for (let i = 0; i < ahead.length; i++) {
      const t = (i + 1) * LOOK,
        late = Math.max(0, t / T - 0.55) / 0.45;
      up = Math.max(up, (ahead[i] - y) / Math.max(0.35, t) - 26 * late * late);
    }
    up = Math.max(up, -3 - 0.2 * going);
    this.v += (up - this.v) * (1 - Math.exp(-dt / 0.4));
    y += this.v * dt;
    if (y < this.foot) (y = this.foot), (this.v = Math.max(this.v, Math.min(up, (this.foot - was) / dt)));
    this.over = y - this.foot;
    return y;
  }
}
/** The line the eye takes at 30x along a way: it comes half a second behind, 20 m, and so cuts the bends. A point every 4 m. */
export function cut(way: [number, number][]): [number, number][] {
  const out: [number, number][] = [];
  if (!way.length) return out;
  let [x, z] = way[0];
  for (let i = 1; i < way.length; i++) {
    const [ax, az] = way[i - 1],
      [bx, bz] = way[i],
      n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 4));
    for (let k = 1; k <= n; k++) {
      (x += (ax + ((bx - ax) * k) / n - x) * 0.18), (z += (az + ((bz - az) * k) / n - z) * 0.18);
      out.push([x, z]);
    }
  }
  return out;
}
