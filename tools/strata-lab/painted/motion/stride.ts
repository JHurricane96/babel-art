// How somebody moves: every footfall is planned, and the whole body follows from the footfalls. (Until 2026-12-25 the three who walk before us ran in a round of 16 poses, the same at every step and for all of them; the owner: "I want the
// animations for jumping and running to be much more natural and smooth, this needs to be perfect as they'll be on screen for so much time. Some variations in gait ... so it doesn't look like a video game.")
//
// Nothing here goes round. `Walker` holds a list of contacts (which foot is on the ground, where, from when to when) that is planned some steps ahead, and `pose(t)` says at any moment where every joint is:
//   the hips    go over the feet: on an arc over the straight leg in a walk, sunk into the bent one in a run, and in the air as whatever flies does (a parabola, nothing else);
//   the legs    on the ground the foot does not move but rolls, over the heel and then the ball; in the air thigh and knee swing as those of people measured walking, running and sprinting do, fitted to where the foot left and will land;
//   the rest    answers: the hips turn with the stride, the shoulders against them, the arms swing late against the legs, the head stays where it looks, the pack comes after.
// Lengths are those of a body 1.75 m tall ("body metres"); `size` says how many metres of the world that is. Somebody larger moves more slowly, by the root of their size, as large bodies do.
// Directions: x east, y up, z north; a heading of 0 looks north, and grows toward east. In the body's own frame: x ahead, y up, z to the right.
export type V3 = [number, number, number];
const DEG = Math.PI / 180, clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * t * (t * (6 * t - 15) + 10); };
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a: V3) => Math.hypot(...a), norm = (a: V3): V3 => mul(a, 1 / (len(a) || 1));
/** Turn b to the way nearest to a. */
const near = (a: number, b: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** The path of least jerk from a place, a speed and an acceleration to others, `h` seconds later (a quintic); value at `t` from its beginning. */
function quint(h: number, p0: number, v0: number, a0: number, p1: number, v1: number, a1: number, t: number) {
  const d = p1 - p0 - v0 * h - 0.5 * a0 * h * h, v = (v1 - v0 - a0 * h) * h, a = (a1 - a0) * h * h, u = t / h, u3 = u * u * u;
  return p0 + v0 * t + 0.5 * a0 * t * t + u3 * (10 * d - 4 * v + 0.5 * a + u * (-15 * d + 7 * v - a) + u * u * (6 * d - 3 * v + 0.5 * a));
}
/** An even curve through measured points [where, value]; the slope at each from its neighbours. */
function curve(pts: readonly (readonly [number, number])[]) {
  const n = pts.length, m = pts.map((_, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); });
  return (x: number) => { let i = 0; while (i < n - 2 && x > pts[i + 1][0]) i++; const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], h = x1 - x0, u = clamp((x - x0) / h), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * y0 + (u3 - 2 * u2 + u) * h * m[i] + (3 * u2 - 2 * u3) * y1 + (u3 - u2) * h * m[i + 1]; };
}

/** The body: hip joints to the side of the hips' middle, thigh, shin, how high the ankle stands, from the ankle back to the heel and ahead to the ball of the foot; the shoulders; the arm. (concept/models/people.ts) */
export const BODY = { hip: 0.095, thigh: 0.42, shin: 0.41, ankle: 0.08, heel: 0.07, ball: 0.125, stand: 0.888, shoulder: [-0.012, 0.469, 0.172] as V3, upper: 0.29, fore: 0.335, waist: 0.12, chest: 0.3, neck: 0.53 };
/** How high the hips are over the feet of who stands, and at the highest in a walk: the knees nearly straight. */
const STAND = 0.9;
const LEG = (BODY.thigh + BODY.shin) * 0.9992;

/** The swing of a leg from where the foot leaves to where it lands (0 to 1): the thigh against upright (degrees, ahead is more), the knee's bend, the foot against the shin (toes down is more). After what is measured on people. */
const SWING = {
  // (a walk at 1.2 m/s, a run at 3.5, a sprint at 7)
  walk: { thigh: curve([[0, -10], [0.2, 6], [0.4, 19], [0.6, 25], [0.8, 24], [1, 21]]), knee: curve([[0, 40], [0.18, 59], [0.33, 64], [0.5, 53], [0.7, 27], [0.86, 8], [1, 4]]), ankle: curve([[0, 20], [0.2, 10], [0.4, 1], [0.7, -2], [1, 0]]) },
  run: { thigh: curve([[0, -21], [0.14, -13], [0.3, 7], [0.45, 26], [0.6, 37], [0.74, 40], [0.88, 34], [1, 27]]), knee: curve([[0, 18], [0.12, 36], [0.25, 66], [0.4, 93], [0.5, 98], [0.6, 91], [0.72, 67], [0.84, 36], [0.93, 19], [1, 15]]), ankle: curve([[0, 22], [0.15, 24], [0.4, 9], [0.7, -3], [1, -4]]) },
  sprint: { thigh: curve([[0, -27], [0.14, -18], [0.3, 7], [0.45, 34], [0.6, 53], [0.72, 58], [0.86, 47], [1, 31]]), knee: curve([[0, 19], [0.12, 47], [0.25, 90], [0.4, 118], [0.5, 123], [0.6, 113], [0.72, 82], [0.84, 45], [0.93, 24], [1, 19]]), ankle: curve([[0, 24], [0.15, 26], [0.4, 8], [0.7, -5], [1, -2]]) },
  // (a leap: the leg that goes ahead is already up when the other leaves the ground, reaches out and waits for the ground; the other trails, and comes through late)
  lead: { thigh: curve([[0, -14], [0.12, 0], [0.26, 34], [0.4, 62], [0.55, 66], [0.72, 55], [0.88, 42], [1, 33]]), knee: curve([[0, 20], [0.12, 50], [0.26, 84], [0.4, 82], [0.55, 58], [0.72, 32], [0.88, 17], [1, 14]]), ankle: curve([[0, 22], [0.2, 12], [0.5, 4], [0.8, 8], [1, 2]]) },
  trail: { thigh: curve([[0, -24], [0.15, -27], [0.32, -24], [0.5, -10], [0.68, 16], [0.84, 32], [1, 25]]), knee: curve([[0, 14], [0.15, 30], [0.32, 56], [0.5, 80], [0.68, 74], [0.84, 38], [1, 12]]), ankle: curve([[0, 26], [0.2, 28], [0.5, 14], [0.8, -2], [1, 0]]) },
  // (both feet together: drawn up, then put down ahead)
  tuck: { thigh: curve([[0, -16], [0.15, -2], [0.35, 34], [0.55, 58], [0.75, 56], [0.9, 46], [1, 40]]), knee: curve([[0, 10], [0.15, 36], [0.35, 72], [0.55, 78], [0.75, 52], [0.9, 28], [1, 22]]), ankle: curve([[0, 30], [0.2, 20], [0.5, 4], [0.8, 0], [1, 0]]) },
} as const;
type Swing = keyof typeof SWING;

/** One foot on the ground: where its ankle stands (over the ground there, and its own height over that), which way it points, from when to when; how it comes down and leaves (degrees, toes down is more; and when, as shares of its time there, it lies flat and lifts its heel);
 * and how the leg swings on its way here. */
export interface Contact { foot: 0 | 1; on: number; off: number; x: number; y: number; z: number; yaw: number; land: number; leave: number; flat: number; lift: number; swing: [Swing, Swing, number] }
/** Where the hips are bidden to be: along the ground, and how high; how fast and how much faster, where that is told (else by what comes before and after). */
interface Over { t: number; x: number; z: number; vx?: number; vz?: number }
interface High { t: number; y: number; v: number; a: number; /** The pull right after, if it is another at once: the ground takes the weight up. */ a2?: number }
/** The stride's own swing: +1 when the right foot has just come down before the body, -1 when the left has, times how long the step was; how much of a run it is; how much of a leap. */
interface Beat { t: number; e: number; run: number; leap: number }

/** What tells one from another. */
export interface Manner {
  /** How much longer than others' their steps are (1), how far apart they set their feet (m), how far their toes point out (degrees). */
  long: number; wide: number; out: number;
  /** How upright they are (degrees they lean ahead of others), how much their arms swing (1), and how bent their elbows are in a run (degrees). */
  lean: number; arms: number; elbow: number;
  /** How much they rise and sink (1), how much hips and shoulders turn (1), and how heavily they come down (1). */
  bob: number; twist: number; heavy: number;
  /** How uneven their steps are (1), and which side is the stronger (-1 to 1). */
  loose: number; side: number;
}
export const PLAIN: Manner = { long: 1, wide: 0.075, out: 7, lean: 0, arms: 1, elbow: 92, bob: 1, twist: 1, heavy: 1, loose: 1, side: 0 };

/** Every joint at a moment, in the body's own frame about `at` (on the ground under the hips' middle as somebody stands, in body metres of the world) and `yaw`. Rows of a turn: where the body's x, y and z go. */
export interface Joint { p: V3; r: [V3, V3, V3] }
export interface Pose { at: V3; yaw: number; pelvis: Joint; waist: Joint; chest: Joint; head: Joint; thigh: [Joint, Joint]; shin: [Joint, Joint]; foot: [Joint, Joint]; toe: [Joint, Joint]; upper: [Joint, Joint]; fore: [Joint, Joint]; pack: Joint; /** Degrees, for whoever checks: thigh, knee, and the foot's tilt. */ told: { thigh: [number, number]; knee: [number, number]; tilt: [number, number] } }

/** A number between 0 and 1 of its own for each step of each person. */
const rnd = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, even = (a: number, b: number) => rnd(a, b) + rnd(a + 0.37, b + 1.71) - 1;
/** Turns, as rows: ahead tips forward (about z), then to the right (about y), then over to the right side (about x). */
const turned = (pitch: number, yaw: number, roll: number): [V3, V3, V3] => {
  // x ahead, y up, z right. Pitch p: up goes ahead. Yaw w: ahead goes right. Roll q: up goes right.
  const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw), cr = Math.cos(roll), sr = Math.sin(roll);
  let X: V3 = [cp, -sp, 0], Y: V3 = [sp * cr, cp * cr, sr], Z: V3 = [-sp * sr, -cp * sr, cr];
  const Ry = (v: V3): V3 => [v[0] * cy - v[2] * sy, v[1], v[0] * sy + v[2] * cy]; (X = Ry(X)), (Y = Ry(Y)), (Z = Ry(Z)); return [X, Y, Z];
};
const by = (r: [V3, V3, V3], v: V3): V3 => [r[0][0] * v[0] + r[1][0] * v[1] + r[2][0] * v[2], r[0][1] * v[0] + r[1][1] * v[1] + r[2][1] * v[2], r[0][2] * v[0] + r[1][2] * v[1] + r[2][2] * v[2]];
/** A turn whose down (-y) goes along `d` and whose right (z) stays as near to `h` as it can. */
const along = (d: V3, h: V3): [V3, V3, V3] => { const y = mul(d, -1), z = norm(sub(h, mul(y, dot(h, y)))); return [cross(y, z), y, z]; };

/** What the walk of a person at an even human speed is (m/s): how long a step, how many a second, how long a foot stays, how much of a run (0 to 1), how much of a sprint. */
export function gaitAt(v: number) {
  const run = v > RUNS ? 1 : 0, sprint = smooth(3.4, 7, v);
  if (!run) { const long = 0.66 * (Math.max(0.25, v) / 1.2) ** 0.5, T = long / Math.max(0.25, v); return { long, T, stay: 2 * T * (0.635 - 0.02 * (v - 1.2)), run, sprint: 0 }; }
  const q = v - 2.5, f = 2.62 + 0.05 * q + 0.03 * q * q, T = 1 / f; return { long: v * T, T, stay: Math.min(0.235 * (3.5 / v) ** 0.78, 0.86 * T), run, sprint };
}
/** From this human speed on one runs (m/s). */
export const RUNS = 2.05;

export class Walker {
  contacts: Contact[] = [];
  private over: Over[] = [];
  private high: High[] = [];
  private beats: Beat[] = [];
  /** How much slower this body moves than one of 1.75 m; what falls falls so fast here (body metres a second squared). */
  readonly slow: number;
  readonly g: number;
  private n = 0;
  constructor(readonly seed: number, readonly size: number, readonly manner: Manner, /** How high the ground is at a place, all in body metres. */ private ground: (x: number, z: number) => number) { (this.slow = Math.sqrt(size)), (this.g = 9.81 / size); }
  /** Where they stand at once, at a moment: both feet on the ground, side by side. */
  stand(t: number, x: number, z: number, yaw: number) {
    (this.contacts = []), (this.over = []), (this.high = []), (this.beats = []);
    const w = this.manner.wide + 0.03, r: [number, number] = [Math.cos(yaw), -Math.sin(yaw)];
    for (const foot of [0, 1] as const) { const k = foot ? -w : w, fx = x + r[0] * k, fz = z + r[1] * k; this.contacts.push({ foot, on: t - 9 + foot, off: Infinity, x: fx, y: this.ground(fx, fz), z: fz, yaw: yaw + (foot ? -1 : 1) * this.manner.out * DEG, land: 0, leave: 45, flat: 0.1, lift: 0.7, swing: ["walk", "walk", 0] }); }
    this.hold(t - 8, x, z), this.hold(t, x, z);
  }
  /** They stand still until then. */
  rest(t: number) { const o = this.over[this.over.length - 1]; if (t > o.t + 0.02) this.hold(t, o.x, o.z); }
  private hold(t: number, x: number, z: number) { this.over.push({ t, x, z, vx: 0, vz: 0 }), this.high.push({ t, y: this.ground(x, z) + STAND, v: 0, a: 0 }), this.beats.push({ t, e: 0, run: 0, leap: 0 }); }
  get last() { return this.contacts[this.contacts.length - 1]; }
  /** When the last planned foot comes down. */
  get until() { return this.last?.on ?? -Infinity; }
  /** The next step: a foot comes down there at `on`, `T` seconds after the one before did, for somebody who goes at `v` (body metres a second). The foot before leaves by itself when it has to. */
  step(o: { x: number; z: number; yaw: number; on: number; T: number; v: number; foot?: 0 | 1 }) {
    const c0 = this.last, k = ++this.n, M = this.manner, foot = o.foot ?? ((1 - c0.foot) as 0 | 1), side = foot ? -1 : 1, vh = o.v * this.slow, G = gaitAt(vh), y = this.ground(o.x, o.z), { on, T } = o, stay = G.stay * this.slow * (1 + 0.03 * M.loose * even(this.seed, k + 0.3)), first = c0.off === Infinity;
    // the foot before leaves: in a walk when this one is down already, in a run before that. (Whoever sets out from standing: the one that goes first leaves first, the other when this one is down)
    const own = this.contacts.filter((c) => c.foot === foot).pop(); if (own && own.off === Infinity) own.off = on - Math.min(0.46 * this.slow, 0.8 * T);
    if (!first) c0.off = G.run ? Math.min(c0.off, on - 0.03 * this.slow) : on + Math.max(0.06, stay - T);
    const c: Contact = { foot, on, off: on + stay, x: o.x, y, z: o.z, yaw: o.yaw + side * (M.out * (1 - 0.5 * G.run) + 2.5 * M.loose * even(this.seed, k + 0.7)) * DEG, land: G.run ? lerp(-9, 7, G.sprint) * (0.4 + 0.6 * M.heavy) : -19 * smooth(0.3, 1.1, vh), leave: G.run ? 62 + 10 * G.sprint : 26 + 36 * smooth(0.3, 1.2, vh), flat: G.run ? 0.17 : 0.13, lift: G.run ? 0.44 : 0.62, swing: G.run ? ["run", "sprint", G.sprint] : ["walk", "walk", 0] };
    this.contacts.push(c);
    // the hips go over the foot when it has stood for half its time, a little to its side
    const r: [number, number] = [Math.cos(o.yaw), -Math.sin(o.yaw)], sway = side * (M.wide - 0.022 * (1 - 0.5 * G.run)), tm = on + (G.run ? 0.355 - 0.045 * G.sprint : 0.42) * stay; this.over.push({ t: tm, x: o.x - r[0] * sway, z: o.z - r[1] * sway });
    // and how high: in a walk highest over the foot and lowest between two; in a run in the air what falls falls, and between two flights the bent leg takes it up
    const g = this.g, bob = M.bob * (1 + 0.1 * M.loose * even(this.seed, k + 0.9)), h0 = c0.y, prev = this.high[this.high.length - 1], push = (h: High) => { while (this.high.length && this.high[this.high.length - 1].t >= h.t - 0.02) this.high.pop(); this.high.push(h); };
    if (G.run) {
      const fly = Math.max(0.03, on - (first ? on - 0.05 : c0.off)), leaves = on - fly, H = 0.868 - 0.0045 * (vh - 2.5), v = (g * fly) / 2, up = (y - h0) / fly;
      push({ t: leaves, y: h0 + H, v: v + up, a: -0.4 * g, a2: -g });
      push({ t: on, y: y + H, v: up - v, a: -g, a2: 1.7 * g });
    } else {
      const A = 0.0195 * bob * (G.long / 0.66) ** 2, w = (2 * Math.PI) / T, tb = (on + Math.max(on + 0.04, first ? 0 : c0.off)) / 2, H = STAND;
      if (tb > prev.t + 0.05) push({ t: tb, y: (h0 + y) / 2 + H - 2 * A, v: ((y - h0) / T) * 0.6, a: A * w * w }); push({ t: tm, y: y + H, v: 0, a: -0.8 * A * w * w });
    }
    this.beats.push({ t: on, e: side * clamp(G.run ? 0.9 + 0.35 * G.sprint : G.long / 0.68, 0, 1.3) * (1 + 0.09 * M.loose * even(this.seed, k + 0.1) + 0.05 * side * M.side), run: G.run, leap: 0 });
    return c;
  }
  /** A foot that comes down for a leap or after one is told all by itself (motion/course.ts). */
  put(c: Contact, before?: { off: number }) { if (before) this.last.off = before.off; this.contacts.push(c); this.n++; }
  bid(o: { over?: Over[]; high?: High[]; beats?: Beat[] }) { this.over.push(...(o.over ?? [])), this.high.push(...(o.high ?? [])), this.beats.push(...(o.beats ?? [])); }
  /** They come to a stand where the last foot is: the other comes up beside it, and the weight settles between them. */
  halt() {
    const c0 = this.last, yaw = c0.yaw - (c0.foot ? -1 : 1) * this.manner.out * DEG, r: [number, number] = [Math.cos(yaw), -Math.sin(yaw)], f: [number, number] = [Math.sin(yaw), Math.cos(yaw)], w = 2 * this.manner.wide + 0.05, k = c0.foot ? 1 : -1, x = c0.x + r[0] * w * k + f[0] * 0.05, z = c0.z + r[1] * w * k + f[1] * 0.05, on = c0.on + 0.62 * this.slow, foot = (1 - c0.foot) as 0 | 1;
    c0.off = Infinity;
    this.contacts.push({ foot, on, off: Infinity, x, y: this.ground(x, z), z, yaw: yaw + (foot ? -1 : 1) * this.manner.out * DEG, land: -4, leave: 40, flat: 0.2 / 3, lift: 0.7, swing: ["walk", "walk", 0] });
    const mx = (x + c0.x) / 2, mz = (z + c0.z) / 2; this.hold(on + 0.35 * this.slow, mx, mz);
    this.beats.splice(this.beats.length - 1, 0, { t: on, e: 0.12 * (foot ? -1 : 1), run: 0, leap: 0 });
  }
  /** What was more than some seconds ago is forgotten. */
  forget(t: number) { while (this.contacts.length > 8 && this.contacts[2].off < t) this.contacts.shift(); while (this.over.length > 8 && this.over[3].t < t) this.over.shift(); while (this.high.length > 10 && this.high[4].t < t) this.high.shift(); while (this.beats.length > 8 && this.beats[3].t < t) this.beats.shift(); }

  /** The hips' middle at a moment. */
  hips(t: number): V3 {
    const O = this.over; let i = 0; while (i < O.length - 2 && t > O[i + 1].t) i++;
    const slope = (j: number, k: "x" | "z", v: "vx" | "vz") => { const o = O[j]; if (o[v] !== undefined) return o[v]!; const a = O[Math.max(0, j - 1)], b = O[Math.min(O.length - 1, j + 1)], h0 = o.t - a.t, h1 = b.t - o.t; if (h0 <= 0 || h1 <= 0) return h0 + h1 > 0 ? (b[k] - a[k]) / (b.t - a.t) : 0; const s0 = (o[k] - a[k]) / h0, s1 = (b[k] - o[k]) / h1; return (s0 * h1 + s1 * h0) / (h0 + h1); };
    const a = O[i], b = O[Math.min(O.length - 1, i + 1)], h = b.t - a.t, go = (k: "x" | "z", v: "vx" | "vz") => (h <= 0 || t >= b.t ? b[k] + (a === b || t < b.t ? 0 : slope(i + 1, k, v) * (t - b.t)) : t <= a.t ? a[k] : quint(h, a[k], slope(i, k, v), 0, b[k], slope(i + 1, k, v), 0, t - a.t));
    const H = this.high; let j = 0; while (j < H.length - 2 && t > H[j + 1].t) j++;
    const p = H[j], q = H[Math.min(H.length - 1, j + 1)], y = q === p || t <= p.t ? p.y : t >= q.t ? q.y : quint(q.t - p.t, p.y, p.v, p.a2 ?? p.a, q.y, q.v, q.a, t - p.t);
    return [go("x", "vx"), y, go("z", "vz")];
  }
  /** Which way the body goes. */
  heading(t: number) { const C = this.contacts, out = (c: Contact) => c.yaw - (c.foot ? -1 : 1) * this.manner.out * DEG; let i = 0; while (i < C.length - 2 && t > C[i + 1].on) i++; const a = C[i], b = C[Math.min(C.length - 1, i + 1)]; let ya = out(a); const yb = near(ya, out(b)), z = C[i - 1]; if (z) ya = near(ya, ya); return lerp(ya, yb, b === a || b.on <= a.on ? 1 : smooth(a.on, b.on, t)); }
  private beat(t: number) { const B = this.beats; let i = 0; while (i < B.length - 2 && t > B[i + 1].t) i++; const a = B[i], b = B[Math.min(B.length - 1, i + 1)], k = b.t <= a.t ? 1 : smooth(0, 1, (t - a.t) / (b.t - a.t)), c = b.t <= a.t ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * clamp((t - a.t) / (b.t - a.t))); return { e: lerp(a.e, b.e, c), run: lerp(a.run, b.run, k), leap: lerp(a.leap, b.leap, k) }; }
  /** How the foot of a contact lies at a moment of it: tilt (radians, toes down is more), and where its ankle is. */
  private rolls(c: Contact, t: number, hip?: V3): { tilt: number; ankle: V3 } {
    // (whoever stands long comes down and leaves no more slowly than who walks)
    const most = Math.min(c.off - c.on, 0.85 * this.slow), a0 = clamp((t - c.on) / most), a1 = 1 - (c.off - t) / most, u = c.off === Infinity ? Math.min(a0, 0.35) : c.off - c.on <= most + 1e-6 ? a0 : a0 < 0.35 ? a0 : clamp(a1, 0.35), f: V3 = [Math.sin(c.yaw), 0, Math.cos(c.yaw)], base: V3 = [c.x, c.y, c.z];
    let tilt = u < c.flat ? c.land * DEG * (1 - smooth(0, 1, u / c.flat)) : u > c.lift ? c.leave * DEG * ((u - c.lift) / (1 - c.lift)) ** 2.1 : 0;
    // (over the ball, or over the heel: the ankle goes round it)
    const place = (a: number): V3 => { const q = a > 0 ? BODY.ball : -BODY.heel, cs = Math.cos(a), sn = Math.sin(a), x = q - q * cs + BODY.ankle * sn, y = q * sn + BODY.ankle * cs; return add(add(base, mul(f, x)), [0, y, 0]); };
    // (a leg is only so long: the heel comes up as soon as the body has gone so far)
    if (hip && dot(sub(hip, base), f) > 0 && len(sub(place(tilt), hip)) > LEG) { let a = tilt, b = 78 * DEG; if (len(sub(place(b), hip)) < LEG) for (let i = 0; i < 18; i++) { const m = (a + b) / 2; len(sub(place(m), hip)) > LEG ? (a = m) : (b = m); } tilt = b; }
    return { tilt, ankle: place(tilt) };
  }
  /** The body from the hips up, but for the arms: what the legs hang on. */
  private trunk(t: number) {
    const M = this.manner, { e, run, leap } = this.beat(t), late = this.beat(t - 0.05 * this.slow), P = this.hips(t), yaw = this.heading(t), d = 0.05, P0 = this.hips(t - d), P1 = this.hips(t + d), v: V3 = mul(sub(P1, P0), 1 / (2 * d)), a = mul(add(sub(P1, mul(P, 2)), P0), 1 / (d * d)), f: V3 = [Math.sin(yaw), 0, Math.cos(yaw)], fast = dot(v, f) * this.slow, push = clamp((dot(a, f) * this.size) / 9.81, -0.35, 0.35),
      lean = (lerp(2.5, 4 + 1.05 * clamp(fast, 2, 8), run) + M.lean + 3 * leap) * DEG + 0.5 * push, side = this.stood(t);
    const pelvis = turned(0.45 * lean + 1.5 * DEG * run, (-4.5 - 2.5 * run) * DEG * M.twist * e, (0.6 * run - 3.6) * DEG * side), chest = turned(lean, (6 + 6.5 * run) * DEG * M.twist * late.e, 1.4 * DEG * side);
    return { P, yaw, v, a, e, late, run, leap, lean, pelvis, chest, side, fast };
  }
  /** Over which foot the weight is (+1 the right, -1 the left), going over from one to the other evenly. */
  private stood(t: number) { let s = 0; for (const c of this.contacts) { const e = c.off === Infinity ? 1 : smooth(0, 1, (c.off - t) / Math.min(0.16 * this.slow, 0.5 * (c.off - c.on))); s += (c.foot ? -1 : 1) * smooth(0, 1, (t - c.on) / (0.12 * this.slow)) * (t > c.off ? 0 : e); } return clamp(s, -1, 1); }
  private hipAt(T: ReturnType<Walker["trunk"]>, foot: 0 | 1): V3 { const o = by(T.pelvis, [0, 0, foot ? -BODY.hip : BODY.hip]), s = Math.sin(T.yaw), c = Math.cos(T.yaw); return [T.P[0] + s * o[0] + c * o[2], T.P[1] + o[1], T.P[2] + c * o[0] - s * o[2]]; }
  /** From the hip to the ankle as angles: the thigh against upright, the knee's bend, how far the leg stands out to the right; and the foot's tilt against the shin. */
  private angles(hip: V3, ankle: V3, yaw: number, tilt: number) {
    const d = sub(ankle, hip), s = Math.sin(yaw), c = Math.cos(yaw), x = d[0] * s + d[2] * c, z = d[0] * c - d[2] * s, w = Math.atan2(z, -d[1]), y = Math.hypot(d[1], z), l = clamp(Math.hypot(x, y), 0.12, LEG), A = BODY.thigh, B = BODY.shin, knee = Math.PI - Math.acos(clamp((A * A + B * B - l * l) / (2 * A * B), -1, 1)), thigh = Math.atan2(x, y) + Math.asin(clamp((B * Math.sin(knee)) / l, -1, 1));
    return [thigh, knee, w, tilt - (knee - thigh)] as [number, number, number, number];
  }
  private leg(foot: 0 | 1, t: number, T: ReturnType<Walker["trunk"]>): { q: [number, number, number, number]; tilt: number; down: number; yaw: number } {
    const C = this.contacts.filter((c) => c.foot === foot); let i = C.length - 1; while (i > 0 && C[i].on > t) i--;
    const c = C[i], hip = this.hipAt(T, foot);
    if (t <= c.off || i === C.length - 1) { const o = this.rolls(c, Math.min(t, c.off), hip); return { q: this.angles(hip, o.ankle, T.yaw, o.tilt), tilt: o.tilt, down: t <= c.off ? 1 : 0, yaw: c.yaw - T.yaw }; }
    // in the air: from how it left to how it will land, as such a leg swings
    const n = C[i + 1], h = n.on - c.off, u = (t - c.off) / h, d = 0.012, end = (o: Contact, at: number) => { const U = this.trunk(at), H = this.hipAt(U, foot), R = this.rolls(o, at, H); return this.angles(H, R.ankle, U.yaw, R.tilt); },
      a0 = end(c, c.off), a1 = end(c, c.off - d), b0 = end(n, n.on), b1 = end(n, n.on + d), [k0, k1, k] = n.swing, S0 = SWING[k0], S1 = SWING[k1], N = (x: number) => [lerp(S0.thigh(x), S1.thigh(x), k) * DEG, lerp(S0.knee(x), S1.knee(x), k) * DEG, lerp(a0[2], b0[2], smooth(0, 1, x)), lerp(S0.ankle(x), S1.ankle(x), k) * DEG], x = 0.004, n0 = N(0), n1 = N(1), nu = N(u), m0 = N(x), m1 = N(1 - x);
    // (what is measured holds in the middle; how it really left and really lands goes over into that within the first half and the last third)
    const A = 0.5, B = 0.34, ease = [1, 1, 1, 0.35], q = nu.map((v, j) => { const v0 = (clamp(((a0[j] - a1[j]) / d) * h, -12, 12) - (m0[j] - n0[j]) / x) * ease[j], v1 = (clamp(((b1[j] - b0[j]) / d) * h, -12, 12) - (n1[j] - m1[j]) / x) * ease[j]; return v + (u < A ? quint(A, a0[j] - n0[j], v0 * 0.7, 0, 0, 0, 0, u) : 0) + (u > 1 - B ? quint(B, 0, 0, 0, b0[j] - n1[j], v1 * 0.7, 0, u - 1 + B) : 0); }) as [number, number, number, number];
    q[1] = Math.max(0.03, q[1]);
    // (its toes clear the ground)
    const y = hip[1] - (BODY.thigh * Math.cos(q[0]) + BODY.shin * Math.cos(q[0] - q[1])) * Math.cos(q[2]), tilt0 = q[3] + q[1] - q[0], low = y - Math.max(BODY.ball * Math.sin(tilt0) + 0.07 * Math.cos(tilt0), -BODY.heel * Math.sin(tilt0) + 0.07 * Math.cos(tilt0)), floor = lerp(c.y, n.y, smooth(0.2, 0.8, u)) + 0.018 * Math.sin(Math.PI * u); if (low < floor) { const k2 = (floor - low) * 1.5 * smooth(0, 0.12, u) * smooth(1, 0.88, u); (q[0] += k2 * 1.1), (q[1] += k2 * 2.3); }
    return { q, tilt: q[3] + q[1] - q[0], down: 0, yaw: near(c.yaw, lerp(c.yaw, near(c.yaw, n.yaw), smooth(0.1, 0.9, u))) - T.yaw };
  }
  /** Where they look, if at something: how far to the right of ahead and how far up (radians). */
  gaze?: (t: number) => { right: number; up: number };
  /** What the arms do instead, and how much of it: for the right and the left the shoulder's swing ahead and out to the side, the elbow's bend, and the forearm's turn inward (degrees). */
  arms?: (t: number) => { much: number; right: [number, number, number, number]; left: [number, number, number, number] } | undefined;
  pose(t: number): Pose {
    const T = this.trunk(t), M = this.manner, b = T.yaw, look = this.gaze?.(t) ?? { right: 0, up: 0 }, P: V3 = [0, BODY.stand, 0], pelvis: Joint = { p: P, r: T.pelvis };
    // up the back: each part turned some more than the one below; the breath, when there is time for it
    const idle = 1 - smooth(0.1, 0.5, Math.abs(T.fast)), breath = Math.sin((t * 1.55) / this.slow + this.seed * 5) * DEG, mid = T.pelvis.map((v, i) => norm(add(v, T.chest[i]))) as [V3, V3, V3], waist: Joint = { p: add(P, by(T.pelvis, [0, BODY.waist, 0])), r: mid }, lookC = turned(T.lean - (0.5 + 0.7 * idle) * breath, (6 + 6.5 * T.run) * DEG * M.twist * T.late.e + 0.32 * look.right, 1.4 * DEG * T.side), chest: Joint = { p: add(waist.p, by(mid, [0, BODY.chest - BODY.waist, 0])), r: lookC },
      neck = add(chest.p, by(chest.r, [0, BODY.neck - BODY.chest, 0])), head: Joint = { p: neck, r: turned(lerp(0.05, 0.1, T.run) + 0.18 * T.lean - look.up, 0.94 * look.right + 0.12 * DEG * T.late.e, 0) };
    const thigh: Joint[] = [], shin: Joint[] = [], foot: Joint[] = [], toe: Joint[] = [], told = { thigh: [0, 0], knee: [0, 0], tilt: [0, 0] } as Pose["told"];
    for (const f of [0, 1] as const) {
      const L = this.leg(f, t, T), [a, k, w] = L.q, hip = add(P, by(T.pelvis, [0, 0, f ? -BODY.hip : BODY.hip])), cw = Math.cos(w), sw = Math.sin(w), dir = (q: number): V3 => [Math.sin(q), -Math.cos(q) * cw, Math.cos(q) * sw], right: V3 = [0, sw, cw], knee = add(hip, mul(dir(a), BODY.thigh)), ankle = add(knee, mul(dir(a - k), BODY.shin)), turn = L.yaw * 0.6;
      const R = (d: V3) => { const r = along(d, right), c = Math.cos(turn), s = Math.sin(turn); return [add(mul(r[0], c), mul(r[2], s)), r[1], add(mul(r[2], c), mul(r[0], -s))] as [V3, V3, V3]; };
      thigh.push({ p: hip, r: R(dir(a)) }), shin.push({ p: knee, r: R(dir(a - k)) });
      const fr = turned(L.tilt, L.yaw, 0), ballAt = add(ankle, by(fr, [BODY.ball, -0.069, 0])), flat = L.down ? Math.max(0, L.tilt) : Math.max(0, L.tilt) * 0; foot.push({ p: ankle, r: fr }), toe.push({ p: ballAt, r: turned(L.tilt - flat * (L.down ? 0.92 : 0), L.yaw, 0) });
      (told.thigh[f] = a / DEG), (told.knee[f] = k / DEG), (told.tilt[f] = L.tilt / DEG);
    }
    // the arms: each against the leg of its side, a little late; bent and high in a run
    const upper: Joint[] = [], fore: Joint[] = [], own = this.arms?.(t), E = this.beat(t - 0.045 * this.slow).e, E2 = this.beat(t - 0.085 * this.slow).e;
    for (const f of [0, 1] as const) {
      const s = f ? -1 : 1, e = -s * E, e2 = -s * E2, A = M.arms * (1 + 0.1 * s * M.side), swing = lerp(-4 + (e > 0 ? 13 : 19) * e * A, -14 + (e > 0 ? 27 : 36) * e * A, T.run), outw = lerp(7, 13 - 4 * e, T.run), bend = lerp(17 + 11 * Math.max(-0.4, e2) * A + 4 * idle, M.elbow + (e2 > 0 ? 12 : 16) * e2, T.run), inn = lerp(6, 14 + 13 * Math.max(-0.5, e2), T.run);
      let q: [number, number, number, number] = [swing + 2 * T.leap, outw, bend, inn]; const o = own && (f ? own.left : own.right); if (o) q = q.map((v, j) => lerp(v, o[j], own!.much)) as typeof q;
      const [sw, ou, be, tw] = q.map((v) => v * DEG), sh = add(chest.p, by(chest.r, [BODY.shoulder[0], BODY.shoulder[1] - BODY.chest, s * BODY.shoulder[2]])),
        // (hanging, it is turned ahead about the shoulder, then out to its side; the forearm bends ahead and inward)
        u: V3 = [Math.sin(sw), -Math.cos(sw) * Math.cos(ou), s * Math.cos(sw) * Math.sin(ou)], hinge = norm(sub([0, 0, 1], mul(u, u[2]))), ahead = cross(hinge, u), fd = norm(add(add(mul(u, Math.cos(be)), mul(ahead, Math.sin(be))), [0, 0, -s * Math.sin(tw) * Math.sin(be)]));
      const du = by(chest.r, u), df = by(chest.r, fd), hz = by(chest.r, [0, 0, 1]), el = add(sh, mul(du, BODY.upper)); upper.push({ p: sh, r: along(du, hz) }), fore.push({ p: el, r: along(df, hz) });
    }
    // the pack hangs on the back: it comes after what the back does, up and down, and swings a little
    const drop = clamp((-this.accel(t - 0.05) / this.g) * 0.012, -0.022, 0.022), pack: Joint = { p: add(chest.p, by(chest.r, [0, drop, 0])), r: turned(T.lean + drop * 1.2, (6 + 6.5 * T.run) * DEG * M.twist * this.beat(t - 0.1 * this.slow).e * 0.8 + 0.32 * look.right, 1.4 * DEG * T.side) };
    return { at: [T.P[0], T.P[1] - BODY.stand, T.P[2]], yaw: b, pelvis, waist, chest, head, thigh: thigh as Pose["thigh"], shin: shin as Pose["shin"], foot: foot as Pose["foot"], toe: toe as Pose["toe"], upper: upper as Pose["upper"], fore: fore as Pose["fore"], pack, told };
  }
  private accel(t: number) { const d = 0.03; return (this.hips(t + d)[1] - 2 * this.hips(t)[1] + this.hips(t - d)[1]) / (d * d); }
}
/** Somebody who goes along a way, at the pace they are bidden: plans their steps far enough ahead. `at`: a place of the way by its metre (body metres). */
export class Goer {
  /** How far along the way the last planned foot is; how fast they go there; whether they stand. */
  s = 0; v = 0; still = true;
  private n = 0;
  constructor(readonly who: Walker, private at: (s: number) => [number, number], /** How far to the right of the way they go. */ public lane = 0) {}
  private place(s: number, off: number): { x: number; z: number; yaw: number } { const [ax, az] = this.at(s - 0.35), [bx, bz] = this.at(s + 0.35), [x, z] = this.at(s), yaw = Math.atan2(bx - ax, bz - az), k = this.lane + off; return { x: x + Math.cos(yaw) * k, z: z - Math.sin(yaw) * k, yaw }; }
  begin(t: number, s: number) { this.s = s; this.v = 0; this.still = true; const p = this.place(s, 0); this.who.stand(t, p.x, p.z, p.yaw); this.from = t; }
  private from = 0;
  /** Steps are planned until `t`, for who should go at `want` (body metres a second) there. */
  plan(t: number, want: (t: number, s: number) => number) {
    const w = this.who, M = w.manner;
    while ((this.still ? this.from : w.until) < t) {
      const now = this.still ? this.from : w.until, goal = Math.max(0, want(now + 0.25 * w.slow, this.s)) * w.slow;
      if (this.still) { if (goal < 0.25) { this.from = now + 0.1; continue; } }
      else if (goal < 0.25 && this.v < 1.6) { w.halt(); this.still = true; this.v = 0; this.from = w.until + 0.4 * w.slow; const c = w.last; void c; continue; }
      // (nobody is at another pace at once: so much faster or slower from one step to the next)
      const v = clamp(goal, this.v - (this.v > RUNS ? 0.9 : 0.42), this.v + (this.v > RUNS ? 0.7 : 0.5)), G = gaitAt(Math.max(0.45, v)), k = ++this.n, q = even(w.seed + 3, k), slowly = this.v < 0.1 ? 0.82 : 1, long = G.long * M.long ** (G.run ? 0.6 : 1) * (1 + 0.028 * M.loose * q) * slowly, T = (long / Math.max(0.45, v)) * w.slow * (this.v < 0.1 ? 1.15 : 1), foot = this.still ? ((even(w.seed, k) > 0 ? 1 : 0) as 0 | 1) : ((1 - w.last.foot) as 0 | 1), wide = (foot ? -1 : 1) * (M.wide * (1 - 0.45 * G.run) + 0.012 * M.loose * even(w.seed + 5, k));
      if (this.still) w.rest(now);
      this.s += long; const p = this.place(this.s, wide), on = this.still ? now + 0.62 * w.slow : w.last.on + T;
      w.step({ ...p, on, T: this.still ? 0.62 * w.slow : T, v: v / w.slow, foot }); this.v = v; this.still = false;
    }
  }
}
