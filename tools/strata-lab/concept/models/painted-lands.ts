// What tells one country from another, made to be painted, all in one table (README: Things of particular countries).
import { COVER, COVER_BUDGET } from "./painted-cover";
import { DRY, dryBudget } from "./painted-dry";
import { COLD, COLD_GROWN, coldBudget } from "./painted-cold";
import { HOMES, HOME_BUDGET } from "./painted-homes";
import { WET, WET_GROWN, wetBudget } from "./painted-wet";
import { WAYSIDE, WAYSIDE_BUDGET } from "./painted-wayside";
import type { Model } from "./types";

export const LANDS: Record<string, Model> = { ...DRY, ...WET, ...COLD, ...HOMES, ...WAYSIDE, ...COVER };
/** The most triangles of one, far, middle and near. */
export const landBudget = (name: string): number[] => dryBudget(name) ?? wetBudget(name) ?? coldBudget(name) ?? HOME_BUDGET[name] ?? WAYSIDE_BUDGET[name] ?? COVER_BUDGET[name];
/** Those grown as the trees are, for the check that nothing of them floats. */
export const LANDS_GROWN = { ...WET_GROWN, ...COLD_GROWN };
