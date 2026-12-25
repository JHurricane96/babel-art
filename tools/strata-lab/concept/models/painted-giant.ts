// A giant of the forest that has fallen across a gorge, and is the way over it: along x, its middle over the middle of the gorge, y 0 the ground on both
// sides. It lies sunk in the rims, so that one walks up to it; its top is worn flat where people go. How high that is, a place for a place: `giantWay`.
import { Mesh, UP, add, along, clamp, hex, len, lerp, mix, mul, norm, rng, smooth, sub, tone, tube, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import { breaks, built, stick, yard, type Yard } from "./painted-homes";
import { chunk, colours, curve, dab, facet, h1, mottle, r_, type Rand } from "./painted-kit";
import type { Model } from "./types";

/** From rim to rim, and how much more of it lies on each side (m). */
const SPAN = 34,
  LIES = 5,
  /** Half the walked strip, and how high it is over the rims. */
  HALF = 0.8,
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
    lie = (x: number) => HIGH + 0.14 * Math.cos((x / e) * 1.5) + 0.03 * Math.sin(x * 0.7) - Math.sqrt(girth(Math.max(x, -e + 5)) ** 2 - HALF ** 2),
    N = [8, 14, 30][detail],
    F = [2, 3, 6][detail], // over the flat
    xs = breaks(-e + 0.1, e + 0.5, [5.5, 2, 0.95][detail], [e - 4.6]),
    /** One round of it: over the flat from -z to +z, then down and about. */
    round = (x: number, i: number): V3[] => {
      const r = girth(x),
        c = lie(x),
        up = clamp((W.at(x) - c) / r, -0.98, 0.98),
        a0 = Math.asin(up),
        w = Math.cos(a0) * r,
        torn = smooth(e - 4.6, e - 2, x);
      return Array.from({ length: N }, (_, k): V3 => {
        if (k <= F) {
          const q = (k / F) * 2 - 1;
          // trodden a little lower in the middle; where it broke, in long steps of its own grain
          return [x, W.at(x) - 0.05 * (1 - q * q) + (detail && Math.abs(q) < 1 ? torn * 0.12 * (h1(k * 3.1 + Math.floor(i / 2) * 1.7) - 0.6) : 0), q * w];
        }
        const a = a0 - ((k - F) / (N - F)) * (Math.PI + 2 * a0),
          // its bark stands in long ridges, and here and there a plate of it has come away
          ridge = detail === 2 ? 0.045 * (k % 2 ? 1 : -1) * (0.5 + 1.1 * h1(k * 1.9 + Math.floor((i + k * 1.7) / 4) * 2.3)) + 0.03 * Math.sin(k * 1.7 + x * 0.5) : 0.02 * Math.sin(k * 2.1 + x * 0.5);
        return [x, c + Math.sin(a) * r * (1 + ridge), Math.cos(a) * r * (1 + ridge)];
      });
    },
    rounds = xs.map(round);
  const skin = (p: V3, n: V3, k: number, i: number): V3 => {
    const flat = k < F,
      q = Math.sin(p[0] * 0.9 + ph) * Math.sin(p[0] * 2.3 + p[2] * 1.9 + ph * 1.7),
      moss = ramp(MOSS, 0.46 + 0.4 * q + 0.22 * Math.sin(p[0] * 3.1 + p[1] * 4.7 + ph) * Math.sin(p[2] * 5.3 - p[0] * 1.3) + 0.1 * (h1(k * 2.7 + i * 1.3) - 0.5));
    if (flat) {
      const edge = Math.abs(p[2]) / HALF,
        torn = smooth(e - 4.6, e - 3, p[0]);
      return tone(mix(ramp(WOOD, 0.42 + 0.34 * (h1(k * 5.1) - 0.5) + 0.12 * (h1(k * 5.1 + Math.floor((i + k * 2.3) / 5)) - 0.5) + 0.16 * q + 0.3 * torn), moss, (1 - torn) * smooth(0.6, 1.02, edge + 0.22 * q)), mottle(p, 1.4, ph));
    }
    const bark = ramp(BARK, 0.5 + (k % 2 ? 0.22 : -0.22) * (detail === 2 ? 1 : 0.4) + 0.26 * (h1(k * 1.9 + Math.floor((i + k * 1.7) / 4) * 2.3) - 0.5)),
      // moss lies on what looks up, and hangs down from there in tongues
      over = smooth(0.0, 0.5, n[1] + 0.1 + 0.42 * q + 0.2 * Math.sin(p[0] * 4.1 + ph) * Math.sin(p[0] * 1.7 + 2 * p[1]));
    return tone(mix(bark, moss, 0.92 * over), mottle(p, 1.2, ph) * lerp(0.72, 1, smooth(-1, 0, n[1])));
  };
  for (let i = 0; i + 1 < xs.length; i++)
    for (let k = 0; k < N; k++) {
      const q = (k + 1) % N,
        ps = [rounds[i][k], rounds[i + 1][k], rounds[i + 1][q], rounds[i][q]],
        mid = mul(ps.reduce(add), 0.25),
        out: V3 = k < F ? UP : norm([0, mid[1] - lie(mid[0]), mid[2]]);
      if (ps.every((p) => p[1] < -0.5) && Math.abs(mid[0]) > span / 2 + 1.5) continue; // in the ground
      facet(m, ps, out, (p) => skin(p, k < F ? UP : norm([0, p[1] - lie(p[0]), p[2]]), k, i), k < F ? 1 : lerp(0.45, 0.95, smooth(-1, 0.3, out[1])), 0.55);
    }
  // what stands up where it broke: splinters, beside the way
  for (let i = 0; i < [2, 5, 12][detail]; i++) {
    const s = i % 2 ? 1 : -1,
      x = e - r_(R, 0.6, 4.4),
      z = s * r_(R, 0.98, 1.16),
      y = W.at(x) - 0.25,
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
  const beside = (x: number, s: number, z = 1.12): V3 => [x, lie(x) + Math.sqrt(Math.max(0.05, girth(x) ** 2 - z * z)) - 0.06, s * z];
  [[-0.72, -1, 2.3], [-0.5, 1, 1.5], [-0.42, 1, 2.6], [-0.1, -1, 1.7], [0.12, 1, 1.2], [0.36, -1, 2.5], [0.42, -1, 1.4], [0.66, 1, 2]].forEach(([u, s, h], i) => sapling(Y, R, beside((u + 0.05 * Math.sin(i * 3 + ph)) * e, s), h * r_(R, 0.85, 1.15), s));
  for (let i = 0; i < 22; i++) ferns(Y, R, beside(lerp(-0.92, 0.76, (i + R() * 0.7) / 22) * e, i % 2 ? 1 : -1, 1.08 + 0.12 * R()), r_(R, 0.45, 0.8), i % 2 ? 1 : -1);
  for (let i = 0; i < [14, 34, 80][detail]; i++) {
    const s = i % 2 ? 1 : -1,
      // in curtains, not one by one
      x = clamp(lerp(-0.8, 0.8, ((Math.floor(i / 5) * 0.618) % 1)) * e + r_(R, -1.1, 1.1), -span / 2 + 0.6, span / 2 - 0.6),
      a = r_(R, -0.5, 0.15),
      p: V3 = [x, lie(x) + Math.sin(a) * girth(x) * 1.02, s * Math.cos(a) * girth(x) * 1.02],
      L = (0.5 + 2.4 * R() ** 2) * [1.4, 1.1, 1][detail],
      w = [0.3, 0.16, 0.1][detail] * r_(R, 0.7, 1.3),
      g = ramp(MOSS, 0.2 + 0.6 * R());
    dab(Y.leaf, p, along(p, UP, -L, [0.1, 0, s * 0.1], 0.5), [1, 0, 0], w, norm([0, 0.3, s]), tone(g, 0.85), g, 0, 0.35, 0.85);
    if (detail === 2) dab(Y.leaf, along(p, [1, 0, 0], 0.08), along(p, UP, -0.6 * L, [0.2, 0, s * 0.05], 0.7), [1, 0, 0], w * 1.3, norm([0, 0.4, s]), tone(g, 0.7), tone(g, 1.05), 0, 0.25, 0.85);
  }
  // (moss over the edges of the way, so that they are not two lines)
  for (let i = 0; i < [0, 0, 170][detail]; i++) {
    const s = i % 2 ? 1 : -1,
      x = r_(R, -e + 1, e - 4),
      z = s * r_(R, 0.7, 0.92),
      p: V3 = [x, W.at(x) - 0.05, z],
      g = ramp(MOSS, 0.3 + 0.6 * R());
    dab(Y.leaf, p, along(p, UP, r_(R, 0.07, 0.17), [r_(R, -0.6, 0.6), 0, -s * 0.3], 0.16), [1, 0, 0], r_(R, 0.08, 0.2), norm([0, 1, s * 0.3]), tone(g, 0.8), tone(g, 1.1), 0, 0.05);
  }
  return built(Y, [0, 0], 0);
};

export const GIANT_BUDGET: Record<string, number[]> = { giant: [560, 2200, 9000] };
export const GIANT: Record<string, Model> = { giant };
