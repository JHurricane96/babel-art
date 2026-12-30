// Dry countries, made to be painted: what stands on desert and savanna and nowhere else, so that one knows the country at a glance.
//
// `DRY.saguaro(seed, { detail, h })`: detail 2 near, 1 middle, 0 far; seeds 0 to 5 are six habits; `h` its height (m).
// The rocks take `tint`, the colour of the rock they stand on, and band it.
import { Mesh, UP, add, along, clamp, cross, hex, lerp, mix, mul, norm, rng, smooth, sub, tone, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import { across, bandsOf, bedded, chunk, colours, curve, dab, detailOf, domed, facet, fewer, h1, habitOf, mottle, panel, pleated, r_, tall, type Bed, type Rand, type Stem } from "./painted-kit";
import type { Model } from "./types";

/** Triangles, far, middle and near. */
const BUDGET: Record<string, number[]> = {
  saguaro: [190, 900, 6500],
  organpipe: [230, 1150, 7200],
  candelabra: [300, 1100, 6900],
  pricklypear: [130, 560, 2800],
  barrel: [100, 460, 2400],
  // (few of these, and big: they are looked at from farther off than a tree is)
  hoodoo: [480, 2200, 12000],
  arch: [500, 2300, 14000],
  termite: [130, 520, 3000],
};
export const dryBudget = (name: string) => BUDGET[name];

// ------------------------------------------------------------ cacti

const SKIN = colours("#1f2b26", "#41544a", "#66775f", "#8b9676"),
  CORK = colours("#4a4338", "#7b705e"),
  SPINE = hex("#b7ad8f");

/** One fluted column from `ps[0]` to its rounded end: thin where it joins (`neck`), `r` thick. */
function pipe(m: Mesh, detail: number, ps: V3[], r: number, o: { ribs: number; neck?: number; cork?: number; seed: number; cs?: V3[]; slim?: number; rows?: number; waist?: number; mid?: number }) {
  const L = ps.slice(1).reduce((s, p, i) => s + Math.hypot(...sub(p, ps[i])), 0),
    end = clamp((1.15 * r) / L, 0.02, 0.4),
    cs = o.cs ?? SKIN,
    shape = domed(o.rows ?? [2, 5, 13][detail], [1, 2, 4][detail], end, (s) => r * [1.2, 1.05, 1][detail] * lerp(o.neck ?? 1, 1, smooth(0, 0.3, s)) * (1 + (o.waist ?? 0.1) * Math.sin(Math.PI * clamp(s * 1.2)) - (o.slim ?? 0) * s + (detail === 2 ? 0.035 * Math.sin(s * 23 + o.seed) : 0))),
    ribs = [0, o.mid ?? 6, o.ribs][detail],
    S: Stem = {
      at: (s) => curve(ps, s),
      ...shape,
      ribs,
      plain: detail ? undefined : 4,
      deep: detail === 2 ? 0.17 : 0.13,
      turn: 0.25,
      cs,
      mark(c, s, k, crest, p) {
        // corky and brown at an old foot; paler, newer growth at the tip; here and there an old scar
        const old = (o.cork ?? 0) * (1 - smooth(0.02, 0.2, s + 0.08 * (h1(k * 3 + o.seed) - 0.5))),
          scar = detail === 2 && h1(Math.floor(s * 14) * 7.7 + Math.floor(k / 3) * 3.1 + o.seed) < 0.035 ? 0.7 : 0,
          col = mix(mix(c, ramp(CORK, crest), Math.max(old, scar)), cs[3], 0.28 * smooth(0.86, 1, s) * (0.4 + crest));
        // spines along the crests: from any way off, a bloom of grey on them
        return tone(mix(col, SPINE, crest === 1 ? 0.2 + 0.16 * h1(s * 91 + k) : crest ? 0.3 : 0.05), 0.95 + 0.1 * Math.sin(p[1] * 2.1 + o.seed));
      },
    };
  pleated(m, S);
  if (detail < 2) return;
  // the spines that stand out of the outline, thickest at the growing tip
  const n = Math.round(16 * L ** 0.5 * o.ribs ** 0.5);
  for (let i = 0; i < n; i++) {
    const s = clamp(1 - ((i + 0.5) / n) ** 1.5, 0.12, 0.985),
      c = S.at(s),
      a = i * 2.39996,
      q = azel(a, 0.35 * smooth(0.9, 1, s)),
      p = along(c, q, S.r(s) * 0.97);
    dab(m, p, along(p, norm(add(q, mul(UP, 0.5 * (h1(i) - 0.35)))), r * (0.3 + 0.25 * h1(i * 3))), UP, r * 0.09, q, tone(SPINE, 0.8), tone(SPINE, 1.12));
  }
}

/** The tree cactus: one fluted column, a few arms that leave it level and turn up, each to a height of its own. */
const saguaro: Model = (seed, P) => {
  const detail = detailOf(P),
    habit = habitOf(seed),
    R = rng(Math.floor(seed) * 6113 + 7),
    H = tall(P, R, ...([[5.5, 7], [3, 4], [7, 9], [5, 6.5], [5.5, 7], [6.5, 8]][habit] as [number, number])),
    r = (0.052 * H + 0.035) * [1, 1.2, 1.02, 0.95, 1, 1.05][habit],
    way = R() * TAU,
    lean = mul(azel(way, 0), H * [0.02, 0.03, 0.01, 0.1, 0.03, 0.02][habit]),
    m = new Mesh("solid"),
    axis: V3[] = [[0, -0.3, 0], along([0, H * 0.32, 0], lean, 0.1), along([0, H * 0.68, 0], lean, 0.55), along([0, H, 0], lean, 1)];
  pipe(m, detail, axis, r, { ribs: 17, neck: 0.8, cork: 0.9, seed: seed * 3.1, waist: 0.16, slim: 0.08 });
  // arms: [how high it leaves, how far round, how far out, how high its end is], shares of the height
  const arms = [
    [[0.42, 0, 0.15, 0.83], [0.5, 2.8, 0.13, 0.7]],
    [],
    [[0.36, 0, 0.17, 0.82], [0.42, 1.3, 0.14, 0.93], [0.4, 2.7, 0.18, 0.75], [0.5, 3.9, 0.13, 0.87], [0.46, 5.1, 0.16, 0.66], [0.57, 0.7, 0.1, 0.78]],
    [[0.47, 2.4, 0.13, 0.8]],
    // bitten by frost: they hang, and their ends have turned up again
    [[0.52, 0.2, 0.17, 0.62], [0.44, 2.6, 0.17, 0.72], [0.58, 4.2, 0.15, 0.6]],
    [[0.38, 0.4, 0.15, 0.62], [0.52, 3.3, 0.14, 0.9], [0.46, 1.9, 0.12, 0.6]],
  ][habit];
  arms.forEach(([y, a0, out, top], i) => {
    const a = way + 1.1 + a0 + r_(R, -0.25, 0.25),
      q = azel(a, 0),
      b = curve(axis, (y * H + 0.3) / (H + 0.3)),
      d = out * H * r_(R, 0.9, 1.1) + r,
      hang = habit === 4 && i !== 1,
      to = top * H * r_(R, 0.96, 1.03),
      bend = r_(R, -0.12, 0.12) * d,
      sideways = azel(a + 1.57, 0),
      ps: V3[] = hang
        ? [along(b, q, r * 0.4), along(b, q, d * 0.6, UP, -0.02 * H), along(b, q, d * 1.0, UP, -0.1 * H), along(b, q, d * 1.4, UP, -0.1 * H), along([b[0], lerp(b[1] - 0.1 * H, to, 0.6), b[2]], q, d * 1.62, sideways, bend), along([b[0], to, b[2]], q, d * 1.62, sideways, bend * 1.4)]
        : [along(b, q, r * 0.4), along(b, q, d * 0.72, UP, 0.004 * H), along(b, q, d * 1.02, UP, 0.075 * H), along([b[0], lerp(b[1], to, 0.62), b[2]], q, d * 1.04, sideways, bend), along([b[0], to, b[2]], q, d * 0.98, sideways, bend * 1.3)];
    pipe(m, detail, ps, r * r_(R, 0.64, 0.8), { ribs: 11, mid: 4, neck: 0.62, seed: seed * 5 + i, rows: [3, 5, 11][detail], waist: 0.06 });
  });
  if (detail === 2 && habit % 2 === 0)
    // flowers and fruit about the crown
    for (let i = 0; i < 9; i++) {
      const c = along(curve(axis, 0.992), azel(i * 2.4, 0), r * (0.35 + 0.35 * h1(i)));
      dab(m, c, along(c, azel(i * 2.4, 0.9), r * 0.5), azel(i * 2.4 + 1.57, 0), r * 0.42, UP, hex("#5c5a3c"), habit === 2 ? hex("#8c3a34") : hex("#d8cfb4"));
    }
  return m.done();
};

/** Organ pipe: many columns from one foot, out and then up, the outer ones shorter. */
const organpipe: Model = (seed, P) => {
  const detail = detailOf(P),
    habit = habitOf(seed),
    R = rng(Math.floor(seed) * 4391 + 13),
    H = tall(P, R, 2.6, 4.6),
    n = [13, 9, 17, 11, 7, 15][habit],
    wide = H * [0.34, 0.26, 0.42, 0.36, 0.24, 0.3][habit],
    r = 0.028 * H + 0.03,
    way = R() * TAU,
    m = new Mesh("solid"),
    green = colours("#212c22", "#46573f", "#6c7a56", "#929a6e"),
    shown = [Math.min(n, 11), n, n][detail];
  for (let i = 0; i < shown; i++) {
    const a = way + i * 2.39996 + r_(R, -0.25, 0.25),
      q = azel(a, 0),
      u = Math.sqrt((i + 0.2) / n),
      d = wide * u * r_(R, 0.85, 1.12),
      top = H * (i === 0 ? 1 : lerp(0.97, 0.55, u ** 1.6) * r_(R, 0.86, 1.05)),
      ps: V3[] = [along([0, -0.25, 0], q, r * 1.6 * u), along([0, 0.05 * H, 0], q, d * 0.45 + r * u), along([0, 0.2 * H, 0], q, d * 0.92), along([0, lerp(0.2 * H, top, 0.55), 0], q, d * 1.04), along([0, top, 0], q, d * 1.08)];
    pipe(m, detail, ps, r * r_(R, 0.88, 1.12) * (detail ? 1 : n / shown) ** 0.5, { ribs: 8, mid: 3, neck: 0.72, cork: 0.6, seed: seed * 7 + i, cs: green, rows: [2, 4, 7][detail], waist: 0.04 });
  }
  return m.done();
};

/** The candelabra tree of the savanna: a short thick bole, and a crown of ribbed arms, all rising to one rounded top. */
const candelabra: Model = (seed, P) => {
  const detail = detailOf(P),
    habit = habitOf(seed),
    R = rng(Math.floor(seed) * 3541 + 29),
    H = tall(P, R, 4.5, 8),
    n = [18, 13, 22, 15, 10, 20][habit],
    wide = H * [0.4, 0.32, 0.46, 0.38, 0.28, 0.44][habit],
    fork = H * [0.3, 0.38, 0.24, 0.42, 0.34, 0.2][habit],
    r = 0.022 * H + 0.03,
    way = R() * TAU,
    m = new Mesh("solid"),
    green = colours("#1e2a20", "#3d5139", "#5f7350", "#83916a"),
    grey = colours("#38342c", "#5d574b", "#7f786a", "#9a9384"),
    bole = r * [3, 2.6, 3.3, 2.8, 2.6, 3.2][habit],
    foot = mul(azel(way, 0), H * r_(R, 0, 0.04)),
    top: V3 = along([0, fork, 0], foot, 1);
  pipe(m, detail, [[0, -0.35, 0], along([0, fork * 0.5, 0], foot, 0.3), along(top, UP, bole * 0.8)], bole, { ribs: 6, cork: 0.3, seed: seed * 3, cs: grey, rows: [1, 3, 6][detail], waist: -0.12, slim: 0.12 });
  // (far off, the outer ones, which are its outline, and every third of the others)
  const drawn = Array.from({ length: n }, (_, i) => detail > 0 || i > n - 10 || i % 3 === 0);
  for (let i = 0; i < n; i++) {
    const u = Math.sqrt((i + 0.35) / n),
      a = way + i * 2.39996 + r_(R, -0.2, 0.2),
      q = azel(a, 0),
      d = wide * u * r_(R, 0.88, 1.1),
      // a dome: the outer arms end lower
      y = lerp(H, H * 0.7, u ** 2.2) * r_(R, 0.93, 1),
      from = along(top, UP, -fork * 0.22 * u * r_(R, 0.2, 1)),
      ps: V3[] = [along(from, q, bole * 0.3), along(from, q, d * 0.55, UP, (y - from[1]) * 0.12), along([foot[0], lerp(from[1], y, 0.45), foot[2]], q, d * 0.94), along([foot[0], y, foot[2]], q, d)];
    const rr = r * r_(R, 0.86, 1.1);
    if (drawn[i]) pipe(m, detail, ps, rr * (detail ? 1 : 1.15), { ribs: 5, mid: 2, neck: 0.7, seed: seed * 7 + i, cs: green, rows: [2, 3, 7][detail], waist: 0.05 });
  }
  return m.done();
};

/** Prickly pear: a sprawl of thick pads, each grown from the rim of another, red fruit along the newest. */
const pricklypear: Model = (seed, P) => {
  const detail = detailOf(P),
    habit = habitOf(seed),
    R = rng(Math.floor(seed) * 2917 + 41),
    H = tall(P, R, 0.8, 1.7),
    m = new Mesh("solid"),
    way = R() * TAU,
    green = colours("#2b3a30", "#536650", "#75866a", "#9aa584"),
    fruit = hex(["#8e2f45", "#a2473a", "#8e2f45", "#7c2c52", "#a5663a", "#8e2f45"][habit]);
  type Pad = { b: V3; d: V3; n: V3; L: number; w: number; age: number; t: number; last: boolean };
  const pads: Pad[] = [],
    most = [26, 20, 30, 24, 16, 28][habit],
    first = [5, 3, 7, 4, 2, 6][habit],
    open = [0.55, 0.3, 0.9, 0.6, 0.15, 0.75][habit];
  let front: Pad[] = Array.from({ length: first }, (_, i) => {
    const a = way + (i / first) * TAU + r_(R, -0.4, 0.4),
      d = azel(a, lerp(1.35, 0.55, open * r_(R, 0.6, 1.1)));
    return { b: add(mul(azel(a, 0), 0.12 * first * 0.35), [0, -0.12, 0]), d, n: norm(cross(d, azel(a + 1.57 + r_(R, -0.9, 0.9), 0))), L: r_(R, 0.9, 1.15), w: r_(R, 0.36, 0.44), age: 0, t: R(), last: true };
  });
  pads.push(...front);
  for (let age = 1; age < 5 && pads.length < most; age++) {
    const next: Pad[] = [];
    for (const p of front) {
      const k = 1 + (R() < 0.72 ? 1 : 0) + (R() < 0.2 ? 1 : 0),
        side = norm(cross(p.d, p.n));
      for (let i = 0; i < k && pads.length + next.length < most; i++) {
        const e = (k === 1 ? r_(R, -0.4, 0.4) : lerp(-0.85, 0.85, i / (k - 1)) + r_(R, -0.2, 0.2)) * 1.05,
          // from its rim, going the way the rim looks there, and up to the light
          b = along(along(p.b, p.d, p.L * (0.5 + 0.46 * Math.cos(e))), side, p.w * 0.96 * Math.sin(e)),
          d = norm(along([0, 0, 0], p.d, Math.cos(e * 0.9), side, Math.sin(e * 0.9), UP, 0.32)),
          turn = r_(R, -1.1, 1.1),
          nn = norm(cross(d, norm(cross(p.n, d)))),
          n = norm(add(mul(nn, Math.cos(turn)), mul(norm(cross(d, nn)), Math.sin(turn))));
        next.push({ b, d, n, L: p.L * r_(R, 0.76, 0.95), w: p.w * r_(R, 0.78, 0.95), age, t: R(), last: true });
      }
      if (k) p.last = false;
    }
    pads.push(...next), (front = next);
  }
  // as tall as it is asked to be
  const top = Math.max(...pads.map((p) => p.b[1] + Math.max(0, p.d[1]) * p.L)),
    k = (H / top) * 0.985;
  for (const [i, p] of pads.entries()) {
    const side = norm(cross(p.d, p.n)),
      N = [4, 8, 11][detail],
      L = p.L * k * [1.12, 1.03, 1][detail],
      w = p.w * k * [1.22, 1.06, 1][detail],
      b = mul(p.b, k),
      thick = w * 0.2,
      /** `q` out from the middle of its face, `a` round it; narrow at its foot. */
      on = (a: number, q: number, z: number): V3 => {
        const y = 0.5 - 0.5 * Math.cos(a) * q;
        return along(along(b, p.d, L * y), side, Math.sin(a) * q * w * (0.72 + 0.36 * y), p.n, z);
      },
      own = tone(ramp(green, 0.5 + 0.28 * (p.t - 0.5) + 0.07 * p.age), 0.94 + 0.12 * p.t),
      A = Array.from({ length: N }, (_, j) => ((j + 0.5 * (N % 2)) / N) * TAU);
    for (const f of [1, -1]) {
      const nn = mul(p.n, f),
        put = (a: number, q: number, z: number, t: number) => {
          const g = on(a, q, z * f);
          return m.v(g, tone(mix(own, green[3], 0.5 * t * (0.4 + 0.6 * clamp(-Math.cos(a)))), 0.82 + 0.18 * smooth(-0.05 * H, 0.35 * H, g[1])), norm(add(nn, mul(norm(sub(on(a, 1, 0), on(a, 0.2, 0))), 0.75 * q))), 0, 0.6 + 0.4 * clamp(g[1] / H));
        },
        rim = A.map((a) => put(a, 1, thick * (detail === 2 ? 0.25 : detail ? 0 : 0.3), 1));
      if (!detail) {
        m.quad(rim[0], rim[1], rim[2], rim[3]);
        continue;
      }
      const mid = put(Math.PI / 2, 0.01, thick, 0.25);
      if (detail === 1) A.forEach((_, j) => m.tri(mid, rim[j], rim[(j + 1) % N]));
      else {
        const ring = A.map((a) => put(a, 0.62, thick * 0.92, 0.3));
        A.forEach((_, j) => {
          const e = (j + 1) % N;
          m.tri(mid, ring[j], ring[e]), m.quad(ring[j], rim[j], rim[e], ring[e]);
        });
        // tufts of spines, in slanting rows
        for (let j = 0; j < 9; j++) {
          const a = j * 2.39996 + p.t * 6,
            q = 0.86 * Math.sqrt((j + 0.6) / 9),
            g = on(a, q, thick * (1 - 0.5 * q * q) * f);
          dab(m, g, along(g, nn, w * 0.16, UP, w * 0.1 * (h1(i + j) - 0.3)), side, w * 0.085, nn, hex("#c4b78c"), hex("#ddd2ac"));
        }
      }
    }
    if (detail && p.last && p.age > 0 && h1(i * 3.3 + seed) < [0.8, 0.5, 0.7, 0.9, 0.6, 0.4][habit]) {
      const F = 2 + Math.floor(3 * h1(i * 5.1));
      for (let j = 0; j < F; j++) {
        const e = lerp(-0.75, 0.75, (j + 0.5) / F),
          c = on(Math.PI - e, 0.97, 0),
          o = norm(sub(c, along(b, p.d, L * 0.5))),
          rr = w * 0.13,
          Q = detail === 2 ? 5 : 3,
          c0 = tone(fruit, 0.7 + 0.5 * h1(i + j)),
          ring = Array.from({ length: Q }, (_, z) => {
            const d = along([0, 0, 0], side, Math.cos((z / Q) * TAU), p.n, Math.sin((z / Q) * TAU));
            return m.v(along(c, o, rr * 1.5, d, rr), c0, d, 0, 1);
          }),
          tip = m.v(along(c, o, rr * 2.5), tone(c0, 1.25), o, 0, 1),
          root = m.v(c, tone(c0, 0.7), o, 0, 0.7);
        for (let z = 0; z < Q; z++) m.tri(ring[z], ring[(z + 1) % Q], tip), detail === 2 && m.tri(ring[z], ring[(z + 1) % Q], root);
      }
    }
  }
  return m.done();
};

/** Barrel cactus: stout, deeply fluted, leaning to the sun, hooked spines red and straw, a ring of flowers in its crown. Alone or a family. */
const barrel: Model = (seed, P) => {
  const detail = detailOf(P),
    habit = habitOf(seed),
    R = rng(Math.floor(seed) * 2239 + 17),
    H = tall(P, R, 0.5, 1.2),
    many = [1, 3, 1, 2, 5, 1][habit],
    fat = [0.4, 0.46, 0.3, 0.42, 0.52, 0.34][habit],
    way = R() * TAU,
    green = colours("#26332a", "#48584a", "#66745a", "#858d6c"),
    spine = colours(...(habit % 3 === 1 ? ["#a08a50", "#d2bd7c"] : ["#7c4436", "#c49a78"])),
    bloom = hex(["#c98a2c", "#b8542e", "#c9a03a", "#c98a2c", "#b04a52", "#c9a03a"][habit]),
    m = new Mesh("solid");
  for (let i = 0; i < many; i++) {
    const h = H * (i ? r_(R, 0.42, 0.75) : 1),
      r = h * fat * (i ? 1.1 : 1),
      a = way + i * 2.2,
      c = i ? mul(azel(a, 0), H * fat * (1.25 + 0.5 * (i > 2 ? 0.7 : 0)) + r * 0.55) : ([0, 0, 0] as V3),
      lean = mul(azel(way, 0), h * r_(R, 0.05, 0.22)),
      ps: V3[] = [add(c, [0, -0.12 * h, 0]), add(c, along([0, h * 0.5, 0], lean, 0.35)), add(c, along([0, h, 0], lean, 1))],
      tiers = [4, many > 2 ? 5 : 6, many > 2 ? 8 : 11][detail],
      rows = Array.from({ length: tiers }, (_, j) => j / (tiers - 1)).map((x) => 0.5 - 0.5 * Math.cos(Math.PI * (0.12 + 0.88 * x))),
      prof = (s: number) => r * [many > 1 ? 1.14 : 1.08, 1.03, 1][detail] * Math.max(0, 1 - Math.abs(2 * s - 0.95) ** 2.6) ** 0.5 * (s > 0.985 ? 0 : 1),
      ribs = [0, many > 2 ? 5 : 7, many > 2 ? 11 : 17][detail],
      at = (s: number) => curve(ps, s);
    rows[rows.length - 1] = 1;
    pleated(m, { at, r: prof, rows, ribs, plain: detail ? undefined : many > 1 ? 4 : 6, deep: 0.2, turn: 0.7, cs: green, mark: (q, s, k, crest) => tone(mix(q, spine[1], crest === 1 ? 0.34 : detail ? 0.04 : 0.2), 0.86 + 0.14 * smooth(0, 0.35, s)) });
    if (!detail) continue;
    const n = [0, 34, 250][detail] / (many > 2 ? 2.2 : many > 1 ? 1.6 : 1);
    for (let j = 0; j < n; j++) {
      const s = lerp(0.16, 0.95, (j + 0.5) / n),
        k = Math.floor(h1(j * 1.37 + i) * ribs) * 2,
        az = ((k + 0.12 * Math.sin(k * 3.7)) / (ribs * 2)) * TAU + 0.7 * s,
        // (the same frame as the pleats': its first way across is level, off the axis)
        t = norm(sub(at(Math.min(1, s + 0.02)), at(Math.max(0, s - 0.02)))),
        nx = norm(cross(t, Math.abs(t[1]) < 0.9 ? UP : [1, 0, 0])),
        d = along([0, 0, 0], nx, Math.cos(az), cross(t, nx), Math.sin(az)),
        p = along(at(s), d, prof(s) * 0.98),
        e = along(p, d, r * 0.24, UP, r * (0.3 * (h1(j * 3) - 0.3)), across(d, az), r * 0.24 * (h1(j * 5) - 0.5));
      dab(m, p, e, UP, r * (detail === 2 ? 0.05 : 0.07), d, spine[0], tone(spine[1], 0.85 + 0.3 * h1(j)));
    }
    for (let j = 0; j < (detail === 2 ? 14 : 6); j++) {
      const az = j * 2.39996,
        p = along(at(0.965), azel(az, 0), r * 0.26);
      dab(m, p, along(p, azel(az, 0.95), r * 0.3), azel(az + 1.57, 0), r * (detail === 2 ? 0.2 : 0.34), norm(add(azel(az, 0), UP)), tone(bloom, 0.62), bloom);
    }
  }
  return m.done();
};

// ------------------------------------------------------------ rock the weather has carved

/** The colour of a place on worn rock: its bed's own there, and whether it looks up (1), down (-1) or out. */
export type Skin = (p: V3, own: V3, up: number) => V3;
/** A tower of beds about an axis: what is hard stands out, what is soft is worn back, and it is split upright in a few places. */
export function tower(m: Mesh, detail: number, R: Rand, beds: Bed[], o: { axis: (y: number) => V3; r: (y: number) => number; seed: number; sides: number; ledge?: number; ragged?: number; splits?: number; foot?: number; skin?: Skin }) {
  const N = o.sides,
    ph = o.seed * 1.7,
    y0 = beds[0].a,
    y1 = beds[beds.length - 1].b,
    // its plan is a block's, with corners, not a circle's; and it is not the same all the way up
    sec = (a: number, u: number) => 1 + 0.15 * Math.sin(2 * a + ph) + 0.1 * Math.sin(3 * a + ph * 2.1 + 1.6 * u) + 0.07 * Math.sin(5 * a + ph * 3.3 - 2 * u) + 0.08 * Math.sin(2 * a + 6 * u + ph * 1.3),
    A = Array.from({ length: N }, (_, k) => ((k + (N > 6 ? 0.55 * (h1(k * 3.1 + ph) - 0.5) : 0)) / N) * TAU),
    rag = (o.ragged ?? 0.045) * (detail === 2 ? 1 : detail ? 0.6 : 0),
    split = Array.from({ length: detail === 2 ? (o.splits ?? 3) : 0 }, () => ({ k: Math.floor(R() * N), from: R() * 0.5, to: 0.5 + R() * 0.6 })),
    ring = (y: number, b: Bed, i: number, wide = 1) =>
      A.map((a, k): V3 => {
        const c = o.axis(y),
          u = (y - y0) / (y1 - y0),
          cut = split.some((s) => s.k === k && u > s.from && u < s.to) ? 0.82 : 1,
          // a ledge stands out on one side and has fallen on another
          ledge = (o.ledge ?? 0.16) * (b.hard - 0.62) * (detail ? 0.3 + 1.1 * (0.5 + 0.5 * Math.sin(a * 2 + i * 2.7 + ph)) : 0.5),
          r = o.r(y) * [1.05, 1.01, 1][detail] * wide * sec(a, u) * (1 + ledge + rag * 2 * (h1(k * 5.7 + i * 3.3 + ph) - 0.5)) * cut;
        return [c[0] + Math.cos(a) * r, y, c[2] + Math.sin(a) * r];
      }),
    rings: { p: V3[]; b: Bed; i: number }[] = [];
  beds.forEach((b, i) => {
    const d = b.b - b.a,
      thickBed = d > [9, 0.16, 0.09][detail] * (y1 - y0);
    if (!detail) {
      if (!i) rings.push({ p: ring(b.a, b, i), b, i });
      return void rings.push({ p: ring(b.b, b, i), b, i });
    }
    // its edges worn round; a massive one bellies
    rings.push({ p: ring(b.a, b, i, 0.975), b, i });
    if (thickBed) rings.push({ p: ring(b.a + 0.24 * d, b, i, 1.01), b, i }, { p: ring(b.b - 0.3 * d, b, i, 1.015), b, i });
    rings.push({ p: ring(b.b, b, i, 0.955), b, i });
  });
  const shade = (b: Bed, i: number, k: number, up: number) => (p: V3) => {
    if (o.skin) return tone(o.skin(p, b.c, up), 0.96 + 0.08 * h1(k * 3.3 + i * 7.1 + ph));
    const low = 1 - smooth(0, 0.16 * (y1 - Math.max(0, y0)), p[1]),
      streak = 0.5 + 0.5 * Math.sin(k * 2.3 + ph) * Math.sin(k * 1.1 + p[1] * 0.4 + ph);
    let c = mix(b.c, hex("#574b46"), 0.3 * streak * (1 - up));
    if (split.some((s) => s.k === k || (s.k + N - 1) % N === k) && up < 0.5) c = tone(c, 0.86);
    // sand and dust lie on the ledges
    c = mix(c, hex("#a3947e"), 0.35 * clamp(up));
    return tone(c, mottle(p, 0.16 * (y1 - y0), ph) * (0.95 + 0.1 * h1(k * 3.3 + i * 7.1 + ph)) * (1 - 0.16 * low));
  };
  for (let j = 0; j + 1 < rings.length; j++) {
    const [s, t] = [rings[j], rings[j + 1]],
      c = o.axis((s.p[0][1] + t.p[0][1]) / 2);
    for (let k = 0; k < N; k++) {
      const q = (k + 1) % N,
        ps = [s.p[k], t.p[k], t.p[q], s.p[q]],
        out: V3 = sub(mul(add(add(ps[0], ps[1]), add(ps[2], ps[3])), 0.25), c),
        // a ledge looks up or down
        flat = Math.abs(ps[0][1] - ps[1][1]) < 1e-6,
        wider = Math.hypot(ps[0][0] - c[0], ps[0][2] - c[2]) > Math.hypot(ps[1][0] - c[0], ps[1][2] - c[2]),
        up = flat ? (wider ? 1 : -1) : 0;
      if (flat && Math.abs(Math.hypot(ps[0][0] - c[0], ps[0][2] - c[2]) - Math.hypot(ps[1][0] - c[0], ps[1][2] - c[2])) < 1e-4) continue;
      if (detail === 2 && !up && ps[1][1] - ps[0][1] > 0.03 * (y1 - y0)) panel(m, ps, [out[0], 0, out[2]], shade(t.b, s.i, k, up), 0.92, 0.4, 2, 0.05 * o.r(ps[0][1]));
      else facet(m, ps, up ? [0, up, 0] : [out[0], 0, out[2]], shade(up > 0 ? s.b : t.b, s.i, k, up), up < 0 ? 0.4 : 0.92, up ? 0.1 : 0.5);
    }
  }
  const last = rings[rings.length - 1];
  // the top, a little domed
  const mid = mul(last.p.reduce(add), 1 / N),
    peak: V3 = [mid[0], mid[1] + 0.12 * o.r(y1), mid[2]];
  for (let k = 0; k < N; k++) facet(m, [last.p[k], last.p[(k + 1) % N], peak], UP, shade(last.b, 99, k, 0.8), 1, 0.3);
}
/** Broken pieces about a foot. */
function scree(m: Mesh, detail: number, R: Rand, n: number, wide: [number, number], s: number, cs: V3[]) {
  if (!detail) return;
  for (let i = 0; i < (detail === 2 ? n : Math.ceil(n / 4)); i++) {
    const a = i * 2.39996 + R(),
      d = r_(R, ...wide),
      q = s * r_(R, 0.4, 1) * (i < 3 ? 1.6 : 1);
    chunk(m, [Math.cos(a) * d, q * 0.25, Math.sin(a) * d], [q, q * r_(R, 0.45, 0.8), q * r_(R, 0.6, 1)], i * 3.7 + s * 91, tone(ramp(cs, h1(i * 1.9)), 0.95), detail === 1);
  }
}

/** Hoodoos: a hard cap on a stalk of softer beds, banded; alone, in twos and threes; or one great stone balanced on a neck. */
const hoodoo: Model = (seed, P) => {
  const detail = detailOf(P),
    habit = habitOf(seed),
    R = rng(Math.floor(seed) * 5303 + 19),
    H = tall(P, R, 5, 12),
    cs = bandsOf(P.tint as string | undefined),
    m = new Mesh("solid"),
    way = R() * TAU,
    /** One of them: where it stands, how tall, how thick, its shape up its height. */
    one = (c: V3, h: number, r: number, kind: "cap" | "stack" | "balanced" | "table", i: number) => {
      const lean = mul(azel(way + i * 2, 0), h * r_(R, 0, kind === "table" ? 0.09 : 0.05)),
        ph = seed * 2.3 + i * 1.9,
        axis = (y: number): V3 => along(add(c, mul(lean, clamp(y / h) ** 1.5)), azel(ph, 0), 0.05 * r * Math.sin((y / h) * 7 + ph)),
        neck = { cap: 0.81, stack: 0.9, balanced: 0.5, table: 0.82 }[kind],
        all = bedded(R, -0.12 * h, h * neck, kind === "balanced" ? 7 : 12, cs),
        beds = detail === 2 ? all : fewer(all, detail ? 9 : 5),
        stalk = (y: number) => {
          const t = clamp(y / (h * neck));
          // it spreads into its own rubble at the foot, and is thinnest under the cap
          return r * (kind === "stack" ? 1.02 - 0.3 * t + 0.1 * Math.sin(t * 9 + ph) : lerp(1.05, { cap: 0.56, balanced: 0.7, table: 0.62, stack: 1 }[kind], smooth(0, 1, t)) + (detail ? 0.07 : 0.03) * Math.sin(t * 11 + ph)) + r * 0.55 * Math.exp(-Math.max(0, y) / (0.09 * h));
        };
      tower(m, detail, R, beds, { axis, r: stalk, seed: ph, sides: [7, 11, 14][detail], ledge: 0.26 });
      // the cap: two beds of harder stone, or the stone that has stayed when the rest went
      const w = r * { cap: 1.12, stack: 0.74, balanced: 1.95, table: 1.5 }[kind],
        y0 = h * neck - 0.015 * h,
        // (of another colour than what it stands on)
        hard = mix(cs[4], cs[2], 0.35 + 0.3 * R()),
        n = kind === "balanced" ? [3, 4, 4][detail] : [1, 2, 2][detail],
        tops: Bed[] = Array.from({ length: n }, (_, j) => ({ a: lerp(y0, h, j / n), b: lerp(y0, h, (j + 1) / n), hard: 0.62 + (kind === "balanced" ? 0 : 0.2 * (j % 2)), c: tone(mix(hard, cs[1], kind === "balanced" ? 0.25 * h1(j + ph) : 0.12 * j), 1 + 0.05 * Math.sin(j * 3 + ph)) }));
      tower(m, detail, R, tops, {
        axis,
        r: (y) => {
          const t = clamp((y - y0) / (h - y0));
          return w * (kind === "balanced" ? Math.sqrt(Math.max(0.2, 1 - 0.88 * Math.abs(2 * t - 0.8) ** 2.6)) : kind === "stack" ? 1.1 - 0.5 * t : 0.98 + 0.1 * Math.sin(t * 3) - 0.24 * t * t);
        },
        seed: ph + 5,
        sides: [7, 11, 13][detail],
        ledge: 0.05,
        ragged: 0.05,
        splits: 2,
      });
    };
  const r = H * [0.13, 0.12, 0.17, 0.21, 0.11, 0.17][habit];
  if (habit === 1) one(mul(azel(way, 0), -H * 0.12), H, r, "cap", 0), one(mul(azel(way, 0), H * 0.17), H * 0.68, r * 0.92, "cap", 1);
  else if (habit === 4) [1, 0.78, 0.55].forEach((q, i) => one(mul(azel(way + i * 2.1, 0), H * (i ? 0.2 : 0.08)), H * q, r * (1 - 0.06 * i), i === 1 ? "stack" : "cap", i));
  else one([0, 0, 0], H, r, (["cap", "cap", "balanced", "stack", "cap", "table"] as const)[habit], 0);
  scree(m, detail, R, 12, [H * 0.2, H * 0.36], H * 0.03, cs);
  return m.done();
};

/** A wall of level beds worn through: `H` high, `W` long, `deep` half its thickness; `open`: its openings, each with its middle, half its width, foot and
 * top (shares of W and H) and how square its shoulders are; `end`: how far it reaches at a height, either way, where it is not worn back like a wall in the open. */
export function wornwall(m: Mesh, detail: number, R: Rand, o: { H: number; W: number; deep: number; open: number[][]; cs: V3[]; ph: number; skin?: Skin; end?: (y: number, s: number) => number }) {
  const { H, W, deep, cs, ph } = o,
    rough = (o.skin ? 0.005 : 0.012) * H,
    holes = o.open.map(([c, w, y0, y1, k]) => ({ c: c * W, w: w * W, y0: y0 * H, y1: y1 * H, k })),
    /** How far it reaches at a height, either way: steep, wider at the foot; its shoulders come in over the span. */
    end = o.end ?? ((y: number, s: number) => {
      const t = clamp(y / H);
      return s * W * (0.5 - 0.035 * t - 0.1 * smooth(0.62, 1, t) * (s > 0 ? 1.5 : 0.8) - 0.2 * smooth(0.86, 1.02, t)) + s * 0.12 * H * Math.exp(-Math.max(0, y) / (0.12 * H));
    }),
    gap = (y: number) =>
      holes
        .filter((o) => y > o.y0 - 1e-6 && y < o.y1 - 1e-6)
        .map((o) => {
          const low = o.y0 < 0 ? 0 : clamp((o.y0 + 0.16 * H - y) / (0.16 * H)),
            t = clamp((y - Math.max(0, o.y0)) / (o.y1 - Math.max(0, o.y0))),
            half = o.w * (1 - t ** o.k) ** (1 / o.k) * (1 - low * 0.7);
          return [o.c - half + 0.05 * o.w * Math.sin(y * 1.3 + ph), o.c + half + 0.05 * o.w * Math.sin(y * 1.1 + ph * 2)];
        })
        .sort((a, b) => a[0] - b[0]),
    // beds that part where an opening ends, so that its crown is a line of the stone
    marks = [-0.12 * H, ...holes.flatMap((o) => (o.y0 > 0 ? [o.y0, o.y1] : [o.y1])).sort((a, b) => a - b), H],
    all = marks.slice(1).flatMap((y, i) => bedded(R, marks[i], y, Math.max(2, Math.round(((y - marks[i]) / H) * 12)), cs)),
    beds = detail === 2 ? all : marks.slice(1).flatMap((y, i) => fewer(all.filter((b) => b.a > marks[i] - 1e-6 && b.b < y + 1e-6), Math.max(1, Math.round(((y - marks[i]) / H) * [6, 10][detail])))),
    /** Half its thickness at a place: thin over the opening, thick in the legs, wasted at the top. */
    thick = (x: number, y: number) => {
      const over = Math.max(0, ...holes.map((o) => (y > o.y1 * 0.8 ? smooth(1.25, 0.2, Math.abs(x - o.c) / o.w) : 0)));
      return deep * (1.12 - 0.25 * clamp(y / H) - 0.28 * over + 0.1 * Math.sin((x / H) * 3 + ph) + 0.06 * Math.sin((x / H) * 7 + ph * 2)) + 0.09 * H * Math.exp(-Math.max(0, y) / (0.1 * H));
    };
  /** Its middle line wanders a little as it goes along. */
  const bend = (x: number) => 0.05 * H * Math.sin((x / W) * 4 + ph);
  // (a bed is drawn in as many courses as the curve of an opening through it asks for)
  const rows = beds.flatMap((b, i) => {
    const d = b.b - b.a,
      crown = holes.some((o) => Math.abs(o.y1 - b.b) < 1e-6),
      foot = holes.some((o) => o.y0 > 0 && Math.abs(o.y0 - b.a) < 1e-6),
      open = holes.some((o) => b.b > o.y0 && b.a < o.y1),
      n = open ? Math.min(3, Math.ceil(d / ([0.3, 0.12, 0.09][detail] * H))) : 1,
      ts = crown && d > 0.05 * H ? [[0, 0.8, 1], [0, 0.6, 0.9, 1], [0, 0.4, 0.72, 0.92, 1]][detail] : foot && d > 0.05 * H ? [[0, 0.3, 1], [0, 0.12, 0.45, 1], [0, 0.08, 0.3, 0.6, 1]][detail] : Array.from({ length: n + 1 }, (_, k) => k / n);
    return ts.slice(1).map((t, k) => ({ b, i, y0: b.a + d * ts[k], y1: b.a + d * t, under: k === 0, over: k === ts.length - 2 }));
  });
  rows.forEach(({ b, i, y0, y1, under, over }, row) => {
    const eps = 1e-3 * H,
      [g0, g1] = [gap(y0 + eps), gap(y1 - eps)],
      out = 0.035 * H * (b.hard - 0.62) * (detail ? 1 : 0.4),
      full = b.b - b.a,
      spans = (g: number[][], y: number) => {
        const xs = [end(y, -1) - out, ...g.flat(), end(y, 1) + out];
        return Array.from({ length: xs.length / 2 }, (_, j) => [xs[j * 2], xs[j * 2 + 1]]);
      };
    let lo = spans(g0, y0),
      hi = spans(g1, y1);
    // (where an opening begins or ends inside a bed, the bed keeps the shape it has where it is open)
    if (lo.length !== hi.length) lo.length > hi.length ? (hi = lo) : (lo = hi);
    lo.forEach(([a0, a1], j) => {
      const [c0, c1] = hi[j],
        long = Math.max(a1 - a0, c1 - c0),
        // (massive beds break into long blocks, thin ones into short)
        n = Math.max(1, Math.round((long / H) * [3, 5, full > 0.09 * H ? 6 : 8][detail])),
        cuts = Array.from({ length: n + 1 }, (_, k) => clamp((k + (k && k < n && detail ? 0.5 * (h1(k * 3.3 + i * 7.7 + j) - 0.5) : 0)) / n)),
        step = (k: number) => (detail === 2 ? (o.skin ? 0.05 : 0.11) * (h1(k * 5.1 + i * 2.3 + j + ph) - 0.5) : 0) + 0.24 * (b.hard - 0.62) * (detail ? 0.3 + 1.2 * (0.5 + 0.5 * Math.sin(k * 0.9 + i * 2.7 + ph)) : 0.4),
        at = (u: number, v: number, f: number, k: number, inward = 1): V3 => {
          const x = lerp(lerp(a0, a1, u), lerp(c0, c1, u), v),
            y = lerp(y0, y1, v);
          // (rounded at the ends, or it is a plank)
          const e = Math.min(u, 1 - u) * long,
            round = 0.62 + 0.38 * Math.sqrt(clamp(e / (0.5 * deep)));
          return [x, y, bend(x) + f * thick(x, y) * (1 + step(k)) * inward * round];
        },
        shade = (k: number, up: number) => (p: V3) => {
          if (o.skin) return tone(o.skin(p, b.c, up), (0.97 + 0.06 * h1(k * 3.7 + i * 5.3 + j)) * (up < 0 ? 0.85 : 1));
          const streak = 0.5 + 0.5 * Math.sin(p[0] * 0.9 + ph) * Math.sin(p[0] * 2.3 + p[1] * 0.2 + ph * 2);
          // the dark that water leaves down a face
          let c = mix(b.c, hex("#4e4441"), (0.42 * streak ** 2 + 0.06) * (up ? 0 : 1));
          c = mix(c, hex("#a3947e"), up > 0 ? 0.35 : 0);
          return tone(c, mottle(p, 0.16 * H, ph) * (0.93 + 0.14 * h1(k * 3.7 + i * 5.3 + j)) * (1 - 0.14 * (1 - smooth(0, 0.14 * H, p[1]))) * (up < 0 ? 0.8 : 1));
        };
      for (let k = 0; k < n; k++) {
        const [u0, u1] = [cuts[k], cuts[k + 1]];
        for (const f of [1, -1]) {
          const nz: V3 = [0, 0, f];
          if (detail === 2 && over) {
            // its upper edge worn back
            panel(m, [at(u0, 0, f, k), at(u1, 0, f, k), at(u1, 0.72, f, k), at(u0, 0.72, f, k)], nz, shade(k, 0), 0.92, 0.3, full > 0.06 * H ? 3 : 1, rough);
            facet(m, [at(u0, 0.72, f, k), at(u1, 0.72, f, k), at(u1, 1, f, k, 0.94), at(u0, 1, f, k, 0.94)], [0, 0.3, f], shade(k, 0.001), 0.95, 0.3);
          } else if (detail === 2) panel(m, [at(u0, 0, f, k), at(u1, 0, f, k), at(u1, 1, f, k), at(u0, 1, f, k)], nz, shade(k, 0), 0.92, 0.3, o.skin ? 2 : 3, rough);
          else facet(m, [at(u0, 0, f, k), at(u1, 0, f, k), at(u1, 1, f, k), at(u0, 1, f, k)], nz, shade(k, 0), 0.92, 0.3);
          // where the next block along stands farther out, the side of it
          if (detail === 2 && k) facet(m, [at(u0, 0, f, k - 1), at(u0, over ? 0.72 : 1, f, k - 1), at(u0, over ? 0.72 : 1, f, k), at(u0, 0, f, k)], [step(k) > step(k - 1) ? -1 : 1, 0, 0], tone(b.c, 0.66), 0.6);
        }
        const e = detail === 2 && over ? 0.94 : 1;
        if (over && (detail || row === rows.length - 1)) facet(m, [at(u0, 1, 1, k, e), at(u1, 1, 1, k, e), at(u1, 1, -1, k, e), at(u0, 1, -1, k, e)], UP, shade(k, 1), 1, 0.1);
        // (its underside shows over an opening, and where it stands out)
        if (under && i && (detail || holes.some((o) => Math.abs(o.y1 - y0) < 0.02 * H))) facet(m, [at(u0, 0, 1, k), at(u1, 0, 1, k), at(u1, 0, -1, k), at(u0, 0, -1, k)], [0, -1, 0], shade(k, -1), 0.45);
      }
      for (const [u, s, k] of [[0, -1, 0], [1, 1, n - 1]] as const) {
        // the ends, and the sides of the opening
        const f = facet;
        f(m, [at(u, 0, 1, k), at(u, 1, 1, k), at(u, 1, -1, k), at(u, 0, -1, k)], [s, 0, 0], shade(k + 5, 0), 0.85, 0.15);
      }
    });
  });
}
/** A natural arch: such a wall, standing on what fell out of it. */
const arch: Model = (seed, P) => {
  const detail = detailOf(P),
    habit = habitOf(seed),
    R = rng(Math.floor(seed) * 4813 + 37),
    H = tall(P, R, ...([[8, 11], [9, 13], [6, 8], [8, 11], [7, 10], [7, 9]][habit] as [number, number])),
    cs = bandsOf(P.tint as string | undefined),
    m = new Mesh("solid"),
    W = H * [1.75, 1.15, 2.7, 1.6, 2.35, 1.5][habit],
    open = [
      [[0.06, 0.29, -0.2, 0.7, 2.3]],
      [[0, 0.27, -0.2, 0.8, 2.6]],
      [[0.02, 0.37, -0.2, 0.78, 2.4]],
      [[0.1, 0.2, 0.18, 0.7, 2]],
      [[-0.17, 0.22, -0.2, 0.74, 2.3], [0.25, 0.13, -0.2, 0.5, 2.1]],
      [[-0.05, 0.22, -0.2, 0.52, 2.2]],
    ][habit];
  wornwall(m, detail, R, { H, W, deep: H * [0.17, 0.15, 0.13, 0.19, 0.17, 0.24][habit], open, cs, ph: seed * 2.1 + 1 });
  scree(m, detail, R, 16, [0.12 * W, 0.3 * W], H * 0.045, cs);
  return m.done();
};

/** Termite mounds: spires of baked earth run together, buttressed, rain-fluted, the colour of the soil. `earth`: that colour. */
const termite: Model = (seed, P) => {
  const detail = detailOf(P),
    habit = habitOf(seed),
    R = rng(Math.floor(seed) * 1877 + 23),
    H = tall(P, R, 1.6, 3.8),
    earth = hex(String(P.earth ?? "#766659")),
    cs = [mix(earth, hex("#38302b"), 0.6), earth, mix(earth, hex("#a89a86"), 0.6)],
    m = new Mesh("solid"),
    way = R() * TAU,
    n = [6, 5, 8, 7, 5, 7][habit],
    // (broad at the foot: a narrow one is taken for somebody in a hood)
    wide = [0.3, 0.34, 0.29, 0.37, 0.3, 0.32][habit];
  // many spires, so close that they are one mound with several points
  for (let i = 0; i < (detail ? n : Math.min(n, 5)); i++) {
    const a = way + i * 2.39996,
      u = Math.sqrt(i / n),
      c = mul(azel(a, 0), H * wide * 1.05 * u),
      h = H * (i ? lerp(0.98, 0.5, u) * r_(R, 0.78, 1.1) : 1),
      r = H * wide * (i ? r_(R, 0.55, 0.8) : 1),
      lean = mul(azel(a, 0), h * r_(R, 0.02, 0.1) * (i ? 1 : 0.6)),
      lobes = 3 + Math.floor(R() * 3),
      ph = R() * 9,
      N = [5, i ? 6 : 8, i ? 14 : 28][detail],
      flutes = i ? 5 : 7,
      Y = [[0, 0.5, 1], [0, 0.2, 0.45, 0.75, 1], [0, 0.07, 0.16, 0.26, 0.37, 0.48, 0.59, 0.7, 0.8, 0.9, 1]][detail],
      put = (k: number, j: number) => {
        const t = Y[j],
          y = lerp(-0.1 * H, h, t),
          b = (k / N) * TAU,
          // buttresses run out at the foot; higher up it is all knobs, with a blunt end
          foot = (1 - t) ** 2.4,
          form = 0.3 + 0.7 * (1 - t) ** 1.05 + foot * (0.35 + 0.4 * Math.cos(lobes * b + ph)),
          knob = 1 + (detail === 2 ? 0.1 : 0.05) * Math.sin(b * 3 + t * 13 + ph) + (detail === 2 ? 0.13 * (1 - t * 0.6) * (Math.abs(Math.sin((b * flutes) / 2 + 1.5 * Math.sin(t * 5 + ph))) - 0.6) + 0.09 * (h1(k * 3 + j * 7 + ph) - 0.5) : 0),
          q = r * [1.1, 1.03, 1][detail] * form * knob * (t === 1 ? 0.4 : 1),
          x = along([0, y, 0], add(c, mul(lean, t * t)), 1, azel(b, 0), q),
          groove = 0.5 + 0.5 * Math.cos(lobes * b + ph),
          // damp and dark low down and between the buttresses, bleached on the knobs
          v = 0.36 + 0.3 * t + (knob - 1) * (detail === 2 ? 3.2 : 1.8) + 0.22 * (groove - 0.5) * (1 - t) + 0.16 * (h1(k * 5 + j * 3 + ph) - 0.5) * (detail ? 1 : 0);
        return m.v(x, tone(ramp(cs, clamp(v)), 0.84 + 0.16 * smooth(0, 0.3 * H, y)), norm([Math.cos(b), 0.35 + 0.5 * foot, Math.sin(b)]), 0, clamp(0.45 + 0.6 * t + 0.2 * groove));
      },
      rows = Y.map((_, j) => Array.from({ length: N }, (_, k) => put(k, j))),
      top = m.v(along([c[0] + lean[0], h * 1.03, c[2] + lean[2]], UP, 0), tone(cs[2], 0.95), UP, 0, 1);
    for (let k = 0; k < N; k++) {
      const q = (k + 1) % N;
      for (let j = 0; j + 1 < rows.length; j++) m.quad(rows[j][k], rows[j + 1][k], rows[j + 1][q], rows[j][q]);
      m.tri(rows[rows.length - 1][k], top, rows[rows.length - 1][q]);
    }
  }
  return m.done(detail > 0);
};

export const DRY: Record<string, Model> = { saguaro, organpipe, candelabra, pricklypear, barrel, hoodoo, arch, termite };
