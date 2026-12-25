// The mountain that has come apart: a whole snow mountain in some two dozen pieces with sky between them, still in its old outline, its river falling from piece to piece. The concept session's (concept/stage/scenes/isles-awe.ts, `apart`,
// 2026-12-25), taken over with its numbers, only coarser: here it stands 800 m from the way and further. x east, y up from the height of the way at the islands' edge, z SOUTH as the models have it.
import type { MeshData, Model, Params } from "../concept/models/types";
import { type V3, Mesh, clamp, hex, lerp, mix, norm, rng, smooth, tone, tube } from "../concept/models/mesh";
import { vnoise } from "../vista/common";

const TAU = 2 * Math.PI, RAD = 330, CLOUD = -120,
  n01 = (x: number, z: number, k: number) => vnoise(x + 6000, z + 6000, k),
  ridged = (x: number, z: number, f: number, k: number, oct = 6) => { let v = 0, a = 0.55, w = 1, q = f; for (let i = 0; i < oct; i++) { const n = (1 - Math.abs(2 * n01(x * q + i * 7 + 3, z * q, k + i) - 1)) ** 2 * w; v += n * a; w = clamp(n * 1.9); a *= 0.5; q *= 2.05; } return v; },
  bedded = (cols: V3[], thick: number, wave: number) => (x: number, h: number, z: number): V3 => { const n = cols.length, v = h / thick + wave * n01(x / (7 * thick), z / (7 * thick) + h / (12 * thick), 31) + 0.35 * n01(x / thick, z / thick, 33) + 400, i = Math.floor(v); return tone(mix(cols[i % n], cols[(i + 1) % n], smooth(0.78, 1, v - i)), 0.84 + 0.32 * n01(x / 9 + h * 0.08, z / 9, 32)); },
  /** The whole mountain, before it broke: how high it is, and how deep down its rock went. */
  M = (x: number, z: number) => { const r = Math.hypot(x * 0.92, z) + 40 * (n01(x / 120, z / 120, 101) - 0.5), k = clamp(1 - r / RAD); return 455 * k ** 1.28 + 105 * (ridged(x, z, 1 / 190, 7) - 0.55) * smooth(0, 0.25, k) * smooth(1.02, 0.7, k) - 18 * smooth(0.12, 0, k) - 400 * smooth(0.03, 0, k); },
  floor = (x: number, z: number) => { const r = Math.hypot(x, z) / RAD; return -30 - 85 * Math.max(0, 1 - r * r) * (0.5 + n01(x / 60, z / 60, 102)); };
/** The middles of its pieces, and how far each has moved. */
const C: V3[] = [[4, 392, 0]];
{ const R = rng(77); for (const [h, n, r] of [[300, 3, 52], [212, 6, 104], [118, 10, 172], [22, 13, 246]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * TAU + h * 0.7 + 0.5 * (R() - 0.5), q = r * (0.85 + 0.3 * R()); C.push([Math.sin(a) * q, h + 34 * (R() - 0.5), Math.cos(a) * q]); } }
const cellOf = (p: V3) => { let b = 1e9, k = 0; C.forEach((c, i) => { const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (d < b) (b = d), (k = i); }); return k; },
  OFF = C.map((c, i): V3 => { const j = 0.5 + n01(i * 3.7, 2, 103); return [c[0] * 0.44 * j, (c[1] - 60) * 0.5 + 40 * (n01(i * 5.1, 4, 104) - 0.5), c[2] * 0.44 * j]; }),
  move = (k: number) => (p: V3): V3 => [p[0] + OFF[k][0], p[1] + OFF[k][1], p[2] + OFF[k][2]];
/** The skin of a solid, `f` above 0 inside it, looked up on `n` places a side round `c` (half `w` wide). */
function solid(m: Mesh, f: (x: number, y: number, z: number) => number, c: V3, w: number, n: number, colour: (p: V3, nn: V3) => V3, to: (p: V3) => V3, column: (x: number, z: number) => void) {
  const d = (2 * w) / n, lo: V3 = [c[0] - w, c[1] - w, c[2] - w], N = n + 1, V = new Float32Array(N * N * N), at = (i: number, j: number, k: number) => (k * N + i) * N + j, id = new Int32Array(n * n * n).fill(-1), cell = (i: number, j: number, k: number) => (k * n + i) * n + j;
  for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) { const x = lo[0] + i * d, z = lo[2] + k * d; column(x, z); for (let j = 0; j < N; j++) V[at(i, j, k)] = f(x, lo[1] + j * d, z); }
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    let c = 0; const s: V3 = [0, 0, 0], g: V3 = [0, 0, 0];
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (const e of [0, 1, 2]) {
      const p = e === 0 ? [0, a, b] : e === 1 ? [a, 0, b] : [a, b, 0], q = e === 0 ? [1, a, b] : e === 1 ? [a, 1, b] : [a, b, 1], u = V[at(i + p[0], j + p[1], k + p[2])], t = V[at(i + q[0], j + q[1], k + q[2])];
      g[e] -= t - u; if (u > 0 === t > 0) continue; const v = u / (u - t); for (let o = 0; o < 3; o++) s[o] += p[o] + (q[o] - p[o]) * v; c++;
    }
    if (!c) continue;
    const P: V3 = [lo[0] + (i + s[0] / c) * d, lo[1] + (j + s[1] / c) * d, lo[2] + (k + s[2] / c) * d], nn = norm(g); id[cell(i, j, k)] = m.v(to(P), colour(P, nn), nn);
  }
  for (let k = 1; k < n; k++) for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) {
    const o = V[at(i, j, k)] > 0;
    for (const e of [0, 1, 2]) {
      if (o === V[at(i + (e === 0 ? 1 : 0), j + (e === 1 ? 1 : 0), k + (e === 2 ? 1 : 0))] > 0) continue;
      const q = e === 0 ? [cell(i, j - 1, k - 1), cell(i, j, k - 1), cell(i, j, k), cell(i, j - 1, k)] : e === 1 ? [cell(i - 1, j, k - 1), cell(i - 1, j, k), cell(i, j, k), cell(i, j, k - 1)] : [cell(i - 1, j - 1, k), cell(i, j - 1, k), cell(i, j, k), cell(i - 1, j, k)], r = q.map((t) => id[t]);
      if (r.some((t) => t < 0)) continue;
      if (o) m.quad(r[0], r[1], r[2], r[3]); else m.quad(r[3], r[2], r[1], r[0]);
    }
  }
}
const FRESH = bedded(["#e8a878", "#f0c498", "#d08860", "#f4dcb4", "#b87058", "#e0b08c"].map(hex), 15, 2), OLD = bedded(["#8c8494", "#7c7488", "#a098a4", "#6c6478"].map(hex), 12, 2),
  paint = (p: V3, n: V3): V3 => {
    // (where it broke its rock is fresh and warm; outside it is old and grey, with grass below and snow above)
    if (M(p[0], p[2]) - p[1] > 7) return FRESH(p[0], p[1], p[2]);
    const w = 40 * (n01(p[0] / 34, p[2] / 34, 105) - 0.5), snow = smooth(178, 214, p[1] + w) * smooth(0.32, 0.55, n[1]), green = smooth(150, 110, p[1] + w) * smooth(0.5, 0.72, n[1]);
    return mix(mix(OLD(p[0], p[1], p[2]), mix(hex("#6c9040"), hex("#98ac50"), n01(p[0] / 20, p[2] / 20, 106)), green), hex("#f6f8ff"), snow);
  };
/** `turn`: which side it shows (radians): the pieces at its back are left out, so that the sky stands between those in front. */
export const cloven: Model = (_s, P: Params) => {
  const fine = Number(P.detail ?? 1) > 0, rock = new Mesh("solid"), R = rng(9), out: MeshData[] = [];
  C.forEach((c, i) => {
    if (c[2] < -70 && i) return;
    const near = C.map((q, j) => ({ q, j, d: Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) })).filter((e) => e.j !== i).sort((a, b) => a.d - b.d).slice(0, 15).map(({ q, d }) => ({ n: [(c[0] - q[0]) / d, (c[1] - q[1]) / d, (c[2] - q[2]) / d], m: [(c[0] + q[0]) / 2, (c[1] + q[1]) / 2, (c[2] + q[2]) / 2] }));
    let top = 0, low = 0;
    solid(rock, (x, y, z) => {
      let v = Math.min((top - y) * 0.6, (y - low) * 0.8); if (v < -30) return v;
      const w = 9 * (n01(x / 17 + y / 23, z / 17 - y / 19, 107) - 0.5);
      for (const e of near) { const d = (x - e.m[0]) * e.n[0] + (y - e.m[1]) * e.n[1] + (z - e.m[2]) * e.n[2] + w - 5; if (d < v) v = d; }
      return v;
    }, c, 104, fine ? 30 : 14, paint, move(i), (x, z) => { top = M(x, z); low = floor(x, z); });
  });
  out.push(rock.done());
  const at = (r: number, a: number, up = 0): { p: V3; k: number } => { const x = Math.sin(a) * r, z = Math.cos(a) * r, y = M(x, z), k = cellOf([x, y - 3, z]); return { p: move(k)([x, y + up, z]), k }; };
  // the river: down the side one sees, over the lip of each piece, through the air, on down the next
  const water = new Mesh("solid"), white = hex("#ffffff"), blue = hex("#a8dcf4"),
    strip = (l: V3[], w: (v: number) => number, c: (v: number) => V3) => { let was: number[] | null = null; l.forEach((p, i) => { const v = i / (l.length - 1), h = w(v) / 2, q = [-1, 0, 1].map((e) => water.v([p[0] + h * e, p[1] + (e ? 0 : 0.6), p[2]], tone(c(v), 0.92 + 0.16 * n01(i, e * 3, 109)), [0, 0.6, 0.8])); if (was) for (const e of [0, 1]) water.quad(was[e], was[e + 1], q[e + 1], q[e]); was = q; }); };
  for (const [a0, r0, w0] of [[0.05, 74, 9], [-0.62, 150, 6]] as const) {
    let run: V3[] = [], last = -1; const N = fine ? 200 : 80;
    for (let i = 0; i <= N; i++) {
      const r = lerp(r0, 316, i / N), q = at(r, a0 + 0.2 * Math.sin(r / 31) + 0.05 * Math.sin(r / 9), 3.4);
      if (q.k !== last && run.length) {
        if (run.length > 2) strip(run, () => w0, (u) => mix(blue, white, 0.35 + 0.4 * smooth(0.6, 1, u)));
        const A = run[run.length - 1], B = q.p;
        if (B[1] < A[1] + 6) for (let e = 0; e < 6; e++) { const o = (e - 2.5) * w0 * 0.2; strip(Array.from({ length: 13 }, (_, j): V3 => { const u = j / 12; return [lerp(A[0] + o, B[0] + o * 1.5, u), lerp(A[1], B[1], u ** 1.9), lerp(A[2], B[2], u ** 0.75) + 2]; }), (u) => w0 * 0.24 * (1 + 0.6 * u), () => white); }
        run = [];
      }
      last = q.k; run.push(q.p);
    }
    const e = run[run.length - 1];
    if (e && w0 > 7) for (let i = 0; i < 7; i++) strip(Array.from({ length: 16 }, (_, j): V3 => { const u = j / 15; return [e[0] + (i - 3) * w0 * 0.2 * (1 + u), lerp(e[1], CLOUD - 6, u ** 1.8), e[2] + 16 * u ** 0.6]; }), (u) => w0 * 0.22 * (1 + 0.9 * u), () => white);
  }
  out.push(water.done());
  // woods on its green parts, a town on one piece, a castle on another, watch towers up to the top, ropes between them
  const T = new Mesh("solid"), H = new Mesh("solid");
  for (let i = 0, n = fine ? 2600 : 500; i < n; i++) {
    const r = 170 + 148 * R(), a = R() * TAU, x = Math.sin(a) * r, z = Math.cos(a) * r, h = (fine ? 7 : 11) + 8 * R();
    if (z < -60 || M(x, z) > 165 || M(x, z) < 6 || n01(x / 40, z / 40, 110) < 0.42 || Math.hypot(M(x + 3, z) - M(x - 3, z), M(x, z + 3) - M(x, z - 3)) / 6 > 1.25) continue;
    const p = at(r, a).p; tube(T, { p: [[p[0], p[1] - 1, p[2]], [p[0], p[1] + h, p[2]]], r: [h * 0.24, 0.02], w: [0, 0] }, 5, () => tone(hex("#3c6c3c"), 0.8 + 0.5 * R()));
  }
  const RO = ["#c84c2c", "#d8742c", "#3c6c9c", "#b83c30"].map(hex), WA = ["#fff4e0", "#f4e0c0", "#ffe8d0"].map(hex),
    tower = (p: V3, w: number, h: number, wall: V3, roof: V3, peak = 0.9) => { tube(H, { p: [[p[0], p[1] - 3, p[2]], [p[0], p[1] + h, p[2]]], r: [w, w * 0.94], w: [0, 0] }, 4, (_, i) => tone(wall, i % 2 ? 0.92 : 1.04)); tube(H, { p: [[p[0], p[1] + h - 0.1, p[2]], [p[0], p[1] + h + w * 1.7 * peak, p[2]]], r: [w * 1.25, 0.01], w: [0, 0] }, 4, () => roof, { capStart: true }); };
  for (const [r1, a1, n, big] of [[262, 0.36, 26, 0], [205, -0.34, 15, 1], [285, -0.95, 14, 0], [150, 0.62, 5, 1]] as const) for (let i = 0; i < n; i++) { const r = r1 + 34 * (R() - 0.5), a = a1 + (48 * (R() - 0.5)) / r1; tower(at(r, a).p, big ? 3.6 + 2 * R() : 3 + 1.4 * R(), big && i % 4 === 0 ? 26 + 14 * R() : 6 + 6 * R(), WA[i % 3], RO[i % 4]); }
  for (const [r, a] of [[52, 0.4], [104, -0.2], [128, 0.85]] as const) tower(at(r, a).p, 4, 24, WA[0], RO[0], 1.4);
  for (const [a, b] of [[[262, 0.3], [205, -0.28]], [[205, -0.4], [285, -0.9]], [[205, -0.28], [150, 0.55]], [[150, 0.6], [104, -0.2]], [[262, 0.42], [150, 0.68]]] as const) { const p = at(a[0], a[1], 4).p, q = at(b[0], b[1], 4).p; tube(H, { p: Array.from({ length: 15 }, (_, i): V3 => { const u = i / 14; return [lerp(p[0], q[0], u), lerp(p[1], q[1], u) - 26 * u * (1 - u), lerp(p[2], q[2], u)]; }), r: Array(15).fill(0.7), w: Array(15).fill(0) }, 5, () => hex("#6c5040")); }
  out.push(T.done(), H.done());
  return out;
};
