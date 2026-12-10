// The artist's recipes, and which of them Vista draws.
//
// A recipe draws one kind of sprite at a height in pixels (see kit.ts), keyed by the kind's name as
// Vista's slots call it: a slot "oak 2" is kind "oak", variant 2; "dry grass" is kind "dry grass".
// Vista keeps its old drawing for a kind until its recipe is listed in LIVE. The studio, and Vista
// with ?art in its address, show every recipe whether live or not.
import type { Img } from "../draw";
import { LEAF_HEX } from "../trees";
import { broadleaf } from "./recipes/broadleaf";
import { rock } from "./recipes/rock";

export interface Recipe {
  /** The sprite at H px tall (in index mode when isIndexMode(): see kit.ts), for a seed and variant. */
  draw(H: number, seed: number, variant: number): Img;
}
export const RECIPES: Record<string, Recipe> = {
  oak: { draw: (H, s) => broadleaf(H, s, { leaf: LEAF_HEX.oak }) },
  boulder: { draw: (H, s) => rock(H, s) },
};
/** Kinds Vista draws from their recipes. */
export const LIVE = new Set<string>([]);

let preview = false;
/** Use every recipe, live or not (the studio; Vista's ?art). */
export const previewAll = (on: boolean) => void (preview = on);
export const kindOf = (slot: string) => slot.replace(/ \d+$/, "");
export const variantOf = (slot: string) => Number(/ (\d+)$/.exec(slot)?.[1] ?? 0);
/** The recipe Vista draws a slot with, if any. */
export function recipeFor(slot: string): Recipe | undefined {
  const k = kindOf(slot);
  return preview || LIVE.has(k) ? RECIPES[k] : undefined;
}
