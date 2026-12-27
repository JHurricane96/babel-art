// The way we go, as all that lives beside it knows it (herds.ts): nobody grazes or lies on it, and whoever goes across goes when the three who walk before us are not there. (Horses, deer, a giraffe and a whole caravan went right through them: the owner, 2026-12-27, of people on
// bridges, "they just clip into each other"; the tester, the same day, of beasts, on 8 of 23 stretches.) Arithmetic only: metres of the world, seconds.
const CELL = 16, STEP = 3, key = (i: number, j: number) => i * 100003 + j;
export class Lane {
  private cells = new Map<number, [number, number, number][]>();
  private from = NaN;
  private along = 0;
  private going = 0;
  private now = 0;
  clear() { this.cells.clear(), (this.from = NaN); }
  /** Where we are on it, how fast we go, and when that is. */
  tell(w: { now: number; along: number; long: number; going: number; at: (s: number) => [number, number] }) {
    (this.along = w.along), (this.going = w.going), (this.now = w.now);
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
  /** May one of the three, or we, be within `r` metres of that place then? They go some 9 to 20 m before us, and nobody knows whether they go on just as fast. */
  ours(x: number, z: number, r: number, t: number) {
    const s = this.by(x, z, r), dt = Math.max(0, t - this.now);
    return s !== undefined && s > this.along - 4 + 0.6 * this.going * dt && s < this.along + 25 + 1.4 * this.going * dt;
  }
}
/** How far a file has come along its track, for all who go in it (a caravan is of several kinds); it waits before the way until the three are past, and we. */
export class Gait {
  d = 0;
  k = 1;
  asked = -1e9;
  /** Where the first of them is to stand (m of the track), if they are to. */
  private stop?: number;
  constructor(public now: number, readonly v: number, /** Where on the track the first of them set out, and how far behind that one the last is. */ public start = 0, private back = 0, /** Where the track goes over the way: from and to (m of the track), and which metres of the way those are. */ private over: [number, number, number, number][] = []) {}
  live(now: number) {
    const dt = now - this.now;
    if (dt <= 0) return;
    const left = this.stop === undefined ? 1e9 : this.stop - this.start - this.d, most = left <= 0 ? 0 : Math.min(1, Math.sqrt(1.2 * left) / this.v);
    this.k = Math.max(this.k - 1.6 * dt, Math.min(most, this.k + 0.7 * dt));
    (this.d += this.v * this.k * dt), (this.now = now);
  }
  /** `from`, `to`: where we are on the way, and the first of the three. Whoever steps onto the way is over it before they can be there, however fast they go from now on. */
  heed(from: number, to: number) {
    this.stop = undefined;
    const head = this.start + this.d;
    for (const [a, b, s0, s1] of this.over) {
      if (head > a || from > s1 + 4 || (s0 - to) / 8.5 > (b + this.back - head) / this.v + 2) continue;
      this.stop = Math.min(this.stop ?? 1e9, a - 0.5);
    }
  }
  /** Where the first of them can set out so that none of them stands on the way: where they would, or before it (`least` at the least), or beyond it (`most` at the most). */
  static from(start: number, back: number, over: [number, number, number, number][], least: number, most: number) {
    const ok = (s: number) => over.every(([a, b]) => s <= a - 0.5 || s - back >= b);
    if (ok(start)) return start;
    for (const s of [...over.map(([a]) => a - 0.5).filter((s) => s <= start).reverse(), ...over.map(([, b]) => b + back + 0.5)]) if (s >= least && s <= most && ok(s)) return s;
    return undefined;
  }
}
