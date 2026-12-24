// New lands, first rough pictures (recipes/new-lands.md).
//   --view=fjord   3. black water between two walls, one meadow in the one beam of sun, a red sail, long thin falls
//   --view=falls   4. a land that steps down, and water falls over every step; planks go round behind it
//   --view=paths   5. a walk of planks on a bare wall over a sea of cloud, and houses pinned to the rock
import type { Cast, Stage, V3 } from "../stage";
import { grasses, type Live, type Tuft } from "../flow";
import { along, flock } from "../flock";
import { billow, plunge } from "../streams";
import { cloudSea } from "../cloudsea";
import { Yard } from "../harbour";
import { Mesh, clamp, hex, lerp, mix, norm, rng, smooth, tone } from "../../models/mesh";
import { bedded, column, cross, folk, n01, plant, rad, ridged, sub, TAU, walkway, type View } from "../lands";

const lin3 = (c: V3): V3 => c.map((v) => v ** 2.2) as V3, bump = (v: number, c: number, w: number) => Math.exp(-(((v - c) / w) ** 2));
const sunDir = (az: number, el: number): V3 => [Math.sin(az * rad) * Math.cos(el * rad), Math.sin(el * rad), -Math.cos(az * rad) * Math.cos(el * rad)];

// ---- 3. Fjords.
function fjord(): View {
  const mid = (z: number) => 34 * Math.sin(z / 270 + 0.35) - 10, half = (z: number, left: boolean) => 60 + 14 * Math.sin(z / 120 + (left ? 0 : 2)) - (left ? 40 * bump(z, -136, 44) : 0) + 9 * (n01(z / 24, left ? 1 : 2, 1) - 0.5),
    shelf = (x: number, z: number) => (x < mid(z) ? bump(z, -136, 54) : 0),
    wall = (x: number, z: number) => { const l = x < mid(z), d = Math.abs(x - mid(z)) - half(z, l), rg = ridged(x, z, 1 / 560, 21, 6); if (d < 0) return Math.max(-30, 3 * d); const k = shelf(x, z), e = Math.max(0, d - 62 * smooth(0.25, 0.7, k)); return Math.min(1.2 + 0.05 * d + 200 * smooth(0, 1, e / 60) + 9e9 * e, 1.5 * smooth(0, 3, d) + 640 * (1 - Math.exp(-e / 125)) * (0.5 + 0.85 * rg) + 0.35 * e * (0.7 + 0.6 * n01(x / 18, z / 18, 3)) + 3 * (n01(x / 9, z / 9, 4) - 0.5) * smooth(0, 14, e)); },
    quay = (x: number, z: number) => 1.5 * smooth(1.0, 0.93, Math.hypot((x - 11) / 8.5, (z + 8) / 6.5) + 0.16 * (n01(x / 3, z / 3, 5) - 0.5) + (z > -2 && x < 6 ? 1 : 0)),
    y = (x: number, z: number) => Math.max(wall(x, z), quay(x, z) > 0.02 ? quay(x, z) - 0.2 : -30), eye: V3 = [6.5, 4.6, 6], look: V3 = [-9, 14.0, -60];
  const wallX = (z: number, h: number, sd: number) => { let x = mid(z); while (Math.abs(x) < 900 && wall(x, z) < h) x += sd * 0.6; return x; };
  return { name: "Fjords",
    stage: {
      camera: { at: eye, look, fov: 62 }, sun: { az: 118, el: 47, color: "#fff0c8", power: 9, reach: 260, centre: [-20, 20, -150], gates: { at: [[mid(-136) - 50, -134, 66, 56, 10, 30], [4, -64, 13, 13, 0, 9]], rest: 0.13 } },
      sky: { top: "#7f909c", low: "#dfe6e4", glow: "#fff6de", glowPower: 0.35, clouds: 0.85, cloudColor: "#eef1ee", cloudShade: "#8c9aa4" }, ambient: { sky: "#a9c0ce", ground: "#546a6c", power: 1.75 },
      air: { color: "#b7c8cd", glow: "#fff2cf", density: 0.0011, base: 0, fall: 260, start: 40, sky: 0.12, shafts: 0.0011, spread: 0.3 },
      water: { level: 0, shallow: "#2c5a56", deep: "#08202a", ripple: 0.42, size: 1700, grade: 2.2, foam: 0.05, breeze: 0.5 },
      ground: { y, far: 3600, sheen: 0.2, grain: 0.6, fine: [40, 900, 1.7], wide: 0.1, beds: { colours: ["#3a444b", "#4a545a", "#2f383f", "#5a6266"], thick: 9, reach: 900, wild: true, from: 0.45 },
        colour: (x, z, h, sl) => { const r = mix(hex("#46525a"), hex("#2e383e"), n01(x / 20, z / 20 + h / 30, 6)), g = mix(hex("#3d5b38"), hex("#58703c"), n01(x / 14, z / 14, 7)), k = shelf(x, z), m = mix(hex("#7fae3c"), hex("#a8c24a"), n01(x / 8, z / 8, 8)); let c = mix(r, g, smooth(1.5, 0.7, sl) * smooth(330, 180, h)); c = mix(c, m, smooth(0.25, 0.6, k) * smooth(0.6, 0.25, sl) * smooth(60, 30, h)); c = mix(c, hex("#f2f6f8"), smooth(290, 420, h + 60 * n01(x / 40, z / 40, 9)) * smooth(2.2, 1.1, sl)); return h < 2 && k < 0.2 ? mix(hex("#2b3336"), mix(hex("#56604a"), hex("#6a7a52"), n01(x, z, 12)), smooth(1.0, 1.5, quay(x, z)) * smooth(1.05, 0.72, Math.hypot((x - 11) / 8.5, (z + 8) / 6.5))) : c; } },
      grade: { exposure: 1.06, saturation: 1.12, contrast: 1.14, shadows: "#d6e4ee", lights: "#fff6e2", vignette: 0.3 }, bloom: 0.8, film: { secs: 10, camera: () => ({ at: eye, look }), wind: 0.35, blow: [0.8, 0.4] },
    },
    build(s) {
      const R = rng(7);
      // falls: from the snow to the water in one thread, broken once or twice
      for (const [z, sd, top, w, sdv] of [[-118, 1, 300, 5, 1], [-226, -1, 330, 8, 2], [-330, 1, 340, 7, 3], [-74, -1, 230, 2.6, 4], [-520, -1, 360, 12, 5]] as const) { const m = new Mesh("solid", true), n = 90, ids: number[][] = []; for (let j = 0; j <= n; j++) { const h = top * (1 - j / n), zz = z + 5 * Math.sin(j / 13 + sdv) + 2 * Math.sin(j / 5), ww = w * (0.3 + 0.9 * (j / n) ** 1.5 + 0.3 * Math.sin(j / 7 + sdv) ** 2 + 0.25 * R()); ids.push([-1, -0.35, 0.35, 1].map((u) => { const x = wallX(zz + u * ww * 0.5, Math.max(0.2, h), sd) - sd * 3.4; return m.v([x, h, zz + u * ww * 0.5], tone(mix(hex("#f7fbfd"), hex("#bcd0d8"), 0.7 * n01(j / 3, u * 2 + sdv, 10)), 1), [-sd * 0.8, 0.5, 0.3]); })); } for (let j = 0; j < n; j++) for (let i = 0; i < 3; i++) m.quad(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]); s.add(m.done(), { tag: "falls", shadow: false }); }
      // the hamlet in the light: roofs of turf, walls of red, ochre and white, boats before it
      const spot: [number, number, number, string[]][] = [[-46, -116, 70, ["#a8432e", "#963a28"]], [-55, -127, 95, ["#d9a63c", "#c8942e"]], [-42, -138, 80, ["#f0e8d6", "#e2d8c2"]], [-57, -148, 110, ["#a8432e", "#963a28"]], [-70, -134, 85, ["#8c6a4a", "#7a5a3c"]], [-49, -162, 60, ["#d9a63c", "#c8942e"]], [-74, -154, 100, ["#a8432e", "#8f3626"]]];
      spot.forEach(([x, z, t, wl], i) => { const Y = new Yard(30 + i); Y.cabin({ at: [0, 0, 0], turn: 0, w: 7 + 2 * R(), d: 5.4, h: 3.2, rise: 3, gable: i % 2 === 0, wall: wl, roof: ["#7f9a3e", "#6c8a34", "#93a848"], trim: "#f2ece0", door: "#3a4a58", detail: 1, over: 0.5, chimney: [0.4, 0], windows: [{ side: "front", u: 0.55, v: 0.5, s: 1 }, { side: "left", u: 0, v: 0.5, s: 1 }] }); s.add(Y.done(), { at: [x, y(x, z) - 0.3, z], turn: t, scale: 1.35, tag: "hamlet" }); });
      { const Y = new Yard(44); Y.boat({ at: [3, 0.15, -62], turn: 58, L: 13, hull: "#5a3a28", stripe: "#d9a63c", sail: "#c8301f", sail2: "#f0e4cc", set: 1, detail: 2 }); Y.boat({ at: [-24, 0.1, -112], turn: 20, L: 8, hull: "#2f5a78", detail: 1 }); Y.boat({ at: [-22, 0.1, -128], turn: 5, L: 7, hull: "#a8432e", detail: 1 }); Y.boat({ at: [2.4, 0.1, -10.5], turn: 100, L: 5.4, hull: "#7a4a30", stripe: "#e8dfc8", detail: 2 }); s.add(Y.done(), { tag: "boats" }); }
      s.model("jetty", 2, { long: 9, wide: 1.9, high: 2.2 }, { x: -36, z: -122, y: -1, turn: 0, scale: 1.4, tag: "hamlet" });
      for (let i = 0; i < 12; i++) { const z = -92 - 90 * R(), x = mid(z) - half(z, true) - 8 - 40 * R(); if (spot.some((q) => Math.hypot(q[0] - x, q[1] - z) < 8)) continue; plant(s, "birch", i, x, z, 7 + 5 * R()); }
      // boulders at the water's edge
      for (const [x, z, r, h, sd] of [[1.5, -4.6, 1.7, 2.0, 1], [-0.6, -3.4, 1.2, 1.5, 2], [3.3, -3.6, 1.3, 1.9, 3]]) s.add(column({ at: [x, -0.9, z], h, seed: sd, r: (v) => r * (1.15 - 0.5 * v * v), rock: bedded(["#4a5358", "#3a4349", "#5a6468"].map(hex), 0.7), top: hex("#5c6a4a"), bed: 0.6, rough: 1.2, N: 40, M: 24 }), { tag: "rocks" });
      // three black fins that go up the water
      for (const [x, z, k] of [[-7, -15, 1], [-3.4, -18, 0.8], [-12, -20, 1.2]]) { const m = new Mesh("solid"), D = hex("#10161a"), W = hex("#dfe8ea"), P: V3[] = [[-0.55, -0.1, 0], [0.6, -0.1, 0], [0.12, 0.9, 0], [-0.2, 1.7, 0], [-0.42, 1.75, 0], [-0.5, 0.8, 0]]; for (const e of [-1, 1]) { const I = P.map((p) => m.v([p[0], p[1], 0.07 * e * (1 - p[1] / 2)], D, [0, 0.2, e])); for (let i = 1; i < I.length - 1; i++) m.tri(I[0], I[i], I[i + 1]); } const ids = Array.from({ length: 9 }, (_, j) => Array.from({ length: 7 }, (_, i) => { const u = j / 8 * 2 - 1, a = (i / 6) * Math.PI, r = 0.62 * (1 - u * u) ** 0.6; return m.v([u * 2.4, -0.25 + Math.sin(a) * r * 0.75, Math.cos(a) * r], i < 2 || i > 4 ? mix(D, W, 0.25) : D, [0, Math.sin(a), Math.cos(a)]); })); for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) m.quad(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]); s.add(m.done(), { at: [x, 0, z], turn: 100, scale: 1.25 * k, tag: "whales" }); }
      folk(s, [[8.2, -7.6, 118, { staff: true, y: 1.25 }], [10.2, -9.4, 100, { y: 1.25 }], [12.6, -8.6, 140, { y: 1.25, look: 0.25 }], [4.9, -6.6, 20, { y: 1.1 }]], 1.1);
    },
    flows() { return [flock({ way: along([{ p: [60, 40, -60], w: 5 }, { p: [10, 36, -90], w: 7 }, { p: [-40, 44, -130], w: 7 }, { p: [-20, 60, -190], w: 7 }]), n: 26, span: 90, head: 120, speed: 8, size: 1.1, back: "#f4f6f6", belly: "#dfe6ea", floor: 3 })]; } };
}

// ---- 4. Waterfall country.
function falls(): View {
  const C: V3 = [4, 0, -66], STEP: [number, number][] = [[33, 15], [60, 13], [88, 19], [128, 21], [186, 27], [270, 34]], cum = STEP.map((_, k) => STEP.slice(0, k).reduce((t, e) => t + e[1], 0)),
    R = (k: number, a: number) => STEP[k][0] * (1 + 0.42 * (n01(Math.cos(a) * 1.5 + k * 9, Math.sin(a) * 1.5 + k, 1) - 0.5) + 0.16 * (n01(Math.cos(a) * 5 + k * 5, Math.sin(a) * 5, 2) - 0.5)),
    lvl = (x: number, z: number) => { const r = Math.hypot(x - C[0], z - C[2]), a = Math.atan2(z - C[2], x - C[0]); let h = 0; for (let k = 0; k < STEP.length; k++) h += STEP[k][1] * smooth(R(k, a) - 0.7, R(k, a) + 0.7, r); return h; },
    /** Dry islands on the steps (0 to 1). */
    isle = (x: number, z: number) => smooth(0.56, 0.68, n01(x / 26, z / 26, 3) + 0.25 * (n01(x / 8, z / 8, 4) - 0.5) + 0.5 * smooth(17, 8, Math.hypot(x - EY[0], z - EY[2])) + 0.25 * smooth(190, 330, Math.hypot(x - C[0], z - C[2]))), EY: V3 = [15, 0, C[2] + 0.98 * (R(1, 1.42) + 9)],
    y = (x: number, z: number) => lvl(x, z) + lerp(-1.1, 1.0 + 1.6 * n01(x / 9, z / 9, 5), isle(x, z)) + 60 * smooth(300, 900, Math.hypot(x - C[0], z - C[2])) * ridged(x, z, 1 / 500, 31, 5), eye: V3 = [EY[0], cum[2] + 8.2, EY[2] + 3], look: V3 = [EY[0] - 11, eye[1] - 11, EY[2] - 42], SUN = { az: 150, el: 44 };
  return { name: "Waterfall country",
    stage: {
      camera: { at: eye, look, fov: 62 }, sun: { ...SUN, color: "#fff2d6", power: 6, reach: 130, centre: [0, 20, -50] },
      sky: { top: "#3f8fd8", low: "#d2ecee", glow: "#fff8e6", glowPower: 0.3, clouds: 0.4, cloudColor: "#ffffff", cloudShade: "#b4cadc" }, ambient: { sky: "#b0d6ee", ground: "#6fa878", power: 1.5 },
      air: { color: "#d6ecea", glow: "#fff8e2", density: 0.0012, base: 0, fall: 60, start: 40, sky: 0.05 },
      water: { level: 0, at: lvl, shallow: "#8fecd8", deep: "#1c9c9a", ripple: 0.7, size: 760, grade: 1.8, foam: 1.0 },
      ground: { y, far: 1600, sheen: 0.3, grain: 0.6, fine: [30, 380, 0.7], wide: 0.25, beds: { colours: ["#4a4a3e", "#5c5a48", "#3c4036", "#6a644e"], thick: 2.4, reach: 500, from: 0.5 },
        colour: (x, z, h, sl) => { const g = mix(mix(hex("#4a7c36"), hex("#87a244"), n01(x / 6, z / 6, 6)), hex("#356b3c"), 0.6 * n01(x / 17, z / 17, 7)); return mix(g, mix(hex("#4a4a3e"), hex("#3f7a34"), 0.55 * n01(x / 4, h / 3 + z / 4, 8)), smooth(0.7, 1.4, sl)); } },
      grade: { exposure: 0.98, saturation: 1.16, contrast: 1.1, shadows: "#dcf0ee", lights: "#fffaea", vignette: 0.22 }, bloom: 0.9, film: { secs: 10, camera: () => ({ at: eye, look }), wind: 0.4, blow: [0.6, 0.4] },
    },
    build(s) {
      const Q = rng(9);
      // planks round the bowl, one step up, past the falls and behind one of them
      { const at: V3[] = []; for (let i = 0; i <= 60; i++) { const a = lerp(1.05, -2.5, i / 60), r = R(1, a) - 6.5; at.push([C[0] + Math.cos(a) * r, cum[1] + 2.1 + 0.5 * Math.sin(i / 5), C[2] + Math.sin(a) * r]); } s.add(walkway(at, 2.3, { side: -1, struts: [0, -4, 0], seed: 4 }), { tag: "walk" }); const w = (i: number) => at[i]; for (const [i, c] of [[33, 0], [35, 1], [37, 2]]) { const p = w(i), q = w(i + 1); folk(s, [[p[0], p[2], (Math.atan2(-(q[2] - p[2]), q[0] - p[0]) * 180) / Math.PI, { y: p[1] + 0.05, go: true, coat: c }]], 1.3); } }
      // trees on the dry places, each step its own; ferns by the water
      const T = ["alder", "willow", "birch", "tree-fern", "beech"]; let n = 0; for (let i = 0; i < 900 && n < 80; i++) { const a = Q() * TAU, r = 40 + 230 * Q() ** 0.8, x = C[0] + Math.cos(a) * r, z = C[2] + Math.sin(a) * r; if (isle(x, z) < 0.6 || Math.abs(lvl(x + 3, z) - lvl(x - 3, z)) + Math.abs(lvl(x, z + 3) - lvl(x, z - 3)) > 2 || Math.hypot(x - EY[0], z - EY[2]) < 17 || (z > -10 && Math.abs(x - EY[0]) < 13)) continue; plant(s, T[n % 5], n, x, z, (n % 5 === 3 ? 6 : 10) + 7 * Q()); n++; }
      for (let i = 0; i < 400; i++) { const x = EY[0] + 60 * (Q() - 0.5), z = EY[2] - 34 * Q(); if (isle(x, z) < 0.7 || Math.hypot(x - EY[0], z - EY[2]) < 5 || i > 260) continue; plant(s, ["fern", "bracken", "aroid"][i % 3], i, x, z, 0.8 + 0.7 * Q()); }
      { const x = EY[0], z = EY[2]; folk(s, [[x - 5.6, z - 6.2, 130, { staff: true, look: 0.1 }], [x - 3.4, z - 6.8, 105, {}], [x + 1.2, z - 6.6, 80, { look: 0.15 }]], 1.1); }
      // the bow the sun makes in the spray
      { const m = new Mesh("emissive", true), K = ["#d83a3a", "#e88a2c", "#f0d83c", "#4cc05a", "#3c8ae0", "#7a4cc8"].map(hex), r0 = 27, o: V3 = [-16, 12, -84]; K.forEach((c, k) => { for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI, b = ((i + 1) / 60) * Math.PI, p = (w: number, r: number): V3 => [o[0] + Math.cos(w) * r, o[1] + Math.sin(w) * r, o[2]], f = tone(c, 0.2); m.quad(...([p(a, r0 - k * 0.8), p(b, r0 - k * 0.8), p(b, r0 - (k + 1) * 0.8), p(a, r0 - (k + 1) * 0.8)].map((q) => m.v(q, f, [0, 0, 1])) as [number, number, number, number])); } }); s.add({ ...m.done(), kind: "beam" as never }, { tag: "rainbow", shadow: false }); }
    },
    flows() { const sd = sunDir(SUN.az, SUN.el), W: Live[] = [];
      // over every step, wherever it is not dry: many falls, none as wide as the next
      STEP.slice(0, 5).forEach(([, H], k) => { let a = 0.1 * k; while (a < TAU) { const r0 = R(k, a), wide = Math.min(20, 2 + 15 * n01(a * 5.3, k * 3, 21) ** 1.5 + 6 * n01(a * 17, k, 22) ** 3), da = wide / r0, m = a + da / 2, r = R(k, m) - 0.3, c = Math.cos(m), q = Math.sin(m), x = C[0] + c * (r + 2.5), z = C[2] + q * (r + 2.5); if (isle(x, z) < 0.6 && Math.hypot(x - eye[0], z - eye[2]) > 9 && (z < 30 || k < 2)) W.push(plunge({ top: [C[0] + c * (r + 0.6), cum[k] + H + 0.15, C[2] + q * (r + 0.6)], foot: [C[0] + c * (r + 0.6), cum[k] - 0.2, C[2] + q * (r + 0.6)], wide: wide * 1.12, a: m + Math.PI, out: 1.4 + 1.6 * n01(a * 9, k, 23), clear: "#7fd0c4", shade: "#a4d0d8", white: "#fdffff", warm: "#fff6e0", sun: sd, seed: 1 + k * 40 + W.length, left: 0.75, thick: 0.16 })); a += da + (0.4 + 7 * n01(a * 11, k + 5, 24) ** 2.2) / r0; } });
      return [...W, billow({ at: [C[0], 1, C[2] - 22], r: 20, high: 15, n: 44, size: 5, life: 5, dark: "#9fc6cc", bright: "#ffffff", sun: sd, wind: [1, 0.4], thick: 0.09 }), billow({ at: [C[0] - 34, 16, C[2] - 40], r: 16, high: 12, n: 30, size: 4, life: 5, dark: "#a9ccd0", bright: "#ffffff", sun: sd, wind: [1, 0.4], thick: 0.09 }),
      flock({ way: along([{ p: [50, 40, -40], w: 5 }, { p: [10, 34, -60], w: 8 }, { p: [-30, 40, -80], w: 8 }, { p: [-10, 52, -110], w: 8 }, { p: [40, 50, -100], w: 7 }]), n: 60, span: 130, head: 190, speed: 9, size: 0.8, back: "#d8452e", belly: "#f0c23c", floor: 8 })]; } };
}

// ---- 5. Cliff paths above the clouds.
function paths(): View {
  const K: [number, number][] = [[-9, 60], [-8, 24], [-7.4, 0], [-9, -34], [-4, -78], [18, -122], [62, -154], [128, -168], [230, -170]], CR = (i: number) => K[Math.max(0, Math.min(K.length - 1, i))], N = K.length - 1,
    foot = (u: number): [number, number] => { const q = clamp(u) * N, i = Math.min(N - 1, Math.floor(q)), t = q - i, f = (k: 0 | 1) => { const [a, b, c, d] = [CR(i - 1), CR(i), CR(i + 1), CR(i + 2)].map((p) => p[k]); return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); }; return [f(0), f(1)]; }, S: number[] = [0]; for (let i = 1; i <= 400; i++) { const a = foot((i - 1) / 400), b = foot(i / 400); S.push(S[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const LONG = S[400], uOf = (s: number) => { let i = 0; while (i < 399 && S[i + 1] < s) i++; return (i + (s - S[i]) / (S[i + 1] - S[i])) / 400; }, out = (s: number): [number, number] => { const a = foot(uOf(Math.max(0, s - 1))), b = foot(uOf(Math.min(LONG, s + 1))), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; },
    /** The wall: a point of it, `s` metres along and `h` high, and `off` metres out from it. */
    at = (s: number, h: number, off = 0): V3 => { const p = foot(uOf(s)), n = out(s), q = Math.max(0, h - 60), d = off + 9 * (n01(s / 46, h / 160, 1) - 0.5) + 5 * Math.abs(n01(s / 17, h / 90, 2) - 0.5) + 1.6 * (n01(s / 5, h / 30, 3) - 0.5) + 2.2 * (n01(s / 19, h / 7, 4) - 0.5) + 0.4 * (n01(s / 2.6, h / 3.2, 5) - 0.5) - 0.07 * q - 0.00016 * q * q; return [p[0] + n[0] * d, h, p[1] + n[1] * d]; },
    S0 = 58, WAY = (s: number) => 118 + 0.055 * (s - S0) + 9 * smooth(S0 + 70, S0 + 88, s) + 13 * smooth(S0 + 128, S0 + 150, s) + 8 * smooth(S0 + 215, S0 + 232, s), e0 = at(S0 - 4, WAY(S0), 2.6), eye: V3 = [e0[0] + 1.0, WAY(S0) + 3.9, e0[2]], look: V3 = [14, eye[1] + 3.2, eye[2] - 80], SUN = { az: 112, el: 13 }, CLOUD = 72;
  return { name: "Cliff paths above the clouds",
    stage: {
      camera: { at: eye, look, fov: 60 }, sun: { ...SUN, color: "#ffc48a", power: 8, reach: 190, centre: [10, 120, -90] },
      sky: { top: "#3a63b8", low: "#ffdcc0", glow: "#ffcf96", glowPower: 0.7, clouds: 0.3, cloudColor: "#fff0e2", cloudShade: "#b9a4c8" }, ambient: { sky: "#8fa9e6", ground: "#e8c8b4", power: 1.5 },
      air: { color: "#c9c6e0", glow: "#ffd9b0", density: 0.0009, base: 60, fall: 90, start: 60, sky: 0.08 },
      ground: { y: () => -60, far: 900, colour: () => "#a0a0b8" },
      grade: { exposure: 0.96, saturation: 1.12, contrast: 1.1, shadows: "#dcdcff", lights: "#fff2dc", vignette: 0.24 }, bloom: 0.85, film: { secs: 10, camera: () => ({ at: eye, look }), wind: 0.6, blow: [0.8, 0.5] },
    },
    build(s) {
      const Q = rng(5), C = ["#c79a86", "#b8877a", "#d8b09a", "#a87a72", "#cfa58c", "#b99088"].map(hex);
      // the wall itself, from under the cloud to out of sight
      { const m = new Mesh("solid", true), A = 620, B = 230, ids: number[][] = []; for (let j = 0; j <= B; j++) { const h = lerp(40, 470, (j / B) ** 1.25); ids.push(Array.from({ length: A + 1 }, (_, i) => { const t = (i / A) * LONG, p = at(t, h), U = sub(at(t, h + 0.8), at(t, h - 0.8)), W = sub(at(Math.min(LONG, t + 0.5), h), at(Math.max(0, t - 0.5), h)), o = out(t); let n = norm(cross(U, W)); if (n[0] * o[0] + n[2] * o[1] < 0) n = [-n[0], -n[1], -n[2]]; const big = n01(t / 24, h / 60, 6), run = smooth(0.56, 0.72, n01(t / 3.2 + 0.4 * Math.sin(h / 14), h / 70, 7)) * smooth(0.4, 0.7, n01(t / 11, h / 120, 8)), cr = smooth(0.03, 0.0, Math.abs(n01(t / 9, h / 22, 9) - 0.5)); let c = mix(C[Math.floor(big * 5.99)], C[Math.floor(n01(t / 7, h / 16, 10) * 5.99)], 0.5); c = tone(mix(mix(c, hex("#5a4a58"), 0.55 * run), hex("#4a3c48"), 0.6 * cr), 0.88 + 0.26 * n01(t / 1.8, h / 2.6, 11)); c = mix(c, hex("#7d8a4e"), 0.7 * smooth(0.5, 0.8, n[1]) * smooth(0.45, 0.7, n01(t / 12, h / 9, 12))); return m.v(p, c, n); })); }
        for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) m.quad(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]); s.add(m.done(), { tag: "wall" }); }
      // the walk, all along it
      { const way: V3[] = []; for (let t = 30; t < 300; t += 1.6) way.push(at(t, WAY(t), 1.9)); s.add(walkway(way, 2.5, { side: 1, seed: 2, struts: [-1.6, -2.6, 0] }), { tag: "walk" });
        const w = (t: number, c: number, o = {}) => { const p = at(t, WAY(t), 1.9), q = at(t + 1, WAY(t), 1.9); folk(s, [[p[0], p[2], (Math.atan2(-(q[2] - p[2]), q[0] - p[0]) * 180) / Math.PI, { y: WAY(t) + 0.05, go: true, coat: c, ...o }]], 1.12); }; w(S0 + 9, 0, { staff: true }); w(S0 + 12.4, 1); w(S0 + 17, 2); for (const [t, c] of [[S0 + 82, 3], [S0 + 146, 1], [S0 + 150, 0]]) w(t, c, { k: 1.3 }); }
      // houses pinned to it, one over the other, with ladders and struts
      const WL = [["#f0e2c8", "#e2d0b0"], ["#c8452e", "#b03a26"], ["#e0b04a", "#cc9a38"]], RF = [["#2f6a6e", "#28595e"], ["#3a4a6a", "#31405c"]];
      for (const [t, up, w, h, c] of [[S0 + 76, 4, 6.5, 4, 0], [S0 + 84, 12, 5.4, 3.6, 1], [S0 + 92, 3, 7, 4.4, 2], [S0 + 100, 12.5, 6, 4, 0], [S0 + 102, 22, 4.6, 3.6, 1], [S0 + 116, 6, 6, 4, 1], [S0 + 140, 4, 8, 5, 0], [S0 + 149, 14, 6, 4, 2], [S0 + 156, 4, 6.4, 4.4, 1], [S0 + 164, 13, 7, 4, 0], [S0 + 165, 23, 5, 4, 2], [S0 + 176, 5, 6, 4, 2], [S0 + 190, 9, 7, 5, 0]] as const) {
        const o = out(t), y0 = WAY(t) + up, d = 5, p = at(t, y0, 0), base: V3 = [p[0] + o[0] * d * 0.42, y0, p[2] + o[1] * d * 0.42], turn = (Math.atan2(o[0], o[1]) * 180) / Math.PI, Y = new Yard(60 + t); Y.cabin({ at: [0, 0, 0], turn: 0, w, d, h, rise: 2.4, wall: [...WL[c]], roof: RF[(t | 0) % 2], trim: "#6a4632", door: "#4a3428", detail: 1, over: 1.0, windows: [{ side: "front", u: t % 2 ? 0.55 : -0.55, v: 0.5, s: 1.2, lit: c === 0 }, { side: "left", u: 0.3, v: 0.55, s: 1.2 }] }); for (const e of [-0.42, 0, 0.42]) { Y.pole([e * w, 0, d * 0.45], [e * w, -4.2, -d * 0.5], 0.2, hex("#5c4330")); Y.pole([e * w, -0.1, d * 0.55], [e * w, -0.1, -d * 0.6], 0.2, hex("#6a4c36")); } s.add(Y.done(), { at: base, turn, tag: "houses" });
        const Z = new Yard(90 + t); Z.ladder(at(t + w * 0.4, WAY(t) - 0.2, 2.4), at(t + w * 0.4, y0 + 0.4, 3.0), [0.45, 0, 0]); s.add(Z.done(), { tag: "houses" }); }
      // bent pines in the cracks
      for (const [t, h, k] of [[S0 + 24, 30, 6], [S0 + 48, -14, 7], [S0 + 70, 24, 8], [S0 + 126, 34, 9], [S0 + 142, -16, 9], [S0 + 198, 30, 10], [S0 + 226, 6, 9], [S0 + 6, 13, 4]]) { const p = at(t, WAY(t) + h, -0.6), o = out(t); s.model("painted-mountain-pine", (t | 0) % 6, { h: k * 0.7, detail: 2 }, { x: p[0], z: p[2], y: p[1], turn: t * 7, lean: [38 * o[1], -38 * o[0]], tag: "pines" }); }
      // other rocks that stand out of the cloud, and what people have built on them
      const rose = bedded(C, 9, 1);
      const FAR: [number, number, number, number, number][] = [[96, -92, 92, 11, 1], [150, -250, 150, 20, 2], [250, -200, 120, 22, 3], [330, -480, 210, 40, 4], [120, -520, 190, 30, 5], [520, -700, 240, 60, 6], [40, -900, 260, 60, 7]];
      FAR.forEach(([x, z, h, r, seed]) => s.add(column({ at: [x, -40, z], h: h + 70, seed, r: (v) => r * (1.35 - 0.6 * v ** 1.2), rock: rose, top: hex("#8a9450"), bed: 7, rough: 1.05, N: 60, M: 90 }), { tag: "rocks", shadow: z > -300 }));
      { const Y = new Yard(70); Y.cabin({ at: [0, 0, 0], turn: 0, w: 7, d: 6, h: 5, rise: 3.2, wall: [...WL[1]], roof: RF[0], trim: "#6a4632", detail: 1, over: 1.1, windows: [{ side: "front", u: 0.5, v: 0.5, s: 1.2, lit: true }] }); Y.cabin({ at: [0, 7, -0.4], turn: 0, w: 4.4, d: 4, h: 3.4, rise: 2.6, wall: [...WL[1]], roof: RF[0], trim: "#6a4632", detail: 1, over: 0.9, windows: [] }); s.add(Y.done(), { at: [95, 122.2, -92], turn: -50, tag: "houses" }); plant(s, "stone-pine", 3, 99, -88, 6, { y: 121.6 }); }
      // ropes with strips of cloth from the wall to the near rock
      { const Y = new Yard(80), a = at(S0 + 104, WAY(S0 + 104) + 32, 0.5), b: V3 = [94, 131, -92]; const CL = ["#d8402c", "#f0c23c", "#f4efe2", "#3c7ac0", "#4c9a5a"]; for (const [p, q, g] of [[a, b, 10], [at(S0 + 40, WAY(S0 + 40) + 16, 0.4), at(S0 + 96, WAY(S0 + 96) + 24, 0.6), 5]] as [V3, V3, number][]) { const L = Y.rope(p, q, g, 0.05, 60); L.forEach((c, i) => { if (i % 2 === 0 && i > 0 && i < L.length - 1) Y.sheet([c[0], c[1], c[2]], [lerp(c[0], L[i + 1][0], 0.8), lerp(c[1], L[i + 1][1], 0.8), lerp(c[2], L[i + 1][2], 0.8)], 1.1, hex(CL[(i / 2) % 5]), 0.35); }); } s.add(Y.done(), { tag: "cloths" }); }
    },
    flows() { return [cloudSea({ level: CLOUD, high: 22, size: 60, drift: [-4, 2], from: eye, facing: 20, half: 80, reach: [14, 7000], sun: SUN, colours: { light: "#fff4e4", warm: "#ffcf9c", shade: "#a8b2dc", deep: "#7c88c0" } }),
      flock({ way: along([{ p: [70, 118, -20], w: 4 }, { p: [40, 112, -50], w: 5 }, { p: [30, 122, -80], w: 6 }, { p: [60, 140, -110], w: 6 }]), n: 9, span: 70, head: 90, speed: 7, size: 2.2, back: "#2c2834", belly: "#8a7a80", floor: 80 })]; } };
}
const VIEWS: Record<string, () => View> = { fjord, falls, paths };
export default (view: string): Stage => { const v = (VIEWS[view] ?? fjord)(); return { name: v.name, ...v.stage, build: v.build, flows: v.flows }; };
void grasses, void lin3; export type { Cast, Tuft };
