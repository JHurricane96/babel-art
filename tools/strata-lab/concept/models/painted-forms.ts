// The ways a painted tree can grow that several kinds share, each with measures of its own: a broad crown on limbs,
// tiers on a straight stem, a column of leaves.
import { UP, add, at, clamp, cross, hex, lerp, mix, mul, norm, tone, type Limb, type V3 } from "./mesh";
import { TAU, azel, ball, ramp, type Grow } from "./painted";

/** Bark in two or three tones, broken up by `n` (a number for each patch) and running up the trunk. */
export const barky =
  (cs: string[]) => {
    const c = cs.map(hex);
    return (p: V3, _u: number, k: number, n: number): V3 => tone(ramp(c, 0.5 + 0.55 * (n - 0.5) + 0.25 * Math.sin(k * 2.3 + p[1] * 1.3)), 0.94 + 0.12 * n);
  };
/** A side of the tree that is favoured: 1 toward `az`, less away from it. */
export const toward = (az: number, to: number, k: number) => 1 + k * Math.cos(az - to);

/** Dead wood standing out of a crown: a bent limb with a few broken arms. Stout, blunt, and only a little over the leaves near by:
 * a long thin one is a hair against the sky. */
export function antler(g: Grow, from: Limb, s: number, to: V3, r: number) {
  // how high the leaves are at a place: the tops of the masses over it, or of the one nearest to it
  const roof = (p: V3) => {
      let top = -1,
        near = 1e9,
        its = 0;
      for (const m of g.masses) {
        const d = Math.hypot(m.c[0] - p[0], m.c[2] - p[2]) - 0.6 * Math.min(m.rx, m.rz),
          y = m.c[1] + 0.8 * m.top;
        if (d < 0) top = Math.max(top, y);
        else if (d < near) (near = d), (its = y);
      }
      return top < 0 ? its : top;
    },
    under = (p: V3, over: number): V3 => (g.masses.length ? [p[0], Math.min(p[1], roof(p) + over * g.h), p[2]] : p),
    thick = Math.max(r, 0.011 * g.h),
    l = g.limb(from, s, under(to, -0.01), { r: thick, end: thick * 0.5, crook: 0.1, along: 0.4, up: 0.1, level: 1 });
  for (let i = 0; i < 3; i++) {
    const b = at(l, 0.45 + 0.18 * i),
      L = g.h * g.r(0.05, 0.09) * 0.75;
    g.limb(l, 0.45 + 0.18 * i, under(add(b.p, mul(norm(add(b.t, mul(ball(g.R), 0.9))), L)), 0.015), { r: thick * 0.6, end: thick * 0.32, level: 2, n: 3, crook: 0.08 });
  }
}

/** A broad crown on limbs: how wide it is and where it starts, where its trunk gives out, how it leans and to
 * which side it is heavier, how many limbs, how thick it is; dead limbs in its top, or a trunk that forks low. */
export interface Broad {
  spread: number;
  first: number;
  fork: number;
  lean: number;
  side: number;
  n: number;
  girth: number;
  dead?: number;
  twin?: number;
}
/** The masses of such a crown (`Grow.mass`), and how far they tip outward low down; `crook` is its
 * limbs', `flare` how its trunk spreads at the foot. */
const HEAVY = { high: 0.56, under: 0.26, hang: 0.24, rough: 0.26, tilt: 0.5, long: 1.12, size: 1, crook: 0.07, flare: 1 };
export function broad(g: Grow, H: Broad, M = HEAVY) {
  const { h } = g,
    S = H.spread * h,
    to = g.r(0, TAU),
    lean = azel(to, 0),
    r0 = H.girth * h,
    off = (y: number): V3 => mul(lean, H.lean * y),
    top = add(off(H.fork * h), [g.r(-0.03, 0.03) * h, H.fork * h, g.r(-0.03, 0.03) * h]),
    trunk = g.trunk([[0, 0, 0], add(off(H.fork * h * 0.33), [g.r(-0.02, 0.02) * h, H.fork * h * 0.33, g.r(-0.02, 0.02) * h]), add(off(H.fork * h * 0.68), [g.r(-0.03, 0.03) * h, H.fork * h * 0.68, g.r(-0.03, 0.03) * h]), top], r0, r0 * (H.twin ? 0.8 : 0.52), { flare: M.flare }),
    heads: Limb[] = H.twin
      ? [0, 1].map((i) => g.limb(trunk, 0.96, add(top, add(mul(azel(to + 1.4 + i * Math.PI, 0), S * 0.42), [0, h * (0.38 + 0.08 * i), 0])), { r: r0 * 0.62, end: r0 * 0.2, along: 0.5, crook: 0.08, level: 0, n: 7 }))
      : [trunk],
    limbs: Limb[] = [];
  for (let i = 0; i < H.n; i++) {
    const u = (i + 0.5) / H.n,
      az = i * 2.4 + g.r(-0.35, 0.35) + to,
      stem = heads[i % heads.length],
      fav = toward(az, to, H.side),
      rho = S * Math.sqrt(Math.max(0.06, 1 - (u * 0.98) ** 2.6)) * g.j(0.13) * fav,
      y = h * lerp(H.first + 0.16, 0.84, u ** 0.85) * (H.dead ? 0.88 : 1) + g.r(-0.03, 0.03) * h,
      c0 = off(y),
      s = H.twin ? lerp(0.25, 0.98, u) : clamp(lerp(H.first / H.fork, 1, u ** 0.7) + 0.02, 0.3, 0.99),
      out = azel(az, 0),
      R = lerp(S, 0.46 * h, 0.5) * lerp(0.34, 0.29, u) * M.size * g.j(0.2),
      end = add(add(c0, mul(out, Math.max(0, rho - R * 0.75))), [0, y, 0]),
      // low limbs go out level and turn up at their ends; high ones climb
      l = g.limb(stem, s, end, { r: r0 * lerp(0.5, 0.36, u), along: 0.35, up: lerp(0.55, 0.15, u), crook: M.crook }),
      shade = g.r(-0.7, 0.7),
      side = cross(UP, out),
      tilt = (k: number): V3 => norm(add(UP, mul(out, k)));
    limbs.push(l);
    g.mass(add(end, [0, R * 0.12, 0]), R, { up: tilt(lerp(M.tilt, 0.1, u)), out, long: M.long, high: M.high, under: M.under, hang: M.hang, shade, rough: M.rough - 0.02 });
    // boughs to either side of its end, a little lower or higher, and one back along it and up
    for (const k of [-1, 1]) {
      const r = R * g.r(0.58, 0.8),
        c = add(add(end, mul(side, k * (R * 0.8 + r * 0.3))), add(mul(out, -R * g.r(0.05, 0.55)), [0, g.r(-0.35, 0.3) * R, 0]));
      g.hold(g.mass(c, r, { up: norm(add(tilt(0.4), mul(side, 0.35 * k))), high: M.high, under: M.under, hang: M.hang, shade: shade + g.r(-0.35, 0.35), rough: M.rough }), { r: r0 * 0.13, from: [l] });
    }
    for (let i = 0; i < 2; i++) {
      // small ones at the outside, that break its edge
      const r = R * g.r(0.34, 0.5),
        a = g.r(-1.2, 1.2);
      g.hold(g.mass(add(end, add(add(mul(out, Math.cos(a) * R * 0.98), mul(side, Math.sin(a) * R * 0.95)), [0, g.r(-0.2, 0.4) * R, 0])), r, { up: tilt(0.4), high: M.high + 0.04, under: M.under - 0.02, shade: shade + g.r(-0.1, 0.5), rough: M.rough + 0.02 }), { r: r0 * 0.09, from: [l], level: 3 });
    }
    if (u < 0.8) {
      const r = R * g.r(0.6, 0.85),
        b = at(l, 0.55).p;
      g.hold(g.mass(add(b, [0, R * g.r(0.75, 1.1), 0]), r, { up: tilt(0.25), high: M.high, under: M.under, shade: shade - 0.1, rough: M.rough }), { r: r0 * 0.13, from: [l] });
    }
  }
  // the head of the tree, and leaves in its shaded middle, so that it is not hollow
  const crown = add(off(h * 0.8), [0, h * (H.dead ? 0.7 : 0.84), 0]);
  for (let i = 0; i < 2; i++) {
    const c = add(crown, [g.r(-0.16, 0.16) * S, g.r(-0.02, 0.05) * h, g.r(-0.16, 0.16) * S]);
    g.hold(g.mass(c, S * g.r(0.24, 0.34), { high: 0.55, shade: g.r(-0.2, 0.6), rough: 0.26 }), { r: r0 * 0.2, from: heads });
  }
  for (let i = 0; i < 5; i++) {
    const c = add(off(h * 0.55), add(mul(azel(to + i * 2.4, 0), S * (i % 2 ? 0.3 : 0.16)), [0, h * Math.min(0.72, H.first + 0.28 + 0.05 * i), 0]));
    g.mass(c, S * 0.24, { high: 0.7, under: 0.45, shade: -1.4, dabs: 0.6, rough: 0.2, wind: 0.4 });
  }
  for (let i = 0; i < (H.dead ?? 0); i++) {
    const a = to + 0.8 + i * 2.2;
    antler(g, limbs[limbs.length - 1 - i], 0.55, add(off(h), add(mul(azel(a, 0), S * g.r(0.15, 0.45)), [0, h * g.r(0.86, 0.98), 0])), r0 * 0.17);
  }
}

/** A tree in tiers on one straight stem: how wide and from where, how it leans, how many tiers, how far its
 * boughs hang (0 to 1) and how many are missing; a top that forked, a side it favours, or a top that is flat. */
export interface Tiers {
  spread: number;
  first: number;
  lean: number;
  tiers: number;
  droop: number;
  gaps: number;
  fork?: number;
  side?: number;
  flat?: number;
}
/** What the boughs of a kind are like. `low` and `rise`: the angle they go out at, at the foot and at the top;
 * `core`: how much shaded wood and needle shows between them (0 none, 1 a spruce's). */
const SPRUCE = { girth: 0.0165, whorl: 6, tip: 0.13, taper: 0.78, low: -0.12, rise: 0.5, wide: 1, high: 1, hang: 1, core: 1 };
export function tiered(g: Grow, H: Tiers, K = SPRUCE) {
  const { h } = g,
    S = H.spread * h,
    to = g.r(0, TAU),
    r0 = h * K.girth,
    end: V3 = add(mul(azel(to, 0), H.lean * h), [0, h * (H.fork ? 0.8 : 0.97), 0]),
    st = g.trunk([[0, 0, 0], add(mul(end, 0.5), [g.r(-0.01, 0.01) * h, 0, g.r(-0.01, 0.01) * h]), end], r0, r0 * (H.fork ? 0.3 : 0.1), { flare: 0.7, taper: 1 }),
    crowd = K.whorl;
  // boughs in rough whorls: long and sweeping low down, short and rising at the top
  const boughs = (stem: Limb, y0: number, y1: number, tiers: number, S0: number) => {
    for (let t = 0; t < tiers; t++) {
      // closer together toward the top, where they are short
      const u = 1 - (1 - (t + 0.3) / tiers) ** 1.22,
        n = Math.max(3, Math.round(lerp(crowd, 3, u ** 1.2))),
        turn = t * 1.1 + g.r(-0.3, 0.3),
        L0 = S0 * (K.tip + (1 - K.tip) * (1 - u) ** K.taper);
      for (let i = 0; i < n; i++) {
        if (g.R() < H.gaps) continue;
        const az = turn + (i / n) * TAU + g.r(-0.22, 0.22),
          s = clamp(lerp(y0, y1, u + g.r(-0.35, 0.35) / tiers)),
          b = at(stem, s),
          L = L0 * g.j(0.2) * (H.side ? Math.max(0.55, toward(az, to, H.side)) : 1),
          // the angle a bough goes out at: down below, level half way, up at the top
          el = lerp(-0.42 * H.droop + K.low, K.rise, u ** 1.5) + g.r(-0.09, 0.09),
          out = azel(az, el),
          up = norm(cross(cross(out, UP), out)),
          c = add(b.p, mul(out, L * 0.54));
        g.mass(c, L * K.wide * lerp(0.38, 0.5, u), { up: up[1] < 0 ? mul(up, -1) : up, out, long: lerp(1.5, 1.15, u) * g.j(0.1), high: K.high * lerp(0.5, 0.75, u), under: 0.1, hang: K.hang * lerp(0.5, 0.3, u) * (0.6 + H.droop), shade: g.r(-0.8, 0.8), rough: 0.2, wind: 0.35 + 0.3 * u });
        if (L > S0 * 0.55 && i % 2 === 0) g.limb(stem, s, add(b.p, mul(out, L * 0.8)), { r: r0 * 0.2, end: 0.02, n: 3, level: 3, up: 0.2, along: 0, crook: 0.02 });
      }
    }
    // what is seen between them: the inner boughs, in shade
    const seg = (h * (y1 - y0)) / 5;
    if (K.core) for (let t = 0; t < 5; t++) {
      const u = (t + 0.3) / 5,
        r = S0 * (0.06 + 0.3 * (1 - u) ** 0.9) * K.core;
      g.mass(at(stem, lerp(y0, y1, u)).p, r, { high: (seg * 1.25) / r, under: (seg * 0.3) / r, hang: 0, shade: -1.7, rough: 0.1, dabs: 0.2, wind: 0.2 });
    }
    if (H.flat) return;
    const p = at(stem, 1).p;
    g.mass(add(p, [0, -0.012 * h, 0]), h * 0.0125, { high: 3.4, under: 2.4, hang: 0.4, shade: 0.4, rough: 0.1, dabs: 0.6 });
  };
  boughs(st, H.first, H.fork ? 0.96 : 0.985, H.tiers, S);
  if (H.fork)
    for (const k of [-1, 1]) {
      const e = add(end, add(mul(azel(to + 1, 0), k * S * 0.3), [0, h * (k > 0 ? 0.17 : 0.11), 0])),
        l = g.limb(st, 0.94, e, { r: r0 * 0.3, end: r0 * 0.08, level: 1, up: 1.4, along: 0.1, crook: 0.02 });
      boughs(l, 0.3, 0.99, 3, S * 0.36);
    }
}

/** A column of leaves on one stem: how wide and from where, how it leans, how far up it is widest (0 to 1), and how
 * many of its boughs are missing; a dead top, or two stems grown as one. */
export interface Column {
  spread: number;
  first: number;
  lean: number;
  fat: number;
  gaps: number;
  dead?: number;
  twin?: number;
}
/** `foot`: how wide it is at its foot; `long` and `high`: its boughs, which stand on edge along the stem. */
const FLAME = { girth: 0.018, n: 34, foot: 0.62, size: 1, long: 2, high: 0.62 };
export function column(g: Grow, H: Column, K = FLAME) {
  const { h } = g,
    to = g.r(0, TAU),
    r0 = h * K.girth;
  for (let st = 0; st < (H.twin ? 2 : 1); st++) {
    const hh = h * (st ? 0.84 : 1),
      S = H.spread * hh,
      d = azel(to + st * Math.PI, 0),
      foot = mul(d, H.twin ? S * 0.45 : 0),
      end = add(add(foot, mul(d, (H.lean + (H.twin ? 0.03 : 0)) * hh)), [0, hh * (H.dead ? 0.95 : 0.9), 0]),
      l0 = g.trunk([foot, add(mix(foot, end, 0.5), [g.r(-0.01, 0.01) * h, 0, g.r(-0.01, 0.01) * h]), end], r0, r0 * 0.16, { flare: 0.6, taper: 0.9 }),
      n = Math.round(K.n * (H.twin ? 0.6 : 1));
    for (let i = 0; i < n; i++) {
      if (g.R() < H.gaps) continue;
      const u = (i + 0.4) / n,
        s = lerp(H.first + 0.05, H.dead ? 0.86 : 0.97, u),
        // a flame: narrow at the foot, widest at `fat`, drawn to a point
        w = u < H.fat ? lerp(K.foot, 1, Math.sin((u / H.fat) * 1.57)) : Math.max(0.12, Math.cos(((u - H.fat) / (1 - H.fat)) * 1.45) ** 0.8),
        az = i * 2.4 + to + g.r(-0.3, 0.3),
        out = azel(az, 0),
        b = at(l0, s).p,
        R = S * K.size * (0.34 + 0.3 * w) * g.j(0.18),
        c = add(b, add(mul(out, S * w * 0.62 * g.j(0.16)), [0, hh * 0.03, 0])),
        // boughs stand up along the stem: a mass on edge, its face outward, long the way it climbs
        m = g.mass(c, R, { up: norm(add(out, [0, 0.28, 0])), out: norm(add(UP, mul(out, 0.12))), long: K.long * g.j(0.18), high: K.high, under: 0.5, hang: 0, shade: g.r(-0.8, 0.8), rough: 0.26, wind: 0.4 + 0.3 * u });
      if (i % 3 === 0) g.limb(l0, Math.max(0.03, s - 0.14), add(m.c, [0, R * 0.4, 0]), { r: r0 * 0.24, end: 0.02, n: 4, level: 2, up: 0.8, along: 0.9 });
    }
    for (let i = 0; i < 4; i++) {
      // its shaded inside
      const u = (i + 0.5) / 4;
      g.mass(at(l0, lerp(H.first + 0.08, 0.86, u)).p, S * 0.5 * (u < 0.7 ? 1 : 0.6), { high: (hh * 0.15) / (S * 0.5), under: (hh * 0.12) / (S * 0.5), hang: 0, shade: -1.5, dabs: 0.1, rough: 0.12, wind: 0.3 });
    }
    if (!H.dead) g.mass(add(end, [0, -0.01 * hh, 0]), S * 0.2, { high: 5.2, under: 3, hang: 0, shade: 0.5, rough: 0.14, dabs: 1.4, wind: 0.8 });
    else antler(g, l0, 0.82, add(end, [S * 0.3, hh * 0.04, S * 0.2]), r0 * 0.3);
  }
}
