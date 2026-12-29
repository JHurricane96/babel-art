// What in the great canyon is no land, because it hangs over: the roof of the long overhang in the far wall, the brow over the mouth of the spring; and the spring's falls and the green beside them. Their shapes are the
// concept session's, their measures the day's (lands/canyon.ts: `CAN`, `overhangRoof`, `springWater`): `ds` metres along from a scene's middle, turned by its `k`, `d` metres toward the gorge. Each is told in the world's own directions from a place in the canyon: x east, y up, z SOUTH, as the models are.
import { hangings, type Wall } from "../concept/models/painted-hanging";
import type { MeshData, Model, Params } from "../concept/models/types";
import { type V3, Mesh, cross, hex, lerp, mix, norm, smooth, sub, tone, tube } from "../concept/models/mesh";
import { PAINTED } from "../concept/models/painted-kinds";
import { LANDS } from "../concept/models/painted-lands";
import { vnoise } from "../vista/common";
import { ground } from "../vista/land";
import { CAN, TOWNFROM, canyonWay, overhangAt, overhangRoof, springWater, townBack, townRoof, townStep } from "./lands/canyon";
import { SITS } from "./lands/canyon-things";
import { inCanyon } from "./regions";
import { type Sheet, running } from "./running";

const h1 = (x: number) => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); },
  /** How high the canyon's 0 (its rim) lies in the world, by the way at `s`. */
  zero = (s: number) => { const o = inCanyon(s, 0)!; return ground(o.x, o.z) - canyonWay(s); },
  /** From a place in the canyon (`s0`, `d0`, at the height `h0` of the canyon's): any other, as a model has it. */
  from = (s0: number, d0: number, h0: number) => { const o = inCanyon(s0, d0)!; return (s: number, d: number, h: number): V3 => { const q = inCanyon(s, d)!; return [q.x - o.x, h - h0, -(q.z - o.z)]; }; };
/** The beds of its walls, from the river up (heights over the rim), as the ground's own shader comes out. */
const BEDS: [number, string][] = [[-326, "#6a5a63"], [-306, "#c9a386"], [-262, "#b07f86"], [-236, "#c08f96"], [-190, "#a3a393"], [-168, "#d8a75e"], [-122, "#cba9a4"], [-92, "#a8a78e"], [-76, "#f0dcb2"], [-44, "#dcb886"], [-34, "#f0deba"], [4, "#e9cf9c"]],
  bed = (h: number, x: number, z: number): V3 => {
    const q = h + 7 * (vnoise(x / 80, z / 80, 5) - 0.5);
    let i = 0;
    while (i < BEDS.length - 2 && BEDS[i + 1][0] < q) i++;
    return tone(mix(hex(BEDS[i][1]), hex(BEDS[i + 1][1]), smooth(0.35, 0.65, (q - BEDS[i][0]) / (BEDS[i + 1][0] - BEDS[i][0]))), 0.86 + 0.26 * vnoise(x / 3, h / 2.4 + z / 9, 7));
  };
/** A net of points as faces that look the way `out` says. */
function sheet(m: Mesh, G: V3[][], colour: (p: V3, i: number, j: number) => V3, up: boolean, ring = false, light?: (n: V3) => V3) {
  const N = G.length, M = G[0].length,
    id = G.map((r, i) => r.map((p, j) => {
      const a = G[ring ? (i + N - 1) % N : Math.max(0, i - 1)][j], b = G[ring ? (i + 1) % N : Math.min(N - 1, i + 1)][j];
      let n = norm(cross(sub(b, a), sub(r[Math.min(M - 1, j + 1)], r[Math.max(0, j - 1)])));
      if (!ring && n[1] < 0 === up) n = [-n[0], -n[1], -n[2]];
      return m.v(p, colour(p, i, j), light ? light(n) : n);
    }));
  for (let i = 0; i < (ring ? N : N - 1); i++) for (let j = 0; j < M - 1; j++) { const k = (i + 1) % N; m.quad(id[i][j], id[k][j], id[k][j + 1], id[i][j + 1]); }
}
export const canyonroof: Model = (_s, P: Params) => {
  const fine = Number(P.detail ?? 1), N = [48, 110, 200][fine], M = [6, 12, 22][fine], [s0, d0, h0] = SITS.roof(), at = from(s0, d0, h0), m = new Mesh("solid"),
    along = (i: number) => lerp(-CAN.cave!.half + 0.4, CAN.cave!.half - 0.4, i / N),
    fronts = Array.from({ length: N + 1 }, (_, i) => { let front = 22; while (front < 78 && overhangRoof(along(i), front + 0.25)) front += 0.25; return front; }),
    // (its brow in wide bends: every small one of them was a fold, light and dark by turns, and from over the gorge the whole was a pleated curtain)
    W = Math.max(1, Math.round(N / 26)), low = fronts.map((_, i) => Math.min(...fronts.slice(Math.max(0, i - W), i + W + 1))), calm = low.map((_, i) => { const q = low.slice(Math.max(0, i - W), i + W + 1); return q.reduce((x, y) => x + y, 0) / q.length; }),
    row = (up: boolean) => Array.from({ length: N + 1 }, (_, i) => {
      const ds = along(i), front = Math.min(calm[i], fronts[i]);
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
/** The rock over the town in the near wall (lands/canyon.ts, `townRoof`): its top goes on from the wall, its underside comes down to the ground at the pier. */
export const townvault: Model = (_s, P: Params) => {
  const fine = Number(P.detail ?? 1), N = [50, 120, 220][fine], M = [7, 15, 26][fine], [s0, d0, h0] = SITS.town(), T = CAN.town!, S = (ds: number) => T.at + T.k * ds, at = from(s0, d0, h0), m = new Mesh("solid"), back = TOWNFROM + 0.2,
    along = (i: number) => lerp(-T.half + 0.3, T.half - 0.3, i / N),
    fronts = Array.from({ length: N + 1 }, (_, i) => { let q = back + 1; while (q < 14 && townRoof(along(i), q + 0.25)) q += 0.25; return q; }),
    W = Math.max(1, Math.round(N / 40)), calm = fronts.map((_, i) => { const q = fronts.slice(Math.max(0, i - W), i + W + 1); return Math.min(fronts[i], q.reduce((x, y) => x + y, 0) / q.length); }),
    row = (up: boolean) => Array.from({ length: N + 1 }, (_, i) => { const ds = along(i); return Array.from({ length: M + 1 }, (_, j): V3 => { const q = lerp(back, calm[i], 1 - (1 - j / M) ** 1.7), o = townRoof(ds, q) ?? townRoof(ds, calm[i] - 0.3)!; return at(S(ds), q, up ? o.top : o.under); }); }),
    top = row(true), under = row(false), paint = (dark: number) => (p: V3): V3 => tone(bed(p[1] + h0, p[0], p[2]), dark),
    // (soot over the hearths, and the light of the gorge that comes up from below toward the brow)
    below = (p: V3, i: number, j: number): V3 => tone(mix(bed(p[1] + h0, p[0], p[2]), hex("#f6e3c4"), 0.45), lerp(0.86, 1.08, smooth(0.45, 1, j / M)) * (1 - 0.2 * smooth(0.55, 0.8, vnoise(i / (N / 16), j / (M / 4), 9))));
  sheet(m, top, paint(1), true);
  // (what shines on it comes up from the gorge and the street: it faces that way as far as the light goes. Lit as what looks straight down it was black)
  const o0 = at(s0, 0, 0), o1 = at(s0, 1, 0), out = norm(sub(o1, o0)), lit = (n: V3): V3 => norm([0.3 * n[0] + 0.5 * out[0], -0.62, 0.3 * n[2] + 0.5 * out[2]]);
  sheet(m, under, below, false, false, lit);
  sheet(m, top.map((r, i) => [r[M], under[i][M]]), paint(0.94), true);
  // its back wall, from the step up into the roof: the land has a point every 2 m, and stood there in pleats
  const K = [4, 8, 14][fine], backs = Array.from({ length: N + 1 }, (_, i) => { const ds = along(i), q0 = townBack(ds) + 1.1, y1 = (townRoof(ds, q0)?.under ?? CAN.bench + 8) + 0.6; return Array.from({ length: K + 1 }, (_, j): V3 => { const v = j / K, y = lerp(CAN.bench - 0.5, y1, v), q = q0 + 1.3 * (vnoise(ds / 9 + 40, y / 5, 683) - 0.3) + 0.5 * (vnoise(ds / 2.6 + 40, y / 1.7, 684) - 0.5) + 2.2 * smooth(0.7, 1, v); return at(S(ds), q, y); }); }).filter((_, i) => townRoof(along(i), townBack(along(i)) + 1.1));
  if (backs.length > 2) sheet(m, backs, (p) => tone(bed(p[1] + h0, p[0], p[2]), 0.9), true, false, (n) => { const w = n[0] * out[0] + n[2] * out[2] < 0 ? -1 : 1; return norm([w * n[0] + 0.3 * out[0], Math.abs(n[1]) * 0.4 + 0.16, w * n[2] + 0.3 * out[2]]); });
  return m.done();
};
/** What is built into the town: a low wall of clay along the drop, open where a house hangs out over it; and two stairs from the street up to the step. */
export const townwork: Model = (_s, P: Params) => {
  const fine = Number(P.detail ?? 1), [s0, d0, h0] = SITS.town(), T = CAN.town!, S = (ds: number) => T.at + T.k * ds, at = from(s0, d0, h0), m = new Mesh("solid"), clay = hex("#dcb98c"), y = CAN.bench,
    block = (ds0: number, ds1: number, q0: number, q1: number, y0: number, y1: number, c: V3, lift = 0) => { const p = (a: number, b: number, h: number) => at(S(a), b, h), v = [p(ds0, q0, y0), p(ds1, q0, y0), p(ds1, q1, y0), p(ds0, q1, y0), p(ds0, q0, y1), p(ds1, q0, y1 + lift), p(ds1, q1, y1 + lift), p(ds0, q1, y1)], face = (a: number, b: number, e: number, f: number, k: number) => { const n = norm(cross(sub(v[b], v[a]), sub(v[f], v[a]))), mid = [0, 1, 2].map((i) => v.reduce((q, o) => q + o[i], 0) / 8) as V3, out = sub(v[a], mid), w = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? ([-n[0], -n[1], -n[2]] as V3) : n, i = [a, b, e, f].map((o) => m.v(v[o], tone(c, k), w)); m.quad(i[0], i[1], i[2], i[3]); }; face(4, 5, 6, 7, 1.06); face(0, 1, 5, 4, 0.98); face(3, 2, 6, 7, 0.94); face(0, 3, 7, 4, 0.9); face(1, 2, 6, 5, 0.9); };
  // (under the street the edge is laid of stones, some metres down: the land gave way there in scallops)
  { const L3 = [8, 4, 2][fine]; for (let ds = -T.half + 2; ds < T.half - 2; ds += L3) { const deep = 7 + 4 * vnoise(ds / 13 + 40, 0.5, 686), q = T.edge + 3.1 + 0.5 * (vnoise(ds / 9 + 40, 0.5, 687) - 0.5); block(ds, ds + L3 + 0.02, T.edge - 1, q, y - deep, y + 0.04, tone(hex("#d3bf9c"), 0.95 + 0.07 * h1(ds * 0.7))); } }
  // (in lengths of some two metres, each a hand higher or lower than the next)
  const L = [8, 4, 2][fine], high = (ds: number) => y + 0.92 + 0.26 * (vnoise(ds / 7 + 40, 0.5, 681) - 0.5);
  for (let ds = -T.half + 2; ds < T.half - 2; ds += L) { if (T.gaps.some(([g, w]) => ds + L > g - w && ds < g + w)) continue; const q = T.edge + 1.9; block(ds, ds + L, q, q + 0.55, y - 0.5, high(ds), tone(clay, 0.92 + 0.16 * h1(ds)), high(ds + L) - high(ds)); if (fine && Math.round(ds / 2) % 5 === 0) block(ds - 0.4, ds + 0.4, q - 0.12, q + 0.67, y - 0.5, high(ds) + 0.45, clay); }
  // the face of the step, laid of stones, with a coping: up to it goes the land, in pleats
  { const L2 = [6, 3, 1.5][fine], face = (ds: number) => townStep(ds) + 0.5; for (let ds = -T.half + 14; ds < T.half - 14; ds += L2) { const q = Math.max(face(ds), face(ds + L2)), up = Math.min(T.step, 0.5 + T.step * smooth(0.5, 0.75, 1.3 * Math.sqrt(1 - ((ds + L2 / 2) / T.half) ** 2))); block(ds, ds + L2 + 0.02, q - 2.2, q, y - 0.5, y + up + 0.12, tone(hex("#dcbd95"), 0.93 + 0.09 * h1(Math.round(ds * 2) * 0.37))); if (fine) block(ds, ds + L2 + 0.02, q - 0.5, q + 0.12, y + up + 0.12, y + up + 0.5, tone(clay, 0.94 + 0.1 * h1(ds * 3.1))); } }
  // (each stair lies along the face of the step, rising as one goes on)
  for (const a of T.stairs) { const n = [6, 11, 18][fine], run = 9; for (let i = 0; i < n; i++) { const q = townStep(a + run / 2) + 2.2; block(a + (run * i) / n, a + (run * (i + 1)) / n, q - 1.4, q + 1.3, y - 0.4, y + (T.step * (i + 1)) / n, tone(clay, 0.86 + 0.1 * h1(i + a))); } }
  return m.done();
};
export const canyonbrow: Model = (_s, P: Params) => {
  const fine = Number(P.detail ?? 1), N = [18, 36, 60][fine], M = [9, 18, 30][fine], [s0, d0, h0] = SITS.spring(), P0 = CAN.spring!, S = (ds: number) => P0.at + P0.k * ds, at = from(s0, d0, h0), m = new Mesh("solid"), [L, H, D] = P0.brow.size, [bs, bd] = P0.brow.at,
    G = Array.from({ length: N }, (_, i) => Array.from({ length: M + 1 }, (_, j): V3 => {
      const a = (i / N) * 2 * Math.PI, b = (j / M - 0.5) * Math.PI, k = 1 + 0.3 * (vnoise(Math.cos(a) * 2 + 3, b * 2 + Math.sin(a) * 2, 5) - 0.5), u = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7, w = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.7, c = Math.max(0, Math.cos(b)) ** 0.6;
      return at(S(bs + (L / 2) * u * c * k), bd + (D / 2 + 3) * w * c * k - 2, P0.brow.foot + H / 2 + (H / 2) * Math.sin(b) * k + (b < 0 ? 2.4 * (1 - Math.abs(u)) : 0));
    }));
  sheet(m, G, (p, _i, j) => tone(bed(p[1] + h0, p[0], p[2]), j < M * 0.4 ? 0.7 : 1), true, true);
  return m.done();
};
/** What falls: out of the mouth into the pool, over the four banks, and from the edge down to the river. And what grows and hangs where it is wet. */
export const canyonfalls: Model = (_s, P: Params) => {
  const fine = Number(P.detail ?? 1), [s0, d0, h0] = SITS.spring(), P0 = CAN.spring!, S = (ds: number) => P0.at + P0.k * ds, at = from(s0, d0, h0), base = zero(s0), pd = P0.pool[1], m = new Mesh("solid"), green = new Mesh("foliage"),
    white = hex("#f4fafa"), blue = hex("#a9c4c8"), falls: [V3, V3, number][] = P0.sheets.map(([a, wide], i): [V3, V3, number] => [[S(a), pd - 14, P0.mouth], [S(a + 0.4 * i), pd - 2 - 0.5 * (i % 3), P0.top - 0.3], wide]),
    runs: Sheet[] = [], outward = (() => { const a = at(s0, d0, h0), b = at(s0, d0 + 10, h0), l = Math.hypot(b[0] - a[0], b[2] - a[2]); return norm([(b[0] - a[0]) / l, 0.7, (b[2] - a[2]) / l]); })(),
    w = springWater((s, d) => { const o = inCanyon(s, d)!; return ground(o.x, o.z) - base; });
  // over a bank it runs down the bank itself, broken white by it, no thicker than a hand
  const lies = (s: number, d: number) => { const o = inCanyon(s, d)!; return ground(o.x, o.z) - base; };
  for (let i = 1, a = 0; i <= w.length; i++) {
    if (i < w.length && w[i - 1][2] - w[i][2] > 1) continue;
    if (i - a > 1) {
      const way = w.slice(Math.max(0, a - 1), Math.min(w.length, i + 1)), q = [5, 10, 22][fine], n = [2, 4, 9][fine], pt = (t: number) => { const x = t * (way.length - 1), k = Math.min(way.length - 2, Math.floor(x)), f = x - k; return [0, 1].map((e) => lerp(way[k][e], way[k + 1][e], f)); };
      runs.push({ wide: 4.4, to: outward, far: (v) => 0.05 + 0.12 * v, p: Array.from({ length: q + 1 }, (_, j) => {
        const t = j / q, [s, d] = pt(t);
        return Array.from({ length: n + 1 }, (_, e): V3 => { const x = s + (e / n - 0.5) * 4.4 * (0.8 + 0.5 * t) + 0.8 * (vnoise(t * 3.4, 2.7 + i, 685) - 0.5); return at(x, d, lies(x, d) + 0.1 + 0.16 * vnoise(e * 0.9 + i, t * 6, 687)); });
      }) });
      // the stones it runs between
      if (fine) for (let v = 0; v < 9; v++) {
        const t = 0.06 + 0.9 * h1(v * 5.7 + i), side = v % 3 === 2 ? 0 : v % 2 ? 1 : -1, [s, d] = pt(t), u = side ? side * (1.7 + 1.1 * t + 0.8 * h1(v + 3 * i)) : 1.6 * (h1(v * 2.3 + i) - 0.5), r = 0.28 + 0.5 * h1(v * 9.1 + i), c = at(s + u, d, lies(s + u, d) + 0.18 * r), grey = tone(hex(["#a08a6c", "#8c7a64", "#b09a78"][v % 3]), 0.85 + 0.3 * h1(v * 1.7));
        tube(m, { p: [[c[0] - r, c[1] - 0.2 * r, c[2]], [c[0] - 0.4 * r, c[1] + 0.35 * r, c[2] + 0.1], [c[0] + 0.45 * r, c[1] + 0.25 * r, c[2] - 0.1], [c[0] + r, c[1] - 0.25 * r, c[2]]], r: [0.25 * r, 0.75 * r, 0.7 * r, 0.2 * r], w: [0, 0, 0, 0] }, 6, () => grey, { open: 1 });
      }
    }
    a = i;
  }
  falls.forEach(([top, foot, wide], f) => {
    // a sheet of water, uneven along its lip, that opens as it falls and comes down into what it falls into; streaks of white run down it
    const drop = top[2] - foot[2], n = [4, 9, 18][fine], s = [4, 9, 18][fine], out = Math.min(0.9, 0.25 + drop / 80),
      G = Array.from({ length: s + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i): V3 => {
        const q = j / s, u = i / n - 0.5, fray = 1 - 0.22 * vnoise(q * 5 + f, 3.5 + Math.sign(u), 681) * smooth(0.1, 0.5, Math.abs(u));
        return at(lerp(top[0], foot[0], q) + u * wide * (1 + 0.3 * q) * fray, lerp(top[1], foot[1], q ** out) + (0.25 + 0.012 * drop) * (vnoise(u * wide * 1.7 + 9 * f, q * 3, 682) - 0.5) - 0.8 * u * u, top[2] + 0.12 * (vnoise(u * 7, f, 683) - 0.5) - (drop + 0.6) * q ** 1.7);
      }));
    runs.push({ p: G, wide, to: outward, far: (q) => 0.015 + 0.32 * q * Math.min(1, drop / 40) });
    // (and the foam where it comes down)
    if (fine && drop > 1.5) for (let i = 0; i < 7; i++) { const a = i * 0.9, r = wide * (0.2 + 0.4 * h1(i + f * 3)), c = at(foot[0] + r * Math.cos(a), foot[1] + 0.4 * r * Math.sin(a) + 0.4, foot[2] - 0.1), t = (0.35 + 0.5 * h1(i * 2 + f)) * Math.min(1, 0.5 + drop / 12); tube(m, { p: [[c[0] - t, c[1], c[2]], [c[0], c[1] + 0.3 * t, c[2]], [c[0] + t, c[1], c[2]]], r: [0.05, 0.5 * t, 0.05], w: [0, 0, 0] }, 5, () => white, { open: 1 }); }
  });
  // the green that hangs from the wet rock on both sides of the mouth
  // (moss and fern in cushions, from the edge the water comes out over, from two beds beside and under it, and from the brow of the rock above; how far back the wall stands at a height is asked of the land once, metre by metre)
  const U0 = -34, U1 = 34, D0 = Math.round(pd) - 46, D1 = Math.round(pd) + 12, tall = Array.from({ length: U1 - U0 + 1 }, (_, i) => Array.from({ length: D1 - D0 + 1 }, (_, j) => lies(S(6 + U0 + i), D0 + j))),
    // (the outermost place that is as high as that)
    back = (i: number, y: number) => { const c = tall[i]; for (let j = D1 - D0; j > 0; j--) if (c[j - 1] >= y) return D0 + j - 1 + (c[j - 1] - y) / Math.max(1e-6, c[j - 1] - c[j]); return D0; },
    wallAt = (u: number, y: number) => { const x = Math.min(U1 - U0 - 1.001, Math.max(0, u - U0)), i = Math.floor(x); return lerp(back(i, y), back(i + 1, y), x - i); },
    [bs, bd] = P0.brow.at, [bl, bh, bw] = P0.brow.size,
    // (and of the brow, a model, by its own sum)
    browAt = (u: number, y: number) => { const q = Math.min(1, Math.abs(u + 6 - bs) / (bl / 2)), v = Math.min(1, Math.abs(y - P0.brow.foot - bh / 2) / (bh / 2)); return bd - 2 + (bw / 2 + 3) * Math.max(0, 1 - q ** 2.86) ** 0.35 * Math.max(0, 1 - v * v) ** 0.35; },
    wall = (on: (u: number, y: number) => number): Wall => (u, y) => { const d = on(u, y), e = 0.8, n = norm([-(on(u + e, y) - on(u - e, y)) / (2 * e), 0.15, 1]), a = at(S(6 + u), d + 0.12, y), b = at(S(6 + u + n[0]), d + 0.12 + n[2], y + n[1]); return { p: a, n: norm(sub(b, a)) }; },
    lip = P0.mouth, dip = (f: number, k: number) => (u: number) => k * (vnoise(u * 0.16, f, 689) - 0.5), long = (H: number, c: number, w: number) => (u: number) => H * (0.4 + 0.6 * smooth(1, 0.15, Math.abs(u - c) / w));
  hangings(green, wall(wallAt), [
    { from: -19, to: 21, y: (u) => lip - 0.6 + dip(3, 0.8)(u), long: long(14, 0, 20) },
    { from: -29, to: -9, y: (u) => lip - 13 + dip(5, 3)(u), long: long(10, -16, 14) },
    { from: 9, to: 31, y: (u) => lip - 10 + dip(7, 3)(u), long: long(12, 15, 16) },
  ], { seed: 3, detail: fine, bare: (u, y) => P0.sheets.some(([a, w]) => Math.abs(u + 6 - a) < w / 2 + 1.5) && y < lip + 1, full: (u) => smooth(26, 8, Math.abs(u)), sunk: 0.7 }); // (thick by the water, thinner away from it; its edges in the rock)
  hangings(green, wall(browAt), [{ from: -13, to: 13, y: (u) => P0.brow.foot + 2.6 + dip(9, 1)(u), long: long(6, 2, 15) }], { seed: 4, detail: fine, full: () => 0.8, sunk: 0.5 });
  // (it runs: works.ts, `POURS`)
  return [m.done(), green.done(), running(runs)].filter((q): q is MeshData => q.positions.length > 0);
};
/** Lit windows in the dwellings under the overhang: seen from 380 m and more they carry them, for a window of the houses' own is less than a point there. They burn as all lamps do, toward evening. */
export const canyonlights: Model = () => {
  const [s0, d0, h0] = SITS.roof(), at = from(s0, d0, h0), base = zero(s0), m = new Mesh("emissive");
  CAN.cave!.houses.forEach(({ ds, q, w, h }, i) => {
    for (let k = 0; k < (w > 7 ? 2 : 1); k++) {
      if (h1(i * 3.7 + k) < 0.22) continue;
      const [s, d] = overhangAt(ds + (k ? 0.26 : -0.2) * w, q + w * 0.36 + 1.2), p = inCanyon(s, d)!, y = ground(p.x, p.z) - base + h * (0.3 + 0.35 * h1(i + k * 5)), a = at(s - 0.7, d, y), b = at(s + 0.7, d, y), up: V3 = [0, 1.7, 0], n = norm(cross(sub(b, a), up)), c = tone(hex("#ffd08a"), 0.85 + 0.15 * h1(i * 9 + k)),
        id = [a, b, [b[0], b[1] + 1.7, b[2]] as V3, [a[0], a[1] + 1.7, a[2]] as V3].map((v) => m.v(v, c, n));
      m.quad(id[0], id[1], id[2], id[3]);
    }
  });
  return m.done();
};
/** A tree that stands in one place of a country and nowhere else (`kind`). */
export const onetree: Model = (seed, P: Params) => (PAINTED[String(P.kind)] ?? LANDS[String(P.kind)])(seed, { h: P.h, detail: P.detail });
