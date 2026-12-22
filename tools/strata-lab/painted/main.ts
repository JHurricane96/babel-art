// The painted page (docs/strata-painted-vista.md, stage 1): one place in the day's world, painted, live, to look around in.
// Workers make the world, find its places and build the land round the one shown; the rest is on the graphics card.
//
//   ?seed=YYYYMMDD  a given day     ?place=N  start there     ?w=&h=  a fixed picture size     ?hold  step it from outside
import * as THREE from "three";
import { BIOMES } from "../../../engine/strata/biomes";
import { FORMAT, load, save } from "../vista/cache";
import { GRIDS, type GridSpec } from "../vista/common";
import { type LandData, setLand, worldSize } from "../vista/land";
import { EYE } from "../concept/stage/flow";
import { FINE, Styler } from "../concept/stage/looks";
import { AIR, rough } from "../concept/stage/wind";
import { Develop, Light, WEATHER, lit, skyMesh, SKY, SKYAT } from "./air";
import { Grids, terrain } from "./ground";
import { Grass, REACH, SEEDS, Wood } from "./plants";
import { TREE_KINDS } from "../vista/common";
import { PAINTED } from "../concept/models/painted-kinds";
import type { Spot } from "./survey";

declare const WORKER_SOURCE: string;
declare const LAND_CODE: string;
const $ = (id: string) => document.getElementById(id)!,
  Q = new URLSearchParams(location.search),
  deg = Math.PI / 180;

// ---- Workers -----------------------------------------------------------------------------------------
const url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" })),
  nW = Math.max(2, Math.min(8, (navigator.hardwareConcurrency || 4) - 1));
interface Job { msg: any; ok: (d: any) => void; no: (e: Error) => void }
const queue: Job[] = [],
  idle: Worker[] = [],
  busy = new Map<Worker, Job>(),
  workers = Array.from({ length: nW }, () => {
    const w = new Worker(url);
    w.onmessage = (e) => {
      if (e.data.progress !== undefined) return say(`Making today's world… ${Math.round(e.data.progress * 100)}%`);
      const j = busy.get(w)!;
      busy.delete(w);
      idle.push(w);
      if (e.data.error) j.no(new Error(`${j.msg.type}: ${e.data.error}`));
      else j.ok(e.data);
      pump();
    };
    w.onerror = (e) => fail(new Error(`a worker: ${e.message}`));
    idle.push(w);
    return w;
  });
const pump = () => {
    while (idle.length && queue.length) {
      const w = idle.pop()!,
        j = queue.shift()!;
      busy.set(w, j);
      w.postMessage(j.msg);
    }
  },
  ask = (msg: any) => new Promise<any>((ok, no) => (queue.push({ msg, ok, no }), pump()));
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
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.info.autoReset = false;
const scene = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(45, 16 / 9, 0.3, 90000),
  light = new Light(renderer),
  grids = new Grids(),
  land = terrain(lit, SKY, SKYAT),
  /** A phone or a tablet: less grass, and drawn smaller to begin with. */
  lite = matchMedia("(pointer: coarse)").matches && !Q.has("hold"),
  grass = new Grass(lite ? 0.4 : 1),
  sky = skyMesh();
let wood = new Wood(light.casters);
scene.add(light.sun, light.sun.target, light.hemi, light.flash, light.flash.target, land.mesh, grass.group, wood.group, sky);

let origin = { x: 0, z: 0 },
  places: Spot[] = [],
  here = 0,
  weather: keyof typeof WEATHER = "storm",
  smear = 1,
  floor = 0;
/** Where we stand (from the origin, z north) and look. */
const eye = { x: 0, z: 0, up: 4.6, yaw: 0, pitch: 0 };

// ---- The picture ------------------------------------------------------------------------------------------
let dev: Develop | undefined,
  style: Styler | undefined,
  scale = Number(Q.get("scale") ?? (lite ? 0.55 : 0.85)),
  size = { w: 0, h: 0 };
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
  cam.fov = w >= h ? 45 : 58;
  cam.updateProjectionMatrix();
  dev?.dispose();
  dev = new Develop(w, h, cam);
  dev.set(WEATHER[weather], floor);
  style = new Styler("paint", w, h, 0.75, smear);
}
/** Where the sun stands for a view, as a painter would have it: off to one side and behind us, where it lights the most of
 * what lies in front. Hills to that side may be in its way, so each side is tried against the land. */
function sunFor(w: (typeof WEATHER)["storm"]) {
  const p = places[here],
    az = p.az / deg;
  let best = { off: w.sun.off, el: w.sun.el, s: -9, lit: 1 };
  for (const off of [216, 232, 144, 128, 200, 160, 250, 110])
    for (const el of [w.sun.el, w.sun.el + 9, w.sun.el + 20]) {
      const a = (az + off) * deg,
        up = Math.tan(el * deg);
      let lit = 0,
        n = 0;
      for (const [d, r, k] of [[8, 0, 2], [20, 8, 2], [30, -12, 2], [60, 20, 2], [90, -30, 1.5], [150, 0, 1.5], [260, 70, 1], [260, -70, 1], [500, 0, 1], [900, 200, 1], [900, -200, 1], [1800, 0, 1]]) {
        const x = p.x + Math.sin(p.az) * d + Math.cos(p.az) * r,
          z = p.z + Math.cos(p.az) * d - Math.sin(p.az) * r,
          h = grids.height(x, z) + 1.5;
        let free = 1;
        for (let t = 12; t < 12000; t *= 1.25) if (grids.height(x + Math.sin(a) * t, z + Math.cos(a) * t) > h + up * t) (free = 0), (t = 1e9);
        lit += free * k;
        n += k;
      }
      const s = lit / n - 0.0016 * Math.abs(off - 216) * (off < 180 ? 0.6 : 1) - 0.009 * (el - w.sun.el);
      if (s > best.s) best = { off, el, s, lit: lit / n };
    }
  return best;
}
function dress() {
  const s = sunFor(WEATHER[weather]);
  light.set(WEATHER[weather], (places[here]?.az ?? 0) / deg, s, { x: eye.x, z: eye.z });
  dev?.set(WEATHER[weather], floor);
  renderer.shadowMap.needsUpdate = true;
}
const half = () => Math.atan(Math.tan((cam.fov * deg) / 2) * cam.aspect);

/** Lightning: when, in a storm; each stroke flares, dies and flares again. */
const flash = (t: number) => {
  if (!light.storm) return 0;
  let k = 0;
  for (const [every, at] of [[17, 4.4], [23, 13.3], [31, 21]]) {
    const u = ((t - at) % every + every) % every;
    for (const [d, a] of [[0, 1], [0.1, 0.55], [0.19, 0.9]]) if (u >= d) k = Math.max(k, a * Math.exp(-(u - d) / 0.075));
  }
  return k;
};
let time = 0,
  frames = 0;
function draw(dt: number) {
  time += dt;
  frames++;
  renderer.info.reset();
  AIR.wasT.value = AIR.windT.value;
  AIR.windT.value = time;
  const x = eye.x,
    z = eye.z,
    y = grids.height(x + origin.x, z + origin.z) + eye.up,
    fwd = new THREE.Vector3(Math.sin(eye.yaw) * Math.cos(eye.pitch), Math.sin(eye.pitch), -Math.cos(eye.yaw) * Math.cos(eye.pitch));
  cam.position.set(x, frames < 3 ? y : cam.position.y + (y - cam.position.y) * Math.min(1, dt * 5 + (dt ? 0 : 1)), -z);
  cam.lookAt(cam.position.clone().add(fwd));
  cam.updateMatrixWorld();
  EYE.value.copy(cam.position);
  const at = { x, z, yaw: eye.yaw };
  land.aim(at, half(), 5.5 / (size.h * 1.2));
  wood.see(at, half());
  grass.see(renderer, at, half(), rough());
  const f = flash(time);
  light.flash.intensity = f * 2.2;
  if (light.storm && (f > 0.02 || frames % 3 === 1)) light.storm.draw(renderer, time, f, stormAt());
  light.follow(cam.position, fwd.setY(0).normalize(), true);
  renderer.shadowMap.needsUpdate = true;
  dev!.run(renderer, scene, cam);
  style!.draw({ renderer, world: scene, cam, mats: {}, sky, img: dev!.out.texture, depth: dev!.main.depthTexture!, W: dev!.out.width, H: dev!.out.height }, { png: false, flicker: false });
}
/** Where in the storm the lightning is (km from us). */
const stormAt = (): [number, number, number] => {
  const a = (places[here]?.az ?? 0) + 6 * deg;
  return [Math.sin(a) * 7.4, 1.6, -Math.cos(a) * 7.4];
};

// ---- Going somewhere ----------------------------------------------------------------------------------------
const spec = (gi: number, x: number, z: number): GridSpec => {
  const g = GRIDS[gi],
    S = worldSize(),
    span = g.cell * g.n,
    at = (v: number) => Math.floor(Math.min(S - span, Math.max(0, v - span / 2)) / g.cell) * g.cell;
  return gi === 2 ? { x0: 0, z0: 0, cell: S / g.n, n: g.n } : { x0: at(x), z0: at(z), cell: g.cell, n: g.n };
};
let trip = 0,
  far = false;
async function go(i: number) {
  const p = places[i],
    my = ++trip,
    made: Float32Array[] = [];
  here = i;
  $("place").textContent = `${BIOMES[p.biome].name}, ${(p.at / 1000).toFixed(1)} km`;
  say("Building the land…");
  const jobs: { gi: number; r0: number; r1: number; s: GridSpec }[] = [];
  for (const gi of far ? [1, 0] : [2, 1, 0]) {
    const s = spec(gi, p.x, p.z);
    for (let r = 0; r < s.n; r += 128) jobs.push({ gi, r0: r, r1: Math.min(s.n, r + 128), s });
  }
  let left = jobs.length;
  const bands = await Promise.all(
    jobs.map((j) =>
      ask({ type: "band", gi: j.gi, r0: j.r0, r1: j.r1, spec: j.s }).then((d) => {
        if (my === trip) say(`Building the land… ${Math.round((1 - --left / jobs.length) * 100)}%`);
        return { j, b: d.band };
      }),
    ),
  );
  if (my !== trip) return;
  origin = { x: Math.round(p.x), z: Math.round(p.z) };
  for (const { j, b } of bands) {
    grids.fill(j.gi, j.r0, b);
    if (b.trees) made.push(b.trees);
  }
  for (let gi = 0; gi < 3; gi++) grids.ready(gi, gi === 2 && far ? GRIDS[2] : spec(gi, p.x, p.z), origin.x, origin.z);
  far = true;
  grids.rock(L.rock, L.n, L.cell, origin.x, origin.z);
  const T = new Float32Array(made.reduce((n, t) => n + t.length, 0));
  made.reduce((o, t) => (T.set(t, o), o + t.length), 0);
  // the trees that grow here, each kind in a few shapes and three versions
  scene.remove(wood.group);
  light.casters.clear();
  wood = new Wood(light.casters);
  scene.add(wood.group);
  await Promise.all(Wood.kindsIn(T).flatMap((k) => Array.from({ length: SEEDS }, (_, s) => [0, 1, 2].map((lod) => ask({ type: "tree", kind: k, seed: s, lod }).then((d) => my === trip && wood.add(k, s, lod, d.tree)))).flat()));
  if (my !== trip) return;
  wood.plant(T, origin.x, origin.z);
  grass.again();
  Object.assign(eye, { x: p.x - origin.x, z: p.z - origin.z, yaw: p.az, pitch: -0.03 });
  frames = 0;
  // the lowest land in the middle distance is where the air lies thickest
  floor = Math.min(...Array.from({ length: 40 }, (_, k) => grids.height(p.x + Math.sin(p.az) * k * 150, p.z + Math.cos(p.az) * k * 150)));
  dress();
  style = undefined;
  size = { w: 0, h: 0 };
  resize();
  say("");
}

// ---- The day -----------------------------------------------------------------------------------------------
const now = new Date(),
  asked = Q.get("seed"),
  SEED = asked && /^\d{8}$/.test(asked) ? Number(asked) : now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate(),
  N = 512,
  META = { format: FORMAT, code: typeof LAND_CODE === "string" ? LAND_CODE : "dev", seed: SEED, n: N };
let L: LandData;
const t0 = performance.now(),
  marks: Record<string, number> = {},
  mark = (k: string) => (marks[k] = Math.round(performance.now() - t0));
async function start() {
  if (!renderer.getContext().getExtension("EXT_color_buffer_float")) return say("This device's graphics cannot draw the painted land. A computer or a newer phone can.");
  say("Making today's world…");
  const saved = await load<LandData>("land", META, (v) => (v as LandData)?.n === N && (v as LandData).h?.length === N * N);
  L = saved ?? (await ask({ type: "world", seed: SEED, n: N })).land;
  mark("world");
  setLand(L);
  // (each worker gets it: a job apiece, all taken before any comes back)
  await Promise.all(workers.map(() => ask({ type: "land", data: L })));
  if (!saved) setTimeout(() => void save("land", META, L), 3000);
  say("Finding places…");
  places = (await ask({ type: "places", land: L, km: 40 })).spots;
  mark("places");
  if (!places.length) throw new Error("today's walk has no view");
  const want = Q.get("place"),
    best = places.reduce((a, p, i) => (p.score > places[a].score ? i : a), 0);
  await go(want !== null ? Math.min(places.length - 1, Math.max(0, Number(want))) : best);
  mark("ready");
}

// ---- Looking around -------------------------------------------------------------------------------------------
const keys = new Set<string>();
addEventListener("keydown", (e) => !e.metaKey && !e.ctrlKey && keys.add(e.key.toLowerCase()));
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
addEventListener("blur", () => keys.clear());
let drag: { x: number; y: number; id: number } | undefined;
canvas.addEventListener("pointerdown", (e) => {
  drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const k = (cam.fov * deg) / canvas.clientHeight;
  eye.yaw -= (e.clientX - drag.x) * k;
  eye.pitch = Math.max(-0.7, Math.min(0.7, eye.pitch + (e.clientY - drag.y) * k));
  drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
});
for (const n of ["pointerup", "pointercancel"]) canvas.addEventListener(n, () => (drag = undefined));
let walking = 0;
const hold = (id: string, v: number) => {
  const b = $(id);
  b.addEventListener("pointerdown", (e) => ((walking = v), (e.target as HTMLElement).setPointerCapture(e.pointerId)));
  for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(n, () => (walking = 0));
};
hold("walk", 1);
function move(dt: number) {
  const f = (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0) + walking,
    s = (keys.has("d") ? 1 : 0) - (keys.has("a") ? 1 : 0),
    v = (keys.has("shift") ? 30 : 7) * dt;
  eye.yaw += ((keys.has("arrowright") ? 1 : 0) - (keys.has("arrowleft") ? 1 : 0)) * dt * 0.8;
  if (keys.has("e")) eye.up = Math.min(60, eye.up + v);
  if (keys.has("q")) eye.up = Math.max(1.7, eye.up - v);
  const x = eye.x + (Math.sin(eye.yaw) * f + Math.cos(eye.yaw) * s) * v,
    z = eye.z + (Math.cos(eye.yaw) * f - Math.sin(eye.yaw) * s) * v;
  // (stay well inside the fine land)
  if (Math.abs(x) < 1500 && Math.abs(z) < 1500) (eye.x = x), (eye.z = z);
}
const press = (id: string, f: () => void) => ($(id).onclick = f),
  step = (d: number) => void go((here + d + places.length) % places.length).catch(fail);
press("prev", () => step(-1));
press("next", () => step(1));
for (const b of Array.from(document.querySelectorAll<HTMLButtonElement>("[data-weather]")))
  b.onclick = () => {
    weather = b.dataset.weather as typeof weather;
    shown();
    if (places.length) dress();
  };
function shown() {
  for (const b of Array.from(document.querySelectorAll<HTMLElement>("[data-weather]"))) b.setAttribute("aria-pressed", String(b.dataset.weather === weather));
}
shown();
addEventListener("resize", () => dev && resize());

// ---- The loop ----------------------------------------------------------------------------------------------------
/** Frames take what they take; the picture is drawn smaller or larger to hold about 30 a second or better. */
let was = 0,
  slow = 0,
  quick = 0,
  mean = 33;
function loop(t: number) {
  requestAnimationFrame(loop);
  // (nothing is painted under the loading note: the land comes sooner)
  if (!dev || Q.has("hold") || document.hidden || !$("loading").hidden) return void (was = t);
  const dt = Math.min(0.1, (t - was) / 1000);
  if (dt < 0.012) return;
  was = t;
  mean += (dt * 1000 - mean) * 0.05;
  move(dt);
  draw(dt);
  if (frames % 20 === 0) $("speed").textContent = `${Math.round(1000 / mean)} fps, ${size.w} × ${size.h}`;
  if (Q.has("w")) return;
  slow = mean > 38 ? slow + 1 : 0;
  quick = mean < 18.5 ? quick + 1 : 0;
  if (slow > 45 && scale > 0.36) (scale = Math.max(0.35, scale * 0.82)), (slow = 0), (mean = 30), resize();
  else if (quick > 240 && scale < 1) (scale = Math.min(1, scale * 1.15)), (quick = 0), (mean = 25), resize();
}
requestAnimationFrame(loop);
start().catch(fail);

/** For checks, from outside: step it, look at it, time it. */
(window as any).painted = {
  ready: () => !!dev && $("loading").hidden,
  marks,
  places: () => places.map((p) => ({ ...p, name: BIOMES[p.biome].name })),
  go,
  eye,
  draw,
  set: (o: { weather?: typeof weather; smear?: number; time?: number }) => {
    if (o.weather) (weather = o.weather), dress();
    if (o.smear !== undefined) (smear = o.smear), (style = new Styler("paint", size.w, size.h, 0.75, smear));
    if (o.time !== undefined) (time = o.time), (AIR.windT.value = o.time);
  },
  size: (w: number, h: number) => {
    Q.set("w", String(w)), Q.set("h", String(h));
    resize();
  },
  stats: () => ({ size, tufts: grass.tufts, trees: wood.drawn, tris: renderer.info.render.triangles, calls: renderer.info.render.calls, FINE }),
  renderer,
  wood: () => wood,
  reach: REACH,
  origin: () => origin,
  kinds: TREE_KINDS.flatMap((k, i) => (PAINTED[k.name] ? [i] : [])),
  info: () => {
    const gl = renderer.getContext(),
      x = gl.getExtension("WEBGL_debug_renderer_info");
    return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  },
};
