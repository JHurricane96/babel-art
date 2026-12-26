// A leap off one foot on to the other, out of a walk or a run, planned as a whole when it is asked for: a quarter of a second to push off, a flight as things fly, and down on the other foot; then the stride goes on (mover.ts).
// All against the hips' middle (ahead, to the right, up) and all in S3: where, how fast, with how much push; so nothing has a corner where one part goes over into the next.
import { BODY } from "../stride";
import { type S3, clamp, fades, rolled, soft, way } from "./gaits";
const G = 9.81, LEG = BODY.thigh + BODY.shin;
/** A foot against the hips: ahead, to the right, up, its tilt, the toes' tilt. */
export type Foot5 = [S3, S3, S3, S3, S3];
/** Keys in time, and the smoothest way between them. */
export const along = (K: { t: number; s: S3 }[], t: number): S3 => { let i = 0; while (i < K.length - 2 && t > K[i + 1].t) i++; const a = K[i], b = K[i + 1]; return way(a.s, b.s, b.t - a.t, clamp(t - a.t, 0, b.t - a.t)); };
const k3 = (x: number) => { const t = clamp(x); return t * t * t * (4 - 3 * t); };
export interface Plan { /** The foot that pushes off. */ by: 0 | 1; /** How high the hips are now over the ground, how fast, and with how much push. */ hips: S3; feet: [Foot5, Foot5]; /** Its place on the ground against the hips' middle now: ahead, right; and how it is tilted (heel, ball). */ stands: [number, number]; tilts: [S3, S3]; v: number; /** How fast they are thrown up (m/s). */ up: number; /** Where the other foot comes down, against the hips then, and how it lands. */ lands: { ahead: number; side: number; tilt: S3; high: number; toes: number }; /** How far on the ground they come down is higher than here. */ rise?: number }
export class Leap {
  readonly push: number; readonly fly: number; readonly off: number; readonly end: number; private keys: [{ t: number; s: S3 }[][], { t: number; s: S3 }[][]];
  constructor(readonly p: Plan) {
    // (whoever goes fast has less time on that foot)
    const v = p.v, run = soft(1.2, 3.2, v); this.push = 0.31 - 0.07 * run; const T = this.push, far = v * T - p.stands[0], TIP = -56, [rx, ry] = rolled(0, TIP), back = -(far - rx), up = Math.sqrt(Math.max(0.3, (LEG * 0.962) ** 2 - back * back)) + BODY.ankle + ry;
    this.off = up; const landing = p.lands, down = Math.sqrt((LEG * 0.968) ** 2 - landing.ahead ** 2) + landing.high + (p.rise ?? 0); this.end = down; this.fly = (p.up + Math.sqrt(Math.max(0.2, p.up * p.up + 2 * G * (up - down)))) / G;
    const F = this.fly, L = T + F, falls = p.up - G * F, A = p.by, B = 1 - A, s = A ? -1 : 1;
    // the foot that pushed: left behind for a moment, knee bent, and on its way ahead as the other lands
    const e = 1e-3, z = (t: number) => this.stood(t), a = z(T - e), b = z(T), c = z(T + e), at = [0, 1, 2, 3, 4].map((i): S3 => [b[i], (c[i] - a[i]) / (2 * e), clamp((c[i] - 2 * b[i] + a[i]) / (e * e), -60, 60)]), trail = 0.42 + 0.06 * run;
    const own = [[{ t: T, s: at[0] }, { t: T + 0.42 * F, s: [-trail, -0.1, 2] as S3 }, { t: L, s: [-trail * 0.72, 1.35, 4] as S3 }], [{ t: T, s: at[1] }, { t: L, s: [s * 0.075, 0, 0] as S3 }], [{ t: T, s: at[2] }, { t: T + 0.42 * F, s: [-0.6 + 0.02 * run, 0.5, 0] as S3 }, { t: L, s: [-0.5, 0.15, 0] as S3 }], [{ t: T, s: at[3] }, { t: T + 0.42 * F, s: [-76, -20, 0] as S3 }, { t: L, s: [-84, 40, 200] as S3 }], [{ t: T, s: at[4] }, { t: T + 0.42 * F, s: [-66, -40, 0] as S3 }, { t: L, s: [-78, 40, 200] as S3 }]];
    // the other: the knee goes up and ahead as they push, the leg reaches out, and comes to the ground
    const f = p.feet[B], lead = [[{ t: 0, s: f[0] }, { t: T, s: [0.2 + 0.08 * run, 1.5, 0] as S3 }, { t: T + 0.55 * F, s: [0.41 + 0.05 * run, 0.05, -4] as S3 }, { t: L, s: [landing.ahead, -0.75 * v, 0] as S3 }], [{ t: 0, s: f[1] }, { t: L, s: [landing.side, 0, 0] as S3 }], [{ t: 0, s: f[2] }, { t: T, s: [-0.565, 0.55, 0] as S3 }, { t: T + 0.55 * F, s: [-0.625, -0.55, 0] as S3 }, { t: L, s: [landing.high - (down - (p.rise ?? 0)), -falls - 0.9, 0] as S3 }], [{ t: 0, s: f[3] }, { t: T, s: [-18, 60, 0] as S3 }, { t: T + 0.55 * F, s: [6, 30, 0] as S3 }, { t: L, s: landing.tilt }], [{ t: 0, s: f[4] }, { t: T, s: [-8, 80, 0] as S3 }, { t: T + 0.55 * F, s: [12, 20, 0] as S3 }, { t: L, s: [landing.toes, landing.tilt[1], 0] as S3 }]];
    this.keys = A ? [lead, own] : [own, lead];
  }
  get long() { return this.push + this.fly; }
  /** How high the hips are over the ground they leapt from. */
  hips(t: number): S3 { const T = this.push, V = this.p.up; if (t < T) return way(this.p.hips, [this.off, V, -G], T, t); const u = t - T; return [this.off + V * u - 0.5 * G * u * u, V - G * u, -G]; }
  /** The foot that pushes, while it stands (against the hips, that go on over it). */
  private stood(t: number): number[] { const p = this.p, T = this.push, [h0, b0] = p.tilts, fade = (x: S3) => fades(t / (0.55 * T), x[0], x[1] * 0.55 * T, 0), heel = Math.max(0, fade(h0)), ball = Math.min(0, fade(b0)) - 56 * k3((t / T - 0.36) / 0.64), [x, y] = rolled(heel, ball), o = p.stands; return [o[0] - p.v * t + x, o[1], BODY.ankle + y - this.hips(t)[0], heel + ball, Math.max(0, heel)]; }
  foot(f: 0 | 1, t: number): number[] { return f === this.p.by && t < this.push ? this.stood(t) : this.keys[f].map((k) => along(k, t)[0]); }
  /** The same with speed and push. */
  footIn(f: 0 | 1, t: number): S3[] { return this.keys[f].map((k) => along(k, t)); }
}
