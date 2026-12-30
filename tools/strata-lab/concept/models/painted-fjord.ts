// The fjord: a farm on a green ledge half way up the wall (`fjordhouse`, `hayrack`), the ways down from it (`cliffladder`, `hoist`), and at the
// water the house of its long narrow boat (`boathouse`). Dark tarred logs, grey boards, stone and turf; whoever lives here is out.
import { Mesh, UP, add, along, clamp, cross, hex, lerp, mix, mul, norm, rng, smooth, tone, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import { drawn } from "./painted-cold";
import { breaks, built, logKit, quad, sheet, stick, timber, turned, yard, type Hole, type Yard } from "./painted-homes";
import { chunk, colours, dab, h1, mottle, r_ } from "./painted-kit";
import { drystone } from "./painted-lookout";
import { block, frame, type Block } from "./painted-rocks";
import { tufts, weathered } from "./painted-wayside";
import { boards } from "./painted-work";
import type { MeshData, Model } from "./types";

const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
const TAR = colours("#2f2823", "#443830", "#5c4d40"),
  RED = colours("#4a2b25", "#5f382e", "#735045"),
  GREY = colours("#5d5954", "#7a756c", "#97917f"),
  POLE = hex("#8b8272"),
  CUT = hex("#a99c80"),
  ROPE = hex("#a4967a"),
  HAY = colours("#5c5b34", "#7f7b45", "#a0955c"),
  four = (seed: number) => ((Math.floor(seed) % 4) + 4) % 4;
/** What was made in one yard, put into another as `to` says (turned and moved only). */
export function into(Y: Yard, parts: MeshData[], to: (p: V3) => V3) {
  const o = to([0, 0, 0]);
  for (const d of parts) {
    const at = (a: Float32Array, i: number): V3 => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]], m = d.kind === "foliage" ? Y.leaf : d.kind === "emissive" ? Y.glow : Y.m,
      id = Array.from({ length: d.positions.length / 3 }, (_, i) => { const n = to(at(d.normals!, i)); return m.v(to(at(d.positions, i)), at(d.colors, i), [n[0] - o[0], n[1] - o[1], n[2] - o[2]], d.wind?.[i] ?? 0, d.open?.[i] ?? 0.9); });
    for (let i = 0; i < d.indices!.length; i += 3) m.tri(id[d.indices![i]], id[d.indices![i + 1]], id[d.indices![i + 2]]);
  }
}
/** Dry stone as it is drawn here, all of it at once. */
export const stones = (Y: Yard, blocks: Block[], h: number, fine = true) => drawn(Y.m, blocks, Y.detail, h, Y.ph, { cuts: [[[1, 0, 0], 0.7, 1], [[0, 1, 0], 0.6, 2], [[0, 0, 1], 0.7, 3]], turn: 0.04, round: fine && Y.detail === 2, at: weathered(Y.ph, 0.4) });

// ------------------------------------------------------------ the farm

const fjordhouse: Model = (seed, P) => {
  const Y = yard(seed, P), R = rng(Math.floor(seed) * 431 + 7), D = Y.detail, habit = four(seed), blocks: Block[] = [], feet: V3[] = [];
  /** A box of dry stone about the origin, `x` by `z` m, its door in the +x side. */
  const box = (x: number, z: number, high: number, thick: number, size: number, door?: Hole, open = false) => {
    for (const [a, b] of [[[x / 2, -z / 2], [x / 2, z / 2]], [[x / 2, z / 2], [-x / 2, z / 2]], [[-x / 2, -z / 2], [x / 2, -z / 2]], [[-x / 2, z / 2], [-x / 2, -z / 2]]] as [number, number][][]) {
      const front = a[0] > 0 && b[0] > 0, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (open && a[0] < 0 && b[0] < 0) continue;
      drystone(R, Y, blocks, (s) => [lerp(a[0], b[0], s), 0, lerp(a[1], b[1], s)], L, () => high, thick, { size, feet, from: -0.2, gap: door && front ? (s, y) => Math.abs(s - door.s) < door.w / 2 + 0.1 && y < door.h : undefined });
    }
  };
  /** A door of upright boards in a wall that looks to +x, or a dark way in. */
  const door = (x: number, z: number, y: number, w: number, h: number, c?: V3) => {
    if (!c) return quad(Y.m, [[x, y, z - w / 2], [x, y, z + w / 2], [x, y + h, z + w / 2], [x, y + h, z - w / 2]], [1, 0, 0], colours("#1d1b1a", "#1d1b1a", "#2b2826", "#2b2826"), 0.3);
    boards(Y, [x, y, z - w / 2], [x, y, z + w / 2], 0, () => h, [1, 0, 0], [1, 3, 5][D], [tone(c, 0.85), tone(c, 1.1)]);
    if (D) for (const t of [0.2, 0.78]) timber(Y, [x + 0.03, y + h * t, z - w / 2 + 0.05], [x + 0.03, y + h * t, z + w / 2 - 0.05], 0.05, 0.1, tone(c, 0.7));
  };
  if (habit === 0) {
    // where they live: red once, on a cellar of stone, a loft under the roof
    const L = 7.2, W = 4.6, base = 0.95, H = 2.2, rise = 1.75, K = logKit(Y, { gable: 0, wood: RED, cut: CUT, base, door: hex("#54605c"), seed });
    box(W + 0.15, L + 0.15, base, 0.5, 1.7, { s: 5.9, y: 0, w: 0.9, h: 0.8 });
    door(W / 2 - 0.05, -L / 2 + 5.9, 0, 1, 0.85);
    K.cabin(0, L, W, base, H, rise, { front: [K.way(L * 0.4), K.win(L * 0.16, 0.95), K.win(L * 0.66, 0.95), K.win(L * 0.86, 0.95)], back: [], end0: [K.win(W * 0.3), K.win(W / 2, H + 0.15, 0.55, 0.5)], end1: [K.win(W * 0.64), K.win(W / 2, H + 0.15, 0.55, 0.5)] }, { sag: 0.09 });
    K.chimney(L * 0.1, 0.1, base + H + rise - 0.1, base + H + rise + 0.95);
    for (let i = 0; i < 4; i++) blocks.push(block(R, [W / 2 + 0.55 + i * 0.3, base - 0.14 - i * 0.24, -L / 2 + L * 0.4], [0.2, 0.13, 0.72 + 0.06 * i], frame(0, 0.02, 1), { skew: 0.08, corners: D ? 2 : 0, worn: 0.14 }), block(R, [W / 2 + 0.45 + i * 0.26, (base - 0.3 - i * 0.24) / 2, -L / 2 + L * 0.4], [0.2, Math.max(0.05, (base - 0.3 - i * 0.24) / 2 + 0.1), 0.62], frame(0, 0, 1), { skew: 0.06 }));
  } else if (habit === 1) {
    // the cows below, behind stone; the hay above, behind grey boards that let the wind through
    const L = 8.4, W = 5.2, base = 1.85, H = 1.5, rise = 2.1, K = logKit(Y, { gable: 0, wood: GREY, cut: CUT, base, door: GREY[0], seed }), x = W / 2 - 0.06;
    box(W, L, base, 0.6, 1.75, { s: 2.4, y: 0, w: 1.2, h: 1.6 });
    door(x, -L / 2 + 2.4, 0, 1.25, 1.62, hex("#5b544a"));
    const n = (w: number) => Math.round(w / [1.1, 0.42, 0.21][D]), gable = (u: number) => H + rise * (1 - Math.abs(2 * u - 1));
    quad(Y.m, [[x - 0.08, base, -L / 2], [x - 0.08, base, L / 2], [x - 0.08, base + H, L / 2], [x - 0.08, base + H, -L / 2]], [1, 0, 0], hex("#26221e"), 0.3);
    boards(Y, [x, base, -L / 2], [x, base, 0.5], 0, () => H, [1, 0, 0], n(L / 2 + 0.5), GREY, { gap: 0.03 }), boards(Y, [x, base, 2.2], [x, base, L / 2], 0, () => H, [1, 0, 0], n(L / 2 - 2.2), GREY, { gap: 0.03 });
    boards(Y, [-x, base, L / 2], [-x, base, -L / 2], 0, () => H, [-1, 0, 0], n(L), GREY, { gap: 0.02 });
    for (const s of [-1, 1]) boards(Y, [-x, base, (s * L) / 2], [x, base, (s * L) / 2], 0, gable, [0, 0, s], n(W) + (n(W) % 2), GREY, { gap: 0.02 });
    // the hatch, and the hay that would not go in
    for (const z of [0.5, 2.2]) timber(Y, [x + 0.04, base, z], [x + 0.04, base + H, z], 0.14, 0.1, GREY[0], [1, 0, 0]);
    turned(Y, [x - 0.2, base - 0.05, 1.35], [[0.84, 0], [0.88, 0.22], [0.62, 0.5], [0.02, 0.62]], [5, 9, 14][D], (p) => tone(ramp(HAY, 0.6 + 0.4 * Math.sin(p[1] * 9 + p[2] * 5)), mottle(p, 0.3, Y.ph)));
    if (D) for (let i = 0; i < [0, 18, 70][D]; i++) { const [a, b, c] = [1, 2, 3].map((k) => h1(i * 1.7 + k * 5.3)), p: V3 = [x + 0.32 + 0.34 * c, base - 0.02 + 0.42 * b * (1 - c * 0.5), 0.55 + 1.6 * a]; dab(Y.leaf, p, add(p, [0.14 * b, -0.1 - 0.42 * c * b, 0.45 * (h1(i * 9.1) - 0.5)]), [0, 0, 1], 0.06, norm([1, 0.3, 0]), tone(HAY[0], 0.95 + 0.3 * a), tone(HAY[1 + (i % 2)], 0.9 + 0.2 * b), 0.1, 0.4); }
    for (const s of [-1, 1]) K.turf(-L / 2 - 0.4, L / 2 + 0.4, s, W / 2 + 0.5, base + H - (rise * 0.5) / (W / 2) + 0.04, base + H + rise + 0.04, 0.16);
    timber(Y, [0, base + H + rise - 0.05, -L / 2 - 0.42], [0, base + H + rise - 0.05, L / 2 + 0.42], 0.2, 0.2, GREY[0]);
    for (const z of [0.72, 1.98]) stick(Y, [x + 1.15, -0.1, z], [x + 0.14, base + 0.25, z], 0.045, 0.04, POLE);
    if (D) for (let i = 0; i < 5; i++) stick(Y, [x + 1.15 - (i + 0.6) * 0.18, 0.05 + (i + 0.6) * 0.36, 0.72], [x + 1.15 - (i + 0.6) * 0.18, 0.05 + (i + 0.6) * 0.36, 1.98], 0.03, 0.03, POLE);
  } else if (habit === 2) {
    // the store: off the ground on posts, a stone on each that no mouse gets past; its upper room wider than the lower
    const L = 3.3, W = 3.1, base = 1.05, H = 1.75, up = base + H + 0.1, W2 = W + 0.95, L2 = L + 0.9, H2 = 1.35, rise = 1.5, K = logKit(Y, { gable: 1, wood: TAR, cut: CUT, base, door: hex("#6d4a34"), seed }), n = (w: number) => 2 * Math.round(w / [1.2, 0.5, 0.26][D] / 2);
    for (const x of [-1, 1]) for (const z of [-1, 1]) stick(Y, [x * (L / 2 - 0.2), -0.25, z * (W / 2 - 0.2)], [x * (L / 2 - 0.2), base - 0.1, z * (W / 2 - 0.2)], 0.23, 0.12, TAR[1]), blocks.push(block(R, [x * (L / 2 - 0.2), base - 0.06, z * (W / 2 - 0.2)], [0.42, 0.06, 0.42], frame(R() * 3, 0, 0), { skew: 0.1, corners: D ? 3 : 0 }));
    K.logs([L / 2, 0, -W / 2], [L / 2, 0, W / 2], [1, 0, 0], base, H, true, [K.way(W * 0.5)]), K.logs([-L / 2, 0, -W / 2], [-L / 2, 0, W / 2], [-1, 0, 0], base, H, true, []);
    for (const s of [-1, 1]) K.logs([-L / 2, 0, (s * W) / 2], [L / 2, 0, (s * W) / 2], [0, 0, s], base, H, false, []);
    const gable = (u: number) => H2 + rise * (1 - Math.abs(2 * u - 1));
    quad(Y.m, [[-L2 / 2, up, -W2 / 2], [L2 / 2, up, -W2 / 2], [L2 / 2, up, W2 / 2], [-L2 / 2, up, W2 / 2]], [0, -1, 0], tone(TAR[0], 0.8), 0.3);
    for (const s of [-1, 1]) boards(Y, [-L2 / 2, up, (s * W2) / 2], [L2 / 2, up, (s * W2) / 2], 0, () => H2, [0, 0, s], n(L2), TAR), boards(Y, [(s * L2) / 2, up, -W2 / 2], [(s * L2) / 2, up, W2 / 2], 0, gable, [s, 0, 0], n(W2), TAR), timber(Y, [-L2 / 2 - 0.05, up, (s * W2) / 2], [L2 / 2 + 0.05, up, (s * W2) / 2], 0.2, 0.2, TAR[2]), timber(Y, [(s * L2) / 2, up, -W2 / 2 - 0.05], [(s * L2) / 2, up, W2 / 2 + 0.05], 0.2, 0.2, TAR[2]);
    door(L2 / 2 + 0.02, 0, up + 0.45, 0.6, 0.7);
    if (D) for (const [a, b] of [[[0.45, -0.36], [0.45, 0.36]], [[1.15, -0.36], [1.15, 0.36]], [[0.42, -0.33], [1.18, -0.33]], [[0.42, 0.33], [1.18, 0.33]]]) timber(Y, [L2 / 2 + 0.05, up + a[0], a[1]], [L2 / 2 + 0.05, up + b[0], b[1]], 0.09, 0.07, CUT, [1, 0, 0]);
    for (const s of [-1, 1]) K.turf(-L2 / 2 - 0.4, L2 / 2 + 0.5, s, W2 / 2 + 0.45, up + H2 - (rise * 0.45) / (W2 / 2) + 0.03, up + H2 + rise + 0.03, 0.04);
    timber(Y, [-L2 / 2 - 0.42, up + H2 + rise - 0.06, 0], [L2 / 2 + 0.52, up + H2 + rise - 0.06, 0], 0.2, 0.2, TAR[1]);
    for (let i = 0; i < 3; i++) blocks.push(block(R, [L / 2 + 0.75 + i * 0.32, 0.72 - i * 0.28, 0], [0.24, 0.09, 0.55], frame(0, 0.02, 1), { skew: 0.1, corners: D ? 2 : 0 }), block(R, [L / 2 + 0.75 + i * 0.32, (0.6 - i * 0.28) / 2, 0], [0.2, 0.33 - i * 0.13, 0.42], frame(0.2, 0, 1), { skew: 0.1 }));
    feet.push([0.9, 0, 1.4], [-1.2, 0, 1.3], [1.2, 0, -1.4], [-1.3, 0, -1.2]);
  } else {
    // the sheep: three walls against the rock, one slope of turf that runs up to it
    const L = 5.6, W = 3.3, front = 1.55, back = 2.75, K = logKit(Y, { gable: 0, wood: GREY, cut: CUT, base: 0, door: GREY[0], seed }), top = (x: number) => lerp(back, front, (x + W / 2) / W);
    drystone(R, Y, blocks, (s) => [W / 2, 0, lerp(-L / 2, L / 2, s)], L, () => front, 0.6, { size: 1.5, feet, from: -0.2, gap: (s, y) => Math.abs(s - 3.7) < 0.55 && y < 1.32 });
    for (const s of [-1, 1]) drystone(R, Y, blocks, (t) => [lerp(-W / 2, W / 2, t), 0, (s * L) / 2], W, (t) => top(lerp(-W / 2, W / 2, t)) - 0.05, 0.55, { size: 1.5, from: -0.2 });
    door(W / 2 - 0.12, -L / 2 + 3.7, 0, 1.15, 1.35), timber(Y, [W / 2, 1.4, -L / 2 + 2.95], [W / 2, 1.4, -L / 2 + 4.45], 0.5, 0.16, GREY[0]);
    if (D) boards(Y, [W / 2 + 0.34, 0.02, -L / 2 + 4.25], [W / 2 + 0.75, 0.02, -L / 2 + 5.05], 0, () => 1.22, norm([0.9, 0, -0.45]), [0, 3, 5][D], GREY);
    const T = yard(seed, P), KT = logKit(T, { gable: 0, wood: GREY, cut: CUT, base: 0, door: GREY[0], seed }), slope = (back - front) / W, w1 = W + 0.95;
    void K, KT.turf(-L / 2 - 0.35, L / 2 + 0.35, 1, w1, back + 0.5 * slope - slope * w1, back + 0.5 * slope, 0.1);
    into(Y, [T.m, T.leaf].filter((m: Mesh) => m.tris).map((m) => m.done()), (p) => [p[0] - W / 2 - 0.5, p[1], p[2]]);
    for (let i = 0; i < 3; i++) blocks.push(block(R, [r_(R, 0.2, 1.3), front + 0.55 - i * 0.03, r_(R, -2.3, 2.3)], [0.2, 0.1, 0.17], frame(R() * 3, 0.2, 0), { skew: 0.15 }));
  }
  stones(Y, blocks, 2);
  tufts(Y, feet, 0.22);
  return built(Y);
};

// ------------------------------------------------------------ hay

/** Loose hay over a heap about `c` (radius `r`, `h` high): stalks that lie down along it and stick out at its foot. */
function loose(Y: Yard, c: V3, r: number, h: number, count: number, round = false) {
  const m = round ? Y.m : Y.leaf; // (what hangs under the ground's height is not foliage)
  for (let i = 0; i < count; i++) {
    const [a, t, e] = [h1(i * 1.7 + Y.ph) * TAU, h1(i * 3.1 + Y.ph) ** 1.2, h1(i * 5.3)], o = azel(a, 0), wide = (q: number) => r * (round ? Math.sin(Math.PI * clamp(0.12 + 0.76 * q)) : Math.cos((Math.PI / 2) * clamp(q) ** 2.1)),
      at = (q: number, k: number): V3 => add(c, [o[0] * wide(q) * k, h * q, o[2] * wide(q) * k]), p = at(t, 1.02), q = add(at(t - 0.2 - 0.12 * e, 1.05 + 0.07 * e), mul(azel(a + 1.57, 0), 0.3 * r * (e - 0.5)));
    dab(m, p, q, azel(a + 1.57, 0), [0.1, 0.08, 0.045][Y.detail], norm([o[0], 0.6, o[2]]), tone(ramp(HAY, 0.3 + 0.7 * h1(i * 7.9)), 0.95), tone(ramp(HAY, 0.4 + 0.6 * h1(i * 2.3)), 1.12), 0, 0.15);
  }
}

/** Hay hung to dry on poles, along z, `span` (6.4) m long and 1.7 m high. */
const hayrack: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, habit = four(seed), L = Number(P.span ?? 6.4), n = Math.round(L / 1.6), R = rng(Math.floor(seed) * 97 + 5), rails = [0.5, 0.9, 1.3, 1.66],
    full = (s: number, j: number) => [1, smooth(0.36, 0.52, s + 0.07 * j), 0.92 - 0.3 * Math.max(0, Math.sin(s * 7 + j)), j === 3 && s > 0.3 && s < 0.62 ? 0.8 : 0][habit],
    green = habit === 2 ? colours("#5d6a35", "#7f8646", "#a19c5c") : HAY, bend = (s: number) => 0.16 * Math.sin(s * 5 + Y.ph);
  for (let i = 0; i <= n; i++) { const s = i / n, z = (s - 0.5) * L, x = bend(s), k = 0.1 * (R() - 0.5); stick(Y, [x - k, -0.35, z], [x + k, 1.86 + 0.12 * R(), z + 0.1 * (R() - 0.5)], 0.045, 0.035, tone(POLE, 0.9 + 0.2 * R()), { cut: CUT }); }
  for (const e of [-1, 1]) stick(Y, [bend(e < 0 ? 0 : 1) + 0.1, 1.55, (e * L) / 2], [bend(0.5) * 0.3, -0.1, e * (L / 2 + 1.15)], 0.04, 0.045, POLE); // stays at its ends
  rails.forEach((y, j) => { for (let i = 0; i < n; i++) stick(Y, [bend(i / n), y + 0.03 * (R() - 0.5), (i / n - 0.5) * L - 0.12], [bend((i + 1) / n), y + 0.03 * (R() - 0.5), ((i + 1) / n - 0.5) * L + 0.12], 0.024, 0.02, tone(POLE, 0.85)); });
  rails.forEach((y, j) => {
    // each layer hangs over its rail like a mat, rounder and thicker the higher it is
    const us = breaks(0, 1, [0.25, 0.09, 0.035][D]), vs = steps(-1, 1, [2, 6, 10][D]), thick = [0.13, 0.15, 0.17, 0.22][j], drop = [0.44, 0.44, 0.42, 0.4][j];
    const at = (s: number, v: number): V3 => { const f = full(s, j), a = Math.abs(v), low = drop * (0.86 + 0.3 * h1(Math.round(s * 34) * 1.7 + j * 9 + (v > 0 ? 4 : 0))) * (0.5 + 0.5 * f); return [bend(s) + Math.sign(v) * thick * f * Math.sin(Math.min(1, a * 1.9) * 1.5) * (1 + 0.12 * Math.sin(s * 23 + j * 3 + v)), y + 0.07 * f - low * Math.max(0, a - 0.16) / 0.84, (s - 0.5) * L * 1.01]; },
      paint = (p: V3, s: number, v: number) => tone(ramp(green, 0.45 + 0.25 * Math.sin(s * 31 + j * 2) + 0.3 * (h1(Math.round(s * 60) + j * 5) - 0.5)), (1.1 - 0.34 * Math.abs(v)) * mottle(p, 0.4, Y.ph));
    sheet(Y.m, us, vs, at, (_s, v) => norm([v, 1 - Math.abs(v), 0]), paint, { skip: (s) => full(s, j) < 0.3, open: (p) => 0.7 + 0.25 * smooth(0.2, 1.7, p[1]) });
    for (let i = 0; i < [0, 60, 850][D] * (L / 6.4); i++) {
      const s = h1(i * 1.31 + j * 7 + Y.ph), v = (h1(i * 2.7 + j) > 0.5 ? 1 : -1) * (0.12 + 0.85 * h1(i * 4.1 + j)); if (full(s, j) < 0.3) continue;
      const p = at(s, v), q = add(p, [Math.sign(v) * 0.045, -0.12 - 0.2 * h1(i * 5.9), 0.16 * (h1(i * 3.3) - 0.5)]);
      dab(Y.leaf, along(p, [Math.sign(v), 0, 0], 0.015), q, [0, 0, 1], [0.05, 0.06, 0.024][D], norm([Math.sign(v), 0.35, 0.5 * (h1(i * 6.1) - 0.5)]), tone(paint(p, s, v), 0.8 + 0.3 * h1(i * 8.3)), tone(paint(p, s, v), 0.9 + 0.35 * h1(i * 7.7)), 0.02, 0.25);
    }
  });
  if (habit === 3) {
    // the last of it is raked together
    turned(Y, [1.5, -0.05, 0.9], [[0.95, 0], [0.9, 0.4], [0.6, 0.85], [0.02, 1.12]], [6, 10, 16][D], (p) => tone(ramp(HAY, 0.5 + 0.4 * Math.sin(p[1] * 11 + Math.atan2(p[2] - 0.9, p[0] - 1.5) * 5)), mottle(p, 0.3, Y.ph)));
    loose(Y, [1.5, -0.02, 0.9], 0.95, 1.12, [0, 80, 480][D]);
    if (D) { stick(Y, [2.6, 0, 1.4], [2.05, 1.75, 0.95], 0.018, 0.016, CUT); for (let i = 0; i < 6; i++) stick(Y, [2.02 + 0.02 * i, 1.75, 0.75 + 0.08 * i], [2.12 + 0.02 * i, 1.72, 0.77 + 0.08 * i], 0.008, 0.006, CUT); stick(Y, [2.02, 1.76, 0.72], [2.12, 1.76, 1.2], 0.016, 0.016, CUT); }
  }
  tufts(Y, steps(0, 1, 5).map((s): V3 => [bend(s) + 0.15 * (h1(s * 9) - 0.5), 0, (s - 0.5) * L]), 0.22);
  return built(Y, [0, 0], 0.3);
};

// ------------------------------------------------------------ the ways down

/** Ladders down a wall that looks to +x (the rock at x = 0), from its edge at y 0 `span` (11) m down, each let into the rock with irons; `seed` 2 and 3 with a landing. */
const cliffladder: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, habit = four(seed), span = Number(P.span ?? 11), n = Math.max(1, Math.round(span / 4.6)), R = rng(Math.floor(seed) * 53 + 3), wide = 0.52, x = 0.2, old = habit % 2 === 1;
  for (let i = 0; i < n; i++) {
    const y1 = i ? -(i * span) / n + 0.55 : 1.0, y0 = -((i + 1) * span) / n, z = (habit < 2 ? 0.34 : 0.62) * (i % 2 ? 1 : -1) * (n > 1 ? 1 : 0), lean = 0.03 * (R() - 0.5), c = tone(ramp(old ? GREY : colours("#6b5d4b", "#8d7c62", "#a5947a"), R()), 1),
      at = (y: number, s: number): V3 => [x + (i ? 0 : 0.12 * smooth(-1, 1, y)), y, z + s * wide * 0.5 + lean * (y - y0)];
    for (const s of [-1, 1]) stick(Y, at(y0, s), at(y1, s), [0.06, 0.047, 0.045][D], [0.052, 0.04, 0.038][D], c, { cut: CUT });
    const k = Math.round((y1 - y0) / [0.62, 0.31, 0.31][D]);
    for (let j = 1; j < k; j++) { const y = lerp(y0, y1, j / k), b = old && h1(j * 3.1 + i * 7 + seed) > 0.9; if (b && D) continue; stick(Y, at(y, -1.12), at(y + 0.015 * (R() - 0.5), 1.12), [0.044, 0.028, 0.022][D], [0.044, 0.026, 0.02][D], tone(c, 1.08), { sides: D === 2 ? 5 : 3 }); }
    if (D) for (const t of [0.12, 0.6, 0.93]) { const y = lerp(y0, Math.min(y1, -0.3), t); for (const s of [-1, 1]) stick(Y, [-0.25, y, at(y, s)[2]], [x + 0.03, y + 0.03, at(y, s)[2]], 0.017, 0.015, hex("#4a3d36")); }
    if (habit >= 2 && i + 1 < n) {
      // a landing where one ladder gives over to the next
      for (const s of [-0.95, 0.95]) stick(Y, [-0.3, y0 - 0.05, s], [0.95, y0 - 0.02, s], 0.06, 0.05, TAR[2], { cut: CUT }), D && stick(Y, [-0.1, y0 - 0.85, s], [0.8, y0 - 0.06, s], 0.045, 0.04, TAR[1]);
      for (let j = 0, k2 = [2, 4, 5][D]; j < k2; j++) timber(Y, [0.02 + (0.9 * (j + 0.5)) / k2, y0 + 0.05, -1.15 - 0.1 * h1(j)], [0.02 + (0.9 * (j + 0.5)) / k2, y0 + 0.05, 1.15 + 0.1 * h1(j * 3)], (0.9 / k2) * 0.9, 0.05, tone(GREY[1], 0.9 + 0.25 * h1(j * 5)));
      for (const s of [-1.05, 1.05]) stick(Y, [0.88, y0, s], [0.92, y0 + 0.95, s], 0.035, 0.03, GREY[1]);
      stick(Y, [0.92, y0 + 0.9, -1.15], [0.92, y0 + 0.92, 1.15], 0.028, 0.028, GREY[2]);
    }
  }
  // a rope beside it for the hand, from a stake on the edge
  const z = habit < 2 ? 0.95 : -1.25, m = [4, 8, 16][D];
  stick(Y, [-0.55, -0.3, z], [-0.62, 0.62, z], 0.055, 0.045, TAR[2], { cut: CUT });
  const rope = (t: number): V3 => [t < 0.06 ? lerp(-0.6, 0.12, t / 0.06) : 0.12 + 0.05 * Math.sin(t * 31), t < 0.06 ? lerp(0.4, 0.02, t / 0.06) : -span * 0.96 * ((t - 0.06) / 0.94), z + 0.05 * Math.sin(t * 17)];
  for (let i = 0; i < m; i++) stick(Y, rope(i / m), rope((i + 1) / m), 0.016, 0.016, ROPE, { sides: D ? 4 : 3 });
  return built(Y, [0, 0], 0);
};

/** A round basket of split wood with what it holds. */
export const creel = (Y: Yard, c: V3, r: number, h: number, id: number, full?: V3) => {
  const n = [5, 9, 14][Y.detail], wick = hex("#8f7650");
  turned(Y, c, [[r * 0.74, 0], [r * 0.95, h * 0.45], [r, h * 0.94], [r * 1.05, h], [r * 0.9, h * 0.97]], n, (p, t) => tone(wick, (0.72 + 0.34 * t) * (0.93 + 0.14 * (Math.sin(p[1] * 95 + Math.atan2(p[2] - c[2], p[0] - c[0]) * n * 0.5) > 0 ? 1 : 0))));
  if (full) { turned(Y, [c[0], c[1] + h * 0.72, c[2]], [[r * 0.93, 0], [r * 0.7, h * 0.12], [0.01, h * 0.18]], n, (p) => tone(full, 0.7 * mottle(p, 0.1, id))); for (let i = 0; i < [0, 6, 13][Y.detail]; i++) { const a = i * 2.4 + id, q = r * 0.78 * Math.sqrt((i + 0.4) / 13); turned(Y, [c[0] + Math.cos(a) * q, c[1] + h * 0.9 - q * 0.12, c[2] + Math.sin(a) * q], [[0.02, 0], [r * 0.19, r * 0.12], [r * 0.16, r * 0.26], [0.004, r * 0.36]], [4, 5, 7][Y.detail], () => tone(full, 0.86 + 0.26 * h1(i * 3.1 + id))); } }
  if (Y.detail) for (let i = 0, k = 6; i < k; i++) { const e = (t: number): V3 => [c[0], c[1] + h + Math.sin(t * Math.PI) * r * 0.95, c[2] + Math.cos(t * Math.PI) * r]; stick(Y, e(i / k), e((i + 1) / k), 0.013, 0.013, tone(wick, 0.85), { sides: 4 }); }
};
/**
 * What lifts things over an edge: the edge at x = 0, the deep toward +x, y 0 the ground; what hangs, hangs `drop` (6) m down. Seed 0 a post with an arm and sacks in a
 * net (the fjord farm); 1 a winch between two crosses, a basket on its rope (eggs, at the sea cliffs); 2 three poles, the basket just come up; 3 an arm with hay.
 */
const hoist: Model = (seed, P) => {
  const Y = yard(seed, P), R = rng(Math.floor(seed) * 211 + 9), D = Y.detail, habit = four(seed), drop = Number(P.drop ?? (habit === 2 ? 0 : 6)), blocks: Block[] = [], old = tone(habit === 1 ? GREY[1] : TAR[2], 1.05), feet: V3[] = [[-0.4, 0, 0.5], [-0.9, 0, -0.6], [-1.3, 0, 0.7]],
    rope = (a: V3, b: V3, sag = 0) => { const n = sag ? [2, 5, 8][D] : 1, q = (t: number): V3 => add(mix(a, b, t), [0, -sag * 4 * t * (1 - t), 0]); for (let i = 0; i < n; i++) stick(Y, q(i / n), q((i + 1) / n), D ? 0.016 : 0.024, D ? 0.016 : 0.024, ROPE, { sides: D ? 4 : 3 }); },
    pulley = (c: V3) => { stick(Y, add(c, [0, 0, -0.04]), add(c, [0, 0, 0.04]), 0.11, 0.11, TAR[1], { sides: [5, 8, 12][D], cut: CUT }), D && stick(Y, add(c, [0, 0.1, 0]), add(c, [0, 0.26, 0]), 0.02, 0.02, hex("#3f3935")); },
    /** A drum on its axle between two crosses, a rope wound on it, spokes to turn it by. */
    winch = (x: number, w: number, y: number, r: number) => {
      for (const s of [-1, 1]) { const z = (s * w) / 2; stick(Y, [x - 0.55, -0.3, z], [x + 0.16, y + 0.4, z], 0.07, 0.06, old, { cut: CUT }), stick(Y, [x + 0.55, -0.3, z], [x - 0.16, y + 0.4, z], 0.07, 0.06, tone(old, 0.92), { cut: CUT }); for (let k = 0; k < 2; k++) { const a = 0.5 + k * 1.57 + s * 0.4; stick(Y, [x - Math.cos(a) * 0.62, y - Math.sin(a) * 0.62, z + s * 0.17], [x + Math.cos(a) * 0.62, y + Math.sin(a) * 0.62, z + s * 0.17], 0.024, 0.022, tone(CUT, 0.85)); } }
      stick(Y, [x, y, -w / 2 - 0.25], [x, y, w / 2 + 0.25], 0.06, 0.06, tone(old, 0.8), { cut: CUT }), stick(Y, [x, y, -w / 2 + 0.1], [x, y, w / 2 - 0.1], r, r, tone(old, 1.1), { sides: [5, 8, 12][D], cut: CUT });
      if (D) for (let i = 0; i < [0, 4, 9][D]; i++) { const z = lerp(-0.22, 0.24, i / [1, 3, 8][D]); stick(Y, [x, y, z - 0.024], [x, y, z + 0.024], r + 0.02, r + 0.02, tone(ROPE, 0.88 + 0.2 * h1(i)), { sides: [5, 8, 12][D] }); }
    };
  if (habit === 0 || habit === 3) {
    const x = -0.45, top = 2.75, out = 1.35;
    stick(Y, [x, -0.5, 0], [x, top + 0.25, 0], 0.12, 0.1, old, { cut: CUT }), stick(Y, [x - 0.65, top - 0.12, 0], [out + 0.12, top + 0.22, 0], 0.09, 0.075, tone(old, 1.1), { cut: CUT }), stick(Y, [x, top - 1.1, 0], [x + 1.1, top + 0.05, 0], 0.065, 0.06, old), stick(Y, [x - 1.5, -0.2, 0.05], [x - 0.02, top - 0.4, 0], 0.075, 0.06, tone(old, 0.9));
    pulley([out, top - 0.08, 0]);
    winch(x - 1.05, 0.95, 0.72, 0.12);
    rope([x - 1.05, 0.84, 0], [out - 0.1, top - 0.03, 0]), rope([out + 0.1, top - 0.08, 0], [out + 0.1, -drop, 0]);
    const c: V3 = [out + 0.1, -drop - 0.7, 0];
    if (habit === 0) { // three sacks in a net
      for (let i = 0; i < 3; i++) chunk(Y.m, add(c, [0.2 * Math.cos(i * 2.1), 0.08 * i, 0.2 * Math.sin(i * 2.1)]), [0.26, 0.3, 0.24], i * 7 + 3, tone(hex("#a3957a"), 0.88 + 0.12 * i), D < 2);
      for (let i = 0, k = [3, 5, 8][D]; i < k; i++) for (let j = 0, l = [1, 2, 4][D]; j < l; j++) { const q = (t: number, a: number): V3 => add(c, [Math.cos(a) * 0.56 * Math.sin(Math.PI * (0.03 + 0.92 * t)), 0.72 - 1.2 * t, Math.sin(a) * 0.56 * Math.sin(Math.PI * (0.03 + 0.92 * t))]), a = (i / k) * TAU; stick(Y, q(j / l, a + j * 0.35), q((j + 1) / l, a + (j + 1) * 0.35), 0.011, 0.011, ROPE, { sides: 3 }); if (D === 2) stick(Y, q(j / l, a - j * 0.35), q((j + 1) / l, a - (j + 1) * 0.35), 0.011, 0.011, ROPE, { sides: 3 }); }
    } else { // a bundle of hay, tied crosswise
      turned(Y, add(c, [0, -0.35, 0]), [[0.02, 0], [0.42, 0.12], [0.55, 0.45], [0.4, 0.82], [0.03, 0.98]], [6, 10, 16][D], (p) => tone(ramp(HAY, 0.5 + 0.4 * Math.sin(p[1] * 13 + Math.atan2(p[2], p[0] - c[0]) * 4)), mottle(p, 0.3, Y.ph)));
      loose(Y, add(c, [0, -0.35, 0]), 0.55, 0.98, [0, 50, 260][D], true);
    }
  } else if (habit === 1) {
    winch(-1.05, 1.3, 0.82, 0.17);
    // the log the rope runs over, pinned at the very edge
    stick(Y, [0.02, 0.14, -1], [0.05, 0.16, 1.05], 0.13, 0.12, tone(old, 0.95), { cut: CUT, sides: [4, 6, 9][D] }); for (const s of [-1, 1]) stick(Y, [-0.14, -0.35, s * 0.8], [-0.16, 0.42, s * 0.82], 0.045, 0.04, old);
    rope([-1.02, 0.99, 0.05], [0.06, 0.3, 0.05]), rope([0.2, 0.2, 0.05], [0.24, -drop, 0.05]);
    creel(Y, [0.24, -drop - 1.02, 0.05], 0.42, 0.62, 3, hex("#8f9c8d"));
    for (const s of [-1, 1]) rope([0.24, -drop, 0.05], [0.24, -drop - 0.4, 0.05 + s * 0.4]);
    // stones that hold its feet, and a basket that is full
    for (let i = 0; i < 6; i++) blocks.push(block(R, [-1.75 + 0.2 * R(), 0.08 + (i > 3 ? 0.2 : 0), (i % 4) * 0.42 - 0.62], [0.2 + 0.06 * R(), 0.13, 0.19], frame(R() * 3, 0.1, 0), { skew: 0.15, corners: D ? 2 : 0 }));
    creel(Y, [-0.75, 0, 1.35], 0.33, 0.46, 5, hex("#8f9c8d"));
  } else {
    const head: V3 = [-0.1, 2.7, 0]; for (const [x, z] of [[-1.5, -0.95], [-1.5, 0.95], [0.12, 0]]) stick(Y, [x, -0.35, z], add(head, [(head[0] - x) * 0.09, 0.24, -z * 0.09]), 0.062, 0.045, tone(old, 0.9 + 0.2 * h1(z * 3 + x)), { cut: CUT });
    pulley(add(head, [0, -0.3, 0])), rope(add(head, [0.1, -0.3, 0]), [0.02, 1.0 - drop, 0]), rope(add(head, [-0.1, -0.3, 0]), [-2.3, 0.3, 0.35], 0.3), stick(Y, [-2.25, -0.3, 0.35], [-2.4, 0.6, 0.35], 0.055, 0.045, old, { cut: CUT });
    creel(Y, [-0.1, 0.02 - drop, 0], 0.4, 0.58, 2, hex("#8f9c8d")), creel(Y, [-1.1, 0, 1.6], 0.31, 0.42, 8), creel(Y, [-1.65, 0, 1.3], 0.34, 0.46, 9, hex("#8f9c8d"));
  }
  if (blocks.length) stones(Y, blocks, 0.8);
  tufts(Y, feet, 0.2);
  return built(Y, [0, 0], habit === 1 || habit === 2 ? 0 : 0);
};

// ------------------------------------------------------------ the boat and its house

/** A long narrow boat, sharp at both ends, its strakes lapped, stem and stern drawn up: keel along x at y 0, `L` long, `W` wide. */
export function longboat(Y: Yard, L: number, W: number, cs: V3[], o: { oars?: boolean } = {}) {
  const D = Y.detail, N = [2, 4, 5][D], us = breaks(-1, 1, [0.4, 0.2, 0.09][D]), rail = (u: number) => 0.5 + 0.72 * Math.abs(u) ** 2.6, keel = (u: number) => 0.24 * Math.abs(u) ** 3 + 0.5 * Math.abs(u) ** 13,
    side = (u: number, v: number, s: number, inn = 0): V3 => { const a = Math.abs(u), half = (W / 2) * Math.max(0, 1 - a ** 2.5) ** 0.85 * Math.sin(clamp(0.003 + v) * 1.5) ** 0.62; return [(u * L) / 2 + Math.sign(u) * 0.24 * v * a ** 8, lerp(keel(u), rail(u), Math.max(0, v) ** 1.15) + inn * 0.4, s * Math.max(0.015, half - inn)]; };
  for (const s of [-1, 1]) for (let j = 0; j < N; j++) {
    const [a, b] = [j / N, (j + 1) / N], c = tone(ramp(cs, 0.25 + 0.5 * h1(j * 3.7 + s + Y.ph)), j === N - 1 ? 1.12 : 1);
    sheet(Y.m, us, [a, b], (u, v) => { const p = side(u, v, s); return v < a + 1e-6 ? along(p, [0, -0.3, s], 0.022) : p; }, () => [0, -0.2, s], (_p, u, v) => tone(c, (v > a + 1e-6 ? 1.05 : 0.78) * (0.94 + 0.1 * Math.sin(u * 9 + j))), { open: (p) => 0.6 + 0.35 * smooth(0, 0.6, p[1]) });
    sheet(Y.m, us, [a, b], (u, v) => side(u, v, s, 0.03), () => [0, 0.4, -s], (_p, _u, v) => tone(cs[2], 0.62 + 0.42 * v), { open: () => 0.55 });
  }
  for (const e of [-1, 1]) for (let i = 0, k = [2, 3, 6][D]; i < k; i++) { const q = (t: number): V3 => [e * (L / 2 + 0.01 + 0.3 * t), lerp(0.7, rail(1) + 0.18, t), 0]; timber(Y, q(i / k), q((i + 1) / k), 0.07, 0.12, tone(cs[0], 0.9), [e, 0, 0]); }
  for (let i = 0, k = [3, 5, 10][D]; i < k; i++) { const q = (t: number): V3 => [(t * L) / 2, keel(t) - 0.02, 0]; timber(Y, q(lerp(-0.99, 0.99, i / k)), q(lerp(-0.99, 0.99, (i + 1) / k)), 0.07, 0.1, cs[0]); }
  quad(Y.m, [side(-0.6, 0.14, -1), side(0.6, 0.14, -1), side(0.6, 0.14, 1), side(-0.6, 0.14, 1)], UP, tone(cs[1], 0.75), 0.4);
  if (D) for (const u of [-0.55, -0.12, 0.3, 0.62]) timber(Y, side(u, 0.72, -1, 0.02), side(u, 0.72, 1, 0.02), 0.22, 0.035, tone(cs[2], 1.05));
  if (D === 2) for (const u of [-0.75, -0.35, 0.09, 0.46]) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) stick(Y, side(u, i / 4, s, 0.045), side(u, (i + 1) / 4, s, 0.045), 0.022, 0.022, cs[1], { sides: 4 });
  if (o.oars && D) for (const s of [-1, 1]) stick(Y, [-L * 0.36, 0.52, s * 0.12], [L * 0.2, 0.56, s * 0.24], 0.025, 0.022, GREY[2]), timber(Y, [L * 0.2, 0.56, s * 0.24], [L * 0.33, 0.6, s * 0.2], 0.1, 0.02, GREY[2]);
}
/** Turned by `yaw`, its bow dipped by `dip`, rolled by `roll`, and set down at `c`. */
const set = (c: V3, yaw: number, dip = 0, roll = 0) => ([x, y, z]: V3): V3 => { const [y1, z1] = [y * Math.cos(roll) - z * Math.sin(roll), y * Math.sin(roll) + z * Math.cos(roll)], [x1, y2] = [x * Math.cos(dip) + y1 * Math.sin(dip), y1 * Math.cos(dip) - x * Math.sin(dip)]; return [c[0] + x1 * Math.cos(yaw) - z1 * Math.sin(yaw), c[1] + y2, c[2] + x1 * Math.sin(yaw) + z1 * Math.cos(yaw)]; };

/**
 * The house of a boat at the water: walls of stone, a roof of turf, its open gable to +x, and rollers down to the water, which lies `fall` (0.7) m under its floor
 * at x = 7.5. Seed 0 the boat half out; 1 two houses wall to wall, one shut; 2 of tarred logs, the boat at the water's edge; 3 old, its roof half gone, the boat keel up beside it.
 */
const boathouse: Model = (seed, P) => {
  const Y = yard(seed, P), R = rng(Math.floor(seed) * 307 + 13), D = Y.detail, habit = four(seed), blocks: Block[] = [], feet: V3[] = [], fall = Number(P.fall ?? 0.7), L = [6.6, 6, 6.4, 5.8][habit], W = [3.7, 3.4, 3.5, 3.6][habit], H = [1.55, 1.5, 1.9, 1.5][habit], rise = [1.75, 1.6, 1.6, 1.7][habit], x1 = 1.6, x0 = x1 - L, ground = (x: number) => -fall * smooth(x1 - 0.5, 7.5, x) - 0.0001;
  const house = (z: number, open: boolean, walls: number[]) => {
    const T = yard(seed + z, P), wood = habit === 2 ? TAR : GREY, K = logKit(T, { gable: 1, wood, cut: CUT, base: 0, door: GREY[0], seed }), n = (w: number) => 2 * Math.round(w / [1.2, 0.46, 0.23][D] / 2), gable = (u: number) => rise * (1 - Math.abs(2 * u - 1)), torn = habit === 3;
    if (habit === 2) for (const s of [-1, 1]) K.logs([-L / 2, 0, (s * W) / 2], [L / 2, 0, (s * W) / 2], [0, 0, s], 0.05, H, false, []), K.logs([-L / 2 + 0.1, 0, (s * W) / 2 - 0.12 * s], [L / 2 - 0.1, 0, (s * W) / 2 - 0.12 * s], [0, 0, -s], 0.05, H, false, []);
    else for (const s of walls) drystone(R, Y, blocks, (t) => [lerp(x0, x1, t), 0, z + s * (W / 2 - 0.1)], L, () => H - 0.26, 0.6, { size: 1.6, feet, from: -0.5 });
    if (habit !== 2) drystone(R, Y, blocks, (t) => [x0, 0, z + lerp(-W / 2, W / 2, t)], W, () => H - 0.26, 0.55, { size: 1.6, from: -0.5 }); else K.logs([-L / 2, 0, -W / 2], [-L / 2, 0, W / 2], [-1, 0, 0], 0.05, H, true, []);
    boards(T, [-L / 2 + 0.1, H, -W / 2], [-L / 2 + 0.1, H, W / 2], 0, gable, [-1, 0, 0], n(W), wood);
    boards(T, [L / 2 - 0.12, H + 0.12, -W / 2], [L / 2 - 0.12, H + 0.12, W / 2], 0, (u) => Math.max(0.01, gable(u) - 0.12), [1, 0, 0], n(W), wood, { gap: 0.012 });
    timber(T, [L / 2 - 0.1, H + 0.05, -W / 2 - 0.25], [L / 2 - 0.1, H + 0.05, W / 2 + 0.25], 0.22, 0.2, wood[1]);
    quad(T.m, [[-L / 2 + 0.14, 0, -W / 2], [-L / 2 + 0.14, 0, W / 2], [-L / 2 + 0.14, H + rise * 0.9, 0.4], [-L / 2 + 0.14, H + rise * 0.9, -0.4]], [1, 0, 0], hex("#1d1b1a"), 0.2);
    for (const s of [-1, 1]) {
      if (D) timber(T, [L / 2 - 0.1, 0, s * (W / 2 - 0.12)], [L / 2 - 0.1, H, s * (W / 2 - 0.12)], 0.16, 0.16, wood[0], [1, 0, 0]);
      const short = torn && s > 0 ? L * 0.42 : 0, e = habit === 1 && s * z < 0 ? 0.02 : 0.5;
      K.turf(-L / 2 - 0.35, L / 2 + 0.4 - short, s, W / 2 + e, H - (rise * e) / (W / 2) + 0.05, H + rise + 0.05, torn ? 0.2 : 0.07);
      // where the turf is gone its rafters show
      if (short) for (let i = 0; i < 4; i++) { const x = L / 2 - 0.15 - i * 0.72, e = i === 2 ? 0.45 : 1; stick(T, [x, H + rise, 0], [x, lerp(H + rise, H, e), (W / 2) * e], 0.06, 0.055, GREY[1], { cut: CUT }); }
    }
    timber(T, [-L / 2 - 0.37, H + rise - 0.06, 0], [L / 2 + 0.42, H + rise - 0.06, 0], 0.18, 0.2, wood[1]);
    if (!open) { boards(T, [L / 2 - 0.06, 0.05, -W / 2 + 0.2], [L / 2 - 0.06, 0.05, -0.02], 0, () => H - 0.1, [1, 0, 0], [2, 4, 7][D], GREY), boards(T, [L / 2 - 0.02, 0.05, 0.02], [L / 2 + 0.02, 0.05, W / 2 - 0.2], 0, () => H - 0.1, [1, 0, 0], [2, 4, 7][D], GREY); if (D) timber(T, [L / 2 + 0.02, H * 0.5, -W / 2 + 0.3], [L / 2 + 0.04, H * 0.5, W / 2 - 0.3], 0.06, 0.12, GREY[0]); }
    into(Y, [T.m, T.leaf].filter((m) => m.tris).map((m) => m.done()), (p) => [p[0] + (x0 + x1) / 2, p[1], p[2] + z]);
  };
  const boat = (c: V3, yaw: number, dip: number, roll = 0, cs = TAR, L = 7.4) => { const B = yard(seed + 3, P); longboat(B, L, 1.55, cs, { oars: !roll }); into(Y, [B.m.done()], set(c, yaw, dip, roll)); };
  const rollers = (z: number, from: number, to: number) => { for (let x = from; x < to; x += D ? 0.95 : 1.9) stick(Y, [x, ground(x) + 0.02, z - 0.85 - 0.1 * R()], [x + 0.12 * (R() - 0.5), ground(x) + 0.03, z + 0.85 + 0.1 * R()], 0.085, 0.075, tone(GREY[1], 0.9 + 0.3 * R()), { cut: CUT }); };
  if (habit === 0) house(0, true, [-1, 1]), rollers(0, 0.2, 7.4), boat([3.3, ground(3.3) + 0.16, 0.05], 0.02, 0.1);
  if (habit === 1) house(-W / 2 - 0.05, true, [-1, 1]), house(W / 2 + 0.05, false, [1]), rollers(-W / 2, 0.4, 6.8), boat([1.6, ground(1.6) + 0.17, -W / 2], -0.02, 0.05, 0, colours("#4a3a2d", "#6a5440", "#8b7356"), 6.8);
  if (habit === 2) house(0, true, [-1, 1]), rollers(0, 0.6, 7.2), boat([4.2, ground(4.2) + 0.15, 0.1], 0.07, 0.125, 0, RED, 7.6);
  if (habit === 3) { house(0, true, [-1, 1]); rollers(0, 2.6, 5.4); for (const x of [-1.5, 1.6]) stick(Y, [x, 0.3, W / 2 + 0.75], [x, 0.3, W / 2 + 2.45], 0.09, 0.08, GREY[1], { cut: CUT }), blocks.push(block(R, [x, 0.08, W / 2 + 0.95], [0.22, 0.16, 0.2], frame(1, 0, 0), {}), block(R, [x, 0.08, W / 2 + 2.2], [0.22, 0.16, 0.2], frame(2, 0, 0), {})); boat([0, 0.95, W / 2 + 1.6], 0.04, 0, Math.PI, GREY, 6.6); }
  stones(Y, blocks, 1.6);
  tufts(Y, feet, 0.24);
  return built(Y, [0, habit === 3 ? -0.9 : 0], 0); // (nothing pushed down: the boat lies lower than the floor)
};


export const FJORD_BUDGET: Record<string, number[]> = { fjordhouse: [900, 4200, 21500], hayrack: [400, 1600, 9000], cliffladder: [420, 1000, 2200], hoist: [500, 1500, 5000], boathouse: [900, 4200, 21500] };
export const FJORD: Record<string, Model> = { fjordhouse, hayrack, cliffladder, hoist, boathouse };
