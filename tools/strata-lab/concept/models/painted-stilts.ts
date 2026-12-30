// Where people live over the water of the flooded forest: a hut on posts with its landing and nets (`stilthut`), the great net on its arm (`levernet`),
// stakes with wicker between them that lead the fish (`fishtrap`), a small shrine the water has risen to (`drownedshrine`), a light on a pole
// (`polelantern`). y 0 is the water; what stands in it goes 2.5 m under.
import { UP, add, along, clamp, hex, lerp, mix, norm, rng, smooth, tone, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import { creel, stones } from "./painted-fjord";
import { breaks, built, quad, sheet, stick, timber, turned, yard, type Yard } from "./painted-homes";
import { colours, dab, h1, mottle } from "./painted-kit";
import { block, frame, type Block } from "./painted-rocks";
import type { Model } from "./types";

const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
const WOOD = colours("#584a3c", "#7a6955", "#9a8a70"),
  CANE = colours("#7d6c48", "#9c8a5e", "#b8a87c"),
  THATCH = colours("#6a5c42", "#8d7b56", "#ab9a70"),
  WET = hex("#2f3029"),
  CORD = hex("#b3aa92"),
  LEAF = colours("#46552c", "#657338", "#8a8f4c"),
  UNDER = -2.5,
  four = (seed: number) => ((Math.floor(seed) % 4) + 4) % 4;

/** A post out of the water: dark and green as far as it has been wet. */
function post(Y: Yard, x: number, z: number, top: number, r: number, c: V3, o: { lean?: [number, number]; from?: number; cut?: V3 } = {}) {
  const [a, b] = o.lean ?? [0, 0], at = (y: number): V3 => [x + a * y, y, z + b * y], line = 0.32 + 0.12 * h1(x * 3 + z * 5);
  if (Y.detail) stick(Y, at(o.from ?? UNDER), at(line), r * 1.1, r * 1.04, mix(c, WET, 0.72)), stick(Y, at(line), at(top), r * 1.02, r * 0.88, c, { cut: o.cut });
  else stick(Y, at(o.from ?? UNDER), at(top), r * 1.15, r, mix(c, WET, 0.15));
}
/** A net over `at(u, v)`: `nu` by `nv` meshes, set on their points; the wind may take it. */
function net(Y: Yard, at: (u: number, v: number) => V3, out: V3, nu: number, nv: number, c: V3, wind = 0, thick = 1) {
  const w = thick * [0.05, 0.028, 0.014][Y.detail], k = [0.35, 0.62, 1][Y.detail], [n, m] = [Math.max(3, Math.round(nu * k)), Math.max(2, Math.round(nv * k))];
  for (const s of [-1, 1]) for (let i = -m; i <= n + m; i++) for (let j = 0; j < m; j++) {
    const [u0, u1] = [(i + s * j) / n, (i + s * (j + 1)) / n]; if (Math.min(u0, u1) < -1e-6 || Math.max(u0, u1) > 1 + 1e-6) continue;
    const [a, b] = [at(u0, j / m), at(u1, (j + 1) / m)], d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), q: V3 = norm(along([d[1] * out[2] - d[2] * out[1], d[2] * out[0] - d[0] * out[2], d[0] * out[1] - d[1] * out[0]], out, 0.75)), col = tone(c, 0.85 + 0.3 * h1(i * 3.1 + j)),
      V = (p: V3, e: number, v: number) => Y.leaf.v(along(p, q, e * w), col, out, wind * v, 0.95);
    Y.leaf.quad(V(a, -0.5, j / m), V(b, -0.5, (j + 1) / m), V(b, 0.5, (j + 1) / m), V(a, 0.5, j / m));
  }
}
/** Cord along a line of points, each stretch hanging a little. */
const cord = (Y: Yard, ps: V3[], r = 0.012, sag = 0) => { for (let i = 0; i + 1 < ps.length; i++) { const n = sag ? [1, 3, 5][Y.detail] : 1, q = (t: number) => add(mix(ps[i], ps[i + 1], t), [0, -sag * 4 * t * (1 - t), 0]); for (let j = 0; j < n; j++) stick(Y, q(j / n), q((j + 1) / n), [r * 1.8, r * 1.2, r][Y.detail], [r * 1.8, r * 1.2, r][Y.detail], CORD, { sides: 3 }); } };
/** Planks laid side by side from x0 to x1, running along z from z0 to z1, at height y. */
const deck = (Y: Yard, x0: number, x1: number, z0: number, z1: number, y: number, cs = WOOD) => { const n = Math.max(1, Math.round((x1 - x0) / [1.2, 0.36, 0.2][Y.detail])); for (let i = 0; i < n; i++) { const x = lerp(x0, x1, (i + 0.5) / n), e = Y.detail ? 0.09 : 0; timber(Y, [x, y - 0.02 + 0.012 * h1(i * 3), z0 - e * h1(i * 5)], [x, y - 0.02 + 0.012 * h1(i * 7), z1 + e * h1(i * 9)], ((x1 - x0) / n) * (Y.detail === 2 ? 0.92 : 1), 0.045, tone(ramp(cs, 0.15 + 0.7 * h1(i * 4.3 + x0)), 0.96)); } };

/** A roof of straw over a house `L` along its ridge and `W` across, eaves at `y0`, ridge at `y1`; the ridge runs out farther than the eaves. `z` 1: the ridge lies along z. */
function straw(Y: Yard, c: V3, L: number, W: number, y0: number, y1: number, z: number, o: { over?: number; torn?: (u: number, v: number, k?: number) => boolean; cs?: V3[] } = {}) {
  const cs = o.cs ?? THATCH, over = o.over ?? 0.55, U = (l: number, y: number, w: number): V3 => (z ? [c[0] + w, y, c[2] + l] : [c[0] + l, y, c[2] + w]), dir = (l: number, y: number, w: number): V3 => norm(z ? [w, y, l] : [l, y, w]), rows = [3, 5, 8][Y.detail], slope = (y1 - y0) / (W / 2 + over);
  for (const s of [-1, 1]) {
    const at = (u: number, v: number): V3 => U((2 * u - 1) * (L / 2 + lerp(0.75, 0.32, v)), y1 - (y1 - y0) * (v + 0.1 * Math.sin(v * Math.PI)) - 0.13 * Math.sin(u * Math.PI) * (1 - v) + 0.02 * Math.sin(u * 19 + v * 5 + Y.ph), s * (W / 2 + over) * v),
      n = dir(0, 1, s * slope), straws = (p: V3, v: number, k: number) => tone(ramp(cs, 0.42 + 0.22 * Math.sin(p[0] * 2.3 + p[2] * 1.9 + Y.ph) + 0.16 * (h1(k) - 0.5)), (0.8 + 0.26 * ((v * rows) % 1)) * mottle(p, 0.9, Y.ph));
    sheet(Y.m, steps(0, 1, [3, 7, 16][Y.detail]), steps(0, 1, rows * (Y.detail ? 2 : 1)), at, () => n, (p, _u, v) => straws(p, clamp(v - 0.01), 1), { skip: o.torn, open: () => 0.95 });
    // its thickness at the eaves and its under side
    quad(Y.m, [at(0, 1), at(1, 1), add(at(1, 1), [0, -0.16, 0]), add(at(0, 1), [0, -0.16, 0])], dir(0, -0.2, s), [cs[1], cs[1], tone(cs[0], 0.8), tone(cs[0], 0.8)]);
    sheet(Y.m, steps(0, 1, [1, 3, 5][Y.detail]), steps(0, 1, [2, 3, 5][Y.detail]), (u, v) => add(at(u, v), [0, -0.15, 0]), () => dir(0, -1, -s * slope), () => tone(cs[0], 0.55), { open: () => 0.3, skip: o.torn });
    for (const u of [0, 1]) for (let j = 0; j < 2; j++) quad(Y.m, [at(u, j / 2), at(u, (j + 1) / 2), add(at(u, (j + 1) / 2), [0, -0.15, 0]), add(at(u, j / 2), [0, -0.15, 0])], dir(2 * u - 1, 0, 0), tone(cs[1], 0.8));
    // bundles, each row over the next, ragged where they end
    const per = Math.round((L + 1) / [9, 0.3, 0.1][Y.detail]);
    if (Y.detail) for (let j = 0; j < rows; j++) for (let i = 0; i < per; i++) {
      const u = (i + h1(i * 3.7 + j * 5)) / per, v0 = Math.max(0, (j + 0.1) / rows - 0.03), v1 = (j + 1) / rows + (j + 1 < rows ? 0.05 : 0.07) * h1(i * 5.1 + j * 3); if (o.torn?.(u, lerp(v0, v1, 0.75), h1(i * 9.1 + j))) continue;
      const p = along(at(u, v0), n, 0.015), q = along(at(clamp(u + 0.02 * (h1(i * 7.7 + j) - 0.5), 0, 1), v1), n, 0.05 + 0.03 * h1(i * 2.1));
      dab(Y.m, p, q, dir(1, 0, 0), [0, 0.42, 0.17][Y.detail], n, tone(straws(p, 0.2, i * 1.3 + j), 0.96), tone(straws(p, 0.8, i * 1.3 + j), 1.08));
    }
  }
  // straw hanging ragged from the eaves; what carries the roof, seen where it is torn
  if (Y.detail) for (const s of [-1, 1]) for (let i = 0, k = Math.round((L + 1) / [1, 0.3, 0.085][Y.detail]); i < k; i++) { const u = (i + h1(i * 2.9 + s)) / k, l = 0.06 + 0.17 * h1(i * 6.1 + s) ** 2, p = U((2 * u - 1) * (L / 2 + 0.32), y0 + 0.01 - 0.05 * h1(i * 4.7), s * (W / 2 + over + 0.015)), q = add(p, U(0.05 * (h1(i * 3.3) - 0.5), 0, 0).map((v, n) => (n === 1 ? -0.1 - l : v - [c[0], 0, c[2]][n])) as V3); dab(Y.m, p, q, dir(1, 0, 0), [0, 0.3, 0.1][Y.detail], dir(0, 0.35, s), tone(cs[1], 0.92), ramp(cs, 0.5 + 0.5 * h1(i * 7.1)), 0, 0.12); }
  if (o.torn) for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const u = 0.08 + 0.168 * i, q = (v: number) => U((2 * u - 1) * (L / 2 + 0.3), y1 - (y1 - y0) * (v + 0.1 * Math.sin(v * Math.PI)) - 0.13 * Math.sin(u * Math.PI) * (1 - v) - 0.2, s * (W / 2 + over) * v); for (const v of [0, 0.5]) stick(Y, q(v), q(v + 0.5), 0.045, 0.04, WOOD[1]); } }
  // a roll along the ridge, tied down
  for (let i = 0, k = [1, 4, 7][Y.detail]; i < k; i++) { const q = (t: number) => U((2 * t - 1) * (L / 2 + 0.78), y1 + 0.02 - 0.13 * Math.sin(t * Math.PI), 0); stick(Y, q(i / k), q((i + 1) / k), 0.13, 0.13, tone(cs[0], 0.95 + 0.15 * h1(i))); if (Y.detail) for (const s of [-1, 1]) stick(Y, U((2 * ((i + 0.5) / k) - 1) * (L / 2 + 0.5) + 0.1, y1 + 0.2, -s * 0.07), U((2 * ((i + 0.5) / k) - 1) * (L / 2 + 0.5) - 0.1, y1 - 0.42 * slope - 0.02, s * 0.46), 0.028, 0.022, WOOD[1]); }
}
/** A wall of woven cane between posts, from a to b (at the floor), looking to `n`, `H` high (`peak`: how much higher in its middle); a door or window left in it. */
function woven(Y: Yard, a: V3, b: V3, n: V3, H: number, o: { peak?: number; hole?: [number, number, number, number]; dark?: boolean } = {}) {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), top = (u: number) => H + (o.peak ?? 0) * (1 - Math.abs(2 * u - 1)), us = breaks(0, L, [2, 0.5, 0.17][Y.detail], [...(o.hole ? [o.hole[0], o.hole[1]] : []), L / 2]), rows = [1, 4, 13][Y.detail];
  const P = (s: number, y: number, k = 0): V3 => along([lerp(a[0], b[0], s / L), a[1] + y, lerp(a[2], b[2], s / L)], n, k);
  for (let i = 0; i + 1 < us.length; i++) {
    const [s0, s1] = [us[i], us[i + 1]], h = o.hole && s0 >= o.hole[0] - 1e-3 && s1 <= o.hole[1] + 1e-3 ? o.hole : undefined, ys = (s: number) => breaks(0, 1, 1 / rows).map((t) => t * top(s / L)), [A, B] = [ys(s0), ys(s1)];
    for (let j = 0; j + 1 < A.length; j++) {
      const mid = (A[j] + B[j + 1]) / 2; if (h && mid > h[2] && mid < h[3]) continue;
      quad(Y.m, [P(s0, A[j]), P(s1, B[j]), P(s1, B[j + 1]), P(s0, A[j + 1])], norm(along(n, UP, (i + j) % 2 ? 0.07 : -0.07)), tone(ramp(CANE, 0.28 + 0.16 * h1(i * 1.7 + j * 3.1 + a[0]) + 0.14 * h1(j * 7.7 + a[2])), ((i + j) % 2 ? 1.0 : 0.93) * (0.82 + 0.18 * smooth(0, 0.5, A[j])) * mottle(P(s0, A[j]), 0.7, Y.ph)));
    }
  }
  if (o.hole) { const [s0, s1, y0, y1] = o.hole; quad(Y.m, [P(s0, y0, -0.05), P(s1, y0, -0.05), P(s1, y1, -0.05), P(s0, y1, -0.05)], n, colours("#1c1a17", "#1c1a17", "#2c2822", "#2c2822"), 0.3); if (h1(s0 * 3 + Y.ph) < Y.lit) { const g = [P(s0, y0, -0.03), P(s1, y0, -0.03), P(s1, y1, -0.03), P(s0, y1, -0.03)].map((p, i) => Y.glow.v(p, hex(i < 2 ? "#a8622a" : "#cf8a42"), n, 0, 1)); Y.glow.quad(g[0], g[1], g[2], g[3]); } if (Y.detail) for (const s of [s0, s1]) stick(Y, P(s, y0, 0.03), P(s, y1, 0.03), 0.04, 0.035, WOOD[1]); if (Y.detail) stick(Y, P(s0 - 0.1, y1, 0.03), P(s1 + 0.1, y1, 0.03), 0.04, 0.035, WOOD[1]); }
  for (let i = 0, k = Math.max(1, Math.round(L / 1.4)); i <= k; i++) stick(Y, P((i / k) * L, -0.1, 0.02), P((i / k) * L, top(i / k), 0.02), 0.06, 0.05, tone(WOOD[1], 0.9 + 0.2 * h1(i)));
  if (Y.detail) for (const y of [0.04, H * 0.62]) stick(Y, P(0, y, 0.05), P(L, y, 0.05), 0.035, 0.03, WOOD[2]);
}
/** A jar of burnt clay. */
const jar = (Y: Yard, c: V3, h: number, col: string) => turned(Y, c, [[h * 0.24, 0], [h * 0.42, h * 0.36], [h * 0.36, h * 0.72], [h * 0.2, h * 0.88], [h * 0.25, h]], [4, 8, 12][Y.detail], (p, t) => tone(hex(col), (0.8 + 0.25 * t) * mottle(p, 0.2, h)));

const stilthut: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, habit = four(seed), R = rng(Math.floor(seed) * 389 + 21), floor = [1.55, 1.35, 1.2, 1.7][habit], wood = () => tone(ramp(WOOD, 0.3 + 0.5 * R()), 1);
  const legs = (x0: number, x1: number, z0: number, z1: number, top: number, nx: number, nz: number, r = 0.1) => {
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) post(Y, lerp(x0, x1, i / nx), lerp(z0, z1, j / nz), top, r, wood(), { lean: [0.02 * (R() - 0.5), 0.02 * (R() - 0.5)] });
    for (let j = 0; j <= nz; j++) stick(Y, [x0 - 0.18, top - 0.1, lerp(z0, z1, j / nz)], [x1 + 0.18, top - 0.1, lerp(z0, z1, j / nz)], 0.075, 0.07, wood(), { cut: CANE[2] });
    if (D) for (const x of [x0, x1]) for (let j = 0; j < nz; j++) if (R() < 0.6) stick(Y, [x + 0.08, 0.15, lerp(z0, z1, j / nz)], [x + 0.08, top - 0.25, lerp(z0, z1, (j + 1) / nz)], 0.035, 0.03, wood());
  };
  /** A ladder down into the water. */
  const ladder = (x: number, z: number, top: number) => { for (const s of [-0.26, 0.26]) stick(Y, [x + 0.75, -0.8, z + s], [x + 0.02, top + 0.75, z + s], 0.04, 0.035, CANE[1], { cut: CANE[2] }); if (D) for (let k = 0; k < 7; k++) { const t = 0.36 + k * 0.105, p = (s: number): V3 => [x + lerp(0.75, 0.02, t), lerp(-0.8, top + 0.75, t), z + s]; if (p(0)[1] < top + 0.05) stick(Y, p(-0.3), p(0.3), 0.024, 0.022, CANE[2]); } };
  /** A net hung to dry between two poles, looped up in its middle. */
  const drying = (a: V3, b: V3, H: number, deep: number, n: V3) => {
    for (const p of [a, b]) stick(Y, [p[0], p[1] - 0.3, p[2]], [p[0], p[1] + H + 0.25, p[2]], 0.045, 0.035, CANE[0], { cut: CANE[2] });
    stick(Y, add(a, [0, H, 0]), add(b, [0, H, 0]), 0.03, 0.028, CANE[1]);
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]);
    net(Y, (u, v) => add(mix(a, b, 0.03 + 0.94 * u), along([0, H - deep * v * (0.62 + 0.38 * Math.abs(Math.sin(u * Math.PI * 1.5 + 0.5))), 0], n, 0.09 * Math.sin(u * 11 + v * 3) * v)), n, Math.round(long / 0.17), Math.round(deep / 0.2), hex("#8f9688"), 0.35);
    if (D) for (let i = 0; i < 7; i++) { const u = (i + 0.5) / 7; turned(Y, add(mix(a, b, u), along([0, H - deep * (0.62 + 0.38 * Math.abs(Math.sin(u * Math.PI * 1.5 + 0.5))) - 0.1, 0], n, 0.05)), [[0.01, 0], [0.05, 0.05], [0.01, 0.1]], [4, 5, 7][D], () => hex("#9b6b45")); }
  };
  if (habit === 0) {
    // one house, its door to the landing, a net drying at its side
    const [L, W, H] = [4.6, 3.4, 1.75], y = floor;
    legs(-2.6, 2.7, -2.2, 2.2, y, 3, 2), deck(Y, -2.75, 2.9, -2.35, 2.35, y + 0.05);
    woven(Y, [0.8, y + 0.05, -L / 2 + 0.1], [0.8, y + 0.05, L / 2 - 0.1], [1, 0, 0], H, { hole: [1.75, 2.6, 0, 1.55] }), woven(Y, [-2.6, y + 0.05, -L / 2 + 0.1], [-2.6, y + 0.05, L / 2 - 0.1], [-1, 0, 0], H);
    for (const s of [-1, 1]) woven(Y, [-2.6, y + 0.05, s * (L / 2 - 0.1)], [0.8, y + 0.05, s * (L / 2 - 0.1)], [0, 0, s], H, { peak: 1.35, hole: s > 0 ? [1.2, 2.1, 0.7, 1.25] : undefined });
    straw(Y, [-0.9, 0, 0], L, W, y + H - 0.32, y + H + 1.75, 1, { over: 0.75 });
    ladder(2.95, -1.2, y), drying([2.75, y + 0.05, 0.2], [2.75, y + 0.05, 2.25], 1.55, 1.25, [1, 0, 0]);
    jar(Y, [1.3, y + 0.07, -1.75], 0.62, "#7d5640"), jar(Y, [1.35, y + 0.07, -1.2], 0.42, "#8a6a4a"), creel(Y, [1.4, y + 0.07, 1.6], 0.24, 0.34, 3);
  } else if (habit === 1) {
    // two small ones and the planks between them
    const y = floor, small = (cx: number, cz: number, L: number, W: number, H: number, rise: number, ridge: number) => { const [hx, hz] = ridge ? [W / 2, L / 2] : [L / 2, W / 2]; legs(cx - hx, cx + hx, cz - hz, cz + hz, y, 1, ridge ? 2 : 1, 0.09); deck(Y, cx - hx - 0.12, cx + hx + 0.12, cz - hz - 0.1, cz + hz + 0.1, y + 0.05); woven(Y, [cx + hx, y + 0.05, cz - hz], [cx + hx, y + 0.05, cz + hz], [1, 0, 0], H, { hole: [hz - 0.4, hz + 0.4, 0, 1.45], peak: ridge ? 0 : rise * 0.7 }); woven(Y, [cx - hx, y + 0.05, cz - hz], [cx - hx, y + 0.05, cz + hz], [-1, 0, 0], H, { peak: ridge ? 0 : rise * 0.7 }); for (const s of [-1, 1]) woven(Y, [cx - hx, y + 0.05, cz + s * hz], [cx + hx, y + 0.05, cz + s * hz], [0, 0, s], H, { peak: ridge ? rise * 0.7 : 0 }); straw(Y, [cx, 0, cz], L, W, y + H - 0.25, y + H + rise, ridge, { over: 0.6 }); };
    small(-0.6, -2.7, 3.2, 2.6, 1.6, 1.5, 1), small(-0.9, 2.5, 2.7, 2.3, 1.5, 1.35, 0);
    legs(1.0, 2.2, -3.6, 3.4, y - 0.05, 1, 3, 0.08), deck(Y, 0.75, 2.4, -3.8, 3.6, y);
    ladder(2.4, 0.2, y - 0.05), drying([2.3, y, -3.5], [2.3, y, -1.2], 1.45, 1.1, [1, 0, 0]);
    cord(Y, [[0.75, y + 1.5, -1.3], [0.45, y + 1.45, 1.5]], 0.01, 0.12); if (D) for (let i = 0; i < 7; i++) { const t = (i + 0.7) / 8, p: V3 = add(mix([0.75, y + 1.5, -1.3], [0.45, y + 1.45, 1.5], t), [0, -0.48 * t * (1 - t) - 0.02, 0]); dab(Y.leaf, along(p, UP, 0.02), add(p, [0, -0.32 - 0.08 * h1(i), 0]), [0, 0, 1], 0.12, [1, 0, 0], hex("#a3a090"), hex("#74756c"), 0, 0.3); } // fish, drying
    jar(Y, [1.35, y + 0.02, 3.2], 0.55, "#7d5640"), creel(Y, [1.7, y + 0.02, 2.6], 0.27, 0.38, 6), creel(Y, [1.25, y + 0.02, -0.6], 0.22, 0.3, 9);
  } else if (habit === 2) {
    // a floor with a roof and no walls, where nets are mended
    const y = floor; legs(-1.9, 1.9, -2.6, 2.6, y, 2, 2), deck(Y, -2.15, 2.15, -2.85, 2.85, y + 0.05);
    for (const x of [-1.75, 1.75]) for (const z of [-2.4, 0, 2.4]) stick(Y, [x, y, z], [x * 0.98, y + 1.95, z], 0.075, 0.06, wood());
    straw(Y, [0, 0, 0], 5.2, 3.5, y + 1.72, y + 3.35, 1, { over: 0.7, cs: colours("#5f5a4b", "#7f7861", "#9c937a") });
    for (const s of [-1, 1]) stick(Y, [s * 1.72, y + 0.8, -2.5], [s * 1.72, y + 0.8, s > 0 ? -0.1 : 2.5], 0.04, 0.035, wood());
    // the great net laid over the beam, and a heap of it on the floor
    stick(Y, [0.2, y + 1.7, -2.5], [0.2, y + 1.7, 2.5], 0.05, 0.05, wood()); net(Y, (u, v) => [0.2 + 0.95 * v ** 1.6 + 0.1 * Math.sin(u * 9), y + 1.72 - 1.5 * v ** 0.8, lerp(-2.2, 1.4, u) + 0.2 * v], norm([1, 0.5, 0]), 22, 9, hex("#97a08f"), 0.15);
    turned(Y, [1, y + 0.05, 0.6], [[0.7, 0], [0.66, 0.14], [0.4, 0.3], [0.02, 0.36]], [6, 10, 16][D], (p) => tone(hex("#7f8779"), mottle(p, 0.12, 2) * (0.85 + 0.25 * h1(Math.round(p[0] * 14) + Math.round(p[2] * 14) * 3))));
    ladder(2.2, 1.7, y), creel(Y, [-1.2, y + 0.07, 1.7], 0.3, 0.4, 4), jar(Y, [-1.35, y + 0.07, -1.9], 0.6, "#6f5a48");
  } else {
    // old and tall and narrow, leaning, its roof torn; a boat could lie beneath it
    const y = floor, [L, W, H] = [3.6, 2.9, 1.7]; legs(-1.8, 1.4, -1.9, 1.9, y, 2, 2), deck(Y, -1.95, 2.5, -1.95, 1.95, y + 0.05); post(Y, 2.35, -1.6, y, 0.09, wood()), post(Y, 2.35, 1.6, y, 0.09, wood()), stick(Y, [2.35, y - 0.08, -1.8], [2.35, y - 0.08, 1.8], 0.07, 0.06, wood());
    woven(Y, [1.1, y + 0.05, -L / 2 + 0.1], [1.1, y + 0.05, L / 2 - 0.1], [1, 0, 0], H, { hole: [0.5, 1.3, 0, 1.5] }), woven(Y, [-1.75, y + 0.05, -L / 2 + 0.1], [-1.75, y + 0.05, L / 2 - 0.1], [-1, 0, 0], H);
    for (const s of [-1, 1]) woven(Y, [-1.75, y + 0.05, s * (L / 2 - 0.1)], [1.1, y + 0.05, s * (L / 2 - 0.1)], [0, 0, s], H, { peak: 1.4 });
    straw(Y, [-0.3, 0, 0], L, W, y + H - 0.3, y + H + 1.9, 1, { over: 0.65, cs: colours("#57523f", "#746c50", "#938a68"), torn: (u, v, k) => ((u - 0.73) / 0.12) ** 2 + ((v - 0.46) / 0.2) ** 2 < (k === undefined ? 0.9 : 0.75 * k + 0.12) });
    // a creeper up one corner and over the straw
    for (let i = 0; i < [14, 60, 240][D]; i++) { const t = i / [14, 60, 240][D], k = h1(i * 3.3), c: V3 = t < 0.45 ? [1.45 + 0.12 * k, y + (t / 0.45) * 1.5, -1.7 + 0.35 * (k - 0.5)] : [1.6 - 1.2 * ((t - 0.45) / 0.55) + 0.3 * (k - 0.5), y + 1.5 + 1.75 * ((t - 0.45) / 0.55), -1.5 + 1.3 * ((t - 0.45) / 0.55) * k * 2], o = norm([0.8, 0.7, k - 0.7]); dab(Y.leaf, c, add(c, [0.1, -0.12 - 0.12 * k, 0.1 * (k - 0.5)]), norm([0.2, 0.1, 1]), [0.5, 0.3, 0.15][D], o, ramp(LEAF, 0.1 + 0.3 * k), ramp(LEAF, 0.3 + 0.4 * h1(i * 7)), 0.05, 0.3); }
    ladder(2.5, 0.7, y), creel(Y, [1.9, y + 0.07, -1.3], 0.26, 0.36, 5);
  }
  return built(Y, [0, 0], 0);
};

/** A great net on four bent canes, hung from an arm that is let down and drawn up from a small stand; the net out over +x, `up` 0 (in the water) to 1 (drawn up). */
const levernet: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, habit = four(seed), up = clamp(Number(P.up ?? [0.85, 0.6, 1, 0.75][habit])), S = [2.6, 2.2, 2.9, 2.4][habit], reach = [4.4, 3.8, 4.8, 4][habit], foot: V3 = [-1.3, 0.75, 0], a = lerp(0.35, 0.86, up), len = Math.hypot(reach + 1.3, 4) * 0.98,
    tip: V3 = [foot[0] + Math.cos(a) * len, foot[1] + Math.sin(a) * len, 0], low = Math.max(0.12, tip[1] - 3.85), c = tip[0];
  for (const [x, z] of [[-2.5, -0.9], [-2.5, 0.9], [-0.9, -0.9], [-0.9, 0.9]]) post(Y, x, z, 0.8, 0.075, WOOD[1]);
  deck(Y, -2.75, -0.65, -1.15, 1.15, 0.82);
  // the arm: two canes that meet at its head, a back stay with stones to weigh it down
  for (const s of [-1, 1]) stick(Y, [foot[0], foot[1], s * 0.62], along(tip, [1, 0.8, 0], 0.12), 0.06, 0.036, tone(CANE[1], 0.95 + 0.05 * s), { cut: CANE[2] });
  const top: V3 = [foot[0] - 0.35 - 1.2 * (1 - up), foot[1] + 3.1, 0]; for (const s of [-1, 1]) stick(Y, [foot[0], foot[1], s * 0.55], top, 0.055, 0.045, CANE[0]);
  cord(Y, [top, tip], 0.014), cord(Y, [top, [-2.6, 1.15 + 1.1 * (1 - up), 0]], 0.014);
  const blocks: Block[] = []; for (let i = 0; i < 3; i++) blocks.push(block(rng(i + 3), [-2.62 + 0.05 * i, 0.98 + 1.1 * (1 - up) - i * 0.02 + 0.14 * i, (i - 1) * 0.2], [0.17, 0.12, 0.13], frame(i, 0.1, 0), { skew: 0.15 })); stones(Y, blocks, 0.6, false);
  // the four canes, bent by the weight, and the net in them, bellied
  const corner = (i: number): V3 => [c + (i & 1 ? 1 : -1) * S, low + 0.95, (i & 2 ? 1 : -1) * S], bow = (i: number, t: number): V3 => { const e = corner(i); return [lerp(tip[0], e[0], Math.sin((t * Math.PI) / 2)), lerp(tip[1] - 0.1, e[1], 1 - Math.cos((t * Math.PI) / 2)), lerp(tip[2], e[2], Math.sin((t * Math.PI) / 2))]; };
  for (let i = 0; i < 4; i++) for (let j = 0, k = [3, 5, 9][D]; j < k; j++) stick(Y, bow(i, j / k), bow(i, (j + 1) / k), 0.062 - 0.036 * (j / k), 0.062 - 0.036 * ((j + 1) / k), CANE[0]);
  net(Y, (u, v) => { const [p, q] = [2 * u - 1, 2 * v - 1], in_ = 1 - 0.09 * (1 - Math.abs(p * q)); return [c + p * S * (1 - 0.1 * (1 - q * q)) * in_ ** 0.3, low + 0.95 - 0.95 * (1 - Math.max(Math.abs(p), Math.abs(q)) ** 2.4), q * S * (1 - 0.1 * (1 - p * p))]; }, UP, 20, 20, hex("#75705a"), 0.12, 1.7);
  for (const [i, j] of [[0, 1], [1, 3], [3, 2], [2, 0]]) cord(Y, [corner(i), mix(mix(corner(i), corner(j), 0.5), [c, low + 0.95, 0], 0.1), corner(j)], 0.022);
  creel(Y, [-1.6, 0.84, 0.7], 0.24, 0.34, 3);
  return built(Y, [-1, 0], 0);
};

/** Stakes in shallow water with wicker woven between, that lead the fish into a pound they do not leave. y 0 the water. */
const fishtrap: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, habit = four(seed), R = rng(Math.floor(seed) * 151 + 3), old = habit === 3, spread = 0.52;
  const fence = (path: (t: number) => V3, L: number, H: number, gap?: (t: number) => boolean) => {
    const n = Math.round(L / [0.9, 0.45, 0.34][D]);
    for (let i = 0; i <= n; i++) { const p = path(i / n), l = 0.12 * (R() - 0.5) * (old ? 2 : 1), top = H * (0.85 + 0.45 * R()); if (gap?.(i / n) && R() < 0.5) continue; post(Y, p[0], p[2], top, [0.045, 0.035, 0.028][D], tone(ramp(old ? colours("#5c574c", "#7c7667", "#969080") : WOOD, R()), 1), { lean: [l, 0.1 * (R() - 0.5)], from: -1.2, cut: D === 2 ? CANE[2] : undefined }); }
    // withies, in and out
    const rows = [1, 5, 12][D]; for (let j = 0; j < rows; j++) { const y = D ? lerp(0.02, H * 0.72, j / (rows - 1)) : H * 0.36; for (let i = 0; i < n; i++) { const [t0, t1] = [i / n, (i + 1) / n]; if (gap?.((t0 + t1) / 2) && (j > 1 || R() < 0.4)) continue; const [a, b] = [path(t0), path(t1)], d = norm([b[0] - a[0], 0, b[2] - a[2]]), o: V3 = [d[2], 0, -d[0]], s = (i + j) % 2 ? 1 : -1, w = D ? 0.045 : 0, c = tone(ramp(old ? colours("#5a5344", "#776f5c", "#8e8670") : CANE, 0.2 + 0.5 * h1(i * 2.3 + j * 5.1)), (y < 0.12 ? 0.6 : 0.95) * [0.82, 0.97, 1][D]);
      if (D < 2) timber(Y, along([a[0], y, a[2]], o, s * w), along([b[0], y + 0.02 * (R() - 0.5), b[2]], o, -s * w * (D ? 1 : 0)), 0.03, D ? (H * 0.72) / rows * 0.95 : H * 0.72, c); else stick(Y, along([a[0], y, a[2]], o, s * w), along([b[0], y + 0.03 * (R() - 0.5), b[2]], o, -s * w), 0.026, 0.024, c, { sides: 4 }); } }
  };
  const line = (a: V3, b: V3, sag = 0) => (t: number): V3 => { const p = mix(a, b, t); return [p[0] + sag * Math.sin(t * Math.PI), 0, p[2] + 0.08 * Math.sin(t * 9 + Y.ph)]; };
  const pound = (x: number, z: number, r: number, mouth: number) => (t: number): V3 => azel(mouth + spread / 2 + 0.12 + t * (TAU - spread - 0.24), 0).map((v, i) => (i === 0 ? x + v * r : i === 2 ? z + v * r : 0)) as V3;
  if (habit === 0) fence(line([-0.2, 0, -0.45], [-3.6, 0, -3.4], 0.3), 4.6, 0.85), fence(line([-0.2, 0, 0.45], [-4.2, 0, 2.9], 0.3), 4.8, 0.85), fence(pound(1.25, 0, 1.45, Math.PI), 7.5, 1.05);
  if (habit === 1) fence(line([0.1, 0, -4.2], [-0.1, 0, 3.4], 0.35), 7.7, 0.8), fence(pound(0.4, 4.2, 1.0, -Math.PI / 2), 5.2, 1);
  if (habit === 2) fence((t) => { const a = 0.4 + t * 8.6, r = 0.75 + 1.9 * (1 - t); return [Math.cos(a) * r, 0, Math.sin(a) * r]; }, 14, 0.95); // it winds in, and the fish with it
  if (old) fence(line([-0.3, 0, -0.5], [-3.2, 0, -3.5], 0.2), 4.4, 0.8, (t) => t > 0.55 && t < 0.8), fence(line([-0.3, 0, 0.5], [-3.6, 0, 3], 0.2), 4.3, 0.8, (t) => t > 0.2 && t < 0.35), fence(pound(1.1, 0, 1.35, Math.PI), 7, 0.95, (t) => t > 0.6 && t < 0.72);
  // a pole to tie a boat to, a rag on it so that it is seen
  const p: V3 = habit === 1 ? [1.5, 0, 4.4] : habit === 2 ? [0.1, 0, 0.1] : [2.85, 0, 0.5]; post(Y, p[0], p[2], 2.3, 0.05, CANE[1], { lean: [0.05, -0.03], cut: CANE[2] });
  sheet(Y.leaf, steps(-1, 1, 1), steps(0, 1, [2, 4, 7][D]), (u, v): V3 => [p[0] + 0.11 + 0.05 * u * v, 2.2 + 0.09 * u * (1 - 0.5 * v) - 0.3 * v * v, p[2] - 0.06 - 0.55 * v], () => [1, 0, 0], (_p, _u, v) => tone(hex(["#9b5340", "#6f7f86", "#b09a62", "#8b7f72"][habit]), 1 - 0.15 * v), { wind: (_u, v) => 0.7 * v });
  return built(Y, [0, 0], 0);
};

/** A small house for something held dear, of no particular faith, on a post the water has risen about; what is left there floats or fades. */
const drownedshrine: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, habit = four(seed), R = rng(Math.floor(seed) * 83 + 7), blocks: Block[] = [], tilt = [0.03, -0.05, 0.02, 0.1][habit], moss = hex("#5f6b3a"), rag = (a: V3, l: number, c: string, w = 0.1) => sheet(Y.leaf, steps(-1, 1, 1), steps(0, 1, [2, 3, 6][D]), (u, v): V3 => [a[0] + 0.02 * Math.sin(v * 7), a[1] - l * v, a[2] + (u * w) / 2 + 0.12 * v * v], () => [1, 0, 0], (_p, _u, v) => tone(hex(c), 1.05 - 0.25 * v), { wind: (_u, v) => 0.6 * v }),
    at = (x: number, y: number, z: number): V3 => [x + tilt * y, y, z + tilt * 0.6 * y];
  /** Its roof: two slopes of old shingle, turned up a little at the eaves, moss on them. */
  const lid = (y0: number, y1: number, L: number, W: number, cs: V3[]) => { for (const s of [-1, 1]) { const f = (u: number, v: number): V3 => at(s * W * 0.5 * v, y1 - (y1 - y0) * clamp(v) ** 0.72, (u - 0.5) * L * (1 + 0.1 * v)); sheet(Y.m, steps(0, 1, [1, 5, 10][D]), steps(0, 1, [2, 4, 7][D]), f, () => norm([s, 1, 0]), (p, u, v) => mix(tone(ramp(cs, [0.6, 0.1, 0][D] + h1(Math.floor(u * 9.9) * 3 + Math.floor(v * 6.9) * 7)), (0.8 + 0.3 * ((v * 7) % 1)) * [1.3, 1.1, 1][D]), moss, 0.85 * smooth(0.35, 0.75, 0.3 + 0.35 * Math.sin(p[2] * 5 + v * 4 + Y.ph) + 0.6 * h1(Math.floor(u * 9.9) * 5 + Math.floor(v * 6.9) * 3 + Y.ph) - 0.1 * v)), { flat: D > 0 }); sheet(Y.m, [0, 1], steps(0, 1, 2), (u, v) => add(f(u, v), [0, -0.05, 0]), () => norm([-s * 0.3, -1, 0]), () => tone(cs[0], 0.5), { open: () => 0.4 }); quad(Y.m, [f(0, 1), f(1, 1), add(f(1, 1), [0, -0.05, 0]), add(f(0, 1), [0, -0.05, 0])], [s, 0, 0], tone(cs[0], 0.8)); } timber(Y, at(0, y1 + 0.03, -L * 0.56), at(0, y1 + 0.03, L * 0.56), 0.09, 0.08, tone(cs[0], 0.9)); };
  /** The little house on it: a floor, a back, two sides, open to +x, something in it. */
  const niche = (y: number, w: number, d: number, h: number, c: V3) => { timber(Y, at(0, y, -w * 0.72), at(0, y, w * 0.72), d * 1.35, 0.07, c); quad(Y.m, [at(-d / 2, y, -w / 2), at(-d / 2, y, w / 2), at(-d / 2, y + h, w / 2), at(-d / 2, y + h, -w / 2)], [1, 0, 0], tone(c, 0.45), 0.35), quad(Y.m, [at(-d / 2 - 0.02, y, -w / 2), at(-d / 2 - 0.02, y, w / 2), at(-d / 2 - 0.02, y + h, w / 2), at(-d / 2 - 0.02, y + h, -w / 2)], [-1, 0, 0], tone(c, [1.25, 1.1, 1][D])); for (const s of [-1, 1]) { timber(Y, at(0, y, (s * w) / 2), at(0, y + h, (s * w) / 2), 0.04, d, tone(c, 0.92), [1, 0, 0]); if (D) stick(Y, at(d * 0.62, y, s * w * 0.62), at(d * 0.62, y + h, s * w * 0.62), 0.024, 0.022, tone(c, 1.1)); }
    turned(Y, at(0.02, y + 0.04, 0), [[0.09, 0], [0.13, 0.06], [0.12, 0.09]], [5, 8, 12][D], () => hex("#7f7a6c")); if (h1(Y.ph) < Y.lit) { const g = at(0.02, y + 0.17, 0); for (let k = 0; k < 3; k++) { const o = azel(k * 2.1, 0), v = [along(g, o, 0.035), along(g, azel(k * 2.1 + 2.1, 0), 0.035), add(g, [0, 0.12, 0])].map((p) => Y.glow.v(p, hex("#ffb45c"), o, 0, 1)); Y.glow.tri(v[0], v[1], v[2]); } } };
  if (habit === 0 || habit === 3) { const c = habit ? hex("#6d6a5e") : hex("#74583f"), y = habit ? 0.75 : 1.05; stick(Y, at(0, UNDER, 0), at(0, 0.3, 0), 0.13, 0.125, D ? WET : mix(WET, c, 0.7)), stick(Y, at(0, 0.3, 0), at(0, y, 0), 0.12, 0.11, tone(c, [1.35, 1.1, 1][D])); if (D) for (const s of [-1, 1]) stick(Y, at(0, y - 0.38, 0), at(0, y - 0.03, s * 0.36), 0.035, 0.03, c); niche(y, 0.66, 0.46, 0.56, c), lid(y + 0.5, y + 0.98, 1.02, 1.0, habit ? colours("#4b4b40", "#67665a", "#7e7b6c") : colours("#5b4a3a", "#7b6750", "#948068")); rag(at(0.36, y + 0.52, -0.42), 0.62, "#9b5a48"), rag(at(0.36, y + 0.5, 0.38), 0.42, "#b3a270", 0.08); }
  else if (habit === 1) { // a pillar of stones with a hollow in its head
    for (let j = 0; j < [3, 5, 7][D]; j++) { const k = [3, 5, 7][D], y = lerp(-1.6, 1.15, (j + 0.5) / k), h = 2.75 / k / 2; blocks.push(block(R, at(0, y, 0), [0.3 - 0.02 * j * (7 / k) * 0.6, h * 1.02, 0.33 - 0.02 * j * (7 / k) * 0.6], frame(0.2 * (R() - 0.5), 0.03, R() * 6), { skew: 0.1, corners: D ? 3 : 0, worn: 0.14, tint: R() })); }
    niche(1.24, 0.62, 0.5, 0.5, hex("#767268")), blocks.push(block(R, at(0, 1.85, 0), [0.46, 0.1, 0.5], frame(0.1, 0.05, 1), { skew: 0.12, corners: D ? 3 : 0, worn: 0.16 })), rag(at(0.34, 1.74, 0.3), 0.6, "#6f7f86"); }
  else { // three posts and a round roof of straw
    for (let k = 0; k < 3; k++) { const o = azel(k * 2.09 + 0.5, 0); stick(Y, at(o[0] * 0.5, UNDER, o[2] * 0.5), at(o[0] * 0.44, 0.3, o[2] * 0.44), 0.07, 0.065, WET), stick(Y, at(o[0] * 0.44, 0.3, o[2] * 0.44), at(o[0] * 0.4, 1.75, o[2] * 0.4), 0.06, 0.05, WOOD[1]); }
    turned(Y, at(0, 0.62, 0), [[0.02, 0], [0.56, 0.02], [0.56, 0.08], [0.02, 0.09]], [6, 10, 16][D], () => WOOD[1]); jar(Y, at(0.06, 0.7, 0), 0.42, "#7f5b46");
    turned(Y, at(0, 1.6, 0), [[0.86, 0], [0.56, 0.3], [0.26, 0.62], [0.03, 0.9]], [7, 12, 20][D], (p, t) => tone(ramp(THATCH, 0.5 + 0.3 * Math.sin(Math.atan2(p[2], p[0]) * 13)), 0.85 + 0.2 * ((t * 4) % 1))); turned(Y, at(0, 1.59, 0), [[0.02, 0.08], [0.84, 0]], [7, 12, 20][D], () => tone(THATCH[0], 0.5));
    if (D) for (let i = 0; i < [0, 40, 170][D]; i++) { const a = h1(i * 1.7) * TAU, o = azel(a, 0), r = 0.28 + 0.56 * h1(i * 3.3); const y = 1.6 + 0.9 * (1 - r / 0.88) ** 0.9 + 0.03; dab(Y.m, at(o[0] * r, y, o[2] * r), at(o[0] * (r + 0.16), y - 0.24, o[2] * (r + 0.16)), azel(a + 1.57, 0), 0.07, norm([o[0], 0.9, o[2]]), ramp(THATCH, h1(i * 5)), tone(ramp(THATCH, h1(i * 7)), 1.1)); }
    rag(at(0.66, 1.62, 0.3), 0.5, "#b3a270", 0.08), rag(at(0.7, 1.6, -0.2), 0.66, "#8b4f52"); }
  if (blocks.length) stones(Y, blocks, 1);
  // leaves and petals that were left there, on the water; creeper up from it
  for (let i = 0; i < [3, 9, 18][D]; i++) { const a = i * 2.4 + Y.ph, r = 0.45 + 0.5 * h1(i * 3.1), c: V3 = [Math.cos(a) * r, 0.035, Math.sin(a) * r], w = 0.05 + 0.05 * h1(i * 5); dab(Y.leaf, c, add(c, [Math.cos(a * 3) * w * 2, 0.012, Math.sin(a * 3) * w * 2]), azel(a * 3 + 1.57, 0), w * 1.6, UP, hex(["#c79a9c", "#c9b77a", "#76853f"][i % 3]), hex(["#d9b9b6", "#d6c997", "#8c9a50"][i % 3])); }
  if (D) for (let i = 0; i < [0, 24, 80][D]; i++) { const t = h1(i * 1.9), k = h1(i * 4.1) - 0.5, c = at(0.13 + 0.05 * k, 0.08 + 0.85 * t, 0.17 * Math.sin(t * 7 + 1) + 0.12 * k); dab(Y.leaf, c, add(c, [0.09, -0.07, 0.1 * k]), [0, 0.3, 0.95], 0.08, norm([1, 0.3, k]), ramp(LEAF, h1(i)), ramp(LEAF, h1(i * 3)), 0, 0.15); }
  return built(Y, [0, 0], 0);
};

/** A light for whoever comes home by water: a lantern of oiled paper on a pole. `lit` 1: it burns. */
const polelantern: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, habit = four(seed), lit = Y.lit > 0.5;
  /** Hung by its top at `c`: a frame of cane and paper, `r` its half width, `h` high. */
  const lamp = (c: V3, r: number, h: number, round: boolean) => {
    const n = round ? [5, 8, 12][D] : 4, prof = (t: number) => (round ? r * (0.62 + 0.5 * Math.sin(Math.PI * clamp(0.08 + 0.84 * t))) : r * lerp(0.82, 1.12, t)), ring = (t: number) => Array.from({ length: n }, (_, i) => add(c, [Math.cos(((i + 0.5) / n) * TAU) * prof(t) * (round ? 1 : 1.3), -0.14 - h * (1 - t), Math.sin(((i + 0.5) / n) * TAU) * prof(t) * (round ? 1 : 1.3)])), k = round ? [2, 4, 6][D] : 1, m = lit ? Y.glow : Y.m, paper = (t: number) => (lit ? mix(hex("#ffc878"), hex("#e0853a"), Math.abs(t - 0.4) * 1.5) : tone(hex("#b9a988"), 0.82 + 0.25 * t));
    for (let j = 0; j < k; j++) { const [A, B] = [ring(j / k), ring((j + 1) / k)]; for (let i = 0; i < n; i++) { const q = (i + 1) % n, o = norm([A[i][0] + A[q][0] - 2 * c[0], 0, A[i][2] + A[q][2] - 2 * c[2]]), v = ([[A[i], j], [A[q], j], [B[q], j + 1], [B[i], j + 1]] as [V3, number][]).map(([p, e]) => m.v(p, paper(e / k), o, 0, 1)); m.quad(v[0], v[1], v[2], v[3]); if (D && !round) stick(Y, A[i], B[i], 0.014, 0.014, WOOD[0], { sides: 4 }); } if (D && round) for (let i = 0; i < n; i++) stick(Y, A[i], A[(i + 1) % n], 0.007, 0.007, WOOD[0], { sides: 3 }); }
    for (const t of [0, 1]) quad(Y.m, ring(t), [0, t ? 1 : -1, 0], WOOD[0]);
    turned(Y, add(c, [0, -0.15, 0]), [[r * 1.35, 0], [r * 0.7, 0.09], [0.02, 0.15]], round ? n : 4, () => tone(WOOD[0], 0.9)); cord(Y, [c, add(c, [0, -0.06, 0])], 0.01);
  };
  if (habit === 0) { const a: V3 = [0.12, 2.75, 0.05]; post(Y, 0, 0, 2.9, 0.075, WOOD[1], { lean: [0.045, 0.02], cut: CANE[2] }), stick(Y, [-0.1, 2.45, 0.03], [0.95, 2.95, 0.08], 0.04, 0.03, WOOD[1], { cut: CANE[2] }), stick(Y, [0.1, 2.0, 0.04], [0.6, 2.75, 0.07], 0.028, 0.025, WOOD[1]), lamp([0.88, 2.9, 0.08], 0.17, 0.42, false), cord(Y, [a, [0.88, 2.93, 0.08]], 0.008); }
  if (habit === 1) { post(Y, 0, 0, 3.1, 0.07, CANE[0], { lean: [-0.02, 0.03], cut: CANE[2] }), stick(Y, [-0.05, 2.78, -0.62], [-0.05, 2.86, 0.82], 0.035, 0.03, CANE[1], { cut: CANE[2] }), lamp([-0.05, 2.76, -0.56], 0.17, 0.34, true), lamp([-0.05, 2.5, 0.76], 0.14, 0.28, true), cord(Y, [[-0.05, 2.84, 0.76], [-0.05, 2.5, 0.76]], 0.009); }
  if (habit === 2) { for (let k = 0; k < 3; k++) { const o = azel(k * 2.09 + 0.2, 0); stick(Y, [o[0] * 1.0, -1.6, o[2] * 1.0], [-o[0] * 0.1, 1.95, -o[2] * 0.1], 0.045, 0.035, CANE[k % 2], { cut: CANE[2] }); } if (D) turned(Y, [0, 1.62, 0], [[0.07, 0], [0.075, 0.1]], [4, 8, 10][D], () => CORD); lamp([0, 1.58, 0], 0.2, 0.44, true); }
  if (habit === 3) { const [a, b]: V3[] = [[0.1, 2.7, -1.7], [-0.12, 2.5, 1.7]]; post(Y, 0, -1.7, 2.8, 0.07, WOOD[1], { lean: [0.035, 0], cut: CANE[2] }), post(Y, 0, 1.7, 2.6, 0.07, WOOD[2], { lean: [-0.045, 0.01], cut: CANE[2] }); cord(Y, [a, b], 0.01, 0.32); for (const t of [0.24, 0.55, 0.82]) lamp(add(mix(a, b, t), [0, -1.28 * t * (1 - t), 0]), 0.12 + 0.02 * Math.sin(t * 9), 0.27, true); }
  return built(Y, [0, 0], 0);
};

export const STILTS_BUDGET: Record<string, number[]> = { stilthut: [1200, 5600, 19000], levernet: [600, 1800, 4500], fishtrap: [700, 3200, 9000], drownedshrine: [260, 1100, 3600], polelantern: [200, 1000, 2200] };
export const STILTS: Record<string, Model> = { stilthut, levernet, fishtrap, drownedshrine, polelantern };
