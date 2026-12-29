// One animal of a scene: somebody on four legs (four.ts) with what they do beside going somewhere, drawn as large as the herds draw its kind, remembered long enough to be asked where it was a moment ago.
// A scene tells it where to go (`go`), and what it is at (`is`: stalking, grazing, looking...); what is one deed is asked for by name (`leap`, `fall`, `lie`). Everything goes over softly into everything else: no pose is ever set, only aimed at.
import { type Build, frame, poseAt } from "../../concept/models/beast-kit";
import type { Moment } from "../herd";
import { clamp, lerp } from "../motion/steer/gaits";
import { Four, GAITS, STANCE, Soft } from "./four";
import { COUNT, type V3, matrices, rigOf } from "./rig";
const G = 9.81, DEG = Math.PI / 180, TAU2 = 2 * Math.PI, sm = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, near = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** What it is at while it goes or stands. */
export type Is = "goes" | "grazes" | "looks" | "stalks" | "charges" | "howls" | "feeds" | "pants" | "sniffs" | "butts" | "drinks" | "roars" | "shakes" | "proud" | "sits" | "grooms" | "necks" | "suckles" | "listens" | "crouches" | "rubs" | "swims";
/** Neck and nose of one who stands brow to brow (degrees up from level). */
export const BUTTS: Record<string, [number, number]> = { stag: [-14, -84], caribou: [-20, -80], oryx: [-18, -92], bison: [-42, -84], muskox: [-22, -74], ibex: [4, -72], bighorn: [2, -66], buffalo: [-24, -78], cow: [-26, -80], wildebeest: [-28, -84], gazelle: [-16, -84], pronghorn: [-16, -84], goat: [0, -70], elephant: [4, -62], camel: [26, -34] };
/** The steps a scene is worked out in (s), and every how many of them its bones are kept. */
export const TICK = 1 / 60, KEEP = 2;
interface Kept { t: number; x: number; z: number; y: number; yaw: number; v: number; M: Float32Array<ArrayBuffer> }
const AIMS = ["lowH", "lowF", "up", "pitch", "bow", "roll", "neck", "nose", "turn", "much", "tail", "tailMuch", "rear", "brace", "tilt", "splay"] as const;
const NONE = new Float32Array(0);
export class Body {
  readonly four: Four; is: Is = "goes"; t = 0; /** What it looks at (world), if at anything. */ eyes?: { x: number; z: number; y?: number };
  readonly end = { x: 0, z: 0 }; private n = 0; private kept: Kept[] = []; private spare: Float32Array<ArrayBuffer>[] = []; private turnOf = 0; private aims: Record<(typeof AIMS)[number], Soft>; private readonly grass: { neck: number; nose: number; pitch: number; low: number }; private readonly root: number;
  /** A deed that has the body to itself: how far on it is (s of its own), and what it does each step; true: it is over. */ private deed?: { name: string; t: number; step(t: number, dt: number): boolean };
  /** How much it lies (0: stands, 1: lies), and where it is going with that. */ private lies = 0; private lay = 0; private from?: V3[];
  /** Lies there for good. */ down = false;
  constructor(readonly kind: string, readonly b: Build, readonly size: number, x: number, z: number, yaw: number, readonly height: (x: number, z: number) => number = () => 0, readonly seed = 1) {
    this.root = Math.sqrt(size); this.four = new Four(rigOf(b), (a, c) => height(a * size, c * size) / size, seed); this.four.put(x / size, z / size, yaw); this.four.wish.yaw = yaw;
    this.wide = 1.05 * size * Math.max(...b.trunk.map((q) => q[2])); this.heavy = (size * b.hind.at[1]) ** 3; const g = poseAt({ ...b, rests: false }, "graze", 0); this.grass = { neck: g.neck, nose: g.nose, pitch: g.pitch, low: -g.rise };
    const w = { lowH: 5, lowF: 5, up: 30, pitch: 6, bow: 7, roll: 7, neck: 5, nose: 6, turn: 6, much: 5, tail: 4, tailMuch: 4, rear: 9, brace: 5, tilt: 7, splay: 5 }; this.aims = Object.fromEntries(AIMS.map((k) => [k, new Soft(0, w[k])])) as typeof this.aims;
  }
  /** Where its shoulders are, how fast it goes and which way (world). */
  get x() { return this.four.x * this.size; } get z() { return this.four.z * this.size; } get v() { return this.four.v * this.root; } get yaw() { return this.four.yaw; } get mid() { const a = this.four.at; return { x: a.x * this.size, z: a.z * this.size }; }
  /** How long it is, from the hips to the shoulders (m). */ get long() { return this.four.D * this.size; }
  /** Busy with a deed of its own. */ get busy() { return this.deed?.name; } get lying() { return this.lies > 0.02 || this.lay > 0; }
  /** Which way its body lies; half its breadth (m); how heavy it is against others (by its size). */ get lie() { return this.four.back; } readonly wide: number; readonly heavy: number; /** Whom it goes through just now, as one who has hold of another. */ passes?: Body; /** Whom it goes for, and so does not step aside for. */ seeks?: Body; /** How it steps aside just now (radians to its right), and how much it slows for that. */ aside = 0; slows = 1;
  /** How fast it goes up or down in a leap (its own m/s). */ private climbs = 0;
  private firm?: [number, number, number];
  /** Up a wall or down one nobody goes, whatever they were told: they stop before it. */
  holds() { const f = this.four, y = this.height(this.x, this.z), g = this.firm; if (g && !this.busy) { const d = Math.hypot(this.x - g[0], this.z - g[1]); if (d < 2 && Math.abs(y - g[2]) > 0.5 + 2.2 * d) { f.x = g[0] / this.size; f.z = g[1] / this.size; f.v = 0; f.a = 0; return; } } this.firm = [this.x, this.z, y]; }
  /** It is pushed aside (m in this step, world): its feet stay and follow as they step. A body that heavy gives way softly, not in jerks. */ shove(x: number, z: number) { this.push[0] += x; this.push[1] += z; } private push = [0, 0]; private gives = [0, 0];
  /** So fast (m/s), that way (radians from north toward east). */
  go(v: number, yaw = this.four.wish.yaw) { this.four.wish.v = v / this.root; this.four.wish.yaw = yaw; }
  /** Its walk, and its gallop as the artist made it (m/s). */ get walks() { return (this.b.walk.stride / this.b.walk.seconds) * this.root; } get runs() { return (this.b.run.stride / this.b.run.seconds) * this.root; }
  /** It lies down, its legs folded, or gets up. */ rest(on: boolean) { if (on !== this.lay > 0) (this.lay = on ? 1 : 0), on && this.lies < 0.02 && (this.from = undefined); }
  step() {
    const f = this.four, dt = TICK / this.root, L = f.rig.leg, c = this.b.carry, u = clamp(f.v / Math.sqrt(G * L)), still = 1 - sm(0.05, 0.3, u), say = (o: Partial<Record<(typeof AIMS)[number], number>>) => { for (const k of AIMS) this.aims[k].to(o[k] ?? 0, dt); }; this.t += TICK;
    // looking somewhere: how far the head has to turn for it, and how much of that a neck gives
    let turn = 0, lift = 0; if (this.eyes) { const a = f.at, d = near(a.yaw, Math.atan2(this.eyes.x / this.size - a.x, this.eyes.z / this.size - a.z)); turn = clamp(d / DEG, -75, 75) * (1 - 0.35 * u); lift = clamp((this.eyes.y ?? 0) * 4, -20, 20); }
    { const k = 1 - Math.exp(-TICK * 17); this.gives = this.gives.map((v, i) => v + (this.push[i] / TICK - v) * k); this.push = [0, 0]; f.x += (this.gives[0] * TICK) / this.size; f.z += (this.gives[1] * TICK) / this.size; }
    const slow = Math.sin(this.t * 0.7 + this.seed * 3), I = this.is;
    if (I === "grazes") { const g = this.grass, down = still > 0.4 || u < 0.3 ? 1 : 0; say({ pitch: g.pitch * down, bow: down, lowH: g.low * down, lowF: g.low * down, much: 1, neck: g.neck + 2.5 * Math.max(0, Math.sin(this.t * 5 + this.seed)) ** 2, nose: g.nose + (c.tug ?? 9) * Math.max(0, Math.sin(this.t * 5 + this.seed)) ** 2, turn: 13 * slow, tail: 0.08, tailMuch: 1 }); }
    else if (I === "feeds") { const g = this.grass, tug = Math.max(0, Math.sin(this.t * 6.1 + this.seed * 2)) ** 3; say({ pitch: g.pitch * 0.8 + 3 * tug, lowH: 0.02 * L + 0.05 * L * tug, lowF: 0.12 * L, much: 1, neck: g.neck + 16 + 9 * tug, nose: g.nose + 14 * tug, turn: 10 * slow + 14 * tug * Math.sin(this.t * 11), tail: 0.25, tailMuch: 1 }); }
    else if (I === "stalks") say({ lowH: 0.13 * L, lowF: 0.2 * L, much: 1, neck: c.walk[0] - 16, nose: c.walk[1] + 8, turn, tail: 0.12, tailMuch: 1 });
    else if (I === "charges") say({ lowF: 0.05 * L, much: 1, neck: c.run[0] - 22, nose: c.run[1] - 22, turn: turn * 0.5, tail: 0.8, tailMuch: 0.6 });
    else if (I === "howls") say({ lowH: 0.05 * L, much: 1, neck: 62 + 4 * slow, nose: 58, turn, tail: 0.05, tailMuch: 1 });
    else if (I === "looks") say({ much: 0.9, neck: c.look[0] + lift, nose: c.look[1] + lift * 0.5, turn, tail: 0.02, tailMuch: 0.5 });
    else if (I === "sniffs") say({ lowF: 0.08 * L, pitch: -2, much: 1, neck: lerp(c.walk[0], this.grass.neck, 0.6), nose: lerp(c.walk[1], this.grass.nose, 0.5), turn: turn + 9 * slow, tail: 0.2, tailMuch: 1 });
    else if (I === "pants") say({ much: 1, neck: c.walk[0] - 4 + 2.4 * Math.sin(this.t * 13), nose: c.walk[1] - 6 + 2 * Math.sin(this.t * 13 + 1), turn, tail: 0.05, tailMuch: 1, lowF: 0.02 * L + 0.006 * L * Math.sin(this.t * 13) });
    // (head to head: brow to the front, feet set back, the haunches down behind it)
    else if (I === "butts") { const m = BUTTS[this.kind] ?? BUTTS.stag, q = this.strain; say({ lowH: 0.07 * L + 0.05 * L * q, lowF: 0.09 * L + 0.03 * L * q, much: 1, neck: m[0] + 5 * q + 3 * Math.sin(this.t * 3.1 + this.seed), nose: m[1] + 4 * Math.sin(this.t * 2.3 + this.seed), turn: 11 * Math.sin(this.t * 1.7 + this.seed * 5), tilt: 13 * Math.sin(this.t * 2.2 + this.seed * 3), brace: (0.1 + 0.14 * q) * L, tail: 0.3, tailMuch: 1 }); }
    else if (I === "roars") say({ much: 1, neck: c.look[0] * 0.4 + 6, nose: 24 + 5 * Math.sin(this.t * 17), turn, lowH: 0.03 * L, bow: 5, tail: 0.3, tailMuch: 1 });
    else if (I === "proud") say({ much: 1, neck: c.look[0] + 9, nose: c.look[1] - 10, turn, tail: 0.45, tailMuch: 1 });
    else if (I === "shakes") { const q = Math.sin(this.t * 27); say({ much: 1, neck: c.walk[0], nose: c.walk[1], roll: 9 * q, tilt: 30 * Math.sin(this.t * 27 - 1.2), tail: 0.3 + 0.2 * q, tailMuch: 1 }); }
    // (a giraffe's neck swung at the other: `swing` -1 drawn back, 1 against it; `beside`: on which side that one stands)
    else if (I === "necks") { const q = this.swing, back = clamp(-q), hit = clamp(q); say({ much: 1, neck: 60 - 16 * back - 38 * hit, nose: -20 + 10 * back - 22 * hit, turn: this.beside * (72 * hit - 62 * back), tilt: this.beside * (18 * hit - 10 * back), roll: this.beside * (-3 * back - 4 * hit), lowF: 0.03 * L * hit, tail: 0.3, tailMuch: 1 }); }
    // (its muzzle up under its mother, butting now and then, the tail going)
    else if (I === "suckles") { const q = Math.max(0, Math.sin(this.t * 2.3 + this.seed)) ** 6; say({ much: 1, lowF: 0.06 * L, neck: 6 + 9 * q, nose: 26 + 10 * q, turn, tail: 0.3 + 0.3 * Math.sin(this.t * 19), tailMuch: 1 }); }
    // (flat on the ground, ears back: it hopes nobody has seen it)
    else if (I === "crouches") say({ much: 1, lowH: 0.36 * L, lowF: 0.42 * L, bow: 6, neck: -4, nose: -8, tail: 0, tailMuch: 1 });
    // (against a trunk: up and down, side to side)
    else if (I === "rubs") { const q = Math.sin(this.t * 4.2); say({ much: 1, neck: c.look[0] - 6, nose: 14 + 6 * q, roll: 7 * q, lowH: 0.05 * L * (1 + q), pitch: 2 * Math.sin(this.t * 4.2 + 1), tail: 0.2, tailMuch: 1 }); }
    // (to the back in the water, the head held out of it)
    else if (I === "swims") say({ much: 1, lowH: 0.24 * L, lowF: 0.15 * L, pitch: 3, neck: c.walk[0] + 14 + 2 * Math.sin(this.t * 4), nose: c.walk[1] + 12, turn, tail: 0.3, tailMuch: 0.6 });
    // (still, all ears for what moves under the grass)
    else if (I === "listens") say({ much: 1, lowH: 0.05 * L, neck: c.walk[0] + 6, nose: -38, tilt: 14 * Math.sin(this.t * 1.7 + this.seed), turn, tail: 0.35, tailMuch: 1 });
    // (its chin over the other's back, nibbling)
    else if (I === "grooms") say({ much: 1, neck: 14 + 3 * slow, nose: -44 + 7 * Math.sin(this.t * 13) * Math.max(0, Math.sin(this.t * 1.1 + this.seed)), turn: turn * 0.45, tail: 0.1 + 0.06 * slow, tailMuch: 1 });
    // (on its haunches: the hind legs folded under it, the fore legs straight; `howling`: head thrown back)
    else if (I === "sits") { const q = this.howling ? 1 : 0; say({ lowH: 0.5 * L, lowF: -0.015 * L, bow: 16, much: 1, neck: lerp(c.look[0] - 6, 66 + 3 * slow, q), nose: lerp(c.look[1], 60, q), turn: q ? 0 : turn, tail: 0.95, tailMuch: 1, brace: -0.27 * L }); }
    else if (I === "drinks") { const d = this.drinking(); say({ pitch: d.pitch, lowF: d.low, lowH: 0.02 * L, bow: 2, much: 1, splay: d.splay, neck: d.neck + 1.2 * Math.sin(this.t * 6), nose: d.nose, tail: 0.1 + 0.1 * slow, tailMuch: 1 }); }
    else say(this.eyes ? { much: 0.55, neck: lerp(c.walk[0], c.run[0], u), nose: lerp(c.walk[1], c.run[1], u), turn } : {});
    if (this.deed && this.deed.step((this.deed.t += dt), dt)) this.deed = undefined;
    const A = this.aims, o = f.over; (o.low[0] = A.lowH.x), (o.low[1] = A.lowF.x), (o.pitch = A.pitch.x), (o.bow = A.bow.x), (o.roll = A.roll.x), (o.neck = A.neck.x), (o.nose = A.nose.x), (o.turn = A.turn.x), (o.much = clamp(A.much.x)), (o.tail = A.tail.x), (o.tailMuch = clamp(A.tailMuch.x)), (o.rear = A.rear.x), (o.brace = A.brace.x), (o.tilt = A.tilt.x), (o.splay = A.splay.x); o.nose4 = this.nose4.map((q, i) => q.to(this.nosing[i], dt)); o.nose4aside = this.nose4side.to(this.noseSide, dt); const up = o.up; o.up = 0; this.extra?.(o); this.climbs = (o.up - up) / dt;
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
  /** An elephant's trunk: how each quarter is to lean (degrees up from level, -90 hangs straight down, beyond -180 curled back to the mouth), and how far aside. */ nosing = [-78, -90, -96, -80]; noseSide = 0; private nose4 = [-78, -90, -96, -80].map((q, i) => new Soft(q, 5 - 0.4 * i)); private nose4side = new Soft(0, 4);
  /** Its next leap goes down nose first, as a fox's onto a mouse. */ dives = false;
  /** Head thrown back, as it sits or stands. */ howling = false;
  /** A giraffe's neck. */ swing = 0; beside: 1 | -1 = 1;
  /** How hard it pushes, head to head (0 to 1). */ strain = 0;
  /** Muzzle down to the water (m under or over the ground it stands on, its own size): the neck as far down as it goes, and the shoulders for the rest. */ water = 0; private drinks?: { pitch: number; low: number; neck: number; nose: number; splay: number; far: number };
  private drinking() { if (this.drinks) return this.drinks; const { b } = this.four.rig, L = this.four.rig.leg, h = b.head[b.head.length - 1], q = poseAt({ ...b, rests: false }, "graze", 0), long = this.kind === "giraffe" || this.kind === "elephant"; let low = 0, neck = q.neck, y = 1, far = 0; const nose = this.kind === "giraffe" ? -66 : long ? q.nose : Math.max(-85, q.nose - 6); for (let i = 0; i < 60 && y > this.water; i++) { if (this.kind === "giraffe") neck = Math.max(-62, 60 - i * 6); else neck = Math.max(-118, neck - 1); if (i > 8) low += 0.012 * L; const H = frame(b, { ...q, neck, nose, pitch: q.pitch - ((Math.atan2(low, this.four.D) / DEG) as number), rise: q.rise - low / 2 }).H; [far, y] = H(h[0], h[1]); if (low > (this.kind === "giraffe" ? 0.36 : 0.3) * L) break; } return (this.drinks = { pitch: q.pitch, low: low - q.rise, neck, nose, splay: this.kind === "giraffe" ? 0.42 * L : 0.25 * low, far: far - b.fore.at[0] }); }
  /** How far ahead of its shoulders its muzzle is when it drinks (m). */ get reaches() { return this.drinking().far * this.size; }
  /** It rises on its hind legs, stands there, and comes down again: so many degrees, for so long (s of the world), going on so far meanwhile (m); `then` as its fore feet, or its brow, come down. */
  rears(angle: number, hold: number, on = 0, then?: () => void, /** How far it steps in on its hind legs meanwhile (m). */ closer = 0, /** It rubs its back on what stands behind it. */ rubs = false) {
    if (this.deed || this.lying) return false; const f = this.four, L = f.rig.leg, b = f.rig.b, up = 0.42, h = hold / this.root, /* (as fast as such a body falls round its hind feet; whoever strikes throws himself down) */ down = on ? 0.3 : Math.max(0.3, 1.05 * Math.sqrt((2 * f.D * Math.sin(angle * DEG)) / G)), hard = Math.min(5, (f.D * angle * DEG * 1.8) / down), soft = Math.max(9, hard / (0.55 * L)); let own: Soft[][] | undefined, told = false, hops = 0, over = false; const fell: V3[] = []; const yaw = f.yaw, near1 = closer / this.size, W = 0.24, first = up * 0.75;
    this.deed = { name: "rears", t: 0, step: (t, dt) => {
      const s = t < up ? sm(0, up, t) : t < up + h ? 1 : 1 - clamp((t - up - h) / down) ** 1.8, e = Math.max(0, s), fall = clamp((t - up - h) / down); if (over) { /* (the shoulders sink, and take it up) */ const u = t - up - h - down, d = hard * u * Math.exp(-soft * u), k = 1 - clamp(u / 0.35); if (u >= 0.4) { this.extra = undefined; return true; } this.extra = (o) => { o.low[1] += d; o.low[0] += 0.4 * d; o.much = Math.max(o.much, k); o.neck = lerp(o.neck, on ? -26 : 30, k); o.nose = lerp(o.nose, on ? -74 : -28, k); }; return false; } f.wish.v = 0; f.held = true; own ??= this.own(); if (on && fall > 0 && fall < 1) { const v = on / this.size / down; f.x += Math.sin(yaw) * v * dt; f.z += Math.cos(yaw) * v * dt; }
      // (one hind foot after the other, half the way each time)
      if (near1 > 0.05) { if (t > first && t < first + 4 * W) { const v = near1 / (4 * W); f.x += (Math.sin(yaw) * v + Math.cos(yaw) * v * 0.3) * dt; f.z += (Math.cos(yaw) * v - Math.sin(yaw) * v * 0.3) * dt; } if (hops < 4 && t > first + hops * W) { const q = f.feet[hops % 2], k = hops < 2 ? 0.55 : 0.45; Object.assign(q, { down: false, from: f.t, until: f.t + W * 0.95, to: { x: q.x[0] + (Math.sin(yaw) + 0.3 * Math.cos(yaw)) * near1 * k, z: q.z[0] + (Math.cos(yaw) - 0.3 * Math.sin(yaw)) * near1 * k }, high: 0.09 * L, stiff: true }); hops++; } }
      this.extra = (o) => { o.rear += angle * e; o.low[0] += 0.16 * L * Math.sin(Math.PI * clamp(t / up)) + 0.05 * L * e; o.neck = lerp(o.neck, on ? 34 - 60 * fall : 48, e > 0 ? sm(0, 0.5, e + fall) : 0); o.nose = lerp(o.nose, on ? -48 - 26 * fall : -28, sm(0, 0.5, e + fall)); o.much = Math.max(o.much, sm(0, 0.3, e + fall)); o.tail = 0.5; o.tailMuch = 1; if (rubs) { const q = Math.sin(t * 5.2) * e; o.low[0] += 0.09 * L * (1 + q); o.low[1] += 0.09 * L * (1 + q); o.roll += 5 * Math.sin(t * 2.6) * e; o.nose += 16 * e; o.neck += 12 * e; } };
      // the hind feet stay; the fore feet go up with the chest, folded, and paw the air
      const a = angle * e * DEG, half = f.D, at = f.at, C = Math.cos(at.yaw), S = Math.sin(at.yaw); f.feet.forEach((q, i) => { if (i < 2) { if (on && fall > 0) { const g = this.own()[i]; void g; } return; } const l = b.fore, side = (i % 2 ? -1 : 1) * l.z * 0.8, paw = Math.sin(t * 9 + i * 2.2) * e, x = f.rig.at[0] + Math.cos(a) * half + Math.sin(a) * 0.05 * L + (0.3 + 0.12 * paw) * L * e + 0.03 * L, y = Math.max(0, Math.sin(a) * half + (1 - 0.55 * e) * 0 + 0.28 * L * e * (1 + 0.3 * paw)), w = 13; if (fall > 0) { /* (down with them, ahead of the chest) */ const p = (fell[i] ??= [...q.held!] as V3), k = sm(0, 0.94, fall); q.held = [lerp(p[0], f.rig.at[0] + 2 * half + 0.12 * L, k), lerp(p[1], 0, k), lerp(p[2], side, k)]; q.lean += (24 - q.lean) * (1 - Math.exp(-dt * 12)); q.fold += (0 - q.fold) * (1 - Math.exp(-dt * 12)); return; } q.held = [own![i][0].to(x, dt, w), Math.max(0, own![i][1].to(y, dt, w + 8 * fall)), own![i][2].to(side, dt, w)]; q.lean += ((-50 * e + 24 * (1 - e)) - q.lean) * (1 - Math.exp(-dt * 16)); q.fold += (0.62 * e - q.fold) * (1 - Math.exp(-dt * 16)); }); void C; void S;
      if (fall >= 0.92 && !told) (told = true), then?.();
      if (t >= up + h + down) { over = true; f.held = false; const g = f.at, c = Math.cos(g.yaw), z = Math.sin(g.yaw); f.feet.forEach((q, i) => { if (i < 2 || !q.held) return; const [x, , r] = q.held, wx = g.x + z * x + c * r, wz = g.z + c * x - z * r; Object.assign(q, { held: undefined, down: true, x: [wx, 0, 0], z: [wz, 0, 0], y: [f.ground(wx, wz), 0, 0], yaw: g.yaw }); }); } return false;
    } }; return true;
  }
  /** It rolls on its back: down as if to lie, over on that side, all four legs in the air, back again, so many times; then it gets up. */
  rolls(times: number, side: 1 | -1, dust?: (x: number, z: number) => void) {
    if (this.deed || this.lying) return false; const f = this.four, L = f.rig.leg, b = f.rig.b, wide = Math.max(...b.trunk.map((q) => q[2])), deep = Math.max(...b.trunk.map((q) => Math.max(q[3], q[4]))), T1 = 1.5, T2 = 1.15 * times, T3 = 1.5, p1 = poseAt({ ...b, rests: true }, "raise", 0); let own: Soft[][] | undefined; const yaw = f.yaw;
    this.deed = { name: "rolls", t: 0, step: (t, dt) => {
      f.wish.v = 0; if (!own && (f.v > 0.05 || !f.feet.every((q) => q.down))) { this.deed!.t = 0; return false; } own ??= this.own(); f.held = true; f.v = 0; f.yaw = yaw;
      const d = sm(0, T1, t) * (1 - sm(T1 + T2, T1 + T2 + T3, t)), u = clamp((t - T1 * 0.8) / T2), slow = 0.45 / T2, on = sm(0, slow, u) * (1 - sm(1 - slow, 1, u)), r = on * (100 + 62 * Math.sin(u * times * TAU2 - 0.9)), a = side * r, up = Math.abs(Math.sin(a * DEG)), over = clamp(r / 180);
      // (how low its back's line is: lying on its folded legs, on its side, on its back)
      const low = lerp(-p1.rise, f.rig.back - lerp(wide, deep * 0.55, sm(0.55, 0.9, over)) * 0.96, sm(0.1, 0.45, over));
      this.extra = (o) => { o.low[0] = lerp(o.low[0], low, sm(0, 1, d)); o.low[1] = lerp(o.low[1], low, sm(0, 1, d * 1.12)); o.roll = a; o.bow += 4 * on * Math.sin(t * 5); o.pitch *= 1 - d; o.neck = lerp(o.neck, 8 + 14 * on * Math.sin(t * 4.2), d); o.nose = lerp(o.nose, -14, d); o.turn = lerp(o.turn, 20 * on * Math.sin(t * 4.2 + 1), d); o.much = Math.max(o.much, d); o.tail = 0.4; o.tailMuch = 1; };
      const C = Math.cos(a * DEG), S = Math.sin(a * DEG); f.feet.forEach((q, i) => { const hind = i < 2, l = hind ? b.hind : b.fore, s = i % 2 ? -1 : 1, g = p1.feet[i], kick = 0.13 * L * Math.sin(t * 8.5 + i * 1.9) * on, fx = l.at[0] + lerp(g.x + (hind ? -0.04 : 0.03) * l.at[1], (hind ? 0.16 : 0.1) * L + kick, on), fy = -lerp(f.rig.back + p1.rise - g.y, 0.74 * L + kick * 0.5, on), fz = lerp((l.z + (g.out ?? 0)) * s, l.z * s * 0.8, on), y0 = f.rig.back - low, m = own![i];
        // (its feet turn with the body)
        const y = y0 + fy * C - fz * -S * 0 + (fz * -S), z = fz * C + fy * S * 1, w = 10; if (d < 0.02 && t > T1) return; const k = sm(0.0, 0.5, d), stand: V3 = [l.at[0] + STANCE[i] * L + (hind ? -0.04 : 0.03) * l.at[1], 0, l.z * s]; q.held = [m[0].to(lerp(stand[0], fx, k), dt, w), Math.max(0, m[1].to(lerp(0, y, k), dt, w)), m[2].to(lerp(stand[2], z, k), dt, w)]; q.lean += (lerp(24, on > 0.3 ? -10 : g.lean, k) - q.lean) * (1 - Math.exp(-dt * 9)); q.fold += (lerp(0, lerp(g.fold, 0.35, on), k) - q.fold) * (1 - Math.exp(-dt * 9)); }); void up;
      if (on > 0.4 && dust && Math.sin(t * 5) > 0.6) dust(this.mid.x, this.mid.z);
      if (t >= T1 + T2 + T3 + 0.25) { this.extra = undefined; f.held = false; const g = f.at, c = Math.cos(g.yaw), n = Math.sin(g.yaw); f.feet.forEach((q) => { if (!q.held) return; const [x, , r2] = q.held, wx = g.x + n * x + c * r2, wz = g.z + c * x - n * r2; Object.assign(q, { held: undefined, down: true, x: [wx, 0, 0], z: [wz, 0, 0], y: [f.ground(wx, wz), 0, 0], yaw: g.yaw, lean: 24, fold: 0 }); }); return true; } return false;
    } }; return true;
  }
  /** A blow on its brow: head and shoulders give, the whole body with them, and come back. */
  jolt(much = 1) { const A = this.aims; A.neck.v -= 260 * much; A.nose.v -= 200 * much; A.lowF.v += 1.6 * much * this.four.rig.leg; A.bow.v += 60 * much; this.four.v *= 0.2; this.four.a = 0; }
  /** It springs: `far` metres ahead, `high` metres up at the middle of it (its own size's metres times `size`), gathering itself first if it has the time. */
  leap(far: number, high: number, then?: () => void, stiff = false, /** Onto somebody: it steers for the flank as it flies, as far as a body can, and `hits` when it is there (not at all, if that one got away). */ onto?: { body: Body; hits: () => void }) {
    if (this.deed || this.lying) return false; /* (not over an edge) */ { const y = this.height(this.x, this.z), S = Math.sin(this.yaw), C = Math.cos(this.yaw), d = Math.max(far, 0.6 * this.v) + 1.5; for (const e of [0.5, 1]) if (Math.abs(this.height(this.x + S * d * e, this.z + C * d * e) - y) > 0.7 + 0.6 * d * e) return false; }
    const f = this.four, L = f.rig.leg, h = high / this.size, up = Math.sqrt(2 * G * h), T = (2 * up) / G, v = Math.max(f.v, far / this.size / T), fast = f.g[2] > 0.5 && f.v > 2, lands = GAITS[2].land, round = f.round;
    // (it sinks, and its legs throw it up from there: as fast as it flies off, no faster at once. At a gallop it goes off its hind feet, so it runs on till they come down)
    const push = Math.min((2 * Math.min(0.24 * L, 0.09 * up)) / up, fast ? Math.max(0.07, (1.5 * f.reach(0)) / f.v) : 9), dip = (up * push) / 2, soon = fast ? Math.min(...[0, 1].map((i) => { const u = (((lands[i] - f.phase) % 1) + 1) % 1; return (u > 0.94 ? 0 : u) * round; })) : 0, sink = fast ? Math.max(0.07, soon) : 0.24, dips = fast ? 0.1 : 0.24, load = sink + push, soft = Math.max(9, up / (0.6 * L));
    // each foot comes down where it is wanted next: the fore feet first, the hind feet when the gallop has them come
    const front = stiff ? T : 0.86 * T, hind = stiff ? T : fast ? Math.min(front + (((lands[0] - lands[2] + 1) % 1) || 1) * round, T + 0.32) : T * 1.02 + 0.03, till = (i: number) => (i > 1 ? front + (stiff ? 0 : fast ? (((lands[i] - lands[2] + 1.5) % 1) - 0.5) * round : 0.05 * (i - 2)) : hind + (stiff ? 0 : fast ? (((lands[i] - lands[0] + 1.5) % 1) - 0.5) * round : 0.05 * i));
    const dives = this.dives; let hit = false, dx = 0, dz = 0, ux = 0, uz = 0; let gone = false, landed = false, x0 = 0, z0 = 0, v0 = -1, yaw = f.yaw; const told = [false, false, false, false], plan: [number, number, number, number][] = [];
    this.deed = { name: "leap", t: 0, step: (t, dt) => {
      if (t < load) { if (t >= sink) { if (v0 < 0) v0 = f.v; f.v = lerp(v0, Math.max(v0, v), clamp((t - sink) / push)); f.a = 0; } this.extra = (o) => { const p = clamp((t - sink) / push), k = t < sink ? sm(sink - dips, sink, t) : 1 - p * p; o.low[0] += dip * k; o.low[1] += dip * k; o.pitch += (stiff ? 0 : 5) * p * p; }; return false; }
      const s = t - load;
      if (!gone) { gone = true; f.held = true; yaw = f.yaw; const u = Math.max(v0, v, f.v); f.v = u; f.a = 0; x0 = f.x + Math.sin(yaw) * u * (dt - s); z0 = f.z + Math.cos(yaw) * u * (dt - s); }
      const S = Math.sin(yaw), C = Math.cos(yaw), V = f.v, over = s >= T;
      // (once it is down it runs on, or brakes, on its own feet)
      if (!landed) { const u = over ? s - dt : s; if (onto) { let wx = 0, wz = 0, k1 = 5; if (!hit && s < 0.92 * T) { const o = onto.body, z = this.size, m = o.mid, lx = Math.sin(o.lie), lz = Math.cos(o.lie), hx = x0 + S * V * u + dx, hz = z0 + C * V * u + dz, rx = hx * z - m.x, rz = hz * z - m.z, side = rx * lz - rz * lx > 0 ? 1 : -1, on = clamp(rx * lx + rz * lz, -0.55 * o.long, 0.3 * o.long), gap = 0.75 * (o.wide + 0.4 * this.wide), ax = m.x + lx * on + lz * side * gap - hx * z, az = m.z + lz * on - lx * side * gap - hz * z, d = Math.hypot(ax, az);
        if (d < 0.35 * z) { hit = true; onto.hits(); } else { const left = Math.max(0.05, 0.78 * T - s), vx = ax / z / left + (o.v * Math.sin(o.yaw)) / this.root - S * V, vz = az / z / left + (o.v * Math.cos(o.yaw)) / this.root - C * V, k = Math.min(1, (0.75 * V) / Math.max(1e-6, Math.hypot(vx, vz))) * sm(0, 0.12, s); (wx = vx * k), (wz = vz * k), (k1 = 22); } }
        /* (never at once, neither there nor when it has hit) */ (ux += (wx - ux) * (1 - Math.exp(-dt * k1))), (uz += (wz - uz) * (1 - Math.exp(-dt * k1))); (dx += ux * dt), (dz += uz * dt); /* (its feet come down where it will be then) */ f.feet.forEach((g, i) => { const p = plan[i]; if (!p) return; if (g.to && g.until! - f.t > 0.12) { const l = g.until! - f.t; (g.to.x = p[0] + dx + ux * l), (g.to.z = p[1] + dz + uz * l); } if (g.via) { const l = Math.max(0, g.via.at - f.t); (g.via.x = p[2] + dx + ux * l), (g.via.z = p[3] + dz + uz * l), (g.via.vx = S * V + ux), (g.via.vz = C * V + uz); } }); }
        f.x = x0 + S * V * u + dx; f.z = z0 + C * V * u + dz; f.back += near(f.back, yaw) * 0.12; f.yaw = yaw; f.w = 0; }
      const y = Math.max(0, up * s - 0.5 * G * s * s), q = clamp(s / T);
      // fore feet: up at once, folded, then reached out for the ground; hind feet: they push till they are far behind, then come through under the belly. (Those that are in the air just then, too.)
      if (!landed) f.feet.forEach((g, i) => { const fore = i > 1, off = !g.down || fore ? 0 : 0.03 + 0.02 * i; if (told[i] || s < off) return; told[i] = true; plan[i] = [0, 0, 0, 0]; const l = fore ? this.b.fore : this.b.hind, d = (fore ? 0.42 : 0.3) * L, side = (i % 2 ? -1 : 1) * l.z * 0.8, on = V * till(i) + (fore ? 0 : -f.D) + d, ax = x0 + S * on + C * side, az = z0 + C * on - S * side; const w = till(i) - s, m = s + Math.max(0.42 * w, w - (stiff ? 0.12 : fore ? 0.2 : 0.24)), at = V * m + (fore ? 0 : -f.D) + (stiff ? 0 : fore ? 0.12 : -0.62) * L; Object.assign(g, { down: false, goal: undefined, via: { x: x0 + S * at + C * side, z: z0 + C * at - S * side, vx: S * V, vz: C * V, at: f.t + m - s }, stiff: stiff || undefined, from: f.t, until: f.t + (till(i) - s), to: { x: ax, z: az }, high: h * (stiff ? 0.92 : fore ? 1.05 : 0.95) + (stiff ? 0 : 0.1 * L) }); plan[i] = [g.to!.x, g.to!.z, g.via!.x, g.via!.z]; });
      this.extra = (o) => { const k = Math.max(0, 1 - q); o.up += y; o.low[0] -= 0.05 * L * Math.sin(Math.PI * q) ** 2; o.pitch += (stiff ? 0 : 5) * sm(0.7, 0, q) + (stiff ? 0 : 11) * Math.sin(Math.PI * clamp(q * 1.4)) * k - (stiff ? 2 : 9) * sm(0.55, 0.95, q) * sm(1.35, 0.95, s / T); if (dives) o.pitch -= 34 * sm(0.35, 0.95, q) * sm(1.45, 1, s / T), o.neck = lerp(o.neck, -46, sm(0.3, 0.9, q) * sm(1.45, 1.05, s / T)), o.much = Math.max(o.much, sm(0.3, 0.9, q)); o.bow += -9 * Math.sin(Math.PI * clamp(q * 1.6)) + 14 * sm(0.5, 0.9, q) * sm(1.5, 1, s / T); /* (and what it falls with, the legs take up) */ if (s > T) { const u = s - T, d = up * u * Math.exp(-soft * u); o.low[0] += d; o.low[1] += d; } };
      if (over && !landed) { landed = true; if (onto) f.v = Math.max(0, f.v + ux * S + uz * C); f.held = false; f.phase = Math.floor(f.phase) + (fast ? lands[2] + (T - front) / round : 0.62); then?.(); }
      if (s >= T + 0.45) { this.extra = undefined; return true; } return false;
    } }; return true;
  }
  /** Where its feet are, seen from itself, and how fast they go there: for deeds that move them freely (each comes to its place as on a spring). */
  private own(): Soft[][] { const f = this.four, a = f.at, C = Math.cos(a.yaw), S = Math.sin(a.yaw), vx = f.v; return f.feet.map((q) => { const x = q.x[0] - a.x, z = q.z[0] - a.z, u = q.down ? 0 : q.x[1], w = q.down ? 0 : q.z[1], s = [new Soft(S * x + C * z), new Soft(q.y[0] - a.y), new Soft(C * x - S * z)]; (s[0].v = S * u + C * w - vx), (s[1].v = q.down ? 0 : q.y[1]), (s[2].v = C * u - S * w); return s; }); }
  /** It is brought down: its fore end goes first, it rolls to that side (1: its right), slides, and lies. */
  fall(side: 1 | -1) {
    if (this.down) return; this.down = true; const f = this.four, L = f.rig.leg, v0 = f.v, yaw = f.yaw, wide = Math.max(...f.rig.b.trunk.map((q) => q[2])), sink = f.rig.back - wide * 0.92, T = 0.75, /* (brought down in the middle of a leap it flies on, and drops) */ was = { up: f.over.up, low: [...f.over.low], pitch: f.over.pitch, bow: f.over.bow }, rise = this.climbs; let from: Soft[][] | undefined;
    this.deed = { name: "fall", t: 0, step: (t, dt) => {
      const v = v0 * Math.max(0, 1 - t / (0.55 + 0.12 * v0)) ** 1.3, k = clamp(t / T); from ??= this.own(); f.held = true; f.v = v; f.a = 0; f.x += Math.sin(yaw) * v * dt; f.z += Math.cos(yaw) * v * dt; f.yaw = yaw; f.back += near(f.back, yaw) * 0.1;
      const r = sm(0.12, 1, k), kick = Math.exp(-t * 1.1) * Math.sin(t * 13);
      f.feet.forEach((q, i) => { const hind = i < 2, l = hind ? f.rig.b.hind : f.rig.b.fore, low = (i % 2 ? -1 : 1) === side, to: V3 = [l.at[0] + (hind ? -0.3 : 0.34) * L + 0.12 * L * (i % 2 ? 1 : -1) + 0.1 * L * kick * (i % 2 ? 1 : -1), low ? 0.05 * L : 0.05 * L + wide * 0.7, -side * (0.78 * L) + 0.06 * kick], m = from![i], e = sm(0, 0.85, k), air = 0.3 * L * Math.sin(Math.PI * e), w = lerp(5, 11, e); to[1] += air * (hind ? 0.7 : 0.4); q.held = [m[0].to(to[0], dt, w), m[1].to(to[1], dt, w), m[2].to(to[2], dt, w)]; q.lean += ((hind ? -10 : -25) - q.lean) * 0.1; q.fold += (0.3 - q.fold) * 0.1; });
      const q0 = 1 - sm(0, 0.45, k), high = Math.max(0, was.up + rise * t - 0.5 * G * t * t); this.extra = (o) => { o.up = high; o.roll = lerp(o.roll, side * 86, r); o.low[1] = lerp(was.low[1], sink, sm(0, 0.62, k)); o.low[0] = lerp(was.low[0], sink, sm(0.22, 1, k)); o.pitch = was.pitch * q0 - 5 * Math.sin(Math.PI * k); o.bow = was.bow * q0 + 6 * r; const n = sm(0.2, 1, k); o.neck = lerp(o.neck, -4 + 12 * kick, n); o.nose = lerp(o.nose, -8, n); o.turn = lerp(o.turn, side * 6 , n); o.much = 1; o.tailMuch = 1; o.tail = 0.3; };
      return false;
    } };
  }
  /** Nobody sees it (a scene is gone through beforehand, stage.ts): where it goes is kept, and no bones are worked out. */ blind = false;
  private keep() { const a = this.four.at, z = this.size, M: Float32Array<ArrayBuffer> = this.blind ? NONE : (this.spare.pop() ?? new Float32Array(COUNT * 12)); if (!this.blind) matrices(this.four.rig, this.four.bones(), M); this.kept.push({ t: this.t, x: a.x * z, z: a.z * z, y: a.y * z, yaw: this.kept.length ? this.kept[this.kept.length - 1].yaw + near(this.kept[this.kept.length - 1].yaw, a.yaw) : a.yaw, v: this.four.v * this.root, M }); while (this.kept.length > 44) { const { M } = this.kept.shift()!; if (M.length) this.spare.push(M); } this.end.x = a.x * z; this.end.z = a.z * z; }
  private told = Array.from({ length: 6 }, () => new Float32Array(COUNT * 12));
  /** How it is at a moment of the last second (s of the scene's own clock), curved between what was kept. */
  at(t: number): Moment {
    const K = this.kept, n = K.length, u = clamp((t - K[0].t) / (TICK * KEEP), 0, n - 1), i = Math.min(n - 2, Math.floor(u)), f = u - i, q = [K[Math.max(0, i - 1)], K[i], K[i + 1], K[Math.min(n - 1, i + 2)]], w = [f * (-0.5 + f * (1 - 0.5 * f)), 1 + f * f * (-2.5 + 1.5 * f), f * (0.5 + f * (2 - 1.5 * f)), f * f * (-0.5 + 0.5 * f)], sum = (k: "x" | "y" | "z" | "yaw" | "v") => w[0] * q[0][k] + w[1] * q[1][k] + w[2] * q[2][k] + w[3] * q[3][k], M = this.told[(this.turnOf = (this.turnOf + 1) % this.told.length)], yaw = sum("yaw");
    if (!this.blind) for (let j = 0; j < M.length; j++) M[j] = w[0] * q[0].M[j] + w[1] * q[1].M[j] + w[2] * q[2].M[j] + w[3] * q[3].M[j];
    return { x: sum("x"), z: sum("z"), y: sum("y"), dx: Math.sin(yaw), dz: Math.cos(yaw), v: sum("v"), clip: 0, u: 0, bones: M };
  }
  /** It has lived long enough to be asked. */ start(/** Its clock, if it is set somewhere else in the middle of a scene. */ t = 0) { this.t = t - 12 * TICK; (this.kept = []), (this.n = 0); for (let i = 0; i < 12; i++) this.step(); }
}
export { STANCE };
