// @ts-nocheck (runs in Node, whose types this project does not have)
// Writes the question that has the page draw a day's great things (../acts/things.look.js, wonders.ts), with where each stands and from where on the road to look.
//   npx tsx painted/sums/things.ts DAY.bin OUT.js [NAME,NAME]
import { readFileSync, writeFileSync } from "node:fs";
import { pointAt } from "../../vista/journey";
import { ground } from "../../vista/land";
import { dayOf } from "../road";
import { wonderAt } from "../wonders";
import { openDay } from "./opened";
const [file, out, only] = process.argv.slice(2), { road: R, plots } = openDay(file), THINGS = [];
for (const q of plots) {
  if (!q.as?.startsWith("mark:wonder:")) continue; const o = wonderAt(q.as.slice(12)), name = o.w.name; if (only && !only.split(",").includes(name)) continue;
  const top = ground(q.x, q.z) + 0.45 * o.m.tall, on = (b) => { const [x, z] = pointAt(R.way, R.at, Math.max(0, q.s - b)); return [x, z, ground(x, z) + 3]; }, side = Math.hypot(q.x - on(0)[0], q.z - on(0)[1]), near = on(0.5 * side);
  // (from the road some way before it, from beside it, and from between the road and it)
  const t = Math.max(0, 1 - (o.m.r * 1.25 + 9) / Math.hypot(q.x - near[0], q.z - near[1])), nx = near[0] + (q.x - near[0]) * t, nz = near[1] + (q.z - near[1]) * t;
  THINGS.push([name, Math.round(dayOf(R, q.s)), [[on(190), [q.x, q.z, top]], [near, [q.x, q.z, top]], [[nx, nz, ground(nx, nz) + 2.6], [q.x, q.z, top]]]]);
  console.log(`${name} at ${(dayOf(R, q.s) / 1000).toFixed(2)} km, ${side.toFixed(0)} m off the road, reaches ${o.m.r.toFixed(0)} m, ${o.m.tall.toFixed(0)} m high, ${o.m.pieces.length} pieces`);
}
writeFileSync(out, `const THINGS = ${JSON.stringify(THINGS)};\n${readFileSync(new URL("../acts/things.look.js", import.meta.url), "utf8")}`);
