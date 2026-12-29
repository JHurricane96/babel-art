// The golden plains (the owner, 2026-12-23: the bushes there "look like tiny trees and they look copy pasted"): what stands on a wide gold plain, and how (recipes/plains.md).
//   --view=islands  evening: heaps of granite with their trees, like islands, and nothing between them but grass and a river of animals
//   --view=fire     dusk: a line of fire goes over the plain, the animals before it and birds in its smoke
import type { Cast, Stage, V3 } from "../stage";
import { CLIPS, FLANK, beasts, oryx, type Now } from "../beasts";
import { dust, grasses, type Live, type Tuft } from "../flow";
import { along, flock } from "../flock";
import { fireline } from "../flames";
import { mist } from "../river";
import { bush } from "../trees";
import { MODELS } from "../../models/index";
import { Mesh, clamp, hex, lerp, mix, norm, rng, smooth, tone } from "../../models/mesh";
import type { MeshData } from "../../models/types";
import { vnoise } from "../../../vista/common";

const n01 = (x: number, z: number, k: number) => vnoise(x + 6000, z + 6000, k), TAU = Math.PI * 2;
interface View { stage: Omit<Stage, "build" | "name">; build: (s: Cast) => void; flows: (s: Cast) => Live[]; name: string }
const STRAW = hex("#e0b663"), PALE = hex("#efd592"), RUSTY = hex("#c08a48"), GREEN = hex("#8b9a48"), DEEPG = hex("#5f7a38");

/** A boulder of old granite: round, a little flattened, split here and there, dark streaks down its sides, warm where the sun has baked it. */
function boulder(seed: number, r: V3, fine = 26): MeshData {
  const m = new Mesh("solid"), R = rng(seed), J = Math.round(fine * 0.6), cut = Array.from({ length: 7 }, (_, i) => { const a = i * 2.4 + R(), e = (R() - 0.35) * 1.1; return { n: norm([Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)] as V3), d: 0.62 + 0.24 * R() }; }), A = hex("#c79a74"), B = hex("#a98a7a"), D = hex("#5f5250"), ids: number[][] = [];
  const at = (t: number, a: number): V3 => { let d: V3 = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)], k = 0.92 + 0.22 * (n01(d[0] * 1.6 + seed * 3, d[2] * 1.6 + d[1] * 1.3, 11) - 0.5) + 0.06 * (n01(d[0] * 5 + seed, d[2] * 5 + d[1] * 4, 12) - 0.5); for (const c of cut) { const q = d[0] * c.n[0] + d[1] * c.n[1] + d[2] * c.n[2]; if (q * k > c.d) k = lerp(k, c.d / q, 0.9); } return [d[0] * k * r[0], d[1] * k * r[1], d[2] * k * r[2]]; };
  for (let j = 0; j <= J; j++) ids.push(Array.from({ length: fine }, (_, i) => { const t = 0.02 + (j / J) * 2.35, a = (i / fine) * TAU, p = at(t, a), u = at(t + 0.03, a), w = at(t, a + 0.03), e: V3 = [u[0] - p[0], u[1] - p[1], u[2] - p[2]], f: V3 = [w[0] - p[0], w[1] - p[1], w[2] - p[2]], n = norm([f[1] * e[2] - f[2] * e[1], f[2] * e[0] - f[0] * e[2], f[0] * e[1] - f[1] * e[0]]); const N: V3 = n[0] * p[0] + n[1] * p[1] + n[2] * p[2] < 0 ? [-n[0], -n[1], -n[2]] : n, run = smooth(0.55, 0.75, n01(a * 5 + seed, t * 0.5, 13)) * smooth(0.5, 1.1, t); return m.v(p, tone(mix(mix(A, B, n01(p[0] * 0.3 + seed, p[2] * 0.3 + p[1] * 0.4, 14)), D, 0.55 * run), 0.9 + 0.25 * n01(p[0] * 1.4, p[1] * 1.4 + p[2], 15)), N); }));
  for (let j = 0; j < J; j++) for (let i = 0; i < fine; i++) m.quad(ids[j][i], ids[j][(i + 1) % fine], ids[j + 1][(i + 1) % fine], ids[j + 1][i]);
  return m.done();
}
/** A thicket: shrubs that have grown into one mass, high in its middle and down to the grass at its rim, of several greens; dry sticks and a small tree may stand out of it. */
function thicket(s: Cast, x: number, z: number, size: number, seed: number, o: { long?: number; turn?: number; tree?: string; dist?: number; y?: number } = {}) {
  const R = rng(seed), n = Math.round(4 + size * 0.9), long = o.long ?? 1.5, c = Math.cos(o.turn ?? 0), q = Math.sin(o.turn ?? 0), G = [["#4d5b2e", "#6d7a3c", "#8f9448"], ["#5d6a45", "#7f8a5c", "#a0a474"], ["#6b5a2c", "#937a3a", "#b89a4c"], ["#3f5230", "#58703a", "#7c8c46"]], d0 = o.dist ?? s.dist(x, z);
  for (let i = 0; i < n; i++) { const a = R() * TAU, r = i ? Math.sqrt(R()) : 0, u = Math.cos(a) * r * size * long * 0.5, v = Math.sin(a) * r * size * 0.5, px = x + u * c - v * q, pz = z + u * q + v * c, k = size * lerp(0.75, 0.3, r) * (0.8 + 0.4 * R()); for (const m of bush(seed * 11 + i, k, G[(seed + Math.floor(R() * 2.4)) % 4], d0)) s.add(m, { at: [px, (o.y ?? s.ground(px, pz)) - 0.12 * k, pz], turn: R() * 360, scale: [1, lerp(0.95, 0.6, r), 1], tag: "thickets", shadow: d0 < 260 }); }
  if (o.tree) s.add(MODELS[o.tree](seed, { h: size * (1.5 + 0.7 * R()), detail: d0 < 90 ? 2 : 1 }), { at: [x, (o.y ?? s.ground(x, z)) - 0.2, z], turn: R() * 360, tag: "trees", shadow: d0 < 260 });
}
const near = (x: number, z: number, list: { x: number; z: number; r: number }[]) => { let k = 0; for (const q of list) k = Math.max(k, smooth(1.75, 0.9, Math.hypot(x - q.x, z - q.z) / q.r)); return k; };

// ---- 1. The islands, evening.
function islands(): View {
  const SUN = { az: 33, el: 9 }, eye: V3 = [2, 21, 42], look: V3 = [0, 11.5, -40],
    HEAPS = [{ x: -44, z: -66, r: 25, h: 31, n: 19, s: 1 }, { x: 74, z: -176, r: 22, h: 19, n: 11, s: 2 }, { x: -128, z: -270, r: 34, h: 30, n: 13, s: 3 }, { x: 40, z: -430, r: 34, h: 32, n: 12, s: 4 }, { x: 250, z: -420, r: 40, h: 34, n: 12, s: 5 }, { x: -250, z: -620, r: 60, h: 52, n: 13, s: 6 }, { x: 150, z: -900, r: 80, h: 64, n: 12, s: 7 }, { x: -20, z: -1250, r: 90, h: 76, n: 12, s: 8 }],
    river = (x: number) => -250 + 62 * Math.sin(x / 118 + 0.6) + 24 * Math.sin(x / 47) + 0.16 * x, bed = (x: number, z: number) => smooth(11, 3, Math.abs(z - river(x)) * 0.8),
    hills = (x: number, z: number) => smooth(1700, 3000, Math.hypot(x, z)) * Math.max(0, 230 * n01(x / 700, z / 700, 21) - 60),
    /** The rock we stand on. */
    ours = (x: number, z: number) => { const d = Math.hypot((x - 20) / 1.15, z - 25); return 16.4 - 0.085 * Math.max(0, d - 5.5) ** 1.85; },
    y = (x: number, z: number) => { let h = 2.6 * (n01(x / 95, z / 95, 22) - 0.5) + 0.5 * (n01(x / 16, z / 16, 23) - 0.5) - 2.4 * bed(x, z) + hills(x, z); for (const q of HEAPS) h += 0.16 * q.h * smooth(1.35, 0.4, Math.hypot(x - q.x, z - q.z) / q.r); return Math.max(h, ours(x, z) + 0.5 * (n01(x / 5, z / 5, 24) - 0.5)); },
    rock = (x: number, z: number) => ours(x, z) > 2.6 * (n01(x / 95, z / 95, 22) - 0.5) + 0.4;
  const hue = (x: number, z: number): V3 => { const g = Math.max(near(x, z, HEAPS), 0.9 * smooth(34, 10, Math.abs(z - river(x)))), c = mix(mix(STRAW, PALE, smooth(0.45, 0.75, n01(x / 60, z / 34, 25))), RUSTY, 0.75 * smooth(0.55, 0.8, n01(x / 38 + 9, z / 24, 26))); return mix(c, mix(GREEN, DEEPG, n01(x / 9, z / 9, 27)), 0.8 * g); };
  // a river of animals: they come from far off on the right, round the near island, and away to the left
  const WAY = along([{ p: [420, 0, -330], w: 14 }, { p: [230, 0, -236], w: 11 }, { p: [120, 0, -150], w: 9 }, { p: [44, 0, -78], w: 8 }, { p: [-6, 0, -34], w: 7 }, { p: [-44, 0, -18], w: 7 }, { p: [-110, 0, -20], w: 9 }]), N = 300, R0 = rng(5), WHO = Array.from({ length: N }, (_, i) => ({ s: WAY.long * (0.2 + 0.72 * (i / N) ** 0.8) + 10 * R0(), off: (R0() + R0() - 1) * 1.15, v: 10.5, ph: R0() })), pt = (s: number, off: number): V3 => { const T = WAY.table, k = clamp(s / WAY.long) * (T.length - 1), i = Math.min(T.length - 2, Math.floor(k)), a = T[i], b = T[i + 1], f = k - i, px = lerp(a.p[0], b.p[0], f), pz = lerp(a.p[2], b.p[2], f), dx = b.p[0] - a.p[0], dz = b.p[2] - a.p[2], l = Math.hypot(dx, dz) || 1, w = lerp(a.w, b.w, f) * off, x = px - (dz / l) * w, z = pz + (dx / l) * w; return [x, y(x, z), z]; },
    herdAt = (i: number, t: number): Now => { const e = WHO[i], s = e.s + e.v * t, p = pt(s, e.off), q = pt(s + 1.2, e.off); return { p, go: norm([q[0] - p[0], q[1] - p[1], q[2] - p[2]]), clip: 0, u: s / 4.6 + e.ph }; };
  const TRAIL = (x: number, z: number) => { let d = 1e9; for (let i = 0; i < WAY.table.length; i += 8) d = Math.min(d, Math.hypot(WAY.table[i].p[0] - x, WAY.table[i].p[2] - z)); return d; };
  return { name: "Islands in the grass",
    stage: {
      camera: { at: eye, look, fov: 44 }, sun: { ...SUN, color: "#ffc27a", power: 8, reach: 200, centre: [0, 0, -120] },
      sky: { top: "#5c74d0", low: "#ffd9b4", glow: "#ffc87c", glowPower: 0.9, clouds: 0.3, cloudColor: "#fff2de", cloudShade: "#c69ab0", heaps: 0.17, heapsAt: 3 }, ambient: { sky: "#8ea2e0", ground: "#c89a68", power: 1.25 },
      air: { color: "#d8c0a8", glow: "#ffd296", density: 0.00055, base: 0, fall: 90, start: 60, sky: 0.08, shafts: 0.0003 },
      ground: { y, far: 4200, sheen: 0.7, grain: 0.5, fine: [90, 520, 2.4], colour: (x, z, h) => { if (rock(x, z)) return mix(mix(mix(hex("#b39a88"), hex("#7f7068"), n01(x / 3, z / 5, 28)), hex("#c4b498"), 0.45 * smooth(0.5, 0.75, n01(x / 7, z / 2.2, 29))), hex("#4a4242"), 0.8 * smooth(0.035, 0.0, Math.abs(n01(x / 6 + 0.4 * n01(x, z, 36), z / 9, 30) - 0.5))); const c = hue(x, z), far = smooth(300, 900, Math.hypot(x, z)); return mix(mix(mix(c, hex("#cdb68c"), 0.9 * bed(x, z)), mix(STRAW, GREEN, 0.25), 0.3 * far), hex("#7c86a0"), smooth(20, 90, h) * smooth(1500, 2300, Math.hypot(x, z))); } },
      grade: { exposure: 0.95, saturation: 1.08, contrast: 1.08, shadows: "#e2e6ff", lights: "#fff4de", vignette: 0.28 }, bloom: 0.85,
      film: { secs: 12, camera: () => ({ at: eye, look }), wind: 0.8, blow: [0.95, 0.25] },
    },
    build(s) {
      const R = rng(31);
      for (const q of HEAPS) { const far = Math.hypot(q.x - eye[0], q.z - eye[2]), fine = far < 160 ? 34 : far < 420 ? 20 : 12;
        // the largest at its foot, others leaning on them, one or two on top that one would not trust
        for (let i = 0; i < q.n; i++) { const lvl = i < q.n * 0.5 ? 0 : i < q.n * 0.85 ? 1 : 2, a = i * 2.4 + q.s, d = q.r * [0.72, 0.42, 0.34][lvl] * (0.65 + 0.5 * R()), k = q.h * [0.33, 0.25, 0.15][lvl] * (0.75 + 0.55 * R()), x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d * 0.85, b = y(q.x, q.z) - 0.1 * q.h + q.h * [0.08, 0.44, 0.7][lvl]; s.add(boulder(q.s * 50 + i, lvl === 2 ? [k * (1.35 + 0.6 * R()), k * (0.6 + 0.2 * R()), k * (1.1 + 0.4 * R())] : [k * (0.85 + 0.45 * R()), k * (0.8 + 0.5 * R()), k * (0.8 + 0.4 * R())], fine), { at: [x, b, z], turn: R() * 360, lean: [22 * (R() - 0.5), 22 * (R() - 0.5)], tag: `heap${q.s}`, shadow: far < 520 }); }
        // its trees: a few, each different, holding on between the stones; thickets at its foot where the water runs off
        const T = ["painted-acacia", "painted-olive", "painted-acacia", "painted-baobab"], nt = far < 200 ? 6 : 4; for (let i = 0; i < nt; i++) { const a = i * 1.9 + q.s * 2, d = q.r * (0.75 + 0.45 * R()), x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d; s.model(T[(i + q.s) % 4], q.s * 9 + i, { h: Math.min(q.h * 0.62, 17) * (0.6 + 0.6 * R()), detail: far < 160 ? 2 : far < 420 ? 1 : 0 }, { x, z, turn: R() * 360, tag: "trees", shadow: far < 520 }); }
        if (far < 700) for (let i = 0; i < 5; i++) { const a = i * 1.26 + q.s + 0.5 * R(), d = q.r * (1.0 + 0.2 * R()); thicket(s, q.x + Math.cos(a) * d, q.z + Math.sin(a) * d, (4 + 5 * R()) * (q.r / 26), q.s * 20 + i, { turn: a + 1.57, long: 2.1, dist: far }); } }
      // the dry river's wood: dark and close at the bends, open between
      for (let i = 0; i < 90; i++) { const x = lerp(-420, 460, (i + R()) / 90), side = R() < 0.5 ? -1 : 1, z = river(x) + side * (13 + 7 * R()); if (n01(x / 55, side, 33) < 0.42) continue; if (R() < 0.45) s.model(["painted-acacia", "painted-olive", "painted-stone-pine"][i % 3], i % 17, { h: 7 + 8 * R(), detail: 0 }, { x, z, turn: R() * 360, tag: "river wood", shadow: false }); else thicket(s, x, z, 5 + 5 * R(), 300 + i, { long: 2.2, turn: 0.2, dist: 300 }); }
      // on the open grass nothing but three old termite hills, each with its thicket, and one tree
      for (const [x, z, k, i] of [[33, -22, 1.15, 1], [2, -124, 1.3, 2], [96, -84, 1.3, 3]]) { const m = new Mesh("solid"), D = rng(i), ids: number[][] = []; for (let j = 0; j <= 9; j++) ids.push(Array.from({ length: 12 }, (_, q) => { const v = j / 9, a = (q / 12) * TAU, r = 1.5 * (1 - v) ** 0.75 * (0.8 + 0.5 * n01(q * 1.3 + i * 7, v * 3, 34)) + 0.06; return m.v([Math.cos(a) * r, 4.2 * v * (0.9 + 0.1 * D()), Math.sin(a) * r], tone(hex("#b8653c"), 0.8 + 0.35 * n01(q, j * 2, 35)), norm([Math.cos(a), 0.35, Math.sin(a)])); })); for (let j = 0; j < 9; j++) for (let q = 0; q < 12; q++) m.quad(ids[j][q], ids[j][(q + 1) % 12], ids[j + 1][(q + 1) % 12], ids[j + 1][q]); s.add(m.done(), { at: [x, y(x, z) - 0.2, z], scale: k, turn: 40 * i, tag: "termites" }); thicket(s, x + 2.6, z - 1.8, 6.4 * k, 400 + i, { tree: i === 2 ? "painted-acacia" : undefined, long: 1.7 }); }
      s.model("painted-acacia", 5, { h: 15, detail: 2 }, { x: 60, z: -96, turn: 40, tag: "lone" });
      // two who look on, from our rock
      for (const [i, [x, z, t]] of [[13.6, 19.8, 138], [15.4, 19.2, 118], [12.2, 21.4, 150]].entries()) s.model("walker", 21 + i, { detail: 2, gait: "stand", phase: 0.1, cloak: 1, pack: i % 2, lantern: 0, scarf: 1, coat: ["#b8321f", "#2f6c9c", "#d9a62c"][i], head: "hood", staff: i === 0 ? 1 : 0, look: -0.05 }, { x, z, y: y(x, z), turn: t, scale: 1.1, tag: "people" });
    },
    flows: (s) => { const R = rng(3), g = s.ground, tufts = (n: number, r0: number, r1: number, h: number): Tuft[] => { const out: Tuft[] = []; for (let i = 0; i < n * 4 && out.length < n; i++) { const a = lerp(-0.8, 0.8, R()), r = Math.sqrt(lerp(r0 * r0, r1 * r1, R())), x = eye[0] + Math.sin(a) * r, z = eye[2] - Math.cos(a) * r, e = 0.6; if (rock(x, z) || bed(x, z) > 0.3 || TRAIL(x, z) < 7 * R() || HEAPS.some((q) => Math.hypot(x - q.x, z - q.z) < q.r * 0.7)) continue; const c = hue(x, z); out.push({ p: [x, g(x, z), z], slope: [(g(x + e, z) - g(x - e, z)) / (2 * e), (g(x, z + e) - g(x, z - e)) / (2 * e)], h: h * (0.6 + 0.8 * n01(x / 9, z / 9, 6)), c: c.map((v) => v ** 2.2) as V3, plume: 0.6 * Math.max(0, n01(x / 13, z / 10, 5) * 1.7 - 0.7) }); } return out; };
      return [grasses(tufts(9000, 16, 80, 0.85), { blades: 9, seg: 3, wide: 0.6, seed: 2, thick: 0.022, shadow: false }), grasses(tufts(15000, 76, 210, 0.95), { blades: 6, seg: 2, wide: 1.4, seed: 3, thick: 0.035, shadow: false }),
        beasts({ clips: CLIPS, make: oryx(1), tints: WHO.map((_, i) => ["#ffffff", "#e6dccb", "#cdbba0", "#f4efe6"][i % 4]), sizes: WHO.map((_, i) => 1.4 + 0.25 * ((i * 0.37) % 1)), tint: FLANK(false), at: herdAt }),
        mist({ from: Array.from({ length: 130 }, (_, i) => { const p = pt(WAY.long * (0.24 + 0.72 * (i / 130)), 1.3 * (R() - 0.5)); return { at: [p[0], p[1] + 1.2, p[2]] as V3, every: 0.7, size: 5.5 + 3 * R(), rise: 3.2, go: [6, 1] as [number, number], strength: 0.25 }; }), dark: "#b98a62", bright: "#ffd894", light: () => 0.85, life: 2.8, most: 700 })]; } };
}

// ---- 2. The line of fire, dusk.
function burning(): View {
  const eye: V3 = [0, 9.5, 34], look: V3 = [3, 10, -40], RIM: [number, number][] = [[-150, 6], [-92, -4], [-52, -16], [-24, -36], [-14, -66], [6, -94], [46, -112], [96, -128], [160, -168], [240, -236], [340, -330]],
    line: V3[] = [], hill = (x: number, z: number) => 3 * (n01(x / 110, z / 110, 41) - 0.5) + 0.6 * (n01(x / 18, z / 18, 42) - 0.5) + smooth(700, 1500, Math.hypot(x, z)) * 150 * Math.max(0, n01(x / 420, z / 420, 43) - 0.3);
  for (let i = 0; i < RIM.length - 1; i++) { const g = (k: number) => RIM[clamp(k, 0, RIM.length - 1)], n = Math.ceil(Math.hypot(g(i + 1)[0] - g(i)[0], g(i + 1)[1] - g(i)[1]) / 0.9); for (let k = 0; k < n; k++) { const f = k / n, c = (j: 0 | 1) => { const [a, b, d, e] = [g(i - 1)[j], g(i)[j], g(i + 1)[j], g(i + 2)[j]]; return 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f ** 3); }, x = c(0) + 5 * (n01(c(0) / 9, c(1) / 9, 44) - 0.5), z = c(1) + 5 * (n01(c(0) / 9 + 40, c(1) / 9, 45) - 0.5); line.push([x, hill(x, z), z]); } }
  /** How far a place is from the fire (m): + on the side it has yet to reach (ours, to the right), - where it has been. */
  const coarse = line.filter((_, i) => i % 6 === 0), from = (x: number, z: number) => { let d = 1e9, at = 0; for (let i = 0; i < coarse.length; i++) { const e = Math.hypot(coarse[i][0] - x, coarse[i][2] - z); if (e < d) (d = e), (at = i); } const a = coarse[Math.max(0, at - 1)], b = coarse[Math.min(coarse.length - 1, at + 1)]; return (b[0] - a[0]) * (z - a[2]) - (b[2] - a[2]) * (x - a[0]) > 0 ? d : -d; },
    y = (x: number, z: number) => hill(x, z), L = line.filter((_, i) => i % 9 === 0).slice(0, 60), OUT = (i: number) => smooth(0.3, 0.45, n01(i / 26, 3, 46));
  const R0 = rng(8), N = 46, RUN = Array.from({ length: N }, (_, i) => ({ x: lerp(-30, 78, (i + 0.8 * R0()) / N) + 0, z: 6 - 46 * R0() ** 0.8 - 0.42 * lerp(-30, 78, i / N), ph: R0(), k: 1.25 + 0.3 * R0() })).filter((q) => from(q.x, q.z) > 9), GO: V3 = norm([0.86, 0, 0.36]);
  return { name: "The line of fire",
    stage: {
      camera: { at: eye, look, fov: 46 }, sun: { az: 38, el: 5, color: "#ffa878", power: 1.7, reach: 150, centre: [10, 0, -40] },
      sky: { top: "#0d1a46", low: "#b85a6c", glow: "#ff9a54", glowPower: 0.7, stars: 0.35, clouds: 0.3, cloudColor: "#d87a78", cloudShade: "#3c3468" }, ambient: { sky: "#6a74bc", ground: "#7a5a4c", power: 1.1 },
      air: { color: "#7a4a60", glow: "#ff9a5c", density: 0.0011, base: 0, fall: 80, start: 40, sky: 0.12 },
      lamps: [{ at: [-22, 3.4, -30], color: "#ff7a2c", power: 420, reach: 70 }, { at: [2, 3.4, -84], color: "#ff7a2c", power: 420, reach: 80 }, { at: [-70, 3.4, -6], color: "#ff7a2c", power: 420, reach: 70 }],
      ground: { y, far: 3000, sheen: 0.4, grain: 0.7, fine: [60, 420, 2.2], colour: (x, z) => { const d = from(x, z), burnt = smooth(1.5, -2.5, d), c = mix(mix(STRAW, PALE, smooth(0.45, 0.75, n01(x / 50, z / 30, 25))), RUSTY, 0.7 * smooth(0.5, 0.8, n01(x / 30, z / 22, 26))); return mix(c, mix(hex("#1c1618"), hex("#4a4240"), 0.8 * smooth(0.5, 0.8, n01(x / 7, z / 7, 47))), burnt); },
        paint: { uniforms: { fireP: { value: L.flat() }, windT: { value: 1 } }, decl: `uniform vec3 fireP[${L.length}];`,
          glow: `{ float s = 0.0, m = 1e9; for (int i = 0; i < ${L.length}; i++) { vec3 q = fireP[i] + vec3(0.0, 2.4, 0.0) - P; float r2 = dot(q, q); m = min(m, r2); s += max(0.0, dot(normalize(q), N) * 0.8 + 0.2) * 9.0 / (r2 + 12.0); } e += vec3(1.0, 0.33, 0.07) * vColor.rgb * s * 1.15; float burnt = 1.0 - smoothstep(0.05, 0.12, vColor.r); e += vec3(1.0, 0.2, 0.03) * burnt * smoothstep(900.0, 40.0, m) * smoothstep(0.66, 0.8, vn(P.xz * 1.9)) * smoothstep(0.45, 0.6, vn(P.xz * 6.0)) * 1.1; }` } },
      grade: { exposure: 1.1, saturation: 0.98, contrast: 1.08, shadows: "#dcdcff", lights: "#fff0dc", vignette: 0.32 }, bloom: 1.2,
      film: { secs: 12, camera: () => ({ at: eye, look }), wind: 0.8, blow: [0.9, -0.1] },
    },
    build(s) {
      s.model("painted-acacia", 5, { h: 17, detail: 2 }, { x: 40, z: -34, turn: 40, tag: "trees" }); s.model("painted-baobab", 3, { h: 21, detail: 2 }, { x: -66, z: -66, turn: 10, tint: "#8a7a78", tag: "trees" });
      for (const [x, z, h, k] of [[118, -96, 15, 7], [150, -210, 16, 2], [-150, -190, 18, 4], [60, -290, 15, 9]]) s.model("painted-acacia", k, { h, detail: 1 }, { x, z, turn: 60 * k, tag: "trees" });
      thicket(s, 44, -30, 7, 3, { long: 1.9 }), thicket(s, 112, -92, 8, 5, { long: 2 }), thicket(s, -40, -98, 7, 8, { long: 1.6 });
    },
    flows: (s) => { const R = rng(3), g = s.ground, tufts = (n: number, r0: number, r1: number, h: number): Tuft[] => { const out: Tuft[] = []; for (let i = 0; i < n * 5 && out.length < n; i++) { const a = lerp(-0.85, 0.85, R()), r = Math.sqrt(lerp(r0 * r0, r1 * r1, R())), x = eye[0] + Math.sin(a) * r, z = eye[2] - Math.cos(a) * r, e = 0.6; if (from(x, z) < 1.2) continue; const c = mix(mix(STRAW, PALE, smooth(0.45, 0.75, n01(x / 50, z / 30, 25))), RUSTY, 0.7 * smooth(0.5, 0.8, n01(x / 30, z / 22, 26))); out.push({ p: [x, g(x, z), z], slope: [(g(x + e, z) - g(x - e, z)) / (2 * e), (g(x, z + e) - g(x, z - e)) / (2 * e)], h: h * (0.6 + 0.8 * n01(x / 9, z / 9, 6)), c: c.map((v) => v ** 2.2) as V3, plume: 0.6 * Math.max(0, n01(x / 13, z / 10, 5) * 1.7 - 0.7) }); } return out; };
      return [grasses(tufts(9000, 6, 62, 0.85), { blades: 9, seg: 3, wide: 0.5, seed: 2, thick: 0.02, shadow: false }), grasses(tufts(12000, 58, 180, 0.95), { blades: 6, seg: 2, wide: 1.3, seed: 3, thick: 0.035, shadow: false }),
        beasts({ clips: CLIPS, make: oryx(1), tints: RUN.map((_, i) => ["#ffffff", "#e6dccb", "#cdbba0"][i % 3]), sizes: RUN.map((q) => q.k), tint: FLANK(false), at: (i, t): Now => { const q = RUN[i], x = q.x + GO[0] * 11 * (t - 1), z = q.z + GO[2] * 11 * (t - 1); return { p: [x, y(x, z), z], go: GO, clip: 0, u: (11 * t) / 4.6 + q.ph }; } }),
        fireline({ line, high: 4.6, power: OUT, lean: [0.42, 0, 0.1] }),
        mist({ from: Array.from({ length: 170 }, (_, i) => { const k = Math.floor((i / 170) * line.length), p = line[k]; return { at: [p[0], p[1] + 4.5, p[2]] as V3, every: 0.8, size: 11 + 8 * R(), rise: 22, go: [30, -6] as [number, number], strength: 0.5 * OUT(k) }; }), dark: "#352c4e", bright: "#ff9458", light: (p) => clamp(1.0 - (p[1] - 3) / 13), life: 5, most: 1300 }),
        flock({ way: along([{ p: [-70, 24, -60], w: 9 }, { p: [-24, 20, -62], w: 9 }, { p: [16, 25, -84], w: 10 }, { p: [54, 21, -92], w: 9 }, { p: [90, 27, -70], w: 9 }, { p: [120, 32, -50], w: 9 }]), n: 26, span: 150, head: 172, speed: 7, size: 2.3, back: "#1c1622", belly: "#5a3430", floor: 8 })]; } };
}

const VIEWS: Record<string, () => View> = { islands, fire: burning };
const scene = (view: string): Stage => { const v = (VIEWS[view] ?? islands)(); return { name: v.name, ...v.stage, build: v.build, flows: v.flows }; };
export default scene;
void flock; void fireline; void mist;
