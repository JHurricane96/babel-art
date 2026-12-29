// A thunderstorm over open grassland, in two films (recipes/thunderstorm.md).
//   --view=real   real time, 60 s: the storm's cloud comes over us; a few drops, more of them, the far land goes, then the village, and it pours
//   --view=pass   sped up some six times, 58 s: all of it, from the darkening in the west to the light behind it
//   --view=mid    all of it at half that pace, 104 s. The owner, 2026-12-25, of the two before it: "the sped up version here isn't too bad, maybe we can use it but make it slower, but not as slow as the 'real time' one. Also when animals are
//                 running, they should run away from the storm ... In the sped up version, I suppose the storm was so fast that it seemed like the animals were running along with the storm". So they come out from under it while it is dry, and are past before a drop falls
// The owner of the first try (2026-12-25): "it's too fast"; "the rain coming from the clouds and then the screen filling with different rain, it's incoherent. There should be only 1 source of the rain"; "doesn't read as rain, it's like a curtain
// of something"; "a bit weird that the rest of the sky is so clear and there's one cloud that's bringing the rain"; "maybe you can have 1 sped up version and one real time version".
//   with -bare: without grass, people and trees, quick to draw; with -film: the storm at half the size, for films (the brushes hide it)
import type { Cast, Stage, V3 } from "../stage";
import { cloths, grasses, herd, type Live, type Tuft } from "../flow";
import { along, flock } from "../flock";
import { Yard } from "../harbour";
import { COATS, route, strike } from "./storm";
import { hex, lerp, mix, norm, rng, smooth, tone } from "../../models/mesh";
import { drops, placeIn, rainOf, rainbow, splashes, stroke, wayOf, type Squall } from "../stormbody";
import { through } from "../steps";
import { mill } from "../mill";
import { herd as beasts, n01, plant, rad, ridged, TAU } from "../lands";

const SUN = { az: 249, el: 25 }, sd: V3 = [Math.sin(SUN.az * rad) * Math.cos(SUN.el * rad), Math.sin(SUN.el * rad), -Math.cos(SUN.az * rad) * Math.cos(SUN.el * rad)], TO = 135;
const y = (x: number, z: number) => { const r = Math.hypot(x, z); return 2.2 * (n01(x / 70, z / 70, 1) - 0.5) * smooth(4, 40, r) + 0.7 * (n01(x / 19, z / 19, 2) - 0.5) + 16 * (n01(x / 330, z / 330, 3) - 0.5) * smooth(60, 400, r) - 2.6 * smooth(10, 60, r) + 2.1 * Math.exp(-(((x + 9.6) / (x > -9.6 ? 9 : 6.2)) ** 2 + ((z + 13.2) / 5) ** 2)) + 300 * smooth(4300, 6600, r) * ridged(x, z, 1 / 1900, 11, 5); };
const EYE: V3 = [0, y(0, 0) + 3.3, 0], G = [hex("#7f9a48"), hex("#a4ac58"), hex("#c2b46a"), hex("#5f8040")], hue = (x: number, z: number): V3 => mix(mix(mix(G[0], G[1], smooth(0.3, 0.7, n01(x / 26, z / 26, 4))), G[2], 0.8 * smooth(0.55, 0.8, n01(x / 9, z / 9, 5))), G[3], 0.7 * smooth(0.55, 0.8, n01(x / 60, z / 60, 6)));
const WHO = [[-11.9, -12.3, "#7a2c20", "#c63a22"], [-10.2, -13.6, "#6a5228", "#dca02c"], [-8.9, -13.1, "#2c4460", "#2f6c9c"], [-6.9, -14.2, "#38502c", "#4c7c40"]] as const;
/** The road from us to the village, and past it toward the storm. */
const ROAD = route([[26, 40], [9, 14], [2, -10], [-12, -42], [-44, -72], [-88, -92], [-140, -118], [-190, -150], [-300, -230], [-460, -330]]), road = (() => { const P = Array.from({ length: 420 }, (_, i) => ROAD(20 + i * 1.6, 0)); return (x: number, z: number) => { let d = 1e9; for (const p of P) d = Math.min(d, (p[0] - x) ** 2 + (p[1] - z) ** 2); return Math.sqrt(d); }; })();

/** All that differs between the two films. */
function run(real: boolean, mid = false) {
  const SECS = real ? 60 : mid ? 104 : 58, F = real ? (t: number) => -560 + 22 * t : mid ? through([[0, -2750, 50], [30, -1230], [46, -420], [56, 60], [66, 590], [82, 1620], [SECS, 3230, 72]]) : through([[0, -3500, 105], [27, -500], [32, 60], [41, 1050], [50, 2150], [SECS, 3250, 140]]), S: Squall = { to: TO, front: F, base: 620, top: 4300 }, rain = rainOf(3), here = (t: number) => rain.at(-F(t), 0);
  const over = (t: number) => smooth(-1500, 150, F(t)) * (1 - smooth(1700, 3000, F(t))), near = (t: number) => smooth(-4200, -900, F(t)) * (1 - smooth(1900, 3300, F(t)));
  // (where: ahead of the front line, to the side, up; those with a line are before the rain, or behind it; the others light it from inside)
  const BOLTS: { t: number; at: V3; line?: number }[] = mid ? [{ t: 11.4, at: [-420, 500, 1500] }, { t: 23.2, at: [-190, -420, 740], line: 9 }, { t: 37.5, at: [-180, 330, 740], line: 7 }, { t: 49.6, at: [-240, -260, 740], line: 3 }, { t: 62.8, at: [-900, -500, 700] }, { t: 74.4, at: [-1200, 300, 700] }, { t: 89, at: [-1500, -600, 760] }] : real ? [{ t: 14.2, at: [-225, -330, 740], line: 2.2 }, { t: 26.4, at: [-900, 160, 700] }, { t: 39.5, at: [-1050, -300, 700] }]
    : [{ t: 6.2, at: [-420, 500, 1500] }, { t: 12.8, at: [-190, -420, 740], line: 9 }, { t: 20.6, at: [-180, 330, 740], line: 7 }, { t: 27.2, at: [-240, -260, 740], line: 3 }, { t: 34.6, at: [-900, -500, 700] }, { t: 40.4, at: [-1200, 300, 700] }, { t: 48.8, at: [-1500, -600, 760] }];
  const glow = (t: number) => BOLTS.reduce((k, b) => { const s = strike(t, b.t); return s > k.power ? { at: b.at, power: s } : k; }, { at: BOLTS[0].at, power: 0 });
  const YAW = mid ? through([[0, -42, 0], [31, -41], [45, -24], [57, -13], [70, -4], [86, 46], [SECS, 98, 0]]) : real ? through([[0, -44, 0], [16, -42], [34, -36], [SECS, -31, 0]]) : through([[0, -42, 0], [20, -40], [30, -34], [37, -16], [44, 30], [50, 72], [SECS, 98, 0]]), PITCH = mid ? through([[0, 11, 0], [30, 12], [45, 10], [56, 15], [68, 14], [82, 11], [SECS, 12, 0]]) : real ? through([[0, 13, 0], [16, 13], [32, 10], [SECS, 8, 0]]) : through([[0, 11, 0], [18, 13], [27, 19], [33, 17], [41, 11], [50, 11], [SECS, 12, 0]]);
  const camera = (t: number) => { const a = YAW(t) * rad, b = PITCH(t) * rad; return { at: EYE, look: [EYE[0] + 30 * Math.sin(a) * Math.cos(b), EYE[1] + 30 * Math.sin(b), EYE[2] - 30 * Math.cos(a) * Math.cos(b)] as V3 }; };
  // a day with clouds; toward the storm the light goes, by and by
  const DAY = { top: "#6d9ac2", low: "#ccd8dc", air: "#b8c6cc" }, DARK = { top: "#56646e", low: "#dcd6c0", air: "#8c989a" }, LATE = { top: "#6f98bc", low: "#e8dcc8", air: "#c0c8c8" };
  const light = (t: number) => { const k = over(t), back = smooth(1900, 3300, F(t)), pick = (n: "top" | "low" | "air") => mix(mix(hex(DAY[n]), hex(LATE[n]), back), hex(DARK[n]), k); return { sun: lerp(0.86, 0.5, near(t)), ambient: lerp(1, 0.68, k), exposure: lerp(1, 1.3, k), top: pick("top"), low: pick("low"), air: mix(pick("air"), hex("#74848e"), 0.6 * near(t) * (1 - back)) }; };
  // the gust runs before the rain
  const wind = (t: number) => 0.35 + 0.8 * smooth(-150, 260, F(t)) * (1 - 0.55 * smooth(1300, 2300, F(t)));
  return { SECS, F, S, here, over, BOLTS, glow, camera, light, wind };
}
type Run = ReturnType<typeof run>;

const scene = (asked: string): Stage => {
  const bare = asked.includes("bare"), real = asked.includes("real"), mid = asked.includes("mid"), Q = run(real, mid), { S, SECS, glow } = Q;
  return {
    // (behind the storm: others, who graze as if nothing had been)
    ...(mid && !bare ? { moving: (s: Cast, t: number) => { if (t < 74) return; const R = rng(17); for (let i = 0; i < 9; i++) { const a = (88 + 40 * R()) * rad, d = 34 + 46 * R(), x = Math.sin(a) * d, z = -Math.cos(a) * d; s.model(`painted-${["horse-bay", "horse-dun", "horse-grey", "horse-black"][i % 4]}`, i, { detail: 2, clip: i % 4 === 1 ? "raise" : "graze", phase: (i * 0.37 + t / (7 + 2 * R())) % 1 }, { x, z, y: s.ground(x, z), turn: 360 * R(), scale: 1.1, tag: "grazing" }); } } } : {}),
    name: "Thunderstorm", camera: { ...Q.camera(0), fov: 58, far: 24000, near: 0.3 }, sun: { ...SUN, color: "#ffe4bc", power: 6, reach: 70, centre: [0, 0, -8] },
    sky: { top: "#6d9ac2", low: "#ccd8dc", glow: "#ffeccc", glowPower: 0.2, clouds: 0, body: { ...S, colours: { sun: "#f4e2c8", sky: "#8f9aa6", under: "#333a3c", haze: "#b0bac0" }, clear: 15000, flash: glow, grows: 0.01, climb: real ? 5 : mid ? 13 : 26, rain: { dark: "#454b4c", light: "#838c8a", sight: 270 }, leak: real ? [70, 0.92] : [820, 0.55], size: asked.includes("film") ? 0.5 : 1 } }, ambient: { sky: "#b2bfcc", ground: "#8c9468", power: 1.7 },
    air: { color: "#b8c6cc", glow: "#f4e6cc", density: 0.00016, base: 0, fall: 260, start: 120, sky: 0.02 },
    ground: { y, far: 7000, sheen: 0.7, grain: 0.7, wide: 3.2, colour: (x, z, h) => { const r = Math.hypot(x, z), c = tone(hue(x, z), 0.86 + 0.26 * n01(x / 3, z / 3, 7)), i = Math.floor((x * 0.9 + z * 0.4 + 40 * n01(x / 200, z / 200, 8)) / 130), j = Math.floor((z * 0.9 - x * 0.4) / 95), f = [hex("#8fa64e"), hex("#c4b45c"), hex("#6f8f44"), hex("#a9a24e")][Math.floor(n01(i * 3.7, j * 5.3, 9) * 3.99)], w = r < 520 ? road(x, z) : 99; return mix(mix(mix(c, f, 0.7 * smooth(140, 420, r)), hex("#b49a72"), 0.85 * smooth(2.3, 1.5, w)), hex("#6f86a0"), smooth(40, 190, h) * smooth(1700, 3000, r)); } },
    grade: { hues: 0.4, exposure: 0.97, saturation: 1.06, contrast: 1.1, shadows: "#dfe8f4", lights: "#fff6e8", vignette: 0.24 }, bloom: 0.7, flash: { at: (t) => glow(t).power, az: 320, el: 40, color: "#d4e2ff", power: 1.3 },
    build(s) { if (!bare) country(s); },
    flows(s) { const R = rng(31), li = (t: number) => Q.light(t).ambient * (1 + 0.6 * glow(t).power), one = { ...S, seed: 3, colour: "#a4aeb0", light: li };
      return [drops({ ...one, n: 12000, reach: 17, long: 0.7, thin: 0.7 }), drops({ ...one, n: 26000, reach: 75, long: 1.3, thin: 0.8 }), splashes({ ...one, n: 5200, reach: 30, from: EYE, y, lift: (x, z) => (road(x, z) < 1.7 ? 0 : 0.42), colour: "#aebabc" }), ...(real ? [] : [rainbow({ sun: sd, far: 420, from: EYE, power: (t) => 0.2 * (mid ? smooth(89, 98, t) : smooth(50, 55, t)) })]),
        ...Q.BOLTS.flatMap((b) => (b.line ? [stroke({ from: placeIn(S, b.t, b.at[0], b.at[1], S.base + 70), to: placeIn(S, b.t, b.at[0] + 80 * (R() - 0.5), b.at[1] + 260 * (R() - 0.5), -10), eye: EYE, wide: b.line * 0.8, seed: Math.round(b.t * 3), on: (t) => strike(t, b.t) })] : [])), ...(bare ? [] : meadow(s, Q, real, mid))]; },
    film: { secs: SECS, camera: Q.camera, light: Q.light, wind: Q.wind, blow: wayOf(S) },
  };
};
// horses that run before the rain, past us and away
const WAY = route([[-150, -470], [-118, -350], [-86, -236], [-54, -140], [-18, -74], [34, -34], [96, -20], [190, 10], [320, 60], [460, 120]]);
/** The same way from much further back, out from under the storm: they come toward us from where it is darkest, and go on away from it. */
const FROM = route([[-1500, -560], [-1150, -440], [-800, -310], [-480, -190], [-300, -118], [-215, -76], [-140, -78], [-85, -88], [-34, -80], [10, -54], [48, -26], [96, 2], [146, 62], [180, 160], [195, 310], [205, 520], [205, 900], [205, 1500]]);
function meadow(s: Cast, Q: Run, real: boolean, mid: boolean): Live[] {
  const R = rng(4), t: Tuft[] = [], f: Tuft[] = [], put = (l: Tuft[], n: number, r0: number, r1: number, h: number) => { for (let i = 0; i < n; i++) { const a = R() * TAU, r = Math.sqrt(lerp(r0 * r0, r1 * r1, R())), x = Math.sin(a) * r, z = -Math.cos(a) * r; if (WHO.some((w) => Math.hypot(w[0] - x, w[1] - z) < 0.6) || road(x, z) < 1.6) continue; l.push({ p: [x, s.ground(x, z), z], slope: [s.ground(x + 0.5, z) - s.ground(x - 0.5, z), s.ground(x, z + 0.5) - s.ground(x, z - 0.5)], h: h * (0.6 + 0.8 * n01(x / 9, z / 9, 10)), c: tone(hue(x, z), 0.9 + 0.35 * R()).map((v) => v ** 2.2) as V3, plume: 0.5 * Math.max(0, n01(x / 13, z / 10, 11) * 1.7 - 0.8) }); } }; put(t, 13000, 2.2, 30, 0.55); put(f, 26000, 28, 150, 0.62);
  const t0 = real ? 2 : 22, V = mid ? 17.5 : 13.5, PATH = mid ? FROM : WAY, runAt = (i: number, now: number) => { const lead = i / 46, q = mid ? 807 + 150 * lead + V * now : 40 + 150 * lead + 13.5 * (now - t0 + 4), r = (((i * 0.618) % 1) - 0.5) * 22 + 1.4 * Math.sin(q / 19 + i), p = PATH(Math.max(1, q), r), a = PATH(Math.max(0.2, q - 0.8), r), b = PATH(Math.max(1.8, q + 0.8), r); return { p: [p[0], y(...p) - 0.04, p[1]] as V3, go: norm([b[0] - a[0], y(...b) - y(...a), b[1] - a[1]]), up: [0, 1, 0] as V3, phase: ((i * 0.37) % 1) + (V * now) / (mid ? 7 : 6.4) }; };
  void Q; return [grasses(t, { blades: 10, seg: 3, wide: 0.32, seed: 1, thick: 0.016 }), grasses(f, { blades: 6, seg: 2, wide: 0.9, seed: 2, thick: 0.035, shadow: false }), herd({ coats: Array.from({ length: 46 }, (_, i) => ({ ...COATS[i % COATS.length], size: 0.95 + 0.12 * ((i * 0.37) % 1) })), at: runAt, near: 60 }), cloths(WHO.map((w, i) => ({ at: [w[0], y(w[0], w[1]) + 1.52, w[1]] as V3, turn: 128 - 9 * i, colour: w[3], long: 1.4, top: 0.46, hem: 1.25, seed: 0.2 + 0.2 * i }))),
    // birds that fly before it
    ...(mid ? [flock({ way: along([{ p: [-900, 150, -1000], w: 30 }, { p: [-420, 90, -470], w: 24 }, { p: [-150, 52, -190], w: 18 }, { p: [-30, 34, -66], w: 14 }, { p: [70, 40, 0], w: 14 }, { p: [260, 70, 110], w: 20 }, { p: [900, 120, 700], w: 30 }, { p: [1500, 160, 1700], w: 40 }]), n: 26, span: 110, head: 520, speed: 21, size: 1.1, back: "#2c3038", belly: "#8a9098", floor: 8 })] : []), ...(real ? [flock({ way: along([{ p: [-260, 60, -300], w: 16 }, { p: [-120, 44, -150], w: 14 }, { p: [-40, 34, -60], w: 12 }, { p: [40, 36, 0], w: 12 }, { p: [160, 50, 70], w: 14 }]), n: 46, span: 110, head: 210, speed: 15, size: 0.9, back: "#2c3038", belly: "#8a9098", floor: 8 })] : [])];
}
function country(s: Cast) {
  WHO.forEach((w, i) => s.model("walker", 1 + i, { detail: 2, gait: "stand", cloak: 0, pack: 1, lantern: 0, scarf: 0, coat: w[2], head: i === 2 ? "bare" : "hood", staff: i % 3 === 0 ? 1 : 0, look: 0.35 }, { x: w[0], z: w[1], turn: 128 - 9 * i, scale: 1.06, tag: "party" }));
  // what the rain takes, one after the other, as it comes: the village, then single trees, each nearer
  plant(s, "oak", 4, 17, -9, 11.5); plant(s, "oak", 9, 58, -74, 14); plant(s, "poplar", 2, -104, -58, 17); plant(s, "poplar", 5, -112, -52, 14); plant(s, "beech", 3, -46, -118, 13); plant(s, "birch", 6, -24, -58, 9); plant(s, "willow", 7, -128, -164, 12, { shadow: false }); plant(s, "oak", 12, -250, -300, 15, { shadow: false }); plant(s, "poplar", 8, -330, -250, 18, { shadow: false }); const R = rng(8);
  for (let i = 0; i < 70; i++) { const a = R() * TAU, r = 130 + 620 * R(), x = Math.sin(a) * r, z = -Math.cos(a) * r; if (n01(x / 120, z / 120, 12) < 0.45 || road(x, z) < 6) continue; plant(s, ["oak", "birch", "poplar", "beech"][i % 4], i, x, z, 10 + 7 * R(), { shadow: false }); }
  for (const [x, z, t, i] of [[122, -176, 200, 0], [140, -196, 160, 1], [104, -198, 240, 2], [158, -170, 180, 4], [-176, -122, 128, 3], [-196, -128, 150, 5], [-188, -160, 112, 6], [-216, -112, 170, 7], [-156, -146, 118, 8]]) s.model("painted-timberhouse", i, { detail: 1 }, { x, z, turn: t, tag: "houses", shadow: false }); s.add(mill(15), { at: [178, y(178, -140) - 0.4, -140], turn: -40, tag: "mill" }); s.add(mill(15), { at: [-236, y(-236, -168) - 0.4, -168], turn: 140, tag: "mill" }); plant(s, "beech", 6, -183, -104, 13, { shadow: false }); plant(s, "oak", 7, -210, -142, 15, { shadow: false });
  // a fence along the road; sheep that have drawn together
  { const Y = new Yard(4), w = hex("#8a7050"); let was: V3 | undefined; for (let i = 0; i < 44; i++) { const [x, z] = ROAD(66 + i * 4.2, 4.2), p: V3 = [x, y(x, z), z]; Y.pole([p[0], p[1] - 0.2, p[2]], [p[0], p[1] + 1.25, p[2]], 0.11, w); if (was) for (const h of [0.55, 1.05]) Y.pole([was[0], was[1] + h, was[2]], [p[0], p[1] + h, p[2]], 0.055, w); was = p; } s.add(Y.done(), { tag: "fence" }); }
  beasts(s, "sheep", Array.from({ length: 15 }, (_, i): [number, number, number] => [-34 + 9 * (R() + R() - 1), -62 + 6 * (R() + R() - 1), 300 + 60 * (R() - 0.5) + 0 * i]), { scale: 1.25, clip: "raise" });
}
export default scene;
