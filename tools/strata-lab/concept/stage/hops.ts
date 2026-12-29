// Small animals that hop: a rabbit, a squirrel. What one does is written down as a row of doings (`Hops`: it waits, shuffles on, sits up, runs, stops), and becomes one movement, as in
// steps.ts: each foot stays where it is put, and how it goes up and comes down follows from its weight and the pushes of its legs. Each run begins and ends in the same crouch, so any
// doing can follow any other. `climb` takes a squirrel off a branch and up a trunk.
import { clamp, lerp, norm, smooth, type V3 } from "../models/mesh";
import type { Build } from "./beasts";
import { acted, hump, ride, sprung, strides, through, toss, type Act, type Bearing, type Hold, type Holds, type Knot, type Legs, type Way } from "./steps";

type Mood = Partial<Bearing>;
const KEYS = ["pitch", "arch", "neck", "head", "tail", "ears", "curl"] as const;
export interface Hopper {
  build: Build;
  size: number;
  legs: Legs;
  /** How fast things fall (steps.ts, `Leaper.g`). */
  g: number;
  /** Crouched: how far before the middle of its body its hind and fore toes are, how high its back is (all at size 1), and how it holds itself. */
  rest: { hind: number; fore: number; y: number; mood: Required<Bearing> };
  /** Sitting up: how far back its body goes and how high its back is, and how it holds itself; where its fore feet hang (from their joint at rest, and up). */
  up: { back: number; y: number; mood: Mood; paws: [number, number] };
  /** Running: how far before its body its fore feet come down, how far past them its hind feet, how far its body is past those as they push off; how high its back is as it lands and as it leaves. */
  run: { land: number; past: number; reach: number; down: number; off: number };
  /** How wide it stands, of what it is built for. */
  wide?: number;
}
interface Piece { a: number; b: number; s: (t: number) => number; y: (t: number) => number; as?: (t: number) => number; ay?: (t: number) => number }

export class Hops {
  pieces: Piece[] = [];
  holds: Holds;
  knots: Record<string, Knot[]> = {};
  /** When it is out of sight. */
  gone = 1e9;
  private high = 0;
  private sitting = false;
  constructor(private o: Hopper, private way: Way, private land: (x: number, z: number) => number, public t: number, public s: number) {
    const { rest, size: k } = o;
    this.holds = [0, 1, 2, 3].map((i) => [{ on: -1e6, off: 1e6, ...this.place(i, s, (i < 2 ? rest.hind : rest.fore) + [0, 0.03, 0.03, -0.02][i]) }]) as Holds;
    this.high = this.under(s) + rest.y * k;
    this.hold(t, rest.mood);
  }
  private under(s: number) { const [x, z] = this.way.at(s); return this.land(x, z); }
  private place(i: number, s: number, before: number) { const { build: b, size: k, wide = 1 } = this.o; return { s: s + before * k, side: (i % 2 ? -1 : 1) * k * (i < 2 ? b.hind.z : b.fore.z) * wide }; }
  private hold(t: number, m: Mood, rate?: number) { for (const e of KEYS) if (m[e] !== undefined) { const l = (this.knots[e] ??= []), z = l[l.length - 1]; if (z && t - z[0] < 0.004) l[l.length - 1] = [t, m[e]!, e === "pitch" ? rate : undefined]; else l.push([t, m[e]!, e === "pitch" ? rate : undefined]); } }
  /** What it holds now, held to here. */
  private still(t: number) { for (const e of KEYS) { const l = this.knots[e]; if (l) l.push([Math.max(t, l[l.length - 1][0] + 0.004), l[l.length - 1][1], 0]); } }
  private lift(i: number, off: number, on: number, to: { s: number; side: number }, via?: Hold["via"]) { const l = this.holds[i]; l[l.length - 1].off = off; l.push({ on, off: 1e6, ...to, via }); }
  /** It stays where it is so long (s); `looks`: what it does with its head and ears meanwhile, each so long after it began. */
  wait(T: number, looks: [number, Mood][] = []) {
    const [a, s, y] = [this.t, this.s, this.high], s0 = this.sitting ? s - this.o.up.back * this.o.size : s;
    this.still(a);
    for (const [d, m] of looks) this.hold(a + d, m);
    this.pieces.push({ a, b: a + T, s: () => s0, y: () => y });
    this.t = a + T;
    this.still(this.t);
    return this;
  }
  /** Nibbling: its head goes a little up and down. */
  feed(T: number, seed = 0) {
    const { neck, head } = this.o.rest.mood, n = Math.max(1, Math.round(T / 0.42));
    return this.wait(T, Array.from({ length: n - 1 }, (_, i): [number, Mood] => { const u = Math.sin((i + 1) * 2.4 + seed); return [((i + 1) / n) * T, { neck: neck + 7 * u, head: head - 5 * u + 3 * Math.sin(i * 5.1 + seed), ears: this.o.rest.mood.ears! + 0.12 * Math.sin(i * 1.7 + seed) }]; }));
  }
  /** On by so much (m): its fore feet reach out one after the other, then its hind feet are brought up to them. */
  shuffle(by: number, T = 0.6) {
    const { rest, size: k } = this.o, a = this.t, s0 = this.s, s1 = s0 + by, y0 = this.high, y1 = this.under(s1) + rest.y * k, m = rest.mood, at = (u: number) => a + u * T;
    const s = through([[a, s0, 0], [at(0.36), s0 + 0.3 * by], [at(0.7), s0 + 0.82 * by], [at(1), s1, 0]]), y = through([[a, y0, 0], [at(0.34), lerp(y0, y1, 0.3) - 0.025 * k], [at(0.6), lerp(y0, y1, 0.6) + 0.05 * k], [at(1), y1, 0]]);
    this.still(a);
    this.hold(at(0.4), { pitch: m.pitch - 7, arch: m.arch - 9, neck: m.neck + 14 }), this.hold(at(0.66), { pitch: m.pitch - 3, arch: m.arch + 12 }), this.hold(at(1), m);
    [2, 3].forEach((i, n) => this.lift(i, at(0.02 + 0.1 * n), at(0.22 + 0.12 * n), this.place(i, s1, rest.fore + [0.03, -0.02][n])));
    [0, 1].forEach((i, n) => this.lift(i, at(0.44 + 0.03 * n), at(0.74 + 0.04 * n), this.place(i, s1, rest.hind + [0, 0.03][n])));
    this.pieces.push({ a, b: at(1), s, y });
    (this.t = at(1)), (this.s = s1), (this.high = y1);
    return this;
  }
  /** Up on its hind legs, in so long (s). */
  sit(T = 0.32, more: Mood = {}) {
    const { up, size: k } = this.o, a = this.t, s0 = this.s, y0 = this.high, y1 = this.under(s0) + up.y * k, s = through([[a, s0, 0], [a + T, s0 - up.back * k, 0]]), y = through([[a, y0, 0], [a + 0.16 * T, y0 - 0.02 * k], [a + 0.86 * T, y1 + 0.02 * k], [a + T * 1.15, y1, 0]]);
    this.still(a);
    this.hold(a + 0.2 * T, { neck: this.o.rest.mood.neck - 4 }), this.hold(a + T * 1.15, { ...up.mood, ...more });
    for (const i of [2, 3]) this.holds[i][this.holds[i].length - 1].off = a + 0.12 * T + 0.02 * (i - 2);
    this.pieces.push({ a, b: a + T * 1.15, s, y });
    (this.t = a + T * 1.15), (this.high = y1), (this.sitting = true);
    return this;
  }
  private paws(on: number) { return ([2, 3] as const).map((i): Hold["via"] => { const off = this.holds[i][this.holds[i].length - 1].off, D = on - off, [x, y] = this.o.up.paws, h = 0.02 * (i - 2); return [[Math.min(0.4, 0.24 / D), x + h, y - h], [Math.max(0.5, 1 - 0.14 / D), x + h, y - h - 0.02]]; }); }
  /** Down again on all fours. */
  down(T = 0.3) {
    const { up, rest, size: k } = this.o, a = this.t, s0 = this.s, y0 = this.high, y1 = this.under(s0) + rest.y * k, via = this.paws(a + 0.72 * T);
    this.still(a);
    // (it lets itself fall on to its fore feet, and they take it)
    this.hold(a + 0.72 * T, { pitch: rest.mood.pitch - 6, arch: rest.mood.arch - 6, neck: rest.mood.neck + 10 }), this.hold(a + T * 1.3, rest.mood);
    [2, 3].forEach((i, n) => this.lift(i, this.holds[i][this.holds[i].length - 1].off, a + 0.72 * T + 0.02 * n, this.place(i, s0, rest.fore + [0.03, -0.02][n]), via[n]));
    this.pieces.push({ a, b: a + T * 1.3, s: through([[a, s0 - up.back * k, 0], [a + 0.8 * T, s0 + 0.02 * k], [a + T * 1.3, s0, 0]]), y: through([[a, y0, 0], [a + 0.86 * T, y1 - 0.05 * k], [a + T * 1.3, y1, 0]]) });
    (this.t = a + T * 1.3), (this.high = y1), (this.sitting = false);
    return this;
  }
  /** It runs: for each bound, how fast (m/s) and how long it is in the air (s). `stop`: and stops in its crouch; or it is gone. */
  run(bounds: [number, number][], stop = false) {
    const { rest, up, run, size: k, g } = this.o, a = this.t, base = this.s, // (its body goes over the lie of the land; the bumps in it are for its legs)
      G = (s: number) => Math.max(this.under(s) - 0.05 * k, [-3, -2, -1, 0, 1, 2, 3].reduce((q, d) => q + (4 - Math.abs(d)) * this.under(s + d * 0.62 * k), 0) / 16), m = rest.mood, was = this.sitting, s0 = was ? base - up.back * k : base, y0 = this.high, lie: Mood = { ears: 0.08, curl: 0, tail: m.tail };
    let toe = base + rest.hind * k, leave = toe + run.reach * k;
    // where each comes down is where its speed brings it
    const at = bounds.map(([v, T]) => { const from = leave, land = from + v * T, fore = land + run.land * k, hind = fore + run.past * k; leave = hind + run.reach * k; return { v, T, from, land, fore, hind, leave, G0: G(toe), G1: G(fore), toe: ((h) => { const q = toe; toe = h; return q; })(hind) }; }),
      first = at[0], T0 = Math.max(0.15, (1.72 * (first.from - s0)) / first.v) + (was ? 0.08 : 0);
    // the first push, from its crouch
    const ps = ride({ T: T0, p0: s0, v0: 0, p1: first.from, v1: first.v, pushes: [hump(0, 0.72), hump(0.36, 1)] }), py = toss({ T: T0, y0, v0: 0, fly: first.T, to: first.G1 + run.down * k, g, rests: (u) => 1 - smooth(0.8, 1, u), push: hump(0.25, 1) });
    let [y1, vu] = py.end;
    this.still(a);
    this.hold(a + 0.42 * T0, { arch: m.arch + 8, neck: m.neck + 2, ears: 0.3, pitch: was ? 14 : m.pitch - 2 });
    this.pieces.push({ a, b: a + T0, s: (t) => ps.at(t - a), y: (t) => py.at(t - a), as: (t) => ps.gain(t - a), ay: (t) => py.gain(t - a) });
    if (was) { const via = this.paws(a + 0.4 * T0); void via; } else [2, 3].forEach((i, n) => (this.holds[i][this.holds[i].length - 1].off = a + (0.3 + 0.1 * n) * T0));
    [0, 1].forEach((i, n) => (this.holds[i][this.holds[i].length - 1].off = a + T0 - 0.012 * n));
    let t = a + T0;
    at.forEach((q, i) => {
      const o = t, l = o + q.T, last = i === at.length - 1, from1 = y1, up1 = vu, vd = vu - g * q.T, y2 = from1 + up1 * q.T - 0.5 * g * q.T * q.T, turn = -27 / q.T, tuck: Hold["via"] = [[0.2, -0.38, 0.2], [0.5, -0.3, 0.3], [0.78, 0.3, 0.2]], reach: Hold["via"] = [[0.35, -0.02, 0.26], [0.7, 0.2, 0.2]];
      this.pieces.push({ a: o, b: l, s: (u) => q.from + q.v * (u - o), y: (u) => from1 + up1 * (u - o) - 0.5 * g * (u - o) ** 2, ay: () => -g });
      this.hold(o, { pitch: 14, arch: -10, neck: 6, head: -4, ...lie }, turn), this.hold(l, { pitch: -13, arch: 0, neck: 12, head: 2 }, turn);
      if (!last || !stop) {
        const next = at[i + 1], v2 = next?.v ?? q.v, fly = next?.T ?? q.T, T2 = (2 * (q.leave - q.land)) / (q.v + v2), s = ride({ T: T2, p0: q.land, v0: q.v, p1: q.leave, v1: v2, pushes: [hump(0, 0.5), hump(0.44, 1)] }), y = toss({ T: T2, y0: y2, v0: vd, fly, to: (next?.G1 ?? G(q.leave + v2 * fly + run.land * k)) + run.down * k, g, rests: (u) => smooth(0, 0.2, u) * (1 - smooth(0.82, 1, u)), push: hump(0, 1, 1.1) });
        this.pieces.push({ a: l, b: l + T2, s: (u) => s.at(u - l), y: (u) => y.at(u - l), as: (u) => s.gain(u - l), ay: (u) => y.gain(u - l) });
        [2, 3].forEach((e, n) => this.lift(e, this.holds[e][this.holds[e].length - 1].off, l + 0.03 * n, { ...this.place(e, q.fore, 0.12 * n), side: this.place(e, 0, 0).side * 0.6 }, reach)), [2, 3].forEach((e, n) => (this.holds[e][this.holds[e].length - 1].off = l + (0.5 + 0.12 * n) * T2));
        [0, 1].forEach((e, n) => { this.lift(e, this.holds[e][this.holds[e].length - 1].off, l + (0.44 + 0.05 * n) * T2, { ...this.place(e, q.hind, 0.05 * n), side: this.place(e, 0, 0).side * 1.25 }, tuck); this.holds[e][this.holds[e].length - 1].off = l + T2 - 0.01 * n; });
        [y1, vu] = y.end;
        this.hold(l + 0.24 * T2, { arch: 14, neck: 0 }), this.hold(l + 0.56 * T2, { pitch: -4, arch: 32, neck: -6 });
        t = l + T2;
      } else {
        // it stops: its fore feet brake, its hind feet come in under it, and it sinks into its crouch
        const T2 = 0.3, end = q.land + Math.max(0.34 * k, 0.36 * q.v * T2), y3 = this.under(end) + rest.y * k, s = ride({ T: T2, p0: q.land, v0: q.v, p1: end, v1: 0, pushes: [hump(0, 0.7), hump(0.2, 1)] }), y = ride({ T: T2, p0: y2, v0: vd, p1: y3, v1: 0, g, rests: (u) => smooth(0, 0.2, u), pushes: [hump(0, 0.55), hump(0.3, 1)] });
        this.pieces.push({ a: l, b: l + T2, s: (u) => s.at(u - l), y: (u) => y.at(u - l), as: (u) => s.gain(u - l), ay: (u) => y.gain(u - l) });
        [2, 3].forEach((e, n) => { this.lift(e, this.holds[e][this.holds[e].length - 1].off, l + 0.02 * n, this.place(e, q.fore, 0.06 * n), reach); this.lift(e, l + (0.36 + 0.14 * n) * T2, l + (0.74 + 0.14 * n) * T2, this.place(e, end, rest.fore + [0.03, -0.02][n])); });
        [0, 1].forEach((e, n) => this.lift(e, this.holds[e][this.holds[e].length - 1].off, l + (0.5 + 0.08 * n) * T2, this.place(e, end, rest.hind + 0.03 * n), tuck));
        this.hold(l + 0.4 * T2, { pitch: -10, arch: 16, neck: -8 }), this.hold(l + T2 + 0.06, m);
        (t = l + T2), (this.s = end), (this.high = y3);
      }
    });
    if (was) for (const i of [2, 3]) { const l = this.holds[i], h = l[l.findIndex((q) => q.on > a)]; if (h) { const off = l[l.indexOf(h) - 1].off, D = h.on - off, [x, y] = up.paws; h.via = [[Math.min(0.3, 0.24 / D), x, y], [Math.max(0.34, (a + 0.35 * T0 - off) / D), x, y - 0.04], [Math.max(0.6, (a + T0 + 0.35 * first.T - off) / D), 0.0, 0.26], [Math.max(0.82, (a + T0 + 0.75 * first.T - off) / D), 0.2, 0.18]]; } }
    this.t = t;
    this.sitting = false;
    if (!stop) this.gone = t;
    return this;
  }
  /** All of it as one act. `busy`: when much happens (for `paced`, lizard.ts). */
  act() {
    if (this.sitting) { const via = this.paws(this.t + 400); [2, 3].forEach((i, n) => this.lift(i, this.holds[i][this.holds[i].length - 1].off, this.t + 400, this.place(i, this.s, this.o.rest.fore), via[n])); }
    const { size: k, build, legs } = this.o, P = this.pieces, t0 = P[0].a, t1 = P[P.length - 1].b, find = (t: number) => { let i = P.length - 1; while (i > 0 && P[i].a > t) i--; return P[i]; }, s = (t: number) => { const p = find(t); return p.s(clamp(t, p.a, p.b)); }, y = (t: number) => { const p = find(t); return p.y(clamp(t, p.a, p.b)); },
      as = (t: number) => { const p = find(t); return t >= p.a && t <= p.b ? (p.as?.(t) ?? 0) : 0; }, ay = (t: number) => { const p = find(t); return t >= p.a && t <= p.b ? (p.ay?.(t) ?? 0) : 0; }, lines = Object.fromEntries(Object.entries(this.knots).map(([e, l]) => [e, through(l.map((q, i) => (i === 0 || i === l.length - 1 ? [q[0], q[1], 0] : q) as Knot))])) as Record<string, (t: number) => number>,
      nod = sprung((t) => ((-0.8 * ay(t) + 0.5 * as(t)) / (0.6 * k)) * 26, t0 - 0.1, t1 + 0.6, 27, 0.45), sag = sprung((t) => ((-0.5 * ay(t)) / (0.6 * k)) * 26, t0 - 0.1, t1 + 0.6, 30, 0.5), flop = sprung((t) => (-0.05 * as(t) - 0.03 * ay(t)) * 26, t0 - 0.1, t1 + 0.6, 24, 0.3),
      // (it leans into its turns, as it must, or it would fall over)
      bent = (t: number) => { const v = (s(t + 0.03) - s(t - 0.03)) / 0.06, d = s(t), [a, b] = [this.way.go(d - 0.25), this.way.go(d + 0.25)], bend = (a[0] * b[1] - a[1] * b[0]) / 0.5; return clamp(Math.atan((v * v * bend) / this.o.g), -0.55, 0.55); },
      tilt = (t: number) => { let q = 0, w = 0; for (let j = -5; j <= 5; j++) { const g = 6 - Math.abs(j); (q += g * bent(t + j * 0.03)), (w += g); } return q / w; },
      act: Act = { build, size: k, legs, way: this.way, ground: this.land, s, high: y, holds: this.holds, tilt, lift: [0.07, 0.07], bearing: (t) => ({ pitch: lines.pitch(t), arch: lines.arch(t) + clamp(sag(t), -18, 18), neck: lines.neck(t) + clamp(nod(t), -24, 24), head: lines.head(t) - 0.4 * clamp(nod(t), -24, 24), tail: lines.tail(t), ears: clamp(lines.ears(t) + clamp(flop(t) * 0.05, -0.25, 0.25), 0, 1.05), curl: clamp(lines.curl(t)) }) };
    return { ...acted(act, 0.07), act, from: t0, to: t1, gone: this.gone, busy: P.filter((p) => p.as || p.s(p.a) !== p.s(p.b)).map((p): [number, number] => [p.a - 0.05, p.b + 0.12]), loads: (t: number): [number, number] => [as(t) / this.o.g, ay(t) / this.o.g + 1] };
  }
}

/** Off the end of a branch, on to a trunk and up round it, from the crouch in which `Hops` leaves it. In its own frame it climbs as it would run; its feet are on the bark. */
export function climb(o: Hopper, w: {
  /** Where on the branch it crouches (the bark under it), which way it faces (level), and when it goes. */
  from: V3; go: [number, number]; t: number; side: (i: number) => V3;
  /** The trunk: where it stands, and how thick it is at a height. Where on it it lands (the angle round it, from +x towards +z, and the height). */
  axis: [number, number]; radius: (y: number) => number; angle: number; y: number;
  /** How long it is in the air (s), how far round it goes for each metre (radians), and then: so far up (m) in so long (s), or 0 m: it stays. */
  fly: number; round: number; /** And no farther round than this (radians), then straight up. */ most?: number; then: [number, number][];
}) {
  const { build, size: k, rest, run, g, legs } = o, add = (a: V3, b: V3, q = 1): V3 => [a[0] + b[0] * q, a[1] + b[1] * q, a[2] + b[2] * q], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], go0: V3 = [w.go[0], 0, w.go[1]], up0: V3 = [0, 1, 0],
    // a place on the bark: so far up its way (m), so far to the side of it, so far off it
    bark = (q: number, side = 0, off = 0): { p: V3; go: V3; up: V3 } => { const M = w.most ?? 1e6, left = Math.exp(-Math.abs(w.round) * Math.max(0, q) / M), round = w.round * left, a = w.angle + (w.most ? Math.sign(w.round) * M * (1 - left) : w.round * q), y = w.y + q / Math.hypot(1, w.round * w.radius(w.y)), R = w.radius(y), a2 = a - side / R, out: V3 = [Math.cos(a2), 0, Math.sin(a2)], tan: V3 = [-Math.sin(a2), 0, Math.cos(a2)], go = norm([tan[0] * round * R, 1, tan[2] * round * R]); return { p: [w.axis[0] + (R + off) * out[0], y, w.axis[1] + (R + off) * out[2]], go, up: out }; },
    T0 = 0.22, m0 = add(w.from, up0, rest.y * k), m1 = add(add(w.from, go0, (rest.hind + run.reach) * k), up0, run.off * k), land = bark(0, 0, 0.44 * k), v0: V3 = [0, 1, 2].map((e) => (land.p[e] - m1[e] + (e === 1 ? 0.5 * g * w.fly ** 2 : 0)) / w.fly) as V3, v1: V3 = [v0[0], v0[1] - g * w.fly, v0[2]], push = [0, 1, 2].map((e) => ride({ T: T0, p0: m0[e], v0: 0, p1: m1[e], v1: v0[e], g: e === 1 ? g : 0, rests: (u) => 1 - smooth(0.8, 1, u), pushes: [hump(0, 0.68), hump(0.38, 1)] })),
    tOff = w.t + T0, tOn = tOff + w.fly, T1 = 0.24, near = ride({ T: T1, p0: 0.44 * k, v0: dot(v1, land.up), p1: 0.32 * k, v1: 0, pushes: [hump(0, 0.6), hump(0.25, 1)] }), slide = ride({ T: T1, p0: 0, v0: dot(v1, land.go), p1: 0.05, v1: 0, pushes: [hump(0, 0.7), hump(0.2, 1)] }), S: Knot[] = [[tOn + T1, 0.05, 0]];
  for (const [by, T] of w.then) { const [t, q] = S[S.length - 1], v = by / (T - 0.16); if (by === 0) S.push([t + T, q, 0]); else S.push([t + 0.16, q + 0.08 * v, v], [t + T - 0.16, q + by - 0.08 * v, v], [t + T, q + by, 0]); }
  const up = through(S), s = (t: number) => (t < tOn ? 0 : t < tOn + T1 ? slide.at(t - tOn) : up(t)), stride = 1.05 * k, st = strides(build, k, { stride: () => stride, duty: 0.56, offs: [0, 0.07, 0.5, 0.58], lift: [0.06, 0.06], before: [rest.hind + 0.04 - build.hind.at[0], rest.fore - build.fore.at[0]] }, (t) => up(Math.max(t, tOn + T1)), tOn + T1, S[S.length - 1][0] + 0.5, 0.02),
    turned = (t: number) => { const u = smooth(tOff - 0.05, tOn + 0.02, t), b = bark(s(t)), go = norm([0, 1, 2].map((e) => lerp(go0[e], b.go[e], u)) as V3), q = [0, 1, 2].map((e) => lerp(up0[e], b.up[e], u)) as V3; return { go, up: norm(add(q, go, -dot(q, go))) }; },
    frame = (t: number) => ({ ...turned(t), m: t < tOff ? ([0, 1, 2].map((e) => push[e].at(Math.max(0, t - w.t))) as V3) : t < tOn ? ([0, 1, 2].map((e) => m1[e] + v0[e] * (t - tOff) - (e === 1 ? 0.5 * g * (t - tOff) ** 2 : 0)) as V3) : bark(s(t), 0, t < tOn + T1 ? near.at(t - tOn) : 0.32 * k + 0.012 * k * Math.sin(st.phase(t) * 6.283)).p }),
    holds = [0, 1, 2, 3].map((i): Hold[] => {
      const first = tOn + (i < 2 ? 0.1 + 0.02 * i : 0.01 * (i - 2)), on = st.holds[i].filter((h) => h.off > tOn + T1 + 0.02), at = (h: Hold): Hold => ({ ...h, side: 0, at: bark(h.s, h.side * 1.15).p });
      return [{ on: -1e6, off: i < 2 ? tOff - 0.01 * i : w.t + (0.34 + 0.08 * (i - 2)) * T0, s: 0, side: 0, at: w.side(i) }, { ...at(on[0]), on: first, via: i < 2 ? [[0.25, -0.4, 0.2], [0.6, -0.1, 0.26]] : [[0.3, 0.05, 0.26], [0.7, 0.24, 0.22]] }, ...on.slice(1).map(at)];
    }) as Holds, m = rest.mood, K = { arch: through([[w.t, m.arch, 0], [w.t + 0.1, m.arch + 8], [tOff, -12], [tOn - 0.03, -8], [tOn + 0.1, 24], [tOn + T1, 10, 0]]), neck: through([[w.t, m.neck, 0], [tOff, 8], [tOn, 20], [tOn + 0.12, 6], [tOn + T1 + 0.1, 16, 0]]), head: through([[w.t, m.head, 0], [tOff, -6], [tOn + 0.2, 0, 0]]), curl: through([[w.t, m.curl, 0], [tOff, 0], [tOn, 0], [tOn + 0.3, 0.22, 0]]), pitch: through([[w.t, m.pitch, 0], [tOff, 6], [tOn, 4], [tOn + 0.14, -3], [tOn + 0.3, 0, 0]]) },
    speed = (t: number) => (s(t + 0.02) - s(t - 0.02)) / 0.04,
    act: Act = { build, size: k, legs, way: undefined as never, ground: () => 0, s, high: () => 0, frame, holds, lift: [0.06, 0.06], bearing: (t) => { const f = t > tOn + T1 ? clamp(speed(t) / 1.5) : 0, q = st.phase(t) * 6.283; return { pitch: K.pitch(t) + 5 * f * Math.sin(q + 0.6), arch: K.arch(t) + f * (5 + 13 * Math.cos(q + 0.5)), neck: K.neck(t) - 4 * f * Math.cos(q), head: K.head(t), tail: m.tail + 6 * f * Math.sin(q - 1), ears: 0.4, curl: clamp(K.curl(t) * (1 - 0.7 * f)) }; } };
  return { ...acted(act, 0.07), act, from: w.t, to: S[S.length - 1][0] + 0.2, off: tOff, on: tOn, aside: dot(v1, [land.go[1] * land.up[2] - land.go[2] * land.up[1], land.go[2] * land.up[0] - land.go[0] * land.up[2], land.go[0] * land.up[1] - land.go[1] * land.up[0]]) };
}
/** Times that overlap, joined (for `paced`). */
export const joined = (l: [number, number][]) => [...l].sort((a, b) => a[0] - b[0]).reduce<[number, number][]>((o, [a, b]) => { const z = o[o.length - 1]; if (z && a <= z[1] + 0.02) z[1] = Math.max(z[1], b); else o.push([a, b]); return o; }, []);
