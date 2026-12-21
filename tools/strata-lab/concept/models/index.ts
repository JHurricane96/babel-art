// The concept models, by name. The rig looks a scene's instances up here.

import type { Model } from "./types";
import { alder, birch, fir, spruce } from "./tree";
import { fern, log, shrub, snag, stump } from "./floor";

export type { MeshData, MeshKind, Model, Params } from "./types";

export const MODELS: Record<string, Model> = {
  spruce,
  fir,
  birch,
  alder,
  snag,
  log,
  stump,
  fern,
  shrub,
};

/** The living trees among them, for a rig that wants to scatter a wood. */
export const TREES = ["spruce", "fir", "birch", "alder"];
