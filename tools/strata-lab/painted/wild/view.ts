// The animals on their skeleton, drawn by themselves without the world, in seconds: node motion/view.mjs OUT --of=../wild/view.ts --js=FILE.js [...] (motion/view.mjs says the rest). `stage` is the page's own (page/stage.ts); what plays is in page/plays.ts.
import { Body } from "./body";
import { BUILDS } from "./builds";
import * as rig from "./rig";
import { PLAYS, played } from "./page/plays";
import { Stage } from "./page/stage";
const canvas = document.createElement("canvas"); document.body.append(canvas); const stage = new Stage(canvas);
Object.assign(window, { Body, rig, BUILDS, PLAYS, played, stage, canvas, size(w: number, h: number) { stage.size(w, h); }, draw() {} });
