// Ships that will not sail again: one caught in the ice, white with frost (`iceship`); one far out in the sand (`sandship`). A hull is planked strake by strake on its ribs;
// what is missing shows them. Built upright about the middle of its keel, bow to +x, then laid as it lies.
import { Mesh, UP, add, along, clamp, cross, hex, lerp, mix, mul, norm, rng, smooth, sub, tone, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import { breaks, quad, sheet, stick, timber, yard, type Yard } from "./painted-homes";
import { colours, h1, habitOf, mottle } from "./painted-kit";
import { frame } from "./painted-rocks";
import type { MeshData, Model } from "./types";

// ------------------------------------------------------------ hulls

export interface Hull {
  /** Long, wide (m), and how far its keel is under y = 0. */
  L: number;
  W: number;
  D: number;
  /** How high its side is at the middle, the bow and the stern. */
  sides: [number, number, number];
  /** How full its ends are (1: a tub; 3: sharp). */
  fine: number;
}
/** How high the rail runs at `t` of the way from the stern (0) to the bow (1). */
export const railOf = (S: Hull) => (t: number) => S.sides[0] + (S.sides[1] - S.sides[0]) * Math.max(0, (t - 0.45) / 0.55) ** 2 + (S.sides[2] - S.sides[0]) * Math.max(0, (0.45 - t) / 0.45) ** 2;
/** A place on its side: `v` from the keel (0) to the rail (1), `s` which side, `inn` metres in from its skin. */
export const sideOf = (S: Hull) => {
  const rail = railOf(S);
  return (t: number, v: number, s: number, inn = 0): V3 => {
    const y = lerp(-S.D, rail(t), v),
      g = clamp((y + S.D) / (S.D + 0.75 * S.sides[0])),
      plan = Math.max(0, (1 - Math.max(0, (t - 0.5) / 0.5) ** 2.6) * (1 - 0.4 * Math.max(0, (0.4 - t) / 0.4) ** 2)),
      half = (S.W / 2) * plan ** (1 + 0.55 * S.fine * (1 - g)) * (0.06 + 0.94 * g ** 0.5) * (1 - 0.05 * smooth(0.6 * S.sides[0], S.sides[1], y));
    return [(t - 0.5) * S.L + 0.42 * (y + 0.4 * S.D) * smooth(0.78, 1, t) - 0.3 * Math.max(0, y) * smooth(0.12, 0, t), y, s * Math.max(0, half - inn)];
  };
};
export interface Planking {
  strakes: number;
  steps: number[];
  /** Its colour, strake by strake (`v` 0 at the keel, 1 at the rail), plank by plank. */
  paint: (p: V3, t: number, v: number, plank: number) => V3;
  /** Where planks are gone. */
  gone?: (t: number, v: number, s: number) => boolean;
}
export function planked(Y: Yard, S: Hull, K: Planking) {
  const side = sideOf(S);
  for (const s of [-1, 1])
    for (let j = 0; j < K.strakes; j++) {
      const [a, b] = [j / K.strakes, (j + 1) / K.strakes],
        lap = Y.detail ? 0.025 : 0;
      sheet(
        Y.m,
        K.steps,
        [a, b],
        (t, v) => {
          const p = side(t, v, s);
          return v < a + 1e-6 && lap ? along(p, [0, -0.4, s], lap) : p;
        },
        (t) => norm([(t - 0.5) * 0.8, -0.15, s]),
        (p, t, v) => {
          const id = Math.floor((t * S.L) / 5.5 + j * 0.37 + s) * 5.1 + j * 3.3;
          return tone(K.paint(p, t, (j + 0.5) / K.strakes, id), (v > a + 1e-6 ? 1.05 : 0.8) * (0.92 + 0.16 * h1(id)));
        },
        { skip: K.gone && ((t, v) => K.gone!(t, v, s)), open: (p) => 0.75 + 0.25 * smooth(-0.5, 1.5, p[1]) },
      );
    }
}
/** Its board across the stern. */
export function transom(Y: Yard, S: Hull, from: number, col: (p: V3) => V3) {
  const side = sideOf(S),
    n = [2, 3, 6][Y.detail],
    P = Array.from({ length: n + 1 }, (_, i) => side(0, lerp(from, 1, i / n), 1));
  for (let i = 0; i < n; i++) quad(Y.m, [P[i], P[i + 1], [P[i + 1][0], P[i + 1][1], -P[i + 1][2]], [P[i][0], P[i][1], -P[i][2]]], [-1, 0, 0], [P[i], P[i + 1], P[i + 1], P[i]].map(col));
}
/** What was built, rolled over to one side, its bow lifted, and set down. */
export const laidOver =
  (roll: number, pitch: number, drop: number) =>
  ([x, y, z]: V3): V3 => {
    const [cr, sr, cp, sp] = [Math.cos(roll), Math.sin(roll), Math.cos(pitch), Math.sin(pitch)],
      [y1, z1] = [y * cr - z * sr, y * sr + z * cr];
    return [x * cp - y1 * sp, x * sp + y1 * cp - drop, z1];
  };
export function moved(parts: MeshData[], to: (p: V3) => V3): MeshData[] {
  const o = to([0, 0, 0]);
  for (const d of parts)
    for (let i = 0; i < d.positions.length; i += 3) {
      d.positions.set(to([d.positions[i], d.positions[i + 1], d.positions[i + 2]]), i);
      d.normals!.set(sub(to([d.normals![i], d.normals![i + 1], d.normals![i + 2]]), o), i);
    }
  return parts;
}

// ------------------------------------------------------------ a ship in the ice

const FROST = hex("#dde5eb"),
  ICY = colours("#5c8db8", "#8db4d1", "#b4cfdf"),
  TAR = colours("#2b3037", "#3c434b", "#4f575e"),
  SPAR = hex("#6f675c");

interface Rig {
  /** Where each mast stands (0 stern to 1 bow), how high above the deck, and how many yards cross it; `gaff`: fore-and-aft instead. */
  masts: { t: number; h: number; yards: number; gaff?: boolean; broken?: number }[];
  /** Its sails: rolled up and tied, or in rags; or none. */
  sails: "furled" | "rags" | "none";
}
const LOST: { S: Hull; rig: Rig; roll: number; pitch: number; drop: number; band: string; roof?: boolean; open?: [number, number]; tilt: number }[] = [
  // three masts, all as it was left
  { S: { L: 25, W: 6.6, D: 2.6, sides: [2.5, 3.7, 3.6], fine: 1.4 }, rig: { masts: [{ t: 0.76, h: 15.5, yards: 3 }, { t: 0.48, h: 17.5, yards: 3 }, { t: 0.2, h: 12.5, yards: 1, gaff: true }], sails: "furled" }, roll: 0.07, pitch: 0.035, drop: 0, band: "#a59c89", tilt: 0.1 },
  // two masts, pressed over on to its side, its sails in rags
  { S: { L: 21, W: 6, D: 2.4, sides: [2.3, 3.3, 3.1], fine: 1.6 }, rig: { masts: [{ t: 0.7, h: 14, yards: 3 }, { t: 0.36, h: 15, yards: 2, gaff: true }], sails: "rags" }, roll: -0.34, pitch: 0.03, drop: 0.3, band: "#7d5f50", tilt: 0.5 },
  // laid up for the winter: topmasts down, a roof of sailcloth over the deck
  { S: { L: 24, W: 7, D: 2.6, sides: [2.6, 3.5, 3.7], fine: 1.1 }, rig: { masts: [{ t: 0.74, h: 8.5, yards: 1 }, { t: 0.47, h: 9.5, yards: 1 }, { t: 0.2, h: 7.5, yards: 0 }], sails: "none" }, roll: -0.05, pitch: 0.01, drop: 0.1, band: "#a59c89", roof: true, tilt: 0.05 },
  // the ice has lifted its bow; the mainmast has gone by the board
  { S: { L: 24, W: 6.4, D: 2.6, sides: [2.5, 3.8, 3.4], fine: 1.6 }, rig: { masts: [{ t: 0.76, h: 14.5, yards: 2 }, { t: 0.47, h: 16, yards: 2, broken: 0.42 }, { t: 0.2, h: 11.5, yards: 0, gaff: true }], sails: "rags" }, roll: 0.13, pitch: 0.25, drop: 1.3, band: "#8a8375", tilt: 0.35 },
  // a long low schooner
  { S: { L: 28, W: 6, D: 2.2, sides: [1.9, 3, 2.5], fine: 2.2 }, rig: { masts: [{ t: 0.74, h: 16, yards: 0, gaff: true }, { t: 0.49, h: 17, yards: 0, gaff: true }, { t: 0.23, h: 16, yards: 0, gaff: true }], sails: "furled" }, roll: 0.16, pitch: 0.02, drop: 0.1, band: "#6d7c80", tilt: 0.1 },
  // crushed: its side stove in, one mast left and the stump of another
  { S: { L: 22, W: 6.4, D: 2.6, sides: [2.5, 3.6, 3.5], fine: 1.4 }, rig: { masts: [{ t: 0.72, h: 14, yards: 2 }, { t: 0.4, h: 15, yards: 0, broken: 0.22 }], sails: "rags" }, roll: -0.52, pitch: -0.07, drop: 0.2, band: "#7b7871", open: [0.3, 0.56], tilt: 0.7 },
];

/** A ragged edge of ice drops hanging from a to b. */
function drops(Y: Yard, a: V3, b: V3, n: number, long: number, id: number, down: V3) {
  if (!Y.detail) return;
  for (let i = 0; i < n; i++) {
    const e = (k: number) => h1(i * 3.3 + k * 1.7 + id),
      p = mix(a, b, (i + e(1)) / n),
      l = long * (0.25 + e(2) ** 2),
      w = 0.035 + 0.05 * e(2),
      d = norm(sub(b, a)),
      o = norm(cross(d, UP));
    const t = Y.m.v(along(p, down, l), FROST, UP, 0, 1);
    for (const f of [1, -1]) Y.m.tri(Y.m.v(along(p, d, -w), FROST, mul(o, f)), Y.m.v(along(p, d, w), FROST, mul(o, f)), t);
  }
}
const iceship: Model = (seed, P) => {
  const Y = yard(seed, P),
    habit = habitOf(seed),
    G = LOST[habit],
    { S } = G,
    k = P.h === undefined ? 1 : Number(P.h) / (Math.max(...G.rig.masts.map((m) => (m.broken ? 0 : m.h))) + 2),
    detail = Y.detail,
    R = rng(Math.floor(seed) * 541 + 31),
    side = sideOf(S),
    rail = railOf(S),
    lay = laidOver(G.roll, G.pitch, G.drop),
    band = hex(G.band),
    deck = (t: number) => rail(t) - 0.95,
    // what "down" is to the ship, lying as it does
    down = norm([-Math.sin(G.pitch), -Math.cos(G.pitch) * Math.cos(G.roll), Math.sin(G.roll)] as V3),
    /** Frost: thick low down and wherever it can lie, in patches between. */
    rime = (p: V3, much: number) => clamp(much + 0.55 * (1 - smooth(0.2, 1.7, lay(p)[1] + 0.5 * Math.sin(p[0] * 0.9 + Y.ph) + 0.25 * Math.sin(p[0] * 2.7 + p[2])))),
    white = (c: V3, p: V3, much: number) => mix(tone(c, mottle(p, 1.4, Y.ph)), FROST, rime(p, much)),
    steps = breaks(0, 1, [0.17, 0.075, 0.034][detail]),
    strakes = [4, 9, 17][detail],
    stove = (t: number, v: number, s: number) => !!G.open && s === -Math.sign(G.roll) && t > G.open[0] + 0.03 * Math.sin(v * 31) && t < G.open[1] + 0.04 * Math.sin(v * 23 + 1) && v > 0.52 && v < 0.93;
  planked(Y, S, {
    strakes,
    steps,
    gone: G.open && stove,
    paint: (p, _t, v, id) => white(v > 0.93 ? tone(band, 0.8) : v > 0.72 && v < 0.82 ? band : ramp(TAR, 0.2 + 0.6 * h1(id * 1.3)), p, 0.04 + 0.5 * h1(id * 2.1 + Y.ph) ** 3),
  });
  transom(Y, S, 0.4, (p) => white(tone(band, 0.75), p, 0.1));
  // the captain's windows
  if (detail) for (const z of [-0.62, -0.21, 0.21, 0.62]) {
    const y = rail(0) - 1.05,
      x = side(0, (y + S.D) / (rail(0) + S.D), 1)[0] - 0.05,
      w = 0.15 * (S.W / 2);
    quad(Y.m, ([[-1, -0.32], [1, -0.32], [1, 0.32], [-1, 0.32]] as const).map(([a, b]): V3 => [x - 0.3 * b * 0.3, y + b, z * (S.W / 2) * 0.78 + a * w]), [-1, 0, 0], hex("#23282f"));
  }
  // within: its ribs, seen where it is stove in; the bulwarks' inner side
  sheet(Y.m, breaks(0, 1, [0.25, 0.1, 0.06][detail]), [0, 1], (u, v) => { const t = lerp(0.01, 0.985, u); return side(t, lerp((deck(t) + S.D) / (rail(t) + S.D), 1, v), 1, 0.16); }, () => [0, 0.3, -1], (p) => white(TAR[2], p, 0.25));
  sheet(Y.m, breaks(0, 1, [0.25, 0.1, 0.06][detail]), [0, 1], (u, v) => { const t = lerp(0.01, 0.985, u); return side(t, lerp((deck(t) + S.D) / (rail(t) + S.D), 1, v), -1, 0.16); }, () => [0, 0.3, 1], (p) => white(TAR[2], p, 0.25));
  if (G.open) {
    const s = -Math.sign(G.roll);
    sheet(Y.m, breaks(G.open[0] - 0.06, G.open[1] + 0.06, 0.08), [0.42, 0.7, 0.97], (t, v) => side(t, v, s, 1.1), () => [0, 0, s], () => hex("#22262b"), { open: () => 0.3 });
    if (detail) for (let i = 0; i < 8; i++) {
      const t = lerp(G.open[0] - 0.01, G.open[1] + 0.02, i / 7),
        q = [0.4, 0.55, 0.7, 0.85, 0.97].slice(0, h1(i * 3 + Y.ph) < 0.25 ? 4 : 5).map((v) => side(t, v, s, 0.18));
      for (let j = 0; j + 1 < q.length; j++) timber(Y, q[j], q[j + 1], 0.2, 0.24, mix(TAR[2], FROST, 0.3), [1, 0, 0]);
    }
  }
  // the rail and its cap of snow; the deck under snow, heaped to one side
  for (const s of [-1, 1]) for (let i = 0, n = [5, 11, 22][detail]; i < n; i++) timber(Y, add(side(i / n, 1, s, 0.06), [0, 0.05, 0]), add(side((i + 1) / n, 1, s, 0.06), [0, 0.05, 0]), 0.34, 0.16 + 0.12 * h1(i * 3 + s), FROST);
  const lee = Math.sign(G.roll) || 1;
  sheet(Y.m, breaks(0.01, 0.985, [0.2, 0.09, 0.05][detail]), [-1, -0.4, 0.3, 1], (t, v) => { const y = deck(t), p = side(t, (y + S.D) / (rail(t) + S.D), 1, 0.1); return [p[0], y + 0.2 + 0.09 * Math.sin(t * 19 + v * 3) + 0.5 * smooth(0, 1, v * lee) * Math.min(1, Math.abs(G.roll) * 4), p[2] * v]; }, () => UP, (p) => tone(mix(FROST, ICY[2], 0.25 + 0.25 * Math.sin(p[0] * 1.9 + p[2])), 1));

  // ---- masts, yards, sails, ropes
  const rope = (a: V3, b: V3, r = 0.055) => stick(Y, a, b, r * [2, 1.3, 1][detail], r * [2, 1.3, 1][detail], mix(FROST, SPAR, 0.08), { sides: 3 }),
    spar = (a: V3, b: V3, r0: number, r1: number, frost = 0.5) => stick(Y, a, b, r0, r1, mix(SPAR, FROST, frost), { sides: [3, 5, 8][detail] }),
    /** A bundle of sail along a spar, tied every so often, snow on its back. */
    bundle = (a: V3, b: V3, r: number, id: number) => {
      const n = [2, 5, 10][detail],
        q = [4, 5, 7][detail],
        ring = (i: number) => {
          const s = i / n,
            c = mix(a, b, s),
            d = norm(sub(b, a)),
            o = norm(cross(d, UP)),
            f = r * (0.55 + 0.45 * Math.sin(Math.PI * clamp(0.08 + 0.84 * s))) * (detail ? 0.82 + 0.36 * h1(i * 2.7 + id) : 1);
          return Array.from({ length: q }, (_, j) => {
            const w = (j / q) * TAU,
              e = norm(add(mul(o, Math.cos(w)), mul(UP, Math.sin(w))));
            return Y.m.v(add(c, mul(e, f)), mix(tone(hex("#a7a294"), 0.9 + 0.2 * h1(i * 3 + j + id)), FROST, 0.35 + 0.6 * smooth(0, 0.8, e[1])), e, 0, 0.95);
          });
        },
        V = Array.from({ length: n + 1 }, (_, i) => ring(i));
      for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) Y.m.quad(V[i][j], V[i][(j + 1) % q], V[i + 1][(j + 1) % q], V[i + 1][j]);
    },
    /** What the wind has left of a sail, stiff with ice: hung from a to b, torn away below. */
    rags = (a: V3, b: V3, long: number, id: number) => {
      const n = [3, 6, 12][detail],
        rows = [2, 3, 5][detail],
        o = norm(cross(sub(b, a), UP)),
        hang = (i: number) => long * clamp(0.18 + 0.95 * h1(Math.floor(i / 2) * 3.7 + id) * (0.7 + 0.5 * h1(i * 5.1 + id)));
      for (let i = 0; i < n; i++) {
        if (h1(i * 2.9 + id * 1.7) < 0.1) continue;
        const at = (u: number, v: number): V3 => add(along(mix(a, b, (i + u) / n), down, lerp(hang(i), hang(i + 1), u) * v), mul(o, 0.5 * Math.sin(v * 2.2 + 0.3) * Math.sin(((i + u) / n) * 7 + id) + 0.35 * v));
        for (const f of [1, -1])
          for (let j = 0; j < rows; j++) quad(Y.m, [at(0, j / rows), at(1, j / rows), at(1, (j + 1) / rows), at(0, (j + 1) / rows)].map((p) => along(p, o, 0.02 * f)), mul(o, f), tone(mix(hex("#aaa596"), FROST, 0.3 + 0.3 * h1(i * 3 + j * 5)), 0.93 + 0.12 * h1(i + j * 7 + id)));
      }
    };
  const tops: V3[] = [];
  G.rig.masts.forEach((M, i) => {
    const foot: V3 = [(M.t - 0.5) * S.L, deck(M.t), 0],
      rake = -0.035 - 0.03 * (i / 3),
      up = (h: number, x = 0, z = 0): V3 => [foot[0] + rake * h + x, foot[1] + h, z],
      thick = 0.017 * M.h + 0.05,
      top = M.broken ? M.broken * M.h : M.h,
      joints = M.gaff && !M.yards ? [0, 0.68, 1] : M.h < 11 ? [0, 1] : [0, 0.46, 0.78, 1];
    joints.slice(1).forEach((j1, q) => {
      const j0 = joints[q],
        a = j0 * M.h,
        b = Math.min(top, j1 * M.h + (q + 2 < joints.length ? 0.07 * M.h : 0));
      if (a >= top) return;
      const r = thick * (1 - 0.33 * q);
      spar(up(a, 0.16 * q), up(b, 0.16 * q), r, r * 0.72, 0.42 + 0.15 * q);
      // where one mast is fidded to the next: a platform, or cross-pieces
      if (q + 2 < joints.length && j1 * M.h < top) {
        const w = q ? 0.45 : 0.85;
        if (detail) timber(Y, up(j1 * M.h, 0, -w), up(j1 * M.h, 0, w), q ? 0.35 : 1.15, 0.12, mix(SPAR, FROST, 0.6), UP);
      }
    });
    if (M.broken) {
      // splinters; and the rest of it over the side, held by its ropes
      if (detail) for (let q = 0; q < 5; q++) { const e = azel((q / 5) * TAU, 0); spar(add(up(top - 0.1), mul(e, thick * 0.5)), add(up(top + 0.3 + 0.7 * h1(q * 3)), mul(e, thick * 0.6)), 0.07, 0.01, 0.1); }
      const s = Math.sign(G.roll) || 1,
        a = up(top * 0.96, 0.4, s * 0.3),
        out = S.W * 0.5 + 0.55 * (M.h - top),
        b: V3 = [foot[0] + 3.2, foot[1] - 1.5 - Math.sin(Math.abs(G.roll)) * out, s * out];
      spar(a, b, thick * 0.7, thick * 0.35, 0.45);
      const y = mix(a, b, 0.6);
      spar(add(y, [-2.6, 0.5, 0.5]), add(y, [2.4, -0.4, -0.6]), 0.12, 0.08, 0.5);
      if (detail) rags(add(y, [-2.2, 0.4, 0.4]), add(y, [2, -0.35, -0.5]), 1.6, i * 9 + 4);
    }
    // the yards, long low down and short above, each swung its own way
    const levels = [0.4, 0.68, 0.92].slice(0, M.yards),
      swing = 0.25 * (h1(i * 3.1 + Y.ph) - 0.5);
    levels.forEach((l, q) => {
      if (l * M.h > top) return;
      const half = S.W * [0.92, 0.72, 0.5][q],
        w = swing + 0.18 * (h1(i * 5 + q * 2.3 + Y.ph) - 0.5),
        dip = (h1(i * 7 + q * 3.1 + Y.ph) - 0.5) * G.tilt * 0.8,
        c = up(l * M.h, 0.35),
        e: V3 = [Math.sin(w) * Math.cos(dip), Math.sin(dip), Math.cos(w) * Math.cos(dip)],
        [a, b] = [along(c, e, -half), along(c, e, half)];
      spar(c, a, 0.13, 0.07, 0.6), spar(c, b, 0.13, 0.07, 0.6);
      const low = (p: V3, d: number): V3 => add(p, [0, -d, 0]);
      if (G.rig.sails === "furled") bundle(low(along(c, e, -half * 0.86), 0.1), low(along(c, e, half * 0.86), 0.1), 0.27, i * 11 + q);
      if (G.rig.sails === "rags") rags(low(along(c, e, -half * 0.85), 0.08), low(along(c, e, half * 0.85), 0.08), 0.24 * M.h, i * 13 + q * 5);
      if (detail > 1) drops(Y, low(along(c, e, -half * 0.95), G.rig.sails === "furled" ? 0.3 : 0.08), low(along(c, e, half * 0.95), G.rig.sails === "furled" ? 0.3 : 0.08), 13, 0.75, i * 7 + q, down);
      // its lifts
      if (detail) for (const p of [a, b]) rope(p, up(Math.min(top, l * M.h + 0.16 * M.h), 0.1), 0.03);
    });
    if (M.gaff && !M.broken) {
      const long = i === G.rig.masts.length - 1 ? 0.27 * S.L : 0.2 * S.L,
        [a, b] = [up(1.6, -0.3), up(1.9, -long, 0.03 * S.L * Math.sign(G.roll || 1))],
        [c, d] = [up(G.rig.sails === "furled" ? 2.4 : 0.55 * M.h, -0.3), up(G.rig.sails === "furled" ? 2.7 : 0.55 * M.h + 1.6, -long * 0.82, 0.03 * S.L)];
      spar(a, b, 0.13, 0.09, 0.5), spar(c, d, 0.1, 0.07, 0.6);
      if (G.rig.sails === "furled") bundle(mix(a, c, 0.45), mix(b, d, 0.35), 0.36, i * 17 + 3);
      if (G.rig.sails === "rags") rags(add(c, [0, -0.1, 0]), add(d, [0, -0.1, 0]), 0.3 * M.h, i * 19 + 5);
      if (detail) rope(b, up(top * 0.9), 0.035), rope(d, up(top * 0.9), 0.035);
      if (detail > 1) drops(Y, add(a, [0, -0.12, 0]), add(b, [0, -0.1, 0]), 10, 0.6, i * 5 + 40, down);
    }
    // the shrouds, down to the ship's sides, with the rungs men went up by
    const hold = Math.min(top, joints[1] * M.h) * (M.broken ? 0.94 : 1);
    if (!M.broken || M.broken > 0.3)
      for (const s of [-1, 1]) {
        const n = [2, 3, 5][detail],
          low = Array.from({ length: n }, (_, q) => add(side(clamp(M.t - 0.005 - (0.11 * q) / Math.max(1, n - 1), 0.02, 0.97), 1, s), [0, 0.1, s * 0.12])),
          high = up(hold, 0, s * 0.12);
        for (const q of low) rope(q, high);
        if (detail > 1) for (let y = 1; y < 13; y++) { const f = y / 14; rope(mix(low[0], high, f), mix(low[n - 1], high, f), 0.022); }
        if (!M.broken && joints.length > 2) { rope(up(hold, -0.35, s * 0.8), up(joints[2] * M.h, 0.15, s * 0.1)); if (detail) rope(up(hold, 0.35, s * 0.8), up(joints[2] * M.h, 0.15, s * 0.1)), rope(add(side(clamp(M.t - 0.13, 0.03, 0.9), 1, s), [0, 0.1, 0]), up(M.h * 0.97, 0.2)); }
      }
    tops.push(up(top));
  });
  // the bowsprit, and the stays from mast to mast down to it
  const stem = side(1, 0.93, 1),
    out: V3 = [stem[0] + 0.21 * S.L, stem[1] + 0.085 * S.L, 0],
    first = G.rig.masts[0];
  spar([stem[0] - 1.2, stem[1] - 0.35, 0], out, 0.24, 0.1, 0.4);
  if (detail > 1) drops(Y, add(mix(stem, out, 0.1), [0, -0.15, 0]), add(out, [0, -0.08, 0]), 14, 0.9, 77, down);
  rope(out, tops[0]), rope(mix(stem, out, 0.55), [(first.t - 0.5) * S.L, deck(first.t) + 0.45 * first.h, 0]);
  if (detail) rope(out, add(side(1, 0.55, 1), [0.05, 0, 0]));
  for (let i = 1; i < tops.length; i++) {
    const F = G.rig.masts[i - 1];
    rope(tops[i], [(F.t - 0.5) * S.L, deck(F.t) + (G.rig.masts[i].broken ? 0.2 : 0.42) * F.h * (F.broken ? 0.3 : 1), 0]);
  }
  // on deck: a house, a hatch, a boat keel up; or a roof of sailcloth over all of it
  const box = (t: number, long: number, wide: number, high: number, c: V3) => {
    const x = (t - 0.5) * S.L,
      y = deck(t) + 0.1;
    for (const [n, q] of [[[0, 0, 1], [[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]]], [[0, 0, -1], [[-1, 0, -1], [1, 0, -1], [1, 1, -1], [-1, 1, -1]]], [[1, 0, 0], [[1, 0, -1], [1, 0, 1], [1, 1, 1], [1, 1, -1]]], [[-1, 0, 0], [[-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1]]]] as [V3, V3[]][]) quad(Y.m, q.map(([a, b, e]): V3 => [x + (a * long) / 2, y + b * high, (e * wide) / 2]), n, mix(c, FROST, 0.25));
    timber(Y, [x - long / 2 - 0.15, y + high + 0.12, 0], [x + long / 2 + 0.15, y + high + 0.12, 0], wide + 0.3, 0.3, FROST);
  };
  if (G.roof) {
    const ridge = (t: number): V3 => [side(t, 1, 1)[0], rail(t) + 1.75 + 0.1 * Math.sin(t * 30), 0];
    for (const s of [-1, 1]) sheet(Y.m, breaks(0.12, 0.88, [0.2, 0.08, 0.045][detail]), [0, 0.35, 0.7, 1], (t, v) => { const p = mix(ridge(t), add(side(t, 1, s), [0, -0.12, s * 0.12]), v); return add(p, [0, -0.35 * Math.sin(Math.PI * v) * (0.7 + 0.5 * Math.sin(t * 60) ** 2), 0]); }, () => [0, 0.7, s], (p, t, v) => mix(tone(hex("#9c9585"), 0.9 + 0.16 * h1(Math.floor(t * 14) + s)), FROST, clamp(0.25 + 0.7 * smooth(0.75, 0.15, v + 0.15 * Math.sin(p[0] * 2.1 + Y.ph)))));
    for (const t of [0.12, 0.88]) quad(Y.m, [ridge(t), add(side(t, 1, 1), [0, -0.1, 0]), add(side(t, 1, -1), [0, -0.1, 0])], [t < 0.5 ? -1 : 1, 0.1, 0], hex("#6b6a66"));
    const c = ridge(0.6);
    stick(Y, add(c, [0, -0.6, 0.5]), add(c, [0, 1.1, 0.5]), 0.13, 0.13, hex("#3c3f43"), {});
  } else {
    box(G.open ? 0.12 : 0.1, 3.4, S.W * 0.5, 1.5, TAR[2]);
    if (detail) box(0.6, 1.9, 1.9, 0.5, SPAR);
  }

  // ---- the ice: pushed up in slabs along its sides, snow blown in between
  const ship = [Y.m.done()],
    m = new Mesh("solid"),
    /** Where the ship's side goes into the ice. */
    line = (t: number, s: number): V3 => {
      let [a, b] = [0, 1];
      for (let i = 0; i < 12; i++) { const c = (a + b) / 2; if (lay(side(t, c, s))[1] < 0) a = c; else b = c; }
      return lay(side(t, a, s));
    },
    ring = (u: number): { p: V3; o: V3 } => {
      // once round the ship: forward along one side, back along the other
      const s = u < 0.5 ? 1 : -1,
        t = clamp(u < 0.5 ? u * 2 : 2 - u * 2, 0.012, 0.985),
        p = line(t, s),
        q = line(clamp(t + 0.02, 0, 0.99), s),
        o = norm(add(cross(norm(sub(q, p)), [0, s, 0]), [t < 0.06 ? -1.5 : t > 0.96 ? 1 : 0, 0, 0]));
      return { p: [p[0], 0, p[2]], o: norm([o[0], 0, o[2]]) };
    },
    N = [12, 26, 52][detail],
    V = Array.from({ length: N }, (_, i) => {
      const { p, o } = ring(i / N),
        h = 0.35 + 0.5 * h1(i * 1.9 + Y.ph) * (0.6 + 0.6 * Math.sin(i * 0.7 + Y.ph) ** 2),
        w = 1.6 + 1.5 * h1(i * 3.7 + Y.ph);
      return ([[-0.5, h + 0.25, 1], [0.35, h, 0.95], [0.5 * w, h * 0.45, 0.6], [w, -0.12, 0.2]] as const).map(([d, y, up]) => m.v(add(along(p, o, d), [0, y, 0]), tone(mix(FROST, ICY[2], 0.2 + 0.25 * Math.sin(i * 1.3 + d)), 1), norm(add(mul(o, 1 - up), [0, 1, 0])), 0, 0.95));
    });
  for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) m.quad(V[i][j], V[(i + 1) % N][j], V[(i + 1) % N][j + 1], V[i][j + 1]);
  for (let i = 0, n = [9, 20, 40][detail]; i < n; i++) {
    const e = (q: number) => h1(i * 4.1 + q * 2.3 + Y.ph),
      { p, o } = ring((i + e(1)) / n),
      z = norm(cross(UP, o)),
      [a, b, c] = [(0.5 + 0.9 * e(2) ** 1.5) * 1.1, 0.16 + 0.2 * e(3), 0.6 + 1.1 * e(4)],
      f = frame(Math.atan2(o[2], o[0]) + 0.7 * (e(5) - 0.5), 0.25 + 0.75 * e(6) ** 1.3, Math.atan2(o[2], o[0]) + (e(7) < 0.75 ? Math.PI : 0) + 0.8 * (e(8) - 0.5)),
      q = add(along(p, o, 0.5 + 1.5 * e(9)), add([0, 0.25 + 0.5 * a * e(6), 0], mul(z, 0))),
      P8 = (x: number, y: number, w: number): V3 => add(q, add(add(mul(f[0], x * a * (1 - 0.25 * h1(i + y * 3 + w * 5))), mul(f[1], y * b)), mul(f[2], w * c * (1 - 0.3 * h1(i * 3 + x * 7 + y))))),
      col = ramp(ICY, 0.25 + 0.75 * e(10));
    for (const [n0, w] of [[f[0], [[1, -1, -1], [1, -1, 1], [1, 1, 1], [1, 1, -1]]], [mul(f[0], -1), [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]], [f[1], [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]]], [mul(f[1], -1), [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]], [f[2], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], [mul(f[2], -1), [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]]]] as [V3, V3[]][]) quad(m, w.map(([x, y, v]) => P8(x, y, v)), n0, mix(col, FROST, 0.9 * smooth(0.35, 0.8, n0[1])));
  }
  const parts = [...moved(ship, lay), m.done()];
  if (k !== 1) for (const d of parts) for (let i = 0; i < d.positions.length; i++) d.positions[i] *= k;
  return parts;
};

// ------------------------------------------------------------ a ship in the sand

const WOOD = colours("#5b4b3e", "#88776a", "#ab9c8b", "#c9bdac", "#dcd3c5"),
  SANDY = hex("#b98a58");
interface Wreck {
  S: Hull;
  roll: number;
  pitch: number;
  drop: number;
  /** Where its planks are gone; and which part of it is drawn at all (0 stern to 1 bow). */
  gone: (t: number, v: number, s: number) => boolean;
  part?: [number, number];
  band: string;
  low: string;
  /** How far its ribs stand up past its planks. */
  bare?: number;
  masts?: { t: number; h: number; sail?: string }[];
  /** A second part, that broke off it: laid otherwise, moved by so much. */
  other?: { part: [number, number]; roll: number; pitch: number; drop: number; by: [number, number]; yaw: number };
  sprit?: boolean;
  yard?: boolean;
}
const wob = (t: number, v: number, k: number) => 0.05 * Math.sin(v * 23 + k) + 0.04 * Math.sin(v * 51 + t * 9 + k * 2);
const WRECKS: Wreck[] = [
  // on its side, its deck to us; the upper side has gone but for its ribs
  { S: { L: 24, W: 7.4, D: 2.8, sides: [2.7, 4, 3.8], fine: 1.4 }, roll: 1.02, pitch: 0.05, drop: -0.2, band: "#4d7d80", low: "#8a4a3a", bare: 0.02, sprit: true, gone: (t, v, s) => (s < 0 ? v > 0.36 + 0.3 * Math.abs(t - 0.5) + wob(t, v, 1) && t > 0.1 && t < 0.86 : v > 0.7 && t > 0.3 + wob(t, v, 3) && t < 0.45), masts: [{ t: 0.62, h: 11 }] },
  // its bow comes up out of a dune
  { S: { L: 27, W: 7, D: 2.8, sides: [2.6, 4, 3.4], fine: 1.6 }, roll: 0.16, pitch: 0.5, drop: 1.6, band: "#a5583f", low: "#54707a", part: [0.34, 1], sprit: true, gone: (t, v, s) => (v > 0.45 && t < 0.64 + wob(t, v, s * 2) + 0.12 * s) || (s > 0 && v > 0.2 && v < 0.55 && t > 0.74 + wob(t, v, 5) && t < 0.84), masts: [{ t: 0.78, h: 7.5 }] },
  // broken in two: the stern stands, the bow has rolled away from it
  { S: { L: 26, W: 7.2, D: 2.6, sides: [2.8, 4, 5], fine: 1.3 }, roll: 0.12, pitch: -0.06, drop: 0.5, band: "#c19a4a", low: "#7b4537", part: [0, 0.46], gone: (t, v, s) => (t < 0.47 ? t > 0.36 + wob(t, v, s) + 0.06 * (1 - v) : t < 0.6 + wob(t, v, s + 4)) || (s > 0 && t > 0.72 && t < 0.83 && v > 0.55 + wob(t, v, 2)), masts: [{ t: 0.2, h: 9, sail: "#b9ab92" }], other: { part: [0.52, 1], roll: -0.75, pitch: 0.06, drop: 0.3, by: [1.8, 1.4], yaw: 0.35 }, sprit: true },
  // sunk to its deck, upright; the masts still stand, a rag of red on one
  { S: { L: 25, W: 7, D: 2.6, sides: [2.6, 3.9, 4.1], fine: 1.4 }, roll: -0.14, pitch: 0.06, drop: 0.7, band: "#5f8a86", low: "#8a4a3a", bare: 0.1, sprit: true, gone: (t, v, s) => v > 0.74 + 0.4 * wob(t, v, s) - 0.16 * Math.sin(t * 17 + s) ** 2 && t > 0.06 && t < 0.93, masts: [{ t: 0.74, h: 11.5, sail: "#a8523c" }, { t: 0.47, h: 13, sail: "#b06a4c" }, { t: 0.2, h: 5.5 }] },
  // keel up: the back of a whale, and through a hole its ribs
  { S: { L: 25, W: 7.6, D: 2.9, sides: [2.4, 3.2, 3], fine: 1.2 }, roll: Math.PI - 0.24, pitch: 0.04, drop: -1.7, band: "#8d5a40", low: "#6d8a88", gone: (t, v, s) => (s < 0 && ((t > 0.4 + wob(t, v, 1) && t < 0.62 + wob(t, v, 2) && v > 0.1 && v < 0.66) || (t > 0.75 && t < 0.82 && v > 0.4))) || (s > 0 && t > 0.2 && t < 0.31 + wob(t, v, 3) && v > 0.2) },
  // a dhow: a long raking bow, her great yard fallen across her with the sail on it
  { S: { L: 21, W: 6, D: 1.9, sides: [1.9, 4.6, 3.2], fine: 2.2 }, roll: 0.34, pitch: 0.09, drop: 0.35, band: "#3f7f94", low: "#d8cfbd", gone: (t, v, s) => s > 0 && v > 0.52 + wob(t, v, 1) && t > 0.42 && t < 0.7 + wob(t, v, 4), masts: [{ t: 0.6, h: 9.5 }], yard: true },
];
const sandship: Model = (seed, P) => {
  const Y = yard(seed, P),
    G = WRECKS[habitOf(seed)],
    { S } = G,
    detail = Y.detail,
    own = [7, 9.5, 9, 13.5, 4.8, 9.5][habitOf(seed)],
    k = (P.h === undefined ? own * (0.93 + 0.14 * h1(seed * 5.3)) : Number(P.h)) / own,
    side = sideOf(S),
    rail = railOf(S),
    deck = (t: number) => rail(t) - 0.95,
    deckV = (t: number) => (deck(t) + S.D) / (rail(t) + S.D),
    parts: MeshData[] = [];
  const half = (part: [number, number], lay: (p: V3) => V3, first: boolean) => {
    const Z = yard(seed, P),
      m = Z.m,
      stain = (c: V3, p: V3) => mix(tone(c, mottle(p, 1.3, Y.ph)), SANDY, 0.6 * (1 - smooth(-0.1, 1.1, lay(p)[1] + 0.3 * Math.sin(p[0] * 0.8 + Y.ph)))),
      wood = (id: number) => ramp(WOOD, 0.22 + 0.7 * h1(id * 1.3 + Y.ph)),
      steps = breaks(part[0], part[1], [0.12, 0.055, 0.03][detail]),
      strakes = [5, 9, 16][detail],
      // (a little of the paint still holds, here and there)
      painted = (p: V3) => Math.sin(p[0] * 1.7 + Y.ph) * Math.sin(p[0] * 0.63 + p[1] * 1.9 + 2 * Y.ph) > -0.25,
      paint = (p: V3, _t: number, v: number, id: number) => stain(v > 0.72 && v < 0.84 && painted(p) ? mix(hex(G.band), wood(id), 0.25) : v < 0.42 && painted(p) ? mix(hex(G.low), wood(id), 0.45) : wood(id), p);
    planked(Z, S, { strakes, steps, gone: G.gone, paint });
    // the same planks from within, in their own shade
    for (const s of [-1, 1]) sheet(m, steps, breaks(0.02, 1, [0.25, 0.14, 0.09][detail]), (t, v) => side(t, v, s, 0.1), () => [0, 0.4, -s], (p, t, v) => stain(tone(wood(Math.floor(v * strakes) * 3.3 + Math.floor(t * 5)), 0.72), p), { skip: (t, v) => G.gone(t, v, s), open: () => 0.6 });
    // its ribs, keel, stem and stern
    const n = Math.round([7, 13, 19][detail] * (part[1] - part[0])),
      ribAt = (i: number) => lerp(part[0] + 0.02, Math.min(part[1], 0.96), i / Math.max(1, n - 1)),
      ribTop = (i: number, s: number) => 1 + (G.bare ?? 0) - 0.3 * h1(i * 5.3 + s + Y.ph) ** 3,
      vs = [0.03, 0.12, 0.3, 0.52, 0.76, 1].slice(detail ? 0 : 1);
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const t = ribAt(i),
        cut = ribTop(i, s),
        up = vs.map((v) => (v === 1 ? cut : v)).filter((v) => v <= cut);
      for (let j = 0; j + 1 < up.length; j++) {
        // (behind whole planks nobody sees them)
        if (!G.gone(t, (up[j] + up[j + 1]) / 2, s) && !(detail === 2 && up[j + 1] > 0.7) && !(up[j + 1] > 0.99 && (G.bare ?? 0) > 0)) continue;
        const [a, b] = [side(t, up[j], s, 0.24), side(t, up[j + 1], s, 0.24)];
        timber(Z, a, b, detail ? 0.24 : 0.34, 0.26, stain(tone(WOOD[2], 0.85 + 0.3 * h1(i * 3 + s)), a), [1, 0, 0]);
      }
    }
    const spine = breaks(part[0], part[1], [0.3, 0.12, 0.08][detail]);
    for (let i = 0; i + 1 < spine.length; i++) timber(Z, add(side(spine[i], 0, 1), [0, -0.12, 0]), add(side(spine[i + 1], 0, 1), [0, -0.12, 0]), 0.36, 0.42, stain(WOOD[1], [0, 0, 0]));
    if (part[1] === 1) for (let i = 0; i < 4; i++) timber(Z, add(side(1, i / 4, 1), [0.1, 0, 0]), add(side(1, (i + 1) / 4, 1), [0.12, i === 3 ? 0.5 : 0, 0]), 0.34, 0.4, stain(WOOD[2], side(1, i / 4, 1)), [1, 0, 0]);
    if (part[0] === 0) {
      transom(Z, S, 0.35, (p) => stain(mix(hex(G.band), WOOD[1], 0.45), p));
      // the stern windows, empty
      if (detail) for (const q of S.sides[2] > 4.5 ? [0, 1] : [0]) for (const z of [-0.6, -0.2, 0.2, 0.6]) {
        const y = rail(0) - 1 - 1.25 * q,
          x = side(0, (y + S.D) / (rail(0) + S.D), 1)[0] - 0.06;
        quad(m, ([[-1, -0.36], [1, -0.36], [1, 0.36], [-1, 0.36]] as const).map(([a, b]): V3 => [x - 0.09 * b, y + b, z * (S.W / 2) * 0.74 + a * 0.42]), [-1, 0, 0], hex("#2b2320"), 0.4);
      }
    }
    // what is left of its deck: beams from side to side, boards on some of them
    for (let i = 0; i < n; i++) {
      const t = ribAt(i),
        v = deckV(t);
      // (each end on a rib or a plank, or it is not there)
      if (h1(i * 7.7 + Y.ph) < 0.25 || t > 0.94 || [1, -1].some((s) => ribTop(i, s) < v + 0.02)) continue;
      timber(Z, side(t, v, 1, 0.2), side(t, v, -1, 0.2), 0.24, 0.24, stain(tone(WOOD[1], 0.9 + 0.2 * h1(i)), side(t, v, 1)));
    }
    sheet(m, breaks(part[0] + 0.02, part[1] - 0.05, [0.12, 0.05, 0.035][detail]), breaks(-1, 1, [1, 0.4, 0.22][detail]), (t, w) => { const p = side(t, deckV(t), 1, 0.2); return [p[0], deck(t) + 0.14, p[2] * w]; }, () => UP, (p, _t, w) => stain(tone(ramp(WOOD, 0.35 + 0.5 * h1(Math.floor(w * 5 + 9) * 3.7)), 0.95), p), { skip: (t, w) => { const c = h1(Math.floor(w * 5 + 9) * 5.1 + Math.floor(t * 14) * 2.3 + Y.ph); return c < 0.42 || G.gone(t, deckV(t) - 0.03, Math.sign(w) || 1); }, open: () => 0.8 });

    // masts, and what hangs from them
    const spar = (a: V3, b: V3, r0: number, r1: number, id = 0) => stick(Z, a, b, r0, r1, stain(tone(WOOD[1], 0.85 + 0.3 * h1(id)), a), { sides: [3, 5, 8][detail], cut: WOOD[3] }),
      rag = (a: V3, b: V3, long: number, c: V3, id: number) => {
        // torn below; it hangs straight down, whichever way the ship lies
        const o0 = lay([0, 0, 0]),
          to = (d: V3): V3 => { const e = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((x) => sub(lay(x as V3), o0)); return [0, 1, 2].map((i) => e[i][0] * d[0] + e[i][1] * d[1] + e[i][2] * d[2]) as V3; },
          down = to([0, -1, 0]),
          N = [3, 6, 11][detail],
          rows = [2, 3, 5][detail],
          o = norm(cross(sub(b, a), down)),
          hang = (i: number) => long * clamp(0.25 + 0.85 * h1(Math.floor(i / 2) * 3.7 + id) * (0.7 + 0.5 * h1(i * 5.1 + id)));
        for (let i = 0; i < N; i++) {
          if (h1(i * 2.9 + id * 1.7) < 0.12) continue;
          const at = (u: number, v: number): V3 => along(along(mix(a, b, (i + u) / N), down, lerp(hang(i), hang(i + 1), u) * v), o, 0.45 * Math.sin(v * 2.4) * Math.sin(((i + u) / N) * 6 + id));
          for (const f of [1, -1]) for (let j = 0; j < rows; j++) quad(m, [at(0, j / rows), at(1, j / rows), at(1, (j + 1) / rows), at(0, (j + 1) / rows)].map((p) => along(p, o, 0.02 * f)), mul(o, f), tone(mix(c, WOOD[4], 0.15 + 0.35 * h1(i * 3 + j * 5 + id)), f > 0 ? 1 : 0.92), 0.95);
        }
      };
    for (const [i, M] of (G.masts ?? []).entries()) {
      if (M.t < part[0] || M.t > part[1]) continue;
      const foot: V3 = [(M.t - 0.5) * S.L, -S.D * 0.5, 0],
        top: V3 = [foot[0] - 0.05 * M.h, deck(M.t) + M.h, 0.02 * M.h],
        up = (y: number) => mix(foot, top, y);
      spar(foot, top, 0.24, 0.13, i);
      if (detail) for (let q = 0; q < 4; q++) { const e = azel(q * 1.57, 0); spar(along(top, e, 0.06), add(along(top, e, 0.09), [0, 0.25 + 0.5 * h1(q * 3 + i), 0]), 0.05, 0.01, q); }
      if (!M.sail) continue;
      for (const [y, w] of M.h > 10 ? [[0.62, 0.85], [0.9, 0.6]] : [[0.8, 0.75]]) {
        const c = up(y),
          dip = 0.3 * (h1(i * 5 + y * 9 + Y.ph) - 0.5),
          e: V3 = norm([0.2, dip, 1]),
          [a, b] = [along(c, e, -S.W * w * 0.62), along(c, e, S.W * w * 0.62)];
        spar(a, b, 0.09, 0.08, i + y);
        rag(mix(a, b, 0.05), mix(a, b, 0.95), 0.3 * M.h, hex(M.sail), i * 9 + y * 31);
      }
    }
    if (G.sprit && part[1] === 1) { const a = side(1, 0.95, 1); spar([a[0] - 1.5, a[1] - 0.4, 0], [a[0] + 0.2 * S.L, a[1] + 0.09 * S.L, 0], 0.22, 0.1, 3); }
    if (G.yard && first) {
      const a = add(side(0.98, 1, 1), [0.8, 0.5, 0.6]),
        b = add(side(0.02, 1, 1), [-2.6, 1.3, 1.2]);
      spar(a, b, 0.14, 0.09, 5);
      rag(mix(a, b, 0.12), mix(a, b, 0.86), 3, hex("#a5583f"), 71);
    }
    parts.push(...moved([m.done()], lay));
  };
  half(G.part ?? [0, 1], laidOver(G.roll, G.pitch, G.drop), true);
  if (G.other) {
    const O = G.other,
      lay = laidOver(O.roll, O.pitch, O.drop),
      [c, s] = [Math.cos(O.yaw), Math.sin(O.yaw)];
    half(O.part, (p) => { const q = lay(p); return [q[0] * c + q[2] * s + O.by[0], q[1], -q[0] * s + q[2] * c + O.by[1]]; }, false);
  }
  // about its own middle
  const box = [1e9, -1e9, 1e9, -1e9];
  for (const d of parts) for (let i = 0; i < d.positions.length; i += 3) if (d.positions[i + 1] > 0) (box[0] = Math.min(box[0], d.positions[i])), (box[1] = Math.max(box[1], d.positions[i])), (box[2] = Math.min(box[2], d.positions[i + 2])), (box[3] = Math.max(box[3], d.positions[i + 2]));
  const [cx, cz] = [(box[0] + box[1]) / 2, (box[2] + box[3]) / 2];
  for (const d of parts) for (let i = 0; i < d.positions.length; i += 3) (d.positions[i] = (d.positions[i] - cx) * k), (d.positions[i + 1] *= k), (d.positions[i + 2] = (d.positions[i + 2] - cz) * k);
  return parts;
};

export const SHIP_BUDGET: Record<string, number[]> = { iceship: [900, 2600, 6600], sandship: [1300, 3600, 9000] };
export const SHIPS: Record<string, Model> = { iceship, sandship };
