// A whole thunderstorm (the owner, 2026-12-24, of the one on the page: "It covers a part of the sky, the clouds themselves are animated but they're just ripples and don't actually move, and there's a weird gradient with the white clouds. It looks obviously wrong and it's hard to tell what's happening").
// Open grassland, seen by whoever stands there and turns with the storm: it builds in the north-west, white in the sun; its shadow comes over the land; the shelf rolls over us and it is dark; rain; then light comes in under its back, and it goes off to the south-east with a bow in its rain.
// (Hurried: what takes a quarter of an hour takes half a minute.) North is -z.   --view=bare  without grass, people and trees: quick to draw;  --view=film  the storm at half the size, for films (the brushes hide it)
import type { Cast, Stage, V3 } from "../stage";
import { cloths, grasses, herd, type Live, type Tuft } from "../flow";
import { N as HORSES, COATS, route, strike } from "./storm";
import { hex, lerp, mix, norm, rng, smooth, tone } from "../../models/mesh";
import { downpour, placeIn, rainWalls, rainbow, stroke, wayOf, type Squall } from "../stormbody";
import { through } from "../steps";
import { mill } from "../mill";
import { n01, plant, rad, ridged, TAU } from "../lands";

const SECS = 34, F = through([[0, -8200, 420], [6, -5300], [11.5, -2200], [15, -520], [19, 760], [24, 2500], [29, 4700], [SECS, 7100, 480]]), S: Squall = { to: 135, front: F, base: 620, top: 4300 }, DEEP = 3000, SUN = { az: 249, el: 25 }, sd: V3 = [Math.sin(SUN.az * rad) * Math.cos(SUN.el * rad), Math.sin(SUN.el * rad), -Math.cos(SUN.az * rad) * Math.cos(SUN.el * rad)];
const y = (x: number, z: number) => { const r = Math.hypot(x, z); return 2.2 * (n01(x / 70, z / 70, 1) - 0.5) * smooth(4, 40, r) + 0.7 * (n01(x / 19, z / 19, 2) - 0.5) + 16 * (n01(x / 330, z / 330, 3) - 0.5) * smooth(60, 400, r) - 2.6 * smooth(10, 60, r) + 2.1 * Math.exp(-(((x + 9.6) / (x > -9.6 ? 9 : 6.2)) ** 2 + ((z + 13.2) / 5) ** 2)) + 230 * smooth(1700, 4200, r) * ridged(x, z, 1 / 1900, 11, 5); };
const EYE: V3 = [0, y(0, 0) + 3.3, 0], G = [hex("#7f9a48"), hex("#a4ac58"), hex("#c2b46a"), hex("#5f8040")], hue = (x: number, z: number): V3 => mix(mix(mix(G[0], G[1], smooth(0.3, 0.7, n01(x / 26, z / 26, 4))), G[2], 0.8 * smooth(0.55, 0.8, n01(x / 9, z / 9, 5))), G[3], 0.7 * smooth(0.55, 0.8, n01(x / 60, z / 60, 6)));
/** How much of the storm is over us (0 to 1), and how hard it rains here. */
const over = (t: number) => smooth(-700, 350, F(t)) * (1 - smooth(DEEP - 900, DEEP + 500, F(t))), wet = (t: number) => smooth(350, 760, F(t)) * (1 - smooth(1900, 2700, F(t)));
const BOLTS: { t: number; at: V3 }[] = [{ t: 2.6, at: [-900, -400, 2300] }, { t: 5.4, at: [-700, -900, 1900] }, { t: 8.3, at: [-600, -1300, 760] }, { t: 10.9, at: [-500, 500, 760] }, { t: 14.7, at: [-900, -520, 760] }, { t: 17.4, at: [-1500, -900, 760] }, { t: 20.6, at: [-1300, -1500, 760] }, { t: 25.6, at: [-700, -1500, 1300] }], glow = (t: number) => BOLTS.reduce((k, b) => { const s = strike(t, b.t); return s > k.power ? { at: b.at, power: s } : k; }, { at: BOLTS[0].at, power: 0 });
const YAW = through([[0, -44, 0], [6, -42], [11, -36], [15, -20], [19, 14], [24, 62], [29, 96], [SECS, 104, 0]]), PITCH = through([[0, 11, 0], [6, 13], [11, 18], [15, 24], [19, 20], [24, 14], [29, 12], [SECS, 11, 0]]);
const camera = (t: number) => { const a = YAW(t) * rad, b = PITCH(t) * rad; return { at: EYE, look: [EYE[0] + 30 * Math.sin(a) * Math.cos(b), EYE[1] + 30 * Math.sin(b), EYE[2] - 30 * Math.cos(a) * Math.cos(b)] as V3 }; };
const WHO = [[-11.9, -12.3, "#7a2c20", "#c63a22"], [-10.2, -13.6, "#6a5228", "#dca02c"], [-8.9, -13.1, "#2c4460", "#2f6c9c"], [-6.9, -14.2, "#38502c", "#4c7c40"]] as const;
// horses that run before it, past us and away
const WAY = route([[-150, -470], [-118, -350], [-86, -236], [-54, -140], [-18, -74], [34, -34], [96, -20], [190, 10], [320, 60], [460, 120]]), SP = 1 / 1, runAt = (i: number, t: number) => { const lead = i / 46, s = 40 + 150 * lead + 13.5 * t * SP, r = (((i * 0.618) % 1) - 0.5) * 22 + 1.4 * Math.sin(s / 19 + i), p = WAY(s, r), a = WAY(s - 0.8, r), b = WAY(s + 0.8, r); return { p: [p[0], y(...p) - 0.04, p[1]] as V3, go: norm([b[0] - a[0], y(...b) - y(...a), b[1] - a[1]]), up: [0, 1, 0] as V3, phase: ((i * 0.37) % 1) + (13.5 * t) / 6.4 }; };

const DAY = { top: "#3f86cc", low: "#cfe2ea", air: "#c0d2dc" }, DARK = { top: "#46586a", low: "#aab4a4", air: "#7f8d8c" }, LATE = { top: "#4a86c4", low: "#f0dcc0", air: "#c8cfd0" };
const light = (t: number) => { const k = over(t), back = smooth(DEEP - 300, DEEP + 1100, F(t)), pick = (n: "top" | "low" | "air") => mix(mix(hex(DAY[n]), hex(LATE[n]), back), hex(DARK[n]), k); return { ambient: lerp(1, 0.42, k), exposure: lerp(1, 1.14, k), top: pick("top"), low: pick("low"), air: mix(pick("air"), hex("#6f8292"), 0.85 * smooth(-7000, -2200, F(t)) * (1 - smooth(500, 2600, F(t)))), thick: 1 + 7 * wet(t), veil: 0.02 + 0.3 * wet(t) }; };

const scene = (asked: string): Stage => {
  const bare = asked.includes("bare");
  return {
    name: "Thunderstorm", camera: { ...camera(0), fov: 58, far: 24000, near: 0.3 }, sun: { ...SUN, color: "#ffe0b0", power: 6.4, reach: 70, centre: [0, 0, -8] },
    sky: { top: DAY.top, low: DAY.low, glow: "#ffe8c4", glowPower: 0.25, clouds: 0, body: { ...S, colours: { sun: "#ffe6c4", sky: "#8fa6c6", under: "#2c3a44", haze: "#b4c8d4" }, clear: 21000, flash: glow, grows: 13, size: asked.includes("film") ? 0.5 : 1 } }, ambient: { sky: "#a4bfe4", ground: "#8f9a68", power: 1.75 },
    air: { color: DAY.air, glow: "#ffe9c8", density: 0.00011, base: 0, fall: 260, start: 120, sky: 0.02 },
    ground: { y, far: 7000, sheen: 0.7, grain: 0.7, wide: 3.2, colour: (x, z, h) => { const r = Math.hypot(x, z), c = tone(hue(x, z), 0.86 + 0.26 * n01(x / 3, z / 3, 7)), i = Math.floor((x * 0.9 + z * 0.4 + 40 * n01(x / 200, z / 200, 8)) / 130), j = Math.floor((z * 0.9 - x * 0.4) / 95), f = [hex("#8fa64e"), hex("#c4b45c"), hex("#6f8f44"), hex("#a9a24e")][Math.floor(n01(i * 3.7, j * 5.3, 9) * 3.99)]; return mix(mix(c, f, 0.7 * smooth(140, 420, r)), hex("#6f86a0"), smooth(40, 190, h) * smooth(1700, 3000, r)); } },
    grade: { exposure: 0.96, saturation: 1.12, contrast: 1.1, shadows: "#dfe8fb", lights: "#fff6e4", vignette: 0.24 }, bloom: 0.75, flash: { at: (t) => glow(t).power, az: 320, el: 40, color: "#d4e2ff", power: 1.3 },
    build(s) { if (!bare) country(s); },
    flows(s) { const R = rng(31); return [rainWalls({ ...S, at1: [-700, -1200, -1750, -2300, -2900], wide: 3400, colour: "#46545e", bright: "#8fa0a6", strength: 0.75 }), downpour({ n: 15000, reach: 26, colour: "#c4d2d8", blow: [5, 5], how: wet }), rainbow({ sun: sd, far: 1500, from: EYE, power: (t) => 0.34 * smooth(24.5, 28, t) }),
      ...BOLTS.slice(2, 7).map((b, i) => stroke({ from: placeIn(S, b.t, b.at[0], b.at[1], S.base + 70), to: placeIn(S, b.t, b.at[0] + 80 * (R() - 0.5), b.at[1] + 260 * (R() - 0.5), -10), eye: EYE, wide: [9, 8, 4.4, 5.4, 5][i], seed: [5, 11, 21, 8, 14][i], on: (t) => strike(t, b.t) })), ...(bare ? [] : meadow(s))]; },
    film: { secs: SECS, camera, light, wind: (t) => 0.35 + 0.75 * smooth(11.5, 14.5, t) * (1 - 0.6 * smooth(19, 26, t)), blow: wayOf(S) },
  };
};
function meadow(s: Cast): Live[] {
  const R = rng(4), t: Tuft[] = [], f: Tuft[] = [], put = (l: Tuft[], n: number, r0: number, r1: number, h: number) => { for (let i = 0; i < n; i++) { const a = R() * TAU, r = Math.sqrt(lerp(r0 * r0, r1 * r1, R())), x = Math.sin(a) * r, z = -Math.cos(a) * r; if (WHO.some((w) => Math.hypot(w[0] - x, w[1] - z) < 0.6)) continue; l.push({ p: [x, s.ground(x, z), z], slope: [(s.ground(x + 0.5, z) - s.ground(x - 0.5, z)), (s.ground(x, z + 0.5) - s.ground(x, z - 0.5))], h: h * (0.6 + 0.8 * n01(x / 9, z / 9, 10)), c: tone(hue(x, z), 0.9 + 0.35 * R()).map((v) => v ** 2.2) as V3, plume: 0.5 * Math.max(0, n01(x / 13, z / 10, 11) * 1.7 - 0.8) }); } }; put(t, 13000, 2.2, 30, 0.55); put(f, 26000, 28, 150, 0.62);
  return [grasses(t, { blades: 10, seg: 3, wide: 0.32, seed: 1, thick: 0.016 }), grasses(f, { blades: 6, seg: 2, wide: 0.9, seed: 2, thick: 0.035, shadow: false }), herd({ coats: Array.from({ length: 46 }, (_, i) => ({ ...COATS[i % COATS.length], size: 0.95 + 0.12 * ((i * 0.37) % 1) })), at: runAt, near: 60 }), cloths(WHO.map((w, i) => ({ at: [w[0], y(w[0], w[1]) + 1.52, w[1]] as V3, turn: 128 - 9 * i, colour: w[3], long: 1.4, top: 0.46, hem: 1.25, seed: 0.2 + 0.2 * i })))];
}
function country(s: Cast) {
  WHO.forEach((w, i) => s.model("walker", 1 + i, { detail: 2, gait: "stand", cloak: 0, pack: 1, lantern: 0, scarf: 0, coat: w[2], head: i === 2 ? "bare" : "hood", staff: i % 3 === 0 ? 1 : 0, look: 0.35 }, { x: w[0], z: w[1], turn: 128 - 9 * i, scale: 1.06, tag: "party" }));
  plant(s, "oak", 4, 17, -9, 11.5); plant(s, "oak", 9, 58, -74, 14); plant(s, "poplar", 2, -104, -58, 17); plant(s, "poplar", 5, -112, -52, 14); const R = rng(8);
  for (let i = 0; i < 70; i++) { const a = R() * TAU, r = 130 + 620 * R(), x = Math.sin(a) * r, z = -Math.cos(a) * r; if (n01(x / 120, z / 120, 12) < 0.45) continue; plant(s, ["oak", "birch", "poplar", "beech"][i % 4], i, x, z, 10 + 7 * R(), { shadow: false }); }
  const H: [number, number, number, number][] = [[122, -176, 200, 0], [140, -196, 160, 1], [104, -198, 240, 2], [158, -170, 180, 4]]; for (const [x, z, t, i] of H) s.model("painted-timberhouse", i, { detail: 1 }, { x, z, turn: t, tag: "houses", shadow: false }); s.add(mill(15), { at: [178, y(178, -140) - 0.4, -140], turn: -40, tag: "mill" }); for (const [x, z, t, i] of [[-176, -122, 128, 3], [-196, -128, 150, 5], [-188, -148, 112, 6], [-216, -112, 170, 7], [-160, -142, 118, 8]]) s.model("painted-timberhouse", i, { detail: 1 }, { x, z, turn: t, tag: "houses", shadow: false }); plant(s, "beech", 6, -183, -110, 13, { shadow: false }); plant(s, "oak", 7, -206, -138, 15, { shadow: false });
}
void HORSES;
export default scene;
