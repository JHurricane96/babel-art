// The way we go, as all that lives beside it knows it (herds.ts): nobody grazes or lies on it, and whoever goes across goes when the three who walk before us are not there. (Horses, deer, a giraffe and a whole caravan went right through them: the owner, 2026-12-27, of people on
// bridges, "they just clip into each other"; the tester, the same day, of beasts, on 8 of 23 stretches.) Arithmetic only: metres of the world, seconds.
const CELL = 16, STEP = 3, key = (i: number, j: number) => i * 100003 + j;
export class Lane {
  private cells = new Map<number, [number, number, number][]>();
  private from = NaN;
  private along = 0;
  private going = 0;
  private want = 0;
  private now = 0;
  clear() { this.cells.clear(), (this.from = NaN); }
  /** Where we are on it, how fast we go, and when that is. */
  tell(w: { now: number; along: number; long: number; going: number; want?: number; /** Where the eye is, if it is told: it goes beside the way. */ x?: number; z?: number; at: (s: number) => [number, number] }) {
    (this.at = w.at), (this.eye = w.x === undefined || w.z === undefined || w.long <= 60 ? 0 : this.aside(w.x, w.z, w.along));
    (this.along = w.along), (this.going = w.going), (this.want = w.want ?? 0), (this.now = w.now);
    if (w.long <= 60) return void (this.cells.size && this.clear());
    if (Math.abs(w.along - this.from) < 40) return;
    this.cells.clear(), (this.from = w.along);
    for (let s = Math.max(0, w.along - 100); s < Math.min(w.long, w.along + 760); s += STEP) {
      const [x, z] = w.at(s), k = key(Math.floor(x / CELL), Math.floor(z / CELL));
      (this.cells.get(k) ?? this.cells.set(k, []).get(k)!).push([x, z, s]);
    }
  }
  /** The metre of the way that is nearest to a place, if that is nearer than `r` (at most 16 m). */
  by(x: number, z: number, r: number) {
    if (!this.cells.size) return undefined;
    const i = Math.floor(x / CELL), j = Math.floor(z / CELL);
    // (its points lie 3 m apart: between two of them one is up to 1.5 m further from either)
    let most = r * r + 2.25, s: number | undefined;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of this.cells.get(key(i + a, j + b)) ?? []) { const d = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (d < most) (most = d), (s = q[2]); }
    return s;
  }
  /** May one of the three, or we, be within `r` metres of that place then? They go some 9 to 20 m before us, and nobody knows whether they go on just as fast; and right after a jump they hardly go yet, but will. (An oryx that fled went through the red one; 20261229, 5.16 km, 6x.) */
  ours(x: number, z: number, r: number, t: number) {
    const s = this.by(x, z, r), dt = Math.max(0, t - this.now);
    const slow = 0.4 * this.going * dt, fast = Math.max(3, 1.4 * this.going, 1.2 * this.want) * dt; if (s !== undefined && s > this.along - 4 + slow && s < this.along + 25 + fast) return true;
    // (and the eye itself, two or three metres beside the way: one beast fills the picture sooner than it touches anybody. A camel that fled ran by at 2 m and covered a third of it; 20261231, 12.78 km, 6x)
    if (Math.abs(this.eye) < 0.4) return false; const far = 1.5 * r, q = this.by(x, z, Math.min(15.5, far + Math.abs(this.eye)));
    return q !== undefined && q > this.along - 3 + slow && q < this.along + 3 + fast && Math.abs(this.aside(x, z, q) - this.eye) < far;
  }
  private at?: (s: number) => [number, number];
  /** How far to the right of the way the eye is (m). */
  private eye = 0;
  /** How far to the right of the way a place is, at its metre `s`. */
  private aside(x: number, z: number, s: number) { const w = this.at; if (!w) return 0; const [ax, az] = w(Math.max(0, s - 2)), [bx, bz] = w(s + 2), [cx, cz] = w(s), l = Math.hypot(bx - ax, bz - az) || 1; return ((x - cx) * (bz - az) - (z - cz) * (bx - ax)) / l; }
}
/** How one who goes in a file gets on along the track: before the way they wait until the three are past, and we, unless they are over it in time. Each for themselves: so a long caravan goes on over the way until we are near, and what is left of it comes after us. (All of it waited
 * as one at first: it needs 40 seconds, and so stood there for minutes at 1x.) */
export class Gait {
  /** So far they have come since they set out (m). */
  d = 0;
  k = 1;
  asked = -1e9;
  /** Where they are to stand (m of the track), if they are to. */
  private stop?: number;
  /** So much faster than by themselves they go who are on the way as we come running. */
  private haste = 1;
  constructor(public now: number, readonly v: number, /** Where on the track they set out. */ public start = 0, /** How far behind the one before them. */ private gap = 0) {}
  get at() { return this.start + this.d; }
  live(now: number) {
    const dt = now - this.now;
    if (dt <= 0) return;
    const left = this.stop === undefined ? 1e9 : this.stop - this.at, most = left <= 0 ? 0 : Math.min(this.haste, Math.sqrt(1.2 * left) / this.v);
    this.k = Math.max(this.k - 1.6 * dt, Math.min(most, this.k + (this.haste > 1 ? 1.4 : 0.7) * dt));
    (this.d += this.v * this.k * dt), (this.now = now);
  }
  /** What a file is to do, the first of it first. `over`: where its track goes over the way: from and to (m of the track), and which metres of the way those are. `from`, `to`: where we are on the way, and the first of the three. Whoever steps onto the way is over it before they
   * can be there, also if they go a good deal faster from now on; if somebody then has us run (1x, and 6x a moment later), those who are on the way step out. And nobody walks into the one before. (As if we ran at 6x always, the last of them stood for a minute at 1x: the tester.) */
  static heed(line: Gait[], over: Over[], from: number, to: number, going: number) {
    const fast = Math.max(3.7, Math.min(8.5, 1.5 + 1.6 * going));
    line.forEach((g, i) => {
      (g.stop = undefined), (g.haste = 1);
      for (const [a, b, s0, s1] of over) {
        if (g.at <= a && from <= s1 + 4 && (s0 - to) / fast <= (b - g.at) / g.v + 2) g.stop = Math.min(g.stop ?? 1e9, a - 0.5);
        if (g.at > a && g.at < b && s0 > from && (s0 - to) / fast < (b - g.at) / g.v + 1) g.haste = 1.8;
      }
      if (i) g.stop = Math.min(g.stop ?? 1e9, line[i - 1].at - 0.62 * g.gap);
    });
  }
  /** Where the first of a file can set out so that none of it stands on the way (`back`: how far behind the first each is): as near to `start` as may be, between `least` and `most`. */
  static from(start: number, back: number[], over: Over[], least: number, most: number) {
    for (let k = 0; k < 160; k++) { const s = start + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.5; if (s >= least && s <= most && over.every(([a, b]) => back.every((o) => s - o <= a - 0.5 || s - o >= b))) return s; }
    return undefined;
  }
}
export type Over = [number, number, number, number];
