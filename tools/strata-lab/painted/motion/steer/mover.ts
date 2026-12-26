// Somebody who is steered: how fast, where to, and "jump". They walk, run, leap, turn, set off and stop, and whatever is asked of them, whenever, no joint has a corner in its way.
// One stride goes round and round; a gait (gaits.ts) says what it looks like at the speed one has. A foot that stands is held to its place on the ground and rolls over heel and ball, by geometry: it cannot slide or sink. A foot in the air is on the smoothest way to where it will be needed, thought anew all the time.
// The hips go on their own wave; legs reach from the hips to the feet. (Until 2026-12-26 recorded steps were laid end to end, and one saw the seams: "their joints seem to jump and not move smoothly at all".)
// World: x east, y up, z north; a heading of 0 looks north and grows toward east. Metres of a body 1.75 m tall. In the body's own frame: x ahead, y up, z to the right.
import { BODY, type Joint, type Pose, type V3 } from "../stride";
import { type Gait, RAD, type S3, bump, clamp, fades, gait, lerp, rolled, soft, standsIn, tilts, toesUp, wave, way } from "./gaits";
type M3 = [V3, V3, V3];
const G = 9.81, LEG = BODY.thigh + BODY.shin, add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a: V3): V3 => mul(a, 1 / (Math.hypot(...a) || 1)), cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const by = (r: M3, v: V3): V3 => [0, 1, 2].map((i) => r[0][i] * v[0] + r[1][i] * v[1] + r[2][i] * v[2]) as V3;
/** Where x, y and z go for a part that is turned to the right, leans ahead and tips to the right (degrees). */
const turned = (yaw: number, lean: number, roll: number): M3 => { const y = unit([Math.sin(lean * RAD), 1, Math.sin(roll * RAD)]), f: V3 = [Math.cos(yaw * RAD), 0, Math.sin(yaw * RAD)], x = unit(sub(f, mul(y, dot(f, y)))); return [x, y, cross(x, y)]; };
/** A bone that points along `d`, its x toward `f`. */
const bone = (d: V3, f: V3): M3 => { const y = mul(d, -1), x = unit(sub(f, mul(y, dot(f, y)))); return [x, y, cross(x, y)]; };
const pitched = (tilt: number, yaw: number): M3 => { const c = Math.cos(tilt * RAD), s = Math.sin(tilt * RAD), a = Math.cos(yaw), b = Math.sin(yaw); return [[c * a, s, c * b], [-s * a, c, -s * b], [-b, 0, a]]; };
/** 0 to 1, slowly at first and then faster and faster. */
const soft3 = (x: number) => { const t = clamp(x); return t * t * t * (4 - 3 * t); };
interface Foot {
  /** Its place on the ground: where the ankle is over while it stands flat, how high the ground is, which way it points. */ x: number; z: number; y: number; yaw: number;
  down: boolean;
  /** In the air: along east, up and north, and its tilt; and from which moment of its stride. */ air: [S3, S3, S3]; tilt: S3; from: number; to: { x: number; z: number; yaw: number }; was: number;
  /** The toes against the foot as it left the ground (degrees, and how fast). */ toes: S3;
  /** How the body flew away from it as it left. */ left?: { t: number; j: S3 };
}
/** What is asked: how fast (m/s) and which way (a heading). */
export interface Wish { v: number; yaw: number }
export class Mover {
  t = 0; x = 0; z = 0; yaw = 0; v = 0; a = 0; w = 0; phase = 0; rate = 0;
  /** How much they run, and how fast that changes. */ runs = 0; private runV = 0;
  /** They stand, both feet on the ground. */ rests = true; private since = 0;
  feet: [Foot, Foot]; g: Gait = gait(0, 0); wish: Wish = { v: 0, yaw: 0 };
  /** How far the hips are over where the gait has them, as somebody leaps and lands. */ private jump?: { kind: "push" | "fly" | "land"; both: boolean; foot: 0 | 1; t0: number; y: S3; ends: number; v: number; j: S3; /** From a stand: how both feet tilt. */ tip?: number };
  /** For whoever tries things: walk (0) or run (1) at any speed; and the farthest a leg was asked to reach in the last picture (1: its whole length). */ force?: 0 | 1; asked = 0;
  private wants = 0; private lift: S3 = [0, 0, 0]; private bank = 0; private bankV = 0; private crouch = 0; private armUp: S3 = [0, 0, 0]; private still = 1; private stillV = 0;
  constructor(readonly ground: (x: number, z: number) => number = () => 0, private seed = 1) { this.feet = [0, 1].map((f) => ({ x: 0, z: 0, y: 0, yaw: 0, down: true, air: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], tilt: [0, 0, 0], from: 0, to: { x: 0, z: 0, yaw: 0 }, was: 0, toes: [0, 0, 0] })) as unknown as [Foot, Foot]; this.put(0, 0, 0); }
  put(x: number, z: number, yaw: number) { (this.x = x), (this.z = z), (this.yaw = yaw), (this.wish = { v: 0, yaw }), (this.v = this.a = this.w = 0), (this.rests = true), (this.jump = undefined), (this.lift = [0, 0, 0]); this.feet.forEach((o, f) => { const [px, pz] = this.beside(f as 0 | 1, x, z, yaw, 0.062, f ? 0.02 : -0.02); Object.assign(o, { x: px, z: pz, y: this.ground(px, pz), yaw: yaw + (f ? -0.12 : 0.12), down: true }); }); }
  /** Leap as soon as it can be done well. */
  leap() { this.wants = this.t + 0.7; }
  private beside(f: 0 | 1, x: number, z: number, yaw: number, wide: number, on = 0): [number, number] { const s = Math.sin(yaw), c = Math.cos(yaw), k = f ? -wide : wide; return [x + s * on + c * k, z + c * on - s * k]; }
  private p(f: 0 | 1) { const p = this.phase + (f ? 0.5 : 0); return p - Math.floor(p); }
  // How speed and heading come to what is asked: without a corner, and so that one can tell where one will be
  private get kv() { return this.wish.v > this.v ? 3.4 : 4.2; }
  private soon(t: number): { x: number; z: number; yaw: number; v: number } {
    const k = this.kv, c0 = this.v - this.wish.v, c1 = this.a + k * c0, e = Math.exp(-k * t), far = this.wish.v * t + (c0 * (1 - e)) / k + (c1 * (1 - e * (1 + k * t))) / (k * k), v = this.wish.v + (c0 + c1 * t) * e, K = 5.5, d = near(this.yaw, this.wish.yaw) - this.yaw, h0 = -d, h1 = this.w + K * h0, y = (s: number) => this.yaw + d + (h0 + h1 * s) * Math.exp(-K * s), a = y(0.5 * t);
    // (round a bend: Simpson's rule over the ways it points)
    const [y0, y1] = [this.yaw, y(t)]; return { x: this.x + (far * (Math.sin(y0) + 4 * Math.sin(a) + Math.sin(y1))) / 6, z: this.z + (far * (Math.cos(y0) + 4 * Math.cos(a) + Math.cos(y1))) / 6, yaw: y1, v };
  }
  /** Where a foot has to come down in `t` seconds: where the body will be in the midst of its stance. */
  private place(f: 0 | 1, t: number) { const g = this.g, q0 = this.soon(t), q = this.soon(t + g.before * g.duty * g.T), dx = q.x - q0.x, dz = q.z - q0.z, far = Math.hypot(dx, dz), /* (no farther ahead of the hips than a leg reaches) */ most = lerp(0.35, 0.4, clamp(this.runs)), k = far > 1e-6 ? (far < 0.8 * most ? 1 : (most * (1 - 0.2 * Math.exp((0.8 * most - far) / (0.2 * most)))) / far) : 1, slow = 1 - soft(0.1, 0.9, q.v), wide = lerp(g.wide, 0.07, slow), [x, z] = this.beside(f, q0.x + dx * k, q0.z + dz * k, q.yaw, wide, 0); return { x, z, yaw: q.yaw + (f ? -1 : 1) * lerp(0.07, 0.13, slow) }; }
  step(dt: number, wish: Wish) {
    const H = 1 / 240; let n = Math.max(1, Math.round(dt / H)); const h = dt / n; for (; n > 0; n--) this.small(h, wish);
  }
  private small(dt: number, wish: Wish) {
    this.wish = wish; this.t += dt; const j = this.jump, flies = j?.kind === "fly";
    // speed, heading (in the air both stay as they are, nearly)
    { const k = this.kv, d = flies ? 0.25 : 1, b = d * k * k * (wish.v - this.v) - 2 * k * this.a; this.a += b * dt; this.v += this.a * dt; if (this.v < 0) (this.v = 0), (this.a = Math.max(0, this.a)); const K = 5.5, e = near(this.yaw, wish.yaw) - this.yaw; this.w += (d * K * K * e - 2 * K * this.w) * dt; this.w = clamp(this.w, -5, 5); this.yaw += this.w * dt; this.x += Math.sin(this.yaw) * this.v * dt; this.z += Math.cos(this.yaw) * this.v * dt; }
    { const to = this.force ?? ((this.runs > 0.5 ? this.v > 1.85 : this.v > 2.05) || (wish.v > 2.4 && this.v > 1.6) ? 1 : 0), k = 9; this.runV += (k * k * (to - this.runs) - 2 * k * this.runV) * dt; this.runs = this.runs + this.runV * dt; }
    { const to = clamp((this.w * this.v) / G, -0.35, 0.35) * 0.75, k = 7; this.bankV += (k * k * (to - this.bank) - 2 * k * this.bankV) * dt; this.bank += this.bankV * dt; }
    { const to = this.rests ? 1 : 0, k = this.rests ? 5 : 8; this.stillV += (k * k * (to - this.still) - 2 * k * this.stillV) * dt; this.still += this.stillV * dt; }
    const G0 = gait(this.v, clamp(this.runs)), up = 1 - clamp(this.still), g = (this.g = { ...G0, strike: G0.strike * up, off: G0.off * up }), turns = Math.abs(near(this.yaw, wish.yaw) - this.yaw);
    if (this.rests) {
      if (this.jump || this.wants > this.t) { if (!this.jump) this.squat(); this.hop(dt); return; }
      else if (wish.v > 0.05 || turns > 0.6) this.sets(); else return;
    }
    // the stride goes on
    if (!this.jump || this.jump.kind === "land") { const r = 1 / g.T; this.rate += (r - this.rate) * (1 - Math.exp(-dt * 16)); }
    this.leaps(dt); const was = this.phase; this.phase += this.rate * dt; void was;
    for (const f of [0, 1] as const) this.tread(f, dt);
    this.rise(dt);
    // and they come to a stand once both feet stand where one stands
    if (wish.v < 0.05 && this.v < 0.22 && !this.jump && this.feet[0].down && this.feet[1].down) { const [a, b] = this.feet, s = Math.sin(this.yaw), c = Math.cos(this.yaw), apart = Math.abs((a.x - b.x) * s + (a.z - b.z) * c), out = (a.x - b.x) * c - (a.z - b.z) * s, twist = Math.abs(near(this.yaw, a.yaw) - this.yaw) + Math.abs(near(this.yaw, b.yaw) - this.yaw); if (apart < 0.17 && out > 0.08 && twist < 0.7 && turns < 0.5) (this.rests = true), (this.since = this.t); }
  }
  /** They set off: with the foot that is behind, or that is on the side they turn to. */
  private sets() {
    const [a, b] = this.feet, s = Math.sin(this.yaw), c = Math.cos(this.yaw), d = (a.x - b.x) * s + (a.z - b.z) * c, turn = near(this.yaw, this.wish.yaw) - this.yaw, f = Math.abs(turn) > 0.5 ? (turn > 0 ? 0 : 1) : d < 0 ? 0 : 1; this.rests = false; this.phase = this.g.duty - 0.06 - (f ? 0.5 : 0); this.phase -= Math.floor(this.phase); this.rate = 0.35 / this.g.T;
  }
  private tread(f: 0 | 1, dt: number) {
    const o = this.feet[f], g = this.g, p = this.p(f);
    if (o.down) {
      if (p >= g.duty && p < 0.97 && o.was < g.duty + 0.2) {
        // it leaves the ground, as it was going
        const [ax, ay, at] = standsIn(g, p, this.rate), s = Math.sin(o.yaw), c = Math.cos(o.yaw); o.down = false; o.from = p; o.air = [[o.x + s * ax[0], s * ax[1], s * ax[2]], [o.y + ay[0], ay[1], ay[2]], [o.z + c * ax[0], c * ax[1], c * ax[2]]]; o.tilt = at; o.toes = [-Math.min(0, at[0]), -at[1], -at[2]]; const [tx] = [this.place(f, (1 - p) / this.rate)]; o.to = tx; o.left = this.jump ? { t: this.t, j: [...this.lift] } : undefined;
      }
      o.was = p; return;
    }
    const left = this.lands(f); // (seconds)
    if (left <= dt || p < o.was - 0.5) { Object.assign(o, { x: o.to.x, z: o.to.z, yaw: o.to.yaw, y: this.ground(o.to.x, o.to.z), down: true, was: 0, left: undefined }); return; }
    // where it is needed may still change, less and less
    const to = this.place(f, left), k = 1 - Math.exp(-dt * 14 * soft(0.05, 0.22, left)); (o.to.x += (to.x - o.to.x) * k), (o.to.z += (to.z - o.to.z) * k), (o.to.yaw += (near(o.to.yaw, to.yaw) - o.to.yaw) * k);
    const [ax, ay, at] = standsIn(g, 0, 1 / g.T), s = Math.sin(o.to.yaw), c = Math.cos(o.to.yaw), y = this.ground(o.to.x, o.to.z); o.air[0] = way(o.air[0], [o.to.x + s * ax[0], s * ax[1], s * ax[2]], left, dt); o.air[1] = way(o.air[1], [y + ay[0], ay[1], ay[2]], left, dt); o.air[2] = way(o.air[2], [o.to.z + c * ax[0], c * ax[1], c * ax[2]], left, dt); o.tilt = way(o.tilt, at, left, dt); o.was = p;
  }
  /** How long until a foot in the air comes down. */
  private lands(f: 0 | 1) { const q = 1 - this.p(f), j = this.jump; if (j?.kind === "fly") return j.foot !== f ? Math.max(1e-6, j.ends - this.t) : Math.max(1e-6, j.ends - this.t) + (0.5 / this.g.T) * this.g.T * this.g.T; return q / Math.max(0.2, this.rate); }
  // Leaping out of a stride: the foot that comes down next pushes off, one flies as things fly, the other foot lands, and the stride goes on
  private leaps(dt: number) {
    const g = this.g, j = this.jump;
    if (!j) { if (this.wants > this.t && this.v > 0.7) for (const f of [0, 1] as const) { const x = this.p(f) / g.duty; if (this.feet[f].down && x < 0.3 && !this.jump) { this.wants = 0; const V = lerp(2.1, 2.75, soft(0.8, 3, this.v)), [y, vy] = this.wave(this.phase, g); this.jump = { kind: "push", both: false, foot: f, t0: this.t, y: [y + this.lift[0], vy * this.rate + this.lift[1], 0], ends: 0, v: V, j: [0, 0, 0] }; } } return; }
    if (j.both) return;
    const p = this.p(j.foot);
    if (j.kind === "push") {
      // (a longer stance than one of running: it takes a quarter of a second to throw oneself up)
      const to = g.duty / clamp(g.duty * g.T, 0.25, 0.34); this.rate += (to - this.rate) * (1 - Math.exp(-dt * 22)); const left = (g.duty - p) / this.rate, up = LEG * 0.955 + rolled(0, -g.off)[1] + BODY.ankle; j.y = left > dt ? way(j.y, [up, j.v, -G], left, dt) : [up, j.v, -G];
      if (left <= dt) { j.kind = "fly"; j.t0 = this.t; const down = this.wave(g.duty - 0.5 + 0.5 - (j.foot ? 0 : 0), g)[0], y1 = this.wave(j.foot ? 0 : 0.5, g)[0]; void down; j.ends = this.t + (j.v + Math.sqrt(Math.max(0.1, j.v * j.v + 2 * G * (up - y1)))) / G; }
    } else if (j.kind === "fly") {
      const left = j.ends - this.t, other = (1 - j.foot) as 0 | 1, q = 1 - this.p(other), r1 = 0.8 / g.T; j.y = [j.y[0] + j.y[1] * dt - 0.5 * G * dt * dt, j.y[1] - G * dt, -G];
      // (so that the other foot is at the end of its swing as one lands)
      if (left > 2 * dt) { const T = left, acc = (6 * q - 4 * this.rate * T - 2 * r1 * T) / (T * T); this.rate = Math.max(0.03, this.rate + acc * dt); } else { this.phase += Math.max(0, q - 1e-9); const [y, vy] = this.wave(this.phase, g); this.rate = r1; j.kind = "land"; j.t0 = this.t; j.j = [j.y[0] - y, j.y[1] - vy * r1, 0]; }
    } else if (this.t - j.t0 > 0.5) this.jump = undefined;
  }
  /** How far the hips are off their wave. */
  private rise(_dt: number) { const j = this.jump; if (!j) return void (this.lift = [0, 0, 0]); const [y, vy] = this.wave(this.phase, this.g); if (j.kind === "land") { const T = 0.5, u = (this.t - j.t0) / T, e = 1e-3, f = (q: number) => fades(q, j.j[0], j.j[1] * T, j.j[2] * T * T); this.lift = [f(u), (f(u + e) - f(u - e)) / (2 * e * T), 0]; } else this.lift = [j.y[0] - y, j.y[1] - vy * this.rate, j.y[2]]; }
  /** How high the hips are at a moment of the stride, and how fast that changes with it. */
  private wave(ph: number, g: Gait): [number, number] { const w = 4 * Math.PI, [a, b, c, d] = g.bob, C = Math.cos(w * ph), S = Math.sin(w * ph), C2 = C * C - S * S, S2 = 2 * S * C; return [g.hips + a * C + b * S + c * C2 + d * S2, w * (b * C - a * S + 2 * (d * C2 - c * S2))]; }
  // Leaping from a stand: down into the knees, up, and down again on both feet
  private squat() { this.wants = 0; const h = this.high(); this.jump = { kind: "push", both: true, foot: 0, t0: this.t, y: [h, 0, 0], ends: this.t + 0.62, v: 2.75, j: [h, 0, 0] }; }
  /** How high the hips are as they stand. */
  private high() { return lerp(this.wave(this.phase, this.g)[0], 0.926, soft(0, 1, this.still)); }
  private hop(dt: number) {
    const j = this.jump!, u = this.t - j.t0, h = this.high(), DOWN = 0.34, UP = 0.28, low = h - 0.2, off = LEG * 0.975 + rolled(0, -52)[1] + BODY.ankle, LAND = 0.62;
    if (j.kind === "push") {
      // down into the knees, and up again; the heels come off the ground as the legs are nearly straight
      j.y = u < DOWN ? way([j.j[0], 0, 0], [low, 0, 9], DOWN, u) : way([low, 0, 9], [off, j.v, -G], UP, Math.min(UP, u - DOWN)); j.tip = -52 * soft3((u - DOWN - UP * 0.42) / (UP * 0.58));
      if (u >= DOWN + UP) { j.kind = "fly"; j.t0 = this.t; const y1 = LEG * 0.972 + rolled(0, -24)[1] + BODY.ankle; j.ends = this.t + (j.v + Math.sqrt(j.v * j.v + 2 * G * (off - y1))) / G; j.y = [off, j.v, -G]; for (const f of [0, 1] as const) { const o = this.feet[f], [x, y] = rolled(0, -52); o.down = false; o.air = [[o.x + Math.sin(o.yaw) * x, 0, 0], [o.y + BODY.ankle + y, 0, 0], [o.z + Math.cos(o.yaw) * x, 0, 0]]; o.tilt = [-52, 0, 0]; o.toes = [52, 0, 0]; o.left = { t: this.t, j: [off - h, j.v, -G] }; } }
    } else if (j.kind === "fly") {
      const left = j.ends - this.t, T = j.ends - j.t0; j.y = [j.y[0] + j.y[1] * dt - 0.5 * G * dt * dt, j.y[1] - G * dt, -G]; void T;
      if (left <= dt) { j.kind = "land"; j.t0 = this.t; j.j = [j.y[0] - h, j.y[1], 0]; for (const f of [0, 1] as const) { const o = this.feet[f]; o.down = true; o.left = undefined; } }
    } else { const q = u / LAND, f = (s: number) => fades(s, j.j[0], j.j[1] * LAND, 60 * LAND * LAND); j.y = [h + f(q), 0, 0]; j.tip = -24 * (1 - soft(0, 0.13, u)); if (u >= LAND) { this.jump = undefined; this.lift = [0, 0, 0]; return; } }
    this.lift = [j.y[0] - h, j.y[1], j.y[2]];
  }
  /** Everything as it is now. */
  pose(): Pose {
    const g = this.g, k = 1 - this.still, ph = this.phase, sh = Math.sin(this.yaw), ch = Math.cos(this.yaw), W = g.waves, deg = 180 / Math.PI, breath = Math.sin(this.t * 1.55), shift = Math.sin(this.t * 0.52 + this.seed), run = clamp(this.runs), lean = Math.atan(this.a / G) * deg * 0.75, bank = this.bank * deg;
    // the hips: their wave, and at rest over the middle of the feet, from one to the other now and then
    const [wy] = this.wave(ph, g), [a, b] = this.feet, mx = (a.x + b.x) / 2 - this.x, mz = (a.z + b.z) / 2 - this.z, rest = soft(0, 1, this.still), ax = g.surge * k * Math.cos(4 * Math.PI * (ph - 0.12)), sz = g.sway * k * Math.sin(2 * Math.PI * (ph - 0.09)) + 0.022 * rest * shift, hx = this.x + sh * ax + ch * sz + mx * rest, hz = this.z + ch * ax - sh * sz + mz * rest, floor = this.ground(this.x, this.z), hy = floor + lerp(wy, 0.926 + 0.0015 * breath, rest) + this.lift[0];
    const pelvis = turned(wave(W[0], ph) * k, wave(W[2], ph) * k + lean * 0.35 - 2 * rest, wave(W[1], ph) * k + bank * 0.8 - 2.2 * rest * shift), chest = turned(wave(W[3], ph) * k + this.w * 4, wave(W[5], ph) * lerp(0.2, 1, k) + lean + 0.3 * breath * rest, wave(W[4], ph) * k + bank), waist = turned((wave(W[0], ph) + wave(W[3], ph)) * 0.5 * k, (wave(W[2], ph) + wave(W[5], ph)) * 0.5 * k + lean * 0.7, (wave(W[1], ph) + wave(W[4], ph)) * 0.5 * k + bank * 0.9 - 1 * rest * shift), head = turned(clamp(this.w * 9, -28, 28), 3 + lean * 0.3 + 0.3 * breath, bank * 0.35);
    const P: V3 = [0, BODY.stand, 0], at: V3 = [hx, hy - BODY.stand, hz], wp = add(P, by(pelvis, [0, BODY.waist, 0])), cp = add(wp, by(waist, [0, BODY.chest - BODY.waist, 0])), np = add(cp, by(chest, [0, BODY.neck - BODY.chest, 0])), J = (p: V3, r: M3): Joint => ({ p, r });
    this.asked = 0; const o = { at, yaw: this.yaw, pelvis: J(P, pelvis), waist: J(wp, waist), chest: J(cp, chest), head: J(np, head), pack: J(cp, chest), thigh: [], shin: [], foot: [], toe: [], upper: [], fore: [], told: { thigh: [0, 0], knee: [0, 0], tilt: [0, 0] } } as unknown as Pose & Record<"thigh" | "shin" | "foot" | "toe" | "upper" | "fore", Joint[]>;
    for (const f of [0, 1] as const) {
      const [wx, wyy, wz, tilt, toe, yaw] = this.foot(f), dx = wx - hx, dz = wz - hz, q: V3 = [sh * dx + ch * dz, wyy - at[1], ch * dx - sh * dz], hip = add(P, by(pelvis, [0, 0, f ? -BODY.hip : BODY.hip])), e = sub(q, hip), far = Math.hypot(...e), l = (this.feet[f].down && (this.asked = Math.max(this.asked, far / LEG)), reach(far)), n = unit(e), w = yaw - this.yaw, fwd: V3 = [Math.cos(0.7 * w), 0, Math.sin(0.7 * w) + (f ? -0.03 : 0.03)], pole = unit(sub(fwd, mul(n, dot(fwd, n)))), c = clamp((BODY.thigh ** 2 + l * l - BODY.shin ** 2) / (2 * BODY.thigh * l), -1, 1), td = add(mul(n, c), mul(pole, Math.sqrt(1 - c * c))), knee = add(hip, mul(td, BODY.thigh)), ank = add(hip, mul(n, l)), sd = unit(sub(ank, knee)), fr = pitched(tilt, w), tr = pitched(toe, w);
      o.thigh.push(J(hip, bone(td, fwd.map((v, i) => v + 0.001 * i) as V3))), o.shin.push(J(knee, bone(sd, fwd))), o.foot.push(J(ank, fr)), o.toe.push(J(add(ank, by(fr, [BODY.ball, -0.069, 0])), tr)); o.told.knee[f] = Math.acos(clamp(dot(td, sd), -1, 1)) * deg; o.told.thigh[f] = Math.atan2(td[0], -td[1]) * deg; o.told.tilt[f] = tilt;
      // the arm swings with the other leg, and is loose at the elbow
      const s = f ? -1 : 1, pa = this.p(f), up = lerp(-4 + 1.2 * breath * 0.5, wave(W[6], pa), k) - lean * 0.6, bend = lerp(17, wave(W[7], pa), k), out = lerp(7, clamp(wave(W[8], pa), 1, 30) * lerp(0.62, 0.7, run), k) + 1, ud = unit([Math.sin(up * RAD), -Math.cos(up * RAD) * Math.cos(out * RAD), s * Math.sin(out * RAD)]), sp = add(cp, by(chest, [BODY.shoulder[0], BODY.shoulder[1] - BODY.chest, s * BODY.shoulder[2]])), U = bone(ud, unit([1, 0, -s * lerp(0.25, 0.42, run)])), fd = unit(add(mul(ud, Math.cos(bend * RAD)), mul(U[0], Math.sin(bend * RAD)))), R = (d: V3) => unit(by(chest, d));
      const uw = bone(R(ud), by(chest, U[0])), fw = bone(R(fd), by(chest, U[0])); o.upper.push(J(sp, uw)), o.fore.push(J(add(sp, by(uw, [0, -BODY.upper, 0])), fw));
    }
    return o;
  }
  /** Where a foot is: ankle (world), its tilt, the toes', and where it points. */
  private foot(f: 0 | 1): [number, number, number, number, number, number] {
    const o = this.feet[f], g = this.g, p = this.p(f), s = Math.sin(o.yaw), c = Math.cos(o.yaw);
    const both = this.jump?.both ? this.jump : undefined;
    if (both?.kind === "fly") { const T = both.ends - both.t0, q = (this.t - both.t0) / T, tuck = 0.075 * 64 * (q * (1 - q)) ** 3 * 0.9, [lx] = rolled(0, -24), k = soft(0, 1, q), up = lerp(rolled(0, -52)[1], rolled(0, -24)[1], k), x = lerp(rolled(0, -52)[0], lx, k), r = both.ends - this.t; let j = this.lift[0]; j -= fades((this.t - both.t0) / 0.12, o.left!.j[0], o.left!.j[1] * 0.12, o.left!.j[2] * 0.12 * 0.12); if (r < 0.14) { const e = LEG * 0.972 + rolled(0, -24)[1] + BODY.ankle - this.high(); j -= fades(clamp(r / 0.14), e, -(both.y[1] - G * r) * 0.14, -G * 0.14 * 0.14); } const tilt = lerp(-52, -24, k) + 14 * 64 * (q * (1 - q)) ** 3; return [o.x + s * x, o.y + BODY.ankle + up + j + tuck, o.z + c * x, tilt, tilt + 52 * (1 - soft(0, 0.35, q)) + 24 * soft(0.55, 1, q), o.yaw]; }
    if (both) { const [x, y] = rolled(0, both.tip ?? 0); return [o.x + s * x, o.y + BODY.ankle + y, o.z + c * x, both.tip ?? 0, 0, o.yaw]; }
    if (o.down) { const m = 1, [h, b] = tilts(g, (p > 0.93 ? p - 1 : p) / g.duty), [x, y] = rolled(h * m, b * m), t = (h + b) * m; return [o.x + s * x, o.y + BODY.ankle + y, o.z + c * x, t, Math.max(0, t) * 1.12, o.yaw]; }
    const u = clamp((p - o.from) / (1 - o.from)), far = bump(u, g.air, 0), up = bump(u, g.air, 1), t = o.tilt[0] + bump(u, g.air, 2), yaw = lerp(o.yaw, near(o.yaw, o.to.yaw), soft(0.05, 0.9, u)), sy = Math.sin(yaw), cy = Math.cos(yaw), side = (f ? -1 : 1) * 0.016 * 64 * (u * (1 - u)) ** 3, toes = toesUp(u, o.toes[0], (o.toes[1] * (1 - o.from)) / Math.max(0.1, this.rate), g.strike);
    // (as one leaps, a foot in the air goes up with the body: it is left behind for a moment, and comes to the ground before it)
    let j = this.lift[0]; if (o.left) j -= fades((this.t - o.left.t) / 0.13, o.left.j[0], o.left.j[1] * 0.13, o.left.j[2] * 0.13 * 0.13); const q = this.jump; if (q?.kind === "fly" && q.foot !== f) { const r = q.ends - this.t, T = 0.15; if (r < T) j -= fades(clamp(r / T), 0, -(q.y[1] - G * r) * T, 0); } else if (q?.kind === "land" && !o.left) j = 0; else if (q?.kind === "land") j *= 1 - soft(0.3, 0.9, u);
    return [o.air[0][0] + sy * far + cy * side, o.air[1][0] + up + j, o.air[2][0] + cy * far - sy * side, t, t + toes, yaw];
  }
}
/** A leg that is asked to reach farther than it is long comes softly to its length. */
function reach(l: number): number { const a = LEG * 0.994, m = LEG * 0.9995; return l < a ? Math.max(0.2, l) : a + (m - a) * (1 - Math.exp((a - l) / (m - a))); }
const near = (a: number, b: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));
