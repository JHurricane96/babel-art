// Leaves that have let go: falling from the crowns one after another, lying on the ground and on the water, lifted by what
// passes (flock.ts). Each is a leaf, with a stalk's end, a tip and a fold along its middle. On the graphics card, from the moment
// alone, so a film can start anywhere.
import * as THREE from "three";
import { rng, type V3 } from "../models/mesh";
import { EYE, flowing, type Live } from "./flow";

/** A leaf a unit long from middle to tip, along x, lying flat, folded along its rib and curled at the tip. `flowing` gives `position`. */
export function blade(g: THREE.InstancedBufferGeometry) {
  const rib: [number, number, number][] = [[-1, 0, 0], [-0.55, 0.36, 0.0], [0.0, 0.52, -0.03], [0.5, 0.34, 0.02], [1, 0, 0.14]],
    pos: number[] = [], col: number[] = [], idx: number[] = [],
    v = (x: number, y: number, z: number, c: number) => (pos.push(x, y, z), col.push(c, c, c), pos.length / 3 - 1),
    mid = rib.map(([x, , y]) => v(x, y, 0, 0.72));
  for (const s of [1, -1]) {
    const out = rib.map(([x, w, y], i) => (i === 0 || i === 4 ? mid[i] : v(x + 0.05, y + 0.32 * w, s * w, 1.08)));
    for (let i = 0; i < 4; i++) {
      if (i > 0) idx.push(mid[i], mid[i + 1], out[i]);
      if (i < 3) idx.push(mid[i + 1], out[i + 1], out[i]);
    }
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
}
/** What a leaf comes to rest on: heights over a square of land, and where that is water. */
export interface Rest {
  /** The square's low corner (x, z) and its side (m). */
  at: [number, number];
  side: number;
  ground: (x: number, z: number) => number;
  level?: number;
}
function rested(r: Rest) {
  const N = 192, d = new Float32Array(N * N * 4);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const h = r.ground(r.at[0] + ((i + 0.5) / N) * r.side, r.at[1] + ((j + 0.5) / N) * r.side), wet = r.level !== undefined && h < r.level;
      d.set([wet ? r.level! : h, wet ? 1 : 0, 0, 0], (j * N + i) * 4);
    }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.FloatType);
  t.needsUpdate = true;
  return { value: t };
}
export interface Shed {
  /** Where it hangs, and its colour (sRGB, 0 to 1). */
  at: V3;
  c: V3;
}
/** (Farther off they are drawn larger than they are, or the brushes paint them out.) Leaves coming down for ever: each lets go, rocks and turns as it falls, goes off with the wind, lies a while, and is another.
 * `blown(t)` is how far the wind would have carried a thing by `t` seconds (its strength summed over time), up to `until`. */
export function falling(o: { from: Shed[]; size: number; rest: Rest; blown: (t: number) => number; until: number; /** Seconds one lies before the next lets go (6). */ lies?: number }): Live {
  const g = new THREE.InstancedBufferGeometry(), R = rng(17), n = o.from.length, M = 256, LEAD = 40, W = new Float32Array(M * 4);
  blade(g);
  for (let i = 0; i < M; i++) W[i * 4] = ((t) => (t < 0 ? o.blown(0) + t * ((o.blown(0.2) - o.blown(0)) / 0.2) : o.blown(t)))(-LEAD + (i / (M - 1)) * (LEAD + o.until));
  const wind = new THREE.DataTexture(W, M, 1, THREE.RGBAFormat, THREE.FloatType);
  wind.needsUpdate = true;
  g.setAttribute("hung", new THREE.InstancedBufferAttribute(Float32Array.from(o.from.flatMap((l) => [...l.at, R()])), 4));
  g.setAttribute("hue", new THREE.InstancedBufferAttribute(Float32Array.from(o.from.flatMap((l) => l.c.map((v) => v ** 2.2))), 3));
  g.instanceCount = n;
  const mesh = flowing(g, {
    leafy: "1.0",
    smear: 0.35,
    uniforms: { eyeAt: EYE, blownT: { value: wind }, restT: rested(o.rest) },
    decl: `attribute vec4 hung; attribute vec3 hue; uniform vec3 eyeAt; uniform highp sampler2D blownT, restT;
      float hs(float n){ return fract(sin(n * 91.17) * 4375.85); }
      float blownAt(float t){ float u = clamp((t + ${LEAD.toFixed(1)}) / ${(LEAD + o.until).toFixed(3)}, 0.0, 1.0) * ${(M - 1).toFixed(1)}; int i = int(u); return mix(texelFetch(blownT, ivec2(i, 0), 0).r, texelFetch(blownT, ivec2(min(i + 1, ${M - 1}), 0), 0).r, fract(u)); }
      // where it is (and how much it is still in the air: 1 falling, 0 at rest), and how grown it is
      vec4 leafAt(float T, out float grown, out float wet){ float id = hung.w, fall = 0.75 + 0.75 * hs(id * 7.0), high = max(1.0, hung.y), D = high / fall, P = D + ${(o.lies ?? 6).toFixed(1)} * (0.5 + hs(id * 3.0)), u = T / P + hs(id * 11.0), k = floor(u), age = (u - k) * P;
        vec3 p = hung.xyz + 1.6 * (vec3(hs(id + k * 1.7), hs(id * 2.0 + k * 2.3), hs(id * 5.0 + k * 3.1)) - 0.5); float a = min(age, D), q = id * 60.0;
        float carry = blownAt(T - age + a) - blownAt(T - age); p.xz += blow * carry * (1.1 + 0.8 * hs(id * 13.0)) + 0.55 * vec2(sin(a * 2.3 + q) - sin(q), cos(a * 1.7 + q * 1.3) - cos(q * 1.3)) * smoothstep(0.0, 1.0, a);
        vec2 at = (p.xz - vec2(${o.rest.at[0].toFixed(2)}, ${o.rest.at[1].toFixed(2)})) / ${o.rest.side.toFixed(2)}; vec4 r = texture2D(restT, clamp(at, 0.0, 1.0)); wet = r.g;
        float y = hung.y - fall * a - 0.12 * sin(a * 4.6 + q * 2.0) * smoothstep(0.0, 1.0, a), low = r.r + 0.02; grown = smoothstep(0.0, 0.5, age) * smoothstep(P, P - 0.7, age); return vec4(p.x, max(y, low), p.z, smoothstep(0.0, 0.35, y - low)); }`,
    pose: `float gr, wet; vec4 c = leafAt(T, gr, wet); float id = hung.w * 40.0, t = id * 3.0 + c.w * T * (1.6 + 2.2 * hs(id)), off = distance(c.xyz, eyeAt), s = max(${o.size.toFixed(3)}, off * 0.0098 * mix(0.45, 1.0, c.w)) * (0.65 + 0.7 * hs(id * 2.0)) * gr * smoothstep(1.4, 3.5, off), rock = 0.95 * sin(T * 2.3 + id * 1.5);
      vec3 l = normalize(vec3(cos(t * 0.5 + id), c.w * rock, sin(t * 0.5 + id))), m = normalize(cross(l, normalize(vec3(0.5 * c.w * cos(t), 1.0, 0.7 * c.w * sin(t))))), u = cross(m, l);
      p = c.xyz + (l * position.x + m * position.z + u * position.y * (0.6 + 0.8 * hs(id * 4.0))) * s; if (c.w < 0.5) p.y += 0.012 * wet * sin(T * 1.9 + c.x * 1.7 + c.z); n = normalize(u + vec3(0.0, 0.5, 0.0)); a = position + id;`,
    tint: "vColor.rgb = color * hue * (0.75 + 0.5 * fract(hung.w * 17.0));",
  });
  return { meshes: [mesh] };
}

/** Leaves lying where they fell, thickest where `from` says; a gust shifts them. */
export function litter(o: { at: { p: V3; c: V3 }[]; size: number }): Live {
  const g = new THREE.InstancedBufferGeometry(), R = rng(19);
  blade(g);
  g.setAttribute("lies", new THREE.InstancedBufferAttribute(Float32Array.from(o.at.flatMap((l) => [...l.p, R()])), 4));
  g.setAttribute("hue", new THREE.InstancedBufferAttribute(Float32Array.from(o.at.flatMap((l) => l.c.map((v) => v ** 2.2))), 3));
  g.instanceCount = o.at.length;
  const mesh = flowing(g, {
    leafy: "1.0",
    shadow: false,
    decl: "attribute vec4 lies; attribute vec3 hue;",
    pose: `float id = lies.w * 40.0, g = smoothstep(0.55, 1.1, gustAt(lies.xz, T)), s = ${o.size.toFixed(3)} * (0.6 + 0.8 * fract(id * 3.7)); vec3 l = normalize(vec3(cos(id), 0.25 * sin(id * 3.0) + 0.5 * g * sin(T * 9.0 + id), sin(id))), m = normalize(cross(l, vec3(0.3 * sin(id * 5.0), 1.0, 0.3 * cos(id * 7.0)))), u = cross(m, l);
      p = lies.xyz + vec3(blow.x, 0.35, blow.y) * 0.1 * g * (0.5 + 0.5 * sin(T * 5.0 + id * 2.0)) + (l * position.x + m * position.z + u * position.y) * s; p.y += 0.25 * s; n = normalize(u + vec3(0.0, 0.8, 0.0)); a = position + id;`,
    tint: "vColor.rgb = color * hue * (0.7 + 0.5 * fract(lies.w * 17.0));",
  });
  return { meshes: [mesh] };
}
