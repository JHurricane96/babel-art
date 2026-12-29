// What stands by a way, or carries it: a cairn, a standing stone, a small shrine with cloths that blow, a ruin, a bridge of planks.
// Built with the dwellings' kit (painted-homes.ts) and, where it is stone, cut from blocks as the rocks are. A side to be seen from is +x.
import { UP, add, along, clamp, cross, dot, hex, len, lerp, mix, mul, norm, rng, smooth, sub, tone, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import { drawn } from "./painted-cold";
import { built, sheet, stick, timber, turned, yard, type Yard } from "./painted-homes";
import { chunk, colours, dab, h1, habitOf, mottle, r_ } from "./painted-kit";
import { block, frame, type Block } from "./painted-rocks";
import type { Model } from "./types";

const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
/** Grass that has grown up about a foot, where nobody mows. */
export function tufts(Y: Yard, ps: V3[], h: number, /** Its colour at the foot, and two at the tips. */ cs: V3[] = [hex("#4c5632"), hex("#7f8250"), hex("#a39a68")]) {
  const n = [0, 5, 14][Y.detail];
  ps.forEach((p, j) => {
    for (let i = 0; i < n; i++) {
      const e = (k: number) => h1(i * 1.7 + j * 5.3 + k * 2.9 + Y.ph),
        a = e(1) * TAU,
        b = along(p, azel(a, 0), 0.14 * e(2));
      dab(Y.leaf, b, along(b, norm(along(UP, azel(a, 0), 0.5)), h * (0.6 + 0.7 * e(3))), azel(a + 1.57, 0), h * (Y.detail === 2 ? 0.16 : 0.34), norm(along(UP, azel(a, 0), 0.3)), cs[0], mix(cs[1], cs[2], e(4)), 0, 0.6);
    }
  });
}
const STONE = colours("#5f6063", "#77777a", "#8f8d8a"),
  LICHEN = colours("#8b9087", "#7c7f64", "#7d6e5e");
/** Weathered stone: its own shade, darker low and in the joints, lichen in patches. */
export const weathered = (ph: number, size: number, cs = STONE) => (p: V3, n: V3, shut: boolean, k: number, b?: Block): V3 => {
  const q = Math.sin(p[0] * 2.7 + p[1] * 1.9 + ph) * Math.sin(p[2] * 3.1 - p[1] * 2.3 + ph * 1.7),
    c = ramp(cs, 0.5 + 0.5 * ((b?.tint ?? h1(k)) - 0.5) + 0.12 * n[1] - (shut ? 0.35 : 0));
  return mix(tone(mix(c, LICHEN[Math.floor(3 * (b?.tint ?? h1(k * 3)))], 0.55 * smooth(0.25, 0.6, q)), mottle(p, size, ph)), hex("#4d4a3c"), 0.45 * (1 - smooth(0, 0.35, p[1])));
};

// ------------------------------------------------------------ cairns

const cairn: Model = (seed, P) => {
  const Y = yard(seed, P),
    R = rng(seed * 331 + 7),
    habit = habitOf(seed),
    h = P.h === undefined ? [1.7, 1.1, 2.3, 1.3, 1.9, 0.8][habit] * r_(R, 0.92, 1.08) : Number(P.h),
    paint = weathered(Y.ph, 0.4),
    stone = (c: V3, r: V3, i: number) => chunk(Y.m, c, r, i * 1.7 + seed * 13, mix(paint(c, [0, 0.3, 0], false, i), STONE[1], 0.35), Y.detail < 2),
    /** Laid in rings that draw in to a point; from afar, bigger stones and fewer. */
    heap = (cx: number, cz: number, H: number, wide: number, id: number, steep = 1) => {
      const rows = [3, 5, 7][Y.detail],
        prof = (t: number) => wide * (1 - 0.86 * t ** steep);
      // (what is seen between them)
      turned(Y, [cx, 0, cz], [0.9, 0.87, 0.8, 0].map((q, i): [number, number] => [prof(0.35 * i) * q * (Y.detail ? 1 : 1.12) + 0.02, i ? (i < 3 ? 0.35 * i : 0.94) * H : -0.05]), [6, 7, 9][Y.detail], () => hex(Y.detail ? "#3f3e3d" : "#525150"));
      for (let j = 0; j < rows; j++) {
        const t = (j + 0.35) / rows,
          r = prof(t),
          s = (H / rows) * 0.66,
          n = Math.max(j === rows - 1 ? 1 : 3, Math.round((TAU * r) / (s * [2.1, 2.5, 3.1][Y.detail])));
        let a = h1(j * 3.1 + id) * TAU;
        for (let i = 0; i < n; i++) {
          const e = (k: number) => h1(i * 3.3 + j * 7.9 + k * 2.1 + id),
            // no two of a size, and none quite level with the next
            big = 0.72 + 0.6 * e(2),
            w = ((TAU * r) / n) * [0.72, 0.67, 0.62][Y.detail] * big,
            d = j === rows - 1 && n === 1 ? 0 : Math.max(0, r - (0.4 + 0.25 * e(4)) * w),
            y = (t + (j ? 0.5 * (e(1) - 0.5) : 0.1 * e(1)) / rows) * H;
          a += (TAU / n) * (0.8 + 0.4 * e(5));
          stone([cx + Math.cos(a) * d, y, cz + Math.sin(a) * d], [Math.min(w, r * 1.1), s * (0.62 + 0.5 * e(3)), Math.min(w * 0.85, r * 1.1)], i + j * 31 + id);
        }
      }
    };
  if (habit === 3) {
    // flat stones, one on another
    const n = [5, 8, 10][Y.detail],
      slabs: Block[] = [];
    for (let i = 0, y = 0; i < n; i++) {
      const t = i / (n - 1),
        s = (h / n) * (0.75 + 0.5 * h1(i * 3 + Y.ph)),
        w = h * lerp(0.44, 0.2, t ** 1.2) * (0.85 + 0.3 * h1(i * 7 + Y.ph));
      slabs.push(block(R, [0.06 * h * Math.sin(i * 2.3), y + s * 0.48, 0.06 * h * Math.cos(i * 3.1)], [w, s * 0.53, w * 0.78], frame(h1(i * 5 + Y.ph) * TAU, 0.05, i * 2), { skew: 0.08, corners: 4, bite: 0.84, worn: 0.18, tint: h1(i * 9 + Y.ph) })), (y += s);
    }
    drawn(Y.m, slabs, Y.detail, h * 0.4, Y.ph, { cuts: [[[1, 0, 0], 0.5, 1], [[0, 1, 0], 0.5, 2], [[0, 0, 1], 0.5, 3]], turn: 0.05, round: Y.detail > 0, at: paint });
  } else heap(0, 0, h * (habit === 4 ? 0.62 : 1), h * [0.52, 0.8, 0.42, 0, 0.62, 0.95][habit], 1, habit === 2 ? 0.85 : 1.1);
  if (habit === 1 || habit === 5) heap(h * 1.05, h * 0.75, h * 0.45, h * 0.4, 60);
  if (habit === 4) stick(Y, [0, 0.3, 0], [0.07 * h, h * 1.12, 0.04 * h], 0.045, 0.03, hex("#7d756a"), { cut: hex("#a09682") }); // a post stands in it, to be found under snow
  for (let i = 0; i < [0, 4, 9][Y.detail]; i++) { const a = i * 2.4 + Y.ph, d = h * (0.75 + 0.4 * h1(i * 3)); stone([Math.cos(a) * d, 0.02, Math.sin(a) * d], mul([1, 0.7, 0.9], h * (0.05 + 0.05 * h1(i * 7))), i + 200); }
  tufts(Y, steps(0, 5, 5).map((i) => mul(azel(i * 1.05 + Y.ph, 0), h * 0.6)), 0.22);
  return built(Y);
};

// ------------------------------------------------------------ standing stones

const standing: Model = (seed, P) => {
  const Y = yard(seed, P),
    R = rng(seed * 719 + 13),
    habit = habitOf(seed),
    h = P.h === undefined ? [3.1, 2.3, 4.2, 2.6, 2.4, 1.9][habit] * r_(R, 0.92, 1.08) : Number(P.h),
    up = (x: number, z: number, H: number, w: number, t: number, yaw: number, dip: number, way: number): Block => {
      const f = frame(yaw, dip, way),
        b = block(R, [x, H * 0.44, z], [t, H * 0.54, w], f, { skew: 0.09, corners: 5, bite: 0.84, worn: 0.24, tint: R() }),
        // narrower to its top, and broken off there at a slant
        cutTo = (n: V3, k: number) => b.planes.push([norm(n), dot(norm(n), add(b.c, mul(f[1], H * 0.52))) + k]);
      for (const s of [-1, 1]) cutTo(add(mul(f[2], s), mul(f[1], r_(R, 0.16, 0.42))), w * r_(R, 0.3, 0.62));
      cutTo(add(mul(f[2], r_(R, 0.5, 0.9) * (R() < 0.5 ? -1 : 1)), mul(f[1], r_(R, 0.7, 1.2))), -0.04 * H), cutTo(add(f[1], add(mul(f[2], r_(R, -0.5, 0.5)), mul(f[0], r_(R, -0.4, 0.4)))), -0.03 * H);
      return b;
    },
    blocks: Block[] = [
      () => [up(0, 0, h, h * 0.17, h * 0.09, 0.1, 0.07, 2)],
      () => [up(0, -0.75, h, h * 0.2, h * 0.11, 0.05, 0.05, 4), up(0.15, 0.95, h * 0.74, h * 0.19, h * 0.12, -0.15, 0.1, 1.4)], // a pair
      () => [up(0, 0, h, h * 0.13, h * 0.075, 0.3, 0.2, 1.4)], // tall, leaning
      () => [-2.3, 0, 2.2].map((z, i) => up(0.1 * i, z, h * [0.7, 1, 0.82][i], h * 0.17, h * 0.1, 0.1 * (i - 1), 0.06, i * 2)), // three in a row
      () => {
        // a chamber: broad slabs on three sides, and a great one laid over, sunk to one end
        const wall = (x: number, z: number, w: number, yaw: number, top: number): Block => { const b = up(x * h, z * h, h * 0.95, w * h, h * 0.1, yaw, 0.07, 2); return { ...b, planes: [...b.planes.slice(0, 6), [norm([0.1, 1, 0]), h * top] as [V3, number]] }; };
        return [wall(0.02, -0.4, 0.46, 1.5, 0.66), wall(-0.02, 0.42, 0.5, 1.68, 0.68), wall(-0.46, 0, 0.3, 0.1, 0.62), block(R, [0.02 * h, h * 0.8, 0], [h * 0.74, h * 0.2, h * 0.72], frame(0.25, 0.1, 0.4), { skew: 0.16, corners: 9, bite: 0.76, worn: 0.24, tint: 0.5 })];
      },
      () => [up(0, 0.5, h, h * 0.24, h * 0.13, 0.2, 0.08, 5), block(R, [0.7, 0.1, -1.2], [h * 0.13, h * 0.12, h * 0.5], frame(0.5, 0.06, 1), { skew: 0.1, corners: 4, bite: 0.86, worn: 0.24, tint: R() })], // the other has fallen
    ][habit](),
    grain = norm([0.15, 1, 0.1]),
    s = Math.min(1, h / 3);
  drawn(Y.m, blocks, Y.detail, h * 0.6, Y.ph, { cuts: [[grain, 0.62 * s, Y.ph], [norm(cross(grain, [1, 0, 0])), 0.5 * s, Y.ph + 1], [norm(cross(grain, [0, 0, 1])), 0.5 * s, Y.ph + 2]], turn: 0.03, round: Y.detail > 0, at: weathered(Y.ph, 0.6) });
  for (const [j, b] of blocks.entries())
    if (b.c[1] < 0.6 * h && Y.detail) for (let i = 0; i < (Y.detail === 2 ? 5 : 3); i++) { const a = i * 1.4 + j + Y.ph, r = 0.09 + 0.09 * h1(i * 3 + j); chunk(Y.m, [b.c[0] + Math.cos(a) * h * 0.17, 0.02, b.c[2] + Math.sin(a) * h * 0.2], [r, r * 0.8, r], i + j * 9 + seed, tone(STONE[1], 0.8 + 0.3 * h1(i)), Y.detail < 2); }
  tufts(Y, blocks.flatMap((b, j) => (b.c[1] < 0.6 * h ? steps(0, 4, 4).map((i) => along([b.c[0], 0, b.c[2]], azel(i * 1.26 + j, 0), h * 0.16)) : [])), 0.3);
  return built(Y);
};

// ------------------------------------------------------------ the shrine

const shrine: Model = (seed, P) => {
  const Y = yard(seed, P),
    habit = habitOf(seed),
    wood = hex("#6f6154"),
    grey = hex("#827a6e"),
    dyes = colours("#8a4a40", "#a08a54", "#5d7078", "#a39c8c", "#6d7354", "#8c6a4c"),
    paint = weathered(Y.ph, 0.4),
    laid = (c: V3, half: V3, id: number, yaw = 0) => {
      // near by, a course of several, not quite true
      if (Y.detail < 2) return one(c, half, id, yaw);
      const [nx, nz] = [Math.max(2, Math.round(half[0] / 0.2)), Math.max(2, Math.round(half[2] / 0.24))],
        [x, z] = [azel(yaw, 0), azel(yaw + 1.5708, 0)];
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        if (i && j && i < nx - 1 && j < nz - 1) continue;
        const e = (k: number) => h1(i * 3.7 + j * 5.9 + id * 2.3 + k),
          at = (k: number, n: number) => ((k + 0.5) / n) * 2 - 1;
        one(along(along(c, x, at(i, nx) * half[0]), z, at(j, nz) * half[2], UP, 0.02 * (e(1) - 0.5)), [(half[0] / nx) * (0.95 + 0.07 * e(2)), half[1] * (0.96 + 0.07 * e(3)), (half[2] / nz) * (0.95 + 0.07 * e(4))], id + i * 7 + j * 3, yaw + 0.09 * (e(5) - 0.5));
      }
    },
    one = (c: V3, half: V3, id: number, yaw: number) => {
      const [x, z] = [azel(yaw, 0), azel(yaw + 1.5708, 0)],
        e = 0.94,
        q = (i: number, j: number, k: number): V3 => along(add(c, [0, j * half[1], 0]), x, i * half[0] * (j > 0 ? e : 1), z, k * half[2] * (j > 0 ? e : 1)),
        put = (ps: V3[], n: V3, k: number) => { const v = ps.map((p) => Y.m.v(p, tone(paint(p, n, false, id), k), n, 0, 0.9)); Y.m.quad(v[0], v[1], v[2], v[3]); };
      for (const s of [-1, 1]) put([q(s, -1, -1), q(s, -1, 1), q(s, 1, 1), q(s, 1, -1)], mul(x, s), 0.97), put([q(-1, -1, s), q(1, -1, s), q(1, 1, s), q(-1, 1, s)], mul(z, s), 0.93);
      put([q(-1, 1, -1), q(1, 1, -1), q(1, 1, 1), q(-1, 1, 1)], UP, 1.08);
    },
    /** A strip of cloth hung at `a`, `w` wide along `d`, blowing to +z: old cloth, frayed and bleached. */
    cloth = (a: V3, d: V3, w: number, h: number, i: number) => {
      const e = (k: number) => h1(i * 3.1 + k * 1.9 + Y.ph),
        c = mix(dyes[Math.floor(e(1) * 6)], hex("#b0a998"), 0.15 + 0.35 * e(2)),
        n = norm(cross(UP, d)),
        blow = 0.25 + 0.35 * e(3),
        // (a little apart, or the cloths of a line lie in one another)
        at = (u: number, v: number): V3 => along(along(a, d, u * w * 0.5 * (1 - 0.18 * v)), UP, -v * h * (1 - 0.14 * blow), n, h * blow * v * (0.7 + 0.3 * v) + 0.05 * h * Math.sin(v * 5 + u * 2 + i));
      sheet(Y.leaf, steps(-1, 1, [1, 1, 2][Y.detail]), steps(0, 1, [1, 2, 4][Y.detail]), at, () => n, (_p, u, v) => tone(c, 1 - 0.2 * v + 0.06 * u), { wind: (_u, v) => 0.75 * v });
    },
    /** A line from a to b, slack, with cloths on it. */
    line = (a: V3, b: V3, n: number, h: number, id: number) => {
      const k = [3, 6, 12][Y.detail],
        L = len(sub(b, a)),
        at = (t: number) => along(mix(a, b, t), UP, -0.09 * L * Math.sin(t * Math.PI)),
        d = norm(sub(b, a));
      for (let i = 0; i < k; i++) { const [p, q] = [at(i / k), at((i + 1) / k)]; sheet(Y.m, [0, 1], [-1, 1], (u, v) => along(mix(p, q, u), UP, v * [0.02, 0.014, 0.012][Y.detail]), () => norm(cross(UP, d)), () => hex("#6d6355")); }
      const m = Math.round(n * [0.4, 0.75, 1][Y.detail]);
      for (let i = 0; i < m; i++) cloth(at((i + 0.5) / m), d, (L / m) * [0.62, 0.62, 0.6][Y.detail], h * (0.75 + 0.5 * h1(i * 5 + id)), i + id);
    },
    /** A little house on a foot of stone: a niche to +x, a bowl, a light in it if there is one. */
    niche = (c: V3, w: number, hh: number, stone: boolean) => {
      const col = stone ? mix(STONE[1], hex("#8b8476"), 0.5) : wood,
        [x, y, z] = c,
        [D, W, near] = [0.36, 0.5, Y.detail === 2],
        at = (a: number, b: number, e: number): V3 => [x + a * w, y + b * hh, z + e * w],
        q = (ps: V3[], n: V3, cc: V3 | ((p: V3) => V3)) => { const v = ps.map((p) => Y.m.v(p, typeof cc === "function" ? cc(p) : cc, n, 0, 0.8)); v.length > 3 ? Y.m.quad(v[0], v[1], v[2], v[3]) : Y.m.tri(v[0], v[1], v[2]); },
        n = near ? (stone ? 3 : 5) : 1,
        t = (i: number) => tone(col, 0.84 + 0.3 * h1(i * 3.7 + Y.ph));
      // its sides and its back, board on board or block on block
      for (let i = 0; i < n; i++) {
        const b = (i + 0.5) / n,
          hi = hh / n;
        for (const s of [-1, 1]) timber(Y, at(-D, b, s * W), at(D, b, s * W), w * 0.1 * (1 + 0.2 * h1(i + s)), hi, t(i + s * 7));
        timber(Y, at(-D, b, -W), at(-D, b, W), w * 0.09, hi, t(i + 20));
      }
      q([at(-D + 0.06, 0, -W), at(-D + 0.06, 0, W), at(-D + 0.06, 1, W), at(-D + 0.06, 1, -W)], [1, 0, 0], (p) => tone(hex("#4a4038"), lerp(1, 0.45, (p[1] - y) / hh)));
      q([at(-D, 0.02, -W), at(D, 0.02, -W), at(D, 0.02, W), at(-D, 0.02, W)], UP, tone(col, 0.72));
      // before it an arch, cut in a slab or a board
      const r = 0.36,
        f = D + 0.03,
        k = [0, 4, 8][Y.detail],
        spring = 1 - 0.08 - (r * w) / hh,
        face = tone(col, 1.06);
      if (k) {
        for (const s of [-1, 1]) q([at(f, 0, s * r), at(f, 0, s * (W + 0.06)), at(f, 1, s * (W + 0.06)), at(f, spring, s * r)], [1, 0, 0], face), q([at(f, 0, s * r), at(f - 0.12, 0, s * r), at(f - 0.12, spring, s * r), at(f, spring, s * r)], [0, 0, -s], tone(col, 0.75));
        for (let i = 0; i < k; i++) {
          const [a, b] = [i, i + 1].map((j) => { const g = Math.PI * (1 - j / k); return { e: Math.cos(g) * r, y: spring + (Math.sin(g) * r * w) / hh }; }),
            out = (e: number) => (e / r) * (W + 0.06);
          q([at(f, a.y, a.e), at(f, b.y, b.e), at(f, 1, out(b.e)), at(f, 1, out(a.e))], [1, 0, 0], face), q([at(f, a.y, a.e), at(f, b.y, b.e), at(f - 0.12, b.y, b.e), at(f - 0.12, a.y, a.e)], norm([0, -1, -(a.e + b.e)]), tone(col, 0.7));
        }
        // in it: a plain stone set on end, a bowl, some pebbles
        chunk(Y.m, at(-0.12, 0.2, -0.05), mul([0.09, 0.24, 0.13], w), seed + 3, STONE[2], Y.detail < 2);
        turned(Y, at(0.16, 0.03, 0.17), [[0.05 * w, 0], [0.12 * w, 0.07 * w], [0.1 * w, 0.08 * w]], near ? 9 : 6, () => hex("#7d5f49"));
        if (near) for (let i = 0; i < 4; i++) chunk(Y.m, at(0.2 - 0.03 * (i % 2), 0.05, -0.12 - 0.06 * i), mul([0.035, 0.04, 0.035], w), i * 3 + seed, STONE[i % 3], true);
      }
      if (Y.lit > h1(Y.ph * 3)) {
        const g = at(0.14, 0.06, 0.02),
          v = (p: V3, c1: string) => Y.glow.v(p, hex(c1), [1, 0, 0]);
        Y.glow.tri(v(along(g, [0, 0, 1], -0.03), "#d89a4c"), v(along(g, [0, 0, 1], 0.03), "#d89a4c"), v(along(g, UP, 0.12), "#e6b566"));
      }
      // its roof, wide of its walls: shingles, slabs, or from afar two boards
      const ridge = 1.5,
        eave = 0.93,
        rows = near ? (stone ? 2 : 4) : 1,
        cols = near ? (stone ? 2 : 6) : 1,
        [X0, X1] = [-0.56, 0.62];
      for (const s of [-1, 1]) for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const [u, v] = [j / rows, (j + 1.12) / rows],
          on = (a: number, d: number) => add(at(a, lerp(ridge, eave, d), s * lerp(0, 0.86, d)), [0, 0.012 * j, 0]),
          a = lerp(X0, X1, (i + 0.5) / cols),
          nn = norm([0, 0.86 * w, s * (ridge - eave) * hh]);
        timber(Y, on(a, u), on(a, Math.min(1.04, v)), ((X1 - X0) * w * 0.95) / cols, stone ? 0.06 : 0.035, tone(stone ? STONE[1] : grey, 0.82 + 0.3 * h1(i * 3.1 + j * 7.7 + s + Y.ph)), nn);
      }
      timber(Y, at(X0 - 0.03, ridge, 0), at(X1 + 0.03, ridge, 0), 0.12 * w, 0.07 * w, tone(stone ? STONE[0] : wood, 1));
      for (const [a, m1] of [[-D, -1], [D + 0.02, 1]]) q([at(a, 1, -W - 0.04), at(a, 1, W + 0.04), at(a, ridge - 0.06, 0)], [m1, 0, 0], tone(col, 0.92));
    },
    post = (x: number, z: number, h: number, r = 0.07) => stick(Y, [x, -0.1, z], [x + 0.03, h, z + 0.02], r, r * 0.8, wood, { cut: tone(wood, 1.3) }),
    foot = (w: number, y: number) => { laid([0, y * 0.25, 0], [w * 0.62, y * 0.3, w * 0.7], 1, 0.04), laid([0, y * 0.75, 0], [w * 0.5, y * 0.25, w * 0.56], 2, -0.03); };
  if (habit === 0) {
    foot(1.3, 0.7), niche([0, 0.7, 0], 0.72, 0.72, false);
    post(-0.25, -1.55, 2.5), post(-0.2, 1.6, 2.4), line([-0.22, 2.4, -1.53], [-0.18, 2.3, 1.62], 11, 0.46, 1);
  } else if (habit === 1) {
    // a pillar of stones by the way, a niche in its head, cloths tied about it
    for (let i = 0, y = 0; i < 5; i++) { const hh = 0.13 + 0.03 * h1(i * 3 + Y.ph), w = 0.33 - 0.018 * i; one([0.015 * Math.sin(i * 4), y + hh, 0.015 * Math.cos(i * 3)], [w, hh * 0.99, w], i * 5 + 2, 0.06 * (h1(i + Y.ph) - 0.5)), (y += 2 * hh); }
    one([0, 1.47, 0], [0.38, 0.06, 0.4], 40, 0), niche([0, 1.52, 0], 0.62, 0.5, true);
    for (let i = 0, n = [6, 9, 14][Y.detail]; i < n; i++) { const a = (i / n) * TAU, r = 0.29 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); cloth([Math.cos(a) * r, 1.36 - 0.05 * h1(i * 3 + 1), Math.sin(a) * r], azel(a + 1.57, 0), [0.32, 0.21, 0.14][Y.detail], 0.45 + 0.35 * h1(i), i); }
    for (let i = 0; i < (Y.detail ? 7 : 3); i++) chunk(Y.m, mul(azel(i * 0.9, 0), 0.5), [0.17, 0.13, 0.17], i + seed, paint([0, 0.3, i], [0, 0, 0], false, i), Y.detail < 2);
  } else if (habit === 2) {
    // a heap of stones about a pole, lines from it to the ground
    const top: V3 = [0.05, 3.3, 0.03];
    stick(Y, [0, 0, 0], top, 0.08, 0.045, wood);
    for (let j = 0, rows = [2, 3, 4][Y.detail]; j < rows; j++) for (let i = 0, n = [5, 7, 10][Y.detail] - j * 2; i < n; i++) { const a = ((i + 0.5 * j) / n) * TAU, d = 0.95 * (1 - j / rows); chunk(Y.m, [Math.cos(a) * d, 0.1 + 0.62 * (j / rows), Math.sin(a) * d], mul([1, 0.62, 1], [0.44, 0.34, 0.27][Y.detail] * (0.8 + 0.4 * h1(i + j * 5))), i + j * 17 + seed, paint([d, 0.4, i], [0, 0.2, 0], false, i + j * 3), Y.detail < 2); }
    for (let i = 0; i < 4; i++) { const a = 0.7 + i * 1.571; line(along(top, UP, -0.12), [Math.cos(a) * 2.7, 0.08, Math.sin(a) * 2.7], 9, 0.36, i * 20); }
  } else if (habit === 3) {
    // all of stone: a slab on two others, closed behind
    foot(1.5, 0.5), niche([0, 0.5, 0], 0.95, 0.85, true);
    post(-0.75, 0.95, 2.35), post(-0.75, -0.95, 2.5), line([-0.73, 2.4, -0.93], [-0.73, 2.25, 0.97], 7, 0.5, 5);
  } else if (habit === 4) {
    // two posts and a beam, braced, cloths along it
    for (const z of [-1.15, 1.15]) post(0, z, 2.55, 0.11), chunk(Y.m, [0, 0.03, z], [0.26, 0.2, 0.26], z * 3 + seed, paint([0, 0.3, z], [0, 0, 0], false, 3), Y.detail < 2);
    timber(Y, [0.02, 2.58, -1.34], [0.02, 2.61, 1.36], 0.2, 0.2, tone(wood, 0.95));
    for (const s of [-1, 1]) stick(Y, [0.02, 2.0, s * 1.12], [0.02, 2.5, s * 0.66], 0.05, 0.05, tone(wood, 0.9));
    for (let i = 0, n = [4, 8, 12][Y.detail]; i < n; i++) cloth([0.09, 2.5, lerp(-0.98, 0.98, (i + 0.5) / n)], [0, 0, 1], (2 / n) * 0.62, 0.55 + 0.35 * h1(i * 3 + Y.ph), i);
    foot(0.8, 0.45), niche([0, 0.45, 0], 0.42, 0.42, true);
  } else {
    // under a roof on four posts
    foot(1.1, 0.6), niche([-0.1, 0.6, 0], 0.62, 0.62, true);
    for (const x of [-0.95, 0.95]) for (const z of [-1.1, 1.1]) post(x, z, 2.15, 0.075);
    for (const z of [-1.1, 1.1]) timber(Y, [-1.2, 2.18, z], [1.25, 2.18, z], 0.1, 0.12, wood);
    for (const s of [-1, 1]) for (let i = 0, n = [1, 3, 7][Y.detail]; i < n; i++) { const x = lerp(-1.3, 1.35, (i + 0.5) / n), a: V3 = [x, 2.95, 0], b: V3 = [x, 2.12, s * 1.55]; timber(Y, a, b, (2.65 / n) * 0.97, 0.045, tone(grey, 0.84 + 0.3 * h1(i * 3 + s + Y.ph)), norm([0, 1.55, s * 0.83])); }
    timber(Y, [-1.34, 3.0, 0], [1.4, 3.0, 0], 0.13, 0.1, wood), line([0.97, 2.02, -1.1], [0.97, 2.02, 1.1], 8, 0.38, 9);
  }
  tufts(Y, steps(0, 6, 6).map((i) => mul(azel(i * 0.9 + 0.6, 0), 0.95)), 0.24);
  return built(Y);
};

// ------------------------------------------------------------ ruins

const IVY = colours("#27361f", "#40522f", "#606f45");
/** Ivy from the ground up a wall: leaves in a widening sheet. `on`: a point of the wall's middle and its normal; `o` half its thickness; `side` which face; `top` how high it stands. */
export function climbing(Y: Yard, on: (s: number) => { p: V3; n: V3 }, s0: number, H: number, wide: number, o: number, side: number, top: (s: number) => number) {
  const n = Math.round([26, 110, 460][Y.detail] * clamp((H * wide) / 6, 0.4, 1.4)),
    L = [0.6, 0.33, 0.17][Y.detail];
  for (let i = 0; i < n; i++) {
    // on strands that part as they climb, thickest low down
    const e = (q: number) => h1(i * 1.9 + q * 3.7 + s0 + Y.ph),
      [strands, w] = [[3, 5, 8][Y.detail], i % [3, 5, 8][Y.detail]],
      t = e(1) ** 1.2 * (0.45 + 0.55 * h1(w * 5.3 + s0 + Y.ph)),
      y = t * H,
      s = s0 + ((w + 0.5) / strands - 0.5) * wide * (0.45 + 1.1 * t) + 0.16 * wide * Math.sin(y * 1.3 + w * 2.1) * t + (e(2) + e(9) - 1) * wide * 0.3 * (1.1 - t);
    if (y > top(s) + 0.1) continue;
    const { p, n: nn } = on(s),
      q = along([p[0], y + 0.05, p[2]], nn, side * (o + 0.05 + 0.08 * e(3))),
      d = norm(along(mul(norm(cross(UP, nn)), 1.6 * (e(4) - 0.5)), UP, -0.8 - 0.4 * e(5), nn, side * 0.35));
    dab(Y.leaf, along(q, d, -L * 0.4), along(q, d, L * 0.6), norm(cross(d, nn)), L * 0.95, norm(along(mul(nn, side), UP, 0.5)), ramp(IVY, 0.2 + 0.5 * e(6)), ramp(IVY, 0.45 + 0.5 * e(7)), 0, 0.22);
  }
}

/** An opening in a wall: its middle along the wall, half its width, its sill, and where it stops, or where its arch springs, whose ring is `arch` thick. */
interface Gap { s: number; r: number; y: number; top: number; arch?: number }
const ruin: Model = (seed, P) => {
  const Y = yard(seed, P),
    habit = habitOf(seed),
    k = P.h === undefined ? 1 : Number(P.h) / [6.2, 8.5, 5.6, 7.4, 5.4, 5.2][habit],
    cs = colours("#6f685f", "#878075", "#9b948a"),
    moss = hex("#5c6240"),
    /** A wall of dressed stone, laid in courses, broken off along its top at `top(s)`. `on`: where a place on it is; `holes`: its doors and windows. */
    masonry = (L: number, top: (s: number) => number, on: (s: number) => { p: V3; n: V3 }, thick: number, holes: Gap[] = [], id = 0) => {
      const H = Math.max(...steps(0, L, 24).map(top)),
        near = Y.detail === 2,
        k0 = Math.max(0.8, k),
        // the same courses at every distance, three taken as one from afar
        lines = [-0.3 * k0];
      while (lines[lines.length - 1] < H) lines.push(Math.max(lines[lines.length - 1], 0) + (0.29 + 0.16 * h1(lines.length * 3.3 + id + Y.ph)) * k0);
      const ys = lines.filter((_, i) => i % [3, 1, 1][Y.detail] === 0 || i === lines.length - 1),
        cw = [1.9, 1.05, 0.78][Y.detail] * k0,
        at = (s: number, y: number, o: number): V3 => { const { p, n } = on(clamp(s, 0, L)); return add([p[0], y, p[2]], mul(n, o)); },
        h = thick / 2;
      type Stone = { a: [number, number]; b: [number, number]; ends: [boolean, boolean]; here: boolean };
      const rows: Stone[][] = [];
      for (let j = 0; j + 1 < ys.length; j++) {
        const [y0, y1] = [ys[j], ys[j + 1]],
          ym = (y0 + y1) / 2,
          // what the openings leave of this course: each part's two ends, at its foot and at its top
          parts: [number, number][][] = [[[0, 0]]];
        for (const g of [...holes].sort((a, b) => a.s - b.s)) {
          if (ym < g.y || ym > g.top + (g.arch ? g.r + g.arch * 0.5 : 0)) continue;
          const half = (y: number) => (ym < g.top || !g.arch ? g.r : Math.sqrt(Math.max(0, (g.r + g.arch * 0.5) ** 2 - Math.max(0, y - g.top) ** 2)));
          parts[parts.length - 1].push([g.s - half(y0), g.s - half(y1)]), parts.push([[g.s + half(y0), g.s + half(y1)]]);
        }
        parts[parts.length - 1].push([L, L]);
        const row: Stone[] = [];
        for (const [i0, [A, B]] of parts.entries()) {
          const [a, b] = [(A[0] + A[1]) / 2, (B[0] + B[1]) / 2];
          if (b - a < 0.04) continue;
          const cuts: [number, number][] = [A];
          for (let s = a, i = 0; ; i++) {
            s += cw * (0.65 + 0.7 * h1(i * 3.7 + j * 5.1 + i0 * 9.1 + id)) * (i || i0 ? 1 : 0.5 + 0.6 * h1(j * 2.3 + id));
            if (s > b - 0.35 * cw) break;
            cuts.push([s, s]);
          }
          cuts.push(B);
          for (let i = 0; i + 1 < cuts.length; i++) { const s = (cuts[i][0] + cuts[i + 1][1]) / 2; row.push({ a: cuts[i], b: cuts[i + 1], ends: [i === 0, i === cuts.length - 2], here: ym < top(clamp(s, 0, L)) }); }
        }
        rows.push(row);
      }
      // no stone stays up with nothing under it, but over an opening
      const lap = (a: number, b: number, c: number, d: number) => Math.max(0, Math.min(b, d) - Math.max(a, c));
      for (let j = 1; j < rows.length; j++) for (const S of rows[j]) {
        const [a, b] = [S.a[0], S.b[0]],
          held = rows[j - 1].reduce((t, o) => t + (o.here ? lap(a, b, o.a[1], o.b[1]) : 0), 0) + holes.reduce((t, g) => t + (ys[j] > g.y && ys[j - 1] < g.top + (g.arch ? g.r + g.arch : 0) ? lap(a, b, g.s - g.r - (g.arch ?? 0), g.s + g.r + (g.arch ?? 0)) : 0), 0);
        if (held < 0.6 * (b - a)) S.here = false;
      }
      rows.forEach((row, j) => row.forEach((S, i) => {
        if (!S.here) return;
        const e = (q: number) => h1(i * 2.3 + j * 7.1 + q * 3.3 + id + Y.ph),
          [y0, y1] = [ys[j], ys[j + 1]],
          mid = (S.a[0] + S.b[1]) / 2,
          bare = !rows[j + 1]?.some((o) => o.here && o.a[0] <= mid && o.b[0] >= mid),
          // a stone with none on it is worn off, down the way the wall has fallen
          drop = (s: number) => (bare ? clamp(y1 - 0.15 * (y1 - y0) - top(clamp(s, 0, L)), 0, (near ? 0.4 : 0.75) * (y1 - y0)) : 0),
          [ta, tb] = [y1 - drop(S.a[1] + 0.02), y1 - drop(S.b[1] - 0.02)],
          c0 = tone(ramp(cs, 0.5 + [0.25, 0.5, 0.75][Y.detail] * (e(1) - 0.5)), 0.95 + 0.1 * e(2)),
          col = (p: V3, up: number): V3 => mix(mix(tone(c0, mottle(p, 0.9, Y.ph)), hex("#55503f"), 0.5 * (1 - smooth(0, 0.8, p[1]))), moss, up * (0.25 + 0.5 * e(3))),
          put = (ps: V3[], nn: V3, t: number, up = 0) => { const v = ps.map((p) => Y.m.v(p, tone(col(p, up), t), nn, 0, 0.55 + 0.4 * smooth(0, 1, p[1]))); Y.m.quad(v[0], v[1], v[2], v[3]); },
          along_ = norm(sub(on(clamp(mid + 0.1, 0, L)).p, on(clamp(mid - 0.1, 0, L)).p));
        for (const s of [1, -1]) {
          const o = s * (h + (near ? 0.05 * (e(4 + s) - 0.4) : 0)),
            nn = mul(on(mid).n, s),
            t = s > 0 ? 1 : 0.97,
            q: V3[] = [at(S.a[0], y0, o), at(S.b[0], y0, o), at(S.b[1], tb, o), at(S.a[1], ta, o)];
          if (!near) { put(q, nn, t); continue; }
          // near by: its face stands out of the joints, its edges are worn
          const c = mul(q.reduce(add), 0.25),
            g = 0.035 * k0,
            [d, w] = [0.055, 0.02].map((z) => -s * z),
            pull = (p: V3, by: number, back: number) => add(along(p, norm(sub(c, p)), by), mul(on(mid).n, back)),
            face = q.map((p) => pull(p, g * 1.9, 0)),
            rim = q.map((p) => pull(p, g * 0.45, d));
          put(face, norm(add(nn, [0.16 * (e(6) - 0.5), 0.18 * (e(7) - 0.4), 0.16 * (e(8) - 0.5)])), t);
          for (let m = 0; m < 4; m++) { const m1 = (m + 1) % 4, out = norm(sub(mix(q[m], q[m1], 0.5), c)); put([rim[m], rim[m1], face[m1], face[m]], norm(along(nn, out, 0.5)), t * (m === 0 ? 0.86 : 1)); }
          // the joints, behind
          const v = q.map((p) => Y.m.v(add(p, mul(on(mid).n, d + w)), hex("#4a4339"), nn, 0, 0.45));
          Y.m.quad(v[0], v[1], v[2], v[3]);
        }
        const hh = h - (near ? 0.03 : 0);
        if (bare) put([at(S.a[1], ta, -hh), at(S.b[1], tb, -hh), at(S.b[1], tb, hh), at(S.a[1], ta, hh)], UP, 1.05, 1);
        // where the wall stops: its thickness, two stones of it or three in a course
        for (const [[s0, s1], t1, m] of [[S.b, tb, 1], [S.a, ta, -1]] as [[number, number], number, number][]) {
          if (m > 0 ? !S.ends[1] && row[i + 1].here : !S.ends[0] && row[i - 1].here) continue;
          const nn = mul(along_, m),
            face = (a: number, b: number, up: number, t: number, o: number, c?: V3) => {
              const q = [at(s0, y0 + up, a), at(s1, t1 - up, a), at(s1, t1 - up, b), at(s0, y0 + up, b)].map((p) => along(p, nn, o)),
                v = q.map((p) => Y.m.v(p, c ?? tone(mix(col(p, 0), cs[1], 0.5), t), c ? nn : norm(add(nn, [0.12 * (e(a * 9) - 0.5), 0.14 * (e(a * 7 + 2) - 0.5), 0.12 * (e(a * 5 + 4) - 0.5)])), 0, c ? 0.45 : 0.55 + 0.4 * smooth(0, 1, p[1])));
              Y.m.quad(v[0], v[1], v[2], v[3]);
            };
          if (!near) { face(-hh, hh, 0, 0.96, 0); continue; }
          face(-hh, hh, 0, 1, -0.03, hex("#4a4339"));
          const cuts = [-hh, ...(j % 2 ? [lerp(-0.35, 0.35, e(11)) * hh] : [lerp(-0.6, -0.25, e(12)) * hh, lerp(0.25, 0.6, e(13)) * hh]), hh];
          for (let c = 0; c + 1 < cuts.length; c++) face(cuts[c] + 0.012, cuts[c + 1] - 0.012, 0.012, 0.88 + 0.16 * e(14 + c), 0.03 * (e(17 + c) - 0.6));
        }
        if (holes.some((g) => Math.abs(g.s - mid) < g.r && y0 > g.y + 0.1 && y0 - 0.3 * k0 < g.top)) put([at(S.a[0], y0, -hh), at(S.b[0], y0, -hh), at(S.b[0], y0, hh), at(S.a[0], y0, hh)], [0, -1, 0], 0.7);
        // on its broken top the rubble of its heart, and what has taken root there
        if (bare && Y.detail) for (let m = 0, M1 = Math.round(((S.b[1] - S.a[1]) / (near ? 0.34 : 0.7)) * e(9)); m < M1; m++) {
          const g = (q: number) => h1(m * 3.9 + i * 1.3 + j * 5.7 + q * 2.1 + id),
            r = (0.1 + 0.14 * g(1)) * k0 * (near ? 1 : 1.3),
            p = at(lerp(S.a[1], S.b[1], g(2)), Math.min(ta, tb) + r * 0.45, (g(3) - 0.5) * thick * 0.7);
          chunk(Y.m, p, [r, r * 0.75, r], g(4) * 90, tone(mix(ramp(cs, g(5)), moss, 0.3 * g(6)), 0.92), true);
          if (near && g(7) < 0.4) for (let z = 0; z < 5; z++) { const a = g(8 + z) * TAU; dab(Y.leaf, p, along(p, norm(along(UP, azel(a, 0), 0.7)), 0.2 + 0.25 * g(20 + z)), azel(a + 1.57, 0), 0.05, norm(along(UP, azel(a, 0), 0.3)), hex("#4c5632"), hex("#87885a"), 0, 0.6); }
        }
      }));
    },
    straight = (a: V3, b: V3) => { const d = norm(sub(b, a)), n = norm(cross(UP, d)); return { L: len(sub(b, a)), on: (s: number) => ({ p: along(a, d, s), n }) }; },
    /** The stones of an arch, wedge by wedge: about `c`, from angle a0 to a1, in the plane of `d`. */
    vault = (c: V3, d: V3, r: number, w: number, thick: number, a0: number, a1: number) => {
      const n = Math.max(4, Math.round(([1.7, 2.6, 4.4][Y.detail] * (a1 - a0) * r) / (1.6 * K))),
        nn = norm(cross(UP, d));
      for (let i = 0; i < n; i++) {
        const [u, v] = [lerp(a0, a1, i / n), lerp(a0, a1, (i + 1) / n)],
          c0 = tone(ramp(cs, 0.35 + 0.6 * h1(i * 3.1 + r + Y.ph)), 1),
          out = w * (1 + 0.1 * h1(i * 5 + Y.ph)),
          at = (a: number, q: number, o: number): V3 => along(along(c, d, Math.cos(a) * (r + q), UP, Math.sin(a) * (r + q)), nn, o),
          m = (u + v) / 2,
          rad = norm(along(mul(d, Math.cos(m)), UP, Math.sin(m))),
          put = (ps: V3[], n1: V3, t: number) => { const id = ps.map((p) => Y.m.v(p, tone(mix(c0, moss, n1[1] > 0.5 ? 0.35 : 0), t * mottle(p, 0.9, Y.ph)), n1, 0, 0.85)); Y.m.quad(id[0], id[1], id[2], id[3]); },
          t2 = thick / 2 + 0.03;
        for (const s of [-1, 1]) put([at(u, 0, s * t2), at(v, 0, s * t2), at(v, out, s * t2), at(u, out, s * t2)], mul(nn, s), 1.03);
        put([at(u, 0, -t2), at(v, 0, -t2), at(v, 0, t2), at(u, 0, t2)], mul(rad, -1), 0.78), put([at(u, out, -t2), at(v, out, -t2), at(v, out, t2), at(u, out, t2)], rad, 1.05);
        const tan = norm(along(mul(d, -Math.sin(m)), UP, Math.cos(m)));
        if (i === 0 || i === n - 1) { const [a, s] = i ? [v, 1] : [u, -1]; put([at(a, 0, -t2), at(a, 0, t2), at(a, out, t2), at(a, out, -t2)], mul(tan, s), 0.9); }
      }
    },
    climb = (...o: Parameters<typeof climbing> extends [Yard, ...infer A] ? A : never) => climbing(Y, ...o),
    // (`swept`: a way goes through it, and nothing lies on it: a gate on the floating islands)
    fallen = (at: V3[], big: number) => P.swept ? undefined : at.forEach((c, i) => {
      for (let j = 0; j < [1, 3, 6][Y.detail]; j++) {
        const e = (q: number) => h1(i * 7.3 + j * 3.1 + q * 1.7 + Y.ph),
          a = e(1) * TAU,
          r = big * (0.55 + 0.7 * e(2)) * (j ? 0.7 : 1);
        chunk(Y.m, [c[0] + Math.cos(a) * j * 0.3 * big * 2, r * 0.25, c[2] + Math.sin(a) * j * 0.3 * big * 2], [r, r * 0.62, r * 0.8], i * 9 + j + seed, tone(ramp(cs, e(3)), 0.95), Y.detail < 2);
      }
    }),
    K = k,
    jag = (s: number, id: number) => 0.55 * K * (h1(Math.floor(s / (0.7 * K)) * 2.7 + id + Y.ph) - 0.5),
    /** An arch in a wall that stands along z, its middle at z = c. */
    gate = (c: number, r: number, spring: number, tops: (z: number) => number, z0: number, z1: number, thick: number, a0 = 0, a1 = Math.PI) => {
      const w = 0.5 * K,
        W = straight([0, 0, z0], [0, 0, z1]),
        t = (s: number) => tops(z0 + s) + jag(s, 3);
      masonry(W.L, t, W.on, thick, [{ s: c - z0, r, y: -9, top: spring, arch: w }], z0), vault([0, spring, c], [0, 0, 1], r, w, thick, a0, a1);
      return { ...W, t };
    };
  if (habit === 0) {
    // one gate, its far side fallen to the shoulder
    const g = gate(0, 1.5 * K, 2.7 * K, (z) => K * lerp(6.2, 3.1, smooth(1.2, 2.9, z / K)) - 0.7 * K * smooth(-1.6, -2.9, z / K), -3 * K, 3 * K, 1.1 * K);
    climb(g.on, 0.9 * K, 5 * K, 1.6 * K, 0.55 * K, 1, g.t), fallen([[1.4 * K, 0, 2.4 * K], [-0.9 * K, 0, 3.4 * K], [1.9 * K, 0, 0.9 * K]], 0.5 * K);
  } else if (habit === 1) {
    // a round tower, half its height gone on one side
    const r = 2.5 * K,
      on = (s: number) => { const a = s / r; return { p: mul(azel(a, 0), r), n: azel(a, 0) }; },
      top = (s: number) => K * lerp(3.2, 8.5, smooth(-0.55, 0.85, -Math.cos(s / r - 0.7))) + jag(s, 5),
      slits: Gap[] = [{ s: 0, r: 0.5 * K, y: -9, top: 1.9 * K }, { s: TAU * r, r: 0.5 * K, y: -9, top: 1.9 * K }, { s: r * 2.3, r: 0.17 * K, y: 3.4 * K, top: 4.6 * K }, { s: r * 4.4, r: 0.17 * K, y: 4.9 * K, top: 6.1 * K }];
    masonry(TAU * r, top, on, 0.75 * K, slits, 11);
    climb(on, r * 4.9, 6 * K, 2.6 * K, 0.38 * K, 1, top), climb(on, r * 1.7, 4 * K, 1.8 * K, 0.38 * K, 1, top), fallen([[3.6 * K, 0, 1.6 * K], [3.2 * K, 0, 2.9 * K], [4.6 * K, 0, 0.2 * K]], 0.55 * K);
  } else if (habit === 2) {
    // a long wall with a window left in it, and a stub at right angles
    const A = straight([0, 0, -3.6 * K], [0, 0, 3.4 * K]),
      t = (s: number) => K * (2.0 + 3.6 * Math.exp(-(((s / K - 3.4) / 1.9) ** 2))) + jag(s, 7),
      B = straight([-0.4 * K, 0, -3.3 * K], [-3.2 * K, 0, -3.3 * K]),
      tb = (s: number) => K * lerp(2.6, 0.7, s / B.L) + jag(s, 9);
    masonry(A.L, t, A.on, 0.8 * K, [{ s: 3.4 * K, r: 0.62 * K, y: 1.3 * K, top: 3 * K, arch: 0.32 * K }], 1), masonry(B.L, tb, B.on, 0.8 * K, [], 2);
    vault([0, 3 * K, -0.2 * K], [0, 0, 1], 0.62 * K, 0.32 * K, 0.8 * K, 0, Math.PI), climb(A.on, 5.6 * K, 2.6 * K, 1.9 * K, 0.4 * K, 1, t), fallen([[1.2 * K, 0, 2.6 * K], [1.5 * K, 0, -2.2 * K]], 0.45 * K);
  } else if (habit === 3) {
    // the corner of a square tower
    const A = straight([1.9 * K, 0, -1.9 * K], [1.9 * K, 0, 2.6 * K]),
      B = straight([-2.6 * K, 0, -1.9 * K], [1.9 * K, 0, -1.9 * K]),
      ta = (s: number) => K * lerp(7.4, 1.2, smooth(0.8, 4.3, s / K)) + jag(s, 2),
      tb = (s: number) => K * lerp(1.8, 7.4, smooth(0.4, 3.4, s / K)) + jag(s, 4);
    masonry(A.L, ta, A.on, 0.85 * K, [{ s: 1.3 * K, r: 0.24 * K, y: 3.1 * K, top: 4.6 * K }], 5), masonry(B.L, tb, B.on, 0.85 * K, [{ s: 3.2 * K, r: 0.24 * K, y: 2.4 * K, top: 3.8 * K }], 6);
    climb(A.on, 3.2 * K, 3 * K, 2 * K, 0.43 * K, 1, ta), fallen([[2.9 * K, 0, 1.6 * K], [0.6 * K, 0, 1.4 * K], [-1.6 * K, 0, 0.6 * K]], 0.5 * K);
  } else if (habit === 4) {
    // a row of columns, on two steps: two still carry their beam, one is broken, one lies by it
    const R1 = 0.36 * K,
      full = 4.6 * K,
      drum = (Y.detail ? 0.92 : 9) * K, // (from afar its joints are not seen)
      flute = (c: V3) => (p: V3) => { const a = Math.atan2(p[2] - c[2], p[0] - c[0]); return tone(mix(ramp(cs, 0.6 + 0.3 * h1(Math.floor(p[1] / drum) + c[2])), moss, 0.35 * (1 - smooth(0.4, 1.4, p[1]))), (Y.detail === 2 ? 1 + 0.13 * Math.cos(a * 12) : 1) * mottle(p, 0.8, Y.ph)); },
      column = (z: number, H: number, whole: boolean) => {
        for (let y = 0.5 * K, i = 0; y < H - 0.05; i++) {
          const y1 = Math.min(H, y + drum),
            r = (q: number) => R1 * (1 - 0.16 * (q / full)),
            c: V3 = [0.02 * K * Math.sin(i * 3 + z), 0, z + 0.02 * K * Math.cos(i * 5 + z)];
          turned(Y, c, [[r(y) * 0.95, y], [r(y), y + 0.05 * K], [r(y1), y1 - 0.05 * K], [r(y1) * 0.95, y1]], [8, 12, 24][Y.detail], flute(c)), (y = y1);
        }
        if (whole) turned(Y, [0, 0, z], [[R1 * 0.85, H], [R1 * 1.35, H + 0.2 * K], [R1 * 1.4, H + 0.24 * K]], [8, 12, 20][Y.detail], () => cs[2]), timber(Y, [0, H + 0.34 * K, z - 0.56 * K], [0, H + 0.34 * K, z + 0.56 * K], 1.12 * K, 0.2 * K, cs[1]);
        else turned(Y, [0, 0, z], [[R1 * 0.9, H], [R1 * 0.5, H + 0.16 * K], [0.02, H + 0.1 * K]], [6, 8, 12][Y.detail], () => mix(cs[2], moss, 0.3));
      };
    for (const [y, w] of [[0.12, 1.15], [0.37, 0.85]]) for (let i = 0, m = [1, 4, 8][Y.detail]; i < m; i++) { const [a, b] = [i, i + 1].map((q) => lerp(-3.4 - 0.3 * (w - 0.85), 3.4 + 0.3 * (w - 0.85), q / m) * K); timber(Y, [0, y * K, a + 0.01], [0, y * K, b - 0.01], 2 * w * K, 0.26 * K, tone(ramp(cs, 0.25 + 0.5 * h1(i + y * 9)), 0.95)); }
    column(-2.7 * K, full, true), column(-0.9 * K, full, true), column(0.9 * K, 3.1 * K, false), column(2.7 * K, 1.7 * K, false);
    for (const [a, b, i] of [[-3.3, -1.8, 0], [-1.8, -0.35, 1]]) timber(Y, [0, full + 0.72 * K, a * K], [0, full + (0.72 - 0.02 * i) * K, b * K - 0.02], 0.8 * K, 0.56 * K, tone(cs[2], 0.95 + 0.06 * i)), Y.detail && timber(Y, [0, full + 1.06 * K, a * K], [0, full + 1.05 * K, b * K - 0.1 * i], 0.98 * K, 0.13 * K, cs[1]);
    for (const [x, z, yaw] of [[1.9, 1.2, 0.4], [2.3, 2.6, 1.1]]) { const d = azel(yaw, 0), p: V3 = [x * K, R1 * 0.8, z * K]; stick(Y, along(p, d, -0.46 * K), along(p, d, 0.46 * K), R1 * 0.95, R1 * 0.92, tone(cs[1], 0.97), { sides: [6, 10, 16][Y.detail], cut: cs[2] }), stick(Y, along(p, d, 0.46 * K), along(p, d, -0.46 * K), R1 * 0.95, R1 * 0.95, tone(cs[1], 0.97), { sides: [6, 10, 16][Y.detail], cut: cs[1] }); }
    fallen([[1.5 * K, 0, 3.4 * K], [-1.7 * K, 0, 1.8 * K]], 0.3 * K);
  } else {
    // two arches of a row that was longer
    const w = straight([0, 0, -4.4 * K], [0, 0, 4.4 * K]),
      t = (s: number) => K * lerp(5.2, 3.9, smooth(4.6, 8.4, s / K)) - K * 2.4 * smooth(7.6, 8.8, s / K) + 0.7 * jag(s, 8);
    masonry(w.L, t, w.on, 0.95 * K, [2.65, 6.15].map((c) => ({ s: c * K, r: 1.25 * K, y: -9, top: 2.4 * K, arch: 0.42 * K })), 1);
    for (const c of [-1.75, 1.75]) vault([0, 2.4 * K, c * K], [0, 0, 1], 1.25 * K, 0.42 * K, 0.95 * K, 0, Math.PI);
    climb(w.on, 4.4 * K, 4.4 * K, 1.4 * K, 0.48 * K, 1, t), fallen([[1.1 * K, 0, 4.4 * K], [-0.9 * K, 0, 5.1 * K]], 0.45 * K);
  }
  tufts(Y, steps(0, 7, 7).map((i): V3 => [0.75 * K * (i % 2 ? 1 : -1), 0, lerp(-2.6, 2.8, i / 7) * K]).filter((c) => !P.swept || Math.abs(c[2]) > 1.6 * K), 0.36);
  return built(Y);
};

// ------------------------------------------------------------ the bridge

/** Along x, its deck's top at y = 0 at either end; its middle is the origin. `span`: how long (m). It goes 1.6 m down to its footings. */
const plankbridge: Model = (seed, P) => {
  const Y = yard(seed, P),
    habit = habitOf(seed),
    L = Number(P.span ?? 8),
    wide = [1.5, 1.2, 1.7, 1.4, 1.1, 1.6][habit],
    grey = hex(["#7a7164", "#6d6458", "#857b6b", "#766a5a", "#716a60", "#7f7260"][habit]),
    dark = tone(grey, Y.detail ? 0.72 : 0.84),
    thick = [1.5, 1.2, 1][Y.detail], // (or they are gone from afar)
    // some rise to their middle, some have sagged
    bend = [0.1, -0.16, 0.34, 0.05, -0.1, 0.22][habit] * (L / 8),
    y = (x: number) => bend * (1 - (2 * x / L) ** 2),
    n = Math.round(L / [1.0, 0.42, 0.215][Y.detail]),
    gone = habit === 1 && Y.detail ? Math.floor(n * 0.64) : -1;
  for (const z of [-0.36, 0.36]) for (let i = 0, k = [2, 4, 6][Y.detail]; i < k; i++) { const [a, b] = [lerp(-L / 2 - 0.3, L / 2 + 0.3, i / k), lerp(-L / 2 - 0.3, L / 2 + 0.3, (i + 1) / k)]; stick(Y, [a, y(a) - 0.2, z * wide], [b, y(b) - 0.2, z * wide], 0.14, 0.14, dark); }
  for (let i = 0; i < n; i++) {
    if (i === gone) continue;
    const e = (q: number) => h1(i * 3.3 + q * 1.7 + Y.ph),
      x = lerp(-L / 2, L / 2, (i + 0.5) / n),
      off = 0.07 * (e(1) - 0.5),
      tilt = 0.03 * (e(2) - 0.5);
    timber(Y, [x - tilt, y(x) - 0.03 + 0.012 * (e(3) - 0.5), -wide / 2 + off], [x + tilt, y(x) - 0.03 + 0.012 * (e(4) - 0.5), wide / 2 + off], (L / n) * 0.93, 0.055, tone(mix(grey, hex("#9a917e"), 0.4 * e(5)), (Y.detail ? 0.84 : 1.04) + 0.3 * e(6)));
  }
  // rails: both sides, one, or a rope
  for (const s of habit === 4 ? [] : habit % 2 ? [1] : [-1, 1]) {
    const k = Math.max(2, Math.round(L / 2)),
      top = (x: number): V3 => [x, y(x) + 0.92 + 0.03 * Math.sin(x * 3 + s), s * (wide / 2 + 0.03)];
    for (let i = 0; i <= k; i++) { const x = lerp(-L / 2 + 0.12, L / 2 - 0.12, i / k), t = top(x); stick(Y, [x, y(x) - 0.3, t[2]], [t[0], t[1] + 0.06, t[2] + 0.03 * s], 0.055 * thick, 0.045 * thick, dark, { cut: tone(grey, 1.2) }); }
    for (let i = 0; i < k; i++) {
      const [a, b] = [i, i + 1].map((q) => top(lerp(-L / 2 + 0.12, L / 2 - 0.12, q / k)));
      if (habit === 3) for (let q = 0, m = [1, 3, 5][Y.detail]; q < m; q++) { const f = (t: number) => along(mix(a, b, t), UP, -0.16 * Math.sin(t * Math.PI)); stick(Y, f(q / m), f((q + 1) / m), 0.022 * thick, 0.022 * thick, hex("#8a7d62"), { sides: 3 }); }
      else stick(Y, a, b, 0.045 * thick, 0.04 * thick, grey);
      if (Y.detail && habit !== 3) stick(Y, along(a, UP, -0.42), along(b, UP, -0.42), 0.035 * thick, 0.03 * thick, tone(grey, 0.9));
    }
  }
  // its footings, stones laid at either bank; and for a long one trestles between
  for (const s of [-1, 1]) for (let j = 0, rows = [1, 3, 4][Y.detail]; j < rows; j++) for (let i = 0, m = [2, 3, 4][Y.detail]; i < m; i++) { const e = h1(i * 3 + j * 7 + s + Y.ph); chunk(Y.m, [s * (L / 2 + 0.15 + 0.12 * j), lerp(-0.35, -1.5, rows > 1 ? j / (rows - 1) : 0.5), lerp(-0.42, 0.42, i / (m - 1)) * wide * 1.15], [0.36, rows > 1 ? 0.27 : 0.75, ((wide * 0.62) / m) * (0.95 + 0.25 * e)], i + j * 5 + s * 3 + seed, tone(STONE[1], 0.8 + 0.35 * e), Y.detail < 2); }
  for (let i = 1, m = Math.floor((L - 0.1) / 5.5); i <= m; i++) { const x = lerp(-L / 2, L / 2, i / (m + 1)); for (const s of [-1, 1]) stick(Y, [x, y(x) - 0.3, s * wide * 0.34], [x, -2.4, s * wide * 0.55], 0.1, 0.11, dark); timber(Y, [x, y(x) - 0.38, -wide * 0.55], [x, y(x) - 0.38, wide * 0.55], 0.16, 0.16, dark); }
  tufts(Y, [-1, 1].flatMap((s) => [-1, 0.9].map((z): V3 => [s * (L / 2 + 0.25), 0, (z * wide) / 1.7])), 0.3);
  return built(Y, [0, 0], 0);
};

export const WAYSIDE_BUDGET: Record<string, number[]> = { cairn: [400, 950, 2300], standing: [100, 500, 1700], shrine: [260, 600, 1900], ruin: [500, 1800, 9500], plankbridge: [280, 750, 1500] };
export const WAYSIDE: Record<string, Model> = { cairn, standing, shrine, ruin, plankbridge };
