// The four new lands' shapes (newlands.ts), walked through as the page would: --view=coast@1500 stands 1500 m into the coast and looks along the way; coast@1500,30,14 looks 30 degrees to the right from 14 m up.
import type { Stage, V3 } from "../stage";
import { hex, mix, smooth, tone } from "../../models/mesh";
import { folk, n01, plant, rad } from "../lands";
import { LONG, NEW, type At } from "../newlands";

/** A way to try them on: it goes toward -z and wanders. */
const wayX = (s: number) => 60 * Math.sin(s / 420) + 22 * Math.sin(s / 150 + 1), wayD = (s: number) => (wayX(s + 1) - wayX(s - 1)) / 2;
export const at = (x: number, z: number, z0: number): At => { const s0 = z0 - z, k = Math.hypot(1, wayD(s0)), d = (x - wayX(s0)) / k; return { x, z: -s0, base: 0, s: Math.max(0, Math.min(LONG, s0 + d * (wayD(s0) / k))), d }; };
type Look = { ground: (h: number, sl: number, x: number, z: number, level: number, a: At) => V3; sun: { az: number; el: number }; stage: Partial<Stage> };
const LOOKS: Record<string, Look> = {
  coast: { sun: { az: 120, el: 38 }, stage: { sky: { top: "#3a86d4", low: "#d8ecf2", glow: "#fff8e4", glowPower: 0.3, clouds: 0.45, cloudColor: "#ffffff", cloudShade: "#b4c8e0" }, air: { color: "#cfe2ee", glow: "#fff6e0", density: 0.0004, base: -62, fall: 160, start: 60, sky: 0.05 }, ambient: { sky: "#b0ccf0", ground: "#c4c4a4", power: 1.5 } },
    ground: (h, sl, x, z, lv, a) => { const o = h - lv, turf = mix(hex("#7f9a50"), hex("#a8b068"), n01(x / 24, z / 24, 1)), chalk = tone(mix(hex("#f2eee2"), hex("#d8d2c2"), n01((x + z) / 5, h / 3, 2)), 0.96), sand = mix(hex("#d2b48c"), hex("#a48c78"), smooth(0.4, 0, o)); return o < 3.4 ? mix(sand, hex("#7c8468"), 0.5 * smooth(0.55, 0.7, n01(x / 9, z / 9, 3))) : mix(turf, mix(chalk, mix(hex("#5a6672"), hex("#7c868c"), n01(x / 14, h / 9, 4)), smooth(3700, 4200, a.s)), smooth(0.7, 1.1, sl)); } },
};
export default (view: string): Stage => {
  const [name, rest = "600"] = view.split("@"), [s, turn = 12, up = 7] = rest.split(",").map(Number), f = NEW[name], L = LOOKS[name], y = (x: number, z: number) => f(at(x, z, s)).h, lv = (x: number, z: number) => f(at(x, z, s)).level, X = wayX(s), a = (turn * Math.PI) / 180 - Math.atan(-wayD(s)) * -1, eye: V3 = [X, y(X, 0) + up, 0], look: V3 = [X + 60 * Math.sin(a), eye[1] - up * 0.7, -60 * Math.cos(a)], level = lv(X, 0);
  return { name: `Trial: ${name} at ${s}`, camera: { at: eye, look, fov: 62 }, sun: { ...L.sun, color: "#fff0d0", power: 6, reach: 160, centre: [X, eye[1] - 10, -60] }, sky: L.stage.sky!, ambient: L.stage.ambient!, air: L.stage.air!, water: { level, shallow: "#8fd8cc", deep: "#2f7f98", ripple: 0.4, size: 3000, grade: 2.6, foam: 0.8, breeze: 0.4 },
    ground: { y, far: 2600, fine: [10, 700, 1.4], colour: (x, z, h, sl) => L.ground(h, sl, x, z, level, at(x, z, s)) }, grade: { exposure: 0.96, saturation: 1.1, contrast: 1.1, shadows: "#d8e4ff", lights: "#fffaf0", vignette: 0.22 }, bloom: 0.7, film: { secs: 8, camera: () => ({ at: eye, look }), wind: 0.4, blow: [0.9, 0.2] },
    build(st) { folk(st, [18, 21, 46].map((q, i) => [wayX(s + q), -q, 90, { go: true, coat: i, staff: i === 0 }] as [number, number, number, object]), 1.2); void plant, void rad; } };
};
