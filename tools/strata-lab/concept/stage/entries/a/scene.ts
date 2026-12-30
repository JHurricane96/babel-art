// The strider comes to drink: a flat wood at first light.
import type { Stage } from "../../stage";
import { build } from "./build";
import { LEVEL, colour, y } from "./land";

const scene: Stage = {
  name: "The strider",
  camera: { at: [0, 2.6, -1], look: [0, 4.28, -24], fov: 38 },
  sun: { az: -7, el: 21, color: "#ffd08a", power: 6.8, reach: 46, centre: [0, 0, -28] },
  fills: [{ az: 205, el: 38, color: "#cfdcea", power: 1.25 }],
  sky: { top: "#ffb3c4", low: "#ffdca0", glow: "#ffcf80", glowPower: 0.22, clouds: 0, cloudColor: "#fff3da", cloudShade: "#e9cfae" },
  ambient: { sky: "#a9c4d2", ground: "#66685a", power: 1.45 },
  air: { color: "#a5c8cc", glow: "#ffdca2", density: 0.0135, fall: 14, start: 20, shafts: 0.013, spread: 0.02, skyAir: 70, skyLit: 0.3, focus: 13 },
  water: { level: LEVEL, shallow: "#6f8f6a", deep: "#1c4a4a", ripple: 0.22, foam: 0.15, size: 200 },
  ground: { y, colour, grain: 0.9, far: 400 },
  lamps: [
    { at: [-1.9, 0.9, -21.0], color: "#ffb050", power: 4.5, reach: 9 }, // the child's lantern
    { at: [-8.6, 1.6, -25.2], color: "#ffa845", power: 12, reach: 14 }, // the door
    { at: [-7.0, 6.2, -24.6], color: "#ffb455", power: 5, reach: 8 }, // the hut
    { at: [5.0, 0.9, -32.4], color: "#ffb050", power: 6, reach: 9 }, // the boat
    { at: [-2.6, 1.3, -11.9], color: "#ffe0a0", power: 1.4, reach: 4 }, // the small folk
    { at: [8.9, 0.6, -14.8], color: "#8fe8d8", power: 1.0, reach: 4 }, // the blue toadstools
  ],
  bloom: 0.8,
  ao: 1.15,
  grade: { exposure: 1.0, contrast: 1.18, saturation: 1.09, shadows: "#e2ecff", lights: "#fffaf3", vignette: 0.13 },
  build,
};
export default scene;
