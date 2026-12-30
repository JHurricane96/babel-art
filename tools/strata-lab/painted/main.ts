// The painted page (docs/strata-painted-vista.md, stages 1 and 2): the day's world, painted, live. It opens at one of the day's
// places, to look around in, and walks on from there along the day's way. Workers make the world, find its places and build the
// land ahead; what they make goes to the card a piece a frame, and is drawn from only once it is whole.
//
//   ?seed=YYYYMMDD  a given day     ?place=N  start there     ?walk=PACE  set off at once     ?w=&h=  a fixed picture size
//   ?hold  step it from outside
import trial from "./trial";
import * as THREE from "three";
import { BIOMES } from "../../../engine/strata/biomes";
import { FORMAT, load, save } from "../vista/cache";
import { GRIDS, type GridSpec, hash2, smooth } from "../vista/common";
import { PART } from "../vista/grids";
import { append, pointAt } from "../vista/journey";
import { G, biomeAt, type LandData, ground, onTop, setLand, shaped, tops, worldSize } from "../vista/land";
import { caveGlow, caveLight } from "./cavelight";
import { REGIONS, regionOf, rimOf, opensTo, shapeOf, cloudUnder, placed } from "./regions";
import { CAN } from "./lands/canyon";
import { EYE } from "../concept/stage/flow";
import { BRUSH, FINE, Styler } from "../concept/stage/looks";
import { AIR, rough } from "../concept/stage/wind";
import { BACKLIT, BY_DAY, type Box, Develop, Light, lit, skyMesh, SKY, SKYAT } from "./air";
import { Air } from "./climes";
import { type Moment, clock, daylight } from "./day";
import { Edges } from "./edges";
import { LAND, SPARE, Grids, OWN, terrain } from "./ground";
import { CRISP, LINES, LOW, Pictures, TREES } from "./cards";
import { Recorder } from "./recorder";
import { DayBar, stretches } from "./seek";
import { Kites } from "./kites";
import { type Held, LEAST, Sizer } from "./sizer";
import { Gusts } from "./gusts";
import { posed } from "./beasts";
import type { Life as Lives } from "./wild/kinds";
import { type Group, HOT, Herds, type Mate, type Walker, herdsOf } from "./herds";
import { type Asked, MIDDLE, PARTY, Party, type Stones } from "./party";
import { Apart, Aside, Lens, Scout, Shots, Vistas, Watch, both, held as within } from "./shots";
import type { Shown, Wanted } from "./show";
import { Horizon } from "./horizon";
import { Drift } from "./drift";
import { Motes } from "./motes";
import { Struck } from "./struck";
import { Squall, under as darkened } from "./squall";
import { Shower, wetAt } from "./shower";
import { type Here, Life } from "./life";
import { BLADE, Grass, LEAN, PARTS, Wood, SHADE, SHADE1, levelled, sharpen } from "./plants";
import { Looks, type Thing, overDeck, worthOf } from "./looks";
import { passes } from "./passes";
import { LAMP, Works } from "./works";
import { type Led, type Plot, type Road, type Spur, alongOf, clearOf, climbAt, comes, goes, lanes, lead, markOf, dayOf, metreOf, stretch, whole } from "./road";
import { Roofs } from "./roofs";
import { type Deck, footing, nearing, onStones, roomOn, shoulder, spanned, treads } from "./decks";
import type { Day } from "./pack";
import { BEHIND, GAZE, Gaze, Glide, glance, groundAhead, stride, trodden } from "./glide";
import { type Spot, type View, look, mean as meanOf, score, wooded } from "./survey";

declare const WORKER_SOURCE: string;
declare const PARTY_HERE: boolean;
declare const LAND_CODE: string;
/** Of which days the worlds lie beside the page, and as what (build.mjs, --worlds). */
declare const WORLDS: { as: "bin" | "json"; days: number[] };
/** The one day this page shows, whenever one comes (0: today): for a page on which something is tried (build.mjs --day). */
declare const ONLY_DAY: number;
const $ = (id: string) => document.getElementById(id)!,
  Q = new URLSearchParams(location.search),
  /** Whether the four walk before us: where the page is built so (the trial page), or asked for (`?party`; `?alone`: not). */
  WITH_PARTY = (PARTY_HERE || Q.has("party")) && !Q.has("alone"),
  deg = Math.PI / 180;

// ---- Workers -----------------------------------------------------------------------------------------
const url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" })),
  nW = Number(Q.get("workers")) || Math.max(2, Math.min(12, (navigator.hardwareConcurrency || 4) - 1));
interface Job { /** Nobody waits for it any more (another place was chosen): it need not be done; and what to do then. */ stale?: () => boolean; drop?: () => void; msg: any; ok: (d: any) => void; no: (e: Error) => void; /** When it was asked for, and when begun. */ at: number; begun: number }
/** All stands still: nothing is drawn, and nothing made (`freeze`). */
let frozen = false;
const queue: Job[] = [],
  idle: Worker[] = [],
  busy = new Map<Worker, Job>(),
  workers = Array.from({ length: nW }, () => {
    const w = new Worker(url, { name: Q.get("new") ?? "" }); // (what of the new things the owner has not said yes to is let in: sites.ts, WAITING)
    w.onmessage = (e) => {
      if (e.data.progress !== undefined) return say(`Making today's world… ${Math.round(e.data.progress * 100)}%`);
      const j = busy.get(w)!;
      busy.delete(w);
      idle.push(w);
      waited(j);
      if (e.data.error) j.no(new Error(`${j.msg.type}: ${e.data.error}`));
      else j.ok(e.data);
      pump();
    };
    w.onerror = (e) => fail(new Error(`a worker: ${e.message}`));
    idle.push(w);
    return w;
  });
/** For checks: of each sort of job, how many were done, and how long (ms) one waited at most from being asked for to being done. */
const jobs: Record<string, { n: number; most: number; /** Worked at (ms, by all workers together). */ work: number }> = {},
  waited = (j: Job) => {
    const o = (jobs[j.msg.type] ??= { n: 0, most: 0, work: 0 });
    o.n++;
    o.work += performance.now() - j.begun;
    o.most = Math.max(o.most, performance.now() - j.at);
  };
const pump = () => {
    // (while we are being shown the land, the next is made by one worker, as long as there is plenty of it round us: two of them took the processor from the drawing on a
    // machine with four: at 6x the longest frame was 38 ms, and is 22. If it runs short, by half of them; and the faster we go the sooner: at 30x one alone let it shrink to 606 m)
    if (frozen) return;
    const most = completing ? Math.max(2, nW - 1) : $("loading").hidden ? (room() > 1000 + 20 * going ? 1 : lite ? 2 : Math.ceil(nW / 2)) : nW;
    while (idle.length && queue.length && busy.size < most) {
      const w = idle.pop()!,
        // (a laying is some twenty bands, asked for at once: a hamlet, or an animal's shape, does not wait for the end of it. But the fields' edges come after the land they lie on: before it, they held up every jump into the rice)
        next = (of: (type: string) => boolean) => queue.findIndex((q) => of(q.msg.type)), first = next((t) => t !== "band" && t !== "rim"),
        j = queue.splice(first >= 0 ? first : Math.max(0, next((t) => t === "band")), 1)[0];
      j.begun = performance.now();
      busy.set(w, j);
      w.postMessage(j.msg);
    }
  },
  ask = (msg: any, stale?: () => boolean, drop?: () => void) => new Promise<any>((ok, no) => (queue.push({ msg, ok, no, at: performance.now(), begun: 0, stale, drop }), pump()));
const say = (t: string) => {
  $("loading").hidden = !t;
  $("loading").textContent = t;
};
function fail(e: unknown) {
  console.error(e);
  say(`Something went wrong: ${(e as Error)?.message?.split("\n")[0] ?? e}`);
}

// ---- The scene -----------------------------------------------------------------------------------------
const canvas = $("view") as HTMLCanvasElement,
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: Q.has("hold") });
/** What the graphics chip refused to draw, if anything: a page without its ground should say why, not leave one guessing. */
const refused: string[] = [];
renderer.debug.onShaderError = (gl, program, vs, fs) => {
  const why = [gl.getProgramInfoLog(program), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs)].map((t) => (t ?? "").trim()).filter(Boolean).join(" | ").slice(0, 400) || "no reason given";
  if (!refused.includes(why)) refused.push(why);
  console.error("refused by the graphics chip:", why);
};
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.info.autoReset = false;
const scene = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(45, 16 / 9, 0.3, 90000),
  /** A phone or a tablet: plainer things far off, and drawn smaller to begin with. */
  lite = Q.has("lite") || (matchMedia("(pointer: coarse)").matches && !Q.has("hold")),
  /** (On a small screen the sharp ones reach less far: beyond them all have a shadow too, that need not be drawn anew every frame.) */
  light = new Light(renderer, lite ? 50 : 80),
  grids = new Grids(renderer),
  land = terrain(lit, SKY, SKYAT, Number(Q.get("squares")) || (lite ? 16 : 32)),
  edges = new Edges(land.mesh, land.rim, (squares, size, stale) => ask({ type: "rim", squares, size }, stale).then((d) => d.rims), (x, z, size) => grids.pooled(x, z, size)),
  /** Spread what the processor has to do over frames. (Checks that step by hand want it done when they look.) */
  patient = !Q.has("hold") || Q.has("patient"),
  grass = new Grass(),
  sky = skyMesh();
/** Left out, to see the page without it: &without=herds,climes. */
const without = (what: string) => (Q.get("without") ?? "").split(",").includes(what);
/** On a small screen what stands far off is drawn as pictures of itself (cards.ts). */
const pictures = (of: typeof TREES) => (lite && !without("cards") ? new Pictures(renderer, of) : undefined),
  sheets = [pictures(TREES), pictures(LOW)],
  wood = Object.assign(new Wood(light.casters, false, false, sheets[0]), lite ? { tallest: 1.35 } : {}),
  /** Shrubs and rocks. */
  low = new Wood(light.casters, true, !lite, sheets[1]),
  life = new Life(),
  kites = new Kites(),
  /** How far to the side of the way there is ground to go on (decks.ts, `shoulder`), as the land lies now. */
  ground1 = { of: "", kept: new Map<number, number>() },
  beside = (s: number, side: number): number => {
    const of = `${grids.changes} ${trip}`;
    if (ground1.of !== of) (ground1.of = of), ground1.kept.clear();
    return shoulder(onWay, (a, b) => (grids.flooded(a, b) ? -1e9 : grids.height(a, b)), ground1.kept, s, side);
  },
  herds: Herds = new Herds(
    { get origin() { return origin; }, height: (a, b) => grids.height(a, b), deep: (a, b) => grids.bed(a, b), kind: (a, b) => grids.kind(a, b), film: (a, b) => grids.film(a, b), field: (a, b) => grids.flooded(a, b), filmy: () => grids.filmy(), pool: (a, b) => grids.pool(a, b, eye.x + origin.x, eye.z + origin.z), here: () => named, crowns: (a, b, r) => wood.crowns(a, b, r), low: (a, b, r) => low.crowns(a, b, r), built: (a, b, r) => works.built(a, b, r), tread: (a, b): number => treads(road1, a, b, works.tread(a, b, grids.height(a, b))), narrow: (s, side): number => Math.min(works.narrow(s), roomOn(road1, marked(s)), beside(s, side)), leaps: (s) => { const l = stonesAt(s); return !!l && s > l[0].s - 4 && s < l[l.length - 1].s + 4; }, /* (nor in the town under the canyon's rock: horses galloped through its street) */ ledge: (a, b) => grids.ledge(a, b) || inTown(a, b), homes: () => (works.on ? works.all.map((w) => w.site) : []) },
    (kind) => ask({ type: "beast", kind, detail: lite ? 0 : /^walker-/.test(kind) ? 2 : 1 }).then((d) => { if (d.beast.cloak) party.dress(kind, d.beast.cloak); return d.beast; }),
    (t) => renderer.initTexture(t),
  ),
  works: Works = new Works(
    (way, seed, kind, nth, lane) => ask({ type: "site", way, seed, kind, nth, lane }).then((d) => d.site),
    (m) => ($("loading").hidden ? chore(() => ready(m)) : ready(m)),
    () => $("loading").hidden,
    (at) => { const seen = $("loading").hidden; wood.clearing(at, seen); low.clearing(at.map(([x, z, r]) => [x, z, r + 0.4]), seen); light.stale = true; grass.fresh(); },
  ),
  motes = new Motes(),
  drift = new Drift(),
  struck = new Struck(),
  /** The thunderstorm. */
  shower = new Shower(lite),
  squall: Squall = new Squall(renderer, lite, 1200, (t, sun, stale) => ask({ type: "squall", t, sun }, stale).then((d) => d.squall)),
  horizon = new Horizon(),
  gusts = new Gusts();
herds.on = !without("herds");
herds.stage.most = lite ? 24 : 48;
// (&wild=0: none, to see the page without; &scenes=stags: only these, put by hand where they can be)
herds.stage.off = Q.get("wild") === "0";
herds.stage.hand = Q.get("scenes")?.split(",") ?? Object.keys(herds.stage.scenes).filter((n) => n !== "stags");
if (WITH_PARTY) herds.first = PARTY.map((o) => o.kind);
works.on = !without("works");
works.changed = life.changed = herds.stage.changed = () => grass.mow([...works.all.flatMap((w) => w.site.mown), ...life.grazed, ...herds.stage.mown].map((m) => ({ m, d: Math.hypot(m[0] - eye.x - origin.x, m[1] - eye.z - origin.z) })).sort((a, b) => a.d - b.d).map((q) => q.m));
herds.stage.much = () => ($("loading").hidden ? (lite ? 3 : 6) : 30);
if (trial) herds.stage.tells = (t) => console.info(`the animals' stage, ${t}`);
herds.stage.clears = (at, soft) => { low.clearing(at, soft && $("loading").hidden); light.stale = true; grass.fresh(); };
works.wet = (x, z) => grids.kind(x, z) === 255 && !grids.film(x, z) && !spanned(road1, x, z) && Math.abs(x - origin.x - eye.x) < 900 && Math.abs(z - origin.z - eye.z) < 900;
motes.on = !without("motes");
drift.on = !without("drift");
OWN.floors.value = without("floors") ? 0 : 1;
let horizonOf = -1;
wood.sun = low.sun = works.sun = light.dir;
sharpen(light.near);
works.casters = light.casters;
wood.left = low.left = () => void ((light.stale = true), grass.fresh());
light.cast(herds.bands);
grass.about = low.standing;
// (it grows into another height over some seconds. Asked anew half way, as whenever something is built, a thousand tufts jumped up by as much as 35 cm: `lees` waits for that now)
grass.slow = true;
// (they lie at the origin for good, hundreds of meshes: three need not work out anew every frame where they are)
for (const o of [wood.group, low.group, grass.group, light.casters]) o.updateMatrixWorld = () => {};
// (its paint once for each point: only where the chip is a phone's. On an RTX 3060 it took up to 3 ms longer: `tester/less.js`)
land.single(Q.has("once") ? Q.get("once") !== "0" : lite);
// (and the poses of whoever moves, once for each picture: posed.ts)
let poses = Q.has("poses") ? Q.get("poses") !== "0" : lite;
if (poses) for (const b of herds.bands) b.single(true);
// (on a phone the land may be a little further from its true shape: 2 points of 324 lines, where a wall's 1080 have 1.3)
if (lite) land.tell.px = Number(Q.get("px")) || 2;
light.storm = squall;
SKY.stormView.value = squall.view;
scene.add(struck.mesh, herds.thrown.mesh, squall.group, shower.group, light.sun, light.sun.target, light.hemi, light.flash, light.flash.target, land.mesh, land.water, grass.group, wood.group, low.group, kites.group, ...life.meshes, ...herds.bands.flatMap((b) => [b.mesh, b.mirror]), works.group, drift.mesh, motes.mesh, sky); // (the birds by themselves: the brushes follow what moves, and look for it at the top)

let origin = { x: 0, z: 0 },
  places: Spot[] = [],
  here = 0,
  /** The light: as the hour of the walk has it ("day"), or one held still. */
  weather = "day",
  smear = 1,
  /** The lowest land in the middle distance, where the air lies thickest; and what it is on its way to. */
  floor = 0,
  floorTo = 0,
  /** The way the sky was set up for (from north toward east): the storm stands there, wherever we turn. */
  skyAz = 0;
/** Where we stand (from the origin, z north) and look. */
const eye = { x: 0, z: 0, up: 4.6, yaw: 0, pitch: 0 };

/** What was remembered of this graphics chip, or nothing. (By its name: a laptop has two, and what suits the one is far too much for the other, or too little.) */
const CHIP = (() => {
  const gl = renderer.getContext(),
    x = gl.getExtension("WEBGL_debug_renderer_info");
  // (2: what the first kept may be from one slow visit, and never came back up: the owner's laptop, 2026-12-24)
  return `strata-size 2 ${gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)}`;
})();
function kept(): Held | undefined {
  try {
    const v = JSON.parse(localStorage.getItem(CHIP) ?? "null") as Held | null;
    return v && v.scale >= LEAST && v.scale <= 1 ? v : undefined;
  } catch {
    return undefined;
  }
}
const keep = () => {
  try {
    localStorage.setItem(CHIP, JSON.stringify(sizer.held));
  } catch {
    // (not allowed here: then it is looked for again)
  }
};
/** Thirty frames a second, held steady (the owner: "30 fps is fine"): a screen that shows 60 shows each twice, rather than some once and some twice. */
const EVERY = 1000 / 30,
  /** Where that cannot be held the picture is drawn smaller (sizer.ts). */
  sizer = new Sizer(EVERY, Q.has("scale") ? { scale: Number(Q.get("scale")) } : kept(), lite ? 0.55 : 0.85);
// ---- The picture ------------------------------------------------------------------------------------------
let dev: Develop | undefined,
  style: Styler | undefined,
  /** How fine the picture is, against one of 1080 lines on a wall: trees, grass and shadows are drawn as finely as shows in it. */
  fine = 1,
  /** Test speed: held at this, however large the picture (0: not held). */
  fineAs = 0,
  /** (What suited this device last time, if we have been here: looking for it is a stutter each time.) */
  scale = sizer.scale,
  size = { w: 0, h: 0 },
  /** No brush marks in the sky along the edge of a ridge or a crown, which looked like its echo (looks.ts; `walk.mjs echo`). */
  clear = Q.get("clear") !== "0",
  /** How many times as large as the brushwork the scene is drawn. (For checks: 2 is as it was, all of a wall's 3840.) */
  over = Number(Q.get("over")) || 1,
  /** On how many lines (or columns, of an upright screen) the last strokes are laid at most. (For checks: 2160 is as it was on a wall.) */
  laid = Number(Q.get("laid")) || 1440,
  /** The picture is to have another size: at the beginning of a frame, never after it has been drawn. That wipes it, and for a frame there would be nothing. */
  resized = false;
function resize() {
  const box = canvas.parentElement!.getBoundingClientRect(),
    dpr = Math.min(2, devicePixelRatio || 1),
    k = Math.max(dpr * scale, 240 / Math.min(box.width || 240, box.height || 240)),
    w = Number(Q.get("w")) || Math.round(box.width * k),
    h = Number(Q.get("h")) || Math.round(box.height * k);
  if (w === size.w && h === size.h && dev) return;
  size = { w, h };
  renderer.setSize(w, h, false);
  cam.aspect = w / h;
  // (on an upright screen, as much to the sides as keeps the scene a scene)
  cam.fov = wideOpen = w >= h ? 45 : 58;
  cam.updateProjectionMatrix();
  fine = fineAs || Number(Q.get("fine")) || Math.max(0.27, Math.min(1, Math.min(h, 1080) / (2 * Math.tan((cam.fov * deg) / 2)) / 1303.7));
  LINES.value = Math.min(1, FINE / w) * h / (2 * Math.tan((cam.fov * deg) / 2));
  wood.setFine(fine);
  low.setFine(fine);
  grass.setFine(fine);
  // (0.1 of 255 apart from finer ones at such a size, where drawing it twice is 0.06)
  light.fineAs(fine > 0.8 ? 3072 : fine > 0.42 ? 2048 : 1536);
  // (one painter for good, whatever the size: to make another is to make all its shaders again)
  // The scene is drawn as large as the brushwork, which past 1920 across has no finer detail; only the last strokes are laid at the full size (looks.ts, FINE).
  const k1 = Math.min(1, (FINE * over) / w),
    [dw, dh] = [Math.round(w * k1), Math.round(h * k1)];
  if (dev) dev.resize(dw, dh, w, h);
  else dev = new Develop(dw, dh, cam, w, h, Number(Q.get("samples") ?? 4), Number(Q.get("looks")) || (lite ? 8 : 14));
  dev.before = (r, s, c, w, h) => land.before(r, s, c, [light.sun, light.sun.target, light.hemi, light.flash, light.flash.target], w, h);
  dev.set(moment.look, floor);
  // The last strokes, the finish and the steadying are laid on 1440 lines at most, and the last step draws that as large as the screen is: at 3840x2160, looked at
  // side by side and unscaled, the two could not be told apart (2026-12-23).
  const k2 = Math.min(1, laid / Math.min(w, h)),
    [lw, lh] = [Math.round(w * k2), Math.round(h * k2)];
  if (style) style.resize(lw, lh);
  else style = new Styler("paint", lw, lh, 0.75, smear);
  style.clear = clear;
}
/** How much of what lies in front is in the sun (0 to 1): the sun toward `a`, `up` up for one along. */
function sunny(p: { x: number; z: number; az: number }, a: number, up: number, height = (x: number, z: number) => grids.height(x, z), hills = grids.land) {
  // (at the caves' way out the mountain over them stands between us and the sun, and the land knows nothing of it: the grass, the trees and the three were all but black at noon, for the eye did not open to that shade; the tester, 2026-12-30. There what is near
  // counts for most: it fills the lower half of the picture, before a valley in the sun. What lies under the rock is as it was)
  const by = hills === grids.land && roofs && roofs.past(p.x, p.z) > -40 && roofs.past(p.x, p.z) < 260 ? roofs : undefined;
  let lit = 0,
    n = 0;
  for (const [d, r, k] of [[8, 0, 2], [20, 8, 2], [30, -12, 2], [60, 20, 2], [90, -30, 1.5], [150, 0, 1.5], [260, 70, 1], [260, -70, 1], [500, 0, 1], [900, 200, 1], [900, -200, 1], [1800, 0, 1]]) {
    const x = p.x + Math.sin(p.az) * d + Math.cos(p.az) * r,
      z = p.z + Math.cos(p.az) * d - Math.sin(p.az) * r,
      h = height(x, z) + 1.5;
    let free = 1;
    for (let t = 12; t < 12000; t *= 1.25) if (hills(x + Math.sin(a) * t, z + Math.cos(a) * t) > h + up * t) (free = 0), (t = 1e9);
    if (by && by.top(x, z) === -Infinity) for (let t = 6; t < 320 && free; t += 6) if (by.top(x + Math.sin(a) * t, z + Math.cos(a) * t) > h + up * t) free = 0;
    const m = by && d < 40 ? 6 * k : k;
    lit += free * m;
    n += m;
  }
  return lit / n;
}
/** How open the eye is (sunny, eased). */
let opened = 1,
  ahead = 1;
/** Where the sun stands for a view, as a painter would have it: off to one side and behind us, where it lights the most of
 * what lies in front. Hills to that side may be in its way, so each side is tried against the land. (Degrees from north.) */
function sunFor(p: { x: number; z: number; az: number }, el: number, height?: (x: number, z: number) => number) {
  const az = p.az / deg;
  let best = { az: az + 216, el, s: -9 };
  for (const off of [216, 232, 144, 128, 200, 160, 250, 110])
    for (const up of [el, el + 6, el + 14, el + 24]) {
      const s = sunny(p, (az + off) * deg, Math.tan(up * deg), height, height) - 0.0016 * Math.abs(off - 216) * (off < 180 ? 0.6 : 1) - 0.011 * (up - el);
      if (s > best.s) best = { az: az + off, el: up, s };
    }
  return best;
}
/** The day's light, and where the sun stands at each of its places; between them it goes over from one to the next. */
let light1: ReturnType<typeof daylight>,
  suns: { at: number; az: number; el: number }[] = [],
  moment: Moment,
  /** How often the light has been set anew at once. */
  resets = 0;
/** How long the day is, in metres walked. */
let dayLong = 1;
const DAY = () => dayLong,
  sunAlong = (at: number) => {
    let i = 0;
    while (i < suns.length - 1 && suns[i + 1].at < at) i++;
    const a = suns[i],
      b = suns[Math.min(i + 1, suns.length - 1)],
      t = b.at > a.at ? Math.min(1, Math.max(0, (at - a.at) / (b.at - a.at))) : 0,
      k = t * t * (3 - 2 * t);
    return { az: a.az + (turn((b.az - a.az) * deg) / deg) * k, el: a.el + (b.el - a.el) * k };
  };
/** What the light is now, and set it. */
/** Which country a place lies in, over water too: the nearest land's. (Water belongs to none. On the bank through the flooded forest the eye hangs over it nearly all the way, and the light and the water stayed those of the
 * country before, 2026-12-25.) */
const countryAt = (x: number, z: number) => {
  let b = grids.kind(x, z);
  for (let r = 5; b === 255 && r < 170; r *= 1.7) for (let k = 0; b === 255 && k < 10; k++) b = grids.kind(x + r * Math.cos(k * 0.6283 + r), z + r * Math.sin(k * 0.6283 + r));
  return b;
};
/** The light of the country we are in. */
const clime = new Air();
clime.on = !without("climes");
function shine() {
  const at = day();
  moment = weather === "day" ? light1.at(at / DAY()) : light1.fixed(weather);
  const dark = squall.dark;
  moment = { ...moment, storm: dark, look: clime.over(moment.look, dark) };
  if (shower.much) moment.look = shower.over(moment.look, light1.fixed("grey").look);
  if (squall.shown) moment.look = darkened(moment.look, squall.t);
  SKY.stormy1.value = squall.shown;
  LAND.waters.value.set(clime.now.water.r, clime.now.water.g, clime.now.water.b, clime.now.clear * (1 - 0.6 * dark));
  // (a held light stands where it suits the place it was held at)
  light.set(moment.look, weather === "day" ? sunAlong(at) : held);
  // (lamps are lit toward evening, and when a storm makes it dark)
  LAMP.value = 0.02 + 1.6 * Math.max(moment.storm * 0.6, Math.min(1, Math.max(0, (moment.hour + clime.now.dusk - 17) / 1.8)), Math.min(1, Math.max(0, (7.4 - moment.hour) / 1.2)));
  light.open(opened);
}
let held = { az: 0, el: 20 };
/** Set it all at once: we are somewhere else, or it was asked for. */
/** Where the sun stands at each place of the day. The land itself is asked what would hide it, not what lies here of it: that is not all there yet when a place is come to. */
let all: typeof suns | undefined;
const daySuns = () => (all ??= places.map((p) => ({ at: p.at, ...sunFor(p, light1.at(p.at / DAY()).look.sun.el, ground) })));
/** The place we went to last, and where the sun was to stand there, in what weather. */
let bound: { p: Spot; sun: { az: number; el: number }; weather: string } | undefined;
function dress(az = eye.yaw, sun?: { az: number; el: number }) {
  resets++;
  skyAz = az;
  const here1 = { x: eye.x + origin.x, z: eye.z + origin.z, az: skyAz };
  // (at the place we have just come to it stands where it was reckoned with when its land was laid)
  suns = daySuns();
  if (weather !== "day") held = sun ?? (bound && bound.weather === weather && Math.hypot(bound.p.x - here1.x, bound.p.z - here1.z) < 3 ? bound.sun : sunFor(here1, light1.fixed(weather).look.sun.el, ground));
  light.begin(skyAz, { x: eye.x, z: eye.z });
  shine();
  storms(true);
  opened = ahead = sunny(here1, Math.atan2(light.dir.x, -light.dir.z), light.dir.y / Math.hypot(light.dir.x, light.dir.z));
  light.open(opened);
  light.hills();
  dev?.set(moment.look, floor);
  clouds(0, true);
  renderer.shadowMap.needsUpdate = true;
  if (named >= 0) label(-1, day());
}
/** The lens, as it is but when they stand and watch something (degrees, from the bottom to the top). */
let wideOpen = 45;
function drawIn(k: number) { const f = (2 * Math.atan(Math.tan((wideOpen * deg) / 2) / k)) / deg; if (Math.abs(f - cam.fov) > 1e-3) (cam.fov = f), cam.updateProjectionMatrix(); }
const half = () => Math.atan(Math.tan((cam.fov * deg) / 2) * cam.aspect);
/** The same as it is but when they stand and watch (shots.ts, `Lens`): what is kept, laid or left out goes by this, so that nothing changes for its sake. */
const asEver = () => Math.atan(Math.tan((wideOpen * deg) / 2) * cam.aspect);

/** Has this day's storm been (or come up)? */
let stormed = false,
  /** How high the land is where we stand, by and by. */
  under1 = 0;
/** Up to which second of it birds have been sent. */
let fled = 0;
/** Does the storm come up now? The day's hour only says when it may; from then on it goes by its own clock, in seconds, however fast we walk. `anew`: we are somewhere else, or other weather was asked for. */
function storms(anew = false) {
  const due = light1.storm;
  if (anew) {
    (stormed = moment.hour - (due ?? 99) > 1), (under1 = grids.height(eye.x + origin.x, eye.z + origin.z)), squall.stop();
    showery(0, true);
    // (what comes down here is known at once: nothing is on its way yet)
    motes.step(0, grids.kind(eye.x + origin.x, eye.z + origin.z), moment.hour, 0, under1, under1 + 4), (squall.falls = motes.falls);
    // (asked for, it is there at once: its front stands before us)
    if (weather === "storm") squall.begin(eye.yaw, light.dir, Number(Q.get("squall")) || 24), squall.whole(new THREE.Vector3(eye.x, under1 + 4, eye.z), under1, eye.yaw), shine();
  } else if (!squall.running && (weather === "storm" || (weather === "day" && !stormed && due !== undefined && moment.hour >= due && moment.hour < due + 1))) (stormed = true), squall.begin(eye.yaw, light.dir);
}
/** Where on the road a light shower stands over it (the day's file; none without one). */
let showers: Lives["weather"] = [],
  /** How much of it the light was last set for. */
  showed = 0;
/** The light shower there is where we are on the road, if one stands over it; `&shower=1` for a picture. `at`: at once. */
function showery(dt: number, at = false) {
  shower.step(dt, Q.has("shower") ? Number(Q.get("shower")) : weather === "day" && !squall.shown ? wetAt(showers, marked()) : 0, at);
  // (a step in the light that nobody sees is not worth setting it anew)
  if (Math.abs(shower.much - showed) > 0.004 || (!shower.much && showed)) (showed = shower.much), shine(), dev?.set(moment.look, floor);
}
/** How much we are on the frozen sea (0 to 1). */
let icy = 0;
let time = 0,
  frames = 0,
  dunes = false,
  dunesAt = -1e9,
  /** Do in every frame what else is done in some (to time it). */
  steadily = false,
  /** We have just been put somewhere else: stand there at once. */
  landed = true;
/** A recording drawn again (`painted.be`): so high the camera stood. */
let put1: number | undefined;
/** Stand the camera where we are; it says which way it looks. */
/** How far along the road one is, so many metres along the way. */
const marked = (at = along) => (road1 ? markOf(stones, at) : 0);
/** How high one treads who walks the way, so many metres along it: on the land, or on what the road goes over there (decks.ts). */
const under =
  (at = along) =>
  (x: number, z: number) =>
    road1?.decks ? footing(road1, marked(at), x, z, grids.height(x, z)) : grids.height(x, z);
/** How high the camera goes on the walk (glide.ts); and where the eye should be over the land in the next seconds, if we walk on as we do. */
const glide = new Glide();
const foreseen1 = () => groundAhead({ along, going, x: eye.x - shot.x + origin.x, z: eye.z - shot.z + origin.z }, wayEnd(), onWay, stridden, (x, z, at) => trodden(under(at), x, z) + eye.up + rise.now, (at) => comes(road1, marked(at)));
const stridden = (at: number, v: number) => goes(road1, marked(at), stride(under(at), onWay, at, v, WALK * pace), WALK * pace);
/** Whether the way is on the climb there, how near its top, and where one looks from there (road.ts). */
const climbing = (at: number) => climbAt(road1, road1?.climbs ? markOf(stones, at) : 0);
function pose(dt: number) {
  const x = eye.x,
    z = eye.z,
    // (on the way, wherever the camera is beside it: over a gorge it would drop to the bottom)
    x1 = x - shot.x + origin.x,
    z1 = z - shot.z + origin.z,
    ground = under()(x1, z1),
    y = trodden(under(), x1, z1) + eye.up + rise.now,
    fwd = new THREE.Vector3(Math.sin(eye.yaw) * Math.cos(eye.pitch), Math.sin(eye.pitch), -Math.cos(eye.yaw) * Math.cos(eye.pitch));
  if (landed) glide.land();
  cam.position.set(x, glide.step(dt, y, ground + 1.7, going, walkOn && !frozen ? foreseen1() : undefined) + shot.up, -z);
  let floor = -Infinity;
  if (shot.x || shot.z || escort.lifted) {
    // (the land it will be over in the next seconds: the way goes on there, and it beside it)
    let need = -9;
    for (let t = 0; t < 3; t += 0.25) { const [a, b] = onWay(along + going * t), [c, d] = onWay(along), [e, f] = escort.drift(t); need = Math.max(need, grids.height(x + origin.x + a - c + e, z + origin.z + b - d + f) + 2.3 - cam.position.y); }
    cam.position.y += escort.over1(dt, need, going);
    // (20 cm more room than a walker's eye has, but by and by as it goes aside: they were there at once with its first millimetre, and the camera hopped up; 20270103, 33.007 km)
    floor = grids.height(x + origin.x, z + origin.z) + 1.7 + 0.2 * smooth(0, 1.5, Math.hypot(shot.x, shot.z));
  }
  // (what this floor lifts it by goes off by and by: over the lip of a ledge at 6x it ended from one picture to the next, and the camera fell by 23 cm at once; 20261230, 11.683 km)
  buoyed = Math.max(0, floor - cam.position.y, landed ? 0 : buoyed * Math.exp(-4 * dt));
  cam.position.y += buoyed;
  // (and under the rock that hangs over the way, however high the view had risen: down in good time before it, and up again behind it)
  flying += ((walkOn ? Math.min(1, Math.max(0, (pace - 6) / 20)) : 0) - flying) * (landed ? 1 : 1 - Math.exp(-dt / 4));
  const most = roofs?.over(x + origin.x, z + origin.z, flying) ?? Infinity;
  if (cam.position.y > most - 4 && grids.height(x + origin.x, z + origin.z) + 1.7 < most) cam.position.y = Math.min(cam.position.y, most) - Math.max(0, 1 - Math.abs(cam.position.y - most) / 4) ** 2;
  landed = false;
  if (put1 !== undefined) cam.position.y = put1;
  cam.lookAt(cam.position.clone().add(fwd));
  cam.updateMatrixWorld();
  return fwd;
}
/** All that throws a shadow beyond the sharp ones, some at a time: within some hundred metres everything, and further off what is tall enough to be told there. */
function* shades(at: { x: number; z: number }, range: 0 | 1, box: Box) {
  // (both pictures of the same shapes. The further one was of the trees' last versions, which are solid: a birch threw a whole oval as far as 340 m, and a thin shadow nearer:
  // `walk.mjs kinds`. On a phone it still is, where a tree is ten points high so far off: twice the triangles for nothing one could see)
  const plain = lite && !!range;
  yield* wood.shades(at, range ? 1400 : 700, box, 0, !plain);
  yield* low.shades(at, 600, box, plain ? 1.3 : 0);
  yield* works.shades(at, range ? 1300 : 500, origin);
}
/** Where we were when the sharp shadows were last laid, and how high they lay (m). */
let lain = { x: NaN, y: 0, z: 0 };
const SIDES = new THREE.Frustum(), SEEN = new THREE.Matrix4(), MID = new THREE.Vector3();
function draw(dt: number) {
  time += dt;
  frames++;
  // (over the ice: northern lights when the sun is low, a ring round it when it is high)
  SKY.north.value = icy * Math.min(1, Math.max(0, (0.2 - light.dir.y) / 0.14));
  SKY.halo.value = icy * Math.min(1, Math.max(0, (light.dir.y - 0.14) / 0.12));
  renderer.info.reset();
  AIR.wasT.value = AIR.windT.value;
  AIR.windT.value = calm ?? time;
  if (calm !== undefined) AIR.gust.value = 0;
  const fwd = pose(dt);
  EYE.value.copy(cam.position);
  if (dev) works.points = dev.main.height / (2 * Math.tan((wideOpen * deg) / 2));
  caveGlow(cavern, AIR.here.value, eye.x + origin.x, eye.z + origin.z, calm ?? time, cam);
  // (whoever is far beside the picture, or behind us, rests)
  cam.updateMatrixWorld(); const [right1, left1, , , , back1] = SIDES.setFromProjectionMatrix(SEEN.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).planes;
  herds.tell(time, (x, y, z, r) => (MID.set(x - origin.x, y, origin.z - z), [right1, left1, back1].every((p) => p.distanceToPoint(MID) > -r)));
  // (what stands where something is being built goes in some 2.5 s)
  wood.leave(dt / 2.5), low.leave(dt / 2.5);
  {
    const x = eye.x + origin.x,
      z = eye.z + origin.z;
    motes.step(dt, grids.kind(x, z), moment.hour, Math.max(moment.storm, shower.much), grids.height(x, z), cam.position.y, frames < 3);
    // (are there dunes in sight? A few places are asked, now and then)
    if (frames < 3 || time > dunesAt + 0.7) (dunesAt = time), (dunes = [0, 60, 250, 700].some((d) => [0, 1, 2, 3, 4, 5].some((k) => BIOMES[grids.kind(x + Math.sin(k * 1.047) * d, z + Math.cos(k * 1.047) * d)]?.name === "Sand dunes"))), dunes && drift.about(works.all.flatMap((w) => (w.site.floats ? [] : w.site.clear)).sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z)));
    drift.step(dt, dunes, frames < 3, x, z, origin, { height: (a, b) => grids.height(a, b), dune: (a, b) => (BIOMES[grids.kind(a, b)]?.name ?? "Sand dunes") === "Sand dunes", fine: (a, b) => grids.kind(a, b) !== 255 });
  }
  const at = { x: eye.x, y: cam.position.y, z: eye.z, yaw: eye.yaw };
  horizon.look(at.x + origin.x, cam.position.y, at.z + origin.z, at.yaw, asEver(), grids.land, horizonOf !== grids.changes && !(patient && frames > 3));
  horizonOf = grids.changes;
  const hill = watcher ? undefined : horizon; // (whoever looks on from behind sees over other hills than we)
  land.aim(at, asEver(), Math.min(size.h, 1080) / (2 * Math.tan((wideOpen * deg) / 2)), grids, hill, fine); // (the brushes work at 1080 lines at most)
  grids.filmy() ? edges.aim(at.x + origin.x, at.z + origin.z, origin, dt, grids.changes) : edges.clear();
  // (the sharp shadows lie on the ground, half way between where we are and the middle of them)
  // (and go up or down no faster than 8 m a second and a metre for each we go: where the middle of them came over the edge of a floating island they lay tens of metres lower in one frame, and every shadow on the rock changed)
  const reach = light.near * light.ahead,
    [px, pz] = [at.x + origin.x, at.z + origin.z],
    // (and never far above or below our feet: beside a drop of 400 m they lay half way down it, and at our feet were only the far ones, in squares a metre wide)
    foot = under()(px, pz),
    lies1 = foot + Math.max(-light.near / 4, Math.min(light.near / 4, (under()(px + Math.sin(at.yaw) * reach, pz + Math.cos(at.yaw) * reach) - foot) / 2)),
    gone = Math.hypot(px - lain.x, pz - lain.z),
    most1 = frames < 4 || !(gone < 40) ? Infinity : 8 * dt + gone,
    level = levelled(lies1 - lain.y > most1 ? lain.y + most1 : lain.y - lies1 > most1 ? lain.y - most1 : lies1);
  lain = { x: px, y: level, z: pz };
  // (never both in one frame: each takes some milliseconds when it has to choose anew)
  const most = patient && frames > 3 ? 1.5 : Infinity;
  if (!wood.see(at, half(), hill, most) || frames < 4 || wood.swift || low.late(at)) low.see(at, half(), hill, most);
  wood.trim(watcher ? undefined : cam), low.trim(watcher ? undefined : cam);
  grass.see(renderer, at, half(), rough(), grids.grassy, watcher ? undefined : cam);
  // (from the first picture of a place on, it takes its time over growing or being cut)
  grass.slow = true;
  if (poses) posed.run(renderer);
  gusts.draw(renderer, cam.position, lite ? 128 : 240);
  storms();
  showery(calm === undefined ? dt : 0, frames < 4);
  if (light.storm?.running) {
    under1 += (grids.height(eye.x + origin.x, eye.z + origin.z) - under1) * (1 - Math.exp(-dt / 2));
    // (its picture is another one when its size has changed: read once at the start, the sky stood without a cloud on every quick machine)
    SKY.storm.value = squall.texture;
    squall.falls = motes.falls;
    squall.step(calm === undefined ? dt : 0, cam.position, under1, eye.yaw);
    // (it darkens and clears while we stand still, too)
    shine(), dev?.set(moment.look, floor);
  } else SKY.stormy1.value = 0;
  light.flash.intensity = squall.struck * 2.2;
  // (more can throw a shadow now than when they were last drawn; but one drawing is ended first, or while much arrives none would be)
  if ((wood.cast || low.cast || works.cast) && !light.drawing) (light.stale = true), (wood.cast = low.cast = works.cast = false);
  // (on a phone every other frame: leaves sway so little in between that their shadows can wait)
  const anew = !lite || steadily || frames % 2 === 0 || frames < 5 || shifted;
  light.follow(cam.position, fwd.setY(0).normalize(), level, true, (range, box) => shades(at, range, box), patient && frames > 3, dt / Math.min(1.6, 10 / Math.max(0.1, going)), anew);
  grass.shine(renderer, cam.position);
  renderer.shadowMap.needsUpdate = anew;
  shifted = false;
  // (for a check: seen from where somebody stood a while ago, all else being as it is for us here. What changes in that picture as we go on is not the view: it is what comes, goes, or takes another shape)
  const here = watcher && { p: cam.position.clone(), q: cam.quaternion.clone() };
  if (watcher) cam.position.copy(watcher.p), cam.quaternion.copy(watcher.q), cam.updateMatrixWorld();
  dev!.run(renderer, scene, cam);
  style!.draw({ renderer, world: scene, cam, mats: {}, sky, img: dev!.out.texture, depth: dev!.depth, W: dev!.out.width, H: dev!.out.height }, { png: false, flicker: false });
  if (here) cam.position.copy(here.p), cam.quaternion.copy(here.q), cam.updateMatrixWorld();
}
/** For a check: the wind, the clouds and the water stand still at this moment. */
let calm: number | undefined;
let watcher: { p: THREE.Vector3; q: THREE.Quaternion } | undefined;

// ---- The land ----------------------------------------------------------------------------------------------
const spec = (gi: number, x: number, z: number): GridSpec => {
    const g = GRIDS[gi],
      S = worldSize(),
      span = g.cell * g.n,
      whole = g.cell * 64, // (in steps, so that what is worked out over a grid falls on the same places in the next)
      at = (v: number) => Math.floor(Math.min(S - span, Math.max(0, v - span / 2)) / whole) * whole;
    return gi === 2 ? { x0: 0, z0: 0, cell: S / g.n, n: g.n } : { x0: at(x), z0: at(z), cell: g.cell, n: g.n };
  },
  /** A grid in bands, each a worker's job. `way`: where the walk will pass (no trees on it). */
  bands = (gi: number, s: GridSpec, way: [number, number][], got: (b: any, r0: number, r1: number) => unknown, sketch?: (r0: number) => Uint8Array, over = stale()) =>
    Promise.all(Array.from({ length: Math.ceil(s.n / 128) }, (_, k) => ask({ type: "band", gi, r0: k * 128, r1: Math.min(s.n, k * 128 + 128), spec: s, way, across: lite, sketch: sketch?.(k * 128) }, over).then((d) => got(d.band, k * 128, Math.min(s.n, k * 128 + 128))))),
  joined = (a: Float32Array[]) => {
    const T = new Float32Array(a.reduce((n, t) => n + t.length, 0));
    a.reduce((o, t) => (T.set(t, o), o + t.length), 0);
    return T;
  },
  /** What stands here and has not been made yet: each kind in a few shapes and three versions. (Asked shape by shape: by the first shape of a kind alone, a kind that was only half made when one went elsewhere
   * stayed so for good, and `walk.mjs behind` missed one to three shapes of a low thing in five runs of ten. Only in checks) */
  grow = (w: Wood, T: Float32Array, got: (add: () => THREE.Mesh) => unknown) =>
    Promise.all(Wood.kindsIn(T).flatMap((k) => Array.from({ length: w.seeds * 3 }, (_, i) => ({ k, seed: Math.floor(i / 3), lod: i % 3 }))).filter((q) => !w.has(q.k, q.seed, q.lod))
      .map((q) => ask({ type: "tree", kind: q.k, seed: q.seed, lod: q.lod }).then((d) => got(() => w.add(q.k, q.seed, q.lod, d.tree)))));
/** Show a place as soon as there is what is in view, and make the rest behind it. (A check is given all of it at once, unless it asks.) */
const quick = !Q.has("hold") || Q.has("sketch");
/** Whether we have gone to yet another place since now. */
const stale = () => {
  const my = trip;
  return () => my !== trip;
};
/** The shapes of trees and of low things that are made or being made, by `Wood.wanted`'s numbers. They are kept, wherever we go. */
const shapes = new Map<Wood, Map<number, Promise<unknown>>>();
/** Shapes that have come and are not on the card yet: they go there one a frame, or all at once while there is no picture to hold up. */
let arrived: (() => void)[] = [];
/** Have shapes made, the most urgent first, those that are not. Kept waiting till all of these are on the card. */
function shape(w: Wood, want: Map<number, number>, most = Infinity, over = stale()) {
  const have = shapes.get(w) ?? shapes.set(w, new Map()).get(w)!;
  return Promise.all(
    [...want]
      .filter((a) => a[1] <= most)
      .sort((a, b) => a[1] - b[1])
      .map(([key]) => {
        let p = have.get(key);
        if (!p) {
          const lod = key % 3,
            id = (key - lod) / 3,
            seed = id % w.seeds,
            kind = (id - seed) / w.seeds;
          p = ask({ type: "tree", kind, seed, lod }, over, () => have.delete(key)).then((d) => new Promise<void>((ok) => {
            const put = () => (leaving || note(`a new shape: ${w === low ? "low" : "tree"} ${kind}.${seed}, ${["near", "middle", "far"][lod]}`), ready(w.add(kind, seed, lod, d.tree)), (w.again = true), ok());
            if (leaving || hopping) put();
            else arrived.push(put);
          }));
          have.set(key, p);
        }
        return p;
      }),
  );
}
/** Let go of what nobody waits for any more. */
function purge() {
  for (const j of queue.splice(0)) j.stale?.() ? j.drop?.() : queue.push(j);
}
/** Before the first picture of a place the land need only be sketched (../vista/grids.ts, `buildBand`) where we do not look, and are not near: it is laid in full behind the picture (`complete`). Which parts
 * of a band those are. (Hills out of sight throw shadows into it: a sketch of them will do, with the lowest sun, too.) Whoever turns round on arriving must find everything in its place: the trees on
 * a sketch stand where they will, all that is low is on land laid in full (it is seen for 820 m at most), and the shapes of all that stands round about are made before the picture as well. (A whole wood
 * came two seconds late: the tester, 2026-12-24, maple lakes, 10.74 km.) */
const unseen = (gi: 0 | 1 | 2, s: GridSpec, p: { x: number; z: number; az: number }) => (r0: number) => {
  // (Whoever turns before all is laid sees the ridges far off shift as it is. Asked at every fourth point the middle land lay up to 17 points off within 6 km, and one place in a hundred by 2 beyond that; the
  // snow on peaks a kilometre off changed its edge. So the middle land is laid in full within 6 km, and everything else asked at every second point: 99 in 100 within half a point, and a third of what shifted.)
  const near = [840, 6000, 0][gi],
    side = [130, 700, 5000][gi],
    tan = Math.tan(Math.min(1.45, half() + 0.12)),
    [fx, fz] = [Math.sin(p.az), Math.cos(p.az)],
    W = PART * s.cell,
    H = 128 * s.cell,
    z = s.z0 + r0 * s.cell - p.z;
  return Uint8Array.from({ length: s.n / PART }, (_, k) => {
    const x = s.x0 + k * W - p.x;
    if (Math.max(x, 0, -x - W, z, -z - H) <= near) return 0;
    let behind = 0,
      left = 0,
      right = 0;
    for (let q = 0; q < 4; q++) {
      const ex = x + (q & 1) * W,
        ez = z + (q >> 1) * H,
        d = ex * fx + ez * fz,
        l = ex * fz - ez * fx;
      if (d < 0) behind++;
      if (l < -Math.max(d, 0) * tan - side) left++;
      if (l > Math.max(d, 0) * tan + side) right++;
    }
    return behind === 4 || left === 4 || right === 4 ? 2 : 0;
  });
};
/** Put the origin at a place in the world (whole metres, and whole tiles of grass). */
function put(x: number, z: number) {
  origin = { x: Math.round(x / 24) * 24, z: Math.round(z / 24) * 24 };
  grids.origin = origin;
  grids.place();
  wood.from(origin.x, origin.z);
  low.from(origin.x, origin.z);
  grass.again();
  works.from(origin);
  AIR.here.value.set(origin.x, 131072 - origin.z);
}
// What moves is pulled out of shape by its speed, and its pulled ends run into wet paint (the owner's choice, 2026-12-22: "the 'wet' variants").
AIR.deform.value = 0.85;
/** The card counts in small numbers, finest near 0: as the walk goes on, the origin is brought along. Nothing on the screen moves. */
function reorigin(far = 1200) {
  if (Math.max(Math.abs(eye.x), Math.abs(eye.z)) < far) return false;
  const was = origin;
  put(eye.x + origin.x, eye.z + origin.z);
  const dx = origin.x - was.x,
    dz = origin.z - was.z,
    by = new THREE.Vector3(dx, 0, -dz);
  if (watcher) (watcher.p.x -= dx), (watcher.p.z += dz);
  eye.x -= dx;
  eye.z -= dz;
  cam.position.sub(by);
  style?.moved(by);
  light.moved(by);
  life.moved(by);
  shifted = true;
  note("origin");
  return true;
}
/** A sea of cloud at dawn, where we stand high over low land (air.ts): how high it lies and how much of it there is. It comes and goes over some ten seconds, and never comes up to us. */
/** And one that lies under a country at any hour (`under`): it is there by place, so nothing of it comes or goes as we walk. */
const sea = { on: !without("sea"), h: 0, k: 0, under: undefined as ReturnType<typeof cloudUnder> };
function clouds(dt: number, atOnce = false) {
  // (by where we stand: the camera is put there only when a frame is drawn)
  const y = under()(eye.x + origin.x, eye.z + origin.z) + eye.up + rise.now,
    up = y - floor,
    dawn = weather === "dawn" ? 1 : weather === "day" ? Math.min(1, Math.max(0, (8.6 - moment.hour) / 1.3)) : 0,
    s = Math.min(1, Math.max(0, (up - 85) / 45)),
    k = sea.on ? dawn * s * s * (3 - 2 * s) * (1 - moment.storm) : 0,
    h = floor + 0.44 * up;
  sea.k += (k - sea.k) * (atOnce ? 1 : 1 - Math.exp(-dt / 9));
  if (sea.k < 0.004) sea.h = h;
  else sea.h += (h - sea.h) * (atOnce ? 1 : 1 - Math.exp(-dt / 14));
  const high = Math.min(130, 0.5 * up);
  sea.h = Math.min(sea.h, y - 28 - 0.5 * high);
  const u = sea.under,
    ramp = (v: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); },
    off = u ? Math.hypot(eye.x + origin.x - u.x, eye.z + origin.z - u.z) : 1e9;
  // (the hour's makes room for it, long before one could see both. By how high the eye is, too: where it hangs over the valley the ground below says nothing, and the cloud went out)
  if (u && off < 12000) dev?.sea(u.h, sea.on ? ramp(off, 12000, 9500) * ramp(Math.max(y, cam.position.y) - u.h, 50, 90) : 0, 90, time, u);
  else dev?.sea(sea.h, sea.k * ramp(off, 12000, 14500), high, time);
}
/** The light in the glowing caves, where a day has them. */
let cavern: ReturnType<typeof caveLight>, roofs: Roofs | undefined, /** Whether we go so fast that the view comes down before a roof from further off (0 to 1). */ flying = 0, /** How much the plain floor under the camera holds it up, and what is left of that behind it (m). */ buoyed = 0;
const lowest = (x: number, z: number, az: number, step = clime.now.reach / 40) => Math.min(...Array.from({ length: 40 }, (_, k) => grids.land(x + Math.sin(az) * k * step, z + Math.cos(az) * k * step)));

/** Get a shape on to the card before it is first seen: some are a megabyte, and several at once would hold up a frame. */
const tiny = new THREE.WebGLRenderTarget(1, 1),
  wings = new THREE.Scene(),
  plain = new THREE.MeshBasicMaterial();
function ready(mesh: THREE.Mesh) {
  // (into a picture, as it will be drawn: for the screen itself the shaders would be others)
  renderer.setRenderTarget(tiny);
  renderer.compile(mesh, cam, scene);
  // its shape, and the shaders of its shadow
  for (const f of [plain, mesh.userData.casts ? mesh.customDepthMaterial : undefined]) {
    if (!f) continue;
    const m = new THREE.Mesh(mesh.geometry, f);
    m.frustumCulled = false;
    wings.add(m);
    renderer.render(wings, cam);
    wings.remove(m);
  }
  renderer.setRenderTarget(null);
}
/** Trees got ready to stand, some thousands a frame. */
async function sorted(w: Wood, T: Float32Array) {
  const parts = Math.ceil(T.length / 6 / 6000) || 1;
  let so = await chore(() => w.sorted(T, 0, parts));
  for (let k = 1; k < parts; k++) so = await chore(() => w.sorted(T, k, parts, so));
  return so;
}
/** What is to be done on this side a little at a time, one a frame (a laying is some 70 of them). */
let chores: (() => void)[] = [];
const chore = <T,>(f: () => T) => new Promise<T>((ok, no) => chores.push(() => { try { ok(f()); } catch (e) { no(e as Error); } })),
  /** For checks: what happened in which frame, and how long the layings took. */
  notes: { frame: number; what: string; ms: number }[] = [];
/** Steps in which time went on. Where we look and how high we rise go by these: by all of them, those of waiting for land counted too, and two parts of one film, drawn on two machines, looked different ways. */
let strides = 0;
let ticks = 0,
  /** How long a frame takes just now (ms). */
  pulse = 16;
let noted = 0,
  noted0 = 0,
  /** When we last came somewhere else, by a jump or a step. */
  jumpedAt = 0;
const note = (what: string, ms = 0) => (noted++, notes.push({ frame: ticks, what, ms }) > 400 && notes.shift());

/** Layings at work on their shadows; and the sun's own round of them, strip by strip over both grids, while it moves (-1: none under way). */
let striping = 0,
  /** Shadows of a laying that are worked out and wait to be shown: till then nothing else may be drawn where they lie. */
  unshown = 0,
  sweeping = -1,
  swept = -1;
function sweep() {
  if (swept === frames) return; // (nothing drawn since: a check is walking on)
  swept = frames;
  if (sweeping < 0) {
    // (while land is being laid too: it did wait for that, up to half a minute after one had come somewhere, and at 6x the sun may go a degree in three seconds: beside a cliff the shadow of long ago lay on a whole slope)
    if (striping || unshown || light.turning || light.marched.angleTo(light.dir) < 0.0035) return;
    light.marched.copy(light.dir);
    sweeping = 0;
  }
  const gi = sweeping < STRIPS ? 1 : 0;
  // (some strips at once where the sun goes quickly: at 6x it may turn a degree in three seconds)
  for (let k = Math.min(lite ? 2 : 4, Math.max(1, Math.ceil(light.marched.angleTo(light.dir) / (lite ? 0.02 : 0.006)))); k > 0; k--) {
    light.hillsOf(gi, null, sweeping % STRIPS, STRIPS, light.marched);
    if (++sweeping % STRIPS === 0) {
      light.hillsIn(gi, true);
      break;
    }
  }
  if (sweeping === 2 * STRIPS) sweeping = -1;
}
const STRIPS = 64,
  laying: [boolean, boolean] = [false, false];
/** Where the fine one that is being laid will lie. */
let laying0: GridSpec | undefined;
/** Lay a grid anew round a place, behind what is being drawn, and change over to it. */
async function lay(gi: 0 | 1, x: number, z: number) {
  const my = trip,
    t = performance.now(),
    s = spec(gi, x, z),
    trees: Float32Array[] = [],
    lows: Float32Array[] = [];
  laying[gi] = true;
  if (!gi) laying0 = s;
  // (it takes the spare grid, where the next place may lie)
  if (fore) (fore = undefined), purge();
  await bands(gi, s, gi ? [] : lanesIn(s), (b, r0, r1) => {
    if (my !== trip) return;
    // (in their own order, whichever worker is done first: what stands in one place with another would else change over with each laying)
    if (b.trees) (trees[r0 / 128] = b.trees), (lows[r0 / 128] = b.low);
    return Promise.all([0, 1, 2].map((k) => chore(() => grids.fill(gi, r0, r1, b, k))));
  });
  if (my !== trip) return;
  const T = joined(trees),
    U = joined(lows),
    make = (add: () => THREE.Mesh) => (my === trip ? chore(() => ready(add())) : 0);
  if (!gi && quick) {
    const at = { x: eye.x + origin.x, z: eye.z + origin.z, yaw: eye.yaw },
      ahead = 40 + going * 8;
    await Promise.all([shape(wood, wood.wanted(T, at, half(), ahead, true)), shape(low, low.wanted(U, at, half(), ahead, true))]);
  } else if (!gi) await Promise.all([grow(wood, T, make), grow(low, U, make)]);
  // (again, if the light was set anew before it could be shown: by a step on or back, which works out the shadows of what is drawn, in the same place)
  for (let shown = false, stand: [Awaited<ReturnType<typeof sorted>>, Awaited<ReturnType<typeof sorted>>] | undefined; !shown; ) {
    const sun = resets;
    unshown++;
    await shaded(gi, () => grids.back(gi).tex, s, () => my !== trip);
    if (my !== trip) return;
    if (!gi) stand = [await sorted(wood, T), await sorted(low, U)];
    shown = await chore(() => {
      unshown = Math.max(0, unshown - 1);
      if (my !== trip || sun !== resets) return my !== trip;
      grids.swap(gi, s);
      lies[gi] = "whole";
      if (!gi) laying0 = undefined;
      light.hillsIn(gi, false);
      if (stand) wood.plant(stand[0]), low.plant(stand[1]), (light.stale = true), grass.fresh();
      grass.again();
      floorTo = lowest(eye.x + origin.x, eye.z + origin.z, eye.yaw);
      note(gi ? "middle" : "fine", performance.now() - t);
      return true;
    });
  }
  if (my !== trip) return;
  laying[gi] = false;
}
/** What was only sketched for the first picture is laid in full after it, where it lies, a band at a time, those we stand on and beside first: so whoever turns round soon finds the land there as it
 * will stay. (It used to be laid in the spare grids, all of it, and to take the old one's place at once some ten seconds after we had come: a change of all the land behind us, in one frame. The
 * owner, 2026-12-24: "we cannot tolerate any of this popping".) The far one, the whole world, comes last. */
let completing = false;
/** The bands of the fine and the middle grid that have parts which are only sketched, and what stands on each band of the fine one. */
interface Rough {
  bands: [boolean[], boolean[]];
  trees: Float32Array[];
  lows: Float32Array[];
}
let sketchy: Rough | undefined;
const roughly = (): Rough => ({ bands: [Array(GRIDS[0].n / 128).fill(quick), Array(GRIDS[1].n / 128).fill(quick)], trees: [], lows: [] });
/** Lay them in full. `z`: where one stands, or will. `live`: in the grids that are drawn; else in the spare ones, of the next place. `stage`: so many of the fine ones are done, and what stands on them is known. */
async function mend(r: Rough, specs: [GridSpec, GridSpec], z: number, road: [number, number][], live: boolean, over: () => boolean, stage: (all: boolean) => Promise<unknown>) {
  const todo = ([0, 1] as const).flatMap((gi) => r.bands[gi].flatMap((on, k) => (on ? [{ gi, k, far: Math.abs(specs[gi].z0 + (k + 0.5) * 128 * specs[gi].cell - z) / (128 * specs[gi].cell) + (gi ? 2.5 : 0) }] : []))).sort((a, b) => a.far - b.far),
    lay1 = async ({ gi, k }: (typeof todo)[number]) => {
      const s = specs[gi],
        [r0, r1] = [k * 128, Math.min(s.n, k * 128 + 128)],
        { band: b } = await ask({ type: "band", gi, r0, r1, spec: s, way: gi ? [] : road, across: lite }, over);
      if (over()) return;
      for (const q of [0, 1, 2]) await chore(() => !over() && grids.fill(gi, r0, r1, b, q, live));
      if (over()) return;
      if (live) grids.mended(gi);
      r.bands[gi][k] = false;
      if (b.trees) (r.trees[k] = b.trees), (r.lows[k] = b.low);
    },
    // (what stands near us is there first; what stands further off when all of the fine land is)
    fine = todo.filter((q) => !q.gi),
    near = fine.slice(0, 5).map(lay1),
    rest = todo.filter((q) => !fine.slice(0, 5).includes(q)).map((q) => ({ gi: q.gi, done: lay1(q) }));
  await Promise.all(near);
  if (!over() && fine.length > 5) await stage(false);
  await Promise.all(rest.filter((q) => !q.gi).map((q) => q.done));
  if (!over() && fine.length) await stage(true);
  await Promise.all(rest.map((q) => q.done));
}
/** Each going to a place, from the press to the first picture: when its parts were done (ms), and how long this side was at work putting shapes on the card. */
const goings: Record<string, number>[] = [];
async function complete(p: Spot, farToo: boolean) {
  const my = trip,
    over = () => my !== trip,
    r = sketchy!,
    s = spec(2, p.x, p.z),
    began = performance.now(),
    // (Test speed keeps when the land near by was laid in full, and when all of it, counted from the first picture)
    trek = goings[goings.length - 1],
    since = () => Math.round(performance.now() - began);
  completing = true;
  laying[0] = laying[1] = true;
  const some = r.bands.some((l) => l.some(Boolean));
  await mend(r, [{ ...GRIDS[0] }, { ...GRIDS[1] }], p.z, lanesIn(GRIDS[0]), true, over, async (all) => {
    const T = joined(r.trees),
      U = joined(r.lows),
      at = { x: eye.x + origin.x, z: eye.z + origin.z, yaw: eye.yaw },
      ahead = 40 + going * 8;
    await Promise.all([shape(wood, wood.wanted(T, at, half(), ahead, true)), shape(low, low.wanted(U, at, half(), ahead, true))]);
    if (over()) return;
    const stand = [await sorted(wood, T), await sorted(low, U)];
    await chore(() => {
      if (over()) return;
      wood.plant(stand[0]);
      low.plant(stand[1]);
      light.stale = true;
      grass.fresh();
      grass.again();
      floorTo = lowest(eye.x + origin.x, eye.z + origin.z, eye.yaw);
      note("mended", performance.now() - began);
      trek[all ? "fineWhole" : "nearWhole"] = since();
    });
  });
  if (over()) return;
  // (the hills' shadows on it, once more: some of them stood on what was sketched)
  for (const gi of [0, 1] as const) if (some) await shaded(gi, () => grids.now[gi].tex, GRIDS[gi], over, () => light.hillsIn(gi, true));
  if (over()) return;
  lies[0] = lies[1] = "whole";
  laying[0] = laying[1] = false;
  if (farToo) await bands(2, s, [], (b, r0, r1) => chore(() => !over() && grids.fill(2, r0, r1, b))).then(async () => {
    // (how coarsely it may be drawn a worker finds out: here it held the page up for 130 to 330 ms, some nine seconds after its first picture)
    const world: Float32Array[] | undefined = over() ? undefined : (await ask({ type: "farther", heights: grids.back(2).heights, spec: s }, over)).world;
    await chore(() => !over() && (grids.swap(2, s, world), (lies[2] = "whole")));
  });
  if (over()) return;
  completing = false;
  trek.whole = since();
  mark("complete");
}
/** The hills' shadows on a grid, a strip at a time (again, if the sun was moved meanwhile), and `then` what is to be done in the same turn as they are shown. */
async function shaded(gi: 0 | 1, tex: () => THREE.Texture[], s: GridSpec, over: () => boolean, then?: () => void) {
  while (sweeping >= 0 && !over()) await chore(() => ((swept = -1), sweep())); // (the sun's own round of them is finished first)
  striping++;
  let sun = resets;
  for (let k = 0; k < STRIPS && !over(); k++) {
    if (sun !== resets) (sun = resets), (k = 0);
    // (for where the sun stood when those now shown were worked out, and not for where it is: they change over at once, and whole slopes in a grazing light went from shadow to sun with it: the tester, 2026-12-29. To where it is by then the sun's own round takes them, which comes in slowly)
    await chore(() => light.hillsOf(gi, { tex: tex(), at: grids.at(s) }, k, STRIPS, light.marched));
  }
  // (what still comes in of the sun's own round is let come in: it would else be cut short, at once. Not for ever, as no time goes by while the walk stands still)
  for (let k = 0; k < 500 && light.turning && !over(); k++) await chore(() => {});
  if (over()) return;
  // (a step on or back has worked them all out itself meanwhile)
  if (then) await chore(() => sun === resets && then());
  striping--;
}
/** All lanes of the day that lie on a grid: the road, those from its places to it, and the one we came by. */
const lanesIn = (s: GridSpec) => lanes(road1!, s.x0, s.z0, s.cell * s.n, astray && [astray]);
/** The place one most likely goes to next, laid beforehand in the two spare grids while we stand and look and nothing else is to be done: then going there is but to change over to it. */
interface Fore {
  p: Spot;
  half: number;
  specs: [GridSpec, GridSpec];
  rough: Rough;
  road: Led;
  /** All of it is there, if some of it sketched, and the shapes for its first picture are on the card. */
  whole: boolean;
  /** And nothing of it is sketched any more. */
  done?: boolean;
}
let fore: Fore | undefined,
  /** How long there has been nothing to do (s). */
  idle1 = 0;
async function prepare(p: Spot) {
  const az = await facing(p),
    f: Fore = { p, half: half(), specs: [spec(0, p.x, p.z), spec(1, p.x, p.z)], rough: roughly(), road: await trace(p), whole: false },
    my = trip,
    over = () => my !== trip || fore !== f,
    view = { x: p.x, z: p.z, yaw: az },
    firsts: Promise<unknown>[] = [];
  if (my !== trip || laying[0] || laying[1]) return;
  fore = f;
  void plotted.then(() => !over() && works.expect(markOf(f.road.stones, 0), p.x, p.z, true)).catch(fail);
  const lay1 = (gi: 0 | 1) =>
    bands(gi, f.specs[gi], gi ? [] : lanesIn(f.specs[0]), (b, r0, r1) => {
      if (over()) return;
      if (b.trees) (f.rough.trees[r0 / 128] = b.trees), (f.rough.lows[r0 / 128] = b.low), firsts.push(shape(wood, wood.wanted(b.trees, view, f.half, 0, true), 0, over), shape(low, low.wanted(b.low, view, f.half, 0, true), 0, over));
      return Promise.all([0, 1, 2].map((k) => chore(() => !over() && grids.fill(gi, r0, r1, b, k))));
    }, unseen(gi, f.specs[gi], { ...p, az }), over);
  await Promise.all([lay1(1), lay1(0)]);
  await Promise.all(firsts);
  if (over()) return;
  f.whole = true;
  // (and in full, as long as nothing else is to be done: then nothing is left to change when we have come there)
  const gone = () => over() || leaving || walkOn || testing;
  await mend(f.rough, f.specs, p.z, lanesIn(f.specs[0]), false, gone, async () => {
    const T = joined(f.rough.trees),
      U = joined(f.rough.lows);
    if (!gone()) await Promise.all([shape(wood, wood.wanted(T, view, f.half, 0), 0, gone), shape(low, low.wanted(U, view, f.half, 0), 0, gone)]);
  });
  if (!gone()) f.done = true;
}
/** See that there is land ahead: a grid is laid anew as soon as the best place for its middle, some way ahead, has moved on from
 * where that is. The fine one then always reaches past the furthest trees. */
function stream() {
  // (between two places we are at neither: land laid now would be laid where we were)
  if (leaving) return;
  for (const gi of [0, 1] as const) {
    if (laying[gi]) continue;
    const g = GRIDS[gi],
      lead = gi ? 2500 : Math.min(700, 300 + going * 5),
      [x, z] = walkOn ? onWay(along + lead) : [eye.x + origin.x, eye.z + origin.z],
      s = spec(gi, x, z);
    if (Math.max(Math.abs(s.x0 - g.x0), Math.abs(s.z0 - g.z0)) > (gi ? 5000 : 384)) void lay(gi, x, z).catch(fail);
  }
}
/** Metres from us to the edge of the fine land. */
const room = () => {
  const g = GRIDS[0],
    x = eye.x + origin.x - g.x0,
    z = eye.z + origin.z - g.z0,
    w = g.cell * g.n;
  return Math.min(x, z, w - x, w - z);
};

// ---- The way ------------------------------------------------------------------------------------------------
/** The day's walk, roughly (by it the places, the light and the bar are told); the road, the same in full detail, found once for the day (road.ts); and what is built along it. */
let coarse: { pts: [number, number][]; at: number[] } = { pts: [], at: [] },
  roads: Promise<Road>,
  road1: Road | undefined,
  plotted: Promise<Plot[]>,
  /** The way from the place we went to on to the road and along it, and the road before it. */
  way: [number, number][] = [],
  wayAt: number[] = [0],
  /** So much of it lies behind the place we went to: from there it is counted, and back from there below nothing. */
  past = 0,
  /** Metres along the way, and along the day's walk; and metres along the way, and along the road. */
  knots: [number, number][] = [],
  stones: [number, number][] = [[0, 0], [1, 1]],
  /** Where that place is, for when the road is found further; and the lane to it from the road, if it is none of the day's places. */
  led: Spot | undefined,
  astray: [number, number][] | undefined,
  finding = false,
  along = 0,
  walkOn = false,
  pace = 6,
  /** How fast we are going (m/s). */
  going = 0;
let said: number | undefined;
const wayEnd = () => wayAt[wayAt.length - 1] - past,
  /** The way as it lies; and as one walks it: over a small bridge along its planks (works.ts, `straight`). */
  rawWay = (s: number) => pointAt(way, wayAt, s + past),
  onWay = (s: number) => works.straight(s, rawWay(s)),
  dayEnd = () => coarse.at[coarse.at.length - 1],
  /** Metres along the day's walk. (A check may say it is elsewhere, for the light.) */
  day = () => {
    if (said !== undefined) return said;
    let i = knots.length - 1;
    while (i > 0 && knots[i - 1][0] > along) i--;
    const [a1, d1] = knots[i],
      [a0, d0] = knots[i - 1] ?? knots[0];
    return d0 + (d1 - d0) * (a1 > a0 ? Math.min(1, Math.max(0, (along - a0) / (a1 - a0))) : 0);
  };
/** Have the road found as far as `to` metres of the day (to begin with some way beyond its last place, and further when somebody walks on), and what is built along it planned; or take what came with the day. */
function survey(to?: number, came?: { road?: Road; plots?: Plot[]; scenes?: Parameters<typeof herds.stage.plan>[0] }) {
  const all = places.map(({ x, z, at }) => ({ x, z, at }));
  roads = (came?.road ? Promise.resolve(came) : ask({ type: "road", coarse: coarse.pts, coarseAt: coarse.at, total: to && whole(to, dayEnd()), places: all })).then((d) => {
    // (with the party the last gap between the islands is leapt over)
    const R = d.road!, before = new Map<string, string>();
    if (WITH_PARTY) R.decks = R.decks?.map((o: Deck) => { const p = onStones(o); if (p !== o) before.set(o.site!, p.site!); return p; });
    for (const p of came?.plots ?? []) if (p.kind === "deck" && before.has(p.as!)) p.as = before.get(p.as!);
    return (road1 = R);
  });
  roads.then(() => came?.scenes && !Q.has("scenes") && herds.stage.plan(came.scenes));
  plotted = roads.then((road) => (came?.road && came.plots ? { plots: came.plots } : ask({ type: "plots", road, places: all, seed: SEED }))).then((d) => (works.plots = d.plots as Plot[]));
  works.stretch = (m) => stretch(road1!, m);
  works.lanes = (m) => clearOf(road1!, m);
}
/** The way from a place to the road and along it. */
async function trace(p: Spot): Promise<Led> {
  const R = await roads,
    i = places.indexOf(p),
    own = p.on !== undefined || i >= 0 ? undefined : ((await ask({ type: "spur", road: R, place: p })) as { spur?: Spur }).spur;
  return { ...lead(R, p, p.on !== undefined ? undefined : (own ?? R.spurs[i])), lane: own && [...own.back, ...own.on] };
}
/** Find more of the road. */
async function find() {
  const my = trip;
  finding = true;
  survey(road1!.to + 20000);
  const all = await trace(led!);
  await plotted;
  finding = false;
  if (my === trip) ({ way, wayAt, knots, stones, past } = all);
}

let trip = 0,
  /** How each of the three grids lies there: not at all yet, only sketched out of view (`unseen`), or whole. */
  lies: ("" | "sketched" | "whole")[] = ["", "", ""],
  /** On our way to another place, the land of which is being made. */
  leaving = false,
  warmed = false,
  /** The origin has just moved: nothing drawn from the old one may serve. */
  shifted = false,
  /** How long a frame took when the page was made ready (ms), and how many times as far the finer versions are drawn for it. */
  gauge = 0,
  further = 1;
const roomy = (k: number) => ((further = k), wood.roomy(k), low.roomy(k));
/** Have the drawing programs begun while the workers make the land. There are some fifty, and it is the graphics driver that makes them, on its own time, once it is asked; it used to be
 * asked when all else was done. So a frame is gone through as it will be drawn, but where it would draw we only note what with; and then its programs are asked for, one a turn, so that
 * the workers do not wait for their next jobs. What it asks for too little is made when it is first drawn, as before (`load.mjs --page` counts it). */
const samples: Wood[] = [];
let foreseen = Promise.resolve();
async function foresee() {
  const render = renderer.render,
    noted: { o: THREE.Mesh; m: THREE.Material; s: THREE.Scene; c: THREE.Camera; to: THREE.WebGLRenderTarget | null }[] = [],
    seen = new Set<string>(),
    note = (o: THREE.Object3D, s: THREE.Scene, c: THREE.Camera, also?: THREE.Material) => {
      const to = renderer.getRenderTarget(),
        m = also ?? ((o as THREE.Mesh).material as THREE.Material | undefined);
      if (!m) return;
      const key = `${m.uuid} ${to ? `${to.texture.type} ${to.samples} ${to.texture.colorSpace}` : "screen"}`;
      if (!seen.has(key)) seen.add(key), noted.push({ o: o as THREE.Mesh, m, s, c, to });
    };
  resize();
  samples.push(Wood.samples(false, false, sheets[0]), Wood.samples(true, !lite, sheets[1]));
  // (all that may move is there for this once: the wet paint has programs only for a frame in which something does)
  const strange = samples.map((w) => w.group),
    hid: THREE.Object3D[] = [],
    gust = AIR.gust.value;
  AIR.gust.value = Math.max(0.3, gust);
  works.warm(true);
  motes.warm(true), squall.warm(true), shower.warm(true), edges.warm(true), drift.warm(true);
  scene.add(...strange);
  scene.traverse((o) => o.userData.moves && !o.visible && (hid.push(o), (o.visible = true)));
  // (of the scene itself, what is not to be seen just now, too)
  renderer.render = ((s: THREE.Scene, c: THREE.Camera) => s[renderer.getRenderTarget() === dev!.main ? "traverse" : "traverseVisible"]((o) => note(o, s, c))) as typeof render;
  try {
    draw(0);
    // (which way things face, for the brushes: of what is not to be seen just now, too)
    renderer.setRenderTarget(tiny);
    scene.traverse((o) => o.userData.facing && note(o, scene, cam, o.userData.facing as THREE.Material));
    if (poses) posed.foreseen((o, s, c, to) => (renderer.setRenderTarget(to), note(o, s, c)));
    sheets[0]?.foreseen((m, s, c, to) => (renderer.setRenderTarget(to), note(m, s, c)));
    renderer.setRenderTarget(tiny);
    // (their shadows, a tree's as `ready` has them; and those of the far woods)
    scene.traverse((o) => (o.userData.casts || (o as THREE.Mesh).castShadow) && (o as THREE.Mesh).customDepthMaterial && note(o, o.userData.casts ? wings : scene, cam, (o as THREE.Mesh).customDepthMaterial));
    for (const m of [SHADE, SHADE1, herds.bands[0].shade.material as THREE.Material]) note(new THREE.Mesh(new THREE.BufferGeometry(), m), light.casters, cam);
  } finally {
    renderer.render = render;
    renderer.setRenderTarget(null);
    scene.remove(...strange);
    for (const o of hid) o.visible = false;
    AIR.gust.value = gust;
    works.warm(false);
    motes.warm(false), squall.warm(false), shower.warm(false), edges.warm(false), drift.warm(false);
  }
  for (const { o, m, s, c, to } of noted) {
    await new Promise((f) => setTimeout(f, 0));
    const own = o.material;
    o.material = m;
    renderer.setRenderTarget(to);
    try {
      renderer.compile(o, c, s);
    } finally {
      o.material = own;
      renderer.setRenderTarget(null);
    }
  }
}
/** The grass is as tall as it is to be, in the next picture. */
function cut() {
  grass.settle();
  grass.slow = false;
}
/** Be somewhere else, at once: nothing goes on from where we were. */
function stand(p: { x: number; z: number }, yaw: number, pitch: number) {
  Object.assign(eye, { x: p.x - origin.x, z: p.z - origin.z, yaw, pitch });
  Object.assign(gaze, { yaw, pitch, v: 0, w: 0 });
  Object.assign(aside, { yaw: 0, pitch: 0, t: 9 });
  lean.now = 0;
  eyes.land(), party.land(), escort.land(), aside1.land(eyes.now), vistas.land(), watch.land(), lens.land(), (party.look = undefined), (apart.away = resting = false), (shot.x = shot.z = shot.up = 0);
  Object.assign(rise, { to: 0, now: 0, v: 0, t: 0, stay: 45 });
  icy = nameOf(grids.kind(p.x, p.z)) === "Blue ice" ? 1 : 0;
  frames = 0;
  landed = true;
  floor = floorTo = lowest(p.x, p.z, yaw);
}
/** Go to a place of the day, or to any other spot. Whoever is asked to go on to yet another before that is there lets it be: only the last one goes on to its end (true). */
async function go(to: number | Spot): Promise<boolean> {
  const p = typeof to === "number" ? places[to] : to,
    next = trip + 1;
  if (!p) return false;
  try {
    return await travel(p, typeof to === "number" ? to : Math.max(0, places.findIndex((q) => q.at > p.at) - 1));
  } catch (e) {
    // (what goes wrong on the way to where nobody wants to go any more is nobody's concern)
    if (trip !== next) return void console.warn("on the way to a place given up:", e), false;
    throw e;
  }
}
/** Which way one looks from a place when one comes there: where most is to be seen; and the party, who stand before us already, are in the picture from the first. */
async function facing(p: Spot): Promise<number> {
  if (!WITH_PARTY) return p.az;
  const l = await trace(p);
  return atThem(p, pointAt(l.way, l.wayAt, l.past + Party.lead(0) - MIDDLE), p.az);
}
/** (Not as far from them as the view may go when we walk: a bend may be near.) */
function atThem(p: { x: number; z: number }, [x, z]: number[], want: number) {
  const az = Math.atan2(x - p.x, z - p.z);
  return az + Math.max(-0.28, Math.min(0.28, turn(want - az)));
}
/** Which way one looks to have the party in the picture, from there: toward what there is to see (`want`, `tip`) so far as they stay in it (`most`, radians); from beside, it is them one looks at, a little below the middle. */
function holding(x: number, y: number, z: number, want: number, tip: number, most: number, /** Which way the way goes. */ ahead: number) {
  const mid = party.mid(), [mx, mz] = onWay(mid), d = Math.max(4, Math.hypot(mx - x, mz - z)), low = Math.atan2(under(mid)(mx, mz) + 1.2 - y, d), az = Math.atan2(mx - x, mz - z), k = escort.beside, [lx, ly, lz] = escort.aim(onWay, mid, (s) => under(s)(...onWay(s))), look = Math.atan2(lx - x, lz - z), tilt = Math.atan2(ly - y, Math.max(3, Math.hypot(lx - x, lz - z))),
    back = d < 40 ? within(az, want, most, ahead) : want;
  return { yaw: back + turn(look - back) * k, pitch: (d < 40 ? /* (nor so far down that they are cut off above: at a rest in the gorge, 23 degrees down for 11 s, 20270103, 16.08 km; the tester) */ Math.max(low - 0.07, Math.min(tip, low + 0.26)) : tip) * (1 - k) + /* (never so high that they are cut off below: on a hillside at a viewpoint it stands 4 m over them) */ Math.max(-0.5, Math.min(tilt, low + 0.24)) * k, k };
}
const lookout = (m: number) => opensTo(...onWay(alongOf(stones, m)));
/** The land along the road, for the camera that goes with the three: as it really lies, for it looks further ahead than the fine land is made. */
const scouted = { of: undefined as unknown, scout: undefined as Scout | undefined }, vistas = new Vistas(prospect), watch = new Watch(), lens = new Lens(), scout = () => {
  if (scouted.of !== road1) (scouted.of = road1), vistas.anew(), (scouted.scout = road1 && new Scout((m) => pointAt(road1!.way, road1!.at, m), (m) => { const [x, z] = pointAt(road1!.way, road1!.at, m); return footing(road1!, m, x, z, solid(x, z)); }, solid));
  return scouted.scout;
}, solid = (x: number, z: number) => Math.max(onTop(() => ground(x, z)), G.level);
/** How much there is to see from a metre of the road, so far to the right of where it goes: nothing where one cannot stand about (a bridge, stones, under a roof), or where trees or a house stand right before it. */
function* prospect(m: number, off: number): Generator<unknown, number | undefined> {
  const [x, z] = pointAt(road1!.way, road1!.at, m), [a, b] = pointAt(road1!.way, road1!.at, m - 8), [c, d] = pointAt(road1!.way, road1!.at, m + 8), az = Math.atan2(c - a, d - b) + off;
  if (road1!.decks?.some((q) => m > q.from - 45 && m < q.to + 45) || roofs?.near(x, z, 40) || inTown(x, z)) return undefined;
  const h = solid(x, z) + 1.6;
  if (off) for (const q of [9, 18, 30, 46]) for (const o of [-0.25, 0.1]) {
    const u = x + Math.sin(az + o) * q, v = z + Math.cos(az + o) * q;
    if (wood.crowns(u, v, 3.5) > h + 0.02 * q || works.all.some(({ site: w }) => w.kind !== "isle" && w.clear.some(([e, f, g]) => (e - u) ** 2 + (f - v) ** 2 < (g + 2) ** 2))) return undefined;
  }
  // (and farther off a wood hides what the land would show: a clearing in the giant forest was taken for a viewpoint. Of the lines of sight to the skyline no more than a third may end in trees)
  if (off) {
    let shut = 0;
    for (let i = 0; i < 7; i++) {
      const a = az + (i - 3) * 0.15, s = Math.sin(a), c = Math.cos(a); let top = -1;
      for (let q = 60; q < 1500; q *= 1.3) top = Math.max(top, (solid(x + s * q, z + c * q) - h - 2) / q);
      for (const q of [70, 95, 125, 160, 200, 245]) if (wood.crowns(x + s * q, z + c * q, 9) > h + 2 + (top + 0.03) * q) { shut++; break; }
      yield;
    }
    if (shut > 2) return undefined;
  }
  // (the land's true height is asked at every point of three lines of sight out to 9 km. That takes long, so it is done in small pieces, each point once, and then looked along)
  const at = wooded(solid, x, z), views: View[] = [];
  for (const o of [-0.28, 0, 0.28]) {
    const points: number[] = [], heights: number[] = [];
    look((u, v) => (points.push(u, v), 0), x, z, az + o, 9000, 4.6);
    for (let i = 0; i < points.length; i += 2) { heights.push(at(points[i], points[i + 1])); if (i % 10 === 8) yield; }
    let i = 0; views.push(look(() => heights[i++], x, z, az + o, 9000, 4.6));
  }
  return score(meanOf(views));
}
/** The planks of a small bridge are there: whoever of the three stood on the bank below them (we had come there before the bridge had) is put on them, and does not shoot up two metres in a fifth of a second with the cloak over the head. (The tester, 20261228, a jump to 2.87 km.) */
works.bridged = (from, to) => {
  if (!herds.party || way.length < 2 || !party.all.some((o) => { const s = o.g.metre(time) * o.size; return s > from - 1 && s < to + 1; })) return;
  party.land(), party.step(time, 0, along, going, wayEnd(), calls);
};
/** Come to a place: the party stands there already, and the camera a step beside the way as on the walk, for from straight behind each of them hides another. */
function meet(want: number) {
  if (!PARTYING || pace >= 20 || way.length < 2) return;
  party.step(time, 0, along, 0, wayEnd(), calls);
  // (and they are in the first picture of a place: they joined a frame after it, and so softly, and one saw through them for two seconds. The tester, 2026-12-26)
  herds.party = mates;
  const [x, z] = onWay(along);
  // (as high as it will be here, and not where we come from: it asks for room between the trees)
  cam.position.y = trodden(under(), x, z) + eye.up;
  for (let i = 0; i < 100; i++) escort.step(0.1, marked(along), marked(party.mid()), WALK * pace, road1?.decks, free, lookout, scout(), eye.up), escort.over(0.05, onWay, along);
  [shot.x, shot.z] = escort.over(0, onWay, along);
  shot.up = escort.up;
  const x1 = x + shot.x, z1 = z + shot.z,
    // (as `pose` will have it)
    y = Math.max(trodden(under(), x, z) + eye.up + shot.up, grids.height(x1, z1) + 1.9), { yaw, pitch } = holding(x1, y, z1, want, -0.03, /* (and in a narrow picture nearer to them: one or two of the three were cut off in the first picture after every jump, on a phone held upright; the tester, 2026-12-29) */ half() < 0.45 ? Math.max(0.12, 0.72 * half()) * 0.55 : 0.28, Math.atan2(onWay(along + 12)[0] - x, onWay(along + 12)[1] - z));
  (eye.x += shot.x), (eye.z += shot.z);
  Object.assign(eye, { yaw, pitch });
  Object.assign(gaze, { yaw, pitch });
}
async function travel(p: Spot, i: number): Promise<boolean> {
  const my = ++trip,
    az = await facing(p);
  if (my !== trip) return false;
  const count = { left: 0, all: 0 },
    view = { x: p.x, z: p.z, yaw: az },
    firsts: Promise<unknown>[] = [],
    build = (gi: 0 | 1 | 2, w: [number, number][]) => {
      const s = spec(gi, p.x, p.z);
      count.left += s.n / 128;
      count.all += s.n / 128;
      return bands(gi, s, w, (b, r0, r1) => {
        if (my !== trip) return;
        say(`Building the land… ${Math.round((1 - --count.left / count.all) * 100)}%`);
        if (b.trees) (own.trees[r0 / 128] = b.trees), (own.lows[r0 / 128] = b.low);
        // (what shapes it takes is known band by band: they need not wait for the last)
        if (b.trees && quick) firsts.push(shape(wood, wood.wanted(b.trees, view, half(), 0, true), 0), shape(low, low.wanted(b.low, view, half(), 0, true), 0));
        grids.fill(gi, r0, r1, b);
      }, quick ? unseen(gi, s, { ...p, az }) : undefined).then(() => my === trip && (grids.swap(gi, s), (lies[gi] = quick ? "sketched" : "whole")));
    };
  let own = roughly();
  const farToo = lies[2] !== "whole",
    // (going on by a little, the land round about is the same)
    m = spec(1, p.x, p.z),
    middleToo = lies[1] !== "whole" || Math.max(Math.abs(m.x0 - GRIDS[1].x0), Math.abs(m.z0 - GRIDS[1].z0)) > 5000,
    // (as `dress` will have it)
    sun = weather === "day" ? ((suns = daySuns()), sunAlong(p.at)) : sunFor(p, light1.fixed(weather).look.sun.el, ground);
  bound = { p: { ...p, az }, sun, weather };
  completing = false;
  if (!middleToo) own.bands[1].fill(false);
  if (!dev) resize();
  // (it may lie there already)
  const ready1 = fore?.whole && fore.p === p && !farToo && Math.abs(fore.half - half()) < 0.02 ? fore : undefined;
  fore = undefined;
  idle1 = 0;
  // (what the last place was still waiting for is let go)
  purge();
  for (const f of arrived.splice(0)) f();
  const began = performance.now(),
    trek: Record<string, number> = { place: i, card: 0 },
    // (with what the graphics chip has been given to do till then: it is waited for)
    stage = (k: string) => (renderer.getContext().readPixels(0, 0, 1, 1, 6408, 5121, new Uint8Array(4)), (trek[k] = Math.round(performance.now() - began)));
  goings.push(trek);
  here = i;
  leaving = true;
  chores = [];
  laying[0] = laying[1] = finding = false;
  laying0 = undefined;
  striping = unshown = 0;
  sweeping = -1;
  along = going = past = 0;
  way = [[p.x, p.z]];
  wayAt = [0];
  knots = [[0, p.at]];
  stones = [[0, 0], [1, 1]];
  astray = undefined;
  led = p;
  label(p.biome, p.at);
  say("Building the land…");
  if (ready1) {
    ({ way, wayAt, knots, stones, past } = ready1.road);
    void plotted.then(() => my === trip && works.expect(markOf(stones, 0), p.x, p.z)).catch(fail);
    own = ready1.rough;
    for (const gi of [1, 0] as const) grids.swap(gi, ready1.specs[gi]), (lies[gi] = own.bands[gi].some(Boolean) ? "sketched" : "whole");
  } else {
    const rest = [farToo && build(2, []), middleToo && build(1, [])],
      road = await trace(p);
    if (my !== trip) return false;
    ({ way, wayAt, knots, stones, past } = road);
    astray = road.lane;
    // (what is built in sight is made meanwhile)
    void plotted.then(() => my === trip && works.expect(markOf(stones, 0), p.x, p.z)).catch(fail);
    await Promise.all([...rest, build(0, lanesIn(spec(0, p.x, p.z)))]);
  }
  if (my !== trip) return false;
  mark("land");
  stage("land");
  say("Growing what stands on it…");
  sketchy = own;
  const T = joined(own.trees),
    U = joined(own.lows),
    make = (add: () => THREE.Mesh) => {
      if (my !== trip) return;
      const t = performance.now();
      ready(add());
      trek.card += performance.now() - t;
    };
  // (who lives here is asked for now, and waited for with what is built, before the first picture; the first time before that, when something must be there to have its programs tried)
  let living = false;
  const beasts = herds.forBiomes([p.biome]);
  void beasts.catch(() => {}).then(() => (living = true));
  await Promise.all(quick ? firsts : [grow(wood, T, make), grow(low, U, make)]);
  const cast = !warmed || !quick ? (await beasts)[0] : void beasts.catch(fail);
  if (my !== trip) return false;
  mark("shapes");
  stage("shapes");
  say("Lighting it…");
  await new Promise((f) => setTimeout(f, 0));
  if (my !== trip) return false;
  wood.plant(wood.sorted(T));
  low.plant(low.sorted(U));
  light.stale = true;
  put(p.x, p.z);
  stand(p, az, -0.03);
  meet(p.az);
  leaving = false;
  life.clear(time);
  herds.clear();
  works.clear();
  works.changed?.();
  clime.go(p.biome, 1);
  dress();
  resize();
  style?.resize(size.w, size.h, true);
  stage("lit");
  if (!warmed) {
    // everything that may come into view is drawn once before anything is shown: a shader takes a while to be made, and that is a stop if it is made while walking
    say("Mixing the colours…");
    await foreseen;
    if (my !== trip) return false;
    stage("asked");
    madeAhead = renderer.info.programs?.length ?? 0;
    await new Promise((f) => setTimeout(f, 30));
    if (my !== trip) return false;
    // (from here on nothing is waited for, and nobody can come between)
    warmed = true;
    herds.warm(cast!);
    ready(works.warm(true));
    motes.warm(true), squall.warm(true), shower.warm(true), edges.warm(true), drift.warm(true);
    for (const m of [wood.flatMesh, low.flatMesh]) if (m) ready(m);
    const hid = [land.water, wood.leaves!.mesh, ...life.meshes].map((m) => [m, m.visible] as const);
    for (const f of life.flocks) (f.g.instanceCount = 1), (f.u.more.value.w = 1);
    life.ground.warm(true), life.gulls.warm(true), kites.warm(true);
    for (const [m] of hid) m.visible = true;
    for (let k = 0; k < 2; k++) draw(1 / 60);
    for (const [m, v] of hid) m.visible = v;
    for (const f of life.flocks) f.g.instanceCount = 0;
    life.ground.warm(false), life.gulls.warm(false), kites.warm(false);
    herds.warm();
    works.warm(false);
    motes.warm(false), squall.warm(false), shower.warm(false), edges.warm(false), drift.warm(false);
    draw(1 / 60);
    const px = new Uint8Array(4),
      done = () => renderer.getContext().readPixels(0, 0, 1, 1, 6408, 5121, px);
    done();
    // How long does a frame take here? By that the page is set up, once and for good: how far off the finer trees and shrubs begin (were that changed on the way, all of
    // them would change at once), how fine the storm is, and on a slow machine how large the picture is to begin with.
    squall.sized(Number(Q.get("storm")) || (lite ? 900 : 1200));
    if (!Q.has("hold")) {
      // (five on end, and only then waited for: a chip is slow to start on a single one, and on the walk it draws one while the next is prepared. And again until they get no faster: a card that was
      // asleep takes a while to wake. The owner's laptop took 28 ms a frame at first and 13 ever after, and was given the nearest trees for good, 2026-12-24)
      const five = () => {
        const t = performance.now();
        for (let k = 0; k < 5; k++) draw(1 / 60);
        done();
        return (performance.now() - t) / 5;
      };
      gauge = sizer.wake(five);
      if (!Q.has("scale")) (gauge = sizer.open(gauge)), keep(), sizer.scale !== scale && ((scale = sizer.scale), resize());
      // (so far that no shading is seen to grow on the trees round us as we walk, the owner's "dome": going 15% nearer changes 0 to 4% of the picture in the woods at 2.4, 1 to 7% at 1.6, up to 8% at 1.
      // On an RTX 3060 2.4 costs 1 to 5 ms more than 1.6; the slower must do with less. By the card, not by the place: `Sizer.far`)
      if (lite) further = 1;
      else {
        let t = five();
        const million = renderer.info.render.triangles / 1e6,
          things = scene.children.filter((o) => o.visible && !(o as THREE.Light).isLight && o !== light.sun.target && o !== light.flash.target),
          shadows = renderer.shadowMap.render,
          bare = () => {
            for (const o of things) o.visible = false;
            renderer.shadowMap.render = () => {};
            const e = five();
            renderer.shadowMap.render = shadows;
            for (const o of things) o.visible = true;
            return e;
          };
        let empty = Math.min(t, bare());
        // (whatever else is at work on the card can only make it slower: so of several looks the quickest counts, for half a second at most, and where the first is as good as it gets, or says what is kept, nothing more is asked)
        for (const until = performance.now() + 500; !sizer.sure(t, empty, million) && performance.now() < until; ) (t = Math.min(t, five())), (empty = Math.min(t, empty, bare()));
        further = sizer.far(t, empty, million);
        if (!Q.has("scale")) keep();
      }
      if (!lite && !Q.has("storm")) squall.sized(gauge > 17 ? 1200 : gauge > 11 ? 1600 : 2000);
    }
    storms(true);
    roomy(Number(Q.get("further")) || further);
    // (further off than was thought when the shapes were asked for: those that this asks for besides are waited for too)
    hopping = true;
    await Promise.all([shape(wood, wood.wanted(T, view, half(), 0, true), 0), shape(low, low.wanted(U, view, half(), 0, true), 0)]).finally(() => (hopping = false));
    if (my !== trip) return false;
    style?.resize(size.w, size.h, true);
    frames = 0;
    landed = true;
  }
  // what is built in sight is there when the picture is (or a floating rock came into the open sky as a grid of dots, for four seconds). No longer than it is worth waiting for: the rest comes softly
  await plotted;
  if (my !== trip) return false;
  for (const until = performance.now() + 5000; performance.now() < until; ) {
    works.step(walker(), origin);
    if (living && !works.awaits(walker())) break;
    await new Promise((f) => setTimeout(f, 15));
    if (my !== trip) return false;
  }
  works.step(walker(), origin);
  // (and they stand there in it: they came a frame later, or as long after as their shapes took, all at once: antelopes 37 m off, `walk.mjs jumps`. If there are none yet, they come softly)
  herds.step(walker(), 0);
  // (a great scene near by is looked for a place, and gone through, while nothing is shown yet: wild/stage.ts)
  herds.stage.hastens(false);
  for (const t = performance.now(); herds.stage.urgent && performance.now() - t < 1700; herds.step(walker(), 0)) { await new Promise((f) => setTimeout(f, 0)); if (my !== trip) return false; herds.stage.hastens(performance.now() - t > 1400); }
  herds.stage.hastens(false);
  herds.met1 = true;
  say("");
  // (and the grass round it short: it was seen to go down for four seconds, by every village one came to)
  cut();
  draw(1 / 60);
  stage("shown");
  jumpedAt = performance.now();
  note("came to a place");
  if (!loaded.marks) {
    mark("ready");
    loaded = { marks: { ...marks }, jobs: Object.fromEntries(Object.entries(jobs).map(([k, o]) => [k, [o.n, Math.round(o.work)]])), workers: nW, goings, programs: [madeAhead, renderer.info.programs?.length ?? 0], late: (renderer.info.programs ?? []).slice(madeAhead).map((q: any) => (renderer.getContext().getShaderSource(q.fragmentShader) ?? "").replace(/^#.*$/gm, "").replace(/\s+/g, " ").slice(-260)) };
  }
  if (quick) void complete(p, farToo).catch(fail);
  return true;
}
// ---- Seeking --------------------------------------------------------------------------------------------------
// By the bar under the picture and the buttons beside it (seek.ts), to any metre of the day. A little way on or back lies there already, and is but a step (`hop`); further off is gone to as to a place.
/** Where the walk ends, along the way (m). */
const goal = () => Math.min(wayEnd() - 40, wayTo(dayTo()) ?? Infinity);
/** Where we are being taken to, along the day (m), until we are there: whoever presses again means from there. */
let aim: number | undefined,
  hopping = false;
/** The place one is at or has passed last; and those the arrows go to from there: back to the one just passed before the one before it. */
const lastPlace = (at: number) => Math.max(0, places.filter((q) => q.at <= at).length - 1),
  nextPlace = (at: number) => Math.max(0, places.findIndex((q) => q.at > at + 60)),
  placeBefore = (at: number) => (places.filter((q) => q.at < at - 150).length || places.length) - 1;
/** How far the day goes. */
const dayTo = () => Math.min(dayEnd(), dayLong),
  /** Where on the way found so far a metre of the day is, or nothing. */
  wayTo = (at: number) => {
    if (knots.length < 2 || at < knots[0][1] || at > knots[knots.length - 1][1]) return undefined;
    const i = Math.max(1, knots.findIndex((k) => k[1] >= at)),
      [a0, d0] = knots[i - 1],
      [a1, d1] = knots[i];
    return a0 + ((a1 - a0) * (at - d0)) / Math.max(1e-6, d1 - d0);
  },
  /** Which way the walk goes on from there. */
  onward = (s: number) => {
    const [ax, az] = onWay(Math.min(s, wayEnd() - 60)),
      [bx, bz] = onWay(Math.min(wayEnd(), s + 90));
    return Math.atan2(bx - ax, bz - az);
  };
/** Whether what is seen from there lies there: near the middle of the fine grid, as when it was laid for it, and no part of it only sketched. */
function covered(q: { x: number; z: number; az: number }) {
  const c = spec(0, q.x, q.z);
  // (the one being laid comes in the place of this one, and must do too)
  for (const g of [GRIDS[0], laying0]) if (g && Math.max(Math.abs(c.x0 - g.x0), Math.abs(c.z0 - g.z0)) > 384) return false;
  for (const gi of [0, 1, 2] as const) {
    if (lies[gi] === "whole") continue;
    if (lies[gi] !== "sketched" || !bound) return false;
    const need = unseen(gi, GRIDS[gi], q),
      have = unseen(gi, GRIDS[gi], bound.p);
    for (let r0 = 0; r0 < GRIDS[gi].n; r0 += 128) {
      if (gi < 2 && !sketchy?.bands[gi as 0 | 1][r0 / 128]) continue;
      const h = have(r0);
      if (need(r0).some((v, k) => !v && h[k])) return false;
    }
  }
  return true;
}
/** All that stands on the land there is. */
const stood = (w: Wood) => (w as unknown as { T: Float32Array }).T;
/** Go on or back by a step, if what is there to be seen lies there already: nothing is left but the light to be set. */
async function hop(at: number, mine: number): Promise<boolean> {
  const s = wayTo(at);
  if (s === undefined || leaving || !warmed) return false;
  const [x, z] = onWay(s),
    // (standing, one looks where one looked)
    want = walkOn ? onward(s) : eye.yaw,
    az = PARTYING && pace < 20 ? atThem({ x, z }, onWay(Math.min(wayEnd(), s + Party.lead(0) - MIDDLE)), want) : want,
    my = trip,
    t = performance.now();
  if (!covered({ x, z, az })) return false;
  const see = { x, z, yaw: az };
  hopping = true;
  try {
    // (what has been grown and waits for its turn to be put on the card)
    for (const f of arrived.splice(0)) f();
    await Promise.all([shape(wood, wood.wanted(stood(wood), see, half(), 0, true), 0), shape(low, low.wanted(stood(low), see, half(), 0, true), 0)]);
  } finally {
    hopping = false;
  }
  if (my !== trip || mine !== wishes) return true;
  if (!covered({ x, z, az })) return false;
  const pitch = walkOn ? -0.03 : eye.pitch;
  along = s;
  going = 0;
  stand({ x, z }, az, pitch);
  meet(want);
  reorigin();
  here = lastPlace(at);
  clime.go(countryAt(x, z), 1);
  label(grids.kind(x, z), day());
  // (the light of that hour, and all that goes by where we stand, at once; the sky and its wind stay as they are)
  resets++;
  sweeping = -1;
  light.stale = true;
  shine();
  light.lead(eye.x, eye.z, az, 1);
  opened = ahead = sunny({ x, z, az }, Math.atan2(light.dir.x, -light.dir.z), light.dir.y / Math.hypot(light.dir.x, light.dir.z));
  light.open(opened);
  light.hills();
  clouds(0, true);
  renderer.shadowMap.needsUpdate = true;
  dev?.set(moment.look, floor);
  grass.again();
  cut();
  style?.resize(size.w, size.h, true);
  goings.push({ place: here, hop: Math.round(performance.now() - t) });
  jumpedAt = performance.now();
  note("a step on or back");
  return true;
}
/** Go to a metre of the day. */
async function seek(at: number) {
  const mine = ++wishes;
  at = Math.max(0, Math.min(dayTo() - 20, at));
  aim = at;
  dayBar.show(at);
  try {
    if (await hop(at, mine)) return;
    if (mine !== wishes) return;
    // (on the road: whoever walks here from before comes by just this place)
    const R = await roads,
      on = metreOf(R, at),
      { spot: p } = (await ask({ type: "spot", coarse: R.way, coarseAt: R.at, at: on, built: (await plotted).filter((q) => Math.abs(q.s - on) < 200).map((q) => [q.x, q.z, q.r]) })) as { spot: Spot };
    if (mine !== wishes) return;
    Object.assign(p, { at, on });
    // (on the walk one looks along the way, and does not turn to it from the best view)
    if (walkOn) {
      const [bx, bz] = pointAt(R.way, R.at, on + 150);
      p.az = Math.atan2(bx - p.x, bz - p.z);
    }
    await go(p);
  } finally {
    if (mine === wishes) aim = undefined;
  }
}
const nameOf = (b: number) => REGIONS[regionOf(b)]?.name ?? BIOMES[b]?.name ?? "";
/** Say where we are: the biome underfoot, and how far along the day's walk. */
let named = -1;
let other = 0;
function label(biome: number, at: number, walking = false) {
  dayBar.show(aim ?? at);
  // (where two countries grow into one another it is still the first, until we have been a while in the next)
  if (biome >= 0 && biome !== 255 && (!walking || regionOf(biome) === regionOf(named) || ++other > 12)) (named = biome), (other = 0);
  else if (regionOf(biome) === regionOf(named)) other = 0;
  // (by the same name as the bar beside it: at a border, the ground underfoot may be of the next one a hundred metres sooner)
  $("place").textContent = `${dayBar.land(at) || nameOf(named)}, ${(at / 1000).toFixed(typeof DIAGNOSING !== "undefined" && DIAGNOSING ? 2 : 1)} km${typeof DIAGNOSING !== "undefined" && DIAGNOSING ? `, ${Math.round(eye.up + rise.now)} m up` : ""}${weather === "day" && moment ? `, ${clock(moment.hour)}` : ""}`;
}

// ---- Walking --------------------------------------------------------------------------------------------------
const WALK = 1.35,
  /** Where the walk looks by itself, and how fast that is turning; and how far the viewer has turned from it, `t` seconds ago. */
  gaze = new Gaze(),
  aside = { yaw: 0, pitch: 0, t: 9 },
  turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)),
  /** How far the head is turned from the way, toward the side with more to see: `to` what, for how long it has been so. */
  /** Whether the view turns to what there is to see (for a check, not); and how far it is turned from the way now (radians). */
  lean = { on: true, now: 0 },
  /** What one turns to as one goes by. */
  eyes = new Looks(),
  /** A view as the survey has it, from a place in the world. */
  view = (x: number, z: number, az: number, up?: number) => meanOf([-0.28, 0, 0.28].map((o) => look(grids.land, x, z, az + o, 9000, up))),
  /** The walk mostly goes at eye height; now and then, where there is more to see from above, the view rises, stays a while and comes down again, always
   * slowly. `to`, `now`: how much higher than the eye (m); `t`: seconds since it last set out for somewhere. */
  rise = { on: true, to: 0, now: 0, v: 0, t: 0, stay: 45 };
/** Is it time to go up, or down again? */
function lift() {
  if (rise.t < rise.stay) return;
  const x = eye.x + origin.x,
    z = eye.z + origin.z,
    n = Math.abs(Math.floor(along)) % 9973;
  rise.t = 0;
  if (rise.to > 0) (rise.to = 0), (rise.stay = 85 + 55 * hash2(n, 3, 901));
  else {
    // (over the crowns, or not at all, for as far as we walk before we are down again; and only for more of a view than there is from below)
    const up = 15 + 17 * hash2(n, 1, 901),
      far = Math.max(60, Math.min(600, going * 75));
    let crowns = wood.crowns(x, z, 30);
    for (let d = 40; d <= far; d += 40) crowns = Math.max(crowns, wood.crowns(...onWay(Math.min(wayEnd(), along + d)), 30));
    const need = crowns > 0 ? crowns + 5 - grids.height(x, z) - eye.up : 0,
      to = Math.max(up, need),
      gain = score(view(x, z, eye.yaw, eye.up + to)) - score(view(x, z, eye.yaw, eye.up));
    if (to < 42 && gain > 0.12) (rise.to = to), (rise.stay = 34 + 18 * hash2(n, 2, 901));
    else rise.stay = 12;
  }
}
/** What there is to look at besides the land: the herds and people about, and what is built or floats (looks.ts). */
const names = new WeakMap<object, string>();
let named1 = 0;
/** The party that walks before us, and where the camera is to see them, beside where the walk has it (party.ts): so far east, north and up. */
/** A worker for the cloaks alone, as the others are at a house for seconds at a time; begun with the page, and used once it has answered (it takes 0.4 s to come, and they hung stiff for so long). */
let sewing = false;
const sewer = WITH_PARTY && !Q.has("sew") ? new Worker(url) : undefined;
if (sewer) (sewer.onmessage = (e) => { if (e.data.error) (sewing = false), console.error(`the cloaks: ${e.data.error}`); else if (e.data.sewn) party.sewn(e.data.sewn); else sewing = true; }), (sewer.onerror = () => void (sewing = false)), sewer.postMessage({ type: "cloth" });
const PARTYING = WITH_PARTY,
  shot = { x: 0, z: 0, up: 0 },
  escort = new Shots(),
  aside1 = new Aside(),
  apart = new Apart(),
  party = new Party(onWay),
  /** (Single file over a bridge, with a hand on its rope.) */
  calls: Asked = {
    narrow: (s, side) => Math.min(works.narrow(s), roomOn(road1, marked(s)), beside(s, side)),
    stones: (s) => stonesAt(s),
    tread: (a, b) => treads(road1, a, b, works.tread(a, b, grids.height(a, b))),
    // (as the model has them: concept/models/painted-canyon.ts, `grip`)
    hand: (s) => { const m = marked(s), d = road1?.decks?.find((q) => /bridge/.test(q.kind) && m > q.from - 2 && m < q.to + 2), x = d ? Math.max(-1, Math.min(1, (2 * (m - d.mid)) / (d.to - d.from))) : 1; return { high: 1.02 - 0.12 * (1 - x * x), out: 0.68 }; },
    rope: (s) => { const m = marked(s); let k = 0; for (const d of road1?.decks ?? []) if (/bridge/.test(d.kind)) k = Math.max(k, smooth(d.from - 0.6, d.from + 0.8, m) * smooth(d.to + 0.6, d.to - 0.8, m)); return k; },
  },
  /** The gaps with stones on the road as it lies now (decks.ts), by the way. */
  leaps = { of: undefined as Road | undefined, wayed: 0, first: undefined as [number, number] | undefined, l: [] as { from: number; to: number; l: Stones }[] },
  stonesAt = (s: number): Stones | undefined => {
    const R = road1;
    // (and by where that begins: after a jump along the same road the way was often just as long, the stones were looked for where they had lain by the way before, and the party walked over the gaps in the air)
    if (leaps.of !== R || leaps.wayed !== way.length || leaps.first !== way[0]) {
      (leaps.of = R), (leaps.wayed = way.length), (leaps.first = way[0]);
      leaps.l = (R?.decks ?? []).filter((d) => d.kind === "stones" && d.stones).map((d) => {
        const all = d.stones!.all, [ax, az] = all[0], [bx, bz] = all[all.length - 1], long = (bx - ax) ** 2 + (bz - az) ** 2, a = alongOf(stones, d.from), b = alongOf(stones, d.to);
        return { from: a, to: b, l: all.map(([x, z, y, r]) => ({ x, z, y, r, s: a + (b - a) * (((x - ax) * (bx - ax) + (z - az) * (bz - az)) / long) })) };
      });
    }
    return leaps.l.find((q) => s > q.from - 40 && s < q.to + 45)?.l;
  },
  mates: Mate[] = PARTY.map((o, i) => ({ kind: o.kind, size: party.all[i].size, at: (t) => party.one(i, t) }));
/** Whether a place lies in the town in the canyon's own wall, or just before its houses. */
function inTown(x: number, z: number) {
  const t = CAN?.town, o = t && placed("Great canyon", t.at, -14 * t.hand);
  return !!t && !!o && Math.hypot(x - o.x, z - o.z) < t.half + 12;
}
/** How far to a side of a place of the road (m along it) the camera may go, as high as it is now: well over the ground, and into no tree. */
function free(m: number, side: number, most: number, /** So much higher than now it may go. */ lift = 0) {
  const s = alongOf(stones, m), [ax, az] = onWay(s - 6), [bx, bz] = onWay(s + 6), [x, z] = onWay(s), l = Math.hypot(bx - ax, bz - az) || 1, y = Math.max(under(s)(x, z) + 3, cam.position.y - 1) + lift;
  // (and into no house: over the low ones it may go, but there is nothing to see from there)
  const near = works.all.filter(({ site: w }) => w.kind !== "isle" && Math.hypot(w.x - x, w.z - z) < w.r + most + 6).flatMap(({ site: w }) => w.clear.filter((o) => o[2] > 0.8));
  let far = 0;
  for (let d = 1.5; d <= most; d += 1.5) {
    const u = x + ((bz - az) / l) * side * d, v = z - ((bx - ax) / l) * side * d;
    if (grids.height(u, v) > y - 2.6 || wood.crowns(u, v, 4) > y - 1 || near.some(([a, b, r]) => (a - u) ** 2 + (b - v) ** 2 < (r + 2) ** 2)) break;
    far = d;
  }
  return far;
}
/** How often the birds by the way have been put up. */
const startled = { rounds: 0 };
function sights(): Thing[] {
  const out: Thing[] = [];
  for (const h of herds.on ? herds.all : []) {
    if (h.until !== undefined || h.site === -9 || h.show?.begun !== undefined) continue;
    const a = h.herd.animals[0].at(time);
    if (!names.has(h)) names.set(h, `live:${named1++}`);
    out.push({ id: names.get(h)!, x: a.x, y: grids.height(a.x, a.z) + 1.2, z: a.z, worth: Math.min(1.7, 0.75 + 0.12 * h.herd.animals.length), near: 14, far: 300 });
  }
  for (const { site: w, tall } of works.on ? works.all : []) {
    const [worth, far] = w.worth ?? worthOf(w.kind);
    // (one does not look round for the island one stands on)
    if (w.kind === "isle" && Math.hypot(w.x - eye.x - origin.x, w.z - eye.z - origin.z) < w.r + 20) continue;
    out.push({ id: `${w.kind}:${Math.round(w.x)}:${Math.round(w.z)}`, x: w.x, y: w.y + (w.kind === "isle" ? tall - 45 : w.floats ? 60 : Math.min(14, 0.45 * tall)), z: w.z, worth, near: Math.max(12, 0.8 * w.r), far });
    // (a hamlet lies on both sides of the way: going through it one looks at its houses)
    if (w.kind === "hamlet" || w.kind === "lone" || w.kind === "mark") for (const [hx, hz, r] of w.clear) if (r > 3.6 && Math.hypot(hx - eye.x - origin.x, hz - eye.z - origin.z) < 130) out.push({ id: `house:${Math.round(hx)}:${Math.round(hz)}`, x: hx, y: grids.height(hx, hz) + 3, z: hz, worth: 0.95 + 0.04 * Math.min(8, r), near: r + 5, far: 130 });
  }
  // (and the gulls that hang at the edge, as high as the view has risen)
  if (life.gulls.state === "here") { const { x, z } = life.gulls.at; out.push({ id: `live:gulls:${Math.round(x)}`, x, y: grids.height(x, z) + 3 + 0.92 * rise.now, z, worth: 1.7, near: 5, far: 150 }); }
  return out;
}
/** Whether the land lets us see it. */
function open(s: Thing) {
  const x = eye.x + origin.x, z = eye.z + origin.z, y = cam.position.y;
  for (let i = 1; i < 16; i++) if (grids.height(x + ((s.x - x) * i) / 16, z + ((s.z - z) * i) / 16) > y + ((s.y + 2 - y) * i) / 16) return false;
  return true;
}
/** How open the ground is, for a small bird: short grass by a house or where others grazed; not among bushes. */
function bare(x: number, z: number) {
  let o = works.all.some((w) => w.site.mown.some((m) => Math.hypot(m[0] - x, m[1] - z) < 0.8 * m[2])) ? 0.9 : 0.6;
  low.standing(x, z, 2, (_a, _b, h) => (o -= 0.3 * Math.min(1, h)));
  return Math.max(0, o);
}
/** What the birds are told. */
function about(): Here {
  const x = eye.x + origin.x,
    z = eye.z + origin.z,
    [ax, az] = walkOn ? onWay(along + 4) : [x, z];
  return { now: time, x, z, yaw: eye.yaw, going, way: walkOn ? Math.atan2(ax - x, az - z) : eye.yaw, biome: Math.max(0, named), hour: moment.hour, origin, up: rise.now, height: (a, b) => grids.height(a, b), kind: (a, b) => grids.kind(a, b), crowns: wood.crowns, open: bare, on: walkOn ? (d) => onWay(along + d) : undefined };
}
/** And the herds. */
/** The three at a metre of the road stand on a bridge, or all but: there they do not stop. */
const bridged = (m: number) => !!road1?.decks?.some((q) => m > q.from - 12 && m < q.to + 6);
/** How long we shall take from one metre of the way to another (s), as steep and winding as it is. */
const takes = (from: number, to: number) => { let t = 0.8 * Math.max(0, 1 - going / (WALK * pace)); for (let s = from; s < to; s += 6) t += Math.min(6, to - s) / Math.max(0.2, stridden(s + 3, WALK * pace)); return t; };
const walker = () => ({ now: time, x: eye.x + origin.x, z: eye.z + origin.z, yaw: eye.yaw, along, long: way.length > 1 ? wayEnd() : 0, at: onWay, raw: rawWay, going, want: walkOn ? WALK * pace : 0, would: WALK * pace, takes, /* (whether the three will stop to look when we are there; they are some way before us) */ stays: (m: number) => !squall.shown && !bridged(m + 20), half: half(), mark: (s: number) => markOf(stones, s), of: (m: number) => alongOf(stones, m) });
/** One step of everything but the drawing. */
function advance(dt: number) {
  ticks++;
  if (dt > 0) strides++;
  const x0 = eye.x,
    z0 = eye.z;
  if (walkOn) walk(dt);
  else {
    if (!move(dt)) going = 0;
    // (they stand before us when we stand)
    if (apart.away) (apart.away = false), party.land();
    if (PARTYING && (pace < 20 || party.staged) && way.length > 1) party.step(time + dt, dt, along, 0, wayEnd(), calls), (herds.party = mates);
  }
  // the view: along the way while walking, and what the viewer has turned from that
  aside.t += dt;
  if (walkOn && aside.t > 5) (aside.yaw *= Math.exp(-dt / 1.5)), (aside.pitch *= Math.exp(-dt / 1.5));
  eye.yaw = gaze.yaw + aside.yaw;
  eye.pitch = Math.max(-0.7, Math.min(0.7, gaze.pitch + aside.pitch));
  if (dt && Math.hypot(eye.x - x0, eye.z - z0) > 0) {
    light.lead(eye.x, eye.z, eye.yaw, 1 - Math.exp(-dt / 12));
    // (some 300 m from one country's light to the next one's; at a run no faster than in half a minute)
    // (and out of the caves within some 100: their dim light went with one far out into the day)
    const out1 = roofs?.past(eye.x + origin.x, eye.z + origin.z) ?? -1, quick = out1 > -8 && out1 < 260, far = 1 - Math.exp(-Math.min(Math.hypot(eye.x - x0, eye.z - z0) / (quick ? 40 : 130), dt / (quick ? 4 : 9)));
    clime.go(countryAt(eye.x + origin.x, eye.z + origin.z), far);
    icy += ((nameOf(named) === "Blue ice" ? 1 : 0) - icy) * far;
    shine();
    if (ticks % 12 === 0) ahead = sunny({ x: eye.x + origin.x, z: eye.z + origin.z, az: eye.yaw }, Math.atan2(light.dir.x, -light.dir.z), light.dir.y / Math.hypot(light.dir.x, light.dir.z));
    light.open((opened += (ahead - opened) * (1 - Math.exp(-dt / 4))));
    if (Math.abs(floorTo - floor) > 0.5) floor += (floorTo - floor) * (1 - Math.exp(-dt / 15));
    dev?.set(moment.look, floor);
  }
  if (dt && places.length && moment) {
    const h = about();
    // (before a storm: birds, then the herds, out from under it, past us and away, and all of them gone before the first drop, some 52 s on its clock. After that nobody flies till the worst is over)
    if (squall.shown) {
      (h.from = squall.goes + Math.PI), (h.hush = squall.dark > 0.75);
      for (const t of [27, 33, 40]) if (squall.t >= t && fled < t && squall.t < t + 4) (fled = t), life.before(h);
      // (they are off before its shade is over them, some 32 s on its clock)
      herds.storm = squall.t < 53 ? squall.goes : undefined;
      if (squall.t > 23 && squall.t < 53) herds.flee(walker(), squall.goes);
    } else (fled = 0), (herds.storm = undefined);
    life.step(h), herds.step(walker(), dt), works.step(walker(), origin), kites.step(works.on ? works.all : []);
  }
  light.turn(dt / 3);
  clouds(dt, frames < 3);
  stream();
  if (!reorigin()) {
    const c = chores.shift() ?? arrived.shift(),
      t = performance.now();
    if (c) c();
    // (after the first picture of a place there is much to be done: a seventh of each frame is for that)
    while (completing && patient && performance.now() - t < Math.min(250, Math.max(3, 0.14 * pulse)) && (chores.length || arrived.length)) (chores.shift() ?? arrived.shift())!();
    if (sweeping >= 0 || !c || light.marched.angleTo(light.dir) > 0.02) sweep();
  }
  if (way.length > 1 && !finding && !leaving && wayEnd() - along < 6000 && road1!.to < Math.min(dayEnd(), dayLong + 5000) - 1) void find().catch(fail);
  // (nothing to do for a second, and we stand and look: the next place, then)
  // (and let go of if we set out before it is whole)
  if (walkOn && fore && !fore.done && queue.length) (fore = fore.whole ? fore : undefined), purge();
  if (walkOn && fore && !fore.whole) fore = undefined;
  idle1 = quick && patient && !walkOn && !leaving && !completing && !fore && !laying[0] && !laying[1] && !finding && !queue.length && !busy.size && !chores.length && !arrived.length ? idle1 + dt : 0;
  if (fore && !leaving && fore.p !== places[nextPlace(day())]) (fore = undefined), purge();
  if (idle1 > 1 && places.length > 1) (idle1 = 0), void prepare(places[nextPlace(day())]).catch(fail);
  // (shapes for what we come near to, well before we do)
  if (ticks % 20 === 7 && quick && !leaving) {
    const at = { x: eye.x + origin.x, z: eye.z + origin.z, yaw: eye.yaw };
    for (const w of [wood, low]) void shape(w, w.coming(at, half(), 40 + going * 8)).catch(fail);
  }
  // (if land has run short meanwhile, more of the workers may take what waits)
  if (ticks % 30 === 0 && queue.length) pump();
  if (ticks % 30 === 0 && way.length > 1) {
    !leaving && label(grids.kind(eye.x + origin.x, eye.z + origin.z), day(), true);
    if (walkOn) for (let i = 0; i < places.length; i++) if (places[i].at <= day()) here = i;
  }
}
/** They stand at a viewpoint. */
let resting = false;
/** On along the way. */
function walk(dt: number) {
  // (all that follows is about the way, on which one walks; the camera may be beside it)
  (eye.x -= shot.x), (eye.z -= shot.z);
  const up1 = climbing(along),
    v = stridden(along, going),
    [px, pz] = onWay(along),
    dx = px - origin.x - eye.x,
    dz = pz - origin.z - eye.z,
    off = Math.hypot(dx, dz);
  // (set out or stop within a second or two, not at once; wait where there is no land yet, or if we have strayed)
  // (and come to a halt where the bar ends: one went on for as long as there was land, 20 km past it, the owner, 2026-12-26. There the walk is over, and who walks on begins the day anew)
  const last = goal(),
    clear = !resting && room() > 300 && along + 0.8 * going < last && off < Math.max(12, v * 1.2);
  if (along > last - 2 && going < 0.3 && aim === undefined) (walkOn = false), (going = 0), shown();
  // (`along`, as the three are told it (`party.step`), and not `marked(along)`, which counts from the day's start: after every jump they seemed kilometres behind, and one crawled at a seventh of the pace for good. The tester, 2026-12-26; tester/pace.js looks for it)
  going += ((clear ? v * (PARTYING && pace < 20 ? party.wait(along, going) : 1) : 0) - going) * (1 - Math.exp(-dt / 0.8));
  if (!clear && !resting && off < 12) note("waiting");
  along = Math.min(wayEnd(), along + going * dt);
  const k = off > 0 ? Math.min(off * (1 - Math.exp(-dt / comes(road1, marked()))), Math.max(20, v * 3) * dt) / off : 0;
  eye.x += dx * k;
  eye.z += dz * k;
  rise.t += dt;
  // (up there one is high as it is)
  // (and on a trunk over a gorge one is to be on the trunk: it takes some 45 s to come down from over the trees)
  // (nor with the three before us: it rose 30 m over them at the pass, and they were gone from the picture for a minute and a half. The camera has shots of its own for that, shots.ts)
  if (up1.on > 0 || (PARTYING && pace < 20) || nearing(road1, marked(), 45 * going) || roofs?.near(eye.x + origin.x, eye.z + origin.z, 45 * going + 30)) rise.to = 0;
  else if (rise.on && strides % 20 === 0 && pace < 20) lift();
  // (a spring with much drag: half a minute's movement has no jerk in it)
  // (and it pulls no harder over tall trees, 40 m up, than for 24: that would be a lift, not a gaze)
  rise.v += (0.05 * Math.max(-24, Math.min(24, rise.to - rise.now)) - 0.45 * rise.v) * dt;
  rise.now = Math.max(0, rise.now + rise.v * dt);
  // look to where the way goes, some way on, turning as a head does: gently off, never fast
  const at1 = Math.min(wayEnd(), along + GAZE[0]),
    [tx, tz] = onWay(at1),
    { yaw, far, round } = glance(eye.x + origin.x, eye.z + origin.z, (m) => onWay(Math.min(wayEnd(), along + m))),
    // (from where the camera is: over a gorge that is high over the ground)
    // (and by what one will tread on there: one looked down at the bottom of the gorge from 60 m before the trunk)
    up = under(at1)(tx, tz) + 4 - (cam.position.y - 0.45 * rise.now),
    // On the climb the way goes to and fro: whoever walks slowly looks where it goes, whoever is faster looks out over the land as it sinks away, and at the top so does everybody.
    out = up1.on * Math.max(up1.top, 0.9 * smooth(2.5, 8, going)),
    tip = Math.max(-0.26, Math.min(0.2, 0.6 * Math.atan2(up, Math.max(20, Math.hypot(tx - origin.x - eye.x, tz - origin.z - eye.z))) - 0.02));
  if (apart.step(dt, going, herds.party ? party.mid() - along : 9)) party.land();
  const them = PARTYING && (pace < 20 || party.staged) && !apart.away;
  scout();
  // (at a viewpoint all stop and look out; not in a storm, and not at the very end)
  // (what is played beside the way comes before all else: wild/stage.ts; for the great of it they stop, too)
  const calm = !!(them && road1 && lean.on && !squall.shown), look1 = lean.on && !vistas.here ? herds.stage.look(walker(), yaw) : undefined, scene = look1 && !watch.over(look1.id) ? look1 : undefined, m0 = marked(party.mid()),
    watched = watch.step(time, going, calm ? scene : undefined, !bridged(m0)), stop = calm && !watched && (!!vistas.here || !herds.stage.comes(walker(), 330)) && vistas.step(dt, eyes.now, m0, going), vista = stop ? vistas.here : undefined;
  if (watched) vistas.rested(m0);
  if (vista) { const [x, z] = pointAt(road1!.way, road1!.at, vista.m), [x1, z1] = pointAt(road1!.way, road1!.at, vista.m + 8), l = Math.hypot(x1 - x, z1 - z) || 1, k = vista.side * 300; party.look = { x: x + ((z1 - z) / l) * k + ((x1 - x) / l) * 170, z: z - ((x1 - x) / l) * k + ((z1 - z) / l) * 170 }; } else party.look = watched && scene ? { x: scene.x, z: scene.z } : watched ? party.look : undefined;
  resting = stop || watched;
  eyes.calm = 2.4;
  const show = vista ? undefined : scene;
  // (and the camera is told of what comes within some twelve seconds: it was still high over the land, from a shot of its own, when small ones were at their best, and they were dots; the speed session, 2026-12-29)
  const near = show ?? (calm && !vista ? herds.stage.sights(walker()).find((o) => o.best - time < 12 && !watch.over(o.id)) : undefined);
  eyes.hold(show && { id: `live:${show.id}`, x: show.x, y: show.y + 1.4, z: show.z, worth: 3, near: 0, far: 400 });
  if (them) {
    // (their cloaks blow in the wind that is in the grass and the trees, a storm's too)
    party.wind = 0.45 + 0.95 * AIR.gust.value;
    party.step(time + dt, dt, along, going, wayEnd(), calls);
    escort.step(dt, marked(along), marked(party.mid()), going, road1?.decks, free, lookout, scout(), eye.up, vista, herds.passers(9 + 6 * (going + 1.5)), near && (turn(Math.atan2(near.x - eye.x - origin.x, near.z - eye.z - origin.z) - yaw) > 0 ? 1 : -1), /* (only for what is some way off: with cheetahs 20 m before us it looked down at the grass) */ !!near?.stop && Math.hypot(near.x - eye.x - origin.x, near.z - eye.z - origin.z) > (escort.up > 1 ? 38 : 45) && !roofs?.near(eye.x + origin.x, eye.z + origin.z, 25));
  } else if (escort.right || escort.on) escort.step(dt, 0, 0, going, undefined, free, () => 0);
  herds.party = them ? mates : undefined;
  struck.step(time + dt, party.struck, origin);
  [shot.x, shot.z] = escort.over(dt, onWay, along);
  shot.up = escort.up;
  // (what there is to see, looked at as one goes by; and on a bridge down to both sides)
  eyes.now += dt;
  const me = { x: eye.x + origin.x, y: cam.position.y, z: eye.z + origin.z, az: yaw, v: going },
    m1 = marked(along),
    side = lean.on && !them ? opensTo(me.x, me.z) : 0,
    on = lean.on && !them ? road1?.decks?.map((d) => overDeck(d, m1, going, opensTo)).find((o) => o) : undefined;
  if (!show) {
    if (on) (eyes.at = undefined), (eyes.last = eyes.now);
    // (birds that feed by the way are put up, and fly on ahead: one looks after them)
    else if (startled.rounds !== (startled.rounds = life.ground.state === "away" ? 0 : life.ground.rounds) && startled.rounds) eyes.ahead(7);
    else if (lean.on && strides % 15 === 0) eyes.choose(me, sights(), open, (off) => score(view(me.x, me.z, me.az + off)), side);
  }
  const at = lean.on ? eyes.where(me) : undefined;
  let near1 = 1;
  if (them) {
    // (they are what is held in the picture)
    aside1.step(dt, eyes.now, eyes.at?.s?.id, eyes.at?.s?.worth, !!show);
    const most = aside1.most, to = holding(me.x + shot.x, cam.position.y, me.z + shot.z, at ? yaw + Math.max(-most, Math.min(most, turn(at.yaw - yaw))) : yaw + turn(up1.az - yaw) * out, at?.pitch ?? tip, /* (no further than that they stay in a narrow picture: a phone held upright shows 10 degrees to either side, and they were out of it for a seventh of the time; the tester, 2026-12-29. All the way only for something great) */ aside1.wide > 0.5 && !show ? Math.max(most, 0.36) : Math.min(Math.max(most, 0.36), Math.max(0.12, (half() < 0.45 ? 0.72 : 9) * half())), yaw);
    // (the three and what is played, both; the look comes some two seconds behind what it follows, so that at 6x a scene slid out of a phone's narrow picture: it goes by where we shall be a little later)
    if (show) { const [mx, mz] = onWay(party.mid()), k = aside1.wide * (1 - escort.beside), [q0, r0] = onWay(along), [q1, r1] = onWay(along + 1.3 * going), sx = show.x - me.x - shot.x, sz = show.z - me.z - shot.z, near = smooth(6, 20, Math.hypot(sx, sz)); to.yaw += turn(both(Math.atan2(mx - me.x - shot.x, mz - me.z - shot.z), Math.atan2(sx - (q1 - q0) * near, sz - (r1 - r0) * near), half(), /* (a phone held upright shows either the one or the other) */ !watched && (half() > 0.45 || !show.stop)) - to.yaw) * k; /* (never so far down that they are cut off above: a peacock 13 m off, 32 degrees down, 20261229, 18.58 km) */ to.pitch = Math.max(to.pitch, Math.atan2(under(party.mid())(mx, mz) + 1.2 - cam.position.y, Math.max(4, Math.hypot(mx - me.x - shot.x, mz - me.z - shot.z))) - 0.07); }
    // (and drawn in a little while they stand and watch; then low enough that their feet are not cut off)
    if (show && watched) {
      const [mx, mz] = onWay(party.mid()), x0 = me.x + shot.x, z0 = me.z + shot.z, y0 = cam.position.y, far1 = Math.max(6, Math.hypot(show.x - x0, show.z - z0)), up = (wideOpen * deg) / 2, az0 = Math.atan2(mx - x0, mz - z0);
      // (where each of them really stands, and half a metre for the cloak: one was cut off at the edge, 20261230, 36.02 km)
      let they = 0.06, feet = 0; for (const o of mates) { const m = o.at(time), l = Math.max(2, Math.hypot(m.x - x0, m.z - z0)); they = Math.max(they, Math.abs(turn(Math.atan2(m.x - x0, m.z - z0) - az0)) + 0.5 / l); feet = Math.max(feet, Math.atan2(y0 - (m.y ?? grids.height(m.x, m.z)), l)); }
      near1 = Lens.room(asEver(), up, Math.abs(turn(Math.atan2(show.x - x0, show.z - z0) - az0)), Math.atan2(/* (to where they stand or go, and a body's length) */ show.wide + 2 + lens.runs(show.id, show.x, show.z, time), far1), feet, Math.atan2(y0 - show.y - 2.5, far1), they);
      if (lens.now > 1.01) to.pitch = Math.min(to.pitch, 0.88 * Math.atan(Math.tan(up) / lens.now) - feet);
    }
    gaze.step(dt, to.yaw, to.pitch, GAZE[0], () => 0, 0.22 + (vista ? 0.14 : watched ? /* (a herd at a gallop was at the picture's edge three seconds after its best moment) */ 0.3 : 0.22 * to.k * smooth(2, 7, going)));
  } else if (on && !show) gaze.step(dt, yaw + on.off, tip - on.down, GAZE[0], () => 0);
  else if (at) {
    // (and without them as with them: a little to the side, and all the way only for something great)
    aside1.step(dt, eyes.now, eyes.at?.s?.id, eyes.at?.s?.worth, !!show);
    gaze.step(dt, yaw + Math.max(-aside1.most, Math.min(aside1.most, turn(at.yaw - yaw))), at.pitch ?? tip, GAZE[0], () => 0);
  }
  else gaze.step(dt, yaw + turn(up1.az - yaw) * out, tip * (1 - out) - 0.07 * out, far + (GAZE[0] - far) * out, out > 0.5 ? () => 0 : round);
  drawIn(lens.step(dt, near1));
  lean.now = turn(gaze.yaw - yaw);
  (eye.x += shot.x), (eye.z += shot.z);
}

// ---- The day -----------------------------------------------------------------------------------------------
const now = new Date(),
  asked = Q.get("seed"),
  SEED = asked && /^\d{8}$/.test(asked) ? Number(asked) : ONLY_DAY || now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate(),
  N = 512,
  /** The land in regions, each with a shape of its own (regions.ts); `land=old`: as it was till 2026-12-23. */
  PARTED = Q.get("land") !== "old",
  META = { format: FORMAT, code: (typeof LAND_CODE === "string" ? LAND_CODE : "dev") + (PARTED ? "r" : ""), seed: SEED, n: N };
let L: LandData;
const t0 = performance.now(),
  /** When each part of getting ready was done (ms from the start; the first time only). */
  marks: Record<string, number> = {},
  mark = (k: string) => (marks[k] ??= Math.round(performance.now() - t0));
let loaded: Record<string, unknown> = {},
  /** How many drawing programs there were when the first frame was drawn. */
  madeAhead = 0;
/** How the day's world was come by: from beside the page, kept in the browser, or made. */
let cameBy = "";
/** The day's world as it lies beside the page (worlds.mjs), if this one was built with any and it can be had: a third of a megabyte, instead of the 12 s and more it takes to make it. */
async function shipped(): Promise<Uint8Array | undefined> {
  if (!PARTED || typeof DecompressionStream === "undefined" || Q.has("make")) return undefined;
  const open = async (b: Uint8Array) => new Uint8Array(await new Response(new Blob([b as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer()),
    bytes = (t: string) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0)),
    // (a check opens the page from the disk, where nothing can be asked for: it hands the day in)
    given = (window as any).paintedDay as string | undefined;
  if (given) return open(bytes(given));
  if (typeof WORLDS === "undefined" || !WORLDS.days.includes(SEED)) return undefined;
  try {
    const got = await fetch(`./worlds/${LAND_CODE}/${SEED}.${WORLDS.as}`, { signal: AbortSignal.timeout(20000) });
    if (!got.ok) return undefined;
    return await open(WORLDS.as === "json" ? bytes(await got.json()) : new Uint8Array(await got.arrayBuffer()));
  } catch (e) {
    console.warn("no world beside the page:", e);
    return undefined;
  }
}
async function start() {
  if (!renderer.getContext().getExtension("EXT_color_buffer_float")) return say("This device's graphics cannot draw the painted land. A computer or a newer phone can.");
  say("Opening today's world…");
  type Kept = LandData & { spots?: Spot[] };
  const file = await shipped(),
    day = file && ((await ask({ type: "day", bytes: file }).catch((e) => void console.warn("the world beside the page is of no use:", e))) as Day | undefined),
    saved = day ? undefined : await load<Kept>("land", META, (v) => (v as LandData)?.n === N && (v as LandData).h?.length === N * N);
  cameBy = day ? "a file" : saved ? "the browser" : "making it";
  if (!day && !saved) say("Making today's world…");
  L = day?.land ?? saved ?? (await ask({ type: "world", seed: SEED, n: N, regions: PARTED })).land;
  mark("world");
  setLand(L);
  shaped(L.region && shapeOf(L, L.region));
  OWN.rimY.value = rimOf(L.route, ground);
  land.crown(tops());
  (sea.under = cloudUnder(ground)), (cavern = caveLight(ground)), (roofs = new Roofs(ground));
  // (each worker gets it: a job apiece, all taken before any comes back)
  await Promise.all(workers.map(() => ask({ type: "land", data: L })));
  say("Finding places…");
  const found = await ask({ type: "places", land: L, km: L.route?.parts ? 60 : 40, from: Q.has("from") ? Number(Q.get("from")) * 1000 : undefined, spots: Q.has("from") ? undefined : (day?.spots ?? saved?.spots) });
  places = found.spots;
  const kept: Kept = { ...L, spots: places.slice() };
  if (!day && !saved && !Q.has("from")) setTimeout(() => void save("land", META, kept), 3000);
  // (to the end of its last country, whether there is a place in that or not)
  showers = day?.life?.weather ?? [];
  dayLong = Math.max((places[places.length - 1]?.at ?? 1) + 2000, found.ends ?? 0);
  // (none on the day that shows the new countries: a storm stood over the flooded forest, and all its water was grey)
  light1 = daylight(SEED, L.biome.includes(BIOMES.findIndex((b) => b.name === "Flooded forest")));
  moment = light1.fixed("noon");
  grids.rock(L.rock, L.n, L.cell);
  mark("places");
  if (!places.length) throw new Error("today's walk has no view");
  const want = Q.get("place"),
    best = places.reduce((a, p, i) => (p.score > places[a].score ? i : a), 0);
  coarse = { pts: found.coarse, at: found.coarseAt };
  // (made for a day with nothing in it that waits for the owner's yes, and for the whole of it)
  survey(undefined, Q.has("new") || Q.has("from") ? undefined : day);
  dayBar.set(stretches((s) => regionOf(biomeAt(...pointAt(coarse.pts, coarse.at, s))), dayTo()), dayTo());
  void listed?.().catch(fail);
  if (!Q.has("late")) foreseen = foresee().then(() => void mark("asked"), (e) => void console.warn("programs not asked for beforehand:", e));
  // (as far off as this card was found to draw the finer trees the last time, so that their shapes are asked for by that)
  roomy(Number(Q.get("further")) || (lite ? 1 : sizer.held.reach ?? 1));
  await go(want !== null ? Math.min(places.length - 1, Math.max(0, Number(want))) : best);
  if (Q.has("walk")) (pace = Number(Q.get("walk")) || pace), (walkOn = true), shown();
}

// ---- Looking around -------------------------------------------------------------------------------------------
const keys = new Set<string>();
addEventListener("keydown", (e) => !e.metaKey && !e.ctrlKey && keys.add(e.key.toLowerCase()));
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
addEventListener("blur", () => keys.clear());
let drag: { x: number; y: number; id: number } | undefined;
canvas.addEventListener("pointerdown", (e) => {
  if (frozen) return;
  drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const k = (cam.fov * deg) / canvas.clientHeight;
  aside.yaw -= (e.clientX - drag.x) * k;
  aside.pitch = Math.max(-0.7, Math.min(0.7, aside.pitch + (e.clientY - drag.y) * k));
  aside.t = 0;
  drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
});
for (const n of ["pointerup", "pointercancel"]) canvas.addEventListener(n, () => (drag = undefined));
/** By the keys, for a look about: W A S D, Shift to run, Q and E down and up. */
function move(dt: number) {
  const f = (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0),
    s = (keys.has("d") ? 1 : 0) - (keys.has("a") ? 1 : 0),
    v = keys.has("shift") ? 30 : 7;
  aside.yaw += ((keys.has("arrowright") ? 1 : 0) - (keys.has("arrowleft") ? 1 : 0)) * dt * 0.8;
  if (keys.has("e")) eye.up = Math.min(60, eye.up + v * dt);
  if (keys.has("q")) eye.up = Math.max(1.7, eye.up - v * dt);
  if (!f && !s) return false;
  going = v;
  const x = eye.x + (Math.sin(eye.yaw) * f + Math.cos(eye.yaw) * s) * v * dt,
    z = eye.z + (Math.cos(eye.yaw) * f - Math.sin(eye.yaw) * s) * v * dt,
    S = worldSize();
  if (room() > 300 && x + origin.x > 400 && z + origin.z > 400 && x + origin.x < S - 400 && z + origin.z < S - 400) (eye.x = x), (eye.z = z);
  return true;
}
const press = (id: string, f: () => void) => ($(id).onclick = f),
  /** Counts what was asked for with the buttons: what takes a while to be found gives way to what was asked since. */
  step = (d: 1 | -1) => {
    const mine = ++wishes;
    if (!places.length) return;
    const k = (d > 0 ? nextPlace : placeBefore)(aim ?? day());
    aim = places[k].at;
    dayBar.show(aim);
    void go(k).catch(fail).finally(() => mine === wishes && (aim = undefined));
  };
let wishes = 0;
press("prev", () => step(-1));
press("next", () => step(1));
// The day's bar, and steps along it. (Pressed again before we are there: on from where we are being taken.)
const dayBar = new DayBar($("day"), (at) => (weather === "day" && light1 ? clock(light1.at(at / DAY()).hour) : ""), (at) => void seek(at).catch(fail));
for (const b of Array.from(document.querySelectorAll<HTMLButtonElement>("[data-by]"))) b.onclick = () => places.length && void seek((aim ?? day()) + Number(b.dataset.by)).catch(fail);
press("walk", () => {
  walkOn = frozen || !walkOn;
  freeze(false);
  shown();
  if (walkOn && way.length > 1 && along > goal() - 4) void seek(0).catch(fail);
});
/** Stop everything, so that the page takes no more of the machine than a picture would: no frame is asked for, and the workers are given nothing more to do. Or go on. */
function freeze(on: boolean) {
  if (frozen === on || (on && (testing || !$("loading").hidden))) return;
  frozen = on;
  shown();
  if (on) return void ($("speed").textContent = "Stopped");
  was = performance.now();
  passing = was + 4000;
  $("speed").textContent = "";
  pump();
  requestAnimationFrame(loop);
}
press("freeze", () => freeze(!frozen));
// (whoever asks for another place, light or pace wants to see it)
document.addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest("button");
  // (a button that was clicked keeps the keyboard, and the space bar would press it again)
  if (b && e.detail) b.blur();
  if (frozen && b && b.id !== "freeze" && b.id !== "walk" && b.id !== "mark" && !b.closest("#rec")) freeze(false);
}, true);
// The space bar: walk, or stand still (the owner, 2026-12-24); and on again after a stop. Whoever goes from button to button by the keyboard presses them with it, as everywhere.
addEventListener("keydown", (e) => {
  if (e.key !== " " || e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest?.("button, select, input")) return;
  e.preventDefault();
  if (frozen) return freeze(false);
  if ($("loading").hidden) $("walk").click();
});
for (const b of Array.from(document.querySelectorAll<HTMLButtonElement>("[data-pace]"))) b.onclick = () => ((pace = Number(b.dataset.pace)), shown());
for (const b of Array.from(document.querySelectorAll<HTMLButtonElement>("[data-weather]")))
  b.onclick = () => {
    weather = b.dataset.weather!;
    shown();
    if (places.length) dress();
  };
// What is new, each with a switch, on the test page: so that one sees what it adds, and says which to keep.
declare const TRYING: boolean;
/** The owner's diagnostic page: the same picture, with a switch for each thing suspected of a fault. */
declare const DIAGNOSING: boolean;
/** The page on the open web (build.mjs --public): nobody there to send a marked problem to. */
declare const PUBLIC: boolean;
/** Something to be shown: a herd, something built, a stream with its bridge, a country, a storm. */
interface Sight {
  label: string;
  herd?: string;
  bank?: boolean;
  kind?: string;
  turns?: boolean;
  flock?: string;
  stream?: boolean;
  biome?: number;
  /** High over low land; and the weather it needs. */
  over?: boolean;
  sky?: string;
}
let listed: (() => Promise<void>) | undefined,
  sight: ((w: Sight) => Promise<void>) | undefined,
  /** The weather before a storm was asked for. */
  before: string | undefined,
  shows: Sight[] = [];
if (typeof TRYING !== "undefined" && TRYING) {
  const row = $("new"),
    light2 = () => (clime.go(countryAt(eye.x + origin.x, eye.z + origin.z), 1), shine(), dev?.set(moment.look, floor)),
    found = { sharp: true },
    SWITCHES: [string, () => boolean, (on: boolean) => void][] = typeof DIAGNOSING !== "undefined" && DIAGNOSING ? [
      ["Near shadows", () => found.sharp, (on) => ((found.sharp = on), light.reach(on ? (lite ? 50 : 80) : 4), sharpen(light.near), wood.anew(), low.anew())],
      ["Far shadows", () => !light.noWood, (on) => (light.noWood = !on)],
      ["Low plants", () => low.group.visible, (on) => (low.group.visible = on)],
      ["Animals and people", () => herds.on, (on) => (herds.on = on)],
      ["Houses, floating rocks", () => works.on, (on) => ((works.on = on), (works.group.visible = on))],
    ] : [
      ["Animals and people", () => herds.on, (on) => (herds.on = on)],
      ["Houses, floating rocks", () => works.on, (on) => ((works.on = on), (works.group.visible = on))],
      ["Light by country", () => clime.on, (on) => ((clime.on = on), light2())],
      ["Snow, dust, rain", () => motes.on, (on) => (motes.on = on)],
      ["Sand on the wind", () => drift.on, (on) => (drift.on = on)],
      ["Sea of cloud", () => sea.on, (on) => ((sea.on = on), clouds(0, true))],
      ["Ground by country", () => OWN.floors.value > 0, (on) => ((OWN.floors.value = on ? 1 : 0), grass.again())],
    ];
  row.hidden = false;
  for (const [name, is, set] of SWITCHES) {
    const b = document.createElement("button");
    b.textContent = name;
    b.setAttribute("aria-pressed", String(is()));
    b.onclick = () => (set(!is()), b.setAttribute("aria-pressed", String(is())));
    row.append(b);
  }
  // "Show me": every kind of thing, one press away (show.ts). Asked again, the next one along the day
  const pick = document.createElement("select"),
    more = document.createElement("button"),
    herd = (label: string, kind: string, bank = false): Sight => ({ label, herd: kind, bank }),
    built = (label: string, kind: string, turns?: boolean): Sight => ({ label, kind, turns }),
    SIGHTS: [string, Sight[]][] = [
      ["Large animals", [herd("Elephants", "elephant"), herd("Giraffes", "giraffe"), herd("Bison", "bison"), herd("Wildebeest and zebras", "wildebeest"), herd("Wild horses", "horse-bay"), herd("Camels", "camel"), herd("Red deer", "stag"), herd("Caribou", "caribou"), herd("Pronghorn", "pronghorn"), herd("Gazelles", "gazelle"), herd("Ibex", "ibex"), herd("Bear", "bear"), herd("Wolves", "wolf")]],
      ["Small animals", [herd("Fox", "red-fox"), herd("Hares", "brown-hare"), herd("Boar and piglets", "wild-boar"), herd("Herons", "heron", true), herd("Flamingos", "flamingo", true)]],
      ["Built", [built("Village of stone houses", "hamlet:cottage"), built("Windmill", "hamlet:cottage", true), built("Water mill", "boats", true), built("Boats and jetty", "boats"), { label: "Bridge", stream: true }, built("Log cabins", "hamlet:log"), built("Mountain hamlet", "hamlet:timber"), built("Town street", "hamlet:town"), built("Mud houses", "hamlet:mud"), built("Felt tents", "hamlet:ger"), built("Hide tents", "hamlet:hide"), built("Houses on stilts", "hamlet:stilt")]],
      ["Kept animals", [{ label: "Sheep", kind: "hamlet", flock: "sheep" }, { label: "Cows", kind: "hamlet", flock: "cow" }, { label: "Goats", kind: "hamlet", flock: "goat" }, { label: "Hens at a door", kind: "hamlet", flock: "hen" }, { label: "Donkey", kind: "hamlet", flock: "donkey" }]],
      ["By the way", [built("Ruin", "wayside:ruin"), built("Standing stones", "wayside:standing"), built("Shrine", "wayside:shrine"), built("Cairn", "wayside:cairn")]],
      ["In the dunes", [built("Great bones", "great:bones"), built("Drowned city", "great:drownedcity"), built("Desert camp", "great:desertcamp"), herd("Caravan", "camel-rider"), herd("Oryx", "oryx"), built("Wind-carved rock", "great:windrock")]],
      ["On the ice", [built("Ship in the ice", "great:iceship"), built("Snow houses", "great:snowhouse"), built("Dog sled", "great:dogsled"), herd("Seals", "seal"), herd("White bear", "bear-white"), herd("Musk oxen", "muskox"), herd("Dog team", "dogteam"), herd("Someone with a sled", "folk-hauler")]],
      ["Wonders", [built("Floating rocks", "skystone"), { label: "Sea of cloud", over: true, sky: "dawn" }, { label: "Thunderstorm", sky: "storm" }]],
    ],
    flat = SIGHTS.flatMap(([, l]) => l),
    last = new Map<Sight, number>(),
    WADERS: Record<string, Group> = { heron: [["heron", 1, 3]], flamingo: [["flamingo", 9, 26]] },
    wants = (w: Sight): Wanted => ({
      kind: w.kind, turns: w.turns, flock: w.flock, stream: w.stream, bank: w.bank, over: w.over,
      biomes: w.biome !== undefined ? [w.biome] : w.herd === "flamingo" ? BIOMES.flatMap((b, i) => (HOT.has(b.zone) ? [i] : [])) : w.herd && !w.bank ? herdsOf(w.herd).biomes : undefined,
    }),
    go1 = async (w: Sight) => {
      const my = ++wishes;
      const group = w.herd ? (WADERS[w.herd] ?? herdsOf(w.herd).group) : undefined;
      if (group) await Promise.all(group.map(([k]) => herds.ask(k)));
      // (a herd may find no room after all, among trees that only the page knows of: then the next place)
      for (let tries = 0; tries < 5; tries++) {
        say(`Looking for: ${w.label.toLowerCase()}…`);
        const { shown: o } = (await ask({ type: "show", road: await roads, total: Math.min(dayEnd(), dayLong), wanted: wants(w), after: last.get(w) ?? -1 })) as { shown?: Shown };
        if (my !== wishes) return;
        if (!o) break;
        last.set(w, o.s);
        herds.wanted = group;
        herds.wade = !!w.bank;
        if (!(await go(o.spot)) || my !== wishes) return;
        // (the storm only for the storm, dawn for the clouds, and afterwards the weather as it was)
        if (w.sky && weather !== w.sky) (before ??= weather), (weather = w.sky), shown(), dress();
        else if (!w.sky && before) (weather = before), (before = undefined), shown(), dress();
        // nothing in the way: a lane from us to it, clear of what grows
        const mid = o.built?.way[o.built.way.length >> 1],
          reach = w.over ? 70 : mid ? 0.9 * Math.hypot(mid[0] - o.spot.x, mid[1] - o.spot.z) + 14 : w.bank ? 34 : group ? 44 : 0,
          lane = Array.from({ length: Math.floor(reach / 5) }, (_, k): [number, number, number] => [o.spot.x + Math.sin(o.spot.az) * (k + 1) * 5, o.spot.z + Math.cos(o.spot.az) * (k + 1) * 5, 3 + (w.over ? 0.4 : 0.22) * (k + 1) * 5]);
        if (w.kind !== "skystone") wood.clearing(lane), low.clearing(lane);
        if (w.kind === "skystone") aside.pitch = eye.pitch = 0.12;
        if (o.built) await works.add(o.built.way, o.built.s, o.built.seed, time, false, origin, o.built.kind);
        if (my !== wishes) return;
        if (w.stream) {
          // the walk builds its own bridge, where it comes to the water: we wait for that, and look at it
          for (let k = 0; k < 80 && !works.all.some((q) => q.site.over); k++) {
            for (let n = 0; n < 4; n++) works.step(walker(), origin);
            await new Promise((f) => setTimeout(f, 40));
            if (my !== wishes) return;
          }
          const b = works.all.find((q) => q.site.over)?.site;
          if (!b || Math.hypot(b.x - o.spot.x, b.z - o.spot.z) > 110) continue;
          eye.yaw = gaze.yaw = Math.atan2(b.x - o.spot.x, b.z - o.spot.z);
          return;
        }
        if (!group) return;
        herds.step(walker(), 0);
        if (herds.all.some((h) => h.kind === group[0][0])) return;
      }
      say("");
      $("place").textContent = `${w.label}: nowhere on today's way`;
    };
  pick.id = "show";
  pick.setAttribute("aria-label", "Show me one of the things in today's world");
  pick.append(new Option("Show me…", ""));
  const add = (name: string, l: [string, number][]) => {
    const g = document.createElement("optgroup");
    g.label = name;
    for (const [t, i] of l) g.append(new Option(t, String(i)));
    pick.append(g);
  };
  for (const [name, l] of SIGHTS) add(name, l.map((w) => [w.label, flat.indexOf(w)]));
  more.textContent = "Another";
  more.disabled = true;
  const show1 = () => {
    if (pick.value === "") return;
    more.disabled = false;
    void go1(flat[Number(pick.value)]).catch(fail);
  };
  pick.onchange = show1;
  more.onclick = show1;
  row.before(Object.assign(document.createElement("div"), { className: "group" }));
  row.previousElementSibling!.append(pick, more);
  // (today's countries, as soon as the day is known)
  listed = async () => {
    const { countries: l, met } = (await ask({ type: "countries", coarse: coarse.pts, coarseAt: coarse.at, total: Math.min(dayEnd(), dayLong), wants: flat.map(wants) })) as { countries: [number, number][]; met: boolean[] };
    // (what lives in none of them is not to be had today)
    met.forEach((m, i) => {
      const q = m ? undefined : pick.querySelector<HTMLOptionElement>(`option[value="${i}"]`);
      if (q) (q.disabled = true), (q.textContent += " (not today)");
    });
    const from = flat.length;
    flat.push(...l.map(([b]): Sight => ({ label: BIOMES[b].name, biome: b })));
    add("Countries of today", l.map(([b], i) => [BIOMES[b].name, from + i]));
  };
  sight = go1;
  shows = flat;
}
function shown() {
  for (const b of Array.from(document.querySelectorAll<HTMLElement>("[data-weather]"))) b.setAttribute("aria-pressed", String(b.dataset.weather === weather));
  for (const b of Array.from(document.querySelectorAll<HTMLElement>("[data-pace]"))) b.setAttribute("aria-pressed", String(Number(b.dataset.pace) === pace));
  $("walk").textContent = walkOn && !frozen ? "Pause" : "Walk";
  $("freeze").textContent = frozen ? "Resume" : "Stop all";
  $("freeze").setAttribute("aria-pressed", String(frozen));
}
shown();
addEventListener("resize", () => {
  resized = true;
  passing = performance.now() + 4000;
  // (what stands still is drawn once at its new size)
  if (frozen) requestAnimationFrame(() => frozen && resized && ((resized = false), resize(), draw(0)));
});

// ---- The loop ----------------------------------------------------------------------------------------------------
/** Draw the picture at another size from the next frame on. (Just after one has been drawn: later there is nothing left of it to melt.) */
function another(k: number) {
  melt();
  scale = k;
  resized = true;
}
/** How long the card takes for a frame, by its own clock (where the browser lets us read it), asked now and then: for Test speed. (For a morning the trees' distance followed it while one walked, from 1 to 2.6 in the
 * first 45 s, so that trees far and near turned into other versions while one stood still. Taken out on 2026-12-24 as a suspect, when the owner saw "the pop in of assets/shadows" at the maple lakes "much worse
 * now"; standing still, its first steps showed next to nothing changing at once, so it is not proven. That distance is set once, before the first picture, and stays.) */
const governor = {
  ext: (renderer.getContext() as WebGL2RenderingContext).getExtension("EXT_disjoint_timer_query_webgl2") as { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null,
  asked: undefined as WebGLQuery | undefined,
  /** What a frame takes (ms), evened out; 0: not known yet. */
  cost: 0,
  at: 0,
  begin(t: number) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!this.ext || this.asked || t < this.at) return false;
    this.asked = gl.createQuery()!;
    gl.beginQuery(this.ext.TIME_ELAPSED_EXT, this.asked);
    return true;
  },
  end(t: number) {
    (renderer.getContext() as WebGL2RenderingContext).endQuery(this.ext!.TIME_ELAPSED_EXT);
    this.at = t + 400;
  },
  look() {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!this.asked || !gl.getQueryParameter(this.asked, gl.QUERY_RESULT_AVAILABLE)) return;
    const ms = gl.getQueryParameter(this.asked, gl.QUERY_RESULT) / 1e6;
    if (!gl.getParameter(this.ext!.GPU_DISJOINT_EXT) && ms > 0.2) this.cost += (ms - this.cost) * (this.cost ? 0.12 : 1);
    gl.deleteQuery(this.asked);
    this.asked = undefined;
  },
};
let was = 0,
  mean = EVERY,
  /** How long a frame's own work takes here (ms). */
  work = 10,
  /** Till when what is slow has a passing reason; and since when more has been laid than is laid on a quiet walk (ms, the loop's). */
  passing = 0,
  laying1 = 0;
document.addEventListener("visibilitychange", () => (passing = performance.now() + 4000));
/** How long a frame takes, waited for to its end (ms). */
function timed() {
  const end = () => renderer.getContext().readPixels(0, 0, 1, 1, 6408, 5121, new Uint8Array(4));
  end();
  const t = performance.now();
  for (let k = 0; k < 3; k++) draw(0);
  end();
  return (performance.now() - t) / 3;
}
/** The picture goes over into one of another size, and does not jump: as it was lies over it, and fades once some frames of the other are there. */
let veil: { e: HTMLCanvasElement; from: number } | undefined;
function melt() {
  veil?.e.remove();
  const old = document.createElement("canvas");
  (old.width = canvas.width), (old.height = canvas.height);
  old.getContext("2d")!.drawImage(canvas, 0, 0);
  old.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;transition:opacity 1.2s ease-in-out";
  canvas.after(old);
  veil = { e: old, from: ticks + 3 };
}
// The last twelve seconds, always kept, for "Mark a problem" (recorder.ts): what is needed to draw each frame again, and what may have changed the picture.
declare const COMMIT: string;
const WEATHERS = ["day", "dawn", "noon", "storm", "dusk"],
  recorder = new Recorder({
    canvas,
    names: ["x", "y", "z", "yaw", "pitch", "fov", "day", "along", "pace", "walking", "going", "weather", "hour", "time", "w", "h", "scale", "gauge", "further", "cost", "originX", "originZ", "fineX", "fineZ", "middleX", "middleZ", "tris", "calls", "treesNear", "treesMiddle", "treesFar", "lowNear", "lowMiddle", "lowFar", "lacks", "woodX", "woodZ", "woodYaw", "lowX", "lowZ", "lowYaw", "completing", "laying", "opened", "icy", "skyAz", "sunAz", "sunEl", "farShadowA", "farShadowB", "windT"],
    row: () => {
      const at = [wood, low].flatMap((w) => { const q = (w as unknown as { was: { x: number; z: number; yaw: number } }).was; return [q.x + origin.x, q.z + origin.z, q.yaw]; });
      return [eye.x + origin.x, cam.position.y, eye.z + origin.z, eye.yaw, eye.pitch, cam.fov, day(), along, pace, +walkOn, going, WEATHERS.indexOf(weather), moment?.hour ?? 0, time, size.w, size.h, scale, gauge, further, governor.cost, origin.x, origin.z, GRIDS[0].x0, GRIDS[0].z0, GRIDS[1].x0, GRIDS[1].z0,
        renderer.info.render.triangles, renderer.info.render.calls, ...wood.drawn, ...low.drawn, wood.lacks + low.lacks, ...at, +completing, +laying[0] + 2 * +laying[1], opened, icy, skyAz, held.az, held.el, ...(light as unknown as { woodAt: { use: number }[] }).woodAt.map((o) => o.use), AIR.windT.value];
    },
    // (the light of the country goes over slowly into the next one's: what it is just now)
    air: () => Object.fromEntries(Object.entries(clime.now).map(([k, v]) => [k, (v as unknown as THREE.Color).isColor ? `#${(v as unknown as THREE.Color).getHexString()}` : v])),
    things: () => {
      const off = (x: number, z: number) => {
        const a = Math.round((turn(Math.atan2(x - eye.x - origin.x, z - eye.z - origin.z) - eye.yaw) * 180) / Math.PI);
        return `${Math.round(Math.hypot(x - eye.x - origin.x, z - eye.z - origin.z))} m off, ${Math.abs(a)} degrees to the ${a < 0 ? "left" : "right"}`;
      };
      return [
        ...herds.all.map((h): [object, () => string] => [h, () => `${h.herd.animals?.length ?? ""} ${h.kind}, ${off(h.herd.home.x, h.herd.home.z)}${h.soft ? ", dissolving in" : ""}`]),
        ...works.all.map((w): [object, () => string] => [w, () => `a building (${w.site.kind}), ${off(w.site.x, w.site.z)}${w.soft ? ", dissolving in" : ""}`]),
        ...life.flocks.filter((f) => f.mesh.visible).map((f): [object, () => string] => [f, () => "a flock of birds"]),
      ];
    },
    once: () => {
      const gl = renderer.getContext(),
        x = gl.getExtension("WEBGL_debug_renderer_info");
      return {
        seed: SEED, options: location.search, commit: typeof COMMIT === "undefined" ? "" : COMMIT, land: LAND_CODE, place: $("place").textContent, places: places.map((p) => Math.round(p.at)), lite,
        card: String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), browser: navigator.userAgent, dpr: devicePixelRatio, screen: [innerWidth, innerHeight], workers: nW, cameBy,
        openedAgo: Math.round((performance.now() - t0) / 100) / 10, jumps: goings.length, jumpAgo: Math.round((performance.now() - jumpedAt) / 100) / 10, frameEvery: Math.round(mean * 10) / 10, kept: { ...sizer.held },
      };
    },
    say: (t) => void ($("speed").textContent = t),
    still: (on) => {
      const was1 = frozen;
      freeze(on);
      return frozen !== was1;
    },
  });
press("mark", () => recorder.mark());
addEventListener("keydown", (e) => {
  if (!(typeof PUBLIC !== "undefined" && PUBLIC) && e.key.toLowerCase() === "m" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target as HTMLElement).closest?.("input, select, textarea")) recorder.mark();
});
/** On by a frame, as the page itself goes on: the cloaks are reckoned by their worker. (A check that steps the page by hand has them at once.) */
function goOn(dt: number) {
  party.sew = sewing ? (e) => sewer!.postMessage(e) : undefined;
  try { advance(dt); } finally { party.sew = undefined; }
}
function loop(t: number) {
  if (frozen) return;
  requestAnimationFrame(loop);
  // (nothing is painted under the loading note: the land comes sooner)
  if (!dev || testing || Q.has("hold") || document.hidden || !$("loading").hidden) return void (was = t);
  const took = t - was,
    dt = Math.min(0.1, took / 1000);
  if (took < EVERY - 5) return;
  was = t;
  mean += (Math.min(3000, took) - mean) * (took > 200 ? 0.3 : 0.05);
  pulse = mean;
  const t0 = performance.now();
  if (resized) (resized = false), resize();
  goOn(dt);
  governor.look();
  const clocked = governor.begin(t);
  draw(dt);
  if (clocked) governor.end(t);
  recorder.frame(t, dt, notes.slice(notes.length - (noted - noted0)));
  noted0 = noted;
  work += (performance.now() - t0 - work) * 0.05;
  if (frames % (mean > 200 ? 3 : 20) === 0 && t - testedAt > 15000) $("speed").textContent = `${refused.length ? "Some of the scene is not drawn: the graphics chip refused it. " : ""}${mean > 200 ? (1000 / mean).toFixed(1) : Math.round(1000 / mean)} fps, ${size.w} × ${size.h}`;
  if (Q.has("w")) return;
  if (veil && ticks >= veil.from) {
    const { e } = veil;
    veil = undefined;
    e.style.opacity = "0";
    setTimeout(() => e.remove(), 1400);
  }
  if (Q.has("scale")) return;
  if (completing || (fore && !fore.done && !walkOn)) passing = t + 4000;
  // (on a fast walk there is land to be laid nearly always: then that is no passing reason)
  if (!laying[0] && !laying[1]) laying1 = t;
  if (sizer.frame(took, t < passing || (t > laying1 && t - laying1 < 30000)) || (sizer.due && sizer.again(timed()))) {
    another(sizer.scale);
    keep();
    passing = t + 2500;
  }
}
requestAnimationFrame(loop);
start().catch(fail);

/** How fast is it here, and what takes the time? A minute or two: frames as they come while walking, then the frame without each of its parts, then each of its steps by itself. What it finds
 * is shown, and kept with the page (its database), for whoever works on it: the graphics' name, sizes and times, nothing else. */
let testing = false;
async function test() {
  if (testing || !dev || !style) return;
  while (completing) ($("speed").textContent = "Testing… as soon as all the land is laid"), await new Promise((f) => setTimeout(f, 200));
  if (testing) return;
  testing = true;
  if (fore && !fore.whole) fore = undefined;
  purge();
  const out: Record<string, unknown> = {},
    gl = renderer.getContext(),
    px = new Uint8Array(4),
    done = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px),
    frame = () => new Promise<number>((f) => requestAnimationFrame(f)),
    tell = (t: string) => ($("speed").textContent = t),
    was = walkOn,
    // (a phone left alone goes dark, and the test stands still)
    awake = await Promise.race([(navigator as any).wakeLock?.request?.("screen").catch(() => undefined), new Promise<undefined>((f) => setTimeout(f, 800))]) as { release?: () => void } | undefined,
    s1 = (v: number) => Math.round(v * 10) / 10;
  try {
    // walking, as it is: each frame's own work, and the time from one to the next
    walkOn = true;
    const gaps: number[] = [],
      slowest: { gap: number; step: number; draw: number; what: string }[] = [];
    let last = await frame(),
      n0 = notes.length;
    const until = performance.now() + 14000;
    while (performance.now() < until) {
      const t = await frame();
      if (t - last < EVERY - 5) continue;
      const gap = t - last,
        dt = Math.min(0.1, gap / 1000),
        a = performance.now(),
        busy = `${chores.length ? "chores " : ""}${sweeping >= 0 ? "sweep " : ""}${laying[0] || laying[1] ? "laying" : ""}`;
      last = t;
      goOn(dt);
      const b = performance.now();
      draw(dt);
      const c = performance.now();
      gaps.push(gap);
      slowest.push({ gap: s1(gap), step: s1(b - a), draw: s1(c - b), what: busy + notes.slice(n0).map((q) => q.what).join("+") });
      n0 = notes.length;
      if (gaps.length % 10 === 0) tell(`Testing… walking ${Math.round((1 - (until - performance.now()) / 14000) * 50)}%`);
    }
    gaps.sort((p, q) => p - q);
    const at = (k: number) => s1(gaps[Math.floor((gaps.length - 1) * k)]);
    out.walking = { frames: gaps.length, half: at(0.5), most: at(0.95), longest: at(1), slowest: slowest.sort((p, q) => q.gap - p.gap).slice(0, 12), work: { step: s1(slowest.reduce((p, q) => p + q.step, 0) / slowest.length), draw: s1(slowest.reduce((p, q) => p + q.draw, 0) / slowest.length) } };
    walkOn = false;
    // the card's own clock for each step of a frame, where the browser lets us read it
    const clock = gl.getExtension("EXT_disjoint_timer_query_webgl2") as { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null;
    if (clock) {
      const g2 = gl as WebGL2RenderingContext,
        asked: [string, WebGLQuery][] = [],
        timed = <T extends object>(o: T, k: keyof T, name: string) => {
          const f = o[k] as unknown as (...a: unknown[]) => unknown;
          let on = false;
          (o as any)[k] = (...a: unknown[]) => {
            if (on || timing) return f.apply(o, a);
            const q = g2.createQuery()!;
            on = timing = true;
            g2.beginQuery(clock.TIME_ELAPSED_EXT, q);
            let r: unknown;
            try {
              r = f.apply(o, a);
            } finally {
              g2.endQuery(clock.TIME_ELAPSED_EXT);
              on = timing = false;
            }
            asked.push([name, q]);
            return r;
          };
          return () => void ((o as any)[k] = f);
        },
        undo = [timed(light, "follow", "farShadows"), timed(gusts, "draw", "gusts"), timed(dev, "run", "scene"), timed(style!, "draw", "brushes"), ...(light.storm ? [timed(light.storm, "step", "storm")] : [])];
      let timing = false;
      tell("Testing… the graphics chip");
      try {
        for (let k = 0; k < 16; k++) await frame(), draw(1 / 30);
      } finally {
        undo.forEach((u) => u());
      }
      for (let k = 0; k < 40; k++) await frame();
      const sum: Record<string, number[]> = {};
      for (const [n, q] of asked) if (g2.getQueryParameter(q, g2.QUERY_RESULT_AVAILABLE)) (sum[n] ??= []).push(g2.getQueryParameter(q, g2.QUERY_RESULT) / 1e6);
      out.clock = { disjoint: !!gl.getParameter(clock.GPU_DISJOINT_EXT), ...Object.fromEntries(Object.entries(sum).map(([n, v]) => [n, { mean: s1(v.reduce((a, b) => a + b, 0) / v.length), most: s1(Math.max(...v)), n: v.length }])) };
    }
    // the frame without each of its parts
    const time = async (n = 2) => {
        draw(1 / 30);
        done();
        const all: number[] = [];
        for (let k = 0; k < 3; k++) {
          await frame();
          const t = performance.now();
          for (let q = 0; q < n; q++) draw(1 / 30);
          done();
          all.push((performance.now() - t) / n);
        }
        return s1(all.sort((p, q) => p - q)[1]);
      },
      parts: Record<string, number> = {},
      wholes: Record<string, number> = {},
      hide = (o: THREE.Object3D): [() => void, () => void] => [() => void (o.visible = false), () => void (o.visible = true)],
      st = style as unknown as { draw: unknown },
      brushes = st.draw,
      strip = 1024 / STRIPS,
      storm = light.storm,
      sharp1 = renderer.shadowMap.render,
      own = scale,
      samples = dev.main.samples,
      shadow = light.sun.shadow.mapSize.x,
      things = scene.children.filter((o) => o.visible && !(o as THREE.Light).isLight && o !== light.sun.target && o !== light.flash.target),
      // (what stands in the picture stays as it is: a larger one has finer trees and grass, and half of what "twice the points" cost was that)
      sized = (k: number) => ((fineAs = k === 1 ? 0 : fine), (scale = own * k), resize()),
      tries: [string, () => void, () => void][] = [
        ["whole", () => {}, () => {}],
        ["grass", ...hide(grass.group)],
        ["trees", ...hide(wood.group)],
        ["low", ...hide(low.group)],
        ["land", ...hide(land.mesh)],
        // (its shape alone, in one flat colour: a phone saves 15 to 23 ms without the ground, and is it the shape or the fifty noises a point? The shader is made before it is timed)
        ["plainGround", () => { land.plain(true); draw(1 / 30); done(); }, () => land.plain(false)],
        ["sky", ...hide(sky)],
        // (only their drawing: were the sun told to throw none, every program would be another, and made anew in the middle of it: that read 42 ms where the whole took 13)
        ["nearShadows", () => void (renderer.shadowMap.render = () => {}), () => void (renderer.shadowMap.render = sharp1)],
        ["brushes", () => void (st.draw = () => ""), () => void (st.draw = brushes)],
        // (a small picture's first patches by 49 looks, as they were till 2026-12-24, and not by 25: a phone took 12 and 23 ms for that step alone. The shader is made before it is timed)
        ["brushOf49", () => { BRUSH.rings = 3; draw(1 / 30); done(); }, () => void (BRUSH.rings = 0)],
        ["storm", () => void (light.storm = undefined), () => void (light.storm = storm)],
        // (the same with twice the points, and with half: is it the points of the picture, or what stands in it?)
        ["twiceThePoints", () => sized(1.414), () => sized(1)],
        ["halfThePoints", () => sized(0.707), () => sized(1)],
        // (what of it is neither the points nor the things: a chip that works in tiles has to write a picture out and take it up again, all its samples with it)
        ["oneSample", () => dev!.sampled(0), () => dev!.sampled(samples)],
        ["twoSamples", () => dev!.sampled(2), () => dev!.sampled(samples)],
        ["samplesLetGo", () => void (dev!.lets = true), () => void (dev!.lets = false)],
        ["smallerShadows", () => light.fineAs(shadow / 2), () => light.fineAs(shadow)],
        ["nothingInIt", () => things.forEach((o) => (o.visible = false)), () => things.forEach((o) => (o.visible = true))],
        ["wholeAgain", () => {}, () => {}],
      ];
    // A chip goes faster the longer it has much to do: the same frame took 9.8 ms at the beginning of a test and 4.8 at its end. So it is kept busy a while first, and the
    // whole frame is timed before and after each of these: `wholes` is what to hold `parts` against.
    for (const until = performance.now() + 3000; performance.now() < until; done()) await frame(), draw(1 / 30), draw(1 / 30);
    let whole = await time();
    for (const [i, [name, off, on]] of tries.entries()) {
      tell(`Testing… ${50 + Math.round((i / tries.length) * 25)}%`);
      // (whatever goes wrong in a step: what it switched off comes back, or the page would stay without its ground, its brushes or its shadows)
      try {
        off();
        parts[name] = await time();
      } finally {
        on();
      }
      const after = await time();
      wholes[name] = s1((whole + after) / 2);
      whole = after;
    }
    // (eight frames to a wait and not two: is it the frame that takes so long, or the waiting?)
    parts.eightToAWait = await time(8);
    wholes.eightToAWait = whole;
    // a strip of the hills' shadows, and a band of land sent to the card
    done();
    let t = performance.now();
    for (let k = 0; k < 4; k++) light.hillsOf(0, null, k * 9, STRIPS, light.marched);
    done();
    parts.strip = s1((performance.now() - t) / 4);
    out.parts = parts;
    out.wholes = wholes;
    out.strip = strip;
    const x = gl.getExtension("WEBGL_debug_renderer_info"),
      info = renderer.info.render;
    out.device = { graphics: String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), textures: [gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS), gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS), gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS)], refused, cores: navigator.hardwareConcurrency ?? 0, dpr: devicePixelRatio, screen: [innerWidth, innerHeight], lite };
    out.drawn = { size: [size.w, size.h], scale, gauge: s1(gauge), cost: s1(governor.cost), further: Math.round(further * 100) / 100, tris: info.triangles, calls: info.calls, tufts: grass.tufts, trees: wood.drawn, low: low.drawn, patches: land.tell.drawn };
    // (how long it took to get ready, once: the page's own code, and then ours)
    out.loading = { ...loaded, cameBy, began: Math.round(t0) };
    out.place = { seed: SEED, day: Math.round(day()), look: moment.look.name };
    const id = `tests/${Date.now()}`,
      put = async () => {
        try {
          const db = await Promise.race([(window as any).claude?.use?.("db"), new Promise((f) => setTimeout(() => f(null), 8000))]);
          if (db) return await (db as any).doc(id).set({ ...out, at: new Date().toISOString() }), true;
        } catch (e) {
          console.warn("the test was not saved", e);
        }
        return false;
      };
    // (so far, in case it is left before its end)
    await put();
    // and each step of a frame by itself, done many times over
    out.passes = await stepwise(frame, lite ? { times: 2, tries: 1 } : { times: 8, tries: 2 }, (k) => tell(`Testing… step by step, ${75 + Math.round(k * 25)}%`));
    const saved = await put();
    (window as any).painted.tested = out;
    tell(`${saved ? "Saved" : "Not saved"}: ${Math.round(1000 / at(0.5))} fps, longest ${Math.round(at(1))} ms`);
  } finally {
    void awake?.release?.();
    walkOn = was;
    shown();
    testing = false;
    testedAt = performance.now();
  }
}
/** What each step of a frame costs (passes.ts). */
function stepwise(rest: () => Promise<unknown>, how?: { times?: number; tries?: number }, on?: (k: number) => void) {
  const gl = renderer.getContext(),
    px = new Uint8Array(4),
    round = (v: number) => Math.round(v * 100) / 100;
  steadily = true;
  // (the grass is placed anew each time: on a walk that is every few metres)
  return passes(renderer, scene, () => (grass.again(), draw(1 / 30)), () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), { grass: [grass.group], trees: [wood.group], low: [low.group], built: [works.group], land: [land.mesh, land.water], sky: [sky] }, rest, { ...how, on }).then((o) => ({
    whole: round(o.whole), change: Math.round(o.change * 1000) / 1000, steps: o.steps.map((s) => ({ ...s, ms: round(s.ms), give: round(s.give ?? 0) })), sceneWithout: Object.fromEntries(Object.entries(o.sceneWithout).map(([k, v]) => [k, round(v)])),
  })).finally(() => (steadily = false));
}
let testedAt = -1e9;
/** Another test in place of that one (trial.ts), for one question at a time. */
async function tryOut(run: NonNullable<typeof trial>) {
  if (testing || !dev || !style) return;
  const say1 = (t: string) => ($("speed").textContent = t);
  while (completing) say1("Testing… as soon as all the land is laid"), await new Promise((f) => setTimeout(f, 200));
  if (testing) return;
  testing = true;
  if (fore && !fore.whole) fore = undefined;
  purge();
  const id = `tests/${Date.now()}`, was1 = walkOn, awake = await Promise.race([(navigator as any).wakeLock?.request?.("screen").catch(() => undefined), new Promise<undefined>((f) => setTimeout(f, 800))]) as { release?: () => void } | undefined,
    db = await Promise.race([(window as any).claude?.use?.("db"), new Promise((f) => setTimeout(() => f(null), 8000))]).catch(() => null) as any,
    keep1 = async (o: object) => { (window as any).painted.tested = o; try { return !!db && (await db.doc(id).set({ ...o, at: new Date().toISOString() }), true); } catch (e) { return console.warn("the test was not saved", e), false; } };
  try { await run((window as any).painted, say1, keep1); } finally { void awake?.release?.(); testing = false; walkOn = was1; shown(); }
}
press("test", () => void (trial ? tryOut(trial) : test()).catch(fail));

/** For a check of whether a cheaper way draws the same: each can be put back to how it was. */
function tune(o: { once?: boolean; poses?: boolean; byPoint?: boolean; tufts?: boolean; nearFirst?: boolean; over?: number; samples?: number; laid?: number; clear?: number; flat?: number; finer?: number; harder?: number; px?: number; rings?: number }) {
  if (o.rings !== undefined) BRUSH.rings = o.rings;
  if (o.flat !== undefined) wood.flatly(!!o.flat), low.flatly(!!o.flat);
  land.tell.px = o.px ?? land.tell.px;
  if (o.once !== undefined) land.single(o.once);
  if (o.tufts !== undefined) grass.single(o.tufts);
  if (o.nearFirst !== undefined) (grass.nearFirst = o.nearFirst), grass.anew();
  if (o.byPoint !== undefined) posed.byPoint = o.byPoint;
  if (o.poses !== undefined) for (const b of ((poses = o.poses), herds.bands)) b.single(poses);
  CRISP.value.set(o.finer ?? CRISP.value.x, o.harder ?? CRISP.value.y);
  if (o.clear !== undefined) clear = !!o.clear;
  laid = o.laid ?? laid;
  over = o.over ?? over;
  if (o.samples !== undefined) dev?.sampled(o.samples);
  size = { w: 0, h: 0 };
  resize();
  style?.resize(size.w, size.h, true);
}

/** For checks, from outside: step it, look at it, time it. */
(window as any).painted = {
  tune,
  fine: () => fine,
  /** Do all that a frame needs but draw no picture (to time the processor's part, where there is no card). */
  quiet: (on: boolean) => ((dev!.quiet = on), (style!.draw = on ? () => "" : Styler.prototype.draw)),
  ready: () => !!dev && $("loading").hidden,
  marks,
  loaded: () => ({ ...loaded, cameBy, began: Math.round(t0) }),
  places: () => places.map((p) => ({ ...p, name: nameOf(p.biome) })),
  /** From where to where along the day each country lies (m). */
  kites,
  countries: () => stretches((s) => regionOf(biomeAt(...pointAt(coarse.pts, coarse.at, s))), dayTo()).map((q) => ({ ...q, name: REGIONS[q.region]?.name })),
  go,
  /** For the book, and for checks and films: stand on the road at a metre of the day, as the day's bar takes one there (`seek`), and look where there is most to see; by a climb, along the road. (It stood one on the best
   * place beside the road, and one walked a lane of one's own from there, on which nobody comes who uses the page: through a house, at 3.907 km of 20261224, and round the gorge and not over it.) */
  stand: async (at: number) => {
    const R = await roads,
      on = metreOf(R, at),
      { spot } = (await ask({ type: "spot", coarse: R.way, coarseAt: R.at, at: on, built: (await plotted).filter((q) => Math.abs(q.s - on) < 200).map((q) => [q.x, q.z, q.r]) })) as { spot: Spot };
    Object.assign(spot, { at, on });
    if (R.climbs?.some((c) => on > c.from - 400 && on < c.to + 100)) {
      const [bx, bz] = pointAt(R.way, R.at, on + 40);
      spot.az = Math.atan2(bx - spot.x, bz - spot.z);
    }
    await go(spot);
    return { at, biome: BIOMES[spot.biome].name, zone: BIOMES[spot.biome].zone };
  },
  /** For a check: as if chosen from the list of things to see. */
  sights: () => shows.filter((_, i) => !document.querySelector<HTMLOptionElement>(`#show option[value="${i}"]`)?.disabled).map((w) => w.label),
  show: (label: string) => sight?.(shows.find((w) => w.label === label)!).then(() => $("place").textContent),
  /** For a check: where the square of the sharp shadows lies before us, of half its width. */
  ahead: (a: number) => ((light.ahead = a), sharpen(light.near, a), wood.anew(), low.anew()),
  /** How far the day's walk goes (m). */
  long: () => Math.min(dayEnd(), dayLong),
  eye,
  draw,
  set: (o: { weather?: string; smear?: number; time?: number }) => {
    if (o.weather) (weather = o.weather), dress();
    if (o.smear !== undefined) (smear = o.smear), (style = new Styler("paint", style?.w ?? size.w, style?.h ?? size.h, 0.75, smear)), (style.clear = clear);
    if (o.time !== undefined) (time = o.time), (AIR.windT.value = o.time);
  },
  size: (w: number, h: number) => {
    Q.set("w", String(w)), Q.set("h", String(h));
    resize();
  },
  stats: () => ({ size, tufts: grass.tufts, trees: wood.drawn, low: low.drawn, patches: land.tell, tris: renderer.info.render.triangles, calls: renderer.info.render.calls, FINE }),
  time: () => time,
  road: () => road1,
  /** How far along the road one is so many metres along the way. */
  mark: (s = along) => markOf(stones, s),
  /** Which metre of the day (`seek`) a metre of its road is. */
  dayAt: async (m: number) => dayOf(await roads, m),
  renderer,
  wood: () => wood,
  low: () => low,
  life,
  herds,
  works,
  clime,
  sea,
  walker,
  about,
  /** (`byDay[2] = 0`: a side turned from the sun as dark as it was, to compare; what stands still is drawn anew only after a jump.) */
  parts: { light, backlit: BACKLIT.backlit, byDay: BY_DAY, land, drift, grass, grids, sky, cam, herds, posed, shower, dev: () => dev },
  /** To try: how blades are shaded (plants.ts). */
  blade: BLADE.value,
  blade2: LEAN.value,
  /** For a check: sharp shadows so many metres to each side (`walk.mjs shadows` holds what lies beyond them against these). */
  /** How far off trees change their versions, and what that goes by: a frame's time at opening, and by the card's own clock since. */
  room: () => ({ further, gauge, cost: governor.cost, clock: !!governor.ext }),
  governor,
  sharp: (near = lite ? 50 : 80) => (light.reach(near), sharpen(near), wood.anew(), low.anew()),
  calm: (on: boolean) => void (calm = on ? time : undefined),
  /** For a check: go on, but show what is seen from here (`walk.mjs onward`). */
  watch: (on: boolean) => {
    watcher = on ? { p: cam.position.clone(), q: cam.quaternion.clone() } : undefined;
    SPARE.back = on ? 45 : 0;
    PARTS.value = on ? 0 : 1;
    light.ahead = on ? 0.26 : 0.72;
    sharpen(light.near, light.ahead);
    grass.eye.value = watcher?.p ?? EYE.value;
    for (const w of [wood, low]) (w.allCast = on), w.anew();
    grass.again();
  },
  /** For a check: does everything stand still, how many frames were drawn, how many workers are at work. */
  still: () => ({ frozen, ticks, busy: busy.size, walking: walkOn }),
  /** For a check: as if all were so many times as far off, to the ground's shader. */
  lens: (k: number) => void (OWN.lens.value = k),
  style: () => style,
  horizon,
  /** For a check: draw this moment with nothing left out for being behind a hill (the lists as they were made, but for that). */
  whole: () => {
    horizon.on = false;
    wood.all(half());
    low.all(half());
    grids.changes++;
    draw(0);
    horizon.on = true;
    grids.changes++;
  },
  test,
  passes: (how?: { times?: number; tries?: number }) => stepwise(() => new Promise((f) => setTimeout(f, 0)), how),
  /** Walking, for checks: a step without drawing; set off or stop; force a laying or a move of the origin; what is still being made. */
  step: advance,
  walk: (on: boolean, at = pace) => ((walkOn = on), (pace = at), shown()),
  lay: (gi: 0 | 1, x = eye.x + origin.x, z = eye.z + origin.z) => lay(gi, x, z),
  laidAt: () => [0, 1].map((gi) => [GRIDS[gi].x0, GRIDS[gi].z0, GRIDS[gi].cell * GRIDS[gi].n]),
  /** Turn the head from the way by so much, as a drag does. */
  look: (by: number) => void ((aside.yaw += by), (aside.t = 0)),
  /** A recording drawn again: in the light it had, under its own sky. */
  lit: (o: { weather: string; time: number; skyAz: number; sunAz: number; sunEl: number; air?: Record<string, string | number | number[]> }) => {
    weather = o.weather;
    (time = o.time), (AIR.windT.value = o.time);
    for (const [k, v] of Object.entries(o.air ?? {})) {
      const n = clime.now as unknown as Record<string, unknown>;
      if (typeof v === "string") (n[k] as THREE.Color).set(v);
      else n[k] = Array.isArray(v) ? v.slice() : v;
    }
    shown();
    dress(o.skyAz, { az: o.sunAz, el: o.sunEl });
  },
  /** A recording drawn again: be where that frame was, looking where it looked, at that metre of the day (`walk.mjs replay`). */
  be: (o?: { x: number; y: number; z: number; yaw: number; pitch: number; day: number; going: number; further: number }) => {
    (put1 = o?.y), (said = o?.day);
    if (!o) return;
    Object.assign(eye, { x: o.x - origin.x, z: o.z - origin.z, yaw: o.yaw, pitch: o.pitch });
    Object.assign(gaze, { yaw: o.yaw, pitch: o.pitch, v: 0, w: 0 });
    Object.assign(aside, { yaw: 0, pitch: 0, t: 9 });
    going = o.going ?? going;
    if (Math.abs(further - o.further) > 1e-4) roomy(o.further);
  },
  reorigin,
  completing: () => completing,
  lies: () => lies.join(", "),
  here: () => here,
  /** Go to a metre of the day, as the bar does; where that is; and whether we are still on the way. */
  seek,
  day,
  aim: () => aim,
  /** For a check: another size, as when the machine is found to be too slow; and what it has settled on. */
  another: (k: number) => (draw(0), another(k)),
  sizer,
  /** The three, for whoever looks for them: how far along the way they are and we are, whether they are away or at rest, how far off they stand (m) and how many of their bands there are. */
  three: () => { const [x, z] = onWay(party.mid()); return { s: party.s, along, away: apart.away, resting, way: way.length, off: Math.hypot(x - origin.x - eye.x, z - origin.z - eye.z), drawn: herds.all.filter((h) => h.site === -9).map((h) => { const a = h.herd.animals[0].at(time); return [Math.round(a.x - origin.x - eye.x), Math.round(a.z - origin.z - eye.z), h.until === undefined ? 0 : 1]; }), time }; },
  /** Whether the next place lies there already. */
  fore: () => !!fore?.whole,
  /** And in full. */
  foreDone: () => !!fore?.done,
  /** Which bands of the fine and the middle land are still sketched. */
  sketchy: () => sketchy?.bands.map((l) => l.map(Number).join("")),
  waits: () => ({ queue: queue.length, busy: busy.size, chores: chores.length, arrived: arrived.length, striping, sweeping, laying: [...laying] }),
  goings: () => goings,
  busy: () => laying[0] || laying[1] || finding || chores.length > 0 || edges.busy(),
  notes,
  jobs,
  recorder,
  where: () => {
    const x = eye.x + origin.x, z = eye.z + origin.z, p = onWay(along);
    return { x, z, along, day: day(), end: wayEnd(), going, room: room(), up: cam.position.y - under()(x, z), off: Math.hypot(p[0] - x, p[1] - z), yaw: eye.yaw, pitch: eye.pitch };
  },
  cam,
  pose,
  lean,
  eyes,
  party,
  vistas,
  /** How high the land lies at a place of the world, and the way. */
  height: (x: number, z: number) => grids.height(x, z),
  way: (s: number) => { const [x, z] = onWay(s); return { x, z, y: under(s)(x, z) }; },
  /** Where a place of a country lies in the world: metres into it, metres to the side of the way (newlands.ts), and how high the land is there. */
  /** The day's canyon, as it was laid out (lands/canyon.ts). */
  get canyon() { return CAN; },
  place: (land: string, s: number, d: number) => { const o = placed(land, s, d); return o && { x: o.x, z: o.z, y: grids.height(o.x, o.z) }; },
  /** How far along the way the middle of the party is, waits on the stones and all; and one of them at this moment. */
  mid: () => party.mid(),
  mate: (i: number) => party.one(i, time),
  /** As `step`, but as the page itself goes on: the cloaks are reckoned by their worker, ahead. And how far the reckoning of each is ahead of the picture (s; below nothing: it has not come). */
  onward: (dt: number) => goOn(dt),
  cloaks: () => party.all.map((o) => (o.cloth ? o.cloth.known - time : NaN)),
  /** Where the middle of the party is now. */
  partyAt: (): [number, number] => onWay(party.mid()),
  escort,
  shot,
  rise,
  /** At once what else takes its time: the hills' shadows for where the sun is now, what gives way to something built, and that. */
  settle: () => ((lain.x = NaN), light.hills(), light.turn(1), wood.leave(1), low.leave(1), works.settle(), grass.settle(), edges.settle()),
  /** For a film of a whole day from one place: the sun goes round behind us from one side to the other (degrees from the way we look). */
  round: (from: number, to: number) => {
    const d = DAY();
    suns = Array.from({ length: 41 }, (_, i) => ({ at: (d * i) / 40, az: skyAz / deg + from + ((to - from) * i) / 40, el: light1.at(i / 40).look.sun.el }));
    return d;
  },
  /** Let it be as light as `at` metres along the day (undefined: as we are). */
  say: (at?: number) => ((said = at), shine(), dev?.set(moment.look, floor)),
  /** The thunderstorm; and how high the land lies under it. */
  squall,
  under: () => under1,
  moment: () => ({ hour: moment.hour, look: moment.look.name, storm: moment.storm, sun: sunAlong(day()) }),
  /** What is in front of us, as the survey has it. */
  view: () => view(eye.x + origin.x, eye.z + origin.z, eye.yaw),
  origin: () => origin,
  info: () => {
    const gl = renderer.getContext(),
      x = gl.getExtension("WEBGL_debug_renderer_info");
    return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  },
};
