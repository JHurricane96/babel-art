// Sand (scenes/dunes.ts): dunes with a sharp crest along a line, what the wind draws on them, and the sand it blows off them.
import * as THREE from "three";
import { clamp, lerp, type V3 } from "../models/mesh";
import { lin } from "./stage";
import type { Live } from "./flow";
import { AIR, VN3 } from "./wind";

/** A dune along a line (x, z, how high its crest is, metres): on its right it falls as steeply as sand can lie, on its left it goes down in a long slope. */
export interface Ridge { line: [number, number, number][]; /** Its slopes: on its left (0.3) and on its right (0.6), rise over run. */ left?: number; right?: number; /** How far out they flatten (m). */ foot?: number; arms?: boolean }
export function ridge(o: Ridge) {
  // the line, made fine
  const L = o.line, pts: [number, number, number, number, number][] = [];
  for (let i = 0; i < L.length - 1; i++) { const a = L[Math.max(0, i - 1)], b = L[i], c = L[i + 1], d = L[Math.min(L.length - 1, i + 2)], n = Math.max(4, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 5)); for (let k = 0; k < n; k++) { const t = k / n, f = (j: number) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); pts.push([f(0), f(1), f(2), 0, 0]); } }
  pts.push([...L[L.length - 1], 0, 0]);
  let s = 0; for (let i = 0; i < pts.length; i++) { const q = pts[Math.min(pts.length - 1, i + 1)], p = pts[Math.max(0, i - 1)]; if (i) s += Math.hypot(pts[i][0] - p[0], pts[i][1] - p[1]); pts[i][3] = s; pts[i][4] = Math.atan2(q[1] - p[1], q[0] - p[0]); }
  const lo = o.left ?? 0.3, hi = o.right ?? 0.6, foot = o.foot ?? 90, down = (d: number, k: number) => { const x = d / foot; return k * foot * (x < 1 ? x - 0.36 * x * x : 0.64 + 0.28 * (1 - Math.exp(-(x - 1) / 0.6))); };
  const near = (x: number, z: number) => { let b = 1e18, at = 0; for (let i = 0; i < pts.length; i++) { const e = (pts[i][0] - x) ** 2 + (pts[i][1] - z) ** 2; if (e < b) (b = e), (at = i); }
    // (then the nearest place on the two pieces of the line that meet there)
    let e = 1e18, r = { s: 0, d: 0, h: 0 }; for (let i = Math.max(0, at - 1); i <= Math.min(pts.length - 2, at); i++) { const p = pts[i], q = pts[i + 1], ux = q[0] - p[0], uz = q[1] - p[1], w = clamp(((x - p[0]) * ux + (z - p[1]) * uz) / (ux * ux + uz * uz + 1e-9)), dx = x - p[0] - ux * w, dz = z - p[1] - uz * w, g = dx * dx + dz * dz; if (g < e) (e = g), (r = { s: p[3] + (q[3] - p[3]) * w, d: Math.sqrt(g) * (dz * ux - dx * uz < 0 ? -1 : 1), h: p[2] + (q[2] - p[2]) * w }); } return r; };
  // Where the line bends, two parts of it may be equally near, one higher than the other: then the higher land goes on over the lower (`arms`: slower, no step in the hollow of a bend).
  const all = (x: number, z: number) => { let h = -1e9; for (let i = 0; i < pts.length; i += 2) { const p = pts[i], dx = x - p[0], dz = z - p[1], a = p[4], v = p[2] - down(Math.hypot(dx, dz), dz * Math.cos(a) - dx * Math.sin(a) > 0 ? hi : lo); if (v > h) h = v; } return h; };
  return { long: s, near, y: (x: number, z: number) => { const n = near(x, z), h = n.h - down(Math.abs(n.d), n.d > 0 ? hi : lo); return o.arms && Math.abs(n.d) > 6 ? Math.max(h, all(x, z)) : h; },
    /** Where the crest is, so far along it, and which way it goes. */
    at: (s: number): { p: V3; go: [number, number] } => { let i = 0; while (i < pts.length - 2 && pts[i + 1][3] < s) i++; const a = pts[i], b = pts[i + 1], w = clamp((s - a[3]) / (b[3] - a[3])); return { p: [a[0] + (b[0] - a[0]) * w, a[2] + (b[2] - a[2]) * w, a[1] + (b[1] - a[1]) * w], go: [Math.cos(a[4]), Math.sin(a[4])] }; } };
}

/** A great dune with arms (a star dune): ridges that come down from its peaks, each with a sharp crest. Kept on a grid of `step` metres (it is asked for hundreds of thousands of times), so its crests are sharp only from some 50 m off. */
export function star(arms: [number, number, number][][], o: { slope?: number; foot?: number; step?: number } = {}) {
  const k = o.slope ?? 0.6, foot = o.foot ?? 200, st = o.step ?? 2.5, P = arms.flatMap((line) => { const r = ridge({ line }), n = Math.ceil(r.long / 4); return Array.from({ length: n + 1 }, (_, i) => r.at((i / n) * r.long).p); }), kept = new Map<number, number>();
  const exact = (x: number, z: number) => { let h = -1e9; for (const p of P) { const d = Math.hypot(p[0] - x, p[2] - z), v = p[1] - k * d * (1 - 0.16 * Math.min(1, d / foot)); if (v > h) h = v; } return h; };
  const cell = (i: number, j: number) => { const q = (i + 4000) * 8000 + j + 4000; let h = kept.get(q); if (h === undefined) kept.set(q, (h = exact(i * st, j * st))); return h; };
  return (x: number, z: number) => { const i = Math.floor(x / st), j = Math.floor(z / st), a = x / st - i, b = z / st - j; return lerp(lerp(cell(i, j), cell(i + 1, j), a), lerp(cell(i, j + 1), cell(i + 1, j + 1), a), b); };
}

/** What the wind draws on sand (`ground.paint`): ripples across it, that fork and bend, on slopes that are not too steep; on the steep ones the marks of sand that has run down. `dark`: the heavy grains, that lie in the hollows. */
export const drawn = (o: { wind: [number, number]; dark: string; light: string; deep?: number }) => {
  const l = Math.hypot(...o.wind), w = [o.wind[0] / l, o.wind[1] / l].map((v) => v.toFixed(4));
  return {
    uniforms: { darkS: { value: lin(o.dark) }, lightS: { value: lin(o.light) } },
    decl: `uniform vec3 darkS, lightS;
      float wave(float f){ f = fract(f); return f < 0.68 ? smoothstep(0.0, 0.68, f) : 1.0 - smoothstep(0.68, 1.0, f); }
      float ripple(vec2 p, float L){ vec2 w = vec2(${w[0]}, ${w[1]}), a = vec2(-w.y, w.x); float u = dot(p, w), v = dot(p, a); return wave(u / L + 0.9 * vn(vec2(u * 0.16, v * 0.09) / L * 0.9) + 0.35 * vn(vec2(u * 0.5, v * 0.3) / L + 7.0) + 1.3 * vn(p * 0.05 + 3.0)); }
      float flat1(vec3 N){ return 1.0 - smoothstep(0.42, 0.58, length(N.xz) / max(N.y, 0.2)); }
      vec3 marks(vec3 P, vec3 N, float D){ float k = flat1(N), here = 0.35 + 0.65 * smoothstep(0.3, 0.62, vn(P.xz * 0.045 + 5.0)); return vec3(k * here * (1.0 - smoothstep(14.0, 60.0, D)), k * here * smoothstep(12.0, 40.0, D) * (1.0 - smoothstep(90.0, 260.0, D)), (1.0 - k) * (0.35 + 0.65 * smoothstep(20.0, 60.0, D)) * (1.0 - smoothstep(60.0, 260.0, D))); }`,
    bump: `{ vec3 m = marks(P, N, D); float e1 = 0.05, e2 = 0.4; vec2 p = P.xz; vec3 g = vec3(0.0);
      if (m.x > 0.01) { float h = ripple(p, 0.62); g.xz += m.x * ${(0.032 * (o.deep ?? 1)).toFixed(3)} * vec2(ripple(p + vec2(e1, 0.0), 0.62) - h, ripple(p + vec2(0.0, e1), 0.62) - h) / e1; }
      if (m.y > 0.01) { float h = ripple(p + 40.0, 4.4); g.xz += m.y * ${(0.13 * (o.deep ?? 1)).toFixed(3)} * vec2(ripple(p + 40.0 + vec2(e2, 0.0), 4.4) - h, ripple(p + 40.0 + vec2(0.0, e2), 4.4) - h) / e2; }
      if (m.z > 0.01) { vec2 dn = normalize(N.xz + 1e-4), ac = vec2(-dn.y, dn.x); float a = dot(p, ac), b = dot(p, dn); g.xz += ac * m.z * 0.2 * (vn(vec2(a * 0.55 + 0.25, b * 0.035)) - vn(vec2(a * 0.55 - 0.25, b * 0.035))); }
      N = normalize(N - g); }`,
    colour: `{ vec3 m = marks(P, N, D); float t = 0.0; if (m.x > 0.01) t += 0.55 * m.x * (0.5 - ripple(P.xz, 0.62)); if (m.y > 0.01) t += 0.5 * m.y * (0.5 - ripple(P.xz + 40.0, 4.4));
      if (m.z > 0.01) { vec2 dn = normalize(N.xz + 1e-4); t += m.z * 0.6 * (vn(vec2(dot(P.xz, vec2(-dn.y, dn.x)) * 0.42, dot(P.xz, dn) * 0.03)) - 0.5); }
      c = t > 0.0 ? mix(c, c * darkS, min(1.0, t * 1.5)) : mix(c, c * lightS, min(1.0, -t * 1.5)); }`,
  };
};

/** Sand that streams off a crest: thin sheets that go out from it on the wind, in streaks, and thin away. `crest`: points along it, closely. `power` by the point. */
export function streaming(o: { crest: V3[]; go: V3; long: number; rise: number; light: string; shade: string; sun: V3; power?: (i: number) => number; sheets?: number; seed?: number }): Live {
  const n = o.crest.length, V = 18, K = o.sheets ?? 3, g = new THREE.BufferGeometry(), pos: number[] = [], from: number[] = [], idx: number[] = [], pw: number[] = [];
  let s = 0;
  for (let k = 0; k < K; k++) { s = 0; for (let i = 0; i < n; i++) { if (i) s += Math.hypot(...o.crest[i].map((v, j) => v - o.crest[i - 1][j])); for (let j = 0; j <= V; j++) pos.push(s, j / V, k + (o.seed ?? 0) * 7.3), from.push(...o.crest[i]), pw.push(o.power?.(i) ?? 1); } const b = k * n * (V + 1); for (let i = 0; i < n - 1; i++) for (let j = 0; j < V; j++) { const a = b + i * (V + 1) + j; idx.push(a, a + V + 1, a + V + 2, a, a + V + 2, a + 1); } }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), g.setAttribute("root", new THREE.Float32BufferAttribute(from, 3)), g.setAttribute("pw", new THREE.Float32BufferAttribute(pw, 1)), g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...AIR, go: { value: new THREE.Vector3(...o.go) }, sd: { value: new THREE.Vector3(...o.sun).normalize() }, hot: { value: lin(o.light) }, cool: { value: lin(o.shade) } },
    vertexShader: `attribute vec3 root; attribute float pw; uniform float windT; uniform vec3 go; varying vec3 q, w; varying float p1; ${VN3}
      void main(){ q = position; p1 = pw; float s = q.x, v = q.y, k = q.z, L = ${o.long.toFixed(2)} * (0.35 + 1.1 * vn3(vec3(s * 0.045, k * 3.1, windT * 0.1))), up = ${o.rise.toFixed(2)} * (0.3 + 1.2 * vn3(vec3(s * 0.06 + 9.0, k * 5.0, windT * 0.16)));
        w = root + go * L * v + vec3(0.0, 1.0, 0.0) * (0.05 + up * (sqrt(v) * 0.75 - 0.35 * v * v) * (0.5 + 0.4 * k)) + vec3(-go.z, 0.0, go.x) * 2.5 * v * (vn3(vec3(s * 0.12, v * 2.0 - windT * 0.7, k)) - 0.5); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: `uniform float windT; uniform vec3 sd, hot, cool; varying vec3 q, w; varying float p1; ${VN3}
      void main(){ float s = q.x, v = clamp(q.y, 0.0, 1.0), k = q.z, thin = vn3(vec3(s * 0.3 + 1.6 * v, v * 1.6 - windT * 0.9, k * 4.0)), fine = vn3(vec3(s * 1.1 + 3.0 * v, v * 2.6 - windT * 1.5, k * 4.0 + 8.0)), big = vn3(vec3(s * 0.06, v * 0.5 - windT * 0.25, k * 2.0 + 3.0));
        float a = p1 * smoothstep(0.0, 0.02, v) * pow(1.0 - v, 1.7) * (0.12 + 0.88 * smoothstep(0.25, 0.8, 0.6 * thin + 0.4 * fine)) * smoothstep(0.2, 0.62, big); if (a < 0.004) discard;
        float fwd = pow(max(dot(normalize(w - cameraPosition), sd), 0.0), 3.0); gl_FragColor = vec4(mix(cool, hot, 0.25 + 0.75 * fwd) * (1.0 + 0.9 * fwd), min(a, 0.85)); }` }), mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false, (mesh.renderOrder = 4);
  return { meshes: [mesh] };
}
