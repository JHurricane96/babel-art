// The high peaks: a house of many houses on a crag of its own, grown over its edges (`highhouse`), and a mast hung about with small flags (`flagmast`). Makers with measures.
import { Mesh, UP, add, along, clamp, hex, lerp, mix, mul, norm, rng, smooth, tone, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import { built, quad, sheet, stick, timber, yard, type Yard } from "./painted-homes";
import { chunk, colours, h1, mottle, r_ } from "./painted-kit";
import { carve, layers } from "./painted-towers";
import type { Model, Params } from "./types";

const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)),
  num = (v: unknown, or: number) => (v === undefined ? or : Number(v)),
  ROCK = colours("#5f6064", "#7f7e7e", "#a09c96"),
  MASON = colours("#716a61", "#8f877b", "#aba294"),
  LIME = [colours("#c2b9a9", "#ddd5c6", "#efe9dc"), colours("#a97a3f", "#c99a55", "#ddb878"), colours("#7d3b2c", "#99503b", "#b26c53")],
  BAND = colours("#4e211c", "#6b2f26", "#854337"),
  WOOD = colours("#4a3a2e", "#705a46", "#957d62"),
  SLATE = colours("#4d4f54", "#696b6f", "#8a8a8a"),
  SNOW = hex("#e8ecf0"),
  FLAGS = ["#3f628a", "#e4e0d4", "#a83c30", "#4f7a4e", "#d2a33c"].map(hex);

/** A block of the house: its middle, half as deep (x) and as wide (z), turned a little; from which height to which; which wall; roof. */
interface Hall { c: [number, number]; d: number; w: number; yaw: number; y0: number; y1: number; paint: number; pitched: boolean; id: number; main?: boolean }
/** The measures of one: how high its crag, how many blocks, a tower or none, lived in or left, which side its stair goes up, snow on it. */
export function highPlan(seed: number, P: Params = {}) {
  const R = rng(Math.floor(seed) * 8111 + 29), C = num(P.crag, r_(R, 7, 22)), n = Math.round(num(P.halls, 3 + R() * 6)), tower = num(P.tower, R() < 0.55 ? 1 : 0) > 0.5, left = num(P.left, R() < 0.25 ? 1 : 0) > 0.5, side = num(P.side, R() < 0.5 ? -1 : 1) < 0 ? -1 : 1, snow = num(P.snow, R() * 0.8), ph = R() * 9, rx = r_(R, 4.6, 6.6), rz = r_(R, 5.6, 9.5), foot = r_(R, 1.35, 1.75), main = Math.floor(R() * 2.4);
  /** How far out the crag goes at an angle and a height. */
  const out = (a: number, y: number) => { const c = Math.cos(a) / rx, s = Math.sin(a) / rz, t = clamp(y / C, -0.1, 1); return (1 / Math.hypot(c, s)) * lerp(foot, 1, clamp(t) ** 0.85) * (1 + 0.08 * Math.sin(3 * a + ph) + 0.05 * Math.sin(5 * a + ph * 2 + 1.5 * t) + 0.04 * Math.sin(2 * a + 7 * t)); };
  const halls: Hall[] = [{ c: [-0.4, 0], d: rx * r_(R, 0.5, 0.62), w: rz * r_(R, 0.42, 0.58), yaw: r_(R, -0.08, 0.08), y0: C - 0.4, y1: C + r_(R, 6, 10), paint: main, pitched: false, id: 1, main: true }];
  if (tower) { const a = side * r_(R, 1.1, 1.9), q = 0.72 * out(a, C), s = r_(R, 1.5, 2.1); halls.push({ c: [Math.cos(a) * q, Math.sin(a) * q], d: s, w: s, yaw: r_(R, -0.15, 0.15), y0: C - 0.3, y1: halls[0].y1 + r_(R, 1.5, 6), paint: main ? 0 : Math.floor(R() * 2.5), pitched: R() < 0.4, id: 2 }); }
  for (let i = halls.length; i < n; i++) { const k = i - 1, a = (k % 2 ? 1 : -1) * r_(R, 0.25, 1.75) * (k < 3 ? 0.7 : 1), low = C * r_(R, 0, 0.5) * (R() < 0.3 ? 0 : 1), y0 = C - low, d = r_(R, 1.5, 2.4), w = r_(R, 1.7, 3.3), q = out(a, y0) - d * 0.45; halls.push({ c: [Math.cos(a) * q, Math.sin(a) * q], d, w, yaw: r_(R, -0.14, 0.14), y0, y1: y0 + r_(R, 3.3, 6.4), paint: R() < 0.62 ? main : Math.floor(R() * 3), pitched: R() < 0.42, id: i + 3 }); }
  return { C, n, left, side, snow, ph, rx, rz, out, halls, R, top: Math.max(...halls.map((h) => h.y1)) };
}
export const highFoot = (seed: number, P: Params = {}) => { const S = highPlan(seed, P); return { r: Math.max(...steps(0, TAU, 24).map((a) => S.out(a, 0))) + 1, h: S.top + 2 }; };

const highhouse: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, S = highPlan(seed, P), { C, out, halls, left, side, snow, ph, R } = S, m = Y.m;
  // the crag: broken upright into buttresses more than it is laid in beds, snow or lichen where it is level
  carve(m, D, { beds: layers(rng(seed * 17 + 3), -2.5, C, C / [3.5, 5, 6][D] + 0.6, (y, i) => ramp(ROCK, 0.2 + 0.65 * h1(i * 3.3 + ph + Math.floor(y)))), axis: (y) => [0, y, 0], out, seed: ph + seed, cracks: [6, 11, 15][D], sides: [12, 30, 62], ledge: 0.03, block: 0.075, rib: 0.3, skin: (p, own, up) => tone(mix(mix(own, MASON[1], 0.2), SNOW, snow * smooth(0.45, 0.8, up)), mottle(p, 2.4, ph) * lerp(0.86, 1.04, clamp(p[1] / C))), open: (p, up) => (up < -0.3 ? 0.5 : lerp(0.75, 0.98, clamp(p[1] / C))) });
  for (const h of halls) hall(Y, h, S);
  // the stair: up the face from the foot to the first door, back and forth, a low white wall along its outer edge
  const n = Math.round(C / [1.0, 0.5, 0.28][D]), legs = Math.max(1, Math.round(C / 7)), a0 = side * r_(R, 0.2, 0.5), a1 = side * r_(R, 1.0, 1.5), way = (t: number) => { const q = t * legs, f = q - Math.floor(q); return Math.floor(q) % 2 ? lerp(a1, a0, f) : lerp(a0, a1, f); };
  // (where a footing stands in its way it goes round it, on its face: it never runs into a wall)
  const face = (e: number, y: number) => { let far = 0; for (const h of halls) { if (y > h.y1) continue; const b = 0.055 * (h.y1 - y), c = Math.cos(h.yaw), s = Math.sin(h.yaw), o = [-h.c[0] * c - h.c[1] * s, h.c[0] * s - h.c[1] * c], v = [Math.cos(e) * c + Math.sin(e) * s, Math.sin(e) * c - Math.cos(e) * s], g = [h.d + b, h.w + b]; let t0 = -1e9, t1 = 1e9; for (const k of [0, 1]) { const w = Math.abs(v[k]) < 1e-6 ? 1e-6 : v[k], p = (-g[k] - o[k]) / w, q = (g[k] - o[k]) / w; t0 = Math.max(t0, Math.min(p, q)), t1 = Math.min(t1, Math.max(p, q)); } if (t1 > t0 && t1 > far) far = t1; } return far; };
  const rock = (e: number, y: number) => out(e, Math.max(0, y - 0.6)) * 0.96, path = (e: number, y: number) => { const r = rock(e, y); let k = r; for (let j = -14; j <= 14; j++) k = Math.max(k, face(e + j * 0.03, y) - Math.abs(j) * 0.03 * 1.1 * r); return k; };
  for (let i = 0; i < n; i++) {
    const t = i / n, y = C * (i + 1) / n, a = way(t), b = way(t + 0.999 / n), w = azel((a + b) / 2, 0), wide = 1.25, q = (e: number, o: number, y1: number): V3 => { const k = (o < 0 ? rock(e, y) : path(e, y)) + o; return [Math.cos(e) * k, y1, Math.sin(e) * k]; };
    const s = b >= a ? 1 : -1, [e0, e1] = [a - s * 0.004, b + s * 0.012], ps = [q(e0, -1.4, y), q(e1, -1.4, y), q(e1, wide, y), q(e0, wide, y)], low = Math.max(-1, y - 2.2), c = ramp(MASON, 0.3 + 0.6 * h1(i * 2.9 + ph));
    quad(m, ps, UP, mix(tone(c, 1.05), SNOW, snow * 0.25), 1); quad(m, [ps[3], ps[2], q(e1, wide * 0.75, low), q(e0, wide * 0.75, low)], w, [tone(c, 0.95), tone(c, 0.95), tone(c, 0.7), tone(c, 0.7)], 0.8); { const [f1, f0] = [e1, e0].map((e): V3 => { const g = rock(e, low - 1.4) - 0.3; return [Math.cos(e) * g, low - 1.4, Math.sin(e) * g]; }); quad(m, [q(e0, wide * 0.75, low), q(e1, wide * 0.75, low), f1, f0], norm(along(w, UP, -0.8)), tone(c, 0.62), 0.6); } for (const [k, u] of [[0, 3], [1, 2]]) quad(m, [ps[k], ps[u], add(ps[u], [0, -0.5, 0]), add(ps[k], [0, -0.5, 0])], [(k ? 1 : -1) * s * -w[2], 0, (k ? 1 : -1) * s * w[0]], tone(c, 0.75), 0.8);
    if (!left || h1(i * 1.7) < 0.6) { const l = ramp(LIME[0], 0.4 + 0.4 * h1(i)), hi = add(ps[3], [0, 0.62, 0]), hj = add(ps[2], [0, 0.62, 0]), inn = (v: V3): V3 => along(v, w, -0.26); quad(m, [ps[3], ps[2], hj, hi], w, l, 0.95), quad(m, [inn(ps[3]), inn(ps[2]), inn(hj), inn(hi)], mul(w, -1), tone(l, 0.9), 0.85), quad(m, [hi, hj, inn(hj), inn(hi)], UP, tone(l, 1.03), 1); }
  }
  // flags on lines from the highest roof down to posts at the edge
  const best = halls.reduce((a, b) => (b.y1 > a.y1 ? b : a)); if (!left) for (let i = 0; i < 3 + Math.floor(3 * h1(ph)); i++) { const a = -side * 0.4 + i * 1.5 + h1(i + ph), y = C * r_(R, 0.45, 1), o = out(a, y) + 0.4, e: V3 = [Math.cos(a) * o, y + 1.3, Math.sin(a) * o]; stick(Y, add(e, [-Math.cos(a) * 0.5, -2.4, -Math.sin(a) * 0.5]), e, 0.06, 0.05, WOOD[1]); strung(Y, [best.c[0], best.y1 + 1.9, best.c[1]], e, 0.09, i * 5 + ph); }
  if (!left) stick(Y, [best.c[0], best.y1 - 0.3, best.c[1]], [best.c[0], best.y1 + 2.3, best.c[1]], 0.07, 0.05, WOOD[0]);
  for (let i = 0; i < [4, 12, 26][D]; i++) { const a = h1(i * 3.7 + ph) * TAU, d = out(a, 0) * (0.98 + 0.25 * h1(i * 5.9)), s = 0.25 + 1.1 * h1(i * 7.7 + ph) ** 3; chunk(m, [Math.cos(a) * d, s * 0.25, Math.sin(a) * d], [s * 1.2, s * 0.8, s], i + ph, ramp(ROCK, h1(i * 2.3)), D < 2); }
  return built(Y, [0, 0], 3);
};
/** One block: thick walls that lean in as they rise, on footings that go down to the rock; small windows, wider at the sill; a dark band under a flat roof, or a low roof of slabs. */
function hall(Y: Yard, h: Hall, S: ReturnType<typeof highPlan>) {
  const D = Y.detail, m = Y.m, { left, snow, ph, out, C } = S, cs = LIME[h.paint], c = Math.cos(h.yaw), s = Math.sin(h.yaw), e = (k: number) => h1(h.id * 3.1 + k * 5.3 + ph), P = (x: number, y: number, z: number): V3 => [h.c[0] + x * c - z * s, y, h.c[1] + x * s + z * c], dir = (x: number, z: number): V3 => [x * c - z * s, 0, x * s + z * c], tall = h.y1 - h.y0;
  // how far down its footings must go to stand on rock, each side for itself
  const deep = (x: number, z: number) => { const p = P(x, 0, z), a = Math.atan2(p[2], p[0]), d = Math.hypot(p[0], p[2]); let y = h.y0; while (y > -1.5 && out(a, Math.max(0, y)) * 0.93 < d) y -= 0.5; return y - 1.2; };
  const bat = (y: number) => 0.055 * (h.y1 - y), SD: [number, number, number, V3][] = [[1, 0, h.w, dir(1, 0)], [-1, 0, h.w, dir(-1, 0)], [0, 1, h.d, dir(0, 1)], [0, -1, h.d, dir(0, -1)]];
  const jag = (u: number, k: number) => (left ? h.y1 - tall * (0.1 + 0.32 * h1(Math.floor(u * 5 + 9) * 3.1 + k * 7 + h.id)) * smooth(0.2, 0.8, e(1) + 0.4 * u) : h.y1);
  SD.forEach(([X, Z, half, n], k) => {
    const at = (u: number, y: number, o = 0): V3 => { const b = bat(y) + o; return X ? P(X * (h.d + b), y, u * (half + bat(y))) : P(u * (half + bat(y)), y, Z * (h.w + b)); }, foot = Math.min(deep(X ? X * h.d : h.d, X ? h.w : Z * h.w), deep(X ? X * h.d : -h.d, X ? -h.w : Z * h.w), h.y0 - 0.6), nu = Math.max(1, Math.round(half / [3, 1.2, 0.5][D])), ys = [...steps(foot, h.y0, Math.max(1, Math.round((h.y0 - foot) / [4, 0.95, 0.46][D]))), ...steps(h.y0, h.y1 - 1.15, [1, 3, 7][D]).slice(1), h.y1 - 1.05, h.y1];
    const col = (p: V3, u: number, y: number): V3 => {
      const t = (y - h.y0) / tall, run = h1(Math.round((u * half) / 0.35) * 3.3 + k * 7 + h.id), stone = ramp(MASON, 0.2 + 0.7 * h1(Math.floor(y / 0.42) * 7.1 + Math.floor((u * half) / 0.8 + 0.5 * (Math.floor(y / 0.42) % 2)) * 3.7 + h.id));
      if (y > h.y1 - 1.1) return tone(ramp(BAND, 0.35 + 0.5 * h1(Math.floor(u * 9) + k)), mottle(p, 0.6, ph));
      const lime = tone(mix(ramp(cs, 0.62 + 0.3 * Math.sin(p[1] * 0.9 + u * 2.1 + h.id)), MASON[0], (0.1 + 0.4 * run ** 2) * smooth(0.45, 0.95, t) * (left ? 1.4 : 0.7)), mottle(p, 1.6, ph)); return mix(stone, lime, clamp(smooth(-0.14, 0.04, t + 0.08 * (run - 0.5)) * (left ? 0.75 : 1)));
    };
    // the footings, in courses: every other one set over by half a stone, nearly of one grey, dark where water has come down from the wall above
    const nb = Math.max(1, Math.round((half * 2) / [6, 1.7, 0.88][D])), low = ys.filter((y) => y <= h.y0 + 0.01).length - 1;
    for (let j = 0; j < low; j++) for (let i = j % 2 ? -1 : 0; i < nb; i++) { const at2 = (q: number) => clamp(-1 + (2 * (q + (j % 2 ? 0.5 : 0))) / nb, -1, 1), [u0, u1] = [at2(i), at2(i + 1)]; if (u1 - u0 < 0.02) continue; const e2 = i * 3.7 + j * 7.1 + k * 3 + h.id, wet = smooth(0.55, 0.95, h1(Math.round(((u0 + u1) / 2) * half * 0.9) * 3.3 + k * 7 + h.id)) * smooth(9, 0.5, h.y0 - ys[j]), q = tone(mix(ramp(MASON, 0.3 + 0.4 * h1(e2)), ramp(cs, 0.7), 0.5 * smooth(1.2, 0, h.y0 - ys[j + 1]) * h1(e2 * 1.9)), (0.95 + 0.1 * h1(e2 * 2.3)) * (1 - 0.2 * wet) * (left ? 0.95 : 1)), o = D ? 0.045 * h1(e2 * 1.3) : 0; quad(m, [at(u0, ys[j], o), at(u1, ys[j], o), at(u1, ys[j + 1], o), at(u0, ys[j + 1], o)], norm(along(n, UP, 0.05)), [tone(q, 0.84), tone(q, 0.84), tone(q, 1.03), tone(q, 1.03)], lerp(0.75, 0.96, clamp((ys[j] - foot) / (h.y1 - foot)))); }
    for (let i = 0; i < nu * 2; i++) for (let j = low; j + 1 < ys.length; j++) { const [u0, u1] = [-1 + i / nu, -1 + (i + 1) / nu], J = jag((u0 + u1) / 2, k), y0 = ys[j], y1 = Math.min(ys[j + 1], J); if (y0 >= J - 0.05) continue; const ps = [at(u0, y0), at(u1, y0), at(u1, y1), at(u0, y1)]; quad(m, ps, norm(along(n, UP, 0.05)), [[u0, y0], [u1, y0], [u1, y1], [u0, y1]].map(([u, y], q) => col(ps[q], u * 0.98, y + (y === ys[j + 1] ? -0.02 : 0.02))), lerp(0.75, 0.96, clamp((y0 - foot) / (h.y1 - foot)))); }
    // a ledge over the band
    if (!left && !h.pitched) { const o = 0.22; quad(m, [at(-1.03, h.y1 - 1.12, 0.1), at(1.03, h.y1 - 1.12, 0.1), at(1.03, h.y1 - 1.0, 0.1), at(-1.03, h.y1 - 1.0, 0.1)], n, LIME[0][2], 0.95); quad(m, [at(-1.04, h.y1, o), at(1.04, h.y1, o), at(1.04, h.y1 + 0.16, o), at(-1.04, h.y1 + 0.16, o)], n, WOOD[1], 0.95); quad(m, [at(-1.04, h.y1, o), at(1.04, h.y1, o), at(1, h.y1, 0), at(-1, h.y1, 0)], [0, -1, 0], tone(WOOD[0], 0.7), 0.5); quad(m, [at(-1.04, h.y1 + 0.16, o), at(1.04, h.y1 + 0.16, o), at(0.92, h.y1 + 0.16, -0.35), at(-0.92, h.y1 + 0.16, -0.35)], UP, mix(MASON[2], SNOW, snow), 1); }
    // windows: rows of them higher up, fewer below; none to the back
    if (X < 0) return; const rows = Math.max(1, Math.floor((tall - 1.6) / 2.5)), cols = Math.max(1, Math.round((2 * half) / 1.75)); let balcony = !left && D && h1(h.id * 9.1 + k * 3) < (X ? 0.55 : 0.3) ? Math.floor(h1(h.id + k) * cols) : -1; if (tall < 4.2) balcony = -1;
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const door = X > 0 && h.main && !r && q === cols >> 1; if (!door && h1(q * 3.1 + r * 7.7 + h.id * 2.3 + k) < 0.2 + 0.25 * (rows - 1 - r)) continue; const u = (q + 0.5) / cols * 2 - 1, y = door ? h.y0 + 0.4 : h.y0 + 1.5 + r * 2.5, w = (door ? 0.75 : 0.36) / half, H = door ? 2.2 : 1.05; if (y + H > jag(u, k) - 0.4 || y + H > h.y1 - 1.25) continue;
      const on = Y.lit > 0.02 && !left && h1(q * 5.7 + r * 3.9 + h.id) < 0.25 + 0.5 * Y.lit; if (D) quad(m, [at(u - w * 1.75, y - 0.16, 0.03), at(u + w * 1.75, y - 0.16, 0.03), at(u + w * 1.4, y + H + 0.1, 0.03), at(u - w * 1.4, y + H + 0.1, 0.03)], n, hex("#2a211f"), 0.95); quad(on ? Y.glow : m, [at(u - w, y, 0.05), at(u + w, y, 0.05), at(u + w, y + H, 0.05), at(u - w, y + H, 0.05)], n, on ? mix(hex("#7a4a26"), hex("#ffc873"), Y.lit) : tone(hex("#1a1716"), 1), 0.4);
      if (D) timber(Y, at(u - w * 1.7, y + H + 0.17, 0.14), at(u + w * 1.7, y + H + 0.17, 0.14), 0.34, 0.12, left ? WOOD[2] : BAND[2]); if (D === 2) for (const t of [-0.33, 0.33]) stick(Y, at(u + w * t, y, 0.08), at(u + w * t, y + H, 0.08), 0.03, 0.03, WOOD[1], { sides: 3 });
      if (q === balcony && r === rows - 1) { // a porch of wood hung out over the drop
        const [a, b, o] = [u - 1.15 / half, u + 1.15 / half, 1.15], y0 = y - 0.45, g = (t: number, yy: number, oo: number) => at(clamp(t, -1, 1), yy, oo); for (let i = 0; i < 5; i++) { const t = lerp(a, b, i / 4); timber(Y, g(t, y0 - 0.1, -0.2), g(t, y0 - 0.1, o), 0.12, 0.16, WOOD[0]); if (i % 2 === 0) stick(Y, g(t, y0 - 1.1, 0.02), g(t, y0 - 0.16, o * 0.8), 0.06, 0.06, WOOD[1]); } quad(m, [g(a, y0, 0), g(b, y0, 0), g(b, y0, o), g(a, y0, o)], UP, WOOD[2], 0.8); for (const yy of [0.45, 0.95]) timber(Y, g(a, y0 + yy, o - 0.05), g(b, y0 + yy, o - 0.05), 0.07, 0.09, BAND[2]); for (const t of [a, b]) timber(Y, g(t, y0 + 0.95, 0), g(t, y0 + 0.95, o), 0.07, 0.09, BAND[2]); for (let i = 0; i < 4; i++) stick(Y, g(lerp(a, b, i / 3), y0, o - 0.06), g(lerp(a, b, i / 3), y0 + 2.15, o - 0.06), 0.055, 0.05, WOOD[1]); for (let i = 0; i < 7; i++) timber(Y, g(lerp(a, b, (i + 0.5) / 7), y0 + 2.55, -0.1), g(lerp(a, b, (i + 0.5) / 7), y0 + 2.1, o + 0.35), 0.4, 0.06, ramp(WOOD, h1(i * 3 + h.id)), n); }
    }
  });
  // its roof
  const w = h.w, d = h.d; if (left) { quad(m, [P(-d, h.y0 + tall * 0.55, -w), P(d, h.y0 + tall * 0.55, -w), P(d, h.y0 + tall * 0.55, w), P(-d, h.y0 + tall * 0.55, w)], UP, mix(MASON[0], SNOW, snow * 0.6), 0.5); if (D) for (let i = 0; i < 4; i++) stick(Y, P(-d, h.y0 + tall * 0.6, lerp(-w, w, (i + 0.5) / 4)), P(d * (0.2 + 0.7 * h1(i + h.id)), h.y0 + tall * (0.45 + 0.4 * h1(i * 3 + h.id)), lerp(-w, w, (i + 0.5) / 4) + 0.3), 0.1, 0.09, WOOD[0]); return; }
  if (!h.pitched) { quad(m, [P(-d - 0.1, h.y1 + 0.02, -w - 0.1), P(d + 0.1, h.y1 + 0.02, -w - 0.1), P(d + 0.1, h.y1 + 0.02, w + 0.1), P(-d - 0.1, h.y1 + 0.02, w + 0.1)], UP, mix(MASON[1], SNOW, snow * 0.8), 0.85); if (D) for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const b = P(x * (d - 0.25), h.y1, z * (w - 0.25)); timber(Y, add(b, [-0.3, 0.35, 0]), add(b, [0.3, 0.35, 0]), 0.6, 0.7, LIME[0][1]); if (h1(x + z * 3 + h.id) < 0.6) stick(Y, add(b, [0, 0.6, 0]), add(b, [0, 1.8, 0]), 0.035, 0.02, WOOD[0]); }
    if (h.main) { // a small upper room, with a hat of its own
      const H2 = 2.6, q = 0.5; for (const [X, Z, n] of [[1, 0, dir(1, 0)], [-1, 0, dir(-1, 0)], [0, 1, dir(0, 1)], [0, -1, dir(0, -1)]] as [number, number, V3][]) { const f = (u: number, y: number): V3 => (X ? P(X * d * q, y, u * w * q) : P(u * d * q, y, Z * w * q)); quad(m, [f(-1, h.y1), f(1, h.y1), f(1, h.y1 + H2), f(-1, h.y1 + H2)], n, ramp(LIME[(h.paint + 1) % 3], 0.6), 0.9); if (D) for (const u of [-0.5, 0.5]) quad(Y.lit > 0.02 ? Y.glow : m, [f(u - 0.2, h.y1 + 0.9), f(u + 0.2, h.y1 + 0.9), f(u + 0.2, h.y1 + 1.9), f(u - 0.2, h.y1 + 1.9)].map((p) => along(p, n, 0.04)), n, Y.lit > 0.02 ? mix(hex("#7a4a26"), hex("#ffc873"), Y.lit) : hex("#1a1716"), 0.4); } slabs(Y, P, h, d * q, w * q, h.y1 + H2, 0.75, S); }
  } else slabs(Y, P, h, d, w, h.y1, 0.55, S);
  void C;
}
/** A low roof of stone slabs, stones laid on it against the wind. */
function slabs(Y: Yard, P: (x: number, y: number, z: number) => V3, h: Hall, d: number, w: number, y: number, over: number, S: ReturnType<typeof highPlan>) {
  const D = Y.detail, m = Y.m, along1 = w >= d, L = (along1 ? w : d) + over, W = (along1 ? d : w) + over, rise = W * 0.42, f = (u: number, v: number, s: number, o = 0): V3 => (along1 ? P(s * W * v, y + rise * (1 - v) + o, u * L) : P(u * L, y + rise * (1 - v) + o, s * W * v)), n = (s: number): V3 => { const a = f(0, 0, s), b = f(0, 1, s); return norm([b[0] - a[0], W * 1.6, b[2] - a[2]]); }, rows = [1, 3, 6][D], cols = [1, 5, Math.round(L * 2.2)][D];
  for (const s of [-1, 1]) { for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const [u0, u1] = [-1 + (2 * i) / cols, -1 + (2 * (i + 1)) / cols], [v0, v1] = [j / rows, (j + 1) / rows + (D ? 0.04 : 0)], t = D ? 0.05 * h1(i * 3 + j * 7 + h.id) : 0; quad(m, [f(u0, v0, s), f(u1, v0, s), f(u1, v1, s, 0.05 + t), f(u0, v1, s, 0.05 + t)], n(s), mix(tone(ramp(SLATE, 0.2 + 0.65 * h1(i * 5.1 + j * 3.3 + h.id + s)), 1), SNOW, S.snow * smooth(0.3, 0.7, h1(Math.floor(i / 3) + j * 1.7 + s) * 0.5 + 0.35)), 1); } quad(m, [f(-1, 1, s, 0.06), f(1, 1, s, 0.06), f(1, 1, s, -0.12), f(-1, 1, s, -0.12)], [n(s)[0] * 4, 0, n(s)[2] * 4], WOOD[1], 0.9); quad(m, [f(-1, 0, s, -0.12), f(1, 0, s, -0.12), f(1, 1, s, -0.12), f(-1, 1, s, -0.12)], [0, -1, 0], tone(WOOD[0], 0.6), 0.4); }
  for (const u of [-1, 1]) { const k = 1 - over / L, a = f(0, 0, 1), b = f(u, 0, 1); quad(m, [f(u * k, 0.92, -1, -0.1), f(u * k, 0.92, 1, -0.1), f(u * k, 0, 1, -0.1)], [b[0] - a[0], 0, b[2] - a[2]], ramp(LIME[h.paint], 0.55), 0.8); }
  if (D) for (let i = 0; i < [0, 5, 12][D]; i++) chunk(m, f(-0.9 + 1.8 * h1(i * 3 + h.id), 0.15 + 0.75 * h1(i * 5 + h.id), i % 2 ? 1 : -1, 0.1), [0.16, 0.12, 0.13], i + h.id, MASON[1], true);
}
/** A line with small flags on it, from a to b. */
function strung(Y: Yard, a: V3, b: V3, sag: number, id: number) {
  const D = Y.detail, L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), at = (t: number): V3 => add(mix(a, b, t), [0, -4 * sag * L * t * (1 - t), 0]), n = [3, 7, 14][D], u = norm([b[0] - a[0], 0, b[2] - a[2]]), side: V3 = [-u[2], 0, u[0]], k = Math.round(L / [1.6, 0.62, 0.42][D]);
  for (let i = 0; i < n; i++) stick(Y, at(i / n), at((i + 1) / n), 0.014, 0.014, hex("#8d8574"), { sides: 3 });
  for (let i = 0; i < k; i++) { const t0 = (i + 0.12) / k, t1 = (i + 0.88) / k; if (h1(i * 3.7 + id) < 0.08) continue; const [p, q] = [at(t0), at(t1)], h = 0.36 * (D ? 1 : 1.3) * (0.85 + 0.3 * h1(i + id)), o = 0.1 + 0.16 * h1(i * 5.1 + id), c = tone(mix(FLAGS[i % 5], FLAGS[1], 0.25 * h1(i * 7 + id)), 0.95), dn = (v: V3): V3 => add(along(v, side, o * h * 1.6), [0, -h, 0]), v = [[p, 0], [q, 0], [dn(q), 0.6], [dn(p), 0.6]].map(([x, w]) => Y.leaf.v(x as V3, tone(c, w ? 0.92 : 1.04), side, w as number, 0.95)); Y.leaf.quad(v[0], v[1], v[2], v[3]); }
}
/** A mast in a heap of stones on a high place, lines of small flags going down from it all round. */
const flagmast: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, R = rng(Math.floor(seed) * 1303 + 7), h = num(P.h, r_(R, 5, 11)), n = Math.round(num(P.lines, r_(R, 3, 9))), cairn = r_(R, 0.7, 1.6), a0 = R() * TAU, lean = r_(R, -0.05, 0.05), top: V3 = [lean * h, h, lean * h * 0.5];
  stick(Y, [0, -0.6, 0], top, 0.1, 0.055, WOOD[1]); for (let j = 0, q = [2, 4, 6][D]; j < q; j++) { const y = (cairn * j) / q, r = cairn * 0.95 * (1 - 0.75 * (j / q)), k = Math.max(3, Math.round([5, 8, 12][D] * (r / cairn))); for (let i = 0; i < k; i++) { const a = ((i + 0.5 * (j % 2)) / k) * TAU + 0.3 * h1(i + j * 7), s = (cairn / q) * 1.25; chunk(Y.m, [Math.cos(a) * r * 0.8, y + s * 0.3, Math.sin(a) * r * 0.8], [s * 1.1, s * 0.75, s], i * 3.1 + j * 11 + seed, ramp(ROCK, h1(i * 2.7 + j * 5 + seed)), D < 2); } }
  for (let i = 0; i < n; i++) { const a = a0 + ((i + 0.5 * R()) / n) * TAU, d = h * r_(R, 0.6, 1.35), e: V3 = [Math.cos(a) * d, 0.25, Math.sin(a) * d]; strung(Y, add(mix([0, 0, 0], top, r_(R, 0.86, 0.99)), [0, 0, 0]), e, r_(R, 0.02, 0.06), i * 9 + seed); chunk(Y.m, [e[0], 0.12, e[2]], [0.3, 0.25, 0.26], i + seed, ROCK[1], D < 2); }
  if (D) for (let i = 0; i < 3; i++) stick(Y, along(top, [1, 0, 0], 0), add(top, [0.06 * Math.cos(i * 2.1), 0.5, 0.06 * Math.sin(i * 2.1)]), 0.03, 0.01, WOOD[0], { sides: 3 }); void Mesh; void sheet;
  return built(Y, [0, 0], 0.6);
};

export const HIGH_BUDGET: Record<string, number[]> = { highhouse: [2200, 10500, 32000], flagmast: [460, 1050, 2000] };
export const HIGH_THINGS: Record<string, Model> = { highhouse, flagmast };
