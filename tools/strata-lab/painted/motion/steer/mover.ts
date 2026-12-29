// Somebody who is steered: how fast, where to, and "jump". They walk, run, leap, turn, set off and stop, and whatever is asked of them, whenever, no joint has a corner in its way.
// One stride goes round and round; a gait (gaits.ts) says what it looks like at the speed one has. A foot that stands is held to its place on the ground and rolls over heel and ball, by geometry: it cannot slide or sink. A foot in the air is on the smoothest way to where it will be needed, thought anew all the time.
// The hips go on their own wave; legs reach from the hips to the feet. (Until 2026-12-26 recorded steps were laid end to end, and one saw the seams: "their joints seem to jump and not move smoothly at all".)
// World: x east, y up, z north; a heading of 0 looks north and grows toward east. Metres of a body 1.75 m tall. In the body's own frame: x ahead, y up, z to the right.
import { BODY, type Joint, type Pose, type V3 } from "../stride";
import { type Gait, RAD, type S3, above, bump, clamp, clears, fades, gait, lerp, rolled, soft, stands, standsIn, tilts, toesUp, wave, way } from "./gaits";
import { type Foot5, Hop, Leap, SETTLES, along, carries, pushing, reaches, settles, strength, over, upward } from "./leap";
type M3 = [V3, V3, V3];
const G = 9.81, LEG = BODY.thigh + BODY.shin, add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a: V3): V3 => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1)), cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const by = (r: M3, v: V3): V3 => [r[0][0] * v[0] + r[1][0] * v[1] + r[2][0] * v[2], r[0][1] * v[0] + r[1][1] * v[1] + r[2][1] * v[2], r[0][2] * v[0] + r[1][2] * v[1] + r[2][2] * v[2]];
/** Where x, y and z go for a part that is turned to the right, leans ahead and tips to the right (degrees). */
export const turned = (yaw: number, lean: number, roll: number): M3 => { const y = unit([Math.sin(lean * RAD), 1, Math.sin(roll * RAD)]), f: V3 = [Math.cos(yaw * RAD), 0, Math.sin(yaw * RAD)], x = unit(sub(f, mul(y, dot(f, y)))); return [x, y, cross(x, y)]; };
/** A bone that points along `d`, its x toward `f`. */
const bone = (d: V3, f: V3): M3 => { const y = mul(d, -1), x = unit(sub(f, mul(y, dot(f, y)))); return [x, y, cross(x, y)]; };
const pitched = (tilt: number, yaw: number): M3 => { const c = Math.cos(tilt * RAD), s = Math.sin(tilt * RAD), a = Math.cos(yaw), b = Math.sin(yaw); return [[c * a, s, c * b], [-s * a, c, -s * b], [-b, 0, a]]; };
/** 0 to 1, slowly at first and then faster and faster. */
const soft3 = (x: number) => { const t = clamp(x); return t * t * t * (4 - 3 * t); };
interface Foot {
  /** Its place on the ground: where the ankle is over while it stands flat, how high the ground is, which way it points. */ x: number; z: number; y: number; yaw: number;
  down: boolean;
  /** In the air: along east, up and north, and its tilt; and from which moment of its stride. */ air: [S3, S3, S3]; tilt: S3; from: number; to: { x: number; z: number; yaw: number; y?: number; pitch?: number }; was: number;
  /** The toes against the foot as it left the ground (degrees, and how fast). */ toes: S3;
  /** How the ground lies under it (its toes up: radians). */ pitch: number;
  /** How much of its stride it stands: as the gait has it, but no longer than till it is as far behind as a leg reaches. */ duty: number;
  /** How much of a whole swing is left to it (1: all of it). */ size: number;
  /** It came down on its ball: how far the heel was up, and when. */ tip?: { much: number; t0: number };
}
/** What is asked: how fast (m/s) and which way (a heading). */
export interface Wish { v: number; yaw: number }
/** How far one leans into a bend (turning so fast, going so fast). */
const leans = (w: number, v: number) => 0.8 * Math.atan(clamp((w * v) / G, -0.5, 0.5));
/** On a slope: so much quicker and shorter steps, and so much nearer to the body the feet, for each metre it goes up in one. (The hips are not lower for it: they were, and nobody's knee was ever straight on a bridge.) */
const GT = 1, GB = 0.7;
export class Mover {
  t = 0; x = 0; z = 0; yaw = 0; v = 0; a = 0; w = 0; phase = 0; rate = 0;
  /** How much they run, and how fast that changes. */ runs = 0; private runV = 0;
  /** They stand, both feet on the ground. */ rests = true; private since = 0;
  feet: [Foot, Foot]; g: Gait = gait(0, 0); wish: Wish = { v: 0, yaw: 0 };
  /** A leap off one foot (leap.ts), since when, and the stride's own clock meanwhile. */ private act?: { l: Leap; t0: number; yaw: number; clock: [S3, S3]; y: number; off?: [number, number]; /** So far they go to the side meanwhile, so much faster ahead; and how much of both is done. */ aside: number; more: number; went: [number, number] };
  /** The hips come back to their wave after landing. */ private after?: { t0: number; j: S3; /** How far they sink in, by when, and when they are up again. */ deep: number; T1: number; T: number; much: number };
  /** A jump from a stand, off both feet, and since when. */ private jump?: { h: Hop; t0: number };
  /** For whoever tries things: walk (0) or run (1) at any speed; and the farthest a leg was asked to reach in the last picture (1: its whole length). */ force?: 0 | 1; asked = 0; /** The same of a leg in the air. */ reached = 0;
  /** Where both feet were just now, against the hips (for how fast they go). */ private seen: number[][][] = [];
  private dip = 0; private dipV = 0;
  /** How high it is all around, if somebody knows better (on a stone, beyond whose edge there is nothing). */ level?: number;
  /** How high the ground is under the hips, evened out, and how fast that changes. */ private floor = 0; private floorV = 0; /** How steep it goes up, and how fast that changes. */ private grade = 0; private gradeV = 0;
  /** Where a foot is to come down, if somebody says so. */ aim?: { f: 0 | 1; x: number; z: number };
  /** Where a leap is to come down. */ private goal?: { x: number; z: number; y: number };
  /** Each has a way of going: so much longer and slower strides, how far the arms swing, how much the trunk turns and how upright it is (degrees ahead). */ manner = { tempo: 1, arms: 1, twist: 1, lean: 0 };
  private much = 0.35; private low = 0; private lowV = 0; /** A leap that trunk and arms are still busy with. */ private swung?: { push: number; long: number; much: number; t0: number; by: 0 | 1 };
  private wants = 0; private lift: S3 = [0, 0, 0]; private bank = 0; private bankV = 0; private crouch = 0; private armUp: S3 = [0, 0, 0]; private still = 1; private stillV = 0;
  constructor(readonly ground: (x: number, z: number) => number = () => 0, private seed = 1) { this.feet = [0, 1].map((f) => ({ x: 0, z: 0, y: 0, yaw: 0, down: true, air: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], tilt: [0, 0, 0], from: 0, to: { x: 0, z: 0, yaw: 0 }, was: 0, toes: [0, 0, 0], size: 1, duty: 1, pitch: 0 })) as unknown as [Foot, Foot]; this.put(0, 0, 0); }
  put(x: number, z: number, yaw: number) { (this.x = x), (this.z = z), (this.yaw = yaw), (this.wish = { v: 0, yaw }), (this.v = this.a = this.w = 0), (this.rests = true), (this.jump = undefined), (this.lift = [0, 0, 0]); this.feet.forEach((o, f) => { const [px, pz] = this.beside(f as 0 | 1, x, z, yaw, 0.062, f ? 0.02 : -0.02); Object.assign(o, { x: px, z: pz, ...this.lie(px, pz, yaw), yaw: yaw + (f ? -0.12 : 0.12), down: true, duty: 1, tip: undefined }); }); this.floor = this.under(0); this.floorV = 0; this.act = this.after = this.swung = undefined; this.lift = [0, 0, 0]; this.still = 1; this.stillV = this.dip = this.dipV = this.low = this.lowV = this.runs = this.runV = this.bank = this.bankV = 0; this.seen = []; }
  /** All of it as text, and back: so that a moment somebody saw can be played again elsewhere. */
  save(): string { const { ground: _, act, jump, ...o } = this as unknown as Record<string, any>; return JSON.stringify({ ...o, act: act && { p: act.l.p, t0: act.t0, yaw: act.yaw, clock: act.clock, y: act.y, off: act.off, aside: act.aside, more: act.more, went: act.went }, jump: jump && { h: jump.h.h, from: jump.h.from, ready: jump.h.ready, much: jump.h.much, g: jump.h.g, t0: jump.t0 } }); }
  load(text: string) { const { act, jump, after, force, swung, ...o } = JSON.parse(text); Object.assign(this, o, { after, force, swung, act: act && { l: new Leap(act.p), t0: act.t0, yaw: act.yaw, clock: act.clock, y: act.y, off: act.off, aside: act.aside, more: act.more, went: act.went }, jump: jump && { h: new Hop(jump.h, jump.from, jump.ready, jump.much, jump.g), t0: jump.t0 } }); return this; }
  /** How far the hips are down for it. */
  private get sunk() { return this.low * lerp(0.115, 0.2, clamp(this.still)); }
  /** Both feet are off the ground. */
  get flying() { return !!this.jump && this.jump.h.part(this.t - this.jump.t0) === 1; }
  /** Leap as soon as it can be done well: how strongly (0: a skip, 1: all one has). */
  leap(much = 0.35, to?: { x: number; z: number; y: number }) { this.wants = this.t + 0.7; this.much = much; this.goal = to; }
  /** In how long (s) that foot comes down next, and how far ahead of where the hips are then. */
  comes(f: 0 | 1): number { const p = this.p(f); return this.rests ? 0.55 : (p > 0.985 ? 2 - p : 1 - p) / Math.max(0.3, this.rate); }
  get ahead() { const g = this.g; return Math.min(0.33, g.before * g.duty * g.T * this.v); }
  /** Seconds a whole stride takes now. */
  get stride() { return 1 / Math.max(0.5, this.rest ? 0.9 : this.rate); }
  private get rest() { return this.rests; }
  /** How high the ground is they go by. */
  get footing() { return this.floor; }
  get leaping() { return !!this.act || !!this.jump; }
  /** How hard they fall (m/s²). Who is drawn larger than life falls too slowly for the eye and looks light (as the goats did: concept/stage/README.md): so many times larger, so many times harder; and a little more than that, for weight. */
  pull = 9.81 * 1.1;
  /** How eagerly they gain speed (1: as one sets off for a walk). */ eager = 1;
  /** What a hard landing does to what hangs on the hips: trunk, head and arms are thrown down by it and come back (in times one's weight). */ private sag = 0; private sagV = 0; private rose: [number, number] = [0, 0];
  /** Told of whoever comes down from a leap: where, how hard. */ struck?: (x: number, y: number, z: number, much: number) => void;
  /** So much quicker (and shorter) steps than they would take: to come right for a leap. */ quick = 1;
  /** How far they go down into the knees to gather for a leap (0 to 1). */
  gather = 0;
  /** How high the ground is about there and how it lies, for a foot. */
  private lie(x: number, z: number, yaw: number): { y: number; pitch: number } { const s = Math.sin(yaw), c = Math.cos(yaw), a = this.ground(x - BODY.heel * s, z - BODY.heel * c), b = this.ground(x + BODY.ball * s, z + BODY.ball * c), L = BODY.heel + BODY.ball; return Math.abs(b - a) > 0.11 ? { y: this.ground(x, z), pitch: 0 } : { y: a + ((b - a) * BODY.heel) / L, pitch: Math.atan2(b - a, L) }; }
  /** The ground a little ahead (s), evened out over a step. */
  private under(ahead: number) { if (this.level !== undefined) return this.level; const s = Math.sin(this.yaw), c = Math.cos(this.yaw), x = this.x + s * this.v * ahead, z = this.z + c * this.v * ahead; let y = 0; for (const d of [-0.3, -0.1, 0.1, 0.3]) y += this.ground(x + d * s, z + d * c) / 4; return y; }
  private beside(f: 0 | 1, x: number, z: number, yaw: number, wide: number, on = 0): [number, number] { const s = Math.sin(yaw), c = Math.cos(yaw), k = f ? -wide : wide; return [x + s * on + c * k, z + c * on - s * k]; }
  /** The gait as this foot has it. */
  private own(f: 0 | 1): Gait { const g = this.g, d = this.feet[f].duty; return d < g.duty ? { ...g, duty: d } : g; }
  private p(f: 0 | 1) { const p = this.phase + (f ? 0.5 : 0); return p - Math.floor(p); }
  // How speed and heading come to what is asked: without a corner, and so that one can tell where one will be
  private get kv() { return this.wish.v > this.v ? 2.8 * this.eager : 4.2; }
  private soon(t: number): { x: number; z: number; yaw: number; v: number } {
    const k = this.kv, c0 = this.v - this.wish.v, c1 = this.a + k * c0, e = Math.exp(-k * t), far = this.wish.v * t + (c0 * (1 - e)) / k + (c1 * (1 - e * (1 + k * t))) / (k * k), v = this.wish.v + (c0 + c1 * t) * e, K = 5.5, d = near(this.yaw, this.wish.yaw) - this.yaw, h0 = -d, h1 = this.w + K * h0, y = (s: number) => this.yaw + clamp(d + (h0 + h1 * s) * Math.exp(-K * s), -3.4 * s, 3.4 * s), a = y(0.5 * t);
    // (round a bend: Simpson's rule over the ways it points)
    const [y0, y1] = [this.yaw, y(t)]; return { x: this.x + (far * (Math.sin(y0) + 4 * Math.sin(a) + Math.sin(y1))) / 6, z: this.z + (far * (Math.cos(y0) + 4 * Math.cos(a) + Math.cos(y1))) / 6, yaw: y1, v };
  }
  /** Where a foot has to come down in `t` seconds: where the body will be in the midst of its stance. */
  private place(f: 0 | 1, t: number) { if (this.aim?.f === f) return { x: this.aim.x, z: this.aim.z, yaw: this.yaw + (f ? -0.07 : 0.07) }; const g = this.g, q0 = this.soon(t), q = this.soon(t + g.before * g.duty * g.T), /* (who gains speed sets the feet down less far ahead, who brakes farther) */ gains = clamp((q.v - q0.v) / Math.max(0.05, g.before * g.duty * g.T), -2, 4) * 0.05, dx = q.x - q0.x - Math.sin(q.yaw) * gains, dz = q.z - q0.z - Math.cos(q.yaw) * gains, far = Math.hypot(dx, dz), /* (no farther ahead of the hips than a leg reaches) */ most = lerp(0.35, 0.265, soft(1.55, 2.3, q0.v)) + 0.05 * soft(4, 6, q0.v) - GB * Math.max(0, -this.grade), k = far > 1e-6 ? (far < 0.8 * most ? 1 : (most * (1 - 0.2 * Math.exp((0.8 * most - far) / (0.2 * most)))) / far) : 1, slow = 1 - soft(0.1, 0.9, q.v), wide = lerp(g.wide, 0.07, slow), /* (in a bend one leans in, so the feet are farther out than the body) */ out = 0.86 * Math.tan(leans((near(q0.yaw, q.yaw) - q0.yaw) / Math.max(0.05, g.before * g.duty * g.T), q.v)), [x, z] = this.beside(f, q0.x + dx * k - Math.cos(q.yaw) * out, q0.z + dz * k + Math.sin(q.yaw) * out, q.yaw, wide, 0); return { x, z, yaw: q.yaw + (f ? -1 : 1) * lerp(0.07, 0.13, slow) }; }
  step(dt: number, wish: Wish) {
    let n = Math.max(1, Math.round(dt * this.fine)); const h = dt / n; for (; n > 0; n--) this.small(h, wish), this.hangs(h);
  }
  /** What hangs on the hips is thrown about by how hard these are pushed. */
  private hangs(dt: number) { const y = this.floor + (this.rests && !this.jump ? 0 : this.lift[0]) - this.sunk, v = (y - this.rose[0]) / dt, a = clamp((v - this.rose[1]) / dt / 9.81, -1, 3.5); this.rose = [y, v]; const k = 17; this.sagV += (k * k * (a - this.sag) - 2 * 0.42 * k * this.sagV) * dt; this.sag += this.sagV * dt; }
  /** Reckoned so many times a second. */ fine = 240; private h = 1 / 240;
  private small(dt: number, asked: Wish) {
    this.h = dt;
    // (nobody walks off in the midst of a jump)
    const back = Math.abs(near(this.yaw, asked.yaw) - this.yaw), /* (a landing takes much of the speed, and one has to come up from it first) */ spent = this.after ? 1 - (0.3 + 0.32 * this.after.much) * (1 - soft(0.18, 0.8 * this.after.T, this.t - this.after.t0)) : 1, /* (and nobody turns right round at full speed) */ wish = this.jump ? { v: 0, yaw: this.yaw } : { v: asked.v * spent * (1 - 0.72 * soft(0.7, 2.4, back)), yaw: asked.yaw }; this.wish = wish; this.t += dt; const flies = this.flying || !!this.act;
    // speed, heading (in the air both stay as they are, nearly)
    { const k = this.kv, d = flies ? 0 : 1, b = d * k * k * (wish.v - this.v) - 2 * k * this.a; this.a += b * dt; this.v += this.a * dt; if (this.v < 0) (this.v = 0), (this.a = Math.max(0, this.a)); const K = 5.5, e = near(this.yaw, wish.yaw) - this.yaw; this.w += (d * K * K * e - 2 * K * this.w) * dt; const quick = 3.6 - 0.5 * soft(1.4, 3.4, this.v); this.w = clamp(this.w, -quick, quick); this.yaw += this.w * dt; this.x += Math.sin(this.yaw) * this.v * dt; this.z += Math.cos(this.yaw) * this.v * dt; }
    { const to = this.act || (this.after && this.t < this.after.t0 + 0.12) ? 1 : this.force ?? ((this.runs > 0.5 ? this.v > 1.85 : this.v > 2.05) || (wish.v > 2.4 && this.v > 1.6) ? 1 : 0), k = 9; this.runV += (k * k * (to - this.runs) - 2 * k * this.runV) * dt; this.runs = this.runs + this.runV * dt; }
    { const to = leans(this.w, this.v), k = 9; this.bankV += (k * k * (to - this.bank) - 2 * k * this.bankV) * dt; this.bank += this.bankV * dt; }
    { const to = this.act || this.jump ? 0 : this.gather, k = 11; this.lowV += (k * k * (to - this.low) - 2 * k * this.lowV) * dt; this.low += this.lowV * dt; }
    { const to = this.rests ? 1 : 0, k = this.rests ? 5 : 8; this.stillV += (k * k * (to - this.still) - 2 * k * this.stillV) * dt; this.still += this.stillV * dt; }
    if (!this.act && !this.jump) { const k = 9; this.floorV += (k * k * (this.under(this.rests ? 0 : 2 / k) - this.floor) - 2 * k * this.floorV) * dt; this.floor += this.floorV * dt; const j = 7, to = this.rests ? 0 : clamp(this.floorV / Math.max(0.7, this.v), -0.35, 0.35); this.gradeV += (j * j * (to - this.grade) - 2 * j * this.gradeV) * dt; this.grade += this.gradeV * dt; }
    const G0 = gait(this.v, clamp(this.runs)), up = 1 - clamp(this.still), g = (this.g = { ...G0, T: G0.T * this.manner.tempo * (1 - GT * Math.abs(this.grade)), strike: G0.strike * up, off: G0.off * up }), turns = Math.abs(near(this.yaw, wish.yaw) - this.yaw);
    // (a foot that stands turns on its ball once the body has turned far from it)
    if (!this.act) for (const o of this.feet) if (o.down) { const d = near(this.yaw, o.yaw) - this.yaw, far = Math.abs(d) - 0.7; if (far > 0) { const y = o.yaw - Math.sign(d) * far * (1 - Math.exp(-dt * 14)); (o.x += BODY.ball * (Math.sin(o.yaw) - Math.sin(y))), (o.z += BODY.ball * (Math.cos(o.yaw) - Math.cos(y))), (o.yaw = y); } }
    this.sinks(dt);
    if (this.rests) {
      if (this.jump || this.wants > this.t) { if (!this.jump) { const h = this.high(); this.wants = 0; this.jump = { h: new Hop(h, [h - this.sunk, -0.2 * this.lowV, 0], clamp(this.low), this.much, this.pull), t0: this.t }; } this.hop(); return; }
      else if (wish.v > 0.05 || turns > 0.6) this.sets(); else return;
    }
    if (this.act) return this.flown();
    if (this.wants > this.t && this.v > (this.goal ? 0.25 : 0.5) && this.leaps()) return;
    // the stride goes on
    this.rate += (this.quick / g.T - this.rate) * (1 - Math.exp(-dt * 16)); this.phase += this.rate * dt;
    for (const f of [0, 1] as const) this.tread(f, dt);
    { const a = this.after, t = a ? this.t - a.t0 : 0; if (a && t < a.T) this.lift = t < a.T1 ? way(a.j, [-a.deep, 0, 7], a.T1, t) : way([-a.deep, 0, 7], [0, 0, 0], a.T - a.T1, t - a.T1); else (this.after = undefined), (this.lift = [0, 0, 0]); }
    this.look();
    // and they come to a stand once both feet stand where one stands
    if (wish.v < 0.05 && this.v < 0.22 && !this.jump && !this.after && this.feet[0].down && this.feet[1].down) { const [a, b] = this.feet, s = Math.sin(this.yaw), c = Math.cos(this.yaw), apart = Math.abs((a.x - b.x) * s + (a.z - b.z) * c), out = (a.x - b.x) * c - (a.z - b.z) * s, twist = Math.abs(near(this.yaw, a.yaw) - this.yaw) + Math.abs(near(this.yaw, b.yaw) - this.yaw); if (apart < 0.17 && out > 0.08 && twist < 0.7 && turns < 0.5) (this.rests = true), (this.since = this.t); }
  }
  /** They set off: with the foot that is behind, or that is on the side they turn to. */
  private sets() {
    const [a, b] = this.feet, s = Math.sin(this.yaw), c = Math.cos(this.yaw), d = (a.x - b.x) * s + (a.z - b.z) * c, turn = near(this.yaw, this.wish.yaw) - this.yaw, f = Math.abs(turn) > 0.5 ? (turn > 0 ? 0 : 1) : d < 0 ? 0 : 1; this.rests = false; this.phase = this.g.duty - 0.06 - (f ? 0.5 : 0); this.phase -= Math.floor(this.phase); this.rate = 0.35 / this.g.T;
  }
  private tread(f: 0 | 1, dt: number) {
    const o = this.feet[f], p = this.p(f);
    if (o.down) { const q = p > 0.93 ? p - 1 : p, behind = -(Math.sin(this.yaw) * (o.x - this.x) + Math.cos(this.yaw) * (o.z - this.z)), most = Math.max(q, 0.12, q + (this.rate * (0.53 - GB * Math.max(0, this.grade) - behind)) / Math.max(0.35, this.v)); o.duty += (Math.min(this.g.duty, most) - o.duty) * (1 - Math.exp(-dt * 30)); }
    const g = this.own(f);
    if (o.down) {
      if (p >= g.duty && p < 0.97 && o.was < g.duty + 0.2) {
        // it leaves the ground, as it was going
        const [ax, ay, at] = onSlope(standsIn(g, p, this.rate), o.pitch), s = Math.sin(o.yaw), c = Math.cos(o.yaw); o.down = false; o.from = p; o.air = [[o.x + s * ax[0], s * ax[1], s * ax[2]], [o.y + ay[0], ay[1], ay[2]], [o.z + c * ax[0], c * ax[1], c * ax[2]]]; o.tilt = at; o.toes = [-Math.min(0, at[0] - o.pitch / RAD), -at[1], -at[2]]; const [tx] = [this.place(f, (1 - p) / this.rate)]; o.to = tx; o.size = 1;
      }
      o.was = p; return;
    }
    const left = this.lands(f); // (seconds)
    if (left <= dt || p < o.was - 0.5) { Object.assign(o, { x: o.to.x, z: o.to.z, yaw: o.to.yaw, y: o.to.y ?? this.ground(o.to.x, o.to.z), pitch: o.to.pitch ?? 0, down: true, was: 0, tip: undefined, duty: this.g.duty }); return; }
    // where it is needed may still change, less and less
    const to = this.place(f, left), k = 1 - Math.exp(-dt * 14 * soft(0.05, 0.22, left)); (o.to.x += (to.x - o.to.x) * k), (o.to.z += (to.z - o.to.z) * k), (o.to.yaw += (near(o.to.yaw, to.yaw) - o.to.yaw) * k);
    const lies = this.lie(o.to.x, o.to.z, o.to.yaw); (o.to.y = lies.y), (o.to.pitch = lies.pitch); const [ax, ay, at] = onSlope(standsIn(g, 0, 1 / g.T), lies.pitch), s = Math.sin(o.to.yaw), c = Math.cos(o.to.yaw), y = lies.y; o.air[0] = way(o.air[0], [o.to.x + s * ax[0], s * ax[1], s * ax[2]], left, dt); o.air[1] = way(o.air[1], [y + ay[0], ay[1], ay[2]], left, dt); o.air[2] = way(o.air[2], [o.to.z + c * ax[0], c * ax[1], c * ax[2]], left, dt); o.tilt = way(o.tilt, at, left, dt); o.was = p;
  }
  /** How long until a foot in the air comes down. */
  private lands(f: 0 | 1) { return (1 - this.p(f)) / Math.max(0.2, this.rate); }
  /** Both feet against the hips' middle: ahead, right, up, tilt, toes. */
  private against(f: 0 | 1): number[] { const [x, y, z, a, b] = this.foot(f), s = Math.sin(this.yaw), c = Math.cos(this.yaw), dx = x - this.x, dz = z - this.z; return [s * dx + c * dz, c * dx - s * dz, y - this.over(), a, b]; }
  /** How high the hips are (world). */
  private over() { return this.floor + this.wave(this.phase, this.g)[0] + this.lift[0] - this.sunk - this.dip; }
  private look() { this.seen.push([this.against(0), this.against(1), [this.over()]]); if (this.seen.length > 3) this.seen.shift(); }
  /** A leap is planned, if one of the feet can push off now. */
  private leaps(): boolean {
    const g = this.g, S = this.seen, H = this.h; if (S.length < 3 || /* (not while they still sink in from the last one) */ (this.after && (this.lift[1] < 0.1 || this.lift[0] < -0.05))) return false; const s = Math.sin(this.yaw), c = Math.cos(this.yaw), x = [0, 1].map((f) => { const p = this.p(f as 0 | 1); return (p > 0.93 ? p - 1 : p) / g.duty; }), on = ([0, 1] as const).map((f) => { const o = this.feet[f]; return s * (o.x - this.x) + c * (o.z - this.z); }), by = ([0, 1] as const).find((f) => this.feet[f].down && !this.feet[f].tip && x[f] < (this.goal ? 0.95 : 0.6) && pushing(on[f], this.v) > (this.goal ? 0.105 : lerp(0.165, 0.125, clamp((this.v - 3.4) / 1.4))) && (!this.feet[1 - f].down || x[f] < x[1 - f])); /* (nor with the foot still far ahead: one would sink on to it) */ if (by === undefined || on[by] > 0.2 + 0.02 * this.v) return false;
    this.wants = 0; const st = (a: number, b: number, c: number): S3 => [c, (c - a) / (2 * H) + (c - 2 * b + a) / H, clamp((c - 2 * b + a) / (H * H), -40, 40)], foot = (f: 0 | 1) => [0, 1, 2, 3, 4].map((i) => st(S[0][f][i], S[1][f][i], S[2][f][i])) as Foot5, floor = this.floor, o = this.feet[by], dx = o.x - this.x, dz = o.z - this.z, p = this.p(by), e = 2e-3, q = (d: number) => tilts(this.own(by), (p > 0.93 ? p - 1 : p + d) / this.own(by).duty), [t0, t1] = [q(-e), q(e)], [h, b] = q(0), run = soft(1.2, 3.2, this.v), land = gait(Math.max(1.6, this.v), 1);
    // where it goes: so strongly as they are told, or as it takes to come down where they are told, with a little more or less speed out of the push
    const v0 = this.v + (0.85 * this.a) / (2 * this.kv), side = by ? 1 : -1, make = (up: number, more: number, rise: number, pitch: number) => new Leap({ by, hips: st(S[0][2][0], S[1][2][0], S[2][2][0]).map((v, i) => (i ? v : v - floor)) as S3, feet: [foot(0), foot(1)], stands: [s * dx + c * dz, c * dx - s * dz], base: o.y - floor, pitch: o.pitch, tilts: [[h, ((t1[0] - t0[0]) / (2 * e)) * this.rate, 0], [b, ((t1[1] - t0[1]) / (2 * e)) * this.rate, 0]], v: v0, more, run, up, rise, lies: pitch, g: this.pull });
    let l: Leap, aside = 0; const q0 = this.goal; this.goal = undefined;
    if (q0) {
      // (how far the hips have to go till they are as far behind the place as a foot comes down ahead)
      const lies = this.lie(q0.x, q0.z, this.yaw), far = s * (q0.x - this.x) + c * (q0.z - this.z), rise = q0.y - floor, need = (k: Leap) => far - k.ahead - v0 * k.long, gain = (k: Leap) => k.fly + 0.5 * k.push; aside = c * (q0.x - this.x) - s * (q0.z - this.z) - side * 0.05;
      const up0 = over(upward(this.much, this.pull), rise, this.pull); let up = up0, more = 0; l = make(up, 0, rise, lies.pitch); for (let i = 0; i < 14; i++) { more = clamp(need(l) / gain(l), -0.45 * v0, 1.5); const left = need(l) - more * gain(l); up = clamp(up + (left > 0.02 ? left * 3 : more < 0.3 && left < 0 ? left * 3 : more > 1.2 ? 0.1 : 0), upward(-0.1, this.pull), 1.25 * up0); l = make(up, more, rise, lies.pitch); } more = need(l) / gain(l); l = make(up, more, rise, lies.pitch);
    } else { /* (they throw themselves ahead as well as up) */ const m = this.much, on = (0.25 + 0.55 * m) * soft(0.8, 2.4, this.v); l = make(upward(m, this.pull), on, 0, 0); /* (on to the ground as it is there) */ for (let i = 0; i < 3; i++) { const d = v0 * l.long + on * (l.fly + 0.5 * l.push) + l.ahead, q = this.lie(this.x + s * d, this.z + c * d, this.yaw); l = make(upward(m, this.pull), on, clamp(q.y - floor, -1.2, 0.5), q.pitch); } }
    const to = Math.floor(this.phase + (by ? 0 : 0.5) + 1e-9) + (by ? 1 : 0.5); let end = to; while (end < this.phase + 0.03) end++; while (end - this.phase > 1) end--; this.act = { l, t0: this.t, yaw: this.yaw, clock: [[this.phase, this.rate, 0], [end, 1 / land.T, 0]], y: floor, aside, more: l.p.more, went: [0, 0] }; this.swung = { push: l.push, long: l.long, much: l.much, t0: this.t, by }; return true;
  }
  /** In the midst of a leap, till the other foot is down. */
  private flown() {
    const a = this.act!, t = this.t - a.t0, L = a.l.long; { const S = Math.sin(this.yaw), C = Math.cos(this.yaw), d = a.aside * soft(0, L, t), v = a.more * soft(0, a.l.push, t); this.x += C * (d - a.went[0]); this.z -= S * (d - a.went[0]); this.v += v - a.went[1]; a.went = [d, v]; } this.feet[a.l.p.by].down = t < a.l.push; this.feet[1 - a.l.p.by].down = false; [this.phase, this.rate] = way(a.clock[0], a.clock[1], L, Math.min(t, L)); const y = a.l.hips(Math.min(t, L)); this.lift = [a.y + y[0] - this.floor - this.wave(this.phase, this.g)[0] + this.sunk + this.dip, y[1], y[2]]; if (t < L) return;
    // down: that foot stands where it is, the other goes on as it was going
    const by = a.l.p.by, on = (1 - by) as 0 | 1, s = Math.sin(this.yaw), c = Math.cos(this.yaw), o = this.feet[on], q = this.feet[by], [r] = rolled(0, -a.l.tip), d = a.l.footIn(on, L), k = a.l.footIn(by, L), [w, vw] = this.wave(this.phase, this.g), hy = y[0] + a.y;
    o.yaw = this.yaw + (on ? -1 : 1) * 0.07; o.x = this.x + s * (d[0][0] - r) + c * d[1][0]; o.z = this.z + c * (d[0][0] - r) - s * d[1][0]; { const l = this.lie(o.x, o.z, o.yaw); (o.y = l.y), (o.pitch = l.pitch); } this.floor = o.y; this.floorV = 0; o.down = true; o.was = 0; o.duty = this.g.duty; o.tip = { much: a.l.tip, t0: this.t };
    q.down = false; q.tip = undefined; q.from = this.p(by) - 1e-6; q.was = q.from; q.size = 0.12; q.yaw = this.yaw; q.air = [[this.x + s * k[0][0] + c * k[1][0], s * (k[0][1] + this.v) + c * k[1][1], s * k[0][2]], [hy + k[2][0], y[1] + k[2][1], y[2] + k[2][2]], [this.z + c * k[0][0] - s * k[1][0], c * (k[0][1] + this.v) - s * k[1][1], c * k[0][2]]]; q.tilt = k[3]; q.toes = [k[4][0] - k[3][0], k[4][1] - k[3][1], 0]; q.to = this.place(by, this.lands(by));
    this.struck?.(o.x, o.y, o.z, a.l.much); this.after = { t0: this.t, j: [hy - this.floor - w + this.sunk + this.dip, y[1] - vw * this.rate, 0], deep: 0, T1: 0, T: 0, much: a.l.much }; { const o = this.after, m = o.much; o.deep = 0.13 + 0.15 * m; o.T1 = clamp((1.8 * (o.j[0] + o.deep)) / Math.max(0.6, -o.j[1]), 0.12, 0.27); /* (who is in a hurry is up sooner) */ o.T = o.T1 + (0.62 + 0.45 * m) * lerp(1, 0.6, soft(2.4, 3.6, this.wish.v)); /* (the foot is ahead of them and takes speed out at once) */ this.a -= (2 + 5 * m) * soft(0.8, 2.6, this.v); } this.lift = [this.after.j[0], y[1], 0]; this.act = undefined; this.seen = [];
  }
  /** How high the hips are at a moment of the stride, and how fast that changes with it. */
  private wave(ph: number, g: Gait): [number, number] { const w = 4 * Math.PI, [a, b, c, d] = g.bob, C = Math.cos(w * ph), S = Math.sin(w * ph), C2 = C * C - S * S, S2 = 2 * S * C; return [g.hips + a * C + b * S + c * C2 + d * S2, w * (b * C - a * S + 2 * (d * C2 - c * S2))]; }
  /** How high the hips are as they stand. */
  private high() { return lerp(this.wave(this.phase, this.g)[0], 0.926, soft(0, 1, this.still)); }
  /** In the midst of a jump from a stand. */
  private hop() {
    const { h, t0 } = this.jump!, t = this.t - t0, flies = h.part(t) === 1, [y, v, a] = h.hips(t); for (const o of this.feet) o.down = !flies;
    if (t >= h.long) (this.jump = undefined), (this.lift = [0, 0, 0]); else this.lift = [y - this.high() + this.sunk + this.dip, v, a];
  }
  /** The hips, `d` seconds from now if all goes on as it does. */
  private core(d: number) {
    const g = this.g, k = 1 - this.still, ph = this.phase + this.rate * d * (this.rests ? 0 : 1), yaw = this.yaw + this.w * d, sh = Math.sin(yaw), ch = Math.cos(yaw), W = g.waves, deg = 180 / Math.PI, breath = Math.sin(this.t * 1.55), shift = Math.sin(this.t * 0.52 + this.seed), hop = this.hopped(), carry = this.swung && carries(this.swung, this.t + d - this.swung.t0), lean = Math.atan(this.a / G) * deg * 0.75 + hop[0], bank = this.bank * deg;
    // (their wave; and at rest over the middle of the feet, over one more than over the other now and then)
    const [wy] = this.wave(ph, g), [a, b] = this.feet, X = this.x + sh * this.v * d, Z = this.z + ch * this.v * d, rest = soft(0, 1, this.still), mx = (a.x + b.x) / 2 - X, mz = (a.z + b.z) / 2 - Z, ax = g.surge * k * Math.cos(4 * Math.PI * (ph - 0.12)), sz = g.sway * k * Math.sin(2 * Math.PI * (ph - 0.09)) + 0.022 * rest * shift, hx = X + sh * ax + ch * sz + mx * rest, hz = Z + ch * ax - sh * sz + mz * rest, hy = this.floor + this.floorV * d + lerp(wy, 0.926 + 0.0015 * breath, rest) + this.lift[0] + this.lift[1] * d - this.dip - this.sunk - 0.86 * (1 - Math.cos(this.bank));
    return { k, ph, sh, ch, rest, hx, hy, hz, lean: lean + (carry?.lean ?? 0), carry, bank, breath, shift, hop, pelvis: turned(wave(W[0], ph) * k, wave(W[2], ph) * k + lean * 0.35 - 2 * rest, wave(W[1], ph) * k + bank - 2.2 * rest * shift) };
  }
  /** The hips come down where a standing leg would not reach, and begin to a little before. */
  private sinks(dt: number) {
    let need = 0; if (!this.act && !this.jump) for (const d of [0, 0.045, 0.09, 0.13]) { const o = this.core(d); for (const f of [0, 1] as const) { const q = this.feet[f], p0 = this.p(f), /* (also one that is just about to land) */ comes = !q.down && p0 + this.rate * d > 1, p = (p0 > 0.93 ? p0 - 1 : p0) + (this.rests ? 0 : this.rate * d); if ((!q.down && !comes) || p > this.own(f).duty) continue; const w = comes ? q.to : q, pitch = (comes ? q.to.pitch : q.pitch) ?? 0, [x0, y0] = stands(comes ? this.g : this.own(f), p), x = x0 * Math.cos(pitch) - y0 * Math.sin(pitch), y = x0 * Math.sin(pitch) + y0 * Math.cos(pitch) + (comes ? (q.to.y ?? q.y) - q.y : 0), ax = w.x + Math.sin(w.yaw) * x, az = w.z + Math.cos(w.yaw) * x, j = by(o.pelvis, [0, 0, f ? -BODY.hip : BODY.hip]), hx = o.hx + o.sh * j[0] + o.ch * j[2], hz = o.hz + o.ch * j[0] - o.sh * j[2], far = (ax - hx) ** 2 + (az - hz) ** 2, L = (LEG * lerp(0.9982, 0.985, clamp(this.runs))) ** 2, most = q.y + y + Math.sqrt(Math.max(0.09, L - far)); need = Math.max(need, o.hy + this.dip + j[1] - most); } }
    const k = 26; this.dipV += (k * k * (need - this.dip) - 2 * k * this.dipV) * dt; this.dip += this.dipV * dt;
  }
  /** What a jump from a stand adds: how far the trunk leans, the arms swing, the elbows bend (degrees). */
  private hopped(): [number, number, number] {
    const j = this.jump, g = this.low, r = lerp(0.62, 1, clamp(this.still)); if (!j) return [27 * r * g, -42 * r * g, 6 * g]; const z = j.h.ready, m = j.h.much, T = j.h.down + j.h.rise, F = j.h.fly, t = this.t - j.t0, K = (L: [number, number, number][]) => { const k = L.map(([x, y, v]) => ({ t: x, s: [y, v, 0] as S3 })); return along(k, Math.min(t, k[k.length - 1].t))[0]; };
    const D = j.h.down, E = T + F + j.h.settle; return [K([[0, 27 * z, 0], [D, 23 + 10 * m, 0], [T, 3, -30], [T + 0.5 * F, 5, 10], [T + F + 0.13, 15 + 10 * m, 0], [E, 0, 0]]), K([[0, -42 * z, 0], [D - 0.01, -34 - 20 * m, 0], [T - 0.04, 50 + 50 * m, 200 + 150 * m], [T + 0.45 * F, 62 + 62 * m, -60], [T + F, 26 + 10 * m, -190], [T + F + 0.24, -14, 0], [E, 0, 0]]), K([[0, 6 * z, 0], [D - 0.01, 6, 60], [T, 42, 0], [T + F, 26, -40], [E, 0, 0]])];
  }
  /** Everything as it is now. */
  pose(): Pose {
    const g = this.g, { k, ph, sh, ch, rest, hx, hy, hz, pelvis, lean, bank, breath, shift, hop, carry } = this.core(0), W = g.waves, run = clamp(this.runs), deg = 180 / Math.PI;
    const M = this.manner, sag = clamp(this.sag, -1.2, 2.6), chest = turned(wave(W[3], ph) * k * M.twist + this.w * 4, wave(W[5], ph) * lerp(0.2, 1, k) + lean + M.lean + 4.5 * sag + 0.3 * breath * rest, wave(W[4], ph) * k + bank), waist = turned((wave(W[0], ph) + wave(W[3], ph)) * 0.5 * k, (wave(W[2], ph) + wave(W[5], ph)) * 0.5 * k + lean * 0.7, (wave(W[1], ph) + wave(W[4], ph)) * 0.5 * k + bank * 0.9 - 1 * rest * shift), head = turned(clamp(this.w * 9, -28, 28), 3 + lean * 0.3 + 9 * sag + 0.3 * breath, bank * 0.35);
    const P: V3 = [0, BODY.stand, 0], at: V3 = [hx, hy - BODY.stand, hz], wp = add(P, by(pelvis, [0, BODY.waist, 0])), cp = add(wp, by(waist, [0, BODY.chest - BODY.waist, 0])), np = add(cp, by(chest, [0, BODY.neck - BODY.chest, 0])), J = (p: V3, r: M3): Joint => ({ p, r });
    this.asked = this.reached = 0; const o = { at, yaw: this.yaw, pelvis: J(P, pelvis), waist: J(wp, waist), chest: J(cp, chest), head: J(np, head), pack: J(cp, chest), thigh: [], shin: [], foot: [], toe: [], upper: [], fore: [], told: { thigh: [0, 0], knee: [0, 0], tilt: [0, 0] } } as unknown as Pose & Record<"thigh" | "shin" | "foot" | "toe" | "upper" | "fore", Joint[]>;
    for (const f of [0, 1] as const) {
      const [wx, wyy, wz, tilt, toe, yaw] = this.foot(f), dx = wx - hx, dz = wz - hz, q: V3 = [sh * dx + ch * dz, wyy - at[1], ch * dx - sh * dz], hip = add(P, by(pelvis, [0, 0, f ? -BODY.hip : BODY.hip])), e = sub(q, hip), far = Math.hypot(...e), l = ((this.reached = Math.max(this.reached, far / LEG)), this.feet[f].down && (this.asked = Math.max(this.asked, far / LEG)), reach(far, this.free(f))), n = unit(e), w0 = near(this.yaw, yaw) - this.yaw, w = 1.2 * Math.tanh(w0 / 1.2), fwd: V3 = [Math.cos(0.7 * w), 0, Math.sin(0.7 * w) + (f ? -0.03 : 0.03)], pole = unit(sub(fwd, mul(n, dot(fwd, n)))), c = clamp((BODY.thigh ** 2 + l * l - BODY.shin ** 2) / (2 * BODY.thigh * l), -1, 1), td = add(mul(n, c), mul(pole, Math.sqrt(1 - c * c))), knee = add(hip, mul(td, BODY.thigh)), ank = add(hip, mul(n, l)), sd = unit(sub(ank, knee)), fr = pitched(tilt, w0), tr = pitched(toe, w0), /* (the knee turns about one axis; a front held toward where the foot points would flip over as a bone comes to lie that way) */ side = cross(pole, mul(n, -1)), hung = (d: V3): M3 => { const y = mul(d, -1); return [cross(y, side), y, side]; };
      o.thigh.push(J(hip, hung(td))), o.shin.push(J(knee, hung(sd))), o.foot.push(J(ank, fr)), o.toe.push(J(add(ank, by(fr, [BODY.ball, -0.069, 0])), tr)); o.told.knee[f] = Math.acos(clamp(dot(td, sd), -1, 1)) * deg; o.told.thigh[f] = Math.atan2(td[0], -td[1]) * deg; o.told.tilt[f] = tilt;
      // the arm swings with the other leg, and is loose at the elbow
      const s = f ? -1 : 1, pa = this.p(f); let up = lerp(-4 + 1.2 * breath * 0.5, W[6][0] + (wave(W[6], pa) - W[6][0]) * M.arms, k) - (lean - hop[0] - (carry?.lean ?? 0)) * 0.6 + hop[1] + (f ? 0.04 : 0) * hop[1], bend = lerp(17, wave(W[7], pa), k) + hop[2], out = lerp(7, clamp(wave(W[8], pa), 1, 30) * lerp(0.62, 0.7, run), k) + 1 + 0.12 * Math.max(0, hop[1]);
      if (carry) { const [u, b, a] = carry.arms[f === this.swung!.by ? 0 : 1], q = carry.free; (up = lerp(up, u, q)), (bend = lerp(bend, b, q)), (out = lerp(out, a, q)); }
      up -= 6 * sag; bend = Math.max(6, bend - 11 * sag); const ud = unit([Math.sin(up * RAD), -Math.cos(up * RAD) * Math.cos(out * RAD), s * Math.sin(out * RAD)]), sp = add(cp, by(chest, [BODY.shoulder[0], BODY.shoulder[1] - BODY.chest, s * BODY.shoulder[2]])), U = bone(ud, unit([1, 0, -s * lerp(0.25, 0.42, run)])), fd = unit(add(mul(ud, Math.cos(bend * RAD)), mul(U[0], Math.sin(bend * RAD)))), R = (d: V3) => unit(by(chest, d));
      const uw = bone(R(ud), by(chest, U[0])), /* (its front turns with the elbow: held against the upper arm's it would flip over at a right angle) */ fw = bone(R(fd), by(chest, sub(mul(U[0], Math.cos(bend * RAD)), mul(ud, Math.sin(bend * RAD))))); o.upper.push(J(sp, uw)), o.fore.push(J(add(sp, by(uw, [0, -BODY.upper, 0])), fw));
    }
    return o;
  }
  /** How free a foot is to be where it likes: not as it leaves the ground, and not as it comes down. */
  private free(f: 0 | 1): number { if (this.act || this.jump) return 0; const o = this.feet[f], p = this.p(f); if (o.down) return 0; const T = Math.max(0.2, 1 / Math.max(0.3, this.rate)); return soft(0, 0.09, (p - o.from) * T) * (1 - soft(-0.1, -0.015, (p - 1) * T)); }
  /** Where a foot is: ankle (world), its tilt, the toes', and where it points. */
  private foot(f: 0 | 1): [number, number, number, number, number, number] {
    const o = this.feet[f], g = this.own(f), p = this.p(f), s = Math.sin(o.yaw), c = Math.cos(o.yaw);
    if (this.act) {
      const a = this.act, q = this.t - a.t0, own = f === a.l.p.by, [on, side, up, t, e] = a.l.foot(f, Math.min(a.l.long, q)), S = Math.sin(this.yaw), C = Math.cos(this.yaw), w = near(o.yaw, this.yaw + (f ? -1 : 1) * 0.07), turns = lerp(o.yaw, w, own ? soft(a.l.push, a.l.long, q) : soft(0, 0.6 * a.l.long, q)); let fx = this.x + S * on + C * side, fz = this.z + C * on - S * side;
      // (the foot that pushes stands where it stands, whatever the body does; and lets go of that place as it leaves)
      if (own) { const x = rolled(Math.max(0, t), Math.min(0, t))[0], k = q < a.l.push ? 1 : 0; if (k) a.off = [o.x + s * x - fx, o.z + c * x - fz]; const h = 1 - soft(a.l.push, a.l.push + 0.2, q); fx += (a.off?.[0] ?? 0) * h; fz += (a.off?.[1] ?? 0) * h; }
      const free = own ? soft(a.l.push, a.l.push + 0.12, q) : soft(0, 0.05, q) * (1 - soft(a.l.long - 0.16, a.l.long - 0.03, q)); return [fx, free > 0 ? above(this.over() + up, a.y + a.l.p.rise * soft(a.l.push, a.l.long, q) + clears(t, e) + 0.008, free) : this.over() + up, fz, t, e, turns];
    }
    if (this.jump) { const [on, , up, t, e] = this.jump.h.foot(this.t - this.jump.t0); const P = o.pitch / RAD; return [o.x + s * on - s * BODY.ankle * Math.sin(o.pitch), this.over() + up + o.y - this.floor, o.z + c * on - c * BODY.ankle * Math.sin(o.pitch), t + P, e + P, o.yaw]; }
    if (o.down) { const [h0, b0] = tilts(g, (p > 0.93 ? p - 1 : p) / g.duty), h = o.tip ? 0 : h0, b = b0 - (o.tip ? o.tip.much * settles((this.t - o.tip.t0) / SETTLES) : 0), [x0, y0] = rolled(h, b), t = h + b, P = o.pitch / RAD, C = Math.cos(o.pitch), Z = Math.sin(o.pitch), x = x0 * C - (BODY.ankle + y0) * Z, y = x0 * Z + (BODY.ankle + y0) * C; return [o.x + s * x, o.y + y, o.z + c * x, t + P, Math.max(0, t) * 1.12 + P, o.yaw]; }
    const u = clamp((p - o.from) / (1 - o.from)), far = o.size * bump(u, g.air, 0), up = o.size * bump(u, g.air, 1), t = o.tilt[0] + o.size * bump(u, g.air, 2), yaw = lerp(o.yaw, o.to.yaw, soft(0, 0.75, u)), sy = Math.sin(yaw), cy = Math.cos(yaw), side = (f ? -1 : 1) * 0.016 * 64 * (u * (1 - u)) ** 3, toes = toesUp(u, o.toes[0], (o.toes[1] * (1 - o.from)) / Math.max(0.1, this.rate), g.strike);
    const fx = o.air[0][0] + sy * far + cy * side, fz = o.air[2][0] + cy * far - sy * side, free = soft(0, 0.18, u) * (1 - soft(0.8, 0.98, u));
    return [fx, above(o.air[1][0] + up, this.ground(fx, fz) + clears(t, t + toes) + 0.004, free), o.air[2][0] + cy * far - sy * side, t, t + toes, yaw];
  }
}
/** A leg that is asked to reach farther than it is long comes softly to its length: a foot that is `free` gives way long before (or the knee would snap straight), one that stands does not. */
function reach(l: number, free: number): number { const to = (a: number, m: number) => (l < a ? Math.max(0.2, l) : a + (m - a) * (1 - Math.exp((a - l) / (m - a)))), hard = to(LEG * 0.9975, LEG * 0.9997); return free > 0 ? lerp(hard, to(LEG * 0.945, LEG * 0.99), free) : hard; }
/** What a standing foot does, on ground that lies so. */
const onSlope = ([x, y, t]: [S3, S3, S3], pitch: number): [S3, S3, S3] => { const c = Math.cos(pitch), s = Math.sin(pitch); return [[0, 1, 2].map((i) => x[i] * c - y[i] * s) as S3, [0, 1, 2].map((i) => x[i] * s + y[i] * c) as S3, [t[0] + pitch / RAD, t[1], t[2]]]; };
const near = (a: number, b: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));
