// What does each step of a frame cost? A frame is some 25 pictures drawn one from another. To leave one out says little (what comes after has another picture to
// work on, and a slow chip's clock goes down when it has less to do), and a clock on the card is not to be had everywhere. So a frame is drawn with one of its steps
// done many times over, and one wait at its end: what it takes longer, over how many times, is that step. In between each it draws into another, tiny picture, so
// that a chip which works in tiles has to put its picture down and take it up again, as it has to in a frame; what that alone costs is taken off (`switch`).
import * as THREE from "three";

/** A step: which it is, the picture it draws (points, and how many bytes to each), triangles, draws, and what it takes (ms). */
export interface Step { name: string; size: string; tris: number; calls: number; ms: number }
const KNOWN: [string, string][] = [
  ["float occ", "develop: hollows, air, colour"], ["l - th", "glow: what is bright"], ["float(i) * 1.6", "glow: blur"], ["gustAt(p, windT - 0.5)", "gusts"], ["struck", "storm: shown"], ["float up = sunD.y", "hills' shadows"],
  ["most = max(most", "hills' shadows"], ["o0 = vec4(p.x", "tufts placed"], ["wasM; uniform vec3 eye; uniform float dt", "wet paint: carried on"], ["pigments", "wet paint: laid in"], ["float two", "brushes: made small"], ["0.03), solid", "brushes: hand"],
  ["0.55) + 0.4 * solid", "brushes: grain"], ["vec3 go(vec2 p)", "brushes: which way"], ["float(i * i) / 6.5", "brushes: which way, blurred"], ["gl_FragColor = way(vUv)", "brushes: which way, found"], ["pick(m0)", "brushes: patches"],
  ["float e = -1", "brushes: bristles"], ["int e = -1", "brushes: bristles"], ["float bite", "brushes: finish"], ["vec3 sharp", "steadied"], ["vec4(texture2D(t, vUv).rgb, 1.0)", "to the screen"],
];
const PER: Record<number, string> = { [THREE.HalfFloatType]: "half", [THREE.FloatType]: "float", [THREE.UnsignedByteType]: "byte" };

/** `draw`: a frame, the same each time; `done`: wait for the card; `groups`: things in the scene, each to be left out of it once. `rest`: called between two, for the page to live. */
export async function passes(r: THREE.WebGLRenderer, world: THREE.Scene, draw: () => void, done: () => void, groups: Record<string, THREE.Object3D[]>, rest: () => Promise<unknown>, { times = 8, tries = 3 } = {}) {
  const render = r.render,
    shadows = r.shadowMap.render,
    tiny = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }),
    steps: Step[] = [];
  const inner = [0, 0];
  let at = 0,
    /** The step to be done over, and how. */
    pick = -1,
    more = 0,
    only: THREE.Object3D[] | undefined,
    listing = false;
  const over = (name: () => string, once: () => void, again = once) => {
    const i = at++,
      to = r.getRenderTarget(),
      t0 = r.info.render.triangles,
      c0 = r.info.render.calls,
      // (a step within another, the shadows in the scene's: what they drew is not the other's)
      in0 = inner.slice();
    once();
    if (listing) {
      const t = r.info.render.triangles - t0 - (inner[0] - in0[0]),
        c = r.info.render.calls - c0 - (inner[1] - in0[1]);
      (inner[0] += t), (inner[1] += c);
      const s = r.getDrawingBufferSize(new THREE.Vector2());
      steps[i] = { name: name(), size: to ? `${to.width}x${to.height} ${PER[to.texture.type] ?? to.texture.type}${to.textures.length > 1 ? ` x${to.textures.length}` : ""}${to.samples ? `, ${to.samples} samples` : ""}` : `${s.x}x${s.y} screen`, tris: t, calls: c, ms: 0 };
    }
    if (i !== pick) return;
    const face = r.getActiveCubeFace(),
      was = only?.map((o) => o.visible);
    only?.forEach((o) => (o.visible = false));
    for (let k = 0; k < more; k++) {
      r.setRenderTarget(tiny);
      r.clear();
      r.setRenderTarget(to, face);
      again();
    }
    only?.forEach((o, k) => (o.visible = was![k]));
  };
  r.shadowMap.render = function (this: THREE.WebGLShadowMap, ...a: Parameters<typeof shadows>) {
    const f = () => shadows.apply(r.shadowMap, a);
    if (!r.shadowMap.needsUpdate || !(a[0] as unknown[]).length) return f();
    const s = (a[0] as unknown as THREE.DirectionalLight[])[0].shadow.mapSize;
    over(() => `near shadows (${s.x}x${s.y})`, f, () => ((r.shadowMap.needsUpdate = true), f()));
  } as typeof shadows;
  r.render = function (scene: THREE.Object3D, cam: THREE.Camera) {
    const m = (scene.children[0] as THREE.Mesh)?.material as THREE.ShaderMaterial | undefined,
      text = m?.fragmentShader ?? "";
    over(
      () => (scene === world ? (r.getRenderTarget()!.samples ? "scene" : "what moves") : (KNOWN.find(([k]) => text.includes(k))?.[1] ?? (scene.children.length > 1 ? "far woods' shadows" : `? ${text.slice(0, 60)}`))),
      // (the shadows are drawn in the middle of the scene's own, the first time only: they are a step of their own)
      () => render.call(r, scene, cam),
    );
  } as typeof render;
  try {
    const empty = { i: -2 },
      time = async (i: number, n: number, out?: THREE.Object3D[]) => {
        const all: number[] = [];
        for (let k = 0; k < tries; k++) {
          await rest();
          done();
          (at = 0), (pick = i), (more = n), (only = out);
          const t = performance.now();
          draw();
          if (i === empty.i) for (let q = 0; q < n * 4; q++) r.setRenderTarget(tiny), r.clear(), r.setRenderTarget(null);
          done();
          all.push(performance.now() - t);
        }
        pick = -1;
        return all.sort((a, b) => a - b)[tries >> 1];
      };
    draw();
    at = 0;
    listing = true;
    draw();
    listing = false;
    const whole = await time(-1, 0),
      change = Math.max(0, (await time(empty.i, times)) - whole) / (times * 4),
      n = steps.length;
    for (let i = 0; i < n; i++) steps[i].ms = Math.max(0, ((await time(i, times)) - whole) / times - change);
    const main = steps.findIndex((s) => s.name === "scene"),
      without: Record<string, number> = {};
    if (main >= 0) for (const [k, o] of Object.entries(groups)) without[k] = Math.max(0, ((await time(main, times, o)) - whole) / times - change);
    return { whole: await time(-1, 0), change, steps, sceneWithout: without };
  } finally {
    r.render = render;
    r.shadowMap.render = shadows;
    tiny.dispose();
  }
}
