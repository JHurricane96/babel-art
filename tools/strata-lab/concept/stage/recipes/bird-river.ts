// Where could the river of birds be staged in a day's land? By arithmetic, along the day's walk:
//   npx tsx tools/strata-lab/concept/stage/recipes/bird-river.ts [YYYYMMDD ...]
import { generateWorld } from "../../../../../engine/strata/world2d";
import { KIND } from "../../../vista/common";
import { G, biomeAt, ground, groundKind, landFromWorld, setLand } from "../../../vista/land";
import { planJourney, pointAt } from "../../../vista/journey";

const days = process.argv.slice(2).filter((a) => /^\d{8}$/.test(a)).map(Number);
for (const seed of days.length ? days : [20261222]) {
  const L = landFromWorld(generateWorld(seed, { n: 512 }));
  setLand(L);
  const j = planJourney(L), total = Math.min(40000, j.coarseAt[j.coarseAt.length - 1]);
  let stops = 0, wood = 0, level = 0, water = 0;
  const best: string[] = [];
  for (let s = 0; s < total; s += 100) {
    const [x, z] = pointAt(j.coarse, j.coarseAt, s), h = ground(x, z), ring = [12, 25, 40].flatMap((r) => Array.from({ length: 12 }, (_, i): [number, number] => [x + r * Math.cos(i * 0.5236), z + r * Math.sin(i * 0.5236)])),
      kinds = ring.map(([a, b]) => groundKind(a, b, ground(a, b), 0.05, biomeAt(a, b))[0]);
    stops++;
    if (kinds.filter((k) => k === KIND.FOREST || k === KIND.CONIFER).length < 0.6 * ring.length) continue;
    wood++;
    if (Math.max(...ring.slice(0, 24).map(([a, b]) => Math.abs(ground(a, b) - h))) > 1.5) continue;
    level++;
    if (kinds.some((k) => k === KIND.RIVER || k === KIND.LAKE) || ring.some(([a, b]) => ground(a, b) < G.level)) water++;
    if (best.length < 3) best.push(`--view=${seed}:${x.toFixed(0)}:${z.toFixed(0)}:0`);
  }
  console.log(`${seed}: of ${stops} stops 100 m apart, ${wood} in a wood, ${level} of those level to 1.5 m within 25 m, ${water} of those with water within 40 m; ${best.join("  ")}`);
}
