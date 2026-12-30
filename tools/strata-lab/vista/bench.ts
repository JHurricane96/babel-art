// A path cut into a hillside: a level strip a few metres wide, the slope above it cut back steeply and the slope below it banked up, so that one can walk where the land by itself is too steep across. The land asks
// for it at every point (land.ts, `ground`), so all that stands on the ground stands on the path as well. (Since 2026-12-25, for the ways up to a high place: ../painted/climb.ts.)
import { smooth } from "./common";

/** How steep the land may be beside the path, above it, where it is cut, and below, where it is banked (m up for each m across); how far to the side it is changed at most (m from the strip's edge). */
const STEEP = 1.9,
  REACH = 17,
  /** The slope beside the strip begins as a hollow this wide (m), and goes over into the hillside as softly: the land is told every two metres, and a sharp edge that runs across that lattice stands in teeth 2 m wide
   * and 4 m high (seen on the first pictures, 2026-12-25). */
  HOLLOW = 3.6,
  SOFT = 1.8,
  /** How much higher (or lower) than the strip the land may be `o` m from its edge. */
  slope = (o: number) => STEEP * (Math.hypot(o, HOLLOW) - HOLLOW),
  /** The greater of two, gone over from one to the other within `k`; the lesser is -softly(-a, -b). */
  softly = (a: number, b: number, k: number) => (k < 1e-3 || Math.abs(a - b) >= k ? Math.max(a, b) : Math.max(a, b) + (k - Math.abs(a - b)) ** 2 / (4 * k)),
  /** The squares by which the points near one are found (m). */
  SQUARE = 16;
export { slope as beside };
export interface Climb {
  /** Points of the path, some 5 m apart: x, z, the height it has there, and half its width. */
  path: [number, number, number, number][];
  /** Which of them is the high place; and which way one looks from there. */
  top: number;
  az: number;
  /** Which way one looks from each of the points when one does not look where one goes: to where it is open (radians, going over evenly from each to the next). */
  look: number[];
  /** It leaves the road (metres along it as it is without the climb) and comes to it again. */
  from: number;
  to: number;
}
export class Bench {
  /** Points of the path every 2 m or so: x, z, height, half its width. */
  private p: Float64Array;
  private box: [number, number, number, number] = [1e9, 1e9, -1e9, -1e9];
  /** Which of them lie within reach of each square of the land. */
  private cells = new Map<number, Int32Array>();
  constructor(readonly c: Pick<Climb, "path">) {
    const P = c.path,
      all: number[] = [],
      lists = new Map<number, number[]>();
    for (let i = 1; i < P.length; i++) {
      const n = Math.max(1, Math.round(Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) / 2));
      for (let k = i > 1 ? 1 : 0; k <= n; k++) for (let q = 0; q < 4; q++) all.push(P[i - 1][q] + ((P[i][q] - P[i - 1][q]) * k) / n);
    }
    this.p = Float64Array.from(all);
    const B = this.box;
    for (let i = 0; i < all.length; i += 4) {
      const far = REACH + all[i + 3];
      (B[0] = Math.min(B[0], all[i] - far)), (B[1] = Math.min(B[1], all[i + 1] - far)), (B[2] = Math.max(B[2], all[i] + far)), (B[3] = Math.max(B[3], all[i + 1] + far));
      for (let u = Math.floor((all[i] - far) / SQUARE); u <= Math.floor((all[i] + far) / SQUARE); u++)
        for (let v = Math.floor((all[i + 1] - far) / SQUARE); v <= Math.floor((all[i + 1] + far) / SQUARE); v++) {
          const k = u * 65536 + v,
            l = lists.get(k);
          l ? l.push(i) : lists.set(k, [i]);
        }
    }
    for (const [k, l] of lists) this.cells.set(k, Int32Array.from(l));
  }
  /** Whether the path changes anything there. */
  near(x: number, z: number): boolean {
    const B = this.box;
    return x > B[0] && z > B[1] && x < B[2] && z < B[3] && this.cells.has(Math.floor(x / SQUARE) * 65536 + Math.floor(z / SQUARE));
  }
  /** The land's height at a point with the path in it, `h` being what it is without. */
  height(x: number, z: number, h: number): number {
    const B = this.box;
    if (x < B[0] || z < B[1] || x > B[2] || z > B[3]) return h;
    const near = this.cells.get(Math.floor(x / SQUARE) * 65536 + Math.floor(z / SQUARE));
    if (!near) return h;
    // How far off the path's edge is, and how high the path is there: by all of it that is near, the nearest counting by far the most. (Asked of the nearest point alone, the height jumped where one leg of a bend
    // gave way to the next, and the land stood in steps there.)
    const P = this.p;
    let o = 1e9,
      sum = 0,
      all = 0;
    for (let n = 0; n < near.length; n++) {
      const i = near[n],
        d2 = (P[i] - x) ** 2 + (P[i + 1] - z) ** 2,
        e = Math.sqrt(d2) - P[i + 3];
      if (e >= REACH) continue;
      const k = ((1 - Math.max(0, e) / REACH) / (d2 + 1.5)) ** 2;
      (sum += k * P[i + 2]), (all += k);
      if (e < o) o = e;
    }
    if (o >= REACH) return h;
    const y = sum / all,
      p = slope(Math.max(0, o)),
      // (at the strip itself nothing is softened: it is as high as it is said to be)
      soft = Math.min(SOFT, p);
    return h + (-softly(-softly(h, y - p, soft), -(y + p), soft) - h) * (1 - smooth(REACH * 0.6, REACH, o));
  }
}
