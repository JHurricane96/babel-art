// @ts-nocheck (runs in Node, whose types this project does not have)
// How much of the animals' day does a small change of the land turn over? A patch of 200 m beside the road is barred to them, at three places one after the other, and the day lived and scouted anew: of the scenes more than 3 km away, how many stay (the same scene, by as many of the same, within 50 m of the road)? `npx tsx sums/upset.ts DAY.bin` (from worlds.mjs)
import { openDay } from "./opened";
import { hours } from "../wild/plan";
import { live, weatherOf } from "../wild/day";
import { scout } from "../wild/scout";
import { range, cellOf, STEADY } from "../wild/range";
import { biomeAt } from "../../vista/land";
import { pointAt } from "../../vista/journey";
const D = openDay(process.argv[2]), end = D.road.at.at(-1), at = (s) => pointAt(D.road.way, D.road.at, s), H = hours(D.land, D.road, D.long);
STEADY.on = process.argv.includes("--steady");
// (and a road made longer: over a kilometre it winds, 300 m more of it)
const longer = (s0) => (s) => { const u = s - s0; if (u <= 0) return at(s); if (u >= 1300) return at(s - 300); const q = s0 + u / 1.3, [x, z] = at(q), [a, b] = at(q + 5), f = Math.atan2(a - x, b - z), o = 130 * Math.sin((u / 1300) * 2 * Math.PI); return [x + Math.cos(f) * o, z - Math.sin(f) * o]; };
const day = (patch, long = 0) => { if (long) { const way = longer(long), e = end + 300, H1 = { ...H, hour: (s) => H.hour(s * (end / e)), at: (h) => H.at(h) * (e / end) }, R = range(way, e), life = live(R, H1, weatherOf(D.land.seed, H1, e, (s) => biomeAt(...way(s))), D.land.seed); return { life, P: scout(R, H1, life, D.land.seed).planned }; } const R = range(at, end); if (patch) { const [s, side] = patch, [x, z] = at(s), [a, b] = at(s + 5), f = Math.atan2(a - x, b - z), X = x + Math.cos(f) * side, Zz = z - Math.sin(f) * side; for (let dx = -100; dx <= 100; dx += 10) for (let dz = -100; dz <= 100; dz += 10) { const c = cellOf(R, X + dx, Zz + dz); if (c >= 0) R.is[c] = 3; } } const life = live(R, H, weatherOf(D.land.seed, H, end, (s) => biomeAt(...at(s))), D.land.seed); return { life, P: scout(R, H, life, D.land.seed).planned }; };
const A = day(), key = (p) => p.scene + p.cast.map((c) => c.join("")).join("+") + Math.round(p.s / 50); 
console.log("scenes", A.P.length, "again the same:", day().P.filter((p, i) => key(p) === key(A.P[i])).length);
for (const km of [0.15, 0.5, 0.85]) { const s0 = end * km, B = day([s0, 200]), has = new Set(B.P.map(key)), far = A.P.filter((p) => Math.abs(p.s - s0) > 3000), before = far.filter((p) => p.s < s0), after = far.filter((p) => p.s > s0), k = (l) => `${l.filter((p) => has.has(key(p))).length} of ${l.length}`; console.log(`a patch of 200 m barred at ${(s0 / 1000).toFixed(1)} km: of the scenes over 3 km from it stay: before it ${k(before)}, after it ${k(after)}`); }
const same = (p, q) => p.scene === q.scene && p.cast[0][0] === q.cast[0][0] && Math.hypot(p.x - q.x, p.z - q.z) < 60;
for (const km of [0.15, 0.5]) { const s0 = end * km, B = day(undefined, s0).P, k = (l) => `${l.filter((p) => B.some((q) => same(p, q))).length} of ${l.length}`; console.log(`the road 300 m longer at ${(s0 / 1000).toFixed(1)} km: the same animals do the same within 60 m: before it ${k(A.P.filter((p) => p.s < s0 - 3000))}, after it ${k(A.P.filter((p) => p.s > s0 + 4000))}`); }
const grand = A.P.filter((p) => p.size === "great").length; console.log(`${A.P.length} scenes, ${grand} great ones, ${A.life.groups.length} groups, hunts ${A.life.hunts.tried}, ${A.life.hunts.caught} caught`);
