// A giant of the forest that has fallen across a gorge, and is the way over it: along x, its middle over the middle of the gorge, y 0 the ground on both
// sides. It lies sunk in the rims, so that one walks up to it, and it is round as it grew, with a trodden line along its crown. How high that is, a place for a place: `giantWay`.
import { Mesh, UP, add, along, clamp, hex, len, lerp, mix, mul, norm, rng, smooth, sub, tone, tube, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import { breaks, built, stick, yard, type Yard } from "./painted-homes";
import { chunk, colours, curve, dab, facet, h1, mottle, r_, type Rand } from "./painted-kit";
import type { Model } from "./types";

/** From rim to rim, and how much more of it lies on each side (m). */
const SPAN = 34,
  LIES = 5,
  /** Half the trodden line, and how high it is over the rims. */
  HALF = 0.28,
  HIGH = 1.3;
/** The way over it: its height at x, metre for metre, and the same told every 2 m from `from` on; `half`: half its width. Outside of it the ground is at 0. */
export function giantWay(span = SPAN) {
  const e = span / 2 + LIES,
    ease = (t: number) => 0.5 * clamp(t) + 0.5 * smooth(0, 1, t),
    y = (x: number) => (HIGH + 0.14 * Math.cos((x / e) * 1.5) + 0.03 * Math.sin(x * 0.7)) * ease((x + e + 5) / 4.8) * ease((e + 0.6 - x) / 5.2),
    from = -2 * Math.ceil((e + 5) / 2);
  return { from, to: e + 0.6, step: 2, half: HALF, at: y, ys: Array.from({ length: Math.ceil((e + 0.6 - from) / 2) + 1 }, (_, i) => Math.round(y(from + 2 * i) * 100) / 100) };
}

const BARK = colours("#46342a", "#6b4d37", "#8d6a4a"),
  MOSS = colours("#40592a", "#62823a", "#8fa850"),
  WOOD = colours("#7d6549", "#a08562", "#bda680"),
  EARTH = colours("#4a392b", "#6a523c", "#87704f");

/** A young spruce, `h` high, its boughs short on the side of the way. */
function sapling(Y: Yard, R: Rand, c: V3, h: number, off: number) {
  const top = along(c, UP, h, [0.06, 0, off], h * 0.08),
    n = [2, 4, 9][Y.detail],
    leaf = colours("#27452f", "#3e6538", "#6d8c4a");
  if (Y.detail) stick(Y, c, along(c, sub(top, c), 0.9), h * 0.022, h * 0.006, hex("#5b4634"), { sides: [3, 3, 5][Y.detail] });
  for (let i = 0; i < n; i++) {
    const t = lerp(0.12, 0.9, i / (n - 1)),
      p = mix(c, top, t),
      r = h * 0.3 * (1 - t) ** 0.8 + 0.05,
      k = [4, 5, 7][Y.detail];
    for (let j = 0; j < k; j++) {
      const a = (j / k) * TAU + i * 1.1 + R() * 0.4,
        d = azel(a, 0),
        reach = r * (0.8 + 0.4 * R()) * (d[2] * off < 0 ? 1 + 0.55 * d[2] * off : 1),
        tip = along(p, d, reach, UP, -0.32 * reach),
        s: V3 = [-d[2], 0, d[0]],
        cs = [ramp(leaf, 0.12 + 0.3 * t), ramp(leaf, 0.5 + 0.4 * R())];
      dab(Y.leaf, along(p, UP, 0.05 * h), tip, s, r * [1.5, 1.1, 0.8][Y.detail], norm(along(UP, d, 0.6)), cs[0], cs[1], 0.05, 0.12, 0.9);
      if (Y.detail === 2) for (const q of [-1, 1]) dab(Y.leaf, along(p, d, 0.35 * reach, UP, -0.02 * h), along(tip, s, q * 0.5 * reach, UP, 0.05 * reach), d, r * 0.4, norm(along(UP, s, 0.5 * q)), cs[0], tone(cs[1], 1.05), 0.05, 0.14, 0.9);
    }
  }
  dab(Y.leaf, mix(c, top, 0.8), along(top, UP, 0.02 * h), [1, 0, 0], h * 0.07, norm([0.3, 0.8, 0.4]), leaf[1], leaf[2], 0.1, 0.16);
}
/** Ferns, hanging over a little. */
function ferns(Y: Yard, R: Rand, c: V3, s: number, off: number) {
  const n = [0, 5, 10][Y.detail];
  for (let i = 0; i < n; i++) {
    const a = (off > 0 ? 0 : Math.PI) + 1.57 + (i / Math.max(1, n - 1) - 0.5) * 4 * (off > 0 ? -1 : 1),
      d = azel(a, 0),
      L = s * r_(R, 0.7, 1.15),
      k = along(c, d, 0.5 * L, UP, 0.55 * L),
      tip = along(c, d, 1.05 * L, UP, 0.2 * L),
      side: V3 = [-d[2], 0, d[0]],
      g = mix(hex("#4a7030"), hex("#86a246"), R());
    // two strokes, the second from where the first is broadest
    dab(Y.leaf, k, c, side, 0.3 * L, norm(along(UP, d, 0.3)), g, tone(g, 0.6), 0.06, 0);
    dab(Y.leaf, k, tip, side, 0.3 * L, norm(along(UP, d, 0.8)), g, tone(g, 1.12), 0.06, 0.16);
  }
}

const giant: Model = (seed, P) => {
  const Y = yard(seed, P),
    { m, detail, ph } = Y,
    R = rng(seed * 1213 + 29),
    span = Number(P.span ?? SPAN),
    W = giantWay(span),
    e = span / 2 + LIES,
    /** The stem: how thick, and where its middle is; it goes on level where the way comes down through it at the far end. */
    girth = (x: number) => lerp(1.5, 1.24, clamp((x + e) / (2 * e))) + 0.55 * Math.exp(-(x + e) / 1.1),
    lie = (x: number) => HIGH + 0.14 * Math.cos((x / e) * 1.5) + 0.03 * Math.sin(x * 0.7) - girth(Math.max(x, -e + 5)),
    /** How it swells and sinks: slow, and never along a line. */
    bump = (x: number, a: number) => 0.06 * Math.sin(x * 1.25 + 2 * a + ph) * Math.sin(x * 0.57 - 3 * a + ph * 2) + 0.045 * Math.sin(x * 2.6 - a * 1.3 + ph * 3) * Math.sin(a * 4 + x * 0.9),
    /** A place on it: `a` round from the crown (0) to its underside (PI), towards +z; `off` over the bark (m). Round, but for the end where it broke and slopes down. */
    on = (x: number, a: number, off = 0): V3 => {
      const g = girth(x),
        c = lie(x),
        k = Math.cos(a),
        s = Math.sin(a),
        b = 1 + bump(x, a) * smooth(0.25, 0.7, Math.abs(a)) + off / g;
      return [x, c + k * (k > 0 ? Math.max(0.02, W.at(x) - c) : g) * b, s * g * b];
    },
    /** How it looks up there: 1 the crown, 0 the side, -1 the underside. */
    rise = (p: V3) => (p[1] - lie(p[0])) / girth(p[0]),
    hump = (x: number, z: number) => lie(x) + Math.max(0.02, W.at(x) - lie(x)) * Math.sqrt(Math.max(0.02, 1 - (z / girth(x)) ** 2)),
    broken = (x: number) => smooth(e - 4.6, e - 2.4, x),
    /** Where moss lies: over the shoulders, running down the sides in uneven tongues, thin where people walk. */
    mossy = (x: number, a: number) => {
      const q = Math.sin(x * 0.83 + a * 0.9 + ph) * Math.sin(x * 0.31 - a * 1.7 + ph * 1.7),
        t = Math.sin(x * 2.3 + ph * 2.1 + Math.sin(a * 2 + x * 0.4)) * Math.sin(x * 0.97 + ph),
        path = smooth(0.34, 0.12, Math.abs(a) * (1 + 0.5 * q));
      return clamp(smooth(-0.35, 0.45, Math.cos(a) - 0.12 + 0.55 * q + 0.38 * t) * (1 - path * smooth(-0.55, 0.1, q + 0.3 * t)) * (1 - broken(x)));
    },
    rounds: number[] = [[0.8, 1.6, 2.5], [0.25, 0.7, 1.2, 1.75, 2.4], [0.17, 0.4, 0.68, 1, 1.35, 1.72, 2.1, 2.55]][detail],
    as = [...rounds.map((a) => -a).reverse(), 0, ...rounds, Math.PI],
    xs = breaks(-e + 0.1, e + 0.5, [5.5, 2, 0.95][detail], [e - 4.6]);
  const skin = (p: V3, a: number): V3 => {
      const q = Math.sin(p[0] * 0.9 + a * 1.9 + ph) * Math.sin(p[0] * 0.37 - a * 2.3 + ph * 1.7),
        up = rise(p),
        path = smooth(0.4, 0.14, Math.abs(a)),
        // (it is dark between the plates of its bark, and lighter where it is trodden)
        bark = mix(ramp(BARK, 0.26 + 0.22 * q + 0.12 * up), ramp(EARTH, 0.62 + 0.4 * q), 0.75 * path),
        moss = ramp(MOSS, 0.38 + 0.3 * q + 0.2 * Math.sin(p[0] * 2.1 + a * 5 + ph)),
        torn = broken(p[0]) * smooth(-0.35, 0.1, up);
      return tone(mix(mix(bark, moss, 0.94 * mossy(p[0], a)), ramp(WOOD, 0.45 + 0.5 * (h1(a * 7.3 + ph) - 0.3)), torn), mottle(p, 1.4, ph) * lerp(0.7, 1, smooth(-1, 0.1, up)));
    },
    out = (x: number, a: number): V3 => {
      const d = 0.12,
        t = sub(on(x, a + d), on(x, a - d)),
        l = sub(on(x + 0.4, a), on(x - 0.4, a));
      const n = norm([l[1] * t[2] - l[2] * t[1], l[2] * t[0] - l[0] * t[2], l[0] * t[1] - l[1] * t[0]]);
      return n[1] * Math.cos(a) + n[2] * Math.sin(a) < 0 ? mul(n, -1) : n;
    },
    shade = (p: V3) => lerp(0.45, 0.98, smooth(-1, 0.3, rise(p)));
  // its round, each ring a little turned against the next, so that nothing runs along it in a line
  const ring = xs.map((x, i) =>
    as.map((a0, k) => {
      const a = a0 === 0 || a0 === Math.PI ? a0 : a0 + 0.13 * (h1(i * 3.7 + k * 5.1 + ph) - 0.5) * Math.min(1, Math.abs(a0) * 2),
        p = on(x, a, broken(x) && Math.abs(a) < 1.4 && a ? -0.16 * broken(x) * h1(k * 3.1 + Math.floor(i / 2) * 1.7) : 0);
      return m.v(p, skin(p, a), out(x, a), 0, shade(p));
    }),
  );
  for (let i = 0; i + 1 < xs.length; i++)
    for (let k = 0; k < as.length; k++) {
      const q = (k + 1) % as.length;
      if (Math.abs(xs[i]) > span / 2 + 1.5 && Math.cos(as[k]) < -0.4 && Math.cos(as[q]) < -0.4) continue; // in the ground
      m.tri(ring[i][k], ring[i + 1][k], ring[i + 1][q]);
      m.tri(ring[i][k], ring[i + 1][q], ring[i][q]);
    }
  // its bark: long plates with dark between them, no two alike, thick here and fallen away there
  for (let i = 0; i < [0, 280, 1350][detail]; i++) {
    const x = r_(R, -e + 0.6, e - 3.4),
      a = r_(R, 0.34, 2.75) * (i % 2 ? 1 : -1),
      thick = Math.sin(x * 0.71 + a * 2.1 + ph * 1.3) * Math.sin(x * 0.29 - a * 1.4 + ph);
    if (R() < 0.25 - 0.45 * thick || R() < 1.15 * mossy(x, a) || (Math.abs(x) > span / 2 + 1 && Math.abs(a) > 2)) continue;
    const L = r_(R, 0.35, 0.8) * (1 + 0.9 * R() ** 2) * [1, 1.7, 1][detail],
      w = (r_(R, 0.055, 0.13) * [1, 1.8, 1][detail]) / 1.4,
      slant = r_(R, -0.09, 0.09),
      lift = r_(R, 0.015, 0.045),
      u = r_(R, 0.25, 0.6),
      ps = [on(x - 0.5 * L, a - slant, 0.004), on(x + (u - 0.62) * L, a + w * r_(R, 0.7, 1.2), lift), on(x + 0.5 * L, a + slant, 0.004), on(x + (u - 0.3) * L, a - w * r_(R, 0.7, 1.2), lift)],
      c = tone(mix(ramp(BARK, r_(R, 0.5, 1)), hex("#9a8c78"), 0.5 * R()), lerp(0.75, 1.12, smooth(-1, 0.2, Math.cos(a))));
    facet(m, ps, out(x, a), (_, k) => tone(c, [0.86, 1.08, 0.94, 0.8][k]), shade(ps[1]), 1.2);
  }
  // moss: thick where it lies, in short strands that hang down, of the colour of what they grow from
  for (let i = 0; i < [0, 300, 1700][detail]; i++) {
    const x = r_(R, -e + 0.5, e - 3.6),
      a = r_(R, 0.16, 2.1) * (i % 2 ? 1 : -1),
      f = mossy(x, a);
    if (f < 0.42) continue;
    const L = r_(R, 0.12, 0.3) * (1 + 1.4 * R() ** 4) * [1, 1.8, 1][detail],
      to = a + (Math.sign(a) * L) / 1.4,
      p = on(x, a, 0.035),
      g = tone(skin(on(x, a), a), r_(R, 0.86, 1.16) * (f < 0.75 ? 0.92 : 1));
    dab(m, p, on(x + r_(R, -0.1, 0.1), to, 0.012), [1, 0, 0], L * r_(R, 0.35, 0.7), out(x, a), g, tone(g, 0.86), 0, 0, shade(p));
  }
  // what stands up where it broke: splinters, beside the way
  for (let i = 0; i < [2, 5, 12][detail]; i++) {
    const s = i % 2 ? 1 : -1,
      x = e - r_(R, 0.6, 4.4),
      z = s * r_(R, 0.55, 1.05),
      y = hump(x, z) - 0.25,
      h = r_(R, 0.5, 1.25);
    for (const [d, k] of [[[1, 0, 0], 1], [[0, 0, 1], 0.85]] as [V3, number][]) dab(m, [x, y, z], [x + r_(R, 0.1, 0.5), y + h, z + s * 0.1], d, 0.34, norm([0.2, 0.4, s]), tone(WOOD[0], k), tone(WOOD[2], k));
  }

  // ---- its roots, torn out with the ground they held, stand on both sides of the way
  const c: V3 = [-e, lie(-e + 5) + 0.1, 0],
    K = [9, 14, 26][detail],
    face = (s: number, ring: number, side: number): V3 => {
      const a = lerp(lerp(0.74, 0.42, ring), TAU - lerp(0.74, 0.42, ring), s),
        by = Math.min(s, 1 - s),
        r = lerp(1.1, (2.85 + 0.35 * Math.sin(s * 19 + ph) + 0.3 * Math.sin(s * 41 + ph * 2)) * lerp(0.64, 1, smooth(0, 0.16, by)), ring),
        k = Math.round(s * 100) + ring * 7;
      const thick = side * lerp(0.62, 0.24, ring ** 2);
      return [c[0] + thick - 0.15 + 0.34 * (h1(k * 1.3 + side + ph) - 0.5), c[1] + Math.cos(a) * r, Math.sin(a) * r];
    },
    soil = (k: number) => (p: V3) => tone(mix(ramp(EARTH, 0.45 + 0.4 * Math.sin(p[1] * 3.1 + ph) * Math.sin(p[2] * 2.7 + p[1]) + 0.3 * (h1(k * 2.3 + ph) - 0.5)), MOSS[1], 0.75 * smooth(1.7, 2.6, p[1] + 0.5 * Math.sin(p[2] * 5))), mottle(p, 0.8, ph));
  for (let k = 0; k < K; k++) {
    const [a, b] = [k / K, (k + 1) / K],
      rings = [[0, 1], [0, 0.55, 1], [0, 0.4, 0.75, 1]][detail];
    if (face(a, 1, -1)[1] < -0.4 && face(b, 1, -1)[1] < -0.4) continue;
    for (let j = 0; j + 1 < rings.length; j++)
      for (const s of [-1, 1]) facet(m, [face(a, rings[j], s), face(a, rings[j + 1], s), face(b, rings[j + 1], s), face(b, rings[j], s)], [s, 0, 0], soil(k * 5 + j), s < 0 ? 0.85 : 0.7, 0.3);
    const o = sub(mul(add(face(a, 1, 1), face(b, 1, 1)), 0.5), c);
    facet(m, [face(a, 1, -1), face(a, 1, 1), face(b, 1, 1), face(b, 1, -1)], [0, o[1], o[2]], soil(k + 90), 0.95, 0.3);
  }
  // (the two sides of the gap one goes through)
  for (const s of [0, 1]) facet(m, [face(s, 0, -1), face(s, 1, -1), face(s, 1, 1), face(s, 0, 1)], [0, 0, s ? 1 : -1], soil(70 + s), 0.7);
  const roots = [9, 13, 20][detail];
  for (let i = 0; i < roots; i++) {
    const s = (i + 0.5) / roots,
      a = lerp(0.62, TAU - 0.62, s) + 0.12 * (R() - 0.5),
      d: V3 = [0, Math.cos(a), Math.sin(a)],
      L = r_(R, 2.9, 4.4) * (i % 3 ? 1 : 1.15),
      r = r_(R, 0.16, 0.34),
      t: V3 = [0, -d[2], d[1]],
      bow = r_(R, -0.5, 0.5),
      from: V3 = [c[0] - 0.35, c[1] + d[1] * 1.1, d[2] * 1.1];
    if (c[1] + d[1] * L < -0.6) continue;
    // (never over the way)
    const end = along(from, d, L - 1.1, t, bow, [-1, 0, 0], r_(R, 0, 0.9));
    if (Math.abs(end[2]) < 1.35 && end[1] > 0) end[2] = 1.35 * Math.sign(d[2]);
    const mid = along(mix(from, end, 0.55), t, -bow * 0.7, [-1, 0, 0], 0.22),
      n = [2, 4, 8][detail],
      p = Array.from({ length: n + 1 }, (_, k) => curve([from, mid, end], k / n)),
      line = { p, r: p.map((_, k) => r * (1 - 0.86 * (k / n)) * (detail ? 1 : 1.3)), w: p.map(() => 0) },
      tint = r_(R, 0.8, 1.15),
      bark = (_i: number, k: number, q: V3) => tone(mix(ramp(BARK, 0.6 + 0.4 * Math.sin(k * 2.1 + i)), EARTH[2], 0.25), tint * mottle(q, 0.7, ph));
    tube(m, line, [3, 4, 7][detail], bark, { open: 0.85 });
    if (detail) for (let j = 0; j < (detail === 2 ? 3 : 1); j++) {
      const u = 0.45 + 0.18 * j,
        b = curve([from, mid, end], u),
        q = along(b, d, r_(R, 0.4, 0.9), t, (j % 2 ? -1 : 1) * r_(R, 0.4, 0.8), [-1, 0, 0], r_(R, 0, 0.4));
      if (Math.abs(q[2]) < 1.2 && q[1] > 0) continue;
      tube(m, { p: [b, along(mix(b, q, 0.5), t, 0.1), q], r: [r * 0.42, r * 0.28, r * 0.08], w: [0, 0, 0] }, detail === 2 ? 5 : 3, bark, { open: 0.85 });
    }
  }
  for (let i = 0; i < [0, 4, 11][detail]; i++) {
    const p = face((i * 0.618 + 0.1) % 1, 0.3 + 0.6 * h1(i * 3.3), -1);
    if (p[1] > 0) chunk(m, along(p, [-1, 0, 0], 0.03), [0.14, 0.12 + 0.12 * h1(i), 0.16], i * 3.1 + ph, tone(hex("#84817a"), 0.85 + 0.3 * h1(i * 2)), detail === 1);
  }

  // ---- the ground that has slid down before them, over which one goes up
  const us = breaks(-e - 5, -e + 0.7, [2.9, 1.4, 0.7][detail]),
    vs = [[-1, 0, 1], [-1, -0.55, -0.22, 0.22, 0.55, 1], [-1, -0.75, -0.5, -0.3, -0.12, 0.12, 0.3, 0.5, 0.75, 1]][detail],
    bank = (x: number, v: number): V3 => {
      const h = W.at(x),
        w = 1.15 + 1.9 * h,
        t = smooth(1, 0.3, Math.abs(v)),
        rough = detail === 2 ? 0.14 * (h1(x * 3.1 + v * 7.7 + ph) - 0.5) * smooth(0.3, 0.6, Math.abs(v)) : 0;
      return [x + (Math.abs(v) > 0.4 ? rough * 2 : 0), -0.25 + (h + 0.25) * t + rough + (Math.abs(v) < 0.3 ? 0 : 0), v * w * (1 + 0.12 * Math.sin(x * 1.9 + ph))];
    };
  for (let i = 0; i + 1 < us.length; i++)
    for (let j = 0; j + 1 < vs.length; j++) {
      const v = Math.abs(vs[j] + vs[j + 1]) / 2;
      facet(m, [bank(us[i], vs[j]), bank(us[i + 1], vs[j]), bank(us[i + 1], vs[j + 1]), bank(us[i], vs[j + 1])], UP, (p) => tone(mix(ramp(EARTH, 0.72 + 0.2 * Math.sin(p[0] * 2.7 + p[2] * 3.9 + ph)), ramp(MOSS, 0.5 + 0.35 * Math.sin(p[0] * 2.1 + ph) * Math.sin(p[2] * 2.9 + p[0]) + 0.08 * h1(i * 1.7 + j * 2.9)), smooth(0.16, 0.42, v + 0.1 * Math.sin(p[0] * 3.3))), mottle(p, 0.9, ph)), 0.95, 0.4);
    }

  // ---- limbs broken off short
  [[-0.62, 1, 0.9], [-0.3, -1, 0.35], [-0.02, 1, 0.1], [0.24, -1, 0.75], [0.44, 1, 0.5], [0.6, -1, 0.2]].forEach(([u, s, el], i) => {
    if (!detail && i % 2) return;
    const x = u * e,
      r = girth(x),
      d = norm([0.55 + 0.2 * Math.sin(i * 2 + ph), Math.sin(el * 0.9), s * Math.cos(el * 0.9)]),
      from: V3 = [x, lie(x) + d[1] * r * 0.8, d[2] * r * 0.8],
      L = r_(R, 0.9, 2.6),
      q = r_(R, 0.2, 0.32),
      end = along(from, d, L + 0.3, UP, 0.12 * L),
      bark = (_i: number, k: number, p: V3) => tone(mix(ramp(BARK, 0.5 + 0.35 * Math.sin(k * 2.3 + i)), MOSS[1], 0.7 * smooth(0.1, 0.8, Math.sin((k / [4, 5, 8][detail]) * TAU + 0.6))), mottle(p, 0.7, ph));
    tube(m, { p: [from, along(mix(from, end, 0.5), UP, 0.06 * L), end], r: [q * 1.25, q, q * 0.8], w: [0, 0, 0] }, [4, 5, 8][detail], bark, { open: 0.85, capColour: WOOD[1], capRim: WOOD[0] });
  });

  // ---- what lives on it: young trees and ferns at its shoulders, moss hanging from its sides
  const beside = (x: number, s: number, z = 0.95): V3 => [x, hump(x, z) - 0.07, s * z];
  [[-0.72, -1, 2.3], [-0.5, 1, 1.5], [-0.42, 1, 2.6], [-0.1, -1, 1.7], [0.12, 1, 1.2], [0.36, -1, 2.5], [0.42, -1, 1.4], [0.66, 1, 2]].forEach(([u, s, h], i) => sapling(Y, R, beside((u + 0.05 * Math.sin(i * 3 + ph)) * e, s), h * r_(R, 0.85, 1.15), s));
  for (let i = 0; i < 22; i++) ferns(Y, R, beside(lerp(-0.92, 0.76, (i + R() * 0.7) / 22) * e, i % 2 ? 1 : -1, r_(R, 0.8, 1.15)), r_(R, 0.45, 0.8), i % 2 ? 1 : -1);
  // (over the gorge they hang below the rims: leaves are lifted to a model's own ground otherwise, and all these ended in one line along its side)
  Y.leaf.aloft = true;
  // in beards, a few and none like the next: longest somewhere near their middle, ragged, from where its side turns under
  for (let i = 0; i < [5, 8, 11][detail]; i++) {
    const s = R() < 0.5 ? 1 : -1,
      wide = 0.5 + 2.2 * R() ** 1.6,
      x0 = clamp((((i + 0.8 * R()) / [5, 8, 11][detail]) * 1.7 - 0.85) * e, -span / 2 + 1.4, span / 2 - 1.4),
      a0 = r_(R, -0.75, -0.35),
      long = r_(R, 0.5, 1.7) * (0.6 + 0.3 * wide),
      peak = r_(R, 0.25, 0.75),
      n = Math.max(3, Math.round((wide * [3, 7, 15][detail]) / (0.7 + 0.3 * wide)));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.7 * R()) / n,
        x = x0 + (t - 0.5) * wide,
        a = a0 + 0.5 * (R() - 0.5),
        p: V3 = [x, lie(x) + Math.sin(a) * girth(x) * 0.97, s * Math.cos(a) * girth(x) * 0.97],
        L = long * (0.3 + 0.7 * Math.max(0, 1 - Math.abs(t - peak) * 1.5)) * r_(R, 0.4, 1.1),
        w = [0.42, 0.26, 0.2][detail] * r_(R, 0.7, 1.25),
        g = tone(ramp(MOSS, 0.05 + 0.4 * R()), 0.74),
        sway = r_(R, -0.06, 0.06) * L;
      // (broad at its root, and thinning out from its upper half on)
      dab(Y.leaf, p, along(p, UP, -0.62 * L, [1, 0, 0], sway), [1, 0, 0], w, norm([0, 0.25, s]), tone(g, 0.8), g, 0.04, 0.3, 0.9);
      if (detail) dab(Y.leaf, along(p, UP, -0.3 * L, [1, 0, 0], 0.3 * sway), along(p, UP, -L, [1, 0, 0], 1.5 * sway), [1, 0, 0], w * 0.6, norm([0, 0.35, s]), g, tone(g, 1.12), 0.02, 0.2, 0.9);
    }
  }
  return built(Y, [0, 0], 0);
};

export const GIANT_BUDGET: Record<string, number[]> = { giant: [560, 2200, 9000] };
export const GIANT: Record<string, Model> = { giant };
