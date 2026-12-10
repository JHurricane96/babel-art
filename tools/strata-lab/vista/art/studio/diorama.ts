// A diorama in Node (no browser, a few seconds): a small scene with sprites of every kind standing
// at their real sizes and distances, seen through Vista's lens (980 x 637 art pixels), on simple
// ground under a simple sky, hazed with distance. For judging sprites together, in context, before
// they go into the world. The ground, sky and placement here are plain stand-ins, not Vista's.
//
//   npx tsx tools/strata-lab/vista/art/studio/diorama.ts [SCENE] [OUT.png] [--old] [--scale=2]
//   SCENE: meadow (default) or dry. --old: the old drawings, to compare.
import { out, png } from "../../harness/lib.mjs";
import { indexMode, type Img } from "../../draw";
import { TREE_KINDS, mulberry } from "../../common";
import { ART_H, ART_W, F, HORIZON } from "../../render";
import { slotDefs } from "../../sprites";
import { kindOf, previewAll } from "../index";
import { shown } from "./shown";
import { hash } from "../kit";

const flags = process.argv.filter((a) => a.startsWith("--")),
  [sceneArg, file] = process.argv.slice(2).filter((a) => !a.startsWith("--")),
  scale = Number(flags.find((f) => f.startsWith("--scale="))?.split("=")[1] ?? 2),
  scene = sceneArg ?? "meadow";
previewAll(!flags.includes("--old"));
indexMode(false);
const defs = slotDefs(),
  slots = new Map(defs.map((d, i) => [d.name, i])),
  ofKind = (k: string) => defs.map((d, i) => ({ d, i })).filter(({ d }) => kindOf(d.name) === k || d.name === k).map(({ i }) => i);

/** A group of one kind: so many, around a centre (distance m, across m), spread so far. */
interface Patch {
  kind: string;
  n: number;
  d: [number, number];
  x: [number, number];
  /** Height in metres (trees: their kind's range; else the slot's). */
  h?: [number, number];
}
const SCENES: Record<string, { ground: number[]; patches: Patch[] }> = {
  meadow: {
    ground: [112, 140, 70],
    patches: [
      { kind: "oak", n: 10, d: [70, 130], x: [-60, -5] },
      { kind: "beech", n: 8, d: [80, 140], x: [10, 70] },
      { kind: "spruce", n: 10, d: [110, 170], x: [-20, 60] },
      { kind: "birch", n: 5, d: [55, 80], x: [30, 50] },
      { kind: "shrub", n: 8, d: [35, 60], x: [-30, 10] },
      { kind: "shrub2", n: 6, d: [40, 65], x: [15, 40] },
      { kind: "boulder", n: 3, d: [25, 45], x: [-12, 12] },
      { kind: "stone", n: 10, d: [6, 30], x: [-10, 10] },
      { kind: "grass", n: 160, d: [4, 30], x: [-12, 12] },
      { kind: "tallgrass", n: 40, d: [8, 35], x: [6, 18] },
      { kind: "daisy", n: 40, d: [6, 18], x: [-10, -2] },
      { kind: "spike", n: 20, d: [10, 22], x: [2, 9] },
      { kind: "umbel", n: 14, d: [14, 26], x: [-14, -6] },
    ],
  },
  // Only the kinds with recipes so far, the meadow as thick as Vista should be able to make it.
  lush: {
    ground: [104, 132, 64],
    patches: [
      { kind: "oak", n: 8, d: [60, 120], x: [-60, -10] },
      { kind: "beech", n: 6, d: [70, 130], x: [15, 70] },
      { kind: "maple", n: 4, d: [50, 90], x: [-20, 20] },
      { kind: "spruce", n: 12, d: [100, 170], x: [-30, 50] },
      { kind: "fir", n: 6, d: [90, 150], x: [40, 90] },
      { kind: "shrub", n: 10, d: [25, 55], x: [-30, 10] },
      { kind: "shrub2", n: 8, d: [30, 60], x: [12, 40] },
      { kind: "boulder", n: 2, d: [30, 50], x: [-14, 14] },
      { kind: "stone", n: 5, d: [8, 30], x: [-10, 10] },
      { kind: "grass", n: 700, d: [4, 40], x: [-14, 14] },
      { kind: "grass2", n: 400, d: [4, 40], x: [-14, 14] },
      { kind: "daisy", n: 160, d: [5, 26], x: [-12, 4] },
      { kind: "daisy", n: 80, d: [10, 30], x: [2, 14] },
    ],
  },
  // A mixed wood: many species together, an understory of bushes, a glade of grass in front.
  forest: {
    ground: [92, 118, 58],
    patches: [
      { kind: "oak", n: 7, d: [40, 110], x: [-50, -5] },
      { kind: "beech", n: 6, d: [60, 130], x: [0, 50] },
      { kind: "maple", n: 4, d: [45, 90], x: [10, 45] },
      { kind: "birch", n: 7, d: [30, 70], x: [-30, 10] },
      { kind: "poplar", n: 4, d: [70, 130], x: [-60, -20] },
      { kind: "spruce", n: 8, d: [90, 160], x: [-40, 40] },
      { kind: "fir", n: 6, d: [80, 150], x: [20, 80] },
      { kind: "larch", n: 4, d: [60, 120], x: [-20, 20] },
      { kind: "pine", n: 5, d: [70, 140], x: [40, 90] },
      { kind: "shrub", n: 14, d: [20, 60], x: [-30, 30] },
      { kind: "shrub2", n: 10, d: [25, 70], x: [-25, 35] },
      { kind: "boulder", n: 2, d: [25, 50], x: [-12, 12] },
      { kind: "stone", n: 4, d: [8, 25], x: [-10, 10] },
      { kind: "grass", n: 500, d: [4, 35], x: [-14, 14] },
      { kind: "grass2", n: 300, d: [4, 35], x: [-14, 14] },
      { kind: "daisy", n: 80, d: [6, 24], x: [-12, 12] },
    ],
  },
  desert: {
    ground: [196, 168, 110],
    patches: [
      { kind: "saguaro", n: 12, d: [18, 110], x: [-40, 40] },
      { kind: "shrub", n: 10, d: [20, 70], x: [-30, 30] },
      { kind: "boulder", n: 4, d: [20, 60], x: [-20, 20] },
      { kind: "stone", n: 12, d: [6, 35], x: [-12, 12] },
      { kind: "dry grass", n: 260, d: [4, 40], x: [-14, 14] },
    ],
  },
  dry: {
    ground: [196, 168, 110],
    patches: [
      { kind: "acacia", n: 5, d: [60, 140], x: [-50, 50] },
      { kind: "juniper", n: 8, d: [40, 110], x: [-40, 30] },
      { kind: "saguaro", n: 8, d: [20, 90], x: [-30, 30] },
      { kind: "sage", n: 60, d: [6, 50], x: [-16, 16] },
      { kind: "barrel", n: 8, d: [6, 25], x: [-8, 8] },
      { kind: "pricklypear", n: 6, d: [8, 30], x: [-12, 12] },
      { kind: "rubble", n: 12, d: [6, 35], x: [-10, 10] },
      { kind: "slab", n: 3, d: [20, 45], x: [-15, 15] },
      { kind: "dry grass", n: 90, d: [4, 30], x: [-12, 12] },
    ],
  },
};
const S = SCENES[scene];
if (!S) throw new Error(`scenes: ${Object.keys(SCENES).join(", ")}`);
const CAM_H = 4,
  HAZE = [201, 217, 230],
  haze = (d: number) => Math.min(0.85, Math.floor(Math.log2(Math.max(1, d / 15))) * 0.1),
  img = new Uint8Array(ART_W * ART_H * 4);
// Sky, then ground hazed by distance.
for (let y = 0; y < ART_H; y++)
  for (let x = 0; x < ART_W; x++) {
    let c: number[];
    if (y < HORIZON) {
      const t = y / HORIZON;
      c = [92 + (201 - 92) * t, 143 + (217 - 143) * t, 204 + (230 - 204) * t];
    } else {
      const d = (CAM_H * F) / Math.max(0.5, y - HORIZON + 0.5),
        a = haze(d),
        // (Plain ground, a little grain at 2 px.)
        g = S.ground.map((v) => v * (0.95 + 0.07 * hash(x >> 1, y >> 1, 3)));
      c = g.map((v, k) => v * (1 - a) + HAZE[k] * a);
    }
    img.set([c[0], c[1], c[2], 255], (y * ART_W + x) * 4);
  }
// Things, farthest first.
const R = mulberry(7),
  things: { slot: number; d: number; x: number; h: number; flip: boolean }[] = [];
for (const p of S.patches) {
  const kinds = ofKind(p.kind);
  if (!kinds.length) {
    console.warn(`no sprites of kind ${p.kind}`);
    continue;
  }
  const tree = TREE_KINDS.find((k) => k.name === p.kind),
    cd = p.d[0] + (p.d[1] - p.d[0]) * R(),
    cx = p.x[0] + (p.x[1] - p.x[0]) * R();
  for (let k = 0; k < p.n; k++) {
    // Clumped round the patch's centre, the rest of its range thinner.
    const near = R() < 0.7,
      d = near ? cd * (0.85 + 0.3 * R()) : p.d[0] + (p.d[1] - p.d[0]) * R(),
      x = near ? cx + (R() - 0.5) * (p.x[1] - p.x[0]) * 0.5 : p.x[0] + (p.x[1] - p.x[0]) * R(),
      slot = kinds[Math.floor(R() * kinds.length)],
      h = tree ? tree.h[0] + (tree.h[1] - tree.h[0]) * R() : defs[slot].worldH * (0.8 + 0.4 * R());
    things.push({ slot, d, x, h, flip: R() < 0.5 });
  }
}
things.sort((a, b) => b.d - a.d);
const cache = new Map<string, Img>();
for (const t of things) {
  const H = Math.round((t.h * F) / t.d);
  if (H < 2) continue;
  const key = `${t.slot}:${H}`;
  let im = cache.get(key);
  if (!im) cache.set(key, (im = shown(defs[t.slot], 1000 + t.slot * 131, H)));
  const sx = Math.round(ART_W / 2 + (F * t.x) / t.d),
    sy = Math.round(HORIZON + (CAM_H * F) / t.d),
    a = haze(t.d);
  for (let y = 0; y < im.h; y++)
    for (let x = 0; x < im.w; x++) {
      const s = (y * im.w + (t.flip ? im.w - 1 - x : x)) * 4;
      if (!im.data[s + 3]) continue;
      const X = sx - (t.flip ? im.w - im.ax : im.ax) + x,
        Y = sy - im.ay + y;
      if (X < 0 || Y < 0 || X >= ART_W || Y >= ART_H) continue;
      img.set([0, 1, 2].map((k) => im.data[s + k] * (1 - a) + HAZE[k] * a).concat(255), (Y * ART_W + X) * 4);
    }
}
void slots;
console.log(png(file ?? out(`studio/diorama-${scene}${flags.includes("--old") ? "-old" : ""}.png`), ART_W, ART_H, img, scale), `${things.length} things`);
