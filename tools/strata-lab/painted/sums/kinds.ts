// @ts-nocheck (runs in Node, whose types this project does not have)
// Can every animal there is be hung on the skeleton (wild/rig.ts), as fine as it is drawn near, in the middle and far off? `npx tsx sums/kinds.ts` (after every change of the makers: beast-kit.ts)
import { BUILDS } from "../wild/builds";
import { COUNT, rigOf, skinOf } from "../wild/rig";
let bad = 0; for (const [k, b] of Object.entries(BUILDS)) { if (!b) { console.log("no build", k); bad++; continue; } for (const d of [0, 1, 2]) try { const s = skinOf(b, d); if (Math.max(...s.bone) >= COUNT) throw new Error("bone"); if (s.mesh.positions.some((x) => !Number.isFinite(x))) throw new Error("nan"); const n = s.mesh.positions.length / 3; if (n > 65535) throw new Error("too many"); } catch (e) { bad++; console.log(k, d, String(e).slice(0, 120)); } } console.log(Object.keys(BUILDS).length, "kinds,", bad, "bad");
process.exit(bad ? 1 : 0);
