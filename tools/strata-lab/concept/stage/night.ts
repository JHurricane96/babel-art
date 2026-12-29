// Things that give their own light at night: a camp fire, fireflies, a veil of northern light that hangs along a way through the
// air, and rings of light on water. All from the moment alone, on the graphics card (flow.ts), so a film can start anywhere.
import * as THREE from "three";
import { rng, type V3 } from "../models/mesh";
import { EYE, flowing, type Live } from "./flow";
import type { along } from "./flock";
import type { Hit } from "./river";
import { lin } from "./stage";
import { AIR, VN3 } from "./wind";

const C = (c: string, k = 1) => { const v = lin(c); return `vec3(${(v.r * k).toFixed(4)}, ${(v.g * k).toFixed(4)}, ${(v.b * k).toFixed(4)})`; };
const card = (g: THREE.InstancedBufferGeometry, pts: [number, number][], idx: number[]) => {
  g.setAttribute("position", new THREE.Float32BufferAttribute(pts.flatMap(([x, y]) => [x, y, 0]), 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(pts.length * 3).fill(1), 3));
  g.setIndex(idx);
};
/** Soft round lights, added to what is behind them. `at(i, t)`: where, how wide (m), how bright. */
export function halos(o: { n: number; colour: string; at: (i: number, t: number) => { p: V3; r: number; k: number } }): Live {
  const g = new THREE.InstancedBufferGeometry(), puff = new THREE.InstancedBufferAttribute(new Float32Array(o.n * 4), 4), lum = new THREE.InstancedBufferAttribute(new Float32Array(o.n), 1);
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute("puff", puff), g.setAttribute("lum", lum);
  g.instanceCount = o.n;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: "attribute vec4 puff; attribute float lum; varying vec2 q; varying float l; void main(){ q = position.xy; l = lum; vec4 v = viewMatrix * vec4(puff.xyz, 1.0); v.xy += position.xy * puff.w; gl_Position = projectionMatrix * v; }",
      fragmentShader: `varying vec2 q; varying float l; void main(){ float r = length(q), a = exp(-4.5 * r * r) - 0.011; if (a <= 0.0) discard; gl_FragColor = vec4(${C(o.colour)} * a * l, 1.0); }` }),
    mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false, (mesh.renderOrder = 6);
  return { meshes: [mesh], tick(t) { for (let i = 0; i < o.n; i++) { const a = o.at(i, t); (puff.array as Float32Array).set([...a.p, a.r], i * 4), ((lum.array as Float32Array)[i] = a.k); } puff.needsUpdate = lum.needsUpdate = true; } };
}

/** A fire's flicker at a moment: about 1. */
export const flicker = (t: number) => 0.86 + 0.13 * Math.sin(t * 9.1) * Math.sin(t * 5.3 + 1) + 0.1 * Math.sin(t * 17.3 + 2) + 0.07 * Math.sin(t * 31 + 4);
/** Flames, `size` metres high, and the sparks that go up from them. */
export function fire(o: { at: V3; size: number; sparks?: number }): Live[] {
  const tongue = new THREE.InstancedBufferGeometry(), R = rng(9), N = 34, S = o.sparks ?? 38,
    prof: [number, number][] = [[0, 0.5], [0.18, 0.95], [0.4, 0.85], [0.65, 0.5], [0.85, 0.22], [1, 0]];
  card(tongue, prof.flatMap(([y, w]) => [[w, y], [-w, y]] as [number, number][]), prof.flatMap((_, i) => (i ? [2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i] : [])));
  tongue.setAttribute("who", new THREE.InstancedBufferAttribute(Float32Array.from({ length: N * 4 }, () => R()), 4));
  tongue.instanceCount = N;
  const at = `vec3(${o.at.map((v) => v.toFixed(3)).join(", ")})`, size = o.size.toFixed(3),
    flames = flowing(tongue, {
      glow: 1, shadow: false, smear: 0.6, uniforms: { eyeAt: EYE },
      decl: "attribute vec4 who; uniform vec3 eyeAt; float lifeOf(float T){ return fract(T * (0.85 + 0.6 * who.x) + who.y); }",
      // each is born broad at the foot, climbs, narrows, leans in and is torn off
      pose: `float u = lifeOf(T), an = who.z * 6.2832, r = 0.34 * sqrt(who.w) * ${size}; vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), eyeAt - ${at})); float y = position.y, h = ${size} * (0.45 + 0.75 * who.x) * (1.0 - 0.75 * who.w) * sin(3.1416 * clamp(u * 1.15 + 0.08, 0.0, 1.0)), w = 0.15 * ${size} * (1.0 - 0.6 * u) * smoothstep(0.0, 0.12, u) * smoothstep(1.0, 0.7, u);
        vec3 c = ${at} + vec3(cos(an) * r, 0.0, sin(an) * r) * (1.0 - 0.7 * y) + vec3(0.0, 0.38 * ${size} * u * u + h * y * 1.25, 0.0); float lick = sin(T * 9.0 + y * 5.0 + who.z * 30.0) * 0.16 * y * ${size} + 0.3 * y * y * ${size} * gustAt(${at}.xz, T);
        p = c + side * (position.x * w * (1.0 + 0.25 * sin(T * 13.0 + y * 8.0 + an)) + lick) + vec3(blow.x, 0.0, blow.y) * 0.25 * y * y * ${size} * gustAt(${at}.xz, T); n = normalize(eyeAt - c); a = position + who.x * 9.0; wetK = deform > 0.0 ? smoothstep(0.55, 1.0, y) : 1.0;`,
      tint: `{ float u = lifeOf(windT), k = position.y + 0.55 * u + 0.35 * who.w; vColor.rgb = mix(mix(${C("#ffe49a", 2.6)}, ${C("#ff9c30", 1.9)}, smoothstep(0.05, 0.42, k)), ${C("#d23c12", 0.9)}, smoothstep(0.4, 1.15, k)); }`,
    }),
    spark = new THREE.InstancedBufferGeometry();
  card(spark, [[-1, 0], [0, -1], [1, 0], [0, 1]], [0, 1, 2, 0, 2, 3]);
  spark.setAttribute("who", new THREE.InstancedBufferAttribute(Float32Array.from({ length: S * 4 }, () => R()), 4));
  spark.instanceCount = S;
  const up = flowing(spark, {
    glow: 1, shadow: false, smear: 0.8, uniforms: { eyeAt: EYE }, decl: `attribute vec4 who; uniform vec3 eyeAt; float ageOf(float T){ return fract(T * (0.14 + 0.1 * who.x) + who.y); }
      vec3 sparkAt(float T){ float u = clamp(ageOf(T), 0.0, 1.0), s0 = who.z * 40.0, w = 0.42 + 1.9 * u; return ${at} + vec3(0.5 * (who.w - 0.5) + w * 0.34 * sin(T * 1.25 + s0) + 0.1 * u * sin(T * 2.7 + s0 * 1.7), ${size} * (0.35 + 5.4 * u * (1.15 - 0.15 * u)), 0.4 * w * cos(T * 1.05 + s0 * 2.0)) + vec3(blow.x, 0.0, blow.y) * u * u * 2.6; }`,
    // (a spark glows evenly and cools as it goes; what moves the eye is where it goes, on the smoke's slow curls, and the short streak it draws. Its size once swung some four times a second, which at thirty frames is a flicker)
    pose: `float u = ageOf(T); vec3 c = sparkAt(T), b = sparkAt(T - 0.05), e = normalize(eyeAt - c), d = c - b; d -= e * dot(d, e); vec3 q = normalize(d + vec3(0.0, 1e-4, 0.0)), r = normalize(cross(q, e)); float s = distance(c, eyeAt) * 0.00155 * (0.7 + 0.6 * who.x) * smoothstep(0.02, 0.22, u) * smoothstep(1.0, 0.65, u); p = c + (r * position.x + q * position.y * (1.3 + min(2.2, length(d) * 9.0))) * s; n = e; a = position + who.x * 9.0;`,
    tint: `{ float u = ageOf(windT); vColor.rgb = mix(mix(${C("#ffd070", 5)}, ${C("#ff7a24", 3)}, smoothstep(0.0, 0.45, u)), ${C("#c02a10", 1.0)}, smoothstep(0.45, 1.0, u)); }`,
  });
  return [{ meshes: [flames] }, { meshes: [up] }, halos({ n: 1, colour: "#ff9a44", at: (_i, t) => ({ p: [o.at[0], o.at[1] + 0.5 * o.size, o.at[2]], r: 4.2 * o.size, k: 0.2 * flicker(t) }) })];
}

/** Fireflies: `homes` are the places they keep about. `wave(i)` gives each its moment in the slow wave of light that runs through
 * them all, `lit(t)` the share of them that is awake (0 to 1), `beat` how many waves a second. */
export function fireflies(o: { homes: V3[]; wave: (p: V3) => number; lit: (t: number) => number; beat: number; colour: string; bright?: number; roam?: number }): Live {
  const g = new THREE.InstancedBufferGeometry(), h = new THREE.InstancedBufferGeometry(), R = rng(23), n = o.homes.length, awake = { value: 0 }, uniforms = { eyeAt: EYE, awake },
    pts = Array.from({ length: 6 }, (_, k): [number, number] => [Math.cos(k * 1.0472), Math.sin(k * 1.0472)]),
    data = Float32Array.from(o.homes.flatMap((p) => [...p, R()])), when = Float32Array.from(o.homes.flatMap((p) => [o.wave(p), R(), R()])),
    decl = `attribute vec4 home; attribute vec3 when; uniform vec3 eyeAt; uniform float awake;
      vec3 flyAt(float T){ float id = home.w * 50.0, k = ${(o.roam ?? 1).toFixed(2)}; return home.xyz + k * vec3(0.9 * sin(T * 0.43 + id) + 0.4 * sin(T * 1.13 + id * 2.3), 0.35 * sin(T * 0.61 + id * 1.7) + 0.18 * sin(T * 1.7 + id * 3.1), 0.9 * cos(T * 0.37 + id * 1.3) + 0.4 * sin(T * 0.97 + id * 0.7)); }
      // a slow wave, each a little out of step with it; between waves an ember of it
      float glowOf(float T){ float u = fract(when.x + (when.y - 0.5) * 0.16 - T * ${o.beat.toFixed(4)}), b = smoothstep(0.0, 0.1, u) * exp(-3.6 * u); return (0.045 + 1.15 * b) * smoothstep(0.0, 0.06, awake - when.z * 0.94); }`;
  card(g, pts, [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]);
  for (const x of [g, h]) x.setAttribute("home", new THREE.InstancedBufferAttribute(data, 4)), x.setAttribute("when", new THREE.InstancedBufferAttribute(when, 3)), (x.instanceCount = n);
  const face = "vec3 c = flyAt(T), e = normalize(eyeAt - c), r = normalize(cross(vec3(0.0, 1.0, 0.0), e)), q = cross(e, r); float b = glowOf(T), far = distance(c, eyeAt);",
    cores = flowing(g, { glow: 1, shadow: false, smear: 0.7, uniforms, decl,
      pose: `${face} float s = max(0.016, far * 0.0019) * (0.45 + 0.85 * b) * step(0.02, b) * smoothstep(1.0, 3.0, far); p = c + (r * position.x + q * position.y) * s; n = e; a = position + home.w * 9.0; wetK = clamp(b * 1.1, 0.0, 1.0);`,
      tint: `vColor.rgb = mix(${C(o.colour, 1.4)}, ${C("#fdffd0", 5)}, clamp(glowOf(windT), 0.0, 1.0));` }),
    m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { ...AIR, ...uniforms },
      vertexShader: `uniform float windT; varying vec2 v; varying float l; ${decl} void main(){ float T = windT; ${face} v = position.xy; l = b * smoothstep(1.5, 5.0, far); vec4 w = viewMatrix * vec4(c, 1.0); w.xy += position.xy * (0.07 + far * 0.0068) * (0.55 + 0.75 * b); gl_Position = projectionMatrix * w; }`,
      fragmentShader: `varying vec2 v; varying float l; void main(){ float r = length(v), a = exp(-5.0 * r * r) - 0.007; if (a <= 0.0) discard; gl_FragColor = vec4(${C(o.colour, o.bright ?? 0.55)} * a * l, 1.0); }` }),
    halo = new THREE.Mesh(h, m);
  h.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  h.setIndex([0, 1, 2, 0, 2, 3]);
  halo.frustumCulled = false, (halo.renderOrder = 6);
  return { meshes: [cores, halo], tick(t) { awake.value = o.lit(t); } };
}

/** A curtain of northern light over a way through the air (flock.ts, `along`): it stands `high` metres on it, from `span` metres behind
 * `head(t)` (metres along the way) up to there, waves, and shows the rays such curtains have. */
export function veil(o: { way: ReturnType<typeof along>; head: (t: number) => number; span: number; high: number; /** How far over the way it starts (m). */ lift?: number; low: string; top: string; power: (t: number) => number }): Live {
  const U = 260, V = 10, N = o.way.table.length, g = new THREE.BufferGeometry(), pos: number[] = [], idx: number[] = [], head = { value: 0 }, power = { value: 0 },
    tex = new THREE.DataTexture(Float32Array.from(o.way.table.flatMap((q) => [...q.p, q.w])), N, 1, THREE.RGBAFormat, THREE.FloatType);
  tex.needsUpdate = true;
  for (let i = 0; i <= U; i++) for (let j = 0; j <= V; j++) pos.push(i / U, (j / V) ** 1.4, 0);
  for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const a = i * (V + 1) + j; idx.push(a, a + V + 1, a + V + 2, a, a + V + 2, a + 1); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { ...AIR, wayT: { value: tex }, head, power },
      vertexShader: `uniform highp sampler2D wayT; uniform float head, windT; varying float s, v, u; ${VN3}
        vec3 wayAt(float s){ float k = clamp(s / ${o.way.long.toFixed(3)}, 0.0, 1.0) * ${(N - 1).toFixed(1)}; int i = int(k); return mix(texelFetch(wayT, ivec2(i, 0), 0), texelFetch(wayT, ivec2(min(i + 1, ${N - 1}), 0), 0), fract(k)).xyz; }
        void main(){ u = position.x; v = position.y; s = head - u * ${o.span.toFixed(2)}; vec3 c = wayAt(s), t = normalize(wayAt(s + 1.0) - wayAt(s - 1.0) + vec3(1e-4, 0.0, 0.0)), r = normalize(cross(t, vec3(0.0, 1.0, 0.0)));
          float H = ${o.high.toFixed(2)} * (0.45 + 0.9 * vn3(vec3(s * 0.07, 3.0, windT * 0.2))) * smoothstep(0.0, 0.1, u); vec3 p = c + vec3(0.0, 1.0, 0.0) * (v * H + ${(o.lift ?? 0).toFixed(2)}) + r * (0.4 + 2.6 * v) * (vn3(vec3(s * 0.13, v * 1.2, windT * 0.45)) - 0.5) * 2.4 - t * v * H * 0.35;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float power, windT; varying float s, v, u; ${VN3} void main(){ /* (seen edge on, both run far out of 0 to 1 between the corners, and exp then burns a white spot for one frame) */ float V = clamp(v, 0.0, 1.0), U = clamp(u, 0.0, 1.0); float rays = 0.2 + 1.5 * pow(vn3(vec3(s * 0.9, 1.0, windT * 0.5)), 2.0) + 0.5 * vn3(vec3(s * 3.1, 7.0, windT * 0.9)), env = smoothstep(0.0, 0.05, U) * pow(1.0 - U, 1.3), a = smoothstep(0.0, ${o.lift ? 0.22 : 0.05}, V) * exp(-2.7 * V) * (1.0 - V);
        gl_FragColor = vec4(mix(${C(o.low)}, ${C(o.top)}, smoothstep(0.05, 0.6, V)) * rays * env * a * power, 1.0); }` }),
    mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false, (mesh.renderOrder = 5);
  return { meshes: [mesh], tick(t) { head.value = o.head(t), (power.value = o.power(t)), (mesh.visible = power.value > 0.002); } };
}

/** Rings of light that spread on the water from where it was touched, and die. */
export function lightRings(o: { hits: Hit[]; most: number; colour: string; life?: number }): Live {
  const g = new THREE.InstancedBufferGeometry(), life = o.life ?? 1.7, hit = new THREE.InstancedBufferAttribute(new Float32Array(o.most * 4), 4), k = new THREE.InstancedBufferAttribute(new Float32Array(o.most), 1);
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
  g.setIndex([0, 2, 1, 0, 3, 2]);
  g.setAttribute("hit", hit), g.setAttribute("hard", k);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { ...AIR },
      vertexShader: `attribute vec4 hit; attribute float hard; uniform float windT; varying vec2 q; varying float age; void main(){ age = (windT - hit.w) / ${life.toFixed(2)}; q = position.xz; gl_Position = projectionMatrix * viewMatrix * vec4(hit.xyz + vec3(position.x, 0.0, position.z) * 2.6 * hard + vec3(0.0, 0.03, 0.0), 1.0); }`,
      fragmentShader: `varying vec2 q; varying float age; ${VN3} void main(){ if (age < 0.0 || age > 1.0) discard; float r = length(q), an = atan(q.y, q.x), w = 0.02 + 0.035 * age, a = 0.0; for (int i = 0; i < 2; i++) { float R = 0.92 * (1.0 - exp(-2.2 * age)) * (1.0 - 0.42 * float(i)); a += exp(-(r - R) * (r - R) / (w * w)) * (1.0 - 0.4 * float(i)); } a *= (1.0 - age) * (1.0 - age) * (0.55 + 0.9 * vn3(vec3(cos(an) * 2.0, sin(an) * 2.0, age * 3.0))); a += 0.5 * exp(-r * r * 30.0) * exp(-9.0 * age); gl_FragColor = vec4(${C(o.colour)} * a, 1.0); }` }),
    mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false, (mesh.renderOrder = 4), (mesh.userData.unmirrored = true);
  return { meshes: [mesh], tick(t) {
    let n = 0;
    for (const h of o.hits) { const age = t - h.t; if (age < 0 || age > life || n >= o.most) continue; (hit.array as Float32Array).set([...h.at, h.t], n * 4), ((k.array as Float32Array)[n++] = h.hard); }
    g.instanceCount = n, (mesh.visible = n > 0), (hit.needsUpdate = k.needsUpdate = true);
  } };
}
