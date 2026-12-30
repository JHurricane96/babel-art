// Building blocks for the entry scene: chunky, faceted shapes.
import { Mesh, tube, rng, hex, add, sub, mul, norm, cross, len, mix, lerp, clamp, tone, dot, type V3, type Limb } from "../../../models/mesh";
export { Mesh, tube, rng, hex, add, sub, mul, norm, cross, len, mix, lerp, clamp, tone, dot };
export type { V3, Limb };
import type { MeshData } from "../../../models/types";
export type { MeshData };

const fr = (x: number) => x - Math.floor(x);
const h3 = (x: number, y: number, z: number, s: number) => fr(Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 13.37) * 43758.5453);
/** Value noise in space, 0 to 1. */
export function n3(x: number, y: number, z: number, s = 0) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const L = (a: number, b: number, t: number) => a + (b - a) * t;
  return L(
    L(L(h3(ix, iy, iz, s), h3(ix + 1, iy, iz, s), fx), L(h3(ix, iy + 1, iz, s), h3(ix + 1, iy + 1, iz, s), fx), fy),
    L(L(h3(ix, iy, iz + 1, s), h3(ix + 1, iy, iz + 1, s), fx), L(h3(ix, iy + 1, iz + 1, s), h3(ix + 1, iy + 1, iz + 1, s), fx), fy),
    fz,
  );
}

type Ico = { v: V3[]; f: [number, number, number][] };
const ICOS: Ico[] = [];
function ico(level: number): Ico {
  if (ICOS[level]) return ICOS[level];
  if (level === 0) {
    const t = (1 + Math.sqrt(5)) / 2;
    const v: V3[] = ([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]] as V3[]).map(norm);
    const f: [number, number, number][] = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    return (ICOS[0] = { v, f });
  }
  const p = ico(level - 1), v = p.v.slice(), f: [number, number, number][] = [], mid = new Map<string, number>();
  const m = (a: number, b: number) => {
    const k = a < b ? `${a},${b}` : `${b},${a}`;
    let i = mid.get(k);
    if (i === undefined) { i = v.length; v.push(norm(add(v[a], v[b]))); mid.set(k, i); }
    return i;
  };
  for (const [a, b, c] of p.f) { const ab = m(a, b), bc = m(b, c), ca = m(c, a); f.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); }
  return (ICOS[level] = { v, f });
}

export type BlobOpt = { seed?: number; rough?: number; freq?: number; lvl?: number; facet?: number; nc?: V3; nb?: number; flat?: number; open?: (u: V3) => number; wind?: number; turn?: number; perVertex?: boolean };
/** A lumpy ball. `col(u, p)`: colour by direction from its middle and by place. `facet` 0 smooth to 1 flat faces. */
export function blob(m: Mesh, c: V3, r: V3 | number, col: (u: V3, p: V3) => V3, o: BlobOpt = {}) {
  const R: V3 = typeof r === "number" ? [r, r, r] : r, g = ico(o.lvl ?? 2), seed = o.seed ?? 0, rough = o.rough ?? 0.2, freq = o.freq ?? 1.5, facet = o.facet ?? 0.4, nb = o.nb ?? 0;
  const ct = Math.cos(o.turn ?? 0), st = Math.sin(o.turn ?? 0);
  const P = g.v.map((u): V3 => {
    const d = 1 + rough * (n3(u[0] * freq + seed * 7.13, u[1] * freq + seed * 3.31, u[2] * freq - seed * 5.77, seed) * 2 - 1);
    let y = u[1] * d;
    if (o.flat !== undefined) y = Math.max(y, -o.flat);
    const x = u[0] * d * R[0], z = u[2] * d * R[2];
    return [c[0] + x * ct + z * st, c[1] + y * R[1], c[2] - x * st + z * ct];
  });
  for (const [a, b, d] of g.f) {
    const A = P[a], B = P[b], D = P[d], cen: V3 = [(A[0] + B[0] + D[0]) / 3, (A[1] + B[1] + D[1]) / 3, (A[2] + B[2] + D[2]) / 3];
    let fn = norm(cross(sub(B, A), sub(D, A)));
    if (dot(fn, sub(cen, c)) < 0) fn = mul(fn, -1);
    const uc = norm(sub(cen, c)), fc = o.perVertex ? null : col(uc, cen), ids: number[] = [];
    for (const i of [a, b, d]) {
      const p = P[i], u = norm(sub(p, c));
      let sn: V3 = u;
      if (o.nc && nb > 0) sn = norm(mix(u, norm(sub(p, o.nc)), nb));
      const n = norm(mix(sn, fn, facet));
      ids.push(m.v(p, fc ?? col(u, p), n, o.wind ?? 0, o.open ? o.open(u) : 1));
    }
    m.tri(ids[0], ids[1], ids[2]);
  }
}

/** A flat polygon (a fan), with its own normal unless one is given. */
export function poly(m: Mesh, pts: V3[], col: V3 | V3[], n?: V3) {
  let fn = n;
  if (!fn) {
    fn = [0, 0, 0];
    for (let i = 1; i + 1 < pts.length; i++) fn = add(fn, cross(sub(pts[i], pts[0]), sub(pts[i + 1], pts[0])));
    fn = norm(fn);
  }
  const ids = pts.map((p, i) => m.v(p, Array.isArray(col[0]) ? (col as V3[])[i] : (col as V3), fn!, 0, 1));
  for (let i = 1; i + 1 < ids.length; i++) m.tri(ids[0], ids[i], ids[i + 1]);
}
export const rotY = (p: V3, a: number): V3 => [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)];
/** A frame: rotate by yaw (about y) then pitch/roll, and move. Returns a point mapper. */
export function frame(at: V3, yaw = 0, pitch = 0, roll = 0) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  return (p: V3): V3 => {
    // roll about z, pitch about x, yaw about y
    let [x, y, z] = p;
    [x, y] = [x * cr - y * sr, x * sr + y * cr];
    [y, z] = [y * cp - z * sp, y * sp + z * cp];
    [x, z] = [x * cy + z * sy, -x * sy + z * cy];
    return [x + at[0], y + at[1], z + at[2]];
  };
}
/** A box, flat faces. `c` is the middle of its base. `top`: how much the top is narrower (1 same). Colours: side, top (lighter by default). */
export function box(m: Mesh, c: V3, size: V3, col: V3, o: { yaw?: number; pitch?: number; roll?: number; top?: number; topCol?: V3; shade?: number } = {}) {
  const f = frame(c, o.yaw, o.pitch, o.roll), [w, h, d] = [size[0] / 2, size[1], size[2] / 2], t = o.top ?? 1;
  const q = [f([-w, 0, -d]), f([w, 0, -d]), f([w, 0, d]), f([-w, 0, d]), f([-w * t, h, -d * t]), f([w * t, h, -d * t]), f([w * t, h, d * t]), f([-w * t, h, d * t])];
  const sh = o.shade ?? 0.12;
  poly(m, [q[0], q[1], q[5], q[4]], tone(col, 1 - sh));
  poly(m, [q[1], q[2], q[6], q[5]], col);
  poly(m, [q[2], q[3], q[7], q[6]], tone(col, 1 + sh * 0.5));
  poly(m, [q[3], q[0], q[4], q[7]], tone(col, 1 - sh * 0.5));
  poly(m, [q[4], q[5], q[6], q[7]], o.topCol ?? tone(col, 1 + sh));
  poly(m, [q[3], q[2], q[1], q[0]], tone(col, 0.7));
}
/** A shape turned on a lathe: rings of [radius, y]. `flat`: flat faces. `wob(i,k)`: scales a ring's radius per side. */
export function lathe(m: Mesh, c: V3, prof: [number, number][], sides: number, col: (i: number, k: number) => V3, o: { flat?: boolean; wob?: (i: number, k: number) => number; f?: (p: V3) => V3; arc?: [number, number]; capTop?: V3; capBot?: V3 } = {}) {
  const f = o.f ?? ((p: V3) => add(p, c)), a0 = o.arc?.[0] ?? 0, a1 = o.arc?.[1] ?? Math.PI * 2, closed = !o.arc, n = closed ? sides : sides + 1;
  const P: V3[][] = prof.map(([r, y], i) => Array.from({ length: n }, (_, k) => { const a = a0 + ((a1 - a0) * k) / sides, w = o.wob ? o.wob(i, k % sides) : 1; return f([Math.cos(a) * r * w, y, Math.sin(a) * r * w]); }));
  for (let i = 0; i + 1 < prof.length; i++)
    for (let k = 0; k < sides; k++) {
      const k1 = closed ? (k + 1) % sides : k + 1;
      if (o.flat ?? true) poly(m, [P[i][k], P[i][k1], P[i + 1][k1], P[i + 1][k]], [col(i, k), col(i, k), col(i + 1, k), col(i + 1, k)], faceN([P[i][k], P[i][k1], P[i + 1][k1], P[i + 1][k]], f([0, (prof[i][1] + prof[i + 1][1]) / 2, 0])));
    }
  if (o.capTop) poly(m, P[prof.length - 1], o.capTop, sub(f([0, 1, 0]), f([0, 0, 0])));
  if (o.capBot) poly(m, P[0].slice().reverse(), o.capBot, sub(f([0, -1, 0]), f([0, 0, 0])));
}
function faceN(q: V3[], inside: V3): V3 {
  let n = cross(sub(q[1], q[0]), sub(q[3], q[0]));
  if (len(n) < 1e-9) n = cross(sub(q[2], q[1]), sub(q[3], q[1]));
  n = norm(n);
  const cen = mul(add(add(q[0], q[1]), add(q[2], q[3])), 0.25);
  return dot(n, sub(cen, inside)) < 0 ? mul(n, -1) : n;
}
/** A limb that grows from p0 along dir, bending toward `bend` (a vector added each step) and wandering. */
export function grow(rnd: () => number, p0: V3, dir: V3, L: number, r0: number, r1: number, n = 6, o: { bend?: V3; wob?: number; w0?: number; w1?: number } = {}): Limb {
  const l: Limb = { p: [p0], r: [r0], w: [o.w0 ?? 0] };
  let d = norm(dir), p = p0;
  for (let i = 1; i <= n; i++) {
    const wob = o.wob ?? 0.15;
    d = norm(add(add(d, mul(o.bend ?? [0, 0, 0], 1 / n)), [(rnd() - 0.5) * wob, (rnd() - 0.5) * wob * 0.6, (rnd() - 0.5) * wob]));
    p = add(p, mul(d, L / n));
    l.p.push(p);
    l.r.push(lerp(r0, r1, (i / n) ** 0.8));
    l.w.push(lerp(o.w0 ?? 0, o.w1 ?? 0.5, i / n));
  }
  return l;
}
/** A straight stick between two points. */
export function stick(m: Mesh, a: V3, b: V3, r: number, col: V3, sides = 5, r1 = r) {
  tube(m, { p: [a, b], r: [r, r1], w: [0, 0] }, sides, () => col, { capStart: true });
}
export const pick = <T>(rnd: () => number, a: T[]): T => a[Math.floor(rnd() * a.length) % a.length];
export const TAU = Math.PI * 2;
