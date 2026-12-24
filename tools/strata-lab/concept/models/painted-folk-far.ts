// People at work where there is little else that moves: on the ice someone fishing through a hole, someone cutting
// blocks of snow, someone hauling a loaded sled; in the dunes someone at the head of a caravan, someone pouring
// tea by the fire. Made and posed as the people of the hamlets are (painted-folk.ts), with no faces.
import { type Ring, loft } from "./creature";
import { box, face } from "./build";
import { type Doing, type Folk, known, plain, rod, walking, wave } from "./painted-folk";
import { Mesh, type V3, add, along, hex, lerp, mix, norm, rng, smooth, sub, tone } from "./mesh";
import type { Held } from "./people";

const TAU = Math.PI * 2;
type Own = Pick<Folk, "seed" | "wears" | "tall">;
const SNOW = hex("#e4ebf0"),
  CUT = hex("#b9d3e2"),
  DEEP = hex("#1d3a4a"),
  ASH = hex("#8f7654"),
  LINE = hex("#4d443a"),
  STEEL = hex("#7e8890"),
  HIDE = hex("#a98a68"),
  FISH = hex("#8f9ca3"),
  BRASS = hex("#c79a4c");

/** A flat thing lying on the ground, round, its middle at (x, z). */
const disc = (m: Mesh, k: Held, x: number, z: number, r: number, y: number, c: V3, n = [6, 9, 16][k.detail]) => {
  const ps = Array.from({ length: n }, (_, i): V3 => { const a = (i / n) * TAU, q = r * (1 + 0.09 * Math.sin(3 * a + x * 9)); return k.at(x + q * Math.cos(a), y, z - q * Math.sin(a)); });
  face(m, ps, [0, 1, 0], c);
};
/** A block of snow, sawn: its middle (its foot on the ground), long, high, thick, and which way it is turned. */
function block(m: Mesh, k: Held, x: number, y: number, z: number, [l, h, w]: V3, yaw: number, id: number) {
  const [c, s] = [Math.cos(yaw) / 2, Math.sin(yaw) / 2],
    q = k.size;
  box(m, k.at(x, y + h / 2, z), [l * c * q, 0, l * s * q], [0, (h / 2) * q, 0], [-w * s * q, 0, w * c * q], mix(SNOW, CUT, 0.12 + 0.3 * rng(id)()));
}

/** On a box by a hole in the ice, a wall of snow at the back: a short rod goes up and down, and now and then up high, slowly. */
const fishing = (o: Own): Folk => {
  const HOLE = 1.02,
    // how high the rod's tip is over the round
    tip = (u: number) => 0.62 + 0.07 * Math.max(0, wave(4 * u)) * smooth(0.54, 0.48, u) + 0.42 * smooth(0.5, 0.74, u) * smooth(1, 0.76, u),
    at = (u: number): Doing => {
      const y = tip(u),
        up = (y - 0.62) / 0.42,
        hand: V3 = [0.44 - 0.04 * up, 0.6 + 0.3 * up, 0.13];
      return { hip: [0, 0.4, 0], bend: 0.5 - 0.2 * up, head: 0.62 - 0.12 * up + 0.03 * wave(u), turn: -0.06, face: 0.06, feet: [[0.44, 0.08, 0.19], [0.4, 0.08, -0.17]], toes: [0, 0], hands: [hand, [0.33, 0.5, -0.1]] };
    };
  return {
    ...o,
    walk: [0, 6],
    run: [0, 6],
    look: { ...at(0), bend: 0.16, head: -0.16, face: 0.35, turn: 0.1 },
    at: (_c, u) => at(u),
    more(m, k, _d, clip, u) {
      const h = k.hands[0],
        y = tip(clip === "raise" ? 0 : u),
        s = k.size,
        end = k.at(HOLE, y + 0.16, 0.0);
      rod(m, k, [along(h, norm(sub(end, h)), -0.07 * s), h, end], 0.013, ASH);
      rod(m, k, [end, k.at(HOLE, 0.01, 0)], k.detail ? 0.004 : 0.007, LINE);
      // the hole: dark water, the wet rim, and the ice that was chipped out of it
      disc(m, k, HOLE, 0, 0.3, 0.012, mix(SNOW, CUT, 0.75));
      disc(m, k, HOLE, 0, 0.19, 0.02, DEEP);
      const R = rng(o.seed * 3);
      for (let i = 0; i < [3, 9, 20][k.detail]; i++) {
        const a = -0.4 + 3.5 * R(), q = 0.34 + 0.24 * R(), e = (0.014 + 0.026 * R()) * s, w = R() * 3;
        box(m, k.at(HOLE + q * Math.cos(a), 0.012, q * Math.sin(a)), [e * Math.cos(w), 0, e * Math.sin(w)], [0.4 * e, e * 0.5, 0], [-e * 0.8 * Math.sin(w), 0, e * 0.8 * Math.cos(w)], mix(SNOW, CUT, R()));
      }
      // what has been caught, laid in a row on the snow
      const n = [6, 7, 10][k.detail];
      for (let i = 0; i < 4; i++) {
        const x = 0.5 + 0.13 * i, z = -0.62 - 0.05 * Math.sin(i * 2.3), l = 0.36 + 0.07 * Math.sin(i * 4.1),
          c = tone(FISH, 0.85 + 0.1 * (i % 3)),
          ring = (t: number, a: number, b: number): Ring => ({ c: k.at(x + 0.03 * Math.sin(t * 3 + i), 0.035, z - l * t), w: a * s, h: b * s });
        loft(m, [ring(0, 0.01, 0.012), ring(0.14, 0.03, 0.03), ring(0.42, 0.036, 0.036), ring(0.76, 0.016, 0.018), ring(0.84, 0.01, 0.014), ring(1, 0.036, 0.008)], n, [0, 1, 0], (_i, a, q) => (Math.sin(a * TAU) > 0.4 ? tone(q, 0.72) : q), c);
      }
      // the box, a hide over it
      box(m, k.at(-0.04, 0.155, 0), [0.21 * s, 0, 0], [0, 0.155 * s, 0], [0, 0, 0.29 * s], tone(ASH, 0.8));
      box(m, k.at(-0.04, 0.32, 0), [0.24 * s, 0, 0], [0, 0.022 * s, 0], [0, 0, 0.33 * s], HIDE);
      // the long chisel, stood in the snow
      rod(m, k, [k.at(0.62, 0, 0.74), k.at(0.56, 1.45, 0.8)], 0.02, ASH);
      rod(m, k, [k.at(0.632, 0, 0.73), k.at(0.62, 0.3, 0.742)], 0.026, STEEL);
      // blocks set against the wind
      for (let i = 0; i < 3; i++) block(m, k, -0.72 + 0.13 * Math.abs(i - 1), -0.015, (i - 1) * 0.66, [0.22, 0.56, 0.64], 0.3 * (1 - i), i + 2);
      for (let i = 0; i < 2; i++) block(m, k, -0.67 + 0.02 * i, 0.52, (i - 0.5) * 0.7, [0.21, 0.42, 0.62], 0.16 * (1 - 2 * i), i + 7);
    },
  };
};

/** Bent over a pit in the snow, sawing a block out of its side with a long blade; two strokes a round, and what is cut stands by. */
const cutting = (o: Own): Folk => {
  const stroke = (u: number) => wave(2 * u, 0.25), // 1 up, -1 down
    at = (u: number): Doing => {
      const y = stroke(u);
      return {
        hip: [-0.14, 0.815 + 0.012 * y, 0], bend: 0.86 - 0.09 * y, head: 1.05 - 0.08 * y, turn: 0.16 + 0.05 * y, face: 0.05, feet: [[-0.3, 0.09, 0.17], [0.16, 0.08, -0.16]], toes: [0.1, 0],
        hands: [[0, 0, 0], [0, 0, 0]], tool: { from: [0.5, 0.88 + 0.115 * y, 0.02], to: [0.68, 0.15 + 0.115 * y, 0.04], grips: [0.03, 0.12] },
      };
    };
  return {
    ...o,
    walk: [0, 2.4],
    run: [0, 1.8],
    handle: 0.86,
    look: { ...at(0.25), hip: [-0.05, 0.875, 0], bend: 0.12, head: -0.12, turn: 0.1, face: 0.3, hands: [[0, 0, 0], [0, 0, 0]], tool: { from: [0.36, 0.98, 0.04], to: [0.6, 0.2, 0.05], grips: [0.03, 0.12] } },
    at: (_c, u) => at(u),
    more(m, k, d) {
      const s = k.size,
        [a, b] = [k.at(...d.tool!.from), k.at(...d.tool!.to)],
        way = norm(sub(b, a)),
        side: V3 = [-way[1], way[0], 0],
        heel = along(a, way, 0.15 * s);
      rod(m, k, [along(a, way, -0.05 * s), heel], 0.021, ASH);
      // the blade, broad at the heel
      const W = 0.045 * s;
      for (const f of [1, -1]) face(m, [along(heel, side, -W), along(heel, side, W), along(b, side, W * 0.35), along(b, side, -W * 0.6)].map((p) => add(p, [0, 0, 0.004 * f])), [0, 0, f], tone(STEEL, 1.15));
      // the bank, sawn to a face; the block being cut out of it, a line of shade round it
      block(m, k, 1.12, -0.02, 0, [0.76, 0.5, 1.5], 0, 3);
      block(m, k, 0.62, -0.02, 0.24, [0.2, 0.47, 0.62], 0.02, 11);
      block(m, k, 0.61, -0.02, -0.5, [0.22, 0.27, 0.4], 0.1, 6);
      // what is cut: some stacked, one on its edge
      for (const [x, y, z, yaw, id] of [[-1.05, -0.015, 0.7, 0.35, 5], [-1.0, 0.23, 0.68, 0.18, 8], [-1.12, -0.015, 0.16, 0.6, 12], [-1.08, 0.23, 0.2, 0.42, 14], [-1.04, 0.48, 0.42, 1.2, 9]] as const) block(m, k, x, y, z, [0.62, 0.24, 0.4], yaw, id);
      block(m, k, -0.3, -0.015, -0.95, [0.66, 0.44, 0.2], 0.35, 15);
    },
  };
};

/** Leaning into a rope over the shoulder, a loaded sled behind; at rest the rope hangs and they look back along the way. */
const hauling = (o: Own): Folk => {
  const rest = (u: number): Doing => ({ hip: [0, 0.888, 0.02 * wave(u)], bend: 0.1 + 0.02 * wave(2 * u), head: 0.02, turn: 0.12 * wave(u, 0.1), face: 0.55 * wave(u, 0.05), feet: [[0.06, 0.08, 0.13], [-0.08, 0.08, -0.12]], toes: [0, 0], hands: [[0.2, 1.02, 0.12], [0.06, 0.84, -0.26]] });
  return {
    ...o,
    walk: [0.92, 1.16],
    run: [1.08, 0.94],
    look: { ...rest(0), bend: 0.02, head: -0.2, face: 0.1 },
    at(clip, u) {
      if (clip === "graze") return rest(u);
      const w = walking(u, (clip === "walk" ? this.walk : this.run)[0]),
        lean = clip === "walk" ? 0.33 : 0.4;
      return { ...w, hip: [w.hip[0] - 0.02, w.hip[1] - 0.02, w.hip[2]], bend: lean, head: 0.2, turn: 0.4 * w.turn, hands: [[0.4, 1.06 + w.hip[1] - 0.885, 0.13], [0.36, 0.98 + w.hip[1] - 0.885, 0.03]] };
    },
    more(m, k, _d, clip) {
      const s = k.size,
        slack = clip === "graze" || clip === "raise",
        bow = k.at(-1.62, 0.3, 0),
        over = k.spine(0.5, -0.1, 0.1),
        [h0, h1] = k.hands,
        q = [3, 6, 10][k.detail];
      // the rope: from the hands over the shoulder and down to the sled
      rod(m, k, slack ? [h1, h1, h0] : [h1, h0, mix(h0, over, 0.6)], 0.014, LINE);
      const from = slack ? h0 : over;
      if (!slack) rod(m, k, [mix(h0, over, 0.6), add(over, [0, 0.03 * s, 0]), along(over, norm(sub(bow, over)), 0.05 * s)], 0.014, LINE);
      else rod(m, k, [h0, along(h0, [0, -1, 0], 0.04 * s), along(h0, [0, -1, 0], 0.08 * s)], 0.014, LINE);
      rod(m, k, Array.from({ length: q + 1 }, (_, i) => { const t = i / q, p = mix(from, bow, t); return [p[0], Math.max(0.03, p[1] - (slack ? 0.62 : 0.05) * s * Math.sin(Math.PI * t ** (slack ? 0.7 : 1))), p[2]] as V3; }), 0.014, LINE);
      // the sled: two runners turned up in front, bars across, the load lashed down under a hide, two skins rolled on top
      const X = (t: number) => lerp(-3.3, -1.55, t);
      for (const z of [0.27, -0.27]) {
        const n = [3, 6, 10][k.detail];
        rod(m, k, Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return k.at(X(t), 0.03 + 0.3 * smooth(0.72, 1.04, t) ** 1.5, z); }), 0.03, tone(ASH, 0.85));
        rod(m, k, [k.at(X(0), 0.2, z * 0.95), k.at(X(0.5), 0.2, z * 0.95), k.at(X(0.95), 0.27, z * 0.9)], 0.02, ASH);
        for (const t of [0.06, 0.4, 0.72]) rod(m, k, [k.at(X(t), 0.03, z), k.at(X(t), 0.1, z * 0.97), k.at(X(t), 0.2, z * 0.95)], 0.018, ASH);
      }
      rod(m, k, [k.at(X(1), 0.31, -0.28), k.at(X(1), 0.31, 0), k.at(X(1), 0.31, 0.28)], 0.022, ASH);
      const cloth = hex("#8d7350"),
        n = [8, 14, 24][k.detail],
        lump = (t: number) => 0.8 + 0.2 * Math.sin(t * 9 + o.seed),
        ropes = [0.2, 0.5, 0.8],
        rows = k.detail ? [0, 0.04, 0.12, 0.17, 0.2, 0.23, 0.33, 0.43, 0.47, 0.5, 0.53, 0.63, 0.73, 0.77, 0.8, 0.83, 0.92, 0.98, 1] : [0, 0.06, 0.35, 0.65, 0.94, 1];
      loft(m, rows.map((t): Ring => { const e = Math.min(1, Math.min(t, 1 - t) / 0.1 + 0.25) ** 0.6, tied = k.detail ? Math.min(...ropes.map((r) => Math.min(1, 0.86 + 5 * Math.abs(t - r)))) : 1; return { c: k.at(X(0.05 + 0.82 * t), 0.34 + 0.03 * lump(t), 0), w: 0.31 * e * tied * s, h: 0.17 * lump(t) * e * tied * s, col: tone(cloth, ropes.some((r) => Math.abs(r - t) < 0.01) && k.detail ? 0.5 : 0.92 + 0.12 * lump(t)) }; }), n, [0, 0, 1], (_i, a, c) => mix(c, SNOW, 0.5 * smooth(0.8, 1, Math.sin(a * TAU)) * (k.detail ? 1 : 0.5)), cloth);
      for (const [i, z] of [0.1, -0.1].entries()) loft(m, [0, 0.02, 0.5, 0.98, 1].map((t): Ring => ({ c: k.at(lerp(-2.95, -2.0, t) + 0.12 * i, 0.57, z), w: (t % 1 ? 0.085 : 0.05) * s, h: (t % 1 ? 0.085 : 0.05) * s })), [6, 8, 12][k.detail], [0, 0, 1], (r, _a, c) => (r === 0 || r === 4 ? tone(c, 0.6) : c), i ? hex("#c9b48c") : hex("#7d4a3c"));
    },
  };
};

/** In a long robe, a tall staff in one hand: at the head of a caravan. Waiting, both hands on the staff. */
const leading = (o: Own): Folk => {
  const rest = (u: number): Doing => ({ hip: [0, 0.89, 0.015 * wave(u)], bend: 0.12, head: 0.02 + 0.03 * wave(2 * u), turn: 0.08 * wave(u, 0.1), face: 0.4 * wave(u, 0.02), feet: [[0.05, 0.08, 0.12], [-0.06, 0.08, -0.12]], toes: [0, 0], hands: [[0.33, 1.2, 0.09], [0.32, 1.1, 0.03]] });
  // where the staff's foot is over the walk: put down ahead, left behind, swung forward (once in two steps)
  const foot = (u: number, long: number): V3 => {
    const p = ((u - 0.5) % 1 + 1) % 1,
      half = 0.31 * long;
    if (p < 0.62) return [0.34 + lerp(half, -half, p / 0.62), 0, 0.3];
    const s = (p - 0.62) / 0.38;
    return [0.34 + lerp(-half, half, s * s * (3 - 2 * s)), 0.13 * Math.sin(Math.PI * s), 0.3 + 0.05 * Math.sin(Math.PI * s)];
  };
  return {
    ...o,
    walk: [1.02, 1.12],
    run: [1.2, 0.92],
    look: { ...rest(0), bend: 0.03, head: -0.18, face: 0.1 },
    at(clip, u) {
      if (clip === "graze") return rest(u);
      const long = (clip === "walk" ? this.walk : this.run)[0],
        w = walking(u, long),
        f = foot(u, long);
      return { ...w, bend: 0.1, turn: 0.5 * w.turn, hands: [[lerp(0.3, f[0], 0.35), 1.16 + 0.8 * f[1], 0.27], w.hands[1]] };
    },
    more(m, k, _d, clip, u) {
      const f: V3 = clip === "walk" || clip === "run" ? foot(u, (clip === "walk" ? this.walk : this.run)[0]) : [0.36, 0, 0.06],
        a = k.at(...f),
        h = k.hands[0],
        way = norm(sub(h, a));
      rod(m, k, [a, h, along(a, way, 1.92 * k.size)], 0.016, ASH);
    },
  };
};

/** On their heels by the fire: the pot goes up at arm's length and pours a long thin stream into a glass, and comes down again. */
const pouring = (o: Own): Folk => {
  const lift = (u: number) => smooth(0.02, 0.4, u) * smooth(0.98, 0.62, u),
    at = (u: number): Doing => {
      const y = lift(u);
      return { hip: [0, 0.27, 0], bend: 0.3 - 0.14 * y, head: 0.55 - 0.3 * y, turn: -0.12 * y, face: 0.1, feet: [[-0.03, 0.09, 0.13], [-0.05, 0.09, -0.13]], toes: [2.75, 2.75], hands: [[0.42 - 0.18 * y, 0.56 + 0.62 * y, 0.17], [0.47, 0.45, -0.1]] };
    };
  return {
    ...o,
    walk: [0, 5],
    run: [0, 5],
    look: { ...at(0), bend: 0.1, head: -0.1, face: 0.4 },
    at: (_c, u) => at(u),
    more(m, k, _d, clip, u) {
      const s = k.size,
        n = [6, 9, 16][k.detail],
        pour = clip === "raise" ? 0 : smooth(0.12, 0.34, u) * smooth(0.86, 0.68, u),
        [h, g] = k.hands,
        tip = 0.85 * smooth(0, 0.4, pour) + 0.1,
        // the pot hangs from its handle at the back and tips toward the glass
        P = (x: number, y: number, z = 0): V3 => { const [c, i] = [Math.cos(tip), Math.sin(tip)], X = x * c + y * i, Y = y * c - x * i; return [h[0] + X * s, h[1] + Y * s, h[2] + (z - 0.42 * (X + 0.02)) * s]; },
        ring = (y: number, r: number, col?: V3): Ring => ({ c: P(0.12, y), w: r * s, h: r * s, col });
      loft(m, [ring(-0.13, 0.06), ring(-0.1, 0.082), ring(-0.03, 0.078), ring(0.03, 0.05), ring(0.05, 0.053, tone(BRASS, 0.7)), ring(0.085, 0.03), ring(0.12, 0.012), ring(0.14, 0.014)], n, [1, 0, 0], (i, a, c) => tone(c, 0.85 + 0.3 * Math.max(0, Math.sin(a * TAU + 1)) - (i === 4 ? 0.2 : 0)), BRASS);
      const mouth = P(0.31, 0.05);
      rod(m, k, [P(0.18, -0.08), P(0.25, -0.03), mouth], 0.014, BRASS);
      rod(m, k, [P(0.06, 0.02), P(-0.02, 0.0), P(0.05, -0.09)], 0.012, tone(BRASS, 0.6));
      // the stream, as thin as a pencil: it comes down from the spout, and goes back up into it
      const glass = add(g, [0.06 * s, 0.03 * s, 0.01 * s]),
        low = mix(add(mouth, [0, -0.01 * s, 0]), glass, pour);
      rod(m, k, [mouth, mix(mouth, low, 0.5), low], (k.detail ? 0.006 : 0.011) * smooth(0, 0.2, pour) + 0.0005, hex("#b0703a"));
      const cup = (c: V3, r = 0.03) => loft(m, [-0.045, 0.045, 0.046].map((y, i): Ring => ({ c: add(c, [0, y * s, 0]), w: (i === 2 ? 0.6 : 1) * r * s, h: (i === 2 ? 0.6 : 1) * r * s, col: i ? hex("#a8622e") : undefined })), [4, 6, 10][k.detail], [1, 0, 0], (_i, _a, c) => c, hex("#cfe0d8"));
      cup(glass);
      // a rug under them, and a tray with more glasses
      const T = 0.012;
      face(m, [k.at(-0.55, T, -0.85), k.at(-0.55, T, 0.85), k.at(0.62, T, 0.85), k.at(0.62, T, -0.85)], [0, 1, 0], hex("#8e3a30"));
      for (const [a, b, c] of [[-0.8, -0.7, "#d8b06a"], [0.7, 0.8, "#d8b06a"], [-0.1, 0.1, "#31506e"]] as const) face(m, [k.at(-0.55, T * 1.8, a), k.at(-0.55, T * 1.8, b), k.at(0.62, T * 1.8, b), k.at(0.62, T * 1.8, a)], [0, 1, 0], hex(c));
      disc(m, k, 0.86, -0.12, 0.27, 0.05, BRASS);
      loft(m, [0, 0.05].map((y): Ring => ({ c: k.at(0.86, y, -0.12), w: (0.2 + 1.4 * y) * s, h: (0.2 + 1.4 * y) * s })), n, [1, 0, 0], (_i, _a, c) => c, tone(BRASS, 0.7));
      for (let i = 0; i < 4; i++) cup(k.at(0.86 + 0.13 * Math.cos(i * 1.6), 0.1, -0.12 + 0.13 * Math.sin(i * 1.6)));
    },
  };
};

const cold = { ...plain, head: "hood", high: 1 },
  PEOPLE: Record<string, Folk> = {
    "folk-fisher": fishing({ seed: 5, tall: 1.7, wears: { ...cold, coat: "#a8402f", trousers: "#6d5b48" } }),
    "folk-cutter": cutting({ seed: 12, tall: 1.72, wears: { ...cold, coat: "#c08a3c", trousers: "#4c4740" } }),
    "folk-hauler": hauling({ seed: 7, tall: 1.74, wears: { ...cold, coat: "#3f6484", trousers: "#37546d" } }),
    "folk-leader": leading({ seed: 10, tall: 1.76, wears: { ...plain, coat: "#33496b", skirt: "#33496b", head: "bare", kerchief: "#e2d6bc", beard: 1 } }),
    "folk-tea": pouring({ seed: 14, tall: 1.7, wears: { ...plain, coat: "#d9ccb0", trousers: "#b9a98a", head: "bare", kerchief: "#8e3a30" } }),
  };
/** Triangles, far, middle and near: with what they have about them. */
export const FAR_FOLK = known(PEOPLE, [1500, 4000, 17000]);
