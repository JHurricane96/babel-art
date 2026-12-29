// What the animals of a scene throw up (kinds.ts, `Played.marks`): snow, dust, water. Soft dabs low over the ground, each where and as large as the scene says; a dab is made of three, so that it is no ball.
// (What lies there afterwards, a beast that fell, is one of the scene's animals; trodden snow is not drawn yet.)
import * as THREE from "three";
import { SKY } from "../air";
import type { Played } from "./kinds";
type Mark = ReturnType<NonNullable<Played["marks"]>>[number];
const MOST = 360, EACH = 3, IS: Partial<Record<Mark["is"], number>> = { snow: 0, dust: 1, splash: 2 };
/** The colour of dust that comes from such earth, in one number: the brightest of its three 255. */
const EARTHY = new Map<string, number>();
export const earthy = (earth: string) => { let v = EARTHY.get(earth); if (v === undefined) { const c = new THREE.Color(earth), m = 255 / Math.max(c.r, c.g, c.b, 1e-3); EARTHY.set(earth, (v = Math.round(c.r * m) * 65536 + Math.round(c.g * m) * 256 + Math.round(c.b * m))); } return v; };
export class Thrown {
  mesh: THREE.Mesh;
  private g = new THREE.InstancedBufferGeometry(); private at = new Float32Array(MOST * 4); private how = new Float32Array(MOST * 4);
  constructor() {
    this.g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); this.g.setIndex([0, 1, 2, 0, 2, 3]);
    for (const [k, a] of [["at", this.at], ["how", this.how]] as const) this.g.setAttribute(k, new THREE.InstancedBufferAttribute(a, 4).setUsage(THREE.DynamicDrawUsage)); this.g.instanceCount = 0;
    this.mesh = new THREE.Mesh(this.g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { low: SKY.low, top: SKY.top, sc: SKY.sc },
      vertexShader: `attribute vec4 at, how; varying vec2 q; varying vec3 hw, earth; void main() { q = position.xy; hw = how.xyz; earth = mod(floor(vec3(how.z / 65536.0, how.z / 256.0, how.z) + 0.01), 256.0) / 255.0; vec4 p = viewMatrix * vec4(at.xyz, 1.0); float c = cos(how.w), s = sin(how.w); p.xy += mat2(c, s, -s, c) * (position.xy * vec2(1.3, 0.75)) * at.w; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `uniform vec3 low, top, sc; varying vec2 q; varying vec3 hw, earth; void main() { float a = smoothstep(1.0, 0.1, length(q)) * hw.y; if (a < 0.004) discard; vec3 snow = low * 0.55 + top * 0.25 + sc * 0.5, dust = (low * 0.5 + sc * 0.4) * mix(vec3(0.9, 0.81, 0.68), earth, 0.75); gl_FragColor = vec4((hw.x < 0.5 ? snow : hw.x < 1.5 ? dust : snow * 0.92) * (0.96 + 0.08 * q.y), a); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 12; this.mesh.visible = false;
  }
  tell(all: Mark[], origin: { x: number; z: number }, height: (x: number, z: number) => number, /** Whether snow lies there (else what is thrown up is dust, and less of it). */ white: (x: number, z: number) => boolean, /** What dust is there: its colour, the brightest of it 255, in one number. */ earth: (x: number, z: number) => number) {
    let n = 0;
    for (const m of all) {
      const is = m.is === "snow" && !white(m.x, m.z) ? 1 : IS[m.is]; if (is === undefined || m.much < 0.01) continue; const y = height(m.x, m.z) + (m.up ?? 0), tint = is === 1 ? earth(m.x, m.z) : 0;
      // (by where it is, not by which of them it is: they come and go, and one that stays must keep its shape)
      const h = (k: number) => { const v = Math.sin(m.x * 12.9898 + m.z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
      for (let i = 0; i < EACH && n < MOST; i++, n++) { const a = 6.283 * h(i), low = is === 1, r = m.r * (low ? 0.4 + 0.5 * h(i + 7) : 0.6 + 0.5 * h(i + 7)), d = (low ? 0.95 : 0.55) * m.r * h(i + 3); /* (dust lies wider and lower, or many of them are an egg) */ this.at.set([m.x + d * Math.cos(a) - origin.x, y + r * ((low ? 0.2 : 0.45) + 0.5 * h(i + 5)), origin.z - m.z - d * Math.sin(a), r], n * 4); this.how.set([is, (is === 1 ? 0.24 : 0.5) * Math.min(1, m.much), tint, 0.7 * (h(i + 9) - 0.5)], n * 4); }
    }
    this.mesh.visible = n > 0; if (!n && !this.g.instanceCount) return; this.g.instanceCount = n;
    for (const k of ["at", "how"]) { const a = this.g.getAttribute(k) as THREE.InstancedBufferAttribute; a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
}
