// A body that is steered: told from step to step where to go, how fast and where to hold its head, it gathers speed, turns no sharper than it can, lifts its head before it walks, and its feet go by the ground it covers.
// With the clips that all beasts have (herd.ts, `CLIP`); whoever has a skeleton needs none of this. What it did in the last half minute is kept, so that the same moment always has the same answer.
import type { Gaits, Moment } from "../herd";
import type { Actor } from "./kinds";

/** What it is to do in the next step. */
export interface Wish {
  /** Go there; or only turn that way (radians, from north toward east). */
  to?: [x: number, z: number];
  face?: number;
  /** How fast (m/s). */
  v?: number;
  /** How high it holds its head: 0 at the grass, 1 up. As it goes that is seen only if `low`. */
  head?: number;
  low?: boolean;
  /** It grazes, as soon as it stands with its head down. */
  graze?: boolean;
  /** It is in haste: turns and lifts its head as fast as it can. */
  haste?: boolean;
}
export const DT = 1 / 30;
/** So far ahead of now it is known what it does (s), and so many steps back. */
const SOON = 0.3, KEPT = 960, EACH = 9;
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)), smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Numbers that seem to come by chance, the same ones each time. */
export const chance = (seed: number) => { let a = seed | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

export class Body implements Actor {
  end: { x: number; z: number };
  v = 0;
  /** How fast it turns; how high its head is, and how fast that goes. */
  private w = 0;
  up = 0;
  private lift = 0;
  /** What its body does, as one number: 0 grazes, 1 stands (its head as high as `up`), 2 walks, 3 runs; between two it is on its way from one into the other. So it never goes from one to another past what lies between: with its nose in the grass nobody runs. */
  private does = 0;
  private walk = 0;
  private run = 0;
  private bite = 0;
  private kept = new Float64Array(KEPT * EACH);
  private n = 0;
  /** At a walk, and at full gallop (m/s). */
  readonly own: number;
  readonly fast: number;
  constructor(readonly kind: string, readonly size: number, private gaits: Gaits, public x: number, public z: number, /** Which way it faces (radians, from north toward east). */ public h: number, /** Until when it is known. */ public t: number, r = 0.5) {
    (this.own = (gaits.walk.stride / gaits.walk.seconds) * size), (this.fast = (gaits.run.stride / gaits.run.seconds) * size), (this.end = { x, z }), (this.bite = r), (this.walk = 3.7 * r);
    this.keep();
  }
  /** Is there a step to be taken yet? */
  due(now: number) { return this.t < now + SOON; }
  private keep() { this.kept.set([this.x, this.z, this.h, this.v, this.does, this.up, this.walk, this.run, this.bite], (this.n++ % KEPT) * EACH), (this.end.x = this.x), (this.end.z = this.z); }
  /** What its legs do for having gone so far and turned so much in a step. */
  private legs(on: number, turn: number) { const l = this.size * this.gaits.walk.stride; (this.walk += (on + 0.35 * this.size * Math.abs(turn)) / l), (this.run += on / (this.size * this.gaits.run.stride)); }
  private pose(o: Wish, speed: number) {
    const { own } = this, high = o.head ?? 1, moves = smooth(0, 0.7 * own, speed), to = moves > 0.01 ? Math.min(o.low ? 1.6 : 3, 1 + moves + smooth(1.35 * own, 3.2 * own, speed)) : o.graze && this.up < 0.02 ? 0 : 1;
    this.does += clamp(to - this.does, -3.2 * DT, (o.haste ? 5 : 3.2) * DT);
    if (this.does < 0.999) (this.up = 0), (this.lift = 0);
    else {
      const most = o.haste ? 2.6 : 0.95, want = clamp(((moves > 0.5 && !o.low ? 1 : high) - this.up) * (o.haste ? 8 : 4), -0.8 * most, most);
      (this.lift += (want - this.lift) * Math.min(1, DT * (o.haste ? 14 : 7))), (this.up = clamp(this.up + this.lift * DT, 0, 1));
    }
    this.bite += DT / 6;
  }
  /** One step, steered. */
  step(o: Wish) {
    const { own, fast, size } = this, dx = o.to ? o.to[0] - this.x : 0, dz = o.to ? o.to[1] - this.z : 0, far = Math.hypot(dx, dz), off = wrap((o.to && far > 0.3 ? Math.atan2(dx, dz) : (o.face ?? this.h)) - this.h), quick = (o.v ?? own) > 1.6 * own;
    // (it slows down so as to come to a stand there, and goes slower while that lies to its side)
    let v = o.to && far > 0.3 ? Math.min(o.v ?? own, Math.sqrt(2 * (quick ? 2.6 : 0.7) * Math.max(0, far - 0.2))) * Math.max(o.haste ? 0.3 : 0.12, Math.cos(clamp(off, -1.5, 1.5))) : 0;
    // (first its head comes up from the grass)
    if (this.does < 0.98) v = 0;
    this.v += clamp(v - this.v, -(quick || this.v > 1.6 * own ? 3.4 : 1.3) * DT, (quick ? 4.6 : 1.1) * DT);
    const round = size * (1.3 + 4.2 * smooth(own, fast, this.v)), most = this.does < 0.98 ? 0 : Math.max(this.v / round, o.haste ? 2.5 * (1 - smooth(1.5 * own, 0.7 * fast, this.v)) : this.v < 0.4 ? 0.95 : 0.4), turn = clamp(off * (o.haste ? 5 : 2.4), -most, most);
    this.w += clamp(turn - this.w, -(o.haste ? 14 : 5) * DT, (o.haste ? 14 : 5) * DT);
    (this.h += this.w * DT), (this.x += Math.sin(this.h) * this.v * DT), (this.z += Math.cos(this.h) * this.v * DT);
    this.legs(this.v * DT, this.w * DT);
    this.pose(o, Math.abs(this.v) + 0.55 * size * Math.abs(this.w));
    (this.t += DT), this.keep();
  }
  /** One step, to a place it is given (two that push each other are where the other lets them be). */
  set(x: number, z: number, h: number, o: Wish) {
    const dx = x - this.x, dz = z - this.z, on = dx * Math.sin(h) + dz * Math.cos(h), turn = wrap(h - this.h), l = Math.hypot(dx, dz);
    (this.x = x), (this.z = z), (this.h += turn), (this.w = turn / DT), (this.v = on / DT);
    // (sideways it steps too)
    this.legs(Math.sign(on || 1) * Math.max(Math.abs(on), 0.7 * l), turn);
    this.pose(o, l / DT + 0.55 * this.size * Math.abs(this.w));
    (this.t += DT), this.keep();
  }
  at(t: number): Moment {
    const last = this.n - 1, back = clamp((this.t - t) / DT, 0, Math.min(last, KEPT - 2)), i = Math.floor(back), f = back - i, a = ((last - i) % KEPT) * EACH, b = ((Math.max(0, last - i - 1)) % KEPT) * EACH, k = this.kept, m = (j: number) => k[a + j] + (k[b + j] - k[a + j]) * f, h = m(2), does = clamp(m(4), 0, 3), c = Math.min(2, Math.floor(does)), g = does - c, us = [m(8), m(5), m(6), m(7)];
    return { x: m(0), z: m(1), dx: Math.sin(h), dz: Math.cos(h), v: Math.abs(m(3)), clip: g > 0.999 ? c + 1 : c, u: g > 0.999 ? us[c + 1] : us[c], to: g > 0.001 && g < 0.999 ? [c + 1, us[c + 1], g] : undefined };
  }
}
/** On the way there, but round whoever stands before one: where to steer now. */
export function round(b: Body, to: [number, number], others: { x: number; z: number }[], room = 3.4, ahead = 15): [number, number] {
  const a0 = Math.atan2(to[0] - b.x, to[1] - b.z), far = Math.min(ahead, Math.hypot(to[0] - b.x, to[1] - b.z)), near = others.map((o) => ({ x: o.x - b.x, z: o.z - b.z })).filter((o) => o.x * o.x + o.z * o.z < (ahead + room) ** 2 && (o.x || o.z));
  if (!near.length) return to;
  let best = a0, most = -1e9;
  for (let k = 0; k < 19; k++) {
    // (rather a little to the side than far; and rather the side one goes to already)
    const off = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.16, a = a0 + off, dx = Math.sin(a), dz = Math.cos(a);
    let clear = 9;
    for (const o of near) { const u = clamp(o.x * dx + o.z * dz, 0, far); if (u > 0) clear = Math.min(clear, Math.hypot(o.x - dx * u, o.z - dz * u)); }
    const v = Math.min(0, clear - room) * 2 - Math.abs(off) - 0.25 * Math.abs(wrap(a - b.h));
    if (v > most) (most = v), (best = a);
  }
  return best === a0 ? to : [b.x + Math.sin(best) * Math.max(far, 6), b.z + Math.cos(best) * Math.max(far, 6)];
}
/** One who grazes about a place: a mouthful, a look round, a few steps on. */
export class Grazer {
  private is: "graze" | "look" | "go" = "graze";
  private until: number;
  private to?: [number, number];
  /** Whether it is on its way, and to where; or where it stands. */
  get goes() { return this.is === "go"; }
  get goal(): [number, number] { return this.is === "go" ? this.to! : [this.b.x, this.b.z]; }
  /** Told to look there (`eye`), and until when. */
  private eye?: { x: number; z: number; from: number; till: number };
  constructor(readonly b: Body, private R: () => number, /** About where, and how far from there it goes. */ public home: { x: number; z: number }, private wide: number, private may: (x: number, z: number) => boolean) { this.until = b.t + 2 + 14 * R(); }
  /** Something happens there: its head comes up, some time from now, and it looks that way. */
  heed(x: number, z: number, from: number, till: number) { this.eye = { x, z, from: this.eye && this.eye.till > from ? Math.min(this.eye.from, from) : from, till }; }
  wish(): Wish {
    const { b, R } = this, t = b.t, e = this.eye;
    if (e && t > e.from) {
      if (t < e.till) return (this.is = "look"), (this.until = t + 1 + 3 * R()), { face: Math.abs(wrap(Math.atan2(e.x - b.x, e.z - b.z) - b.h)) > 0.7 ? Math.atan2(e.x - b.x, e.z - b.z) : b.h, head: 1 };
      this.eye = undefined;
    }
    if (this.is === "go" && (Math.hypot(this.to![0] - b.x, this.to![1] - b.z) < 0.5 || t > this.until)) (this.is = "look"), (this.until = t + 0.4 + R());
    else if (this.is !== "go" && t > this.until) {
      const a = 6.283 * R(), r = this.wide * Math.sqrt(R()), x = this.home.x + Math.sin(a) * r, z = this.home.z + Math.cos(a) * r;
      if (this.is === "graze") (this.is = "look"), (this.until = t + 1.4 + 3 * R() ** 2);
      else if (R() < 0.5 && Math.hypot(x - b.x, z - b.z) > 1.2 && [0.5, 1].every((u) => this.may(b.x + (x - b.x) * u, b.z + (z - b.z) * u))) (this.is = "go"), (this.to = [x, z]), (this.until = t + 12);
      else (this.is = "graze"), (this.until = t + 7 + 18 * R());
    }
    return this.is === "go" ? { to: this.to, v: b.own * 0.9 } : this.is === "look" ? { head: 1 } : { head: 0, graze: true };
  }
}
