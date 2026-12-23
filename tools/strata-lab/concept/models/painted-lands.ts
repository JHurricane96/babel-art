// What tells one country from another, made to be painted, all in one table (README: Things of particular countries).
import { DRY, dryBudget } from "./painted-dry";
import { COLD, COLD_GROWN, coldBudget } from "./painted-cold";
import { WET, WET_GROWN, wetBudget } from "./painted-wet";
import type { Model } from "./types";

export const LANDS: Record<string, Model> = { ...DRY, ...WET, ...COLD };
/** The most triangles of one, far, middle and near. */
export const landBudget = (name: string): number[] => dryBudget(name) ?? wetBudget(name) ?? coldBudget(name);
/** Those grown as the trees are, for the check that nothing of them floats. */
export const LANDS_GROWN = { ...WET_GROWN, ...COLD_GROWN };
