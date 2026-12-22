// The same stage drawn in another style. `clean` is the stage as it is. The others start from the same
// models, light and air, and change how the picture is made:
//   ink    two tones of light on flat colour, and drawn lines where forms and colours meet
//   paint  brushwork: patches of colour that follow the forms, with the bristles' relief
//   pixel  drawn small, in a palette taken from the picture itself, and blown up square
import * as THREE from "three";
import { AIR, SWAY } from "./wind";

export type Look = "clean" | "ink" | "paint" | "pixel";
export const LOOKS: Look[] = ["clean", "ink", "paint", "pixel"];

/** Light in two tones instead of a slope from light to dark. Call before any material is compiled. */
export function twoTone() {
  const from = "vec3 irradiance = dotNL * directLight.color;",
    chunk = THREE.ShaderChunk.lights_lambert_pars_fragment;
  if (!chunk.includes(from)) throw new Error("three's Lambert shader has changed");
  THREE.ShaderChunk.lights_lambert_pars_fragment = chunk.replace(from, `dotNL = 0.1 * smoothstep( 0.02, 0.05, dotNL ) + 0.62 * smoothstep( 0.2, 0.24, dotNL );\n\t${from}`);
}

/** Noise that keeps to the things in the picture, not to the glass: it hangs in the world, and its grain
 * is chosen by how far off a place is, so that it always looks as fine. `f` is in units of 1/1600 of the
 * picture's width. Without it a style's grain stands still while the world slides by behind. */
const SOLID = `
uniform mat4 inv; uniform vec3 eye; uniform float unit;
float h31(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float vn3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y), mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z); }
vec4 place(vec2 uv){ float D = texture2D(dep, uv).r; vec4 p = inv * vec4(uv * 2.0 - 1.0, min(D, 0.999999) * 2.0 - 1.0, 1.0); vec3 q = p.xyz / p.w; return D >= 1.0 ? vec4(normalize(q - eye) * 3000.0, 3000.0) : vec4(q, distance(q, eye)); }
float solid(vec4 p, vec3 st, float f){ float u = log2(p.w * unit), b = floor(u), t = u - b; vec3 q = p.xyz * st * f; return 0.5 + (mix(vn3(q * exp2(-b)), vn3(q * exp2(-b - 1.0) + 17.0), t) - 0.5) / sqrt(t * t + (1.0 - t) * (1.0 - t)); }`;
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

/** Steps over the whole picture. Shaders and pictures are kept from one frame to the next. */
class Steps {
  private made: THREE.WebGLRenderTarget[] = [];
  private at = 0;
  private shaders = new Map<string, { m: THREE.ShaderMaterial; s: THREE.Scene }>();
  sides?: { hard: THREE.ShaderMaterial; soft: THREE.ShaderMaterial };
  constructor(public r: THREE.WebGLRenderer) {}
  begin(r: THREE.WebGLRenderer) {
    this.r = r;
    this.at = 0;
  }
  to(w: number, h: number, type: THREE.TextureDataType = THREE.UnsignedByteType, plain = false) {
    const i = this.at++;
    if (this.made[i]) return this.made[i]; // (the same steps every frame)
    const f = plain ? THREE.NearestFilter : THREE.LinearFilter;
    return (this.made[i] = new THREE.WebGLRenderTarget(w, h, { type, minFilter: f, magFilter: f, depthBuffer: plain }));
  }
  run(frag: string, u: Record<string, unknown>, to: THREE.WebGLRenderTarget | null) {
    let k = this.shaders.get(frag);
    if (!k) {
      const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, uniforms: Object.fromEntries(Object.keys(u).map((n) => [n, { value: null }])), vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: frag }),
        q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m),
        s = new THREE.Scene();
      q.frustumCulled = false;
      s.add(q);
      this.shaders.set(frag, (k = { m, s }));
    }
    for (const [n, v] of Object.entries(u)) k.m.uniforms[n].value = v;
    this.r.setRenderTarget(to);
    this.r.render(k.s, flat);
  }
}
/** What `SOLID` needs to know. */
const where = (x: Scene, w: number, h: number) => ({
  dep: x.depth,
  inv: new THREE.Matrix4().multiplyMatrices(x.cam.matrixWorld, x.cam.projectionMatrixInverse),
  eye: x.cam.position,
  unit: (2 * Math.tan((x.cam.fov * Math.PI) / 360) * w) / (1600 * h),
});

export interface Scene {
  renderer: THREE.WebGLRenderer;
  world: THREE.Scene;
  cam: THREE.PerspectiveCamera;
  mats: Record<string, THREE.Material>;
  sky: THREE.Mesh;
  /** The finished picture, and how far everything in it is. */
  img: THREE.Texture;
  depth: THREE.Texture;
  /** The size of `img`. */
  W: number;
  H: number;
}

/** Which way each surface faces, with 0 in alpha for leaves and grass (they get no inner lines). */
function facing({ renderer, world, cam, mats, sky, W, H }: Scene, st: Steps) {
  const t = st.to(W, H, THREE.UnsignedByteType, true),
    made = (leafy: number) =>
      new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...AIR }, vertexShader: `${SWAY} varying vec3 n; void main(){ n = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + sway(position), 1.0); }`, fragmentShader: `varying vec3 n; void main(){ gl_FragColor = vec4(normalize(n) * 0.5 + 0.5, ${leafy ? "0.0" : "1.0"}); }` }),
    { hard, soft } = (st.sides ??= { hard: made(0), soft: made(1) }),
    was: [THREE.Mesh, THREE.Material | THREE.Material[], boolean][] = [];
  world.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    was.push([o, o.material, o.visible]);
    if (o === sky || o.material === mats.beam) o.visible = false;
    else o.material = o.material === mats.foliage ? soft : hard;
  });
  renderer.setRenderTarget(t);
  renderer.setClearColor(0x808080, 0);
  renderer.clear();
  renderer.render(world, cam);
  for (const [o, m, v] of was) {
    o.material = m;
    o.visible = v;
  }
  return t.texture;
}

const FAR = `float far(vec2 uv){ float d = texture2D(dep, uv).r; return d >= 1.0 ? 9000.0 : nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); }`;

function ink(x: Scene, st: Steps, w: number, h: number) {
  const { W, H } = x,
    k = W / 1600,
    px = new THREE.Vector2(1 / W, 1 / H),
    nor = facing(x, st),
    calm = st.to(W, H),
    out = st.to(W, H),
    grain = st.to(w, h, THREE.HalfFloatType);
  // how the hand shakes (two ways), how it presses, and the paper
  st.run(`uniform sampler2D dep; varying vec2 vUv; ${SOLID} void main(){ vec4 p = place(vUv); gl_FragColor = vec4(solid(p, vec3(1.0), 0.045), solid(p + vec4(40.0, 0.0, 0.0, 0.0), vec3(1.0), 0.045), solid(p, vec3(1.0), 0.06), solid(p, vec3(1.0), 0.9)); }`, where(x, w, h), grain);
  // colour in calm patches: each pixel takes the most even of four corners round it
  st.run(
    `uniform sampler2D t; uniform vec2 px; uniform float k; varying vec2 vUv;
    void main(){ vec3 best = vec3(0.0); float low = 1e9; const int R = 3;
      for (int q = 0; q < 4; q++) { vec2 s = vec2(q < 2 ? -1.0 : 1.0, q == 0 || q == 2 ? -1.0 : 1.0); vec3 m = vec3(0.0), v = vec3(0.0);
        for (int j = 0; j <= R; j++) for (int i = 0; i <= R; i++) { vec3 c = texture2D(t, vUv + s * vec2(i, j) * px * k).rgb; m += c; v += c * c; }
        float n = float((R + 1) * (R + 1)); m /= n; v = abs(v / n - m * m); float e = v.r + v.g + v.b; if (e < low) { low = e; best = m; } }
      gl_FragColor = vec4(best, 1.0); }`,
    { t: x.img, px, k },
    calm,
  );
  st.run(
    `uniform sampler2D t, nor, dep, grain; uniform vec2 px, nf; uniform float k; varying vec2 vUv; ${FAR}
    void main(){
      vec4 g = texture2D(grain, vUv); vec2 uv = vUv + px * k * 1.3 * (g.xy - 0.5);
      float d = far(uv), wide = k * (0.75 + 0.5 * g.z) * mix(1.25, 0.7, smoothstep(10.0, 260.0, d));
      vec4 n = texture2D(nor, uv); vec3 c0 = texture2D(t, uv).rgb;
      float ed = 0.0, en = 0.0, ec = 0.0, near = d, most = d, form = n.a;
      for (int i = 0; i < 4; i++) {
        vec2 o = (i == 0 ? vec2(1.0, 0.0) : i == 1 ? vec2(0.0, 1.0) : i == 2 ? vec2(0.7, 0.7) : vec2(0.7, -0.7)) * wide * px;
        float a = far(uv + o), b = far(uv - o); near = min(near, min(a, b)); most = max(most, max(a, b));
        ed = max(ed, abs(a + b - 2.0 * d) / min(d, min(a, b)));
        vec4 na = texture2D(nor, uv + o), nb = texture2D(nor, uv - o);
        en = max(en, na.a * nb.a * n.a * distance(na.rgb, nb.rgb)); form = min(form, min(na.a, nb.a));
        ec = max(ec, distance(texture2D(t, uv + o).rgb, texture2D(t, uv - o).rgb));
      }
      float leafy = 1.0 - form, sky = step(8000.0, near);
      float line = mix(smoothstep(0.035, 0.09, ed), 0.55 * smoothstep(14.0, 40.0, most - near) * smoothstep(6.0, 16.0, near), leafy);
      line = max(line, 0.75 * smoothstep(0.22, 0.5, en) * smoothstep(340.0, 60.0, near));
      line = max(line, 0.5 * smoothstep(0.2, 0.4, ec) * form * smoothstep(200.0, 30.0, near));
      line *= mix(1.0, 0.45, smoothstep(60.0, 900.0, near)) * (1.0 - sky);
      line *= 0.8 + 0.35 * g.z;
      vec3 c = texture2D(t, vUv).rgb; float y = dot(c, vec3(0.3, 0.6, 0.1));
      if (d > 8000.0) { float s = 0.0; for (int i = 0; i < 12; i++) { float a = float(i) * 2.4, r = 1.6 * sqrt(float(i)) * k; s += dot(texture2D(t, vUv + vec2(cos(a), sin(a)) * r * px).rgb, vec3(0.3, 0.6, 0.1)); } s /= 12.0;
        float q = s * 11.0, f = fract(q), b = (floor(q) + smoothstep(0.44, 0.56, f) ) / 11.0; b = mix(s, b, 0.6); c *= b / max(s, 0.01); y = b; }
      c = mix(vec3(y), c, 1.1);
      vec3 inkc = mix(vec3(0.13, 0.09, 0.12), c * 0.35, 0.35);
      c = mix(c, inkc, clamp(line, 0.0, 1.0));
      c *= 0.975 + 0.05 * g.a;
      gl_FragColor = vec4(c, 1.0); }`,
    { t: calm.texture, nor, dep: x.depth, grain: grain.texture, px, k, nf: new THREE.Vector2(x.cam.near, x.cam.far) },
    out,
  );
  return shrink(st, out.texture, W, H, w, h);
}
/** Bring a picture down to size (it was drawn at once or twice that). */
function shrink(st: Steps, t: THREE.Texture, W: number, H: number, w: number, h: number) {
  const o = st.to(w, h);
  st.run(`uniform sampler2D t; uniform vec2 px; uniform float two; varying vec2 vUv; void main(){ vec3 c = vec3(0.0); for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) c += 0.25 * texture2D(t, vUv + (vec2(i, j) - 0.5) * px * two).rgb; gl_FragColor = vec4(c, 1.0); }`, { t, px: new THREE.Vector2(1 / W, 1 / H), two: W > w ? 1 : 0 }, o);
  return o;
}

function paint(x: Scene, st: Steps, w: number, h: number) {
  const k = w / 1600,
    px = new THREE.Vector2(1 / w, 1 / h),
    F = THREE.HalfFloatType,
    base = shrink(st, x.img, x.W, x.H, w, h),
    grad = st.to(w, h, F),
    a = st.to(w, h, F),
    b = st.to(w, h, F),
    done = st.to(w, h),
    hair = st.to(w, h),
    out = st.to(w, h),
    grain = st.to(w, h, F),
    at = where(x, w, h);
  // bristles, and how the hand wanders (two ways)
  st.run(`uniform sampler2D dep; varying vec2 vUv; ${SOLID} void main(){ vec4 p = place(vUv); gl_FragColor = vec4(0.6 * solid(p, vec3(1.0), 0.55) + 0.4 * solid(p, vec3(1.0), 1.3), solid(p, vec3(1.0), 0.03), solid(p + vec4(31.0, 0.0, 0.0, 0.0), vec3(1.0), 0.03), 1.0); }`, at, grain);
  // which way the forms run at each place
  st.run(
    `uniform sampler2D t; uniform vec2 px; varying vec2 vUv; vec3 c(float i, float j){ return texture2D(t, vUv + vec2(i, j) * px).rgb; }
    void main(){ vec3 u = (-c(-1.,-1.) - 2.*c(-1.,0.) - c(-1.,1.) + c(1.,-1.) + 2.*c(1.,0.) + c(1.,1.)) / 4.0, v = (-c(-1.,-1.) - 2.*c(0.,-1.) - c(1.,-1.) + c(-1.,1.) + 2.*c(0.,1.) + c(1.,1.)) / 4.0;
      gl_FragColor = vec4(dot(u, u), dot(v, v), dot(u, v), 1.0); }`,
    { t: base.texture, px },
    grad,
  );
  const blur = (from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget, d: THREE.Vector2) =>
    st.run(`uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec4 c = vec4(0.0); float s = 0.0; for (int i = -9; i <= 9; i++) { float g = exp(-float(i * i) / 26.0); c += g * texture2D(t, vUv + d * float(i)); s += g; } gl_FragColor = c / s; }`, { t: from.texture, d }, to);
  blur(grad, a, new THREE.Vector2(px.x * k, 0));
  blur(a, b, new THREE.Vector2(0, px.y * k));
  const DIR = `vec4 way(vec2 uv){ vec3 g = texture2D(ten, uv).xyz; float r = sqrt(max(0.0, (g.y - g.x) * (g.y - g.x) + 4.0 * g.z * g.z)), l1 = 0.5 * (g.y + g.x + r), l2 = 0.5 * (g.y + g.x - r);
      vec2 v = vec2(l1 - g.x, -g.z); v = length(v) > 1e-7 ? normalize(v) : vec2(0.8, 0.6); return vec4(v, l1 + l2 > 1e-7 ? (l1 - l2) / (l1 + l2) : 0.0, l1); }`;
  // patches: of eight wedges round each place, stretched along the form, mostly the most even one
  const wedge = (from: THREE.Texture, to: THREE.WebGLRenderTarget, R: number) =>
    st.run(
      `uniform sampler2D t, ten, grain; uniform vec2 px; uniform float R; varying vec2 vUv; ${DIR}
      void main(){
        vec4 d = way(vUv); float phi = -atan(d.y, d.x), aa = R * clamp(1.0 + d.z, 0.1, 2.0), bb = R * clamp(1.0 / (1.0 + d.z), 0.1, 2.0), c = cos(phi), s = sin(phi);
        mat2 SR = mat2(0.5 / aa, 0.0, 0.0, 0.5 / bb) * mat2(c, s, -s, c);
        int mx = int(sqrt(aa * aa * c * c + bb * bb * s * s)), my = int(sqrt(aa * aa * s * s + bb * bb * c * c));
        vec2 at0 = vUv + px * 0.8 * (texture2D(grain, vUv).gb - 0.5);
        vec4 m[8]; vec3 v2[8]; for (int i = 0; i < 8; i++) { m[i] = vec4(0.0); v2[i] = vec3(0.0); }
        const float zeta = 0.33, eta = 0.84;
        for (int j = -my; j <= my; j++) for (int i = -mx; i <= mx; i++) {
          vec2 v = SR * vec2(i, j); float r2 = dot(v, v); if (r2 > 0.25) continue;
          vec3 q = texture2D(t, at0 + vec2(i, j) * px).rgb; float sum = 0.0, w[8], z, xx = zeta - eta * v.x * v.x, yy = zeta - eta * v.y * v.y;
          z = max(0.0, v.y + xx); w[0] = z * z; z = max(0.0, -v.x + yy); w[2] = z * z; z = max(0.0, -v.y + xx); w[4] = z * z; z = max(0.0, v.x + yy); w[6] = z * z;
          vec2 u = 0.70710678 * vec2(v.x - v.y, v.x + v.y); xx = zeta - eta * u.x * u.x; yy = zeta - eta * u.y * u.y;
          z = max(0.0, u.y + xx); w[1] = z * z; z = max(0.0, -u.x + yy); w[3] = z * z; z = max(0.0, -u.y + xx); w[5] = z * z; z = max(0.0, u.x + yy); w[7] = z * z;
          for (int e = 0; e < 8; e++) sum += w[e];
          float g = exp(-3.125 * r2 * 4.0) / max(sum, 1e-6);
          for (int e = 0; e < 8; e++) { float we = w[e] * g; m[e] += vec4(q * we, we); v2[e] += q * q * we; }
        }
        vec4 o = vec4(0.0);
        for (int e = 0; e < 8; e++) { vec3 mm = m[e].rgb / max(m[e].w, 1e-6), va = abs(v2[e] / max(m[e].w, 1e-6) - mm * mm); float we = 1.0 / (1.0 + pow(8000.0 * (va.r + va.g + va.b), 4.0)); o += vec4(mm * we, we); }
        gl_FragColor = vec4(o.rgb / o.w, 1.0); }`,
      { t: from, ten: b.texture, grain: grain.texture, px, R },
      to,
    );
  const once = st.to(w, h);
  wedge(base.texture, once, 4.6 * k);
  wedge(once.texture, done, 2.8 * k);
  // bristles: grain drawn out along the forms
  st.run(
    `uniform sampler2D ten, grain; uniform vec2 px; uniform float k; varying vec2 vUv; ${DIR}
    float g(vec2 uv){ return texture2D(grain, uv).r; }
    void main(){ float s = g(vUv), n = 1.0; for (int e = -1; e <= 1; e += 2) { vec2 p = vUv, last = way(vUv).xy * float(e); for (int i = 0; i < 16; i++) { vec2 v = way(p).xy; if (dot(v, last) < 0.0) v = -v; last = v; p += v * px * k * 1.4; float f = 1.0 - float(i) / 16.0; s += g(p) * f; n += f; } } gl_FragColor = vec4(vec3(clamp((s / n - 0.5) * 2.6 + 0.5, 0.0, 1.0)), 1.0); }`,
    { ten: b.texture, grain: grain.texture, px, k },
    hair,
  );
  st.run(
    `uniform sampler2D t, hair, ten, dep; uniform vec2 px; uniform float k; varying vec2 vUv; ${SOLID} ${DIR}
    void main(){ vec4 run = way(vUv); float bite = smoothstep(0.00002, 0.0009, run.w) * (0.4 + 0.6 * run.z); vec3 c = texture2D(t, vUv).rgb; vec2 e = px * k; float a = texture2D(hair, vUv).r, dx = texture2D(hair, vUv + vec2(e.x, 0.0)).r - texture2D(hair, vUv - vec2(e.x, 0.0)).r, dy = texture2D(hair, vUv + vec2(0.0, e.y)).r - texture2D(hair, vUv - vec2(0.0, e.y)).r;
      vec4 q = place(vUv); float warm = solid(q, vec3(1.0), 0.02) - 0.5, y = dot(c, vec3(0.3, 0.6, 0.1));
      c *= 1.0 + bite * (0.13 * (a - 0.5) + 0.09 * (dy - dx)) + (1.0 - bite) * 0.05 * (solid(q, vec3(1.0, 3.0, 1.0), 0.035) - 0.5);
      c += vec3(0.028, 0.0, -0.028) * warm * 2.0 * smoothstep(0.0, 0.3, y);
      gl_FragColor = vec4(mix(vec3(y), c, 1.08), 1.0); }`,
    { t: done.texture, hair: hair.texture, ten: b.texture, px, k, ...at },
    out,
  );
  return out;
}

/** The nearest colours a picture can be told in: `n` of them, spread by how the eye sees them apart. */
function palette(lab: Float32Array, n: number) {
  const N = lab.length / 3,
    step = Math.max(1, Math.floor(N / 24000)),
    c = new Float32Array(n * 3),
    d = new Float32Array(Math.ceil(N / step)).fill(1e9);
  // start far apart
  let at = 0;
  for (let i = 0; i < n; i++) {
    c.set(lab.subarray(at * 3, at * 3 + 3), i * 3);
    let best = -1;
    for (let j = 0, q = 0; j < N; j += step, q++) {
      const e = (lab[j * 3] - c[i * 3]) ** 2 + (lab[j * 3 + 1] - c[i * 3 + 1]) ** 2 + (lab[j * 3 + 2] - c[i * 3 + 2]) ** 2;
      if (e < d[q]) d[q] = e;
      if (d[q] > best) {
        best = d[q];
        at = j;
      }
    }
  }
  for (let it = 0; it < 10; it++) {
    const s = new Float64Array(n * 4);
    for (let j = 0; j < N; j += step) {
      const k = nearest(lab, j * 3, c);
      // a bright cloak counts for more than its few pixels, or it goes the colour of the wall behind
      const w = 0.12 + 14 * (lab[j * 3 + 1] ** 2 + lab[j * 3 + 2] ** 2);
      for (let e = 0; e < 3; e++) s[k * 4 + e] += w * lab[j * 3 + e];
      s[k * 4 + 3] += w;
    }
    // the first few, the furthest apart of all, stay as found: a yellow cloak among ochre walls
    for (let i = 24; i < n; i++) if (s[i * 4 + 3]) for (let e = 0; e < 3; e++) c[i * 3 + e] = s[i * 4 + e] / s[i * 4 + 3];
  }
  return c;
}
const nearest = (a: Float32Array, i: number, c: Float32Array) => {
  let k = 0,
    b = 1e9;
  for (let j = 0; j < c.length; j += 3) {
    const e = (a[i] - c[j]) ** 2 + (a[i + 1] - c[j + 1]) ** 2 + (a[i + 2] - c[j + 2]) ** 2;
    if (e < b) {
      b = e;
      k = j / 3;
    }
  }
  return k;
};
const toLin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
  toS = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.max(v, 0) ** (1 / 2.4) - 0.055);
const oklab = (r: number, g: number, b: number): [number, number, number] => {
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0815 * b),
    m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b),
    s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
};
const unlab = (L: number, a: number, b: number) => {
  const l = (L + 0.3963 * a + 0.2158 * b) ** 3,
    m = (L - 0.1056 * a - 0.0639 * b) ** 3,
    s = (L - 0.0895 * a - 1.2915 * b) ** 3;
  return [4.0767 * l - 3.3077 * m + 0.231 * s, -1.2685 * l + 2.6098 * m - 0.3413 * s, -0.0042 * l - 0.7034 * m + 1.7076 * s].map((v) => Math.round(255 * Math.min(1, toS(v))));
};

/** How much more a change of hue counts than one of lightness, when colours are matched. */
const HUE = 1.7;
/** `img` is already small here: `W` x `H` big pixels, blown up to w x h. */
function pixel(x: Scene, st: Steps, w: number, h: number, colours = 56) {
  const { renderer, W, H } = x,
    o = st.to(W, H);
  st.run(
    `uniform sampler2D t, nor, dep; uniform vec2 px, nf; varying vec2 vUv; ${FAR}
    void main(){ vec3 c = texture2D(t, vUv).rgb; float d = far(vUv), out1 = 0.0, crease = 0.0; vec4 n = texture2D(nor, vUv);
      for (int i = 0; i < 4; i++) { vec2 e = (i == 0 ? vec2(1.0, 0.0) : i == 1 ? vec2(-1.0, 0.0) : i == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0)) * px; float a = far(vUv + e); vec4 m = texture2D(nor, vUv + e);
        out1 = max(out1, smoothstep(0.08, 0.2, (a - d) / d)); crease = max(crease, n.a * m.a * step(abs(a - d) / d, 0.04) * smoothstep(0.35, 0.7, distance(n.rgb, m.rgb)) * step(m.g, n.g)); }
      float near = smoothstep(260.0, 40.0, d);
      c = mix(c, c * vec3(0.62, 0.58, 0.68), out1 * near * mix(0.35, 0.8, n.a)); c *= 1.0 + 0.16 * crease * near * (1.0 - out1);
      gl_FragColor = vec4(c, 1.0); }`,
    { t: x.img, nor: facing(x, st), dep: x.depth, px: new THREE.Vector2(1 / W, 1 / H), nf: new THREE.Vector2(x.cam.near, x.cam.far) },
    o,
  );
  const px = new Uint8Array(W * H * 4),
    lab = new Float32Array(W * H * 3);
  renderer.readRenderTargetPixels(o, 0, 0, W, H, px);
  for (let i = 0; i < W * H; i++) {
    const [L, a, b] = oklab(toLin(px[i * 4] / 255), toLin(px[i * 4 + 1] / 255), toLin(px[i * 4 + 2] / 255));
    lab.set([L, a * HUE, b * HUE], i * 3);
  }
  const pal = palette(lab, colours),
    rgb = Array.from({ length: colours }, (_, i) => unlab(pal[i * 3], pal[i * 3 + 1] / HUE, pal[i * 3 + 2] / HUE)),
    small = document.createElement("canvas"),
    big = document.createElement("canvas"),
    B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  small.width = W;
  small.height = H;
  big.width = w;
  big.height = h;
  const cx = small.getContext("2d")!,
    im = cx.createImageData(W, H);
  for (let y = 0; y < H; y++)
    for (let i = 0; i < W; i++) {
      const q = (y * W + i) * 3;
      lab[q] += ((B[(y % 4) * 4 + (i % 4)] + 0.5) / 16 - 0.5) * 0.022;
      im.data.set([...rgb[nearest(lab, q, pal)], 255], ((H - 1 - y) * W + i) * 4);
    }
  cx.putImageData(im, 0, 0);
  const bx = big.getContext("2d")!;
  bx.imageSmoothingEnabled = false;
  bx.drawImage(small, 0, 0, w, h);
  return big.toDataURL("image/png");
}

const MOVED = `uniform sampler2D cur, was, dep; uniform mat4 inv, wasM; uniform vec3 eye, wasE; uniform vec2 px; varying vec2 vUv;
  const float SKY = 60000.0; float len;
  /** Where this place was in the last frame: xy, and 1 if it could be seen there. */
  vec3 before(){ float D = texture2D(dep, vUv).r; vec4 h = inv * vec4(vUv * 2.0 - 1.0, min(D, 0.999999) * 2.0 - 1.0, 1.0); vec3 p = h.xyz / h.w; len = distance(p, eye);
    if (D >= 1.0) { p = wasE + normalize(p - eye) * 5000.0; len = SKY; }
    vec4 q = wasM * vec4(p, 1.0); vec2 uv = q.xy / q.w * 0.5 + 0.5; float then = texture2D(was, uv).a, due = D >= 1.0 ? SKY : distance(p, wasE);
    return vec3(uv, float(q.w > 0.0 && uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0 && abs(then - due) < 0.03 * due + 0.05)); }`;

/** Draws pictures in one style, w x h: one, or a film's one after another. For a film give `steady`, 0 to
 * 1: how much of each frame is kept from the last, moved to where the camera now is. It then also says
 * how much each frame flickers: the mean change (of 255) of what only moved because the camera did. */
export class Styler {
  private st?: Steps;
  private last?: { m: THREE.Matrix4; eye: THREE.Vector3 };
  private keep: THREE.WebGLRenderTarget[] = [];
  /** As drawn, and after steadying. */
  flicker: [number, number] = [0, 0];
  constructor(
    public look: Look,
    public w: number,
    public h: number,
    public steady?: number,
  ) {}
  /** Draws onto the canvas, and gives it back as a PNG if asked. Measuring the flicker reads the whole
   * picture back, which is slow: `keep` only makes ready to measure it in the next frame. */
  draw(x: Scene, { png = true, flicker = true }: { png?: boolean; flicker?: boolean | "keep" } = {}): string {
    const { w, h, look } = this,
      st = (this.st ??= new Steps(x.renderer)),
      was = x.renderer.getClearColor(new THREE.Color()),
      al = x.renderer.getClearAlpha();
    st.begin(x.renderer);
    try {
      if (look === "pixel") return pixel(x, st, w, h);
      let t = look === "ink" ? ink(x, st, w, h) : look === "paint" ? paint(x, st, w, h) : shrink(st, x.img, x.W, x.H, w, h);
      if (this.steady !== undefined) t = this.settle(x, st, t, flicker);
      st.run("uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb, 1.0); }", { t: t.texture }, null);
      return png ? x.renderer.domElement.toDataURL("image/png") : "";
    } finally {
      x.renderer.setClearColor(was, al);
    }
  }
  private settle(x: Scene, st: Steps, cur: THREE.WebGLRenderTarget, flicker: boolean | "keep") {
    const { w, h } = this,
      K = (this.keep = this.keep.length ? this.keep : [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }))),
      [raw, rawWas, out, outWas] = K,
      at = { dep: x.depth, inv: new THREE.Matrix4().multiplyMatrices(x.cam.matrixWorld, x.cam.projectionMatrixInverse), eye: x.cam.position },
      now = { m: new THREE.Matrix4().multiplyMatrices(x.cam.projectionMatrix, x.cam.matrixWorldInverse), eye: x.cam.position.clone() },
      last = this.last ?? now,
      u = { ...at, wasM: last.m, wasE: last.eye, px: new THREE.Vector2(1 / w, 1 / h) },
      blend = `${MOVED} uniform float keep;
      vec3 sharp(vec2 uv){ vec2 s = uv / px, c = floor(s - 0.5) + 0.5, f = s - c, w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f), m = w1 + w2, a = (c - 1.0) * px, b = (c + w2 / m) * px, d = (c + 2.0) * px;
        vec4 r = vec4(texture2D(was, vec2(b.x, a.y)).rgb, 1.0) * m.x * w0.y + vec4(texture2D(was, vec2(a.x, b.y)).rgb, 1.0) * w0.x * m.y + vec4(texture2D(was, b).rgb, 1.0) * m.x * m.y + vec4(texture2D(was, vec2(d.x, b.y)).rgb, 1.0) * w3.x * m.y + vec4(texture2D(was, vec2(b.x, d.y)).rgb, 1.0) * m.x * w3.y; return r.rgb / r.a; }
      void main(){ vec3 c = texture2D(cur, vUv).rgb, q = before(), lo = c, hi = c;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec3 s = texture2D(cur, vUv + vec2(i, j) * px).rgb; lo = min(lo, s); hi = max(hi, s); }
        gl_FragColor = vec4(mix(c, clamp(sharp(q.xy), lo, hi), keep * q.z), len); }`;
    // `raw` is the frame as drawn, with how far each place is; `out` the steadied one
    if (flicker) st.run(blend, { cur: cur.texture, was: rawWas.texture, ...u, keep: 0 }, raw);
    st.run(blend, { cur: cur.texture, was: outWas.texture, ...u, keep: this.last ? this.steady : 0 }, out);
    this.flicker = this.last && flicker === true ? [this.change(st, raw, rawWas, u), this.change(st, out, outWas, u)] : [0, 0];
    this.keep = [rawWas, raw, outWas, out];
    this.last = now;
    return out;
  }
  private change(st: Steps, cur: THREE.WebGLRenderTarget, was: THREE.WebGLRenderTarget, u: Record<string, unknown>) {
    const { w, h } = this,
      o = st.to(w, h),
      px = new Uint8Array(w * h * 4);
    st.run(`${MOVED} void main(){ vec3 q = before(), d = abs(texture2D(cur, vUv).rgb - texture2D(was, q.xy).rgb); gl_FragColor = vec4(min(1.0, 2.0 * (d.r + d.g + d.b) / 3.0), q.z, 0.0, 1.0); }`, { cur: cur.texture, was: was.texture, ...u }, o);
    st.r.readRenderTargetPixels(o, 0, 0, w, h, px);
    let sum = 0,
      n = 0;
    for (let i = 0; i < px.length; i += 4) if (px[i + 1] > 127) (sum += px[i] / 2), n++;
    return n ? sum / n : 0;
  }
}
