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
/** The corners of an island's edge, by their angles: some `step` m from one to the next along the edge, where it runs aslant too. Land and rock both go by them, or one looks in between the two. */
export function corners(t: Top, step: number): number[] {
  const M = 1440, far = [0];
  let [x, z] = [t.rim(0), 0];
  for (let i = 1; i <= M; i++) { const a = (i / M) * TAU, r = t.rim(a), [u, v] = [r * Math.cos(a), r * Math.sin(a)]; far.push(far[i - 1] + Math.hypot(u - x, v - z)); [x, z] = [u, v]; }
  // (half by the way along it, half by the turn: or a long straight side would leave none for the others)
  const all = far[M], n = 8 * Math.max(6, Math.round(all / step / 8)), at = (i: number) => 0.7 * (far[i] / all) + 0.3 * (i / M), out: number[] = [];
  for (let k = 0, i = 0; k < n; k++) { while (at(i + 1) < k / n) i++; out.push(((i + (k / n - at(i)) / (at(i + 1) - at(i))) / M) * TAU); }
  return out;
}
/** The top of an island as a net, rings round its middle, some `step` m wide: places from its middle (east, and SOUTH) with their heights in the world, and triangles that look up. Its outermost ring is the edge
 * itself, its last `round` points. (Where the rings are half as long, a quarter, an eighth, they have half as many corners, a quarter, an eighth: or it would be finest where nobody needs it. The small ones have few enough.) */
export function net(t: Top, step: number): { at: Float32Array; tri: number[]; round: number } {
  const wide = t.reach,
    angles = corners(t, 1.3 * step),
    round = angles.length,
    rings = Math.max(6, Math.round(wide / step)),
    every = (k: number) => (round < 96 || k > rings / 2 ? 1 : k > rings / 4 ? 2 : k > rings / 8 ? 4 : 8),
    // (further in they run rounder than the edge itself: two rings that follow its every notch with unlike corners would cross there)
    rim = angles.map((a) => t.rim(a)), near = Math.max(2, Math.min(12, Math.round(round / 32))), rounder = rim.map((_, i) => { let s = 0; for (let j = -near; j <= near; j++) s += rim[(i + j + round) % round] * (near + 1 - Math.abs(j)); return s / (near + 1) ** 2; }),
    at: number[] = [0, t.ground(t.x, t.z).h, 0],
    tri: number[] = [];
  let q = 0;
  for (let k = 1; k <= rings; k++) {
    const e = every(k), n = round / e, p = at.length / 3;
    for (let i = 0; i < round; i += e) {
      const a = angles[i], f = k / rings, r = f * (rounder[i] + (rim[i] - rounder[i]) * smooth(0.5, 1, f)), x = Math.cos(a) * r, z = Math.sin(a) * r;
      at.push(x, t.ground(t.x + x, t.z - z).h, z);
    }
    if (k === 1) for (let i = 0; i < n; i++) tri.push(0, p + ((i + 1) % n), p + i);
    else if (every(k - 1) === e) for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri.push(q + i, p + j, p + i, q + i, q + j, p + j); }
    else for (let i = 0; i < n / 2; i++) { const j = (i + 1) % (n / 2), o = p + 2 * i; tri.push(q + i, o + 1, o, q + i, q + j, o + 1, q + j, p + 2 * j, o + 1); }
    q = p;
  }
  return { at: Float32Array.from(at), tri, round };
}
/** How low the land of an island lies, square by square, over (or under) `y`, for the rock beneath: that is told nothing else of it but its edge. The squares' breadth, how many there are each way from the middle, and the least height in each. */
const lowest = (t: Top, y: number): string => {
  const n = 20, w = t.reach / n, out = [w.toFixed(2), n];
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
    let h = 1e3;
    for (const v of [-0.5, -0.17, 0.17, 0.5]) for (const u of [-0.5, -0.17, 0.17, 0.5]) { const x = t.x + (i + u) * w, z = t.z - (j + v) * w; if (t.inside(x, z) > 0) h = Math.min(h, t.ground(x, z).h - y); }
    out.push(h.toFixed(1));
  }
  return out.join();
};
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
      },
      all = Array.from({ length: at.length / 3 }, (_, i) => of(i));
    for (let i = 0; i < tri.length; i += 3) face([all[tri[i]], all[tri[i + 1]], all[tri[i + 2]]], 0.7, [0, 1, 0]);
  }
  const m: MeshData = { positions: Float32Array.from(pos), colors: Float32Array.from(col), normals: Float32Array.from(nor), open: Float32Array.from(open), kind: "solid" };
  // the rock beneath: the artist's, hung under this edge, from the very corners of the land (ground.ts, `crown`). Which of its eight hangs where is chosen so that no two alike are neighbours; deep, the narrow ones up to three times as deep as wide, as far as the valley has room
  const edge = Array.from({ length: 240 }, (_, i) => (i / 240) * TAU).map((a) => ({ r: t.rim(a), y: t.ground(t.x + Math.cos(a) * t.rim(a), t.z - Math.sin(a) * t.rim(a)).h - y0 })),
    of = (f: (e: { r: number; y: number }) => number) => edge.reduce((a, e) => a + f(e), 0) / edge.length,
    mean = of((e) => e.y),
    wide = 2 * Math.sqrt(of((e) => e.r * e.r));
  let room = 1e9;
  for (let x = -t.reach; x <= t.reach; x += 14) for (let z = -t.reach; z <= t.reach; z += 14) if (t.inside(t.x + x, t.z + z) > 0) room = Math.min(room, y0 + mean - Math.max(ground(t.x + x, t.z + z), G.level) - 24);
  const deep = Math.max(0.5 * wide, Math.min(room, wide * (1.35 + 1.1 * smooth(150, 60, wide) + 0.6 * hash2(k, 3, 958)))),
    rock = [LANDS.islebody([3, 1, 2, 0, 5, 7, 7, 4, 2, 6, 3, 1, 5, 0, 7, 3, 4][k % 17], { deep, detail: fine ? 2 : 1, turf: look.grass, land: lowest(t, y0 + mean), edge: corners(t, 1.3 * (t.trodden ? 2.2 : 5)).map((a) => { const r = t.rim(a), x = Math.cos(a) * r, z = Math.sin(a) * r; return [x, t.ground(t.x + x, t.z - z).h - y0 - mean, z].map((v) => v.toFixed(2)).join(); }).join(),
      // (blade by blade where one comes close to it: beside the way, and where the bridges land)
      near: t.trodden ? corners(t, 1.3 * 2.2).map((a) => { const r = t.rim(a); return Math.abs(t.local(t.x + Math.cos(a) * r, t.z - Math.sin(a) * r)[1]) < 32 ? 1 : 0; }).join() : undefined })].flat();
  for (const b of rock) for (let i = 1; i < b.positions.length; i += 3) b.positions[i] += mean;
  return [m, ...rock];
};
/** Whether a place is on a floating island, or so near its edge that it may not stand there. */
export const aloftAt = (x: number, z: number) => tops().some((t) => t.inside(x, z) > -1e8);
/** Whether anything `r` m wide has room at a place, as far as the islands are concerned: on one of them, or below and clear of them. */
export const roomAloft = (x: number, z: number, r: number) => tops().every((t) => { const i = t.inside(x, z); return i < -1e8 || i > 1 + r; });
