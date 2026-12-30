// Houses cut out of the snow: a dome of blocks laid in one rising spiral, a low way in, a pane of clear ice over it, and what the people
// who live there have left outside. The door looks to +x; the foot is at the origin; `lit` (0 to 1) lights the pane and the way in.
import { UP, add, along, clamp, cross, hex, lerp, mix, mul, norm, smooth, sub, tone, type V3 } from "./mesh";
import { TAU, azel } from "./painted";
import { h1, mottle } from "./painted-kit";
import { breaks, built, quad, sheet, stick, timber, yard, type Yard } from "./painted-homes";
import type { MeshData, Model } from "./types";

export const SNOWHOUSE_BUDGET: Record<string, number[]> = { snowhouse: [1300, 4600, 11500] };
const SNOW = hex("#e6ebef"),
  COOL = hex("#c3d5e2"),
  WARM = hex("#f1ece2"),
  SEAM = hex("#7fa4c0"),
  DEEP = hex("#2f5573"),
  WOOD = hex("#8a6a4a"),
  HIDE = hex("#a87c50");

/** One block's own colour. */
const cut = (k: number): V3 => tone(mix(mix(SNOW, COOL, 0.75 * h1(k * 3.7)), WARM, 0.6 * h1(k * 5.9 + 2)), 0.91 + 0.13 * h1(k * 9.1));
/** The face of a block, `a b c d` round it, its edges worn back to where it meets the next. */
function face(Y: Yard, [a, b, c, d]: V3[], out: V3, col: V3, worn = 0.05) {
  const mid = mul(add(add(a, b), add(c, d)), 0.25);
  if (!Y.detail) return quad(Y.m, [a, b, c, d], out, mix(col, SEAM, 0.12));
  const w = worn * (Y.detail > 1 ? 1 : 1.25),
    inner = [a, b, c, d].map((p, i) => {
      const s = sub(mid, p),
        l = Math.max(1e-6, Math.hypot(...s));
      return along(along(p, s, Math.min(0.45, (w * (1.2 + 0.5 * h1(p[0] * 7 + p[1] * 3 + i))) / l)), out, w * 0.75);
    });
  const E = [a, b, c, d];
  const own = (p: V3) => tone(col, mottle(p, 0.5, mid[0] * 3) * (0.97 + 0.05 * smooth(-0.3, 0.5, p[1] - mid[1])));
  if (Y.detail > 1) {
    // sawn with a knife: not quite flat, the cuts still in it
    const n = 3,
      P = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => {
        const p = mix(mix(inner[0], inner[1], i / n), mix(inner[3], inner[2], i / n), j / n);
        return i % n && j % n ? along(p, out, 0.035 * (h1(p[0] * 31 + p[1] * 17 + p[2] * 23) - 0.35)) : p;
      }));
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const q = [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]];
      quad(Y.m, q, out, q.map((p) => tone(own(p), 0.98 + 0.05 * h1(i * 3 + j * 7 + mid[1] * 9))), 0.98);
    }
  } else quad(Y.m, inner, out, inner.map(own), 0.98);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4,
      o = norm(add(out, mul(norm(sub(mix(E[i], E[j], 0.5), mid)), 0.9)));
    if (Math.hypot(...sub(E[i], E[j])) > 0.02) quad(Y.m, [E[i], E[j], inner[j], inner[i]], o, [SEAM, SEAM, mix(col, SEAM, 0.35), mix(col, SEAM, 0.35)], 0.72);
  }
}

interface Dome {
  c: V3;
  r: number;
  h: number;
  /** How much of its height is built (1: all). */
  built?: number;
  id: number;
}
const skinOf = (D: Dome) => (a: number, t: number, out = 1): V3 => {
  // (steeper at the foot than a ball, as they are built)
  const q = Math.cos(t) ** 0.86;
  return add(D.c, [Math.cos(a) * D.r * q * out, Math.sin(t) * D.h * (0.5 + 0.5 * out), Math.sin(a) * D.r * q * out]);
};
/** A dome of blocks in one spiral, each course leaning in on the last. */
function dome(Y: Yard, D: Dome) {
  const at = skinOf(D),
    c = (D.built ? 0.62 : 0.44) / D.h,
    foot = (A: number) => c * (A / TAU - 0.6),
    end = 1.32,
    stop = (D.built ?? 1) * end,
    whole = stop >= end,
    last = (stop / c + 0.6) * TAU,
    out = (a: number, t: number) => norm([Math.cos(a) * Math.cos(t), Math.sin(t) * (D.r / D.h), Math.sin(a) * Math.cos(t)]),
    // (of one half built, the end of the row is on the side one sees)
    turn = D.built ? 0.55 - last : h1(D.id) * TAU,
    /** How high its wall stands at a place, when it is not closed yet. */
    edge = (u: number) => foot(last - ((((turn + last - u) % TAU) + TAU) % TAU) + TAU);
  let A = 0,
    k = 0;
  const tops: [number, number, number][] = [];
  while (A < last - 1e-6 && k < 400) {
    const t0 = Math.max(-0.06, foot(A)),
      wide = ((Y.detail ? 0.78 : 0.92) * (0.85 + 0.3 * h1(D.id * 7 + k))) / (D.r * Math.max(0.16, Math.cos(Math.max(0, t0 + c / 2)) ** 0.86)),
      B = whole || A + 1.4 * wide < last ? A + Math.min(wide, 1.1) : last,
      lo = (x: number) => Math.max(-0.06, foot(x)),
      hi = (x: number) => Math.min(foot(x + TAU), end + 0.05),
      a0 = turn + A,
      a1 = turn + B;
    k++;
    A = B;
    if (hi(B) - lo(B) < 0.012 && hi(a0) - lo(a0) < 0.012) continue;
    const mid = (a0 + a1) / 2,
      tm = (lo(A) + hi(A)) / 2,
      // (none stands quite flush with the next)
      o = 1 + 0.012 * (h1(k * 4.3 + D.id) - 0.5) * (Y.detail ? 1 : 0),
      p = [at(a0, lo(B - (a1 - a0)), o), at(a1, lo(B), o), at(a1, hi(B), o), at(a0, hi(B - (a1 - a0)), o)];
    face(Y, p, out(mid, tm), cut(k + D.id * 13));
    if (!whole && B > last - TAU + 1e-6) tops.push([a0, a1, 0]);
  }
  // what is seen between them; within, where it stands open
  const n = [8, 14, 22][Y.detail];
  sheet(Y.m, breaks(0, TAU, TAU / n), breaks(0, 1, whole ? 0.25 : 0.5), (u, v) => at(u, v * (whole ? 1.45 : edge(u) - 0.03), 0.955), (u, v) => out(u, v), () => SEAM, { open: () => 0.6 });
  if (whole) {
    // the last block closes it
    const q = Array.from({ length: [5, 6, 8][Y.detail] }, (_, i, l = [5, 6, 8][Y.detail]) => at((i / l) * TAU + 0.3, end - 0.02, 1.004));
    quad(Y.m, q.map((p): V3 => [p[0], D.c[1] + D.h * 1.0, p[2]]), UP, cut(D.id + 77), 1);
    for (let i = 0; i < q.length; i++) {
      const j = (i + 1) % q.length;
      quad(Y.m, [q[i], q[j], [q[j][0], D.c[1] + D.h, q[j][2]], [q[i][0], D.c[1] + D.h, q[i][2]]], sub(mix(q[i], q[j], 0.5), [D.c[0], q[i][1], D.c[2]]), tone(cut(D.id + 77), 0.94), 0.95);
    }
    return;
  }
  sheet(Y.m, breaks(0, TAU, TAU / n), [0, 0.35, 0.7, 1], (u, v) => at(u, v * edge(u), 0.84), (u, v) => mul(out(u, v), -1), (p) => mix(COOL, SEAM, 0.75 - 0.4 * clamp((p[1] - D.c[1]) / D.h)), { open: (p) => 0.45 + 0.4 * clamp((p[1] - D.c[1]) / D.h) });
  for (const [a0, a1] of tops) {
    const [t0, t1] = [edge(a0 + 1e-4), edge(a1 - 1e-4)];
    if (Math.abs(t0 - t1) < c * 0.5) quad(Y.m, [at(a0, t0), at(a1, t1), at(a1, t1, 0.84), at(a0, t0, 0.84)], UP, tone(cut(a0 * 9), 1.02), 1);
  }
  // the end of the last row
  const z = turn + last;
  quad(Y.m, [at(z, stop), at(z, stop + c), at(z, stop + c, 0.84), at(z, stop, 0.84)], [-Math.sin(z), 0, Math.cos(z)], tone(SNOW, 0.96), 0.95);
}

/** The way in: a low vault of blocks from the dome outward along `yaw`, its mouth `from + long` out. */
function way(Y: Yard, D: Dome, yaw: number, long: number, o: { w?: number; h?: number; door?: V3 } = {}) {
  const d = azel(yaw, 0),
    s: V3 = [-d[2], 0, d[0]],
    w = o.w ?? 0.82,
    h = o.h ?? 1.25,
    from = D.r * 0.8,
    end = D.r + long,
    P = (x: number, a: number, k = 1): V3 => add(add(D.c, mul(d, x)), add(mul(s, Math.cos(a) * w * k), [0, Math.sin(a) ** 0.85 * h * (k + (1 - k) * 0.15) - (Math.sin(a) < 0.02 ? 0.1 : 0), 0])),
    rows = Math.max(1, Math.round((end - from) / 0.62)),
    n = 5;
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < n; j++) {
      const [x0, x1, a0, a1] = [lerp(from, end, i / rows), lerp(from, end, (i + 1) / rows), (j / n) * Math.PI, ((j + 1) / n) * Math.PI],
        am = (a0 + a1) / 2;
      face(Y, [P(x0, a0), P(x1, a0), P(x1, a1), P(x0, a1)], norm(add(mul(s, Math.cos(am)), [0, Math.sin(am), 0])), cut(i * 7 + j * 3 + D.id * 5), 0.045);
    }
  // its mouth: the ends of the last blocks, the dark within
  const seg = [5, 8, 12][Y.detail],
    k = 0.7;
  for (let j = 0; j < seg; j++) {
    const [a0, a1] = [(j / seg) * Math.PI, ((j + 1) / seg) * Math.PI];
    quad(Y.m, [P(end, a0), P(end, a1), P(end, a1, k), P(end, a0, k)], d, tone(cut(Math.floor((j / seg) * n) + D.id * 3), 1.02), 0.95);
    quad(Y.m, [P(end, a0, k), P(end, a1, k), P(end - 0.7, a1, k), P(end - 0.7, a0, k)], mul(norm(add(mul(s, Math.cos(a0)), [0, Math.sin(a0) + 0.01, 0])), -1), [SEAM, SEAM, DEEP, DEEP], 0.4);
  }
  const lit = h1(D.id * 3.1 + Y.ph) < Y.lit,
    back = Array.from({ length: seg + 1 }, (_, j) => P(end - 0.7, (j / seg) * Math.PI, k));
  if (lit) {
    const g = back.map((p) => Y.glow.v(p, hex(p[1] - D.c[1] > 0.45 ? "#8a5226" : "#d08a40"), d, 0, 1));
    for (let j = 1; j + 1 < g.length; j++) Y.glow.tri(g[0], g[j], g[j + 1]);
  } else quad(Y.m, back, d, hex("#1d3547"), 0.4);
  if (o.door) {
    // a hide or a cloth hung in it, drawn to one side
    const c = o.door;
    sheet(Y.m, breaks(0, 1, [0.5, 0.25, 0.1][Y.detail]), breaks(0, 1, [1, 0.5, 0.25][Y.detail]), (u, v) => {
      const a = Math.PI * lerp(0.42, 0.93, u),
        top = P(end - 0.12, a, k * 0.97);
      return along([top[0], lerp(D.c[1] - 0.02, top[1], v), top[2]], d, 0.05 * Math.sin(u * 22) * (1 - 0.5 * v) + 0.03);
    }, () => d, (p, u) => tone(c, (0.86 + 0.2 * (0.5 + 0.5 * Math.sin(u * 22 + 1))) * mottle(p, 0.3, 3)));
  }
  return { end: add(D.c, mul(d, end)), d, s };
}
/** A pane of clear ice set in the dome over the way in. */
function pane(Y: Yard, D: Dome, yaw: number, t = 0.82, w = 0.36) {
  const at = skinOf(D),
    da = w / (D.r * Math.cos(t)),
    dt = (w * 0.8) / D.h,
    n = norm(add(azel(yaw, 0), [0, Math.tan(t) * 0.8, 0])),
    q = (k: number, o: number) => [at(yaw - da * k, t - dt * k, o), at(yaw + da * k, t - dt * k, o), at(yaw + da * k, t + dt * k, o), at(yaw - da * k, t + dt * k, o)],
    a = q(1.28, 1.0),
    b = q(1.18, 1.055),
    c = q(1, 1.055),
    e = q(1, 1.02);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    quad(Y.m, [a[i], a[j], b[j], b[i]], norm(sub(mix(b[i], b[j], 0.5), mix(b[0], b[2], 0.5))), SEAM, 0.8);
    quad(Y.m, [b[i], b[j], c[j], c[i]], n, tone(SNOW, 1.03), 1);
  }
  if (h1(D.id * 1.7 + Y.ph + 4) < Y.lit) {
    const g = e.map((p, i) => Y.glow.v(p, hex(i < 2 ? "#e0a050" : "#b8702f"), n, 0, 1));
    Y.glow.quad(g[0], g[1], g[2], g[3]);
  } else quad(Y.m, e, n, [hex("#4f8fb5"), hex("#3f7fa8"), hex("#7fc0d8"), hex("#8fcce0")], 0.95);
}
/** Snow blown and banked against the foot, higher on the side away from the wind. */
function bank(Y: Yard, c: V3, r: number, h: number, id: number, gap?: [number, number]) {
  const n = [10, 18, 30][Y.detail],
    high = (a: number) => h * (0.55 + 0.45 * Math.sin(a + id) + 0.18 * Math.sin(3 * a + id * 2));
  sheet(Y.m, breaks(0, TAU, TAU / n), [0, 0.3, 0.65, 1], (a, v) => {
    const g = gap ? smooth(gap[1], gap[1] + 0.35, Math.abs(((a - gap[0] + Math.PI * 3) % TAU) - Math.PI)) : 1,
      y = Math.max(0.05, high(a)) * g,
      w = r * 0.955 + (0.25 + 1.5 * y) * v;
    return add(c, [Math.cos(a) * w, y * Math.max(0, 1 - v) ** 1.6 - 0.07 * v, Math.sin(a) * w]);
  }, () => UP, (p, _a, v) => mix(tone(SNOW, mottle(p, 0.8, id)), COOL, 0.25 * (1 - v)));
}

// ------------------------------------------------------------ what stands outside
/** Blocks cut and not used yet, or a low wall of them, along `ps`. */
function row(Y: Yard, ps: V3[], id: number, tall = 0.5, thick = 0.3) {
  for (let i = 0; i + 1 < ps.length; i++) {
    const d = norm(sub(ps[i + 1], ps[i])),
      s: V3 = [-d[2], 0, d[0]],
      a = along(ps[i], d, 0.02),
      b = along(ps[i + 1], d, -0.02),
      y = tall * (0.9 + 0.2 * h1(id * 3 + i)),
      q = (p: V3, k: number, up: number): V3 => add(add(p, mul(s, (k * thick) / 2)), [0, up, 0]),
      c = cut(id * 7 + i);
    for (const k of [1, -1]) face(Y, [q(a, k, -0.08), q(b, k, -0.08), q(b, k, y), q(a, k, y)], mul(s, k), c, 0.04);
    face(Y, [q(a, -1, y), q(b, -1, y), q(b, 1, y), q(a, 1, y)], UP, tone(c, 1.04), 0.04);
    for (const [p, k] of [[a, -1], [b, 1]] as [V3, number][]) quad(Y.m, [q(p, -1, -0.08), q(p, 1, -0.08), q(p, 1, y), q(p, -1, y)], mul(d, k), tone(c, 0.96));
  }
}
/** A pair of skis stood in the snow, their tips curling, and the poles. */
function skis(Y: Yard, c: V3, yaw: number, col: V3) {
  const s = azel(yaw + Math.PI / 2, 0),
    f = azel(yaw, 0);
  for (const k of [-1, 1]) {
    const foot = along(add(c, [0, -0.15, 0]), s, 0.13 * k),
      q = (t: number): V3 => add(along(along(foot, s, k * 0.1 * t), f, 0.12 * t + 0.34 * smooth(0.86, 1, t) ** 1.6), [0, 2.15 * t - 0.1 * smooth(0.93, 1, t), 0]),
      T = Y.detail ? [0, 0.86, 0.93, 1] : [0, 0.9, 1];
    for (let i = 0; i + 1 < T.length; i++) timber(Y, q(T[i]), q(T[i + 1]), 0.1, 0.03, tone(col, 1 + 0.06 * k), f);
  }
  for (const k of [-1, 1]) {
    const a = along(add(c, [0, -0.1, 0]), s, 0.42 * k),
      b = add(along(a, f, 0.15 * k), [0, 1.5, 0]);
    stick(Y, a, b, 0.018, 0.016, WOOD, { sides: 3 });
  }
}
/** A boat of hide over ribs, on two piles of blocks, out of the dogs' reach. */
function kayak(Y: Yard, c: V3, yaw: number, id: number) {
  const f = azel(yaw, 0),
    s: V3 = [-f[2], 0, f[0]],
    y0 = 1.02,
    L = 2.5,
    half = (t: number) => 0.29 * (1 - Math.abs(t) ** 2.4),
    keel = (t: number) => y0 + 0.4 * Math.abs(t) ** 3.2,
    deck = (t: number) => y0 + 0.3 + 0.24 * Math.abs(t) ** 2.6,
    put = (t: number, x: number, y: number): V3 => add(add(add(c, mul(f, t * L)), mul(s, x)), [0, y, 0]),
    T = breaks(-1, 1, [0.4, 0.2, 0.1][Y.detail]),
    hide = (p: V3, t: number) => tone(mix(HIDE, hex("#c9a272"), 0.4 + 0.4 * Math.sin(t * 5 + id)), mottle(p, 0.4, id) * (Math.abs(((t * 6) % 1) - 0.5) < 0.09 ? 0.8 : 1));
  for (const k of [1, -1]) {
    sheet(Y.m, T, [0, 0.55, 1], (t, v) => put(t, k * half(t) * smooth(0, 1, v) ** 0.6, lerp(keel(t), deck(t), v)), () => add(mul(s, k), [0, -0.25, 0]), (p, t) => hide(p, t));
    sheet(Y.m, T, [0, 1], (t, v) => put(t, k * half(t) * (1 - v), deck(t) + 0.06 * v * (1 - Math.abs(t))), () => UP, (p, t) => tone(hide(p, t), 1.08));
  }
  // where one sits, and the paddle laid along it
  const n = [5, 7, 10][Y.detail],
    ring = (r: number, y: number) => Array.from({ length: n }, (_, i) => put(-0.06 + (Math.cos((i / n) * TAU) * r * 1.35) / L, Math.sin((i / n) * TAU) * r, y0 + y)),
    lo = ring(0.24, 0.32),
    hi = ring(0.22, 0.46);
  for (let i = 0; i < n; i++) quad(Y.m, [lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i]], sub(mix(lo[i], lo[(i + 1) % n], 0.5), put(-0.06, 0, y0 + 0.3)), WOOD);
  quad(Y.m, hi, UP, hex("#2b211b"), 0.4);
  const a = put(0.12, 0.12, y0 + 0.4),
    b = put(0.92, 0.02, y0 + 0.56);
  stick(Y, a, b, 0.022, 0.022, WOOD, { sides: 3 });
  for (const t of [-0.5, 0.5]) for (let j = 0; j < 2; j++) {
    const m = put(t, 0, j * 0.52);
    row(Y, [along(m, s, -0.42 + 0.05 * j), along(m, s, 0.42 - 0.04 * j)], id + j * 3 + t * 9, 0.5, 0.42);
  }
}
/** Split fish drying on a pole between two pairs of legs. */
function fish(Y: Yard, c: V3, yaw: number, n: number) {
  const f = azel(yaw, 0),
    s: V3 = [-f[2], 0, f[0]],
    L = 1.35,
    top = 1.75;
  for (const e of [-1, 1]) for (const k of [-1, 1]) stick(Y, add(along(along(c, f, e * L), s, 0.5 * k), [0, -0.1, 0]), add(along(along(c, f, e * L), s, -0.09 * k), [0, top + 0.22, 0]), 0.035, 0.028, tone(WOOD, 1 + 0.1 * k * e), { sides: 4 });
  for (const [y, w] of [[top, 0], [1.12, 0.17]] as [number, number][]) stick(Y, add(along(along(c, f, -L - 0.25), s, w), [0, y, 0]), add(along(along(c, f, L + 0.25), s, w), [0, y, 0]), 0.03, 0.03, WOOD, { sides: 4 });
  for (let i = 0; i < n; i++) {
    const x = lerp(-L * 0.86, L * 0.86, (i + 0.25 + 0.5 * h1(i * 3.3)) / n),
      low = i % 3 === 2,
      y = low ? 1.1 : top - 0.01,
      long = 0.5 + 0.14 * h1(i * 5.1),
      c0 = mix(hex("#c8562f"), hex("#e08a50"), h1(i * 7.7)),
      p = add(along(along(c, f, x), s, low ? 0.17 : 0), [0, y, 0]);
    for (const k of [-1, 1]) {
      const q = (u: number, v: number): V3 => add(along(along(p, f, u * (0.075 + 0.035 * Math.sin(v * Math.PI))), s, k * (0.035 + 0.05 * v)), [0, -long * v, 0]);
      sheet(Y.m, Y.detail ? [-1, 0, 1] : [-1, 1], Y.detail ? [0, 0.5, 0.8, 1] : [0, 1], (u, v) => q(u * (v > 0.95 ? 1.2 : v > 0.75 ? 0.55 : 1), v), () => mul(s, k), (_p, u, v) => (v > 0.76 ? hex("#7d8890") : tone(c0, 1.05 - 0.2 * Math.abs(u) + (Y.detail > 1 ? 0.1 * Math.sin(v * 30) : 0))));
    }
  }
}
/** A hide laced into a frame to dry, leaning. */
function hide(Y: Yard, c: V3, yaw: number, col: V3) {
  const f = azel(yaw, 0),
    s: V3 = [-f[2], 0, f[0]],
    q = (x: number, y: number): V3 => add(along(along(c, s, x * 0.85), f, -0.35 * y), [0, 1.9 * y - 0.04, 0]),
    n = add(f, [0, 0.2, 0]);
  for (const [a, b] of [[[-1, -0.04], [-1, 1.06]], [[1, -0.04], [1, 1.06]], [[-1.12, 0.1], [1.12, 0.1]], [[-1.12, 0.97], [1.12, 0.97]]]) stick(Y, q(a[0], a[1]), q(b[0], b[1]), 0.035, 0.03, WOOD, { sides: 4 });
  stick(Y, along(q(0, 0.02), f, -1.1), q(0, 0.96), 0.03, 0.03, tone(WOOD, 0.9), { sides: 4 });
  const N = [12, 20, 32][Y.detail],
    rim = Array.from({ length: N }, (_, i) => {
      const a = (i / N) * TAU,
        // (four legs, a neck and a tail pulled out)
        r = 0.52 + 0.42 * Math.abs(Math.sin(a * 2)) ** 3 + 0.12 * Math.max(0, Math.sin(a)) ** 12 + 0.03 * Math.sin(a * 7);
      return q(Math.cos(a) * r, 0.535 + Math.sin(a) * r * 0.43);
    }),
    mid = q(0, 0.535);
  for (const k of [1, -1]) {
    const m = Y.m.v(along(mid, f, 0.012 * k), tone(col, 1.12), mul(norm(n), k), 0, 1),
      e = rim.map((p, i) => Y.m.v(along(p, f, 0.012 * k), tone(col, 0.86 + 0.1 * h1(i)), mul(norm(n), k), 0, 1));
    for (let i = 0; i < N; i++) Y.m.tri(m, e[i], e[(i + 1) % N]);
  }
  if (Y.detail) for (let i = 0; i < N; i += Y.detail > 1 ? 2 : 3) {
    const a = (i / N) * TAU,
      e: V3 = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)) ? q(Math.sign(Math.cos(a)), 0.535 + Math.sin(a) * 0.4) : q(Math.cos(a) * 0.95, Math.sin(a) > 0 ? 0.97 : 0.1);
    stick(Y, rim[i], e, 0.008, 0.008, hex("#d8c9a8"), { sides: 3 });
  }
}
/** A long sled drawn up on the snow, low on its runners, a few furs and a box still tied on it. */
function sled(Y: Yard, c: V3, yaw: number) {
  const f = azel(yaw, 0),
    s: V3 = [-f[2], 0, f[0]],
    q = (x: number, z: number, y: number): V3 => add(along(along(c, f, x), s, z), [0, y, 0]);
  for (const k of [-1, 1]) {
    timber(Y, q(-1.5, 0.27 * k, 0.05), q(1.2, 0.27 * k, 0.05), 0.05, 0.16, tone(WOOD, 0.9));
    // (their fronts curl up)
    timber(Y, q(1.2, 0.27 * k, 0.07), q(1.6, 0.27 * k, 0.22), 0.05, 0.12, tone(WOOD, 0.95));
    timber(Y, q(1.6, 0.27 * k, 0.22), q(1.82, 0.27 * k, 0.48), 0.05, 0.08, tone(WOOD, 1));
  }
  timber(Y, q(1.79, -0.3, 0.45), q(1.79, 0.3, 0.45), 0.05, 0.05, WOOD);
  const n = [4, 8, 10][Y.detail];
  for (let i = 0; i < n; i++) timber(Y, q(lerp(-1.42, 1.1, i / (n - 1)), -0.38, 0.15), q(lerp(-1.42, 1.1, i / (n - 1)), 0.38, 0.15), [0.3, 0.17, 0.15][Y.detail], 0.04, tone(WOOD, 1 + 0.25 * h1(i * 3)));
  // the load: furs in a heap, a chest, a line over them
  const m = [6, 9, 14][Y.detail],
    heap = (u: number, v: number): V3 => q(-0.55 + Math.cos(u) * 0.72 * v, Math.sin(u) * 0.36 * v, 0.17 + 0.42 * Math.max(0, 1 - v * v) ** 0.6 * (1 + 0.16 * Math.sin(u * 3 + 1)));
  sheet(Y.m, breaks(0, TAU, TAU / m), [0, 0.45, 0.8, 1], heap, () => UP, (p, u) => tone(mix(hex("#6b5646"), hex("#b8a48c"), 0.5 + 0.5 * Math.sin(u * 2 + 1)), mottle(p, 0.25, 4)));
  timber(Y, q(0.4, 0, 0.34), q(0.98, 0, 0.34), 0.5, 0.34, hex("#a2483a"));
  if (Y.detail) for (const x of [-0.85, -0.25]) for (let i = 0; i < 5; i++) {
    const g = (t: number) => { const z = lerp(-0.37, 0.37, t); return q(x, z, 0.2 + 0.42 * Math.max(0, 1 - ((x + 0.55) / 0.72) ** 2 - (z / 0.37) ** 2) ** 0.6 * 1.1); };
    stick(Y, g(i / 5), g((i + 1) / 5), 0.014, 0.014, hex("#d9ceb4"), { sides: 3 });
  }
}
/** A strip of cloth on a tall pole, to be found by when it blows. */
function flag(Y: Yard, c: V3, high: number, col: V3) {
  stick(Y, add(c, [0, -0.2, 0]), add(c, [0.05, high, 0]), 0.075, 0.055, tone(WOOD, 0.85), { sides: 4 });
  const w = norm([0.6, 0, 0.8]),
    side = norm(cross(w, UP));
  sheet(Y.m, breaks(0, 1, [0.5, 0.2, 0.1][Y.detail]), [0, 1], (u, v) => add(along(along(add(c, [0.05, high - 0.08, 0]), w, 1.5 * u), side, 0.13 * Math.sin(u * 7 + 1) * u), [0, -0.12 * u - (0.42 - 0.26 * u) * v, 0]), () => side, (_p, u) => tone(col, 0.94 + 0.16 * Math.sin(u * 7 + 2.4)));
  sheet(Y.m, breaks(0, 1, [0.5, 0.2, 0.1][Y.detail]), [0, 1], (u, v) => add(along(along(along(add(c, [0.05, high - 0.08, 0]), w, 1.5 * u), side, 0.13 * Math.sin(u * 7 + 1) * u), side, -0.012), [0, -0.12 * u - (0.42 - 0.26 * u) * v, 0]), () => mul(side, -1), (_p, u) => tone(col, 0.94 - 0.1 * Math.sin(u * 7 + 2.4)));
}

// ------------------------------------------------------------ the houses
type Home = (Y: Yard) => void;
const D = (x: number, z: number, r: number, h: number, id: number, more: Partial<Dome> = {}): Dome => ({ c: [x, 0, z], r, h, id, ...more });
const RED = hex("#b23a2c");
const HOUSES: Home[] = [
  // one family's: skis stood by the way in
  (Y) => {
    const d = D(-0.6, 0, 2.4, 2.45, 1);
    dome(Y, d);
    way(Y, d, 0, 1.5);
    pane(Y, d, 0);
    bank(Y, d.c, d.r, 0.42, 1, [0, 0.42]);
    skis(Y, [2.5, 0, 1.75], 0.5, hex("#b5793f"));
    row(Y, [[1.6, 0, -2.5], [2.3, 0, -2.75]], 4);
  },
  // two rooms and a store, a boat laid up on blocks
  (Y) => {
    const a = D(-0.8, -0.7, 2.6, 2.7, 2),
      b = D(-2.3, 2.6, 1.75, 1.8, 3);
    dome(Y, a);
    dome(Y, b);
    way(Y, a, 0, 1.4, { door: hex("#a5683a") });
    pane(Y, a, 0.05);
    bank(Y, a.c, a.r, 0.4, 2, [0, 0.4]);
    bank(Y, b.c, b.r, 0.34, 5);
    kayak(Y, [2.7, 0, 3.0], 0.12, 2);
  },
  // half built: the blocks cut for it lie about
  (Y) => {
    const d = D(-0.3, 0, 2.5, 2.6, 4, { built: 0.44 });
    dome(Y, d);
    bank(Y, d.c, d.r, 0.2, 4);
    row(Y, [[3.1, 0, 1.0], [3.75, 0, 1.3]], 1);
    row(Y, [[3.0, 0, 2.0], [3.6, 0, 1.85]], 2);
    row(Y, [[3.05, 0.5, 1.6], [3.6, 0.5, 1.45]], 3, 0.42);
    row(Y, [[1.9, 0, 2.9], [2.55, 0, 3.05]], 5);
    row(Y, [[3.4, 0, -0.9], [3.65, 0, -1.55]], 6);
    // the long knife they are cut with
    const k: V3 = [2.75, 0, 0.25];
    timber(Y, add(k, [0, -0.1, 0]), add(k, [0.06, 0.52, 0.02]), 0.09, 0.02, hex("#cfd6da"), [0, 0, 1]);
    timber(Y, add(k, [0.06, 0.52, 0.02]), add(k, [0.09, 0.78, 0.03]), 0.05, 0.04, WOOD, [0, 0, 1]);
    sled(Y, [1.2, 0, 4.1], 0.35);
  },
  // a great one behind a wall against the wind, fish drying
  (Y) => {
    const d = D(-0.6, -0.3, 3.1, 3.1, 5);
    dome(Y, d);
    way(Y, d, 0, 1.6);
    pane(Y, d, 0.0, 0.8, 0.42);
    bank(Y, d.c, d.r, 0.45, 5, [0, 0.36]);
    const wall = Array.from({ length: 7 }, (_, i): V3 => add(d.c, mul(azel(-1.75 + 0.17 * i, 0), 4.5)));
    row(Y, wall, 8, 0.55);
    row(Y, wall.slice(1, 6).map((p) => add(p, [0, 0.55, 0])), 9, 0.5);
    fish(Y, [1.6, 0, 3.4], 0.15, [6, 8, 11][Y.detail]);
  },
  // three under one roof of snow, for as many families
  (Y) => {
    const a = D(-0.4, 0, 2.7, 2.9, 6),
      b = D(-2.0, 3.1, 2.0, 2.05, 7),
      c = D(-1.9, -3.1, 2.1, 2.2, 8);
    for (const d of [a, b, c]) dome(Y, d);
    way(Y, a, 0, 1.5, { door: RED });
    pane(Y, a, 0.0);
    pane(Y, b, 0.35, 0.7, 0.3);
    pane(Y, c, -0.35, 0.7, 0.3);
    bank(Y, a.c, a.r, 0.36, 6, [0, 0.4]);
    bank(Y, b.c, b.r, 0.36, 7);
    bank(Y, c.c, c.r, 0.36, 9);
    sled(Y, [2.6, 0, 3.2], 1.0);
  },
  // the last house: a red strip on a tall pole, a hide in its frame
  (Y) => {
    const d = D(-0.6, 0, 2.3, 2.5, 9);
    dome(Y, d);
    way(Y, d, 0, 1.5, { door: hex("#8a5a34") });
    pane(Y, d, 0);
    bank(Y, d.c, d.r, 0.5, 9, [0, 0.42]);
    flag(Y, [0.6, 0, -2.7], 5.2, RED);
    hide(Y, [1.5, 0, 2.55], 0.55, hex("#8f8478"));
    skis(Y, [2.6, 0, -1.6], -0.3, hex("#7d5a3a"));
  },
];
const snowhouse: Model = (seed, P): MeshData[] => {
  const Y = yard(seed, P);
  HOUSES[((Math.round(seed) % 6) + 6) % 6](Y);
  return built(Y, [0, 0], 0.4);
};
export const SNOWHOUSES: Record<string, Model> = { snowhouse };
