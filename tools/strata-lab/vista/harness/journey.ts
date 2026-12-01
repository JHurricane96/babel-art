// A day's journey planned in Node (no browser): the day's world and land made as the page makes
// them, the places and the tour, then the walk refined stretch by stretch as the page does. Finds
// days whose journey cannot be walked (the page would stop while building the land).
//
//   npx tsx tools/strata-lab/vista/harness/journey.ts [SEED|YYYY-MM-DD|today] [--days=N] [--km=6]
//   (SEED as the page makes it: YYYYMMDD. --days checks that many days from it.)
import { generateWorld } from "../../../../engine/strata/world2d";
import { append, cumulativeOf, planJourney, refine } from "../journey";
import { landFromWorld, setLand } from "../land";

const arg = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "today",
  opt = (k: string, d: number) => Number(process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d),
  days = opt("days", 1),
  km = opt("km", 6),
  first = arg === "today" ? new Date() : /^\d{8}$/.test(arg) ? new Date(+arg.slice(0, 4), +arg.slice(4, 6) - 1, +arg.slice(6)) : new Date(arg);
let bad = 0;
for (let d = 0; d < days; d++) {
  const day = new Date(first.getFullYear(), first.getMonth(), first.getDate() + d),
    seed = day.getFullYear() * 10000 + (day.getMonth() + 1) * 100 + day.getDate(),
    t0 = Date.now(),
    L = landFromWorld(generateWorld(seed, { n: 512 }));
  setLand(L);
  const t1 = Date.now(),
    j = planJourney(L),
    total = j.coarseAt[j.coarseAt.length - 1],
    walk: [number, number][] = [],
    failed: string[] = [];
  // As the page's ensureRoute: 2.5 km of the coarse route at a time, from where the walk ends.
  let cursor = 0,
    cum = [0];
  while (cum[cum.length - 1] < km * 1000 && cursor < total) {
    const end = walk.length ? walk[walk.length - 1] : j.coarse[0],
      to = Math.min(total, cursor + 2500),
      more = refine(j, end[0], end[1], to);
    if (!more) failed.push(`${(cursor / 1000).toFixed(1)}-${(to / 1000).toFixed(1)} km`);
    else {
      append(walk, more);
      cum = cumulativeOf(walk);
    }
    cursor = to;
  }
  const ok = walk.length >= 2 && !failed.length;
  if (!ok) bad++;
  console.log(
    `${seed}: world ${((t1 - t0) / 1000).toFixed(1)} s; ${L.places.length} places, ${j.stops.length} on the tour, coarse route ${(total / 1000).toFixed(1)} km (${j.coarse.length} points); ` +
      `walked ${(cum[cum.length - 1] / 1000).toFixed(1)} km in ${((Date.now() - t1) / 1000).toFixed(1)} s${failed.length ? `; NO WAY FOUND for ${failed.join(", ")}` : ""}${ok ? "" : "  BAD"}`,
  );
}
process.exit(bad ? 1 : 0);
