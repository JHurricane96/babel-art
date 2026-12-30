// A river of birds through a flat wood. An autumn wood at noon: old trees of a few kinds, far apart, on level ground, its floor
// in shade but for the pools of sun under the gaps in the crowns. Thousands of small blue birds pour between the trunks, by us over
// the water, round the four where they stand in the light, and up through the gap; the leaves go up with them, and come down.
// The camera looks north (-z). Nothing here is steep: the height is the trees', the birds' and what the water mirrors.
import type { Cast, Stage, V3 } from "../stage";
import { cloths, grasses, type Tuft } from "../flow";
import { along, flock, lifted, type Way } from "../flock";
import { falling, litter, type Shed } from "../leaves";
import { bush, dressed } from "../trees";
import { MODELS } from "../../models/index";
import type { MeshData } from "../../models/types";
import { clamp, hex, lerp, mix, rng, smooth, tone } from "../../models/mesh";
import { vnoise } from "../../../vista/common";

const n01 = (x: number, z: number, k: number) => vnoise(x + 5000, z + 5000, k), rad = Math.PI / 180;
/** Where the four stand, and the pool before them. */
const P: V3 = [1.4, 0, -16], POOL = [-1.6, -8.6];

// ---- The birds' way: from far off, left and right between the trunks, by us, then round and up.
const TURNS = 1.75, WAY: Way = [
  { p: [18, 6, -150], w: 2.2 }, { p: [-15, 5.4, -118], w: 1.8 }, { p: [12, 5, -88], w: 1.7 }, { p: [-11, 4.8, -62], w: 1.5 }, { p: [-18.5, 4.2, -40], w: 1.7 }, { p: [-15, 4.1, -23], w: 1.6 }, { p: [-9.4, 4.1, -12], w: 1.45 }, { p: [-2.6, 4.1, -8.2], w: 1.3 }, { p: [4.6, 4.2, -8.0], w: 1.35 }, { p: [9.6, 4.6, -10.8], w: 1.6 },
  ...Array.from({ length: 22 }, (_, i) => { const u = i / 21, a = (2 - 360 * TURNS * u) * rad, r = lerp(8.6, 4.8, smooth(0, 0.9, u)); return { p: [P[0] + r * Math.cos(a), 5 + 36 * u ** 1.05, P[2] + r * Math.sin(a)] as V3, w: lerp(1.9, 2.4, u) }; }),
  { p: [P[0] - 14, 46, P[2] - 4], w: 3 }, { p: [P[0] - 40, 60, P[2] - 10], w: 6 },
], way = along(WAY), SPEED = 13.5, SPAN = 52;
/** How far along the way it comes past us. */
const PAST = (() => { let best = 0, d = 1e9; for (let s = 0; s < way.long; s += 0.5) { const q = way.at(s).p, e = Math.hypot(q[0], q[2]); if (e < d) (d = e), (best = s); } return best; })();
const SECS = 17.5, clock = (t: number) => 0.72 * t, HEAD = PAST - SPEED * clock(4.0);
const offWay = (x: number, z: number) => way.table.reduce((m, q) => (q.p[1] < 24 ? Math.min(m, Math.hypot(q.p[0] - x, q.p[2] - z) - q.w * 0.8) : m), 1e9);

// ---- The trees: few, each its own, none in the birds' way.
interface Tree { kind: string; x: number; z: number; h: number; seed: number; lean?: [number, number] }
const NEAR: Tree[] = [
  { kind: "pine", x: 9.3, z: -5.6, h: 28, seed: 8, lean: [0, -2] },
  { kind: "pine", x: -19.6, z: -20.5, h: 26, seed: 4 },
  { kind: "birch", x: -8.8, z: -28, h: 21, seed: 2 }, { kind: "oak", x: -4.6, z: -34, h: 25, seed: 0 },
  { kind: "pine", x: 9.4, z: -30, h: 26, seed: 1 }, { kind: "oak", x: 17.5, z: -21, h: 24, seed: 5 }, { kind: "birch", x: 15.6, z: -12.4, h: 18, seed: 9 },
  { kind: "pine", x: -24, z: -28, h: 25, seed: 3 },
];
const TREES: Tree[] = [...NEAR];
{
  const R = rng(41);
  for (let i = 0; i < 9000 && TREES.length < 66; i++) {
    const z = -40 - 175 * R(), x = (R() - 0.5) * 2.1 * (22 - z), gap = 13 + 9 * n01(x / 30, z / 30, 61);
    if (offWay(x, z) < 2.6 || TREES.some((t) => Math.hypot(t.x - x, t.z - z) < gap)) continue;
    // (kinds in loose company)
    const k = n01(x / 38, z / 38, 62) + 0.3 * (R() - 0.5), kind = k < 0.4 ? "pine" : k < 0.62 ? "birch" : k < 0.74 ? "spruce" : "oak";
    TREES.push({ kind, x, z, h: { pine: 20, birch: 16, spruce: 17, oak: 18 }[kind]! + 8 * R(), seed: i });
  }
}
/** Leaves in autumn colours, by how light they were. */
const DYES: Record<string, string[][]> = {
  birch: [["#5e5a24", "#94862e", "#c2aa40", "#dfcf74"], ["#565c28", "#87892f", "#b3a83e", "#d6cc72"]],
  oak: [["#3a3220", "#6a5228", "#96722f", "#b89a4c"], ["#33381f", "#565e2a", "#7f7c35", "#a89c50"], ["#412a1e", "#784428", "#a5652f", "#c08a46"]],
  pine: [["#1a2c26", "#2c4a3c", "#46664c", "#748a5c"]], spruce: [["#16261f", "#28443a", "#405f4a", "#6c8460"]],
};
const lum = (c: ArrayLike<number>, i: number) => 0.3 * c[i] + 0.6 * c[i + 1] + 0.1 * c[i + 2];
const dyed = (d: MeshData, cs: string[]): MeshData => {
  if (d.kind !== "foliage") return d;
  const o = Float32Array.from(d.colors), c = cs.map(hex);
  for (let i = 0; i < o.length; i += 3) { const u = clamp((lum(d.colors, i) - 0.13) / 0.42) * 2.999, k = Math.floor(u); o.set(mix(c[k], c[k + 1], u - k), i); }
  return { ...d, colors: o };
};
const dyeOf = (t: Tree) => { const s = DYES[t.kind]; return s[Math.floor(n01(t.x / 25, t.z / 25, 63) * 2.99 + t.seed) % s.length]; };

// ---- The ground: level, with the least of swells, a pool, and the leaves each tree has let fall.
const inPool = (x: number, z: number) => Math.hypot((x - POOL[0] - 0.8 * Math.sin(z * 0.9)) / 6.6, (z - POOL[1] - 0.5 * Math.sin(x * 0.7)) / 2.9);
const y = (x: number, z: number) => {
  let g = 0.55 * (n01(x / 24, z / 24, 1) - 0.5) + 0.2 * (n01(x / 5, z / 5, 2) - 0.5) + 0.12;
  g = Math.max(g, 0);
  g = lerp(g, -0.45, smooth(1.25, 0.6, inPool(x, z) + 0.25 * (n01(x / 1.6, z / 1.6, 3) - 0.5)));
  for (const t of NEAR) { const d = Math.hypot(x - t.x, z - t.z); if (d < 3) g += 0.3 * Math.exp(-((d / 1.2) ** 2)); }
  return g;
};
const MOSS = hex("#6c7f46"), DEEP = hex("#4a5a3a"), STRAW = hex("#8f8650"), COPPER = hex("#94603a"), GOLD = hex("#c4a645");
const near = new Map<string, Tree[]>();
for (const t of TREES) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = `${Math.floor(t.x / 12) + i},${Math.floor(t.z / 12) + j}`; near.set(k, [...(near.get(k) ?? []), t]); }
const floor = (x: number, z: number): V3 => {
  let c = mix(MOSS, DEEP, smooth(0.45, 0.75, n01(x / 9, z / 9, 21)));
  c = mix(c, STRAW, 0.6 * smooth(0.55, 0.75, n01(x / 7, z / 5, 22)));
  for (const t of near.get(`${Math.floor(x / 12)},${Math.floor(z / 12)}`) ?? []) {
    if (t.kind === "pine" || t.kind === "spruce") continue;
    const d = Math.hypot(x - t.x + 1, z - t.z - 0.6), r = 0.5 * t.h;
    if (d < r) c = mix(c, t.kind === "birch" ? GOLD : COPPER, 0.95 * smooth(r, r * 0.45, d) * smooth(0.22, 0.46, 0.6 * n01(x / 1.4, z / 1.4, 23) + 0.4 * n01(x / 0.5, z / 0.5, 24) + 0.25 * (1 - d / r)));
  }
  return c;
};

// ---- The light: noon, from the left and a little before us.
const SUN = { az: 292, el: 42 };
const WHO: { at: [number, number]; turn: number; coat: string; cloak: string; p: Record<string, string | number> }[] = [
  { at: [-0.1, 0.9], turn: 200, coat: "#7a2c20", cloak: "#c63a22", p: { head: "hood", staff: 1 } },
  { at: [1.3, 0.3], turn: 330, coat: "#6a5228", cloak: "#dca02c", p: { head: "hood", staff: 0 } },
  { at: [-1.1, -0.3], turn: 130, coat: "#2c4460", cloak: "#e8e2d2", p: { head: "bare", staff: 0 } },
  { at: [0.5, -1.0], turn: 60, coat: "#38502c", cloak: "#4c7c40", p: { head: "hood", staff: 1 } },
];
/** The wind the flock brings with it. */
const wind = (t: number) => 0.36 + 0.6 * smooth(2.8, 5.2, t) * smooth(14, 9.5, t);
const camera = (t: number) => {
  const up = smooth(8, 14.6, t), go = smooth(0, SECS, t), pitch = lerp(6.5, 40, up) * rad, yaw = lerp(-2, 4, smooth(1, 8, t)) * rad, at: V3 = [-0.2 + 0.5 * go, 1.5 + 0.15 * go, 0.4 - 2.2 * go];
  return { at, look: [at[0] + 20 * Math.sin(yaw) * Math.cos(pitch), at[1] + 20 * Math.sin(pitch), at[2] - 20 * Math.cos(yaw) * Math.cos(pitch)] as V3 };
};

function flows(s: Cast) {
  const R = rng(6), tufts: Tuft[] = [];
  for (let i = 0; i < 60000 && tufts.length < 6500; i++) {
    const a = lerp(-0.95, 0.95, R()), r = Math.sqrt(lerp(4, 70 * 70, R() ** 1.6)), x = Math.sin(a) * r, z = 0.4 - Math.cos(a) * r, h = s.ground(x, z), wet = inPool(x, z);
    if (h < 0.02 || n01(x / 6, z / 6, 14) < 0.52 - 0.12 * smooth(1.9, 1.1, wet) || Math.hypot(x - P[0], z - P[2]) < 2.4) continue;
    const c = tone(mix(floor(x, z), STRAW, 0.45 * R()), 0.9 + 0.5 * R());
    tufts.push({ p: [x, h, z], slope: [0, 0], h: 0.3 * (0.4 + 1.1 * n01(x / 4, z / 4, 16)) * (wet < 1.4 ? 1.25 : 1), c: c.map((v) => v ** 2.2) as V3, plume: 0.3 * Math.max(0, n01(x / 5, z / 5, 5) * 1.7 - 0.8) });
  }
  const leaves: Parameters<typeof lifted>[0]["leaves"] = [], hues = ["#c2a640", "#d8c264", "#a88a34", "#a5652f", "#8f6a35", "#c98f3c"].map(hex);
  while (leaves.length < 4200) {
    const ring = R() < 0.42, c = hues[Math.floor(R() * hues.length)];
    if (ring) {
      const a = R() * 6.283, r = 2.6 + 7 * Math.sqrt(R()), x = P[0] + Math.cos(a) * r, z = P[2] + Math.sin(a) * r;
      if (inPool(x, z) < 1.1) continue;
      leaves.push({ at: [x, s.ground(x, z), z], t: clock(4.4) + 3.2 * R() ** 0.8, go: [0, 0, 0], far: 0, high: 1.2 + 13 * R() ** 1.7, round: [P[0], P[2]], turns: -(0.5 + 1.1 * R()), c });
    } else {
      const u = R() * (PAST + 14), q = way.at(u), e = way.at(u + 1), x = q.p[0] + (R() - 0.5) * 7, z = q.p[2] + (R() - 0.5) * 7, l = Math.hypot(e.p[0] - q.p[0], e.p[2] - q.p[2]) || 1;
      if (z > -1.5 || inPool(x, z) < 1.1) continue;
      leaves.push({ at: [x, s.ground(x, z), z], t: (u - HEAD) / SPEED + 0.5 + 3 * R() ** 1.5, go: [(e.p[0] - q.p[0]) / l, 0, (e.p[2] - q.p[2]) / l], far: 2 + 7 * R(), high: 0.5 + 3.4 * R() ** 1.5, c });
    }
  }
  // leaves that let go of the crowns, a few from every tree near enough to see, more from the birches
  const hung: Shed[] = [], lain: { p: V3; c: V3 }[] = [], tints: Record<string, V3[]> = { birch: ["#d8c264", "#c2a640", "#e2cf78"].map(hex), oak: ["#a5652f", "#c98f3c", "#8f6a35", "#a8893c"].map(hex) };
  for (const t of TREES) {
    const c = tints[t.kind], d = Math.hypot(t.x, t.z);
    if (!c || d > 75) continue;
    for (let i = 0; i < (t.kind === "birch" ? 260 : 190) * (d < 40 ? 1 : 0.5); i++) {
      const a = R() * 6.283, r = t.h * 0.42 * Math.sqrt(R()), up = t.h * lerp(0.36, 0.86, R());
      hung.push({ at: [t.x + Math.cos(a) * r, up, t.z + Math.sin(a) * r], c: c[Math.floor(R() * c.length)] });
    }
    for (let i = 0; i < (d < 42 ? 620 : 0); i++) {
      const a = R() * 6.283, r = t.h * 0.62 * R() ** 0.7, x = t.x + 1 + Math.cos(a) * r, z = t.z + 0.6 + Math.sin(a) * r;
      if (s.ground(x, z) < -0.06 || Math.hypot(x, z) > 40 || z > 2) continue;
      lain.push({ p: [x, s.ground(x, z), z], c: c[Math.floor(R() * c.length)] });
    }
  }
  // (and some that lie on the pool)
  for (let i = 0; i < 70; i++) { const a = R() * 6.283, r = Math.sqrt(R()), x = POOL[0] + 5.6 * r * Math.cos(a), z = POOL[1] + 2.3 * r * Math.sin(a); if (s.ground(x, z) < -0.12) lain.push({ p: [x, -0.075, z], c: tints.birch[i % 3] }); }
  // how far the wind has carried things by a second of the world: its strength, summed
  const sum = [0];
  for (let i = 1; i <= 400; i++) sum.push(sum[i - 1] + (wind((i * 0.05) / 0.72) * 1.5 + 0.1) * 0.05);
  const blown = (t: number) => { const u = clamp(t / 0.05, 0, 399.99), i = Math.floor(u); return lerp(sum[i], sum[i + 1], u - i); };
  return [
    falling({ from: hung, size: 0.085, rest: { at: [-45, -85], side: 90, ground: s.ground, level: -0.08 }, blown, until: 18 }),
    litter({ at: lain, size: 0.075 }),
    grasses(tufts, { blades: 9, seg: 3, wide: 0.3, seed: 1, thick: 0.012 }),
    flock({ way, n: 560, span: SPAN, head: HEAD, speed: SPEED, size: 0.42, back: "#5fa8d6", belly: "#cddbe0", floor: 0.35 }),
    lifted({ leaves, size: 0.085, floor: 0 }),
    cloths(WHO.map((w, i) => ({ at: [P[0] + w.at[0], y(P[0] + w.at[0], P[2] + w.at[1]) + 1.44, P[2] + w.at[1]] as V3, turn: w.turn, colour: w.cloak, long: 1.3, top: 0.46, hem: 1.2, seed: 0.2 + 0.23 * i }))),
  ];
}

const scene: Stage = {
  name: "A river of birds",
  camera: { ...camera(0), fov: 52 },
  sun: { ...SUN, color: "#ffe9b8", power: 8, reach: 36, centre: [0, 0, -20], gates: { rest: 0.03, above: [7, 14], at: [[1.2, -15.8, 7.4, 4.8, 12, 1.2], [-6.5, -8, 2.2, 1.6, -20, 0.7], [1.5, -6.7, 6.5, 1.3, 4, 1.2], [-13, -47, 7, 5, 0, 2], [9, -58, 8, 5, 10, 2], [-3, -92, 16, 9, 0, 4]] } },
  sky: { top: "#86b2cc", low: "#e9efdf", glow: "#fff4cf", glowPower: 0.5 },
  ambient: { sky: "#9db6bf", ground: "#5d5a3a", power: 1.35 },
  air: { color: "#a9b38a", glow: "#ece2a4", density: 0.0095, base: 0, fall: 60, start: 9, sky: 0.02, shafts: 0.034, spread: 0.3, skyLit: 0 },
  water: { level: -0.08, shallow: "#4a4a30", deep: "#1f2a22", ripple: 0.35, size: 34, foam: 0, breeze: 1.25, rings: 0.34 },
  ground: { y, far: 420, grain: 0.9, colour: (x, z, h) => mix(floor(x, z), hex("#33331f"), 0.75 * smooth(0.06, -0.12, h)) },
  bloom: 1,
  ao: 1,
  grade: { exposure: 1.2, saturation: 1.04, contrast: 1.1, shadows: "#e6ecf4", lights: "#fff6dc", vignette: 0.35 },
  build(s) {
    for (const t of TREES) {
      const d = Math.hypot(t.x, t.z), parts = [MODELS[`painted-${t.kind}`](t.seed, { h: t.h, detail: d < 42 ? 2 : d < 110 ? 1 : 0 })].flat(), dye = dyeOf(t);
      // (the crowns cast no shadow: the gaps in them are the sun's, above)
      const lush = dressed(parts.map((m) => dyed(m, dye)), { seed: t.seed + 1, dist: d, spice: t.kind === "birch" ? ["#e6cf6a", "#c98f3c"] : t.kind === "pine" || t.kind === "spruce" ? ["#7f9258"] : ["#c98f3c", "#a5552c", "#c2a640"], ivy: t.kind === "oak" && d < 45 ? 3 + 5 * n01(t.x, t.z, 64) : 0 });
      for (const m of lush) s.add(m, { at: [t.x, y(t.x, t.z) - 0.15, t.z], lean: t.lean, shadow: m.kind !== "foliage" && t.x > -19, tree: { moss: t.kind === "birch" ? 0.35 : 0.85 }, tag: "trees" });
    }
    const R = rng(3);
    s.model("log", 4, { length: 5, girth: 0.3, detail: 1 }, { x: -15.5, z: -33, turn: 110, tag: "log" });
    for (const [x, z, k] of [[-7.9, -10.4, 0.9], [4.6, -10.2, 0.6]]) s.model("rock", Math.round(x * 9 + 200), { rock: "granite", size: k * 1.3, moss: 0.9, detail: 2 }, { x, z, turn: R() * 360, tag: "rocks" });
    for (let i = 0, n = 0; i < 4000 && n < 70; i++) {
      const x = lerp(-26, 26, R()), z = lerp(-25, -52, R());
      if (n01(x / 6, z / 6, 71) < 0.58 || inPool(x, z) < 1.2 || Math.hypot(x - P[0], z - P[2]) < 3.4 || TREES.some((t) => Math.hypot(t.x - x, t.z - z) < 0.9)) continue;
      s.model("fern", i, { size: 0.4 + 0.35 * R(), season: 0.35 + 0.6 * R(), detail: z > -20 ? 2 : 1 }, { x, z, turn: R() * 360, tag: "ferns" });
      n++;
    }
    // bushes, low and few, between the trees farther back
    for (let i = 0, n = 0; i < 4000 && n < 22; i++) {
      const x = lerp(-34, 34, R()), z = lerp(-21, -62, R());
      if (n01(x / 9, z / 9, 72) < 0.52 || offWay(x, z) < 1.2 || Math.hypot(x - P[0], z - P[2]) < 7 || TREES.some((t) => Math.hypot(t.x - x, t.z - z) < 2)) continue;
      const d = Math.hypot(x, z);
      for (const m of bush(i, 1.6 + 1.6 * R(), [["#3f5228", "#66783a", "#8f9648"], ["#5a4426", "#94602c", "#c08a3c"], ["#4a5a2c", "#8a8a38", "#c2ae50"]][Math.floor(R() * 3)], d)) s.add(m, { at: [x, y(x, z) - 0.1, z], turn: R() * 360, tag: "bushes" });
      n++;
    }
  },
  flows,
  moving(s, t) {
    // the four: their heads go up after the birds
    const up = smooth(4.4, 7.6, t / 0.72);
    WHO.forEach((w, i) => s.model("walker", 1 + i, { detail: 1, gait: "stand", cloak: 0, pack: 1, lantern: 0, scarf: 0, coat: w.coat, look: 0.9 * smooth(0.12 * i, 0.55 + 0.12 * i, up), ...w.p }, { x: P[0] + w.at[0], z: P[2] + w.at[1], turn: w.turn, tag: "party" }));
  },
  film: { secs: SECS, camera, clock, wind, blow: [0.8, 0.35] },
};
export default scene;
