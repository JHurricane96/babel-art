// What tells one country from another, made to be painted, all in one table (README: Things of particular countries).
import { DRY, dryBudget } from "./painted-dry";
import type { Model } from "./types";

export const LANDS: Record<string, Model> = { ...DRY };
/** The most triangles of one, far, middle and near. */
export const landBudget = (name: string): number[] => dryBudget(name);
