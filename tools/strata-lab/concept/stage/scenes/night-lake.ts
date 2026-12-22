// A camp by a lake at night, twice (--view=herd | fireflies). The four have made their fire on a spit of land under pines; the lake
// lies before them, dark mountains round it.
//   herd       Northern lights stand over the mountains, come down, and are a herd: stags of light that gallop over the water behind the
//              camp without breaking it, ring by ring, and climb back into the sky.
//   fireflies  No lights in the sky but stars. Thousands of fireflies wake in the grass and the pines, and a slow wave of light runs
//              through all of them, again and again, over the water.
// The camera stands on the shore and looks north (-z).
import type { Cast, Stage, V3 } from "../stage";
import { CLIPS, beasts, stag, type Now } from "../beasts";
import { cloths, grasses, type Tuft } from "../flow";
import { along, type Way } from "../flock";
import { fire, fireflies, flicker, halos, lightRings, veil } from "../night";
import { mist, type Hit } from "../river";
import { bush, dressed } from "../trees";
import { MODELS } from "../../models/index";
import { Mesh, clamp, hex, lerp, mix, norm, rng, smooth, tone, tube } from "../../models/mesh";
import { vnoise } from "../../../vista/common";

const n01 = (x: number, z: number, k: number) => vnoise(x + 9000, z + 9000, k);
// ---- The land: our shore, the spit with the camp, the lake, and the mountains round it.
const FIRE: V3 = [-4.6, 0.78, -13.2];
const spit = (x: number, z: number) => { // how far from the spit's middle line, in its own half widths
  const a: [number, number] = [-22, -10.5], b: [number, number] = [-1.6, -13.8], t = clamp(((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2));
  return Math.hypot(x - lerp(a[0], b[0], t), z - lerp(a[1], b[1], t)) / lerp(5.4, 2.7, t);
};
const ridge = (x: number, k: number, rough: number) => { let s = 0, a = 0.55, f = 1; for (let i = 0; i < 5; i++) { s += a * (1 - Math.abs(2 * n01((x * f) / rough, k * 3.1, 40 + k * 7 + i) - 1)) ** 1.5; a *= 0.48; f *= 2.13; } return s; };
const y = (x: number, z: number): number => {
  const n = 0.5 * (n01(x / 5, z / 5, 2) - 0.5) + 0.2 * (n01(x / 1.6, z / 1.6, 3) - 0.5);
  let g = -1.6;
  // our shore: to the right it draws back
  g = Math.max(g, lerp(-1.6, 0.42, smooth(-4.2 - 0.12 * Math.max(0, x) + 1.4 * Math.sin(x * 0.45), -0.4 + 0.03 * Math.abs(x), z + n)) + 0.6 * n);
  g = Math.max(g, lerp(-1.6, 0.72, smooth(1.35, 0.62, spit(x, z) + 0.5 * n)) + 0.35 * n);
  g = Math.max(g, lerp(-1.6, 5, smooth(-17, -34, x + 3 * Math.sin(z / 9)) * smooth(-60, -36, z)));
  const r = Math.hypot(x * 0.8, z), az = Math.atan2(x, -z);
  if (r > 215) {
    // three rings of land, each higher; a notch to the right of the middle, and one great horn beyond it
    const near = 30 * smooth(230, 330, r) * (0.4 + 0.8 * n01(az * 9, r / 160, 5)), mid = 250 * smooth(420, 980, r) * ridge(az * 420, 1, 260) * (0.75 + 0.5 * smooth(0.1, -0.5, az)), far = 760 * smooth(1100, 2300, r) * ridge(az * 1500, 2, 620) * (0.72 + 0.9 * Math.exp(-(((az - 0.28) / 0.16) ** 2)));
    g = Math.max(g, -2 + near + mid + far + 10 * (n01(x / 40, z / 40, 6) - 0.5) * smooth(260, 500, r));
  }
  return g;
};

// ---- The herd's way: down out of the sky on the right, over the lake to us, behind the camp from right to left, and up again.
const WAY: Way = [
  { p: [230, 330, -560], w: 9 }, { p: [160, 205, -340], w: 8 }, { p: [116, 112, -222], w: 7 }, { p: [88, 48, -164], w: 6 }, { p: [68, 11, -128], w: 5 }, { p: [54, 0.2, -104], w: 4.6 }, { p: [30, 0, -62], w: 4 }, { p: [16, 0, -38], w: 3.4 }, { p: [3, 0, -26.5], w: 3 }, { p: [-11, 0, -25], w: 3 }, { p: [-20.5, 0.3, -31], w: 3.2 }, { p: [-24, 5, -43], w: 3.6 }, { p: [-18.5, 14.5, -57], w: 4 }, { p: [-5, 28, -76], w: 5 }, { p: [16, 47, -106], w: 6 }, { p: [44, 78, -156], w: 8 }, { p: [90, 130, -240], w: 10 }, { p: [160, 210, -380], w: 12 },
], way = along(WAY, 2048);
const at = (s: number) => way.at(clamp(s, 0, way.long)).p;
const BEHIND = (() => { let b = 0, d = 1e9; for (let s = 0; s < way.long; s += 0.5) { const p = at(s), e = Math.hypot(p[0] + 2, p[2] + 25.5) + p[1]; if (e < d) (d = e), (b = s); } return b; })();
const SECS = 18, clock = (t: number) => 0.72 * t, SPEED = 20, FIRST = clock(9.6), HEAD = BEHIND - SPEED * FIRST, NS = 17, H = rng(12),
  EACH = Array.from({ length: NS }, (_, i) => ({ s: -i * 3.1 - 1.6 * H(), r: (H() - 0.5) * 2, k: H(), wob: H() * 6.283, size: 1.62 + 0.3 * H() }));
const headAt = (t: number) => HEAD + SPEED * t;
const stagAt = (i: number, t: number): Now => {
  const e = EACH[i], s = headAt(t) + e.s, spot = (d: number): V3 => { const q = at(s + d), n = at(s + d + 0.6), l = Math.hypot(n[0] - q[0], n[2] - q[2]) || 1, w = way.at(clamp(s + d, 0, way.long)).w, r = (e.r + 0.18 * Math.sin((s + d) / 13 + e.wob)) * w; return [q[0] - ((n[2] - q[2]) / l) * r, q[1], q[2] + ((n[0] - q[0]) / l) * r]; }, p = spot(0), a = spot(-0.8), b = spot(0.8), u = e.k + s / 7.4;
  if (s < 60 || s > way.long - 30) return { p, go: [-1, 0, 0], clip: 0, u: 0, gone: true };
  // out of the light in the sky they come together, and into it they go
  const fade = smooth(16, 74, p[1]);
  return { p: [p[0], p[1] + 0.32 * Math.max(0, Math.sin((u - 0.72) * 6.283)), p[2]], go: norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), clip: 0, u, fade: clamp(fade) };
};
// where their hooves touch the lake
const HITS: Hit[] = [];
for (let i = 0; i < NS; i++) {
  let was = stagAt(i, 0);
  for (let t = 0.02; t < clock(SECS) + 0.2; t += 0.02) {
    const a = stagAt(i, t);
    if (!a.gone && !was.gone && a.p[1] < 0.6) for (const k of [0.05, 0.46]) if (Math.floor(a.u - k) !== Math.floor(was.u - k)) HITS.push({ at: [a.p[0] + a.go[0] * (k < 0.2 ? -0.7 : 0.9), 0, a.p[2] + a.go[2] * (k < 0.2 ? -0.7 : 0.9)], t, go: [0, 0], hard: 0.75 + 0.5 * ((i * 0.37 + t) % 1) });
    was = a;
  }
}

// ---- The camp.
interface Who { at: [number, number]; face: [number, number]; coat: string; cloak: string; sit: boolean; p: Record<string, string | number> }
const WHO: Who[] = [
  { at: [-6.9, -12.6], face: [-3, -30], coat: "#7a2c20", cloak: "#c63a22", sit: true, p: { head: "hood" } },
  { at: [-2.7, -12.3], face: [1, -30], coat: "#6a5228", cloak: "#dca02c", sit: true, p: { head: "hood" } },
  { at: [-0.9, -14.3], face: [2, -30], coat: "#2c4460", cloak: "#2f6c9c", sit: false, p: { head: "bare", staff: 0 } },
  { at: [-1.6, -15.0], face: [4, -30], coat: "#38502c", cloak: "#4c7c40", sit: false, p: { head: "hood", staff: 1 } },
];
const turnOf = (w: Who) => (Math.atan2(-(w.face[1] - w.at[1]), w.face[0] - w.at[0]) * 180) / Math.PI;
const PINES: { x: number; z: number; h: number; seed: number }[] = [{ x: -11.8, z: -13.6, h: 15, seed: 2 }, { x: -14.6, z: -10.8, h: 18, seed: 4 }, { x: -9.4, z: -10.4, h: 9.5, seed: 13 }, { x: -18.5, z: -14.5, h: 17, seed: 7 }];
const DARK = { rock: hex("#5d6672"), snow: hex("#c6d2e2"), wood: hex("#2b3a3c"), grass: hex("#4b5a45"), stone: hex("#6d6f70") };

function camp(s: Cast) {
  // a tent of canvas on two poles, open toward the fire; packs; the logs of the fire
  const m = new Mesh("solid", true), R = rng(2), c = hex("#a58d68"), T: V3 = [-9.0, 0, -14.2], a = -0.5, f = (x: number, up: number, z: number): V3 => { const X = T[0] + x * Math.cos(a) + z * Math.sin(a), Z = T[2] - x * Math.sin(a) + z * Math.cos(a); return [X, y(X, Z) + up, Z]; };
  for (const sd of [1, -1]) {
    const rows = Array.from({ length: 7 }, (_, i) => Array.from({ length: 6 }, (_, j) => { const u = i / 6, v = j / 5, sag = 0.12 * Math.sin(u * 3.14) * Math.sin(v * 3.14); return m.v(f(1.1 - 2.3 * u, 1.45 * (1 - v) - sag - 0.1 * Math.sin(u * 3.14) * (1 - v) + 0.02, sd * (0.04 + 1.05 * v)), tone(c, 0.86 + 0.24 * n01(i * 0.7, j * 0.9 + sd * 5, 8)), norm([0, 0.6, sd]), 0, 1); }));
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) sd > 0 ? m.quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]) : m.quad(rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]);
  }
  for (const x of [1.08, -1.18]) tube(m, { p: [f(x, 0, 0), f(x, 1.62, 0)], r: [0.03, 0.026], w: [0, 0] }, 6, () => hex("#6a5236"));
  for (let i = 0; i < 6; i++) { const b = (i / 6) * 6.283 + 0.3, r = 0.42; tube(m, { p: [[FIRE[0] + Math.cos(b) * r, y(FIRE[0], FIRE[2]) + 0.06, FIRE[2] + Math.sin(b) * r], [FIRE[0] - Math.cos(b) * 0.08, y(FIRE[0], FIRE[2]) + 0.42, FIRE[2] - Math.sin(b) * 0.08]], r: [0.05, 0.035], w: [0, 0] }, 6, () => tone(hex("#4a3424"), 0.6 + 0.6 * R())); }
  for (let i = 0; i < 9; i++) { const b = (i / 9) * 6.283, x = FIRE[0] + 0.72 * Math.cos(b), z = FIRE[2] + 0.72 * Math.sin(b); s.model("rock", 700 + i, { rock: "granite", size: 0.26, moss: 0, detail: 1 }, { x, z, turn: i * 77, tag: "camp" }); }
  s.add(m.done(), { tag: "camp" });
}

const GLOW = { low: "#58f0a8", high: "#8f62e8" };
function flows(s: Cast, flies: boolean) {
  const R = rng(4), tufts: Tuft[] = [];
  for (let i = 0; i < 60000 && tufts.length < 5200; i++) {
    const a = lerp(-1.0, 0.95, R()), r = Math.sqrt(lerp(1.5, 26 * 26, R() ** 1.5)), x = Math.sin(a) * r, z = 0.6 - Math.cos(a) * r, h = s.ground(x, z);
    if (h < 0.1 || n01(x / 3, z / 3, 14) < 0.42 || r < 3.6 || Math.hypot(x - FIRE[0], z - FIRE[2]) < 2.2 || Math.hypot(x + 8, z + 14.6) < 1.7) continue;
    const c = tone(mix(DARK.grass, hex("#77765a"), n01(x / 4, z / 4, 15)), 0.8 + 0.5 * R());
    tufts.push({ p: [x, h, z], slope: [0, 0], h: 0.42 * (0.5 + 1.0 * n01(x / 3, z / 3, 16)) * (h < 0.3 ? 1.5 : 1), c: c.map((v) => v ** 2.2) as V3, plume: 0.4 * Math.max(0, n01(x / 5, z / 5, 5) * 1.7 - 0.8) });
  }
  const G = y(FIRE[0], FIRE[2]), out = [
    grasses(tufts, { blades: 9, seg: 3, wide: 0.28, seed: 1, thick: 0.012, shadow: false }),
    cloths(WHO.map((w) => ({ at: [w.at[0], y(...w.at) + (w.sit ? 1.0 : 1.44), w.at[1]] as V3, turn: turnOf(w), colour: w.cloak, long: w.sit ? 0.85 : 1.25, top: 0.46, hem: 1.1, seed: 0.2 + 0.2 * w.at[0] }))),
    ...fire({ at: [FIRE[0], G + 0.05, FIRE[2]], size: 0.95 }),
    mist({ from: [{ at: [FIRE[0], G + 1.6, FIRE[2]], every: 0.5, size: 0.7, rise: 2.6, strength: 0.16 }], dark: "#22303f", bright: "#6a5444", light: (p) => smooth(5, 1, p[1]), life: 6 }),
  ];
  if (!flies) {
    out.push(
      beasts({ clips: CLIPS, make: stag(2), tints: Array.from({ length: NS }, (_, i) => ["#58f0a8", "#6ff0c8", "#74c8f4", "#58f0a8", "#a48cf4"][i % 5]), sizes: EACH.map((e) => e.size), at: stagAt, glow: 1, smear: 0.9, swing: 1.3,
        // thin as the lights are: bright along its edges and its hair, dark and deep within; brightness runs back through it
        tint: "float wave = 0.5 + 0.5 * sin(position.x * 4.2 - position.y * 2.0 - windT * 7.0 + who * 30.0), hair = smoothstep(0.02, 0.2, flow.x) + step(flow.y, -0.001); vec3 deep = mix(vec3(0.004, 0.03, 0.09), hue * 0.2, 0.15 + 0.6 * wave); vColor.rgb = mix(deep, hue * 1.9 + 0.1, clamp(pow(rim, 2.4) * (0.7 + 0.6 * wave) + 0.8 * hair, 0.0, 1.0)); vColor.rgb = mix(vColor.rgb, vec3(0.42, 0.26, 0.95), 0.55 * smoothstep(0.75, 0.1, position.y)); vColor.rgb *= 0.62;" }),
      veil({ way, head: (t) => headAt(t) - 2, span: 88, high: 15, lift: 1.6, low: GLOW.low, top: GLOW.high, power: (t) => 0.62 * smooth(0.2, 2.4, t) }),
      halos({ n: NS, colour: "#48d8a0", at: (i, t) => { const a = stagAt(i, t); return { p: [a.p[0], a.p[1] + 1.8, a.p[2]], r: 5.2, k: a.gone ? 0 : 0.04 * (1 - (a.fade ?? 0)) }; } }),
      lightRings({ hits: HITS, most: 260, colour: "#8affd0" }),
    );
  } else {
    const homes: V3[] = [], B = rng(33);
    // in the grass of both shores, up and round the pines, and out over the water
    while (homes.length < 1150) {
      const k = B();
      if (k < 0.4) { const x = lerp(-20, 12, B()), z = lerp(-22, 1, B()), h = y(x, z); if (h < 0.05 || Math.hypot(x, z) < 2.5) continue; homes.push([x, h + 0.35 + 1.7 * B() ** 1.6, z]); }
      else if (k < 0.62) { const t = PINES[Math.floor(B() * PINES.length)], u = B() ** 0.8, a = B() * 6.283, r = t.h * 0.3 * (0.35 + 0.75 * B()) * (1.05 - 0.5 * u); homes.push([t.x + Math.cos(a) * r, y(t.x, t.z) + 1 + u * t.h * 0.95, t.z + Math.sin(a) * r]); }
      else { const x = lerp(-26, 34, B()), z = lerp(-52, -5, B()); if (y(x, z) > -0.1) continue; homes.push([x, 0.4 + 3.2 * B() ** 1.8, z]); }
    }
    // the wave starts in the pines and runs out over the water
    out.push(fireflies({ homes, wave: (p) => Math.hypot(p[0] + 13, (p[1] - 9) * 1.3, p[2] + 12) / 30, lit: (t) => 0.05 + 0.95 * smooth(0.5, 6.2, t), beat: 0.36, colour: "#e8dc52", bright: 0.5 }));
  }
  return out;
}

export default (view = "herd"): Stage => {
  const flies = view === "fireflies",
    camera = (t: number) => {
      const e = smooth(0, SECS, t), lift = flies ? 0 : smooth(10.8, 16, t), yaw = flies ? lerp(-9, -5, e) : lerp(2.5, -5, smooth(3, 10, t)) + 6 * lift, pitch = (flies ? 6.5 : lerp(11, 7, smooth(1, 8, t))) + 11 * lift, p: V3 = [0.8 - (flies ? 1.6 : 0.8) * e, 1.75 + 0.2 * e, 1.6 - 1.2 * e], [a, b] = [(yaw * Math.PI) / 180, (pitch * Math.PI) / 180];
      return { at: p, look: [p[0] + 20 * Math.sin(a) * Math.cos(b), p[1] + 20 * Math.sin(b), p[2] - 20 * Math.cos(a) * Math.cos(b)] as V3 };
    },
    /** How near the herd is to the camp: it lights what it passes. */
    pass = (t: number) => (flies ? 0 : Math.exp(-(((t - FIRST - 1.2) / 1.25) ** 2))),
    mid = (t: number): V3 => { const p = at(headAt(t) - 20); return [p[0], p[1] + 3, p[2]]; };
  return {
    name: flies ? "Fireflies over the lake" : "A herd of northern light",
    camera: { ...camera(0), fov: 47 },
    sun: { az: 118, el: 34, color: "#9fbcf0", power: flies ? 1.0 : 0.8, reach: 34, centre: [-6, 0, -14] },
    sky: { top: flies ? "#0a1530" : "#081731", low: flies ? "#27405e" : "#1e3a5c", stars: flies ? 1.3 : 0.9, galaxy: flies ? 1.5 : 0, ...(flies ? {} : { aurora: { power: (t: number) => 1.25 - 0.5 * smooth(1, 5, t) + 0.75 * smooth(9.5, 12.6, t), low: GLOW.low, high: GLOW.high } }) },
    ambient: { sky: flies ? "#5878b4" : "#4a7a9c", ground: "#2a3a48", power: flies ? 0.8 : 0.72 },
    fills: flies ? [] : [{ az: 10, el: 60, color: "#58e0a8", power: 0.22 }],
    air: { color: flies ? "#20375c" : "#17324c", density: 0.00042, base: 0, fall: 240, start: 30, sky: 0.1 },
    water: { level: 0, shallow: "#2c4a55", deep: "#0b1c30", ripple: 0.5, size: 760, grade: 2.4, foam: 0, breeze: 0.8, rings: flies ? 0.26 : 0.12 },
    ground: { y, far: 3600, grain: 0.7, fine: [260, 1500, 5],
      colour: (x, z, h, sl) => {
        const r = Math.hypot(x, z);
        if (r > 200) { const wood = smooth(150, 60, h + 60 * (n01(x / 70, z / 70, 21) - 0.5)), snow = smooth(170, 330, h + 120 * (n01(x / 60, z / 60, 22) - 0.5)) * smooth(1.5, 0.7, sl); return mix(mix(DARK.rock, DARK.wood, wood), DARK.snow, snow); }
        const c = mix(DARK.stone, DARK.grass, smooth(0.12, 0.45, h + 0.5 * (n01(x / 2.5, z / 2.5, 23) - 0.5)));
        return tone(mix(c, hex("#4a4338"), 0.6 * smooth(2.4, 1, Math.hypot(x - FIRE[0], z - FIRE[2]))), 0.8 + 0.4 * n01(x / 1.3, z / 1.3, 24));
      } },
    lamps: [
      { at: [FIRE[0], FIRE[1] + 0.75, FIRE[2]], color: "#ff9440", power: 26, reach: 26, by: (t) => ({ power: 26 * flicker(t) }) },
      ...(flies
        ? [0, 1, 2].map((i) => ({ at: [[-11.6, 3.4, -7.6], [-6, 1.6, -6], [6, 2.4, -16]][i] as V3, color: "#d8d860", power: 0, reach: 24, by: (t: number) => { const u = (((i * 0.33 - t * 0.36) % 1) + 1) % 1; return { power: [14, 5, 8][i] * smooth(1.5, 6, t) * (0.25 + 1.2 * smooth(0, 0.1, u) * Math.exp(-3.4 * u)) }; } }))
        : [{ at: [0, 4, -26] as V3, color: "#5cf0b0", power: 0, reach: 70, by: (t: number) => ({ at: mid(t), power: 420 * smooth(60, 8, mid(t)[1]) * (0.8 + 0.2 * Math.sin(t * 5)) }) }]),
    ],
    flash: flies ? undefined : { at: pass, az: 340, el: 14, color: "#66f0b8", power: 1.1 },
    bloom: 1.25,
    ao: 0.8,
    grade: { exposure: 1.5, saturation: 1.08, contrast: 1.06, shadows: "#d8e4ff", lights: "#fff4e4", vignette: 0.32 },
    build(s) {
      const R = rng(6);
      for (const t of PINES) for (const m of dressed([MODELS["painted-pine"](t.seed, { h: t.h, detail: 2 })].flat(), { seed: t.seed, dist: Math.hypot(t.x, t.z), spice: ["#5c7a5a"] })) s.add(m, { at: [t.x, y(t.x, t.z) - 0.15, t.z], tree: { moss: 0.6 }, tag: "pines" });
      camp(s);
      s.model("log", 12, { length: 1.7, girth: 0.2, roots: 0, detail: 2 }, { x: WHO[0].at[0], z: WHO[0].at[1], turn: turnOf(WHO[0]) + 90, tag: "camp" });
      s.model("log", 13, { length: 1.5, girth: 0.2, roots: 0, detail: 2 }, { x: WHO[1].at[0], z: WHO[1].at[1], turn: turnOf(WHO[1]) + 90, tag: "camp" });
      for (const [x, z, k] of [[3.4, -3.4, 0.7], [-7.6, -5.4, 0.9]]) s.model("rock", Math.round(x * 13 + 400), { rock: "granite", size: k * 1.4, moss: 0.5, detail: 2 }, { x, z, y: Math.max(y(x, z), -0.2), turn: R() * 360, tag: "rocks" });
      for (const [x, z, k] of [[-12.6, -8.2, 1.5], [-10.2, -14.8, 1.1], [-16.5, -12.2, 1.9]]) for (const m of bush(Math.round(-x * 10), k, ["#2c4034", "#42583f", "#5f7050"], 16)) s.add(m, { at: [x, y(x, z) - 0.1, z], tag: "bushes" });
      // the dark wood along the far shores
      for (let i = 0, n = 0; i < 20000 && n < 520; i++) {
        const a = lerp(-0.95, 0.95, R()), r = lerp(225, 430, R() ** 1.4), x = (Math.sin(a) * r) / 0.8, z = -Math.cos(a) * r, h = y(x, z);
        if (h < 1 || h > 70 || R() > 0.25 + 0.9 * n01(x / 45, z / 45, 31)) continue;
        s.add(MODELS[R() < 0.8 ? "painted-spruce" : "painted-pine"](i % 40, { h: 15 + 12 * R(), detail: 0 }), { at: [x, h - 0.5, z], turn: R() * 360, shadow: false, tint: "#8f9f9f", tag: "far wood" });
        n++;
      }
    },
    flows: (s) => flows(s, flies),
    moving(s, t) {
      // the four: their heads follow what there is to see
      const up = flies ? 0.35 * smooth(2, 6, t) : 0.3 + 0.6 * smooth(FIRST + 2.4, FIRST + 5, t);
      for (const [i, w] of WHO.entries()) s.model("walker", 1 + i, { detail: 1, gait: w.sit ? "sit" : "stand", ...(w.sit ? { seat: 0.38 } : {}), cloak: 0, pack: 0, lantern: 0, scarf: 0, coat: w.coat, look: up, ...w.p }, { x: w.at[0], z: w.at[1], turn: turnOf(w), tag: "party" });
    },
    film: { secs: SECS, camera, clock, wind: 0.34, blow: [0.7, 0.45] },
  };
};
