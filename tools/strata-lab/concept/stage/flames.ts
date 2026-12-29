// A line of fire that goes over dry grass (scenes/plains.ts): sheets of flame along it, and what they light.
import * as THREE from "three";
import type { V3 } from "../models/mesh";
import type { Live } from "./flow";
import { AIR, VN3 } from "./wind";

/** Flames along `line` (points on the ground, closely), `high` metres at most; `power` by the point (0: out). Three sheets, one behind the other, lean with the wind. */
export function fireline(o: { line: V3[]; high: number; power: (i: number) => number; lean?: V3 }): Live {
  const V = 12, K = 3, n = o.line.length, pos: number[] = [], root: number[] = [], pw: number[] = [], idx: number[] = [], L = o.lean ?? [0.4, 0, 0];
  for (let k = 0; k < K; k++) { let s = 0; const b = pos.length / 3; for (let i = 0; i < n; i++) { if (i) s += Math.hypot(o.line[i][0] - o.line[i - 1][0], o.line[i][2] - o.line[i - 1][2]); for (let j = 0; j <= V; j++) pos.push(s, j / V, k), root.push(...o.line[i]), pw.push(o.power(i)); } for (let i = 0; i < n - 1; i++) for (let j = 0; j < V; j++) { const a = b + i * (V + 1) + j; idx.push(a, a + V + 1, a + V + 2, a, a + V + 2, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), g.setAttribute("root", new THREE.Float32BufferAttribute(root, 3)), g.setAttribute("pw", new THREE.Float32BufferAttribute(pw, 1)), g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { ...AIR, lean: { value: new THREE.Vector3(...L) } },
    vertexShader: `attribute vec3 root; attribute float pw; uniform float windT; uniform vec3 lean; varying vec3 q; varying float p1; ${VN3} void main(){ q = position; float s = q.x, v = q.y, k = q.z, H = ${o.high.toFixed(2)} * (0.25 + 1.25 * vn3(vec3(s * 0.21, k * 5.0, windT * 0.55))) * (0.45 + 0.55 * pw); p1 = pw;
      vec3 w = root + vec3(0.0, v * H, 0.0) + lean * H * v * v + vec3(0.7 * (k - 1.0), 0.0, 0.7 * (k - 1.0)) + vec3(1.0, 0.0, 0.6) * (vn3(vec3(s * 0.5, v * 1.6 - windT * 1.7, k * 3.0)) - 0.5) * v * H * 0.5; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: `uniform float windT; varying vec3 q; varying float p1; ${VN3} void main(){ float s = q.x, v = clamp(q.y, 0.0, 1.0), k = q.z, a = vn3(vec3(s * 0.75, v * 1.5 - windT * 2.4, k * 4.0)), b = vn3(vec3(s * 1.9, v * 3.2 - windT * 4.0, k * 4.0 + 9.0)), n = 0.62 * a + 0.38 * b, f = smoothstep(v * 0.95 - 0.12, v * 0.95 + 0.2, n) * smoothstep(1.0, 0.7, v) * p1; if (f < 0.01) discard;
      vec3 c = mix(vec3(1.0, 0.13, 0.015), vec3(1.0, 0.62, 0.16), smoothstep(0.15, 0.75, f * (1.15 - v))); c = mix(c, vec3(1.0, 0.9, 0.55), smoothstep(0.75, 1.0, f * (1.2 - 1.3 * v))); gl_FragColor = vec4(c * f * 0.8, 1.0); }` }), mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false, (mesh.renderOrder = 5);
  return { meshes: [mesh] };
}
