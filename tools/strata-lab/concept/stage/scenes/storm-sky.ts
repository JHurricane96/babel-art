// Only the storm, over bare land, to look at it (../storm.ts). --view=AZ:LOOSE looks at it from another side (degrees), its towers
// broken up by so much (`Storm.loose`).
import type { Stage } from "../stage";
import storm from "./storm";
export default (view = ""): Stage => {
  const [az, loose] = view ? view.split(":").map(Number) : [-7, 0], a = (az * Math.PI) / 180, s = storm.sky.storm!;
  return { ...storm, name: "Storm sky", water: undefined, flows: undefined, moving: undefined, ground: { y: () => 0, colour: () => "#8a7a44", far: 3000 }, build() {},
    camera: { at: [0, 4, 0], look: [60 * Math.sin(a), 14, -60 * Math.cos(a)], fov: 50 },
    sky: { ...storm.sky, storm: { ...s, az, loose: loose || 0, lit: { az: az + 129, el: 22 }, view: { az, wide: 116, low: -2, high: 50 } } }, film: { ...storm.film!, camera: () => ({ at: [0, 4, 0], look: [60 * Math.sin(a), 14, -60 * Math.cos(a)] }) } } as Stage;
};
