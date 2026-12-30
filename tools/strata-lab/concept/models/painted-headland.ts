// What stands on the headlands of the sea cliffs: a small light for the boats, a fire in an iron basket (`firetower`), and gulls' nests on a ledge or at the edge (`gullnests`).
import { UP, add, along, clamp, cross, hex, lerp, mix, mul, norm, rng, smooth, tone, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import { stoneOf } from "./painted-coast";
import { drawn } from "./painted-cold";
import { built, quad, sheet, stick, timber, turned, woodpile, yard, type Yard } from "./painted-homes";
import { colours, dab, h1, mottle, r_ } from "./painted-kit";
import { block, frame, type Block } from "./painted-rocks";
import { tufts } from "./painted-wayside";
import type { Model, Params } from "./types";

const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
const PALE = colours("#6d6a63", "#8f8a7e", "#b1aa99"),
  MOSS = hex("#5f6148"),
  OCHRE = hex("#b08c48"),
  GREY = hex("#93998a"),
  SOOT = hex("#2b2624"),
  IRON = colours("#2e2b2b", "#4a4240", "#7a4f39"),
  WOOD = colours("#51473b", "#73685a", "#978b77"),
  ROPE = hex("#a2957a"),
  four = (seed: number) => ((Math.floor(seed) % 4) + 4) % 4;
export type Skin = (p: V3, n: V3, shut: boolean, k: number, b?: Block) => V3;
/** Stone in salt wind: pale, ochre lichen where the weather comes from, green at the foot, black near the fire. */
export const salted = (ph: number, fire?: V3, reach = 1.4): Skin => (p, n, shut, k, b) => {
  const t = b?.tint ?? h1(k), q = Math.sin(p[0] * 2.3 + p[1] * 1.7 + ph) * Math.sin(p[2] * 2.9 - p[1] * 2.1 + ph * 1.7), c = ramp(PALE, 0.5 + 0.6 * (t - 0.5) + 0.12 * n[1] - (shut ? 0.35 : 0));
  const w = Math.sin(p[0] * 9.1 + 2 * q + ph) * Math.sin(p[1] * 8.3 - p[2] * 7.7 + ph * 2.3); let o = mix(tone(c, 0.86 + 0.24 * h1(t * 57)), q > 0 ? OCHRE : GREY, (q > 0 ? 0.4 : 0.55) * smooth(0.12, 0.45, Math.abs(q)) * smooth(0.05, 0.6, w) * (shut ? 0 : 1)); o = mix(o, MOSS, 0.45 * (1 - smooth(0.05, 0.75, p[1] + 0.3 * q)));
  if (fire) o = mix(o, SOOT, 0.75 * smooth(reach, 0.35, Math.hypot(p[0] - fire[0], (p[1] - fire[1]) * 0.8, p[2] - fire[2])));
  return tone(o, mottle(p, 0.45, ph));
};

/** A door or a slit in a tower's wall: which way it looks, from `a` to `b` along the wall there and from `y0` to `y1`. */
export interface Opening { way: number; a: number; b: number; y0: number; y1: number }
/** A tower of rough stone in courses, square (corner stones laid this way and that) or round, drawing in toward its top; dark behind the stones, so that nothing shows between them. */
export function raised(R: () => number, Y: Yard, blocks: Block[], skin: Skin, o: { H: number; r: (y: number) => number; round?: boolean; door?: [number, number, number, number]; top?: (p: V3) => number; stone?: [number, number]; holes?: Opening[]; dark?: V3; foot?: number; sunk?: number; grade?: (y: number) => number }) {
  const D = Y.detail, top = o.top ?? (() => o.H), off = o.round ? 0 : Math.PI / 4;
  // from afar the stones are only its colours
  const N = o.round ? [9, 14, 24][D] : [8, 12, 20][D], hull = (a: number, y: number, back: number): V3 => { const r = (o.r(y) - back) / (o.round ? 1 : Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))); return [Math.cos(a) * r, y, Math.sin(a) * r]; };
  sheet(Y.m, steps(off, TAU + off, N), D ? (o.holes ? steps(0, 1, 6) : [0, 1]) : steps(0, 1, 5), (a, v) => { const t = top(hull(a, o.H, 0)) - (D ? (o.sunk ?? (o.top ? 0.6 : 0.12)) : 0); return hull(a, lerp((o.foot ?? 0) - 0.3, t, v), D ? 0.2 : 0); }, (a) => [Math.cos(a), 0.05, Math.sin(a)], (p, a, v) => (D ? o.dark ?? tone(SOOT, 0.8) : tone(skin(p, [0, 0, 0], false, Math.round(a * 7) + Math.round(v * 5) * 3), 0.92)), { flat: true, open: () => (D ? 0.35 : 0.9) });
  if (!D) return;
  const [big, wide] = o.stone ?? [1, 1], row0 = [0, 0.52, 0.33][D] * big, long0 = [0, 1.05, 0.66][D] * wide, thick = 0.42;
  const turn = (a: number) => a - TAU * Math.round(a / TAU), near = (a: number, b: number) => b + turn(a - b), at4 = (s: number, y: number) => { const g = o.holes?.find((g) => Math.round((g.way / Math.PI) * 2) === s && y > g.y0 && y < g.y1); return g ? [g.a, g.b] : undefined; };
  for (let j = 0, y = (o.foot ?? 0) - 0.2; y < o.H; j++) {
    // (smaller stones higher up, if asked for: they were carried there)
    const g = o.grade?.(y) ?? 1, row = row0 * g, long = long0 * g;
    const h = row * (0.62 + 0.76 * h1(j * 3.7 + Y.ph)), w = o.r(y + h / 2);
    const lay = (c: V3, al: V3, L: number, id: number) => { const t = Math.min(h, top(c) - y); if (t < 0.35 * h || L < 0.1) return; const e = h1(id * 1.9 + j * 3.3 + Y.ph); blocks.push(block(R, [c[0], y + t / 2, c[2]], [(L / 2) * 0.985, (t / 2) * (0.96 + 0.08 * e), (thick / 2) * (0.92 + 0.16 * e)], frame(Math.atan2(al[2], al[0]), 0.02, R() * TAU), { skew: 0.11, corners: D === 2 && g > 0.8 ? 2 : 1, bite: 0.84, worn: 0.13, tint: R() })); };
    if (o.round) { const m = Math.round((TAU * w) / long); for (let i = 0; i < m; i++) { const a = ((i + 0.5 * (j % 2)) / m) * TAU, e = (k: number) => 0.5 * (h1(((k + m) % m) * 5 + j * 3) - 0.5), a0 = a + ((e(i) - 0.5) / m) * TAU, a1 = a + ((e(i + 1) + 0.5) / m) * TAU, G = o.holes?.find((g) => y + h * 0.5 > g.y0 && y + h * 0.5 < g.y1 && Math.abs(turn((a0 + a1) / 2 - g.way)) * w < (g.b - g.a) / 2 + long); for (const [p, q] of G ? [[a0, Math.min(a1, near(G.way + G.a / w, a0))], [Math.max(a0, near(G.way + G.b / w, a0)), a1]] : [[a0, a1]]) { const u = azel((p + q) / 2, 0); lay(mul(u, w - thick / 2), [-u[2], 0, u[0]], (q - p) * w * 1.03, i); } } }
    else for (let s = 0; s < 4; s++) {
      const u = azel((s * Math.PI) / 2, 0), al: V3 = [-u[2], 0, u[0]], full = 2 * w - ((s + j) % 2 ? 2 * thick : 0), m = Math.max(2, Math.round(full / long)), cut = steps(0, 1, m).map((e, i) => (i && i < m ? e + (0.8 / m) * (h1(i * 7 + j * 3 + s * 5 + Y.ph) - 0.5) : e));
      for (let i = 0; i < m; i++) {
        // (stones end where the doorway begins)
        const e: [number, number] = [full * (cut[i] - 0.5), full * (cut[i + 1] - 0.5)], G = !s && o.door && y + h * 0.5 > o.door[2] && y + h * 0.5 < o.door[3] ? o.door : at4(s, y + h * 0.5);
        for (const [a, b] of G ? [[e[0], Math.min(e[1], G[0])], [Math.max(e[0], G[1]), e[1]]] : [e]) lay(along(mul(u, w - thick / 2), al, (a + b) / 2), al, b - a, i + s * 9);
      }
    }
    y += h * 0.98;
  }
}
/** An iron basket for a fire, its foot at `c`: bars that lean out, three hoops, wood in it. It burns when `lit`. */
export function basket(Y: Yard, c: V3, r: number, h: number, wood = true, lean: V3 = UP) {
  const D = Y.detail, n = [5, 6, 9][D], prof = (t: number) => r * (0.5 + 0.5 * clamp(t) ** 0.7 + 0.12 * Math.max(0, t - 1)), x = norm(cross(lean, [0.2, 0, 1])), z = cross(x, lean), at = (a: number, t: number, k = 1): V3 => along(add(c, mul(lean, h * t)), x, Math.cos(a) * prof(t) * k, z, Math.sin(a) * prof(t) * k), rust = (i: number) => tone(ramp(IRON, 0.15 + 0.7 * h1(i * 3.7 + Y.ph)), 0.9 + 0.2 * h1(i * 5.1));
  if (!D) sheet(Y.m, steps(0, TAU, n), [0, 1], (a, v) => at(a, v), (a) => [Math.cos(a), -0.3, Math.sin(a)], (_p, _a, v) => tone(IRON[1], 0.7 + 0.4 * v));
  else {
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; stick(Y, at(a, 0), at(a, 0.55), 0.032, 0.03, rust(i), { sides: 3 }), stick(Y, at(a, 0.55), at(a, 1.12, 1.03), 0.03, 0.018, rust(i + 9), { sides: 3 }); }
    for (const [j, t] of [0.02, 0.52, 0.98].entries()) { const m = n * (D === 2 ? 2 : 1); sheet(Y.m, steps(0, TAU, m), [0, 1], (a, v) => at(a, t + (0.075 * v * 0.7) / h, 1.05), (a) => [Math.cos(a), 0, Math.sin(a)], (_p, a) => rust(Math.round(a * 2) + j * 7)), sheet(Y.m, steps(0, TAU, m), [0, 1], (a, v) => at(-a, t + (0.075 * v * 0.7) / h, 1.02), (a) => [-Math.cos(a), 0, Math.sin(a)], () => IRON[0]); }
    quad(Y.m, steps(0, TAU, n).slice(0, n).map((a) => at(a, 0.04)), mul(lean, -1), IRON[0], 0.5);
  }
  if (!wood) return;
  const lit = Y.lit > 0.02;
  // what lies in it: ash and embers below, split wood on end above
  sheet(Y.m, steps(0, TAU, n), [0, 1], (a, v) => at(a, 0.62 - 0.1 * (1 - v), 0.93 * (1 - v) + 0.01), () => lean, (_p, _a, v) => (lit ? mix(hex("#7a3018"), hex("#d06a28"), v) : tone(SOOT, 1.1 + 0.4 * v)));
  for (let i = 0; i < [2, 5, 9][D]; i++) { const a = i * 2.4 + Y.ph, q = 0.35 + 0.45 * h1(i * 3.1), b = at(a, 0.42, 0.5 * q), e = along(at(a + 0.6, 1.02 + 0.3 * h1(i * 7.3), 0.75 * q), lean, 0.02); stick(Y, b, e, 0.062, 0.05, mix(WOOD[Math.floor(h1(i) * 3)], SOOT, lit ? 0.8 : 0.35), { sides: D === 2 ? 5 : 4, cut: lit ? SOOT : hex("#a08a66") }); }
  if (lit) for (let i = 0; i < [3, 7, 13][D]; i++) {
    const a = i * 2.4, q = 0.9 * Math.sqrt(i / 13), e = h1(i * 3.7 + Y.ph), f = at(a, 0.6, q), tall = r * lerp(2, 0.7, q) * (0.6 + 0.6 * e), w = r * lerp(0.3, 0.17, q) * (0.8 + 0.5 * h1(i * 7)), m = D === 2 ? 5 : 3;
    // (each tongue leans in below and is drawn away by the wind above, thin at its end)
    sheet(Y.glow, steps(0, TAU, m), D === 2 ? [0, 0.15, 0.35, 0.58, 0.8, 1] : [0, 0.3, 1], (u, v0) => { const v = clamp(v0), g = w * Math.min(1, 0.55 + 2.2 * v) * (1 - v) ** 0.75 + 0.004, b = 0.12 * tall * Math.sin(v * 4.2 + i * 1.9) * v; return [f[0] * (1 - 0.35 * v) + c[0] * 0.35 * v + Math.cos(u) * g + b, f[1] + tall * v, f[2] * (1 - 0.35 * v) + c[2] * 0.35 * v + Math.sin(u) * g * 0.6 + 0.26 * tall * v ** 1.8 + 0.4 * b]; }, (u) => [Math.cos(u), 0.2, Math.sin(u)], (_p, _u, v) => (v < 0.35 ? mix(hex("#ffdf9a"), hex("#fdb04c"), v / 0.35) : mix(hex("#fdb04c"), hex("#c9501c"), (v - 0.35) / 0.65)));
  }
}
/** A plank walk, a rung, a bar: a beam of old wood. */
export const beam = (Y: Yard, a: V3, b: V3, w: number, id: number, up: V3 = UP) => timber(Y, a, b, w, w, tone(ramp(WOOD, 0.2 + 0.6 * h1(id * 3.7)), 0.92 + 0.16 * h1(id * 7.1)), up);

const TALL = [5.1, 4.1, 4.3, 3.9];
/** Where the fire of a `firetower` burns, in its own frame: the page's smoke and light come from there. Seed 3 is cold for good. */
export const towerFire = (seed: number, _P: Params = {}): V3 | undefined => ([[0, TALL[0] + 1.35, 0], [0, 5.35, 3.75], [0, TALL[2] + 1.05, 0]] as V3[])[four(seed)];
const firetower: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, habit = four(seed), R = rng(Math.floor(seed) * 91 + 17), H = TALL[habit], blocks: Block[] = [], feet: V3[] = [], fire = towerFire(seed), skin = salted(Y.ph, habit === 1 ? undefined : fire ?? [0.2, H + 0.2, -0.3], habit === 3 ? 1 : 1.9);
  const loose = (n: number, r: number) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + Y.ph, d = r + 0.7 * h1(i * 3.3), k = 0.6 + 0.7 * h1(i * 5.7); blocks.push(block(R, [Math.cos(a) * d, 0.06, Math.sin(a) * d], [0.26 * k, 0.16 * k, 0.2 * k], frame(a * 3, 0.2, a), { skew: 0.14, corners: D ? 2 : 0, worn: 0.16, tint: R() })); } };
  /** Its top, flagged, black where embers fall. */
  const deck = (y: number, r: number, square: boolean) => sheet(Y.m, square ? steps(-1, 1, [1, 2, 5][D]) : steps(0, TAU, [8, 10, 18][D]), square ? steps(-1, 1, [1, 2, 5][D]) : [0, 0.5, 1], (u, v) => (square ? [u * r, y, v * r] : [Math.cos(u) * r * (1 - v), y, Math.sin(u) * r * (1 - v)]), () => UP, (p) => skin([p[0], p[1], p[2]], [0, 0.4, 0], false, Math.round(p[0] * 2) + 5 * Math.round(p[2] * 2)));
  if (habit === 0) {
    // square, a door above the reach of the sea and of sheep, a ladder to it; the basket stands on an iron post
    const r = (y: number) => lerp(1.62, 1.18, clamp(y / H) ** 0.85), y0 = 1.75, y1 = 3.15, x = r(y0 + 0.4);
    raised(R, Y, blocks, skin, { H, r, door: [-0.27, 0.47, y0, y1] });
    if (D) { blocks.push(block(R, [r(y1) - 0.17, y1 + 0.14, 0.1], [0.72, 0.15, 0.22], frame(Math.PI / 2, 0.02, 0), { skew: 0.04, corners: 2, worn: 0.1, tint: 0.8 }), block(R, [x - 0.12, y0 - 0.05, 0.1], [0.62, 0.09, 0.3], frame(Math.PI / 2, 0.02, 0), { skew: 0.04, corners: 2, worn: 0.1, tint: 0.7 }));
      for (let i = 0; i < 4; i++) { const z = 0.1 - 0.27 + 0.18 * i, xx = r(y0 + 0.7) - 0.17; timber(Y, [xx + 0.05, y0 + 0.04, z], [xx - 0.03, y1 - 0.02 - 0.03 * h1(i), z], 0.172, 0.04, tone(ramp(WOOD, 0.2 + 0.6 * h1(i * 5.3)), 0.95), [1, 0, 0]); } }
    else quad(Y.m, [[x + 0.02, y0, -0.26], [x + 0.02, y0, 0.46], [r(y1) + 0.03, y1, 0.46], [r(y1) + 0.03, y1, -0.26]], [1, 0, 0], tone(WOOD[0], 0.7));
    const a: V3 = [x + 0.95, -0.02, 0], b: V3 = [x + 0.03, y0 + 0.5, 0]; for (const z of [-0.17, 0.37]) stick(Y, add(a, [0, 0, z]), add(b, [0, 0, z]), 0.04, 0.034, WOOD[2]); if (D) for (const t of steps(0.1, 0.86, 6)) stick(Y, add(mix(a, b, t), [0, 0, -0.22]), add(mix(a, b, t), [0, 0, 0.42]), 0.026, 0.026, WOOD[1], { sides: 4 });
    deck(H - 0.3, r(H) - 0.36, true), stick(Y, [0, H - 0.4, 0], [0, H + 0.62, 0], 0.075, 0.055, IRON[1]); if (D) for (const s of [0, 1, 2]) { const o = azel(s * 2.1 + 0.4, 0); stick(Y, [o[0] * 0.55, H - 0.3, o[2] * 0.55], [0, H + 0.3, 0], 0.03, 0.025, IRON[2], { sides: 3 }); }
    basket(Y, [0, H + 0.6, 0], 0.56, 0.8);
    if (D) woodpile(Y, [r(0) + 0.12, 0, -1.62], [0, 0, 1], [1, 0, 0], 1.25, 0.8, WOOD[1]);
    loose(D ? 6 : 0, 2.3); for (let i = 0; i < 16; i++) { const s = (i / 16) * TAU, q = 1.7 / Math.max(Math.abs(Math.cos(s)), Math.abs(Math.sin(s))); feet.push([Math.cos(s) * q, 0, Math.sin(s) * q]); }
  } else if (habit === 1) {
    // a long pole on a post, its heavy end down, the fire hung high at the other: one lets it down to feed it
    raised(R, Y, blocks, skin, { H: 0.95, r: (y) => 1.25 - 0.22 * y, round: true }), deck(0.88, 0.85, false);
    const yaw = 0.16, top: V3 = [0, 4.05, 0], a: V3 = [-0.16, 2.35, -2.95], b: V3 = [0.12, 6.55, 3.75];
    beam(Y, [0, 0.4, 0], [0, 3.8, 0], 0.27, 1, [1, 0, 0]); for (const s of [-1, 1]) beam(Y, [s * 0.17, 3.45, 0], [s * 0.2, 4.45, 0], 0.13, 4 + s, [0, 0, 1]); stick(Y, [-0.36, 4.08, 0], [0.36, 4.08, 0], 0.045, 0.045, IRON[2]);
    if (D) for (let i = 0; i < 4; i++) { const o = azel(i * 1.571 + 0.78 + yaw, 0); beam(Y, [o[0] * 0.8, 0.84, o[2] * 0.8], [o[0] * 0.1, 2.1, o[2] * 0.1], 0.12, i + 8, o); }
    const at = (t: number): V3 => { const p = mix(a, b, t); return add(p, [0, -0.22 * Math.sin(Math.PI * t) + (top[1] + 0.2 - mix(a, b, 0.44)[1]) * Math.sin(Math.PI * t), 0]); }, k = steps(0, 1, [3, 5, 8][D]); for (let i = 0; i + 1 < k.length; i++) stick(Y, at(k[i]), at(k[i + 1]), lerp(0.125, 0.06, k[i]), lerp(0.125, 0.06, k[i + 1]), WOOD[1], i + 2 === k.length ? { cut: hex("#a08a66") } : {});
    // stones in a crate at its foot
    const w = at(0.03); for (const s of [-1, 1]) for (const q of [0, 1, 2]) { if (!D && q !== 1) continue; beam(Y, [w[0] + s * 0.34, w[1] - 0.35 - 0.24 * q, w[2] - 0.4], [w[0] + s * 0.34, w[1] - 0.35 - 0.24 * q, w[2] + 0.4], 0.1, q + s * 3), beam(Y, [w[0] - 0.4, w[1] - 0.3 - 0.24 * q, w[2] + s * 0.34], [w[0] + 0.4, w[1] - 0.3 - 0.24 * q, w[2] + s * 0.34], 0.1, q + s * 5 + 20); }
    for (let i = 0; i < [1, 4, 7][D]; i++) blocks.push(block(R, [w[0] + 0.3 * (h1(i * 3) - 0.5), w[1] - 0.68 + 0.09 * i * (D ? 1 : 3), w[2] + 0.3 * (h1(i * 5) - 0.5)], D ? [0.2, 0.14, 0.18] : [0.32, 0.3, 0.32], frame(i, 0.2, i), { skew: 0.14, corners: D ? 2 : 0, worn: 0.16, tint: R() }));
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) stick(Y, w, [w[0] + sx * 0.34, w[1] - 0.32, w[2] + sz * 0.34], 0.022, 0.022, IRON[1], { sides: 3 });
    // the basket on its three chains, a rope to pull it down by
    const f = fire!, e = at(0.985), base: V3 = [e[0], f[1] - 0.75, e[2]], R0 = 0.46; for (let i = 0; i < 3; i++) { const o = azel(i * 2.094 + 0.5, 0); stick(Y, e, add(base, [o[0] * R0 * 1.02, 0.66, o[2] * R0 * 1.02]), 0.022, 0.022, IRON[1], { sides: 3 }); }
    basket(Y, base, R0, 0.68); if (D) { const g: V3 = [0.9, 0.7, 2.75]; stick(Y, [0.92, -0.1, 2.78], [0.86, 0.85, 2.72], 0.05, 0.045, WOOD[0], { cut: WOOD[2] }); const r0 = at(0.9); let p = r0; for (const t of steps(0, 1, 6).slice(1)) { const q = add(mix(r0, g, t), [0, -0.5 * Math.sin(Math.PI * t), 0]); stick(Y, p, q, 0.018, 0.018, ROPE, { sides: 3 }), (p = q); }
      woodpile(Y, [0.5, 0, -2.3], [0, 0, 1], [1, 0, 0], 1, 0.55, WOOD[1]); }
    loose(D ? 5 : 0, 1.6); for (let i = 0; i < 12; i++) { const o = azel(i * 0.53, 0); feet.push([o[0] * 1.3, 0, o[2] * 1.3]); }
  } else if (habit === 2) {
    // round, slabs let into its wall for a stair that winds up it
    const r = (y: number) => lerp(1.95, 1.35, clamp(y / H) ** 0.8); raised(R, Y, blocks, skin, { H, r, round: true }), deck(H - 0.28, r(H) - 0.3, false);
    const n = [6, 17, 17][D]; for (let i = 0; i < n; i++) { const t = i / (n - 1), a = lerp(-0.95, 4.25, t), y = lerp(0.22, H - 0.42, t), o = azel(a, 0), q = r(y); blocks.push(block(R, [o[0] * (q + 0.2), y, o[2] * (q + 0.2)], [0.46, 0.075, D ? 0.24 : 0.5], frame(a, 0.02, 0), { skew: 0.05, corners: D ? 2 : 0, worn: 0.12, tint: 0.55 + 0.45 * R() })); }
    for (let i = 0; i < 3; i++) { const o = azel(i * 2.094 + 0.3, 0); stick(Y, [o[0] * 0.72, H - 0.3, o[2] * 0.72], [o[0] * 0.24, H + 0.42, o[2] * 0.24], 0.045, 0.04, IRON[1], { sides: 4 }); }
    basket(Y, [0, H + 0.38, 0], 0.58, 0.66);
    if (D) for (let i = 0; i < 7; i++) { const a = 2.2 + 0.05 * i; stick(Y, [Math.cos(a) * 0.95 - 0.35, H - 0.22 + 0.1 * (i % 3), Math.sin(a) * 0.95 - 0.1 * (i % 4)], [Math.cos(a) * 0.95 + 0.4, H - 0.2 + 0.1 * (i % 3), Math.sin(a) * 0.95 - 0.1 * (i % 4) + 0.1], 0.055, 0.05, WOOD[i % 3], { sides: 5, cut: hex("#a08a66") }); }
    loose(D ? 7 : 0, 2.5); for (let i = 0; i < 16; i++) { const o = azel(i * 0.393, 0); feet.push([o[0] * 2.02, 0, o[2] * 2.02]); }
  } else {
    // nobody has lit it for a lifetime: the side to the weather is down, the basket hangs over by its post
    const r = (y: number) => lerp(1.7, 1.3, clamp(y / H)), top = (p: V3) => { const u = clamp((p[0] * 0.75 + p[2] * 0.65) / 1.7 * 0.5 + 0.5); return lerp(H, 0.95, smooth(0.3, 0.8, u)) - 0.35 * h1(Math.round(p[0] * 2.1) * 3 + Math.round(p[2] * 2.1) * 7 + Y.ph); };
    raised(R, Y, blocks, skin, { H, r, top });
    // what is inside, filled with its own fall and grown over
    const fill = (x: number, z: number) => lerp(H - 1.05, -0.05, clamp((x * 0.75 + z * 0.65 + 0.75) / 2.7)) + 0.09 * Math.sin(x * 5 + z * 4);
    sheet(Y.m, steps(-1, 1, [2, 4, 9][D]), steps(-1, 1, [2, 4, 9][D]), (u, v) => [u * 1.42, fill(u * 1.42, v * 1.42), v * 1.42], () => UP, (p) => tone(D ? mix(hex("#4b4a35"), hex("#6d6749"), 0.5 + 0.5 * Math.sin(p[0] * 4 + p[2] * 3)) : mix(PALE[1], hex("#6d6749"), 0.35), mottle(p, 0.4, 2)));
    for (let i = 0; i < [3, 20, 40][D]; i++) { const x = 2.2 * (h1(i * 3.9) - 0.42), z = 2.2 * (h1(i * 6.1) - 0.42), k = 0.6 + 0.8 * h1(i * 2.7); blocks.push(block(R, [x, fill(x, z) + 0.04, z], [0.26 * k, 0.14 * k, 0.2 * k], frame(i * 2, 0.35, 0.7), { skew: 0.14, corners: 2, worn: 0.14, tint: R() })); feet.push([x + 0.25, fill(x, z), z]); }
    const b: V3 = [-0.62, H - 0.5, -0.55], e: V3 = [-0.2, H + 0.55, -0.1]; stick(Y, b, e, 0.07, 0.055, IRON[2]), basket(Y, e, 0.5, 0.7, false, norm([0.62, 0.62, 0.48]));
    for (let i = 0; i < [2, 12, 22][D]; i++) { const a = 0.72 + 1.5 * (h1(i * 3.3) - 0.5), d = 1.75 + 1.9 * h1(i * 5.1) ** 1.4, k = 0.7 + 0.8 * h1(i * 7.7); blocks.push(block(R, [Math.cos(a) * d, 0.1 * k + 0.35 * smooth(2.6, 1.7, d), Math.sin(a) * d], [0.3 * k, 0.17 * k, 0.22 * k], frame(a * 5 + i, 0.35, i), { skew: 0.12, corners: D ? 2 : 0, worn: 0.14, tint: R() })); }
    for (let i = 0; i < 22; i++) { const a = i * 0.7, d = i < 12 ? 1.85 : 2.3 + 1.2 * h1(i); feet.push([Math.cos(a) * d, 0, Math.sin(a) * d]); }
  }
  if (blocks.length) drawn(Y.m, blocks, D, H, Y.ph, { cuts: [[[1, 0, 0], 0.7, 1], [[0, 1, 0], 0.6, 2], [[0, 0, 1], 0.7, 3]], turn: 0.04, round: D === 2, at: skin });
  tufts(Y, feet, 0.24);
  return built(Y);
};

// ------------------------------------------------------------ gulls' nests

const WEED = colours("#3d3a28", "#5f5636", "#8a7a4e"),
  STRAW = colours("#8d7d55", "#b09f72", "#cdbf95"),
  LIME = hex("#e4e1d6"),
  EGG = colours("#7d7a5a", "#8f8a68", "#a29a7c");
/** A nest: weed and straw trodden into a ring, its hollow finer and paler, two or three eggs in it unless somebody sits there. */
function nest(Y: Yard, c: V3, r: number, id: number, eggs: number) {
  const D = Y.detail, e = (k: number) => h1(id * 7.3 + k * 2.9 + Y.ph);
  const K: [number, number][] = [[1.02, -0.1], [1.12, 0.16], [0.98, 0.4], [0.78, 0.5], [0.52, 0.3], [0.03, 0.22]], us = steps(0, TAU, [6, 10, 20][D]), odd = (a: number, k: number) => Math.sin(a * 3 + e(2) * 9 + k * 1.7) * 0.05 + (D === 2 ? 0.09 * (h1(((Math.round((a / TAU) * 20) + 20) % 20) * 3.7 + k * 5.3 + id) - 0.5) : 0);
  sheet(Y.m, us, steps(0, 1, 5), (a, v) => { const i = Math.min(4, Math.floor(clamp(v) * 5)), f = clamp(v) * 5 - i, w = (n: number) => (n < 5 ? odd(a, n) : 0), x = lerp(K[i][0] + w(i), K[i + 1][0] + w(i + 1), f), y = lerp(K[i][1] + 0.6 * w(i + 3), K[i + 1][1] + (i < 4 ? 0.6 * w(i + 4) : 0), f); return [c[0] + Math.cos(a) * x * r, c[1] + y * r, c[2] + Math.sin(a) * x * r]; }, (a, v) => (v < 0.5 ? [Math.cos(a), 0.4, Math.sin(a)] : UP), (p, _a, t) => tone(mix(ramp(WEED, 0.2 + 0.6 * h1(Math.round(p[0] * 17) + Math.round(p[2] * 17) * 3)), STRAW[1], smooth(0.45, 0.8, t) * 0.7), t > 0.55 ? 0.8 : 1));
  for (let i = 0; i < [0, 16, 64][D]; i++) {
    // strands go round, a few stick out and hang down
    const a = i * 2.39996 + e(1), t = h1(i * 3.3 + id), q = r * (0.72 + 0.42 * t), y = r * (0.5 - 0.42 * t * t), o = azel(a, 0), g: V3 = [-o[2], 0, o[0]], l = r * (0.35 + 0.6 * h1(i * 5.9)), wild = h1(i * 8.3 + id) > 0.8 ? 0.8 : 0.12, p = add(c, [o[0] * q * 1.06, y, o[2] * q * 1.06]), d = norm(add(add(g, mul(o, wild * (h1(i * 9.1) > 0.3 ? 1 : -0.6))), [0, 0.3 * (h1(i * 2.3) - 0.6), 0]));
    dab(Y.m, along(p, d, -l / 2), along(p, d, l / 2), norm(add(UP, o)), 0.028 * (D === 2 ? 1 : 2), norm(add(o, mul(UP, 0.7))), ramp(h1(i * 6.1) > 0.5 ? STRAW : WEED, h1(i * 4.7)), ramp(STRAW, h1(i * 7.9)), 0.4, 0.2);
  }
  if (D) for (let i = 0; i < eggs; i++) { const o = azel(i * 2.1 + e(5) * 3, 0), g = add(c, [o[0] * r * 0.2, r * 0.27, o[2] * r * 0.2]); turned(Y, g, [[0.004, 0], [0.036, 0.03], [0.034, 0.062], [0.004, 0.085]], D === 2 ? 7 : 4, (p) => tone(EGG[(i + id) % 3], h1(Math.round(p[0] * 90) + Math.round(p[1] * 90) * 3 + Math.round(p[2] * 90) * 7) > 0.7 ? 0.55 : 1.1)); }
  if (D === 2) for (let i = 0; i < 2; i++) { const o = azel(e(i + 8) * TAU, 0), p = add(c, [o[0] * r * 1.1, 0.05 + 0.1 * e(i), o[2] * r * 1.1]); dab(Y.m, p, along(p, norm([o[0], 0.3, o[2]]), 0.13), norm(cross(o, UP)), 0.035, norm(add(UP, o)), hex("#dcdad2"), hex("#f0eee6"), 0.5, 0); }
}
/** A gull on its nest, or standing (`legs` m high), looking along `yaw`. */
function gull(Y: Yard, c: V3, yaw: number, legs: number) {
  const D = Y.detail, d = azel(yaw, 0), s: V3 = [-d[2], 0, d[0]], b = add(c, [0, 0.11 + legs, 0]), P = (x: number, y: number, z: number): V3 => add(along(b, d, x, s, z), [0, y, 0]), lift = legs ? 0.2 : 0.06, white = hex("#efeee8"), grey = hex("#8f979e"), black = hex("#2c2d30");
  // the body from the tail to the neck, white, grey over its back
  const K: [number, number, number, number][] = [[-0.3, -0.03, 0.03, 0.012], [-0.17, -0.005, 0.075, 0.05], [-0.02, 0, 0.1, 0.085], [0.12, 0.03, 0.082, 0.082], [0.19, 0.1, 0.05, 0.052], [0.22, 0.17, 0.047, 0.05], [0.25, 0.215, 0.012, 0.014]], n = [4, 6, 9][D], us = D ? K.map((_, i) => i / 6) : [0, 0.34, 0.66, 1];
  sheet(Y.m, us, steps(0, TAU, n), (u, v) => { const k = clamp(u) * 6, i = Math.min(5, Math.floor(k)), f = k - i, q = [0, 1, 2, 3].map((j) => lerp(K[i][j], K[i + 1][j], f)); return P(q[0], q[1] + Math.sin(v) * q[3] + lift * (q[0] - 0.05), Math.cos(v) * q[2]); }, (_u, v) => add(mul(s, Math.cos(v)), mul(UP, Math.sin(v))), (_p, u, v) => (u < 0.62 && Math.sin(v) > 0.05 ? grey : tone(white, Math.sin(v) < -0.3 ? 0.88 : 1)));
  // wings folded along it, their black ends crossed over the tail
  for (const q of [-1, 1]) { const a = P(0.12, 0.05 + lift * 0.1, q * 0.085), e = P(-0.2, 0.045 - lift * 0.2, q * 0.06), t = P(-0.4, 0.02 - lift * 0.35, -q * 0.012); dab(Y.m, a, e, UP, 0.1, norm(add(mul(s, q), [0, 0.6, 0])), tone(grey, 1.05), tone(grey, 0.92), 0.4, 1), dab(Y.m, P(-0.14, 0.05 - lift * 0.2, q * 0.06), t, UP, 0.05, norm(add(mul(s, q), [0, 0.8, 0])), black, black, 1, 0); }
  const h = P(0.262, 0.185 + lift * 0.2, 0); stick(Y, h, along(h, d, 0.075, UP, -0.012), 0.014, 0.004, hex("#d7a93a"), { sides: 3 });
  if (D === 2) for (const q of [-1, 1]) { const e = P(0.238, 0.196 + lift * 0.19, q * 0.041); quad(Y.m, [along(e, d, -0.008), along(e, UP, 0.009), along(e, d, 0.008), along(e, UP, -0.009)], mul(s, q), black, 1); }
  if (legs) for (const q of [-0.035, 0.035]) stick(Y, P(-0.02, -0.06, q), P(0, -0.11 - legs, q), 0.008, 0.008, hex("#b98a7c"), { sides: 3 });
}
interface Shelf { z: number; y: number; long: number; out: number; nests: [number, number][] }
const SHELVES: Shelf[][] = [
  [{ z: 0, y: 0, long: 5.4, out: 0.85, nests: [[-2.15, 0.36], [-1.2, 0.3], [-0.5, 0.45], [0.95, 0.34], [2, 0.42]] }],
  [{ z: 0.8, y: 0, long: 3, out: 0.8, nests: [[-0.95, 0.36], [0.05, 0.42], [0.9, 0.3]] }, { z: -0.9, y: 1.7, long: 2.3, out: 0.7, nests: [[-0.55, 0.3], [0.45, 0.36]] }],
];
/** Nests: on ledges of a rock wall (0, 1: the wall stands at x 0, the ledge is let 1 m into it), in the turf at the edge (2), on a stone (3). `gulls` 1: with birds on them and beside them. */
const gullnests: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, habit = four(seed), R = rng(Math.floor(seed) * 57 + 9), birds = Number(P.gulls ?? 0) > 0, blocks: Block[] = [], rock = stoneOf(P.tint), all: { p: V3; r: number }[] = [], up = habit < 2 ? 4 : 0;
  /** White below where they sit, run down the rock, thinner the lower. */
  const skin: Skin = (p, n, shut, k, b) => {
    const t = b?.tint ?? h1(k); let c = mix(tone(ramp(rock, clamp(0.36 + 0.5 * (t - 0.5) + 0.16 * n[1] + 0.22 * Math.sin(p[1] * 6.3 + 0.7 * Math.sin(p[2] * 2.1)) - (shut ? 0.3 : 0))), 0.7 * mottle(p, 0.35, Y.ph)), hex("#74725f"), 0.32 + 0.25 * Math.sin(p[2] * 4.1 + p[0] * 2 + Y.ph) * Math.sin(p[1] * 1.7)), w = 0;
    for (const q of all) { const y = q.p[1] - p[1], z = Math.abs(p[2] - q.p[2] - 0.07 * Math.sin(y * 5 + q.p[2] * 9)); if (y > -0.12) w = Math.max(w, smooth(q.r * (1.15 - 0.25 * y), q.r * 0.25, z) * smooth(1.7, 0.1, y) * (0.55 + 0.45 * Math.sin(p[2] * 31 + q.p[2] * 7))); }
    c = mix(c, GREY, 0.3 * smooth(0.2, 0.6, Math.sin(p[0] * 3.3 + p[1] * 2.7 + Y.ph) * Math.sin(p[2] * 3.7 - p[1] * 2.3))); return mix(c, LIME, 0.95 * clamp(1.2 * w));
  };
  const feet: V3[] = [];
  if (habit < 2) {
    for (const S of SHELVES[habit]) {
      S.nests.forEach(([z, x]) => all.push({ p: [x, up + S.y, S.z + z], r: 0.27 }));
      // level beds, broken across at other places in each, the lower the farther back in the wall
      const B = [2, 4, 5][D], e = (k: number) => h1(k * 3.7 + S.y * 5.1 + Y.ph);
      for (let j = 0, y = up + S.y; j < B; j++) {
        const t = j / B, h = ([0.75, 0.42, 0.34][D]) * (0.6 + 0.8 * e(j + 3)), n = Math.max(1, Math.round((S.long / 1.5) * (1 - 0.35 * t) + e(j) - 0.4)), half = (S.long / 2) * (1 - 0.4 * t ** 1.3), z0 = S.z - half * (0.9 + 0.2 * e(j + 11)), z1 = S.z + half * (0.9 + 0.2 * e(j + 17)), cut = steps(0, 1, n).map((v, i) => lerp(z0, z1, i && i < n ? v + (0.5 / n) * (e(i * 5 + j) - 0.5) : v));
        for (let i = 0; i < n; i++) {
          const o = S.out * (j ? (1 - 0.95 * t ** 1.2) * (0.72 + 0.5 * e(i * 7 + j * 3)) : 0.92 + 0.2 * e(i * 7)), w = cut[i + 1] - cut[i], b = block(R, [(o - 1) / 2, y - h / 2, (cut[i] + cut[i + 1]) / 2], [(o + 1) / 2, h / 2, w / 2 + 0.02], frame(0.12 * (e(i + j * 5) - 0.5), 0.02, i * 2), { skew: 0.1, corners: D ? 3 : 0, bite: 0.88, worn: 0.12, tint: R() });
          if (!j) b.planes[3] = [UP, y - 0.02 * (i % 2)]; blocks.push(b);
          // white run down its front below the nests
          const [f, d] = b.planes[1], front = (z: number, v: number): V3 => [(d - f[1] * v - f[2] * z) / f[0] + 0.03, v, z];
          if (D && j < 4) for (const q of all) for (let k = 0; k < [0, 3, 9][D]; k++) {
            const z = q.p[2] + 0.5 * (h1(k * 3.3 + q.p[2] * 7) - 0.5) * (1 - 0.15 * j), l = h1(k * 5.1 + q.p[2] * 3), ends = l < 0.25 * (j + 1); if (q.p[1] < y - 2 || q.p[1] > y + 1.7 || z < cut[i] + 0.1 || z > cut[i + 1] - 0.1 || l < 0.25 * j) continue;
            const v0 = y - 0.02 - 0.05 * h1(k * 7 + j), v1 = y - h * (ends ? 0.35 + 0.5 * h1(k * 2.3) : 0.93), w = (D === 2 ? 0.026 : 0.05) * (1 - 0.18 * j) * (0.5 + 1.2 * h1(k * 9.1)), c = mix(LIME, rock[1], 0.42 + 0.35 * h1(k * 4.3)), faint = mix(c, tone(rock[1], 0.85), 0.55), m = lerp(v0, v1, 0.45), zm = z + 0.02 * (h1(k + j) - 0.5);
            quad(Y.m, [front(z - 0.5 * w, v0), front(z + 0.6 * w, v0), front(zm + w, m), front(zm - 0.9 * w, m)], f, [faint, faint, c, c]), quad(Y.m, [front(zm - 0.9 * w, m), front(zm + w, m), front(zm + (ends ? 0.05 : 0.55) * w, v1), front(zm - (ends ? 0.05 : 0.6) * w, v1)], f, [c, c, faint, faint]);
          }
          // (what overhangs is seen from the water)
          quad(Y.m, [[-0.9, y - h * 0.97, cut[i] + 0.05], [o - 0.07, y - h * 0.97, cut[i] + 0.05], [o - 0.07, y - h * 0.97, cut[i + 1] - 0.05], [-0.9, y - h * 0.97, cut[i + 1] - 0.05]], [0, -1, 0], tone(rock[1], 0.55), 0.4);
        }
        y -= h * 0.96;
      }
      for (let i = 0; i < (D ? 4 : 0); i++) feet.push([0.12, up + S.y, S.z + S.long * (h1(i * 4.7) - 0.5) * 0.9]);
    }
  } else if (habit === 2) {
    for (const [x, z] of [[-0.35, -1.15], [0.45, 0.1], [-0.55, 1.05]]) all.push({ p: [x, 0, z], r: 0.3 });
    for (const [x, z] of [[0.95, 1.2], [1.15, -0.6], [-1.2, 0.05], [-0.95, -1.9], [0.2, 1.75], [0.5, -1.1]]) blocks.push(block(R, [x + 0.2 * (R() - 0.5), 0.03, z + 0.2 * (R() - 0.5)], [0.2 * r_(R, 0.6, 1.5), 0.11, 0.17], frame(R() * 3, 0.15, R() * 6), { skew: 0.14, corners: D ? 3 : 0, worn: 0.2, tint: R() }));
    for (let i = 0; i < 34; i++) { const q = all[i % 3].p, a = i * 2.4, d = i < 24 ? 0.36 + 0.16 * h1(i) : 0.7 + 0.7 * h1(i); feet.push([q[0] + Math.cos(a) * d, 0, q[2] + Math.sin(a) * d]); }
  } else {
    // a stone they have always used, white over its head
    const lay = (c: V3, half: V3, yaw: number, tint: number, top?: number) => { const b = block(R, c, half, frame(yaw, 0.05, yaw * 3), { skew: 0.15, corners: D ? 5 : 1, bite: 0.8, worn: 0.16, tint }); if (top) b.planes[3] = [norm([0.05, 1, -0.04]), top]; blocks.push(b); };
    lay([0.02, 0.18, 0.05], [0.86, 0.36, 1.12], 0.25, 0.35), lay([-0.05, 0.66, 0.25], [0.68, 0.22, 0.74], 0.45, 0.7), lay([-0.2, 0.6, -0.72], [0.46, 0.2, 0.34], 0.1, 0.5), lay([0.02, 0.92, 0.2], [0.5, 0.14, 0.52], 0.2, 0.55, 1.01), lay([0.8, 0.1, 0.8], [0.42, 0.3, 0.36], 1, 0.3), lay([-0.5, 0.08, -1.35], [0.34, 0.24, 0.3], 2, 0.7);
    all.push({ p: [0.05, 1, 0.12], r: 0.31 }, { p: [1.15, 0, -0.6], r: 0.28 }); for (let i = 0; i < 26; i++) { const a = i * 2.4, d = i % 2 ? 0.95 + 0.35 * h1(i) : 0.36; feet.push(i % 2 ? [Math.cos(a) * d, 0, Math.sin(a) * d * 1.25] : [1.15 + Math.cos(a) * d, 0, -0.6 + Math.sin(a) * d]); }
  }
  drawn(Y.m, blocks, D, habit < 2 ? 30 : 1.2, Y.ph, { cuts: [[[1, 0.2, 0], 0.55, 1], [[0, 1, 0.1], 0.3, 2], [[0, 0.15, 1], 0.42, 3]], turn: 0.09, round: D > 0, at: skin });
  all.forEach((q, i) => { const sits = birds && i % 3 !== 1; nest(Y, q.p, q.r, i + seed * 5, sits ? 0 : 2 + (i % 2)); if (sits) gull(Y, add(q.p, [0, 0.03, 0]), (i % 2 ? 1 : -1) * (1.35 + 0.9 * (h1(i * 5.7 + Y.ph) - 0.5)), 0); });
  if (birds) { const q = all[1].p; gull(Y, habit < 2 ? add(q, [0.12, 0, 0.5]) : habit === 2 ? [1.05, 0, -0.75] : [0.72, 0.39, 0.72], 1.15, 0.1); }
  // grass, and sea pinks among it
  tufts(Y, feet, habit < 2 ? 0.16 : 0.26);
  if (D && habit >= 2) for (let i = 0; i < (D === 2 ? 44 : 14); i++) { const q = feet[(i * 5) % feet.length], a = i * 2.4, b: V3 = [q[0] + 0.13 * Math.cos(a), 0.02, q[2] + 0.13 * Math.sin(a)], e = add(b, [0.03 * Math.cos(a * 3), 0.16 + 0.1 * h1(i), 0.03 * Math.sin(a * 3)]); stick(Y, b, e, 0.004, 0.004, hex("#6f7a4a"), { sides: 3 }), turned(Y, along(e, UP, -0.015), [[0.004, 0], [0.026, 0.014], [0.02, 0.032], [0.003, 0.038]], 5, () => tone(hex("#c98aa0"), 0.85 + 0.3 * h1(i * 7))); }
  if (up) for (const m of [Y.m, Y.leaf]) for (let i = 1; i < m.pos.length; i += 3) m.pos[i] -= up;
  return built(Y, [0, 0], 0);
};

export const HEADLAND_BUDGET: Record<string, number[]> = { firetower: [400, 2600, 25500], gullnests: [600, 3000, 9000] };
export const HEADLAND: Record<string, Model> = { firetower, gullnests };
