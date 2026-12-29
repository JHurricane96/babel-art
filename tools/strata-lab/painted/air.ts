// The painted page's light and air: a sky that water can also be asked for, the sun through passing clouds, the shadows that
// hills and woods throw a long way, and the last step before the brushes (shade in hollows, air by distance, glow, colour).
// After the stage's (../concept/stage/stage.ts), made to run live on land without an edge.
import * as THREE from "three";
import { STORM } from "../concept/stage/storm";
import { AIR, GUST, VN3, rough } from "../concept/stage/wind";
import { CAVEGLOW, CAVES } from "./cavelight";
import { LAND, READ } from "./ground";
import { CURTAIN, PAST, RAINS, SQUALL, type Squall } from "./squall";

const deg = Math.PI / 180,
  C = (h: THREE.ColorRepresentation) => new THREE.Color(h);
/** Which way the light stands: azimuth in degrees from north toward east; in the scene north is -z. */
export const toward = (az: number, el: number) => new THREE.Vector3(Math.sin(az * deg) * Math.cos(el * deg), Math.sin(el * deg), -Math.cos(az * deg) * Math.cos(el * deg));

type Hue = THREE.ColorRepresentation;
/** How a moment looks (day.ts has them). */
export interface Weather {
  name: string;
  /** The sun: degrees round from the way we look (positive to the right), and its height. */
  sun: { off: number; el: number; color: Hue; power: number };
  patches: { size: number; cover: number; speed: number };
  /** (`band`: how high up it has gone over into the colour above, as a sine; 0.75 where nothing is said. A picture reaches up to some 0.4.) */
  sky: { top: Hue; low: Hue; cloud: Hue; shade: Hue; clouds: number; band?: number };
  ambient: { sky: Hue; ground: Hue; power: number };
  air: { color: Hue; glow: Hue; density: number; fall: number; start: number };
  grade: { contrast: number; saturation: number; shadows: Hue; lights: Hue; vignette: number };
  wind: number;
}

/** What the sky's shader needs, and the water's (`skyAt`: the sky without its small clouds). */
export const SKY = {
  top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, cloudC: { value: new THREE.Color() }, cloudS: { value: new THREE.Color() }, clouds: { value: 0 }, skyBand: { value: 0.75 }, sd: { value: new THREE.Vector3(0, 1, 0) }, sc: { value: new THREE.Color() },
  storm: { value: null as THREE.Texture | null }, stormView: { value: new THREE.Vector4(0, 0, 1, 1) }, stormy1: { value: 0 },
  /** Northern lights (0 to 1), and a ring round the sun, of ice in the air. */
  north: { value: 0 }, halo: { value: 0 },
};
/** Curtains of light, after the stage's (`AURORA`), with fewer looks. */
const NORTHERN = `uniform float north, halo;
vec3 curtains(vec3 r, float jit) { vec3 sum = vec3(0.0); for (int i = 0; i < 12; i++) { float a = (float(i) + jit) / 12.0; vec2 p = r.xz / (r.y + 0.07) * (1.0 + 0.95 * a);
  float w = 1.15 * vn3(vec3(p * 0.33 + vec2(windT * 0.05, 3.0), 0.5)) + 0.42 * vn3(vec3(p * 0.95 + vec2(4.0, windT * 0.09), 4.5)), g = p.y * 0.42 + 0.13 * p.x + w * 1.5 + windT * 0.012 + 0.3, n = floor(g), d = abs(fract(g) - 0.5) * 2.0;
  float band = (1.0 - smoothstep(0.0, 0.14, d)) + 0.18 * (1.0 - smoothstep(0.0, 0.46, d)), along = p.x + 1.6 * w, rays = 0.15 + 1.9 * pow(vn3(vec3(along * 6.5 + n * 9.0, windT * 0.35, 1.5)), 2.2) * (0.35 + 1.3 * vn3(vec3(along * 17.0, windT * 0.6 + n, 2.5)));
  sum += band * rays * smoothstep(0.0, 0.07, a) * exp(-a * 2.8) * mix(vec3(0.08, 0.85, 0.42), vec3(0.36, 0.16, 0.78), smoothstep(0.04, 0.62, a)); }
  sum *= north * 0.95 * smoothstep(0.02, 0.2, r.y); return sum / (1.0 + 0.5 * max(sum.r, max(sum.g, sum.b))); }`;
/** The storm is a picture of the side of the sky we look to (squall.ts): 240 degrees of it. The stage never looks past its edges; here it thins out well before them. */
const thin = (s: string) => {
  const edge = "smoothstep(0.0, 0.03, u.x) * smoothstep(1.0, 0.97, u.x)";
  if (!s.includes(edge)) throw new Error("the storm's edges are drawn another way now");
  if (!s.includes("texture2D(storm, u)")) throw new Error("the storm is read another way now");
  return s.replace(edge, "smoothstep(0.01, 0.2, u.x) * smoothstep(0.99, 0.8, u.x)").replace("texture2D(storm, u)", "soft(storm, u)");
};
/** A picture read so that its points do not show where it is drawn larger than it is (in between four of them each way, by a smooth curve; four looks). */
const SOFT = `vec4 soft(sampler2D t, vec2 u) { vec2 n = vec2(textureSize(t, 0)), p = u * n - 0.5, i = floor(p), f = p - i, e = 1.0 - f, w0 = e * e * e / 6.0, w1 = (4.0 + f * f * (3.0 * f - 6.0)) / 6.0, w3 = f * f * f / 6.0, w2 = 1.0 - w0 - w1 - w3, a = w0 + w1, b = w2 + w3;
  vec2 lo = (i - 0.5 + w1 / a) / n, hi = (i + 1.5 + w3 / b) / n; return (texture(t, lo) * a.x + texture(t, vec2(hi.x, lo.y)) * b.x) * a.y + (texture(t, vec2(lo.x, hi.y)) * a.x + texture(t, hi) * b.x) * b.y; }`;
export const SKYAT = `uniform vec3 top, low, cloudC, cloudS, sd, sc; uniform float clouds, skyBand, stormy1; ${SOFT} ${thin(STORM)}
vec3 skyAt(vec3 r) { float y = max(r.y, 0.0), mu = max(dot(r, sd), 0.0); vec3 c = mix(low, top, pow(smoothstep(0.0, skyBand, y), 0.7)) + sc * 0.03 * pow(mu, 6.0); return stormy1 > 0.0 ? mix(c, stormy(r, c), stormy1) : c; }`;
export function skyMesh() {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { ...SKY, ...AIR },
      vertexShader: "varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }",
      fragmentShader: `varying vec3 d; uniform float windT; uniform vec2 blow; ${VN3} ${SKYAT} ${NORTHERN}
        float heaps(vec2 q) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vn3(vec3(q, 2.5 + float(i) * 3.0 + windT * 0.004)); q = mat2(1.6, 1.2, -1.2, 1.6) * q + 7.3; a *= 0.5; } return s; }
        void main(){ vec3 r = normalize(d), c = mix(low, top, pow(smoothstep(0.0, skyBand, max(r.y, 0.0)), 0.7)) + sc * 0.03 * pow(max(dot(r, sd), 0.0), 6.0);
          if (r.y > 0.0) { vec2 q = r.xz / (r.y + 0.1) * 1.05 - blow * windT * 0.006, e = sd.xz * 0.13; float n = heaps(q), n2 = heaps(q + e), a = smoothstep(1.0 - clouds, 1.0 - clouds + 0.2, n) * smoothstep(0.0, 0.1, r.y);
            c = mix(c, mix(cloudS, cloudC, clamp(0.5 + 3.4 * (n - n2) + 0.25 * n, 0.0, 1.0)), a * 0.92); }
          if (halo > 0.0 && r.y > 0.0) { float w = acos(clamp(dot(r, sd), -1.0, 1.0)), ring = exp(-pow((w - 0.385) / 0.02, 2.0)), red = exp(-pow((w - 0.366) / 0.016, 2.0)); vec2 a = normalize(r.xz), b = normalize(sd.xz + 1e-4); float dogs = ring * exp(-pow((r.y - sd.y) / 0.045, 2.0));
            c += halo * (sc * 0.05 * ring + vec3(0.05, 0.012, 0.0) * red + (sc * 0.22 + vec3(0.12, 0.05, 0.0)) * dogs + sc * 0.02 * exp(-pow((r.y - sd.y) / 0.012, 2.0)) * smoothstep(0.7, 0.0, w)); c *= 1.0 - 0.07 * halo * smoothstep(0.385, 0.3, w); }
          if (north > 0.0 && r.y > 0.02) { c *= 1.0 - 0.55 * north * smoothstep(0.0, 0.3, r.y); c += curtains(r, fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))); }
          if (stormy1 > 0.0) c = mix(c, stormy(r, c), stormy1); gl_FragColor = vec4(c, 1.0); }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 9; // (last, so that only the sky that is seen is painted)
  return m;
}

/** Shadows from far off: `s0`, `s1`, how much sun gets past the hills to each place of the fine and the middle grid, and up to which height their shade reaches there; `wood`, what
 * the trees beyond the near shadows stand in the way of. And the clouds' patches. */
const LIT = {
  hillsT: { value: null as THREE.Texture | null }, layer: { value: new THREE.Vector4() }, turned: { value: new THREE.Vector2(1, 1) },
  woodT: { value: null as THREE.Texture | null }, woodM: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Matrix4()) }, /** Where in each of their two pictures there are any animals or people (from, to; 0 to 1): the rest is neither drawn nor asked. */ figIn: { value: [0, 1].map(() => new THREE.Vector4(2, 2, -1, -1)) }, /** How far the newer picture of each range has come in over the one before. */ woodIn: { value: new THREE.Vector2(1, 1) }, /** Which picture of each range is in use (x, y); whether any is (z); how much sun is left in them (w: none, as in the sharp ones. With a quarter of it they were so pale that shadows seemed to end some way round us: the owner, 2026-12-24). */ woodOn: { value: new THREE.Vector4(0, 0, 0, 0) }, nearAt: { value: new THREE.Vector4(0, 0, 0, 1) }, nearX: { value: new THREE.Vector3(1, 0, 0) }, nearY: { value: new THREE.Vector3(0, 0, 1) },
  passing: { value: new THREE.Vector4() }, gap: { value: new THREE.Vector4(0, 0, 1, 0) },
};
// (The hills' shadows, now and before, of two grids, are layers of one picture: `layer`. Direct3D, which draws for every browser on Windows, lets a pixel read 16 pictures and no
// more, and the ground is not drawn at all if it asks for 17: `limits.mjs` counts.)
/** How deep the sharp shadows' box is (m, toward the sun); and the most by which a shadow begins behind what throws it. */
const SUN_DEEP = 1590,
  BIAS = 0.477;
/** How many points the sharp shadows' grid has gone on: what is counted from here lies still on the land, though the square goes with us. */
export const GRID = { value: new THREE.Vector2() };
/** Half as wide as each of the pictures of the far shadows (m). */
const WOOD_HALF = [230, 620],
  /** And of those of the animals' and people's, which are drawn anew every frame; and how far ahead of us their middles lie. (Sharp ones end some 137 m ahead, 87 on a phone, and herds are let go 620 m off.) */
  FIGURE_HALF = [160, 420],
  FIGURE_AHEAD = [128, 357];
/** The box a far shadow's picture is taken of: its middle, the two ways across it, and so many metres to each side. (Its depth takes in all there is.) */
export interface Box {
  m: THREE.Vector3;
  right: THREE.Vector3;
  up: THREE.Vector3;
  half: number;
}
/** How deep they are, towards the sun. */
const WOOD_DEEP = 5990;
/** From which part of their half width the sharp shadows begin to give way to the far ones. */
const GIVES = 0.6;
// (On Windows every look into a picture is made for a small square of points at once, to tell which of its smaller versions to take; so one that stands behind an `if` is made whatever the `if` says, unless the shader names
// the version itself. None of these has smaller ones: `textureLod(..., 0.0)` gives the same, and what need not be asked is not. In the giant forest 2 to 4 ms of 35.)
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replaceAll(/texture2D\( (\w+), uv(\.xy)? \)/g, "textureLod( $1, uv$2, 0.0 )");
/** What stands far off throws its shadow: `woods(where)`, how much sun is left there, from the two pictures of all that stands. (The land asks for it, and the sea of cloud.) */
const WOODS = `float woodL(vec3 u, vec2 tile, float lift) { float s = 0.0; vec2 n = vec2(textureSize(woodT, 0)); for (int i = 0; i < 4; i++) s += step(u.z - lift, textureLod(woodT, (tile + u.xy) / vec2(2.0, 3.0) + (vec2(float(i & 1), float(i >> 1)) - 0.5) * 1.2 / n, 0.0).r); return 0.25 * s; }
float wood1(vec3 u, vec2 tile) { return woodL(u, tile, tile.y < 0.5 ? woodLift.x : woodLift.y); }
// (the further range; and both, by which of its pictures the nearer one is asked. A new picture comes in over the one before: when they changed at once, some shadow or other jumped every 24 m)
// (toward the outer end of the further one they pale: they ended there at a line, some 1.1 km ahead, that went on by 45 m at a time)
float wood0(vec3 w, float use) { vec3 v = (woodM[2 + int(use + 0.5)] * vec4(w, 1.0)).xyz; float e = 2.0 * max(abs(v.x - 0.5), abs(v.y - 0.5)); return e < 0.98 ? mix(wood1(v, vec2(use, 1.0)), 1.0, smoothstep(0.7, 0.98, e)) : 1.0; }
float wood2(vec3 w, float use) { vec3 u = (woodM[int(use + 0.5)] * vec4(w, 1.0)).xyz; float e = max(abs(u.x - 0.5), abs(u.y - 0.5)) * 2.0, m = smoothstep(0.86, 0.97, e), s = 1.0;
  if (m < 1.0) s = wood1(u, vec2(use, 0.0)); if (m > 0.0) { float t = wood0(w, woodOn.y); if (woodIn.y < 1.0) t = mix(wood0(w, 1.0 - woodOn.y), t, woodIn.y); s = mix(s, t, m); } return s; }
float woods(vec3 w) { float s = wood2(w, woodOn.x); return woodIn.x < 1.0 ? mix(wood2(w, 1.0 - woodOn.x), s, woodIn.x) : s; }`;
const SUNAT = `${PAST} uniform sampler2D woodT; uniform highp sampler2DArray hillsT; uniform vec4 layer; uniform vec2 turned; uniform mat4 woodM[6]; uniform vec4 figIn[2]; uniform vec4 woodOn; uniform vec2 woodIn; uniform vec2 woodLift; uniform vec3 nearX, nearY; uniform vec4 passing, nearAt, gap; uniform vec4 g0, g1;
float inside1(vec4 g, vec2 p) { vec2 f = (p - g.xy) / (g.z * g.w); vec2 e = smoothstep(0.0, 0.03, f) * smoothstep(1.0, 0.97, f); return e.x * e.y; }
float hills1(vec2 u) { return mix(textureLod(hillsT, vec3(u, layer.w), 0.0).r, textureLod(hillsT, vec3(u, layer.y), 0.0).r, turned.y); }
// (a wall is all but upright: one point of the grid has its foot and its rim, lit or not as a whole, and the shade on it had steps for an edge. A wall some way off goes by how high up the shade reaches, asked a
// little out from it, or it would stand in its own light. The ground says where that is (how much, and which way is out); all else goes by its place)
float upright = 0.0; vec2 aside = vec2(0.0);
float walls(float y, vec2 u, vec2 which, float over) { vec2 z = vec2(textureLod(hillsT, vec3(u, which.x), 0.0).g, textureLod(hillsT, vec3(u, which.y), 0.0).g); z = smoothstep(-5.0, 5.0, y - z); return mix(z.x, z.y, over); }
float hills0(vec2 u) { return mix(textureLod(hillsT, vec3(u, layer.z), 0.0).r, textureLod(hillsT, vec3(u, layer.x), 0.0).r, turned.x); }
${WOODS}
// (animals and people, in the third row: they move, so theirs are drawn anew every frame. Until they were, a herd had no shadow till it came into the sharp ones' square)
float figure1(vec3 w, int i) { vec3 u = (woodM[4 + i] * vec4(w, 1.0)).xyz; vec4 g = i == 0 ? figIn[0] : figIn[1]; return all(greaterThan(u.xy, g.xy)) && all(lessThan(u.xy, g.zw)) ? woodL(u, vec2(float(i), 2.0), i == 0 ? woodLift.x : woodLift.y) : 1.0; }
float figures(vec3 w) { vec2 u = abs((woodM[4] * vec4(w, 1.0)).xy - 0.5); float m = smoothstep(0.86, 0.97, 2.0 * max(u.x, u.y)); return mix(m < 1.0 ? figure1(w, 0) : 1.0, m > 0.0 ? figure1(w, 1) : 1.0, m); }
float sunAt(vec3 w, float near) { vec2 p = vec2(w.x, -w.z); float k = 1.0, e1 = inside1(g1, p), e0 = inside1(g0, p); vec2 u1 = (p - g1.xy) / (g1.z * g1.w), u0 = (p - g0.xy) / (g0.z * g0.w);
  if (e1 > 0.0) { if (upright < 1.0) k = hills1(u1); if (upright > 0.0) k = mix(k, walls(w.y, u1 + 1.5 * aside / g1.w, layer.wy, turned.y), upright); k = mix(1.0, k, e1); }
  if (e0 > 0.0) { float h = upright < 1.0 ? hills0(u0) : 1.0; if (upright > 0.0) h = mix(h, walls(w.y, u0 + 4.0 * aside / g0.w, layer.zx, turned.x), upright); k = mix(k, h, e0); }
  // (behind a hill no more need be asked)
  if (k <= 0.0) return 0.0;
  // (beyond the sharp ones: all that stands there, in two pictures, one of some hundred metres round what we look at and one as far as woods are seen)
  if (woodOn.z > 0.5) { vec3 o = w - nearAt.xyz; // (what lies outside the sharp picture as the sun sees it, too: from high up the ground below did, and had no shadows at all)
    float far = smoothstep(nearAt.w * ${GIVES.toFixed(2)}, nearAt.w * 0.99, max(max(abs(o.x), abs(o.z)), max(abs(dot(o, nearX)), abs(dot(o, nearY)))));
    if (far > 0.0) { float s = woods(w); if (s > 0.0) s = min(s, figures(w));
      near = mix(near, woodOn.w + (1.0 - woodOn.w) * s, far); } }
  k *= near; // (one goes over into the other. Both lay on the ground in full where they meet, and it went dark there and light again as one came nearer: the owner's films, 2026-12-24)
  if (k <= 0.0) return 0.0;
  vec2 q = (w.xz + here - blow * windT * passing.z) / passing.x; float c = 0.64 * vn3(vec3(q, passing.w)) + 0.36 * vn3(vec3(q * 2.3 + 7.0, passing.w + 4.0 + windT * 0.02));
  c += gap.w * exp(-dot(w.xz - gap.xy, w.xz - gap.xy) / (gap.z * gap.z));
  if (squall.w > 0.0) k *= pastStorm(w.xz - cameraPosition.xz);
  return k * mix(0.06, 1.0, smoothstep(passing.y - 0.08, passing.y + 0.1, c)); }`;
/** How far (0 to 1) a point is beyond the sharp shadows. (As `sunAt` has it.) */
const BEYOND = `float beyond(vec3 w) { if (woodOn.z <= 0.5) return 0.0; vec3 o = w - nearAt.xyz; return smoothstep(nearAt.w * ${GIVES.toFixed(2)}, nearAt.w * 0.99, max(max(abs(o.x), abs(o.z)), max(abs(dot(o, nearX)), abs(dot(o, nearY))))); }`;
if (!SUNAT.includes("k *= near;") || !SUNAT.includes("near = mix(near, woodOn.w + (1.0 - woodOn.w) * s, far);")) throw new Error("the sun is asked for another way now");
/** All of that sun but the sharp shadows, for a pass that asks for it once for many points: `sunlit(w)` is how much gets through hills, clouds and storm, and how much past what stands far off (for what is beyond the sharp ones). `sunEye`: where we are. */
export const SUNLIT = {
  code: `${GUST}\nuniform vec3 sunEye; ${SUNAT.replace("near = mix(near, woodOn.w + (1.0 - woodOn.w) * s, far);", "past1 = woodOn.w + (1.0 - woodOn.w) * s;").replace("k *= near;", "").replace("float sunAt(vec3 w, float near) {", "float past1 = 1.0; float sunAt(vec3 w, float near) {").replaceAll("cameraPosition", "sunEye")}\nvec2 sunlit(vec3 w) { past1 = 1.0; float k = sunAt(w, 1.0); return vec2(k, past1); }`,
  uniforms: (lift: [number, number] = [0.35, 0.6]): Record<string, THREE.IUniform> => ({ ...AIR, ...LIT, ...SQUALL, g0: LAND.g0, g1: LAND.g1, woodLift: { value: new THREE.Vector2(lift[0] / WOOD_DEEP, lift[1] / WOOD_DEEP) }, sunEye: { value: new THREE.Vector3() } }),
};
/** Put that sun on any of three's Lambert materials. `lift`: what stands less than so many metres before it, towards the sun, throws no shadow on it beyond the sharp ones, in the nearer range and in the further: as coarse as those are, a leaf would lie in its own. */
export function lit<M extends THREE.Material>(m: M, lift: [number, number] = [0.35, 0.6], /** The shader's own name for what `SUNLIT` has told of it already: only the sharp shadows are left to ask for. */ told?: string): M {
  const was = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r);
    Object.assign(sh.uniforms, AIR, LIT, SQUALL, { g0: LAND.g0, g1: LAND.g1, woodLift: { value: new THREE.Vector2(lift[0] / WOOD_DEEP, lift[1] / WOOD_DEEP) } });
    const has = sh.fragmentShader.includes("uniform vec4 g0, g1, g2;"),
      swap = (s: string, a: string, b: string) => {
        if (!s.includes(a)) throw new Error(`three's shader has no ${a.slice(0, 50)}`);
        return s.replace(a, b);
      },
      sun = /directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \][^;]*);/,
      head = told ? `varying vec2 ${told}; uniform vec4 woodOn, nearAt; uniform vec3 nearX, nearY; uniform vec2 woodLift; ${BEYOND}` : `${sh.fragmentShader.includes("float gustAt") ? "" : GUST}\n${has ? SUNAT.replace(" uniform vec4 g0, g1;", "") : SUNAT}`;
    // (what has leaves or a roof takes on that same `lift` under the sharp ones, too, over some 55 m before they end: a crown's own shade changed all at once as their edge reached it. Not the ground and the
    // animals: their shadows are to begin at their feet for as long as they can)
    if (!sun.test(THREE.ShaderChunk.lights_fragment_begin)) throw new Error("three asks for the sun's shadow another way now");
    const lights = THREE.ShaderChunk.lights_fragment_begin.replace(sun, told ? `{ float far = beyond( cameraPosition - transpose( mat3( viewMatrix ) ) * vViewPosition ); directLight.color *= ${told}.x * ( far < 1.0 ? mix( $1, ${told}.y, far ) : ${told}.y ); }` : "directLight.color *= sunAt( cameraPosition - transpose( mat3( viewMatrix ) ) * vViewPosition, $1 );"),
      bias = "directionalLightShadow.shadowBias,",
      chunk = lift[0] > 0.5 ? swap(lights, bias, `${bias.slice(0, -1)} - woodLift.x * ${(WOOD_DEEP / SUN_DEEP).toFixed(4)} * smoothstep(0.7 * nearAt.w, 1.4 * nearAt.w, length(vViewPosition)),`) : lights;
    let f = swap(sh.fragmentShader, "#include <lights_fragment_begin>", chunk);
    f = has ? swap(f, "varying vec2 vP2; varying vec3 vAt;", `varying vec2 vP2; varying vec3 vAt;\n${head}`) : swap(f, "#define LAMBERT", `#define LAMBERT\n${head}`);
    sh.fragmentShader = f;
  };
  return m;
}

/** How much more of the sky's light reaches a side turned away from the sun, by day (0 toward evening, when things are to stand dark against the light). */
export const BACKLIT = { backlit: { value: 0 } };
/** From which height of the sun on (degrees), and from which on in full; and how much. */
export const BY_DAY = [12, 21, 1.8];
/** For what is built and what lives: against the light they were nearly black at noon, while trees had had more of the sky's light for long (plants.ts). What is dark gets it, and pale rock hardly (chalk
 * cliffs melted into the sea); sunlit sides stay as they are, and so do the shadows that are thrown on those. It is without the sky's
 * blue, like what bright ground throws back: with it camels were blue. */
export function skylit(sh: { fragmentShader: string; uniforms: Record<string, THREE.IUniform> }) {
  const end = "#include <lights_fragment_end>";
  if (!sh.fragmentShader.includes(end)) throw new Error("three ends its lights another way now");
  Object.assign(sh.uniforms, BACKLIT);
  sh.fragmentShader = `uniform float backlit;\n${sh.fragmentShader.replace(end, `${end}\n{ float got = 20.0 * dot(reflectedLight.indirectDiffuse, vec3(0.3, 0.6, 0.1)); reflectedLight.indirectDiffuse *= 1.0 + vec3(1.25, 1.0, 0.78) * backlit * (1.0 - smoothstep(-0.25, 0.35, dot(normal, directionalLights[0].direction))) / (1.0 + got * got); }`)}`;
}

const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
/** A shader over a whole picture. */
export class Pass {
  private s = new THREE.Scene();
  m: THREE.ShaderMaterial;
  constructor(frag: string, uniforms: Record<string, THREE.IUniform>, more: Partial<THREE.ShaderMaterialParameters> = {}) {
    this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, uniforms, vertexShader: more.glslVersion ? "out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }" : "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: frag, ...more });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m);
    q.frustumCulled = false;
    this.s.add(q);
  }
  run(r: THREE.WebGLRenderer, to: THREE.WebGLRenderTarget | null, layer = 0) {
    r.setRenderTarget(to, layer);
    r.render(this.s, flat);
  }
}

/** The light of a place: the sun, the sky's, and what stands in their way. */
export class Light {
  dir = new THREE.Vector3(0, 1, 0);
  sun = new THREE.DirectionalLight(0xffffff, 1);
  hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1);
  flash = new THREE.DirectionalLight(C("#cfe0ff"), 0);
  storm?: Squall;
  weather!: Weather;
  /** One picture of six layers, and which of them serve as what, for each of the two grids. */
  private layers: THREE.WebGLArrayRenderTarget;
  private shade = [0, 1];
  /** Those being made: for the next laying, or for where the sun has got to; and the ones before the present, which fade as those come in. */
  private spare = [2, 3];
  private was = [4, 5];
  /** Where the sun stood when the present ones were begun. */
  marched = new THREE.Vector3(0, -1, 0);
  private march: Pass;
  /** The land the march reads: the laying drawn, or the one to come. */
  private over = Object.fromEntries(Object.entries(LAND).map(([k, u]) => [k, { value: u.value }])) as unknown as typeof LAND;
  /** Those of all that stands beyond the sharp ones: one picture of six, side by side. In the third row, the animals' and people's. In the first two what stands still, four of them (of each of the two ranges the one in use, and the one being drawn: a pixel may read no more pictures than it does). */
  private woods?: THREE.WebGLRenderTarget;
  private woodCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 10, 10 + WOOD_DEEP);
  /** The same for whoever moves. (One of its own: theirs are drawn every frame, the woods' a piece a frame, and each piece after the first was drawn from where theirs had left the camera. With a village or a
   * herd in sight the far shadows were half as large again, and somewhere else, at every take: both of the owner's films of 2026-12-24.) */
  private figureCam = this.woodCam.clone();
  /** What throws those shadows: a scene of its own, drawn from the sun; and where they were last drawn for. */
  casters = new THREE.Scene();
  /** Who else throws them, and moves (`Band`): what is drawn, and where it is. */
  figures: Figure[] = [];
  private figured = new THREE.Scene();
  private woodAt = [0, 1].map(() => ({ m: new THREE.Vector3(1e9, 0, 0), dir: new THREE.Vector3(), use: 0, stale: true }));
  /** Other things stand there now: draw them anew. */
  set stale(on: boolean) {
    if (on) for (const o of this.woodAt) o.stale = true;
  }
  /** Is one of them being drawn? */
  get drawing() {
    return !!this.job || this.woodAt.some((o) => o.stale);
  }
  /** For a check: leave out the far woods' shadows. */
  noWood = false;
  /** A picture of the far woods' shadows under way: a few kinds of tree a frame. */
  private job?: { i: 0 | 1; some: Generator<THREE.Mesh[]>; m: THREE.Matrix4 };
  constructor(
    private r: THREE.WebGLRenderer,
    /** Half the width (m) of the square with sharp shadows. */
    public near = 80,
    /** How fine they are (points across). */
    private fine = 3072,
  ) {
    const s = this.sun;
    s.castShadow = true;
    s.shadow.mapSize.set(fine, fine);
    Object.assign(s.shadow.camera, { left: -near, right: near, top: near, bottom: -near, near: 10, far: 10 + SUN_DEEP });
    s.shadow.bias = -BIAS / SUN_DEEP;
    s.shadow.normalBias = near / 1100;
    s.shadow.radius = 1.6;
    this.layers = new THREE.WebGLArrayRenderTarget(1024, 1024, 6, { depthBuffer: false });
    Object.assign(this.layers.texture, { format: THREE.RGFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    LIT.hillsT.value = this.layers.texture;
    LIT.layer.value.set(this.shade[0], this.shade[1], this.was[0], this.was[1]);
    this.fineAs(fine);
    this.march = new Pass(
      `varying vec2 vUv; uniform vec3 sunD; uniform vec4 over;\n#define BELOW\n${READ.replace("precision highp sampler2D;", "")}
      void main(){ vec2 p = over.xy + vUv * over.z * over.w, s = normalize(vec2(sunD.x, -sunD.z)); float h = landH(p) + 0.6; /* (a floating island is in the shade of hills by its own height, and is no hill itself) */ below = true; float up = sunD.y / length(sunD.xz), most = -9.0, top = -9999.0, t = over.z * 2.0;
        for (int i = 0; i < 110; i++) { float o = landH(p + s * t); most = max(most, (o - h) / t - up); top = max(top, o - up * t); t *= 1.062; t += over.z * 0.6; if (t > 26000.0) break; } gl_FragColor = vec4(1.0 - smoothstep(-0.012, 0.012, most), top, 0.0, 1.0); }`,
      { ...this.over, sunD: { value: this.dir }, over: { value: new THREE.Vector4() } },
    );
  }
  /** Begin somewhere: the way the view looks (radians from north toward east) decides where the wind goes, until the next beginning. */
  begin(az: number, at: { x: number; z: number }) {
    // the clouds leave a gap over what lies just ahead
    LIT.gap.value.set(at.x + Math.sin(az) * 90, -(at.z + Math.cos(az) * 90), 230, 0.5);
    // the wind comes from the right, a little toward us
    const go = [Math.sin(az), -Math.cos(az)],
      right = [Math.cos(az), Math.sin(az)];
    AIR.blow.value.set(-right[0] * 0.84 - go[0] * 0.54, -right[1] * 0.84 - go[1] * 0.54).normalize();
  }
  /** The light of a moment: how it looks, and where the sun stands (degrees from north, and its height). */
  set(w: Weather, sun: { az: number; el: number }) {
    this.weather = w;
    this.dir.copy(toward(sun.az, sun.el));
    this.sun.color.copy(C(w.sun.color));
    this.sun.intensity = w.sun.power;
    this.hemi.color.copy(C(w.ambient.sky));
    this.hemi.groundColor.copy(C(w.ambient.ground));
    BACKLIT.backlit.value = BY_DAY[2] * THREE.MathUtils.smoothstep(sun.el, BY_DAY[0], BY_DAY[1]);
    SKY.top.value.copy(C(w.sky.top));
    SKY.low.value.copy(C(w.sky.low));
    SKY.cloudC.value.copy(C(w.sky.cloud));
    SKY.cloudS.value.copy(C(w.sky.shade));
    SKY.clouds.value = w.sky.clouds;
    SKY.skyBand.value = w.sky.band ?? 0.75;
    SKY.sd.value.copy(this.dir);
    SKY.sc.value.copy(C(w.sun.color));
    LIT.passing.value.set(w.patches.size, w.patches.cover, w.patches.speed, 2.5);
    AIR.gust.value = w.wind;
  }
  /** A place mostly in shadow gets more of the sky's light, as an eye would open to it. `lit`: how much of what lies ahead is in the sun, 0 to 1. */
  open(lit: number) {
    this.hemi.intensity = this.weather.ambient.power * (1 + 1.5 * Math.max(0, 0.7 - lit));
  }
  /** While walking: the gap in the clouds comes along, some way ahead, unhurried (`by`: how much of the way it catches up, 0 to 1). */
  lead(x: number, z: number, az: number, by: number) {
    const g = LIT.gap.value;
    g.x += (x + Math.sin(az) * 90 - g.x) * by;
    g.y += (-(z + Math.cos(az) * 90) - g.y) * by;
  }
  /** The origin has moved. */
  moved(by: THREE.Vector3) {
    LIT.gap.value.x -= by.x;
    LIT.gap.value.y -= by.z;
    for (const m of LIT.woodM.value) m.multiply(new THREE.Matrix4().makeTranslation(by.x, by.y, by.z));
    for (const o of this.woodAt) o.m.sub(by);
    this.gridAt.sub(by);
    // (what was being drawn was drawn from the old origin)
    if (this.job) (this.woodAt[this.job.i].stale = true), (this.job = undefined);
  }
  /** Work out what the hills shade: when the light or the land has changed. */
  hills() {
    for (const i of [0, 1]) this.hillsOf(i, null, 0, 1), this.hillsIn(i, false);
    this.marched.copy(this.dir);
  }
  /** The same for one grid (0 fine, 1 middle), `part` of `parts` strips of it; `to`: a laying not yet drawn from, and where it lies. */
  hillsOf(i: number, to: { tex: THREE.Texture[]; at: THREE.Vector4 } | null, part: number, parts: number, sun = this.dir) {
    const U = this.over as any;
    for (const k in LAND) U[k].value = (LAND as any)[k].value;
    if (to) (U[`h${i}`].value = to.tex[0]), (U[`n${i}`].value = to.tex[1]), (U[`k${i}`].value = to.tex[2]), (U[`g${i}`].value = to.at);
    this.march.m.uniforms.sunD.value = sun;
    this.march.m.uniforms.over.value.copy(to?.at ?? U[`g${i}`].value);
    const t = this.layers,
      h = 1024 / parts;
    t.scissorTest = true;
    t.scissor.set(0, part * h, 1024, h);
    this.march.run(this.r, t, this.spare[i]);
    this.r.setRenderTarget(null);
  }
  /** That grid's new shadows are whole: use them; `over`: they come in over the ones before, which is only right on the same laying. */
  hillsIn(i: number, over: boolean) {
    [this.was[i], this.shade[i], this.spare[i]] = [this.shade[i], this.spare[i], this.was[i]];
    LIT.layer.value.set(this.shade[0], this.shade[1], this.was[0], this.was[1]);
    LIT.turned.value.setComponent(i, over ? 0 : 1);
  }
  /** Are new ones still coming in? (Whatever takes their place then would cut that short, at once.) */
  get turning() {
    const t = LIT.turned.value;
    return t.x < 1 || t.y < 1;
  }
  /** Let the new ones come in, `by` of the way. */
  turn(by: number) {
    const t = LIT.turned.value;
    t.set(Math.min(1, t.x + by), Math.min(1, t.y + by));
  }
  /** How many points across: the sharp shadows (`n`), and with them the far woods'. */
  fineAs(n: number) {
    const s = this.sun.shadow,
      w = n > 2500 ? 2048 : n > 1700 ? 1536 : 1024;
    if (s.mapSize.x !== n || !this.woods) {
      this.fine = n;
      s.mapSize.set(n, n);
      s.map?.dispose();
      s.map = null;
    }
    if (this.woods?.width === 2 * w) return;
    this.woods?.dispose();
    this.woods = new THREE.WebGLRenderTarget(2 * w, 3 * w, { type: THREE.FloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.woods.scissorTest = true;
    LIT.woodT.value = this.woods.texture;
    LIT.woodOn.value.z = 0;
    LIT.woodIn.value.set(1, 1);
    for (const g of LIT.figIn.value) g.set(2, 2, -1, -1);
    this.job = undefined;
    this.stale = true;
  }
  /** Where the middle of their square lay last, on their grid, and how fine that was. */
  private gridAt = new THREE.Vector3(1e9, 0, 0);
  private gridStep = 0;
  /** Which way it ran. */
  private gridX = new THREE.Vector3();
  private gridY = new THREE.Vector3();
  /** How far ahead of us the middle of their square lies, of half its width. (Its back edge is some 6 to 22 m behind us, where nobody looks. A check that looks on from there has it further back.) */
  ahead = 0.72;
  /** Sharp shadows as far as this (m), to each side. */
  reach(near: number) {
    const s = this.sun.shadow;
    this.near = near;
    Object.assign(s.camera, { left: -near, right: near, top: near, bottom: -near });
    s.camera.updateProjectionMatrix();
    s.normalBias = near / 1100;
  }
  /** Keep the sharp shadows round what is looked at, and draw the woods' far ones. `eye`, `fwd`: the camera's; `level`: how high the ground lies there; `gather`: the trees that throw those, some at a
   * time; `slow`: to be drawn so too, over some frames, while the ones before serve. */
  follow(eye: THREE.Vector3, fwd: THREE.Vector3, level: number, woods: boolean, gather?: (range: 0 | 1, box: Box) => Generator<THREE.Mesh[]>, slow = false, /** How much of the way a new one comes in now (0 to 1). */ by = 1, /** Draw the animals' and people's anew. */ moving = true) {
    const n = this.near,
      step = (2 * n) / this.fine,
      c = new THREE.Vector3(eye.x + fwd.x * n * this.ahead, level, eye.z + fwd.z * n * this.ahead);
    // (whole steps of the shadow's own grid, so its edges do not crawl: on from where it lay last. The sun turns a little at every step we take; counted from the origin, hundreds of metres off, that
    // slid the whole grid along under the shadows, and their edges near our feet jumped, `walk.mjs onward --at=27.7`. And it turns with the sun round the ground just ahead of our feet, where a point of it is six on the screen: round its middle, 58 m off, it slid by a tenth of a point a frame
    // where the sun turns fastest, and the flecks of light between the leaves flickered: `walk.mjs own --at=26.5 --seed=20261225`)
    const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), this.dir).normalize(),
      up = new THREE.Vector3().crossVectors(this.dir, right);
    if (c.distanceTo(this.gridAt) < 300 && this.gridStep === step) {
      const feet = new THREE.Vector3(eye.x + fwd.x * 10, level, eye.z + fwd.z * 10), was = feet.clone().sub(this.gridAt), now = feet.sub(c),
        // (by how many whole points it goes on, so that the ground there lies between its points as it did)
        on1 = ([[right, this.gridX], [up, this.gridY]] as const).map(([to, from]) => { const u = was.dot(from) / step, v = now.dot(to) / step, i = Math.round(u - v); c.addScaledVector(to, (v - u + i) * step); return i; });
      GRID.value.set((GRID.value.x + on1[0]) % 65536, (GRID.value.y + on1[1]) % 65536);
    } else GRID.value.set(0, 0);
    this.gridAt.copy(c);
    this.gridX.copy(right);
    this.gridY.copy(up);
    this.gridStep = step;
    this.sun.position.copy(c).addScaledVector(this.dir, 800);
    // (how much nearer to the sun a thing must be to throw a shadow on a place: as much as a point of the map is out by where the light falls so low, and no more. It was 48 cm at every hour, and whatever is
    // lower threw none at its own foot: animals seemed to float beside their shadows)
    this.sun.shadow.bias = -Math.min(BIAS, Math.max(0.07, (1.6 * step * Math.hypot(this.dir.x, this.dir.z)) / Math.max(0.02, this.dir.y))) / SUN_DEEP;
    this.sun.target.position.copy(c);
    this.sun.target.updateMatrixWorld();
    LIT.nearAt.value.set(c.x, c.y, c.z, n);
    LIT.nearX.value.copy(right);
    LIT.nearY.value.copy(up);
    this.flash.target.position.copy(c);
    const on = LIT.woodOn.value;
    if (!woods || this.noWood) on.z = 0;
    if (!woods) return;
    // (what stands there stands still and the sun hardly moves: a picture of it serves until we have gone some way. Put on whole steps of its own grid, so that
    // the next one falls on the same places.)
    const T = this.woods!,
      w = T.width / 2,
      back = this.woodAt;
    const begin = (i: 0 | 1) => {
      const R = WOOD_HALF[i],
        o = back[i],
        m = new THREE.Vector3(eye.x + fwd.x * R * (i ? 0.85 : 0.6), eye.y, eye.z + fwd.z * R * (i ? 0.85 : 0.6)),
        k = this.woodCam,
        big = (2 * R) / w,
        snap2 = (v: THREE.Vector3, a: THREE.Vector3) => v.addScaledVector(a, Math.round(v.dot(a) / big) * big - v.dot(a));
      // (the picture that goes is needed till the other is all there)
      if (into.getComponent(i) < 1 || (!o.stale && m.distanceTo(o.m) < (i ? 45 : 24) && this.dir.angleTo(o.dir) < 0.004)) return false;
      o.stale = false;
      o.m.copy(m);
      o.dir.copy(this.dir);
      snap2(m, right);
      snap2(m, up);
      k.left = k.bottom = -R;
      k.right = k.top = R;
      k.position.copy(m).addScaledVector(this.dir, WOOD_DEEP / 2);
      k.up.set(0, 1, 0);
      k.lookAt(m);
      k.updateProjectionMatrix();
      k.updateMatrixWorld();
      this.job = { i, some: gather!(i, { m: m.clone(), right, up, half: R }), m: new THREE.Matrix4().makeTranslation(0.5, 0.5, 0.5).multiply(new THREE.Matrix4().makeScale(0.5, 0.5, 0.5)).multiply(k.projectionMatrix).multiply(k.matrixWorldInverse) };
      for (const v of [T.viewport, T.scissor]) v.set((1 - o.use) * w, i * w, w, w);
      const was = this.r.getClearColor(new THREE.Color()),
        al = this.r.getClearAlpha();
      this.r.setRenderTarget(T);
      this.r.setClearColor(0xffffff, 1);
      this.r.clear();
      this.r.setClearColor(was, al);
      return true;
    };
    const into = LIT.woodIn.value;
    into.set(slow ? Math.min(1, into.x + by) : 1, slow ? Math.min(1, into.y + by) : 1);
    if (this.job && back[this.job.i].stale) this.job = undefined;
    const dirty = this.r.shadowMap.needsUpdate,
      auto = this.r.autoClear;
    this.r.shadowMap.needsUpdate = false;
    this.r.autoClear = false;
    if (moving) this.figure(T, eye, fwd, level, right, up);
    for (;;) {
      if (!this.job && !begin(0) && !begin(1)) break;
      const job = this.job!,
        { done, value } = job.some.next();
      if (done) {
        const o = back[job.i];
        o.use = 1 - o.use;
        LIT.woodM.value[job.i * 2 + o.use].copy(job.m);
        on.setComponent(job.i, o.use);
        if (slow && on.z > 0.5) into.setComponent(job.i, 0);
        this.job = undefined;
      } else if (value.length) {
        for (const c of this.casters.children) c.visible = value.includes(c as THREE.Mesh);
        this.r.setRenderTarget(T);
        this.r.render(this.casters, this.woodCam);
      }
      if (slow) break;
    }
    // (none before there is one of each)
    on.z = !this.noWood && (on.z > 0.5 || !this.drawing) ? 1 : 0;
    this.r.autoClear = auto;
    this.r.shadowMap.needsUpdate = dirty;
    this.r.setRenderTarget(null);
  }
  /** The shadows of whoever moves, beyond the sharp ones: drawn anew, only where there are any. Those who stand wholly within the sharp ones need none here; and whoever is wholly outside those is left out there. */
  private figure(T: THREE.WebGLRenderTarget, eye: THREE.Vector3, fwd: THREE.Vector3, level: number, right: THREE.Vector3, up: THREE.Vector3) {
    const w = T.width / 2,
      c = LIT.nearAt.value,
      n = this.near,
      // (how far a shadow reaches over level ground, for each metre of height)
      long = Math.min(12, Math.hypot(this.dir.x, this.dir.z) / Math.max(0.05, this.dir.y)),
      far = this.figures.filter(({ mesh, ball: { center: b, radius: r } }) => {
        if (!mesh.visible) return false;
        const o = new THREE.Vector3(b.x - c.x, b.y - c.y, b.z - c.z),
          a = Math.max(Math.abs(o.dot(right)), Math.abs(o.dot(up)));
        mesh.castShadow = a - r < n;
        return Math.max(a, Math.abs(o.x) + 5 * long, Math.abs(o.z) + 5 * long) + r > GIVES * n;
      }),
      k = this.figureCam,
      was = [T.viewport.clone(), T.scissor.clone()],
      had = this.r.getClearColor(new THREE.Color()),
      al = this.r.getClearAlpha();
    for (const i of [0, 1]) {
      const R = FIGURE_HALF[i],
        big = (2 * R) / w,
        m = new THREE.Vector3(eye.x + fwd.x * FIGURE_AHEAD[i], level, eye.z + fwd.z * FIGURE_AHEAD[i]);
      // (on whole steps of its own grid, so that edges do not crawl as we go)
      for (const v of [right, up]) m.addScaledVector(v, Math.round(m.dot(v) / big) * big - m.dot(v));
      const g = [2, 2, -1, -1];
      for (const f of this.figures) f.shade.visible = false;
      for (const { shade, ball: { center: b, radius: r } } of far) {
        const o = new THREE.Vector3().subVectors(b, m),
          x = o.dot(right),
          y = o.dot(up);
        // (in the wider one only who is not wholly in the middle of the other)
        if (Math.abs(x) - r > R || Math.abs(y) - r > R) continue;
        if (i) {
          const q = b.clone().sub(this.figureAt);
          if (Math.max(Math.abs(q.dot(right)), Math.abs(q.dot(up))) + r < 0.86 * FIGURE_HALF[0]) continue;
        }
        shade.visible = true;
        (g[0] = Math.min(g[0], x - r)), (g[1] = Math.min(g[1], y - r)), (g[2] = Math.max(g[2], x + r)), (g[3] = Math.max(g[3], y + r));
      }
      if (!i) this.figureAt.copy(m);
      const at = LIT.figIn.value[i];
      if (g[2] < g[0]) {
        at.set(2, 2, -1, -1);
        continue;
      }
      // (whole points, and two at each edge that are not asked)
      const p = g.map((v, j) => Math.max(0, Math.min(w, j < 2 ? Math.floor(((v / R) * 0.5 + 0.5) * w) - 2 : Math.ceil(((v / R) * 0.5 + 0.5) * w) + 2)));
      at.set((p[0] + 2) / w, (p[1] + 2) / w, (p[2] - 2) / w, (p[3] - 2) / w);
      k.left = k.bottom = -R;
      k.right = k.top = R;
      k.position.copy(m).addScaledVector(this.dir, WOOD_DEEP / 2);
      k.up.set(0, 1, 0);
      k.lookAt(m);
      k.updateProjectionMatrix();
      k.updateMatrixWorld();
      LIT.woodM.value[4 + i].makeTranslation(0.5, 0.5, 0.5).multiply(new THREE.Matrix4().makeScale(0.5, 0.5, 0.5)).multiply(k.projectionMatrix).multiply(k.matrixWorldInverse);
      T.viewport.set(i * w, 2 * w, w, w);
      T.scissor.set(i * w + p[0], 2 * w + p[1], p[2] - p[0], p[3] - p[1]);
      this.r.setRenderTarget(T);
      this.r.setClearColor(0xffffff, 1);
      this.r.clear();
      this.r.render(this.figured, k);
    }
    this.r.setClearColor(had, al);
    T.viewport.copy(was[0]);
    T.scissor.copy(was[1]);
  }
  private figureAt = new THREE.Vector3();
  /** Those who may ever throw one. */
  cast(who: Figure[]) {
    this.figures = who;
    this.figured.add(...who.map((f) => f.shade));
  }
}

/** Animals or people that throw shadows (beasts.ts, `Band`): as the scene has them, as the far shadows' picture has them, and the ball they are all in (m, from the origin). */
export interface Figure {
  mesh: THREE.Mesh;
  shade: THREE.Mesh;
  ball: THREE.Sphere;
}
/** From the scene as drawn to the picture the brushes start from. */
/** A sea of cloud in the low land, seen from above it: a rolling top that the line of sight meets on its way (or not, where a hill stands out of it). It thins to
 * nothing where the land behind comes near, so that a hill rises out of it softly. `sea`: how high it lies, how much of it there is, how high its billows are, and its drift. `lair`: its
 * middle, and from how far off it to where it thins out. Now and then it tears open, and one sees how deep it is. */
const CLOUDSEA = `uniform vec4 sea, lair, woodOn; uniform vec2 here, woodIn, woodLift; uniform sampler2D heap, woodT; uniform mat4 woodM[6]; ${VN3} float seaT;
${WOODS}
      float torn(vec2 w) { float t = sea.w * 0.006; vec2 v = w + 130.0 * (vec2(vn3(vec3(w / 310.0, 151.0 + t)), vn3(vec3(w / 310.0, 157.0 + t))) - 0.5); return vn3(vec3(v / 620.0, 161.0 + t)) + 0.2 * (vn3(vec3(v / 110.0, 163.0 + 2.0 * t)) - 0.5); }
      // how high its top stands there (0 to 1), as one sees it who sees no less than s metres: here heaped, there a smooth sheet; the heaps of three sizes each go their own way, so it boils slowly
      float swell(vec2 w, float s) { float t = sea.w; w += t * vec2(1.5, 0.5); vec2 v = w + 90.0 * (vec2(vn3(vec3(w / 700.0, 141.0)), vn3(vec3(w / 700.0, 143.0))) - 0.5);
        float o = vn3(vec3(w / 1700.0, 129.0)), full = smoothstep(0.12, 0.5, vn3(vec3(v / 900.0, 127.0 + t * 0.002))), a = textureLod(heap, v / 2300.0, log2(s * 0.223)).r, b = textureLod(heap, (mat2(0.8, 0.6, -0.6, 0.8) * v + 0.5 * t) / 2050.0, log2(s * 0.25)).g, c = textureLod(heap, (v.yx - 0.7 * t) / 1500.0, log2(s * 0.341)).b;
        return 0.22 * o + mix(0.3 + 0.1 * a, 0.46 * a + (0.3 + 0.7 * a) * (0.24 * b + 0.12 * c), full); }
      vec4 cloudsea(vec3 ray, float far, float mu) {
        float up = eye.y - sea.x, A = sea.z, ta = max(0.0, (up - 0.5 * A) / -ray.y), tb = min((up + 0.5 * A) / -ray.y, 60000.0); if (ta > far || up < 0.5 * A) return vec4(0.0);
        const int N = 18; float s = (tb - ta) / float(N), was = 1e9, hit = tb, k = max(3.0, 0.7 * s);
        for (int i = 1; i <= N; i++) { float t = ta + s * float(i); vec3 q = eye + ray * t; float d = q.y - sea.x - A * (swell(q.xz + here, k) - 0.5); if (d < 0.0) { hit = was > 1e8 ? t : t - s * -d / (was - d); break; } was = d; }
        hit = min(hit, tb); vec3 at3 = eye + ray * hit; vec2 w = at3.xz + here; k = 3.0 + 0.0035 * hit; float e = 5.0 + 0.004 * hit, h = swell(w, k); vec2 g = (vec2(swell(w + vec2(e, 0.0), k), swell(w + vec2(0.0, e), k)) - h) * A / e;
        vec2 to = sd.xz / max(0.05, length(sd.xz)); float rise = clamp(sd.y / max(0.05, length(sd.xz)), 0.25, 1.2), sh = 0.0; float down = smoothstep(0.25, 0.8, -ray.y); vec3 n = normalize(vec3(-(2.0 + 1.6 * down) * g.x, 1.0, -(2.0 + 1.6 * down) * g.y)); // (from above nothing but light and shade tells of heaps)
        // (a heap throws its shade on the next one)
        for (int i = 1; i <= 3; i++) { float r = 22.0 * float(i * i); sh = max(sh, (A * (swell(w + to * r, 24.0) - h) - rise * r) / (10.0 + 0.25 * r)); }
        float open = torn(w), rim = smoothstep(0.5, 0.69, open), hollow = smoothstep(0.25, 0.72, h) * (1.0 - 0.6 * rim), lit = smoothstep(0.0, 1.0, 0.48 + 0.75 * dot(n.xz, to)) * (1.0 - 0.8 * clamp(sh, 0.0, 1.0)) * mix(0.45, 1.0, hollow);
        // (the islands' shadows lie on it, not black, for light goes about in a cloud)
        if (woodOn.z > 0.5) lit *= mix(0.25, 1.0, woods(at3));
        float L = dot(ag, vec3(0.3, 0.55, 0.15)), M = dot(ac, vec3(0.3, 0.55, 0.15)); vec3 warm = mix(vec3(1.0, 0.94, 0.84) * L, ag, 0.4), cool = mix(vec3(0.40, 0.52, 0.80) * mix(M, L, 0.5), ac, 0.15);
        vec3 c = mix(cool * mix(0.66, 1.0, hollow), warm * mix(1.0, 1.25, hollow), lit) + ag * 0.35 * pow(mu, 6.0) * (1.0 - 0.6 * hollow);
        float fray = 24.0 + 80.0 * vn3(vec3(w / 46.0, at3.y / 46.0 + 3.0)), deep = max(0.0, far - hit); // (soft where something goes into it, and shut some 60 m further in, or sunlit rock down there shone through)
        seaT = hit; return vec4(c, sea.y * (1.0 - 0.94 * smoothstep(0.68, 0.79, open)) * (1.0 - exp(-deep / fray - deep * deep / 2500.0)) * (1.0 - smoothstep(lair.z, lair.w, distance(w, lair.xy))) * smoothstep(60000.0, 30000.0, hit)); }`;
/** Heaps as a cloud's top has them: round ones, large and small, piled on one another, how high they stand (0 to 1). Three sizes of them (5, 13 and 31 across), in a picture that goes on over its edges. Drawn once. */
const HEAPS = `varying vec2 vUv; vec4 rnd(vec2 c, float s) { return fract(sin(vec4(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)), dot(c, vec2(419.2, 371.9)), dot(c, vec2(73.3, 157.9))) + s) * 43758.5453); }
      float heaps(float n, float s) { vec2 p = vUv * n, c = floor(p); float h = 0.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = c + vec2(i, j); vec4 q = rnd(mod(o, n), s); float r = 0.5 + 0.62 * q.z * sqrt(q.z); vec2 d = (o + 0.15 + 0.7 * q.xy - p) / r; float b = r * sqrt(max(0.0, 1.0 - dot(d, d))) * (0.75 + 0.4 * q.w), t = clamp(0.5 + 0.5 * (b - h) / 0.12, 0.0, 1.0); h = mix(h, b, t) + 0.12 * t * (1.0 - t); } return h / 1.2; }
      void main(){ gl_FragColor = vec4(heaps(5.0, 1.0), heaps(13.0, 2.0), heaps(31.0, 3.0), 1.0); }`;
export class Develop {
  main: THREE.WebGLRenderTarget;
  out: THREE.WebGLRenderTarget;
  private glow: { a: THREE.WebGLRenderTarget; b: THREE.WebGLRenderTarget }[];
  private cut: Pass;
  private blur: Pass;
  private last: Pass;
  private heap = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
  private piled = false;
  constructor(
    public w: number,
    public h: number,
    cam: THREE.PerspectiveCamera,
    /** The size of the picture on the screen, which the brushes may lay larger than this one: the glow is as wide as suits that. */
    W = w,
    H = h,
    samples = 4,
    /** How many looks into a storm's rain (squall.ts). */
    looks = 14,
  ) {
    const half = { type: THREE.HalfFloatType, depthBuffer: false } as const;
    this.main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples, depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType) });
    this.out = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false });
    this.glow = [5, 14].map((d) => ({ a: new THREE.WebGLRenderTarget(Math.ceil(W / d), Math.ceil(H / d), half), b: new THREE.WebGLRenderTarget(Math.ceil(W / d), Math.ceil(H / d), half) }));
    this.cut = new Pass("uniform sampler2D t; uniform vec2 px; uniform float th; varying vec2 vUv; void main(){ vec3 c = vec3(0.0); for (int j = 0; j < 3; j++) for (int i = 0; i < 3; i++) { vec3 q = texture2D(t, vUv + (vec2(i, j) - 1.0) * px * 0.33).rgb; if (!any(isnan(q))) c += clamp(q, vec3(0.0), vec3(12.0)); } c /= 9.0; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * max(0.0, l - th) / max(l, 1e-3), 1.0); }", { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 1 } });
    this.blur = new Pass("uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb * 0.2; for (int i = 1; i < 5; i++) { float g = i == 1 ? 0.17 : i == 2 ? 0.12 : i == 3 ? 0.07 : 0.04; c += g * (texture2D(t, vUv + d * float(i) * 1.6).rgb + texture2D(t, vUv - d * float(i) * 1.6).rgb); } gl_FragColor = vec4(c, 1.0); }", { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.last = new Pass(
      `uniform sampler2D img, dep, b0, b1; uniform mat4 inv, proj; uniform vec3 eye, sd, ac, ag, gs, gl; uniform vec2 px; uniform float dens, base, fall, start, con, sat, vig; varying vec2 vUv;
      ${CLOUDSEA} ${CURTAIN.replace("LOOKS", String(looks))} uniform float rainG;
      ${CAVEGLOW}
      vec3 at(vec2 uv){ vec4 p = inv * vec4(uv * 2.0 - 1.0, texture2D(dep, uv).r * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
      void main(){
        float D = texture2D(dep, vUv).r; bool sky = D >= 1.0; vec3 c = texture2D(img, vUv).rgb, p = at(vUv), ray = p - eye; float len = length(ray), whole = len; ray /= len; if (sky) len = 9000.0; gl_FragDepth = D;
        float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        vec3 n = -ray; if (!sky && (len < 260.0 || cvSea.w > 0.0)) {
          vec3 a1 = at(vUv + vec2(px.x, 0.0)) - p, a2 = p - at(vUv - vec2(px.x, 0.0)), b1x = at(vUv + vec2(0.0, px.y)) - p, b2x = p - at(vUv - vec2(0.0, px.y));
          n = normalize(cross(dot(a1, a1) < dot(a2, a2) ? a1 : a2, dot(b1x, b1x) < dot(b2x, b2x) ? b1x : b2x)); if (len < 260.0) { float occ = 0.0; const int N = 10;
          for (int i = 0; i < N; i++) { float f = (float(i) + jit) / float(N), a = float(i) * 2.399963 + jit * 6.2831, R = 0.25 + 3.2 * f * f; vec2 o = vec2(cos(a), sin(a)) * R * proj[1][1] * 0.5 / len; o.x *= px.x / px.y; vec3 q = at(vUv + o) - p; float dd = dot(q, q); occ += max(0.0, dot(q, n) - 0.03 * sqrt(dd) - 0.002 * len) / (sqrt(dd) + 1e-3) * smoothstep(R * 2.2, R * 0.6, sqrt(dd)); }
          c *= pow(clamp(1.0 - 1.35 * occ / float(N), 0.0, 1.0), 1.1 * smoothstep(260.0, 160.0, len)); }
        }
        if (cvSea.w > 0.0) c = caves(c, p, eye, ray, len, sky, n, 2.0 * len * px.y / proj[1][1]);
        float mu = max(dot(ray, sd), 0.0); if (sea.y > 0.003 && ray.y < -0.0005) { vec4 q = cloudsea(ray, sky ? 1e6 : len, mu); c = mix(c, q.rgb, q.a); if (q.a > 0.0) { len = mix(len, seaT, q.a); sky = sky && q.a < 0.5; if (q.a > 0.5) { float z = proj[3][2] / (D * 2.0 - 1.0 + proj[2][2]) * seaT / whole; gl_FragDepth = clamp(0.5 + 0.5 * (proj[3][2] / z - proj[2][2]), 0.0, 1.0); } } }
        float L = max(0.0, len - start), dy = ray.y * L / fall, od = dens * exp(-(eye.y + ray.y * min(start, len) - base) / fall) * L * (abs(dy) < 1e-3 ? 1.0 : (1.0 - exp(-dy)) / dy); if (sky) od *= 0.22;
        c = mix(mix(ac, ag, 0.75 * pow(mu, 5.0) + 0.15 * mu), c, exp(-min(od, 30.0)));
        if (bodyF.w > 0.0) { vec4 vl = veil(vec3(0.0, eye.y - rainG, 0.0), ray, sky ? 9500.0 : length(p - eye), jit); c = mix(c, c * vl.a + vl.rgb, bodyF.w); }
        c += cvAir + 0.8 * (0.55 * texture2D(b0, vUv).rgb + 0.6 * texture2D(b1, vUv).rgb);
        c = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0); float y = dot(c, vec3(0.2126, 0.7152, 0.0722)); c += vec3(0.011, 0.017, 0.023) * (1.0 - smoothstep(0.0, 0.16, y)); c = mix(vec3(y), c, sat); /* (no painter leaves a shadow black) */ c *= mix(gs, gl, smoothstep(0.0, 0.7, y));
        c = pow(max(c, 0.0), vec3(1.0 / 2.2)); c = mix(vec3(0.5), c, con); vec2 v = vUv - 0.5; c *= 1.0 - vig * smoothstep(0.25, 0.85, length(v * vec2(1.0, 0.9)));
        gl_FragColor = vec4(c + (jit - 0.5) / 255.0, 1.0); }`,
      {
        img: { value: this.main.texture }, dep: { value: this.main.depthTexture }, b0: { value: this.glow[0].a.texture }, b1: { value: this.glow[1].a.texture },
        inv: { value: new THREE.Matrix4() }, proj: { value: cam.projectionMatrix }, eye: { value: cam.position }, sd: SKY.sd, ac: { value: new THREE.Color() }, ag: { value: new THREE.Color() }, gs: { value: new THREE.Color() }, gl: { value: new THREE.Color() },
        ...CAVES, px: { value: new THREE.Vector2(1 / w, 1 / h) }, dens: { value: 0 }, base: { value: 0 }, fall: { value: 1 }, start: { value: 0 }, con: { value: 1 }, sat: { value: 1 }, vig: { value: 0 }, sea: { value: new THREE.Vector4() }, lair: { value: new THREE.Vector4(0, 0, 1e9, 2e9) }, heap: { value: this.heap.texture }, here: AIR.here, rough: AIR.rough, ...RAINS,
        woodT: LIT.woodT, woodM: LIT.woodM, woodOn: LIT.woodOn, woodIn: LIT.woodIn, woodLift: { value: new THREE.Vector2(0.6 / WOOD_DEEP, 0.6 / WOOD_DEEP) },
      },
      // (it hands on how far off all is, the cloud with it: the brushes go by that, and drew the hidden hills' edges on it)
      { depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth },
    );
  }
  set(w: Weather, floor: number) {
    const u = this.last.m.uniforms;
    u.ac.value.copy(C(w.air.color)), u.ag.value.copy(C(w.air.glow)), u.gs.value.copy(C(w.grade.shadows)), u.gl.value.copy(C(w.grade.lights));
    u.dens.value = w.air.density, u.base.value = floor, u.fall.value = w.air.fall, u.start.value = w.air.start;
    u.con.value = w.grade.contrast, u.sat.value = w.grade.saturation, u.vig.value = w.grade.vignette;
  }
  /** The sea of cloud: how high it lies (m), how much there is of it (0: none), how high its billows are, the time. */
  sea(h: number, k: number, high: number, time: number, at?: { x: number; z: number; from: number; to: number }) {
    if (k > 0.003 && !this.out.depthTexture) (this.out.depthBuffer = true), (this.out.depthTexture = new THREE.DepthTexture(this.out.width, this.out.height, THREE.FloatType)), this.out.dispose();
    this.last.m.uniforms.sea.value.set(h, k, high, time);
    this.last.m.uniforms.lair.value.set(at?.x ?? 0, 131072 - (at?.z ?? 0), at?.from ?? 1e9, at?.to ?? 2e9);
  }
  /** How far off all is, for the brushes: with the cloud, where there is any. */
  get depth(): THREE.DepthTexture {
    return (this.last.m.uniforms.sea.value.y > 0.003 && this.out.depthTexture) || this.main.depthTexture!;
  }
  /** What is to be worked out before the picture (the ground's paint, once.ts). */
  before?: (r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera, w: number, h: number) => void;
  /** Draw nothing. */
  quiet = false;
  /** Tell the chip that the samples are not wanted any more once they have been put together: one that works in tiles need not write them out. */
  lets = false;
  private letGo(r: THREE.WebGLRenderer) {
    const gl = r.getContext() as WebGL2RenderingContext,
      f = (r.properties.get(this.main) as { __webglMultisampledFramebuffer?: WebGLFramebuffer }).__webglMultisampledFramebuffer;
    if (!f || !this.main.samples) return;
    r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, f);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, null as unknown as WebGLFramebuffer);
  }
  /** How many samples a point. */
  sampled(n: number) {
    if (n === this.main.samples) return;
    this.main.dispose();
    this.main.samples = n;
  }
  run(r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera) {
    if (this.quiet) return;
    this.before?.(r, scene, cam, this.main.width, this.main.height);
    r.setRenderTarget(this.main);
    r.render(scene, cam);
    if (this.lets) this.letGo(r);
    let src = this.main.texture;
    this.glow.forEach(({ a, b }, i) => {
      this.cut.m.uniforms.t.value = src;
      this.cut.m.uniforms.px.value.set(1 / a.width, 1 / a.height);
      this.cut.m.uniforms.th.value = i ? 0 : 1;
      this.cut.run(r, a);
      this.blur.m.uniforms.t.value = a.texture;
      this.blur.m.uniforms.d.value.set(1 / a.width, 0);
      this.blur.run(r, b);
      this.blur.m.uniforms.t.value = b.texture;
      this.blur.m.uniforms.d.value.set(0, 1 / a.height);
      this.blur.run(r, a);
      src = a.texture;
    });
    if (!this.piled && this.last.m.uniforms.sea.value.y > 0) (this.piled = true), new Pass(HEAPS, {}).run(r, this.heap);
    this.last.m.uniforms.inv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
    this.last.run(r, this.out);
  }
  resize(w: number, h: number, W = w, H = h) {
    this.w = w;
    this.h = h;
    this.main.setSize(w, h);
    this.out.setSize(w, h);
    [5, 14].forEach((d, i) => (this.glow[i].a.setSize(Math.ceil(W / d), Math.ceil(H / d)), this.glow[i].b.setSize(Math.ceil(W / d), Math.ceil(H / d))));
    this.last.m.uniforms.px.value.set(1 / w, 1 / h);
  }
}
void rough;
