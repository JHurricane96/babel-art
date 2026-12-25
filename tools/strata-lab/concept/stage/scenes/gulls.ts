// Gulls at the edge of a chalk cliff, as the walk meets them (../../painted/gulls.ts, told the same things as the walk tells it). One piece of coast and nothing else in it.
//   --view=walk   going by at 1.4 m a second, 4.6 m up: they sit, are lifted off, hang beside us, slide away
//   --view=turf   some of them near by, from one place: how they get up and are taken by the wind
//   --view=hang   three or four that hang, from the edge
//   --view=sit0, air0 (or 1, 2 ...)   one of them, large: where it sits, and where it will hang
//   --view=down   straight along the wall: those far below, and one that leaves
import type { Stage, V3 } from "../stage";
import type { Live } from "../flow";
import { lit as stageLit } from "../stage";
import { hex, mix, smooth, tone } from "../../models/mesh";
import { vnoise } from "../../../vista/common";
import type { Here } from "../../../painted/life";
import { Gulls } from "../../../painted/gulls";

const n01 = (x: number, z: number, k: number) => vnoise(x + 6000, z + 6000, k), PACE = 1.4, EYE_UP = 4.6, SECS = 34;
/** The path goes north (-z); the edge lies to its right, in bends. */
const path = (z: number) => 1.6 * Math.sin(z / 23), edge = (z: number) => 15.5 + 5 * Math.sin(z / 21 + 1.1) + 16 * smooth(-60, -110, z) - 13 * smooth(-105, -150, z) + 2.4 * (n01(1, z / 5, 3) - 0.5) + 1.2 * (n01(5, z / 1.7, 4) - 0.5);
const y = (x: number, z: number) => { const e = x - edge(z), top = 62 + 2.4 * (n01(x / 40, z / 40, 21) - 0.5) + 0.35 * (n01(x / 7, z / 7, 22) - 0.5) - 0.16 * Math.max(0, x - 6) - 0.14 * smooth(1.4, 0.4, Math.abs(x - path(z))) + 0.03 * Math.max(0, -x - 10); return e < 0 ? top : Math.max(-9, top - (top + 4) * smooth(0, 5.5, e) - 0.3 * Math.max(0, e - 6)); };
const G = [hex("#7c9a44"), hex("#a3ad55"), hex("#c2b768"), hex("#5d7f3c")], CHALK = [hex("#f2ede0"), hex("#dcd3c0"), hex("#b9b3a6")], EARTH = hex("#c9b792");
const walk = (t: number): V3 => { const z = 26 - PACE * t, x = path(z); return [x, y(x, z) + EYE_UP, z]; };
const camera = (t: number) => { const at = walk(t), yaw = 0.5 + 0.34 * smooth(9, 16, t) + 0.05 * Math.sin(t * 0.21); return { at, look: [at[0] + 20 * Math.sin(yaw), at[1] - 1.6, at[2] - 20 * Math.cos(yaw)] as V3 }; };
const turf = (_: number) => { const at: V3 = [edge(4) - 9, y(edge(4) - 9, 9) + 1.5, 11]; return { at, look: [edge(0) - 0.5, y(edge(0) - 2, 0) + 1.6, 0] as V3 }; };
const hang = (_: number) => { const at: V3 = [edge(8) - 3.4, y(edge(8) - 3.4, 8) + 1.9, 8]; return { at, look: [edge(0) + 5, at[1] + 0.9, -2] as V3 }; };
const down = (_: number) => { const at: V3 = [edge(6) - 1.4, y(edge(6) - 1.4, 6) + 2.4, 6]; return { at, look: [edge(0) + 13, at[1] - 13, -40] as V3 }; };

export const here = (t: number): Here => { const p = walk(t), c = camera(t); return { now: t, x: p[0], z: -p[2], yaw: Math.atan2(c.look[0] - p[0], -(c.look[2] - p[2])), going: PACE, way: 0, biome: 0, hour: 10, origin: { x: 0, z: 0 }, height: (x, z) => y(x, -z), crowns: () => 0, on: (d) => { const z = p[2] - d; return [path(z), -z]; } }; };
/** They are put there two seconds before the film begins, some 34 m on. */
function birds(): Live {
  const g = new Gulls(11, stageLit); let at = 1e9;
  return { meshes: [g.mesh], tick(t) { if (t < at - 1e-6 || at > 1e8) { g.clear(-9); (g as unknown as { no: number }).no = 0; at = -2; } while (at < t - 1e-6) { at = Math.min(t, at + 1 / 30); g.step(here(at), 45, 5, 6, true); } } };
}
/** One of them, large, from where someone on the turf would stand, or a little nearer. */
const one = (view: string) => { type At = { getX(i: number): number; getY(i: number): number; getZ(i: number): number }; const g = new Gulls(11, stageLit), { a, b } = g as unknown as { a: At; b: At }; g.clear(-9); for (let t = -2; t < -1; t += 1 / 30) g.step(here(t), 45, 5, 6, true); const o = g.u.base.value, i = parseInt(view.slice(3)) || 0, q = view.startsWith("sit") ? a : b, p: V3 = [o.x + q.getX(i), o.y + q.getY(i) + (view.startsWith("sit") ? 0.35 : 0.1), o.z + q.getZ(i)], at: V3 = [p[0] - 6.5, p[1] + 0.9, p[2] + 5.5]; return (_: number) => ({ at, look: p }); };
export default (view: string): Stage => ({
  name: "Gulls at the edge", camera: /^(sit|air)\d/.test(view) ? { ...one(view)(0), fov: view.startsWith("sit") ? (view.endsWith("w") ? 32 : 17) : 26 } : view === "turf" ? { ...turf(0), fov: 30 } : view === "hang" ? { ...hang(0), fov: 40 } : view === "down" ? { ...down(0), fov: 45 } : { ...camera(8), fov: 45 },
  sun: { az: 38, el: 34, color: "#fff0d2", power: 6, reach: 70, centre: [8, 58, -6] },
  sky: { top: "#5d95cf", low: "#e3e9e6", glow: "#fff2d8", glowPower: 0.35, clouds: 0.45, cloudColor: "#fffdf6", cloudShade: "#b9c6d8" },
  ambient: { sky: "#b4ccee", ground: "#a8a37a", power: 2 },
  air: { color: "#cfdfe8", glow: "#fff0d8", density: 0.0007, base: 0, fall: 160, start: 60, sky: 0.05 },
  water: { level: 0, shallow: "#5fb0a6", deep: "#1f5f78", ripple: 0.6, foam: 0.6, size: 5200 },
  ground: { y, far: 2600, sheen: 0.5, grain: 0.7, fine: [90, 760, 4],
    colour: (x, z, h) => { const e = x - edge(z), g = mix(mix(tone(G[0], 0.9 + 0.3 * n01(x / 2, z / 2, 31)), G[1], smooth(0.35, 0.7, n01(x / 14, z / 14, 28))), G[2], 0.6 * smooth(0.55, 0.8, n01(x / 5, z / 5, 29))), p = mix(g, EARTH, smooth(1.1, 0.5, Math.abs(x - path(z)) + 0.6 * (n01(x, z, 32) - 0.5))); if (e < -0.4) return p; const band = 0.5 + 0.5 * Math.sin(h * 0.9 + 2 * n01(x / 9, z / 9, 40)); return mix(mix(CHALK[0], CHALK[1], band), CHALK[2], 0.6 * smooth(0.6, 0.85, n01(x / 3 + z / 3, h / 9, 41))); } },
  grade: { exposure: 1, saturation: 1.08, contrast: 1.04, shadows: "#e6ecfa", lights: "#fff8e8", vignette: 0.2 }, bloom: 0.6,
  build() {},
  flows: () => [birds()],
  film: { secs: SECS, camera: /^(sit|air)\d/.test(view) ? one(view) : view === "turf" ? turf : view === "hang" ? hang : view === "down" ? down : camera, wind: 0.5, blow: [-0.9, 0.3] },
});
