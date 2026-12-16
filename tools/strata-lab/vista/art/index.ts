// The artist's recipes, and which of them Vista draws.
//
// A recipe draws one kind of sprite at a height in pixels (see kit.ts), keyed by the kind's name as
// Vista's slots call it: a slot "oak 2" is kind "oak", variant 2; "dry grass" is kind "dry grass".
// Vista keeps its old drawing for a kind until its recipe is listed in LIVE. The studio, and Vista
// with ?art in its address, show every recipe whether live or not.
import type { Img } from "../draw";
import { LEAF_HEX } from "../trees";
import { boughTree } from "./recipes/bough";
import { bush } from "./recipes/bush";
import { saguaro } from "./recipes/cactus";
import { flower, grass } from "./recipes/herb";
import { rock } from "./recipes/rock";
import { useStyleRamps } from "./palette";

export interface Recipe {
  /** The sprite at H px tall (in index mode when isIndexMode(): see kit.ts), for a seed and variant. */
  draw(H: number, seed: number, variant: number): Img;
}
export const RECIPES: Record<string, Recipe> = {
  // The bough style (STYLE.md, approved 16 Dec).
  oak: { draw: (H, s) => boughTree(H, s, "oak") },
  beech: { draw: (H, s) => boughTree(H, s, "beech") },
  maple: { draw: (H, s) => boughTree(H, s, "maple") },
  birch: { draw: (H, s) => boughTree(H, s, "birch") },
  poplar: { draw: (H, s) => boughTree(H, s, "poplar") },
  spruce: { draw: (H, s) => boughTree(H, s, "spruce") },
  fir: { draw: (H, s) => boughTree(H, s, "fir") },
  larch: { draw: (H, s) => boughTree(H, s, "larch") },
  pine: { draw: (H, s) => boughTree(H, s, "pine") },
  "stone-pine": { draw: (H, s) => boughTree(H, s, "stone-pine") },
  cypress: { draw: (H, s) => boughTree(H, s, "cypress") },
  juniper: { draw: (H, s) => boughTree(H, s, "juniper") },
  acacia: { draw: (H, s) => boughTree(H, s, "acacia") },
  olive: { draw: (H, s) => boughTree(H, s, "olive") },
  willow: { draw: (H, s) => boughTree(H, s, "willow") },
  palm: { draw: (H, s) => boughTree(H, s, "palm") },
  "fan-palm": { draw: (H, s) => boughTree(H, s, "fan-palm") },
  "tree-fern": { draw: (H, s) => boughTree(H, s, "tree-fern") },
  banana: { draw: (H, s) => boughTree(H, s, "banana") },
  baobab: { draw: (H, s) => boughTree(H, s, "baobab") },
  "joshua-tree": { draw: (H, s) => boughTree(H, s, "joshua-tree") },
  snag: { draw: (H, s) => boughTree(H, s, "snag") },
  shrub: { draw: (H, s) => bush(H, s) },
  shrub2: { draw: (H, s) => bush(H, s + 23) },
  grass: { draw: (H, s) => grass(H, s) },
  grass2: { draw: (H, s) => grass(H, s + 31) },
  "dry grass": { draw: (H, s) => grass(H, s, { dry: true }) },
  daisy: { draw: (H, s) => flower(H, s) },
  boulder: { draw: (H, s) => rock(H, s) },
  stone: { draw: (H, s) => rock(H, s, { wide: 1.15 }) },
  saguaro: { draw: (H, s) => saguaro(H, s) },
};
/** Kinds meant to float clear of the ground (floating rocks and such): the connected check asks
 * only that each be one piece, not that it touch the ground. */
export const FLOATS = new Set<string>([]);
/** Kinds Vista draws from their recipes. */
export const LIVE = new Set<string>([]);

let preview = false;
/** Use every recipe, live or not (the studio; Vista's ?art). */
export const previewAll = (on: boolean) => {
  preview = on;
  useStyleRamps(on);
};
export const kindOf = (slot: string) => slot.replace(/ \d+$/, "");
export const variantOf = (slot: string) => Number(/ (\d+)$/.exec(slot)?.[1] ?? 0);
/** The recipe Vista draws a slot with, if any. */
export function recipeFor(slot: string): Recipe | undefined {
  const k = kindOf(slot);
  return preview || LIVE.has(k) ? RECIPES[k] : undefined;
}
