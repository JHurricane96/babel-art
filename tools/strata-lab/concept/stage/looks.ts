// The same stage drawn in another style. `clean` is the stage as it is. The others start from the same
// models, light and air, and change how the picture is made:
//   ink    two tones of light on flat colour, and drawn lines where forms and colours meet
//   paint  brushwork: patches of colour that follow the forms, with the bristles' relief
//   pixel  drawn small, in a palette taken from the picture itself, and blown up square
import * as THREE from "three";
import { AIR, HUES, SWAY, VN3, rough } from "./wind";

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
uniform mat4 inv; uniform vec3 eye; uniform float unit; ${VN3} uniform highp sampler2D shift; uniform bool moving;
/** A place, and how far it is; for a thing that moves, the place it would be if it did not. */
vec4 place(vec2 uv){ float D = texture2D(dep, uv).r; vec4 p = inv * vec4(uv * 2.0 - 1.0, min(D, 0.999999) * 2.0 - 1.0, 1.0); vec3 q = p.xyz / p.w; if (D >= 1.0) return vec4(normalize(q - eye) * 3000.0, 3000.0); vec4 s = moving ? texture2D(shift, uv) : vec4(0.0); return vec4(q - s.xyz * step(0.25, s.w), distance(q, eye)); }
uniform vec2 here;
/** Where the scene's origin (here, whole metres) falls in the grain: counted in whole numbers, since far out in the world the fine grain is
 * smaller than such large numbers can say. So a mark stays on its hill when a page that walks moves its origin. (0 for a film.) */
vec3 hung(float f, float b){ int k = int(abs(b) + 0.5); ivec2 x = ivec2(here + 0.5) * int(f * 1000.0 + 0.5); vec2 r = b <= 0.0 ? vec2(((x % 64000) << k) % 64000) : vec2(x % (64000 << k)) * exp2(-b); return vec3(r.x, 0.0, r.y) / 1000.0; }
float solid(vec4 p, vec3 st, float f){ float u = log2(p.w * unit), b = floor(u), t = u - b; vec3 q = p.xyz * st * f, h0 = vec3(0.0), h1 = h0; if (here.x + here.y > 0.0 && p.w != 3000.0) { h0 = hung(f, b); h1 = hung(f, b + 1.0); } return 0.5 + (mix(vn3(q * exp2(-b) + h0), vn3(q * exp2(-b - 1.0) + 17.0 + h1), t) - 0.5) / sqrt(t * t + (1.0 - t) * (1.0 - t)); }`;
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

/** Steps over the whole picture. Shaders and pictures are kept from one frame to the next. */
class Steps {
  /** Pictures to paint on, by what they are; in each frame every one that is asked for is another. (Not by their order: a frame in which nothing moves asks
   * for fewer than one in which something does.) */
  private made = new Map<string, THREE.WebGLRenderTarget[]>();
  private at = new Map<string, number>();
  private shaders = new Map<string, { m: THREE.ShaderMaterial; s: THREE.Scene }>();
  sides?: { hard: THREE.ShaderMaterial; soft: THREE.ShaderMaterial };
  /** Shaders that are written out by rule, kept once written. */
  text: Record<string, string> = {};
  constructor(public r: THREE.WebGLRenderer) {}
  begin(r: THREE.WebGLRenderer) {
    this.r = r;
    this.at.clear();
  }
  /** The picture is of another size: let the old ones go, and keep the shaders. */
  empty() {
    for (const l of this.made.values()) for (const t of l) t.dispose();
    this.made.clear();
  }
  to(w: number, h: number, type: THREE.TextureDataType = THREE.UnsignedByteType, plain = false) {
    const key = `${w} ${h} ${type} ${plain}`,
      i = this.at.get(key) ?? 0,
      l = this.made.get(key) ?? [];
    this.at.set(key, i + 1);
    this.made.set(key, l);
    if (l[i]) return l[i];
    const f = plain ? THREE.NearestFilter : THREE.LinearFilter;
    return (l[i] = new THREE.WebGLRenderTarget(w, h, { type, minFilter: f, magFilter: f, depthBuffer: plain }));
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
const where = (x: Scene, w: number, h: number, m?: Motion) => ({
  dep: x.depth,
  rough: rough(),
  shift: m?.shift ?? null,
  moving: !!m,
  inv: new THREE.Matrix4().multiplyMatrices(x.cam.matrixWorld, x.cam.projectionMatrixInverse),
  eye: x.cam.position,
  unit: (2 * Math.tan((x.cam.fov * Math.PI) / 360) * w) / (1600 * h),
  here: AIR.here.value,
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
      new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...AIR }, vertexShader: `${SWAY} varying vec3 n; void main(){ n = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + sway(position, windT), 1.0); }`, fragmentShader: `varying vec3 n; void main(){ gl_FragColor = vec4(normalize(n) * 0.5 + 0.5, ${leafy ? "0.0" : "1.0"}); }` }),
    { hard, soft } = (st.sides ??= { hard: made(0), soft: made(1) }),
    was: [THREE.Mesh, THREE.Material | THREE.Material[], boolean][] = [];
  world.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    was.push([o, o.material, o.visible]);
    if (o === sky || o.material === mats.beam) o.visible = false;
    else o.material = o.userData.facing ?? (o.material === mats.foliage ? soft : hard);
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

/** What moves in a picture: `flow`, how far each place was from here a frame ago (xy, in parts of the picture)
 * and how fast it goes (zw, the same a second, the camera held still); `shift`, how far (metres) it is from where
 * its paint belongs. Nothing where nothing moves. */
interface Motion {
  flow: THREE.Texture;
  shift: THREE.Texture;
}
/** Draws the things that can say where they were (flow.ts, `moves`), and only those. */
export class Mover {
  private t?: THREE.WebGLRenderTarget;
  last = new THREE.Matrix4();
  private seen = false;
  /** Begin anew, for a picture of another size (or `cut`, the same size somewhere else). */
  fresh(cut = false) {
    if (!cut) this.t?.dispose(), (this.t = undefined);
    this.seen = false;
  }
  draw(x: Scene, w: number, h: number): Motion | undefined {
    const movers: THREE.Mesh[] = [],
      now = new THREE.Matrix4().multiplyMatrices(x.cam.projectionMatrix, x.cam.matrixWorldInverse),
      then = this.seen ? this.last : now;
    if (AIR.gust.value > 0) x.world.traverse((o) => o instanceof THREE.Mesh && o.visible && o.userData.moves && movers.push(o));
    if (!movers.length) {
      // (nothing moves just now: but when it does again, this was the frame before)
      this.last = now;
      this.seen = true;
      return;
    }
    if (!this.t) {
      this.t = new THREE.WebGLRenderTarget(w, h, { count: 2, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      this.t.textures[1].type = THREE.FloatType;
    }
    const hidden: THREE.Object3D[] = [],
      was = movers.map((m) => m.material);
    for (const o of x.world.children) if (o.visible && !(o as THREE.Light).isLight && !movers.includes(o as THREE.Mesh)) (hidden.push(o), (o.visible = false));
    for (const m of movers) {
      const s = m.userData.moves as THREE.ShaderMaterial;
      s.uniforms.wasPV.value.copy(then);
      s.uniforms.dep.value = x.depth;
      s.uniforms.px.value.set(1 / w, 1 / h);
      s.uniforms.nf.value.set(x.cam.near, x.cam.far);
      s.uniforms.back.value = Math.max(1e-3, AIR.windT.value - AIR.wasT.value);
      m.material = s;
    }
    const auto = x.renderer.shadowMap.needsUpdate;
    x.renderer.shadowMap.needsUpdate = false;
    x.renderer.setRenderTarget(this.t);
    x.renderer.setClearColor(0, 0);
    x.renderer.clear();
    x.renderer.render(x.world, x.cam);
    x.renderer.shadowMap.needsUpdate = auto;
    movers.forEach((m, i) => (m.material = was[i]));
    for (const o of hidden) o.visible = true;
    this.last = now;
    this.seen = true;
    return { flow: this.t.textures[0], shift: this.t.textures[1] };
  }
}

/** Wet paint. What runs or streams leaves its colour behind it: a wash that stays where it was put, drifts on the
 * wind, thins, and breaks up into the bristles' streaks, each streak a line along the way the thing went. Kept from
 * frame to frame, in half the brushwork's size: `colour` (times how much paint there is, in alpha), and `more`: which
 * way it went (parts of the picture a second), how far off it is (m), and which streak it is (all times alpha). */
class Wet {
  private t: THREE.WebGLRenderTarget[] = [];
  private m?: THREE.ShaderMaterial;
  private s = new THREE.Scene();
  last?: THREE.Matrix4;
  /** How long the paint stays wet (s). */
  constructor(private dries: number) {}
  get colour() {
    return this.t[0].textures[0];
  }
  get more() {
    return this.t[0].textures[1];
  }
  fresh() {
    for (const t of this.t) t.dispose();
    this.t = [];
    this.last = undefined;
  }
  step(x: Scene, img: THREE.Texture, m: Motion, w: number, h: number) {
    if (!this.t.length) this.t = [0, 1].map(() => new THREE.WebGLRenderTarget(Math.ceil(w / 2), Math.ceil(h / 2), { count: 2, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }));
    if (!this.m) {
      this.m = new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        depthTest: false,
        depthWrite: false,
        blending: THREE.NoBlending,
        uniforms: { was0: { value: null }, was1: { value: null }, img: { value: null }, dep: { value: null }, flow: { value: null }, shift: { value: null }, inv: { value: new THREE.Matrix4() }, wasM: { value: new THREE.Matrix4() }, eye: { value: null }, dt: { value: 0 }, dries: { value: this.dries }, px: { value: new THREE.Vector2(2 / w, 2 / h) }, ...AIR },
        vertexShader: "out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
        fragmentShader: `uniform sampler2D was0, was1, img, dep, flow; uniform highp sampler2D shift; uniform mat4 inv, wasM; uniform vec3 eye; uniform float dt, dries, windT, deform; uniform vec2 px, blow; ${VN3} in vec2 vUv; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1;
          vec3 at(vec2 uv, float D){ vec4 p = inv * vec4(uv * 2.0 - 1.0, D * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
          void main(){
            // how far off the paint is that may come here: that of the thickest near by
            float best = 0.01, d = 0.0; for (int i = 0; i < 5; i++) { vec2 o = i == 0 ? vec2(0.0) : i == 1 ? vec2(7.0, 0.0) : i == 2 ? vec2(-7.0, 0.0) : i == 3 ? vec2(0.0, 7.0) : vec2(0.0, -7.0); float a = texture(was0, vUv + o * px).a; if (a > best) { best = a; d = texture(was1, vUv + o * px).z / a; } }
            vec4 c = vec4(0.0), m = vec4(0.0);
            if (d > 0.0 && dt > 0.0) {
              vec3 p = eye + normalize(at(vUv, 0.5) - eye) * d, u = p * 0.45 + vec3(0.0, 0.0, windT * 0.5);
              vec3 go = vec3(blow.x, 0.0, blow.y) * 4.2 + vec3(0.0, 0.7, 0.0) + 4.0 * (vec3(vn3(u), vn3(u + 11.0), vn3(u + 23.0)) - 0.5);
              vec4 q = wasM * vec4(p - go * dt, 1.0); vec2 uv = q.xy / q.w * 0.5 + 0.5;
              if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) {
                // it spreads a little, and along the way it went as far as it goes in a frame, so that one frame's paint runs into the next's
                vec2 e = px * 1.1, l = 0.6 * (uv - vUv) - 0.6 * dt * texture(was1, uv).xy / max(texture(was0, uv).a, 0.02); l *= min(1.0, 0.03 / max(length(l), 1e-5));
                c = m = vec4(0.0); for (int i = 0; i < 9; i++) { vec2 o = uv + (i < 5 ? l * float(i - 2) * 0.5 : i == 5 ? vec2(e.x, 0.0) : i == 6 ? vec2(-e.x, 0.0) : i == 7 ? vec2(0.0, e.y) : vec2(0.0, -e.y)); float k = i == 2 ? 0.44 : i < 5 ? 0.11 : 0.03; c += k * texture(was0, o); m += k * texture(was1, o); }
                float k = exp(-dt / dries); c *= k; m *= k;
              }
            }
            // new paint, where something that leaves it is seen now
            vec4 s = texture(shift, vUv); float wet = clamp((s.w - 0.72) / 0.28, 0.0, 1.0);
            // (not from its very edge, where the colour is half that of what is behind it)
            // (pulled out of shape, it is all edges: there it is taken as it is, and thicker)
            if (deform > 0.0) wet = min(1.0, 1.35 * wet); else
            for (int i = 0; i < 4; i++) { vec2 o = i == 0 ? vec2(1.0, 0.0) : i == 1 ? vec2(-1.0, 0.0) : i == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0); wet = min(wet, clamp((texture(shift, vUv + o * px * 1.2).w - 0.72) / 0.28, 0.0, 1.0)); }
            if (wet > 0.0) { vec3 p = at(vUv, texture(dep, vUv).r), a = p - s.xyz; float streak = 0.55 * vn3(vec3(a.x * 0.5, a.y * 11.0, a.z * 11.0)) + 0.45 * vn3(vec3(a.x * 0.9 + 5.0, a.y * 29.0, a.z * 29.0));
              c = vec4(texture(img, vUv).rgb, 1.0) * wet; m = vec4(texture(flow, vUv).zw, distance(p, eye), streak) * wet; }
            o0 = c; o1 = m;
          }`,
      });
      const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m);
      q.frustumCulled = false;
      this.s.add(q);
    }
    const now = new THREE.Matrix4().multiplyMatrices(x.cam.projectionMatrix, x.cam.matrixWorldInverse),
      u = this.m.uniforms;
    u.was0.value = this.t[0].textures[0];
    u.was1.value = this.t[0].textures[1];
    u.img.value = img;
    u.dep.value = x.depth;
    u.flow.value = m.flow;
    u.shift.value = m.shift;
    u.inv.value.multiplyMatrices(x.cam.matrixWorld, x.cam.projectionMatrixInverse);
    u.wasM.value.copy(this.last ?? now);
    u.eye.value = x.cam.position;
    u.dt.value = this.last ? Math.max(0, AIR.windT.value - AIR.wasT.value) : 0;
    x.renderer.setRenderTarget(this.t[1]);
    x.renderer.render(this.s, flat);
    this.t.reverse();
    this.last = now;
  }
}

const FAR = `float far(vec2 uv){ float d = texture2D(dep, uv).r; return d >= 1.0 ? 9000.0 : nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); }`;

function ink(x: Scene, st: Steps, w: number, h: number, m?: Motion) {
  const { W, H } = x,
    k = W / 1600,
    px = new THREE.Vector2(1 / W, 1 / H),
    nor = facing(x, st),
    calm = st.to(W, H),
    out = st.to(W, H),
    grain = st.to(w, h, THREE.HalfFloatType);
  // how the hand shakes (two ways), how it presses, and the paper
  st.run(`uniform sampler2D dep; varying vec2 vUv; ${SOLID} void main(){ vec4 p = place(vUv); gl_FragColor = vec4(solid(p, vec3(1.0), 0.045), solid(p + vec4(40.0, 0.0, 0.0, 0.0), vec3(1.0), 0.045), solid(p, vec3(1.0), 0.06), solid(p, vec3(1.0), 0.9)); }`, where(x, w, h, m), grain);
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

/** The points a brush looks at, in a disc of radius 0.5, evenly spread, and how much each counts for each of
 * eight wedges round the middle (after Kyprianidis). The points are the same for every place, so all of this is
 * worked out here once, and the shader is written out from it: only the wedges a point is in are added to. */
function dabs(rings: number) {
  const n = (2 * rings + 1) ** 2,
    pts: { x: number; y: number; w: number[] }[] = [],
    sum = Array(8).fill(0);
  for (let r = 0; r <= rings; r++)
    for (let i = 0; i < Math.max(1, 8 * r); i++) {
      const a = r ? ((i + 0.5 * (r % 2)) / (8 * r)) * 2 * Math.PI : 0,
        d = r / (2 * rings + 1),
        x = d * Math.cos(a),
        y = d * Math.sin(a),
        half = (x: number, y: number) => {
          const xx = 0.33 - 0.84 * x * x,
            yy = 0.33 - 0.84 * y * y;
          return [y + xx, yy - x, xx - y, x + yy].map((z) => Math.max(0, z) ** 2);
        },
        [p, q] = [half(x, y), half(Math.SQRT1_2 * (x - y), Math.SQRT1_2 * (x + y))],
        w = [p[0], q[0], p[1], q[1], p[2], q[2], p[3], q[3]],
        all = w.reduce((a, b) => a + b) || 1,
        g = Math.exp(-12.5 * d * d) / all;
      pts.push({ x, y, w: w.map((v) => v * g) });
    }
  for (const p of pts) p.w.forEach((v, e) => (sum[e] += v));
  const f = (v: number) => v.toFixed(6);
  return { n, code: pts.map((p) => `q = texture2D(t, at + A * ${f(p.x)} + B * ${f(p.y)}).rgb; z = vec4(q, dot(q, q)); ${p.w.map((v, e) => (v / sum[e] > 1e-3 ? `m${e} += z * ${f(v / sum[e])};` : "")).join(" ")}`).join("\n") };
}
/** Lay the wet paint into a picture before it is painted, behind whatever is nearer than it. */
function washed(x: Scene, st: Steps, img: THREE.Texture, wet: Wet, m: Motion, w: number, h: number, ww: number, hh: number, smear: number, /** How many points of the whole picture lie across one of this. */ grain = 1) {
  wet.step(x, img, m, ww, hh);
  const o = st.to(w, h);
  st.run(
    `uniform sampler2D t, dep, wet0, wet1, shift; uniform vec2 nf; uniform float smear, deform, paperK; varying vec2 vUv; ${FAR} ${VN3}
    void main(){ vec3 c = texture2D(t, vUv).rgb; vec4 p = texture2D(wet0, vUv); float own = texture2D(shift, vUv).w, mine = step(0.7, own),
      // a thing hides the wash behind it; but where it is pulled out of shape its ends run into it
      ends = mine * step(0.001, deform) * smoothstep(0.2, 0.7, (own - 0.72) / 0.28);
      if (p.a > 0.03 && mine - ends < 0.95) {
        vec4 q = texture2D(wet1, vUv) / p.a; vec3 col = p.rgb / p.a; float s = smoothstep(0.24, 0.76, q.w), a = p.a;
        // each streak runs dry in its own time; where it ends the pigment gathers
        float th = mix(0.08, deform > 0.0 ? 0.62 : 0.86, s), k = smoothstep(th - 0.07, th + 0.13, a) * max(smoothstep(0.0, 0.7, far(vUv) - q.z) * (1.0 - mine), 0.8 * ends), rim = exp(-pow((a - th - 0.04) / 0.06, 2.0)), old = 1.0 - a;
        // the pigments part as it dries: a warm one, a rose and an indigo, a streak of each
        vec3 pig = mix(mix(vec3(0.36, 0.44, 0.80), vec3(0.90, 0.48, 0.55), smoothstep(0.28, 0.42, s)), vec3(0.98, 0.76, 0.42), smoothstep(0.55, 0.7, s)); float y = dot(col, vec3(0.3, 0.6, 0.1));
        // wet paint is brighter than dry: the light comes back through it
        col = min(vec3(1.0), mix(vec3(y), col, 1.25) * (deform > 0.0 ? 1.04 : 1.18) + 0.03); col = mix(col, pig * (0.6 + 0.6 * y), clamp(smear * 0.36 * smoothstep(0.15, 0.8, old), 0.0, 0.8));
        float paper = vn3(vec3(gl_FragCoord.xy * paperK, 3.0)) - 0.5; col *= (1.0 - 0.28 * rim) * (1.0 + 0.16 * paper);
        c = mix(c, mix(col, c * (0.5 + 1.1 * col), 0.22), k * mix(deform > 0.0 ? 0.72 : 0.52, 0.84, clamp(smear - 1.0, 0.0, 1.0)) * smoothstep(0.0, 0.3, a));
      }
      gl_FragColor = vec4(c, 1.0); }`,
    { t: img, dep: x.depth, wet0: wet.colour, wet1: wet.more, shift: m.shift, nf: new THREE.Vector2(x.cam.near, x.cam.far), smear, deform: AIR.deform.value, paperK: 0.45 * grain, rough: rough() },
    o,
  );
  return o.texture;
}
/** Brushwork. All its sizes are parts of the picture's width, so past `FINE` pixels across only the last strokes
 * are laid at the full size: the ways the forms run, the first patches and the bristles have no finer detail. */
export const FINE = 1920;
/** For checks: the first patches with so many rings of looks, whatever the size (0: by the size). */
export const BRUSH = { rings: 0 };
function paint(x: Scene, st: Steps, w: number, h: number, m?: Motion, wet?: Wet, smear = 0, /** No marks in the sky along the edge of what stands before it. */ clear = false) {
  const V = (w: number, h: number) => new THREE.Vector2(1 / w, 1 / h),
    F = THREE.HalfFloatType,
    s = Math.min(1, FINE / w),
    [ww, hh] = [Math.round(w * s), Math.round(h * s)], // the brushwork's own size
    [tw, th] = [Math.ceil(ww / 2), Math.ceil(hh / 2)],
    k = w / 1600,
    ku = ww / 1600,
    px = V(w, h),
    pw = V(ww, hh),
    // (a scene drawn no larger than the brushwork, or little: what is laid at the full size takes nothing from the scene itself, so it need not be drawn so large)
    low = x.W < w && x.W >= ww,
    bare = x.W === w || x.W === ww ? x.img : shrink(st, x.img, x.W, x.H, low ? ww : w, low ? hh : h).texture,
    base = wet && m ? washed(x, st, bare, wet, m, low ? ww : w, low ? hh : h, ww, hh, smear, low ? w / ww : 1) : bare,
    small = ww === w || low ? base : shrink(st, base, w, h, ww, hh).texture,
    at = where(x, w, h, m),
    slow = st.to(Math.ceil(ww / 4), Math.ceil(hh / 4), F),
    grain = st.to(ww, hh),
    grad = st.to(tw, th, F),
    a = st.to(tw, th, F),
    ten = st.to(tw, th, F),
    dir = st.to(tw, th, F, true),
    once = st.to(ww, hh),
    done = st.to(w, h),
    hair = st.to(ww, hh),
    out = st.to(w, h);
  // how the hand wanders (two ways), and where the paint is warmer or thinner; then the bristles
  st.run(`uniform sampler2D dep; varying vec2 vUv; ${SOLID} void main(){ vec4 p = place(vUv); gl_FragColor = vec4(solid(p, vec3(1.0), 0.03), solid(p + vec4(31.0, 0.0, 0.0, 0.0), vec3(1.0), 0.03), solid(p, vec3(1.0), 0.02), solid(p, vec3(1.0, 3.0, 1.0), 0.035)); }`, at, slow);
  st.run(`uniform sampler2D dep; varying vec2 vUv; ${SOLID} void main(){ vec4 p = place(vUv); gl_FragColor = vec4(vec3(0.6 * solid(p, vec3(1.0), 0.55) + 0.4 * solid(p, vec3(1.0), 1.3)), 1.0); }`, at, grain);
  // which way the forms run at each place
  st.run(
    `uniform sampler2D t; uniform vec2 px; varying vec2 vUv; vec3 c(vec2 p, float i, float j){ return texture2D(t, p + vec2(i, j) * px).rgb; }
    vec3 go(vec2 p){ vec3 u = 0.5 * (c(p, 1.0, -0.5) + c(p, 1.0, 0.5) - c(p, -1.0, -0.5) - c(p, -1.0, 0.5)), v = 0.5 * (c(p, -0.5, 1.0) + c(p, 0.5, 1.0) - c(p, -0.5, -1.0) - c(p, 0.5, -1.0)); return vec3(dot(u, u), dot(v, v), dot(u, v)); }
    uniform sampler2D flow, wet0, wet1; uniform bool moving, washed; uniform float tall;
    // (and where something moves, along the way it goes: the faster, the more; w says how fast)
    void main(){ vec3 g = 0.5 * (go(vUv - 0.5 * px) + go(vUv + 0.5 * px)); float fast = 0.0; if (moving) { vec2 v = texture2D(flow, vUv).zw * vec2(1.0, tall); float s = length(v); fast = smoothstep(0.02, 0.5, s); v /= max(s, 1e-5); g += 0.006 * fast * vec3(v.y * v.y, v.x * v.x, -v.x * v.y);
      float a = washed ? texture2D(wet0, vUv).a : 0.0; if (a > 0.05 && fast < 0.3) { v = texture2D(wet1, vUv).xy / a * vec2(1.0, tall); s = length(v); fast = max(fast, 0.8 * smoothstep(0.1, 0.6, a)); v /= max(s, 1e-5); g += 0.006 * fast * vec3(v.y * v.y, v.x * v.x, -v.x * v.y); } } gl_FragColor = vec4(g, fast); }`,
    { t: small, px: pw, flow: m?.flow ?? null, moving: !!m, tall: h / w, washed: !!(wet && m), wet0: wet && m ? wet.colour : null, wet1: wet && m ? wet.more : null },
    grad,
  );
  const blur = (from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget, d: THREE.Vector2) =>
    st.run(`uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec4 c = vec4(0.0); float s = 0.0; for (int i = -4; i <= 4; i++) { float g = exp(-float(i * i) / 6.5); c += g * texture2D(t, vUv + d * float(i)); s += g; } gl_FragColor = c / s; }`, { t: from.texture, d }, to);
  blur(grad, a, new THREE.Vector2(2 * pw.x * ku, 0));
  blur(a, ten, new THREE.Vector2(0, 2 * pw.y * ku));
  const DIR = `vec4 way(vec2 uv){ vec3 g = texture2D(ten, uv).xyz; float r = sqrt(max(0.0, (g.y - g.x) * (g.y - g.x) + 4.0 * g.z * g.z)), l1 = 0.5 * (g.y + g.x + r), l2 = 0.5 * (g.y + g.x - r);
      vec2 v = vec2(l1 - g.x, -g.z); v = length(v) > 1e-7 ? normalize(v) : vec2(0.8, 0.6); return vec4(v, l1 + l2 > 1e-7 ? (l1 - l2) / (l1 + l2) : 0.0, l1); }`;
  st.run(`uniform sampler2D ten; varying vec2 vUv; ${DIR} void main(){ gl_FragColor = way(vUv); }`, { ten: ten.texture }, dir);
  // patches: of eight wedges round each place, stretched along the form, mostly the most even one
  const wedge = (from: THREE.Texture, to: THREE.WebGLRenderTarget, px: THREE.Vector2, R: number, rings: number) =>
    st.run(
      (st.text[`wedge${rings}`] ??= `uniform sampler2D t, ten, slow; uniform vec2 px; uniform float R; varying vec2 vUv; ${DIR}
      vec4 pick(vec4 m){ float v = 8000.0 * max(0.0, m.w - dot(m.rgb, m.rgb)); v *= v; return vec4(m.rgb, 1.0) / (1.0 + v * v); }
      void main(){
        vec4 d = way(vUv); vec2 A = px * d.xy * 2.0 * R * (1.0 + d.z) * (1.0 + 1.4 * texture2D(ten, vUv).w), B = px * vec2(-d.y, d.x) * 2.0 * R / (1.0 + d.z), at = vUv + px * 0.17 * R * (texture2D(slow, vUv).rg - 0.5); vec3 q;
        vec4 z, m0 = vec4(0.0), m1 = m0, m2 = m0, m3 = m0, m4 = m0, m5 = m0, m6 = m0, m7 = m0;
        ${dabs(rings).code}
        vec4 o = pick(m0) + pick(m1) + pick(m2) + pick(m3) + pick(m4) + pick(m5) + pick(m6) + pick(m7);
        gl_FragColor = vec4(o.rgb / o.w, 1.0); }`),
      { t: from, ten: ten.texture, slow: slow.texture, px, R },
      to,
    );
  // (49 looks round each place, and 25 where the picture is so small that the brush is but a point or two wide)
  wedge(small, once, pw, 4.6 * ku, BRUSH.rings || (ku < 0.3 ? 2 : 3));
  wedge(once.texture, done, px, 2.8 * k, 2);
  // bristles: grain drawn out along the forms
  st.run(
    `uniform sampler2D dir, grain; uniform vec2 px; uniform float k; varying vec2 vUv;
    void main(){ float s = texture2D(grain, vUv).r, n = 1.0; vec2 v0 = texture2D(dir, vUv).xy; for (int e = -1; e <= 1; e += 2) { vec2 p = vUv, last = v0 * float(e); for (int i = 0; i < 16; i++) { vec2 v = texture2D(dir, p).xy; if (dot(v, last) < 0.0) v = -v; last = v; p += v * px * k * 1.4; float f = 1.0 - float(i) / 16.0; s += texture2D(grain, p).r * f; n += f; } } gl_FragColor = vec4(vec3(clamp((s / n - 0.5) * 2.6 + 0.5, 0.0, 1.0)), 1.0); }`,
    { dir: dir.texture, grain: grain.texture, px: pw, k: ku },
    hair,
  );
  st.run(
    `uniform sampler2D t, hair, ten, slow, dep; uniform vec2 e; uniform float clear, hues; varying vec2 vUv; ${DIR}
    void main(){ vec4 run = way(vUv), g = texture2D(slow, vUv); float bite = smoothstep(0.00002, 0.0009, run.w) * (0.4 + 0.6 * run.z);
      // the forms are known only roughly, some way round them: so the sky by a ridge or a crown took their edge for its own, and marks ran along it like an echo. There it is as
      // rough as the sky a little further from them is (and between two of them, not at all)
      if (clear > 0.5 && bite > 0.0 && texture2D(dep, vUv).r >= 1.0) { vec2 o = e * vec2(-run.y, run.x); float l = 0.0, r = 0.0; for (float i = 2.0; i < 16.0; i += 3.0) { l = max(l, step(texture2D(dep, vUv + o * i).r, 0.9999999)); r = max(r, step(texture2D(dep, vUv - o * i).r, 0.9999999)); }
        if (l + r > 1.5) bite = 0.0; else if (l + r > 0.5) { vec4 off = way(vUv + o * 17.0 * (r - l)); bite = min(bite, smoothstep(0.00002, 0.0009, off.w) * (0.4 + 0.6 * off.z)); } } vec3 c = texture2D(t, vUv).rgb; float a = texture2D(hair, vUv).r, dx = texture2D(hair, vUv + vec2(e.x, 0.0)).r - texture2D(hair, vUv - vec2(e.x, 0.0)).r, dy = texture2D(hair, vUv + vec2(0.0, e.y)).r - texture2D(hair, vUv - vec2(0.0, e.y)).r;
      // a patch's edge is drawn in to one clean step (never past the colours on either side of it)
      vec2 o = e * 1.2 * vec2(-run.y, run.x); vec3 l = texture2D(t, vUv + o).rgb, r = texture2D(t, vUv - o).rgb; c = clamp(c + 0.8 * run.z * (2.0 * c - l - r), min(c, min(l, r)), max(c, max(l, r)));
      float y = dot(c, vec3(0.3, 0.6, 0.1));
      c *= 1.0 + bite * (0.13 * (a - 0.5) + 0.09 * (dy - dx)) + (1.0 - bite) * 0.05 * (g.a - 0.5);
      c += vec3(0.056, 0.0, -0.056) * hues * (g.b - 0.5) * smoothstep(0.0, 0.3, y);
      gl_FragColor = vec4(mix(vec3(y), c, 1.08), 1.0); }`,
    { t: done.texture, hair: hair.texture, ten: ten.texture, slow: slow.texture, e: pw.clone().multiplyScalar(ku), dep: x.depth, clear: clear ? 1 : 0, hues: HUES.value },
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

const MOVED = `uniform sampler2D cur, was, dep; uniform mat4 inv, wasM; uniform vec3 eye, wasE; uniform vec2 px; uniform sampler2D flow; uniform bool moving; varying vec2 vUv;
  const float SKY = 60000.0; float len;
  /** Where this place was in the last frame: xy, and 1 if it could be seen there. */
  vec3 before(){ float D = texture2D(dep, vUv).r; vec4 h = inv * vec4(vUv * 2.0 - 1.0, min(D, 0.999999) * 2.0 - 1.0, 1.0); vec3 p = h.xyz / h.w; len = distance(p, eye);
    if (moving) { vec2 f = texture2D(flow, vUv).xy; if (dot(f, f) > 0.0) { vec2 uv = vUv + f; float then = texture2D(was, uv).a; return vec3(uv, float(uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0 && abs(then - len) < 0.07 * len + 0.2)); } }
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
  private mover = new Mover();
  private wet?: Wet;
  /** As drawn, and after steadying. */
  flicker: [number, number] = [0, 0];
  /** Painted: the sky by an edge gets no marks along it (off: as the films were made). */
  clear = false;
  constructor(
    public look: Look,
    public w: number,
    public h: number,
    public steady?: number,
    /** Painted, in a film: how wet the paint is that runs and streams (0 none, 1, 2 a lot). */
    public smear = 0,
  ) {
    if (look !== "paint" || steady === undefined) this.smear = 0;
    if (this.smear) this.wet = new Wet((0.14 + 0.28 * this.smear) * (AIR.deform.value > 0 ? 0.75 : 1));
    AIR.smear.value = this.smear;
  }
  /** The picture has another size now; or (`cut`) it shows somewhere else: what was remembered of the last frame goes, the shaders stay. */
  resize(w: number, h: number, cut = w === this.w && h === this.h) {
    this.mover.fresh(cut);
    this.wet?.fresh();
    this.last = undefined;
    if (cut) return;
    this.w = w;
    this.h = h;
    this.st?.empty();
    for (const t of this.keep) t.dispose();
    this.keep = [];
  }
  /** The scene's origin has moved by `by`: what is remembered of the last frame moves with it, so nothing shows. */
  moved(by: THREE.Vector3) {
    const t = new THREE.Matrix4().makeTranslation(by.x, by.y, by.z);
    if (this.last) this.last.m.multiply(t), this.last.eye.sub(by);
    this.mover.last.multiply(t);
    this.wet?.last?.multiply(t);
  }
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
      const fine = Math.min(1, FINE / w),
        m = look === "clean" && this.steady === undefined ? undefined : this.mover.draw(x, Math.round(w * fine), Math.round(h * fine));
      let t = look === "ink" ? ink(x, st, w, h, m) : look === "paint" ? paint(x, st, w, h, m, this.wet, this.smear, this.clear) : shrink(st, x.img, x.W, x.H, w, h);
      if (this.steady !== undefined) t = this.settle(x, st, t, flicker, m);
      st.run("uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb, 1.0); }", { t: t.texture }, null);
      return png ? x.renderer.domElement.toDataURL("image/png") : "";
    } finally {
      x.renderer.setClearColor(was, al);
    }
  }
  private settle(x: Scene, st: Steps, cur: THREE.WebGLRenderTarget, flicker: boolean | "keep", m?: Motion) {
    const { w, h } = this,
      K = (this.keep = this.keep.length ? this.keep : [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }))),
      [raw, rawWas, out, outWas] = K,
      at = { dep: x.depth, inv: new THREE.Matrix4().multiplyMatrices(x.cam.matrixWorld, x.cam.projectionMatrixInverse), eye: x.cam.position },
      now = { m: new THREE.Matrix4().multiplyMatrices(x.cam.projectionMatrix, x.cam.matrixWorldInverse), eye: x.cam.position.clone() },
      last = this.last ?? now,
      u = { ...at, wasM: last.m, wasE: last.eye, px: new THREE.Vector2(1 / w, 1 / h), flow: m?.flow ?? null, moving: !!m },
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
