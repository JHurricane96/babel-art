// The artist's village models side by side on the stage: houses behind, boats and quay things in front.
import type { Stage } from "../stage";

const scene: Stage = {
  name: "Village models",
  camera: { at: [0, 11, 46], look: [0, 3, 0], fov: 34 },
  sun: { az: 108, el: 35, color: "#fff0d2", power: 5.4, reach: 40, centre: [0, 0, 6] },
  sky: { top: "#1560ae", low: "#a9d4ec" },
  ambient: { sky: "#a4c8ee", ground: "#6c6a58", power: 1.6 },
  air: { color: "#b8d6e8", density: 0.0009 },
  ground: { y: () => 0, colour: () => "#8a8a70" },
  build(s) {
    [["cottage", "slate"], ["netloft", "shingle"], ["stilt", "shingle"], ["inn", "tile"]].forEach(([shape, roof], i) => s.model("house", i + 3, { shape, roof, detail: 2, lit: 0 }, { x: (i - 1.5) * 13, z: -4, turn: -62, tag: shape }));
    s.model("boat", 2, { kind: "lugger", sail: "set", detail: 2 }, { x: -11, z: 14, turn: -30, tag: "lugger" });
    s.model("boat", 4, { kind: "skiff", detail: 2 }, { x: 1, z: 17, turn: -30, tag: "skiff" });
    s.model("boat", 5, { kind: "punt", detail: 2 }, { x: 9, z: 16, turn: -30, tag: "punt" });
    ["netrack", "washing"].forEach((n, i) => s.model(n, 3 + i, { detail: 2 }, { x: -6 + i * 8, z: 24, tag: n }));
    ["crates", "barrel", "creels"].forEach((n, i) => s.model(n, 3 + i, { detail: 2 }, { x: 7 + i * 3, z: 24, tag: n }));
  },
};
export default scene;
