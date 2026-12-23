// @ts-nocheck (runs in Node, whose types this project does not have)
// Can the whole of a day be walked? The way as the page finds it, 2.5 km at a time: where none is found, where it wades, where it is steep.   npx tsx painted/ways.ts 20261223
import { generateWorld } from "../../../engine/strata/world2d";
import { planJourney, pointAt, refine } from "../vista/journey";
import { G, biomeAt, ground, landFromWorld, setLand, shaped } from "../vista/land";
import { REGIONS, regionOf, settle, shapeOf } from "./regions";
import { begin } from "./survey";
const seed = Number(process.argv[2]), w = generateWorld(seed, { n: 512 }), region = settle(w), L = landFromWorld(w);
L.region = region; setLand(L); shaped(shapeOf(L, region));
const j0 = planJourney(L), all = j0.coarseAt.at(-1), from = begin((s) => pointAt(j0.coarse, j0.coarseAt, s), all, 40000), j = { ...j0, stops: [] };
let [x, z] = pointAt(j.coarse, j.coarseAt, from), long = 0, none = 0, waded = 0, slow = 0; const deep = {}, steep = {}, t0 = performance.now();
for (let s = 2500; s <= 40000; s += 2500) {
  const t = performance.now(); let way = refine(j, x, z, from + s, 0.45);
  if (!way) (waded++), (way = refine(j, x, z, from + s, 0.45, true));
  slow = Math.max(slow, performance.now() - t);
  if (!way) { none++; continue; }
  for (let i = 1; i < way.length; i++) {
    const a = ground(...way[i - 1]), b = ground(...way[i]), d = Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]), n = REGIONS[regionOf(biomeAt(...way[i]))]?.name; long += d;
    if (G.level > b + 0.3) deep[(G.lava ? "LAVA in " : "") + n] = (deep[(G.lava ? "LAVA in " : "") + n] ?? 0) + Math.round(d);
    if (Math.abs(a - b) / d > 0.45) steep[n] = (steep[n] ?? 0) + Math.round(d);
  }
  [x, z] = way.at(-1);
}
console.log(`${none ? "BAD" : "ok "}  ${seed}: ${(long / 1000).toFixed(1)} km found in ${((performance.now() - t0) / 1000).toFixed(1)} s (the slowest ${slow.toFixed(0)} ms); no way ${none}, lakes to be waded ${waded}; metres in water ${JSON.stringify(deep)}; metres steeper than 0.45 ${JSON.stringify(steep)}`);
