// Water that is seen to run (scenes/aloft.ts): from where it springs, by its pools, to the edge it goes over. One strip along a way, as wide as is said at each point; a pool is a wide place in it.
import * as THREE from "three";
import type { V3 } from "../models/mesh";
import { lin } from "./stage";
import type { Live } from "./flow";
import { AIR, VN3 } from "./wind";

export interface Rill { /** x, y, z, half its width (m), how white it is there (0 to 1). */ path: [number, number, number, number, number][]; /** Metres a second. */ speed: number; clear: string; deep: string; foam: string; sky: string; sun: V3 }
/** The way made fine: through its points in one smooth line. */
export const fine = (path: Rill["path"], step = 0.6) => { const out: Rill["path"] = [], g = (k: number) => path[Math.max(0, Math.min(path.length - 1, k))]; for (let i = 0; i < path.length - 1; i++) { const n = Math.max(2, Math.ceil(Math.hypot(g(i + 1)[0] - g(i)[0], g(i + 1)[2] - g(i)[2]) / step)); for (let k = 0; k < n; k++) { const f = k / n; out.push([0, 1, 2, 3, 4].map((j) => { const [a, b, d, e] = [g(i - 1)[j], g(i)[j], g(i + 1)[j], g(i + 2)[j]]; return j === 1 || j > 2 ? b + (d - b) * f * f * (3 - 2 * f) : 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f ** 3); }) as Rill["path"][number]); } } out.push(path[path.length - 1]); return out; };
export function rill(o: Rill): Live {
  const P = fine(o.path), W = 8, pos: number[] = [], at: number[] = [], wh: number[] = [], idx: number[] = []; let s = 0;
  P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, r = [-(b[2] - a[2]) / l, (b[0] - a[0]) / l]; if (i) s += Math.hypot(p[0] - P[i - 1][0], p[2] - P[i - 1][2]); for (let j = 0; j <= W; j++) { const v = (j / W) * 2 - 1; pos.push(p[0] + r[0] * v * p[3], p[1], p[2] + r[1] * v * p[3]), at.push(s, v, p[3]), wh.push(p[4]); } });
  for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < W; j++) { const a = i * (W + 1) + j; idx.push(a, a + 1, a + W + 2, a, a + W + 2, a + W + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), g.setAttribute("at", new THREE.Float32BufferAttribute(at, 3)), g.setAttribute("wh", new THREE.Float32BufferAttribute(wh, 1)), g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { ...AIR, clear: { value: lin(o.clear) }, deep: { value: lin(o.deep) }, foam: { value: lin(o.foam) }, sky: { value: lin(o.sky) }, sd: { value: new THREE.Vector3(...o.sun).normalize() } },
    vertexShader: "attribute vec3 at; attribute float wh; varying vec3 q, w; varying float k; void main(){ q = at; k = wh; w = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float windT; uniform vec3 clear, deep, foam, sky, sd; varying vec3 q, w; varying float k; ${VN3}
      void main(){ float s = q.x, v = clamp(q.y, -1.0, 1.0), wide = q.z, x = v * wide, T = windT * ${o.speed.toFixed(2)} / max(0.45, wide * 0.4);
        float a = vn3(vec3((s - T) * 0.55, x * 1.7, 1.0)), b = vn3(vec3((s - T * 1.25) * 1.5, x * 4.2, 5.0)), n = 0.6 * a + 0.4 * b, e = 1.0 - abs(v) + 0.22 * (vn3(vec3(s * 0.9, v * 2.0, 9.0)) - 0.5); if (e < 0.03) discard;
        vec3 view = normalize(w - cameraPosition), up = normalize(vec3(0.35 * (a - 0.5), 1.0, 0.35 * (b - 0.5))), r = reflect(view, up); float F = 0.06 + 0.94 * pow(1.0 - clamp(dot(-view, up), 0.0, 1.0), 4.0);
        vec3 c = mix(clear, deep, smoothstep(0.0, 0.7, e)); c = mix(c, sky, clamp(F, 0.0, 1.0)); c += sky * 1.6 * pow(max(dot(r, sd), 0.0), 60.0);
        float white = max(smoothstep(0.75 - 0.62 * k, 0.95 - 0.5 * k, n), 0.8 * k * smoothstep(0.2, 0.02, e)); gl_FragColor = vec4(mix(c, foam, white), 1.0); }` }), mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  return { meshes: [mesh] };
}

/** A waterfall that reads as one from far off: it bends over the lip as clear water, breaks into strands that part as they fall, spreads, and is torn to mist before it is down. Two sheets, one a little before the other. `a`: the way it goes over (radians, in x and z). */
export function plunge(o: { top: V3; foot: V3; wide: number; a: number; out: number; clear: string; shade: string; white: string; warm: string; sun: V3; seed?: number; /** How much is left of it at its foot (0.25). */ left?: number; /** How closed it stays as it falls (0; 0.3 for a small one that one would lose from sight). */ thick?: number }): Live {
  const U = 16, V = 72, H = o.top[1] - o.foot[1], pos: number[] = [], idx: number[] = [], F = [Math.cos(o.a), Math.sin(o.a)], n = (v: number) => v.toFixed(4), flight = Math.sqrt((2 * H) / 9.8);
  for (let k = 0; k < 2; k++) { const b = pos.length / 3; for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) pos.push((i / U) * 2 - 1, (j / V) ** 1.5, k); for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = b + j * (U + 1) + i; idx.push(a, a + 1, a + U + 2, a, a + U + 2, a + U + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...AIR, clear: { value: lin(o.clear) }, shade: { value: lin(o.shade) }, white: { value: lin(o.white) }, warm: { value: lin(o.warm) }, sd: { value: new THREE.Vector3(...o.sun).normalize() }, top: { value: new THREE.Vector3(...o.top) }, foot: { value: new THREE.Vector3(...o.foot) } },
    vertexShader: `uniform float windT; uniform vec3 top, foot; varying vec3 q, w; ${VN3} void main(){ q = position; float u = q.x, s = q.y, k = q.z, r = sqrt(s); vec3 f = vec3(${n(F[0])}, 0.0, ${n(F[1])}), al = vec3(-f.z, 0.0, f.x);
      w = vec3(mix(top.x, foot.x, s), mix(top.y, foot.y, s), mix(top.z, foot.z, s)) + f * (${n(o.out)} * r * (0.85 + 0.35 * k)) + al * u * ${n(o.wide / 2)} * (1.0 - 0.12 * smoothstep(0.0, 0.12, s) + 0.55 * s + 0.1 * k); float tau = r * ${n(flight)} - windT; w += (al * (vn3(vec3(u * 1.5 + 9.0, tau * 0.8, k * 5.0)) - 0.5) + f * (vn3(vec3(u * 1.5, tau * 0.8, k * 5.0 + 2.0)) - 0.5)) * ${n(o.wide)} * 0.5 * s; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: `uniform float windT; uniform vec3 clear, shade, white, warm, sd; varying vec3 q, w; ${VN3}
      void main(){ float u = clamp(q.x, -1.0, 1.0), s = clamp(q.y, 0.0, 1.0), k = q.z, tau = sqrt(s) * ${n(flight)} - windT, x = u * ${n(o.wide / 2)}, I = ${n(o.seed ?? 1)} * 7.0 + k * 3.0;
        float a = vn3(vec3(x * 1.5, tau * 1.5, I)), b = vn3(vec3(x * 4.2, tau * 2.6, I + 9.0)), c = vn3(vec3(x * 0.55, tau * 0.55, I + 17.0)), n = 0.42 * a + 0.3 * b + 0.28 * c, e = 1.0 - abs(u) + (0.25 + 0.9 * s) * (vn3(vec3(u * 3.0, tau * 1.1, I + 4.0)) - 0.5);
        float body = smoothstep(0.3 + 0.24 * s, 0.52 + 0.2 * s, n + 0.42 * smoothstep(0.35, 0.0, s) - 0.05 * k + ${n(o.thick ?? 0)}), al = body * smoothstep(0.0, 0.16 + 0.3 * s, e) * mix(1.0, ${n(o.left ?? 0.25)}, smoothstep(0.35, 1.0, s)); if (al < 0.01) discard;
        float lit = smoothstep(0.38, 0.68, n + 0.12 * s), thru = pow(max(dot(normalize(w - cameraPosition), sd), 0.0), 4.0);
        vec3 col = mix(shade, white, lit); col = mix(col, clear, smoothstep(0.07, 0.0, s) * 0.75); col += warm * thru * (0.12 + 0.3 * (1.0 - body)); gl_FragColor = vec4(col, al * (k > 0.5 ? 0.75 : 0.96)); }` }), mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false, (mesh.renderOrder = 3);
  return { meshes: [mesh] };
}
