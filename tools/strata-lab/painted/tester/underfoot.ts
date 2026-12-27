// @ts-nocheck (runs in Node, whose types this project does not have)
// Which country's ground lies under the way and beside it, every so many metres, from the land alone: where a sand begins and ends, and whether its edge is a ruled line.
//   [LANDS=new] npx tsx tools/strata-lab/painted/tester/underfoot.ts DAY FROM_KM TO_KM [step m: 100] [to each side, m: 60]
// A letter per 10 m from left to right (| is the way itself); capitals are rock, small letters are ground, ~ is water. The letters are told below.
import { BIOMES } from "../../../../engine/strata/biomes";
import { KIND } from "../../vista/common";
import { pointAt } from "../../vista/journey";
import { G, biomeAt, ground, groundKind } from "../../vista/land";
import { metreOf } from "../road";
import { madeDays, openDay } from "../sums/opened";
const [day, a, b, step = 100, side = 60] = process.argv.slice(2).map(Number), names = new Map();
const { road: R } = openDay((await madeDays([day]))[0]);
for (let km = a * 1000; km <= b * 1000; km += step) {
  const m = metreOf(R, km), [x, z] = pointAt(R.way, R.at, m), [x1, z1] = pointAt(R.way, R.at, m + 4), l = Math.hypot(x1 - x, z1 - z) || 1, rx = (z1 - z) / l, rz = -(x1 - x) / l;
  let row = "";
  for (let d = -side; d <= side; d += 10) {
    const px = x + rx * d, pz = z + rz * d, h = ground(px, pz), slope = Math.hypot(ground(px + 1, pz) - ground(px - 1, pz), ground(px, pz + 1) - ground(px, pz - 1)) / 2, bi = biomeAt(px, pz), k = groundKind(px, pz, h, slope, bi)[0], key = `${BIOMES[bi]?.name ?? "?"}${k === KIND.SAND ? ", sand" : ""}`;
    if (!names.has(key)) names.set(key, "abcdefghijklmnopqrstuvwxyz"[names.size] ?? "?");
    if (d === 0) row += "|";
    row += G.level > h ? "~" : k === KIND.ROCK ? names.get(key).toUpperCase() : names.get(key);
  }
  console.log((km / 1000).toFixed(2), row, ground(x, z).toFixed(1));
}
for (const [n, c] of names) console.log(c, n);
