// The thunderstorm, as the owner approved it (2026-12-25: "Yes, build it in"; ../concept/stage/scenes/squall.ts, `--view=mid`): a storm that comes up, goes over us and away in 134 seconds (104 in the film; its end is slower here). How and why it is done otherwise here than in the film:
// ../concept/stage/recipes/thunderstorm-page.md. In short: it has a clock of its own, in seconds; it is placed by us, not by the land; a worker fills its block of cloud; the sky's picture of it is drawn a strip a frame, and what is shown is that picture moved to where the storm is now.
import * as THREE from "three";
import { FALL, MARCH, VEIL, rainOf, rainbow, stroke, wayOf, type Body } from "../concept/stage/stormbody";
import { CU, CY, NU, NW, NY, U0, W0, filler } from "../concept/stage/stormfill";
import { SHAPE } from "./squallshape";
import { cells } from "../concept/stage/storm";
import type { Live } from "../concept/stage/flow";
import { rng } from "../concept/models/mesh";
import { AIR } from "../concept/stage/wind";
import type { Weather } from "./air";

const LOOK: Body["colours"] = { sun: "#f4e2c8", sky: "#8f9aa6", under: "#333a3c", haze: "#b0bac0" }, RAIN = { dark: "#454b4c", light: "#838c8a", sight: 270 },
  /** What comes down instead where it is cold, and where there is nothing but sand. */
  FALLS = { snow: ["#7c8796", "#c4ceda"], sand: ["#6c4c34", "#b8845a"] } as const;
/** When it comes in (its clouds take the sky), when all of it is over, and by when the day's own sky is back (s on its clock). */
export const COMES = -16, LASTS = 134, GONE = 162;
const sm = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, deg = Math.PI / 180;
/** A smooth line through knots (when, what, how fast there), after `through` in ../concept/stage/steps.ts. */
const line = (k: [number, number, number?][]) => {
  const n = k.length, d = k.slice(1).map((q, i) => (q[1] - k[i][1]) / (q[0] - k[i][0])), m = k.map((q, i) => q[2] ?? (i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  return (t: number) => { if (t <= k[0][0]) return k[0][1] + m[0] * (t - k[0][0]); if (t >= k[n - 1][0]) return k[n - 1][1] + m[n - 1] * (t - k[n - 1][0]); let i = 0; while (t > k[i + 1][0]) i++; const h = k[i + 1][0] - k[i][0], u = (t - k[i][0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * k[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (3 * u2 - 2 * u3) * k[i + 1][1] + (u3 - u2) * h * m[i + 1]; };
};
/** Where its front line is by the second, along its way, from us (m): the film's own pace, but for the end. (The owner, 2026-12-25: "Exit of the storm should be a bit more gradual": at that pace the rain was over within six seconds and it was light again ten seconds later. The back of it goes by half as fast.) */
export const FRONT = line([[0, -2750, 50], [30, -1230], [46, -420], [56, 60], [66, 590], [80, 1480], [88, 1770], [103, 2150], [118, 2680], [LASTS, 3370, 48]]);
/** Lightning: when, and where (ahead of the front line, to the side, up; m). Those with a width strike down to the land where we see them, the others light the cloud. Never two within eleven seconds. */
export const BOLTS: { t: number; at: [number, number, number]; line?: number }[] = [{ t: 11.4, at: [-420, 500, 1500] }, { t: 23.2, at: [-190, -420, 740], line: 9 }, { t: 37.5, at: [-180, 330, 740], line: 7 }, { t: 49.6, at: [-240, -260, 740], line: 3 }, { t: 62.8, at: [-900, -500, 700] }, { t: 74.4, at: [-1200, 300, 700] }, { t: 89, at: [-1500, -600, 760] }];
/** (One flash and a flutter after it, not two: the film had 0.9 for the last. On the page nothing lights the whole picture twice within a second.) */
const strike = (t: number, a: number) => [[0, 1], [0.1, 0.5], [0.19, 0.4]].reduce((m, [d, k]) => (t >= a + d ? Math.max(m, k * Math.exp(-(t - a - d) / 0.075)) : m), 0);
/** How dark it is under it (0 to 1), how much of its light air is round us, and how much its sky has taken the day's place. */
export const over = (t: number) => sm(-1500, 150, FRONT(t)) * (1 - sm(1700, 3000, FRONT(t))),
  near = (t: number) => sm(-4200, -900, FRONT(t)) * (1 - sm(1900, 3300, FRONT(t))),
  there = (t: number) => sm(COMES, -2, t) * (1 - sm(LASTS + 1, GONE, t));
const rains = (t: number) => rainOf(SHAPE.seed).at(-FRONT(t), 0);

/** The land's share of its shade, and what the last step of a frame needs for the rain. (The way it goes; how far ahead of us its front line is, m; how much of it there is.) */
export const SQUALL = { squall: { value: new THREE.Vector4(1, 0, -1e5, 0) } };
/** How much of the sun gets past it to a place so far from us. Reckoned: the ground has no picture to spare. Before it the light still comes in under its edge; behind it comes back by and by. */
export const PAST = `uniform vec4 squall;
float pastStorm(vec2 o) { float a = dot(o, squall.xy) - squall.z, s = dot(o, vec2(-squall.y, squall.x)); a += 70.0 * sin(s * 0.0041 + 1.3 * sin(s * 0.0017)) + 26.0 * sin(s * 0.019 + a * 0.011); return mix(1.0, max(0.05, max(mix(0.55, 1.0, smoothstep(1100.0, 3600.0, a)) * smoothstep(740.0, 900.0, a), smoothstep(-2300.0, -3400.0, a))), squall.w); }`;
/** The rain between the eye and what it sees (stormbody.ts, `VEIL`), told from us and from the land we stand on. */
export const CURTAIN = (() => {
  // (As many looks into it as `LOOKS` says, and not the film's 28: in the rain the storm cost 4 ms a frame on the owner's laptop, its clouds 1, 2026-12-25; the brushes hide the rest)
  // (`rainX`: how much of it is rain. Over snow and desert it is snow and sand that hang there: no strokes)
  const v = VEIL(SHAPE.base), a = "s *= 1.0 + 0.34 * tex", b = "0.2 * tex * k", n = "const int N = 28;";
  if (!v.includes(a) || !v.includes(b) || !v.includes(n)) throw new Error("the rain far off is drawn another way now");
  return `uniform float rainX; ${v.replace(a, "s *= 1.0 + 0.34 * rainX * tex").replace(b, "0.2 * rainX * tex * k").replace(n, "const int N = LOOKS;")}`;
})();
const lin = (c: string) => new THREE.Color(c), tint = new THREE.Color();
export const RAINS = { rainR: { value: null as THREE.Texture | null }, bodyF: { value: new THREE.Vector4(1, 0, -1e5, 0) }, rainFl: { value: new THREE.Vector4() }, rainC: { value: lin(RAIN.dark) }, rainL: { value: lin(RAIN.light) }, rainK: { value: 1 / RAIN.sight }, rainW: { value: new THREE.Vector2() }, rainT: { value: 0 }, rainA: { value: 1 }, rainG: { value: 0 }, rainX: { value: 1 } };

/** The look of a moment with it over us: the day's own, darkened. */
export function under(w: Weather, t: number): Weather {
  const k = over(t) * there(t), n = near(t) * there(t), back = sm(1900, 3300, FRONT(t)), c = (a: THREE.ColorRepresentation, b: string, f: number) => new THREE.Color(a).lerp(lin(b), f), v = (a: number, b: number, f: number) => a + (b - a) * f;
  return { ...w, name: k > 0.5 ? "Storm" : w.name,
    sun: { ...w.sun, power: w.sun.power * v(1, 0.72, n) }, patches: { ...w.patches, cover: w.patches.cover * (1 - 0.8 * n) },
    sky: { ...w.sky, top: c(w.sky.top, "#56646e", k), low: c(w.sky.low, "#c8c6b8", k) }, ambient: { sky: c(w.ambient.sky, "#93a1b0", 0.7 * k), ground: c(w.ambient.ground, "#6c7058", 0.6 * k), power: w.ambient.power * v(1, 1.12, k) },
    air: { ...w.air, color: c(c(w.air.color, "#8c989a", k), "#74848e", 0.6 * n * (1 - back)), glow: c(w.air.glow, "#a8aca4", 0.8 * k), density: v(w.air.density, Math.max(w.air.density, 0.00022), k) },
    grade: { ...w.grade, contrast: v(w.grade.contrast, 1.08, k), saturation: v(w.grade.saturation, 1.05, k), shadows: c(w.grade.shadows, "#dfe8f4", k), lights: c(w.grade.lights, "#fff6e8", k) },
    // (the gust runs before the rain)
    wind: v(w.wind, 0.35 + 0.8 * sm(-150, 260, FRONT(t)) * (1 - 0.55 * sm(1300, 2300, FRONT(t))), there(t)) };
}

/** The block's cells lie so many seconds apart; the picture goes over from one to the next. */
const NONE = -1e8, GAP = 2, SLICES = 12, DEEP = 12000, WIDE = 240, LOW = -3, HIGH = 62;
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), QUAD = "out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => { const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, vertexShader: QUAD, fragmentShader, uniforms }), s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); return { m, s }; };
interface Pic { to: THREE.WebGLRenderTarget; view: THREE.Vector4; front: number }

export class Squall {
  /** Its own clock (s). Nothing of it is there while it does not run. */
  t = GONE;
  running = false;
  /** (For checks: how often it had to wait for its cells, and the seconds a filling took.) */
  waited = 0;
  took: number[] = [];
  /** What is in the scene of it: the drops round us and the strokes that come down. */
  group = new THREE.Group();
  /** What comes down here (motes.ts); and how much of it there is of each just now: it changes by and by as one goes from one country into another. */
  falls: "rain" | "snow" | "sand" = "rain";
  private snow = 0;
  private sand = 0;
  private way = new THREE.Vector2(1, 0);
  private to = 0;
  private sun = new THREE.Vector3(0, 1, 0);
  private side: [number, number, number] = [0, 1, 0];
  private trip = 0;
  // the block of cells: as it was, as it is to be, and the one that is being brought
  private tex = [0, 1, 2].map(() => { const t = new THREE.Data3DTexture(null as unknown as Uint8Array<ArrayBuffer>, NU, NY, NW); (t.format = THREE.RGBAFormat), (t.minFilter = t.magFilter = THREE.LinearFilter), (t.unpackAlignment = 1); return t; });
  private at = [-1e9, -1e9, -1e9];
  private coming?: { data?: Uint8Array; at: number; put: number };
  private fillNow?: (t: number) => Uint8Array;
  // the sky's picture: before, now, and in the making
  private pics: Pic[] = [];
  private done = 0;
  private only = true;
  private of = 8;
  private out!: THREE.WebGLRenderTarget;
  /** Where in the sky what is shown lies: from where (rad), how low, how wide, how high. */
  view = new THREE.Vector4();
  private march: ReturnType<typeof pass>;
  private lay: ReturnType<typeof pass>;
  private wet: ReturnType<typeof drops>[];
  private bolts: { t: number; live: Live }[] = [];
  /** The bow at its end, across from the sun, on rain that is lit. */
  private bow?: Live;
  constructor(private r: THREE.WebGLRenderer, private lite: boolean, px: number, /** Have the cells filled by a worker: for this second, with the sun there. */ private ask: (t: number, sun: [number, number, number], stale: () => boolean) => Promise<{ data: Uint8Array; ms: number }>) {
    RAINS.rainR.value = rainOf(SHAPE.seed).tex;
    const u = { ...AIR, bodyT: { value: this.tex[0] }, bodyT2: { value: this.tex[1] }, bodyOn: { value: 0 }, bodyF: { value: new THREE.Vector4(1, 0, 0, 1) }, bodyLo: { value: new THREE.Vector3(U0, SHAPE.base - 380, W0) }, bodyBig: { value: new THREE.Vector3(NU * CU, NY * CY, NW * CU) }, bodySun: { value: this.sun }, heapsT: { value: cells() }, eye: { value: new THREE.Vector3() }, T: { value: 0 }, cs: { value: lin(LOOK.sun) }, ck: { value: lin(LOOK.sky) }, cu: { value: lin(LOOK.under) }, ch: { value: lin(LOOK.haze) }, flash: { value: new THREE.Vector4() }, dark: { value: 1 }, view: { value: new THREE.Vector4() } };
    this.march = pass(`in vec2 vUv; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; uniform vec4 view; ${MARCH({ to: 0, front: FRONT, ...SHAPE } as Body, lite ? 100 : 150, "uniform highp sampler3D bodyT, bodyT2; uniform float bodyOn; vec4 blockAt(vec3 u) { return mix(texture(bodyT, u), texture(bodyT2, u), bodyOn); }").replace(/texture2D\(/g, "texture(")}
      void main() { float a = view.x + vUv.x * view.z, e = view.y + vUv.y * view.w, way1; vec3 bolt; o0 = marched(vec3(sin(a) * cos(e), sin(e), -cos(a) * cos(e)), fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), bolt, way1); o1 = vec4(bolt, min(way1, ${DEEP}.0) / ${DEEP}.0); }`, u);
    // (Every point of the picture knows how far off its cloud is. So where that cloud is now, some tenths of a second later, can be said, and it is looked up where it was: nothing goes in steps, however seldom a picture is done.)
    this.lay = pass(`in vec2 vUv; out vec4 o; uniform sampler2D a0, a1, b0, b1; uniform vec4 va, vb, view; uniform vec2 ma, mb; uniform float on, struck;
      vec2 where1(vec3 r, vec4 v) { return vec2(mod(atan(r.x, -r.z) - v.x, 6.2831853) / v.z, (asin(clamp(r.y, -1.0, 1.0)) - v.y) / v.w); }
      vec4 moved(sampler2D c, sampler2D l, vec4 v, vec2 m, vec3 r) { vec2 u = where1(r, v); for (int i = 0; i < 2; i++) u = where1(normalize(r * max(300.0, texture(l, u).a * ${DEEP}.0) - vec3(m.x, 0.0, m.y)), v); vec4 s = texture(c, u); s.rgb += struck * texture(l, u).rgb; return s; }
      void main() { float a = view.x + vUv.x * view.z, e = view.y + vUv.y * view.w; vec3 r = vec3(sin(a) * cos(e), sin(e), -cos(a) * cos(e)); o = mix(moved(a0, a1, va, ma, r), moved(b0, b1, vb, mb, r), on); }`,
      { a0: { value: null }, a1: { value: null }, b0: { value: null }, b1: { value: null }, va: { value: null }, vb: { value: null }, view: { value: this.view }, ma: { value: new THREE.Vector2() }, mb: { value: new THREE.Vector2() }, on: { value: 1 }, struck: { value: 0 } });
    this.wet = lite ? [drops(4200, 15, 0.7, 0.9), drops(8000, 62, 1.3, 1)] : [drops(11000, 17, 0.7, 0.7), drops(24000, 75, 1.3, 0.8)];
    this.group.add(...this.wet.map((d) => d.mesh));
    this.sized(px);
  }
  get texture() { return this.out.texture; }
  /** How fine its picture is: so many points for 240 degrees of the sky. */
  sized(px: number) {
    const h = Math.round((px * (HIGH - LOW)) / WIDE), half = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false } as const;
    if (this.out?.width === px) return;
    for (const p of this.pics) p.to.dispose();
    this.out?.dispose();
    this.pics = [0, 1, 2].map(() => ({ to: new THREE.WebGLRenderTarget(px, h, { ...half, count: 2 }), view: new THREE.Vector4(), front: 0 }));
    this.out = new THREE.WebGLRenderTarget(px, h, half);
    this.of = this.lite ? 16 : 8;
    (this.done = 0), (this.only = true), (this.seen = false);
  }
  private see(yaw: number) { return this.view.set(yaw - (WIDE / 2) * deg, LOW * deg, WIDE * deg, (HIGH - LOW) * deg); }
  /** Let it come. `yaw`: the way we look (it comes from the left before us, or from the right, whichever way the sun falls on its front); `sun`: the way to the sun. */
  begin(yaw: number, sun: THREE.Vector3, from = COMES) {
    this.stop();
    const az = Math.atan2(sun.x, -sun.z), [a, b] = [yaw + 135 * deg, yaw - 135 * deg], to = Math.cos(az - a) >= Math.cos(az - b) ? a : b, d = wayOf({ to: to / deg });
    (this.to = to), this.way.set(...d), this.sun.copy(sun), (this.sun.y = Math.max(0.2, sun.y)), this.sun.normalize();
    this.side = [this.sun.x * d[0] + this.sun.z * d[1], this.sun.y, -this.sun.x * d[1] + this.sun.z * d[0]];
    RAINS.rainW.value.set(d[0] * FALL.along - d[1] * FALL.side, d[1] * FALL.along + d[0] * FALL.side).divideScalar(FALL.down);
    (this.t = from), (this.running = true), (this.only = true), (this.seen = false), (this.done = 0), (this.at = [-1e9, -1e9, -1e9]), (this.fillNow = undefined), this.see(yaw);
    const R = rng(31), p = (u: number, w: number, y: number, t: number): [number, number, number] => { const f = FRONT(t) + u; return [d[0] * f - d[1] * w, y, d[1] * f + d[0] * w]; };
    for (const q of BOLTS) if (q.line) { const live = stroke({ from: p(q.at[0], q.at[1], SHAPE.base + 70, q.t), to: p(q.at[0] + 80 * (R() - 0.5), q.at[1] + 260 * (R() - 0.5), -40, q.t), eye: [0, 5, 0], wide: q.line * 0.8, seed: Math.round(q.t * 3), on: (t) => strike(t, q.t) }); this.bolts.push({ t: q.t, live }); for (const m of live.meshes) (m.visible = false), this.group.add(m as THREE.Object3D); }
    // (the sun has to stand low enough for it: under 38 degrees or so)
    this.bow = rainbow({ sun: this.sun.toArray() as [number, number, number], far: 420, from: [0, 0, 0], power: (t) => 0.2 * sm(110, 122, t) * (1 - sm(138, 152, t)) });
    this.group.add(...(this.bow.meshes as THREE.Object3D[]));
    this.bring(from);
  }
  stop() {
    (this.running = false), (this.t = GONE), this.trip++, (this.coming = undefined);
    for (const b of this.bolts) for (const m of b.live.meshes as THREE.Mesh[]) this.group.remove(m), m.geometry.dispose();
    this.bolts = [];
    for (const m of (this.bow?.meshes ?? []) as THREE.Mesh[]) this.group.remove(m), m.geometry.dispose();
    this.bow = undefined;
    this.tell(0);
  }
  /** Is there something of it to see? */
  get shown() { return this.running && this.seen ? there(this.t) : 0; }
  get dark() { return over(this.t) * this.shown; }
  /** Does it rain where we stand, and how hard (0 to 1)? */
  get rain() { return this.shown && rains(this.t) * this.shown; }
  /** How bright its lightning is just now. */
  get struck() { return this.shown ? BOLTS.reduce((k, b) => Math.max(k, strike(this.t, b.t)), 0) : 0; }
  /** The way it goes (rad, from north toward east). */
  get goes() { return this.to; }

  /** Have the cells for a second made. */
  private bring(at: number) {
    const trip = this.trip, one: NonNullable<Squall["coming"]> = (this.coming = { at, put: 0 });
    void this.ask(at, this.side, () => trip !== this.trip).then(({ data, ms }) => { if (trip === this.trip && this.coming === one) (one.data = data), this.took.push(ms); }, () => {});
  }
  /** Some layers of the cells to the card (all of them at once is a jerk on a small machine). */
  private put(tex: THREE.Data3DTexture, data: Uint8Array, from: number, n: number) {
    const gl = this.r.getContext() as WebGL2RenderingContext, of = () => (this.r.properties.get(tex) as { __webglTexture?: WebGLTexture }).__webglTexture;
    if (!of()) (tex.needsUpdate = true), this.r.initTexture(tex);
    this.r.state.activeTexture(gl.TEXTURE0), this.r.state.bindTexture(gl.TEXTURE_3D, of()!);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false), gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false), gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, from, NU, NY, n, gl.RGBA, gl.UNSIGNED_BYTE, data, from * NU * NY * 4);
    this.r.state.unbindTexture();
  }
  /** Has the next set of cells come, all of it? */
  private get come() { return !!this.coming?.data && this.coming.put >= NW; }
  private cells() {
    const c = this.coming;
    if (c?.data && c.put < NW) { const n = Math.min(NW - c.put, Math.ceil(NW / SLICES)); this.put(this.tex[2], c.data, c.put, n), (c.put += n); }
  }
  /** A strip of the picture in the making. */
  private strip(k: number, of: number) {
    const p = this.pics[2], u = this.march.m.uniforms, { to } = p;
    if (!k) {
      // (a new picture: as it is now, all of it. Only here may the cells change: the next ones take over when it is time for them, or as soon as they are there while there are not two)
      if (this.come && (this.at[0] < NONE || this.t >= this.at[1])) (this.at[2] = this.coming!.at), this.tex.push(this.tex.shift()!), this.at.push(this.at.shift()!), this.bring(Math.max(this.t, this.at[1]) + GAP);
      p.view.copy(this.view), (p.front = FRONT(this.t)), u.view.value.copy(this.view), u.bodyF.value.set(this.way.x, this.way.y, p.front, 1), (u.T.value = this.t);
      const [a, b] = this.at, two = a > NONE; (u.bodyT.value = this.tex[two ? 0 : 1]), (u.bodyT2.value = this.tex[1]), (u.bodyOn.value = two ? Math.min(1, Math.max(0, (this.t - a) / (b - a))) : 1); if (two && this.t > b + 0.3) this.waited++;
      const n = BOLTS.reduce((m, q) => (Math.abs(q.t - this.t - 0.1) < Math.abs(m.t - this.t - 0.1) ? q : m)); u.flash.value.set(...n.at, 1), (u.dark.value = 1 - 0.32 * over(this.t));
    }
    const from = Math.floor((k * to.height) / of); (to.scissorTest = of > 1), to.scissor.set(0, from, to.width, Math.floor(((k + 1) * to.height) / of) - from);
    this.draw(this.march.s, to);
  }
  private draw(s: THREE.Scene, to: THREE.WebGLRenderTarget) { const r = this.r, was = r.getRenderTarget(), dirty = r.shadowMap.needsUpdate, clear = r.autoClear; (r.shadowMap.needsUpdate = false), (r.autoClear = false), r.setRenderTarget(to), r.render(s, flat), r.setRenderTarget(was), (r.shadowMap.needsUpdate = dirty), (r.autoClear = clear); }
  private show(on: number) {
    const u = this.lay.m.uniforms, b = this.pics[1], a = this.only ? b : this.pics[0], f = FRONT(this.t), go = (m: THREE.Vector2, p: Pic) => m.copy(this.way).multiplyScalar(f - p.front);
    (u.a0.value = a.to.textures[0]), (u.a1.value = a.to.textures[1]), (u.b0.value = b.to.textures[0]), (u.b1.value = b.to.textures[1]), (u.va.value = a.view), (u.vb.value = b.view), go(u.ma.value, a), go(u.mb.value, b), (u.on.value = on), (u.struck.value = this.struck);
    this.draw(this.lay.s, this.out);
  }
  /** What the land and the last step want to know. */
  private tell(on: number) {
    const f = this.running ? FRONT(this.t) : -1e5, d = this.way; SQUALL.squall.value.set(d.x, d.y, f, on), RAINS.bodyF.value.set(d.x, d.y, f, on);
    const lit1 = 1 - 0.32 * over(this.t), hit = this.struck; (RAINS.rainT.value = this.t), (RAINS.rainA.value = lit1); if (this.running) { const n = BOLTS.reduce((m, q) => (Math.abs(q.t - this.t) < Math.abs(m.t - this.t) ? q : m)); RAINS.rainFl.value.set(...n.at, hit); }
    const wet = this.warming ? 1 : Math.max(0, 1 - this.snow - this.sand), c = (i: 0 | 1, to: THREE.Color, rain: string) => to.set(rain).multiplyScalar(wet).add(tint.set(FALLS.snow[i]).multiplyScalar(this.snow)).add(tint.set(FALLS.sand[i]).multiplyScalar(this.sand)); (RAINS.rainX.value = wet), c(0, RAINS.rainC.value, RAIN.dark), c(1, RAINS.rainL.value, RAIN.light);
    for (const w of this.wet) { w.mesh.visible = on > 0 && wet > 0.02 && (this.warming || f > -700); w.u.how.value = lit1 * (1 + 0.6 * hit); w.u.squall.value.set(d.x, d.y, f, on * wet); }
  }
  private warming = false;
  /** `k`: how much of the change is made now. */
  private weather(k: number) { (this.snow += ((this.falls === "snow" ? 1 : 0) - this.snow) * k), (this.sand += ((this.falls === "sand" ? 1 : 0) - this.sand) * k); }
  /** All of it drawn once while the page loads, so that nothing has to be made ready when it comes. */
  warm(on: boolean) {
    if (on && !this.running) {
      const was = this.r.getRenderTarget(), one = stroke({ from: [0, 700, -900], to: [0, 0, -900], eye: [0, 5, 0], wide: 5, seed: 1, on: () => 0.01 }); this.bolts.push({ t: 1e9, live: one }), (this.bow = rainbow({ sun: [0, 0.3, 1], far: 420, from: [0, 0, 0], power: () => 0.002 })), (this.bow.tick as (t: number) => void)(0); for (const m of [...one.meshes, ...this.bow.meshes]) this.group.add(m as THREE.Object3D);
      this.r.setRenderTarget(this.pics[2].to), this.r.compile(this.march.s, flat), this.r.setRenderTarget(this.out), this.r.compile(this.lay.s, flat), this.r.setRenderTarget(was);
    }
    (this.warming = on), on ? this.tell(1) : this.running ? this.tell(this.shown) : this.stop();
  }
  /** For films in stretches: its clock goes on, and nothing of it is drawn; what it needs for the next picture is made when that is asked for (`whole`). */
  idle = false;
  /** A frame. `eye`: where we are; `ground`: how high the land is there; `yaw`: the way we look. */
  step(dt: number, eye: THREE.Vector3, ground: number, yaw: number) {
    if (!this.running) return;
    if (this.idle) {
      (this.t += dt), (RAINS.rainG.value = ground);
      return this.t >= GONE ? this.stop() : this.tell(this.shown);
    }
    this.cells(), this.weather(1 - Math.exp(-dt / 5));
    // (until its first picture is there, it waits, and its clock with it)
    if (this.at[1] < NONE && !this.come) return;
    if (this.seen) this.t += dt;
    if (this.t >= GONE) return this.stop();
    const u = this.march.m.uniforms, off = Math.atan2(Math.sin(yaw - this.view.x - (WIDE / 2) * deg), Math.cos(yaw - this.view.x - (WIDE / 2) * deg)); u.eye.value.set(0, Math.max(3, eye.y - ground), 0), (RAINS.rainG.value = ground);
    if (Math.abs(off) > 24 * deg) this.see(yaw);
    this.strip(this.done, this.of), this.done++;
    if (this.seen) this.show(this.done / this.of);
    if (this.done >= this.of) (this.done = 0), this.pics.push(this.pics.shift()!), (this.only = !this.seen), (this.seen = true);
    for (const b of this.bolts) for (const m of b.live.meshes as THREE.Object3D[]) { m.visible = Math.abs(this.t - b.t - 0.3) < 0.6; if (this.t < b.t) m.position.set(eye.x, ground, eye.z); }
    for (const l of [...this.bolts.map((b) => b.live), ...(this.bow ? [this.bow] : [])]) (l.tick as ((t: number) => void) | undefined)?.(this.t);
    this.tell(this.shown);
  }
  /** Is there a picture of it yet? */
  private seen = false;
  /** All of it at once, where nothing has been shown yet (it takes some tenths of a second: while a place is made ready). */
  whole(eye: THREE.Vector3, ground: number, yaw: number) {
    if (!this.running) return;
    this.weather(1); this.trip++; const fill = (this.fillNow ??= filler(SHAPE, this.side)); (this.coming = undefined), this.see(yaw);
    for (const [i, t] of [[0, this.t], [1, this.t + GAP]] as const) this.put(this.tex[i], fill(t), 0, NW), (this.at[i] = t);
    this.march.m.uniforms.eye.value.set(0, Math.max(3, eye.y - ground), 0), (RAINS.rainG.value = ground), this.bring(this.at[1] + GAP);
    this.strip(0, 1), this.pics.push(this.pics.shift()!), (this.done = 0), (this.only = this.seen = true), this.show(1), this.tell(this.shown);
  }
}
/** The drops round us, in single strokes: only where the storm's own map of its rain says so. After `drops` in stormbody.ts; the way it goes is told, not written into the shader, so that no storm needs one of its own. */
function drops(n: number, reach: number, long: number, thin: number) {
  const R = rng(5 + n), g = new THREE.InstancedBufferGeometry(), Y = Math.min(46, reach * 0.9), f = (v: number) => v.toFixed(4); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)), g.setIndex([0, 1, 2, 0, 2, 3]), g.setAttribute("who", new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, () => R()), 4)), (g.instanceCount = n);
  const u = { squall: { value: new THREE.Vector4(1, 0, 0, 0) }, how: { value: 1 }, colour: { value: lin("#a4aeb0") }, rainR: { value: rainOf(SHAPE.seed).tex } }, map = CURTAIN.slice(0, CURTAIN.indexOf("uniform vec4 bodyF, rainFl;"));
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...AIR, ...u },
    vertexShader: `uniform float windT; uniform vec4 squall; attribute vec4 who; varying float a, pale; ${map}
      void main() { float k = 0.85 + 0.3 * who.w; vec2 d = squall.xy; vec3 v = vec3(d.x * ${f(FALL.along)} - d.y * ${f(FALL.side)}, ${f(-FALL.down)}, d.y * ${f(FALL.along)} + d.x * ${f(FALL.side)}) * k, e = cameraPosition, b = vec3(${f(2 * reach)}, ${f(Y)}, ${f(2 * reach)}), c = who.xyz * b + v * windT; c = mod(c - e + b * 0.5, b) - b * 0.5; vec3 dir = normalize(v + vec3(0.4 * (who.x - 0.5), 0.0, 0.4 * (who.z - 0.5))), side = normalize(cross(dir, normalize(c))); float far = length(c), m = rainMap(vec2(dot(c.xz, d) - squall.z, c.z * d.x - c.x * d.y)) * squall.w;
        a = step(fract(who.w * 7.31) * 0.92 + 0.03, m) * step(${f(reach < 40 ? 1.6 : 18)}, far) * step(far, ${f(reach)}); vec3 p = e + c + (dir * position.y * ${f(long)} * k + side * position.x * (${f(0.0011 * thin)} + ${f(0.00042 * thin)} * far)) * a; pale = smoothstep(${f(reach * 0.9)}, ${f(reach * 0.12)}, far); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: "uniform vec3 colour; uniform float how; varying float a, pale; void main() { if (a < 0.5) discard; gl_FragColor = vec4(colour * how * mix(0.6, 0.88, pale), 1.0); }" }));
  (mesh.frustumCulled = false), (mesh.renderOrder = 14), (mesh.visible = false);
  return { mesh, u };
}
