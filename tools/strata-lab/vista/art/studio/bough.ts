// A close look at the bough trees (recipes/bough.ts), as drawn: one row per kind, one tree per seed,
// standing on a line. For how Vista shows them at each size, use sheet.ts.
//
//   npx tsx tools/strata-lab/vista/art/studio/bough.ts OUT.png [--h=128] [--scale=4] [--seeds=1,2,3]
//       [--kinds=oak,pine,spruce,birch,poplar] [--bg=#9fb4c4]
import { png } from "../../harness/lib.mjs";
import { useStyleRamps } from "../palette";
import { BOUGH_KINDS, boughTree } from "../recipes/bough";

const args = process.argv.slice(2),
  arg = (n: string, d: string) => args.find((a) => a.startsWith(`--${n}=`))?.split("=")[1] ?? d,
  outFile = args.find((a) => !a.startsWith("--")) ?? "/tmp/bough.png",
  H = Number(arg("h", "128")),
  S = Number(arg("scale", "4")),
  kinds = arg("kinds", BOUGH_KINDS.join(",")).split(","),
  seeds = arg("seeds", "1,2,3").split(",").map(Number),
  bg = [1, 3, 5].map((i) => parseInt(arg("bg", "#9fb4c4").slice(i, i + 2), 16));
useStyleRamps(true);
const t0 = performance.now(),
  rows = kinds.map((k) => seeds.map((s, i) => boughTree(H, s, k, { variant: i }))),
  ms = (performance.now() - t0) / (kinds.length * seeds.length),
  gap = 8,
  rowW = rows.map((r) => r.reduce((a, t) => a + t.w + gap, gap)),
  Wt = Math.max(...rowW) * S,
  Ht = (H + 6) * S * rows.length,
  img = new Uint8ClampedArray(Wt * Ht * 4);
for (let i = 0; i < Wt * Ht; i++) img.set([...bg, 255], i * 4);
rows.forEach((row, ri) => {
  let x0 = gap;
  for (const t of row) {
    const top = ri * (H + 6) + (H + 3) - t.ay; // every tree's foot on the row's ground line
    for (let y = 0; y < t.h; y++)
      for (let x = 0; x < t.w; x++) {
        const q = (y * t.w + x) * 4;
        if (!t.data[q + 3]) continue;
        const c = [t.data[q], t.data[q + 1], t.data[q + 2], 255];
        for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) img.set(c, (((top + y) * S + dy) * Wt + (x0 + x) * S + dx) * 4);
      }
    x0 += t.w + gap;
  }
});
console.log(png(outFile, Wt, Ht, img, 1), `(${ms.toFixed(0)} ms a tree at ${H} px)`);
