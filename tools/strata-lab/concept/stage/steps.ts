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
export interface Hold { on: number; off: number; s: number; side: number; via?: [number, number, number][] }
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
}
/** The same feet, each let go when its leg can follow no farther, and set down no sooner than it can be reached; and none quicker from one place to the next than `quick` (s). */
function reached(a: Act, quick = 0.17): Holds {
  const { build: b, size } = a;
  return a.holds.map((l, k) => {
    const L = k < 2 ? b.hind : b.fore, most = 0.98 * (L.len.reduce((s, v) => s + v, 0) + 0.8 * L.r[3][1]), side = k % 2 ? -1 : 1,
      can = (h: Hold, t: number) => { const w = a.bearing(t), { B } = bones(b, { ...w, rise: 0 }), j = B(L.at[0], L.at[1], L.z * side), [x, z] = a.way.at(h.s), [gx, gz] = a.way.go(h.s), wx = x - gz * h.side, wz = z + gx * h.side, s = a.s(t), [bx, bz] = a.way.at(s), [dx, dz] = a.way.go(s); return Math.hypot(((wx - bx) * dx + (wz - bz) * dz) / size - j[0], (a.ground(wx, wz) - a.high(t)) / size + b.back - j[1]) <= most; },
      out = l.map((h): Hold => { let { on, off } = h, mid = (on + off) / 2; if (off - on > 4) return h; for (let t = mid; t <= off; t += 0.01) if (!can(h, t)) { off = Math.max(mid - 0.02, t - 0.01); break; } for (let t = mid; t >= on; t -= 0.01) if (!can(h, t)) { on = Math.min(mid - 0.03, t + 0.01); break; } return { ...h, on, off }; });
    for (let i = 0; i < out.length - 1; i++) { const gap = out[i + 1].on - out[i].off, need = Math.max(quick, Math.min(0.34, Math.abs(out[i + 1].s - out[i].s) / 4.2)); if (gap < need) { const m = (need - gap) / 2; (out[i].off = Math.max(out[i].on + 0.05, out[i].off - m)), (out[i + 1].on = Math.min(out[i + 1].off - 0.05, out[i + 1].on + m)); } }
    return out;
  }) as Holds;
}
/** Where it is and how it holds itself at any moment of its act. */
export function acted(given: Act) {
  const a = { ...given, holds: reached(given) }, { build: b, size } = a,
    places = a.holds.map((l) => l.map((h): V3 => { const [x, z] = a.way.at(h.s), [gx, gz] = a.way.go(h.s), p: [number, number] = [x - gz * h.side, z + gx * h.side]; return [p[0], a.ground(...p), p[1]]; })),
    frame = (t: number) => { const s = a.s(t), [x, z] = a.way.at(s), [gx, gz] = a.way.go(s); return { x, z, gx, gz, y: a.high(t) }; },
    /** A place in the world, in the animal's own frame at size 1. */
    own = (p: V3, t: number): V3 => { const f = frame(t), dx = p[0] - f.x, dz = p[2] - f.z; return [(dx * f.gx + dz * f.gz) / size, (p[1] - f.y) / size + b.back, (-dx * f.gz + dz * f.gx) / size]; },
    rate = (p: V3, t: number): V3 => { const h = 0.004, u = own(p, t + h), w = own(p, t - h); return [0, 1, 2].map((k) => (u[k] - w[k]) / (2 * h)) as V3; },
    /** Where a foot is, and how much it is on the ground (0 to 1). */
    foot = (k: number, t: number): { at: V3; down: number } => {
      const l = a.holds[k], P = places[k], L = k < 2 ? b.hind : b.fore;
      let i = l.length - 1;
      while (i > 0 && l[i].on > t) i--;
      if (t <= l[i].off || i === l.length - 1) return { at: own(P[i], t), down: 1 };
      const [t0, t1] = [l[i].off, l[i + 1].on], h = t1 - t0, [p0, p1, v0, v1] = [own(P[i], t0), own(P[i + 1], t1), rate(P[i], t0), rate(P[i + 1], t1)],
        via = l[i + 1].via?.map(([u, x, up]): [number, number, number, number] => [t0 + u * h, L.at[0] + x, up, L.z * (k % 2 ? -1 : 1) * 0.85]) ?? [[t0 + 0.46 * h, lerp(p0[0], p1[0], 0.52), Math.max(p0[1], p1[1]) + (a.lift ?? [0.075, 0.1])[k < 2 ? 0 : 1], lerp(p0[2], p1[2], 0.5)]],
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
          [ground, air] = k < 2 ? [[3 + 50 * fold - 0.5 * behind, 10 + 34 * fold - 1.2 * behind], [2 + 26 * fold, -8 - 60 * fold]] : [[2 - 6 * fold - 0.3 * behind, 14 + 44 * fold - 1.1 * behind], [-6 - 96 * fold, -10 - 150 * fold]],
          want = ground.map((v, i) => (lerp(air[i], v, g) + th * [1, 0.8][i]) * deg), most2 = (len[0] + len[1]) * 0.992,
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
    root: (t: number): { p: V3; go: V3 } => { const f = frame(t); return { p: [f.x, f.y - b.back * size, f.z], go: [f.gx, 0, f.gz] }; },
  };
}

/** An animal that walks up to an edge (0 on its way), gathers itself and goes over from perch to perch without a stop, and walks on. */
export interface Leaper {
  build: Build;
  size: number;
  way: Way;
  ground: (x: number, z: number) => number;
  /** Where its fore feet come down, metres along: each perch, and last the place where it runs out. */
  perches: number[];
  /** Seconds in the air; its speed before and after (m/s). */
  fly: number;
  before: number;
  after: number;
  /** It stands at the edge this long first, leans out, and thinks better of it, twice. */
  doubts?: number;
  tail?: number;
}
/** Its act: 0 is when it leaves the first edge. `from` to `to`: what is not walking. `phase`: its stride, all along. */
export function leaper(o: Leaper) {
  const { build: b, size: k, way: w, fly: T } = o, GR = 9.8, B = (b.back - LOW) * k, Ts = 0.2 + 0.24 * k, Dp = o.doubts ? 0.24 : 0.3, h0 = -0.55 - 0.24 * k, go0 = h0 + 0.84 * k, under = (s: number) => { const [x, z] = w.at(s); return o.ground(x, z); },
    soft = (s: number) => [-0.5, -0.25, 0, 0.25, 0.5].reduce((q, d) => q + under(s + d * k), 0) / 5, n = o.perches.length, tail = o.tail ?? -58, doubt = o.doubts ?? 0,
    // when it comes down (L) and goes up again (O)
    O = Array.from({ length: n }, (_, i) => i * (T + Ts)), L = O.map((t) => t + T), end = L[n - 1],
    lands = o.perches.map((p) => p - 0.68 * k), leaves = [go0, ...o.perches.map((p) => p + 0.9 * k)], vf = lands.map((s, i) => (s - leaves[i]) / T),
    G = [under(h0), ...o.perches.map((p) => Math.max(under(p - 0.1), under(p + 0.1)))], up = lands.map((_, i) => (G[i + 1] + 0.04 * k - G[i] - 0.13 * k + 0.5 * GR * T * T) / T);
  const S: Knot[] = [], Y: Knot[] = [], P: Knot[] = [], A: Knot[] = [], N: Knot[] = [], H: Knot[] = [], F: Knot[] = [], holds: Holds = [[], [], [], []], side = (i: number, narrow = 0.75) => (i % 2 ? -1 : 1) * k * (i < 2 ? b.hind.z : b.fore.z) * narrow;
  const back = h0 + (doubt ? 0.14 : 0.24) * k;
  // up to the edge
  if (doubt) {
    const st = -0.42 * k, t0 = -Dp - doubt; // (its body when it stands with its toes at the edge)
    S.push([t0 - 1.0, st - 0.55 * o.before - 0.0, o.before], [t0, st, 0], [t0 + doubt * 0.2, st + 0.13 * k], [t0 + doubt * 0.42, st - 0.12 * k], [t0 + doubt * 0.62, st + 0.1 * k], [-Dp, back, 0]);
    Y.push([t0 - 1.0, G[0] + B, 0], [t0, G[0] + B, 0], [t0 + doubt * 0.2, G[0] + B - 0.09 * k], [t0 + doubt * 0.42, G[0] + B], [t0 + doubt * 0.62, G[0] + B - 0.06 * k], [-Dp, G[0] + B - 0.2 * k, 0]);
    P.push([t0 - 0.6, 0, 0], [t0 + doubt * 0.2, -9], [t0 + doubt * 0.42, 5], [t0 + doubt * 0.62, -6], [-Dp - 0.03, -2]);
    A.push([t0 - 0.6, 2, 0], [t0 + doubt * 0.2, 6], [t0 + doubt * 0.42, 8], [t0 + doubt * 0.62, 5], [-Dp, 26]);
    N.push([t0 - 0.6, 0, 0], [t0 + doubt * 0.2, -52], [t0 + doubt * 0.42, 12], [t0 + doubt * 0.62, -40], [-Dp, -8]);
    H.push([t0 - 0.6, 0, 0], [t0 + doubt * 0.2, 14], [t0 + doubt * 0.42, -8], [t0 + doubt * 0.62, 10], [-Dp, 4]);
    F.push([t0 - 0.6, tail, 0], [t0 + doubt * 0.3, tail + 30], [t0 + doubt * 0.5, tail + 12], [-Dp, tail + 45]);
    const lift = [t0 + doubt * 0.33, t0 + doubt * 0.5];
    holds[2].push({ on: t0 - 0.3, off: lift[0], s: -0.02, side: side(2, 1) }, { on: lift[0] + 0.24, off: -Dp + 0.03, s: -0.07 * k, side: side(2, 1) });
    holds[3].push({ on: t0 - 0.16, off: lift[1], s: 0.03, side: side(3, 1) }, { on: lift[1] + 0.24, off: -Dp + 0.05, s: 0.02, side: side(3, 1) });
    holds[0].push({ on: t0 - 0.22, off: -doubt * 0.36 - Dp, s: st - 0.52 * k, side: side(0, 1) }, { on: -doubt * 0.36 - Dp + 0.24, off: -0.02, s: h0 - 0.03 * k, side: side(0) });
    holds[1].push({ on: t0 - 0.05, off: -doubt * 0.2 - Dp, s: st - 0.4 * k, side: side(1, 1) }, { on: -doubt * 0.2 - Dp + 0.22, off: 0, s: h0 + 0.05 * k, side: side(1) });
  } else {
    const slow = Math.min(0.9, o.before);
    S.push([-1.15, back - (1.15 - Dp) * 0.5 * (o.before + slow), o.before], [-Dp, back, slow]);
    Y.push([-1.15, G[0] + B, 0], [-0.8, G[0] + B - 0.01 * k], [-Dp - 0.02, G[0] + B - 0.14 * k, 0]);
    P.push([-1.15, 0, 0], [-0.45, -5]);
    A.push([-1.15, 2, 0], [-Dp - 0.02, 22]);
    N.push([-1.15, 0, 0], [-0.62, -20], [-Dp, -10]);
    H.push([-1.15, 0, 0], [-0.62, 4], [-Dp, 6]);
    F.push([-1.15, tail, 0], [-0.4, tail + 40]);
    holds[2].push({ on: -0.74, off: -Dp + 0.05, s: -0.16, side: side(2, 0.9) });
    holds[3].push({ on: -0.6, off: -Dp + 0.09, s: -0.04, side: side(3, 0.9) });
    holds[0].push({ on: -0.64, off: -0.025, s: h0 - 0.05 * k, side: side(0) });
    holds[1].push({ on: -0.5, off: 0, s: h0 + 0.05 * k, side: side(1) });
  }
  const walkFrom = doubt ? -Dp - doubt - 0.6 : -1.15;
  O.forEach((t, i) => {
    const l = L[i], p = o.perches[i], g = G[i + 1] + B, last = i === n - 1, next = l + Ts;
    S.push([t, leaves[i], vf[i]], [l, lands[i], vf[i]]);
    Y.push([t, G[i] + B + 0.13 * k, up[i]], [l, g + 0.04 * k, up[i] - GR * T]);
    P.push([t, 19], [t + 0.45 * T, 5], [l, -15]);
    A.push([t, -11], [t + 0.5 * T, -5], [l, 3]);
    N.push([t, 3], [t + 0.5 * T, -9], [l, 10]);
    H.push([t, -8], [t + 0.5 * T, 2], [l, 7]);
    F.push([t, -6], [t + 0.5 * T, 14], [l, -4]);
    holds[2].push({ on: l, off: l + 0.44 * Ts, s: p - 0.09 * k, side: side(2, 0.7), via: [[0.3, 0.05, 0.36], [0.64, 0.25, 0.27]] });
    holds[3].push({ on: l + 0.05, off: l + 0.54 * Ts, s: p + 0.14 * k, side: side(3, 0.7), via: [[0.32, 0.02, 0.4], [0.66, 0.24, 0.31]] });
    const reach: [number, number, number][] = [[0.15, -0.5, 0.18], [0.42, -0.42, 0.33], [0.74, 0.1, 0.28]];
    if (!last) {
      const low = l + 0.4 * Ts;
      Y.push([low, g - 0.16 * k, 0]);
      P.push([low, -5], [l + 0.72 * Ts, 9]);
      A.push([low + 0.06, 25]);
      N.push([low, -8]);
      H.push([low, 3]);
      F.push([low, 8]);
      holds[0].push({ on: l + 0.36 * Ts, off: next - 0.025, s: p + 0.0 * k, side: side(0), via: reach });
      holds[1].push({ on: l + 0.43 * Ts, off: next, s: p + 0.1 * k, side: side(1), via: reach });
    } else {
      const v = 0.62 * vf[i], s1 = lands[i] + 0.45 * 0.5 * (vf[i] + v);
      S.push([l + 0.45, s1, v], [l + 1.5, s1 + 1.05 * (0.42 * v + 0.58 * o.after), o.after]);
      Y.push([l + 0.2, g - 0.14 * k, 0], [l + 0.5, g + 0.025 * k], [l + 0.95, g, 0]);
      P.push([l + 0.2, -7], [l + 0.42, 5], [l + 0.75, -2], [l + 1.1, 0, 0]);
      A.push([l + 0.26, 22], [l + 0.52, -3], [l + 0.95, 2, 0]);
      N.push([l + 0.2, -6], [l + 0.5, 7], [l + 1.1, 0, 0]);
      H.push([l + 0.2, 3], [l + 0.5, -4], [l + 1.1, 0, 0]);
      F.push([l + 0.3, 4], [l + 1.4, tail, 0]);
      holds[0].push({ on: l + 0.36 * Ts, off: l + 0.36 * Ts + 0.27, s: p + 0.04 * k, side: side(0), via: reach });
      holds[1].push({ on: l + 0.43 * Ts, off: l + 0.43 * Ts + 0.3, s: p + 0.2 * k, side: side(1), via: reach });
    }
  });
  const s = through(S), from = walkFrom - 0.25, to = end + 1.55, st = strides(b, k, WALK(k), s, from - 3, to + 3), mine = [P, A, N, H, F].map(through), y = through(Y),
    // how much of it is walking
    walks = (t: number) => Math.max(1 - smooth(walkFrom, walkFrom + (doubt ? 0.55 : 0.5), t), smooth(end + 0.35, end + 1.4, t));
  // the strides' ground before and after, joined to the leaps'
  const all = holds.map((mid, i): Hold[] => {
    const a = mid[0].on, z = mid[mid.length - 1].off, pre = st.holds[i].filter((h) => h.on < a - 0.36 && h.on < walkFrom + 0.9), post = st.holds[i].filter((h) => h.on > z + 0.13);
    if (pre.length) pre[pre.length - 1] = { ...pre[pre.length - 1], off: Math.min(pre[pre.length - 1].off, a - 0.2) };
    return [...pre, ...mid, ...post];
  }) as Holds;
  const act: Act = { build: b, size: k, way: w, ground: o.ground, s, holds: all,
    high: (t) => { const f = walks(t), v = f > 0 ? soft(s(t)) + B + k * bounce(st.phase(t)) : 0; return f >= 1 ? v : lerp(y(t), v, f); },
    bearing: (t) => { const f = walks(t), W = walking(st.phase(t), tail), M = mine.map((q) => q(t)); return { pitch: lerp(M[0], W.pitch, f), arch: lerp(M[1], W.arch, f), neck: lerp(M[2], W.neck, f), head: lerp(M[3], W.head, f), tail: lerp(M[4], W.tail, f) }; } };
  return { ...acted(act), act, from, to, O, L, phase: st.phase, s };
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
