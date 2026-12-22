// Only the storm, over bare land, to look at it (../storm.ts).
import type { Stage } from "../stage";
import storm from "./storm";
export default { ...storm, name: "Storm sky", water: undefined, flows: undefined, moving: undefined, ground: { y: () => 0, colour: () => "#8a7a44", far: 3000 }, build() {} } as Stage;
