// A lineup in Node: sprites standing side by side on one ground line, as Vista shows them at one
// height, wrapping into rows. For comparing species and variants at a glance.
//
//   npx tsx tools/strata-lab/vista/art/studio/lineup.ts NAMES [H] [OUT.png] [--old] [--scale=2] [--per=8]
//   NAMES: kinds or slot names, comma-separated (every variant of a kind).
import { out, png } from "../../harness/lib.mjs";
import { indexMode } from "../../draw";
import { slotDefs } from "../../sprites";
import { kindOf, previewAll } from "../index";
import { shown } from "./shown";

const flags = process.argv.filter((a) => a.startsWith("--")),
  [namesArg, hArg, file] = process.argv.slice(2).filter((a) => !a.startsWith("--")),
  opt = (k: string, d: number) => Number(flags.find((f) => f.startsWith(`--${k}=`))?.split("=")[1] ?? d),
  H = Number(hArg ?? 128),
  per = opt("per", 8),
  want = (namesArg ?? "").split(",").map((s) => s.trim()).filter(Boolean);
previewAll(!flags.includes("--old"));
indexMode(false);
const defs = slotDefs(),
  picked = want.flatMap((w) => defs.map((d, i) => ({ d, i })).filter(({ d }) => d.name === w || kindOf(d.name) === w)),
  ims = picked.map(({ d, i }) => shown(d, 1000 + i * 131, H)),
  pad = 6,
  rows: (typeof ims)[] = [];
for (let k = 0; k < ims.length; k += per) rows.push(ims.slice(k, k + per));
const rowW = rows.map((r) => r.reduce((t, im) => t + im.w + pad, pad)),
  rowUp = rows.map((r) => Math.max(...r.map((im) => im.ay))),
  rowDown = rows.map((r) => Math.max(...r.map((im) => im.h - im.ay))),
  W = Math.max(...rowW),
  Ht = rows.reduce((t, _, k) => t + rowUp[k] + rowDown[k] + pad, pad),
  img = new Uint8Array(W * Ht * 4);
for (let k = 0; k < W * Ht; k++) img.set([196, 202, 186, 255], k * 4);
let y0 = pad;
rows.forEach((r, k) => {
  let x0 = pad;
  const ground = y0 + rowUp[k];
  for (let x = 0; x < W; x++) img.set([150, 156, 138, 255], (ground * W + x) * 4);
  for (const im of r) {
    for (let y = 0; y < im.h; y++)
      for (let x = 0; x < im.w; x++) {
        const s = (y * im.w + x) * 4;
        if (im.data[s + 3]) img.set([im.data[s], im.data[s + 1], im.data[s + 2], 255], ((ground - im.ay + y) * W + x0 + x) * 4);
      }
    x0 += im.w + pad;
  }
  y0 += rowUp[k] + rowDown[k] + pad;
});
console.log(png(file ?? out("studio/lineup.png"), W, Ht, img, opt("scale", 2)), picked.map((p) => p.d.name).join(", "));
