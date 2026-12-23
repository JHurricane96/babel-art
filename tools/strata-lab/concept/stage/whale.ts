// A great whale (scenes/coast.ts), on bones (rig.ts): 14 m, dark above, pale and furrowed below, long knobbed flippers, broad flukes. No eye. `breach` is its leap: up from below, out nearly to its tail, over on its back, and down;
// it flies as a thing of its size does, and what it throws up is for the scene (sea.ts, river.ts).
import { Mesh, clamp, hex, lerp, mix, norm, smooth, type V3 } from "../models/mesh";
import { vnoise } from "../../vista/common";
import { chain, rigged, type Joint, type Piece } from "./rig";
import { through, type Knot } from "./steps";
import type { Live } from "./flow";

const TAU = Math.PI * 2, deg = Math.PI / 180, add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const N = 13, X = (i: number) => lerp(6.4, -6.6, i / (N - 1)), SPINE: V3[] = Array.from({ length: N }, (_, i) => [X(i), 0, 0]), FLIP = 5, flip = (s: number): V3[] => Array.from({ length: FLIP }, (_, i) => [2.7 - 0.62 * i, -0.75 - 0.12 * i, s * (1.15 + 1.22 * i)] as V3), FLUKE = 4, fluke = (s: number): V3[] => Array.from({ length: FLUKE }, (_, i) => [-6.5 - 0.42 * i, 0, s * 0.78 * i] as V3),
  row = (p: V3[], y: V3): Joint[] => p.map((q, i) => ({ p: q, x: norm(add(p[Math.min(p.length - 1, i + 1)], p[Math.max(0, i - 1)], -1)), y })), REST: Joint[] = [...row(SPINE, [0, 1, 0]), ...row(flip(1), [0, 1, 0]), ...row(flip(-1), [0, 1, 0]), ...row(fluke(1), [0, 1, 0]), ...row(fluke(-1), [0, 1, 0])], AT = { flip: [N, N + FLIP], fluke: [N + 2 * FLIP, N + 2 * FLIP + FLUKE] };

export interface Swims {
  /** How large, over life (1). */
  size?: number;
  /** Where the middle of it is, which way its nose points and which way its back is. */
  at: (t: number) => { p: V3; go: V3; up: V3 };
  /** How it is bent: nose and tail up (degrees from end to end, +: like a bow with its belly out), to its right; its flippers lifted from its side (degrees) and swept back; its flukes' beat (degrees). */
  bent: (t: number) => { arch: number; side: number; flip: [number, number]; sweep: number; beat: number };
}
export const jointsOf = (o: Swims) => (t: number): Joint[] => {
  const { p, go, up: u0 } = o.at(t), g = norm(go), right = norm(cross(g, u0)), up = cross(right, g), b = o.bent(t), out: Joint[] = [], k = o.size ?? 1, w = (x: number, y: number, z: number): V3 => add(add([g[0] * x, g[1] * x, g[2] * x], up, y), right, z);
  // along its back, bent evenly to both sides of its middle
  const mid = (N - 1) / 2, L = (13 / (N - 1)) * k, pts: V3[] = Array(N), dirs: V3[] = Array(N), dir = (i: number): V3 => { const u = (mid - i) / mid, a = (b.arch * deg * u) / 2 + (i > N - 5 ? -b.beat * deg * ((i - (N - 5)) / 4) : 0), s = (b.side * deg * u) / 2; return norm(add(w(Math.cos(a) * Math.cos(s), Math.sin(a), Math.sin(s)), [0, 0, 0])); };
  for (let i = 0; i < N; i++) dirs[i] = dir(i);
  pts[mid] = p;
  for (let i = mid - 1; i >= 0; i--) pts[i] = add(pts[i + 1], norm(add(dirs[i], dirs[i + 1])), L);
  for (let i = mid + 1; i < N; i++) pts[i] = add(pts[i - 1], norm(add(dirs[i], dirs[i - 1])), -L);
  const ups = dirs.map((d) => cross(right, d) as V3).map(norm);
  for (let i = 0; i < N; i++) out.push({ p: pts[i], x: dirs[i].map((v) => -v) as V3, y: ups[i] });
  const hang = (i: number, q: V3): V3 => add(add(add(pts[i], dirs[i], (q[0] - X(i)) * k), ups[i], q[1] * k), right, q[2] * k);
  for (const [n, s] of [[0, 1], [1, -1]] as const) {
    const l = flip(s), root = hang(3, l[0]), P: V3[] = [root]; let a = (-14 + b.flip[n]) * deg;
    for (let i = 1; i < FLIP; i++) { a += b.flip[n] * 0.16 * deg; const back = (32 + b.sweep + 5 * i) * deg, d = 1.42 * k; P.push(add(add(add(P[i - 1], dirs[3], -Math.sin(back) * d), ups[3], Math.sin(a) * Math.cos(back) * d), right, s * Math.cos(a) * Math.cos(back) * d)); }
    out.push(...row(P, ups[3]));
  }
  for (const s of [1, -1]) { const P: V3[] = [], e = N - 1; for (let i = 0; i < FLUKE; i++) P.push(add(add(add(pts[e], dirs[e], (0.1 - 0.42 * i) * k), right, s * 0.78 * i * k), ups[e], -Math.sin(b.beat * deg * 0.6) * 0.12 * i * i * k)); out.push(...row(P, ups[e])); }
  return out;
};

export function whale(o: Swims & { seed?: number }): Live {
  const over = hex("#2b343a"), slate = hex("#465158"), pale = hex("#cfd3cc"), white = hex("#e8e8e0"), solid: Piece[] = [], bind = chain(REST, 0, N);
  // width and height of its body along it, and how much of it lies below its middle line
  const W: [number, number, number, number][] = [[7.0, 0.12, 0.1, 0.05], [6.7, 0.5, 0.3, 0.32], [6.0, 0.95, 0.52, 0.72], [5.0, 1.28, 0.78, 1.15], [3.8, 1.52, 1.05, 1.55], [2.4, 1.66, 1.28, 1.72], [0.8, 1.62, 1.36, 1.6], [-0.8, 1.44, 1.26, 1.32], [-2.4, 1.14, 1.05, 1.0], [-3.8, 0.8, 0.82, 0.72], [-5.0, 0.5, 0.6, 0.5], [-5.9, 0.28, 0.42, 0.36], [-6.6, 0.14, 0.22, 0.2]],
    read = (x: number): [number, number, number] => { let i = 0; while (i < W.length - 2 && W[i + 1][0] > x) i++; const u = clamp((W[i][0] - x) / (W[i][0] - W[i + 1][0])), s = u * u * (3 - 2 * u) * 0.35 + u * 0.65; return [1, 2, 3].map((k) => lerp(W[i][k], W[i + 1][k], s)) as [number, number, number]; }, m = new Mesh("solid", true), R = 96, S = 56, ids: number[][] = [],
    at = (x: number, a: number): V3 => { const [w, h, d] = read(x), c = Math.cos(a), s = Math.sin(a), pleat = s < -0.12 && x > -0.6 ? 0.035 * Math.sin(a * 34) * smooth(-0.12, -0.35, s) * smooth(-0.6, 0.8, x) * smooth(6.9, 6.2, x) : 0, r = 1 + pleat; let y = s > 0 ? h * s ** 0.92 : -d * (-s) ** 0.86; y *= r; // (a small fin on its back)
      if (s > 0.9) y += 0.42 * Math.exp(-(((x + 2.7) / 0.42) ** 2)) * smooth(0.9, 1, s); return [x, y, w * Math.sign(c) * Math.abs(c) ** 0.9 * r]; };
  for (let i = 0; i <= R; i++) { const x = lerp(7.0, -6.62, (i / R) ** 0.92); ids.push(Array.from({ length: S + 1 }, (_, k) => { const a = (k / S) * TAU, p = at(x, a), q = at(x, a + 0.05), q0 = at(x, a - 0.05), f = at(Math.min(6.99, x + 0.08), a), b = at(x - 0.08, a), n = norm(cross(add(q, q0, -1), add(f, b, -1))), out = n[1] * p[1] + n[2] * p[2] < 0 ? (n.map((v) => -v) as V3) : n, s = Math.sin(a), edge = -0.22 + 0.34 * (vnoise(x * 0.9 + 20, a * 1.2 + 20, 4) - 0.5) + 0.1 * smooth(2, -5, x), c = mix(mix(over, slate, 0.7 * vnoise(x * 1.4 + 9, a * 2 + 30, 6)), pale, smooth(edge + 0.09, edge - 0.09, s)), groove = s < -0.2 && x > -0.4 ? 0.74 + 0.26 * smooth(-0.7, 0.3, Math.sin(a * 34)) : 1; return m.v(p, c.map((v) => v * groove) as V3, out); })); }
  for (let i = 0; i < R; i++) for (let k = 0; k < S; k++) m.quad(ids[i][k], ids[i + 1][k], ids[i + 1][k + 1], ids[i][k + 1]);
  // knobs on its head and jaw
  for (let i = 0; i < 26; i++) { const x = 6.5 - 3.2 * ((i * 0.618) % 1), a = i % 3 === 0 ? Math.PI / 2 + 0.25 * Math.sin(i) : i % 3 === 1 ? 0.05 + 0.3 * ((i * 0.37) % 1) : Math.PI - 0.05 - 0.3 * ((i * 0.37) % 1), p = at(x, a), r = 0.085 + 0.04 * ((i * 0.71) % 1), g: number[][] = []; for (let u = 0; u <= 4; u++) g.push(Array.from({ length: 8 }, (_, k) => { const th = (u / 4) * Math.PI, f = (k / 8) * TAU, n: V3 = [Math.sin(th) * Math.cos(f), Math.cos(th), Math.sin(th) * Math.sin(f)]; return m.v(add(p, n, r), slate, n); })); for (let u = 0; u < 4; u++) for (let k = 0; k < 8; k++) m.quad(g[u][k], g[u + 1][k], g[u + 1][(k + 1) % 8], g[u][(k + 1) % 8]); }
  solid.push({ mesh: m.done(), bind });
  // flippers: long blades, thick in front, scalloped; dark above and white below
  const blade = (l: V3[], first: number, chord: (u: number) => number, thick: number, front: V3, both: boolean, bump: number) => { const b = new Mesh("solid", true), K = 26, C = 8, rows: [number, number][][] = []; for (let i = 0; i <= K; i++) { const u = i / K, j = u * (l.length - 1), q = Math.min(l.length - 2, Math.floor(j)), c = mix(l[q], l[q + 1], j - q), w = chord(u); rows.push(Array.from({ length: C + 1 }, (_, k): [number, number] => { const v = k / C, f = 0.5 - v, t = thick * (1 - 0.75 * u) * Math.sin(Math.PI * Math.min(1, v * 1.0 + 0.06)) ** 0.7 * (1 - 0.65 * v), kn = k === 0 ? bump * Math.max(0, Math.sin(u * 42)) : 0, p = add(c, front, f * w + kn), y: V3 = [0, 1, 0]; return [b.v(add(p, y, t), both ? mix(white, slate, 0.75 * smooth(0.5, 0.2, u + 0.5 * (vnoise(u * 9 + 40, v * 4 + 40, 3) - 0.5))) : mix(over, slate, 0.5 * vnoise(u * 9 + 40, v * 4 + 40, 3)), [0.1, 1, 0]), b.v(add(p, y, -t), both ? white : mix(pale, slate, 0.4), [0.1, -1, 0])]; })); } for (let i = 0; i < K; i++) for (let k = 0; k < C; k++) for (const s of [0, 1] as const) b.quad(rows[i][k][s], rows[i + 1][k][s], rows[i + 1][k + 1][s], rows[i][k + 1][s]); solid.push({ mesh: b.done(), bind: chain(REST, first, l.length) }); };
  for (const [k, s] of [[0, 1], [1, -1]] as const) {
    blade(flip(s), AT.flip[k], (u) => 1.62 * (1 - 0.55 * u ** 1.6) * smooth(1.03, 0.88, u), 0.19, norm([1, 0, 0.45 * s]), true, 0.1);
    blade(fluke(s), AT.fluke[k], (u) => lerp(1.25, 0.22, u ** 1.15) * smooth(1.03, 0.94, u), 0.1, [1, 0, 0], true, 0);
  }
  const k = o.size ?? 1, big = (m: Piece): Piece => ({ ...m, mesh: { ...m.mesh, positions: Float32Array.from(m.mesh.positions, (v) => v * k) }, bind: (p) => m.bind([p[0] / k, p[1] / k, p[2] / k]) });
  return rigged({ rest: REST.map((j) => ({ ...j, p: [j.p[0] * k, j.p[1] * k, j.p[2] * k] as V3 })), at: jointsOf(o), solid: solid.map(big), tint: "vColor.rgb = color * (0.86 + 0.2 * vn3(position * 2.1) + 0.1 * vn3(position * 6.0));" });
}

/** Its leap. `t`: when its middle breaks the surface; `high`: how far that goes over it (m); `to`: which way it goes (degrees, 0 to -z, 90 to +x); `level`: the water there. Gives how it swims, and when it is in and out. */
export function breach(o: { t: number; at: [number, number]; to: number; level: number; high: number; roll?: number; size?: number }) {
  const g = 9.81 * (o.size ?? 1), vy = Math.sqrt(2 * g * o.high), T = (2 * vy) / g, dir: V3 = [Math.sin(o.to * deg), 0, -Math.cos(o.to * deg)], side: V3 = [-dir[2], 0, dir[0]], vh = 2.9, nose = through([[-2.6, 52, 0], [-0.9, 66], [0, 64], [T * 0.5, 40], [T, 3], [T + 0.7, -12], [T + 2.2, -16, 0]] as Knot[]), roll = through([[-1.2, 6, 0], [-0.1, 34], [T * 0.4, (o.roll ?? 125) * 0.66], [T * 0.75, (o.roll ?? 125) * 0.88], [T + 0.1, o.roll ?? 125], [T + 1.2, (o.roll ?? 125) * 1.05, 0]] as Knot[]),
    arch = through([[-1.4, -6, 0], [0, 14], [T * 0.45, 26], [T, 8], [T + 0.8, -10], [T + 2, 0, 0]] as Knot[]), f1 = through([[-0.8, -46, 0], [0.05, -12], [T * 0.4, 26], [T * 0.8, 34], [T, 28], [T + 0.8, 6], [T + 2, -20, 0]] as Knot[]), f2 = through([[-0.8, -46, 0], [0.15, -18], [T * 0.5, 14], [T * 0.85, 30], [T, 24], [T + 0.8, 0], [T + 2, -20, 0]] as Knot[]),
    // up from below at the speed it leaves with; and, down again, slowed by the water in a second or so
    y = (u: number) => (u < 0 ? vy * u * 1.0 : u < T ? vy * u - 0.5 * g * u * u : -vy * 0.62 * (1 - Math.exp(-(u - T) / 0.62))), s = (u: number) => vh * (u < T ? u : T + 0.7 * (1 - Math.exp(-(u - T) / 0.7)));
  return {
    T, out: o.t - 0.62, in: o.t + T - 0.28,
    swims: {
      size: o.size,
      at: (t: number) => { const u = t - o.t, a = nose(u) * deg, go: V3 = add([dir[0] * Math.cos(a), 0, dir[2] * Math.cos(a)], [0, 1, 0], Math.sin(a)), up0: V3 = add([-dir[0] * Math.sin(a), 0, -dir[2] * Math.sin(a)], [0, 1, 0], Math.cos(a)), r = roll(u) * deg; return { p: [o.at[0] + dir[0] * s(u), o.level + y(u), o.at[1] + dir[2] * s(u)] as V3, go, up: add([up0[0] * Math.cos(r), up0[1] * Math.cos(r), up0[2] * Math.cos(r)], side, Math.sin(r)) }; },
      bent: (t: number) => { const u = t - o.t; return { arch: arch(u), side: 6 * Math.sin(u * 1.3), flip: [f1(u), f2(u)] as [number, number], sweep: -8 + 26 * smooth(0.5, -0.2, u), beat: 24 * Math.sin(u * 4.2 + 1) * smooth(0.5, -0.4, u) + 10 * smooth(0.4, 1.4, u) }; },
    } as Swims,
  };
}
