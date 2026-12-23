// Where one country becomes the next (the owner, 2026-12-23: the border "could probably use a bit more polish"): three wide pictures along the way (recipes/borders.md). A border is a place of its own, not two grounds faded into each
// other: something in the land makes the change (a stream, an edge, a height), outposts of either stand in the other, and the grounds meet in crisp tongues that follow the lie of the land.
//   --view=flowers  flower hills to golden plain, at a stream
//   --view=red      golden plain to red desert, at a broken edge
//   --view=snow     giant forest to snow, by height
import type { Cast, Stage, V3 } from "../stage";
import { grasses, type Live, type Tuft } from "../flow";
import { along, flock } from "../flock";
import { mist } from "../river";
import { bush } from "../trees";
import { MODELS } from "../../models/index";
import { Mesh, clamp, hex, lerp, mix, norm, rng, smooth, tone } from "../../models/mesh";
import type { MeshData } from "../../models/types";
import { vnoise } from "../../../vista/common";

const n01 = (x: number, z: number, k: number) => vnoise(x + 6000, z + 6000, k), TAU = Math.PI * 2;
interface View { stage: Omit<Stage, "build" | "name">; build: (s: Cast) => void; flows: (s: Cast) => Live[]; name: string }
const STRAW = hex("#e0b663"), PALE = hex("#efd592"), RUSTY = hex("#c08a48"), COATS = ["#b8321f", "#2f6c9c", "#d9a62c", "#4c7c40", "#7d2b5c"];
const gold = (x: number, z: number) => mix(mix(STRAW, PALE, smooth(0.45, 0.75, n01(x / 60, z / 34, 25))), RUSTY, 0.6 * smooth(0.55, 0.8, n01(x / 38 + 9, z / 24, 26)));
/** Tufts of grass (or of flowers), coloured by place; `null` leaves it bare. */
const tuftsOf = (eye: V3, g: Cast["ground"], pick: (x: number, z: number) => { c: V3; h: number; plume?: number } | null) => (seed: number, n: number, r0: number, r1: number, wide = 1.15): Tuft[] => { const R = rng(seed), out: Tuft[] = []; for (let i = 0; i < n * 4 && out.length < n; i++) { const a = lerp(-wide, wide, R()), r = Math.sqrt(lerp(r0 * r0, r1 * r1, R())), x = eye[0] + Math.sin(a) * r, z = eye[2] - Math.cos(a) * r, e = 0.6, q = pick(x, z); if (!q) continue; out.push({ p: [x, g(x, z), z], slope: [(g(x + e, z) - g(x - e, z)) / (2 * e), (g(x, z + e) - g(x, z - e)) / (2 * e)], h: q.h * (0.65 + 0.7 * n01(x / 9, z / 9, 6)), c: q.c.map((v) => v ** 2.2) as V3, plume: q.plume ?? 0 }); } return out; };
/** People and what they lead, going along a line of places. */
const walk = (s: Cast, list: [number, number, number][], y: (x: number, z: number) => number, k = 1.1) => list.forEach(([x, z, t], i) => s.model("walker", 41 + i, { detail: 2, gait: "walk", phase: (i * 0.37) % 1, cloak: 1, pack: i % 2, lantern: 0, scarf: 1, coat: COATS[i % 5], head: "hood", staff: i % 3 === 0 ? 1 : 0, look: 0.05 }, { x, z, y: y(x, z), turn: t, scale: k, tag: "people" }));

// ---- 1. Flower hills to golden plain.
/** A mill: a white tower that leans in, a cap of dark shingles, four sails of cloth on lattice. */
function mill(h: number): MeshData[] {
  const m = new Mesh("solid"), W = hex("#efe6d4"), D = hex("#5a4438"), C = hex("#d9c8a8"), N = 16, ring = (y: number, r: number, c: V3) => Array.from({ length: N }, (_, i) => { const a = (i / N) * TAU; return m.v([Math.cos(a) * r, y, Math.sin(a) * r], tone(c, 0.92 + 0.12 * n01(i, y, 3)), norm([Math.cos(a), 0.12, Math.sin(a)])); }), rows = [[0, 0.3], [0.3, 0.262], [0.62, 0.22], [0.74, 0.21]].map(([y, r]) => ring(y * h, r * h, W)), cap = [[0.74, 0.235], [0.86, 0.16], [0.93, 0.03]].map(([y, r]) => ring(y * h, r * h, D));
  for (const set of [rows, cap]) for (let j = 0; j < set.length - 1; j++) for (let i = 0; i < N; i++) m.quad(set[j][i], set[j][(i + 1) % N], set[j + 1][(i + 1) % N], set[j + 1][i]);
  const hub: V3 = [0, 0.8 * h, 0.27 * h], L = 0.62 * h; for (let k = 0; k < 4; k++) { const a = 0.45 + k * 1.5708, u: V3 = [Math.cos(a), Math.sin(a), 0], v: V3 = [-Math.sin(a), Math.cos(a), 0], P = (s: number, t: number): V3 => [hub[0] + u[0] * s * L + v[0] * t * h, hub[1] + u[1] * s * L + v[1] * t * h, hub[2]], q = (s0: number, s1: number, t0: number, t1: number, c: V3) => { const p = [P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1)].map((e) => m.v(e, c, [0, 0, 1])); m.quad(p[0], p[1], p[2], p[3]); }; q(0, 1, -0.01, 0.01, D); q(0.16, 0.98, 0.012, 0.105, C); for (let i = 0; i < 9; i++) q(0.16 + i * 0.1, 0.172 + i * 0.1, 0.0, 0.11, D); }
  for (const [y, x] of [[0.42, 0], [0.12, 0.03]]) { const w = 0.035 * h, r = 0.3 * h * (1 - 0.32 * y) + 0.03, p = [[-w, 0], [w, 0], [w, 2.4 * w], [-w, 2.4 * w]].map(([a, b]) => m.v([a + x * h, y * h + b, r], hex("#3a3034"), [0, 0, 1])); m.quad(p[0], p[1], p[2], p[3]); }
  return [m.done()];
}
function flowers(): View {
  const eye: V3 = [6, 27, 74], look: V3 = [2, 8, -60], stream = (z: number) => 8 + 20 * Math.sin(z / 46 + 0.4) + 7 * Math.sin(z / 17) - 0.1 * z, path = (x: number) => 6 - 20 * Math.sin(x / 74 + 0.5) + 6 * Math.sin(x / 23) - 0.04 * x,
    hills = (x: number, z: number) => { const k = smooth(60, -110, x + 0.16 * z); return k * (13 * Math.sin(x / 40 + 0.6 * Math.sin(z / 58)) * Math.cos(z / 66 + 0.5) + 15 + 5 * (n01(x / 46, z / 46, 3) - 0.5)) + (1 - k) * (2.6 * (n01(x / 90, z / 90, 4) - 0.5) + 2.2) + smooth(420, 1300, Math.hypot(x, z)) * lerp(150, 60, smooth(-300, 300, x)) * n01(x / 330, z / 330, 5); },
    y = (x: number, z: number) => { const d = Math.abs(x - stream(z)); return lerp(-1.6, hills(x, z), smooth(3, 26, d) * 0.999) + 0.3 * (n01(x / 9, z / 9, 7) - 0.5) - 0.22 * smooth(1.5, 0.6, Math.abs(z - path(x))); },
    /** How far into the plain a place is (under 0.5: flowers): by how far along we are, but the crests dry first and the hollows last, and in tongues and islands. */
    into = (x: number, z: number) => 0.5 + (x + 0.12 * z - 14) / 175 + 0.02 * (hills(x, z) - 6) + 0.62 * (n01(x / 42, z / 30, 8) - 0.5) + 0.3 * (n01(x / 11, z / 9, 9) - 0.5);
  const RED = hex("#c8523c"), LAV = hex("#9b8cc4"), MUS = hex("#dcc060"), GRN = hex("#8aa25a"), FRESH = hex("#6a8c48"), WHITE = hex("#e8e2d0");
  const field = (x: number, z: number): { c: V3; flower: boolean } => { // bands that go round the hills, a kind to each, green between
      const b = (hills(x, z) * 0.75 + x * 0.075 + z * 0.02 + 3 * n01(x / 40, z / 40, 10)) / 4.1, i = Math.floor(b), f = b - i, kind = ((i * 7) % 5 + 5) % 5, on = f > 0.16 && f < 0.92 && kind !== 4; const thick = n01(x / 7, z / 5, 20) + 0.5 * (n01(x / 1.3, z / 1.3, 21) - 0.5); return on && thick > 0.3 ? { c: mix(tone([RED, LAV, x < -46 - 0.3 * z ? MUS : WHITE, LAV][kind], 0.86 + 0.28 * n01(x / 3, z / 3, 12)), GRN, 0.35 * smooth(0.55, 0.3, thick)), flower: true } : { c: mix(GRN, FRESH, n01(x / 8, z / 8, 13)), flower: false }; },
    at = (x: number, z: number): { c: V3; kind: "flower" | "green" | "gold" } => { const v = into(x, z), wet = smooth(17, 7, Math.abs(x - stream(z))); if (wet > 0.5 + 0.5 * (n01(x / 5, z / 5, 14) - 0.5)) return { c: mix(FRESH, GRN, n01(x / 6, z / 6, 15)), kind: "green" }; if (v < 0.5) { const q = field(x, z); return { c: v > 0.4 && !q.flower ? mix(q.c, STRAW, 0.5) : q.c, kind: q.flower ? "flower" : "green" }; }
      // (the last flowers: poppies in drifts, fewer and fewer)
      if (v < 1.15 && n01(x / 6.5, z / 5, 16) > 0.5 + 0.75 * (v - 0.5) && n01(x / 1.5, z / 1.5, 17) > 0.42) return { c: RED, kind: "flower" }; return { c: gold(x, z), kind: "gold" }; };
  return { name: "Flower hills to golden plain",
    stage: {
      camera: { at: eye, look, fov: 38 }, sun: { az: -62, el: 21, color: "#ffdca6", power: 6, reach: 210, centre: [0, 0, -20] },
      sky: { top: "#2f78cc", low: "#dcecf0", glow: "#ffe6b0", glowPower: 0.5, clouds: 0.2, cloudColor: "#ffffff", cloudShade: "#c4c8dc" }, ambient: { sky: "#8aaeea", ground: "#a8a060", power: 1.35 },
      air: { color: "#c4d0dc", glow: "#ffe4b0", density: 0.0006, base: 0, fall: 90, start: 70, sky: 0.06 },
      water: { level: -0.7, shallow: "#5f9a94", deep: "#2a5a6c", ripple: 0.4, size: 420, foam: 0, breeze: 0.6 },
      ground: { y, far: 2600, sheen: 0.5, grain: 0.6, fine: [90, 480, 2.1], colour: (x, z) => { const r = Math.hypot(x, z), d = Math.abs(z - path(x)); if (d < 1.25 && r < 340) return mix(hex("#cdb084"), hex("#b8956a"), n01(x / 2, z / 2, 18)); if (r > 420) return mix(at(x, z).c, mix(hex("#8ea688"), hex("#d0b888"), smooth(-120, 160, x)), smooth(420, 900, r) * 0.8); return at(x, z).c; } },
      grade: { exposure: 0.95, saturation: 1.05, contrast: 1.06, shadows: "#e4eaff", lights: "#fff8ea", vignette: 0.22 }, bloom: 0.7,
      film: { secs: 12, camera: () => ({ at: eye, look }), wind: 0.6, blow: [0.95, 0.2] },
    },
    build(s) {
      const R = rng(14);
      s.add(mill(17), { at: [-68, y(-68, -58) - 0.4, -58], turn: 28, tag: "mill" }); s.add(mill(15), { at: [-214, y(-214, -190) - 0.4, -190], turn: 40, tag: "mill" });
      // along the water: poplars and willows on the flowers' side, thinning out; the last of the green
      for (let i = 0; i < 34; i++) { const z = lerp(52, -330, (i + 0.8 * R()) / 34) + 2 * R(), side = R() < 0.6 ? -1 : 1, x = stream(z) + side * (7.5 + 5 * R()); if (n01(z / 26, side, 19) < 0.4 || Math.abs(z - path(x)) < 7 || z > 24) continue; const k = R() < 0.5 ? "painted-poplar" : R() < 0.6 ? "painted-willow" : "painted-olive"; s.model(k, i, { h: (k === "painted-poplar" ? 13 : 8) * (0.7 + 0.6 * R()), detail: z > -90 ? 2 : 1 }, { x, z, turn: R() * 360, tag: "stream trees" }); }
      for (let i = 0; i < 40; i++) { const z = lerp(40, -220, R()), side = R() < 0.5 ? -1 : 1, x = stream(z) + side * (4.6 + 3.5 * R()); if (Math.abs(z - path(x)) < 5) continue; for (const m of bush(i + 60, 1.6 + 2 * R(), [["#4a6a30", "#6f8f42", "#94a85a"], ["#5a6a3a", "#86904e", "#b0a860"]][i % 2], 70)) s.add(m, { at: [x, y(x, z) - 0.15, z], turn: R() * 360, tag: "bushes" }); }
      // outposts of the plain: an umbrella tree and a heap of granite, the nearer ones small; and of the hills: a round green tree or two that stand alone in the gold
      for (const [k, x, z, h, d] of [["painted-acacia", 92, -52, 13, 2], ["painted-acacia", 176, -150, 15, 1], ["painted-acacia", 58, -128, 8, 1], ["painted-acacia", 240, -90, 14, 1], ["painted-oak", 62, 6, 9, 2], ["painted-oak", -34, -112, 12, 1], ["painted-oak", -120, -36, 11, 1], ["painted-oak", -108, -142, 13, 1]] as const) s.model(k, Math.round(x + 300), { h, detail: d }, { x, z, turn: x * 7, tag: "trees" });
      for (const [x, z, k] of [[118, -96, 1.6], [124, -92, 1.0], [112, -90, 0.8], [46, -34, 0.45], [210, -210, 2.6], [220, -204, 1.7]]) s.model("painted-boulder-granite", Math.round(x), { detail: 2 }, { x, z, scale: 3.4 * k, turn: x * 11, tag: "granite" });
      // a bridge of flat stones, and the party just over it
      const bx = stream(path(12)); for (let i = -5; i <= 5; i++) { const x = bx + i * 1.7, z = path(x); s.model("painted-slab-limestone", 50 + i, { detail: 2 }, { x, z, y: 0.15 + 0.35 * Math.cos(i / 4), scale: 1.5, turn: 90 * i, tag: "bridge" }); }
      walk(s, [[34, path(34), -10], [30.6, path(30.6), -10], [27.6, path(27.6), -10], [22.4, path(22.4), -10]], y, 1.6);
    },
    flows: (s) => { const T = tuftsOf(eye, s.ground, (x, z) => { if (Math.abs(z - path(x)) < 1.5 || Math.abs(x - stream(z)) < 4.4) return null; const q = at(x, z); return { c: q.c, h: q.kind === "gold" ? 0.8 : q.kind === "flower" ? 0.6 : 0.5, plume: q.kind === "gold" ? 0.5 * Math.max(0, n01(x / 13, z / 10, 5) * 1.7 - 0.7) : 0 }; }); return [grasses(T(2, 9000, 20, 90), { blades: 9, seg: 3, wide: 0.6, seed: 2, thick: 0.026, shadow: false }), grasses(T(3, 17000, 86, 260), { blades: 6, seg: 2, wide: 1.5, seed: 3, thick: 0.04, shadow: false }),
      flock({ way: along([{ p: [-60, 22, -40], w: 5 }, { p: [-10, 26, -60], w: 6 }, { p: [40, 24, -50], w: 6 }, { p: [90, 28, -70], w: 6 }]), n: 24, span: 60, head: 104, speed: 8, size: 0.9, back: "#2c3040", belly: "#d8d0c0", floor: 4 })]; } };
}

// ---- 2. Golden plain to red desert: the plain breaks off.
function red(): View {
  const HIGH = 46, eye: V3 = [-32, HIGH + 19, 80], look: V3 = [24, HIGH - 20, -70], SUN = { az: 66, el: 17 },
    /** The edge, by how far off we look: it winds, with bays where water comes over it. + is out over the desert (m). */
    out = (x: number, z: number) => x - (-7 - 0.34 * (z + 20) * 0.9 + 26 * Math.sin(z / 52 + 0.8) + 11 * Math.sin(z / 21) + 9 * (n01(x / 14, z / 14, 51) - 0.5) + 22 * (n01(x / 44, z / 44, 52) - 0.5)),
    /** Pieces of the plain that were left standing out there, smaller the farther: x, z, half across, and how much of its height each has kept. */
    LEFT: [number, number, number, number][] = [[98, -74, 21, 0.97], [150, -150, 17, 0.9], [92, -178, 11, 0.8], [236, -120, 13, 0.72], [214, -262, 26, 0.86], [330, -230, 12, 0.6], [140, -330, 20, 0.8], [420, -420, 30, 0.66], [300, -480, 24, 0.7], [560, -330, 16, 0.42]],
    top = (x: number, z: number) => HIGH + 1.8 * (n01(x / 70, z / 70, 53) - 0.5) + 0.3 * (n01(x / 9, z / 9, 54) - 0.5), floor = (x: number, z: number) => 2.4 * (n01(x / 60, z / 60, 55) - 0.5) + 0.8 * (n01(x / 14, z / 20, 56) - 0.5) + smooth(700, 1700, Math.hypot(x, z)) * 120 * Math.max(0, n01(x / 380, z / 380, 57) - 0.35),
    /** Down from the edge: a wall in two steps, then a skirt of rubble. `d`: metres out from the edge. */
    fall = (d: number, H: number) => (d < 0 ? 1 : d < 34 ? Math.max(0, 1 - 0.4 * smooth(0, 3.2, d) - 0.1 * smooth(3, 8, d) - 0.24 * smooth(8, 11, d) - 0.26 * smooth(9, 34, d) ** 0.8) : 0) * H,
    y = (x: number, z: number) => { const f = floor(x, z), d = out(x, z); let h = f + fall(d, top(x, z) - f); for (const [px, pz, r, k] of LEFT) { const e = Math.hypot(x - px, (z - pz) * 1.15) + 0.55 * r * (n01(x / (r * 0.7), z / (r * 0.7), 58) - 0.5) + 2.5 * (n01(x / 5, z / 5, 59) - 0.5) - r * 0.7; h = Math.max(h, f + fall(e * (18 / r), HIGH * k)); } return h; },
    grassy = (x: number, z: number, h: number) => { const d = out(x, z), onTop = smooth(HIGH * 0.8, HIGH * 0.93, h); // (thinner toward the edge, in tongues; on the pieces left standing there is still some)
      return onTop * (0.62 + 0.75 * smooth(4, -46, d) + 0.7 * (n01(x / 13, z / 13, 60) - 0.5) + 0.35 * (n01(x / 4, z / 4, 61) - 0.5) - (d > 0 ? 0.12 : 0)); };
  const EARTH = hex("#c4603c"), SAND = hex("#d98a5a"), DEEPR = hex("#9c4430");
  return { name: "Golden plain to red desert",
    stage: {
      camera: { at: eye, look, fov: 38 }, sun: { ...SUN, color: "#ffc68c", power: 6.6, reach: 240, centre: [60, 10, -70] },
      sky: { top: "#3a78c4", low: "#f6d8bc", glow: "#ffdca4", glowPower: 0.7, clouds: 0.18, cloudColor: "#fff2e0", cloudShade: "#c8a8b4" }, ambient: { sky: "#84a0e4", ground: "#c07858", power: 1.3 },
      air: { color: "#d4b4b0", glow: "#ffd8a4", density: 0.0007, base: 0, fall: 90, start: 90, sky: 0.08 },
      ground: { y, far: 3200, sheen: 0.5, grain: 0.7, fine: [50, 520, 1.6], beds: { colours: ["#b8583a", "#d07a4e", "#a04630", "#e0a070", "#c06844", "#8c3e30"], thick: 2.6, from: 0.3, reach: 1400, wild: true },
        colour: (x, z, h) => { if (h > HIGH * 0.72 && Math.hypot(x, z) < 1500) { const g = grassy(x, z, h); return g > 0.5 ? gold(x, z) : mix(EARTH, SAND, n01(x / 6, z / 6, 62)); } const c = mix(mix(EARTH, SAND, smooth(0.35, 0.7, n01(x / 40, z / 26, 63))), DEEPR, 0.6 * smooth(0.6, 0.85, n01(x / 22, z / 60, 64))), wash = smooth(0.05, 0.0, Math.abs(n01(x / 90 + 0.15 * n01(x / 20, z / 20, 65), z / 130, 66) - 0.5)); return mix(c, hex("#e8b488"), 0.7 * wash); } },
      grade: { exposure: 0.95, saturation: 1.03, contrast: 1.07, shadows: "#e2e4ff", lights: "#fff6e6", vignette: 0.24 }, bloom: 0.75,
      film: { secs: 12, camera: () => ({ at: eye, look }), wind: 0.6, blow: [0.95, 0.2] },
    },
    build(s) {
      const R = rng(17);
      // the plain's last trees stand back from the edge, and one hangs on at it; one more has kept its place on a piece that was left
      for (const [x, z, h, d] of [[-66, -4, 14, 2], [-46, -70, 11, 2], [-96, -110, 14, 1], [-60, -170, 13, 1], [97, -76, 9, 2], [212, -262, 10, 1]] as const) s.model("painted-acacia", Math.round(x + 200), { h, detail: d }, { x, z, turn: x * 9, tag: "trees" });
      // down there things keep to the washes: grey scrub in short lines, and now and then a column of cactus's height, a dead tree; nothing on the open floor
      for (let i = 0, n = 0; i < 4000 && n < 70; i++) { const x = lerp(20, 420, R()), z = lerp(30, -430, R()), w = Math.abs(n01(x / 90 + 0.15 * n01(x / 20, z / 20, 65), z / 130, 66) - 0.5); if (w > 0.045 || w < 0.012 || y(x, z) > 5 || n01(x / 30, z / 30, 67) < 0.45) continue; for (const m of bush(i % 50, 2 + 3 * R(), [["#7a7a4c", "#98945c", "#b4aa74"], ["#6c7450", "#8a9068", "#a8a880"]][i % 2], 200)) s.add(m, { at: [x, y(x, z) - 0.2, z], turn: R() * 360, scale: [1.3, 0.75, 1], tag: "scrub" }); n++; }
      for (const [x, z, k] of [[62, -22, 1.5], [66, -28, 0.9], [120, -40, 1.2], [58, -110, 1.8], [180, -90, 1.4], [52, -26, 0.6]]) s.model("painted-boulder-sandstone", Math.round(x), { detail: 2 }, { x, z, scale: 3 * k, turn: x * 11, tint: "#e08a68", tag: "stones" });
      // the way down goes by a bay; four of them have stopped where one first sees it all
      const rim = (z: number) => { let x = -80; while (out(x, z) < 0 && x < 60) x += 0.25; return x; }, ex = rim(20); walk(s, [[ex - 8, 22, 12], [ex - 11.6, 23.4, 14], [ex - 15, 25, 16]], y, 1.5); s.model("walker", 60, { detail: 2, gait: "stand", phase: 0.1, cloak: 1, pack: 1, lantern: 0, scarf: 1, coat: "#b8321f", head: "hood", staff: 1, look: -0.1 }, { x: ex - 2.6, z: 20, y: y(ex - 2.6, 20), turn: 20, scale: 1.5, tag: "people" });
    },
    flows: (s) => { const T = tuftsOf(eye, s.ground, (x, z) => { const h = y(x, z); if (h < HIGH * 0.8) return null; const g = grassy(x, z, h); if (g < 0.5) return n01(x * 1.7, z * 1.7, 68) > 0.8 && g > 0.3 ? { c: RUSTY, h: 0.6 } : null; return { c: gold(x, z), h: 0.45 + 0.45 * smooth(0.5, 1, g), plume: 0.5 * Math.max(0, n01(x / 13, z / 10, 5) * 1.7 - 0.7) }; }); return [grasses(T(2, 9000, 8, 80), { blades: 11, seg: 3, wide: 0.62, seed: 2, thick: 0.017, shadow: false }), grasses(T(3, 14000, 76, 250), { blades: 6, seg: 2, wide: 1.5, seed: 3, thick: 0.04, shadow: false }),
      flock({ way: along([{ p: [30, 58, -30], w: 6 }, { p: [66, 62, -60], w: 7 }, { p: [80, 66, -110], w: 7 }, { p: [50, 70, -150], w: 7 }]), n: 9, span: 80, head: 110, speed: 6, size: 2, back: "#2a2028", belly: "#8a5a48", floor: 20 })]; } };
}

// ---- 3. Giant forest to snow: by height.
/** Snow on whatever of a tree faces up; the more, the higher it stands. */
const snowed = (d: MeshData | MeshData[], k: number, seed: number): MeshData[] => [d].flat().map((m) => (m.normals && k > 0.02 ? { ...m, colors: Float32Array.from(m.colors, (v, i) => { const q = Math.floor(i / 3) * 3, up = m.normals![q + 1] + 0.5 * (n01(m.positions[q] * 0.8 + seed, m.positions[q + 2] * 0.8 + m.positions[q + 1] * 0.6, 71) - 0.5), w = smooth(1.05 - 0.95 * k, 1.25 - 0.95 * k, up); return lerp(Math.min(1, v * [1.5, 1.6, 1.3][i % 3]), [0.9, 0.93, 0.98][i % 3], w); }) } : { ...m, colors: Float32Array.from(m.colors, (v, i) => Math.min(1, v * [1.5, 1.6, 1.3][i % 3])) }));
function snow(): View {
  const eye: V3 = [-24, 50, 128], look: V3 = [14, 27, -50], SUN = { az: 84, el: 23 }, brook = (x: number) => 14 - 18 * Math.sin(x / 50 + 0.9) - 8 * Math.sin(x / 21) - 0.12 * x,
    rise = (x: number, z: number) => 56 * smooth(-90, 190, x - 0.14 * z) + 40 * smooth(-40, -330, z) * smooth(-150, 120, x) + 0.10 * Math.max(0, -z - 40),
    peak = (x: number, z: number) => { const r = Math.hypot(x, z); return smooth(420, 1050, r) * smooth(-460, 60, x) * (1 - 0.55 * smooth(100, 700, x)) * (560 * (1 - Math.abs(n01((x + 90) / 330, z / 330, 72) - 0.5) * 2) ** 1.6 + 130 * (1 - Math.abs(n01(x / 90, z / 90, 73) - 0.5) * 2) - 60); },
    y = (x: number, z: number) => { const d = Math.abs(z - brook(x)); return rise(x, z) + (5 * (n01(x / 30, z / 30, 74) - 0.5) + 1.4 * (n01(x / 8, z / 8, 75) - 0.5)) * smooth(2, 12, d) - 2.2 * smooth(9, 2.5, d) + peak(x, z); },
    /** How much snow (over 0.5: it lies): by height; hollows and the shade of the wood keep it, the brook and open ground facing the sun lose it. */
    white = (x: number, z: number) => 0.5 + (rise(x, z) - 27) / 40 + 0.95 * (n01(x / 24, z / 17, 76) - 0.5) + 0.4 * (n01(x / 7, z / 5, 77) - 0.5) - 0.35 * smooth(9, 3, Math.abs(z - brook(x)));
  const MOSS = hex("#7a9c48"), DARKM = hex("#55803e"), NEEDLE = hex("#a0744c"), SNOW = hex("#eef3fb"), HEATH = hex("#8a6a4c");
  const TREES: { x: number; z: number; h: number; k: number; i: number }[] = []; { const R = rng(23); for (let i = 0; i < 9000 && TREES.length < 190; i++) { const x = lerp(-190, 230, R()), z = lerp(52, -300, R() ** 1.2), up = rise(x, z), w = clamp((up - 4) / 56), h = lerp(56, 7, w ** 0.75) * (0.72 + 0.5 * R()); // (giants below; then smaller and farther apart, in clumps; at last single ones)
      if (Math.abs(z - brook(x)) < 7 || (x > -70 && x < 60 && z > 34) || R() < smooth(0.35, 1, w) * (n01(x / 28, z / 28, 78) < 0.55 ? 0.97 : 0.45) || TREES.some((q) => Math.hypot(q.x - x, q.z - z) < 0.13 * (q.h + h) + 3)) continue; TREES.push({ x, z, h, k: smooth(0.32, 0.72, white(x, z) + 0.1), i }); } }
  return { name: "Giant forest to snow",
    stage: {
      camera: { at: eye, look, fov: 40 }, sun: { ...SUN, color: "#ffd6a0", power: 6, reach: 190, centre: [0, 20, -50] },
      sky: { top: "#3a70bc", low: "#ecdcd0", glow: "#ffe0b0", glowPower: 0.6, clouds: 0.14, cloudColor: "#ffffff", cloudShade: "#c4c0d4" }, ambient: { sky: "#9ab0e4", ground: "#8a9a78", power: 1.5 },
      air: { color: "#bccad8", glow: "#ffe2b4", density: 0.0017, base: 0, fall: 26, start: 60, sky: 0.05, shafts: 0.0016 },
      water: { level: -40, shallow: "#4a7a78", deep: "#1c3c48", ripple: 0.7, size: 460, foam: 0.3, at: (x, z) => rise(x, brook(x)) - 1.1 - 60 * smooth(8, 14, Math.abs(z - brook(x))), river: { v: [-2.2, 0.4], white: (x) => smooth(-10, 60, x) * 0.22 } },
      ground: { y, far: 2600, grain: 0.22, fine: [80, 500, 2.2], beds: { colours: ["#5c6070", "#737686", "#4c5060", "#8a8c98"], thick: 6, from: 0.5, reach: 1600, wild: true },
        colour: (x, z, h, sl) => { const r = Math.hypot(x, z); if (r > 420) return mix(hex("#5c6474"), SNOW, smooth(1.5, 0.7, sl) * smooth(40, 150, h)); const lie = smooth(0.46, 0.54, white(x, z)); if (lie > 0.99) return SNOW; const w = clamp((rise(x, z) - 6) / 30), c = mix(mix(MOSS, DARKM, n01(x / 9, z / 9, 79)), NEEDLE, smooth(0.55, 0.75, n01(x / 13, z / 13, 80))); return mix(mix(c, mix(HEATH, hex("#a08a5a"), n01(x / 7, z / 7, 81)), w), SNOW, lie); },
        // (its edge is drawn finer than the ground's mesh)
        paint: { colour: "{ float w = smoothstep(0.36, 0.52, c.b + 0.12 * (vn(P.xz * 1.1) - 0.5) + 0.06 * (vn(P.xz * 3.7) - 0.5)); c = mix(c * mix(vec3(1.0), vec3(0.75, 0.7, 0.6), smoothstep(0.08, 0.3, c.b)), vec3(0.85, 0.89, 0.965), w); }" } },
      grade: { exposure: 0.98, saturation: 1.05, contrast: 1.07, shadows: "#e0eaff", lights: "#fff6e6", vignette: 0.26 }, bloom: 0.8,
      film: { secs: 12, camera: () => ({ at: eye, look }), wind: 0.4, blow: [0.9, 0.2] },
    },
    build(s) {
      const R = rng(29);
      for (const t of TREES) { const d = Math.hypot(t.x - eye[0], t.z - eye[2]), kind = t.i % 4 === 0 ? "painted-fir" : "painted-spruce", hh = Math.min(34, t.h); for (const m of snowed(MODELS[kind](t.i % 40, { h: hh, detail: d < 170 ? 2 : d < 260 ? 1 : 0 }), t.k, t.i)) s.add(m, { at: [t.x, y(t.x, t.z) - 0.4, t.z], scale: t.h / hh, turn: t.i * 37, tag: "trees", shadow: d < 360 }); }
      // under the giants fern; higher, heath; at the border things that lie: grey trunks and stones, each with its cap of snow
      for (let i = 0; i < 150; i++) { const x = lerp(-120, 20, R()), z = lerp(56, -90, R()); if (white(x, z) > 0.45 || Math.abs(z - brook(x)) < 4) continue; s.model("fern", i % 9, { detail: 1 }, { x, z, scale: 1.6 + 1.2 * R(), turn: R() * 360, tag: "fern" }); }
      for (const [x, z, k] of [[22, 34, 1], [40, 8, 1.4], [58, 30, 0.8], [30, -20, 1.2], [84, -10, 1.6], [-14, 30, 0.8], [66, -44, 1.3]]) for (const m of snowed(MODELS["painted-boulder-granite"](Math.round(x + 90), { detail: 2 }), smooth(0.3, 0.6, white(x, z)), x)) s.add(m, { at: [x, y(x, z) - 0.4 * k, z], scale: 2.6 * k, turn: x * 9, tag: "stones" });
      for (const [x, z, t, L] of [[34, 22, 30, 11], [8, 2, -20, 14]]) s.model("log", x, { length: L, girth: 0.6, roots: 1, detail: 2 }, { x, z, turn: t, tag: "logs" });
      // a stag with his foot on the first snow
      s.model("deer", 3, { sex: "stag", gait: "alert", detail: 2 }, { x: 30, z: 66, turn: 14, scale: 2.1, tag: "stag" }); for (const [x, z, t] of [[21, 68, 10], [17, 64, 24]]) s.model("deer", 5 + x, { sex: "hind", gait: "stand", detail: 2 }, { x, z, turn: t, scale: 1.8, tag: "stag" });
      walk(s, [[58, 50, 16], [53.6, 51.2, 16], [49, 52.4, 16], [44.6, 54, 18]], y, 1.8);
    },
    flows: () => { const R = rng(7); return [mist({ from: Array.from({ length: 60 }, () => { const x = lerp(-200, 10, R()), z = lerp(0, -260, R()); return { at: [x, y(x, z) + 5 + 9 * R(), z] as V3, every: 2.4, size: 16 + 12 * R(), rise: 1.5, go: [6, 0] as [number, number], strength: 0.16 }; }), dark: "#a8bccc", bright: "#fff0d8", light: (p) => smooth(0, 40, p[1]), life: 9, most: 400 })]; } };
}

const VIEWS: Record<string, () => View> = { flowers, red, snow };
const scene = (view: string): Stage => { const v = (VIEWS[view] ?? flowers)(); return { name: v.name, ...v.stage, build: v.build, flows: v.flows }; };
export default scene;
void clamp; void mist; void MODELS;
