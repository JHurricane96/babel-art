// Strata Vista: the page. Makes today's world and its land in workers, packs the sprites,
// walks the party along the route at a place, directs the camera, and draws.
import { ART_H, ART_W, F, FLAG_INFO, FLAG_NEAR_ONLY, FLAG_WEATHER, FOV, HORIZON, MAT_PER_PLANT, NEAR, MAT_PLACE, MAT_ROW, MAT_TURNS, MAT_WHOLE, PAL_RAMPS, Renderer, type Camera, type PartsFrame, type Sprites, type SpriteData } from "./render";
import { BIOMES as BIOME_DEFS, ZONE } from "../../../engine/strata/biomes";
import { BIOMES as BIOME_MAP, ROCKS } from "../../../engine/strata/world2d";
import { G, GK, type LandData, biomeAt, ground, groundKind, kindOf, land, rockAt, setLand, treesOf, worldSize } from "./land";
import { treeAtCell } from "./grids";
import { DEER_H } from "./fauna/deer";
import { type FaunaLand, Herds, animalAt } from "./fauna/herds";
import { type Journey, append, planJourney, refine } from "./journey";
import { BUSHES_OF, BUSH_KINDS, FINE, type GridSpec, GRIDS, KIND, KIND_COUNT, LITHOLOGY_OF_ROCK, ROUTE, TREE_KINDS, along, cumulative, hash2, mulberry, smooth, vnoise } from "./common";
import { M } from "../../../engine/strata/world";
import { hex, rampOf, shiftColor } from "./color";
import { HMAX, type Plan, type SlotPack } from "./pack";
import { BUSH_SPECIES, LEAF_HEX, TREE_NAMES, familyOf, rockRoleOf, slotDefs, slotIndex } from "./sprites";
import { FORMAT, forget, list, load, save } from "./cache";
import { previewAll } from "./art";
import * as artPalette from "./art/palette";
const { spriteRamp } = artPalette;

/** ?art: every one of the artist's recipes (art/), live or not, in place of the old drawings. */
const ART_PREVIEW = new URLSearchParams(location.search).has("art");
if (ART_PREVIEW) previewAll(true);

declare const WORKER_SOURCE: string;
/** Hashes of the code that makes the day's land and that which draws and packs the sprites
 * (build.mjs): what a saved land or saved sprites must have been made by. */
declare const LAND_CODE: string;
declare const SPRITE_CODE: string;
const $ = (id: string) => document.getElementById(id)!;

// ---- State ------------------------------------------------------------------------------------
const opt = { snap: true, bands: true, marker: true, ghost: true, wall: true, path: false };
let stepOnce = false;
type Shot = "follow" | "turn" | "trail";
let mode: "auto" | Shot = "auto",
  speed = 6,
  paused = matchMedia("(prefers-reduced-motion: reduce)").matches,
  simTime = 0,
  s = 0,
  walked = 0;
const cam: Camera = { x: 0, y: 0, z: 0, yaw: 0 };
let snap = true,
  autoPick: Shot = "follow",
  lastEval = -1e9,
  trailFrom = 0,
  followYaw = 0,
  followFx = 0.27,
  current: Shot = "follow";
const LEAD_FX = 0.27,
  WALK = 1.35,
  /** The Trail shot: this far behind the party along the route, this far above it. */
  TRAIL_BACK = 34,
  TRAIL_UP = 6,
  TRAIL_SIDE = 4;

// CPU copies of the grids (heights for all three; kinds for the fine one), swapped with the grids.
const HGT: Float32Array[] = GRIDS.map((g) => new Float32Array(g.n * g.n));
let FINE_K: Uint8Array = new Uint8Array(FINE.n * FINE.n),
  FINE_B: Uint8Array = new Uint8Array(FINE.n * FINE.n),
  FINE_R: Uint8Array = new Uint8Array(FINE.n * FINE.n);
function heightIn(gi: number, x: number, z: number) {
  const g = GRIDS[gi],
    n = g.n,
    fx = Math.min(n - 1.001, Math.max(0, (x - g.x0) / g.cell)),
    fz = Math.min(n - 1.001, Math.max(0, (z - g.z0) / g.cell)),
    ix = fx | 0,
    iz = fz | 0,
    tx = fx - ix,
    tz = fz - iz,
    i = iz * n + ix,
    a = HGT[gi];
  return a[i] + (a[i + 1] - a[i]) * tx + (a[i + n] - a[i]) * tz + (a[i] - a[i + 1] - a[i + n] + a[i + n + 1]) * tx * tz;
}
const inside = (gi: number, x: number, z: number) => {
  const g = GRIDS[gi];
  return x >= g.x0 + g.cell && z >= g.z0 + g.cell && x < g.x0 + g.cell * (g.n - 2) && z < g.z0 + g.cell * (g.n - 2);
};
const surfaceAt = (x: number, z: number) => (inside(0, x, z) ? heightIn(0, x, z) : inside(1, x, z) ? heightIn(1, x, z) : heightIn(2, x, z));
const kindAt = (x: number, z: number) =>
  FINE_K[Math.min(FINE.n - 1, Math.max(0, Math.round((z - FINE.z0) / FINE.cell))) * FINE.n + Math.min(FINE.n - 1, Math.max(0, Math.round((x - FINE.x0) / FINE.cell)))];
function surfaceMax(x: number, z: number, r: number) {
  let m = -1e9;
  for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]])
    m = Math.max(m, surfaceAt(x + dx, z + dz));
  return m;
}

// ---- The journey -------------------------------------------------------------------------------
// One walk through today's places (journey.ts): the coarse route planned at the start, the walk
// itself refined a few km ahead of the party as it goes (ROUTE grows; what is behind never moves).
let RC = [0, 1],
  TOTAL = 1,
  journey: Journey | null = null,
  /** How far along the coarse route the walk has been refined, and the coarse route's length. */
  cursor = 0,
  coarseTotal = 1;
const routeAt = (v: number) => along(ROUTE, RC, v);
const partyY = (v: number) => {
  const p = routeAt(v);
  return surfaceAt(p.x, p.z);
};
const journeyDone = () => cursor >= coarseTotal;

// ---- The journey's clock -----------------------------------------------------------------------
// Seconds since dawn as the party walks (slower up and down hill, as frame() walks it), from the
// world's heights along the route: a function of where the party is alone, so a seek lands on the
// same moment of the day as walking there. The animals' clock (fauna/herds.ts).
const CLOCK_STEP = 8;
let clockT = new Float64Array(4096),
  clockN = 1;
/** The clock along the walk as far as v (and no further than the walk is refined: past that the
 * route may still change). */
function clockTo(v: number) {
  // (The walk's last 100 m or so are smoothed again as it grows (journey.ts append): not that.)
  const need = Math.min(Math.ceil(v / CLOCK_STEP) + 2, Math.floor((journeyDone() ? TOTAL - 1 : TOTAL - 200) / CLOCK_STEP));
  if (need > clockT.length) {
    const a = new Float64Array(Math.max(need, clockT.length * 2));
    a.set(clockT.subarray(0, clockN));
    clockT = a;
  }
  for (; clockN < need; clockN++) {
    const a = routeAt((clockN - 1) * CLOCK_STEP),
      b = routeAt(clockN * CLOCK_STEP),
      grade = (ground(b.x, b.z) - ground(a.x, a.z)) / CLOCK_STEP;
    clockT[clockN] = clockT[clockN - 1] + (CLOCK_STEP * (1 + 5 * Math.max(0, grade) + 1.5 * Math.max(0, -grade))) / WALK;
  }
}
/** The journey's time (s since dawn) when the party is v metres along. */
function journeyClock(v: number) {
  clockTo(v);
  const k = Math.max(0, v / CLOCK_STEP),
    i = Math.min(clockN - 1, Math.floor(k));
  return i + 1 < clockN ? clockT[i] + (clockT[i + 1] - clockT[i]) * (k - i) : clockT[clockN - 1] + ((k - (clockN - 1)) * CLOCK_STEP) / WALK;
}
/** How far along the walk the party was at journey time t (no later than now). */
function walkAtClock(t: number) {
  let lo = 0,
    hi = clockN - 1;
  if (t >= clockT[hi]) return hi * CLOCK_STEP + ((t - clockT[hi]) * WALK);
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1;
    if (clockT[m] <= t) lo = m;
    else hi = m - 1;
  }
  return (lo + (t - clockT[lo]) / Math.max(1e-6, clockT[lo + 1] - clockT[lo])) * CLOCK_STEP;
}

// ---- Animals (fauna/) ------------------------------------------------------------------------
/** How much deer like each zone's land (0: none live there). */
const DEER_ZONES: Partial<Record<number, number>> = {
  [ZONE.OCEANIC]: 1,
  [ZONE.CONTINENTAL]: 1,
  [ZONE.BOREAL]: 0.8,
  [ZONE.MEDITERRANEAN]: 0.7,
  [ZONE.MONSOON]: 0.6,
  [ZONE.STEPPE]: 0.35,
  [ZONE.ALPINE]: 0.3,
  [ZONE.TUNDRA]: 0.3,
  [ZONE.RAINFOREST]: 0.25,
  [ZONE.SAVANNA]: 0.2,
};
/** The land as the herds see it: the world's own heights and water, not the grids (which are only
 * built round the party), so a herd is the same wherever the party is. */
const faunaLand: FaunaLand = {
  height: (x, z) => ground(x, z),
  water(x, z) {
    const h = ground(x, z);
    return G.level > h || G.river < G.rw + 1;
  },
  liking(x, z) {
    const h = ground(x, z);
    if (G.level > h || G.river < G.rw + 3) return 0;
    const b = biomeAt(x, z),
      zone = DEER_ZONES[BIOME_DEFS[b].zone] ?? 0;
    if (!zone) return 0;
    const slope = Math.hypot(ground(x + 3, z) - ground(x - 3, z), ground(x, z + 3) - ground(x, z - 3)) / 6;
    if (slope > 0.55) return 0;
    // Open grass best, by the woods' edge better still; only the sparsest woods (a herd grazes no
    // spot liked under 0.25, so not in woods: among trunks it is hidden, and stands in them);
    // little on scree or sand.
    const k = kindOf(x, z, h, slope, b),
      open = k === KIND.GRASS || k === KIND.ALPINE ? 0.65 + 0.35 * GK.edge : k === KIND.FOREST || k === KIND.CONIFER ? 0.3 * (1 - GK.forest) : k === KIND.SAND || k === KIND.SCREE ? 0.15 : 0;
    return zone * open * (slope > 0.35 ? 0.5 : 1);
  },
};
let herds: Herds | null = null;
/** Animals are drawn out to here (m): a deer is a pixel or so by then. */
const ANIMAL_FAR = 1400;
/** Each animal's facing as last drawn (turning a facing only past a margin, so one walking near
 * the line between two does not flicker). */
const animalFace = new Map<string, { fc: number; mirror: number }>();
const deerSlots = new Map<string, number>();
const deerSlot = (kind: string, pose: string, frame: number, fc: number) => {
  const key = `deer ${kind} ${pose} ${frame} ${fc}`;
  let v = deerSlots.get(key);
  if (v === undefined) deerSlots.set(key, (v = SLOTS.get(key)!));
  return v;
};
/** Where the party was at journey time u (u no later than now), for the herds. */
const partyAtClock = (u: number) => {
  const p = routeAt(walkAtClock(u));
  return { x: p.x, z: p.z };
};
/** The animals as last handed to the GPU, for checks: which, what each is doing, and where. */
let lastAnimals: { id: string; i: number; kind: string; mode: string; pose: string; frame: number; fc: number; mirror: number; x: number; y: number; z: number; heading: number }[] = [],
  lastAnimalData = new Float32Array(0);
/** The animals within ANIMAL_FAR of the camera, as sprites: (x, y, z, height, slot, mirrored). */
function animals(c: { x: number; z: number }) {
  lastAnimals = [];
  if (!herds || !journey) return (lastAnimalData = new Float32Array(0));
  const t = journeyClock(s),
    out: number[] = [];
  if (animalFace.size > 4000) animalFace.clear();
  for (const h of herds.near(c.x, c.z, ANIMAL_FAR)) {
    const st = herds.at(h, t, partyAtClock),
      // The trees round the herd: a deer is moved off any trunk it would stand in (the herds do not
      // know where trees stand; the fine grid's trees, round the party, are all that is drawn near).
      trunks = trunksNear(st.x, st.z, 40);
    h.members.forEach((m, i) => {
      const a = animalAt(m, i, st, t);
      if (trunks.length) clearOfTrunks(a, trunks);
      const dx = a.x - c.x,
        dz = a.z - c.z,
        d = Math.hypot(dx, dz) || 1;
      if (d > ANIMAL_FAR) return;
      // Which way it faces as seen along the line to it: across (right +) and away.
      const hx = Math.sin(a.heading),
        hz = Math.cos(a.heading),
        dep = (hx * dx + hz * dz) / d,
        lat = (hx * dz - hz * dx) / d,
        key = `${h.id}:${i}`,
        was = animalFace.get(key),
        three = Math.abs(dep) > (was && was.fc ? 0.35 : 0.45),
        fc = three ? (dep < 0 ? 1 : 2) : 0,
        mirror = lat < -0.08 ? 1 : lat > 0.08 ? 0 : (was?.mirror ?? 0);
      animalFace.set(key, { fc, mirror });
      const y = surfaceAt(a.x, a.z);
      out.push(a.x, y, a.z, DEER_H, deerSlot(m.kind, a.pose, a.frame, fc), mirror);
      lastAnimals.push({ id: h.id, i, kind: m.kind, mode: st.mode, pose: a.pose, frame: a.frame, fc, mirror, x: a.x, y, z: a.z, heading: a.heading });
    });
  }
  return (lastAnimalData = Float32Array.from(out));
}
/** The trees within r of (x, z), in view or not (the fine grid's, by bucket): x, z and how far a
 * deer keeps from the trunk, each. */
function trunksNear(x: number, z: number, r: number) {
  const out: number[] = [],
    b0 = Math.max(0, Math.floor((x - r - FINE.x0) / TBK)),
    b1 = Math.min(TNB - 1, Math.floor((x + r - FINE.x0) / TBK)),
    c0 = Math.max(0, Math.floor((z - r - FINE.z0) / TBK)),
    c1 = Math.min(TNB - 1, Math.floor((z + r - FINE.z0) / TBK));
  for (let bz = c0; bz <= c1; bz++)
    for (let bx = b0; bx <= b1; bx++) {
      const b = bz * TNB + bx;
      for (let k = treeStart[b] * 6; k < treeStart[b + 1] * 6; k += 6) if (Math.abs(treeAll[k] - x) < r && Math.abs(treeAll[k + 2] - z) < r) out.push(treeAll[k], treeAll[k + 2], 0.7 + 0.03 * treeAll[k + 3]);
    }
  return out;
}
/** Move a deer off a trunk it stands in (out to the trunk's clearance). */
function clearOfTrunks(a: { x: number; z: number }, T: number[]) {
  for (let k = 0; k < T.length; k += 3) {
    const dx = a.x - T[k],
      dz = a.z - T[k + 1],
      d = Math.hypot(dx, dz);
    if (d >= T[k + 2]) continue;
    const u = d > 1e-3 ? T[k + 2] / d : 0;
    a.x = d > 1e-3 ? T[k] + dx * u : T[k] + T[k + 2];
    a.z = d > 1e-3 ? T[k + 1] + dz * u : T[k + 1];
  }
}
/** Where the walk next (dir 1) or last (dir -1) passes within 250 m of a herd's home, from `from`
 * (looking 40 m at a time, to the journey's end or start): for the Deer buttons and checks. */
function herdAlong(from: number, dir: 1 | -1) {
  if (!herds) return null;
  for (let v = Math.max(0, from); dir > 0 ? !journeyDone() || v < TOTAL - 1 : v > 0; v += 40 * dir) {
    if (dir > 0 && v > TOTAL - 1) ensureRoute(v + 2500);
    if (v > TOTAL - 1) break;
    const p = routeAt(v);
    for (const h of herds.near(p.x, p.z, 250)) if (Math.hypot(h.home[0] - p.x, h.home[1] - p.z) < 250) return { v, herd: h.id };
  }
  return null;
}
/** The whole journey's length: what is walked out so far, and the rest in proportion. */
const journeyLength = () => (journeyDone() ? TOTAL : TOTAL + (coarseTotal - cursor) * (TOTAL / Math.max(1, cursor)));
/** Refine the walk until it reaches `until` metres (and the coarse route at least `coarse` metres),
 * or the journey's end. */
function ensureRoute(until: number, coarse = 0) {
  if (!journey) return;
  let grew = false;
  while ((ROUTE.length < 2 || RC[RC.length - 1] < until || cursor < coarse) && !journeyDone()) {
    const end = ROUTE.length ? ROUTE[ROUTE.length - 1] : journey.coarse[0],
      to = Math.min(coarseTotal, cursor + 2500),
      more = refine(journey, end[0], end[1], to);
    cursor = to;
    if (!more) continue;
    append(ROUTE, more);
    RC = cumulative(ROUTE);
    grew = true;
  }
  if (grew) {
    TOTAL = RC[RC.length - 1];
    routeEl.max = String(Math.floor(journeyLength()));
  }
}
/** Where along the walk the journey passes nearest each stop (once the walk reaches past it). */
const stopCache = new Map<number, number>();
function stopS(i: number) {
  const st = journey!.stops[i];
  let v = stopCache.get(i);
  if (v !== undefined) return v;
  ensureRoute(0, st.at + 2600);
  // (Where the walk passes nearest it after the stop before: a walk that comes back near the start
  // passed the last stop's spot once already, at the start.)
  const after = i > 0 ? stopS(i - 1) : 0;
  let best = 0,
    bd = Infinity;
  ROUTE.forEach(([x, z], k) => {
    if (RC[k] < after) return;
    const d = Math.hypot(x - st.x, z - st.z);
    if (d < bd) (bd = d), (best = k);
  });
  // (The place is named by the world's map; the land's own biomes wander from the map's cells by up
  // to half a kilometre. So: the nearest point within 3 km along the walk that is in the place's
  // own ground, 50 m either way too, or the nearest point to it if there is none: see stopName.)
  const inPlace = (u: number) => {
    const p = routeAt(u);
    return BIOME_DEFS[biomeAt(p.x, p.z)].name === st.name;
  };
  let pick = RC[best],
    pd = Infinity;
  for (let k = 0; k < ROUTE.length; k++) {
    const dv = Math.abs(RC[k] - RC[best]);
    if (dv > 3000 || dv >= pd || RC[k] < after) continue;
    if (inPlace(RC[k]) && inPlace(RC[k] - 50) && inPlace(RC[k] + 50)) (pick = RC[k]), (pd = dv);
  }
  v = pick;
  stopCache.set(i, v);
  return v;
}
/** A stop's name: its biome's, or where the walk does not reach that biome near it (a narrow one
 * on the map: a river's meadow), the ground's where the walk passes it. */
function stopName(i: number) {
  const st = journey!.stops[i],
    p = routeAt(stopS(i));
  return BIOME_DEFS[biomeAt(p.x, p.z)].name === st.name ? st.name : BIOME_DEFS[biomeAt(p.x, p.z)].name;
}
/** The stop the party comes to next (the last once it is past them all), and how far it is. */
function nextStop() {
  const stops = journey?.stops ?? [];
  for (let i = 0; i < stops.length; i++) {
    const known = stopCache.get(i),
      ahead = known !== undefined ? known - s : (stops[i].at - cursor) * (TOTAL / Math.max(1, cursor)) + (TOTAL - s);
    if (ahead > 30) return { i, name: known !== undefined ? stopName(i) : stops[i].name, ahead };
  }
  return { i: stops.length - 1, name: stops[stops.length - 1]?.name ?? "", ahead: 0 };
}

// ---- Streaming the land ----------------------------------------------------------------------------
// The fine (2 m) and mid (16 m) grids follow the party: when it is well past the middle of one, its
// next placement, centred on the way ahead, is built by the workers into the renderer's back set
// and swapped in whole when done. The far grid covers the world and is built once.
interface Build {
  spec: GridSpec;
  left: number;
  total: number;
  h: Float32Array;
  k?: Uint8Array;
  b?: Uint8Array;
  r?: Uint8Array;
  trees: Float32Array[];
  blocking: boolean;
}
const building: (Build | null)[] = [null, null, null],
  built = [false, false, false],
  spareH: (Float32Array | null)[] = [null, null, null];
let spareFine: Uint8Array[] | null = null,
  landReady = false,
  /** Fine grids swapped in so far (for checks). */
  fineSwaps = 0;
/** Where a grid lies centred on (x, z), kept inside the world (the far grid: over all of it). */
function placement(gi: number, x: number, z: number): GridSpec {
  const g = GRIDS[gi],
    size = worldSize();
  if (gi === 2) return { x0: 0, z0: 0, cell: size / g.n, n: g.n };
  // (On whole cells of the world, so every placement samples the same points.)
  const span = g.cell * g.n,
    at = (v: number) => Math.floor(Math.min(size - span, Math.max(0, v - span / 2)) / g.cell) * g.cell;
  return { x0: at(x), z0: at(z), cell: g.cell, n: g.n };
}
function buildGrid(gi: number, spec: GridSpec, blocking: boolean) {
  const n = spec.n,
    N = n * n,
    h = spareH[gi]?.length === N ? spareH[gi]! : new Float32Array(N),
    b: Build = { spec, left: 0, total: 0, h, trees: [], blocking };
  spareH[gi] = null;
  // (The bands of a build this one overtakes, still waiting for a worker, are dropped before they
  // run: seek after seek, each seek's land waited behind all the land the seeks before it asked for.)
  for (let q = queue.length - 1; q >= 0; q--) if (queue[q].msg.type === "band" && queue[q].msg.gi === gi) queue.splice(q, 1);
  if (gi === 0) {
    const [k, bb, r] = spareFine ?? [new Uint8Array(N), new Uint8Array(N), new Uint8Array(N)];
    Object.assign(b, { k, b: bb, r });
    spareFine = null;
  }
  building[gi] = b;
  // The walk through this placement: for the line through the woods (and the path, when shown).
  let route: number[][] = [];
  if (gi === 0) {
    const M = 20,
      span = spec.cell * n;
    let i0 = -1,
      i1 = -1;
    ROUTE.forEach(([x, z], i) => {
      if (x > spec.x0 - M && z > spec.z0 - M && x < spec.x0 + span + M && z < spec.z0 + span + M) {
        if (i0 < 0) i0 = i;
        i1 = i;
      }
    });
    if (i0 >= 0) route = ROUTE.slice(Math.max(0, i0 - 1), Math.min(ROUTE.length, i1 + 2)).map((p) => [p[0], p[1]]);
  }
  for (let r = 0; r < n; r += 128) {
    const r0 = r,
      r1 = Math.min(n, r + 128);
    b.left++;
    b.total++;
    run({ type: "band", gi, r0, r1, spec, route }, (d) => {
      // (A build overtaken by another of the same grid is dropped.)
      if (building[gi] !== b) return;
      const band = d.band;
      renderer.uploadBand(gi, r0, r1, band.h, band.nrm, band.kind, band.road);
      b.h.set(band.h, r0 * n);
      if (gi === 0) {
        for (let q = 0; q < band.kind.length / 2; q++) {
          b.k![r0 * n + q] = band.kind[q * 2];
          b.b![r0 * n + q] = band.kind[q * 2 + 1];
        }
        b.r!.set(band.road, r0 * n);
        b.trees.push(band.trees);
      }
      if (--b.left === 0) swapIn(gi, b);
      else if (b.blocking) {
        const all = building.filter((x) => x?.blocking) as Build[],
          done = all.reduce((t, x) => t + x.total - x.left, 0),
          total = all.reduce((t, x) => t + x.total, 0);
        $("loading").textContent = `Building the land… ${Math.round((done / total) * 100)}%`;
      }
    });
  }
}
function swapIn(gi: number, b: Build) {
  renderer.swapGrid(gi);
  redraw = true;
  Object.assign(GRIDS[gi], b.spec);
  spareH[gi] = HGT[gi];
  HGT[gi] = b.h;
  if (gi === 0) {
    fineSwaps++;
    spareFine = [FINE_K, FINE_B, FINE_R];
    FINE_K = b.k!;
    FINE_B = b.b!;
    FINE_R = b.r!;
    // Trees: x, y, z, height, slot (the kind's first, and one of its drawings), flipped with the sun.
    let n = 0;
    for (const t of b.trees) n += t.length / 6;
    const trees = new Float32Array(n * 6);
    let o = 0;
    for (const t of b.trees)
      for (let i = 0; i < t.length; i += 6) {
        trees.set([t[i], t[i + 1], t[i + 2], t[i + 3], TREE_SLOT0[t[i + 4]] + (t[i + 5] % TREE_KINDS[t[i + 4]].n), 2], o);
        o += 6;
      }
    bucketTrees(trees);
    lastCull = { x: 1e9, z: 0, yaw: 0 };
    // Cover tiles that now lie in the fine grid but were made without it (from the land's coarse
    // kinds, not knowing the walked line) are made again, a few a frame, nearest first, each drawn
    // as it was until it is; the rest stand.
    for (const k of coverCache.keys()) {
      if (coverFine.has(k)) continue;
      const base = Math.floor(k / 2),
        tz = Math.floor(base / 100000),
        tx = base - tz * 100000;
      if (tileFine(tx, tz)) coverStale.add(k);
    }
    coverKey = "";
  }
  building[gi] = null;
  // Arrived somewhere new (Go to, a long seek), all its land built: all the cover at once, behind
  // the loading note, and the camera's views chosen again (chosen on leaving, or with only some of
  // the land there built, they were judged by the land left).
  if (b.blocking && !building.some((x) => x?.blocking)) cut("arrived");
  built[gi] = true;
  if (!landReady && built.every(Boolean)) {
    landReady = true;
    maybeStart();
  }
  if (b.blocking && !building.some((x) => x?.blocking)) {
    if (started) $("loading").hidden = true;
    snap = true;
  }
}
/** Each frame: walk out the route ahead, and move a grid on once the party is `reach` metres from
 * its middle, to a new middle `ahead` metres on. The fine grid so always reaches at least 1.5 km
 * ahead (2048 - 500), past where trees have faded out (TREE_FAR), so moving it never adds a tree
 * that can be seen; the mid grid at least 12 km, so what changes as it moves on (heights from 16 m
 * cells instead of 100 m) lies deep in the haze. */
function stream() {
  if (!landReady || !journey) return;
  ensureRoute(s + 6000);
  const p = routeAt(s);
  for (const [gi, reach, ahead] of [
    [0, 500, 400],
    [1, 4000, 3000],
  ] as const) {
    if (building[gi]) continue;
    const g = GRIDS[gi],
      half = (g.cell * g.n) / 2;
    if (Math.hypot(p.x - (g.x0 + half), p.z - (g.z0 + half)) < reach) continue;
    const a = routeAt(s + ahead),
      spec = placement(gi, a.x, a.z);
    // (At the world's edge a grid can move no further.)
    if (Math.abs(spec.x0 - g.x0) + Math.abs(spec.z0 - g.z0) < reach * 0.25) continue;
    buildGrid(gi, spec, false);
  }
}
/** Is the walk at v well inside the fine grid (so the party can go on while the next one builds)? */
function roomAt(v: number, margin: number) {
  const p = routeAt(v),
    g = GRIDS[0],
    span = g.cell * g.n;
  return p.x > g.x0 + margin && p.z > g.z0 + margin && p.x < g.x0 + span - margin && p.z < g.z0 + span - margin;
}
/** Go somewhere along the journey at once: the land there is built before the walk goes on. */
function travel(v: number) {
  ensureRoute(v + 6000);
  s = Math.max(0, Math.min(TOTAL - 1, v));
  snap = true;
  const a = routeAt(s + 300);
  $("loading").hidden = false;
  $("loading").textContent = "Building the land…";
  buildGrid(1, placement(1, a.x, a.z), true);
  buildGrid(0, placement(0, a.x, a.z), true);
}

// ---- The camera director ----------------------------------------------------------------------
const angleTo = (a: number, b: number, k: number) => {
  let d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return a + d * k;
};
const ease = (dt: number, tau: number) => (snap ? 1 : 1 - Math.exp(-dt / tau));
/** The way the route goes over the next stretch: its direction and how straight it is. */
function stretch(v: number, len: number) {
  const a = routeAt(v),
    b = routeAt(Math.min(TOTAL, v + len)),
    dx = b.x - a.x,
    dz = b.z - a.z,
    chord = Math.hypot(dx, dz),
    arc = Math.min(TOTAL, v + len) - v;
  return { yaw: Math.atan2(dx, dz), across: Math.atan2(-dz, dx), straight: arc > 0 ? chord / arc : 1 };
}
/** How much of the party a camera at c cannot see (0..1): points on each figure, tested against the
 * trees between (their crowns as upright boards facing the camera) and the land. */
function hiddenFrom(c: { x: number; y: number; z: number; yaw: number }) {
  const fx = Math.sin(c.yaw),
    fz = Math.cos(c.yaw),
    rx = Math.cos(c.yaw),
    rz = -Math.sin(c.yaw),
    pts: number[][] = [];
  for (let m = 0; m < 4; m++) {
    const v = Math.max(0, s - m * 2.8),
      p = routeAt(v),
      y = partyY(v);
    pts.push([p.x, y + 0.5, p.z], [p.x, y + 1.4, p.z]);
  }
  // Trees near the line of sight, from their 128 m buckets.
  const L = routeAt(s),
    near: number[] = [],
    bx0 = Math.max(0, Math.floor((Math.min(c.x, L.x) - 30 - FINE.x0) / TBK)),
    bx1 = Math.min(TNB - 1, Math.floor((Math.max(c.x, L.x) + 30 - FINE.x0) / TBK)),
    bz0 = Math.max(0, Math.floor((Math.min(c.z, L.z) - 30 - FINE.z0) / TBK)),
    bz1 = Math.min(TNB - 1, Math.floor((Math.max(c.z, L.z) + 30 - FINE.z0) / TBK));
  for (let bz = bz0; bz <= bz1; bz++)
    for (let bx = bx0; bx <= bx1; bx++) {
      const b = bz * TNB + bx;
      for (let i = treeStart[b]; i < treeStart[b + 1]; i++) near.push(i);
    }
  let hid = 0;
  const cells = solidCells();
  for (const [px, py, pz] of pts) {
    const ex = px - c.x,
      ez = pz - c.z,
      dP = ex * fx + ez * fz,
      lP = ex * rx + ez * rz;
    if (dP < 2) continue;
    let blocked = false;
    for (const i of near) {
      const o = i * 6,
        tx = treeAll[o] - c.x,
        tz = treeAll[o + 2] - c.z,
        dT = tx * fx + tz * fz;
      if (dT < treeNear(c) || dT > dP - 1.5) continue;
      const t = dT / dP,
        th = treeAll[o + 3],
        conifer = SLOT_CONIFER[treeAll[o + 4]],
        half = th * (conifer ? 0.17 : 0.3),
        lo = th * (conifer ? 0.12 : 0.3),
        ry = c.y + t * (py - c.y) - treeAll[o + 1],
        du = t * lP - (tx * rx + tz * rz),
        m = SLOT_MASK[treeAll[o + 4]];
      // (By its outline as drawn; a rough box where there is none.)
      if (m ? maskHit(m, du, ry, th) : ry > lo && ry < th && Math.abs(du) < half) {
        blocked = true;
        break;
      }
    }
    // Rocks, shrubs and cacti in the last 25 m before them (from the 16 m cells along the way, and
    // either side of it).
    // (Each sprite once per point: the samples along the way share cells.)
    const len = Math.hypot(ex, ez),
      seen = new Set<number>();
    for (let a = 0; a <= 26 && !blocked; a += 4) {
      const t0 = Math.max(0, 1 - a / len);
      for (const side of [-2.5, 0, 2.5]) {
        if (blocked) break;
        const k = Math.floor((c.x + ex * t0 + rx * side) / SOLID_CELL) * 100003 + Math.floor((c.z + ez * t0 + rz * side) / SOLID_CELL);
        for (const i of cells.get(k) ?? []) {
          if (seen.has(i)) continue;
          seen.add(i);
          const tx = lastCover[i] - c.x,
            tz = lastCover[i + 2] - c.z,
            dT = tx * fx + tz * fz;
          if (dT < 3 || dT > dP - 0.4) continue;
          const t = dT / dP,
            h = lastCover[i + 3],
            ry = c.y + t * (py - c.y) - lastCover[i + 1],
            du = t * lP - (tx * rx + tz * rz);
          if (ry > 0.05 * h && ry < 0.9 * h && Math.abs(du) < (isRock(lastCover[i + 4]) ? 0.5 : 0.4) * h) {
            blocked = true;
            break;
          }
        }
      }
    }
    seen.clear();
    // The land in between, and closely in the last 7 m (a crest just in front of them).
    for (let k = 1; k < 12 && !blocked; k++) {
      const t = k / 12;
      if (surfaceAt(c.x + ex * t, c.z + ez * t) > c.y + t * (py - c.y)) blocked = true;
    }
    for (const a of [1, 2, 3.5, 5, 7]) {
      const t = 1 - a / len;
      if (blocked || t <= 0) break;
      if (surfaceAt(c.x + ex * t, c.z + ez * t) > c.y + t * (py - c.y)) blocked = true;
    }
    if (blocked) hid++;
  }
  return hid / pts.length;
}
/** The horizon's row that keeps the party in frame from camera c (as frameParty aims for): the
 * leader inside the middle of the frame, and the walkers behind with their feet above its bottom
 * while the leader's head stays below its top. (By the leader alone, on a steep climb the walkers
 * behind, lower and nearer, walked off the bottom of the frame.) */
function hzFor(c: { x: number; y: number; z: number; yaw: number }) {
  const L = routeAt(s),
    fx = Math.sin(c.yaw),
    fz = Math.cos(c.yaw),
    depth = Math.max(5, (L.x - c.x) * fx + (L.z - c.z) * fz),
    row = HORIZON + (F * (c.y - partyY(s) - 0.9)) / depth,
    lo = ART_H * 0.3,
    hi = ART_H * 0.82;
  let want = row > hi ? HORIZON - (row - hi) : row < lo ? HORIZON + (lo - row) : HORIZON,
    feet = -1e9;
  for (let m = 1; m < 4; m++) {
    const v = Math.max(0, s - m * 2.8),
      p = routeAt(v);
    feet = Math.max(feet, (F * (c.y - partyY(v))) / Math.max(3, (p.x - c.x) * fx + (p.z - c.z) * fz));
  }
  want = Math.max(Math.min(want, ART_H * 0.9 - feet), ART_H * 0.06 - (F * (c.y - partyY(s) - 1.7)) / depth);
  return Math.max(-ART_H * 0.8, Math.min(ART_H * 0.75, want));
}
/**
 * What a camera at c would show (arithmetic, nothing drawn): how much of the party is in frame
 * (points at foot and head of each walker), how much is hidden from it (by trees or the land), how
 * much of the frame is sky above the land's skyline, how much is land within 40 m, and the things
 * near enough to the camera to be fading out (see-through) and over 120 px tall: how many, and the
 * tallest (px). `cols`: how many columns the skyline is sampled in.
 */
function frameStats(c: { x: number; y: number; z: number; yaw: number; hz?: number }, cols = 24) {
  const hz = c.hz ?? hzFor(c),
    fx = Math.sin(c.yaw),
    fz = Math.cos(c.yaw),
    rx = Math.cos(c.yaw),
    rz = -Math.sin(c.yaw);
  let inFrame = 0,
    n = 0;
  for (let m = 0; m < 4; m++) {
    const v = Math.max(0, s - m * 2.8),
      p = routeAt(v),
      y = partyY(v);
    for (const up of [0.2, 1.6]) {
      const dx = p.x - c.x,
        dz = p.z - c.z,
        vz = dx * fx + dz * fz,
        col = ART_W / 2 + (F * (dx * rx + dz * rz)) / vz,
        row = hz - (F * (y + up - c.y)) / vz;
      n++;
      if (vz > 1 && col >= 0 && col < ART_W && row >= 0 && row < ART_H) inFrame++;
    }
  }
  // The land's skyline and the land within 40 m, column by column.
  let sky = 0,
    nearLand = 0;
  for (let k = 0; k < cols; k++) {
    const q = ((k + 0.5) / cols - 0.5) * (ART_W / F);
    let top = ART_H,
      nearTop = ART_H;
    for (let d = 2; d < 30000; d *= 1.06) {
      const row = hz - (F * (surfaceAt(c.x + (fx + rx * q) * d, c.z + (fz + rz * q) * d) - c.y)) / d;
      top = Math.min(top, row);
      if (d <= 40) nearTop = Math.min(nearTop, row);
    }
    sky += Math.min(ART_H, Math.max(0, top)) / ART_H / cols;
    nearLand += (ART_H - Math.min(ART_H, Math.max(0, nearTop))) / ART_H / cols;
  }
  // Big things in the fade by the camera (see treeNear and treeFade; cover from 3 to 4.5 m).
  let nearBig = 0,
    biggest = 0;
  const look = (d: Float32Array, near: number, fade: number, from = 0, to = d.length / 6) => {
    for (let i = from * 6; i < to * 6; i += 6) {
      const dx = d[i] - c.x,
        dz = d[i + 2] - c.z,
        vz = dx * fx + dz * fz;
      if (vz < near || vz > near + fade) continue;
      const px = (d[i + 3] * F) / vz,
        col = ART_W / 2 + (F * (dx * rx + dz * rz)) / vz,
        foot = hz - (F * (d[i + 1] - c.y)) / vz;
      // (On screen: across, and from its foot up to its top.)
      if (px < 120 || col < -px * 0.3 || col > ART_W + px * 0.3 || foot - px > ART_H || foot < 0) continue;
      nearBig++;
      biggest = Math.max(biggest, Math.round(px));
    }
  };
  // (Trees from the 128 m buckets around the camera.)
  const tn = treeNear(c),
    tf = treeFade(c),
    r = Math.max(tn + tf, BIG_R),
    bx0 = Math.max(0, Math.floor((c.x - r - FINE.x0) / TBK)),
    bx1 = Math.min(TNB - 1, Math.floor((c.x + r - FINE.x0) / TBK)),
    bz0 = Math.max(0, Math.floor((c.z - r - FINE.z0) / TBK)),
    bz1 = Math.min(TNB - 1, Math.floor((c.z + r - FINE.z0) / TBK));
  // And how much of the frame trees near the camera fill (crowns in its face), on a coarse grid of
  // the frame: each tree drawn well past its tallest drawing (in big, blown-up pixels) as the
  // rectangle of its crown.
  const crowd = new Uint8Array(CROWD_W * CROWD_H);
  for (let bz = bz0; bz <= bz1; bz++)
    for (let bx = bx0; bx <= bx1; bx++) {
      const a = treeStart[bz * TNB + bx],
        b = treeStart[bz * TNB + bx + 1];
      look(treeAll, tn, tf, a, b);
      for (let i = a; i < b; i++) {
        const o = i * 6,
          dx = treeAll[o] - c.x,
          dz = treeAll[o + 2] - c.z,
          vz = dx * fx + dz * fz;
        if (vz < tn || vz > BIG_R) continue;
        const th = treeAll[o + 3],
          slot = treeAll[o + 4];
        if ((th * F) / vz < 1.5 * (PLANS[slot]?.K ?? 256)) continue;
        const conifer = SLOT_CONIFER[slot],
          half = (th * (conifer ? 0.2 : 0.35) * F) / vz,
          col = ART_W / 2 + (F * (dx * rx + dz * rz)) / vz,
          top = hz - (F * (treeAll[o + 1] + th - c.y)) / vz,
          bot = hz - (F * (treeAll[o + 1] + th * (conifer ? 0.12 : 0.3) - c.y)) / vz,
          x0 = Math.max(0, Math.ceil(((col - half) / ART_W) * CROWD_W - 0.5)),
          x1 = Math.min(CROWD_W - 1, Math.floor(((col + half) / ART_W) * CROWD_W - 0.5)),
          y0 = Math.max(0, Math.ceil((top / ART_H) * CROWD_H - 0.5)),
          y1 = Math.min(CROWD_H - 1, Math.floor((bot / ART_H) * CROWD_H - 0.5));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) crowd[y * CROWD_W + x] = 1;
      }
    }
  let crowded = 0;
  for (let k = 0; k < crowd.length; k++) crowded += crowd[k];
  crowded /= crowd.length;
  // (Cover, unless the camera stands so high that the foot of anything within 4.5 m is below the
  // frame.)
  if (hz + (F * (c.y - surfaceMax(c.x, c.z, 5))) / 4.5 < ART_H) look(lastCover, 3, 1.5);
  // Rocks drawn well past their biggest drawing (in big, blown-up pixels), as the crowns above.
  let blown = 0;
  const near: number[] = [],
    G = solidCells();
  for (let gz = Math.floor(c.z / SOLID_CELL) - 1; gz <= Math.floor(c.z / SOLID_CELL) + 1; gz++)
    for (let gx = Math.floor(c.x / SOLID_CELL) - 1; gx <= Math.floor(c.x / SOLID_CELL) + 1; gx++) near.push(...(G.get(gx * 100003 + gz) ?? []));
  for (const i of near) {
    const slot = lastCover[i + 4];
    if (!isRock(slot)) continue;
    const dx = lastCover[i] - c.x,
      dz = lastCover[i + 2] - c.z,
      vz = dx * fx + dz * fz;
    if (vz < 3 || vz > 60) continue;
    const px = (lastCover[i + 3] * F) / vz;
    if (px < 1.5 * (PLANS[slot]?.K ?? 256)) continue;
    const col = ART_W / 2 + (F * (dx * rx + dz * rz)) / vz,
      foot = hz - (F * (lastCover[i + 1] - c.y)) / vz;
    if (col < -px * 0.5 || col > ART_W + px * 0.5 || foot - px > ART_H || foot < 0) continue;
    blown++;
  }
  return { partyIn: inFrame / n, hidden: hiddenFrom(c), sky, nearLand, nearBig, biggest, crowded, blown };
}
/** The solid things in the frame's cover (rocks, shrubs and cacti; not grasses, which the party
 * shows through) by 16 m cells, as indices into it: for frameStats (no rock is blown up past one and
 * a half times its biggest drawing further than about 15 m from the camera: a crag 5 m tall, drawn
 * up to 192 px) and hiddenFrom. Made again when the cover is. */
const SOLID_CELL = 16;
let solidGrid = new Map<number, number[]>(),
  solidGridOf: Float32Array | null = null;
function solidCells() {
  if (solidGridOf === lastCover) return solidGrid;
  solidGrid = new Map();
  solidGridOf = lastCover;
  for (let i = 0; i < lastCover.length; i += 6) {
    if (!SLOT_SOLID[lastCover[i + 4]]) continue;
    const k = Math.floor(lastCover[i] / SOLID_CELL) * 100003 + Math.floor(lastCover[i + 2] / SOLID_CELL),
      l = solidGrid.get(k);
    if (l) l.push(i);
    else solidGrid.set(k, [i]);
  }
  return solidGrid;
}
/** Trees drawn this near can be blown up past their tallest drawing (crowns in the camera's face:
 * see frameStats); the frame's grid for how much of it they fill. */
const BIG_R = 70,
  CROWD_W = 32,
  CROWD_H = 20;
/** How near the camera trees are drawn (they fade out over the next half as far again): down to
 * 4 m when the camera is low (Trail, on the path through a wood: trunks either side stay solid),
 * 10 m when it stands high (it may be among crowns). */
const treeNear = (c: { x: number; y: number; z: number }) => (c.y - surfaceAt(c.x, c.z) < 9 ? 4 : 10);
/** Over how many metres trees fade in beyond that: low, at once (a trunk that near is leaving the
 * frame at its edge, and a see-through checkerboard as it went read as broken); high, 5 m. */
const treeFade = (c: { x: number; y: number; z: number }) => (c.y - surfaceAt(c.x, c.z) < 9 ? 0.3 : 5);
/** How good a view is, for choosing between camera spots: the party in frame and seen, some sky,
 * no land, crowns or anything big in the camera's face (crowns blown up in the face are worse
 * than the party hidden under a canopy seen from above), and no rocks blown up. */
const viewScore = (st: ReturnType<typeof frameStats>) =>
  st.partyIn * 3 - st.hidden * 4.5 + Math.min(st.sky, 0.3) * 6 - (st.sky < 0.06 ? 3 : 0) - Math.max(0, st.nearLand - 0.4) * 4 - Math.min(2, st.nearBig) * 2.5 - Math.max(0, st.crowded - 0.2) * 10 - (st.crowded > 0.4 ? 3 : 0) - Math.min(2, st.blown) * 1.5;
/** What makes a view poor, in words (for the cuts check: what the view left was). */
const poorWhy = (st: ReturnType<typeof frameStats>) =>
  [st.partyIn < 0.6 && "party out", st.hidden > 0.6 && "party hidden", st.sky < 0.06 && "no sky", st.nearLand > 0.55 && "land", st.nearBig > 0 && "fading", st.crowded > 0.4 && "crowns"].filter(Boolean).join(", ");
/** A poor view: worth looking for a better one. */
const poorView = (st: ReturnType<typeof frameStats>) => st.partyIn < 0.6 || st.hidden > 0.6 || st.sky < 0.06 || st.nearLand > 0.55 || st.nearBig > 0 || st.crowded > 0.4;
/** Where Follow would put the camera looking along yaw: `depth` back from the party (its usual
 * distance unless given), with the party left of the middle as Follow frames them, and above them
 * (by `up` m more than usual: over a wood's canopy, or a slope). */
function followSpot(yaw = followYaw, up = followUp, depth = followBack(up)) {
  const L = routeAt(s),
    across = ((fxFor(yaw) - 0.5) * ART_W * depth) / F,
    x = L.x - Math.sin(yaw) * depth - Math.cos(yaw) * across,
    z = L.z - Math.cos(yaw) * depth + Math.sin(yaw) * across;
  return { x, z, yaw, y: Math.max(surfaceMax(x, z, 22) + 6, partyY(s) + 14 + depth * 0.13 + up) };
}
/** Where across the picture Follow puts the party looking along yaw (as updateCamera does): to
 * one side, so the way ahead runs into the picture, where it turns off to the other; else as now.
 * (Judged as framed before, a view was not the one shown after a cut: 60 m to the side.) */
function fxFor(yaw: number) {
  const L = routeAt(s),
    ahead = routeAt(s + 120),
    across = (ahead.x - L.x) * Math.cos(yaw) - (ahead.z - L.z) * Math.sin(yaw);
  return Math.abs(across) > 25 ? (across > 0 ? LEAD_FX : 1 - LEAD_FX) : followFx;
}
/** How far back Follow stands: further when higher, so the horizon stays in frame. */
const followBack = (up: number) => 120 + up * 2;
/** How much farther back Follow lets the party walk away into the scene before following, at most;
 * and for the view in use (see chooseFollow). */
const FOLLOW_LAG = 140;
let followLag = FOLLOW_LAG;
/** Follow's direction: the way the route goes over the next 600 m, or turned up to 60 degrees
 * either side, and higher, where that shows the party and the land better (not into a slope or a
 * wood). Its score, to weigh against Trail's. Each view is judged from its usual distance, the
 * farthest the camera lets the party walk away to (see updateCamera) and half way, by the worst:
 * the camera may stand anywhere between. Where only the farther of those are poor (on a slope, a
 * ridge or a wood comes between), the camera keeps the party nearer: it lets them walk half as far
 * away, or none, for a little less score (it follows more of the time). */
function chooseFollow() {
  const base = stretch(s, 600).yaw;
  let best = { yaw: base, up: 0, score: -Infinity, base, poor: true, lag: FOLLOW_LAG };
  const tryAll = (offs: number[]) => {
    for (const up of [0, 40])
      for (const off of offs) {
        // (Loyal to the view in use: another must be clearly better to take its place.)
        const same = Math.abs(Math.atan2(Math.sin(base + off - followYaw), Math.cos(base + off - followYaw))) < 0.2 && up === followUp,
          sts = [0, 0.5, 1].map((k) => frameStats(followSpot(base + off, up, followBack(up) + FOLLOW_LAG * k), 12)),
          scores = sts.map(viewScore),
          bonus = -Math.abs(off) * 0.8 - up * 0.01 + (same ? 0.5 : 0);
        for (let j = 2; j >= 0; j--) {
          let w = 0;
          for (let i = 1; i <= j; i++) if (scores[i] < scores[w]) w = i;
          const score = scores[w] + bonus - (2 - j) * 0.3;
          if (score > best.score) best = { yaw: base + off, up, score, base, poor: poorView(sts[w]), lag: (FOLLOW_LAG * j) / 2 };
        }
      }
  };
  tryAll([0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.57, -1.57]);
  // (All poor: from further round too, the party coming towards the camera.)
  if (best.poor) tryAll([2.1, -2.1, 2.6, -2.6, Math.PI]);
  return best;
}
/** Trail's spots to choose between: how far back, to the side and up from the party (m). The
 * first is the usual one. */
const TRAIL_TRY: [number, number, number][] = [
  [TRAIL_BACK, TRAIL_SIDE, TRAIL_UP],
  [TRAIL_BACK, -TRAIL_SIDE, TRAIL_UP],
  [24, 3, 5],
  [TRAIL_BACK, TRAIL_SIDE, 12],
  [50, 6, 10],
  [TRAIL_BACK, TRAIL_SIDE, 20],
  [24, 3, 14],
  [60, 8, 18],
  // On the path itself (kept clear of trees), looking down it.
  [30, 0, 4],
  [18, 0, 3],
  // Over a wood's canopy, far enough back that the horizon stays in frame.
  [100, 10, 30],
  [150, 12, 45],
];
let trailPick = 0,
  /** When Trail's spot last changed (watched seconds). */
  trailPicked = -1e9,
  trailEval = -1e9,
  followUp = 0,
  /** The way the route went when Follow's view was chosen (chosen again once it turns). */
  followBase = 0,
  /** When Follow's view was last chosen, or looked for and kept (watched seconds). */
  followAt = -1e9,
  /** The frame the director last weighed its spots in: at most every 15 frames, whatever the speed. */
  weighedAt = -1e9,
  frameNo = 0,
  /** Seconds watched: the walk's time over its speed, what a viewer sees go by. The camera's
   * changes of view are timed in these, not in the walk's time: at 6x it cut and swung six times
   * as often, a cut every second or two and a new view's 40 m rise in under a second. */
  watched = 0,
  /** The shot shown: since when (watched) and where along the walk (its last cut). */
  shotAt = -1e9,
  shotS = -1e9,
  /** What the camera shows, looked at each second watched: for how many seconds running it has
   * been poor, and how it was. */
  poorFor = 0,
  lookedAt = -1e9,
  lastSeen: ReturnType<typeof frameStats> | null = null,
  /** New views taken to get away from a poor one that came out poor too, running (see mayCut), and
   * whether the view in use was taken to get away from one (and is not yet judged). */
  missed = 0,
  escaping = false,
  /** For how many seconds running what the camera shows has been good. */
  goodFor = 0,
  /** Follow's height over the usual and how far it lets the party walk away, as shown: eased to
   * the chosen view's over seconds watched. */
  viewUp = 0,
  viewLag = FOLLOW_LAG;
/** How long a shot is held before the director may cut to another: 20 s watched (at speed, also
 * 400 m walked, but at least 4 s); 12 s (or 150 m) where what it shows has been poor for 2 s and
 * the new view is not poor. Twice as long for each view running taken to get away from a poor one
 * that was poor too, up to 4 times (in a wood that hides the party from nearly every spot, the
 * few clear ones are gaps between trees that close as the party walks on: the director chased
 * them, a new view every 12 s, each as hidden as the last); not while the party is out of frame. */
function mayCut(toPoor: boolean) {
  const poor = poorFor >= 2 && !toPoor,
    age = watched - shotAt,
    lost = poorFor >= 2 && !!lastSeen && lastSeen.partyIn < 0.6,
    k = lost ? 1 : 2 ** missed;
  return age >= (poor ? 12 : 20) * k || (age >= 4 && s - shotS >= (poor ? 150 : 400) * k);
}
/** Is a camera spot far enough from where the camera stands to cut to rather than glide (gliding
 * there went through the trees, or down through a wood's canopy)? */
const far = (to: { x: number; y: number; z: number }) => Math.hypot(to.x - cam.x, to.z - cam.z, to.y - cam.y) > 10;
/** Where Trail puts the camera, for one of TRAIL_TRY: behind the party on the way they came (or,
 * where the route folds back on itself here, straight back from the way they face), to one side,
 * above them, looking the way they go but never so far off them that they leave the frame. */
function trailSpot(k: number) {
  const [back, side, up] = TRAIL_TRY[k],
    L = routeAt(s),
    Ly = partyY(s),
    P = routeAt(Math.max(0, s - 8)),
    A = routeAt(s + 30),
    hy = Math.atan2(A.x - P.x, A.z - P.z),
    v = s - back,
    B0 = routeAt(Math.max(0, v)),
    onRoute = v < 0 ? { x: B0.x + B0.hx * v, z: B0.z + B0.hz * v } : B0,
    // (Folded: the route behind does not lie behind the way they face. Moved over by degrees, as
    // it folds: chosen one way or the other, the spot jumped 80 m across where the route bent, and
    // the camera swung after it.)
    onLine = Math.min(smooth(0.45, 0.75, Math.cos(Math.atan2(L.x - onRoute.x, L.z - onRoute.z) - hy)), smooth(0.45, 0.75, Math.hypot(L.x - onRoute.x, L.z - onRoute.z) / back)),
    B = { x: L.x - Math.sin(hy) * back + (onRoute.x - L.x + Math.sin(hy) * back) * onLine, z: L.z - Math.cos(hy) * back + (onRoute.z - L.z + Math.cos(hy) * back) * onLine },
    bx = B.x + Math.cos(hy) * side,
    bz = B.z - Math.sin(hy) * side,
    toParty = Math.atan2(L.x - bx, L.z - bz);
  let d = Math.atan2(A.x - bx, A.z - bz) - toParty;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return { x: bx, z: bz, y: Math.max(surfaceMax(bx, bz, 4) + 2, Ly + up), yaw: toParty + Math.max(-0.25, Math.min(0.25, d)) };
}
/** Trail's spot: the usual, unless another shows the party and the land clearly better; and its
 * score, to weigh against Follow's. */
function chooseTrail() {
  let best = { k: trailPick, score: -Infinity, poor: true },
    cur = { score: -Infinity, poor: true };
  for (let k = 0; k < TRAIL_TRY.length; k++) {
    // (The usual spot unless another is clearly better; on the path, low, only where it is much
    // better: in a wood, looking down the path.)
    const onPath = TRAIL_TRY[k][1] === 0,
      st = frameStats(trailSpot(k), 12),
      score = viewScore(st) - (k === 0 ? 0 : onPath ? 0.9 : 0.25);
    if (k === trailPick) cur = { score, poor: poorView(st) };
    if (score > best.score) best = { k, score, poor: poorView(st) };
  }
  // Loyal to the spot in use while what it shows is not poor (each change is a glide, in a wood up
  // through the canopy or down through it: taken whenever another was clearly better, eight in
  // 300 m of spruce).
  if (best.k !== trailPick && !cur.poor) return { k: trailPick, score: cur.score, poor: false };
  return best;
}
/** Set Trail's spot (noting where it changed). */
function pickTrail(k: number) {
  if (k !== trailPick) trailPicked = watched;
  trailPick = k;
}
/** Trail's spot k, shown now: the camera glides there; a far one only once mayCut allows (else the
 * spot in use is kept), as a new view. */
function moveTrail(k: number, poor: boolean) {
  if (k === trailPick || snap) return pickTrail(k);
  if (!far(trailSpot(k))) return pickTrail(k);
  if (!mayCut(poor)) return;
  newView("trail spot");
  pickTrail(k);
}
/** Follow's view as chosen. Shown now (`shown`), a long way round from where the camera looks, or
 * another view where what it shows now is poor: a new view, once mayCut allows (until then the view
 * in use is kept: false). Either way the camera glides to it, turning, rising and drawing in or
 * back over seconds watched. */
function setFollow(f: { yaw: number; up: number; base: number; lag: number; poor: boolean }, shown: boolean) {
  followAt = watched;
  if (shown && current === "follow" && !snap) {
    const turn = Math.abs(Math.atan2(Math.sin(f.yaw - cam.yaw), Math.cos(f.yaw - cam.yaw))),
      why = turn > 1 ? "follow turned" : (turn > 0.1 || f.up !== followUp) && poorView(frameStats(cam, 12)) ? "follow poor" : "";
    if (why) {
      if (!mayCut(f.poor)) return false;
      newView(why);
    }
  }
  followYaw = f.yaw;
  followUp = f.up;
  followLag = f.lag;
  followBase = f.base;
  return true;
}
/** Cut to a new view (arriving somewhere new, a seek, a check's change of mode): the camera jumps
 * there, and the cover there is made all at once (a few tiles a frame, the far land would fill in
 * for a second or two after the cut). */
function cut(why: string) {
  snap = true;
  coverHave = false;
  viewAt = -1e9;
  cutLog.push({ s, t: simTime, why, glide: false });
  if (cutLog.length > 400) cutLog.shift();
}
/** A new view, chosen by the director or the mode buttons: the camera glides there (updateCamera's
 * easing, over seconds watched; cut to, the director's views read as snaps), and the view is held
 * from now (see mayCut). */
function newView(why: string) {
  viewAt = watched;
  cutLog.push({ s, t: simTime, why, glide: true, left: lastSeen ? poorWhy(lastSeen) : "", missed });
  escaping = !!lastSeen && poorView(lastSeen);
  if (cutLog.length > 400) cutLog.shift();
  shotAt = watched;
  shotS = s;
  poorFor = 0;
  lookedAt = watched;
}
/** The camera's cuts and new views, for checks: where (s), when (sim seconds), why, and whether
 * the camera glided there or jumped. */
const cutLog: { s: number; t: number; why: string; glide: boolean; left?: string; missed?: number }[] = [];
/** Where the party stood at the last frame: the camera is carried with them as they walk, and eased
 * only the rest of the way (over seconds watched, at 6x it fell behind). */
let carriedFrom: { x: number; y: number; z: number } | null = null,
  /** When the camera last set off for a new view (seconds watched). */
  viewAt = -1e9;
/** Gliding to a new view, the camera rises over the trees first and comes down to the view at the
 * end: up to this many metres (less near the party, who it would look straight down on), over this
 * many seconds watched. (At the height of the view it left, it went through the crowns between, or
 * lost the party behind them.) */
const GLIDE_LIFT = 30,
  GLIDE_S = 8,
  /** The fastest Trail turns, radians a second watched (25 degrees). */
  TRAIL_TURN = 0.44;
const glideLift = (depth: number) => {
  const k = (watched - viewAt) / GLIDE_S;
  return k >= 1 ? 0 : Math.min(GLIDE_LIFT, depth * 0.4) * Math.sqrt(Math.sin(Math.PI * k));
};
function updateCamera(dt: number) {
  const L = routeAt(s),
    Ly = partyY(s),
    dtw = dt / Math.max(1, speed);
  watched += dtw;
  // Auto: Follow, the wide view over the land, unless its best view is poor (the party lost or
  // hidden, no sky, a slope in its face), or what it shows has been poor for 3 s (turning, or
  // drawn back, it shows less than its best), and Trail's is better; back to Follow once its view
  // is good again or better than Trail's (Trail kept for at least 60 m once chosen, unless poor).
  // From one to the other, a glide, once the view has been held long enough (see mayCut).
  const now = ++frameNo,
    carry = snap || !carriedFrom ? { x: 0, y: 0, z: 0 } : { x: L.x - carriedFrom.x, y: Ly - carriedFrom.y, z: L.z - carriedFrom.z };
  carriedFrom = { x: L.x, y: Ly, z: L.z };
  let looked = false;
  if (!snap && watched - lookedAt >= 1) {
    lookedAt = watched;
    looked = true;
    lastSeen = frameStats(cam, 12);
    const isPoor = poorView(lastSeen);
    poorFor = isPoor ? poorFor + 1 : 0;
    goodFor = isPoor ? 0 : goodFor + 1;
    // (A view taken to get away from a poor one, judged 2 s after the camera arrives; and any view
    // good for 10 s running, the director's chase over.)
    if (escaping && watched - viewAt >= GLIDE_S + 2) {
      escaping = false;
      missed = isPoor ? Math.min(2, missed + 1) : 0;
    }
    if (goodFor >= 10) missed = 0;
  }
  if (mode === "auto" && (snap || (s - lastEval > 6 && now - weighedAt > 15) || (looked && current === "follow" && poorFor === 3))) {
    lastEval = s;
    weighedAt = now;
    const f = chooseFollow(),
      t = chooseTrail(),
      stay = snap ? 0 : 0.5,
      longPoor = poorFor >= 3 && current === "follow" && !snap;
    const fScore = longPoor && lastSeen ? Math.min(f.score, viewScore(lastSeen)) : f.score,
      was = autoPick;
    // (Back from Trail once Follow's view is good, or clearly better than Trail's; after 60 m,
    // unless what Trail shows is poor.)
    let pick: Shot =
      autoPick === "trail"
        ? (!f.poor || f.score > t.score + stay) && (s - trailFrom > 60 || t.poor)
          ? "follow"
          : "trail"
        : (f.poor || longPoor) && t.score > fScore + stay
          ? "trail"
          : "follow";
    // (To another shot far from where the camera stands: a cut, or, until the shot in use has been
    // held long enough, not yet.)
    if (!snap && pick !== was) {
      const toPoor = pick === "trail" ? t.poor : f.poor;
      if (!far(pick === "trail" ? trailSpot(t.k) : followSpot(f.yaw, f.up))) {
        // (Near enough to glide.)
      } else if (mayCut(toPoor)) newView(pick === "trail" ? "to trail" : "to follow");
      else pick = was;
    }
    if (pick === "trail" && (was !== "trail" || snap)) trailFrom = s;
    autoPick = pick;
    // Follow's view: taken as chosen while it is not shown, or when the cut is to it; while it is
    // shown, chosen again only as Follow itself does (below): the route turned, or what it shows
    // poor (taken each time it was weighed here, it swung between views about as good).
    if (pick !== "follow" || was !== "follow" || snap) setFollow(f, false);
    if (pick === "trail" && was === "trail" && !snap) moveTrail(t.k, t.poor);
    else pickTrail(t.k);
    trailEval = s;
  }
  const m: Shot = mode === "auto" ? autoPick : mode;
  if ((m !== current || snap) && mode !== "auto") {
    if (m === "follow") setFollow(chooseFollow(), false);
    if (m === "trail") {
      trailPick = 0;
      trailPicked = -1e9;
      pickTrail(chooseTrail().k);
      trailEval = s;
    }
  }
  current = m;
  // Follow looks again where the way ahead has turned well away from where it looks, or where
  // what it shows has been poor for 2 s (into a slope or a wood, the party lost); at most every
  // 2 s watched.
  if (m === "follow" && !snap) {
    // (Turned: the route's own way since the view was chosen, not the view's way, which may look
    // across it on purpose.)
    const ahead = stretch(s, 600).yaw,
      d = Math.atan2(Math.sin(ahead - followBase), Math.cos(ahead - followBase));
    if ((Math.abs(d) > 0.6 || poorFor >= 2) && watched - followAt >= 2 && now - weighedAt > 15) {
      setFollow(chooseFollow(), true);
      weighedAt = now;
    }
  }
  // Follow's height and lag as shown, eased to the view's over seconds watched (in 3 s, drawing in
  // 140 m began at 47 m/s).
  viewUp += (followUp - viewUp) * ease(dtw, 8);
  viewLag += (followLag - viewLag) * ease(dtw, 8);
  if (m === "trail") {
    // Behind the party on the way they came, a little to one side (so they read as a file, not one
    // figure), looking the way they are going: of a few such spots, the one that shows them and the
    // land best, looked at again every 8 m walked.
    if (s - trailEval > 8 && now - weighedAt > 15 && !snap) {
      const c = chooseTrail();
      moveTrail(c.k, c.poor);
      trailEval = s;
      weighedAt = now;
    }
    const T = trailSpot(trailPick),
      bx = T.x,
      bz = T.z,
      ty = T.y + glideLift(Math.hypot(L.x - cam.x, L.z - cam.z));
    // (Gliding to a new view, eased and no faster than 25 m/s watched across and 10 up or down: the
    // glide into Trail from Follow's spot 160 m back went at over 60 m/s. Paused, no time passes
    // and the camera stays: the limit was a step over the time, 0 / 0, and the camera was lost.)
    const gliding = watched - viewAt < GLIDE_S;
    if (snap) Object.assign(cam, { x: bx, z: bz, y: ty });
    else {
      const k = ease(dtw, gliding ? 4 : 2.5),
        gx = (bx - cam.x - carry.x) * k,
        gz = (bz - cam.z - carry.z) * k,
        gy = (ty - cam.y - carry.y) * ease(dtw, gliding ? 3 : 2),
        across = Math.hypot(gx, gz),
        over = gliding && across > 25 * dtw ? across / (25 * dtw) : 1;
      cam.x += carry.x + gx / over;
      cam.z += carry.z + gz / over;
      cam.y += carry.y + (gliding ? Math.max(-10 * dtw, Math.min(10 * dtw, gy)) : gy);
    }
    // Looking as trailSpot looks from its spot; but far from it (gliding there), at the party from
    // where the camera is, as trailSpot would there (looking from the spot it was going to, it lost
    // them). (From where the camera is, always, it swung 90 degrees a second as the party passed
    // by it at a hairpin.)
    const A = routeAt(s + 30),
      toParty = Math.atan2(L.x - cam.x, L.z - cam.z),
      d = Math.atan2(Math.sin(Math.atan2(A.x - cam.x, A.z - cam.z) - toParty), Math.cos(Math.atan2(A.x - cam.x, A.z - cam.z) - toParty)),
      fromHere = toParty + Math.max(-0.25, Math.min(0.25, d)),
      w = smooth(10, 40, Math.hypot(bx - cam.x, bz - cam.z)),
      tYaw = snap ? T.yaw : T.yaw + Math.atan2(Math.sin(fromHere - T.yaw), Math.cos(fromHere - T.yaw)) * w;
    // (Eased, and no faster than TRAIL_TURN: where the way doubles back at 6x, its spot turned over
    // 90 degrees a second watched.)
    const ny = angleTo(cam.yaw, tYaw, ease(dtw, 1)),
      turn = Math.atan2(Math.sin(ny - cam.yaw), Math.cos(ny - cam.yaw));
    cam.yaw = snap ? tYaw : cam.yaw + Math.max(-TRAIL_TURN * dtw, Math.min(TRAIL_TURN * dtw, turn));
    frameParty(dtw);
    clearOfLand(1.5);
    shown();
    return;
  }
  let tYaw: number;
  if (m === "turn") {
    const back = routeAt(s - 60),
      fwd = routeAt(s + 260);
    tYaw = Math.atan2(-(fwd.z - back.z), fwd.x - back.x);
  } else tYaw = followYaw;
  cam.yaw = snap ? tYaw : m === "turn" ? angleTo(cam.yaw, tYaw, ease(dt, 20)) : angleTo(cam.yaw, tYaw, ease(dtw, 12));
  const fx = Math.sin(cam.yaw),
    fz = Math.cos(cam.yaw),
    rx = Math.cos(cam.yaw),
    rz = -Math.sin(cam.yaw);
  // The party in the camera's frame: how far ahead, how far across.
  const Lf = L.x * fx + L.z * fz,
    Lr = L.x * rx + L.z * rz;
  let cf = cam.x * fx + cam.z * fz,
    cr = cam.x * rx + cam.z * rz;
  if (snap) {
    cf = Lf - (m === "follow" ? followBack(viewUp) : 120);
    cr = Lr;
  }
  let depth = Lf - cf;
  if (m === "follow") {
    // Let the party walk away into the scene (or towards us) before following.
    // (Eased when closer, so coming out of Trail the camera draws back rather than jumps.)
    const back = followBack(viewUp);
    if (depth > back + viewLag) cf = Lf - back - viewLag;
    else if (depth < 55) cf += (Lf - 55 - cf) * ease(dtw, 2);
    // (Drawing back, to a new view: over seconds watched; following the party as they walk away:
    // in the walk's time.)
    else cf += (Lf - back - cf) * ease(depth < back ? dtw : dt, viewUp > 1 ? 6 : 90);
    const ahead = routeAt(s + 120),
      across = (ahead.x - L.x) * rx + (ahead.z - L.z) * rz;
    if (Math.abs(across) > 25) followFx += ((across > 0 ? LEAD_FX : 1 - LEAD_FX) - followFx) * ease(dtw, 8);
  } else {
    cf += (Lf - 115 - cf) * ease(dt, 4);
    followFx += (LEAD_FX - followFx) * ease(dt, 6);
  }
  depth = Lf - cf;
  const tr = Lr - ((followFx - 0.5) * ART_W * depth) / F;
  // (On a cut, straight to the side it was judged from: centred, it showed a view no one judged.)
  // (Carried across with the party as they walk, eased the rest of the way over seconds watched.)
  const carryR = carry.x * rx + carry.z * rz;
  cr += snap ? tr - cr : m === "turn" ? (tr - cr) * ease(dt, 4) : carryR + (tr - cr - carryR) * ease(dtw, 6);
  const half = depth * Math.tan(FOV / 2) * 0.85;
  cr = Math.min(Lr + half, Math.max(Lr - half, cr));
  cam.x = fx * cf + rx * cr;
  cam.z = fz * cf + rz * cr;
  const floor = surfaceMax(cam.x, cam.z, 22) + 6,
    ty = Math.max(floor, Ly + 14 + depth * 0.13 + (m === "follow" ? viewUp : 0)) + glideLift(depth);
  cam.y = snap ? ty : cam.y + carry.y + (ty - cam.y - carry.y) * ease(dtw, 3);
  // (Never into the ground; up to the floor, which keeps clear of the land round about, by easing:
  // come from Trail, low among the trees, it jumped 8 m up in a frame.)
  if (snap) cam.y = Math.max(cam.y, floor);
  frameParty(dtw);
  clearOfLand(3);
  shown();
}
/** Keep the camera out of the land, in every mode, whatever it is easing or gliding to: `up` metres
 * over the ground round it, and the slice of the view where the terrain is clipped (render.ts NEAR,
 * 1 m in front), from the frame's bottom row up, wholly over the ground there, 0.3 m to spare.
 * (Trail kept no such floor: gliding to its spot, or carried along with the party, it went through
 * a crest, and the whole frame looked into the land for two seconds. Above the ground under it, a
 * camera nose to a slope still clipped the slope: the frame's lower half was the land's inside.) */
function clearOfLand(up: number) {
  const fx = Math.sin(cam.yaw),
    fz = Math.cos(cam.yaw),
    rx = Math.cos(cam.yaw),
    rz = -Math.sin(cam.yaw),
    below = ((ART_H - (cam.hz ?? HORIZON)) * NEAR) / F;
  let need = surfaceMax(cam.x, cam.z, 1.5) + up;
  for (let k = 0; k <= 6; k++) {
    const l = ((k / 6 - 0.5) * ART_W * NEAR * 1.1) / F;
    need = Math.max(need, surfaceAt(cam.x + fx * NEAR + rx * l, cam.z + fz * NEAR + rz * l) + below + 0.3);
  }
  if (cam.y < need) cam.y = need;
}
/** The frame's camera placed: after a cut, a new shot (held from now: see mayCut). */
function shown() {
  if (snap) {
    shotAt = watched;
    shotS = s;
    poorFor = 0;
    goodFor = 0;
    missed = 0;
    escaping = false;
    lookedAt = watched;
  }
  snap = false;
}
/** Keep the party in frame: where the camera must stand well above them (or below), shift the
 * horizon (a lens shift, so verticals stay vertical) until they sit inside the middle of the frame. */
function frameParty(dt: number) {
  const target = hzFor(cam);
  // (Quicker while gliding to a new view: rising over the trees, it lost the party off the bottom.
  // Over 10x, in step with the walk: eased over watched seconds alone, at 100x a climb left the
  // framing behind by a second, the party out of the bottom of the frame.)
  const k = dt * Math.max(1, speed / 10);
  cam.hz = snap || cam.hz === undefined ? target : cam.hz + (target - cam.hz) * ease(k, watched - viewAt < GLIDE_S ? 0.4 : 1.5);
}
/** The size of the render camera's steps (log2, in metres at 1 m from it: see renderCamera). */
let snapLevel = 5;
/** The camera drawn with: turned and moved in whole-pixel steps (at the party's usual distance). */
function renderCamera(): Camera {
  if (!opt.snap) return { ...cam };
  const yaw = Math.round(cam.yaw * F) / F,
    fx = Math.sin(yaw),
    fz = Math.cos(yaw),
    rx = Math.cos(yaw),
    rz = -Math.sin(yaw),
    // (Steps sized for the nearest ground in view as well as the party: a camera low over the
    // ground, stepped for the party 34 m off, jolted the ground at its feet by several pixels. In
    // steps of whole powers of two, kept until the nearest ground is well off the next: steps
    // sized afresh each frame moved the grid they snap to, and the camera shook.)
    above = Math.max(0.5, cam.y - surfaceAt(cam.x, cam.z)),
    nearest = Math.min(current === "trail" ? TRAIL_BACK : 120, Math.max(2, (above * F) / Math.max(40, ART_H - (cam.hz ?? HORIZON)))),
    want = Math.log2(nearest);
  if (Math.abs(want - snapLevel) > 0.75) snapLevel = Math.round(want);
  const step = 2 ** snapLevel / F,
    cf = cam.x * fx + cam.z * fz,
    cr = Math.round((cam.x * rx + cam.z * rz) / step) * step;
  return { x: fx * cf + rx * cr, z: fz * cf + rz * cr, y: Math.round(cam.y / step) * step, yaw, hz: Math.round(cam.hz ?? HORIZON) };
}

// ---- Sprites ----------------------------------------------------------------------------------
const SLOTS = slotIndex(),
  DEFS = slotDefs(),
  /** Each tree kind's first slot. */
  TREE_SLOT0 = TREE_KINDS.map((k) => SLOTS.get(`${k.name} 0`)!),
  /** The trees' slots come first: those below this. */
  TREE_END = TREE_SLOT0[TREE_SLOT0.length - 1] + TREE_KINDS[TREE_KINDS.length - 1].n;
/** Families of drawings placed as one (a rock family's drawings: "boulder 0" ..), by name; anything
 * else a family of one. Their height in the world, for what is low enough to walk through. */
const FAMILY = new Map<string, number[]>(),
  FAMILY_H = new Map<string, number>();
DEFS.forEach((d, i) => {
  const name = familyOf(d.name);
  if (!FAMILY.has(name)) FAMILY.set(name, []);
  FAMILY.get(name)!.push(i);
  FAMILY_H.set(name, d.worldH);
});
/** The conifers' slots (narrow crowns, low on the trunk). */
const SLOT_CONIFER = DEFS.map((d) => ["spruce", "fir", "pine", "stone-pine", "larch", "cypress", "juniper"].includes(d.name.split(" ")[0]));
// Each tree's outline as drawn, to judge what it hides: which cells of a grid over the drawing are
// mostly drawn, in tree heights from the foot (MASK_U either side, MASK_V up), and mirrored too.
const MASK_W = 16,
  MASK_H = 16,
  MASK_U = 0.8,
  MASK_V = 1.2;
let SLOT_MASK: (Uint8Array | null)[] = [];
function maskOf(pk: SlotPack): Uint8Array | null {
  // (The biggest drawing.)
  const pic = pk.spans[pk.spans.length - 1]?.pic;
  if (!pic) return null;
  const H = pic.ay + 1,
    n = new Float32Array(MASK_W * MASK_H),
    cell = ((2 * MASK_U * H) / MASK_W) * ((MASK_V * H) / MASK_H);
  for (let y = 0; y < pic.h; y++)
    for (let x = 0; x < pic.w; x++) {
      if (!pic.data[(y * pic.w + x) * 4 + 3]) continue;
      const v = (pic.ay - y) / H,
        j = Math.floor((v / MASK_V) * MASK_H);
      if (j < 0 || j >= MASK_H) continue;
      for (const u of [(x - pic.ax) / H, (pic.ax - x) / H]) {
        const i = Math.floor(((u + MASK_U) / (2 * MASK_U)) * MASK_W);
        if (i >= 0 && i < MASK_W) n[j * MASK_W + i] += 1;
      }
    }
  return Uint8Array.from(n, (c) => (c > cell * 0.5 ? 1 : 0));
}
/** Whether a tree th m tall hides the point u m across from its foot and v m above it. */
function maskHit(m: Uint8Array, u: number, v: number, th: number) {
  const i = Math.floor(((u / th + MASK_U) / (2 * MASK_U)) * MASK_W),
    j = Math.floor((v / th / MASK_V) * MASK_H);
  return i >= 0 && i < MASK_W && j >= 0 && j < MASK_H && m[j * MASK_W + i] === 1;
}
/** Each slot's kind (its name's first word), and which are rocks. */
const SLOT_KIND = DEFS.map((d) => d.name.split(" ")[0]),
  SLOT_ROCK = SLOT_KIND.map((k) => !!rockRoleOf(k));
const isRock = (slot: number) => SLOT_ROCK[slot];
/** What hides the party when it stands in front of them: rocks, shrubs and cacti, not grasses. */
const SOLID_PLANTS = ["sage", "heather", "cushion", "saguaro", "barrel", "pricklypear"],
  SLOT_SOLID = SLOT_KIND.map((k, slot) => SLOT_ROCK[slot] || k.startsWith("shrub") || SOLID_PLANTS.includes(k) || BUSH_SPECIES.includes(k));
/** What takes its colour from the place: grass (and grasses' and flowers' stems and leaves, and
 * moss) from the biome's grass; ferns from its leaves; flowers from its bloom, each plant one of 16
 * colours (see buildSprites). Bushes take their species' colour (BUSH_KINDS), each plant one of 16
 * shades of it, in their own drawings or in the old ones standing in for them (SPECIES_DRAWN). */
const GRASSY = ["grass", "grass2", "dry", "tallgrass", "sedge", "reed", "daisy", "spike", "umbel", "cup"],
  MOSSY = ["moss", "cushion"],
  BLOOMING = ["daisy", "spike", "cup", "cushion"],
  LEAFY = ["fern", "fern2"],
  SPECIES_DRAWN = ["shrub", "shrub2", "sage", "rosette", ...BUSH_SPECIES];
/** What a name in a cover list places: a family's drawings, and for a bush species its heights (if
 * its own) and colour (its index in BUSH_KINDS). A species with no drawing of its own yet is placed
 * as the old drawing it names (`stand`), at its own size and colour. */
const COVER_KIND = new Map<string, { slots: number[]; h?: [number, number]; species: number }>();
for (const [name, slots] of FAMILY) COVER_KIND.set(name, { slots, species: -1 });
BUSH_KINDS.forEach((b, i) => COVER_KIND.set(b.name, { slots: FAMILY.get(b.name) ?? FAMILY.get(b.stand)!, h: b.h, species: i }));
/** The tallest a cover name stands (m): a species its own, else its drawing's. */
const coverTallest = (name: string) => COVER_KIND.get(name)?.h?.[1] ?? FAMILY_H.get(name)!;
/** Flowers' companion colours: purple, blue, pink, red, orange. */
const COMPANIONS = ["#8a5ab8", "#5a78d0", "#d878a8", "#c84a3a", "#e08a3a"];
/** Heather's own colours (whatever the biome), one per plant: in bloom, rusty, dark. */
const HEATHER_HEX = ["#7a4a6a", "#8a5a78", "#6e4a3a", "#4f5236"];
/** How a rock sits in its biome, if the art says (art/palette.ts `rockColour`): the two colours a
 * rock of this bedrock is drawn in there (each rock one of them), or none for the bedrock's own. */
type RockColour = (
  bedrock: { name: string; hex: string; lithology: string },
  place: { biome: string; zone: number; grass: string; earth: string; ground: string },
) => [string, string] | undefined;
/** Rocks as they look in the sun at sprite size, by world2d ROCKS (the map colours are too dark or
 * too bright for that: coal, basalt, salt): each in two colours, a little darker and warmer the second. */
const ROCK_HEX = ["#6f6c76", "#a6918c", "#57545c", "#b2aa98", "#b6b09a", "#6c707c", "#b8956a", "#8c7e70", "#a4644a", "#c8a474", "#4c4846", "#968a7c", "#93979b", "#c8c4be", "#9a9182"];
if (ROCK_HEX.length !== ROCKS.length) throw new Error("a sprite colour for every rock");
// Plans by slot (filled from the packs): how each is drawn, and from what height in parts.
let PLANS: Plan[] = [],
  PART_BASE: number[] = [],
  PART_N: number[] = [];
/** The packs, as textures: atlases (material-and-shade, and colour), the table of what each slot shows at each height, the rows and columns tables, the parts, the palette. */
function buildSprites(packs: SlotPack[]): SpriteData {
  const nS = DEFS.length;
  packs.sort((a, b) => a.slot - b.slot);
  PLANS = [];
  SLOT_MASK = [];
  for (const pk of packs) {
    PLANS[pk.slot] = pk.plan;
    if (TREE_NAMES.includes(DEFS[pk.slot].name.split(" ")[0])) SLOT_MASK[pk.slot] = maskOf(pk);
  }
  // Palette: every ramp once; each kind of tree's leaves in 16 colours, one ramp after another.
  const rampRows: number[][][] = [],
    rampIds = new Map<string, number>(),
    addRamp = (r: number[][]) => {
      const key = r.map((c) => c.map((v) => Math.round(v * 255)).join(",")).join(";");
      let id = rampIds.get(key);
      if (id === undefined) {
        id = rampRows.length;
        rampRows.push(r);
        rampIds.set(key, id);
      }
      return id;
    },
    family = new Map<string, number>();
  const leafFamily = (name: string) => {
    let base = family.get(name);
    if (base !== undefined) return base;
    base = rampRows.length;
    // (Trees of a kind differ a little, as a stand does: half the hue and colourfulness they once
    // did, when a stand of one kind read as a scatter of kinds.)
    const R = mulberry(TREE_NAMES.indexOf(name) * 7919 + 3);
    for (let v = 0; v < 16; v++) {
      const dL = (R() - 0.5) * 0.09,
        dH = (R() - 0.5) * 0.2,
        ch = 0.9 + 0.18 * R();
      rampRows.push(spriteRamp(v === 0 ? hex(LEAF_HEX[name]) : shiftColor(hex(LEAF_HEX[name]), dL, dH, ch)));
    }
    family.set(name, base);
    return base;
  };
  const autumn0 = rampRows.length;
  for (const c of ["#c89a32", "#b8582c", "#a8b040"]) rampRows.push(spriteRamp(hex(c)));
  // Bushes by species: 16 shades of each one's leaf colour (BUSH_KINDS), one per plant.
  const speciesBase = rampRows.length;
  BUSH_KINDS.forEach((b, i) => {
    const R = mulberry(i * 7907 + 17);
    for (let v = 0; v < 16; v++) {
      const dL = (R() - 0.5) * 0.08,
        dH = (R() - 0.5) * 0.3,
        ch = 0.85 + 0.3 * R();
      rampRows.push(spriteRamp(v === 0 ? hex(b.leaf) : shiftColor(hex(b.leaf), dL, dH, ch)));
    }
  });
  // Colours each thing takes from where it is (spriteColour: a row added to its material's first):
  // rocks by the rock under them in the biome they lie in, two colours each (the art's rockColour,
  // if it gives one: how a rock sits in its biome; else the rock's own); grass and ferns by their biome.
  const rockBase = rampRows.length,
    // (Looked up by name, so the build does not warn while the art has none.)
    rockColour = (Object.assign({}, artPalette) as { rockColour?: RockColour }).rockColour;
  // (A rock's row is its info, 11 bits: render.ts FLAG_INFO.)
  if (BIOME_DEFS.length * ROCKS.length * 2 > 2048) throw new Error("too many rock colours for a sprite's info");
  BIOME_DEFS.forEach((look) =>
    ROCKS.forEach((rk, r) => {
      const own = ROCK_HEX[r],
        two = rockColour?.({ name: rk.name, hex: own, lithology: LITHOLOGY_OF_ROCK[rk.name] }, { biome: look.name, zone: look.zone, grass: look.grass, earth: look.earth, ground: look.ground });
      if (two) rampRows.push(spriteRamp(hex(two[0])), spriteRamp(hex(two[1])));
      else rampRows.push(spriteRamp(hex(own)), spriteRamp(shiftColor(hex(own), -0.04, 0.12, 1.15)));
    }),
  );
  const grassBase = rampRows.length;
  for (const b of BIOME_DEFS) rampRows.push(spriteRamp(hex(b.grass)));
  const leafBase = rampRows.length;
  for (const b of BIOME_DEFS) rampRows.push(spriteRamp(hex(b.leaf)));
  const heatherBase = rampRows.length;
  for (const c of HEATHER_HEX) rampRows.push(spriteRamp(hex(c)));
  // Flowers: 16 colours a biome, most its own bloom a little varied, some white, some yellow, some
  // a companion hue, so a meadow is mixed (each plant picks one by where it stands).
  const flowerBase = rampRows.length;
  BIOME_DEFS.forEach((b, i) => {
    const R = mulberry(i * 7717 + 5),
      own = hex(b.bloom),
      // A companion from flowers' own colours (a turned hue can come out teal), unlike its bloom.
      far = COMPANIONS.map(hex).filter((c) => Math.hypot(c[0] - own[0], c[1] - own[1], c[2] - own[2]) > 0.3),
      other = far[Math.floor(R() * far.length)] ?? hex(COMPANIONS[0]);
    for (let v = 0; v < 16; v++) {
      const c = v < 9 ? shiftColor(own, (R() - 0.5) * 0.08, (R() - 0.5) * 0.3, 0.9 + 0.25 * R()) : v < 11 ? shiftColor(hex("#ece6d8"), (R() - 0.5) * 0.04, 0, 1) : v < 13 ? shiftColor(hex("#e6c440"), (R() - 0.5) * 0.06, (R() - 0.5) * 0.2, 1) : shiftColor(other, (R() - 0.5) * 0.06, (R() - 0.5) * 0.2, 1);
      rampRows.push(spriteRamp(c));
    }
  });
  // Weathering on rocks: moss, lichen, snow.
  const weather0 = rampRows.length;
  for (const c of ["#5f7f38", "#b4ae7a", "#e8eef4"]) rampRows.push(spriteRamp(hex(c)));
  const mat = new Uint32Array(32 * nS);
  for (const pk of packs) {
    const kind = DEFS[pk.slot].name.split(" ")[0],
      tree = TREE_NAMES.includes(kind);
    let first = -1;
    for (const [m, r] of pk.ramps) {
      // Leaves: the tree's own colour (MAT_PER_PLANT), and broadleaves may turn for autumn
      // (MAT_TURNS; with MAT_WHOLE, all of it). Rocks, grass, bushes and ferns: the colour of their
      // place or species (MAT_PLACE: a row picked by the instance, see above). (The row is the low 24 bits.)
      const turns = TREE_KINDS.find((k) => k.name === kind)?.turns,
        id =
          tree && m === M.LEAF ? leafFamily(kind) | MAT_PER_PLANT | (turns ? MAT_TURNS : 0) | (turns === "whole" ? MAT_WHOLE : 0)
          : isRock(pk.slot) && m === M.ROCK ? rockBase | MAT_PLACE
          : GRASSY.includes(kind) && m === M.GRASS ? grassBase | MAT_PLACE
          : MOSSY.includes(kind) && m === M.LEAF ? grassBase | MAT_PLACE
          : BLOOMING.includes(kind) && m === M.FLOWER ? flowerBase | MAT_PLACE | MAT_PER_PLANT
          : SPECIES_DRAWN.includes(kind) && m === M.LEAF ? speciesBase | MAT_PLACE | MAT_PER_PLANT
          : LEAFY.includes(kind) && m === M.LEAF ? leafBase | MAT_PLACE
          : kind === "heather" && m === M.LEAF ? heatherBase | MAT_PLACE
          : addRamp(r);
      if (first < 0) first = id & MAT_ROW;
      mat[pk.slot * 32 + m] = id;
    }
    for (let m = 0; m < 32; m++) if (!pk.ramps.some(([q]) => q === m)) mat[pk.slot * 32 + m] = Math.max(0, first);
  }
  // (The palette is a texture PAL_RAMPS ramps across, as many rows as it takes: WebGL 2 promises
  // 2048 rows, so up to 16384 ramps.)
  const palH = Math.ceil(rampRows.length / PAL_RAMPS);
  if (palH > 2048) console.warn(`sprite palette: ${rampRows.length} ramps, over ${2048 * PAL_RAMPS}`);
  const pal = new Uint8Array(palH * PAL_RAMPS * 6 * 4);
  rampRows.forEach((r, i) => r.forEach((c, t) => pal.set([...c.map((v) => Math.round(v * 255)), 255], (((i / PAL_RAMPS) | 0) * PAL_RAMPS * 6 + (i % PAL_RAMPS) * 6 + t) * 4)));
  // Atlases: shelves 4096 wide, tallest first.
  type Item = { pic: { w: number; h: number; data: Uint8Array }; rgb: boolean; x: number; y: number };
  const items: Item[] = [],
    item = (pic: Item["pic"], rgb: boolean) => {
      const it = { pic, rgb, x: 0, y: 0 };
      items.push(it);
      return it;
    };
  const slotItems = packs.map((pk) => ({
    exact: pk.exact.map((q) => item(q, pk.plan.direct)),
    spans: pk.spans.map((sp) => item(sp.pic, pk.plan.direct)),
    parts: pk.parts.map((q) => item(q.pic, false)),
  }));
  const shelve = (list: Item[]) => {
    list.sort((a, b) => b.pic.h - a.pic.h);
    let x = 0,
      y = 0,
      rowH = 0;
    for (const it of list) {
      if (x + it.pic.w > 4096) {
        x = 0;
        y += rowH + 1;
        rowH = 0;
      }
      it.x = x;
      it.y = y;
      x += it.pic.w + 1;
      rowH = Math.max(rowH, it.pic.h);
    }
    return y + rowH + 1;
  };
  const idxItems = items.filter((i) => !i.rgb),
    rgbItems = items.filter((i) => i.rgb),
    idxH = shelve(idxItems),
    rgbH = shelve(rgbItems),
    idx = new Uint8Array(4096 * idxH * 2),
    rgb = new Uint8Array(4096 * rgbH * 4);
  for (const it of idxItems)
    for (let y = 0; y < it.pic.h; y++)
      for (let x = 0; x < it.pic.w; x++) {
        const s4 = (y * it.pic.w + x) * 4,
          d = ((it.y + y) * 4096 + it.x + x) * 2;
        if (!it.pic.data[s4 + 3]) continue;
        idx[d] = it.pic.data[s4];
        idx[d + 1] = it.pic.data[s4 + 1];
      }
  for (const it of rgbItems)
    for (let y = 0; y < it.pic.h; y++) rgb.set(it.pic.data.subarray(y * it.pic.w * 4, (y + 1) * it.pic.w * 4), ((it.y + y) * 4096 + it.x) * 4);
  // What each slot shows at each height; the rows and columns tables; the parts.
  const EW = (HMAX + 1) * 2,
    entry = new Uint32Array(EW * nS * 4),
    tab: number[] = [],
    ptab: number[] = [],
    meta: number[] = [],
    per: number[] = [],
    xy = (it: Item) => it.x | (it.y << 16),
    wh = (w: number, h: number) => w | (h << 16),
    anc = (ax: number, ay: number) => (ax + 32768) | ((ay + 32768) << 16);
  PART_BASE = [];
  PART_N = [];
  let nParts = 0;
  packs.forEach((pk, k) => {
    const si = slotItems[k],
      pl = pk.plan,
      e = (H: number, t: number) => (pk.slot * EW + H * 2 + t) * 4;
    entry[e(0, 0)] = pl.K;
    for (let H = 1; H <= pl.E && H <= pl.K; H++) {
      const q = pk.exact[H - 1],
        it = si.exact[H - 1];
      entry.set([xy(it), wh(q.w, q.h), wh(q.w, q.h), anc(q.ax, q.ay)], e(H, 0));
      entry.set([1 | ((pl.direct ? 1 : 0) << 4), 0, 0, 0], e(H, 1));
    }
    pk.spans.forEach((sp, q) => {
      const it = si.spans[q],
        rb = tab.length;
      for (const v of sp.rows) tab.push(v);
      const cb = tab.length;
      for (const v of sp.cols) tab.push(v);
      for (let H = sp.h0; H <= sp.h1; H++) {
        const o = (H - sp.h0) * 6;
        entry.set([xy(it), wh(sp.pic.w, sp.pic.h), wh(sp.per[o + 3], sp.per[o + 2]), anc(sp.per[o + 4], sp.per[o + 5])], e(H, 0));
        entry.set([2 | ((pl.direct ? 1 : 0) << 4), rb + sp.per[o], cb + sp.per[o + 1], 0], e(H, 1));
      }
    });
    PART_BASE[pk.slot] = nParts;
    PART_N[pk.slot] = pk.parts.length;
    if (pl.T > 0) for (let H = pl.T; H <= pl.K; H++) entry.set([3, 0, 0, 0], e(H, 1));
    pk.parts.forEach((q, i) => {
      const it = si.parts[i],
        rb = ptab.length;
      for (const v of q.rows) ptab.push(v);
      const cb = ptab.length;
      for (const v of q.cols) ptab.push(v);
      meta.push(xy(it), wh(q.pic.w, q.pic.h), anc(q.cx, q.cy), q.hMin, per.length / 4, q.cell, 0, 0);
      for (let h = q.hMin; h <= q.pic.h; h++) {
        const o = (h - q.hMin) * 5;
        per.push(rb + q.per[o], cb + q.per[o + 1], q.per[o + 2] | (q.per[o + 3] << 16), q.per[o + 4]);
      }
      nParts++;
    });
  });
  const wrap4096 = <T extends Uint8Array | Uint16Array | Uint32Array>(src: number[], ctor: new (n: number) => T, comps: number) => {
    const texels = src.length / comps,
      h = Math.max(1, Math.ceil(texels / 4096)),
      data = new ctor(4096 * h * comps);
    data.set(src as unknown as ArrayLike<number>);
    return { w: 4096, h, data };
  };
  return {
    idx: { w: 4096, h: idxH, data: idx },
    rgb: { w: 4096, h: rgbH, data: rgb },
    entry: { w: EW, h: nS, data: entry },
    tab: wrap4096(tab, Uint16Array, 1),
    ptab: wrap4096(ptab, Uint8Array, 1),
    mat: { w: 32, h: nS, data: mat },
    pal: { w: PAL_RAMPS * 6, h: palH, data: pal },
    meta: wrap4096(meta, Uint32Array, 4),
    per: wrap4096(per, Uint32Array, 4),
    autumn0,
    weather0,
  };
}

/**
 * The trees (or shrubs) in a list that could come near enough to be drawn in parts before the list is
 * next rebuilt: those within reach of the camera where it was then, with a margin for how far it
 * may move meanwhile. So a frame looks at a few hundred, not every sprite.
 */
function nearSubset(d: Float32Array, cx: number, cz: number, margin: number) {
  const out: number[] = [];
  for (let i = 0; i < d.length; i += 6) {
    const pl = PLANS[d[i + 4]];
    if (!pl || !pl.T) continue;
    const reach = (d[i + 3] * F) / (pl.T - 2) + margin,
      dx = d[i] - cx,
      dz = d[i + 2] - cz;
    if (dx * dx + dz * dz > reach * reach) continue;
    for (let k = 0; k < 6; k++) out.push(d[i + k]);
  }
  return Float32Array.from(out);
}
/** Trees and shrubs near enough this frame to be drawn in parts: grouped by slot, for one draw each. */
let partTrees = new Float32Array(4096 * 8);
let growthList: Sprites | null = null;
function partsFrame(c: Camera, lists: { data: Float32Array; near: number; far: number; fade?: number }[]): PartsFrame {
  const fx = Math.sin(c.yaw),
    fz = Math.cos(c.yaw),
    rx = Math.cos(c.yaw),
    rz = -Math.sin(c.yaw),
    tan = Math.tan(FOV / 2),
    bySlot = new Map<number, { l: number; i: number }[]>();
  lists.forEach((l, li) => {
    const d = l.data;
    for (let i = 0; i < d.length; i += 6) {
      const slot = d[i + 4],
        pl = PLANS[slot];
      if (!pl || !pl.T) continue;
      const ex = d[i] - c.x,
        ez = d[i + 2] - c.z,
        vz = ex * fx + ez * fz;
      if (vz < 1.5 || vz < l.near * 0.9 || vz > l.far) continue;
      const want = (d[i + 3] * F) / vz;
      if (want < pl.T - 2 || Math.abs(ex * rx + ez * rz) > vz * tan + d[i + 3]) continue;
      let b = bySlot.get(slot);
      if (!b) bySlot.set(slot, (b = []));
      b.push({ l: li, i });
    }
  });
  let n = 0;
  for (const b of bySlot.values()) n += b.length;
  if (partTrees.length < n * 8) partTrees = new Float32Array(Math.ceil((n * 8) / 32768) * 32768);
  const draws: PartsFrame["draws"] = [];
  let k = 0;
  for (const [slot, b] of bySlot) {
    const pl = PLANS[slot],
      l0 = lists[b[0].l];
    draws.push({ slot, partBase: PART_BASE[slot], nc: PART_N[slot], treeBase: k, count: b.length, K: pl.K, T: pl.T, near: l0.near, far: l0.far, fade: l0.fade });
    for (const { l, i } of b) {
      const d = lists[l].data;
      // (Last, which list and which of it: for checks, vista.idFrame.)
      partTrees.set([d[i], d[i + 1], d[i + 2], d[i + 3], slot, d[i + 5], l, i / 6], k * 8);
      k++;
    }
  }
  return { trees: partTrees.subarray(0, n * 8), draws };
}

/** Ground cover for one 32 m tile: what grows depends on the biome (its look: grass, flowers,
 * shrubs, boulders, scree) and on the ground (woods, rock, scree, shore, the road). */
/** Ground cover picks one thing in each spot with a chance of up to this, by the shares listed. */
const COVER_ROOM = 0.65,
  GRASSES = ["grass", "grass2", "dry grass", "tallgrass", "sedge", "moss"];
/** Which kinds of flower grow in each climate, and in what shares. */
function flowerForms(zone: number): [string, number][] {
  if (zone === ZONE.ALPINE || zone === ZONE.TUNDRA) return [["cushion", 0.45], ["daisy", 0.35], ["spike", 0.2]];
  if (zone === ZONE.BOREAL) return [["spike", 0.4], ["daisy", 0.3], ["umbel", 0.3]];
  if (zone === ZONE.OCEANIC || zone === ZONE.CONTINENTAL) return [["daisy", 0.35], ["umbel", 0.25], ["spike", 0.2], ["cup", 0.2]];
  if (zone === ZONE.MEDITERRANEAN || zone === ZONE.STEPPE) return [["cup", 0.4], ["spike", 0.35], ["daisy", 0.25]];
  if (zone === ZONE.SAVANNA || zone === ZONE.DESERT) return [["cup", 0.45], ["daisy", 0.55]];
  if (zone === ZONE.MONSOON || zone === ZONE.RAINFOREST) return [["spike", 0.4], ["cup", 0.3], ["daisy", 0.3]];
  return [["daisy", 0.5], ["cup", 0.5]];
}
/** How tall a biome's tall grass stands (its `tall`: 1, turf, to 9, head-high), as a factor. */
const TALL_SCALE = BIOME_DEFS.map((b) => (b.tall >= 8 ? 1.7 : b.tall >= 6 ? 1.3 : b.tall >= 5 ? 1 : 0.8));
const coverLists = new Map<number, [string, number][]>();
// (Rocks by family: each placed rock one of the family's drawings, as they come. All but erratics
// only where rockPatch lets them: these are their shares in a patch's core.)
const ON_ROCK: [string, number][] = [["stone", 0.02], ["rubble", 0.007], ["slab", 0.003], ["boulder", 0.003], ["outcrop", 0.001]],
  ON_SCREE: [string, number][] = [["stone", 0.055], ["rubble", 0.02], ["slab", 0.01], ["boulder", 0.009], ["erratic", 0.001]],
  ON_SHORE: [string, number][] = [["stone", 0.075], ["rubble", 0.02], ["slab", 0.008], ["boulder", 0.0035]],
  ON_SNOW: [string, number][] = [["stone", 0.005], ["boulder", 0.0015]];
/** Rocks lie in patches with open ground between, about a third of the land and thickest in a fifth
 * of it (rockPatch: how far into one, 0 to 1); on scree and bare rock thinly between them too, and
 * in a stony biome (a scree slope, bare peaks, rocky desert) all but thickly; erratics lie alone
 * anywhere. (Scattered evenly at their old shares they were a third of all that showed in a view,
 * more than the grass on a grass steppe, and mostly specks of a few pixels: noise. Patched alike
 * everywhere, a scree slope went bare.) */
const ROCK_PATCHED = new Set(["stone", "rubble", "slab", "boulder", "outcrop"]),
  rockPatch = (x: number, z: number) => smooth(0.55, 0.75, vnoise(x / 70, z / 70, 61) * 0.75 + vnoise(x / 20, z / 20, 62) * 0.25),
  rockFloor = (b: number, kind: number) => (kind !== KIND.SCREE && kind !== KIND.ROCK ? 0 : BIOME_DEFS[b].scree >= 1 ? 0.7 : 0.3);
/** Big rocks lie only where the ground is under about 37 degrees (its rise over 4 m each way): drawn
 * upright on a level foot, on steeper ground one stood on air where the land fell away behind it, or
 * its foot showed as a straight cut across the slope (BUGS.md). Stones and rubble lie anywhere. */
const BIG_ROCK = new Set(["slab", "boulder", "outcrop", "erratic"]),
  tooSteep = (x: number, z: number) => Math.hypot(surfaceAt(x + 2, z) - surfaceAt(x - 2, z), surfaceAt(x, z + 2) - surfaceAt(x, z - 2)) / 4 > 0.75;
/** Bushes, flowers and ferns grow in drifts, each kind in its own, tens of metres across, with
 * thinner ground between (`floor`: what is left there of what would grow); so each species holds
 * its own patches and the ground between is open. (Scattered evenly, every view was the same mix
 * at the same spacing: noise, and same-y.) */
const FLOWER_FORMS = new Set(["cushion", "daisy", "spike", "umbel", "cup"]),
  gatherSeeds = new Map<string, { seed: number; floor: number } | null>();
function gatherOf(name: string) {
  let g = gatherSeeds.get(name);
  if (g !== undefined) return g;
  const ck = COVER_KIND.get(name),
    seed = 70 + ([...(name === "fern2" ? "fern" : name)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 977) * 2;
  g = FLOWER_FORMS.has(name) ? { seed, floor: 0.05 } : name === "fern" || name === "fern2" ? { seed, floor: 0.15 } : (ck && ck.species >= 0) || name === "heather" ? { seed, floor: 0.12 } : null;
  gatherSeeds.set(name, g);
  return g;
}
const drift = (x: number, z: number, seed: number) => smooth(0.45, 0.7, vnoise(x / 40, z / 40, seed) * 0.7 + vnoise(x / 11, z / 11, seed + 1) * 0.3);
function coverFor(b: number, kind: number): [string, number][] {
  if (kind === KIND.ROCK) return ON_ROCK;
  if (kind === KIND.SCREE) return ON_SCREE;
  if (kind === KIND.SHORE && BIOME_DEFS[b].reeds < 0.3) return ON_SHORE;
  if (kind === KIND.SNOW) return ON_SNOW;
  const key = b * 32 + kind;
  let list = coverLists.get(key);
  if (list) return list;
  const look = BIOME_DEFS[b],
    dry = look.zone === ZONE.STEPPE || look.zone === ZONE.DESERT || look.zone === ZONE.SAVANNA || look.zone === ZONE.MEDITERRANEAN,
    woods = kind === KIND.FOREST || kind === KIND.CONIFER,
    moist = look.ground === "moss" || look.zone === ZONE.OCEANIC || look.zone === ZONE.RAINFOREST || look.zone === ZONE.MONSOON,
    cold = look.zone === ZONE.TUNDRA || look.zone === ZONE.ALPINE;
  list = [];
  // Reed beds along the water where the biome has reeds.
  if (kind === KIND.SHORE) {
    list.push(["reed", 0.14 * look.reeds], ["sedge", 0.12], ["grass2", 0.08], ["stone", 0.04]);
    coverLists.set(key, list);
    return list;
  }
  // Grass: short tufts, and where the biome's grass grows tall, tall grass with seed heads.
  const tufts = Math.min(0.5, look.tufts * (woods ? 0.25 : 0.55)),
    tallShare = look.tall >= 5 ? 0.65 : look.tall >= 3 ? 0.2 : 0,
    short = tufts * (1 - tallShare);
  if (tufts > 0) {
    list.push(dry ? ["dry grass", short * 0.75] : ["grass", short * 0.6], dry ? ["grass2", short * 0.25] : ["grass2", short * 0.4]);
    if (tallShare) list.push(["tallgrass", tufts * tallShare]);
  }
  // Cold or wet ground: sedges and moss.
  if (cold || look.ground === "moss") list.push(["sedge", 0.03 + tufts * 0.12], ["moss", look.ground === "moss" ? 0.06 : 0.02]);
  if (woods && moist) list.push(["fern", 0.1], ["fern2", 0.06], ["moss", 0.03]);
  // Reeds at the water (above); out in the open only in marshes and bogs.
  if (look.reeds > 0) list.push(["sedge", look.reeds * 0.06]);
  if (look.reeds >= 0.6) list.push(["reed", look.reeds * 0.012]);
  // Flowers of the kinds the climate has, coloured by the biome's bloom.
  // (In drifts, twice as thick as they grew evenly, and as many in all: drift.)
  if (look.flowers > 0) for (const [name, share] of flowerForms(look.zone)) list.push([name, Math.min(0.3, look.flowers * 3) * share]);
  // Bushes of the species the biome grows (BUSHES_OF; else what biomes.ts names, a plain "bush"
  // being its zone's), in its proportions.
  if (look.shrubs > 0) {
    const all = Math.min(0.12, look.shrubs * 0.35) + Math.min(0.06, look.shrubs * 0.15),
      kinds = (BUSHES_OF[look.name] ?? look.bushes).split(",").map((e) => e.trim().split(" ")).filter((e) => e[0]),
      sum = kinds.reduce((a, e) => a + Number(e[1] ?? 1), 0) || 1;
    for (const [name, w] of kinds) {
      const d = (all * Number(w ?? 1)) / sum,
        sp = name === "bush" ? BUSH_OF_ZONE[look.zone] : name;
      if (name === "fern") list.push(["fern", d * 0.6], ["fern2", d * 0.4]);
      else if (sp && COVER_KIND.has(sp)) list.push([sp, d]);
    }
  }
  // Cacti, of the kinds the biome names (sparse where it gives no number): only where it names its
  // own (every biome inherits "saguaro 1", which is no reason for saguaros among baobabs).
  if (look.cacti > 0 || (look.cactusKinds && look.cactusKinds !== "saguaro 1")) {
    const kinds = look.cactusKinds.split(",").map((e) => e.trim().split(" ")).filter((e) => e[0]),
      sum = kinds.reduce((a, e) => a + Number(e[e.length - 1] ?? 1), 0) || 1,
      all = (look.cacti || 0.003) * 1.5;
    // ("prickly pear 1": the name's words run together, as the drawing is named.)
    for (const e of kinds) {
      const fam = e.slice(0, -1).join("");
      if (FAMILY.has(fam)) list.push([fam, (all * Number(e[e.length - 1] ?? 1)) / sum]);
    }
  }
  // Boulders, with now and then a slab, a lone big erratic, or a crag (fewer in woods); stones where
  // the biome is stony (more than the scree every biome has unless it says otherwise) or sandy.
  if (look.boulders > 0)
    list.push(
      ["boulder", Math.min(0.012, look.boulders * 1.2)],
      ["slab", Math.min(0.004, look.boulders * 0.4)],
      ["erratic", Math.min(0.001, look.boulders * 0.1)],
      ["outcrop", woods ? 0 : Math.min(0.0008, look.boulders * 0.08)],
    );
  if (look.scree >= 0.8 || kind === KIND.SAND) list.push(["stone", 0.0075 * look.scree + (kind === KIND.SAND ? 0.005 : 0)], ["rubble", 0.002 * look.scree]);
  // The shares must leave room under COVER_ROOM (coverTile picks down the list from a number below
  // it, so what comes last would never be picked): too much, and the grasses give way.
  const sum = (l: [string, number][]) => l.reduce((a, [, d]) => a + d, 0),
    grassy = list.filter(([n]) => GRASSES.includes(n)),
    others = sum(list) - sum(grassy);
  if (sum(list) > COVER_ROOM * 0.95) {
    const f = Math.max(0.2, (COVER_ROOM * 0.95 - others) / Math.max(1e-6, sum(grassy)));
    list = list.map(([n, d]) => [n, GRASSES.includes(n) ? d * f : d]);
  }
  coverLists.set(key, list);
  return list;
}
const COVER_PATH: [string, number][] = [["stone", 0.01]];
/** The bush a zone grows where a biome not in BUSHES_OF names just "bush". */
const BUSH_OF_ZONE: Record<number, string> = {
  [ZONE.TUNDRA]: "dwarf-birch",
  [ZONE.BOREAL]: "bilberry",
  [ZONE.ALPINE]: "mountain-pine",
  [ZONE.OCEANIC]: "hazel",
  [ZONE.CONTINENTAL]: "hawthorn",
  [ZONE.MEDITERRANEAN]: "mastic",
  [ZONE.STEPPE]: "rabbitbrush",
  [ZONE.DESERT]: "creosote",
  [ZONE.SAVANNA]: "thornbush",
  [ZONE.MONSOON]: "lantana",
  [ZONE.RAINFOREST]: "aroid",
};
/** Weathering on rocks (render.ts spriteColour: 1 moss, 2 lichen, 3 snow, and how much, 0..3, in
 * the bits above) by the climate and the ground: moss in wet woods, lichen where it is cold or by
 * the sea, snow on snow; bare in dry lands. (Snow only where the ground is drawn as snow: in a
 * snowy land, rocks on its bare scree and slopes stood white-capped on brown ground.) */
function weatherFor(b: number, kind: number) {
  const look = BIOME_DEFS[b],
    z = look.zone,
    woods = kind === KIND.FOREST || kind === KIND.CONIFER;
  if (kind === KIND.SNOW) return 3 | (3 << 2);
  if (look.ground === "snow" || z === ZONE.ICE) return 2 | (2 << 2);
  if (z === ZONE.RAINFOREST || z === ZONE.MONSOON || z === ZONE.OCEANIC) return 1 | ((woods ? 3 : 2) << 2);
  if (z === ZONE.BOREAL || z === ZONE.CONTINENTAL) return woods || look.ground === "moss" ? 1 | (2 << 2) : 2 | (1 << 2);
  if (z === ZONE.TUNDRA || z === ZONE.ALPINE) return 2 | (2 << 2);
  if (kind === KIND.SHORE) return 2 | (1 << 2);
  return 0;
}
const COVER_FAR = 1400;
/** Where the party walks with no path drawn: what grows there, but nothing that would hide them. */
const lowLists = new Map<[string, number][], [string, number][]>();
const lowCover = (list: [string, number][]) => {
  let low = lowLists.get(list);
  if (!low) lowLists.set(list, (low = list.filter(([name]) => coverTallest(name) < 0.6)));
  return low;
};
const TILE = 32;
/** Beyond this, a tile holds only what stands at least FAR_COVER_H tall (each thing by its own
 * height), and a third of its tall grass: the rest is a pixel or two there, and fades out with
 * distance before it is reached (render.ts NEAR_ONLY_FADE), so tiles turning near or far add or
 * drop nothing to be seen. */
const NEAR_COVER = 560,
  FAR_COVER_H = 0.95;
/** What the ground is on an 8 m lattice over a tile outside the fine grid (from the land itself):
 * kind and biome (255 for water) per lattice point. */
function latticeKinds(tx: number, tz: number) {
  const out = new Uint8Array(32);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) {
      const x = tx * TILE + (i + 0.5) * 8,
        z = tz * TILE + (j + 0.5) * 8,
        h = ground(x, z),
        o = (j * 4 + i) * 2;
      if (G.level > h) {
        out[o + 1] = 255;
        continue;
      }
      const g = inside(1, x, z) ? 1 : 2,
        slope = Math.hypot(heightIn(g, x + 8, z) - heightIn(g, x - 8, z), heightIn(g, x, z + 8) - heightIn(g, x, z - 8)) / 16,
        b = biomeAt(x, z);
      out[o] = groundKind(x, z, h, slope, b)[0];
      out[o + 1] = b;
    }
  return out;
}
/** Ground cover for one 32 m tile: what grows depends on the biome (its look: grass, flowers,
 * shrubs, boulders, scree) and on the ground (woods, rock, scree, shore, the walked line). A far
 * tile is the same tile with only its taller things, so a tile coming nearer only adds what was too
 * small to see. */
function coverTile(tx: number, tz: number, far: boolean, names?: Set<string>): Float32Array {
  const out: number[] = [],
    R = mulberry(tx * 92821 + tz * 68917 + 7),
    n = Math.round(TILE * TILE * 0.65);
  let lat: Uint8Array | null = null;
  for (let k = 0; k < n; k++) {
    const x = tx * TILE + R() * TILE,
      z = tz * TILE + R() * TILE;
    let b: number,
      kd: number,
      rd = 99,
      y: number;
    if (inside(0, x, z)) {
      const ri = Math.round((z - FINE.z0) / FINE.cell) * FINE.n + Math.round((x - FINE.x0) / FINE.cell);
      rd = FINE_R[ri] / 20;
      b = FINE_B[ri];
      kd = FINE_K[ri];
      y = heightIn(0, x, z);
      // What grows here comes from the biome up to 30 m to one side (mostly within 15 m), so two
      // biomes' plants mix over 60 m where they meet (taken where each stood, one stopped and the
      // other began along a line; mixed over 20 m, from a low camera it still read as one).
      const qx = Math.floor(x * 64),
        qz = Math.floor(z * 64),
        bx = x + (hash2(qx, qz, 51) + hash2(qx, qz, 52) - 1) * 30,
        bz = z + (hash2(qx, qz, 53) + hash2(qx, qz, 54) - 1) * 30;
      if (inside(0, bx, bz)) {
        const bj = FINE_B[Math.round((bz - FINE.z0) / FINE.cell) * FINE.n + Math.round((bx - FINE.x0) / FINE.cell)];
        if (bj !== 255 && b !== 255) b = bj;
      }
    } else {
      lat ??= latticeKinds(tx, tz);
      const li = Math.min(3, Math.floor((z - tz * TILE) / 8)) * 4 + Math.min(3, Math.floor((x - tx * TILE) / 8));
      kd = lat[li * 2];
      b = lat[li * 2 + 1];
      y = surfaceAt(x, z);
    }
    if (b === 255) continue;
    const here = coverFor(b, kd),
      list = rd < 2.1 ? (opt.path ? COVER_PATH : lowCover(here)) : here;
    let r = R() * COVER_ROOM;
    for (const [name, d] of list) {
      if ((r -= d) < 0) {
        // (Out of a patch, no rock: nothing grows in its place.)
        if (ROCK_PATCHED.has(name)) {
          const fl = rockFloor(b, kd);
          if (hash2(Math.floor(x * 64), Math.floor(z * 64), 63) >= fl + (1 - fl) * rockPatch(x, z)) break;
        }
        if (BIG_ROCK.has(name) && tooSteep(x, z)) break;
        // (Out of its drift, a bush, flower or fern only now and then.)
        const gather = gatherOf(name);
        if (gather && hash2(Math.floor(x * 64), Math.floor(z * 64), 64) >= gather.floor + (1 - gather.floor) * drift(x, z, gather.seed)) break;
        // Which drawing, how big, and its colour and weathering: a rock of the rock under it (its
        // shapes, if the art has drawn them for that rock, and its colours there, one of two),
        // moss or lichen on some; a bush its species' size and colour; a plant its biome's colour.
        // (As many numbers drawn whatever it is, near or far, so a far tile is the near one thinned.)
        const ck = COVER_KIND.get(name)!,
          pick = R(),
          sz = R(),
          jit = R(),
          shade = R() < 0.5 ? 1 : 0,
          bare = R(),
          less = R() < 0.5 ? 1 : 0,
          bed = SLOT_ROCK[ck.slots[0]] ? rockAt(x, z, jit) : -1,
          fam = bed >= 0 ? (FAMILY.get(`${SLOT_KIND[ck.slots[0]]}-${LITHOLOGY_OF_ROCK[ROCKS[bed].name]}`) ?? ck.slots) : ck.slots,
          slot = fam[Math.min(fam.length - 1, Math.floor(pick * fam.length))],
          rock = bed >= 0,
          kind = SLOT_KIND[slot],
          hgt = ck.h ? ck.h[0] + (ck.h[1] - ck.h[0]) * sz : DEFS[slot].worldH * (rock ? 0.6 + 0.8 * sz : 0.75 + 0.5 * sz) * (kind === "tallgrass" ? TALL_SCALE[b] : 1),
          // (Far off, grasses are a pixel or two of texture: a third of them is as good as all.)
          thin = (kind === "tallgrass" || kind === "reed") && R() > 0.34;
        let info = b,
          weather = 0;
        if (ck.species >= 0) info = ck.species;
        else if (kind === "heather") info = Math.floor(jit * HEATHER_HEX.length);
        else if (rock) {
          // (Snow on every rock where there is snow; moss or lichen on three in four.)
          const w = weatherFor(b, kd);
          weather = w && ((w & 3) === 3 || bare > 0.25) ? (w & 3) | (Math.max(0, (w >> 2) - less) << 2) : 0;
          info = (b * ROCKS.length + bed) * 2 + shade;
        }
        // What only near tiles hold is marked, and fades out before NEAR_COVER (render.ts), so a
        // tile turning far (or near) as the camera moves never drops (or adds) a speck.
        const nearOnly = hgt < FAR_COVER_H || thin;
        if (!far || !nearOnly) out.push(x, y - 0.05, z, hgt, slot, 2 | (info << FLAG_INFO) | (nearOnly ? FLAG_NEAR_ONLY : 0) | (weather << FLAG_WEATHER));
        names?.add(name);
        break;
      }
    }
  }
  return Float32Array.from(out);
}
/** Tiles made, near and far kinds (kept a while after they leave the view, so turning back is free),
 * and which were made from the fine grid. */
const coverCache = new Map<number, Float32Array>(),
  coverFine = new Set<number>();
/** Is a cover tile made wholly from the fine grid: every point of it, and the biomes it borrows
 * from up to 30 m off (see coverTile)? (A tile across the grid's edge, judged by its middle, was
 * taken as made from it and never made again; the next grid made it otherwise, and as it turned
 * near or far the rocks on it came and went.) */
const tileFine = (tx: number, tz: number) => inside(0, tx * TILE - 30, tz * TILE - 30) && inside(0, tx * TILE + TILE + 30, tz * TILE + TILE + 30);
let coverKey = "";
/** Is a disc (centre x, z, radius r) at all in view of a camera at (cx, cz) facing yaw, within far
 * (and `spare` radians to either side, for the camera turning on)? */
function inView(x: number, z: number, r: number, cx: number, cz: number, yaw: number, far: number, spare = 0.15) {
  const ex = x - cx,
    ez = z - cz,
    d = ex * Math.sin(yaw) + ez * Math.cos(yaw),
    l = ex * Math.cos(yaw) - ez * Math.sin(yaw);
  return d > -r && d < far + r && Math.abs(l) < Math.max(0, d) * Math.tan(FOV / 2 + spare) + r * 1.5;
}

// Trees, kept by 128 m buckets so a frame hands the GPU only those in view. Beyond about 1.2 km
// they fade out (into the canopy the ground draws for woods), so they are only ever needed inside
// the fine grid, which reaches further than that wherever the party is.
const TREE_FAR = 1450;
const TBK = 128,
  TNB = Math.ceil((FINE.n * FINE.cell) / TBK);
let treeAll = new Float32Array(0),
  treeStart = new Int32Array(TNB * TNB + 1),
  treeOut = new Float32Array(0),
  lastCull = { x: 1e9, z: 0, yaw: 0 };
function bucketTrees(t: Float32Array) {
  const n = t.length / 6,
    count = new Int32Array(TNB * TNB + 1),
    bk = (i: number) =>
      Math.min(TNB - 1, Math.max(0, Math.floor((t[i * 6 + 2] - FINE.z0) / TBK))) * TNB + Math.min(TNB - 1, Math.max(0, Math.floor((t[i * 6] - FINE.x0) / TBK)));
  for (let i = 0; i < n; i++) count[bk(i) + 1]++;
  for (let b = 0; b < TNB * TNB; b++) count[b + 1] += count[b];
  treeStart = count.slice();
  treeAll = new Float32Array(t.length);
  treeOut = new Float32Array(t.length);
  const fill = count.slice();
  for (let i = 0; i < n; i++) treeAll.set(t.subarray(i * 6, i * 6 + 6), fill[bk(i)]++ * 6);
}
function cullTrees(c: Camera) {
  let dy = c.yaw - lastCull.yaw;
  while (dy > Math.PI) dy -= 2 * Math.PI;
  while (dy < -Math.PI) dy += 2 * Math.PI;
  if (Math.hypot(c.x - lastCull.x, c.z - lastCull.z) < 15 && Math.abs(dy) < 0.05) return null;
  if (!treeAll.length) return new Float32Array(0);
  lastCull = { x: c.x, z: c.z, yaw: c.yaw };
  let n = 0;
  for (let bz = 0; bz < TNB; bz++)
    for (let bx = 0; bx < TNB; bx++) {
      const b = bz * TNB + bx,
        a0 = treeStart[b],
        a1 = treeStart[b + 1];
      if (a0 === a1 || !inView(FINE.x0 + bx * TBK + TBK / 2, FINE.z0 + bz * TBK + TBK / 2, TBK * 0.75, c.x, c.z, c.yaw, TREE_FAR)) continue;
      treeOut.set(treeAll.subarray(a0 * 6, a1 * 6), n);
      n += (a1 - a0) * 6;
    }
  return treeOut.subarray(0, n);
}
/** The tiles the view needs (once the camera crosses into another tile, or turns), made nearest
 * first, a few at a time (2 ms a frame). The list drawn is made again once every tile within
 * NEAR_COVER is ready (a far tile not made yet left out until it is: everything there is a pixel or
 * so), and again once they all are. A tile to be made again (coverStale) is drawn as it was until it
 * is. The first time, and after travelling somewhere new, all at once. */
/** The ground cover as last handed to the GPU (a view of the buffer it is made in, which stands
 * until the next list is made; for checks). */
let lastCover = new Float32Array(0);
let keepDrawn = false,
  drawnCover = new Float32Array(0);
let coverNeed: { tx: number; tz: number; far: boolean; k: number; d: number }[] | null = null,
  coverNearDone = false,
  coverHave = false,
  coverBuf = new Float32Array(0);
const coverStale = new Set<number>();
/** The tiles the view needs (as coverNeed, kept once they are all made; for checks). */
let coverNeedAll: { tx: number; tz: number; far: boolean }[] | null = null;
/** The cover near enough (150 m) to hold anything drawn in parts, from the last list made. */
let coverNear = new Float32Array(0);
function coverAround(x: number, z: number, yaw: number) {
  // Out to where even a shrub is down to a pixel or so and has faded by its size, so nothing pops in.
  const key = `${Math.floor(x / TILE)},${Math.floor(z / TILE)},${Math.round(yaw * 8)}`;
  if (key !== coverKey) {
    coverKey = key;
    // Every tile in view out to COVER_FAR (a square round a point ahead, not turning with the
    // view, left the far corners out at a slant: far rocks came and went at the frame's sides),
    // from anywhere in the camera's tile (seen from a point behind it: moving sideways, tiles by
    // the frame's edge came into view before the camera crossed into another tile and they were
    // made), and with room to turn a good way, so a tile is made before it comes into the frame.
    const SPARE = 0.2,
      back = (TILE * 1.5) / Math.sin(FOV / 2 + SPARE),
      ax = x - Math.sin(yaw) * back,
      az = z - Math.cos(yaw) * back,
      RAD = (COVER_FAR + TILE) / Math.cos(FOV / 2 + SPARE) + TILE,
      t0x = Math.floor((x - RAD) / TILE),
      t1x = Math.floor((x + RAD) / TILE),
      t0z = Math.floor((z - RAD) / TILE),
      t1z = Math.floor((z + RAD) / TILE);
    coverNeed = [];
    for (let tz = t0z; tz <= t1z; tz++)
      for (let tx = t0x; tx <= t1x; tx++) {
        const mx = tx * TILE + TILE / 2,
          mz = tz * TILE + TILE / 2;
        if (!inView(mx, mz, TILE, ax, az, yaw, COVER_FAR + TILE + back, SPARE)) continue;
        // Near or far by the tile's nearest point (and a tile's width to spare as the camera moves on).
        const far = Math.hypot(mx - x, mz - z) - TILE > NEAR_COVER;
        coverNeed.push({ tx, tz, far, k: (tz * 100000 + tx) * 2 + (far ? 1 : 0), d: Math.hypot(mx - x, mz - z) });
      }
    coverNeed.sort((a, b) => a.d - b.d);
    coverNeedAll = coverNeed;
    coverNearDone = false;
  }
  if (!coverNeed) return null;
  // (A few milliseconds a frame; more at speed, where many tiles come into view each frame.)
  const t0 = performance.now(),
    budget = Math.min(16, 2 + speed * 0.15);
  // (A tile turning near or far is drawn as it was, the other way, until it is made again: the
  // near tile is the far one with only what fades out before NEAR_COVER added, so either shows the
  // same there; dropped meanwhile, everything on it went for a few frames, and came back.)
  const other = (t: { k: number; far: boolean }) => (t.far ? t.k - 1 : t.k + 1);
  let waiting: (typeof coverNeed)[0] | null = null,
    missing: (typeof coverNeed)[0] | null = null;
  for (const t of coverNeed)
    if (!coverCache.has(t.k) || coverStale.has(t.k)) {
      if (coverHave && performance.now() - t0 > budget) {
        waiting ??= t;
        if (!coverCache.has(t.k) && !coverCache.has(other(t))) {
          missing = t;
          break;
        }
        continue;
      }
      coverCache.set(t.k, coverTile(t.tx, t.tz, t.far));
      coverStale.delete(t.k);
      if (tileFine(t.tx, t.tz)) coverFine.add(t.k);
      else coverFine.delete(t.k);
    }
  // Not all made: draw what there is once everything near is, one way or the other (and not again
  // until all is).
  if (waiting && (coverNearDone || (missing && missing.d - TILE < NEAR_COVER))) return null;
  if (waiting) coverNearDone = true;
  const tileOf = (t: { k: number; far: boolean }) => coverCache.get(t.k) ?? coverCache.get(other(t));
  let n = 0,
    nn = 0;
  for (const t of coverNeed) {
    const p = tileOf(t);
    if (!p) continue;
    // (Kept as the most recently used.)
    const k = coverCache.has(t.k) ? t.k : other(t);
    coverCache.delete(k);
    coverCache.set(k, p);
    n += p.length;
    if (t.d < 150) nn += p.length;
  }
  // One buffer, reused (grown when it must be): the list is a view of its start.
  if (coverBuf.length < n) coverBuf = new Float32Array(Math.ceil((n * 1.25) / 6) * 6);
  const near = new Float32Array(nn);
  n = 0;
  nn = 0;
  for (const t of coverNeed) {
    const p = tileOf(t);
    if (!p) continue;
    coverBuf.set(p, n);
    n += p.length;
    if (t.d < 150) {
      near.set(p, nn);
      nn += p.length;
    }
  }
  if (!waiting) coverNeed = null;
  coverHave = true;
  coverNear = near;
  // Forget the longest unused beyond a few thousand tiles.
  if (coverCache.size > 6000)
    for (const k of coverCache.keys())
      if (coverCache.size > 4500) coverCache.delete(k), coverStale.delete(k);
      else break;
  return coverBuf.subarray(0, n);
}

/** The party (and its marker), this frame. */
function actors(c: Camera) {
  const out: number[] = [],
    fx = Math.sin(c.yaw),
    fz = Math.cos(c.yaw),
    rx = Math.cos(c.yaw),
    rz = -Math.sin(c.yaw);
  const facing = (hx: number, hz: number) => {
    const lat = hx * rx + hz * rz,
      dep = hx * fx + hz * fz;
    if (Math.abs(dep) > 1.3 * Math.abs(lat)) return { f: dep > 0 ? 2 : 1, mirror: 0 };
    return { f: 0, mirror: lat < 0 ? 1 : 0 };
  };
  for (let m = 3; m >= 0; m--) {
    const sm = Math.max(0, s - m * 2.8),
      p = routeAt(sm),
      fc = facing(p.hx, p.hz),
      frame = Math.floor((walked - m * 2.8) / 0.6) & 3;
    out.push(p.x, partyY(sm), p.z, 1.75, SLOTS.get(`person ${m} ${fc.f} ${frame}`)!, fc.mirror);
  }
  if (opt.marker) {
    const p = routeAt(s);
    out.push(p.x, partyY(s) + 2.4, p.z, 1, SLOTS.get("marker")!, 4);
  }
  return Float32Array.from(out);
}

// ---- Clouds: a band of pixel-art cumulus all round the sky --------------------------------------
function buildClouds() {
  const W = Math.round(2 * Math.PI * F),
    H = Math.round(0.36 * F),
    data = new Uint8Array(W * H * 4),
    R = mulberry(99);
  const put = (x: number, y: number, c: number[]) => {
    const xx = ((x % W) + W) % W;
    if (y < 0 || y >= H) return;
    const o = (y * W + xx) * 4;
    data.set([c[0], c[1], c[2], 255], o);
  };
  for (let k = 0; k < 70; k++) {
    const e = 0.015 + 0.25 * R() ** 1.6,
      size = (0.35 + 0.7 * R()) * (10 + e * 170),
      cx = R() * W,
      base = Math.round(e * F),
      puffs = 3 + Math.floor(R() * 5),
      list: { x: number; y: number; r: number }[] = [];
    for (let p = 0; p < puffs; p++) {
      const u = puffs === 1 ? 0 : p / (puffs - 1) - 0.5,
        r = size * (0.22 + 0.2 * (1 - Math.abs(u) * 1.6) + 0.08 * R());
      list.push({ x: cx + u * size * 1.4, y: base + r * (0.55 + 0.3 * R()), r });
    }
    const x0 = Math.floor(cx - size * 1.2),
      x1 = Math.ceil(cx + size * 1.2),
      y1 = Math.ceil(base + size * 1.2);
    for (let y = base; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        let best = 1e9,
          bp = list[0];
        for (const p of list) {
          const d = Math.hypot(x - p.x, y - p.y) / p.r;
          if (d < best) {
            best = d;
            bp = p;
          }
        }
        if (best > 1) continue;
        // Lit from above left; flat, shadowed bases (rows count up from the horizon).
        const nx = (x - bp.x) / bp.r,
          ny = (y - bp.y) / bp.r,
          lit = -0.5 * nx + 0.8 * ny,
          low = y - base < Math.max(1, size * 0.08);
        const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5],
          v = lit + (BAY[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 0.25,
          c = low ? [198, 208, 224] : v > 0.45 ? [250, 250, 246] : v > 0.05 ? [236, 239, 244] : v > -0.35 ? [220, 227, 238] : [204, 213, 229];
        put(x, y, c);
      }
  }
  return { W, H, data };
}

// ---- The page ------------------------------------------------------------------------------------
const view = $("view") as HTMLCanvasElement,
  area = $("viewarea");
let renderer: Renderer;
try {
  renderer = new Renderer(view);
} catch (err) {
  $("loading").textContent = `This needs WebGL2, which isn't available here (${(err as Error).message.split("\n")[0]}).`;
  throw err;
}
function layout() {
  redraw = true;
  const r = area.getBoundingClientRect(),
    aspect = ART_W / ART_H;
  let w = r.width,
    h = w / aspect;
  if (h > r.height) {
    h = r.height;
    w = h * aspect;
  }
  w = Math.max(100, Math.floor(w));
  h = Math.max(65, Math.floor(h));
  view.style.width = `${w}px`;
  view.style.height = `${h}px`;
  const dpr = window.devicePixelRatio || 1;
  view.width = Math.round(w * dpr);
  view.height = Math.round(h * dpr);
  // The map: as big as the side panel has room for beside everything else in it (at most its width).
  const m = $("map") as HTMLCanvasElement,
    side = m.parentElement!;
  if (getComputedStyle(side).flexDirection === "column") {
    m.style.width = m.style.height = "236px";
    const others = side.scrollHeight - m.offsetHeight,
      size = Math.max(110, Math.min(side.clientWidth, side.clientHeight - others));
    m.style.width = m.style.height = `${size}px`;
  } else m.style.width = m.style.height = "";
  const mr = m.getBoundingClientRect();
  m.width = Math.round(mr.width * dpr);
  m.height = Math.round(mr.height * dpr);
}
// The panel's numbers opening or closing changes the room left for the map.
document.querySelector("details.more")?.addEventListener("toggle", layout);
addEventListener("resize", layout);
// The view's area changes size without the window doing so: when the fonts arrive, when the Go to
// menu fills with places, when the panel's numbers fold open. Fit the view (and the map) again then.
{
  let queued = false;
  const ro = new ResizeObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      layout();
    });
  });
  ro.observe(area);
  ro.observe(document.querySelector(".readout")!);
}

// The map: the whole world from above, north up: its biomes, shaded; the fine grid's square.
const MAPN = 256,
  mapBase = document.createElement("canvas");
mapBase.width = MAPN;
mapBase.height = MAPN;
const MAP_RGB = BIOME_MAP.map((b) => [1, 3, 5].map((k) => parseInt(b.color.slice(k, k + 2), 16)));
function buildMap() {
  const c = mapBase.getContext("2d")!,
    im = c.createImageData(MAPN, MAPN),
    L = land(),
    size = worldSize();
  for (let py = 0; py < MAPN; py++)
    for (let px = 0; px < MAPN; px++) {
      const u = Math.floor(((px + 0.5) / MAPN) * L.n),
        v = Math.floor(((py + 0.5) / MAPN) * L.n),
        i = v * L.n + u,
        hx = L.h[v * L.n + Math.min(L.n - 1, u + 1)] - L.h[i],
        sh = 0.85 + Math.max(-0.3, Math.min(0.3, -hx * 0.004)),
        b = L.biome[i],
        rgb = L.wet[i] > -1e8 ? [79, 126, 158] : (MAP_RGB[b] ?? [100, 100, 100]);
      im.data.set([rgb[0] * sh, rgb[1] * sh, rgb[2] * sh, 255], (py * MAPN + px) * 4);
    }
  c.putImageData(im, 0, 0);
  void size;
}
function drawMap(c2: Camera) {
  const m = $("map") as HTMLCanvasElement,
    c = m.getContext("2d")!,
    n = m.width,
    size = worldSize(),
    k = n / size,
    mx = (x: number) => x * k,
    my = (z: number) => (size - z) * k,
    u = n / 236;
  c.imageSmoothingEnabled = false;
  c.drawImage(mapBase, 0, 0, n, n);
  c.lineCap = "round";
  c.lineJoin = "round";
  // The day's journey (its coarse route), its stops, and the fine grid's square (where the party is).
  if (journey) {
    c.strokeStyle = "rgba(244,239,226,0.95)";
    c.lineWidth = 1.2 * u;
    c.beginPath();
    journey.coarse.forEach(([x, z], i) => (i ? c.lineTo(mx(x), my(z)) : c.moveTo(mx(x), my(z))));
    c.stroke();
    c.fillStyle = "rgba(244,239,226,0.95)";
    for (const st of journey.stops) {
      c.beginPath();
      c.arc(mx(st.x), my(st.z), 2.2 * u, 0, 7);
      c.fill();
    }
  }
  c.strokeStyle = "rgba(244,239,226,0.8)";
  c.lineWidth = u;
  c.strokeRect(mx(FINE.x0), my(FINE.z0 + FINE.cell * FINE.n), FINE.cell * FINE.n * k, FINE.cell * FINE.n * k);
  const L = 12000,
    a0 = c2.yaw - FOV / 2,
    a1 = c2.yaw + FOV / 2;
  c.fillStyle = "rgba(127,196,255,0.22)";
  c.strokeStyle = "rgba(127,196,255,0.9)";
  c.lineWidth = u;
  c.beginPath();
  c.moveTo(mx(c2.x), my(c2.z));
  c.lineTo(mx(c2.x + Math.sin(a0) * L), my(c2.z + Math.cos(a0) * L));
  c.lineTo(mx(c2.x + Math.sin(a1) * L), my(c2.z + Math.cos(a1) * L));
  c.closePath();
  c.fill();
  c.stroke();
  const p = routeAt(s);
  c.fillStyle = "#e9a95a";
  c.strokeStyle = "#121419";
  c.lineWidth = 1.5 * u;
  c.beginPath();
  c.arc(mx(p.x), my(p.z), 4 * u, 0, 7);
  c.fill();
  c.stroke();
}

const NOTES: Record<string, string> = {
  auto: "Follows the party, looking ahead into the land; drops in close behind them (Trail) while trees or a hill would hide them.",
  follow: "Faces the way the route is heading and lets the party walk away into the scene before moving after them.",
  turn: "Swings round as the route turns, so the party walks across the screen while the land turns behind them.",
  trail: "Close behind the party, looking the way they are going: for woods and hollows where they would be hidden.",
};
let hudAt = 0,
  fps = 60,
  cpuMs = 0;
function hud(now: number, c2: Camera) {
  if (now - hudAt < 300) return;
  hudAt = now;
  const p = routeAt(s),
    ex = p.x - c2.x,
    ez = p.z - c2.z,
    d = ex * Math.sin(c2.yaw) + ez * Math.cos(c2.yaw),
    px = (1.75 * F) / Math.max(1, d),
    st = renderer.stats;
  const ns = nextStop();
  $("r-stretch").textContent = `${BIOME_DEFS[biomeAt(p.x, p.z)].name}; next ${ns.name}${ns.ahead > 0 ? `, ${(ns.ahead / 1000).toFixed(1)} km` : ""}`;
  placesEl.value = String(ns.i);
  $("r-camera").textContent = mode === "auto" ? `auto: ${current}` : current;
  $("r-dist").textContent = `${Math.round(Math.hypot(ex, ez))} m from the camera`;
  $("r-size").textContent = `${px.toFixed(1)} px tall, ${Math.round(px * (1084 / ART_W))} mm on the wall`;
  $("r-fps").textContent = `${fps.toFixed(0)} fps · ${cpuMs.toFixed(1)} ms on the CPU`;
  $("r-gpu").textContent = renderer.timer.ext ? `${renderer.timer.ms.toFixed(1)} ms` : "no timer here";
  $("r-drawn").textContent = `${(st.tris / 1e6).toFixed(2)} M triangles · ${(st.sprites / 1000).toFixed(0)} k sprites · ${st.partTrees} trees in ${(st.parts / 1000).toFixed(1)} k parts`;
}

function setPressed(sel: string, el: Element) {
  document.querySelectorAll(sel).forEach((b) => b.setAttribute("aria-pressed", String(b === el)));
}
document.querySelectorAll<HTMLButtonElement>("[data-mode]").forEach(
  (b) =>
    (b.onclick = () => {
      mode = b.dataset.mode as typeof mode;
      newView("mode");
      setPressed("[data-mode]", b);
      $("mode-note").textContent = NOTES[mode];
    }),
);
document.querySelectorAll<HTMLButtonElement>("[data-speed]").forEach(
  (b) =>
    (b.onclick = () => {
      speed = Number(b.dataset.speed);
      paused = false;
      $("play").textContent = "Pause";
      setPressed("[data-speed]", b);
    }),
);
document.querySelectorAll<HTMLButtonElement>("[data-toggle]").forEach(
  (b) =>
    (b.onclick = () => {
      const k = b.dataset.toggle as keyof typeof opt;
      opt[k] = !opt[k];
      b.setAttribute("aria-pressed", String(opt[k]));
      // The path changes what grows on it.
      if (k === "path") {
        coverCache.clear();
        coverFine.clear();
        coverStale.clear();
        coverKey = "";
        coverHave = false;
      }
    }),
);
$("play").onclick = () => {
  paused = !paused;
  $("play").textContent = paused ? "Play" : "Pause";
};
/** The places to go, in the Go to menu (once the world is made). */
const placesEl = $("places") as HTMLSelectElement;
function placeButtons() {
  placesEl.replaceChildren(
    ...journey!.stops.map((st, i) => {
      const o = document.createElement("option");
      o.value = String(i);
      o.textContent = `${i + 1}. ${st.name}`;
      return o;
    }),
  );
}
/** River crossings: where the walk fords a river (in its channel; never a lake or the sea). */
const inRiver = (v: number) => {
  const p = routeAt(v),
    h = ground(p.x, p.z);
  return G.level > h && !G.lake && !G.sea;
};
/** Where the walk next (dir 1) or last (dir -1) enters a river, seen from `from`: looking 4 m at a
 * time, on to the journey's end (walking the route out 40 km at a time as it goes) or back to the
 * start. Null if there is none. */
function crossing(from: number, dir: 1 | -1) {
  const step = 4;
  let v = from,
    inside = true;
  for (;;) {
    if (dir > 0) ensureRoute(v + 40000);
    const stop = dir > 0 ? Math.min(TOTAL - 1, v + 40000) : 0,
      more = (x: number) => (dir > 0 ? x < stop : x > stop);
    // First off the crossing the search starts on, then on to the next one.
    if (inside) while (more(v) && inRiver(v)) v += dir * step;
    if (more(v)) inside = false;
    while (more(v) && !inRiver(v)) v += dir * step;
    if (more(v)) break;
    if (dir < 0 || (journeyDone() && v >= TOTAL - 2)) return null;
  }
  // (Going back, on to where that crossing begins.)
  if (dir < 0) while (v > 0 && inRiver(v - step)) v -= step;
  return v;
}
// ---- Find ------------------------------------------------------------------------------------
// One list of every kind of thing drawn in the world (trees, bushes, plants, rocks, animals) and
// river crossings, with ◀ and ▶ to seek to the last or next place the walk passes one: any sprite
// looked at where it grows, without scrolling for it, and no button of its own for each.
type FindKind = { name: string; group: string };
let findList: FindKind[] | null = null;
/** For each kind, the biomes that may grow it: stretches of the walk with none near are passed
 * over at a glance. */
const findBiomes = new Map<string, Set<number>>();
function findKinds(): FindKind[] {
  if (findList) return findList;
  const group = new Map<string, string>(),
    add = (name: string, g: string, b: number) => {
      group.set(name, g);
      let bs = findBiomes.get(name);
      if (!bs) findBiomes.set(name, (bs = new Set()));
      bs.add(b);
    };
  for (let b = 0; b < BIOME_DEFS.length; b++) {
    for (const [tk] of treesOf(b)) add(TREE_KINDS[tk].name, "Trees", b);
    for (let k = 0; k < KIND_COUNT; k++)
      for (const [name] of coverFor(b, k)) {
        const ck = COVER_KIND.get(name);
        add(name, ck && ck.species >= 0 ? "Bushes" : ck && SLOT_ROCK[ck.slots[0]] ? "Rocks" : "Plants", b);
      }
  }
  const order = ["Animals", "Trees", "Bushes", "Plants", "Rocks", "Places"];
  findList = [{ name: "deer", group: "Animals" }, ...[...group].map(([name, g]) => ({ name, group: g })), { name: "river crossing", group: "Places" }].sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group) || a.name.localeCompare(b.name));
  return findList;
}
/** What a 32 m tile grows, its ground cover's kinds and its trees' (kept: the land never changes). */
const tileCover = new Map<number, Set<string>>(),
  tileTrees = new Map<number, Set<string>>();
function coverKindsIn(tx: number, tz: number) {
  const key = tz * 100000 + tx;
  let set = tileCover.get(key);
  if (!set) {
    if (tileCover.size > 50000) tileCover.clear();
    coverTile(tx, tz, false, (set = new Set()));
    tileCover.set(key, set);
  }
  return set;
}
function treeKindsIn(tx: number, tz: number) {
  const key = tz * 100000 + tx;
  let set = tileTrees.get(key);
  if (set) return set;
  if (tileTrees.size > 50000) tileTrees.clear();
  set = new Set();
  // Each world cell of the fine grid in the tile, as buildBand grows trees on it (from the world's
  // own heights: the grid's are the same).
  const c = FINE.cell;
  for (let wr = Math.ceil((tz * TILE) / c); wr * c < (tz + 1) * TILE; wr++)
    for (let wc = Math.ceil((tx * TILE) / c); wc * c < (tx + 1) * TILE; wc++) {
      if (hash2(wc, wr, 11) >= 0.24) continue;
      const x = wc * c,
        z = wr * c,
        gh = ground(x, z);
      if (G.level > gh) continue;
      const shore = G.river - G.rw < 4,
        slope = Math.hypot(ground(x + c, z) - ground(x - c, z), ground(x, z + c) - ground(x, z - c)) / (2 * c);
      if (slope > 0.9) continue;
      const b = biomeAt(x, z),
        k = shore ? KIND.SHORE : kindOf(x, z, gh, slope, b),
        t = treeAtCell(wc, wr, x, z, gh, slope, b, k, shore ? 0 : GK.forest, shore ? 0 : GK.edge, c);
      if (t) set.add(TREE_KINDS[t[4]].name);
    }
  tileTrees.set(key, set);
  return set;
}
/** How far before a thing of a kind a seek puts the party, so they walk up to it (a herd runs from
 * them at 40 to 80 m). */
const findLead = (name: string) => (name === "deer" ? 250 : name === "river crossing" ? 60 : 50);
/** Where the walk next (dir 1) or last (dir -1) passes a thing of a kind within about 40 m (a
 * herd's home within 250 m; a river crossing as crossing() finds it), from `from` metres along: to
 * the journey's end or its start; null if it never does. */
function findAlong(name: string, from: number, dir: 1 | -1): number | null {
  if (name === "deer") return herdAlong(from, dir)?.v ?? null;
  if (name === "river crossing") return crossing(from, dir);
  findKinds();
  const bs = findBiomes.get(name),
    tree = TREE_KINDS.some((t) => t.name === name);
  if (!bs) return null;
  for (let v = Math.max(0, from); dir > 0 ? !journeyDone() || v < TOTAL - 1 : v > 0; v += 24 * dir) {
    if (dir > 0 && v > TOTAL - 1) ensureRoute(v + 2500);
    if (v > TOTAL - 1) break;
    const p = routeAt(v);
    // (Passed over where no biome within 40 m of the walk grows it.)
    let near = false;
    for (const [dx, dz] of [[0, 0], [40, 0], [-40, 0], [0, 40], [0, -40]]) if (bs.has(biomeAt(p.x + dx, p.z + dz))) near = true;
    if (!near) continue;
    for (let tz = Math.floor((p.z - 24) / TILE); tz <= Math.floor((p.z + 24) / TILE); tz++)
      for (let tx = Math.floor((p.x - 24) / TILE); tx <= Math.floor((p.x + 24) / TILE); tx++) if ((tree ? treeKindsIn(tx, tz) : coverKindsIn(tx, tz)).has(name)) return v;
  }
  return null;
}
const findEl = $("find") as HTMLSelectElement;
function findOptions() {
  const groups = new Map<string, HTMLOptGroupElement>();
  for (const k of findKinds()) {
    let g = groups.get(k.group);
    if (!g) {
      g = document.createElement("optgroup");
      g.label = k.group;
      groups.set(k.group, g);
    }
    const o = document.createElement("option");
    o.value = o.textContent = k.name;
    g.append(o);
  }
  findEl.replaceChildren(...groups.values());
}
/** Seek to the next (1) or last (-1) place the walk passes a thing of the kind chosen in Find, a
 * little before it. */
function goFind(dir: 1 | -1, name = findEl.value) {
  if (!journey || !name) return null;
  const lead = findLead(name),
    // (On from the one the party was last taken to: it stands `lead` metres ahead.)
    v = findAlong(name, dir > 0 ? s + lead + 40 : s + lead - 40, dir);
  if (v === null) {
    routeNote = `No ${name} ${dir > 0 ? "ahead" : "behind"}`;
    routeNoteUntil = performance.now() + 4000;
    showRoute();
    return null;
  }
  seekTo(Math.max(0, v - lead));
  return v;
}
$("find-prev").onclick = () => goFind(-1);
$("find-next").onclick = () => goFind(1);
/** Go to where the journey passes a stop. */
function goStop(i: number) {
  if (!journey) return;
  const k = Math.max(0, Math.min(journey.stops.length - 1, i)),
    v = stopS(k);
  // (The last place is where the walk ends, and the journey starts again from the beginning: a
  // little before it, so the party walks the last stretch.)
  travel(k === journey.stops.length - 1 ? Math.max(0, Math.min(v, journeyLength() - 250)) : v);
}
placesEl.onchange = () => goStop(Number(placesEl.value));
// Seeking: a slider along the whole route, steps of 10 and 100 m, a single frame on.
const routeEl = $("route") as HTMLInputElement;
let dragging = false;
/** Seek along the journey: within the land already built, at once; further, by travelling there. */
const seekTo = (v: number) => {
  if (!journey) return;
  v = Math.max(0, Math.min(journeyLength() - 1, v));
  ensureRoute(v + 6000);
  v = Math.min(TOTAL - 1, v);
  if (roomAt(v, 500)) {
    s = v;
    snap = true;
    // (The cover there all at once, unless dragging the slider: then a few tiles a frame, and all
    // at once where it is let go.)
    if (!dragging) coverHave = false;
  } else travel(v);
  showRoute();
};
/** A note shown in place of the route readout for a few seconds. */
let routeNote = "",
  routeNoteUntil = 0;
/** Each stop's name in the menu, once the walk there is known (see stopName). */
function labelStops() {
  for (const i of stopCache.keys()) {
    const o = placesEl.options[i],
      t = `${i + 1}. ${stopName(i)}`;
    if (o && o.textContent !== t) o.textContent = t;
  }
}
function showRoute() {
  if (!dragging) routeEl.value = String(Math.round(s));
  labelStops();
  if (performance.now() < routeNoteUntil) {
    $("route-at").textContent = routeNote;
    return;
  }
  const ns = nextStop();
  $("route-at").textContent = `${(s / 1000).toFixed(2)} of ${(journeyLength() / 1000).toFixed(0)} km · next: ${ns.name}${ns.ahead > 0 ? ` in ${(ns.ahead / 1000).toFixed(1)} km` : ""}`;
}
routeEl.oninput = () => {
  dragging = true;
  seekTo(Number(routeEl.value));
};
routeEl.onchange = () => {
  dragging = false;
  coverHave = false;
};
document.querySelectorAll<HTMLButtonElement>("[data-seek]").forEach((b) => (b.onclick = () => seekTo(s + Number(b.dataset.seek))));
$("frame-step").onclick = () => {
  if (!paused) $("play").click();
  stepOnce = true;
};
window.addEventListener("keydown", (e: KeyboardEvent) => {
  if (e.target instanceof HTMLInputElement) return;
  if (e.target instanceof HTMLButtonElement && (e.key === " " || e.key === "Enter")) return;
  if (e.key === " ") {
    $("play").click();
    e.preventDefault();
  }
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    seekTo(s + (e.key === "ArrowRight" ? 1 : -1) * (e.shiftKey ? 100 : 10));
    e.preventDefault();
  }
  if (e.key === ".") $("frame-step").click();
});
$("mode-note").textContent = NOTES[mode];
if (paused) $("play").textContent = "Play";

// ---- Making the world, and the land at a place --------------------------------------------------------
// Workers make the sprites and today's world; the world's land goes to every worker; then they build
// the grids' bands for the place being visited (the far grid once: it covers the whole world).
const nW = Math.max(2, Math.min(8, (navigator.hardwareConcurrency || 4) - 1)),
  workerUrl = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" })),
  workers: Worker[] = [],
  idle: Worker[] = [],
  queue: { msg: any; done: (d: any) => void }[] = [],
  running = new Map<Worker, { msg: any; done: (d: any) => void }>();
function run(msg: any, done: (d: any) => void) {
  queue.push({ msg, done });
  pump();
}
function pump() {
  while (idle.length && queue.length) {
    const w = idle.pop()!,
      j = queue.shift()!;
    running.set(w, j);
    w.postMessage(j.msg);
  }
}
// Today's world; or, for review shots that compare like with like, a given day's (?seed=YYYYMMDD).
const today = new Date(),
  seedAsked = new URLSearchParams(location.search).get("seed"),
  SEED = seedAsked && /^\d{8}$/.test(seedAsked) ? Number(seedAsked) : today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
let worldProgress = 0;
for (let k = 0; k < nW; k++) {
  const w = new Worker(workerUrl);
  w.onmessage = (e) => {
    if (e.data.progress !== undefined) {
      worldProgress = e.data.progress;
      $("loading").textContent = `Making today's world… ${Math.round(worldProgress * 100)}%`;
      return;
    }
    if (e.data.error) {
      // A job that failed: said, on the page and in the console, instead of waiting for it.
      const j = e.data.job;
      console.error(`Vista: a ${j.type} job failed (${JSON.stringify(j).slice(0, 300)}):\n${e.data.error}`);
      $("loading").hidden = false;
      $("loading").textContent = `Something went wrong making ${j.type === "sprites" ? "the sprites" : j.type === "world" ? "today's world" : "the land"}: ${String(e.data.error).split("\n")[0]}`;
      running.delete(w);
      idle.push(w);
      pump();
      return;
    }
    const j = running.get(w)!;
    running.delete(w);
    idle.push(w);
    try {
      j.done(e.data);
    } catch (err) {
      // Said on the page, not left showing the last progress for ever.
      console.error(err);
      $("loading").hidden = false;
      $("loading").textContent = `Something went wrong getting ready: ${(err as Error)?.message ?? err}`;
    }
    pump();
  };
  if (ART_PREVIEW) w.postMessage({ type: "preview" });
  w.onerror = (e) => {
    console.error(`Vista: a worker failed: ${e.message}`);
    $("loading").textContent = `Something went wrong in a worker: ${e.message}`;
  };
  workers.push(w);
  idle.push(w);
}
const spritePacks: SlotPack[] = [];
let spritesLeft = 0,
  spritesSet = false,
  ready = false,
  treesList: Sprites | null = null,
  coverList: Sprites | null = null,
  partyList: Sprites | null = null,
  animalList: Sprites | null = null;
const t0 = performance.now();
let buildMs = 0,
  started = false;

// Today's land: saved in this browser by an earlier visit today (cache.ts), if it was made by this
// very code; otherwise made, today's world first so a worker starts on it at once (it sends back the
// world's land: far less than the world). The sprites take the other workers: trees and shrubs one
// slot a job (the heavy ones), the rest a dozen at a time.
/** `?lab=sprites`: the sprites alone, without the land (for checks of sprites: harness/README.md). */
const LAB = new URLSearchParams(location.search).get("lab") === "sprites";
const WORLD_N = 512,
  LAND_META = { format: FORMAT, code: typeof LAND_CODE === "string" ? LAND_CODE : "dev", seed: SEED, n: WORLD_N };
/** The sprites hang on the code alone (seed 0; n, how many slots). */
const SPRITE_META = { format: FORMAT, code: (typeof SPRITE_CODE === "string" ? SPRITE_CODE : "dev") + (ART_PREVIEW ? "+art" : ""), seed: 0, n: DEFS.length };
/** Where today's land and the sprites came from: "saved" (an earlier visit), "made", or "" until known. */
let landFrom = "",
  spritesFrom = "",
  forgotten = false;
/** Do saved sprites look whole: a pack for every slot, each with its images and plan? */
const isSprites = (v: unknown) =>
  Array.isArray(v) && v.length === DEFS.length && v.every((p) => p && typeof p.slot === "number" && p.plan && Array.isArray(p.exact) && Array.isArray(p.parts) && Array.isArray(p.ramps));
/** Does a saved value look like a whole land of this size? */
const isLand = (v: unknown) => {
  const L = v as LandData | undefined;
  return !!L && L.n === WORLD_N && L.h?.length === WORLD_N * WORLD_N && L.rock?.length === WORLD_N * WORLD_N && !!L.derived && Array.isArray(L.places) && L.places.length > 0;
};
void Promise.all([LAB ? undefined : load<LandData>("land", LAND_META, isLand), load<SlotPack[]>("sprites", SPRITE_META, isSprites)]).then(([L, packs]) => {
  landFrom = LAB ? "" : L ? "saved" : "made";
  spritesFrom = packs ? "saved" : "made";
  if (L) onLand(L);
  else if (!LAB) run({ type: "world", seed: SEED, n: WORLD_N }, (d) => onLand(d.land));
  if (packs) {
    spritePacks.push(...packs);
    spritesDone();
    void showSaved();
    return;
  }
  const nSlots = DEFS.length;
  for (let a = 0; a < nSlots; ) {
    const heavy = DEFS[a].maxClass >= 25 || DEFS[a].name.startsWith("shrub") || BUSH_SPECIES.includes(SLOT_KIND[a]);
    let to = a + 1;
    if (!heavy) while (to < Math.min(nSlots, a + 12) && !(DEFS[to].maxClass >= 25 || DEFS[to].name.startsWith("shrub") || BUSH_SPECIES.includes(SLOT_KIND[to]))) to++;
    spritesLeft++;
    run({ type: "sprites", from: a, to }, (d) => {
      spritePacks.push(...d.slots);
      if (--spritesLeft === 0) spritesDone();
    });
    a = to;
  }
  void showSaved();
});
/** Save what this visit made (the land, for the rest of today; the sprites, until the code that
 * draws them changes) once the page is running (writing takes the main thread a moment), unless it
 * has been forgotten since. */
function saveMade() {
  if (forgotten || (landFrom !== "made" && spritesFrom !== "made")) return;
  setTimeout(async () => {
    if (!forgotten && landFrom === "made") await save("land", LAND_META, land());
    if (!forgotten && spritesFrom === "made") await save("sprites", SPRITE_META, spritePacks);
    void showSaved();
  }, 2000);
}
/** What this browser has saved, in the Saved readout. */
async function showSaved() {
  const el = $("saved-note"),
    all = await list();
  if (all === null) {
    el.textContent = "This browser keeps nothing here; the world is made each visit.";
    return;
  }
  const mb = (r: { bytes: number }) => `${(r.bytes / 1048576).toFixed(r.bytes < 1e7 ? 1 : 0)} MB`,
    L = all.find((r) => r.kind === "land"),
    Sp = all.find((r) => r.kind === "sprites"),
    said: string[] = [];
  if (L) said.push(L.seed === SEED && L.code === LAND_META.code ? `today's land, ${mb(L)}` : `an older land, ${mb(L)} (replaced on the next save)`);
  if (Sp) said.push(Sp.code === SPRITE_META.code ? `the sprites, ${mb(Sp)}` : `older sprites, ${mb(Sp)} (replaced on the next save)`);
  const used = [landFrom === "saved" ? "land" : "", spritesFrom === "saved" ? "sprites" : ""].filter(Boolean).join(" and ");
  if (!said.length) el.textContent = (landFrom === "made" || spritesFrom === "made") && !forgotten ? "Nothing yet: what this visit made is saved once the walk starts." : "Nothing saved.";
  else el.textContent = `Saved: ${said.join("; ")}.${used ? ` This visit started from the saved ${used}.` : ""}`;
}
$("forget").onclick = async () => {
  forgotten = true;
  const ok = await forget();
  await showSaved();
  if (ok) $("saved-note").textContent = "Forgotten. The next visit makes the land and the sprites again.";
};
/** The sprites are all here: on to the GPU now (while the land is still being made), and the clouds. */
function spritesDone() {
  renderer.setSprites(buildSprites(spritePacks));
  const cl = buildClouds();
  renderer.setClouds(cl.W, cl.H, cl.data);
  spritesSet = true;
  maybeStart();
}

/** Each biome's grass, leaves and sand, for the ground's palette. */
function biomeRamps() {
  const out: number[][][] = [];
  for (const b of BIOME_DEFS) {
    const sand = b.ground === "sand" ? b.earth : b.ground === "snow" ? "#e4ecf4" : b.earth;
    out.push(rampOf(hex(b.grass)), rampOf(hex(b.leaf)), rampOf(hex(sand)));
  }
  return out;
}
function onLand(L: LandData) {
  setLand(L);
  for (const wk of workers) wk.postMessage({ type: "land", data: L });
  renderer.setBiomeRamps(biomeRamps());
  $("loading").textContent = "Building the land…";
  // The far grid (the whole world) needs only the land: the workers start on it while the journey
  // is planned here.
  buildGrid(2, placement(2, 0, 0), true);
  journey = planJourney(L);
  coarseTotal = journey.coarseAt[journey.coarseAt.length - 1];
  clockN = 1;
  herds = new Herds(SEED, faunaLand);
  ensureRoute(6000);
  buildMap();
  placeButtons();
  findOptions();
  s = 0;
  snap = true;
  const a = routeAt(300);
  buildGrid(1, placement(1, a.x, a.z), true);
  buildGrid(0, placement(0, a.x, a.z), true);
}
function maybeStart() {
  if (started || !spritesSet || (!landReady && !LAB)) return;
  started = true;
  buildMs = performance.now() - t0;
  saveMade();
  treesList = renderer.sprites(new Float32Array(0));
  coverList = renderer.sprites(new Float32Array(0));
  partyList = renderer.sprites(new Float32Array(0));
  animalList = renderer.sprites(new Float32Array(0));
  if (LAB) {
    // Nothing to walk: ready for vista.walk, .spriteGrowth and the like.
    $("loading").textContent = "Sprite lab: the sprites alone (window.vista.walk).";
    hold = true;
    ready = true;
    return;
  }
  $("loading").hidden = true;
  layout();
  ready = true;
  requestAnimationFrame((t) => {
    last = t;
    frame(t);
  });
}

// ---- Checking motion on this device ----------------------------------------------------------------
/**
 * How much of a frame does not move like pixel art: for each 8 x 8 block, the best whole-pixel shift
 * of the frame before it (up to 4 px across, 2 up or down), and the pixels that shift still leaves
 * wrong. Rigid layers scrolling by whole pixels leave none; shimmer, crawling edges and popping do.
 */
export function unexplained(prev: Uint8Array, cur: Uint8Array, W: number, H: number) {
  const a = new Uint32Array(prev.buffer, prev.byteOffset, W * H),
    b = new Uint32Array(cur.buffer, cur.byteOffset, W * H),
    BS = 8,
    quarters = [0, 0, 0, 0],
    totals = [0, 0, 0, 0];
  let bad = 0,
    all = 0,
    changed = 0;
  for (let i = 0; i < W * H; i++) if (a[i] !== b[i]) changed++;
  for (let by = 0; by + BS <= H; by += BS)
    for (let bx = 0; bx + BS <= W; bx += BS) {
      let best = BS * BS;
      for (let dy = 0; dy <= 4 && best > 0; dy++)
        for (let dx = 0; dx <= 8 && best > 0; dx++) {
          const sy = dy & 1 ? -((dy + 1) >> 1) : dy >> 1,
            sx = dx & 1 ? -((dx + 1) >> 1) : dx >> 1;
          if (bx + sx < 0 || by + sy < 0 || bx + sx + BS > W || by + sy + BS > H) continue;
          let m = 0;
          for (let y = 0; y < BS && m < best; y++) {
            let i = (by + y) * W + bx,
              j = (by + y + sy) * W + bx + sx;
            for (let x = 0; x < BS; x++, i++, j++) if (b[i] !== a[j]) m++;
          }
          if (m < best) best = m;
        }
      // readPixels rows run bottom-up: quarter 0 is the top of the picture.
      const q = Math.min(3, Math.floor(((H - 1 - by) / H) * 4));
      quarters[q] += best;
      totals[q] += BS * BS;
      bad += best;
      all += BS * BS;
    }
  return { unexplained: bad / all, changed: changed / (W * H), byQuarter: quarters.map((v, i) => v / Math.max(1, totals[i])) };
}
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function runCheck(o: { quick?: boolean; timing?: boolean; settle?: number; frames?: number } = {}) {
  const quick = !!o.quick;
  const btn = $("check") as HTMLButtonElement,
    outEl = $("check-out"),
    say = (t: string) => {
      outEl.hidden = false;
      outEl.textContent = t;
      layout();
    },
    keep = { mode, speed, paused, snap: opt.snap, s };
  btn.disabled = true;
  const gl = renderer.gl,
    dbg = gl.getExtension("WEBGL_debug_renderer_info"),
    result: Record<string, unknown> = {
      at: new Date().toISOString(),
      device: {
        gpu: String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)),
        agent: navigator.userAgent,
        cores: navigator.hardwareConcurrency || 0,
        dpr: window.devicePixelRatio || 1,
        screen: `${screen.width}x${screen.height}`,
        canvas: `${view.width}x${view.height}`,
      },
      buildMs: Math.round(buildMs),
    };
  try {
    // 1. Frame times as it runs, on three stretches (the loop must be running).
    if (hold) {
      hold = false;
      requestAnimationFrame((t) => {
        last = t;
        frame(t);
      });
    }
    const stretches = [];
    // Three stretches of the walk just ahead (within the land already built).
    for (const [name, at] of o.timing === false ? [] : ([["start", 0.08], ["middle", 0.45], ["end", 0.8]] as const)) {
      say(`Timing frames: the ${name} of the walk…`);
      mode = "auto";
      speed = 6;
      paused = false;
      seekTo(keep.s + 300 * at);
      await pause(quick ? 300 : 1200);
      frameLog = [];
      await pause(quick ? 1500 : 5000);
      const log = frameLog;
      frameLog = null;
      const dts = log.map((l) => l[0]).sort((x, y) => x - y),
        mean = dts.reduce((x, y) => x + y, 0) / Math.max(1, dts.length);
      stretches.push({
        name,
        frames: dts.length,
        meanMs: +mean.toFixed(1),
        p95Ms: +(dts[Math.floor(dts.length * 0.95)] ?? 0).toFixed(1),
        maxMs: +(dts[dts.length - 1] ?? 0).toFixed(1),
        cpuMs: +(log.reduce((x, l) => x + l[1], 0) / Math.max(1, log.length)).toFixed(1),
        gpuMs: renderer.timer.ext ? +renderer.timer.ms.toFixed(1) : null,
        triangles: renderer.stats.tris,
        sprites: renderer.stats.sprites,
      });
    }
    result.stretches = stretches;
    // 2. Stability: step one shot frame by frame, with whole-pixel snapping on and off.
    hold = true;
    const stability = [];
    for (const [shot, m, at] of [["a third of the way", "turn", 0.3], ["two thirds of the way", "follow", 0.62]] as const)
      for (const snapOn of [true, false]) {
        say(`Counting pixels that don't move like pixel art: ${shot}, snapping ${snapOn ? "on" : "off"}…`);
        opt.snap = snapOn;
        mode = m;
        speed = 3;
        paused = false;
        seekTo(keep.s + 300 * at);
        for (let k = 0; k < (o.settle ?? (quick ? 3 : 30)); k++) frame(performance.now(), 1 / 60);
        let prev = renderer.readArt(),
          sumU = 0,
          sumC = 0;
        const q = [0, 0, 0, 0],
          N = o.frames ?? (quick ? 2 : 20);
        for (let k = 0; k < N; k++) {
          frame(performance.now(), 1 / 60);
          const cur = renderer.readArt(),
            r = unexplained(prev, cur, ART_W, ART_H);
          sumU += r.unexplained;
          sumC += r.changed;
          r.byQuarter.forEach((v, i) => (q[i] += v));
          prev = cur;
          if (k % 4 === 3) await pause(0);
        }
        stability.push({
          shot,
          camera: m,
          snap: snapOn,
          unexplainedPct: +((sumU / N) * 100).toFixed(2),
          changedPct: +((sumC / N) * 100).toFixed(1),
          byQuarterPct: q.map((v) => +((v / N) * 100).toFixed(2)),
        });
      }
    result.stability = stability;
  } finally {
    hold = false;
    mode = keep.mode;
    speed = keep.speed;
    paused = keep.paused;
    opt.snap = keep.snap;
    s = keep.s;
    snap = true;
    frameLog = null;
    requestAnimationFrame((t) => {
      last = t;
      frame(t);
    });
  }
  // Show it, and save it where Claude can read it.
  const st = result.stretches as { meanMs: number; p95Ms: number }[],
    stab = result.stability as { snap: boolean; unexplainedPct: number }[],
    timed = st.filter((x) => x.meanMs > 0),
    fpsMean = timed.length ? 1000 / (timed.reduce((x, y) => x + y.meanMs, 0) / timed.length) : 0,
    p95 = timed.length ? Math.max(...timed.map((x) => x.p95Ms)) : 0,
    on = stab.filter((x) => x.snap).reduce((x, y) => x + y.unexplainedPct, 0) / 2,
    off = stab.filter((x) => !x.snap).reduce((x, y) => x + y.unexplainedPct, 0) / 2;
  outEl.innerHTML = "";
  outEl.hidden = false;
  const line = (label: string, value: string) => {
    const b = document.createElement("b");
    b.textContent = value;
    outEl.append(label, b, document.createElement("br"));
  };
  line("Frames: ", timed.length ? `${fpsMean.toFixed(0)} fps on average, slowest 5% ${p95.toFixed(0)} ms` : "not timed");
  line("Not moving like pixel art: ", `${on.toFixed(1)}% of pixels a frame snapped, ${off.toFixed(1)}% not`);
  const saved = document.createElement("span");
  saved.textContent = "Saving for Claude…";
  outEl.append(saved);
  try {
    const db = await (window as unknown as { claude?: { use: (n: string) => Promise<any> } }).claude?.use("db");
    if (!db) saved.textContent = "Not saved: this page can't store data here (open it on claude.ai, signed in).";
    else {
      await db.collection("checks").add(result);
      saved.textContent = "Saved for Claude.";
    }
  } catch (err) {
    saved.textContent = `Not saved (${(err as { code?: string }).code ?? "error"}).`;
  }
  btn.disabled = false;
  layout();
  return result;
}
$("check").onclick = () => void runCheck();

// ---- The loop ---------------------------------------------------------------------------------------
let routeAt0 = 0;
let treeVis = new Float32Array(0),
  coverVis = new Float32Array(0),
  /** The trees as last handed to the GPU (a view of the buffer they are culled into; for checks). */
  lastTrees = new Float32Array(0),
  /** For vista.idSolo: one sprite, and none. */
  soloList: Sprites | null = null,
  soloNone: Sprites | null = null;
let last = 0,
  hold = false,
  frameLog: number[][] | null = null,
  /** False for a frame that moves everything on but draws nothing (checks: vista.step(dt, false)). */
  drawThis = true,
  /** The camera the last frame was made for, and the trees and cover it drew in parts. */
  lastRc: Camera = { x: 0, y: 0, z: 0, yaw: 0 },
  lastPartsIn: { data: Float32Array; near: number; far: number; fade?: number }[] = [];
/** What the last frame drawn while paused showed; set `redraw` when the picture changes otherwise
 * (a grid swapped in, the page resized). */
let pausedSig = "",
  redraw = false,
  /** Frames drawn so far (not counting those skipped while paused). */
  framesDrawn = 0;
/** Draw the world from `rc` as the last frame left it (`ids`: the ID pass, for checks). */
function drawFrame(rc: Camera, o: { ids?: number }) {
  renderer.draw(
    rc,
    [
      { sprites: treesList!, near: treeNear(rc), fade: treeFade(rc), far: TREE_FAR },
      { sprites: coverList!, near: 3, far: COVER_FAR },
      { sprites: partyList!, near: 1.5, far: 20000, ghost: opt.ghost && o.ids === undefined },
      // (Fading out by the camera, as trees do: a deer a few metres off is hundreds of pixels tall.)
      { sprites: animalList!, near: 3, fade: 3, far: ANIMAL_FAR },
    ],
    { bands: opt.bands, wall: opt.wall && o.ids === undefined, path: opt.path, time: simTime, ids: o.ids },
    partsFrame(rc, lastPartsIn),
  );
}
function frame(now: number, forced = -1) {
  if (hold && forced < 0) return;
  const dtReal = forced >= 0 ? forced : Math.min(0.1, (now - last) / 1000 || 0);
  last = now;
  const t1 = performance.now(),
    dt = paused ? (stepOnce ? speed / 60 : 0) : dtReal * speed;
  stepOnce = false;
  simTime += dt;
  const grade = (partyY(s + 2) - partyY(s - 2)) / 4,
    step = (WALK / (1 + 5 * Math.max(0, grade) + 1.5 * Math.max(0, -grade))) * dt;
  // (The party waits at the edge of the land built so far, or while the land is built after a jump.)
  const arriving = building.some((b) => b?.blocking),
    waiting = !landReady || arriving || (building[0] && !roomAt(s + step, 300));
  if (!waiting) {
    s += step;
    walked += step;
  }
  if (s >= TOTAL - 1) {
    if (journeyDone()) travel(0);
    else s = TOTAL - 1;
  }
  stream();
  updateCamera(dt);
  // (Should the camera ever be lost, not a number, the frame would be blank from then on: cut to
  // its view again, and say so, for the checks: a cut "camera lost".)
  if (![cam.x, cam.y, cam.z, cam.yaw].every(Number.isFinite)) {
    console.error("Vista: the camera was lost (not a number); cut back to its view");
    Object.assign(cam, lastRc);
    cut("camera lost");
    updateCamera(0);
  }
  const rc = renderCamera();
  const visTrees = cullTrees(rc);
  if (visTrees && treesList) {
    renderer.sprites(visTrees, treesList);
    lastTrees = visTrees;
    treeVis = nearSubset(visTrees, rc.x, rc.z, 40);
  }
  // (Arriving somewhere new, the land there not built yet: nothing drawn, the last frame stays up
  // under the loading note; the first frame drawn there has all its trees and cover.)
  const cover = arriving ? null : coverAround(rc.x, rc.z, rc.yaw);
  // Paused, with nothing that changes the picture (the camera, what is shown, the land or its
  // cover, the page's size): draw nothing, so the GPU rests; look again next frame.
  if (paused && forced < 0) {
    const sig = [rc.x, rc.y, rc.z, rc.yaw, rc.hz, s, mode, opt.bands, opt.wall, opt.path, opt.ghost, opt.marker, opt.snap].join();
    if (sig === pausedSig && !visTrees && !cover && !redraw) {
      requestAnimationFrame((t) => frame(t));
      return;
    }
    pausedSig = sig;
  } else pausedSig = "";
  redraw = false;
  if (cover && coverList) {
    if (keepDrawn) drawnCover = cover.slice();
    lastCover = cover;
    renderer.sprites(cover, coverList);
    coverVis = nearSubset(coverNear, rc.x, rc.z, 90);
  }
  if (partyList) renderer.sprites(actors(rc), partyList);
  if (animalList) renderer.sprites(animals(rc), animalList);
  lastRc = rc;
  lastPartsIn = [
    { data: treeVis, near: treeNear(rc), fade: treeFade(rc), far: TREE_FAR },
    { data: coverVis, near: 3, far: COVER_FAR },
  ];
  if (drawThis && !arriving) {
    drawFrame(rc, {});
    framesDrawn++;
    drawMap(rc);
  }
  const cpuNow = performance.now() - t1;
  cpuMs = cpuMs * 0.9 + cpuNow * 0.1;
  if (frameLog && forced < 0) frameLog.push([dtReal * 1000, cpuNow]);
  fps = fps * 0.93 + (dtReal > 0 ? 1 / dtReal : 60) * 0.07;
  hud(now, rc);
  if (now - routeAt0 > 250 || paused) {
    routeAt0 = now;
    showRoute();
  }
  if (forced < 0) requestAnimationFrame((t) => frame(t));
}
layout();

// For scripted checks.
Object.assign(window, {
  vista: {
    get ready() {
      return ready;
    },
    get buildMs() {
      return buildMs;
    },
    /** Go to a stop of the journey, by its number or name. */
    jump(which: number | string) {
      const i = typeof which === "number" ? which : (journey?.stops.findIndex((p) => p.name === which) ?? 0);
      goStop(Math.max(0, i));
    },
    get places() {
      return journey?.stops.map((p, i) => (stopCache.has(i) ? stopName(i) : p.name)) ?? [];
    },
    get place() {
      const p = routeAt(s);
      return BIOME_DEFS[biomeAt(p.x, p.z)].name;
    },
    /** The biome where the walk is v metres along (without going there). */
    placeAt(v: number) {
      ensureRoute(v + 100);
      const p = routeAt(v);
      return BIOME_DEFS[biomeAt(p.x, p.z)].name;
    },
    get building() {
      return building.some(Boolean);
    },
    /** The grids being built (0 fine, 1 mid, 2 far): whether the page waits for each, and its bands left. */
    builds: () => building.map((b, gi) => b && { gi, blocking: b.blocking, left: b.left, total: b.total }).filter(Boolean),
    /** Seek to the next (1) or previous (-1) river crossing (Find's "river crossing"). */
    crossing: (dir: 1 | -1) => goFind(dir, "river crossing"),
    /** Find: every kind it lists; where the walk next (1) or last (-1) passes one, from `from`
     * metres (no seek); and seek there, as its buttons do (the place found, or null). */
    findKinds: () => findKinds(),
    findAt: (name: string, from: number, dir: 1 | -1) => findAlong(name, from, dir),
    find: (name: string, dir: 1 | -1) => goFind(dir, name),
    /** Where the walk next (1) or last (-1) passes a herd's home within 200 m, from `from` metres. */
    herdAlong: (from: number, dir: 1 | -1) => herdAlong(from, dir),
    /** The animals as last handed to the GPU (with what each is doing), and the journey's clock. */
    animals: () => ({ t: journey ? journeyClock(s) : 0, list: lastAnimals }),
    /** The herds whose homes are within r of (x, z): each with its home, deer and flights so far. */
    herds(x: number, z: number, r = 1500) {
      return (herds?.near(x, z, r) ?? []).map((h) => ({ id: h.id, home: h.home, n: h.members.length, flight: h.flight, flights: h.flights.map((f) => ({ ...f })) }));
    },
    /** The journey's clock (s since dawn) v metres along, and back. */
    clockAt: (v: number) => journeyClock(v),
    walkAt: (t: number) => walkAtClock(t),
    crossingAt: (from: number, dir: 1 | -1) => crossing(from, dir),
    inRiver: (v: number) => inRiver(v),
    /** Where the walk is v metres along. */
    routeAt: (v: number) => routeAt(v),
    setS(v: number) {
      seekTo(v);
    },
    setMode(m: typeof mode) {
      mode = m;
      cut("mode");
    },
    /** The camera's cuts since asked last (see cut). */
    cuts() {
      return cutLog.splice(0);
    },
    set speed(v: number) {
      speed = v;
    },
    set paused(v: boolean) {
      paused = v;
    },
    opt,
    state() {
      return { s, mode, current, arriving: building.some((b) => b?.blocking), cam: { ...cam }, trailPick, follow: { yaw: followYaw, up: followUp, depth: (routeAt(s).x - cam.x) * Math.sin(cam.yaw) + (routeAt(s).z - cam.z) * Math.cos(cam.yaw) }, stats: { ...renderer.stats }, gpuMs: renderer.timer.ms, cpuMs, fps, total: TOTAL, framesDrawn };
    },
    /** The image as drawn (art pixels, rows bottom first): all of it, or [x, y from the top, w, h]. */
    readArt: (r?: number[]) => renderer.readArt(r),
    /** How a sprite grows: drawn alone against the sky at each size it should be (px tall), what it
     * draws: its height (from its base to its topmost pixel) and width on screen. */
    spriteGrowth(name: string, wants: number[], crops = false) {
      const slot = SLOTS.get(name);
      if (slot === undefined) return null;
      // Each size drawn twice: in colour, and as the ID pass (what it covers, exactly: told apart
      // from the sky by colour, pale stone went missing).
      const H = DEFS[slot].worldH,
        c: Camera = { x: 0, y: 20000, z: 0, yaw: 0, hz: HORIZON },
        draw = (data: Float32Array, ids?: number) => {
          growthList = renderer.sprites(data, growthList ?? undefined);
          renderer.draw(c, [{ sprites: growthList, near: 0.5, far: 1e7 }], { bands: false, wall: false, time: 0, spritesOnly: true, ids }, partsFrame(c, [{ data, near: 0.5, far: 1e7 }]));
          return renderer.readArt();
        },
        out: number[][] = [];
      for (const want of wants) {
        const d = (H * F) / want,
          base = Math.round(want) + 20,
          data = Float32Array.of(0, c.y - ((base - HORIZON) * d) / F, d, H, slot, 0),
          img = crops ? draw(data) : null,
          mask = draw(data, 0);
        let top = 1e9,
          x0 = 1e9,
          x1 = -1;
        for (let y = 0; y < ART_H; y++)
          for (let x = 0; x < ART_W; x++) {
            if (mask[(y * ART_W + x) * 4 + 3] !== 0) continue;
            const row = ART_H - 1 - y;
            if (row < top) top = row;
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
          }
        if (img && x1 >= 0) {
          // The pixels it drew (others clear), from its top to its base.
          const w = x1 - x0 + 1,
            h = base - top + 1,
            px: number[] = [];
          for (let r = top; r <= base; r++)
            for (let x = x0; x <= x1; x++) {
              const o = ((ART_H - 1 - r) * ART_W + x) * 4,
                on = mask[o + 3] === 0;
              px.push(on ? img[o] : 0, on ? img[o + 1] : 0, on ? img[o + 2] : 0, on ? 255 : 0);
            }
          out.push([want, h, w, ...px]);
          continue;
        }
        out.push(x1 < 0 ? [want, 0, 0] : [want, base - top, x1 - x0 + 1]);
      }
      return out;
    },
    slotNames: () => DEFS.map((d) => d.name),
    /**
     * A sprite walked up to, from where it is first drawn to as near as its list draws it, alone
     * against the sky but otherwise as the page draws it: with its list's fades (trees from 10 m,
     * cover from 3 m; `flags` as an instance's, e.g. 1 mirrored, 16384 cover only near tiles hold),
     * in parts near the camera, and in pixels twice or more the size past its tallest drawing. At
     * each step (1% nearer, or 0.1 px taller while it is tiny; `step` sets the share), up to `maxPx`
     * tall: how far it stands (m), how tall it should be (px), and what it drew (from the ID pass):
     * its height and width (px) and how many pixels. `side` stands it off the middle of the view
     * (a share of the way to the edge).
     */
    walk(name: string, o: { flags?: number; list?: "trees" | "cover"; side?: number; maxPx?: number; step?: number } = {}) {
      const slot = SLOTS.get(name);
      if (slot === undefined) return null;
      const H = DEFS[slot].worldH,
        list = o.list ?? (slot < TREE_END ? "trees" : "cover"),
        near = list === "trees" ? 10 : 3,
        far = list === "trees" ? TREE_FAR : COVER_FAR,
        maxPx = Math.min(o.maxPx ?? 560, ART_H - 40),
        step = o.step ?? 0.01,
        tan = Math.tan(FOV / 2),
        c: Camera = { x: 0, y: 20000, z: 0, yaw: 0, hz: HORIZON },
        before = renderer.crop,
        out: number[][] = [];
      for (let want = 0.5; want <= maxPx; want = Math.max(want * (1 + step), want + 0.1)) {
        const d = (H * F) / want;
        if (d < near * 0.9) break;
        if (d > far) continue;
        const base = Math.min(ART_H - 10, Math.round(want) + 20),
          x = (o.side ?? 0) * d * tan,
          data = Float32Array.of(x, c.y - ((base - HORIZON) * d) / F, d, H, slot, o.flags ?? 0),
          cx = Math.round(ART_W / 2 + (F * x) / d),
          w = Math.min(ART_W, Math.ceil(want * 4 + 40)),
          x0 = Math.max(0, Math.min(ART_W - w, cx - (w >> 1))),
          y0 = Math.max(0, Math.floor(base - want * 1.3 - 20)),
          r = [x0, y0, w, Math.min(ART_H - y0, base + 4 - y0)];
        growthList = renderer.sprites(data, growthList ?? undefined);
        // (The whole frame, reading back only round the sprite: under ANGLE on SwiftShader a frame
        // cropped to part of the view does not always draw its sky there.)
        renderer.crop = null;
        renderer.draw(c, [{ sprites: growthList, near, far }], { bands: false, wall: false, time: 0, spritesOnly: true, ids: 0 }, partsFrame(c, [{ data, near, far }]));
        const img = renderer.readArt(r);
        let n = 0,
          top = 1e9,
          bottom = -1,
          left = 1e9,
          right = -1;
        for (let yy = 0; yy < r[3]; yy++)
          for (let xx = 0; xx < r[2]; xx++) {
            if (img[(yy * r[2] + xx) * 4 + 3] !== 0) continue;
            const row = r[1] + r[3] - 1 - yy;
            n++;
            top = Math.min(top, row);
            bottom = Math.max(bottom, row);
            left = Math.min(left, xx);
            right = Math.max(right, xx);
          }
        out.push([Math.round(d * 100) / 100, Math.round(want * 100) / 100, n ? bottom - top + 1 : 0, n ? right - left + 1 : 0, n]);
      }
      renderer.crop = before;
      return out;
    },
    /** The saved land: where this visit's came from ("saved" or "made"), and what is saved now. */
    async saved() {
      return { landFrom, spritesFrom, code: LAND_META.code, spriteCode: SPRITE_META.code, records: await list() };
    },
    /** The ground cover as last handed to the GPU (x, y, z, height, slot, flags each), for checks;
     * kept from the first call on. */
    drawnCover() {
      keepDrawn = true;
      return drawnCover;
    },
    /** Tiles of ground cover the view still waits for (made a few a frame after a seek). */
    get coverPending() {
      return coverNeed ? coverNeed.filter((t) => !coverCache.has(t.k)).length : 0;
    },
    /** Make the next frame's ground cover all at once (for checks: no waiting a few tiles a frame). */
    coverNow() {
      coverHave = false;
    },
    /** Forget every tile of ground cover made so far, as a page just opened has none: the next
     * frame makes those in view all at once, as on arriving, and the rest are made as the view
     * needs them (for checks that walk a stretch already walked, so it shows as it does the first
     * time). */
    forgetCover() {
      coverCache.clear();
      coverStale.clear();
      coverFine.clear();
      coverKey = "";
      coverHave = false;
    },
    /** What the 32 m tile of ground cover at a point holds, by drawing (and its flags, as given). */
    coverAt(x: number, z: number) {
      const t = coverTile(Math.floor(x / TILE), Math.floor(z / TILE), false),
        n: Record<string, number> = {},
        flags: number[] = [];
      for (let i = 0; i < t.length; i += 6) {
        const k = DEFS[t[i + 4]].name;
        n[k] = (n[k] ?? 0) + 1;
        if (isRock(t[i + 4])) flags.push(t[i + 5]);
      }
      return { n, flags: flags.slice(0, 12) };
    },
    /** The cover's cost as the camera moves on a tile at a time: the time each call takes (ms) until
     * the new list is ready, and how many sprites it holds. */
    coverCost(steps = 6) {
      const out: { calls: number[]; n: number }[] = [],
        c = renderCamera();
      for (let k = 1; k <= steps; k++) {
        const x = c.x + Math.sin(c.yaw) * TILE * k,
          z = c.z + Math.cos(c.yaw) * TILE * k,
          calls: number[] = [];
        let r: Float32Array | null = null;
        while (!r && calls.length < 200) {
          const t0 = performance.now();
          r = coverAround(x, z, c.yaw);
          calls.push(Math.round((performance.now() - t0) * 10) / 10);
        }
        out.push({ calls, n: r ? r.length / 6 : -1 });
      }
      return out;
    },
    /** What the fine grid holds: its place, and how many cells of each kind and biome. */
    probe() {
      const kinds: Record<number, number> = {},
        biomes: Record<number, number> = {};
      for (let i = 0; i < FINE_K.length; i++) {
        kinds[FINE_K[i]] = (kinds[FINE_K[i]] ?? 0) + 1;
        biomes[FINE_B[i]] = (biomes[FINE_B[i]] ?? 0) + 1;
      }
      return { grids: GRIDS.map((g) => ({ ...g })), cam: { ...cam }, ground: surfaceAt(cam.x, cam.z), kinds, biomes };
    },
    /** Stop the loop (for slow software GL in checks); step() then advances by dt seconds of real time and draws once. */
    hold() {
      hold = true;
    },
    /** Move on by dt seconds (after hold()), drawing the frame unless `draw` is false (much faster
     * under software GL: draw only the frames a check looks at). */
    step(dt: number, draw = true) {
      drawThis = draw;
      try {
        frame(performance.now(), dt);
      } finally {
        drawThis = true;
      }
    },
    /**
     * The ID pass: the last frame drawn again with each sprite of one list (0 trees, 1 ground cover,
     * 2 the party) and every tree or shrub in parts marking its own pixels; for each that shows (in
     * the crop, if set): which it is, where it stands, and the pixels it covers (behind what stands
     * in front of it): their count and its top and bottom rows and leftmost and rightmost columns.
     * Rows count from the top. (The frame on screen is left as the ID pass drew it.)
     */
    idFrame(list = 1) {
      const rc = lastRc,
        data = list === 1 ? lastCover : list === 0 ? lastTrees : list === 3 ? lastAnimalData : null;
      drawFrame(rc, { ids: list });
      const r = renderer.crop ?? [0, 0, ART_W, ART_H],
        img = renderer.readArt(r),
        pf = partsFrame(rc, lastPartsIn),
        at = new Map<number, number[]>();
      for (let y = 0; y < r[3]; y++)
        for (let x = 0; x < r[2]; x++) {
          const o = (y * r[2] + x) * 4;
          if (img[o + 3] !== 0) continue;
          const id = img[o] | (img[o + 1] << 8) | (img[o + 2] << 16),
            row = r[1] + r[3] - 1 - y,
            col = r[0] + x;
          let a = at.get(id);
          if (!a) at.set(id, (a = [0, 1e9, -1, 1e9, -1]));
          a[0]++;
          a[1] = Math.min(a[1], row);
          a[2] = Math.max(a[2], row);
          a[3] = Math.min(a[3], col);
          a[4] = Math.max(a[4], col);
        }
      const out: { x: number; y: number; z: number; h: number; slot: number; flags: number; parts: boolean; n: number; top: number; bottom: number; left: number; right: number }[] = [];
      for (const [id, a] of at) {
        let src: ArrayLike<number> | null, i: number;
        const parts = id >= 0x800000;
        if (parts) {
          const k = id - 0x800000,
            l = pf.trees[k * 8 + 6];
          if (l !== list) continue;
          src = pf.trees;
          i = k * 8;
        } else {
          src = data;
          i = (id - 1) * 6;
        }
        if (!src) continue;
        out.push({ x: src[i], y: src[i + 1], z: src[i + 2], h: src[i + 3], slot: src[i + 4], flags: src[i + 5], parts, n: a[0], top: a[1], bottom: a[2], left: a[3], right: a[4] });
      }
      return { cam: { ...rc, hz: rc.hz ?? HORIZON }, F, seen: out };
    },
    /**
     * One ground-cover sprite of the last frame drawn alone (no other sprites, trees or party; the
     * land still in front of it), measured as idFrame measures: its pixels, top, bottom, left and
     * right. Null if it is not in the last frame's cover, or shows nothing alone (drawn in parts
     * near the camera, or behind the land). For checks: a sprite that shrinks in the world but not
     * alone was covered by something in front of it. `whole`: the same drawn with no land, so one
     * partly behind the land shows as bigger there.
     */
    idSolo(x: number, z: number, slot: number) {
      const rc = lastRc;
      let i = -1;
      for (let k = 0; k < lastCover.length && i < 0; k += 6) if (Math.abs(lastCover[k] - x) < 0.005 && Math.abs(lastCover[k + 2] - z) < 0.005 && lastCover[k + 4] === slot) i = k;
      if (i < 0) return null;
      soloNone ??= renderer.sprites(new Float32Array(0));
      soloList = renderer.sprites(lastCover.slice(i, i + 6), soloList ?? undefined);
      const measure = (spritesOnly: boolean) => {
        renderer.draw(
          rc,
          [
            { sprites: soloNone!, near: treeNear(rc), fade: treeFade(rc), far: TREE_FAR },
            { sprites: soloList!, near: 3, far: COVER_FAR },
            { sprites: soloNone!, near: 1.5, far: 20000 },
          ],
          { bands: opt.bands, wall: false, path: opt.path, time: simTime, ids: 1, spritesOnly },
          partsFrame(rc, []),
        );
        const r = renderer.crop ?? [0, 0, ART_W, ART_H],
          img = renderer.readArt(r),
          a = [0, 1e9, -1, 1e9, -1];
        for (let y = 0; y < r[3]; y++)
          for (let x = 0; x < r[2]; x++) {
            if (img[(y * r[2] + x) * 4 + 3] !== 0) continue;
            const row = r[1] + r[3] - 1 - y,
              col = r[0] + x;
            a[0]++;
            a[1] = Math.min(a[1], row);
            a[2] = Math.max(a[2], row);
            a[3] = Math.min(a[3], col);
            a[4] = Math.max(a[4], col);
          }
        return a[0] ? { n: a[0], top: a[1], bottom: a[2], left: a[3], right: a[4] } : null;
      };
      // (And with no land at all: whole, so a check can tell a sprite partly behind the land.)
      const withLand = measure(false);
      return withLand ? { ...withLand, whole: measure(true) } : null;
    },
    /**
     * How the camera's frame stands (for checks; arithmetic, nothing drawn): how much of the party
     * is in frame (points at foot and head of each walker), how much is hidden from the camera
     * (by trees or the land), how much of the frame is sky above the land's skyline, how much is
     * land within 40 m, and the things near enough to the camera to be fading out (see-through)
     * and over 120 px tall: how many, and the tallest (px).
     */
    /** Follow as it stands against the spot chosen for it at the same distance: both, and their stats. */
    followCheck() {
      const L = routeAt(s),
        depth = (L.x - cam.x) * Math.sin(cam.yaw) + (L.z - cam.z) * Math.cos(cam.yaw),
        spot = { ...followSpot(followYaw, followUp, depth), hz: 0 };
      spot.hz = hzFor(spot);
      return { cam: { ...cam }, depth, spot, camStats: frameStats(renderCamera(), 12), spotStats: frameStats(spot, 12) };
    },
    cameraReport(why = true) {
      const rc = renderCamera();
      if (!why) return { s: Math.round(s), shot: current, place: BIOME_DEFS[biomeAt(routeAt(s).x, routeAt(s).z)].name, ...frameStats(rc) };
      // (And what the other shot would show from its best spot, and the scores Auto weighs.)
      const t0 = performance.now(),
        f = chooseFollow(),
        t1 = performance.now(),
        t = chooseTrail(),
        ms = [t1 - t0, performance.now() - t1],
        other = current === "trail" ? frameStats(followSpot(f.yaw, f.up), 12) : frameStats(trailSpot(t.k), 12);
      return { s: Math.round(s), shot: current, place: BIOME_DEFS[biomeAt(routeAt(s).x, routeAt(s).z)].name, ...frameStats(rc), other, followScore: f.score, trailScore: t.score, followPick: { yaw: f.yaw, up: f.up, poor: f.poor }, trailPick: t.k, ms };
    },
    /** Every spot the director weighs here, each with its place, horizon row and stats: Follow's
     * (turned `off` from the route's way, `up` m higher, judged from `back` m as chooseFollow does)
     * and Trail's (TRAIL_TRY's k). */
    views() {
      const base = stretch(s, 600).yaw,
        out: Record<string, unknown>[] = [],
        party = { ...routeAt(s), y: partyY(s) };
      for (const up of [0, 40])
        for (const off of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.57, -1.57, 2.1, -2.1, 2.6, -2.6, Math.PI])
          for (const k of [0, 0.5, 1]) {
            const c = followSpot(base + off, up, followBack(up) + FOLLOW_LAG * k),
              st = frameStats(c, 12);
            out.push({ shot: "follow", off, up, k, x: c.x, y: c.y, z: c.z, hz: hzFor(c), score: viewScore(st), ...st });
          }
      for (let k = 0; k < TRAIL_TRY.length; k++) {
        const c = trailSpot(k),
          st = frameStats(c, 12);
        out.push({ shot: "trail", k, x: c.x, y: c.y, z: c.z, hz: hzFor(c), score: viewScore(st), ...st });
      }
      return { party: { x: party.x, y: party.y, z: party.z }, base, views: out };
    },
    /** The camera the last frame was made for (drawn or not), and the lens (F, px per unit at 1 m). */
    camera: () => ({ ...lastRc, hz: lastRc.hz ?? HORIZON, F }),
    /** The ground cover as last handed to the GPU (x, y, z, height, slot, flags each; a copy). */
    cover: () => lastCover.slice(),
    /**
     * What the last frame drew (or would have): the trees and the cover as handed to the GPU (the
     * buffers themselves, not copies: they stand only until the next list is made; x, y, z,
     * height, slot, flags each), each list's fades (near, the fade's length, far; the far fade is
     * its last 15%), the camera and lens, and for telling what changed: how many fine grids have
     * been swapped in so far, tiles waiting to be made again, and whether some far tiles are still
     * left out.
     */
    drawn: () => ({
      cam: { ...lastRc, hz: lastRc.hz ?? HORIZON },
      F,
      trees: lastTrees,
      cover: lastCover,
      treeFades: [treeNear(lastRc), treeFade(lastRc), TREE_FAR],
      coverFades: [3, 1.5, COVER_FAR],
      fineSwaps,
      fine: { x0: GRIDS[0].x0, z0: GRIDS[0].z0, span: GRIDS[0].cell * GRIDS[0].n },
      stale: coverStale.size,
      farLeft: coverNearDone && coverNeed !== null,
      /** Was the cover tile at (tx, tz) as drawn made from the fine grid (or from the land's
       * coarse kinds, beyond it)? */
      madeFine: (tx: number, tz: number) => coverFine.has((tz * 100000 + tx) * 2) || coverFine.has((tz * 100000 + tx) * 2 + 1),
      /** The cover tile at (tx, tz): each way made (near, far): whether it is, from the fine grid,
       * and waiting to be made again; and which way the view wants it (null: not in view). */
      tileState(tx: number, tz: number) {
        const k = (tz * 100000 + tx) * 2,
          w = coverNeedAll?.find((t) => t.tx === tx && t.tz === tz);
        return {
          near: [coverCache.has(k), coverFine.has(k), coverStale.has(k)],
          far: [coverCache.has(k + 1), coverFine.has(k + 1), coverStale.has(k + 1)],
          want: w ? (w.far ? "far" : "near") : null,
        };
      },
    }),
    /** What the last frame draws in parts: x, y, z, height, slot, flags, list (0 trees, 1 cover)
     * each; and each slot's sizes in parts (T to K px, T 0 for none). */
    parts() {
      const t = partsFrame(lastRc, lastPartsIn).trees,
        out: number[] = [];
      for (let k = 0; k < t.length; k += 8) out.push(t[k], t[k + 1], t[k + 2], t[k + 3], t[k + 4], t[k + 5], t[k + 6]);
      return { trees: out, T: PLANS.map((p) => p?.T ?? 0), K: PLANS.map((p) => p?.K ?? 0) };
    },
    /** The land as made (per world cell: heights, water), and at a point the ground's height, its
     * water's level (-1e9 for none), which water (0 none, 1 lake, 2 sea, 3 river) and how far the
     * nearest river's channel is (its edge 0, negative inside). */
    land: () => land(),
    groundAt: (x: number, z: number) => {
      const h = ground(x, z);
      return [h, G.level, G.level < h ? 0 : G.lake ? 1 : G.sea ? 2 : 3, G.river - G.rw];
    },
    /** The ground kind (KIND) and biome the ground cover sees at x, z, from the fine grid (-1 outside it). */
    kindAt: (x: number, z: number) => {
      if (!inside(0, x, z)) return [-1, -1];
      const ri = Math.round((z - FINE.z0) / FINE.cell) * FINE.n + Math.round((x - FINE.x0) / FINE.cell);
      return [FINE_K[ri], FINE_B[ri]];
    },
    /** The ground as drawn for the last frame (its terrain patches) at each point [x, z, ..]: its
     * height, and the spacing of the patch's vertices there (0 where no patch is drawn). */
    groundUnder(pts: number[]) {
      const P = renderer.patches(lastRc),
        out: number[] = [];
      // As the terrain's vertex shader reads the grids.
      const at = (sp: number, x: number, z: number) => (sp < 12 && inside(0, x, z) ? heightIn(0, x, z) : sp < 90 && inside(1, x, z) ? heightIn(1, x, z) : heightIn(2, x, z));
      for (let j = 0; j < pts.length; j += 2) {
        const x = pts[j],
          z = pts[j + 1];
        let h = NaN,
          spAt = 0;
        for (let k = 0; k < P.length; k += 4) {
          const x0 = P[k],
            z0 = P[k + 1],
            size = P[k + 2];
          if (x < x0 || z < z0 || x >= x0 + size || z >= z0 + size) continue;
          const sp = size / 32,
            fi = (x - x0) / sp,
            fj = (z - z0) / sp,
            i0 = Math.floor(fi),
            j0 = Math.floor(fj),
            u = fi - i0,
            v = fj - j0,
            ax = x0 + i0 * sp,
            az = z0 + j0 * sp,
            a = at(sp, ax, az),
            b = at(sp, ax + sp, az),
            c = at(sp, ax, az + sp),
            d = at(sp, ax + sp, az + sp);
          // Each cell is two triangles, split from (i + 1, j) to (i, j + 1).
          h = u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
          spAt = sp;
          break;
        }
        out.push(h, spAt);
      }
      return out;
    },
    crop(r: number[] | null) {
      renderer.crop = r;
    },
    unexplained,
    check: (o = {}) => runCheck(o),
    /** Trees in view this frame by size on screen (px): how many reach each size, by kind. */
    treeSizes(limits = [24, 64, 96, 128, 192, 256]) {
      const c = renderCamera(),
        fx = Math.sin(c.yaw),
        fz = Math.cos(c.yaw),
        rx = Math.cos(c.yaw),
        rz = -Math.sin(c.yaw),
        n = treeAll.length / 6,
        out = limits.map(() => 0),
        byKind = limits.map(() => [0, 0, 0, 0, 0, 0, 0]);
      for (let i = 0; i < n; i++) {
        const ex = treeAll[i * 6] - c.x,
          ez = treeAll[i * 6 + 2] - c.z,
          vz = ex * fx + ez * fz;
        if (vz < 1.5) continue;
        const sx = ART_W / 2 + (F * (ex * rx + ez * rz)) / vz,
          want = (treeAll[i * 6 + 3] * F) / vz;
        if (sx < -want || sx > ART_W + want) continue;
        limits.forEach((L, k) => {
          if (want >= L) {
            out[k]++;
            byKind[k][Math.floor(treeAll[i * 6 + 4] / 3)]++;
          }
        });
      }
      return { limits, out, byKind };
    },
  },
});
