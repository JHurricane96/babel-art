// @ts-nocheck (runs in Node, whose types this project does not have)
// Where does standing water lie higher than the dry land right beside it? It should be held by its bank; where it is not, it stands there like a step, and from below nothing of it is seen but whoever stands in it.
// By arithmetic, from the land alone, within so many metres of a day's way:   npx tsx tools/strata-lab/painted/tester/shores.ts 20261223[,20261224,...] [metres to each side: 200]
// Looked at every 6 m; a step is a dry point whose neighbour 6 m on is wet, its water more than 0.5 m over the dry point's ground. (On the terraces' lower side that is as it should be: they are walls.)
import { pointAt } from "../../vista/journey";
import { G, biomeAt, ground } from "../../vista/land";
import { REGIONS, regionOf } from "../regions";
import { dayOf } from "../road";
import { madeDays, openDay } from "../sums/opened";
const SIDE = Number(process.argv[3] ?? 200), C = 6;
// (the day as the page has it, with what is cut into its land for the road, and along that road. Until 2026-12-25 the land came from the day's number alone, without climbs, gorge or the bank through the rice, and the way was the first rough line of the day, from which the road lies some 500 m off: it saw a fifth of what one walks by)
const days = process.argv[2].split(",").map(Number), files = await madeDays(days);
for (const seed of days) {
  const t0 = Date.now(), { road: R } = openDay(files[days.indexOf(seed)]);
  const seen = new Map(), cells = new Map(), by = {};
  for (let m = 0; m < R.at[R.at.length - 1]; m += 20) { const s = dayOf(R, m), [x, z] = pointAt(R.way, R.at, m), c = Math.round(x / C), r = Math.round(z / C), n = Math.ceil(SIDE / C); for (let dr = -n; dr <= n; dr += 1) for (let dc = -n; dc <= n; dc += 1) if (dr * dr + dc * dc <= n * n) { const k = (r + dr) * 1e6 + c + dc; if (!cells.has(k)) cells.set(k, s); } }
  const at = (k) => { let v = seen.get(k); if (!v) { const x = (k % 1e6) * C, z = Math.floor(k / 1e6) * C, h = ground(x, z); seen.set(k, (v = [h, G.level > h && !G.lava ? G.level : undefined, G.glass, x, z])); } return v; };
  for (const [k, s] of cells) { const a = at(k); if (a[1] !== undefined) continue; for (const q of [k + 1, k - 1, k + 1e6, k - 1e6]) { if (!cells.has(q)) continue; const b = at(q); if (b[1] === undefined) continue; const e = (by[REGIONS[regionOf(biomeAt(b[3], b[4]))]?.name ?? "elsewhere"] ??= { shore: 0, step: 0, most: 0 }), up = b[1] - a[0]; e.shore++; if (up > 0.5) e.step++, (e.km ??= new Map()).set(Math.floor(s / 500) / 2, (e.km.get(Math.floor(s / 500) / 2) ?? 0) + 1); if (up > e.most) (e.most = up), (e.at = [s, b[3], b[4]]); } }
  console.log(`${seed}, within ${SIDE} m of the way (${((Date.now() - t0) / 1000).toFixed(0)} s):`);
  for (const [n, e] of Object.entries(by).sort((a, b) => b[1].step - a[1].step)) console.log(`  ${n}: ${e.step} of ${e.shore} shore points a step of over 0.5 m (${((100 * e.step) / e.shore).toFixed(0)}%), at most ${e.most.toFixed(1)} m${e.at ? `, near ${(e.at[0] / 1000).toFixed(2)} km (x ${e.at[1]}, z ${e.at[2]})` : ""}${e.km ? `; by half kilometres: ${[...e.km].sort((a, b) => a[0] - b[0]).map(([k, c]) => `${k}: ${c}`).join(", ")}` : ""}`);
}
