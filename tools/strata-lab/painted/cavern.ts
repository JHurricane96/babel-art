// The roof over the tunnel through the glowing caves (caves.ts): the land there tells the floor and the walls, as a cut through the ridge, and this lies over the cut. Above it is the ridge, below it the vault; both ends show how thick it is,
// and over the island in the hall there is a hole in it. In the world's own directions, x east, y up, z SOUTH, as canyon.ts has it.
import type { Model, Params } from "../concept/models/types";
import { type V3, Mesh, cross, hex, lerp, mix, norm, smooth, sub, tone } from "../concept/models/mesh";
import { vnoise } from "../vista/common";
import { ground } from "../vista/land";
import { CAVE, caveIn, caveLine, caveRoof } from "./caves";
import { placed } from "./regions";

const LAND = "Glowing caves", MID = (CAVE.hall[0] + CAVE.hall[1]) / 2, LAP = 11;
/** How high the caves' 0 (the way before the ridge) lies in the world. */
const zero = () => { const o = placed(LAND, 700, 0)!; return ground(o.x, o.z) - 0.1; };
const ROCK = ["#4a4468", "#5d5486", "#3c4a6e", "#6c5a8c"].map(hex), STONE = ["#8d8a86", "#77757a", "#9d978c"].map(hex), TURF = hex("#64843e"), MOSS = hex("#3f8f8c");
export const caveroof: Model = (_s, P: Params) => {
  const fine = Number(P.detail ?? 1), N = [70, 150, 280][fine], M = [12, 24, 42][fine], o = placed(LAND, MID, 0)!, h0 = ground(o.x, o.z) - zero(), m = new Mesh("solid"),
    where = (s: number, d: number) => placed(LAND, s, d)!, p3 = (s: number, d: number, h: number): V3 => { const q = where(s, d); return [q.x - o.x, h - h0, -(q.z - o.z)]; },
    // (as far to each side as the cave goes there, and a little into the rock)
    edge = (s: number, side: 1 | -1) => { let q = 0, last = 0; for (; q < 230; q += 2) if (caveIn(s, caveLine(s) + side * q) > -LAP) last = q; return caveLine(s) + side * last; },
    G = Array.from({ length: N + 1 }, (_, i) => { const s = lerp(CAVE.mouth + 2.2, CAVE.out - 2.2, i / N), l = edge(s, -1), r = edge(s, 1); return Array.from({ length: M + 1 }, (_, j) => {
      let a = s, b = lerp(l, r, j / M); const q = Math.hypot(a - MID, b), hole = q < CAVE.hole + 1; if (hole && q > 0.01) { a = MID + ((a - MID) / q) * (CAVE.hole + 1); b = (b / q) * (CAVE.hole + 1); }
      const w = where(a, b), got = caveRoof(a, b, w.x, w.z, 40) ?? caveRoof(a + (a > MID ? 5 : -5), b, w.x, w.z, 40) ?? { top: 34, under: 24 }; return { s: a, d: b, hole, top: p3(a, b, got.top), under: p3(a, b, got.under) }; }); });
  const vault = (p: V3): V3 => { const v = vnoise(p[0] / 26, p[2] / 26, 751), c = mix(mix(ROCK[0], ROCK[1], smooth(0.3, 0.7, v)), ROCK[2 + (vnoise(p[0] / 60, p[2] / 60, 752) > 0.5 ? 1 : 0)], 0.5 * smooth(0.4, 0.8, vnoise(p[0] / 11, p[1] / 5 + p[2] / 11, 753))); return tone(mix(c, MOSS, 0.5 * smooth(0.66, 0.86, vnoise(p[0] / 17, p[2] / 17, 754))), 0.8 + 0.4 * vnoise(p[0] / 4, p[2] / 4 + p[1] / 3, 755)); },
    crown = (p: V3, n: V3): V3 => mix(tone(mix(STONE[0], STONE[1 + (vnoise(p[0] / 30, p[1] / 9, 756) > 0.5 ? 1 : 0)], vnoise(p[0] / 9, p[1] / 6 + p[2] / 9, 757)), 0.9 + 0.2 * vnoise(p[0] / 3, p[2] / 3, 758)), TURF, smooth(0.62, 0.8, n[1]));
  const lay = (key: "top" | "under", up: boolean) => {
    const id = G.map((r, i) => r.map((g, j) => { const a = G[Math.max(0, i - 1)][j][key], b = G[Math.min(N, i + 1)][j][key], c = r[Math.max(0, j - 1)][key], d = r[Math.min(M, j + 1)][key]; let n = norm(cross(sub(b, a), sub(d, c))); if (n[1] < 0 === up) n = [-n[0], -n[1], -n[2]]; if (!n.every(Number.isFinite)) n = [0, up ? 1 : -1, 0]; return m.v(g[key], up ? crown(g[key], n) : vault(g[key]), n); }));
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) if (!(G[i][j].hole && G[i + 1][j].hole && G[i][j + 1].hole && G[i + 1][j + 1].hole)) m.quad(id[i][j], id[i + 1][j], id[i + 1][j + 1], id[i][j + 1]);
  };
  lay("top", true); lay("under", false);
  // its two ends, and the shaft of the hole
  for (const [row, dir] of [[G[0], -1], [G[N], 1]] as const) { const out = where(row[0].s, 0).on, n: V3 = [out[0] * dir, 0, -out[1] * dir], K = 4, id = row.map((g) => Array.from({ length: K + 1 }, (_, k) => { const p: V3 = [g.top[0], lerp(g.under[1], Math.max(g.top[1], g.under[1] + 1), k / K), g.top[2]]; return m.v(p, crown(p, n), n); })); for (let j = 0; j < M; j++) for (let k = 0; k < K; k++) m.quad(id[j][k], id[j + 1][k], id[j + 1][k + 1], id[j][k + 1]); }
  { const K = [16, 30, 48][fine], ring = Array.from({ length: K }, (_, i) => { const a = (i / K) * 2 * Math.PI, s = MID + (CAVE.hole + 1) * Math.cos(a), d = (CAVE.hole + 1) * Math.sin(a), w = where(s, d), g = caveRoof(s + 4 * Math.cos(a), d + 4 * Math.sin(a), w.x, w.z, 40) ?? { top: 250, under: 66 }, c = p3(MID, 0, 0); return [0, 0.12, 0.3, 0.6, 1].map((k): V3 => { const p = p3(s, d, lerp(g.under, g.top, k)), q = 1 + 0.5 * k + 0.16 * (vnoise(i / 3 + 9, k * 6, 759) - 0.5); return [c[0] + (p[0] - c[0]) * q, p[1], c[2] + (p[2] - c[2]) * q]; }); }), c = p3(MID, 0, 0),
      id = ring.map((r) => r.map((p) => { const n = norm([c[0] - p[0], 0.2, c[2] - p[2]]); return m.v(p, crown(p, [n[0], 0.5, n[2]]), n); })); for (let i = 0; i < K; i++) for (let k = 0; k < 4; k++) m.quad(id[i][k], id[(i + 1) % K][k], id[(i + 1) % K][k + 1], id[i][k + 1]); }
  return m.done();
};
