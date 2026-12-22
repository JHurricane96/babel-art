// The storm comes over the grassland. Late sun from behind us on the near hills; a thunderstorm stands over the
// valley; a herd of wild horses comes up out of it and by us; the four stand on a knoll and watch, cloaks out on
// the wind. All that flows is worked out on the graphics card (../flow.ts, ../storm.ts). North is -z.
import type { Cast, Stage, V3 } from "../stage";
import { chaff, cloths, dust, grasses, herd, lightning, type Coat, type Step, type Tuft } from "../flow";
import { KINDS, bird, tree } from "../kit";
import { clamp, hex, lerp, mix, norm, rng, smooth, tone } from "../../models/mesh";
import { vnoise } from "../../../vista/common";

const n01 = (x: number, z: number, k: number) => vnoise(x + 5000, z + 5000, k),
  TAU = Math.PI * 2;

// ---- The land: a shoulder of grass, the valley with its river, tablelands beyond.
const river = (x: number) => -322 + 40 * Math.sin(x / 88 + 0.9) + 17 * Math.sin(x / 37 + 1);
/** Tables of rock: middle, half sizes, height. */
const TABLES: [number, number, number, number, number][] = [
  [330, -900, 190, 120, 128],
  [560, -1150, 210, 170, 172],
  [120, -1300, 90, 80, 104],
  [178, -760, 26, 24, 82],
  [-560, -1250, 260, 150, 96],
  [-840, -1000, 190, 170, 118],
];
const y = (x: number, z: number): number => {
  const r = Math.hypot(x, z),
    // (the brow comes nearer on the right, where the land opens)
    brow = lerp(-22, -5, smooth(-4, 16, x)) - 9 * smooth(-30, -90, x) * Math.sin(x / 40),
    d0 = clamp((brow - z) / 118),
    down = d0 * d0 * (3 - 2 * d0),
    roll = (n01(x / 58, z / 58, 1) - 0.5) * 7 + (n01(x / 19, z / 19, 2) - 0.5) * 1.5,
    knoll = 2.7 * Math.exp(-(((x + 8.5) / 6.5) ** 2 + ((z + 12.5) / 5.5) ** 2));
  let g = lerp(36, 0, down) + roll * lerp(0.5, 1, smooth(20, 90, r)) + knoll;
  if (z < -120) {
    const d = Math.abs(z - river(x));
    g += 9 * (n01(x / 170, z / 170, 3) - 0.5) * smooth(-230, -420, z) + 0.022 * Math.max(0, -z - 420);
    g = lerp(g, -7.5, smooth(64, 13, d));
    for (const [cx, cz, a, b, h] of TABLES) {
      const u = Math.hypot((x - cx) / a, (z - cz) / b);
      if (u > 2) continue;
      const m = (1 - u) * Math.min(a, b) + 34 * (n01(x / 62, z / 62, 7) - 0.5) + 13 * (n01(x / 17, z / 17, 8) - 0.5);
      g += h * (0.3 * smooth(-0.8 * h, 2, m) + 0.42 * smooth(0, 9, m) + 0.28 * smooth(15, 24, m));
    }
    const far = smooth(1700, 2700, r);
    if (far) g += far * (60 + 190 * Math.abs(n01(x / 420, z / 420, 11) - 0.5) * 2 * (0.5 + n01(x / 130, z / 130, 12)));
  }
  return g;
};
const straw = hex("#a28d5c"), olive = hex("#5d7442"), rust = hex("#8c5c3c"), dark = hex("#3f5432"), pale = hex("#b9ae86");
/** The grass's colour: it changes in long drifts, and with the wet of the ground. */
const hue = (x: number, z: number): V3 => {
  let c = mix(straw, olive, smooth(0.34, 0.66, n01(x / 27, z / 27, 21)));
  c = mix(c, rust, 0.75 * smooth(0.55, 0.8, n01(x / 15, z / 21, 22)));
  c = mix(c, olive, 0.75 * smooth(0.5, 0.72, n01(x / 7, z / 5, 28)));
  c = mix(c, pale, 0.5 * smooth(0.6, 0.85, n01(x / 11, z / 9, 23)));
  return mix(c, dark, 0.6 * smooth(0.55, 0.8, n01(x / 90, z / 60, 24)) * smooth(10, 60, Math.hypot(x, z)));
};
const BEDS = ["#a5674a", "#b67e58", "#93573f", "#c29a72", "#a0614a", "#ae7a58"];

// ---- The herd: up out of the valley, round the knoll, and by.
const WAY: [number, number][] = [[-420, -300], [-330, -282], [-240, -272], [-160, -258], [-96, -232], [-40, -196], [0, -150], [14, -104], [11, -66], [4, -40], [4, -24], [9, -11], [23, -1], [56, 9], [100, 16], [160, 20]];
/** A smooth way through points: gives a place s metres along it, `r` to the right of its middle. */
export const route = (WAY: [number, number][]) => {
  const pts: V3[] = [];
  let s = 0;
  for (let i = 0; i < WAY.length - 1; i++)
    for (let k = 0; k < 24; k++) {
      const t = k / 24, q = (j: number) => WAY[clamp(j, 0, WAY.length - 1)], [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)],
        f = (e: 0 | 1) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3),
        p: V3 = [f(0), f(1), 0];
      if (pts.length) s += Math.hypot(p[0] - pts[pts.length - 1][0], p[1] - pts[pts.length - 1][1]);
      p[2] = s;
      pts.push(p);
    }
  return (at: number, r: number): [number, number] => {
    let lo = 0, hi = pts.length - 2;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (pts[m][2] <= at) lo = m; else hi = m - 1; }
    const a = pts[lo], b = pts[lo + 1], t = (at - a[2]) / (b[2] - a[2]), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    return [lerp(a[0], b[0], t) - (dz / l) * r, lerp(a[1], b[1], t) + (dx / l) * r];
  };
};
const way = route(WAY);
export const COATS: Coat[] = [
  { coat: "#74503f", dark: "#2a1c18", hair: "#241a17" },
  { coat: "#8a624a", dark: "#33221a", hair: "#2a1d18" },
  { coat: "#a68e70", dark: "#40302a", hair: "#33261f" },
  { coat: "#4a3a34", dark: "#241c1a", hair: "#2c2320" },
  { coat: "#925f46", dark: "#74452f", hair: "#ecd0a0" },
  { coat: "#d6d0c2", dark: "#8a857c", hair: "#f2ecde" },
  { coat: "#69483a", dark: "#2c201b", hair: "#2a1e1a" },
  { coat: "#a08c78", dark: "#443a34", hair: "#4c4036" },
];
export const N = 190;
const H = rng(66),
  EACH = Array.from({ length: N }, (_, i) => {
    const lead = i / N;
    return { s: 566 - 360 * lead ** 1.12 + 7 * (H() - 0.5), r: (H() - 0.5) * lerp(7, 15, smooth(0, 0.3, lead)), v: 13.2 + 1.1 * (H() - 0.5), k: H(), stride: 6.3 + 0.7 * (H() - 0.5), wob: H() * TAU, size: 0.92 + 0.16 * H() };
  });
/** Where each of the herd is, on any land and way. `late`: how far back along it (m) they start. */
export const running = (y: (x: number, z: number) => number, way: ReturnType<typeof route>, late = 0) => (i: number, t: number): Step => {
  const h = EACH[i], s = h.s - late + h.v * t + 1.2 * Math.sin(t * 0.7 + h.wob), spot = (d: number) => way(s + d, h.r + 1.1 * Math.sin((s + d) / 19 + h.wob)),
    [x, z] = spot(0), [ax, az] = spot(-0.8), [bx, bz] = spot(0.8), go = norm([bx - ax, y(bx, bz) - y(ax, az), bz - az]);
  return { p: [x, y(x, z) - 0.04, z], go, up: [0, 1, 0], phase: h.k + (h.v * t) / h.stride };
};
const horseAt = running(y, way);

// ---- Who watches.
const WHO: { x: number; z: number; coat: string; cloak: string; turn: number; p: Record<string, string | number> }[] = [
  { x: -6.4, z: -11.9, coat: "#7a2c20", cloak: "#c63a22", turn: 62, p: { head: "hood", staff: 1 } },
  { x: -7.8, z: -12.8, coat: "#6a5228", cloak: "#dca02c", turn: 84, p: { head: "hood", staff: 0 } },
  { x: -9.1, z: -12.2, coat: "#2c4460", cloak: "#2f6c9c", turn: 74, p: { head: "bare", staff: 0 } },
  { x: -5.1, z: -12.9, coat: "#38502c", cloak: "#4c7c40", turn: 50, p: { head: "hood", staff: 1 } },
];
const EYE: V3 = [2.4, y(2.4, 6) + 3.5, 6];

function flows(s: Cast) {
  const R = rng(4), g = s.ground,
    tufts = (n: number, r0: number, r1: number, h: number): Tuft[] => {
      const out: Tuft[] = [];
      while (out.length < n) {
        const a = lerp(-1.02, 1.12, R()), r = Math.sqrt(lerp(r0 * r0, r1 * r1, R())), x = EYE[0] + Math.sin(a) * r, z = EYE[2] - Math.cos(a) * r, e = 0.6;
        // trodden on the knoll, thin on steep ground
        if (R() < 0.75 * Math.exp(-(((x + 7) / 3.4) ** 2 + ((z + 12.4) / 1.6) ** 2)) || Math.abs(z - river(x)) < 15) continue;
        const c = hue(x, z);
        out.push({ p: [x, g(x, z), z], slope: [(g(x + e, z) - g(x - e, z)) / (2 * e), (g(x, z + e) - g(x, z - e)) / (2 * e)], h: h * (0.62 + 0.75 * n01(x / 9, z / 9, 6)), c: c.map((v) => v ** 2.2) as V3, plume: 0.62 * Math.max(0, n01(x / 13, z / 10, 5) * 1.7 - 0.72) });
      }
      return out;
    };
  return [
    grasses(tufts(5200, 1.2, 21, 0.6), { blades: 16, seg: 4, wide: 0.32, seed: 1 }),
    grasses(tufts(11000, 19, 70, 0.62), { blades: 9, seg: 3, wide: 0.5, seed: 2, thick: 0.02 }),
    grasses(tufts(15000, 66, 215, 0.66), { blades: 6, seg: 2, wide: 1.2, seed: 3, thick: 0.03, shadow: false }),
    herd({ coats: Array.from({ length: N }, (_, i) => ({ ...COATS[Math.floor(rng(i + 40)() * COATS.length)], ...(i === N - 1 ? COATS[5] : {}), size: EACH[i].size })), at: horseAt, near: 60 }),
    cloths(WHO.flatMap((w, i) => {
      const b = y(w.x, w.z);
      return [{ at: [w.x, b + 1.44, w.z] as V3, turn: w.turn, colour: w.cloak, long: 1.35, top: 0.46, hem: 1.25, seed: 0.2 + 0.23 * i }, ...(i % 2 ? [] : [{ at: [w.x, b + 1.5, w.z] as V3, turn: w.turn, colour: i ? "#d8c49a" : "#e8d6ac", long: 1.5, top: 0.1, hem: 0.16, seed: 0.7 + 0.1 * i }])];
    })),
    chaff({ n: 260, at: [EYE[0], EYE[1] - 2.2, EYE[2] - 16], box: [22, 5, 16], colour: "#d8b870", size: 0.03 }),
    dust({ n: N, at: horseAt, colour: "#b39a72", reach: 210, strength: 0.5, size: 1.25 }),
    lightning({ from: [330, 560, -2100], to: [262, 0, -2100], wide: 2.6, seed: 5, on: (t) => strike(t, 4.4) }),
    lightning({ from: [-250, 600, -2200], to: [-318, 0, -2200], wide: 2.4, seed: 11, on: (t) => strike(t, 8.3) }),
  ];
}
/** A stroke at `a` seconds: it flares, dies, and flares again. */
export const strike = (t: number, a: number) => [[0, 1], [0.1, 0.55], [0.19, 0.9]].reduce((m, [d, k]) => (t >= a + d ? Math.max(m, k * Math.exp(-(t - a - d) / 0.075)) : m), 0);

const camera = (t: number) => {
  const e = smooth(0, 10, t) * 0.6 + 0.4 * (t / 10), x = EYE[0] + 0.7 * e, z = EYE[2] - 1.2 * e;
  return { at: [x, EYE[1] + 2.2 * e, z] as V3, look: [x + lerp(-6.5, -3.5, smooth(0.1, 1, e)), EYE[1] + lerp(2.8, 3.6, e), z - 60] as V3 };
};

const scene: Stage = {
  name: "The storm comes",
  camera: { ...camera(0), fov: 45 },
  sun: { az: 216, el: 17, color: "#ffc88c", power: 5.2, reach: 66, centre: [2, 32, -36], patches: { size: 230, cover: 0.5, speed: 20, clear: [0, -85, 175], seed: 2.5 } },
  sky: { top: "#2a4460", low: "#a5a896", clouds: 0.5, cloudColor: "#8f9aa4", cloudShade: "#4c5c6e", storm: { az: -7, far: 9, top: 5.8, base: 0.98, sun: "#d9a873", sky: "#62758f", under: "#1b2a3b", rain: "#465664", lit: { az: 122, el: 22 }, pace: 5, px: 640, view: { az: 2, wide: 116, low: -2, high: 50 } } },
  ambient: { sky: "#7d95b8", ground: "#7a6a4a", power: 1.35 },
  air: { color: "#738592", glow: "#a8a08c", density: 0.00026, base: 0, fall: 260, start: 70, sky: 0.22 },
  water: { level: -4.2, shallow: "#5c7068", deep: "#33464c", ripple: 0.5, size: 900, foam: 0.1 },
  ground: { y, far: 3300, sheen: 0.55, grain: 0.8, fine: [640, 1240, 6], beds: { colours: BEDS, thick: 7, from: 0.3, reach: 1500 },
    colour: (x, z, h, sl) => {
      const r = Math.hypot(x, z);
      let c = tone(hue(x, z), lerp(0.8, 1.05, smooth(20, 160, r)));
      c = mix(c, hex("#7c8a44"), 0.55 * smooth(-110, -160, z) * smooth(0.3, 0.7, n01(x / 46, z / 30, 27)));
      c = mix(c, hex("#5c6a34"), 0.6 * smooth(90, 30, Math.abs(z - river(x))) * smooth(-120, -200, z));
      c = mix(c, hex("#9a6a48"), smooth(0.55, 0.9, sl) * 0.8);
      return mix(c, hex("#5a6058"), 0.5 * smooth(1600, 2400, r) + 0.0 * h);
    } },
  bloom: 0.8,
  ao: 0.9,
  grade: { exposure: 1.0, saturation: 1.1, contrast: 1.09, shadows: "#dfe8ff", lights: "#fff4e2", vignette: 0.3 },
  flash: { at: (t) => Math.max(strike(t, 4.4), 0.8 * strike(t, 8.3)), az: 6, el: 14, color: "#cfe0ff", power: 2.4, inside: (t) => (t < 6.5 ? [1.0, 1.7, -7.4] : [-2.6, 1.6, -7.2]) },
  build(s) {
    const R = rng(8);
    // the tree on the knoll, bent by a lifetime of this wind
    s.add(tree(KINDS.pine, 14, 12, { h: 8.8, leaf: ["#1c3428", "#2d4e38", "#466a44", "#6a8850"] }), { at: [-10.2, y(-10.2, -15.6) - 0.2, -15.6], turn: 200, lean: [-3, -13], sway: 2.4, tag: "tree" });
    for (const [x, z, k] of [[-14.8, -13.4, 1.0], [-10.6, -9.8, 0.55], [-3.2, -14.4, 0.7]]) s.model("rock", x * 7 + 3, { rock: "sandstone", size: k * 1.6, moss: 0.3, detail: 2 }, { x, z, turn: R() * 360, tag: "rocks" });
    WHO.forEach((w, i) => s.model("walker", 1 + i, { detail: 2, gait: "stand", cloak: 0, pack: 1, lantern: 0, scarf: 0, coat: w.coat, ...w.p }, { x: w.x, z: w.z, turn: w.turn, tag: "party" }));
    // trees in the valley, in clumps by the water and singly
    for (let i = 0, made = 0; i < 900 && made < 120; i++) {
      const x = lerp(-420, 420, R()), z = lerp(-150, -640, R()), near = Math.abs(z - river(x));
      if (near < 20 || (z > -290 && x > -40 && x < 60) || R() > 0.1 + 0.9 * smooth(0.55, 0.75, n01(x / 60, z / 60, 31)) * smooth(200, 40, near)) continue;
      const kind = ["oak", "poplar", "willow", "birch"][Math.floor(R() * 4)];
      s.add(tree(KINDS[kind], i + 900, 170, { leaf: kind === "birch" ? ["#7a6420", "#a5872c", "#c0a040"] : ["#28381f", "#43552a", "#6a7436"] }), { at: [x, y(x, z), z], scale: 1.1 + 0.5 * R(), turn: R() * 360, shadow: false, tag: "valley trees" });
      made++;
    }
  },
  flows,
  moving(s, t) {
    // swallows, thrown about
    const R = rng(77);
    for (let i = 0; i < 26; i++) {
      const a = R() * TAU, r = 7 + 13 * R(), w = (0.55 + 0.4 * R()) * (R() < 0.5 ? 1 : -1), k = R() * TAU, u = a + w * t, c: V3 = [4 - 3.4 * t + 9 * Math.sin(k), y(4, -40) + 14 + 6 * R(), -36 + 8 * Math.cos(k)];
      const p: V3 = [c[0] + Math.cos(u) * r, c[1] + 2.6 * Math.sin(u * 1.7 + k), c[2] + Math.sin(u) * r * 0.7];
      s.add(bird("#1d2026", 0.95, 0.9 * Math.sin(t * 17 + k) * smooth(-0.3, 0.3, Math.sin(t * 1.3 + k))), { at: p, turn: (Math.atan2(-Math.cos(u) * w, -Math.sin(u) * w) * 180) / Math.PI, lean: [35 * w, 0], tag: "swallows" });
    }
  },
  film: { secs: 10, camera, wind: 1, blow: [-0.84, 0.54] },
};
export default scene;
