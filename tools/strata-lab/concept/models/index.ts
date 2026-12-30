// The concept models, by name. The rig looks a scene's instances up here.

import type { Model } from "./types";
import { larch, alder, birch, fir, spruce } from "./tree";
import { fern, log, shrub, snag, stump, bilberry, litter } from "./floor";
import { outcrop, rock, scree, skystone, slab } from "./rock";
import { boar, deer, fox, hare } from "./creature";
import { heron, owl } from "./bird";
import { boat } from "./boat";
import { house } from "./house";
import { townhouse } from "./town";
import { fountain, handcart, lamp, pots, stall } from "./street";
import { barrel, crates, creels, jetty, netrack, washing } from "./quay";
import { walker } from "./people";
import { PAINTED } from "./painted-kinds";
import { BEASTS, CLIPS, type ClipName } from "./painted-beasts";
import { GROUND } from "./painted-ground";
import { LANDS } from "./painted-lands";
import { ROCKS } from "./painted-rocks";
import { SHRUBS } from "./painted-shrubs";
import { ancientOak, beech, maple, oak, pine, poplar, rowan, willow } from "./crown";

export type { MeshData, MeshKind, Model, Params } from "./types";

export const MODELS: Record<string, Model> = {
  spruce,
  fir,
  birch,
  alder,
  oak,
  maple,
  beech,
  willow,
  poplar,
  rowan,
  pine,
  larch,
  "ancient-oak": ancientOak,
  snag,
  log,
  stump,
  fern,
  shrub,
  bilberry,
  litter,
  rock,
  slab,
  outcrop,
  scree,
  skystone,
  deer,
  fox,
  hare,
  boar,
  heron,
  owl,
  house,
  townhouse,
  lamp,
  pots,
  stall,
  fountain,
  handcart,
  boat,
  jetty,
  netrack,
  washing,
  crates,
  barrel,
  creels,
  walker,
  // the painted trees, as `painted-oak` and so on (README: Painted trees)
  // the grazing animals in one pose: `clip` and `phase` (README: Painted grazing animals)
  ...Object.fromEntries(Object.entries(BEASTS).map(([name, b]): [string, Model] => [`painted-${name}`, (_seed, P) => b.pose((String(P.clip ?? "graze") in CLIPS ? String(P.clip ?? "graze") : "graze") as ClipName, Number(P.phase ?? 0), Number(P.detail ?? 2)).mesh])),
  ...Object.fromEntries(Object.entries(GROUND).map(([name, model]) => [`painted-${name}`, model])),
  ...Object.fromEntries(Object.entries(LANDS).map(([name, model]) => [`painted-${name}`, model])),
  ...Object.fromEntries(Object.entries(SHRUBS).map(([name, model]) => [`painted-${name}`, model])),
  ...Object.fromEntries(Object.entries(ROCKS).map(([name, model]) => [`painted-${name}`, model])),
  ...Object.fromEntries(Object.entries(PAINTED).map(([name, model]) => [`painted-${name}`, model])),
};
export { PAINTED };

/** The living trees among them, for a rig that wants to scatter a wood. */
export const TREES = ["spruce", "fir", "birch", "alder", "oak", "maple", "beech", "willow", "poplar", "rowan", "pine", "larch"];
