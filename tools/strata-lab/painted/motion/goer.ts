// Which recordings somebody goes by, step after step, along a way and at a wished pace (body.ts plays them).
import { type Clip, DT, doing, near, rows } from "./people";
import type { Walker } from "./body";
import { BODY, type Gap, type V3 } from "./stride";
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), rnd = (a: number, b: number) => { const s = Math.sin(a * 91.3 + b * 47.77) * 43758.5453; return s - Math.floor(s); };
const by = (r: [V3, V3, V3], v: V3): V3 => [r[0][0] * v[0] + r[1][0] * v[1] + r[2][0] * v[2], r[0][1] * v[0] + r[1][1] * v[1] + r[2][1] * v[2], r[0][2] * v[0] + r[1][2] * v[1] + r[2][2] * v[2]], add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** A leap in a recording: the footfall it goes off from and the one it comes down with; how far (m); whether both feet come down together; whether it begins from standing. */
interface Leap { k: number; l: number; far: number; both: boolean; stood: boolean }
/** A footfall of a recording, from which one can go on: by itself, or by another that is like it (`near`: which, whether right is left there, and how unlike it is). */
interface Knot { c: Clip; i: number; step?: { f0: number; f1: number; far: number; own: number; turn: number }; near: Like[]; /** Those that lead up to a leap. */ leaps: Like[] }
interface Like { k: number; swap: boolean; cost: number }
/** All recordings, with what is asked of them again and again. */
export class People {
  leaps = new Map<Clip, Leap>(); idles: Clip[]; knots: Knot[] = []; private first = new Map<Clip, number>(); private d = doing();
  constructor(readonly clips: Clip[]) {
    this.idles = clips.filter((c) => c.what === "idle" && c.name !== "120_20");
    for (const c of clips) if (c.what === "leap" || c.what === "jump") { let best: Leap | undefined, air = 0; const T = c.touches; for (let l = 1; l < T.length; l++) { const before = T.slice(0, l).filter((q) => q.on < T[l].on - 6), k = before.length - 1; if (k < 0) continue; const off = Math.max(...before.map((q) => q.off)), a = T[l].on - off, two = c.what === "jump" && k > 0; if (a > air + 5) (air = a), (best = { k, l, far: Math.hypot(T[l].x - (two ? (T[k].x + T[k - 1].x) / 2 : T[k].x), T[l].z - (two ? (T[k].z + T[k - 1].z) / 2 : T[k].z)), both: !!T[l + 1] && T[l + 1].on - T[l].on < 7 && T[l + 1].foot !== T[l].foot, stood: two }); } if (best) this.leaps.set(c, best); }
    for (const c of clips) if (/go|start|stop|leap/.test(c.what)) {
      this.first.set(c, this.knots.length); const o = this.leaps.get(c), T = c.touches;
      T.forEach((a, i) => { const b = T[i + 1], ok = b && a.foot !== b.foot && b.on - a.on >= 6 && b.on <= c.stands && b.on < c.n - 2 && (a.on > 0 || c.what === "go" || (c.what === "leap" && b.on >= 9)) && a.on >= c.sets - 1 && !(o && i === o.k), far = ok ? c.far(a.on, b.on) : 0, own = ok ? far / ((b.on - a.on) * DT) : 0; this.knots.push({ c, i, near: [], leaps: [], step: ok && own > 0.4 ? { f0: a.on, f1: b.on, far, own, turn: Math.abs(c.turns(a.on, b.on, false)) } : undefined }); });
    }
    // how unlike each is to each, at the moment a foot comes down: in where hands, knees, ankles and head are, in how fast each goes, and in whether the other foot still stands
    const K = this.knots, like = [false, true].map((m) => K.map((k) => this.like(k.c, m, k.c.touches[k.i].on))), up = K.map((k) => { const n = k.c.count((1 - k.c.touches[k.i].foot) as 0 | 1, k.c.touches[k.i].on); return n - Math.floor(n) > 0.02; });
    /* (the foot from which somebody leaps) */ const takes = (b: Knot) => { const o = this.leaps.get(b.c); return !!o && !o.stood && b.i === o.k; };
    K.forEach((a, i) => { const all: Like[] = []; K.forEach((b, j) => { if (!(b.step || takes(b)) || (a.c === b.c && a.i === b.i)) return; const swap = a.c.touches[a.i].foot !== b.c.touches[b.i].foot, u = like[0][i], v = like[swap ? 1 : 0][j]; let s = 0; for (let q = 0; q < u.length; q++) s += (u[q] - v[q]) ** 2; /* (a foot that is to go on standing has to be where it stands there: else one sinks into a lunge) */ const g = ((1 - a.c.touches[a.i].foot) * 3 + 1) * 6, away = up[j] ? 0 : 6 * Math.abs(u[g] - v[g]); all.push({ k: j, swap, cost: 0.14 + away + 5.5 * Math.sqrt(s / (u.length / 6)) + (up[i] && !up[j] ? 1.1 : !up[i] && up[j] ? 0.35 : 0) }); }); const sorted = all.sort((p, q) => p.cost - q.cost), up1 = (k: number) => { const o = this.leaps.get(K[k].c); return !!o && K[k].i <= o.k; }; a.near = sorted.filter((q) => !up1(q.k)).slice(0, 24), a.leaps = sorted.filter((q) => up1(q.k)).slice(0, 18); });
  }
  knot(c: Clip, i: number) { return this.first.get(c)! + i; }
  /** How the body stands and moves at a picture: knees, ankles, hands, head and hips, and how fast each goes. */
  private like(c: Clip, mirror: boolean, f: number): Float64Array {
    f = clamp(Math.round(f), 1, c.n - 2); const at = (i: number): V3[] => { const d = c.at(i, mirror, this.d), R = (b: number) => rows(d.q, b * 4), out: V3[] = [], ch = add(by(R(0), [0, 0.12, 0]), by(R(1), [0, 0.18, 0])); for (const g of [0, 1]) { const s = g ? -1 : 1, kn = add(by(R(0), [0, 0, s * BODY.hip]), by(R(4 + g), [0, -BODY.thigh, 0])), an = add(kn, by(R(6 + g), [0, -BODY.shin, 0])), el = add(add(ch, by(R(2), [-0.012, 0.169, s * 0.172])), by(R(12 + g), [0, -BODY.upper, 0])); out.push(kn, an, add(el, by(R(14 + g), [0, -BODY.fore, 0]))); } out.push(add(ch, by(R(2), [0, 0.35, 0]))); out.push([d.hips[0], d.hips[1], d.hips[2]]); return out; }, a = at(f - 1), b = at(f + 1), m = at(f), v = c.far(f - 1, f + 1) / (2 * DT), o = new Float64Array(m.length * 6);
    m.forEach((p, i) => { const w = i === 1 || i === 4 ? 1.35 : 1; for (let j = 0; j < 3; j++) (o[i * 6 + j] = w * p[j]), (o[i * 6 + 3 + j] = 0.13 * ((b[i][j] - a[i][j]) / (2 * DT) + (i === m.length - 1 && j === 0 ? v : 0))); }); return o;
  }
}
/** Steps thought out ahead: at which footfall one is after them, how far one has come, how unnatural it all is. */
interface Path { k: number; mirror: boolean; s: number; cost: number; n: number; v: number; before?: Path; step?: Next }
interface Next { c: Clip; mirror: boolean; f0: number; f1: number; i: number; j: number; /** So much longer and slower than recorded. */ a: number; b: number; at?: { x: number; y?: number; z: number; s: number; yaw: number }; rests?: boolean; yaw?: number; /** So far, whatever the recording does. */ move?: number }
export class Goer {
  /** How far along the way the body is at the last planned footfall; how fast they go there (as a human of 1.75 m would); whether they stand. */
  s = 0; v = 0; still = true; gaps: Gap[] = []; runs = false;
  may?: (g: Gap) => 0 | 1 | 2;
  face?: (t: number) => number | undefined;
  /** Where along the way they are to come to a stand, if they are to. */
  until?: () => number | undefined;
  /** How fast they would like to go, whatever is in the way. */
  private hurry = 0;
  private n = 0; private yaw = 0; private cur?: { c: Clip; mirror: boolean; i: number }; private queue: Next[] = []; private metres: { t: number; s: number }[] = []; private used: string[] = []; private idle: Clip;
  constructor(readonly who: Walker, private people: People, private at: (s: number) => [number, number], /** Whose way of going is theirs (people/make.py). */ private own: string, public lane: (s: number) => number = () => 0) { this.idle = people.idles[who.seed % people.idles.length]; }
  private place(s: number): { x: number; z: number; yaw: number } { const [ax, az] = this.at(s - 0.5), [bx, bz] = this.at(s + 0.5), [x, z] = this.at(s), yaw = Math.atan2(bx - ax + 1e-9, bz - az), l = this.lane(s), turn = Math.atan2(this.lane(s + 0.4) - this.lane(s - 0.4), 0.8); return { x: x + Math.cos(yaw) * l, z: z - Math.sin(yaw) * l, yaw: yaw + turn }; }
  begin(t: number, s: number, v = 0) { const p = this.place(s); (this.s = s), (this.v = v * this.who.slow), (this.still = true), (this.cur = undefined), (this.queue = []), (this.yaw = p.yaw), (this.metres = [{ t: t - 1, s }, { t, s }]); this.who.stand(t, p.x, p.z, p.yaw, this.idle, 5 + 60 * rnd(this.who.seed, 3));
    // (whoever is put there under way goes on from a step that is about so fast: the first of it is a jumble, and long past when one sees them)
    if (this.v > 0.5) { let best: Knot | undefined, cost = 1e9; for (const q of this.people.knots) { if (!q.step || !q.i || q.c.what !== "go") continue; const k = Math.abs(Math.log(this.v / q.step.own)) + (q.c.who === this.own ? 0 : q.c.who === "a" ? 0.1 : 0.3); if (k < cost) (cost = k), (best = q); } if (best) (this.still = false), (this.cur = { c: best.c, mirror: false, i: best.i }); } }
  get known() { return this.who.settled; }
  metre(t: number) { const M = this.metres; let i = 0; while (i < M.length - 2 && t > M[i + 1].t) i++; const a = M[i], b = M[Math.min(M.length - 1, i + 1)]; return b.t > a.t ? a.s + (b.s - a.s) * clamp((t - a.t) / (b.t - a.t)) : b.s; }
  /** All that is asked for up to `t` is settled then (and the hips look a twentieth of a second ahead: body.ts, `rise`). */
  plan(t: number, want: (t: number, s: number) => number) { t += 0.08; for (let i = 0; i < 300 && this.known < t; i++) this.next(want); while (this.metres.length > 14 && this.metres[2].t < t - 3) this.metres.shift(); }
  /** One stretch of a recording more. */
  private play(o: Next) {
    const w = this.who, T = Math.max(0.03, (o.f1 - o.f0) * w.beat * o.b), far = o.move ?? o.c.far(o.f0, o.f1) * o.a, set = o.j >= 0 ? o.c.set(o.j, o.mirror)[0] : 0, s1 = o.at ? o.at.s - set : this.s + (o.yaw !== undefined && !o.move ? 0 : far), p = o.yaw !== undefined ? { ...this.place(s1), yaw: o.yaw } : this.place(s1), to = o.at ? { x: 0, z: 0, yaw: o.at.yaw } : p;
    if (!o.move && (o.yaw !== undefined || (o.rests && far < 0.02))) { [to.x, to.z] = w.last; }
    if (o.rests && o.yaw === undefined) to.yaw = this.yaw;
    w.go({ c: o.c, mirror: o.mirror, f0: o.f0, f1: o.f1, T, i: o.i, j: o.j, to, at: o.at && { ...o.at }, reach: clamp(o.a, 0.8, 1.2), rests: o.rests }); (this.s = s1), (this.yaw = to.yaw); this.n++;
    if (o.yaw === undefined) this.v = (o.at ? this.v : (far / T) * w.slow) || this.v; this.metres.push({ t: w.pieces[w.pieces.length - 1].t1, s: s1 }); this.used.push(o.c.name); if (this.used.length > 7) this.used.shift(); this.cur = o.j >= 0 ? { c: o.c, mirror: o.mirror, i: o.j } : undefined;
  }
  /** Longer steps, and slower ones, than somebody else at the same pace (1.04), or shorter and quicker: or people who go together fall into step like soldiers. */
  tempo = 1;
  private fit(rho: number): [number, number] { return [clamp(rho ** 0.55, 0.62, 1.42) * this.tempo, clamp(rho ** -0.45, 0.72, 1.3) * this.tempo]; }
  /** How long the last step was, in pictures. */
  private get beat() { const p = this.who.pieces[this.who.pieces.length - 1]; return this.cur && p.i >= 0 ? (p.t1 - p.t0) / this.who.beat : 0; }
  /** All one can do from there with the next step, at a pace. `free`: whatever the pace. */
  private ways(p: Path, pace: number, steep: number, free = false, leaps = false): Path[] {
    const K = this.people.knots, out: Path[] = [], old = p.step ? (p.step.f1 - p.step.f0) * p.step.b : this.beat, go = (k: number, mirror: boolean, cost: number) => {
      const q = K[k], e = q.step; if (!e) return; const o = this.people.leaps.get(q.c), l = Math.log(pace / e.own), rho = clamp(pace / e.own, 0.82, /* (a sprint: nobody was recorded at one) */ pace > 5 ? 1.95 : 1.24), [a, b] = this.fit(rho), T = e.f1 - e.f0;
      const c = p.cost + cost + (free ? 0.1 : l * l < 0.5 ? 3 * l * l : 4.2 * Math.abs(l) - 1.47) + (q.c.who !== "a" && q.c.who !== this.own ? 0.35 : 0) + (q.c.what === "go" ? 0 : 0.06)  + (cost ? 0.07 * this.used.filter((n) => n === q.c.name).length : 0) + 0.5 * e.turn + (old ? 0.9 * Math.log((T * b) / old) ** 2 : 0) + 0.1 * rnd(this.n + p.n, k + (mirror ? 0.5 : 0));
      out.push({ k: k + 1, mirror, s: p.s + (e.far * a) / (1 + steep), cost: c, n: p.n + 1, v: (e.own * a) / b, before: p, step: { c: q.c, mirror, f0: e.f0, f1: e.f1, i: q.i, j: q.i + 1, a: a / (1 + steep), b: b / (1 + steep) } });
    }; go(p.k, p.mirror, 0); for (const n of leaps ? [...K[p.k].near, ...K[p.k].leaps] : K[p.k].near) go(n.k, p.mirror !== n.swap, n.cost); return out;
  }
  private best(L: Path[], n: number) { L.sort((a, b) => a.cost - b.cost); const seen = new Map<number, number>(), o: Path[] = []; for (const p of L) { const k = seen.get(p.k) ?? 0; if (k > 2) continue; seen.set(p.k, k + 1); o.push(p); if (o.length >= n) break; } return o; }
  private steps(p: Path): Next[] { const o: Next[] = []; for (let q: Path | undefined = p; q?.step; q = q.before) o.unshift(q.step); return o; }
  private here(): Path { if (!this.people.knots[this.people.knot(this.cur!.c, this.cur!.i)]) throw new Error(`no way on from ${this.cur!.c.name} ${this.cur!.i}`); return { k: this.people.knot(this.cur!.c, this.cur!.i), mirror: this.cur!.mirror, s: 0, cost: 0, n: 0, v: this.v }; }
  private next(want: (t: number, s: number) => number) {
    const w = this.who, now = w.settled === -Infinity ? 0 : w.pieces[w.pieces.length - 1].t1; while (this.gaps.length && this.gaps[0].s1 <= this.s + 0.6) this.gaps.shift();
    if (this.queue.length) { this.play(this.queue.shift()!); if (!this.queue.length && !this.cur) this.rest(); return; }
    const u = this.until?.(), rest = u === undefined ? undefined : u - this.s, g = this.gaps[0], left = g ? g.s0 - this.s : Infinity, /* (nobody comes to an edge at full speed) */ wish = (this.hurry = Math.max(0, want(now + 0.3 * w.slow, this.s)) * w.slow), asks = this.still && rest !== undefined && rest <= 0.3 ? 0 : Math.min(wish, 3.1 + 0.4 * Math.max(0, left - 4)), may = g && left < 6 ? (this.may?.(g) ?? 2) : 2;
    if (this.still) {
      if (rest !== undefined && rest > 0.3 && rest < 1.7 && !(left < rest + 0.3)) return this.nudge(Math.min(rest, 1.1));
      const edge = !!g && left < 0.42, to = asks < 0.25 ? this.face?.(now) : edge ? g.yaw : this.place(this.s + 0.6).yaw, off = to === undefined ? 0 : near(this.yaw, to) - this.yaw;
      if (Math.abs(off) > (asks < 0.25 ? 0.5 : edge ? 0.3 : 0.9)) return this.turn(this.yaw + off);
      if (asks < 0.25 || (edge && !may)) { w.wait(this.idle, 0.2); this.metres.push({ t: w.settled, s: this.s }); return; }
      if (edge) return this.jump(g);
      return this.start(asks, g && left < 8 ? left : Infinity, may);
    }
    const from = [this.here()];
    // to a leap, if one is near; or to a stand before it
    if (g && left < Math.max(4.6, 2.1 * this.v)) { const must = left < Math.max(1.8, 0.6 * this.v) + 0.5, o = may ? this.leap(from, g, left, asks, may, must) : undefined; if (o) return this.follow(o); if (must) return this.stop(from, left - 0.2); /* (whoever has to wait does so some steps before the edge, for a run-up) */ if (!may && left < 1.5 + 0.9 * this.v) return this.stop(from, Math.max(0.3, left - 1.5)); }
    if (rest !== undefined && rest < 1.15 + 1.25 * this.v && rest < left - 0.2) return this.stop(from, Math.max(0.25, rest), true);
    if (asks < 0.25) return this.stop(from, left - 0.2);
    const o = this.going(from, asks, left - 0.2); if (o) this.play(o[0]); else this.stop(from, left - 0.2);
  }
  private follow(o: Next[]) { this.queue.push(...o); this.play(this.queue.shift()!); }
  /** The steps that go best with a pace, thought three steps ahead. */
  private going(from: Path[], pace: number, room = Infinity): Next[] | undefined { const steep = 1.05 * Math.min(0.6, Math.abs(this.climb())); let L = from; for (let i = 0; i < 3; i++) { const o = this.best(L.flatMap((p) => this.ways(p, pace, steep)).filter((p) => i || p.s < room), 24); if (!o.length) break; L = o; } return L[0]?.step && this.steps(L[0]); }
  private climb() { const a = this.place(this.s), b = this.place(this.s + 0.6); return this.who.climb(a.x, a.z, b.x, b.z); }
  private rest() { this.still = true; this.v = 0; this.cur = undefined; this.who.wait(this.idle, this.hurry > 1.6 ? 0.45 : 1, true); this.metres.push({ t: this.who.settled, s: this.s }); }
  /** They set off; to a leap, if one is so near. */
  private start(goal: number, left: number, may: 0 | 1 | 2) {
    const L: Path[] = []; for (const c of this.people.clips) {
      const run = c.name === "075_01"; if (!/start/.test(c.what) && !run) continue; const m = c.touches.findIndex((q) => q.on > c.sets + 4 && q.on > (run ? 40 : 0)); if (m < 0 || !this.people.knots[this.people.knot(c, m)].step && !run) continue; const f0 = run ? c.touches[m].on - 24 : c.sets;
      for (const mirror of [false, true]) { const v = this.people.knots[this.people.knot(c, m)].step?.own ?? goal, [a, b] = this.fit(clamp(goal / v, 0.85, 1.15)), far = c.far(f0, c.touches[m].on) * a; if (far < left - 0.4) L.push({ k: this.people.knot(c, m), mirror, s: far, cost: 0.6 * Math.log(goal / v) ** 2 + 0.3 * rnd(this.n + (mirror ? 9 : 0), c.n), n: 1, v, step: { c, mirror, f0, f1: c.touches[m].on, i: -1, j: m, a, b } }); }
    }
    const g = this.gaps[0]; if (g && left < 4.6) { const o = may ? this.leap(L, g, left, goal, may, false) : undefined; if (o) { this.still = false; return this.follow(o); } if (left < 2.2) return this.nudge(left - 0.12); }
    const o = this.going(L, goal); if (!o) return this.nudge(Math.min(0.5, left - 0.12)); this.still = false; this.play(o[0]);
  }
  /** A few small steps on, as one shifts from foot to foot. */
  private nudge(far: number) { this.shift(near(this.yaw, this.place(this.s + far).yaw) - this.yaw, Math.max(0.02, far), far > 0.5 ? 4 : 2 + (this.n % 2)); }
  /** They come to a stand, `room` metres on at most; `there`: just so far on. */
  private stop(from: Path[], room: number, there = false) {
    let L = from, best: Next[] | undefined, cost = 1e9; for (let i = 0; i < 4; i++) {
      for (const p of L) { const K = this.people.knots[p.k]; for (const [k, mirror, x] of [[p.k, p.mirror, 0] as const, ...K.near.map((n) => [n.k, p.mirror !== n.swap, n.cost] as const)]) {
        const q = this.people.knots[k], c = q.c, T = c.touches, last = T.length - 1; if (!/stop/.test(c.what) || q.i >= last || q.i < last - 4 || T[q.i].on < c.sets + 5) continue;
        const rest = c.far(T[q.i].on, c.stands), all = p.s + rest, a = clamp(there ? room / all : Math.min(1, room / all), there ? 0.6 : 0.42, there ? 1.06 : 1), w = p.cost + x + 3 * Math.log(a) ** 2 + (there ? 2.2 * Math.abs(room - all * a) : 0) + (all * a > room + 0.05 ? 9 + all * a - room : 0) + 0.12 * (last - q.i) + 0.15 * rnd(this.n, k); if (w >= cost) continue; cost = w; const b = a < 0.8 ? 0.9 : 1;
        best = this.steps(p).map((o) => ({ ...o, a: o.a * a, b: o.b * b })); for (let j = q.i; j < last; j++) best.push({ c, mirror, f0: T[j].on, f1: T[j + 1].on, i: j, j: j + 1, a, b }); best.push({ c, mirror, f0: T[last].on, f1: Math.max(T[last].on + 4, c.stands), i: last, j: -1, a, b: 1, rests: true });
      } }
      L = this.best(L.flatMap((p) => this.ways(p, Math.max(0.9, 0.75 * p.v), 0)), 12).filter((p) => p.cost < cost);
    }
    if (best) return this.follow(best); this.play(this.steps(this.best(from.flatMap((p) => this.ways(p, 1, 0, true)), 1)[0])[0]);
  }
  /** They turn where they stand, foot by foot. */
  private turn(to: number) { const all = near(this.yaw, to) - this.yaw; this.shift(all, 0, clamp(Math.ceil(Math.abs(all) / 0.75), 2, 5)); }
  /** Steps on the spot, turning by `all` and going on by `far`. */
  private shift(all: number, far: number, m: number) {
    const c = this.people.clips.find((q) => q.what === "turn")!, mirror = all === 0 ? rnd(this.n, 3) > 0.5 : all > 0, T = c.touches, from = this.yaw; this.still = false; const l: Next[] = [];
    for (let j = 3; j < 3 + m; j++) l.push({ c, mirror, f0: T[j - 1].on, f1: T[j].on, i: j === 3 ? -1 : j - 1, j, a: 0, b: this.hurry > 1.6 ? 0.6 : 0.76, yaw: from + (all * (j - 2)) / m, move: far ? far / m : undefined }); l.push({ c, mirror, f0: T[2 + m].on, f1: T[2 + m].on + 9, i: 2 + m, j: -1, a: 0, b: 1, yaw: from + all, rests: true }); this.follow(l);
  }
  /** `on`: so far on from there, on the ground it is on. */
  private goal = (g: Gap, to: 0 | 1, on = 0) => { const q = to ? g.b : g.a; return { x: q.x + Math.sin(g.yaw) * on, y: q.y, z: q.z + Math.cos(g.yaw) * on, s: (to ? g.s1 : g.s0) + on, yaw: g.yaw }; };
  /** What comes after a leap: as the recording goes on, for a step or two, or until they stand. */
  private after(c: Clip, mirror: boolean, l: number, g: Gap, both: boolean, on = 0): Next[] {
    const T = c.touches, o: Next[] = []; let j = l; if (both && T[l + 1]) o.push({ c, mirror, f0: T[l].on, f1: Math.max(T[l].on + 0.8, T[l + 1].on), i: l, j: l + 1, a: 1, b: 1, at: this.goal(g, 1, on) }), (j = l + 1);
    if (both && !(T[j + 1] && T[j + 1].on < c.n - 4)) o.push({ c, mirror, f0: Math.max(T[j].on, T[l].on + 0.8), f1: Math.max(T[j].on + 6, Math.min(c.stands, c.n - 1)), i: j, j: -1, a: 1, b: 0.9, rests: true }); return o;
  }
  /** Out of the knees, from standing at the edge. */
  private jump(g: Gap) {
    const D = Math.hypot(g.b.x - g.a.x, g.b.z - g.a.z); let best: Clip | undefined, cost = 1e9; for (const [c, o] of this.people.leaps) { if (!o.stood) continue; const k = 3 * Math.log(D / o.far) ** 2 + 0.35 * rnd(this.n, c.n) + 0.2 * this.used.filter((n) => n === c.name).length; if (k < cost) (cost = k), (best = c); }
    const c = best!, o = this.people.leaps.get(c)!, mirror = rnd(this.n, 7) > 0.5; this.still = false; this.queue = this.after(c, mirror, o.l, g, o.both); this.play({ c, mirror, f0: Math.max(0, c.sets), f1: c.touches[o.l].on, i: -1, j: o.l, a: D / o.far, b: clamp(D / o.far, 0.9, 1.25) ** 0.4, at: this.goal(g, 1) }); this.gaps.shift();
  }
  /** With a run-up: the steps that come to the edge from here, the leap, and what comes after it. */
  private leap(from: Path[], g: Gap, left: number, pace: number, may: 1 | 2, must: boolean): Next[] | undefined {
    const D = Math.hypot(g.b.x - g.a.x, g.b.z - g.a.z), K = this.people.knots, goes = clamp(pace, 2.3, 3.8), /* (whoever is in a hurry does it all more quickly, and flies lower for it) */ quick = clamp(this.hurry / 3.2, 1, 1.45); let L = from, best: { p: Path; c: Clip; o: Leap; q: number; e: number } | undefined, cost = must ? 5.5 : 2.6;
    for (let i = 0; i < 7 && L.length; i++) {
      // (into the recording of a leap some steps before it, or only as the foot comes down from which it is leapt)
      for (const p of L.flatMap((p) => [p, ...K[p.k].leaps.filter((n) => K[n.k].i === this.people.leaps.get(K[n.k].c)!.k).map((n) => ({ ...p, k: n.k, mirror: p.mirror !== n.swap, cost: p.cost + n.cost }))])) { const c = K[p.k].c, o = this.people.leaps.get(c); if (!o || o.stood || K[p.k].i !== o.k || (may < 2 && !o.both) || !(p.s > 0)) continue; // (they need not leap off from the very edge)
        for (const e of [0, 0.12, 0.25, 0.4]) { const q = (left - e - c.set(o.k, p.mirror)[0]) / p.s, far = (D + e) / o.far; if (!(q > 0.7 && q < 1.4) || far > 1.42 || (e && e > g.before - 0.5)) continue; const w = p.cost / Math.sqrt(p.n) + 14 * Math.log(q) ** 2 + 9 * Math.log(far) ** 2 + (this.runs && o.both ? (0.7) : 0) + 0.12 * this.used.filter((n) => n === c.name).length + 0.25 * rnd(this.n, c.n) + 0.1 * e; if (w < cost) (cost = w), (best = { p, c, o, q, e }); } }
      L = this.best(L.filter((p) => p.s < left).flatMap((p) => this.ways(p, goes, 0, false, true)).filter((p) => p.s < 1.35 * left), 60);
    }
    if (!best) return undefined; const { p, c, o, q, e: back } = best, T = c.touches, b = clamp(q, 0.8, 1.2) ** 0.4 / quick, l = this.steps(p).map((e) => ({ ...e, a: e.a * q, b: e.b * b })); if (l.length) l[l.length - 1].at = this.goal(g, 0, -back);
    l.push({ c, mirror: p.mirror, f0: T[o.k].on, f1: T[o.l].on, i: o.k, j: o.l, a: (D + back) / o.far, b: clamp((D + back) / o.far, 0.9, 1.3) ** 0.4 / quick, at: this.goal(g, 1) }, ...this.after(c, p.mirror, o.l, g, o.both).map((e) => ({ ...e, b: e.b / quick }))); this.gaps.shift(); return l;
  }
}
