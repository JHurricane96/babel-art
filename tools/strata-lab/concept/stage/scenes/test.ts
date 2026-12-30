// A small scene that uses each part of the stage once: a start to copy from.
import type { Stage } from "../stage";
import { vnoise } from "../../../vista/common";

const y = (x: number, z: number) => (vnoise(x / 14, z / 14, 1) - 0.5) * 1.6 - 1.8 * Math.exp(-((x + 3) ** 2 + (z + 4) ** 2) / 60);
const scene: Stage = {
  name: "Test",
  camera: { at: [0, 2.2, 16], look: [0, 2.5, -6], fov: 45 },
  sun: { az: 40, el: 28, color: "#ffd9a0", power: 4.5, reach: 50, centre: [0, 0, -10] },
  sky: { top: "#4f86c6", low: "#f2d9b8", glow: "#ffcf8a", clouds: 0.5 },
  ambient: { sky: "#9fc0ea", ground: "#7a6a48", power: 1.6 },
  air: { color: "#d9d6c4", glow: "#ffe0a8", density: 0.006, fall: 30, shafts: 0.008 },
  water: { level: -1.1, shallow: "#5f8f86", deep: "#1f4a55" },
  ground: { y, colour: (x, z) => (vnoise(x / 5, z / 5, 3) > 0.55 ? "#8a9a4a" : "#6f8a3c") },
  lamps: [{ at: [4, 1.6, 3], color: "#ffb050", power: 12 }],
  build(s) {
    for (let k = 0; k < 14; k++) {
      const x = -26 + k * 4 + Math.sin(k * 7) * 2,
        z = -14 - (k % 4) * 5;
      s.model(k % 3 ? "birch" : "spruce", k, { age: 0.3 + 0.05 * (k % 9), detail: 2 }, { x, z, turn: k * 50 });
    }
    s.model("deer", 1, { sex: "stag", gait: "alert", detail: 2 }, { x: 2, z: 2, turn: 200, tag: "stag" });
    s.model("fern", 2, { detail: 2 }, { x: -4, z: 8 });
    s.model("rock", 3, { rock: "granite", size: 2, moss: 0.6, detail: 2 }, { x: -7, z: 2 });
  },
};
export default scene;
