// Somebody on four legs who is steered: told how fast and which way, they go there as their body can. A foot that stands, stands; the others are on their way to where they will be needed; the shoulders lead and the haunches come after, on their own line, so that they bend through a turn;
// walk, trot and gallop go over into each other. What they do beside (stalk, graze, look, spring, shove, fall: acts.ts) is laid over that. Nothing is played off, so nothing pops.
// Metres and seconds of the animal's own size (rig.ts): somebody drawn K times as large is asked slower by the root of K, or they weigh nothing (own.ts).
import { type S3, clamp, lerp, way } from "../motion/steer/gaits";
import { CHEST, type Joint, type M3, NECK, RUMP, type Rig, type V3, add, bonesOfLeg, by, hangs, legOf, lifted, nosed, sub, tailed, turned } from "./rig";
const DEG = Math.PI / 180, TAU = 2 * Math.PI, G = 9.81, sm = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, near = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** A number that comes after what it is told, softly: a spring that does not swing. */
export class Soft { v = 0; constructor(public x: number, public w = 6) {} to(goal: number, dt: number, w = this.w) { const n = Math.max(1, Math.ceil(dt * w * 4)); for (let i = 0; i < n; i++) (this.v += (w * w * (goal - this.x) - 2 * w * this.v) * (dt / n)), (this.x += (this.v * dt) / n); return this.x; } }
/** When each foot lands (near and far hind, near and far fore; of a stride), and how long it stands. */
export const GAITS = [{ land: [0, 0.5, 0.25, 0.75], duty: 0.64 }, { land: [0, 0.5, 0.5, 1], duty: 0.42 }, { land: [0, 0.11, 0.4, 0.53], duty: 0.22 }];
export interface Foot { down: boolean; /** Where the hoof is (world), and how it is on its way. */ x: S3; y: S3; z: S3; yaw: number; /** How far through its stride. */ p: number; lean: number; fold: number; /** Where it is about to come down: that moves with what it does, but no more once it is nearly there. */ goal?: { x: number; z: number }; /** It is in the air for a time of its own, not the gait's: until when (acts.ts). */ until?: number; from?: number; /** Where it is to come down then. */ to?: { x: number; z: number; y?: number }; high?: number; /** By way of there, at that time and going so fast: trailing behind, or tucked under the chest, as the body flies on. */ via?: { x: number; z: number; vx: number; vz: number; at: number }; /** Straight down all the while, as in a gazelle's stiff leaps. */ stiff?: boolean; /** Held up or folded away there, against the body (own frame). */ held?: V3 }
/** What the acts lay over how somebody goes; all of it is 0 for one who just goes. */
export interface Over { /** Lower at the haunches, at the shoulders (m). */ low: [number, number]; /** Higher as a whole, off the ground (m). */ up: number; /** Degrees: fore end up, back bowed, over to its right. */ pitch: number; bow: number; roll: number; /** Neck and nose (degrees up from level), turned to the right (degrees); how much they are told (0 to 1). */ neck: number; nose: number; turn: number; much: number; /** 0 hangs, 1 straight out. */ tail: number; tailMuch: number; /** Degrees its fore end is up while it stands on its hind legs. */ rear: number; /** How far its feet are set back, as one who pushes (m). */ brace: number; /** Its neck and head laid over to its right (degrees). */ tilt: number; /** Its fore feet set apart (m each), as a giraffe that drinks. */ splay: number; /** An elephant's trunk: how each quarter leans (degrees up from level; -90 hangs), and how far it is swung to its right. */ nose4?: number[]; nose4aside?: number }
export const nothing = (): Over => ({ low: [0, 0], up: 0, pitch: 0, bow: 0, roll: 0, neck: 0, nose: 0, turn: 0, much: 0, tail: 0, tailMuch: 0, rear: 0, brace: 0, tilt: 0, splay: 0 });
export class Four {
  t = 0; x = 0; z = 0; /** Which way the shoulders go, and which way the haunches lie behind them (radians, from north toward east). */ yaw = 0; back = 0; v = 0; a = 0; w = 0; phase = 0; wish = { v: 0, yaw: 0 };
  feet: Foot[]; /** How much it walks, trots, gallops. */ g: [number, number, number] = [1, 0, 0]; over = nothing(); /** How strong it is: how fast it speeds up and brakes (m/s²), how hard it leans into a bend (of its weight). */ able = { push: 4.5, brake: 7, lean: 0.75 }; /** Gallop at once, or trot on as long as it can (0 to 1). */ eager = 0;
  /** It stands with all four down. */ get stands() { return this.v < 0.03 && this.feet.every((f) => f.down); }
  /** It is off the ground, or on the ground, by an act of its own: the gait waits. */ held = false;
  readonly D: number; private L: number; private hg: Soft; private fg: Soft; private neck: Soft; private nose: Soft; private turn: Soft; private tail: Soft; private bank = new Soft(0, 7); private dip: [Soft, Soft] = [new Soft(0, 16), new Soft(0, 16)]; private T = 1; private duty = 0.64; private bend = new Soft(0, 8); private stir = 0; /** Which shoulder bears the weight (-1 the far one, 1 the near one): that blade stands up. */ private bears = new Soft(0, 9);
  /** How a stride grows with speed, from the artist's walk and run. */ private stride: (v: number) => number;
  constructor(readonly rig: Rig, readonly ground: (x: number, z: number) => number = () => 0, readonly seed = 1) {
    const { b } = rig; this.L = rig.leg; this.D = rig.at[2] - rig.at[0]; const vw = b.walk.stride / b.walk.seconds, vr = b.run.stride / b.run.seconds, k = Math.log(b.run.stride / b.walk.stride) / Math.log(vr / vw); this.stride = (v) => b.walk.stride * (Math.max(0.25 * vw, v) / vw) ** k;
    this.hg = new Soft(0, 9); this.fg = new Soft(0, 9); this.neck = new Soft(b.carry.walk[0], 5); this.nose = new Soft(b.carry.walk[1], 5); this.turn = new Soft(0, 5); this.tail = new Soft(0, 4); this.feet = [0, 1, 2, 3].map(() => ({ down: true, x: [0, 0, 0], y: [0, 0, 0], z: [0, 0, 0], yaw: 0, p: 0, lean: 24, fold: 0 }));
    this.put(0, 0, 0);
  }
  /** It is there at once, and stands. */
  put(x: number, z: number, yaw: number) {
    (this.yaw = this.back = this.wish.yaw = yaw), (this.v = this.a = this.w = this.wish.v = 0); this.x = x + Math.sin(yaw) * this.rig.at[2]; this.z = z + Math.cos(yaw) * this.rig.at[2]; const r = this.haunches; this.hg = new Soft(this.ground(r[0], r[1]), 9); this.fg = new Soft(this.ground(this.x, this.z), 9);
    this.feet.forEach((f, i) => { const q = this.place(i, 0, STANCE[i] * this.L); Object.assign(f, { down: true, x: [q[0], 0, 0], z: [q[1], 0, 0], y: [this.ground(q[0], q[1]), 0, 0], yaw, lean: 24, fold: 0, until: undefined, held: undefined, via: undefined }); });
  }
  /** Under its hips (world); the shoulders are at `x`, `z`. */
  get haunches(): [number, number] { return [this.x - Math.sin(this.back) * this.D, this.z - Math.cos(this.back) * this.D]; }
  /** Its middle, as it is drawn about: where, how high the ground is, which way its body lies. */
  get at() { const [x, z] = this.haunches, o = -this.rig.at[0]; return { x: x + Math.sin(this.back) * o, z: z + Math.cos(this.back) * o, y: (this.hg.x + this.fg.x) / 2, yaw: this.back }; }
  /** Where a foot belongs `d` seconds from now, `on` metres ahead of under its joint, if all goes on as it does. */
  place(i: number, d: number, on = 0): [number, number, number] {
    let { x, z, yaw, back } = this; const n = d > 0 ? 4 : 0, h = d / 4; for (let k = 0; k < n; k++) { yaw += this.w * h; const v = this.v + this.a * h * (k + 0.5) * 0.5; (x += Math.sin(yaw) * v * h), (z += Math.cos(yaw) * v * h), (back += ((v * Math.sin(yaw - back)) / this.D) * h + near(back, yaw) * Math.min(1, 2.2 * h) * (1 - sm(0.2, 1.2, v))); }
    const { b } = this.rig, hind = i < 2, l = hind ? b.hind : b.fore, s = i % 2 ? -1 : 1, q = hind ? back : yaw, fast = this.g[2], side = l.z * s * lerp(1, 0.62, fast) * (1 - 0.18 * this.g[1]) + (hind ? 0 : s * this.over.splay), ax = hind ? x - Math.sin(back) * this.D : x, az = hind ? z - Math.cos(back) * this.D : z, to = on - this.over.brace * (hind ? 1 : 0.35) + (hind ? -0.04 : 0.03) * l.at[1] + (hind ? 0.08 : 0.05) * this.L * fast;
    return [ax + Math.sin(q) * to + Math.cos(q) * side, az + Math.cos(q) * to - Math.sin(q) * side, q];
  }
  /** How far from under its joint a foot can stand (m): the leg is no longer. */
  reach(i: number) { const { b } = this.rig, hind = i < 2, l = hind ? b.hind : b.fore, [a, B, c, d] = l.len, k = (l.hock ?? -22) * DEG, all = hind ? Math.sqrt(a * a + c * c + 2 * a * c * Math.cos(k)) + B + 0.97 * d : a + B + c + 0.97 * d, [, gt, gg] = this.g, h = l.at[1] - this.over.low[hind ? 0 : 1] + gt * 0.015 * this.L + gg * (b.run.rise + 0.4 * Math.sin(b.run.rock * DEG) * this.D - 0.045 * this.L); return Math.max(0.16 * this.L, (0.93 * Math.sqrt(Math.max(0, all * all - h * h))) / (hind ? 0.94 : 0.8)); }
  /** How long a stride takes just now (s, its own). */ get round() { return this.T; }
  /** How much the gait sways it (0: in a leap, 1): it leaves off softly, and comes back so. */ private sways = 1;
  step(dt: number) {
    this.t += dt; this.sways += ((this.held ? 0 : 1) - this.sways) * (1 - Math.exp(-dt * (this.held ? 9 : 7))); const { b } = this.rig, L = this.L, slow = Math.sqrt(G * L), S = this.held;
    // how fast, and which way
    { const w = 5, want = w * w * (this.wish.v - this.v) - 2 * w * this.a; this.a = clamp(this.a + want * dt, -this.able.brake, this.able.push * (this.v > 0.7 * slow ? 1 : 0.75)); if (!S) this.v = Math.max(Math.min(0, this.wish.v), this.v + this.a * dt); if (Math.abs(this.v) < 0.02 && Math.abs(this.wish.v) < 0.02) (this.v = 0), (this.a = 0);
      const off = near(this.yaw, this.wish.yaw), most = Math.min(2.6 / Math.sqrt(L), (this.able.lean * G) / Math.max(0.6, this.v)); this.w += (clamp(3.4 * off, -most, most) - this.w) * (1 - Math.exp(-dt * 8)); if (!S) this.yaw += this.w * dt; }
    if (!S) { (this.x += Math.sin(this.yaw) * this.v * dt), (this.z += Math.cos(this.yaw) * this.v * dt); this.back += ((this.v * Math.sin(this.yaw - this.back)) / this.D) * dt + near(this.back, this.yaw) * Math.min(1, 2.2 * dt) * (1 - sm(0.2, 1.2, this.v)); }
    this.bend.to(clamp(near(this.back, this.yaw), -0.5, 0.5), dt);
    // which gait: by speed for its size, each held a little beyond where the next would do (one who hunts trots on, one who flees gallops soon)
    { const u = this.v / slow, now = this.g[2] > 0.5 ? 2 : this.g[1] > 0.5 ? 1 : 0, up = [0.72, lerp(1.9, 1.35, this.eager)], to = b.run.amble ? 0 : now === 0 ? (u > up[0] ? (u > up[1] ? 2 : 1) : 0) : now === 1 ? (u > up[1] ? 2 : u < 0.55 ? 0 : 1) : u < up[1] * 0.78 ? (u < 0.5 ? 0 : 1) : 2, k = dt / (0.7 * this.T); this.g = this.g.map((x, i) => clamp(x + (i === to ? k : -k))) as [number, number, number]; const sum = this.g[0] + this.g[1] + this.g[2]; this.g = this.g.map((x) => x / sum) as [number, number, number]; }
    const [gw, gt, gg] = this.g, mix = (f: (q: (typeof GAITS)[number]) => number) => gw * f(GAITS[0]) + gt * f(GAITS[1]) + gg * f(GAITS[2]);
    // (who turns on the spot steps too; and who has come to a stand puts the feet under itself, one after the other)
    const turns = Math.abs(this.w) * this.D * 0.7, stood = Math.abs(this.v) < 0.05 && Math.abs(this.wish.v) < 0.05, off = stood ? this.feet.map((f, i) => { const q = this.place(i, 0, STANCE[i] * L); return Math.hypot(f.x[0] - q[0], f.z[0] - q[1]); }) : [0, 0, 0, 0], untidy = stood && Math.max(...off) > (this.stir > 0 ? 0.06 : 0.16) * L; this.stir = untidy ? 1 : 0; const goes = Math.max(Math.abs(this.v), turns, untidy ? 0.35 * slow * 0.4 : 0), rests = goes < 0.03;
    const vs = Math.max(goes, 0.12), long = this.stride(vs); this.T += ((long / vs) * lerp(1, 0.94, gt) - this.T) * (1 - Math.exp(-dt * 12)); this.duty = clamp(mix((q) => q.duty) * (gg > 0.5 ? clamp((1.05 * b.run.stride) / b.run.seconds / Math.max(1, this.v), 0.75, 1.25) : 1) * (1 + 0.1 * (1 - sm(0, 0.35 * slow, this.v)) * gw), 0.16, 0.74); this.duty = Math.min(this.duty, (1.8 * Math.min(this.reach(0), this.reach(2))) / Math.max(0.01, Math.abs(this.v) * this.T));
    if (!S) this.phase += rests && this.feet.every((f) => f.down) ? 0 : dt / this.T;
    const ahead = 0.5 * this.v * this.T * this.duty - (0.5 * this.a * b.hind.at[1]) / G, lift = lerp(b.walk.lift, b.run.lift, gt * 0.6 + gg);
    this.feet.forEach((f, i) => {
      const hind = i < 2, land = mix((q) => q.land[i]), was = f.p; f.p = (((this.phase - land) % 1) + 1) % 1; const round = f.p < was - 0.5;
      if (f.held) return;
      if (f.until !== undefined) { this.fly(f, i, f.until - this.t, clamp((this.t - f.from!) / Math.max(0.05, f.until - f.from!)), f.high ?? lift, f.to ?? undefined, f.stiff ? 0.04 : 0.9, dt); return; }
      if (S) { if (!f.down) this.fly(f, i, 0.08, 0.9, 0, undefined, 0, dt); return; }
      if (f.down) {
        const s = clamp(f.p / this.duty); f.lean += ((rests ? (i === 1 || i === 2 ? 34 : 24) : 40 - 34 * sm(0.45, 1, s)) - f.lean) * (1 - Math.exp(-dt * 24)); f.fold *= Math.exp(-dt * 24);
        // up, when its time is over; or when the leg is too far behind for it
        const behind = this.place(i, 0), far = Math.hypot(f.x[0] - behind[0], f.z[0] - behind[1]), ahead1 = (f.x[0] - behind[0]) * Math.sin(this.yaw) + (f.z[0] - behind[1]) * Math.cos(this.yaw), stretched = far > this.reach(i) * (ahead1 > 0 ? 1.25 : 1) && !(f.p > 0.93);
        if (stretched || (f.p >= this.duty && f.p < 0.9 && !(rests || (untidy && off[i] < 0.05 * L)))) { f.down = false; f.y = [f.y[0], 0, 0]; f.x = [f.x[0], 0, 0]; f.z = [f.z[0], 0, 0]; }
        return;
      }
      // (it comes down when its stride is round, wherever the gait has got to meanwhile)
      const s = round ? 1 : clamp((f.p - this.duty) / (1 - this.duty), 0.1), left = round ? 0 : (1 - f.p) * this.T, q = this.place(i, left, rests || untidy ? STANCE[i] * L : clamp(ahead, -0.8 * this.reach(i), 0.92 * this.reach(i)));
      const o = (f.goal ??= { x: q[0], z: q[1] }), soon = 1 - Math.exp(-dt * 22 * sm(0.03, 0.09, left)); (o.x += (q[0] - o.x) * soon), (o.z += (q[1] - o.z) * soon);
      this.fly(f, i, left, s, lift * (hind ? 0.85 : 1), o, lerp(hind ? 0.28 : 0.42, hind ? 0.8 : 0.95, gt * 0.55 + gg), dt); f.yaw += near(f.yaw, q[2]) * (1 - Math.exp(-dt * 12));
    });
    // the ground under both ends, and how it all sits
    { const [rx, rz] = this.haunches, w = 7 + 1.2 * this.v; this.hg.to(this.ground(rx, rz), dt, w), this.fg.to(this.ground(this.x, this.z), dt, w); this.bank.to(Math.atan((this.v * this.w) / G) * 0.55, dt); }
    this.bears.to(this.feet[2].down === this.feet[3].down ? 0 : this.feet[2].down ? 1 : -1, dt);
    const o = this.over, c = b.carry, run = clamp(gg + 0.5 * gt), brisk = lerp(c.walk[0], c.run[0], run), nosed = lerp(c.walk[1], c.run[1], run), still = 1 - sm(0, 0.4, this.v);
    this.neck.to(lerp(lerp(brisk, 0.5 * (c.walk[0] + c.look[0]), 0.6 * still), o.neck, o.much), dt), this.nose.to(lerp(lerp(nosed, c.look[1], 0.5 * still), o.nose, o.much), dt), this.turn.to(lerp(clamp((this.w * 26) / (1 + 0.1 * this.v), -26, 26), o.turn, o.much), dt), this.tail.to(lerp(0.1 * gw + 0.45 * gt + 0.75 * gg, o.tail, o.tailMuch), dt);
  }
  /** A foot in the air, on its way down in `left` seconds, `s` of the way through. */
  private fly(f: Foot, i: number, left: number, s: number, lift: number, to: Foot["to"], fold: number, dt: number) {
    const x = to?.x ?? f.x[0], z = to?.z ?? f.z[0], g = to?.y ?? this.ground(x, z), hind = i < 2;
    if (left <= dt * 1.01) { Object.assign(f, { down: true, x: [x, 0, 0], z: [z, 0, 0], y: [g, 0, 0], until: undefined, to: undefined, high: undefined, goal: undefined, stiff: undefined, via: undefined }); return; }
    const q = f.via, by = q && q.at - this.t > dt * 1.01 ? q.at - this.t : 0; f.down = false; if (q && by) (f.x = way(f.x, [q.x, q.vx, 0], by, dt)), (f.z = way(f.z, [q.z, q.vz, 0], by, dt)); else (f.x = way(f.x, [x, 0, 0], left, dt)), (f.z = way(f.z, [z, 0, 0], left, dt));
    // (up over a hill of its own, and the ground there as it nears it)
    const top = lift * Math.sin(Math.PI * s ** 0.85) ** 1.3, was = f.y[0], here = Math.max(this.ground(f.x[0], f.z[0]), lerp(was, g, 0)); void here; const y = lerp(was, Math.max(g, this.ground(f.x[0], f.z[0])) + top, 1 - Math.exp(-dt * lerp(26, 60, s))); f.y = [y, (y - was) / dt, 0];
    f.lean += (6 + 34 * sm(0.55, 1, s) - 78 * fold * Math.sin(Math.PI * s ** 0.7) ** 1.5 - f.lean) * (1 - Math.exp(-dt * 40)); f.fold += (fold * Math.sin(Math.PI * clamp(s * 1.06) ** 0.8) ** 1.4 - f.fold) * (1 - Math.exp(-dt * 40)); void hind;
  }
  /** Every bone as it is now, about `at` (x ahead, y up, z to its right). */
  bones(): Joint[] {
    const { rig: R, over: o } = this, { b } = R, [gw, gt, gg] = this.g, at = this.at, w = this.phase * TAU, L = this.L, go = sm(0, 0.35 * Math.sqrt(G * L), this.v) * this.sways, J: Joint[] = [], breath = Math.sin(this.t * 1.9 + this.seed);
    // how the gait carries it: as the artist's walk and run have it; a trot swings twice in a stride
    const r = b.run, pitch = go * (gw * 0.8 * Math.sin(2 * w + 0.6) + gt * 0.6 * Math.sin(2 * w + 2) + gg * r.rock * Math.cos(w - 0.12 * TAU)), rise = go * (gw * 0.008 * L * Math.cos(2 * w - 0.4) + gt * (0.022 * L * Math.cos(2 * w - 0.9 * TAU) - 0.02 * L) + gg * (r.rise * Math.cos(w - 0.9 * TAU) - 0.045 * L + (r.up ?? 0))) + (1 - go) * (0.7 * (b.tall ?? 0) + 0.0016 * L * breath), bow = 1 + go * gg * (r.bow * (0.15 + Math.cos(w - 0.9 * TAU)) - 1) + o.bow;
    // (who speeds up sits into the haunches, who brakes too, and the shoulders come up or down)
    const push = clamp(this.a / 6, -1, 1), low = [o.low[0] + 0.05 * L * Math.max(0, push) + 0.09 * L * Math.max(0, -push) * sm(1, 4, this.v), o.low[1] + 0.05 * L * Math.max(0, -push) * sm(1, 4, this.v)];
    const hy = this.hg.x - at.y + rise + o.up - low[0], fy = this.fg.x - at.y + rise + o.up - low[1], tilt = Math.atan2(fy - hy, this.D) + (pitch + o.pitch) * DEG, roll = this.bank.x + o.roll * DEG, half = this.D / 2, up = o.rear * DEG, stands = tilt + up, mid = (R.at[0] + R.at[2]) / 2 - half * (Math.cos(tilt) - Math.cos(stands)), my = (hy + fy) / 2 + half * (Math.sin(stands) - Math.sin(tilt)), curve = bow * DEG, y0 = R.back;
    // the trunk in three, bent up and down by its bow and aside by the turn it is in
    const d = this.bend.x, station = (x: number): Joint => { const u = (x - (R.at[0] + R.at[2]) / 2) / half, lean = stands - curve * u, y = my + y0 + Math.sin(stands) * u * half + (curve * half) / 6 - (curve * half * u * u) / 2, z = (-d * half * (1 - u * u)) / 2; return { p: [mid + Math.cos(stands) * u * half, y, z], r: turned(lean, d * u, roll) }; };
    for (const x of R.at) J.push(station(x));
    // (a cat's shoulder blades: up beside its back, now one, now the other, most when it creeps)
    if (b.fore.blade) { const c = J[CHEST], k = 0.35 + 0.65 * clamp(o.low[1] / (0.12 * L)), a = Math.atan2(b.fore.blade * this.bears.x * k, 2 * b.fore.z), s = station(R.at[2]), t = turned(Math.atan2(s.r[0][1], Math.hypot(s.r[0][0], s.r[0][2])), Math.atan2(s.r[0][2], s.r[0][0]), roll - a); c.r = t; c.p = [c.p[0], c.p[1] + 0.5 * b.fore.blade * k * (0.4 + 0.6 * Math.abs(this.bears.x)), c.p[2]]; }
    const on = (k: number, q: V3): V3 => add(J[k].p, by(J[k].r, sub(q, [R.at[k], y0, 0])));
    // the neck: it leaves the body its own way and bends to where it is carried (as in the kit, `frame`)
    { const yaw0 = d, wag = go * (gw * 3 * Math.sin(2 * w - 0.8) + gg * -0.9 * r.rock * Math.cos(w - 0.2 * TAU)), nod = go * (gw * 2 * Math.sin(2 * w - 1.4) + gg * -0.5 * r.rock * Math.cos(w - 0.26 * TAU)), calm = 1 - 0.85 * o.much, to = (this.neck.x + wag * calm) * DEG, lie = b.neck.lie * DEG + stands - curve, laid = o.tilt * DEG, from = lerp(lie, to, 0.3), turn = this.turn.x * DEG, K = 12, l = b.neck.long / K; let q = on(CHEST, [b.neck.at[0], b.neck.at[1], 0]); const fell = sm(20, 80, Math.abs(o.roll)), roll2 = (e: number) => roll * lerp(0.5 * (1 - e), 1, fell);
      for (let i = 0; i <= K; i++) { const e = i / K; if (i % 4 === 0) J[NECK + i / 4] = { p: q, r: turned(lerp(from, to, sm(0, 0.85, e)), yaw0 + turn * e, roll2(e) + laid * e) }; const s = (i + 0.5) / K, a = lerp(from, to, sm(0, 0.85, s)), t = yaw0 + turn * s; q = [q[0] + Math.cos(a) * Math.cos(t) * l, q[1] + Math.sin(a) * l, q[2] + Math.cos(a) * Math.sin(t) * l]; }
      J.push({ p: J[NECK + 3].p, r: turned((this.nose.x + nod * calm) * DEG, yaw0 + turn * 1.15, roll * sm(20, 80, Math.abs(o.roll)) + laid) }); }
    // the legs, each from its joint to where its foot is
    const C = Math.cos(at.yaw), S = Math.sin(at.yaw), own = (x: number, y: number, z: number): V3 => { const a = x - at.x, e = z - at.z; return [S * a + C * e, y - at.y, C * a - S * e]; };
    this.feet.forEach((f, i) => {
      const hind = i < 2, l = hind ? b.hind : b.fore, s = i % 2 ? -1 : 1, toe: V3 = f.held ?? own(f.x[0], f.y[0], f.z[0]), k = hind ? RUMP : CHEST, x0 = J[k].p[0] + (l.at[0] - R.at[k]), give = (hind ? 0.06 : 0.2) * clamp(toe[0] - x0, -0.6 * L, 0.6 * L), top = on(k, [l.at[0] + give, l.at[1], 0.72 * l.z * s]), q = near(at.yaw, f.yaw), ahead: V3 = f.held ? J[k].r[0] : [Math.cos(q), 0, Math.sin(q)], right: V3 = f.held ? J[k].r[2] : [-Math.sin(q), 0, Math.cos(q)];
      J.push(...bonesOfLeg(legOf(b, hind, top, toe, f.lean, f.fold, right, ahead), right));
    });
    const out = lifted(R, this.tail.x), root = on(RUMP, R.tail.at), rest = clamp(1.25 * this.tail.x), curl = (k: number) => (R.tail.hang ? R.tail.back + (R.tail.bent?.[k] ?? 0) - (R.tail.hang[k] * (1 - rest) + (1.08 + 0.16 * k * Math.sin(this.t * 1.1 + this.seed)) * rest) : (R.tail.bent?.[k] ?? 0) * clamp(1.6 * this.tail.x - 0.1)), swung = (k: number): M3 => turned(curl(k) + out * (1 + 0.1 * k * this.tail.x) + tilt * 0.6 + up * 0.35 + 0.09 * k * Math.sin(w - k) * go, -d - (0.07 + 0.05 * k) * Math.sin(w - 0.8 * k) * go, roll); J.push(...tailed(R, root, [swung(0), swung(1), swung(2), swung(3)])); { const f = sm(0.9, 2.4, this.v / Math.sqrt(G * L)), l = 0.17 * L * f, u = this.t * 11 + this.seed; J.push(...hangs(b, J, [-l * (1 + 0.25 * Math.sin(u)), l * (0.35 + 0.4 * Math.sin(u * 0.8 + 1)), l * 0.35 * Math.sin(u * 1.3)])); } { const n = o.nose4 ?? [-78, -90, -96, -80]; J.push(...nosed(R, J[NECK + 4], n.map((q, k) => (q + (3 + 2 * k) * Math.sin(this.t * 1.3 + this.seed - 0.7 * k) + go * (3 + 2.5 * k) * Math.sin(2 * w - 0.9 * k)) * DEG), ((o.nose4aside ?? 0) + (6 + 5 * go) * Math.sin(this.t * 0.8 + this.seed)) * DEG)); }
    return J;
  }
}
/** Where each foot stands under one who rests (of a leg's length ahead of its joint): no two side by side. */
export const STANCE = [-0.06, 0.08, 0.06, -0.07];
