// Where could the river hunt be staged in a day's land? By arithmetic, along the day's walk and up to 900 m to its sides:
//   npx tsx tools/strata-lab/concept/stage/recipes/river-hunt.ts [YYYYMMDD ...]
import { generateWorld } from "../../../../../engine/strata/world2d";
import { BIOMES } from "../../../../../engine/strata/biomes";
import { KIND } from "../../../vista/common";
import { G, biomeAt, ground, groundKind, landFromWorld, setLand } from "../../../vista/land";
import { planJourney, pointAt } from "../../../vista/journey";

const days = process.argv.slice(2).filter((a) => /^\d{8}$/.test(a)).map(Number);
for (const seed of days.length ? days : [20261222]) {
  const L = landFromWorld(generateWorld(seed, { n: 512 }));
  setLand(L);
  const j = planJourney(L), total = Math.min(40000, j.coarseAt[j.coarseAt.length - 1]),
    wet = (x: number, z: number) => { const h = ground(x, z), k = groundKind(x, z, h, 0.05, biomeAt(x, z))[0]; return k === KIND.RIVER || h < G.level; };
  let rivers = 0, open = 0, valley = 0, gorge = 0;
  const seen: [number, number][] = [], best: { s: number; x: number; z: number; az: number; wall: number; wide: number; b: string }[] = [];
  for (let s = 0; s < total; s += 60) {
    const [x0, z0] = pointAt(j.coarse, j.coarseAt, s), [x1, z1] = pointAt(j.coarse, j.coarseAt, Math.min(total, s + 20)), l = Math.hypot(x1 - x0, z1 - z0) || 1;
    for (let off = -900; off <= 900; off += 12) {
      const x = x0 - ((z1 - z0) / l) * off, z = z0 + ((x1 - x0) / l) * off;
      if (!wet(x, z) || seen.some(([a, b]) => Math.hypot(a - x, b - z) < 150)) continue;
      seen.push([x, z]);
      rivers++;
      // which way it runs: the way in which water goes on furthest; across that, how wide it is
      let az = 0, far = 0;
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI) / 12, d = [10, 20, 30, 45, 60, 80, 100].findIndex((r) => !wet(x + Math.sin(a) * r, z - Math.cos(a) * r)), r = d < 0 ? 100 : [0, 10, 20, 30, 45, 60, 80][d];
        if (r > far) (far = r), (az = a);
      }
      const side = (k: number, r: number): [number, number] => [x + Math.cos(az) * r * k, z + Math.sin(az) * r * k], edge = (k: number) => { let r = 0; while (r < 60 && wet(...side(k, r))) r += 1.5; return r; },
        wide = edge(1) + edge(-1), h = ground(x, z), up = (k: number) => Math.max(...[30, 50, 70, 90, 120].map((r) => ground(...side(k, r)) - h)), [a, b] = [up(1), up(-1)];
      if (far < 45 || wide < 6 || wide > 45) continue;
      open++;
      if (Math.min(a, b) >= 12) valley++;
      if (Math.min(a, b) >= 30) gorge++;
      best.push({ s, x, z, az: (az * 180) / Math.PI, wall: Math.min(a, b), wide, b: BIOMES[biomeAt(x, z)].name });
    }
  }
  best.sort((a, b) => b.wall - a.wall);
  console.log(`${seed}: ${rivers} river spots 150 m apart in ${(total / 1000).toFixed(0)} km; ${open} straight for 45 m and 6 to 45 m wide; ${valley} of those with 12 m of land on both sides within 120 m, ${gorge} with 30 m`);
  for (const p of best.slice(0, 3)) console.log(`   km ${(p.s / 1000).toFixed(1)}  --view=${seed}:${p.x.toFixed(0)}:${p.z.toFixed(0)}:${p.az.toFixed(0)}  walls ${p.wall.toFixed(0)} m, river ${p.wide.toFixed(0)} m, ${p.b}`);
}
