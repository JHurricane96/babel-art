// @ts-nocheck (runs in Node, whose types this project does not have)
// Do the beasts that stand or lie in water keep their heads out of it? By arithmetic, no page: wherever along a day's way in the flooded forest buffalo may be, they are put there (herds.ts), live there for ten minutes, and are laid along
// what is under them as the page lays them (beasts.ts, `stand`); then: how high over the water are eyes, nose and back, in every pose of theirs, and how far do they go up and down at one step?
// (The owner, 2026-12-26, 31.2 km of the trial day: a buffalo with its head under water and its horns out of it by themselves. `--old` asks by the rule there was then, and has to find it.)
//   npx tsx tools/strata-lab/painted/sums/wet.ts DAY.bin [DAY.bin ...] [--old]      (some seconds)
import { BIOMES } from "../../../../engine/strata/biomes";
import { hash2 } from "../../vista/common";
import { BEASTS } from "../../concept/models/painted-beasts";
import { frame, poseAt } from "../../concept/models/beast-kit";
import { WET_BEASTS } from "../../concept/models/painted-beasts-wet";
import { pointAt } from "../../vista/journey";
import { G, biomeAt, ground } from "../../vista/land";
import { Herd } from "../herd";
import { Resting } from "../herds";
import { DEEP, lies, stands } from "../shallows";
import { dayOf } from "../road";
import { openDay } from "./opened";

const old = process.argv.includes("--old"), files = process.argv.slice(2).filter((a) => !a.startsWith("--")), SIZE = 1.3, /** How far apart the points of the land near us are (m). */ CELL = 2;
/** Eyes, nose and the top of the back in each pose: how far forward and how high (m, for one of size 1). */
const poses = (rests: boolean) => ["graze", ...(rests ? [] : ["raise", "walk"])].flatMap((clip) => Array.from({ length: 12 }, (_, i) => { const F = frame({ ...WET_BEASTS.buffalo, rests }, poseAt({ ...WET_BEASTS.buffalo, rests }, clip as any, i / 12)); return { eye: F.H(0.12, 0.05), nose: F.H(0.5, -0.044) }; })), POSES = { lies: poses(true), stands: poses(false) }, BACK = { lies: 0.88, stands: 1.3 };
let bad = 0;
for (const file of files) {
  const { road: R } = openDay(file), end = R.at[R.at.length - 1], name = file.split("/").pop(), W = { wet: (x, z) => (ground(x, z), G.level) - 0.02 > ground(x, z), deep: (x, z) => { if (old) (x = Math.round(x / CELL) * CELL), (z = Math.round(z / CELL) * CELL); const h = ground(x, z); return Math.max(0, G.level - h); } },
    // (before: the nearest point's depth, half a metre to a metre apart, and only the place itself)
    was = (x, z) => W.wet(x, z) && W.deep(x, z) > 0.42 && W.deep(x, z) < 1.05, sum = { places: 0, had: 0, lies: 0, stands: 0, eye: 9, nose: 9, tilt: 0, step: 0 }, worst = [];
  for (let i = 0; i * 115 < end; i++) {
    const s0 = i * 115, [cx, cz] = pointAt(R.way, R.at, Math.min(end, s0)); if (BIOMES[biomeAt(cx, cz)]?.name !== "Flooded forest") continue;
    sum.places++;
    for (const kind of ["lies", "stands"]) {
      const ok = old ? was : kind === "lies" ? (x, z) => lies(W, x, z) : (x, z) => stands(W, x, z); let at;
      for (let k = 0; k < (old ? 40 : 80) && !at; k++) { const s = Math.max(0, Math.min(end - 5, s0 + (hash2(i, 230 + k, 5) - 0.5) * 115)), [x0, z0] = pointAt(R.way, R.at, s), [x1, z1] = pointAt(R.way, R.at, s + 4), l = Math.hypot(x1 - x0, z1 - z0) || 1, d = (k % 2 ? 1 : -1) * (6 + (old || k < 40 ? 6 : 11) * hash2(i, 320 + k, 5)), x = x0 + ((z1 - z0) / l) * d, z = z0 - ((x1 - x0) / l) * d; if (ok(x, z) && (!old || (ok(x + 2, z) && ok(x - 2, z + 1)))) at = [x, z, s]; }
      if (!at) continue; sum.had++;
      const herd = kind === "lies" ? new Resting({ x: at[0], z: at[1] }, i * 7, 4, SIZE, 4.2 * SIZE, ok) : new Herd(i * 7, 4, BEASTS.buffalo, SIZE, at[0], at[1], { free: ok }, 0, 4.4 * SIZE), deepest = old ? 0.68 : DEEP[kind], foot = (x, z) => { const h = ground(x, z); const lv = G.level; return lv > h ? lv - Math.min(deepest, W.deep(x, z)) : h; };
      sum[kind] += herd.animals.length;
      for (const a of herd.animals) {
        let before;
        for (let t = 0; t <= (kind === "lies" ? 0 : 600); t += kind === "lies" ? 1 : 0.5) {
          if (kind !== "lies" && a === herd.animals[0]) herd.live(t);
          const m = a.at(t), l = 0.75 * a.size, y = foot(m.x, m.z), up = Math.max(-0.7, Math.min(0.7, (foot(m.x + m.dx * l, m.z + m.dz * l) - foot(m.x - m.dx * l, m.z - m.dz * l)) / (2 * l))), c = 1 / Math.hypot(1, up), level = (ground(m.x, m.z), G.level), over = (p) => y + a.size * c * (p[0] * up + p[1]) - level;
          for (const p of POSES[kind]) { const e = over(p.eye), n = over(p.nose); sum.nose = Math.min(sum.nose, n); if (e < sum.eye) sum.eye = e; if (e < 0.1 && !worst.some((w) => w.at === at && w.a === a)) worst.push({ at, a, kind, e, up }); }
          sum.tilt = Math.max(sum.tilt, Math.abs(up)); if (before && Math.hypot(m.x - before[0], m.z - before[1]) > 0.02) sum.step = Math.max(sum.step, Math.abs(y - before[2]) / Math.max(0.2, Math.hypot(m.x - before[0], m.z - before[1]))); before = [m.x, m.z, y];
        }
      }
    }
  }
  const ok = !worst.length && sum.tilt < 0.3; if (!ok) bad++;
  console.log(`${ok ? "ok  " : "BAD "} ${name}: ${sum.places} places in the flooded forest, buffalo at ${sum.had} of ${sum.places * 2} tries (${sum.stands} standing, ${sum.lies} lying); over the water, at the lowest: eyes ${sum.eye.toFixed(2)} m, nose ${sum.nose.toFixed(2)}; most tilted ${((Math.atan(sum.tilt) * 180) / Math.PI).toFixed(0)} degrees; up or down at most ${sum.step.toFixed(2)} m to a metre walked`);
  for (const w of worst.slice(0, 6)) console.log(`       ${(dayOf(R, w.at[2]) / 1000).toFixed(2)} km: one that ${w.kind} has its eyes ${w.e.toFixed(2)} m over the water, tilted ${((Math.atan(w.up) * 180) / Math.PI).toFixed(0)} degrees`);
}
process.exit(bad ? 1 : 0);
