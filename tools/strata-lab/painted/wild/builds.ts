// Everybody on four legs the artists have made, by the name the herds use, and how large the herds draw them (herds.ts, `LARGE`).
import type { Build, Kit } from "../../concept/models/beast-kit";
import { FAR_BEASTS } from "../../concept/models/painted-beasts-far";
import { GREAT_BEASTS } from "../../concept/models/painted-beasts-great";
import { TAME_BEASTS } from "../../concept/models/painted-tame";
import { WASTE_BEASTS } from "../../concept/models/painted-beasts-waste";
import { WET_BEASTS } from "../../concept/models/painted-beasts-wet";
import { HORSES } from "../../concept/models/painted-horses";
/** A young one, till the artists have made it a body of its own: long legs, a short trunk, and no horns (what is drawn as a rod through many points on its head is left out). */
export function young(b: Build): Build {
  const k = 0.8, more = b.more; let n = 0; return { ...b, trunk: b.trunk.map((q) => [q[0] * k, q[1], q[2] * 0.86, q[3] * 0.88, q[4] * 0.8, q[5]]), hind: { ...b.hind, at: [b.hind.at[0] * k, b.hind.at[1]] }, fore: { ...b.fore, at: [b.fore.at[0] * k, b.fore.at[1]] }, neck: { ...b.neck, at: [b.neck.at[0] * k, b.neck.at[1]], long: b.neck.long * 0.85 }, head: b.head.map((q) => [q[0] * 0.82, q[1], q[2], q[3], q[4], q[5]]), more: (kit: Kit) => { n++; void n; more({ ...kit, rod: (pts, ...rest) => { if (pts.length > 5) return; kit.rod(pts, ...rest); } }); } };
}
export const BUILDS: Record<string, Build> = { ...FAR_BEASTS, ...GREAT_BEASTS, ...WASTE_BEASTS, ...HORSES, ...TAME_BEASTS, ...WET_BEASTS }; BUILDS["muskox-calf"] = young(BUILDS.muskox); BUILDS["caribou-calf"] = young(BUILDS.caribou);
export const SIZE: Record<string, number> = { buffalo: 1.3, bison: 1.2, stag: 1.45, hind: 1.4, caribou: 1.4, "caribou-calf": 0.85, ibex: 1.6, camel: 1.2, oryx: 1.4, muskox: 1.3, "muskox-calf": 0.68, sheep: 1.35, goat: 1.35, cow: 1.15, elephant: 1.1, giraffe: 1.05, bear: 1.45, "bear-white": 1.45, "bear-white-cub": 1.45, wolf: 1.7, "horse-bay": 1.35, "horse-dun": 1.35, "horse-grey": 1.35, "horse-black": 1.35, bighorn: 1.5, "bighorn-ewe": 1.5 };
