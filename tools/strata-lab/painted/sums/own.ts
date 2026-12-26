// @ts-nocheck (runs in Node, whose types this project does not have)
// Does a country that is laid along the way (pass, caves, islands, canyon, moor, forest in the water, cliffs) keep the land under its own road? By arithmetic, no page, as far as one can walk. (On 27 December 2026 the giant forest took 900 m out of the middle of the
// pass, for the way came back 2.5 km off: the road fell 170 m into a gorge there and rose again. `walk.mjs steep` sees the wall, this one why.)
//   npx tsx tools/strata-lab/painted/sums/own.ts 20261227 [20261228 ...]
import { pointAt } from "../../vista/journey";
import { BYWAY, REGIONS } from "../regions";
import { madeDays, openDay } from "./opened";
const days = process.argv.slice(2), files = await madeDays(days); let bad = 0;
for (const [i, day] of days.entries()) {
  const { land: L, spots } = openDay(files[i]), stop = spots[spots.length - 1].at + 2000, lost = [], r = L.route; let begun = 0;
  for (const p of r?.parts ?? []) {
    if (BYWAY[REGIONS[p.region].name]) {
      let gone = 0, first;
      for (let s = begun + 500; s < Math.min(stop, p.to - 500); s += 50) {
        const [x, z] = pointAt(r.coarse, r.coarseAt, r.from + s), k = L.region[Math.floor(L.n - z / L.cell) * L.n + Math.floor(x / L.cell)];
        // (where two such countries meet the border may lie some way off: both are level there)
        if (k && k !== p.region + 1 && !(BYWAY[REGIONS[k - 1].name] && Math.min(s - begun, p.to - s) < 1300)) (gone += 50), (first ??= `${REGIONS[k - 1].name}, from ${s - begun} m in`);
      }
      if (gone) lost.push(`${REGIONS[p.region].name}: ${gone} m of its way (${first})`);
    }
    begun = p.to;
  }
  if (lost.length) bad++;
  console.log(`${lost.length ? "BAD " : "ok  "} ${day}: ${lost.length ? `land of its own way lost to another country: ${lost.join("; ")}` : "every country has the land under its own way"} (${r?.parts.map((p) => REGIONS[p.region].name).join(", ")})`);
}
process.exit(bad ? 1 : 0);
