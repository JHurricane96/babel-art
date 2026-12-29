// The people of a hamlet, at work and at rest: someone hoeing, someone with two pails on a yoke, someone
// sitting by a door, a child running. They are the walkers of people.ts (no face, by the owner's rule), in
// duller clothes than a traveller's, each held in a stance, and are posed in the same four clips as the
// grazing animals, so that the card draws them in the same way:
//
//   walk    going somewhere (who sits, sits)       run     in a hurry; a child runs
//   graze   at work, or resting: one round of it   raise   from the work to standing up and looking
import { face } from "./build";
import { type Ring, loft, reach } from "./creature";
import { type ClipName, type Posed } from "./beast-kit";
import { Mesh, type V3, add, along, clamp, hex, lerp, mix, norm, rng, smooth, sub, tone, tube } from "./mesh";
import { type Held, type Stance, worker } from "./people";
import type { Params } from "./types";

const TAU = Math.PI * 2;
/** A stance, and a tool with a handle: where its two ends are (m), and how far down it from the first the hands are. */
export interface Doing extends Stance {
  tool?: { from: V3; to: V3; grips: [number, number] };
}
export interface Folk {
  seed: number;
  wears: Params;
  /** How tall (m); and the head beside a grown one's. */
  tall: number;
  headed?: number;
  across?: V3;
  /** One round of the walk (two steps) and of the run: metres of a body 1.75 m tall, and seconds. */
  walk: [number, number];
  run: [number, number];
  /** The length of the tool's handle (m). */
  handle?: number;
  /** How far down what they work with goes, for who is in a boat (y 0 is the water). */
  under?: number;
  at(clip: "walk" | "run" | "graze", u: number): Doing;
  /** Standing up from it, or lifting the head. */
  look: Doing;
  more?(m: Mesh, k: Held, d: Doing, clip: ClipName, u: number): void;
}

export const wave = (u: number, a = 0) => Math.sin(TAU * (u + a));
/** What is done in a round, beat by beat: the card keeps twelve poses of the work and goes evenly from one to the next, half a second each. So
 * an act takes one beat, and between two acts the same number stands several times: stillness. (Nothing alive goes to and fro as a wave does.) */
export const beats = (u: number, v: number[]): number => {
  const x = (((u % 1) + 1) % 1) * v.length,
    i = Math.floor(x + 1e-6) % v.length,
    f = Math.max(0, x - Math.floor(x + 1e-6));
  return lerp(v[i], v[(i + 1) % v.length], f);
};
export const mixD = (a: Doing, b: Doing, t: number): Doing => {
  const n = (p: number, q: number) => lerp(p, q, t),
    v = (p: V3, q: V3) => mix(p, q, t);
  return {
    hip: v(a.hip, b.hip),
    bend: n(a.bend, b.bend),
    head: n(a.head, b.head),
    turn: n(a.turn, b.turn),
    face: n(a.face, b.face),
    feet: [v(a.feet[0], b.feet[0]), v(a.feet[1], b.feet[1])],
    toes: [n(a.toes[0], b.toes[0]), n(a.toes[1], b.toes[1])],
    hands: [v(a.hands[0], b.hands[0]), v(a.hands[1], b.hands[1])],
    tool: a.tool && b.tool && { from: v(a.tool.from, b.tool.from), to: v(a.tool.to, b.tool.to), grips: [n(a.tool.grips[0], b.tool.grips[0]), n(a.tool.grips[1], b.tool.grips[1])] },
  };
};
/** A round of stances, one after another, evenly in time. */
export const round = (keys: Doing[], u: number): Doing => {
  const x = (((u % 1) + 1) % 1) * keys.length,
    i = Math.floor(x);
  return mixD(keys[i], keys[(i + 1) % keys.length], x - i);
};

/** A foot at a phase of the walk: on the ground it goes straight back, and its heel comes up before it leaves. */
function pace(ph: number, long: number, z: number): { foot: V3; toe: number } {
  const p = ((ph % 1) + 1) % 1,
    duty = 0.62,
    half = (long * duty) / 2;
  let x: number,
    y = 0.08,
    toe = 0;
  if (p < duty) {
    const s = p / duty;
    x = lerp(half, -half, s);
    toe = 0.62 * smooth(0.6, 1, s) ** 1.4 - 0.22 * smooth(0.12, 0, s);
  } else {
    const s = (p - duty) / (1 - duty);
    x = lerp(-half, half, s * s * (3 - 2 * s));
    y += 0.085 * Math.sin(Math.PI * s) ** 1.2;
    toe = lerp(0.62, -0.22, smooth(0, 0.8, s));
  }
  // tipped, it turns about the ball of the foot (or the heel), which stays where it is
  const px = toe > 0 ? 0.12 : -0.08,
    py = -0.075;
  return { foot: [x + px - (px * Math.cos(toe) + py * Math.sin(toe)), y + py - (py * Math.cos(toe) - px * Math.sin(toe)), z], toe };
}
export const walking = (u: number, long: number, wide = 0.1): Pick<Doing, "hip" | "feet" | "toes" | "turn" | "face" | "bend" | "head" | "hands"> => {
  const [a, b] = [pace(u, long, wide), pace(u + 0.5, long, -wide)],
    hand = (ph: number, z: number): V3 => {
      const x = 0.25 * long * Math.cos(TAU * (ph - 0.05));
      return [0.04 - x, 1.345 - Math.sqrt(0.352 - x * x), z];
    };
  return { hip: [0, 0.885 - 0.02 * Math.cos(2 * TAU * u) - 0.05 * Math.max(0, long - 0.9), 0.018 * wave(u, 0.06)], feet: [a.foot, b.foot], toes: [a.toe, b.toe], turn: -0.13 * Math.cos(TAU * u), face: 0, bend: 0.09, head: 0.03, hands: [hand(u, 0.27), hand(u + 0.5, -0.27)] };
};

/** A foot of a child's run: it is down for a third of the round, then kicked up behind and driven forward. */
const RUN = [
  [0.27, 0.085, -0.12], // it lands
  [0.02, 0.08, 0],
  [-0.24, 0.125, 0.5],
  [-0.42, 0.3, 1.15], // off the ground
  [-0.34, 0.5, 1.35],
  [-0.06, 0.47, 0.8],
  [0.24, 0.36, 0.2],
  [0.38, 0.2, -0.2],
];
function bound(ph: number, z: number): { foot: V3; toe: number } {
  const x = (((ph % 1) + 1) % 1) * RUN.length,
    i = Math.floor(x),
    f = x - i,
    G = (k: number) => RUN[(i + k + RUN.length) % RUN.length],
    v = [0, 1, 2].map((q) => 0.5 * (2 * G(0)[q] + (G(1)[q] - G(-1)[q]) * f + (2 * G(-1)[q] - 5 * G(0)[q] + 4 * G(1)[q] - G(2)[q]) * f * f + (3 * G(0)[q] - G(-1)[q] - 3 * G(1)[q] + G(2)[q]) * f ** 3));
  return { foot: [v[0], Math.max(v[1], 0.08 + 0.12 * Math.max(0, Math.sin(v[2]))), z], toe: v[2] };
}
export const running = (u: number): Doing => {
  const [a, b] = [bound(u, 0.07), bound(u + 0.5, -0.07)],
    // bent at the elbows, each against the leg of its side
    hand = (ph: number, s: number): V3 => {
      const c = Math.cos(TAU * (ph - 0.02));
      return [0.13 - 0.27 * c, 1.1 - 0.13 * c + (c < 0 ? 0.06 * -c : 0), s * lerp(0.13, 0.27, 0.5 + 0.5 * c)];
    };
  return { hip: [0, 0.84 - 0.035 * Math.cos(2 * TAU * (u - 0.14)), 0], bend: 0.24, head: 0.1, turn: -0.3 * Math.cos(TAU * u), face: 0, feet: [a.foot, b.foot], toes: [a.toe, b.toe], hands: [hand(u, 1), hand(u + 0.5, -1)] };
};

// --- what they work with ---

const WOOD = hex("#6d5a45"),
  IRON = hex("#4a4745");
export const rod = (m: Mesh, k: Held, p: V3[], r: number, c: V3) => {
  // as thick at its end as it is all along (a tube this thin runs out in a point at its last ring, so that one lies just past the end)
  const n = p.length - 1,
    q = [...p, along(p[n], norm(sub(p[n], p[n - 1])), 0.004)];
  tube(m, { p: q, r: q.map(() => r * k.size), w: q.map(() => 0) }, [3, 4, r < 0.021 ? 5 : 6][k.detail], () => c, {});
};
/** A draw hoe: a long handle, and a blade across its end, bent back toward whoever holds it. */
function hoe(m: Mesh, k: Held, d: Doing) {
  const [a, b] = [k.at(...d.tool!.from), k.at(...d.tool!.to)],
    way = norm(sub(b, a)),
    back = norm(along([-way[1], way[0], 0], way, 0)),
    down: V3 = back[1] > 0 ? [-back[0], -back[1], 0] : back,
    end = along(b, way, 0.02 * k.size),
    s = k.size;
  rod(m, k, [along(a, way, -0.05 * s), mix(a, b, 0.5), end], 0.017, WOOD);
  const tip = along(along(end, down, 0.17 * s), way, -0.05 * s),
    W: V3 = [0, 0, 0.085 * s];
  rod(m, k, [along(end, way, -0.05 * s), along(end, down, 0.04 * s)], 0.022, IRON);
  const at = along(end, down, 0.035 * s),
    [p, q, u, v] = [sub(at, [0, 0, 0.055 * s]), add(at, [0, 0, 0.055 * s]), add(tip, W), sub(tip, W)];
  face(m, [p, q, u, v], way, IRON);
  face(m, [v, u, q, p], [-way[0], -way[1], 0], tone(IRON, 0.7));
}
/** A pail of staves, hung by its bail from `top`. */
export function pail(m: Mesh, k: Held, top: V3, swing: number) {
  const s = k.size,
    n = [6, 9, 14][k.detail],
    at = (y: number, x = 0, z = 0): V3 => [top[0] + (Math.sin(swing) * -y + Math.cos(swing) * x) * s, top[1] + (Math.cos(swing) * y + Math.sin(swing) * x) * s, top[2] + z * s],
    ring = (y: number, r: number, col?: V3): Ring => ({ c: at(y), w: r * s, h: r * s, col }),
    wood = hex("#8b7352"),
    grain = (i: number, a: number, c: V3) => tone(c, 0.9 + 0.16 * (Math.round(a * n) % 2) + 0.02 * i);
  loft(m, [ring(-0.5, 0.118), ring(-0.4, 0.13), ring(-0.31, 0.141), ring(-0.2, 0.152)], n, [1, 0, 0], grain, wood);
  // the water in it, dark, under the rim
  loft(m, [ring(-0.199, 0.153, tone(wood, 1.15)), ring(-0.2, 0.128, tone(wood, 0.55)), ring(-0.228, 0.126, hex("#44565c")), ring(-0.229, 0.01, hex("#5f757a"))], n, [1, 0, 0], (_i, _a, c) => c, wood);
  if (k.detail > 0) for (const y of [-0.44, -0.26]) loft(m, [ring(y - 0.013, 0.13 + (y + 0.44) * 0.1 + 0.002), ring(y - 0.012, 0.135 + (y + 0.44) * 0.1), ring(y + 0.012, 0.139 + (y + 0.44) * 0.1), ring(y + 0.013, 0.13 + (y + 0.44) * 0.1)], n, [1, 0, 0], () => IRON, IRON);
  const q = [4, 6, 10][k.detail];
  rod(m, k, Array.from({ length: q + 1 }, (_, i) => at(-0.2 + 0.2 * Math.sin((i / q) * Math.PI) ** 0.8, 0, -0.15 * Math.cos((i / q) * Math.PI))), 0.008, IRON);
}
/** The yoke across the shoulders, a cord down from each end through the hand, and a pail on it. */
function yoke(m: Mesh, k: Held, d: Doing, sway: number) {
  const beam = Array.from({ length: 7 }, (_, i) => {
      const z = (i / 6 - 0.5) * 1.24;
      return add(k.spine(0.512, -0.082, 0), [0, (0.02 - 0.1 * (z / 0.62) ** 2) * k.size, 0]).map((v, q) => (q === 2 ? v + z * Math.cos(d.turn) * k.size : q === 0 ? v - z * Math.sin(d.turn) * k.size : v)) as V3;
    });
  tube(m, { p: beam, r: beam.map((_, i) => (0.027 - 0.0025 * Math.abs(i - 3)) * k.size), w: beam.map(() => 0) }, [4, 5, 8][k.detail], () => WOOD, {});
  for (const s of [0, 1]) {
    const from = beam[s ? 0 : 6],
      hand = k.hands[s],
      top = add(hand, [Math.sin(sway) * 0.5 * k.size, -0.45 * k.size, (from[2] - hand[2]) * 0.6]);
    rod(m, k, [from, hand, top], 0.009, hex("#a3916c"));
    pail(m, k, top, sway * 0.7);
  }
}
/** A stool of a board and three legs, h high. */
function stool(m: Mesh, k: Held, x: number, h: number) {
  const n = [6, 8, 14][k.detail],
    ring = (y: number, r: number): Ring => ({ c: k.at(x, y, 0), w: r * k.size, h: r * k.size });
  loft(m, [ring(h - 0.045, 0.17), ring(h - 0.04, 0.185), ring(h - 0.005, 0.185), ring(h, 0.175)], n, [1, 0, 0], () => WOOD, WOOD);
  for (let i = 0; i < 3; i++) {
    const a = 0.5 + (i * TAU) / 3;
    rod(m, k, [k.at(x + 0.12 * Math.cos(a), h - 0.03, 0.12 * Math.sin(a)), k.at(x + 0.19 * Math.cos(a), 0, 0.19 * Math.sin(a))], 0.02, tone(WOOD, 0.85));
  }
}
/** A wide basket heaped with what they are sorting. */
function basketOf(m: Mesh, k: Held, c: V3, r: number, h: number, what: V3, seed: number) {
  const s = k.size,
    n = [7, 10, 18][k.detail],
    cane = hex("#9a8055"),
    ring = (y: number, q: number, col?: V3): Ring => ({ c: add(c, [0, y * s, 0]), w: q * s, h: q * s, col });
  loft(m, [ring(0, r * 0.7), ring(h * 0.5, r * 0.9), ring(h, r)], n, [1, 0, 0], (i, a, q) => tone(q, 0.78 + 0.16 * i + 0.14 * ((Math.round(a * n) + i) % 2)), cane);
  loft(m, [ring(h - 0.012, r), ring(h - 0.008, r + 0.014), ring(h + 0.012, r + 0.012), ring(h + 0.014, r - 0.014)], n, [1, 0, 0], () => tone(cane, 1.12), cane);
  loft(m, [ring(h, r - 0.012, tone(what, 0.6)), ring(h + 0.02, r * 0.7, tone(what, 0.85)), ring(h + 0.045, r * 0.3, what), ring(h + 0.048, 0.004, what)], n, [1, 0, 0], (_i, _a, q) => q, what);
  const R = rng(seed);
  for (let i = 0; i < [5, 12, 26][k.detail]; i++) {
    const a = R() * TAU,
      q = Math.sqrt(R()) * (r - 0.05),
      z = 0.028 + 0.012 * R(),
      p = add(c, [q * Math.cos(a) * s, (h + 0.035 * (1 - q / r) + 0.012) * s, q * Math.sin(a) * s]),
      col = tone(what, 0.78 + 0.5 * R());
    loft(m, [{ c: add(p, [0, -z * 0.7 * s, 0]), w: z * 0.6 * s, h: z * 0.6 * s }, { c: p, w: z * s, h: z * s }, { c: add(p, [0, z * 0.8 * s, 0]), w: z * 0.45 * s, h: z * 0.45 * s }], 5, [1, 0, 0], () => col, col);
  }
}

// --- who they are ---

/** Hoeing: the blade falls, is drawn back through the soil, and goes up again, a beat each: three times, not quite in one place, and then they
 * stand up and look about, the blade on the ground. */
const STAND: Pick<Doing, "feet" | "toes"> = { feet: [[-0.25, 0.095, 0.13], [0.2, 0.08, -0.11]], toes: [0.12, 0] };
const HANDLE = 1.25;
const strokes: Doing[] = ([
  // hip x, y; bend; the butt of the handle x, y; how steep it points down (degrees); its far end's z; turn; the head, if not over the work; the face
  [-0.05, 0.83, 0.66, 0.22, 0.965, 42, 0.0, 0.2],
  [-0.08, 0.845, 0.5, 0.23, 1.11, 51, 0.02, 0.33],
  [-0.045, 0.865, 0.34, 0.2, 1.02, 10, 0.08, 0.32],
  [-0.045, 0.828, 0.65, 0.21, 0.97, 42.5, 0.12, 0.18],
  [-0.075, 0.845, 0.5, 0.23, 1.11, 51.5, 0.11, 0.32],
  [-0.045, 0.865, 0.36, 0.2, 1.01, 13, 0.03, 0.31],
  [-0.05, 0.83, 0.65, 0.22, 0.965, 42, 0.03, 0.2],
  [-0.08, 0.848, 0.47, 0.23, 1.12, 52, 0.03, 0.31],
  [-0.05, 0.872, 0.17, 0.25, 1.2, 60, 0.03, 0.2, 0.05, 0.1],
  [-0.05, 0.874, 0.15, 0.25, 1.2, 60, 0.03, 0.2, 0.02, 0.65],
  [-0.05, 0.874, 0.15, 0.25, 1.2, 60, 0.03, 0.2, 0.02, 0.65],
  [-0.045, 0.865, 0.35, 0.2, 1.01, 11, -0.01, 0.3],
] as number[][]).map(([hx, hy, bend, fx, fy, steep, tz, turn, head = 0.35 + 0.62 * bend, face = 0.1]) => ({ ...STAND, hip: [hx, hy, 0], bend, head, turn, face, hands: [[0, 0, 0], [0, 0, 0]], tool: { from: [fx, fy, 0.1], to: [fx + HANDLE * Math.cos((steep * Math.PI) / 180), fy - HANDLE * Math.sin((steep * Math.PI) / 180), tz], grips: [0.06, 0.31] } }));
export const hoeing = (o: Pick<Folk, "seed" | "wears" | "tall">): Folk => ({
  ...o,
  walk: [0.98, 1.05],
  run: [1.16, 0.88],
  handle: HANDLE,
  look: { ...STAND, hip: [-0.02, 0.885, 0], bend: 0.07, head: -0.12, turn: 0.1, face: 0.3, hands: [[0, 0, 0], [0, 0, 0]], tool: { from: [0.36, 1.39, 0.05], to: [0.46, 0.15, 0.07], grips: [0.09, 0.23] } },
  at(clip, u) {
    if (clip === "graze") return round(strokes, u);
    // over the shoulder, one hand on it
    const w = walking(u, (clip === "walk" ? this.walk : this.run)[0]),
      dy = w.hip[1] - 0.885,
      c = w.turn;
    return { ...w, tool: { from: [0.4 - 0.2 * c, 1.19 + dy, 0.21 + 0.3 * c * 0.4], to: [-0.8, 1.92 + dy, 0.2 + 0.7 * c * 0.6], grips: [0.09, 0] }, hands: [[0, 0, 0], w.hands[1]] };
  },
  more: (m, k, d) => hoe(m, k, d),
});

/** Two pails: short quick steps, the hands on the cords. Resting, they look one way and the other; the weight goes to the other foot, and the pails
 * swing after it and come to rest. */
const carrying = (o: Pick<Folk, "seed" | "wears" | "tall">): Folk => {
  const hands = (hip: V3, turn: number, x = 0.05): [V3, V3] => [1, -1].map((s): V3 => [x + hip[0] - s * 0.5 * Math.sin(turn), hip[1] + 0.27, hip[2] + s * 0.53]) as [V3, V3],
    rest = (u: number): Doing => {
      const hip: V3 = [0, 0.886, beats(u, [0.03, 0.03, 0.03, 0.03, 0.03, -0.034, -0.03, -0.03, -0.03, -0.03, -0.03, 0.034])],
        turn = beats(u, [0, 0, 0.1, 0.1, 0.1, 0, 0, 0, -0.08, -0.08, 0, 0]);
      return { hip, bend: beats(u, [0.1, 0.1, 0.1, 0.1, 0.13, 0.07, 0.1, 0.1, 0.1, 0.1, 0.12, 0.09]), head: 0.06, turn, face: beats(u, [0, 0, 0.7, 0.7, 0.7, 0.05, 0, 0, -0.55, -0.55, 0, 0]), feet: [[0.05, 0.08, 0.12], [-0.05, 0.08, -0.12]], toes: [0, 0], hands: hands(hip, turn) };
    };
  return {
    ...o,
    across: [1, 0, 0],
    walk: [0.82, 0.96],
    run: [0.94, 0.82],
    look: { ...rest(0), head: -0.24, bend: 0.05, face: 0.15 },
    at(clip, u) {
      if (clip === "graze") return rest(u);
      const w = walking(u, (clip === "walk" ? this.walk : this.run)[0]),
        turn = w.turn * 0.5;
      return { ...w, bend: 0.13, turn, hands: hands(w.hip, turn) };
    },
    more: (m, k, d, clip, u) => yoke(m, k, d, clip === "graze" ? beats(u, [0, 0, 0, 0, 0, 0.09, -0.06, 0.035, -0.015, 0, 0, -0.04]) : clip === "raise" ? 0 : 0.1 * wave(2 * u, 0.1)),
  };
};

/** Old, on a stool, both hands on a stick: a long look to one side, a nod, a sigh, a look to the other. */
const resting = (o: Pick<Folk, "seed" | "wears" | "tall">): Folk => {
  const at = (u: number): Doing => ({ hip: [0, 0.52, 0], bend: beats(u, [0.31, 0.31, 0.31, 0.31, 0.32, 0.35, 0.36, 0.24, 0.31, 0.31, 0.31, 0.31]), head: beats(u, [0.24, 0.2, 0.2, 0.2, 0.24, 0.4, 0.44, 0.12, 0.2, 0.2, 0.2, 0.24]), turn: beats(u, [0, 0.09, 0.09, 0.09, 0, 0, 0, 0, -0.07, -0.07, -0.07, 0]), face: beats(u, [0, 0.62, 0.62, 0.62, 0.62, 0.05, 0, 0, -0.55, -0.55, -0.55, 0]), feet: [[0.43, 0.08, 0.15], [0.35, 0.08, -0.15]], toes: [0, 0], hands: [[0, 0, 0], [0, 0, 0]], tool: { from: [0.4, 0.88, 0.0], to: [0.52, 0.02, 0.03], grips: [0.0, 0.055] } });
  return {
    ...o,
    walk: [0, 6],
    run: [0, 6],
    handle: 0.87,
    look: { ...at(0), bend: 0.12, head: -0.16, face: 0.15 },
    at: (_c, u) => at(u),
    more(m, k, d) {
      const [a, b] = [k.at(...d.tool!.from), k.at(...d.tool!.to)];
      rod(m, k, [along(a, norm(sub(a, b)), 0.045 * k.size), mix(a, b, 0.5), b], 0.016, WOOD);
      stool(m, k, -0.03, 0.43);
    },
  };
};

/** On a stool with a basket in the lap: down goes a hand to the basket at the side; what it finds is turned over, looked at, and dropped into the lap. */
const sorting = (o: Pick<Folk, "seed" | "wears" | "tall">, what: string): Folk => {
  const lap: V3 = [0.3, 0.585, 0],
    side: V3 = [0.2, 0, 0.47],
    key = (right: V3, left: V3, bend: number, turn: number, face: number, head = 0.75): Doing => ({ hip: [0, 0.52, 0], bend, head, turn, face, feet: [[0.42, 0.08, 0.13], [0.38, 0.08, -0.14]], toes: [0, 0], hands: [right, left] }),
    L: V3 = [0.36, 0.72, -0.12],
    keys = [
      key([0.36, 0.73, 0.1], L, 0.3, 0, 0),
      key([0.36, 0.73, 0.1], L, 0.3, 0, 0.02),
      key([0.25, 0.47, 0.45], [0.36, 0.7, -0.1], 0.5, 0.36, 0.6), // down to the basket at the side
      key([0.23, 0.45, 0.43], [0.36, 0.7, -0.1], 0.52, 0.37, 0.6),
      key([0.36, 0.8, 0.09], [0.37, 0.78, -0.05], 0.27, 0.03, 0.04), // turned over in both hands
      key([0.38, 0.79, 0.06], [0.37, 0.84, -0.05], 0.25, 0, 0, 0.66),
      key([0.37, 0.84, 0.05], [0.38, 0.79, -0.06], 0.25, 0, 0, 0.66),
      key([0.36, 0.87, 0.05], [0.37, 0.8, -0.06], 0.22, 0, 0.02, 0.58), // held up
      key([0.36, 0.87, 0.05], [0.37, 0.8, -0.06], 0.22, 0, 0.02, 0.58),
      key([0.37, 0.73, 0.05], L, 0.33, 0, 0),
      key([0.39, 0.72, 0.02], L, 0.33, -0.03, -0.03),
      key([0.36, 0.73, 0.09], L, 0.3, 0, 0),
    ];
  return {
    ...o,
    walk: [0, 6],
    run: [0, 6],
    look: { ...keys[0], bend: 0.1, head: -0.12, face: 0.2 },
    at: (_c, u) => round(keys, u),
    more(m, k) {
      basketOf(m, k, k.at(...lap), 0.21, 0.09, hex(what), 5);
      basketOf(m, k, k.at(...side), 0.19, 0.24, tone(hex(what), 0.85), 9);
      stool(m, k, -0.03, 0.43);
    },
  };
};

/** A child: runs, or bends over something in the grass with a hand on a knee, and looks up from it. */
const child = (o: Pick<Folk, "seed" | "wears" | "tall">): Folk => {
  const peer = (u: number): Doing => {
    const hip: V3 = [-0.15, beats(u, [0.79, 0.79, 0.77, 0.77, 0.77, 0.79, 0.79, 0.79, 0.765, 0.79, 0.79, 0.79]), beats(u, [0, 0, 0.015, 0.015, 0.015, 0, -0.02, -0.02, 0.01, 0, 0, 0])],
      feet: [V3, V3] = [[0.03, 0.08, 0.11], [-0.07, 0.08, -0.11]],
      knee = (i: number): V3 => {
        const g = reach([hip[0], hip[1]], [feet[i][0], feet[i][1]], 0.42, 0.41, 1);
        return [g.mid[0] + 0.05, g.mid[1] + 0.07, feet[i][2] * 1.15 + hip[2] * 0.5];
      },
      // a hand goes out to it, pokes, is pulled back quickly; and once more
      out = beats(u, [0, 0, 1, 1, 1, 0.1, 0, 0, 1, 0, 0, 0]),
      poke = beats(u, [0, 0, 0, 0.06, -0.03, 0, 0, 0, 0.05, 0, 0, 0]);
    return { hip, bend: beats(u, [1, 1, 1.12, 1.12, 1.12, 0.92, 0.98, 0.98, 1.14, 0.94, 1, 1]), head: 1.15, turn: -0.12 * out, face: beats(u, [0, 0, 0, 0, 0, 0, 0.32, 0.32, 0, 0, 0, 0]), feet, toes: [0, 0], hands: [mix(knee(0), [0.46 + poke, 0.72 - poke, 0.1], out), knee(1)] };
  };
  return {
    ...o,
    headed: 1.2,
    walk: [0.94, 0.72],
    run: [1.5, 0.52],
    look: { ...peer(0), hip: [-0.01, 0.89, 0], bend: 0.05, head: -0.28, face: 0.1, turn: 0, hands: [[0.05, 0.8, 0.25], [0.04, 0.8, -0.25]] },
    at: (clip, u) => (clip === "graze" ? peer(u) : clip === "run" ? running(u) : walking(u, 0.94, 0.08)),
  };
};

export const plain = { pack: 0, staff: 0, lantern: 0, cloak: 0, scarf: 0, beard: 0, high: 0 };
const PEOPLE: Record<string, Folk> = {
  "folk-hoe": hoeing({ seed: 4, tall: 1.72, wears: { ...plain, coat: "#9d927a", trousers: "#4b443c", head: "hat", brim: "#b39a62" } }),
  "folk-hoe-2": hoeing({ seed: 9, tall: 1.62, wears: { ...plain, coat: "#a59a86", skirt: "#4a5663", head: "bare", kerchief: "#8a4136" } }),
  "folk-pails": carrying({ seed: 6, tall: 1.63, wears: { ...plain, coat: "#8f876e", skirt: "#74443a", head: "bare", kerchief: "#b3a88f", apron: 1 } }),
  "folk-pails-2": carrying({ seed: 13, tall: 1.75, wears: { ...plain, coat: "#4e5a4b", trousers: "#5c5040", head: "hat", brim: "#4d4136", beard: 1 } }),
  "folk-sit": resting({ seed: 21, tall: 1.68, wears: { ...plain, coat: "#574c42", trousers: "#3f3a36", head: "hat", brim: "#6b5b45", beard: 1 } }),
  "folk-sit-2": sorting({ seed: 16, tall: 1.6, wears: { ...plain, coat: "#97866a", skirt: "#4c5747", head: "bare", kerchief: "#a89a7e" } }, "#a4523a"),
  "folk-child": child({ seed: 3, tall: 1.16, wears: { ...plain, coat: "#8a7252", trousers: "#514739", head: "bare" } }),
  "folk-child-2": child({ seed: 8, tall: 1.02, wears: { ...plain, coat: "#7b8a8c", skirt: "#66787f", head: "bare", kerchief: "#9a5142" } }),
};

/** Triangles, far, middle and near. */
const FOLK_BUDGET = [1200, 3200, 11600];
export function pose(f: Folk, clip: ClipName, u: number, detail: number): Posed {
  const d = clip === "raise" ? mixD(f.at("graze", 0), f.look, smooth(0, 1, clamp(u))) : f.at(clip, ((u % 1) + 1) % 1);
  if (d.tool) {
    // it keeps its length, whatever it is turned to: its far end is where it is meant to be
    const { from, to, grips } = d.tool,
      way = norm(sub(from, to)),
      top = along(to, way, f.handle!);
    d.tool = { from: top, to, grips };
    d.hands = d.hands.map((h, i) => (h[0] || h[1] ? h : along(top, way, -grips[i]))) as [V3, V3];
  }
  const o = worker(f.seed, { ...f.wears, height: f.tall, detail, gait: f.walk[0] ? "stand" : "sit" }, { stance: d, headed: f.headed, across: f.across, more: f.more && ((m, k) => f.more!(m, k, d, clip, u)) });
  return { mesh: o.mesh, flow: new Float32Array((o.mesh.positions.length / 3) * 2), short: o.short };
}
/** Each of them as a beast is known to the card. */
export const known = (people: Record<string, Folk>, budget = FOLK_BUDGET) => Object.fromEntries(
  Object.entries(people).map(([name, f]) => {
    const P = pose(f, "raise", 1, 0).mesh.positions,
      size = f.tall / 1.75;
    let [front, rear, top] = [0, 0, 0];
    for (let i = 0; i < P.length; i += 3) (front = Math.max(front, P[i])), (rear = Math.min(rear, P[i])), (top = Math.max(top, P[i + 1]));
    const go = ([stride, seconds]: [number, number]) => ({ stride: stride * size, seconds });
    return [name, { walk: go(f.walk), run: go(f.run), front, rear, middle: top * 0.6, head: front * 0.5, top, budget, under: f.under, pose: (clip: ClipName, u: number, detail: number) => pose(f, clip, u, detail) }];
  }),
);
export const FOLK = known(PEOPLE);
