// One animal of a scene: somebody on four legs (four.ts) with what they do beside going somewhere, drawn as large as the herds draw its kind, remembered long enough to be asked where it was a moment ago.
// A scene tells it where to go (`go`), and what it is at (`is`: stalking, grazing, looking...); what is one deed is asked for by name (`leap`, `fall`, `lie`). Everything goes over softly into everything else: no pose is ever set, only aimed at.
import { type Build, poseAt } from "../../concept/models/beast-kit";
import type { Moment } from "../herd";
import { clamp, lerp } from "../motion/steer/gaits";
import { Four, STANCE, Soft } from "./four";
import { COUNT, type V3, matrices, rigOf } from "./rig";
const G = 9.81, DEG = Math.PI / 180, sm = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, near = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** What it is at while it goes or stands. */
export type Is = "goes" | "grazes" | "looks" | "stalks" | "charges" | "howls" | "feeds" | "pants" | "sniffs";
/** The steps a scene is worked out in (s), and every how many of them its bones are kept. */
export const TICK = 1 / 60, KEEP = 2;
interface Kept { t: number; x: number; z: number; y: number; yaw: number; v: number; M: Float32Array<ArrayBuffer> }
const AIMS = ["lowH", "lowF", "up", "pitch", "bow", "roll", "neck", "nose", "turn", "much", "tail", "tailMuch"] as const;
export class Body {
  readonly four: Four; is: Is = "goes"; t = 0; /** What it looks at (world), if at anything. */ eyes?: { x: number; z: number; y?: number };
  readonly end = { x: 0, z: 0 }; private n = 0; private kept: Kept[] = []; private spare: Float32Array<ArrayBuffer>[] = []; private turnOf = 0; private aims: Record<(typeof AIMS)[number], Soft>; private readonly grass: { neck: number; nose: number; pitch: number; low: number }; private readonly root: number;
  /** A deed that has the body to itself: how far on it is (s of its own), and what it does each step; true: it is over. */ private deed?: { name: string; t: number; step(t: number, dt: number): boolean };
  /** How much it lies (0: stands, 1: lies), and where it is going with that. */ private lies = 0; private lay = 0; private from?: V3[];
  /** Lies there for good. */ down = false;
  constructor(readonly kind: string, readonly b: Build, readonly size: number, x: number, z: number, yaw: number, readonly height: (x: number, z: number) => number = () => 0, readonly seed = 1) {
    this.root = Math.sqrt(size); this.four = new Four(rigOf(b), (a, c) => height(a * size, c * size) / size, seed); this.four.put(x / size, z / size, yaw); this.four.wish.yaw = yaw;
    this.wide = 1.05 * size * Math.max(...b.trunk.map((q) => q[2])); this.heavy = (size * b.hind.at[1]) ** 3; const g = poseAt({ ...b, rests: false }, "graze", 0); this.grass = { neck: g.neck, nose: g.nose, pitch: g.pitch, low: -g.rise };
    const w = { lowH: 5, lowF: 5, up: 30, pitch: 6, bow: 7, roll: 7, neck: 5, nose: 6, turn: 6, much: 5, tail: 4, tailMuch: 4 }; this.aims = Object.fromEntries(AIMS.map((k) => [k, new Soft(0, w[k])])) as typeof this.aims;
  }
  /** Where its shoulders are, how fast it goes and which way (world). */
  get x() { return this.four.x * this.size; } get z() { return this.four.z * this.size; } get v() { return this.four.v * this.root; } get yaw() { return this.four.yaw; } get mid() { const a = this.four.at; return { x: a.x * this.size, z: a.z * this.size }; }
  /** How long it is, from the hips to the shoulders (m). */ get long() { return this.four.D * this.size; }
  /** Busy with a deed of its own. */ get busy() { return this.deed?.name; } get lying() { return this.lies > 0.02 || this.lay > 0; }
  /** Which way its body lies; half its breadth (m); how heavy it is against others (by its size). */ get lie() { return this.four.back; } readonly wide: number; readonly heavy: number; /** Whom it goes through just now, as one who has hold of another. */ passes?: Body;
  /** It is pushed aside (m, world): its feet stay and follow as they step. */ shove(x: number, z: number) { this.four.x += x / this.size; this.four.z += z / this.size; }
  /** So fast (m/s), that way (radians from north toward east). */
  go(v: number, yaw = this.four.wish.yaw) { this.four.wish.v = v / this.root; this.four.wish.yaw = yaw; }
  /** Its walk, and its gallop as the artist made it (m/s). */ get walks() { return (this.b.walk.stride / this.b.walk.seconds) * this.root; } get runs() { return (this.b.run.stride / this.b.run.seconds) * this.root; }
  /** It lies down, its legs folded, or gets up. */ rest(on: boolean) { if (on !== this.lay > 0) (this.lay = on ? 1 : 0), on && this.lies < 0.02 && (this.from = undefined); }
  step() {
    const f = this.four, dt = TICK / this.root, L = f.rig.leg, c = this.b.carry, u = clamp(f.v / Math.sqrt(G * L)), still = 1 - sm(0.05, 0.3, u), say = (o: Partial<Record<(typeof AIMS)[number], number>>) => { for (const k of AIMS) this.aims[k].to(o[k] ?? 0, dt); }; this.t += TICK;
    // looking somewhere: how far the head has to turn for it, and how much of that a neck gives
    let turn = 0, lift = 0; if (this.eyes) { const a = f.at, d = near(a.yaw, Math.atan2(this.eyes.x / this.size - a.x, this.eyes.z / this.size - a.z)); turn = clamp(d / DEG, -75, 75) * (1 - 0.35 * u); lift = clamp((this.eyes.y ?? 0) * 4, -20, 20); }
    const slow = Math.sin(this.t * 0.7 + this.seed * 3), I = this.is;
    if (I === "grazes") { const g = this.grass, down = still > 0.4 || u < 0.3 ? 1 : 0; say({ pitch: g.pitch * down, bow: down, lowH: g.low * down, lowF: g.low * down, much: 1, neck: g.neck + 2.5 * Math.max(0, Math.sin(this.t * 5 + this.seed)) ** 2, nose: g.nose + (c.tug ?? 9) * Math.max(0, Math.sin(this.t * 5 + this.seed)) ** 2, turn: 13 * slow, tail: 0.08, tailMuch: 1 }); }
    else if (I === "feeds") { const g = this.grass, tug = Math.max(0, Math.sin(this.t * 6.1 + this.seed * 2)) ** 3; say({ pitch: g.pitch * 0.8 + 3 * tug, lowH: 0.02 * L + 0.05 * L * tug, lowF: 0.12 * L, much: 1, neck: g.neck + 16 + 9 * tug, nose: g.nose + 14 * tug, turn: 10 * slow + 14 * tug * Math.sin(this.t * 11), tail: 0.25, tailMuch: 1 }); }
    else if (I === "stalks") say({ lowH: 0.13 * L, lowF: 0.2 * L, much: 1, neck: c.walk[0] - 16, nose: c.walk[1] + 8, turn, tail: 0.12, tailMuch: 1 });
    else if (I === "charges") say({ lowF: 0.05 * L, much: 1, neck: c.run[0] - 22, nose: c.run[1] - 22, turn: turn * 0.5, tail: 0.8, tailMuch: 0.6 });
    else if (I === "howls") say({ lowH: 0.05 * L, much: 1, neck: 62 + 4 * slow, nose: 58, turn, tail: 0.05, tailMuch: 1 });
    else if (I === "looks") say({ much: 0.9, neck: c.look[0] + lift, nose: c.look[1] + lift * 0.5, turn, tail: 0.02, tailMuch: 0.5 });
    else if (I === "sniffs") say({ lowF: 0.08 * L, pitch: -2, much: 1, neck: lerp(c.walk[0], this.grass.neck, 0.6), nose: lerp(c.walk[1], this.grass.nose, 0.5), turn: turn + 9 * slow, tail: 0.2, tailMuch: 1 });
    else if (I === "pants") say({ much: 1, neck: c.walk[0] - 4 + 2.4 * Math.sin(this.t * 13), nose: c.walk[1] - 6 + 2 * Math.sin(this.t * 13 + 1), turn, tail: 0.05, tailMuch: 1, lowF: 0.02 * L + 0.006 * L * Math.sin(this.t * 13) });
    else say(this.eyes ? { much: 0.55, neck: lerp(c.walk[0], c.run[0], u), nose: lerp(c.walk[1], c.run[1], u), turn } : {});
    if (this.deed && this.deed.step((this.deed.t += dt), dt)) this.deed = undefined;
    const A = this.aims, o = f.over; (o.low[0] = A.lowH.x), (o.low[1] = A.lowF.x), (o.pitch = A.pitch.x), (o.bow = A.bow.x), (o.roll = A.roll.x), (o.neck = A.neck.x), (o.nose = A.nose.x), (o.turn = A.turn.x), (o.much = clamp(A.much.x)), (o.tail = A.tail.x), (o.tailMuch = clamp(A.tailMuch.x)); o.up = 0; this.extra?.(o);
    const feet = f.feet.map((q) => q.down); this.folded(dt); f.step(dt); if (this.lies <= 0 && !this.down) f.feet.forEach((q, i) => { if (q.down && !feet[i]) this.lands?.(q.x[0] * this.size, q.z[0] * this.size, this.v); });
    if (this.n++ % KEEP === 0) this.keep();
  }
  /** Told where a foot comes down, and how fast it goes (m/s). */ lands?: (x: number, z: number, v: number) => void;
  /** What a deed lays over all else. */ private extra?: (o: Four["over"]) => void;
  /** Lying down and getting up as the artist has it (beast-kit.ts, `resting`): its feet go under it, and come out again. */
  private folded(dt: number) {
    const f = this.four, was = this.lies; if (!this.lay && was <= 0) return; if (this.lay && f.v > 0.05) { f.wish.v = 0; return; }
    if (!this.from) { if (!f.feet.every((q) => q.down)) return; const a = f.at, C = Math.cos(a.yaw), S = Math.sin(a.yaw); this.from = f.feet.map((q): V3 => { const x = q.x[0] - a.x, z = q.z[0] - a.z; return [S * x + C * z, 0, C * x - S * z]; }); }
    this.lies = clamp(was + (this.lay ? dt / 2.1 : -dt / 1.7)); const e = 1 - this.lies, { b } = f.rig, p = poseAt({ ...b, rests: true }, "raise", e), q0 = poseAt({ ...b, rests: true }, "raise", 1), out = this.lies <= 0; f.held = !out;
    f.feet.forEach((q, i) => { const l = i < 2 ? b.hind : b.fore, s = i % 2 ? -1 : 1, at = (k: (typeof p.feet)[0]): V3 => [l.at[0] + k.x + (i < 2 ? -0.04 : 0.03) * l.at[1], k.y, (l.z + (k.out ?? 0)) * s], [g, h] = [at(p.feet[i]), at(q0.feet[i])], w = sm(0.55, 1, e), m = this.from![i]; q.held = [g[0] + (m[0] - h[0]) * w, g[1], g[2] + (m[2] - h[2]) * w]; q.lean = p.feet[i].lean; q.fold = p.feet[i].fold; if (out) { q.held = undefined; } });
    const o = f.over, k = 1 - sm(0.9, 1, e); o.pitch = lerp(o.pitch, p.pitch, k); o.low[0] = o.low[1] = lerp(o.low[0], -p.rise, k); o.bow = lerp(o.bow, p.bow - 1, k); if (this.is === "goes" && !this.eyes) (o.neck = p.neck), (o.nose = p.nose), (o.much = Math.max(o.much, k)); if (out) this.from = undefined;
  }
  /** It springs: `far` metres ahead, `high` metres up at the middle of it (its own size's metres times `size`), gathering itself first if it has the time. */
  leap(far: number, high: number, then?: () => void) {
    if (this.deed || this.lying) return false; const f = this.four, L = f.rig.leg, h = high / this.size, up = Math.sqrt(2 * G * h), T = (2 * up) / G, v = Math.max(f.v, far / this.size / T), load = f.v > 2 ? 0.1 : 0.24, v0 = f.v; let gone = false, landed = false, x0 = 0, z0 = 0; const yaw = f.yaw;
    this.deed = { name: "leap", t: 0, step: (t) => {
      if (t < load) { this.extra = (o) => { const k = sm(0, load, t); o.low[0] += 0.24 * L * k; o.low[1] += 0.08 * L * k; o.pitch += 0; }; return false; }
      const s = t - load, S = Math.sin(yaw), C = Math.cos(yaw);
      if (!gone) { gone = true; f.held = true; x0 = f.x; z0 = f.z; f.a = 0; f.v = Math.max(v0, v); }
      f.x = x0 + S * v * Math.min(s, T); f.z = z0 + C * v * Math.min(s, T); f.back += near(f.back, yaw) * 0.12; f.yaw = yaw; f.w = 0;
      const y = Math.max(0, up * s - 0.5 * G * s * s), q = clamp(s / T), front = 0.86 * T, hind = T * 1.02 + 0.03;
      // fore feet: up at once, folded, then reached out for the ground; hind feet: they push till they are far behind, then come through under the belly
      f.feet.forEach((g, i) => { const fore = i > 1, off = fore ? 0 : 0.055 + 0.02 * i, till = fore ? front + 0.05 * (i - 2) : hind + 0.05 * i; if (g.until === undefined && !landed && s >= off && (s < till - 0.05) && g.down) { const l = fore ? this.b.fore : this.b.hind, d = (fore ? 0.42 : 0.3) * L, side = (i % 2 ? -1 : 1) * l.z * 0.8, on = v * till + (fore ? 0 : -f.D) + d, ax = x0 + S * on + C * side, az = z0 + C * on - S * side; Object.assign(g, { down: false, from: f.t, until: f.t + (till - s), to: { x: ax, z: az }, high: h * (fore ? 1.05 : 0.95) + 0.1 * L }); } });
      this.extra = (o) => { const k = Math.max(0, 1 - q); o.up += y; o.low[0] += 0.24 * L * Math.max(0, 1 - s / 0.09) - 0.05 * L * Math.sin(Math.PI * q); o.low[1] += 0.08 * L * Math.max(0, 1 - s / 0.05); o.pitch += 15 * Math.sin(Math.PI * clamp(q * 1.4)) * k - 9 * sm(0.55, 0.95, q) * sm(1.35, 0.95, s / T); o.bow += -9 * Math.sin(Math.PI * clamp(q * 1.6)) + 14 * sm(0.5, 0.9, q) * sm(1.5, 1, s / T); if (s > T) { const k2 = (s - T) / 0.22; o.low[1] += 0.16 * L * Math.sin(Math.PI * clamp(k2)) * (1 - 0.4 * k2); o.low[0] += 0.1 * L * Math.sin(Math.PI * clamp(k2 - 0.2)); } };
      if (s >= T && !landed) { landed = true; f.held = false; f.phase = Math.floor(f.phase) + 0.62; then?.(); }
      if (s >= T + 0.26) { this.extra = undefined; return true; } return false;
    } }; return true;
  }
  /** Where its feet are, seen from itself, and how fast they go there: for deeds that move them freely (each comes to its place as on a spring). */
  private own(): Soft[][] { const f = this.four, a = f.at, C = Math.cos(a.yaw), S = Math.sin(a.yaw), vx = f.v; return f.feet.map((q) => { const x = q.x[0] - a.x, z = q.z[0] - a.z, u = q.down ? 0 : q.x[1], w = q.down ? 0 : q.z[1], s = [new Soft(S * x + C * z), new Soft(q.y[0] - a.y), new Soft(C * x - S * z)]; (s[0].v = S * u + C * w - vx), (s[1].v = q.down ? 0 : q.y[1]), (s[2].v = C * u - S * w); return s; }); }
  /** It is brought down: its fore end goes first, it rolls to that side (1: its right), slides, and lies. */
  fall(side: 1 | -1) {
    if (this.down) return; this.down = true; const f = this.four, L = f.rig.leg, v0 = f.v, yaw = f.yaw, wide = Math.max(...f.rig.b.trunk.map((q) => q[2])), sink = f.rig.back - wide * 0.92, T = 0.75; let from: Soft[][] | undefined;
    this.deed = { name: "fall", t: 0, step: (t, dt) => {
      const v = v0 * Math.max(0, 1 - t / (0.55 + 0.12 * v0)) ** 1.3, k = clamp(t / T); f.held = true; f.v = v; f.a = 0; f.x += Math.sin(yaw) * v * dt; f.z += Math.cos(yaw) * v * dt; f.yaw = yaw; f.back += near(f.back, yaw) * 0.1;
      from ??= this.own(); const r = sm(0.12, 1, k), kick = Math.exp(-t * 1.1) * Math.sin(t * 13);
      f.feet.forEach((q, i) => { const hind = i < 2, l = hind ? f.rig.b.hind : f.rig.b.fore, low = (i % 2 ? -1 : 1) === side, to: V3 = [l.at[0] + (hind ? -0.3 : 0.34) * L + 0.12 * L * (i % 2 ? 1 : -1) + 0.1 * L * kick * (i % 2 ? 1 : -1), low ? 0.05 * L : 0.05 * L + wide * 0.7, -side * (0.78 * L) + 0.06 * kick], m = from![i], e = sm(0, 0.85, k), air = 0.3 * L * Math.sin(Math.PI * e), w = lerp(5, 11, e); to[1] += air * (hind ? 0.7 : 0.4); q.held = [m[0].to(to[0], dt, w), m[1].to(to[1], dt, w), m[2].to(to[2], dt, w)]; q.lean += ((hind ? -10 : -25) - q.lean) * 0.1; q.fold += (0.3 - q.fold) * 0.1; });
      this.extra = (o) => { o.roll = lerp(o.roll, side * 86, r); o.low[1] = lerp(o.low[1], sink, sm(0, 0.62, k)); o.low[0] = lerp(o.low[0], sink, sm(0.22, 1, k)); o.pitch = -5 * Math.sin(Math.PI * k); o.bow = 6 * r; const n = sm(0.2, 1, k); o.neck = lerp(o.neck, -4 + 12 * kick, n); o.nose = lerp(o.nose, -8, n); o.turn = lerp(o.turn, side * 6 , n); o.much = 1; o.tailMuch = 1; o.tail = 0.3; };
      return false;
    } };
  }
  private keep() { const a = this.four.at, z = this.size, M: Float32Array<ArrayBuffer> = this.spare.pop() ?? new Float32Array(COUNT * 12); matrices(this.four.rig, this.four.bones(), M); this.kept.push({ t: this.t, x: a.x * z, z: a.z * z, y: a.y * z, yaw: this.kept.length ? this.kept[this.kept.length - 1].yaw + near(this.kept[this.kept.length - 1].yaw, a.yaw) : a.yaw, v: this.four.v * this.root, M }); while (this.kept.length > 44) this.spare.push(this.kept.shift()!.M); this.end.x = a.x * z; this.end.z = a.z * z; }
  private told = Array.from({ length: 6 }, () => new Float32Array(COUNT * 12));
  /** How it is at a moment of the last second (s of the scene's own clock), curved between what was kept. */
  at(t: number): Moment {
    const K = this.kept, n = K.length, u = clamp((t - K[0].t) / (TICK * KEEP), 0, n - 1), i = Math.min(n - 2, Math.floor(u)), f = u - i, q = [K[Math.max(0, i - 1)], K[i], K[i + 1], K[Math.min(n - 1, i + 2)]], w = [f * (-0.5 + f * (1 - 0.5 * f)), 1 + f * f * (-2.5 + 1.5 * f), f * (0.5 + f * (2 - 1.5 * f)), f * f * (-0.5 + 0.5 * f)], sum = (k: "x" | "y" | "z" | "yaw" | "v") => w[0] * q[0][k] + w[1] * q[1][k] + w[2] * q[2][k] + w[3] * q[3][k], M = this.told[(this.turnOf = (this.turnOf + 1) % this.told.length)], yaw = sum("yaw");
    for (let j = 0; j < M.length; j++) M[j] = w[0] * q[0].M[j] + w[1] * q[1].M[j] + w[2] * q[2].M[j] + w[3] * q[3].M[j];
    return { x: sum("x"), z: sum("z"), y: sum("y"), dx: Math.sin(yaw), dz: Math.cos(yaw), v: sum("v"), clip: 0, u: 0, bones: M };
  }
  /** It has lived long enough to be asked. */ start() { this.t = -12 * TICK; for (let i = 0; i < 12; i++) this.step(); }
}
export { STANCE };
