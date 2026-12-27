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
/** How far the paint's colour wanders between warm and cool, of what is usual (1): less for grey weather, where it shows as patches. A stage sets it (`grade.hues`). */
export const HUES = { value: 1 };
export const VN3 = `uniform highp sampler3D rough;
float vn3(vec3 p){ vec3 i = floor(p), f = p - i; return textureLod(rough, (i + f*f*(3.0-2.0*f) + 0.5) / 64.0, 0.0).r; }`;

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
export const SWAY = `attribute float wind; attribute vec4 tree; ${GUST}
/** A whole tree (tree: its foot's x and z, its height, how high its foot stands; no height, no tree): the trunk leans with the
 * gusts that reach it and swings back in its own time, the slower the taller; its limbs dip and rise, the outer ends most, each
 * side of it on its own; the leaves shiver (their own weights, below). */
vec3 leaning(vec3 p, float t) {
  float H = tree.z, h = clamp((p.y - tree.w) / H, 0.0, 1.25), id = fract(sin(dot(tree.xy, vec2(12.9898, 78.233))) * 437.585), pace = 6.2832 / (1.5 + 0.095 * H), g = 0.6 * gustAt(tree.xy, t - 0.35) + 0.4 * gustAt(tree.xy, t - 1.1), top = 0.085 * H * pow(h, 1.45);
  vec2 side = vec2(-blow.y, blow.x), d = p.xz - tree.xy; float swing = sin(pace * t + id * 6.2832), r = length(d), a = r > 0.01 ? atan(d.y, d.x) : 0.0;
  vec3 o = vec3(0.0); o.xz = blow * top * (g * (0.7 + 0.42 * swing) + 0.12 * gust * swing) + side * top * (0.12 * gust + 0.3 * g) * sin(pace * 0.83 * t + id * 17.0); o.y = -0.5 * dot(o.xz, o.xz) / H;
  float dip = 0.065 * r * smoothstep(0.12, 0.35, h) * (0.25 * gust + g); o.y += dip * (sin(t * 1.75 + id * 20.0 + 2.0 * sin(2.0 * a + id * 6.0) + 0.1 * p.y) - 0.35 * g); o.xz += blow * dip * 0.6 * sin(t * 2.3 + id * 31.0 + 1.7 * sin(a + id * 9.0));
  return o;
}
vec3 sway(vec3 p, float t) {
  if (gust > 0.0 && tree.z > 0.0) { float s = 0.0; vec3 o = leaning(p, t); if (wind > 0.0) { float g = gustAt(p.xz, t); o += wind * (0.12 * gust + 0.55 * g) * vec3(sin(t * 5.3 + p.x * 1.9 + p.y * 1.1), 0.8 * sin(t * 4.7 + p.z * 2.1 + p.x), sin(t * 6.1 + p.z * 1.7 - p.y * 1.3)); } return o + s; }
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
