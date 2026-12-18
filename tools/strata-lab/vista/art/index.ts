// The artist's recipes, and which of them Vista draws.
//
// A recipe draws one kind of sprite at a height in pixels (see kit.ts), keyed by the kind's name as
// Vista's slots call it: a slot "oak 2" is kind "oak", variant 2; "dry grass" is kind "dry grass".
// Vista keeps its old drawing for a kind until its recipe is listed in LIVE. The studio, and Vista
// with ?art in its address, show every recipe whether live or not.
import type { Img } from "../draw";
import { LEAF_HEX } from "../trees";
import { boughTree } from "./recipes/bough";
import { barrel, pricklypear, saguaro } from "./recipes/succulent";
import { heather } from "./recipes/mound";
import { cup, flower, grass, reed, sedge, spike, tallgrass, umbel } from "./recipes/herb";
import { type Lith, rockOf } from "./recipes/stonework";
import { useStyleRamps, useRockColour } from "./palette";

export interface Recipe {
  /** The sprite at H px tall (in index mode when isIndexMode(): see kit.ts), for a seed and variant. */
  draw(H: number, seed: number, variant: number): Img;
  /** The heights Vista draws it at (trees and shrubs; whole numbers from 13 to 384). Each height
   * shown is the smallest of these at least that tall, shrunk by rows and columns. None: 256 only. */
  sizes?: number[];
}
// A tree drawn once at 256 px and shrunk to 24 is scraps: it is drawn at each of these heights, by
// the same recipe (the same tree at any height for a seed), and shrunk only to the next one down.
const SIZES = [14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 36, 40, 48, 64, 96, 128, 256];
const tree = (kind: string): Recipe => ({ draw: (H, s, v) => boughTree(H, s, kind, { variant: v }), sizes: SIZES });
// (`more`: extra heights to draw. A plant of thin spikes loses a tip when a drawing is shown much
// smaller than it was made, so it is drawn at closer steps.)
const bush = (kind: string, top: number, more: number[] = []): Recipe => ({ draw: (H, s, v) => boughTree(H, s, kind, { variant: v }), sizes: [...SIZES.filter((h) => h < top && h !== 128), ...more, top].sort((x, y) => x - y) });
const LITHS: Lith[] = ["granite", "sandstone", "limestone", "basalt", "shale"],
  ROLES = ["stone", "boulder", "slab", "rubble", "erratic", "outcrop"] as const;
export const RECIPES: Record<string, Recipe> = {
  // The bough style (STYLE.md, approved 16 Dec).
  oak: tree("oak"),
  beech: tree("beech"),
  maple: tree("maple"),
  birch: tree("birch"),
  poplar: tree("poplar"),
  spruce: tree("spruce"),
  fir: tree("fir"),
  larch: tree("larch"),
  pine: tree("pine"),
  "stone-pine": tree("stone-pine"),
  cypress: tree("cypress"),
  juniper: tree("juniper"),
  acacia: tree("acacia"),
  olive: tree("olive"),
  willow: tree("willow"),
  palm: tree("palm"),
  "fan-palm": tree("fan-palm"),
  "tree-fern": tree("tree-fern"),
  banana: tree("banana"),
  baobab: tree("baobab"),
  "joshua-tree": tree("joshua-tree"),
  snag: tree("snag"),
  shrub: tree("shrub"),
  shrub2: tree("shrub2"),
  // Bush species (17 Dec; not live). A bush is drawn no bigger than it is ever seen: the low
  // ones to 96 px, the middling to 160, the tall to 256.
  gorse: bush("gorse", 96),
  mastic: bush("mastic", 96),
  lavender: bush("lavender", 96, [34, 38, 44, 56, 80]),
  rabbitbrush: bush("rabbitbrush", 96),
  thornbush: bush("thornbush", 96),
  "dwarf-birch": bush("dwarf-birch", 96),
  "mountain-pine": bush("mountain-pine", 96),
  bramble: bush("bramble", 96),
  lantana: bush("lantana", 96),
  aroid: bush("aroid", 96),
  // Low plants on the same painter. (Heather, sage and rosettes are drawn once at 128 px, moss and
  // cushions at 64; ferns at every height.)
  heather: { draw: (H, s) => heather(H, s) },
  sage: { draw: (H, s) => boughTree(H, s, "sage") },
  rosette: { draw: (H, s, v) => boughTree(H, s, "rosette", { variant: v }) },
  moss: { draw: (H, s) => boughTree(H, s, "moss") },
  cushion: { draw: (H, s) => boughTree(H, s, "cushion") },
  fern: { draw: (H, s) => boughTree(H, s, "fern") },
  fern2: { draw: (H, s) => boughTree(H, s, "fern2") },
  grass: { draw: (H, s) => grass(H, s) },
  grass2: { draw: (H, s) => grass(H, s + 31) },
  "dry grass": { draw: (H, s) => grass(H, s, { dry: true }) },
  tallgrass: { draw: (H, s) => tallgrass(H, s) },
  sedge: { draw: (H, s) => sedge(H, s) },
  reed: { draw: (H, s) => reed(H, s) }, // (cattails on both drawings: a plumed one beside them read as another plant)
  daisy: { draw: (H, s) => flower(H, s) },
  spike: { draw: (H, s) => spike(H, s) },
  umbel: { draw: (H, s) => umbel(H, s) },
  cup: { draw: (H, s) => cup(H, s) },
  // Rocks on their own painter (recipes/stonework.ts).
  boulder: { draw: (H, s) => rockOf("boulder", H, s) },
  stone: { draw: (H, s) => rockOf("stone", H, s) },
  slab: { draw: (H, s) => rockOf("slab", H, s) },
  rubble: { draw: (H, s) => rockOf("rubble", H, s) },
  erratic: { draw: (H, s) => rockOf("erratic", H, s) },
  outcrop: { draw: (H, s) => rockOf("outcrop", H, s) },
  // The same six roles in each kind of stone (`boulder-granite`, `slab-basalt`, ...): the shape a rock
  // takes comes from what it is made of.
  ...Object.fromEntries(LITHS.flatMap((lith) => ROLES.map((role) => [`${role}-${lith}`, { draw: (H: number, s: number) => rockOf(role, H, s, { lith }) }] as [string, Recipe]))),
  saguaro: { draw: (H, s) => saguaro(H, s) },
  barrel: { draw: (H, s) => barrel(H, s) },
  pricklypear: { draw: (H, s) => pricklypear(H, s) },
};
/** Kinds meant to float clear of the ground (floating rocks and such): the connected check asks
 * only that each be one piece, not that it touch the ground. */
export const FLOATS = new Set<string>([]);
/** Kinds Vista draws from their recipes. */
export const LIVE = new Set<string>([
  // Approved by the owner on the review page, round 2 (16 Dec); larch on the artist's call for a
  // kind the owner skipped ("I'll go with your judgement").
  "oak", "beech", "olive", "willow", "pine", "stone-pine", "fir", "larch", "palm", "banana", "snag", "shrub", "shrub2",
  // Approved on the review page, round 3 (16 Dec).
  "acacia", "maple", "spruce",
  "sage", "rosette", "fern", "fern2",
  "grass", "grass2", "dry grass", "tallgrass", "sedge", "reed", "daisy", "spike",
  "saguaro", "barrel",
  "rubble", "erratic",
  // On the artist's call, 16 Dec ("For the others I'll leave to your judgment for now"): the open
  // cards whose two blind reviewers averaged 6 or more. The owner can overrule on the review page.
  "tree-fern", "birch", "pricklypear", "outcrop",
  // The same rule after the next pass and its blind review (16 Dec, the owner: "go ahead with the
  // next pass"). Cypress came out again: reviewed twice more as a comparison, it scored 5 and 5,
  // which puts its four reviews at 5.5.
  "boulder", "baobab", "umbel",
  // Approved by the owner on the review page, round 7 (18 Dec): three bushes, and the rocks of
  // three stones (every role of each). Birch and outcrop, live already, were approved then too.
  "aroid", "thornbush", "lavender",
  // The fan palm on the owner's word of 18 Dec ("Fix floating fans then I think it's good to
  // go"): every long-stalked fan is now on a stalk that is drawn, and two blind reviewers of the
  // fixed drawing reported no floating fan (they scored it 6 and 5.5).
  "fan-palm",
  ...["basalt", "shale", "sandstone"].flatMap((lith) => ROLES.map((role) => `${role}-${lith}`)),
  // On the artist's call, 18 Dec ("ones where I didn't [leave notes] are up to your judgment"):
  // the cards the owner skipped whose two blind reviewers of the latest drawing averaged 6 or
  // more. Mastic 6.5, dwarf birch 6.25, lantana 6.5; granite 6.25 and limestone 6, every role of
  // each. The owner can overrule on the review page.
  "mastic", "dwarf-birch", "lantana",
  ...["granite", "limestone"].flatMap((lith) => ROLES.map((role) => `${role}-${lith}`)),
  // Approved by the owner on the review page, round 8 (18 Dec): the Joshua tree and the juniper.
  // He approved these then too, live already: baobab, boulder, dwarf birch, lantana, the granite
  // and limestone rocks, the fan palm (as the original drawing, put back on his word) and the
  // prickly pear (with its original shading; the smoother skin was declined). Mastic is live on
  // the artist's call still; tree fern and umbel he sent back, and their redraws are live on the
  // same rule as before.
  "joshua-tree", "juniper",
  // Round 9 (18 Dec): the owner approved the mastic as redrawn (it was live on the artist's call).
  // Gorse stays out: he sent its last two drawings back and left no verdict on the third (6 and
  // 6 from the blind reviewers), and the review page told him it waits for his word.
]);

let preview = false;
/** Use every recipe, live or not (the studio; Vista's ?art). */
export const previewAll = (on: boolean) => {
  preview = on;
  useStyleRamps(on);
  useRockColour(on);
};
export const kindOf = (slot: string) => slot.replace(/ \d+$/, "");
export const variantOf = (slot: string) => Number(/ (\d+)$/.exec(slot)?.[1] ?? 0);
/** The recipe Vista draws a slot with, if any. */
export function recipeFor(slot: string): Recipe | undefined {
  const k = kindOf(slot);
  return preview || LIVE.has(k) ? RECIPES[k] : undefined;
}
