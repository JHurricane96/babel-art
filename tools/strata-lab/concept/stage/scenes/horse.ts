// The horse through its stride, to look at it (../horse.ts).
import type { Cast, Stage } from "../stage";
import type { MeshData } from "../../models/types";
import { horse } from "../horse";
import { hex, mix, type V3 } from "../../models/mesh";
const dress = (d: MeshData, c: V3, dark: V3, hair: V3): MeshData => {
  const o = Float32Array.from(d.colors);
  for (let i = 0; i < o.length; i += 3) {
    const k = d.colors[i] * 2, b = d.colors[i + 2] ? hair : mix(c, dark, d.colors[i + 1]);
    for (let j = 0; j < 3; j++) o[i + j] = b[j] * k;
  }
  return { ...d, colors: o };
};
const scene: Stage = {
  name: "Horse",
  camera: { at: [0, 2.6, 15.5], look: [0, 1.35, 0], fov: 24 },
  sun: { az: 140, el: 34, color: "#ffe2b8", power: 5.2, reach: 14, centre: [0, 0, 0] },
  sky: { top: "#5c7c98", low: "#c4ccc8" },
  ambient: { sky: "#a4b8d4", ground: "#8a7450", power: 1.7 },
  air: { color: "#b8c4c8", density: 0.0005 },
  ground: { y: () => 0, colour: () => "#a89460", far: 60 },
  build(s: Cast) {
    for (let i = 0; i < 8; i++) {
      const h = horse(i / 8, 2), at: V3 = [-4.6 + 3.05 * (i % 4), 0, i < 4 ? -3.4 : 1.2];
      for (const d of [h.body, h.hair]) s.add(dress(d, hex(i % 2 ? "#8a5030" : "#a07848"), hex("#2a201c"), hex(i % 2 ? "#241a18" : "#3a2c22")), { at, tag: "horse" });
    }
  },
};
export default scene;
