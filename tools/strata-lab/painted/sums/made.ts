// @ts-nocheck (runs in Node, whose types this project does not have)
// All that the page's workers make for a day, how long that takes and a mark of it, for whoever makes them quicker: before and after the change the marks must be the same, to the last bit.
// `npx tsx sums/made.ts OUT DAY [land,isles,plants,beasts]` (OUT: a folder of worlds.mjs). The land in all its three grids every 2.3 km of the way, with the trees on it (a piece in full, none sketched); every floating island; every tree, bush, rock and flower in its three versions;
// every animal and person. (2026-12-27: the ground's height is most of the loading, and was found to take twice as long as it needs.)
import { createHash } from "node:crypto";
import { BEASTS } from "../../concept/models/painted-beasts";
import { THREE } from "../../concept/models/travellers";
import { GRIDS, TREE_KINDS } from "../../vista/common";
import { buildBand } from "../../vista/grids";
import { pointAt } from "../../vista/journey";
import { onTop, tops, worldSize } from "../../vista/land";
import { posesOf } from "../poses";
import { dayOf } from "../road";
import { site } from "../sites";
import { AUTUMN, LAND_NAMES } from "../lands";
import { LOW_NAMES } from "../low";
import { grown } from "../trees";
import { WADE } from "../wade";
import { openDay } from "./opened";
const [, , out, day, which = "land,isles,plants,beasts"] = process.argv, { road: R } = openDay(out, day);
const eat = (h, o) => { if (ArrayBuffer.isView(o)) h.update(new Uint8Array(o.buffer, o.byteOffset, o.byteLength)); else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) h.update(k), eat(h, v); else if (typeof o !== "function") h.update(String(o)); };
const nameOf = (k) => (k < 100 ? TREE_KINDS[k % AUTUMN] && k < AUTUMN + TREE_KINDS.length : LOW_NAMES[k] ?? LAND_NAMES[k]);
let h, ms, n;
const make = (f) => { const t = performance.now(), o = f(); ms += performance.now() - t; if (o) n++, eat(h, o); },
  part = (name, f) => { if (!which.split(",").includes(name)) return; (h = createHash("sha256")), (ms = n = 0), f(); console.log(name.padEnd(7), String(n).padStart(4), "made in", (ms / 1000).toFixed(1).padStart(5), "s, mark", h.digest("hex").slice(0, 16)); };
part("land", () => {
  const S = worldSize(), begins = (gi, v) => { const g = GRIDS[gi], span = g.cell * g.n, whole = g.cell * 64; return Math.floor(Math.min(S - span, Math.max(0, v - span / 2)) / whole) * whole; };
  const band = (gi, s, k) => make(() => { const f = () => buildBand(gi, k * 128, k * 128 + 128, s, gi ? [] : R.way, WADE); return gi ? onTop(f) : f(); });
  for (let km = 1, m = 0; km < dayOf(R, R.at.at(-1)) / 1000; km += 2.3) { while (dayOf(R, m) < km * 1000) m += 10; const [x, z] = pointAt(R.way, R.at, m); for (const gi of [0, 1]) { const s = { x0: begins(gi, x), z0: begins(gi, z), cell: GRIDS[gi].cell, n: GRIDS[gi].n }; band(gi, s, Math.floor((z - s.z0) / s.cell / 128)); } }
  for (let k = 0; k < GRIDS[2].n / 128; k++) band(2, { x0: 0, z0: 0, cell: S / GRIDS[2].n, n: GRIDS[2].n }, k);
});
part("isles", () => { for (let k = 0; k < tops().length; k++) make(() => site([[0, 0], [10, 0]], 7, `isle:${k}`, false, 7)); });
part("plants", () => { for (let k = 0; k < 500; k++) if (nameOf(k)) for (let lod = 0; lod < 3; lod++) make(() => grown(k, 1 + (k % 3), lod)); });
part("beasts", () => { for (const k of [...Object.keys(BEASTS), ...Object.keys(THREE), "fox", "hare", "boar"]) make(() => posesOf(k, THREE[k] ? 2 : 1)); });
