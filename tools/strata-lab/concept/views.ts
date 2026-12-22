// How often does a day's land already hold a picture? Nothing is drawn: from places along the day's walk (and a little
// to either side) the land is looked over by arithmetic, all the way round, and each view is measured the way a
// composed scene is: ground falling away before it, land seen far below, ridge behind ridge, how far it reaches, sky.
// The storm scene (stage/scenes/storm.ts) is measured the same way, as the yardstick.
//
//   npx tsx tools/strata-lab/concept/views.ts [YYYYMMDD ...] [--km=40] [--step=200] [--list=5]
import { BIOMES } from "../../../engine/strata/biomes";
import { generateWorld } from "../../../engine/strata/world2d";
import { KIND } from "../vista/common";
import { G, biomeAt, ground, groundKind, landFromWorld, setLand, woodsOf } from "../vista/land";
import { planJourney, pointAt } from "../vista/journey";
import storm from "./stage/scenes/storm";

const args = process.argv.slice(2),
  opt = (k: string, d: number) => Number(args.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d),
  days = args.filter((a) => /^\d{8}$/.test(a)).map(Number),
  RAYS = 36,
  WIDE = 7, // rays in a view: 70 degrees
  UP = 4; // the eye's height (m)
const DIST: number[] = [];
for (let d = 4; d < 12000; d *= 1.12) DIST.push(d);

interface Ray {
  /** Shares: land in the face, ground seen well below; ridges seen one behind another; how far (m); the skyline's height (degrees). */
  face: number;
  below: number;
  ridges: number;
  far: number;
  sky: number;
}
function look(at: (x: number, z: number) => number, x: number, z: number, az: number, reach = 12000): Ray {
  const eye = at(x, z) + UP,
    s = Math.sin(az),
    c = -Math.cos(az);
  let top = -Infinity,
    face = 0,
    below = 0,
    ridges = 0,
    far = 0,
    hidden = 0;
  for (const d of DIST) {
    if (d > reach) break;
    const h = at(x + s * d, z + c * d),
      a = (h - eye) / d;
    if (a > top) {
      if (hidden > 0.12 * d) ridges++;
      hidden = 0;
      if (d < 60 && a > 0.05) face = 1;
      if (d > 90 && d < 900 && eye - h > 18) below = 1;
      top = a;
      far = d;
    } else hidden += d * 0.12;
  }
  return { face, below, ridges, far, sky: (Math.atan(top) * 180) / Math.PI };
}
interface View {
  face: number;
  below: number;
  ridges: number;
  far: number;
  sky: number;
}
const view = (r: Ray[]): View => {
  const m = (f: (r: Ray) => number) => r.reduce((a, x) => a + f(x), 0) / r.length;
  return { face: m((x) => x.face), below: m((x) => x.below), ridges: m((x) => x.ridges), far: m((x) => x.far), sky: m((x) => x.sky) };
};
const say = (v: View) => `in the face ${(v.face * 100).toFixed(0)}%, land below ${(v.below * 100).toFixed(0)}%, ridges ${v.ridges.toFixed(1)}, reaches ${(v.far / 1000).toFixed(1)} km, skyline ${v.sky.toFixed(1)} deg`;

// The yardstick. (Its land ends 3.3 km off.)
const yard = view(Array.from({ length: WIDE }, (_, i) => look(storm.ground.y, storm.camera.at[0], storm.camera.at[2], ((i - 3) * Math.PI) / 18, 3300)));
console.log(`the storm scene: ${say(yard)}`);
/** A view with a scene's bones: open before you, land well below over a good part of it, and depth. */
const grand = (v: View) => v.face < 0.15 && v.below >= 0.55 && v.ridges >= 1 && v.far > 1200 && v.sky < 14,
  /** One a scene can be staged in with less: open, some depth. */
  fair = (v: View) => v.face < 0.15 && v.ridges >= 0.8 && v.far > 1000 && v.sky < 14;

/** Could a scene be put into this view? Grass to stand on, nearly level round the camera, and before it ground that a
 * herd could come up: nowhere too steep for 220 m, dry, and a valley to come out of. */
function stage(x: number, z: number, az: number) {
  const h0 = ground(x, z),
    s = Math.sin(az),
    c = -Math.cos(az);
  for (let i = 0; i < 8; i++) if (Math.abs(ground(x + 16 * Math.cos(i * 0.785), z + 16 * Math.sin(i * 0.785)) - h0) > 4.5) return false;
  let last = h0,
    low = 0,
    grass = 0;
  for (let d = 10; d <= 220; d += 10) {
    const px = x + s * d,
      pz = z + c * d,
      h = ground(px, pz);
    if (G.level > h || Math.abs(h - last) > 5) return false;
    const k = groundKind(px, pz, h, Math.abs(h - last) / 10, biomeAt(px, pz))[0];
    if (k === KIND.GRASS || k === KIND.ALPINE || k === KIND.PATH) grass++;
    last = h;
    low = Math.max(low, h0 - h);
  }
  return grass >= 16 && low > 14;
}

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
      const rays = Array.from({ length: RAYS }, (_, i) => look(ground, x, z, (i * 2 * Math.PI) / RAYS));
      for (let i = 0; i < RAYS; i += 2) {
        const v = view(Array.from({ length: WIDE }, (_, k) => rays[(i + k) % RAYS]));
        if (fair(v)) okay = true;
        if (!grand(v)) continue;
        ok = true;
        const az = ((i + 3) * 2 * Math.PI) / RAYS;
        if (!stage(x, z, az)) continue;
        fit = true;
        best.push({ at: s, x, z, az: ((i + 3) * 360) / RAYS, v, score: v.below + 0.35 * Math.min(4, v.ridges) + 0.05 * Math.min(12, v.far / 1000) - v.face * 2, b: BIOMES[biomeAt(x, z)].name });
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
  for (const o of kept) console.log(`  ${(o.at / 1000).toFixed(1)} km, ${o.b}, (${o.x.toFixed(0)}, ${o.z.toFixed(0)}) looking ${o.az.toFixed(0)}: ${say(o.v)}`);
}
