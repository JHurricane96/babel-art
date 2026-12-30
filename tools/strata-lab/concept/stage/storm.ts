// A thunderstorm as a body of cloud, not a picture on the sky: a tower with a crown of heaps and lesser towers
// beside it, an anvil spread over the land, a low shelf at the front, rain under it. The sun lights it, it shades
// itself, lightning lights it from inside, and it moves. It is far off, so it is drawn by direction, onto a picture
// of its own that the sky then shows: that picture can be small, and live it need not be made anew every frame.
import * as THREE from "three";
import { VN3, rough } from "./wind";

export interface Storm {
  /** Where its middle stands: degrees from -z toward +x, and kilometres off. */
  az: number;
  far: number;
  /** Kilometres: how high the tower goes, and how low the cloud hangs. */
  top: number;
  base: number;
  /** How far below the camera the land under it lies (km): where its rain ends (0). */
  under0?: number;
  /** Colours of the light on it (sun, and what the sky and land send back), and of its dark underside and its rain. */
  sun: string;
  sky: string;
  under: string;
  rain: string;
  /** Light it from here (degrees, as the sun's) and not from where the sun is: a side light shows its forms. */
  lit?: { az: number; el: number };
  /** How far its towers lean and wander as they climb (0: they stand upright, which shows as straight joins from some sides; about 1). */
  loose?: number;
  /** Turn all of it round by so many degrees: as seen toward `az` it is then what it was toward `az - turn` (its towers stand to the east of it, which is to one side only when one
   * looks north). */
  turn?: number;
  /** How far the shelf thins out and frays toward its two ends (0: it ends as it is, which shows if one looks there; 1). */
  ends?: number;
  /** How fast it moves: 1 is about life; more shows. */
  pace?: number;
  /** Where the picture of it looks (degrees), and how many pixels across. */
  view?: { az: number; wide: number; low: number; high: number };
  px?: number;
  /** Lightning strikes here (km), and its light is kept in a picture of its own (`lightning`), for whoever lays the two together: then a flash does not ask for the storm to be drawn anew. */
  apart?: [number, number, number];
}
/** Heaps of round cells inside a cube that repeats: big ones in red, all sizes together in green, small ones in blue. */
let heaps: THREE.Data3DTexture | undefined;
export function cells() {
  if (heaps) return heaps;
  const N = 64,
    octave = (cellsAcross: number, seed: number) => {
      const n = cellsAcross,
        pt = new Float32Array(n * n * n * 3);
      let a = seed;
      for (let i = 0; i < pt.length; i++) {
        a = (a + 0x6d2b79f5) | 0;
        const t = Math.imul(a ^ (a >>> 15), 1 | a);
        pt[i] = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      }
      const o = new Float32Array(N ** 3),
        k = n / N;
      for (let z = 0; z < N; z++)
        for (let y = 0; y < N; y++)
          for (let x = 0; x < N; x++) {
            const [px, py, pz] = [(x + 0.5) * k, (y + 0.5) * k, (z + 0.5) * k],
              [cx, cy, cz] = [Math.floor(px), Math.floor(py), Math.floor(pz)];
            let best = 9;
            for (let c = -1; c <= 1; c++)
              for (let b = -1; b <= 1; b++)
                for (let d = -1; d <= 1; d++) {
                  const q = (((cz + c + n) % n) * n * n + ((cy + b + n) % n) * n + ((cx + d + n) % n)) * 3,
                    e = (cx + d + pt[q] - px) ** 2 + (cy + b + pt[q + 1] - py) ** 2 + (cz + c + pt[q + 2] - pz) ** 2;
                  if (e < best) best = e;
                }
            o[(z * N + y) * N + x] = 1 - Math.min(1, Math.sqrt(best));
          }
      return o;
    },
    [a, b, c] = [octave(4, 3), octave(8, 5), octave(16, 7)],
    v = new Uint8Array(N ** 3 * 4);
  for (let i = 0; i < a.length; i++) v.set([a[i] * 255, (a[i] * 0.55 + b[i] * 0.3 + c[i] * 0.15) * 255, (b[i] * 0.6 + c[i] * 0.4) * 255, 255], i * 4);
  heaps = new THREE.Data3DTexture(v, N, N, N);
  heaps.format = THREE.RGBAFormat;
  heaps.wrapS = heaps.wrapT = heaps.wrapR = THREE.RepeatWrapping;
  heaps.minFilter = heaps.magFilter = THREE.LinearFilter;
  heaps.needsUpdate = true;
  return heaps;
}

const CLOUD = `${VN3}
uniform highp sampler3D heaps; uniform vec3 mid, sunDir; uniform float T, top, base, loose, ends; uniform vec2 round1;
vec2 own(vec2 v){ return vec2(v.x * round1.x + v.y * round1.y, v.y * round1.x - v.x * round1.y); }
/** Heaps of cloud about 0, from -0.5 to 0.5; they climb and drift. */
float heap(vec3 p, bool fine){ vec3 u = p - vec3(0.015, 0.022, 0.0) * T; float n = texture(heaps, u * vec3(0.15, 0.17, 0.15)).g; if (fine) n = mix(n, texture(heaps, u * 0.6 + 0.3).g, 0.34); return clamp((n - 0.24) * 1.9, 0.0, 1.0) - 0.5; }
/** How thick the cloud is at a place (km), 0 to 1. \`gap\`: about how far off the nearest cloud is; \`rain\`: how hard it rains there. */
float cloud(vec3 p, bool fine, out float gap, out float rain) {
  vec3 q = p - mid; q.xz = own(q.xz); float R = length(q.xz), H = top - base, h = (p.y - base) / H; rain = 0.0;
  // the tower: wide at the foot, drawn in, wide again where it meets the anvil; it leans with the wind aloft
  vec2 lean = q.xz + vec2(1.0, -0.2) * h * h; float r = 2.2 - 0.95 * smoothstep(0.0, 0.5, h) + 0.7 * smoothstep(0.55, 1.0, h);
  float d = min(r - length(lean * vec2(0.86, 1.0)), min(p.y - base, (top + 0.15 - p.y) * 1.2));
  // lesser towers on the sunny side, each lower than the last
  for (int i = 0; i < 4; i++) { float f = float(i), t = (0.7 - 0.155 * f + 0.05 * sin(f * 5.0)) * H, y = p.y - base; vec2 c = q.xz - vec2(2.6 + 1.8 * f, 0.4 + 0.5 * f + 0.4 * sin(f * 3.0)); float w = 1.25 - 0.12 * f;
    // (none stands straight, none is as thick all the way up, and each is out of line with the next)
    if (loose > 0.0) { float k = f * 7.3; c -= loose * vec2(0.34 * sin(k + 1.0) * y + 1.5 * (vn3(vec3(k, y * 0.75, 2.0)) - 0.5), 0.9 * sin(k * 1.7) + 0.3 * cos(k) * y + 1.9 * (vn3(vec3(k + 5.0, y * 0.6, 8.0)) - 0.5)); w += loose * (0.18 + 0.75 * (vn3(vec3(k + 2.0, y * 1.15, 5.0)) - 0.45)); }
   
    d = max(d, min(y, w - length(vec3(c.x, max(0.0, y - t + w), c.y)))); }
  float dens = 0.0; gap = -d - 0.5; if (d > -0.55) dens = clamp((d + 1.1 * heap(p, fine)) / 0.14, 0.0, 1.0);
  // the anvil: thin, wide, combed out by the wind up there
  float RA = length(q.xz * vec2(0.6, 1.0) + vec2(1.0, -1.0)), thick = 0.1 + 0.5 * exp(-RA * 0.4), a = min(thick - abs(p.y - (top - 0.15 + 0.05 * R)), (7.6 - RA) * 0.4); gap = min(gap, max(0.0, -a - 0.12));
  if (a > -0.15) { float comb = 0.6 * vn3(vec3(q.x * 0.32 - T * 0.006, q.z * 1.2, 7.0)) + 0.4 * vn3(vec3(q.x * 0.9 - T * 0.01, q.z * 3.6, 11.0 + p.y * 2.0)); dens = max(dens, 0.5 * clamp((a + 0.42 * (comb - 0.62)) / 0.3, 0.0, 1.0)); }
  // the underside, and the shelf at its front: a lip that hangs lower, in layers
  if (p.y < base + 1.0) { float low = vn3(vec3(p.xz * 0.5, 3.0)), wob = vn3(vec3(p.xz * 1.6 + 9.0 - T * 0.03, 5.0 + T * 0.02)), edge = 5.6 + 1.6 * (low - 0.5) + 0.35 * (wob - 0.5), lip = smoothstep(edge - 1.5, edge - 0.1, R);
    float under = base - 0.34 * lip + 0.14 * (wob - 0.5) * (1.0 - lip), over = base + 0.62 - 0.72 * lip * lip + 0.5 * (low - 0.4) + 0.3 * (wob - 0.5), v = min((edge - R) * 0.8, min((p.y - under) * 1.6, over - p.y)); if (ends > 0.0) { float e1 = smoothstep(0.42, 1.0, abs(q.x) / edge); v -= ends * e1 * (0.2 + 0.75 * vn3(vec3(p.xz * 0.9 - T * 0.02, 13.0 + p.y * 1.6))); } gap = min(gap, max(0.0, -v - 0.12));
    if (v > -0.2) dens = max(dens, clamp((v + 0.16 * heap(p * 1.9, fine) + 0.075 * lip * (vn3(vec3(p.xz * 0.45, (p.y + 0.11 * R) * 8.0)) + 0.6 * vn3(vec3(p.xz * 1.3, (p.y + 0.11 * R) * 21.0)) - 0.8) * 3.2) / 0.1, 0.0, 1.0));
    if (p.y < base && R < edge - 0.4) { vec2 g = q.xz + vec2(0.5, 0.1) * (base - p.y); rain = smoothstep(edge - 0.6, edge - 2.4, R) * smoothstep(0.36, 0.7, 0.6 * vn3(vec3(g * 0.8, 21.0 + T * 0.01)) + 0.4 * vn3(vec3(g * 2.4, 25.0))) * (0.45 + 0.8 * vn3(vec3(g * 8.0, 28.0 + p.y * 0.8 + T * 0.5))); gap = 0.0; } }
  else gap = min(gap, R < 6.8 ? p.y - base - 0.9 : R - 5.6);
  return dens;
}`;

/** The storm's picture, and how the sky reads it. */
export class StormSky {
  private to: THREE.WebGLRenderTarget;
  private m: THREE.ShaderMaterial;
  private scene = new THREE.Scene();
  private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  uniforms: Record<string, THREE.IUniform>;
  constructor(
    public s: Storm,
    sunDir: THREE.Vector3,
    lin: (c: string) => THREE.Color,
  ) {
    const v = s.view ?? { az: 0, wide: 130, low: -3, high: 62 },
      deg = Math.PI / 180,
      px = s.px ?? 960,
      view = new THREE.Vector4((v.az - v.wide / 2) * deg, v.low * deg, v.wide * deg, (v.high - v.low) * deg);
    const apart = s.apart;
    this.to = new THREE.WebGLRenderTarget(px, Math.round((px * (v.high - v.low)) / v.wide), { count: apart ? 2 : 1, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    this.uniforms = { storm: { value: this.to.texture }, stormView: { value: view }, ...(apart ? { lightning: { value: this.to.textures[1] } } : {}) };
    this.m = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
      ...(apart ? { glslVersion: THREE.GLSL3 } : {}),
      uniforms: {
        rough: { value: rough() },
        heaps: { value: cells() },
        view: { value: view },
        mid: { value: new THREE.Vector3(Math.sin(s.az * deg) * s.far, 0, -Math.cos(s.az * deg) * s.far) },
        sunDir: { value: s.lit ? new THREE.Vector3(Math.sin(s.lit.az * deg) * Math.cos(s.lit.el * deg), Math.sin(s.lit.el * deg), -Math.cos(s.lit.az * deg) * Math.cos(s.lit.el * deg)) : sunDir },
        T: { value: 0 },
        floor0: { value: -(s.under0 ?? 0) },
        top: { value: s.top },
        base: { value: s.base },
        loose: { value: s.loose ?? 0 },
        ends: { value: s.ends ?? 0 },
        round1: { value: new THREE.Vector2(Math.cos((s.turn ?? 0) * deg), Math.sin((s.turn ?? 0) * deg)) },
        cs: { value: lin(s.sun) },
        ck: { value: lin(s.sky) },
        cu: { value: lin(s.under) },
        cr: { value: lin(s.rain) },
        flash: { value: apart ? new THREE.Vector4(...apart, 1) : new THREE.Vector4() },
      },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `${apart ? "layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; " : ""}varying vec2 vUv; uniform vec4 view, flash; uniform float floor0; uniform vec3 cs, ck, cu, cr; ${CLOUD}
        void main(){
          float az = view.x + vUv.x * view.z, el = view.y + vUv.y * view.w; vec3 r = vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el));
          float t = 2.6, t1 = min(19.0, r.y > 0.001 ? (top + 0.7) / r.y : 19.0); vec3 sum = vec3(0.0)${apart ? ", struck = vec3(0.0)" : ""}; float left = 1.0;
          float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), mu = max(0.0, dot(r, sunDir)), glow = 0.9 + 0.5 * pow(mu, 6.0); t += 0.1 * jit;
          for (int i = 0; i < 110; i++) {
            vec3 p = r * t; if (t > t1 || p.y < floor0 - 0.05) break; float rain, gap, c = cloud(p, true, gap, rain), dt = c > 0.0 ? 0.085 + 0.004 * t : rain > 0.0 ? 0.2 : max(0.11, 0.8 * gap);
            if (c > 0.004) {
              // what the sun loses on its way in
              float deep = 0.0, w = 0.13, at = 0.0, x, g; for (int j = 0; j < 5; j++) { at += w; deep += w * cloud(p + sunDir * at, j < 2, g, x); w *= 1.7; }
              float h = clamp((p.y - base) / (top - base), 0.0, 1.0), lit = 0.72 * exp(-deep * 6.5) + 0.28 * exp(-deep * 1.4);
              vec3 col = cs * lit * glow * mix(mix(0.03, 0.55, smoothstep(0.0, 7.0, own(p.xz - mid.xz).x)), 1.0, smoothstep(0.1, 0.34, h)) + mix(cu, ck, smoothstep(0.0, 0.55, h));
              // the shelf is laid down in layers, dark and less dark
              float R = length(p.xz - mid.xz), y1 = p.y + 0.1 * R; col *= mix(0.45 + 1.1 * smoothstep(0.25, 0.75, 0.65 * vn3(vec3(p.xz * 0.35, y1 * 6.5)) + 0.35 * vn3(vec3(p.xz * 1.1, y1 * 17.0))), 1.0, smoothstep(0.1, 0.25, h)); col += ck * 0.55 * smoothstep(0.06, 0.17, h) * (1.0 - smoothstep(0.17, 0.3, h)) * smoothstep(3.0, 5.0, R);
              ${apart ? "" : "if (flash.w > 0.0) "}{ vec3 e = p - flash.xyz; ${apart ? "struck += left * (1.0 - exp(-c * dt * 13.0)) *" : "col +="} vec3(0.75, 0.82, 1.0) * flash.w * (exp(-dot(e, e) * 0.55) + 0.12 * exp(-dot(e, e) * 0.07)); }
              float a = 1.0 - exp(-c * dt * 13.0); sum += left * a * col; left *= 1.0 - a;
            }
            if (rain > 0.01) { float a = 1.0 - exp(-rain * dt * 0.5); vec3 col = cr * (0.75 + 0.5 * smoothstep(base, 0.0, p.y)); if (flash.w > 0.0) { vec3 e = p - flash.xyz; ${apart ? "struck += left * a *" : "col +="} vec3(0.7, 0.8, 1.0) * 0.25 * flash.w * exp(-dot(e.xz, e.xz) * 0.35); } sum += left * a * col; left *= 1.0 - a; }
            if (left < 0.012) break; t += dt;
          }
          ${apart ? "o0 = vec4(sum, 1.0 - left); o1 = vec4(struck, 1.0);" : "gl_FragColor = vec4(sum, 1.0 - left);"}
        }`,
    });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m);
    q.frustumCulled = false;
    this.scene.add(q);
  }
  /** Draw it as it is at `t` seconds, with lightning at a place in it (km) as bright as `flash`. */
  draw(r: THREE.WebGLRenderer, t: number, flash = 0, at: [number, number, number] = [0, 0, 0]) {
    this.m.uniforms.T.value = 40 + t * (this.s.pace ?? 1);
    if (!this.s.apart) this.m.uniforms.flash.value.set(...at, flash);
    const was = r.getRenderTarget(),
      dirty = r.shadowMap.needsUpdate;
    r.shadowMap.needsUpdate = false;
    r.setRenderTarget(this.to);
    r.render(this.scene, this.flat);
    r.setRenderTarget(was);
    r.shadowMap.needsUpdate = dirty;
  }
}
/** For the sky's shader: the storm laid over the colour behind it. */
export const STORM = `uniform sampler2D storm; uniform vec4 stormView;
vec3 stormy(vec3 r, vec3 c){ vec2 u = vec2(mod(atan(r.x, -r.z) - stormView.x, 6.2831853), asin(clamp(r.y, -1.0, 1.0)) - stormView.y) / stormView.zw; vec4 s = texture2D(storm, u); float in1 = smoothstep(0.0, 0.03, u.x) * smoothstep(1.0, 0.97, u.x) * step(0.0, u.y) * smoothstep(1.0, 0.94, u.y); return mix(c, s.rgb + c * (1.0 - s.a), in1); }`;
/** The same, with the lightning's light from its own picture, as bright as `struck` (Storm.apart). */
export const STORM_APART = STORM.replace("uniform sampler2D storm;", "uniform sampler2D storm, lightning; uniform float struck;").replace("s.rgb + c", "s.rgb + struck * texture2D(lightning, u).rgb + c");
