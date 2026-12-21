// The concept models, by name. The rig looks a scene's instances up here.

import type { Model } from "./types";
import { alder, birch, fir, spruce } from "./tree";

export type { MeshData, MeshKind, Model, Params } from "./types";

export const MODELS: Record<string, Model> = {
  spruce,
  fir,
  birch,
  alder,
};
