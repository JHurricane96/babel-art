// How often does a day's land already hold a picture? Nothing is drawn: from places along the day's walk (and a little
// to either side) the land is looked over by arithmetic, all the way round, and each view is measured the way a
// composed scene is: ground falling away before it, land seen far below, ridge behind ridge, how far it reaches, sky.
// The storm scene (stage/scenes/storm.ts) is measured the same way, as the yardstick.
//
//   npx tsx tools/strata-lab/concept/views.ts [YYYYMMDD ...] [--km=40] [--step=200] [--list=5]
import { BIOMES } from "../../../engine/strata/biomes";
import { generateWorld } from "../../../engine/strata/world2d";
import { G, biomeAt, ground, landFromWorld, setLand, woodsOf } from "../vista/land";
import { planJourney, pointAt } from "../vista/journey";
import { WIDE, type View, fair, grand, look, mean, round, score, stage } from "../painted/survey";
import storm from "./stage/scenes/storm";

const args = process.argv.slice(2),
  opt = (k: string, d: number) => Number(args.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d),
  days = args.filter((a) => /^\d{8}$/.test(a)).map(Number);
const say = (v: View) => `in the face ${(v.face * 100).toFixed(0)}%, land below ${(v.below * 100).toFixed(0)}%, ridges ${v.ridges.toFixed(1)}, reaches ${(v.far / 1000).toFixed(1)} km, skyline ${v.sky.toFixed(1)} deg`;

// The yardstick. (Its land ends 3.3 km off.)
const yard = mean(Array.from({ length: WIDE }, (_, i) => look((x, z) => storm.ground.y(x, -z), storm.camera.at[0], -storm.camera.at[2], ((i - 3) * Math.PI) / 18, 3300)));
console.log(`the storm scene: ${say(yard)}`);

for (const seed of days.length ? days : [20261222]) {
  const t0 = Date.now(),
    L = landFromWorld(generateWorld(seed, { n: 512 }));
  setLand(L);
  const j = planJourney(L),
    total = Math.min(opt("km", 40) * 1000, j.coarseAt[j.coarseAt.length - 1]),
    step = opt("step", 200);
  let spots = 0,
    g = 0,
    staged = 0,

    f = 0,
    wooded = 0,
    gap = 0,
    worst = 0;
  const best: { at: number; x: number; z: number; az: number; v: View; score: number; b: string }[] = [];
  for (let s = 0; s < total; s += step) {
    const [x0, z0] = pointAt(j.coarse, j.coarseAt, s),
      [x1, z1] = pointAt(j.coarse, j.coarseAt, Math.min(total, s + 20)),
      l = Math.hypot(x1 - x0, z1 - z0) || 1;
    let ok = false,
      okay = false,
      fit = false;
    for (const off of [0, -90, 90]) {
      const x = x0 - ((z1 - z0) / l) * off,
        z = z0 + ((x1 - x0) / l) * off,
        h = ground(x, z);
      if (G.level > h) continue; // (in water)
      for (const { az, v } of round(x, z)) {
        if (fair(v)) okay = true;
        if (!grand(v)) continue;
        ok = true;
        if (!stage(x, z, az)) continue;
        fit = true;
        best.push({ at: s, x, z, az: (az * 180) / Math.PI, v, score: score(v), b: BIOMES[biomeAt(x, z)].name });
      }
    }
    spots++;
    if (ok) {
      g++;
      if (woodsOf(biomeAt(x0, z0)).dense > 0.02) wooded++;
    }
    if (fit) staged++, (gap = 0);
    else worst = Math.max(worst, (gap += step));
    if (okay) f++;
  }
  console.log(`${seed}: ${(total / 1000).toFixed(0)} km of walk, a stop every ${step} m: ${((100 * g) / spots).toFixed(0)}% have a view with a scene's bones (${((100 * wooded) / Math.max(1, g)).toFixed(0)}% of those in woods), ${((100 * f) / spots).toFixed(0)}% at least a fair one; ${((100 * staged) / spots).toFixed(0)}% one a scene could be staged in, the longest stretch without ${(worst / 1000).toFixed(1)} km; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  best.sort((a, b) => b.score - a.score);
  const kept: typeof best = [];
  for (const o of best) if (kept.length < opt("list", 5) && kept.every((k) => Math.abs(k.at - o.at) > 2500)) kept.push(o);
  for (const o of kept) console.log(`  ${(o.at / 1000).toFixed(1)} km, ${o.b}, (${o.x.toFixed(0)}, ${o.z.toFixed(0)}) looking ${o.az.toFixed(0)} (for real.ts: ${((540 - o.az) % 360).toFixed(0)}): ${say(o.v)}`);
}
