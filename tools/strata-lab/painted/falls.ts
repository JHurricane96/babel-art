// Water that falls free: from the edge of a floating island, where water stands or runs on top (`outlets`). It comes over the lip out of what lies above, bends down, opens, and tears into strands and spray on its way.
// The model is only its shape, in sheets one before the other; what runs down it, and where it tears, is told on the card, from the moment (works.ts, `POURS`): any model's mesh of the kind "water" moves so.
import type { MeshData, Model } from "../concept/models/types";
import type { Top } from "../vista/aloft";
import { vnoise } from "../vista/common";
import { tops } from "../vista/land";
import { BURNS, ISLES, burnLine } from "./newlands";
import { placed } from "./regions";

const TAU = 2 * Math.PI;
/** How fast water leaves the lip (m/s), and over how many metres of falling all of it has become spray. */
const LEAVES = 2.6, SPRAY = 170;
/** (A mesh of the kind "water" says by its colour where across the fall a point lies, and how broad that is: told so that it is still that when the page has made it linear.) */
const lin = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
/** `wide`: how broad it is at the lip (m); `drop`: how far it is to what lies below. Its lip at the origin, x outward; it begins two and a half metres before that, on the water it comes from, in single tongues (the blue of its colour). */
export const pour: Model = (seed, P) => {
  const wide = Number(P.wide ?? 6), drop = Math.min(SPRAY, Number(P.drop ?? 60)), fine = Number(P.detail ?? 1), rows = [7, 16, 30][fine], cols = [3, 6, 10][fine],
    pos: number[] = [], nor: number[] = [], col: number[] = [], far: number[] = [], idx: number[] = [];
  for (let l = 0; l < [1, 2, 3][fine]; l++) {
    const n0 = pos.length / 3, own = [1, 0.7, 0.45][l], aside = [0, 0.22, -0.2][l] * wide;
    for (let j = 0; j <= rows + 2; j++) {
      // (two rows lie on the water above; then down, closer together where it bends)
      const q = j < 2 ? 0 : ((j - 2) / rows) ** 1.7, y = j < 2 ? 0.04 : -drop * q, t = Math.sqrt((2 * -Math.min(0, y)) / 9.8), out = (j < 2 ? 1.1 * j - 3 : LEAVES * (1 + 0.16 * l) * t) + 0.5 + 0.5 * l * Math.min(1, t), open = 1 + 1.1 * (y < 0 ? -y / SPRAY : 0), steep = Math.min(1, (9.8 * t) / LEAVES / 3);
      for (let i = 0; i <= cols; i++) {
        const u = i / cols - 0.5, fray = 1 + 0.25 * (vnoise(q * 9 + 3 * l, u < 0 ? 1.5 : 7.5, 971 + seed) - 0.5) * Math.min(1, 3 * q);
        pos.push(out + 0.9 * (vnoise(u * wide * 0.4 + 5 * l, q * 2.5, 973 + seed) - 0.5) * Math.min(1, 6 * q) - 1.2 * u * u * steep, y - (j < 2 ? 0 : 0.5 * vnoise(u * wide * 0.5, 2.5 + l, 975 + seed)), (aside * Math.min(1, 2 * q + 0.3) + u * wide * own * open * fray));
        const e = 0.5 * u, m = Math.hypot(steep, 1 - 0.7 * steep, e);
        nor.push(steep / m, (1 - 0.7 * steep) / m, e / m), col.push(lin(i / cols), lin((wide * own) / 32), lin([1, 0.12][j] ?? 0)), far.push(Math.min(1, Math.max(0, -y) / SPRAY + 0.12 * l * Math.min(1, 4 * q)));
      }
    }
    for (let j = 0; j < rows + 2; j++) for (let i = 0; i < cols; i++) { const a = n0 + j * (cols + 1) + i, b = a + cols + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  return { positions: Float32Array.from(pos), normals: Float32Array.from(nor), colors: Float32Array.from(col), wind: Float32Array.from(far), indices: Uint32Array.from(idx), kind: "water" } satisfies MeshData;
};
/** Where the water of an island's top reaches its edge: the middle of each such place, which way is out there, how high the water stands and how broad it is (m). */
export function outlets(t: Top): { x: number; z: number; y: number; out: [number, number]; wide: number }[] {
  const N = 360, at = (i: number) => { const a = (i / N) * TAU, r = t.rim(a) - 1.2, x = t.x + Math.cos(a) * r, z = t.z - Math.sin(a) * r, g = t.ground(x, z); return { x, z, r, a, y: g.level > g.h ? g.level : undefined }; },
    all = Array.from({ length: N }, (_, i) => at(i)), dry = all.findIndex((p) => p.y === undefined), out: { x: number; z: number; y: number; out: [number, number]; wide: number }[] = [];
  if (dry < 0) return out;
  for (let k = 1, from = -1; k <= N; k++) {
    const p = all[(dry + k) % N];
    if (p.y !== undefined && from < 0) from = k;
    if (p.y === undefined && from >= 0) {
      const m = all[(dry + ((from + k - 1) >> 1)) % N], wide = ((k - from) / N) * TAU * m.r;
      if (wide > 1.5) out.push({ x: m.x + 1.2 * Math.cos(m.a), z: m.z - 1.2 * Math.sin(m.a), y: m.y!, out: [Math.cos(m.a), -Math.sin(m.a)], wide: Math.min(14, wide) });
      from = -1;
    }
  }
  return out;
}
/** The small falls of an island's stream, from each step to the next: metres along it (as `burnLine` counts them) from where the water leaves the upper step to where it comes into the lower, and how high it stands in both. */
export function chutes(k: number): { from: number; to: number; high: number; low: number }[] {
  const b = BURNS[k], t = tops()[k], out: { from: number; to: number; high: number; low: number }[] = [];
  if (!b || !t) return out;
  let last: [number, number] | undefined;
  for (let q = b.begin; q > -60; q -= 0.5) {
    const g = on(k, q);
    if (!g || g.level <= g.h) continue;
    // (a step down of less than half a metre is none)
    if (last && last[0] - q > 0.6 && last[1] - g.level > 0.5) out.push({ from: last[0], to: q, high: last[1], low: g.level });
    last = [q, g.level];
  }
  return out;
}
/** The ground and the water `q` m along an island's stream and `aside` m beside its middle; undefined: past the edge. */
function on(k: number, q: number, aside = 0) {
  const b = BURNS[k], o = ISLES[k], t = tops()[k], p = placed("Floating islands", o.s + burnLine(k, Math.max(0, q)) + aside, o.d + q * b.from);
  return p && t.inside(p.x, p.z) > 0.5 ? { ...t.ground(p.x, p.z), x: p.x, z: p.z } : undefined;
}
/** All of them on island `k`: water that runs down over the bank in strands, no thicker than a hand, with foam where it comes in below. Told from the island's middle, as its body is (island.ts). */
export const burnfalls: Model = (_seed, P) => {
  const k = Number(P.k), t = tops()[k], fine = Number(P.detail ?? 1), y0 = t.ground(t.x, t.z).h, half = BURNS[k].half, rows = [4, 9, 16][fine], cols = [2, 4, 8][fine],
    pos: number[] = [], nor: number[] = [], col: number[] = [], far: number[] = [], idx: number[] = [];
  for (const [i, c] of chutes(k).entries()) {
    const n0 = pos.length / 3, wide = half * 1.7;
    for (let j = 0; j <= rows; j++) {
      const u = j / rows, q = c.from + 0.8 + (c.to - c.from - 1.6) * u;
      for (let v = 0; v <= cols; v++) {
        const a = v / cols - 0.5, bent = a * wide * (1 + 0.25 * Math.sin(u * 3) + 0.3 * (vnoise(u * 5, a > 0 ? 1.5 : 6.5, 981 + i) - 0.5)), g = on(k, q, bent) ?? { h: c.low, x: t.x, z: t.z },
          y = Math.max(c.low + 0.03, Math.min(c.high + 0.02, g.h + 0.16 + 0.22 * vnoise(a * 7 + i, u * 6, 983)));
        pos.push(g.x - t.x, y - y0, -(g.z - t.z)), nor.push(0, 1, 0), col.push(lin(v / cols), lin(wide / 32), 0), far.push(0.05 + 0.1 * u);
      }
    }
    // (its front up, from whichever side of the way it comes: else it was lit by the ground, brown)
    const p = (i: number) => [pos[i * 3], pos[i * 3 + 2]], [A, B, C] = [p(n0), p(n0 + 1), p(n0 + rows * (cols + 1))], up = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]) > 0;
    for (let j = 0; j < rows; j++) for (let v = 0; v < cols; v++) { const a = n0 + j * (cols + 1) + v, b = a + cols + 1; up ? idx.push(a, a + 1, b, a + 1, b + 1, b) : idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  return { positions: Float32Array.from(pos), normals: Float32Array.from(nor), colors: Float32Array.from(col), wind: Float32Array.from(far), indices: Uint32Array.from(idx), kind: "water" } satisfies MeshData;
};
