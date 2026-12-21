// The artist's models side by side on the stage: trees in two rows (two of each), small things in front.
import type { Stage } from "../stage";

const scene: Stage = {
  name: "Models",
  camera: { at: [0, 9, 78], look: [0, 9, 0], fov: 30 },
  sun: { az: 220, el: 38, color: "#fff0d8", power: 4, reach: 75, centre: [0, 0, 10] },
  sky: { top: "#6a9cd4", low: "#dfe8ec" },
  ambient: { sky: "#b4cdf0", ground: "#8a7a58", power: 1.6 },
  air: { color: "#dfe6e6", density: 0.0008 },
  ground: { y: () => 0, colour: () => "#7a7a4a" },
  build(s) {
    ["oak", "maple", "beech", "willow", "poplar", "birch", "alder", "spruce", "fir"].forEach((n, i) => {
      const back = i >= 5,
        x = back ? (i - 6.5) * 17 : (i - 2) * 14;
      for (const k of [0, 1]) s.model(n, i * 7 + k + 1, { age: back ? 0.6 : 0.35 + 0.15 * k, crowd: 0.1, detail: 2 }, { x: x + k * 6 - 3, z: back ? -26 : 14 - k * 5, tag: n });
    });
    ["bilberry", "litter", "fern", "shrub"].forEach((n, i) => s.model(n, i + 1, { detail: 2 }, { x: -7.5 + i * 5, z: 44, tag: n }));
  },
};
export default scene;
