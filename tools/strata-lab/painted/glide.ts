// How high the camera goes on the walk. It used to follow the ground under it as close as its speed allowed, and where the way went over a wall, or a gorge, it hopped: at 30x 12 m up and down again within
// a second (the tester, 2026-12-24: 20261224, 5.296 km). Now it looks along the way, and climbs betimes and evenly, as a string would lie that is drawn tight over the land: over a gorge it goes straight
// across. It is never nearer to the land than it was when it followed it (`foot`).

/** How far ahead the camera looks, in seconds of walk: at 1x 1.6 s, 2 m; at 30x 6 s, 240 m. */
export const outlook = (going: number) => 1.5 + 0.11 * going;
/** One look ahead every so many seconds of it. */
export const LOOK = 0.15;
type Height = (x: number, z: number) => number;
/** How high the ground is to whoever walks there: evened out over some metres, for nobody's head follows every bump. */
export function trodden(H: Height, x: number, z: number) {
  const g = H(x, z);
  return Math.max(g, 0.4 * g + 0.15 * (H(x + 6, z) + H(x - 6, z) + H(x, z + 6) + H(x, z - 6)));
}
/** How fast one goes at a place of the way who goes `most` (m/s) on the level and `v` just now: slower uphill. By the rise over a few metres, and at speed over some more: a wall across the way is no hill. */
export function stride(H: Height, onWay: (s: number) => [number, number], at: number, v: number, most: number) {
  const wide = Math.max(2, v * 0.25),
    grade = (H(...onWay(at + wide)) - H(...onWay(at - wide))) / (2 * wide);
  return most / (1 + 5 * Math.max(0, grade) + 1.5 * Math.max(0, -grade));
}
/** So far behind the way the eye comes (s). */
export const BEHIND = 0.5;
/** Whoever walks: how far along the way, how fast (m/s), and where the eye is, which is behind that and cuts the way's bends. */
export interface Goer {
  along: number;
  going: number;
  x: number;
  z: number;
}
/** How high the ground will be under the eye (`tread`) in 1, 2, 3... times LOOK seconds, if we walk on as we do. We go where the eye will go, a step or so at a time, and the highest of the ground between two looks
 * counts, for the one before too. (It was the height at each look alone, and on the way itself. At 30x that is every 6 m, and some metres beside the eye: a ridge 4 m wide lay between, and threw the camera up 23 cm
 * in a frame, the tester, 20261225, 38.951 km; on three days it was so 18 times, at the worst 2.6 m.) `end`: how long the way is; `stride`: how fast one goes at a place of it; `tread`: how high the eye should be at x and z, `s` metres along the way. */
export function groundAhead(w: Goer, end: number, onWay: (s: number) => [number, number], stride: (s: number, v: number) => number, tread: (x: number, z: number, s: number) => number, /** How far behind the eye comes at a place of the way (s). */ behind = (_: number) => BEHIND): number[] {
  const n = Math.round(outlook(w.going) / LOOK),
    out: number[] = [];
  let { along: a, going: v, x, z } = w;
  for (let i = 0; i < n; i++) {
    v += (stride(a, v) - v) * (1 - Math.exp(-LOOK / 0.8));
    const parts = Math.max(1, Math.ceil((v * LOOK) / 1.5)),
      dt = LOOK / parts,
      k1 = 1 - Math.exp(-dt / behind(a));
    let most = -1e9;
    for (let k = 1; k <= parts; k++) {
      a = Math.min(end, a + v * dt);
      const [px, pz] = onWay(a);
      x += (px - x) * k1;
      z += (pz - z) * k1;
      const y = tread(x, z, a);
      if (k < parts && i && y > out[i - 1]) out[i - 1] = y;
      if (y > most) most = y;
    }
    out.push(most);
  }
  return out;
}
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
    // (down on to its lowest it comes to rest: it sank as fast as before till it touched, and stopped in one frame. This only ever brakes; where the lowest rises, the look ahead has seen to it)
    // (nor all at once: where the ground turned from falling to rising, at a step of a rice terrace, it braked by 1.6 m/s in one frame, 5 cm at 30x)
    const brake = Math.min(0, (this.foot - was) / dt) - (y - this.foot) / 0.35;
    if (brake > this.v) this.v = Math.min(brake, this.v + 24 * dt);
    y += this.v * dt;
    if (y < this.foot) (y = this.foot), (this.v = Math.max(this.v, Math.min(up, (this.foot - was) / dt)));
    this.over = y - this.foot;
    return y;
  }
}
/** How far on along the way one looks (m); and how far where that place is near, because the way doubles back. */
export const GAZE = [90, 45];
const soft = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); },
  turned = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Where one looks to from a place: which way (from north toward east), and how far that is (m). `there(m)`: the way so many metres on. Where the way doubles back, the place 90 m on comes close, and swings round one in
 * no time: there one looks into the bend, half as far on. */
export function glance(x: number, z: number, there: (m: number) => [number, number]): { yaw: number; far: number; /** How far round the way itself bends till there (radians, clockwise more than 0). */ round: () => number } {
  let [u, v] = there(GAZE[0]);
  (u -= x), (v -= z);
  const k = soft(12, 45, Math.hypot(u, v));
  if (k < 1) {
    const [a, b] = there(GAZE[1]);
    (u = k * u + (1 - k) * (a - x)), (v = k * v + (1 - k) * (b - z));
  }
  return { yaw: Math.atan2(u, v), far: Math.hypot(u, v), round: () => {
    // (by its own bends, 3 m at a time. The bearing of its places as seen from here does not say it: where a way comes back beside itself they pass to the left of one or to the right by a hair)
    let [a, b] = there(0),
      was = NaN,
      all = 0;
    for (let m = 3; m <= (k < 0.5 ? GAZE[1] : GAZE[0]); m += 3) {
      const [c, d] = there(m);
      if (Math.hypot(c - a, d - b) < 0.1) break;
      const to = Math.atan2(c - a, d - b);
      if (was === was) all += turned(to - was);
      (was = to), (a = c), (b = d);
    }
    return all;
  } };
}
/** Which way one looks on the walk: as a head turns, gently off and never fast. (Till 2026-12-25 it was let alone while the place it looks to was nearer than 20 m, and kept its speed: at 30x a turning view stood still
 * for 0.43 s and went on in one frame, the tester, 20261225, 4.968 km. And what lay behind one was now to the left, now to the right: it turned about within five frames, or went round against the road.) */
export class Gaze {
  yaw = 0;
  pitch = 0;
  /** How fast it turns, and tips (radians a second). */
  v = 0;
  w = 0;
  /** Which way round it is turning to something behind it (0: to nothing). */
  private side = 0;
  /** `yaw`, `pitch`: where to; `far`: how far off that is (m): what is at one's feet draws no looks, and the head comes to rest. */
  step(dt: number, yaw: number, pitch: number, far: number, /** How far round the way goes till there (`glance`): what lies behind one can be turned to either way, and one goes with the way. */ way: () => number, /** No faster than this (radians a second). */ most = 0.22) {
    const w = 0.9,
      pull = w * w * soft(3, 14, far);
    let e = turned(yaw - this.yaw);
    if (Math.abs(e) > 1.6) {
      // (once begun one way round it goes on so, as long as that is not much the longer)
      const by = this.side || way();
      if (e * by < 0 && Math.abs(e) > 2.1 && Math.abs(by) > 0.9) e += Math.sign(by) * 2 * Math.PI;
    }
    this.side = Math.abs(e) > 1.6 ? Math.sign(e) : 0;
    this.v += (pull * Math.max(-0.75, Math.min(0.75, e)) - 2 * w * this.v) * dt;
    this.v = Math.max(-most, Math.min(most, this.v));
    this.w += (pull * (pitch - this.pitch) - 2 * w * this.w) * dt;
    this.yaw += this.v * dt;
    this.pitch += this.w * dt;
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
