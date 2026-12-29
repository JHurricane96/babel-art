// What running water does when it is stirred: spray thrown up by feet and falls, rings and foam left on it, mist, and a fall
// that comes down a cliff. All of it is worked out from when and where it was hit, on the graphics card (flow.ts), so a film can
// start anywhere. (The water itself is the stage's: `water.river`.)
import * as THREE from "three";
import { clamp, lerp, rng, type V3 } from "../models/mesh";
import { EYE, flowing, type Live } from "./flow";
import { lin } from "./stage";
import { AIR, GUST } from "./wind";

/** Something struck the water: where and when (s), which way it was going (metres a second), and how hard (1 is a hoof at the gallop). */
export interface Hit {
  at: V3;
  t: number;
  go: [number, number];
  hard: number;
}
const dyn = (n: number, k: number) => new THREE.InstancedBufferAttribute(new Float32Array(n * k), k).setUsage(THREE.DynamicDrawUsage);

/** Water thrown up: tongues and drops, each a brush mark long in the way it flies, that rise, break up and fall back. */
export function spray(o: { hits: Hit[]; each: number; most: number; colour: string; smear?: number; size?: number; /** What is thrown high breaks up into mist: how long its drops last (s, for a hit of 1; longer for harder ones). */ lasts?: number }): Live {
  const g = new THREE.InstancedBufferGeometry(),
    prof: [number, number][] = [[-1, 0], [-0.88, 0.4], [-0.6, 0.75], [-0.2, 0.95], [0.2, 0.9], [0.55, 0.62], [0.82, 0.3], [1, 0]],
    pos: number[] = [],
    idx: number[] = [];
  prof.forEach(([a, w], i) => {
    pos.push(a, w, 0, a, -w, 0);
    if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i);
  });
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3));
  g.setIndex(idx);
  const A = { hit: dyn(o.most, 4), push: dyn(o.most, 4) };
  for (const [k, v] of Object.entries(A)) g.setAttribute(k, v);
  const c = lin(o.colour),
    eye = { value: new THREE.Vector3() },
    mesh = flowing(g, {
      smear: o.smear ?? 0.25,
      leafy: "vOut",
      uniforms: { eyeP: eye },
      decl: `attribute vec4 hit, push; uniform vec3 eyeP; varying float vOut; float h1(float n){ return fract(sin(n * 91.17) * 4375.85); }`,
      // push: the way and pace of what struck it, how hard, and which drop this is
      pose: `float id = push.w, hard = push.z, r1 = h1(id + 1.3), r2 = h1(id * 1.7 + 4.1), r3 = h1(id * 2.3 + 7.7), r4 = h1(id * 3.1 + 2.9), r5 = h1(id * 4.3 + 0.9), age = T - hit.w; vec2 go = push.xy; float pace = length(go); vec2 d = go / max(pace, 0.01), sd = vec2(-d.y, d.x);
        // three kinds: sheets low and broad, tongues, and drops that go highest and last longest
        float drop = step(0.45, r4), sheet = step(r4, 0.12), side = (r1 - 0.5) * 2.0, el = sheet > 0.5 ? mix(0.25, 0.7, r2) : mix(0.5, 1.4, r2), v0 = (0.8 + 3.6 * r3 * r3 + 2.0 * drop * r5) * sqrt(hard);
        vec2 out1 = normalize(sd * side * 1.2 + d * (1.1 * r5 - 0.35) + 0.001); vec3 v = vec3(out1.x * cos(el), sin(el), out1.y * cos(el)) * v0 + vec3(go.x, 0.0, go.y) * 0.28 * r3;
        // it does not all leave at once, nor from one spot
        age -= 0.26 * r5 * r5 * sqrt(hard); vec2 from = (sd * (h1(id * 5.1) - 0.5) * 0.7 + d * (h1(id * 6.7) - 0.5) * 0.9) * hard * 0.8;
        vec3 at = hit.xyz + vec3(from.x, 0.0, from.y) + v * age + vec3(blow.x, 0.0, blow.y) * 0.4 * age * age * drop - vec3(0.0, 4.9 * age * age, 0.0); vec3 vel = v - vec3(0.0, 9.8 * age, 0.0);
        float s = age < 0.0 || at.y < hit.y - 0.1 ? 0.0 : ${o.lasts ? `smoothstep(${o.lasts.toFixed(2)} * sqrt(hard) * (0.6 + 0.8 * r1), 0.0, age) *` : ""} ${(o.size ?? 1).toFixed(3)} * (drop > 0.5 ? mix(0.05, 0.014, r5) : sheet > 0.5 ? 0.125 : mix(0.105, 0.045, r5)) * pow(hard, 0.35) * (0.35 + 0.65 * smoothstep(0.0, 0.1, age)) * (1.0 - (1.0 - 0.5 * drop) * smoothstep(0.15, 0.75, age));
        vec3 l = normalize(vel + 0.8 * (vec3(r1, r2, r3) - 0.5) + 0.001), e = normalize(eyeP - at), w = normalize(cross(l, e) + 0.001); float stretch = mix(1.5 + 0.55 * length(vel), 1.1 + 0.25 * length(vel), drop), b = position.x * 1.9 + id * 9.0 + age * 5.0;
        p = at + (l * position.x * stretch + w * (position.y * (0.75 + 0.5 * sin(b * 2.3)) + 0.4 * sin(b))) * s; n = normalize(vec3(out1.x, 0.0, out1.y) * 0.55 + vec3(0.0, 0.9, 0.0) + 0.3 * e + 0.25 * w * position.y); a = hit.xyz + position * 0.2 + id; vOut = 0.8 + 0.2 * r2;`,
      tint: `{ float k = h1(push.w * 5.3 + 0.7); vColor.rgb = vec3(${[c.r, c.g, c.b].map((v) => v.toFixed(4)).join(", ")}) * mix(vec3(0.42, 0.56, 0.64), vec3(1.0), smoothstep(0.05, 0.95, k + 0.3 * position.x)); }`,
    });
  mesh.userData.unmirrored = true;
  mesh.receiveShadow = false; // (in shadow its marks turn to blue holes)
  return {
    meshes: [mesh],
    tick(t, back, e) {
      eye.value.copy(e);
      let k = 0;
      for (const h of o.hits) {
        const age = t - h.t;
        if (age < 0 || age > 1.9 * Math.sqrt(h.hard) || h.t > t) continue;
        const n = Math.round(o.each * Math.min(4, h.hard));
        for (let j = 0; j < n && k < o.most; j++, k++) {
          (A.hit.array as Float32Array).set([...h.at, h.t], k * 4);
          (A.push.array as Float32Array).set([...h.go, h.hard, j + (h.t * 17.3) % 5], k * 4);
        }
      }
      void back;
      g.instanceCount = k;
      mesh.visible = k > 0;
      A.hit.needsUpdate = A.push.needsUpdate = true;
    },
  };
}

/** Rings of foam that run out from where the water was hit, break up, and go off with it (`v`, metres a second). */
export function wakes(o: { hits: Hit[]; most: number; colour: string; v: [number, number]; life?: number }): Live {
  const g = new THREE.InstancedBufferGeometry(),
    N = 40,
    life = o.life ?? 1.7,
    pos: number[] = [],
    idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * 6.28318;
    pos.push(a, -1, 0, a, 1, 0);
    if (i) idx.push(2 * i - 2, 2 * i + 1, 2 * i - 1, 2 * i - 2, 2 * i, 2 * i + 1);
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3));
  g.setIndex(idx);
  const hit = dyn(o.most, 4),
    more = dyn(o.most, 3),
    c = lin(o.colour);
  g.setAttribute("hit", hit);
  g.setAttribute("more", more);
  const mesh = flowing(g, {
    shadow: false,
    smear: 0,
    decl: "attribute vec4 hit; attribute vec3 more;",
    pose: `float age = max(0.0, T - hit.w), u = age / ${life.toFixed(2)}, hard = more.x, id = more.y, an = position.x; float br = vn3(vec3(cos(an) * 1.7 + id, sin(an) * 1.7 + age * 0.5, id * 3.0)), r = (0.14 + 0.85 * sqrt(hard) * (1.0 - exp(-age * 1.8))) * (0.85 + 0.45 * br), th = 0.09 * sqrt(hard) * (1.0 - u) * smoothstep(0.36 + 0.3 * u, 0.7 + 0.25 * u, vn3(vec3(cos(an) * 2.6, sin(an) * 2.6, id + age * 0.7))) + 0.0;
      if (T < hit.w) th = 0.0; r += th * position.y; p = hit.xyz + vec3(cos(an) * r, 0.025 + 0.02 * more.z, sin(an) * r * 0.9) + vec3(${o.v[0].toFixed(3)}, 0.0, ${o.v[1].toFixed(3)}) * age; n = vec3(0.0, 1.0, 0.0); a = vec3(cos(an), 0.0, sin(an)) + hit.xyz;`,
    tint: `vColor.rgb = vec3(${[c.r, c.g, c.b].map((v) => v.toFixed(4)).join(", ")});`,
  });
  return {
    meshes: [mesh],
    tick(t) {
      let k = 0;
      for (const h of o.hits) {
        const age = t - h.t;
        if (age < 0 || age > life || k >= o.most - 1) continue;
        for (let j = 0; j < (h.hard > 1.4 ? 1 : 2); j++, k++) {
          (hit.array as Float32Array).set([h.at[0], h.at[1], h.at[2], h.t + 0.16 * j], k * 4);
          (more.array as Float32Array).set([h.hard * (1 - 0.4 * j), (h.t * 37.7 + j * 3.1) % 40, j], k * 3);
        }
      }
      g.instanceCount = k;
      mesh.visible = k > 0;
      hit.needsUpdate = more.needsUpdate = true;
    },
  };
}

/** Mist: soft puffs, lit or in the shade by \`light(p)\` (0 to 1), each living \`life\` seconds. */
export function mist(o: { from: { at: V3; t?: number; every?: number; size: number; rise: number; go?: [number, number]; strength: number }[]; dark: string; bright: string; light: (p: V3) => number; life: number; most?: number }): Live {
  const most = o.most ?? 900,
    g = new THREE.InstancedBufferGeometry(),
    puff = dyn(most, 4),
    look = dyn(most, 3);
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute("puff", puff);
  g.setAttribute("look", look);
  const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { ...AIR, c0: { value: lin(o.dark) }, c1: { value: lin(o.bright) } },
      vertexShader: `attribute vec4 puff; attribute vec3 look; varying vec2 q; varying vec3 l; void main(){ q = position.xy; l = look; vec4 v = viewMatrix * vec4(puff.xyz, 1.0); v.xy += position.xy * puff.w; gl_Position = projectionMatrix * v; }`,
      fragmentShader: `varying vec2 q; varying vec3 l; uniform vec3 c0, c1; ${GUST} void main(){ float n = 0.65 * vn3(vec3(q * 1.6 + l.y * 31.0, l.y * 17.0 + windT * 0.4)) + 0.35 * vn3(vec3(q * 4.0 + l.y * 11.0, l.y * 9.0 + windT * 0.6)), a = smoothstep(1.0, 0.1, length(q) + 0.85 * (n - 0.35)) * l.x; if (a < 0.004) discard; gl_FragColor = vec4(mix(c0, c1, l.z) * (0.85 + 0.25 * q.y + 0.35 * (n - 0.5)), a); }`,
    }),
    mesh = new THREE.Mesh(g, m),
    hash = (a: number, b: number) => {
      const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return s - Math.floor(s);
    };
  mesh.frustumCulled = false;
  mesh.userData.unmirrored = true;
  mesh.renderOrder = 4;
  return {
    meshes: [mesh],
    tick(t, _b, eye) {
      const [bx, bz] = AIR.blow.value.toArray(),
        all: { d: number; v: number[]; l: number[] }[] = [];
      o.from.forEach((f, i) => {
        const one = (born: number, j: number) => {
          const age = t - born,
            u = age / o.life;
          if (u < 0 || u >= 1) return;
          const r = hash(i, j),
            r2 = hash(j, i + 9),
            g2 = f.go ?? [0, 0],
            slow = 1 - Math.exp(-age * 1.6),
            p: V3 = [f.at[0] + (r - 0.5) * f.size + g2[0] * 0.4 * slow + bx * (0.7 * age + 0.3 * age * age), f.at[1] + f.rise * slow * (0.5 + r2), f.at[2] + (r2 - 0.5) * f.size + g2[1] * 0.4 * slow + bz * (0.7 * age + 0.3 * age * age)],
            d = Math.hypot(p[0] - eye.x, p[1] - eye.y, p[2] - eye.z);
          if (d < 3) return;
          all.push({ d, v: [...p, f.size * (0.45 + 1.1 * Math.sqrt(u)) * (0.7 + 0.6 * r)], l: [f.strength * Math.min(1, u * 7) * (1 - u) ** 1.3 * clamp((d - 3) / 5), r, o.light(p)] });
        };
        if (f.t !== undefined) return one(f.t, 0);
        const every = f.every ?? 0.3,
          off = hash(i, 3) * every;
        for (let j = Math.ceil((t - o.life - off) / every); j * every + off <= t; j++) one(j * every + off, j);
      });
      all.sort((a, b) => b.d - a.d);
      let k = 0;
      for (const a of all.slice(-most)) (puff.array as Float32Array).set(a.v, k * 4), (look.array as Float32Array).set(a.l, k++ * 3);
      g.instanceCount = k;
      mesh.visible = k > 0;
      puff.needsUpdate = look.needsUpdate = true;
    },
  };
}

/** A fall: strands of water that come over an edge and down, each in long pulses. \`top\` and \`foot\` are its middle; \`wide\` across, along \`along\`. */
export function fall(o: { top: V3; foot: V3; wide: number; along: [number, number]; strands: number; colour: string; deep: string; seed: number; out?: number; /** Brighter than its colours, for water that has no sun on its face (1). */ lift?: number; /** No shadow falls on it: where one would cut it in two. */ even?: boolean }): Live {
  const U = 3,
    V = 30,
    g = new THREE.InstancedBufferGeometry(),
    pos: number[] = [],
    idx: number[] = [],
    R = rng(o.seed),
    H = o.top[1] - o.foot[1],
    v0 = Math.sqrt(19.6 * H),
    [c, d] = [lin(o.colour), lin(o.deep)];
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) pos.push(i / U - 0.5, j / V, 0);
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) idx.push(j * (U + 1) + i, j * (U + 1) + i + 1, (j + 1) * (U + 1) + i + 1, j * (U + 1) + i, (j + 1) * (U + 1) + i + 1, (j + 1) * (U + 1) + i);
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3));
  g.setIndex(idx);
  g.setAttribute("strand", new THREE.InstancedBufferAttribute(Float32Array.from(Array.from({ length: o.strands }, (_, i) => [(i + 0.5 + 0.8 * (R() - 0.5)) / o.strands - 0.5, R(), R(), R()]).flat()), 4));
  g.instanceCount = o.strands;
  const V3s = (v: V3) => `vec3(${v.map((x) => x.toFixed(3)).join(", ")})`,
    mesh = flowing(g, {
      shadow: false,
      decl: "attribute vec4 strand;",
      pose: `float s = position.y, sw = ${(o.wide / o.strands).toFixed(3)}, t0 = sqrt(s); vec3 al = vec3(${o.along[0].toFixed(3)}, 0.0, ${o.along[1].toFixed(3)}), ou = vec3(-al.z, 0.0, al.x);
        float w = sw * (1.1 + 1.1 * strand.y) * (0.8 + 0.9 * s), puls = vn3(vec3(strand.z * 40.0, s * 5.0 - T * 1.3, 2.0));
        p = mix(${V3s(o.top)}, ${V3s(o.foot)}, vec3(t0, s, t0)) + al * (strand.x * ${o.wide.toFixed(2)} * (1.0 + 0.22 * s) + position.x * w * (0.75 + 0.6 * puls)) + ou * (${(o.out ?? 1.2).toFixed(2)} * t0 * (0.6 + 0.8 * strand.y) + 0.5 * (puls - 0.5) * s); p.y += 0.25 * sin(strand.z * 20.0) * (1.0 - s);
        n = normalize(ou + al * (position.x * 1.2 + 0.6 * (strand.w - 0.5)) + vec3(0.0, 0.35, 0.0)); a = p - vec3(0.0, -${(v0 * 0.5).toFixed(2)} * T, 0.0);`,
      tint: `{ float s = position.y, k = vn3(vec3(strand.z * 40.0 + position.x * 1.5, s * 9.0 - T0 * 2.6, 6.0)) * 0.6 + 0.4 * vn3(vec3(strand.w * 40.0 + position.x * 3.0, s * 24.0 - T0 * 6.0, 9.0)); vColor.rgb = mix(vec3(${[d.r, d.g, d.b].map((v) => v.toFixed(4)).join(", ")}), vec3(${[c.r, c.g, c.b].map((v) => v.toFixed(4)).join(", ")}), smoothstep(0.18, 0.6, k + 0.35 * s))${o.lift ? ` * ${o.lift.toFixed(2)}` : ""}; }`.replaceAll("T0", "windT"),
    });
  void lerp;
  if (o.even) mesh.receiveShadow = false;
  return { meshes: [mesh] };
}

/** Water that runs off something and falls: each drop leaves from a place at a moment, as fast as that went (`v`), and goes in at `floor`. */
export function drops(o: { from: { p: V3; t: number; v?: V3 }[]; size: number; colour: string; floor?: number }): Live {
  const g = new THREE.InstancedBufferGeometry(), c = lin(o.colour);
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 0, -1, 0, 1, 0, 0, 0, 1, 0], 3)), g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3)), g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute("from", new THREE.InstancedBufferAttribute(Float32Array.from(o.from.flatMap((d) => [...d.p, d.t])), 4)), g.setAttribute("off", new THREE.InstancedBufferAttribute(Float32Array.from(o.from.flatMap((d) => d.v ?? [0, 0, 0])), 3)), (g.instanceCount = o.from.length);
  const mesh = flowing(g, {
    leafy: "0.9", shadow: false, smear: 0.2, uniforms: { eyeAt: EYE }, decl: "attribute vec4 from; attribute vec3 off; uniform vec3 eyeAt;",
    pose: `float age = T - from.w, h = fract(from.x * 7.3 + from.z * 3.1 + from.w * 5.7); vec3 c = from.xyz + off * age - vec3(0.0, 4.9 * age * age, 0.0), l = off - vec3(0.0, 9.8 * age, 0.0), e = normalize(eyeAt - c), u = normalize(l + vec3(0.0, -0.01, 0.0)), r = normalize(cross(u, e) + 1e-4); float s = age < 0.0 || c.y < ${(o.floor ?? 0).toFixed(3)} ? 0.0 : ${o.size.toFixed(3)} * (0.5 + h);
      p = c + r * position.x * s + u * position.y * s * (1.8 + 0.45 * length(l)); n = normalize(e + vec3(0.0, 0.6, 0.0)); a = position + h * 9.0;`,
    tint: `vColor.rgb = vec3(${[c.r, c.g, c.b].map((v) => v.toFixed(4)).join(", ")});`,
  });
  mesh.userData.unmirrored = true, (mesh.receiveShadow = false);
  return { meshes: [mesh] };
}
