// What lies and grows low on the painted land, and breaks up its grass, each with an outline of its own: reeds and rushes for
// the waterside, cushions for high ground, flowers in clumps, dead wood, river stones.
//
// `GROUND.reed(seed, { detail, h })`: detail 2 near, 1 middle, 0 far, as for the shrubs. A flower clump is the same at all three:
// it is not drawn far off. Seeds 0 to 5 are six habits.
import { Mesh, UP, add, along, at, clamp, cross, dot, hex, lerp, mix, mul, norm, rng, smooth, sub, tone, tube, type Limb, type V3 } from "./mesh";
import { TAU, azel, ball, ramp } from "./painted";
import type { MeshData, Model, Params } from "./types";

type Rand = () => number;
const r_ = (R: Rand, a: number, b: number) => a + (b - a) * R(),
  /** The same number for the same place, 0 to 1. */
  h1 = (x: number) => (((Math.sin(x * 127.1) * 43758.5453) % 1) + 1) % 1,
  habitOf = (seed: number) => ((Math.floor(seed) % 6) + 6) % 6,
  colours = (...c: string[]) => c.map(hex);
/** Triangles, far, middle and near. */
const BUDGET: Record<string, number[]> = {
  reed: [90, 320, 1300],
  sedge: [45, 160, 700],
  cushion: [45, 170, 600],
  daisy: [150, 150, 150],
  spike: [150, 150, 150],
  umbel: [150, 150, 150],
  cup: [150, 150, 150],
  log: [70, 320, 1200],
  stump: [50, 220, 700],
  driftwood: [70, 260, 800],
  cobbles: [60, 180, 650],
};
export const groundBudget = (name: string) => BUDGET[name];

/** Sets a plant's strokes down: how high it stands says how far the wind moves them and how much sky they see. */
export function strokes(H: number) {
  const m = new Mesh("foliage"),
    v = (p: V3, c: V3, n: V3) => m.v(p, c, n, 0.85 * clamp(p[1] / H) ** 1.3, 0.35 + 0.65 * clamp(p[1] / H));
  return {
    m,
    v,
    /** A blade through `ps`, `w` wide a third of the way up and pointed at its end; `cs` a colour for each point. */
    blade(ps: V3[], side: V3, w: number, n: V3, cs: V3[]) {
      let a = v(ps[0], cs[0], n),
        b = -1;
      for (let i = 1; i < ps.length; i++) {
        if (i === ps.length - 1) {
          const t = v(ps[i], cs[i], n);
          m.tri(a, t, b < 0 ? a : b);
          continue;
        }
        const k = (w / 2) * (1 - 0.35 * ((i - 1) / Math.max(1, ps.length - 2))),
          l = v(along(ps[i], side, k), cs[i], norm(add(n, mul(side, 0.4)))),
          r = v(along(ps[i], side, -k), cs[i], norm(add(n, mul(side, -0.4))));
        if (b < 0) m.tri(a, l, r);
        else m.quad(b, a, l, r);
        (a = l), (b = r);
      }
    },
    /** One triangle: from `a` to `b`, `w` wide at `a`. */
    dab(a: V3, b: V3, side: V3, w: number, n: V3, ca: V3, cb: V3) {
      m.tri(v(along(a, side, w / 2), ca, n), v(b, cb, n), v(along(a, side, -w / 2), ca, n));
    },
  };
}
export const across = (d: V3, az: number): V3 => (Math.abs(d[1]) > 0.97 ? azel(az + Math.PI / 2, 0) : norm(cross(UP, d)));

// ------------------------------------------------------------ the waterside

/** Common reed: a thicket of tall straws in the wind, long leaves streaming off them one way, dark plumes at the top. */
const reed: Model = (seed, P) => {
  const detail = Math.round(clamp(Number(P.detail ?? 1), 0, 2)),
    habit = habitOf(seed),
    R = rng(Math.floor(seed) * 5101 + 11),
    H = Number(P.h ?? r_(R, 1.6, 2.8)),
    wide = H * [0.34, 0.5, 0.36, 0.26, 0.42, 0.46][habit],
    n = 40,
    way = R() * TAU,
    lean = [0.12, 0.1, 0.3, 0.07, 0.16, 0.12][habit],
    // (old stands are half straw)
    old = [0.2, 0.1, 0.25, 0.1, 0.65, 0.3][habit],
    straws = Array.from({ length: n }, (_, i) => {
      const a = way + i * 2.39996 + r_(R, -0.3, 0.3),
        d = wide * Math.sqrt((i + 0.4) / n) * r_(R, 0.8, 1.1),
        // two heads of it, in some
        off = habit === 5 && i % 3 === 0 ? mul(azel(way + 1.4, 0), wide * 1.2) : ([0, 0, 0] as V3);
      return { foot: add(mul(azel(a, 0), d), off), out: a, tall: H * lerp(1, 0.62, (d / wide) ** 2 * 0.8) * r_(R, 0.82, 1.03), dead: R() < old, r: R(), broken: R() < (habit === 4 ? 0.22 : 0.06) };
    }),
    green = colours("#2c3820", "#4f6334", "#75864a", "#a3a765"),
    straw = colours("#4a3d28", "#857048", "#ac9562", "#c9b684"),
    plume = colours("#3c2c28", "#6b5044", "#96795f", "#b89f80"),
    s = strokes(H),
    step = [4, 2.5, 1][detail],
    fat = [5.2, 2.7, 1][detail],
    wind = azel(way, 0);
  for (let q = 0; q < n; q += step) {
    const { foot, out, tall, dead, r, broken } = straws[Math.floor(q)],
      cs = dead ? straw : green,
      tip = add(foot, add([0, tall * 0.96, 0], add(mul(wind, lean * tall), mul(azel(out, 0), 0.07 * tall)))),
      on = (t: number): V3 => {
        const p = mix(foot, tip, t);
        return [foot[0] + (tip[0] - foot[0]) * t ** 1.7, p[1], foot[2] + (tip[2] - foot[2]) * t ** 1.7];
      },
      n0 = norm(add(azel(out, 0.5), mul(UP, 0.4))),
      side = azel(out + 1.57 + r, 0),
      up = broken ? 0.62 : 1,
      col = (t: number, dv = 0) => ramp(cs, 0.05 + 0.72 * t + 0.22 * (r - 0.5) + dv);
    if (detail === 2) s.blade([on(0), on(0.4 * up), on(up)], side, 0.012 * H, n0, [col(0), col(0.35), col(0.8)]);
    else s.dab(on(0), on(up * 1.02), side, 0.016 * H * fat, n0, col(0), col(0.8));
    // a straw drawn alone is a hair: the leaves are what there is of it
    const leaves = [2, 3, 6][detail];
    for (let k = 0; k < leaves; k++) {
      const t = lerp(detail ? 0.2 : 0.12, 0.84, (k + 0.6 * h1(q * 3.1 + k)) / leaves) * up,
        a = out + (k % 2 ? Math.PI : 0) + 0.9 * (h1(q + k * 7.7) - 0.5),
        // they set off up their own side and are blown over
        dir = norm(add(azel(a, 0.75), mul(wind, 0.55 + 2 * lean))),
        L = tall * lerp(0.36, 0.24, t) * (0.8 + 0.4 * h1(q * 1.7 + k * 3.3)) * [1.35, 1.12, 1][detail],
        p = on(t),
        m1 = along(p, dir, L * 0.52),
        e = along(p, dir, L * 0.86, wind, L * 0.18, UP, -L * 0.34),
        dv = 0.18 * (h1(q * 9.1 + k) - 0.5),
        sd = across(dir, a);
      if (detail) s.blade([p, m1, e], sd, 0.021 * H * fat, norm(add(n0, mul(dir, 0.3))), [col(t, dv - 0.12), col(t, dv + 0.06), col(t, dv + 0.2)]);
      else s.dab(p, e, sd, 0.02 * H * fat, n0, col(t, -0.05), col(t, 0.12));
    }
    if (broken || (dead && r < 0.3)) continue;
    // its plume, combed to leeward
    const top = on(1),
      N = [1, 2, 6][detail],
      L = 0.17 * tall;
    for (let k = 0; k < N; k++) {
      const u = N > 1 ? k / (N - 1) : 0.4,
        p = along(on(lerp(0.9, 1, u)), side, 0),
        d = norm(add(add(mul(UP, 0.75), mul(wind, 0.5 + 0.5 * h1(k + q))), mul(ball(() => h1(q * 5 + k * 1.3 + (straws[0].r += 1e-9))), 0.22)));
      s.dab(along(k ? p : top, d, -0.1 * L), along(k ? p : top, d, L * (0.75 + 0.4 * h1(k * 3 + q))), across(d, way), 0.026 * H * (detail === 2 ? 1 : fat * 0.75), norm(add(n0, UP)), ramp(plume, 0.2 + 0.3 * r + 0.15 * u), ramp(plume, 0.55 + 0.4 * r));
    }
  }
  // the thicket low down: this year's leaves over last year's straw, darker the deeper in they stand
  const low = [22, 90, 480][detail];
  for (let i = 0; i < low; i++) {
    const u = (i + 0.5) / low,
      a = i * 2.39996 + 1,
      g = habit === 5 && i % 3 === 0 ? mul(azel(way + 1.4, 0), wide * 1.2) : ([0, 0, 0] as V3),
      foot = add(g, mul(azel(a, 0), wide * 1.02 * Math.sqrt(u))),
      x = h1(i * 1.7 + 0.3),
      y = h1(i * 3.1 + 0.7),
      d = norm(add(add(azel(a + 2 * (y - 0.5), 1.2), mul(wind, lean + 0.12)), [0, 0.3, 0])),
      p = add(foot, [0, H * 0.3 * y * (1 - 0.6 * u), 0]),
      L = H * lerp(0.5, 0.3, u) * (0.6 + 0.7 * x),
      cs = h1(i * 5.3) < old * 0.8 + 0.12 ? straw : green,
      t = 0.1 + 0.42 * u + 0.25 * (x - 0.5);
    s.dab(p, along(p, d, L, wind, 0.1 * L), azel(a + 1.57 + 2 * (x - 0.5), 0), 0.026 * H * [8, 3.6, 1][detail], norm(add(azel(a, 0.4), mul(UP, 0.3))), ramp(cs, t * 0.35), ramp(cs, t + 0.22));
  }
  return s.m.done();
};

/** Rushes and tussock sedge: a fountain of stiff thin blades from one tight foot, straw at the tips, dark heads on some. */
const sedge: Model = (seed, P) => {
  const detail = Math.round(clamp(Number(P.detail ?? 1), 0, 2)),
    habit = habitOf(seed),
    R = rng(Math.floor(seed) * 4201 + 5),
    H = Number(P.h ?? r_(R, 0.45, 0.95)),
    // rushes stand up, sedge falls over
    stiff = [0.55, 0.15, 0.4, 0.9, 0.3, 0.7][habit],
    heads = [0.12, 0, 0.1, 0.34, 0.05, 0.25][habit],
    tufts = [1, 1, 2, 1, 3, 2][habit],
    way = R() * TAU,
    green = colours("#232d1c", "#41542d", "#66783d", "#9a9a58"),
    straw = colours("#54462c", "#8d784c", "#b7a26b", "#cdbd8c"),
    s = strokes(H),
    n = [21, 64, 150][detail],
    fat = [6, 2.5, 1][detail];
  for (let i = 0; i < n; i++) {
    const u = ((i * 0.618034) % 1) ** 0.8,
      j = i % tufts,
      c = j ? mul(azel(way + j * 2.3, 0), H * 0.5) : ([0, 0, 0] as V3),
      k = j ? 0.75 : 1,
      a = i * 2.39996 + r_(R, -0.3, 0.3),
      el = lerp(1.5, lerp(0.5, 1.05, stiff), u),
      d = norm(add(azel(a, el), mul(azel(way, 0), habit === 2 ? 0.35 : 0.08))),
      L = H * k * r_(R, 0.85, 1.12) * lerp(1, 1.08, u),
      foot = add(c, mul(azel(a, 0), 0.1 * H * Math.sqrt(u))),
      fall = L * u * lerp(0.62, 0.12, stiff),
      dead = R() < 0.16 + 0.25 * u * (1 - stiff),
      cs = dead ? straw : green,
      on = (t: number): V3 => add(along(foot, d, L * t), [0, -fall * t * t, 0]),
      nn = norm(add(d, mul(UP, 0.8))),
      x = 0.16 * (R() - 0.5),
      w = 0.026 * H * fat,
      col = (t: number) => ramp(cs, 0.04 + 0.8 * t + x - 0.12 * u);
    if (detail === 2) s.blade([on(0), on(0.36), on(0.72), on(1)], across(d, a), w, nn, [col(0), col(0.35), col(0.7), mix(col(1), straw[2], 0.45)]);
    else s.blade([on(0), on(0.5), on(1)], across(d, a), w, nn, [col(0), col(0.48), mix(col(1), straw[2], 0.4)]);
    if (detail && R() < heads) {
      const p = on(0.86);
      s.dab(p, along(p, d, 0.12 * H, UP, 0.03 * H), across(d, a), 0.055 * H * Math.sqrt(fat), nn, hex("#3a271c"), hex("#7a5638"));
    }
  }
  return s.m.done();
};

// ------------------------------------------------------------ high ground

/** Cushion plants: low tight mats grown into each other, lumpy, their rims under the ground so they lie on a slope, stars of flower in sheets over them. */
const cushion: Model = (seed, P) => {
  const detail = Math.round(clamp(Number(P.detail ?? 1), 0, 2)),
    habit = habitOf(seed),
    R = rng(Math.floor(seed) * 3301 + 9),
    H = Number(P.h ?? r_(R, 0.12, 0.28)),
    many = [4, 6, 3, 2, 5, 7][habit],
    way = R() * TAU,
    green = colours("#1f241d", "#3b4230", "#5c6144", "#7f7f5c"),
    bloom = hex(String(P.bloom ?? ["#b8688a", "#d8d0c2", "#a56c9c", "#c07088", "#c9ae5a", "#b8688a"][habit])),
    on = Number(P.flowers ?? [0.9, 0.7, 1, 1, 0.6, 0.35][habit]),
    m = new Mesh("solid"),
    mounds = Array.from({ length: many }, (_, i) => {
      const r = H * (i ? r_(R, 1.3, 2.4) : 2.9),
        d = i ? H * r_(R, 1.7, 2.3) * Math.sqrt(i + 0.4) : 0;
      return { c: mul(azel(way + i * 2.39996 + r_(R, -0.4, 0.4), 0), d), r, up: H * (i ? r_(R, 0.45, 0.85) : 0.94), t: R() };
    }),
    N = [6, 8, 12][detail],
    rings = [1, 2, 3][detail],
    /** How high a mat is, `q` of the way from its middle to its rim, toward `a`; and how far its rim is there. */
    rag = (a: number, t: number) => 1 + 0.2 * Math.sin(a * 2 + t * 30) + 0.13 * Math.sin(a * 5 + t * 50),
    lift = (a: number, q: number, t: number) => (1 - q ** 3) * (1 + 0.16 * Math.sin(a * 3 + q * 5 + t * 40) * q);
  for (const { c, r: r0, up, t } of mounds) {
    const r = r0 * [1.24, 1.07, 1][detail],
      put = (a: number, q: number) =>
        m.v(
          [c[0] + Math.cos(a) * r * q * rag(a, t), q > 0.99 ? -0.5 * H : up * lift(a, q, t), c[2] + Math.sin(a) * r * q * rag(a, t)],
          ramp(green, 0.1 + 0.55 * (1 - q ** 2) + 0.3 * (t - 0.5) + 0.35 * (h1(a * 13 + q * 5 + t * 3) - 0.5)),
          norm([Math.cos(a) * q * 0.9, 1.15 - q * 0.8, Math.sin(a) * q * 0.9]),
          0,
          lerp(1, 0.35, q ** 2),
        ),
      ring = Array.from({ length: rings }, (_, j) => Array.from({ length: N }, (_, i) => put(((i + 0.5 * (j % 2)) / N) * TAU, rings === 1 ? 1 : lerp(0.45, 1, j / (rings - 1))))),
      top = put(0, 0.02);
    for (let i = 0; i < N; i++) {
      const k = (i + 1) % N;
      m.tri(top, ring[0][k], ring[0][i]);
      for (let j = 0; j + 1 < rings; j++) m.quad(ring[j][i], ring[j][k], ring[j + 1][k], ring[j + 1][i]);
    }
  }
  // flowers, thick in one place and none in another
  const left = Math.min(BUDGET.cushion[detail] - m.tris, [14, 60, 300][detail]);
  for (let i = 0, n = 0; i < 900 && n < left * on; i++) {
    const g = mounds[i % many],
      a = i * 2.39996 + g.t * 9,
      q = 0.86 * Math.sqrt((i * 0.7548) % 1);
    if (detail && Math.sin(a * 2 + g.t * 30) + Math.sin(q * 8 + g.t * 14) < -0.3) continue;
    n++;
    const k = q * rag(a, g.t),
      p: V3 = [g.c[0] + Math.cos(a) * g.r * k, g.up * lift(a, q, g.t) + 0.04 * H, g.c[2] + Math.sin(a) * g.r * k],
      nn = norm([Math.cos(a) * q * 0.7, 1.1 - q * 0.4, Math.sin(a) * q * 0.7]),
      x = across(nn, a),
      z = norm(cross(nn, x)),
      w = H * [1.1, 0.62, 0.36][detail] * (0.7 + 0.6 * h1(i * 3.7)),
      c = tone(bloom, 0.78 + 0.36 * h1(i * 1.9)),
      f = h1(i) * TAU;
    const [v0, v1, v2] = [0, 1, 2].map((e) => m.v(along(p, x, Math.cos(f + (e * TAU) / 3) * w * 0.62, z, Math.sin(f + (e * TAU) / 3) * w * 0.62), e ? c : tone(c, 0.86), nn, 0, 1));
    m.tri(v0, v1, v2);
  }
  return m.done();
};

// ------------------------------------------------------------ flowers

interface Flower {
  h: [number, number];
  leaf: string[];
  /** How many stand in a clump, how wide it is (a share of its height), and how long its leaves are. */
  n: number;
  spread: number;
  leafy: number;
  feathery?: boolean;
  c: string[];
  /** The head at the top of a stem, `r` (m) about its size. */
  head: (s: ReturnType<typeof strokes>, top: V3, dir: V3, H: number, c: V3, R: Rand, k: number) => void;
}
const flower =
  (F: Flower): Model =>
  (seed, P) => {
    const habit = habitOf(seed),
      R = rng(Math.floor(seed) * 2713 + Math.round(F.h[1] * 100)),
      H = Number(P.h ?? r_(R, ...F.h)),
      n = F.n + [0, 1, -1, -2, 0, 1][habit],
      wide = H * F.spread * [1, 1.3, 1.1, 0.7, 1.15, 1.4][habit],
      way = R() * TAU,
      blown = habit === 2 ? 0.3 : 0.06,
      own = hex(String(P.bloom ?? F.c[habit % F.c.length])),
      leaf = F.leaf.map(hex),
      s = strokes(H);
    for (let i = 0; i < n; i++) {
      const a = way + i * 2.39996 + r_(R, -0.4, 0.4),
        d = wide * Math.sqrt((i + 0.3) / n),
        foot = mul(azel(a, 0), d * 0.62),
        tall = H * lerp(1, 0.6, (i / n) ** 1.2) * r_(R, 0.86, 1.04),
        dir = norm(add(azel(a, 1.32), mul(azel(way, 0), blown))),
        top = along(foot, dir, tall * 0.94);
      s.dab(foot, top, azel(a + 1.57, 0), 0.024 * H, azel(a, 0.6), ramp(leaf, 0.12), ramp(leaf, 0.62));
      F.head(s, top, dir, H, tone(own, r_(R, 0.84, 1.1)), R, i);
    }
    // leaves about its foot, up to what is left
    const left = Math.floor((149 - s.m.tris) / 2);
    for (let i = 0; i < left; i++) {
      const u = (i + 0.5) / left,
        a = i * 2.39996 + 0.7,
        up = (F.feathery ? 0.34 : 0.12) * h1(i * 3.3),
        p = add(mul(azel(a, 0), wide * 0.5 * Math.sqrt(u)), [0, up * H, 0]),
        dir = azel(a + 0.6 * (h1(i) - 0.5), lerp(1.25, 0.35, u)),
        L = H * F.leafy * (0.75 + 0.5 * h1(i * 1.7)),
        x = 0.2 * (h1(i * 5.1) - 0.5);
      s.blade([p, along(p, dir, L * 0.5), along(p, dir, L * 0.95, UP, -L * 0.2 * u)], across(dir, a), L * (F.feathery ? 0.34 : 0.24), norm(add(dir, UP)), [ramp(leaf, 0.05), ramp(leaf, 0.42 + x), ramp(leaf, 0.75 + x)]);
    }
    return s.m.done();
  };
/** `n` petals from `c`: each a triangle, wide at its rim, laid open by `up` (0 flat, 1 a cup). */
export function petals(s: ReturnType<typeof strokes>, c: V3, dir: V3, r: number, n: number, up: number, wide: number, ca: V3, cb: V3, turn: number) {
  const x = across(dir, turn),
    z = norm(cross(dir, x));
  for (let i = 0; i < n; i++) {
    const p = (a: number, q: number): V3 => along(c, x, Math.cos(a) * r * q, z, Math.sin(a) * r * q, dir, r * up),
      a = turn + (i / n) * TAU,
      w = (wide * Math.PI) / n,
      out = norm(along([0, 0, 0], x, Math.cos(a), z, Math.sin(a), dir, up > 0.4 ? 0.8 : 2.2)),
      k = 0.92 + 0.16 * h1(i * 3.1 + turn);
    s.m.tri(s.v(c, ca, out), s.v(p(a - w, 0.94), tone(cb, k), out), s.v(p(a + w, 1.04), tone(cb, k * 1.04), out));
  }
}
const LEAF = ["#25331c", "#465f2c", "#6f8840", "#9aa65a"],
  FLOWERS: Record<string, Flower> = {
    // white rays round a yellow eye, turned to the sun
    daisy: {
      h: [0.45, 0.75],
      leaf: LEAF,
      n: 14,
      spread: 0.72,
      leafy: 0.34,
      c: ["#ece6d6", "#e9e2d0", "#e6b83a", "#ece6d6", "#d8c8e0", "#e6b83a"],
      head(s, top, dir, H, c, R, k) {
        const d = norm(add(add(dir, UP), mul(ball(R), 0.75))),
          r = 0.165 * H * r_(R, 0.85, 1.15);
        petals(s, top, d, r, 6, 0.08, 0.86, tone(c, 0.86), c, k);
        petals(s, along(top, d, r * 0.16), d, r * 0.36, 1, 0, 1.25, hex("#a86f18"), hex("#d99a26"), k);
      },
    },
    // a spire: foxglove, lupin, willowherb
    spike: {
      h: [0.6, 1.2],
      leaf: ["#24321f", "#435a30", "#6a7f45", "#98a262"],
      n: 9,
      spread: 0.42,
      leafy: 0.34,
      c: ["#94407e", "#6a4a9e", "#b0406e", "#8a3a86", "#5a559e", "#c4567e"],
      head(s, top, dir, H, c, R, k) {
        const L = 0.44 * H * r_(R, 0.8, 1.1),
          foot = along(top, dir, -L);
        // a solid spire, dark in its depth, and the florets standing out of it, smaller to the top, hanging a little
        const rim = [0, 1, 2].map((e) => azel(k + (e * TAU) / 3, 0));
        rim.forEach((o, e) => s.m.tri(s.v(along(foot, o, 0.05 * H), tone(c, 0.6), o), s.v(along(foot, dir, L * 1.12), mix(c, leaf0, 0.5), o), s.v(along(foot, rim[(e + 1) % 3], 0.05 * H), tone(c, 0.72), o)));
        for (let j = 0; j < 8; j++) {
          const t = (j + 0.3) / 8.6,
            a = k + j * 2.39996,
            p = along(foot, dir, L * t),
            o = azel(a, -0.1),
            r = 0.1 * H * lerp(1.05, 0.35, t);
          s.dab(along(p, dir, 0.03 * H), along(p, o, r, UP, -0.35 * r), norm(add(azel(a + Math.PI / 2, 0), mul(dir, 0.5))), r * 1.1, norm(add(o, mul(UP, 0.6))), mix(tone(c, 0.82), leaf0, 0.4 * smooth(0.7, 1, t)), tone(c, lerp(1.16, 0.92, t)));
        }
      },
    },
    // plates of small white flowers held up flat on spokes: cow parsley, hogweed
    umbel: {
      h: [0.6, 1.3],
      leaf: ["#28361f", "#4a6231", "#738a46", "#a1ab64"],
      n: 9,
      spread: 0.5,
      leafy: 0.27,
      feathery: true,
      c: ["#e6e0c8", "#e2dcc4", "#e8e2ce", "#d9c9b0", "#e6e0c8", "#d8b44a"],
      head(s, top, dir, H, c, R, k) {
        const d = norm(add(add(dir, mul(UP, 0.8)), mul(ball(R), 0.45))),
          r = 0.175 * H * r_(R, 0.75, 1.2);
        // the spokes, then the plate, a little domed and ragged
        for (let j = 0; j < 2; j++) s.dab(along(top, d, -0.09 * H), along(top, azel(k + j * 3.1, 0), r * 0.8), UP, 0.022 * H, azel(k, 0.3), hex("#4a5a30"), hex("#7d8a4c"));
        petals(s, along(top, d, 0.025 * H), d, r, 7, -0.28, 0.92, tone(c, 1.06), tone(c, 0.86), k * 1.3);
      },
    },
    // poppies and tulips: a bowl of colour, dark inside
    cup: {
      h: [0.45, 0.8],
      leaf: ["#26331e", "#48603a", "#708558", "#9ba878"],
      n: 14,
      spread: 0.7,
      leafy: 0.34,
      c: ["#c2321c", "#c8401e", "#cc3a26", "#d9841e", "#b82a30", "#d8a024"],
      head(s, top, dir, H, c, R, k) {
        const d = norm(add(add(dir, mul(UP, 0.8)), mul(ball(R), 0.5))),
          r = 0.17 * H * r_(R, 0.85, 1.15);
        petals(s, top, d, r, 5, 0.75, 1.15, tone(c, 0.5), c, k);
        s.dab(along(top, d, r * 0.3, across(d, k), r * 0.3), along(top, d, r * 0.3, across(d, k), -r * 0.35), d, r * 0.55, d, hex("#241a1c"), hex("#3a2622"));
      },
    },
  },
  leaf0 = hex("#5f7a3c");

// ------------------------------------------------------------ dead wood

const HEART = colours("#443c33", "#74695a", "#978b7a"),
  /** Long broken fibres standing round a torn end, each its own length. */
  splinters = (m: Mesh, c: V3, d: V3, r: number, L: number, n: number, seed: number, cs: V3[]) => {
    const x = norm(cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : UP, d)),
      z = cross(d, x);
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.4 * h1(i + seed)) / n) * TAU,
        o = along([0, 0, 0], x, Math.cos(a), z, Math.sin(a)),
        t = along([0, 0, 0], x, -Math.sin(a), z, Math.cos(a)),
        // longer on one side: it hung on there as it went
        k = L * (0.3 + 0.7 * (0.5 + 0.5 * Math.cos(a - seed)) ** 1.5) * (0.6 + 0.7 * h1(i * 7.3 + seed)),
        w = ((TAU * r) / n) * 0.72,
        p = along(c, o, r * 0.9, d, -0.12 * L);
      m.tri(m.v(along(p, t, w), cs[0], o, 0, 0.8), m.v(along(p, t, -w), cs[1], o, 0, 0.8), m.v(along(p, d, k, o, -0.15 * r), cs[2], o, 0, 1));
    }
  };
/** A limb through points, thinning from `r0` to `r1`. */
const limb = (p: V3[], r0: number, r1: number): Limb => ({ p, r: p.map((_, i) => lerp(r0, r1, i / (p.length - 1))), w: p.map(() => 0) });
/** The same limb with `n` points. */
const cut = (l: Limb, n: number): Limb => {
  const q = Array.from({ length: n + 1 }, (_, i) => at(l, i / n));
  return { p: q.map((x) => x.p), r: q.map((x) => x.r), w: q.map(() => 0) };
};
/** Bark: long plates with dark furrows between, moss where rain lies, bare wood where it has come off. */
const barkOf = (P: Params, moss: number, bare: number, ph: number, sides: number) => {
  const bark = colours("#1f1e1c", "#45413b", "#6d685f"),
    wood = colours("#5c5850", "#87827a", "#aeaaa0"),
    green = hex(String(P.moss ?? "#454f28"));
  return (i: number, k: number, p: V3, up: number): V3 => {
    const plate = h1(k * 5.3 + ph),
      crack = k % 2 ? 0.04 : 0.6,
      off = smooth(0.5, 0.62, 0.5 + 0.5 * Math.sin(p[0] * 1.9 + k * (TAU / sides) * 2 + ph * 3) * Math.sin(p[0] * 0.8 + p[1] * 3 + ph)) * bare,
      c = mix(ramp(bark, crack + 0.35 * plate + 0.12 * Math.sin(i * 2.1 + k)), ramp(wood, 0.3 + 0.5 * plate + 0.2 * Math.sin(k * 3 + i)), off);
    return mix(c, tone(green, 0.8 + 0.4 * h1(i * 3.7 + k * 1.3)), 0.85 * moss * smooth(0.05, 0.6, up) * smooth(0.34, 0.48, 0.5 + 0.5 * Math.sin(p[0] * 2.3 + ph * 7) * Math.cos(p[2] * 5 + p[0] + ph)));
  };
};
/** A tube whose colour also knows which way its side faces (how far up). */
const trunk = (m: Mesh, l: Limb, sides: number, colour: (i: number, k: number, p: V3, up: number) => V3, o: Parameters<typeof tube>[4] = {}) =>
  tube(m, l, sides, (i, k, p) => colour(i, k, p, clamp((p[1] - l.p[Math.min(i, l.p.length - 1)][1]) / Math.max(0.01, l.r[Math.min(i, l.r.length - 1)]), -1, 1)), o);

/** A fallen trunk, lying along x and sunk in the ground: torn at one end, its root plate or a clean break at the other, stubs of limbs. */
const log: Model = (seed, P) => {
  const detail = Math.round(clamp(Number(P.detail ?? 1), 0, 2)),
    habit = habitOf(seed),
    R = rng(Math.floor(seed) * 1907 + 3),
    // (its height is its girth, or its root plate's)
    k = P.h === undefined ? 1 : Number(P.h) / [0.62, 1.55, 0.58, 0.8, 0.7, 0.6][habit],
    r = k * [0.36, 0.38, 0.33, 0.46, 0.34, 0.33][habit],
    L = k * [4.6, 5.4, 3.4, 4.2, 5.6, 4.8][habit] * r_(R, 0.9, 1.1),
    ph = R() * 9,
    m = new Mesh("bark"),
    y = r * 0.62,
    colour = barkOf(P, [0.75, 0.4, 0.55, 1, 0.35, 0.05][habit], [0.35, 0.3, 0.4, 0.15, 0.6, 1][habit], ph, 12),
    // broken in two where it fell across something, in one
    parts: Limb[] = habit === 2 ? [limb([[-L * 0.5, y, 0.05 * L], [-L * 0.25, y * 1.04, 0.01 * L], [0.02 * L, y * 1.15, 0]], r, r * 0.9), limb([[0.1 * L, y * 0.9, 0.05 * L], [0.36 * L, y * 0.8, 0.13 * L], [0.62 * L, y * 0.72, 0.24 * L]], r * 0.86, r * 0.66)] : [limb([[-L * 0.5, y, 0], [-L * 0.18, y * 1.02, 0.03 * L], [L * 0.16, y * 0.95, 0.03 * L], [L * 0.5, y * 0.8, -0.03 * L]], r, r * 0.66)],
    relief = (i: number, q: number) => 1 + (q % 2 ? -0.05 : 0.04) + 0.07 * (h1(q * 5.3 + ph) - 0.5) + 0.05 * (h1(q * 2.1 + i * 1.7) - 0.5),
    sides = [5, 8, 14][detail];
  for (const [j, l] of parts.entries()) {
    const segs = Math.max(2, Math.round([3, 6, 13][detail] / (parts.length > 1 ? 1.7 : 1))),
      c = cut(l, segs),
      e0 = at(l, 0),
      e1 = at(l, 1);
    trunk(m, c, sides, colour, { capStart: true, capColour: detail === 2 ? HEART[0] : HEART[1], capRim: HEART[1], relief: detail === 2 ? relief : undefined, open: 0.85 });
    if (!detail) continue;
    splinters(m, e1.p, e1.t, e1.r, r * 1.7, detail === 2 ? 15 : 7, ph + j, HEART);
    if (parts.length > 1) splinters(m, e0.p, mul(e0.t, -1), e0.r, r * 1.1, detail === 2 ? 13 : 6, ph + 2 + j, HEART);
  }
  const main = parts[0];
  // what is left of its limbs
  const stubs = [3, 4, 2, 2, 5, 4][habit];
  for (let i = 0; i < (detail ? stubs : habit === 4 ? 2 : 0); i++) {
    const b = at(main, lerp(0.3, 0.94, (i + r_(R, 0, 0.9)) / stubs)),
      a = [0.5, 2.5, 1.5, 0.1, 2.9][i] + r_(R, -0.3, 0.3),
      d = norm([r_(R, 0.05, 0.9), Math.sin(a), Math.cos(a)]),
      len = r * (habit === 4 ? r_(R, 3, 5.5) : r_(R, 0.8, 2.4)),
      q = b.r * r_(R, 0.3, 0.46),
      s = limb([along(b.p, d, b.r * 0.5), along(b.p, d, b.r + len * 0.5, [1, 0, 0], len * 0.06), along(b.p, d, b.r + len, [1, 0, 0], len * 0.2, UP, len * 0.05)], q, q * 0.45);
    trunk(m, detail === 2 ? cut(s, 4) : s, [3, 4, 6][detail], colour, { capColour: HEART[1], open: 0.9 });
    if (detail === 2) splinters(m, s.p[2], d, q * 0.45, q * 1.6, 4, i, HEART);
  }
  if (habit === 1) {
    // its root plate, stood on edge: a disc of earth with the roots out round it like a broken wheel
    const c: V3 = [-L * 0.5, k * 0.62, 0],
      W = k * 0.86,
      n = [6, 9, 14][detail],
      earth = colours("#1f1b18", "#40382f", "#665c50"),
      put = (a: number, q: number, x: number, t: number) => {
        const rag = 1 + 0.2 * Math.sin(a * 3 + ph) + 0.16 * Math.sin(a * 5 + ph * 2) + (detail === 2 ? 0.16 * (h1(a * 9 + q * 4) - 0.5) : 0);
        return m.v([c[0] + x * k, Math.max(-0.15, c[1] + Math.sin(a) * W * q * rag), Math.cos(a) * W * q * rag], ramp(earth, t + 0.5 * (h1(a * 9 + q) - 0.5)), norm([x < 0 ? -1 : 0.6, Math.sin(a) * q * 0.7, Math.cos(a) * q * 0.7]), 0, 0.75);
      },
      front = put(0, 0, -0.3, 0.5),
      A = Array.from({ length: n }, (_, i) => (i / n) * TAU),
      mid = A.map((a) => put(a, 0.55, -0.24, 0.45)),
      rim = A.map((a) => put(a, 1, -0.05, 0.75)),
      back = A.map((a) => put(a, 0.45, 0.22, 0.2));
    A.forEach((_, i) => {
      const j = (i + 1) % n;
      m.tri(front, mid[i], mid[j]), m.quad(mid[i], rim[i], rim[j], mid[j]), m.quad(rim[i], back[i], back[j], rim[j]);
    });
    const roots = [0, 7, 15][detail];
    for (let i = 0; i < roots; i++) {
      const a = lerp(-0.25, Math.PI + 0.25, (i + 0.5 * h1(i)) / (roots - 0.5)),
        o: V3 = [0, Math.sin(a), Math.cos(a)],
        len = W * (0.45 + 0.75 * h1(i * 3.1 + ph)),
        q = k * 0.07 * (0.6 + 0.8 * h1(i * 1.7)),
        p0 = along(c, o, W * 0.55, [1, 0, 0], -0.1 * k),
        s = limb([p0, along(p0, o, len * 0.55, [1, 0, 0], -len * 0.25), along(p0, o, len, [1, 0, 0], len * 0.3 * (h1(i * 5) - 0.7), UP, -0.25 * len)], q, 0.012);
      trunk(m, s, detail === 2 ? 5 : 3, (i2, k2) => ramp(earth, 0.35 + 0.3 * h1(k2 + i2 + i)), { open: 0.9 });
    }
  }
  if (detail === 2 && habit !== 5) {
    // brackets on its side, in a family
    const n = [5, 3, 4, 7, 3][habit];
    for (let i = 0; i < n; i++) {
      const b = at(main, 0.3 + 0.045 * i + 0.02 * h1(i)),
        o = norm([0, 0.35 + 0.35 * h1(i * 3), 1]),
        p = along(b.p, o, b.r * 0.98),
        w = r * (0.2 + 0.2 * h1(i * 5.1)),
        c0 = m.v(along(p, [1, 0, 0], -w), hex("#6b4a2e"), UP, 0, 0.8),
        c1 = m.v(along(p, [1, 0, 0], w), hex("#6b4a2e"), UP, 0, 0.8),
        r0 = m.v(along(p, [1, 0, 0], -w * 0.6, o, w), hex("#d8c39a"), UP, 0, 1),
        r1 = m.v(along(p, [1, 0, 0], w * 0.6, o, w), hex("#d8c39a"), UP, 0, 1);
      m.quad(c0, r0, r1, c1);
    }
  }
  return m.done(detail === 2);
};

/** What is left standing where a tree broke: a flared foot, roots going into the ground, one long torn side. */
const stump: Model = (seed, P) => {
  const detail = Math.round(clamp(Number(P.detail ?? 1), 0, 2)),
    habit = habitOf(seed),
    R = rng(Math.floor(seed) * 1301 + 21),
    H = Number(P.h ?? r_(R, 0.6, 1.15)),
    r = H * [0.55, 0.62, 0.48, 0.7, 0.42, 0.85][habit],
    ph = R() * 9,
    way = R() * TAU,
    m = new Mesh("bark"),
    colour = barkOf(P, [0.6, 0.9, 0.3, 0.7, 0.2, 0.8][habit], [0.3, 0.2, 0.5, 0.2, 0.9, 0.3][habit], ph, 14),
    n = [7, 10, 18][detail],
    rows = [2, 3, 6][detail],
    roots = 5,
    A = Array.from({ length: n }, (_, k) => ((k + 0.35 * (h1(k + ph) - 0.5)) / n) * TAU),
    // how high the wall stands all round: long on the side it hung by, torn in steps along the grain
    top = A.map((a, k) => {
      const near = 0.5 + 0.5 * Math.cos(a - way),
        step = 0.5 * h1(Math.floor(((a / TAU) * 9) % 9) * 3.7 + ph) + 0.5 * h1(k * 7.7 + ph);
      return H * ([0.42, 0.5, 0.34, 0.6, 0.3, 0.7][habit] + 0.4 * near ** 1.6 + 0.2 * (step - 0.5) * (0.5 + near));
    }),
    high = Math.max(...top);
  for (let k = 0; k < n; k++) top[k] *= (H * 0.98) / high;
  const up: number[][] = Array.from({ length: rows + 1 }, (_, j) =>
    A.map((a, k) => {
      const t = j / rows,
        y = lerp(-0.16, top[k], t),
        foot = clamp(1 - y / (0.6 * H)) ** 2,
        // it swells into its roots
        q = r * (0.76 + 0.42 * foot + 0.36 * foot * Math.cos(roots * (a - way)) + (detail === 2 ? 0.045 * (k % 2 ? -1 : 1) + 0.05 * (h1(k * 3 + ph) - 0.5) : 0)),
        p: V3 = [Math.cos(a) * q, y, Math.sin(a) * q],
        c = colour(j, k, [p[0] + a * r, p[1], p[2]], foot * 0.9),
        // the bark has gone from the torn top
        bare = smooth(0.5, 0.72, y / H + 0.12 * (h1(k * 2.9 + ph) - 0.5));
      return m.v(p, tone(mix(c, ramp(HEART, 0.15 + 0.5 * h1(k * 1.9 + j)), 0.75 * bare), lerp(0.7, 1, smooth(0, 0.4, y / H))), norm([Math.cos(a), 0.35 * foot, Math.sin(a)]), 0, lerp(0.55, 0.95, clamp(y / H)));
    }),
  );
  for (let j = 0; j < rows; j++) for (let k = 0; k < n; k++) m.quad(up[j][k], up[j + 1][k], up[j + 1][(k + 1) % n], up[j][(k + 1) % n]);
  const rim = up[rows].map((v) => [m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2]] as V3),
    inside = Math.min(...top) * 0.8,
    lip = rim.map((p, k) => m.v(p, ramp(HEART, (k % 2 ? 0.2 : 0.75) + 0.25 * h1(k * 3)), norm([-p[0], 0.5 * r, -p[2]]), 0, 0.9)),
    // a hollow with dark rot in it
    ring = [0.8, 0.4].slice(detail ? 0 : 1).map((q, j) => rim.map((p, k) => m.v([p[0] * q, lerp(inside, Math.min(p[1], inside * 1.25), q * q) - 0.05 * H * h1(k + j), p[2] * q], ramp([hex("#1f1b17"), hex("#453c32"), HEART[1]], 0.75 * q + (k % 2 ? -0.18 : 0.12) + 0.2 * (h1(k * 3 + j) - 0.5)), norm([-p[0], 1.4 * r, -p[2]]), 0, 0.4))),
    heart = m.v([0, inside * 0.86 - 0.01, 0], hex("#1c1814"), UP, 0, 0.4),
    faces = [lip, ...ring];
  for (let k = 0; k < n; k++) {
    const q = (k + 1) % n;
    for (let j = 0; j + 1 < faces.length; j++) m.quad(faces[j][k], faces[j + 1][k], faces[j + 1][q], faces[j][q]);
    m.tri(faces[faces.length - 1][k], heart, faces[faces.length - 1][q]);
  }
  if (detail)
    for (let i = 0; i < roots; i++) {
      // they show as backs above the ground, and go under
      const o = azel(way + (i / roots) * TAU, 0),
        o2 = azel(way + (i / roots) * TAU + r_(R, -0.5, 0.5), 0),
        len = r * r_(R, 0.7, 1.5),
        q = r * r_(R, 0.2, 0.3),
        s = limb([along([0, 0.1 * H, 0], o, r * 0.7), along([0, 0.015 * H - 0.2 * q, 0], o, r * 1.05 + len * 0.3), along([0, -0.5 * q, 0], o, r + len * 0.3, o2, len * 0.45), along([0, -0.12 - q, 0], o, r + len * 0.3, o2, len * 0.9)], q, q * 0.4);
      trunk(m, s, detail === 2 ? 6 : 3, colour, { open: 0.7 });
    }
  return m.done(detail === 2);
};

/** Driftwood: a crooked stem stripped of its bark, silver, dark lines run along its grain, forked at the root, its limbs worn short. */
const driftwood: Model = (seed, P) => {
  const detail = Math.round(clamp(Number(P.detail ?? 1), 0, 2)),
    habit = habitOf(seed),
    R = rng(Math.floor(seed) * 1613 + 8),
    H = Number(P.h ?? r_(R, 0.55, 1.05)),
    L = H * [4.2, 3.3, 5, 3.8, 3, 4.6][habit],
    r = H * [0.17, 0.2, 0.13, 0.18, 0.2, 0.15][habit],
    ph = R() * 9,
    m = new Mesh("bark"),
    cs = colours("#4c4842", "#7d776d", "#a29c90", "#bdb7ab"),
    colour = (i: number, k: number, p: V3, up: number): V3 => ramp(cs, 0.4 + 0.26 * up + (k % 2 ? -0.3 : 0.14) + 0.24 * (h1(k * 3.3 + ph) - 0.5) + 0.1 * Math.sin((p[0] * 7) / H + k)),
    side = R() < 0.5 ? -1 : 1,
    rise = [0.25, 0.6, 0.15, 0.8, 0.4, 0.1][habit],
    // it lies on its root end and along its middle; its thin end is in the air, or in the sand
    X = [-0.5, -0.45, -0.3, -0.1, 0.12, 0.32, 0.5],
    Y = [1.1, 1.2, 0.95, 0.75, 0.8, 0.7, 0.4],
    stem: Limb = {
      p: X.map((x, i): V3 => [x * L, Y[i] * r + rise * H * smooth(0.05, 0.5, x), side * L * (0.07 * Math.sin(x * 7 + ph) + 0.05 * Math.sin(x * 15 + ph * 2))]),
      r: [0.45, 1.12, 1, 0.82, 0.62, 0.42, 0.1].map((q) => q * r),
      w: X.map(() => 0),
    },
    relief = (i: number, k: number) => 1 + (k % 2 ? -0.1 : 0.06) + 0.12 * (h1(k * 4.7 + ph) - 0.5) + 0.07 * Math.sin(i * 1.3 + k);
  trunk(m, cut(stem, [4, 7, 16][detail]), [4, 6, 10][detail], colour, { capStart: true, relief: detail === 2 ? relief : undefined, open: 0.9 });
  /** A root or a limb: thick where it leaves, crooked, a fork on it if it is a long one. */
  const arm = (b: { p: V3; r: number }, d: V3, len: number, q: number, fork: boolean) => {
    const o = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : UP)),
      k = r_(R, -0.22, 0.22),
      s = limb([along(b.p, d, b.r * 0.2), along(b.p, d, len * 0.45, o, len * k), along(b.p, d, len, o, -len * k * 0.6)], q, q * 0.3);
    for (const p of s.p) p[1] = Math.max(0.3 * q, p[1]);
    trunk(m, detail === 2 ? cut(s, 4) : detail ? s : cut(s, 1), [3, 4, 6][detail], colour, { open: 0.9 });
    if (!fork || !detail) return;
    const c = at(s, 0.5),
      t = limb([c.p, along(c.p, norm(add(d, mul(o, k > 0 ? -1.1 : 1.1))), len * 0.42)], q * 0.55, q * 0.2);
    for (const p of t.p) p[1] = Math.max(0.2 * q, p[1]);
    trunk(m, t, detail === 2 ? 5 : 3, colour, { open: 0.9 });
  };
  const roots = [4, 5, 3, 5, 4, 3][habit];
  for (let i = 0; i < roots; i++) {
    const a = ph + ((i + 0.5 * R()) / roots) * TAU,
      b = at(stem, 0.1 + 0.1 * R()),
      far = i < 2;
    if (!detail && !far) continue;
    arm(b, norm([r_(R, -0.9, -0.1), Math.sin(a) * 0.9 + 0.2, Math.cos(a)]), H * (far ? r_(R, 0.55, 0.85) : r_(R, 0.28, 0.42)), r * r_(R, 0.42, 0.62), far);
  }
  const arms = [2, 2, 3, 2, 3, 1][habit];
  for (let i = 0; i < arms; i++) {
    const b = at(stem, lerp(0.42, 0.85, (i + R()) / arms));
    if (!detail && i > 0) continue;
    arm(b, norm([r_(R, 0.3, 1.1), r_(R, 0.2, 1), (i % 2 ? 1 : -1) * r_(R, 0.4, 1)]), H * r_(R, 0.25, 0.75), b.r * 0.6, i === 0);
  }
  return m.done(detail === 2);
};

// ------------------------------------------------------------ river stones

/** Stones a river has rolled: rounded, of many sizes, close together, no two of a colour, a pale vein in one or two. `tint`: the rock they are of. */
const cobbles: Model = (seed, P) => {
  const detail = Math.round(clamp(Number(P.detail ?? 1), 0, 2)),
    habit = habitOf(seed),
    R = rng(Math.floor(seed) * 911 + 31),
    H = Number(P.h ?? r_(R, 0.28, 0.5)),
    n = [11, 15, 9, 13, 17, 12][habit],
    base = hex(String(P.tint ?? "#85858a")),
    m = new Mesh("solid"),
    way = R() * TAU,
    long = [1, 1.7, 1.2, 1, 1.5, 2.1][habit],
    set: { c: V3; r: V3; t: number; turn: number; big: number }[] = [];
  // the big ones first; each next as near the middle as it will go without lying in another
  for (let i = 0; i < n; i++) {
    const big = H * (i === 0 ? 1 : lerp(0.85, 0.26, ((i - 1) / n) ** 0.7) * r_(R, 0.8, 1.15)),
      rad = big * r_(R, 0.85, 1.15);
    let best: V3 = [0, 0, 0],
      far = 1e9;
    for (let q = 0; q < 60; q++) {
      const a = R() * TAU,
        d = q === 0 && !i ? 0 : H * 4 * Math.sqrt(R()),
        p: V3 = [Math.cos(a) * d, 0, Math.sin(a) * d],
        u = p[0] * Math.cos(way) + p[2] * Math.sin(way),
        w = -p[0] * Math.sin(way) + p[2] * Math.cos(way),
        o = Math.hypot(u / long, w * long ** 0.5);
      if (o < far && set.every((s) => Math.hypot(s.c[0] - p[0], s.c[2] - p[2]) > 0.86 * (s.big + rad))) (far = o), (best = p);
    }
    if (far > 1e8) continue;
    set.push({ c: [best[0], big * r_(R, 0.12, 0.3), best[2]], r: [rad * r_(R, 0.95, 1.3), big * 0.72, rad * r_(R, 0.72, 0.98)], t: R(), turn: R() * TAU, big: rad });
  }
  const mid = (e: number) => (Math.min(...set.map((s) => s.c[e] - s.big)) + Math.max(...set.map((s) => s.c[e] + s.big))) / 2,
    [mx, mz] = [mid(0), mid(2)],
    shown = set.slice(0, [5, 10, 99][detail]);
  shown.forEach((s, i) => {
    const [N, rows] = detail === 2 ? (i < 3 ? [9, 3] : [6, 2]) : detail ? (i < 4 ? [6, 1] : [5, 1]) : [4, 1],
      fat = [1.18, 1.07, 1][detail],
      c = mix(tone(base, 0.74 + 0.5 * s.t), i % 3 === 1 ? hex("#8d7b68") : i % 3 === 2 ? hex("#6f7a80") : base, 0.3),
      vein = detail === 2 && i % 5 === 1,
      put = (a: number, el: number) => {
        const lump = fat + 0.05 * Math.sin(a * 2 + s.t * 20) + 0.04 * Math.sin(a * 3 + el * 4 + s.t * 9),
          q: V3 = [Math.cos(a) * Math.cos(el) * s.r[0] * lump, Math.sin(el) * s.r[1] * lump, Math.sin(a) * Math.cos(el) * s.r[2] * lump],
          rot = (v: V3): V3 => [v[0] * Math.cos(s.turn) - v[2] * Math.sin(s.turn), v[1], v[0] * Math.sin(s.turn) + v[2] * Math.cos(s.turn)],
          p = add(rot(q), [s.c[0] - mx, s.c[1], s.c[2] - mz]),
          nn = rot(norm([q[0] / s.r[0] ** 2, q[1] / s.r[1] ** 2, q[2] / s.r[2] ** 2])),
          low = 1 - smooth(0, 0.3 * H, p[1]),
          band = vein ? smooth(0.12, 0.02, Math.abs(q[0] / s.r[0] + 0.4 * Math.sin(el * 2) - 0.1)) : 0;
        // wet and dark at the foot
        return m.v(p, tone(mix(c, hex("#cfc9be"), 0.7 * band), (0.95 + 0.1 * h1(a * 3 + el * 7 + i)) * (1 - 0.34 * low)), nn, 0, 1 - 0.5 * low);
      },
      top = put(0, Math.PI / 2),
      ring = Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: N }, (_, k) => put(((k + 0.5 * (j % 2)) / N) * TAU, lerp(rows === 1 ? 0.55 : 1, -0.5, j / rows))));
    for (let k = 0; k < N; k++) {
      const q = (k + 1) % N;
      m.tri(top, ring[0][q], ring[0][k]);
      for (let j = 0; j < rows; j++) j % 2 ? (m.tri(ring[j][k], ring[j][q], ring[j + 1][q]), m.tri(ring[j][k], ring[j + 1][q], ring[j + 1][k])) : (m.tri(ring[j][k], ring[j][q], ring[j + 1][k]), m.tri(ring[j][q], ring[j + 1][q], ring[j + 1][k]));
    }
  });
  return m.done();
};

/** By Vista's names where it has them: reed, sedge, cushion, daisy, spike, umbel, cup. */
export const GROUND: Record<string, Model> = { reed, sedge, cushion, ...Object.fromEntries(Object.entries(FLOWERS).map(([k, f]) => [k, flower(f)])), log, stump, driftwood, cobbles };
