// A thunderstorm that stands in the world and goes over it, whole: towers that climb and swell, the ice that spreads from their tops, the shelf that rolls before it, a dark ceiling, rain; and the small white clouds round it, all one body of cloud in one light
// (scenes/squall.ts, recipes/thunderstorm.md). It is kept as a block of coarse cells that goes with the storm (`fill`: heaps of cloud, put into it anew every frame, some of them climbing), and the sun's and the sky's light is worked out through that block, cell by cell from the top down.
// So what is drawn needs no looks toward the sun, and the shadow on the land is the storm's own. Finer heaps come from a small block that repeats (storm.ts, `cells`): they climb where the towers climb and go along everywhere else, so nothing ripples in place.
// (The one before it, storm.ts, is a picture on one side of the sky: it can only stir where it is, and beside it lie clouds that are made another way.)
import * as THREE from "three";
import { rng, type V3 } from "../models/mesh";
import { vnoise } from "../../vista/common";
import type { Live } from "./flow";
import { cells } from "./storm";
import { AIR, VN3 } from "./wind";

/** Which way it goes (degrees, 0 toward -z, 90 toward +x), where its front line is by the second along that way, from the middle of the stage (m); how low it hangs, how high it goes (m). */
export interface Squall { to: number; front: (t: number) => number; base: number; top: number }
/** A heap: how far ahead of the front line (behind it: less than 0), how far to the side, how high its middle is, how large (m). */
interface Heap { u: number; w: number; y: number; r: number; /** Its height for its breadth. */ flat: number; /** It climbs: the height it climbs through (m), and where it is in that at first (0 to 1). */ high?: number; from?: number; /** Under this it is cut off flat. */ foot?: number; /** It is of the ice at the top. */ ice?: boolean }
export interface Body extends Squall { colours: { /** Where the sun falls. */ sun: string; /** What the sky gives it, and what comes from below. */ sky: string; under: string; /** The air before it, far off. */ haze: string }; /** How far off all but a third of it is lost in the air (m). */ clear?: number; /** The sun still comes in under its edge: on the land farther ahead of its front line than this (m), and how strong (0 to 1). */ leak?: [number, number]; /** Its rain: its colour in the dark under the cloud and low down where light comes in from the side, and how far one sees in it (m). */ rain?: { dark: string; light: string; sight: number }; /** The seconds in which it grows to its full height. */ grows?: number; /** How fast it climbs (m/s). */ climb?: number; seed?: number; /** Lightning in it (ahead, side, up; m) and how bright, by the second. */ flash?: (t: number) => { at: V3; power: number }; /** How large a picture of it is made, for the size of what is shown (0.5). */ size?: number }
const rad = Math.PI / 180, clamp = (v: number) => Math.max(0, Math.min(1, v)), sm = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, num = (v: number) => v.toFixed(4), lin = (c: string) => new THREE.Color(c);
export const wayOf = (o: { to: number }): [number, number] => [Math.sin(o.to * rad), -Math.cos(o.to * rad)];
export const placeIn = (o: Squall, t: number, u: number, w: number, y: number): V3 => { const d = wayOf(o), f = o.front(t) + u; return [d[0] * f - d[1] * w, y, d[1] * f + d[0] * w]; };
/** The front line bends back toward its ends. */
const bow = (w: number) => -(w * w) / 26000;

/** The heaps of the storm and of the clouds round it. The storm is a line that goes on to both sides, tallest before us; before it the clouds grow larger and closer the nearer they are to it; behind it lies what it has left. */
function heapsOf(o: Body): Heap[] {
  const R = rng(o.seed ?? 3), H: Heap[] = [], B = o.base, span = o.top - B, W = 5700;
  // towers: how far back, to the side, how wide, how high (of all it reaches)
  const T: [number, number, number, number][] = [[-1050, -350, 820, 1], [-1450, 900, 700, 0.94], [-1000, 1850, 560, 0.7], [-1050, -1800, 600, 0.8], [-1100, 2850, 560, 0.62], [-1100, -2950, 560, 0.6], [-520, -1050, 380, 0.42], [-500, 500, 400, 0.5], [-560, 1500, 330, 0.36], [-1200, 3900, 620, 0.74], [-1300, -4050, 640, 0.7], [-1250, 5000, 520, 0.5], [-1200, -5050, 520, 0.52]];
  for (const [u, w, wd, k] of T) { const high = span * k, n = Math.round(high / (wd * 0.17)); for (let i = 0; i < n; i++) { const a = i * 2.4 + R(), q = 0.72 * Math.sqrt(R()); H.push({ u: u + Math.cos(a) * q * wd, w: w + Math.sin(a) * q * wd, y: B + 60, r: wd * (0.98 - 0.5 * q + 0.16 * R()), flat: 0.8, high, from: (i + 0.6 * R()) / n }); } }
  // what they stand in: a bank of heaps, higher in the middle
  for (let i = 0; i < 84; i++) { const w = (((i * 0.618) % 1) - 0.5) * 2 * W, e = 1 - 0.7 * (Math.abs(w) / W); H.push({ u: bow(w) * 0.7 - 500 - 1200 * ((i * 0.7549) % 1), w, y: B + 260 + 820 * e * R(), r: 380 + 200 * R(), flat: 0.85 }); }
  // the shelf, in two lips, not alike along its length; and torn cloud under it and before it
  for (let w = -W; w < W; w += 190) { const j = 70 * (R() - 0.5), e = 0.72 + 0.28 * Math.sin(w / 900 + 1) * Math.sin(w / 370); H.push({ u: bow(w) + 240 + j + 90 * Math.sin(w / 640), w, y: B - 70 + 34 * Math.sin(w / 800), r: (290 + 90 * R()) * e, flat: 0.36 }, { u: bow(w) - 60 + j, w: w + 90, y: B + 150, r: 400 + 110 * R(), flat: 0.5 }); }
  for (let i = 0; i < 90; i++) { const w = (R() - 0.5) * 2 * W; H.push({ u: bow(w) + 700 - 1500 * R(), w, y: B - 30 - 110 * R(), r: 150 + 200 * R(), flat: 0.36 }); }
  // the ceiling, ragged toward its back
  for (let u = -350; u > -2500; u -= 390) for (let w = -W; w < W; w += 430) { if (u < -1700 && R() < 0.35) continue; H.push({ u: bow(w) * 0.8 + u + 160 * (R() - 0.5), w: w + 160 * (R() - 0.5), y: B + 170 + 60 * R(), r: 430 + 150 * R(), flat: 0.44 }); }
  // the ice: from the towers' tops, streamed out to one side by the wind up there
  for (let i = 0; i < 115; i++) { const a = i * 2.39996, q = Math.sqrt((i + 0.5) / 115), u = -1300 + Math.cos(a) * q * (Math.cos(a) > 0 ? 1900 : 2700), w = Math.sin(a) * q * (Math.sin(a) > 0 ? 2600 : 5200) - 250, far = Math.max(0, -Math.sin(a)) * q; H.push({ u: u * (1 - 0.25 * far), w, y: o.top - 90 + 90 * q + 110 * far, r: 900 - 240 * q, flat: 0.34 - 0.17 * q - 0.06 * far, ice: true }); }
  // the clouds of the day before it: small and apart far off, large and nearly joined where it comes; and behind it, breaking up. All flat at the foot
  const cloud = (u: number, w: number, s: number, foot: number, n = 8) => { for (let j = 0; j < n; j++) { const a = j * 2.4 + R(), q = Math.sqrt((j + 0.2) / n); H.push({ u: u + Math.cos(a) * q * s * 1.4, w: w + Math.sin(a) * q * s * 2, y: foot + s * (0.75 - 0.5 * q) * (0.6 + 0.6 * R()), r: s * (0.95 - 0.4 * q), flat: 0.8, foot }); } };
  for (let i = 0; i < 92; i++) { const t = ((i * 0.618) % 1) ** 1.3, w = (((i * 0.7549) % 1) - 0.5) * 2 * W; cloud(850 + 7400 * t, w, lerpN(400, 190, t ** 0.7) * (0.65 + 0.6 * R()), B * (1.1 + 0.14 * R())); }
  for (let i = 0; i < 52; i++) { const t = (i * 0.618) % 1, w = (((i * 0.7549) % 1) - 0.5) * 2 * W; cloud(-2700 - 5500 * t, w, lerpN(380, 200, t) * (0.7 + 0.6 * R()), B * (1.12 + 0.2 * R())); }
  return H;
}
const lerpN = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where it rains, and how hard (0 to 1), as a map that belongs to the storm: along (u) and across (w). There is only this one rain: what hangs far off as a veil, what comes over the fields and what falls before our eyes is read from it. */
/** The showers under the cloud: across (m, 0: over us), half as wide as, from and to along the storm (behind its front line), how hard. One great one, whose edge is not far to our right, so that there is light beside it all the while; a faint one far off. */
const TRAILS: [number, number, number, number, number][] = [[-520, 1050, -50, -2700, 1], [2400, 620, -1500, -2900, 0.34]];
const RU = 128, RW = 232, RC = 35, RCW = 50, RU0 = -4000, RW0 = -5800, rains = new Map<number, { tex: THREE.DataTexture; at: (u: number, w: number) => number }>();
export function rainOf(seed = 3) {
  let m = rains.get(seed); if (m) return m; const D = new Uint8Array(RU * RW), n = (a: number, b: number, k: number) => vnoise(a + 900, b + 900, k + seed);
  for (let c = 0; c < RW; c++) for (let a = 0; a < RU; a++) { const w = RW0 + c * RCW, u = RU0 + a * RC - bow(w), wob = 210 * (n(w / 620, 1, 1) - 0.5) + 110 * (n(w / 210, 2, 2) - 0.5) + 40 * (n(w / 80, u / 200, 3) - 0.5), core = 0.55 + 0.45 * sm(0.3, 0.68, 0.65 * n(w / 520, u / 420, 4) + 0.35 * n(w / 190, u / 170, 5)); let k = 0; for (const [w0, half, u0, u1, how] of TRAILS) { const e = Math.hypot((w - w0) / half, (u - (u0 + u1) / 2) / ((u0 - u1) / 2)); k = Math.max(k, how * (w0 === -520 ? sm(1.13, 0.66, e + wob / 520) : sm(1.35, 0.05, e + wob / 420))); } D[c * RU + a] = 255 * k * core; }
  const tex = new THREE.DataTexture(D, RU, RW, THREE.RedFormat); tex.minFilter = tex.magFilter = THREE.LinearFilter, (tex.needsUpdate = true);
  m = { tex, at: (u, w) => { const x = Math.max(0, Math.min(RU - 1.001, (u - RU0) / RC)), z = Math.max(0, Math.min(RW - 1.001, (w - RW0) / RCW)), i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j; return ((D[j * RU + i] * (1 - f) + D[j * RU + i + 1] * f) * (1 - g) + (D[(j + 1) * RU + i] * (1 - f) + D[(j + 1) * RU + i + 1] * f) * g) / 255; } };
  rains.set(seed, m); return m;
}
/** How the rain is blown as it falls (m/s): along the storm's way, to its side, and down. The veil leans by it too. */
export const FALL = { along: 0.35, side: -4.9, down: 11.5 };
const RAINMAP = `uniform sampler2D rainR; float rainMap(vec2 uw){ vec2 u = (uw - vec2(${num(RU0)}, ${num(RW0)})) / vec2(${num(RU * RC)}, ${num(RW * RCW)}); return min(min(u.x, 1.0 - u.x), min(u.y, 1.0 - u.y)) < 0.0 ? 0.0 : texture(rainR, u).r; }`;
/** For the last step of a frame, which knows how far off everything is: the rain between the eye and what it sees. Needs \`bodyF\` and VN3. */
export const VEIL = (base: number) => `${RAINMAP} uniform vec4 bodyF, rainFl; uniform vec3 rainC, rainL; uniform vec2 rainW; uniform float rainK, rainT, rainA;
  // (A drop that comes down here was up there, farther to windward: so the whole shower leans, its edges and all that is in it, as the drops before our eyes do. It fades out in threads at its edge, and stands in its own spray on the ground.)
  float fallsAt(vec3 q){ vec2 g = vec2(q.x - 0.3 * q.y, q.z + ${num(FALL.side / FALL.down)} * q.y); float m = rainMap(g); if (m < 0.003) return 0.0; float t9 = q.y + 9.0 * rainT, fine = vn3(vec3(g.y / 44.0, q.x / 500.0, t9 / 520.0)), st = 0.6 * vn3(vec3(g.y / 420.0, q.x / 620.0, t9 / 2400.0)) + 0.4 * vn3(vec3(g.y / 150.0, q.x / 360.0, t9 / 1600.0 + 7.0)); m = smoothstep(0.38 * fine, 0.55 + 0.38 * fine, m); return m * smoothstep(${num(base + 210)}, ${num(base - 90)}, q.y) * (0.36 + 1.1 * smoothstep(0.25, 0.75, st) + 0.28 * fine + 1.1 * smoothstep(75.0, 0.0, q.y)); }
  vec4 veil(vec3 eye, vec3 ray, float len, float jit){ float L1 = min(len, 9500.0); if (ray.y > 0.0004) L1 = min(L1, (${num(base + 210)} - eye.y) / ray.y); float T = 1.0; vec3 s = vec3(0.0); const int N = 28;
    // (only where the band of rain is)
    float u0 = dot(eye.xz, bodyF.xy) - bodyF.z, du = dot(ray.xz, bodyF.xy), ta = (-3500.0 - u0) / (abs(du) < 1e-4 ? 1e-4 : du), tb = (150.0 - u0) / (abs(du) < 1e-4 ? 1e-4 : du), t0 = max(0.0, min(ta, tb)); L1 = min(L1, max(ta, tb)); if (L1 <= t0) return vec4(0.0, 0.0, 0.0, 1.0); float LL = L1 - t0, way = 0.0, much = 0.0;
    for (int i = 0; i < N; i++) { float f = (float(i) + jit) / float(N), t = t0 + LL * f * f; vec3 p = eye + ray * t, q = vec3(dot(p.xz, bodyF.xy) - bodyF.z, p.y, p.z * bodyF.x - p.x * bodyF.y); float d = fallsAt(q); if (d <= 0.0) continue; float a = 1.0 - exp(-d * rainK * LL * 2.0 * f / float(N)); vec3 fl = q - rainFl.xyz; vec3 c = mix(rainC, rainL, 0.12 + 0.62 * smoothstep(${num(base * 0.95)}, 0.0, q.y) + 0.26 * smoothstep(-900.0, -250.0, q.x) + 0.3 * smoothstep(12.0, 0.0, q.y)) * rainA + vec3(0.72, 0.8, 1.0) * rainFl.w * (0.32 * exp(-dot(fl, fl) / 400000.0) + 0.04); s += T * a * c; way += T * a * log(max(t, 8.0)); much += T * a; T *= 1.0 - a; if (T < 0.01) break; }
    // Nobody sees drops fall at 300 m: far rain is a grey that takes the land. Only what is near shows short leaning strokes: two sheets of them, at 70 and 20 m, each as fast as rain falls there, each as strong as there is rain at its distance (the drops themselves are the nearest)
    float az = atan(ray.x, -ray.z), el = ray.y, lean = dot(rainW, vec2(cos(az), sin(az))), x = az + lean * el, k = 1.0 - T, ld = much > 0.0 ? way / much : 6.8;
    float farOff = smoothstep(6.0, 7.0, ld), dash = farOff > 0.0 ? 0.6 * smoothstep(0.42, 0.8, vn3(vec3(x * 95.0, (el + rainT * 0.006) * 13.0, 3.0))) + 0.4 * smoothstep(0.42, 0.8, vn3(vec3(x * 210.0, (el + rainT * 0.007) * 24.0, 21.0))) - 0.32 : 0.0;
    vec2 on = max(vec2(0.0), 1.0 - abs(ld - vec2(4.25, 3.0)) / vec2(1.3, 1.5));
    float tex = on.x * (smoothstep(0.45, 0.85, vn3(vec3(x * 430.0, (el + rainT * 0.17) * 24.0, 9.0))) - 0.3) + on.y * (smoothstep(0.45, 0.85, vn3(vec3(x * 330.0, (el + rainT * 0.55) * 13.0, 13.0))) - 0.3);
    s *= 1.0 + 0.34 * tex * smoothstep(0.1, 0.8, k) - 0.2 * dash * farOff; T = clamp((T - 0.05) / 0.95, 0.0, 1.0) * (1.0 - 0.2 * tex * k);
    return vec4(s, T); }`;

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
  /** For the last step of a frame (VEIL). */
  veil: Record<string, THREE.IUniform>;
  shadow: Record<"bodyT" | "bodyF" | "bodyLo" | "bodyBig" | "bodySun" | "bodyLeak", THREE.IUniform>;
  constructor(public o: Body, sd: THREE.Vector3) {
    this.heaps = heapsOf(o), (this.y0 = o.base - 380);
    const d = wayOf(o), b = (this.block = new THREE.Data3DTexture(this.out, NU, NY, NW)), C = o.colours;
    (b.format = THREE.RGBAFormat), (b.minFilter = b.magFilter = THREE.LinearFilter), (this.sun = [sd.x * d[0] + sd.z * d[1], sd.y, -sd.x * d[1] + sd.z * d[0]]);
    this.shadow = { bodyT: { value: b }, bodyF: { value: new THREE.Vector4(d[0], d[1], 0, 1) }, bodyLo: { value: new THREE.Vector3(U0, this.y0, W0) }, bodyBig: { value: new THREE.Vector3(NU * CU, NY * CY, NW * CU) }, bodySun: { value: sd }, bodyLeak: { value: new THREE.Vector2(...(o.leak ?? [0, 0])) } };
    const rn = o.rain ?? { dark: "#55626c", light: "#96a2a6", sight: 240 }; this.veil = { rainR: { value: rainOf(o.seed).tex }, bodyF: this.shadow.bodyF, rainFl: { value: new THREE.Vector4() }, rainC: { value: lin(rn.dark) }, rainL: { value: lin(rn.light) }, rainK: { value: 1 / rn.sight }, rainW: { value: new THREE.Vector2(d[0] * FALL.along - d[1] * FALL.side, d[1] * FALL.along + d[0] * FALL.side).divideScalar(FALL.down) }, rainT: { value: 0 }, rainA: { value: 1 } };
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
              vec3 fl = q - flash.xyz; col += vec3(0.78, 0.85, 1.0) * flash.w * (exp(-dot(fl, fl) / 260000.0) * (0.4 + 2.2 * n * n) * 0.95 + exp(-dot(fl, fl) / 2400000.0) * (0.08 + 0.7 * n * n) + 0.02);
              float a = 1.0 - exp(-d * dt / 46.0); col = mix(ch, col, exp(-t / ${num(o.clear ?? 14000)})); sum += left * a * col; left *= 1.0 - a; }
            t += dt; }
          // a high thin sheet over all of it, that goes along: thick where the storm is, in tatters before and behind
          if (left > 0.02 && r.y > 0.006) { float ts = (5700.0 - eye.y) / r.y; vec3 q = own(eye + r * ts); float cov = q.x > 0.0 ? mix(0.5, 1.0, smoothstep(8500.0, 300.0, q.x)) : mix(1.0, 0.42, smoothstep(-2400.0, -8000.0, q.x)), f = 0.46 * vn3(vec3(q.x / 3100.0, q.z / 2100.0, 1.5)) + 0.28 * vn3(vec3(q.x / 1250.0 + 9.0, q.z / 760.0, 2.5)) + 0.16 * vn3(vec3(q.x / 560.0, q.z / 330.0 + 5.0, 3.5)) + 0.1 * vn3(vec3(q.x / 240.0, q.z / 150.0, 4.5)), a = smoothstep(1.02 - cov, 1.36 - cov, f) * 0.94, lt = smoothstep(0.75, 0.3, f) * (1.0 - 0.55 * smoothstep(3500.0, 200.0, abs(q.x + 900.0)));
            vec3 col = ck * (0.72 + 0.3 * f) * mix(0.75, 1.0, dark) + cs * lt * (0.2 + 0.5 * pow(mu, 5.0)); col = mix(ch, col, exp(-ts / 30000.0)); sum += left * a * col; left *= 1.0 - a; }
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
    const f = this.o.flash?.(t), rot = cam.matrixWorldInverse.clone().setPosition(0, 0, 0); if (f) u.flash.value.set(...f.at, f.power), this.veil.rainFl.value.copy(u.flash.value); (this.veil.rainT.value = t), (this.veil.rainA.value = dark); this.uniforms.bodyVP.value.multiplyMatrices(cam.projectionMatrix, rot);
    const was = r.getRenderTarget(), dirty = r.shadowMap.needsUpdate; (r.shadowMap.needsUpdate = false), r.setRenderTarget(this.to), r.render(this.scene, this.flat), r.setRenderTarget(was), (r.shadowMap.needsUpdate = dirty);
  }
}
/** For the sky's shader: the storm laid over the colour behind it. */
export const BODY = `uniform sampler2D bodyPic; uniform mat4 bodyVP;
vec3 bodied(vec3 r, vec3 c){ vec4 p = bodyVP * vec4(r, 1.0); if (p.w <= 0.0) return c; vec2 u = p.xy / p.w * 0.5 + 0.5, e = 0.75 / vec2(textureSize(bodyPic, 0)); vec4 s = 0.25 * (texture(bodyPic, u + e) + texture(bodyPic, u - e) + texture(bodyPic, u + vec2(e.x, -e.y)) + texture(bodyPic, u + vec2(-e.x, e.y))); return s.rgb + c * (1.0 - s.a); }`;
/** For the land: how much of the sun gets through it. */
export const BODYSHADE = `uniform highp sampler3D bodyT; uniform vec4 bodyF; uniform vec3 bodyLo, bodyBig, bodySun; uniform vec2 bodyLeak;
float throughBody(vec3 p){ if (bodyF.w <= 0.0) return 1.0; vec3 q = p + bodySun * (bodyLo.y + 40.0 - p.y) / bodySun.y, b = vec3(dot(q.xz, bodyF.xy) - bodyF.z - bodyLo.x, 40.0, q.z * bodyF.x - q.x * bodyF.y - bodyLo.z) / bodyBig; if (min(b.x, b.z) < 0.0 || max(b.x, b.z) > 1.0) return 1.0; float through = mix(0.05, 1.0, smoothstep(0.08, 0.75, texture(bodyT, b).g)), ahead = dot(p.xz, bodyF.xy) - bodyF.z; return max(through, bodyLeak.y * smoothstep(bodyLeak.x - 45.0, bodyLeak.x + 45.0, ahead + 22.0 * sin(p.x * 0.031 + 0.7 * sin(p.z * 0.023)))); }`;
/** The same rain close to, in single strokes: they are there only where the storm's own map of its rain says so (so the first are seen where its edge is, coming), as thin and as pale as the veil behind them. `reach`: how far round the eye (m). */
export function drops(o: Squall & { seed?: number; n: number; reach: number; colour: string; long?: number; thin?: number; light: (t: number) => number }): Live {
  const R = rng(5 + o.n), d = wayOf(o), g = new THREE.InstancedBufferGeometry(), S = o.reach, Y = Math.min(46, S * 0.9); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)), g.setIndex([0, 1, 2, 0, 2, 3]), g.setAttribute("who", new THREE.InstancedBufferAttribute(Float32Array.from({ length: o.n * 4 }, () => R()), 4)), (g.instanceCount = o.n);
  const u = { front: { value: 0 }, how: { value: 1 }, colour: { value: lin(o.colour) }, rainR: { value: rainOf(o.seed).tex } }, m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...AIR, ...u },
    vertexShader: `uniform float windT, front; attribute vec4 who; varying float a, pale; ${RAINMAP}
      void main() { float k = 0.85 + 0.3 * who.w; vec3 v = vec3(${num(d[0] * FALL.along - d[1] * FALL.side)}, ${num(-FALL.down)}, ${num(d[1] * FALL.along + d[0] * FALL.side)}) * k, e = cameraPosition, b = vec3(${num(2 * S)}, ${num(Y)}, ${num(2 * S)}), c = who.xyz * b + v * windT; c = mod(c - e + b * 0.5, b) - b * 0.5 + e; vec3 dir = normalize(v + vec3(0.4 * (who.x - 0.5), 0.0, 0.4 * (who.z - 0.5))), side = normalize(cross(dir, normalize(c - e))); float far = distance(c, e), m = rainMap(vec2(dot(c.xz, vec2(${num(d[0])}, ${num(d[1])})) - front, c.z * ${num(d[0])} - c.x * ${num(d[1])}));
        a = step(fract(who.w * 7.31) * 0.92 + 0.03, m) * step(${num(o.reach < 40 ? 1.6 : 18)}, far) * step(far, ${num(S)}); vec3 p = c + (dir * position.y * ${num(o.long ?? 0.75)} * k + side * position.x * (${num(0.0011 * (o.thin ?? 1))} + ${num(0.00042 * (o.thin ?? 1))} * far)) * a; pale = smoothstep(${num(S * 0.9)}, ${num(S * 0.12)}, far); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: "uniform vec3 colour; uniform float how; varying float a, pale; void main() { if (a < 0.5) discard; gl_FragColor = vec4(colour * how * mix(0.6, 0.88, pale), 1.0); }" }), mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false, (mesh.renderOrder = 6), (mesh.userData.unmirrored = true); return { meshes: [mesh], tick(t) { u.front.value = o.front(t), (u.how.value = o.light(t)); } };
}
/** Where drops hit: a small crown that is gone in a fifth of a second, now here, now there, only where it rains. `lift`: how high the grass stands there (m). */
export function splashes(o: Squall & { seed?: number; n: number; reach: number; from: V3; y: (x: number, z: number) => number; lift: (x: number, z: number) => number; colour: string; light: (t: number) => number }): Live {
  const R = rng(77), d = wayOf(o), g = new THREE.InstancedBufferGeometry(), at = new Float32Array(o.n * 3), who = Float32Array.from({ length: o.n * 4 }, () => R()), S = [[0, 1.15], [-0.62, 0.8], [0.62, 0.8], [-1.05, 0.34], [1.05, 0.34]], pos: number[] = []; for (const [x, h] of S) pos.push(x * 0.22 - 0.1, 0, 0, x * 0.22 + 0.1, 0, 0, x, h, 0);
  for (let i = 0; i < o.n; i++) { const a = R() * Math.PI * 2, r = 2.6 + (o.reach - 2.6) * R() ** 0.7, x = o.from[0] + Math.cos(a) * r, z = o.from[2] + Math.sin(a) * r; at.set([x, o.y(x, z) + o.lift(x, z) * (0.5 + 0.5 * R()), z], i * 3); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), g.setAttribute("who", new THREE.InstancedBufferAttribute(who, 4)), g.setAttribute("at", new THREE.InstancedBufferAttribute(at, 3)), (g.instanceCount = o.n);
  const u = { front: { value: 0 }, how: { value: 1 }, colour: { value: lin(o.colour) }, rainR: { value: rainOf(o.seed).tex } }, m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...AIR, ...u },
    vertexShader: `uniform float windT, front; attribute vec4 who; attribute vec3 at; varying float a; ${RAINMAP}
      void main() { float per = 0.5 + 0.9 * who.x, age = fract(windT / per + who.y) * per / 0.2, m = rainMap(vec2(dot(at.xz, vec2(${num(d[0])}, ${num(d[1])})) - front, at.z * ${num(d[0])} - at.x * ${num(d[1])})); a = step(age, 1.0) * step(who.z * 0.95 + 0.02, m); vec3 to = at - cameraPosition, side = normalize(cross(vec3(0.0, 1.0, 0.0), to)); float k = (0.035 + 0.045 * who.w) * (1.0 + 0.03 * length(to)) * a; gl_Position = projectionMatrix * viewMatrix * vec4(at + side * position.x * k * (0.6 + 1.3 * age) + vec3(0.0, position.y * k * (0.5 + 2.2 * age * (1.0 - age) + 0.3), 0.0), 1.0); }`,
    fragmentShader: "uniform vec3 colour; uniform float how; varying float a; void main() { if (a < 0.5) discard; gl_FragColor = vec4(colour * how, 1.0); }" }), mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false, (mesh.renderOrder = 6), (mesh.userData.unmirrored = true); return { meshes: [mesh], tick(t) { u.front.value = o.front(t), (u.how.value = o.light(t)); } };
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
  // (the line itself is at a place, so that rain before it dims it; its glow is not)
  const part = (k: 0 | 1) => { const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: !k, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: "attribute vec3 at; varying vec3 q; void main() { q = at; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }", fragmentShader: `varying vec3 q; uniform float on; void main() { if (q.z ${k ? "<" : ">"} 0.5) discard; float e = 1.0 - abs(q.x); gl_FragColor = vec4(${k ? "vec3(0.34, 0.45, 0.9) * 1.1 * e * e" : "vec3(15.0, 16.0, 19.0) * smoothstep(0.0, 0.6, e)"} * q.y * on, 1.0); }` })); mesh.frustumCulled = false, (mesh.renderOrder = 4 + k); return mesh; }, both = [part(0), part(1)];
  return { meshes: both, tick(t) { u.on.value = o.on(t); for (const q of both) q.visible = u.on.value > 0.004; } };
}
