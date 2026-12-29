// All scenes there are, by name (../kinds.ts). (`stags`: the first one, on the clips of beasts.ts, for the checks; the day asks for `rivals`.)
import type { Scene } from "../kinds";
import { hunt } from "./hunt";
import { birds } from "./birds";
import { acts } from "./herd";
import { ring } from "./ring";
import { rivals } from "./rivals";
import { stags } from "./stags";
import { waters } from "./water";
export const SCENES: Record<string, Scene> = { hunt, ring, rivals, wrestle: { ...rivals, name: "wrestle", size: "small", cast: [[["bear", 2, 2]], [["bear-white-cub", 2, 2]]] }, ...acts, ...waters, ...birds, stags };
