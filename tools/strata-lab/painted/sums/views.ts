// @ts-nocheck (runs in Node, whose types this project does not have)
// Writes the question that has the page draw a day's canyon from its best places (../acts/canyon.look.js), with what only the day's file tells: at which metre of the day each part of it lies.
//   npx tsx painted/sums/views.ts DAY.bin OUT.js ['["crossing", ["down", 1400, 2, 6, 1700, 60, -40]]']
import { readFileSync, writeFileSync } from "node:fs";
import { pointAt } from "../../vista/journey";
import { CAN } from "../lands/canyon";
import { placed } from "../regions";
import { dayOf } from "../road";
import { openDay } from "./opened";
const [file, out, want] = process.argv.slice(2), { road: R } = openDay(file), end = R.at[R.at.length - 1], pts = []; if (!placed("Great canyon", 0, 0)) throw new Error("no canyon on this day");
for (let m = 0; m < end; m += 10) pts.push([m, ...pointAt(R.way, R.at, m)]);
const KM = []; for (let s = -100; s <= 5100; s += 25) { const o = placed("Great canyon", s, 0); KM.push([s, Math.round(dayOf(R, pts.reduce((a, b) => (Math.hypot(b[1] - o.x, b[2] - o.z) < Math.hypot(a[1] - o.x, a[2] - o.z) ? b : a))[0]))]); }
writeFileSync(out, `const KM = ${JSON.stringify(KM)};\n${want ? `const WANT = ${want};\n` : ""}${readFileSync(new URL("../acts/canyon.look.js", import.meta.url), "utf8")}`);
console.log(`${CAN.great}: ${CAN.scenes.map((q) => `${q.name} ${q.at.toFixed(0)}`).join(", ")}`);
