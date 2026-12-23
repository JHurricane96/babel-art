// The artist's models side by side on the stage: broadleaves in autumn (two of each), the rest behind, small things in front.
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
    // In front, the broadleaves turning; behind, the rest in summer.
    ["oak", "maple", "beech", "rowan", "birch", "larch"].forEach((n, i) => {
      for (const k of [0, 1]) s.model(n, i * 7 + k + 1, { age: 0.35 + 0.15 * k, crowd: 0.1, detail: 2, season: "autumn" }, { x: (i - 2.5) * 11 + k * 5 - 2.5, z: 12 - k * 6, tag: n });
    });
    s.model("ancient-oak", 3, { detail: 2 }, { x: 0, z: -34, turn: 270, tag: "ancient oak" });
    ["pine", "willow", "poplar", "fir"].forEach((n, i) => s.model(n, i + 40, { age: 0.6, crowd: 0.1, detail: 2 }, { x: [-38, -22, 24, 38][i], z: -32, tag: n }));
    ["bilberry", "litter", "fern", "shrub"].forEach((n, i) => s.model(n, i + 1, { detail: 2 }, { x: -7.5 + i * 5, z: 44, tag: n }));
  },
};
export default scene;
