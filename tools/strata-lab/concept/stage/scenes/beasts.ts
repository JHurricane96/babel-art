// The beasts through their strides, to look at them (../beasts.ts).
import type { Stage, V3 } from "../stage";
import { CLIPS, FLANK, STRIPES, beasts, cat, oryx, stag } from "../beasts";
const N = 12;
export default (view: string): Stage => {
  const isCat = view === "cat", isStag = view === "stag";
  return {
    name: "Beasts",
    camera: { at: [0, 4, 12], look: [0, 0.6, 0], fov: 32 },
    sun: { az: 140, el: 34, color: "#ffe9cc", power: 4.6, reach: 14, centre: [0, 0, 0] },
    sky: { top: "#5c7c98", low: "#c4ccc8" },
    ambient: { sky: "#a4b8d4", ground: "#8a7450", power: 1.7 },
    air: { color: "#b8c4c8", density: 0.0005 },
    ground: { y: () => 0, colour: () => "#8d9a84", far: 60 },
    build() {},
    flows: () => [
      beasts({ clips: CLIPS, make: isCat ? cat(2) : isStag ? stag(2) : oryx(2), tints: Array(N).fill("#ffffff"), tint: isCat ? STRIPES : FLANK(true), at: (i, t) => {
        const row = Math.floor(i / 4), col = i % 4, p: V3 = [-3.9 + 2.7 * col, 0, -2.6 + 2.6 * row];
        return { p: [p[0], row === 1 ? 0.9 * Math.sin((Math.PI * (col + 0.5)) / 4) : 0, p[2]], go: [1, 0, 0], clip: row, u: row === 1 ? (col + 0.5) / 4 : col / 4 + 0.05 + t };
      } }),
    ],
    film: { secs: 1, wind: 0.6, camera: () => ({ at: [0, 4, 12], look: [0, 0.6, 0] }) },
  };
};
