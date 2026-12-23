// Where could the night camp be staged in a day's land? By arithmetic, along the day's walk:
//   npx tsx tools/strata-lab/concept/stage/recipes/night-lake.ts [YYYYMMDD ...]
import { generateWorld } from "../../../../../engine/strata/world2d";
import { KIND } from "../../../vista/common";
import { G, biomeAt, ground, groundKind, landFromWorld, setLand } from "../../../vista/land";
import { planJourney, pointAt } from "../../../vista/journey";

const days = process.argv.slice(2).filter((a) => /^\d{8}$/.test(a)).map(Number);
for (const seed of days.length ? days : [20261222]) {
  const L = landFromWorld(generateWorld(seed, { n: 512 }));
  setLand(L);
  const j = planJourney(L), total = Math.min(40000, j.coarseAt[j.coarseAt.length - 1]),
    wet = (x: number, z: number) => { const h = ground(x, z); return h < G.level || groundKind(x, z, h, 0.02, biomeAt(x, z))[0] === KIND.LAKE; };
  let stops = 0, shore = 0, wide = 0, high = 0;
  const best: string[] = [];
  for (let s = 0; s < total; s += 200) {
    const [x, z] = pointAt(j.coarse, j.coarseAt, s), h = ground(x, z);
    stops++;
    let near = false, open = false, tall = false, way = 0;
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12, at = (r: number): [number, number] => [x + Math.sin(a) * r, z - Math.cos(a) * r], first = [40, 80, 120, 200, 300].find((r) => wet(...at(r)));
      if (first === undefined) continue;
      near = true;
      // open water for 150 m on, and land that stands up behind it
      if (![50, 100, 150].every((r) => wet(...at(first + r)))) continue;
      open = true;
      if (Math.max(...[600, 900, 1300, 1800, 2500, 3500].map((r) => (ground(...at(r)) - h) / r)) > 0.12) (tall = true), (way = (a * 180) / Math.PI);
    }
    if (near) shore++;
    if (open) wide++;
    if (tall) { high++; if (best.length < 3) best.push(`--view=${seed}:${x.toFixed(0)}:${z.toFixed(0)}:${way.toFixed(0)}`); }
  }
  console.log(`${seed}: of ${stops} stops 200 m apart, ${shore} have standing water within 300 m, ${wide} of those 150 m of open water, ${high} of those mountains (7 degrees or more) behind it; ${best.join("  ")}`);
}
