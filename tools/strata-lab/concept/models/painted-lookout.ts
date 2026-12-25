// Small things at the end of a climb, where one looks over the land: somebody was here before. The land is seen toward +x.
import { UP, along, clamp, cross, hex, lerp, mix, norm, rng, smooth, tone, type V3 } from "./mesh";
import { TAU, azel } from "./painted";
import { drawn } from "./painted-cold";
import { built, sheet, stick, yard, type Yard } from "./painted-homes";
import { colours, h1, r_ } from "./painted-kit";
import { block, frame, type Block } from "./painted-rocks";
import { tufts, weathered } from "./painted-wayside";
import type { Model } from "./types";

const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
/** Old cloth: what the sun has left of its colour. */
const CLOTH = colours("#a3685a", "#7d8a93", "#c0b59d", "#b0925f");

/**
 * A wall of dry stone along a line (`at`: 0 to 1 of its `L` metres): longer stones below, its top cut to `high`, uneven; its blocks go into `blocks`.
 * `size` 1: stones a hand can lift; `gap`: where a door or a window is (metres along it, height). `feet` gathers where grass may grow.
 */
export function drystone(R: () => number, Y: Yard, blocks: Block[], at: (s: number) => V3, L: number, high: (s: number) => number, thick: number, o: { size?: number; feet?: V3[]; gap?: (s: number, y: number) => boolean; from?: number } = {}) {
  const D = Y.detail, k = o.size ?? 1, row = [0.52, 0.3, 0.235][D] * k, long = [1.1, 0.62, 0.46][D] * k;
  for (let j = 0, y = o.from ?? -0.12; y < 2.6; j++) {
    const h = row * (0.82 + 0.36 * h1(j * 3.7 + Y.ph));
    for (let s = -long * h1(j * 5.1 + Y.ph) * 0.7; s < L; ) {
      const w = long * (0.65 + 0.75 * h1(j * 7.3 + s * 2.9 + Y.ph)), a = Math.max(0, s), b = Math.min(L, s + w), q = (a + b) / 2;
      s += w;
      if (b - a < 0.12) continue;
      // (the last course is cut to where the wall ends)
      const t = Math.min(h, high(q / L) - y); if (t < 0.4 * h || o.gap?.(q, y + t / 2)) continue;
      const p = at(q / L), e = at(clamp(q / L + 0.02)), f = at(clamp(q / L - 0.02)), e2 = h1(j * 1.9 + s * 3.3 + Y.ph);
      blocks.push(block(R, [p[0], y + t / 2, p[2]], [((b - a) / 2) * 0.985, (t / 2) * (0.96 + 0.1 * e2), (thick / 2) * (0.86 + 0.26 * e2) * (1 - 0.1 * (y / 2))], frame(Math.atan2(e[2] - f[2], e[0] - f[0]), 0.03, R() * TAU), { skew: 0.09, corners: D ? 2 : 0, bite: 0.88, worn: 0.1, tint: R() }));
    }
    y += h * 0.97;
  }
  if (o.feet) for (const s of steps(0, 1, Math.round(L))) o.feet.push(along(at(s), [1, 0, 0], thick * 0.6 * (h1(s * 9) > 0.5 ? 1 : -1)));
}

const lookout: Model = (seed, P) => {
  const Y = yard(seed, P), R = rng(Math.floor(seed) * 613 + 11), D = Y.detail, habit = ((Math.floor(seed) % 4) + 4) % 4, blocks: Block[] = [], paint = weathered(Y.ph, 0.35), feet: V3[] = [],
    // a stone laid down: middle, half sizes, turned; none quite true
    lay = (c: V3, half: V3, yaw: number, o: { dip?: number; way?: number; skew?: number; worn?: number; corners?: number } = {}) => blocks.push(block(R, c, half, frame(yaw, o.dip ?? 0.03, o.way ?? R() * TAU), { skew: o.skew ?? 0.09, corners: D ? (o.corners ?? 2) : 0, bite: 0.88, worn: o.worn ?? 0.1, tint: R() })),
    wall = (at: (s: number) => V3, L: number, high: (s: number) => number, thick: number) => drystone(R, Y, blocks, at, L, high, thick, { feet }),
    /** A long strip of old cloth, tied at `a`, that the wind takes along `d`; it runs out into threads. */
    cloth = (a: V3, d: V3, w: number, l: number, i: number) => {
      const c = mix(CLOTH[i % CLOTH.length], hex("#b9b0a0"), 0.25 * h1(i * 3 + Y.ph)), side = norm(cross(d, UP)), at = (u: number, v: number): V3 => { const p = along(a, d, l * v * (0.72 + 0.12 * Math.sin(v * 4 + i)), UP, -l * (0.12 * v + 0.55 * v * v)); return along(p, UP, u * w * 0.5 * (0.35 + 0.65 * smooth(0, 0.25, v)) * (1 - 0.25 * v), side, 0.09 * l * Math.sin(v * 7 + i * 2 + u) * v); };
      sheet(Y.leaf, steps(-1, 1, [1, 1, 3][D]), steps(0, 1, [2, 4, 9][D]), at, () => side, (_p, u, v) => tone(c, 1.03 - 0.16 * v + 0.05 * Math.sin(u * 5 + i)), { wind: (_u, v) => 0.8 * v, skip: (u, v) => D === 2 && v > 0.68 + 0.3 * h1(Math.round(u * 1.5) * 3.3 + i * 7) });
    },
    /** A bench of one stone: seat at sitting height, long along z, worn hollow by those who sat there. */
    bench = (x: number, z: number, long: number, yaw = Math.PI / 2) => {
      const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
      for (const e of [-0.62, 0.58]) lay([x + c * long * 0.5 * e, 0.1, z + s * long * 0.5 * e], [0.17, 0.2, 0.2], yaw + 0.2 * e, { skew: 0.12 });
      lay([x, 0.36, z], [long / 2, 0.13, 0.29], yaw, { dip: 0.02, skew: 0.1, worn: 0.2, corners: 4 });
      if (habit === 1) lay([x + 0.62, 0.02, z + 0.2], [0.42, 0.07, 0.27], yaw + 0.15, { skew: 0.16, worn: 0.2, corners: 4 });
      feet.push([x - 0.3, 0, z - long * 0.4], [x - 0.3, 0, z + long * 0.3], [x + 0.25, 0, z - long * 0.5]);
    };
  if (habit === 0) {
    // a heap that everybody added a stone to, about a crooked pole; what cloth is left on it blows out to one side
    const H = 1.25, W = 0.95, rows = [3, 5, 7][D];
    lay([0, 0.34, 0], [0.42, 0.5, 0.42], 0.4), lay([0.05, 0.85, 0.02], [0.2, 0.3, 0.2], 1);
    for (let j = 0; j < rows; j++) for (let i = 0, t = j / rows, r = W * (1 - 0.8 * t ** 0.9), n = Math.max(3, Math.round((TAU * r) / [0.9, 0.52, 0.36][D])); i < n; i++) {
      const a = ((i + 0.5 * (j % 2) + 0.3 * R()) / n) * TAU, k = [1.35, 1.1, 1][D] * r_(R, 0.62, 1.38), o = azel(a, 0), out = 0.86 + 0.16 * (R() - 0.5);
      lay([o[0] * r * out, H * t + 0.06 + 0.05 * R(), o[2] * r * out], [0.2 * k, 0.1 * k, 0.16 * k], a + 1.57 + 1.1 * (R() - 0.5), { dip: 0.22, way: a + Math.PI, skew: 0.16 });
    }
    for (let i = 0; i < (D ? 5 : 2); i++) { const a = i * 2.1 + Y.ph, d = 1.25 + 0.5 * h1(i + Y.ph); lay([Math.cos(a) * d, 0.04, Math.sin(a) * d], [0.15, 0.1, 0.12], a, { skew: 0.18 }); }
    const wood = hex("#7f7567"), pole: V3[] = [[0.02, 0.6, 0], [0.1, 1.7, 0.05], [0.07, 2.6, 0.13], [0.2, 3.55, 0.1]];
    for (let i = 0; i < 3; i++) stick(Y, pole[i], pole[i + 1], 0.055 - 0.011 * i, 0.044 - 0.011 * i, tone(wood, 0.95 + 0.06 * i), { cut: hex("#a59a86") });
    const wind = norm([0.25, 0, 1]);
    [[3.42, 0.2, 1.7], [3.1, 0.16, 1.15], [2.72, 0.24, 1.35], [2.2, 0.13, 0.8]].forEach(([y, w, l], i) => cloth([lerp(0.07, 0.2, (y - 2.2) / 1.3), y, 0.12], norm([wind[0] + 0.25 * (h1(i * 3.3) - 0.5), 0, wind[2]]), w, l, i + Math.floor(seed)));
    feet.push(...steps(0, 6, 6).map((i) => azel(i * 0.95, 0)));
  } else if (habit === 1) bench(0, 0, 2.05);
  else if (habit === 2) {
    // room for one out of the rain: three walls, a roof of two slabs held down by stones, a seat at the back
    const back = 1.62, front = 1.86, wide = 1.05, deep = 1.25;
    const U = (s: number): V3 => { const l = 2 * deep + 2 * wide, d = s * l; return d < deep ? [deep / 2 - d, 0, -wide] : d < deep + 2 * wide ? [-deep / 2, 0, -wide + d - deep] : [-deep / 2 + d - deep - 2 * wide, 0, wide]; };
    wall(U, 2 * deep + 2 * wide, (s) => { const x = U(s)[0]; return lerp(back, front, (x + deep / 2) / deep) + 0.05; }, 0.44);
    const dip = Math.atan2(front - back, deep), roof = (z: number, half: number, up: number) => lay([0.06, (back + front) / 2 + 0.075 + up, z], [deep / 2 + 0.42, 0.065, half], 0, { dip, way: Math.PI, skew: 0.05, worn: 0.12, corners: 3 });
    roof(-0.62, 0.74, 0), roof(0.66, 0.74, 0.05);
    if (D) for (const [x, z, k] of [[-0.3, -0.95, 1], [0.35, 1.05, 1.1], [-0.42, 0.5, 0.8]]) lay([x, lerp(back, front, (x + deep / 2) / deep) + 0.23, z], [0.17 * k, 0.09 * k, 0.13 * k], z * 3, { skew: 0.16 });
    lay([-0.22, 0.22, 0], [0.24, 0.22, 0.74], 0, { skew: 0.05, worn: 0.15 });
  } else {
    // a low wall bent about a seat, against the wind; a stick that someone left
    const r = 1.55, arc = 2.5, at = (s: number): V3 => { const a = Math.PI + arc * (s - 0.5); return [Math.cos(a) * r + 0.45, 0, Math.sin(a) * r]; };
    wall(at, r * arc, (s) => Math.min(1.16, 1.05 * smooth(-0.06, 0.16, s) * smooth(1.02, 0.72, s) + 0.24 + 0.05 * Math.sin(s * 9 + Y.ph)), 0.46);
    bench(-0.45, 0.08, 1.35, Math.PI / 2 + 0.12);
    if (D) stick(Y, [-0.06, 0, -0.9], [-0.44, 1.36, -1], 0.021, 0.017, hex("#8a6a48"), { cut: hex("#b59a74") });
  }
  drawn(Y.m, blocks, D, 1.4, Y.ph, { cuts: [[[1, 0, 0], 0.55, 1], [[0, 1, 0], 0.5, 2], [[0, 0, 1], 0.55, 3]], turn: 0.04, round: D === 2 || habit === 1, at: paint });
  tufts(Y, feet, 0.2);
  return built(Y);
};
export const LOOKOUT_BUDGET: Record<string, number[]> = { lookout: [400, 1500, 8500] };
export const LOOKOUT: Record<string, Model> = { lookout };
