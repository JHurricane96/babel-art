// All scenes there are, by name (../kinds.ts).
import type { Scene } from "../kinds";
import { hunt } from "./hunt";
import { stags } from "./stags";
export const SCENES: Record<string, Scene> = { hunt, stags };
