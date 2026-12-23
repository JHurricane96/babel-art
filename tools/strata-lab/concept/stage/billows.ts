// Cloud that boils (an avalanche's powder, the smoke of a mountain): hundreds of round heaps, each born somewhere at some moment, thrown some way, that swell as they slow down, roll over, and in the end fall to pieces. They stand close
// enough to be one cloud. Each is a ball with smaller balls on it, lit by the sun and by the sky, and lets some of the light behind it through.
import * as THREE from "three";
import type { V3 } from "../models/mesh";
import { flowing, type Live } from "./flow";
import { lin } from "./stage";
import { cells } from "./storm";
import { AIR } from "./wind";

export interface Billow { p: V3; t: number; /** Which way it is thrown (m/s), and how large it gets (m, half across). */ v: V3; r: number; /** How long it lasts (s). */ life: number; /** How fast it is slowed (a second). */ drag?: number; /** It rises of itself (m/s). */ rise?: number }
/** Where a heap is at a moment, and how large (0: not there). */
const heapAt = (b: Billow, t: number, pull: number): [V3, number] => { const a = t - b.t, u = a / b.life, k = b.drag ?? 0.4, e = (1 - Math.exp(-k * a)) / k; if (u <= 0.04 || u >= 0.96) return [b.p, 0]; return [[b.p[0] + b.v[0] * e, b.p[1] + b.v[1] * e + (b.rise ?? 0) * a - (pull / 2) * a * a, b.p[2] + b.v[2] * e], b.r * (0.3 + 0.7 * Math.min(1, u / 0.18)) * (1 + 0.45 * u) * Math.min(1, Math.max(0, (1.02 - u) / 0.32))]; };
/** Without those that are ever seen alone, apart from the others: a cloud is one thing. `near` others have to touch it at every moment. */
export function gathered(list: Billow[], near = 3, step = 0.5, pull = 0, /** Looked at only from this share of its life on, and until that one: at the very end all grow small, and would all seem alone. */ from = 0, till = 0.78): Billow[] {
  let l = list;
  for (let turn = 0; turn < 3; turn++) {
    const t0 = Math.min(...l.map((b) => b.t)), t1 = Math.max(...l.map((b) => b.t)) + 1, lone = new Set<Billow>();
    for (let t = t0 + step; t <= t1; t += step) {
      const on = l.map((b) => [b, ...heapAt(b, t, pull)] as const).filter((h) => h[2] > 0).sort((a, b) => a[1][0] - b[1][0]);
      for (let i = 0; i < on.length; i++) { const [b, p, r] = on[i]; if (lone.has(b) || (t - b.t) / b.life < from || (t - b.t) / b.life > till) continue; let n = 0; for (const way of [-1, 1]) for (let j = i + way; j >= 0 && j < on.length && n < near; j += way) { const [, q, s] = on[j]; if (Math.abs(q[0] - p[0]) > 2.2 * r + 40) break; if (Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 0.8 * (r + s)) n++; } if (n < near) lone.add(b); }
    }
    if (!lone.size) break;
    l = l.filter((b) => !lone.has(b));
  }
  return l;
}
export function billows(o: { list: Billow[]; sun: { az: number; el: number }; colours: { light: string; shade: string; deep: string }; /** 3: coarse, 5: fine. */ fine?: number; /** They fall (m/s2): thrown water. */ pull?: number; /** Below this it is darker (m), and how far up that reaches. */ foot?: [number, number] }): Live {
  const ico = new THREE.IcosahedronGeometry(1, o.fine ?? 12), g = new THREE.InstancedBufferGeometry(), n = o.list.length, rad = Math.PI / 180;
  g.setAttribute("position", ico.getAttribute("position")), g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(ico.getAttribute("position").count * 3).fill(1), 3));
  g.setAttribute("born", new THREE.InstancedBufferAttribute(Float32Array.from(o.list.flatMap((b) => [...b.p, b.t])), 4)), g.setAttribute("thrown", new THREE.InstancedBufferAttribute(Float32Array.from(o.list.flatMap((b) => [...b.v, b.r])), 4)), g.setAttribute("lives", new THREE.InstancedBufferAttribute(Float32Array.from(o.list.flatMap((b, i) => [b.life, b.drag ?? 0.4, b.rise ?? 0, (i * 0.618) % 1])), 4)), (g.instanceCount = n);
  const sd = [Math.sin(o.sun.az * rad) * Math.cos(o.sun.el * rad), Math.sin(o.sun.el * rad), -Math.cos(o.sun.az * rad) * Math.cos(o.sun.el * rad)], uniforms = { heapsT: { value: cells() } },
    decl = `attribute vec4 born, thrown, lives; uniform highp sampler3D heapsT;
      // how far out its skin is in a direction: a ball with balls on it, that rolls the way it goes
      vec3 rolledTo(vec3 d, float T){ float age = T - born.w, id = lives.w; vec3 ax = normalize(cross(vec3(0.0, 1.0, 0.0), thrown.xyz + vec3(0.01, 0.0, 0.02))); float a = -0.55 * age * (0.5 + id) / (1.0 + 0.25 * age), c = cos(a), s = sin(a); return d * c + cross(ax, d) * s + ax * dot(ax, d) * (1.0 - c); }
      float skin(vec3 d, float T){ float age = T - born.w, id = lives.w; vec3 q = rolledTo(d, T);
        vec3 u = q * 0.235 + vec3(id * 7.0, id * 3.0, id * 5.0) + age * 0.008; float m = texture(heapsT, u).g, f = texture(heapsT, u * 2.3 + 0.3).g, h = texture(heapsT, u * 5.3 + 0.6).g; return 0.5 + 0.62 * m * m + 0.3 * f * f + 0.1 * h; }
      void ball(vec3 d, float T, out vec3 p, out vec3 n, out float u){ float age = T - born.w; u = age / lives.x; float k = lives.y, e = (1.0 - exp(-k * max(age, 0.0))) / k, r = thrown.w * (0.3 + 0.7 * smoothstep(0.0, 0.22, u)) * (1.0 + 0.45 * u) * smoothstep(0.0, 0.035, u) * smoothstep(1.02, 0.7, u);
        if (u <= 0.0 || u >= 1.0) r = 0.0; vec3 c = born.xyz + thrown.xyz * e + vec3(0.0, lives.z * max(age, 0.0)${o.pull ? ` - ${(o.pull / 2).toFixed(3)} * age * age` : ""}, 0.0) + vec3(blow.x, 0.0, blow.y) * (0.5 * max(age, 0.0)); float w = skin(d, T); p = c + d * vec3(1.0, 0.86, 1.0) * w * r;
        vec3 t1 = normalize(cross(d, abs(d.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))), t2 = cross(d, t1); float s = 0.045; n = normalize(d * w - t1 * (skin(normalize(d + t1 * s), T) - w) / s - t2 * (skin(normalize(d + t2 * s), T) - w) / s); }`,
    pose = "float u; ball(position, T, p, n, u); a = position * thrown.w + lives.w * 40.0;",
    mesh = flowing(g, { decl, pose, shadow: false, uniforms, open: true, smear: 0.1 }), head = (mesh.userData.facing as THREE.ShaderMaterial).vertexShader.split("varying vec3 vn;")[0], [f0, f1] = o.foot ?? [-1e5, 1];
  (mesh as unknown as THREE.Mesh<THREE.BufferGeometry, THREE.Material>).material = new THREE.ShaderMaterial({
    side: THREE.FrontSide, // (or one sees into the heaps that are falling to pieces)
    uniforms: { ...AIR, ...uniforms, light: { value: lin(o.colours.light) }, shade: { value: lin(o.colours.shade) }, deep: { value: lin(o.colours.deep) }, sd: { value: new THREE.Vector3(...sd) } },
    vertexShader: `${head} varying vec3 vP, vN, vD, vR1, vR2, vR3; varying float vU, vW, vI, vS; void main(){ vec3 p, n; float u; ball(position, windT, p, n, u); vP = p; vN = n; vD = position; vU = u; vW = skin(position, windT); vI = lives.w; vS = thrown.w; vR1 = rolledTo(vec3(1.0, 0.0, 0.0), windT); vR2 = rolledTo(vec3(0.0, 1.0, 0.0), windT); vR3 = rolledTo(vec3(0.0, 0.0, 1.0), windT); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec3 vP, vN, vD, vR1, vR2, vR3; varying float vU, vW, vI, vS; uniform highp sampler3D heapsT; uniform vec3 light, shade, deep, sd; uniform float windT; uniform highp sampler3D rough; float vn3(vec3 p){ vec3 i = floor(p), f = p - i; return texture(rough, (i + f*f*(3.0-2.0*f) + 0.5) / 64.0).r; }
      void main(){ vec3 n = normalize(vN), v = normalize(vP - cameraPosition), d = normalize(vD); float gone = smoothstep(0.76, 1.0, vU), gr = 0.35 * vn3(d * 3.4 + vI * 30.0) + 0.65 * vn3(d * 11.0 + vI * 50.0);
        // (thin and ragged at its rim and as it goes, so that the heaps melt into each other and into the air)
        if (gr < gone * 0.8 || gr + 0.12 < 0.62 * smoothstep(0.5, 0.0, dot(d, -v))) discard; mat3 M = mat3(vR1, vR2, vR3);
        // (small heaps on the heaps, as many as the ball is large: only light and shade)
        float k1 = clamp(vS / 26.0, 0.8, 3.2), dt = 0.0; vec3 t1 = normalize(cross(n, abs(n.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))), t2 = cross(n, t1), o1 = vec3(vI * 9.0, vI * 4.0, vI * 6.0); for (int i = 0; i < 3; i++) { float f = 0.62 * k1 * pow(2.15, float(i)), e = 0.05 / f; vec3 q = M * d; float h0 = texture(heapsT, q * f + o1).g, h1 = texture(heapsT, (q + M * t1 * e) * f + o1).g, h2 = texture(heapsT, (q + M * t2 * e) * f + o1).g; n = normalize(n - (t1 * (h1 - h0) + t2 * (h2 - h0)) / e * 0.3 / f * (i == 0 ? 1.0 : i == 1 ? 0.6 : 0.3)); dt += (h0 - 0.5) * (i == 0 ? 0.5 : i == 1 ? 0.2 : 0.08); }
        float dip = smoothstep(0.72, 1.12, vW + 0.32 * dt), w = clamp((dot(n, sd) + 0.35) / 1.35, 0.0, 1.0), back = pow(max(dot(v, sd), 0.0), 2.0), rim = pow(1.0 - max(dot(n, -v), 0.0), 2.0) * smoothstep(-0.1, 0.65, dot(n, normalize(sd + vec3(0.0, 0.7, 0.0)))), low = smoothstep(${f0.toFixed(1)}, ${(f0 + f1).toFixed(1)}, vP.y);
        vec3 sky = mix(deep, shade, (0.15 + 0.85 * smoothstep(-0.75, 0.9, 0.55 * n.y + 0.45 * d.y)) * (0.45 + 0.55 * dip) * (0.5 + 0.5 * low));
        gl_FragColor = vec4(sky + light * (w * w * (0.4 + 0.7 * dip) * (0.55 + 0.45 * smoothstep(-0.6, 0.7, d.y)) + back * (0.85 * rim + 0.1) * dip) * (0.35 + 0.65 * low), 1.0); }`,
  });
  mesh.receiveShadow = false;
  // (what is not yet born, or gone, is not sent)
  return { meshes: [mesh] };
}
