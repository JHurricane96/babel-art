// The walking giant (scenes/mist.ts): legs like trunks, a back like a hill with a wood of its own, a long neck that comes down in a curve, and no face. It weighs some hundred tonnes and moves like it: each foot stays where it
// is put, the body goes over the legs, sinks a little as each comes down and rolls towards the one that is lifted; neck, tail and all that hangs from it follow after. Worked out beforehand, sixty times a second.
import type { MeshData } from "../models/types";
import { MODELS } from "../models/index";
import { Mesh, along, clamp, hex, lerp, mix, norm, rng, smooth, tone, tube, type Limb, type V3 } from "../models/mesh";
import { vnoise } from "../../vista/common";
import { leaf, leaves as crown } from "./kit";
import { chain, rigged, type Joint, type Piece } from "./rig";
import { sprung, through, type Knot, type Way } from "./steps";
import type { Live } from "./flow";

const TAU = Math.PI * 2, deg = Math.PI / 180, add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dif = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a: V3) => Math.hypot(...a);
/** Turned about an axis (unit) by an angle. */
const spun = (v: V3, k: V3, a: number): V3 => { const c = Math.cos(a), s = Math.sin(a), d = (v[0] * k[0] + v[1] * k[1] + v[2] * k[2]) * (1 - c); return [v[0] * c + (k[1] * v[2] - k[2] * v[1]) * s + k[0] * d, v[1] * c + (k[2] * v[0] - k[0] * v[2]) * s + k[1] * d, v[2] * c + (k[0] * v[1] - k[1] * v[0]) * s + k[2] * d]; };

// ---- As it is built: x forward, y up from the ground it stands on, z to its right.
const SPINE: V3[] = [[-6, 14.3, 0], [-3, 14.8, 0], [0, 15.0, 0], [3, 14.8, 0], [5.6, 14.6, 0]],
  TAIL: V3[] = [[-6.6, 14.1, 0], [-8.4, 13.2, 0], [-9.9, 11.6, 0], [-11.0, 9.7, 0], [-11.8, 7.7, 0], [-12.3, 5.7, 0]],
  NECK: V3[] = [[5.6, 14.7, 0], [7.4, 15.9, 0], [9.4, 16.5, 0], [11.3, 16.1, 0], [12.9, 14.9, 0], [14.1, 13.2, 0], [14.9, 11.3, 0], [15.4, 9.5, 0], [16.1, 7.9, 0]],
  HIP: V3[] = [[-4.4, 13.3, 1.7], [-4.4, 13.3, -1.7], [4.3, 13.5, 1.6], [4.3, 13.5, -1.6]], FOOT: V3[] = [[-4.7, 0, 2.7], [-4.7, 0, -2.7], [4.9, 0, 2.5], [4.9, 0, -2.5]], ANKLE = 1.1, L1 = 6.7, L2 = 6.15, LEG = 8;
/** Joints down a leg from its hip to its foot, rounded at the knee; `fold`: which way its knee points. */
const legOf = (h: V3, f: V3, ahead: V3, back: number, tip = 0): V3[] => {
  const a: V3 = [f[0] - ahead[0] * tip * 0.5, f[1] + ANKLE, f[2] - ahead[2] * tip * 0.5], d = dif(a, h), full = (L1 + L2) * 0.997, near = full * 0.955, d0 = len(d), l = d0 < near ? d0 : near + (full - near) * (1 - Math.exp(-(d0 - near) / (full - near))), u = norm(d), c = clamp((L1 * L1 + l * l - L2 * L2) / (2 * L1 * l), -1, 1), n0 = add(ahead, u, -(ahead[0] * u[0] + ahead[1] * u[1] + ahead[2] * u[2])), n = norm(n0), k = add(add(h, u, L1 * c), n, back * L1 * Math.sqrt(1 - c * c)), e = add(h, u, l),
    on = (p: V3, q: V3, t: number) => mix(p, q, t);
  return [h, on(h, k, 0.38), on(h, k, 0.74), add(mix(on(h, k, 0.9), on(k, e, 0.1), 0.5), [0, 0, 0]), on(k, e, 0.28), on(k, e, 0.64), e, f];
};
const row = (p: V3[], y: V3): Joint[] => p.map((q, i) => ({ p: q, x: norm(dif(p[Math.min(p.length - 1, i + 1)], p[Math.max(0, i - 1)])), y }));
const FOLD = [-1, -1, 1, 1], REST: Joint[] = [...row(SPINE, [0, 1, 0]), ...row(TAIL, [0, 1, 0]), ...row(NECK, [0, 1, 0]), ...HIP.flatMap((h, k) => row(legOf(h, FOOT[k], [1, 0, 0], FOLD[k]), [1, 0, 0]))],
  AT = { spine: 0, tail: SPINE.length, neck: SPINE.length + TAIL.length, legs: SPINE.length + TAIL.length + NECK.length };

export interface Walk {
  way: Way;
  /** How far along it the middle of its body is, by the second. */
  s: (t: number) => number;
  from: number;
  to: number;
  /** The ground its feet find. */
  floor: (x: number, z: number) => number;
  /** Metres of a stride, how much of it a foot is down, and how high it is lifted. */
  stride?: number;
  duty?: number;
  lift?: number;
  phase0?: number;
  /** How it carries its neck: raised (degrees), turned to its right, and its head raised from it. */
  neck?: (t: number) => [number, number, number];
}
export interface Tread { leg: number; t: number; at: V3 }
export interface Giant { at: (t: number) => Joint[]; swing: (joint: number, t: number) => V3; /** When and where its feet come down, and are lifted. */ falls: Tread[]; lifts: Tread[]; foot: (k: number, t: number) => V3; /** How hard the ground has just been struck (0 to 1). */ shock: (t: number) => number; head: (t: number) => V3; back: (t: number, u: number, up: number, z?: number) => V3 }

export function walks(o: Walk): Giant {
  const STR = o.stride ?? 8, DUTY = o.duty ?? 0.745, LIFT = o.lift ?? 2.5, OFF = [0, 0.5, 0.25, 0.75], A = o.from - 1, B = o.to + 1, ph = (t: number) => (o.phase0 ?? 0) + o.s(t) / STR,
    when = (p: number) => { if (p <= ph(A)) return A - 1 + (p - ph(A)); if (p >= ph(B)) return B + (p - ph(B)) * 4; let lo = A, hi = B; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (ph(m) < p) lo = m; else hi = m; } return (lo + hi) / 2; },
    place = (k: number, s: number): V3 => { const [x, z] = o.way.at(s), [gx, gz] = o.way.go(s), side = FOOT[k][2], p: [number, number] = [x - gz * side, z + gx * side]; return [p[0], o.floor(...p), p[1]]; },
    // each foot's places: from when till when
    holds = [0, 1, 2, 3].map((k) => { const l: { on: number; off: number; p: V3 }[] = []; for (let n = Math.floor(ph(A)) - 2; n <= Math.ceil(ph(B)) + 1; n++) { const a = n + OFF[k], b = a + DUTY, mid = ((a + b) / 2 - (o.phase0 ?? 0)) * STR; l.push({ on: when(a), off: when(b), p: place(k, mid + FOOT[k][0]) }); } return l; }),
    foot = (k: number, t: number): { p: V3; up: number } => {
      const l = holds[k]; let i = l.length - 1; while (i > 0 && l[i].on > t) i--;
      if (t <= l[i].off || i === l.length - 1) return { p: l[i].p, up: 0 };
      const a = l[i], b = l[i + 1], h = b.on - a.off, u = (t - a.off) / h,
        // (it is drawn out of the mud, carried over, and let down with its whole weight behind it)
        go = through([[0, 0, 0], [0.24, 0.05], [0.8, 0.97], [1, 1, 0]])(u), y = through([[0, 0, 0.6], [0.4, LIFT], [0.72, LIFT * 0.84], [1, 0, -LIFT * 1.3]])(u);
      return { p: [lerp(a.p[0], b.p[0], go), lerp(a.p[1], b.p[1], go) + y, lerp(a.p[2], b.p[2], go)], up: smooth(0, 0.25, u) * smooth(1, 0.8, u) };
    },
    inside = (t: number) => t > o.from - 0.9 && t < o.to + 0.9, falls = holds.flatMap((l, leg) => l.filter((h) => inside(h.on)).map((h) => ({ leg, t: h.on, at: h.p }))).sort((a, b) => a.t - b.t), lifts = holds.flatMap((l, leg) => l.filter((h) => inside(h.off)).map((h) => ({ leg, t: h.off, at: h.p }))).sort((a, b) => a.t - b.t),
    // what its steps do to it: it sinks as a foot takes its weight, rolls and turns towards the side that has none under it
    blow = (t: number, dt = 0.5) => falls.reduce((q, f) => q + (t > f.t && t < f.t + dt ? Math.sin((Math.PI * (t - f.t)) / dt) ** 1.4 : 0), 0),
    bare = (t: number) => [0, 1, 2, 3].reduce((q, k) => q + foot(k, t).up * (k % 2 ? 1 : -1), 0), bareF = (t: number) => [0, 1, 2, 3].reduce((q, k) => q + foot(k, t).up * (k < 2 ? -1 : 1), 0),
    dip = sprung((t) => -7.5 * blow(t), A, B, 3.3, 0.36), roll = sprung((t) => -0.44 * bare(t), A, B, 2.9, 0.42), pitch = sprung((t) => -0.2 * bareF(t), A, B, 3.1, 0.42), yaw = sprung((t) => 0.26 * bareF(t) * Math.sign(bare(t) || 1), A, B, 2.4, 0.5),
    // the neck and the tail come after
    nod = sprung((t) => -1.25 * blow(t - 0.08), A, B, 2.6, 0.24), sway = sprung((t) => 0.9 * bare(t - 0.25), A, B, 1.7, 0.3), wag = sprung((t) => -1.1 * bare(t - 0.35), A, B, 1.5, 0.24),
    fps = 60, count = Math.ceil((B - A) * fps) + 1, track: Joint[][] = [];
  const pose = (t: number): Joint[] => {
    const s = o.s(t), [x, z] = o.way.at(s), g = o.way.go(s), ground = 0.25 * [0, 1, 2, 3].reduce((q, k) => q + holds[k].reduce((b, h) => (h.on <= t ? h : b), holds[k][0]).p[1], 0), yw = yaw(t), fwd0 = spun([g[0], 0, g[1]], [0, 1, 0], 0), up0: V3 = [0, 1, 0], right0: V3 = [-g[1], 0, g[0]],
      fwd = norm(add(fwd0, up0, Math.tan(pitch(t)))), up = spun(norm(add(up0, fwd0, -Math.tan(pitch(t)))), fwd, -roll(t)), right = spun(right0, fwd, -roll(t)), c: V3 = [x, ground + 14.2 + dip(t) - 0.42, z],
      // a place on its trunk: hips and shoulders turn a little against each other
      body = (p: V3): V3 => { const a = yw * clamp(p[0] / 5.5, -1.2, 1.2), xx = p[0] * Math.cos(a) - p[2] * Math.sin(a) * 1, zz = p[2] * Math.cos(a) + p[0] * Math.sin(a) * 0.5; return add(add(add(c, fwd, xx), up, p[1] - 14.2), right, zz); },
      spine = SPINE.map(body), [raise, turn, headUp] = o.neck?.(t) ?? [0, 0, 0];
    // chains that hang off its ends: each piece turned from how it was built, a little more than the last
    const off = (list: V3[], root: V3, lift: (u: number) => number, side: (u: number) => number): V3[] => { const out = [root]; let a = 0, b = 0; for (let i = 1; i < list.length; i++) { const u = i / (list.length - 1); (a += lift(u)), (b += side(u)); const d = dif(list[i], list[i - 1]), l = len(d), th = Math.atan2(d[1], d[0]) + a, h = Math.cos(th) * l; out.push(add(add(add(out[i - 1], fwd, h * Math.cos(b)), right, Math.abs(h) * Math.sin(b)), up0, Math.sin(th) * l)); } return out; },
      n = NECK.length - 1, neck = off(NECK, body(NECK[0]), (u) => (raise * deg * (1.5 - u)) / n + (nod(t) * (0.5 + u)) / n + (u > 0.95 ? headUp * deg : 0), (u) => (turn * deg) / n + (sway(t) * u * 1.6) / n), tl = off(TAIL, body(TAIL[0]), (u) => (-0.5 * nod(t - 0.2) * u) / 5, (u) => (wag(t) * (0.4 + u)) / 5);
    return [...row(spine, up), ...row(tl, up), ...row(neck, up), ...HIP.flatMap((h, k) => { const f = foot(k, t); return row(legOf(body(h), f.p, fwd, FOLD[k], f.up), fwd); })];
  };
  for (let i = 0; i < count; i++) track.push(pose(A + i / fps));
  const at = (t: number): Joint[] => { const u = clamp((t - A) * fps, 0, count - 1.001), i = Math.floor(u), f = u - i, a = track[i], b = track[i + 1]; return a.map((j, k) => ({ p: mix(j.p, b[k].p, f), x: mix(j.x, b[k].x, f), y: mix(j.y, b[k].y, f) })); };
  // ropes: each hangs from a joint and is left behind when that sets off, and runs on when it stops (a pendulum of some three metres)
  const swung = REST.map((_, k) => { const out: V3[] = [[0, 0, 0]], v: V3 = [0, 0, 0], q: V3 = [0, 0, 0], w = 1.75, still = 0.16; for (let i = 1; i < count; i++) { const [a, b, c] = [track[Math.max(0, i - 2)][k].p, track[i - 1][k].p, track[i][k].p]; for (const e of [0, 2] as const) { const acc = clamp((c[e] - 2 * b[e] + a[e]) * fps * fps, -14, 14); v[e] += (-0.3 * acc - w * w * q[e] - 2 * still * w * v[e]) / fps; q[e] += v[e] / fps; } out.push([clamp(q[0], -0.8, 0.8), 0, clamp(q[2], -0.8, 0.8)]); } return out; });
  return {
    at, falls, lifts, foot: (k, t) => foot(k, t).p, swing: (k, t) => { const u = clamp((t - A) * fps, 0, count - 1.001), i = Math.floor(u); return mix(swung[k][i], swung[k][i + 1], u - i); },
    shock: (t) => falls.reduce((q, f) => q + (t > f.t ? smooth(0, 0.12, t - f.t) * Math.exp(-2.6 * (t - f.t)) : 0), 0), head: (t) => at(t)[AT.neck + NECK.length - 1].p,
    back: (t, u, up, z = 0) => { const j = at(t), i = clamp(u) * (SPINE.length - 1), a = Math.min(SPINE.length - 2, Math.floor(i)), p = mix(j[a].p, j[a + 1].p, i - a), y = j[a].y, x = j[a].x, r: V3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; return add(add(p, y, up), r, z); },
  };
}

export interface Look { bark: string[]; moss: string; pale: string; crowns: string[][]; vines: string[]; bloom: string }
/** What it is made of. */
export function giant(w: Giant, k: Look, o: { seed?: number; shadow?: boolean } = {}): Live {
  const R = rng(o.seed ?? 11), bark = k.bark.map(hex), moss = hex(k.moss), pale = hex(k.pale), solid: Piece[] = [], green: Piece[] = [], bindOf = { spine: chain(REST, AT.spine, SPINE.length), tail: chain(REST, AT.tail, TAIL.length), neck: chain(REST, AT.neck, NECK.length), leg: [0, 1, 2, 3].map((i) => chain(REST, AT.legs + i * LEG, LEG)) },
    ramp = (t: number): V3 => { const u = clamp(t) * (bark.length - 1.001), i = Math.floor(u); return mix(bark[i], bark[i + 1], u - i); },
    // long furrowed skin, mossy above and where the water reaches
    skin = (_i: number, q: number, p: V3): V3 => mix(ramp(0.45 + 0.4 * Math.sin(q * 1.9 + Math.sin(p[1] * 0.7 + p[0] * 0.5) * 1.6) + 0.3 * (vnoise(p[0] * 0.9 + 50, p[1] * 0.8 + p[2] + 50, 3) - 0.5)), moss, 0.85 * smooth(0.52, 0.74, vnoise(p[0] * 0.5 + 40, p[1] * 0.33 + p[2] * 0.6 + 40, 5) + 0.22 * smooth(3.2, 0.4, p[1]) + 0.3 * smooth(14.6, 16.2, p[1]))),
    furrow = (_i: number, q: number, p: V3) => 1 + 0.075 * Math.sin(q * 1.9 + Math.sin(p[1] * 0.7) * 1.5) + 0.05 * Math.sin(q * 4.3 + p[1] * 0.4), fine = (l: V3[], n: number): V3[] => Array.from({ length: n + 1 }, (_, i) => { const u = (i / n) * (l.length - 1), j = Math.min(l.length - 2, Math.floor(u)), f = u - j, g = (m: number) => l[clamp(m, 0, l.length - 1)], [a, b, c, d] = [g(j - 1), g(j), g(j + 1), g(j + 2)]; return [0, 1, 2].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * f + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * f * f + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * f ** 3)) as V3; });
  // ---- Legs, and toes like roots
  HIP.forEach((h, i) => {
    const m = new Mesh("solid", true), p = fine(REST.slice(AT.legs + i * LEG, AT.legs + (i + 1) * LEG).map((j) => j.p), 34), n = p.length - 1;
    p[0] = add(h, [0, 1.0, -Math.sign(h[2]) * 0.6]);
    tube(m, { p, r: p.map((_, j) => { const t = j / n; return lerp(1.25, 0.5, smooth(0, 0.4, t)) + 0.17 * Math.exp(-(((t - 0.44) / 0.055) ** 2)) + 0.1 * Math.exp(-(((t - 0.87) / 0.05) ** 2)) + 0.42 * smooth(0.9, 1, t); }), w: p.map(() => 0) }, 20, skin, { relief: furrow });
    const f = FOOT[i], toes = new Mesh("solid", true);
    for (let q = 0; q < 6; q++) { const a = (q / 6) * TAU + 0.3, L = q % 3 === 0 ? 2.5 : 1.9; tube(toes, { p: [[f[0], 0.95, f[2]], [f[0] + Math.cos(a) * 0.8, 0.62, f[2] + Math.sin(a) * 0.8], [f[0] + Math.cos(a) * L * 0.7, 0.24, f[2] + Math.sin(a) * L * 0.7], [f[0] + Math.cos(a + 0.15) * L, 0.02, f[2] + Math.sin(a + 0.15) * L]], r: [0.52, 0.42, 0.26, 0.07], w: [0, 0, 0, 0] }, 9, skin); }
    solid.push({ mesh: m.done(), bind: bindOf.leg[i] }, { mesh: toes.done(), bind: () => [AT.legs + i * LEG + LEG - 1, AT.legs + i * LEG + LEG - 1, 0] });
  });
  // ---- Its trunk, neck and tail, each a long furrowed limb
  const limb = (l: V3[], n: number, r: (u: number) => number, sides: number, bind: Piece["bind"], cols = skin, wide = 1) => { const m = new Mesh("solid", true), p = fine(l, n); tube(m, { p, r: p.map((_, j) => r(j / n)), w: p.map(() => 0) }, sides, cols, { relief: (i, q, x) => furrow(i, q, x) * (1 + (wide - 1) * Math.abs(Math.sin((q / sides) * TAU))) }); solid.push({ mesh: m.done(), bind }); };
  const HULL: V3[] = [[-7.2, 14.1, 0], [-6, 14.2, 0], [-3, 14.3, 0], [0, 14.3, 0], [3, 14.3, 0], [5.6, 14.5, 0], [6.9, 15.2, 0]], girth = (u: number) => 0.5 + 2.35 * Math.sin(Math.PI * clamp(0.06 + 0.9 * u)) ** 0.55;
  limb(HULL, 30, girth, 26, bindOf.spine);
  limb(NECK, 40, (u) => lerp(1.75, 0.55, smooth(0, 0.55, u)) - 0.06 * u, 18, bindOf.neck);
  limb(TAIL, 24, (u) => lerp(0.95, 0.16, u ** 0.7), 12, bindOf.tail);
  // its head: a long smooth wedge, pale like peeled wood, and branches on it that flower
  {
    const e = NECK[NECK.length - 1], a = NECK[NECK.length - 2], d = norm(dif(e, a)), tip = AT.neck + NECK.length - 1, m = new Mesh("solid", true), on: Piece["bind"] = () => [tip, tip, 0], q = (f: number, up: number, z = 0): V3 => add(add(e, d, f), [-d[1], d[0], 0], up).map((v, i) => v + (i === 2 ? z : 0)) as V3;
    tube(m, { p: [q(-0.7, 0), q(-0.2, 0.06), q(0.4, 0.1), q(1.0, 0.06), q(1.7, -0.04), q(2.3, -0.14), q(2.6, -0.2)], r: [0.46, 0.62, 0.66, 0.56, 0.4, 0.27, 0.1], w: [0, 0, 0, 0, 0, 0, 0] }, 14, (i, s, p) => mix(mix(pale, bark[bark.length - 1], 0.25 + 0.2 * Math.sin(s * 2.1 + p[0])), moss, i < 2 ? 0.6 : 0));
    solid.push({ mesh: m.done(), bind: on });
    const horn = new Mesh("solid", true), fl = new Mesh("foliage", true);
    for (const z of [1, -1]) {
      const root = q(0.05, 0.45, 0.24 * z), limbs: Limb[] = [{ p: [root, add(root, [-0.5, 0.9, 0.35 * z]), add(root, [-0.7, 1.9, 0.75 * z]), add(root, [-0.4, 2.9, 0.95 * z])], r: [0.15, 0.12, 0.08, 0.03], w: [0, 0, 0, 0] }, { p: [add(root, [-0.5, 0.9, 0.35 * z]), add(root, [-1.3, 1.5, 0.6 * z]), add(root, [-1.8, 2.3, 0.6 * z])], r: [0.1, 0.07, 0.02], w: [0, 0, 0] }, { p: [add(root, [-0.7, 1.9, 0.75 * z]), add(root, [-0.2, 2.3, 1.3 * z]), add(root, [0.2, 2.9, 1.6 * z])], r: [0.07, 0.05, 0.02], w: [0, 0, 0] }];
      for (const l of limbs) { tube(horn, l, 7, (_i, s) => ramp(0.4 + 0.3 * Math.sin(s * 2))); const t = l.p[l.p.length - 1]; crown(fl, t, [0.6, 0.4, 0.6], { size: 0.17, cols: [k.bloom, k.bloom, k.crowns[0][2]].map(hex), R, cover: 1.0 }); }
    }
    solid.push({ mesh: horn.done(), bind: on }), green.push({ mesh: fl.done(), bind: on, stirs: 0.03 });
  }
  // ---- The turf and the wood on its back
  const top = (x: number, z: number): number => { const u = clamp((x + 7.2) / 14.1), r = girth(u); return 14.25 + Math.sqrt(Math.max(0, r * r - z * z)) * 0.98; }, turf = new Mesh("foliage", true);
  for (let i = 0; i < 80; i++) { const x = lerp(-6.6, 6.2, R()), z = (R() - 0.5) * 4.6, rr = 0.8 + 0.7 * R(); crown(turf, [x, top(x, z) - 0.15, z], [rr, rr * 0.42, rr], { size: 0.17, cols: k.crowns[0].map(hex), R, heart: [x, 14, 0], cover: 0.95, low: 13, top: 18 }); }
  for (let i = 0; i < 34; i++) { const u = R() * 0.55, j = u * (NECK.length - 1), a = Math.floor(j), p = mix(NECK[a], NECK[a + 1], j - a), rr = 0.5 + 0.4 * R(); crown(turf, add(p, [0, lerp(1.45, 0.75, u / 0.55), (R() - 0.5) * 1.3]), [rr, rr * 0.45, rr], { size: 0.14, cols: k.crowns[0].map(hex), R, cover: 0.9 }); }
  green.push({ mesh: turf.done(), bind: (p) => (p[0] > 6 ? bindOf.neck(p) : bindOf.spine(p)), stirs: 0.03 });
  const stands: [number, number, number, string, number][] = [[-5.2, -0.6, 3.4, "birch", 1], [-3.6, 0.9, 5.4, "oak", 0], [-2.0, -1.0, 4.2, "maple", 2], [-0.6, 0.7, 6.6, "beech", 0], [1.0, -0.9, 5.0, "birch", 1], [2.4, 0.9, 5.8, "oak", 2], [3.9, -0.5, 4.0, "maple", 0], [5.2, 0.7, 2.8, "birch", 1]];
  for (const [i, [x, z, h, kind, c]] of stands.entries()) {
    const name = MODELS[`painted-${kind}`] ? `painted-${kind}` : "painted-oak", foot: V3 = [x, top(x, z) - 0.25, z], b = bindOf.spine(foot), cols = k.crowns[c].map(hex);
    for (const d of [MODELS[name](i + 3, { h: h * 2.2, detail: 1 })].flat() as MeshData[]) {
      const s = 1 / 2.2, positions = Float32Array.from(d.positions, (v, j) => v * s + foot[j % 3]), leafy = d.kind === "foliage", colors = leafy ? Float32Array.from(d.colors) : d.colors;
      if (leafy) for (let j = 0; j < colors.length; j += 3) { const l = clamp((0.3 * d.colors[j] + 0.6 * d.colors[j + 1] + 0.1 * d.colors[j + 2] - 0.12) / 0.45) * (cols.length - 1.001), q = Math.floor(l); (colors as Float32Array).set(mix(cols[q], cols[q + 1], l - q), j); }
      (leafy ? green : solid).push({ mesh: { ...d, positions, colors, indices: d.indices ?? Uint32Array.from({ length: d.positions.length / 3 }, (_, j) => j) }, bind: () => b, hang: (p) => -Math.max(0, p[1] - foot[1]) * 0.9, stirs: leafy ? 0.05 : 0 });
    }
  }
  // ---- What hangs from it: moss and creepers, in ropes of leaves
  const ropes = (n: number, from: () => { p: V3; out: V3; bind: [number, number, number]; long: number }) => { for (let i = 0; i < n; i++) { const q = from(), m = new Mesh("foliage", true), c = hex(k.vines[Math.floor(R() * k.vines.length)]), L = q.long, step = 0.17; for (let j = 0; j < L / step; j++) leaf(m, [q.p[0] + 0.07 * Math.sin(j * 0.45 + i), q.p[1] - j * step, q.p[2] + 0.07 * Math.cos(j * 0.5 + i)], norm(add(q.out, [R() - 0.5, 0.2, R() - 0.5])), norm(add(q.out, [0, 0.6, 0])), 0.13 * (1 - 0.35 * ((j * step) / L)), tone(c, 0.72 + 0.4 * R()), 0.85, R, 0.5); green.push({ mesh: m.done(), bind: () => q.bind, hang: (p) => Math.max(0, q.p[1] - p[1]), stirs: 0.025 }); } };
  ropes(150, () => { const x = lerp(-6.4, 6.2, R()), side = R() < 0.5 ? 1 : -1, a = lerp(-0.5, 0.9, R()), r = girth(clamp((x + 7.2) / 14.1)), p: V3 = [x, 14.25 - Math.sin(a) * r * 0.96, side * Math.cos(a) * r * 0.98]; return { p, out: [0, -0.2, side], bind: bindOf.spine(p), long: 0.8 + 4.6 * R() ** 1.7 }; });
  ropes(54, () => { const j = R() * (NECK.length - 2.4), a = Math.floor(j), side = R() < 0.5 ? 1 : -1, r = lerp(1.6, 0.55, smooth(0, 4.4, j)), p = add(mix(NECK[a], NECK[a + 1], j - a), [0, -0.5 * r, 0.8 * r * side]); return { p, out: [0, 0, side], bind: bindOf.neck(p), long: 0.6 + 2.6 * R() ** 1.6 }; });
  ropes(48, () => { const i = Math.floor(R() * 4), j = 0.2 + 2.6 * R(), a = Math.floor(j), l = REST.slice(AT.legs + i * LEG, AT.legs + (i + 1) * LEG), an = R() * TAU, r = lerp(1.0, 0.5, j / 3), p = add(mix(l[a].p, l[a + 1].p, j - a), [Math.cos(an) * r, 0, Math.sin(an) * r]); return { p, out: [Math.cos(an), 0, Math.sin(an)], bind: bindOf.leg[i](p), long: 0.5 + 2.4 * R() ** 1.5 }; });
  ropes(12, () => { const j = R() * 4.4, a = Math.floor(j), p = mix(TAIL[a], TAIL[a + 1], j - a); return { p, out: [0, 0, 1], bind: bindOf.tail(p), long: 0.5 + 1.6 * R() }; });
  return rigged({ rest: REST, at: w.at, swing: w.swing, shiver: (t) => Math.min(1, w.shock(t)), solid, leaves: green, thin: "0.6", shadow: o.shadow });
}
export const GIANT = { joints: AT, legs: LEG };
void along; void ({} as Knot);
