// The great canyon, made to be painted: a bridge of rope and planks over any gorge, and the bones of a giant beast half out of the wall.
import { Mesh, UP, add, along, clamp, cross, hex, lerp, mix, mul, norm, rng, smooth, sub, tone, type V3 } from "./mesh";
import { ramp } from "./painted";
import { rod, vertebra, type White } from "./painted-dunes";
import { breaks, built, quad, stick, timber, yard } from "./painted-homes";
import { chunk, colours, curve, dab, facet, h1, habitOf, mottle, r_ } from "./painted-kit";
import type { Model } from "./types";

const WOOD = colours("#5d4734", "#7d6349", "#a08462"),
  ROPE = hex("#b09468"),
  CLOTH = colours("#c23b2c", "#d9a32c", "#3f6fa8", "#e6dcc6", "#5a8a4a");

// ------------------------------------------------------------ the rope bridge

/** The way over it: how high its planks are at x, the ends at 0; it hangs through by `sag` (m). */
export const ropeWay = (span = 24, sag = span * 0.07) => (x: number) => -sag * (1 - Math.min(1, Math.abs((2 * x) / span)) ** 2);
const ropebridge: Model = (seed, P) => {
  const Y = yard(seed, P),
    { detail, ph } = Y,
    R = rng(seed * 881 + 7),
    habit = habitOf(seed),
    span = Number(P.span ?? 24),
    way = ropeWay(span, Number(P.sag ?? span * 0.07)),
    half = Number(P.wide ?? 1.1) / 2,
    hand = 1.02,
    slope = (x: number) => norm([1, (way(x + 0.05) - way(x - 0.05)) / 0.1, 0]),
    // the hand ropes hang a little lower in their middle, and stand out over the deck
    grip = (x: number, s: number): V3 => [x, way(x) + hand - 0.12 * (1 - ((2 * x) / span) ** 2), s * (half + 0.13)],
    line = (f: (x: number) => V3, r: number, n: number) => {
      const xs = breaks(-span / 2 - 0.35, span / 2 + 0.35, span / n);
      for (let i = 0; i + 1 < xs.length; i++) stick(Y, f(xs[i]), f(xs[i + 1]), r, r, tone(ROPE, 0.9 + 0.2 * h1(i)), { sides: [3, 3, 5][detail] });
    };
  for (const s of [-1, 1]) {
    line((x) => grip(x, s), [0.05, 0.035, 0.028][detail], [6, 12, 26][detail]);
    if (detail) line((x) => [x, way(x) - 0.06, s * (half - 0.08)], 0.032, [6, 10, 22][detail]);
  }
  // planks: of uneven width and age, a gap here and there where one has gone
  if (!detail) {
    const xs = breaks(-span / 2, span / 2, span / 8);
    for (let i = 0; i + 1 < xs.length; i++) quad(Y.m, [[xs[i], way(xs[i]), -half], [xs[i + 1], way(xs[i + 1]), -half], [xs[i + 1], way(xs[i + 1]), half], [xs[i], way(xs[i]), half]], UP, tone(ramp(WOOD, 0.7), 0.9 + 0.2 * h1(i)));
  } else {
    const step = [0, 0.62, 0.31][detail],
      n = Math.round(span / step);
    for (let i = 0; i < n; i++) {
      if (detail === 2 && i > 3 && i < n - 4 && h1(i * 3.7 + ph) < 0.05) continue;
      const x = -span / 2 + (i + 0.5) * (span / n),
        e = (k: number) => h1(i * 1.9 + k * 3.3 + ph) - 0.5,
        t = slope(x),
        c: V3 = [x, way(x) - 0.02, 0.05 * e(1)],
        side = norm(add([0, 0, 1], [0.09 * e(2), 0.05 * e(3), 0]));
      timber(Y, along(c, side, -half * (1 + 0.1 * e(4))), along(c, side, half * (1 + 0.1 * e(5))), step * (0.8 + 0.16 * e(6)), 0.05, ramp(WOOD, 0.5 + 0.9 * e(7)), norm(cross([0, 0, 1], t)));
    }
  }
  // cords from the hand ropes to the deck
  const cords = Math.round(span / [4, 2, 1.05][detail]);
  for (let i = 0; i < cords; i++)
    for (const s of [-1, 1]) {
      const x = -span / 2 + (i + 0.5) * (span / cords),
        a = grip(x + 0.12 * (h1(i * 2.1 + s) - 0.5), s);
      if (detail < 2) dab(Y.m, along(a, [1, 0, 0], 0), [x + 0.1, way(x) - 0.05, s * (half - 0.06)], [1, 0, 0], [0.09, 0.05][detail], [0, 0, s], ROPE, ROPE);
      else stick(Y, a, [x + 0.05 * s, way(x) - 0.08, s * (half - 0.08)], 0.014, 0.014, ROPE, { sides: 3 });
    }
  // at each end two posts, set deep and leaning back from the load, wound with rope, and stayed behind
  for (const e of [-1, 1])
    for (const s of [-1, 1]) {
      const b: V3 = [e * (span / 2 + 0.3), -0.9, s * (half + 0.2)],
        t: V3 = [e * (span / 2 + 0.5), 1.5 + 0.12 * h1(e + s * 2 + ph), s * (half + 0.24)],
        n = norm(sub(t, b));
      stick(Y, b, t, 0.15, 0.12, WOOD[e * s > 0 ? 1 : 0], { sides: [4, 6, 9][detail], cut: WOOD[2] });
      if (detail) for (let k = 0; k < [0, 1, 4][detail]; k++) { const c = along(b, n, 1.78 + k * 0.075); stick(Y, along(c, n, -0.04), along(c, n, 0.035), 0.165, 0.165, tone(ROPE, 0.85 + 0.1 * (k % 2)), { sides: [4, 6, 9][detail] }); }
      stick(Y, along(b, n, 2), [e * (span / 2 + 2.3), -0.1, s * (half + 0.8)], 0.03, 0.03, ROPE, { sides: 3 });
      if (detail) stick(Y, [e * (span / 2 + 2.25), -0.3, s * (half + 0.78)], [e * (span / 2 + 2.45), 0.35, s * (half + 0.84)], 0.06, 0.05, WOOD[0], { sides: 4 });
    }
  timber(Y, [-span / 2 - 0.18, -0.06, -half - 0.3], [-span / 2 - 0.18, -0.06, half + 0.3], 0.3, 0.2, WOOD[1]), timber(Y, [span / 2 + 0.18, -0.06, -half - 0.3], [span / 2 + 0.18, -0.06, half + 0.3], 0.3, 0.2, WOOD[1]);
  // strips of cloth that people have tied to it: many on one, none on another
  // (they hang below its ends, as it does: leaves are lifted to a model's own ground otherwise, and the cloths of a long bridge flew over it in a level row)
  Y.leaf.aloft = true;
  const cloths = [0, 9, 26, 0, 5, 16][habit];
  for (let i = 0; i < cloths; i++) {
    if (!detail && i % 3) continue;
    const s = i % 2 ? 1 : -1,
      x = r_(R, -0.46, 0.46) * span,
      a = grip(x, s),
      L = r_(R, 0.3, 0.7),
      w = r_(R, 0.1, 0.17) * [2, 1.3, 1][detail],
      c = CLOTH[Math.floor(R() * CLOTH.length)],
      mid = along(a, UP, -0.5 * L, [0.2, 0, s], 0.1 * L),
      end = along(a, UP, -L, [0.5, 0, s], 0.25 * L);
    const put = (p: V3, k: number, q: number, wind: number) => Y.leaf.v(along(p, [1, 0, 0], k * w * 0.5), tone(c, q), norm([0.1, 0.2, s]), wind, 1),
      v = [put(a, -1, 0.9, 0), put(a, 1, 0.9, 0), put(mid, 1, 1, 0.25), put(mid, -1, 1, 0.25), put(end, 1, 1.08, 0.6), put(end, -1, 1.02, 0.6)];
    Y.leaf.quad(v[0], v[1], v[2], v[3]), Y.leaf.quad(v[3], v[2], v[4], v[5]);
  }
  return built(Y, [0, 0], 0);
};

// ------------------------------------------------------------ the giant's bones

/** Cream, ochre, lilac, sage, and the dark of a soft bed: the canyon's own bands. */
const BANDS = ["#e2cda2", "#d3b78c", "#bda4a8", "#dac297", "#c4a593", "#e0c99c"].map(hex),
  BONE = colours("#a08a68", "#d8c6a0", "#efe4c8");
/** They lie along x, seen from +z, in a piece of the wall 57 m long and 19 m high whose rim goes back 3 to 8 m: the wall's own face belongs at about z = -1.5; y 0 the ground before it. `long`: 46 m. */
const giantbones: Model = (seed, P) => {
  const Y = yard(seed, P),
    { m, detail, ph } = Y,
    habit = habitOf(seed),
    R = rng(seed * 677 + 3),
    k = Number(P.long ?? 46) / 46,
    flip = habit % 2 ? -1 : 1,
    bands = P.tint === undefined ? BANDS : [mix(hex(String(P.tint)), [1, 1, 1], 0.3), hex(String(P.tint)), tone(hex(String(P.tint)), 0.86), mix(hex(String(P.tint)), hex("#8d8a80"), 0.4), tone(hex(String(P.tint)), 0.6), mix(hex(String(P.tint)), hex("#e0c49a"), 0.4)],
    at = (x: number, y: number, z: number): V3 => [flip * x * k, y * k, z * k],
    // its back: level at the shoulders, then down in one long line into the ground
    back = [[-25, 13.2, -0.5], [-19, 13.7, 0.7], [-10, 14.1, 1.1], [0, 13.2, 1.2], [8, 10.8, 1.1], [15, 7.2, 0.9], [21, 3, 0.8], [25.5, -1.2, 0.5]].map(([x, y, z]) => at(x, y, z)),
    spine = (s: number) => curve(back, s),
    run = (s: number) => norm(sub(spine(Math.min(1, s + 0.01)), spine(Math.max(0, s - 0.01)))),
    // ---- the wall about it: beds one over the other, the hard ones standing out; hollowed where the bones were dug free
    wave = (x: number) => 0.9 * Math.sin(x * 0.11 + ph) + 0.45 * Math.sin(x * 0.27 + ph * 2),
    /** How far out in the piece a place is: from 1 on it goes back into the wall. */
    edge = (x: number, y: number) => (Math.abs(x / 28.5) ** 3.2 + (Math.max(0, y - 2) / (17 + 1.5 * Math.sin(x * 0.23 + ph) + 0.6 * Math.sin(x * 0.6))) ** 3.2) ** (1 / 3.2),
    // its rows follow the beds, so that every band is one clean line: `f` how high in the bed
    face = (x: number, i: number, f: number): V3 => {
      const y = (i + f) * 1.9 - 40 - wave(x),
        hard = h1(i * 3.7 + ph),
        out = (hard - 0.5) * 1.5 * (f > 0.05 && f < 0.95 ? 1 : 0.25) + 0.35 * Math.sin(x * 0.5 + i * 1.3) * Math.sin(x * 0.21 + i) + (detail === 2 ? 0.22 * (h1(Math.floor(x / 2.6 + h1(i) * 3) * 1.7 + i * 7.1) - 0.5) : 0),
        z = out * 0.5 * smooth(1, 0.7, edge(x, y)) - 0.15 - 0.4 * Math.exp(-(((x + 3) / 13) ** 2) - ((y - 8) / 6) ** 2),
        e = edge(x, y);
      return at(x, y, lerp(z, -3, smooth(0.78, 1, e)) - 11 * clamp((e - 1) / 0.28) ** 1.4);
    },
    xs = breaks(-35, 35, [7, 3.5, 1.4][detail]),
    parts = [[0], [0, 0.5], [0, 0.14, 0.84]][detail];
  // (`wall: 0`: where the land itself is the wall)
  for (let i = 19; i < (Number(P.wall ?? 1) ? 32 : 0); i++) {
    // (a band is two or three beds thick, and at its ends it is the wall's own pale sand)
    const col = mix(bands[Math.floor(6 * h1(Math.floor((i + 1) / 2.5) * 5.3 + Math.floor(ph)))], bands[i % 6], 0.18);
    for (let r = 0; r < parts.length; r++)
      for (let j = 0; j + 1 < xs.length; j++) {
        const f0 = parts[r],
          up = r + 1 < parts.length ? [i, parts[r + 1]] : [i + 1, 0],
          q = [face(xs[j], i, f0), face(xs[j + 1], i, f0), face(xs[j + 1], up[0], up[1]), face(xs[j], up[0], up[1])];
        if (q.every((p) => edge((p[0] * flip) / k, p[1] / k) > 1.28)) continue;
        facet(m, q, [0, 0, 1], (p) => tone(mix(col, bands[0], 0.85 * smooth(0.6, 0.98, edge((p[0] * flip) / k, p[1] / k))), mottle(p, 5, ph) * (0.92 + 0.08 * smooth(-1, 3, p[1] / k))), (p) => clamp(0.75 + 0.3 * (p[2] / k)), 0.45);
      }
  }
  // ---- the bones
  const white: White = (p, line, inner) => {
      const crack = smooth(0.66, 0.96, Math.sin(line * 5.1 + ph + 0.5 * Math.sin(p[1] * 1.1 + ph)) * Math.sin(p[0] * 0.7 + line * 2.3 + ph));
      return tone(mix(ramp(BONE, clamp(0.78 - 0.45 * inner - 0.4 * crack)), bands[1], 0.45 * (1 - smooth(0, 2.2, p[1] / k)) + 0.2 * smooth(0.6, 0, p[2] / k)), mottle(p, 2.2, ph));
    },
    thick = (s: number) => k * 0.95 * (0.72 + 0.28 * smooth(0, 0.25, s)) * (1 - 0.72 * smooth(0.45, 1, s)),
    length = back.slice(1).reduce((q, p, i) => q + Math.hypot(...sub(p, back[i])), 0);
  let id = 0;
  for (let s = 0.01; s < 0.985; ) {
    const h = thick(s) * [1.9, 1.02, 0.98][detail],
      q = s + h / length;
    vertebra(m, spine(q), run(q), norm(cross([0, 0, flip], run(q))), thick(s), h, detail || id % 2 ? 1.5 - 0.5 * s : 1.7, 0, detail, white, id++);
    s += (2.08 * h) / length;
  }
  // ribs, hung from the back like the rafters of a hall, their ends free of the wall
  const n = [7, 14, 14][detail],
    gone = [[4, 9], [2, 7, 8], [5], [10, 11], [3, 6], [1, 12]][habit];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1),
      s = lerp(0.2, 0.62, u),
      c = spine(s),
      big = 0.55 + 0.45 * Math.sin(Math.PI * clamp(0.22 + 0.66 * u)),
      L = 9.2 * k * big * (0.95 + 0.1 * h1(i * 3.1 + ph)),
      cut = detail && gone.includes(i) ? 0.45 : 1,
      all = [c, along(c, [flip * 0.12, -0.12, 0.2], L), along(c, [flip * 0.2, -0.45, 0.29], L), along(c, [flip * 0.17, -0.78, 0.24], L), along(c, [flip * 0.05, -1.03, 0.1], L)],
      p = Array.from({ length: 6 }, (_, j) => curve(all, (j / 5) * cut)),
      w = 0.3 * k * (0.7 + 0.4 * big) * [1.35, 1.1, 1][detail];
    rod(m, { p, w: (t) => w * (0.8 + 0.4 * Math.sin(Math.PI * clamp(0.15 + 0.6 * t))) * (1 - 0.66 * smooth(0.6, 1.02, t * cut)), t: (t) => w * 0.62 * (1 - 0.3 * t), face: [0, 0.1, 1], rows: [3, 7, 13][detail], sides: [3, 5, 8][detail] }, white, id++);
  }
  // the foreleg: a blade over the shoulder, two long bones with heads, a foot in the ground
  const bone = (a: V3, b: V3, r: number, bow: V3) => rod(m, { p: [a, along(mix(a, b, 0.5), bow, 1), b], w: (t) => r * (0.72 + 0.5 * Math.abs(2 * t - 1) ** 3), t: (t) => r * (0.66 + 0.44 * Math.abs(2 * t - 1) ** 3), face: [0, 0, 1], rows: [2, 6, 11][detail], sides: [4, 6, 9][detail] }, white, id++),
    hip = at(-11, 13.2, 1.5),
    knee = at(-17.6, 7.4, 2.5),
    foot = at(-15.4, 0.5, 2);
  rod(m, { p: [at(-8.5, 13.6, 1.6), at(-10.4, 13, 1.9), at(-12, 11.6, 1.9)], w: (t) => k * lerp(1.5, 0.7, t), t: () => 0.3 * k, face: [0, 0, 1], rows: [1, 3, 5][detail], sides: [4, 6, 8][detail] }, white, id++);
  bone(hip, knee, 0.82 * k, [-0.5 * k * flip, 0.5 * k, 0.4 * k]), bone(along(knee, UP, -0.2 * k), foot, 0.66 * k, [-0.5 * k * flip, 0, 0.2 * k]);
  if (detail) for (let i = 0; i < 4; i++) bone(along(foot, UP, 0.1 * k), at(-17.6 + i * 1.15, -0.1, 3.6 + 0.35 * Math.sin(i * 1.3)), 0.24 * k, [0, 0.35 * k, 0]);
  // ---- those who dig have built stages of poles before it
  const stage = (x: number, y: number, w: number) => {
    const z0 = 2.7,
      z1 = 4.4,
      c = WOOD[1];
    for (const e of [-1, 1]) for (const z of [z0, z1]) stick(Y, at(x + e * w, -1.8, z + 0.1 * e), at(x + e * w * 0.94, y + (z === z1 ? 1.05 : 0), z), 0.1, 0.08, tone(c, 0.9 + 0.15 * h1(x + e + z)), { cut: WOOD[2] });
    const boards = [1, 3, 6][detail];
    for (let i = 0; i < boards; i++) { const z = lerp(z0, z1, (i + 0.5) / boards); timber(Y, at(x - w * 1.12, y, z), at(x + w * (1.08 + 0.08 * h1(i + x)), y, z), ((z1 - z0) / boards) * 0.92 * k, 0.08, ramp(WOOD, 0.4 + 0.5 * h1(i * 3 + x))); }
    if (detail) {
      stick(Y, at(x - w, y + 1, z1), at(x + w, y + 1, z1), 0.05, 0.05, c), stick(Y, at(x - w, 0.3, z1), at(x + w, y - 0.2, z1), 0.05, 0.05, c);
      for (const e of [-1, 1]) stick(Y, at(x + w * 1.05 + 1.1 + e * 0.02, -0.2, 3.5 + e * 0.26), at(x + w * 1.05, y + 0.8, 3.5 + e * 0.26), 0.045, 0.045, WOOD[0]);
      for (let i = 1; i < (y + 0.6) / 0.42; i++) { const t = (i * 0.42) / (y + 1), p = mix(at(x + w * 1.05 + 1.1, -0.2, 3.5), at(x + w * 1.05, y + 0.8, 3.5), t); stick(Y, along(p, [0, 0, 1], -0.28 * k), along(p, [0, 0, 1], 0.28 * k), 0.03, 0.03, WOOD[1], { sides: 3 }); }
    }
  };
  stage(-5.5, 5.4, 1.9), stage(6.5, 3.4, 2.1);
  if (habit % 3 === 0) stage(15.5, 1.8, 1.5);
  // what has come down lies along the foot
  for (let i = 0; i < [4, 12, 26][detail]; i++) { const q = k * r_(R, 0.25, 0.85) * (i % 6 ? 1 : 1.6), x = r_(R, -25, 25); chunk(m, at(x, (q * 0.25) / k, r_(R, 0.4, 2.4) + (i % 3) * 0.8), [q, q * 0.7, q * 0.9], i * 3.3 + ph, tone(bands[i % 6], 0.86), detail < 2); }
  return built(Y, [0, 0], 0);
};

export const CANYON_BUDGET: Record<string, number[]> = { ropebridge: [260, 1500, 5600], giantbones: [1000, 6400, 15500] };
export const CANYON: Record<string, Model> = { ropebridge, giantbones };

