// Grass in the gusts and a few horses, small, to look at what flows (../flow.ts).
import type { Stage } from "../stage";
import { grasses, herd, type Tuft } from "../flow";
import { hex, lerp, mix, rng, type V3 } from "../../models/mesh";
import { vnoise } from "../../../vista/common";
const y = (x: number, z: number) => 1.6 * Math.sin(x / 23) * Math.cos(z / 31) + 2.5 * vnoise(x / 40 + 9, z / 40 + 9, 3);
const n01 = (x: number, z: number, k: number) => vnoise(x + 1000, z + 1000, k);
const hue = (x: number, z: number): V3 => mix(mix(hex("#a37c36"), hex("#74763a"), n01(x / 14, z / 14, 1)), hex("#9c6034"), 0.5 * n01(x / 7, z / 7, 2) ** 2);
const scene: Stage = {
  name: "Flow",
  camera: { at: [0, y(0, 0) + 2.4, 0], look: [6, 1.5, -40], fov: 42 },
  sun: { az: 118, el: 20, color: "#ffcf90", power: 5.0, reach: 60, centre: [4, 0, -28], patches: { size: 90, cover: 0.5, speed: 16, clear: [4, -20, 40] } },
  sky: { top: "#2c3a4e", low: "#8a99a4", clouds: 0.7, cloudColor: "#9aa0a8", cloudShade: "#3c4858" },
  ambient: { sky: "#8fa8cc", ground: "#8a7450", power: 1.5 },
  air: { color: "#8494a4", density: 0.0012 },
  ground: { y, colour: (x, z) => hue(x, z), far: 900, sheen: 0.6 },
  build() {},
  flows(s) {
    const R = rng(4), tufts = (n: number, r0: number, r1: number): Tuft[] => Array.from({ length: n }, () => {
      const a = lerp(-0.75, 0.75, R()) + 0.15, r = Math.sqrt(lerp(r0 * r0, r1 * r1, R())), x = Math.sin(a) * r, z = -Math.cos(a) * r, c = hue(x, z), e = 0.6, g = s.ground;
      return { p: [x, g(x, z), z] as V3, slope: [(g(x + e, z) - g(x - e, z)) / (2 * e), (g(x, z + e) - g(x, z - e)) / (2 * e)] as [number, number], h: 0.62 * (0.7 + 0.6 * n01(x / 9, z / 9, 6)), c: c.map((v) => v ** 2.2) as V3, plume: 0.5 * Math.max(0, n01(x / 11, z / 11, 5) * 1.6 - 0.7) };
    });
    return [
      grasses(tufts(4200, 1.2, 20), { blades: 16, seg: 4, wide: 0.32, seed: 1 }),
      grasses(tufts(9000, 18, 62), { blades: 9, seg: 3, wide: 0.5, seed: 2, thick: 0.02 }),
      grasses(tufts(12000, 58, 190), { blades: 6, seg: 2, wide: 1.1, seed: 3, thick: 0.03, shadow: false }),
      herd({
        coats: [["#7c4426", "#1c1412", "#1a1210"], ["#b98d56", "#2a1e18", "#2a1c14"], ["#c9c4b8", "#5a5650", "#e6e0d2"], ["#2c211d", "#14100e", "#181210"], ["#8e4a24", "#6a3418", "#d6b078"], ["#5a3322", "#1a1210", "#1a1210"]].map(([coat, dark, hair]) => ({ coat, dark, hair })),
        at: (i, t) => {
          const v = 12.5, x = -18 + 5.5 * (i % 3) + 2 * i + v * t * 0.97, z = -15 - 4.5 * i + v * t * 0.24, e = 0.7, d = [0.97, 0, 0.24];
          return { p: [x, y(x, z), z], go: [d[0], (y(x + d[0] * e, z + d[2] * e) - y(x - d[0] * e, z - d[2] * e)) / (2 * e), d[2]], up: [0, 1, 0], phase: i * 0.37 + (t * v) / 6.2 };
        },
      }),
    ];
  },
  film: { secs: 3, wind: 1, blow: [-0.86, 0.5], camera: (t) => ({ at: [0.4 * t, y(0, 0) + 2.4, 0], look: [4 + 2 * t, 1.5, -40] }) },
};
export default scene;
