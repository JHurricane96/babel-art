// Ice (scenes/ice.ts): a frozen sea one can see into, its cracks, and the slabs it throws up where it is pressed together.
import { Mesh, cross, hex, lerp, mix, norm, rng, sub, tone, type V3 } from "../models/mesh";
import type { MeshData } from "../models/types";
import { lin } from "./stage";
import * as THREE from "three";

/** What lies in clear ice (`ground.paint`): wherever the ground's colour is dark (red under 0.35) it is clear, and where it is light, snow. Cracks at three sizes that go down into it, bubbles near us, and the sky and the sun on it.
 * `beneath`: more lines of shader for what is under it: given q (the place, bent a little by the ice), they change `deep`. */
export const clearIce = (o: { sky: string; high: string; sun: V3; sunColour: string; crack?: string; decl?: string; beneath?: string; uniforms?: Record<string, { value: unknown }>; mirror?: number }) => ({
  uniforms: { skyI: { value: lin(o.sky) }, highI: { value: lin(o.high) }, sunI: { value: new THREE.Vector3(...o.sun).normalize() }, sunC: { value: lin(o.sunColour) }, crackC: { value: lin(o.crack ?? "#dff2f2") }, ...o.uniforms },
  decl: `uniform vec3 skyI, highI, sunI, sunC, crackC;
    vec2 h22(vec2 p){ return vec2(h21(p + 3.1), h21(p + 41.7)); }
    // how far it is to the nearest line between two cells
    float edge(vec2 p){ vec2 n = floor(p), f = p - n, mr = vec2(0.0); float md = 9.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), r = g + h22(n + g) - f; float d = dot(r, r); if (d < md) (md = d), (mr = r); }
      md = 9.0; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 g = vec2(float(i), float(j)), r = g + h22(n + g) - f; if (dot(r - mr, r - mr) > 1e-5) md = min(md, dot(0.5 * (mr + r), normalize(r - mr))); } return md; }
    float line(vec2 p, float size, float wide, float D){ vec2 q = p / size; q += 0.34 * (vec2(vn(q * 1.7), vn(q * 1.7 + 9.0)) - 0.5) + 0.07 * (vec2(vn(q * 7.0), vn(q * 7.0 + 9.0)) - 0.5); float e = edge(q) * size, w = wide * (0.25 + 1.5 * vn(p / size * 2.3 + 5.0)), f = max(w, 0.0016 * D); return (1.0 - smoothstep(0.4 * f, 1.3 * f, e)) * min(1.0, w / f + 0.15); }
    ${o.decl ?? ""}`,
  colour: `{ float clear = 1.0 - smoothstep(0.17, 0.3, c.r + 0.22 * (vn(P.xz * 1.1) - 0.5) + 0.1 * (vn(P.xz * 4.0) - 0.5)); if (clear > 0.01) { vec3 V = normalize(P - eyeW); vec2 dn = V.xz / max(0.12, -V.y) * 0.75; vec3 deep = c * (0.55 + 0.9 * fbm(P.xz * 0.035)); vec2 q = P.xz + 0.5 * (vec2(vn(P.xz * 0.5), vn(P.xz * 0.5 + 7.0)) - 0.5);
      ${o.beneath ?? ""}
      // sheets of white that go down from the cracks, the fainter the deeper
      float part = smoothstep(0.38, 0.6, vn(P.xz * 0.055 + 60.0)), big = line(P.xz, 41.0, 0.12, D) * (0.35 + 0.65 * smoothstep(0.3, 0.5, vn(P.xz * 0.04))), mid = line(P.xz + 50.0, 11.0, 0.045, D) * part, veil = 0.0;
      for (int i = 1; i <= 5; i++) { float z = float(i) * 0.24; veil += (line(P.xz + dn * z, 41.0, 0.3, D) * 0.3 + (D < 150.0 ? line(P.xz + 50.0 + dn * z, 11.0, 0.1, D) * 0.2 * part : 0.0)) * exp(-0.36 * float(i)) * (0.4 + 0.9 * vn(P.xz * 0.9 + z * 6.0)); }
      float fine = D < 60.0 ? line(P.xz + 90.0, 2.1, 0.014, D) * (1.0 - smoothstep(25.0, 60.0, D)) * smoothstep(0.4, 0.7, vn(P.xz * 0.21)) : 0.0;
      vec2 b = P.xz * 1.6; vec2 bc = floor(b), bo = h22(bc) * 0.7 + 0.15; float bub = D < 45.0 ? smoothstep(0.62, 0.8, vn(P.xz * 0.16 + 30.0)) * step(0.55, h21(bc + 5.0)) * (1.0 - smoothstep(0.1, 0.24, length(b - bc - bo))) * 0.35 : 0.0;
      deep = mix(deep, vec3(0.2, 0.62, 0.66), clamp(veil, 0.0, 0.7)); deep = mix(deep, crackC, clamp(0.85 * big + 0.42 * mid + 0.3 * fine + bub, 0.0, 1.0)); c = mix(c, deep, clear); } }`,
  // (snow lies in ridges that the wind has cut)
  bump: `if (vColor.r > 0.3) { float k = 1.0 - smoothstep(40.0, 260.0, D); if (k > 0.01) { vec2 w = normalize(vec2(0.86, 0.5)), a = vec2(-w.y, w.x), p = vec2(dot(P.xz, w), dot(P.xz, a)); vec2 q = vec2(p.x * 0.16, p.y * 0.62) + 0.5 * vn(p * 0.2); float e = 0.12, h = fbm(q), hx = fbm(q + vec2(e * 0.16, 0.0)), hy = fbm(q + vec2(0.0, e * 0.62)); vec2 g = (w * (hx - h) + a * (hy - h)) / e * 0.75 * k; N = normalize(N - vec3(g.x, 0.0, g.y)); } }`,
  glow: `{ float clear = 1.0 - smoothstep(0.17, 0.3, vColor.r + 0.22 * (vn(P.xz * 1.1) - 0.5) + 0.1 * (vn(P.xz * 4.0) - 0.5)); if (clear > 0.01) { vec3 V = normalize(P - eyeW), n = normalize(vec3(0.03 * (vn(P.xz * 0.6) - 0.5), 1.0, 0.03 * (vn(P.xz * 0.6 + 5.0) - 0.5))), r = reflect(V, n); float F = 0.03 + 0.97 * pow(1.0 - max(dot(n, -V), 0.0), 5.0); r.y = abs(r.y);
      e += clear * ${(o.mirror ?? 1).toFixed(2)} * F * (mix(skyI, highI, smoothstep(0.0, 0.6, r.y)) + sunC * (0.6 * pow(max(dot(r, sunI), 0.0), 12.0) + 5.0 * pow(max(dot(r, sunI), 0.0), 220.0))); } }`,
});

/** A slab of ice, broken off: five to seven corners, `L` across, `t` thick, lying flat about its middle. Lets light through (kind "foliage"). */
export function slab(seed: number, L: number, t: number, o: { core?: string; rim?: string; snow?: number } = {}): MeshData[] {
  const m = new Mesh("foliage"), R = rng(seed), n = 5 + Math.floor(R() * 3), core = hex(o.core ?? "#7ad2d2"), rim = hex(o.rim ?? "#e2fbf8"), pts = Array.from({ length: n }, (_, i): [number, number] => { const a = ((i + 0.6 * R()) / n) * 6.283, r = (L / 2) * (0.62 + 0.5 * R()); return [Math.cos(a) * r * 1.15, Math.sin(a) * r * 0.8]; }), K = 3;
  const face = (y: number, up: number, col: V3) => { const c0 = m.v([0, y, 0], col, [0, up, 0]); let last: number[] = []; for (let k = 1; k <= K; k++) { const ring = pts.map(([x, z]) => { const s = k / K; return m.v([x * s, y + 0.1 * t * (R() - 0.5) * s, z * s], mix(col, rim, 0.75 * s ** 3), norm([(R() - 0.5) * 0.24, up, (R() - 0.5) * 0.24])); }); for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (k === 1) m.tri(c0, ring[i], ring[j]); else m.quad(last[i], last[j], ring[j], ring[i]); } last = ring; } return last; };
  face(t / 2, 1, o.snow ? mix(core, hex("#f2f6fb"), o.snow) : core), face(-t / 2, -1, tone(core, 0.8));
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], N = norm([b[1] - a[1], 0, a[0] - b[0]] as V3), out: V3 = N[0] * a[0] + N[2] * a[1] < 0 ? [-N[0], 0, -N[2]] : N, S = 4; let was: number[] = []; for (let s = 0; s <= S; s++) { const y = lerp(t / 2, -t / 2, s / S), k = 1 + 0.05 * (R() - 0.5), c = mix(rim, core, 0.25 + 0.6 * R()), row = [m.v([a[0] * k, y, a[1] * k], c, out), m.v([b[0] * k, y, b[1] * k], tone(c, 0.9 + 0.2 * R()), out)]; if (s) m.quad(was[0], was[1], row[1], row[0]); was = row; } }
  void cross; void sub; return [m.done()];
}
