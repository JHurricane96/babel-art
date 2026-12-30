// What people leave on the misty moor: a cutting in the peat with its sods set up to dry (`peatcut`), a low hut of stone under heather and turf, a hole for the smoke
// in its roof (`moorhut`), a stone with carved lines where paths meet (`waystone`).
import { UP, add, along, clamp, cross, dot, hex, lerp, mix, mul, norm, rng, smooth, tone, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import { drawn } from "./painted-cold";
import { creel, stones } from "./painted-fjord";
import { built, quad, sheet, stick, timber, turned, yard, type Yard } from "./painted-homes";
import { colours, dab, h1, mottle } from "./painted-kit";
import { drystone } from "./painted-lookout";
import { block, frame, type Block } from "./painted-rocks";
import { tufts, weathered } from "./painted-wayside";
import { dark } from "./painted-work";
import type { Model, Params } from "./types";

const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
const PEAT = colours("#33271f", "#4a382b", "#69503b"),
  SOD = colours("#3f3128", "#5b4837", "#7a6550"),
  HEATH = colours("#4f5333", "#6e6b42", "#8d8255"),
  BLOOM = colours("#6b4d5e", "#8a6478", "#a27f8c"),
  WOOD = colours("#4f463c", "#6e6355", "#948874"),
  ROPE = hex("#a2957a"),
  four = (seed: number) => ((Math.floor(seed) % 4) + 4) % 4;

/** Heather and rough grass over `at(i)`: each a place, the way out of the ground there and the way the slope falls. */
function heath(Y: Yard, n: number, at: (i: number) => [V3, V3, V3], size = 1) {
  for (let i = 0; i < n; i++) {
    const [p, up, down] = at(i), k = h1(i * 3.7 + Y.ph), bloom = h1(Math.floor(p[0] * 1.3) * 5.1 + Math.floor(p[2] * 1.3) * 3.3 + Y.ph) > 0.62, l = size * (0.1 + 0.16 * h1(i * 5.9)) * [0, 1.7, 1][Y.detail], d = norm(add(mul(up, bloom ? 1.1 : 0.8), add(mul(down, bloom ? 0.1 : 0.9), mul(azel(k * 40, 0), 0.4))));
    dab(Y.m, along(p, up, -0.02), along(p, d, l), norm(cross(d, up)), l * (bloom ? 0.5 : 0.24), norm(along(up, d, 0.2)), ramp(HEATH, 0.1 + 0.4 * k), bloom ? ramp(BLOOM, h1(i * 7.7)) : ramp(HEATH, 0.4 + 0.6 * h1(i * 7.7)));
  }
}
/** A sod, cut and dried: from `a` to `b`. */
const sod = (Y: Yard, a: V3, b: V3, id: number, k = 1, up: V3 = UP) => timber(Y, a, b, 0.15 * k * (0.85 + 0.3 * h1(id * 3.1)), 0.11 * k * (0.85 + 0.3 * h1(id * 5.3)), tone(ramp(SOD, 0.15 + 0.7 * h1(id * 2.3)), 0.9 + 0.2 * h1(id * 7.9)), up);
/** Sods leaned together so that the wind goes through them, one laid on top. */
function footing(Y: Yard, c: V3, id: number) {
  if (!Y.detail) { turned(Y, c, [[0.3, 0], [0.2, 0.34], [0.12, 0.44]], 5, () => tone(SOD[1], 0.8 + 0.2 * h1(id))); return; }
  for (let i = 0; i < 4; i++) { const o = azel(i * 1.57 + h1(id) * 3 + 0.3 * h1(i + id), 0); sod(Y, add(c, [o[0] * 0.21, -0.02, o[2] * 0.21]), add(c, [o[0] * 0.05, 0.33, o[2] * 0.05]), id + i * 1.7, 1, o); }
  const o = azel(h1(id * 3) * 6, 0); sod(Y, add(c, [-o[0] * 0.18, 0.38, -o[2] * 0.18]), add(c, [o[0] * 0.18, 0.4, o[2] * 0.18]), id + 9);
}
/** A long stack of dry sods, laid aslant so that the rain runs off; turf along its top. `yaw`: which way its length lies. */
function rick(Y: Yard, c: V3, L: number, W: number, H: number, yaw: number) {
  const D = Y.detail, inset = D ? 0.05 : -0.02, e: V3 = [Math.cos(yaw), 0, Math.sin(yaw)], s: V3 = [-e[2], 0, e[0]], half = (y: number) => (W / 2) * (1 - 0.32 * clamp(y / H) ** 2.2), at = (l: number, y: number, w: number): V3 => add(add(c, mul(e, l)), add([0, y, 0], mul(s, w))), end = (y: number) => L / 2 - 0.16 * L * clamp(y / H) ** 2;
  for (const q of [-1, 1]) sheet(Y.m, steps(-1, 1, 1), steps(0, 1, 3), (u, v) => at(u * (end(v * H) - inset), v * H, q * (half(v * H) - inset)), () => mul(s, q), (p) => tone(D ? PEAT[0] : SOD[1], 0.8 * mottle(p, 0.3, 1))), sheet(Y.m, steps(-1, 1, 1), steps(0, 1, 3), (u, v) => at(q * (end(v * H) - inset), v * H, u * (half(v * H) - inset)), () => mul(e, q), (p) => tone(D ? PEAT[0] : SOD[1], 0.75 * mottle(p, 0.3, 1)));
  if (D) { const row = [0, 0.24, 0.125][D], w = [0, 0.62, 0.3][D], k = [0, 2, 1.05][D];
    for (let j = 0; j * row < H - 0.05; j++) { const y = j * row + 0.06, n = Math.floor((2 * end(y)) / w), t = j % 2 ? 1 : -1;
      for (const q of [-1, 1]) { for (let i = 0; i < n; i++) { const l = -end(y) + (i + 0.5) * w + 0.05 * (h1(i * 3 + j * 7) - 0.5), a = 0.05 * t; sod(Y, at(l - w * 0.47, y - a, q * (half(y) - 0.045)), at(l + w * 0.47, y + a, q * (half(y) - 0.045)), i * 2.7 + j * 5.1 + q, k, along(UP, s, q * 0.3)); }
        const m = Math.max(1, Math.floor((2 * half(y)) / w)); for (let i = 0; i < m; i++) { const b = -half(y) + (i + 0.5) * ((2 * half(y)) / m); sod(Y, at(q * (end(y) - 0.045), y, b - w * 0.44), at(q * (end(y) - 0.045), y, b + w * 0.44), i * 3.3 + j * 4.7 + q, k); } } } }
  sheet(Y.m, steps(-1, 1, [2, 6, 12][D]), steps(-1, 1, [2, 4, 6][D]), (u, v) => at(u * (end(H) + 0.07 - 0.1 * v * v), H + 0.17 * (1 - v * v) - 0.1 * v ** 4 - 0.12 * u ** 6 + 0.03 * Math.sin(u * 9 + v * 4), v * (half(H) + 0.07 - 0.1 * u ** 6)), () => UP, (p) => tone(ramp(HEATH, 0.35 + 0.3 * Math.sin(p[0] * 4 + p[2] * 3)), 0.9 * mottle(p, 0.4, 3)));
  heath(Y, [0, 20, 150][D], (i) => { const v = 2 * h1(i * 1.9) - 1; return [at((2 * h1(i * 4.3) - 1) * end(H), H + 0.13 * (1 - v * v), v * half(H)), norm(add(UP, mul(s, v * 0.6))), mul(s, Math.sign(v))]; }, 0.8);
}
/** A barrow for the sods: slats, no sides, one broad wheel, handles toward -`yaw`. */
function barrow(Y: Yard, c: V3, yaw: number, load: number) {
  const D = Y.detail, e: V3 = [Math.cos(yaw), 0, Math.sin(yaw)], s: V3 = [-e[2], 0, e[0]], at = (l: number, y: number, w: number): V3 => add(add(c, mul(e, l)), add([0, y, 0], mul(s, w))), ws = (k: number) => tone(ramp(WOOD, k), 1);
  for (const q of [-1, 1]) { timber(Y, at(0.86, 0.2, q * 0.13), at(-1.15, 0.56, q * 0.3), 0.055, 0.06, ws(0.5)); stick(Y, at(-0.42, 0.4, q * 0.25), at(-0.5, 0, q * 0.3), 0.03, 0.026, ws(0.3)); }
  const n = [1, 4, 7][D]; for (let i = 0; i < n; i++) { const l = lerp(-0.5, 0.52, (i + 0.5) / n), y = lerp(0.49, 0.29, (i + 0.5) / n); timber(Y, at(l, y, -0.36), at(l, y, 0.36), (1.02 / n) * 0.8, 0.025, ws(0.3 + 0.5 * h1(i * 3))); }
  for (const w of [-0.24, 0, 0.24]) stick(Y, at(0.52, 0.28, w), at(0.66, 0.78, w), 0.022, 0.02, ws(0.6)); stick(Y, at(0.65, 0.74, -0.32), at(0.65, 0.74, 0.32), 0.024, 0.022, ws(0.4));
  const k = [6, 10, 16][D], r = 0.21, o = (a: number, w: number): V3 => at(0.86 + Math.cos(a) * r, r + Math.sin(a) * r, w); for (let i = 0; i < k; i++) { const [a, b] = [(i / k) * TAU, ((i + 1) / k) * TAU]; timber(Y, o(a, 0), o(b, 0), 0.09, 0.05, ws(0.35), norm(add(mul(e, Math.cos((a + b) / 2)), mul(UP, Math.sin((a + b) / 2))))); } if (D) for (const a of [0.3, 1.87]) timber(Y, o(a, 0), o(a + Math.PI, 0), 0.05, 0.04, ws(0.6)); stick(Y, at(0.86, r, -0.15), at(0.86, r, 0.15), 0.025, 0.025, ws(0.2));
  if (load) { const g = [1, 2, 3][D]; if (!D) quad(Y.m, [at(-0.45, 0.75, -0.3), at(0.5, 0.62, -0.3), at(0.5, 0.62, 0.3), at(-0.45, 0.75, 0.3)], UP, SOD[1]); for (let j = 0; j < g; j++) for (let i = 0; i < [2, 4, 7][D]; i++) { const m = [2, 4, 7][D], l = lerp(-0.42, 0.44, (i + 0.5) / m), y = lerp(0.56, 0.38, (i + 0.5) / m) + j * [0.2, 0.17, 0.115][D]; for (const q of [-1, 1]) sod(Y, at(l + 0.03 * h1(i + j * 3), y, q * 0.02), at(l - 0.03 * h1(i * 3 + j), y + 0.02 * h1(j), q * (0.33 - 0.05 * j)), i * 2.9 + j * 6.1 + q, [1.9, 1.4, 1][D]); } }
}
/** The spade for it: narrow, with a wing at its side, a foot rest, stuck where it was left. */
const spade = (Y: Yard, c: V3, lean: V3) => { const d = norm(lean), q = (t: number) => along(c, d, t); stick(Y, q(0.16), q(1.25), 0.02, 0.018, WOOD[2]), stick(Y, add(q(1.25), [0, 0, -0.09]), add(q(1.25), [0, 0, 0.09]), 0.018, 0.018, WOOD[2]); quad(Y.m, [add(q(-0.12), [0, 0, -0.07]), add(q(-0.12), [0, 0, 0.07]), add(q(0.24), [0, 0, 0.08]), add(q(0.24), [0, 0, -0.08])], [1, 0.1, 0], hex("#6c6a68")), quad(Y.m, [add(q(-0.12), [-0.01, 0, -0.07]), add(q(-0.12), [-0.01, 0, 0.07]), add(q(0.24), [-0.01, 0, 0.08]), add(q(0.24), [-0.01, 0, -0.08])], [-1, 0.1, 0], hex("#5c5a59")); };

const peatcut: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, habit = four(seed), ph = Y.ph, feet: V3[] = [];
  /** The bank that is left where they have dug: cut on its side to +x, running out into the ground behind and at both ends. */
  const bank = (x0: number, z0: number, z1: number, H: number, back: number, old: boolean) => {
    const L = z1 - z0, far = old ? 0.16 : 0.05, tall = (z: number) => H * smooth(0, far * L, z - z0) * smooth(0, far * 1.4 * L, z1 - z) * (0.93 + 0.07 * Math.sin(z * 1.1 + ph)), /* (cut straight, one bay taken farther in than the rest) */ edge = (z: number) => x0 + (old ? 0.25 : 0.62) * (smooth(-0.06, 0.06, z - z0 - 0.58 * L) - 0.5) + (old ? 0.12 * Math.sin(z * 3.1) : 0.02 * Math.sin(z * 5)), wide = [1.4, 0.42, 0.17][D], n = Math.round(L / wide);
    const top = (z: number, v: number): V3 => [edge(z) - back * v, tall(z) * (1 - smooth(0, 1, v)) + 0.05 * Math.sin(z * 2.1 + v * 7) * (1 - v) - 0.08 * v, z];
    sheet(Y.m, steps(z0, z1, [5, 14, 30][D]), steps(0, 1, [3, 6, 12][D]), top, () => UP, (p, z, v) => mix(tone(mix(ramp(HEATH, 0.45 + 0.3 * Math.sin(p[0] * 1.9 + p[2] * 1.3 + ph)), BLOOM[1], 0.5 * smooth(0.2, 0.8, Math.sin(p[0] * 1.1 + ph) * Math.sin(p[2] * 0.9))), mottle(p, 0.5, ph)), PEAT[1], 0.5 * smooth(0.12, 0, v)));
    heath(Y, [0, 90, 620][D], (i) => { const z = lerp(z0 + 0.3, z1 - 0.3, h1(i * 1.7 + ph)), v = h1(i * 2.9) ** 0.8; return [top(z, v), norm([-0.1, 1, 0]), [-1, -0.2, 0]]; });
    // cut in two lifts, a step between them; each stroke of the spade its own flat place, the lower the blacker
    const lift = (x: (z: number) => number, a: (z: number) => number, b: (z: number) => number, wet: number) => { sheet(Y.m, steps(z0, z1, n), [0, 1], (z, v) => [x(z) - 0.03, lerp(a(z), b(z) - 0.02, v), z], () => [1, 0.1, 0], () => PEAT[0]); for (let i = 0; i < n; i++) { const [za, zb] = [lerp(z0, z1, i / n), lerp(z0, z1, (i + 1) / n)], t = 0.55 * (h1(i * 3.3 + wet) - 0.5), stroke = 0.88 + 0.22 * h1(i * 4.9 + wet * 3), rows = [1, 2, 4][D], o = (old ? 0.12 : 0.035) * h1(i * 5.7 + wet); for (let j = 0; j < rows; j++) { const p = (z: number, q: number): V3 => [x(z) + o + 0.05 * (1 - q), lerp(a(z), b(z), q) , z], w = (j + 0.5) / rows; quad(Y.m, [p(za, j / rows), p(zb, j / rows), p(zb, (j + 1) / rows), p(za, (j + 1) / rows)], norm([1, 0.12, t]), [0, 0, 1, 1].map((e) => tone(mix(ramp(PEAT, clamp(0.5 + 0.35 * w ** 3 - 0.4 * wet + 0.12 * h1(i * 7 + j))), HEATH[0], old ? 0.35 * h1(i * 2 + j * 3) : 0), stroke * (0.88 + 0.2 * e)))); } } };
    const low = (z: number) => tall(z) * 0.46, step = (z: number) => 0.42 * smooth(0, 0.3, tall(z));
    lift(edge, low, (z) => tall(z) + 0.05 * Math.sin(z * 2.1), 0);
    sheet(Y.m, steps(z0, z1, n), [0, 1], (z, v) => [edge(z) - 0.02 + v * (step(z) + 0.1), low(z) - 0.02 * v, z], () => UP, (p) => tone(PEAT[2], 0.85 * mottle(p, 0.3, ph)));
    lift((z) => edge(z) + step(z), () => -0.3, low, 1);
    // the floor they dug down to, dark and trodden
    sheet(Y.m, steps(z0 + 0.4, z1 - 0.4, [4, 10, 22][D]), steps(0, 1, [2, 4, 8][D]), (z, v) => { const r = Math.sin(clamp((z - z0 - 0.4) / (L - 0.8)) * Math.PI) ** 0.5 * (2.3 + 0.35 * Math.sin(z * 2.3 + ph) + 0.2 * Math.sin(z * 5.1)); return [edge(z) + step(z) - 0.05 + v * r, 0.05 * (1 - v ** 3) + 0.015 * Math.sin(z * 7 + v * 9) - 0.05 * v ** 6, z]; }, () => UP, (p, _z, v) => tone(mix(ramp(PEAT, 0.35 + 0.35 * Math.sin(p[2] * 4 + p[0] * 5)), HEATH[0], (old ? 0.75 : 0.45) * smooth(0.6, 1, v)), mottle(p, 0.35, ph)));
    for (let i = 0; i < 9; i++) { const z = lerp(z0 + 0.5, z1 - 0.5, (i + h1(i)) / 9); feet.push([edge(z) + 0.4 + 2.2 * (0.9 + 0.2 * h1(i * 3)), 0, z]); }
    return { edge, tall, top };
  };
  if (habit === 0) {
    const b = bank(-0.6, -3.9, 3.7, 1.05, 3.4, false);
    for (let i = 0; i < 11; i++) { const z = -2.5 + 0.48 * i, v = 0.17 + 0.09 * h1(i * 3); if (D) { const p = b.top(z, v); sod(Y, add(p, [-0.05, 0.05, -0.17]), add(p, [0.08, 0.05, 0.15]), i, 1.1); if (i % 2) sod(Y, add(p, [0.05, 0.16, -0.1]), add(p, [-0.05, 0.16, 0.2]), i + 20, 1.1); } }
    for (let i = 0; i < 7; i++) footing(Y, [1.75 + 0.75 * (i % 2) + 0.2 * h1(i), 0.02, -2.6 + 0.78 * i], i * 3.1);
    spade(Y, [-0.35, 0.52, -1.3], [0.28, 1, 0.12]), barrow(Y, [1.1, 0.04, 1.1], 1.15, 1);
  } else if (habit === 1) {
    rick(Y, [-0.4, 0, -0.5], 4.4, 1.5, 1.55, Math.PI / 2 - 0.05), rick(Y, [-2.3, 0, 2.1], 2.6, 1.3, 1.0, Math.PI / 2 + 0.35);
    barrow(Y, [1.5, 0, 1.6], 2.6, 0); for (let i = 0; i < [3, 8, 16][D]; i++) { const a = h1(i * 2.1) * 6, r = 0.3 + 0.7 * h1(i * 3.7); sod(Y, [1.2 + Math.cos(a) * r, 0.05, -1.2 + Math.sin(a) * r], [1.2 + Math.cos(a) * r + 0.22 * Math.cos(a * 5), 0.06 + 0.06 * h1(i), -1.2 + Math.sin(a) * r + 0.22 * Math.sin(a * 5)], i * 1.3); }
    for (let i = 0; i < 8; i++) feet.push([0.45 + 0.2 * h1(i), 0, -2.6 + 0.6 * i]);
  } else if (habit === 2) {
    // long left: slumped, grown over at its edge, a few that were never fetched
    bank(-0.4, -4.4, 4.4, 0.85, 3, true); for (const [x, z, i] of [[1.5, -1.6, 1], [2.05, -0.5, 4], [1.6, 1.9, 7]]) footing(Y, [x, 0, z], i); rick(Y, [2.3, 0, 3.4], 1.7, 1, 0.55, 1.2);
    if (D) stick(Y, [0.9, -0.2, 0.4], [1.05, 0.95, 0.55], 0.03, 0.022, WOOD[1]);
  } else {
    // set up to dry, row behind row
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const k = h1(i * 3.7 + j * 9.1 + ph); if (k < 0.08) continue; footing(Y, [-2.1 + 1.25 * j + 0.28 * (k - 0.5) + 0.12 * i, 0, -2.9 + 1.08 * i + 0.4 * (h1(i + j * 5) - 0.5) + 0.3 * (j % 2)], i * 2.1 + j * 13); }
    barrow(Y, [2.5, 0, 0.9], 4.2, 1);
    for (let i = 0; i < 12; i++) feet.push([-2.6 + 4.6 * h1(i * 3), 0, -3.1 + 6 * h1(i * 7)]);
  }
  tufts(Y, feet, 0.3);
  return built(Y);
};

// ------------------------------------------------------------ the hut

/** Half as deep, half as long, how square its corners, its wall, its ridge, where its smoke comes out along it (m). */
const HUTS: [number, number, number, number, number, number][] = [[1.95, 3, 4, 1.3, 2.75, 0.7], [1.95, 1.95, 2, 1.25, 2.9, 0], [2.1, 2.7, 3, 1.35, 2.7, -0.4], [1.9, 2.9, 4, 1.25, 0, 0]];
/** Where the smoke of a `moorhut` comes out, in its own frame; the one that stands empty (seed 3) has none. */
export const moorFlue = (seed: number, _P: Params = {}): V3 | undefined => { const [, , , , top, z] = HUTS[four(seed)]; return top ? [0, top + 0.3, z] : undefined; };
const moorhut: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, habit = four(seed), [A, B, E, H, top, vent] = HUTS[habit], R = rng(Math.floor(seed) * 77 + 5), blocks: Block[] = [], feet: V3[] = [],
    ring = (a: number, k = 0): V3 => { const [c, s] = [Math.cos(a), Math.sin(a)], r = (Math.abs(c / (A + k)) ** E + Math.abs(s / (B + k)) ** E) ** (-1 / E); return [c * r, 0, s * r]; };
  // the wall, from one side of the door round to the other
  const half = 0.42 / A, N = 240, pts = Array.from({ length: N + 1 }, (_, i) => ring(lerp(half, TAU - half, i / N), -0.36)), run = [0]; for (let i = 0; i < N; i++) run.push(run[i] + Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][2] - pts[i][2]));
  const long = run[N], at = (s: number): V3 => { const q = clamp(s) * long; let i = 0; while (i < N - 1 && run[i + 1] < q) i++; return mix(pts[i], pts[i + 1], clamp((q - run[i]) / (run[i + 1] - run[i]))); };
  const high = (s: number) => (habit === 3 ? H * (0.95 + 0.35 * Math.sin(s * 5 + 1.2) - 0.75 * smooth(0.1, 0, Math.abs(s - 0.64)) - 0.4 * smooth(0.06, 0, Math.abs(s - 0.27))) : habit === 2 ? H * smooth(0.5, 0.22, Math.abs(s - 0.5) < 0.22 ? 0.5 : 0) + 0.01 : H);
  if (habit !== 2) drystone(R, Y, blocks, at, long, high, 0.74, { size: 1.25, feet, from: -0.2 });
  else for (const [a, b] of [[0, 0.36], [0.64, 1]]) drystone(R, Y, blocks, (s) => at(lerp(a, b, s)), long * 0.36, () => H, 0.74, { size: 1.25, feet, from: -0.2 });
  if (habit !== 3) sheet(Y.m, steps(half * 0.9, TAU - half * 0.9, [10, 20, 36][D]), [0, 1], (a, v) => add(ring(a, -0.42), [0, v * H, 0]), (a) => norm([Math.cos(a), 0, Math.sin(a)]), () => hex("#24221f"), { open: () => 0.3 });
  const x = ring(0)[0];
  // the door: two stones on end, one across, a few boards that stand ajar
  for (const s of [-1, 1]) blocks.push(block(R, [x - 0.32, 0.5, s * 0.56], [0.36, 0.66, 0.17], frame(0.05 * s, 0.04, s), { skew: 0.07, corners: D ? 2 : 0, worn: 0.12 }));
  if (habit !== 3) {
    blocks.push(block(R, [x - 0.3, H - 0.02, 0], [0.42, 0.14, 0.86], frame(0.03, 0.03, 2), { skew: 0.07, corners: D ? 2 : 0, worn: 0.14 }));
    dark(Y, [[x - 0.55, 0, -0.45], [x - 0.55, 0, 0.45], [x - 0.55, H - 0.1, 0.45], [x - 0.55, H - 0.1, -0.45]], [1, 0, 0], seed);
    if (D) for (let i = 0; i < 4; i++) { const q = 0.1 + 0.19 * i, c: V3 = [x - 0.42 + q * Math.sin(0.5), 0.03, 0.42 - q * Math.cos(0.5)]; timber(Y, c, add(c, [0, H - 0.2 - 0.04 * h1(i * 3), 0]), 0.185, 0.035, tone(ramp(WOOD, 0.2 + 0.5 * h1(i * 5)), 0.95), [Math.cos(0.5), 0, Math.sin(0.5)]); }
    // the roof: turf and heather on poles, drawn down over the wall; behind it may run out into the hill (2)
    const deep = (a: number) => (habit === 2 ? smooth(-0.05, -0.75, Math.cos(a)) : 0), eave = (a: number): V3 => { const p = ring(a, 0.3 + 1.7 * deep(a)); return [p[0], lerp(H - 0.06, -0.12, deep(a)) + 0.05 * Math.sin(a * 5 + Y.ph), p[2]]; }, far = Math.max(0, B - A * 0.8),
      roof = (a: number, v: number): V3 => { const e = eave(a), r: V3 = [0, top - 0.1 * Math.abs(e[2]) / B, clamp(e[2], -far, far)], q = clamp(v); return [lerp(e[0], r[0], q), lerp(e[1], r[1], 1 - (1 - q) ** (habit === 1 ? 1.9 : 1.45)) + 0.05 * Math.sin(a * 7 + q * 5 + Y.ph) * q * (1 - q) * 4, lerp(e[2], r[2], q)]; },
      out = (a: number, v: number): V3 => { const e = 0.01, p = roof(a, v), du = add(roof(a + e, v), mul(p, -1)), dv = add(roof(a, Math.max(0, v - e)), mul(roof(a, Math.min(1, v + e)), -1)), n = norm(cross(dv, du)); return n[1] < 0 ? mul(n, -1) : n; };
    sheet(Y.m, steps(0, TAU, [12, 26, 48][D]), steps(0, 1, [3, 7, 13][D]), roof, (a, v) => (v > 0.97 ? UP : out(a, v)), (p, a, v) => tone(mix(mix(ramp(HEATH, 0.42 + 0.3 * Math.sin(p[0] * 2.1 + p[2] * 1.7 + Y.ph)), BLOOM[0], 0.45 * smooth(0.25, 0.7, Math.sin(a * 3 + Y.ph) * Math.sin(v * 5 + a))), hex("#4c4a30"), 0.4 * smooth(0.25, 0, v)), 0.95 * mottle(p, 0.6, Y.ph)));
    // its edge, as thick as a turf, and what is dark beneath
    const lip = steps(0, TAU, [12, 26, 48][D]); sheet(Y.m, lip, [0, 0.5, 1], (a, v) => { const e = roof(a, 0), k = smooth(0.04, 0.3, deep(a)); return [e[0], e[1] - v * lerp(0.2 * (0.8 + 0.4 * h1(Math.round(a * 9))), e[1] + 0.15, k), e[2]]; }, (a) => norm([Math.cos(a), 0, Math.sin(a)]), (p, a) => tone(mix(PEAT[2], HEATH[0], 0.8 * smooth(0.04, 0.3, deep(a))), mottle(p, 0.3, 1))), sheet(Y.m, lip, [0, 1], (a, v) => add(mix(roof(a, 0), add(ring(a, -0.4), [0, roof(a, 0)[1], 0]), v), [0, -0.15, 0]), () => [0, -1, 0], () => PEAT[0], { open: () => 0.3, skip: (a) => deep(a) > 0.25 });
    heath(Y, [0, 230, 1500][D], (i) => { const a = h1(i * 1.7 + Y.ph) * TAU, v = 1 - Math.sqrt(1 - 0.96 * h1(i * 2.9)), n = out(a, v); return [roof(a, v), n, norm(along([Math.cos(a), 0, Math.sin(a)], UP, -0.6))]; }, 0.95);
    if (D) for (let i = 0; i < [0, 40, 190][D]; i++) { const a = ((i + h1(i)) / [1, 40, 190][D]) * TAU, p = roof(a, 0); if (deep(a) > 0.6) continue; dab(Y.m, along(p, UP, 0.03), add(p, [0.07 * Math.cos(a), -0.14 - 0.2 * h1(i * 3) ** 2, 0.07 * Math.sin(a)]), [-Math.sin(a), 0, Math.cos(a)], [0, 0.2, 0.09][D], norm([Math.cos(a), 0.3, Math.sin(a)]), ramp(HEATH, 0.3), ramp(HEATH, 0.2 + 0.7 * h1(i * 5))); }
    // ropes over it, a stone at each end against the wind
    for (const z of habit === 1 ? [-0.9, 0.05, 1] : habit === 0 ? [-1.9, -0.75, 1.55, 2.3] : [-1.5, 0.75, 1.7]) { const side = Math.asin(clamp(z / (B + 0.3), -0.95, 0.95)), over = (t: number): V3 => { const a = t < 0.5 ? side : Math.PI - side, v = 1 - Math.abs(2 * t - 1); return along(roof(a, v), out(a, Math.min(v, 0.95)), 0.05); }, k = [4, 10, 20][D]; for (let i = 0; i < k; i++) { const m = [over(i / k), over((i + 1) / k)]; stick(Y, m[0], m[1], [0.035, 0.022, 0.017][D], [0.035, 0.022, 0.017][D], ROPE, { sides: 3 }); }
      for (const t of [0, 1]) { const p = over(t), low = add(p, [Math.sign(p[0]) * 0.06, -0.42, 0]); if (habit === 2 && t) continue; stick(Y, p, low, 0.02, 0.02, ROPE, { sides: 3 }), blocks.push(block(R, add(low, [0.02 * Math.sign(p[0]), -0.1, 0]), [0.1, 0.13, 0.15], frame(R() * 3, 0.2, R() * 6), { skew: 0.14, corners: 2, worn: 0.3 })); } }
    // the hole for the smoke, a hoop of wicker about it, black within
    const [fx, , fz] = moorFlue(seed)!, fy = roof(Math.atan2(fz || 0.001, 0.02), 1)[1] - 0.12; turned(Y, [fx, fy, fz], [[0.42, 0], [0.33, 0.17], [0.3, 0.27], [0.21, 0.25], [0.19, 0.08]], [6, 10, 16][D], (p, t) => tone(mix(mix(HEATH[0], hex("#4d3f33"), smooth(0.1, 0.4, t)), hex("#211c1a"), smooth(0.5, 0.85, t)), 0.85 + 0.25 * h1(Math.round(p[1] * 30) + Math.round(Math.atan2(p[2] - fz, p[0]) * 5)))), turned(Y, [fx, fy + 0.13, fz], [[0.21, 0], [0.01, 0.01]], [6, 10, 16][D], () => hex("#171412")); if (D) for (let i = 0; i < [0, 7, 14][D]; i++) { const a = (i / [1, 7, 14][D]) * TAU + 0.3 * h1(i), o = azel(a, 0); stick(Y, [fx + o[0] * 0.38, fy + 0.04, fz + o[2] * 0.38], [fx + o[0] * 0.27, fy + 0.3 + 0.08 * h1(i * 3), fz + o[2] * 0.27], 0.02, 0.014, tone(WOOD[0], 0.7 + 0.5 * h1(i * 7)), { sides: 4 }); }
  } else {
    // the roof is long gone; two of its poles are left, grass has moved in
    if (D) stick(Y, [-1.5, 1.2, -1.2], [0.9, 0.05, 0.6], 0.07, 0.05, WOOD[0]), stick(Y, [-0.9, 0.08, 1.9], [1.35, 1.05, 1.2], 0.06, 0.05, WOOD[1]);
    for (let i = 0; i < 5; i++) blocks.push(block(R, [-0.9 + 1.7 * R(), 0.1, 0.4 + 1.6 * R()], [0.24, 0.13, 0.19], frame(R() * 3, 0.3, R() * 6), { skew: 0.14, corners: D ? 2 : 0, worn: 0.16 })); for (let i = 0; i < 6; i++) blocks.push(block(R, [x + 0.3 + 0.7 * R(), 0.08, 1 + 1.6 * R()], [0.25, 0.13, 0.18], frame(R() * 3, 0.3, R() * 6), { skew: 0.14, corners: D ? 2 : 0, worn: 0.16 }));
    for (let i = 0; i < 14; i++) feet.push([-1.1 + 2.1 * R(), 0, -1.9 + 3.8 * R()]);
  }
  if (habit === 0) rick(Y, [x + 0.42, 0, 2.05], 1.7, 0.6, 0.85, Math.PI / 2), creel(Y, [x + 0.35, 0, -0.95], 0.22, 0.32, 3, SOD[1]);
  if (habit === 1) rick(Y, [0.4, 0, 2.75], 1.9, 0.8, 0.95, 0.15), blocks.push(block(R, [x + 0.35, 0.16, -1.15], [0.24, 0.26, 0.55], frame(-0.35, 0.03, 1), { skew: 0.08, corners: D ? 3 : 0, worn: 0.16 }));
  if (habit === 2) spade(Y, [x + 0.12, 0.1, -1.35], [-0.2, 1, 0.05]), creel(Y, [x + 0.4, 0, 1.2], 0.24, 0.34, 5, SOD[1]);
  stones(Y, blocks, 1.5); tufts(Y, feet, 0.26);
  return built(Y);
};

// ------------------------------------------------------------ the carved stone

const GREY = colours("#4b4b53", "#676770", "#8a8988"), MOSS = hex("#5d6a35");
const SKY: V3 = norm([0, 0.92, 0.4]);
/** Lines cut into the flat front of a stone: each a row of places (z, y) on it. The one side of a groove lies in shade, the other catches the light. */
function carved(Y: Yard, b: Block, lines: [number, number][][], w: number, tint: V3) {
  if (!Y.detail) return;
  const [n, d] = b.planes[1], on = (z: number, y: number): V3 => [(d - n[1] * y - n[2] * z) / n[0] + 0.007, y, z], k = Y.detail === 2 ? w : w * 1.5, inside = (p: V3) => b.planes.every(([m, e], i) => i === 1 || dot(m, p) < e - k * 1.2) && p[1] > 0.04;
  for (const L of lines) for (let i = 0; i + 1 < L.length; i++) {
    const [p, q] = [on(...L[i]), on(...L[i + 1])]; if (!inside(p) || !inside(q)) continue;
    const u = norm(add(q, mul(p, -1))), s = norm(cross(n, u)), e = k * (0.88 + 0.2 * Math.sin(i * 0.9 + L[0][1] * 40)), lit = (side: number) => tone(tint, 0.86 * lerp(0.42, 1.3, 0.5 + 0.5 * side * dot(s, SKY)));
    quad(Y.m, [p, q, along(q, s, e * 0.56), along(p, s, e * 0.56)], norm(along(n, s, -0.7)), lit(-1), 0.7), quad(Y.m, [along(p, s, -e * 0.56), along(q, s, -e * 0.56), q, p], norm(along(n, s, 0.7)), lit(1), 0.7);
  }
}
const waystone: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, habit = four(seed), R = rng(Math.floor(seed) * 59 + 11), blocks: Block[] = [], cut: [Block, [number, number][][], number][] = [], feet: V3[] = [], m = D === 2 ? 1 : 0.5,
    path = (n: number, f: (t: number) => [number, number]) => Array.from({ length: Math.round(n * m) + 1 }, (_, i) => f(i / Math.round(n * m))),
    slab = (c: V3, half: V3, yaw: number, dip: number, way: number, cuts: [number, number, number][] = []) => { const f = frame(yaw, dip, way), b = block(R, c, half, f, { skew: 0.08, corners: 3, bite: 0.9, worn: 0.24, tint: R() }); for (const [cz, cy, d] of cuts) { const n = norm(add(mul(f[2], cz), mul(f[1], cy))); b.planes.push([n, dot(n, c) + d]); } blocks.push(b); return b; };
  if (habit === 0) {
    // one line that winds outward and goes on to the ground; from it, on either side, the ways that leave it
    const b = slab([0, 0.75, 0], [0.18, 1.3, 0.55], 0.06, 0.06, 2.9, [[0.75, 1, 1.02], [-1, 0.5, 0.83], [-1, -0.2, 0.52], [0.25, 1, 1.13]]), y0 = 1.24, r = 0.29, z1 = 0.02;
    cut.push([b, [path(110, (t) => { const a = 3.25 * TAU * (1 - t), q = r * (0.08 + 0.92 * t); return [z1 + Math.cos(a) * q, y0 + Math.sin(a) * q * 1.04]; }), path(30, (t) => [z1 + r * 0.99 * (1 - 0.72 * smooth(0, 1, t)) + 0.03 * Math.sin(t * 8), y0 - 1.18 * t]), path(16, (t) => [z1 + 0.13 - 0.5 * t, 0.62 - 0.12 * t + 0.03 * Math.sin(t * 5)]), path(12, (t) => [z1 + 0.09 + 0.36 * t, 0.36 - 0.16 * t])], 0.038]);
  } else if (habit === 1) {
    // a low broad one, its face to the sky: hollows with rings about them, a runnel from each
    const b = slab([0, 0.3, 0], [0.42, 0.62, 1.05], 0.05, 0.62, Math.PI, [[1, 0.7, 1.0], [-1, 0.45, 0.98]]), ring = (z: number, y: number, r: number, a = 0.35): [number, number][] => path(26, (t) => { const q = -Math.PI / 2 + a + t * (TAU - 2 * a); return [z + Math.cos(q) * r, y + Math.sin(q) * r * 0.82]; });
    cut.push([b, [...[0.05, 0.12, 0.19, 0.26, 0.33].map((r) => ring(-0.4, 0.46, r, 0.045 / r + 0.06)), path(8, (t) => [-0.4 + 0.06 * t, 0.46 - 0.42 * t]), ...[0.04, 0.105].map((r) => ring(0.36, 0.3, r, 0.045 / r + 0.06)), path(8, (t) => [0.36 - 0.05 * t, 0.3 - 0.3 * t]), ...[[0.14, 0.66], [0.27, 0.74], [0.42, 0.62], [0.66, 0.56], [0.72, 0.2]].map(([z, y]) => ring(z, y, 0.026 + 0.012 * h1(z * 9), 0))], 0.034]);
  } else if (habit === 2) {
    // tall and narrow: a line up its middle, short strokes across it, counted out in groups
    const b = slab([0, 0.95, 0], [0.16, 1.45, 0.3], -0.05, 0.07, 4.2, [[1, 1, 1.12], [-0.7, 1, 1.24]]), L: [number, number][][] = [path(30, (t) => [0.012 * Math.sin(t * 5), 0.42 + 1.62 * t])]; let y = 0.5;
    for (const [n, side] of [[3, 1], [1, 0], [5, -1], [2, 1], [4, 0], [1, -1], [3, 0]]) { for (let i = 0; i < n; i++, y += 0.062) L.push(path(4, (t) => (side ? [side * 0.17 * t, y + 0.02 * t] : [lerp(-0.15, 0.15, t), y - 0.03 + 0.05 * t]))); y += 0.075; }
    cut.push([b, L, 0.03]);
  } else {
    // broken across: what stands and what fell bear the two halves of the same pattern
    const zig = (y: number, z0: number, z1: number, k: number, h = 0.13) => path(k * 4, (t) => [lerp(z0, z1, t), y + h * (1 - 2 * Math.abs(((t * k) % 1) - 0.5))]), b = slab([0, 0.35, 0], [0.18, 0.85, 0.5], 0.08, 0.09, 3.3, [[0.45, 1, 0.55], [-1, 1, 0.62]]);
    cut.push([b, [0.22, 0.36, 0.5, 0.64, 0.78].map((y) => zig(y, -0.44, 0.44, 4)), 0.034]);
    slab([0.62, 0.1, 0.82], [0.46, 0.13, 0.34], 0.75, 0.14, 0.6, [[-0.7, 0, 0.27], [0.5, 0, 0.3]]);
    slab([0.5, 0.08, -0.72], [0.2, 0.13, 0.16], 1.1, 0.2, 2);
  }
  const own = weathered(Y.ph, 0.5, GREY), at = (p: V3, n: V3, shut: boolean, k: number, b?: Block) => mix(own(p, n, shut, k, b), tone(MOSS, 0.85 + 0.3 * h1(k)), 0.7 * smooth(0.3, 0.02, p[1] + 0.1 * Math.sin(p[2] * 5 + Y.ph) - 0.1 * n[2]));
  drawn(Y.m, blocks, D, 0.9, Y.ph, { cuts: [[[0.1, 0.25, 1], 0.36, 1], [[0, 1, 0.1], 0.5, 2], [[1, 0, 0], 0.4, 3]], turn: 0.03, round: D > 0 || habit === 1, at });
  for (const [b, L, w] of cut) carved(Y, b, L, w, tone(ramp(GREY, 0.5 + 0.5 * (b.tint - 0.5)), 1));
  if (D) for (let i = 0; i < [0, 4, 9][D]; i++) { const a = i * 2.4 + Y.ph, r = (habit === 1 ? 0.95 : 0.55) + 0.25 * h1(i * 3), c: V3 = [Math.cos(a) * r * 0.8, 0.02, Math.sin(a) * r], q = 0.06 + 0.08 * h1(i * 5); drawn(Y.m, [block(R, c, [q, q * 0.6, q * 1.2], frame(a, 0.2, a), { skew: 0.15, corners: 1, worn: 0.3 })], Math.min(D, 1), 0.3, Y.ph, { cuts: [], turn: 0.03, at }); }
  for (let i = 0; i < 9; i++) feet.push([0.5 * Math.cos(i * 0.7) * (habit === 1 ? 1.2 : 0.7), 0, Math.sin(i * 0.7) * (habit === 1 ? 1.15 : habit === 2 ? 0.42 : 0.68)]);
  tufts(Y, feet, 0.24);
  return built(Y);
};

export const PEAT_BUDGET: Record<string, number[]> = { peatcut: [900, 4500, 14000], moorhut: [1000, 4200, 22500], waystone: [120, 900, 3500] };
export const PEATLAND: Record<string, Model> = { peatcut, moorhut, waystone };
