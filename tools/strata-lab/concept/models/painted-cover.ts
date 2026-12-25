// What covers the ground in one country and not in another, made to be painted: hummock grass and dry tussocks, a bog's cotton,
// bluebells and bracken under trees, poppies in the south, moss in cold wet woods, lilies and lotus on still water,
// pampas plumes.
//
// `LANDS.spinifex(seed, { detail, h })`: detail 2 near, 1 middle, 0 far. Every one is a patch or a clump that is laid in drifts.
// Seeds 0 to 5 are six habits. All sizes go by the height, so a scaled one is still in proportion.
import { Mesh, UP, add, along, clamp, cross, hex, lerp, mix, mul, norm, rng, smooth, sub, tone, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import { across, petals, strokes } from "./painted-ground";
import type { MeshData, Model, Params } from "./types";

const h1 = (x: number) => (((Math.sin(x * 127.1) * 43758.5453) % 1) + 1) % 1,
  GOLD = 2.39996,
  colours = (...c: string[]) => c.map(hex),
  flat = (a: number, r: number): V3 => [Math.cos(a) * r, 0, Math.sin(a) * r];
type S = ReturnType<typeof strokes>;
/** Triangles, far, middle and near. */
export const COVER_BUDGET: Record<string, number[]> = {
  spinifex: [70, 230, 1100],
  tussock: [45, 170, 800],
  cottongrass: [70, 240, 900],
  bluebell: [70, 260, 1100],
  bracken: [80, 340, 1700],
  poppy: [70, 240, 900],
  mosshummock: [110, 280, 1200],
  waterlily: [150, 270, 920],
  lotus: [140, 340, 1300],
  pampas: [120, 430, 2200],
  thrift: [90, 300, 1500],
};
/** What each begins with: its version, its habit, its height, the way the wind blows, and numbers of its own. */
function start(name: string, seed: number, P: Params, lo: number, hi: number) {
  const detail = Math.round(clamp(Number(P.detail ?? 1), 0, 2)),
    R = rng(Math.floor(seed) * 6121 + name.length * 97 + name.charCodeAt(1) * 13),
    H = Number(P.h ?? lerp(lo, hi, R()));
  return { detail, habit: ((Math.floor(seed) % 6) + 6) % 6, R, H, way: R() * TAU, ph: R() * 50, most: COVER_BUDGET[name][detail] };
}
/** The `i`th of `n` places in a patch `wide` across its half, its edge ragged; and how far out it is, 0 to 1. */
const place = (i: number, n: number, wide: number, ph: number): [V3, number, number] => {
  const a = i * GOLD + ph + 0.5 * (h1(i + ph) - 0.5),
    q = Math.sqrt((i + 0.5) / n);
  return [flat(a, wide * q * (1 + 0.22 * Math.sin(2 * a + ph) + 0.13 * Math.sin(3 * a + 2 * ph)) * (0.92 + 0.16 * h1(i * 1.3 + ph))), q, a];
};
interface Spray {
  c?: V3;
  n: number;
  /** How long the leaves are, how wide, how steep in the middle and at the rim, and how far they fall over. */
  len: number;
  w: number;
  el: [number, number];
  fall: number;
  foot: number;
  /** Which way they are blown, and how far. */
  way: number;
  blown: number;
  cs: V3[];
  dry?: [V3[], number];
  bits: number;
  ph: number;
  base?: number;
}
/** The triangles of a leaf of so many lengths. */
const cost = (bits: number) => (bits < 2 ? 1 : 2 * (bits - 1));
/** Leaves from one foot, up and over. */
function spray(s: S, o: Spray) {
  const { c = [0, 0, 0] } = o;
  for (let i = 0; i < o.n; i++) {
    const u = ((i * 0.618034 + h1(o.ph)) % 1) ** 0.75,
      a = i * GOLD + o.ph,
      d = azel(a, lerp(o.el[0], o.el[1], u)),
      L = o.len * (0.72 + 0.4 * h1(i * 1.7 + o.ph)),
      p0 = add(c, flat(a, o.foot * Math.sqrt(u))),
      on = (t: number): V3 => add(along(p0, d, L * t), [Math.cos(o.way) * o.blown * L * t * t, -o.fall * L * (0.35 + 0.65 * u) * t * t, Math.sin(o.way) * o.blown * L * t * t]),
      cs = o.dry && h1(i * 5.3 + o.ph) < o.dry[1] ? o.dry[0] : o.cs,
      dv = 0.2 * (h1(i * 2.9) - 0.5) - 0.1 * u,
      ps = Array.from({ length: o.bits + 1 }, (_, k) => on(k / o.bits));
    for (const p of ps) p[1] = Math.max(p[1], 0.01);
    const w = o.w * (0.8 + 0.4 * h1(i * 7.7)),
      nn = norm(add(d, mul(UP, 0.9)));
    if (o.bits < 2) s.dab(ps[0], ps[1], across(d, a), w, nn, ramp(cs, 0.12 + dv), ramp(cs, 0.72 + dv));
    else s.blade(ps, across(d, a), w, nn, ps.map((_, k) => ramp(cs, (o.base ?? 0.06) + 0.8 * (k / o.bits) + dv)));
  }
}
/** A mound: `up(a, q)` high, `q` of the way out from its middle, its rim under the ground. */
function mound(m: Mesh, c: V3, r: number, N: number, rings: number, up: (a: number, q: number) => number, col: (a: number, q: number, y: number) => V3, deep: number, rag: (a: number) => number) {
  const put = (a: number, q: number) => {
      const y = q > 0.99 ? -deep : up(a, q),
        k = r * q * rag(a),
        e = 0.06,
        // which way it faces, from how it rises
        slope = q > 0.99 ? 1.6 : (up(a, Math.max(0, q - e)) - up(a, Math.min(0.98, q + e))) / (r * (Math.min(0.98, q + e) - Math.max(0, q - e))),
        turn = q > 0.99 || q < 0.05 ? 0 : (up(a - 0.2, q) - up(a + 0.2, q)) / (0.4 * r * q);
      return m.v([c[0] + Math.cos(a) * k, c[1] + y, c[2] + Math.sin(a) * k], col(a, q, y), norm([Math.cos(a) * slope - Math.sin(a) * turn, 1, Math.sin(a) * slope + Math.cos(a) * turn]), 0, clamp(lerp(1, 0.45, q ** 3)));
    },
    ring = Array.from({ length: rings }, (_, j) => Array.from({ length: N }, (_, i) => put(((i + 0.5 * (j % 2)) / N) * TAU, rings === 1 ? 1 : lerp(0.36, 1, j / (rings - 1))))),
    top = put(0, 0.01);
  for (let i = 0; i < N; i++) {
    const k = (i + 1) % N;
    m.tri(top, ring[0][k], ring[0][i]);
    for (let j = 0; j + 1 < rings; j++)
      if (j % 2) m.tri(ring[j][i], ring[j][k], ring[j + 1][k]), m.tri(ring[j][i], ring[j + 1][k], ring[j + 1][i]);
      else m.tri(ring[j][i], ring[j][k], ring[j + 1][i]), m.tri(ring[j][k], ring[j + 1][k], ring[j + 1][i]);
  }
}

// ------------------------------------------------------------ dry country

/** Hummock grass (spinifex): a pincushion of stiff needles, old ones dead in the middle and grown out into a ring; pale seed stalks over it. */
const spinifex: Model = (seed, P) => {
  const { detail, habit, H, way, ph, most } = start("spinifex", seed, P, 0.4, 0.8),
    green = colours("#4a4f3c", "#757c5c", "#9fa079", "#c4bb92"),
    straw = colours("#66573f", "#8d7a55", "#b8a577", "#d3c49a"),
    m = new Mesh("solid"),
    s = strokes(H * 1.4),
    // one, a pair, a ring broken open, a crescent
    ringed = habit === 2 || habit === 5,
    n = [1, 2, 6, 3, 1, 5][habit],
    hs = Array.from({ length: n }, (_, i) => {
      const a = way + (ringed ? (i / (habit === 2 ? 6.6 : 8)) * TAU : i * 2.2),
        k = i ? 0.72 + 0.3 * h1(i + ph) : 1,
        r = H * (ringed ? 0.62 : 0.95 * k);
      return { c: ringed ? flat(a, H * 1.35) : i ? flat(a, H * 1.25) : ([0, 0, 0] as V3), r, up: H * 0.74 * (ringed ? 0.72 * k : k) };
    }),
    whole = hs.reduce((t, o) => t + o.r * o.r, 0),
    stalks = [3, 8, 20][detail];
  for (const o of hs) mound(m, o.c, o.r * [ringed ? 1.16 : 1.04, 0.95, 0.86][detail], [ringed ? 5 : 6, 7, 9][detail], [ringed ? 1 : 2, 2, 2][detail], (_, q) => o.up * [0.98, 0.9, 0.82][detail] * (1 - q * q), (a, q) => ramp(habit === 4 ? straw : green, [0.22, 0.16, 0.1][detail] + 0.25 * (1 - q) + 0.1 * Math.sin(a * 3 + ph)), 0.2 * H, () => 1);
  const left = most - m.tris - stalks * 2;
  hs.forEach((o, j) => {
    const k = Math.floor((left * o.r * o.r) / whole);
    for (let i = 0; i < k; i++) {
      // needles stand straight out of the mound all over it
      const a = i * GOLD + j,
        q = Math.sqrt((i + 0.5) / k),
        el = lerp(1.5, 0.1, q ** 1.3) + 0.35 * (h1(i * 3.1 + j) - 0.5),
        d = azel(a + 0.5 * (h1(i * 1.9) - 0.5), Math.max(0.04, el)),
        p: V3 = add(o.c, [Math.cos(a) * o.r * 0.7 * q, Math.max(0.005, o.up * 0.78 * (1 - q * q)), Math.sin(a) * o.r * 0.7 * q]),
        L = o.up * (0.42 + 0.22 * h1(i * 2.3 + j)),
        cs = h1(i * 4.1 + j) < (habit === 4 ? 0.9 : [0.22, 0.3, 0.3, 0.2, 0, 0.35][habit] * [0, 0.5, 1][detail]) ? straw : green,
        v = 0.24 * (h1(i * 6.7) - 0.5) - 0.12 * q;
      s.dab(p, along(p, d, L), across(d, a), H * [0.2, 0.1, 0.04][detail], norm(add(d, mul(UP, 0.5))), ramp(cs, 0.22 + v), ramp(cs, 0.86 + v));
    }
  });
  for (let i = 0; i < stalks; i++) {
    const o = hs[i % n],
      a = i * GOLD + ph,
      d = azel(a, 1.2 + 0.25 * h1(i)),
      p = add(o.c, [Math.cos(a) * o.r * 0.3, o.up * 0.6, Math.sin(a) * o.r * 0.3]),
      L = H * (0.55 + 0.3 * h1(i * 2.2)),
      t = along(p, d, L);
    s.dab(p, t, across(d, a), 0.02 * H * [2.4, 1.5, 1][detail], norm(add(d, UP)), straw[1], straw[2]);
    s.dab(along(p, d, L * 0.62), along(t, d, 0.1 * H, azel(way, 0), 0.06 * H), across(d, a), 0.03 * H * [2.4, 1.6, 1][detail], norm(add(d, UP)), straw[1], straw[2]);
  }
  return [m.done(), s.m.done()];
};
/** Bunch grass gone dry: a fountain of straw leaves over a dark foot, with seed heads that nod to leeward. */
const tussock: Model = (seed, P) => {
  const { detail, habit, H, way, ph, most } = start("tussock", seed, P, 0.55, 1.15),
    gold = colours("#4d3f29", "#8a7347", "#b99d64", "#d9c594"),
    green = colours("#363c26", "#67693f", "#96915a", "#c2b27c"),
    s = strokes(H),
    tufts = [1, 1, 2, 3, 1, 2][habit],
    stiff = [0.4, 0.75, 0.5, 0.3, 0.15, 0.6][habit],
    heads = Math.round([5, 12, 26][detail] * [1, 1.3, 0.8, 0.7, 0.5, 1.2][habit]),
    bits = [1, 2, 3][detail],
    n = Math.floor((most - heads * (detail === 2 ? 4 : 2)) / cost(bits));
  for (let j = 0; j < tufts; j++) {
    const k = j ? 0.78 : 1,
      c: V3 = j ? flat(way + j * 2.1, H * 0.55) : [0, 0, 0];
    spray(s, { c, n: Math.floor(n / tufts), len: H * 0.86 * k, w: H * [0.21, 0.09, 0.026][detail] * Math.sqrt(tufts), el: [1.5, lerp(0.35, 0.95, stiff)], fall: lerp(0.6, 0.16, stiff), foot: 0.1 * H, way, blown: 0.14, cs: gold, dry: [green, [0.3, 0.1, 0.2, 0.35, 0.05, 0.5][habit]], bits, ph: ph + j * 3.7 });
  }
  for (let i = 0; i < heads; i++) {
    const j = i % tufts,
      c: V3 = j ? flat(way + j * 2.1, H * 0.55) : [0, 0, 0],
      a = i * GOLD + ph,
      d = norm(add(azel(a, 1.28), flat(way, 0.2))),
      L = H * (j ? 0.78 : 1) * (0.8 + 0.2 * h1(i * 3.3)),
      t = along(add(c, flat(a, 0.04 * H)), d, L * 0.84),
      e = norm(add(d, add(flat(way, 0.75), [0, -0.15, 0]))),
      sd = across(d, a),
      nn = norm(add(azel(a, 0.5), UP));
    s.dab(c, t, sd, H * [0.04, 0.02, 0.011][detail], nn, gold[1], gold[2]);
    const parts = detail === 2 ? 3 : 1;
    for (let k = 0; k < parts; k++) {
      const b = along(t, d, -0.06 * H * k);
      s.dab(b, along(b, norm(add(e, flat(a + k * 2, 0.25))), L * 0.2), sd, H * [0.11, 0.07, 0.034][detail], nn, tone(gold[2], 0.95), gold[3]);
    }
  }
  return s.m.done();
};

// ------------------------------------------------------------ bog and tundra

/** Cotton grass: a loose stand of thin stems, each with its white tuft blown one way, over red-brown leaves. */
const cottongrass: Model = (seed, P) => {
  const { detail, habit, H, way, ph, most } = start("cottongrass", seed, P, 0.32, 0.6),
    leaf = colours("#2f2c1e", "#5a5232", "#83774a", "#a5895a"),
    wool = [hex("#b9b4a6"), hex("#dcd8cb"), hex("#efebdf")],
    s = strokes(H),
    wide = H * [1.7, 2.3, 1.3, 2.6, 1.9, 1.5][habit],
    stems = Math.round([13, 22, 40][detail] * [1, 1, 0.7, 1.15, 0.6, 1.2][habit]),
    bits = [1, 2, 2][detail],
    left = most - stems * [3, 4, 9][detail],
    n = Math.floor(left / cost(bits));
  for (let i = 0; i < n; i++) {
    const [p, q, a] = place(i, n, wide * 0.95, ph + 1),
      d = norm(add(azel(a, 1.05 + 0.3 * h1(i)), flat(way, 0.25))),
      L = H * (0.62 - 0.2 * q) * (0.75 + 0.5 * h1(i * 1.7)),
      v = 0.3 * (h1(i * 2.3) - 0.5),
      ps = bits > 1 ? [p, along(p, d, L * 0.55), along(p, d, L, flat(way, 1), 0.12 * L, UP, -0.1 * L)] : [p, along(p, d, L)];
    if (bits > 1) s.blade(ps, across(d, a), H * [0, 0.2, 0.05][detail], norm(add(d, UP)), [ramp(leaf, 0.1), ramp(leaf, 0.5 + v), ramp(leaf, 0.9 + v)]);
    else s.dab(ps[0], ps[1], across(d, a), H * 0.42, norm(add(d, UP)), ramp(leaf, 0.3), ramp(leaf, 0.9 + v));
  }
  for (let i = 0; i < stems; i++) {
    const [p, q, a] = place(i, stems, wide * 0.86, ph),
      d = norm(add(azel(a, 1.42), flat(way, 0.16))),
      top = along(p, d, H * 0.9 * (1 - 0.2 * q) * (0.8 + 0.24 * h1(i * 3.7))),
      go = norm(add(flat(way, 1), [0, -0.35 - 0.5 * h1(i), 0])),
      r = H * (0.17 + 0.05 * h1(i * 1.3)),
      c = tone(wool[1], 0.92 + 0.12 * h1(i * 9.1));
    s.dab(p, top, across(d, a), H * [0.04, 0.022, 0.012][detail], norm(add(d, UP)), leaf[1], leaf[2]);
    // the tuft: wool drawn out to leeward, lit above and grey under
    const k = [2, 3, 8][detail];
    for (let j = 0; j < k; j++) {
      const u = k > 1 ? j / (k - 1) - 0.5 : 0,
        e = norm(add(add(go, mul(UP, -0.75 * u)), flat(way + Math.PI / 2, 0.9 * (h1(i * 5 + j * 2.7) - 0.5)))),
        sd = detail === 2 && j % 2 ? norm(cross(e, UP)) : norm(cross(e, flat(way + Math.PI / 2, 1)));
      s.dab(along(top, go, -0.25 * r, UP, 0.12 * r), along(top, e, r * (0.95 + 0.4 * h1(i + j * 3.1))), sd, r * [1.5, 1.05, 0.55][detail], norm(add(mul(UP, detail === 2 ? 0.9 - 0.9 * (u + 0.5) : 1), mul(e, 0.4))), mix(c, wool[0], 0.55 * (u + 0.5)), mix(wool[2], c, u + 0.5));
    }
  }
  return s.m.done();
};

// ------------------------------------------------------------ under trees

/** Bluebells: a patch of strap leaves, and over them stems bent at the top with their bells hung along one side. */
const bluebell: Model = (seed, P) => {
  const { detail, habit, H, ph, most } = start("bluebell", seed, P, 0.32, 0.48),
    leaf = colours("#1f3420", "#355a30", "#567f41", "#82a05a"),
    bell = colours("#3a3f86", "#5a5eb4", "#7d7dcc", "#a6a4dd"),
    s = strokes(H),
    wide = H * [2.4, 3, 2, 3.3, 2.7, 1.7][habit],
    stems = Math.round([20, 38, 76][detail] * [1, 1.1, 0.9, 1, 1.25, 0.7][habit]),
    per = [1, 2, 6][detail],
    n = Math.floor((most - stems * (per + 1)) / [1, 1, 2][detail]);
  for (let i = 0; i < n; i++) {
    const [p, q, a] = place(i, n, wide, ph + 1),
      d = azel(a * 1.7, 0.95 + 0.4 * h1(i)),
      L = H * (0.72 - 0.15 * q) * (0.7 + 0.45 * h1(i * 1.7)),
      v = 0.26 * (h1(i * 2.3) - 0.5),
      nn = norm(add(d, mul(UP, 1.2)));
    if (detail === 2) s.blade([p, along(p, d, L * 0.6), along(p, d, L * 0.95, UP, -0.22 * L)], across(d, a), H * 0.07, nn, [ramp(leaf, 0.08), ramp(leaf, 0.5 + v), ramp(leaf, 0.82 + v)]);
    else s.dab(p, along(p, d, L * 0.95), across(d, a), H * [0.56, 0.17][detail], nn, ramp(leaf, 0.14), ramp(leaf, 0.72 + v));
  }
  for (let i = 0; i < stems; i++) {
    const [p, q, a] = place(i, stems, wide * 0.92, ph),
      b = a * 2.3 + i,
      tall = H * (0.96 - 0.16 * q) * (0.78 + 0.26 * h1(i * 3.7)),
      top: V3 = add(p, add([0, tall, 0], flat(b, 0.1 * H))),
      nod = add(top, add(flat(b, 0.17 * H), [0, -0.07 * H, 0])),
      c = 0.25 * (h1(i * 9.1) - 0.5),
      sd = flat(b + Math.PI / 2, 1);
    s.dab(p, top, sd, H * [0.05, 0.03, 0.018][detail], azel(b, 0.6), leaf[1], mix(leaf[2], bell[1], 0.5));
    for (let j = 0; j < per; j++) {
      const t = per > 1 ? j / (per - 1) : 0.4,
        f = add(mix(along(p, sub(top, p), 0.7), top, Math.min(1, t * 1.5)), mul(sub(nod, top), Math.max(0, t * 1.5 - 0.5))),
        o = norm(add(flat(b + (j % 2 ? 0.8 : -0.8), 0.75), [0, -1, 0])),
        L = H * [0.42, 0.26, 0.15][detail] * (1.05 - 0.3 * t),
        w = H * [0.38, 0.19, 0.095][detail] * (1.05 - 0.25 * t);
      // (a bell is wide at its mouth: the stroke's broad end hangs)
      s.dab(along(f, o, L), along(f, o, -0.12 * L), norm(add(sd, mul(flat(b, 1), j % 2 ? 0.7 : -0.7))), w, norm(add(flat(b, 1), mul(UP, 0.7))), ramp(bell, 0.68 + c), ramp(bell, 0.28 + c));
    }
  }
  return s.m.done();
};
/** Bracken: a stand of single fronds, each a broad triangle held out flat on its own stalk, one over another; russet from autumn. */
const bracken: Model = (seed, P) => {
  const { detail, habit, H, way, ph, most } = start("bracken", seed, P, 0.8, 1.45),
    turn = P.season === "autumn" ? 1 : clamp(Number(P.season ?? [0, 0.1, 0, 0.05, 0.3, 0][habit])),
    green = colours("#1f2f1a", "#3d5a2a", "#64803a", "#93a555"),
    rust = colours("#3a2416", "#6e4022", "#9c6430", "#c39250"),
    s = strokes(H),
    wide = H * [1.25, 1.6, 1, 1.75, 1.4, 1.1][habit],
    pairs = [0, 2, 6][detail],
    each = detail ? 2 + pairs * 4 : 3,
    n = Math.min(Math.floor(most / each), Math.round([26, 34, 64][detail] * [1, 1, 0.8, 1, 1.1, 0.9][habit]));
  for (let i = 0; i < n; i++) {
    const [p, q, a0] = place(i, n, wide, ph),
      a = a0 + 0.9 * (h1(i * 2.1) - 0.5),
      tall = H * (1 - 0.36 * q * q) * (i ? 0.44 + 0.56 * h1(i * 3.7 + ph) ** 0.8 : 1),
      knee = add(p, [Math.cos(a) * 0.1 * tall, tall * 0.8, Math.sin(a) * 0.1 * tall]),
      el = 0.5 - 0.62 * q + 0.5 * (h1(i * 1.3) - 0.5),
      go = norm(add(azel(a, el), flat(way, 0.12))),
      L = H * [0.86, 0.82, 0.64][detail] * (0.8 + 0.35 * h1(i * 5.9)),
      sd = norm(cross(UP, go)),
      nn = norm(cross(go, sd)),
      gone = clamp(turn * 1.3 - 0.35 * h1(i * 7.3)),
      col = (v: number) => mix(ramp(green, v), ramp(rust, v), gone),
      dv = 0.26 * (h1(i * 4.7) - 0.5) + 0.12 * (tall / H - 0.6),
      axis = (t: number): V3 => add(along(knee, go, L * t), [0, 0.1 * L * Math.sin(t * 2.6) - 0.16 * L * t * t, 0]),
      half = (t: number) => L * 0.52 * (1 - t) ** 0.85 * (t < 0.05 ? 0.92 : 1);
    s.dab(p, axis(detail ? 0.05 : 0.2), sd, H * [0.06, 0.035, 0.02][detail], azel(a, 0.5), col(0.1), col(0.42));
    if (!detail) {
      const [l, r, t] = [along(axis(0.05), sd, half(0) * 0.95, UP, -0.1 * L), along(axis(0.05), sd, -half(0) * 0.95, UP, -0.1 * L), axis(1)],
        b = s.v(axis(0.12), col(0.4 + dv), nn),
        e = s.v(t, col(0.85 + dv), nn);
      s.m.tri(b, s.v(l, col(0.55 + dv), norm(add(nn, mul(sd, 0.5)))), e), s.m.tri(b, e, s.v(r, col(0.62 + dv), norm(add(nn, mul(sd, -0.5)))));
      continue;
    }
    // leaflets by pairs, longest at the foot, each a kite with its fold, hanging a little at its tip
    for (let k = 0; k < pairs; k++) {
      const t = k / pairs,
        w = half(t),
        g = (0.62 * L) / pairs;
      for (const e of [-1, 1]) {
        const r0 = axis(t + 0.02),
          out = norm(add(mul(sd, e), mul(go, 0.42))),
          tip = add(along(r0, out, w), [0, -0.2 * w, 0]),
          m0 = along(r0, out, w * 0.42),
          c = dv + 0.1 * (h1(i + k * 3.1 + e) - 0.5) + (e > 0 ? 0.06 : -0.04),
          n1 = norm(add(nn, mul(out, 0.3))),
          a1 = s.v(r0, col(0.3 + c), nn),
          b1 = s.v(tip, col(0.8 + c), n1);
        s.m.tri(a1, s.v(along(m0, go, g * 0.62), col(0.62 + c), n1), b1), s.m.tri(a1, b1, s.v(along(m0, go, -g * 0.55), col(0.42 + c), n1));
      }
    }
    if (detail === 2 || pairs) s.dab(axis(0.72), axis(1.02), sd, L * [0, 0.3, 0.14][detail], nn, col(0.5 + dv), col(0.92 + dv));
  }
  return s.m.done();
};
/** Moss over what lies hidden: soft hummocks run together, bright on their crowns and dark between, a nap of short strokes on them. */
const mosshummock: Model = (seed, P) => {
  const { detail, habit, H, way, ph, most } = start("mosshummock", seed, P, 0.2, 0.38),
    moss = colours("#182312", "#33461d", "#5c6f2a", "#8f9a45"),
    grey = colours("#2a322a", "#4d5a48", "#78846a", "#a2aa8c"),
    cs = habit === 4 ? grey : moss,
    m = new Mesh("solid"),
    s = strokes(H),
    many = [5, 7, 3, 6, 5, 4][habit],
    hs = Array.from({ length: many }, (_, i) => {
      const r = H * (i ? 1.5 + 1.3 * h1(i * 2.7 + ph) : 2.7);
      return { c: i ? flat(way + i * GOLD, H * (1.75 + 0.95 * Math.sqrt(i))) : ([0, 0, 0] as V3), r, up: H * (i ? 0.36 + 0.34 * h1(i * 1.3 + ph) : 0.8), t: i * 3.1 + ph };
    }),
    N = [5, 8, 12][detail],
    rings = [2, 2, 4][detail],
    rag = (t: number) => (a: number) => (1 + 0.14 * Math.sin(2 * a + t) + 0.08 * Math.sin(3 * a + 2 * t)) * [1.2, 1.11, 1][detail],
    // (what it has grown over shows through: it is lumps, not a dome)
    lift = (o: { up: number; t: number }) => (a: number, q: number) => o.up * (1 - q ** 1.7) * (1 + q * (0.3 * Math.sin(2 * a + 5 * q + o.t) + 0.2 * Math.sin(5 * a - 6 * q + 2 * o.t)));
  for (const o of hs) mound(m, o.c, o.r, N, rings, lift(o), (a, q, y) => ramp(cs, 0.24 + 0.5 * clamp(y / H) ** 0.8 + 0.1 * Math.sin(2 * a + 5 * q + o.t) + 0.08 * Math.sin(5 * a - 6 * q + 2 * o.t)), 0.4 * H, rag(o.t));
  // the nap: short soft strokes lying down the mound, light on dark and dark on light
  const n = most - m.tris - [0, 30, 252][detail],
    whole = hs.reduce((t, o) => t + o.r * o.r, 0);
  hs.forEach((o) => {
    const k = Math.floor((n * o.r * o.r) / whole),
      up = lift(o);
    for (let i = 0; i < k; i++) {
      const a = i * GOLD + o.t,
        q = 0.9 * Math.sqrt((i + 0.5) / k),
        r = o.r * q * rag(o.t)(a),
        p: V3 = [o.c[0] + Math.cos(a) * r, up(a, q), o.c[2] + Math.sin(a) * r];
      if (p[1] < 0.02) continue;
      const d = norm([Math.cos(a), -1.9 * (o.up / o.r) * q + 0.32, Math.sin(a)]),
        nn = norm([Math.cos(a) * q * 0.8, 1, Math.sin(a) * q * 0.8]),
        L = H * [0.6, 0.5, 0.36][detail] * (0.8 + 0.5 * h1(i * 2.9)),
        v = 0.24 + 0.5 * clamp(p[1] / H) ** 0.8 + 0.1 * Math.sin(2 * a + 5 * q + o.t) + [0.1, 0.16, 0.34][detail] * (h1(i * 4.3 + o.t) - 0.5),
        e = along(p, d, L);
      e[1] = Math.max(e[1], 0.005);
      s.dab(along(p, nn, [-0.12, -0.07, 0.01][detail] * H), along(e, nn, [-0.1, -0.06, 0][detail] * H), across(d, a), H * [0.5, 0.36, 0.17][detail], nn, ramp(cs, v), ramp(cs, v + 0.1));
    }
  });
  // what grows through it: sprigs of small dark leaves in the hollows, spore stalks on the crowns
  const sprigs = [0, 6, 24][detail];
  for (let i = 0; i < sprigs; i++) {
    const o = hs[(i * 2 + 1) % many],
      a = i * GOLD + 2,
      q = 0.55 + 0.4 * h1(i * 1.9 + ph),
      r = o.r * q,
      p: V3 = [o.c[0] + Math.cos(a) * r, Math.max(0, lift(o)(a, q)), o.c[2] + Math.sin(a) * r],
      d = norm(add(azel(a, 1.1), flat(way, 0.15))),
      L = H * (0.5 + 0.35 * h1(i * 2.7));
    s.dab(along(p, d, -0.05 * H), along(p, d, L), across(d, a), 0.05 * H, norm(add(d, UP)), hex("#2c2a1c"), hex("#4a4a2c"));
    for (let k = 0; k < [0, 4, 7][detail]; k++) {
      const t = 0.2 + 0.75 * (k / [1, 3, 6][detail]),
        e = norm(add(d, mul(azel(a + k * GOLD, 0.2), 1.1)));
      s.dab(along(p, d, L * t), along(along(p, d, L * t), e, 0.27 * H), across(e, a), 0.15 * H * [1, 1.3, 1][detail], norm(add(e, UP)), hex("#22331c"), mix(hex("#4d6a34"), hex("#7a4a34"), 0.5 * h1(i * 7.7)));
    }
  }
  if (detail === 2)
    for (let i = 0; i < 60; i++) {
      const o = hs[i % many],
        a = i * GOLD,
        q = 0.6 * Math.sqrt(h1(i * 3.3)),
        p: V3 = [o.c[0] + Math.cos(a) * o.r * q, lift(o)(a, q) * 0.97, o.c[2] + Math.sin(a) * o.r * q];
      s.dab(p, add(p, [0.05 * H * Math.cos(way), H * (0.18 + 0.12 * h1(i)), 0.05 * H * Math.sin(way)]), flat(a, 1), 0.02 * H, UP, hex("#5a3a22"), hex("#9a6234"));
    }
  return [m.done(), s.m.done()];
};

// ------------------------------------------------------------ the south

/** Poppies in a loose patch: thin stems, a bowl of red on each, nodding buds, thin grey-green leaves low down. */
const poppy: Model = (seed, P) => {
  const { detail, habit, R, H, way, ph, most } = start("poppy", seed, P, 0.42, 0.7),
    leaf = colours("#2a3624", "#4c6140", "#74865c", "#a0a87c"),
    own = hex(String(P.bloom ?? ["#96281c", "#9c321e", "#8e2622", "#9a2c1c", "#b0652c", "#8c2420"][habit])),
    s = strokes(H),
    wide = H * [1.7, 2.1, 1.4, 2.4, 1.9, 1.5][habit],
    n = Math.round([15, 20, 30][detail] * [1, 1.1, 0.8, 1.1, 1, 0.8][habit]),
    buds = [0, 5, 12][detail],
    left = Math.floor((most - n * [3, 5, 8][detail] - buds * 2) / [1, 1, 2][detail]);
  for (let i = 0; i < left; i++) {
    const [p, q, a] = place(i, left, wide, ph + 1),
      d = azel(a * 1.7, 0.85 + 0.5 * h1(i)),
      L = H * (0.55 - 0.16 * q) * (0.7 + 0.5 * h1(i * 1.7)),
      v = 0.26 * (h1(i * 2.3) - 0.5),
      nn = norm(add(d, UP));
    if (detail === 2) s.blade([p, along(p, d, L * 0.5), along(p, d, L * 0.95, UP, -0.2 * L)], across(d, a), H * 0.075, nn, [ramp(leaf, 0.08), ramp(leaf, 0.45 + v), ramp(leaf, 0.82 + v)]);
    else s.dab(p, along(p, d, L * 0.95), across(d, a), H * [0.64, 0.18][detail], nn, ramp(leaf, 0.12), ramp(leaf, 0.7 + v));
  }
  for (let i = 0; i < n + buds; i++) {
    const [p, q, a] = place(i, n + buds, wide * 0.9, ph),
      bud = i >= n,
      d = norm(add(azel(a, 1.36), flat(way, 0.12))),
      top = along(p, d, H * (0.96 - 0.2 * q) * (0.6 + 0.4 * h1(i * 3.7))),
      c = tone(own, 0.86 + 0.26 * h1(i * 9.1));
    s.dab(p, top, across(d, a), H * [0.04, 0.024, 0.014][detail], norm(add(d, UP)), leaf[1], leaf[2]);
    if (bud) {
      s.dab(top, add(top, add(flat(a, 0.03 * H), [0, -0.11 * H, 0])), flat(a + 1.57, 1), 0.06 * H, norm(add(flat(a, 1), UP)), leaf[2], mix(leaf[1], own, 0.3));
      continue;
    }
    const f = norm(add(add(d, mul(UP, 0.5)), [1.5 * (R() - 0.5), 0, 1.5 * (R() - 0.5)])),
      r = H * (0.15 + 0.035 * h1(i * 1.9));
    if (detail === 2) {
      petals(s, top, f, r * (1.05 - 0.2 * h1(i * 5.3)), 5, 0.55 + 0.6 * h1(i * 5.3), 1.2, tone(c, 0.45), c, i);
      s.dab(along(top, f, r * 0.34, across(f, i), r * 0.28), along(top, f, r * 0.3, across(f, i), -r * 0.34), f, r * 0.5, f, hex("#211a1b"), hex("#38241f"));
    } else petals(s, along(top, f, -0.02 * H), f, r * [1.5, 1.1][detail], [2, 4][detail], 0.5, [0.8, 1.15][detail], tone(c, 0.62), c, i);
  }
  return s.m.done();
};
/** Pampas grass: a great fountain of thin leaves, and tall over it silver plumes, streaming a little to leeward. */
const pampas: Model = (seed, P) => {
  const { detail, habit, H, way, ph, most } = start("pampas", seed, P, 2, 3.2),
    leaf = colours("#39442d", "#65734a", "#929b68", "#bab788"),
    straw = colours("#54472f", "#8c784f", "#b8a274", "#d2c296"),
    silk = (habit === 3 ? colours("#8a6f69", "#a98d84", "#c3aba0", "#d8c8bc") : colours("#9a8f7c", "#b9ae9a", "#cfc6b4", "#e0d9ca")) as V3[],
    s = strokes(H),
    plumes = Math.round([6, 13, 15][detail] * [1, 1.3, 0.7, 1, 0.6, 1.2][habit]),
    per = [3, 7, 38][detail],
    bits = [1, 2, 3][detail],
    n = Math.floor((most - plumes * (per + 1)) / cost(bits));
  spray(s, { n, len: 0.62 * H, w: H * [0.12, 0.044, 0.0125][detail], el: [1.5, 0.75], fall: 0.62, foot: 0.09 * H, way, blown: 0.1, cs: leaf, dry: [straw, 0.24], bits, ph });
  for (let i = 0; i < plumes; i++) {
    const a = i * GOLD + ph,
      u = Math.sqrt((i + 0.5) / plumes),
      d = norm(add(azel(a, lerp(1.52, 1.2, u)), flat(way, 0.07))),
      p = flat(a, 0.07 * H * u),
      top = H * (0.99 - 0.2 * h1(i * 3.7 + ph) * (i ? 1 : 0)) * (0.96 + 0.04 * Math.cos(u)),
      L = 0.3 * H * (0.85 + 0.3 * h1(i * 1.3)),
      on = (t: number): V3 => add(along(p, d, top - L + L * t), add(flat(way, 0.34 * L * t * t), [0, -0.12 * L * t * t, 0]));
    s.dab(p, on(0.3), across(d, a), H * [0.018, 0.011, 0.007][detail], norm(add(d, UP)), leaf[1], straw[2]);
    // full in its middle, thin at both ends: silk combed upward and to leeward
    for (let j = 0; j < per; j++) {
      const t = per < 4 ? j * 0.3 : (j + 0.5) / per,
        full = Math.sin(Math.PI * clamp(0.1 + 0.78 * t ** 0.8)) ** 1.1,
        b = j * GOLD + i,
        e = norm(add(add(d, mul(azel(b, 0.1), 0.26 * full)), flat(way, 0.12 + 0.3 * t))),
        l = L * [0.66, 0.46, 0.36][detail] * (0.8 + 0.3 * h1(j + i)),
        f = along(on(t * 0.86 - 0.03), azel(b, 0), 0.028 * L * full),
        v = 0.4 + 0.2 * h1(j * 2.7 + i) + 0.24 * (Math.cos(b - way + 2) * 0.5) + 0.14 * t;
      s.dab(f, along(f, e, l), across(e, b), L * [0.4, 0.2, 0.085][detail] * (0.4 + 0.6 * full), norm(add(mul(azel(b, 0.4), [0.3, 0.6, 1][detail]), mul(UP, 0.9))), ramp(silk, v - 0.1), ramp(silk, v + 0.16));
    }
  }
  return s.m.done();
};

// ------------------------------------------------------------ still water (y 0 is its surface)

/** One round leaf: `cup` how far its rim stands above its middle, `notch` whether it is slit to the stalk. */
export function pad(m: Mesh, c: V3, r: number, n: V3, turn: number, N: number, cup: number, notch: boolean, cs: V3[], v: number, wavy: number, wind: number, two: boolean) {
  const x = across(n, turn),
    z = norm(cross(n, x)),
    at = (a: number, q: number): V3 => along(c, x, Math.cos(a) * r * q, z, Math.sin(a) * r * q, n, r * (cup * q * q + wavy * q * q * Math.sin(3 * a + turn * 7))),
    put = (a: number, q: number, dv: number) => m.v(at(a, q), ramp(cs, v + dv), norm(add(n, add(mul(x, -Math.cos(a) * q * cup * 1.6), mul(z, -Math.sin(a) * q * cup * 1.6)))), wind, 1),
    gap = notch ? 0.16 : 0,
    hub = put(0, 0, 0.2),
    count = notch ? N + 1 : N,
    ring = (q: number, dv: number) => Array.from({ length: count }, (_, i) => put(turn + gap + (i / N) * (TAU - 2 * gap), q * (1 + 0.05 * (h1(i + turn) - 0.5)), dv + 0.13 * (i % 2 ? 1 : -1)));
  const rim = ring(1, 0),
    mid = two ? ring(0.55, 0.1) : null;
  for (let i = 0; i < N; i++) {
    const k = notch ? i + 1 : (i + 1) % N;
    if (mid) m.tri(hub, mid[k], mid[i]), m.quad(mid[i], mid[k], rim[k], rim[i]);
    else m.tri(hub, rim[k], rim[i]);
  }
}
/** A many-petalled bloom on the water or over it: outer petals laid open, inner ones standing. */
export function bloom(m: Mesh, c: V3, dir: V3, r: number, detail: number, own: V3, tip: V3, turn: number, wind: number) {
  const x = across(dir, turn),
    z = norm(cross(dir, x)),
    rows: [number, number, number][] = [[[4, 0.95, 0.5]], [[6, 1, 0.35], [4, 0.6, 0.8]], [[9, 1, 0.24], [8, 0.8, 0.62], [5, 0.5, 0.85]]][detail] as [number, number, number][];
  rows.forEach(([n, q, up], j) => {
    for (let i = 0; i < n; i++) {
      const a = turn + ((i + 0.5 * (j % 2)) / n) * TAU,
        o = along([0, 0, 0], x, Math.cos(a), z, Math.sin(a)),
        sd = along([0, 0, 0], x, -Math.sin(a), z, Math.cos(a)),
        k = 0.93 + 0.12 * h1(i * 3.3 + turn),
        nn = norm(add(mul(dir, 1 - up * 0.4), mul(o, -0.5 * up + 0.15))),
        foot = m.v(along(c, o, 0.1 * r), tone(own, 0.8), nn, wind, 0.7),
        w = (r * q * 2.5) / n,
        [l, g] = [1, -1].map((e) => m.v(along(c, o, r * q * 0.62, dir, r * q * up * 0.75, sd, e * w * 0.5), tone(mix(own, tip, 0.45), k), nn, wind, 1)),
        t = m.v(along(c, o, r * q, dir, r * q * up * 1.25), tone(tip, k), nn, wind, 1);
      m.tri(foot, l, g), m.tri(l, t, g);
    }
  });
  const e = m.v(along(c, dir, 0.36 * r), hex("#d9a63a"), dir, wind, 1);
  for (let i = 0; i < 3; i++) m.tri(e, m.v(along(c, x, Math.cos((i + 1) * 2.1) * 0.17 * r, z, Math.sin((i + 1) * 2.1) * 0.17 * r, dir, 0.16 * r), hex("#b07a22"), dir, wind, 1), m.v(along(c, x, Math.cos(i * 2.1) * 0.17 * r, z, Math.sin(i * 2.1) * 0.17 * r, dir, 0.16 * r), hex("#b07a22"), dir, wind, 1));
}
/** Pads that do not lie on each other: `n` of them, big ones first. */
export function floating(n: number, wide: number, size: (i: number) => number, ph: number) {
  const out: { c: V3; r: number }[] = [];
  for (let i = 0; out.length < n && i < n * 14; i++) {
    const r = size(out.length),
      a = i * GOLD + ph,
      c = flat(a, wide * Math.sqrt(h1(i * 1.37 + ph)) * (1 + 0.25 * Math.sin(2 * a + ph)));
    if (out.every((o) => Math.hypot(o.c[0] - c[0], o.c[2] - c[2]) > (o.r + r) * 0.93)) out.push({ c, r });
  }
  return out;
}
/** Water lilies: round slit pads lying together on the water, a rim turned up here and there, a few open flowers. */
const waterlily: Model = (seed, P) => {
  const { detail, habit, H, way, ph, most } = start("waterlily", seed, P, 0.13, 0.2),
    green = colours("#23341f", "#3d5a30", "#5f7c41", "#8a9c58"),
    red = colours("#3a2420", "#6a3f30", "#8d6440", "#a88a54"),
    m = new Mesh("solid"),
    wide = H * [8, 11, 6.5, 9.5, 12, 7.5][habit],
    n = Math.round([17, 18, 20][detail] * [1, 1.2, 0.75, 1, 1.25, 0.8][habit]),
    N = [6, 8, 12][detail],
    ps = floating(24 * 1.3, wide, (i) => H * lerp(1.95, 0.9, i / 32) * (0.85 + 0.3 * h1(i * 2.1 + ph)), ph).slice(0, n),
    [own, tip] = [["#d9c6c0", "#ece6d8"], ["#c98a9c", "#e6c4cc"], ["#d9c6c0", "#ece6d8"], ["#d4b04e", "#e8d68c"], ["#cfa4b0", "#ead4d6"], ["#d9c6c0", "#ece6d8"]][habit].map(hex),
    blooms = Math.min([2, 3, 5][detail], Math.max(1, Math.round([3, 5, 2, 4, 4, 2][habit])));
  ps.forEach((o, i) => {
    const tilt = i % 5 === 3 ? 0.13 : 0.02;
    pad(m, add(o.c, [0, 0.012 + 0.001 * i + tilt * o.r, 0]), o.r * [1.07, 1.02, 1][detail], norm(add(UP, flat(way + i, tilt))), i * 1.9, N, i % 4 === 1 ? 0.09 : 0.02, detail > 0, h1(i * 5.1 + ph) < 0.16 ? red : green, 0.5 + 0.34 * (h1(i * 2.3) - 0.5), detail ? 0.02 : 0, 0, detail === 2);
  });
  for (let i = 0; i < blooms && m.tris + [12, 24, 52][detail] < most; i++) {
    const o = ps[(i * 3 + 1) % ps.length],
      a = way + i * 2.2;
    bloom(m, add(o.c, add(flat(a, o.r * 1.02), [0, 0.1 * H, 0])), norm(add(UP, flat(a, 0.16))), H * (0.82 + 0.2 * h1(i + ph)), detail, own, tip, i * 1.3, 0);
  }
  return m.done();
};
/** Lotus: broad round leaves held over the water on tall stalks, dished and tilted every way, with pink cups and flat seed heads among them. */
const lotus: Model = (seed, P) => {
  const { detail, habit, H, way, ph, most } = start("lotus", seed, P, 0.9, 1.5),
    green = colours("#26382a", "#456447", "#6d8a63", "#9aae84"),
    m = new Mesh("foliage"),
    s = strokes(H),
    wide = H * [1.15, 1.5, 0.95, 1.7, 1.3, 1.05][habit],
    n = Math.round([16, 17, 19][detail] * [1, 1.15, 0.8, 1.1, 1, 0.9][habit]),
    N = [5, 7, 11][detail],
    [own, tip] = (habit === 3 ? ["#d8ccb8", "#ece4d4"] : ["#d3b0b0", "#b85c7c"]).map(hex);
  for (let i = 0; i < n; i++) {
    const [p, q, a] = place(i, n, wide, ph),
      // the young ones lie on the water at the edge
      lies = i > n * 0.78,
      y = lies ? 0.012 : H * (0.8 - 0.42 * q) * (0.66 + 0.34 * h1(i * 3.7 + ph)),
      r = H * (lies ? 0.17 : [0.29, 0.27, 0.25][detail]) * (0.82 + 0.36 * h1(i * 1.3)),
      nn = lies ? UP : norm(add(UP, flat(a + 1.2 * (h1(i) - 0.5), 0.2 + 0.35 * q))),
      c: V3 = add(p, add(flat(way, 0.05 * y), [0, y, 0]));
    if (!lies) s.dab(p, c, flat(a + 1.57, 1), H * [0.035, 0.022, 0.015][detail], azel(a, 0.4), green[1], green[2]);
    pad(m, c, r, nn, i * 1.9, N, lies ? 0.03 : 0.26, false, green, 0.44 + 0.4 * (h1(i * 2.3 + ph) - 0.5), lies ? 0 : 0.07, lies ? 0 : 0.5 * clamp(y / H), detail === 2 && !lies);
  }
  const blooms = [3, 4, 6][detail];
  for (let i = 0; i < blooms; i++) {
    const a = way + i * GOLD + 0.8,
      p = flat(a, wide * (0.2 + 0.55 * h1(i * 2.9 + ph))),
      top = add(p, add(flat(way, 0.05 * H), [0, H * (0.93 - 0.2 * h1(i * 1.1)) * (i ? 1 : 1.02), 0])),
      f = norm(add(UP, flat(a, 0.22)));
    s.dab(p, along(top, UP, 0.02 * H), flat(a + 1.57, 1), H * [0.03, 0.02, 0.013][detail], azel(a, 0.4), green[1], green[2]);
    if (i % 3 === 2) {
      // a seed head: a cone standing on its point
      for (let k = 0; k < 3; k++) {
        const o = [k, k + 1].map((e) => flat((e / 3) * TAU + a, 0.055 * H));
        const [b, u, w] = [m.v(along(top, UP, -0.05 * H), hex("#5d6238"), flat(a, 1), 0.5, 0.8), m.v(add(top, add(o[0], [0, 0.03 * H, 0])), hex("#8b8a50"), norm(add(o[0], [0, 0.02, 0])), 0.5, 1), m.v(add(top, add(o[1], [0, 0.03 * H, 0])), hex("#8b8a50"), norm(add(o[1], [0, 0.02, 0])), 0.5, 1)];
        m.tri(b, u, w), m.tri(m.v(along(top, UP, 0.035 * H), hex("#6f6c3c"), UP, 0.5, 1), w, u);
      }
      continue;
    }
    if (m.tris + s.m.tris + [12, 24, 52][detail] > most) break;
    bloom(m, top, f, H * 0.15 * (0.9 + 0.25 * h1(i)), detail, own, tip, i * 1.3, 0.55);
  }
  return [m.done(), s.m.done()];
};

/** Thrift, on the turf over the sea: tight cushions of thin leaves, and pink heads on short bare stalks, close together. */
const thrift: Model = (seed, P) => {
  const { detail, habit, H, way, ph, most } = start("thrift", seed, P, 0.16, 0.26),
    leaf = colours("#46562f", "#677a40", "#8f9c58"),
    pink = habit === 3 ? colours("#b98a9a", "#dcb8c2", "#f0dfe2") : colours("#a84a78", "#d77fa4", "#efb3c8"),
    m = new Mesh("solid"),
    s = strokes(H),
    many = [3, 5, 2, 4, 6, 3][habit],
    hs = Array.from({ length: many }, (_, i) => {
      const r = H * (i ? 0.9 + 0.9 * h1(i * 2.7 + ph) : 1.8);
      return { c: i ? flat(way + i * GOLD, H * (1.4 + 0.8 * Math.sqrt(i))) : ([0, 0, 0] as V3), r, up: H * (0.26 + 0.14 * h1(i * 1.3 + ph)), t: i * 3.1 + ph };
    }),
    whole = hs.reduce((t, o) => t + o.r * o.r, 0);
  // (light at its rim, where it runs out into the turf, and uneven: a dark round rim makes a ball of it)
  for (const o of hs) mound(m, o.c, o.r, [6, 9, 13][detail], [1, 2, 3][detail], (a, q) => o.up * (1 - q ** 1.5) * (1 + 0.14 * Math.sin(2 * a + o.t) + 0.1 * Math.sin(5 * a + 7 * q + o.t)), (a, q) => ramp(leaf, 0.42 + 0.42 * q + 0.14 * Math.sin(3 * a + o.t) * Math.sin(5 * q + a)), 0.04, (a) => (1 + 0.12 * Math.sin(2 * a + o.t) + 0.1 * Math.sin(5 * a + o.t * 1.7)) * [1.12, 1.05, 1][detail]);
  const per = [1, 2, 6][detail],
    heads = Math.floor(((most - m.tris) * [0.9, 0.7, 0.72][detail]) / per),
    blades = detail ? most - m.tris - heads * per - 8 : 0;
  hs.forEach((o) => {
    const part = (o.r * o.r) / whole,
      on = (i: number, k: number, out: number): [V3, V3, number] => {
        const a = i * GOLD + o.t,
          q = out * Math.sqrt((i + 0.5) / k);
        return [[o.c[0] + Math.cos(a) * o.r * q, o.up * (1 - q ** 1.5) * 0.95, o.c[2] + Math.sin(a) * o.r * q], norm([Math.cos(a) * q * 0.55, 1, Math.sin(a) * q * 0.55]), a];
      };
    for (let i = 0; i < Math.floor(blades * part); i++) {
      const [p, n, a] = on(i, Math.floor(blades * part), 1);
      s.dab(p, along(p, norm(add(n, flat(a + i, 0.5))), H * 0.26), flat(a + 1.57, 1), H * [0.1, 0.12, 0.045][detail], n, leaf[0], leaf[2]);
    }
    const k = Math.floor(heads * part);
    for (let i = 0; i < k; i++) {
      const [p, n, a] = on(i, k, 0.94),
        L = H * (0.42 + 0.34 * h1(i * 3.1 + o.t)),
        d = norm(add(n, flat(way, 0.16))),
        c = along(p, d, L),
        r = H * [0.265, 0.155, 0.135][detail] * (0.85 + 0.3 * h1(i * 5.7)),
        v = 0.3 * (h1(i * 2.9) - 0.5);
      // a round head: from afar a stroke of pink, near by a little dome on its stalk
      if (!detail) { s.dab(along(c, d, -r), along(c, d, 0.6 * r), flat(a, 1), 2.4 * r, n, ramp(pink, 0.22 + v), ramp(pink, 0.62 + v)); continue; }
      if (detail === 1) { for (const e of [0, 1.57]) s.dab(along(c, d, -0.5 * r), along(c, d, 1.2 * r), flat(a + e, 1), 2.2 * r, n, ramp(pink, 0.24 + v), ramp(pink, 0.7 + v)); continue; }
      s.dab(p, along(c, d, -0.2 * r), flat(a, 1), H * 0.03, n, leaf[1], ramp(pink, 0.1));
      for (let j = 0; j < 5; j++) { const b = a + (j / 5) * TAU, o2 = flat(b, 1); /* (a round head: broad at the rim, together at its top) */ s.dab(along(c, o2, 0.84 * r, d, -0.12 * r), along(c, o2, -0.02 * r, d, 0.42 * r), flat(b + 1.57, 1), 1.3 * r, norm(add(d, mul(o2, 0.45))), ramp(pink, 0.34 + v + 0.1 * (j % 2)), ramp(pink, 0.85 + v)); }
    }
  });
  return [m.done(), s.m.done()];
};

export const COVER: Record<string, Model> = { thrift, spinifex, tussock, cottongrass, bluebell, bracken, poppy, mosshummock, waterlily, lotus, pampas };
