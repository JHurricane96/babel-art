// Houses, hamlets and floating rocks on the walk (sites.ts makes them): one every kilometre or two, made while it is still far off, coming in as a tree does, its chimneys smoking.
import * as THREE from "three";
import { EYE, flowing } from "../concept/stage/flow";
import { AIR } from "../concept/stage/wind";
import { hash2 } from "../vista/common";
import { GRAIN, SHADE1, thinning } from "./plants";
import { cut } from "./glide";
import type { Built, Site } from "./sites";
import { SKY, lit } from "./air";

/** How brightly windows glow, by the hour. */
export const LAMP = { value: 0.3 };
const DECL = `attribute vec4 more; uniform vec3 siteAt; uniform vec4 shown; uniform float hangs, lamp; uniform vec3 eyeAt; uniform vec4 spinAt; uniform vec3 spinAxis; varying vec2 vFade; varying float vGlow;
    vec3 spun(vec3 v, float t) { float a = mod(spinAt.w * t, 6.2831853); return v * cos(a) + cross(spinAxis, v) * sin(a) + spinAxis * dot(spinAxis, v) * (1.0 - cos(a)); }
    vec3 blown(vec3 q, float t) { if (more.x < 0.5 && more.y > 0.5) { vec2 w = q.xz + siteAt.xz; return vec3(0.0, 0.07 * sin(t * 1.1 + w.x * 0.22 + w.y * 0.1) + 0.05 * sin(t * 1.7 + w.y * 0.3), 0.0); } return more.x * more.y * 0.07 * (0.35 + gust) * vec3(sin(t * 2.6 + q.x * 0.9 + q.y), 0.5 * sin(t * 3.1 + q.z), sin(t * 2.2 + q.z * 0.8 + q.y)) + vec3(0.0, hangs * (0.55 * sin(t * 0.21 + siteAt.x * 0.01) + 0.2 * sin(t * 0.37)), 0.0); }`,
  POSE = `{ float d = distance(siteAt.xz, eyeAt.xz); vFade = vec2(shown.x * smoothstep(shown.y - 20.0, shown.y, d + 0.01), shown.z > 0.0 ? smoothstep(shown.z - 20.0, shown.z, d) : 0.0); vGlow = more.w; }
    n = normal; a = position + siteAt; p = a + blown(position, T);
    if (spinAt.w != 0.0) { n = spun(normal, T); p += spinAt.xyz + spun(position - spinAt.xyz, T) - position; }`,
  /** Nothing of it turns. */
  STILL = { spinAt: { value: new THREE.Vector4(0, 0, 0, 0) }, spinAxis: { value: new THREE.Vector3(1, 0, 0) } };
/** Windows and lanterns give light of their own. */
function glowing<M extends THREE.Material>(m: M): M {
  lit(m, [0.9, 2]);
  const was = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r);
    const at = "#include <emissivemap_fragment>";
    if (!sh.fragmentShader.includes(at)) throw new Error("three's emissive light is put in another way now");
    sh.fragmentShader = `varying float vGlow; uniform float lamp;\n${sh.fragmentShader.replace("void main() {", GRAIN).replace(at, `${at}\n totalEmissiveRadiance += vGlow * lamp * vec3(3.4, 1.9, 0.75); if (vGlow > 0.5) diffuseColor.rgb *= 0.25 + min(0.75, lamp);`)}`;
  };
  return m;
}
function drawn(b: Built, u: Record<string, THREE.IUniform>, turns = false) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(b.pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(b.nor, 4, true));
  g.setAttribute("color", new THREE.BufferAttribute(b.col, 3, true));
  g.setAttribute("more", new THREE.BufferAttribute(b.more, 4, true));
  g.setIndex(new THREE.BufferAttribute(b.idx, 1));
  const mesh = flowing(g, { decl: DECL, pose: POSE, tint: "vColor.rgb = color;", lit: glowing, uniforms: u });
  thinning(mesh.customDepthMaterial!);
  if (!turns) delete mesh.userData.moves; // (what sways here sways in place)
  mesh.userData.casts = true;
  return mesh;
}
/** From how far off the finer version of a house is drawn (m); and of what is larger, as much further. (A floating rock, 70 m high and 300 points in the picture at that distance, went from crags to a smooth cone within 20 m
 * of walking: 12,000 points by up to 136 of 255. A hamlet changes 230 there, by 22.) */
const FINE = 330,
  HOUSE = 12;
/** From how low to how high it goes (m). */
function upright(pos: ArrayLike<number>): [number, number] {
  let [low, high] = [1e9, -1e9];
  for (let i = 1; i < pos.length; i += 3) (low = Math.min(low, pos[i])), (high = Math.max(high, pos[i]));
  return [low, high];
}
interface Work {
  s: number;
  site: Site;
  near: THREE.Mesh;
  far: THREE.Mesh;
  /** Sails and wheels; and how much of them is to be seen. */
  turns: THREE.Mesh[];
  /** The same once more, for the shadows beyond the sharp ones. */
  shades: THREE.Mesh[];
  c: THREE.Vector4;
  u: { siteAt: { value: THREE.Vector3 }; hangs: { value: number }; lamp: typeof LAMP; eyeAt: typeof EYE };
  a: THREE.Vector4;
  b: THREE.Vector4;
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
  private next = 0;
  /** How many great things we have come to: they take turns (sites.ts). */
  private nth = 0;
  /** How far along the way streams have been looked for. */
  private looked = 0;
  /** Told when something has been built, or is gone. */
  changed?: () => void;
  /** What is under the way there: whether it is water. */
  wet?: (x: number, z: number) => boolean;
  private busy = false;
  private making = 0;
  /** Is there more to come within sight just now? */
  awaits(w: { along: number; long: number }) {
    return this.on && (this.busy || this.making > 0 || (w.long > 400 && this.next < w.along + 1700 && this.next + 80 < w.long));
  }
  /** What throws shadows beyond the sharp ones (Light.casters); and whether there is more of it than when this was last looked at. */
  casters?: THREE.Scene;
  cast = false;
  /** How far over level ground a thing's shadow goes (m). */
  private goes = (w: Work) => Math.min(1500, (w.tall * Math.hypot(this.sun.x, this.sun.z)) / Math.max(0.05, this.sun.y));
  /** All that is built, and throws its shadow, within `r` m, as those shadows need it. */
  *shades(cam: { x: number; z: number }, r: number, origin: { x: number; z: number }): Generator<THREE.Mesh[]> {
    if (!this.on) return;
    for (const w of this.all) {
      if (Math.hypot(w.site.x - origin.x - cam.x, w.site.z - origin.z - cam.z) > r + w.site.r + this.goes(w)) continue;
      for (const m of w.shades) m.matrixWorld.makeTranslation(w.u.siteAt.value.x, w.u.siteAt.value.y, w.u.siteAt.value.z);
      yield w.shades;
    }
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
      this.dummy = drawn({ pos: new Float32Array(9), nor: n, col: new Uint16Array(9), more: new Uint8Array(12), idx: new Uint32Array([0, 1, 2]) }, { siteAt: { value: new THREE.Vector3() }, hangs: { value: 0 }, lamp: LAMP, eyeAt: EYE, shown: { value: new THREE.Vector4(1, -30, 0, 0) }, ...STILL }, true);
      this.group.add(this.dummy);
    } else if (this.dummy) this.group.remove(this.dummy), this.dummy.geometry.dispose();
    this.smoke.mesh.visible = on;
    return this.dummy!;
  }
  clear() {
    this.trip++;
    this.busy = false;
    for (const w of this.all) this.drop(w);
    this.all = [];
    this.next = 0;
    this.looked = 0;
    this.smoke.from([]);
  }
  /** For a check: all that is on its way in is there. */
  settle() {
    for (const w of this.all) w.soft = false;
    for (const w of this.all) w.a.x = w.b.x = w.c.x = 1;
  }
  private drop(w: Work) {
    for (const m of w.shades) this.casters?.remove(m), m.geometry.dispose();
    for (const m of [w.near, w.far, ...w.turns]) this.group.remove(m), m.geometry.dispose(), (m.material as THREE.Material).dispose(), m.customDepthMaterial!.dispose(), (m.userData.moves as THREE.Material | undefined)?.dispose();
  }
  /** Have one made and stand it there. */
  async add(way: [number, number][], s: number, seed: number, now: number, soft: boolean, origin: { x: number; z: number }, kind?: string, lane?: [number, number][]) {
    const my = this.trip;
    this.making++;
    const site = await this.make(way, seed, kind, this.nth, lane).finally(() => void this.making--);
    if (site?.kind === "great") this.nth++;
    if (!site || my !== this.trip) return undefined;
    // (where nothing is shown yet, it is simply there)
    soft &&= this.seen();
    const base = { siteAt: { value: new THREE.Vector3() }, hangs: { value: site.floats ? 1 : 0 }, lamp: LAMP, eyeAt: EYE, ...STILL },
      [low, high] = upright(site.near.pos),
      // (a floating rock for good: its plain version has other crags and scraps for trees, and there is nothing behind it but the sky)
      fine = site.floats ? 1e4 : FINE * Math.max(1, (high - low) / HOUSE),
      a = new THREE.Vector4(soft ? 0 : 1, -30, fine + 20, 0),
      b = new THREE.Vector4(soft ? 0 : 1, fine + 20, 0, 0),
      near = drawn(site.near, { ...base, shown: { value: a } }),
      far = drawn(site.far, { ...base, shown: { value: b } }),
      c = new THREE.Vector4(soft ? 0 : 1, -30, 0, 0),
      turns = site.turns.map((t) => drawn(t.built, { ...base, shown: { value: c }, spinAt: { value: new THREE.Vector4(...t.at, t.speed) }, spinAxis: { value: new THREE.Vector3(...t.axis) } }, true));
    for (const m of [near, far, ...turns]) await this.ready(m);
    if (my !== this.trip) return undefined;
    const w: Work = { s, site, near, far, turns, shades: [fine > 2 * FINE ? near : far, ...turns].map((m) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", m.geometry.getAttribute("position"));
      g.setIndex(m.geometry.index);
      const e = new THREE.Mesh(g, SHADE1);
      e.frustumCulled = false;
      this.casters?.add(e);
      return e;
    }), u: base, a, b, c, since: -1, soft, fine, tall: Math.max(0, high) };
    this.cast = true;
    this.group.add(near, far, ...turns);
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
    for (const w of this.all) w.u.siteAt.value.set(w.site.x - o.x, w.site.y, o.z - w.site.z);
    this.smoke.from(this.all.flatMap((w) => w.site.smoke.map(([x, y, z]) => new THREE.Vector3(x, y, z).add(w.u.siteAt.value))));
  }
  /** All of the walk that comes near a place of it, as far as it is known, and the line the eye takes there. */
  private lane(w: { long: number; at: (s: number) => [number, number] }, s: number): [number, number][] {
    const [x, z] = w.at(s),
      out: [number, number][] = [];
    let run: [number, number][] = [];
    for (let a = 0; a <= w.long; a += 6) {
      const p = w.at(a);
      if (Math.hypot(p[0] - x, p[1] - z) < 420) run.push(p);
      if (run.length && (Math.hypot(p[0] - x, p[1] - z) >= 420 || a + 6 > w.long)) out.push(...run, ...cut(run)), (run = []);
    }
    return out;
  }
  step(w: { now: number; x: number; z: number; along: number; long: number; at: (s: number) => [number, number] }, origin: { x: number; z: number }) {
    if (!this.on) return;
    if (!this.next) (this.next = w.along + 160 + 200 * hash2(Math.floor(w.x), 1, 827)), (this.nth = Math.floor(5 * hash2(Math.floor(w.x), 3, 827)));
    if (!this.busy && w.long > 400 && this.next < w.along + 1700 && this.next + 80 < w.long) {
      const s = this.next,
        my = this.trip,
        seed = 1 + (Math.floor(Math.abs(w.at(s)[0] * 3.1 + w.at(s)[1] * 1.7)) % 60000);
      this.busy = true;
      void this.add(Array.from({ length: 31 }, (_, i) => w.at(s + (i - 15) * 6)), s, seed, w.now, true, origin, undefined, this.lane(w, s)).then((got) => {
        if (my !== this.trip) return;
        this.busy = false;
        // (no room there: a little further on)
        this.next = s + (got ? 260 + 420 * hash2(seed, 2, 827) : 90);
      });
    }
    // streams that the way goes over: a bridge, while they are still some way off (or where we have been put by one)
    if (this.wet && w.long > 60) {
      this.looked = Math.max(this.looked, w.along - 30);
      const to = Math.min(w.long - 50, w.along + 620);
      for (let n = 0; n < 60 && this.looked < to; n++, this.looked += 2) {
        const a = this.looked,
          at = (s: number) => this.wet!(...w.at(s));
        if (!at(a) || at(a - 2)) continue;
        let b = a;
        while (b < a + 48 && at(b)) b += 2;
        this.looked = b;
        // (unless there is one)
        const [mx, mz] = w.at((a + b) / 2);
        if (b - a > 2 && b < a + 48 && !this.all.some((q) => q.site.over && Math.hypot(q.site.x - mx, q.site.z - mz) < 16)) void this.add([w.at(Math.max(0, a - 3.8)), w.at(b + 2.2)], (a + b) / 2, Math.floor(a) + 7, w.now, true, origin, "bridge");
      }
    }
    for (const q of this.all.slice()) {
      const d = Math.hypot(q.site.x - w.x, q.site.z - w.z);
      if (d > 2600 || (q.s < w.along - 700 && d > 700)) {
        this.drop(q);
        this.all.splice(this.all.indexOf(q), 1);
        this.from(origin);
        if (q.site.mown.length) this.changed?.();
        continue;
      }
      // (from when it was there, not from when it was asked for: what had taken a second to make was a quarter there at once)
      if (q.since < 0) q.since = w.now;
      const k = q.soft ? Math.min(1, (w.now - q.since) / 4) : 1;
      q.a.x = q.b.x = q.c.x = k;
      // (its shadow lies where the sun puts it: a rock that floats 60 m up throws its own 100 m away and more. By how far off the thing itself was, that shadow would be missing among the sharp ones, and a broad
      // dark patch go out as they reach it)
      const flat = Math.hypot(this.sun.x, this.sun.z) || 1,
        [sx, sz] = [-this.sun.x / flat, this.sun.z / flat],
        t = Math.max(0, Math.min(this.goes(q), (w.x - q.site.x) * sx + (w.z - q.site.z) * sz)),
        casts = Math.hypot(q.site.x + sx * t - w.x, q.site.z + sz * t - w.z) < 190 + q.site.r;
      for (const m of q.turns) (m.visible = d < 1500), (m.castShadow = casts);
      q.near.visible = d < q.fine + 40;
      q.far.visible = d > q.fine - 20;
      q.near.castShadow = q.far.castShadow = casts;
    }
  }
}

/** Smoke from chimneys: soft puffs that rise, drift off with the wind, grow and thin out. */
const PUFFS = 22,
  FIRES = 14;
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
        vertexShader: `attribute vec4 fire; uniform float windT, gust; uniform vec2 blow; varying vec2 q; varying float age, who;
          // (a puff is drawn out along the way it goes, as far as to the next one: blown fast they would be a row of dots)
          void main() { float life = 11.0, i = fire.w; who = fract(i * 0.6180339); age = fract(windT / life + i / ${PUFFS.toFixed(1)}); float t = age * life; q = position.xy;
            vec3 c = fire.xyz + vec3(blow.x, 0.0, blow.y) * (0.5 + 2.4 * gust) * t * (0.35 + 0.65 * smoothstep(0.0, 5.0, t)) + vec3(0.0, 1.15 * t * (1.0 - 0.035 * t), 0.0) + 0.35 * age * vec3(sin(t * 0.9 + who * 20.0), 0.6 * sin(t * 1.3 + who * 9.0), cos(t * 0.8 + who * 14.0));
            float r = 0.22 + 0.24 * t * (0.8 + 0.4 * who); vec3 v = vec3(blow.x, 0.0, blow.y) * (0.5 + 2.4 * gust) * (0.35 + 0.65 * smoothstep(0.0, 5.0, t)) + vec3(0.0, 1.15 * (1.0 - 0.07 * t), 0.0); vec2 way = (viewMatrix * vec4(v, 0.0)).xy; float go = length(way); way = go > 1e-3 ? way / go : vec2(0.0, 1.0);
            vec4 p = viewMatrix * vec4(c, 1.0); p.xy += way * position.y * max(r, 1.15 * go * life / ${PUFFS.toFixed(1)}) + vec2(-way.y, way.x) * position.x * r; gl_Position = projectionMatrix * p; }`,
        fragmentShader: `uniform vec3 low, top, sc; varying vec2 q; varying float age, who; void main() { float d = length(q); float a = smoothstep(1.0, 0.1, d) * 0.6 * smoothstep(0.0, 0.05, age) * pow(1.0 - age, 1.5); if (a < 0.004) discard; gl_FragColor = vec4(mix(low, top, 0.55) * (0.5 + 0.16 * q.y) + sc * 0.012, a); }`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 12;
  }
  from(fires: THREE.Vector3[]) {
    const n = Math.min(FIRES, fires.length);
    for (let i = 0; i < n; i++) for (let k = 0; k < PUFFS; k++) this.at.set([fires[i].x, fires[i].y, fires[i].z, k + i * 0.37], (i * PUFFS + k) * 4);
    this.g.instanceCount = n * PUFFS;
    this.g.getAttribute("fire").needsUpdate = true;
    this.mesh.visible = n > 0;
  }
}
