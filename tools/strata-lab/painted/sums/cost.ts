// @ts-nocheck (runs in Node, whose types this project does not have)
// How long a point of the land takes to work out, in each country of a day (microseconds): all the land is built from it, so what makes it slower makes every loading and every jump longer. It is no check with a limit of its own:
// hold one version against another, on the same machine and twice, for a third more or less is noise. (The rice's new edges took twice as long as what was there before, and only a jump that never ended told of it: 2026-12-25.)
//   npx tsx tools/strata-lab/painted/sums/cost.ts DAYS 20261225      (DAYS: where worlds.mjs wrote)
import { openDay } from "./opened";
import { pointAt } from "../../vista/journey";
import { ground, biomeAt } from "../../vista/land";
import { BIOMES } from "../../../../engine/strata/biomes";
const [file, day] = process.argv.slice(2), o = openDay(file, day), R = o.road, end = R.at[R.at.length - 1], best = {};
for (let m = 500; m < end; m += 900) { const [cx, cz] = pointAt(R.way, R.at, m), n = BIOMES[biomeAt(cx, cz)]?.name; if ((best[n]?.length ?? 0) >= 2) continue; for (let i = 0; i < 4000; i++) ground(cx + i * 0.1, cz); const t = performance.now(); let k = 0; for (let j = 0; j < 130; j++) for (let i = 0; i < 130; i++) ground(cx + 2 * (i - 65), cz + 2 * (j - 65)), k++; (best[n] ??= []).push(((performance.now() - t) * 1000) / k); }
console.log(Object.entries(best).map(([n, l]) => `${n} ${(l.reduce((a, b) => a + b, 0) / l.length).toFixed(1)}`).join(" | "));
