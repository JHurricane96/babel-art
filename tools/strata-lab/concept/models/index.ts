// The concept models, by name. The rig looks a scene's instances up here.

import type { Model } from "./types";
import { alder, birch, fir, spruce } from "./tree";
import { fern, log, shrub, snag, stump, bilberry, litter } from "./floor";
import { outcrop, rock, scree, skystone, slab } from "./rock";
import { deer } from "./creature";
import { beech, maple, oak, poplar, willow } from "./crown";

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
};

/** The living trees among them, for a rig that wants to scatter a wood. */
export const TREES = ["spruce", "fir", "birch", "alder", "oak", "maple", "beech", "willow", "poplar"];
