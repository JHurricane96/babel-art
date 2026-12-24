// A sea of cloud seen from above (scenes/aloft.ts): heaps upon heaps, that drift and slowly turn over; low sun lights their tops and they throw long shadows on one another. It can lie higher in places and run (a fog that pours over a pass), and it is
// stirred by what goes through it. Drawn as one surface, near fine and far coarse.
import * as THREE from "three";
import type { V3 } from "../models/mesh";
import { flowing, moves, type Live } from "./flow";
import { lin } from "./stage";
import { cells } from "./storm";
import { AIR } from "./wind";

export interface CloudSea {
  level: number;
  /** How high its heaps stand (m), and how large the biggest are across (m). */
  high: number;
  size: number;
  /** Which way it drifts (m/s, x and z). */
  drift: [number, number];
  from: V3; facing: number; half: number; reach: [number, number];
  /** Higher by so much here, and running so fast (m/s, x and z); looked up once over `area`. */
  runs?: (x: number, z: number) => [number, number, number];
  area?: [number, number, number, number];
  /** Its heaps lie low here (0) or stand as high as they may (1): against a mountain they would seem to run into the rock. Looked up over `area` too. */
  calm?: (x: number, z: number) => number;
  sun: { az: number; el: number };
  colours: { light: string; warm: string; shade: string; deep: string };
  /** How bright it is in all. */
  power?: number;
  /** Something came up through it, or went in. */
  stirred?: { at: [number, number]; t: number; wide: number }[];
}
export function cloudSea(o: CloudSea): Live {
  const ROWS = 420, COLS = 400, rad = Math.PI / 180, pos: number[] = [], idx: number[] = [], [r0, r1] = o.reach, st = o.stirred ?? [], NS = Math.max(1, st.length), num = (v: number) => v.toFixed(5);
  for (let i = 0; i < ROWS; i++) { const r = r0 * (r1 / r0) ** (i / (ROWS - 1)); for (let j = 0; j < COLS; j++) { const a = (o.facing + ((j / (COLS - 1)) * 2 - 1) * o.half) * rad; pos.push(o.from[0] + r * Math.sin(a), o.level, o.from[2] - r * Math.cos(a)); } }
  for (let i = 1; i < ROWS; i++) for (let j = 1; j < COLS; j++) { const p = i * COLS + j; idx.push(p - COLS - 1, p - COLS, p - 1, p - COLS, p, p - 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3)), g.setIndex(idx);
  const M = 256, [x0, z0, x1, z1] = o.area ?? [-1, -1, 1, 1], map = new Float32Array(M * M * 4);
  if (o.runs || o.calm) for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const x = x0 + ((i + 0.5) / M) * (x1 - x0), z = z0 + ((j + 0.5) / M) * (z1 - z0), [h, u, v] = o.runs?.(x, z) ?? [0, 0, 0]; map.set([h, u, v, o.calm?.(x, z) ?? 1], (j * M + i) * 4); }
  const tex = new THREE.DataTexture(map, M, M, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter, (tex.needsUpdate = true);
  const sd = [Math.sin(o.sun.az * rad) * Math.cos(o.sun.el * rad), Math.sin(o.sun.el * rad), -Math.cos(o.sun.az * rad) * Math.cos(o.sun.el * rad)], step = Math.log(r1 / r0) / (ROWS - 1),
    uniforms = { heapsT: { value: cells() }, runT: { value: tex }, stir: { value: Array.from({ length: NS }, (_, i) => (st[i] ? new THREE.Vector4(...st[i].at, st[i].t, st[i].wide) : new THREE.Vector4(0, 0, 1e6, 1))) } },
    // how high it is at a place: great swells of it, heaps on those, and small heaps on them (`fine`)
    HIGH = `uniform highp sampler3D heapsT; uniform sampler2D runT; uniform vec4 stir[${NS}];
      ${o.calm ? `float calmAt(vec2 q){ vec2 u = (q - vec2(${num(x0)}, ${num(z0)})) / vec2(${num(x1 - x0)}, ${num(z1 - z0)}); return u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0 ? 1.0 : textureLod(runT, u, 0.0).w; }` : ""}
      vec3 runAt(vec2 q){ ${o.runs ? `vec2 u = (q - vec2(${num(x0)}, ${num(z0)})) / vec2(${num(x1 - x0)}, ${num(z1 - z0)}); return u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0 ? vec3(0.0) : textureLod(runT, u, 0.0).xyz;` : "return vec3(0.0);"} }
      float puffs(vec2 q, float T, float fine){ float S = ${num(o.size)}; vec3 a = vec3(q / (S * 4.0), T * 0.0035), b = vec3(vec2(q.x * 0.8 - q.y * 0.6, q.x * 0.6 + q.y * 0.8) / (S * 10.4), 0.37 + T * 0.0012);
        float big = texture(heapsT, b).r, mid = texture(heapsT, a).g, h = 0.8 * (big - 0.42) + 1.5 * (mid * mid - 0.3) * (0.4 + 1.0 * big); if (fine > 0.0) h += fine * (0.36 * (texture(heapsT, a * 2.9 + 0.2).g - 0.5) + 0.12 * (texture(heapsT, a * 7.3 + 0.5).g - 0.5)); return h; }
      float highAt(vec2 q, float T, float fine){ vec3 r = runAt(q); vec2 d = q - vec2(${num(o.drift[0])}, ${num(o.drift[1])}) * T; float h;
        // (where it runs it is carried along for some seconds, twice over, and one fades into the other: each starts over only while nothing of it shows, or the cloud pops. pops.py looks for that)
        float on = smoothstep(0.05, 4.0, length(r.yz)); h = on < 1.0 ? puffs(d, T, fine) : 0.0;
        if (on > 0.0) { float P = 7.0, u = fract(T / P), v = fract(T / P + 0.5); h = mix(h, mix(puffs((d - r.yz * u * P) * 2.4, T, fine), puffs((d - r.yz * v * P) * 2.4 + 91.0, T, fine), smoothstep(0.0, 1.0, abs(2.0 * u - 1.0))) * 0.62, on); }
        float y = r.x + h * ${num(o.high)}${o.calm ? " * mix(0.22, 1.0, calmAt(q))" : ""};
        for (int i = 0; i < ${NS}; i++) { float age = T - stir[i].z; if (age < -1.2 || age > 16.0) continue; float ends = smoothstep(16.0, 9.0, age), R = stir[i].w * (1.0 + 0.09 * max(age, 0.0)), k = length(q - stir[i].xy) / R; y += ends * ${num(o.high)} * 0.55 * (smoothstep(-1.2, 0.0, age) * exp(-0.35 * max(age, 0.0)) * exp(-(k - 1.1) * (k - 1.1) * 3.0) - smoothstep(-0.2, 0.8, age) * exp(-0.12 * max(age, 0.0)) * exp(-k * k * 1.4)); }
        return y; }`,
    pose = `float far = length(position.xz - vec2(${num(o.from[0])}, ${num(o.from[2])})), cell = far * ${num(step)}, f = smoothstep(${num(o.size * 0.16)}, ${num(o.size * 0.05)}, cell); vec2 q = position.xz; p = vec3(q.x, position.y + highAt(q, T, f), q.y); float e = max(cell, 1.5); n = normalize(vec3(p.y - position.y - highAt(q + vec2(e, 0.0), T, f), e, p.y - position.y - highAt(q + vec2(0.0, e), T, f))); a = p;`,
    mesh = flowing(g, { decl: HIGH, pose, shadow: false, uniforms, open: true }), head = (mesh.userData.facing as THREE.ShaderMaterial).vertexShader.split("varying vec3 vn;")[0], c = o.colours;
  // (the brushes go along with the cloud, not with the net it is drawn on)
  mesh.userData.moves = moves(`${head} void at(bool was, out vec3 p, out vec3 a){ vec3 r = runAt(position.xz); vec2 v = vec2(${num(o.drift[0])}, ${num(o.drift[1])}) + r.yz; vec3 n, b; pose(false, p, n, b); a = p - vec3(v.x, 0.0, v.y) * windT; if (was) p -= vec3(v.x, 0.0, v.y) * (windT - wasT); }`, { ...AIR, ...uniforms }, 0.15);
  (mesh as unknown as THREE.Mesh<THREE.BufferGeometry, THREE.Material>).material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...AIR, ...uniforms, light: { value: lin(c.light) }, warm: { value: lin(c.warm) }, shade: { value: lin(c.shade) }, deep: { value: lin(c.deep) }, sd: { value: new THREE.Vector3(...sd) }, power: { value: o.power ?? 1 } },
    vertexShader: `${head} varying vec3 vP; varying vec2 vQ; varying float vF, vRun; void main(){ vec3 p, n, a; pose(false, p, n, a); vP = p; vQ = position.xz; float far = length(vQ - vec2(${num(o.from[0])}, ${num(o.from[2])})); vF = far; vRun = runAt(vQ).x; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec3 vP; varying vec2 vQ; varying float vF, vRun; uniform vec3 light, warm, shade, deep, sd; uniform float windT, power; ${HIGH}
      void main(){ vec3 v = normalize(vP - cameraPosition); float T = windT, fine = smoothstep(2200.0, 200.0, vF), e = max(1.2, vF * 0.004), h = highAt(vQ, T, fine), L = ${num(o.level)};
        vec3 n = normalize(vec3(h - highAt(vQ + vec2(e, 0.0), T, fine), e * 0.9, h - highAt(vQ + vec2(0.0, e), T, fine)));
        // what stands between it and the sun: its own heaps
        float sh = 0.0, s = ${num(o.size * 0.09)}; vec3 at = vec3(vQ.x, h, vQ.y); for (int i = 0; i < 9; i++) { vec3 q = at + sd * s; float over = highAt(q.xz, T, 0.0) - q.y; sh = max(sh, smoothstep(-0.05, 0.22, over / (${num(o.high)} * 0.25 + s * 0.12))); s *= 1.52; }
        float nl = dot(n, sd), wrap = clamp((nl + 0.45) / 1.45, 0.0, 1.0), up = clamp((h - vRun) / ${num(o.high)} * 0.75 + 0.5, 0.0, 1.0), lit = wrap * wrap * (1.0 - 0.86 * sh);
        // thin at its tops and edges, it lets the light behind it through
        float back = pow(max(dot(v, sd), 0.0), 4.0), rim = pow(1.0 - max(dot(n, -v), 0.0), 2.5) * (1.0 - 0.7 * sh);
        vec3 body = mix(deep, shade, smoothstep(0.05, 0.75, up) * (0.55 + 0.45 * n.y)), col = body * 0.92 + mix(warm, light, smoothstep(0.1, 0.8, lit)) * lit * 1.15 + mix(warm, light, back) * rim * (0.03 + 0.6 * back) + warm * 0.08 * (1.0 - sh) * up;
        gl_FragColor = vec4(col * power, 1.0); }`,
  });
  mesh.receiveShadow = false;
  return { meshes: [mesh] };
}
