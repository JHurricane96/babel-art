// @ts-nocheck (runs in Node, whose types this project does not have)
// Do the toadstools of the glowing caves stand clear of the rock, caps and all? By their own meshes against the cave's walls and roof, on a day that has the caves and with the country lying either way round.
//   LANDS=new npx tsx tools/strata-lab/painted/sums/caps.ts [20261227]
import { ground } from "../../vista/land";
import { CAVE, caveIn, caveLine, caveRoof } from "../caves";
import { glowcaps } from "../cavern";
import { placed } from "../regions";
import { madeDays, openDay } from "./opened";
const LAND = "Glowing caves", [file] = await madeDays([process.argv[2] ?? 20261227]); openDay(file);
const way = placed(LAND, 700, 0); if (!way) throw new Error("no caves on this day (LANDS=new?)");
const zero = ground(way.x, way.z) - 0.1, hand = Math.sign((way.on[0] * way.out[1] - way.on[1] * way.out[0]) * way.side); let bad = 0;
for (const [i, c] of CAVE.caps.entries()) {
  if (c.wet) continue; // (those in the lake have the whole hall over them)
  const foot = placed(LAND, c.s, c.d), y0 = ground(foot.x, foot.z) - zero, made = glowcaps(i, { h: c.h, detail: 0 }); let stuck = 0, n = 0;
  for (const side of [1, -1]) {
    const t = (c.round ?? i) * side, fx = side * Math.cos(t), fz = side * Math.sin(t);
    for (const { positions: p } of made) for (let v = 0; v < p.length; v += 3) if (p[v + 1] > 1.5) {
      const s = c.s + p[v] * fx + p[v + 2] * fz, d = c.d + (p[v] * fz - p[v + 2] * fx) * hand * side, w = placed(LAND, s, d); n++;
      if (caveIn(s, d) < 0.5 || (caveRoof(s, d, w.x, w.z)?.under ?? 99) - y0 - p[v + 1] < 0.4) stuck++;
    }
  }
  if (stuck > 0.02 * n) bad++;
  console.log(`${stuck > 0.02 * n ? "BAD " : "ok  "} toadstools at ${c.s} m, ${(c.d - caveLine(c.s)).toFixed(1)} m from the road: ${stuck} of ${n} points in the rock`);
}
process.exit(bad ? 1 : 0);
