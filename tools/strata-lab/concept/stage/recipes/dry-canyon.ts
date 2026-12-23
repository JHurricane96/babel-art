// Where could the dry canyon's animals be met in a day's land? By arithmetic, along the day's walk:
//   npx tsx tools/strata-lab/concept/stage/recipes/dry-canyon.ts [YYYYMMDD ...]
import { generateWorld } from "../../../../../engine/strata/world2d";
import { BIOMES } from "../../../../../engine/strata/biomes";
import { biomeAt, ground, landFromWorld, setLand } from "../../../vista/land";
import { planJourney, pointAt } from "../../../vista/journey";

const days = process.argv.slice(2).filter((a) => /^\d{8}$/.test(a)).map(Number), DRY = /desert|badland|mesa|canyon|dune|steppe|savanna|scrub|chaparral|shrub|arid/i;
for (const seed of days.length ? days : [20261222]) {
  const L = landFromWorld(generateWorld(seed, { n: 512 }));
  setLand(L);
  const j = planJourney(L), total = Math.min(40000, j.coarseAt[j.coarseAt.length - 1]), names = new Map<string, number>(), best: { up: number; at: string }[] = [];
  let stops = 0, dry = 0, wall = 0, both = 0;
  for (let s = 0; s < total; s += 100) {
    const [x, z] = pointAt(j.coarse, j.coarseAt, s), b = BIOMES[biomeAt(x, z)].name;
    stops++;
    let up = 0, az = 0;
    // the most the ground climbs in 15 m, anywhere from 15 to 90 m off
    for (let i = 0; i < 24; i++) for (let r = 15; r <= 75; r += 7.5) { const a = (i * Math.PI) / 12, d = ground(x + Math.sin(a) * (r + 15), z - Math.cos(a) * (r + 15)) - ground(x + Math.sin(a) * r, z - Math.cos(a) * r); if (d > up) (up = d), (az = i * 15); }
    const steep = up >= 10; // (34 degrees and more)
    if (steep) wall++;
    if (!DRY.test(b) || /tundra/i.test(b)) continue;
    dry++;
    names.set(b, (names.get(b) ?? 0) + 1);
    if (steep) both++, best.push({ up, at: `--view=${seed}:${x.toFixed(0)}:${z.toFixed(0)}:${az} (${up.toFixed(0)} m in 15, ${b})` });
  }
  best.sort((a, b) => b.up - a.up);
  console.log(`${seed}: of ${stops} stops 100 m apart, ${dry} in dry land (${[...names].map(([n, k]) => `${n} ${k}`).join(", ") || "none"}); ${wall} with a side that climbs 10 m in 15 within 90 m, ${both} of those in dry land; ${best.slice(0, 3).map((q) => q.at).join("  ")}`);
}
