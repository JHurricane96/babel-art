// Check: is every sprite one piece? Finds parts not joined to the part standing on the ground
// (8-connected), in the big drawing and as Vista shows it at several heights: floating leaf
// tufts, a limb that misses its clusters, a flower off its stem, a stone hanging beside a rock.
// Kinds in FLOATS (index.ts: floating rocks and such) need only be one piece.
// Exits 1 if any are found. Run it for each direction (ART_STYLE=a|b|c).
//
//   npx tsx tools/strata-lab/vista/art/studio/connected.ts [KINDS] [--heights=24,48,96,160] [--min=1]
//   KINDS: comma-separated (default: every kind with a recipe).
import { type Img, indexMode, lastRamps } from "../../draw";
import { planOf, SMALL } from "../../pack";
import { slotDefs } from "../../sprites";
import { FLOATS, RECIPES, kindOf, previewAll } from "../index";
import { loose } from "./loose";
import { shown } from "./shown";

const flags = process.argv.filter((a) => a.startsWith("--")),
  [kindsArg] = process.argv.slice(2).filter((a) => !a.startsWith("--")),
  opt = (k: string, d: string) => flags.find((f) => f.startsWith(`--${k}=`))?.split("=")[1] ?? d,
  heights = opt("heights", "24,48,96,160").split(",").map(Number),
  min = Number(opt("min", "1")),
  kinds = kindsArg ? kindsArg.split(",") : Object.keys(RECIPES);
previewAll(true);
void lastRamps;

const defs = slotDefs();
let bad = 0,
  checked = 0;
for (const [slot, d] of defs.entries()) {
  if (!kinds.includes(kindOf(d.name)) || !RECIPES[kindOf(d.name)]) continue;
  const seed = 1000 + slot * 131,
    plan = planOf(d),
    big = plan.E > SMALL ? plan.E : plan.K;
  indexMode(true);
  const tests: [string, Img][] = [[`${big} drawn`, d.draw(big, seed)]];
  indexMode(false);
  for (const H of heights) if (H <= plan.K) tests.push([`${H} shown`, shown(d, seed, H)]);
  for (const [what, im] of tests) {
    checked++;
    const l = loose(im, FLOATS.has(kindOf(d.name)), min);
    if (!l.length) continue;
    bad++;
    console.log(`${d.name.padEnd(12)} ${what.padEnd(10)} ${l.length} loose part${l.length > 1 ? "s" : ""}: ${l.slice(0, 4).map(([n, x, y]) => `${n} px at ${x},${y}`).join("; ")}`);
  }
}
console.log(bad ? `${bad} of ${checked} images have loose parts` : `all ${checked} images in one piece`);
process.exit(bad ? 1 : 0);
