// The animals of an ordinary day through their clips, to look at them (../wild.ts): --view=goat | hind | fox | rabbit | squirrel | lizard | fish | vulture.
import type { Stage, V3 } from "../stage";
import { beasts, type Clip, type Shape } from "../beasts";
import { FISH, LIZARD, SOARER, WILD, fish, fox, goat, hind, lizard, rabbit, squirrel, vulture } from "../wild";
const ALL: Record<string, [Clip[], (d: number) => (c: number, u: number) => Shape, number]> = { goat: [WILD, goat, 1.3], hind: [WILD, hind, 1.2], fox: [WILD, fox, 1.4], rabbit: [WILD, rabbit, 1.6], squirrel: [WILD, squirrel, 1.6], lizard: [LIZARD, lizard, 1.6], fish: [FISH, fish, 2], vulture: [SOARER, vulture, 0.9] };
export default (view = "goat"): Stage => {
  const [clips, make, size] = ALL[view], rows = Math.min(clips.length, 5), at: V3 = [0, 5.2, 13], look: V3 = [0, 0.9, 0];
  return {
    name: view, camera: { at, look, fov: 38 }, sun: { az: 140, el: 40, color: "#ffe9cc", power: 4.4, reach: 14, centre: [0, 0, 0] }, sky: { top: "#5c7c98", low: "#c4ccc8" }, ambient: { sky: "#a4b8d4", ground: "#8a7450", power: 1.7 }, air: { color: "#b8c4c8", density: 0.0005 },
    ground: { y: () => 0, colour: () => "#8d9a84", far: 60 }, build() {},
    flows: () => [beasts({ clips, make: make(2), tints: Array(rows * 5).fill("#ffffff"), sizes: Array(rows * 5).fill(size), at: (i) => { const r = Math.floor(i / 5), c = i % 5; return { p: [-6 + 3 * c, view === "fish" ? 1 : view === "vulture" ? 1.2 : 0, -5 + 2.5 * r + (rows < 3 ? 2 : 0)], go: [1, 0, 0], clip: r, u: clips[r].loop ? c / 5 : c / 4 }; } })],
    film: { secs: 1, wind: 0.5, camera: () => ({ at, look }) },
  };
};
