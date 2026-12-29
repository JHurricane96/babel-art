// How a herd lives, as arithmetic alone: where each animal is at a moment, which way it goes, and what its body does. Nothing is a clip put after a clip: an animal has
// acts (it grazes, lifts its head, looks, walks on to the next grass, runs with the others), each begins as the one before ends, and its feet go by the ground it covers.
// Asked for any moment of the last half minute, it gives the same answer (what is drawn needs to know where things were just now). Metres of the world, x east, z north.
export const CLIP = { walk: 0, run: 1, graze: 2, raise: 3 } as const;
export interface Gaits {
  walk: { stride: number; seconds: number };
  run: { stride: number; seconds: number };
}
/** Where, which way (a unit), how fast; which clip and how far through it, and one it is going over into, with how much of that. */
export interface Moment {
  /** How high its feet are, if not on what is there (in the middle of a leap). */
  y?: number;
  x: number;
  z: number;
  dx: number;
  dz: number;
  v: number;
  clip: number;
  u: number;
  to?: [number, number, number];
  /** In the air: how far its nose is up, and how far it is laid over to its right (radians). */
  tip?: number;
  lean?: number;
  /** Somebody who hangs on a skeleton: where its bones are (motion/skin.ts); then `clip` and `u` say nothing. */
  bones?: Float32Array;
  /** And how their cloak lies (motion/cloth.ts): each point of its net, three numbers. */
  cloth?: Float32Array;
}
type Act = { t0: number; t1: number } & (
  | { is: "graze"; u0: number }
  | { is: "raise"; from: number; /** How long it takes, if nothing comes between (s). */ long: number; u0?: number }
  | { is: "look" }
  | { is: "lower" }
  | { is: "go"; way: Curve; v0: number; vm: number; up: number; down: number; held: number; pw: number; pr: number }
);
const sm = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const RAISE = 1.15,
  LOWER = 1.5,
  ROUND = 6;

/** A way to a place: round a circle until that lies ahead, then straight on. */
interface Curve {
  /** Where it begins, and which way it goes there (radians, from north toward east). */
  x: number;
  z: number;
  a: number;
  /** The circle, and how far round it (to the right +). */
  r: number;
  turn: number;
  long: number;
}
function curve(x: number, z: number, dx: number, dz: number, tx: number, tz: number, wide: number): Curve {
  const a = Math.atan2(dx, dz);
  for (let r = wide; ; r *= 0.75) {
    // (which side it lies on; the circle's middle on that side)
    const right = (tx - x) * dz - (tz - z) * dx >= 0 ? 1 : -1,
      cx = x + dz * r * right,
      cz = z - dx * r * right,
      far = Math.hypot(tx - cx, tz - cz);
    if (far < r * 1.02 && r > 0.05) continue;
    const straight = Math.sqrt(Math.max(0, far * far - r * r)),
      // (the way out of the circle that points at the place)
      w = Math.atan2(tx - cx, tz - cz) + right * (Math.atan2(straight, r) - Math.PI / 2);
    let turn = (w - a) * right;
    turn = ((turn % 6.283185307) + 6.283185307) % 6.283185307;
    if (turn > 6.28) turn = 0;
    return { x, z, a, r, turn: turn * right, long: Math.abs(turn) * r + straight };
  }
}
function place(c: Curve, s: number): [number, number, number, number] {
  const arc = Math.abs(c.turn) * c.r,
    side = c.turn < 0 ? -1 : 1,
    w = c.a + side * Math.min(s, arc) / c.r,
    cx = c.x + Math.cos(c.a) * c.r * side,
    cz = c.z - Math.sin(c.a) * c.r * side,
    on = Math.max(0, s - arc);
  return [cx - Math.cos(w) * c.r * side + Math.sin(w) * on, cz + Math.sin(w) * c.r * side + Math.cos(w) * on, Math.sin(w), Math.cos(w)];
}
/** Where it is after `s` metres, and which way it faces: a body swings into a turn and out of it, over about its own length. */
function along(c: Curve, s: number): [number, number, number, number] {
  s = Math.min(c.long, Math.max(0, s));
  const p = place(c, s),
    l = Math.min(1.2, c.r * 0.5);
  let dx = 0,
    dz = 0;
  for (const [k, w] of [[-1, 1], [-0.5, 2], [0, 2], [0.5, 2], [1, 1]]) {
    // (at its two ends there is no more of the way to look at: it goes on as it goes there)
    const q = place(c, Math.min(c.long, Math.max(0, s + k * l)));
    (dx += q[2] * w), (dz += q[3] * w);
  }
  const n = Math.hypot(dx, dz) || 1,
    // (it begins facing as it stood, and ends as the way does)
    e = Math.min(1, s / l, (c.long - s) / l + (c.long < 2 * l ? 1 : 0)),
    fx = p[2] + ((dx / n - p[2]) * Math.max(0, e)),
    fz = p[3] + ((dz / n - p[3]) * Math.max(0, e)),
    f = Math.hypot(fx, fz) || 1;
  return [p[0], p[1], fx / f, fz / f];
}
type Go = Extract<Act, { is: "go" }>;
/** How far it has gone `t` seconds into a walk or a run, and how fast it is there: it gathers speed, keeps it, and slows down, each without a jerk. */
function gone(a: Go, t: number): [number, number] {
  const ease = (x: number) => x ** 3 - x ** 4 / 2,
    e = Math.min(t, a.up) / a.up;
  let s = a.v0 * Math.min(t, a.up) + (a.vm - a.v0) * a.up * ease(e),
    v = a.v0 + (a.vm - a.v0) * e * e * (3 - 2 * e);
  if (t > a.up) s += a.vm * Math.min(t - a.up, a.held);
  if (t > a.up + a.held) {
    const f = Math.min(1, (t - a.up - a.held) / a.down);
    s += a.vm * a.down * (f - ease(f));
    v = a.vm * (1 - f * f * (3 - 2 * f));
  }
  return [s, v];
}

/** What a herd asks of the land. */
export interface Land {
  /** Whether an animal may stand there: dry, not steep, no tree. */
  free: (x: number, z: number) => boolean;
  /** Whether it may run over that place, though it may not stay there: the way (lane.ts). Not said: as `free`. */
  over?: (x: number, z: number) => boolean;
  /** Whether somebody may be there then whom it must not run into. */
  ours?: (x: number, z: number, t: number) => boolean;
}
/** Numbers that seem to come by chance, the same ones each time. */
const chance = (seed: number) => {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export class Animal {
  private acts: Act[] = [];
  /** Where it stands, or will when it is done with what it does; which way it faces there. */
  end: { x: number; z: number; dx: number; dz: number };
  R: () => number;
  constructor(
    seed: number,
    public size: number,
    private gaits: Gaits,
    x: number,
    z: number,
    face: number,
    now: number,
  ) {
    this.R = chance(seed);
    this.end = { x, z, dx: Math.sin(face), dz: Math.cos(face) };
    // (in the middle of a mouthful, each somewhere else in it)
    if (this.R() < 0.75) this.acts.push({ is: "graze", t0: now - 9, t1: now + 2 + 16 * this.R(), u0: this.R() });
    else this.acts.push({ is: "look", t0: now - 9, t1: now + 1 + 4 * this.R() });
  }
  get last() {
    return this.acts[this.acts.length - 1];
  }
  at(t: number): Moment {
    let i = this.acts.length - 1;
    while (i > 0 && this.acts[i].t0 > t) i--;
    const a = this.acts[i],
      k = t - a.t0;
    if (a.is === "go") {
      const [s, v] = gone(a, Math.max(0, k)),
        [x, z, dx, dz] = along(a.way, s),
        g = this.gaits,
        own = (g.walk.stride / g.walk.seconds) * this.size,
        w = a.pw + s / (g.walk.stride * this.size),
        r = a.pr + s / (g.run.stride * this.size),
        m = { x, z, dx, dz, v };
      if (v < own) {
        const on = sm(0, 0.7 * own, v);
        return on >= 1 ? { ...m, clip: CLIP.walk, u: w } : { ...m, clip: CLIP.raise, u: 1, to: [CLIP.walk, w, on] };
      }
      const on = sm(1.35 * own, 3.2 * own, v);
      return on <= 0 ? { ...m, clip: CLIP.walk, u: w } : on >= 1 ? { ...m, clip: CLIP.run, u: r } : { ...m, clip: CLIP.walk, u: w, to: [CLIP.run, r, on] };
    }
    const stood = this.stood(i),
      m = { ...stood, v: 0 };
    if (a.is === "graze") return { ...m, clip: CLIP.graze, u: a.u0 + k / ROUND };
    if (a.is === "look") return { ...m, clip: CLIP.raise, u: 1 };
    if (a.is === "lower") return { ...m, clip: CLIP.raise, u: 1 - sm(0, LOWER, k) };
    const up = a.from + (1 - a.from) * sm(0, a.long, k);
    // (out of whichever mouthful it was in, it lifts its head from there)
    if (a.u0 === undefined || k >= 0.5) return { ...m, clip: CLIP.raise, u: up };
    return { ...m, clip: CLIP.graze, u: a.u0 + k / ROUND, to: [CLIP.raise, up, sm(0, 0.5, k)] };
  }
  /** Where it stands in an act in which it does not go anywhere: where the last walk brought it. */
  private stood(i: number) {
    for (; i >= 0; i--) {
      const a = this.acts[i];
      if (a.is === "go") {
        const [x, z, dx, dz] = along(a.way, gone(a, a.t1 - a.t0)[0]);
        return { x, z, dx, dz };
      }
    }
    return this.first ?? this.end;
  }
  private first?: { x: number; z: number; dx: number; dz: number };
  private add(a: Act) {
    this.acts.push(a);
    // (what lies more than half a minute back nobody asks for: but the last walk tells where it stands)
    while (this.acts.length > 14) {
      const a0 = this.acts[0];
      if (a0.is === "go") {
        const [x, z, dx, dz] = along(a0.way, gone(a0, a0.t1 - a0.t0)[0]);
        this.first = { x, z, dx, dz };
      }
      this.acts.shift();
    }
  }
  /** Go to a place: at a walk, or `fast`. From when it is done with what it does, or from `from` (then it leaves that at once). */
  go(x: number, z: number, fast: boolean, from = this.last.t1) {
    // (what it was going to do, but has not begun, it does not do)
    while (this.acts.length > 1 && this.last.t0 >= from) this.acts.pop();
    const a = this.last;
    this.end = { ...this.stood(this.acts.length - 1) };
    // (nobody turns round at a gallop: a run is run to its end)
    if (a.is === "go" && a.vm > 3) from = Math.max(from, a.t1);
    let v0 = 0,
      pw = 0,
      pr = 0,
      p: { x: number; z: number; dx: number; dz: number } = this.end;
    if (from < a.t1) {
      const m = this.at(from);
      if (a.is === "go") (v0 = m.v), (p = m), (pw = m.clip === CLIP.walk ? m.u : (m.to?.[0] === CLIP.walk ? m.to[1] : 0)), (pr = m.clip === CLIP.run ? m.u : m.to?.[0] === CLIP.run ? m.to[1] : pw);
      a.t1 = from;
      if (a.is !== "go") this.first ??= { ...this.end };
      if (a.is === "graze") this.add({ is: "raise", t0: from, t1: from + 0.8, long: 0.8, from: 0, u0: m.u }), (from += 0.8);
      else if (a.is === "raise" || a.is === "lower") {
        // (its head is on the way up, or down: from there, up)
        const u = m.to ? m.to[1] : m.u,
          long = Math.max(0.35, 0.9 * (1 - u));
        this.add({ is: "raise", t0: from, t1: from + long, long, from: u }), (from += long);
      }
    } else if (a.is === "graze") this.add({ is: "raise", t0: from, t1: from + RAISE, long: RAISE, from: 0, u0: a.u0 + (a.t1 - a.t0) / ROUND }), (from += RAISE);
    this.first ??= { ...this.end };
    const g = this.gaits,
      way = curve(p.x, p.z, p.dx, p.dz, x, z, (fast ? 5.5 : 1.3) * this.size),
      own = fast ? (g.run.stride / g.run.seconds) * (0.92 + 0.16 * this.R()) : (g.walk.stride / g.walk.seconds) * (0.88 + 0.24 * this.R());
    let vm = own * this.size,
      up = fast ? 2.1 : 1.1,
      down = fast ? 2.8 : 1.3;
    // (too short a way to get up to that)
    const need = ((v0 + vm) / 2) * up + (vm / 2) * down;
    if (need > way.long) vm = Math.max(0.3, (way.long - (v0 / 2) * up) / ((up + down) / 2));
    const held = Math.max(0, (way.long - ((v0 + vm) / 2) * up - (vm / 2) * down) / vm);
    this.add({ is: "go", t0: from, t1: from + up + held + down, way, v0, vm, up, down, held, pw, pr });
    const [ex, ez, ax, az] = along(way, gone(this.last as Go, up + held + down)[0]);
    this.end = { x: ex, z: ez, dx: ax, dz: az };
  }
  /** What it means to do, to go back to if that will not do. */
  kept() {
    return { acts: this.acts.map((a) => ({ ...a })), end: { ...this.end }, first: this.first && { ...this.first } };
  }
  back(o: ReturnType<Animal["kept"]>) {
    (this.acts = o.acts), (this.end = o.end), (this.first = o.first);
  }
  /** Come running from far off, already at full speed. */
  arrive(x: number, z: number, now: number) {
    const vm = (this.gaits.run.stride / this.gaits.run.seconds) * this.size * (0.94 + 0.12 * this.R()),
      way = curve(this.end.x, this.end.z, this.end.dx, this.end.dz, x, z, 6 * this.size),
      down = 3,
      held = Math.max(0, (way.long - (vm / 2) * down) / vm - 0.01);
    this.first = { ...this.end };
    this.acts = [{ is: "go", t0: now, t1: now + 0.01 + held + down, way, v0: vm, vm, up: 0.01, down, held, pw: 0, pr: this.R() }];
    const [ex, ez, ax, az] = along(way, gone(this.last as Go, 0.01 + held + down)[0]);
    this.end = { x: ex, z: ez, dx: ax, dz: az };
  }
  /** What next, when it is done: \`spot\` finds it the next grass. */
  live(now: number, spot: (a: Animal) => [number, number] | undefined, clear: (a: Animal) => boolean) {
    while (this.last.t1 < now + 0.5) {
      const a = this.last,
        R = this.R;
      if (a.is === "graze") this.add({ is: "raise", t0: a.t1, t1: a.t1 + RAISE, long: RAISE, from: 0, u0: a.u0 + (a.t1 - a.t0) / ROUND });
      else if (a.is === "raise") this.add({ is: "look", t0: a.t1, t1: a.t1 + 0.6 + 4.5 * R() ** 2 });
      else if (a.is === "go") this.add({ is: "look", t0: a.t1, t1: a.t1 + 0.3 + (a.vm > 3 ? 4 : 1.2) * R() });
      else if (a.is === "lower") this.add({ is: "graze", t0: a.t1, t1: a.t1 + 7 + 20 * R(), u0: 0 });
      else {
        const p = this.acts[this.acts.length - 2]?.is !== "go" && R() < 0.72 ? spot(this) : undefined;
        if (p) {
          const was = this.kept();
          this.go(p[0], p[1], false);
          // (not where another is going to be)
          if (!clear(this)) this.back(was), this.add({ is: "lower", t0: a.t1, t1: a.t1 + LOWER });
        } else this.add({ is: "lower", t0: a.t1, t1: a.t1 + LOWER });
      }
    }
  }
}
export class Herd {
  animals: Animal[] = [];
  private R: () => number;
  /** Where the herd as a whole is at home, and which way it drifts as it grazes. */
  home: { x: number; z: number };
  private drift: number;
  /** When it next gets up and goes, all of it. */
  private restless: number;
  constructor(
    seed: number,
    n: number,
    gaits: Gaits,
    size: number,
    x: number,
    z: number,
    private land: Land,
    now: number,
    /** How close they stand (m). */
    private apart = 3.2,
  ) {
    const R = (this.R = chance(seed));
    this.home = { x, z };
    this.drift = R() * 6.2832;
    this.restless = now + 25 + 50 * R();
    const wide = apart * Math.sqrt(n) * 0.95;
    for (let k = 0; k < n * 40 && this.animals.length < n; k++) {
      // (a loose oval along the way it drifts, thicker in the middle)
      const a = R() * 6.2832,
        r = Math.sqrt(R()) * wide * (0.6 + 0.4 * R()),
        u = Math.cos(a) * r * 1.35,
        v = Math.sin(a) * r * 0.75,
        px = x + Math.sin(this.drift) * u + Math.cos(this.drift) * v,
        pz = z + Math.cos(this.drift) * u - Math.sin(this.drift) * v;
      if (!land.free(px, pz) || this.animals.some((b) => Math.hypot(b.end.x - px, b.end.z - pz) < apart * 0.72)) continue;
      const young = n > 5 && this.animals.length % 8 === 5;
      this.animals.push(new Animal(seed * 131 + this.animals.length, size * (young ? 0.62 : 0.92 + 0.14 * R()), gaits, px, pz, this.drift + 2.2 * (R() - 0.5), now));
    }
  }
  /** How far from its home the furthest of them is. */
  get wide() {
    return this.animals.reduce((m, a) => Math.max(m, Math.hypot(a.end.x - this.home.x, a.end.z - this.home.z)), 0);
  }
  /** Whether an animal can go straight from one place to another: every four metres of it, so that no stream is leapt over unseen. */
  private open(x0: number, z0: number, x1: number, z1: number, free = this.land.free) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 4));
    for (let i = 1; i <= n; i++) if (!free(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n)) return false;
    return true;
  }
  /** The next grass for one of them: a few steps on, not where another stands or goes, and not away from the rest. */
  private spot = (a: Animal): [number, number] | undefined => {
    const face = Math.atan2(a.end.dx, a.end.dz);
    let best: [number, number] | undefined,
      most = -1e9;
    for (let k = 0; k < 7; k++) {
      const w = face + (a.R() - 0.5) * 2.1,
        d = (2.5 + 6.5 * a.R()) * Math.max(0.8, a.size),
        x = a.end.x + Math.sin(w) * d,
        z = a.end.z + Math.cos(w) * d;
      if (!this.open(a.end.x, a.end.z, x, z)) continue;
      let room = 9;
      for (const b of this.animals) {
        if (b === a) continue;
        // (how near its way comes to where the other stands)
        const t = Math.min(1, Math.max(0, ((b.end.x - a.end.x) * (x - a.end.x) + (b.end.z - a.end.z) * (z - a.end.z)) / (d * d)));
        room = Math.min(room, Math.hypot(a.end.x + (x - a.end.x) * t - b.end.x, a.end.z + (z - a.end.z) * t - b.end.z));
      }
      if (room < this.apart * 0.6) continue;
      const worth = Math.min(room, this.apart * 1.4) - 0.16 * Math.hypot(x - this.home.x, z - this.home.z) + 0.5 * Math.cos(w - this.drift);
      if (worth > most) (most = worth), (best = [x, z]);
    }
    return best;
  };
  /** Whether all of the way it is to go is fit to walk on: it leaves as it stands and swings round, which takes it far to the side of the straight line. */
  private dry(a: Animal) {
    const { last } = a;
    if (last.is !== "go") return true;
    const free = last.vm > 3 ? this.land.over ?? this.land.free : this.land.free;
    for (let s = 2.5; s < last.way.long + 2.9; s += 3) {
      const [x, z] = along(last.way, s);
      if (!free(x, z)) return false;
    }
    return this.land.free(a.end.x, a.end.z);
  }
  /** How near others may come to one while it goes (m, middle to middle). */
  private clear = (a: Animal, among = this.animals, from = a.last.t0, room = 0.5) => {
    if (!this.dry(a)) return false;
    for (let t = from; t < a.last.t1 + 1; t += 0.2) {
      const p = a.at(t);
      if (this.land.ours?.(p.x, p.z, t)) return false;
      for (const b of among) {
        if (b === a) continue;
        const q = b.at(t);
        if (Math.hypot(p.x - q.x, p.z - q.z) < this.apart * room) return false;
      }
    }
    return true;
  };
  live(now: number) {
    // (called away: one of them a time decides how; and a few ways a step, for each is gone through among all the others: fourteen of them at once were a step of ten milliseconds)
    if (this.called && !this.called.now && !this.called.left.length) this.called = undefined;
    if (this.called) this.away(this.called, now);
    // (what next: it is asked half a second before it is due, and only one is told in a step, unless it is due)
    let told = false;
    for (const a of this.animals) {
      if (a.last.t1 >= now + 0.5 || (told && a.last.t1 > now + 0.2) || a === this.called?.now?.a || this.called?.left.includes(a)) continue;
      (told = true), a.live(now, this.spot, this.clear);
    }
    // (it drifts as it grazes, a few metres a minute)
    if (now > this.restless) {
      this.restless = now + 35 + 60 * this.R();
      const w = this.drift + (this.R() - 0.5) * 1.6,
        d = 9 + 10 * this.R(),
        x = this.home.x + Math.sin(w) * d,
        z = this.home.z + Math.cos(w) * d;
      if (this.land.free(x, z)) (this.home = { x, z }), (this.drift = w);
    }
  }
  private called?: { dx: number; dz: number; at: number; front: number; left: Animal[]; gone: Animal[]; /** Who decides just now, what it did before, and how many ways it has tried. */ now?: { a: Animal; was: ReturnType<Animal["kept"]>; back: number; k: number } };
  /** All of them off, by so much, those in front first: each keeps about its place among the others. False if the land does not allow it, or they are off already. */
  run(dx: number, dz: number, now: number) {
    if (this.called) return false;
    const l = Math.hypot(dx, dz) || 1,
      ahead = (a: Animal) => (a.end.x * dx + a.end.z * dz) / l;
    let not = 0;
    for (const a of this.animals) if (!(this.land.free(a.end.x + dx, a.end.z + dz) && this.open(a.end.x, a.end.z, a.end.x + dx, a.end.z + dz, this.land.over)) && ++not > this.animals.length * 0.4) return false;
    const left = [...this.animals].sort((a, b) => ahead(b) - ahead(a));
    this.called = { dx, dz, at: now + 0.7 + left.length / 30, front: ahead(left[0]), left, gone: [] };
    this.home = { x: this.home.x + dx, z: this.home.z + dz };
    this.drift = Math.atan2(dx, dz);
    return true;
  }
  private away(called: NonNullable<Herd["called"]>, now: number) {
    const { dx, dz, at, front, gone, left } = called,
      l = Math.hypot(dx, dz) || 1;
    if (!called.now) {
      const a = left.shift()!;
      called.now = { a, was: a.kept(), back: front - (a.end.x * dx + a.end.z * dz) / l, k: 0 };
    }
    const c = called.now,
      { a, was, back } = c,
      stay = [...gone, ...left];
    // (a little later, or a little to the side, until its way is clear of all of them)
    for (let n = 0; n < 3 && c.k < 14; n++, c.k++) {
      const { k } = c,
        side = (k % 2 ? 1 : -1) * Math.ceil((k % 5) / 2) * this.apart * 0.8,
        x = was.end.x + dx + (dz / l) * side,
        z = was.end.z + dz - (dx / l) * side,
        from = Math.max(now + 0.05, at + Math.min(3, back * 0.1) + 0.5 * a.R() + Math.floor(k / 5) * 1.1);
      if (!this.open(was.end.x, was.end.z, x, z, this.land.over) || !this.land.free(x, z)) continue;
      a.go(x, z, l > 25, from);
      if (this.clear(a, stay, from, 0.45)) return gone.push(a), void (called.now = undefined);
      a.back(was);
      was.acts = was.acts.map((q) => ({ ...q }));
      was.end = { ...was.end };
    }
    // (it stays, then, and comes after them by and by, grazing)
    if (c.k >= 14) gone.push(a), (called.now = undefined);
  }
  /** It comes running to where it is at home, from `dx`, `dz` metres off. */
  arrive(dx: number, dz: number, now: number) {
    const l = Math.hypot(dx, dz) || 1,
      here: Animal[] = [];
    for (const a of this.animals) {
      const { x, z } = a.end;
      for (let k = 0; k < 8; k++) {
        const far = 1 + (6 * a.R() - 2 + k * 2) / l;
        a.end = { x: x - dx * far, z: z - dz * far, dx: dx / l, dz: dz / l };
        a.arrive(x, z, now);
        if (this.clear(a, here, now, 0.45)) break;
      }
      here.push(a);
    }
  }
}
