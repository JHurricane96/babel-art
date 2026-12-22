// Where could the brook's animals be met in a day's land? By arithmetic, along the day's walk:
//   npx tsx tools/strata-lab/concept/stage/recipes/brook.ts [YYYYMMDD ...]
import { generateWorld } from "../../../../../engine/strata/world2d";
import { KIND } from "../../../vista/common";
import { G, biomeAt, ground, groundKind, landFromWorld, setLand } from "../../../vista/land";
import { planJourney, pointAt } from "../../../vista/journey";

const days = process.argv.slice(2).filter((a) => /^\d{8}$/.test(a)).map(Number);
for (const seed of days.length ? days : [20261222]) {
  const L = landFromWorld(generateWorld(seed, { n: 512 }));
  setLand(L);
  const j = planJourney(L), total = Math.min(40000, j.coarseAt[j.coarseAt.length - 1]), best: { drop: number; at: string }[] = [];
  let stops = 0, wood = 0, edge = 0, grass = 0, stream = 0, any = 0, falls = 0;
  for (let s = 0; s < total; s += 100) {
    const [x, z] = pointAt(j.coarse, j.coarseAt, s);
    let trees = 0, open = 0, n = 0;
    const wet: [number, number, number][] = [];
    for (let r = 6; r <= 60; r += 6) for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12, px = x + r * Math.cos(a), pz = z + r * Math.sin(a), h = ground(px, pz), level = G.level, river = h < level && !G.lake && !G.sea, k = groundKind(px, pz, h, 0.05, biomeAt(px, pz))[0];
      n++;
      if (k === KIND.FOREST || k === KIND.CONIFER) trees++;
      if (k === KIND.GRASS) open++;
      if (river) wet.push([px, pz, level]);
    }
    stops++;
    if (trees > 0.5 * n) wood++;
    if (open > 0.5 * n) grass++;
    if (trees > 0.15 * n && open > 0.15 * n) edge++;
    if (wet.length) any++;
    if (!wet.length || trees < 0.15 * n) continue;
    stream++;
    // the most the water falls between two places of it no more than 14 m apart
    let drop = 0;
    for (const p of wet) for (const q of wet) if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 14) drop = Math.max(drop, p[2] - q[2]);
    if (drop >= 0.7) falls++;
    best.push({ drop, at: `--view=${seed}:${x.toFixed(0)}:${z.toFixed(0)}:0 (${drop.toFixed(1)} m)` });
  }
  best.sort((a, b) => b.drop - a.drop);
  console.log(`${seed}: of ${stops} stops 100 m apart, ${grass} on grass, ${wood} in a wood, ${edge} where the two meet; ${any} with a stream within 60 m, ${stream} with trees as well, ${falls} of those where it falls 0.7 m in 14; ${best.slice(0, 3).map((q) => q.at).join("  ")}`);
}
