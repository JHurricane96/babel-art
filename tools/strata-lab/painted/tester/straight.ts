// @ts-nocheck (runs in Node, whose types this project does not have)
// Does a shore run straight as a ruler? Land does not. By arithmetic, from the land alone, within so many metres of a day's way:
//   npx tsx tools/strata-lab/painted/tester/straight.ts 20261224[,20261225,...] [metres to each side: 200] [shortest that is told, m: 60]
// Wet and dry every 3 m; a straight shore is a border between them that stays in the same row or column of that grid all along, so only what lies along the world's own axes is found (cuts in the land's making do).
// (Terraces, glass flats and lava are told too, by their country's name: judge for yourself.)
import { pointAt } from "../../vista/journey";
import { G, biomeAt, ground } from "../../vista/land";
import { REGIONS, regionOf } from "../regions";
import { dayOf } from "../road";
import { madeDays, openDay } from "../sums/opened";
const SIDE = Number(process.argv[3] ?? 200), LEAST = Number(process.argv[4] ?? 60), C = 3, W = 1e6;
// (the day as the page has it, with what is cut into its land for the road, and along that road. Until 2026-12-25 the land came from the day's number alone, without climbs, gorge or the bank through the rice, and the way was the first rough line of the day, from which the road lies some 500 m off: it saw a fifth of what one walks by)
const days = process.argv[2].split(",").map(Number), files = await madeDays(days);
for (const seed of days) {
  const { road: R } = openDay(files[days.indexOf(seed)]);
  const cells = new Map(), n = Math.ceil(SIDE / C), out = [];
  for (let m = 0; m < R.at[R.at.length - 1]; m += 20) { const s = dayOf(R, m), [x, z] = pointAt(R.way, R.at, m), c = Math.round(x / C), r = Math.round(z / C); for (let dr = -n; dr <= n; dr++) for (let dc = -n; dc <= n; dc++) if (dr * dr + dc * dc <= n * n) { const k = (r + dr) * W + c + dc; if (!cells.has(k)) cells.set(k, s); } }
  const wet = new Map(), at = (k) => { if (!cells.has(k)) return; let v = wet.get(k); if (v === undefined) { const h = ground((k % W) * C, Math.floor(k / W) * C); wet.set(k, (v = G.level > h && !G.lava ? 1 : 0)); } return v; };
  // a border between k and k + across, followed along `along`
  for (const [across, along, name] of [[1, W, "north to south"], [W, 1, "west to east"]]) { const done = new Set(); for (const [k0] of cells) { if (done.has(k0)) continue; const a = at(k0), b = at(k0 + across); if (a === undefined || b === undefined || a === b) continue; const is = (k) => at(k) === a && at(k + across) === b; let k = k0; while (is(k - along)) k -= along; const first = k; let len = 0; while (is(k)) { done.add(k); len++; k += along; } if (len * C >= LEAST) { const m = first + Math.floor(len / 2) * along, x = (m % W) * C, z = Math.floor(m / W) * C; out.push([len * C, cells.get(m), x, z, name, REGIONS[regionOf(biomeAt(x, z))]?.name ?? "elsewhere"]); } } }
  console.log(`${seed}: ${out.length} straight shores of ${LEAST} m or more within ${SIDE} m of the way`);
  for (const [len, s, x, z, name, c] of out.sort((a, b) => b[0] - a[0]).slice(0, 25)) console.log(`  ${len} m, ${name}, ${c}, near ${(s / 1000).toFixed(2)} km (x ${x}, z ${z})`);
}
