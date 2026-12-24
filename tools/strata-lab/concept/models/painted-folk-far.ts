// People at work where there is little else that moves: on the ice someone fishing through a hole, someone cutting
// blocks of snow, someone hauling a loaded sled; in the dunes someone at the head of a caravan, someone pouring
// tea by the fire. Made and posed as the people of the hamlets are (painted-folk.ts), with no faces.
import { type Ring, loft } from "./creature";
import { box, face } from "./build";
import { type Doing, type Folk, beats, known, plain, rod, walking } from "./painted-folk";
import { Mesh, type V3, add, along, hex, lerp, mix, norm, rng, smooth, sub, tone, tube } from "./mesh";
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
/** A block of snow, sawn by hand: its middle (its foot on the ground), long, high, thick, and which way it is turned. No two are of a size,
 * none stands quite straight, and wind and sun have rounded their edges. */
function block(m: Mesh, k: Held, x: number, y: number, z: number, [l, h, w]: V3, yaw: number, id: number, true_ = 0) {
  const R = rng(id * 7 + 1),
    r = (a: number) => a * (2 * R() - 1) * (1 - true_),
    [L, H, W] = [l * (1 + r(0.09)), h * (1 + r(0.1)), w * (1 + r(0.12))],
    [tip, dip, yw] = [r(0.045), r(0.06), yaw + r(0.09)],
    [c, s] = [Math.cos(yw), Math.sin(yw)],
    P = [-1, 1].map((a) => [-1, 1].map((b) => [-1, 1].map((d): V3 => {
      const X = (a * L) / 2 + r(0.018), Z = (d * W) / 2 + r(0.018), Y = b > 0 ? H + r(0.022) + tip * X + dip * Z : 0, lean = (tip * Y) / 2;
      return k.at(x + (X - lean) * c - Z * s, y + Y, z + (X - lean) * s + Z * c);
    }))),
    mid = mix(P[0][0][0], P[1][1][1], 0.5),
    col = tone(mix(SNOW, CUT, 0.1 + 0.42 * R()), 0.93 + 0.08 * R()),
    worn = k.detail ? 0.032 * k.size : 0,
    side = (a: V3, b: V3, d: V3, e: V3) => {
      const q = [a, b, d, e],
        f = mix(mix(a, d, 0.5), mix(b, e, 0.5), 0.5),
        out = norm(sub(f, mid)),
        shade = tone(col, out[1] > 0.5 ? 1.03 : 0.97);
      if (!worn) return face(m, q, out, shade);
      // the corners are gone, the middle is where it was sawn
      const E = q.map((p) => along(p, norm(sub(mid, p)), worn * 0.8)),
        I = q.map((p) => along(p, norm(sub(f, p)), worn * 1.6)),
        o = q.map((p) => m.v(along(p, norm(sub(mid, p)), worn * 0.8), tone(shade, 0.99), norm(sub(p, mid)), 0, 1)),
        i = I.map((p, n) => m.v(p, tone(shade, 0.97 + 0.07 * R()), norm(along(out, norm(sub(q[n], mid)), 0.16)), 0, 1));
      for (let n = 0; n < 4; n++) m.quad(o[n], o[(n + 1) % 4], i[(n + 1) % 4], i[n]);
      if (E.length && k.detail > 1) {
        // the saw has left it a little hollow, a little full
        const g = m.v(along(f, out, r(0.02)), tone(shade, 0.95 + 0.06 * R()), out, 0, 1);
        for (let n = 0; n < 4; n++) m.tri(i[n], i[(n + 1) % 4], g);
      } else m.quad(i[0], i[1], i[2], i[3]);
    };
  for (const n of [0, 1]) {
    side(P[n][0][0], P[n][1][0], P[n][1][1], P[n][0][1]);
    side(P[0][0][n], P[1][0][n], P[1][1][n], P[0][1][n]);
  }
  side(P[0][1][0], P[1][1][0], P[1][1][1], P[0][1][1]);
}
/** Snow the wind has laid against something: a low heap, steep on one side, that runs out flat. */
function drift(m: Mesh, k: Held, x: number, z: number, long: number, wide: number, high: number, yaw: number, id: number) {
  const n = [6, 10, 20][k.detail],
    rows = k.detail ? [0, 0.34, 0.66, 0.88, 1] : [0, 0.6, 1],
    R = rng(id * 13 + 5),
    w = [R() * TAU, R() * TAU],
    [c, s] = [Math.cos(yaw), Math.sin(yaw)],
    at = (t: number, a: number): V3 => {
      const q = t * (1 + 0.12 * Math.sin(2 * a + w[0]) + 0.08 * Math.sin(3 * a + w[1])),
        X = long * (q * Math.cos(a) + 0.18 * (1 - t)), Z = wide * q * Math.sin(a);
      return k.at(x + X * c - Z * s, t > 0.99 ? -0.012 : high * (1 - t * t) ** 1.5 * (1 + 0.14 * Math.sin(a + w[1])), z + X * s + Z * c);
    },
    top = m.v(at(0, 0), SNOW, [0, 1, 0], 0, 1),
    ids = rows.slice(1).map((t) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, p = at(t, a), o = sub(p, at(0, 0)); return m.v(p, tone(mix(SNOW, CUT, 0.16 * t), 1), norm([o[0] * 0.6 * high, 0.75 * long, o[2] * 0.6 * high]), 0, 1); }));
  for (let i = 0; i < n; i++) {
    m.tri(top, ids[0][i], ids[0][(i + 1) % n]);
    for (let j = 1; j < ids.length; j++) m.quad(ids[j - 1][i], ids[j - 1][(i + 1) % n], ids[j][(i + 1) % n], ids[j][i]);
  }
}

/** On a box by a hole in the ice, a wall of snow at the back. They sit still; the rod gives a jerk, and later another; a glance aside; then
 * something bites, they bend to it, and throw their weight back. */
const fishing = (o: Own): Folk => {
  const HOLE = 1.02,
    // how high the rod's tip is over the round
    tip = (u: number) => beats(u, [0.62, 0.62, 0.79, 0.61, 0.62, 0.62, 0.62, 0.7, 0.6, 1.1, 1.04, 0.72]),
    at = (u: number): Doing => {
      const y = tip(u),
        up = (y - 0.62) / 0.42,
        back = beats(u, [0, 0, 0.06, 0, 0, 0, 0, -0.12, -0.2, 1, 0.86, 0.3]),
        hand: V3 = [0.44 - 0.08 * Math.max(0, back), 0.6 + 0.3 * up, 0.13];
      return {
        hip: [-0.05 * Math.max(0, back), 0.4, 0], bend: 0.5 - 0.3 * back, head: beats(u, [0.62, 0.62, 0.62, 0.62, 0.34, 0.34, 0.62, 0.68, 0.68, 0.6, 0.66, 0.62]), turn: -0.06 - 0.12 * Math.max(0, back),
        face: beats(u, [0.06, 0.06, 0.06, 0.06, 0.72, 0.72, 0.06, 0.02, 0.02, 0.06, 0.06, 0.06]), feet: [[0.44, 0.08, 0.19], [0.4, 0.08, -0.17]], toes: [0, 0],
        // (when it bites the other hand goes out to the line)
        hands: [hand, mix([0.33, 0.5, -0.1], [0.5, 0.66, -0.04], beats(u, [0, 0, 0, 0, 0, 0, 0, 0, 0.5, 0.4, 1, 0.3]))],
      };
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
      for (const [x, z, l, h, w, yaw, id] of [[-0.6, -0.64, 0.24, 0.5, 0.56, 0.34, 2], [-0.74, -0.02, 0.22, 0.6, 0.7, 0.03, 3], [-0.62, 0.66, 0.25, 0.44, 0.6, -0.36, 4]] as const) block(m, k, x, -0.015, z, [l, h, w], yaw, id);
      block(m, k, -0.68, 0.53, -0.3, [0.21, 0.4, 0.66], 0.2, 7);
      block(m, k, -0.7, 0.54, 0.29, [0.2, 0.24, 0.46], -0.12, 9);
      drift(m, k, -0.98, 0.1, 0.42, 1.02, 0.34, 0.06, 1);
      drift(m, k, -0.55, 0.98, 0.42, 0.26, 0.2, 0.5, 2);
    },
  };
};

/** Bent over a pit in the snow, sawing a block out of its side with a long blade: three strokes, a stop; they draw it out, ease their back and look
 * at what is cut, then bend and set it in again. */
const cutting = (o: Own): Folk => {
  const at = (u: number): Doing => {
      // the blade, 1 up and -1 down; how far they have straightened; the look aside
      const y = beats(u, [0.9, -1, 0.75, -1, 1, -0.8, -0.8, 1.25, 1.4, 1.4, 1.05, 0.9]),
        up = beats(u, [0, 0, 0, 0, 0, 0, 0, 0.5, 1, 1, 0.3, 0]),
        push = Math.max(0, -y);
      return {
        hip: [-0.18 + 0.06 * push + 0.07 * up, 0.825 - 0.045 * push + 0.035 * up, 0], bend: 0.74 + 0.2 * push - 0.46 * up, head: 1.0 - 0.72 * up, turn: 0.18 - 0.07 * push, face: beats(u, [0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.75, 0.75, 0.1, 0.05]),
        feet: [[-0.3, 0.09, 0.17], [0.16, 0.08, -0.16]], toes: [0.1, 0],
        hands: [[0, 0, 0], [0, 0, 0]], tool: { from: [0.5 - 0.06 * up, 0.9 + 0.17 * y, 0.02], to: [0.68 - 0.03 * up, 0.2 + 0.17 * y, 0.04], grips: [0.03, 0.12] },
      };
    };
  return {
    ...o,
    walk: [0, 2.4],
    run: [0, 1.8],
    handle: 0.86,
    look: { ...at(0), hip: [-0.05, 0.875, 0], bend: 0.12, head: -0.12, turn: 0.1, face: 0.3, hands: [[0, 0, 0], [0, 0, 0]], tool: { from: [0.36, 0.98, 0.04], to: [0.6, 0.2, 0.05], grips: [0.03, 0.12] } },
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
      block(m, k, 1.12, -0.02, 0, [0.76, 0.5, 1.5], 0, 3, 0.5);
      block(m, k, 0.62, -0.02, 0.24, [0.2, 0.46, 0.62], 0.02, 11, 0.6);
      block(m, k, 0.61, -0.02, -0.5, [0.22, 0.27, 0.4], 0.1, 6);
      drift(m, k, 1.55, 0.1, 0.5, 1.1, 0.42, 0.05, 3);
      drift(m, k, 1.05, 0.92, 0.7, 0.34, 0.3, 0.1, 4);
      drift(m, k, 1.0, -0.94, 0.62, 0.36, 0.3, -0.1, 5);
      // what is cut: some stacked, one on its edge
      for (const [x, y, z, yaw, id] of [[-1.05, -0.015, 0.76, 0.35, 5], [-1.02, 0.245, 0.72, 0.12, 8], [-1.14, -0.015, 0.14, 0.66, 12], [-1.06, 0.235, 0.17, 0.4, 14], [-1.07, 0.49, 0.44, 1.3, 9]] as const) block(m, k, x, y, z, [0.6 - 0.02 * (id % 5), 0.25, 0.36 + 0.02 * (id % 4)], yaw, id);
      drift(m, k, -1.38, 0.5, 0.36, 0.7, 0.16, 0.3, 6);
      block(m, k, -0.3, -0.015, -0.95, [0.66, 0.44, 0.2], 0.35, 15);
    },
  };
};

/** Leaning into a rope over the shoulder, a loaded sled behind; at rest the rope hangs and they look back along the way. */
const hauling = (o: Own): Folk => {
  const rest = (u: number): Doing => {
    // (they look back at the load; a deep breath; the weight goes to the other leg; a look the other way)
    const side = beats(u, [1, 1, 1, 1, 1, 1, -1, -1, -1, -1, -1, 1]),
      sigh = beats(u, [0, 0, 0, 0, 1, 0.2, 0, 0, 0, 0, 0, 0]);
    return {
      hip: [0, 0.885 - 0.004 * side, 0.022 * side], bend: 0.12 - 0.07 * sigh, head: 0.04 - 0.1 * sigh, turn: beats(u, [0, 0.22, 0.22, 0.22, 0, 0, 0, 0, -0.1, -0.1, 0, 0]),
      face: beats(u, [0, 0.95, 0.95, 0.95, 0.1, 0, 0, 0, -0.6, -0.6, -0.6, 0]), feet: [[0.06, 0.08, 0.13], [-0.08, 0.08, -0.12]], toes: [0, 0], hands: [[0.2, 1.02 + 0.02 * sigh, 0.12], [0.06, 0.84, -0.26]],
    };
  };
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
        n = [8, 14, 17][k.detail],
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
  const rest = (u: number): Doing => {
    // (a long look to one side, the weight comes on to the staff, a look back along the caravan)
    const on = beats(u, [0, 0, 0, 0, 0, 1, 1, 1, 1, 0.1, 0, 0]);
    return {
      hip: [0.012 * on, 0.89 - 0.006 * on, 0.016 - 0.03 * on], bend: 0.1 + 0.08 * on, head: 0.03, turn: beats(u, [0, 0, 0.1, 0.1, 0.1, 0, 0, -0.16, -0.16, -0.16, 0, 0]), face: beats(u, [0, 0, 0.62, 0.62, 0.62, 0.1, 0.1, -0.85, -0.85, -0.85, 0, 0]),
      feet: [[0.05, 0.08, 0.12], [-0.06, 0.08, -0.12]], toes: [0, 0], hands: [[0.33, 1.2, 0.09], [0.32, 1.1, 0.03]],
    };
  };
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

/** On their heels by the fire. They lean in and tip the pot, up it goes at arm's length and stays there while a long thin stream falls into the glass;
 * down, and the glass is held out to whoever sits beside them. */
const pouring = (o: Own): Folk => {
  const TILT = [0.08, 0.08, 0.8, 0.95, 1, 1, 0.92, 0.2, 0.08, 0.08, 0.08, 0.08],
    // the stream: how far its lower end has come from the spout to the glass, and its upper end after it
    LOW = [0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0],
    HIGH = [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0],
    THICK = [0, 0, 1, 1, 1, 1, 0.8, 0.1, 0, 0, 0, 0],
    at = (u: number): Doing => {
      const y = beats(u, [0, 0, 0.3, 0.9, 1.03, 1, 0.97, 0.22, 0, 0, 0, 0]),
        give = beats(u, [0, 0, 0, 0, 0, 0, 0, 0, 0.7, 1, 1, 0.2]);
      return {
        hip: [0.02 * give - 0.02 * y, 0.27, 0], bend: beats(u, [0.26, 0.26, 0.4, 0.14, 0.1, 0.1, 0.12, 0.36, 0.34, 0.4, 0.4, 0.28]), head: beats(u, [0.4, 0.4, 0.55, 0.42, 0.42, 0.42, 0.42, 0.55, 0.2, 0.16, 0.16, 0.36]), turn: -0.14 * y + 0.2 * give,
        face: beats(u, [0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, -0.6, -0.6, -0.6, 0]), feet: [[-0.03, 0.09, 0.13], [-0.05, 0.09, -0.13]], toes: [2.75, 2.75],
        hands: [[0.4 - 0.2 * y, 0.53 + 0.66 * y, 0.19], mix([0.47, 0.45, -0.1], [0.55, 0.58, -0.22], give)],
      };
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
        [h, g] = k.hands,
        t = clip === "raise" ? 0 : u,
        tip = beats(t, TILT),
        // the pot hangs from its handle at the back and tips toward the glass
        P = (x: number, y: number, z = 0): V3 => { const [c, i] = [Math.cos(tip), Math.sin(tip)], X = x * c + y * i, Y = y * c - x * i; return [h[0] + X * s, h[1] + Y * s, h[2] + (z - 0.42 * (X + 0.02)) * s]; },
        ring = (y: number, r: number, col?: V3): Ring => ({ c: P(0.12, y), w: r * s, h: r * s, col });
      loft(m, [ring(-0.13, 0.06), ring(-0.1, 0.082), ring(-0.03, 0.078), ring(0.03, 0.05), ring(0.05, 0.053, tone(BRASS, 0.7)), ring(0.085, 0.03), ring(0.12, 0.012), ring(0.14, 0.014)], n, [1, 0, 0], (i, a, c) => tone(c, 0.85 + 0.3 * Math.max(0, Math.sin(a * TAU + 1)) - (i === 4 ? 0.2 : 0)), BRASS);
      const mouth = P(0.31, 0.05);
      rod(m, k, [P(0.18, -0.08), P(0.25, -0.03), mouth], 0.014, BRASS);
      rod(m, k, [P(0.06, 0.02), P(-0.02, 0.0), P(0.05, -0.09)], 0.012, tone(BRASS, 0.6));
      // the stream: it leaves the spout forward and falls, thinner the faster it goes; at the end the last of it falls after
      const glass = add(g, [0.06 * s, 0.03 * s, 0.01 * s]),
        q = [4, 8, 14][k.detail],
        [a, b, thick] = [beats(t, HIGH), beats(t, LOW), beats(t, THICK)],
        fall = (x: number): V3 => [lerp(mouth[0], glass[0], 1 - (1 - x) ** 1.35), lerp(mouth[1], glass[1], 0.12 * x + 0.88 * x * x), lerp(mouth[2], glass[2], x)];
      tube(m, { p: Array.from({ length: q + 1 }, (_, i) => add(fall(lerp(a, b, i / q)), [0, -0.0004 * i, 0])), r: Array.from({ length: q + 1 }, (_, i) => ((k.detail ? 0.0075 : 0.012) * (1 - 0.45 * (i / q)) * thick + 0.0003) * s), w: Array.from({ length: q + 1 }, () => 0) }, [3, 4, 6][k.detail], () => hex("#b0703a"), {});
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
    "folk-fisher": fishing({ seed: 5, tall: 1.7, wears: { ...cold, coat: "#7d3226", trousers: "#6b5741", trim: "#cbbda4" } }),
    "folk-cutter": cutting({ seed: 12, tall: 1.72, wears: { ...cold, coat: "#6e5138", trousers: "#574736", trim: "#d3c7b0" } }),
    "folk-hauler": hauling({ seed: 7, tall: 1.74, wears: { ...cold, coat: "#5d564c", trousers: "#5a4a3a", trim: "#8f7a60" } }),
    "folk-leader": leading({ seed: 10, tall: 1.76, wears: { ...plain, coat: "#33496b", skirt: "#33496b", head: "bare", kerchief: "#e2d6bc", beard: 1 } }),
    "folk-tea": pouring({ seed: 14, tall: 1.7, wears: { ...plain, coat: "#d9ccb0", trousers: "#b9a98a", head: "bare", kerchief: "#8e3a30" } }),
  };
/** Triangles, far, middle and near: with what they have about them. */
export const FAR_FOLK = known(PEOPLE, [1500, 4000, 17000]);
