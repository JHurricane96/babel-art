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

/** Where a high fall strikes: water that boils up white, throws rings outward that break and die, and only near its rim is seen to be deep. `hit`: where it strikes (x, the water's level, z); `r`: how far the water reaches (the land hides what is too much). */
export function churn(o: { hit: V3; r: number; wide: number; clear: string; deep: string; foam: string; sky: string; warm: string; sun: V3 }): Live {
  const J = 46, N = 88, pos: number[] = [], idx: number[] = [], n = (v: number) => v.toFixed(3);
  for (let j = 0; j <= J; j++) for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, d = (j / J) ** 1.25 * o.r; pos.push(Math.cos(a) * d, d, Math.sin(a) * d); }
  for (let j = 0; j < J; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; idx.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), g.setIndex(idx);
  const HIGH = `${VN3} float high(vec2 p, float T){ float d = length(p) + 1e-3; vec2 c = p / d; float W = ${n(o.wide / 2)}, boil = exp(-pow(d / (W * 1.9), 2.0)) * (0.5 + 1.5 * vn3(vec3(p * 0.9, T * 3.1))), ring = (vn3(vec3(c * 1.7, d * 0.62 - T * 2.3)) - 0.5) * 1.5 * exp(-d / 6.5) * smoothstep(0.4, 2.6, d), lap = (vn3(vec3(p * 0.7 + 7.0, T * 1.1)) - 0.5) * 0.24; return boil + ring + lap; }`;
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...AIR, hit: { value: new THREE.Vector3(...o.hit) }, clear: { value: lin(o.clear) }, deep: { value: lin(o.deep) }, foam: { value: lin(o.foam) }, sky: { value: lin(o.sky) }, warm: { value: lin(o.warm) }, sd: { value: new THREE.Vector3(...o.sun).normalize() } },
    vertexShader: `uniform float windT; uniform vec3 hit; varying vec3 w, nn; varying vec2 q; ${HIGH} void main(){ q = position.xz; float h = high(q, windT), a = high(q + vec2(0.25, 0.0), windT), b = high(q + vec2(0.0, 0.25), windT); nn = normalize(vec3(h - a, 0.25, h - b)); w = hit + vec3(q.x, h, q.y); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: `uniform float windT; uniform vec3 clear, deep, foam, sky, warm, sd; varying vec3 w, nn; varying vec2 q; ${VN3}
      void main(){ float d = length(q), T = windT; vec2 c = q / (d + 1e-3); vec3 up = normalize(nn), view = normalize(w - cameraPosition), r = reflect(view, up); float F = 0.05 + 0.95 * pow(1.0 - clamp(dot(-view, up), 0.0, 1.0), 4.0);
        float far = smoothstep(${n(o.wide * 0.55)}, ${n(o.r * 0.98)}, d), a = vn3(vec3(c * 3.4, d * 0.75 - T * 1.7)), b = vn3(vec3(q * 1.5 - c * T * 1.5, T * 0.6)), l = vn3(vec3(q * 3.6 - c * T * 1.1, T * 0.9 + 5.0)), k = 0.42 * a + 0.34 * b + 0.24 * l, th = mix(0.12, 0.62, pow(far, 0.75)), white = smoothstep(th - 0.09, th + 0.09, k);
        vec3 body = mix(clear, deep, smoothstep(0.2, 0.9, far)); body = mix(body, sky, clamp(F, 0.0, 1.0) * 0.8); vec3 fo = foam * (0.72 + 0.4 * smoothstep(0.2, 0.75, l) + 0.25 * (up.z - 0.1)); float thru = pow(max(dot(view, sd), 0.0), 3.0); fo += warm * thru * 0.22;
        gl_FragColor = vec4(mix(body, fo, white), 1.0); }` }), mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  return { meshes: [mesh] };
}

/** Water thrown up where a fall strikes: gouts that leave in bursts, rise, slow, turn over, and come down again by their weight; they come apart as they fall, and are gone only when they are in the water (one that fades in the air looks wrong at once). `up`: how fast at most (m/s); `out`: how far off they land at most (m; no farther than the water, or they fall on the grass); `ring`: how far from the middle they start. */
export function spray(o: { from: { at: V3; ring: number; up: number; out: number; n: number; size: number }[]; white: string; shade: string; warm: string; sun: V3; wind?: [number, number] }): Live {
  const g = new THREE.InstancedBufferGeometry(), at: number[] = [], k: number[] = [], who: number[] = []; let i = 0; for (const f of o.from) for (let j = 0; j < f.n; j++) at.push(...f.at, f.ring), k.push(f.up, f.out, f.size), who.push(i++);
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)), g.setIndex([0, 1, 2, 0, 2, 3]), g.setAttribute("at", new THREE.InstancedBufferAttribute(new Float32Array(at), 4)), g.setAttribute("k", new THREE.InstancedBufferAttribute(new Float32Array(k), 3)), g.setAttribute("who", new THREE.InstancedBufferAttribute(new Float32Array(who), 1)), (g.instanceCount = i);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...AIR, white: { value: lin(o.white) }, shade: { value: lin(o.shade) }, warm: { value: lin(o.warm) }, sd: { value: new THREE.Vector3(...o.sun).normalize() }, go: { value: new THREE.Vector2(...(o.wind ?? [0, 0])) } },
    vertexShader: `uniform float windT; uniform vec2 go; attribute vec4 at; attribute vec3 k; attribute float who; varying vec2 q; varying float a, s, age; varying vec3 w; float h1(float x){ return fract(sin(x * 91.345 + 12.7) * 43758.5453); }
      void main(){ q = position.xy; float own = h1(who), v = k.x * (0.35 + 0.65 * h1(who + 0.31)), slot = 2.0 * v / 9.8 + 0.5, c = windT / slot + own * 7.0, id = floor(c), T = fract(c) * slot, seed = who + id * 17.13;
        // how hard it was thrown goes by when it left (they leave in bursts), and it is up for as long as that takes, no longer
        float V = v * (0.55 + 0.45 * h1(floor((id - own * 7.0) * slot * 1.7) + 3.0)), up = 2.0 * V / 9.8, u = T / up, A = 6.28318 * h1(seed); vec2 d = vec2(cos(A), sin(A));
        vec3 p = at.xyz + vec3(d.x, 0.0, d.y) * (at.w * sqrt(h1(seed + 0.5)) + k.y * (0.25 + 0.75 * h1(seed + 0.7)) * (1.0 - exp(-1.3 * u)) / 0.7275) + vec3(go.x, 0.0, go.y) * T * T * 0.12; p.y += V * T - 4.9 * T * T - 0.25; vec3 vel = vec3(d.x * k.y / up, V - 9.8 * T, d.y * k.y / up);
        s = h1(seed + 0.9); age = u; float size = k.z * (0.4 + 0.8 * s) * (0.55 + 0.75 * min(u, 1.0)); a = smoothstep(0.0, 0.07, u) * step(u, 1.3) * smoothstep(-2.6, -1.4, p.y - at.y); w = p; vec4 c4 = viewMatrix * vec4(p, 1.0); vec2 e = normalize((viewMatrix * vec4(vel, 0.0)).xy + vec2(1e-4, 1e-3)), f = vec2(-e.y, e.x); c4.xy += (f * q.x * (1.0 - 0.02 * length(vel)) + e * q.y * (1.0 + 0.15 * length(vel))) * size; gl_Position = projectionMatrix * c4; }`,
    fragmentShader: `uniform vec3 white, shade, warm, sd; varying vec2 q; varying float a, s, age; varying vec3 w; ${VN3} void main(){ float d = length(q), n = vn3(vec3(q * vec2(2.6, 1.7) + s * 40.0, s * 9.0 + age * 0.8)), m = vn3(vec3(q * vec2(6.0, 2.6) + s * 23.0, age * 1.5)), u = clamp(age, 0.0, 1.0),
        // whole as it leaves; then torn, more and more, into strings and drops
        al = smoothstep(1.0, 0.6, d + 0.8 * (n - 0.5)) * smoothstep(0.46 * u - 0.12, 0.46 * u + 0.08, 0.5 * n + 0.5 * m + 0.12) * a; if (al < 0.01) discard; float thru = pow(max(dot(normalize(w - cameraPosition), sd), 0.0), 3.0);
        gl_FragColor = vec4(mix(shade, white, clamp(0.2 + 0.75 * s + 0.7 * (n - 0.4) - 0.35 * q.y, 0.0, 1.0)) + warm * thru * 0.12 * s, al); }` }), mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false, (mesh.renderOrder = 4);
  return { meshes: [mesh] };
}

/** The cloud a high fall makes of itself: heaps of spray that roll out from where it strikes, climb, tear and are blown off. Each heap is lit as a round thing, bright toward the sun and at its torn rim, so that it reads as billows and not as one fog. `high`: how high most of it climbs (m). */
export function billow(o: { at: V3; r: number; high: number; n: number; size: number; life: number; dark: string; bright: string; sun: V3; wind: [number, number]; thick?: number }): Live {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)), g.setIndex([0, 1, 2, 0, 2, 3]), g.setAttribute("who", new THREE.InstancedBufferAttribute(Float32Array.from({ length: o.n }, (_, i) => i), 1)), (g.instanceCount = o.n);
  const n = (v: number) => v.toFixed(3), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...AIR, dark: { value: lin(o.dark) }, bright: { value: lin(o.bright) }, sd: { value: new THREE.Vector3(...o.sun).normalize() } },
    vertexShader: `uniform float windT; attribute float who; varying vec2 q; varying float a, s, up; float h1(float x){ return fract(sin(x * 71.317 + 4.1) * 43758.5453); }
      void main(){ q = position.xy; float life = ${n(o.life)} * (0.7 + 0.6 * h1(who + 0.2)), c = windT / life + (who + h1(who)) / ${n(o.n)}, id = floor(c), u = fract(c), k = who + id * 13.7, A = 6.28318 * h1(k), tall = h1(k + 0.4); tall *= tall; float T = u * life, slow = 1.0 - exp(-T * 1.1);
        vec3 p = vec3(${o.at.map(n).join(", ")}) + vec3(cos(A), 0.0, sin(A)) * ${n(o.r)} * (0.25 + (0.35 + 0.75 * (1.0 - tall)) * slow); p.y += ${n(o.high)} * (0.12 + 0.95 * tall) * slow; p.xz += vec2(${n(o.wind[0])}, ${n(o.wind[1])}) * T * (0.3 + 0.9 * tall); s = h1(k + 0.8); float size = ${n(o.size)} * (0.45 + 0.75 * s) * (0.5 + 1.15 * sqrt(u)); up = clamp((p.y - ${n(o.at[1])}) / ${n(o.high)}, 0.0, 1.0);
        a = smoothstep(0.0, 0.08, u) * pow(1.0 - u, 1.2) * ${n(o.thick ?? 0.5)}; vec4 v = viewMatrix * vec4(p, 1.0); v.xy += q * size; v.z += size * 0.3; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform float windT; uniform vec3 dark, bright, sd; varying vec2 q; varying float a, s, up; ${VN3} void main(){ float n1 = vn3(vec3(q * 1.7 + s * 31.0, windT * 0.35 + s * 9.0)), n2 = vn3(vec3(q * 4.3 + s * 17.0, windT * 0.6)), d = length(q) + 0.55 * (n1 - 0.5) + 0.28 * (n2 - 0.5), al = smoothstep(0.86, 0.42, d) * a; if (al < 0.006) discard;
        vec3 nn = normalize(vec3(q + 0.9 * vec2(n1 - 0.5, n2 - 0.5), sqrt(max(0.05, 1.0 - dot(q, q))))), sv = normalize((viewMatrix * vec4(sd, 0.0)).xyz); float lit = clamp(0.16 + 0.62 * dot(nn.xy, normalize(sv.xy + vec2(0.0, 0.35))) + 0.3 * smoothstep(0.45, 0.8, d) + 0.22 * up + 0.5 * (n2 - 0.5), 0.0, 1.0); gl_FragColor = vec4(mix(dark, bright, lit), al); }` }), mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false, (mesh.renderOrder = 4); mesh.userData.unmirrored = true;
  return { meshes: [mesh] };
}
