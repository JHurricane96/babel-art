// The misty moor, made to be painted: the great stones that people long gone have set up, one by one for a ring or a row, and a pair with
// a third laid over it. Smaller ones, chambers and fallen ones: `standing` (painted-wayside.ts).
import { add, along, cross, dot, hex, lerp, mix, mul, norm, rng, smooth, tone, type V3 } from "./mesh";
import { azel } from "./painted";
import { drawn } from "./painted-cold";
import { built, yard } from "./painted-homes";
import { chunk, colours, h1, habitOf, r_, type Rand } from "./painted-kit";
import { block, frame, type Block } from "./painted-rocks";
import type { Model } from "./types";
import { tufts, weathered } from "./painted-wayside";

/** Slate grey, a little violet, as they stand against a pale sky. */
const STONE = colours("#4e4d55", "#6b6a70", "#8b8886"),
  MOSS = hex("#5d6a35");
/** A stone set on end in the ground: `w` half its width (along z), `t` half its thickness. Its top is broken off by `cuts`, each a direction (z, y) and how far from its middle, a share of its height. */
function raised(R: Rand, x: number, z: number, h: number, w: number, t: number, yaw: number, dip: number, way: number, cuts: [number, number, number][], waist = 0): Block {
  const f = frame(yaw, dip, way),
    b = block(R, [x, h * 0.42, z], [t, h * 0.58, w], f, { skew: 0.07, corners: 6, bite: 0.88, worn: 0.3, tint: R() }),
    c = b.c;
  for (const [cz, cy, d] of cuts) {
    const n = norm(add(mul(f[2], cz), mul(f[1], cy)));
    b.planes.push([n, dot(n, c) + d * h]);
  }
  // drawn in toward its foot, where the ground has worn it
  if (waist) for (const s of [-1, 1]) { const n = norm(along(mul(f[2], s), f[1], -waist)); b.planes.push([n, dot(n, c) + w * 1.02]); }
  return b;
}
function finish(seed: number, P: Record<string, unknown>, blocks: Block[], h: number, feet: [V3, number][]) {
  const Y = yard(seed, P as never),
    grain = norm([0.1, 0.25, 1]),
    own = weathered(Y.ph, 0.9, STONE);
  drawn(Y.m, blocks, Y.detail, h * 0.5, Y.ph, {
    cuts: [[grain, 0.17 * h, Y.ph], [norm(cross(grain, [1, 0, 0])), 0.3 * h, Y.ph + 1], [norm(cross(grain, [0, 1, 0])), 0.4 * h, Y.ph + 2]],
    turn: 0.05,
    round: Y.detail > 0,
    // moss on the side away from the sun, and creeping up from the ground
    at: (p, n, shut, k, b) => mix(own(p, n, shut, k, b), tone(MOSS, 0.85 + 0.3 * h1(k)), 0.75 * smooth(0.34, 0.02, p[1] / h + 0.12 * Math.sin(p[2] * 3.1 + Y.ph) - 0.14 * n[2])),
  });
  for (const [c, r] of feet) {
    if (Y.detail) for (let i = 0; i < [0, 3, 7][Y.detail]; i++) { const a = i * 0.9 + Y.ph + c[2], q = r * r_(rng(i + 3), 0.16, 0.3); chunk(Y.m, along(c, azel(a, 0), r * 1.05, [0, 1, 0], q * 0.2), [q, q * 0.7, q], i * 2.3 + c[2] + Y.ph, mix(STONE[i % 3], MOSS, 0.3), Y.detail === 1); }
    tufts(Y, Array.from({ length: 6 }, (_, i) => along(c, azel(i * 1.05 + Y.ph, 0), r * 0.95)), 0.42);
  }
  return built(Y);
}
/** One great stone, 3 to 5.5 m, broad to +x: a blade (0, 3), one with shoulders (1, 4), a slab (2, 5). */
const menhir: Model = (seed, P) => {
  const R = rng(seed * 733 + 19),
    habit = habitOf(seed),
    h = P.h === undefined ? [5.3, 3.9, 3.3, 4.6, 4.4, 3][habit] * r_(R, 0.93, 1.07) : Number(P.h),
    e = () => r_(R, -0.04, 0.04),
    yaw = r_(R, -0.12, 0.12),
    b = [
      () => raised(R, 0, 0, h, h * 0.15, h * 0.08, yaw, 0.05, 2, [[1, 0.24, 0.13 + e() * 0.3], [-1, 0.36, 0.2], [0.75, 1, 0.5]]), // tall, drawn to a point off its middle
      () => raised(R, 0, 0, h, h * 0.23, h * 0.13, yaw, 0.04, 4, [[1, 0.8, 0.41], [-1, 0.5, 0.33], [0.2, 1, 0.56]], 0.14), // broad above, narrow at its foot
      () => raised(R, 0, 0, h, h * 0.36, h * 0.11, yaw, 0.06, 1, [[-0.35, 1, 0.5], [1, 0.5, 0.43]]), // a slab, its top aslant
      () => raised(R, 0, 0, h, h * 0.17, h * 0.1, yaw, 0.2, 1.3, [[-1, 0.3, 0.17], [1, 0.7, 0.36]]), // leaning
      () => raised(R, 0, 0, h, h * 0.21, h * 0.15, yaw, 0.05, 5, [[-1, 1, 0.47], [1, 0.6, 0.36], [0, 1, 0.55]], 0.1),
      () => raised(R, 0, 0, h, h * 0.42, h * 0.13, yaw, 0.09, 1.7, [[0.5, 1, 0.5], [-1, 0.4, 0.42], [0.1, 1, 0.54]]),
    ][habit]();
  return finish(seed, P, [b], h, [[[0, 0, 0], h * [0.15, 0.2, 0.3, 0.17, 0.2, 0.34][habit]]]);
};
/** Two of them with a third laid across, to go through along x: 2 m wide, 3.9 m high within. */
const trilithon: Model = (seed, P) => {
  const R = rng(seed * 397 + 11),
    h = P.h === undefined ? r_(R, 4.1, 4.6) : Number(P.h),
    s = h / 4.3,
    level: [number, number, number][] = [[0, 1, 0.53]],
    two = [-1, 1].map((q) => raised(R, 0.05 * q * s, q * 1.72 * s, h, 0.66 * s * r_(R, 0.92, 1.1), 0.48 * s, 0.06 * q, 0.025, q > 0 ? 4.4 : 1.6, level)),
    over = block(R, [0, h * 0.95 + 0.36 * s, 0.08 * s], [0.56 * s, 0.42 * s, 2.72 * s], frame(0.03, 0.035, 1.5 + (seed % 2) * 3), { skew: 0.08, corners: 6, bite: 0.88, worn: 0.26, tint: R() });
  return finish(seed, P, [...two, over], h, [-1, 1].map((q) => [[0, 0, q * 1.72 * s], 0.62 * s]));
};

/** Great slabs laid flat from pier to pier, the piers stacked of blocks without mortar: over a brook, along x, `span` m long (8), its ends at y = 0 as those of `plankbridge` are, its feet
 * 2.2 m down. Broad and level (0, 3), narrow with a sagging slab (1, 4), broad with a kerb of stones along one side (2, 5). */
const stonebridge: Model = (seed, P) => {
  const Y = yard(seed, P),
    R = rng(seed * 617 + 5),
    habit = habitOf(seed),
    L = Number(P.span ?? 8),
    wide = [1.9, 1.35, 1.8, 2.1, 1.45, 1.7][habit],
    n = Math.max(2, Math.round(L / [3, 2.5, 3.4, 2.8, 2.6, 3.1][habit])),
    // (stones are cut off at the ground: so it is built on it, and let down)
    UPON = 2.3,
    blocks: Block[] = [],
    e = (a: number) => r_(R, -a, a),
    // where one slab ends and the next begins: no two are as long
    xs = Array.from({ length: n + 1 }, (_, i) => -L / 2 + (L * i) / n + (i % n ? e(0.12 * (L / n)) : 0)),
    lay = (c: V3, half: V3, yaw: number, dip = 0, way = 0, skew = 0.05) => void blocks.push(block(R, [c[0], c[1] + UPON, c[2]], half, frame(yaw, dip, way), { skew, corners: 5, bite: 0.9, worn: 0.3, tint: R() }));
  for (let i = 0; i < n; i++) {
    const [a, b] = [xs[i] - (i ? 0.02 : 0.35), xs[i + 1] + (i === n - 1 ? 0.35 : 0.02)],
      thick = r_(R, 0.15, 0.2),
      low = habit % 3 === 1 && i === 1 ? 0.06 : 0;
    lay([(a + b) / 2, -thick - low + e(0.012), e(0.06)], [(b - a) / 2 - 0.015, thick, (wide / 2) * r_(R, 0.94, 1.06)], e(0.025), low ? e(0.03) : e(0.006), e(0.012));
  }
  // the piers, broader below; the last ones stand in the banks
  for (let i = 0; i <= n; i++) {
    const bank = i % n === 0,
      x = xs[i] + (bank ? (i ? 0.22 : -0.22) : 0);
    for (let y = -0.38, j = 0; y > -2.2; j++) {
      const h = r_(R, 0.15, 0.23), q = (bank ? 0.55 : 0.42) + 0.05 * j, w = (wide / 2) * (0.96 + 0.05 * j);
      // one stone right across, or two beside each other, turn about
      if (j % 2) lay([x + e(0.04), y - h, e(0.05)], [q, h + 0.01, w], e(0.06), e(0.02));
      else { const at = e(0.3) * w; lay([x + e(0.05), y - h, (at + w) / 2], [q * r_(R, 0.9, 1.05), h + 0.01, (w - at) / 2 - 0.01], e(0.08), e(0.03)), lay([x + e(0.05), y - h, (at - w) / 2], [q * r_(R, 0.9, 1.05), h + 0.01, (w + at) / 2 - 0.01], e(0.08), e(0.03)); }
      y -= 2 * h;
    }
  }
  if (habit % 3 === 2) for (let i = 0, k = Math.round(L / 1.25); i < k; i++) { const h = r_(R, 0.13, 0.22); lay([lerp(-L / 2, L / 2, (i + 0.5) / k) + e(0.12), h - 0.02, wide / 2 - 0.14], [(L / k) * r_(R, 0.3, 0.44), h, 0.12], e(0.1), e(0.05)); }
  const own = weathered(Y.ph, 0.9, STONE);
  drawn(Y.m, blocks, Y.detail, 1.1, Y.ph, {
    cuts: [[[0.1, 0.97, 0.2], 0.3, Y.ph], [[0.96, 0.1, 0.24], 0.9, Y.ph + 1], [[0.2, 0.1, 0.97], 0.8, Y.ph + 2]].map(([d, w, q]) => [norm(d as V3), w as number, q as number]),
    turn: 0.05,
    round: Y.detail > 0,
    // rubbed pale where one treads, dark and green toward the water
    at: (q, d, shut, k, b) => { const p: V3 = [q[0], q[1] - UPON, q[2]], c = own(q, d, shut, k, b), worn = smooth(-0.1, 0.02, p[1]) * smooth(0.8, 0.95, d[1]) * smooth(wide * 0.5, wide * 0.2, Math.abs(p[2])); return mix(tone(mix(c, STONE[2], 0.5 * worn), 1 - 0.4 * smooth(-0.7, -1.7, p[1])), tone(MOSS, 0.8 + 0.3 * h1(k)), 0.7 * smooth(-0.35, -1.1, p[1] + 0.2 * Math.sin(p[0] * 2.3 + p[2] * 2.9 + Y.ph)) * (1 - 0.5 * worn)); },
  });
  for (let i = 1; i < Y.m.pos.length; i += 3) Y.m.pos[i] -= UPON;
  tufts(Y, [-1, 1].flatMap((s) => [-1, -0.3, 0.8].map((z): V3 => [s * (L / 2 + 0.5), 0, z * wide * 0.62])), 0.36);
  return built(Y, [0, 0], 0);
};

export const MOOR_BUDGET: Record<string, number[]> = { menhir: [90, 420, 1700], trilithon: [160, 800, 3400], stonebridge: [1000, 3400, 5300] };
export const MOOR: Record<string, Model> = { menhir, trilithon, stonebridge };
