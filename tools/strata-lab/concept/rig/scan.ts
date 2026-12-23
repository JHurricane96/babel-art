// Find places for concept scenes in a generated world: river floors with high ground close by,
// and what grows there. (Concept rig, tools/strata-lab/concept/README.md.)
//
//   npx tsx tools/strata-lab/concept/rig/scan.ts [seed] [n]
declare const process: { argv: string[] };
import { generateWorld } from "../../../../engine/strata/world2d";
import { BIOMES } from "../../../../engine/strata/biomes";
import { G, biomeAt, ground, landFromWorld, setLand, worldSize } from "../../vista/land";

const seed = Number(process.argv[2] ?? 20261127),
  n = Number(process.argv[3] ?? 256);
const t0 = Date.now(),
  w = generateWorld(seed, { n });
setLand(landFromWorld(w));
const S = worldSize();
console.log(`world ${seed} n=${n}: ${(S / 1000).toFixed(0)} km, made in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
// Every 250 m: on a river (not lake or sea), the highest ground within 3 km, and the biomes there.
const out: { x: number; z: number; h: number; relief: number; peak: number; names: string }[] = [];
for (let z = 1000; z < S - 1000; z += 250)
  for (let x = 1000; x < S - 1000; x += 250) {
    const h = ground(x, z);
    if (!(G.level > h && !G.lake && !G.sea) && !(G.river - G.rw < 2)) continue;
    let peak = -1e9;
    const names = new Map<string, number>();
    for (let a = 0; a < 24; a++)
      for (const r of [800, 1600, 2400, 3000]) {
        const px = x + Math.cos((a / 24) * Math.PI * 2) * r,
          pz = z + Math.sin((a / 24) * Math.PI * 2) * r,
          ph = ground(px, pz);
        peak = Math.max(peak, ph);
        const nm = BIOMES[biomeAt(px, pz)].name;
        names.set(nm, (names.get(nm) ?? 0) + 1);
      }
    out.push({ x, z, h, relief: peak - h, peak, names: [...names].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} ${v}`).join(", ") });
  }
out.sort((a, b) => b.relief - a.relief);
const kept: typeof out = [];
for (const o of out) if (kept.length < 25 && kept.every((k) => Math.hypot(k.x - o.x, k.z - o.z) > 4000)) kept.push(o);
for (const o of kept) console.log(`(${o.x}, ${o.z}) river at ${o.h.toFixed(0)} m, peak ${o.peak.toFixed(0)} m (+${o.relief.toFixed(0)}): ${o.names}`);
