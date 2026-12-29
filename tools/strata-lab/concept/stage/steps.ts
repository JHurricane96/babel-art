// How an animal moves when it has somewhere to put its feet. Its whole act (up to an edge, the crouch, the leap, down on a pillar and off
// again, and on at a walk) is one movement, not clips put end to end: its body goes along a way without a break in its speed; each foot has
// places on the ground, each from one moment to another, and stays there for as long; and its legs are worked out from the two. So nothing snaps
// and no foot slides. Drawn as poses beforehand, it is one clip of a herd (beasts.ts).
import { clamp, lerp, smooth, type V3 } from "../models/mesh";
import { SWUNG, bones, type Build, type Pose } from "./beasts";

const deg = Math.PI / 180, TAU = Math.PI * 2;

/** When, what, and how fast it changes there (left out: as its neighbours suggest, and never past them). */
export type Knot = [number, number, number?];
/** A smooth line through knots. Before the first and after the last it goes on as fast as it went there (0 if that is not said). */
export const through = (k: Knot[]) => {
  const n = k.length,
    d = k.slice(1).map((q, i) => (q[1] - k[i][1]) / (q[0] - k[i][0])),
    m = k.map((q, i) => q[2] ?? (i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  return (t: number) => {
    if (t <= k[0][0]) return k[0][1] + m[0] * (t - k[0][0]);
    if (t >= k[n - 1][0]) return k[n - 1][1] + m[n - 1] * (t - k[n - 1][0]);
    let i = 0;
    while (k[i + 1][0] < t) i++;
    const h = k[i + 1][0] - k[i][0], u = (t - k[i][0]) / h;
    return k[i][1] * (1 + 2 * u) * (1 - u) ** 2 + h * m[i] * u * (1 - u) ** 2 + k[i + 1][1] * u * u * (3 - 2 * u) + h * m[i + 1] * u * u * (u - 1);
  };
};

/** A way over the land: where it is `s` metres along it, and which way it goes there. */
export interface Way {
  at: (s: number) => [number, number];
  go: (s: number) => [number, number];
  long: number;
}
/** Through these places (x, z), round the corners in about `soft` metres; `zero`: the place from which it is counted (its number). */
export function way(pts: [number, number][], zero = 0, soft = 0.5): Way {
  const H = 0.05, line: [number, number][] = [];
  let s0 = 0;
  const raw: [number, number, number][] = [];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 40; k++) {
    const u = k / 40, q = (j: number) => pts[clamp(j, 0, pts.length - 1)], [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)], f = (e: 0 | 1) => 0.5 * (2 * b[e] + (c[e] - a[e]) * u + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * u * u + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * u ** 3), l = raw[raw.length - 1];
    raw.push([f(0), f(1), l ? l[2] + Math.hypot(f(0) - l[0], f(1) - l[1]) : 0]);
    if (i === zero && k === 0) s0 = raw[raw.length - 1][2];
  }
  const total = raw[raw.length - 1][2];
  for (let s = 0, i = 0; s <= total; s += H) { while (i < raw.length - 2 && raw[i + 1][2] < s) i++; const u = clamp((s - raw[i][2]) / Math.max(1e-6, raw[i + 1][2] - raw[i][2])); line.push([lerp(raw[i][0], raw[i + 1][0], u), lerp(raw[i][1], raw[i + 1][1], u)]); }
  const N = line.length, W = Math.round(soft / H), soften = (v: [number, number][]) => v.map((_, i): [number, number] => { let x = 0, z = 0, w = 0; for (let j = -W; j <= W; j++) { const k = clamp(i + j, 0, N - 1), g = 1 + Math.cos((Math.PI * j) / (W + 1)); (x += v[k][0] * g), (z += v[k][1] * g), (w += g); } return [x / w, z / w]; }),
    dir = soften(line.map((_, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; })),
    read = (v: [number, number][], s: number): [number, number] => { const q = (s + s0) / H, i = clamp(Math.floor(q), 0, N - 2), u = q - i; return [lerp(v[i][0], v[i + 1][0], u), lerp(v[i][1], v[i + 1][1], u)]; };
  return { at: (s) => read(line, s), go: (s) => { const g = read(dir, clamp(s, -s0, total - s0)), l = Math.hypot(...g); return [g[0] / l, g[1] / l]; }, long: total - s0 };
}

/** A foot on the ground: from when till when, how far along the way, and how far to the right of it. `via`: where it goes on the way there, as parts of
 * that time and places from under its own joint (forward, and up from the ground it stands on when it stands; at size 1). */
export interface Hold { on: number; off: number; s: number; side: number; via?: [number, number, number][]; /** The same in the body's own frame, from the joint (forward along the body, and up from its back; `leaper` turns it into `via`). */ tuck?: [number, number, number][]; /** Or just where it is in the world. */ at?: V3 }
/** Near and far hind foot, near and far fore foot. */
export type Holds = [Hold[], Hold[], Hold[], Hold[]];

export interface Gait {
  /** Metres of a whole stride at a speed (m/s, for the animal at its size). */
  stride: (v: number) => number;
  /** How much of a stride each foot is down, when in the stride each comes down, how high it is lifted (hind, fore; size 1), and how far before its joint it stands in the middle of its time. */
  duty: number;
  offs: [number, number, number, number];
  lift: [number, number];
  before: [number, number];
}
export const WALK = (size: number): Gait => ({ stride: (v) => size * (1.0 + 0.24 * Math.max(0, v / size - 1.1)), duty: 0.62, offs: [0, 0.5, 0.25, 0.75], lift: [0.075, 0.1], before: [-0.02, 0.03] });

/** The strides of a body that is `s(t)` along its way: how many it has made (`phase`), and the ground each foot has. */
export function strides(b: Build, size: number, g: Gait, s: (t: number) => number, from: number, to: number, phase0 = 0) {
  const H = 0.01, n = Math.ceil((to - from) / H), ph = [phase0], v = (t: number) => (s(t + 0.02) - s(t - 0.02)) / 0.04;
  for (let i = 0; i < n; i++) { const t = from + (i + 0.5) * H; ph.push(ph[i] + (Math.max(0, v(t)) * H) / g.stride(v(t))); }
  const phase = (t: number) => { const q = (t - from) / H; if (q <= 0) return phase0 + (v(from) * (t - from)) / g.stride(v(from)); if (q >= n) return ph[n] + (v(to) * (t - to)) / g.stride(v(to)); const i = Math.floor(q); return lerp(ph[i], ph[i + 1] ?? ph[i], q - i); },
    when = (p: number) => { if (p <= ph[0]) return from - ((ph[0] - p) * g.stride(v(from))) / Math.max(0.05, v(from)); if (p >= ph[n]) return to + ((p - ph[n]) * g.stride(v(to))) / Math.max(0.05, v(to)); let lo = 0, hi = n; while (lo < hi) { const m = (lo + hi) >> 1; if (ph[m] < p) lo = m + 1; else hi = m; } const a = ph[lo - 1] ?? ph[0]; return from + H * (lo - 1 + (ph[lo] > a ? (p - a) / (ph[lo] - a) : 1)); };
  const holds = [0, 1, 2, 3].map((i): Hold[] => {
    const L = i < 2 ? b.hind : b.fore, out: Hold[] = [];
    for (let k = Math.floor(ph[0]) - 2; k <= Math.ceil(ph[n]) + 2; k++) out.push({ on: when(k + g.offs[i]), off: when(k + g.offs[i] + g.duty), s: s(when(k + g.offs[i] + g.duty / 2)) + size * (L.at[0] + g.before[i < 2 ? 0 : 1]), side: size * L.z * 0.72 * (i % 2 ? -1 : 1) });
    return out;
  }) as Holds;
  return { phase, holds };
}
/** What it does with the rest of itself as it walks, by the stride. */
export const walking = (ph: number, tail: number) => ({ pitch: 0.9 * Math.sin((2 * ph + 0.1) * TAU), arch: 2 + 1.2 * Math.sin((2 * ph + 0.35) * TAU), neck: 3.5 * Math.cos((2 * ph + 0.05) * TAU), head: -2.5 * Math.cos((2 * ph - 0.02) * TAU), tail: tail + 4 * Math.sin(ph * TAU) }),
  bounce = (ph: number) => 0.011 * Math.cos((2 * ph + 0.28) * TAU);

/** How much lower than its build it carries itself, so that its legs can reach out (size 1). */
export const LOW = 0.055;
export type Bearing = Omit<Pose, "legs" | "rise" | "aside">;
export interface Act {
  build: Build;
  size: number;
  way: Way;
  ground: (x: number, z: number) => number;
  /** How far along its way the middle of its body is, and how high that is in the world. */
  s: (t: number) => number;
  high: (t: number) => number;
  bearing: (t: number) => Bearing;
  holds: Holds;
  lift?: [number, number];
  legs?: Legs;
  /** How far it leans over to its right (radians), as it must in a bend. */
  tilt?: (t: number) => number;
  /** Or where the middle of its body is, which way it faces and which way its back is, in the world: on a trunk, say. */
  frame?: (t: number) => { m: V3; go: V3; up: V3 };
}
/** How an animal's lower two leg bones lie (degrees, forward of hanging straight), for a leg that is bent so far (`fold`, 0 to 1), leans so far forward as a whole (`lean`) and stands so far
 * behind (`back`): on the ground, and off it. Hind, fore. */
export type Lower = (fold: number, lean: number, back: number) => { ground: [number, number]; air: [number, number] };
export type Legs = [Lower, Lower];
export const HOOVES: Legs = [
  (f, l, b) => ({ ground: [3 + 50 * f - 0.5 * b + l, 10 + 34 * f - 1.2 * b + 0.8 * l], air: [2 + 26 * f + l, -8 - 60 * f + 0.8 * l] }),
  (f, l, b) => ({ ground: [2 - 6 * f - 0.3 * b + l, 14 + 44 * f - 1.1 * b + 0.8 * l], air: [-6 - 96 * f + l, -10 - 150 * f + 0.8 * l] }),
];
/** Paws: toes flat on the ground, a hock over them. */
export const PAWS: Legs = [
  (f, l, b) => ({ ground: [2 + 44 * f - 0.5 * b + l, 64 - 2.1 * b], air: [4 + 26 * f + l, 6 - 60 * f + 0.7 * l] }),
  (f, l, b) => ({ ground: [2 - 4 * f - 0.2 * b + l, 60 - 1.9 * b], air: [-8 - 88 * f + l, -4 - 120 * f + 0.7 * l] }),
];
/** A hare's, or a squirrel's: long hind feet that lie flat to the heel, till they push. */
export const LONGFEET: Legs = [
  (f, l, b) => ({ ground: [24 + 62 * f - 0.9 * b + 0.5 * l, 88 - 2.4 * b], air: [16 + 60 * f + 0.8 * l, 26 - 50 * f + 0.8 * l] }),
  (f, l, b) => ({ ground: [2 - 2 * f + 0.8 * l, 78 - 1.6 * b], air: [4 - 60 * f + l, 20 - 90 * f + l] }),
];
type Frame = (t: number) => { m: V3; go: V3; up: V3 };
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const framed = (a: Act): Frame => a.frame ?? ((t) => { const s = a.s(t), [x, z] = a.way.at(s), [gx, gz] = a.way.go(s), q = a.tilt?.(t) ?? 0; return { m: [x, a.high(t), z], go: [gx, 0, gz], up: [-gz * Math.sin(q), Math.cos(q), gx * Math.sin(q)] }; });
const placed = (a: Act, h: Hold): V3 => { if (h.at) return h.at; const [x, z] = a.way.at(h.s), [gx, gz] = a.way.go(h.s), p: [number, number] = [x - gz * h.side, z + gx * h.side]; return [p[0], a.ground(...p), p[1]]; };
/** The same feet, each let go when its leg can follow no farther, and set down no sooner than it can be reached; and none quicker from one place to the next than `quick` (s). */
function reached(a: Act, own: (p: V3, t: number) => V3, quick: number): Holds {
  const { build: b } = a;
  return a.holds.map((l, k) => {
    const L = k < 2 ? b.hind : b.fore, most = 0.98 * (L.len.reduce((s, v) => s + v, 0) + 0.8 * L.r[3][1]), side = k % 2 ? -1 : 1,
      out = l.map((h): Hold => { let { on, off } = h, mid = (on + off) / 2; if (off - on > 4) return h; const p = placed(a, h), can = (t: number) => { const { B } = bones(b, { ...a.bearing(t), rise: 0 }), j = B(L.at[0], L.at[1], L.z * side), q = own(p, t); return Math.hypot(q[0] - j[0], q[1] - j[1]) <= most; }; for (let t = mid; t <= off; t += 0.01) if (!can(t)) { off = Math.max(mid - 0.02, t - 0.01); break; } for (let t = mid; t >= on; t -= 0.01) if (!can(t)) { on = Math.min(mid - 0.03, t + 0.01); break; } return { ...h, on, off }; });
    for (let i = 0; i < out.length - 1; i++) { const gap = out[i + 1].on - out[i].off, need = Math.max(quick, Math.min(2 * quick, Math.abs(out[i + 1].s - out[i].s) / 4.2)); if (gap < need) { const m = (need - gap) / 2; (out[i].off = Math.max(out[i].on + 0.05, out[i].off - m)), (out[i + 1].on = Math.min(out[i + 1].off - 0.05, out[i + 1].on + m)); } }
    return out;
  }) as Holds;
}
/** Where it is and how it holds itself at any moment of its act. `quick`: the least time a foot takes from one place to the next (s; less for small animals). */
export function acted(given: Act, quick = 0.17) {
  const { build: b, size } = given, frame = framed(given), lower = given.legs ?? HOOVES,
    /** A place in the world, in the animal's own frame at size 1. */
    own = (p: V3, t: number): V3 => { const { m, go, up } = frame(t), q: V3 = [p[0] - m[0], p[1] - m[1], p[2] - m[2]]; return [dot(q, go) / size, dot(q, up) / size + b.back, dot(q, cross(go, up)) / size]; },
    a = { ...given, holds: reached(given, own, quick) }, places = a.holds.map((l) => l.map((h) => placed(a, h))),
    rate = (p: V3, t: number): V3 => { const h = 0.004, u = own(p, t + h), w = own(p, t - h); return [0, 1, 2].map((k) => (u[k] - w[k]) / (2 * h)) as V3; },
    /** Where a foot is, and how much it is on the ground (0 to 1). */
    foot = (k: number, t: number): { at: V3; down: number } => {
      const l = a.holds[k], P = places[k], L = k < 2 ? b.hind : b.fore;
      let i = l.length - 1;
      while (i > 0 && l[i].on > t) i--;
      if (t <= l[i].off || i === l.length - 1) return { at: own(P[i], t), down: 1 };
      const [t0, t1] = [l[i].off, l[i + 1].on], h = t1 - t0, [p0, p1, v0, v1] = [own(P[i], t0), own(P[i + 1], t1), rate(P[i], t0), rate(P[i + 1], t1)],
        via = l[i + 1].via?.map(([u, x, up]): [number, number, number, number] => [t0 + u * h, L.at[0] + x, up, L.z * (k % 2 ? -1 : 1) * 0.85]) ?? [[t0 + 0.46 * h, lerp(p0[0], p1[0], 0.52), Math.max(p0[1], p1[1]) + (a.lift ?? [0.075, 0.1])[k < 2 ? 0 : 1] * (h > 0.9 ? 2.1 : 1), // (a foot that stays off the ground so long is held up)
          lerp(p0[2], p1[2], 0.5)]],
        along = (e: 0 | 1 | 2) => through([[t0, p0[e], v0[e]], ...via.map((q): Knot => [q[0], q[e + 1]]), [t1, p1[e], v1[e]]])(t), soft = Math.min(0.13, h * 0.45);
      return { at: [along(0), along(1), along(2)], down: Math.max(1 - (t - t0) / soft, 1 - (t1 - t) / soft, 0) };
    };
  const pose = (t: number): Pose => {
    const w = a.bearing(t), { B, lean } = bones(b, { ...w, rise: 0 }), aside: number[] = [],
      legs = [0, 1, 2, 3].map((k) => {
        const L = k < 2 ? b.hind : b.fore, side = k % 2 ? -1 : 1, f = foot(k, t), j = B(L.at[0], L.at[1], L.z * side), len = [...L.len], long = len.reduce((s, v) => s + v, 0), g = smooth(0, 1, f.down);
        len[3] += 0.8 * L.r[3][1]; // (to the hoof's end)
        aside.push(f.at[2] - L.z * side);
        // (no farther than it can reach, coming to that softly: a leg drawn quite straight has no way to say how it would bend)
        const rx = f.at[0] - j[0], ry = j[1] - f.at[1], wide = Math.hypot(rx, ry), most = len.reduce((s, v) => s + v, 0) * 0.99, knee = most * 0.94, far = wide < knee ? wide : knee + (most - knee) * (1 - Math.exp(-(wide - knee) / (most - knee))), dx = (rx * far) / wide, dy = (ry * far) / wide, fold = clamp((long + 0.03 - far) / (0.6 * long), 0, 1.15), th = Math.atan2(dx, dy) / deg, behind = Math.max(0, -th - 6),
          // how its lower two bones lie, for a leg that is so far bent: on the ground, and off it
          { ground, air } = lower[k < 2 ? 0 : 1](fold, th, behind),
          want = ground.map((v, i) => lerp(air[i], v, g) * deg), most2 = (len[0] + len[1]) * 0.992,
          // the place the upper two must reach then; if that is too far, the lower two give way towards the straight line, just enough
          at = (u: number) => { const [c, d] = want.map((v) => lerp(v, th * deg, u)), x = dx - len[3] * Math.sin(d) - len[2] * Math.sin(c), y = dy - len[3] * Math.cos(d) - len[2] * Math.cos(c); return { c, d, x, y, r: Math.hypot(x, y) }; };
        let to = at(0);
        if (to.r > most2) { let lo = 0, hi = 1; for (let n = 0; n < 24; n++) { const m = (lo + hi) / 2; if (at(m).r > most2) lo = m; else hi = m; } to = at(hi); }
        // (a hinge that opens one way only: a knee forward, an elbow back)
        const r = clamp(to.r, Math.abs(len[0] - len[1]) + 0.02, most2), line = Math.atan2(to.x, to.y), bend = Math.acos(clamp((len[0] ** 2 + r * r - len[1] ** 2) / (2 * len[0] * r), -1, 1)) * (k < 2 ? 1 : -1), a0 = line + bend, kx = to.x * (r / to.r) - len[0] * Math.sin(a0), ky = to.y * (r / to.r) - len[0] * Math.cos(a0), q = [a0, Math.atan2(kx, ky), to.c, to.d];
        const swing = w.pitch * deg + lean(L.at[0]);
        return q.map((v, i) => (v - swing * SWUNG[i]) / deg);
      }) as Pose["legs"];
    return { ...w, rise: 0, legs, aside };
  };
  return {
    pose,
    holds: a.holds,
    foot,
    own,
    places,
    /** The ground under it (its own height below its middle) and which way it faces: what a herd is told (beasts.ts, `Now`). */
    root: (t: number): { p: V3; go: V3; up: V3 } => { const { m, go, up } = frame(t), d = b.back * size; return { p: [m[0] - up[0] * d, m[1] - up[1] * d, m[2] - up[2] * d], go, up }; },
  };
}

/** How hard the ground must push for a body to come from one place and speed to another in a time: so its weight shows, for it can only stop, turn and rise by leaning on its legs, and
 * how far it sinks and how long it takes is what comes of that, not what is drawn. `rests`: how much of its weight it stands on (0 in the air, 1 at rest) over the time (0 to 1); `pushes`: two
 * more pushes, as shapes over the time; how strong each is is worked out. Without `p1` only the speed is asked for, and the first push; or say what each push `adds` to its speed. Gives its place at a moment (s from the start), and what
 * it gains in speed (m/s2). */
export function ride(o: { T: number; p0: number; v0: number; p1?: number; v1: number; g?: number; rests?: (u: number) => number; adds?: [number, number]; pushes: [(u: number) => number, (u: number) => number] }) {
  const N = Math.max(8, Math.ceil(o.T * 480)), h = o.T / N, G = o.g ?? 0, own = (u: number) => -G + G * (o.rests?.(u) ?? 1), sums = [own, ...o.pushes].map((f) => { let v = 0, p = 0; for (let i = 0; i < N; i++) { const q = f((i + 0.5) / N); (p += v * h + 0.5 * q * h * h), (v += q * h); } return { v, p }; }),
    dv = o.v1 - o.v0 - sums[0].v, dp = o.p1 === undefined ? 0 : o.p1 - o.p0 - o.v0 * o.T - sums[0].p, D = sums[1].v * sums[2].p - sums[2].v * sums[1].p, [A, C] = o.adds ? o.adds.map((q, i) => q / sums[i + 1].v) : o.p1 === undefined ? [dv / sums[1].v, 0] : [(dv * sums[2].p - sums[2].v * dp) / D, (sums[1].v * dp - sums[1].p * dv) / D],
    gain = (u: number) => own(u) + A * o.pushes[0](u) + C * o.pushes[1](u), line = [[o.p0, o.v0]];
  for (let i = 0; i < N; i++) { const [p, v] = line[i], q = gain((i + 0.5) / N); line.push([p + v * h + 0.5 * q * h * h, v + q * h]); }
  return { T: o.T, at: (t: number) => { const q = clamp(t / h, 0, N), i = Math.min(N - 1, Math.floor(q)), u = (q - i) * h, [p, v] = line[i]; return p + v * u + 0.5 * gain((i + 0.5) / N) * u * u; }, gain: (t: number) => gain(clamp(t / o.T)), end: line[N] };
}
/** One push, as hard as the next leap needs: from a height and speed (`y0`, `v0`) in the time `T` its feet are down, so that it then flies for `fly` seconds and comes down at the height `to`. How high it is as it
 * leaves is what comes of it. */
export function toss(o: { T: number; y0: number; v0: number; fly: number; to: number; g: number; rests: (u: number) => number; push: (u: number) => number }) {
  const at = (add: number) => ride({ T: o.T, p0: o.y0, v0: o.v0, v1: 0, g: o.g, rests: o.rests, adds: [add, 0], pushes: [o.push, hump(0, 1)] }), miss = (add: number) => { const [p, v] = at(add).end; return p + v * o.fly - 0.5 * o.g * o.fly ** 2 - o.to; }, a = miss(0), b = miss(1);
  return at(Math.max(0, a / (a - b)));
}
/** A push that grows and dies away between two moments of a time. */
export const hump = (from: number, to: number, sharp = 1.35) => (u: number) => (u <= from || u >= to ? 0 : Math.sin((Math.PI * (u - from)) / (to - from)) ** sharp);
/** Legs that take up a fall and push off again. They can only give so much (`deep`, m below where it stands): so how long they take to stop it, and how hard, follows from how fast it comes and
 * how long they are. `y0`, `y1`: where it is over its stand as it comes and as it goes; `rest`: how long it stays down between (s). */
export function bear(o: { y0: number; v0: number; y1: number; v1: number; deep: number; rest: number; g: number; /** It goes down of itself first, in this time, and is not falling. */ lower?: number; /** It is up again and stands after this time, and does not push off. */ rise?: number }) {
  const at = (c: number) => {
    const t1 = o.lower ?? (c * 2 * (o.deep + o.y0)) / -o.v0, t2 = o.rise ?? (c * 2 * (o.deep + o.y1)) / o.v1, T = t1 + o.rest + t2, a = t1 / T, b = 1 - t2 / T,
      y = ride({ T, p0: o.y0, v0: o.v0, p1: o.y1, v1: o.v1, g: o.g, rests: (u) => (o.lower ? 1 : smooth(0, a * 0.7, u)) * (o.rise ? 1 : 1 - smooth(1 - (1 - b) * 0.4, 1, u)), pushes: [hump(0, a + 0.02, o.lower ? 1.6 : 1.2), hump(b - 0.02, 1, 1.2)] });
    let low = 1e9;
    for (let i = 0; i <= 80; i++) low = Math.min(low, y.at((i / 80) * T));
    return { y, T, t1, t2, a, b, low };
  };
  let lo = 0.35, hi = 2.6;
  for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (-at(m).low > o.deep) hi = m; else lo = m; }
  return at(lo);
}
/** What hangs on a body and is thrown about by it: how far it is from where it is held (starting at rest), given what drives it (per s2), how fast it swings (per s) and how soon it is still. */
export function sprung(drive: (t: number) => number, from: number, to: number, w: number, still: number) {
  const h = 1 / 240, N = Math.ceil((to - from) / h), q = [0];
  for (let i = 0, x = 0, v = 0; i < N; i++) { v += (drive(from + i * h) - w * w * x - 2 * still * w * v) * h; x += v * h; q.push(x); }
  return (t: number) => { const u = clamp((t - from) / h, 0, N - 1), i = Math.floor(u); return lerp(q[i], q[i + 1], u - i); };
}

/** An animal that walks up to an edge (0 on its way), gathers itself, goes over from perch to perch, and walks on. On each perch it has to stop its fall and most of its speed before it can push off again. */
export interface Leaper {
  build: Build;
  size: number;
  way: Way;
  ground: (x: number, z: number) => number;
  /** Where its fore feet come down, metres along: each perch, and last the place where it runs out. */
  perches: number[];
  /** Seconds in the air; how slow it gets on a perch before it pushes off again, its speed before and after (m/s). */
  fly: number;
  slow: number;
  before: number;
  after: number;
  /** How fast things fall (9.8 m/s2). More for an animal drawn over its size, or filmed slowed down, or it seems to float: 9.8 times how much too large, over the square of how much too slow. */
  g?: number;
  /** How far its legs give as it comes down (of its size). */
  give?: number;
  /** It is standing at first (`before` is 0): its feet stay where they are till it leaps. */
  stands?: boolean;
  /** Its way up to the leap, if not at an even speed: knots of when and how far, before the last one, where it begins to crouch; and what it does after it is down, from there (seconds, metres, m/s). */
  into?: Knot[];
  out?: Knot[];
  /** How much lower it carries itself on its way (m). */
  low?: (t: number) => number;
  lift?: [number, number];
  /** What else it does with itself, before and after (added; `ears` and `curl` as they are). */
  mood?: (t: number) => Partial<Bearing>;
  /** How far nose up it goes up and comes down (degrees). */
  tilts?: [number, number];
  /** It gathers itself for the leap in this long (s), from this much lower than it stands (m): one sinking, on from how low it came. */
  gather?: number;
  /** How deep that is (of its size). */
  deep?: number;
  sunk?: number;
  /** How far over its stand its body still is as its fore feet touch at last (m): high, if it comes down steeply on straight legs. */
  alight?: number;
  /** What its last leap looks like, where the plain one is too stiff: its back, neck, head and tail by the part of the time it is in the air (0 to 1); where it carries its feet, from the joint along its body; and what it
   * does as it comes down (seconds from then). */
  air?: { arch: [number, number][]; neck: [number, number][]; head: [number, number][]; tail: [number, number][]; fore: [number, number, number][]; hind: [number, number, number][]; down: { pitch: [number, number][]; arch: [number, number][]; neck: [number, number][]; head: [number, number][]; tail: [number, number][] } };
  /** It comes to a stop so much farther on than where its fore feet first came down (m): its hind feet swing in under it, and its fore feet, which step on (`swing` seconds in the air), stop it there. */
  past?: number;
  swing?: number;
  /** What its fore feet do after it is down for good, in place of walking on. */
  paws?: [Hold[], Hold[]];
  legs?: Legs;
  gait?: Gait;
  phase0?: number;
  /** It stands at the edge this long first, leans out, and thinks better of it, twice. */
  doubts?: number;
  tail?: number;
}
/** Its act: 0 is when it leaves the first edge. `from` to `to`: what is not walking. `phase`: its stride, all along. `loads`: how much of its weight its feet carry. */
export function leaper(o: Leaper) {
  const { build: b, size: k, way: w, fly: T } = o, GR = o.g ?? 9.8, B = (b.back - LOW) * k, doubt = o.doubts ?? 0, h0 = -0.55 - 0.24 * k, go0 = h0 + 0.84 * k, under = (s: number) => { const [x, z] = w.at(s); return o.ground(x, z); },
    soft = (s: number) => [-0.5, -0.25, 0, 0.25, 0.5].reduce((q, d) => q + under(s + d * k), 0) / 5, n = o.perches.length, tail = o.tail ?? -58,
    lands = o.perches.map((p) => p - 0.66 * k), leaves = [go0, ...o.perches.map((p) => p + 0.82 * k)], vf = lands.map((s, i) => (s - leaves[i]) / T),
    G = [under(h0), ...o.perches.map((p) => Math.max(under(p - 0.1), under(p + 0.1)))], RISE = 0.13 * k, over = (i: number) => (i === n - 1 ? o.alight : undefined) ?? 0.04 * k, up = lands.map((_, i) => (G[i + 1] + over(i) - G[i] - RISE + 0.5 * GR * T * T) / T),
    // the crouch and the push; what it does on each perch: the fore legs stop it, the hind legs send it on; and the last landing. Height first: that says how long each takes
    sunk = o.sunk ?? 0, crouch = bear({ y0: -sunk, v0: 0, y1: RISE, v1: up[0], deep: (o.deep ?? (o.gather ? 0.36 : 0.27)) * k, rest: 0.02, g: GR, lower: o.gather ?? (doubt || o.stands ? 0.3 : 0.38) }), Dg = crouch.T, idle = doubt ? 0 : Math.min(0.4, o.before),
    push = ride({ T: Dg, p0: 0, v0: doubt ? 0 : o.before, v1: vf[0], pushes: [hump(0, crouch.a), hump(crouch.b - 0.04, 1)], adds: [idle - (doubt ? 0 : o.before), vf[0] - idle] }), s0 = go0 - push.end[0],
    // (how long it stays down on a perch is what is left of the way over it, at its slowest)
    bears = lands.slice(0, -1).map((_, i) => { const on = (rest: number, deep = 0.32 * k) => bear({ y0: 0.04 * k, v0: up[i] - GR * T, y1: RISE, v1: up[i + 1], deep, rest, g: GR }), q = on(0.1), short = (2 * (leaves[i + 1] - lands[i])) / (vf[i] + vf[i + 1]);
      // (at a run it is over its feet before it can sink so far: it gives less, and pushes the harder)
      if (on(0.01).T > short * 1.04 && o.slow > 0.75 * vf[i]) return { y: ride({ T: short, p0: 0.04 * k, v0: up[i] - GR * T, p1: RISE, v1: up[i + 1], g: GR, rests: (u) => smooth(0, 0.2, u) * (1 - smooth(0.82, 1, u)), pushes: [hump(0, 0.62), hump(0.36, 1)] }), T: short, t1: 0.4 * short, t2: 0.45 * short, a: 0.4, b: 0.55, low: 0 };
      return on(clamp((leaves[i + 1] - lands[i] - 0.5 * q.t1 * (vf[i] + o.slow) - 0.5 * q.t2 * (vf[i + 1] + o.slow)) / o.slow, 0.02, 0.3)); }),
    goes = bears.map((q, i) => ride({ T: q.T, p0: lands[i], v0: vf[i], p1: leaves[i + 1], v1: vf[i + 1], pushes: [hump(0, q.a + 0.1), hump(q.b - 0.06, 1)] })),
    down = bear({ y0: over(n - 1), v0: up[n - 1] - GR * T, y1: 0, v1: 0, deep: (o.give ?? 0.32) * k, rest: 0.03, g: GR, rise: 0.5 }), Dz = down.T, stops = o.after === 0, v2 = stops ? 0 : Math.max(o.after * 1.5, 0.38 * vf[n - 1]), slows = ride({ T: Dz, p0: lands[n - 1], v0: vf[n - 1], p1: stops ? o.perches[n - 1] - 0.36 * k + (o.past ?? 0) : undefined, v1: v2, pushes: [hump(0, stops ? 0.4 : 0.75), hump(stops ? 0.2 : 0, 1)] }),
    // when it comes down (L) and goes up again (O)
    O = bears.reduce((l, q) => [...l, l[l.length - 1] + T + q.T], [0]), L = O.map((t) => t + T), end = L[n - 1];
  const S: Knot[] = [], Y: Knot[] = [], P: Knot[] = [], A: Knot[] = [], N: Knot[] = [], H: Knot[] = [], F: Knot[] = [], holds: Holds = [[], [], [], []], side = (i: number, narrow = 0.75) => (i % 2 ? -1 : 1) * k * (i < 2 ? b.hind.z : b.fore.z) * narrow, turns = ((o.tilts?.[1] ?? -16) - (o.tilts?.[0] ?? 20)) / T; // (in the air it turns at an even rate: nothing is there to change it)
  // up to the edge
  if (doubt) {
    const st = -0.42 * k, t0 = -Dg - doubt; // (its body when it stands with its toes at the edge)
    S.push([t0 - 1.0, st - 0.55 * o.before, o.before], [t0, st, 0], [t0 + doubt * 0.2, st + 0.13 * k], [t0 + doubt * 0.42, st - 0.12 * k], [t0 + doubt * 0.62, st + 0.1 * k], [-Dg, s0, 0]);
    Y.push([t0 - 1.0, G[0] + B, 0], [t0, G[0] + B, 0], [t0 + doubt * 0.2, G[0] + B - 0.09 * k], [t0 + doubt * 0.42, G[0] + B], [t0 + doubt * 0.62, G[0] + B - 0.06 * k], [-Dg, G[0] + B, 0]);
    P.push([t0 - 0.6, 0, 0], [t0 + doubt * 0.2, -9], [t0 + doubt * 0.42, 5], [t0 + doubt * 0.62, -6]);
    A.push([t0 - 0.6, 2, 0], [t0 + doubt * 0.2, 6], [t0 + doubt * 0.42, 8], [t0 + doubt * 0.62, 5]);
    N.push([t0 - 0.6, 0, 0], [t0 + doubt * 0.2, -52], [t0 + doubt * 0.42, 12], [t0 + doubt * 0.62, -40]);
    H.push([t0 - 0.6, 0, 0], [t0 + doubt * 0.2, 14], [t0 + doubt * 0.42, -8], [t0 + doubt * 0.62, 10]);
    F.push([t0 - 0.6, tail, 0], [t0 + doubt * 0.3, tail + 30], [t0 + doubt * 0.5, tail + 12]);
    const lift = [t0 + doubt * 0.33, t0 + doubt * 0.5];
    holds[2].push({ on: t0 - 0.3, off: lift[0], s: -0.02, side: side(2, 1) }, { on: lift[0] + 0.24, off: -0.8 * crouch.t2, s: -0.07 * k, side: side(2, 1) });
    holds[3].push({ on: t0 - 0.16, off: lift[1], s: 0.03, side: side(3, 1) }, { on: lift[1] + 0.24, off: -0.6 * crouch.t2, s: 0.02, side: side(3, 1) });
    holds[0].push({ on: t0 - 0.22, off: -doubt * 0.36 - Dg, s: st - 0.52 * k, side: side(0, 1) }, { on: -doubt * 0.36 - Dg + 0.24, off: -0.015, s: h0 - 0.03 * k, side: side(0) });
    holds[1].push({ on: t0 - 0.05, off: -doubt * 0.2 - Dg, s: st - 0.4 * k, side: side(1, 1) }, { on: -doubt * 0.2 - Dg + 0.22, off: 0, s: h0 + 0.05 * k, side: side(1) });
  } else {
    if (o.into) S.push(...o.into.map(([t, q, v]): Knot => [t, s0 + q, v]), [-Dg, s0, o.before]);
    else S.push([-Dg - 1, s0 - o.before, o.before], [-Dg, s0, o.before]);
    Y.push([-Dg - 1, G[0] + B - sunk, 0], [-Dg, G[0] + B - sunk, 0]);
    for (const [q, v] of [[P, 0], [A, 2], [N, 0], [H, 0], [F, tail]] as [Knot[], number][]) q.push([-Dg - 0.3, v, 0]);
    // (a low dart starts farther back: its fore feet stand under its shoulders, not out at the edge)
    const set = o.deep === undefined ? [-0.16, -0.04] : [0.1, 0.24].map((e) => Math.min(-0.04, s0 + k * (b.fore.at[0] + e)));
    holds[2].push({ on: -0.64, off: -0.72 * crouch.t2, s: set[0], side: side(2, 0.9) });
    holds[3].push({ on: -0.5, off: -0.58 * crouch.t2, s: set[1], side: side(3, 0.9) });
    holds[0].push({ on: -0.54, off: -0.02, s: h0 - 0.05 * k, side: side(0) });
    holds[1].push({ on: -0.4, off: 0, s: h0 + 0.05 * k, side: side(1) });
    if (o.stands) holds.forEach((l, i) => { const L = i < 2 ? b.hind : b.fore, place = { on: -1e6, s: s0 + k * (L.at[0] + [-0.05, 0.07, 0.05, -0.04][i]), side: side(i, 1) }; if (i < 2) l.unshift({ ...place, off: l[0].on - 0.2 }); else l[0] = { ...place, off: l[0].off }; });
  }
  // (it looks where it will land, sinks back on its hind legs with its head low, and throws its head and chest up as it pushes)
  P.push([-1.15 * crouch.t2, -6]), A.push([-0.95 * crouch.t2, 25]), N.push([-1.2 * crouch.t2, -24]), H.push([-1.2 * crouch.t2, 7]), F.push([-1.1 * crouch.t2, tail + 40]);
  const walkFrom = doubt ? -Dg - doubt - 0.6 : -Dg - 0.35, [tiltUp, tiltDown] = o.tilts ?? [20, -16];
  const bears_ = (i: number, c: number) => (i < bears.length ? c * bears[i].t2 : 0.32 - 0.1 * (0.95 - c));
  O.forEach((t, i) => {
    const l = L[i], p = o.perches[i], last = i === n - 1, Ts = last ? 0.62 : bears[i].T, next = l + Ts;
    P.push([t, tiltUp, turns], [l, tiltDown, turns]);
    const own = last ? o.air : undefined, flown = (q: Knot[], v: [number, number][]) => q.push(...v.map(([u, x]): Knot => [t + u * T, x]));
    if (own) flown(A, own.arch), flown(N, own.neck), flown(H, own.head), flown(F, own.tail);
    else {
      A.push([t, -13], [t + 0.5 * T, -4], [l, 4]);
      N.push([t, 6], [t + 0.5 * T, -7], [l, 12]);
      H.push([t, -9], [t + 0.5 * T, 2], [l, 6]);
      F.push([t, -8], [t + 0.5 * T, 12], [l, 2]);
    }
    holds[2].push({ on: l, off: next - bears_(i, 0.95), s: p - 0.09 * k, side: side(2, 0.8), via: [[0.3, 0.05, 0.36], [0.64, 0.25, 0.27]], tuck: own?.fore });
    holds[3].push({ on: l + 0.05, off: next - bears_(i, 0.8), s: p + 0.14 * k, side: side(3, 0.8), via: [[0.32, 0.02, 0.4], [0.66, 0.24, 0.31]], tuck: own?.fore.map(([u, x, y]) => [u + 0.03, x - 0.03, y + 0.03]) });
    const reach: [number, number, number][] = [[0.15, -0.5, 0.18], [0.42, -0.42, 0.33], [0.74, 0.1, 0.28]], hind = 0.12 + 0.05 * k;
    if (!last) {
      const q = next - bears[i].t2 * 1.05; // (as it begins to push)
      P.push([q, -4]);
      A.push([l + 0.5 * (q - l), 8], [q, 27]);
      N.push([l + 0.55 * (q - l), -5], [q, -16]);
      H.push([l + 0.55 * (q - l), 2], [q, 6]);
      F.push([q, 10]);
      holds[0].push({ on: l + hind, off: next - 0.02, s: p + 0.0 * k, side: side(0), via: reach });
      holds[1].push({ on: l + hind + 0.05, off: next, s: p + 0.1 * k, side: side(1), via: reach });
    } else {
      if (own) for (const [q, v, z] of [[P, own.down.pitch, 0], [A, own.down.arch, 2], [N, own.down.neck, 0], [H, own.down.head, 0], [F, own.down.tail, tail]] as [Knot[], [number, number][], number][]) q.push(...v.map(([u, x]): Knot => [l + u, x]), [l + v[v.length - 1][0] + 0.5, z, 0]);
      else {
        P.push([l + 0.36, -5], [l + 0.62, 4], [l + 0.95, -1.5], [l + 1.3, 0, 0]);
        A.push([l + 0.12, 6], [l + 0.34, 20], [l + 0.7, -2], [l + 1.15, 2, 0]);
        N.push([l + 0.3, -8], [l + 0.65, 5], [l + 1.3, 0, 0]);
        H.push([l + 0.3, 3], [l + 0.65, -3], [l + 1.3, 0, 0]);
        F.push([l + 0.35, 4], [l + 1.6, tail, 0]);
      }
      if (stops) {
        // (its hind feet come down behind it, and it stands over them)
        holds[0].push({ on: l + hind + 0.05, off: 1e6, s: p + (o.past ?? 0) - 0.36 * k + k * (b.hind.at[0] - 0.02), side: side(0, 1), via: [[0.15, -0.5, 0.18], [0.5, -0.4, 0.33], [0.8, -0.05, 0.16]], tuck: own?.hind });
        holds[1].push({ on: l + hind + 0.12, off: 1e6, s: p + (o.past ?? 0) - 0.36 * k + k * (b.hind.at[0] + 0.1), side: side(1, 1), via: [[0.15, -0.5, 0.18], [0.5, -0.4, 0.33], [0.8, 0.0, 0.18]], tuck: own?.hind.map(([u, x, y]) => [u + 0.025, x + 0.03, y + 0.02]) });
        for (const i of [2, 3]) { const h = holds[i][holds[i].length - 1], more = o.paws?.[i - 2]; h.off = more?.length ? l + more[0].on - (o.swing ?? 0.95) : 1e6; for (const m of more ?? []) holds[i].push({ ...m, on: l + m.on, off: l + m.off, s: p + m.s, side: side(i) }); }
      } else {
        holds[0].push({ on: l + hind, off: l + hind + 0.3, s: p + 0.1 * k, side: side(0), via: reach });
        holds[1].push({ on: l + hind + 0.06, off: l + hind + 0.38, s: p + 0.26 * k, side: side(1), via: reach });
      }
    }
  });
  const before = through(S), high0 = through(Y), afterS = o.out ? through([[end + Dz, slows.end[0], v2], ...o.out.map(([t, q, v]): Knot => [end + Dz + t, slows.end[0] + q, v])]) : stops ? () => slows.end[0] : through([[end + Dz, slows.end[0], v2], [end + Dz + 1.1, slows.end[0] + 1.1 * (0.46 * v2 + 0.54 * o.after), o.after]]),
    // which part of it a moment is in: on the way, crouching, in the air, on a perch, down for good
    part = <R>(t: number, f: { way: () => R; crouch: (u: number) => R; air: (i: number, u: number) => R; perch: (i: number, u: number) => R; down: (u: number) => R; on: () => R }): R => { if (t < -Dg) return f.way(); if (t < 0) return f.crouch(t + Dg); if (t >= end + Dz) return f.on(); if (t >= end) return f.down(t - end); let i = n - 1; while (i > 0 && O[i] > t) i--; const u = t - O[i]; return u < T ? f.air(i, u) : f.perch(i, u - T); },
    s = (t: number) => part(t, { way: () => before(t), crouch: (u) => s0 + push.at(u), air: (i, u) => leaves[i] + vf[i] * u, perch: (i, u) => goes[i].at(u), down: (u) => slows.at(u), on: () => afterS(t) }),
    y = (t: number) => part(t, { way: () => high0(t), crouch: (u) => G[0] + B + crouch.y.at(u), air: (i, u) => G[i] + B + RISE + up[i] * u - 0.5 * GR * u * u, perch: (i, u) => G[i + 1] + B + bears[i].y.at(u), down: (u) => G[n] + B + down.y.at(u), on: () => G[n] + B }),
    sinks = (t: number) => part(t, { way: () => 0, crouch: (u) => crouch.y.gain(u), air: () => -GR, perch: (i, u) => bears[i].y.gain(u), down: (u) => down.y.gain(u), on: () => 0 }), speeds = (t: number) => part(t, { way: () => 0, crouch: (u) => push.gain(u), air: () => 0, perch: (i, u) => goes[i].gain(u), down: (u) => slows.gain(u), on: () => 0 }),
    from = walkFrom - 0.25, to = end + 2.0, st = strides(b, k, o.gait ?? WALK(k), s, from - (o.into ? 0.5 - o.into[0][0] : 3), to + 3, o.phase0 ?? 0), mine = [P, A, N, H, F].map(through),
    // how much of it is walking
    walks = (t: number) => Math.max(1 - smooth(walkFrom, walkFrom + (doubt ? 0.55 : 0.4), t), smooth(end + Dz - 0.05, end + Dz + 0.85, t)),
    // its neck, its head, its back and its tail are thrown about by what its legs do to it (for an animal this large, seen this slowly)
    swing = [[-1.0, 0.75, 15, 0.42], [-0.42, 0, 21, 0.4], [-0.62, 0, 17, 0.5], [-0.75, 0.25, 9.5, 0.3]].map(([a, c, wn, z]) => sprung((t) => ((a * sinks(t) + c * speeds(t)) / (0.75 * k)) * 57.3 * (9.8 / GR) ** 0.35, from - 0.5, to + 0.5, wn, z)), stir = (i: number, t: number) => swing[i](t);
  // the strides' ground before and after, joined to the leaps'
  const all = holds.map((mid, i): Hold[] => {
    const a = mid[0].on, z = mid[mid.length - 1].off, pre = o.stands ? [] : st.holds[i].filter((h) => h.on < a - 0.36 && h.on < walkFrom + 0.9), post = stops ? [] : st.holds[i].filter((h) => h.on > z + 0.13);
    if (pre.length) pre[pre.length - 1] = { ...pre[pre.length - 1], off: Math.min(pre[pre.length - 1].off, a - (o.deep === undefined ? 0.2 : 0.36)) };
    // (what is said in the body's own frame, in the world's: the body tips as it goes)
    for (const [j, h] of mid.entries()) if (h.tuck && j) {
      const L = i < 2 ? b.hind : b.fore, t0 = mid[j - 1].off;
      h.via = h.tuck.map(([u, x, y]): [number, number, number] => { const t = t0 + u * (h.on - t0), pitch = mine[0](t) + (o.mood?.(t).pitch ?? 0), q = bones(b, { pitch, arch: mine[1](t), rise: 0 }).B(L.at[0], L.at[1]), c = Math.cos(pitch * deg), e = Math.sin(pitch * deg); return [u, q[0] + x * c - y * e - L.at[0], q[1] + x * e + y * c]; });
    }
    return [...pre, ...mid, ...post];
  }) as Holds;
  const pace = (t: number) => (s(t + 0.02) - s(t - 0.02)) / 0.04, act: Act = { build: b, size: k, way: w, ground: o.ground, s, holds: all, legs: o.legs, lift: o.lift,
    // (the quicker it goes, the more it goes up and down)
    high: (t) => { const f = walks(t), v = f > 0 ? soft(s(t)) + B + k * bounce(st.phase(t)) * (1 + 1.6 * smooth(1.5, 3, pace(t))) - (o.low?.(t) ?? 0) : 0; return f >= 1 ? v : lerp(y(t), v, f); },
    bearing: (t) => { const f = walks(t), W = walking(st.phase(t), tail), M = mine.map((q) => q(t)), D = o.mood?.(t); return { pitch: lerp(M[0], W.pitch, f) + (D?.pitch ?? 0), arch: lerp(M[1], W.arch, f) + stir(2, t) + (D?.arch ?? 0), neck: lerp(M[2], W.neck, f) + stir(0, t) + (D?.neck ?? 0), head: lerp(M[3], W.head, f) + stir(1, t) + (D?.head ?? 0), tail: lerp(M[4], W.tail, f) + clamp(stir(3, t), -45, 45) + (D?.tail ?? 0), ...(D?.ears === undefined ? {} : { ears: D.ears }) }; } };
  return { ...acted(act), act, from, to, O, L, Dg, Dz, phase: st.phase, s, loads: (t: number): [number, number] => [speeds(t) / GR, sinks(t) / GR + 1] };
}
/** One stride of its walk on level ground, for u from 0 to 1. */
export function strideOf(b: Build, size: number, v: number, tail = -58) {
  const g = WALK(size), st = strides(b, size, g, (t) => v * t, -1, 3), flat = way([[-50, 0], [0, 0], [50, 0]], 1), T = g.stride(v) / v, t0 = ((1 - (st.phase(0) % 1)) % 1) * T,
    a = acted({ build: b, size, way: flat, ground: () => 0, s: (t) => v * t, high: (t) => size * (b.back - LOW + bounce(st.phase(t))), bearing: (t) => walking(st.phase(t), tail), holds: st.holds });
  return (u: number) => a.pose(t0 + (((u % 1) + 1) % 1) * T);
}
/** Where the end of a leg is in a pose (its own frame, size 1). */
export function tip(b: Build, pose: Pose, k: number): V3 {
  const L = k < 2 ? b.hind : b.fore, { B, lean } = bones(b, pose), side = k % 2 ? -1 : 1, swing = pose.pitch * deg + lean(L.at[0]), j = B(L.at[0], L.at[1], L.z * side);
  return pose.legs[k].reduce((p, a, i): V3 => { const l = L.len[i] + (i === 3 ? 0.8 * L.r[3][1] : 0), q = a * deg + swing * SWUNG[i]; return [p[0] + l * Math.sin(q), p[1] - l * Math.cos(q), p[2] + (pose.aside?.[k] ?? 0) / 4]; }, j);
}
