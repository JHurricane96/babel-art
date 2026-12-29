// @ts-nocheck (runs in Node, whose types this project does not have)
// How much of the animals' day does a small change of the land turn over (docs/strata-animals.md, "A day that does not turn over")? The day is lived and scouted anew with 200 m beside the road barred to them, at three places one after the other, and with the road longer by 10, 100 and 400 m of bends at two places:
// of the scenes more than 3 km away, how many stay (the same scene by the same animals within 60 m)? `npx tsx sums/upset.ts DAY.bin` (from worlds.mjs). Under four in five for a patch or 10 m: somebody asks for chances that hang on others again.
import { openDay } from "./opened";
import { hours, wildAt } from "../wild/plan";
import { cellOf } from "../wild/range";
import { pointAt } from "../../vista/journey";
const D = openDay(process.argv[2]), end = D.road.at.at(-1), at = (s) => pointAt(D.road.way, D.road.at, s), H = hours(D.land, D.road, D.long), seed = D.land.seed, count = (l, f) => l.filter(f).length;
const A = wildAt(at, end, H, seed), P = A.scouted.planned, same = (p, q) => p.scene === q.scene && p.cast[0][0] === q.cast[0][0] && Math.hypot(p.x - q.x, p.z - q.z) < 60, stay = (B, l) => `${count(l, (p) => B.scouted.planned.some((q) => same(p, q)))} of ${l.length}`;
const told = (B, s0) => `before it ${stay(B, P.filter((p) => p.s < s0 - 3000))}, after it ${stay(B, P.filter((p) => p.s > s0 + 3000))}`;
console.log(`${P.length} scenes, ${count(P, (p) => p.size === "great")} great, ${A.life.groups.length} groups, ${A.life.hunts.tried} hunts; asked again ${stay(wildAt(at, end, H, seed), P)}`);
const bar = (s) => (R) => { const [x, z] = at(s), [a, b] = at(s + 5), f = Math.atan2(a - x, b - z), X = x + Math.cos(f) * 200, Z = z - Math.sin(f) * 200; for (let dx = -100; dx <= 100; dx += 10) for (let dz = -100; dz <= 100; dz += 10) { const c = cellOf(R, X + dx, Z + dz); if (c >= 0) R.is[c] = 3; } };
for (const k of [0.15, 0.5, 0.85]) console.log(`200 m barred at ${((end * k) / 1000).toFixed(1)} km: ${told(wildAt(at, end, H, seed, { change: bar(end * k) }), end * k)}`);
// (over a kilometre it winds, some 40 m to a bend, so much the more as it is to be longer; and the day has as many hours as before)
for (const more of [10, 100, 400]) for (const k of [0.15, 0.5]) {
  const s0 = end * k, wide = (o) => (s) => { const q = Math.max(0, Math.min(1000, s - s0)), [x, z] = at(s), [a, b] = at(s + 5), f = Math.atan2(a - x, b - z), w = o * Math.sin((q / 1000) * 4 * Math.PI) ** 2 * Math.sign(Math.sin((q / 1000) * 4 * Math.PI)); return [x + Math.cos(f) * w, z - Math.sin(f) * w]; };
  const run = (way) => { const l = [0]; for (let s = 1; s <= 1000; s++) { const [x, z] = way(s0 + s - 1), [a, b] = way(s0 + s); l.push(l[s - 1] + Math.hypot(a - x, b - z)); } return l; }, long0 = run(at)[1000];
  let lo = 0, hi = 400; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; run(wide(m))[1000] - long0 < more ? (lo = m) : (hi = m); }
  const way = wide(lo), l = run(way), L = l[1000], e = end + L - 1000, on = (s) => { if (s <= s0) return at(s); if (s >= s0 + L) return at(s - L + 1000); let a = 0, b = 1000; while (b - a > 1) { const m = (a + b) >> 1; l[m] <= s - s0 ? (a = m) : (b = m); } return way(s0 + a + (s - s0 - l[a]) / (l[b] - l[a] || 1)); }, H1 = { ...H, hour: (s) => H.hour(s * (end / e)), at: (h) => H.at(h) * (e / end) };
  console.log(`${more} m longer at ${(s0 / 1000).toFixed(1)} km: ${told(wildAt(on, e, H1, seed), s0)}`);
}
