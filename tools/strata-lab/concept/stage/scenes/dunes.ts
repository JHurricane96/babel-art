// Three answers to "the dunes are too plain" (the owner, 2026-12-23), each with a light and a way of looking of its own (recipes/dunes.md).
//   --view=rings     evening, along a crest: great rings of stone stand astride it, one behind the other, to the sun
//   --view=lanterns  night, from the foot of a great dune: a caravan with lamps comes down its crest to the water
//   --view=oasis     morning, down from a crest: a green lake and a town of mud in the hollow, under a wall of sand
import type { Cast, Stage, V3 } from "../stage";
import { beasts, type Now } from "../beasts";
import { cloths, type Live } from "../flow";
import { halos } from "../night";
import { along, flock } from "../flock";
import { CAMELS, camel, camelOf } from "../camel";
import { drawn, ridge, star, streaming } from "../sand";
import { Mesh, clamp, hex, lerp, mix, norm, rng, smooth, tone } from "../../models/mesh";
import type { MeshData } from "../../models/types";
import { vnoise } from "../../../vista/common";

const n01 = (x: number, z: number, k: number) => vnoise(x + 6000, z + 6000, k), TAU = Math.PI * 2, rad = Math.PI / 180;
const sunOf = (az: number, el: number): V3 => [Math.sin(az * rad) * Math.cos(el * rad), Math.sin(el * rad), -Math.cos(az * rad) * Math.cos(el * rad)];
/** Rows of dunes across the wind (as the live land has them): a long back, a sharp crest, a steep fall. */
export const rows = (seed: number, apart: number, low: number, high: number, turn: number) => (x: number, z: number) => {
  const c = Math.cos(turn * rad), s = Math.sin(turn * rad), u0 = x * c + z * s, v = -x * s + z * c, u = u0 + apart * 0.7 * (n01(v / (apart * 1.9), u0 / (apart * 5), seed) - 0.5) + apart * 0.2 * (n01(v / (apart * 0.55), u0 / (apart * 1.9), seed + 1) - 0.5), t = u / apart, i = Math.floor(t), p = t - i, H = low + (high - low) * smooth(0.2, 0.85, n01(v / (apart * 2.4) + i * 7.31, i * 3.17, seed + 2)), q = p < 0.68 ? Math.sin((p / 0.68) * 1.5708) ** 1.35 : (1 - (p - 0.68) / 0.32) ** 1.12;
  return H * q;
};
/** The higher of two lands, a little rounded where they meet. */
const over = (a: number, b: number, k = 3) => { const h = clamp(0.5 + (0.5 * (a - b)) / k); return lerp(b, a, h) + k * h * (1 - h); };

/** A ring of great stones, standing: `R` to its outside, `gap`: from and to (degrees from the top, clockwise), where it has fallen. */
function ring(seed: number, R: number, gap?: [number, number]): MeshData {
  const m = new Mesh("solid"), D = rng(seed), thick = R * 0.23, deep = R * 0.3, cs = ["#d0a27e", "#c4946f", "#dab48e", "#b98a68"].map(hex), cuts = [0]; // (stones of uneven length)
  while (cuts[cuts.length - 1] < TAU - 0.2) cuts.push(cuts[cuts.length - 1] + (2.6 + 2.4 * D()) / R); cuts[cuts.length - 1] = TAU;
  for (let i = 0; i < cuts.length - 1; i++) {
    const a0 = cuts[i], a1 = cuts[i + 1], mid = (a0 + a1) / 2 / rad; if (gap && ((mid - gap[0] + 720) % 360) < ((gap[1] - gap[0] + 360) % 360)) continue;
    const col = tone(cs[Math.floor(D() * 4)], 0.9 + 0.2 * D()), out = R + (D() - 0.5) * 0.05 * R, inn = R - thick + (D() - 0.5) * 0.024 * R, dz = (D() - 0.5) * 0.025 * R, w = (deep / 2) * (0.95 + 0.1 * D()), j = 0.05 / R, ch = 0.1 * thick,
      sec: [number, number][] = [[inn, -w + ch], [inn + ch, -w], [lerp(inn, out, 0.42), -w], [lerp(inn, out, 0.46), -w + 0.02 * R], [lerp(inn, out, 0.54), -w + 0.02 * R], [lerp(inn, out, 0.58), -w], [out - 1.4 * ch, -w], [out, -w + 1.4 * ch], [out, w - 1.4 * ch], [out - 1.4 * ch, w], [lerp(inn, out, 0.58), w], [lerp(inn, out, 0.54), w - 0.02 * R], [lerp(inn, out, 0.46), w - 0.02 * R], [lerp(inn, out, 0.42), w], [inn + ch, w], [inn, w - ch]],
      S = 7, C = R - thick / 2, wear = (a: number, k: number) => 0.035 * R * (n01(a * R * 0.5 + seed * 9, k * 0.7, 71) - 0.5) + 0.02 * R * (n01(a * R * 1.6, k * 1.9 + seed, 72) - 0.5),
      P = (k0: number, a: number): V3 => { const k = (k0 + sec.length) % sec.length, [q, z] = sec[k], e = Math.min(a - a0, a1 - a) * R, r = 1 - 0.03 * Math.exp(-((e / 0.08) ** 2)), wr = wear(a, k); return [Math.sin(a) * ((q - C) * r + C + wr), Math.cos(a) * ((q - C) * r + C + wr), z * r + dz + wr * Math.sign(z) * 0.5]; };
    const ids = Array.from({ length: S + 1 }, (_, s) => { const a = lerp(a0 + j, a1 - j, s / S); return sec.map((_, k) => { const p = P(k, a), q = P(k + 1, a), l = P(k - 1, a), t: V3 = [Math.cos(a), -Math.sin(a), 0], e: V3 = [q[0] - l[0], q[1] - l[1], q[2] - l[2]]; let n = norm([e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]]); const o = [p[0] - Math.sin(a) * C, p[1] - Math.cos(a) * C, p[2] - dz]; if (n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0) n = [-n[0], -n[1], -n[2]]; const edge = Math.min(s, S - s) === 0 ? 0.84 : 1, st = 0.8 + 0.4 * n01(p[0] * 0.7 + seed, p[1] * 1.5 + p[2], 73); return m.v(p, tone(col, edge * st * ([3, 4, 11, 12].includes(k) ? 0.82 : 1)), n); }); });
    for (let s = 0; s < S; s++) for (let k = 0; k < sec.length; k++) { const k2 = (k + 1) % sec.length; m.quad(ids[s][k], ids[s][k2], ids[s + 1][k2], ids[s + 1][k]); }
    for (const [a, f] of [[a0 + j, -1], [a1 - j, 1]] as const) { const n: V3 = [Math.cos(a) * f, -Math.sin(a) * f, 0], c0 = m.v([Math.sin(a) * C, Math.cos(a) * C, dz], tone(col, 0.7), n), e = sec.map((_, k) => m.v(P(k, a), tone(col, 0.7), n)); e.forEach((q, k) => { const r = e[(k + 1) % e.length]; f > 0 ? m.tri(c0, q, r) : m.tri(c0, r, q); }); }
  }
  return m.done();
}

// ---- What one view is made of.
interface View { stage: Omit<Stage, "build" | "name">; build: (s: Cast) => void; flows: (s: Cast) => Live[]; moving?: Stage["moving"]; name: string }
const LOOKS = [{ coat: "#c69a63", blanket: "#a83a26", load: ["#d8c39a", "#8f6a42", "#5c6f86"] }, { coat: "#a97b4c", blanket: "#2b5f7d", load: ["#b8543a", "#d8c39a"], rider: "#d9b04a" }, { coat: "#dcbc8c", blanket: "#7d2b3c", load: ["#5c6f86", "#c9a86c", "#a83a26"] }, { coat: "#8b623f", blanket: "#c78a2c", load: ["#e2d2ac", "#b8543a"], rider: "#2f6c9c" }, { coat: "#c9a272", blanket: "#33705f", load: ["#c9a86c", "#8f6a42", "#d8c39a"] }];
type Rid = ReturnType<typeof ridge>;
/** A caravan along a crest: camels and walkers, in single file. */
function caravan(way: Rid, y: (x: number, z: number) => number, from: number, to: number, o: { size: number; apart: number; men: number; down?: boolean; off?: number }) {
  const list: { s: number; man: boolean; i: number }[] = [], D = rng(21); let s = from, i = 0;
  while (s < to) { const man = i % o.men === 0; list.push({ s, man, i }); s += (man ? 0.62 : 1) * o.apart * (0.88 + 0.3 * D()); i++; }
  const at = (e: { s: number }, t: number) => { const s1 = e.s + (o.down ? -1.2 : 1.2) * t, q = way.at(s1), k = o.down ? -1 : 1, go = [q.go[0] * k, q.go[1] * k], off = o.off ?? 0.4, x = q.p[0] + q.go[1] * off, z = q.p[2] - q.go[0] * off; return { s: s1, x, z, go, y: y(x, z), up: (y(x + go[0], z + go[1]) - y(x - go[0], z - go[1])) / 2 }; },
    camels = list.filter((e) => !e.man), men = list.filter((e) => e.man);
  return { camels, men, at,
    lives: (): Live[] => LOOKS.map((l, k) => { const mine = camels.filter((_, j) => j % LOOKS.length === k); if (!mine.length) return null; return beasts({ clips: CAMELS, make: camel(camelOf(l), o.size), tints: mine.map(() => "#ffffff"), sizes: mine.map(() => o.size), at: (j, t): Now => { const e = mine[j], a = at(e, t); return { p: [a.x, a.y - 0.04, a.z], go: norm([a.go[0], a.up, a.go[1]]), clip: 0, u: a.s / (o.size * 1.9) + e.i * 0.37 }; }, front: 1.2, rear: -0.8, middle: 1.3, head: 1, wet: [3, 9], pull: 0.4, swing: 0.6 }); }).filter((l) => l !== null) };
}
const COATS = ["#c63a22", "#2f6c9c", "#dca02c", "#4c7c40", "#7d2b5c"];
const walkers = (c: ReturnType<typeof caravan>, o: { size: number; lamp?: boolean }) => (s: Cast, t: number) => c.men.forEach((e, i) => { const a = c.at(e, t); s.model("walker", 1 + i, { detail: s.dist(a.x, a.z) < 60 ? 2 : 1, gait: "walk", phase: (((a.s / o.size) % 1) + 1) % 1, cloak: 1, pack: i % 2, lantern: o.lamp ? 1 : 0, scarf: 1, coat: COATS[i % 5], head: "hood", staff: 1, look: 0.05 }, { x: a.x, z: a.z, y: a.y - 0.03, turn: (Math.atan2(-a.go[1], a.go[0]) * 180) / Math.PI, scale: o.size, tag: "people" }); });

// ---- 1. The rings, evening.
function rings(): View {
  const SUN = { az: -21, el: 6.4 }, way = ridge({ line: [[64, 40, 60], [44, 8, 53], [26, -14, 47], [10, -34, 43], [-6, -84, 39], [-42, -143, 43], [-70, -215, 48], [-60, -308, 54], [-8, -410, 74], [52, -505, 104], [62, -570, 122], [34, -670, 100], [-20, -780, 60]], left: 0.34, right: 0.6, foot: 85 }),
    far = rows(311, 230, 12, 46, 24), y = (x: number, z: number) => { const lip = 1.1 * (n01(x / 17, z / 17, 5) - 0.5) + 0.3 * (n01(x / 4, z / 4, 6) - 0.5); const q = way.near(x, z); let h = way.y(x, z) + lip * smooth(0, 8, Math.abs(q.d));
      // (sand lies heaped where the rings stand in its way)
      for (const r of RINGS) { const e = Math.abs(q.s - r.s); if (e < 26) h += Math.exp(-((e / 9) ** 2)) * smooth(1.55 * r.R, 0.4 * r.R, Math.abs(q.d)) * (q.d > 0 ? 0.42 : 0.2) * Math.abs(q.d); }
      return over(h, far(x, z) - 4, 5); },
    RINGS: { s: number; R: number; up: number; turn: number; lean: number; gap?: [number, number] }[] = [{ s: 92, R: 12.5, up: 4.6, turn: 6, lean: -2 }, { s: 147, R: 11, up: 3.0, turn: -12, lean: 4, gap: [18, 64] }, { s: 216, R: 12.5, up: 5.5, turn: 10, lean: -3 }, { s: 294, R: 13, up: 4, turn: -6, lean: 3 }, { s: 388, R: 14, up: 7, turn: 8, lean: -5, gap: [300, 345] }, { s: 500, R: 15, up: 7, turn: 0, lean: 2 }, { s: 668, R: 19, up: 11, turn: 0, lean: 0 }],
    band = caravan(way, y, 62, 226, { size: 1.4, apart: 7.2, men: 4, off: 1.1 }), eye: V3 = [-21, 59.5, 20], crest = Array.from({ length: 330 }, (_, i) => { const q = way.at(24 + i * 2); return [q.p[0], y(q.p[0], q.p[2]) + 0.05, q.p[2]] as V3; });
  const A = hex("#e0aa7c"), B = hex("#d08f6e"), C = hex("#ecc89c"), HOL = hex("#a56c62");
  return { name: "The rings",
    stage: {
      camera: { at: eye, look: [-1, 47.5, -90], fov: 40 }, sun: { ...SUN, color: "#ffbd7c", power: 9, reach: 230, centre: [0, 30, -150], disc: 1.5 },
      sky: { top: "#5468c4", low: "#ffcfa6", glow: "#ffba70", glowPower: 1.0, clouds: 0.36, cloudColor: "#ffd9b4", cloudShade: "#c98a9e" }, ambient: { sky: "#7488d0", ground: "#c06a58", power: 1.15 },
      air: { color: "#c794a0", glow: "#ffbe78", density: 0.0011, base: 0, fall: 60, start: 60, sky: 0.12, shafts: 0.0006, focus: 4 },
      ground: { y, far: 2600, fine: [120, 760, 2.6], grain: 0.25, paint: drawn({ wind: [0.9, -0.25], dark: "#b98f98", light: "#ffeccf" }), colour: (x, z, h) => mix(mix(mix(A, B, smooth(0.35, 0.7, n01(x / 70, z / 70, 11))), C, 0.7 * smooth(0.5, 0.75, n01(x / 34, z / 90, 12))), HOL, 0.55 * smooth(26, 4, h)) },
      grade: { exposure: 0.95, saturation: 1.04, contrast: 1.08, shadows: "#e6e0ff", lights: "#fff4e0", vignette: 0.3 }, bloom: 0.9,
      film: { secs: 12, camera: () => ({ at: eye, look: [-1, 47.5, -90] }), wind: 0.8, blow: [0.95, -0.2] },
    },
    build(s) { RINGS.forEach((r, i) => { const q = way.at(r.s); s.add(ring(40 + i, r.R, r.gap), { at: [q.p[0], q.p[1] + r.up, q.p[2]], turn: (Math.atan2(-q.go[0], -q.go[1]) * 180) / Math.PI + r.turn, lean: [r.lean, r.lean * 0.6], tag: `ring${i}` }); }); },
    flows: () => [...band.lives(),
      cloths(RINGS.slice(0, 5).flatMap((r, i) => { const q = way.at(r.s); return Array.from({ length: i ? 5 : 8 }, (_, k) => { const a = (-34 + (68 * k) / (i ? 4 : 7) + 6 * Math.sin(k * 5)) * rad, th = Math.atan2(-q.go[0], -q.go[1]) + r.turn * rad, x = Math.sin(a) * (r.R * 0.76); return { at: [q.p[0] + Math.cos(th) * x, q.p[1] + r.up + Math.cos(a) * r.R * 0.76, q.p[2] - Math.sin(th) * x] as V3, turn: 90, colour: ["#b8321f", "#d6952c", "#b8321f", "#23607c"][(k + i) % 4], long: 5 + 2.5 * Math.sin(k * 3 + i), top: 0.5, hem: 0.9, seed: 0.1 + 0.13 * k + i }; }); })),
      streaming({ crest, go: [0.97, 0, -0.12], long: 26, rise: 3.4, light: "#ffc27c", shade: "#c78f90", sun: sunOf(SUN.az, SUN.el), power: (i) => 0.95 * smooth(0, 22, i) }), streaming({ crest: crest.slice(196), go: [0.96, 0.05, -0.1], long: 95, rise: 22, light: "#ffc98c", shade: "#d79a94", sun: sunOf(SUN.az, SUN.el), power: (i) => 0.6 * smooth(0, 34, i), seed: 1 })],
    moving: walkers(band, { size: 1.3 }) };
}

// ---- 2. The lanterns, night.
const PINK = hex("#cdb09c"), PALE = hex("#e2d2bc"), RUST = hex("#a98a7c");
/** A tent with a lamp in it: striped cloth on poles, its light coming through. */
function tent(seed: number, w: number, h: number): MeshData[] {
  const m = new Mesh("emissive"), c = new Mesh("solid"), D = rng(seed), N = 28, J = 9, ids: number[][] = [];
  for (let j = 0; j <= J; j++) ids.push(Array.from({ length: N + 1 }, (_, k) => { const a = (k / N) * TAU, v = j / J, corner = 1 + 0.1 * Math.cos(a * 6), r = w * (0.1 + 0.9 * (1 - v) ** 1.35) * corner, stripe = Math.floor((k / N) * 12) % 2, glow = (0.05 + 0.3 * Math.exp(-(((v - 0.3) / 0.28) ** 2))) * (0.8 + 0.3 * n01(k * 0.9, j, seed)); return m.v([Math.sin(a) * r, h * (0.02 + v ** 0.8), Math.cos(a) * r], tone(stripe ? hex("#e85a24") : hex("#ffb45c"), Math.sqrt(glow) * (stripe ? 0.8 : 1.15)), [Math.sin(a), 0.5, Math.cos(a)]); }));
  for (let j = 0; j < J; j++) for (let k = 0; k < N; k++) m.quad(ids[j][k], ids[j][k + 1], ids[j + 1][k + 1], ids[j + 1][k]);
  const b = (h0: number, h1: number, r: number) => { const q = [0, 1, 2, 3, 4].map((k) => [k * 1.2566, 0] as const).map(([x]) => [c.v([Math.sin(x) * r, h0, Math.cos(x) * r], hex("#4a3426"), [Math.sin(x), 0, Math.cos(x)]), c.v([Math.sin(x) * r, h1, Math.cos(x) * r], hex("#4a3426"), [Math.sin(x), 0, Math.cos(x)])]); for (let k = 0; k < 5; k++) c.quad(q[k][0], q[(k + 1) % 5][0], q[(k + 1) % 5][1], q[k][1]); };
  b(h * 0.9, h * 1.25 + 0.2 * D(), 0.07); return [m.done(), c.done()];
}
function lanterns(): View {
  const DOWN: [number, number, number][] = [[58, -400, 146], [34, -352, 122], [-22, -312, 95], [-66, -262, 70], [-54, -212, 49], [0, -174, 33], [44, -136, 20], [50, -98, 10], [30, -66, 4], [24, -50, 1.8]], way = ridge({ line: DOWN }), big = star([DOWN, [[58, -400, 146], [150, -404, 112], [240, -350, 74], [300, -270, 40]], [[34, -352, 122], [-60, -400, 100], [-190, -400, 70], [-300, -340, 40]]], { slope: 0.56, foot: 190 }), far = rows(321, 210, 8, 34, -30),
    pool = (x: number, z: number) => Math.hypot((x + 6 + 0.12 * z) / 58, (z + 15) / 30.5) + 0.12 * (n01(x / 11, z / 11, 8) - 0.5),
    y = (x: number, z: number) => { const p = pool(x, z), low = 0.4 + 3.4 * smooth(1.02, 2.6, p) + 0.5 * (n01(x / 9, z / 9, 9) - 0.5) * smooth(1, 1.4, p); return Math.min(over(over(big(x, z) + 0.9 * (n01(x / 16, z / 16, 5) - 0.5), low, 4), (far(x, z) - 8) * smooth(60, 160, Math.hypot(x, z + 10)), 6), p > 1.5 ? 1e9 : Math.max(-2.6, (p - 1) * 7 + 200 * smooth(1.2, 1.5, p))); },
    band = caravan(way, y, 6, way.long - 4, { size: 1.5, apart: 9, men: 3, down: false, off: 0 }), eye: V3 = [-3, 2.3, 17.2], look: V3 = [-1.5, 10.5, -30],
    LAMPS = [...band.men, ...band.camels.filter((_, i) => i % 2 === 0)].map((e) => { const a = band.at(e, 1); return [a.x + 0.5, a.y + 2, a.z + 0.5] as V3; }), near = [...LAMPS].sort((a, b) => Math.hypot(a[0] - eye[0], a[2] - eye[2]) - Math.hypot(b[0] - eye[0], b[2] - eye[2])),
    TENTS: [number, number, number, number][] = [[37, -47, 4.2, 4.6], [45.5, -47, 3.2, 3.6], [13, -52, 2.8, 3.2]], PALMS: [number, number, number, number][] = [[29, -45, 15, 1], [51, -36, 17, 3], [55, -30, 12, 0], [44, -51, 10, 2], [-45, -39, 14, 1], [-51, -34, 10, 2], [-38, -44, 8.5, 4]];
  return { name: "The lanterns",
    stage: {
      camera: { at: eye, look, fov: 47 }, sun: { az: -80, el: 19, color: "#a4c2ff", power: 3.6, reach: 260, centre: [0, 30, -170] },
      sky: { top: "#0a1230", low: "#2c4668", stars: 1.1, galaxy: 1.5 }, ambient: { sky: "#4a68c4", ground: "#34365c", power: 0.6 },
      air: { color: "#263f72", density: 0.0008, base: 0, fall: 120, start: 60, sky: 0.08 },
      water: { level: 0, shallow: "#2b4a62", deep: "#0a1930", ripple: 0.35, size: 150, grade: 2, foam: 0, breeze: 0.45, rings: 0.12 },
      lamps: [{ at: [37, 2.6, -46], color: "#ff9a4a", power: 90, reach: 30 }, { at: near[0], color: "#ff9a4a", power: 40, reach: 22 }, { at: [30, 2.2, -8], color: "#ff9a4a", power: 30, reach: 24 }],
      ground: { y, far: 1900, fine: [90, 520, 2.4], grain: 0.3, colour: (x, z, h) => { const p = pool(x, z); return mix(mix(mix(PINK, RUST, 0.6 * smooth(0.4, 0.75, n01(x / 60, z / 60, 11))), PALE, 0.5 * smooth(0.5, 0.8, n01(x / 30, z / 80, 12))), hex("#8a8a64"), smooth(1.22, 1.02, p) * 0.7 * smooth(-0.4, 0.3, h)); },
        paint: (() => { const d = drawn({ wind: [0.9, -0.25], dark: "#cfc4d2", light: "#fffaf0", deep: 0.6 }), L = near.slice(0, 48); return { ...d, uniforms: { ...d.uniforms, lampP: { value: L.map((q) => q.map((v) => v)).flat() } }, decl: `uniform vec3 lampP[${L.length}]; ${d.decl}`, glow: `{ float s = 0.0; for (int i = 0; i < ${L.length}; i++) { vec3 q = lampP[i] - P; float r2 = dot(q, q); if (r2 < 400.0) s += max(0.0, dot(normalize(q), N) * 0.85 + 0.15) * 3.0 / (r2 + 1.6) * smoothstep(400.0, 60.0, r2); } e += vec3(1.0, 0.42, 0.13) * diffuseColor.rgb * s * 1.6; }` }; })() },
      grade: { exposure: 1.4, saturation: 0.98, contrast: 1.08, shadows: "#d6e0ff", lights: "#fff2dc", vignette: 0.34 }, bloom: 1.3, ao: 0.8,
      film: { secs: 12, camera: () => ({ at: eye, look }), wind: 0.25, blow: [0.95, -0.2] },
    },
    build(s) {
      TENTS.forEach(([x, z, w, h], i) => s.add(tent(60 + i, w, h), { at: [x, y(x, z) - 0.05, z], turn: 25 * i, tag: "tents" }));
      PALMS.forEach(([x, z, h, k], i) => s.model("painted-palm", 7 * k + i, { h, detail: 2 }, { x, z, y: Math.max(0.1, y(x, z)) - 0.2, turn: 63 * i, tag: "palms" }));
      const D = rng(9); for (let i = 0; i < 30; i++) { const a = D() * TAU, r = 1.0 + 0.12 * D(), x = -4 + Math.cos(a) * 58 * r, z = -15 + Math.sin(a) * 30.5 * r; if (x < 8 || (z > 0 && x < 26)) continue; s.model(["painted-palmetto", "painted-rosette", "painted-palmetto"][i % 3], i % 7, { detail: 1 }, { x, z, y: Math.max(0, y(x, z)) - 0.1, turn: D() * 360, scale: 0.4 + 0.5 * D(), tint: "#d8e0c8", tag: "reeds" }); }
    },
    flows: () => [...band.lives(), ...[[5, -46.6, 1.75, 1], [20.5, -46.8, -1.2, 3], [-9, -46.4, 1.35, 2]].map(([x, z, a, k], i) => beasts({ clips: CAMELS, make: camel(camelOf(LOOKS[k]), 1.5), tints: ["#ffffff"], sizes: [1.5], at: (): Now => ({ p: [x, y(x, z), z], go: norm([Math.sin(a), 0, Math.cos(a)]), clip: 1, u: i * 0.3 }) })), halos({ n: LAMPS.length, colour: "#ffb45c", at: (i) => ({ p: LAMPS[i], r: 0.75, k: 1.6 }) }), halos({ n: LAMPS.length, colour: "#ff8a3a", at: (i) => ({ p: LAMPS[i], r: 4.2, k: 0.1 }) }), halos({ n: TENTS.length, colour: "#ff8a3a", at: (i) => ({ p: [TENTS[i][0], 2.4, TENTS[i][1]], r: 9, k: 0.12 }) })],
    moving: walkers(band, { size: 1.5, lamp: true }) };
}

// ---- 3. The oasis, morning.
/** Houses of mud: thick walls that lean in, flat roofs with worn horns at the corners, beams that stand out, small dark windows. */
function house(seed: number, w: number, d: number, h: number): MeshData {
  const m = new Mesh("solid"), D = rng(seed), c = mix(hex("#cf9b6c"), hex("#e4bd8d"), D()), lean = 0.07 + 0.05 * D(), J = 6, K = 7, side = (q: 0 | 1 | 2 | 3) => { const L = q % 2 ? d : w, O = q % 2 ? w : d, dir: V3[] = [[1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, 0, 1]], u = dir[q], n: V3 = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]][q] as V3, ids: number[][] = [];
    for (let j = 0; j <= J; j++) ids.push(Array.from({ length: K + 1 }, (_, k) => { const v = j / J, s = (k / K - 0.5) * 2, k1 = 1 - lean * v, bump = 0.08 * (n01(k * 1.3 + seed, j * 1.1 + q * 9, 91) - 0.5), top = j === J ? 0.28 * smooth(0.7, 1, Math.abs(s)) * (h > 8 ? 2.6 : 1.8) : 0; return m.v([u[0] * s * (L / 2) * k1 + n[0] * (O / 2) * (k1 + bump), h * v + top, u[2] * s * (L / 2) * k1 + n[2] * (O / 2) * (k1 + bump)], tone(c, 0.86 + 0.2 * v + 0.16 * (n01(k + q * 7, j + seed, 92) - 0.5)), norm([n[0], 0.12, n[2]])); }));
    for (let j = 0; j < J; j++) for (let k = 0; k < K; k++) m.quad(ids[j][k], ids[j][k + 1], ids[j + 1][k + 1], ids[j + 1][k]);
    const put = (s: number, v: number, a: number, b: number, col: V3, out: number) => { const k1 = 1 - lean * v, o = add3([u[0] * s * (L / 2) * k1 + n[0] * ((O / 2) * k1 + out), h * v, u[2] * s * (L / 2) * k1 + n[2] * ((O / 2) * k1 + out)]), p = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([e, f]) => m.v([o[0] + u[0] * e, o[1] + f, o[2] + u[2] * e], col, n)); m.quad(p[0], p[1], p[2], p[3]); };
    for (let v = 2.2; v < h - 0.8; v += 2.7) for (let i = 0; i < Math.round(L / 2.6); i++) if (D() < 0.62) put(((i + 0.5) / Math.round(L / 2.6) - 0.5) * 1.6, v / h, 0.22 + 0.12 * D(), 0.36, hex("#3d2a24"), 0.09);
    if (q === 0) put(0.3 * (D() - 0.5), 1.05 / h, 0.55, 1.05, hex("#35506a"), 0.09);
    for (let i = 0; i < Math.round(L / 1.3); i++) { const s = ((i + 0.5) / Math.round(L / 1.3) - 0.5) * 1.7; put(s, (h - 0.55) / h, 0.09, 0.09, hex("#5a4030"), 0.42); } };
  for (const q of [0, 1, 2, 3] as const) side(q);
  const r = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) => m.v([a * (w / 2) * (1 - lean), h - 0.15, b * (d / 2) * (1 - lean)], tone(c, 1.04), [0, 1, 0])); m.quad(r[0], r[1], r[2], r[3]);
  return m.done();
}
const add3 = (a: V3): V3 => [a[0], a[1], a[2]];
function oasis(): View {
  const SUN = { az: 64, el: 22 }, ours = ridge({ line: [[-190, 30, 40], [-96, 52, 52], [-34, 62, 57.5], [4, 62, 59.5], [17, 50, 60], [26, 35, 59], [36, 18, 54], [46, -2, 43], [50, -24, 27]], left: 0.6, right: 0.5, foot: 420, arms: true }),
    TOPS: [number, number, number][] = [[-420, -200, 60], [-300, -280, 92], [-190, -330, 104], [-70, -372, 138], [26, -392, 158], [130, -372, 128], [260, -330, 92], [400, -240, 60]], wall = ridge({ line: TOPS }),
    big = star([TOPS, [[26, -392, 158], [-6, -334, 135], [30, -276, 110], [2, -222, 82], [34, -174, 50], [16, -132, 24], [30, -96, 6], [44, -76, 0]], [[-190, -330, 104], [-160, -268, 82], [-186, -210, 56], [-164, -164, 28], [-170, -140, 8]], [[260, -330, 92], [230, -268, 74], [252, -206, 48], [226, -150, 18]]], { slope: 0.62, foot: 200 }), far = rows(331, 260, 20, 80, 20),
    /** Under 1 in the lake: a sickle. */
    lake = (x: number, z: number) => { const a = Math.hypot((x - 6) / 62, (z + 106) / 42), b = Math.hypot((x - 12) / 48, (z + 130) / 31); return Math.max(a, 2.0 - b) + 0.09 * (n01(x / 12, z / 12, 8) - 0.5); },
    y = (x: number, z: number) => { const p = lake(x, z), floor = 0.9 + 3.4 * smooth(1.1, 2.2, p) + 1.6 * (n01(x / 30, z / 30, 9) - 0.5) + 5.5 * Math.exp(-(((x + 88) / 34) ** 2 + ((z + 96) / 30) ** 2)), g = floor, lip = 1.2 * (n01(x / 18, z / 18, 5) - 0.5); return Math.min(Math.max(-4, (p - 1) * 9 + 400 * smooth(1.4, 3.6, p)), over(over(over(ours.y(x, z) + lip, g, 5), big(x, z + 108) + 2.4 * (n01(x / 40, z / 40, 6) - 0.5) + 1.6 * (rows(77, 46, 0, 1, 60)(x, z) - 0.5), 7), (far(x, z) + 14) * smooth(330, 520, Math.hypot(x, z + 80)), 14)); },
    eye: V3 = [14, 65, 63.5], look: V3 = [0, 47, -40], TOWN: { x: number; z: number; w: number; d: number; h: number; t: number }[] = [];
  { const D = rng(15); for (let i = 0; i < 900 && TOWN.length < 26; i++) { const a = D() * TAU, r = 30 * Math.sqrt(D()), x = -92 + Math.cos(a) * r * 1.15, z = -92 + Math.sin(a) * r, k = 1 - r / 30, w = 6 + 4 * D(), d = 6 + 3 * D(); if (lake(x, z) < 1.25 || TOWN.some((q) => Math.hypot(q.x - x, q.z - z) < 0.62 * (q.w + w))) continue; TOWN.push({ x, z, w, d, h: 3.6 + 5 * k * D() + (TOWN.length === 2 ? 15 : TOWN.length === 6 ? 9 : 0), t: 18 * Math.round(3 * (D() - 0.5)) + 8 }); } }
  const crest = Array.from({ length: 240 }, (_, i) => { const q = wall.at(150 + i * 2.6); return [q.p[0], y(q.p[0], q.p[2] - 108) + 0.2, q.p[2] - 108] as V3; });
  return { name: "The green eye",
    stage: {
      camera: { at: eye, look, fov: 44 }, sun: { ...SUN, color: "#ffe2b4", power: 6.4, reach: 330, centre: [-10, 30, -150] },
      sky: { top: "#2478c0", low: "#d6ebec", glow: "#fff0cc", glowPower: 0.4, clouds: 0.1, cloudColor: "#ffffff", cloudShade: "#cdd6e2" }, ambient: { sky: "#6f98e4", ground: "#d89468", power: 1.3 },
      air: { color: "#c9cfdc", glow: "#ffe8c4", density: 0.0005, base: 0, fall: 160, start: 90, sky: 0.05 },
      water: { level: 0, shallow: "#6ad6b4", deep: "#138a8c", ripple: 0.4, size: 420, grade: 1.6, foam: 0, breeze: 0.8, rings: 0.05 },
      ground: { y, far: 2200, fine: [90, 560, 2.2], grain: 0.35, colour: (x, z, h, sl) => { const p = lake(x, z), sand = mix(mix(hex("#dda47a"), hex("#c98660"), smooth(0.35, 0.7, n01(x / 80, z / 80, 11))), hex("#eccba0"), 0.6 * smooth(0.5, 0.75, n01(x / 40, z / 110, 12)) + 0.25 * smooth(0.45, 0.2, sl)), green = smooth(1.75, 1.08, p + 0.5 * (n01(x / 9, z / 9, 13) - 0.5)) * smooth(9, 3, h), fields = green * smooth(0.5, 0.55, n01(Math.floor(x / 7) * 3.3, Math.floor(z / 5) * 5.1, 14)); return mix(mix(sand, hex("#8a9a48"), 0.85 * green), hex("#4f7a34"), 0.7 * fields); },
        paint: drawn({ wind: [0.4, -0.9], dark: "#c99a92", light: "#fff0d4" }) },
      grade: { exposure: 0.92, saturation: 1.1, contrast: 1.08, shadows: "#e2e6ff", lights: "#fff8ea", vignette: 0.26 }, bloom: 0.8,
      film: { secs: 12, camera: () => ({ at: eye, look }), wind: 0.5, blow: [0.5, -0.86] },
    },
    build(s) {
      for (const [i, [x, z, t]] of [[27.6, 32.4, 112], [25.4, 35.2, 100], [22.9, 39.2, 120]].entries()) s.model("walker", 11 + i, { detail: 2, gait: "stand", phase: 0.1, cloak: 1, pack: i % 2, lantern: 0, scarf: 1, coat: COATS[i], head: "hood", staff: i === 0 ? 1 : 0, look: -0.15 }, { x, z, turn: t, scale: 1.2, tag: "people" });
      TOWN.forEach((q, i) => s.add(house(80 + i, q.w, q.d, q.h), { at: [q.x, y(q.x, q.z) - 0.5, q.z], turn: q.t, tag: "town" }));
      const D = rng(33); for (let i = 0, n = 0; i < 6000 && n < 120; i++) { const x = lerp(-90, 90, D()), z = lerp(-160, -50, D()), p = lake(x, z); if (p < 1.03 || p > 1.5 || y(x, z) > 8 || D() > 1.5 - p + 0.5 * n01(x / 16, z / 16, 41) - 0.25 || TOWN.some((q) => Math.hypot(q.x - x, q.z - z) < 7)) continue; s.model("painted-palm", Math.floor(D() * 30), { h: 8 + 9 * D() ** 1.4, detail: Math.abs(z + 80) < 40 ? 2 : 1 }, { x, z, y: y(x, z) - 0.2, turn: D() * 360, tag: "palms" }); n++; }
    },
    flows: () => [beasts({ clips: CAMELS, make: camel(camelOf(LOOKS[0]), 1.25), tints: ["#ffffff"], sizes: [1.25], at: (): Now => ({ p: [31.6, y(31.6, 25.6), 25.6], go: norm([-0.75, 0, -0.65]), clip: 1, u: 0.2 }) }),
      flock({ way: along([{ p: [-90, 18, -70], w: 5 }, { p: [-40, 26, -78], w: 6 }, { p: [10, 30, -92], w: 6 }, { p: [52, 24, -84], w: 5 }, { p: [84, 30, -60], w: 6 }, { p: [120, 44, -40], w: 6 }]), n: 34, span: 84, head: 128, speed: 9, size: 1.35, back: "#ffffff", belly: "#eef0ea", floor: 4 }),
      streaming({ crest, go: [0.5, 0.05, 0.86], long: 60, rise: 12, light: "#ffe4b8", shade: "#e6c4a0", sun: sunOf(SUN.az, SUN.el), power: (i) => 0.4 * smooth(0, 30, i) * smooth(239, 200, i) })],
  };
}

const VIEWS: Record<string, () => View> = { rings, lanterns, oasis };
const scene = (view: string): Stage => { const v = (VIEWS[view] ?? rings)(); return { name: v.name, ...v.stage, build: v.build, flows: v.flows, moving: v.moving }; };
export default scene;
void halos; void ({} as MeshData);
