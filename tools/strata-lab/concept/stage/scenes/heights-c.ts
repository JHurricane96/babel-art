// Height for the twelve lands we have, 3: the five that are high already get no new land, but a place high up in them to stand (recipes/heights.md).
//   --view=peaks    High peaks: from a ledge under the summit
//   --view=jungle   Jungle towers: from the head of one tower to the others
//   --view=fire     Fire land: on the rim, the crater on one side and all the land on the other
//   --view=rice     Rice terraces: from the topmost field down
//   --view=red      Red rock towers: on top of a mesa
import type { Stage, V3 } from "../stage";
import { grasses, type Live } from "../flow";
import { along, flock } from "../flock";
import { mist } from "../river";
import { drawn } from "../sand";
import { cloudSea } from "../cloudsea";
import { billow } from "../streams";
import { Yard } from "../harbour";
import { hex, lerp, mix, rng, smooth, tone } from "../../models/mesh";
import { bedded, column, folk, herd, n01, plant, rad, ridged, strands, TAU, type View } from "../lands";
import { fan } from "./heights-a";


// ---- High peaks.
function peaks(): View {
  const SUN = { az: 104, el: 32 }, TOP = 420, edge = (z: number) => 4 + 4 * Math.sin(z / 13) + 3 * (n01(z / 5, 1, 1) - 0.5) - 0.0 * z,
    /** Our ledge: a shoulder of the mountain on the left; the valley right and ahead. */
    ledge = (x: number, z: number) => { const front = -30 + 6 * Math.sin(x / 9), d = Math.max(x - edge(z), front - z), wall = 0.9 * Math.max(0, -12 - x + 5 * Math.sin(z / 17)); return d > 0 ? TOP - 1.9 * d - 0.012 * d * d : TOP + wall * 1.25 + 0.8 * (n01(x / 6, z / 6, 2) - 0.5) + 0.25 * smooth(6, 0, -d); },
    /** Horns of rock round a deep valley: x, z, half across, height. */
    HORN: [number, number, number, number, number][] = [[210, -1560, 760, 700, 1], [-330, -1500, 700, 640, 2], [1010, -1500, 700, 620, 3], [1560, -960, 720, 700, 4], [640, -2600, 1300, 1010, 5], [1900, -2100, 1200, 960, 6], [2050, -240, 900, 760, 7], [-900, -2300, 1300, 900, 8], [2900, -1200, 1300, 1000, 9]],
    lake = (x: number, z: number) => Math.hypot(x - 560, (z + 930) * 0.6) + 40 * (n01(x / 120, z / 120, 34) - 0.5),
    valley = (x: number, z: number) => { let h = 26 * smooth(130, 420, lake(x, z)) * n01(x / 90, z / 90, 3) + 0.05 * Math.max(0, lake(x, z) - 160); for (const [a, b, R, H, k] of HORN) { const w = Math.atan2(z - b, x - a), q = Math.hypot(x - a, z - b) / R, e = q * (1 + 0.34 * Math.abs(Math.sin(w * 2.5 + k * 1.7 + 0.5 * n01(q * 4, k, 31)))) + 0.16 * (n01(x / 130, z / 130, 32) - 0.5) + 0.07 * (n01(x / 42, z / 42, 33) - 0.5); if (e < 1) h = Math.max(h, h * 0.4 + H * (1 - e) ** 1.25); } return h; },
    y = (x: number, z: number) => Math.max(ledge(x, z), valley(x, z)), eye: V3 = [-7, TOP + 6.2, 5], look: V3 = [27, TOP - 13, -48], RK = ["#5e6078", "#787a92", "#4c4e66", "#8a8ca0"];
  return { name: "High peaks: from a ledge",
    stage: {
      camera: { at: eye, look, fov: 56 }, sun: { ...SUN, color: "#fff0d4", power: 5.6, reach: 90, centre: [0, TOP - 4, -8] },
      sky: { top: "#2f7fd4", low: "#cfe6f4", glow: "#fff6e2", glowPower: 0.3, clouds: 0.34, cloudColor: "#ffffff", cloudShade: "#b4cae4" }, ambient: { sky: "#9cc0f0", ground: "#c4d4ec", power: 1.35 },
      air: { color: "#c4d8ee", glow: "#fff4de", density: 0.00022, base: 0, fall: 420, start: 120, sky: 0.03 },
      ground: { y, far: 6400, grain: 0.35, fine: [70, 2600, 7], beds: { colours: RK, thick: 9, from: 0.85, reach: 5200, wild: true }, colour: (x, z, h, sl) => { const near = Math.hypot(x, z) < 120, SNOW = mix(hex("#eef4fd"), hex("#bcd2f0"), smooth(0.4, 0.72, near ? n01(x / 6 + z / 9, z / 2.4 - x / 12, 8) : n01(x / 40, z / 24, 8))), ROCK = mix(hex("#55587e"), hex("#8184a8"), n01(x / 30, z / 30, 7)); if (near) return mix(ROCK, SNOW, smooth(1.25, 0.85, sl)); if (lake(x, z) < 130) return mix(hex("#bfe4f4"), hex("#eef8fd"), smooth(0.4, 0.7, n01(x / 60, z / 26, 9)));
        // (snow above, in the gullies; bare rock where it is steep; the woods up to a line)
        const wood = smooth(190, 120, h + 60 * (n01(x / 60, z / 60, 6) - 0.5)) * smooth(140, 190, lake(x, z)), snow = smooth(0.42, 0.62, 0.5 + 0.55 * (n01(x / 52, z / 52, 5) - 0.5) + 0.0011 * (h - 330) - 0.42 * (sl - 0.95)); return mix(mix(ROCK, SNOW, snow), mix(hex("#31566a"), hex("#46708a"), n01(x / 26, z / 26, 10)), wood); } },
      grade: { exposure: 0.92, saturation: 1.12, contrast: 1.1, shadows: "#dce8ff", lights: "#fffaf0", vignette: 0.22 }, bloom: 0.75, film: { secs: 10, camera: () => ({ at: eye, look }), wind: 0.6, blow: [0.9, 0.2] },
    },
    build(s) {
      const R = rng(4); folk(s, [[1.4, -4.6, 50, { staff: true }], [-0.6, -7.4, 56, { look: 0.14 }], [-2.6, -10.2, 60, { coat: 2, look: 0.1 }], [-7, -15, 100, { go: true, coat: 3 }]], 1.15);
      herd(s, "ibex", [[-9.4, -21, 40], [-12, -25, 20], [-6, -26, 200]], { scale: 1.35, clip: "raise" }); s.model("painted-cairn", 2, { detail: 2 }, { x: -9.6, z: -12.6, scale: 1.1, tint: "#d8dcec", tag: "cairn" });
      for (const [k, x, z, h, i] of [["snow-pine", -10.6, -11.4, 5, 1], ["snow-spruce", -12, -3, 7, 2], ["krummholz", 0.4, -14, 0, 3], ["krummholz", 4.4, 1, 0, 4]] as const) plant(s, k, i, x, z, h); for (let i = 0; i < 12; i++) { const z = 8 - 40 * R(); s.model("painted-boulder-granite", i, { detail: 2 }, { x: edge(z) - 1 - 9 * R(), z, scale: 0.2 + 0.4 * R() ** 2, turn: i * 50, tint: "#d4d8e8", tag: "stones" }); }
      let n = 0; for (let i = 0; i < 5000 && n < 420; i++) { const z = -160 - 1500 * R(), m = 90 * Math.sin(z / 420 + 0.8) + 420, x = m + 520 * (R() + R() - 1); if (y(x, z) > 120 || lake(x, z) < 145) continue; s.model(["painted-snow-spruce", "painted-snow-fir"][n % 2], n % 9, { h: 20, detail: 0 }, { x, z, scale: 0.8 + 0.8 * R(), turn: n * 50, tag: "far wood", shadow: false }); n++; }
      // a village by the frozen lake, small as crumbs
      for (let i = 0; i < 26; i++) { const a = 0.6 + 0.09 * i, x = 560 + Math.cos(a) * (158 + 22 * (i % 3)), z = -930 + (Math.sin(a) * (158 + 22 * (i % 3))) / 0.6; s.model("painted-timberhouse", i % 5, { detail: 0 }, { x, z, scale: 1.7, turn: i * 40, tag: "village", shadow: false }); }
    },
    flows: (): Live[] => [flock({ way: along([{ p: [70, TOP - 20, -40], w: 5 }, { p: [40, TOP - 26, -80], w: 6 }, { p: [10, TOP - 10, -110], w: 6 }, { p: [-20, TOP + 10, -120], w: 6 }]), n: 7, span: 70, head: 90, speed: 7, size: 2.2, back: "#2c2c3a", belly: "#8a8a98", floor: 60 }), mist({ from: Array.from({ length: 30 }, (_, i) => ({ at: [lerp(-60, 420, (i * 0.618) % 1), 120 + 60 * ((i * 0.37) % 1), -260 - 34 * i] as V3, every: 3, size: 70, rise: 1.5, go: [14, 3] as [number, number], strength: 0.1 })), dark: "#c4d6ec", bright: "#ffffff", light: () => 0.85, life: 9, most: 160 })] };
}

// ---- Jungle towers.
function jungle(): View {
  const SUN = { az: -70, el: 26 }, TOP = 104, eye: V3 = [-4, TOP + 7.2, 24], look: V3 = [10, TOP - 9, -60], K = ["#d8d0b0", "#c4bc9a", "#e6dfc4", "#b0a988", "#ccc6a6"].map(hex), rock = bedded(K, 3.4), GREEN = hex("#6fa83c"),
    ours = (x: number, z: number) => TOP - 0.05 * Math.max(0, Math.hypot(x + 6, z - 14) - 8) ** 2 + 0.7 * (n01(x / 5, z / 5, 2) - 0.5), y = (x: number, z: number) => { const r = Math.hypot(x + 6, z - 14) + 5 * (n01(Math.atan2(z - 14, x + 6) * 2 + 9, 1, 3) - 0.5), g = 7 * (n01(x / 60, z / 60, 1) - 0.4) - 3.4 * smooth(26, 14, Math.abs(z + 210 + 60 * Math.sin(x / 90) - 0.4 * x)); return lerp(g, ours(x, z), smooth(31, 24, r)) + 90 * smooth(900, 1700, Math.hypot(x, z)) * n01(x / 300, z / 300, 4); },
    TW: [number, number, number, number, number][] = [[44, -62, 17, 106, 1], [-52, -96, 21, 124, 2], [104, -128, 24, 104, 3], [14, -178, 26, 150, 4], [-128, -190, 28, 120, 5], [190, -250, 34, 150, 6], [80, -330, 34, 128, 7], [-70, -380, 40, 170, 8], [300, -420, 46, 140, 9], [-240, -420, 48, 150, 10], [180, -640, 60, 180, 11], [-20, -760, 70, 170, 12]], at = (i: number, a: number, k: number): V3 => { const [x, z, r, h] = TW[i]; return [x + Math.cos(a) * r * k, h - 2, z + Math.sin(a) * r * k]; };
  return { name: "Jungle towers: from the top of one",
    stage: {
      camera: { at: eye, look, fov: 56 }, sun: { ...SUN, color: "#ffeec4", power: 6, reach: 150, centre: [6, 80, -50] },
      sky: { top: "#8fc4c8", low: "#eef4dc", glow: "#fff8d8", glowPower: 0.4, clouds: 0.44, cloudColor: "#ffffff", cloudShade: "#c0d8cc" }, ambient: { sky: "#b0d8d0", ground: "#7ca860", power: 1.35 },
      air: { color: "#cfe6d4", glow: "#fff8d4", density: 0.0024, base: 0, fall: 42, start: 60, sky: 0.12, shafts: 0.0006 },
      water: { level: -1.4, shallow: "#7fc4b0", deep: "#2f7a78", ripple: 0.3, size: 900, foam: 0, breeze: 0.3 },
      ground: { y, far: 2000, sheen: 0.4, grain: 0.6, fine: [30, 520, 1.6], beds: { colours: ["#d8d0b0", "#c4bc9a", "#e6dfc4", "#b0a988"], thick: 3, from: 1.0, reach: 200 }, colour: (x, z) => mix(mix(hex("#5f9a34"), hex("#8fc048"), n01(x / 8, z / 8, 5)), hex("#3f7a34"), 0.7 * smooth(0.4, 0.7, n01(x / 24, z / 24, 6))) },
      grade: { exposure: 0.96, saturation: 1.12, contrast: 1.1, shadows: "#dcf0e4", lights: "#fffce4", vignette: 0.24 }, bloom: 0.85, film: { secs: 10, camera: () => ({ at: eye, look }), wind: 0.4, blow: [0.9, 0.2] },
    },
    build(s) {
      const R = rng(6);
      TW.forEach(([x, z, r, h, seed]) => { const far = Math.hypot(x, z); s.add(column({ at: [x, -4, z], h: h + 2, seed, flat: 0.8 + 0.2 * R(), turn: seed, r: (v) => r * (1.1 - 0.16 * v + 0.12 * Math.sin(v * 5 + seed) - 0.34 * smooth(0.82, 1, v)), rock, top: GREEN, bed: 3.4, rough: 1.1, N: far < 200 ? 90 : 48, M: far < 200 ? 110 : 56 }), { tag: "towers", shadow: far < 260 });
        const q = far < 160 ? 15 : far < 320 ? 9 : 5; for (let i = 0; i < q; i++) { const a = i * 2.4 + seed, d = r * 0.66 * Math.sqrt((i + 0.3) / q); s.model(`painted-${["kapok", "tree-fern", "palm", "banana", "fan-palm"][(i + seed) % 5]}`, i + seed, { h: 7 + 8 * R(), detail: far < 130 ? 2 : far < 300 ? 1 : 0 }, { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, y: h - 1.4 + 1.5 * (1 - (d / r) ** 2), turn: i * 60, tag: "heads", shadow: far < 260 }); }
        if (far < 330) s.add(strands(Array.from({ length: 150 }, (_, i) => { const a = i * 2.4 + R(), k = 0.86 + 0.05 * R(); return { p: [x + Math.cos(a) * r * k, h - 3 - 3 * R(), z + Math.sin(a) * r * k] as V3, long: 6 + 26 * R() ** 2, wide: 0.16 + 0.3 * R(), out: [Math.cos(a), Math.sin(a)] as [number, number] }; }), ["#4f8a34", "#7cb044", "#3a6e30"], seed), { tag: "creepers", shadow: false }); });
      // our own tower's head: ferns, a tree over us; a bridge of rope to the next one
      folk(s, [[4.4, 4, 78, { staff: true }], [7, 7.4, 60, { look: 0.12 }], [1.6, 1.4, 95, { go: true, coat: 2 }]], 1.2); plant(s, "kapok", 4, -17, 3, 15); plant(s, "tree-fern", 2, -11.6, -2.4, 6); plant(s, "banana", 3, 13, 10, 5); for (let i = 0; i < 46; i++) { const a = R() * TAU, r = 6 + 14 * R(), x = -6 + Math.cos(a) * r, z = 14 + Math.sin(a) * r; if (Math.hypot(x - eye[0], z - eye[2]) < 5 || (x > 0 && x < 9 && z < 9 && z > -3)) continue; plant(s, ["aroid", "fern", "heliconia", "fern"][i % 4], i, x, z, 0.9 + 0.9 * R()); }
      { const Y = new Yard(7), a: V3 = [5, ours(5, -4) + 0.2, -6.4], b = at(0, 2.1, 0.72); for (const [dx, up, w] of [[-0.8, 0, 0.12], [0.8, 0, 0.12], [-0.95, 1.4, 0.08], [0.95, 1.4, 0.08]]) Y.rope([a[0] + dx, a[1] + up, a[2]], [b[0] + dx, b[1] + up, b[2]], 6, w, 40); for (let i = 0; i <= 90; i++) { const u = i / 90, h = lerp(a[1], b[1], u) - 6 * 4 * u * (1 - u), x = lerp(a[0], b[0], u), z = lerp(a[2], b[2], u); Y.pole([x - 0.85, h, z], [x + 0.85, h, z], 0.13, hex(i % 3 ? "#8c6a48" : "#7a5a3c")); if (i % 5 === 0) for (const e of [-0.9, 0.9]) Y.pole([x + e, h, z], [x + e, h + 1.4, z], 0.04, hex("#d8c49a")); } s.add(Y.done(), { tag: "bridge" }); }
      let n = 0; for (let i = 0; i < 3000 && n < 330; i++) { const x = lerp(-330, 420, R()), z = lerp(-40, -620, R()); if (y(x, z) < -0.6 || y(x, z) > 30 || n01(x / 44, z / 44, 7) < 0.4) continue; s.model(`painted-${["kapok", "palm", "banana", "fan-palm"][n % 4]}`, n % 11, { h: 9 + 9 * R(), detail: 0 }, { x, z, turn: n * 40, tag: "jungle", shadow: false }); n++; }
    },
    flows: (s): Live[] => { const T = fan(eye, look, s.ground, (x, z) => (y(x, z) < 90 ? null : { c: mix(hex("#7cb044"), hex("#a8cc58"), n01(x / 4, z / 4, 8)), h: 0.36 })); return [grasses(T(2, 5000, 2.5, 34, 1.2), { blades: 9, seg: 3, wide: 0.3, seed: 2, thick: 0.018, shadow: false }), mist({ from: Array.from({ length: 46 }, (_, i) => ({ at: [lerp(-240, 330, (i * 0.618) % 1), 12 + 18 * ((i * 0.37) % 1), -50 - 9 * i] as V3, every: 3, size: 34, rise: 0.5, go: [6, 1] as [number, number], strength: 0.15 })), dark: "#bcdcc8", bright: "#ffffee", light: () => 0.8, life: 9, most: 240 }),
      flock({ way: along([{ p: [40, 98, -14], w: 4 }, { p: [16, 92, -40], w: 5 }, { p: [-14, 96, -66], w: 6 }, { p: [-30, 110, -100], w: 6 }]), n: 30, span: 70, head: 90, speed: 9, size: 1.2, back: "#d8402c", belly: "#f0c43c", floor: 30 })]; } };
}

// ---- Fire land.
function fire(): View {
  const SUN = { az: 58, el: 9 }, C: V3 = [-74, 0, -40], RIM = 150, R0 = 72, th = (x: number, z: number) => Math.atan2(z - C[2], x - C[0]), rim = (a: number) => R0 * (1 + 0.1 * Math.sin(a * 2 + 1) + 0.06 * Math.sin(a * 5)), top = (a: number) => RIM + 3 * Math.sin(a * 3 + 0.4) + 5 * (n01(a * 4 + 9, 1, 1) - 0.5) - 6,
    flow = (x: number, z: number) => { let k = 0; for (const [x0, w, s] of [[70, 9, 1], [190, 13, 2], [330, 10, 3]]) { const m = x0 + 60 * Math.sin(z / 150 + s * 2) + 18 * Math.sin(z / 41 + s) - 0.32 * z; k = Math.max(k, smooth(w, w * 0.45, Math.abs(x - m) * (0.8 + 0.5 * n01(x / 9, z / 9, s)))); } return k * smooth(-60, -190, z); },
    y = (x: number, z: number) => { const a = th(x, z), r = Math.hypot(x - C[0], z - C[2]), e = r - rim(a), t = top(a); let h = e < 0 ? Math.max(66, t - 5 * smooth(0, -4, e) - 34 * smooth(-3, -8, e) - 26 * smooth(-10, -17, e) + 1.2 * e) : t - 0.3 * smooth(0, 6, e) - 0.62 * Math.max(0, e - 7) + 0.0008 * Math.max(0, e - 7) ** 2 * (e < 380 ? 1 : 0); const g = 5 * (n01(x / 60, z / 60, 2) - 0.5) + 2 * (n01(x / 15, z / 15, 3) - 0.5) - 3 * flow(x, z); if (e > 0) h = Math.max(e > 230 ? -99 : h, g); for (const [cx, cz, cr, ch] of [[260, -520, 190, 120], [470, -900, 320, 230], [-60, -980, 340, 210], [720, -640, 260, 150]]) { const q = Math.hypot(x - cx, z - cz) / cr; h = Math.max(h, ch * (1 - q) ** 1.1 - 40 * smooth(0.16, 0.08, q) || -99); } return h + (e > 0 ? 1.4 * (n01(x / 5, z / 5, 4) - 0.5) : 0.6 * (n01(x / 6, z / 6, 5) - 0.5)); },
    A0 = 0.62, eye: V3 = [C[0] + Math.cos(A0) * (R0 + 8), 0, C[2] + Math.sin(A0) * (R0 + 8)], look: V3 = [-9, RIM - 22, -90]; eye[1] = y(eye[0], eye[2]) + 15;
  return { name: "Fire land: on the rim",
    stage: {
      camera: { at: eye, look, fov: 60 }, sun: { ...SUN, color: "#ff9a5c", power: 5.4, reach: 150, centre: [-20, 110, -50] },
      sky: { top: "#5a3a6c", low: "#ff9a5c", glow: "#ffb068", glowPower: 0.7, clouds: 0.62, cloudColor: "#ff9c70", cloudShade: "#6c4474" }, ambient: { sky: "#a888bc", ground: "#a05a50", power: 1.6 },
      air: { color: "#c0706c", glow: "#ffa468", density: 0.0006, base: 0, fall: 150, start: 90, sky: 0.08 },
      lamps: [{ at: [C[0], 78, C[2]], color: "#ff6a20", power: 9000, reach: 190 }, { at: [C[0] + 30, 80, C[2] - 30], color: "#ff7a2c", power: 5000, reach: 150 }],
      ground: { y, far: 3000, grain: 0.7, fine: [40, 760, 1.6], beds: { colours: ["#4a3040", "#6a3c44", "#38243a", "#8a4c44"], thick: 4, from: 1.1, reach: 700, wild: true }, colour: (x, z) => mix(mix(hex("#3a2834"), hex("#5e3a40"), n01(x / 12, z / 12, 6)), hex("#7a4440"), 0.7 * smooth(0.5, 0.75, n01(x / 34, z / 34, 7))),
        paint: { uniforms: {}, decl: `float lava1(vec2 q, float s, float x0, float w) { float m = x0 + 60.0 * sin(q.y / 150.0 + s * 2.0) + 18.0 * sin(q.y / 41.0 + s) - 0.32 * q.y; return smoothstep(w, w * 0.4, abs(q.x - m) * (0.75 + 0.5 * vn(q / 9.0))) * smoothstep(-70.0, -190.0, q.y); }`,
          glow: `{ float r = length(P.xz - vec2(${C[0].toFixed(1)}, ${C[2].toFixed(1)})), lake = step(r, 74.0) * smoothstep(68.0, 66.4, P.y), k = max(lake, step(P.y, 24.0) * max(lava1(P.xz, 1.0, 70.0, 9.0), max(lava1(P.xz, 2.0, 190.0, 13.0), lava1(P.xz, 3.0, 330.0, 10.0)))); float crust = smoothstep(0.36, 0.62, fbm(P.xz * (lake > 0.5 ? 0.09 : 0.13)) + 0.25 * (vn(P.xz * 0.5) - 0.5)); e += k * mix(vec3(3.4, 1.05, 0.16), vec3(0.42, 0.05, 0.02), crust); }` } },
      grade: { exposure: 1.02, saturation: 1.06, contrast: 1.1, shadows: "#e4d8ff", lights: "#fff0dc", vignette: 0.3 }, bloom: 1.15, film: { secs: 10, camera: () => ({ at: eye, look }), wind: 0.6, blow: [0.9, 0.2] },
    },
    build(s) {
      // they go along the rim, one behind the other, small before the smoke
      for (let i = 0; i < 5; i++) { const a = 0.3 - 0.075 * i - (i > 2 ? 0.1 : 0), r = rim(a) + 3.4, x = C[0] + Math.cos(a) * r, z = C[2] + Math.sin(a) * r; folk(s, [[x, z, 90 - (a * 180) / Math.PI - 20, { go: true, staff: i === 0, coat: i }]], 1.5); }
      const R = rng(5); for (let i = 0; i < 40; i++) { const a = -1.7 + 2.3 * R(), r = rim(a) + 1 + 13 * R(), x = C[0] + Math.cos(a) * r, z = C[2] + Math.sin(a) * r; if (Math.hypot(x - eye[0], z - eye[2]) < 7) continue; s.model("painted-boulder-basalt", i, { detail: 2 }, { x, z, scale: 0.25 + 0.6 * R() ** 2, turn: i * 40, tag: "stones" }); }
      herd(s, "goat-tawny", [[C[0] + Math.cos(-0.9) * (rim(-0.9) + 6), C[2] + Math.sin(-0.9) * (rim(-0.9) + 6), 30], [C[0] + Math.cos(-0.98) * (rim(-0.98) + 4), C[2] + Math.sin(-0.98) * (rim(-0.98) + 4), 200]], { scale: 1.5 });
    },
    flows: (): Live[] => [mist({ from: Array.from({ length: 60 }, (_, i) => { const a = i * 2.4, r = 52 * Math.sqrt((i + 0.5) / 60); return { at: [C[0] + Math.cos(a) * r, 78, C[2] + Math.sin(a) * r] as V3, every: 1.6, size: 20 + 12 * ((i * 0.37) % 1), rise: 17, go: [7, -2] as [number, number], strength: 0.2 }; }), dark: "#5a3c5c", bright: "#ff9a5a", light: (p) => smooth(190, 80, p[1]), life: 8, most: 700 }), mist({ from: [[260, 112, -520], [470, 220, -900], [-60, 200, -980]].flatMap((p, k) => Array.from({ length: 26 }, (_, i) => ({ at: [p[0] + 0.5 * i * i * 0.4 + 8 * Math.sin(i * 2.4), p[1] + 9 * i, p[2] + 8 * Math.cos(i * 1.7)] as V3, every: 0.5, size: 26 + 10 * k + 4.2 * i, rise: 9, go: [9, -2] as [number, number], strength: 0.16 * (1 - i / 30) }))), dark: "#5c3e60", bright: "#ff9c68", light: (p) => smooth(330, 120, p[1]), life: 9, most: 300 }),
      flock({ way: along([{ p: [60, 150, -60], w: 5 }, { p: [30, 160, -110], w: 7 }, { p: [-10, 176, -150], w: 7 }, { p: [-60, 190, -190], w: 7 }]), n: 8, span: 80, head: 100, speed: 7, size: 2.2, back: "#1c1420", belly: "#7a4038", floor: 60 })] };
}

// ---- Rice terraces.
function rice(): View {
  const SUN = { az: 64, el: 17 }, STEP = 4.3, raw = (x: number, z: number) => { const cx = x - 14, cz = (z + 128) * 0.86, rho = Math.hypot(cx, cz) + 22 * Math.sin(Math.atan2(cz, cx) * 5 + 0.6) * smooth(40, 150, Math.hypot(cx, cz)) + 13 * (n01(x / 32, z / 32, 1) - 0.5), open = smooth(-0.25, 0.75, (0.5 * cx - 0.86 * cz) / (Math.hypot(cx, cz) + 1)); return 12 + 118 * (1 - 0.8 * open) * Math.min(1.5, Math.max(0, (rho - 34) / 172)) ** 1.3 + 7 * (n01(x / 60, z / 60, 4) - 0.5) + 150 * smooth(420, 1100, Math.hypot(x, z)) * n01(x / 260, z / 260, 3); },
    lvl = (x: number, z: number) => { const h = raw(x, z); return h; }, field = (x: number, z: number) => { const v = lvl(x, z) / STEP, i = Math.floor(v), f = v - i; return { i, f, h: i * STEP }; },
    y = (x: number, z: number) => { const q = field(x, z), r = Math.hypot(x, z); if (r > 620) return raw(x, z); return q.h + STEP * smooth(0.86, 0.99, q.f) + 0.42 * smooth(0.74, 0.8, q.f) * smooth(0.99, 0.9, q.f) * 0 + 0.36 * smooth(0.14, 0.07, q.f) - 0.0; }, wet = (x: number, z: number) => { const q = field(x, z); return Math.hypot(x + 18, z - 66) > 34 && n01(q.i * 3.3, Math.floor((x + 9 * Math.sin(z / 20)) / (46 + 20 * n01(q.i, 1, 5))) * 1.7, 6) > 0.42; },
    eye: V3 = [-18, 0, 66], look: V3 = [6, 0, -50]; eye[1] = y(-18, 66) + 11; look[1] = eye[1] - 47;
  return { name: "Rice terraces: from the topmost field",
    stage: {
      camera: { at: eye, look, fov: 56 }, sun: { ...SUN, color: "#ffe0a0", power: 5.8, reach: 190, centre: [10, 80, -50] },
      sky: { top: "#7cb4d8", low: "#fdf0d4", glow: "#ffeab4", glowPower: 0.6, clouds: 0.5, cloudColor: "#fffaf0", cloudShade: "#c4cce0" }, ambient: { sky: "#b4d0ec", ground: "#86a850", power: 1.35 },
      air: { color: "#dbe6e0", glow: "#fff0c4", density: 0.0012, base: 0, fall: 60, start: 90, sky: 0.08 },
      water: { level: 60, at: (x, z) => { const q = field(x, z); return Math.hypot(x, z) < 420 ? q.h + (wet(x, z) ? 0.2 : -0.7) : -50; }, shallow: "#c8dcdc", deep: "#6fa0ac", ripple: 0.1, size: 430, grade: 2.4, foam: 0, breeze: 0.12 },
      ground: { y, far: 2400, sheen: 0.4, grain: 0.5, fine: [24, 520, 0.72], colour: (x, z, h, sl) => { const q = field(x, z), g = mix(mix(hex("#8cc83c"), hex("#b8d850"), n01(q.i * 1.7, x / 50, 7)), hex("#5f9a34"), 0.6 * smooth(0.5, 0.8, n01(x / 20, z / 20, 8))); return mix(g, hex("#6a8a3c"), smooth(0.5, 1, sl) * 0.7 + 0.5 * smooth(0.14, 0.07, q.f)); } },
      grade: { exposure: 0.95, saturation: 1.12, contrast: 1.1, shadows: "#e0eef0", lights: "#fff8e2", vignette: 0.22 }, bloom: 0.85, film: { secs: 10, camera: () => ({ at: eye, look }), wind: 0.4, blow: [0.9, 0.2] },
    },
    build(s) {
      const R = rng(6); folk(s, [[9, 34, 74, { go: true, staff: true }], [12, 32.4, 74, { go: true }], [15, 30.8, 74, { go: true, coat: 2 }]], 1.35);
      // those who work the fields, their beasts, a few houses on the spurs, bamboo
      let n = 0; for (let i = 0; i < 900 && n < 22; i++) { const x = lerp(-60, 70, R()), z = lerp(40, -90, R()), q = field(x, z); if (q.f < 0.25 || q.f > 0.7) continue; s.model(["painted-folk-hoe", "painted-folk-pails", "painted-folk-cutter", "painted-folk-hoe-2"][n % 4], n, { detail: 2 }, { x, z, turn: n * 60, scale: 1.25, tag: "farmers" }); n++; } { let k = 0; for (let i = 0; i < 400 && k < 5; i++) { const x = lerp(-30, 40, R()), z = lerp(34, -40, R()), q = field(x, z); if (q.f < 0.3 || q.f > 0.65) continue; s.model("painted-cow", k, { detail: 2, clip: "graze" }, { x, z, turn: k * 80, scale: 1.4, tag: "cows" }); k++; } }
      { let k = 0; for (let i = 0; i < 1200 && k < 16; i++) { const x = lerp(-170, 190, R()), z = lerp(-30, -300, R()), q = field(x, z); if (q.f < 0.35 || q.f > 0.6 || n01(x / 50, z / 50, 9) < 0.55) continue; const Y = new Yard(300 + k); Y.cabin({ at: [0, 0, 0], turn: 0, w: 7, d: 5.4, h: 3.4, rise: 3.6, wall: ["#b8925c", "#a5804c"], roof: ["#8a7444", "#78633a"], trim: "#5c4328", detail: 1, over: 1.1, windows: [] }); s.add(Y.done(), { at: [x, q.h, z], turn: 40 * k, tag: "houses" }); k++; } }
      let t = 0; for (let i = 0; i < 2400 && t < 90; i++) { const x = lerp(-240, 260, R()), z = lerp(20, -420, R()), q = field(x, z); if (q.f < 0.82 || n01(x / 40, z / 40, 10) < 0.5 || (z > 34 && x > -44 && x < 26)) continue; plant(s, ["bamboo", "palm", "banana", "stone-pine"][t % 4], t, x, z, t % 4 === 2 ? 5 : 10 + 5 * R(), { shadow: z > -200 }); t++; }
    },
    flows: (s): Live[] => { const T = fan(eye, look, s.ground, (x, z) => { const q = field(x, z); return wet(x, z) && q.f > 0.1 && q.f < 0.86 ? (n01(x * 1.4, z * 1.4, 11) > 0.62 ? { c: hex("#a8d44c"), h: 0.32 } : null) : { c: mix(hex("#8cc83c"), hex("#c4dc5c"), n01(x / 4, z / 4, 12)), h: 0.42 }; }); return [grasses(T(2, 11000, 3, 80, 1.1), { blades: 8, seg: 3, wide: 0.34, seed: 2, thick: 0.02, shadow: false }), mist({ from: Array.from({ length: 34 }, (_, i) => ({ at: [lerp(-240, 260, (i * 0.618) % 1), 26 + 20 * ((i * 0.37) % 1), -150 - 8 * i] as V3, every: 3, size: 34, rise: 0.4, go: [5, 1] as [number, number], strength: 0.14 })), dark: "#c4dcd4", bright: "#fff8e0", light: () => 0.85, life: 9, most: 200 }),
      flock({ way: along([{ p: [60, 110, -20], w: 4 }, { p: [30, 100, -60], w: 6 }, { p: [-10, 96, -100], w: 6 }, { p: [-50, 104, -140], w: 6 }]), n: 14, span: 60, head: 80, speed: 7, size: 1.6, back: "#ffffff", belly: "#dce8e4", floor: 60 })]; } };
}

// ---- Red rock towers.
function red(): View {
  const SUN = { az: -96, el: 21 }, H = 112, out = (x: number, z: number) => Math.max(x - (13 + 7 * Math.sin(z / 15) + 4 * (n01(z / 5, 1, 1) - 0.5) + 0.35 * Math.max(0, z)), -(z + 27 + 7 * Math.sin(x / 11 + 1) + 4 * (n01(x / 5, 2, 1) - 0.5)), -x - 74),
    MESA: [number, number, number, number][] = [[128, -150, 34, 1.02], [66, -236, 20, 0.92], [-60, -260, 52, 1.05], [250, -300, 60, 0.96], [170, -96, 10, 0.72], [-190, -420, 90, 1.1], [120, -470, 44, 1], [380, -560, 100, 1.04], [30, -640, 60, 0.86], [-60, -900, 130, 1.08], [280, -960, 90, 0.9], [560, -900, 140, 1.1]],
    floor = (x: number, z: number) => 4 * (n01(x / 70, z / 70, 2) - 0.5) + 1.2 * (n01(x / 16, z / 16, 3) - 0.5), fall = (d: number, h: number) => (d < 0 ? 1 : d < 60 ? Math.max(0, 1 - 0.46 * smooth(0, 2.4, d) - 0.06 * smooth(2, 7, d) - 0.24 * smooth(7, 9.4, d) - 0.24 * smooth(9, 52, d) ** 0.75) : 0) * h,
    y = (x: number, z: number) => { const f = floor(x, z); let h = f + fall(out(x, z), H + 1.5 * (n01(x / 9, z / 9, 4) - 0.5) - f); for (const [a, b, r, k] of MESA) { const q = Math.hypot(x - a, (z - b) * 1.15); if (q > r + 90) continue; const w = Math.atan2(z - b, x - a); h = Math.max(h, f + fall(q - r * (0.8 + 0.5 * n01(Math.cos(w) * 1.6 + a, Math.sin(w) * 1.6 + b, 5)) - 3 * (n01(x / 6, z / 6, 6) - 0.5), H * k)); } return h; },
    eye: V3 = [-9, H + 8.2, 7], look: V3 = [18, H - 24, -80], A = hex("#d8602c"), B = hex("#ee8a4c"), C = hex("#b8482a");
  return { name: "Red rock towers: on a mesa",
    stage: {
      camera: { at: eye, look, fov: 56 }, sun: { ...SUN, color: "#ffd8a4", power: 6.2, reach: 170, centre: [20, 70, -50] },
      sky: { top: "#3f8ad4", low: "#e4e8ec", glow: "#fff0d0", glowPower: 0.3, clouds: 0.34, cloudColor: "#ffffff", cloudShade: "#c4c8dc" }, ambient: { sky: "#94b8ec", ground: "#d08058", power: 1.3 },
      air: { color: "#d4c4cc", glow: "#ffe6c0", density: 0.00038, base: 0, fall: 160, start: 120, sky: 0.04 },
      ground: { y, far: 3600, sheen: 0.3, grain: 0.6, fine: [50, 760, 1.5], beds: { colours: ["#c8562c", "#e07a44", "#b0442a", "#f0985c", "#d46a38", "#983a28"], thick: 5, from: 0.7, reach: 1600, wild: true }, colour: (x, z, h) => { const r = Math.hypot(x, z), c = mix(mix(A, B, smooth(0.35, 0.7, n01(x / 24, z / 24, 7))), C, 0.6 * smooth(0.55, 0.8, n01(x / 12, z / 34, 8))), wash = smooth(0.05, 0, Math.abs(n01(x / 90 + 0.15 * n01(x / 20, z / 20, 9), z / 130, 10) - 0.5)); const d = h < 30 ? mix(c, hex("#f0c090"), 0.8 * wash) : c; return mix(d, mix(hex("#8a9a5c"), hex("#a894c4"), smooth(0.45, 0.6, n01(x / 160, z / 90, 11))), 0.75 * smooth(1300, 1900, r)); } },
      grade: { exposure: 0.94, saturation: 1.1, contrast: 1.1, shadows: "#e2e4ff", lights: "#fff6e4", vignette: 0.24 }, bloom: 0.75, film: { secs: 10, camera: () => ({ at: eye, look }), wind: 0.5, blow: [0.9, 0.2] },
    },
    build(s) {
      const R = rng(7); folk(s, [[4.6, -14, 74, { staff: true }], [7.4, -11.6, 62, { look: 0.14 }], [1.6, -17.4, 84, { coat: 2 }], [-5.6, -15, 80, { go: true, coat: 3 }]], 1.2); herd(s, "goat-tawny", [[-19, -19, 30], [-23, -14, 200], [-15, -22, 340]], { scale: 1.4, clip: "raise" });
      plant(s, "juniper", 3, -18, -8, 6); plant(s, "juniper", 5, 11, -3, 4); for (let i = 0; i < 34; i++) { const x = lerp(-30, 14, R()), z = lerp(14, -24, R()); if (out(x, z) > -2 || Math.hypot(x - eye[0], z - eye[2]) < 5 || (x > -1 && z < -8 && z > -20)) continue; plant(s, ["sage", "pricklypear", "rabbitbrush", "tussock", "saltbush"][i % 5], i, x, z, i % 5 === 1 ? 0 : 0.6 + 0.6 * R(), i % 5 === 1 ? { scale: 0.7 } : {}); }
      for (let i = 0; i < 12; i++) { const x = lerp(-26, 13, R()), z = lerp(8, -26, R()); if (out(x, z) > -1.5 || Math.hypot(x - eye[0], z - eye[2]) < 6) continue; s.model("painted-slab-sandstone", i, { detail: 2 }, { x, z, scale: 1 + 1.6 * R(), turn: i * 40, tint: "#f0a078", tag: "stones" }); }
      let n = 0; for (let i = 0; i < 3000 && n < 150; i++) { const x = lerp(-200, 420, R()), z = lerp(-60, -620, R()); if (y(x, z) > 8 || n01(x / 40, z / 40, 12) < 0.5) continue; s.model(["painted-saguaro", "painted-organpipe", "painted-joshua-tree", "painted-creosote"][n % 4], n % 9, { detail: 0, ...(n % 4 === 2 ? { h: 9 } : {}) }, { x, z, turn: n * 40, scale: 1.4, tag: "floor", shadow: false }); n++; }
      herd(s, "horse-bay", Array.from({ length: 14 }, (_, i): [number, number, number] => [60 + 34 * R(), -120 - 24 * R(), 20 + 10 * i]), { scale: 1.6, clip: "walk" });
    },
    flows: (): Live[] => [flock({ way: along([{ p: [60, H + 4, -20], w: 4 }, { p: [40, H - 8, -60], w: 6 }, { p: [10, H + 2, -90], w: 6 }, { p: [-30, H + 16, -110], w: 6 }]), n: 5, span: 60, head: 80, speed: 6, size: 2.8, back: "#2a2028", belly: "#8a5a48", floor: 60 })] };
}
const VIEWS: Record<string, () => View> = { peaks, jungle, fire, rice, red };
export default (view: string): Stage => { const v = (VIEWS[view] ?? peaks)(); return { name: v.name, ...v.stage, build: v.build, flows: v.flows }; };
void drawn; void cloudSea; void billow; void tone;
