// @ts-nocheck (runs in Node, whose types this project does not have)
// Where along a world's journey each region (or, with --old, each of the biomes there were) shows best: well inside it, with something standing up some way off. For pictures.
//   npx tsx painted/finest.ts 20261224 [--old="Dune sea,Tree savanna"]
import { BIOMES } from "../../../engine/strata/biomes";
import { generateWorld } from "../../../engine/strata/world2d";
import { planJourney, pointAt } from "../vista/journey";
import { G, biomeAt, ground, landFromWorld, setLand, shaped } from "../vista/land";
import { REGIONS, regionOf, settle, shapeOf } from "./regions";
import { round, spot } from "./survey";
const seed = Number(process.argv[2]), old = process.argv.find((a) => a.startsWith("--old="))?.slice(6).split(","), w = generateWorld(seed, { n: 512 }), region = old ? undefined : settle(w), L = landFromWorld(w);
L.region = region; setLand(L); shaped(region && shapeOf(L, region));
const j = planJourney(L), all = j.coarseAt.at(-1), at = (s) => pointAt(j.coarse, j.coarseAt, s), name = (s) => { const b = biomeAt(...at(s)); return old ? BIOMES[b].name : REGIONS[regionOf(b)]?.name; }, best = new Map();
for (let s = 600; s < all - 600; s += 150) {
  const n = name(s);
  if (!n || (old && !old.includes(n)) || (!old && [-600, -300, 300, 600].some((d) => name(s + d) !== n))) continue;
  const [x, z] = at(s), h = ground(x, z);
  if (G.level > h && !G.glass) continue;
  const p = spot(at, s), v = round(x, z).reduce((a, b) => (Math.abs(b.az - p.az) < Math.abs(a.az - p.az) ? b : a)).v, k = p.score + 2 * Math.min(1, Math.max(0, v.sky - 1.5) / 6) - 0.3 * Math.max(0, v.sky - 13);
  (best.get(n) ?? best.set(n, []).get(n)).push([k, s, v]);
}
console.log(`${seed}, ${(all / 1000).toFixed(0)} km`);
for (const [n, l] of best) { l.sort((a, b) => b[0] - a[0]); const kept = []; for (const q of l) if (kept.length < 4 && kept.every((k) => Math.abs(k[1] - q[1]) > 700)) kept.push(q); console.log(n.padEnd(34), kept.map(([k, s, v]) => `${(s / 1000).toFixed(2)} (${k.toFixed(1)}, sky ${v.sky.toFixed(0)})`).join("  ")); }
