// All scenes there are, by name (../kinds.ts). (`stags`: the first one, on the clips of beasts.ts, for the checks; the day asks for `rivals`.)
import type { Scene } from "../kinds";
import { hunt } from "./hunt";
import { birds } from "./birds";
import { acts } from "./herd";
import { ring } from "./ring";
import { rivals } from "./rivals";
import { shores } from "./shore";
import { stags } from "./stags";
import { waters } from "./water";
import { wings } from "./wings";
export const SCENES: Record<string, Scene> = { hunt, ring, rivals, wrestle: { ...rivals, name: "wrestle", size: "small", cast: [[["bear", 2, 2]], [["bear-white-cub", 2, 2]], [["panda", 2, 2]], [["marmot", 2, 4]], [["prairie-dog", 2, 5]]] }, boxing: { ...rivals, name: "boxing", size: "small", room: 16, cast: [[["hare", 2, 5]]] }, ...acts, ...waters, ...shores, ...birds, ...wings, stags };
