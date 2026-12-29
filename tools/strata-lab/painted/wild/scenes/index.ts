// The scenes there are, by name (../kinds.ts).
import type { Scene } from "../kinds";
import { stags } from "./stags";
export const SCENES: Record<string, Scene> = Object.fromEntries([stags].map((s) => [s.name, s]));
