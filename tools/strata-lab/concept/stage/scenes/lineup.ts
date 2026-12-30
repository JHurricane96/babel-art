// The kit's trees side by side, two of each: a check that no two kinds, and no two of a kind, match.
import type { Stage } from "../stage";
import { KINDS, animals, tree, walker } from "../kit";

const scene: Stage = {
  name: "Line-up",
  camera: { at: [0, 7, 52], look: [0, 7.5, 0], fov: 30 },
  sun: { az: 220, el: 38, color: "#fff0d8", power: 3.8, reach: 50, centre: [0, 0, 0] },
  sky: { top: "#7aa6d8", low: "#e6ecec" },
  ambient: { sky: "#b4cdf0", ground: "#8a7a58", power: 1.7 },
  air: { color: "#dfe6e6", density: 0.0008 },
  ground: { y: () => 0, colour: () => "#9aa060" },
  build(s) {
    const names = Object.keys(KINDS);
    names.forEach((n, i) => {
      const row = Math.floor(i / 6),
        x = ((i % 6) - 2.5) * 8.4;
      s.add(tree(KINDS[n], i * 10 + 1, 45), { at: [x - 1.8, row ? 0 : 0, row ? 6 : -14], tag: n });
      s.add(tree(KINDS[n], i * 10 + 2, 45), { at: [x + 2.2, 0, row ? 8 : -11], tag: n });
    });
    ["#a8402c", "#2f5a7a", "#c89a30", "#4a6a3c"].forEach((c, i) => s.add(walker(i, { cloak: c, staff: i % 2 === 0, light: i === 1 }), { at: [-8 + i * 1.5, 0, 30], turn: 20 }));
    Object.keys(animals).forEach((a, i) => s.add(animals[a](i), { at: [0 + i * 1.6, 0, 32] }));
  },
};
export default scene;
