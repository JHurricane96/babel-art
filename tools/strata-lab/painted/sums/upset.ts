// @ts-nocheck (runs in Node, whose types this project does not have)
// How much of the animals' day does a small change of the land turn over? A patch of 200 m beside the road is barred to them, at three places one after the other, and the day lived and scouted anew: of the scenes more than 3 km away, how many stay (the same scene, by as many of the same, within 50 m of the road)? `npx tsx sums/upset.ts DAY.bin` (from worlds.mjs)
import { openDay } from "./opened";
import { hours } from "../wild/plan";
import { live, weatherOf } from "../wild/day";
import { scout } from "../wild/scout";
import { range, cellOf } from "../wild/range";
import { biomeAt } from "../../vista/land";
import { pointAt } from "../../vista/journey";
const D = openDay(process.argv[2]), end = D.road.at.at(-1), at = (s) => pointAt(D.road.way, D.road.at, s), H = hours(D.land, D.road, D.long);
const day = (patch) => { const R = range(at, end); if (patch) { const [s, side] = patch, [x, z] = at(s), [a, b] = at(s + 5), f = Math.atan2(a - x, b - z), X = x + Math.cos(f) * side, Zz = z - Math.sin(f) * side; for (let dx = -100; dx <= 100; dx += 10) for (let dz = -100; dz <= 100; dz += 10) { const c = cellOf(R, X + dx, Zz + dz); if (c >= 0) R.is[c] = 3; } } const life = live(R, H, weatherOf(D.land.seed, H, end, (s) => biomeAt(...at(s))), D.land.seed); return { life, P: scout(R, H, life, D.land.seed).planned }; };
const A = day(), key = (p) => p.scene + p.cast.map((c) => c.join("")).join("+") + Math.round(p.s / 50); 
console.log("scenes", A.P.length, "again the same:", day().P.filter((p, i) => key(p) === key(A.P[i])).length);
for (const km of [0.15, 0.5, 0.85]) { const s0 = end * km, B = day([s0, 200]), has = new Set(B.P.map(key)), far = A.P.filter((p) => Math.abs(p.s - s0) > 3000), before = far.filter((p) => p.s < s0), after = far.filter((p) => p.s > s0), k = (l) => `${l.filter((p) => has.has(key(p))).length} of ${l.length}`; console.log(`a patch of 200 m barred at ${(s0 / 1000).toFixed(1)} km: of the scenes over 3 km from it stay: before it ${k(before)}, after it ${k(after)}`); }
