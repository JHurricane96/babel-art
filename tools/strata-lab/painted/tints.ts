// Does a petal turn into a green leaf as one version of a plant becomes the next, or shrink to a sliver on its way? Each single leaf of a version grows into one of the next's: of its own colour, never
// much smaller half way than at either end, and near by (the flowers of the jungle, 21.77 km of 20261223). What hangs together is not asked. Arithmetic only, 15 s:   npx tsx tools/strata-lab/painted/tints.ts [kind]
import { TREE_KINDS } from "../vista/common";
import { AUTUMN, LAND_NAMES } from "./lands";
import { LOW_NAMES } from "./low";
import { grown } from "./trees";

declare const process: { argv: string[]; exitCode?: number };

const only = process.argv[2],
  name = (k: number) => LAND_NAMES[k] ?? LOW_NAMES[k] ?? TREE_KINDS[k % AUTUMN].name,
  kinds = [...TREE_KINDS.keys(), ...Object.keys(LAND_NAMES).map(Number), ...Object.keys(LOW_NAMES).map(Number)].filter((k) => !only || name(k) === only);
let bad = 0,
  looked = 0;
for (const kind of kinds)
  for (const lod of [0, 1]) {
    let other = 0,
      thin = 0,
      fly = 0,
      all = 0,
      worst = 0;
    for (const seed of [0, 1, 2, 3]) {
      let g;
      try {
        g = grown(kind, seed, lod);
      } catch {
        continue; // (a kind with pictures only)
      }
      const uses = new Uint8Array(g.pos.length / 3),
        e = (a: ArrayLike<number>, i: number) => Math.sqrt(a[i] / 65535),
        size = (p: number[][]) => Math.hypot(...[0, 1, 2].map((q) => { const [a, b] = [(q + 1) % 3, (q + 2) % 3]; return (p[1][a] - p[0][a]) * (p[2][b] - p[0][b]) - (p[1][b] - p[0][b]) * (p[2][a] - p[0][a]); })) / 2;
      for (const v of g.idx) uses[v]++;
      for (let t = 0; t < g.idx.length; t += 3) {
        const v = [g.idx[t], g.idx[t + 1], g.idx[t + 2]];
        if (g.more[v[0] * 4] < 128 || uses[v[0]] + uses[v[1]] + uses[v[2]] !== 3) continue;
        const is = v.map((p) => [0, 1, 2].map((q) => g.pos[p * 3 + q])),
          then = v.map((p) => [0, 1, 2].map((q) => g.to![p * 4 + q] / 16383.5)),
          [a, b, half] = [size(is), size(then), size(is.map((p, i) => p.map((x, q) => (x + then[i][q]) / 2)))];
        all++;
        // (what dwindles to nothing may be of any colour)
        if (b < a * 0.02) continue;
        const off = Math.hypot(...[0, 1, 2].map((q) => e(g.col, v[0] * 3 + q) - e(g.toCol!, v[0] * 4 + q)));
        if (off > 0.45) other++, (worst = Math.max(worst, off));
        if (half < 0.3 * Math.min(a, b)) thin++;
        // (from middle to middle, over as much as it is long itself)
        if (Math.hypot(...[0, 1, 2].map((q) => (is[0][q] + is[1][q] + is[2][q] - then[0][q] - then[1][q] - then[2][q]) / 3)) > 0.12 + Math.max(...then.map((p, i) => Math.hypot(...p.map((x, q) => x - then[(i + 1) % 3][q]))))) fly++;
      }
    }
    looked += +(all > 0);
    if (other + thin + fly > all * 0.02) bad++, console.log(`BAD  ${name(kind)} (${kind}), version ${lod}: of ${all} single leaves ${other} become one of quite another colour${other ? ` (by ${worst.toFixed(2)} at most)` : ""}, ${thin} are slivers half way, ${fly} fly further than an eighth of its height`);
  }
console.log(`${bad ? "BAD" : "ok "}  ${looked} versions with single leaves, ${bad} in which more than 2 in 100 do any of that`);
process.exitCode = bad ? 1 : 0;
