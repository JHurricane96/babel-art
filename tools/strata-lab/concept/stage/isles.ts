// Hills that hang in the air (scenes/aloft.ts): each with a shape of its own on top, a broken side and a root that hangs; and the stones, bridges and stairs by which one gets from one to the next.
import { Mesh, clamp, hex, lerp, mix, norm, rng, smooth, tone, tube, type V3 } from "../models/mesh";
import { box } from "./kit";
import type { MeshData } from "../models/types";
import { vnoise } from "../../vista/common";

const n01 = (x: number, z: number, k: number) => vnoise(x + 6000, z + 6000, k), TAU = Math.PI * 2, sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export interface Isle {
  at: V3; r: number; deep: number; seed: number;
  /** How round it is (1), or drawn out along x by so much. */ long?: number;
  /** How much its top swells (0.2 of its size). */ swell?: number;
  /** The shape of its top: given the place from its middle and the height it would have there, what it has. */ shape?: (x: number, z: number, h: number) => number;
  /** 0: it narrows at once, a root; 1: a block that keeps its width far down. */ block?: number;
  /** What grows or lies there: `null` leaves it to grass. */ paint?: (x: number, z: number, h: number, up: number) => V3 | null;
  /** Where water runs down its side: the rock is dark there (angles). */ wet?: [number, number][];
  /** Finer than its distance asks for. */ fine?: number;
}
export const BED = ["#8d7f78", "#a5968a", "#74696a", "#b3a294", "#857a76", "#988a80"].map(hex), GRASS = hex("#708a4c"), DRY = hex("#a09a62");
export const rockAt = (x: number, h: number, z: number, k: number): V3 => { const v = h / k + 1.6 * n01(x / (6 * k), z / (6 * k) + h / 30, 31) + 0.35 * n01(x / k, z / k, 33), i = Math.floor(v); return tone(mix(BED[((i % 6) + 6) % 6], BED[(((i + 1) % 6) + 6) % 6], smooth(0.8, 1, v - i)), 0.8 + 0.4 * n01(x / 1.4 + h * 0.5, z / 1.4, 32)); };
/** How far its edge is from its middle at an angle, and how high its top is at a place (from its middle; world height). */
export const edgeOf = (o: Isle, a: number) => { const L = o.long ?? 1, c = Math.cos(a) / L, s = Math.sin(a) * L; return (o.r * (0.78 + 0.42 * n01(Math.cos(a) * 1.3 + o.seed * 9, Math.sin(a) * 1.3 + 4, 41) + 0.16 * (n01(Math.cos(a) * 4 + o.seed * 5, Math.sin(a) * 4, 42) - 0.5))) / Math.hypot(c, s); };
export const topOf = (o: Isle, x: number, z: number) => { const d = Math.hypot(x, z) / (edgeOf(o, Math.atan2(z, x)) + 1e-3), h = o.r * ((o.swell ?? 0.2) * (1 - d * d) * (0.5 + 1.1 * n01((x + o.seed * 50) / (o.r * 0.7), z / (o.r * 0.7), 43)) + 0.02 * (n01(x / 2.2, z / 2.2, 44) - 0.5)); return o.at[1] + (o.shape ? o.shape(x, z, h) : h); };
export function isle(o: Isle, away: number): MeshData {
  const m = new Mesh("solid", true), big = o.r > 10, F = o.fine ?? 1, N = Math.round((big ? (away > 230 ? 84 : 140) : 56) * F), K = Math.round((big ? 26 : 12) * F), D = big ? (away > 230 ? 46 : 84) : 34, bed = big ? 3.2 : 1.5, blk = o.block ?? 0,
    pt = (i: number, j: number): V3 => {
      const a = (i / N) * TAU, c = Math.cos(a), s = Math.sin(a), e = edgeOf(o, a);
      if (j <= K) { const r = (j / K) ** 0.85 * e, x = c * r, z = s * r; return [o.at[0] + x, topOf(o, x, z), o.at[2] + z]; }
      const v = (j - K) / D, h = v ** 1.12 * o.deep * (0.86 + 0.3 * n01(c * 1.4 + o.seed * 3, s * 1.4, 45)), b = h / bed + 1.1 * n01(c * 1.6 + o.seed, s * 1.6, 46), B = Math.floor(b), step = lerp(n01(B * 7.3, o.seed * 13, 47), n01((B + 1) * 7.3, o.seed * 13, 47), smooth(0.72, 1, b - B)) - 0.5, but = Math.abs(n01(c * 2.4 + o.seed * 3, s * 2.4 + h / (o.deep * 1.2), 48) - 0.5) * 2, chunk = n01(c * 6 + o.seed, s * 6 + h / (bed * 1.6), 49) - 0.5,
        body = lerp((1.03 - 0.03 * v) * (1 - v ** 1.55) ** 0.86, (1 - 0.18 * v) * (1 - v ** 5) ** 0.7, blk), r = e * Math.max(0, body * (1 - 0.3 * (1 - but) ** 2 * smooth(0, 0.2, v)) + (0.17 * step + (big ? 0.13 : 0.3) * chunk) * smooth(0, 0.06, v) * smooth(1, 0.8, v)), q = topOf(o, c * e, s * e);
      return [o.at[0] + c * r + 0.12 * o.r * v * v * Math.sin(o.seed), q - h, o.at[2] + s * r + 0.1 * o.r * v * v * Math.cos(o.seed * 2)];
    }, ids: number[][] = [];
  for (let j = 0; j <= K + D; j++) ids.push(Array.from({ length: N + 1 }, (_, i) => {
    const p = pt(i % N, j), J = Math.max(1, Math.min(K + D - 1, j)), U = sub(pt(i % N, J + 1), pt(i % N, J - 1)), W = sub(pt(i + 1, Math.max(1, j)), pt(i - 1, Math.max(1, j))); let n = norm([U[1] * W[2] - U[2] * W[1], U[2] * W[0] - U[0] * W[2], U[0] * W[1] - U[1] * W[0]] as V3); const out: V3 = j <= K ? [0, 1, 0] : [p[0] - o.at[0], j - K < 3 ? 2 : -o.r * 0.15, p[2] - o.at[2]]; if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = n.map((v) => -v) as V3;
    const lx = p[0] - o.at[0], lz = p[2] - o.at[2], turf = tone(mix(GRASS, DRY, n01(p[0] / 5, p[2] / 5, 21)), 0.85 + 0.3 * n01(p[0] / 1.5, p[2] / 1.5, 22)), own = j <= K ? o.paint?.(lx, lz, p[1] - o.at[1], n[1]) : null, damp = (o.wet ?? []).reduce((k, [a, w]) => { let d = Math.atan2(lz, lx) - a; d = Math.atan2(Math.sin(d), Math.cos(d)) * Math.hypot(lx, lz); return Math.max(k, smooth(w * 1.9, w * 0.8, Math.abs(d))); }, 0) * (j > K ? 1 : 0),
      c = own ?? (j <= K ? mix(turf, rockAt(...p, bed), 0.85 * smooth(0.86, 0.66, n[1])) : mix(rockAt(...p, bed), mix(turf, hex("#4f6236"), 0.5), 0.9 * smooth(3.4, 0.4, topOf(o, lx, lz) - p[1] + 2.4 * (n01((i / N) * 30, o.seed, 23) - 0.4)) * (big ? 1 : 0.8)));
    return m.v(p, tone(mix(c, hex("#4c5a4c"), 0.55 * damp), 1 - 0.35 * damp), n);
  }));
  for (let j = 0; j < K + D; j++) for (let i = 0; i < N; i++) m.quad(ids[j][i], ids[j + 1][i], ids[j + 1][i + 1], ids[j][i + 1]);
  return m.done();
}
/** Stones that hang in a row to be walked on: from `a` to `b` along a line that `bends` (m, to its right) and may turn about a middle (`turns`, times round, `out` metres from it). Each has a flat grassy top. */
export function steps(a: V3, b: V3, o: { n: number; r: [number, number]; seed: number; bend?: number; rise?: number; around?: { at: [number, number]; from: number; turns: number; out: number } }): { stones: Isle[]; at: V3[] } {
  const R = rng(o.seed), side = norm([-(b[2] - a[2]), 0, b[0] - a[0]]), at = Array.from({ length: o.n }, (_, i): V3 => { const u = (i + 1) / (o.n + 1); if (o.around) { const w = o.around.from + o.around.turns * TAU * u, q = o.around.out * (0.9 + 0.2 * R()); return [o.around.at[0] + Math.cos(w) * q, lerp(a[1], b[1], u), o.around.at[1] + Math.sin(w) * q]; } const k = (o.bend ?? 0) * Math.sin(Math.PI * u) + 0.8 * (R() - 0.5); return [lerp(a[0], b[0], u) + side[0] * k, lerp(a[1], b[1], u) + (o.rise ?? 0) * Math.sin(Math.PI * u) + 0.5 * (R() - 0.5), lerp(a[2], b[2], u) + side[2] * k]; });
  return { at, stones: at.map((p, i) => { const r = lerp(o.r[0], o.r[1], R()); return { at: p, r, deep: r * (0.9 + 0.7 * R()), seed: o.seed * 31 + i, swell: 0.05, block: 0.35 + 0.4 * R(), long: 0.8 + 0.5 * R() }; }) };
}
/** A rope along the stones on short posts, to hold on to. */
export function handrail(at: V3[], side = 1, off = 1.1): MeshData {
  const m = new Mesh("solid", true), top = at.map((p, i): V3 => { const a = at[Math.max(0, i - 1)], b = at[Math.min(at.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [p[0] - ((b[2] - a[2]) / l) * off * side, p[1], p[2] + ((b[0] - a[0]) / l) * off * side]; });
  top.forEach((p, i) => { tube(m, { p: [[p[0], p[1] - 0.3, p[2]], [p[0], p[1] + 1.15, p[2]]], r: [0.09, 0.07], w: [0, 0] }, 5, () => hex("#6a4c34")); const q = top[i + 1]; if (q) tube(m, { p: Array.from({ length: 9 }, (_, k): V3 => { const u = k / 8; return [lerp(p[0], q[0], u), lerp(p[1], q[1], u) + 1.08 - 0.9 * u * (1 - u), lerp(p[2], q[2], u)]; }), r: Array(9).fill(0.035), w: Array(9).fill(0) }, 4, () => hex("#cbb48c")); });
  return m.done();
}
void clamp;
/** Stones to walk over, from `a` to `b`, no two alike: slabs, lumps and long ones, their tops in one even slope (so that planks may lie from each to the next); a crumb or two hangs by some. */
export function stepping(a: V3, b: V3, o: { n: number; r: [number, number]; seed: number; bend?: number }): { stones: Isle[]; at: V3[]; crumbs: Isle[] } {
  const R = rng(o.seed), side = norm([-(b[2] - a[2]), 0, b[0] - a[0]]), size = Array.from({ length: o.n }, () => lerp(o.r[0], o.r[1], R() ** 1.4)), all = size.reduce((k, r) => k + r, 0), crumbs: Isle[] = []; let run = 0;
  const at = size.map((r, i): V3 => { const u = (run + r + ((i + 1) / (o.n + 1)) * all) / (3 * all) ; run += 2 * r; const k = (o.bend ?? 0) * Math.sin(Math.PI * u) + 1.5 * (R() - 0.5); return [lerp(a[0], b[0], u) + side[0] * k, lerp(a[1], b[1], u), lerp(a[2], b[2], u) + side[2] * k]; });
  return { at, crumbs, stones: at.map((p, i) => { const r = size[i], kind = R(); if (R() < 0.6) { const w = R() * TAU, k = r * (0.18 + 0.2 * R()); crumbs.push({ at: [p[0] + Math.cos(w) * r * 1.5, p[1] - r * (0.4 + 1.2 * R()), p[2] + Math.sin(w) * r * 1.5], r: k, deep: k * (1 + R()), seed: o.seed * 17 + i, swell: 0.1, block: R() }); } return { at: p, r, deep: r * (kind < 0.4 ? 0.55 + 0.3 * R() : kind < 0.75 ? 1.1 + 0.5 * R() : 2.1 + 0.8 * R()), seed: o.seed * 31 + i, swell: 0.03, block: kind < 0.4 ? 0.9 : kind < 0.75 ? 0.6 * R() : 0.25, long: 0.72 + 0.7 * R() }; }) };
}
/** Planks from each stone to the next (`reach`: how far from its middle a stone carries them), `wide` m, on two beams. */
export function planks(at: V3[], reach: number[], wide: number, seed: number): MeshData {
  const m = new Mesh("solid", true), R = rng(seed);
  for (let i = 0; i < at.length - 1; i++) {
    const a = at[i], b = at[i + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]), d = [(b[0] - a[0]) / L, (b[2] - a[2]) / L], s0 = reach[i], s1 = L - reach[i + 1], turn = Math.atan2(-d[1], d[0]), p = (s: number, off = 0, up = 0): V3 => [a[0] + d[0] * s - d[1] * off, lerp(a[1], b[1], s / L) + up, a[2] + d[1] * s + d[0] * off]; if (s1 - s0 < 0.4) continue;
    for (const e of [-0.32, 0.32]) tube(m, { p: [p(s0 - 0.5, e * wide, 0.02), p(s1 + 0.5, e * wide, 0.02)], r: [0.13, 0.12], w: [0, 0] }, 6, () => hex("#6a4c34"));
    const n = Math.round((s1 - s0 + 0.6) / 0.36); for (let k = 0; k <= n; k++) box(m, p(s0 - 0.3 + (k / n) * (s1 - s0 + 0.6), 0.1 * (R() - 0.5), 0.17), [0.31, 0.08, wide + 0.35 * R()], tone(hex("#a07c54"), 0.72 + 0.5 * R()), turn + 0.07 * (R() - 0.5), Math.atan2(b[1] - a[1], L));
  }
  return m.done();
}
