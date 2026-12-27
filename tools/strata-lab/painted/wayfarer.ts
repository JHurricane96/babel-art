// Other people on the road, and how they give way to the three who walk before us (herds.ts sends them). Arithmetic only: metres of the world, seconds.
import type { Moment } from "./herd";

const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Someone who goes along the way, toward us or on before us, at the edge of the path. Before a bridge, or wherever else there is no room for two beside each other, they wait at the side until the three who walk before us are over it (`tight`, `stop`): they went right
 * through each other there. (The owner, 2026-12-27.) */
export class Wayfarer {
  animals: { at(t: number): Moment; size: number; end: { x: number; z: number } }[];
  home = { x: 0, z: 0 };
  /** How much of their speed they have now (0: they stand); how far through the walk; until when it is reckoned. */
  private k = 1;
  private u: number;
  /** Where they are to stand (m of the way), if they are to; and when that is asked again. */
  stop?: number;
  asked = -1e9;
  constructor(private at: (s: number) => [number, number], public s: number, private now: number, readonly v: number, private stride: number, readonly side: number, private size: number, phase: number, private narrow: (s: number, side: number) => number, /** How far behind the first of them (m). */ readonly back = 0) {
    const place = (s: number): [number, number, number, number] => {
      // (the way's corners are cut: nobody turns on the spot)
      const [ax, az] = at(s - 2.5),
        [bx, bz] = at(s + 2.5),
        [cx, cz] = at(s),
        l = Math.hypot(bx - ax, bz - az) || 1,
        dx = (bx - ax) / l,
        dz = (bz - az) / l,
        // (one behind the other over a bridge)
        off = side * narrow(s, Math.sign(side));
      return [(ax + bx + 2 * cx) / 4 + dz * off, (az + bz + 2 * cz) / 4 - dx * off, dx * Math.sign(v), dz * Math.sign(v)];
    };
    this.u = phase;
    this.animals = [{ size, end: this.home, at: (t) => {
      const on = v * this.k * (t - this.now), [x, z, dx, dz] = place(this.s + on), k = this.k;
      // (they stand as people do who look out, and go over into the walk and out of it)
      return { x, z, dx, dz, v: Math.abs(v) * k, clip: 0, u: this.u + Math.abs(on) / (stride * size), to: k < 1 ? [2, t / 6 + phase, 1 - smooth(0, 0.7, k)] : undefined };
    } }];
    this.live(now);
  }
  live(now: number) {
    const dt = now - this.now, V = Math.abs(this.v), left = this.stop === undefined ? 1e9 : (this.stop - this.s) * Math.sign(this.v),
      // (as fast as one may go who comes to a stand there without a jerk)
      most = left <= 0 ? 0 : Math.min(1, Math.sqrt(1.2 * left) / V);
    this.k = dt > 0 ? Math.max(this.k - 1.6 * dt, Math.min(most, this.k + 0.7 * dt)) : this.k;
    this.s += this.v * this.k * dt; this.u += (V * this.k * dt) / (this.stride * this.size); this.now = now;
    [this.home.x, this.home.z] = this.at(this.s);
  }
  /** Is there no room for two at a place of the way? */
  private tight(s: number) { return this.narrow(s, Math.sign(this.side)) < 0.55; }
  /** Whether to wait, and where. `from`, `to`: where the three are on the way, the last and the first of them. Whoever steps onto a bridge is off it before the three can be there, however fast these go from now on. */
  heed(from: number, to: number) {
    const d = Math.sign(this.v), V = Math.abs(this.v), FAST = 8.5;
    this.stop = undefined;
    if (this.tight(this.s) || (d < 0 ? from > this.s : from > this.s + 6)) return;
    let a = 2; while (a <= 44 && !this.tight(this.s + d * a)) a += 2;
    if (a > 44) return;
    let b = a; for (let free = 0; b < a + 260 && free < 6; b += 2) free = this.tight(this.s + d * b) ? 0 : free + 2;
    const near = this.s + d * a, far = this.s + d * b, over = b / V + 2;
    if ((far - to) / FAST > over) return;
    // (at the side, where there is room: the nearest such place before it)
    let best = near - d * 2, most = -1;
    for (let q = 2; q <= 32; q += 2) { const k = this.narrow(near - d * q, Math.sign(this.side)); if (k > most + 0.02) (most = k), (best = near - d * q); if (k > 0.95) break; }
    this.stop = best - d * this.back;
  }
}
