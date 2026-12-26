// Two great buildings that people have left, made to be painted: a stair of eight square steps that stands in the flooded forest with a tree on its
// head, and a castle on the moor's hill. Both are of single stones, laid in courses, that one may walk up to; one of each to its country.
import { UP, add, along, cross, dot, hex, lerp, mix, mul, norm, rng, smooth, tone, tube, type Limb, type Mesh, type V3 } from "./mesh";
import { DEG, TAU, azel, draw, plan, ramp } from "./painted";
import { KNOT, rootwood } from "./painted-flood";
import { built, quad, yard, type Yard } from "./painted-homes";
import { chunk, colours, curve, dab, facet, h1, habitOf, mottle, r_ } from "./painted-kit";
import { climbing, tufts } from "./painted-wayside";
import type { MeshData, Model } from "./types";

/** A squared stone: its middle, its three half sides (out, up, along) and its frame. Its under side and its back are left out. `worn`: how far its corners are pushed about (m). */
function stone(m: Mesh, c: V3, [a, b, l]: V3, [out, up, side]: V3[], seed: number, worn: number, col: (p: V3, top: boolean) => V3) {
  const at = (i: number, j: number, k: number): V3 => {
      const e = (q: number) => worn * (h1(seed * 3.1 + q * 1.7 + (i + 1) * 5.3 + (j + 1) * 2.9 + (k + 1) * 7.7) - 0.5) * 2;
      return along(c, out, i * a + (i > 0 ? e(1) : 0), up, j * b + (j > 0 ? e(2) : 0), side, k * l + e(3));
    },
    face = (ps: V3[], n: V3, top = false) => facet(m, ps, n, (p) => col(p, top), (p) => (top ? 1 : 0.62 + 0.3 * smooth(-b, b, dot(add(p, mul(c, -1)), up))), 0.35);
  face([at(1, -1, -1), at(1, -1, 1), at(1, 1, 1), at(1, 1, -1)], out);
  face([at(-1, 1, -1), at(1, 1, -1), at(1, 1, 1), at(-1, 1, 1)], up, true);
  for (const k of [-1, 1]) face([at(-1, -1, k), at(1, -1, k), at(1, 1, k), at(-1, 1, k)], mul(side, k));
}

// ------------------------------------------------------------ the drowned stair

const STEPS = 8,
  WIDE = 27,
  IN = 2.9,
  /** Half the width of a step (1 to 8), and how high its top lies. */
  halfOf = (k: number) => WIDE - IN * (k - 1),
  topOf = (k: number) => 2 * k - 1.4;
/** How high one stands on it, `x` and `z` from its middle: its steps, and the flight that leads up them on +x. */
export function stairTop(x: number, z: number) {
  const w = Math.max(Math.abs(x), Math.abs(z)),
    k = Math.min(STEPS, Math.ceil((WIDE - w) / IN)),
    y = k > 0 ? topOf(k) : -9;
  return Math.abs(z) < 3.2 && x > 6 ? Math.max(y, Math.min(topOf(STEPS), 0.6 + (WIDE + 0.9 - x) / 1.45)) : y;
}
const drownedstair: Model = (seed, P) => {
  const Y = yard(seed, P),
    { m, detail, ph } = Y,
    habit = habitOf(seed),
    R = rng(seed * 419 + 5),
    own = colours("#6f695d", "#958c7a", "#b9ae98"),
    moss = colours("#3f4c28", "#64733a", "#8b9350"),
    weed = hex("#3d4428"),
    // green lies where it is damp and level, in drifts, and more of it under the tree
    paint = (id: number) => (p: V3, top: boolean): V3 => {
      const damp = 0.5 + 0.5 * Math.sin(p[0] * 0.23 + ph) * Math.sin(p[2] * 0.27 + ph * 2) + 0.25 * Math.sin(p[0] * 0.9 + p[2] * 0.7),
        g = (top ? 0.95 : 0.5) * smooth(top ? 0.3 : 0.6, top ? 0.75 : 1.1, damp + 0.02 * p[1]),
        c = tone(ramp(own, 0.2 + 0.65 * h1(id * 3.7) + (top ? 0.12 : 0)), mottle(p, 1.3, ph));
      return mix(mix(c, ramp(moss, 0.35 + 0.5 * h1(id * 1.9) + (top ? 0.15 : -0.15)), g), weed, 0.8 * smooth(1.1, 0.1, p[1] + 0.3 * Math.sin(p[0] + p[2])));
    },
    sides: [V3, V3][] = [[[1, 0, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0]], [[0, 0, -1], [1, 0, 0]]];
  let id = 1;
  for (let k = 1; k <= STEPS; k++) {
    const W = halfOf(k),
      top = topOf(k),
      foot = k === 1 ? -3.6 : top - 2,
      courses = detail === 2 ? (k === 1 ? 3 : 2) : 1,
      high = (top - foot) / courses;
    // what is behind its stones: seen where some are gone
    const core = W - (detail ? 1.1 : 0),
      dark = tone(own[0], 0.62);
    for (const [o, s] of sides) quad(m, [along(mul(o, core), s, -core, UP, foot - 0.2), along(mul(o, core), s, core, UP, foot - 0.2), along(mul(o, core), s, core, UP, top - 0.05), along(mul(o, core), s, -core, UP, top - 0.05)], o, detail ? dark : [paint(id)(along(mul(o, W), UP, foot), false), paint(id)(along(mul(o, W), s, W, UP, foot), false), paint(id)(along(mul(o, W), s, W, UP, top), false), paint(id++)(along(mul(o, W), UP, top), false)], detail ? 0.4 : 0.8);
    if (detail) quad(m, [[-core, top - 0.05, -core], [core, top - 0.05, -core], [core, top - 0.05, core], [-core, top - 0.05, core]], UP, tone(mix(own[1], moss[1], 0.55), 0.82), 0.7);
    else for (const [o, s] of sides) { const q = halfOf(k + 1) - 0.1, ps = [along(mul(o, W), s, -W, UP, top), along(mul(o, W), s, W, UP, top), along(mul(o, q), s, q, UP, top), along(mul(o, q), s, -q, UP, top)]; quad(m, ps, UP, ps.map((p) => paint(id)(p, true))), id++; }
    if (!detail) continue;
    sides.forEach(([o, s], e) => {
      const L = e < 2 ? W : W - 1,
        gone: [number, number][] = [];
      for (let c = courses - 1; c >= 0; c--) {
        const long = detail === 2 ? 2.3 : 5.2,
          n = Math.max(2, Math.round((2 * L) / long));
        for (let i = 0; i < n; i++) {
          const cut = (j: number) => (j <= 0 ? -L : j >= n ? L : lerp(-L, L, (j + 0.22 * (h1(j * 3.3 + c * 5.1 + k * 7.7 + e) - 0.5) + 0.5 * (c % 2) * (j % n ? 1 : 0)) / n)),
            a = cut(i),
            b = Math.min(L, cut(i + 1)),
            mid = (a + b) / 2;
          if (b - a < 0.2) continue;
          // (hidden behind the flight)
          if (e === 0 && Math.abs(a) < 3.6 && Math.abs(b) < 3.6) continue;
          // what is broken is broken from above, and the corners first: some of them right down
          const corner = smooth(0.66, 1, Math.abs(mid) / L) * (0.35 + 0.65 * h1(k * 1.3 + e * 4.1 + (mid > 0 ? 9 : 0) + ph)),
            wound = Math.exp(-(((mid - 0.5 * L * Math.sin(e * 2.7 + ph)) / 5) ** 2)) * smooth(2, 5, k) * (e === habit % 4 ? 1 : 0.35);
          const lost = h1(id * 1.37 + ph) < 0.03 + 0.75 * corner ** 2 + 0.55 * wound;
          if (c === courses - 1 ? lost : lost && gone.some(([x, y]) => x < mid && y > mid)) { gone.push([a, b]), id++; continue; }
          const out = 0.12 * (h1(id * 2.3) - 0.3) + (c === courses - 1 ? 0.1 : 0),
            sunk = 0.07 * h1(id * 4.1),
            deep = 0.85;
          stone(m, along(mul(o, W - deep + out), s, mid, UP, foot + (c + 0.5) * high - sunk / 2), [deep, high / 2 - sunk / 2, (b - a) / 2 - 0.025 * detail], [o, norm(along(UP, s, 0.03 * (h1(id * 1.1) - 0.5))), s], id, [0, 0.1, 0.055][detail], paint(id)), id++;
        }
      }
    });
  }
  // ---- the flight on +x, between two walls that go up with the steps
  const rise = [2, 0.7, 0.34][detail],
    xAt = (y: number) => WIDE + 0.9 - 1.45 * (y - 0.6);
  for (let y = -3.4; y < topOf(STEPS) - 0.05; y += rise) {
    const t = Math.min(topOf(STEPS), y + rise),
      parts = detail === 2 ? 2 : 1;
    for (let j = 0; j < parts; j++) {
      const z0 = lerp(-3.25, 3.25, j / parts + (j ? 0.12 * Math.sin(y * 9) : 0)),
        z1 = lerp(-3.25, 3.25, (j + 1) / parts + (j + 1 < parts ? 0.12 * Math.sin(y * 9) : 0)),
        d = detail === 2 ? 0.05 * (h1(id * 1.3) - 0.5) : 0,
        x = xAt(t) + (detail === 2 ? 0.1 * (h1(id * 2.1) - 0.5) : 0),
        back = xAt(t + rise) - 0.15,
        c = paint(id++);
      facet(m, [[x, y - 0.1, z0], [x, y - 0.1, z1], [x, t + d, z1], [x, t - d, z0]], [1, 0, 0], (p) => c(p, false), 0.7), facet(m, [[x, t - d, z0], [x, t + d, z1], [back, t + d, z1], [back, t - d, z0]], UP, (p) => c(p, true), 1);
    }
  }
  for (let k = 0; k <= STEPS; k++)
    for (const s of [-1, 1]) {
      const y = topOf(k),
        lost = detail && h1(k * 3.1 + s + ph) < 0.2,
        hi = y + (lost ? 0.05 : 0.8),
        lo = y - 2.8;
      stone(m, [xAt(y) + 0.2, (hi + lo) / 2, s * 3.95], [1.62, (hi - lo) / 2, 0.7], [[1, 0, 0], UP, [0, 0, 1]], id, 0.05 * detail, paint(id)), id++;
      if (detail && !lost) stone(m, [xAt(y) + 0.25, hi + 0.11, s * 3.95], [1.78, 0.13, 0.84], [[1, 0, 0], UP, [0, 0, 1]], id, 0.04 * detail, paint(id)), id++;
    }
  // ---- doors in it, to both sides of the flight: one whole, one fallen in
  for (const s of [-1, 1]) {
    const whole = s > 0 !== habit % 2 > 0,
      z = s * 11.6,
      f: V3[] = [[1, 0, 0], UP, [0, 0, 1]],
      put = (c: V3, h: V3, g = f, w = 0.05) => stone(m, c, h, g, id, detail ? w : 0, paint(id++));
    quad(m, [[21.75, 2.5, z - 1.2], [21.75, 2.5, z + 1.2], [21.75, whole ? 5.7 : 4.7, z + 1.2], [21.75, whole ? 5.7 : 4.7, z - 1.2]], [1, 0, 0], hex("#17170f"), 0.1);
    for (const q of [-1, 1]) {
      const tall = whole ? 3 : q > 0 ? 2.5 : 1.5;
      if (detail === 2) for (let c = 0; c < 3; c++) (c + 1) * 1 <= tall + 0.6 && put([20.7, 2.55 + (c + 0.5) * (tall / 3) , z + q * 1.65], [2.3, tall / 6, 0.5 + 0.04 * (c % 2)]);
      else put([20.7, 2.55 + tall / 2, z + q * 1.65], [2.3, tall / 2, 0.5]);
    }
    if (whole) put([20.75, 5.95, z], [2.5, 0.42, 2.75]), detail && put([20.4, 6.62, z], [2.0, 0.28, 2.2]), detail && put([20.2, 7.1, z], [1.7, 0.24, 1.5]);
    else if (detail) put([23.1, 3.35, z - 0.4], [0.5, 0.42, 2.2], [norm([1, 0.1, 0.35]), norm([-0.1, 1, 0.42]), norm([-0.3, -0.42, 1])]);
  }
  // ---- on its head the walls of a small room, and out of it the tree
  const head = topOf(STEPS);
  for (const [o, s] of detail ? sides : [])
    for (let c = 0; c < 4; c++)
      for (let i = 0; i < 3; i++) {
        const q = (i - 1) * 2.4 + 0.5 * (c % 2) - 0.25,
          door = o[0] === 1 && i === 1;
        if (door ? c < 3 || habit % 3 === 0 : h1(id++ * 1.9 + ph) < c * 0.26) continue;
        stone(m, along(mul(o, 3.9), s, q, UP, head + 0.42 + c * 0.84), [0.45, 0.42, 1.18], [o, UP, s], id, 0.05, paint(id)), id++;
      }
  const p = plan(rootwood, [19, 21], habit, 20),
    kn = KNOT[habit] * p.h,
    lift = head + 3.4 - kn,
    out = draw(p, detail).map((d) => { const q = d.positions; for (let i = 1; i < q.length; i += 3) q[i] += lift; return d; });
  const cs = colours("#2f281f", "#544838", "#7a6b56"),
    n = [6, 11, 15][detail];
  for (let i = 0; i < n; i++) {
    // its roots go out over the edge and down from step to step, hold on to each, and thin out
    const a0 = lerp(28 * DEG, 332 * DEG, (i + 0.5) / n) + 0.12 * (h1(i * 2.1 + ph) - 0.5),
      last = Math.max(1, Math.round(STEPS - 2 - 4.6 * h1(i * 3.7 + ph) - (i % 4 === 0 ? 2 : 0))),
      r0 = lerp(0.4, 0.78, h1(i * 1.3 + ph)) * [1.5, 1.15, 1][detail],
      ps: V3[] = [[0.3 * Math.cos(a0), head + 4.3, 0.3 * Math.sin(a0)], [1.7 * Math.cos(a0), head + 3.2, 1.7 * Math.sin(a0)]],
      go = (r: number, y: number, a: number) => ps.push([r * Math.cos(a), y, r * Math.sin(a)]);
    let a = a0;
    go(3.6, head + (detail ? 2.1 : 1), a), go(5.2, head + 0.3, a);
    for (let k = STEPS; k >= last; k--) {
      const e = halfOf(k) / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))),
        t = r0 * lerp(1, 0.4, (STEPS - k) / 7);
      go(e - 0.75, topOf(k) + 0.4 * t + 0.1, a - 0.012), go(e - 0.05, topOf(k) + 0.42 * t + 0.1, a), go(e + 0.16 + 0.6 * t, topOf(k) - 0.3, a), go(e + 0.2 + 0.55 * t, topOf(k) - 1.5, a + 0.01);
      a += (0.13 * (h1(i * 5.1 + k * 2.3) - 0.5) * 8) / k;
      if (k > last) go(e + 0.95, topOf(k - 1) + 0.42 * t + 0.08, a);
    }
    const l: Limb = { p: [], r: [], w: [] },
      N = Math.round(ps.length * [1, 1.2, 2][detail]);
    for (let j = 0; j <= N; j++) l.p.push(curve(ps, j / N)), l.r.push(r0 * lerp(1.15, 0.24, (j / N) ** 0.8) * (1 + 0.14 * Math.sin(j * 1.7 + i))), l.w.push(0);
    tube(m, l, [3, 5, 7][detail], (j, q, x) => mix(ramp(cs, 0.5 + 0.28 * Math.sin(q * 2.3 + i + j * 0.3) + 0.26 * (h1(j * 3 + q * 5 + i) - 0.5)), moss[1], 0.35 * smooth(0.4, 0.9, h1(Math.floor(j / 3) * 1.7 + i))), { open: 0.85 });
  }
  // what has fallen lies on the steps below and in the water; ferns and grass in the joints
  for (let i = 0; i < [5, 22, 46][detail]; i++) {
    const a = r_(R, 0.4, TAU - 0.4),
      w = r_(R, 9, 32),
      c: V3 = [w * Math.cos(a) * 1.05, 0, w * Math.sin(a) * 1.05],
      y = stairTop(c[0], c[2]),
      q = r_(R, 0.3, 0.95);
    chunk(m, [c[0], y < -2 ? -0.75 + 0.5 * q : y - 0.05, c[2]], [q * 1.2, q * 0.8, q], i * 3.3 + ph, paint(i * 7)(c, i % 2 > 0), detail < 2);
  }
  if (detail) {
    const green = colours("#33471f", "#587030", "#8ea04a"),
      at = Array.from({ length: detail === 2 ? 60 : 30 }, (_, i): V3 => { const k = 1 + Math.floor(8 * h1(i * 1.9 + ph)), [o, s] = sides[i % 4], w = halfOf(k) - (i % 3 ? 1.9 : 0.25), z = halfOf(k) * 0.9 * (2 * h1(i * 3.3 + ph) - 1); return along(mul(o, w), s, i % 4 === 0 && Math.abs(z) < 5 ? 7 : z, UP, topOf(k) + 0.05); });
    at.forEach((c, i) => {
      if (Math.max(Math.abs(c[0]), Math.abs(c[2])) < 6) return;
      // some let themselves down over the edge, others stand
      const o: V3 = Math.abs(c[0]) > Math.abs(c[2]) ? [Math.sign(c[0]), 0, 0] : [0, 0, Math.sign(c[2])], N = detail === 2 ? 13 : 6;
      for (let j = 0; j < N; j++) {
        const e = (q: number) => h1(i * 7.1 + j * 1.7 + q * 2.9), b = e(1) * TAU, L = (i % 3 ? 0.9 : 1.5) * (0.6 + 0.6 * e(2)), side: V3 = [-o[2], 0, o[0]],
          base = i % 3 ? along(c, azel(b, 0), 0.25 * e(3)) : along(c, side, 2.2 * (e(3) - 0.5), o, 0.35),
          d = i % 3 ? norm(along(UP, azel(b, 0), 0.9 + 0.6 * e(4))) : norm(along(mul(UP, -1), side, 0.3 * (e(4) - 0.5), o, 0.12));
        dab(Y.leaf, base, along(base, d, L), i % 3 ? azel(b + 1.57, 0) : side, 0.24 * L * (detail === 2 ? 1 : 1.7), i % 3 ? norm(along(UP, azel(b, 0), 0.4)) : norm(along(o, UP, 0.4)), green[0], ramp(green, 0.45 + 0.5 * e(5)), 0, i % 3 ? 0.4 : 0.15);
      }
    });
  }
  return [...built(Y, [0, 0], 0), ...out] as MeshData[];
};

// ------------------------------------------------------------ the castle

/** An opening: where along the wall its middle is, half its width, its sill, and where its round head begins (or, `flat`, ends). */
interface Hole { s: number; w: number; sill: number; spring: number; flat?: boolean; pointed?: boolean }
interface Wall { on: (s: number) => { p: V3; n: V3 }; from: number; to: number; high: (s: number) => number; thick: number; holes?: Hole[]; foot?: number; seed: number; round?: boolean }
/** Half as wide as an opening is at a height (0: closed there). */
const wideAt = (o: Hole, y: number) => (y < o.sill || (o.flat && y > o.spring) ? 0 : y <= o.spring ? o.w : o.pointed ? Math.max(0, o.w * (1 - ((y - o.spring) / (o.w * 1.7)) ** 1.6)) : Math.sqrt(Math.max(0, o.w ** 2 - (y - o.spring) ** 2)));
/** A wall of single stones, right through, course over course: broken off where `high` says, a stone at a time. */
function wall(Y: Yard, W: Wall, cs: V3[], moss: V3, course: number, long: number) {
  const { m, detail, ph } = Y,
    foot = W.foot ?? -1.2,
    rows = Math.ceil((Math.max(...Array.from({ length: 40 }, (_, i) => W.high(lerp(W.from, W.to, i / 39)))) - foot) / course),
    at = (s: number, y: number, side: number, out = 0): V3 => { const { p, n } = W.on(s); return along([p[0], y, p[2]], n, side * (W.thick / 2 + out)); },
    /** What stands in a course: from where to where. */
    row = (j: number) => {
      const y = foot + (j + 0.5) * course, n = Math.max(1, Math.round((W.to - W.from) / long)), out: [number, number, number][] = [];
      if (j >= rows) return out;
      for (let i = -1; i <= n; i++) {
        const cut = (q: number) => W.from + ((q + 0.5 * (j % 2) + 0.24 * (h1(q * 3.1 + j * 7.3 + W.seed) - 0.5)) / n) * (W.to - W.from);
        let parts: [number, number][] = [[Math.max(W.from, cut(i)), Math.min(W.to, cut(i + 1))]];
        if (parts[0][1] - parts[0][0] < 0.05 || y > W.high((parts[0][0] + parts[0][1]) / 2) + course * (h1(i * 5.7 + j * 1.9 + W.seed) - 0.5) * 0.8) continue;
        for (const o of W.holes ?? []) { const w = wideAt(o, y); if (w > 0.05) parts = parts.flatMap(([a, b]) => [[a, Math.min(b, o.s - w)], [Math.max(a, o.s + w), b]] as [number, number][]).filter(([a, b]) => b - a > 0.06); }
        parts.forEach(([a, b]) => out.push([a, b, i * 17.3 + j * 5.9 + W.seed]));
      }
      return out;
    };
  /** Those of a course that stand on something: on the one below, or over an opening. */
  const held = (list: [number, number, number][], below: [number, number, number][], y: number) => list.filter(([a, b]) => {
    const on = (c: number, d: number) => Math.max(0, Math.min(b, d) - Math.max(a, c));
    let t = below.reduce((q, [c, d]) => q + on(c, d), 0);
    for (const o of W.holes ?? []) if (W.high(o.s) > y) t += on(o.s - wideAt(o, y - course) - 0.05, o.s + wideAt(o, y - course) + 0.05);
    return t > 0.6 * (b - a);
  });
  let above = row(0);
  for (let j = 0; j < rows; j++) {
    const here = above, y0 = foot + j * course, y1 = y0 + course;
    above = held(row(j + 1), here, foot + (j + 1.5) * course);
    here.forEach(([a, b, id], i) => {
      const own = ramp(cs, 0.12 + 0.76 * h1(id * 1.3)), damp = 0.7 * smooth(1.6, -0.2, y0 + 0.5 * Math.sin(a * 0.9 + ph)),
        col = (p: V3, low: boolean, top = false) => tone(mix(own, moss, top ? 0.72 : damp), mottle(p, 0.9, ph) * (low ? 0.84 : 1)), tilt = (q: number) => 0.22 * (h1(id * 2.7 + q) - 0.5);
      for (const side of [-1, 1]) {
        const { n } = W.on((a + b) / 2), u = cross(UP, n), out = detail === 2 ? 0.035 * h1(id * 3.9 + side) : 0;
        facet(m, [at(a, y0, side, out), at(b, y0, side, out), at(b, y1, side, out), at(a, y1, side, out)], norm(along(mul(n, side), u, tilt(1), UP, tilt(2))), (p, q) => col(p, q < 2), (p) => 0.55 + 0.4 * smooth(0, 1.4, p[1]), 0.8);
      }
      const bare = !above.some(([c, d]) => c <= a + 0.25 && d >= b - 0.25) && !(b - a > 0.4 && above.filter(([c, d]) => d > a && c < b).reduce((t, [c, d]) => t + Math.min(b, d) - Math.max(a, c), 0) > 0.94 * (b - a));
      if (bare) facet(m, [at(a, y1, -1), at(b, y1, -1), at(b, y1, 1), at(a, y1, 1)], UP, (p) => col(p, false, true), 1);
      const { n } = W.on(a), u = cross(UP, n), next = here[i + 1], last = here[i - 1];
      if (!last || a - last[1] > 0.03) facet(m, [at(a, y0, -1), at(a, y0, 1), at(a, y1, 1), at(a, y1, -1)], along(at(a, 0, 0), W.on(a + 0.05).p, 0) && norm(add(W.on(a).p, mul(W.on(a + 0.05).p, -1))), (p) => col(p, false), 0.5);
      if (!next || next[0] - b > 0.03) facet(m, [at(b, y0, -1), at(b, y0, 1), at(b, y1, 1), at(b, y1, -1)], norm(add(W.on(b).p, mul(W.on(b - 0.05).p, -1))), (p) => col(p, false), 0.5);
      void u;
    });
  }
  // round an arch the stones stand like the spokes of a wheel, a hand's breadth proud of the wall
  if (detail) for (const o of W.holes ?? []) {
    if (o.flat || W.high(o.s) < o.spring + o.w + 0.4) continue;
    const n = detail === 2 ? Math.max(7, Math.round(o.w * 6)) : 5, deep = Math.min(0.55, 0.3 + 0.18 * o.w), top = (t: number, r: number): [number, number] => { const a = Math.PI * t; if (!o.pointed) return [o.s - Math.cos(a) * (o.w + r), o.spring + Math.sin(a) * (o.w + r)]; const v = 1 - Math.abs(2 * t - 1), y = v * o.w * 1.7; return [o.s + Math.sign(t - 0.5) * (wideAt(o, o.spring + y) + r * (1 - v)), o.spring + y + r * v]; };
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [top(i / n, 0), top((i + 1) / n, 0), top((i + 1) / n, deep), top(i / n, deep)], own = tone(ramp(cs, 0.45 + 0.5 * h1(i * 3.3 + o.s)), 1.06), on = (q: [number, number], s: number) => at(q[0], q[1], s, 0.07);
      for (const s of [-1, 1]) facet(m, [on(a, s), on(b, s), on(c, s), on(d, s)], mul(W.on(o.s).n, s), (p) => tone(own, mottle(p, 0.8, ph)), 0.9, 0.4), facet(m, [on(c, s), on(d, s), at(d[0], d[1], s), at(c[0], c[1], s)], UP, own, 0.8, 0.5);
      facet(m, [on(a, -1), on(b, -1), on(b, 1), on(a, 1)], [0, -1, 0], tone(own, 0.7), 0.4, 0.3);
    }
  }
}
/** Broken off in steps: a line that wanders between `lo` and `hi`, higher where `peaks` say (where, how high, how wide). */
const broken = (lo: number, hi: number, seed: number, peaks: [number, number, number][] = []) => (s: number) => Math.max(lerp(lo, hi, 0.5 + 0.32 * Math.sin(s * 0.41 + seed) + 0.18 * Math.sin(s * 1.13 + seed * 3)), ...peaks.map(([at, h, w]) => h * smooth(w * 1.35, w * 0.75, Math.abs(s - at)) - (h > 5 ? 1.1 * h1(Math.floor(s / 1.1) + seed) : 0)));
const castle: Model = (seed, P) => {
  const Y = yard(seed, P),
    { detail, ph } = Y,
    habit = habitOf(seed),
    k = habit / 6,
    cs = colours("#55565a", "#7f8083", "#a5a19a"),
    moss = hex("#666f3e"),
    course = [1.7, 0.92, 0.5][detail],
    long = [5, 2.2, 1.05][detail],
    // the wall about it: a ring of nine straight pieces that follow the edge of the hill
    N = 9,
    ring = Array.from({ length: N }, (_, i): V3 => mul(azel(((i + 0.5) / N) * TAU + (i % 3 ? 0.07 : -0.06) * (1 + k), 0), 18.2 + 2.2 * h1(i * 2.3 + ph))),
    line = (a: V3, b: V3) => { const d = norm(add(b, mul(a, -1))), n = norm(cross(d, UP)); return { L: Math.hypot(b[0] - a[0], b[2] - a[2]), on: (s: number) => ({ p: along(a, d, s), n }) }; },
    round = (c: V3, r: number) => (s: number) => { const n = azel(s / r, 0); return { p: along(c, n, r), n }; },
    ivy: [Wall, number, number, number, number][] = [];
  for (let i = 0; i < N; i++) {
    const a = ring[(i + N - 1) % N], b = ring[i], { L, on } = line(a, b), seed2 = i * 7.7 + ph;
    if (i === 0) {
      // the gate, to +x: an arch in a thick block, between two round towers
      const W: Wall = { on, from: 0, to: L, high: broken(5, 8, seed2, [[L / 2, 11.4, 3.2]]), thick: 3, holes: [{ s: L / 2, w: 1.65, sill: -9, spring: 2.5 }, { s: L / 2 + 0.2, w: 0.42, sill: 5.5, spring: 6.6 }], seed: seed2 };
      wall(Y, W, cs, moss, course, long);
      for (const q of [-1, 1]) { const c = along(on(L / 2 + q * 4.6).p, on(0).n, on(0).n[0] > 0 ? 0.9 : -0.9), r = 2.4, tall = q > 0 === habit % 2 > 0 ? 19 : 9; wall(Y, { on: round(c, r), from: 0, to: TAU * r, high: broken(tall - 2.6, tall, seed2 + q), thick: 0.9, holes: [2.6, 7.4, 12.6].map((y, i) => ({ s: r * (q > 0 ? 0.5 + 0.5 * i : TAU - 0.5 - 0.5 * i), w: 0.18, sill: y, spring: y + 1.5, flat: true })), seed: seed2 + 40 * q }, cs, moss, course, long * 0.8); }
    } else {
      const low = i === 3 || i === 6 + (habit % 2), W: Wall = { on, from: 0, to: L, high: broken(low ? 0.3 : 3.6, low ? 2.4 : 8, seed2, low ? [] : [[L * 0.15, 9.6, 1.8]]), thick: 1.5, holes: low ? [] : [{ s: L * 0.62, w: 0.15, sill: 1.5, spring: 2.8, flat: true }], seed: seed2 };
      wall(Y, W, cs, moss, course, long);
      if (i % 2 === 0) ivy.push([W, L * 0.4, 3.6, 3.2, i === 4 ? -1 : 1]);
    }
  }
  // the keep: a round tower, open to one side from half way up
  const kc = mul(azel((142 + 24 * k) * DEG, 0), 13.4), kr = 5.2, open = kr * ((300 - 30 * habit) * DEG), T = TAU * kr,
    keep: Wall = { on: round(kc, kr), from: 0, to: T, high: (s) => { const o = Math.min(Math.abs(s - open), T - Math.abs(s - open)) / (T / 2); return lerp(9, 30, smooth(0.1, 0.66, o)) + 1.2 * (h1(Math.floor(s / 1.4) + ph) - 0.5); }, thick: 1.3, holes: [{ s: kr * (open / kr > Math.PI ? 0.35 : Math.PI + 0.4), w: 0.75, sill: -9, spring: 1.6 }, ...[0.9, 2.3, 3.7, 5.2, 1.6, 4.5, 3].map((a, i) => ({ s: a * kr, w: 0.42, sill: 6 + 4.6 * ((i * 2) % 5), spring: 7.8 + 4.6 * ((i * 2) % 5) }))], seed: 91 + ph };
  wall(Y, keep, cs, moss, course, long * 0.92), ivy.push([keep, open + 5, 8, 5, 1]);
  // the hall: its gable with a tall window, and one long side with three
  const ha = mul(azel((262 - 20 * k) * DEG, 0), 1), hq = cross(UP, ha), g0 = along(mul(ha, 13.2), hq, -7), g1 = along(mul(ha, 4.2), hq, -7), h1b = along(mul(ha, 4.2), hq, 6.5),
    gable = line(g0, g1), side = line(g1, h1b),
    G: Wall = { on: gable.on, from: 0, to: gable.L, high: (s) => 6.4 + 7 * (1 - Math.abs((2 * s) / gable.L - 1)) - (s > gable.L * 0.72 ? 1.6 : 0) - 0.5 * h1(Math.floor(s) + ph), thick: 1.1, holes: [{ s: gable.L / 2, w: 1.25, sill: 2.3, spring: 6.4, pointed: true }], seed: 131 + ph },
    H: Wall = { on: side.on, from: 0, to: side.L, high: broken(3, 6.6, 5 + ph, [[3, 7.6, 2.6]]), thick: 1.1, holes: [2.7, 6.6, 10.4].map((s, i) => ({ s, w: i === 1 ? 0.8 : 0.6, sill: i === 1 ? -9 : 1.5, spring: i === 1 ? 1.7 : 3.1, pointed: i !== 1 })), seed: 151 + ph };
  wall(Y, G, cs, moss, course, long), wall(Y, H, cs, moss, course, long), ivy.push([H, side.L * 0.78, 3, 2.6, 1]);
  if (detail) for (const [W, s, h, w, sd] of ivy) climbing(Y, W.on, s, h, w, W.thick / 2, sd, W.high);
  // what has come down, in heaps where the wall is low; grass at the foot of it all
  const R = rng(seed * 311 + 9);
  for (let i = 0; i < [8, 40, 90][detail]; i++) {
    const at = [3, 6 + (habit % 2), 0, 5][i % 4], a = ring[(at + N - 1) % N], b = ring[at], q = r_(R, 0.2, 0.55) * [1.8, 1.25, 1][detail], c = mul(mix(a, b, R()), 1 + (R() - 0.55) * 0.42);
    if (at === 0 && Math.abs(c[2]) < 2.4) continue;
    chunk(Y.m, along(c, UP, 0.1 * q), [q * 1.3, q * 0.85, q], i * 3.7 + ph, mix(ramp(cs, h1(i * 1.7)), moss, 0.3 * h1(i * 2.9)), detail < 2);
  }
  tufts(Y, [...ring.flatMap((p, i) => [0.2, 0.5, 0.8].map((t) => mul(mix(p, ring[(i + 1) % N], t), i % 2 ? 1.055 : 0.94))), ...[0, 1, 2, 3, 4, 5].map((i) => along(kc, azel(i, 0), kr + 0.9))], 0.5);
  return built(Y, [0, 0], 0);
};

export const RUIN_BUDGET: Record<string, number[]> = { drownedstair: [1850, 9000, 36000], castle: [2350, 8900, 28000] };
export const RUINS: Record<string, Model> = { drownedstair, castle };
