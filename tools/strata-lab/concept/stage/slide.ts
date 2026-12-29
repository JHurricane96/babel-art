// An avalanche of powder (scenes/pass.ts): a white cloud with a high round head that runs down its own bed, spreads as it comes, and trails off behind into haze. Its heaps go down with it, a little slower than its front, and roll over as they go.
import * as THREE from "three";
import { lerp, norm, type V3 } from "../models/mesh";
import { flowing, moves, type Live } from "./flow";
import { lin } from "./stage";
import { cells } from "./storm";
import { AIR } from "./wind";

export interface Slide {
  /** Its bed: the middle at so many metres down it (x, z), and half how wide it is there. */
  mid: (s: number) => [number, number];
  wide: (s: number) => number;
  long: number;
  ground: (x: number, z: number) => number;
  /** How high its head stands there (m). */
  high: (s: number) => number;
  /** When it lets go, how fast it gathers way (m/s2), and its greatest speed. */
  t: number;
  pull: number;
  most: number;
  /** The biggest heaps on it (m across). */
  size: number;
  sun: { az: number; el: number };
  colours: { light: string; shade: string; deep: string };
}
/** How far down it its front is. */
export const frontOf = (o: Pick<Slide, "t" | "pull" | "most">) => (t: number) => { const a = t - o.t, v = o.most / o.pull; return a <= 0 ? 0 : a < v ? 0.5 * o.pull * a * a : 0.5 * o.pull * v * v + o.most * (a - v); };
export function slide(o: Slide): Live {
  const ROWS = 520, COLS = 170, pos: number[] = [], nor: number[] = [], along: number[] = [], down: number[] = [], idx: number[] = [], at = (s: number, w: number): V3 => { const [x, z] = o.mid(s), [x2, z2] = o.mid(s + 2), d = Math.hypot(x2 - x, z2 - z), r: [number, number] = [(z2 - z) / d, -(x2 - x) / d], q = w * o.wide(s), X = x + r[0] * q, Z = z + r[1] * q; return [X, o.ground(X, Z), Z]; }, rad = Math.PI / 180, num = (v: number) => v.toFixed(5), sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  for (let i = 0; i < ROWS; i++) for (let j = 0; j < COLS; j++) { const s = (i / (ROWS - 1)) * o.long, w = (j / (COLS - 1)) * 2 - 1, p = at(s, w), d = norm(sub(at(s + 6, w), at(s - 6, w))), e = norm(sub(at(s, w + 0.06), at(s, w - 0.06))); let n = norm([d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]]); if (n[1] < 0) n = n.map((v) => -v) as V3; pos.push(...p), nor.push(...n), along.push(s, w, o.wide(s), o.high(s)), down.push(...d); }
  for (let i = 1; i < ROWS; i++) for (let j = 1; j < COLS; j++) { const p = i * COLS + j; idx.push(p - COLS - 1, p - 1, p - COLS, p - COLS, p - 1, p); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)), g.setAttribute("along", new THREE.Float32BufferAttribute(along, 4)), g.setAttribute("down", new THREE.Float32BufferAttribute(down, 3)), g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3)), g.setIndex(idx);
  const sd = [Math.sin(o.sun.az * rad) * Math.cos(o.sun.el * rad), Math.sin(o.sun.el * rad), -Math.cos(o.sun.az * rad) * Math.cos(o.sun.el * rad)], v = o.most / o.pull, uniforms = { heapsT: { value: cells() } }, S = o.size,
    BODY = `uniform highp sampler3D heapsT;
      float frontAt(float T){ float a = T - ${num(o.t)}; return a <= 0.0 ? 0.0 : a < ${num(v)} ? 0.5 * ${num(o.pull)} * a * a : ${num(0.5 * o.pull * v * v)} + ${num(o.most)} * (a - ${num(v)}); }
      // how thick it lies at s metres down and w across (-1 to 1), and its heaps
      float thickAt(vec4 q, float T, float fine){ float F = frontAt(T); if (F <= 0.0) return 0.0; float x = q.y * q.z, lobe = texture(heapsT, vec3(x / ${num(S * 6)}, 0.3, T * 0.02)).r, d = F - q.x - 60.0 * q.y * q.y + ${num(S * 1.1)} * (lobe - 0.6);
        if (d <= 0.0) return 0.0; float body = smoothstep(0.0, ${num(S * 0.5)}, d) * (0.3 + 0.7 * exp(-d / ${num(S * 3.4)})) * exp(-max(0.0, d - ${num(S * 5)}) / ${num(S * 11)}), edge = pow(max(0.0, 1.0 - pow(abs(q.y), 2.6)), 0.7);
        vec3 a = vec3((q.x - 0.74 * F) / ${num(S * 4)}, x / ${num(S * 4)}, T * 0.03 + 0.2 * q.x / ${num(S * 4)}); float m = texture(heapsT, a).g, b = texture(heapsT, a * 0.43 + 0.3).r, h = 0.4 + 0.95 * m * m + 0.6 * (b - 0.4); if (fine > 0.0) h += fine * (0.34 * (texture(heapsT, a * 2.7 + vec3(0.1, 0.4, T * 0.05)).g - 0.5) + 0.15 * (texture(heapsT, a * 6.9 + vec3(0.6, 0.2, T * 0.08)).g - 0.5));
        return q.w * body * edge * max(0.05, h); }`,
    pose = `vec4 q = along; float h = thickAt(q, T, 1.0); vec3 side = normalize(cross(down, normal)); p = position + vec3(0.0, h - (h < 0.6 ? 3.0 * (1.0 - h / 0.6) : 0.0), 0.0) + down * 0.25 * h; float e = ${num(S * 0.09)}; n = normalize(normal + down * (h - thickAt(q + vec4(e, 0.0, 0.0, 0.0), T, 1.0)) / e + side * (h - thickAt(q + vec4(0.0, e / q.z, 0.0, 0.0), T, 1.0)) / e); a = p;`,
    mesh = flowing(g, { decl: `attribute vec4 along; attribute vec3 down; ${BODY}`, pose, shadow: false, uniforms, open: true }), head = (mesh.userData.facing as THREE.ShaderMaterial).vertexShader.split("varying vec3 vn;")[0];
  // (the brushes go down with it)
  mesh.userData.moves = moves(`${head} void at(bool was, out vec3 p, out vec3 a){ vec3 n, b; pose(false, p, n, b); float F = 0.74 * frontAt(windT), F0 = 0.74 * frontAt(wasT); a = p - down * F; if (was) p -= down * (F - F0); }`, { ...AIR, ...uniforms }, 0.2);
  (mesh as unknown as THREE.Mesh<THREE.BufferGeometry, THREE.Material>).material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...AIR, ...uniforms, light: { value: lin(o.colours.light) }, shade: { value: lin(o.colours.shade) }, deep: { value: lin(o.colours.deep) }, sd: { value: new THREE.Vector3(...sd) } },
    vertexShader: `${head} varying vec4 vq; varying vec3 vD, vS, vG, vP; varying float vH; void main(){ vec3 p, n, a; pose(false, p, n, a); vq = along; vD = down; vG = normal; vS = cross(down, normal); vP = p; vH = thickAt(along, windT, 1.0); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec4 vq; varying vec3 vD, vS, vG, vP; varying float vH; uniform vec3 light, shade, deep, sd; uniform float windT; uniform highp sampler3D rough; float vn3(vec3 p){ vec3 i = floor(p), f = p - i; return texture(rough, (i + f*f*(3.0-2.0*f) + 0.5) / 64.0).r; } ${BODY}
      void main(){ float T = windT, h = thickAt(vq, T, 1.0); if (h < 0.35 + 1.4 * vn3(vec3(vq.x * 0.2 - T, vq.y * vq.z * 0.2, T * 0.5))) discard; float e = ${num(S * 0.055)}; vec3 S1 = normalize(vS), n = normalize(vG * 0.8 + vD * (h - thickAt(vq + vec4(e, 0.0, 0.0, 0.0), T, 1.0)) / e + S1 * (h - thickAt(vq + vec4(0.0, e / vq.z, 0.0, 0.0), T, 1.0)) / e), v = normalize(vP - cameraPosition);
        // its heaps stand in one another's light
        float sh = 0.0, s = ${num(S * 0.14)}; vec2 to = vec2(dot(sd, vD), dot(sd, S1)); for (int i = 0; i < 6; i++) { float over = thickAt(vq + vec4(to.x * s, to.y * s / vq.z, 0.0, 0.0), T, 0.0) - h - dot(sd, vG) * s; sh = max(sh, smoothstep(0.0, ${num(S * 0.2)}, over)); s *= 1.6; }
        float w = clamp((dot(n, sd) + 0.4) / 1.4, 0.0, 1.0), up = clamp(h / max(vq.w, 1.0), 0.0, 1.2), lit = w * w * (1.0 - 0.8 * sh), rim = pow(1.0 - max(dot(n, -v), 0.0), 2.0), back = pow(max(dot(v, sd), 0.0), 2.0);
        gl_FragColor = vec4(mix(deep, shade, smoothstep(0.1, 0.8, up) * (0.5 + 0.5 * n.y) + 0.25 * rim) + light * lit * 1.15 + light * back * (0.55 * rim + 0.28 * smoothstep(0.55, 1.1, up)) * (1.0 - 0.6 * sh), 1.0); }`,
  });
  mesh.receiveShadow = false;
  void lerp;
  return { meshes: [mesh] };
}
