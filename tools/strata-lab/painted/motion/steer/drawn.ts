// What is drawn of somebody who is steered (mover.ts): every joint as it is on average over the 80 thousandths of a second around a moment, so that whatever happens, whenever, none can jump; and a foot that stands exactly where it stands.
// So one sees what was 40 thousandths of a second ago (two and a half pictures): the moments after it have to be known too.
import { BODY, type Joint, type Pose, type V3 } from "../stride";
import { clamp, lerp } from "./gaits";
import { Mover, type Wish } from "./mover";
type M3 = [V3, V3, V3];
const HALF = 0.042, H = 1 / 240, LEG = BODY.thigh + BODY.shin, add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a: V3): V3 => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1)), cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const by = (r: M3, v: V3): V3 => [r[0][0] * v[0] + r[1][0] * v[1] + r[2][0] * v[2], r[0][1] * v[0] + r[1][1] * v[1] + r[2][1] * v[2], r[0][2] * v[0] + r[1][2] * v[1] + r[2][2] * v[2]];
/** Two ways that are all but square to each other, made so: `x`, `y`, and the third. (Written out: a hundred and fifty of them a picture, and what they were made of filled the memory.) */
const squared = (x0: number, x1: number, x2: number, y0: number, y1: number, y2: number): M3 => {
  const k = 1 / (Math.hypot(y0, y1, y2) || 1), v0 = y0 * k, v1 = y1 * k, v2 = y2 * k, d = x0 * v0 + x1 * v1 + x2 * v2, a = x0 - v0 * d, b = x1 - v1 * d, c = x2 - v2 * d, q = 1 / (Math.hypot(a, b, c) || 1), u0 = a * q, u1 = b * q, u2 = c * q;
  return [[u0, u1, u2], [v0, v1, v2], [u1 * v2 - u2 * v1, u2 * v0 - u0 * v2, u0 * v1 - u1 * v0]];
}, square = (x: V3, y: V3): M3 => squared(x[0], x[1], x[2], y[0], y[1], y[2]);
/** The parts that turn, in the order they are kept. */
const PARTS = (o: Pose): Joint[] => [o.pelvis, o.waist, o.chest, o.head, o.thigh[0], o.thigh[1], o.shin[0], o.shin[1], o.foot[0], o.foot[1], o.toe[0], o.toe[1], o.upper[0], o.upper[1], o.fore[0], o.fore[1]];
interface Moment { t: number; at: V3; yaw: number; r: M3[]; /** The ankles in the world. */ ank: [V3, V3]; down: [boolean, boolean]; /** In the midst of a leap: how high the ground is that they left (what lies under a foot then may be another stone, and higher). */ leaps: number | undefined }
export class Drawn {
  /** How long what was is kept (s). */ keeps = 0.1;
  private seen: Moment[] = []; /** How surely each foot stands (1: it does). */ stood: [number, number] = [1, 1];
  constructor(readonly m: Mover) { this.fresh(); }
  /** After somebody was put somewhere else. */
  fresh() { this.seen = []; const a = this.moment(); for (let t = -2 * HALF - 2 * H; t < -1e-9; t += H) this.seen.push({ ...a, t: a.t + t }); this.seen.push(a); }
  private moment(): Moment { const m = this.m, o = m.pose(), s = Math.sin(o.yaw), c = Math.cos(o.yaw), w = (p: V3): V3 => [o.at[0] + s * p[0] + c * p[2], o.at[1] + p[1], o.at[2] + c * p[0] - s * p[2]]; return { t: m.t, at: o.at, yaw: o.yaw, r: PARTS(o).map((j) => j.r as M3), ank: [w(o.foot[0].p), w(o.foot[1].p)], down: [m.feet[0].down, m.feet[1].down], leaps: m.leaping ? m.footing : undefined }; }
  step(dt: number, wish: Wish) { const n = Math.max(1, Math.round(dt * this.m.fine)); for (let i = 0; i < n; i++) this.m.step(dt / n, wish), this.seen.push(this.moment()); while (this.seen.length > 3 && this.seen[1].t < this.m.t - 2 * HALF - this.keeps) this.seen.shift(); }
  /** Until when one can ask (the mover's own time). */
  get known() { return this.m.t - HALF; }
  /** Only where they are then: the same sums as `pose` has for it, without the joints. (How fast they go was asked by two whole poses for each that was drawn, eighteen a picture: a sixth of all the page did.) */
  where(at_ = this.known): V3 {
    const S = this.seen, now = Math.max(S[0].t + HALF, Math.min(this.known, at_)); let sum = 0, a = 0, b = S.length - 1; const at: V3 = [0, 0, 0];
    while (a < b) { const c = (a + b) >> 1; if (S[c].t < now - HALF) a = c + 1; else b = c; }
    for (let i = a; i < S.length; i++) { const q = S[i]; if (q.t > now + HALF) break; const u = (q.t - now) / HALF; if (Math.abs(u) >= 1) continue; const w = (1 + Math.cos(Math.PI * u)) * ((i + 1 < S.length ? S[i + 1].t : q.t + H) - (i ? S[i - 1].t : q.t - H)); sum += w; for (let k = 0; k < 3; k++) at[k] += w * q.at[k]; }
    for (let k = 0; k < 3; k++) at[k] /= sum; return at;
  }
  pose(at_ = this.known): Pose {
    const S = this.seen, now = Math.max(S[0].t + HALF, Math.min(this.known, at_)); let sum = 0, yaw = 0; const at: V3 = [0, 0, 0], R = SUMS.fill(0), stood: [number, number] = [0, 0];
    let first = 0; { let a = 0, b = S.length - 1; while (a < b) { const c = (a + b) >> 1; if (S[c].t < now - HALF) a = c + 1; else b = c; } first = a; }
    for (let i = first; i < S.length; i++) { const q = S[i]; if (q.t > now + HALF) break; const u = (q.t - now) / HALF; if (Math.abs(u) >= 1) continue; const w = (1 + Math.cos(Math.PI * u)) * ((i + 1 < S.length ? S[i + 1].t : q.t + H) - (i ? S[i - 1].t : q.t - H)); sum += w; yaw += w * q.yaw; for (let k = 0; k < 3; k++) at[k] += w * q.at[k]; for (let j = 0, o = 0; j < PARTS_N.length; j++, o += 6) { const x = q.r[j][0], y = q.r[j][1]; (R[o] += w * x[0]), (R[o + 1] += w * x[1]), (R[o + 2] += w * x[2]), (R[o + 3] += w * y[0]), (R[o + 4] += w * y[1]), (R[o + 5] += w * y[2]); } if (q.down[0]) stood[0] += w; if (q.down[1]) stood[1] += w; }
    for (let k = 0; k < 3; k++) at[k] /= sum; yaw /= sum; this.stood = [stood[0] / sum, stood[1] / sum]; const r = PARTS_N.map((_, j) => squared(R[6 * j], R[6 * j + 1], R[6 * j + 2], R[6 * j + 3], R[6 * j + 4], R[6 * j + 5]));
    // the moment itself, for the feet that stand
    let i = Math.max(1, first); while (i < S.length - 1 && S[i].t < now) i++; const a = S[i - 1], b = S[i], k = clamp((now - a.t) / Math.max(1e-6, b.t - a.t)), s = Math.sin(yaw), c = Math.cos(yaw), own = (w: V3): V3 => { const x = w[0] - at[0], z = w[2] - at[2]; return [s * x + c * z, w[1] - at[1], c * x - s * z]; };
    const J = (p: V3, q: M3): Joint => ({ p, r: q }), P: V3 = [0, BODY.stand, 0], wp = add(P, by(r[0], [0, BODY.waist, 0])), cp = add(wp, by(r[1], [0, BODY.chest - BODY.waist, 0])), np = add(cp, by(r[2], [0, BODY.neck - BODY.chest, 0])), DEG = 180 / Math.PI;
    const o = { at, yaw, pelvis: J(P, r[0]), waist: J(wp, r[1]), chest: J(cp, r[2]), head: J(np, r[3]), pack: J(cp, r[2]), thigh: [], shin: [], foot: [], toe: [], upper: [], fore: [], told: { thigh: [0, 0], knee: [0, 0], tilt: [0, 0] } } as unknown as Pose & Record<"thigh" | "shin" | "foot" | "toe" | "upper" | "fore", Joint[]>;
    for (const f of [0, 1] as const) {
      const hip = add(P, by(r[0], [0, 0, f ? -BODY.hip : BODY.hip])), T = r[4 + f], Q = r[6 + f], on = this.stood[f], free = sub(sub(hip, mul(T[1], BODY.thigh)), mul(Q[1], BODY.shin)), turn = (m: Moment, v: V3): V3 => { const d = m.yaw - yaw, C = Math.cos(d), Z = Math.sin(d); return [C * v[0] - Z * v[2], v[1], Z * v[0] + C * v[2]]; }, held = (j: number): M3 => { const x = mix(turn(a, a.r[j][0]), turn(b, b.r[j][0]), k), y = mix(turn(a, a.r[j][1]), turn(b, b.r[j][1]), k); return square(mix(r[j][0], x, on), mix(r[j][1], y, on)); };
      const F = held(8 + f), E = held(10 + f); let ank = mix(free, own(mix(a.ank[f], b.ank[f], k)), on);
      // (never into the ground)
      { const most = on < 0.001 && a.leaps !== undefined ? a.leaps : Infinity, joint = add(ank, by(F, [BODY.ball, -0.069, 0])), low = (p: V3) => at[1] + p[1] - Math.min(most, this.m.ground(at[0] + s * p[0] + c * p[2], at[2] + c * p[0] - s * p[2])), d = -Math.min(low(add(ank, by(F, [-BODY.heel, -BODY.ankle, 0]))), low(add(ank, by(F, [BODY.ball, -BODY.ankle, 0]))), low(add(joint, by(E, [0, 0.069 - BODY.ankle, 0]))), low(add(joint, by(E, [0.072, 0.069 - BODY.ankle, 0])))); ank = [ank[0], ank[1] + 0.5 * (d + Math.sqrt(d * d + 2.5e-7)), ank[2]]; }
      const e = sub(ank, hip), far = Math.hypot(...e), l = Math.min(far, LEG * 0.9999), n = unit(e), pole = unit(cross(mul(n, -1), add(T[2], Q[2]))), side = cross(pole, mul(n, -1)), hung = (d: V3): M3 => { const y = mul(d, -1); return [cross(y, side), y, side]; }, C = clamp((BODY.thigh ** 2 + l * l - BODY.shin ** 2) / (2 * BODY.thigh * l), -1, 1), td = add(mul(n, C), mul(pole, Math.sqrt(1 - C * C))), knee = add(hip, mul(td, BODY.thigh)), foot = add(hip, mul(n, l)), sd = unit(sub(foot, knee));
      o.thigh.push(J(hip, hung(td))), o.shin.push(J(knee, hung(sd))), o.foot.push(J(foot, F)), o.toe.push(J(add(foot, by(F, [BODY.ball, -0.069, 0])), E)); o.told.knee[f] = Math.acos(clamp(dot(td, sd), -1, 1)) * DEG; o.told.thigh[f] = Math.atan2(td[0], -td[1]) * DEG; o.told.tilt[f] = Math.atan2(F[0][1], F[1][1]) * DEG;
      const z = f ? -1 : 1, sp = add(cp, by(r[2], [BODY.shoulder[0], BODY.shoulder[1] - BODY.chest, z * BODY.shoulder[2]])); o.upper.push(J(sp, r[12 + f])), o.fore.push(J(add(sp, by(r[12 + f], [0, -BODY.upper, 0])), r[14 + f]));
    }
    return o;
  }
}
const PARTS_N = Array.from({ length: 16 });
const SUMS = new Float64Array(PARTS_N.length * 6);
