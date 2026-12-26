// How somebody moves, put together from recordings of real people (people.ts). (Until 2026-12-26 every joint was reckoned; the owner: "they looked like marionettes. They need to be fluid and realistic, no choppy transitions, they need to have some weight too.")
//
// `Walker` holds what is planned: where and when each foot comes down (`contacts`), the even way of the body between, and a chain of pieces, each a stretch of a recording from one footfall to the next. `pose(t)` lays what the recording does on to that way:
//   from one recording to another the body goes over in step, half a step before a footfall to half a step after it, both seen at the same moment of the stride: nothing jumps, and there is no moment at which one can say here it changed;
//   a foot on the ground stands where it was set, and rolls as it did; the legs reach from hips to feet (the recorded knee, and only as much bent anew as the ground, a longer step or a stair asks for);
//   who flies longer than the recording did falls as things fall, and pushes off and comes down harder for it.
// `Goer` chooses the pieces: that which goes on by itself, if it goes as fast as it should; else the one that is most like the body just now, in how it stands and in how it moves.
// Lengths are those of a body 1.75 m tall; `size` says how large it is in the world. A larger one moves more slowly, by the root of its size.
import { type Clip, DT, type Doing, type Knot, type Way, doing, headAt, held, mixed, near, quint, rows, soft, wayAt } from "./people";
import { BODY, type Pose, type V3 } from "./stride";
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a: number, b: number, k: number) => a + (b - a) * k, add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a: V3) => Math.hypot(...a), norm = (a: V3): V3 => mul(a, 1 / (len(a) || 1));
type M3 = [V3, V3, V3];
const by = (r: M3, v: V3): V3 => [r[0][0] * v[0] + r[1][0] * v[1] + r[2][0] * v[2], r[0][1] * v[0] + r[1][1] * v[1] + r[2][1] * v[2], r[0][2] * v[0] + r[1][2] * v[1] + r[2][2] * v[2]];
/** A turn whose down goes along `d` and whose right stays as near to `h` as it can. */
const along = (d: V3, h: V3): M3 => { const y = mul(d, -1), z = norm(sub(h, mul(y, dot(h, y)))); return [cross(y, z), y, z]; };
/** A turn, turned about the way up by `w` (to the right), and tipped ahead by `p`, in the frame it is told in. */
const swung = (r: M3, w: number, p = 0): M3 => { const c = Math.cos(w), s = Math.sin(w), cp = Math.cos(p), sp = Math.sin(p); return r.map((v) => { const x = v[0] * cp + v[1] * sp, y = v[1] * cp - v[0] * sp; return [c * x - s * v[2], y, s * x + c * v[2]]; }) as M3; };
/** Beyond as far as it was stretched in the recording (`own`) a leg gives way softly; as far as that it is left alone. (It once began to give way at 0.985 of its length, and no knee was ever straighter than 16 degrees: "like humanoid robots". norm.ts) */
/** So far at most the hips go down to where both feet reach (m). */
const DOWN = 0.075;
const ease = (l: number, own: number) => { const a = clamp(own, LEG * 0.93, LEG * 0.9992); return l < a ? l : a + (LEG - a) * (1 - Math.exp((a - l) / (LEG - a))); };
const LEG = (BODY.thigh + BODY.shin) * 0.9997, rnd = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

export interface Contact { foot: 0 | 1; /** The how manieth of this foot's. */ nr: number; on: number; off: number; /** From when on it begins to give way, before it goes. */ lets: number; x: number; y: number; z: number; yaw: number; slope: number }
/** A stretch of a recording: pictures `f0` to `f1` between two moments; `i`: the footfall it begins with (-1: none); `mirror`: right for left. */
export interface Piece { c: Clip; mirror: boolean; f0: number; f1: number; t0: number; t1: number; i: number; j: number; /** So many more places than in the recording each foot has stood on. */ nr: [number, number] }
interface Arc { t0: number; t1: number; t2: number; t3: number; v: number; /** How much more it is pulled down than the recording has it. */ g: number }
export class Walker {
  contacts: Contact[] = []; pieces: Piece[] = [];
  private over: Knot[] = []; private ways: Way[] = []; private lies: { t: number; y: number; v?: number }[] = []; private arcs: Arc[] = [];
  readonly slow: number; readonly g: number;
  /** How careful they go: stooped, and with bent knees (0 to 1). */
  careful = 0;
  constructor(readonly seed: number, readonly size: number, private ground: (x: number, z: number) => number) { (this.slow = Math.sqrt(size)), (this.g = 9.81 / size); }
  /** Seconds a picture of a recording lasts for this body. */
  get beat() { return DT * this.slow; }
  /** Until when everything is settled: later plans change nothing before it. */
  get settled() { const p = this.pieces[this.pieces.length - 1]; return p ? (p.c.what === "idle" ? p.t1 : p.t0) : -Infinity; }
  private lie(o: { t: number; y: number; v?: number }) { const L = this.lies; while (L.length && L[L.length - 1].t >= o.t - 0.01) L.pop(); L.push(o); }
  private wend(t: number, yaw: number) { const Y = this.ways; while (Y.length && Y[Y.length - 1].t >= t - 0.01) Y.pop(); Y.push({ t, yaw: Y.length ? near(Y[Y.length - 1].yaw, yaw) : yaw }); }
  private pass(t: number, x: number, z: number, rests = false) { const O = this.over; while (O.length > 1 && O[O.length - 1].t >= t - 0.01) O.pop(); O.push({ t, x, z, rests }); }
  private land(t: number) {
    const L = this.lies; let i = 0; while (i < L.length - 2 && t > L[i + 1].t) i++; const a = L[i], b = L[Math.min(L.length - 1, i + 1)]; if (t <= a.t || a === b) return a.y; if (t >= b.t) return b.y;
    const v = (j: number) => { const o = L[j], p = L[j - 1], n = L[j + 1]; if (o.v !== undefined) return o.v; if (!p || !n) return 0; const s0 = (o.y - p.y) / (o.t - p.t), s1 = (n.y - o.y) / (n.t - o.t); return s0 * s1 <= 0 ? 0 : (2 * s0 * s1) / (s0 + s1); }; return quint(b.t - a.t, a.y, v(i), b.y, v(i + 1), t - a.t);
  }
  private steep(x: number, z: number, yaw: number) { const over = (d: number) => (this.ground(x + Math.sin(yaw) * d, z + Math.cos(yaw) * d) - this.ground(x - Math.sin(yaw) * d, z - Math.cos(yaw) * d)) / (2 * d), a = over(0.16), b = over(0.05); return Math.abs(a) > 0.75 ? 0 : clamp(Math.atan(Math.abs(a) < Math.abs(b) ? a : b), -0.45, 0.45); }
  climb(ax: number, az: number, bx: number, bz: number) { const k = (this.ground(bx, bz) - this.ground(ax, az)) / (Math.hypot(bx - ax, bz - az) || 1); return Math.abs(k) > 1 ? 0 : k; }
  /** They stand there at once. */
  stand(t: number, x: number, z: number, yaw: number, idle: Clip, from = 0) {
    this.rises.clear(), (this.contacts = []), (this.pieces = []), (this.arcs = []), (this.over = [{ t: t - 9, x, z, rests: true }, { t, x, z, rests: true }]), (this.ways = [{ t: t - 9, yaw }]), (this.lies = []);
    for (const j of [0, 1]) { const c = idle.touches[j], [a, r, w] = idle.set(j, false); this.foot(c.foot, t - 9 + j * 0.1, x, z, yaw, a, r, w); } this.lie({ t: t - 9, y: this.ground(x, z) }); this.pieces.push({ c: idle, mirror: false, f0: from, f1: from + 0.5 / this.beat, t0: t - 0.5, t1: t, i: -1, j: -1, nr: [0, 0] }), this.count();
  }
  /** The last stretch ends with the footfalls we know of: counted so. */
  private count() { const p = this.pieces[this.pieces.length - 1]; for (const f of [0, 1] as const) { const g = (p.mirror ? 1 - f : f) as 0 | 1; p.nr[f] = this.lastOf(f)!.nr - (p.j >= 0 ? p.c.counted(g, p.j) : Math.floor(p.c.count(g, p.f1) + 1e-6)); } }
  private foot(foot: 0 | 1, on: number, x: number, z: number, yaw: number, a: number, r: number, w: number) { const s = Math.sin(yaw), c = Math.cos(yaw), fx = x + s * a + c * r, fz = z + c * a - s * r, y1 = yaw + clamp(w, -0.42, 0.42), o: Contact = { foot, nr: (this.lastOf(foot)?.nr ?? 0) + 1, on, off: Infinity, lets: Infinity, x: fx, z: fz, y: this.ground(fx, fz), yaw: y1, slope: 0 }; o.slope = this.steep(fx, fz, y1); const was = this.lastOf(foot); if (was && was.off === Infinity) this.leave(was, on - 0.3 * this.slow, on - 0.5 * this.slow); this.contacts.push(o); return o; }
  private leave(c: Contact, t: number, known: number) { (c.off = Math.max(c.on + 0.04, t)), (c.lets = Math.max(known, c.on + 0.6 * (c.off - c.on), c.off - 0.3 * this.slow)); }
  private lastOf(foot: 0 | 1, before = Infinity) { for (let i = this.contacts.length - 1; i >= 0; i--) if (this.contacts[i].foot === foot && this.contacts[i].on < before) return this.contacts[i]; return undefined; }
  /** How high the ground is for a body between two feet: on the line from one to the other, and nearer to the lower one, for as far down as that the legs have to reach. */
  private between(a: Contact, b: Contact, x: number, z: number) { const dx = b.x - a.x, dz = b.z - a.z, k = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1), 0.2, 1), y = lerp(a.y, b.y, k); return y - 0.4 * (y - Math.min(a.y, b.y)); }
  /** The next stretch: of recording `c` from picture `f0` to `f1`, `T` seconds long. `to`: where the body is at its end (the even way), and which way it goes there; `j`: the footfall it ends with, if any, and `at`: where that is to be, if the ground asks for a place. `rests`: they stand there. */
  go(o: { c: Clip; mirror: boolean; f0: number; f1: number; T: number; i: number; j: number; to: { x: number; z: number; yaw: number }; at?: { x: number; y?: number; z: number; yaw: number }; wide?: number; reach?: number; rests?: boolean }) {
    const last = this.pieces[this.pieces.length - 1], t0 = last.t1, t1 = t0 + o.T, p: Piece = { c: o.c, mirror: o.mirror, f0: o.f0, f1: o.f1, t0, t1, i: o.i, j: o.j, nr: [0, 0] }, time = (f: number) => t0 + ((f - o.f0) / (o.f1 - o.f0)) * o.T;
    this.pieces.push(p); if (o.i < 0) this.lie({ t: t0, y: this.land(t0), v: 0 }), (this.ways[this.ways.length - 1].still = true), this.ways[this.ways.length - 1].t < t0 - 0.02 && this.ways.push({ t: t0, yaw: this.ways[this.ways.length - 1].yaw, still: true });
    // when the feet that stand now leave the ground
    for (const q of o.c.touches) if (q.off > o.f0 && q.off <= o.f1 && q.on < o.f1) { const f = (o.mirror ? 1 - q.foot : q.foot) as 0 | 1, w = this.lastOf(f, t0 + 0.02); if (w && q.off < o.c.n - 1 && (q.on <= o.f0 + 2 || w.off === Infinity)) this.leave(w, time(q.off), t0); }
    // (one that is in the air already in this recording, but stood in the one before)
    if (o.i >= 0) { const f = (o.mirror ? o.c.touches[o.i].foot : 1 - o.c.touches[o.i].foot) as 0 | 1, w = this.lastOf(f, t0 - 0.01), q = o.c.touches.filter((k, j) => j < o.i && k.foot !== o.c.touches[o.i].foot).pop(); if (w && w.off === Infinity && (!q || q.off <= o.f0)) this.leave(w, t0 + 0.01, t0); }
    let { x, z } = o.to; const yaw = o.to.yaw, y0 = this.contacts[this.contacts.length - 1].y;
    if (o.j >= 0) {
      const f = (o.mirror ? 1 - o.c.touches[o.j].foot : o.c.touches[o.j].foot) as 0 | 1, [a0, r0, w] = o.c.set(o.j, o.mirror), a = a0 * (o.reach ?? 1), r = r0 * (o.wide ?? 1);
      // (a place is asked for: the way goes so that the foot comes there, as far to its side of it as it does)
      if (o.at) (x = o.at.x - Math.sin(yaw) * a), (z = o.at.z - Math.cos(yaw) * a);
      const n = this.foot(f, t1, x, z, yaw, a, r, w); if (o.at?.y !== undefined) n.y = o.at.y;
      // the air between, if there is any
      const before = this.lastOf((1 - f) as 0 | 1), off = before?.off ?? Infinity, was = o.c.touches.find((q) => q.foot !== o.c.touches[o.j].foot && q.off > o.f0 - 3 && q.off < o.f1);
      if (before && off < t1 - 0.02) {
        const D = t1 - off, C = was ? (o.f1 - was.off) * this.beat : D, g = this.g * (1 - (C / D) ** 2), push = Math.min(0.32 * this.slow, off - before.on), rate = (n.y - before.y) / D; if (Math.abs(g) > 0.3) this.arcs.push({ t0: off - push, t1: off, t2: t1, t3: t1 + 0.34 * this.slow, v: (g * D) / 2, g });
        if (o.at ? Math.abs(n.y - before.y) > 0.03 : Math.abs(n.y - before.y) > 0.6 * Math.hypot(n.x - before.x, n.z - before.z)) this.lie({ t: Math.max(before.on, off - push), y: before.y, v: 0 }), this.lie({ t: off, y: before.y, v: rate }), this.lie({ t: t1, y: n.y, v: rate }), this.lie({ t: t1 + 0.2 * this.slow, y: n.y, v: 0 }); else this.lie({ t: t1, y: this.between(before, n, x, z) });
      } else this.lie({ t: t1, y: before ? this.between(before, n, x, z) : (y0 + n.y) / 2 });
    }
    if (o.rests) this.lie({ t: t1, y: (this.lastOf(0)!.y + this.lastOf(1)!.y) / 2, v: 0 });
    this.count(), this.pass(t1, x, z, o.rests), this.wend(t1, yaw); return { x, z };
  }
  /** Whoever stands goes on standing, `T` seconds more. */
  wait(idle: Clip, T: number, mid?: boolean) {
    const p = this.pieces[this.pieces.length - 1], O = this.over[this.over.length - 1], per = this.beat, from = p.c === idle ? p.f1 : idle.sets % 7, f1 = from + T / per; if (p.c === idle && f1 < idle.n - 20) (p.f1 = f1), (p.t1 += T); else this.pieces.push({ c: idle, mirror: p.c === idle ? p.mirror : rnd(this.seed, p.t1) > 0.5, f0: p.c === idle ? 4 : from, f1: (p.c === idle ? 4 : from) + T / per, t0: p.t1, t1: p.t1 + T, i: -1, j: -1, nr: [0, 0] }), this.count();
    const t = this.pieces[this.pieces.length - 1].t1, F = [this.lastOf(0)!, this.lastOf(1)!]; const Q = this.over[this.over.length - 2]; if (O.rests && Q?.rests && !mid && Math.hypot(Q.x - O.x, Q.z - O.z) < 1e-6) O.t = t; else this.pass(t, (F[0].x + F[1].x) / 2, (F[0].z + F[1].z) / 2, true); if (mid) this.lie({ t, y: (F[0].y + F[1].y) / 2, v: 0 });
  }
  forget(t: number) { for (const k of this.rises.keys()) if (k < t * 40 - 8) this.rises.delete(k);  const cut = <T,>(l: T[], keep: number, old: (o: T) => boolean) => { while (l.length > keep && old(l[keep - 2])) l.shift(); }; cut(this.contacts, 8, (c) => c.off < t); cut(this.pieces, 4, (p) => p.t1 < t); cut(this.over, 6, (o) => o.t < t); cut(this.ways, 6, (o) => o.t < t); cut(this.lies, 8, (o) => o.t < t); this.arcs = this.arcs.filter((a) => a.t3 > t); }
  /** Where the way ends that is planned so far. */
  get last(): [number, number] { const o = this.over[this.over.length - 1]; return [o.x, o.z]; }
  /** Where the body is on its even way, and which way it goes. */
  way(t: number): [number, number] { return wayAt(this.over, t); }
  heading(t: number) { return headAt(this.ways, t, 0.8 * this.slow); }
  private picture(k: number, t: number): number {
    // (faster in one stretch than in the next: evenly from the one to the other)
    const P = this.pieces, p = P[k], h = p.t1 - p.t0, r = (p.f1 - p.f0) / h, on = (a: Piece | undefined, b: Piece | undefined) => !!a && !!b && a.c === b.c && a.mirror === b.mirror && Math.abs(a.f1 - b.f0) < 0.01, rate = (q: Piece) => (q.f1 - q.f0) / (q.t1 - q.t0), a = on(P[k - 1], p) ? (rate(P[k - 1]) + r) / 2 : r, b = on(p, P[k + 1]) ? (r + rate(P[k + 1])) / 2 : r, u = clamp((t - p.t0) / h), u2 = u * u, u3 = u2 * u;
    const m = 2.6 * r; return (2 * u3 - 3 * u2 + 1) * p.f0 + (u3 - 2 * u2 + u) * h * Math.min(a, m) + (3 * u2 - 2 * u3) * p.f1 + (u3 - u2) * h * Math.min(b, m);
  }
  private buf: [Doing, Doing] = [doing(), doing()];
  /** The place a foot stood on last and the next, by how many it has stood on. */
  private pair(f: 0 | 1, nr: number): [Contact, Contact | undefined] { let p: Contact | undefined, n: Contact | undefined; for (const c of this.contacts) if (c.foot === f) { if (c.nr <= nr + 1e-6 || !p) p = c; else { n = c; break; } } return [p!, n]; }
  /** What a recording does at a picture, its footfalls counted as ours. */
  private see(p: Piece, f: number, o: Doing): Doing { p.c.at(f, p.mirror, o); o.gone[0] += p.nr[0]; o.gone[1] += p.nr[1]; return o; }
  /** What the body does at a moment. */
  private does(t: number): Doing {
    const P = this.pieces, [A, B] = this.buf; let k = 0; while (k < P.length - 1 && t > P[k].t1) k++;
    // over from the one before (and from the one before that, if one is over sooner than they have come into it: who stands for half a second and turns), or already into the next
    let e = k, o = k > 0 ? this.over2(k) : undefined; while (o && t < P[e].t0 + o.after) (e--, (o = e > 0 && e > k - 3 ? this.over2(e) : undefined));
    const at = (n: number, d: Doing) => { const p = P[n]; if (n === k) return this.see(p, this.picture(k, t), d); const q = this.over2(n + 1); const run = (t - p.t1) * (q?.fa ?? (p.f1 - p.f0) / (p.t1 - p.t0)); return this.see(p, p.f1 + (q && q.room < 1e6 ? q.room * (1 - Math.exp(-run / q.room)) : run), d); };
    at(e, A); for (let n = e + 1; n <= k; n++) { const q = this.over2(n)!; at(n, B), mixed(A, B, soft(P[n].t0 - q.before, P[n].t0 + q.after, t)); }
    const next = k + 1 < P.length ? this.over2(k + 1) : undefined; if (next && t > P[k + 1].t0 - next.before) { const b = P[k + 1]; this.see(b, b.f0 - (b.t0 - t) * next.fb, B), mixed(A, B, soft(b.t0 - next.before, b.t0 + next.after, t)); }
    return A;
  }
  /** How one goes over from the piece before into this one: for so long before it and after, and how fast each goes on meanwhile (pictures a second). None if it is the same recording going on. */
  private over2(k: number): { before: number; after: number; fa: number; fb: number; /** So many pictures the one before may still go on, slower and slower: whoever stands does not lift the foot they lifted next in that recording. */ room: number } | undefined {
    const a = this.pieces[k - 1], b = this.pieces[k]; if (a.c === b.c && a.mirror === b.mirror && Math.abs(a.f1 - b.f0) < 0.01) return undefined;
    const ra = (a.f1 - a.f0) / (a.t1 - a.t0), rb = (b.f1 - b.f0) / (b.t1 - b.t0), idle = a.c.what === "idle", rest = b.c.what === "idle", stepA = a.j >= 0 ? a.c.touches[a.j + 1] : undefined, stepB = b.i > 0 ? b.c.touches[b.i - 1] : undefined,
      // (both are seen at the same moment of the stride: from the footfall before to this one, and from this one to the next)
      fa = stepA && stepA.on > a.f1 + 3 ? (stepA.on - a.f1) / (b.t1 - b.t0) : ra, fb = stepB && stepB.on < b.f0 - 3 ? (b.f0 - stepB.on) / (a.t1 - a.t0) : rb;
    const lift = rest ? Math.min(a.c.n - 1, ...a.c.touches.filter((q) => q.off > a.f1 - 1 && q.off < a.c.n - 2).map((q) => q.off)) : 0;
    return { fa, fb, room: rest ? Math.max(0.5, lift - 1 - a.f1) : Infinity, before: idle ? 0 : Math.min(0.5 * (a.t1 - a.t0), 0.4 * this.slow, b.f0 / fb), after: rest ? 0.9 : Math.min((idle ? 0.8 : 0.5) * (b.t1 - b.t0), (idle ? 0.55 : 0.4) * this.slow, idle ? 9 : Math.max(0.06, (a.c.n - 1 - a.f1) / fa)) };
  }
  /** What the body goes on: the ground on its even way, and how much higher it flies than the recording did. */
  private under(t: number) { let y = this.land(t); for (const a of this.arcs) if (t > a.t0 && t < a.t3) y += t < a.t1 ? quint(a.t1 - a.t0, 0, 0, 0, a.v, t - a.t0) : t < a.t2 ? 0.5 * a.g * (t - a.t1) * (a.t2 - t) : quint(a.t3 - a.t2, 0, -a.v, 0, 0, t - a.t2); return y; }
  /** The hips' middle, in the world. */
  hips(t: number): V3 { const d = this.does(t); return this.hipsOf(d, t); }
  private hipsOf(d: Doing, t: number): V3 {
    const [x, z] = this.way(t), h = this.heading(t), s = Math.sin(h), c = Math.cos(h), y = d.hips[1] + this.under(t) - 0.05 * this.careful;
    return [x + s * d.hips[0] + c * d.hips[2], y, z + c * d.hips[0] - s * d.hips[2]];
  }
  /** Where they look beside what the recording does: how much of a turn to the right and up (radians), and how much of it is there. */
  gaze?: (t: number) => { much: number; right: number; up: number } | undefined;
  /** An arm that does something else: swing ahead, out to the side, bend of the elbow, forearm inward (degrees); and how much of it. */
  arms?: (t: number, side: "right" | "left") => { much: number; arm: [number, number, number, number] } | undefined;
  /** Where a hand is to be instead (in the body's own frame about the ground under the hips: ahead, up, to the right). */
  grip?: (t: number, side: "right" | "left") => { much: number; at: V3 } | undefined;
  /** What all of the lower body goes by at a moment: the hips, both feet, and how much higher or lower the standing legs would have the hips than the recordings' height puts them. */
  private stance(t: number) {
    const d = this.does(t), h = this.heading(t), sh = Math.sin(h), ch = Math.cos(h), H = this.hipsOf(d, t), R = (b: number) => rows(d.q, b * 4), [wx, wz] = this.way(t), ground = this.under(t);
    // both feet: where they stand, or on the way from one place to the next
    const feet = ([0, 1] as const).map((f) => {
      const [p, n] = this.pair(f, d.gone[f]), u = clamp(d.gone[f] - p.nr), k = soft(0, 1, u), [ha, hb, hc] = held(u), nn = n ?? p, yaw = lerp(p.yaw, near(p.yaw, nn.yaw), k), slope = lerp(p.slope, nn.slope, k), s = Math.sin(yaw), c = Math.cos(yaw), a = d.ankle[f * 3], r = d.ankle[f * 3 + 2], up = d.ankle[f * 3 + 1],
        // (over an edge it goes high enough)
        floor = ha * p.y + hb * nn.y + hc * Math.max(ground, nn.y > p.y ? lerp(p.y, nn.y, soft(0.05, 0.6, u)) : lerp(p.y, nn.y, soft(0.45, 1, u))), cs = Math.cos(slope), sn = Math.sin(slope), a1 = a * cs - up * sn, u1 = a * sn + up * cs, x = ha * p.x + hb * nn.x + hc * wx + s * a1 + c * r, z = ha * p.z + hb * nn.z + hc * wz + c * a1 - s * r, F = R(8 + f), low = Math.min(-F[0][1] * BODY.heel, F[0][1] * BODY.ball) - F[1][1] * BODY.ankle + up; return { x, y: floor + u1 + Math.max(0, -low), z, yaw, slope, p, n };
    });
    // The hips go as high as the standing legs carry them, each as straight as it was in the recording: over a step a finger's breadth shorter than the recorded one they would else hang so low that the knee is bent by ten degrees more, and that is what one sees.
    // (with both on the ground, by the one that reaches less far)
    const Q0 = R(0), own = [0, 1].map((f) => len(add(mul(R(4 + f)[1], BODY.thigh), mul(R(6 + f)[1], BODY.shin)))), hipAt = (f: 0 | 1, y: number): V3 => { const o = by(Q0, [0, 0, f ? -BODY.hip : BODY.hip]); return [H[0] + sh * o[0] + ch * o[2], y + o[1], H[2] + ch * o[0] - sh * o[2]]; }, stands = (c: Contact) => soft(c.on - 0.09, c.on + 0.03, t) * (c.lets === Infinity ? 1 : 1 - soft(c.lets, Math.max(c.off, c.lets + 0.12), t));
    let all = 0, most = 0, sum = 0; for (const f of [0, 1] as const) { const q = feet[f], there = Math.max(stands(q.p), q.n ? stands(q.n) : 0); if (!(there > 0)) continue; const a = hipAt(f, H[1]), flat = Math.hypot(q.x - a[0], q.z - a[2]), end = Math.min(own[f], LEG), y0 = Math.min(0.06, q.y + Math.sqrt(Math.max(0.01, end * end - Math.min(flat, end - 0.02) ** 2)) - a[1]), /* (a long step: rather the heel behind comes up than the hips go down into a lunge) */ up = y0 < 0 ? -DOWN * (1 - Math.exp(y0 / DOWN)) : y0, w = there * Math.exp(-up / 0.008); (all += w), (sum += w * up), (most = Math.max(most, there)); }
    return { d, h, sh, ch, H, R, feet, Q0, own, rise: all > 0 ? (sum / all) * most : 0 };
  }
  /** `rise`, asked every fortieth of a second once and gone through softly: else every start and end of a stance shook them. */
  private rises = new Map<number, number>();
  private rise(t: number) { const at = (k: number) => { let v = this.rises.get(k); if (v === undefined) this.rises.set(k, (v = this.stance(k / 40).rise)); return v; }, u = t * 40, k = Math.floor(u), f = u - k, g = 1 - f; return (g * g * g * at(k - 1) + (3 * f * f * f - 6 * f * f + 4) * at(k) + (3 * g * g * g - 6 * g * g + 4) * at(k + 1) + f * f * f * at(k + 2)) / 6; }
  pose(t: number): Pose {
    // (first: what a recording does is told in one place that the next asking writes over)
    const up = this.rise(t), { d, h, sh, ch, H, R, feet, Q0, own } = this.stance(t), told = { thigh: [0, 0], knee: [0, 0], tilt: [0, 0] } as Pose["told"]; H[1] += up;
    const P: V3 = [0, BODY.stand, 0], at: V3 = [H[0], H[1] - BODY.stand, H[2]], stoop = 0.3 * this.careful, look = this.gaze?.(t), g = look?.much ?? 0, face: V3 = R(3)[0], yaw3 = Math.atan2(face[2], face[0]), up3 = Math.asin(clamp(face[1], -1, 1)), dw = look ? (look.right - yaw3) * g : 0, dp = look ? (look.up - up3) * g : 0;
    const pelvis = Q0, waist = swung(R(1), 0.12 * dw, 0.4 * stoop), chest = swung(R(2), 0.34 * dw, stoop - 0.1 * dp), headR = swung(R(3), dw, 0.35 * stoop - dp), wp = add(P, by(pelvis, [0, BODY.waist, 0])), cp = add(wp, by(waist, [0, BODY.chest - BODY.waist, 0])), np = add(cp, by(chest, [0, BODY.neck - BODY.chest, 0])), J = (p: V3, r: M3) => ({ p, r });
    const o: Pose = { at, yaw: h, pelvis: J(P, pelvis), waist: J(wp, waist), chest: J(cp, chest), head: J(np, headR), pack: J(cp, chest), thigh: [], shin: [], foot: [], toe: [], upper: [], fore: [], told } as unknown as Pose;
    for (const f of [0, 1] as const) {
      const q = feet[f], hip = add(P, by(pelvis, [0, 0, f ? -BODY.hip : BODY.hip])), dx = q.x - H[0], dz = q.z - H[2]; let ank: V3 = [sh * dx + ch * dz, q.y - at[1], ch * dx - sh * dz];
      // thigh and shin so that the ankle is there, bent about the knee as it was
      const T0 = R(4 + f), S0 = R(6 + f), e = sub(ank, hip), l = clamp(ease(len(e), own[f]), 0.15, LEG), n = norm(e), ax = Math.acos(clamp((BODY.thigh ** 2 + l * l - BODY.shin ** 2) / (2 * BODY.thigh * l), -1, 1)), knee0 = mul(T0[1], -1), n0 = norm(add(mul(T0[1], -BODY.thigh), mul(S0[1], -BODY.shin))), pole1 = sub(knee0, mul(n0, dot(knee0, n0))), pole0 = sub(pole1, mul(n, dot(pole1, n))), hinge = norm(add(mul(T0[2], 0.5), mul(S0[2], 0.5))), ahead = cross(n, hinge), pole = norm(add(mul(pole0, 1.2), mul(ahead, -0.12))), td = norm(add(mul(n, Math.cos(ax)), mul(pole, Math.sin(ax)))), knee = add(hip, mul(td, BODY.thigh)); ank = add(hip, mul(n, l)); const sd = norm(sub(ank, knee));
      (o.thigh as { p: V3; r: M3 }[]).push(J(hip, along(td, T0[2]))), (o.shin as { p: V3; r: M3 }[]).push(J(knee, along(sd, S0[2])));
      const w = q.yaw - h, fr = swung(swung(R(8 + f), 0, -q.slope), w), tr = swung(swung(R(10 + f), 0, -q.slope), w); (o.foot as { p: V3; r: M3 }[]).push(J(ank, fr)), (o.toe as { p: V3; r: M3 }[]).push(J(add(ank, by(fr, [BODY.ball, -0.069, 0])), tr));
      const kn = Math.acos(clamp(dot(td, sd), -1, 1)); (told.thigh[f] = (Math.atan2(td[0], -td[1]) * 180) / Math.PI), (told.knee[f] = (kn * 180) / Math.PI), (told.tilt[f] = (-Math.asin(clamp(fr[0][1], -1, 1)) * 180) / Math.PI);
    }
    for (const f of [0, 1] as const) {
      const s = f ? -1 : 1, side = f ? "left" : "right", sp = add(cp, by(chest, [BODY.shoulder[0], BODY.shoulder[1] - BODY.chest, s * BODY.shoulder[2]])), dress = (r: M3) => swung(r, 0.34 * dw, stoop - 0.1 * dp); let U = dress(R(12 + f)), F = dress(R(14 + f));
      const own = this.arms?.(t, side), hold = this.grip?.(t, side);
      if (own && own.much > 0) { const [sw, ou, be, tw] = own.arm.map((v) => (v * Math.PI) / 180), u: V3 = [Math.sin(sw), -Math.cos(sw) * Math.cos(ou), s * Math.cos(sw) * Math.sin(ou)], hi = norm(sub([0, 0, 1], mul(u, u[2]))), fd = norm(add(add(mul(u, Math.cos(be)), mul(cross(hi, u), Math.sin(be))), [0, 0, -s * Math.sin(tw) * Math.sin(be)])), hz = by(chest, [0, 0, 1]); (U = blend(U, along(by(chest, u), hz), own.much)), (F = blend(F, along(by(chest, fd), hz), own.much)); }
      if (hold && hold.much > 0) { const e = sub(hold.at, sp), l = clamp(len(e), 0.12, (BODY.upper + BODY.fore) * 0.995), n = norm(e), a = Math.acos(clamp((BODY.upper ** 2 + l * l - BODY.fore ** 2) / (2 * BODY.upper * l), -1, 1)), pole: V3 = [-0.6, -0.55, 0.55 * s], pp = norm(sub(pole, mul(n, dot(pole, n)))), u1 = norm(add(mul(n, Math.cos(a)), mul(pp, Math.sin(a)))), f1 = norm(sub(mul(n, l), mul(u1, BODY.upper))); (U = blend(U, along(u1, U[2]), hold.much)), (F = blend(F, along(f1, F[2]), hold.much)); }
      (o.upper as { p: V3; r: M3 }[]).push(J(sp, U)), (o.fore as { p: V3; r: M3 }[]).push(J(add(sp, by(U, [0, -BODY.upper, 0])), F));
    }
    return o;
  }
}
/** From one turn over to another. */
function blend(a: M3, b: M3, k: number): M3 { if (k >= 1) return b; const y = norm(add(mul(a[1], 1 - k), mul(b[1], k))), z0 = add(mul(a[2], 1 - k), mul(b[2], k)), z = norm(sub(z0, mul(y, dot(z0, y)))); return [cross(y, z), y, z]; }
