// Some of the trunks are legs. A flooded wood at daybreak, the sun low in the mist behind it, everything still. Then one of the trunks is lifted out of the water: it is the leg of a giant that has a wood of its own on
// its back. It walks through among the trees, slow and heavy, over the four where they stand on their islet, puts its head down to them as it comes, and goes on. A swell runs out from every step; deer go off through the shallows,
// white birds go up. The camera stands low over the water and looks north (-z), into the light.
import type { Cast, Stage, V3 } from "../stage";
import { EGRET, beast, beasts, egret, type Now } from "../beasts";
import { grasses, type Live, type Tuft } from "../flow";
import { along as wayOf } from "../flock";
import { falling, litter, type Shed } from "../leaves";
import { drops, mist, spray, wakes, type Hit } from "../river";
import { giant, walks } from "../giant";
import { paced } from "../lizard";
import { leaper, through, way, type Bearing } from "../steps";
import { HIND, SIZES } from "../wild";
import { leaves as crown } from "../kit";
import { MODELS } from "../../models/index";
import { Mesh, along, at as limbAt, clamp, hex, lerp, mix, norm, rng, smooth, tone, tube, type Limb } from "../../models/mesh";
import { vnoise } from "../../../vista/common";

const n01 = (x: number, z: number, k: number) => vnoise(x + 4000, z + 4000, k), SECS = 20;
// ---- Its way through the wood, and the ground: shoals and islets, deeper where it goes.
const PATH = way([[34, -38], [15, -28.5], [3, -21.5], [-8, -16.8], [-20, -14.5], [-36, -14]], 1, 2.5), offPath = (() => { const l = Array.from({ length: 90 }, (_, i) => PATH.at(-18 + i * 0.75)); return (x: number, z: number) => { let m = 99 * 99; for (const q of l) { const a = q[0] - x, b = q[1] - z, d = a * a + b * b; if (d < m) m = d; } return Math.sqrt(m); }; })();
const ISLE: V3 = [-9.0, 0.34, -4.6];
const y = (x: number, z: number): number => {
  const shoal = (n01(x / 9, z / 13, 1) * 0.65 + n01(x / 3.4, z / 4.6, 2) * 0.35 - 0.6) * 1.7, isle = 0.95 * Math.exp(-(((x - ISLE[0]) / 3.1) ** 2 + ((z - ISLE[2]) / 2.0) ** 2)), near = 0.75 * smooth(9, 15.5, z) * smooth(-9, -2, x) + 0.9 * Math.exp(-(((x - 8.4) / 3.4) ** 2 + ((z - 5) / 2.6) ** 2));
  return lerp(Math.min(shoal, 0.42) - 0.12 + isle * 1.15 + near, -0.85, smooth(6.2, 3.4, offPath(x, z)));
};
const colour = (x: number, z: number, h: number): V3 => { const c = mix(mix(hex("#5b6e38"), hex("#8a8440"), n01(x / 2.4, z / 2.4, 7)), hex("#a5622f"), 0.55 * smooth(0.52, 0.76, n01(x / 5, z / 5, 8))); return h < 0.05 ? mix(c, hex("#38402f"), 0.75) : c; };

// ---- The giant. It stands, a trunk among trunks, lifts one foot after another, and does not hurry.
const S = through([[-3, 0, 0], [2.0, 0, 0], [4.6, 2.3, 1.7], [9, 10.4, 1.95], [14, 20.4, 2.05], [21, 34.8, 2.05]]),
  G = walks({ way: PATH, s: S, from: 0, to: SECS + 0.5, floor: y, stride: 8.4, duty: 0.752, lift: 2.7, phase0: 0.7505,
    neck: (() => { const up = through([[0, -9, 0], [2.6, -9, 0], [5.0, 13], [7.4, -10], [9.4, -17, 0], [11.4, -12], [14.5, 11], [21, 8, 0]]), turn = through([[0, 5, 0], [3, 4, 0], [6.4, -14], [9.2, -26, 0], [12, -19], [15, -3], [21, 4, 0]]), head = through([[0, -10, 0], [3, -8, 0], [5.4, 8], [8.6, 24, 0], [11, 18], [15, 2, 0], [21, 0, 0]]); return (t: number): [number, number, number] => [up(t), turn(t), head(t)]; })() }),
  WET = (p: V3) => p[1] < 0.02, FALLS = G.falls.filter((f) => f.t > 0.3 && WET(f.at)), LIFTS = G.lifts.filter((f) => f.t > 0.3 && WET(f.at));

// ---- Deer that were drinking: up go their heads at the first step, and off they go through the shallows.
const falls = (large: number) => 9.8 * large, AWAY = LIFTS[0] ? LIFTS[0].t + 0.55 : 3, DEER = [
  { size: SIZES.deer * 1.02, T: AWAY + 0.1, fly: 0.56, v: [4.6, 6, 6.8, 7.2, 7.4, 7.4, 7.4], pts: [[0.0, -8.0], [2.0, -7.9], [3.6, -7.4], [6.2, -7.2], [9.6, -8.4], [13.5, -10.2], [18, -12.5], [23, -15], [30, -18], [40, -22]] as [number, number][], up: [[-0.9, 2]] },
  { size: SIZES.deer * 0.94, T: AWAY + 0.42, fly: 0.54, v: [4.4, 5.8, 6.6, 7, 7.2, 7.2, 7.2], pts: [[3.0, -10.9], [5.0, -10.6], [6.4, -10.2], [8.6, -10.2], [11.4, -11.2], [15.4, -13], [20, -15.2], [25, -17.4], [32, -20], [42, -24]] as [number, number][], up: [[-0.5, 2]] },
  { size: SIZES.deer * 0.68, T: AWAY + 0.62, fly: 0.5, v: [4.2, 5.6, 6.4, 6.8, 7, 7, 7], pts: [[-3.4, -9.9], [-1.4, -9.7], [0.4, -9.2], [4, -8.8], [8.2, -9.6], [12.2, -11.4], [16.6, -13.6], [21.5, -16], [29, -19], [39, -23]] as [number, number][], up: [[-0.3, 2]] },
].map((d, i) => {
  const k = d.size, perches: number[] = []; let from = -0.55 - 0.24 * k + 0.84 * k;
  for (const v of d.v) { perches.push(from + v * d.fly + 0.66 * k); from = perches[perches.length - 1] + 0.82 * k; }
  const T = d.T, up = through([[-8, 0, 0], [d.up[0][0] - T + AWAY - 0.05, 0, 0], [d.up[0][0] - T + AWAY + 0.35, 1, 0], [6, 1, 0]]),
    mood = (t: number): Partial<Bearing> => { const u = up(t), w = 1 - smooth(-0.5, -0.15, t); return { neck: w * lerp(-76 + 4 * Math.sin(t * 1.7 + i), 10, u), head: w * lerp(20 + 5 * Math.sin(t * 2.9 + i), -4, u), arch: w * (1 - u) * 5, tail: lerp(6 * Math.sin(t * 3 + i), 34, u) }; },
    floor = (x: number, z: number) => Math.max(y(x, z), -0.28), a = leaper({ build: HIND, size: k, way: way(d.pts, 1, 0.6), ground: floor, perches, fly: d.fly, slow: 7, before: 0, after: 3, stands: true, g: falls(1.15), tail: -60, mood }), end = a.L[a.L.length - 1] - 0.05, P0 = -T, busy: [number, number][] = [[-T + 0.2, -0.95]];
  return { a, T, end, size: k, floor, pace: paced(P0, end, busy, 30, 10) };
}), deerAt = (i: number) => (_: number, t: number): Now => { const d = DEER[i], u = t - d.T; return { ...d.a.root(Math.min(u, d.end)), clip: 0, u: d.pace.u(u), gone: u >= d.end - 0.03 }; };

// ---- What the water does.
const HITS: Hit[] = [
  ...FALLS.flatMap((f): Hit[] => [0, 1, 2, 3, 4, 5].map((i): Hit => { const a = i * 1.047 + f.t; return { at: [f.at[0] + 1.5 * Math.cos(a), 0, f.at[2] + 1.5 * Math.sin(a)], t: f.t - 0.12 + 0.03 * i, go: [2.4 * Math.cos(a), 2.4 * Math.sin(a)], hard: 2.6 }; })),
  ...LIFTS.map((f): Hit => ({ at: [f.at[0], 0, f.at[2]], t: f.t + 0.28, go: [0, 0], hard: 1.2 })),
  ...DEER.flatMap((d) => d.a.L.slice(0, -1).flatMap((l, i): Hit[] => { const p = d.a.root(l).p, q = d.a.root(d.a.O[i + 1] ?? l).p, go = d.a.root(l).go; return y(p[0], p[2]) < 0.03 ? [{ at: [p[0], 0, p[2]], t: d.T + l, go: [go[0] * 5, go[2] * 5], hard: 0.95 }, { at: [q[0], 0, q[2]], t: d.T + (d.a.O[i + 1] ?? l), go: [go[0] * 3, go[2] * 3], hard: 0.6 }] : []; })),
];
/** Water that runs off a lifted foot. */
const OFF = LIFTS.flatMap((l) => { const R = rng(Math.round(l.t * 100)); return Array.from({ length: 260 }, () => { const t = l.t + 0.15 + 1.25 * R() ** 1.5, p = G.foot(l.leg, t), a = R() * 6.283, r = 0.35 + 1.7 * R() ** 1.4; return { p: [p[0] + r * Math.cos(a), p[1] + 0.25 + (r < 0.8 ? 1.2 * R() : 0), p[2] + r * Math.sin(a)] as V3, t }; }).filter((d) => d.p[1] > 0.35); });

// ---- Herons, dark against the light: they stand in the shallows, and go up one after another as the first foot comes down, more at the next.
const EGRETS = (() => {
  const R = rng(44), l: { size: number; at: (t: number) => Now }[] = [], groups: { from: V3; n: number; t: number; way: V3[] }[] = [
    { from: [5.5, 0, -17], n: 13, t: LIFTS[0].t + 0.75, way: [[2, 3.4, -13.5], [-6, 8.5, -12.5], [-14, 13, -18], [-12, 16.5, -30], [4, 18.5, -40], [26, 22, -52], [60, 30, -76], [120, 42, -112], [180, 54, -148]] },
    { from: [-15.5, 0, -21], n: 9, t: FALLS[1].t, way: [[-12, 3.8, -18], [-4, 9, -15.5], [6, 13, -19], [17, 15.5, -30], [30, 19, -50], [52, 28, -84], [90, 40, -140], [128, 52, -196]] }];
  for (const g of groups) for (let i = 0; i < g.n; i++) {
    let x = 0, z = 0; for (let k = 0; k < 60; k++) { x = g.from[0] + 9 * (R() - 0.5), z = g.from[2] + 6.5 * (R() - 0.5); const h = y(x, z); if (h > -0.45 && h < 0.1 && offPath(x, z) > 2.4 && !l.some((b) => { const q = b.at(-9).p; return Math.hypot(q[0] - x, q[2] - z) < 0.9; })) break; }
    const size = 1.4 + 0.3 * R(), stand: V3 = [x, Math.max(-0.25, y(x, z)) + 0.75 * size, z], off: V3 = [5.4 * (R() - 0.5), 3.6 * (R() - 0.5), 5.4 * (R() - 0.5)], way = wayOf([{ p: stand, w: 1 }, { p: [lerp(x, g.way[0][0], 0.45) + 0.4 * off[0], stand[1] + 1.5, lerp(z, g.way[0][2], 0.45) + 0.4 * off[2]], w: 1 }, ...g.way.map((p, k) => ({ p: [p[0] + off[0] * (1 + 0.2 * k), p[1] + off[1] * Math.min(1, 0.4 + 0.3 * k), p[2] + off[2] * (1 + 0.2 * k)] as V3, w: 1 }))], 400), t0 = g.t + 0.1 + 1.5 * R() ** 1.3, v = 6.6 + 1.6 * R(), ph = R(), aside = (R() - 0.5) * 3.4, beat = 2.5 + 0.5 * R();
    // (it springs, and its first beats are the hardest)
    const s = (u: number) => (u <= 0 ? 0 : v * (u - 0.9 * (1 - Math.exp(-u / 0.9))) + 0.6 * u), go = (u: number): V3 => { const a = way.at(s(u)).p, b = way.at(s(u) + 0.5).p; return norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); };
    // (it stands looking some other way, and turns on its feet before it springs)
    l.push({ size, at: (t) => { const u = t - t0, k = smooth(0, 0.28, u), d = go(Math.max(u, 0.35)), f = Math.atan2(d[2], d[0]) + aside * smooth(0.25, -0.75, u), up = 0.6 * d[1] * smooth(0.05, 0.7, u), c = Math.sqrt(1 - up * up), p = u <= 0 ? stand : way.at(s(u)).p; return { p, go: norm([Math.cos(f) * c, up, Math.sin(f) * c]), clip: 1, u: 0, ...(u > 0 ? { to: [0, ph + beat * u * (1 + 0.35 * Math.exp(-u)), k] as [number, number, number] } : {}) }; } });
  }
  return l;
})();

const SUN = { az: 13, el: 17 };
// ---- We look into the light among the trunks; up as the first leg is lifted; along with its head; and at last up at it as it goes over.
const YAW = through([[0, 10, 0], [2.4, 10.5], [6, 5.5], [10, -6.5], [15, -16], [20, -20, 0]]), UP = through([[0, 5.2, 0], [2.2, 5.4, 0], [5.4, 10.4], [9.5, 8.6], [14.5, 13.8], [20, 14.6, 0]]);
const camera = (t: number) => { const e = smooth(0, SECS, t), hit = G.shock(t) * 0.045 * Math.sin(t * 19), yaw = (YAW(t) * Math.PI) / 180, pitch = ((UP(t) + hit) * Math.PI) / 180, at: V3 = [-1.6 - 1.2 * e, 1.75 + 0.15 * e, 13.6 - 1.8 * e]; return { at, look: [at[0] + 20 * Math.sin(yaw) * Math.cos(pitch), at[1] + 20 * Math.sin(pitch), at[2] - 20 * Math.cos(yaw) * Math.cos(pitch)] as V3 }; };

// ---- The four, on their islet.
const WHO = [{ at: [-0.7, -0.5], coat: "#c8452c", p: { hat: 1 } }, { at: [0.5, 0.2], coat: "#2f6a94", p: {} }, { at: [1.5, -0.6], coat: "#d9a436", p: { staff: 1 } }, { at: [-1.7, 0.4], coat: "#4f7d4a", p: { hood: 1 } }] as { at: [number, number]; coat: string; p: Record<string, number> }[];
/** They face where it comes from, and turn after its head. */
const facing = (t: number, i: number) => { const h = G.head(clamp(t - 0.25 - 0.12 * i, 0, SECS)), x = ISLE[0] + WHO[i].at[0], z = ISLE[2] + WHO[i].at[1]; return (Math.atan2(h[0] - x, -(h[2] - z)) * 180) / Math.PI; }, TURNED = WHO.map((_, i) => { const l: number[] = []; let a = 60 + 10 * i; for (let k = 0; k <= SECS * 30 + 2; k++) { let d = facing(k / 30, i) - a; d = ((d + 540) % 360) - 180; a += clamp(d, -2.2, 2.2) * 0.07; l.push(a); } return l; }), turned = (i: number, t: number) => { const u = clamp(t * 30, 0, SECS * 30), k = Math.floor(u); return lerp(TURNED[i][k], TURNED[i][k + 1], u - k); };

const LOOK = { bark: ["#24261f", "#46453a", "#726b55", "#a09678"], moss: "#5f7a36", pale: "#cfc4a4", crowns: [["#3a5526", "#63822f", "#9aa840", "#d0cc68"], ["#6a4a1e", "#a87a2c", "#d6aa48", "#f0d680"], ["#5e2a1e", "#96452a", "#c4703a", "#e2a45c"]], vines: ["#728c3c", "#8ea048", "#5c7a34", "#b09848"], bloom: "#e8b8b4" };

function flows(s: Cast): Live[] {
  const R = rng(6), tufts: Tuft[] = [];
  for (let i = 0; i < 90000 && tufts.length < 9000; i++) {
    const x = lerp(-30, 28, R()), z = lerp(-34, 13.6, R() ** 0.7), h = s.ground(x, z);
    if (h < -0.16 || n01(x / 3.5, z / 3.5, 14) < 0.36 || Math.hypot((x - ISLE[0]) / 1.5, z - ISLE[2]) < 1.9 || (z > ISLE[2] && Math.abs(x - ISLE[0]) < 5 && R() < 0.45) || (Math.hypot(x + 1.8, z - 12.6) < 2.6) || (h < 0.03 && R() < 0.72)) continue;
    const c = tone(mix(colour(x, z, 1), hex("#c2b878"), 0.45 * R()), 1.12 + 0.5 * R());
    tufts.push({ p: [x, h, z], slope: [0, 0], h: (h < 0.05 ? 0.6 + 0.4 * R() : 0.2 + 0.3 * n01(x / 3, z / 3, 16)) * (z > -9 && x < -3 ? 0.7 : 1), c: c.map((v) => v ** 2.2) as V3, plume: 0 });
  }
  const lain: { p: V3; c: V3 }[] = [], hues = ["#c8702c", "#dca040", "#efcc64", "#a84a26", "#8a9a44"].map(hex), hung: Shed[] = [];
  for (let i = 0; i < 1300; i++) { const z = 12.5 - 44 * R() ** 0.8, x = (R() - 0.5) * (14 + (14 - z) * 1.5); if (n01(x / 4, z / 4, 60) < 0.46) continue; lain.push({ p: [x, Math.max(0.012, s.ground(x, z) + 0.03), z], c: hues[Math.floor(R() * 5)] }); }
  // leaves come down all the time; more where it goes, off its own trees
  for (let i = 0; i < 230; i++) { const x = lerp(-28, 26, R()), z = lerp(-38, 2, R()); hung.push({ at: [x, 9 + 9 * R(), z], c: hues[i % 5] }); }
  return [
    giant(G, LOOK),
    ...DEER.map((d, i) => beasts({ clips: [{ poses: d.pace.poses, loop: false }], make: (_c, u) => beast(HIND, d.a.pose(d.pace.t(u)), 2), tints: [["#ffffff", "#f0dcc4", "#fff0dc"][i]], sizes: [d.size], at: deerAt(i), wet: [2.4, 12], pull: 0.65, swing: 0.6 })),
    beasts({ clips: EGRET, make: egret(2), tints: EGRETS.map((_, i) => ["#5d6c6a", "#6b7a78", "#51605f"][i % 3]), sizes: EGRETS.map((b) => b.size), at: (i, t) => EGRETS[i].at(t), swing: 0, thin: true, smear: 0.12 }),
    grasses(tufts, { blades: 8, seg: 3, wide: 0.24, seed: 1, thick: 0.013, shadow: false }),
    litter({ at: lain, size: 0.085 }),
    falling({ from: hung, size: 0.075, rest: { at: [-36, -30], side: 66, ground: s.ground, level: 0.01 }, blown: (t) => 0.22 * t, until: 21 }),
    spray({ hits: HITS, each: 46, most: 9000, colour: "#dfe2cc", size: 1.5 }),
    drops({ from: OFF, size: 0.045, colour: "#eef0de" }),
    wakes({ hits: HITS.filter((h) => h.hard > 0.5 && (h.hard < 2 || true)), most: 420, colour: "#e6e6cc", v: [0, 0], life: 3.2 }),
    mist({ from: [...FALLS.map((f) => ({ at: [f.at[0], 0.4, f.at[2]] as V3, t: f.t, size: 2.6, rise: 0.5, strength: 0.16 })), ...Array.from({ length: 9 }, (_, i) => ({ at: [-26 + 7 * i, 0.5, -34 - 3 * (i % 3)] as V3, every: 1.5, size: 5, rise: 0.12, go: [0.5, 0.1] as [number, number], strength: 0.05 }))], dark: "#93b0a0", bright: "#fff0c8", light: () => 0.8, life: 4.5 }),
  ];
}

const scene: Stage = {
  name: "Some of the trunks are legs",
  camera: { ...camera(0), fov: 50 },
  sun: { ...SUN, color: "#ffe0a0", power: 5.4, reach: 58, centre: [0, 6, -18] },
  sky: { top: "#7fb4b4", low: "#ffeec2", glow: "#fff0c0", glowPower: 0.85 },
  ambient: { sky: "#98c4cc", ground: "#687056", power: 1.55 },
  air: { color: "#8cc0b4", glow: "#ffeeb4", density: 0.0155, base: 0, fall: 34, start: 11, shafts: 0.0125 },
  water: { level: 0, shallow: "#5c8474", deep: "#1c4440", ripple: 0.12, size: 130, foam: 0.05, breeze: 0.1, rings: 0.08, swells: FALLS.slice(0, 20).map((f) => ({ at: [f.at[0], f.at[2]] as [number, number], t: f.t, hard: 1 })) },
  ground: { y, colour, far: 260, grain: 0.9 },
  grade: { exposure: 0.98, saturation: 1.12, contrast: 1.1, shadows: "#dcecf4", lights: "#fff8e8", vignette: 0.4 },
  bloom: 1,
  build(s) {
    const R = rng(31), bark = ["#2c2a22", "#54503e", "#847a5c"].map(hex), moss = hex("#5f7a34"), ramp = (t: number): V3 => { const u = clamp(t) * 1.999, i = Math.floor(u); return mix(bark[i], bark[i + 1], u - i); }, skin = (_: number, k: number, p: V3): V3 => mix(ramp(0.5 + 0.5 * Math.sin(k * 2.7 + Math.sin(p[1] * 0.9 + k) * 1.7)), moss, 0.85 * smooth(0.5, 0.7, vnoise(p[0] * 0.8 + 40, p[1] * 0.45 + p[2] * 0.7 + 40, 5) + 0.25 * smooth(2.5, 0, p[1])));
    // the trunks: few, tall, each with its own roots and lean; their crowns are high overhead
    const put: [number, number][] = [], trunk = (x: number, z: number, r: number, h: number) => {
      put.push([x, z]);
      const wood = new Mesh("bark"), fol = new Mesh("foliage", true), g = s.ground(x, z), a = R() * 6.28, l: Limb = { p: [], r: [], w: [] }, d = s.dist(x, z), near = d < 42;
      for (let i = 0; i <= 14; i++) { const u = i / 14; l.p.push([x + Math.cos(a) * (u * u * 2.2 + 0.25 * Math.sin(u * 9)), g - 0.6 + u * h, z + Math.sin(a) * (u * u * 2.2 + 0.25 * Math.sin(u * 7))]), l.r.push(r * (1 - 0.5 * u) * (1 + 1.1 * Math.exp(-u * h * 0.9))), l.w.push(0); }
      tube(wood, l, near ? 24 : 10, skin, { relief: (_, k, p) => 1 + 0.08 * Math.sin(k * 1.7 + Math.sin(p[1] * 0.7) * 1.5) });
      if (near) for (let k = 0; k < 7; k++) { const b = (k / 7) * 6.28 + R(), q: Limb = { p: [], r: [], w: [] }, L = 3 + 2 * R(); for (let j = 0; j <= 7; j++) { const u = j / 7, dd = r * 0.8 + u * r * L, xx = x + Math.cos(b + u * 0.4) * dd, zz = z + Math.sin(b + u * 0.4) * dd; q.p.push([xx, s.ground(xx, zz) + r * 1.3 * (1 - u) ** 2.2 - 0.25 * u, zz]), q.r.push(r * 0.34 * (1 - u) + 0.04), q.w.push(0); } tube(wood, q, 9, skin); }
      for (let k = 0; k < 4; k++) { const q = limbAt(l, 0.2 + 0.5 * R()), e = norm([R() - 0.5, 0.25 + 0.3 * R(), R() - 0.5]), L = 0.8 + 2.2 * R(), end = along(along(q.p, e, L), [0, 1, 0], 0.3); tube(wood, { p: [q.p, along(q.p, e, L * 0.6), end], r: [q.r * 0.3, q.r * 0.18, 0.02], w: [0, 0, 0] }, 6, skin); if (R() < 0.6) crown(fol, end, [0.7 + 0.5 * R(), 0.35, 0.7 + 0.5 * R()], { size: Math.max(0.1, d * 0.0034), cols: ["#5a7a2c", "#90a83c", "#d0c858"].map(hex), R, cover: 0.75 }); }
      for (let k = 0; k < 4; k++) { const q = limbAt(l, 0.8 + 0.2 * R()).p, rr = 2.6 + 2.6 * R(); crown(fol, [q[0] + (R() - 0.5) * 7, q[1] + R() * 2, q[2] + (R() - 0.5) * 7], [rr, rr * 0.45, rr], { size: Math.max(0.22, d * 0.0052), cols: (k % 2 ? ["#3c5a28", "#6c8a34", "#b8b850"] : ["#6a4a1c", "#b0782c", "#e4b04c"]).map(hex), R, cover: 0.78 }); }
      s.add([wood.done(), fol.done()], { tag: "trunks", tree: { moss: 0.7 } });
    };
    ([[-15.2, 6.8, 1.0, 26], [-29, -3.5, 0.9, 27], [9.6, 1.0, 1.15, 27], [-24, -8, 0.85, 25], [21, -12.5, 0.8, 25], [27, -26, 0.8, 27], [8.6, -36.5, 0.75, 26], [-4.5, -33, 0.7, 26], [19.6, -35, 0.85, 27]] as [number, number, number, number][]).forEach(([x, z, r, h]) => trunk(x, z, r, h));
    for (let k = 0; k < 5000 && put.length < 74; k++) { const z = -24 - 110 * R() ** 0.9, x = (R() - 0.5) * (52 - z * 1.3); if (offPath(x, z) < 7.5 || Math.abs((Math.atan2(x + 1.6, 13.6 - z) * 180) / Math.PI - SUN.az) < 2.6 || put.some(([a, b]) => Math.hypot(a - x, b - z) < 7.5)) continue; trunk(x, z, 0.35 + 0.6 * R(), 22 + 8 * R()); }
    for (let i = 0, n = 0; i < 4000 && n < 60; i++) { const x = lerp(-24, 22, R()), z = lerp(-28, 9, R()); if (s.ground(x, z) < 0.14 || Math.hypot(x - ISLE[0], z - ISLE[2]) < 1.7) continue; for (const q of [MODELS["painted-fern"](i, { detail: z > -8 ? 2 : 1 })].flat()) s.add(q, { at: [x, s.ground(x, z) - 0.05, z], scale: 0.9 + 0.7 * R(), turn: R() * 360, tag: "ferns" }); n++; }
    s.model("log", 3, { length: 8, girth: 0.45, roots: 1, detail: 2 }, { x: 5.4, z: 2.2, turn: 155, tag: "log" });
  },
  flows,
  lamps: [{ at: [ISLE[0] + 0.9, 1.8, ISLE[2] + 0.4], color: "#ffa040", power: 1.5, reach: 7 }],
  moving(s, t) {
    WHO.forEach((w, i) => s.model("walker", 1 + i, { detail: 1, gait: "stand", cloak: 1, pack: 1, lantern: i === 1 ? 1 : 0, scarf: 0, coat: w.coat, look: 0.25 + 0.6 * smooth(4 + 0.3 * i, 6.2 + 0.3 * i, t) - 0.35 * smooth(7.5, 9.2, t) * smooth(12, 10.5, t), ...w.p }, { x: ISLE[0] + w.at[0], z: ISLE[2] + w.at[1], turn: turned(i, t), scale: 1.1, tag: "party" }));
  },
  film: { secs: SECS, camera, wind: 0.18, blow: [-0.7, 0.3] },
};
export default scene;
