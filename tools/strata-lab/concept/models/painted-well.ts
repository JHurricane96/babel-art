// Drawing water: a woman at a walled well with a wheel under a small roof, and a man at a sweep, the long pole with a weight at its far end
// that lifts the pail for him. Each is one piece with its well, so that the hands are on the rope. They are the workers of painted-folk.ts.
import { face } from "./build";
import { type Held } from "./people";
import { Mesh, type V3, add, along, hex, lerp, mix, mul, norm, smooth, sub, tone, tube } from "./mesh";
import { type Doing, type Folk, beats, known, pail, plain, rod } from "./painted-folk";
import { h1 } from "./painted-kit";

const TAU = Math.PI * 2,
  WOOD = hex("#6d5a45"),
  ROPE = hex("#b09b72"),
  STONE = [hex("#6e6a63"), hex("#8a847a"), hex("#a39b8d")],
  MUD = [hex("#8a7050"), hex("#a0845f"), hex("#b1956e")],
  DEEP = hex("#15191b");
type Own = Pick<Folk, "seed" | "wears" | "tall">;

/** A place about the well's middle: `a` round it, r out, y up. */
const about = (k: Held, cx: number) => (a: number, r: number, y: number): V3 => k.at(cx - r * Math.cos(a), y, r * Math.sin(a));
/** The round wall of a well, stone by stone, a ring of slabs on it, and the dark inside. (The dark lies over the ground: the land goes on under it.) */
function kerb(m: Mesh, k: Held, cx: number, r0: number, r1: number, h: number, cs: V3[], rows: number, id: number) {
  const P = about(k, cx),
    n = [7, 11, 13][k.detail],
    fine = [1, 1, 2][k.detail],
    out = (a: number, up = 0): V3 => norm([-Math.cos(a), up, Math.sin(a)]);
  if (k.detail === 0) rows = 1;
  for (let j = 0; j < rows; j++) {
    const [y0, y1] = [j ? (j / rows) * (h - 0.09) : -0.35, ((j + 1) / rows) * (h - 0.09)];
    for (let i = 0; i < n; i++) {
      const e = (x: number) => h1(i * 3.7 + j * 9.1 + x * 5.3 + id),
        off = j % 2 ? 0.5 : 0,
        [a0, a1] = [((i + off + 0.24 * (e(1) - 0.5)) / n) * TAU, ((i + 1 + off + 0.24 * (h1((i + 1) % n * 3.7 + j * 9.1 + 5.3 + id) - 0.5)) / n) * TAU],
        c = tone(mix(cs[0], cs[2], 0.1 + 0.8 * e(2)), 0.8 + 0.2 * smooth(-0.1, 0.5, (y0 + y1) / 2 + 0.2));
      for (let q = 0; q < fine; q++) {
        const [b0, b1] = [lerp(a0, a1, q / fine), lerp(a0, a1, (q + 1) / fine)];
        // the bed, dark; the stone out of it
        if (k.detail === 2) {
          face(m, [P(b0, r1 - 0.03, y0), P(b1, r1 - 0.03, y0), P(b1, r1 - 0.03, y1), P(b0, r1 - 0.03, y1)], out((b0 + b1) / 2), tone(c, 0.45), 0.5);
          const g = 0.014, [d0, d1] = [q ? 0 : g / r1, q === fine - 1 ? g / r1 : 0];
          face(m, [P(b0 + d0, r1, y0 + g), P(b1 - d1, r1, y0 + g), P(b1 - d1, r1 - 0.006, y1 - g), P(b0 + d0, r1 - 0.006, y1 - g)], out((b0 + b1) / 2 + 0.3 * (e(4) - 0.5), 0.4 * (e(5) - 0.35)), [tone(c, 0.86), tone(c, 0.86), tone(c, 1.06), tone(c, 1.06)]);
        } else face(m, [P(b0, r1, y0), P(b1, r1, y0), P(b1, r1, y1), P(b0, r1, y1)], out((b0 + b1) / 2, 0.1), c);
      }
    }
  }
  // the slabs on it, each a little higher or lower, worn by the rope
  const N = [7, 9, 9][k.detail];
  for (let i = 0; i < N; i++) {
    const [a0, a1] = [(i / N) * TAU + 0.3, ((i + 1) / N) * TAU + 0.3 - (k.detail ? 0.03 : 0)],
      e = h1(i * 5.1 + id),
      y = h - 0.02 + 0.03 * e,
      c = tone(mix(cs[1], cs[2], e), 1.02);
    for (let q = 0; q < fine; q++) {
      const [b0, b1] = [lerp(a0, a1, q / fine), lerp(a0, a1, (q + 1) / fine)], w = r1 + 0.05;
      face(m, [P(b0, r0, y), P(b1, r0, y), P(b1, w, y - 0.012), P(b0, w, y - 0.012)], [0, 1, 0], [tone(c, 0.92), tone(c, 0.92), c, c]);
      face(m, [P(b0, w, y - 0.012), P(b1, w, y - 0.012), P(b1, w, y - 0.1), P(b0, w, y - 0.1)], out((b0 + b1) / 2), tone(c, 0.8));
      // the inside of it, going into the dark
      face(m, [P(b0, r0, y), P(b1, r0, y), P(b1, r0, h - 0.15), P(b0, r0, h - 0.15)], mul(out((b0 + b1) / 2), -1), [tone(c, 0.55), tone(c, 0.55), DEEP, DEEP], 0.4);
      face(m, [P(b0, r0, h - 0.15), P(b1, r0, h - 0.15), P(b1, 0.001, h - 0.15), P(b0, 0.001, h - 0.15)], [0, 1, 0], DEEP, 0.2);
    }
  }
}
/** A squared post or beam from a to b, `w` by `t` thick. */
function beam(m: Mesh, k: Held, a: V3, b: V3, w: number, c: V3) {
  const d = norm(sub(b, a)),
    s = norm(Math.abs(d[1]) > 0.8 ? [1, 0, 0] : [-d[2], 0, d[0]]),
    u: V3 = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]],
    r = (w / 2) * k.size,
    q = (p: V3, i: number, j: number) => along(p, s, i * r, u, j * r);
  for (const [i, j, n, e] of [[1, 0, s, 1], [-1, 0, mul(s, -1), 0.92], [0, 1, u, 1.06], [0, -1, mul(u, -1), 0.8]] as [number, number, V3, number][])
    face(m, i ? [q(a, i, -1), q(b, i, -1), q(b, i, 1), q(a, i, 1)] : [q(a, -1, j), q(b, -1, j), q(b, 1, j), q(a, 1, j)], n, tone(c, e));
  for (const [p, e] of [[a, -1], [b, 1]] as [V3, number][]) face(m, [q(p, -1, -1), q(p, 1, -1), q(p, 1, 1), q(p, -1, 1)], mul(d, e), tone(c, 1.15));
}
const line = (m: Mesh, k: Held, p: V3[], r = 0.017) => tube(m, { p, r: p.map(() => r * k.size), w: p.map(() => 0) }, [3, 3, 5][k.detail], () => ROPE, {});
/** Rope laid down in rounds. */
const coil = (m: Mesh, k: Held, x: number, z: number, r: number) => { const n = [10, 20, 40][k.detail]; line(m, k, Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * TAU * 2.6; return k.at(x + (r - 0.02 * (i / n) * 3 + 0.012 * Math.sin(a * 1.7)) * Math.cos(a), 0.015 + 0.022 * (i / n) * 2, z + (r - 0.018 * (i / n) * 3) * Math.sin(a)); }), 0.012); };

// ------------------------------------------------------------ the well with a wheel

const CX = 1.06,
  WHEEL: V3 = [CX - 0.02, 2.02, 0];
/** Hand over hand, four pulls; the pail is swung to the rim and stands there while she looks about; then down it goes, and she looks after it. */
const winding = (o: Own): Folk => {
  /** How high the pail hangs (its bail), how far it is swung to the rim, and where the two hands are: how high on the rope. */
  const high = (u: number) => beats(u, [-0.35, 0.05, 0.42, 0.8, 1.2, 1.33, 1.285, 1.285, 1.285, 1.33, 0.5, -0.35]),
    swung = (u: number) => beats(u, [0, 0, 0, 0, 0, 0.9, 1, 1, 1, 0.75, 0, 0]),
    at = (u: number): Doing => {
      const l = beats(u, [1.54, 1.1, 1.55, 1.1, 1.5, 1.42, 1.3, 1.22, 1.22, 1.4, 1.5, 1.42]),
        r = beats(u, [1.12, 1.55, 1.1, 1.55, 1.12, 1.34, 1.3, 1.3, 1.3, 1.36, 1.3, 1.12]),
        s = swung(u),
        pull = beats(u, [0, 1, 0.2, 1, 0.6, 0, 0, 0, 0, 0, 0, 0]),
        peer = beats(u, [0.1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.7, 1]),
        hold = (y: number): V3 => [0.37 + 0.24 * (y - 1.1), y, 0.01];
      return {
        hip: [-0.07 - 0.05 * pull, 0.86 - 0.03 * pull, 0.02 * beats(u, [1, -1, 1, -1, 0, -1, -1, -1, -1, 0, 0, 0])], bend: 0.16 + 0.12 * pull + 0.3 * peer + 0.08 * s, head: 0.12 + 0.55 * peer - 0.14 * s,
        turn: beats(u, [-0.16, 0.16, -0.16, 0.16, -0.05, 0.12, 0.1, 0.05, 0.05, 0.1, 0, -0.1]), face: beats(u, [0, 0, 0, 0, 0, 0.2, 0.1, -0.75, -0.75, 0.1, 0, 0]),
        feet: [[0.07, 0.08, 0.13], [-0.22, 0.09, -0.14]], toes: [0, 0.1],
        hands: [hold(l), mix(hold(r), [0.55, high(u) + 0.02, -0.3], s)],
      };
    };
  return {
    ...o,
    walk: [0, 6],
    run: [0, 6],
    look: { ...at(0), hip: [-0.05, 0.885, 0], bend: 0.05, head: -0.12, turn: 0, face: 0.2 },
    at: (_c, u) => at(u),
    more(m, k, d, clip, u) {
      const t = clip === "raise" ? 0 : u,
        [y, s] = [high(t), swung(t)],
        D = k.detail,
        top = k.at(lerp(CX + 0.08, 0.56, s), y, lerp(0, -0.36, s));
      kerb(m, k, CX, 0.46, 0.7, 0.76, STONE, 3, 2);
      // two posts, a beam with the wheel under it, a small roof
      for (const z of [-0.76, 0.76]) { beam(m, k, k.at(CX, -0.3, z), k.at(CX, 2.34, z), 0.13, WOOD); if (D) beam(m, k, k.at(CX, 1.92, z * 0.96), k.at(CX, 2.22, z * 0.55), 0.07, tone(WOOD, 0.9)); }
      beam(m, k, k.at(CX, 2.27, -0.98), k.at(CX, 2.27, 0.98), 0.13, tone(WOOD, 1.08));
      const [ridge, eave] = [2.86, 2.3],
        rows = [1, 3, 5][D],
        cols = [1, 4, 8][D];
      for (const e of [-1, 1]) for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const q = (v: number, z: number, up: number): V3 => k.at(CX + e * lerp(0, 0.72, v), lerp(ridge, eave, v) + up, lerp(-1.12, 1.12, z)),
          x = (z: number) => (z <= 0 || z >= cols ? z / cols : (z + (j % 2 ? 0.22 : -0.2) + 0.3 * (h1(z * 3.1 + j * 7) - 0.5)) / cols),
          c = tone(mix(hex("#5f564b"), hex("#8f8371"), h1(i * 3.7 + j * 5.9 + e)), 1),
          n = norm([e * 0.56, 0.72, 0]);
        face(m, [q(j / rows, x(i), 0), q(j / rows, x(i + 1), 0), q((j + 1) / rows, x(i + 1), 0.035), q((j + 1) / rows, x(i), 0.035)], n, [tone(c, 0.9), tone(c, 0.9), tone(c, 1.06), tone(c, 1.06)]);
        if (D) face(m, [q((j + 1) / rows, x(i), 0.035), q((j + 1) / rows, x(i + 1), 0.035), q((j + 1) / rows, x(i + 1), -0.02), q((j + 1) / rows, x(i), -0.02)], [e, -0.3, 0], tone(c, 0.45), 0.5);
      }
      for (const e of [-1, 1]) face(m, [k.at(CX, ridge - 0.03, -1.1), k.at(CX, ridge - 0.03, 1.1), k.at(CX + e * 0.7, eave - 0.03, 1.1), k.at(CX + e * 0.7, eave - 0.03, -1.1)], norm([-e * 0.56, -0.72, 0]), tone(WOOD, 0.5), 0.4);
      for (const z of [-1, 1]) { face(m, [k.at(CX, ridge - 0.04, z * 0.8), k.at(CX - 0.6, eave - 0.02, z * 0.8), k.at(CX + 0.6, eave - 0.02, z * 0.8)], [0, 0, z], tone(WOOD, 1.15)); beam(m, k, k.at(CX, ridge + 0.02, 0), k.at(CX, ridge + 0.02, z * 1.16), 0.07, tone(WOOD, 0.9)); }
      // the wheel
      const n = [6, 9, 14][D], rim = (r: number, z: number) => Array.from({ length: n }, (_, i): V3 => k.at(WHEEL[0] + r * Math.cos((i / n) * TAU), WHEEL[1] + r * Math.sin((i / n) * TAU), z)), [A, B] = [rim(0.115, -0.028), rim(0.115, 0.028)];
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = ((i + 0.5) / n) * TAU; face(m, [A[i], A[j], B[j], B[i]], [Math.cos(a), Math.sin(a), 0], hex("#5a4a3a")); for (const [R, z] of [[A, -1], [B, 1]] as [V3[], number][]) face(m, [R[i], R[j], k.at(WHEEL[0], WHEEL[1], z * 0.03)], [0, 0, z], tone(hex("#7d6a52"), 0.85 + 0.3 * (i % 2))); }
      for (const z of [-0.05, 0.05]) rod(m, k, [k.at(WHEEL[0], WHEEL[1] - 0.05, z), k.at(WHEEL[0], 2.24, z)], 0.012, hex("#4a4745"));
      // the rope: from the pail over the wheel to the hands, and what has been drawn in, on the ground beside her
      const [ha, hb] = d.hands[0][1] >= (s > 0.4 ? -9 : d.hands[1][1]) ? [k.hands[0], k.hands[1]] : [k.hands[1], k.hands[0]],
        low = s > 0.4 ? add(ha, [-0.02, -0.22 * k.size, 0.03]) : hb;
      line(m, k, [top, k.at(WHEEL[0] + 0.12, WHEEL[1], 0), k.at(WHEEL[0], WHEEL[1] + 0.125, 0), k.at(WHEEL[0] - 0.12, WHEEL[1], 0), ha, low, k.at(0.31, 0.62, 0.22), k.at(0.24, 0.12, 0.42), k.at(0.2, 0.03, 0.6)]);
      coil(m, k, 0.1, 0.68, 0.15);
      pail(m, k, top, 0);
      // another, filled already
      pail(m, k, k.at(-0.12, 0.505, -0.86), 0);
    },
  };
};

// ------------------------------------------------------------ the sweep

const PIVOT: V3 = [4.9, 3.05, 0],
  LONG = 4.05,
  SHORT = 1.75,
  FALL = 3.95;
/** Down it is pulled, hand over hand, against the weight; it fills; and the weight lifts it, the rope running up through the hands. */
const sweeping = (o: Own): Folk => {
  const tip = (u: number) => beats(u, [4.98, 4.25, 3.4, 2.6, 1.95, 1.9, 2.5, 3.75, 4.95, 4.9, 4.9, 4.9]),
    at = (u: number): Doing => {
      const down = beats(u, [0, 0.35, 0.3, 0.6, 1, 1, 0.45, 0.1, 0, 0, 0, 0]),
        l = beats(u, [1.62, 1.12, 1.6, 1.04, 1.3, 1.3, 1.36, 1.44, 1.42, 1.3, 1.3, 1.34]),
        r = beats(u, [1.2, 1.62, 1.1, 1.56, 0.98, 0.98, 1.1, 1.2, 1.12, 1.06, 1.06, 1.06]),
        hold = (y: number): V3 => [0.4 + 0.1 * down + 0.1 * (y - 1.3), y, 0];
      return {
        hip: [-0.1 - 0.05 * down, 0.87 - 0.06 * down, 0], bend: 0.14 + 0.42 * down, head: beats(u, [-0.25, 0.1, 0.15, 0.3, 0.62, 0.62, 0.1, -0.32, 0.2, 0.05, 0.05, 0]),
        turn: beats(u, [0.1, -0.16, 0.14, -0.14, 0, 0, 0, 0, 0.05, 0.05, 0.05, 0.1]), face: beats(u, [0, 0, 0, 0, 0, 0.05, 0, 0, 0, 0.7, 0.7, 0.05]),
        feet: [[0.12, 0.08, 0.17], [-0.3, 0.09, -0.16]], toes: [0, 0.1], hands: [hold(l), hold(r)],
      };
    };
  return {
    ...o,
    walk: [0, 6],
    run: [0, 6],
    look: { ...at(0), hip: [-0.05, 0.885, 0], bend: 0.05, head: -0.12, turn: 0, face: 0.25 },
    at: (_c, u) => at(u),
    more(m, k, d, clip, u) {
      const t = clip === "raise" ? 0 : u,
        D = k.detail,
        y = tip(t),
        up = Math.asin((y - PIVOT[1]) / LONG),
        P = (s: number, w = 0): V3 => k.at(PIVOT[0] - s * Math.cos(up) - w * Math.sin(up), PIVOT[1] + s * Math.sin(up) - w * Math.cos(up) + 0.06, 0),
        ASH = hex("#8a7656"),
        cx = 0.98;
      kerb(m, k, cx, 0.4, 0.62, 0.46, MUD, 2, 7);
      // a forked trunk, wedged with stones
      rod(m, k, [k.at(PIVOT[0] + 0.06, -0.4, 0.03), k.at(PIVOT[0] - 0.03, 1.3, -0.03), k.at(PIVOT[0], 2.55, 0)], 0.115, tone(WOOD, 1.05));
      for (const z of [-1, 1]) rod(m, k, [k.at(PIVOT[0], 2.45, z * 0.03), k.at(PIVOT[0], 2.78, z * 0.17), k.at(PIVOT[0] + 0.02, 3.28, z * 0.24)], 0.066, tone(WOOD, 1.0));
      rod(m, k, [k.at(PIVOT[0], PIVOT[1], -0.33), k.at(PIVOT[0], PIVOT[1], 0.33)], 0.035, tone(WOOD, 0.8));
      const stones = [4, 7, 9][D];
      for (let i = 0; i < stones; i++) { const a = (i / stones) * TAU, r = 0.24 + 0.05 * h1(i * 3); lump(m, k, k.at(PIVOT[0] + r * Math.cos(a), 0.05 + 0.03 * h1(i), r * Math.sin(a)), 0.13 + 0.05 * h1(i * 7), 0.75, i, STONE[i % 3]); }
      // the pole, thick behind and thin before, a little bent, knots in it
      const N = [5, 9, 16][D], ss = Array.from({ length: N + 1 }, (_, i) => lerp(-SHORT, LONG, i / N));
      tube(m, { p: ss.map((s) => P(s, 0.1 * Math.sin(((s + SHORT) / (LONG + SHORT)) * Math.PI) - 0.1)), r: ss.map((s, i) => (lerp(0.088, 0.034, (s + SHORT) / (LONG + SHORT)) + (D === 2 && i % 4 === 2 ? 0.006 : 0)) * k.size), w: ss.map(() => 0) }, [4, 6, 9][D], (_p, q) => tone(ASH, 0.85 + 0.2 * h1(Math.round(q * 5))), {});
      // the weight: stones bound on with rope
      for (const [s, w, r, i] of [[-1.45, 0.19, 0.25, 3], [-1.05, 0.15, 0.18, 5], [-1.3, -0.22, 0.16, 8]] as const) lump(m, k, P(s, w), r, 1, i, STONE[(i + 1) % 3]);
      if (D) for (const s of [-1.6, -1.4, -1.2, -1.0]) { const n = [0, 7, 10][D], q = Array.from({ length: n + 1 }, (_, i): V3 => { const a = (i / n) * TAU; return add(P(s, 0.03 + 0.3 * Math.cos(a) * (s < -1.1 ? 1 : 0.75)), [0, 0, 0.23 * Math.sin(a) * k.size]); }); line(m, k, q, 0.013); }
      // the rope from its thin end through the hands to the pail
      const hang = y - FALL,
        rim = beats(t, [1, 0.1, 0, 0, 0, 0, 0, 0.1, 0.9, 1, 1, 1]),
        [ha, hb] = d.hands[0][1] >= d.hands[1][1] ? [k.hands[0], k.hands[1]] : [k.hands[1], k.hands[0]],
        top = k.at(lerp(cx, 0.5, rim), hang, lerp(0, 0.12, rim));
      line(m, k, [P(LONG - 0.06), mix(P(LONG - 0.06), ha, 0.5), ha, hb, mix(hb, top, 0.5), top], 0.021);
      pail(m, k, top, 0);
      // where it is emptied: a trough of a hollowed trunk, for the beasts
      const q = (x: number, z: number, h: number): V3 => k.at(cx + 1.62 + x, h, 0.62 + z), bark = hex("#7a664c");
      for (const e of [-1, 1]) { face(m, [q(-0.85, e * 0.24, 0.02), q(0.85, e * 0.24, 0.02), q(0.85, e * 0.27, 0.4), q(-0.85, e * 0.27, 0.4)], [0, 0.1, e], [tone(bark, 0.75), tone(bark, 0.75), bark, bark]); face(m, [q(-0.85, e * 0.27, 0.4), q(0.85, e * 0.27, 0.4), q(0.78, e * 0.19, 0.4), q(-0.78, e * 0.19, 0.4)], [0, 1, 0], tone(bark, 1.3)); face(m, [q(-0.78, e * 0.19, 0.4), q(0.78, e * 0.19, 0.4), q(0.78, e * 0.17, 0.3), q(-0.78, e * 0.17, 0.3)], [0, 0, -e], tone(bark, 0.6)); face(m, [q(e * 0.85, -0.24, 0.02), q(e * 0.85, 0.24, 0.02), q(e * 0.85, 0.27, 0.4), q(e * 0.85, -0.27, 0.4)], [e, 0, 0], tone(bark, 1.15)); face(m, [q(e * 0.85, -0.27, 0.4), q(e * 0.85, 0.27, 0.4), q(e * 0.78, 0.19, 0.4), q(e * 0.78, -0.19, 0.4)], [0, 1, 0], tone(bark, 1.35)); }
      face(m, [q(-0.78, -0.175, 0.32), q(0.78, -0.175, 0.32), q(0.78, 0.175, 0.32), q(-0.78, 0.175, 0.32)], [0, 1, 0], [hex("#4d666d"), hex("#6d8a90"), hex("#4d666d"), hex("#3e545b")]);
    },
  };
};
/** A worn stone about c, r across. */
function lump(m: Mesh, k: Held, c: V3, r: number, flat: number, id: number, col: V3) {
  const [n, R] = [[5, 6, 8][k.detail], [2, 3, 4][k.detail]],
    at = (i: number, j: number): V3 => { const a = ((i % n) / n) * TAU, b = (j / R - 0.5) * Math.PI, e = 0.86 + 0.26 * h1((i % n) * 3.1 + j * 7.3 + id); return along(c, [Math.cos(a) * Math.cos(b), Math.sin(b) * flat, Math.sin(a) * Math.cos(b)], r * k.size * (j === 0 || j === R ? 0.9 : e)); };
  for (let i = 0; i < n; i++) for (let j = 0; j < R; j++) { const p = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], o = norm(sub(mix(mix(p[0], p[1], 0.5), mix(p[2], p[3], 0.5), 0.5), c)); face(m, p, o, tone(col, 0.86 + 0.26 * h1(i * 5.3 + j * 3.9 + id) + 0.08 * o[1])); }
}

const PEOPLE: Record<string, Folk> = {
  "folk-well": winding({ seed: 5, tall: 1.64, wears: { ...plain, coat: "#a27c3c", skirt: "#46525e", head: "bare", kerchief: "#c9bda3", apron: 1 } }),
  "folk-sweep": sweeping({ seed: 17, tall: 1.74, wears: { ...plain, coat: "#7a5340", trousers: "#6a5844", head: "hat", brim: "#c0a565" } }),
};
/** Those who draw water, as beasts are known to the card. `under`: how far down into the ground their pail goes (m), for the check. */
export const WELL_FOLK = Object.fromEntries(Object.entries(known(PEOPLE, [1500, 4000, 15000])).map(([n, f]) => [n, { ...f, under: n === "folk-well" ? 1 : 2.7 }]));
