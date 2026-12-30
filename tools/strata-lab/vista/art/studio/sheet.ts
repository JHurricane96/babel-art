// A contact sheet of sprites in Node (no browser, about a second): each kind at each height, a few
// variants, coloured as drawn (index-mode colours come from the place in Vista; here each recipe's
// own sample colours), as Vista shows them (studio/shown.ts; --drawn: as drawn at each size). With
// --old, the old drawings instead, to compare. ART_STYLE=a|b|c picks the direction (style.ts).
//
//   npx tsx tools/strata-lab/vista/art/studio/sheet.ts KINDS [HEIGHTS] [OUT.png] [--old] [--variants=3] [--scale=3]
//   KINDS: comma-separated kinds or slot names ("oak,boulder", "sage 1"); HEIGHTS: px (default 12,24,48,96,192).
import { out, png } from "../../harness/lib.mjs";
import { indexMode } from "../../draw";
import { slotDefs } from "../../sprites";
import { kindOf, previewAll } from "../index";
import { shown } from "./shown";

const flags = process.argv.filter((a) => a.startsWith("--")),
  [kindsArg, heightsArg, file] = process.argv.slice(2).filter((a) => !a.startsWith("--")),
  opt = (k: string, d: number) => Number(flags.find((f) => f.startsWith(`--${k}=`))?.split("=")[1] ?? d),
  heights = (heightsArg ?? "12,24,48,96,192").split(",").map(Number),
  variants = opt("variants", 3),
  scale = opt("scale", 3),
  want = (kindsArg ?? "").split(",").map((s) => s.trim()).filter(Boolean);
previewAll(!flags.includes("--old"));
const defs = slotDefs(),
  picked = defs.map((d, slot) => ({ d, slot })).filter(({ d }) => want.some((w) => d.name === w || kindOf(d.name) === w));
if (!picked.length) {
  console.log(`say which; kinds are: ${[...new Set(defs.map((d) => kindOf(d.name)))].join(", ")}`);
  process.exit(1);
}
// Rows: one per slot (a few variants per kind); columns: heights.
const rows: { name: string; slot: number }[] = [];
for (const w of want) rows.push(...picked.filter(({ d }) => d.name === w || kindOf(d.name) === w).slice(0, variants).map(({ d, slot }) => ({ name: d.name, slot })));
indexMode(false);
const cells = rows.map(({ slot }) => heights.map((H) => (flags.includes("--drawn") ? defs[slot].draw(H, 1000 + slot * 131) : shown(defs[slot], 1000 + slot * 131, H)))),
  pad = 8,
  colW = heights.map((_, j) => Math.max(...cells.map((r) => r[j].w))),
  rowH = cells.map((r) => Math.max(...r.map((im) => im.h))),
  W = colW.reduce((t, w) => t + w + pad, pad),
  H = rowH.reduce((t, h) => t + h + pad, pad),
  img = new Uint8Array(W * H * 4);
for (let k = 0; k < W * H; k++) img.set([196, 202, 186, 255], k * 4);
let y0 = pad;
cells.forEach((r, i) => {
  let x0 = pad;
  r.forEach((im, j) => {
    for (let y = 0; y < im.h; y++)
      for (let x = 0; x < im.w; x++) {
        const s = (y * im.w + x) * 4;
        if (im.data[s + 3]) img.set([im.data[s], im.data[s + 1], im.data[s + 2], 255], ((y0 + rowH[i] - im.h + y) * W + x0 + x) * 4);
      }
    x0 += colW[j] + pad;
  });
  y0 += rowH[i] + pad;
});
console.log(png(file ?? out("studio/sheet.png"), W, H, img, scale), rows.map((r) => r.name).join(", "));
