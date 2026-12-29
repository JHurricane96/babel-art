// What animals and people do of a sudden where they stand, large and by itself: heads thrown up and put down again, a hoe, hens that peck, a seal. To see how it is drawn out (../recipes/drawn-out.md); the walk's own way of drawing them (../flow.ts, `PULLED`), and its own numbers.
//   --view=yard (as it is without one: a farm's own), --view=wild, --view=run, --view=others (who never stand together: only to look at)
import type { Stage, V3 } from "../stage";
import { beasts, shape } from "../beasts";
import { BEASTS } from "../../models/painted-beasts";
import { CLIPS, type ClipName } from "../../models/beast-kit";
import { smooth } from "../../models/mesh";
import { vnoise } from "../../../vista/common";

const names = Object.keys(CLIPS) as ClipName[], RUN = names.indexOf("run"), GRAZE = names.indexOf("graze"), RAISE = names.indexOf("raise");
/** Kind, where, which way (degrees), size; and which of the two it does: "head": up and down, "work": what it does all day, "run": across the view. */
type One = [string, number, number, number, number, "head" | "work" | "run"];
const VIEWS: Record<string, One[]> = {
  yard: [["folk-hoe", -2.7, -0.3, 8, 1, "work"], ["folk-well", 3.9, -2.2, 178, 1, "work"], ["horse-bay", 0.5, -3.4, 14, 1, "head"], ["cow", -6.4, -4.4, -12, 1, "head"], ["sheep", 1.9, 0.5, 160, 1, "head"], ["sheep", 3.3, 1.1, 20, 0.94, "head"], ["goat", -0.3, -0.6, 200, 1, "head"], ["hen", -0.9, 1.9, 30, 1.1, "work"], ["cock", 0.5, 1.5, 165, 1.15, "work"], ["hen", 0.2, 2.6, 100, 1.05, "work"], ["hen", -2.0, 2.4, 205, 1.1, "work"]],
  wild: [["horse-bay", -3.1, -2.4, 12, 1, "head"], ["gazelle", 0.4, 0.2, 172, 1, "head"], ["stag", 3.2, -2.2, 190, 1, "head"], ["sheep", 2.6, 1.2, 20, 1, "head"], ["hen", -1.3, 2.1, 30, 1.2, "work"], ["cock", -2.4, 1.7, 160, 1.2, "work"]],
  run: [["horse-bay", 2.6, -3.6, 0, 1, "run"], ["horse-black", -1.6, -5.2, 0, 1.03, "run"], ["stag", -3.9, -0.8, 0, 1, "run"], ["gazelle", 2.4, 1.0, 0, 1, "run"], ["gazelle", -0.6, 1.9, 0, 0.94, "run"]],
  others: [["folk-hoe", -2.2, 0, 10, 1, "work"], ["folk-cutter", 0.6, -0.4, 20, 1, "work"], ["folk-tea", 2.6, 0.6, 175, 1, "work"], ["folk-well", 4.6, -1.8, 180, 1, "work"], ["hen", -0.4, 1.9, 30, 1.2, "work"], ["seal", 1.4, 2.0, 160, 1, "head"]],
};
/** Those that run do it at one speed (m/s), and one goes along beside them. */
const PACE = 8;
export default (view: string): Stage => {
  const ones = VIEWS[view.replace("-bare", "")] ?? VIEWS.yard;
  const eye = (t: number) => { const x = view.startsWith("run") ? PACE * t : 0; return { at: [0.6 + x, 1.9, 8.6] as V3, look: [0.4 + x, 0.8, 0] as V3 }; };
  return {
    name: "Sudden acts",
    camera: { ...eye(0), fov: 38 },
    sun: { az: -140, el: 38, color: "#ffe8c4", power: 5.6, reach: view.startsWith("run") ? 40 : 20, centre: [view.startsWith("run") ? 20 : 0, 0, 0] },
    sky: { top: "#6d9fd6", low: "#e6e9e2", glow: "#ffeccc", glowPower: 0.35, clouds: 0.4, cloudColor: "#fffaf0", cloudShade: "#b9c4d6" },
    ambient: { sky: "#b4c8ec", ground: "#8f9a5e", power: 1.8 },
    air: { color: "#cfdbe6", glow: "#ffe9c8", density: 0.001, base: 0, fall: 120, start: 40, sky: 0.05 },
    ground: { y: () => 0, far: 1200, wide: view.startsWith("run") ? 3 : 0, sheen: 0.4, grain: 0.7, fine: [40, 200, 4], colour: (x: number, z: number): V3 => { const a = vnoise(x / 3 + 90, z / 3 + 90, 5), b = vnoise(x / 0.7 + 90, z / 0.7 + 90, 6); return [0.55 + 0.14 * a, 0.6 + 0.1 * a + 0.05 * b, 0.32 + 0.08 * b]; } },
    grade: { exposure: 1, saturation: 1.05, contrast: 1.04, shadows: "#e6ecfa", lights: "#fff8e8", vignette: 0.15 }, bloom: 0.5,
    build() {},
    flows: () => ones.map(([kind, x, z, turn, size, does], i) => {
      const b = BEASTS[kind], a = (turn * Math.PI) / 180;
      return beasts({ clips: Object.values(CLIPS), make: (c, u) => { const p = b.pose(names[c], u, 1); return shape([p.mesh], [Array.from(p.flow)]); }, tints: ["#ffffff"], sizes: [size], front: b.front, rear: b.rear, middle: b.middle, head: b.head, wet: [3, 9], slow: [2, 8], acts: [0.7, 2.8],
        // (up in 0.8 s as the herds do it, a look, down again more slowly, a while of nothing: none of them together)
        at: (_, t) => { const T = t + i * 1.37, k = T % 4.6; if (does === "run") { const X = x + PACE * t + 0.7 * Math.sin(0.8 * t + i * 2.1); return { p: [X, 0, z] as V3, go: [1, 0, 0] as V3, clip: RUN, u: X / b.run.stride }; } return { p: [x, 0, z] as V3, go: [Math.cos(a), 0, -Math.sin(a)] as V3, ...(does === "work" ? { clip: GRAZE, u: T / 6 } : { clip: RAISE, u: smooth(0.4, 1.2, k) * (1 - smooth(2.6, 3.7, k)) }) }; } });
    }),
    film: { secs: view.startsWith("run") ? 5 : 12, camera: eye, wind: 0.3, blow: [0.9, 0.3] },
  } as unknown as Stage;
};
