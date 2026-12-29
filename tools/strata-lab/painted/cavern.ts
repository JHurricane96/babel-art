// The roof over the tunnel through the glowing caves (caves.ts): the land there tells the floor and the walls, as a cut through the ridge, and this lies over the cut. Above it is the ridge, below it the vault; both ends show how thick it is,
// and over the island in the hall there is a hole in it. In the world's own directions, x east, y up, z SOUTH, as canyon.ts has it.
import type { MeshData, Model, Params } from "../concept/models/types";
import { type V3, Mesh, cross, hex, lerp, mix, norm, smooth, sub, tone } from "../concept/models/mesh";
import { hash2, vnoise } from "../vista/common";
import { ground } from "../vista/land";
import { CAVE, caveIn, caveLine, caveRoof } from "./caves";
import { placed } from "./regions";

const LAND = "Glowing caves", LAP = 11;
/** How high the caves' 0 (the way before the ridge) lies in the world. */
const zero = () => { const o = placed(LAND, 700, 0)!; return ground(o.x, o.z) - 0.1; };
const ROCK = ["#4a4468", "#5d5486", "#3c4a6e", "#6c5a8c"].map(hex), STONE = ["#8d8a86", "#77757a", "#9d978c"].map(hex), TURF = hex("#64843e"), MOSS = hex("#3f8f8c");
export const caveroof: Model = (_s, P: Params) => {
  const fine = Number(P.detail ?? 1), { mid: MID, hd: HD } = CAVE, long = (CAVE.out - CAVE.mouth) / 960, N = Math.round([70, 150, 320][fine] * long), M = [12, 24, 72][fine], o = placed(LAND, MID, 0)!, h0 = ground(o.x, o.z) - zero(), m = new Mesh("solid"),
    where = (s: number, d: number) => placed(LAND, s, d)!, p3 = (s: number, d: number, h: number): V3 => { const q = where(s, d); return [q.x - o.x, h - h0, -(q.z - o.z)]; },
    // (as far to each side as the cave goes there, and a little into the rock)
    edge = (s: number, side: 1 | -1) => { let q = 0, last = 0; for (; q < 262; q += 2) if (caveIn(s, caveLine(s) + side * q) > -LAP) last = q; return last; },
    // (and from one row to the next no more than a metre less for each metre: where the hall ends in the passage it went from 72 m to 28 within 6, and the few meshes between lay as flat wedges with straight edges across both walls; the tester,
    // 27 December 2026. What is wider now lies in the rock, under its skin and under the floor)
    // (its rows lie three to four times as near to each other where a hall ends: the wall there stands across the way, and with 3 m from row to row it was a fence of flat boards; 29 December 2026)
    A = ((a0: number, b0: number) => { const T = 2000, w = Array.from({ length: T }, (_, i) => { const s = lerp(a0, b0, (i + 0.5) / T); return CAVE.halls.some((h) => (s > h.from - 27 && s < h.from + 8) || (s > h.to - 8 && s < h.to + 27)) ? 3.4 : 1; }), all = w.reduce((a, b) => a + b, 0), out = [a0]; let sum = 0; for (let i = 0; i < T; i++) { for (; out.length < N && (out.length / N) * all <= sum + w[i]; ) out.push(lerp(a0, b0, (i + ((out.length / N) * all - sum) / w[i]) / T)); sum += w[i]; } out.push(b0); return out; })(CAVE.mouth + 2.2, CAVE.out - 2.2),
    along = (i: number) => A[i], rows = ([-1, 1] as const).map((side) => { const w = Array.from({ length: N + 1 }, (_, i) => edge(along(i), side)), by = (i: number) => along(i + 1) - along(i); for (let i = 1; i <= N; i++) w[i] = Math.max(w[i], w[i - 1] - by(i - 1)); for (let i = N; i--; ) w[i] = Math.max(w[i], w[i + 1] - by(i)); return w; }),
    G = Array.from({ length: N + 1 }, (_, i) => { const s = along(i), l = caveLine(s) - rows[0][i], r = caveLine(s) + rows[1][i]; return Array.from({ length: M + 1 }, (_, j) => {
      let a = s, b = lerp(l, r, j / M); const q = Math.hypot(a - MID, b - HD), hole = q < CAVE.hole + 1; if (hole && q > 0.01) { a = MID + ((a - MID) / q) * (CAVE.hole + 1); b = HD + ((b - HD) / q) * (CAVE.hole + 1); }
      const w = where(a, b), got = caveRoof(a, b, w.x, w.z, 240) ?? caveRoof(a + (a > MID ? 5 : -5), b, w.x, w.z, 240) ?? { top: 34, under: 24 }, deep = 6 * smooth(-LAP - 1, -LAP - 7, caveIn(a, b)); return { s: a, d: b, hole, top: p3(a, b, got.top - deep), under: p3(a, b, got.under) }; }); });
  const vault = (p: V3): V3 => { const v = vnoise(p[0] / 26, p[2] / 26, 751), c = mix(mix(ROCK[0], ROCK[1], smooth(0.3, 0.7, v)), ROCK[2 + (vnoise(p[0] / 60, p[2] / 60, 752) > 0.5 ? 1 : 0)], 0.5 * smooth(0.4, 0.8, vnoise(p[0] / 11, p[1] / 5 + p[2] / 11, 753))); return tone(mix(c, MOSS, 0.5 * smooth(0.66, 0.86, vnoise(p[0] / 17, p[2] / 17, 754))), 0.8 + 0.4 * vnoise(p[0] / 4, p[2] / 4 + p[1] / 3, 755)); },
    crown = (p: V3, n: V3): V3 => mix(tone(mix(STONE[0], STONE[1 + (vnoise(p[0] / 30, p[1] / 9, 756) > 0.5 ? 1 : 0)], vnoise(p[0] / 9, p[1] / 6 + p[2] / 9, 757)), 0.9 + 0.2 * vnoise(p[0] / 3, p[2] / 3, 758)), TURF, smooth(0.62, 0.8, n[1]));
  const lay = (key: "top" | "under", up: boolean) => {
    const id = G.map((r, i) => r.map((g, j) => { const a = G[Math.max(0, i - 1)][j][key], b = G[Math.min(N, i + 1)][j][key], c = r[Math.max(0, j - 1)][key], d = r[Math.min(M, j + 1)][key]; let n = norm(cross(sub(b, a), sub(d, c))); if (n[1] < 0 === up) n = [-n[0], -n[1], -n[2]]; if (!n.every(Number.isFinite)) n = [0, up ? 1 : -1, 0]; return m.v(g[key], up ? crown(g[key], n) : vault(g[key]), n); }));
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) if (!(G[i][j].hole && G[i + 1][j].hole && G[i][j + 1].hole && G[i + 1][j + 1].hole)) m.quad(id[i][j], id[i + 1][j], id[i + 1][j + 1], id[i][j + 1]);
  };
  lay("top", true); lay("under", false);
  // its two ends, and the shaft of the hole
  for (const [row, dir] of [[G[0], -1], [G[N], 1]] as const) { const out = where(row[0].s, 0).on, n: V3 = [out[0] * dir, 0, -out[1] * dir], K = 4, id = row.map((g) => Array.from({ length: K + 1 }, (_, k) => { const p: V3 = [g.top[0], lerp(g.under[1], Math.max(g.top[1], g.under[1] + 1), k / K), g.top[2]]; return m.v(p, crown(p, n), n); })); for (let j = 0; j < M; j++) for (let k = 0; k < K; k++) m.quad(id[j][k], id[j + 1][k], id[j + 1][k + 1], id[j][k + 1]); }
  { const K = [16, 30, 48][fine], ring = Array.from({ length: K }, (_, i) => { const a = (i / K) * 2 * Math.PI, s = MID + (CAVE.hole + 1) * Math.cos(a), d = HD + (CAVE.hole + 1) * Math.sin(a), w = where(s, d), g = caveRoof(s + 4 * Math.cos(a), d + 4 * Math.sin(a), w.x, w.z, 40) ?? { top: 250, under: 66 }, c = p3(MID, HD, 0); return [0, 0.12, 0.3, 0.6, 1].map((k): V3 => { const p = p3(s, d, lerp(g.under, g.top, k)), q = 1 + 0.5 * k + 0.16 * (vnoise(i / 3 + 9, k * 6, 759) - 0.5); return [c[0] + (p[0] - c[0]) * q, p[1], c[2] + (p[2] - c[2]) * q]; }); }), c = p3(MID, HD, 0),
      id = ring.map((r) => r.map((p) => { const n = norm([c[0] - p[0], 0.2, c[2] - p[2]]); return m.v(p, crown(p, [n[0], 0.5, n[2]]), n); })); for (let i = 0; i < K; i++) for (let k = 0; k < 4; k++) m.quad(id[i][k], id[(i + 1) % K][k], id[(i + 1) % K][k + 1], id[i][k + 1]); }
  return m.done();
};
/** A group of glowing toadstools: caps as dark as slate over lit gills, on stems that shine through. `h`: how high the highest stands (m). They go some way under the ground, or the water. */
export const glowcaps: Model = (seed, P: Params): MeshData[] => {
  const h = Number(P.h ?? 8), fine = Number(P.detail ?? 1), K = [9, 14, 22][fine], body = new Mesh("solid"), lit = new Mesh("emissive"), r = (i: number) => hash2(seed * 7 + i, i * 3 + 1, 771), CAP = [hex("#1f4c5c"), hex("#2f6f78"), hex("#4a5a8c")], N = 3 + Math.floor(3 * r(1));
  for (let i = 0; i < N; i++) {
    const tall = i ? h * (0.28 + 0.5 * r(10 + i)) : h, a = i * 2.4 + 6 * r(2), away = i ? 0.22 * h + 0.32 * h * r(20 + i) : 0, x = Math.cos(a) * away, z = Math.sin(a) * away, lean: V3 = [0.13 * tall * (r(30 + i) - 0.5), 0, 0.13 * tall * (r(40 + i) - 0.5)], wide = tall * (0.36 + 0.16 * r(50 + i)), thick = 0.055 * tall + 0.05,
      ring = (m: Mesh, k: (j: number) => [p: V3, c: V3, n: V3]) => Array.from({ length: K + 1 }, (_, j) => { const [p, c, n] = k(j); return m.v(p, c, n); }), on = (j: number): [number, number] => [Math.cos((j / K) * 2 * Math.PI), Math.sin((j / K) * 2 * Math.PI)],
      join = (m: Mesh, R: number[][]) => { for (let q = 0; q + 1 < R.length; q++) for (let j = 0; j < K; j++) m.quad(R[q][j], R[q + 1][j], R[q + 1][j + 1], R[q][j + 1]); },
      mid = (t: number): V3 => [x + lean[0] * t * t, lerp(-6.5, tall, t), z + lean[2] * t * t], top = mid(1);
    // the stem, brightest under the cap
    join(lit, [0, 0.35, 0.55, 0.75, 0.9, 1].map((t) => { const c = mid(t), w = thick * (1.7 - 1.1 * smooth(0.3, 0.95, t) + 0.5 * smooth(0.93, 1, t)), y = c[1]; return ring(lit, (j) => { const [u, v] = on(j); return [[c[0] + u * w, y, c[2] + v * w], tone(hex("#22d8c4"), lerp(0.16, 0.8, smooth(0.0, 0.85, y / tall))), [u, 0.1, v]]; }); }));
    // the gills: from the stem out to the cap's rim, a little hollow
    join(lit, [0.12, 0.45, 0.8, 0.97].map((q) => ring(lit, (j) => { const [u, v] = on(j), g = 0.78 + 0.22 * Math.cos(j * Math.PI); return [[top[0] + u * wide * q, top[1] + 0.05 * wide * Math.sin(q * 3) - 0.13 * wide * q * q, top[2] + v * wide * q], tone(hex("#46f0d8"), g * lerp(0.95, 0.42, q)), [0.2 * u, -1, 0.2 * v]]; })));
    // the cap
    const hue = mix(CAP[0], CAP[2], 0.6 * r(60 + i));
    join(body, [0.95, 1.03, 1, 0.86, 0.62, 0.32, 0.02].map((q, k) => ring(body, (j) => { const [u, v] = on(j), bump = 1 + 0.05 * (vnoise(u * 2 + i * 9, v * 2 + k * 0.7, 772) - 0.5), y = [-0.15, -0.1, 0.0, 0.17, 0.31, 0.4, 0.43][k] * wide, spot = smooth(0.62, 0.72, vnoise(u * q * 5 + i * 7 + 30, v * q * 5 + 30, 773)); return [[top[0] + u * wide * q * bump, top[1] + y, top[2] + v * wide * q * bump], tone(mix(mix(hue, CAP[1], q), hex("#8fd8d0"), 0.45 * spot * (k > 1 ? 1 : 0)), k < 2 ? 0.8 : 1), norm([u * q * 1.1, 0.25 + 1.2 * (1 - q * q * 0.85), v * q * 1.1])]; })));
  }
  return [body.done(), lit.done()];
};
