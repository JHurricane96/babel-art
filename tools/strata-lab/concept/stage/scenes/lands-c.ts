// New lands, first rough pictures (recipes/new-lands.md).
//   --view=holes     6. a pale dry plain with round deep holes in it, a wood and a pool at the bottom of each
//   --view=islands   7. floating islands, each unlike the next, over a green land far below
//   --view=cavern    8. glowing caverns with a lake: no sky
//   --view=branches  9. a forest walked along its branches: no ground
//   --view=bridges  10. stone bridges no one built, with woods and a road on them
import type { Cast, Stage, V3 } from "../stage";
import { grasses, type Live, type Tuft } from "../flow";
import { along, flock } from "../flock";
import { plunge } from "../streams";
import { isle, stepping, topOf, type Isle } from "../isles";
import { ropeBridge } from "../places";
import { mill } from "../mill";
import { bush } from "../trees";
import { Yard, block } from "../harbour";
import { MODELS } from "../../models/index";
import { Mesh, clamp, hex, lerp, mix, norm, rng, smooth, tone, tube } from "../../models/mesh";
import type { MeshData } from "../../models/types";
import { bedded, column, cross, folk, herd, lathe, n01, plant, rad, ridged, sub, TAU, walkway, type View } from "../lands";

const lin3 = (c: V3): V3 => c.map((v) => v ** 2.2) as V3, sunDir = (az: number, el: number): V3 => [Math.sin(az * rad) * Math.cos(el * rad), Math.sin(el * rad), -Math.cos(az * rad) * Math.cos(el * rad)];
const glows = (m: MeshData): MeshData => ({ ...m, kind: "emissive" }), facing = (a: V3, b: V3) => (Math.atan2(-(b[2] - a[2]), b[0] - a[0]) * 180) / Math.PI;

// ---- 6. Sinkhole forests.
function holes(): View {
  const H = [{ x: -5, z: -38, r: 41, d: 47 }, { x: 92, z: -128, r: 34, d: 60 }, { x: -104, z: -150, r: 44, d: 60 }, { x: 8, z: -196, r: 38, d: 60 }, { x: 170, z: -258, r: 52, d: 60 }, { x: -70, z: -300, r: 46, d: 60 }, { x: 70, z: -345, r: 40, d: 60 }, { x: -230, z: -330, r: 58, d: 60 }, { x: 300, z: -470, r: 66, d: 60 }, { x: -20, z: -520, r: 60, d: 60 }, { x: 150, z: -620, r: 70, d: 60 }, { x: -200, z: -640, r: 76, d: 60 }, { x: -420, z: -560, r: 70, d: 60 }],
    inn = (x: number, z: number) => { let k = -1e9, w = H[0]; for (const q of H) { const a = Math.atan2(z - q.z, x - q.x), v = q.r * (1 + 0.16 * (n01(Math.cos(a) * 1.6 + q.x, Math.sin(a) * 1.6, 1) - 0.5) + 0.07 * (n01(Math.cos(a) * 6 + q.x, Math.sin(a) * 6, 2) - 0.5)) - Math.hypot(x - q.x, z - q.z); if (v > k) (k = v), (w = q); } return { k, w }; },
    y = (x: number, z: number) => { const { k, w } = inn(x, z), top = 1.6 * (n01(x / 60, z / 60, 3) - 0.5) + 0.4 * (n01(x / 9, z / 9, 4) - 0.5) - 1.6 * smooth(-7, 0, k); return k < -0.5 ? top + smooth(1400, 3000, Math.hypot(x, z)) * 160 * ridged(x, z, 1 / 900, 41, 5) : top - w.d * (0.1 * smooth(-0.5, 0.4, k) + 0.5 * smooth(0.6, 1.6, k) + 0.3 * smooth(2.2, 3.4, k) + 0.1 * smooth(4, 14, k)) + 1.6 * (n01(x / 8, z / 8, 5) - 0.5) * smooth(3, 8, k) - 3.4 * smooth(17, 12, Math.hypot(x - w.x + 5, z - w.z + 4)); },
    eye: V3 = [12, 18.5, 19], look: V3 = [-3, -9.5, -34], SUN = { az: 196, el: 60 }, BONE = hex("#e9dfc4"), STRAW = hex("#d6bd80"), STONE = hex("#cfc6b2");
  return { name: "Sinkhole forests",
    stage: {
      camera: { at: eye, look, fov: 62 }, sun: { ...SUN, color: "#fff0d0", power: 6.4, reach: 120, centre: [0, 0, -45] },
      sky: { top: "#4b93d6", low: "#f2ead6", glow: "#fff4dc", glowPower: 0.2, clouds: 0.22, cloudColor: "#ffffff", cloudShade: "#c9cfdc" }, ambient: { sky: "#b4cdee", ground: "#a8b070", power: 1.5 },
      air: { color: "#e6dfd0", glow: "#fff2da", density: 0.0005, base: 0, fall: 200, start: 90, sky: 0.05 },
      water: { level: -47.5, shallow: "#5fe0b0", deep: "#0d8a7c", ripple: 0.3, size: 90, foam: 0, breeze: 0.3 },
      ground: { y, far: 4200, sheen: 0.4, grain: 0.7, fine: [20, 420, 0.55], wide: 0.1, beds: { colours: ["#d8cdb2", "#c4b89c", "#e4dac0", "#a89c84"], thick: 3.1, reach: 700, from: 0.35 },
        colour: (x, z, h) => { const { k } = inn(x, z), p = mix(mix(BONE, STRAW, smooth(0.35, 0.7, n01(x / 24, z / 24, 6))), STONE, 0.7 * smooth(0.6, 0.8, n01(x / 7, z / 7, 7))), floor = mix(hex("#2f6a34"), hex("#5a8a34"), n01(x / 5, z / 5, 8)), way = smooth(1.5, 0.6, Math.abs(z - 9 - 6 * Math.sin(x / 22) - 0.1 * x)); return k > 3 ? mix(floor, hex("#7a8a4c"), 0.4 * smooth(-30, -20, h)) : mix(mix(p, hex("#f4ecd8"), 0.6 * way), hex("#8a9a50"), 0.55 * smooth(-6, 0, k)); } },
      grade: { exposure: 0.93, saturation: 1.14, contrast: 1.12, shadows: "#d4e4dc", lights: "#fff8e6", vignette: 0.24 }, bloom: 0.75, film: { secs: 10, camera: () => ({ at: eye, look }), wind: 0.3, blow: [0.8, 0.3] },
    },
    build(s) {
      const R = rng(6), T = ["kapok", "tree-fern", "fan-palm", "banana", "palm", "alder", "tree-fern"], q0 = H[0]; let n = 0;
      for (let i = 0; i < 900 && n < 86; i++) { const a = R() * TAU, r = q0.r * 0.88 * Math.sqrt(R()), x = q0.x + Math.cos(a) * r, z = q0.z + Math.sin(a) * r, { k } = inn(x, z); if (k < 5 || y(x, z) < -46.6 || Math.hypot(x - q0.x + 5, z - q0.z + 4) < 15) continue; const kind = T[n % 7]; plant(s, kind, n, x, z, kind === "kapok" ? 24 + 14 * R() : kind === "alder" ? 13 + 8 * R() : 6 + 7 * R()); n++; }
      for (const q of H.slice(1)) { const far = s.dist(q.x, q.z); for (let i = 0; i < (far < 260 ? 26 : 13); i++) { const a = i * 2.4, r = q.r * 0.8 * Math.sqrt((i + 0.5) / 26), x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r, h = q.d * (0.72 + 0.4 * R()); s.model(`painted-${["kapok", "alder", "beech"][i % 3]}`, i, { h: Math.min(h, 34), detail: far < 220 ? 1 : 0 }, { x, z, y: -7 - Math.min(h, 34) * 1.05 + (i % 9 === 0 ? 6 : 0), turn: i * 50, scale: 1.12, tag: "woods", shadow: false }); } }
      // creepers over the brim
      { const m = new Mesh("foliage", true), G = ["#3f7a34", "#5f9a3c", "#2f6438", "#86a83c"].map(hex); for (let i = 0; i < 420; i++) { const a = i * 0.015 + 0.2 * R(), c = Math.cos(a); if (n01(a * 3.1, 4, 9) < 0.5) continue; const q = Math.sin(a); let r = q0.r * 1.3; while (inn(q0.x + c * r, q0.z + q * r).k < 0.2) r -= 0.2; const L = 4 + 20 * R() ** 2, w = 0.25 + 0.5 * R(), px = q0.x + c * (r - 0.9), pz = q0.z + q * (r - 0.9), g = G[i % 4]; let was: number[] | null = null; for (let j = 0; j <= 8; j++) { const v = j / 8, ww = w * (1 - 0.75 * v), sw = 0.5 * Math.sin(v * 5 + i), row = [-1, 1].map((e) => m.v([px - q * (ww * e + sw), -0.6 - L * v, pz + c * (ww * e + sw)], tone(g, 0.8 + 0.5 * R()), [-c, 0.4, -q])); if (was) m.quad(was[0], was[1], row[1], row[0]); was = row; } } s.add(m.done(), { tag: "creepers" }); }
      // a stair that winds down inside, and the huts of those who live by it
      { const at: V3[] = []; for (let i = 0; i <= 70; i++) { const a = lerp(-2.75, -0.35, i / 70), c = Math.cos(a), q = Math.sin(a); let r = q0.r * 1.3; while (inn(q0.x + c * r, q0.z + q * r).k < 3.6) r -= 0.25; at.push([q0.x + c * r, lerp(-1, -43, i / 70), q0.z + q * r]); } s.add(walkway(at, 2.2, { side: 1, seed: 3, struts: [0, -2.4, 0] }), { tag: "stair" }); for (const [i, c] of [[12, 1], [22, 0], [36, 4]]) { const p = at[i], q = at[i + 1]; folk(s, [[p[0], p[2], facing(p, q), { y: p[1] + 0.1, go: true, coat: c }]], 1.35); } }
      for (const [x, z, t, i] of [[-66, -36, 20, 0], [-62, -56, 340, 2], [-74, -48, 60, 3], [50, -58, 200, 1]] as const) s.model("painted-mudhouse", i, { detail: 1, earth: "#e6d8b6" }, { x, z, turn: t, scale: 1.25, tag: "huts" });
      folk(s, [[2.6, 6.6, 100, { staff: true, look: -0.35 }], [5.4, 6.0, 85, { look: -0.35 }], [8.6, 6.8, 70, { look: -0.25 }], [-1.6, 7.6, 60, {}]], 1.5);
      herd(s, "goat", [[27, -3, 40], [31, -9, 200], [36, -4, 120], [30, 1, 300], [41, -14, 80]], { scale: 1.5 });
      for (let i = 0; i < 60; i++) { const x = -90 + 190 * R(), z = 14 - 170 * R(), { k } = inn(x, z); if (k > -4 || Math.hypot(x - eye[0], z - eye[2]) < 16) continue; plant(s, ["drybush", "boulder-limestone", "spinifex", "thornbush"][i % 4], i, x, z, i % 4 === 1 ? 0 : 0.8 + 1.2 * R()); }
    },
    flows() { const w = (y0: number): V3[] => Array.from({ length: 15 }, (_, i) => { const a = i * 0.85, r = 20 - 0.5 * i; return [H[0].x + Math.cos(a) * r, y0 + i * 3.6, H[0].z + Math.sin(a) * r] as V3; }), f = (back: string, belly: string, seed: number, n: number) => flock({ way: along(w(-32).map((p) => ({ p, w: 4 }))), n, span: 190, head: 205, speed: 8, size: 1.7, back, belly, floor: -44, seed }); return [f("#d8281f", "#f0b82c", 5, 34), f("#1f6fd0", "#f0c23c", 9, 26)]; } };
}

// ---- 7. Floating islands.
function islands(): View {
  const G1 = hex("#7a9a48"), SAND = hex("#d9c08c"), SUN = { az: -118, el: 34 }, sd = sunDir(SUN.az, SUN.el);
  const stripes = (x: number, z: number): V3 | null => { const u = x * 0.8 + z * 0.6, i = Math.floor(u / 3.4); return tone([hex("#d8a63c"), hex("#7f9a3c"), hex("#c86a3a"), hex("#e4c860")][((i % 4) + 4) % 4], 0.86 + 0.2 * (((u * 2) % 1) + 1) % 1); };
  const I: Record<string, Isle> = {
    ours: { at: [12, 0, 22], r: 21, deep: 30, seed: 3, swell: 0.08, long: 1.2, paint: (x, z) => tone(mix(G1, hex("#a8a458"), n01(x / 6, z / 6, 1)), 0.9 + 0.25 * n01(x, z, 2)) },
    farm: { at: [-30, -7, -42], r: 23, deep: 26, seed: 7, swell: 0.12, long: 1.25, paint: (x, z) => (Math.abs(x) + Math.abs(z) < 24 ? stripes(x, z) : null) },
    town: { at: [22, 7, -98], r: 29, deep: 54, seed: 5, swell: 0.34, paint: (x, z) => mix(hex("#c9b48e"), hex("#a89878"), n01(x / 3, z / 3, 3)) },
    lake: { at: [-74, 19, -122], r: 34, deep: 38, seed: 11, swell: 0.02, shape: (x, z, h) => h - 2.2 * smooth(23, 18, Math.hypot(x * 0.9, z)), paint: (x, z) => (Math.hypot(x * 0.9, z) < 22 ? hex("#3f9aa0") : mix(hex("#5f8a4c"), hex("#8aa858"), n01(x / 5, z / 5, 4))) },
    wood: { at: [92, 26, -150], r: 32, deep: 60, seed: 13, swell: 0.2, paint: (x, z) => mix(hex("#4a6438"), hex("#6a7c40"), n01(x / 5, z / 5, 5)) },
    needle: { at: [-22, 30, -186], r: 10, deep: 90, seed: 17, swell: 0.1, block: 0.75 },
    rose: { at: [64, -13, -44], r: 11, deep: 16, seed: 19, swell: 0.15, paint: (x, z) => mix(hex("#e6a4b8"), hex("#8aa858"), n01(x / 2, z / 2, 6)) },
    bare: { at: [-150, 44, -260], r: 44, deep: 70, seed: 23, swell: 0.5, paint: (x, z, h) => mix(hex("#a86a4c"), hex("#c8906a"), n01(x / 6, z / 6 + h / 5, 7)) },
    snow: { at: [-74, 66, -430], r: 62, deep: 60, seed: 29, swell: 0.1, fine: 1.5, shape: (x, z, h) => h + 78 * smooth(60, 8, Math.hypot(x, z)) * ridged(x + 40, z + 90, 1 / 70, 61, 4) - 6, paint: (x, z, h, up) => mix(hex("#7f8494"), mix(hex("#f4f8fc"), hex("#c8d6e6"), n01(x / 9, z / 9, 8)), smooth(0.42, 0.62, up)) },
    sands: { at: [180, 6, -300], r: 40, deep: 46, seed: 31, swell: 0.22, paint: (x, z) => mix(SAND, hex("#e8c890"), n01(x / 6, z / 14, 9)) },
  };
  const top = (k: string, x: number, z: number): V3 => { const o = I[k]; return [o.at[0] + x, topOf(o, x, z), o.at[2] + z]; }, eye: V3 = [14, topOf(I.ours, 2, -2) + 6.4, 22.5], look: V3 = [2, 3.4, -60], LOW = -560;
  const river = (z: number) => 120 * Math.sin(z / 420) + 60 * Math.sin(z / 170 + 1) - 0.1 * z;
  return { name: "Floating islands",
    stage: {
      camera: { at: eye, look, fov: 60 }, sun: { ...SUN, color: "#fff0cc", power: 6.8, reach: 150, centre: [0, 10, -80] },
      sky: { top: "#2f74cc", low: "#cfe6f4", glow: "#fff4da", glowPower: 0.25, clouds: 0.4, cloudColor: "#ffffff", cloudShade: "#b4c6de" }, ambient: { sky: "#a4c6f0", ground: "#9fb88a", power: 1.6 },
      air: { color: "#bcd6ee", glow: "#fff2d8", density: 0.00009, base: -560, fall: 600, start: 300, sky: 0.04 },
      ground: { y: (x, z) => LOW + 90 * smooth(900, 3000, Math.hypot(x, z)) * ridged(x, z, 1 / 1500, 51, 5) + 26 * n01(x / 300, z / 300, 10) - 16 * smooth(34, 14, Math.abs(x - river(z))), far: 9000, sheen: 0.2, grain: 0.3,
        colour: (x, z) => { const u = x * 0.93 + z * 0.36 + 60 * n01(x / 300, z / 300, 11), v = z * 0.93 - x * 0.36, i = Math.floor(u / 150), j = Math.floor(v / 110), f = [hex("#8fae58"), hex("#6f9448"), hex("#c8b464"), hex("#5a8248"), hex("#a8bc62")][Math.floor(n01(i * 3.7, j * 5.3, 12) * 4.99)], w = smooth(0.5, 0.62, n01(x / 260, z / 260, 13)); return mix(mix(f, hex("#3f6a3e"), w), hex("#7fc8d8"), smooth(30, 20, Math.abs(x - river(z)))); } },
      grade: { exposure: 0.95, saturation: 1.14, contrast: 1.08, shadows: "#dce8ff", lights: "#fff6e2", vignette: 0.22 }, bloom: 0.8, film: { secs: 10, camera: () => ({ at: eye, look }), wind: 0.5, blow: [0.9, 0.2] },
    },
    build(s) {
      const R = rng(12); for (const [k, o] of Object.entries(I)) s.add(isle(o, s.dist(o.at[0], o.at[2], o.at[1])), { tag: k });
      // ways from one to the next
      ropeBridge(s, top("ours", -14, -11), top("farm", 13, 15), 4, R, 0.02, 2); ropeBridge(s, top("farm", 12, -15), top("town", -22, 13), 4.5, R, 0.02, 2); ropeBridge(s, top("town", 20, -13), top("wood", -22, 12), 6, R, 0.02, 2); ropeBridge(s, top("farm", -14, -16), top("lake", 13, 26), 7, R, 0.02, 2);
      { const q = stepping(top("ours", 20, -13), top("rose", -6, 8), { n: 7, r: [1.5, 2.3], seed: 5, bend: -4 }); for (const o of [...q.stones, ...q.crumbs]) s.add(isle(o, 40), { tag: "stones" }); }
      { const a = top("ours", -14, -11), b = top("farm", 13, 15), on = (u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - 16 * u * (1 - u), lerp(a[2], b[2], u)]; folk(s, [0.18, 0.3, 0.44].map((u, i) => { const p = on(u); return [p[0], p[2], facing(a, b), { y: p[1] + 0.05, go: true, coat: i, staff: i === 0 }]; }), 1.2); }
      { const p = top("ours", -4, -11), q = top("ours", 0.4, -12); folk(s, [[p[0], p[2], 110, { y: p[1], look: 0.1 }], [q[0], q[2], 80, { y: q[1] }]], 1.2); const Y = new Yard(140), a = top("ours", -14, -11), n = norm([15.5, 0, -14.5] as V3); for (const e of [-1.7, 1.7]) { const g: V3 = [a[0] + n[0] * e * 0 - n[2] * e, a[1], a[2] + n[0] * e]; Y.pole([g[0], g[1] - 0.6, g[2]], [g[0], g[1] + 4, g[2]], 0.16, hex("#5c4030")); Y.lantern([g[0], g[1] + 3.2, g[2]], 1.7); } s.add(Y.done(), { tag: "gate" });
        for (let i = 0; i < 40; i++) { const x = -16 + 34 * R(), z = -14 + 13 * R(), g = top("ours", x, z); if (Math.hypot(x - 2, z - 0.5) < 5 || Math.hypot(x, z) > 17) continue; s.model(`painted-${["daisy", "poppy", "umbel", "cushion", "heather"][i % 5]}`, i, { detail: 2 }, { x: g[0], z: g[2], y: g[1] - 0.05, turn: i * 50, scale: 1.3, tag: "flowers" }); } const t = top("ours", 15, -9); s.model("painted-stone-pine", 2, { h: 8, detail: 2 }, { x: t[0], z: t[2], y: t[1] - 0.2, tag: "woods" }); }
      // the farm: a mill; the town: houses up to a tower; the wood; the needle's watchtower; blossom
      { const p = top("farm", -9, -5); s.add(mill(11), { at: [p[0], p[1] - 0.4, p[2]], turn: 20, tag: "mill" }); const h = top("farm", 10, -3); s.model("painted-timberhouse", 1, { detail: 1 }, { x: h[0], z: h[2], y: h[1] - 0.4, turn: -60, tag: "houses" }); }
      const WL = [["#f4ead2", "#e6d8b8"], ["#e8c08a", "#d8ac74"], ["#d88a6a", "#c87858"]]; for (let ring = 0, n = 0; ring < 4; ring++) for (let i = 0; i < 13 - 3 * ring; i++, n++) { const a = (i / (13 - 3 * ring)) * TAU + ring * 0.5, r = 22 - 6 * ring, p = top("town", Math.cos(a) * r, Math.sin(a) * r), Y = new Yard(100 + n); Y.cabin({ at: [0, 0, 0], turn: 0, w: 5 + 2 * R(), d: 5, h: 4 + 3 * R() + ring, rise: 3, gable: n % 2 === 0, wall: WL[n % 3], roof: ["#b8492e", "#a63f28"], trim: "#6a4632", detail: 0, over: 0.4, windows: [{ side: "front", u: 0.4, v: 0.6, s: 1 }] }); s.add(Y.done(), { at: [p[0], p[1] - 1, p[2]], turn: 90 - (a * 180) / Math.PI, tag: "houses" }); }
      { const p = top("town", 0, 0), W = hex("#f2e8d0"); s.add(lathe([[0, 3.4, W], [17, 2.9, W], [17.2, 3.7, W], [19.4, 3.7, W], [19.5, 3.9, hex("#2f7a86")], [27, 0.1, hex("#2f7a86")]], 18), { at: [p[0], p[1] - 1, p[2]], tag: "houses" }); }
      for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 27 * Math.sqrt((i + 0.5) / 26), p = top("wood", Math.cos(a) * r, Math.sin(a) * r); s.model(`painted-${["pine", "fir", "larch"][i % 3]}`, i, { h: 12 + 12 * R(), detail: 1 }, { x: p[0], z: p[2], y: p[1] - 0.4, turn: i * 70, tag: "woods" }); }
      { const p = top("needle", 0, 0), S = hex("#d8ccb8"); s.add(lathe([[0, 3.2, S], [12, 2.7, S], [12.2, 3.5, S], [14, 3.5, S], [14.1, 0.4, S]], 14), { at: [p[0], p[1] - 0.6, p[2]], tag: "houses" }); }
      for (const [x, z, h] of [[0, 0, 8], [4, 3, 5]]) { const p = top("rose", x, z); s.model("painted-birch", 3 + x, { h, detail: 2 }, { x: p[0], z: p[2], y: p[1] - 0.2, tint: "#ffb8d0", tag: "blossom" }); }
      for (let i = 0; i < 9; i++) { const a = i * 0.8, p = top("lake", Math.cos(a) * 26, Math.sin(a) * 26); s.model(`painted-${["willow", "birch"][i % 2]}`, i, { h: 8 + 5 * R(), detail: 1 }, { x: p[0], z: p[2], y: p[1] - 0.3, turn: i * 60, tag: "woods" }); }
      { const p = I.lake, m = new Mesh("solid"), N = 40, c = m.v([p.at[0], p.at[1] - 0.5, p.at[2]], hex("#58c4c8"), [0, 1, 0]), ring = Array.from({ length: N }, (_, i) => { const a = (i / N) * TAU; return m.v([p.at[0] + (Math.cos(a) * 21.5) / 0.9, p.at[1] - 0.5, p.at[2] + Math.sin(a) * 21.5], hex("#7fdcd4"), [0, 1, 0]); }); for (let i = 0; i < N; i++) m.tri(c, ring[(i + 1) % N], ring[i]); s.add(m.done(), { tag: "lake" }); }
      // a ferry under a balloon
      { const C1 = hex("#d8402c"), C2 = hex("#f4ead2"), m = new Mesh("solid", true), N = 24, M = 14, ids = Array.from({ length: M + 1 }, (_, j) => Array.from({ length: N + 1 }, (_, i) => { const v = j / M, a = (i / N) * TAU, r = 5 * Math.sin(Math.PI * Math.min(1, v * 0.93 + 0.07)) ** 0.7; return m.v([Math.cos(a) * r, 6 + 12 * v, Math.sin(a) * r], Math.floor((i / N) * 12) % 2 ? C1 : C2, norm([Math.cos(a), (v - 0.5) * 1.6, Math.sin(a)])); })); for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) m.quad(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]); const Y = new Yard(130); Y.boat({ at: [0, 0, 0], turn: 0, L: 7, hull: "#7a4a30", stripe: "#e0b04a", detail: 1 }); for (const [x, z] of [[2, 0.7], [2, -0.7], [-2, 0.7], [-2, -0.7]]) Y.pole([x, 0.8, z], [x * 0.5, 7, z * 0.6], 0.05, hex("#d8c49a")); s.add([m.done(), ...Y.done()], { at: [38, 5, -34], turn: 30, tag: "ferry" }); }
    },
    flows() { const o = I.lake, e: V3 = [o.at[0] + 28, o.at[1] - 0.4, o.at[2] + 20]; return [plunge({ top: e, foot: [e[0] + 3, e[1] - 80, e[2] + 3], wide: 7, a: 0.7, out: 5, clear: "#6fc4cc", shade: "#a8cfe4", white: "#ffffff", warm: "#fff0d4", sun: sd, seed: 3, left: 0.05, thick: 0.1 }), flock({ way: along([{ p: [60, 10, -20], w: 5 }, { p: [20, 4, -60], w: 6 }, { p: [-20, 10, -80], w: 6 }, { p: [-60, 26, -90], w: 6 }]), n: 16, span: 90, head: 120, speed: 8, size: 2, back: "#f4f6f8", belly: "#d8e2ec", floor: -60 })]; } };
}

// ---- 8. Glowing caverns.
function cavern(): View {
  const y0 = (x: number, z: number) => { const e = Math.hypot(x / 122, (z + 84) / 128); return -9 + 11 * smooth(0.5, 0.72, e + 0.22 * (n01(x / 40, z / 40, 1) - 0.5)) + 30 * smooth(0.72, 1.15, e) + 3 * (n01(x / 14, z / 14, 2) - 0.5) + 70 * smooth(1.05, 1.5, e); },
    roof = (x: number, z: number) => { const e = Math.hypot(x / 122, (z + 84) / 128); return 108 - 74 * smooth(0.35, 1.25, e) - 22 * n01(x / 38, z / 38, 3) - 26 * Math.max(0, n01(x / 9, z / 9, 4) - 0.55) ** 1.2 * 2.2; }, eye: V3 = [14, 34, 27], look: V3 = [-9, 15, -60], VIO = ["#4a3f66", "#3c3458", "#5a4c78", "#322c4c"].map(hex);
  const SHROOM: [number, number, number, number][] = [[-44, -46, 16, 1], [-54, -58, 11, 2], [-37, -60, 8, 3], [52, -84, 20, 4], [62, -70, 12, 5], [44, -98, 9, 6], [-66, -118, 24, 7], [-78, -98, 13, 8], [8, -150, 22, 9], [24, -146, 14, 10], [30, -20, 7, 11], [36, -26, 5, 12], [-30, -30, 6, 13]];
  const town: V3[] = Array.from({ length: 34 }, (_, i) => { const a = lerp(-2.25, -1.02, (i % 12) / 11.5) + 0.05 * n01(i, 1, 5), k = 0.82 + 0.13 * Math.floor(i / 12), x = Math.cos(a) * 122 * k, z = -84 + Math.sin(a) * 128 * k * 0.92; return [x, y0(x, z), z]; });
  return { name: "Glowing caverns",
    stage: {
      camera: { at: eye, look, fov: 64 }, sun: { az: 30, el: 70, color: "#7f8cff", power: 0.35, reach: 130, centre: [0, 0, -60] },
      sky: { top: "#0c0a18", low: "#14102a", clouds: 0 }, ambient: { sky: "#6a66c8", ground: "#2fb0a4", power: 2.6 },
      air: { color: "#2a3468", density: 0.0026, base: 0, fall: 90, start: 10, sky: 1 },
      water: { level: 0, shallow: "#1c7f8c", deep: "#06122e", ripple: 0.22, size: 420, foam: 0, breeze: 0.12, rings: 0.1 },
      lamps: [...SHROOM.slice(0, 9).map(([x, z, h]) => ({ at: [x, Math.max(0, y0(x, z)) + h * 0.72, z] as V3, color: "#3cf0d0", power: 210 * h, reach: 90 })), { at: [-20, 34, -160] as V3, color: "#ffb45c", power: 5200, reach: 110 }, { at: [34, 30, -158] as V3, color: "#ffb45c", power: 4200, reach: 100 }, { at: [17, 31, 6] as V3, color: "#ffb060", power: 420, reach: 40 }],
      ground: { y: y0, far: 420, grain: 0.7, fine: [30, 300, 0.9], colour: (x, z, h) => { const c = mix(VIO[0], VIO[3], n01(x / 9, z / 9, 6)), g = smooth(0.6, 0.78, n01(x / 11, z / 11, 7)); return mix(c, hex("#2f8a86"), 0.6 * g * smooth(26, 4, h)); } },
      grade: { exposure: 1.25, saturation: 1.15, contrast: 1.1, shadows: "#cfd4ff", lights: "#fff2dc", vignette: 0.35 }, bloom: 1.5, film: { secs: 10, camera: () => ({ at: eye, look }), wind: 0.05, blow: [0.8, 0.3] },
    },
    build(s) {
      const R = rng(14), rock = bedded(VIO, 3.4, 2);
      // the roof, with its icicles of stone, and small lights that hang from it
      { const m = new Mesh("solid", true), N = 220, ids: number[][] = []; for (let j = 0; j <= N; j++) ids.push(Array.from({ length: N + 1 }, (_, i) => { const x = lerp(-240, 240, i / N), z = lerp(70, -330, j / N), h = roof(x, z), n = norm([roof(x + 1, z) - roof(x - 1, z), -2, roof(x, z + 1) - roof(x, z - 1)] as V3); return m.v([x, h, z], tone(mix(VIO[1], VIO[2], n01(x / 12, z / 12, 8)), 0.8 + 0.5 * n01(x / 3, z / 3, 9)), n); })); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) m.quad(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]); s.add(m.done(), { tag: "roof", shadow: false }); }
      { const m = new Mesh("emissive"), C = ["#4cf0e0", "#6ad8ff", "#a0fff0"].map(hex); for (let i = 0; i < 1500; i++) { const x = -170 + 340 * R(), z = 20 - 260 * R(); if (n01(x / 26, z / 26, 10) < 0.5) continue; const h = roof(x, z) - 0.5 - 5 * R() ** 2, k = 0.09 + 0.16 * R(), c = tone(C[i % 3], 0.35 + 0.5 * R()); const v = [[-k, 0], [0, -k * 1.6], [k, 0], [0, k * 1.6]].map(([a, b]) => m.v([x + a, h + b, z], c, [0, 0, 1])); m.quad(v[0], v[1], v[2], v[3]); } s.add(m.done(), { tag: "lights", shadow: false }); }
      // pillars from roof to floor
      for (const [x, z, r, seed] of [[-24, -92, 8, 1], [34, -140, 11, 2], [-92, -88, 12, 3], [96, -112, 13, 4], [-46, -150, 9, 5], [31, 0, 7.5, 6], [80, -50, 9, 7]]) { const b = Math.min(-9, y0(x, z) - 1), h = roof(x, z) - b + 6; s.add(column({ at: [x, b, z], h, seed, r: (v) => r * (0.62 + 1.25 * Math.abs(2 * v - 1) ** 2.4), rock, bed: 3.6, rough: 1, N: 64, M: 120 }), { tag: "pillars" }); }
      // toadstools as high as houses: the light comes from under their hats
      for (const [x, z, h, i] of SHROOM) { const g = Math.max(-0.5, y0(x, z)), S = hex("#8fb8c0"), H1 = hex("#2c6a88"), H2 = hex("#3f94a0"), w = h * (0.42 + 0.12 * R()); s.add(lathe([[0, h * 0.085, S], [h * 0.4, h * 0.055, S], [h * 0.78, h * 0.06, S]], 14), { at: [x, g, z], lean: [6 * (R() - 0.5), 6 * (R() - 0.5)], tag: "caps" }); s.add(glows(lathe(([[h * 0.7, w, H1], [h * 0.8, w * 0.98, H2], [h * 0.92, w * 0.72, H1], [h, w * 0.3, H2], [h * 1.02, 0.02, H2]] as [number, number, V3][]).map(([a, b, c]) => [a, b, tone(c, 0.17)]), 26)), { at: [x, g, z], tag: "caps" }); s.add(glows(lathe([[h * 0.77, w * 0.12, hex("#1f7a70")], [h * 0.72, w * 0.55, hex("#2fb8a4")], [h * 0.7, w * 0.97, hex("#186a64")]], 26)), { at: [x, g, z], tag: "gills" }); void i; }
      // a town on the far shore, lamps in its windows
      town.forEach((p, i) => { const Y = new Yard(150 + i); Y.cabin({ at: [0, 0, 0], turn: 0, w: 7 + 3 * R(), d: 6, h: 5 + 5 * R(), rise: 3.4, gable: i % 2 === 0, wall: ["#7a6a88", "#6a5c7c"], roof: ["#3a3458", "#443c64"], trim: "#caa86a", detail: 1, over: 0.4, windows: [{ side: "front", u: 0.45, v: 0.35, s: 1.5, lit: true }, { side: "front", u: 0.45, v: 0.78, s: 1.3, lit: i % 3 !== 0 }] }); s.add(Y.done(), { at: [p[0], p[1] - 0.5, p[2]], turn: (Math.atan2(-p[0], -(p[2] + 60)) * 180) / Math.PI, scale: 1.3, tag: "town" }); });
      { const Y = new Yard(190); for (const [x, z, t, L] of [[-8, -40, 30, 9], [22, -76, 150, 8], [-30, -120, 80, 9], [6, -150, 200, 9]]) { Y.boat({ at: [x, 0.15, z], turn: t, L, hull: "#5a4668", stripe: "#e0b04a", detail: 1 }); Y.lantern([x + 0.4 * L * Math.cos(t * rad), 2.6, z - 0.4 * L * Math.sin(t * rad)], 3); } s.add(Y.done(), { tag: "boats" }); }
      // the stair round our pillar
      { const at: V3[] = []; for (let i = 0; i <= 60; i++) { const a = lerp(1.25, 5.4, i / 60), r = 11.4; at.push([31 + Math.cos(a) * r, lerp(29.4, 5, (i / 60) ** 1.05), Math.sin(a) * r]); } s.add(walkway(at, 2.6, { side: -1, seed: 6, struts: [0, -3, 0] }), { tag: "stair" }); [[17, 0], [20, 1], [25, 2]].forEach(([i, c]) => { const p = at[i], q = at[i + 1]; folk(s, [[p[0], p[2], facing(p, q), { y: p[1] + 0.08, go: true, coat: c, staff: c === 0 }]], 1.2); }); const Y = new Yard(191); for (const i of [8, 19, 30, 42]) { const p = at[i], o = norm([p[0] - 31, 0, p[2]] as V3); Y.pole([p[0] + o[0] * 1.2, p[1], p[2] + o[2] * 1.2], [p[0] + o[0] * 1.2, p[1] + 2.6, p[2] + o[2] * 1.2], 0.08); Y.lantern([p[0] + o[0] * 1.2, p[1] + 2.5, p[2] + o[2] * 1.2], 1.6); } s.add(Y.done(), { tag: "stair" }); }
    } };
}

// ---- 9. The forest walked along its branches.
type Limb = { p: V3[]; r: number[] };
function branches(): View {
  const eye: V3 = [3.4, 6.2, 15], look: V3 = [-1, 4.2, -40], SUN = { az: 24, el: 38 }, sd = sunDir(SUN.az, SUN.el);
  // boughs broad enough for a cart: the one we are on, those it meets, those beyond
  const B: Limb[] = [
    { p: [[8, -3, 40], [4, -0.6, 14], [-2, 0, -12], [-12, 0.8, -38], [-26, 3.4, -66], [-46, 9, -96]], r: [5.4, 4.6, 4.0, 3.6, 3.4, 4.4] },
    { p: [[-6, 0.4, -24], [8, 0.4, -40], [26, 3, -54], [46, 9, -64], [70, 12, -78]], r: [2.6, 2.6, 2.9, 3.6, 5.6] },
    { p: [[-60, 26, -30], [-34, 23, -44], [-8, 24, -58], [20, 28, -72], [48, 25, -92]], r: [5, 3.6, 3.0, 2.8, 4.2] },
    { p: [[70, -10, -30], [40, -13, -44], [10, -15, -62], [-20, -13, -84], [-52, -6, -104]], r: [5.2, 3.8, 3.2, 3.3, 5] },
    { p: [[-46, 40, -120], [-10, 44, -128], [30, 40, -140], [80, 46, -150]], r: [5, 4, 4, 6] }, { p: [[-90, 6, -150], [-40, 10, -160], [10, 6, -170], [90, 14, -190]], r: [6, 4, 4, 7] }, { p: [[30, 40, -10], [20, 30, -22], [14, 25, -40]], r: [2.4, 1.9, 1.5] },
  ], TR: [number, number, number, number][] = [[-50, -100, 10, 1], [74, -80, 11, 2], [-66, -28, 10, 3], [78, -28, 9, 4], [8, -196, 13, 5], [-104, -160, 13, 6], [98, -196, 14, 7], [-20, -270, 15, 8], [60, -290, 14, 9]];
  const on = (L: Limb, u: number) => { const n = L.p.length - 1, q = clamp(u, 0, 0.9999) * n, i = Math.floor(q), t = q - i, g = (k: number) => L.p[clamp(k, 0, n)], p = [0, 1, 2].map((k) => { const [a, b, c, d] = [g(i - 1)[k], g(i)[k], g(i + 1)[k], g(i + 2)[k]]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); }) as V3; return { p, r: lerp(L.r[i], L.r[Math.min(n, i + 1)], t) }; };
  /** Where one stands on it, `off` metres to its side. */
  const deck = (L: Limb, u: number, off = 0): V3 => { const { p, r } = on(L, u), q = on(L, u + 0.01).p, l = Math.hypot(q[0] - p[0], q[2] - p[2]); return [p[0] - ((q[2] - p[2]) / l) * off, p[1] + r * 0.62 * Math.sqrt(Math.max(0, 1 - (off / r) ** 2)), p[2] + ((q[0] - p[0]) / l) * off]; };
  return { name: "A forest walked along its branches",
    stage: {
      camera: { at: eye, look, fov: 62 }, sun: { ...SUN, color: "#ffe9a8", power: 7.5, reach: 100, centre: [0, 0, -40], patches: { size: 9, cover: 0.42, speed: 0.4, clear: [0, -10, 8] } },
      sky: { top: "#d8e68a", low: "#f4f0b0", glow: "#fff6c0", glowPower: 1.1, clouds: 0.2, cloudColor: "#fbf8d0", cloudShade: "#cfd890" }, ambient: { sky: "#eef29a", ground: "#a8c878", power: 2.3 },
      air: { color: "#c2dc9c", glow: "#fff2a8", density: 0.0052, base: -60, fall: 90, start: 16, sky: 0.5, shafts: 0.004 },
      ground: { y: () => -120, far: 700, colour: () => "#7fae94" },
      grade: { exposure: 0.92, saturation: 1.12, contrast: 1.12, shadows: "#d4ecd4", lights: "#fffbe0", vignette: 0.26 }, bloom: 0.95, film: { secs: 10, camera: () => ({ at: eye, look }), wind: 0.35, blow: [0.7, 0.4] },
    },
    build(s) {
      const R = rng(15), BK = ["#7a5a3c", "#8c6a48", "#664a34", "#96754e"].map(hex), MO = hex("#8aa83c"), MO2 = hex("#5f8a34");
      const limb = (L: Limb, far: boolean) => { const m = new Mesh("solid", true), N = far ? 50 : 150, S = far ? 16 : 30, ids: number[][] = []; for (let j = 0; j <= N; j++) { const u = j / N, { p, r } = on(L, u), q = on(L, Math.min(0.9999, u + 0.01)).p, d = norm(sub(q, p)), sd1 = norm([-d[2], 0, d[0]] as V3), up = cross(sd1, d); ids.push(Array.from({ length: S + 1 }, (_, i) => { const a = (i / S) * TAU, c = Math.cos(a), k = Math.sin(a), rg = 1 + 0.12 * (n01(c * 4 + j * 0.03, k * 4 + j * 0.02, 1) - 0.5) + 0.12 * (n01(i * 1.3, u * 9, 2) - 0.5), fl = k > 0 ? 0.62 : 0.95, o: V3 = [0, 1, 2].map((e) => sd1[e] * c * r * rg + up[e] * k * r * rg * fl) as V3, n = norm([0, 1, 2].map((e) => sd1[e] * c + up[e] * k * 1.4) as V3), P: V3 = [p[0] + o[0], p[1] + o[1], p[2] + o[2]], moss = smooth(0.35, 0.75, n[1] + 0.5 * (n01(P[0] / 2.4, P[2] / 2.4, 3) - 0.5)), path = smooth(0.34, 0.16, Math.abs(c)) * (k > 0 ? 1 : 0) * 0.7; return m.v(P, mix(mix(tone(BK[Math.floor(n01(i * 0.9, u * 14, 4) * 3.99)], 0.8 + 0.4 * n01(i * 2.1, u * 40, 5)), mix(MO, MO2, n01(P[0] / 3, P[2] / 3, 6)), moss), hex("#c2a066"), path * moss), n); })); } for (let j = 0; j < N; j++) for (let i = 0; i < S; i++) m.quad(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]); return m.done(); };
      B.forEach((L, i) => s.add(limb(L, i > 3), { tag: "boughs" }));
      const bark = (x: number, h: number, z: number): V3 => { const a = Math.atan2(z, x); return tone(BK[Math.floor(n01(a * 12 + x * 0.1, h / 26, 7) * 3.99)], 0.75 + 0.4 * n01(a * 40, h / 5, 8)); };
      for (const [x, z, r, seed] of TR) s.add(column({ at: [x, -124, z], h: 250, seed, r: (v) => r * (1.5 - 0.75 * v + 0.9 * (1 - v) ** 5), rock: (px, h, pz) => bark(px - x, h, pz - z), bed: 40, rough: 0.45, N: 60, M: 60 }), { tag: "trunks" });
      // leaves in masses, gold where the light comes through
      const LC = [["#5f8a2c", "#93b23c", "#d8d458"], ["#4a7a30", "#7fa83a", "#c2cc50"], ["#7a9a30", "#b4c044", "#f0dc68"]], mass = (x: number, h: number, z: number, k: number, i: number) => { for (const m of bush(i * 7 + 3, k, LC[i % 3], s.dist(x, z, h))) s.add(m, { at: [x, h, z], turn: R() * 360, tag: "leaves", shadow: s.dist(x, z, h) < 130 }); };
      const T = ["beech", "oak", "maple", "alder", "birch"], sprout = (p: V3, d: [number, number], tilt: number, h: number, i: number) => { const l = Math.hypot(...d) || 1, far = s.dist(p[0], p[2], p[1]); s.model(`painted-${T[i % 5]}`, i, { h, detail: far < 46 ? 2 : far < 150 ? 1 : 0 }, { x: p[0], z: p[2], y: p[1], lean: [(tilt * d[1]) / l, (-tilt * d[0]) / l], tint: ["#fff27a", "#fff6b0", "#ffe88a"][i % 3], tag: "leaves", shadow: far < 130 }); };
      let c = 0; B.forEach((L, b) => { const cnt = [7, 9, 17, 14, 12, 12, 9][b]; for (let i = 0; i < cnt; i++) { const u = 0.04 + 0.92 * ((i + R()) / cnt), side = i % 2 ? 1 : -1, { r } = on(L, u), p = deck(L, u, side * r * 0.8), q = deck(L, u, side * r * 1.6 || side), k = b === 0 ? 62 : 25 + 45 * R(); if (b < 2 && p[2] > -20 && p[2] < 24 || b === 0 && u < 0.56) continue; sprout([p[0], p[1] - 0.8, p[2]], [q[0] - p[0], q[2] - p[2]], k, (b === 0 ? 8 : 11) + 8 * R(), c++); } });
      for (const [x, z, r] of TR) for (let i = 0; i < 13; i++) { const a = i * 2.4 + x, h = -46 + 11 * i + 8 * R(); sprout([x + Math.cos(a) * r * 0.8, h, z + Math.sin(a) * r * 0.8], [Math.cos(a), Math.sin(a)], 58 + 20 * R(), 22 + 14 * R(), c++); }
      // twigs with their leaves that hang into the picture from the bough over us
      for (let i = 0; i < 9; i++) mass(-20 + 40 * (i / 8) + 3 * R(), 22 + 4 * R() - 0.02 * (i - 4) ** 2, -6 - 8 * R(), 4.5 + 2 * R(), c++);
      // houses that hang like nests, and round ones on the boughs; rope bridges between
      const nest = (x: number, h: number, z: number, k: number, hang: number, i: number) => { const W = hex(["#c8965a", "#b8804a", "#d8ac6a"][i % 3]), D = hex("#7a5232"), RF = hex(["#4f7a3a", "#a8582c", "#3f6a5a"][i % 3]); s.add(lathe([[-0.35 * k, 0.15 * k, D], [0, 0.75 * k, W], [0.55 * k, 1.0 * k, W], [1.1 * k, 0.92 * k, W], [1.14 * k, 1.28 * k, RF], [1.6 * k, 0.8 * k, RF], [2.15 * k, 0.06 * k, RF]], 18), { at: [x, h, z], tag: "houses" }); const Y = new Yard(210 + i), a = i * 1.1 + 0.9, f = (t: number, u: number, r: number): V3 => [x + Math.cos(t) * r * k, h + u * k, z + Math.sin(t) * r * k]; for (const t of [a + 1.4]) { const g = f(t, 0.62, 1.0); Y.lantern([g[0], g[1] + 0.6, g[2]], 1.4); } if (hang) Y.pole([x, h + 2 * k, z], [x, h + 2 * k + hang, z], 0.16, D); s.add(Y.done(), { tag: "houses" }); const m = new Mesh("emissive"), t0 = Math.atan2(eye[2] - z, eye[0] - x) + 0.35, q = [[-0.2, 0.42], [0.2, 0.42], [0.2, 0.86], [-0.2, 0.86]].map(([w, u]) => m.v(f(t0 + w, u, 1.03), hex("#ffcf6a").map((v) => v * 0.42) as V3, [Math.cos(t0), 0, Math.sin(t0)])); m.quad(q[0], q[1], q[2], q[3]); s.add(m.done(), { tag: "houses" }); };
      { const p = deck(B[0], 0.66, -1.2), q = deck(B[1], 0.55, 1.1); nest(p[0], p[1] + 0.2, p[2], 3.2, 0, 0); nest(q[0], q[1] + 0.2, q[2], 3, 0, 1); nest(-13, 11, -50, 2.6, 9, 2); nest(12, 14, -62, 2.8, 8, 3); nest(-28, 12, -47, 2.2, 7, 4); nest(30, 13, -76, 3, 9, 5); nest(2, -27, -64, 3, 7, 6); }
      ropeBridge(s, deck(B[1], 0.72, 0), deck(B[2], 0.93, 0), 2, R, 0.02, 1.8); ropeBridge(s, deck(B[0], 0.44, 2.6), [16, -9.6, -58], 3, R, 0.02, 1.8);
      { const Y = new Yard(230), a = deck(B[0], 0.6, 0), b = deck(B[2], 0.36, 0); Y.ladder(a, [b[0], b[1] + 0.6, b[2]], [0.6, 0, 0]); s.add(Y.done(), { tag: "houses" }); }
      const w = (L: Limb, u: number, off: number, c2: number, o = {}) => { const p = deck(L, u, off), q = deck(L, u + 0.02, off); folk(s, [[p[0], p[2], facing(p, q), { y: p[1] - 0.05, go: true, coat: c2, ...o }]], 1.2); }; w(B[0], 0.27, 0.3, 0, { staff: true }); w(B[0], 0.31, -0.7, 1); w(B[0], 0.355, 0.6, 2); w(B[1], 0.3, 0, 3); w(B[2], 0.55, 0, 4);
      for (let i = 0; i < 26; i++) { const u = 0.1 + 0.6 * R(), off = (R() < 0.5 ? -1 : 1) * (2 + 1.1 * R()), p = deck(B[0], u, off); if (Math.hypot(p[0] - eye[0], p[2] - eye[2]) < 5) continue; s.model(`painted-${["fern", "bracken", "fern"][i % 3]}`, i, { h: 0.5 + 0.5 * R(), detail: 2 }, { x: p[0], z: p[2], y: p[1] - 0.15, turn: i * 40, tag: "ferns" }); }
    },
    flows() { void sd; return [flock({ way: along([{ p: [30, 8, -30], w: 4 }, { p: [6, 9, -44], w: 5 }, { p: [-18, 14, -56], w: 5 }, { p: [-30, 24, -80], w: 6 }]), n: 22, span: 60, head: 80, speed: 8, size: 0.9, back: "#d8452e", belly: "#f4d03c", floor: -100 })]; } };
}

// ---- 10. Stone bridges.
function bridges(): View {
  const HONEY = ["#e0b878", "#d0a464", "#ecca92", "#c09254", "#d8ae70"].map(hex), rock = bedded(HONEY, 3, 1.4), river = (z: number) => 16 * Math.sin(z / 60 + 0.4) - 12, y = (x: number, z: number) => { const d = Math.abs(x - river(z)); return -5 + 6.5 * smooth(9, 17, d) + 10 * smooth(24, 70, d) + 74 * smooth(74, 104, d + 14 * (n01(x / 30, z / 30, 1) - 0.5)) + 3 * (n01(x / 20, z / 20, 2) - 0.5) + 0.6 * (n01(x / 5, z / 5, 3) - 0.5); };
  interface Arch { a: [number, number]; b: [number, number]; top: number; thick: number; wide: number; seed: number }
  const A: Arch[] = [{ a: [-112, -2], b: [118, -14], top: 88, thick: 17, wide: 13, seed: 1 }, { a: [-112, -148], b: [106, -128], top: 86, thick: 20, wide: 24, seed: 2 }, { a: [-120, -300], b: [120, -330], top: 92, thick: 22, wide: 24, seed: 3 }, { a: [-130, -520], b: [130, -500], top: 96, thick: 26, wide: 30, seed: 4 }];
  const place = (o: Arch, u: number) => { const k = 2 * u - 1, mx = lerp(o.a[0], o.b[0], u), mz = lerp(o.a[1], o.b[1], u) + 10 * Math.sin(u * 5 + o.seed), t = o.top + 5 * (1 - k * k) + 3 * (n01(u * 5, o.seed, 4) - 0.5), e = Math.abs(k) / 0.7, un = e < 1 ? lerp(-6, o.top - o.thick, Math.sqrt(1 - e ** 2.3)) + 4 * (n01(u * 9, o.seed, 5) - 0.5) : -8; return { mx, mz, t, un, w: o.wide * (1 + 0.7 * Math.abs(k) ** 3) }; };
  const eye: V3 = [3, 6.6, 30], look: V3 = [-6, 31, -60];
  return { name: "Stone bridges",
    stage: {
      camera: { at: eye, look, fov: 64 }, sun: { az: 104, el: 30, color: "#ffe4b0", power: 7, reach: 190, centre: [0, 30, -90] },
      sky: { top: "#5aa0dc", low: "#e8f0e4", glow: "#fff0cc", glowPower: 0.4, clouds: 0.36, cloudColor: "#ffffff", cloudShade: "#c4cfe0" }, ambient: { sky: "#b0cfee", ground: "#b0b070", power: 1.5 },
      air: { color: "#dbe4dc", glow: "#fff0cc", density: 0.0011, base: 0, fall: 120, start: 50, sky: 0.06 },
      water: { level: 0, shallow: "#8fdcb8", deep: "#2f9a92", ripple: 0.4, size: 300, foam: 0.3 },
      ground: { y, far: 1800, sheen: 0.4, grain: 0.6, fine: [30, 500, 0.9], wide: 0.15, beds: { colours: ["#e0b878", "#d0a464", "#ecca92", "#c09254"], thick: 3, reach: 800, from: 0.4 }, colour: (x, z) => { const g = mix(mix(hex("#7fae48"), hex("#a8c258"), n01(x / 9, z / 9, 6)), hex("#5f9440"), 0.6 * n01(x / 26, z / 26, 7)), d = Math.abs(x - river(z)); return mix(g, hex("#e4cf9c"), Math.max(smooth(17, 11, d), 0.85 * smooth(1.8, 0.8, Math.abs(x - river(z) - 21 - 3 * Math.sin(z / 14))))); } },
      grade: { exposure: 0.95, saturation: 1.12, contrast: 1.1, shadows: "#dce6f0", lights: "#fff6e0", vignette: 0.24 }, bloom: 0.8, film: { secs: 10, camera: () => ({ at: eye, look }), wind: 0.4, blow: [0.8, 0.3] },
    },
    build(s) {
      const R = rng(18);
      A.forEach((o, q) => { const m = new Mesh("solid", true), N = q < 2 ? 190 : 110, S = q < 2 ? 64 : 36, pt = (u: number, i: number): V3 => { const p = place(o, u), a = (i / S) * TAU, c = Math.cos(a), k = Math.sin(a), c1 = Math.sign(c) * Math.abs(c) ** 0.7, k1 = Math.sign(k) * Math.abs(k) ** 0.55, mid = (p.t + p.un) / 2, hh = (p.t - p.un) / 2, h = mid + k1 * hh, rg = 1 + 0.2 * (n01(u * 9, h / 22, 8 + q) - 0.5) + 0.035 * (n01(Math.floor(h / 3) * 3.1, u * 3 + (c > 0 ? 9 : 0), 9) - 0.5); return [p.mx + 0.05 * c1 * p.w, h + (k > 0.4 ? 1.4 * (n01(u * 60, c * 3, 10) - 0.5) : 0), p.mz + c1 * p.w * rg]; }, ids: number[][] = []; for (let j = 0; j <= N; j++) ids.push(Array.from({ length: S + 1 }, (_, i) => { const u = j / N, p = pt(u, i % S), U = sub(pt(Math.min(1, u + 0.002), i % S), pt(Math.max(0, u - 0.002), i % S)), W = sub(pt(u, i + 0.5), pt(u, i - 0.5)); let n = norm(cross(U, W)); const a = (i / S) * TAU, o1: V3 = [0, Math.sin(a), Math.cos(a)]; if (n[1] * o1[1] + n[2] * o1[2] < 0) n = [-n[0], -n[1], -n[2]]; return m.v(p, mix(rock(...p), tone(mix(hex("#7fa848"), hex("#a4bc58"), n01(p[0] / 6, p[2] / 6, 11)), 0.95), smooth(0.45, 0.75, n[1]) * smooth(30, 50, p[1])), n); })); for (let j = 0; j < N; j++) for (let i = 0; i < S; i++) m.quad(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]); s.add(m.done(), { tag: `bridge${q + 1}` });
        // a wood and a road on it, and houses
        if (q === 0) return; const n = [0, 40, 34, 24][q]; for (let i = 0; i < n; i++) { const u = 0.08 + 0.84 * ((i + R()) / n), p = place(o, u), e = (R() < 0.5 ? -1 : 1) * (0.3 + 0.45 * R()); if (q === 1 && Math.abs(u - 0.56) < 0.1) continue; s.model(`painted-${["oak", "beech", "cypress", "birch", "stone-pine"][i % 5]}`, i, { h: 9 + 11 * R(), detail: q === 1 ? 1 : 0 }, { x: p.mx, z: p.mz + e * p.w, y: p.t - 1.2, turn: i * 70, tag: "woods", shadow: q < 3 }); } });
      const o = A[1], H: [number, number, number][] = [[0.5, 0.45, 0], [0.54, 0.3, 1], [0.58, 0.5, 2], [0.62, 0.35, 4]]; for (const [u, e, i] of H) { const p = place(o, u); s.model("painted-timberhouse", i, { detail: 1 }, { x: p.mx, z: p.mz + e * p.w, y: p.t - 1.4, turn: -90, scale: 1.25, tag: "houses" }); }
      { const C: [number, number, number][] = []; for (let i = 0; i < 6; i++) C.push([0.3 + 0.022 * i, 0.72, i]); C.forEach(([u, e, i]) => { const p = place(o, u); folk(s, [[p.mx, p.mz + e * p.w, 5, { y: p.t - 0.6, go: true, coat: i }]], 2); }); }
      // creepers under the first, that we stand beneath
      { const m = new Mesh("foliage", true), G = ["#5f9a3c", "#86b048", "#4a7f34"].map(hex); for (let i = 0; i < 90; i++) { const u = 0.2 + 0.6 * R(), p = place(A[0], u), z = p.mz - p.w * (0.85 + 0.12 * R()), L = 5 + 17 * R() ** 2, w = 0.3 + 0.5 * R(), x = p.mx + 6 * (R() - 0.5), t = p.un + 3 + 6 * R(); let was: number[] | null = null; for (let j = 0; j <= 7; j++) { const v = j / 7, r = [-1, 1].map((e) => m.v([x + e * w * (1 - 0.7 * v) + 0.6 * Math.sin(v * 4 + i), t - L * v, z], tone(G[i % 3], 0.8 + 0.5 * R()), [0, 0.3, 1])); if (was) m.quad(was[0], was[1], r[1], r[0]); was = r; } } s.add(m.done(), { tag: "creepers" }); }
      folk(s, [[river(14) + 19.4, 14, 95, { go: true, staff: true }], [river(9) + 21.4, 9, 92, { go: true }], [river(3) + 21.0, 3, 92, { go: true }]], 1.2); herd(s, "hind", [[-30, -30, 40], [-35, -36, 120], [-27, -40, 200], [-38, -28, 300]], { scale: 1.3 });
      for (let i = 0; i < 44; i++) { const z = 10 - 210 * R(), side = R() < 0.5 ? -1 : 1, x = river(z) + side * (28 + 44 * R()); if (Math.hypot(x - eye[0], z - eye[2]) < 26) continue; plant(s, ["willow", "birch", "alder", "oak"][i % 4], i, x, z, 8 + 8 * R()); }
    },
    flows(s) { const R = rng(19), t: Tuft[] = [], f: Tuft[] = []; for (let i = 0; i < 60000 && t.length < 11000; i++) { const z = 27 - 60 * R() ** 1.4, x = river(z) + (R() < 0.5 ? -1 : 1) * (15 + 34 * R()); if (Math.hypot(x - eye[0], z - eye[2]) < 3 || Math.abs(x - river(z) - 21 - 3 * Math.sin(z / 14)) < 1.7) continue; const w = R() < 0.09; (w ? f : t).push({ p: [x, s.ground(x, z), z], slope: [0, 0], h: w ? 0.5 + 0.2 * R() : 0.25 + 0.35 * R(), c: lin3(w ? hex(["#ffffff", "#f4d048", "#e07fa8"][i % 3]) : tone(mix(hex("#7fae48"), hex("#b4c860"), R()), 1 + 0.3 * R())), plume: 0 }); }
      return [grasses(t, { blades: 8, seg: 3, wide: 0.25, seed: 1, thick: 0.018, shadow: false }), grasses(f, { blades: 5, seg: 2, wide: 0.14, seed: 2, thick: 0.03, shadow: false }), flock({ way: along([{ p: [40, 50, -40], w: 5 }, { p: [10, 46, -80], w: 7 }, { p: [-30, 50, -120], w: 7 }, { p: [-20, 60, -190], w: 7 }]), n: 40, span: 100, head: 130, speed: 9, size: 1.2, back: "#2f4a6a", belly: "#f0e8d8", floor: 5 })]; } };
}

const VIEWS: Record<string, () => View> = { holes, islands, cavern, branches, bridges };
export default (view: string): Stage => { const v = (VIEWS[view] ?? holes)(); return { name: v.name, ...v.stage, build: v.build, flows: v.flows }; };
void MODELS, void tube, void block; export type { Cast, Live };
