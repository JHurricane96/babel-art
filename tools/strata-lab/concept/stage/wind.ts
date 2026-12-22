// Things that bend in the wind. A model gives each vertex a wind weight; the stage turns it into how
// many metres that vertex may move (attribute `wind`), and every material that draws it bends it the
// same way, so that shadows and drawn lines keep to the leaves. No wind (`gust` 0) leaves all as it is.
// Things that flow (flow.ts) and the sheen on far grass take the same gusts from `gustAt`.
import * as THREE from "three";

/** Random numbers in a cube that repeats: looking noise up takes a tenth of the time of working it out. */
let cube: THREE.Data3DTexture | undefined;
export const rough = () => {
  if (cube) return cube;
  const v = new Uint8Array(64 ** 3);
  let a = 9;
  for (let i = 0; i < v.length; i++) {
    a = (a + 0x6d2b79f5) | 0;
    const t = Math.imul(a ^ (a >>> 15), 1 | a);
    v[i] = (t ^ (t >>> 14)) >>> 24;
  }
  cube = new THREE.Data3DTexture(v, 64, 64, 64);
  cube.format = THREE.RedFormat;
  cube.wrapS = cube.wrapT = cube.wrapR = THREE.RepeatWrapping;
  cube.minFilter = cube.magFilter = THREE.LinearFilter;
  cube.unpackAlignment = 1;
  cube.needsUpdate = true;
  return cube;
};
export const VN3 = `uniform highp sampler3D rough;
float vn3(vec3 p){ vec3 i = floor(p), f = p - i; return texture(rough, (i + f*f*(3.0-2.0*f) + 0.5) / 64.0).r; }`;

/** Shared by every material: seconds now and in the last frame, how hard it blows (0 to 1), and which way; and how far
 * things that run are smeared (looks.ts, `Wet`), or pulled out of shape themselves (`deform`, flow.ts); `pace` is under 1 in slow motion. */
export const AIR = { windT: { value: 0 }, wasT: { value: 0 }, gust: { value: 0 }, blow: { value: new THREE.Vector2(0.8, 0.6) }, rough: { value: rough() }, smear: { value: 0 }, deform: { value: 0 }, pace: { value: 1 }, here: { value: new THREE.Vector2() } };

/** The wind at a place: gusts come over the land in fronts, broken by smaller ones that run slower. 0 to about 1.2. */
export const GUST = `${VN3}
uniform float windT, wasT, gust, smear, deform, pace; uniform vec2 blow, here;
/** How much of its colour a point leaves behind it: all of it, or when a thing is pulled out of shape, only where it is pulled. */
float wetK = 1.0;
float gustAt(vec2 p, float t) {
  p += here; // (where the scene's origin lies, 0 for a film: a page that walks moves it along, and the gusts must not jump)
  vec2 q = vec2(dot(p, blow), dot(p, vec2(-blow.y, blow.x)));
  q.x += 14.0 * vn3(vec3(q.y / 34.0, t * 0.05, 5.5));
  float front = vn3(vec3((q.x - t * 15.0) / 21.0, q.y / 52.0, t * 0.06 + 3.0)), mid = vn3(vec3((q.x - t * 11.0) / 7.0, q.y / 13.0, t * 0.15 + 9.0)), rip = vn3(vec3((q.x - t * 7.5) / 2.1, q.y / 3.4, t * 0.3 + 14.0));
  return gust * (0.12 + 0.82 * smoothstep(0.24, 0.78, front) * (0.62 + 0.55 * mid) + 0.2 * (rip - 0.35));
}`;
export const SWAY = `attribute float wind; ${GUST}
vec3 sway(vec3 p, float t) {
  if (gust <= 0.0 || wind <= 0.0) return vec3(0.0);
  float a = dot(p.xz, blow), g = 0.55 + 0.30 * sin(a * 0.11 - t * 0.9) + 0.15 * sin(a * 0.31 - t * 1.7 + 2.0);
  float s = g * (0.55 + 0.45 * sin(t * 1.9 + a * 0.45 + p.y * 0.25));
  vec3 f = vec3(sin(t * 5.1 + p.x * 2.1 + p.y * 1.3), 0.6 * sin(t * 4.3 + p.z * 2.4 + p.x), sin(t * 4.7 + p.z * 1.9 - p.y * 1.7));
  return wind * gust * (vec3(blow.x, -0.12, blow.y) * s + 0.16 * g * f);
}
`;

interface Shader {
  uniforms: Record<string, unknown>;
  vertexShader: string;
}
/** Make one of three's own materials bend. */
export function bend<M extends { onBeforeCompile: (s: never, r: never) => void }>(m: M): M {
  const was = m.onBeforeCompile;
  m.onBeforeCompile = ((s: Shader, r: never) => {
    was.call(m, s as never, r);
    Object.assign(s.uniforms, AIR);
    s.vertexShader = SWAY + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed += sway(position, windT);");
  }) as M["onBeforeCompile"];
  return m;
}
