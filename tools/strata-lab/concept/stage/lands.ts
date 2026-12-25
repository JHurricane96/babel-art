// Pieces that the pictures of new lands share (scenes/lands-*.ts, recipes/new-lands.md): people for scale, pillars of rock that may lean and overhang, houses in rows, sheets of falling water, planks on a wall.
import type { Cast, Stage } from "./stage";
import type { Live } from "./flow";
import { MODELS } from "../models/index";
import { Mesh, clamp, hex, lerp, mix, norm, rng, smooth, tone, tube, type V3 } from "../models/mesh";
import type { MeshData } from "../models/types";
import { vnoise } from "../../vista/common";

export const n01 = (x: number, z: number, k: number) => vnoise(x + 6000, z + 6000, k), TAU = Math.PI * 2, rad = Math.PI / 180;
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export interface View { name: string; stage: Omit<Stage, "build" | "name">; build: (s: Cast) => void; flows?: (s: Cast) => Live[] }
export const COATS = ["#b8321f", "#d9a62c", "#2f6c9c", "#4c7c40", "#7a3f7c"];
/** Mountains: sharp ridges, 0 to about 1. `f`: one over the size of the largest (m). */
export const ridged = (x: number, z: number, f: number, k: number, oct = 6) => { let v = 0, a = 0.55, w = 1, q = f; for (let i = 0; i < oct; i++) { const n = (1 - Math.abs(2 * n01(x * q + i * 7 + 3, z * q, k + i) - 1)) ** 2 * w; v += n * a; w = clamp(n * 1.9); a *= 0.5; q *= 2.05; } return v; };

/** People, x, z, which way they face (degrees, 0 is +x), and what else is said of them. */
export type Who = [number, number, number, { y?: number; go?: boolean; coat?: number; staff?: boolean; look?: number; k?: number }?];
export function folk(s: Cast, list: Who[], k = 1.1, tag = "people") {
  list.forEach(([x, z, turn, o = {}], i) => s.model("walker", 41 + i, { detail: 2, gait: o.go ? "walk" : "stand", phase: (0.13 + i * 0.37) % 1, cloak: 1, pack: i % 2, lantern: 0, scarf: 1, coat: COATS[(o.coat ?? i) % COATS.length], head: "hood", staff: o.staff ? 1 : 0, look: o.look ?? 0.02 }, { x, z, y: o.y ?? s.ground(x, z), turn, scale: (o.k ?? 1) * k, tag }));
}
/** Beasts of the sprite artist's, standing as they graze, walk or run. */
export function herd(s: Cast, name: string, list: [number, number, number][], o: { clip?: string; scale?: number; y?: (x: number, z: number) => number; detail?: number } = {}) {
  list.forEach(([x, z, turn], i) => s.model(`painted-${name}`, i, { detail: o.detail ?? (s.dist(x, z) < 60 ? 2 : s.dist(x, z) < 160 ? 1 : 0), clip: o.clip ?? (i % 4 === 3 ? "raise" : "graze"), phase: (i * 0.37) % 1 }, { x, z, y: o.y?.(x, z), turn, scale: (o.scale ?? 1) * (0.93 + 0.13 * n01(i * 3.1, 2, 5)), tag: name }));
}
/** Bed on bed of rock, each of a colour; the beds swell and thin a little. */
export const bedded = (cols: V3[], thick: number, wave = 1.5) => (x: number, h: number, z: number): V3 => { const n = cols.length, v = h / thick + wave * n01(x / (7 * thick), z / (7 * thick) + h / (12 * thick), 31) + 0.35 * n01(x / thick, z / thick, 33) + 400, i = Math.floor(v); return tone(mix(cols[i % n], cols[(i + 1) % n], smooth(0.78, 1, v - i)), 0.84 + 0.32 * n01(x / 1.7 + h * 0.4, z / 1.7, 32)); };
export interface Column { at: V3; h: number; /** How wide at a share of its height (m). */ r: (v: number) => number; seed: number; rock: (x: number, h: number, z: number) => V3; /** What lies on top (and on every ledge that is level enough). */ top?: V3; flat?: number; turn?: number; lean?: [number, number]; /** How rough (1). */ rough?: number; bed?: number; N?: number; M?: number; /** Its foot is dark so far up (m). */ wet?: number }
/** A pillar of rock: beds that stand out and give way, buttresses, a top one could stand on. It may be wider above than below. */
export function column(o: Column): MeshData {
  const m = new Mesh("solid", true), N = o.N ?? 72, M = o.M ?? Math.round(clamp(o.h * 1.1, 30, 110)), q = 1 / (o.flat ?? 1), ct = Math.cos(o.turn ?? 0), st = Math.sin(o.turn ?? 0), bed = o.bed ?? 2.6, k = o.rough ?? 1, L = o.lean ?? [0, 0],
    mid = (v: number): V3 => [o.at[0] + L[0] * v * o.h, o.at[1] + v * o.h, o.at[2] + L[1] * v * o.h],
    pt = (i: number, v: number): V3 => {
      const w = (i / N) * TAU, c = Math.cos(w), s = Math.sin(w), h = v * o.h, b = h / bed + 0.8 * n01(c * 1.3 + o.seed, s * 1.3, 41), B = Math.floor(b), step = lerp(n01(B * 7.3, o.seed * 11, 42), n01((B + 1) * 7.3, o.seed * 11, 42), smooth(0.78, 1, b - B)) - 0.5, lump = n01(c * 1.1 + o.seed * 7, s * 1.1 + h * 0.03, 43) - 0.5, but = Math.abs(n01(c * 2.6 + o.seed * 3, s * 2.6 + 0.012 * h, 44) - 0.5) * 2, fine = n01(c * 7 + o.seed, s * 7 + h / (bed * 1.4), 45) - 0.5,
        r = o.r(v) * (1 + k * (0.5 * lump - 0.24 * (1 - but) ** 2 + 0.11 * step + 0.12 * fine)), a = r * c * q, d = r * s, p = mid(v);
      return [p[0] + a * ct - d * st, p[1], p[2] + a * st + d * ct];
    }, ids: number[][] = [];
  const paint = (p: V3, n: V3): V3 => { let c = o.rock(...p); if (o.top) c = mix(c, tone(o.top, 0.85 + 0.3 * n01(p[0] / 1.3, p[2] / 1.3, 46)), smooth(0.55, 0.8, n[1])); return o.wet ? mix(c, hex("#3f4438"), 0.8 * smooth(o.wet, o.wet * 0.4, p[1] - o.at[1] + 1.4 * n01(p[0] / 2, p[2] / 2, 47))) : c; };
  for (let j = 0; j <= M; j++) ids.push(Array.from({ length: N + 1 }, (_, i) => { const v = j / M, p = pt(i % N, v), U = sub(pt(i % N, Math.min(1, v + 0.5 / M)), pt(i % N, Math.max(0, v - 0.5 / M))), W = sub(pt((i % N) + 0.6, v), pt((i % N) - 0.6, v)); let n = norm(cross(U, W)); const out = sub(p, mid(v)); if (n[0] * out[0] + n[2] * out[2] < 0) n = [-n[0], -n[1], -n[2]]; return m.v(p, paint(p, n), n); }));
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) m.quad(ids[j][i], ids[j + 1][i], ids[j + 1][i + 1], ids[j][i + 1]);
  let was = ids[M]; const R = o.r(1), c = mid(1);
  for (let e = 1; e <= 5; e++) { const f = 1 - e / 5, row = Array.from({ length: N + 1 }, (_, i) => { const a = pt(i % N, 1), p: V3 = [lerp(c[0], a[0], f), a[1] + 0.14 * R * (1 - f * f) * (0.4 + n01(a[0] / 3, a[2] / 3, 48)), lerp(c[2], a[2], f)]; return m.v(p, o.top ? tone(o.top, 0.85 + 0.35 * n01(p[0] / 1.5, p[2] / 1.5, 49)) : o.rock(...p), [0, 1, 0]); }); for (let i = 0; i < N; i++) m.quad(was[i], row[i], row[i + 1], was[i + 1]); was = row; }
  return m.done();
}
/** Turned on a lathe: towers, chimneys, jars. Rings [height, half width, colour], bottom first. */
export function lathe(rings: [number, number, V3][], N = 20): MeshData {
  const m = new Mesh("solid"), ids = rings.map(([y, r, c], j) => { const a = rings[Math.max(0, j - 1)], b = rings[Math.min(rings.length - 1, j + 1)], sl = (a[1] - b[1]) / Math.max(1e-3, Math.hypot(b[0] - a[0], b[1] - a[1])); return Array.from({ length: N + 1 }, (_, i) => { const w = (i / N) * TAU; return m.v([Math.cos(w) * r, y, Math.sin(w) * r], tone(c, 0.93 + 0.12 * n01(i * 1.7, y, 51)), norm([Math.cos(w), sl, Math.sin(w)])); }); });
  for (let j = 0; j < ids.length - 1; j++) for (let i = 0; i < N; i++) m.quad(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]);
  return m.done();
}
/** A sheet of water that falls from a line of points: each with the way it goes over (x, z) and how far down. White, in strands, with blue green in its thin places; it stands off from the wall as it falls, and is torn at its sides. */
export function curtain(line: { p: V3; out: [number, number]; drop: number; full?: number }[], o: { white?: string; thin?: string; throw?: number; seed?: number; V?: number } = {}): MeshData {
  const m = new Mesh("solid", true), W = hex(o.white ?? "#fbfdff"), B = hex(o.thin ?? "#9fd6d0"), V = o.V ?? 14, sd = o.seed ?? 1, ids = line.map((q, i) => Array.from({ length: V + 1 }, (_, j) => { const v = j / V, out = (o.throw ?? 1.4) * Math.sqrt(v) * (0.75 + 0.5 * n01(i * 0.22, sd, 61)) + 0.35 * (n01(i * 0.9, v * 3 + sd, 62) - 0.5), st = 0.6 * n01(i * 0.55 + sd * 9, v * 0.6, 63) + 0.4 * n01(i * 1.7, v * 1.2 + sd, 64); return m.v([q.p[0] + q.out[0] * out, q.p[1] - q.drop * v ** 1.15, q.p[2] + q.out[1] * out], mix(B, W, clamp(0.25 + 1.3 * st * (0.75 + 0.5 * v) + 0.25 * smooth(0.6, 1, v))), norm([q.out[0], 0.55, q.out[1]])); }));
  for (let i = 0; i < line.length - 1; i++) { if ((line[i].full ?? 1) < 0.5 || (line[i + 1].full ?? 1) < 0.5) continue; for (let j = 0; j < V; j++) m.quad(ids[i][j], ids[i + 1][j], ids[i + 1][j + 1], ids[i][j + 1]); }
  return m.done();
}
/** Planks laid along a way, with posts under them and a rope to hold, on the side away from the wall. `side`: 1 the rope is on the right of the way. */
export function walkway(at: V3[], wide: number, o: { side?: number; struts?: [number, number, number]; seed?: number; rope?: boolean } = {}): MeshData {
  const m = new Mesh("solid"), R = rng(o.seed ?? 1), wood = hex("#8c6a4a"), dark = hex("#5c4330"), rope = hex("#d8c49a"), L: number[] = [0]; for (let i = 1; i < at.length; i++) L.push(L[i - 1] + Math.hypot(...sub(at[i], at[i - 1]))); const all = L[L.length - 1];
  const place = (s: number) => { let i = 0; while (i < at.length - 2 && L[i + 1] < s) i++; const f = clamp((s - L[i]) / Math.max(1e-6, L[i + 1] - L[i])), d = norm(sub(at[i + 1], at[i])); return { p: [0, 1, 2].map((k) => lerp(at[i][k], at[i + 1][k], f)) as V3, d }; }, n = Math.round(all / 0.42), sd = o.side ?? 1; const hand: V3[] = [];
  for (let i = 0; i <= n; i++) { const { p, d } = place((i / n) * all), r = norm([-d[2], 0, d[0]] as V3), w = wide / 2 + 0.12 * R(), c = tone(wood, 0.75 + 0.5 * R()), h = 0.17, P = (a: number, b: number, y: number): V3 => [p[0] + d[0] * a + r[0] * b, p[1] + d[1] * a + y, p[2] + d[2] * a + r[2] * b]; for (const [y, up] of [[0.04, 1], [-0.05, -1]] as const) m.quad(...([P(-h, -w, y), P(h, -w, y), P(h, w, y), P(-h, w, y)].map((q) => m.v(q, up > 0 ? c : tone(c, 0.5), [0, up, 0])) as [number, number, number, number])); for (const e of [-1, 1]) m.quad(...([P(-h, w * e, 0.04), P(h, w * e, 0.04), P(h, w * e, -0.05), P(-h, w * e, -0.05)].map((q) => m.v(q, tone(c, 0.8), [r[0] * e, 0, r[2] * e])) as [number, number, number, number]));
    if (i % 6 === 0) { const e = P(0, (wide / 2) * sd, 0), t: V3 = [e[0], e[1] + 1.05, e[2]]; if (o.rope !== false) { tube(m, { p: [e, t], r: [0.05, 0.045], w: [0, 0] }, 5, () => dark); hand.push(t); } if (o.struts) tube(m, { p: [P(0, (wide / 2) * sd, -0.05), [p[0] + o.struts[0], p[1] + o.struts[1], p[2] + o.struts[2]]], r: [0.09, 0.11], w: [0, 0] }, 5, () => dark); } }
  for (let i = 0; i + 1 < hand.length; i++) { const a = hand[i], b = hand[i + 1]; tube(m, { p: Array.from({ length: 5 }, (_, j): V3 => { const u = j / 4; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - 0.14 * 4 * u * (1 - u), lerp(a[2], b[2], u)]; }), r: [0.035, 0.035, 0.035, 0.035, 0.035], w: [0, 0, 0, 0, 0] }, 5, () => rope); }
  return m.done();
}
/** A painted tree or bush or any of the artist's pieces, as fine as its distance asks for. */
export const plant = (s: Cast, name: string, seed: number, x: number, z: number, h: number, o: { y?: number; turn?: number; tag?: string; shadow?: boolean; scale?: number; p?: Record<string, number | string> } = {}) => { const d = s.dist(x, z, o.y ?? undefined); s.model(`painted-${name}`, seed, { ...(h ? { h } : {}), detail: d < 45 ? 2 : d < 220 ? 1 : 0, ...o.p }, { x, z, y: o.y, turn: o.turn ?? seed * 77, scale: o.scale, tag: o.tag ?? "plants", shadow: o.shadow ?? d < 260 }); };
export { MODELS };
/** The same leaves in other colours: from dark to bright along `ramp`. For trees in blossom. */
export const dyed = (d: MeshData | MeshData[], ramp: string[]): MeshData[] => { const c = ramp.map(hex); return [d].flat().map((m) => (m.kind !== "foliage" ? m : { ...m, colors: Float32Array.from(m.colors, (_, i) => { const k = i - (i % 3), l = clamp((0.3 * m.colors[k] + 0.59 * m.colors[k + 1] + 0.11 * m.colors[k + 2]) * 1.9), q = l * (c.length - 1), j = Math.min(c.length - 2, Math.floor(q)); return lerp(c[j][i % 3], c[j + 1][i % 3], q - j); }) })); };
/** Strands that hang: creepers, moss, blossom. Each from a point, so long and so wide, in one of the colours. */
export function strands(list: { p: V3; long: number; wide: number; out?: [number, number] }[], cols: string[], seed = 1): MeshData { const m = new Mesh("foliage", true), R = rng(seed), C = cols.map(hex); list.forEach((q, i) => { const a = R() * TAU, dx = q.out ? -q.out[1] : Math.cos(a), dz = q.out ? q.out[0] : Math.sin(a), c = C[i % C.length], n: V3 = q.out ? [q.out[0], 0.4, q.out[1]] : [-dz, 0.4, dx]; let was: number[] | null = null; for (let j = 0; j <= 7; j++) { const v = j / 7, w = q.wide * (1 - 0.78 * v) * (0.85 + 0.3 * R()), sw = 0.16 * q.long * 0.12 * Math.sin(v * 5 + i), row = [-1, 1].map((e) => m.v([q.p[0] + dx * (w * e + sw), q.p[1] - q.long * v, q.p[2] + dz * (w * e + sw)], tone(c, 0.78 + 0.5 * R()), n)); if (was) m.quad(was[0], was[1], row[1], row[0]); was = row; } }); return m.done(); }
/** A wall of rock as a sheet: `at(s, h)` is a point of it; its face is where `out` says. */
export function sheet(at: (s: number, h: number) => V3, S: [number, number, number], H: [number, number, number], out: (p: V3) => V3, colour: (p: V3, n: V3) => V3) {
  const m = new Mesh("solid", true), ids: number[][] = []; for (let j = 0; j <= H[2]; j++) { const h = lerp(H[0], H[1], j / H[2]); ids.push(Array.from({ length: S[2] + 1 }, (_, i) => { const s = lerp(S[0], S[1], i / S[2]), p = at(s, h), U = sub(at(s, h + 0.4), at(s, h - 0.4)), W = sub(at(s + 0.4, h), at(s - 0.4, h)); let n = norm(cross(U, W)); const o = out(p); if (n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0) n = [-n[0], -n[1], -n[2]]; return m.v(p, colour(p, n), n); })); }
  for (let j = 0; j < H[2]; j++) for (let i = 0; i < S[2]; i++) m.quad(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]); return m.done();
}
