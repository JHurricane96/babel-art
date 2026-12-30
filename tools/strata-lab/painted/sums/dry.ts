// @ts-nocheck (runs in Node, whose types this project does not have)
// Does the day's road stay dry in the rice? By arithmetic, no page: along it every 2 m, is there water over the ground, and no deck? (The Vista lead, 2026-12-25: 2.6 km of it on 20261225 lay under two to three centimetres of water,
// and people walked on a mirror.) And how steep it is where it goes from one step to the next, and how high and how wide the bank stands between two fields.
//   npx tsx tools/strata-lab/painted/sums/dry.ts 20261225 [20261226 ...]      (half a minute, all days at once; some seconds once their land is made. Kilometres of the day, as the page counts them)
import { BIOMES } from "../../../../engine/strata/biomes";
import { pointAt } from "../../vista/journey";
import { G, RIVER, biomeAt, ground } from "../../vista/land";
import { dayOf } from "../road";
import { madeDays, openDay } from "./opened";

const days = process.argv.slice(2), files = await madeDays(days);
let bad = 0;
for (const [nth, day] of days.entries()) {
  const { road: R } = openDay(files[nth]), km = (s: number) => (dayOf(R, s) / 1000).toFixed(2), end = R.at[R.at.length - 1], wet: Record<string, number> = {}, longest = { m: 0, at: 0, deep: 0 }, highs: number[] = [], wides: number[] = [];
  let run = 0, rice = 0, steep = 0, steepAt = 0, hill = 0, was: number[] = [];
  for (let s = 0; s <= end; s += 2) {
    const [x, z] = pointAt(R.way, R.at, s), name = BIOMES[biomeAt(x, z)]?.name ?? "", h = ground(x, z), deep = G.level - h, own = name === "Rice terraces", over = R.decks?.some((d) => s > d.from - 2 && s < d.to + 2);
    if (own) rice += 2;
    // (a river the road goes through is a river, not a field: three of them on 20261227)
    if (deep > 0.004 && !over && RIVER.off >= RIVER.half + 6) { wet[name] = (wet[name] ?? 0) + 2; if (own) { run += 2; longest.deep = Math.max(longest.deep, deep); if (run > longest.m) (longest.m = run), (longest.at = s); } } else run = 0;
    was = own ? [...was.slice(-4), h] : [];
    if (was.length === 5) { const k = Math.abs(h - was[0]) / 8; if (k > steep) (steep = k), (steepAt = s); if (k > 0.45) hill += 2; }
    // (water on both sides: how high the middle stands over it, and how far it is from water to water)
    if (own && deep <= 0.004) {
      const [X, Z] = pointAt(R.way, R.at, Math.min(end, s + 1)), l = Math.hypot(X - x, Z - z) || 1, to = (q: number) => { for (let d = 0.5; d < 6; d += 0.1) { const y = ground(x - ((Z - z) / l) * d * q, z + ((X - x) / l) * d * q); if (G.level > y + 0.001) return [d, G.level]; } }, a = to(1), b = to(-1);
      if (a && b) wides.push(a[0] + b[0]);
      // (its height where both are fields of one step: at a terrace wall the next one's water is far over it)
      if (a && b && Math.abs(a[1] - b[1]) < 0.3) highs.push(h - Math.max(a[1], b[1]));
    }
  }
  const mid = (v: number[], q = 0.5) => (v.length ? v.sort((a, b) => a - b)[Math.floor(q * (v.length - 1))] : NaN).toFixed(2), ok = !wet["Rice terraces"];
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "BAD "} ${day}: of ${rice} m of road through the rice ${wet["Rice terraces"] ?? 0} m lie under water${ok ? "" : ` (the longest ${longest.m} m, up to ${km(longest.at)} km; ${longest.deep.toFixed(2)} m deep at most)`}; between two waters ${wides.length * 2} m, ${mid(wides)} m wide as a rule (${mid(wides, 0.02)} to ${mid(wides, 0.98)}), its middle ${mid(highs)} m over them (${mid(highs, 0.02)} at least); the steepest 8 m rise by ${(100 * steep).toFixed(0)} in 100 at ${km(steepAt)} km, ${hill} m by more than 45; under water elsewhere: ${Object.entries(wet).filter(([n]) => n !== "Rice terraces").map(([n, m]) => `${n} ${m} m`).join(", ") || "none"}`);
}
process.exit(bad ? 1 : 0);
