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
/** The body leans into going faster and slower as it is over so long, before and after (s). */
const WIDE = 0.12;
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
export interface Contact { foot: 0 | 1; on: number; off: number; x: number; y: number; z: number; yaw: number; /** How steeply the ground rises there the way the foot points (radians). */ slope?: number; land: number; leave: number; /** How long its coming down and its leaving take, for whoever stands long on it (s). */ most?: number; flat: number; lift: number; swing: [Swing, Swing, number] }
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

/** An arm: the shoulder's swing ahead and out to the side, the elbow's bend, and the forearm's turn inward (degrees). */
export type Arm = [number, number, number, number];
export type Leap = "bound" | "both" | "stand";
export class Walker {
  contacts: Contact[] = [];
  private over: Over[] = [];
  private high: High[] = [];
  /** How the ground goes up and down under them, evenly: on it all the rest is counted. */
  private lies: { t: number; y: number; v?: number }[] = [];
  private beats: Beat[] = [];
  /** How far the back is bent over beside its lean (degrees), and what the arms do instead of swinging. */
  private bends: { t: number; v: number }[][] = [];
  private reach: { t: number; much: number; right: Arm; left: Arm }[][] = [];
  /** How much slower this body moves than one of 1.75 m; what falls falls so fast here (body metres a second squared). */
  readonly slow: number;
  readonly g: number;
  private n = 0;
  constructor(readonly seed: number, readonly size: number, readonly manner: Manner, /** How high the ground is at a place, all in body metres. */ private ground: (x: number, z: number) => number) { (this.slow = Math.sqrt(size)), (this.g = 9.81 / size); }
  /** Where they stand at once, at a moment: both feet on the ground, side by side. */
  stand(t: number, x: number, z: number, yaw: number) {
    (this.contacts = []), (this.over = []), (this.high = []), (this.lies = []), (this.beats = []), (this.bends = []), (this.reach = []), (this.ways = [{ t: t - 9, yaw }]);
    const w = this.manner.wide + 0.03, r: [number, number] = [Math.cos(yaw), -Math.sin(yaw)];
    for (const foot of [0, 1] as const) { const k = foot ? -w : w, fx = x + r[0] * k, fz = z + r[1] * k; this.contacts.push({ foot, on: t - 9 + foot, off: Infinity, x: fx, y: this.ground(fx, fz), z: fz, yaw: yaw + (foot ? -1 : 1) * this.manner.out * DEG, land: 0, leave: 45, most: 0.5 * this.slow, flat: 0.1, lift: 0.7, swing: ["walk", "walk", 0] }); }
    this.hold(t - 8, x, z), this.hold(t, x, z);
  }
  private lie(o: { t: number; y: number; v?: number }) { const L = this.lies; while (L.length && L[L.length - 1].t >= o.t - 0.02) L.pop(); L.push(o); }
  private land(t: number) {
    const L = this.lies; let i = 0; while (i < L.length - 2 && t > L[i + 1].t) i++; const a = L[i], b = L[Math.min(L.length - 1, i + 1)]; if (t <= a.t || a === b) return a.y; if (t >= b.t) return b.y;
    const v = (j: number) => { const o = L[j], p = L[j - 1], n = L[j + 1]; if (o.v !== undefined) return o.v; if (!p || !n) return 0; const s0 = (o.y - p.y) / (o.t - p.t), s1 = (n.y - o.y) / (n.t - o.t); return s0 * s1 <= 0 ? 0 : (2 * s0 * s1) / (s0 + s1); }; return quint(b.t - a.t, a.y, v(i), 0, b.y, v(i + 1), 0, t - a.t);
  }
  /** They stand still until then. */
  rest(t: number) { const o = this.over[this.over.length - 1]; if (t > o.t + 0.02) this.hold(t, o.x, o.z); }
  private hold(t: number, x: number, z: number) { this.over.push({ t, x, z, vx: 0, vz: 0 }), this.high.push({ t, y: STAND, v: 0, a: 0 }), this.lie({ t, y: this.ground(x, z), v: 0 }), this.beats.push({ t, e: 0, run: 0, leap: 0 }); }
  /** How steeply it goes from one place to another, so far on (over an edge: not at all, one does not step there). */
  climb(a: { x: number; z: number }, b: { x: number; z: number }, far: number) { const k = (this.ground(b.x, b.z) - this.ground(a.x, a.z)) / far; return Math.abs(k) > 1 ? 0 : k; }
  /** How steep the ground is there, the way a foot points; where it breaks off (the edge of a stone, a step) it is as it is under the foot. */
  private steep(x: number, z: number, yaw: number) { const over = (d: number) => (this.ground(x + Math.sin(yaw) * d, z + Math.cos(yaw) * d) - this.ground(x - Math.sin(yaw) * d, z - Math.cos(yaw) * d)) / (2 * d), a = over(0.16), b = over(0.05); return Math.abs(a) > 0.75 ? 0 : clamp(Math.atan(Math.abs(a) < Math.abs(b) ? a : b), -0.45, 0.45); }
  get last() { return this.contacts[this.contacts.length - 1]; }
  /** Until when nothing changes any more, whatever else is planned: a foot in the air knows where it will land and how the body is there, and that hangs on what comes after. */
  get settled() { const O = this.over, C = this.contacts; let t = O.length > 2 ? O[O.length - 2].t - WIDE - 0.06 : -Infinity; const sure = t; C.forEach((c, i) => { if (i < C.length - 1 && c.on + WIDE + 0.02 <= sure) return; for (let j = i - 1; j >= 0; j--) if (C[j].foot === c.foot) { t = Math.min(t, C[j].off - 0.02); break; } }); return C.length > 1 ? Math.min(t, C[C.length - 2].on) : t; }
  /** When the last planned foot comes down. */
  get until() { return this.last?.on ?? -Infinity; }
  /** The next step: a foot comes down there at `on`, `T` seconds after the one before did, for somebody who goes at `v` (body metres a second). The foot before leaves by itself when it has to. */
  step(o: { x: number; z: number; yaw: number; on: number; T: number; v: number; foot?: 0 | 1 }) {
    const c0 = this.last, k = ++this.n, M = this.manner, foot = o.foot ?? ((1 - c0.foot) as 0 | 1), side = foot ? -1 : 1, vh = o.v * this.slow, G = gaitAt(vh), y = this.ground(o.x, o.z), { on, T } = o, stay = Math.min(G.stay * this.slow, (G.run ? 0.86 : 1.27) * T) * (1 + 0.03 * M.loose * even(this.seed, k + 0.3)), first = c0.off === Infinity;
    // the foot before leaves: in a walk when this one is down already, in a run before that. (Whoever sets out from standing: the one that goes first leaves first, the other when this one is down)
    const own = this.contacts.filter((c) => c.foot === foot).pop(); if (own && own.off === Infinity) own.off = on - Math.min(0.42 * this.slow, 0.8 * T);
    if (!first) c0.off = G.run ? Math.min(c0.off, on - 0.03 * this.slow) : on + Math.max(0.06, stay - T);
    const c: Contact = { foot, on, off: on + stay, x: o.x, y, z: o.z, yaw: o.yaw + side * (M.out * (1 - 0.5 * G.run) + 2.5 * M.loose * even(this.seed, k + 0.7)) * DEG, land: G.run ? lerp(-9, 7, G.sprint) * (0.4 + 0.6 * M.heavy) : -19 * smooth(0.3, 1.1, vh), leave: G.run ? 62 + 10 * G.sprint : 26 + 36 * smooth(0.3, 1.2, vh), flat: G.run ? 0.17 : 0.13, lift: G.run ? 0.44 : 0.62, swing: G.run ? ["run", "sprint", G.sprint] : ["walk", "walk", 0] };
    if (first) this.wend(on - 0.62 * this.slow, this.ways[this.ways.length - 1].yaw); this.wend(on, o.yaw);
    c.slope = this.steep(c.x, c.z, c.yaw);
    this.contacts.push(c);
    // the hips go over the foot when it has stood for half its time, a little to its side
    const r: [number, number] = [Math.cos(o.yaw), -Math.sin(o.yaw)], sway = side * (M.wide - 0.022 * (1 - 0.5 * G.run)), /* (from a walk into a run the one before passes late and this one early: not at once after each other) */ tm = Math.max(on + (G.run ? 0.355 - 0.045 * G.sprint : 0.375) * stay, this.over[this.over.length - 1].t + 0.62 * T); this.over.push({ t: tm, x: o.x - r[0] * sway, z: o.z - r[1] * sway });
    this.lie({ t: tm, y });
    if (!first) { this.reaches(c0, G.run ? 0.86 : STAND - 0.03, y); if (!G.run) c0.off = Math.max(c0.off, on + 0.05); }
    // and how high: in a walk highest over the foot and lowest between two; in a run in the air what falls falls, and between two flights the bent leg takes it up
    const g = this.g, bob = M.bob * (1 + 0.1 * M.loose * even(this.seed, k + 0.9)), h0 = c0.y, prev = this.high[this.high.length - 1], push = (h: High) => { while (this.high.length && this.high[this.high.length - 1].t >= h.t - 0.02) this.high.pop(); this.high.push(h); };
    const low = 0.3 * Math.abs(y - h0);
    if (G.run) {
      const fly = Math.max(0.03, on - (first ? on - 0.05 : c0.off)), H = 0.868 - 0.0045 * (vh - 2.5) - low, v = (g * fly) / 2;
      push({ t: on - fly, y: H, v, a: -0.4 * g, a2: -g }), push({ t: on, y: H, v: -v, a: -g, a2: 1.7 * g });
    } else {
      const A = 0.0195 * bob * (G.long / 0.66) ** 2, w = (2 * Math.PI) / T, tb = (on + Math.max(on + 0.04, first ? 0 : c0.off)) / 2, H = STAND - low;
      if (tb > prev.t + 0.05) push({ t: tb, y: H - 2 * A, v: 0, a: A * w * w }); push({ t: tm, y: H, v: 0, a: -0.8 * A * w * w });
    }
    this.beats.push({ t: on, e: side * clamp(G.run ? 0.9 + 0.35 * G.sprint : G.long / 0.68, 0, 1.3) * (1 + 0.09 * M.loose * even(this.seed, k + 0.1) + 0.05 * side * M.side), run: G.run, leap: 0 });
    return c;
  }
  /** A foot leaves no later than the leg reaches it, with the hips about so high. */
  private reaches(c: Contact, H: number, next: number) {
    const a = c.leave * DEG, q = [BODY.ball * (1 - Math.cos(a)) + BODY.ankle * Math.sin(a), BODY.ball * Math.sin(a) + BODY.ankle * Math.cos(a)], f = [Math.sin(c.yaw), Math.cos(c.yaw)], slow = 0.3 * Math.abs(next - c.y);
    for (let i = 0; i < 60 && c.off > c.on + 0.08; i++) { const h = this.hips(c.off), dx = h[0] - c.x - f[0] * q[0], dz = h[2] - c.z - f[1] * q[0], up = H - slow + this.land(c.off) - c.y - q[1]; if (dx * dx + dz * dz + up * up < (LEG - 0.004) ** 2 || dx * f[0] + dz * f[1] < 0) break; c.off -= 0.005; }
  }
  /**
   * A leap from `a` to `b` (where the ankles stand), taken off at `on`: "bound" off one foot and on to the other, and on; "both" off one foot, down on both; "stand" from both feet out of the knees, down on both. `fast`: how fast the body goes ahead in the air (body metres a second).
   * Between leaving and landing nothing holds the body, so it flies as whatever is thrown does: how high follows from how far, how fast and how much higher the other side lies.
   */
  leap(o: { kind: Leap; a: { x: number; y: number; z: number }; b: { x: number; y: number; z: number }; yaw: number; on: number; fast: number; T: number }) {
    const M = this.manner, S = this.slow, g = this.g, k = ++this.n, { a, b, yaw, on } = o, f: [number, number] = [Math.sin(yaw), Math.cos(yaw)], r: [number, number] = [Math.cos(yaw), -Math.sin(yaw)], D = Math.hypot(b.x - a.x, b.z - a.z), one = o.kind !== "stand", two = o.kind !== "bound", c0 = this.last, foot = (one ? 1 - c0.foot : 1) as 0 | 1, side = foot ? -1 : 1, q = even(this.seed, k + 0.4),
      e0 = one ? 0.4 : 0.36, e1 = two ? 0.33 : 0.29, H0 = one ? 0.925 : 0.93, H1 = two ? 0.805 : 0.845, far = Math.max(0.15, D - e0 - e1), fly = Math.max(0.2 * S, far / o.fast) * (1 + 0.04 * M.loose * q), vx = far / fly, dy = b.y + H1 - (a.y + H0), vy = (dy + 0.5 * g * fly * fly) / fly, down = vy - g * fly,
      push = one ? clamp(0.67 / (0.96 * vx), 0.11 * S, 0.26 * S) : 0.62 * S, off = on + push, land = off + fly, at = (p: { x: number; z: number }, d: number, w = 0) => ({ x: p.x + f[0] * d + r[0] * w, z: p.z + f[1] * d + r[1] * w }), high = (h: High) => { while (this.high.length && this.high[this.high.length - 1].t >= h.t - 0.02) this.high.pop(); this.high.push(h); }, V = (v: number) => ({ vx: f[0] * v, vz: f[1] * v });
    const rate = (b.y - a.y) / fly, wide = M.wide * (one ? 0.6 : 1) + 0.01, base = { land: one ? -4 : 0, leave: 66, flat: 0.15, lift: one ? 0.42 : 0.55 }, toes = (ft: 0 | 1) => yaw + (ft ? -1 : 1) * M.out * 0.7 * DEG, down2 = two ? 1 : 0;
    if (one) {
      const run = o.fast * S > RUNS; c0.off = Math.min(c0.off, run && o.T < 0.5 * S ? on - 0.03 * S : on + 0.08 * S);
      const own = this.contacts.filter((c) => c.foot === foot).pop(); if (own && own.off > on - 0.1 * S) own.off = on - Math.min(0.42 * S, 0.8 * o.T);
      const p = at(a, 0, side * wide * 0.5); this.contacts.push({ foot, on, off, x: p.x, y: a.y, z: p.z, yaw: toes(foot), ...base, swing: ["run", "walk", 0.4] });
      while (this.over.length > 1 && this.over[this.over.length - 1].t > on - 0.07 * S) this.over.pop(); this.over.push({ t: on, ...at(a, -0.27), ...V(vx * 0.9) }), this.lie({ t: on, y: a.y, v: 0 }), this.reaches(c0, 0.853, a.y), high({ t: on, y: 0.853, v: -0.25, a: -0.5 * g, a2: 1.5 * g });
    } else { for (const c of this.contacts.slice(-2)) if (c.off === Infinity) (c.off = off), (c.leave = 64), (c.lift = 0.5); this.rest(on); const sink = 0.215 + 0.03 * q; high({ t: on + 0.55 * push, y: STAND - sink, v: 0, a: 1.4 * g }); this.over.push({ t: on + 0.5 * push, ...at(a, -0.03), ...V(0.15) }); }
    this.over.push({ t: off, ...at(a, e0), ...V(vx) }), high({ t: off, y: H0, v: vy - rate, a: 0.2 * g, a2: -g });
    this.lie({ t: off, y: a.y, v: rate }), this.lie({ t: land, y: b.y, v: rate });
    this.over.push({ t: land, ...at(b, -e1), ...V(vx) });
    // the ground takes it up: so much of its fall that the knees go down so far, no farther and no sooner
    const take = (two ? 2 : 2.5) * g / (0.75 + 0.25 * M.heavy), sinks = Math.min(two ? 0.24 : 0.18, (down * down) / (2 * take)), slow = (2 * sinks) / Math.max(0.3, -down);
    high({ t: land, y: H1, v: down - rate, a: -g, a2: take }), high({ t: land + slow, y: H1 - sinks,  v: 0, a: take * 0.75 });
    const lands: (0 | 1)[] = two ? [(1 - foot) as 0 | 1, foot] : [(1 - foot) as 0 | 1], stays = two ? 0.5 * S : clamp(0.7 / (0.92 * vx), 0.12 * S, 0.34 * S);
    lands.forEach((ft, i) => { const w = (ft ? -1 : 1) * (two ? M.wide + 0.045 : wide * 0.5), p = at(b, two ? (i ? -0.07 : 0.04) + 0.03 * q : 0, w), t = land + i * 0.028 * S; this.contacts.push({ foot: ft, on: t, off: two ? Infinity : t + stays, x: p.x, y: b.y, z: p.z, yaw: toes(ft), land: two ? 9 : -2, leave: 58, most: two ? 0.48 * S : undefined, flat: 0.16, lift: 0.5, swing: two ? ["tuck", "lead", i || !one ? 0 : 0.5] : o.fast * S > 4 ? ["lead", "sprint", 0.5] : ["lead", "lead", 0] }); });
    this.wend(on, yaw), this.wend(land, yaw);
    // hips and shoulders wind up, and unwind in the air
    const e = one ? side : 0; this.beats.push({ t: on, e: 1.05 * e, run: one ? 1 : 0, leap: 0.4 }, { t: off, e: 0.3 * e, run: one ? 1 : 0.3, leap: 1 }, { t: land, e: -(1 - down2) * 1.05 * e, run: two ? 0.2 : 1, leap: 0.5 }), two && this.beats.push({ t: land + 0.5 * S, e: 0, run: 0, leap: 0 });
    const deep = sinks / 0.2; this.bends.push([{ t: one ? on - 0.12 * S : on, v: 0 }, one ? { t: on + 0.3 * push, v: 7 } : { t: on + 0.55 * push, v: 34 }, { t: off + 0.06 * S, v: one ? -1 : -3 }, { t: land - 0.08 * S, v: two ? 15 : 9 }, { t: land + slow * 1.15, v: (two ? 34 : 20) * deep }, { t: land + slow + 0.42 * S, v: 0 }]);
    // the arms throw the body up, keep it level, and catch the balance
    const w = M.arms * (1 + 0.12 * q), own = (x: Arm, y: Arm): { right: Arm; left: Arm } => (side > 0 ? { right: x, left: y } : { right: y, left: x }), A: (typeof this.reach)[number] = [];
    if (one) A.push({ t: on - 0.16 * S, much: 0, ...own([-30, 12, 70, 8], [20, 10, 80, 12]) }, { t: on + 0.35 * push, much: 0.8, ...own([-38, 20, 58, 0], [10, 14, 72, 14]) }, { t: off + 0.05 * S, much: 1, ...own([-34 * w, 34 * w, 44, 0], [68 * w, 22 * w, 62, 16]) }, { t: off + 0.55 * fly, much: 1, ...own([-22, 56 * w, 34, 0], [44 * w, 52 * w, 46, 4]) });
    else A.push({ t: on, much: 0, right: [0, 8, 20, 6], left: [0, 8, 20, 6] }, { t: on + 0.5 * push, much: 1, right: [-52 * w, 16, 24, 0], left: [-54 * w, 16, 22, 0] }, { t: off, much: 1, right: [96 * w, 16, 34, 8], left: [90 * w, 18, 38, 8] }, { t: off + 0.55 * fly, much: 1, right: [74 * w, 34, 44, 6], left: [66 * w, 36, 46, 6] });
    A.push({ t: land, much: 1, ...own([8, 44 * w, 46, 4], [30, 40 * w, 52, 6]) }, { t: land + slow * 1.2, much: 0.9, ...own([26, 32 * w, 50, 10], [36, 28 * w, 56, 10]) }, { t: land + slow + 0.55 * S, much: 0, ...own([4, 12, 30, 8], [4, 12, 30, 8]) });
    this.reach.push(A);
    this.over.push(two ? { t: land + slow * 1.6 + 0.12 * S, ...at(b, 0.0), ...V(0) } : { t: land + 0.42 * stays, ...at(b, 0.0), ...V(vx * 0.9) });
    this.lie({ t: land + slow, y: b.y, v: 0 }); if (two) high({ t: land + slow + 0.46 * S, y: STAND, v: 0, a: 0 });
    return { t: two ? land + slow + 0.5 * S : land, fly, up: (vy * vy) / (2 * g), vx };
  }
  /** They come to a stand where the last foot is: the other comes up beside it, and the weight settles between them. */
  halt() {
    const c0 = this.last, yaw = c0.yaw - (c0.foot ? -1 : 1) * this.manner.out * DEG, r: [number, number] = [Math.cos(yaw), -Math.sin(yaw)], f: [number, number] = [Math.sin(yaw), Math.cos(yaw)], w = 2 * this.manner.wide + 0.05, k = c0.foot ? 1 : -1, ahead = 0.02 + 0.09 * even(this.seed + 1, c0.on), x = c0.x + r[0] * w * k + f[0] * ahead, z = c0.z + r[1] * w * k + f[1] * ahead, on = c0.on + 0.62 * this.slow, foot = (1 - c0.foot) as 0 | 1;
    c0.off = Infinity;
    this.contacts.push({ foot, on, off: Infinity, x, y: this.ground(x, z), z, yaw: yaw + (foot ? -1 : 1) * this.manner.out * DEG, land: -4, leave: 40, most: 0.5 * this.slow, flat: 0.1, lift: 0.7, swing: ["walk", "walk", 0] });
    const mx = (x + c0.x) / 2, mz = (z + c0.z) / 2; this.hold(on + 0.35 * this.slow, mx, mz);
    this.beats.splice(this.beats.length - 1, 0, { t: on, e: 0.12 * (foot ? -1 : 1), run: 0, leap: 0 });
  }
  /** They turn where they stand, foot by foot, until they look that way (at most a good quarter at once). Where to they then look. */
  turn(to: number, on: number): number {
    const S = this.slow, O = this.over[this.over.length - 1], from = this.heading(on), all = clamp(near(from, to) - from, -1.35, 1.35), yaw = from + all, first = (all > 0 ? 0 : 1) as 0 | 1, w = this.manner.wide + 0.03; this.rest(on), this.wend(on + 0.12 * S, from);
    [first, (1 - first) as 0 | 1].forEach((foot, i) => {
      const t = on + (0.5 + 0.56 * i) * S, face = from + all * (i ? 1 : 0.62), k = (foot ? -w : w) * (1 + 0.3 * rnd(this.seed, on)), a = (foot ? -1 : 1) * 0.075 * even(this.seed + 1, on), x = O.x + Math.cos(yaw) * k + Math.sin(yaw) * a, z = O.z - Math.sin(yaw) * k + Math.cos(yaw) * a, was = this.contacts.filter((c) => c.foot === foot).pop(); if (was) (was.off = t - 0.4 * S), (was.leave = 24);
      this.contacts.push({ foot, on: t, off: Infinity, x, y: this.ground(x, z), z, yaw: face + (foot ? -1 : 1) * this.manner.out * DEG, slope: this.steep(x, z, face), land: 6, leave: 45, most: 0.5 * S, flat: 0.1, lift: 0.7, swing: ["walk", "walk", 0] });
      this.high.push({ t: t - 0.2 * S, y: STAND - 0.008, v: 0, a: 0 }, { t: t + 0.06 * S, y: STAND - 0.014, v: 0, a: 0 });
      this.beats.push({ t, e: 0, run: 0, leap: 0 }), this.wend(t + 0.05 * S, i ? yaw : from + all * 0.5);
    });
    const t = on + 1.3 * S; this.hold(t, O.x, O.z); return yaw;
  }
  /** What was more than some seconds ago is forgotten. */
  forget(t: number) { while (this.contacts.length > 8 && this.contacts[2].off < t) this.contacts.shift(); while (this.over.length > 8 && this.over[3].t < t) this.over.shift(); while (this.high.length > 10 && this.high[4].t < t) this.high.shift(); while (this.beats.length > 8 && this.beats[3].t < t) this.beats.shift(); while (this.lies.length > 8 && this.lies[3].t < t) this.lies.shift(); while (this.ways.length > 6 && this.ways[3].t < t) this.ways.shift(); this.bends = this.bends.filter((q) => q[q.length - 1].t > t); this.reach = this.reach.filter((q) => q[q.length - 1].t > t); }
  /** (Each leap has its own, from nothing to nothing: what comes later changes nothing that has begun.) */
  private bent(t: number) { let sum = 0; for (const B of this.bends) { if (t <= B[0].t || t >= B[B.length - 1].t) continue; let i = 0; while (t > B[i + 1].t) i++; sum += lerp(B[i].v, B[i + 1].v, smooth(B[i].t, B[i + 1].t, t)); } return sum; }
  private armed(q: Arm, side: "right" | "left", t: number): Arm { for (const B of this.reach) { if (t <= B[0].t || t >= B[B.length - 1].t) continue; let i = 0; while (t > B[i + 1].t) i++; const a = B[i], b = B[i + 1], k = smooth(a.t, b.t, t), much = lerp(a.much, b.much, k); q = q.map((v, j) => lerp(v, lerp(a[side][j], b[side][j], k), much)) as Arm; } return q; }

  /** The hips' middle at a moment. */
  hips(t: number): V3 {
    const O = this.over; let i = 0; while (i < O.length - 2 && t > O[i + 1].t) i++;
    // (nobody goes back a little before they go on: at no place faster than the ways before and after it allow)
    const slope = (j: number): [number, number] => { const o = O[j], a = O[Math.max(0, j - 1)], b = O[Math.min(O.length - 1, j + 1)], h0 = o.t - a.t, h1 = b.t - o.t; let x = o.vx ?? 0, z = o.vz ?? 0; if (o.vx === undefined) { if (h0 <= 0 || h1 <= 0) return h0 + h1 > 0 ? [(b.x - a.x) / (b.t - a.t), (b.z - a.z) / (b.t - a.t)] : [0, 0]; const of = (k: "x" | "z") => (((o[k] - a[k]) / h0) * h1 + ((b[k] - o[k]) / h1) * h0) / (h0 + h1); (x = of("x")), (z = of("z")); } const v = Math.hypot(x, z), most = Math.min(h0 > 0 ? (2.2 * Math.hypot(o.x - a.x, o.z - a.z)) / h0 : 99, h1 > 0 ? (2.2 * Math.hypot(b.x - o.x, b.z - o.z)) / h1 : 99), k = v > most ? most / v : 1; return [x * k, z * k]; };
    const a = O[i], b = O[Math.min(O.length - 1, i + 1)], h = b.t - a.t, va = slope(i), vb = a === b ? va : slope(i + 1), go = (k: "x" | "z", q: 0 | 1) => (h <= 0 || t >= b.t ? b[k] + (t > b.t ? vb[q] * (t - b.t) : 0) : t <= a.t ? a[k] : quint(h, a[k], va[q], 0, b[k], vb[q], 0, t - a.t));
    const H = this.high; let j = 0; while (j < H.length - 2 && t > H[j + 1].t) j++;
    const p = H[j], q = H[Math.min(H.length - 1, j + 1)], y = q === p || t <= p.t ? p.y : t >= q.t ? q.y : quint(q.t - p.t, p.y, p.v, p.a2 ?? p.a, q.y, q.v, q.a, t - p.t);
    return [go("x", 0), y + this.land(t), go("z", 1)];
  }
  /** Which way the body goes, from one thing it does to the next. */
  private ways: { t: number; yaw: number }[] = [];
  private wend(t: number, yaw: number) { const Y = this.ways; while (Y.length && Y[Y.length - 1].t >= t - 0.02) Y.pop(); Y.push({ t, yaw: Y.length ? near(Y[Y.length - 1].yaw, yaw) : yaw }); }
  heading(t: number) {
    const Y = this.ways, long = 0.8 * this.slow; let i = 0; while (i < Y.length - 2 && t > Y[i + 1].t) i++; const a = Y[i], b = Y[Math.min(Y.length - 1, i + 1)], h = b.t - a.t; if (a === b || t >= b.t) return b.yaw; if (t <= a.t) return a.yaw;
    if (h > long) return lerp(a.yaw, b.yaw, smooth(b.t - long, b.t, t));
    const at = (j: number) => { const p = Y[j - 1], q = Y[j + 1]; return p && q && Y[j].t - p.t <= long && q.t - Y[j].t <= long ? (q.yaw - p.yaw) / (q.t - p.t) : 0; }, u = (t - a.t) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a.yaw + (u3 - 2 * u2 + u) * h * at(i) + (3 * u2 - 2 * u3) * b.yaw + (u3 - u2) * h * at(i + 1);
  }
  private beat(t: number) { const B = this.beats; let i = 0; while (i < B.length - 2 && t > B[i + 1].t) i++; const a = B[i], b = B[Math.min(B.length - 1, i + 1)], k = b.t <= a.t ? 1 : smooth(0, 1, (t - a.t) / (b.t - a.t)), c = b.t <= a.t ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * clamp((t - a.t) / (b.t - a.t))); return { e: lerp(a.e, b.e, c), run: lerp(a.run, b.run, k), leap: lerp(a.leap, b.leap, k) }; }
  /** How the foot of a contact lies at a moment of it: tilt (radians, toes down is more), and where its ankle is. */
  private rolls(c: Contact, t: number, hip?: V3): { tilt: number; ankle: V3 } {
    // (whoever stands long comes down and leaves no more slowly than who walks)
    const most = c.most ?? Math.min(c.off - c.on, 0.85 * this.slow), a0 = clamp((t - c.on) / most), u = c.most || c.off - c.on > most + 1e-6 ? Math.max(Math.min(a0, 0.35), clamp(1 - (c.off - t) / most)) : a0, f: V3 = [Math.sin(c.yaw), 0, Math.cos(c.yaw)], base: V3 = [c.x, c.y, c.z], g = c.slope ?? 0, cg = Math.cos(g), sg = Math.sin(g);
    let tilt = u < c.flat ? c.land * DEG * (1 - smooth(0, 1, u / c.flat)) : u > c.lift ? c.leave * DEG * ((u - c.lift) / (1 - c.lift)) ** 2.1 : 0;
    // (over the ball, or over the heel: the ankle goes round it)
    const place = (a: number): V3 => { const q = a > 0 ? BODY.ball : -BODY.heel, cs = Math.cos(a), sn = Math.sin(a), x0 = q - q * cs + BODY.ankle * sn, y0 = q * sn + BODY.ankle * cs, x = x0 * cg - y0 * sg, y = x0 * sg + y0 * cg; return add(add(base, mul(f, x)), [0, y, 0]); };
    // (a leg is only so long: the heel comes up as soon as the body has gone so far)
    if (hip && dot(sub(hip, base), f) > 0 && len(sub(place(tilt), hip)) > LEG) { let a = tilt, b = 78 * DEG; const far = len(sub(place(b), hip)); if (far < LEG) { for (let i = 0; i < 18; i++) { const m = (a + b) / 2; len(sub(place(m), hip)) > LEG ? (a = m) : (b = m); } tilt = b; } else if (far < len(sub(place(a), hip))) tilt = b; }
    return { tilt: tilt - g, ankle: place(tilt) };
  }
  /** The body from the hips up, but for the arms: what the legs hang on. */
  private trunk(t: number) {
    const M = this.manner, { e, run, leap } = this.beat(t), late = this.beat(t - 0.05 * this.slow), yaw = this.heading(t), d = 0.05, M0 = this.hips(t), idle = 1 - smooth(0.05, 0.45, Math.hypot(...[0, 2].map((i) => (this.hips(t + d)[i] - this.hips(t - d)[i]) / (2 * d)))), shift = idle * this.shifts(t), P: V3 = [M0[0] + Math.cos(yaw) * 0.046 * shift, M0[1] - 0.012 * Math.abs(shift) - 0.05 * this.careful, M0[2] - Math.sin(yaw) * 0.046 * shift], P0 = this.hips(t - d), P1 = this.hips(t + d), v: V3 = mul(sub(P1, P0), 1 / (2 * d)), Q0 = this.hips(t - WIDE), Q1 = this.hips(t + WIDE), a = mul(add(sub(Q1, mul(M0, 2)), Q0), 1 / (WIDE * WIDE)), f: V3 = [Math.sin(yaw), 0, Math.cos(yaw)], fast = dot(v, f) * this.slow, push = clamp((dot(a, f) * this.size) / 9.81, -0.35, 0.35),
      lean = (lerp(2.5, 4 + 1.05 * clamp(fast, 2, 8), run) + M.lean + this.bent(t) + 21 * this.careful) * DEG + 0.5 * push, side = this.stood(t) * (1 - idle) + 1.5 * shift;
    const pelvis = turned(0.45 * lean + 1.5 * DEG * run, (-4.5 - 2.5 * run) * DEG * M.twist * e, (0.6 * run - 3.6) * DEG * side), chest = turned(lean, (6 + 6.5 * run) * DEG * M.twist * late.e, 1.4 * DEG * side);
    return { P, yaw, v, a, e, late, run, leap, lean, pelvis, chest, side, fast };
  }
  /** Whoever stands shifts their weight from one leg to the other every few seconds (-1 to 1). */
  private shifts(t: number) { const T = 5.2 * this.slow, k = Math.floor(t / T), at = (n: number) => (n % 2 ? 1 : -1) * (0.35 + 0.65 * rnd(this.seed + 2, n)); return lerp(at(k - 1), at(k), smooth(0, 0.3, t / T - k)); }
  /** Over which foot the weight is (+1 the right, -1 the left), going over from one to the other evenly. */
  private stood(t: number) { let s = 0; for (const c of this.contacts) { const e = c.off === Infinity ? 1 : smooth(0, 1, (c.off - t) / Math.min(0.16 * this.slow, 0.5 * (c.off - c.on))); s += (c.foot ? -1 : 1) * smooth(0, 1, (t - c.on) / (0.12 * this.slow)) * (t > c.off ? 0 : e); } return clamp(s, -1, 1); }
  private hipAt(T: ReturnType<Walker["trunk"]>, foot: 0 | 1): V3 { const o = by(T.pelvis, [0, 0, foot ? -BODY.hip : BODY.hip]), s = Math.sin(T.yaw), c = Math.cos(T.yaw); return [T.P[0] + s * o[0] + c * o[2], T.P[1] + o[1], T.P[2] + c * o[0] - s * o[2]]; }
  /** From the hip to the ankle as angles: the thigh against upright, the knee's bend, how far the leg stands out to the right; and the foot's tilt against the shin. */
  private angles(hip: V3, ankle: V3, yaw: number, tilt: number) {
    const d = sub(ankle, hip), s = Math.sin(yaw), c = Math.cos(yaw), x = d[0] * s + d[2] * c, z = d[0] * c - d[2] * s, w = Math.atan2(z, -d[1]), y = Math.hypot(d[1], z), l = clamp(Math.hypot(x, y), 0.12, LEG), A = BODY.thigh, B = BODY.shin, knee = Math.PI - Math.acos(clamp((A * A + B * B - l * l) / (2 * A * B), -1, 1)), thigh = Math.atan2(x, y) + Math.asin(clamp((B * Math.sin(knee)) / l, -1, 1));
    return [thigh, knee, w, tilt - (knee - thigh)] as [number, number, number, number];
  }
  /** How a leg leaves the ground and comes down again, and how fast: worked out once for each swing. */
  private ends = new WeakMap<Contact, [number, number, number, number][]>();
  private leg(foot: 0 | 1, t: number, T: ReturnType<Walker["trunk"]>): { q: [number, number, number, number]; tilt: number; down: number; yaw: number } {
    const C = this.contacts.filter((c) => c.foot === foot); let i = C.length - 1; while (i > 0 && C[i].on > t) i--;
    const c = C[i], hip = this.hipAt(T, foot);
    if (t <= c.off || i === C.length - 1) { const o = this.rolls(c, Math.min(t, c.off), hip); return { q: this.angles(hip, o.ankle, T.yaw, o.tilt), tilt: o.tilt, down: t <= c.off ? 1 : 0, yaw: c.yaw - T.yaw }; }
    // in the air: from how it left to how it will land, as such a leg swings
    const n = C[i + 1], h = n.on - c.off, u = (t - c.off) / h, d = 0.012, end = (o: Contact, at: number) => { const U = this.trunk(at), H = this.hipAt(U, foot), R = this.rolls(o, at, H); return this.angles(H, R.ankle, U.yaw, R.tilt); },
      kept = this.ends.get(n) ?? [end(c, c.off), end(c, c.off - d), end(n, n.on), end(n, n.on + d)], [a0, a1, b0, b1] = kept, [k0, k1, k] = n.swing, S0 = SWING[k0], S1 = SWING[k1], N = (x: number) => [lerp(S0.thigh(x), S1.thigh(x), k) * DEG, lerp(S0.knee(x), S1.knee(x), k) * DEG, lerp(a0[2], b0[2], smooth(0, 1, x)), lerp(S0.ankle(x), S1.ankle(x), k) * DEG], x = 0.004, n0 = N(0), n1 = N(1), nu = N(u), m0 = N(x), m1 = N(1 - x);
    this.ends.set(n, kept);
    // (what is measured holds in the middle; how it really left and really lands goes over into that within the first half and the last third)
    const A = 0.5, B = 0.34, ease = [1, 1, 1, 0.35], q = nu.map((v, j) => { const v0 = (clamp(((a0[j] - a1[j]) / d) * h, -12, 12) - (m0[j] - n0[j]) / x) * ease[j], v1 = (clamp(((b1[j] - b0[j]) / d) * h, -12, 12) - (n1[j] - m1[j]) / x) * ease[j]; return v + (u < A ? quint(A, a0[j] - n0[j], v0 * 0.7, 0, 0, 0, 0, u) : 0) + (u > 1 - B ? quint(B, 0, 0, 0, b0[j] - n1[j], v1 * 0.7, 0, u - 1 + B) : 0); }) as [number, number, number, number];
    q[1] = Math.max(0.03, q[1]);
    // (its toes clear the ground)
    const y = hip[1] - (BODY.thigh * Math.cos(q[0]) + BODY.shin * Math.cos(q[0] - q[1])) * Math.cos(q[2]), tilt0 = q[3] + q[1] - q[0], low = y - Math.max(BODY.ball * Math.sin(tilt0) + 0.07 * Math.cos(tilt0), -BODY.heel * Math.sin(tilt0) + 0.07 * Math.cos(tilt0)), floor = lerp(c.y, n.y, smooth(0.2, 0.8, u)) + 0.018 * Math.sin(Math.PI * u); if (low < floor) { const k2 = (floor - low) * 1.5 * smooth(0, 0.12, u) * smooth(1, 0.88, u); (q[0] += k2 * 1.1), (q[1] += k2 * 2.3); }
    return { q, tilt: q[3] + q[1] - q[0], down: 0, yaw: near(c.yaw, lerp(c.yaw, near(c.yaw, n.yaw), smooth(0.1, 0.9, u))) - T.yaw };
  }
  /** Where they look, if at something: how far to the right of ahead and how far up (radians). */
  gaze?: (t: number) => { right: number; up: number };
  /** What an arm does instead of swinging, and how much of it (0 to 1). */
  arms?: (t: number, side: "right" | "left") => { much: number; arm: Arm } | undefined;
  /** Where a hand is to be instead (its middle, in the body's own frame about the ground under the hips: ahead, up, to the right), and how much of that: a rope it holds. */
  grip?: (t: number, side: "right" | "left") => { much: number; at: V3 } | undefined;
  /** How careful they go: stooped, and with bent knees (0 to 1). */
  careful = 0;
  pose(t: number): Pose {
    const T = this.trunk(t), M = this.manner, b = T.yaw, look = this.gaze?.(t) ?? { right: 0, up: 0 }, P: V3 = [0, BODY.stand, 0], pelvis: Joint = { p: P, r: T.pelvis };
    // up the back: each part turned some more than the one below; the breath, when there is time for it
    const idle = 1 - smooth(0.1, 0.5, Math.abs(T.fast)), breath = Math.sin((t * 1.55) / this.slow + this.seed * 5) * DEG, mid = T.pelvis.map((v, i) => norm(add(v, T.chest[i]))) as [V3, V3, V3], waist: Joint = { p: add(P, by(T.pelvis, [0, BODY.waist, 0])), r: mid }, lookC = turned(T.lean - (0.5 + 0.7 * idle) * breath, (6 + 6.5 * T.run) * DEG * M.twist * T.late.e + 0.32 * look.right, 1.4 * DEG * T.side), chest: Joint = { p: add(waist.p, by(mid, [0, BODY.chest - BODY.waist, 0])), r: lookC },
      neck = add(chest.p, by(chest.r, [0, BODY.neck - BODY.chest, 0])), head: Joint = { p: neck, r: turned(lerp(0.05, 0.1, T.run) + 0.18 * Math.min(T.lean, 0.2) + 0.5 * Math.max(0, T.lean - 0.2) * 0.5 - look.up, 0.94 * look.right + 0.12 * DEG * T.late.e, 0) };
    const thigh: Joint[] = [], shin: Joint[] = [], foot: Joint[] = [], toe: Joint[] = [], told = { thigh: [0, 0], knee: [0, 0], tilt: [0, 0] } as Pose["told"];
    for (const f of [0, 1] as const) {
      const L = this.leg(f, t, T), [a, k, w] = L.q, hip = add(P, by(T.pelvis, [0, 0, f ? -BODY.hip : BODY.hip])), cw = Math.cos(w), sw = Math.sin(w), dir = (q: number): V3 => [Math.sin(q), -Math.cos(q) * cw, Math.cos(q) * sw], right: V3 = [0, sw, cw], knee = add(hip, mul(dir(a), BODY.thigh)), ankle = add(knee, mul(dir(a - k), BODY.shin)), turn = L.yaw * 0.6;
      const R = (d: V3) => { const r = along(d, right), c = Math.cos(turn), s = Math.sin(turn); return [add(mul(r[0], c), mul(r[2], s)), r[1], add(mul(r[2], c), mul(r[0], -s))] as [V3, V3, V3]; };
      thigh.push({ p: hip, r: R(dir(a)) }), shin.push({ p: knee, r: R(dir(a - k)) });
      const fr = turned(L.tilt, L.yaw, 0), ballAt = add(ankle, by(fr, [BODY.ball, -0.069, 0])), flat = L.down ? Math.max(0, L.tilt) : Math.max(0, L.tilt) * 0; foot.push({ p: ankle, r: fr }), toe.push({ p: ballAt, r: turned(L.tilt - flat * (L.down ? 0.92 : 0), L.yaw, 0) });
      (told.thigh[f] = a / DEG), (told.knee[f] = k / DEG), (told.tilt[f] = L.tilt / DEG);
    }
    // the arms: each against the leg of its side, a little late; bent and high in a run
    const upper: Joint[] = [], fore: Joint[] = [], E = this.beat(t - 0.045 * this.slow).e, E2 = this.beat(t - 0.085 * this.slow).e;
    for (const f of [0, 1] as const) {
      const s = f ? -1 : 1, e = -s * E, e2 = -s * E2, A = M.arms * (1 + 0.1 * s * M.side), swing = lerp(-4 + (e > 0 ? 13 : 19) * e * A, -14 + (e > 0 ? 27 : 31) * e * A, T.run), outw = lerp(7, 13 - 4 * e, T.run), bend = lerp(17 + 11 * Math.max(-0.4, e2) * A + 4 * idle, M.elbow + (e2 > 0 ? 12 : 16) * e2, T.run), inn = lerp(6, 14 + 13 * Math.max(-0.5, e2), T.run);
      let q: [number, number, number, number] = [swing + 2 * T.leap, outw, bend, inn]; const o = this.arms?.(t, f ? "left" : "right"); if (o) q = q.map((v, j) => lerp(v, o.arm[j], o.much)) as typeof q; q = this.armed(q, f ? "left" : "right", t);
      const [sw, ou, be, tw] = q.map((v) => v * DEG), sh = add(chest.p, by(chest.r, [BODY.shoulder[0], BODY.shoulder[1] - BODY.chest, s * BODY.shoulder[2]])),
        // (hanging, it is turned ahead about the shoulder, then out to its side; the forearm bends ahead and inward)
        u: V3 = [Math.sin(sw), -Math.cos(sw) * Math.cos(ou), s * Math.cos(sw) * Math.sin(ou)], hinge = norm(sub([0, 0, 1], mul(u, u[2]))), ahead = cross(hinge, u), fd = norm(add(add(mul(u, Math.cos(be)), mul(ahead, Math.sin(be))), [0, 0, -s * Math.sin(tw) * Math.sin(be)]));
      let du = by(chest.r, u), df = by(chest.r, fd); const hz = by(chest.r, [0, 0, 1]), hold = this.grip?.(t, f ? "left" : "right");
      if (hold && hold.much > 0) {
        // (upper arm and forearm so that the hand is there, the elbow down and out)
        const d = sub(hold.at, sh), l = clamp(len(d), 0.12, (BODY.upper + BODY.fore) * 0.995), n = norm(d), a = Math.acos(clamp((BODY.upper ** 2 + l * l - BODY.fore ** 2) / (2 * BODY.upper * l), -1, 1)), pole: V3 = [-0.6, -0.55, 0.55 * s], side = norm(sub(pole, mul(n, dot(pole, n)))), u1 = norm(add(mul(n, Math.cos(a)), mul(side, Math.sin(a)))), f1 = norm(sub(mul(n, l), mul(u1, BODY.upper)));
        (du = norm(add(mul(du, 1 - hold.much), mul(u1, hold.much)))), (df = norm(add(mul(df, 1 - hold.much), mul(f1, hold.much))));
      }
      const el = add(sh, mul(du, BODY.upper)); upper.push({ p: sh, r: along(du, hz) }), fore.push({ p: el, r: along(df, hz) });
    }
    // the pack hangs on the back: it comes after what the back does, up and down, and swings a little
    const drop = clamp((-this.accel(t - 0.05) / this.g) * 0.012, -0.022, 0.022), pack: Joint = { p: add(chest.p, by(chest.r, [0, drop, 0])), r: turned(T.lean + drop * 1.2, (6 + 6.5 * T.run) * DEG * M.twist * this.beat(t - 0.1 * this.slow).e * 0.8 + 0.32 * look.right, 1.4 * DEG * T.side) };
    return { at: [T.P[0], T.P[1] - BODY.stand, T.P[2]], yaw: b, pelvis, waist, chest, head, thigh: thigh as Pose["thigh"], shin: shin as Pose["shin"], foot: foot as Pose["foot"], toe: toe as Pose["toe"], upper: upper as Pose["upper"], fore: fore as Pose["fore"], pack, told };
  }
  private accel(t: number) { const d = 0.03; return (this.hips(t + d)[1] - 2 * this.hips(t)[1] + this.hips(t - d)[1]) / (d * d); }
}
/** A gap on the way: where one leaps off and where one comes down (the ankles), at which metre of the way each is, and which way one looks. */
export interface Gap { s0: number; s1: number; a: { x: number; y: number; z: number }; b: { x: number; y: number; z: number }; yaw: number; /** Whether there is room to run up to it, and to run on after it (body metres of ground before and after). */ before: number; after: number }
/** Somebody who goes along a way, at the pace they are bidden: plans their steps far enough ahead. `at`: a place of the way by its metre (body metres). */
export class Goer {
  /** How far along the way the last planned foot is; how fast they go there (as a human of 1.75 m would); whether they stand. */
  s = 0; v = 0; still = true;
  /** The gaps ahead, the nearest first. */
  gaps: Gap[] = [];
  private n = 0;
  private from = 0;
  private kind?: { of: Gap; kind: Leap; go?: boolean };
  /** They run: nobody stops for a leap. */
  runs = false;
  /** Whether somebody may leap now, for where they would land another may still stand (0: not yet, and they wait a little before the edge; 1: they may, but must not run on; 2: as they like). */
  may?: (g: Gap) => 0 | 1 | 2;
  /** Which way whoever stands would rather look (a view), if any. */
  face?: (t: number) => number | undefined;
  /** At which moment the body is at which metre of the way. */
  private metres: { t: number; s: number }[] = [];
  metre(t: number) { const M = this.metres; let i = 0; while (i < M.length - 2 && t > M[i + 1].t) i++; const a = M[i], b = M[Math.min(M.length - 1, i + 1)]; return b.t > a.t ? lerp(a.s, b.s, clamp((t - a.t) / (b.t - a.t))) : b.s; }
  private yaw = 0;
  constructor(readonly who: Walker, private at: (s: number) => [number, number], /** How far to the right of the way they go. */ public lane: (s: number) => number = () => 0) {}
  private place(s: number, off: number): { x: number; z: number; yaw: number } { const [ax, az] = this.at(s - 0.5), [bx, bz] = this.at(s + 0.5), [x, z] = this.at(s), yaw = Math.atan2(bx - ax + 1e-9, bz - az), l = this.lane(s), k = l + off, turn = Math.atan2(this.lane(s + 0.4) - this.lane(s - 0.4), 0.8); return { x: x + Math.cos(yaw) * k, z: z - Math.sin(yaw) * k, yaw: yaw + turn }; }
  /** They stand there at once, or go at so much already (their first step comes from standing all the same: a while before anybody sees them). */
  begin(t: number, s: number, v = 0) { this.s = s; this.v = v * this.who.slow; this.still = true; this.kind = undefined; const p = this.place(s, 0); this.who.stand(t, p.x, p.z, p.yaw); this.yaw = p.yaw; this.from = t; this.metres = [{ t: t - 1, s }, { t, s }]; }
  /** Until when it is settled what they do: nothing before that changes any more. */
  get known() { return this.still ? this.from - WIDE : this.who.settled; }
  /** Steps are planned until everything up to `t` is settled, for who should go at `want` (body metres a second) then and there. */
  plan(t: number, want: (t: number, s: number) => number) { for (let i = 0; i < 400 && this.known < t; i++) { const f = this.from, s = this.s, was = this.still; this.next(want); if (!this.still || !was || this.s !== s) this.metres.push({ t: (this.still ? this.from : this.who.until) + 0.05, s: this.s }); else if (this.from !== f) this.metres.push({ t: this.from, s }); } while (this.metres.length > 12 && this.metres[2].t < t - 3) this.metres.shift(); }
  /** Which kind of leap it is to be: at a run off one foot and on; slower now this, now that. */
  private leaps(g: Gap, v: number, tight: boolean): Leap {
    if (this.kind?.of !== g) { const D = Math.hypot(g.b.x - g.a.x, g.b.z - g.a.z), q = rnd(this.who.seed + 11, ++this.n), stand = (g.before < 1.1 || (this.still && g.s0 - this.s < 1.3) || (q < 0.3 && v < 1.8)) && (D < 2.15 || this.still || g.before < 1.1); this.kind = { of: g, kind: (v > 1.9 || this.runs) && !tight ? "bound" : stand ? "stand" : q < 0.62 || g.after < 1.2 || tight ? "both" : "bound" }; }
    return this.kind.kind;
  }
  private next(want: (t: number, s: number) => number) {
    const w = this.who, M = w.manner, S = w.slow, now = this.still ? this.from : w.until, asks = Math.max(0, want(now + 0.25 * S, this.s)) * S; while (this.gaps.length && this.gaps[0].s1 <= this.s + 0.05) this.gaps.shift();
    const g = this.gaps[0], left = g ? g.s0 - this.s : Infinity,
      // (whoever has begun to run up to it leaps)
      may = g && left < 5 ? (this.may?.(g) ?? 2) : 2, waits = may === 0 && !(this.kind?.of === g && this.kind.go) && (this.still || left > (this.v > 2 ? 0.9 : 0.5) * this.v), goal = waits ? Math.min(asks, left < 0.75 ? 0 : 0.7 * (left - 0.45) + 0.2) : asks;
    if (this.still) {
      const to = goal < 0.25 ? this.face?.(now) : g && left < 0.12 ? g.yaw : this.place(this.s + 0.5, 0).yaw, off = to === undefined ? 0 : near(this.yaw, to) - this.yaw;
      if (Math.abs(off) > (goal < 0.25 ? 0.42 : 0.75)) { this.yaw = w.turn(this.yaw + off, now); this.from = w.until + 0.35 * S; return; }
      if (g && left < 0.12) { if (goal < 0.25) { this.from = now + 0.1; return; } const o = w.leap({ kind: "stand", a: g.a, b: g.b, yaw: g.yaw, on: now + 0.1 * S, fast: 2.6 / S, T: 1 }); (this.s = g.s1), (this.from = o.t), (this.v = 0), (this.yaw = g.yaw), this.gaps.shift(); return; }
      if (goal < 0.25) { this.from = now + 0.1; return; }
    } else if (goal < 0.25 && this.v < 1.6 && !(g && left < 1.6 && this.v > 1.2)) { this.yaw = this.place(this.s, 0).yaw; w.halt(); (this.still = true), (this.v = 0), (this.from = w.until + 0.45 * S); return; }
    // (before a leap one runs up to it, so fast that it need not be a high one; or walks up to the edge and stands)
    const kind = g && left < 5 && !waits ? this.leaps(g, goal, may < 2) : undefined, D = g ? Math.hypot(g.b.x - g.a.x, g.b.z - g.a.z) : 0, off = clamp((D - 0.7) / 0.5, 2.3, 4), aim = !kind ? goal : kind === "stand" ? Math.min(goal, 1.1) : left < 2.6 || goal > off ? Math.max(goal, off) : goal, up = kind && kind !== "stand" && left < 2.6; if (kind && left < 2.6) this.kind!.go = true;
    const faster = (v: number) => clamp(aim, v - (v > RUNS ? 0.9 : 0.42), v + (up ? 0.95 : v > RUNS ? 0.7 : v < 0.1 ? 0.75 : 0.5)), // (a step is as long as the pace from the one before to this one asks for)
      between = (v: number, u: number) => (v < RUNS && u < RUNS ? Math.max(0.45, (v + u) / 2) : Math.max(0.45, u)), length = (v: number, set: boolean) => { const G = gaitAt(v); return G.long * M.long ** (G.run ? 0.6 : 1) * (set ? 0.82 : 1); };
    const set = this.v < 0.1; const v = faster(this.v), mean = between(this.v, v); let long = length(mean, set);
    if (kind) {
      // so many steps as fit best up to the edge, all of them a little longer or shorter for it
      let u = v, sum = long, n = 1; while (n < 12) { const q = faster(u), l = length(between(u, q), false); if (sum + 0.5 * l >= left) break; (u = q), (sum += l), n++; }
      long *= clamp(left / sum, 0.6, 1.35);
      if (this.still) w.rest(now);
      if (n === 1 && (Math.abs(long - left) < 0.45 || long > left - 0.35)) {
        const T = (left / Math.max(0.6, (this.v + v) / 2)) * S * (set ? 1.1 : 1), on = this.still ? now + 0.8 * S : w.last.on + Math.max(0.3 * S, T);
        if (kind === "stand") { w.step({ x: g!.a.x, z: g!.a.z, yaw: g!.yaw, on, T: Math.max(0.3 * S, T), v: Math.max(0.5, v) / S, foot: this.still ? 0 : undefined }); (this.yaw = g!.yaw), w.halt(); (this.s = g!.s0), (this.v = 0), (this.still = true), (this.from = w.until + 0.3 * S); return; }
        const fast = clamp(Math.max(v, off), 2.3, 8) / S, o = w.leap({ kind, a: g!.a, b: g!.b, yaw: g!.yaw, on, fast, T: Math.max(0.3 * S, T) }); this.s = g!.s1; this.gaps.shift();
        this.yaw = g!.yaw; if (kind === "both") (this.still = true), (this.v = 0), (this.from = o.t); else (this.still = false), (this.v = Math.min(o.vx * S, 7)); return;
      }
    } else long *= (1 + 0.028 * M.loose * even(w.seed + 3, this.n + 1)) / (1 + 1.1 * Math.min(0.6, Math.abs(w.climb(this.place(this.s, 0), this.place(this.s + long, 0), long))));
    const k = ++this.n, G = gaitAt(Math.max(0.45, v)), T = (long / mean) * S * (set ? 1.1 : 1), foot = this.still ? ((even(w.seed, k) > 0 ? 1 : 0) as 0 | 1) : ((1 - w.last.foot) as 0 | 1), wide = (foot ? -1 : 1) * (M.wide * (1 - 0.45 * G.run) + 0.012 * M.loose * even(w.seed + 5, k));
    this.s += long; const on = this.still ? now + 0.8 * S : w.last.on + T;
    if (this.still && !kind) w.rest(now);
    w.step({ ...this.place(this.s, wide), on, T: this.still ? 0.8 * S : T, v: v / S, foot }); (this.v = v), (this.still = false);
  }
}
