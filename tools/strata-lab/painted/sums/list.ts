// @ts-nocheck (runs in Node, whose types this project does not have)
// What there is to see on a day, by kilometre: its countries, the great thing of each, what the lands laid out anew hold, and the animals' scenes. For the cards on the board, and for whoever tests.
//   npx tsx painted/sums/list.ts DAY.bin [--scenes=great|middle|small|all]
import { pointAt } from "../../vista/journey";
import { biomeAt } from "../../vista/land";
import { REGIONS, placed, regionOf } from "../regions";
import { dayOf } from "../road";
import { CAN } from "../lands/canyon";
import { FLOOD } from "../lands/flood";
import { MOOR } from "../lands/moor";
import { CAVE } from "../caves";
import { openDay } from "./opened";
const file = process.argv[2], want = process.argv.find((a) => a.startsWith("--scenes="))?.slice(9) ?? "great", D = openDay(file), R = D.road, end = R.at[R.at.length - 1], km = (s) => (dayOf(R, s) / 1000).toFixed(1), pts = [], out = [];
for (let s = 0; s < end; s += 20) pts.push([s, ...pointAt(R.way, R.at, s)]);
const near = (x, z) => pts.reduce((a, b) => (Math.hypot(b[1] - x, b[2] - z) < Math.hypot(a[1] - x, a[2] - z) ? b : a))[0], at = (land, s, d = 0) => { const o = placed(land, s, d); return o && near(o.x, o.z); };
let was = ""; for (const [s, x, z] of pts) { const n = REGIONS[regionOf(biomeAt(x, z))]?.name ?? "?"; if (n !== was) out.push([s, `== ${n}`]); was = n; }
for (const q of D.plots) if (q.as?.startsWith("mark:wonder:")) out.push([q.s, `great thing: ${q.as.split(":")[2]}`]);
const add = (land, l) => { for (const [s, d, what] of l) { const m = at(land, s, d); if (m !== undefined) out.push([m, `${land}: ${what}`]); } };
if (placed("Great canyon", 0, 0)) add("Great canyon", CAN.scenes.map((q) => [q.at, 0, q.name === CAN.great ? q.name.toUpperCase() : q.name]));
if (placed("Misty moor", 0, 0)) add("Misty moor", [...["castle", "ring", "tarn", "tor"].filter((k) => MOOR[k]).map((k) => [MOOR[k].s, 0, k === MOOR.great ? k.toUpperCase() : k]), ...MOOR.bogs.map((b) => [b[0], 0, "bog"]), ...MOOR.brooks.map((b) => [b, 0, "brook"])]);
if (placed("Flooded forest", 0, 0)) add("Flooded forest", [[FLOOD.village[0], 0, "village"], ...FLOOD.stairs.map((q) => [q.s, 0, "drowned stair"]), ...FLOOD.over.map((o) => [o[0], 0, "under the trees"])]);
if (placed("Glowing caves", 0, 0)) add("Glowing caves", [[CAVE.mouth, 0, "in"], [CAVE.mid, 0, `hall (${CAVE.kind ?? ""})`], [CAVE.out, 0, "out"]]);
const size = {}; for (const q of D.scenes ?? []) { size[q.size] = (size[q.size] ?? 0) + 1; if (want === "all" || q.size === want) out.push([q.s, `scene (${q.size}): ${q.scene}, ${q.cast.map(([k, n]) => `${n} ${k}`).join(" and ")}, ${Math.round(Math.hypot(...((p) => [p[0] - q.x, p[1] - q.z])(pointAt(R.way, R.at, q.s))))} m off, ${q.ends}${q.stop ? ", they stop" : ""}`]); }
for (const w of D.life?.weather ?? []) out.push([w.s[0], `weather: ${w.is}, to ${km(w.s[1])} km`]);
out.sort((a, b) => a[0] - b[0]); console.log(`${file.slice(-12, -4)}, ${(end / 1000).toFixed(1)} km of road; scenes ${JSON.stringify(size)}\n${out.map(([s, t]) => `${km(s).padStart(5)} km  ${t}`).join("\n")}`);
