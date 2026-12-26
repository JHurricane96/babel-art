// The party: three grown travellers, always the same, who walk before us and lead (four with characters of their own until 2026-12-25; the owner: "I think we should stick with 3 adult travelers"); and where the camera goes to see them. (The owner, 2026-12-25: "The camera just goes on the bridge but doesn't follow travelers, unlike the previous sprite
// Vista." docs/strata-floating-islands.md.) From behind as a rule, along the way itself, for the eye goes there some metres up anyway; beside a bridge, out over what it goes over, while they cross it. One shot goes over into the other
// slowly, and nothing is ever cut. Behind `?party` until the owner has seen it. Arithmetic only: metres of the world, x east, z north; seconds.
import type { Deck } from "./decks";
import { PARTY as WHO } from "../concept/models/painted-party";
import type { Moment } from "./herd";
import { bonesOf } from "./motion/skin";
import { type Arm, BODY, type Gap, Goer, type Manner, PLAIN, type V3, Walker } from "./motion/stride";
/** Who they are (concept/models/painted-party.ts): how far behind the first each goes (m), and how far to the side of the way. */
export const PARTY = [
    // (loosely: in a row one would hide the next)
    { kind: "walker-red", back: 0, side: 0.9 },
    { kind: "walker-ochre", back: 2.1, side: -1.1 },
    { kind: "walker-blue", back: 4.7, side: 1.2 },
  ],
  /** How far behind the first of them their middle is. */
  MIDDLE = 2.3,
  /** As large as all people here are: a little more than life. */
  LARGE = 1.3;
type Way = (s: number) => [number, number];
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Which way it goes at a place of it (a unit), its corners cut. */
const along = (at: Way, s: number, r: number): [number, number] => { const [ax, az] = at(s - r), [bx, bz] = at(s + r), l = Math.hypot(bx - ax, bz - az) || 1; return [(bx - ax) / l, (bz - az) / l]; };

/** A gap with stones to leap on, by the way: its two edges, first and last, and each stone between (middle, how high, how far it reaches, and at which metre of the way). */
export type Stones = { x: number; z: number; y: number; r: number; s: number }[];
/** What the place asks of them: how much room there is beside the way and whether there is a rope to hold (0 to 1), and which stones there are near a metre of the way. */
export interface Asked { narrow(s: number, side: number): number; rope(s: number): number; stones(s: number): Stones | undefined; /** How high one treads at a place of the world (a bridge is not the ground). */ tread(x: number, z: number): number; /** On a bridge with ropes: how high over what one treads on the hand ropes hang at a metre of the way, and how far to each side. */ hand?(s: number): { high: number; out: number } }
/** Over the stones they draw apart, so that no two stand on a small one: so much further behind each other, as a share of what it is elsewhere, from some way before the first to some way after the last. */
const APART = 1.1,
  apart = (l: Stones | undefined, s: number) => (l ? 1 + APART * smooth(l[0].s - 26, l[0].s - 3, s) * smooth(l[l.length - 1].s + 30, l[l.length - 1].s + 3, s) : 1),
  /** So near the edge of a stone the ankle stands for a leap (m): the toes are just on it. */
  EDGE = 0.34;
/** On the stones each keeps a little to one side, so that two have room on one if it comes to that (m to the right). */
const BESIDE = [0.42, -0.45, 0.05];
/** What is known of a gap with stones: from where to where each leap goes, and the way over them all, straight from one to the next. */
interface Over { from: number; to: number; gaps: { s0: number; s1: number; a: { x: number; y: number; z: number }; b: { x: number; y: number; z: number }; yaw: number; before: number; after: number }[]; at: Way; y: (x: number, z: number) => number | undefined }
const known = new WeakMap<Stones, Over>();
function overOf(l: Stones, way: Way, ground: (x: number, z: number) => number): Over {
  const was = known.get(l); if (was) return was;
  const n = l.length - 1, y = (i: number, x: number, z: number) => (i > 0 && i < n ? l[i].y : ground(x, z)),
    gaps = l.slice(0, n).map((a, j) => { const b = l[j + 1], d = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / d, uz = (b.z - a.z) / d, p = a.r - EDGE, q = d - b.r + EDGE, long = b.s - a.s, A = { x: a.x + ux * p, z: a.z + uz * p }, B = { x: a.x + ux * q, z: a.z + uz * q }; return { s0: a.s + (long * p) / d, s1: a.s + (long * q) / d, a: { ...A, y: y(j, A.x, A.z) }, b: { ...B, y: y(j + 1, B.x, B.z) }, yaw: Math.atan2(ux, uz), before: j ? 2 * (a.r - EDGE) : 9, after: j < n - 1 ? 2 * (b.r - EDGE) : 9 }; }),
    first = gaps[0], last = gaps[n - 1], SOFT = 6;
  const at: Way = (s) => {
    if (s < first.s0) { const [x, z] = way(s), [ax, az] = way(first.s0), k = smooth(first.s0 - SOFT, first.s0, s); return [x + (first.a.x - ax) * k, z + (first.a.z - az) * k]; }
    if (s > last.s1) { const [x, z] = way(s), [bx, bz] = way(last.s1), k = smooth(last.s1 + SOFT, last.s1, s); return [x + (last.b.x - bx) * k, z + (last.b.z - bz) * k]; }
    for (let j = 0; j < n; j++) {
      const g = gaps[j], h = gaps[j + 1]; if (s <= g.s1) { const k = (s - g.s0) / (g.s1 - g.s0); return [g.a.x + (g.b.x - g.a.x) * k, g.a.z + (g.b.z - g.a.z) * k]; }
      // (over a stone: from where they came down to where they leap off)
      if (h && s <= h.s0) { const k = (s - g.s1) / (h.s0 - g.s1); return [g.b.x + (h.a.x - g.b.x) * k, g.b.z + (h.a.z - g.b.z) * k]; }
    }
    return way(s);
  };
  const o: Over = { from: first.s0 - SOFT, to: last.s1 + SOFT, gaps, at, y: (x, z) => { let best = 0, near = 0.35; for (let i = 1; i < n; i++) { const d = Math.hypot(x - l[i].x, z - l[i].z) - l[i].r; if (d < near) (near = d), (best = i); } return best ? l[best].y : undefined; } };
  known.set(l, o); return o;
}
/** From one way of looking to another, the shorter way round. */
const toward = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
/** A number of its own (0 to 1) for each of somebody's moments. */
const own = (a: number, b: number) => { const s = Math.sin(a * 91.7 + b * 47.3) * 43758.5453; return s - Math.floor(s); };
/** From value to value, each held for a while (s), softly. */
const held = (t: number, T: number, of: (n: number) => number, soft = 0.22) => { const k = Math.floor(t / T); return of(k - 1) + (of(k) - of(k - 1)) * smooth(0, soft, t / T - k); };
/** How each of them moves (motion/stride.ts): the first long and upright; the second heavier, broad, with short arms; the third light and springy, the steps quicker. */
const MANNERS: Manner[] = [
  { ...PLAIN, long: 1.05, wide: 0.068, out: 6, lean: -0.6, arms: 1, elbow: 88, bob: 1, twist: 0.95, heavy: 0.95, side: 0.3 },
  { ...PLAIN, long: 0.95, wide: 0.094, out: 12, lean: 1.8, arms: 0.78, elbow: 80, bob: 0.86, twist: 1.12, heavy: 1.25, side: -0.4 },
  { ...PLAIN, long: 0.97, wide: 0.066, out: 5, lean: 0.6, arms: 1.14, elbow: 101, bob: 1.18, twist: 1.05, heavy: 0.8, side: 0.15 },
];
/** A hand at the brow, against the light; and one on the hip. */
const SHADE = [100, 38, 128, 20], HIP = [-22, 42, 82, 30];
/** One of them: who moves, along what, in metres of their own (a body of 1.75 m; the world's by `size`). */
class One {
  size: number; w: Walker; g: Goer; over?: Over; rope = 0;
  constructor(readonly i: number, private party: Party, private way: Way) {
    const K = (this.size = (LARGE * WHO[PARTY[i].kind].tall) / 1.75);
    this.w = new Walker(i + 3, K, MANNERS[i], (x, z) => this.ground(x * K, z * K) / K);
    this.g = new Goer(this.w, (s) => { const [x, z] = this.at(s * K); return [x / K, z / K]; }, (s) => this.lane(s * K) / K);
    // (nobody leaps on to a stone where the one before them still stands, unless it is a long one and they have gone on over it)
    this.g.may = (g) => { const on = g.s1 * K, o = i ? party.all[i - 1] : undefined, s = o ? o.g.s * o.size : 1e9, v = !o || o.g.still ? 0 : (o.g.v * o.size) / o.w.slow; return s < on - 12 || (party.v > 2.2 ? s + 0.9 * v > on + 1.6 : s > on + g.after * K + 5.5) ? 2 : s > on + Math.min(2.6, g.after * K + 0.3) ? 1 : 0; };
    this.w.gaze = (t) => this.gaze(t); this.w.arms = (t, side) => this.arms(t, side); this.w.grip = (t, side) => (this.party.asked?.hand ? this.grip(t, side) : undefined); this.g.face = () => { const l = this.party.look; if (!l) return undefined; const h = this.w.hips(1e9), to = Math.atan2(l.x / K - h[0], l.z / K - h[2]); return to; };
  }
  private at(s: number): [number, number] { const o = this.over; return o && s > o.from && s < o.to ? o.at(s) : this.way(s); }
  private ground(x: number, z: number) { return this.over?.y(x, z) ?? this.party.asked!.tread(x, z); }
  private lane(s: number) { const o = this.over, k = o ? 1 - smooth(o.from - 5, o.from, s) * smooth(o.to + 5, o.to, s) : 1, on = (1 - k) * BESIDE[this.i]; return k <= 0 ? on : on + k * (PARTY[this.i].side + 0.3 * Math.sin(s / 17 + 2 * this.i) + 0.1 * Math.sin(s / 6.1 + this.i)) * this.party.asked!.narrow(s, Math.sign(PARTY[this.i].side)); }
  /** Where they look: mostly ahead, now and then aside or at the others; down before a leap; at what there is to see. */
  private gaze(t: number) {
    const { i, w } = this, look = this.party.look, seen = this.party.seen, a = held(t + 9 * i, 3.1 + 0.4 * i, (n) => (own(n, i) < 0.55 ? 0 : (own(n, i + 7) - 0.5) * 1.5)), u = held(t + 5 * i, 4.3, (n) => (own(n, i + 3) - 0.55) * 0.22), g = this.g.gaps[0], h = w.hips(t), near = g ? smooth(3.4, 1.6, g.s0 - this.g.metre(t)) : 0;
    let right = a, up = u + 0.02 * Math.sin(t * 0.7 + i);
    if (near > 0) (right *= 1 - near), (up += (-0.34 - up) * near);
    if (seen > 0 && (look ?? this.party.last)) { const l = (look ?? this.party.last)!, to = Math.atan2(l.x / this.size - h[0], l.z / this.size - h[2]), b = w.heading(t), d = Math.max(-1.15, Math.min(1.15, toward(b, to, 1) - b)); (right += (d + 0.25 * a - right) * seen), (up += (0.04 + 0.5 * u - up) * seen); }
    return { right, up };
  }
  private arms(t: number, side: "right" | "left"): { much: number; arm: Arm } | undefined {
    const { i } = this, look = this.party.look, f = side === "right" ? 0 : 1;
    // the first of them points at it
    if (i === 0 && f === 0 && look?.from !== undefined && t > look.from - 0.1 && t < (look.to ?? 1e9) + 1) { const k = smooth(0, 0.65, t - look.from) * (1 - smooth(0, 0.8, t - (look.to ?? 1e9))); if (k > 0) return { much: k, arm: [84 + 2 * Math.sin(t * 1.3), 9, 9, 2] }; }
    // whoever looks at something for longer shades their eyes for a while, or puts a hand to the hip
    const since = this.party.since; if (look && this.g.still && since !== undefined) { const [a, b, arm] = ([[7, 99, HIP], [2.6, 99, HIP], [1.5, 4.6, SHADE]] as const)[i], hand = i === 1 ? 1 : 0, k = f === hand ? smooth(a, a + 0.8, t - since) * (1 - smooth(b, b + 0.8, t - since)) : 0; if (k > 0) return { much: k, arm: [...arm] as Arm }; }
    // now and then somebody takes hold of the straps of their pack, or puts a hand to the hip as they stand; not at a run, and not as they leap
    const v = this.party.v, calm = smooth(2.1, 1.5, v) * (this.g.gaps[0] && this.g.gaps[0].s0 - this.g.metre(t) < 5 ? 0 : 1), T = 11 + 2 * i, k = held(t + 13 * i, T, (n) => (own(n, i + 20) < [0.2, 0.45, 0.25][i] && (own(n, i + 30) < 0.6 || own(n, i + 40) < 0.5 === (f === 0)) ? 1 : 0), 0.09) * calm;
    return k > 0.01 ? { much: k, arm: [16 + 2 * Math.sin(t * 2 + f), 13, 128, 26] } : undefined;
  }
  /** On a bridge of ropes each hand takes hold of its rope, stays there as the body goes by, and reaches on to take hold again. */
  private grip(t: number, side: "right" | "left"): { much: number; at: V3 } | undefined {
    if (this.rope < 0.01) return undefined;
    const K = this.size, k = side === "right" ? 1 : -1, m = this.g.metre(t) * K, long = 1.05, keeps = 0.7, x0 = 0.44, p = (((m / long + (k > 0 ? 0 : 0.5)) % 1) + 1) % 1, q = smooth(keeps, 1, p), x = p < keeps ? x0 - long * p : x0 - long * keeps + long * keeps * q, [ax, az] = this.at(m + x), [bx, bz] = this.at(m + x + 0.3), l = Math.hypot(bx - ax, bz - az) || 1, r = this.party.asked!.hand!(m + x), wx = ax + ((bz - az) / l) * k * r.out, wz = az - ((bx - ax) / l) * k * r.out, wy = this.ground(ax, az) + r.high + 0.02 + 0.07 * Math.sin(Math.PI * q),
      h = this.w.hips(t), b = this.w.heading(t), dx = wx / K - h[0], dz = wz / K - h[2];
    return { much: this.rope * (this.party.asked!.hand ? 1 : 0), at: [dx * Math.sin(b) + dz * Math.cos(b), wy / K - (h[1] - BODY.stand), dx * Math.cos(b) - dz * Math.sin(b)] };
  }
  /** They are there at once, and have been going like this for a while. */
  begin(now: number, s: number, v: number, l: Stones | undefined) {
    this.take(l); const K = this.size, o = this.over, back = v > 0.3 && !(o && s - 7 * v < o.to && s > o.from) ? Math.min(6 * v, Math.max(0, s - 1)) : 0; let from = s - back; const g = o?.gaps.find((q) => from > q.s0 - 0.2 && from < q.s1 + 0.2); if (g) from = g.s1 + 0.3; this.g.gaps = this.gapsAfter(from);
    this.g.begin(now - (back ? back / v : 0.5), from / K, back ? v / K : 0);
  }
  private gapsAfter(s: number): Gap[] { const K = this.size, d = BESIDE[this.i], p = (q: { x: number; y: number; z: number }, yaw: number) => ({ x: (q.x + Math.cos(yaw) * d) / K, y: q.y / K, z: (q.z - Math.sin(yaw) * d) / K }); return (this.over?.gaps ?? []).filter((g) => g.s0 > s - 0.05).map((g) => ({ s0: g.s0 / K, s1: g.s1 / K, a: p(g.a, g.yaw), b: p(g.b, g.yaw), yaw: g.yaw, before: g.before / K, after: g.after / K })); }
  take(l: Stones | undefined) { const o = l && overOf(l, this.way, (x, z) => this.party.asked!.tread(x, z)); if (o === this.over) return; this.over = o; this.g.gaps = this.gapsAfter(this.g.s * this.size); }
  private kept: { t: number; m: Moment }[] = [];
  forget() { this.kept = []; }
  moment(t: number): Moment {
    const was = this.kept.find((q) => q.t === t); if (was) return was.m;
    const K = this.size, o = this.w.pose(t), a = this.w.hips(t - 0.05), b = this.w.hips(t + 0.05), m: Moment = { x: o.at[0] * K, y: o.at[1] * K, z: o.at[2] * K, dx: Math.sin(o.yaw), dz: Math.cos(o.yaw), v: Math.hypot(b[0] - a[0], b[2] - a[2]) * 10 * K, clip: 0, u: 0, bones: bonesOf(o) };
    this.kept.push({ t, m }); if (this.kept.length > 8) this.kept.shift(); return m;
  }
}
/** The three of them. Each moves by themselves (motion/stride.ts): what is told them is only how fast to go, and where along the way each belongs. */
export class Party {
  /** How far along the way the first of them should be, and how fast they go (m/s). */
  s = 0;
  v = 0;
  asked?: Asked;
  all: One[];
  private then?: number;
  constructor(at: Way) { this.all = PARTY.map((_, i) => new One(i, this, at)); }
  /** Somebody else says where they are and how fast they go (a film that is played, acts/rig.js): they are there at 30x too. */
  staged = false;
  /** What they turn to when they stand (a view, a herd that goes by): where it is; and from when to when the first of them points at it (s; none: nobody does). */
  look?: { x: number; z: number; from?: number; to?: number };
  last?: { x: number; z: number };
  /** Since when there is something to look at (s). */
  since?: number;
  /** How much they look there (0 to 1). */
  seen = 0;
  /** So far before whoever walks at `v` they go. */
  static lead = (v: number) => 17 + 0.6 * Math.min(v, 8.5);
  /** We are somewhere else at once. */
  land() { this.then = undefined; }
  /** `going`: how fast we go; 0 and they come to a stand where they are, and wait till we have come up. */
  step(now: number, dt: number, us: number, going: number, end: number, asked: Asked) {
    this.asked = asked; if (this.look) (this.last = { x: this.look.x, z: this.look.z }), (this.since ??= now); else this.since = undefined; this.seen = Math.max(0, Math.min(1, this.seen + (this.look ? dt : -dt) / 0.9));
    const to = Math.min(end, us + Party.lead(going));
    // (we have been put somewhere else)
    const fresh = this.then === undefined || Math.abs(to - this.s) > 40 || now < this.then;
    if (fresh) (this.v = going), (this.s = to);
    else if (dt > 0) (this.v += (Math.max(0, Math.min(1.6 * going + 1.2, going + (this.near() ? 0.35 : 0.9) * (to - this.s))) - this.v) * (1 - Math.exp(-dt / 0.35))), (this.s = Math.min(end, this.s + this.v * dt));
    this.then = now;
    const l = this.near();
    this.all.forEach((o, i) => {
      const at = this.own(i, this.s, l), K = o.size; if (fresh) o.forget(), o.begin(now, at, this.v, l); else o.take(l);
      const rope = asked.rope(o.g.metre(now) * K) * smooth(2.6, 1.6, this.v); (o.rope += (rope - o.rope) * (fresh ? 1 : 1 - Math.exp(-dt / 0.3))), (o.w.careful = o.rope);
      // (planned to a little after now: the drawing asks for now and for a moment ago, and whoever goes over ground that is still to come may be told something else by then)
      o.w.forget(now - 1.5); o.g.runs = this.v > 2.2;
      o.g.plan(now + 0.03, (t, s) => this.wants(i, t, s * K, now, l, end) / K);
    });
  }
  /** The stones they are at. */
  private near() { return this.asked!.stones(this.s) ?? this.asked!.stones(this.s - 14); }
  /** How fast one of them should go (m/s) at a moment to come, there: as fast as all, a little faster or slower to where they belong; and nobody leaps on to a stone where somebody still stands. */
  private wants(i: number, t: number, s: number, now: number, l: Stones | undefined, end: number): number {
    const at = Math.min(end - 1, this.own(i, this.s + this.v * (t - now), l)), off = at - s, v = this.v;
    const over = !!this.all[i].over;
    let w = v > 0.12 ? (off < (v > 2.2 ? -9 : -2.2) ? 0 : v * (1 + 0.05 * Math.sin(t * 0.31 + 2.1 * i)) + Math.max(-(v > 2.2 ? 0.36 : 0.55) * v, Math.min((over ? 0.9 : 0.45) * v + 0.35, 0.5 * off))) : off > 0.9 ? Math.min(1.35, 0.6 * off) : 0;
    // (on the stones there is no room to go side by side)
    if (over && i) { const room = this.all[i - 1].g.s * this.all[i - 1].size - s; if (room > -1 && room < 2.2) w *= Math.max(0, Math.min(1, (room - 1.2) / 1)); }
    return Math.min(w, Math.max(1.2 * v, 8.6));
  }
  /** How far along one of them should be, when the first is there. */
  private own(i: number, s: number, l: Stones | undefined) { const m = s - PARTY[i].back; return s - PARTY[i].back * apart(l, m); }
  /** One of them at a moment (not much before now). */
  one(i: number, t: number): Moment { return this.all[i].moment(t); }
  /** Whether all of them stand. */
  get standing() { return this.all.every((o) => o.g.still); }
  /** How far along the way the middle of them is. */
  mid() { return this.then === undefined ? this.s - MIDDLE : this.all.reduce((a, o) => a + o.g.metre(this.then!) * o.size, 0) / this.all.length; }
}

/** Where the camera is, beside where the walk has it: so far on along the way, so far to its right, so far up (m). */
export class Escort {
  on = 0;
  right = 0;
  up = 0;
  private v = [0, 0, 0];
  /** How much of a side view it is now (0 to 1). */
  beside = 0;
  private side = 0;
  /** To which side it steps from behind them, and since when (s). */
  private hand = 1;
  private kept = 99;
  private deck?: Deck;
  /** Whether it has turned back to them from beside this one. */
  private back = false;
  land() { this.on = this.right = this.up = this.beside = this.x = this.z = this.vx = this.vz = 0; this.v = [0, 0, 0]; this.deck = undefined; this.hand = 1; this.kept = 99; }
  /** `us`, `them`: how far along the road we and the middle of them are (m); `v`: how fast we go; `free`: how far to a side (1: right) of a place of the road the camera may go without running into something (m); `open`: to which side there is
   * more to see: one looks across the bridge to there, from the other. */
  step(dt: number, us: number, them: number, v: number, decks: Deck[] | undefined, free: (m: number, side: number, most: number) => number, open: (d: Deck) => number) {
    // (out a little before they step on to it, and back when they are nearly over)
    const early = 2.2 * v, d = decks?.find((q) => q.to - q.from > 12 && them > q.from - early && them < q.to - Math.min(4, 0.1 * (q.to - q.from)));
    if (d && d !== this.deck) (this.side = Math.abs(this.right) > 2 ? Math.sign(this.right) : -(open(d) || 1)), (this.back = false);
    this.deck = d;
    let on = 0, right = 0, up = 0, beside = 0;
    if (d) {
      // (whoever is over it in a few seconds stays behind, a little to the side: out and round and back again would be a fairground)
      const long = (d.to - d.from) / Math.max(0.5, v), q = smooth(6, 15, long), most = d.kind === "stones" ? 16 : 13, want = 4 + (most - 4) * q, far = Math.min(want, ...[0, 1.5, 3, 4.5].map((t) => free(Math.min(us + this.on + t * v + (t ? 2 : 0), d.to + 6), this.side, most)));
      // (once it must come in, because the other side is near, it comes in for good: it went out again when there was room for some metres more)
      if (far < 0.75 * want && them > d.mid) this.back = true;
      if (far > 2 && !this.back) (right = this.side * far), (on = q * Math.max(0, them - us - 0.55 * far)), (up = -0.9 * q), (beside = q);
    }
    // (from straight behind each would hide the next: a step to the side, wherever there is room)
    // (where a tree is in the way on that side, to the other, and there for a while: it does not weave between them)
    if (!right) {
      if (Math.abs(this.right) > 3) this.hand = Math.sign(this.right);
      const room = (s: number) => Math.min(free(us + this.on, s, 4.5), free(us + this.on + 3 * v, s, 4.5)) > 2.9, here = room(this.hand);
      if (!here && this.kept > 12 && room(-this.hand)) (this.hand *= -1), (this.kept = 0);
      if (here || !this.kept) right = this.hand * 2.6;
    }
    this.kept += dt;
    const w = 0.55 + 0.07 * Math.min(8, v), to = [on, right, up], now = [this.on, this.right, this.up];
    for (let i = 0; i < 3; i++) (this.v[i] += (w * w * (to[i] - now[i]) - 2 * w * this.v[i]) * dt), (now[i] += this.v[i] * dt);
    [this.on, this.right, this.up] = now;
    this.beside += (beside - this.beside) * (1 - Math.exp(-dt * w));
  }
  private x = 0;
  private z = 0;
  private vx = 0;
  private vz = 0;
  /** That as so many metres east and north of a place of the way; eased once more, for in a bend "beside the way" swings round with it, and the camera was thrown before the canyon's bridges. */
  over(dt: number, at: Way, s: number): [number, number] {
    const [x, z] = at(s), [px, pz] = at(s + this.on), [dx, dz] = along(at, s + this.on, 8), w = 2.4,
      // (and where the way all but turns about, there is no side: it stays behind them)
      [ax, az] = at(s - 12), [bx, bz] = at(s + 12), straight = smooth(0.35, 0.85, Math.hypot(bx - ax, bz - az) / 24), right = this.right * (this.beside > 0.05 ? 1 : straight), to = [px - x + dz * right, pz - z - dx * right];
    if (dt > 0) {
      this.vx += (w * w * Math.max(-6, Math.min(6, to[0] - this.x)) - 2 * w * this.vx) * dt;
      this.vz += (w * w * Math.max(-6, Math.min(6, to[1] - this.z)) - 2 * w * this.vz) * dt;
      this.x += this.vx * dt;
      this.z += this.vz * dt;
    }
    return Math.abs(this.x) + Math.abs(this.z) < 1e-3 && !this.right && !this.on ? [0, 0] : [this.x, this.z];
  }
}
