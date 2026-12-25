// The party: four travellers, always the same, who walk before us and lead; and where the camera goes to see them. (The owner, 2026-12-25: "The camera just goes on the bridge but doesn't follow travelers, unlike the previous sprite
// Vista." docs/strata-floating-islands.md.) From behind as a rule, along the way itself, for the eye goes there some metres up anyway; beside a bridge, out over what it goes over, while they cross it. One shot goes over into the other
// slowly, and nothing is ever cut. Behind `?party` until the owner has seen it. Arithmetic only: metres of the world, x east, z north; seconds.
import type { Deck } from "./decks";
import { PARTY as WHO, leapAt, leapOf } from "../concept/models/painted-party";
import type { Moment } from "./herd";
import { ACT } from "./poses";
/** Who they are (concept/models/painted-party.ts): how far behind the first each goes (m), and how far to the side of the way. */
export const PARTY = [
    // (two and two, loosely: in a row one would hide the next)
    { kind: "party-guide", back: 0, side: 0.9 },
    { kind: "party-child", back: 1.5, side: -1.1 },
    { kind: "party-old", back: 4.6, side: 1.3 },
    { kind: "party-bearer", back: 6.3, side: -0.9 },
  ],
  /** How far behind the first of them their middle is. */
  MIDDLE = 3.4,
  /** As large as all people here are: a little more than life. */
  LARGE = 1.3;
type Way = (s: number) => [number, number];
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Which way it goes at a place of it (a unit), its corners cut. */
const along = (at: Way, s: number, r: number): [number, number] => { const [ax, az] = at(s - r), [bx, bz] = at(s + r), l = Math.hypot(bx - ax, bz - az) || 1; return [(bx - ax) / l, (bz - az) / l]; };

/** A gap with stones to leap on, by the way: its two edges, first and last, and each stone between (middle, how high, how far it reaches, and at which metre of the way). */
export type Stones = { x: number; z: number; y: number; r: number; s: number }[];
/** What the place asks of them: how much room there is beside the way and whether there is a rope to hold (0 to 1), and which stones there are near a metre of the way. */
export interface Asked { narrow(s: number, side: number): number; rope(s: number): number; stones(s: number): Stones | undefined }
/** Over the stones they draw apart, so that no two stand on a small one: so much further behind each other, as a share of what it is elsewhere, from some way before the first to some way after the last. */
const APART = 1.1,
  apart = (l: Stones | undefined, s: number) => (l ? 1 + APART * smooth(l[0].s - 26, l[0].s - 3, s) * smooth(l[l.length - 1].s + 30, l[l.length - 1].s + 3, s) : 1);
/** Somebody who goes over the stones, at a metre of the way and as fast as `v`: some steps over each, and a leap from print to print (painted-party.ts, `leapAt`). Every foot stands where it is put, for the steps are made to fit. */
function leaping(kind: string, l: Stones, s: number, v: number, at: Way): Moment | undefined {
  const n = l.length - 1, first = l[0].s - 3.5, last = l[n].s + 3.5;
  if (s <= first || s >= last) return undefined;
  const print = 0.3 * LARGE,
    gap = (j: number) => {
      const a = l[j], b = l[j + 1], d = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / d, uz = (b.z - a.z) / d, from = a.r - print, wide = Math.max(0.4, d - a.r - b.r + 2 * print), o = leapOf(kind, wide / LARGE, (b.y - a.y) / LARGE), long = b.s - a.s,
        // (it takes as long as a leap takes; at a pace at which there is no time for that, most of the time there is)
        c = a.s + (long * (from + wide / 2)) / d, half = Math.max(0.12 * long, Math.min(0.5 * v * o.seconds, 0.36 * long, 0.94 * (c - a.s), 0.94 * (b.s - c)));
      return { a, b, ux, uz, from, wide, o, lo: c - half, hi: c + half, rise: b.y - a.y, start: [a.x + ux * (from + o.from * LARGE), a.z + uz * (from + o.from * LARGE)], end: [a.x + ux * (from + o.to * LARGE), a.z + uz * (from + o.to * LARGE)] };
    };
  let j = 0;
  while (j < n - 1 && s >= l[j + 1].s) j++;
  const g = gap(j);
  if (s >= g.lo && s <= g.hi) {
    const p = leapAt(kind, ((s - g.lo) / (g.hi - g.lo)) * g.o.seconds, g.wide / LARGE, g.rise / LARGE);
    return { x: g.a.x + g.ux * (g.from + p.x * LARGE), z: g.a.z + g.uz * (g.from + p.x * LARGE), y: g.a.y + p.y * LARGE, dx: g.ux, dz: g.uz, v, clip: ACT.leap, u: p.u };
  }
  // on a stone, or on the ground before the first and after the last: from where one came down to where one leaps off
  const back = s < g.lo, i = back ? j : j + 1, come = i > 0 ? (back ? gap(j - 1) : g) : undefined, go = i < n ? (back ? g : gap(j + 1)) : undefined,
    s0 = come ? come.hi : first, s1 = go ? go.lo : last, [x0, z0] = come ? come.end : at(first), [x1, z1] = go ? go.start : at(last), k = Math.max(0, Math.min(1, (s - s0) / Math.max(1e-6, s1 - s0))),
    d = Math.hypot(x1 - x0, z1 - z0), act = v > 2.4 ? "run" : "walk", { stride } = WHO[kind][act], rounds = Math.max(1, Math.round(d / (stride * LARGE))),
    [ax, az] = come ? [come.ux, come.uz] : along(at, first, 2.5), [bx, bz] = go ? [go.ux, go.uz] : along(at, last, 2.5), t = smooth(0, 1, k), hx = ax + (bx - ax) * t, hz = az + (bz - az) * t, h = Math.hypot(hx, hz) || 1;
  // (they come into a leap at the half of a round, and out of it at the half of one: painted-party.ts)
  return { x: x0 + (x1 - x0) * k, z: z0 + (z1 - z0) * k, y: i > 0 && i < n ? l[i].y : undefined, dx: hx / h, dz: hz / h, v, clip: d < 0.45 ? ACT.wait : ACT[act], u: d < 0.45 ? s / 9 : 0.5 + rounds * k };
}
const GOING = ["walk", "run", "rope"] as const;
/** Where they are. The drawing asks where each was a moment ago as well, so the last seconds are kept. */
export class Party {
  /** How far along the way the first of them is, and how fast they go (m/s). */
  s = 0;
  v = 0;
  /** How far the legs of each have come in the walk, the run and the walk along a rope (rounds of it). */
  private legs = new Float64Array(PARTY.length * 3);
  private was: { t: number; s: number; v: number; legs: Float64Array }[] = [];
  constructor(private at: Way) {}
  /** So far before whoever walks at `v` they go. */
  static lead = (v: number) => 17 + 0.6 * Math.min(v, 8.5);
  step(now: number, dt: number, us: number, going: number, end: number) {
    const s = Math.min(end, us + Party.lead(going)), last = this.was[this.was.length - 1];
    // (we have been put somewhere else)
    if (!last || Math.abs(s - this.s) > 40 || now < last.t) (this.was = []), (this.v = going);
    else if (dt > 0) this.v += (Math.max(0, (s - this.s) / dt) - this.v) * (1 - Math.exp(-dt / 0.3));
    this.s = s;
    PARTY.forEach((o, i) => GOING.forEach((g, k) => {
      const { stride, seconds } = WHO[o.kind][g], c = (this.v * seconds) / (stride * LARGE);
      // (as many steps as the ground asks for; whoever is much too fast for their legs takes longer ones, and not only more: at 6x they would trip along like a film run too fast)
      this.legs[i * 3 + k] += (dt / seconds) * (c > 1.25 ? 1.25 * (c / 1.25) ** 0.45 : c);
    }));
    if (!this.was.length || now > this.was[this.was.length - 1].t) this.was.push({ t: now, s, v: this.v, legs: this.legs.slice() });
    if (this.was.length > 90) this.was.splice(0, 30);
  }
  private when(t: number) {
    const w = this.was;
    let i = w.length - 1;
    if (i < 0) return { s: this.s, v: this.v, leg: (k: number) => this.legs[k] };
    while (i > 0 && w[i].t > t) i--;
    const a = w[i], b = w[Math.min(w.length - 1, i + 1)], k = b.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 0;
    return { s: a.s + (b.s - a.s) * k, v: a.v + (b.v - a.v) * k, leg: (j: number) => a.legs[j] + (b.legs[j] - a.legs[j]) * k };
  }
  /** One of them at a moment. */
  one(i: number, t: number, asked: Asked): Moment {
    const o = PARTY[i], w = this.when(t), gap = asked.stones(w.s - o.back), s = w.s - o.back * apart(gap, w.s - o.back), leaps = gap && leaping(o.kind, gap, s, Math.max(0.6, w.v), this.at);
    if (leaps) return leaps;
    const [dx, dz] = along(this.at, s, 2.5), [ax, az] = this.at(s - 2.5), [bx, bz] = this.at(s + 2.5), [cx, cz] = this.at(s),
      side = (o.side + 0.35 * Math.sin(s / 17 + 2 * i)) * asked.narrow(s, Math.sign(o.side)),
      wait = 1 - smooth(0.12, 0.6, w.v), run = (1 - wait) * smooth(1.9, 3.2, w.v), rope = (1 - wait) * asked.rope(s) * (1 - run),
      // (two acts at most at a time)
      l = ([[ACT.wait, wait, t / 6 + 0.27 * i], [ACT.run, run, w.leg(i * 3 + 1) + 0.31 * i], [ACT.rope, rope, w.leg(i * 3 + 2) + 0.23 * i], [ACT.walk, 1 - wait - run - rope, w.leg(i * 3) + 0.27 * i]] as [number, number, number][]).sort((p, q) => q[1] - p[1]);
    return { x: (ax + bx + 2 * cx) / 4 + dz * side, z: (az + bz + 2 * cz) / 4 - dx * side, dx, dz, v: w.v, clip: l[0][0], u: l[0][2], to: l[1][1] > 0.001 ? [l[1][0], l[1][2], l[1][1] / (l[0][1] + l[1][1])] : undefined };
  }
  /** How far along the way the middle of them is, and where that is. */
  mid(stones?: Asked["stones"]) { const s = this.s - MIDDLE; return this.s - MIDDLE * apart(stones?.(s), s); }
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
  private deck?: Deck;
  /** Whether it has turned back to them from beside this one. */
  private back = false;
  land() { this.on = this.right = this.up = this.beside = this.x = this.z = 0; this.v = [0, 0, 0]; this.deck = undefined; }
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
    if (!right) { const s = this.right < 0 ? -1 : 1, far = Math.min(free(us + this.on, s, 4.5), free(us + this.on + 3 * v, s, 4.5)); if (far > 2.9) right = s * 2.6; }
    const w = 0.55 + 0.07 * Math.min(8, v), to = [on, right, up], now = [this.on, this.right, this.up];
    for (let i = 0; i < 3; i++) (this.v[i] += (w * w * (to[i] - now[i]) - 2 * w * this.v[i]) * dt), (now[i] += this.v[i] * dt);
    [this.on, this.right, this.up] = now;
    this.beside += (beside - this.beside) * (1 - Math.exp(-dt * w));
  }
  private x = 0;
  private z = 0;
  /** That as so many metres east and north of a place of the way; eased once more, for in a bend "beside the way" swings round with it, and the camera was thrown before the canyon's bridges. */
  over(dt: number, at: Way, s: number): [number, number] {
    const [x, z] = at(s), [px, pz] = at(s + this.on), [dx, dz] = along(at, s + this.on, 8), k = 1 - Math.exp(-dt / 0.45);
    this.x += (px - x + dz * this.right - this.x) * k;
    this.z += (pz - z - dx * this.right - this.z) * k;
    return Math.abs(this.x) + Math.abs(this.z) < 1e-3 ? [0, 0] : [this.x, this.z];
  }
}
