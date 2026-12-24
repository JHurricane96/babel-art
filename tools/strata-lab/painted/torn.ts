// Does a tree tear as one version of it becomes the next? Half way over, a triangle of its wood whose corners go to different limbs would be a sheet across the crown.
// Arithmetic only, some 20 s for every tree, land and rock:   npx tsx tools/strata-lab/painted/torn.ts [kind]
import { TREE_KINDS } from "../vista/common";
import { AUTUMN, LAND_NAMES } from "./lands";
import { grown } from "./trees";

declare const process: { argv: string[]; exitCode?: number };

const only = process.argv[2],
  name = (k: number) => LAND_NAMES[k] ?? TREE_KINDS[k % AUTUMN].name,
  kinds = [...TREE_KINDS.keys(), ...Object.keys(LAND_NAMES).map(Number)].filter((k) => !only || name(k) === only);
let bad = 0;
for (const kind of kinds)
  for (const lod of [0, 1]) {
    let torn = 0,
      worst = 0;
    for (const seed of [1, 2, 3]) {
      const g = grown(kind, seed, lod),
        side = (p: ArrayLike<number>, w: number, a: number, b: number) => Math.hypot(p[a * w] - p[b * w], p[a * w + 1] - p[b * w + 1], p[a * w + 2] - p[b * w + 2]),
        most = (p: ArrayLike<number>, w: number, t: number) => Math.max(side(p, w, g.idx[t], g.idx[t + 1]), side(p, w, g.idx[t + 1], g.idx[t + 2]), side(p, w, g.idx[t + 2], g.idx[t]));
      for (let t = 0; t < g.idx.length; t += 3) {
        if (g.more[g.idx[t] * 4] > 127) continue;
        const then = most(g.to!, 4, t) / 16383.5;
        if (then > 1.6 * most(g.pos, 3, t) + 0.035) torn++, (worst = Math.max(worst, then));
      }
    }
    if (torn) bad++, console.log(`BAD  ${name(kind)}, version ${lod}: ${torn} triangles of its wood are drawn out, the worst to ${worst.toFixed(2)} of its height`);
  }
console.log(`${bad ? "BAD" : "ok "}  ${kinds.length} kinds, 3 of each, as versions 0 and 1 become the next`);
process.exitCode = bad ? 1 : 0;
