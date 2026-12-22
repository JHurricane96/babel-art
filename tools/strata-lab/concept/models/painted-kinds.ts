// How each kind of painted tree grows (painted.ts draws them). Six habits to a kind, by seed: not one
// tree with its numbers shaken, but six trees a painter would tell apart. Colours are duller and
// greener than looks right by themselves: the painted light warms them.
import { UP, add, at, clamp, cross, hex, len, lerp, mix, mul, norm, smooth, sub, tone, type Limb, type V3 } from "./mesh";
import { TAU, azel, ball, painted, ramp, type Grow, type Grower, type Style } from "./painted";
import type { Model } from "./types";

/** Bark in two or three tones, broken up by `n` (a number for each patch) and running up the trunk. */
const barky =
  (cs: string[]) => {
    const c = cs.map(hex);
    return (p: V3, _u: number, k: number, n: number): V3 => tone(ramp(c, 0.5 + 0.55 * (n - 0.5) + 0.25 * Math.sin(k * 2.3 + p[1] * 1.3)), 0.94 + 0.12 * n);
  };
/** A side of the tree that is favoured: 1 toward `az`, less away from it. */
const toward = (az: number, to: number, k: number) => 1 + k * Math.cos(az - to);

/** Dead wood standing out of a crown: a bent limb with a few broken arms. */
function antler(g: Grow, from: Limb, s: number, to: V3, r: number) {
  const l = g.limb(from, s, to, { r, end: r * 0.3, crook: 0.1, along: 0.4, up: 0.4, level: 1 });
  for (let i = 0; i < 3; i++) {
    const b = at(l, 0.45 + 0.18 * i),
      L = g.h * g.r(0.05, 0.09);
    g.limb(l, 0.45 + 0.18 * i, add(b.p, mul(norm(add(b.t, mul(ball(g.R), 0.9))), L)), { r: r * 0.45, end: 0.02, level: 2, n: 3, crook: 0.08 });
  }
}

/** A broad crown on limbs: how wide it is and where it starts, where its trunk gives out, how it leans and to
 * which side it is heavier, how many limbs, how thick it is; dead limbs in its top, or a trunk that forks low. */
interface Broad {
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
/** The masses of such a crown (`Grow.mass`), and how far they tip outward low down; `crook` is its limbs'. */
const HEAVY = { high: 0.56, under: 0.26, hang: 0.24, rough: 0.26, tilt: 0.5, long: 1.12, size: 1, crook: 0.07 };
function broad(g: Grow, H: Broad, M = HEAVY) {
  const { h } = g,
    S = H.spread * h,
    to = g.r(0, TAU),
    lean = azel(to, 0),
    r0 = H.girth * h,
    off = (y: number): V3 => mul(lean, H.lean * y),
    top = add(off(H.fork * h), [g.r(-0.03, 0.03) * h, H.fork * h, g.r(-0.03, 0.03) * h]),
    trunk = g.trunk([[0, 0, 0], add(off(H.fork * h * 0.33), [g.r(-0.02, 0.02) * h, H.fork * h * 0.33, g.r(-0.02, 0.02) * h]), add(off(H.fork * h * 0.68), [g.r(-0.03, 0.03) * h, H.fork * h * 0.68, g.r(-0.03, 0.03) * h]), top], r0, r0 * (H.twin ? 0.8 : 0.52), { flare: 1 }),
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

function oak(g: Grow, habit: number): Style {
  broad(
    g,
    [
      { spread: 0.56, first: 0.2, fork: 0.5, lean: 0.03, side: 0.1, n: 8, girth: 0.044 }, // grown alone in the open: as wide as it is high
      { spread: 0.38, first: 0.34, fork: 0.66, lean: 0.05, side: 0.4, n: 10, girth: 0.034 }, // from the edge of a wood: taller, all to one side
      { spread: 0.46, first: 0.2, fork: 0.48, lean: 0.2, side: 0.45, n: 9, girth: 0.044 }, // leaning, blown over to one side
      { spread: 0.52, first: 0.18, fork: 0.44, lean: 0.06, side: 0.2, n: 6, girth: 0.062, dead: 3 }, // old: a huge bole, dead limbs out of its top
      { spread: 0.5, first: 0.16, fork: 0.24, lean: 0.02, side: 0.15, n: 8, girth: 0.05, twin: 1 }, // forked low into two
      { spread: 0.42, first: 0.24, fork: 0.6, lean: 0.03, side: 0.12, n: 8, girth: 0.036 }, // in its prime: high and round
    ][habit],
  );
  return {
    leaf: ["#1e2a17", "#3a5024", "#5d7431", "#868c42"],
    accent: "#8f7a34",
    autumn: ["#3d2814", "#724a20", "#9c6e2e", "#bb9347"],
    bark: barky(["#3c332a", "#5b4e3e", "#6f6650"]),
    dab: 0.62,
    wide: 0.62,
    body: 0.68,
    rim: 0.68,
    lift: 0.3,
    droop: 0.12,
    stray: 0.4,
    relief: 0.16,
    lumps: 9,
    hem: 0.3,
    bodies: 0.62,
    layered: 1.5,
  };
}

function pine(g: Grow, habit: number): Style {
  const { h } = g,
    H = [
      { first: 0.58, spread: 0.24, lean: 0.03, bend: 0.03, n: 9, side: 0.1 }, // a tall bole and a rounded head
      { first: 0.45, spread: 0.3, lean: 0.12, bend: 0.06, n: 9, side: 0.6 }, // blown: every limb to one side
      { first: 0.66, spread: 0.3, lean: 0.04, bend: 0.02, n: 7, side: 0.05, table: 1 }, // old: flat-topped, almost a table
      { first: 0.34, spread: 0.23, lean: 0.02, bend: 0.02, n: 12, side: 0.1, point: 1 }, // younger: still pointed
      { first: 0.4, spread: 0.27, lean: 0.05, bend: 0.08, n: 8, side: 0.2, twin: 1 }, // two stems from one foot
      { first: 0.5, spread: 0.26, lean: 0.08, bend: 0.12, n: 8, side: 0.25, low: 1 }, // crooked, with one great low limb
    ][habit] as { first: number; spread: number; lean: number; bend: number; n: number; side: number; table?: number; point?: number; twin?: number; low?: number },
    S = H.spread * h,
    to = g.r(0, TAU),
    r0 = h * 0.021 * (H.table ? 1.35 : 1),
    stems: Limb[] = [];
  for (let st = 0; st < (H.twin ? 2 : 1); st++) {
    const hh = h * (st ? 0.82 : 1),
      dir = azel(to + st * Math.PI, 0),
      sd = azel(to + 1.57, 0),
      q = (y: number, b: number): V3 => add(add(mul(dir, (H.lean + (H.twin ? 0.1 : 0)) * hh * y ** 1.2), mul(sd, H.bend * hh * b)), [0, y * hh * 0.93, 0]);
    stems.push(g.trunk([st ? [dir[0] * r0, 0, dir[2] * r0] : [0, 0, 0], q(0.25, 0.5), q(0.5, -0.4), q(0.75, 0.5), q(1, 0)], r0 * (st ? 0.8 : 1), r0 * 0.24, { flare: 0.5, taper: 0.8 }));
  }
  const n = H.twin ? H.n + 3 : H.n;
  for (let i = 0; i < n; i++) {
    const st = stems[i % stems.length],
      hh = h * (i % stems.length ? 0.82 : 1),
      u = (i + 0.4) / n,
      s = clamp(lerp(H.first, 1, u ** (H.table ? 0.5 : 0.85)) / 0.97, 0, 0.98),
      az = i * 2.4 + to + g.r(-0.4, 0.4),
      b = at(st, s),
      fav = Math.max(0.35, toward(az, to, H.side)),
      reach = S * (H.point ? 1.05 - 0.85 * u : H.table ? 0.75 + 0.35 * u : 0.65 + 0.55 * Math.sin(0.5 + u * 2.4)) * g.j(0.22) * fav,
      rise = H.table ? lerp(0.13, 0.02, u) : lerp(0.02, 0.07, u),
      out = azel(az, 0),
      end = add(b.p, add(mul(out, reach), [0, hh * rise * g.j(0.4), 0])),
      l = g.limb(st, s, end, { r: r0 * lerp(0.42, 0.3, u), crook: 0.11, up: 0.45, along: 0.15 }),
      R = S * (H.point ? lerp(0.46, 0.3, u) : 0.44) * g.j(0.2),
      shade = g.r(-0.8, 0.8),
      side = cross(UP, out);
    g.mass(add(end, [0, R * 0.12, 0]), R, { up: norm(add(UP, mul(out, 0.18))), out, long: 1.2, high: 0.54, under: 0.2, hang: 0.06, shade, rough: 0.26 });
    const k = i % 2 ? 1 : -1,
      r2 = R * g.r(0.6, 0.85);
    g.hold(g.mass(add(add(end, mul(side, k * R * g.r(0.9, 1.25))), add(mul(out, -R * g.r(0.2, 0.9)), [0, R * g.r(-0.25, 0.45), 0])), r2, { up: norm(add(UP, mul(side, 0.2 * k))), high: 0.54, under: 0.2, hang: 0.06, shade: shade + g.r(-0.4, 0.4), rough: 0.26 }), { r: r0 * 0.14, from: [l] });
    if (reach > S * 0.8) g.hold(g.mass(add(at(l, 0.5).p, [0, R * 0.5, 0]), R * 0.62, { high: 0.54, under: 0.2, hang: 0.06, shade: shade - 0.2, rough: 0.26 }), { r: r0 * 0.12, from: [l] });
  }
  for (const st of stems) {
    const p = at(st, 1).p;
    for (let i = 0; i < 2; i++) g.mass(add(p, [g.r(-0.3, 0.3) * S * i, (H.point ? 0.03 : 0.01) * h - i * 0.045 * h, g.r(-0.3, 0.3) * S * i]), S * (H.point ? 0.22 : 0.4) * g.j(0.15), { high: H.point ? 0.9 : 0.45, under: 0.16, hang: 0.06, shade: 0.3, rough: 0.26 });
    // dead stubs down the bole
    for (let i = 0; i < 4; i++) {
      const s = lerp(0.25, H.first, (i + g.R()) / 4),
        b = at(st, s),
        L = h * g.r(0.02, 0.05);
      g.limb(st, s, add(b.p, add(mul(azel(g.r(0, TAU), 0), L), [0, -L * 0.15, 0])), { r: r0 * 0.14, end: 0.02, n: 2, level: 3, up: 0, along: 0 });
    }
  }
  if (H.low) {
    const b = at(stems[0], 0.36),
      out = azel(to + 2.2, 0),
      end = add(b.p, add(mul(out, S * 1.5), [0, h * 0.07, 0])),
      l = g.limb(stems[0], 0.36, end, { r: r0 * 0.5, crook: 0.14, up: 0.7, along: 0.1 });
    g.mass(end, S * 0.46, { out, long: 1.25, high: 0.54, under: 0.2, shade: 0.2, rough: 0.26 });
    g.hold(g.mass(add(at(l, 0.72).p, [out[2] * S * 0.3, h * 0.035, -out[0] * S * 0.3]), S * 0.32, { high: 0.54, under: 0.2, shade: -0.1, rough: 0.26 }), { r: r0 * 0.14, from: [l] });
  }
  const low = ["#4a3c34", "#6b5548"].map(hex),
    high = ["#84523a", "#a26c48"].map(hex);
  return {
    leaf: ["#14241d", "#28432f", "#436043", "#6f8054"],
    bark: (_, u, k, n) => tone(mix(mix(low[0], low[1], n), mix(high[0], high[1], n), smooth(0.28, 0.6, u + 0.06 * Math.sin(k * 2.1))), 0.95 + 0.1 * n),
    dab: 0.46,
    wide: 0.42,
    arms: 3,
    puff: [0.12, 0.0],
    layered: 2,
    lift: 0.7,
    droop: -0.12,
    stray: 0.45,
    twist: 1.2,
    rim: 0.5,
    relief: 0.12,
    lumps: 9,
    whole: 0.3,
  };
}

/** A tree in tiers on one straight stem: how wide and from where, how it leans, how many tiers, how far its
 * boughs hang (0 to 1) and how many are missing; a top that forked, a side it favours, or a top that is flat. */
interface Tiers {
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
function tiered(g: Grow, H: Tiers, K = SPRUCE) {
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

function spruce(g: Grow, habit: number): Style {
  tiered(
    g,
    [
      { spread: 0.21, first: 0.05, lean: 0.01, tiers: 12, droop: 0.5, gaps: 0.04 }, // furnished to the ground
      { spread: 0.135, first: 0.08, lean: 0.015, tiers: 13, droop: 0.9, gaps: 0.05 }, // a narrow spire, from snow country
      { spread: 0.25, first: 0.2, lean: 0.02, tiers: 12, droop: 0.45, gaps: 0.1 }, // broad, its foot bare
      { spread: 0.21, first: 0.1, lean: 0.03, tiers: 12, droop: 0.6, gaps: 0.26 }, // old and gappy
      { spread: 0.19, first: 0.12, lean: 0.03, tiers: 12, droop: 0.55, gaps: 0.06, fork: 1 }, // its top once broken, two leaders since
      { spread: 0.18, first: 0.34, lean: 0.02, tiers: 9, droop: 0.4, gaps: 0.08, side: 0.45 }, // from inside a wood: a bare stem, fuller on one side
    ][habit],
  );
  return {
    leaf: ["#0f1d17", "#1f3628", "#3a563d", "#667d55"],
    bark: barky(["#3d342e", "#57493e", "#66594b"]),
    dab: 0.72,
    wide: 0.36,
    body: 0.72,
    hem: 0.4,
    lift: 0.12,
    droop: 0.55,
    stray: 0.28,
    twist: 1.0,
    rim: 0.72,
    relief: 0.06,
    form: 0.34,
    far: "tiers",
    layered: 2.4,
    puff: [0, -0.12],
    bodies: 0.68,
    lumps: 8,
    whole: 0.5,
  };
}

function birch(g: Grow, habit: number): Style {
  const { h } = g,
    H = [
      { spread: 0.2, first: 0.3, lean: 0.05, bend: 0.03, n: 12, stems: 1 },
      { spread: 0.24, first: 0.26, lean: 0.16, bend: 0.05, n: 11, stems: 1 }, // leaning out for the light
      { spread: 0.2, first: 0.3, lean: 0.1, bend: 0.03, n: 5, stems: 3 }, // three stems from one stool
      { spread: 0.15, first: 0.42, lean: 0.03, bend: 0.03, n: 11, stems: 1 }, // drawn up tall among others
      { spread: 0.27, first: 0.22, lean: 0.04, bend: 0.04, n: 13, stems: 1, weep: 1 }, // old, broad and weeping
      { spread: 0.21, first: 0.28, lean: 0.12, bend: 0.06, n: 9, stems: 2 }, // a pair, parting
    ][habit] as { spread: number; first: number; lean: number; bend: number; n: number; stems: number; weep?: number },
    to = g.r(0, TAU),
    r0 = h * 0.0135;
  for (let st = 0; st < H.stems; st++) {
    const hh = h * (st ? g.r(0.76, 0.92) : 1),
      S = H.spread * hh * (H.stems > 1 ? 0.78 : 1),
      dir = azel(to + (st / H.stems) * TAU, 0),
      sd = azel(to + (st / H.stems) * TAU + 1.6, 0),
      q = (y: number, b: number): V3 => add(add(mul(dir, H.lean * hh * y), mul(sd, H.bend * hh * b)), [0, y * hh * 0.95, 0]),
      l0 = g.trunk([mul(dir, H.stems > 1 ? r0 * 1.3 : 0), q(0.3, 0.6), q(0.62, -0.3), q(1, 0.4)], r0 * (H.stems > 1 ? 0.82 : 1), r0 * 0.14, { flare: 0.45, taper: 0.85 });
    for (let i = 0; i < H.n; i++) {
      const u = (i + 0.5) / H.n,
        az = i * 2.4 + to + g.r(-0.4, 0.4),
        s = lerp(H.first, 0.95, u ** 0.95),
        b = at(l0, s),
        out = azel(az, 0),
        rho = S * (0.55 + 0.6 * Math.sin(0.55 + u * 2.35)) * g.j(0.2) * (u > 0.8 ? 0.7 : 1),
        end = add(b.p, add(mul(out, rho), [0, hh * lerp(0.14, 0.05, u) * g.j(0.25), 0])),
        // they climb, then arch over at the tip
        l = g.limb(l0, s, end, { r: r0 * lerp(0.36, 0.22, u), up: H.weep ? -1.2 : -0.7, along: 0.5, crook: 0.04 }),
        R = S * g.r(0.28, 0.4),
        shade = g.r(-0.7, 0.8);
      const veil = (c: V3, r: number, sh: number) => g.mass(c, r, { up: norm(add(UP, mul(out, 0.3))), out, long: 1.15, high: 0.55, under: -0.1, hang: (H.weep ? 1.25 : 0.75) * g.j(0.25), shade: sh, rough: 0.28, wind: 0.75 });
      veil(add(end, [0, R * 0.05, 0]), R, shade);
      for (const k of [-1, 1])
        g.hold(veil(add(at(l, k > 0 ? 0.5 : 0.78).p, add(mul(cross(UP, out), k * R * g.r(0.8, 1.2)), [0, R * g.r(-0.2, 0.7), 0])), R * g.r(0.55, 0.85), shade + g.r(-0.5, 0.4)), { r: r0 * 0.19, from: [l] });
    }
    const p = at(l0, 1).p;
    g.mass(add(p, [0, -0.01 * hh, 0]), S * 0.3, { high: 0.9, hang: 0.7, under: 0, shade: 0.5, rough: 0.25, wind: 0.8 });
  }
  const white = ["#cfc9bb", "#e2ddd0"].map(hex),
    mark = hex("#37312c"),
    foot = hex("#54483d");
  return {
    leaf: ["#29361f", "#465a2b", "#6b7a37", "#98984e"],
    accent: "#b39a3c",
    autumn: ["#6a4c12", "#a87f1e", "#d2a932", "#e6ca5e"],
    // white, with dark scars that lie across it, and a dark cracked foot
    bark: (p, u, k, n) => (u < 0.05 + 0.03 * n ? mix(foot, white[0], n * 0.4) : Math.sin(p[1] * 7.3 + k * 1.9 + n * 5) > 0.72 ? mix(mark, white[0], 0.15 + 0.3 * n) : mix(white[0], white[1], n)),
    dab: 0.5,
    wide: 0.42,
    body: 0.62,
    puff: [0.12, 0.02],
    pale: [0.085, 0.04],
    bodies: 0.5,
    hem: 0.75,
    lift: 0.1,
    droop: 0.75,
    stray: 0.3,
    twist: 1.3,
    rim: 0.6,
    lumps: 9,
    whole: 0.35,
  };
}

function acacia(g: Grow, habit: number): Style {
  const { h } = g,
    H = [
      { spread: 0.72, fork: 0.3, stems: 1, tiers: 1, side: 0.05, arms: 5 }, // one bole, one wide table
      { spread: 0.6, fork: 0.14, stems: 1, tiers: 2, side: 0.2, arms: 5 }, // forked low, a second table under the first
      { spread: 0.62, fork: 0.42, stems: 1, tiers: 1, side: 0.45, arms: 4, lean: 0.14 }, // leaning, its table to one side
      { spread: 0.8, fork: 0.22, stems: 1, tiers: 3, side: 0.1, arms: 6 }, // old and broad, in several tables
      { spread: 0.55, fork: 0.12, stems: 3, tiers: 1, side: 0.05, arms: 5 }, // several stems from the ground, a fan
      { spread: 0.5, fork: 0.45, stems: 1, tiers: 2, side: 0.2, arms: 4 }, // tall and narrow: young
    ][habit] as { spread: number; fork: number; stems: number; tiers: number; side: number; arms: number; lean?: number },
    S = H.spread * h,
    to = g.r(0, TAU),
    r0 = h * 0.032 * (H.stems > 1 ? 0.75 : 1),
    shift = mul(azel(to, 0), S * H.side * 0.6),
    boles: Limb[] = [];
  for (let st = 0; st < H.stems; st++) {
    const d = azel(to + (st / H.stems) * TAU, 0),
      k = H.stems > 1 ? 0.13 : (H.lean ?? 0.04),
      e: V3 = add(mul(d, k * h), [0, h * (H.stems > 1 ? 0.3 : H.fork), 0]);
    boles.push(g.trunk([H.stems > 1 ? mul(d, r0) : [0, 0, 0], add(mul(e, 0.5), [g.r(-0.03, 0.03) * h, 0, g.r(-0.03, 0.03) * h]), e], r0, r0 * 0.72, { flare: 0.45, n: 8 }));
  }
  // the table: plates laid side by side in a shallow dome, each on its own arm
  const arms: Limb[] = [];
  for (let i = 0; i < H.arms; i++) {
    const az = to + ((i + g.r(-0.22, 0.22)) / H.arms) * TAU,
      rho = S * g.r(0.42, 0.6),
      e = add(shift, add(mul(azel(az, 0), rho), [0, h * g.r(0.74, 0.82), 0]));
    const bole = boles.reduce((b, l) => (len(sub(at(l, 1).p, e)) < len(sub(at(b, 1).p, e)) ? l : b));
    arms.push(g.limb(bole, i < boles.length ? 0.99 : g.r(0.8, 0.95), e, { r: r0 * (i < boles.length ? 0.66 : 0.5), end: r0 * 0.13, along: 0.9, up: -0.1, crook: 0.045 }));
  }
  const plates: [number, number][] = [[0, 0]];
  const six = Math.round(5 + H.spread * 3);
  for (let i = 0; i < six; i++) plates.push([to + ((i + g.r(-0.25, 0.25)) / six) * TAU, g.r(0.5, 0.62)]);
  const nine = Math.round(7 + H.spread * 6);
  for (let i = 0; i < nine; i++) if (g.R() > 0.12) plates.push([to + 0.3 + ((i + g.r(-0.3, 0.3)) / nine) * TAU, g.r(0.84, 1.02)]);
  for (const [az, rr] of plates) {
    const out = azel(az, 0),
      R = S * lerp(0.36, 0.25, rr) * g.j(0.22),
      drop = H.tiers > 1 && rr > 0.7 && g.R() < 0.45 ? h * g.r(0.09, 0.2) : 0,
      c = add(shift, add(mul(out, S * rr * 0.86 * toward(az, to, H.side * 0.4)), [0, h * (0.93 - 0.1 * rr * rr) - drop + g.r(-0.012, 0.012) * h, 0]));
    g.hold(g.mass(c, R, { up: norm(add(UP, mul(out, 0.12 * rr))), out, long: 1.25, high: 0.3, under: 0.1, hang: 0.05, shade: g.r(-0.6, 0.7) - (drop ? 0.4 : 0), rough: 0.28 }), { r: r0 * 0.16, from: arms, up: 0.15 });
  }
  for (let t = 1; t < H.tiers; t++)
    for (let i = 0; i < 3; i++) {
      const az = to + 1 + i * 2.2 + t,
        out = azel(az, 0),
        c = add(mul(shift, 0.8), add(mul(out, S * g.r(0.5, 0.95)), [0, h * (0.86 - 0.14 * t) + g.r(-0.02, 0.02) * h, 0]));
      g.hold(g.mass(c, S * g.r(0.2, 0.28), { out, long: 1.4, high: 0.3, under: 0.1, hang: 0.05, shade: g.r(-0.9, 0), rough: 0.28 }), { r: r0 * 0.18, from: [...arms, ...boles], up: 0.2 });
    }
  return {
    leaf: ["#1d2817", "#3f4e27", "#646d37", "#8d8a4e"],
    arms: 4,
    puff: [0.16, 0.0],
    layered: 3,
    bark: barky(["#3f342b", "#5d4d3f", "#74634f"]),
    dab: 0.4,
    wide: 0.5,
    lift: 0.35,
    droop: 0,
    stray: 0.35,
    twist: 1.2,
    rim: 0.62,
    relief: 0.12,
    lumps: 9,
    whole: 0.25,
  };
}

function fir(g: Grow, habit: number): Style {
  const H: Tiers = [
      { spread: 0.19, first: 0.06, lean: 0.01, tiers: 16, droop: 0.05, gaps: 0.03 }, // level boughs in even storeys
      { spread: 0.2, first: 0.3, lean: 0.02, tiers: 12, droop: 0.2, gaps: 0.08, flat: 1 }, // old: bare below, its top gone flat
      { spread: 0.13, first: 0.08, lean: 0.01, tiers: 18, droop: 0.25, gaps: 0.04 }, // narrow, from high up
      { spread: 0.25, first: 0.04, lean: 0.015, tiers: 15, droop: 0.1, gaps: 0.05 }, // young and broad in the open
      { spread: 0.2, first: 0.16, lean: 0.05, tiers: 14, droop: 0.15, gaps: 0.2, side: 0.5 }, // stripped on its windward side
      { spread: 0.18, first: 0.42, lean: 0.015, tiers: 11, droop: 0.1, gaps: 0.05 }, // from a deep wood: a long clean stem
    ][habit],
    h = g.h;
  tiered(g, H, { girth: 0.02, whorl: 5, tip: H.flat ? 0.5 : 0.12, taper: H.flat ? 0.6 : 0.62, low: 0.02, rise: 0.34, wide: 1.25, high: 0.72, hang: 0.6, core: 0.62 });
  if (H.flat) {
    // a stork's nest: the leader is spent, and the last boughs spread over it
    const top = at(g.wood[0].l, 1).p;
    for (let i = 0; i < 4; i++) {
      const d = azel(i * 1.7 + g.r(0, 0.5), 0);
      g.mass(add(top, [d[0] * h * 0.045, g.r(-0.012, 0.006) * h, d[2] * h * 0.045]), h * g.r(0.055, 0.075), { out: d, long: 1.3, high: 0.4, under: 0.2, shade: g.r(0, 0.8), rough: 0.24 });
    }
  }
  return {
    leaf: ["#101f1c", "#22392f", "#3f5c4a", "#6f8767"],
    bark: barky(["#4a423c", "#6d655c", "#807a70"]),
    dab: 0.74,
    wide: 0.42,
    body: 0.72,
    hem: 0.2,
    lift: 0.3,
    droop: 0.05,
    stray: 0.3,
    twist: 0.9,
    rim: 0.72,
    relief: 0.06,
    form: 0.36,
    far: "tiers",
    layered: 2.4,
    puff: [0, -0.1],
    bodies: 0.68,
    lumps: 8,
    whole: 0.45,
  };
}

function larch(g: Grow, habit: number): Style {
  const H: Tiers = [
      { spread: 0.225, first: 0.12, lean: 0.015, tiers: 13, droop: 0.4, gaps: 0.12 },
      { spread: 0.25, first: 0.2, lean: 0.07, tiers: 12, droop: 0.35, gaps: 0.16, side: 0.55 }, // combed by the wind
      { spread: 0.15, first: 0.1, lean: 0.01, tiers: 16, droop: 0.5, gaps: 0.08 }, // slim
      { spread: 0.312, first: 0.16, lean: 0.04, tiers: 11, droop: 0.55, gaps: 0.26 }, // old, with few heavy boughs
      { spread: 0.275, first: 0.06, lean: 0.01, tiers: 13, droop: 0.3, gaps: 0.1 }, // broad to the ground
      { spread: 0.225, first: 0.3, lean: 0.03, tiers: 11, droop: 0.4, gaps: 0.14, fork: 1 },
    ][habit];
  tiered(g, H, { girth: 0.017, whorl: 5, tip: 0.1, taper: 0.8, low: -0.05, rise: 0.6, wide: 1.1, high: 0.8, hang: 1.05, core: 0.5 });
  return {
    leaf: ["#2a3b1f", "#4a6430", "#75893f", "#a3a858"],
    autumn: ["#5a3d16", "#94661f", "#c4922f", "#dcb854"],
    bark: barky(["#46352b", "#69503f", "#7f6552"]),
    dab: 0.72,
    wide: 0.36,
    body: 0.6,
    hem: 0.6,
    lift: 0.15,
    droop: 0.5,
    stray: 0.38,
    twist: 1.2,
    rim: 0.62,
    relief: 0.08,
    form: 0.3,
    far: "tiers",
    layered: 2.4,
    puff: [-0.1, -0.32],
    bodies: 0.55,
    lumps: 8,
    whole: 0.4,
  };
}

function beech(g: Grow, habit: number): Style {
  broad(
    g,
    [
      { spread: 0.46, first: 0.1, fork: 0.62, lean: 0.01, side: 0.08, n: 13, girth: 0.034 }, // alone in a park: a dome that comes down to the grass
      { spread: 0.3, first: 0.5, fork: 0.74, lean: 0.03, side: 0.2, n: 10, girth: 0.025 }, // a tall clean bole, from inside a wood
      { spread: 0.38, first: 0.26, fork: 0.3, lean: 0.02, side: 0.1, n: 12, girth: 0.033, twin: 1 }, // parted into two great stems
      { spread: 0.42, first: 0.22, fork: 0.58, lean: 0.08, side: 0.5, n: 11, girth: 0.034 }, // leaning out over open ground
      { spread: 0.33, first: 0.2, fork: 0.7, lean: 0.02, side: 0.1, n: 13, girth: 0.027 }, // tall and even
      { spread: 0.44, first: 0.26, fork: 0.5, lean: 0.04, side: 0.25, n: 8, girth: 0.046 }, // very old, its grey limbs in view
    ][habit],
    { high: 0.36, under: 0.18, hang: 0.3, rough: 0.24, tilt: 0.75, long: 1.3, size: 0.8, crook: 0.045 },
  );
  return {
    leaf: ["#1f2e18", "#3c5a27", "#648236", "#93a04c"],
    autumn: ["#47220f", "#874a1c", "#b5742c", "#cf9d48"],
    // smooth and grey, with a little green on it
    bark: (p, u, k, n) => mix(mix(hex("#6f6b62"), hex("#98938a"), 0.5 + 0.5 * Math.sin(p[1] * 0.9 + k * 1.1) * n), hex("#6c7256"), 0.35 * (1 - smooth(0.05, 0.3, u))),
    dab: 0.86,
    wide: 0.7,
    body: 0.64,
    rim: 0.7,
    lift: 0.22,
    droop: 0.3,
    stray: 0.3,
    form: 0.26,
    relief: 0.05,
    lumps: 9,
    hem: 0.26,
    bodies: 0.62,
    layered: 1.9,
  };
}

function maple(g: Grow, habit: number): Style {
  broad(
    g,
    [
      { spread: 0.42, first: 0.2, fork: 0.56, lean: 0.02, side: 0.08, n: 9, girth: 0.032 },
      { spread: 0.44, first: 0.14, fork: 0.14, lean: 0.02, side: 0.1, n: 10, girth: 0.04, twin: 1 }, // two stems from the foot
      { spread: 0.36, first: 0.26, fork: 0.62, lean: 0.1, side: 0.5, n: 9, girth: 0.03 }, // lopsided
      { spread: 0.5, first: 0.16, fork: 0.42, lean: 0.03, side: 0.15, n: 8, girth: 0.036 }, // low and wide
      { spread: 0.31, first: 0.2, fork: 0.66, lean: 0.02, side: 0.08, n: 10, girth: 0.027 }, // a tall egg
      { spread: 0.4, first: 0.3, fork: 0.32, lean: 0.03, side: 0.2, n: 8, girth: 0.034, twin: 1 }, // two heads
    ][habit],
    { high: 0.62, under: 0.24, hang: 0.34, rough: 0.32, tilt: 0.55, long: 1, size: 0.86, crook: 0.04 },
  );
  return {
    leaf: ["#1d2d18", "#38552a", "#5b7a35", "#8b9a48"],
    autumn: ["#551811", "#96301a", "#c25a28", "#d98f42"],
    bark: barky(["#3d342e", "#5b4d42", "#73665a"]),
    dab: 0.52,
    wide: 0.78,
    body: 0.74,
    rim: 0.68,
    lift: 0.25,
    droop: 0.25,
    stray: 0.5,
    relief: 0.1,
    lumps: 9,
    hem: 0.34,
    bodies: 0.62,
    layered: 1.3,
  };
}

function poplar(g: Grow, habit: number): Style {
  const { h } = g,
    H = [
      { spread: 0.1, first: 0.08, lean: 0.01, fat: 0.45, gaps: 0.02 }, // a flame
      { spread: 0.13, first: 0.05, lean: 0.015, fat: 0.35, gaps: 0.04 }, // stout, feathered to the foot
      { spread: 0.085, first: 0.16, lean: 0.03, fat: 0.5, gaps: 0.08 }, // slim, on a bare foot
      { spread: 0.12, first: 0.12, lean: 0.02, fat: 0.55, gaps: 0.24, dead: 1 }, // old: gaps, and a dead top
      { spread: 0.085, first: 0.08, lean: 0.015, fat: 0.42, gaps: 0.04, twin: 1 }, // two grown as one
      { spread: 0.12, first: 0.1, lean: 0.08, fat: 0.6, gaps: 0.06 }, // leaning from the wind, heavy above
    ][habit] as { spread: number; first: number; lean: number; fat: number; gaps: number; dead?: number; twin?: number },
    to = g.r(0, TAU),
    r0 = h * 0.018;
  for (let st = 0; st < (H.twin ? 2 : 1); st++) {
    const hh = h * (st ? 0.84 : 1),
      S = H.spread * hh,
      d = azel(to + st * Math.PI, 0),
      foot = mul(d, H.twin ? S * 0.45 : 0),
      end = add(add(foot, mul(d, (H.lean + (H.twin ? 0.03 : 0)) * hh)), [0, hh * (H.dead ? 0.95 : 0.9), 0]),
      l0 = g.trunk([foot, add(mix(foot, end, 0.5), [g.r(-0.01, 0.01) * h, 0, g.r(-0.01, 0.01) * h]), end], r0, r0 * 0.16, { flare: 0.6, taper: 0.9 }),
      n = H.twin ? 20 : 34;
    for (let i = 0; i < n; i++) {
      if (g.R() < H.gaps) continue;
      const u = (i + 0.4) / n,
        s = lerp(H.first + 0.05, H.dead ? 0.86 : 0.97, u),
        // a flame: narrow at the foot, widest at `fat`, drawn to a point
        w = u < H.fat ? lerp(0.62, 1, Math.sin((u / H.fat) * 1.57)) : Math.max(0.12, Math.cos(((u - H.fat) / (1 - H.fat)) * 1.45) ** 0.8),
        az = i * 2.4 + to + g.r(-0.3, 0.3),
        out = azel(az, 0),
        b = at(l0, s).p,
        R = S * (0.34 + 0.3 * w) * g.j(0.18),
        c = add(b, add(mul(out, S * w * 0.62 * g.j(0.16)), [0, hh * 0.03, 0])),
        // boughs stand up along the stem: a mass on edge, its face outward, long the way it climbs
        m = g.mass(c, R, { up: norm(add(out, [0, 0.28, 0])), out: norm(add(UP, mul(out, 0.12))), long: 2 * g.j(0.18), high: 0.62, under: 0.5, hang: 0, shade: g.r(-0.8, 0.8), rough: 0.26, wind: 0.4 + 0.3 * u });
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
  return {
    leaf: ["#1f2e19", "#3f5a29", "#67823a", "#9aa551"],
    autumn: ["#5a4214", "#9a7420", "#cba033", "#e0c25c"],
    bark: barky(["#5a554b", "#7b766a", "#938e80"]),
    dab: 0.66,
    wide: 0.5,
    body: 0.78,
    rim: 0.6,
    lift: 0.5,
    droop: -0.7,
    stray: 0.35,
    twist: 0.9,
    form: 0.26,
    hem: 0.2,
    bodies: 0.62,
    lumps: 9,
    puff: [0.16, 0.34],
    whole: 0.35,
  };
}

function willow(g: Grow, habit: number): Style {
  const { h } = g,
    H = [
      { spread: 0.56, fork: 0.32, lean: 0.03, side: 0.1, n: 9, girth: 0.05, hang: 1 }, // a full weeping dome
      { spread: 0.54, fork: 0.36, lean: 0.26, side: 0.5, n: 8, girth: 0.05, hang: 1.1 }, // leaning out, as they do over water
      { spread: 0.5, fork: 0.26, lean: 0.06, side: 0.2, n: 7, girth: 0.07, hang: 0.8, dead: 1 }, // old and thick, a limb gone
      { spread: 0.4, fork: 0.3, lean: 0.03, side: 0.05, n: 11, girth: 0.075, hang: 0, poll: 1 }, // pollarded: a burst of rods from a squat bole
      { spread: 0.44, fork: 0.44, lean: 0.05, side: 0.15, n: 9, girth: 0.04, hang: 1.25 }, // tall, its curtains long
      { spread: 0.6, fork: 0.2, lean: 0.04, side: 0.25, n: 9, girth: 0.055, hang: 0.9 }, // low and wide
    ][habit] as { spread: number; fork: number; lean: number; side: number; n: number; girth: number; hang: number; dead?: number; poll?: number },
    S = H.spread * h,
    to = g.r(0, TAU),
    d = azel(to, 0),
    r0 = H.girth * h,
    top = add(mul(d, H.lean * h), [0, H.fork * h, 0]),
    trunk = g.trunk([[0, 0, 0], add(mul(d, H.lean * h * 0.35), [g.r(-0.02, 0.02) * h, H.fork * h * 0.5, g.r(-0.02, 0.02) * h]), top], r0, r0 * (H.poll ? 1.05 : 0.72), { flare: 0.7, n: 8 }),
    veil = (c: V3, r: number, out: V3, sh: number, k: number) => {
      // curtains end above the ground, not all at one height
      const drop = H.poll ? r * 0.3 : Math.min(h * 0.36 * H.hang * k * g.j(0.25), c[1] - h * g.r(0.05, 0.14));
      return g.mass(c, r, { up: norm(add(UP, mul(out, 0.22))), out, long: 1.15, high: 0.62, under: -0.12, hang: Math.max(0.3, drop / r), shade: sh, rough: 0.24, wind: 0.85 });
    };
  if (H.poll) {
    // knuckles, and rods that stand up and out from them
    for (let i = 0; i < 3; i++) g.limb(trunk, 0.97, add(top, add(mul(azel(to + i * 2.1, 0), r0 * 1.2), [0, r0 * 0.7, 0])), { r: r0 * 0.7, end: r0 * 0.6, level: 1, n: 3 });
    for (let i = 0; i < H.n + 5; i++) {
      const u = (i + 0.5) / (H.n + 5),
        out = azel(i * 2.4 + to, 0),
        e = add(top, add(mul(out, S * 0.95 * Math.sqrt(1 - u) * g.j(0.15)), [0, h * lerp(0.28, 0.6, u) * g.j(0.1), 0])),
        l = g.limb(trunk, 0.98, e, { r: r0 * 0.2, end: 0.03, up: -0.1, along: 0.9, crook: 0.03 }),
        R = S * 0.3 * g.j(0.2);
      g.mass(e, R, { up: norm(add(out, [0, 1.1, 0])), out: norm(add(out, [0, 0.4, 0])), long: 1.2, high: 0.55, under: 0.3, hang: 0.3, shade: g.r(-0.7, 0.8), rough: 0.3, wind: 0.75 });
      g.mass(at(l, 0.72).p, R * 0.8, { out, long: 1.2, high: 0.6, under: 0.3, hang: 0.4, shade: g.r(-1, 0.1), rough: 0.3, wind: 0.6 });
    }
  } else {
    for (let i = 0; i < H.n; i++) {
      const u = (i + 0.4) / H.n,
        az = i * 2.4 + to + g.r(-0.3, 0.3),
        out = azel(az, 0),
        rho = S * lerp(0.82, 0.18, u ** 1.3) * g.j(0.12) * toward(az, to, H.side),
        e = add(top, add(mul(out, rho), [0, h * lerp(0.26, 0.58, u) * g.j(0.08) * (0.9 / (0.6 + H.fork)), 0])),
        // limbs climb, then arch right over
        l = g.limb(trunk, lerp(0.8, 0.99, u), e, { r: r0 * 0.42, end: r0 * 0.08, up: -0.75, along: 0.6, crook: 0.05 }),
        R = S * g.r(0.22, 0.3),
        side = cross(UP, out),
        sh = g.r(-0.6, 0.7);
      if (H.dead && i === 2) {
        antler(g, trunk, 0.9, add(top, add(mul(out, S * 0.5), [0, h * 0.3, 0])), r0 * 0.3);
        continue;
      }
      veil(e, R, out, sh, lerp(1.25, 0.6, u));
      for (const k of [-1, 1]) g.hold(veil(add(at(l, 0.86).p, add(mul(side, k * R * g.r(1, 1.35)), [0, R * g.r(-0.1, 0.4), 0])), R * g.r(0.7, 0.95), norm(add(out, mul(side, k * 0.7))), sh + g.r(-0.5, 0.4), lerp(1.2, 0.5, u) * g.r(0.7, 1.1)), { r: r0 * 0.09, from: [l] });
      veil(add(at(l, 0.52).p, [0, R * 0.55, 0]), R * 0.95, out, sh - 0.5, 0.55);
    }
    g.hold(veil(add(top, [0, h * (0.92 - H.fork), 0]), S * 0.3, d, 0.5, 0.4), { r: r0 * 0.24, from: [trunk] });
  }
  return {
    leaf: ["#2a391e", "#4e672d", "#7b8f42", "#aab063"],
    autumn: ["#5a4a16", "#8f7a26", "#bda23c", "#d6c468"],
    bark: barky(["#3e362c", "#5c5142", "#726650"]),
    dab: H.poll ? 0.6 : 0.85,
    wide: 0.24,
    body: 0.9,
    veil: true,
    arms: H.poll ? 4 : 0,
    lift: 0.06,
    droop: H.poll ? -0.2 : 1.1,
    stray: 0.22,
    twist: 1.3,
    rim: 0.55,
    relief: 0.16,
    form: 0.24,
    hem: 0.3,
    puff: [0.08, H.dead ? 0.16 : 0.02],
    bodies: 0.55,
    lumps: 9,
    whole: 0.4,
  };
}

/** How each kind grows, and the heights Vista grows it to (`TREE_KINDS`, by the same names). */
export const GROWN: Record<string, [Grower, [number, number]]> = {
  oak: [oak, [13, 21]],
  pine: [pine, [13, 22]],
  spruce: [spruce, [17, 30]],
  birch: [birch, [12, 19]],
  acacia: [acacia, [6, 11]],
  beech: [beech, [18, 28]],
  fir: [fir, [15, 26]],
  larch: [larch, [16, 28]],
  poplar: [poplar, [18, 30]],
  willow: [willow, [9, 15]],
  maple: [maple, [11, 17]],
};
/** The painted trees: `PAINTED.oak(seed, { detail })`, detail 2 near, 1 middle, 0 far. */
export const PAINTED: Record<string, Model> = Object.fromEntries(Object.entries(GROWN).map(([name, [grow, height]]) => [name, painted(grow, height)]));
