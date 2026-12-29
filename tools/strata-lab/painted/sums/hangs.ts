// @ts-nocheck (runs in Node, whose types this project does not have)
// Does water on the rice terraces hang over the wall below it? On the land's own points, 2 m apart, as they are drawn, round the day's way: how many wet ones have ground, or other water, over 0.3 m lower right beside them.
// (It did, at 16 to 28 of a hundred: the owner's films of 2026-12-24.)   npx tsx tools/strata-lab/painted/sums/hangs.ts 20261224 20261225 ...
import { generateWorld } from "../../../../engine/strata/world2d";
import { pointAt } from "../../vista/journey";
import { G, biomeAt, ground, setLand, shaped } from "../../vista/land";
import { REGIONS, countries, regionOf, shapeOf } from "../regions";
for (const seed of process.argv.slice(2).map(Number)) { const w = generateWorld(seed, { n: 512 }), L = countries(w); setLand(L); shaped(shapeOf(L, L.region)); const j = L.route, R = 90, seen = new Map(); let wet = 0, hang = 0, much = 0, n = 0, t = Date.now(), q = 0;
  for (let s = 0; s < 40000; s += 200) { const [x0, z0] = pointAt(j.coarse, j.coarseAt, j.from + s); if (REGIONS[regionOf(biomeAt(x0, z0))]?.name !== "Rice terraces") continue; n++; const cx = Math.round(x0 / 2), cz = Math.round(z0 / 2);
    for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { const k = (cz + a) * 1e6 + cx + b; if (!seen.has(k)) { const h = ground((cx + b) * 2, (cz + a) * 2); q++; seen.set(k, G.level > h ? [h, G.level] : [h, undefined]); } } }
  for (const [k, [h, l]] of seen) { if (l === undefined) continue; wet++; let m = 0; for (const d of [1, -1, 1e6, -1e6, 1e6 + 1, 1e6 - 1, -1e6 + 1, -1e6 - 1]) { const o = seen.get(k + d); if (o && o[1] === undefined) m = Math.max(m, l - o[0]); else if (o && o[1] !== undefined && o[1] < l - 0.5) m = Math.max(m, l - o[1]); } if (m > 0.3) hang++; if (m > 1) much++; }
  console.log(`${seed}: ${n} places, ${(100 * wet / seen.size).toFixed(1)}% wet; of the wet points ${(100 * hang / wet).toFixed(1)}% with ground or water over 0.3 m lower right beside them, ${(100 * much / wet).toFixed(1)}% over 1 m; ${(1000 * (Date.now() - t) / q).toFixed(2)} us a point`); }
