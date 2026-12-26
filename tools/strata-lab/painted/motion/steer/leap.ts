// Leaps: off one foot on to the other out of a walk or a run, and off both feet from a stand. Each is planned as a whole when it is asked for: push off, fly as things fly, come down; then the stride goes on (mover.ts).
// A leg in the air is planned as a leg moves: which way it points, how far its knee is bent, how the foot tilts. (Planned as the way of its foot, a knee that comes near to straight snaps: the last centimetre of a leg's length is a third of its knee's bend. The owner saw it: "their joints seem to jump".)
// All in S3 (value, speed, push), so that nothing has a corner where one part goes over into the next. Metres against the hips' middle: ahead, to the right, up; degrees.
import { BODY } from "../stride";
import { RAD, type S3, clamp, fades, gait, rolled, soft, way } from "./gaits";
const A = BODY.thigh, B = BODY.shin, LEG = A + B;
/** A foot against the hips: ahead, to the right, up, its tilt, the toes' tilt. */
export type Foot5 = [S3, S3, S3, S3, S3];
type Keys = { t: number; s: S3 }[];
/** Keys in time, and the smoothest way between them. */
export const along = (K: Keys, t: number): S3 => { let i = 0; while (i < K.length - 2 && t > K[i + 1].t) i++; const a = K[i], b = K[i + 1]; return way(a.s, b.s, b.t - a.t, clamp(t - a.t, 0, b.t - a.t)); };
/** Which way a leg points (ahead of straight down) and how far its knee is bent, for an ankle there; and back. */
const bent = (on: number, up: number): [number, number] => [Math.atan2(on, -up) / RAD, Math.acos(clamp((on * on + up * up - A * A - B * B) / (2 * A * B), -1, 1)) / RAD], length = (knee: number) => Math.sqrt(A * A + B * B + 2 * A * B * Math.cos(knee * RAD));
const LEGLONG = (knee: number) => length(knee) / LEG;
/** What a leg does at `t`, from where its foot is then and just before and after: points, knee, aside, tilt, toes. */
const doing = (f: (t: number) => number[], t: number): S3[] => { const e = 1.5e-3, q = [t - e, t, t + e].map((x) => { const [on, side, up, tilt, toes] = f(x), [p, k] = bent(on, up); return [p, k, side, tilt, toes]; }), most = [6000, 9000, 20, 14000, 14000]; return [0, 1, 2, 3, 4].map((i) => [q[1][i], (q[2][i] - q[0][i]) / (2 * e), clamp((q[2][i] - 2 * q[1][i] + q[0][i]) / (e * e), -most[i], most[i])]); };
/** A leg in the air. */
class Swing {
  constructor(private K: Keys[]) {}
  at(t: number): number[] { const [p, k, side, tilt, toes] = this.K.map((q) => along(q, t)[0]), l = length(Math.max(3, k)); return [l * Math.sin(p * RAD), side, -l * Math.cos(p * RAD), tilt, toes]; }
}
/** A knee that is being stretched as the foot leaves the ground comes to rest a little bent, some hundredths of a second later. */
const stretched = (t: number, k: S3): Keys => { if (k[1] > -150) return []; const d = clamp((1.9 * Math.max(4, k[0] - 9)) / -k[1], 0.045, 0.11); return [{ t: t + d, s: [Math.max(8, k[0] + (d * k[1]) / 1.9), 0, (-0.9 * k[1]) / d] }]; };
/** How a foot that came down on its ball sinks on to its heel: `q` 0 to 1. */
export const SETTLES = 0.14, settles = (q: number) => fades(Math.max(0, q), 1, -2, 0);
/** How a foot rises on its ball as it pushes: `x` 0 to 1, and on. */
const pushes = (x: number) => Math.max(0, x) ** 2.5;
export interface Plan { /** The foot that pushes off. */ by: 0 | 1; /** How high the hips are now over the ground, how fast, and with how much push. */ hips: S3; feet: [Foot5, Foot5]; /** Its place on the ground against the hips' middle now: ahead, right; and how it is tilted (heel, ball). */ stands: [number, number]; tilts: [S3, S3]; v: number; /** How much of a run it is. */ run: number; /** How fast they throw themselves up (m/s: `upward`). */ up: number; /** How hard they fall (m/s²: mover.ts, `pull`). */ g: number; /** So far ahead of the hips the foot comes down (m), if somebody knows. */ ahead?: number; /** So much faster they go after the push (m/s). */ more: number; /** How high that foot stands over the ground under the hips, and how the ground lies there (radians). */ base: number; pitch: number; /** How far the ground they come down on is higher than here, and how it lies. */ rise: number; lies: number }
/** How long one can push before the leg is too far behind: too short a time means that this foot is too far on to leap from. */
export const pushing = (on: number, v: number) => (on + 0.44) / Math.max(0.6, v);
/** How far ahead of the hips one comes down. */
export const reaches = (v: number, much: number) => { const land = gait(Math.max(1.4, v), 1); return clamp(0.26 * land.duty * land.T * v + 0.06 + 0.16 * much, 0.12, 0.38); };
/** How much of all one has it takes to go up so fast, and back: eight centimetres for a skip, twenty-two for all one has (the owner, 2026-12-26: "a tad less floaty and more a long jump than a high jump"). Farther is faster and flatter, not higher: who goes high hangs in the air, and looks as if they weighed nothing. */
/** (On to something higher they go higher, not faster.) */
export const over = (up: number, rise: number, g: number) => Math.sqrt(up * up + 1.7 * g * Math.max(0, rise));
export const strength = (up: number, g: number) => clamp((up * up / (2 * g) - 0.08) / 0.14), upward = (much: number, g: number) => Math.sqrt(2 * g * (0.08 + 0.14 * Math.max(-0.2, much)));
/** What trunk and arms do beside, `t` after a leap began (it goes on for a while after they are down): how far the trunk leans (degrees), how much the arms leave their swing, and each one's way: ahead and up, elbow, out. First the arm on the side of the foot that pushes: it is thrown ahead and up; the other goes out for balance. */
export function carries(l: { push: number; long: number; much: number }, t: number): { lean: number; free: number; arms: [number[], number[]] } | undefined {
  const T = l.push, L = l.long, m = l.much, E = L + 0.8 + 0.25 * m; if (t >= E) return undefined; const M = 0.5 * (T + L), K = (...k: [number, number, number][]) => along(k.map(([a, x, v]) => ({ t: a, s: [x, v, 0] as S3 })), t)[0];
  return { lean: K([0, 0, 0], [T, 6 + 7 * m, 20], [M, 9 + 6 * m, 10], [L, 11 + 8 * m, 60], [L + 0.22, 19 + 20 * m, 0], [E, 0, 0]), free: (0.65 + 0.35 * m) * soft(0, 0.7 * T, t) * (1 - soft(L + 0.18, E, t)),
    arms: [[K([0, -34, 0], [0.25 * T, -38 - 10 * m, 0], [T, 48 + 34 * m, 260], [M, 56 + 32 * m, -40], [L, 22 + 12 * m, -260], [L + 0.2, 2, 0], [L + 0.5, 12, 0], [E, 0, 0]), K([0, 48, 0], [T, 86, 0], [M, 80, 0], [L, 52, 0], [L + 0.2, 30, 0], [E, 50, 0]), K([0, 10, 0], [T, 10, 0], [M, 14, 0], [L, 22 + 6 * m, 0], [L + 0.2, 26 + 8 * m, 0], [E, 10, 0])], [K([0, -20, 0], [0.3 * T, -26, 0], [T, -34 - 12 * m, -40], [M, -22, 90], [L, 14, 40], [L + 0.2, 8, -20], [L + 0.5, 6, 0], [E, 0, 0]), K([0, 60, 0], [T, 74, 0], [M, 78, 0], [L, 50, 0], [L + 0.2, 32, 0], [E, 50, 0]), K([0, 10, 0], [T, 18 + 6 * m, 0], [M, 26 + 8 * m, 0], [L, 30 + 8 * m, 0], [L + 0.2, 34 + 10 * m, 0], [E, 10, 0])]] };
}
export class Leap {
  readonly push: number; readonly fly: number; /** How far ahead of the hips the foot comes down. */ readonly ahead: number; readonly off: number; readonly up: number; /** How much of all one has is in it (0 to 1). */ readonly much: number; /** How far the heel is up as they come down. */ readonly tip: number; private legs: [Swing, Swing];
  constructor(readonly p: Plan) {
    const { v, run } = p, G = p.g, much = (this.much = strength(p.up, G)), T = (this.push = clamp(pushing(p.stands[0], v), 0.12, 0.32 + 0.05 * much)), by = p.by, on = (1 - by) as 0 | 1, s = by ? -1 : 1; this.up = p.up; /* (a hard landing is on the whole foot, not on tiptoe) */ this.tip = 26 - 8 * run - 8 * much;
    const [rx, ry] = rolled(0, -50), back = v * T + 0.5 * p.more * T - p.stands[0] - rx; this.off = Math.sqrt(Math.max(0.3, (LEG * LEGLONG(31)) ** 2 - back * back)) + BODY.ankle + ry + p.base;
    // down on the ball of the other foot, a little ahead, the knee not straight
    const w = v + p.more, ahead = (this.ahead = p.ahead ?? reaches(w, much)), [, ly] = rolled(0, -this.tip), leg = LEG * LEGLONG(34), down = Math.sqrt(leg * leg - ahead * ahead) + BODY.ankle + ly + p.rise;
    const falls = Math.sqrt(Math.max(0.2, this.up ** 2 + 2 * G * (this.off - down))), F = (this.fly = (this.up + falls) / G), L = T + F;
    const landed = (t: number): number[] => { const q = t - L, b = -this.tip * settles(q / SETTLES), [x, y] = rolled(0, b), [x0] = rolled(0, -this.tip); return [ahead - w * q + x - x0, -s * 0.05, BODY.ankle + y - (down - p.rise - falls * q), b + p.lies / RAD, p.lies / RAD]; };
    const a = doing((t) => this.stood(t), T), z = doing(landed, L), f0 = doing((t) => p.feet[on].map(([x, w, c]) => x + w * t + 0.5 * c * t * t), 0), m = T + 0.45 * F;
    // the foot that pushed: left behind for a moment, the knee bends, and it is on its way ahead as the other lands
    const own = new Swing([[{ t: T, s: a[0] }, { t: T + 0.4 * F, s: [-33 - 5 * run - 3 * much, 25, 500] }, { t: L, s: [-20, 150, 600] }], [{ t: T, s: a[1] }, ...stretched(T, a[1]), { t: T + 0.55 * F, s: [42 + 8 * run + 8 * much, 170, 0] }, { t: L, s: [68 + 10 * run, 130, 0] }], [{ t: T, s: a[2] }, { t: L, s: [s * 0.075, 0, 0] }], [{ t: T, s: a[3] }, { t: T + 0.09, s: [-76, 0, 3000] }, { t: L, s: [-86, 30, 200] }], [{ t: T, s: a[4] }, { t: T + 0.16, s: [-62, -120, 0] }, { t: L, s: [-80, 30, 200] }]]);
    // the other: the knee goes up and ahead as they push, the leg reaches out, and comes to the ground
    const lead = new Swing([[{ t: 0, s: f0[0] }, { t: T, s: [22 + 3 * run + 6 * much, 90, 0] }, { t: m, s: [29 + 5 * run + 9 * much, -10, -300] }, { t: L, s: z[0] }], [{ t: 0, s: f0[1] }, { t: T, s: [82 + 4 * run, -30, -900] }, { t: m, s: [58 - 6 * run - 4 * much, -150, 0] }, { t: L - 0.05, s: [27, 0, 3000] }, { t: L, s: z[1] }], [{ t: 0, s: f0[2] }, { t: L, s: z[2] }], [{ t: 0, s: f0[3] }, { t: T, s: [-22, 20, 0] }, { t: m, s: [-14, 0, 0] }, { t: L, s: z[3] }], [{ t: 0, s: f0[4] }, { t: T, s: [-14, 30, 0] }, { t: m, s: [-4, 20, 0] }, { t: L, s: z[4] }]]);
    this.legs = by ? [lead, own] : [own, lead];
  }
  get long() { return this.push + this.fly; }
  /** How high the hips are over the ground they leapt from. */
  hips(t: number): S3 { const T = this.push, V = this.up, G = this.p.g; if (t < T) return way(this.p.hips, [this.off, V, -G], T, t); const u = t - T; return [this.off + V * u - 0.5 * G * u * u, V - G * u, -G]; }
  /** The foot that pushes, while it stands (against the hips, that go on over it). */
  private stood(t: number): number[] { const p = this.p, T = this.push, [h0, b0] = p.tilts, fade = (x: S3) => fades(t / (0.55 * T), x[0], x[1] * 0.55 * T, 0), heel = Math.max(0, fade(h0)), ball = Math.min(0, fade(b0)) - 50 * pushes((t / T - 0.25) / 0.75), [x0, y0] = rolled(heel, ball), C = Math.cos(p.pitch), Z = Math.sin(p.pitch), P = p.pitch / RAD, x = x0 * C - (BODY.ankle + y0) * Z, y = x0 * Z + (BODY.ankle + y0) * C, o = p.stands; return [o[0] - p.v * t - 0.5 * p.more * T * Math.max(0, t / T) ** 3 + x, o[1], p.base + y - this.hips(t)[0], heel + ball + P, Math.max(0, heel) * 1.12 + P]; }
  foot(f: 0 | 1, t: number): number[] { return f === this.p.by && t < this.push ? this.stood(t) : this.legs[f].at(t); }
  /** The same with speed and push, as they land. */
  footIn(f: 0 | 1, t: number): S3[] { const e = 1.5e-3, a = this.foot(f, t - 2 * e), b = this.foot(f, t - e), c = this.foot(f, t); return c.map((x, i) => [x, (3 * x - 4 * b[i] + a[i]) / (2 * e), clamp((x - 2 * b[i] + a[i]) / (e * e), -400, 400)]); }
}
/** From a stand, off both feet: down into the knees, up, and down again on both balls. `h`: how high the hips are as they stand; `from`: how they are now; `ready`: how far down in the knees they are already (0 to 1). */
export class Hop {
  readonly down: number; readonly rise: number; readonly settle: number; readonly fly: number; readonly up: number; readonly tip: number; readonly deep: number; private sink: number; readonly off: number; readonly end: number; private leg: Swing;
  constructor(readonly h: number, readonly from: S3 = [h, 0, 0], readonly ready = 0, readonly much = 0.4, readonly g = 9.81) {
    const G = g;
     this.rise = 0.24 + 0.05 * much; this.settle = 0.72 + 0.26 * much; this.up = Math.sqrt(2 * g * (0.14 + 0.28 * much)); this.tip = 26; this.deep = 0.18 + 0.16 * much; this.sink = 0.17 + 0.16 * much; /* (nobody goes down faster than they fall) */ this.down = clamp(2.5 * Math.sqrt((2 * Math.max(0.01, from[0] - h + this.deep)) / g), 0.14, 0.42);
    const O = this.down + this.rise; this.off = LEG * LEGLONG(30) + BODY.ankle + rolled(0, -50)[1]; this.end = LEG * LEGLONG(34) + BODY.ankle + rolled(0, -this.tip)[1]; const falls = Math.sqrt(this.up ** 2 + 2 * G * (this.off - this.end)), F = (this.fly = (this.up + falls) / G), L = O + F, a = doing((t) => this.stood(t), O), z = doing((t) => this.stood(t), L + 2e-3);
    this.leg = new Swing([[{ t: O, s: a[0] }, { t: O + 0.45 * F, s: [-3, 0, 0] }, { t: L, s: z[0] }], [{ t: O, s: a[1] }, ...stretched(O, a[1]), { t: O + 0.52 * F, s: [40 + 22 * this.much, 0, -900] }, { t: L - 0.05, s: [28, 0, 3000] }, { t: L, s: z[1] }], [{ t: O, s: a[2] }, { t: L, s: z[2] }], [{ t: O, s: a[3] }, { t: O + 0.1, s: [-66, 0, 2500] }, { t: O + 0.6 * F, s: [-34, 60, 0] }, { t: L, s: z[3] }], [{ t: O, s: a[4] }, { t: O + 0.16, s: [-44, -60, 0] }, { t: O + 0.65 * F, s: [-22, 80, 0] }, { t: L, s: z[4] }]]);
  }
  get long() { return this.down + this.rise + this.fly + this.settle; }
  /** 0: pushing, 1: in the air, 2: down again. */
  part(t: number): 0 | 1 | 2 { const O = this.down + this.rise; return t < O ? 0 : t < O + this.fly ? 1 : 2; }
  hips(t: number): S3 {
    const D = this.down, O = D + this.rise, L = O + this.fly, h = this.h, G = this.g, low = h - this.deep, V = this.up; if (t < D) return way(this.from, [low, 0, 9], D, t); if (t < O) return way([low, 0, 9], [this.off, V, -G], this.rise, t - D); const u = t - O; if (t < L) return [this.off + V * u - 0.5 * G * u * u, V - G * u, -G];
    const falls = V - G * this.fly, q = t - L, DIP = clamp((1.75 * (this.end - h + this.sink)) / -falls, 0.13, 0.26); return q < DIP ? way([this.end, falls, 0], [h - this.sink, 0, 8], DIP, q) : way([h - this.sink, 0, 8], [h, 0, 0], this.settle - DIP, Math.min(q, this.settle) - DIP);
  }
  /** How the feet tilt as they stand. */
  tilt(t: number): number { const O = this.down + this.rise; return t < O + 0.5 * this.fly ? -50 * pushes((t - this.down - 0.2 * this.rise) / (0.8 * this.rise)) : -this.tip * settles((t - O - this.fly) / SETTLES); }
  private stood(t: number): number[] { const b = this.tilt(t), [x, y] = rolled(0, b); return [x, 0, BODY.ankle + y - this.hips(t)[0], b, 0]; }
  /** Against the hips and against its own place aside: ahead, right, up, tilt, toes. */
  foot(t: number): number[] { return this.part(t) === 1 ? this.leg.at(t) : this.stood(t); }
}
