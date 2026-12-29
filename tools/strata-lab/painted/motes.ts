// What is in the air near us: snow, dust that the wind drives over a desert, seeds and down over steppe and meadows, fireflies on a hot evening, rain under a storm. One cloud of
// dabs in a box that goes with the camera; each keeps to its place in the world and comes in again on the other side. What there is goes by country, hour and weather.
import * as THREE from "three";
import { AIR } from "../concept/stage/wind";
import { BIOMES, ZONE } from "../../../engine/strata/biomes";
import { SKY } from "./air";

interface Mote {
  /** How many of all there are (0 to 1); how large (m); how much longer than wide along its way. */
  many: number;
  size: number;
  long: number;
  /** How it falls (m/s, down), how much of the wind it takes, how much it wanders (m). */
  fall: number;
  blown: number;
  wander: number;
  /** Its colour (linear), how much of it is light of its own, and how solid it is. */
  c: [number, number, number];
  glow: number;
  solid: number;
  /** How high over the ground by us it reaches (m; the box is 22). */
  high: number;
}
const m = (o: Partial<Mote>): Mote => ({ many: 1, size: 0.03, long: 1, fall: 0, blown: 1, wander: 0.3, c: [0.9, 0.9, 0.9], glow: 0, solid: 0.9, high: 22, ...o }),
  NONE = m({ many: 0 }),
  SNOW = m({ many: 0.8, size: 0.038, fall: 1.1, blown: 0.9, wander: 0.6, c: [0.95, 0.97, 1], solid: 0.95 }),
  FLURRY = { ...SNOW, many: 0.28 },
  // (in a storm only, and fine as threads. On a clear day dabs of half a metre crossed the sand by us, and were "weird spots flying across the sand" (the owner, 2026-12-24): there the sand streams over
  // the ground itself, in ground.ts)
  DUST = m({ many: 1, size: 0.016, long: 30, fall: 0.05, blown: 2.6, wander: 0.4, c: [0.85, 0.55, 0.3], solid: 0.22, high: 3.4 }),
  DOWN = m({ many: 0.16, size: 0.034, fall: 0.05, blown: 0.55, wander: 1.1, c: [1, 0.97, 0.86], solid: 0.85, high: 7 }),
  POLLEN = m({ many: 0.3, size: 0.018, fall: 0, blown: 0.25, wander: 0.9, c: [1, 0.86, 0.45], glow: 0.35, solid: 0.7, high: 9 }),
  FLIES = m({ many: 0.22, size: 0.034, fall: 0, blown: 0.05, wander: 1.7, c: [0.95, 1, 0.35], glow: 5, solid: 1, high: 3.6 });
/** Whether a storm brings snow there: where it is cold, but for the high countries that are green (over the floating islands it snowed, and the white veil hid the storm's dark clouds, 2026-12-25). */
export const snowy = (b: { name: string; zone: number } | undefined) => !!b && (b.zone === ZONE.ICE || b.zone === ZONE.TUNDRA || b.zone === ZONE.ALPINE) && b.name !== "Floating islands" && b.name !== "Cloud valley";
/** What there is in a country at an hour. `storm`: 0 to 1. */
function airOf(biome: number, hour: number, storm: number): Mote {
  const b = BIOMES[biome];
  if (!b) return NONE;
  const z = b.zone,
    evening = hour > 17.6 || hour < 6.6;
  // (rain is the storm's own: squall.ts)
  if (storm > 0.55) return snowy(b) ? SNOW : z === ZONE.DESERT ? DUST : NONE;
  if (z === ZONE.ICE) return b.name === "Bare peaks through the ice" ? FLURRY : SNOW;
  if (b.name === "Snowfield" || b.name === "Frozen shore") return FLURRY;
  if (z === ZONE.TUNDRA) return { ...FLURRY, many: 0.14 };
  if (z === ZONE.DESERT) return b.name === "Oasis" ? POLLEN : NONE;
  if (evening && (z === ZONE.RAINFOREST || z === ZONE.MONSOON || z === ZONE.OCEANIC || z === ZONE.CONTINENTAL || z === ZONE.SAVANNA)) return FLIES;
  if (z === ZONE.STEPPE || ["Prairie", "River meadow", "Alpine meadow", "Riverside poplars", "River bottomland", "Fen and reedbed", "Limestone grassland"].includes(b.name)) return DOWN;
  if (z === ZONE.RAINFOREST || z === ZONE.MONSOON || z === ZONE.OCEANIC || z === ZONE.CONTINENTAL || z === ZONE.MEDITERRANEAN) return POLLEN;
  return NONE;
}
const MOST = 900;
export class Motes {
  mesh: THREE.Mesh;
  on = true;
  /** What a storm brings here. */
  falls: "rain" | "snow" | "sand" = "rain";
  private now = { ...NONE, c: [...NONE.c] as [number, number, number] };
  private to = NONE;
  private g = new THREE.InstancedBufferGeometry();
  private u = { form: { value: new THREE.Vector4() }, goes: { value: new THREE.Vector4() }, c: { value: new THREE.Color() }, lights: { value: new THREE.Vector3() }, floor0: { value: 0 }, went: { value: new THREE.Vector3() }, near1: { value: new THREE.Vector2(2.4, 5) } };
  constructor() {
    this.g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    this.g.setIndex([0, 1, 2, 0, 2, 3]);
    let a = 7;
    const R = () => ((a = (a * 16807) % 2147483647), a / 2147483647);
    this.g.setAttribute("who", new THREE.InstancedBufferAttribute(Float32Array.from({ length: MOST * 4 }, R), 4));
    this.g.instanceCount = 0;
    this.mesh = new THREE.Mesh(
      this.g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { ...this.u, windT: AIR.windT, here: AIR.here, low: SKY.low, top: SKY.top, sc: SKY.sc },
        // form: size, length, wander, how solid; goes: how far it has gone (m, wrapped), height of the box it fills; lights: glow
        vertexShader: `attribute vec4 who; uniform vec4 form, goes; uniform vec3 went, lights; uniform vec2 here, near1; uniform float windT, floor0; varying vec2 q; varying float a, spark;
          void main() { const float B = 26.0; vec3 box = vec3(B, goes.w, B), cam = vec3(cameraPosition.x + mod(here.x, B), 0.0, cameraPosition.z + mod(here.y, B)); float t = windT, k = who.w * 6.2832;
            vec3 h = who.xyz * box + goes.xyz + form.z * vec3(sin(t * (0.5 + 0.5 * who.x) + k), 0.7 * sin(t * (0.4 + 0.5 * who.y) + k * 3.0), cos(t * (0.45 + 0.5 * who.z) + k * 2.0));
            vec3 r = vec3(mod(h.x - cam.x, B) - 0.5 * B, 0.0, mod(h.z - cam.z, B) - 0.5 * B), p = vec3(cameraPosition.x + r.x, floor0 + mod(h.y, box.y), cameraPosition.z + r.z);
            float d = length(r.xz); a = smoothstep(0.5 * B, 0.36 * B, d) * smoothstep(near1.x, near1.y, distance(p, cameraPosition)) * smoothstep(0.0, 0.6, mod(h.y, box.y) + (form.y > 20.0 ? 1.0 : 0.0)) * smoothstep(0.0, 0.1 * box.y, box.y - mod(h.y, box.y));
            spark = lights.x > 1.0 ? pow(max(0.0, sin(t * (1.1 + who.y) + k * 5.0)), 3.0) : 1.0;
            vec4 c = viewMatrix * vec4(p, 1.0); vec3 w = (viewMatrix * vec4(went, 0.0)).xyz; vec2 dir = length(w.xy) > 1e-4 ? normalize(w.xy) : vec2(0.0, 1.0); float s = form.x * (0.6 + 0.8 * who.y);
            c.xy += form.y > 1.5 ? dir * position.y * s * form.y + vec2(-dir.y, dir.x) * position.x * s : position.xy * s; q = position.xy; gl_Position = projectionMatrix * c; }`,
        fragmentShader: `uniform vec4 form; uniform vec3 c, low, top, sc, lights; varying vec2 q; varying float a, spark;
          void main() { float d = length(q); float k = a * form.w * smoothstep(1.0, 0.45, d) * spark; if (k < 0.01) discard; vec3 lit = mix(low, top, 0.3) * 0.9 + sc * 0.045; gl_FragColor = vec4(c * (lit * (1.0 - min(1.0, lights.x)) + lights.x), k); }`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 14;
    this.mesh.visible = false;
  }
  private warming = false;
  /** Drawn while the page loads, so that its shader is made. */
  warm(on: boolean) {
    this.warming = on;
  }
  /** A frame. `ground`: how high the land is where we stand; `at once`: we have been put somewhere else. */
  step(dt: number, biome: number, hour: number, storm: number, ground: number, eye: number, atOnce = false) {
    if (biome !== 255) (this.to = this.on ? airOf(biome, hour, storm) : NONE), (this.falls = snowy(BIOMES[biome]) ? "snow" : BIOMES[biome]?.zone === ZONE.DESERT ? "sand" : "rain");
    const n = this.now,
      b = this.to,
      // (one thing goes before the next comes)
      same = n.many < 0.004 || (Math.abs(n.fall - b.fall) < 0.01 && n.glow === b.glow && Math.abs(n.high - b.high) < 0.1),
      k = atOnce ? 1 : 1 - Math.exp(-dt / 2.5);
    if (same || atOnce) Object.assign(n, { ...b, many: n.many + (b.many - n.many) * k });
    else n.many -= n.many * k + 0.0005;
    const count = this.warming ? 1 : Math.max(0, Math.floor(MOST * n.many));
    this.g.instanceCount = count;
    this.mesh.visible = count > 0;
    if (!count) return;
    const w = AIR.blow.value,
      g = 0.6 + 2.6 * AIR.gust.value,
      went = this.u.went.value.set(w.x * g * n.blown, -n.fall, w.y * g * n.blown),
      o = this.u.goes.value,
      wrap = (v: number, by: number) => ((v % by) + by) % by;
    o.set(wrap(o.x + went.x * dt, 26), wrap(o.y + went.y * dt, n.high), wrap(o.z + went.z * dt, 26), n.high);
    this.u.form.value.set(n.size, n.long, n.wander, n.solid);
    this.u.c.value.setRGB(...n.c);
    this.u.lights.value.set(n.glow, 0, 0);
    // (seeds and pollen only from some way off on: a few centimetres at arm's length were pale balls a dozen points wide, that crossed the sky)
    if (n.fall < 0.5 && n.glow < 1 && n.long < 2) this.u.near1.value.set(7, 10.5);
    else this.u.near1.value.set(2.4, 5);
    this.u.floor0.value = n.high > 12 ? Math.min(ground, eye - 8) - 1 : ground;
  }
}
