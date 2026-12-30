// What does each step of a frame cost? A frame is some 25 pictures drawn one from another. To leave one out says little (what comes after has another picture to
// work on, and a slow chip's clock goes down when it has less to do), and a clock on the card is not to be had everywhere. So a frame is drawn with one of its steps
// done many times over, and one wait at its end; and then with twice as many: what it takes longer, over how many times, is that step. In between each it draws into another, tiny picture, so
// that a chip which works in tiles has to put its picture down and take it up again, as it has to in a frame; what that alone costs is taken off (`switch`).
import * as THREE from "three";

/** A step: which it is, the picture it draws (points, and how many bytes to each), triangles, draws, and what it takes (ms). */
export interface Step { name: string; size: string; tris: number; calls: number; ms: number; /** How far apart the three times it was timed lay, half of it: what is less than this says nothing. */ give?: number }
const KNOWN: [string, string][] = [
  ["float occ", "develop: hollows, air, colour"], ["l - th", "glow: what is bright"], ["float(i) * 1.6", "glow: blur"], ["gustAt(p, windT - 0.5)", "gusts"], ["marched(", "storm: a strip of its picture"], ["where1(", "storm: shown"], ["float up = sunD.y", "hills' shadows"],
  ["most = max(most", "hills' shadows"], ["o0 = vec4(p.x", "grass placed (every few metres)"], ["wasM; uniform vec3 eye; uniform float dt", "wet paint: carried on"], ["pigments", "wet paint: laid in"], ["float two", "brushes: made small"], ["0.03), solid", "brushes: hand"],
  ["0.55) + 0.4 * solid", "brushes: grain"], ["vec3 go(vec2 p)", "brushes: which way"], ["float(i * i) / 6.5", "brushes: which way, blurred"], ["gl_FragColor = way(vUv)", "brushes: which way, found"], ["pick(m0)", "brushes: patches"],
  ["float e = -1", "brushes: bristles"], ["int e = -1", "brushes: bristles"], ["float bite", "brushes: finish"], ["vec3 sharp", "steadied"], ["vec4(texture2D(t, vUv).rgb, 1.0)", "to the screen"],
];
const PER: Record<number, string> = { [THREE.HalfFloatType]: "half", [THREE.FloatType]: "float", [THREE.UnsignedByteType]: "byte" };

/** `draw`: a frame, the same each time; `done`: wait for the card; `groups`: things in the scene, each to be left out of it once. `rest`: called between two, for the page to live. */
export async function passes(r: THREE.WebGLRenderer, world: THREE.Scene, draw: () => void, done: () => void, groups: Record<string, THREE.Object3D[]>, rest: () => Promise<unknown>, { times = 4, tries = 3, on }: { times?: number; tries?: number; /** How far it is (0 to 1). */ on?: (k: number) => void } = {}) {
  const render = r.render,
    shadows = r.shadowMap.render,
    tiny = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }),
    steps: Step[] = [];
  const inner = [0, 0];
  /** How often each has come in this frame: steps go by name and turn, for some frames have one that others do not. */
  const seen = new Map<string, number>(),
    keys: string[] = [];
  let pick = "",
    more = 0,
    only: THREE.Object3D[] | undefined,
    listing = false;
  const texts: string[] = [];
  const over = (name: () => string, once: () => void, again = once, text = "") => {
    const kind = name(),
      nth = seen.get(kind) ?? 0,
      key = `${kind} ${nth}`,
      i = steps.length,
      to = r.getRenderTarget(),
      t0 = r.info.render.triangles,
      c0 = r.info.render.calls,
      // (a step within another, the shadows in the scene's: what they drew is not the other's)
      in0 = inner.slice();
    seen.set(kind, nth + 1);
    if (listing) keys.push(key), texts.push(text), steps.push({ name: kind, size: "", tris: 0, calls: 0, ms: 0 });
    once();
    if (listing) {
      const t = r.info.render.triangles - t0 - (inner[0] - in0[0]),
        c = r.info.render.calls - c0 - (inner[1] - in0[1]);
      (inner[0] += t), (inner[1] += c);
      const s = r.getDrawingBufferSize(new THREE.Vector2());
      steps[i] = { name: kind, size: to ? `${to.width}x${to.height} ${PER[to.texture.type] ?? to.texture.type}${to.textures.length > 1 ? ` x${to.textures.length}` : ""}${to.samples ? `, ${to.samples} samples` : ""}` : `${s.x}x${s.y} screen`, tris: t, calls: c, ms: 0 };
    }
    if (key !== pick) return;
    const face = r.getActiveCubeFace(),
      was = only?.map((o) => o.visible);
    only?.forEach((o) => (o.visible = false));
    try {
      for (let k = 0; k < more; k++) {
        r.setRenderTarget(tiny);
        r.clear();
        r.setRenderTarget(to, face);
        again();
      }
    } finally {
      only?.forEach((o, k) => (o.visible = was![k]));
    }
  };
  const names = new Map<THREE.Object3D, string>(),
    nameOf = (s: THREE.Object3D) => {
      let n = names.get(s);
      if (n === undefined) {
        const text = ((s.children[0] as THREE.Mesh)?.material as THREE.ShaderMaterial | undefined)?.fragmentShader ?? "";
        names.set(s, (n = s.name || (KNOWN.find(([k]) => text.includes(k))?.[1] ?? (s.children.length > 1 ? "far woods' shadows" : `? ${text.slice(0, 60)}`))));
      }
      return n;
    };
  r.shadowMap.render = function (this: THREE.WebGLShadowMap, ...a: Parameters<typeof shadows>) {
    const f = () => shadows.apply(r.shadowMap, a);
    if (!r.shadowMap.needsUpdate || !(a[0] as unknown[]).length) return f();
    const s = (a[0] as unknown as THREE.DirectionalLight[])[0].shadow.mapSize;
    over(() => `near shadows (${s.x}x${s.y})`, f, () => ((r.shadowMap.needsUpdate = true), f()));
  } as typeof shadows;
  r.render = function (scene: THREE.Object3D, cam: THREE.Camera) {
    over(
      () => (scene === world ? (r.getRenderTarget()!.samples ? "scene" : "what moves") : nameOf(scene)),
      // (the shadows are drawn in the middle of the scene's own, the first time only: they are a step of their own)
      () => render.call(r, scene, cam),
      undefined,
      scene === world ? "" : (((scene.children[0] as THREE.Mesh)?.material as THREE.ShaderMaterial | undefined)?.fragmentShader ?? ""),
    );
  } as typeof render;
  try {
    const time = async (i: string, n: number, out?: THREE.Object3D[]) => {
        const all: number[] = [];
        for (let k = 0; k < tries; k++) {
          await rest();
          done();
          seen.clear(), (pick = i), (more = n), (only = out);
          const t = performance.now();
          draw();
          if (i === "change") for (let q = 0; q < n * 4; q++) r.setRenderTarget(tiny), r.clear(), r.setRenderTarget(null);
          done();
          all.push(performance.now() - t);
        }
        pick = "";
        // (the quickest: whatever else the machine does can only make it slower)
        return Math.min(...all);
      };
    draw();
    seen.clear();
    listing = true;
    draw();
    listing = false;
    let spread = 0;
    const whole = await time("", 0),
      // (The card works while the processor still tells it what to do, so the first times over may cost nothing: a step is done often enough to be most of the
      // frame, and then as often again; what that adds is what it takes.)
      // Held against each other by turns, and the middle one of three such differences taken: timed but once on a phone, one step read 12.5 ms and four 0 (2026-12-23).
      cost = async (key: string, out?: THREE.Object3D[]) => {
        let n = times,
          t = await time(key, n, out);
        while (t < whole * 1.3 + 3 && n < 64) (n = Math.min(64, n * 4)), (t = await time(key, n, out));
        const d: number[] = [];
        for (let k = 0; k < 3; k++) {
          const two = await time(key, 2 * n, out);
          d.push((two - t) / n);
          if (k < 2) t = await time(key, n, out);
        }
        d.sort((a, b) => a - b);
        spread = (d[2] - d[0]) / 2;
        return Math.max(0, d[1]);
      },
      // (that one is done four times to a turn)
      change = (await cost("change")) / 4;
    // (the same shader on a picture of the same size costs the same: it is timed once)
    const known = new Map<string, Step>();
    for (const [i, s] of steps.entries()) {
      const same = texts[i] && s.calls === 1 ? `${s.size} ${texts[i]}` : `${i}`,
        as = known.get(same);
      if (as) (s.ms = as.ms), (s.give = as.give);
      else (s.ms = Math.max(0, (await cost(keys[i])) - change)), (s.give = spread), known.set(same, s);
      on?.(((i + 1) / steps.length) * 0.8);
    }
    const main = steps.findIndex((s) => s.name === "scene"),
      without: Record<string, number> = {};
    if (main >= 0) for (const [k, o] of Object.entries(groups)) without[k] = Math.max(0, (await cost(keys[main], o)) - change);
    return { whole: await time("", 0), change, steps, sceneWithout: without };
  } finally {
    r.render = render;
    r.shadowMap.render = shadows;
    tiny.dispose();
  }
}
