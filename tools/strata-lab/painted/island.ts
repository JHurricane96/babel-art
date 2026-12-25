// The body of a floating island (docs/strata-islands.md): the top as a net of points, which the ground's own shader paints where the fine land lies (ground.ts, `crown`), the same net plainly coloured and a little
// lower for whoever sees it from beyond that, and the rock that hangs below (the artist's `islebody`). Edge and
// height are told by the country (../vista/aloft.ts); one shape at any distance.
import type { MeshData, Model } from "../concept/models/types";
import { LANDS } from "../concept/models/painted-lands";
import { BIOMES } from "../../../engine/strata/biomes";
import { floorOf } from "./floors";
import type { Top } from "../vista/aloft";
import { hash2, smooth, vnoise } from "../vista/common";
import { G, ground, tops } from "../vista/land";

type V3 = [number, number, number];
const TAU = 6.283185307,
  mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  tone = (c: V3, k: number): V3 => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)],
  hex = (h: string): V3 => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as V3;
/** The top of an island as a net, rings round its middle, some `step` m wide: places from its middle (east, and SOUTH) with their heights in the world, and triangles that look up. Its outermost ring is the edge itself. */
export function net(t: Top, step: number): { at: Float32Array; tri: number[]; round: number } {
  const wide = t.reach,
    round = 120 * Math.max(1, Math.round((wide * TAU) / 120 / step / 1.4)),
    rings = Math.max(6, Math.round(wide / step)),
    at = new Float32Array((1 + rings * round) * 3),
    tri: number[] = [];
  at.set([0, t.ground(t.x, t.z).h, 0]);
  for (let k = 1; k <= rings; k++)
    for (let i = 0; i < round; i++) {
      const a = (i / round) * TAU, r = (t.rim(a) * k) / rings, x = Math.cos(a) * r, z = Math.sin(a) * r;
      at.set([x, t.ground(t.x + x, t.z - z).h, z], (1 + (k - 1) * round + i) * 3);
      const j = (i + 1) % round, p = 1 + (k - 1) * round, q = p - round;
      if (k === 1) tri.push(0, p + j, p + i);
      else tri.push(q + i, p + j, p + i, q + i, q + j, p + j);
    }
  return { at, tri, round };
}
/** `k`: which of the land's islands. Its middle is where that is, at the height of its top there. */
export const isle: Model = (_seed, P) => {
  const k = Number(P.k), t = tops()[k], fine = Number(P.detail ?? 1) > 0, y0 = t.ground(t.x, t.z).h, look = BIOMES[t.biome],
    grass = hex(look.grass), earth = hex(look.earth),
    pos: number[] = [], col: number[] = [], nor: number[] = [], open: number[] = [],
    /** One triangle, as flat as `flat` says and for the rest as `way` has it, its front to that side. */
    face = (q: { p: V3; c: V3; o: number }[], flat: number, way: V3) => {
      const [a, b, c] = q.map((v) => v.p), u: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
      if (l < 1e-6) return;
      if (n[0] * way[0] + n[1] * way[1] + n[2] * way[2] < 0) (n[0] = -n[0]), (n[1] = -n[1]), (n[2] = -n[2]), q.reverse();
      const w: V3 = [0, 1, 2].map((e) => (flat * n[e]) / l + (1 - flat) * way[e]) as V3, m = Math.hypot(...w) || 1;
      for (const { p, c, o } of q) pos.push(...p), col.push(...c), nor.push(w[0] / m, w[1] / m, w[2] / m), open.push(o);
    };
  // its top, half a metre under what the ground's shader paints, and under all that lies within a step: the rock on it stands in steps of 3 m, and this net is wider than the other
  {
    const { at, tri } = net(t, fine ? 4 : 7),
      of = (i: number) => {
        const least = [0, 1, 2, 3, 4, 5, 6, 7].reduce((y, d) => Math.min(y, t.ground(t.x + at[i * 3] + 3 * Math.cos(d * 0.785), t.z - at[i * 3 + 2] + 3 * Math.sin(d * 0.785)).h), at[i * 3 + 1]),
          p: V3 = [at[i * 3], least - y0 - 0.5, at[i * 3 + 2]], own = t.land?.(t.x + p[0], t.z - p[2]), green = own === undefined ? grass : hex(floorOf(own)[0][0]), q = Math.hypot(p[0], p[2]) / t.rim(Math.atan2(p[2], p[0]));
        return { p, c: tone(mix(green, earth, smooth(0.9, 0.99, q)), 0.9 + 0.2 * vnoise(p[0] / 5, p[2] / 5, 951)), o: 1 };
      };
    for (let i = 0; i < tri.length; i += 3) face([of(tri[i]), of(tri[i + 1]), of(tri[i + 2])], 0.7, [0, 1, 0]);
  }
  const m: MeshData = { positions: Float32Array.from(pos), colors: Float32Array.from(col), normals: Float32Array.from(nor), open: Float32Array.from(open), kind: "solid" };
  // the rock beneath: the artist's, hung under this edge. Which of its eight hangs where is chosen so that no two alike are neighbours; deep, the narrow ones up to three times as deep as wide, as far as the valley has room
  const edge = Array.from({ length: 240 }, (_, i) => (i / 240) * TAU).map((a) => ({ r: t.rim(a), y: t.ground(t.x + Math.cos(a) * t.rim(a), t.z - Math.sin(a) * t.rim(a)).h - y0 })),
    of = (f: (e: { r: number; y: number }) => number) => edge.reduce((a, e) => a + f(e), 0) / edge.length,
    mean = of((e) => e.y),
    wide = 2 * Math.sqrt(of((e) => e.r * e.r));
  let room = 1e9;
  for (let x = -t.reach; x <= t.reach; x += 14) for (let z = -t.reach; z <= t.reach; z += 14) if (t.inside(t.x + x, t.z + z) > 0) room = Math.min(room, y0 + mean - Math.max(ground(t.x + x, t.z + z), G.level) - 24);
  const deep = Math.max(0.5 * wide, Math.min(room, wide * (1.35 + 1.1 * smooth(150, 60, wide) + 0.6 * hash2(k, 3, 958)))),
    rock = [LANDS.islebody([3, 1, 2, 0, 5, 7, 7, 4, 2, 6, 3, 1, 5, 0, 7, 3, 4][k % 17], { rim: edge.map((e) => e.r.toFixed(2)).join(","), high: edge.map((e) => (e.y - mean).toFixed(2)).join(","), deep, detail: fine ? 2 : 1, turf: look.grass })].flat();
  for (const b of rock) for (let i = 1; i < b.positions.length; i += 3) b.positions[i] += mean;
  return [m, ...rock];
};
/** Whether a place is on a floating island, or so near its edge that it may not stand there. */
export const aloftAt = (x: number, z: number) => tops().some((t) => t.inside(x, z) > -1e8);
/** Whether anything `r` m wide has room at a place, as far as the islands are concerned: on one of them, or below and clear of them. */
export const roomAloft = (x: number, z: number, r: number) => tops().every((t) => { const i = t.inside(x, z); return i < -1e8 || i > 1 + r; });
