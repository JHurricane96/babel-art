// Birds on the ground, by the poses the artists have made of them (no skeleton: their bodies are few and small, and all of them is in the clips): the peacock that dances, in the rain above all, while the hens walk by as if it were nothing; and flamingos that march in step, closed up, all turning at once.
import { CLIP, type Moment } from "../../herd";
import { clamp } from "../../motion/steer/gaits";
import { TICK } from "../body";
import type { Actor, Place, Planned, Played, Scene } from "../kinds";
import { type P2, near, sm, toRoad } from "../pack";
import { rng } from "../../../concept/models/mesh";
/** Its walk and run (stride and seconds, as BEASTS has them), how many metres of its size, and how fast it turns (radians a second). */
const FOWL: Record<string, { walk: [number, number]; run: [number, number]; size: number; turns: number }> = { "peacock-dance": { walk: [0.17, 1.05], run: [0.82, 0.42], size: 1.55, turns: 0.85 }, peacock: { walk: [0.42, 1.05], run: [0.82, 0.42], size: 1.55, turns: 1.6 }, peahen: { walk: [0.36, 1.05], run: [0.705, 0.42], size: 1.55, turns: 2.2 }, flamingo: { walk: [0.56, 1.5], run: [1.15, 0.55], size: 1.6, turns: 2.4 }, "crane-dancing": { walk: [0.62, 1.35], run: [1.05, 0.55], size: 1.6, turns: 1.8 }, crane: { walk: [0.62, 1.35], run: [1.05, 0.55], size: 1.6, turns: 1.8 }, heron: { walk: [0.4, 1.9], run: [0.72, 0.55], size: 1.6, turns: 1.3 }, egret: { walk: [0.4, 1.9], run: [0.72, 0.55], size: 1.5, turns: 1.4 } };
interface Was { t: number; x: number; z: number; yaw: number; v: number; clip: number; u: number; from: number; fu: number; w: number }
/** One bird: told where to go and what it is at; it goes over from one clip into the next within a third of a second. */
export class Fowl {
  t = 0; v = 0; clip: number = CLIP.raise; u = 0; private from: number = CLIP.raise; private fu = 0; private w = 0; private kept: Was[] = []; readonly end = { x: 0, z: 0 }; readonly how; /** Walk to there (m/s), or turn that way. */ wish = { v: 0, yaw: 0 }; is: "goes" | "pecks" | "looks" | "opens" | "shivers" | "turns" | "folds" | "bows" = "looks"; /** How far its train is up (0 to 1), and how fast that goes. */ up = 0; /** Quivers in one round, so fast (s a round; 0: still). */ private stepped = 0; private held = 0;
  constructor(readonly kind: string, readonly size: number, public x: number, public z: number, public yaw: number, readonly height: (x: number, z: number) => number, readonly seed: number) { this.how = FOWL[kind]; this.wish.yaw = yaw; this.end.x = x; this.end.z = z; for (let i = 0; i < 4; i++) this.keep(i * TICK - 4 * TICK); }
  private to(clip: number, u: number) { if (clip === this.clip) return; (this.from = this.clip), (this.fu = this.u), (this.w = 1), (this.clip = clip), (this.u = u); }
  step() {
    const dt = TICK, H = this.how; this.t += dt; const off = near(this.yaw, this.wish.yaw), w = clamp(3 * off, -H.turns, H.turns), going = this.wish.v > 0 && Math.abs(off) < 1.3; this.v += clamp((going ? this.wish.v : 0) - this.v, -2.4 * dt * this.size, 2 * dt * this.size); this.yaw += w * dt; this.x += Math.sin(this.yaw) * this.v * dt; this.z += Math.cos(this.yaw) * this.v * dt;
    this.w = Math.max(0, this.w - dt / 0.32); const steps = Math.max(this.v, Math.abs(w) * 0.16 * this.size), run = this.v > (1.9 * H.walk[0] * this.size) / H.walk[1], dance = this.kind === "peacock-dance", crane = this.kind === "crane-dancing", slow = Math.sqrt(this.size);
    // (a crane's wings: `raise` from its end backwards opens them, then the dance goes round and round, and is left only where a round is done)
    if (crane && (this.is === "bows" || this.up > 0)) {
      if (this.is === "bows" && this.up < 1) { if (this.clip !== CLIP.raise) this.to(CLIP.raise, 1); this.up = Math.min(1, this.up + dt / (0.8 * slow)); this.u = 1 - this.up; }
      else if (this.up >= 1 && (this.is === "bows" || (this.clip === CLIP.graze && this.u % 1 > 0.03))) { if (this.clip !== CLIP.graze) this.to(CLIP.graze, 0); this.u += dt / (4.4 * slow); }
      else { if (this.clip !== CLIP.raise) this.to(CLIP.raise, 0); this.up = Math.max(0, this.up - dt / (0.9 * slow)); this.u = 1 - this.up; }
    }
    else if (this.is === "opens" || this.is === "folds") { const goal = this.is === "opens" ? 1 : 0; if (this.clip !== CLIP.raise) this.to(CLIP.raise, this.up); this.up = clamp(this.up + ((this.is === "opens" ? 1 / 2.6 : -1 / 1.9) * dt) / slow); this.u = sm(0, 1, this.up) * 0.35 + this.up * 0.65; void goal; }
    else if (this.is === "shivers" && this.up >= 1) { if (this.clip !== CLIP.graze) this.to(CLIP.graze, 0); this.u += dt / (1.35 * slow); }
    else if (steps > 0.05 * this.size && (!dance || this.up >= 1 || run || this.v > 0.3)) { if (dance && this.up < 1 && this.v > 0.3) { this.to(CLIP.run, 0); this.u += (this.v * dt) / (H.run[0] * this.size); } else { const c = run ? CLIP.run : CLIP.walk; if (this.clip !== c) this.to(c, this.u % 1); this.u += (steps * dt) / ((run ? H.run : H.walk)[0] * this.size); } this.stepped = this.t; }
    else if (dance) { if (this.up >= 1) { if (this.clip === CLIP.walk && this.t < this.stepped + 0.2) void 0; else if (this.clip !== CLIP.graze) this.to(CLIP.graze, 0); else { const f = this.u % 1; if (f > 0.02) this.u += Math.min(1 - f, dt / 1.6); } } else if (this.clip !== CLIP.raise) this.to(CLIP.raise, this.up); }
    else if (this.is === "pecks") { if (this.clip === CLIP.raise && this.u > 0.02) this.u = Math.max(0, this.u - dt / 0.7); else { if (this.clip !== CLIP.graze) this.to(CLIP.graze, 0); this.u += dt / ((/heron|egret/.test(this.kind) ? 5.5 : 2.4) * slow); } }
    else { if (this.clip !== CLIP.raise) this.to(CLIP.raise, this.clip === CLIP.graze ? 0 : 1); this.u = Math.min(1, this.u + dt / 0.8); }
    void this.held; this.end.x = this.x; this.end.z = this.z; this.keep(this.t);
  }
  private keep(t: number) { this.kept.push({ t, x: this.x, z: this.z, yaw: this.yaw, v: this.v, clip: this.clip, u: this.u, from: this.from, fu: this.fu, w: this.w * this.w * (3 - 2 * this.w) }); if (this.kept.length > 80) this.kept.shift(); }
  at(t: number): Moment { const K = this.kept, f = clamp((t - K[0].t) / TICK, 0, K.length - 1.001), i = Math.floor(f), a = K[i], b = K[i + 1], k = f - i, q = a.clip === b.clip ? a : b, l = (x: number, y: number) => x + (y - x) * k, yaw = l(a.yaw, b.yaw), x = l(a.x, b.x), z = l(a.z, b.z); return { x, z, y: this.height(x, z), dx: Math.sin(yaw), dz: Math.cos(yaw), v: l(a.v, b.v), clip: q.clip, u: a.clip === b.clip ? l(a.u, b.u) : b.u, ...(q.w > 0.002 ? { to: [q.from, q.fu, l(a.w, b.w)] as [number, number, number] } : {}) }; }
}
type Mark = ReturnType<NonNullable<Played["marks"]>>[number];
abstract class Birds implements Played {
  animals: Actor[] = []; all: Fowl[] = []; home; t = 0; b = -1; protected R; private shift?: number; protected gone = -1; abstract long: number; protected drops: { t: number; x: number; z: number; r: number; much: number; up: number }[] = [];
  constructor(readonly p: Planned, readonly g: Place) { this.home = { x: p.x, z: p.z }; this.R = rng((p.seed >>> 0) || 1); }
  spot(on: number, right: number): P2 { const s = Math.sin(this.p.face), c = Math.cos(this.p.face); return [this.p.x + s * on + c * right, this.p.z + c * on - s * right]; }
  protected add(kind: string, at: P2, yaw: number) { const f = new Fowl(kind, FOWL[kind].size * (0.94 + 0.1 * this.R()), at[0], at[1], yaw, (x, z) => this.g.height(x, z) - Math.max(0, this.g.deep(x, z)), 1 + this.R() * 99); this.all.push(f); this.animals.push({ kind, size: f.size, at: (t) => f.at(this.own(t) - 0.03), end: f.end }); return f; }
  private own(t: number) { return t - (this.shift ?? t); }
  live(now: number) { this.shift ??= now; let to = this.own(now); if (to - this.t > 0.5) (this.shift += to - this.t - 0.05), (to = this.own(now)); while (this.t < to) { this.t += TICK; if (this.b >= 0) this.b += TICK; this.step(); for (const f of this.all) f.step(); } }
  begin() { if (this.b < 0) this.b = 0; } done() { return this.b < 0 ? 0 : clamp(this.b / this.long); } leave(now: number) { this.gone = this.b; return now + 8; }
  marks(now: number): Mark[] { const t = this.own(now); this.drops = this.drops.filter((q) => t - q.t < 0.8); return this.drops.map((q) => { const u = clamp((t - q.t) / 0.8); return { is: "splash", x: q.x, z: q.z, r: q.r * (1 + u), much: q.much * (1 - u) ** 2, up: Math.max(0, q.up - 2.2 * u * u) }; }); }
  abstract step(): void;
}
class Dance extends Birds {
  long: number; private he: Fowl; private hens: { f: Fowl; next: number; way: P2 }[] = []; private until = 0; private does: "still" | "shiver" | "turn" = "still"; private readonly wet: boolean; private seen: number;
  constructor(p: Planned, g: Place) {
    super(p, g); const R = this.R; this.long = 30 + 14 * R(); this.wet = /rain/.test(p.scene); /* (it shows itself to the road, and to the hens) */ /* (to where we come from: the stage turns `face` for that, `from` below; on the plain stage, to the road) */ this.seen = g.road(p.x, p.z) > 45 ? toRoad(g, p.x, p.z) : p.face - Math.PI / 2; this.he = this.add("peacock-dance", this.spot(0, 0), this.seen + 0.5); const n = Math.max(2, Math.min(6, p.cast.reduce((s, c) => s + c[1], 0) - 1)); for (let i = 0; i < n; i++) { const a = R() * 6.283, d = 3 + 4 * R(); this.hens.push({ f: this.add("peahen", this.spot(Math.cos(a) * d, Math.sin(a) * d), R() * 6.283), next: R() * 3, way: this.spot(0, 5) }); }
  }
  about() { return { x: this.he.x, z: this.he.z, r: 5.2 }; }
  says() { const t = this.b; return t < 0 ? "" : this.he.is === "opens" ? "The train goes up" : this.he.is === "folds" ? "And down again" : this.does === "shiver" ? "It shivers, and every eye with it" : this.does === "turn" ? "Round it turns" : "It stands and lets itself be seen"; }
  step() {
    const { b: t, R, he } = this, hen = this.hens.reduce((m, q) => (Math.hypot(q.f.x - he.x, q.f.z - he.z) < Math.hypot(m.f.x - he.x, m.f.z - he.z) ? q : m)).f;
    if (t < 0) he.is = "looks"; else if (t > this.long || this.gone >= 0) { if (he.up > 0) he.is = "folds"; else if (this.gone >= 0) { he.is = "goes"; he.wish = { v: 2.2, yaw: this.p.face + 0.4 }; } else he.is = "looks"; }
    else if (he.up < 1) { he.is = "opens"; this.until = t + 1; }
    else if (t > this.until) { const was = this.does; this.does = was === "shiver" ? "turn" : was === "turn" ? (R() < 0.6 ? "shiver" : "still") : "shiver"; this.until = t + (this.does === "shiver" ? 2.4 + 2.6 * R() : this.does === "turn" ? 3 + 4 * R() : 0.8 + R()); if (this.does === "turn") { const to = Math.abs(near(he.yaw, this.seen)) > 1.5 ? this.seen + 0.8 * (R() - 0.5) : R() < 0.45 ? Math.atan2(hen.x - he.x, hen.z - he.z) : R() < 0.75 ? this.seen + 0.9 * (R() - 0.5) : he.yaw + 2.4 * (R() < 0.5 ? 1 : -1); he.wish.yaw = he.yaw + near(he.yaw, to); } }
    if (t >= 0 && he.up >= 1 && t <= this.long && this.gone < 0) { he.is = this.does === "shiver" ? "shivers" : "turns"; he.wish.v = 0; if (this.does === "turn" && Math.abs(near(he.yaw, he.wish.yaw)) < 0.05) this.until = Math.min(this.until, t + 0.3); }
    // (the rain that hung in the train flies off it)
    if (this.wet && he.is === "shivers" && R() < 0.35) { const a = (R() - 0.5) * 2.6, r = (0.7 + 0.5 * R()) * he.size; this.drops.push({ t: this.t, x: he.x + Math.cos(he.yaw) * Math.sin(a) * r, z: he.z - Math.sin(he.yaw) * Math.sin(a) * r, r: 0.07 + 0.06 * R(), much: 0.6, up: 0.4 + Math.cos(a) * r }); }
    for (const h of this.hens) { const f = h.f, d = Math.hypot(h.way[0] - f.x, h.way[1] - f.z), near1 = Math.hypot(f.x - he.x, f.z - he.z); if (this.t > h.next) { const k = R(); h.next = this.t + 1.6 + 3.4 * R(); f.is = k < 0.45 ? "pecks" : k < 0.62 ? "looks" : "goes"; if (f.is === "goes") { const a = Math.atan2(f.x - he.x, f.z - he.z) + (0.5 + R()) * (R() < 0.7 ? 1 : -1), r = 2.6 + 3.4 * R(); h.way = [he.x + Math.sin(a) * r, he.z + Math.cos(a) * r]; h.next += 2; } else if (f.is === "looks") f.wish.yaw = f.yaw + near(f.yaw, Math.atan2(he.x - f.x, he.z - f.z)); } if (f.is === "goes") { let yaw = Math.atan2(h.way[0] - f.x, h.way[1] - f.z); if (near1 < 2.4) yaw = Math.atan2(f.x - he.x, f.z - he.z) + 0.7; for (const q of this.hens) if (q !== h && Math.hypot(q.f.x - f.x, q.f.z - f.z) < 1.1) yaw = Math.atan2(f.x - q.f.x, f.z - q.f.z); f.wish.yaw = f.yaw + near(f.yaw, yaw); f.wish.v = d > 0.4 ? 0.55 : 0; if (d <= 0.4) h.next = 0; } else f.wish.v = 0; }
  }
}
class March extends Birds {
  long: number; private rows: { on: number; side: number; lag: number }[] = []; private way: number; private turnAt = 0; private c: P2; private v = 0; private changed = -9; private was: number;
  constructor(p: Planned, g: Place) {
    super(p, g); const R = this.R, n = p.cast.reduce((s, c) => s + c[1], 0), per = Math.max(3, Math.round(Math.sqrt(n * 0.55))); this.long = 34 + 14 * R(); this.way = this.was = p.face; this.c = [p.x, p.z]; for (let i = 0; i < n; i++) { const row = Math.floor(i / per), on = (row - n / per / 2) * 1.25 + 0.3 * (R() - 0.5), side = ((i % per) - (per - 1) / 2) * 0.95 + 0.25 * (R() - 0.5) + (row % 2) * 0.4; this.rows.push({ on, side, lag: 0.25 * R() }); const f = this.add("flamingo", this.spot(on, side), p.face); f.is = "looks"; void f; } this.turnAt = 6;
  }
  about() { return { x: this.c[0], z: this.c[1], r: 3.4 + 0.42 * Math.sqrt(this.all.length) * 1.2 }; }
  says() { return this.b < 0 ? "" : this.b < this.changed + 1.3 ? "All turn at once" : "In step, closed up"; }
  step() {
    const { b: t, R } = this, on = t >= 0.5 && t < this.long && this.gone < 0; if (on && t > this.turnAt) { this.was = this.way; this.way += (R() < 0.5 ? 1 : -1) * (R() < 0.55 ? Math.PI : 1.6 + 0.6 * R()); const [x, z] = this.c, far = Math.hypot(x - this.p.x, z - this.p.z); if (far > 9) this.way = this.was + near(this.was, Math.atan2(this.p.x - x, this.p.z - z)); this.changed = t; this.turnAt = t + 4 + 4 * R(); }
    const goal = on && t > this.changed + 0.7 ? 1.0 : 0; this.v += clamp(goal - this.v, -0.03, 0.022); this.c[0] += Math.sin(this.way) * this.v * TICK; this.c[1] += Math.cos(this.way) * this.v * TICK;
    // (their places keep to the place, not to the way: they turn where they stand, the last become the first)
    this.all.forEach((f, i) => { const q = this.rows[i], [x0, z0] = [Math.sin(this.p.face), Math.cos(this.p.face)], x = this.c[0] + x0 * q.on + z0 * q.side, z = this.c[1] + z0 * q.on - x0 * q.side, dx = x - f.x, dz = z - f.z, along = dx * Math.sin(this.way) + dz * Math.cos(this.way); if (t < 0) { f.wish.v = 0; f.is = Math.sin(this.t * 0.35 + i) > 0 ? "pecks" : "looks"; return; } f.is = "goes"; const turned = t > this.changed + 0.12 + q.lag + (this.changed > 0 ? 0.03 * Math.abs(q.side) : 0); f.wish.yaw = f.yaw + near(f.yaw, (turned ? this.way : this.was) + clamp((dx * Math.cos(this.way) - dz * Math.sin(this.way)) * 0.5, -0.25, 0.25)); f.wish.v = turned ? Math.max(0, this.v + along * 0.9) : 0; if (f.wish.v < 0.06) (f.wish.v = 0), (f.is = "looks"); });
  }
}
/** Cranes: two begin, bowing to each other; it spreads through the flock, some leap while others bow, and dies down again. */
class Cranes extends Birds {
  long: number; private one: { f: Fowl; from: number; till: number; next: number; way: P2; mate: number }[] = [];
  constructor(p: Planned, g: Place) { super(p, g); const R = this.R, n = Math.max(2, p.cast.reduce((s, c) => s + c[1], 0)); this.long = 26 + 12 * R(); for (let i = 0; i < n; i++) { const pair = Math.floor(i / 2), a = pair * 2.4, d = pair ? 2.2 + 1.7 * Math.sqrt(pair) : 0, side = i % 2 ? 1 : -1, face = p.face + pair * 1.1, at = this.spot(Math.cos(a) * d + Math.cos(face) * side * 1.25, Math.sin(a) * d + Math.sin(face) * side * 1.25), f = this.add("crane-dancing", at, R() * 6.283); const from = pair * (1.6 + 2 * R()) + 0.5 * (i % 2) + 0.6 * R(); this.one.push({ f, from, till: Math.min(this.long - 5, from + 9 + 12 * R()), next: R() * 4, way: at, mate: i % 2 ? i - 1 : Math.min(n - 1, i + 1) }); } }
  about() { return { x: this.p.x, z: this.p.z, r: 3.6 + 0.85 * Math.sqrt(this.all.length) }; }
  says() { const n = this.one.filter((o) => o.f.is === "bows").length; return this.b < 0 ? "" : n > 2 ? "And then all of them" : n ? "Two bow, and leap" : "It dies down again"; }
  step() { const { b: t, R } = this; for (const o of this.one) { const f = o.f, m = this.one[o.mate].f; if (t > o.from && t < o.till && this.gone < 0) { const to = Math.atan2(m.x - f.x, m.z - f.z); f.wish.v = 0; f.wish.yaw = f.yaw + near(f.yaw, to); f.is = Math.abs(near(f.yaw, to)) < 0.5 || f.up > 0 ? "bows" : "looks"; continue; } if (this.t > o.next) { const k = R(); o.next = this.t + 2 + 4 * R(); f.is = f.up > 0 ? "looks" : k < 0.5 ? "pecks" : "looks"; } f.wish.v = 0; } }
}
/** Herons and egrets at the water: each stands, takes a slow step or two, stands again, and strikes. */
class Strike extends Birds {
  long = 30; private one: { f: Fowl; next: number; home: P2 }[] = [];
  constructor(p: Planned, g: Place) { super(p, g); const R = this.R; for (const [k, n] of p.cast) for (let i = 0; i < n && FOWL[k]; i++) { const a = R() * 6.283, d = i ? 2.5 + 3.5 * R() : 0, at = this.spot(Math.cos(a) * d, Math.sin(a) * d); this.one.push({ f: this.add(k, at, R() * 6.283), next: R() * 3, home: at }); } }
  about() { const n = this.all.length; return { x: this.all.reduce((s, f) => s + f.x, 0) / n, z: this.all.reduce((s, f) => s + f.z, 0) / n, r: n > 1 ? 4 : 2.6 }; }
  says() { return this.b < 0 ? "" : "It waits, and strikes"; }
  step() { const R = this.R; for (const o of this.one) { const f = o.f; if (this.t > o.next) { const was = f.is; f.is = was === "goes" ? (R() < 0.75 ? "pecks" : "looks") : "goes"; o.next = this.t + (f.is === "goes" ? 1.6 + 2 * R() : f.is === "pecks" ? 5.5 * Math.sqrt(f.size) * 1.02 : 2); if (f.is === "goes") { const far = Math.hypot(f.x - o.home[0], f.z - o.home[1]) > 3; f.wish.yaw = far ? f.yaw + near(f.yaw, Math.atan2(o.home[0] - f.x, o.home[1] - f.z)) : f.yaw + (R() - 0.5) * 1.6; } } f.wish.v = f.is === "goes" ? 0.32 : 0; } }
}
const open = (r: number) => (p: Planned, g: Place) => { let bad = 0; const h0 = g.height(p.x, p.z); for (let i = 0; i < 10; i++) { const a = i * 2.4, d = r * Math.sqrt((i + 0.5) / 10), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (!g.free(x, z, 0.6) || Math.abs(g.height(x, z) - h0) > 0.3 * d + 0.4) bad++; } return clamp(1 - bad / 4); };
const dance = (name: string): Scene & { clips: true } => ({ name, size: "middle", clips: true, cast: [[["peacock", 2, 6]]], room: 8, from: -Math.PI / 2, long: [32, 48], best: 7, needs: open(6), make: (p, g, now) => { const s = new Dance(p, g); s.live(now); return s; } });
/** Best where the water is so shallow that they stand in it; on the bank, if there is none. */
const shallow = (most: number, wide: number) => (p: Planned, g: Place) => { if (g.deep(p.x, p.z) > most) return 0; let wet = 0, bad = 0; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = wide * Math.sqrt(i / 8), d = g.deep(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r); if (d > 0.04 && d < most) wet++; if (d > most + 0.25) bad++; } return clamp(0.25 + (0.75 * wet) / 7 - bad * 0.08, 0.05, 1); };
export const birds: Record<string, Scene> = { "dance in the rain": dance("dance in the rain"), dance: { ...dance("dance"), cast: [[["peacock", 2, 6]], [["crane", 2, 9]]], room: 9, make: (p, g, now) => { const s = p.cast[0][0].startsWith("crane") ? new Cranes(p, g) : new Dance(p, g); s.live(now); return s; } } as Scene,
  strike: { name: "strike", size: "small", clips: true, cast: [[["heron", 1, 3]], [["egret", 1, 5]]], room: 6, long: [26, 32], best: 6, needs: shallow(0.45, 4), make: (p, g, now) => { const s = new Strike(p, g); s.live(now); return s; } } as Scene, "in step": { name: "in step", size: "middle", clips: true, cast: [[["flamingo", 9, 26]]], room: 12, long: [34, 50], best: 8, needs: shallow(0.5, 9), make: (p, g, now) => { const s = new March(p, g); s.live(now); return s; } } as Scene & { clips: true } };
