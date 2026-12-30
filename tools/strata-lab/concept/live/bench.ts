// The speed test (README in ../stage): concept scenes drawn live, as fast as the machine can, at one
// screen's pixels and at four, with each part of a frame left out in turn to see what it costs.
import * as THREE from "three";
import { openStage, type Stage } from "../stage/stage";
import foggy from "../stage/scenes/forest-strider";
import wood from "../stage/scenes/one-wood";
import a from "../stage/entries/a/scene";

const SCENES: { id: string; name: string; make: () => Stage }[] = [
    { id: "foggy", name: "Foggy wood", make: () => foggy as Stage },
    { id: "land", name: "The whole land", make: () => wood("over") },
    { id: "a", name: "Picture A", make: () => a as Stage },
  ],
  SIZES = [
    { id: "one", name: "One screen", w: 1920, h: 1080 },
    { id: "mid", name: "Four screens, softer", w: 2560, h: 1440 },
    { id: "four", name: "Four screens, sharp", w: 3840, h: 2160 },
  ],
  /** Everything, then the same frame with one part left out. */
  WAYS = { all: {}, shadows: { shadows: false }, mirror: { mirror: false }, air: { air: false } } as Record<string, { shadows?: boolean; mirror?: boolean; air?: boolean }>;
export interface Row { scene: string; size: string; w: number; h: number; triangles: number; ms: Record<string, number>; note?: string }
type Open = ReturnType<typeof openStage> & { stage: Stage; at: THREE.Vector3; side: THREE.Vector3 };

const small = (globalThis as { BENCH_SCALE?: number }).BENCH_SCALE ?? 1, // (tests on a machine with no GPU)
  spend = small < 1 ? 60 : 900,
  breathe = () => new Promise<void>((r) => setTimeout(r, 0)),
  painted = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

let now: Open | null = null,
  lost = false;
/** One scene at a time, each on a canvas and a context of its own, so that nothing is left over. */
function open(i: number, holder: HTMLElement): Open {
  close();
  const canvas = document.createElement("canvas"),
    stage = SCENES[i].make();
  canvas.addEventListener("webglcontextlost", () => now?.renderer.domElement === canvas && (lost = true)); // (not one we closed ourselves)
  holder.replaceChildren(canvas);
  const o = openStage(stage, canvas, 1600, 900, 1, false),
    at = o.cam.position.clone();
  o.renderer.debug.checkShaderErrors = false;
  lost = false;
  return (now = { ...o, stage, at, side: new THREE.Vector3().subVectors(o.look, at).cross(new THREE.Vector3(0, 1, 0)).normalize() });
}
function close() {
  const o = now;
  now = null;
  o?.renderer.dispose();
  o?.renderer.forceContextLoss();
}
/** The camera sways as if someone shifted their weight: everything has to be drawn anew. */
const sway = (o: Open, t: number) => {
  o.cam.position.copy(o.at).addScaledVector(o.side, 0.7 * Math.sin(t * 0.5));
  o.cam.position.y += 0.15 * Math.sin(t * 0.83);
  o.cam.lookAt(o.look);
};
const draw = (o: Open, p: ReturnType<Open["pipe"]>, way: (typeof WAYS)[string], t: number) => {
  sway(o, t);
  p.shade(way.air !== false, way.air !== false);
  p.frame({ shadows: way.shadows !== false, mirror: way.mirror !== false });
};
export function gpu() {
  const gl = now?.renderer.getContext() ?? document.createElement("canvas").getContext("webgl2"),
    x = gl?.getExtension("WEBGL_debug_renderer_info");
  return gl ? String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : "none";
}
/** Milliseconds a frame takes, flat out: frames in batches, each batch waited for to its last pixel. */
async function time(o: Open, p: ReturnType<Open["pipe"]>, way: (typeof WAYS)[string]) {
  const px = new Uint8Array(4),
    done = () => o.renderer.readRenderTargetPixels(p.out, 0, 0, 1, 1, px),
    all: number[] = [];
  draw(o, p, way, 0);
  done();
  let n = 1,
    spent = 0,
    k = 0;
  while (!lost && (spent < spend || all.length < 3) && spent < 4 * spend) {
    const t0 = performance.now();
    for (let i = 0; i < n; i++) draw(o, p, way, (k += 0.05));
    done();
    const dt = performance.now() - t0;
    all.push(dt / n);
    spent += dt;
    n = Math.max(1, Math.min(60, Math.round(110 / (dt / n))));
    await breathe();
  }
  if (lost) throw new Error("the graphics card gave up");
  return all.sort((x, y) => x - y)[all.length >> 1];
}
export async function run(holder: HTMLElement, tell: (text: string, share: number) => void, got: (r: Row) => void) {
  const steps = SCENES.length * (1 + SIZES.length);
  let step = 0;
  for (let i = 0; i < SCENES.length; i++) {
    tell(`Building “${SCENES[i].name}”. The page stops answering for some seconds.`, step++ / steps);
    await painted();
    const o = open(i, holder);
    let prev = 0;
    for (const z of SIZES) {
      tell(`“${SCENES[i].name}”: ${z.name.toLowerCase()}`, step++ / steps);
      await painted();
      const row: Row = { scene: SCENES[i].id, size: z.id, w: z.w, h: z.h, triangles: 0, ms: {} };
      if (prev > 700) row.note = "too slow to try";
      else {
        const p = o.pipe(Math.round(z.w * small), Math.round(z.h * small));
        try {
          for (const w of Object.keys(WAYS)) row.ms[w] = await time(o, p, WAYS[w]);
          o.renderer.info.reset();
          draw(o, p, WAYS.all, 0);
          row.triangles = o.renderer.info.render.triangles;
          prev = row.ms.all;
        } catch (e) {
          row.note = String((e as Error).message ?? e);
        }
        p.dispose();
      }
      got(row);
      if (lost) break;
    }
  }
  tell("Done", 1);
}
/** Draw one scene on and on, at the screen's own pace; `tell` hears the frames a second. */
export async function watch(holder: HTMLElement, i: number, size: number, tell: (text: string) => void) {
  tell(`Building “${SCENES[i].name}”…`);
  await painted();
  const o = open(i, holder),
    z = SIZES[size],
    p = o.pipe(Math.round(z.w * small), Math.round(z.h * small)),
    ticks: number[] = [];
  const tick = (t: number) => {
    if (now?.renderer !== o.renderer) return;
    draw(o, p, WAYS.all, t / 1000);
    ticks.push(t);
    while (ticks.length > 1 && t - ticks[0] > 1000) ticks.shift();
    if (ticks.length > 1) tell(`${Math.round(((ticks.length - 1) * 1000) / (t - ticks[0]))} frames a second`);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
export { SCENES, SIZES, close };
