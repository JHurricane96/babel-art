// A thunderstorm that stands in the world and goes over it, whole: towers that climb and swell, the ice that spreads from their tops, the shelf that rolls before it, a dark ceiling, rain; and the small white clouds round it, all one body of cloud in one light
// (scenes/squall.ts, recipes/thunderstorm.md). It is kept as a block of coarse cells that goes with the storm (`fill`: heaps of cloud, put into it anew every frame, some of them climbing), and the sun's and the sky's light is worked out through that block, cell by cell from the top down.
// So what is drawn needs no looks toward the sun, and the shadow on the land is the storm's own. Finer heaps come from a small block that repeats (storm.ts, `cells`): they climb where the towers climb and go along everywhere else, so nothing ripples in place.
// (The one before it, storm.ts, is a picture on one side of the sky: it can only stir where it is, and beside it lie clouds that are made another way.)
import * as THREE from "three";
import { rng, type V3 } from "../models/mesh";
import type { Live } from "./flow";
import { cells } from "./storm";
import { AIR, VN3 } from "./wind";

/** Which way it goes (degrees, 0 toward -z, 90 toward +x), where its front line is by the second along that way, from the middle of the stage (m); how low it hangs, how high it goes (m). */
export interface Squall { to: number; front: (t: number) => number; base: number; top: number }
/** A heap: how far ahead of the front line (behind it: less than 0), how far to the side, how high its middle is, how large (m). */
interface Heap { u: number; w: number; y: number; r: number; /** Its height for its breadth. */ flat: number; /** It climbs: the height it climbs through (m), and where it is in that at first (0 to 1). */ high?: number; from?: number; /** Under this it is cut off flat. */ foot?: number; /** It is of the ice at the top. */ ice?: boolean }
export interface Body extends Squall { colours: { /** Where the sun falls. */ sun: string; /** What the sky gives it, and what comes from below. */ sky: string; under: string; /** The air before it, far off. */ haze: string }; /** How far off all but a third of it is lost in the air (m). */ clear?: number; /** The seconds in which it grows to its full height. */ grows?: number; /** How fast it climbs (m/s). */ climb?: number; seed?: number; /** Lightning in it (ahead, side, up; m) and how bright, by the second. */ flash?: (t: number) => { at: V3; power: number }; /** How large a picture of it is made, for the size of what is shown (0.5). */ size?: number }
const rad = Math.PI / 180, clamp = (v: number) => Math.max(0, Math.min(1, v)), sm = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, num = (v: number) => v.toFixed(4), lin = (c: string) => new THREE.Color(c);
export const wayOf = (o: { to: number }): [number, number] => [Math.sin(o.to * rad), -Math.cos(o.to * rad)];
export const placeIn = (o: Squall, t: number, u: number, w: number, y: number): V3 => { const d = wayOf(o), f = o.front(t) + u; return [d[0] * f - d[1] * w, y, d[1] * f + d[0] * w]; };
/** The front line bends back toward its ends. */
const bow = (w: number) => -(w * w) / 11500;

/** The heaps of the storm and of the clouds round it. */
function heapsOf(o: Body): Heap[] {
  const R = rng(o.seed ?? 3), H: Heap[] = [], B = o.base, span = o.top - B;
  // towers: how far back, to the side, how wide, how high (of all it reaches)
  const T: [number, number, number, number][] = [[-1050, -350, 820, 1], [-1500, 900, 700, 0.94], [-1000, 1850, 560, 0.72], [-1050, -1800, 600, 0.78], [-900, 2850, 430, 0.47], [-1000, -2950, 460, 0.5], [-520, -1050, 380, 0.42], [-500, 500, 400, 0.5], [-560, 1500, 330, 0.36], [-2300, -300, 760, 0.86], [-1250, 3560, 390, 0.31], [-1300, -3650, 380, 0.33]];
  for (const [u, w, wd, k] of T) { const high = span * k, n = Math.round(high / (wd * 0.17)); for (let i = 0; i < n; i++) { const a = i * 2.4 + R(), q = 0.72 * Math.sqrt(R()); H.push({ u: u + Math.cos(a) * q * wd, w: w + Math.sin(a) * q * wd, y: B + 60, r: wd * (0.98 - 0.5 * q + 0.16 * R()), flat: 0.8, high, from: (i + 0.6 * R()) / n }); } }
  // what they stand in: a bank of heaps, higher in the middle
  for (let i = 0; i < 60; i++) { const w = (((i * 0.618) % 1) - 0.5) * 7000, e = 1 - Math.abs(w) / 3700; H.push({ u: bow(w) * 0.7 - 500 - 1300 * ((i * 0.7549) % 1), w, y: B + 260 + 820 * e * R(), r: 380 + 200 * R(), flat: 0.85 }); }
  // the shelf, in two lips, and rags under it
  for (let w = -4300; w < 4300; w += 190) { const j = 70 * (R() - 0.5), e = 1 - sm(2900, 4300, Math.abs(w)); H.push({ u: bow(w) + 260 + j, w, y: B - 90 + 26 * Math.sin(w / 800), r: (300 + 70 * R()) * (0.5 + 0.5 * e), flat: 0.36 }, { u: bow(w) - 60 + j, w: w + 90, y: B + 150, r: (420 + 90 * R()) * (0.5 + 0.5 * e), flat: 0.5 }); }
  for (let i = 0; i < 26; i++) { const w = (R() - 0.5) * 6400; H.push({ u: bow(w) - 100 - 1500 * R(), w, y: B - 40 - 60 * R(), r: 260 + 160 * R(), flat: 0.4 }); }
  // the ceiling, ragged toward its back
  for (let u = -350; u > -3300; u -= 390) for (let w = -3900; w < 3900; w += 430) { const e = Math.abs(w) / 3900; if (e > 1 - 0.4 * (-u / 3300) ** 2 + 0.2 * (R() - 0.5) || (u < -2500 && R() < 0.35)) continue; H.push({ u: bow(w) * 0.8 + u + 160 * (R() - 0.5), w: w + 160 * (R() - 0.5), y: B + 170 + 60 * R(), r: 430 + 150 * R(), flat: 0.44 }); }
  // the ice: from the towers' tops, streamed out to one side by the wind up there
  for (let i = 0; i < 115; i++) { const a = i * 2.39996, q = Math.sqrt((i + 0.5) / 115), u = -1300 + Math.cos(a) * q * (Math.cos(a) > 0 ? 1300 : 2700), w = Math.sin(a) * q * (Math.sin(a) > 0 ? 1500 : 5200) - 250, far = Math.max(0, -Math.sin(a)) * q; H.push({ u: u * (1 - 0.25 * far), w, y: o.top - 90 + 90 * q + 110 * far, r: 900 - 240 * q, flat: 0.34 - 0.17 * q - 0.06 * far, ice: true }); }
  // white clouds before it and behind it, flat at the foot
  for (let i = 0; i < 46; i++) { const back = i % 5 === 0, u = back ? -4300 - 3700 * R() : 1900 + 6300 * ((i * 0.618) % 1), w0 = ((i * 0.7549) % 1) - 0.5, w = back ? w0 * 10400 : Math.sign(w0) * (900 + 8400 * Math.abs(w0)), s = 170 + 210 * R() ** 1.7, foot = B * 1.12; for (let j = 0; j < 8; j++) { const a = j * 2.4 + R(), q = Math.sqrt((j + 0.2) / 8); H.push({ u: u + Math.cos(a) * q * s * 1.3, w: w + Math.sin(a) * q * s * 1.8, y: foot + s * (0.75 - 0.5 * q) * (0.6 + 0.6 * R()), r: s * (0.95 - 0.4 * q), flat: 0.8, foot }); } }
  return H;
}

/** The block: cells along, up and across; how large a cell is (m); where it begins. */
const NU = 172, NY = 58, NW = 116, CU = 100, CY = 74, U0 = -8600, W0 = -5800;
export class StormBody {
  private heaps: Heap[];
  private inv = new Float32Array(NU * NY * NW);
  private kind = new Float32Array(NU * NY * NW);
  private all = new Float32Array(NU * NY * NW);
  private out = new Uint8Array(NU * NY * NW * 4);
  private block: THREE.Data3DTexture;
  private y0: number;
  private sun: [number, number, number];
  private scene = new THREE.Scene();
  private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private to = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  private m: THREE.ShaderMaterial;
  private made = -1;
  /** For the sky's shader (BODY) and for the land's (its shadow). */
  uniforms: Record<string, THREE.IUniform>;
  shadow: Record<"bodyT" | "bodyF" | "bodyLo" | "bodyBig" | "bodySun", THREE.IUniform>;
  constructor(public o: Body, sd: THREE.Vector3) {
    this.heaps = heapsOf(o), (this.y0 = o.base - 380);
    const d = wayOf(o), b = (this.block = new THREE.Data3DTexture(this.out, NU, NY, NW)), C = o.colours;
    (b.format = THREE.RGBAFormat), (b.minFilter = b.magFilter = THREE.LinearFilter), (this.sun = [sd.x * d[0] + sd.z * d[1], sd.y, -sd.x * d[1] + sd.z * d[0]]);
    this.shadow = { bodyT: { value: b }, bodyF: { value: new THREE.Vector4(d[0], d[1], 0, 1) }, bodyLo: { value: new THREE.Vector3(U0, this.y0, W0) }, bodyBig: { value: new THREE.Vector3(NU * CU, NY * CY, NW * CU) }, bodySun: { value: sd } };
    this.uniforms = { bodyPic: { value: this.to.texture }, bodyVP: { value: new THREE.Matrix4() } };
    this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending,
      uniforms: { ...AIR, ...this.shadow, heapsT: { value: cells() }, inv: { value: new THREE.Matrix4() }, eye: { value: new THREE.Vector3() }, T: { value: 0 }, cs: { value: lin(C.sun) }, ck: { value: lin(C.sky) }, cu: { value: lin(C.under) }, ch: { value: lin(C.haze) }, flash: { value: new THREE.Vector4() }, dark: { value: 1 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `varying vec2 vUv; uniform highp sampler3D bodyT, heapsT; uniform vec4 bodyF, flash; uniform vec3 bodyLo, bodyBig, bodySun, eye, cs, ck, cu, ch; uniform mat4 inv; uniform float T, dark; ${VN3}
        vec3 own(vec3 p) { return vec3(dot(p.xz, bodyF.xy) - bodyF.z, p.y, p.z * bodyF.x - p.x * bodyF.y); }
        // the finer heaps at a place in the storm; \`up\`: how far it is of the part that climbs
        float heapy(vec3 q, float up, float far) { float ice = smoothstep(${num(o.top - 330)}, ${num(o.top - 120)}, q.y); vec3 a = q, s = vec3(1.0, 1.0, 1.0); a.y -= up * ${num(o.climb ?? 75)} * T; if (ice > 0.0) s = mix(s, vec3(1.15, 1.0, 0.34), ice); if (q.y < ${num(o.base + 130)}) s.y = 1.7; a *= s;
          float n = texture(heapsT, a / 3100.0).g * 0.44 + texture(heapsT, a / 1130.0 + 0.3).g * 0.34; n += mix(texture(heapsT, a / 430.0 + 0.6).g, 0.5, smoothstep(2600.0, 7000.0, far)) * 0.22; return clamp((n - 0.33) * 2.9, 0.0, 1.0); }
        float thick(vec3 q, vec4 g, float far, out float n) { n = 0.5; if (g.r < 0.03) return 0.0; n = heapy(q, g.a, far); float ice = smoothstep(${num(o.top - 330)}, ${num(o.top - 120)}, q.y); return clamp((g.r - mix(0.86, 0.1, n)) * mix(8.0, 1.7, ice), 0.0, 1.0) * mix(1.0, 0.55, ice); }
        void main() {
          vec4 h = inv * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 r = normalize(h.xyz / h.w - eye), o0 = own(eye) - bodyLo, rr = own(r + vec3(bodyF.x, 0.0, bodyF.y) * bodyF.z);
          vec3 ir = 1.0 / (rr + vec3(1e-5)), ta = -o0 * ir, tb = (bodyBig - o0) * ir, lo = min(ta, tb), hi = max(ta, tb); float t = max(0.0, max(lo.x, max(lo.y, lo.z))), t1 = min(hi.x, min(hi.y, hi.z));
          vec3 sum = vec3(0.0); float left = 1.0, mu = max(dot(r, bodySun), 0.0), jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), silver = 0.8 + 1.5 * pow(mu, 9.0); if (r.y < 0.002) t1 = 0.0; t += 90.0 * jit;
          for (int i = 0; i < 190; i++) { if (t > t1 || left < 0.015) break; vec3 q = o0 + rr * t; vec4 g = texture(bodyT, q / bodyBig); q += bodyLo; float n, d = thick(q, g, t, n), dt = g.r < 0.03 ? 105.0 + 0.012 * t : 24.0 + 0.0055 * t;
            if (d > 0.003) { vec3 sq = vec3(dot(bodySun.xz, bodyF.xy), bodySun.y, bodySun.z * bodyF.x - bodySun.x * bodyF.y); float n1, n2; vec3 q1 = q + sq * (75.0 + 0.012 * t), q2 = q + sq * 260.0; float d1 = thick(q1, texture(bodyT, (q1 - bodyLo) / bodyBig), t, n1), d2 = thick(q2, texture(bodyT, (q2 - bodyLo) / bodyBig), t, n2);
              float n3, d3 = thick(q + vec3(0.0, 105.0, 0.0), texture(bodyT, (q + vec3(0.0, 105.0, 0.0) - bodyLo) / bodyBig), t, n3), low1 = smoothstep(${num(o.base)} + 420.0, ${num(o.base)} + 60.0, q.y), sky1 = mix(exp(-1.25 * d3), 1.0, low1), own1 = exp(-1.1 * d1 - 1.2 * d2), lit = g.g * (0.3 + 0.7 * own1) * mix(0.62, 1.0, smoothstep(0.02, 0.5, g.b)), open = g.b; vec3 col = cs * lit * silver + mix(cu, ck * (0.42 + 0.8 * sky1), max(open, 0.3 * (1.0 - low1))) * mix(0.42 + 0.8 * n, 0.07 + 1.85 * n * n, low1) * dark;
              vec3 fl = q - flash.xyz; col += vec3(0.78, 0.85, 1.0) * flash.w * (exp(-dot(fl, fl) / 260000.0) * (0.5 + 2.6 * n * n) * 1.7 + exp(-dot(fl, fl) / 2400000.0) * (0.12 + 1.1 * n * n) + 0.02);
              float a = 1.0 - exp(-d * dt / 46.0); col = mix(ch, col, exp(-t / ${num(o.clear ?? 14000)})); sum += left * a * col; left *= 1.0 - a; }
            t += dt; }
          gl_FragColor = vec4(sum, 1.0 - left); }`,
    });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m); q.frustumCulled = false, this.scene.add(q);
  }
  /** Put the heaps into the block as they are at `t` seconds, and let the light down through it. */
  private fill(t: number) {
    const { inv, kind, all, out, y0, o } = this, B1 = o.base, grown = 0.66 + 0.34 * sm(0, o.grows ?? 13, t), v = o.climb ?? 75, spread = 0.78 + 0.22 * sm(-2, (o.grows ?? 13) + 5, t), lid = B1 + (o.top - o.base) * (0.76 + 0.24 * sm(0, o.grows ?? 13, t)); inv.fill(1), kind.fill(0), all.fill(0);
    for (const h of this.heaps) {
      let { u, w, y, r } = h; const up = h.high !== undefined ? 1 : 0;
      if (up) { const H = h.high! * grown, s = (h.from! + (v * t) / H) % 1, wide = 0.86 + 0.34 * s * s; y += s * H, (r *= sm(0, 0.12, s) * (1 - 0.75 * sm(0.86, 1, s)) * (1.08 - 0.2 * Math.sin(Math.PI * s))), (r *= wide); if (r < 40) continue; }
      if (h.ice) (u = -1100 + (u + 1100) * spread), (w *= spread), (y = lid + (y - o.top));
      const R = r * 1.25, a0 = Math.max(1, Math.ceil((u - R - U0) / CU)), a1 = Math.min(NU - 2, Math.floor((u + R - U0) / CU)), b0 = Math.max(1, Math.ceil((y - R * h.flat - y0) / CY)), b1 = Math.min(NY - 2, Math.floor((y + R * h.flat - y0) / CY)), c0 = Math.max(1, Math.ceil((w - R - W0) / CU)), c1 = Math.min(NW - 2, Math.floor((w + R - W0) / CU));
      for (let c = c0; c <= c1; c++) { const dw = (W0 + c * CU - w) / r, w2 = dw * dw; for (let b = b0; b <= b1; b++) { const yy = y0 + b * CY, dy = (yy - y) / (r * h.flat), y2 = w2 + dy * dy, cut = h.foot === undefined ? (h.ice ? 1 : sm(lid + 210, lid + 40, yy)) : sm(h.foot - 45, h.foot + 45, yy); if (y2 > 1.5625 || !cut) continue; const row = (c * NY + b) * NU; for (let a = a0; a <= a1; a++) { const du = (U0 + a * CU - u) / r, e = y2 + du * du; if (e > 1.5625) continue; const k = sm(1.25, 0.3, Math.sqrt(e)) * cut, i = row + a; inv[i] *= 1 - 0.96 * k; all[i] += k; if (up) kind[i] += k; } } }
    }
    // light: from the top down, each layer from the one above it, toward the sun and straight up
    const [su, sy, sw] = this.sun, L = CY / sy, ku = ((su / sy) * CY) / CU, kw = ((sw / sy) * CY) / CU, iu = Math.floor(ku), iw = Math.floor(kw), fu = ku - iu, fw = kw - iw, thick = (i: number) => sm(0.34, 0.85, 1 - inv[i]), sun = new Float32Array(NU * NW).fill(1), sky = new Float32Array(NU * NW).fill(1), s2 = new Float32Array(NU * NW), k2 = new Float32Array(NU * NW), den = new Float32Array(NU * NW), den1 = new Float32Array(NU * NW);
    for (let b = NY - 1; b >= 0; b--) {
      for (let c = 0; c < NW; c++) for (let a = 0; a < NU; a++) den[c * NU + a] = thick((c * NY + b) * NU + a);
      const at = (f: Float32Array, a: number, c: number, no: number) => (a < 0 || c < 0 || a >= NU || c >= NW ? no : f[c * NU + a]), soft = (f: Float32Array, a: number, c: number, no: number) => (at(f, a, c, no) * (1 - fu) + at(f, a + 1, c, no) * fu) * (1 - fw) + (at(f, a, c + 1, no) * (1 - fu) + at(f, a + 1, c + 1, no) * fu) * fw;
      for (let c = 0; c < NW; c++) for (let a = 0; a < NU; a++) { const i = c * NU + a, d = den[i], j = ((c * NY + b) * NU + a) * 4, up = b === NY - 1 ? 1 : soft(sun, a + iu, c + iw, 1), du = b === NY - 1 ? 0 : soft(den1, a + iu, c + iw, 0); s2[i] = up * Math.exp((-0.5 * (d + du) * L) / 520); const m = 0.4 * sky[i] + 0.15 * (at(sky, a - 2, c, 1) + at(sky, a + 2, c, 1) + at(sky, a, c - 2, 1) + at(sky, a, c + 2, 1)); k2[i] = m * Math.exp((-d * CY) / 640); const f = j / 4; (out[j] = 255 * (1 - inv[f])), (out[j + 1] = 255 * s2[i]), (out[j + 2] = 255 * k2[i]), (out[j + 3] = all[f] > 0 ? (255 * kind[f]) / all[f] : 0); }
      sun.set(s2), sky.set(k2), den1.set(den);
    }
    this.block.needsUpdate = true;
  }
  /** Draw it for this view, as it is at `t` seconds. `w`, `h`: how large the picture is that it is for; `dark`: how strong the light from the sky and the land is just now. */
  draw(r: THREE.WebGLRenderer, cam: THREE.PerspectiveCamera, t: number, w: number, h: number, dark = 1) {
    const k = this.o.size ?? 0.5, W = Math.round(w * k), H = Math.round(h * k), u = this.m.uniforms; if (this.to.width !== W || this.to.height !== H) this.to.setSize(W, H);
    if (this.made !== t) this.fill(t), (this.made = t);
    this.shadow.bodyF.value.z = this.o.front(t), (u.T.value = t), (u.dark.value = dark), u.eye.value.copy(cam.position), u.inv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
    const f = this.o.flash?.(t), rot = cam.matrixWorldInverse.clone().setPosition(0, 0, 0); if (f) u.flash.value.set(...f.at, f.power); this.uniforms.bodyVP.value.multiplyMatrices(cam.projectionMatrix, rot);
    const was = r.getRenderTarget(), dirty = r.shadowMap.needsUpdate; (r.shadowMap.needsUpdate = false), r.setRenderTarget(this.to), r.render(this.scene, this.flat), r.setRenderTarget(was), (r.shadowMap.needsUpdate = dirty);
  }
}
/** For the sky's shader: the storm laid over the colour behind it. */
export const BODY = `uniform sampler2D bodyPic; uniform mat4 bodyVP;
vec3 bodied(vec3 r, vec3 c){ vec4 p = bodyVP * vec4(r, 1.0); if (p.w <= 0.0) return c; vec2 u = p.xy / p.w * 0.5 + 0.5, e = 0.75 / vec2(textureSize(bodyPic, 0)); vec4 s = 0.25 * (texture(bodyPic, u + e) + texture(bodyPic, u - e) + texture(bodyPic, u + vec2(e.x, -e.y)) + texture(bodyPic, u + vec2(-e.x, e.y))); return s.rgb + c * (1.0 - s.a); }`;
/** For the land: how much of the sun gets through it. */
export const BODYSHADE = `uniform highp sampler3D bodyT; uniform vec4 bodyF; uniform vec3 bodyLo, bodyBig, bodySun;
float throughBody(vec3 p){ if (bodyF.w <= 0.0) return 1.0; vec3 q = p + bodySun * (bodyLo.y + 40.0 - p.y) / bodySun.y, b = vec3(dot(q.xz, bodyF.xy) - bodyF.z - bodyLo.x, 40.0, q.z * bodyF.x - q.x * bodyF.y - bodyLo.z) / bodyBig; if (min(b.x, b.z) < 0.0 || max(b.x, b.z) > 1.0) return 1.0; return mix(0.05, 1.0, smoothstep(0.08, 0.75, texture(bodyT, b).g)); }`;
/** Rain that hangs from it in walls, one behind the other, thick here and thin there; its foot lags behind, as it does. */
export function rainWalls(o: Squall & { at1: number[]; wide: number; /** How strong by the second (1). */ how?: (t: number) => number; colour: string; bright: string; strength: number }): Live {
  const pos: number[] = [], idx: number[] = [], N = 90; o.at1.forEach((u, k) => { for (let i = 0; i <= N; i++) { const w = ((i / N) * 2 - 1) * o.wide; for (const h of [0, 1]) pos.push(u + bow(w) - (1 - h) * 210, w, h + 2 * k); } }); o.at1.forEach((_, k) => { for (let i = 0; i < N; i++) { const a = (k * (N + 1) + i) * 2; idx.push(a, a + 2, a + 3, a, a + 3, a + 1); } });
  const g = new THREE.BufferGeometry(), d = wayOf(o), front = { value: 0 }, how = { value: 1 }; g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...AIR, front, how, colour: { value: lin(o.colour) }, bright: { value: lin(o.bright) } },
    vertexShader: `uniform float front; varying vec3 q; varying vec3 w; void main() { float k = floor(position.z / 2.0), h = position.z - 2.0 * k, F = front + position.x, s = position.y; q = vec3(s, h, k); w = vec3(${num(d[0])} * F - ${num(d[1])} * s, h * ${num(o.base * 1.12)} - 30.0 * (1.0 - h), ${num(d[1])} * F + ${num(d[0])} * s); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: `uniform float windT, how; uniform vec3 colour, bright; varying vec3 q, w; ${VN3} void main() { float n = 0.72 * vn3(vec3(q.x / 900.0, windT * 0.05, q.z * 7.0)) + 0.28 * vn3(vec3(q.x / 260.0, q.y * 0.4, q.z * 7.0 + 3.0)), st = vn3(vec3(q.x / 24.0 + q.y * 3.0, q.y * 2.2 + windT * 1.7, q.z * 5.0)), a = smoothstep(0.16, 0.74, n) * (0.55 + 0.7 * st) * ${num(o.strength)} * how * smoothstep(1.0, 0.78, q.y) * smoothstep(1.0, 0.72, abs(q.x) / ${num(o.wide)}) * smoothstep(250.0, 1500.0, distance(w, cameraPosition)) * smoothstep(200.0, 1150.0, abs(dot(w.xz - cameraPosition.xz, vec2(${num(d[0])}, ${num(d[1])})))); if (a < 0.004) discard; gl_FragColor = vec4(mix(colour, bright, (0.25 + 0.3 * st) * (1.0 - 0.75 * q.y)), min(a, 0.93)); }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false, (mesh.renderOrder = 3); return { meshes: [mesh], tick(t) { front.value = o.front(t); how.value = o.how?.(t) ?? 1; } };
}
/** Rain round whoever looks: strokes that fall. `how`: how hard by the second (0 to 1). */
export function downpour(o: { n: number; reach: number; colour: string; blow: [number, number]; how: (t: number) => number }): Live {
  const R = rng(5), g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)), g.setIndex([0, 1, 2, 0, 2, 3]), g.setAttribute("who", new THREE.InstancedBufferAttribute(Float32Array.from({ length: o.n * 4 }, () => R()), 4)), (g.instanceCount = o.n);
  const u = { how: { value: 0 }, colour: { value: lin(o.colour) } }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...AIR, ...u }, vertexShader: `uniform float windT, how; attribute vec4 who; varying float a; void main() { float S = ${num(o.reach)}, fall = 17.0 + 7.0 * who.w; vec3 v = vec3(${num(o.blow[0])}, -fall, ${num(o.blow[1])}), c = vec3((who.x - 0.5) * 2.0 * S, 0.0, (who.z - 0.5) * 2.0 * S) + v * windT; vec3 b = vec3(2.0 * S, 18.0, 2.0 * S), e = cameraPosition; c.y += who.y * 18.0; c = mod(c - e + b * 0.5, b) - b * 0.5 + e; vec3 dir = normalize(v), to = normalize(c - e), side = normalize(cross(dir, to)); float far = distance(c, e); vec3 p = c + dir * position.y * (0.7 + 0.5 * who.w) + side * position.x * (0.003 + 0.0009 * far); a = step(who.w * 0.999, how) * smoothstep(S, S * 0.6, far) * smoothstep(1.0, 3.0, far) * 0.36; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`, fragmentShader: "uniform vec3 colour; varying float a; void main() { if (a < 0.01) discard; gl_FragColor = vec4(colour, a); }" }), mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false, (mesh.renderOrder = 6), (mesh.userData.unmirrored = true); return { meshes: [mesh], tick(t) { u.how.value = clamp(o.how(t)); mesh.visible = u.how.value > 0; } };
}
/** The bow, across from the sun, on rain that is lit. */
export function rainbow(o: { sun: V3; far: number; power: (t: number) => number; from: V3 }): Live {
  const l = Math.hypot(...o.sun), c = o.sun.map((v) => -v / l) as V3, t1 = new THREE.Vector3(...c).cross(new THREE.Vector3(0, 1, 0)).normalize(), t2 = new THREE.Vector3(...c).cross(t1).normalize(), pos: number[] = [], at: number[] = [], idx: number[] = [], N = 160;
  for (const [r0, r1, k] of [[39.4, 43.2, 0], [49.8, 54.6, 1]]) { const b = pos.length / 3; for (let i = 0; i <= N; i++) for (const e of [0, 1]) { const a = (i / N) * Math.PI * 2, r = (e ? r1 : r0) * rad, q = new THREE.Vector3(...c).multiplyScalar(Math.cos(r)).addScaledVector(t1, Math.sin(r) * Math.cos(a)).addScaledVector(t2, Math.sin(r) * Math.sin(a)).multiplyScalar(o.far); pos.push(q.x, q.y, q.z), at.push(k ? 1 - e : e, k); } for (let i = 0; i < N; i++) { const a = b + i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), g.setAttribute("at", new THREE.Float32BufferAttribute(at, 2)), g.setIndex(idx); const u = { power: { value: 0 } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: "attribute vec2 at; varying vec2 q; varying float up; void main() { q = at; vec3 w = position + cameraPosition; up = position.y; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }", fragmentShader: "varying vec2 q; varying float up; uniform float power; vec3 hue(float h) { return clamp(vec3(1.6 - abs(h - 0.9) * 3.4 + 0.5 * smoothstep(0.2, 0.0, h), 1.5 - abs(h - 0.52) * 3.6, 1.5 - abs(h - 0.18) * 3.8), 0.0, 1.0); } void main() { float e = smoothstep(0.0, 0.18, q.x) * smoothstep(1.0, 0.82, q.x); gl_FragColor = vec4(hue(q.x) * e * power * (q.y > 0.5 ? 0.3 : 1.0) * smoothstep(-40.0, 260.0, up), 1.0); }" }), mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false, (mesh.renderOrder = 5), void o.from; return { meshes: [mesh], tick(t) { u.power.value = o.power(t); mesh.visible = u.power.value > 0.001; } };
}
/** A stroke of lightning from the cloud to the land, seen from `eye`: one line that breaks and breaks again, with forks that die out in the air. It begins faint, inside the cloud. `on`: how bright by the second. */
export function stroke(o: { from: V3; to: V3; eye: V3; wide: number; seed: number; on: (t: number) => number }): Live {
  const R = rng(o.seed), a = new THREE.Vector3(...o.from), b = new THREE.Vector3(...o.to), e = new THREE.Vector3(...o.eye), side = new THREE.Vector3().subVectors(a, e).setY(0).normalize().cross(new THREE.Vector3(0, 1, 0)), up = new THREE.Vector3(0, 1, 0), pos: number[] = [], at: number[] = [], idx: number[] = [];
  const line = (p: THREE.Vector3, q: THREE.Vector3, wild: number): THREE.Vector3[] => { let l = [p, q]; for (let k = 0, w = p.distanceTo(q) * wild; k < 6; k++, w *= 0.54) l = l.flatMap((v, i) => [v].concat(i < l.length - 1 ? [v.clone().lerp(l[i + 1], 0.35 + 0.3 * R()).addScaledVector(side, (R() - 0.5) * 2 * w).addScaledVector(up, (R() - 0.5) * 0.5 * w)] : [])); return l; };
  const band = (l: THREE.Vector3[], wide: number, bright: (u: number) => number) => { for (const [k, thick] of [[0, 1], [1, 7]] as const) { const from = pos.length / 3; l.forEach((v, i) => { const d = new THREE.Vector3().subVectors(l[Math.min(l.length - 1, i + 1)], l[Math.max(0, i - 1)]), x = d.dot(side), y = d.y, m = Math.hypot(x, y) || 1, u = i / (l.length - 1), w = wide * thick * (1 - 0.55 * u); for (const s of [-1, 1]) { const c = v.clone().addScaledVector(side, (-y / m) * s * w).addScaledVector(up, (x / m) * s * w); pos.push(c.x, c.y, c.z), at.push(s, bright(u), k); } if (i) { const j = from + i * 2; idx.push(j - 2, j - 1, j + 1, j - 2, j + 1, j); } }); } };
  const main = line(a, b, 0.17); band(main, o.wide, (u) => sm(0, 0.16, u));
  for (let i = 0; i < 6; i++) { const u = 0.2 + 0.5 * R(), p = main[Math.floor(u * (main.length - 1))], l = a.distanceTo(b) * (0.16 + 0.24 * R()) * (1.15 - u), s = R() < 0.5 ? -1 : 1, q = p.clone().addScaledVector(side, s * l * (0.4 + 0.5 * R())).addScaledVector(up, -l * (0.6 + 0.4 * R())); band(line(p, q, 0.16), o.wide * 0.42, (v) => 0.75 * (1 - v)); }
  const g = new THREE.BufferGeometry(), u = { on: { value: 0 } }; g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), g.setAttribute("at", new THREE.Float32BufferAttribute(at, 3)), g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: "attribute vec3 at; varying vec3 q; void main() { q = at; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec3 q; uniform float on; void main() { float e = 1.0 - abs(q.x); gl_FragColor = vec4((q.z > 0.5 ? vec3(0.34, 0.45, 0.9) * 1.1 * e * e : vec3(15.0, 16.0, 19.0) * smoothstep(0.0, 0.6, e)) * q.y * on, 1.0); }" }), mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false, (mesh.renderOrder = 4); return { meshes: [mesh], tick(t) { u.on.value = o.on(t); mesh.visible = u.on.value > 0.004; } };
}
