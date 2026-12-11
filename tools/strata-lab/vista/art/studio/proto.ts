// The tree prototype beside the current drawings: each row a tree (six seeds of each species),
// standing on one ground line at 24, 48, 96 and 192 px, new (drawn at that size) then current (as
// Vista shows it now). Prints draw times and any loose parts.
//
//   ART_STYLE=a npx tsx tools/strata-lab/vista/art/studio/proto.ts [OUT.png] [--scale=2] [--sizes=24,48,96,192] [--kinds=oak,spruce] [--seeds=6]
import { out, png } from "../../harness/lib.mjs";
import { type Img, indexMode } from "../../draw";
import { slotDefs } from "../../sprites";
import { kindOf, previewAll } from "../index";
import { grownOak, grownSpruce } from "../recipes/grown";
import { loose } from "./loose";
import { looseEnds } from "../recipes/grown";
import { shown } from "./shown";

const flags = process.argv.filter((a) => a.startsWith("--")),
  [file] = process.argv.slice(2).filter((a) => !a.startsWith("--")),
  opt = (k: string, d: string) => flags.find((f) => f.startsWith(`--${k}=`))?.split("=")[1] ?? d,
  sizes = opt("sizes", "24,48,96,192").split(",").map(Number),
  kinds = opt("kinds", "oak,spruce").split(","),
  seeds = Number(opt("seeds", "6")),
  scale = Number(opt("scale", "2")),
  current = !flags.includes("--new-only");
previewAll(true);
indexMode(false);
const GROW: Record<string, (H: number, s: number) => Img> = { oak: (H, s) => grownOak(H, s), spruce: (H, s) => grownSpruce(H, s) },
  defs = slotDefs(),
  rows: Img[][] = [],
  times: Record<string, number[]> = {};
let bad = 0;
for (const kind of kinds) {
  const slots = defs.map((d, i) => ({ d, i })).filter(({ d }) => kindOf(d.name) === kind).slice(0, seeds);
  for (const { d, i } of slots) {
    const seed = 1000 + i * 131,
      row: Img[] = [];
    for (const H of sizes) {
      const t = performance.now(),
        im = GROW[kind](H, seed);
      (times[`${kind} ${H}`] ??= []).push(performance.now() - t);
      const l = loose(im);
      if (looseEnds) (bad++, console.log(`${d.name} new ${H}: ${looseEnds} limb ends in the open`));
      if (l.length) (bad++, console.log(`${d.name} new ${H}: ${l.length} loose (${l.map((p) => `${p[0]} px at ${p[1]},${p[2]} of ${im.w}x${im.h}`).join("; ")})`));
      row.push(im);
    }
    if (current) for (const H of sizes) row.push(shown(d, seed, H));
    rows.push(row);
  }
}
for (const [k, v] of Object.entries(times)) console.log(`${k.padEnd(12)} ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)} ms`);
console.log(bad ? `${bad} new drawings with loose parts` : "new drawings all in one piece");
// Lay out: rows on ground lines; a wider gap between new and current.
const pad = 6,
  gap = 28,
  up = rows.map((r) => Math.max(...r.map((im) => im.ay))),
  down = rows.map((r) => Math.max(...r.map((im) => im.h - im.ay))),
  colW = rows[0].map((_, j) => Math.max(...rows.map((r) => r[j].w))),
  W = colW.reduce((t, w, j) => t + w + (j === sizes.length ? gap : pad), pad),
  Ht = rows.reduce((t, _, k) => t + up[k] + down[k] + pad, pad),
  img = new Uint8Array(W * Ht * 4);
for (let k = 0; k < W * Ht; k++) img.set([196, 202, 186, 255], k * 4);
let y0 = pad;
rows.forEach((r, k) => {
  const ground = y0 + up[k];
  for (let x = 0; x < W; x++) img.set([150, 156, 138, 255], (ground * W + x) * 4);
  let x0 = pad;
  r.forEach((im, j) => {
    if (j === sizes.length) x0 += gap - pad;
    const cx = x0 + Math.floor((colW[j] - im.w) / 2);
    for (let y = 0; y < im.h; y++)
      for (let x = 0; x < im.w; x++) {
        const s = (y * im.w + x) * 4;
        if (im.data[s + 3]) img.set([im.data[s], im.data[s + 1], im.data[s + 2], 255], ((ground - im.ay + y) * W + cx + x) * 4);
      }
    x0 += colW[j] + pad;
  });
  y0 += up[k] + down[k] + pad;
});
console.log(png(file ?? out("studio/proto.png"), W, Ht, img, scale));
