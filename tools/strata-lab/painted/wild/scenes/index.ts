// All scenes there are, by name.
import type { Scene } from "../kinds";
import { hunt } from "./hunt";
import { ring } from "./ring";
export const SCENES: Record<string, Scene> = { hunt, ring };
