// The party: three grown travellers, always the same, who walk before us and lead (four with characters of their own until 2026-12-25; the owner: "I think we should stick with 3 adult travelers"); and where the camera goes to see them. (The owner, 2026-12-25: "The camera just goes on the bridge but doesn't follow travelers, unlike the previous sprite
// Vista." docs/strata-floating-islands.md.) From behind as a rule, along the way itself, for the eye goes there some metres up anyway; beside a bridge, out over what it goes over, while they cross it. One shot goes over into the other
// slowly, and nothing is ever cut. Behind `?party` until the owner has seen it. Arithmetic only: metres of the world, x east, z north; seconds.
import type { Deck } from "./decks";
import { high, laid, reach, stands } from "./leapstones";
import { THREE as WHO } from "../concept/models/travellers";
import type { Moment } from "./herd";
import type { Strike } from "./struck";
import { bonesOf } from "./motion/skin";
import { Cloth, type Cut, type Done, type Errand, breeze } from "./motion/cloth";
import { Guide } from "./motion/steer/guide";
import { type Arm, BODY, type Gap, type V3 } from "./motion/stride";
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
const APART = 1.3,
  apart = (l: Stones | undefined, s: number) => (l ? 1 + APART * smooth(l[0].s - 38, l[0].s - 4, s) * smooth(l[l.length - 1].s + 30, l[l.length - 1].s + 3, s) : 1),
  /** So far in from the edge of a stone the ankle stands for a leap, and where they come down (m). (The owner, 2026-12-26: "sometimes the jump is right at the edge, when it should be a bit more on flat land. Similar issue with the landing.") */
  EDGE = 0.68;
/** On the stones each keeps a little to one side, so that two have room on one if it comes to that (m to the right). */
const BESIDE = [0.36, -0.38, 0];
/** What is known of a gap with stones: from where to where each leap goes, and the way over them all, straight from one to the next. */
interface Over { from: number; to: number; gaps: { s0: number; s1: number; a: { x: number; y: number; z: number }; b: { x: number; y: number; z: number }; yaw: number; before: number; after: number }[]; at: Way; y: (x: number, z: number) => number | undefined }
const known = new WeakMap<Stones, Over>();
function overOf(l: Stones, way: Way, ground: (x: number, z: number) => number): Over {
  const was = known.get(l); if (was) return was;
  const n = l.length - 1, S = laid(l.slice(1, -1).map((o) => [o.x, o.z, o.y, o.r])), stone = (i: number) => (i > 0 && i < n ? S[i - 1] : undefined), top = (i: number, x: number, z: number) => l[i].y + high(S[i - 1], x - l[i].x, z - l[i].z), y = (i: number, x: number, z: number) => (stone(i) ? top(i, x, z) : ground(x, z)),
    lands = (i: number, ux: number, uz: number) => (stone(i) ? stands(stone(i)!, ux, uz) : l[i].r - EDGE),
    gaps = l.slice(0, n).map((a, j) => { const b = l[j + 1], d = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / d, uz = (b.z - a.z) / d, p = lands(j, ux, uz), q = d - lands(j + 1, -ux, -uz), long = b.s - a.s, A = { x: a.x + ux * p, z: a.z + uz * p }, B = { x: a.x + ux * q, z: a.z + uz * q }; return { s0: a.s + (long * p) / d, s1: a.s + (long * q) / d, a: { ...A, y: y(j, A.x, A.z) }, b: { ...B, y: y(j + 1, B.x, B.z) }, yaw: Math.atan2(ux, uz), before: 9, after: 9 }; }),
    first = gaps[0], last = gaps[n - 1], SOFT = 6;
  // (so long a run there is from where they come down to where they leap off)
  for (let j = 1; j < n; j++) gaps[j].before = gaps[j - 1].after = Math.hypot(gaps[j].a.x - gaps[j - 1].b.x, gaps[j].a.z - gaps[j - 1].b.z);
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
  const o: Over = { from: first.s0 - SOFT, to: last.s1 + SOFT, gaps, at, /* (beyond a stone's edge there is nothing: as high as the stone that is nearest) */ y: (x, z) => { let best = 0, near = 1e9; for (let i = 0; i <= n; i++) { const dx = x - l[i].x, dz = z - l[i].z, q = stone(i), d = Math.hypot(dx, dz) - (q ? reach(q, dx, dz, true) : l[i].r); if (d < near) (near = d), (best = i); } return best && best < n && near < 4 ? top(best, x, z) : undefined; } };
  known.set(l, o); return o;
}
/** Side by side, to look at something (the owner, 2026-12-26: "it would be nice if they stopped together instead of in single file, so they actually seem like they're looking at the view"): so far from each other (m). */
const SHOULDER = 1.75,
  /** So long is the way on which they fall back into how they walk (m). */
  LOOSE = 15;
/** A place where they stand in a row: each one's metre of the way and metres beside it, where each of them came from, which way they look (from the way's own, to the right), and whether they have left it. */
interface Row { s: number; spots: { s: number; side: number; from: number }[]; turn: number; quick: number; left: boolean; /** Since when. */ off?: number; before?: Row }
/** From one way of looking to another, the shorter way round. */
const toward = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
/** A number of its own (0 to 1) for each of somebody's moments. */
const own = (a: number, b: number) => { const s = Math.sin(a * 91.7 + b * 47.3) * 43758.5453; return s - Math.floor(s); };
/** From value to value, each held for a while (s), softly. */
const held = (t: number, T: number, of: (n: number) => number, soft = 0.22) => { const k = Math.floor(t / T); return of(k - 1) + (of(k) - of(k - 1)) * smooth(0, soft, t / T - k); };
/** How each of them walks and runs: longer and slower strides or shorter and quicker ones, how far the arms swing, how much the trunk turns, how upright it is (motion/steer/mover.ts). */
const LIKE = [{ tempo: 1, arms: 1, twist: 1, lean: 0 }, { tempo: 1.05, arms: 0.78, twist: 1.25, lean: 1.6 }, { tempo: 0.95, arms: 1.14, twist: 0.85, lean: -1 }];
/** So far ahead of now it is settled where they go (s); and so far their cloaks are reckoned where somebody else does that (`sew`), so that they are there with the next picture, down to 14 pictures a second. */
const PLANNED = 0.08, AHEAD = 0.075;
/** One of them: who moves, along what, in metres of their own (a body of 1.75 m; the world's by `size`). */
class One {
  size: number; /** Who moves (told as `w`), and what they are told (as `g`). */ w: Guide; g: Guide; over?: Over; rope = 0;
  /** Their cloak, once it is known (`Party.dress`). */
  cloth?: Cloth;
  constructor(readonly i: number, private party: Party, private way: Way) {
    const K = (this.size = (LARGE * WHO[PARTY[i].kind].tall) / 1.75);
    this.w = this.g = new Guide(i + 3, K, (x, z) => this.ground(x * K, z * K) / K, (s) => { const [x, z] = this.at(s * K); return [x / K, z / K]; }, (s) => this.lane(s * K) / K);
    // (nobody leaps on to a stone where the one before them still stands, unless it is a long one and they have gone on over it)
    this.g.may = (g) => { const on = g.s1 * K, o = i ? party.all[i - 1] : undefined, s = o ? o.g.s * o.size : 1e9, v = !o || o.g.still ? 0 : (o.g.v * o.size) / o.w.slow; return s < on - 12 || (party.v > 2.2 ? s + 1.15 * v > on + (o?.g.still ? 2.6 : 1.6) : s + 1.4 * v > on + (o?.g.still ? 3 : 2)) ? 2 : 0; };
    this.g.m.manner = LIKE[i]; this.g.landed = (t, x, y, z, much, yaw) => void party.struck.push({ x: x * K, y: y * K, z: z * K, t, much: 0.35 + 0.65 * much, yaw });
    this.w.gaze = (t) => this.gaze(t); this.w.arms = (t, side) => this.arms(t, side); this.w.grip = (t, side, ahead) => (this.party.asked?.hand ? this.grip(t, side, ahead) : undefined); this.g.until = () => { const q = this.party.row; return q && !q.left ? q.spots[i].s / K : undefined; };
    this.g.face = () => { const l = this.party.look, q = this.party.row; if (!l && q && !q.left) { const [dx, dz] = along(this.way, q.s, 3); return Math.atan2(dx, dz) + q.turn; } if (!l) return undefined; const m = this.g.m, to = Math.atan2(l.x / K - m.x, l.z / K - m.z); return to; };
  }
  /** Where the way is at a metre, and which way it goes there. */
  where(s: number) { return this.at(s); }
  toward(s: number) { return along(this.way, s, 3); }
  private at(s: number): [number, number] { const o = this.over; return o && s > o.from && s < o.to ? o.at(s) : this.way(s); }
  private ground(x: number, z: number) { return this.over?.y(x, z) ?? this.party.asked?.tread(x, z) ?? 0; }
  private lane(s: number) { return this.beside(s, this.party.row); }
  /** Beside the way: where they walk, and toward where they stand in a row, and back from it. */
  beside(s: number, row: Row | undefined): number { const was = row?.before ? this.beside(s, row.before) : this.own(s); if (!row) return was; const q = row.spots[this.i], k = smooth(q.from, Math.max(q.from + 0.8, q.s - 0.4), s) * (1 - smooth(q.s + 0.4, q.s + LOOSE, s)); return was + (q.side - was) * k; }
  private own(s: number) { const o = this.over, k = o ? 1 - smooth(o.from - 5, o.from, s) * smooth(o.to + 5, o.to, s) : 1, on = (1 - k) * BESIDE[this.i]; return k <= 0 ? on : on + k * (PARTY[this.i].side + 0.3 * Math.sin(s / 17 + 2 * this.i) + 0.1 * Math.sin(s / 6.1 + this.i)) * this.party.asked!.narrow(s, Math.sign(PARTY[this.i].side)); }
  /** Where they look: mostly ahead, now and then aside or at the others; down before a leap; at what there is to see. */
  private gaze(t: number) {
    const { i, w } = this, look = this.party.look, seen = this.party.seen, a = held(t + 9 * i, 3.1 + 0.4 * i, (n) => (own(n, i) < 0.55 ? 0 : (own(n, i + 7) - 0.5) * 1.5)), u = held(t + 5 * i, 4.3, (n) => (own(n, i + 3) - 0.55) * 0.22), g = this.g.gaps[0], h = w.hips(t), near = g ? smooth(3.4, 1.6, g.s0 - this.g.metre(t)) : 0;
    // (the head moves as in the recording; this is only what it is turned to beside)
    let right = a, up = u, much = Math.min(0.75, 1.6 * Math.abs(a));
    if (near > 0) (right *= 1 - near), (up += (-0.3 - up) * near), (much += (0.7 - much) * near);
    if (seen > 0 && (look ?? this.party.last)) { const l = (look ?? this.party.last)!, to = Math.atan2(l.x / this.size - h[0], l.z / this.size - h[2]), b = w.heading(t), d = Math.max(-1.15, Math.min(1.15, toward(b, to, 1) - b)); (right += (d + 0.25 * a - right) * seen), (up += (0.04 + 0.5 * u - up) * seen), (much += (0.92 - much) * seen); }
    return { right, up, much };
  }
  private arms(t: number, side: "right" | "left"): { much: number; arm: Arm } | undefined {
    const { i } = this, look = this.party.look, f = side === "right" ? 0 : 1; void t;
    // the first of them points at it
    if (i === 0 && f === 0 && look?.from !== undefined && t > look.from - 0.1 && t < (look.to ?? 1e9) + 1) { const k = smooth(0, 0.8, t - look.from) * (1 - smooth(0, 1, t - (look.to ?? 1e9))); if (k > 0) return { much: k, arm: [82 + 2 * Math.sin(t * 1.3) + Math.sin(t * 3.1), 12, 14, 4] }; }
    return undefined;
  }
  /** On a bridge of ropes the hands lie on the ropes and swing along them as they swing by themselves: as calmly ahead as back, and with the step. (They took hold and reached on: more than twice as fast ahead as back. The owner, 2026-12-26: "when the arms are brought back forward they're faster for some reason".) */
  private grip(t: number, side: "right" | "left", ahead: number): { much: number; at: V3 } | undefined {
    if (this.rope < 0.01) return undefined;
    const K = this.size, k = side === "right" ? 1 : -1, m = this.g.metre(t) * K, x = (0.24 + 0.9 * Math.max(-0.24, Math.min(0.24, ahead - 0.06))) * K, [ax, az] = this.at(m + x), [bx, bz] = this.at(m + x + 0.3), l = Math.hypot(bx - ax, bz - az) || 1, r = this.party.asked!.hand!(m + x), wx = ax + ((bz - az) / l) * k * r.out, wz = az - ((bx - ax) / l) * k * r.out, wy = this.ground(ax, az) + r.high + 0.02,
      h = this.w.hips(t), b = this.w.heading(t), dx = wx / K - h[0], dz = wz / K - h[2];
    return { much: this.rope * (this.party.asked!.hand ? 1 : 0), at: [x / K, wy / K - (h[1] - BODY.stand), dx * Math.cos(b) - dz * Math.sin(b)] };
  }
  /** They are there at once, and have been going like this for a while. */
  begin(now: number, s: number, v: number, l: Stones | undefined) {
    this.take(l); const K = this.size, o = this.over, back = v > 0.3 && !(o && s - 7 * v < o.to && s > o.from) ? Math.min(6 * v, Math.max(0, s - 1)) : 0; let from = s - back + (back ? 0.7 * v : 0); /* (with both feet on a stone, and with room to run up) */ for (const g of o ? this.gapsAfter(-1e9) : []) if (from / K > g.s0 - this.g.runUp(g) && from / K < g.s1 + 0.35) from = (g.s1 + 0.4) * K; this.g.gaps = this.gapsAfter(from);
    /* (from a stand they come to that pace a little late) */ this.g.begin(now - (back ? back / v : 0.5), from / K);
  }
  private gapsAfter(s: number): Gap[] { const K = this.size, d = BESIDE[this.i], p = (q: { x: number; y: number; z: number }, yaw: number) => ({ x: (q.x + Math.cos(yaw) * d) / K, y: q.y / K, z: (q.z - Math.sin(yaw) * d) / K }); return (this.over?.gaps ?? []).filter((g) => g.s0 > s - 0.05).map((g) => ({ s0: g.s0 / K, s1: g.s1 / K, a: p(g.a, g.yaw), b: p(g.b, g.yaw), yaw: g.yaw, before: g.before / K, after: g.after / K })); }
  take(l: Stones | undefined) { const o = l && overOf(l, this.way, (x, z) => this.party.asked!.tread(x, z)); if (o === this.over) return; this.over = o; this.g.gaps = this.gapsAfter(this.g.s * this.size); }
  /** Their cloak goes on to now; `fresh`: they have been put somewhere else. */
  blow(now: number, fresh: boolean) { const c = this.cloth; if (!c) return; if (fresh) c.lost(); const { sew } = this.party, pose = (t: number) => this.w.pose(t), wind = (t: number) => breeze(t + this.i, this.w.heading(t), this.size, this.party.wind); if (sew) c.ahead(now + AHEAD, this.i, pose, wind, sew); else c.step(now, pose, wind); }
  private kept: { t: number; m: Moment }[] = [];
  forget() { this.kept = []; }
  moment(t: number): Moment {
    const was = this.kept.find((q) => q.t === t); if (was) return was.m;
    const K = this.size, o = this.w.pose(t), a = this.w.hips(t - 0.05), b = this.w.hips(t + 0.05), m: Moment = { x: o.at[0] * K, y: o.at[1] * K, z: o.at[2] * K, dx: Math.sin(o.yaw), dz: Math.cos(o.yaw), v: Math.hypot(b[0] - a[0], b[2] - a[2]) * 10 * K, clip: 0, u: 0, bones: bonesOf(o), /* (a picture of a moment that is not reckoned yet: as it hung on them last) */ cloth: this.cloth?.at(t, t > this.cloth.known + 1e-4 ? this.w.pose(this.cloth.known) : o) };
    this.kept.push({ t, m }); if (this.kept.length > 8) this.kept.shift(); return m;
  }
}
/** The three of them. Each moves by themselves (motion/steer/guide.ts): what is told them is only how fast to go, and where along the way each belongs. */
export class Party {
  /** How far along the way the first of them should be, and how fast they go (m/s). */
  s = 0;
  v = 0;
  asked?: Asked;
  all: One[];
  private then?: number;
  constructor(at: Way) { this.all = PARTY.map((_, i) => new One(i, this, at)); }
  /** Who came down from a leap, for the dust (struck.ts). */
  struck: Strike[] = [];
  /** How windy it is (1: a fresh day). */
  wind = 1;
  /** One of them has their cloak on from now. */
  /** Who reckons the cloaks (a worker), while the page walks by itself: three of them take 150 ms for each second walked on a fast processor, and a phone's came to nothing else. Without: here, at once, the same each time. */
  sew?: (e: Errand) => void;
  sewn(d: Done) { this.all[d.who].cloth?.came(d); }
  dress(kind: string, cut: Cut) { const i = PARTY.findIndex((o) => o.kind === kind), o = this.all[i]; if (o && !o.cloth) o.cloth = new Cloth(cut, o.size, i + 1); }
  /** Somebody else says where they are and how fast they go (a film that is played, acts/rig.js): they are there at 30x too. */
  staged = false;
  /** What they turn to when they stand (a view, a herd that goes by): where it is; and from when to when the first of them points at it (s; none: nobody does). */
  look?: { x: number; z: number; from?: number; to?: number };
  last?: { x: number; z: number };
  /** Since when they are told to stop. */
  private told?: number;
  /** Where they stand side by side, or have just stood. */
  row?: Row;
  /** Since when there is something to look at (s). */
  since?: number;
  /** How much they look there (0 to 1). */
  seen = 0;
  /** So far before whoever walks at `v` they go. */
  static lead = (v: number) => 17 + 0.6 * Math.min(v, 8.5);
  /** What part of our pace (1: all) we go at, so that they are not left behind: over the stones between the islands they need longer than we do at 3x, and we were 70 m past them, into the rock, while they still leapt. */
  wait(us: number, going: number) { if (this.then === undefined) return 1; const lag = Party.lead(going) - MIDDLE - (this.mid() - us); return lag < 5 ? 1 : 1 - 0.85 * smooth(5, 17, lag); }
  /** We are somewhere else at once. */
  land() { this.then = undefined; }
  /** `going`: how fast we go; 0 and they come to a stand where they are, and wait till we have come up. */
  step(now: number, dt: number, us: number, going: number, end: number, asked: Asked) {
    this.asked = asked; if (this.look) (this.last = { x: this.look.x, z: this.look.z }), (this.since ??= now); else this.since = undefined; this.seen = Math.max(0, Math.min(1, this.seen + (this.look ? dt : -dt) / 0.9));
    const to = Math.min(end, us + Party.lead(going));
    // (we have been put somewhere else)
    const fresh = this.then === undefined || Math.abs(to - this.s) > 40 || now < this.then;
    if (fresh) (this.v = going), (this.s = to);
    else if (dt > 0) (this.v += (Math.max(this.row?.left ? 0.9 * going : 0, Math.min(1.6 * going + 1.2, going + (this.near() ? 0.35 : 0.9) * (to - this.s))) - this.v) * (1 - Math.exp(-dt / 0.35))), (this.s = Math.min(end, this.s + this.v * dt));
    this.then = now;
    const l = this.near(); this.stand(going, fresh || !!l);
    this.all.forEach((o, i) => {
      const at = this.own(i, this.s, l), K = o.size; if (fresh) o.forget(), o.begin(now, at, this.v, l); else o.take(l);
      const rope = asked.rope(o.g.metre(now) * K) * smooth(2.6, 1.6, this.v); (o.rope += (rope - o.rope) * (fresh ? 1 : 1 - Math.exp(-dt / 0.3))), (o.w.careful = o.rope);
      // (planned to a little after now: the drawing asks for now and for a moment ago, and whoever goes over ground that is still to come may be told something else by then)
      o.g.plan(now + PLANNED, (t, s) => this.wants(i, t, s * K, now, l, end) / K); o.blow(now, fresh);
    });
  }
  /** Told to stop, they come to stand side by side: the first goes on for two or three steps, the others come up. And they set off together. */
  private stand(going: number, no: boolean) {
    const q = this.row, a = this.all[0], S = a.g.s * a.size; if (no) return void (this.row = undefined);
    if (q && !q.left && going > 0.12) (q.left = true), (q.off = this.then); if (q?.left && S > q.s + LOOSE + 6) this.row = undefined; if (q?.before && S > q.before.s + LOOSE + 6) q.before = undefined;
    const now = this.row; if (going > 0.12) return void (this.told = undefined); this.told ??= this.then!;
    // (what there is to see may be told a moment later than the stop)
    if ((!now || now.left) && !this.look && this.then! - this.told < 0.5) return; const made = !now || now.left, s = made ? S + (a.g.still ? 0 : 1.9 + 0.95 * Math.max(0.6, a.g.v * a.size / a.w.slow)) : now.s; if (made) (this.row = { s, spots: [], turn: 0, quick: Math.max(1.95, Math.min(1.45 * this.v, this.v + 0.6)), left: false, before: now }), (this.s = Math.max(this.s, s));
    const o = this.row!; if (!made && a.g.still) return;
    // (toward what there is to see, or ahead)
    if (this.look) { const [x, z] = a.where(s), [dx, dz] = a.toward(s); o.turn = toward(0, Math.atan2(this.look.x - x, this.look.z - z) - Math.atan2(dx, dz), 1); }
    const sn = Math.sin(o.turn), cs = Math.cos(o.turn), aside = Math.abs(o.turn) > 0.6, me = made ? a.beside(s, o.before) : o.spots[0].side;
    o.spots = this.all.map((e, i) => { const k = !i ? 0 : aside ? i : i === 1 ? -1 : 1, right = SHOULDER * k * cs * (aside ? Math.sign(sn) : 1), n = i ? Math.min(1, this.asked!.narrow(s, Math.sign(me + right))) : 1, on = i ? -SHOULDER * k * (aside ? Math.abs(sn) : sn) * n - (1 - n) * 1.5 * i + 0.34 * (own(Math.round(s), i) - 0.5) : 0; return { s: s + on, side: me + right * n, from: made ? e.g.s * e.size + 0.2 : o.spots[i].from }; });
  }
  /** The stones they are at. */
  private near() { return this.asked!.stones(this.s) ?? this.asked!.stones(this.s - 14); }
  /** How fast one of them should go (m/s) at a moment to come, there: as fast as all, a little faster or slower to where they belong; and nobody leaps on to a stone where somebody still stands. */
  private wants(i: number, t: number, s: number, now: number, l: Stones | undefined, end: number): number {
    const at = Math.min(end - 1, this.own(i, this.s + this.v * (t - now), l)), off = at - s, v = this.v;
    const over = !!this.all[i].over, q = this.row;
    if (q?.left && this.all[i].g.still && t < q.off! + [0.1, 0.65, 1.15][i]) return 0;
    if (q && !q.left) { const left = q.spots[i].s - s; return left < 0.25 ? 0 : Math.min(i ? q.quick : Math.max(1.2, 0.9 * v), 0.8 + 0.75 * left); }
    let w = v > 0.12 ? (off < (v > 2.2 ? -9 : over ? -7 : -2.2) ? 0 : /* (over the stones they stroll on rather than stand, where a leap has carried them ahead) */ over && v < 2.2 ? Math.max(1.2, Math.min(1.4 * v + 0.35, v + 0.3 * off)) : v * (1 + 0.05 * Math.sin(t * 0.31 + 2.1 * i)) + Math.max(-(v > 2.2 ? 0.36 : 0.55) * v, Math.min(0.45 * v + 0.35, 0.5 * off))) : off > 0.9 ? Math.min(off > 5 ? 3 : 1.35, 0.6 * off) : 0;
    // (on the stones there is no room to go side by side)
    if (over && i) { const room = this.all[i - 1].g.s * this.all[i - 1].size - s; const fast = (o: One) => (o.g.still ? 0 : (o.g.v * o.size) / o.w.slow), near = 2.1 + 1.2 * Math.max(0, fast(this.all[i]) - fast(this.all[i - 1])); if (room > -1 && room < near + 1.1) w *= Math.max(0, Math.min(1, (room - near) / 1.1)); }
    return Math.min(w, Math.max(1.2 * v, 8.6));
  }
  /** How far along one of them should be, when the first is there. */
  private own(i: number, s: number, l: Stones | undefined) { const m = s - PARTY[i].back, at = s - PARTY[i].back * apart(l, m), q = this.row; return q?.left && i ? at + (s + q.spots[i].s - q.s - at) * (1 - smooth(1, LOOSE, s - q.s)) : at; }
  /** One of them at a moment (not much before now). */
  one(i: number, t: number): Moment { return this.all[i].moment(t); }
  /** Whether all of them stand. */
  get standing() { return this.all.every((o) => o.g.still); }
  /** How far along the way the middle of them is. */
  mid() { return this.then === undefined ? this.s - MIDDLE : this.all.reduce((a, o) => a + o.g.metre(this.then!) * o.size, 0) / this.all.length; }
}
