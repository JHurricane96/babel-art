// A windmill (scenes/borders.ts, scenes/aloft.ts).
import { Mesh, hex, norm, tone, type V3 } from "../models/mesh";
import type { MeshData } from "../models/types";
import { vnoise } from "../../vista/common";

const n01 = (x: number, z: number, k: number) => vnoise(x + 6000, z + 6000, k), TAU = Math.PI * 2;
/** A mill: a white tower that leans in, a cap of dark shingles, four sails of cloth on lattice. */
export function mill(h: number, o: { /** Without its sails, for one whose sails turn (`sails`). */ sails?: boolean } = {}): MeshData[] {
  const m = new Mesh("solid"), W = hex("#efe6d4"), D = hex("#5a4438"), N = 16, ring = (y: number, r: number, c: V3) => Array.from({ length: N }, (_, i) => { const a = (i / N) * TAU; return m.v([Math.cos(a) * r, y, Math.sin(a) * r], tone(c, 0.92 + 0.12 * n01(i, y, 3)), norm([Math.cos(a), 0.12, Math.sin(a)])); }), rows = [[0, 0.3], [0.3, 0.262], [0.62, 0.22], [0.74, 0.21]].map(([y, r]) => ring(y * h, r * h, W)), cap = [[0.74, 0.235], [0.86, 0.16], [0.93, 0.03]].map(([y, r]) => ring(y * h, r * h, D));
  for (const set of [rows, cap]) for (let j = 0; j < set.length - 1; j++) for (let i = 0; i < N; i++) m.quad(set[j][i], set[j][(i + 1) % N], set[j + 1][(i + 1) % N], set[j + 1][i]);
  if (o.sails !== false) sailsOn(m, h);
  for (const [y, x] of [[0.42, 0], [0.12, 0.03]]) { const w = 0.035 * h, r = 0.3 * h * (1 - 0.32 * y) + 0.03, p = [[-w, 0], [w, 0], [w, 2.4 * w], [-w, 2.4 * w]].map(([a, b]) => m.v([a + x * h, y * h + b, r], hex("#3a3034"), [0, 0, 1])); m.quad(p[0], p[1], p[2], p[3]); }
  return [m.done()];
}

export const hubOf = (h: number): V3 => [0, 0.8 * h, 0.27 * h];
function sailsOn(m: Mesh, h: number) {
  const D = hex("#5a4438"), C = hex("#d9c8a8");
  const hub: V3 = [0, 0.8 * h, 0.27 * h], L = 0.62 * h; for (let k = 0; k < 4; k++) { const a = 0.45 + k * 1.5708, u: V3 = [Math.cos(a), Math.sin(a), 0], v: V3 = [-Math.sin(a), Math.cos(a), 0], P = (s: number, t: number): V3 => [hub[0] + u[0] * s * L + v[0] * t * h, hub[1] + u[1] * s * L + v[1] * t * h, hub[2]], q = (s0: number, s1: number, t0: number, t1: number, c: V3) => { const p = [P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1)].map((e) => m.v(e, c, [0, 0, 1])); m.quad(p[0], p[1], p[2], p[3]); }; q(0, 1, -0.01, 0.01, D); q(0.16, 0.98, 0.012, 0.105, C); for (let i = 0; i < 9; i++) q(0.16 + i * 0.1, 0.172 + i * 0.1, 0.0, 0.11, D); }
}
/** Its sails by themselves, where they are on a mill that stands at the origin. */
export const sails = (h: number): MeshData => { const m = new Mesh("solid"); sailsOn(m, h); return m.done(); };
