// A high pass on a clear cold day. The four and their shaggy beasts go in single file along a crest of snow, over a deep valley; opposite stands a great white wall, snow blowing off its summit. High on it something lets go: a cloud of powder comes down, slowly as it
// seems from here, and does not stop at the bottom. The file halts; the beasts lift their heads; then they press on, and at the end the cloud stands up behind them, higher than the crest. We look north (-z) over the file at the wall; the sun is at our right.
import type { Cast, Stage, V3 } from "../stage";
import { beasts, type Now } from "../beasts";
import { chaff, cloths, type Live } from "../flow";
import { mist } from "../river";
import { billows, gathered, type Billow } from "../billows";
import { YAKS, yak, yakOf } from "../yak";
import { through, way } from "../steps";
import { MODELS } from "../../models/index";
import type { MeshData } from "../../models/types";
import { clamp, hex, lerp, mix, norm, rng, smooth, tone } from "../../models/mesh";
import { vnoise } from "../../../vista/common";

const n01 = (x: number, z: number, k: number) => vnoise(x + 6000, z + 6000, k), TAU = Math.PI * 2, rad = Math.PI / 180, SECS = 20, SUN = { az: 38, el: 23 };
// ---- Their way along the crest, and the crest.
const PATH = way([[-52, 9], [-30, 1.5], [-14, -4.6], [2, -8.6], [18, -12.4], [34, -18.5], [52, -28], [76, -42]], 0, 3), LINE = Array.from({ length: 130 }, (_, i) => PATH.at(i * 1.02)), onPath = (x: number, z: number) => { let d = 1e9, side = 0; for (const [i, q] of LINE.entries()) { const e = Math.hypot(q[0] - x, q[1] - z); if (e < d) (d = e), (side = z - q[1] + 0 * i); } return { d, side }; };
const FALL = { t: 1.9, pull: 11.5, most: 74 }, FRONT = (t: number) => { const a = t - FALL.t, v = FALL.most / FALL.pull, s = a <= 0 ? 0 : a < v ? 0.5 * FALL.pull * a * a : 0.5 * FALL.pull * v * v + FALL.most * (a - v); return s < 800 ? s : 800 + 130 * (1 - Math.exp(-(s - 800) / 130)); /* (our slope stops it) */ }, TOPZ = -1010;
const mid = (s: number): [number, number] => [66 - 66 * smooth(0, 640, s) + 24 * Math.sin(s / 150 + 0.6) - 12 * smooth(640, 980, s), TOPZ + s], wide = (s: number) => 52 + 92 * smooth(20, 520, s) + 150 * smooth(540, 930, s);
/** How near the top of one of its great ridges a place is (0 to 1). */
const ribAt = (x: number, z: number) => 1 - Math.abs(n01((x + 60 * (n01(x / 230, z / 330, 14) - 0.5)) / 185, z / 760, 12) - 0.5) * 2;
const wall = (x: number, z: number): number => {
  // broad faces of snow between ridges that come down from the summits, a little out of line; steep and broken only near the ridges
  const u = (-z - 430) / 620, k = u < 0.93 ? clamp(u) : 0.93 + 0.07 * (1 - Math.exp(-(u - 0.93) / 0.07)), n1 = n01(x / 190, z / 190, 11) - 0.5, warp = 60 * (n01(x / 230, z / 330, 14) - 0.5), rid = (w: number, l: number, q: number) => 1 - Math.abs(n01((x + warp) / w, z / l, q) - 0.5) * 2, big = rid(185, 760, 12), some = rid(86, 170, 13), small = rid(27, 40, 17), fine = n01(x / 9, z / 13, 15) - 0.5, s = z - TOPZ, sc = clamp(s, 0, 620), [cx] = mid(sc), bed = Math.exp(-(((x - cx) / (wide(sc) * 0.95)) ** 2)) * smooth(-90, 40, s),
    crown = 0.8 + 0.22 * (n01(x / 260, 3, 16) - 0.3) + 0.42 * Math.exp(-(((x - 205) / 150) ** 2)) + 0.2 * Math.exp(-(((x + 190) / 130) ** 2)) + 0.05 * Math.exp(-(((x - 40) / 90) ** 2));
  if (u < 0) return -268 + 20 * n1 + 5 * fine;
  const up = 700 * crown * k ** 1.22, // (ice that hangs on the faces, in steps)
    lev = (up + 60 * n1) / 88, shelf = (Math.floor(lev) + smooth(0.45, 1, lev - Math.floor(lev)) - lev) * 88 * 0.42 * smooth(0.35, 0.6, n01(x / 120, z / 160, 18)), rough = (125 * (big ** 1.7 - 0.42) * (0.15 + 0.9 * k) + 24 * (some ** 2 - 0.33) * (0.2 + k) * (0.2 + big) + 7 * (small ** 2 - 0.3) * (0.1 + big ** 3) + shelf) * smooth(0, 0.2, k) * (1 - 0.88 * bed) - 46 * bed * k ** 0.7;
  return -268 + up + rough + 3 * fine - (u > 1 ? 2600 * (u - 1) ** 2 + 60 * (u - 1) : 0);
};
const y = (x: number, z: number): number => {
  if (z < -330) return wall(x, z);
  const { d, side } = onPath(x, z), n2 = n01(x / 13, z / 13, 4) - 0.5, n3 = n01(x / 3.2, z / 3.2, 5) - 0.5, zc = z - side, over = -(z - zc) - 5.5 - 3 * n2; // (how far beyond the crest)
  let g = 1.5 * n2 + 0.4 * n3 + 0.16 * (n01(x / 1.1, z / 3.4, 7) - 0.5) + 0.9 * smooth(4, 26, side) * (1 + 1.2 * n2) + 0.05 * Math.max(0, side - 8);
  // the wind has drawn the snow out over the drop, in a lip; then it goes down
  g += 0.5 * smooth(-3.6, 0, over) * smooth(1.4, 0, over);
  if (over > 0) g -= 1.1 * over + 0.016 * over * over * smooth(60, 0, over) + 0.0 + 18 * (n01(x / 40, z / 40, 6) - 0.5) * smooth(10, 70, over);
  // the trodden way: a trench with the snow heaped at its sides
  g += -0.36 * Math.exp(-((d / 0.62) ** 4)) + 0.12 * Math.exp(-(((d - 1.05) / 0.35) ** 2)) - 0.08 * n3 * Math.exp(-((d / 0.7) ** 2));
  return lerp(Math.max(g, -268), wall(x, z), smooth(-270, -330, z));
};

// ---- The powder: heaps thrown up all along its front as it comes, that fall behind it, swell and hang; larger the farther down.
const POWDER: Billow[] = (() => {
  const R = rng(19), l: Billow[] = [];
  for (let t = FALL.t; t < SECS + 0.3; t += t < 7 ? 0.02 : FRONT(t) < 600 ? 0.0135 : 0.0026) {
    const F = FRONT(t), near = smooth(560, 700, F), speed = (FRONT(t + 0.1) - FRONT(t - 0.1)) / 0.2, s = Math.max(0, F - 14 * R()), w = (R() * 2 - 1) * (0.35 + 0.65 * R()), W = 46 + 92 * smooth(20, 420, F) + 100 * smooth(520, 920, F), [x, z] = mid(s), [x2, z2] = mid(s + 4), px = x + w * W, g = y(px, z), g2 = y(px + x2 - x, z2), dl = Math.hypot(x2 - x, g2 - g, z2 - z), big = lerp(10 + 24 * smooth(0, 380, F), 17, near), r = big * (0.45 + 1.1 * R() ** 2) * (1 - 0.35 * Math.abs(w)), k = speed * (0.62 + 0.3 * R()),
      // (on our side it is thrown up in towers, some higher than others)
      tower = smooth(0.3, 0.75, n01(px / 62, t * 0.55, 41)) * (1 - 0.6 * w * w), jump = near * (38 + 50 * tower) * (0.45 + 0.55 * R()) * (1 - 0.3 * smooth(0.7, 1.5, r / big)), up = near * R() * (38 + 44 * tower);
    // (it comes over the ground in front and is rolled up and back)
    l.push({ p: [px, g + r * 0.35 + up, z], t, v: [((x2 - x) / dl) * k + w * 9, ((g2 - g) / dl) * k * 0.92 + 5 + 9 * R() * smooth(0, 300, F) + jump, ((z2 - z) / dl) * k], r, life: near > 0 ? 8 + 5 * R() : 8.6 + 0.9 * R(), drag: 0.42 + 0.2 * R(), rise: 1.2 + 2.2 * R() });
  }
  const from = l.findIndex((b) => FRONT(b.t) > 600); const mid1 = l.findIndex((b) => FRONT(b.t) > 330); /* (the first of it may fall apart high up, as it does) */ return [...l.slice(0, mid1), ...gathered(l.slice(mid1, from), 3, 0.25, 0, 0.5, 0.96), ...gathered(l.slice(from), 4, 0.25)];
})();

/** Which way each corner of a model faces. */
const normalsOf = (d: MeshData): Float32Array => {
  const n = new Float32Array(d.positions.length), P = d.positions, I = d.indices ?? Uint32Array.from({ length: P.length / 3 }, (_, i) => i);
  for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const q of [a, b, c]) for (let k = 0; k < 3; k++) n[q + k] += f[k]; }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; (n[i] /= l), (n[i + 1] /= l), (n[i + 2] /= l); }
  return n;
};

// ---- The file: who, how far behind the first, and how each comes to a stop and goes on.
interface One { back: number; kind: "yak" | "man"; size: number; i: number; lag: number }
const FILE: One[] = [], GAIT = { yak: 1.62 };
{ let b = 0; for (const [i, k] of ["man", "yak", "yak", "man", "yak", "yak", "yak", "man", "yak", "yak", "man"].entries()) { const size = k === "man" ? 1.16 : [1.92, 1.8, 2.02, 1.74, 1.9, 1.98, 1.7][FILE.filter((q) => q.kind === "yak").length % 7]; b += k === "man" ? 2.6 : 3.4; FILE.push({ back: b, kind: k as One["kind"], size, i, lag: 0.16 * i }); b += k === "man" ? 0.6 : 2.0; } }
/** How far the first has gone. */
const LEAD = through([[-2, 0, 1.2], [4.9, 8.28, 1.2], [6.3, 9.1, 0], [12.6, 9.1, 0], [14.4, 10.5, 1.55], [22, 23.2, 1.75]]), goneBy = (o: One, t: number) => 63 + LEAD(t - o.lag) - o.back, halted = (o: One, t: number) => smooth(5.6, 6.8, t - o.lag) * smooth(13.4, 12.6, t - o.lag);
/** The stride of a beast at its size (steps.ts, WALK at a slow walk). */
const strideOfYak = (size: number) => size * 1.0;
const yakAt = (o: One) => (_: number, t: number): Now => { const s = goneBy(o, t), [x, z] = PATH.at(s), [gx, gz] = PATH.go(s), h = (a: number) => { let e = 0; for (let i = -2; i <= 2; i++) { const [p, q] = PATH.at(s + a + 0.35 * i); e += y(p, q) / 5; } return e; }, // (its legs take up the small bumps)
  k = halted(o, t), go: V3 = norm([gx * 1.6, h(0.8 * o.size * 0.5) - h(-0.8 * o.size * 0.5), gz * 1.6]); return { p: [x, (h(0.5) + h(-0.5)) / 2 - 0.05, z], go, clip: 0, u: s / strideOfYak(o.size) + 0.37 * o.i, ...(k > 0 ? { to: [1, t * 0.24 + 0.31 * o.i, k] as [number, number, number] } : {}) }; };
const manAt = (o: One, t: number) => { const s = goneBy(o, t), [x, z] = PATH.at(s), [gx, gz] = PATH.go(s); return { x, z, turn: (Math.atan2(-gz, gx) * 180) / Math.PI, s }; };
const COATS = [["#c63a22", "hood", 1], ["#dca02c", "hood", 0], ["#2f6c9c", "bare", 1], ["#4c7c40", "hood", 1]] as const, YAK_LOOKS = [{ coat: "#94694a", blanket: "#a8402c", load: ["#b9a27a", "#94683c", "#5f6f80"] }, { coat: "#5f5048", blanket: "#2f5f86", load: ["#a88a5a", "#b8a888"] }, { coat: "#b07c4c", blanket: "#c08a2c", load: ["#8a5a3c", "#a89468", "#a8402c"] }, { coat: "#c2ad96", blanket: "#7c2f3a", load: ["#b9a27a", "#6c7c5c"], pale: "#c8bca8" }, { coat: "#735647", blanket: "#3f6f5c", load: ["#94683c", "#b9a27a", "#b8a888"] }, { coat: "#a0754c", blanket: "#a8402c", load: ["#5f6f80", "#a88a5a"] }, { coat: "#dccab0", blanket: "#2f5f86", load: ["#b8a888"], pale: "#d8ccb8" }];

const EYE0: V3 = [-8.5, 9.6, 17.5], YAW = through([[0, 11, 0], [5, 12], [10, 8.5], [15, 7], [20, 9, 0]]), UP = through([[0, -1.5, 0], [4, 1.8], [8, 1.0], [13, -2.2], [17, -0.5], [20, 2.2, 0]]);
const camera = (t: number) => { const e = smooth(0, SECS, t), q = Math.max(0, t - 17.5) * 0.05, a = (YAW(t) + q * Math.sin(t * 23)) * rad, b = (UP(t) + q * Math.sin(t * 29 + 1)) * rad, at: V3 = [EYE0[0] + 3.6 * e, EYE0[1] + 0.2 * e, EYE0[2] - 1.6 * e]; return { at, look: [at[0] + 20 * Math.sin(a) * Math.cos(b), at[1] + 20 * Math.sin(b), at[2] - 20 * Math.cos(a) * Math.cos(b)] as V3 }; };
const SNOW = hex("#eef2f8"), ROCK = hex("#5a5e6c"), ICE = hex("#b9d0e6");

function flows(_: Cast): Live[] {
  const R = rng(4), yaks = FILE.filter((o) => o.kind === "yak"), men = FILE.filter((o) => o.kind === "man"), plume: Parameters<typeof mist>[0]["from"] = [], low: typeof plume = [], after: typeof plume = [];
  // snow that blows off the summits, all the time; along the crest at our feet; and what hangs in the air where the slide has been
  for (let i = 0; i < 34; i++) { const x = lerp(-330, 420, (i + R()) / 34); let top = -1e9, tz = -1000; for (let z = -900; z > -1130; z -= 12) { const h = wall(x, z); if (h > top) (top = h), (tz = z); } plume.push({ at: [x, top + 6, tz], every: 0.9, size: 30 + 24 * R(), rise: 12, go: [60, 0], strength: 0.17 }); }
  for (let i = 0; i < 46; i++) { const s = lerp(4, 110, (i + R()) / 46), [x, z] = PATH.at(s); low.push({ at: [x + 2 * R(), y(x, z - 3.5) + 0.25, z - 3.6 - 1.4 * R()], every: 0.42, size: 1.5 + 1.2 * R(), rise: 0.35, go: [9, -2], strength: 0.17 }); }
  for (let i = 0; i < 130; i++) { const t = 4.6 + 15.2 * (i / 130), F = FRONT(t), s = Math.max(4, F - 30 - 150 * R() ** 1.4), w = (R() * 2 - 1) * 0.8, [x, z] = mid(s), px = x + w * wide(s), h = y(px, z); after.push({ at: [px, h + (14 + 34 * smooth(100, 700, s)) * (0.5 + 0.7 * R()), z], t, size: 26 + 44 * smooth(60, 700, s), rise: 16, go: [8, 26], strength: 0.36 }); }
  for (let i = 0; i < 90; i++) { const t = 16.4 + 3.6 * (i / 90), F = FRONT(t), s = F - 10 - 150 * R(), [x, z] = mid(s), px = x + (R() * 2 - 1) * 230, h = y(px, z); after.push({ at: [px, h + 30 + 70 * R(), z], t, size: 26 + 22 * R(), rise: 20 + 10 * R(), go: [10, 50], strength: 0.4 }); }
  for (let i = 0; i < 60; i++) { const t = 16.9 + 3.1 * (i / 60) ** 0.8, x = lerp(-44, 60, R()), z = -22 - 10 * R(); after.push({ at: [x, y(x, z) + 4 + 7 * R(), z], t, size: 7 + 6 * R(), rise: 5, go: [8, 13], strength: 0.2 }); }
  return [
    billows({ list: POWDER, sun: SUN, fine: 9, foot: [-268, 260], colours: { light: "#fff0da", shade: "#bccff4", deep: "#4f72c0" } }),
    ...yaks.map((o, i) => beasts({ clips: YAKS, make: yak(yakOf(YAK_LOOKS[i % 7]), o.size), tints: ["#ffffff"], sizes: [o.size], at: yakAt(o), front: 0.9, rear: -0.85, middle: 0.9, head: 0.9, wet: [2.5, 9], pull: 0.4, swing: 0.7 })),
    cloths(men.map((o, i) => { const m = manAt(o, 8); return { at: [m.x, y(m.x, m.z) + 1.44 * o.size, m.z] as V3, turn: m.turn, colour: COATS[i][0], long: 1.5, top: 0.5, hem: 1.2, seed: 0.2 + 0.23 * i }; }).slice(0, 0)),
    mist({ from: [...plume, ...after], dark: "#a9bede", bright: "#fffaf0", light: () => 0.85, life: 5.2, most: 900 }),
    mist({ from: low, dark: "#b4c8e6", bright: "#ffffff", light: () => 0.9, life: 1.5, most: 700 }),
    chaff({ n: 900, at: [4, 5, -8], box: [46, 11, 30], colour: "#ffffff", size: 0.035 }),
  ];
}

const scene: Stage = {
  name: "The white wall",
  camera: { ...camera(0), fov: 46 },
  sun: { ...SUN, color: "#ffeed4", power: 6.6, reach: 62, centre: [10, 0, -14] },
  sky: { top: "#1b4a98", low: "#86b2e2", glow: "#ffe9bc", glowPower: 0.26, clouds: 0.04, cloudColor: "#ffffff", cloudShade: "#b8cce6" },
  ambient: { sky: "#6a98e0", ground: "#d6e0f2", power: 1.45 },
  air: { color: "#7da4dc", glow: "#ffe9c4", density: 0.00045, base: -200, fall: 420, start: 60, sky: 0.008, shafts: 0.0002 },
  ground: { y, far: 2400, fine: [400, 1240, 5.5], grain: 0.35,
    colour: (x, z, h, sl) => {
      if (z < -330) { const [cx] = mid(clamp(z - TOPZ, 0, 680)), bed = Math.exp(-(((x - cx) / (wide(clamp(z - TOPZ, 0, 680)) * 0.8)) ** 2)), r = smooth(0.74, 0.86, ribAt(x, z) + 0.42 * (n01(x / 34, z / 60, 24) - 0.5) + 0.3 * (n01(x / 9, h / 6, 27) - 0.5)) * smooth(-170, -20, h) * smooth(0.7, 1.05, sl) * (1 - bed), st = n01(x / 90, h / 9 + x / 200, 25); return mix(mix(SNOW, ICE, 0.5 * smooth(0.5, 0.8, n01(x / 60, z / 90, 26))), mix(ROCK, hex("#7c7580"), st), r); }
      const { d } = onPath(x, z); return mix(mix(SNOW, ICE, 0.35 * smooth(0.45, 0.8, n01(x / 7, z / 2.4, 21)) + 0.2 * smooth(0.6, 0.8, n01(x / 2, z / 0.8, 22))), hex("#c9d4e2"), 0.5 * Math.exp(-((d / 0.7) ** 4))); } },
  grade: { exposure: 0.92, saturation: 1.1, contrast: 1.1, shadows: "#e2ecff", lights: "#fffaf0", vignette: 0.28 },
  bloom: 0.8,
  build(s) {
    // rock that stands out of the snow on our side: a frame for the picture, and something to lean on
    const R = rng(8), // (snow lies on whatever faces up; below, the rock is warm grey)
      snowy = (d: MeshData, k: number, lie = 0.42): MeshData => { const n = normalsOf(d); return { ...d, colors: Float32Array.from(d.colors, (v, i) => { const q = Math.floor(i / 3) * 3, up = smooth(lie, lie + 0.16, n[q + 1] + 0.3 * (n01(d.positions[q] * 2.1, d.positions[q + 2] * 2.1, 31) - 0.5)); return lerp(Math.min(1, v * k), [0.93, 0.95, 0.98][i % 3], up); }) }; };
    for (const [x, z, k, t] of [[-25.5, -7.8, 0.8, 20], [-28, -5.4, 0.7, 140], [27, -24.5, 1.2, 70], [31.5, -25.5, 1.0, 200], [7.6, 3.6, 0.42, 30]]) { const g = y(x, z); for (const q of [MODELS["painted-outcrop-shale"](Math.round(x + 90), { detail: 2 })].flat()) s.add(snowy(q, 1.7, 0.72), { at: [x, g - 0.8 * k, z], scale: k, turn: t, lean: [6 * R(), -6 * R()], tag: "rocks" }); }
    // the line of cairns that marks the way
    for (const u of [12, 40, 68, 92]) { const [x, z] = PATH.at(u), [gx, gz] = PATH.go(u); let h = 0; for (let j = 0; j < 6; j++) { const r = 0.4 * (1 - j * 0.12); for (const q of [MODELS["painted-stone-shale"](u + j, { detail: 2 })].flat()) s.add(snowy(q, 1.8, j === 5 ? 0.4 : 0.8), { at: [x + gz * 1.7, y(x + gz * 1.7, z - gx * 1.7) - 0.1 + h, z - gx * 1.7], scale: r * 1.25, turn: 70 * j, tag: "cairns" }); h += r * 0.62; } }
    void tone; void TAU; void GAIT;
  },
  flows,
  moving(s, t) { FILE.filter((o) => o.kind === "man").forEach((o, i) => { const m = manAt(o, t), k = halted(o, t), look = lerp(0.05, 0.55, k) * smooth(3.6, 4.6, t); s.model("walker", 1 + i, { detail: 2, gait: k > 0.6 ? "stand" : "walk", phase: (((m.s / o.size) % 1) + 1) % 1, cloak: 1, pack: 1, lantern: 0, scarf: 1, coat: COATS[i][0], head: COATS[i][1], staff: COATS[i][2], look }, { x: m.x, z: m.z, y: y(m.x, m.z) - 0.04, turn: m.turn + 34 * k, scale: o.size, tag: "party" }); }); },
  film: { secs: SECS, camera, wind: (t) => 0.55 + 0.6 * smooth(16.5, 19.5, t), blow: [0.9, -0.2] },
};
export default scene;
