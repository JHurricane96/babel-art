// Height for the twelve lands we have (the owner, 2026-12-24: "I wouldn't shoehorn in verticality where it doesn't make sense ... as long as e.g. we don't make golden plains hilly"): one great thing in each, everything else as it is today (recipes/heights.md).
//   --view=dunes    Sand dunes: a plateau of rock; sand comes over its edge as water would, and has heaped a ramp one can climb
//   --view=plains   Golden plains: level to the horizon; one long cliff across it, a second plain on top
//   --view=mirror   Mirror flats: flat; one tall island of rock, doubled in the water
//   --view=flowers  Flower hills: steeper hills, a village on top of one
import type { Cast, Stage, V3 } from "../stage";
import { grasses, type Live, type Tuft } from "../flow";
import { along, flock } from "../flock";
import { Yard } from "../harbour";
import { mill } from "../mill";
import { drawn } from "../sand";
import { billow, plunge } from "../streams";
import { clamp, hex, lerp, mix, rng, smooth, tone } from "../../models/mesh";
import { bedded, column, folk, herd, lathe, n01, plant, rad, ridged, TAU, type View } from "../lands";
import { rows } from "./dunes";

const lin3 = (c: V3): V3 => c.map((v) => v ** 2.2) as V3, sunOf = (az: number, el: number): V3 => [Math.sin(az * rad) * Math.cos(el * rad), Math.sin(el * rad), -Math.cos(az * rad) * Math.cos(el * rad)];
/** Tufts over a fan of ground before the eye; `pick` says how each looks, or leaves it bare. */
export const fan = (eye: V3, look: V3, g: Cast["ground"], pick: (x: number, z: number) => { c: V3; h: number; plume?: number } | null) => (seed: number, n: number, r0: number, r1: number, wide = 0.95): Tuft[] => { const R = rng(seed), out: Tuft[] = [], a0 = Math.atan2(look[0] - eye[0], -(look[2] - eye[2])); for (let i = 0; i < n * 4 && out.length < n; i++) { const a = a0 + lerp(-wide, wide, R()), r = Math.sqrt(lerp(r0 * r0, r1 * r1, R())), x = eye[0] + Math.sin(a) * r, z = eye[2] - Math.cos(a) * r, q = pick(x, z), e = 0.6; if (q) out.push({ p: [x, g(x, z), z], slope: [(g(x + e, z) - g(x - e, z)) / (2 * e), (g(x, z + e) - g(x, z - e)) / (2 * e)], h: q.h * (0.65 + 0.7 * n01(x / 9, z / 9, 6)), c: lin3(q.c), plume: q.plume ?? 0 }); } return out; };

// ---- Sand dunes.
function dunes(): View {
  const SUN = { az: -118, el: 30 }, H = 104, low = rows(7, 150, 4, 15, 24), high = rows(9, 120, 4, 15, 30), RAMP = 128, POUR: [number, number, number][] = [[-150, 13, 0.36], [-96, 6, 0.24], [-34, 22, 0.44], [30, 8, 0.27], [-252, 20, 0.42]],
    edge = (x: number) => -176 + 34 * Math.sin(x / 76 + 0.7) + 15 * Math.sin(x / 31) + 9 * (n01(x / 12, 1, 1) - 0.5) - 0.12 * x, inside = (x: number, z: number) => Math.min(edge(x) - z, 0.9 * (262 + 40 * Math.sin(z / 60) + 14 * (n01(z / 14, 2, 2) - 0.5) - x)),
    /** Where the sand goes over, the edge is worn down. */ worn = (x: number) => { let k = 0; for (const [q, w] of POUR) k = Math.max(k, smooth(w * 0.62, w * 0.2, Math.abs(x - q))); return Math.max(k, smooth(17, 6, Math.abs(x - RAMP))); },
    y = (x: number, z: number) => { const d = inside(x, z), g = low(x, z) * smooth(-6, -70, d) + 1.5, t = H + high(x, z) * smooth(8, 60, d) - 5 * worn(x) * smooth(26, 2, d); let h = d < -3 ? g : lerp(g, t, 0.42 * smooth(-2.5, 1, d) + 0.2 * smooth(3, 5.5, d) + 0.38 * smooth(8, 11, d));
      for (const [q, , k] of [...POUR, [RAMP, 34, 0.99] as [number, number, number]]) { const e = edge(q), far = Math.hypot((x - q) * 1.0, z - e - 2 - (k > 0.9 ? 6 : 0)); h = Math.max(h, H * k - (k > 0.9 ? 4 : 0) - 0.66 * far * (1 - 0.0011 * Math.min(far, 260))); } return h; },
    eye: V3 = [-14, 0, 64], look: V3 = [4, 0, -120]; eye[1] = y(-14, 64) + 17; look[1] = eye[1] + 21;
  const A = hex("#dc9c50"), B = hex("#cc8148"), C = hex("#e6bc88"), ROCK = ["#a86246", "#bd7a56", "#94523c", "#cc9470", "#9e5c46"], sd = sunOf(SUN.az, SUN.el), TR = (i: number): V3 => { const u = i / 40, x = lerp(4, RAMP - 2, u), z = lerp(8, -168, u ** 1.25); return [x, y(x, z), z]; };
  return { name: "Sand dunes: the plateau",
    stage: {
      camera: { at: eye, look, fov: 52 }, sun: { ...SUN, color: "#ffdcae", power: 6, reach: 260, centre: [0, 40, -110] },
      sky: { top: "#b49cb0", low: "#f2d4a8", glow: "#ffeac0", glowPower: 0.2, clouds: 0.4, cloudColor: "#fbe8cc", cloudShade: "#d8b8ac" }, ambient: { sky: "#c8b4d0", ground: "#d09a68", power: 1.3 },
      air: { color: "#f2d4a0", glow: "#ffeac0", density: 0.0007, base: 0, fall: 160, start: 90, sky: 0.05 },
      ground: { y, far: 2600, fine: [70, 460, 1.5], grain: 0.3, beds: { colours: ROCK, thick: 4.4, from: 0.95, reach: 900, wild: true }, paint: drawn({ wind: [0.9, -0.25], dark: "#c98a5c", light: "#ffe6b4" }), colour: (x, z, h, sl) => mix(mix(mix(A, B, smooth(0.35, 0.7, n01(x / 70, z / 70, 11))), C, 0.7 * smooth(0.5, 0.75, n01(x / 34, z / 90, 12))), hex("#b5603a"), smooth(0.95, 1.4, sl) * (inside(x, z) > -4 ? 1 : 0)) },
      grade: { exposure: 0.93, saturation: 1.04, contrast: 1.1, shadows: "#e6dcff", lights: "#fff4e0", vignette: 0.22 }, bloom: 0.75, film: { secs: 10, camera: () => ({ at: eye, look }), wind: 0.6, blow: [0.9, 0.2] },
    },
    build(s) {
      // the caravan goes to the ramp and up it
      [...Array(9)].forEach((_, i) => { const p = TR(i * 3.4 + 4), q = TR(i * 3.4 + 5), t = (Math.atan2(-(q[2] - p[2]), q[0] - p[0]) * 180) / Math.PI; if (i === 8 || i === 4) folk(s, [[p[0], p[2], t, { go: true, staff: true, coat: i ? 0 : 2 }]], 1.5); else s.model(["painted-camel-pack", "painted-camel-rider", "painted-camel-pack-pale", "painted-camel-pack-dark"][i % 4], i, { detail: 2, clip: "walk", phase: (i * 0.37) % 1 }, { x: p[0], z: p[2], y: p[1] - 0.1, turn: t, scale: 1.5, tag: "caravan" }); });
      // pieces of the plateau that were left standing, and blocks under it
      const rock = bedded(ROCK.map(hex), 5); for (const [x, z, r, h, k] of [[318, -250, 16, 88, 1], [352, -226, 9, 58, 2], [420, -360, 24, 96, 3]]) s.add(column({ at: [x, -4, z], h, seed: k, r: (v) => r * (1.35 - 0.5 * v), rock, top: C, bed: 5 }), { tag: "pillars" });
      const R = rng(4); for (let i = 0; i < 26; i++) { const x = lerp(-230, 180, R()), z = edge(x) + 7 + 16 * R(); if (worn(x) > 0.05 || Math.abs(x - RAMP) < 110) continue; s.model("painted-boulder-sandstone", i, { detail: 1 }, { x, z, scale: 2 + 5 * R() ** 2, turn: i * 50, tint: "#e09a70", tag: "blocks" }); }
      // up there: a watchtower's stump and two palms, to show how high it is
      { const x = 74, z = edge(74) - 16, W = hex("#dca06a"); s.add(lathe([[0, 4.4, W], [15, 3.4, W], [15.2, 4, W], [18, 4, W], [18, 3, tone(W, 0.6)]], 14), { at: [x, y(x, z) - 1, z], tag: "tower" }); plant(s, "palm", 3, 60, edge(60) - 12, 12, { shadow: true }); plant(s, "palm", 5, 55, edge(55) - 15, 9); }
    },
    flows: () => [...POUR.flatMap(([x, w, k], i) => { const e = edge(x) - 1.5, t = y(x, e - 15) + 0.6, f = H * k - 3; return [plunge({ top: [x, t, e - 9], foot: [x, f, e - 5], wide: w, a: Math.PI / 2, out: 11, clear: "#d98f42", shade: "#c97f48", white: "#ffcf7c", warm: "#ffe2a4", sun: sd, seed: 3 + i, left: 0.9, thick: 0.45 }), plunge({ top: [x + 1, t - 0.4, e - 9], foot: [x + 1, f, e - 6], wide: w * 0.6, a: Math.PI / 2, out: 9, clear: "#d98f42", shade: "#c97f48", white: "#ffd48a", warm: "#ffe2a4", sun: sd, seed: 13 + i, left: 0.9, thick: 0.6 }), billow({ at: [x, f + 2, e + 9], r: w * 0.6, high: 7, n: 14, size: 3.6, life: 5, dark: "#c08a50", bright: "#e8bc80", sun: sd, wind: [2.4, 0.4], thick: 0.07 })]; }),
      flock({ way: along([{ p: [60, 90, -60], w: 5 }, { p: [10, 96, -110], w: 7 }, { p: [-50, 104, -130], w: 7 }, { p: [-90, 100, -90], w: 6 }]), n: 7, span: 70, head: 90, speed: 6, size: 2, back: "#4a3428", belly: "#a87850", floor: 40 })] };
}

// ---- Golden plains.
const STRAW = hex("#e6b84a"), PALE = hex("#f0d684"), RUSTY = hex("#c99040"), GREEN = hex("#94a04a");
function plains(): View {
  const SUN = { az: -74, el: 27 }, H = 150, cliff = (x: number) => -1150 + 150 * Math.sin(x / 520 + 0.5) + 70 * Math.sin(x / 210 + 1) + 34 * (n01(x / 70, 1, 1) - 0.5) + 16 * (n01(x / 22, 2, 2) - 0.5) + 170 * smooth(70, 0, Math.abs(x - 210 - 12 * Math.sin(x / 9))) * -1,
    // (level: what there is of ups and downs a man would not notice)
    y = (x: number, z: number) => { const d = cliff(x) - z, g = 1.3 * (n01(x / 120, z / 120, 3) - 0.5) + 0.4 * (n01(x / 18, z / 18, 4) - 0.5); return g + H * (0.13 * smooth(-90, -6, d) + 0.44 * smooth(-7, 5, d) + 0.1 * smooth(12, 26, d) + 0.33 * smooth(26, 38, d)) + 3 * (n01(x / 160, z / 160, 5) - 0.5) * smooth(40, 90, d); },
    eye: V3 = [0, 9.2, 40], look: V3 = [4, 13.4, -60], hue = (x: number, z: number) => mix(mix(mix(STRAW, PALE, smooth(0.45, 0.75, n01(x / 60, z / 34, 25))), RUSTY, 0.7 * smooth(0.55, 0.8, n01(x / 38 + 9, z / 24, 26))), GREEN, 0.4 * smooth(0.66, 0.85, n01(x / 80, z / 50, 27)));
  return { name: "Golden plains: the long cliff",
    stage: {
      camera: { at: eye, look, fov: 46 }, sun: { ...SUN, color: "#ffe2a8", power: 6.4, reach: 150, centre: [0, 0, -50], patches: { size: 420, cover: 0.4, speed: 20, seed: 5, clear: [0, -30, 190] } },
      sky: { top: "#7fa6cc", low: "#f6e4bc", glow: "#fff0c8", glowPower: 0.3, clouds: 0.5, cloudColor: "#fff6e4", cloudShade: "#c8b8a8", heaps: 0.12, heapsAt: 6 }, ambient: { sky: "#b4c0d8", ground: "#c8a050", power: 1.3 },
      air: { color: "#e8d6b4", glow: "#ffeab8", density: 0.00026, base: 0, fall: 160, start: 200, sky: 0.04 },
      ground: { y, far: 4200, sheen: 0.6, grain: 0.5, fine: [80, 1500, 5], beds: { colours: ["#c08a58", "#a86c48", "#d8a878", "#b87c50", "#8f5a40", "#e0bc8c"], thick: 9, from: 0.45, reach: 3000, wild: true }, colour: (x, z, h, sl) => { const d = cliff(x) - z, scree = d < 0 && d > -100 ? smooth(-100, -20, d) : 0; return mix(mix(hue(x, z), hex("#b98a54"), 0.7 * scree), hex("#b07850"), smooth(0.5, 0.9, sl)); } },
      grade: { exposure: 0.95, saturation: 1.1, contrast: 1.08, shadows: "#e6e6ff", lights: "#fff6e0", vignette: 0.24 }, bloom: 0.75, film: { secs: 10, camera: () => ({ at: eye, look }), wind: 0.8, blow: [0.95, 0.25] },
    },
    build(s) {
      folk(s, [[6.6, 9, 96, { go: true, staff: true }], [9.0, 10.4, 98, { go: true }], [11.6, 9.2, 94, { go: true, coat: 2 }]], 1.35);
      plant(s, "acacia", 5, -21, -34, 14); plant(s, "baobab", 2, 66, -128, 19); for (const [x, z, h, k] of [[-120, -190, 14, 7], [-64, -330, 13, 3], [160, -310, 15, 9], [250, -520, 16, 4], [-260, -480, 15, 8], [40, -640, 14, 6]]) plant(s, "acacia", k, x, z, h, { shadow: false });
      for (const [x, z, k] of [[-46, -76, 2.6], [-41, -80, 1.8], [-50, -82, 3.4], [104, -250, 4], [112, -258, 2.6]]) s.model("painted-boulder-granite", Math.round(x + 90), { detail: 2 }, { x, z, scale: 1.9 * k, turn: x * 11, tint: "#e8d0b8", tag: "granite" }); s.model("painted-termite", 2, { detail: 2 }, { x: -13, z: 4, turn: 40, scale: 1.2, tag: "termites" });
      const Q = rng(3), at = (n: number, cx: number, cz: number, wx: number, wz: number, t: number): [number, number, number][] => [...Array(n)].map(() => [cx + wx * (Q() + Q() - 1), cz + wz * (Q() + Q() - 1), t + 40 * (Q() - 0.5)]); herd(s, "elephant", [[-6, -52, 160], [3, -58, 172], [11, -55, 168], [18, -61, 176]], { clip: "walk", scale: 1.25 }); herd(s, "zebra", at(16, 44, -66, 20, 12, 180), { scale: 1.3 }); herd(s, "gazelle", at(18, -44, -48, 20, 9, 10), { scale: 1.3 }); herd(s, "wildebeest", at(80, 20, -190, 130, 34, 180), { scale: 1.4, clip: "walk" }); herd(s, "giraffe", [[-24, -110, 20], [-34, -116, 200], [-14, -120, 40]], { scale: 1.2 });
      // on the second plain: trees along its edge, small as grains; a line of water comes down where the edge is notched
      for (let i = 0; i < 46; i++) { const x = -1100 + 2200 * Q(), z = cliff(x) - 46 - 120 * Q() ** 2; if (Math.abs(x - 210) < 60) continue; s.model("painted-acacia", i % 9, { h: 15 + 7 * Q(), detail: 0 }, { x, z, turn: i * 50, tag: "far trees", shadow: false }); }
    },
    flows: (s) => { const T = fan(eye, look, s.ground, (x, z) => ({ c: tone(hue(x, z), 1.02), h: 0.8, plume: 0.6 * Math.max(0, n01(x / 13, z / 10, 5) * 1.7 - 0.7) })); return [grasses(T(2, 9000, 7, 62), { blades: 10, seg: 3, wide: 0.55, seed: 2, thick: 0.02, shadow: false }), grasses(T(3, 17000, 58, 230), { blades: 6, seg: 2, wide: 1.4, seed: 3, thick: 0.035, shadow: false }), flock({ way: along([{ p: [90, 30, -60], w: 6 }, { p: [30, 34, -100], w: 8 }, { p: [-40, 42, -140], w: 9 }, { p: [-120, 40, -160], w: 9 }]), n: 26, span: 80, head: 130, speed: 9, size: 1.3, back: "#3a3430", belly: "#d8c8a8", floor: 12 })]; } };
}

// ---- Mirror flats.
function mirror(): View {
  const SUN = { az: -58, el: 24 }, eye: V3 = [0, 3.9, 40], look: V3 = [3, 9.6, -60], I: V3 = [26, 0, -250],
    y = (x: number, z: number) => { const r = Math.hypot(x, z); return -0.32 + 0.5 * smooth(0.62, 0.78, n01(x / 46, z / 15, 1) + 0.12 * (n01(x / 9, z / 4, 2) - 0.5)) + smooth(1500, 2600, r) * 170 * ridged(x, z, 1 / 900, 9, 5); };
  return { name: "Mirror flats: the one island",
    stage: {
      camera: { at: eye, look, fov: 52 }, sun: { ...SUN, color: "#ffeccb", power: 5.4, reach: 170, centre: [10, 30, -170] },
      sky: { top: "#6fb0e0", low: "#fbeee6", glow: "#fff4dc", glowPower: 0.4, clouds: 0.62, cloudColor: "#ffffff", cloudShade: "#d0c4dc", heaps: 0.16, heapsAt: 4 }, ambient: { sky: "#c4d8f0", ground: "#ece4e0", power: 1.45 },
      air: { color: "#ecdfe0", glow: "#fff2dc", density: 0.00045, base: 0, fall: 90, start: 120, sky: 0.05 },
      water: { level: 0, shallow: "#b4aeb6", deep: "#8fa4b8", ripple: 0.05, size: 5200, foam: 0, breeze: 0.12 },
      ground: { y, far: 3200, sheen: 0.4, grain: 0.35, fine: [60, 420, 2], colour: (x, z, h) => mix(mix(hex("#f8f3ee"), hex("#f0dfd4"), n01(x / 8, z / 5, 3)), hex("#a89cc0"), smooth(20, 90, h)) },
      grade: { exposure: 0.96, saturation: 1.1, contrast: 1.08, shadows: "#e4e8ff", lights: "#fffaf0", vignette: 0.2 }, bloom: 0.7, film: { secs: 10, camera: () => ({ at: eye, look }), wind: 0.3, blow: [0.9, 0.2] },
    },
    build(s) {
      const cols = ["#c08a72", "#cb9a80", "#b58070", "#d6a88c", "#aa766c"].map(hex), rock = bedded(cols, 9, 2.2), top = hex("#93a052"), Q = rng(6);
      const isle = column({ at: [I[0], -3, I[2]], h: 122, seed: 4, flat: 0.8, turn: 0.4, r: (v) => 40 * (1.06 - 0.34 * v + 0.12 * Math.sin(v * 7) + 0.25 * smooth(0.12, 0, v)), rock, top, bed: 9, N: 120, M: 120, rough: 1.25, wet: 4 }); s.add(isle, { tag: "island" }); s.add(column({ at: [I[0] + 47, -3, I[2] + 12], h: 62, seed: 8, flat: 0.8, r: (v) => 15 * (1.25 - 0.55 * v), rock, top, bed: 6 }), { tag: "island" }); s.add(column({ at: [I[0] - 52, -3, I[2] + 8], h: 26, seed: 9, r: (v) => 11 * (1.3 - 0.6 * v), rock, top, bed: 5 }), { tag: "island" });
      // a stair goes round it to a small house among trees on the top
      { const Y = new Yard(5), wood = hex("#7a5a44"), P = isle.positions, out = (a: number, h: number) => { let best = 1e9, q = 40; for (let i = 0; i < 121 * 121; i++) { const x = P[i * 3] - I[0], z = P[i * 3 + 2] - I[2], d = Math.abs(P[i * 3 + 1] - h) * 1.4 + 40 * Math.abs(Math.atan2(Math.sin(Math.atan2(z, x) - a), Math.cos(Math.atan2(z, x) - a))); if (d < best) (best = d), (q = Math.hypot(x, z)); } return q; }; let was: V3 | undefined;
        for (let i = 0; i <= 150; i++) { const t = i / 150, k = t * 3.0, leg = Math.min(2, Math.floor(k)), u = k - leg, a = leg % 2 ? lerp(0.62, 2.2, u) : lerp(2.2, 0.62, u), h = 0.6 + 117 * t, q = out(a, h) + 0.9, p: V3 = [I[0] + Math.cos(a) * q, h, I[2] + Math.sin(a) * q]; if (was) { Y.pole(was, p, 0.5, wood); Y.pole([was[0], was[1] + 1.6, was[2]], [p[0], p[1] + 1.6, p[2]], 0.14, wood); if (i % 3 === 0) { Y.pole([p[0], p[1] - 0.2, p[2]], [p[0], p[1] + 1.6, p[2]], 0.14, wood); Y.pole(p, [I[0] + Math.cos(a) * (q - 3), h - 3.4, I[2] + Math.sin(a) * (q - 3)], 0.2, wood); } } was = p; } s.add(Y.done(), { tag: "stair" });
        const W = hex("#f6ead6"), G = hex("#3c7a86"); s.add(lathe([[0, 6, W], [7, 5.6, W], [7.1, 7.4, G], [11, 3.4, G], [11.1, 2.9, W], [14, 2.8, W], [14.1, 4, G], [19, 0.1, G]], 20), { at: [I[0] - 4, 119.5, I[2] + 4], tag: "house" }); for (const [k, x, z, h, i] of [["stone-pine", 14, 6, 13, 1], ["stone-pine", -24, 2, 11, 2], ["cypress", 4, 12, 12, 3], ["cypress", -16, 13, 9, 4], ["olive", 24, 0, 8, 5]] as const) plant(s, k, i, I[0] + x, I[2] + z, h, { y: 119 }); }
      plant(s, "stone-pine", 7, I[0] + 47, I[2] + 13, 9, { y: 59 }); plant(s, "olive", 8, I[0] - 52, I[2] + 8, 7, { y: 23.4 });
      // as today: horses, birds that wade, people who walk on the sky
      herd(s, "horse-grey", [[-26, -34, 20], [-20, -39, 200], [-31, -42, 160]], { scale: 1.35, clip: "walk" }); herd(s, "horse-dun", [[-15, -33, 10], [-37, -36, 30]], { scale: 1.3, clip: "walk" }); s.model("painted-horse-black", 3, { detail: 2, clip: "walk", phase: 0.3 }, { x: -24, z: -30, turn: 15, scale: 1.3, tag: "horses" });
      for (let i = 0; i < 90; i++) { const x = 34 + 58 * (Q() + Q() - 1) + 26, z = -92 + 30 * (Q() + Q() - 1); s.model("painted-flamingo", i % 7, { detail: 1, clip: i % 3 ? "graze" : "raise", phase: Q() }, { x, z, y: -0.1, turn: 360 * Q(), scale: 1.7, tag: "flamingos" }); }
      folk(s, [[5.4, 14, 100, { go: true, staff: true, y: -0.05 }], [8.4, 12.6, 98, { go: true, y: -0.05 }], [11.2, 14.6, 96, { go: true, y: -0.05 }]], 1.3);
    },
    flows: () => [flock({ way: along([{ p: [70, 20, -100], w: 5 }, { p: [40, 30, -130], w: 7 }, { p: [0, 40, -150], w: 7 }, { p: [-50, 46, -160], w: 7 }]), n: 40, span: 90, head: 130, speed: 9, size: 1.7, back: "#f09aa0", belly: "#ffd0cc", floor: 6 })] };
}

// ---- Flower hills.
function flowers(): View {
  const SUN = { az: -104, el: 33 }, T: V3 = [44, 0, -176], bump = (x: number, z: number, cx: number, cz: number, r: number, h: number, p = 1.6) => h * Math.max(0, 1 - Math.hypot(x - cx, (z - cz) * 1.1) / r) ** p,
    y = (x: number, z: number) => { const r = Math.hypot(x, z), top = Math.hypot(x - T[0], z - T[2]); let h = 5 * (n01(x / 60, z / 60, 1) - 0.5) + 1; { const a = Math.atan2(z - T[2], x - T[0]), wide = 168 + 46 * Math.sin(a * 2 + 0.6) + 26 * Math.sin(a * 3 + 2), k = clamp(1 - (top - 24) / (wide - 24)); h += 88 * (0.55 * k + 0.45 * k ** 2.4) + 7 * (n01(x / 34, z / 34, 21) - 0.5) * smooth(24, 60, top); } for (const [a, b, c, d] of [[-150, -190, 150, 84], [-60, -350, 190, 120], [230, -260, 170, 98], [140, -470, 230, 140], [-330, -340, 230, 130], [400, -440, 260, 150], [-150, -620, 260, 150]]) h = Math.max(h, bump(x, z, a, b, c * 1.25, d, 1.15) + 3 * (n01(x / 30, z / 30, 2) - 0.5)); h += 13 * smooth(-10, 60, z) * smooth(70, 10, Math.abs(x + 6)); return h + 90 * smooth(900, 1700, r) * n01(x / 400, z / 400, 3); },
    eye: V3 = [-14, 0, 58], look: V3 = [4, 0, -100]; eye[1] = y(-14, 58) + 5.4; look[1] = eye[1] + 12;
  const LAV = hex("#a486dc"), RED = hex("#d8503c"), MUS = hex("#e8c848"), WHITE = hex("#f0ead8"), GRN = hex("#8fb050"), FRESH = hex("#6a9440"), PINK = hex("#e89ab8"), KIND = [LAV, RED, GRN, LAV, MUS, GRN, LAV, WHITE, PINK],
    way = (x: number, z: number) => { const dx = x - T[0], dz = z - T[2], r = Math.hypot(dx, dz), a = Math.atan2(dz, dx); return z < -30 && r > 24 && r < 150 ? Math.abs(((((150 - r) / 126) * 3.1 - (a - 1.4) / TAU) % 1) + 1.5) % 1 : 0.5; },
    field = (x: number, z: number): { c: V3; flower: boolean } => { if (z > 4 && Math.hypot(x, z) < 90) return n01(x / 11, z / 9, 9) > 0.3 ? { c: mix(LAV, hex("#8a6cc8"), n01(x / 3, z / 3, 10)), flower: true } : { c: GRN, flower: false }; const hx = x + 9 * (n01(x / 40, z / 40, 15) - 0.5) + 3 * (n01(x / 9, z / 9, 16) - 0.5), b = (y(x, z) * 0.62 + 0.05 * z + 9 * n01(x / 60, z / 60, 8)) / 11 + 60, i = Math.floor(b), f = b - i, c = (hx + 0.35 * z) / (34 + 26 * n01(i * 3.7, 2, 17)) + i * 0.37 + 90, j = Math.floor(c), g = c - j, pick = n01(i * 5.3 + 0.5, j * 7.1 + 0.5, 18), k = KIND[Math.floor(pick * 47) % 9], on = f > 0.1 && g > 0.06 && pick > 0.42; return on && k !== GRN ? { c: tone(mix(k, GRN, 0.12), 0.86 + 0.26 * n01(x / 3, z / 3, 12)), flower: true } : { c: mix(mix(GRN, FRESH, n01(x / 8, z / 8, 13)), hex("#c8c070"), 0.7 * smooth(0.5, 0.75, n01(i * 2.1 + 0.3, j * 3.3 + 0.3, 19))), flower: false }; };
  return { name: "Flower hills: the village on top",
    stage: {
      camera: { at: eye, look, fov: 50 }, sun: { ...SUN, color: "#fff0cc", power: 6, reach: 230, centre: [10, 30, -130] },
      sky: { top: "#5aa0dc", low: "#dff0f4", glow: "#fff8e0", glowPower: 0.2, clouds: 0.52, cloudColor: "#ffffff", cloudShade: "#bccde0" }, ambient: { sky: "#b0ccf0", ground: "#9ab070", power: 1.4 },
      air: { color: "#d2e2ec", glow: "#fff6dc", density: 0.0006, base: 0, fall: 140, start: 110, sky: 0.04 },
      ground: { y, far: 2400, sheen: 0.5, grain: 0.5, fine: [70, 480, 1.6], colour: (x, z, h) => { const w = way(x, z), r = Math.hypot(x - T[0], z - T[2]); if (r < 27) return mix(hex("#d8c49a"), GRN, 0.5 * n01(x / 4, z / 4, 14)); if (w < 0.035 || w > 0.965) return hex("#dcc89c"); return mix(field(x, z).c, hex("#8aa8c0"), smooth(150, 260, h) * 0.5); } },
      grade: { exposure: 0.95, saturation: 1.12, contrast: 1.08, shadows: "#e2eaff", lights: "#fffaec", vignette: 0.2 }, bloom: 0.75, film: { secs: 10, camera: () => ({ at: eye, look }), wind: 0.7, blow: [0.95, 0.2] },
    },
    build(s) {
      const R = rng(8), WL = [["#f6ecd8", "#e8dcc0"], ["#ecc890", "#dcb47c"], ["#e2a084", "#d08c70"]]; let n = 0;
      // the village: ring upon ring of houses, close together, up to the tower
      for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 17 - 5 * ring; i++, n++) { const a = (i / (17 - 5 * ring)) * TAU + 0.4 * ring + 0.1 * R(), r = 25 - 8.5 * ring, x = T[0] + Math.cos(a) * r, z = T[2] + Math.sin(a) * r, Y = new Yard(200 + n); Y.cabin({ at: [0, 0, 0], turn: 0, w: 6 + 2.4 * R(), d: 6, h: 5 + 3.4 * R() + 2.4 * ring, rise: 3.2, gable: n % 3 === 0, wall: WL[n % 3], roof: n % 4 ? ["#bc5434", "#a8482c"] : ["#8a4a3a", "#7a4032"], trim: "#6a4a34", detail: 1, over: 0.45, windows: n % 3 === 0 ? [{ side: "front", u: 0, v: 0.62, s: 1 }] : [{ side: "front", u: 0.35, v: 0.62, s: 1 }], chimney: n % 5 === 0 ? [0.5, 0] : undefined }); s.add(Y.done(), { at: [x, y(x, z) - 1.4, z], turn: 90 - (a * 180) / Math.PI, tag: "houses" }); }
      { const W = hex("#f2e6cc"), G = hex("#4a7f8c"); s.add(lathe([[0, 3.8, W], [23, 3.2, W], [23.2, 4, W], [26, 4, W], [26.1, 4.3, G], [36, 0.1, G]], 18), { at: [T[0], y(T[0], T[2]) - 1, T[2]], tag: "tower" }); }
      s.add(mill(16), { at: [-150, y(-150, -190) - 0.4, -190], turn: 30, tag: "mill" }); s.add(mill(15), { at: [-122, y(-122, -214) - 0.4, -214], turn: 46, tag: "mill" }); s.add(mill(16), { at: [230, y(230, -262) - 0.4, -262], turn: 10, tag: "mill" });
      // trees: few, by the houses and in the hollows
      for (const [k, x, z, h, i] of [["cypress", T[0] - 31, T[2] + 9, 14, 1], ["cypress", T[0] - 28, T[2] + 16, 11, 2], ["stone-pine", T[0] + 32, T[2] + 8, 13, 3], ["oak", -52, -62, 12, 4], ["poplar", -84, -100, 17, 5], ["poplar", -78, -106, 14, 6], ["oak", 118, -92, 13, 7], ["olive", 74, -70, 8, 8], ["beech", 150, -150, 14, 9]] as const) plant(s, k, i, x, z, h);
      herd(s, "horse-black", [[-34, 6, 20], [-29, 2, 200], [-40, 0, 170], [-24, -4, 30]], { scale: 1.3 }); herd(s, "sheep", [...Array(16)].map((_, i) => [70 + 22 * (R() - 0.5), -104 + 18 * (R() - 0.5), i * 50]), { scale: 1.3 });
      folk(s, [[-3.4, 34, 74, { go: true, staff: true }], [-1, 30.6, 74, { go: true }], [1.4, 27.4, 74, { go: true }], [3.8, 24, 74, { go: true }]], 1.25);
    },
    flows: (s): Live[] => { const Tt = fan(eye, look, s.ground, (x, z) => { const w = way(x, z); if (w < 0.05 || w > 0.95) return null; const q = field(x, z); return { c: q.c, h: q.flower ? 0.62 : 0.45 }; }); return [grasses(Tt(2, 11000, 4, 62), { blades: 9, seg: 3, wide: 0.45, seed: 2, thick: 0.024, shadow: false }), grasses(Tt(3, 18000, 58, 260), { blades: 6, seg: 2, wide: 1.4, seed: 3, thick: 0.04, shadow: false }), flock({ way: along([{ p: [80, 90, -90], w: 5 }, { p: [40, 104, -130], w: 6 }, { p: [0, 112, -150], w: 6 }, { p: [-50, 104, -130], w: 6 }]), n: 22, span: 70, head: 100, speed: 8, size: 1, back: "#3a4050", belly: "#f0ece0", floor: 30 })]; } };
}
const VIEWS: Record<string, () => View> = { dunes, plains, mirror, flowers };
export default (view: string): Stage => { const v = (VIEWS[view] ?? dunes)(); return { name: v.name, ...v.stage, build: v.build, flows: v.flows }; };
void clamp;
