// What tells one country from another, made to be painted, all in one table (README: Things of particular countries).
import { COVER, COVER_BUDGET } from "./painted-cover";
import { CANYON, CANYON_BUDGET } from "./painted-canyon";
import { COAST, COAST_BUDGET } from "./painted-coast";
import { DRY, dryBudget } from "./painted-dry";
import { BENT, BENT_BUDGET } from "./painted-bent";
import { COLD, COLD_GROWN, coldBudget } from "./painted-cold";
import { RUINS, RUIN_BUDGET } from "./painted-ruins";
import { MOOR, MOOR_BUDGET } from "./painted-moor";
import { TOWERS, TOWERS_BUDGET } from "./painted-towers";
import { ISLES, ISLES_BUDGET } from "./painted-isles";
import { LOOKOUT, LOOKOUT_BUDGET } from "./painted-lookout";
import { FJORD, FJORD_BUDGET } from "./painted-fjord";
import { HEADLAND, HEADLAND_BUDGET } from "./painted-headland";
import { LIGHTS, LIGHT_BUDGET } from "./painted-lighttower";
import { PEATLAND, PEAT_BUDGET } from "./painted-peat";
import { STILTS, STILTS_BUDGET } from "./painted-stilts";
import { DUNE_BUDGET, DUNE_THINGS } from "./painted-dunes";
import { FLOOD, FLOOD_BUDGET, FLOOD_GROWN } from "./painted-flood";
import { CANYONWOOD, CANYONWOOD_BUDGET, CANYONWOOD_GROWN } from "./painted-canyonwood";
import { GARDENS, GARDENS_BUDGET } from "./painted-gardens";
import { HANGING, HANGING_BUDGET } from "./painted-hanging";
import { FLOODWOOD, FLOODWOOD_BUDGET, FLOODWOOD_GROWN } from "./painted-floodwood";
import { GIANT, GIANT_BUDGET } from "./painted-giant";
import { HOMES, HOME_BUDGET } from "./painted-homes";
import { ICE_BUDGET, ICE_THINGS } from "./painted-ice";
import { WET, WET_GROWN, wetBudget } from "./painted-wet";
import { SHIPS, SHIP_BUDGET } from "./painted-ships";
import { PLAINS, PLAINS_BUDGET } from "./painted-plains";
import { DROWNED, DROWNED_BUDGET } from "./painted-drowned";
import { CAMPS, CAMP_BUDGET } from "./painted-camp";
import { SLEDS, SLED_BUDGET } from "./painted-sled";
import { SNOWHOUSES, SNOWHOUSE_BUDGET } from "./painted-snowhouse";
import { KITES, KITE_BUDGET } from "./painted-kite";
import { OVERHANG, OVERHANG_BUDGET } from "./painted-overhang";
import { TIMBER, TIMBER_BUDGET } from "./painted-timber";
import { WAYSIDE, WAYSIDE_BUDGET } from "./painted-wayside";
import { WORK, WORK_BUDGET } from "./painted-work";
import type { Model } from "./types";
export { turning } from "./painted-work";

export const LANDS: Record<string, Model> = { ...DRY, ...WET, ...COLD, ...HOMES, ...WAYSIDE, ...WORK, ...COVER, ...ICE_THINGS, ...DUNE_THINGS, ...SHIPS, ...PLAINS, ...DROWNED, ...CAMPS, ...SLEDS, ...SNOWHOUSES, ...TIMBER, ...OVERHANG, ...KITES, ...FLOOD, ...FLOODWOOD, ...GARDENS, ...HANGING, ...CANYONWOOD, ...GIANT, ...COAST, ...CANYON, ...TOWERS, ...ISLES, ...LOOKOUT, ...FJORD, ...STILTS, ...PEATLAND, ...HEADLAND, ...LIGHTS, ...BENT, ...MOOR, ...RUINS };
/** The most triangles of one, far, middle and near. */
export const landBudget = (name: string): number[] => dryBudget(name) ?? wetBudget(name) ?? coldBudget(name) ?? HOME_BUDGET[name] ?? WAYSIDE_BUDGET[name] ?? WORK_BUDGET[name] ?? COVER_BUDGET[name] ?? ICE_BUDGET[name] ?? DUNE_BUDGET[name] ?? SHIP_BUDGET[name] ?? PLAINS_BUDGET[name] ?? DROWNED_BUDGET[name] ?? CAMP_BUDGET[name] ?? SLED_BUDGET[name] ?? SNOWHOUSE_BUDGET[name] ?? TIMBER_BUDGET[name] ?? OVERHANG_BUDGET[name] ?? KITE_BUDGET[name] ?? FLOOD_BUDGET[name] ?? CANYONWOOD_BUDGET[name] ?? FLOODWOOD_BUDGET[name] ?? GARDENS_BUDGET[name] ?? HANGING_BUDGET[name] ?? GIANT_BUDGET[name] ?? COAST_BUDGET[name] ?? CANYON_BUDGET[name] ?? TOWERS_BUDGET[name] ?? ISLES_BUDGET[name] ?? LOOKOUT_BUDGET[name] ?? FJORD_BUDGET[name] ?? STILTS_BUDGET[name] ?? PEAT_BUDGET[name] ?? HEADLAND_BUDGET[name] ?? LIGHT_BUDGET[name] ?? BENT_BUDGET[name] ?? MOOR_BUDGET[name] ?? RUIN_BUDGET[name];
/** Those grown as the trees are, for the check that nothing of them floats. */
export const LANDS_GROWN = { ...WET_GROWN, ...COLD_GROWN, ...FLOOD_GROWN, ...FLOODWOOD_GROWN, ...CANYONWOOD_GROWN };
