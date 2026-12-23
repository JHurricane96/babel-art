// A herd on level ground, for looking at its movement and for finding snaps in it: npx tsx ../concept/stage/smooth.ts ../../painted/herd-scene.ts [from] [to]  (KIND=bison)
import { BEASTS } from "../concept/models/painted-beasts";
import { CLIPS, type ClipName } from "../concept/models/beast-kit";
import { beasts, shape } from "../concept/stage/beasts";
import { Herd } from "./herd";
declare const process: { env: Record<string, string | undefined> };
const kind = process.env.KIND ?? "bison",
  b = BEASTS[kind],
  names = Object.keys(CLIPS) as ClipName[],
  h = new Herd(7, 9, b, 1, 0, 0, { free: () => true }, 0);
// (asked in order of time, as the page does)
let done = -1;
const live = (t: number) => {
  for (; done < t; done += 0.1) {
    h.live(done);
    if (Math.abs(done - 12) < 0.05) h.run(46, 18, done);
    if (Math.abs(done - 14.2) < 0.05) h.run(-20, 40, done);
  }
};
export default {
  film: { secs: 60 },
  ground: { y: () => 0 },
  flows: () => [beasts({ clips: Object.values(CLIPS), make: (c, u) => { const p = b.pose(names[c], u, 0); return shape([p.mesh], [[...p.flow]]); }, tints: h.animals.map(() => "#ffffff"), sizes: h.animals.map((a) => a.size), at: (i, t) => { live(t + 0.4); const m = h.animals[i].at(t); return { p: [m.x, 0, -m.z], go: [m.dx, 0, -m.dz], clip: m.clip, u: m.u, to: m.to }; } })],
};
