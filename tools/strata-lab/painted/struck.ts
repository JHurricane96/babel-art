// The dust that a hard landing throws up: some soft dabs low over the ground, out from under the foot, gone within a second. (As for the goats of the canyon, concept/stage/flow.ts, `knocks`: one sees by it that somebody weighs something.)
import * as THREE from "three";
import { SKY } from "./air";
/** Somebody came down: where (metres of the world, x east, z north), when, how hard (0 to 1), and which way they go (a heading). */
export interface Strike { x: number; y: number; z: number; t: number; much: number; yaw: number }
const EACH = 14, MANY = 10;
export class Struck {
  mesh: THREE.Mesh;
  private g = new THREE.InstancedBufferGeometry(); private from = new Float32Array(EACH * MANY * 4).fill(-99); private go = new Float32Array(EACH * MANY * 4); private next = 0; private u = { now: { value: 0 }, low: SKY.low, top: SKY.top, sc: SKY.sc }; private all: (Strike | undefined)[] = Array(MANY).fill(undefined); private base = { x: NaN, z: NaN };
  constructor() {
    this.g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); this.g.setIndex([0, 1, 2, 0, 2, 3]); this.g.setAttribute("from", new THREE.InstancedBufferAttribute(this.from, 4)); this.g.setAttribute("go", new THREE.InstancedBufferAttribute(this.go, 4)); this.g.instanceCount = EACH * MANY;
    this.mesh = new THREE.Mesh(this.g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: `attribute vec4 from, go; uniform float now; varying vec2 q; varying float age, much; void main() { q = position.xy; float t = now - from.w; age = t / (0.55 + 0.45 * abs(go.w)); much = abs(go.w); if (age <= 0.0 || age >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        // (thrown out fast, and held up by the air at once)
        float s = 0.22 * (1.0 - exp(-t / 0.22)); vec4 p = viewMatrix * vec4(from.xyz + go.xyz * s + vec3(0.0, 0.05, 0.0), 1.0); float r = (0.07 + 0.34 * sqrt(age)) * (0.55 + 0.6 * much); p.xy += position.xy * vec2(1.25, 0.8) * r; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `uniform vec3 low, top, sc; varying vec2 q; varying float age, much; void main() { float a = smoothstep(1.0, 0.15, length(q)) * 0.34 * (0.4 + 0.6 * much) * smoothstep(0.0, 0.06, age) * pow(1.0 - age, 1.4); if (a < 0.004) discard; gl_FragColor = vec4((mix(low, top, 0.35) * (0.52 + 0.12 * q.y) + sc * 0.035) * vec3(1.08, 0.93, 0.74), a); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 12; this.mesh.visible = false;
  }
  /** `news`: who came down since last time (emptied). */
  step(now: number, news: Strike[], origin: { x: number; z: number }) {
    let fresh = origin.x !== this.base.x || origin.z !== this.base.z; this.base = { ...origin }; for (const s of news.splice(0)) (this.all[this.next] = s), (this.next = (this.next + 1) % MANY), (fresh = true);
    this.u.now.value = now % 1e4; this.mesh.visible = this.all.some((s) => s && now - s.t < 1.1 && s.t - now < 2); if (!fresh) return;
    this.all.forEach((s, i) => { for (let k = 0; k < EACH; k++) { const j = (i * EACH + k) * 4; if (!s) { this.from[j + 3] = -99; continue; } const h = (n: number) => { const v = Math.sin((s.t * 7.3 + k) * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); }, a = s.yaw + Math.PI + (k / EACH - 0.5) * 5.2 + 0.5 * (h(1) - 0.5), v = (0.8 + 2.6 * h(2)) * (0.6 + 0.9 * s.much); this.from.set([s.x - origin.x + 0.1 * (h(3) - 0.5), s.y, origin.z - s.z + 0.1 * (h(4) - 0.5), s.t % 1e4], j); this.go.set([Math.sin(a) * v, 0.5 + 1.5 * h(5) * s.much, -Math.cos(a) * v, 0.35 + 0.65 * s.much * (0.6 + 0.4 * h(6))], j); } });
    this.g.getAttribute("from").needsUpdate = true; this.g.getAttribute("go").needsUpdate = true;
  }
}
