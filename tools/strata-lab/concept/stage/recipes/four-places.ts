// Where could the giant's flooded wood, the sea cliffs, the loose hills over cloud and the white wall be staged in a day's land? By arithmetic, along the day's walk:
//   npx tsx tools/strata-lab/concept/stage/recipes/four-places.ts [YYYYMMDD ...]
import { generateWorld } from "../../../../../engine/strata/world2d";
import { BIOMES } from "../../../../../engine/strata/biomes";
import { KIND } from "../../../vista/common";
import { G, biomeAt, ground, groundKind, landFromWorld, setLand } from "../../../vista/land";
import { planJourney, pointAt } from "../../../vista/journey";

const days = process.argv.slice(2).filter((a) => /^\d{8}$/.test(a)).map(Number), COLD = /ice|glacier|snow|tundra|alpine|polar|frost/i;
for (const seed of days.length ? days : [20261222]) {
  const L = landFromWorld(generateWorld(seed, { n: 512 }));
  setLand(L);
  const j = planJourney(L), total = Math.min(40000, j.coarseAt[j.coarseAt.length - 1]), n = { stops: 0, pool: 0, wood: 0, sea: 0, cliff: 0, high: 0, over: 0, cold: 0, wall: 0 }, at: Record<string, [number, string][]> = { wood: [], cliff: [], over: [], wall: [] };
  for (let s = 0; s < total; s += 200) {
    const [x, z] = pointAt(j.coarse, j.coarseAt, s), here = ground(x, z), say = (k: string, v: number, az: number) => at[k].push([v, `${seed}:${x.toFixed(0)}:${z.toFixed(0)}:${az}`]);
    n.stops++;
    // still water and trees within 70 m, on level ground (the giant)
    let wet = 0, trees = 0, all = 0, lo = 1e9, hi = -1e9;
    for (let r = 10; r <= 70; r += 12) for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, px = x + r * Math.sin(a), pz = z - r * Math.cos(a), h = ground(px, pz), still = h < G.level && (G.lake || G.sea), k = groundKind(px, pz, h, 0.05, biomeAt(px, pz))[0]; all++; if (still) wet++; if (k === KIND.FOREST || k === KIND.CONIFER) trees++; if (h < lo) lo = h; if (h > hi) hi = h; }
    if (wet > 0.12 * all) { n.pool++; if (trees > 0.15 * all && hi - lo < 14) n.wood++, say("wood", wet / all, 0); }
    // the sea within 250 m, from 8 m above it or more (the coast)
    let sea = 0, az = 0, near = 1e9;
    for (let i = 0; i < 24; i++) for (let r = 20; r <= 250; r += 20) { const a = (i * Math.PI) / 12, h = ground(x + r * Math.sin(a), z - r * Math.cos(a)); if (h < G.level && G.sea) { sea++; if (r < near) (near = r), (az = i * 15); break; } }
    if (sea) { n.sea++; ground(x + near * Math.sin((az * Math.PI) / 180), z - near * Math.cos((az * Math.PI) / 180)); const up = here - G.level; if (up >= 8 && sea >= 4) n.cliff++, say("cliff", up, az); }
    // land that falls 80 m or more within 500 m, over a wide side: what lies below could be under cloud (the loose hills)
    let below = 0, dir = 0, wallUp = 0, wallAz = 0;
    for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12; let d = 0; for (let r = 100; r <= 500; r += 80) d = Math.max(d, here - ground(x + r * Math.sin(a), z - r * Math.cos(a))); if (d >= 80) below++, (dir = i * 15); for (let r = 300; r <= 1300; r += 100) { const u = ground(x + r * Math.sin(a), z - r * Math.cos(a)) - here; if (u > wallUp) (wallUp = u), (wallAz = i * 15); } }
    if (below) n.high++; if (below >= 5) n.over++, say("over", below, dir);
    // cold country with a side opposite that stands 200 m or more over it within 1.3 km (the white wall)
    if (COLD.test(BIOMES[biomeAt(x, z)].name)) { n.cold++; if (wallUp >= 200) n.wall++, say("wall", wallUp, wallAz); }
  }
  const best = (k: string) => at[k].sort((a, b) => b[0] - a[0]).slice(0, 2).map(([v, p]) => `${p} (${v < 1 ? v.toFixed(2) : v.toFixed(0)})`).join(" ") || "none";
  console.log(`${seed}: of ${n.stops} stops 200 m apart\n  the giant: ${n.pool} by still water, ${n.wood} of them level and with trees: ${best("wood")}\n  the coast: ${n.sea} within 250 m of the sea, ${n.cliff} of them 8 m or more above it: ${best("cliff")}\n  the loose hills: ${n.high} where the land falls 80 m within 500 m, ${n.over} where it does so over a wide side: ${best("over")}\n  the white wall: ${n.cold} in cold country, ${n.wall} of them with a side opposite 200 m high: ${best("wall")}`);
}
