// A path cut into a hillside: a level strip a few metres wide, the slope above it cut back steeply and the slope below it banked up, so that one can walk where the land by itself is too steep across. The land asks
// for it at every point (land.ts, `ground`), so all that stands on the ground stands on the path as well. (Since 2026-12-25, for the ways up to a high place: ../painted/climb.ts.)
import { smooth } from "./common";

/** How steep the land may be beside the path, above it, where it is cut, and below, where it is banked (m up for each m across); how far to the side it is changed at most (m from the strip's edge). */
const STEEP = 2,
  REACH = 15,
  /** The squares by which the pieces near a point are found (m); and legs further apart than this along the path are another leg, not the same bend (m). */
  SQUARE = 16,
  OTHER = 45;
export interface Climb {
  /** Points of the path, some 5 m apart: x, z, the height it has there, and half its width. */
  path: [number, number, number, number][];
  /** Which of them is the high place; and which way one looks from there. */
  top: number;
  az: number;
  /** It leaves the road (metres along it as it is without the climb) and comes to it again. */
  from: number;
  to: number;
}
export class Bench {
  private at: Float64Array;
  private box: [number, number, number, number];
  private cells = new Map<number, number[]>();
  constructor(readonly c: Climb) {
    const P = c.path,
      far = REACH + Math.max(...P.map((p) => p[3]));
    this.at = new Float64Array(P.length);
    this.box = [1e9, 1e9, -1e9, -1e9];
    for (let i = 0; i < P.length; i++) {
      if (i) this.at[i] = this.at[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      this.box = [Math.min(this.box[0], P[i][0] - far), Math.min(this.box[1], P[i][1] - far), Math.max(this.box[2], P[i][0] + far), Math.max(this.box[3], P[i][1] + far)];
      if (!i) continue;
      const [a, b] = [P[i - 1], P[i]];
      for (let u = Math.floor((Math.min(a[0], b[0]) - far) / SQUARE); u <= Math.floor((Math.max(a[0], b[0]) + far) / SQUARE); u++)
        for (let v = Math.floor((Math.min(a[1], b[1]) - far) / SQUARE); v <= Math.floor((Math.max(a[1], b[1]) + far) / SQUARE); v++) {
          const k = u * 65536 + v,
            l = this.cells.get(k);
          l ? l.push(i) : this.cells.set(k, [i]);
        }
    }
  }
  /** The land's height at a point with the path in it, `h` being what it is without. */
  height(x: number, z: number, h: number): number {
    const B = this.box;
    if (x < B[0] || z < B[1] || x > B[2] || z > B[3]) return h;
    const near = this.cells.get(Math.floor(x / SQUARE) * 65536 + Math.floor(z / SQUARE));
    if (!near) return h;
    const P = this.c.path;
    // the nearest point of the path; and of any other leg of it that comes by (above or below, at a bend back)
    let d0 = 1e9,
      y0 = 0,
      w0 = 0,
      s0 = 0;
    const on = (i: number) => {
      const [ax, az, ay, aw] = P[i - 1],
        [bx, bz, by, bw] = P[i],
        vx = bx - ax,
        vz = bz - az,
        t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1)));
      return [Math.hypot(ax + vx * t - x, az + vz * t - z), ay + (by - ay) * t, aw + (bw - aw) * t, this.at[i - 1] + (this.at[i] - this.at[i - 1]) * t];
    };
    for (const i of near) {
      const [d, y, w, s] = on(i);
      if (d < d0) (d0 = d), (y0 = y), (w0 = w), (s0 = s);
    }
    let d1 = 1e9,
      y1 = 0,
      w1 = 0;
    for (const i of near) {
      const [d, y, w, s] = on(i);
      if (Math.abs(s - s0) > OTHER && d < d1) (d1 = d), (y1 = y), (w1 = w);
    }
    const o0 = Math.max(0, d0 - w0),
      o1 = Math.max(0, d1 - w1);
    let low = y0 - STEEP * o0,
      high = y0 + STEEP * o0;
    if (d1 < 1e8) {
      // (two legs too near one another for a slope no steeper than that: one straight from edge to edge)
      if (Math.abs(y1 - y0) > STEEP * (o0 + o1)) low = high = y0 + ((y1 - y0) * o0) / (o0 + o1 || 1);
      else (low = Math.max(low, y1 - STEEP * o1)), (high = Math.min(high, y1 + STEEP * o1));
    }
    return h + (Math.max(low, Math.min(high, h)) - h) * (1 - smooth(REACH * 0.55, REACH, o0));
  }
}
