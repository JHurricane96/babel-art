// What in the great canyon is no land, because it hangs over: the roof of the long overhang in the far wall, the brow over the mouth of the spring; and the spring's falls and the green beside them. Their shapes are the
// concept session's (newlands.ts, `overhangRoof`, `SPRING`, `springWater`). Each is told in the world's own directions from a place in the canyon: x east, y up, z SOUTH, as the models are.
import type { MeshData, Model, Params } from "../concept/models/types";
import { type V3, Mesh, cross, hex, lerp, mix, norm, smooth, sub, tone, tube } from "../concept/models/mesh";
import { PAINTED } from "../concept/models/painted-kinds";
import { vnoise } from "../vista/common";
import { ground } from "../vista/land";
import { OVERHANG, SPRING, canyonWay, overhangAt, overhangRoof, springWater } from "./newlands";
import { SITS } from "./marks";
import { placed } from "./regions";

const LAND = "Great canyon",
  h1 = (x: number) => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); },
  /** How high the canyon's 0 (its rim) lies in the world, by the way at `s`. */
  zero = (s: number) => { const o = placed(LAND, s, 0)!; return ground(o.x, o.z) - canyonWay(s); },
  /** From a place in the canyon (`s0`, `d0`, at the height `h0` of the canyon's): any other, as a model has it. */
  from = (s0: number, d0: number, h0: number) => { const o = placed(LAND, s0, d0)!; return (s: number, d: number, h: number): V3 => { const q = placed(LAND, s, d)!; return [q.x - o.x, h - h0, -(q.z - o.z)]; }; };
/** The beds of its walls, from the river up (heights over the rim), as the ground's own shader comes out. */
const BEDS: [number, string][] = [[-326, "#6a5a63"], [-306, "#c9a386"], [-262, "#b07f86"], [-236, "#c08f96"], [-190, "#a3a393"], [-168, "#d8a75e"], [-122, "#cba9a4"], [-92, "#a8a78e"], [-76, "#f0dcb2"], [-44, "#dcb886"], [-34, "#f0deba"], [4, "#e9cf9c"]],
  bed = (h: number, x: number, z: number): V3 => {
    const q = h + 7 * (vnoise(x / 80, z / 80, 5) - 0.5);
    let i = 0;
    while (i < BEDS.length - 2 && BEDS[i + 1][0] < q) i++;
    return tone(mix(hex(BEDS[i][1]), hex(BEDS[i + 1][1]), smooth(0.35, 0.65, (q - BEDS[i][0]) / (BEDS[i + 1][0] - BEDS[i][0]))), 0.86 + 0.26 * vnoise(x / 3, h / 2.4 + z / 9, 7));
  };
/** A net of points as faces that look the way `out` says. */
function sheet(m: Mesh, G: V3[][], colour: (p: V3, i: number, j: number) => V3, up: boolean, ring = false) {
  const N = G.length, M = G[0].length,
    id = G.map((r, i) => r.map((p, j) => {
      const a = G[ring ? (i + N - 1) % N : Math.max(0, i - 1)][j], b = G[ring ? (i + 1) % N : Math.min(N - 1, i + 1)][j];
      let n = norm(cross(sub(b, a), sub(r[Math.min(M - 1, j + 1)], r[Math.max(0, j - 1)])));
      if (!ring && n[1] < 0 === up) n = [-n[0], -n[1], -n[2]];
      return m.v(p, colour(p, i, j), n);
    }));
  for (let i = 0; i < (ring ? N : N - 1); i++) for (let j = 0; j < M - 1; j++) { const k = (i + 1) % N; m.quad(id[i][j], id[k][j], id[k][j + 1], id[i][j + 1]); }
}
export const canyonroof: Model = (_s, P: Params) => {
  const fine = Number(P.detail ?? 1), N = [48, 110, 200][fine], M = [6, 12, 22][fine], [s0, d0, h0] = SITS.roof, at = from(s0, d0, h0), m = new Mesh("solid"),
    row = (up: boolean) => Array.from({ length: N + 1 }, (_, i) => {
      const ds = lerp(-OVERHANG.half + 0.4, OVERHANG.half - 0.4, i / N);
      let front = 22;
      while (front < 78 && overhangRoof(ds, front + 0.25)) front += 0.25;
      return Array.from({ length: M + 1 }, (_, j): V3 => { const q = lerp(22, front, j / M), o = overhangRoof(ds, q) ?? overhangRoof(ds, front)!, [s, d] = overhangAt(ds, q); return at(s, d, up ? o.top : o.under); });
    }),
    top = row(true), under = row(false), paint = (dark: number) => (p: V3): V3 => tone(bed(p[1] + h0, p[0], p[2]), dark);
  sheet(m, top, paint(1), true);
  sheet(m, under, paint(0.62), false);
  // (where the two meet: its brow, and its ends)
  const M1 = top.map((r, i) => [r[M], under[i][M]]);
  sheet(m, M1, paint(0.94), true);
  return m.done();
};
export const canyonbrow: Model = (_s, P: Params) => {
  const fine = Number(P.detail ?? 1), N = [18, 36, 60][fine], M = [9, 18, 30][fine], [s0, d0, h0] = SITS.spring, at = from(s0, d0, h0), m = new Mesh("solid"), [L, H, D] = SPRING.brow.size, [bs, bd] = SPRING.brow.at,
    G = Array.from({ length: N }, (_, i) => Array.from({ length: M + 1 }, (_, j): V3 => {
      const a = (i / N) * 2 * Math.PI, b = (j / M - 0.5) * Math.PI, k = 1 + 0.3 * (vnoise(Math.cos(a) * 2 + 3, b * 2 + Math.sin(a) * 2, 5) - 0.5), u = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7, w = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.7, c = Math.max(0, Math.cos(b)) ** 0.6;
      return at(s0 + bs + (L / 2) * u * c * k, bd + (D / 2 + 3) * w * c * k - 2, SPRING.brow.foot + H / 2 + (H / 2) * Math.sin(b) * k + (b < 0 ? 2.4 * (1 - Math.abs(u)) : 0));
    }));
  sheet(m, G, (p, _i, j) => tone(bed(p[1] + h0, p[0], p[2]), j < M * 0.4 ? 0.7 : 1), true, true);
  return m.done();
};
/** What falls: out of the mouth into the pool, over the four banks, and from the edge down to the river. And what grows and hangs where it is wet. */
export const canyonfalls: Model = (_s, P: Params) => {
  const fine = Number(P.detail ?? 1), [s0, d0, h0] = SITS.spring, at = from(s0, d0, h0), base = zero(s0), m = new Mesh("solid"), green = new Mesh("foliage"),
    white = hex("#f4fafa"), blue = hex("#9cc6d4"), falls: [V3, V3, number][] = [
      [[s0 + 5, -118, SPRING.mouth], [s0 + 5, -106, SPRING.top - 0.3], 9], [[s0 + 9, -118, SPRING.mouth], [s0 + 10, -107, SPRING.top - 0.3], 5],
    ],
    w = springWater((s, d) => { const o = placed(LAND, s, d)!; return ground(o.x, o.z) - base; });
  for (let i = 1, a = 0; i <= w.length; i++) { if (i < w.length && w[i - 1][2] - w[i][2] > 1) continue; if (i - a > 1) falls.push([w[a], w[i - 1], 4.4]); a = i; }
  falls.forEach(([top, foot, wide], f) => {
    const drop = top[2] - foot[2], n = [3, 6, 10][fine], s = [4, 8, 14][fine], out = Math.min(0.9, 0.25 + drop / 80);
    for (let i = 0; i < n; i++) {
      const o = (i / (n - 1) - 0.5) * wide, late = 0.03 * h1(i * 3.1 + f), long = 0.9 + 0.1 * h1(i * 7.7 + f * 2),
        p = Array.from({ length: s + 1 }, (_, j): V3 => { const q = (j / s) * long; return at(lerp(top[0], foot[0], q) + o * (1 + 0.25 * q) + 0.25 * Math.sin(q * 9 + i * 2 + f), lerp(top[1], foot[1], Math.min(1, q ** out)) + 0.3 * h1(i + f * 5), top[2] + 0.15 - drop * Math.max(0, q - late) ** 1.7); });
      tube(m, { p, r: p.map((_, j) => ((0.62 * wide) / n) * (0.8 + 0.5 * (j / s)) * (0.8 + 0.4 * h1(i * 5.3 + f))), w: p.map(() => 0) }, 4, (j, k) => mix(white, blue, 0.75 * h1(j * 2.3 + k + i * 1.7 + f) * (1 - 0.5 * (j / s))), { open: 1 });
    }
    // (and the foam where it comes down)
    if (fine && drop > 3) for (let i = 0; i < 7; i++) { const a = i * 0.9, r = wide * (0.25 + 0.4 * h1(i + f * 3)), c = at(foot[0] + r * Math.cos(a), foot[1] + 0.6 * r * Math.sin(a), foot[2] + 0.1), t = 0.5 + 0.7 * h1(i * 2 + f); tube(m, { p: [[c[0] - t, c[1], c[2]], [c[0], c[1] + 0.35 * t, c[2]], [c[0] + t, c[1], c[2]]], r: [0.05, 0.6 * t, 0.05], w: [0, 0, 0] }, 5, () => white, { open: 1 }); }
  });
  // the green that hangs from the wet rock on both sides of the mouth
  const G = ["#5f9a40", "#8cc050", "#3f7a38"].map(hex), n = [30, 110, 190][fine], s = [2, 4, 6][fine];
  for (let i = 0; i < n; i++) {
    const e = (h1(i * 1.7) + h1(i * 3.3 + 1) - 1) * 21, l = 3 + 13 * h1(i * 5.1) ** 1.3, wide = (0.16 + 0.2 * h1(i * 2.9)) * [2.2, 1.3, 1][fine], c = G[i % 3], y = SPRING.mouth - 1 + (h1(i * 4.7) < 0.4 ? 11 : -11 * h1(i * 6.1)), d = -119.5 + 2 * h1(i * 8.3);
    if (Math.abs(e - 1) < 4.6 && y < SPRING.mouth) continue;
    const p = Array.from({ length: s + 1 }, (_, j): V3 => at(s0 + 6 + e + 0.3 * Math.sin(j + i), d + 0.8 * (j / s), y - l * (j / s)));
    tube(green, { p, r: p.map((_, j) => wide * (1 - 0.8 * (j / s))), w: p.map((_, j) => 0.5 * (j / s)) }, 3, (j, k) => tone(c, 0.8 + 0.3 * h1(j * 3 + k + i)), { open: 0.9 });
  }
  return [m.done(), green.done()].filter((q): q is MeshData => q.positions.length > 0);
};
/** A tree that stands in one place of a country and nowhere else (`kind`). */
export const onetree: Model = (seed, P: Params) => PAINTED[String(P.kind)](seed, { h: P.h, detail: P.detail });
