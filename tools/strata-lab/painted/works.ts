// Houses, hamlets and floating rocks on the walk (sites.ts makes them): one every kilometre or two, made while it is still far off, coming in as a tree does, its chimneys smoking.
import * as THREE from "three";
import { EYE, flowing } from "../concept/stage/flow";
import { AIR } from "../concept/stage/wind";
import { GRAIN, SHADE1, thinning } from "./plants";
import { type Plot, stands } from "./road";
import { FINE, fineTo, upright } from "./plainer";
import type { Built, Site } from "./sites";
import { SKY, lit, skylit } from "./air";

/** How brightly windows glow, by the hour. */
export const LAMP = { value: 0.3 };
const DECL = `attribute vec4 more; uniform vec3 siteAt; uniform vec4 shown; uniform float hangs, lamp; uniform vec3 eyeAt; uniform vec4 spinAt; uniform vec3 spinAxis; varying vec2 vFade; varying float vGlow, vPours; varying vec3 vRock;
    vec3 spun(vec3 v, float t) { float a = mod(spinAt.w * t, 6.2831853); return v * cos(a) + cross(spinAxis, v) * sin(a) + spinAxis * dot(spinAxis, v) * (1.0 - cos(a)); }
    vec3 blown(vec3 q, float t) { if (abs(more.x - 0.5) < 0.1) return more.y * more.y * (0.5 + 1.6 * gust) * vec3(blow.x + 0.35 * sin(t * 0.9 + q.y * 0.07), 0.0, blow.y + 0.35 * cos(t * 0.7 + q.y * 0.05)); if (more.x < 0.5 && more.y > 0.5) { vec2 w = q.xz + siteAt.xz; return vec3(0.0, 0.07 * sin(t * 1.1 + w.x * 0.22 + w.y * 0.1) + 0.05 * sin(t * 1.7 + w.y * 0.3), 0.0); } return more.x * more.y * 0.07 * (0.35 + gust) * vec3(sin(t * 2.6 + q.x * 0.9 + q.y), 0.5 * sin(t * 3.1 + q.z), sin(t * 2.2 + q.z * 0.8 + q.y)) + vec3(0.0, hangs * (0.55 * sin(t * 0.21 + siteAt.x * 0.01) + 0.2 * sin(t * 0.37)), 0.0); }`,
  POSE = `{ float d = distance(siteAt.xz, eyeAt.xz); vFade = vec2(shown.x * smoothstep(shown.y - 20.0, shown.y, d + 0.01), shown.z > 0.0 ? smoothstep(shown.z - 20.0, shown.z, d) : 0.0); vGlow = more.w; vRock = position; vPours = abs(more.x - 0.5) < 0.1 ? more.y : abs(more.x - 0.25) < 0.1 ? -2.0 : -1.0; }
    n = normal; a = position + siteAt; p = a + blown(position, T);
    if (spinAt.w != 0.0) { n = spun(normal, T); p += spinAt.xyz + spun(position - spinAt.xyz, T) - position; }`,
  /** Nothing of it turns. */
  STILL = { spinAt: { value: new THREE.Vector4(0, 0, 0, 0) }, spinAxis: { value: new THREE.Vector3(1, 0, 0) } };
/** The grain of the islands' rock, near by: thin layers that wave and thin out, and cracks down through them. Their beds are 5 to 20 m thick, each of one colour, and from 60 m they were patches as on a soldier's coat.
 * Only where it is rock (more red than green), and none of it where it would be finer than a point or two. */
const ROCK = `uniform float rocky; varying vec3 vRock;
  float rk1(float x) { return fract(sin(x * 127.1) * 43758.5453); }
  float rkN(float x) { float i = floor(x), f = x - i; return mix(rk1(i), rk1(i + 1.0), f * f * (3.0 - 2.0 * f)); }
  float rk3(vec3 p) { vec3 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); vec4 a = vec4(0.0, 1.0, 57.0, 58.0) + dot(i, vec3(1.0, 57.0, 113.0)); vec4 u = fract(sin(a) * 43758.5453), v = fract(sin(a + 113.0) * 43758.5453), w = mix(u, v, f.z); vec2 q = mix(w.xy, w.zw, f.y); return mix(q.x, q.y, f.x); }
  vec3 rocked(vec3 c) {
    float stone = smoothstep(0.0, 0.05, c.r - c.g) * step(0.5, rocky); if (stone <= 0.0) return c;
    float y = vRock.y + 5.0 * rk3(vRock * vec3(0.05, 0.02, 0.05)), e = fwidth(vRock.y) + 0.3 * length(fwidth(vRock.xz)), fine = 1.0 - smoothstep(0.12, 0.4, e), broad = 1.0 - smoothstep(0.5, 1.6, e);
    // where a layer runs out and another begins
    float who = rk3(vRock * vec3(0.11, 0.05, 0.11) + 7.0), thin = rkN(y * 1.9 + 3.0 * floor(who * 3.0)), thick = rkN(y * 0.52 + 11.0);
    float way = rk3(vec3(vRock.x * 0.42, vRock.y * 0.05, vRock.z * 0.42) + 31.0), crack = 1.0 - smoothstep(0.0, 0.05, abs(way - 0.5)), some = smoothstep(0.42, 0.62, rk3(vRock * 0.09 + 57.0));
    return c * (1.0 + stone * (broad * 0.42 * (thick - 0.5) + fine * 0.34 * (thin - 0.5) - fine * 0.4 * crack * some)); }`;
/** Water that falls. Such a mesh says instead of its colour where a point lies across the fall (red, 0 to 1) and how broad that is (green, in 32 m). It runs in strands, thin across and long downward, as fast as water falls:
 * dark and like glass where it goes over the edge, white further down, with rock to be seen between them, more and more, till there is only spray. (All of it stood still, in one colour, like the rock it hung from: "frozen",
 * the owner, 2026-12-25.) */
const POURS = `if (vPours >= 0.0) { vec3 q = cameraPosition - transpose(mat3(viewMatrix)) * vViewPosition; float u = vColor.r, a = u * vColor.g * 32.0 + dot(here, vec2(0.031, 0.017)), fell = q.y + 10.0 * windT;
    a += 0.7 * (vn3(vec3(a / 2.4, fell / 11.0, 31.0)) - 0.5);
    float s1 = vn3(vec3(a / 1.5, fell / 15.0, 33.0)), s2 = vn3(vec3(a / 0.5, fell / 8.0, 35.0)), s3 = vn3(vec3(a / 0.19, fell / 3.6, 37.0)), body = 0.42 * s1 + 0.36 * s2 + 0.22 * s3,
      side = smoothstep(0.0, 0.2, min(u, 1.0 - u) + 0.16 * (s2 - 0.5)), gone = mix(0.24, 0.66, pow(vPours, 0.65)) + 0.34 * (1.0 - side) + 0.75 * vColor.b; /* (blue: how much it is still the water it comes from; there it lies on that in single tongues) */
    if (body + 0.07 * (grain - 0.5) < gone) discard;
    diffuseColor.rgb = mix(mix(mix(vec3(0.05, 0.17, 0.36), vec3(0.3, 0.46, 0.66), smoothstep(0.48, 0.66, s2)), vec3(0.2, 0.36, 0.44), smoothstep(0.0, 0.1, vPours)), vec3(0.88, 0.95, 0.97), smoothstep(0.4, 0.62, body + 0.5 * smoothstep(0.02, 0.5, vPours) - 0.2 * (1.0 - smoothstep(0.0, 0.05, vPours)))); }`;
/** Water that stands in a bowl of stone (a hot spring's): as clear as it looks from above, and the flatter one looks over it the more it is the sky, which trembles in it a little (never more than a third of it: its own color is what tells it). Dark water (a bog's, a beavers' pond) has no color to tell and is mostly sky from the side, as a lake is. */
const STANDS = `if (vPours < -1.5) { vec3 q = cameraPosition - transpose(mat3(viewMatrix)) * vViewPosition, v = normalize(q - cameraPosition); float far1 = 1.0 - smoothstep(20.0, 90.0, length(vViewPosition));
    vec2 rip = vec2(vn3(vec3(q.xz * 1.7, windT * 0.5)), vn3(vec3(q.xz * 1.7 + 19.0, windT * 0.5 + 7.0))) - 0.5; vec3 n = normalize(vec3(0.16 * far1 * rip.x, 1.0, 0.16 * far1 * rip.y)), r = reflect(v, n); float fr = 0.03 + mix(0.85, 0.24, smoothstep(0.02, 0.036, dot(vColor, vec3(0.3, 0.6, 0.1)))) * pow(1.0 - max(dot(-v, n), 0.0), 5.0);
    diffuseColor.rgb *= 1.0 - fr; totalEmissiveRadiance += fr * mix(poolLow, poolTop, pow(smoothstep(0.0, poolBand, max(r.y, 0.0)), 0.7)); }`;
/** Windows and lanterns give light of their own. */
function glowing<M extends THREE.Material>(m: M): M {
  lit(m, [0.9, 2]);
  const was = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r);
    skylit(sh);
    const at = "#include <emissivemap_fragment>";
    if (!sh.fragmentShader.includes(at) || !sh.fragmentShader.includes("#include <color_fragment>")) throw new Error("three's emissive light is put in another way now");
    Object.assign(sh.uniforms, { poolTop: SKY.top, poolLow: SKY.low, poolBand: SKY.skyBand });
    sh.fragmentShader = `varying float vGlow, vPours; uniform float lamp, poolBand; uniform vec3 poolTop, poolLow;\n${ROCK}\n${sh.fragmentShader.replace("void main() {", GRAIN).replace("#include <color_fragment>", `#include <color_fragment>\n diffuseColor.rgb = rocked(diffuseColor.rgb);\n${POURS}`).replace(at, `${at}\n ${STANDS}\n totalEmissiveRadiance += vGlow * lamp * (vColor.b > vColor.r * 1.5 ? vColor * 2.4 : vec3(3.4, 1.9, 0.75)); if (vGlow > 0.5) diffuseColor.rgb *= 0.25 + min(0.75, lamp);`)}`;
  };
  return m;
}
/** Falling water throws no shadow: its sheets lay in one another's, in fine stripes. */
function shadeless(m: THREE.Material) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r);
    if (!sh.fragmentShader.includes("void main() {")) throw new Error("three's depth shader begins another way now");
    sh.fragmentShader = `varying float vPours;\n${sh.fragmentShader.replace("void main() {", "void main() { if (vPours >= 0.0) discard;")}`;
  };
  m.customProgramCacheKey = () => key + "shadeless";
}
function drawn(b: Built, u: Record<string, THREE.IUniform>, turns = false) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(b.pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(b.nor, 4, true));
  g.setAttribute("color", new THREE.BufferAttribute(b.col, 3, true));
  g.setAttribute("more", new THREE.BufferAttribute(b.more, 4, true));
  g.setIndex(new THREE.BufferAttribute(b.idx, 1));
  return made(g, u, turns);
}
function made(g: THREE.BufferGeometry, u: Record<string, THREE.IUniform>, turns = false) {
  const mesh = flowing(g, { decl: DECL, pose: POSE, tint: "vColor.rgb = color;", lit: glowing, uniforms: u });
  thinning(mesh.customDepthMaterial!);
  shadeless(mesh.customDepthMaterial!);
  if (!turns) delete mesh.userData.moves; // (what sways here sways in place)
  mesh.userData.casts = true;
  return mesh;
}
/** How wide a cube of a plainer version (plainer.ts) may look (points of the picture); and how far the wind and a floating thing's own rising and sinking may carry a point (m). */
const SEEN = 1 / 3,
  SWAYS = 8;
const NONE = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false, depthWrite: false });
/** Nothing of it is drawn while it is out of the picture (or out of the sun's, for its shadow): where it is, seen from its middle. (What turns, however it is turned.) */
function placed(m: THREE.Mesh, about?: THREE.Vector3) {
  const g = m.geometry,
    p = g.getAttribute("position") as THREE.BufferAttribute;
  g.computeBoundingBox();
  g.computeBoundingSphere();
  const s = g.boundingSphere!;
  if (about) {
    let r = 0;
    for (let i = 0; i < p.count; i++) r = Math.max(r, Math.hypot(p.getX(i) - about.x, p.getY(i) - about.y, p.getZ(i) - about.z));
    s.set(about, r);
  }
  s.radius += SWAYS;
  m.userData.middle = s.center.clone();
  m.frustumCulled = true;
}
/** A small bridge over a stream, by the way. */
interface Span { from: number; to: number; ax: number; az: number; bx: number; bz: number }
/** How high a built thing is over each square of its ground (`CELL` m) where it stands on it, not where it hangs over it (a roof, a bridge): its corners, and the middles of its edges and faces (from its own middle; what is drawn has z the other way). */
const CELL = 1.5, topsOf = (p: ArrayLike<number>, idx: ArrayLike<number>) => {
  const t = new Map<number, number>(), low = new Set<number>(), put = (x: number, y: number, z: number) => { const k = Math.round(x / CELL) * 8192 + Math.round(-z / CELL); if (y < 2.5) low.add(k); if (y > (t.get(k) ?? 0)) t.set(k, y); };
  for (let i = 0; i + 2 < idx.length; i += 3) {
    const [a, b, c] = [3 * idx[i], 3 * idx[i + 1], 3 * idx[i + 2]];
    for (const [q, r] of [[a, b], [b, c], [c, a]]) put(p[q], p[q + 1], p[q + 2]), put((p[q] + p[r]) / 2, (p[q + 1] + p[r + 1]) / 2, (p[q + 2] + p[r + 2]) / 2);
    put((p[a] + p[b] + p[c]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3, (p[a + 2] + p[b + 2] + p[c + 2]) / 3);
  }
  for (const [k, y] of t) if (y < 1 || !low.has(k)) t.delete(k);
  return t;
};
interface Work {
  /** (`built`, when first asked) */
  tops?: Map<number, number>;
  /** (a small bridge) */
  span?: Span;
  /** Metres along the way. */
  s: number;
  plot?: Plot;
  site: Site;
  near: THREE.Mesh;
  far: THREE.Mesh;
  /** The finer version with fewer triangles, from as far off as that does not show (`q`: how wide its cubes are, m; `v`: from where to where it is drawn); and then `near` once more, for its shadow alone. */
  plainer: { q: number; mesh: THREE.Mesh; v: THREE.Vector4 }[];
  caster?: THREE.Mesh;
  /** How far from its middle anything of it is (m). */
  reach: number;
  /** Sails and wheels; and how much of them is to be seen. */
  turns: THREE.Mesh[];
  /** The same once more, for the shadows beyond the sharp ones. */
  shades: THREE.Mesh[];
  c: THREE.Vector4;
  u: { siteAt: { value: THREE.Vector3 }; hangs: { value: number }; lamp: typeof LAMP; eyeAt: typeof EYE };
  a: THREE.Vector4;
  b: THREE.Vector4;
  /** As `a` and `b`: the whole of the finer version, for its shadow. */
  b0: THREE.Vector4;
  since: number;
  soft: boolean;
  /** As far as this its finer version is drawn (m). */
  fine: number;
  /** How far up it goes (m, from the ground at its middle). */
  tall: number;
}
export class Works {
  /** Toward the sun. (Light's own; main.ts gives it.) */
  sun = new THREE.Vector3(0, 1, 0);
  group = new THREE.Group();
  smoke = new Smoke();
  all: Work[] = [];
  on = true;
  /** How many points of the picture a thing 1 m wide has at 1 m (main.ts). */
  points = 1300;
  /** All that is built along the day's road (road.ts), the same wherever one comes from, each known by where it stands (m along the road); and the stretch of road round a metre of it. */
  plots: Plot[] = [];
  stretch?: (mark: number) => [number, number][];
  /** Where nothing may be built round it. */
  lanes?: (mark: number) => [number, number][];
  /** Those asked for before anything else was ready for them. */
  private asked = new Map<number, Promise<Site | undefined>>();
  /** How far along the way streams have been looked for. */
  private looked = -1e9;
  /** The small bridges over streams, by the way: from where to where (m along it), and the line their planks take (x, z, x, z). Known as soon as the stream is found, before the bridge itself is made. */
  private spans: Span[] = [];
  /** The way at `s`, where it is `x`, `z`: over a small bridge along the middle of its planks. (The planks go straight from bank to bank and the way bends over the water as it likes: the three walked up to 2.5 m beside the bridge, over the stream; the tester, 20261231, 35.77 km.) */
  straight(s: number, at: [number, number]): [number, number] {
    for (const q of this.spans) {
      if (s <= q.from || s >= q.to) continue;
      const u = (s - q.from) / (q.to - q.from), e = Math.min(1, Math.min(s - q.from, q.to - s) / 3), k = e * e * (3 - 2 * e);
      return [at[0] + (q.ax + (q.bx - q.ax) * u - at[0]) * k, at[1] + (q.az + (q.bz - q.az) * u - at[1]) * k];
    }
    return at;
  }
  /** Told when something has been built, or is gone. */
  changed?: () => void;
  /** Told when the planks of a small bridge are there: from where to where they go, by the way. */
  bridged?: (from: number, to: number) => void;
  /** What is under the way there: whether it is water. */
  wet?: (x: number, z: number) => boolean;
  private making = 0;
  /** Is there more to come within sight just now? */
  awaits(w: { x: number; z: number; along: number; long: number; mark: (s: number) => number }) {
    return this.on && (this.making > 0 || this.due(w.mark(w.along), w.x, w.z).length > 0 || (!!this.wet && w.long > 60 && this.looked < Math.min(w.long - 50, w.along + 600)));
  }
  /** What stands round about somebody so far along the road; and what of it does not yet, nor is on its way. */
  private near = (mark: number, x: number, z: number) => this.plots.filter((q) => stands(q, mark, x, z));
  private due = (mark: number, x: number, z: number) => this.near(mark, x, z).filter((q) => !this.coming.has(q.s) && !this.all.some((w) => w.plot?.s === q.s));
  private coming = new Set<number>();
  /** Somebody will be there soon, or may be (`perhaps`): have it made. */
  expect(mark: number, x: number, z: number, perhaps = false) {
    if (!this.on) return;
    const near = this.near(mark, x, z);
    if (!perhaps) for (const s of [...this.asked.keys()]) if (!near.some((q) => q.s === s)) this.asked.delete(s);
    for (const q of near) if (!this.asked.has(q.s)) this.asked.set(q.s, this.make(this.stretch!(q.s), q.seed, q.as, q.nth, this.lanes!(q.s)));
  }
  /** What throws shadows beyond the sharp ones (Light.casters); and whether there is more of it than when this was last looked at. */
  casters?: THREE.Scene;
  cast = false;
  /** How far over level ground a thing's shadow goes (m). */
  private goes = (w: Work) => Math.min(1500, (w.tall * Math.hypot(this.sun.x, this.sun.z)) / Math.max(0.05, this.sun.y));
  /** Whether the shadow of something may fall within `r` m of a place: by what it covers of the ground, seen from above, moved as far away from the sun as that goes. (Not by the ground kept clear for it, `site.r`, alone: that is 6 m
   * for the roof over the glowing caves, which reaches 480 m each way. So it threw its shadow only while that of its middle was within 200 m of us, and on the way out the floor we stood on went from dark to bright from one picture to
   * the next, under solid rock: 29 December, 20.663 km. Nor by how far off anything of it is, `reach`: islands of 400,000 triangles would throw theirs where it cannot come) */
  private falls(w: Work, x: number, z: number, r: number) {
    const { min, max } = w.near.geometry.boundingBox!, flat = Math.hypot(this.sun.x, this.sun.z) || 1, k = w.site.r;
    let from = 0, to = this.goes(w);
    // (what is drawn has z the other way)
    for (const [p, by, lo, hi] of [[x - w.site.x, -this.sun.x / flat, Math.min(min.x, -k), Math.max(max.x, k)], [z - w.site.z, this.sun.z / flat, Math.min(-max.z, -k), Math.max(-min.z, k)]]) {
      const s = by || 1e-9, a = (p - hi - r) / s, b = (p - lo + r) / s;
      (from = Math.max(from, Math.min(a, b))), (to = Math.min(to, Math.max(a, b)));
    }
    return from <= to;
  }
  /** All that is built, and throws its shadow, within `r` m, as those shadows need it. */
  *shades(cam: { x: number; z: number }, r: number, origin: { x: number; z: number }): Generator<THREE.Mesh[]> {
    if (!this.on) return;
    for (const w of this.all) {
      if (Math.hypot(w.site.x - origin.x - cam.x, w.site.z - origin.z - cam.z) > r + w.site.r + this.goes(w) && !this.falls(w, origin.x + cam.x, origin.z + cam.z, r)) continue;
      for (const m of w.shades) m.matrixWorld.makeTranslation(w.u.siteAt.value.x, w.u.siteAt.value.y, w.u.siteAt.value.z);
      yield w.shades;
    }
  }
  /** How high the top of what is built there is (m, as the land's heights; -1e9: nothing is), within some `r` m of a place: who is to be seen must not stand behind it. What has not been made yet: Infinity, on most of the ground that is kept for it. */
  built(x: number, z: number, r: number) {
    let top = -1e9; if (!this.on) return top;
    for (const w of this.all) {
      const q = w.site, dx = x - q.x, dz = z - q.z; if (q.floats || q.over || w.tall < 1.4 || Math.abs(dx) > w.reach + r || Math.abs(dz) > w.reach + r) continue;
      const t = (w.tops ??= topsOf(w.near.geometry.getAttribute("position").array, w.near.geometry.index!.array)), n = Math.ceil(r / CELL), i = Math.round(dx / CELL), k = Math.round(dz / CELL);
      for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) { const h = t.get((i + a) * 8192 + k + b); if (h !== undefined) top = Math.max(top, q.y + h); }
    }
    for (const q of this.plots) if (Math.abs(q.x - x) < 80 && Math.hypot(q.x - x, q.z - z) < 0.6 * q.r + r && !this.all.some((w) => w.plot?.s === q.s)) return Infinity;
    return top;
  }
  private trip = 0;
  /** Where the origin is, as last told. */
  private now?: { x: number; z: number };
  /** `make`: has the worker make one; `ready`: gets a mesh on to the card in a frame of its own; `clear`: nothing may grow there. */
  constructor(private make: (way: [number, number][], seed: number, kind?: string, nth?: number, lane?: [number, number][]) => Promise<Site | undefined>, private ready: (m: THREE.Mesh) => Promise<unknown> | unknown, /** Whether there is a picture to be seen. */ private seen: () => boolean, private clearing: (at: [number, number, number][]) => void) {
    this.group.add(this.smoke.mesh);
  }
  private dummy?: THREE.Mesh;
  /** While the page loads: something to make the shaders for (and then, without it, no more). */
  warm(on: boolean) {
    if (on) {
      const n = new Int8Array(12).fill(64);
      this.dummy = drawn({ pos: new Float32Array(9), nor: n, col: new Uint16Array(9), more: new Uint8Array(12), idx: new Uint32Array([0, 1, 2]) }, { siteAt: { value: new THREE.Vector3() }, hangs: { value: 0 }, lamp: LAMP, eyeAt: EYE, rocky: { value: 1 }, shown: { value: new THREE.Vector4(1, -30, 0, 0) }, ...STILL }, true);
      this.group.add(this.dummy);
    } else if (this.dummy) this.group.remove(this.dummy), this.dummy.geometry.dispose();
    this.smoke.mesh.visible = on;
    return this.dummy!;
  }
  clear() {
    this.trip++;
    this.coming.clear();
    for (const w of this.all) this.drop(w);
    this.all = [];
    this.looked = -1e9;
    this.spans = [];
    this.smoke.from([]);
  }
  /** For a check: all that is on its way in is there. */
  settle() {
    for (const w of this.all) w.soft = false;
    for (const w of this.all) for (const v of [w.a, w.b, w.b0, w.c, ...w.plainer.map((p) => p.v)]) v.x = 1;
  }
  private drop(w: Work) {
    for (const m of w.shades) this.casters?.remove(m), m.geometry.dispose();
    for (const m of [w.near, w.far, ...w.turns, ...w.plainer.map((p) => p.mesh)]) this.group.remove(m), m.geometry.dispose(), (m.material as THREE.Material).dispose(), m.customDepthMaterial!.dispose(), (m.userData.moves as THREE.Material | undefined)?.dispose();
    if (w.caster) this.group.remove(w.caster), w.caster.geometry.dispose(), w.caster.customDepthMaterial!.dispose();
  }
  /** Have one made and stand it there. */
  async add(way: [number, number][], s: number, seed: number, now: number, soft: boolean, origin: { x: number; z: number }, kind?: string, plot?: Plot) {
    const my = this.trip;
    this.making++;
    const site = await ((plot && this.asked.get(plot.s)) ?? this.make(way, seed, kind, plot?.nth ?? 0, plot && this.lanes!(plot.s))).finally(() => void this.making--);
    if (!site || my !== this.trip) return undefined;
    // (where nothing is shown yet, it is simply there)
    soft &&= this.seen();
    const base = { siteAt: { value: new THREE.Vector3() }, hangs: { value: site.floats ? 1 : 0 }, lamp: LAMP, eyeAt: EYE, rocky: { value: site.floats || site.kind === "isle" ? 1 : 0 }, ...STILL },
      high = upright(site.near.pos)[1],
      fine = fineTo(site),
      a = new THREE.Vector4(soft ? 0 : 1, -30, fine + 20, 0),
      b = new THREE.Vector4(soft ? 0 : 1, fine + 20, 0, 0),
      b0 = a.clone(),
      near = drawn(site.near, { ...base, shown: { value: a } }),
      far = drawn(site.far, { ...base, shown: { value: b } }),
      c = new THREE.Vector4(soft ? 0 : 1, -30, 0, 0),
      turns = site.turns.map((t) => drawn(t.built, { ...base, shown: { value: c }, spinAt: { value: new THREE.Vector4(...t.at, t.speed) }, spinAxis: { value: new THREE.Vector3(...t.axis) } }, true)),
      plainer = (site.plainer ?? []).map(({ q, built }) => {
        const v = new THREE.Vector4(a.x, 1e9, 0, 0);
        return { q, v, mesh: drawn(built, { ...base, shown: { value: v } }) };
      });
    let caster: THREE.Mesh | undefined;
    if (plainer.length) {
      // (a shadow near by may be of something far up: it keeps every edge)
      const g = new THREE.BufferGeometry();
      for (const n of ["position", "normal", "color", "more"]) g.setAttribute(n, near.geometry.getAttribute(n));
      g.setIndex(near.geometry.index);
      caster = made(g, { ...base, shown: { value: b0 } });
      (caster.material as THREE.Material).dispose();
      caster.material = NONE;
      caster.onBeforeRender = () => g.setDrawRange(0, 0);
      caster.onBeforeShadow = () => g.setDrawRange(0, Infinity);
      near.userData.casts = false;
    }
    for (const m of [near, far, ...plainer.map((p) => p.mesh)]) placed(m);
    if (caster) placed(caster);
    turns.forEach((m, i) => placed(m, new THREE.Vector3(...site.turns[i].at)));
    const reach = near.geometry.boundingSphere!.center.length() + near.geometry.boundingSphere!.radius;
    for (const m of [near, far, ...turns, ...plainer.map((p) => p.mesh)]) await this.ready(m);
    if (my !== this.trip) return undefined;
    const w: Work = { s, plot, site, near, far, plainer, caster, reach, turns, shades: [fine > 2 * FINE ? near : far, ...turns].map((m) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", m.geometry.getAttribute("position"));
      g.setIndex(m.geometry.index);
      const e = new THREE.Mesh(g, SHADE1);
      e.frustumCulled = false;
      this.casters?.add(e);
      return e;
    }), u: base, a, b, b0, c, since: -1, soft, fine, tall: Math.max(0, high) };
    this.cast = true;
    this.group.add(near, far, ...turns, ...plainer.map((p) => p.mesh), ...(caster ? [caster] : []));
    this.all.push(w);
    this.clearing(site.clear);
    // (by where the origin is now, not by where it was when this was begun: it may have moved in between, and all that is built would stand by the old one, up to 1200 m off. Whole villages went out of the
    // picture, and rocks came into it that stand elsewhere: `walk.mjs seams`, 2026-12-24)
    this.from(this.now ?? origin);
    if (site.mown.length) this.changed?.();
    return w;
  }
  /** How high one treads at a place of the world where the ground is `h`: on the planks of a bridge, if there is one. */
  tread(x: number, z: number, h: number) {
    for (const { site } of this.all) {
      if (!site.over || Math.abs(x - site.x) > 40 || Math.abs(z - site.z) > 40) continue;
      const [ax, az, bx, bz, y] = site.over,
        l = Math.hypot(bx - ax, bz - az),
        u = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l,
        v = Math.abs((x - ax) * (bz - az) - (z - az) * (bx - ax)) / l;
      // (a step up at either end, taken over a metre)
      if (v < 1.6 && u > -1 && u < l + 1) return h + (Math.max(h, y) - h) * Math.min(1, Math.max(0, Math.min(u + 1, l + 1 - u)));
    }
    return h;
  }
  /** How near the way comes to a bridge at `s` metres along it: 0 on it, 1 from some 16 m off. */
  narrow(s: number) {
    let k = 1;
    for (const w of this.all) {
      if (!w.site.over) continue;
      const [ax, az, bx, bz] = w.site.over,
        u = Math.min(1, Math.max(0, (Math.abs(s - w.s) - Math.hypot(bx - ax, bz - az) / 2 - 2) / 14));
      k = Math.min(k, u * u * (3 - 2 * u));
    }
    return k;
  }
  /** The origin is here now. */
  from(o: { x: number; z: number }) {
    this.now = o;
    for (const w of this.all) {
      w.u.siteAt.value.set(w.site.x - o.x, w.site.y, o.z - w.site.z);
      for (const m of [w.near, w.far, ...w.turns, ...w.plainer.map((p) => p.mesh), w.caster]) m?.geometry.boundingSphere!.center.copy(m.userData.middle as THREE.Vector3).add(w.u.siteAt.value);
    }
    this.smoke.from(this.all.flatMap((w) => w.site.smoke.map(([x, y, z, steam]) => Object.assign(new THREE.Vector3(x, y, z).add(w.u.siteAt.value), { steam: !!steam }))));
  }
  /** `mark`: how far along the road one is, so many metres along the way; `of`: the other way about. */
  step(w: { now: number; x: number; z: number; along: number; long: number; /** The way as it lies, without what `straight` does to it: what is laid by it must not depend on what is there already. */ raw: (s: number) => [number, number]; mark: (s: number) => number; of: (m: number) => number }, origin: { x: number; z: number }) {
    if (!this.on) return;
    // (one after another while there is a picture; before that all at once)
    const here = w.mark(w.along),
      seen = this.seen();
    if (!seen || !this.coming.size)
      for (const q of this.due(here, w.x, w.z).sort((a, b) => Math.abs(a.s - here) - Math.abs(b.s - here)).slice(0, seen ? 1 : undefined)) {
        const my = this.trip;
        this.coming.add(q.s);
        void this.add(this.stretch!(q.s), w.of(q.s), q.seed, w.now, true, origin, q.as, q).then((got) => {
          if (my !== this.trip) return;
          this.coming.delete(q.s);
          // (it was planned to stand there; were it not to be had after all, it is not asked for again)
          if (!got) this.plots = this.plots.filter((p) => p.s !== q.s);
        });
      }
    // streams that the way goes over: a bridge, while they are still some way off, or behind us, if we have come from elsewhere. (Looked for at every other metre of the road, so that it is the same
    // bridge whoever comes to it)
    if (this.wet && w.long > 60) {
      if (this.looked > w.along + 1300) this.looked = -1e9;
      this.looked = Math.max(this.looked, w.along - 500);
      const to = Math.min(w.long - 50, w.along + 620);
      for (let n = 0; n < (seen ? 60 : 600) && this.looked < to; n++, this.looked += 2) {
        this.looked += (2 - (w.mark(this.looked) % 2)) % 2;
        const a = this.looked,
          at = (s: number) => this.wet!(...w.raw(s));
        if (!at(a) || at(a - 2)) continue;
        let b = a;
        while (b < a + 48 && at(b)) b += 2;
        this.looked = b;
        // (unless there is one)
        const [mx, mz] = w.raw((a + b) / 2);
        if (b - a > 2 && b < a + 48 && !this.all.some((q) => q.site.over && Math.hypot(q.site.x - mx, q.site.z - mz) < 16)) {
          const [ax, az] = w.raw(a - 3.8), [bx, bz] = w.raw(b + 2.2), span: Span = { from: a - 3.8, to: b + 2.2, ax, az, bx, bz };
          this.spans.push(span);
          void this.add([[ax, az], [bx, bz]], (a + b) / 2, Math.round(w.mark(a)) + 7, w.now, true, origin, "bridge").then((got) => { if (got) (got.span = span), this.bridged?.(span.from, span.to); else this.spans = this.spans.filter((q) => q !== span); });
        }
      }
    }
    for (const q of this.all.slice()) {
      const d = Math.hypot(q.site.x - w.x, q.site.z - w.z);
      // (what is planned along the road, by the road; a bridge, by the way one goes)
      if (q.plot ? !stands(q.plot, here, w.x, w.z, 200) : d > 2600 || (q.s < w.along - 700 && d > 700)) {
        this.drop(q);
        this.all.splice(this.all.indexOf(q), 1);
        if (q.span) this.spans = this.spans.filter((o) => o !== q.span);
        this.from(origin);
        if (q.site.mown.length) this.changed?.();
        continue;
      }
      // (from when it was there, not from when it was asked for: what had taken a second to make was a quarter there at once)
      if (q.since < 0) q.since = w.now;
      const k = q.soft ? Math.min(1, (w.now - q.since) / 4) : 1;
      for (const v of [q.a, q.b, q.b0, q.c, ...q.plainer.map((p) => p.v)]) v.x = k;
      // (its shadow lies where the sun puts it: a rock that floats 60 m up throws its own 100 m away and more. By how far off the thing itself was, that shadow would be missing among the sharp ones, and a broad
      // dark patch go out as they reach it)
      const casts = this.falls(q, w.x, w.z, 190);
      for (const m of q.turns) (m.visible = d < 1500), (m.castShadow = casts);
      // (each version up to where the next one's cubes are no wider than a third of a point, even at its nearest side)
      const from = q.plainer.map((p) => Math.min(q.fine, q.reach + (p.q * this.points) / SEEN)),
        until = [...from.slice(1), q.fine];
      q.a.z = (from[0] ?? q.fine) + 20;
      q.near.visible = d < q.a.z + 20;
      q.plainer.forEach(({ mesh, v }, i) => {
        (v.y = from[i] + 20), (v.z = until[i] + 20);
        mesh.visible = until[i] > from[i] && d > from[i] - 20 && d < until[i] + 40;
        mesh.castShadow = false;
      });
      q.far.visible = d > q.fine - 20;
      q.near.castShadow = q.far.castShadow = casts;
      if (q.caster) (q.near.castShadow = false), (q.caster.visible = q.caster.castShadow = casts && d < q.fine + 40);
    }
  }
}

/** Smoke from chimneys: soft puffs that rise, drift off with the wind, grow and thin out. And steam from hot water: the same, white, broad and slow (told by a number less than nothing in `fire.w`). */
const PUFFS = 22,
  FIRES = 24;
class Smoke {
  mesh: THREE.Mesh;
  private g = new THREE.InstancedBufferGeometry();
  private at = new Float32Array(FIRES * PUFFS * 4);
  constructor() {
    this.g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    this.g.setIndex([0, 1, 2, 0, 2, 3]);
    this.g.setAttribute("fire", new THREE.InstancedBufferAttribute(this.at, 4));
    this.g.instanceCount = 0;
    this.mesh = new THREE.Mesh(
      this.g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { windT: AIR.windT, blow: AIR.blow, gust: AIR.gust, low: SKY.low, top: SKY.top, sc: SKY.sc },
        vertexShader: `attribute vec4 fire; uniform float windT, gust; uniform vec2 blow; varying vec2 q; varying float age, who, steam;
          // (a puff is drawn out along the way it goes, as far as to the next one: blown fast they would be a row of dots. Its square keeps its face to us: turned over, as it was until 2026-12-29, nothing at all is drawn)
          void main() { steam = step(fire.w, -0.5); float life = mix(11.0, 17.0, steam), i = abs(fire.w) - steam; who = fract(i * 0.6180339); age = fract(windT / life + i / ${PUFFS.toFixed(1)}); float t = age * life; q = position.xy;
            vec3 c = fire.xyz + vec3(blow.x, 0.0, blow.y) * (0.5 + 2.4 * gust) * t * (0.35 + 0.65 * smoothstep(0.0, 5.0, t)) + vec3(0.0, mix(1.15, 0.85, steam) * t * (1.0 - mix(0.035, 0.022, steam) * t), 0.0) + mix(0.35, 1.3, steam) * age * vec3(sin(t * 0.9 + who * 20.0), 0.6 * sin(t * 1.3 + who * 9.0), cos(t * 0.8 + who * 14.0));
            float r = mix(0.22 + 0.24 * t * (0.8 + 0.4 * who), 0.7 + 0.5 * t * (0.6 + 0.8 * who), steam); vec3 v = vec3(blow.x, 0.0, blow.y) * (0.5 + 2.4 * gust) * (0.35 + 0.65 * smoothstep(0.0, 5.0, t)) + vec3(0.0, 1.15 * (1.0 - 0.07 * t), 0.0); vec2 way = (viewMatrix * vec4(v, 0.0)).xy; float go = length(way); way = go > 1e-3 ? way / go : vec2(0.0, 1.0);
            vec4 p = viewMatrix * vec4(c, 1.0); p.xy += way * position.y * max(r, 1.15 * go * life / ${PUFFS.toFixed(1)}) + vec2(way.y, -way.x) * position.x * r; gl_Position = projectionMatrix * p; }`,
        fragmentShader: `uniform vec3 low, top, sc; varying vec2 q; varying float age, who, steam; void main() { float d = length(q); /* (steam: thin over the water, so that one sees the water, thicker as it goes up, and torn into wisps) */ float torn = 0.5 + 0.25 * sin(q.x * 4.0 + who * 40.0 + 2.0 * sin(q.y * 2.3 + who * 17.0)) + 0.25 * sin(q.x * 9.0 - q.y * 3.0 + who * 71.0); float a = smoothstep(1.0, 0.1, d) * 0.6 * mix(smoothstep(0.0, 0.05, age), smoothstep(0.0, 0.3, age) * mix(0.4, 1.0, smoothstep(0.2, 0.8, torn)), steam) * pow(1.0 - age, 1.5); if (a < 0.004) discard; vec3 sky = mix(low, top, 0.3); /* (steam is white: as light as the sky is, with only a little of its color; and it comes apart in wisps) */ gl_FragColor = vec4(mix(mix(low, top, 0.55) * (0.5 + 0.16 * q.y) + sc * 0.012, mix(vec3(dot(sky, vec3(0.3333))), sky, 0.25) * (1.7 + 0.2 * q.y), steam), a * mix(1.0, 0.45 + 0.4 * who, steam)); }`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 12;
  }
  from(fires: (THREE.Vector3 & { steam?: boolean })[]) {
    const n = Math.min(FIRES, fires.length);
    for (let i = 0; i < n; i++) for (let k = 0; k < PUFFS; k++) this.at.set([fires[i].x, fires[i].y, fires[i].z, fires[i].steam ? -1 - k - i * 0.37 : k + i * 0.37], (i * PUFFS + k) * 4);
    this.g.instanceCount = n * PUFFS;
    this.g.getAttribute("fire").needsUpdate = true;
    this.mesh.visible = n > 0;
  }
}
