// Birds of prey, in the air and down on the ground: vultures that circle over something dead, come down in a spiral one after another, and quarrel over it; an eagle that stoops at a hare, which dashes this way and that; two eagles that lock claws high up and tumble, turning about each other, and let go just above the ground.
// They fly by what a bird of their size can do: how sharp they turn goes by how fast they fly, and they lay themselves over for it. In the air and on the ground each is another body of the artist's (`vulture-flying`, `vulture`); the two are the same picture where one takes the other's place.
import { CLIP, type Moment } from "../../herd";
import { clamp, lerp } from "../../motion/steer/gaits";
import { BUILDS, SIZE } from "../builds";
import { Body, TICK } from "../body";
import type { Actor, Place, Planned, Scene } from "../kinds";
import { type P2, Scene0, near, sm } from "../pack";
const G = 9.81, BIRD: Record<string, { size: number; soar: number; walk: [number, number] }> = { vulture: { size: 1.75, soar: 10, walk: [0.42, 0.85] }, eagle: { size: 1.75, soar: 11, walk: [0.36, 0.9] } };
interface Was { t: number; x: number; y: number; z: number; yaw: number; tip: number; lean: number; v: number; up: boolean; clip: number; u: number; from: number; fu: number; w: number }
type Does = "circles" | "comes down" | "lands" | "stands" | "tears" | "hops" | "gets up" | "stoops" | "meets" | "peels" | "climbs" | "tumbles";
/** One bird, and its two bodies. */
class Wings {
  x = 0; y = 0; z = 0; yaw = 0; tip = 0; lean = 0; v = 0; t = 0; does: Does = "circles"; since = 0; /** What it circles round, how wide, how high, which way. */ round = { x: 0, z: 0, r: 18, h: 26, way: 1 as 1 | -1 }; /** Where it is to come down, or whom it is after. */ to = { x: 0, y: 0, z: 0 }; k = 0; next = 0;
  /** What it has caught, and comes down upon. */ prey?: Body; private clip: number = CLIP.graze; private u = 0; private from: number = CLIP.graze; private fu = 0; private w = 0; private kept: Was[] = []; readonly end = { x: 0, z: 0 }; readonly how; readonly size: number; up = true; private vy = 0;
  constructor(readonly kind: string, size: number, readonly high: (x: number, z: number) => number, readonly seed: number) { this.how = BIRD[kind]; this.size = this.how.size * size; }
  set(x: number, y: number, z: number, yaw: number) { (this.x = x), (this.y = y), (this.z = z), (this.yaw = yaw); this.v = this.how.soar; this.end.x = x; this.end.z = z; this.kept = []; for (let i = 5; i > 0; i--) this.keep(-i * TICK); }
  is(d: Does) { if (this.does !== d) (this.does = d), (this.since = this.t); }
  private go(clip: number, u: number) { if (clip !== this.clip) (this.from = this.clip), (this.fu = this.u), (this.w = 1), (this.clip = clip), (this.u = u); }
  /** Flies on at that pace, toward that way and slope, as sharp as it can. */
  private fly(yaw: number, slope: number, v: number, sharp = 1.1) { const dt = TICK; this.v += clamp(v - this.v, -6 * dt, 9 * dt); const most = (Math.tan(sharp) * G) / Math.max(5, this.v), w = clamp(2.6 * near(this.yaw, yaw), -most, most), lean = Math.atan((w * this.v) / G); this.lean += (lean - this.lean) * (1 - Math.exp(-dt * 4)); this.yaw += ((G * Math.tan(this.lean)) / Math.max(5, this.v)) * dt; this.tip += (slope - this.tip) * (1 - Math.exp(-dt * 3.2)); const c = Math.cos(this.tip); (this.x += Math.sin(this.yaw) * this.v * c * dt), (this.z += Math.cos(this.yaw) * this.v * c * dt), (this.y += Math.sin(this.tip) * this.v * dt); }
  step() {
    const dt = TICK, s = Math.sqrt(this.size), g = this.high(this.x, this.z); this.t += dt; this.w = Math.max(0, this.w - dt / 0.4); const u = this.t - this.since;
    if (this.does === "circles" || this.does === "climbs") {
      const o = this.round, dx = this.x - o.x, dz = this.z - o.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz), want = a + o.way * (Math.PI / 2 + clamp((d - o.r) * 0.07, -0.9, 0.9)), up = o.h + this.high(o.x, o.z) - this.y; this.fly(want, clamp(up * 0.06, -0.35, 0.3), this.does === "climbs" ? 8.5 : this.how.soar);
      if (up > 3) { this.go(CLIP.walk, 0); this.u += dt / (0.5 * s); } else { this.go(CLIP.graze, 0); this.u += dt / (3 * s); }
    } else if (this.does === "comes down") { // in a spiral that grows narrower over the place, wings held, then straight in against where it will stand
      const o = this.to, dx = this.x - o.x, dz = this.z - o.z, d = Math.hypot(dx, dz), h = this.y - o.y, r = clamp(4 + h * 0.62, 5, this.round.r), last = h < 4.6, a = Math.atan2(dx, dz), want = last ? Math.atan2(-dx, -dz) : a + this.round.way * (Math.PI / 2 + clamp((d - r) * 0.16, -1, 1)); this.fly(want, last ? -Math.atan2(h - 1.1, Math.max(2, d - 2)) : -clamp(0.16 + h * 0.012, 0, 0.42), last ? 6.4 : 9.2, 1.0); this.go(CLIP.run, 0); this.u += dt / (3 * s);
      if (last && (h < 1.7 || d < 3.4)) this.is("lands");
    } else if (this.does === "lands") { // it rears, brakes with two beats, and is down
      const T = 2.1 * s, q = clamp(u / T); this.go(CLIP.raise, 0); this.u = q; const slow = 1 - sm(0, 0.62, q); if (this.prey) { const m = this.prey.mid, dx = m.x - this.x, dz = m.z - this.z, d = Math.hypot(dx, dz); this.yaw += clamp(near(this.yaw, Math.atan2(dx, dz)), -5, 5) * dt * 3 * Math.min(1, d); this.v += (clamp((d - 0.3 * this.size) * 3.2, 0, 14) - this.v) * (1 - Math.exp(-dt * 7)); } else this.v = Math.max(0, this.v * (1 - dt * 1.7) * (q > 0.62 ? 0.9 : 1)); if (!this.prey) this.yaw += clamp(near(this.yaw, Math.atan2(this.to.x - this.x, this.to.z - this.z)), -0.6, 0.6) * dt * slow; (this.x += Math.sin(this.yaw) * this.v * dt), (this.z += Math.cos(this.yaw) * this.v * dt); this.vy += (-(this.y - g) * 2.4 - this.vy) * (1 - Math.exp(-dt * 5)); this.y = Math.max(g, this.y + this.vy * dt); if (q > 0.72) this.y += (g - this.y) * 0.12; this.tip *= 0.94; this.lean *= 0.92; if (q >= 1) { this.y = g; this.v = 0; this.vy = 0; this.up = false; this.clip = this.from = CLIP.raise; this.u = this.fu = 1; this.w = 0; this.is("stands"); }
    } else if (this.does === "gets up") { this.up = true; const T = 1.5 * s, q = clamp(u / T); this.go(CLIP.raise, 1); this.u = 1 - q; this.v = lerp(0.5, 6.5, q); this.tip = 0.35 * sm(0.1, 0.8, q); (this.x += Math.sin(this.yaw) * this.v * dt), (this.z += Math.cos(this.yaw) * this.v * dt), (this.y = Math.max(g, this.y) + 2.4 * sm(0.15, 0.7, q) * dt); if (q >= 1) this.is("climbs"); }
    else if (this.does === "stoops") { // wings drawn in to a glide, down at what runs there, and up again just over the ground
      const o = this.to, dx = o.x - this.x, dz = o.z - this.z, d = Math.hypot(dx, dz), h = this.y - o.y; this.fly(Math.atan2(dx, dz), -clamp(Math.atan2(h, Math.max(0.5, d)), -0.2, 1.05), clamp(11 + 0.55 * (this.round.h - h), 11, 24), 1.2); this.go(CLIP.run, 0); this.u += dt / (3 * s); this.y = Math.max(this.y, g + 0.45); }
    else if (this.does === "meets") { const o = this.to, dx = o.x - this.x, dz = o.z - this.z, h = o.y - this.y; this.fly(Math.atan2(dx, dz), clamp(Math.atan2(h, Math.max(1, Math.hypot(dx, dz))), -0.5, 0.5), 9.5, 1.15); this.go(CLIP.walk, 0); this.u += dt / (0.46 * s); }
    else if (this.does === "peels") { /* (they let go, and swing off to one side) */ this.go(CLIP.walk, 0); this.u += dt / (0.5 * s); const q = clamp(u / 0.75), w = 3.1 * sm(0, 0.25, q) * (1 - sm(0.7, 1, q)); this.yaw += w * dt; this.v += (8 - this.v) * (1 - Math.exp(-dt * 4)); this.tip += (0.05 - this.tip) * (1 - Math.exp(-dt * 6)); this.lean += (0.7 - this.lean) * (1 - Math.exp(-dt * 6)); (this.x += Math.sin(this.yaw) * this.v * q * dt), (this.z += Math.cos(this.yaw) * this.v * q * dt), (this.y -= 6.5 * (1 - q) * dt); if (q >= 1) this.is("climbs"); }
    else if (this.does === "tumbles") { this.go(CLIP.raise, 0.35); this.u += (0.35 - this.u) * 0.1; }
    else if (this.does === "tears") { this.go(CLIP.graze, 0); this.u += dt / (2.3 * s); this.y = g; this.tip = this.lean = 0; }
    else if (this.does === "hops") { const dx = this.to.x - this.x, dz = this.to.z - this.z, d = Math.hypot(dx, dz), v = clamp(d * 1.4, 0, 1.5), hop = Math.abs(Math.sin(u * 5.2)); this.yaw += clamp(near(this.yaw, Math.atan2(dx, dz)), -3.5 * dt, 3.5 * dt); (this.x += Math.sin(this.yaw) * v * hop * 1.5 * dt), (this.z += Math.cos(this.yaw) * v * hop * 1.5 * dt); this.y = g + 0.16 * this.size * 0.5 * hop * Math.min(1, v); this.go(CLIP.walk, 0); this.u += (v * dt) / (this.how.walk[0] * this.size); if (d < 0.25) this.is("stands"); }
    else { this.go(CLIP.raise, this.clip === CLIP.graze ? 0 : 1); this.u = Math.min(1, this.u + dt / 0.9); this.y = g; this.tip = this.lean = 0; }
    this.end.x = this.x; this.end.z = this.z; this.keep(this.t);
  }
  private keep(t: number) { this.kept.push({ t, x: this.x, y: this.y, z: this.z, yaw: this.yaw, tip: this.tip, lean: this.lean, v: this.v, up: this.up, clip: this.clip, u: this.u, from: this.from, fu: this.fu, w: this.w * this.w * (3 - 2 * this.w) }); if (this.kept.length > 90) this.kept.shift(); }
  /** Its body for the air, or the one for the ground: who is not needed just now lies far under the land. `now`: the moment drawn. */
  at(t: number, now: number, air: boolean): Moment {
    const K = this.kept, at = (q: number) => { const f = clamp((q - K[0].t) / TICK, 0, K.length - 1.001), i = Math.floor(f); return [K[i], K[i + 1], f - i] as const; }, mine = at(now)[0].up === air; let [a, b, k] = at(t); if (a.up !== b.up) k = 0; const l = (x: number, y: number) => x + (y - x) * k, q = a.clip === b.clip ? a : b, yaw = l(a.yaw, b.yaw), other = a.up !== air;
    return { x: l(a.x, b.x), z: l(a.z, b.z), y: mine ? l(a.y, b.y) : -400 + this.high(a.x, a.z), dx: Math.sin(yaw), dz: Math.cos(yaw), v: l(a.v, b.v), clip: other ? CLIP.raise : q.clip, u: other ? 1 : a.clip === b.clip ? l(a.u, b.u) : b.u, tip: l(a.tip, b.tip), lean: l(a.lean, b.lean), ...(!other && q.w > 0.002 ? { to: [q.from, q.fu, l(a.w, b.w)] as [number, number, number] } : {}) };
  }
}
abstract class Sky extends Scene0 {
  birds: Wings[] = []; private since?: number;
  protected bird(kind: string, x: number, h: number, z: number, yaw: number): Wings { const R = this.R, w = new Wings(kind, 0.94 + 0.12 * R(), (a, b) => this.g.height(a, b), 1 + 99 * R()); w.set(x, this.g.height(x, z) + h, z, yaw); this.birds.push(w); for (const air of [true, false]) this.animals.push({ kind: air ? `${kind}-flying` : kind, size: w.size, at: (t) => { const q = t - (this.since ?? t); return w.at(q - 0.05, this.t - 0.05, air); }, end: w.end } satisfies Actor); return w; }
  live(now: number) { this.since ??= now; const was = this.t; super.live(now); this.since = now - this.t; void was; }
  protected flying() { for (const b of this.birds) b.step(); }
}
/** Something lies there (it was brought down before we came). */
const carcass = (s: Scene0 & { add0(kind: string, at: P2, yaw: number): Body }, kind: string) => { const b = s.add0(kind, s.spot(0, 0), s.p.face); b.go(0); b.fall(1); for (let i = 0; i < 200; i++) b.step(); b.start(); return b; };
class Vultures extends Sky {
  long = 44; private dead: Body; add0 = (k: string, at: P2, yaw: number) => this.add(k, BUILDS[k], SIZE[k] ?? 1.35, at, yaw);
  constructor(p: Planned, g: Place) {
    super(p, g); const R = this.R, n = Math.max(3, Math.min(8, p.cast.reduce((s, c) => s + (c[0] === "vulture" ? c[1] : 0), 0))); this.dead = carcass(this, "gazelle"); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + R(), r = 13 + 9 * R(), h = 9 + 10 * R(), [x, z] = [p.x + Math.sin(a) * r, p.z + Math.cos(a) * r], b = this.bird("vulture", x, h, z, a + Math.PI / 2); b.round = { x: p.x, z: p.z, r, h, way: 1 }; b.next = i * 2.6 + 1.5 * R(); b.k = i; }
    for (let i = 0; i < 240; i++) this.flying(); for (const b of this.birds) (b.t = 0), (b.since = 0), b.set(b.x, b.y - g.height(b.x, b.z) + g.height(b.x, b.z), b.z, b.yaw);
  }
  about() { const low = this.birds.filter((b) => b.y - this.g.height(b.x, b.z) < 9); const down = low.length > this.birds.length / 2; return { x: this.p.x, z: this.p.z, r: down ? 5 : 11, y: down ? 0 : 4 }; }
  says() { const d = this.birds.filter((b) => !b.up).length; return this.b < 0 ? "They circle: something died here" : d < 2 ? "Down in a spiral, one after another" : "They will not share it"; }
  step() {
    const t = this.b, R = this.R, m = this.dead.mid; this.dead.go(0); this.flying(); if (t < 0) return; this.birds.forEach((b, i) => {
      const a = this.dead.lie + (i / this.birds.length) * 6.283 + 0.4, out = 0.75 + 0.5 * Math.abs(Math.cos(a - this.dead.lie)) + 0.32 * b.size, place = { x: m.x + Math.sin(a) * out, z: m.z + Math.cos(a) * out }, late = t - b.next;
      if (this.gone && !b.up && b.does !== "gets up") { b.is("gets up"); return; }
      if (b.does === "circles" && late > 0 && !this.gone) { const far = 2.6 + 1.6 * R(), x = m.x + Math.sin(a) * far, z = m.z + Math.cos(a) * far; b.to = { x, z, y: this.g.height(x, z) }; b.is("comes down"); }
      if (b.up) return; const d = Math.hypot(place.x - b.x, place.z - b.z), u = b.t - b.since;
      if (b.does === "stands" && u > 0.7) { if (d > 0.4) { b.to = { ...place, y: 0 }; b.is("hops"); } else { b.yaw += clamp(near(b.yaw, a + Math.PI), -0.05, 0.05); if (Math.abs(near(b.yaw, a + Math.PI)) < 0.15) b.is("tears"); } }
      // one of them drives its neighbour off, which hops away and comes back
      else if (b.does === "tears" && u > 3.5 && R() < 0.0035) { const e = this.birds[(i + 1) % this.birds.length]; if (e.does === "tears") { e.to = { x: m.x + Math.sin(a + 6.283 / this.birds.length) * (out + 1.7), z: m.z + Math.cos(a + 6.283 / this.birds.length) * (out + 1.7), y: 0 }; e.is("hops"); this.puff(e.x, e.z, 0.25, 0.4); } }
    });
  }
}
class Eagle extends Sky {
  long = 26; private hares: Body[] = []; private him: Wings; private one?: Body; private hit = false; private missed = false; private wayTo = 0; private turn = 0; private readonly caught: boolean; add0 = (k: string, at: P2, yaw: number) => this.add(k, BUILDS[k], SIZE[k] ?? 1.35, at, yaw);
  constructor(p: Planned, g: Place) { super(p, g); const R = this.R, prey = p.cast.find((c) => !/eagle/.test(c[0])), n = Math.min(4, prey?.[1] ?? 2), k = prey?.[0] ?? "hare"; this.throws = "dust"; this.caught = p.ends === "caught"; for (let i = 0; i < n; i++) { const a = R() * 6.283, d = i ? 3 + 5 * R() : 0.5, b = this.add0(k, this.spot(Math.cos(a) * d, Math.sin(a) * d), R() * 6.283); b.is = "grazes"; b.four.able = { push: 9, brake: 10, lean: 1.6 }; b.four.eager = 1; this.hares.push(b); } const [x, z] = this.spot(-20, 9); this.him = this.bird("eagle", x, 13, z, p.face); this.him.round = { x: p.x, z: p.z, r: 17, h: 13, way: 1 }; for (let i = 0; i < 300; i++) this.flying(); this.him.t = 0; this.him.set(this.him.x, this.him.y - g.height(this.him.x, this.him.z), this.him.z, this.him.yaw);  }
  about() { const h = this.one ?? this.hares[0], b = this.him, far = Math.hypot(b.x - h.x, b.z - h.z), high = b.y - this.g.height(b.x, b.z); return { x: (h.x + b.x) / 2, z: (h.z + b.z) / 2, r: clamp(Math.max(far * 0.5, high * 0.62) + 2.5, 4, 17), y: high * 0.42 }; }
  says() { const d = this.him.does; return this.b < 0 ? "It hangs there, and looks" : d === "stoops" ? "It stoops" : this.hit ? "It has it" : this.missed ? "Missed, and up again" : "It hangs there, and looks"; }
  step() {
    const t = this.b, R = this.R, e = this.him; if (t > 1.5 && !this.one && e.does === "circles") { this.one = this.hares[Math.floor(R() * this.hares.length)]; e.is("stoops"); }
    const o = this.one; if (o && e.does === "stoops") { e.to = { x: o.x + Math.sin(o.yaw) * o.v * 0.25, z: o.z + Math.cos(o.yaw) * o.v * 0.25, y: this.g.height(o.x, o.z) + 0.2 }; const d = Math.hypot(e.x - o.x, e.z - o.z), h = e.y - e.to.y; if (d < 1.4 && h < 1.5) { if (this.caught) { this.hit = true; o.fall(1); e.prey = o; e.is("lands"); for (let i = 0; i < 6; i++) this.puff(o.x + R() - 0.5, o.z + R() - 0.5, 0.3, 0.7); } else { this.missed = true; e.is("climbs"); this.puff(o.x, o.z, 0.35, 0.7); } } else if (e.t - e.since > 6) { this.missed = true; e.is("climbs"); } }
    if (this.hit && !e.up && e.does === "stands" && e.t - e.since > 0.6) { const m = o?.mid; if (m && Math.hypot(e.x - m.x, e.z - m.z) > 0.8 * e.size) { e.to = { x: m.x, z: m.z, y: 0 }; e.is("hops"); } else e.is("tears"); }
    const down = e.does === "stoops" ? Math.hypot(e.x - (o?.x ?? 0), e.z - (o?.z ?? 0), e.y - this.g.height(e.x, e.z)) : 99, fear = down < 21;
    this.hares.forEach((b, i) => { if (b.down) return; const near1 = fear || (this.missed && e.t - e.since < 2.5) || (this.hit && e.t - e.since < 4 && !o?.down); if (near1) { b.is = "goes"; b.eyes = undefined; if (this.t > this.turn) { this.turn = this.t + 0.28 + 0.4 * R(); this.wayTo = b.yaw + (R() < 0.5 ? 1 : -1) * (0.8 + 0.8 * R()); if (b === o && b.v > 4 && R() < 0.4) b.leap(1.6, 0.3); this.puff(b.x, b.z, 0.15, 0.5); } const away = Math.atan2(b.x - e.x, b.z - e.z), home = Math.hypot(b.x - this.p.x, b.z - this.p.z) > 17 ? Math.atan2(this.p.x - b.x, this.p.z - b.z) : undefined; b.go(b.runs * 1.15, home ?? (b === o ? this.wayTo : away + 0.5 * Math.sin(i * 2 + this.t * 3))); } else { b.go(0); b.is = this.missed || this.hit ? "looks" : Math.sin(this.t * 0.5 + i * 2) > 0.6 ? "looks" : "grazes"; b.eyes = b.is === "looks" ? { x: e.x, z: e.z } : undefined; } });
    this.flying();
  }
}
class Claws extends Sky {
  long = 24; private lock = -1; private c = { x: 0, y: 0, z: 0, a: 0 }; private free = false;
  constructor(p: Planned, g: Place) { super(p, g); for (const i of [0, 1]) { const [x, z] = this.spot(i ? 15 : -15, 0), b = this.bird("eagle", x, 16, z, p.face + (i ? Math.PI / 2 : -Math.PI / 2)); b.round = { x: p.x, z: p.z, r: 15, h: 16, way: 1 }; } for (let i = 0; i < 200; i++) this.flying(); for (const b of this.birds) { b.t = 0; b.set(b.x, b.y, b.z, b.yaw); } }
  about() { const [a, b] = this.birds, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2; const y = (a.y + b.y) / 2 - this.g.height(x, z); return { x, z, r: this.lock >= 0 && !this.free ? 7 : clamp(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) * 0.6 + 3, 6, 18), y }; }
  says() { return this.b < 0 || this.lock < 0 ? "Two circle round each other" : this.free ? "And let go" : "Claws locked, and down"; }
  step() {
    const [a, b] = this.birds, t = this.b; if (t > 0 && this.lock < 0 && !this.free) { const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); for (const [q, o] of [[a, b], [b, a]] as const) { if (t > 2.5) { q.to = { x: o.x, y: o.y, z: o.z }; q.is("meets"); } } if (d < 2.4) { this.lock = t; this.c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, a: Math.atan2(a.x - b.x, a.z - b.z) }; a.is("tumbles"); b.is("tumbles"); } }
    this.flying();
    if (this.lock >= 0 && !this.free) { // round and round their claws, wings half open, falling
      const u = t - this.lock, c = this.c, g = this.g.height(c.x, c.z), spin = 5.2 * sm(0, 0.8, u), fall = 6.5 * sm(0, 1.1, u); c.a += spin * TICK; c.y -= fall * TICK; const r = lerp(1.2, -0.08, sm(0, 0.6, u)) * a.size; [a, b].forEach((q, i) => { const s = i ? -1 : 1, x = c.x + Math.sin(c.a) * r * s, z = c.z + Math.cos(c.a) * r * s, y = c.y + 0.22 * Math.sin(c.a * 0.5) * s, k = 0.1 + 0.9 * sm(0.15, 0.9, u); (q.x += (x - q.x) * k), (q.y += (y - q.y) * k), (q.z += (z - q.z) * k); q.yaw += near(q.yaw, c.a + (i ? 0 : Math.PI)) * k; q.tip += (0.95 - q.tip) * 0.08; q.lean += (0.25 * Math.sin(u * 3 + i) - q.lean) * 0.1; });
      if (c.y - g < 4.5 || u > 4.5) { this.free = true; [a, b].forEach((q, i) => { q.v = 2; q.round = { x: this.p.x + (i ? 14 : -14), z: this.p.z, r: 14, h: 16, way: 1 }; q.is("peels"); }); } }
  }
}
const wide = (p: Planned, g: Place) => (g.free(p.x, p.z, 4) ? 1 : 0), make = (C: new (p: Planned, g: Place) => Sky) => (p: Planned, g: Place, now: number) => { const s = new C(p, g); s.live(now); return s; };
export const wings: Record<string, Scene> = {
  vultures: { name: "vultures", size: "middle", clips: true, mixed: true, cast: [[["vulture", 3, 8]]], room: 9, near: 14, long: [40, 46], best: 12, needs: wide, make: make(Vultures) },
  "from the air": { name: "from the air", size: "middle", clips: true, mixed: true, cast: [[["eagle", 1, 1], ["hare", 1, 4]], [["eagle", 1, 1]]], room: 18, long: [24, 28], best: 4, needs: wide, make: make(Eagle) },
  "claws locked": { name: "claws locked", size: "middle", clips: true, mixed: true, cast: [[["eagle", 2, 2]]], room: 8, near: 18, long: [22, 26], best: 6, needs: () => 1, make: make(Claws) },
};
