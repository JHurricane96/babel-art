// The open sea (scenes/coast.ts). Its surface is a sum of long waves that really go somewhere: each point of the water goes round in its own small circle, so crests are drawn up sharp and troughs lie long; the waves come in sets. Where a
// crest folds over there is foam, which stays behind it on the water and thins out in lace; against rock it surges up and falls back white. Low sun shines through the tops of the waves. The same sum is there for the scene to ask
// (`at`): so spray bursts from a rock when a crest gets there, and a thing that floats lies on the water.
import * as THREE from "three";
import { clamp, type V3 } from "../models/mesh";
import { flowing, type Live } from "./flow";
import { lin } from "./stage";
import { AIR } from "./wind";

/** A train of waves: which way it goes (degrees, 0 toward -z, 90 toward +x), from crest to crest (m), half its height (m), and where it is at the start (turns). */
export interface Train { to: number; long: number; high: number; at?: number }
export interface Sea {
  level: number;
  trains: Train[];
  /** How sharp the crests are (0 to 1). */
  sharp?: number;
  /** How far a place is from the nearest rock that stands out of the water (m; 0 at it), and how much sun reaches it (0 to 1). Both are looked up once, over `area` (x0, z0, x1, z1). */
  rock?: (x: number, z: number) => number;
  lit?: (x: number, z: number) => number;
  area: [number, number, number, number];
  /** Where it is looked at from, which way (degrees), how wide (half, degrees), from how near to how far (m). */
  from: V3; facing: number; half: number; reach: [number, number];
  colours: { deep: string; body: string; glow: string; foam: string; skyLow: string; skyHigh: string };
  sun: { az: number; el: number; color: string; power: number };
  ambient: { color: string; power: number };
  /** Something heavy went in: rings that run out, and white water (`wide`, m). */
  struck?: { at: [number, number]; t: number; hard: number; wide: number }[];
  /** How rough the wind makes it (0 to 1). */
  chop?: number;
}
const G9 = 9.81, TAU = Math.PI * 2, rad = Math.PI / 180;
/** How far a train is out of step at a place: so that its crests wander and break off (radians). */
const astray = (x: number, z: number, i: number) => 1.25 * Math.sin(x * 0.0171 + z * 0.0113 + i * 1.9) + 0.95 * Math.sin(z * 0.0237 - x * 0.0129 + i * 3.1) + 0.6 * Math.sin(x * 0.041 + z * 0.029 + i * 5.3);
const worked = (o: Sea) => o.trains.map((w) => { const k = TAU / w.long, d = [Math.sin(w.to * rad), -Math.cos(w.to * rad)]; return { d, k, w: Math.sqrt(G9 * k), a: w.high, ph: (w.at ?? 0) * TAU, q: Math.min(0.92, (o.sharp ?? 0.7)) / (k * w.high * o.trains.length + 1e-6) > 1 ? 1 : 0 }; });
/** The water at a place (as it lies, not as it is made): its height, and how fast it rises (m/s). */
export function height(o: Sea) {
  const W = worked(o), S = o.sharp ?? 0.7, set = (x: number, z: number, t: number) => { let y = 0, dx = 0, dz = 0, v = 0; for (const [i, w] of W.entries()) { const f = w.k * (w.d[0] * x + w.d[1] * z) - w.w * t + w.ph + astray(x, z, i); y += w.a * Math.cos(f), (v += w.a * w.w * Math.sin(f)); dx -= S * w.a * w.d[0] * Math.sin(f), (dz -= S * w.a * w.d[1] * Math.sin(f)); } return { y, dx, dz, v }; };
  return (x: number, z: number, t: number): { y: number; v: number } => { let qx = x, qz = z; for (let i = 0; i < 3; i++) { const s = set(qx, qz, t); (qx = x - s.dx), (qz = z - s.dz); } const s = set(qx, qz, t); return { y: o.level + s.y, v: s.v }; };
}
/** When crests higher than `over` (m above the level) reach a place, and how high they are. */
export const crests = (o: Sea, x: number, z: number, from: number, to: number, over: number) => { const h = height(o), out: { t: number; high: number }[] = []; let a = h(x, z, from - 0.1).y, b = h(x, z, from).y; for (let t = from + 0.05; t < to; t += 0.05) { const c = h(x, z, t).y; if (b >= a && b > c && b - o.level > over) out.push({ t: t - 0.05, high: b - o.level }); (a = b), (b = c); } return out; };

/** How far every place is from what stands out of the water (m), looked up in a grid: for `rock`. */
export function shoreOf(inside: (x: number, z: number) => boolean, [x0, z0, x1, z1]: Sea["area"], n = 420) {
  const sx = (x1 - x0) / n, sz = (z1 - z0) / n, D = new Float32Array(n * n).fill(1e6), at = (i: number, j: number) => D[j * n + i], step = (i: number, j: number, a: number, b: number, c: number) => { if (a >= 0 && b >= 0 && a < n && b < n) D[j * n + i] = Math.min(at(i, j), at(a, b) + c); }, dg = Math.hypot(sx, sz);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (inside(x0 + (i + 0.5) * sx, z0 + (j + 0.5) * sz)) D[j * n + i] = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) step(i, j, i - 1, j, sx), step(i, j, i, j - 1, sz), step(i, j, i - 1, j - 1, dg), step(i, j, i + 1, j - 1, dg);
  for (let j = n - 1; j >= 0; j--) for (let i = n - 1; i >= 0; i--) step(i, j, i + 1, j, sx), step(i, j, i, j + 1, sz), step(i, j, i + 1, j + 1, dg), step(i, j, i - 1, j + 1, dg);
  return (x: number, z: number) => { const i = Math.floor((x - x0) / sx), j = Math.floor((z - z0) / sz); return i < 0 || j < 0 || i >= n || j >= n ? 60 : at(i, j); };
}

const V = (a: number[]) => a.map((v) => v.toFixed(5)).join(", ");
export function sea(o: Sea): Live {
  // ---- The mesh: rows from near to far, each as far from the last as it is deep in the picture
  const ROWS = 460, COLS = 420, pos: number[] = [], idx: number[] = [], [r0, r1] = o.reach;
  for (let i = 0; i < ROWS; i++) { const r = r0 * (r1 / r0) ** ((i / (ROWS - 1)) ** 1.0); for (let j = 0; j < COLS; j++) { const a = (o.facing + ((j / (COLS - 1)) * 2 - 1) * o.half) * rad; pos.push(o.from[0] + r * Math.sin(a), o.level, o.from[2] - r * Math.cos(a)); } }
  for (let i = 1; i < ROWS; i++) for (let j = 1; j < COLS; j++) { const p = i * COLS + j; idx.push(p - COLS - 1, p - COLS, p - 1, p - COLS, p, p - 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3)), g.setIndex(idx);
  // what is looked up: how near the rock is, and the sun
  const M = 384, [x0, z0, x1, z1] = o.area, map = new Float32Array(M * M * 4);
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const x = x0 + ((i + 0.5) / M) * (x1 - x0), z = z0 + ((j + 0.5) / M) * (z1 - z0); map.set([Math.min(60, o.rock?.(x, z) ?? 60), clamp(o.lit?.(x, z) ?? 1), 0, 1], (j * M + i) * 4); }
  const tex = new THREE.DataTexture(map, M, M, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter, (tex.needsUpdate = true);
  const W = worked(o), n = W.length, S = o.sharp ?? 0.7, struck = o.struck ?? [], uniforms = { shoreT: { value: tex }, hits: { value: Array.from({ length: Math.max(1, struck.length) }, (_, i) => (struck[i] ? new THREE.Vector4(...struck[i].at, struck[i].t, struck[i].hard) : new THREE.Vector4(0, 0, 1e6, 0))) }, wides: { value: Array.from({ length: Math.max(1, struck.length) }, (_, i) => struck[i]?.wide ?? 1) } },
    decl = `uniform sampler2D shoreT; uniform vec4 hits[${Math.max(1, struck.length)}]; uniform float wides[${Math.max(1, struck.length)}];
      const vec4 WA[${n}] = vec4[${n}](${W.map((w) => `vec4(${V([w.d[0] * w.k, w.d[1] * w.k, w.w, w.ph])})`).join(", ")}); const float WH[${n}] = float[${n}](${W.map((w) => w.a.toFixed(4)).join(", ")});
      vec2 shoreAt(vec2 q){ vec2 u = (q - vec2(${V([x0, z0])})) / vec2(${V([x1 - x0, z1 - z0])}); return u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0 ? vec2(60.0, 1.0) : textureLod(shoreT, u, 0.0).xy; }
      // the waves at a moment: where the water that belongs at q is, the slope there, and how far the surface is folded (under 0: it breaks)
      void rolled(vec2 q, float T, float cell, out vec3 d, out vec3 n, out float J){ d = vec3(0.0); vec2 sl = vec2(0.0); float jx = 0.0, sy = 0.0; for (int i = 0; i < ${n}; i++) { vec4 w = WA[i]; float k = length(w.xy), a = WH[i] * smoothstep(0.55, 0.2, cell * k / 6.2832), fi = float(i), f = dot(w.xy, q) - w.z * T + w.w + 1.25 * sin(q.x * 0.0171 + q.y * 0.0113 + fi * 1.9) + 0.95 * sin(q.y * 0.0237 - q.x * 0.0129 + fi * 3.1) + 0.6 * sin(q.x * 0.041 + q.y * 0.029 + fi * 5.3), c = cos(f), s = sin(f); vec2 e = w.xy / k;
          d.y += a * c; d.xz -= ${S.toFixed(3)} * a * s * e; sl -= a * s * w.xy; jx += ${S.toFixed(3)} * a * k * c; } n = normalize(vec3(-sl.x, 1.0 - jx * 0.5, -sl.y)); J = 1.0 - jx; }
      // the rings of what went in: a crown that goes up and a swell that runs out
      float ringsAt(vec2 q, float T, out float white){ float y = 0.0; white = 0.0; for (int i = 0; i < ${Math.max(1, struck.length)}; i++) { float age = T - hits[i].z; if (age < 0.0 || age > 14.0) continue; float r = length(q - hits[i].xy), R = wides[i] * 0.4 + 5.2 * age, w = (r - R) / (2.4 + 0.5 * age); y += hits[i].w * exp(-w * w) * cos(w * 2.6) * exp(-0.3 * age) * smoothstep(0.0, 0.5, age) * smoothstep(0.0, 3.0, r); y -= hits[i].w * 1.2 * exp(-r * r / (wides[i] * wides[i] * 0.3)) * sin(min(age * 1.7, 6.2832)) * exp(-0.6 * age);
          white = max(white, smoothstep(wides[i] * (0.5 + 0.32 * sqrt(age)) + 2.0, wides[i] * 0.2, r) * exp(-0.13 * age) * smoothstep(0.0, 0.25, age)); } return y; }`,
    pose = `vec2 q = position.xz; float far = length(q - vec2(${V([o.from[0], o.from[2]])})), cell = far * ${(Math.log(r1 / r0) / (ROWS - 1)).toFixed(5)}; vec3 d; float J, wh; rolled(q, T, cell, d, n, J); vec2 sh = shoreAt(q); p = position + d * vec3(smoothstep(0.0, 14.0, sh.x), 1.0, smoothstep(0.0, 14.0, sh.x));
      // against the rock it surges up
      p.y += max(0.0, d.y) * 0.5 * smoothstep(9.0, 0.0, sh.x) + ringsAt(q, T, wh); a = position;`,
    // (made as other things that move are, for the brushes; then given a skin of its own)
    mesh = flowing(g, { decl, pose, shadow: false, uniforms, open: true }),
    c = o.colours, sd = [Math.sin(o.sun.az * rad) * Math.cos(o.sun.el * rad), Math.sin(o.sun.el * rad), -Math.cos(o.sun.az * rad) * Math.cos(o.sun.el * rad)], amb = lin(o.ambient.color).multiplyScalar(o.ambient.power / Math.PI), sun = lin(o.sun.color).multiplyScalar(o.sun.power / Math.PI),
    head = (mesh.userData.facing as THREE.ShaderMaterial).vertexShader.split("varying vec3 vn;")[0];
  (mesh as unknown as THREE.Mesh<THREE.BufferGeometry, THREE.Material>).material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...AIR, ...uniforms, deep: { value: lin(c.deep) }, bodyC: { value: lin(c.body) }, glowC: { value: lin(c.glow) }, foamC: { value: lin(c.foam) }, low: { value: lin(c.skyLow) }, high: { value: lin(c.skyHigh) }, sd: { value: new THREE.Vector3(...sd) }, amb: { value: amb }, sunC: { value: sun } },
    vertexShader: `${head} varying vec3 vP, vN; varying vec2 vQ, vShore; varying float vJ, vOld, vUp, vWhite, vCell; void main(){ vec3 p, n, a; pose(false, p, n, a); vP = p; vN = n; vQ = position.xz; float far = length(vQ - vec2(${V([o.from[0], o.from[2]])})); vCell = far * ${(Math.log(r1 / r0) / (ROWS - 1)).toFixed(5)}; vec3 d, m; float J; rolled(vQ, windT, vCell, d, m, J); vJ = J; vUp = d.y;
      // the foam a crest left behind it, a moment ago and longer ago
      vOld = 0.0; for (int i = 1; i < 6; i++) { float s = float(i) * 0.55; rolled(vQ, windT - s, vCell, d, m, J); vOld = max(vOld, smoothstep(0.42, 0.12, J) * exp(-0.36 * s)); }
      vShore = shoreAt(vQ); ringsAt(vQ, windT, vWhite); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec3 vP, vN; varying vec2 vQ, vShore; varying float vJ, vOld, vUp, vWhite, vCell; uniform vec3 deep, bodyC, glowC, foamC, low, high, sd, amb, sunC; uniform float windT; uniform vec2 blow; uniform highp sampler3D rough;
      float vn3(vec3 p){ vec3 i = floor(p), f = p - i; return texture(rough, (i + f*f*(3.0-2.0*f) + 0.5) / 64.0).r; }
      void main(){ vec3 v = vP - cameraPosition; float L = length(v); v /= L; float fine = exp(-L * 0.006), dim = exp(-L * 0.0016);
        // the wind's own small waves, across the big ones: only a slope
        vec2 q = vQ - blow * windT * 1.1, s2 = vec2(vn3(vec3(q * vec2(0.55, 0.9), windT * 0.5)) - vn3(vec3(q * vec2(0.55, 0.9) + vec2(0.45, 0.0), windT * 0.5)), vn3(vec3(q * vec2(0.55, 0.9), windT * 0.5)) - vn3(vec3(q * vec2(0.55, 0.9) + vec2(0.0, 0.45), windT * 0.5))) * 0.62 + fine * vec2(vn3(vec3(q * 2.3, windT * 1.1)) - vn3(vec3(q * 2.3 + vec2(0.4, 0.0), windT * 1.1)), vn3(vec3(q * 2.3 + 7.0, windT * 1.1)) - vn3(vec3(q * 2.3 + vec2(7.0, 7.4), windT * 1.1))) * 0.6;
        vec3 n = normalize(vN + vec3(s2.x, 0.0, s2.y) * ${(1.1 * (o.chop ?? 0.6)).toFixed(3)} * dim); if (dot(n, v) > 0.0) n = normalize(n - v * dot(n, v) * 1.05);
        float lit = vShore.y, up = clamp(vUp * 0.32 + 0.45, 0.0, 1.4), fr = 0.03 + 0.97 * pow(1.0 - max(dot(-v, n), 0.0), 5.0); fr = min(fr, 0.72);
        vec3 r = reflect(v, n); r.y = abs(r.y); vec3 sky = mix(low, high, pow(clamp(r.y, 0.0, 1.0), 0.55));
        // light that has come down into it and up again, and light that comes straight through the top of a wave from behind
        float through1 = pow(max(dot(normalize(vec3(v.x, 0.0, v.z)), normalize(vec3(sd.x, 0.0, sd.z))), 0.0), 2.0) * smoothstep(0.35, 1.15, up) * smoothstep(0.98, 0.55, n.y + 0.02) ;
        vec3 body = mix(deep, bodyC, clamp(0.2 + 0.55 * up, 0.0, 1.0)) * (amb * 1.5 + sunC * lit * max(dot(n, sd), 0.0) * 0.8 + sunC * 0.12 * lit) + glowC * sunC * lit * (0.75 * through1 + 0.1 * smoothstep(0.5, 1.2, up));
        vec3 col = mix(body, sky, fr); float gl = pow(max(dot(reflect(v, n), sd), 0.0), 90.0); col += sunC * lit * gl * 2.6;
        // foam: at the fold, in lace behind it, along the rock, and where something fell
        vec2 f = vQ; float lace = abs(vn3(vec3(f * 0.32 + 1.6 * vn3(vec3(f * 0.17, 3.0)), windT * 0.05)) - 0.5) + 0.55 * abs(vn3(vec3(f * 0.85, windT * 0.07 + 5.0)) - 0.5) + 0.3 * fine * abs(vn3(vec3(f * 2.4, windT * 0.1 + 9.0)) - 0.5), patchy = 0.55 + 0.9 * vn3(vec3(f * 0.045, 11.0 + windT * 0.02));
        float now = smoothstep(0.34, 0.02, vJ) * patchy, old = vOld * patchy, surge = smoothstep(0.0, 1.0, 0.5 + 0.35 * vUp), rockF = smoothstep(2.2 + 6.0 * surge, 0.0, vShore.x + 3.6 * (vn3(vec3(f * 0.3, windT * 0.2)) - 0.5)), k = clamp(max(now, max(old, max(rockF * (0.42 + 0.42 * surge), 0.92 * vWhite))), 0.0, 1.0);
        float foam = smoothstep(0.0, 0.2, k * 0.6 - lace * (1.2 - 0.6 * k)); foam = max(foam, smoothstep(0.9, 1.12, k + 0.26 * vn3(vec3(f * 0.9, windT * 0.5))));
        // (streaks the wind draws out)
        vec2 w2 = vec2(dot(f, blow), dot(f, vec2(-blow.y, blow.x))); foam = max(foam, 0.3 * smoothstep(0.68, 0.86, vn3(vec3(w2.x * 0.05 + 0.6 * vn3(vec3(f * 0.06, 4.0)), w2.y * 0.42 + 1.4 * vn3(vec3(f * 0.05, 8.0)), windT * 0.06))) * smoothstep(0.35, 0.75, patchy) * dim * smoothstep(45.0, 120.0, L) * (0.4 + 0.6 * vn3(vec3(f * 0.7, 21.0)))); // (near us they would lie on it like beams)
        // (it lies in heaps, with the sea's green showing where it is thin)
        float heap = vn3(vec3(f * 0.55, windT * 0.25 + 2.0)) * 0.6 + 0.4 * vn3(vec3(f * 1.7, windT * 0.4)); vec3 white = foamC * (amb * mix(1.1, 2.1, heap) + sunC * lit * (0.3 + 0.75 * max(dot(n, sd), 0.0)) * mix(0.45, 1.2, heap)); white = mix(white, body * 1.6 + glowC * amb * 0.5, 0.45 * smoothstep(0.55, 0.3, heap) * smoothstep(1.1, 0.5, k));
        col = mix(col, white, foam * 0.94); gl_FragColor = vec4(col, 1.0); }`,
  });
  mesh.receiveShadow = false;
  return { meshes: [mesh] };
}
