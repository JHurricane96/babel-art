// A great ray that swims in the air (scenes/aloft.ts), on bones (rig.ts): broad wings that beat slowly, the wave of the beat running out to their tips; dark above with pale marks, pale below; a long tail that follows. No face.
import { Mesh, clamp, hex, lerp, mix, norm, smooth, type V3 } from "../models/mesh";
import { vnoise } from "../../vista/common";
import { chain, rigged, type Joint, type Piece } from "./rig";
import type { along } from "./flock";
import type { Live } from "./flow";

const deg = Math.PI / 180, TAU = Math.PI * 2, add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a: V3) => Math.hypot(...a);
// ---- As it is built: half as wide as 1; nose to +x, its right to +z.
const B = 4, W = 9, T = 10, BODY: V3[] = [[0.42, 0, 0], [0.14, 0, 0], [-0.14, 0, 0], [-0.42, 0, 0]], WING = (s: number): V3[] => Array.from({ length: W }, (_, i) => { const u = i / (W - 1); return [0.02 - 0.24 * u ** 1.6, 0, s * (0.1 + 0.9 * u)] as V3; }), TAIL: V3[] = Array.from({ length: T }, (_, i) => [-0.42 - 0.125 * i, 0, 0] as V3),
  fan = (p: V3[], x: V3): Joint[] => p.map((q) => ({ p: q, x, y: [0, 1, 0] })), REST: Joint[] = [...fan(BODY, [1, 0, 0]), ...fan(WING(1), [1, 0, 0]), ...fan(WING(-1), [1, 0, 0]), ...fan(TAIL, [1, 0, 0])], AT = { wing: [B, B + W], tail: B + 2 * W };

export interface Flight {
  way: ReturnType<typeof along>;
  /** How far along its way it is, by the second. */
  s: (t: number) => number;
  size: number;
  /** Beats a second, how wide (degrees at the tip), and where in the beat it starts; between beats it glides (`rest`, 0 to 1 by the second). */
  beat: number;
  wide?: number;
  at?: number;
  rest?: (t: number) => number;
  /** Beside and above its way (m). */
  off?: [number, number];
}
export function flight(o: Flight) {
  const place = (t: number): V3 => { const q = o.way.at(o.s(t)); if (!o.off) return q.p; const a = o.way.at(o.s(t) - 1).p, b = o.way.at(o.s(t) + 1).p, d = norm(add(b, a, -1)), r = norm(cross(d, [0, 1, 0])); return add(add(q.p, r, o.off[0]), [0, 1, 0], o.off[1]); },
    A = o.wide ?? 34, w = TAU * o.beat, live = (t: number) => 1 - 0.8 * (o.rest?.(t) ?? 0), phase = (t: number) => w * t + (o.at ?? 0) * TAU,
    frame = (t: number) => { const h = 0.35, a = place(t - h), p = place(t), b = place(t + h), f = norm(add(b, a, -1)), v1 = norm(add(p, a, -1)), v2 = norm(add(b, p, -1)), r0 = norm(cross(f, [0, 1, 0])), v = len(add(b, a, -1)) / (2 * h), turn = ((v2[0] - v1[0]) * r0[0] + (v2[2] - v1[2]) * r0[2]) / h, bank = Math.max(-1.0, Math.min(1.0, Math.atan((v * turn) / 9.8) * 0.85)), u0 = cross(r0, f), up = norm(add([u0[0] * Math.cos(bank), u0[1] * Math.cos(bank), u0[2] * Math.cos(bank)], r0, Math.sin(bank))); return { p, f, up, r: norm(cross(f, up)) }; };
  const at = (t: number): Joint[] => {
    const { p, f, up, r } = frame(t), S = o.size, k = live(t), bob = -0.045 * S * k * Math.sin(phase(t) - 0.35), c = add(p, up, bob), w3 = (x: number, y: number, z: number): V3 => add(add(add(c, f, x * S), up, y * S), r, z * S), out: Joint[] = BODY.map((q) => { const y = 0.012 * k * Math.sin(phase(t) - 1.2 - q[0] * 2.4); return { p: w3(q[0], y, 0), x: f, y: up }; });
    for (const s of [1, -1]) {
      // each part of the wing turns a little on the last, a little later than it; and the wing twists, its front edge leading down
      let y = 0, z = 0.1, a = 0.05; const l = WING(s);
      for (let i = 0; i < W; i++) {
        const u = i / (W - 1); if (i) { a += ((k * A * deg * (0.4 + 1.2 * u)) / (W - 1)) * 1.9 * Math.sin(phase(t) - 2.1 * u) + (1 - k) * 0.016 - 0.012; const d = 0.9 / (W - 1); (y += Math.sin(a) * d), (z += Math.cos(a) * d); }
        const tw = -0.42 * k * u * Math.cos(phase(t) - 2.1 * u), x = norm(add([f[0] * Math.cos(tw), f[1] * Math.cos(tw), f[2] * Math.cos(tw)], up, Math.sin(tw))), n0 = add([up[0] * Math.cos(a), up[1] * Math.cos(a), up[2] * Math.cos(a)], r, -s * Math.sin(a));
        out.push({ p: w3(l[i][0], y, s * z), x, y: norm(n0) });
      }
    }
    // its tail lies where it has just been
    for (let i = 0; i < T; i++) { const q = frame(t - (i * 0.125 * S) / 17 - 0.02), e = add(add(add(c, f, (-0.42 - 0.125 * i) * S), q.p, 0), up, 0.02 * i * 0.125 * S * Math.sin(phase(t) - 1.5 - i * 0.5) * 3), late = add(add(q.p, up, bob), q.f, -0.42 * S), m = mix(e, late, clamp(i / 5) * 0.8); out.push({ p: m, x: f, y: up }); }
    for (let i = 0; i < T; i++) { const j = AT.tail + i, a = out[Math.max(AT.tail, j - 1)].p, b = out[Math.min(AT.tail + T - 1, j + 1)].p; out[j].x = norm(add(a, b, -1)); }
    return out;
  };
  return { at, frame, place };
}

export function ray(o: Flight & { back?: string; mark?: string; belly?: string }): Live {
  const S = o.size, over = hex(o.back ?? "#2c3a5c"), mark = hex(o.mark ?? "#cfd6e6"), pale = hex(o.belly ?? "#e6dfd8"), rest: Joint[] = REST.map((j) => ({ ...j, p: j.p.map((v) => v * S) as V3 })), wing = [chain(rest, AT.wing[0], W), chain(rest, AT.wing[1], W)], m = new Mesh("solid", true), solid: Piece[] = [],
    // where its front and its back edge run, out along the wing
    front = (u: number) => lerp(0.5, -0.3, smooth(0, 1, u) * 0.55 + 0.45 * u ** 1.7) - 0.06 * Math.exp(-(((u - 0.0) / 0.09) ** 2)), rear = (u: number) => -0.42 + 0.2 * Math.sin(Math.PI * clamp(u * 1.02)) ** 0.8 - 0.02 * u, thick = (u: number, v: number) => (0.115 * Math.exp(-((u / 0.24) ** 2)) + 0.03 * (1 - u) + 0.002) * Math.sin(Math.PI * clamp(v * 0.94 + 0.05) ** 0.72) ** 0.8;
  const U = 60, V = 26;
  for (const s of [1, -1]) {
    const g = new Mesh("solid", true), rows: [number, number][][] = [];
    for (let i = 0; i <= U; i++) { const u = i / U; rows.push(Array.from({ length: V + 1 }, (_, k): [number, number] => {
      const v = k / V, a = front(u), b = Math.min(a - 0.004, rear(u)), x = lerp(a, b, v), z = s * u, h = thick(u, v), n: V3 = norm([-(thick(u, v + 0.02) - thick(u, v - 0.02)) / (0.04 * (b - a)), 1, (-s * (thick(u + 0.02, v) - thick(Math.max(0, u - 0.02), v))) / 0.04]), spots = smooth(0.66, 0.74, vnoise(x * 13 + 40, z * 13 + 40, 6)) * smooth(0.98, 0.8, u), veil = smooth(0.82, 1, v) * 0.35 + 0.25 * smooth(0.75, 1, u);
      const top = mix(mix(over, hex("#5b6f9a"), veil), mark, 0.85 * spots), low = mix(pale, over, smooth(0.86, 1, v) * 0.7 + 0.75 * smooth(0.82, 1, u));
      return [g.v([x * S, h * S, z * S], top, n), g.v([x * S, -h * 0.55 * S, z * S], low, [n[0] * 0.6, -1, n[2] * 0.6])]; })); }
    for (let i = 0; i < U; i++) for (let k = 0; k < V; k++) for (const q of [0, 1] as const) g.quad(rows[i][k][q], rows[i + 1][k][q], rows[i + 1][k + 1][q], rows[i][k + 1][q]);
    const bw = wing[s > 0 ? 0 : 1], first = AT.wing[s > 0 ? 0 : 1];
    solid.push({ mesh: g.done(), bind: (p) => { const u = Math.abs(p[2]) / S; if (u < 0.1) { const f = clamp((0.42 - p[0] / S) / 0.28) , i = Math.min(B - 2, Math.floor(f)); return u < 0.05 ? [i, i + 1, clamp(f - i)] : [i, first, smooth(0.05, 0.1, u)]; } return bw([rest[first].p[0], 0, p[2]]); } });
  }
  // two horns that roll at its mouth, and the tail
  for (const s of [1, -1]) { const h = new Mesh("solid", true), ids: number[][] = []; for (let i = 0; i <= 8; i++) { const u = i / 8, c: V3 = [0.4 + 0.2 * u, -0.01 - 0.03 * u * u, s * (0.13 - 0.035 * u)], r = 0.032 * (1 - 0.6 * u); ids.push(Array.from({ length: 7 }, (_, k) => { const a = (k / 7) * TAU; return h.v([c[0] * S, (c[1] + r * Math.sin(a) * 1.5) * S, (c[2] + r * 0.45 * Math.cos(a)) * S], mix(over, pale, 0.3 + 0.3 * Math.sin(a + 3)), [0, Math.sin(a), Math.cos(a)]); })); } for (let i = 0; i < 8; i++) for (let k = 0; k < 7; k++) h.quad(ids[i][k], ids[i + 1][k], ids[i + 1][(k + 1) % 7], ids[i][(k + 1) % 7]); solid.push({ mesh: h.done(), bind: () => [0, 0, 0] }); }
  const t = new Mesh("solid", true), ids: number[][] = [];
  for (let i = 0; i <= 40; i++) { const u = i / 40, x = -0.36 - 1.18 * u, r = 0.026 * (1 - u) ** 0.8 + 0.0025; ids.push(Array.from({ length: 7 }, (_, k) => { const a = (k / 7) * TAU; return t.v([x * S, r * Math.sin(a) * S, r * Math.cos(a) * S], over, [0, Math.sin(a), Math.cos(a)]); })); }
  for (let i = 0; i < 40; i++) for (let k = 0; k < 7; k++) t.quad(ids[i][k], ids[i + 1][k], ids[i + 1][(k + 1) % 7], ids[i][(k + 1) % 7]);
  solid.push({ mesh: t.done(), bind: chain(rest, AT.tail, T) });
  void m;
  return rigged({ rest, at: flight(o).at, solid, tint: "vColor.rgb = color * (0.88 + 0.2 * vn3(position * 0.6) + 0.08 * vn3(position * 2.0));" });
}
