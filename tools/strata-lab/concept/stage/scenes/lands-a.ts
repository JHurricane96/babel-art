// New lands, first rough pictures (recipes/new-lands.md).
//   --view=sea      1. white cliffs over a bright sea, needles of chalk, clouds of birds, a striped lighthouse, a stair down to a cove
//   --view=canyon   2. a great canyon from a tongue of its rim: bands of cream, ochre, lilac and sage, a thread of river far below, houses under an overhang
import type { Cast, Stage, V3 } from "../stage";
import { grasses, type Live, type Tuft } from "../flow";
import { along, flock } from "../flock";
import { ropeBridge } from "../places";
import { Yard, block } from "../harbour";
import { MODELS } from "../../models/index";
import { Mesh, clamp, hex, lerp, mix, rng, smooth, tone } from "../../models/mesh";
import { bedded, column, folk, herd, lathe, n01, plant, ridged, TAU, type View } from "../lands";

const lin3 = (c: V3): V3 => c.map((v) => v ** 2.2) as V3, bump = (v: number, c: number, w: number) => Math.exp(-(((v - c) / w) ** 2));

// ---- 1. Sea cliffs.
function seaCliffs(): View {
  // the edge of the land: where we stand, a bay, and headland after headland, each farther out
  const E = (z: number) => lerp(-5, 44, smooth(-6, -62, z)) - 60 * bump(z, -168, 34) - 150 * bump(z, -410, 66) - 440 * bump(z, -860, 150) - 1050 * bump(z, -1750, 300) + 11 * (n01(z / 31, 1, 1) - 0.5) + 4 * (n01(z / 9, 2, 2) - 0.5) + 1.4 * (n01(z / 3, 3, 3) - 0.5),
    top = (x: number, z: number) => 58 + 13 * Math.sin(z / 62 + 1.1) * smooth(-20, -90, z) + 16 * n01(x / 120, z / 120, 4) + 0.05 * Math.max(0, x - E(z)) + 0.5 * (n01(x / 7, z / 7, 5) - 0.5),
    off = (x: number, z: number) => (x - E(z)) / Math.hypot(1, (E(z + 1.5) - E(z - 1.5)) / 3),
    y = (x: number, z: number) => { const d = off(x, z) + 1.5 * (n01(x / 6, z / 6, 6) - 0.5), T = top(x, z); return d < -14 ? -9 : lerp(-9, T, 0.06 * smooth(-14, -3, d) + 0.84 * smooth(-2.6, 2.2, d) + 0.1 * smooth(2.2, 13, d)); },
    CHALK = ["#f6f2e8", "#ece7da", "#fbf8f0", "#ddd8cb", "#f1ede2"], TURF = hex("#7f9c42"), DRY = hex("#b3ad5c"), eye: V3 = [-2.4, 0, 12], look: V3 = [-14, 0, -100];
  eye[1] = y(3, 9) + 6.4; look[1] = eye[1] - 26;
  const faceZ = (x: number, h: number) => { let z = -70; while (z > -230 && y(x, z) < h) z -= 0.4; return z; };
  return { name: "Sea cliffs",
    stage: {
      camera: { at: eye, look, fov: 56 }, sun: { az: -128, el: 40, color: "#ffeccb", power: 5.4, reach: 190, centre: [-10, 40, -90] },
      sky: { top: "#1f6cc4", low: "#a9d3ea", glow: "#fff6e2", glowPower: 0.15, clouds: 0.46, cloudColor: "#ffffff", cloudShade: "#a9c2de" }, ambient: { sky: "#8db9ee", ground: "#8fbcae", power: 1.35 },
      air: { color: "#cfe4ee", glow: "#fff4dc", density: 0.00016, base: 0, fall: 160, start: 200, sky: 0.02 },
      water: { level: 0, shallow: "#8fe6cf", deep: "#1184a0", ripple: 0.55, size: 5200, grade: 2.6, foam: 1.0, caps: 0.35 },
      ground: { y, far: 5200, sheen: 0.5, grain: 0.5, fine: [60, 760, 1.5], wide: 0.15, beds: { colours: CHALK, thick: 4.2, reach: 2600, from: 0.3 },
        colour: (x, z, h, sl) => { const t = tone(mix(mix(TURF, DRY, smooth(0.45, 0.8, n01(x / 13, z / 13, 7))), hex("#5f8238"), 0.6 * smooth(0.55, 0.8, n01(x / 34, z / 34, 8))), 0.88 + 0.25 * n01(x / 2.5, z / 2.5, 9)), way = smooth(1.0, 0.35, Math.abs(x - E(z) - 7.5 - 1.5 * Math.sin(z / 9))); return h < 3 ? hex("#e6dfc6") : mix(mix(t, hex("#cfc3a0"), 0.75 * way * smooth(-70, -20, z)), hex("#efeade"), smooth(0.7, 1.2, sl)); } },
      grade: { exposure: 0.92, saturation: 1.18, contrast: 1.14, shadows: "#d6e6ff", lights: "#fffaf0", vignette: 0.2 }, bloom: 0.8, film: { secs: 10, camera: () => ({ at: eye, look }), wind: 0.8, blow: [0.9, -0.35] },
    },
    build(s) {
      const R = rng(3), chalk = bedded(CHALK.map(hex), 3.4), green = hex("#86a04a");
      // the needles the sea has left
      for (const [x, z, r, h, seed, flat] of [[-56, -96, 7.5, 44, 1, 0.8], [-70, -122, 10.5, 62, 2, 0.75], [-88, -150, 6, 36, 3, 0.9], [-150, -290, 13, 70, 4, 0.8], [-196, -330, 9, 44, 5, 0.9], [-330, -640, 20, 78, 6, 0.8]] as const) s.add(column({ at: [x, -6, z], h: h + 6, seed, flat, turn: seed, r: (v) => r * (1.12 - 0.62 * v ** 1.3 + 0.28 * smooth(0.12, 0, v)), rock: chalk, top: h > 40 ? green : undefined, bed: 3.4, rough: 0.9, wet: 9 }), { tag: "needles" });
      for (let i = 0; i < 26; i++) { const z = -40 - 170 * R(), x = E(z) - 5 - 16 * R(), k = 0.8 + 2.6 * R() ** 2; s.add(column({ at: [x, -1.6, z], h: 1.8 + k, seed: 20 + i, r: (v) => k * (1.2 - 0.6 * v), rock: chalk, N: 18, M: 10, rough: 1.4, bed: 1.2, wet: 2.4 }), { tag: "rocks" }); }
      // the lighthouse on the first headland
      { const x = E(-168) + 15, z = -166, b = y(x, z) - 0.6, W = hex("#fbf7ee"), D = hex("#c8372a"), G = hex("#3a4048"), rings: [number, number, V3][] = []; for (let k = 0; k < 6; k++) for (const e of [0, 1]) rings.push([(k + e) * 4.1, 3.5 - 0.23 * (k + e), k % 2 ? D : W]); s.add(lathe([...rings, [24.6, 2.9, G], [25.2, 2.9, G], [25.2, 1.5, G], [28.4, 1.5, hex("#ffe9a8")], [28.5, 1.9, D], [30.6, 0.12, D], [31.8, 0.05, G]], 24), { at: [x, b, z], tag: "lighthouse" });
        const Y = new Yard(5); Y.cabin({ at: [0, 0, 0], turn: 0, w: 9, d: 6, h: 3.2, rise: 2.6, wall: ["#f7f2e6", "#efe9da"], roof: ["#59626c", "#4c555f"], trim: "#c8372a", door: "#c8372a", detail: 1, over: 0.3, windows: [{ side: "front", u: 0.6, v: 0.5, s: 1 }], chimney: [0.6, 0] }); s.add(Y.done(), { at: [x + 11, y(x + 11, z - 3) - 0.3, z - 3], turn: -120, tag: "lighthouse" }); }
      // the stair in the face of the headland, down to a cove with boats
      { const Y = new Yard(6), wood = hex("#7a5a3c"), turns: V3[] = []; const X = [6, -9, 8, -7, 10, -4]; for (let i = 0; i <= X.length - 1; i++) { const h = lerp(47, 3.2, i / (X.length - 1)); turns.push([X[i], h, faceZ(X[i], h) + 1.5]); }
        for (let i = 0; i < turns.length - 1; i++) { const a = turns[i], b = turns[i + 1], n = 26, pt = (u: number): V3 => { const h = lerp(a[1], b[1], u), x = lerp(a[0], b[0], u); return [x, h, faceZ(x, h) + 1.3]; }; for (let j = 0; j < n; j++) { const p = pt(j / n), q = pt((j + 1) / n); Y.pole(p, q, 0.26, wood); Y.pole([p[0], p[1] + 1.3, p[2] + 0.4], [q[0], q[1] + 1.3, q[2] + 0.4], 0.09, wood); if (j % 4 === 0) { Y.pole([p[0], p[1] - 0.2, p[2] + 0.4], [p[0], p[1] + 1.3, p[2] + 0.4], 0.09, wood); Y.pole(p, [p[0], p[1] - 2.4, p[2] - 2.2], 0.12, wood); } } } s.add(Y.done(), { tag: "stair" });
        for (const [x, dz, t, c] of [[-2, 9, 20, "#2f6c9c"], [4, 12, -15, "#c8372a"], [-8, 13, 60, "#e0b040"]] as const) s.model("painted-sailboat", 3, { detail: 1, tint: c, crew: 0 }, { x, z: faceZ(x, 3) + dz, y: 0.3, turn: t, scale: 1.3, tag: "boats" }); { const B = new Yard(9); B.boat({ at: [-43, 0.2, -104], turn: 235, L: 13, hull: "#f0ead8", stripe: "#2f6c9c", sail: "#c8372a", detail: 1, roll: 6 }); B.boat({ at: [-128, 0.2, -210], turn: 220, L: 14, hull: "#2f5a78", sail: "#e9b23c", detail: 1, roll: -5 }); B.boat({ at: [-70, 0.2, -330], turn: 20, L: 15, hull: "#8a3a2c", sail: "#f6efe0", detail: 1 }); s.add(B.done(), { tag: "boats" }); } }
      // sheep on the edge, gorse, and the four who go along it
      herd(s, "sheep", [[9, -7, 40], [12.4, -10, 200], [15, -5.6, 100], [19, -13, 10], [23, -9, 160], [8.2, -14, 260], [28, -20, 60]].map(([x, z, t]) => [x, z, t]) as [number, number, number][], { scale: 1.35 });
      for (let i = 0; i < 16; i++) { const z = -4 - 46 * R(), x = E(z) + 16 + 26 * R(); plant(s, "gorse", i, x, z, 1.1 + 0.9 * R()); }
      folk(s, [[4.4, -1.5, 100, { go: true, staff: true }], [5.6, -5.4, 95, { go: true }], [6.0, -9.6, 88, { go: true }], [1.6, 1.4, 160, { look: -0.15 }]], 1.15);
    },
    flows(s) {
      const R = rng(8), t: Tuft[] = [], f: Tuft[] = [];
      for (let i = 0; i < 90000 && t.length < 15000; i++) { const z = 8 - 62 * R() ** 1.5, x = E(z) + 0.6 + (30 + 30 * R()) * R(); if (y(x, z) < 45 || Math.hypot(x - eye[0], z - eye[2]) < 2.6 || Math.abs(x - E(z) - 7.5 - 1.5 * Math.sin(z / 9)) < 0.8) continue; const pink = n01(x / 3.2, z / 3.2, 12) > 0.6 && R() < 0.5; (pink ? f : t).push({ p: [x, s.ground(x, z), z], slope: [0, 0], h: pink ? 0.2 + 0.12 * R() : 0.18 + 0.26 * n01(x / 4, z / 4, 13), c: lin3(pink ? tone(mix(hex("#e07fa8"), hex("#f6c4d6"), R()), 1.05) : tone(mix(TURF, DRY, R()), 0.95 + 0.4 * R())), plume: 0 }); }
      const birds = (p: [number, number, number, number][], n: number, span: number, head: number, size: number) => flock({ way: along(p.map(([x, h, z, w]) => ({ p: [x, h, z] as V3, w }))), n, span, head, speed: 9, size, back: "#ffffff", belly: "#dfe9f0", floor: 4 });
      return [grasses(t, { blades: 9, seg: 3, wide: 0.24, seed: 1, thick: 0.016, shadow: false }), grasses(f, { blades: 7, seg: 2, wide: 0.1, seed: 2, thick: 0.022, shadow: false }),
        birds([[-20, 30, -30, 8], [-48, 40, -78, 12], [-82, 52, -112, 14], [-60, 66, -150, 12], [-24, 58, -120, 12], [-40, 44, -70, 10], [-90, 30, -90, 12]], 240, 250, 262, 1.15), birds([[-100, 40, -240, 14], [-150, 60, -300, 22], [-200, 70, -340, 24], [-150, 88, -380, 20], [-90, 70, -320, 18]], 300, 280, 300, 1.5), birds([[-14, 71, -8, 2], [-24, 70, -22, 3], [-44, 73, -40, 3], [-70, 78, -50, 3]], 7, 40, 58, 1.7)];
    } };
}

// ---- 2. The great canyon.
function canyon(): View {
  const river = (z: number) => -70 + 150 * Math.sin(z / 330 + 0.5) + 60 * Math.sin(z / 141 + 2) , DEEP = -400,
    /** How far a place is from the river, as the water sees it: side canyons bring it nearer, tongues of the rim keep it off. */
    away = (x: number, z: number) => { const d = Math.abs(x - river(z)), side = ridged(x, z, 1 / 420, 11, 5); return d * (0.8 + 0.25 * n01(x / 500, z / 500, 3)) + 190 * (0.62 - side) * smooth(20, 170, d) + 26 * (n01(x / 46, z / 46, 4) - 0.5) + 9 * (n01(x / 15, z / 15, 5) - 0.5); },
    STEP: [number, number][] = [[0, -406], [30, -402], [46, -358], [74, -346], [96, -318], [120, -300], [131, -236], [176, -212], [184, -176], [226, -150], [236, -96], [262, -84], [270, -52], [300, -38], [309, 0], [420, 6], [900, 18]],
    prof = (d: number) => { let i = 0; while (i < STEP.length - 2 && STEP[i + 1][0] < d) i++; return lerp(STEP[i][1], STEP[i + 1][1], clamp((d - STEP[i][0]) / (STEP[i + 1][0] - STEP[i][0]))); },
    // the tongue we stand on
    ours = (x: number, z: number) => smooth(1.25, 0.8, Math.hypot((x - 40) / 30, (z - 30) / 50) + 0.25 * (n01(x / 9, z / 9, 6) - 0.5)),
    y = (x: number, z: number) => { const h = prof(away(x, z)) + 3 * (n01(x / 30, z / 30, 7) - 0.5) + 0.7 * (n01(x / 5, z / 5, 8) - 0.5), o = ours(x, z); return o > 0 ? Math.max(h, lerp(-150, 1.5 + 0.8 * (n01(x / 8, z / 8, 9) - 0.5), o ** 0.7)) : h; },
    BANDS: [number, string][] = [[-404, "#5a4a63"], [-330, "#6c5870"], [-318, "#c9a386"], [-300, "#d9b48c"], [-262, "#b07f86"], [-236, "#c08f96"], [-212, "#93ab98"], [-190, "#a9bca0"], [-176, "#d8a75e"], [-150, "#e3b96e"], [-120, "#b796b8"], [-96, "#cba9c4"], [-84, "#8fa79a"], [-52, "#f0dcb2"], [-38, "#dcb886"], [-6, "#f7e8c6"], [10, "#e9cf9c"]],
    band = (h: number): V3 => { let i = 0; while (i < BANDS.length - 2 && BANDS[i + 1][0] < h) i++; return mix(hex(BANDS[i][1]), hex(BANDS[i + 1][1]), smooth(0.35, 0.65, (h - BANDS[i][0]) / (BANDS[i + 1][0] - BANDS[i][0]))); },
    eye: V3 = [50, 31, 14], look: V3 = [-22, -34, -92],
    // where houses stand under the overhang, on the ledge of sage below the rim
    HOUSES = Array.from({ length: 64 }, (_, i): V3 | null => { const z = -52 - 1.9 * i; let x = -150; while (x > -300 && !(y(x, z) > -97 && y(x, z) < -78 && y(x - 13, z) > y(x, z) + 14)) x -= 1; return x > -299 ? [x, y(x, z), z] : null; }).filter((q): q is V3 => !!q), hollow = (x: number, z: number, h: number) => { let k = 0; for (const q of HOUSES) k = Math.max(k, smooth(17, 8, Math.hypot(x - q[0] + 9, z - q[2]))); return k * smooth(-92, -86, h) * smooth(-50, -58, h); };
  LAND.canyon = y;
  return { name: "Great canyon",
    stage: {
      camera: { at: eye, look, fov: 60 }, sun: { az: 82, el: 27, color: "#ffd79a", power: 7.4, reach: 420, centre: [0, -120, -260] },
      sky: { top: "#4f86c8", low: "#f3e2c8", glow: "#ffe2b0", glowPower: 0.6, clouds: 0.34, cloudColor: "#fff4e2", cloudShade: "#b7a8c4", heaps: 0.12, heapsAt: 5 }, ambient: { sky: "#8fa6e6", ground: "#b98f8a", power: 1.7 },
      air: { color: "#a9b3dc", glow: "#ffe0b4", density: 0.0011, base: -400, fall: 210, start: 90, sky: 0.08 },
      water: { level: DEEP, shallow: "#7fe0d0", deep: "#2fa7ad", ripple: 0.4, size: 2600, foam: 0.6, grade: 1.2 },
      ground: { y, far: 6500, sheen: 0, grain: 0.6, fine: [60, 1900, 2.6], wide: 0.1,
        paint: { colour: "{ float st = smoothstep(0.25, 0.6, 1.0 - N.y); float b = P.y / 3.1 + 1.2 * vn(P.xz * 0.02) + 0.3 * vn(P.xz * 0.2 + P.y); float l = h21(vec2(floor(b), 3.0)); c *= mix(1.0, (0.78 + 0.44 * l) * (1.0 - 0.3 * smoothstep(0.86, 1.0, fract(b))), st * (1.0 - smoothstep(500.0, 1500.0, D))); c *= 1.0 - 0.28 * st * smoothstep(0.55, 0.8, vn(vec2(P.x * 0.11 + P.z * 0.11, P.y * 0.012))); }" },
        colour: (x, z, h, sl) => { const c = tone(band(h + 9 * (n01(x / 90, z / 90, 21) - 0.5)), 1 - 0.72 * hollow(x, z, h)), flat = smooth(0.5, 0.2, sl), scrub = smooth(0.5, 0.75, n01(x / 7, z / 7, 22)) * flat; return tone(mix(mix(c, hex("#e6cd9e"), 0.35 * flat), hex("#7f8a5c"), (h > -30 ? 0.55 : 0.3) * scrub), 0.92 + 0.16 * n01(x / 3, z / 3, 23)); } },
      grade: { exposure: 1.0, saturation: 1.1, contrast: 1.1, shadows: "#d8dcff", lights: "#fff3da", vignette: 0.25 }, bloom: 0.8, film: { secs: 10, camera: () => ({ at: eye, look }), wind: 0.4, blow: [0.9, 0.3] },
    },
    build(s) {
      const R = rng(4), rock = (x: number, h: number, z: number) => tone(band(h + 9 * (n01(x / 90, z / 90, 21) - 0.5)), 0.8 + 0.4 * n01(Math.floor(h / 3.1 + n01(x / 20, z / 20, 24)), 1, 25)), top = hex("#d9c08c");
      // two pillars left standing, and the bridges that make a road of them to the other rim
      const P: { at: V3; h: number; r: number; seed: number }[] = [{ at: [-32, -345, -78], h: 344, r: 15, seed: 2 }, { at: [-138, -330, -112], h: 326, r: 17, seed: 5 }];
      for (const q of P) s.add(column({ at: q.at, h: q.h, seed: q.seed, r: (v) => q.r * (1 + 1.5 * (1 - v) ** 2.2 + 0.18 * smooth(0.93, 1, v)), rock, top, bed: 11, rough: 0.85, M: 150, N: 80 }), { tag: "pillars" });
      const B: [V3, V3, number][] = [[[32, 1.4, -11], [-22, 0.4, -69], 5], [[-46, 0.2, -84], [-122, -2.6, -108], 7], [[-154, -2.8, -116], [-262, 3, -112], 11]]; for (const [a, b, sag] of B) ropeBridge(s, a, b, sag, R, 0.02, 2.4);
      { const [a, b, sag] = B[0], on = (u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - sag * 4 * u * (1 - u), lerp(a[2], b[2], u)]; folk(s, [0.3, 0.42, 0.72].map((u, i) => { const p = on(u); return [p[0], p[2], 133, { y: p[1] + 0.05, go: true, coat: i, staff: i === 0 }]; }), 1.3); }
      { const Y = new Yard(12); Y.cabin({ at: [0, 0, 0], turn: 0, w: 6, d: 5, h: 3.4, rise: 1.6, wall: ["#e8cfa0", "#dcbf8c"], roof: ["#3f7f86", "#356c74"], trim: "#7a4a34", door: "#a8432e", detail: 1, over: 0.7, windows: [{ side: "front", u: 0.6, v: 0.5, s: 0.9 }] }); s.add(Y.done(), { at: [-36, -0.4, -82], turn: 40, tag: "houses" }); }
      // the town under the overhang: flat roofs, towers, ladders
      { const Y = new Yard(13), C = ["#e6c48e", "#dcb47c", "#efd3a2", "#d2a670"].map(hex); HOUSES.forEach((q, i) => { if (i % 5 === 4) return; const w = 5 + 4 * R(), h = (i % 7 === 2 ? 20 : 7) + 6 * R(), d = 7, x = q[0] - 3 - 4 * R(), c = C[i % 4], f = (a: number, b: number, e: number): V3 => [x + a, q[1] - 2 + b, q[2] + e]; block(Y.wood, f(0, h / 2, 0), [d / 2, h / 2, w / 2], c); block(Y.wood, f(0, h + 0.25, 0), [d / 2 + 0.3, 0.3, w / 2 + 0.3], tone(c, 0.8)); for (let k = 0; k < h / 3.4; k++) for (const e of [-0.25, 0.25]) if (R() < 0.75) block(Y.wood, f(d / 2 + 0.03, 3.4 + 3.2 * k, e * w), [0.06, 0.75, 0.42], hex("#3a2c30")); if (i % 3 === 0) Y.ladder(f(d / 2 + 1.6, 1.5, 0), f(d / 2 + 0.2, h, 0), [0, 0, 0.45]); }); s.add(Y.done(), { tag: "cliff town" }); }
      folk(s, [[33.4, -8.0, 135, { staff: true, look: -0.2 }], [37.4, -6.6, 120, { look: -0.1 }]].map((w) => w as [number, number, number, object]), 1.25);
      for (let i = 0; i < 26; i++) { const x = 12 + 50 * R(), z = -8 + 60 * R(); if (ours(x, z) < 0.9 || Math.hypot(x - eye[0], z - eye[2]) < 7 || (Math.abs(x - 25) < 5 && z < 20)) continue; plant(s, ["juniper-shrub", "sage", "rabbitbrush"][i % 3], i, x, z, 0.7 + 0.8 * R()); }
      plant(s, "juniper", 3, 56, -11, 5.4); plant(s, "stone-pine", 2, 22, -2, 6.4); plant(s, "juniper", 5, -26, -72, 4, { y: 0.2 });
    },
    flows() { return [flock({ way: along([{ p: [60, -40, -60], w: 5 }, { p: [10, -46, -90], w: 6 }, { p: [-40, -34, -140], w: 7 }, { p: [-20, -20, -190], w: 7 }, { p: [40, -14, -200], w: 7 }]), n: 5, span: 130, head: 150, speed: 7, size: 5.5, back: "#2c2430", belly: "#8a7468", floor: -300 })]; } };
}

/** For working things out in numbers. */
export const LAND: Record<string, (x: number, z: number) => number> = {};
const VIEWS: Record<string, () => View> = { sea: seaCliffs, canyon };
LAND.canyon ??= (x, z) => VIEWS.canyon().stage.ground.y(x, z);
const scene = (view: string): Stage => { const v = (VIEWS[view] ?? seaCliffs)(); return { name: v.name, ...v.stage, build: v.build, flows: v.flows }; };
void Mesh, void MODELS, void TAU, void ropeBridge;
export type { Live };
export default scene;
