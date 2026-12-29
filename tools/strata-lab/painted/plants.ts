// What grows on the painted land. The wood: Vista's trees (few of them), each drawn in one of three versions by how far off
// it stands. The grass: placed by the card itself, on the world's own cells, wherever the ground is grassy; a small picture
// holds a texel for every tuft in view, worked out again when the camera has moved on, and the blades read theirs from it.
import * as THREE from "three";
import { TREE_KINDS, hash2, vnoise } from "../vista/common";
import { rng } from "../concept/models/mesh";
import { flowing, EYE } from "../concept/stage/flow";
import { blade } from "../concept/stage/leaves";
import { VN3 } from "../concept/stage/wind";
import { type Box, GRID, Pass, SUNLIT, lit } from "./air";
import { CLEARS, Cards, LEAVES, type Pictures, type Slot } from "./cards";
import { HEADED, LAND, READ, SPARE, groundShader } from "./ground";
import { BED_COLOURS, LOW_SEEDS, isRock, isStill } from "./low";
import { REACHES, ROOTWOOD, isBent, roomOf, wideOf } from "./lands";
import { GUSTS, NEARBY } from "./gusts";
import { AUTUMN, isStiff } from "./lands";
import { type Horizon, RISE } from "./horizon";
import { sprayPicture } from "../concept/models/sprays";
import type { Grown } from "./trees";

/** Leaves out what has dissolved. */
export const GRAIN = "varying vec2 vFade;\nvoid main() { float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (grain >= vFade.x || grain < vFade.y) discard;";
/** The same for its shadow: else the shadow is there in full until the tree is off the list, and then gone at once. */
export function thinning(m: THREE.Material) {
  const was = m.onBeforeCompile,
    key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r);
    if (!sh.fragmentShader.includes("void main() {")) throw new Error("three's depth shader begins another way now");
    // (its grain lies still on the land: it went along with the square, and what dissolved flickered in its shadow)
    sh.uniforms.grid = GRID;
    sh.vertexShader = `#define CASTS\n${sh.vertexShader}`;
    sh.fragmentShader = `uniform vec2 grid;\n${sh.fragmentShader.replace("void main() {", GRAIN.replace("gl_FragCoord.xy", "gl_FragCoord.xy + grid"))}`;
  };
  m.customProgramCacheKey = () => key + "thinning";
}
/** The light on a tree, and where it is left out while it dissolves. */
function fading<M extends THREE.Material>(m: M): M {
  lit(m, [0.8, 2.2]);
  const was = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r);
    // (more of the sky's light gets into a crown than the stage lets in: without it a tree in the shade is black)
    const less = "reflectedLight.indirectDiffuse *= mix(0.3, 1.0, vOpen);";
    if (!sh.fragmentShader.includes(less)) throw new Error("the stage's leaves are lit another way now");
    sh.fragmentShader = sh.fragmentShader.replace(less, "reflectedLight.indirectDiffuse *= mix(1.1, 2.1, vOpen);").replace("void main() {", GRAIN);
  };
  return m;
}
/** The leaves of a spray (../concept/models/sprays.ts): a stroke of a crown is cut into them, and each is light or dark by itself. */
const SPRAY = (() => {
  const levels = sprayPicture(),
    t = new THREE.DataTexture(levels[0].data, levels[0].width, levels[0].height, THREE.RGFormat, THREE.UnsignedByteType);
  t.mipmaps = levels as unknown as typeof t.mipmaps;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return { value: t };
})();
/** `soft`: a leaf's edge covers as many samples of a point as it covers of the point (as with the far trees, cards.ts); cut hard, thousands of thin leaves shimmered against the sky with every step. */
function sprayed<M extends THREE.Material>(m: M, soft = false): M {
  const was = m.onBeforeCompile,
    key = m.customProgramCacheKey();
  if (soft) m.alphaToCoverage = true;
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r);
    sh.uniforms.sprays = SPRAY;
    if (!sh.fragmentShader.includes("void main() {")) throw new Error("a leaf's shader begins another way now");
    sh.fragmentShader = `uniform sampler2D sprays; varying vec3 vSpray;\n${sh.fragmentShader.replace("void main() {", "void main() { float leafA = 1.0; vec2 leafy = texture2D(sprays, vec2((vSpray.z + clamp(vSpray.x, 0.02, 0.98)) * 0.125, vSpray.y)).rg; if (vSpray.z < -0.5) leafy = vec2(1.0, 0.5); else " + (soft ? "{ leafA = clamp((leafy.x - 0.5) / max(fwidth(leafy.x), 0.02) + 0.5, 0.0, 1.0); if (leafA < 0.1) discard; }" : "if (leafy.x < 0.5) discard;"))}`
      .replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb *= 2.0 * leafy.y;" + (soft ? " diffuseColor.a *= leafA;" : ""));
  };
  m.customProgramCacheKey = () => `${key}sprayed${soft ? "soft" : ""}`;
  return m;
}
/** How far (m) a tree is drawn near, middling and far. */
type Reach = [number, number, number] & { forced?: number };
const REACH: Reach = [72, 260, 1700],
  /** And what stands low. */
  LOW_REACH: Reach = [26, 80, 270],
  /** And that where far ones are pictures (cards.ts), on a small screen: a bush of a metre is 7 points high at 42 m there. (The near ones as far as on a wall: nearer by, a creeper's leaves were seen to be fewer and larger.) */
  LOW_FLAT: Reach = [26, 42, 270],
  /** How far (m) low things throw sharp shadows then: by their middle version, all of them. (By the plainest, a round lump, a thorn bush laid a dark patch on the grass.) */
  LOW_CASTS = 90;
/** How much further (or less far) than that a low thing is to be seen, by how tall it is (m): all were gone at one distance, a stone and a thicket, and came in there all at once
 * as one went fast (the owner, 2026-12-23: they "pop in and out"). In the shader too. */
const seenBy = (h: number) => Math.min(1.8, Math.max(0.5, 0.35 + 0.65 * h)),
  SEEN_BY = "clamp(0.35 + 0.65 * stand.w, 0.5, 1.8)",
  /** From which part of its way it begins to go. */
  GOES = 0.7;
/** How much further off than another a tree changes, by its height (m): a giant of 60 m filled the picture at the 70 m at which it became a few cones on a pole, its leaves shrinking away in the air
 * beside it, as if they fell (the owner, 2026-12-24). A small screen, with a slower card, gets less of it. */
const TALLEST = 2.6,
  tallness = (h: number, most = TALLEST) => Math.min(most, Math.max(1, h / 23)),
  /** How tall one stands (m), of the height it was planned with: `sorted` and `wanted` must agree. */
  stands = (h: number, kind: number, c: number, r: number, low: boolean) => h * (low || kind >= 400 ? 1 : 0.62 + 0.3 * hash2(c, r, 9));
/** A version goes over into the next between these parts of its reach. */
const OVER = [0.92, 1.08],
  /** And a low thing into its picture, on a small screen: it cannot become that first, point by point, so it takes longer over it (`walk.mjs versions --lite --own`: 8.5% of what is seen in a step, now 6.3). */
  SOFTLY = [0.82, 1.08];
const SEEDS = 6;
const TILE = 64,
  /** The square of sharp shadows. */
  SHARP = { half: 80, ahead: 58, level: 0 };
/** Sharp shadows lie in a square of so many metres to each side (Light.near), its middle ahead of us. */
export const sharpen = (near: number, ahead = 0.72) => void ((SHARP.half = near), (SHARP.ahead = near * ahead)),
  /** How high the ground lies where they are (m): the square lies on it, however high we are. */
  levelled = (y: number) => (SHARP.level = y);

/** Whether what is right before our eyes dissolves. (Not for a check that looks on from behind us: nobody is ever seen walking there, and every bush passed was a seam, `walk.mjs onward`.) */
export const PARTS = { value: 1 };
/** A tree goes over from one version to the next by dissolving, over some metres: both are drawn there, each in the places of the
 * screen the other leaves out. `band`: from where to where (m) this version comes in, and goes out; each tree a little nearer or
 * further (`turn.w`). The brushes close over the grain of it. */
const TREE = {
  decl: `attribute vec4 stand, turn, to, toNor, toCol; attribute vec3 hue; attribute vec4 more; varying vec3 vSpray; uniform vec4 band; uniform vec3 change; uniform float bends, sized, parts; uniform vec4 leaves4; uniform vec3 eyeAt; varying vec2 vFade; ${NEARBY}
    // As it goes further off a version becomes the next one, point by point (trees.ts, towards), and is just that when the next takes over: nothing is seen of it.
    // (change: from where to where, m, or never; how large the next one is drawn.)
    float becomes() {
      #ifdef CASTS
      // (not its shadow: that is of the version's own shape, and dissolves into the next one's where that takes over. A leaf that grew into another moved the edges of its shade, and those go by whole points of
      // the shadow map: 5 cm at once, all along it, before our feet. A quarter of a crown's shadow is another when the next version throws it (shades.ts), so somewhere on our way it changes: where the sharp ones
      // end, 120 m off, it is a small part of the picture. Between 40 and 88 m, where it was for some hours of 2026-12-24, it was fifteen times as much: walk.mjs floor)
      return 0.0;
      #endif
      // (Evenly by what share nearer one has come. But a tree's nearest version, where that reaches far, as on a fast card, evenly by metres: at 30x most of the maples' large leaves broke up into small ones in the
      // last second and a half, near by, where it shows most. So it begins sooner, and by the size a crown has in the picture some 40% less of it is another in the worst second. Where it reaches no further than 66 m
      // that would be more, not less: walk.mjs still. far: how much of the one and of the other, by where it begins, as Wood.becomes has that by the detail: 0 at 1, 1 at 2.4)
      if (change.y <= 0.0) return 0.0; float d = max(distance(stand.xz, eyeAt.xz) / turn.w, 1.0), far = change.z > 0.95 ? clamp(8.93 * change.x / change.y - 1.62, 0.0, 1.0) : 0.0,
        t = clamp(mix(log(d / change.x) / log(change.y / change.x), (d - change.x) / (change.y - change.x), far), 0.0, 1.0); return mix(t, t * t * (3.0 - 2.0 * t), 0.4); }
    // How far the wind has moved a point of a tree (v, from its foot): the whole of it leans with the gusts that reach it, a little late, and
    // swings back in its own time, the slower the taller; its limbs dip and rise, each side on its own; its leaves shiver. (After the
    // stage's leaning, wind.ts; its own because these trees are many, and must not start when the origin of the scene moves.)
    vec3 leans(vec3 v, float t) {
      float H = stand.w, h = clamp(v.y / H, 0.0, 1.25), id = fract(turn.z), g = gustsAt(stand.xz).y, pace = 6.2832 / (1.5 + 0.095 * H), top = 0.075 * H * pow(h, 1.45), swing = sin(pace * t + id * 6.2832), r = length(v.xz), c = r > 0.01 ? atan(v.z, v.x) : 0.0;
      float become = becomes(), calm = change.z < 0.0 ? 1.0 - become : 1.0; vec2 side = vec2(-blow.y, blow.x); vec3 o = vec3(0.0); o.xz = blow * top * (g * (0.7 + 0.42 * swing) + 0.12 * gust * swing) + calm * side * top * (0.12 * gust + 0.3 * g) * sin(pace * 0.83 * t + id * 17.0); o.y = -0.5 * dot(o.xz, o.xz) / H;
      float dip = calm * 0.06 * r * smoothstep(0.12, 0.35, h) * (0.25 * gust + g); o.y += dip * (sin(t * 1.75 + id * 20.0 + 2.0 * sin(2.0 * c + id * 6.0) + 0.1 * v.y) - 0.35 * g); o.xz += blow * dip * 0.6 * sin(t * 2.3 + id * 31.0 + 1.7 * sin(c + id * 9.0));
      return o + more.x * mix(more.y, toCol.w, become) * calm * 0.011 * H * (0.3 + g) * vec3(sin(t * 3.9 + id * 40.0 + v.y * 1.1 + v.x), 0.7 * sin(t * 3.1 + id * 40.0 + v.z), sin(t * 4.4 + id * 80.0 + v.x * 0.9)); }`,
  pose: `{ float cut = floor(more.w * 255.0 + 0.5), corner = mod(cut, 4.0); vSpray = vec3(corner == 1.0 ? 0.0 : corner == 3.0 ? 1.0 : 0.5, corner == 2.0 ? 1.0 : 0.0, cut < 0.5 ? -1.0 : mod(floor(cut * 0.25), 8.0)); }
    float become = becomes(); vec3 q = mix(position, to.xyz * ${REACHES.toFixed(1)} * abs(change.z), become), nq = mix(normal, toNor.xyz, become); { float d = distance(stand.xz, eyeAt.xz), j = band.w > 1400.0 ? 1.0 : turn.w * (sized > 0.5 ? ${SEEN_BY} : 1.0); vFade = vec2(band.y > 0.0 ? smoothstep(band.x, band.y, d / turn.w) : 1.0, max(smoothstep(band.z, band.w, d / j), ${LEAVES("turn.z")})); }
    vec3 v = vec3(turn.x * q.x + turn.y * q.z, q.y, -turn.y * q.x + turn.x * q.z) * stand.w; n = vec3(turn.x * nq.x + turn.y * nq.z, nq.y, -turn.y * nq.x + turn.x * nq.z);
    // (far off a trunk is thinner than a point of the picture, and crowns floated over the bright lake behind them: the owner, 2026-12-24. So there it is no thinner than a brush would make it.)
    if (band.w > 1400.0 && more.x < 0.5) v.xz += normalize(n.xz + 1e-4) * clamp((distance(stand.xz, eyeAt.xz) - 180.0) * 0.0009, 0.0, 0.06 * stand.w);
    a = stand.xyz + v; p = bends > 0.5 ? a + leans(v, T) : a;
    // (what we walk right by: only so much of it dissolves as is within an arm's length or two of the eye, or a fern is a wall of green. All of it did, by how far its foot was: a prickly pear a third of the
    // picture wide went see-through before us, and bushes melted in mid view, the owner's test page, 2026-12-24. Its shadow stays)
    #ifndef CASTS
    if (band.y <= 0.0 && parts > 0.5) vFade.x = smoothstep(0.6, 1.5, distance(p, eyeAt));
    #endif
    `,
};
/** The far version of what stands low, brought to the size of the one it takes over from: as made it covers a quarter more, and grew as one went away from it. */
const STOUT = { decl: `${TREE.decl}\n#define STOUT 0.89`, pose: TREE.pose.replace("+ turn.x * q.z) * stand.w;", "+ turn.x * q.z) * stand.w * STOUT;") };
if (!STOUT.pose.includes("STOUT")) throw new Error("a tree is stood up another way now");
/** The same from afar, for trees that are a few points of the picture high: all of it leans, and no leaf by itself. */
const AFAR = {
  decl: TREE.decl.slice(0, TREE.decl.indexOf("    // How far the wind has moved")) + `    vec3 leans(vec3 v, float t) { float H = stand.w, h = clamp(v.y / H, 0.0, 1.25), top = 0.075 * H * h * sqrt(h), swing = sin(6.2832 / (1.5 + 0.095 * H) * t + fract(turn.z) * 6.2832);
      float front = vn3(vec3((dot(stand.xz + here, blow) - (t - 0.5) * 15.0) / 21.0, dot(stand.xz + here, vec2(-blow.y, blow.x)) / 52.0, t * 0.06 + 3.0)), g = gust * (0.12 + 0.72 * smoothstep(0.24, 0.78, front));
      vec3 o = vec3(0.0); o.xz = blow * top * (g * (0.7 + 0.42 * swing) + 0.12 * gust * swing); o.y = -0.5 * dot(o.xz, o.xz) / H; return o; }`,
  pose: TREE.pose,
};
/** Writes how far from the sun things stand (Light's far shadows). */
export const SHADE = new THREE.ShaderMaterial({ side: THREE.DoubleSide, blending: THREE.NoBlending, vertexShader: "attribute vec4 stand, turn; varying float z; void main(){ vec3 v = vec3(turn.x * position.x + turn.y * position.z, position.y, -turn.y * position.x + turn.x * position.z) * stand.w + stand.xyz; gl_Position = projectionMatrix * viewMatrix * vec4(v, 1.0); z = gl_Position.z * 0.5 + 0.5; }", fragmentShader: "varying float z; void main(){ gl_FragColor = vec4(z, 0.0, 0.0, 1.0); }" });
/** The same for what stands by itself, where its matrix puts it. */
export const SHADE1 = new THREE.ShaderMaterial({ side: THREE.DoubleSide, blending: THREE.NoBlending, vertexShader: "varying float z; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); z = gl_Position.z * 0.5 + 0.5; }", fragmentShader: SHADE.fragmentShader });
/** (three notes how many instances a shape has room for when it first draws it, and never draws more: to be told when there is room for more.) */
const grew = (g: THREE.InstancedBufferGeometry) => void ((g as { _maxInstanceCount?: number })._maxInstanceCount = undefined);
/** Trees on their land: as given, by tile, and for each its height, turn (2), pace, line, hue (3) and shape. */
const TOLD = 9;
interface Stand {
  trees: Float32Array;
  tiles: Map<number, number[]>;
  told: Float32Array;
}
/** For what is there to throw shadows only. */
const NONE = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false, depthWrite: false });
/** What a shape throws into the square of sharp shadows: its own list, for much of it is not in view. */
interface Cast {
  mesh: THREE.Mesh;
  g: THREE.InstancedBufferGeometry;
  count: number;
  list: number[];
  next: number[];
  /** The wood that list was chosen from: its numbers mean nothing in another. */
  of?: Float32Array;
}
interface Shade {
  mesh: THREE.Mesh;
  g: THREE.InstancedBufferGeometry;
  count: number;
}
interface Kind {
  /** How far from its foot it reaches to the side, the wind in it, and up and down, for each metre of its height. */
  wide: number;
  top: number;
  root: number;
  meshes: { mesh: THREE.Mesh; g: THREE.InstancedBufferGeometry; band: THREE.Vector4; change: THREE.Vector3; count: number; list: number[]; /** Those of the list that are drawn just now (`Wood.trim`); without it all of them. */ shown?: number[]; /** What it will draw when all is chosen. */ next: number[]; /** The wood that was chosen from (Cast). */ of?: Float32Array; cast?: Cast }[];
  /** Its last version once more, for the shadows beyond the sharp ones (Light.follow): all of its shape, whichever version they are seen in. */
  shade?: Shade;
  /** And its middle version, for the nearer of the two ranges: a crown with gaps in it, that shades itself. */
  shade1?: Shade;
  /** Its picture, where far ones are drawn as such; and what throws its shadow then. */
  card?: Slot;
  caster?: Cast;
}
/** Leaves that have let go of the trees near us: each comes down from its own tree, rocking, goes off with the wind, lies a while, and is another.
 * On the card, from the moment alone. (Conifers and palms shed none; green trees one now and then, for only what has turned comes down by the handful. And none falls from a giant: there it was a rain
 * of leaves without end, that began in the empty air beside the crown: the owner, 2026-12-24, "something seems wrong with those".) */
const KEEPS = new Set(["redwood", "sequoia", "spruce", "fir", "pine", "stone-pine", "juniper", "cypress", "palm", "fan-palm", "joshua-tree", "tree-fern", "snag"]);
class Leaves {
  static MOST = 900;
  mesh: THREE.Mesh;
  private g = new THREE.InstancedBufferGeometry();
  private hung = new THREE.InstancedBufferAttribute(new Float32Array(Leaves.MOST * 4), 4).setUsage(THREE.DynamicDrawUsage);
  private hue = new THREE.InstancedBufferAttribute(new Float32Array(Leaves.MOST * 4), 4).setUsage(THREE.DynamicDrawUsage);
  private tone = new Map<number, [number, number, number]>();
  constructor() {
    const g = this.g;
    blade(g);
    g.setAttribute("hung", this.hung);
    g.setAttribute("hue", this.hue);
    g.instanceCount = 0;
    this.mesh = flowing(g, {
      lit,
      leafy: "1.0",
      shadow: false,
      smear: 0.35,
      uniforms: { ...LAND, eyeAt: EYE },
      decl: `${READ} attribute vec4 hung, hue; uniform vec3 eyeAt; float hs(float n){ return fract(sin(n * 91.17) * 4375.85); }`,
      // hung: where its place in the crown is, and which leaf it is; hue.w: how high that is over the foot of the tree
      pose: `float id = hung.w, fall = 0.8 + 0.75 * hs(id * 7.0), D = hue.w / fall, P = D + 5.0 * (0.5 + hs(id * 3.0)), u = T / P + hs(id * 11.0), k = floor(u), age = (u - k) * P, b = min(age, D), q = id * 60.0, open = smoothstep(0.0, 1.0, b);
        vec3 c = hung.xyz + 1.8 * (vec3(hs(id + k * 1.7), hs(id * 2.0 + k * 2.3), hs(id * 5.0 + k * 3.1)) - 0.5);
        c.xz += blow * b * (0.35 + 1.9 * gust) * (0.7 + 0.7 * hs(id * 13.0)) + 0.6 * vec2(sin(b * 2.3 + q) - sin(q), cos(b * 1.7 + q * 1.3) - cos(q * 1.3)) * open; float low = landH(vec2(c.x, -c.z)) + 0.03, y = c.y - fall * b - 0.13 * sin(b * 4.6 + q * 2.0) * open, air = smoothstep(0.0, 0.35, y - low); c.y = max(y, low);
        c.xz += blow * 0.9 * gustAt(c.xz, T) * air * open;
        float t = id * 120.0 + air * T * (1.6 + 2.2 * hs(id)), off = distance(c, eyeAt), s = max(0.055, off * 0.0062 * mix(0.45, 1.0, air)) * (0.65 + 0.7 * hs(id * 2.0)) * smoothstep(0.0, 0.5, age) * smoothstep(P, P - 0.7, age) * smoothstep(110.0, 85.0, off) * smoothstep(1.2, 3.0, off), rock = 0.8 * sin(b * 4.6 + q * 2.0 + 0.7);
        vec3 l = normalize(vec3(cos(t * 0.5 + id * 40.0), air * rock, sin(t * 0.5 + id * 40.0))), m = normalize(cross(l, normalize(vec3(0.5 * air * cos(t), 1.0, 0.7 * air * sin(t))))), up = cross(m, l);
        p = c + (l * position.x + m * position.z + up * position.y * (0.6 + 0.8 * hs(id * 4.0))) * s; n = normalize(up + vec3(0.0, 0.5, 0.0)); a = position + id * 40.0;`,
      tint: "vColor.rgb = color * hue.rgb * (0.8 + 0.5 * fract(hung.w * 17.0));",
    });
    delete this.mesh.userData.moves;
  }
  /** The origin has moved by so much. */
  moved(dx: number, dz: number) {
    const A = this.hung.array as Float32Array;
    for (let a = 0; a < this.g.instanceCount * 4; a += 4) (A[a] -= dx), (A[a + 2] += dz);
    this.hung.needsUpdate = true;
  }
  /** What colour a kind's leaves are, from the tree as made. */
  learn(kind: number, m: Grown) {
    const c: [number, number, number] = [0, 0, 0];
    let n = 0;
    for (let i = 0; i < m.col.length; i += 3) if (m.more[(i / 3) * 4] > 127) (c[0] += m.col[i] / 65535), (c[1] += m.col[i + 1] / 65535), (c[2] += m.col[i + 2] / 65535), n++;
    if (n) this.tone.set(kind, [c[0] / n, c[1] / n, c[2] / n]);
  }
  /** These trees are near, the nearest first. A tree's leaves are always the same ones. */
  from(near: number[], T: Float32Array, ox: number, oz: number) {
    const A = this.hung.array as Float32Array,
      B = this.hue.array as Float32Array;
    let k = 0;
    for (const [o, i] of near.entries()) {
      const kind = T[i + 4],
        tone = this.tone.get(kind);
      if (!tone || KEEPS.has(TREE_KINDS[kind % AUTUMN].name)) continue;
      const c = Math.floor(T[i]),
        r = Math.floor(T[i + 2]),
        h = T[i + 3] * (0.62 + 0.3 * hash2(c, r, 9));
      if (h > 26) continue;
      for (let j = 0; j < (kind >= AUTUMN ? (o < 24 ? 9 : 5) : o < 24 && hash2(c, r, 10) < 0.5 ? 1 : 0) && k < Leaves.MOST; j++, k++) {
        const a = hash2(c, r, 30 + j) * 6.2832,
          // (from within its crown, not from beside it)
          d = 0.24 * h * Math.sqrt(hash2(c, r, 60 + j)),
          up = h * (0.42 + 0.45 * hash2(c, r, 90 + j)),
          // (most as green as the tree, some turned)
          old = hash2(c, r, 120 + j) ** 2,
          lum = 0.3 * tone[0] + 0.6 * tone[1] + 0.1 * tone[2];
        A.set([T[i] - ox + Math.cos(a) * d, T[i + 1] + up, -(T[i + 2] - oz) + Math.sin(a) * d, hash2(c, r, 150 + j)], k * 4);
        B.set([tone[0] * 1.25 * (1 - old) + lum * 2.4 * old, tone[1] * 1.25 * (1 - old) + lum * 1.55 * old, tone[2] * (1 - old) + lum * 0.4 * old, up], k * 4);
      }
    }
    this.g.instanceCount = k;
    this.mesh.visible = k > 0;
    this.hung.needsUpdate = this.hue.needsUpdate = true;
  }
}
/** How a rock is tinted by its bedrock: toward its colour, half the way (the models are drawn in their stone's own). */
const BED = BED_COLOURS.map((h) => new THREE.Color(h));
/** The wood of the fine grid: x, y, z (north), height, kind, variant for each tree, as the workers give them. Another one of these is what stands low (low.ts). */
export class Wood {
  group = new THREE.Group();
  leaves?: Leaves;
  reach: Reach;
  /** How fine a picture they are for (1: a wall's, of which the brushes make 1080 lines; less for a smaller one): there all of it changes nearer by, at the same size
   * in the picture. */
  fine = 1;
  /** How much further off the tallest change (`tallness`). */
  tallest = TALLEST;
  seeds: number;
  private tones = new Map<number, THREE.Color>();
  private kinds = new Map<number, Kind>();
  private tiles = new Map<number, number[]>();
  private T: Float32Array = new Float32Array(0);
  private told: Float32Array = new Float32Array(0);
  private was = { x: 1e9, y: 0, z: 0, yaw: 0 };
  drawn = [0, 0, 0];
  constructor(
    private casters: THREE.Scene | undefined,
    private low = false,
    /** The middle version serves to the end, and the far one is not drawn: that of a shrub or a stone is plainer and stouter, and one saw it go over. */
    private whole = false,
    /** For a small screen: far ones are drawn as flat pictures. */
    pics?: Pictures,
  ) {
    if (pics) (this.cards = new Cards(pics, fading, this.leaving, low)), this.group.add(this.cards.mesh);
    this.reach = [...(low ? LOW_REACH : REACH)] as Reach;
    if (whole) this.reach[1] = this.reach[2];
    this.seeds = low ? LOW_SEEDS : SEEDS;
    if (!low) this.group.add((this.leaves = new Leaves()).mesh);
  }
  private cards?: Cards;
  /** The kinds whose far ones are drawn as pictures now. (For a check, too: `walk.mjs blanks`.) */
  asPictures = new Set<Kind>();
  /** Draw far ones as pictures, if there are any. (To compare: not.) */
  private flat = true;
  flatly(on: boolean) {
    this.flat = on;
    if (!on) this.cards?.tell(0, () => {}), this.asPictures.clear();
    this.measure();
  }
  get flatMesh() {
    return this.cards?.mesh;
  }
  private get flats() {
    return this.flat ? this.cards : undefined;
  }
  private further = 1;
  /** Draw the finer versions so many times as far as a small machine can (1), where there is a card for it. */
  roomy(k: number) {
    this.further = k;
    this.measure();
  }
  setFine(f: number) {
    if (Math.abs(f - this.fine) < 0.015) return;
    this.fine = f;
    this.measure();
  }
  /** Choose anew what is drawn, from the next frame on. */
  anew() {
    this.was.x = 1e9;
    this.job = undefined;
  }
  private measure() {
    // (What stands low keeps its distances whatever the picture's size: its far versions are too plain to come nearer, and it costs little. Trees' near ones go by that
    // size, which is most of what they cost; the plain far ones only some of the way, for they are told by their outline.)
    const base = this.low ? (this.flats ? LOW_FLAT : LOW_REACH) : REACH;
    this.over = [OVER, this.low && this.flats ? SOFTLY : OVER];
    this.reach[0] = base[0] * this.further * (this.low ? 1 : this.fine ** 0.5);
    this.reach[1] = this.whole ? base[2] : base[1] * this.further * (this.low ? 1 : this.fine ** 0.45);
    for (const k of this.kinds.values()) k.meshes.forEach((m, lod) => m && (m.band.set(...this.bandOf(lod)), this.becomes(m, lod)));
    this.cards?.band.set(...this.bandOf(2));
    this.was.x = 1e9;
    this.job = undefined;
  }
  /** From where to where it becomes the next version: once the one before is gone, and done before the next begins to come in. (Below 0: that one has only the great movements of the wind.) */
  private becomes(m: { change: THREE.Vector3 }, lod: number) {
    const [a, b] = [lod ? this.reach[lod - 1] : 0, this.reach[lod]],
      // (a tree's middle version from nearly half its way on; later, a step near its end shows: `walk.mjs versions`. It began to turn into the last, which is smooth lumps, where the nearest had just ended: hardly a tree was ever itself, and from 78 to 120 m off crowns were
      // smooth red shields that broke up into leaves as one came: the owner's films of 2026-12-24, `walk.mjs still --painted`. The nearest one, where it ends close by, from 12 of 72 m on: the slower it goes, the less
      // is seen of it. Where it ends at 173 m that would only have more trees change at once: from 47)
      from = this.low ? 0.27 : lod ? 0.47 : 0.167 + 0.103 * Math.min(1, Math.max(0, (this.further - 1) / 1.4));
    m.change.set(Math.max(a * OVER[1], b * from), lod === 2 || ((this.whole || (this.low && this.flats)) && lod) ? 0 : b * OVER[0], !lod ? 1 : this.low ? 0.89 : -1);
  }
  /** Between which parts of its reach a version goes over into the next. */
  private over = [OVER, OVER];
  /** From where to where (m) a version comes in, and goes out. */
  private bandOf(lod: number): [number, number, number, number] {
    const [a, b] = [lod ? this.reach[lod - 1] : 0, this.reach[lod]],
      [a0, a1] = this.over[lod - 1] ?? OVER,
      [b0, b1] = this.over[lod] ?? OVER;
    if (this.whole && lod) return [a * OVER[0], a * OVER[1], this.reach[2] * GOES, this.reach[2] * 0.98];
    return lod < 2 ? [a * a0, a * a1, b * b0, b * b1] : [a * a0, a * a1, b * (this.low ? GOES : 0.84), b * 0.98];
  }
  /** The kinds of tree that stand here. */
  static kindsIn(trees: Float32Array) {
    const s = new Set<number>();
    for (let i = 4; i < trees.length; i += 6) s.add(trees[i]);
    return [...s];
  }
  /** One of each sort of thing, a single triangle, to have their drawing programs made before there are any (main.ts, `foresee`). To be kept: with the last that uses it a program goes. */
  static samples(low: boolean, whole: boolean, pics?: Pictures) {
    const w = new Wood(undefined, low, whole, pics),
      four = () => new Uint8Array(12);
    for (const kind of low ? [100, 200] : [0]) for (let lod = 0; lod < 3; lod++) w.add(kind, 1, lod, { pos: new Float32Array(9), nor: new Int8Array(12), col: new Uint16Array(9), more: four(), idx: new Uint32Array([0, 1, 2]), ...(lod < 2 ? { to: new Int16Array(12), toNor: new Int8Array(12), toCol: new Uint16Array(12) } : {}) });
    return w;
  }
  /** A version of a tree has been made (\`lod\` 0 near, 1, 2 far). */
  add(kind: number, seed: number, lod: number, m: Grown) {
    // (once: a second of the same took the first one's place in the lists, and that one stayed in the scene, where nobody told it anything any more: trees of the place before, and their shadows. 2026-12-24, in
    // every check that has all shapes made beforehand)
    const had = this.kinds.get(kind * this.seeds + seed)?.meshes[lod];
    if (had) return had.mesh;
    const id = kind * this.seeds + seed,
      k = this.kinds.get(id) ?? { wide: 0.1, top: 1, root: 0, meshes: [] },
      g = new THREE.InstancedBufferGeometry();
    this.kinds.set(id, k);
    for (let i = 0; i < m.pos.length; i += 3) (k.wide = Math.max(k.wide, 0.12 + Math.hypot(m.pos[i], m.pos[i + 2]))), (k.top = Math.max(k.top, m.pos[i + 1])), (k.root = Math.min(k.root, m.pos[i + 1]));
    g.setAttribute("position", new THREE.BufferAttribute(m.pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(m.nor, 4, true));
    g.setAttribute("color", new THREE.BufferAttribute(m.col, 3, true));
    g.setAttribute("more", new THREE.BufferAttribute(m.more, 4, true));
    if (m.to) g.setAttribute("to", new THREE.BufferAttribute(m.to, 4, true)), g.setAttribute("toNor", new THREE.BufferAttribute(m.toNor!, 4, true)), g.setAttribute("toCol", new THREE.BufferAttribute(m.toCol!, 4, true));
    g.setIndex(new THREE.BufferAttribute(m.idx, 1));
    if (!lod && !seed) {
      if (kind < 100) this.leaves?.learn(kind, m); // (the others let go of none)
      const c = [0, 1, 2].map((q) => { let v = 0; for (let i = q; i < m.col.length; i += 3) v += m.col[i]; return v / (m.col.length / 3) / 65535; });
      this.tones.set(kind, new THREE.Color(c[0], c[1], c[2]));
    }
    const band = new THREE.Vector4(...this.bandOf(lod)),
      change = new THREE.Vector3(1, 0, 1),
      mesh = flowing(g, { ...(lod < 2 ? TREE : this.low ? STOUT : AFAR), leafy: "mix(more.z, toNor.w, becomes())", tint: `vColor.rgb = mix(color, toCol.rgb, becomes()) * ${isRock(kind) ? "hue" : "mix(vec3(1.0), hue, more.x)"};`, lit: (m) => sprayed(fading(m), true), shadow: lod < 2, uniforms: { sized: { value: this.low && (lod === 2 || (this.whole && lod === 1)) ? 1 : 0 }, bends: { value: isStill(kind) || isStiff(kind) ? 0 : 1 }, band: { value: band }, change: { value: change }, eyeAt: EYE, parts: PARTS, leaves4: this.leaving, ...GUSTS } });
    delete mesh.userData.moves; // (they sway in place: the brushes keep to where they stand)
    thinning(mesh.customDepthMaterial!);
    sprayed(mesh.customDepthMaterial!);
    // (the nearest first, trees before what stands low, all of it before the grass: what they hide is then not painted first. In the giant forest a point was painted 2.5 times, now 2.1)
    mesh.renderOrder = [-9, -5, -3][lod] + (this.low ? 1 : 0);
    const own: Kind["meshes"][number] = { mesh, g, band, change, count: 0, list: [], next: [] };
    this.becomes(own, lod);
    k.meshes[lod] = own;
    this.group.add(mesh);
    // (a tree becomes its far version before it is a picture, so that is what the picture shows; a low thing's far version is too plain for that)
    this.cards?.band.set(...this.bandOf(2));
    // (One and the same version throws the sharp shadow of a tree or bush wherever it stands, and it is the one the far shadows are thrown by: so none changes its shape as we come nearer. A quarter of a crown's
    // shadow is another when another version throws it, and that showed wherever it was done: the owner's films, 2026-12-24)
    if (lod === 1) {
      const pictures = !!this.cards && this.low,
        end = pictures ? LOW_CASTS : this.reach[2];
      const h = new THREE.InstancedBufferGeometry(),
        c = new THREE.Mesh(h, NONE),
        as = flowing(h, { ...TREE, leafy: "1.0", lit: fading, uniforms: { sized: { value: this.low && !pictures ? 1 : 0 }, bends: { value: isStill(kind) || isStiff(kind) ? 0 : 1 }, band: { value: new THREE.Vector4(0, 0, end * (this.low && !pictures ? GOES : 0.84), end * 0.98) }, change: { value: change }, eyeAt: EYE, parts: PARTS, leaves4: this.leaving, ...GUSTS } });
      for (const n of ["position", "normal", "color", "more", "to", "toNor", "toCol"]) if (g.getAttribute(n)) h.setAttribute(n, g.getAttribute(n));
      h.setIndex(g.index);
      h.instanceCount = 0;
      thinning(as.customDepthMaterial!);
      sprayed(as.customDepthMaterial!);
      const own: Cast = (k.caster = { mesh: c, g: h, count: 0, list: [], next: [] });
      Object.assign(c, { frustumCulled: false, castShadow: true, customDepthMaterial: as.customDepthMaterial, onBeforeRender: () => void (h.instanceCount = 0), onBeforeShadow: () => void (h.instanceCount = own.list.length) });
      this.group.add(c);
    }
    if (lod < 2) {
      const h = new THREE.InstancedBufferGeometry();
      for (const n of ["position", "normal", "color", "more", "to", "toNor", "toCol"]) if (g.getAttribute(n)) h.setAttribute(n, g.getAttribute(n));
      h.setIndex(g.index);
      h.instanceCount = 0;
      const c = new THREE.Mesh(h, NONE);
      own.cast = { mesh: c, g: h, count: 0, list: [], next: [] };
      c.frustumCulled = false;
      c.castShadow = true;
      c.customDepthMaterial = mesh.customDepthMaterial;
      // (it is there for the sun only)
      c.onBeforeRender = () => void (h.instanceCount = 0);
      c.onBeforeShadow = () => void (h.instanceCount = own.cast!.list.length);
      this.group.add(c);
    }
    mesh.castShadow = false;
    mesh.userData.casts = lod < 2;
    if (this.casters && lod) {
      const h = new THREE.InstancedBufferGeometry();
      h.setAttribute("position", g.getAttribute("position"));
      h.setIndex(g.index);
      h.instanceCount = 0;
      const e: Shade = { mesh: new THREE.Mesh(h, SHADE), g: h, count: 0 };
      e.mesh.frustumCulled = false;
      if (lod === (this.low ? 1 : 2)) k.shade = e;
      else k.shade1 = e;
      this.casters.add(e.mesh);
      this.cast = true;
    }
    return mesh;
  }
  /** The origin is here now. What is drawn comes along with it at once, all of it: until it is chosen anew it would stand where the old origin had it, and that may take some frames. */
  from(ox: number, oz: number) {
    const dx = ox - this.ox,
      dz = oz - this.oz;
    this.ox = ox;
    this.oz = oz;
    // (what was being chosen was chosen from the old one)
    if (this.job) (this.job = undefined), (this.again = true);
    this.was.x -= dx;
    this.was.z -= dz;
    for (const q of [this.made, this.from1, this.last1]) (q.x -= dx), (q.z -= dz);
    for (const k of this.kinds.values())
      for (const m of k.meshes)
        for (const l of m ? [m, m.cast] : []) {
          const at = l && l.list.length ? (l.g.getAttribute("stand") as THREE.InstancedBufferAttribute | undefined) : undefined;
          if (!at) continue;
          const A = at.array as Float32Array,
            // (one whose pictures have just been taken has a new list, and still shows the old one)
            n = Math.min(((l as { shown?: number[] }).shown ?? l!.list).length * 4, A.length);
          for (let a = 0; a < n; a += 4) (A[a] -= dx), (A[a + 2] += dz);
          at.clearUpdateRanges();
          at.addUpdateRange(0, n);
          at.needsUpdate = true;
        }
    for (const k of this.kinds.values()) {
      const c = k.caster,
        at = c?.list.length ? (c.g.getAttribute("stand") as THREE.InstancedBufferAttribute | undefined) : undefined;
      if (!at) continue;
      for (let a = 0; a < c!.list.length * 4; a += 4) ((at.array as Float32Array)[a] -= dx), ((at.array as Float32Array)[a + 2] += dz);
      at.needsUpdate = true;
    }
    this.cards?.moved(dx, dz);
    this.leaves?.moved(dx, dz);
  }
  /** Which versions of which shapes are wanted for what stands in `T`, seen from a place in the world: by `(kind * seeds + seed) * 3 + version`, how urgent each is. 0: before the next picture (it
   * is in view, or throws its shadow there; or `all`); 1: we need only turn round; more: when we have gone so far (m), as far as `ahead`. `only`: of these trees. */
  wanted(T: Float32Array, at: { x: number; z: number; yaw: number }, half: number, ahead: number, all = false, only?: number[]) {
    const out = new Map<number, number>(),
      { reach, seeds, low } = this,
      flats = !!this.flats,
      fx = Math.sin(at.yaw),
      fz = Math.cos(at.yaw),
      tan = Math.tan(Math.min(1.4, half + 0.2)),
      want = (id: number, lod: number, u: number) => {
        const k = id * 3 + lod;
        if (u <= 1 + ahead && u < (out.get(k) ?? 1e9)) out.set(k, u);
      };
    for (let o = 0, n = only ? only.length : T.length / 6; o < n; o++) {
      const i = (only ? only[o] : o) * 6,
        x = T[i] - at.x,
        z = T[i + 2] - at.z,
        e = Math.sqrt(x * x + z * z),
        kind = T[i + 4],
        id = kind * seeds + ((T[i + 5] % 100) % seeds),
        f = x * fx + z * fz,
        // (`sorted` gives each tree its own line; `choose` has some slack)
        cx = Math.floor(T[i]),
        cz = Math.floor(T[i + 2]),
        j = (0.88 + 0.24 * hash2(cx, cz, 5)) * (low ? 1 : tallness(stands(T[i + 3], kind, cx, cz, false), this.tallest)),
        now = all || e < 130 || (f > -30 && Math.abs(x * fz - z * fx) < Math.max(0, f) * tan + 40) ? 0 : 1;
      if (low && e > reach[2] * j * seenBy(T[i + 3]) + 24 + ahead) continue;
      for (let lod = 0; lod < (this.whole ? 2 : 3); lod++) {
        const last = lod === 2 || (this.whole && lod === 1),
          gap = Math.max(0, lod ? reach[lod - 1] * j * this.over[lod - 1][0] - 24 - e : 0, last ? 0 : e - reach[lod] * j * this.over[lod][1] - 24),
          u = gap ? 1 + gap : now;
        want(id, lod, u);
        // (a low thing's picture is taken of its middle version; and the leaves that fall are learnt from the first of a kind)
        if (low && flats && lod === 2) want(id, 1, u);
        if (!low && !lod && kind < 100) want(kind * seeds, 0, u);
      }
      // (the far woods' shadows are thrown by the far versions of all, in view or not, and with a low sun from far behind us; a phone's bushes throw theirs by the middle one; and what a stone is coloured by is its first shape)
      // (and by their middle ones, of all as far as the far shadows go: until one of those had come its shadow was thrown by the last, and when it came the shadow dissolved into another within a second or so,
      // wherever we stood. A check that has every shape made beforehand, as `?hold` does, never sees it)
      if (!low) want(id, 2, 0), want(id, 1, 0);
      // (a low thing's too, but first what is in view: asked for at once, all round, they kept 36 shapes in plain sight waiting at 30x)
      else if (!flats || e < LOW_CASTS + 24) want(id, 1, now);
      if (isRock(kind)) want(kind * seeds, 0, 0);
    }
    return out;
  }
  /** The same for what stands about us now, when we have gone on `ahead` metres. */
  coming(at: { x: number; z: number; yaw: number }, half: number, ahead: number) {
    const r = this.reach[this.low ? 1 : 0] * 1.3 * (this.low ? 1 : this.tallest) + ahead + TILE,
      only: number[] = [];
    for (let i = Math.floor((at.x - r) / TILE); i <= Math.floor((at.x + r) / TILE); i++) for (let j = Math.floor((at.z - r) / TILE); j <= Math.floor((at.z + r) / TILE); j++) for (const q of this.tiles.get(i * 4096 + j) ?? []) only.push(q);
    return this.wanted(this.T, at, half, ahead, false, only);
  }
  /** Whether one version of one shape of a kind is made. */
  has = (kind: number, seed: number, lod: number) => !!this.kinds.get(kind * this.seeds + seed)?.meshes[lod];
  /** Make trees (places in the world) ready to stand here: by the tile they stand on, and what the card is told of each. Some milliseconds' work, for
   * frames of their own, once their kinds are made: `part` of `parts` of them, on to what the parts before have made. */
  sorted(trees: Float32Array, part = 0, parts = 1, so: Stand = { trees, tiles: new Map(), told: new Float32Array((trees.length / 6) * TOLD) }): Stand {
    const { tiles, told } = so,
      n = trees.length / 6,
      from = Math.floor((n * part) / parts),
      // (by the tiles they lie in: to hold each of some thousand trees against all of them took 20 to 40 ms of a frame)
      clear = new Map<number, [number, number, number][]>();
    for (const c of this.bare())
      for (let i = Math.floor((c[0] - c[2]) / TILE); i <= Math.floor((c[0] + c[2]) / TILE); i++)
        for (let j = Math.floor((c[1] - c[2]) / TILE); j <= Math.floor((c[1] + c[2]) / TILE); j++) (clear.get(i * 4096 + j) ?? clear.set(i * 4096 + j, []).get(i * 4096 + j)!).push(c);
    for (let i = from * 6, o = from * TOLD, end = Math.floor((n * (part + 1)) / parts) * 6; i < end; i += 6, o += TOLD) {
      const key = Math.floor(trees[i] / TILE) * 4096 + Math.floor(trees[i + 2] / TILE),
        c = Math.floor(trees[i]),
        r = Math.floor(trees[i + 2]),
        kind = trees[i + 4],
        // (what the wind has shaped is turned as its slope is)
        a = isBent(kind) ? 9 * vnoise(trees[i] / 1500, trees[i + 2] / 1500, 611) + 0.5 * (hash2(c, r, 6) - 0.5) : hash2(c, r, 6) * 6.2832,
        t = hash2(c, r, 7),
        warm = hash2(c, r, 8);
      if (!clear.get(key)?.some(([a, b, r]) => Math.abs(trees[i] - a) < r && Math.abs(trees[i + 2] - b) < r)) (tiles.get(key) ?? tiles.set(key, []).get(key)!).push(i / 6);
      told[o] = stands(trees[i + 3], kind, c, r, this.low);
      told[o + 1] = Math.cos(a);
      told[o + 2] = Math.sin(a);
      told[o + 3] = t;
      // (each has its own line, a little nearer or further, so a wood does not change in a ring)
      told[o + 4] = (0.88 + 0.24 * hash2(c, r, 5)) * (this.low ? 1 : tallness(told[o], this.tallest));
      told[o + 8] = kind * this.seeds + ((trees[i + 5] % 100) % this.seeds);
      if (isRock(kind)) {
        const own = this.tones.get(kind) ?? BED[0],
          bed = BED[Math.floor(trees[i + 5] / 100)] ?? BED[0],
          l = 0.9 + 0.2 * warm,
          mix = (v: number, w: number) => l * Math.min(1.9, Math.max(0.5, 0.5 + (0.5 * w) / Math.max(0.01, v)));
        (told[o + 5] = mix(own.r, bed.r)), (told[o + 6] = mix(own.g, bed.g)), (told[o + 7] = mix(own.b, bed.b));
      } else if (kind === ROOTWOOD) {
        // (one shape far off and one green: so each has its own, some yellower, some bluer, one in ten turning)
        const turns = hash2(c, r, 14) < 0.1;
        (told[o + 5] = turns ? 2.1 : 0.62 + 1.0 * warm), (told[o + 6] = turns ? 1.02 : 0.76 + 0.42 * t), (told[o + 7] = turns ? 0.55 : 1.35 - 0.8 * warm);
      } else (told[o + 5] = 0.78 + 0.44 * warm), (told[o + 6] = 0.84 + 0.24 * t), (told[o + 7] = 0.8 + 0.25 * (1 - warm));
    }
    return so;
  }
  /** Where nothing stands, for something has been built there: x, z, half its width. */
  private cleared: [number, number, number][] = [];
  /** Nothing is to stand there any more. `gently`: what does goes by dissolving, for there is a picture to be seen; `left` is told when it has. */
  clearing(at: [number, number, number][], gently = false) {
    this.cleared.push(...at);
    if (this.cleared.length > 240) this.cleared.splice(0, this.cleared.length - 240);
    const k = gently ? this.going.findIndex((g) => !g) : -1;
    if (k < 0) return this.clear(at);
    // (they are told so at once, those that are drawn; the choosing goes on as it was)
    const kinds = this.mark(at, k);
    if (!kinds.size) return;
    this.going[k] = { at, gone: false };
    this.leaving.value.setComponent(k, 0);
    // (but not where new land has come in since and all is still being chosen anew: by the numbers of the old wood a maple would be told to stand wherever the new one's tree of that number does. It is told
    // when it is chosen)
    const now = (m?: { of?: Float32Array }) => m?.of === this.T;
    for (const id of kinds) {
      const K = this.kinds.get(id);
      for (const m of K?.meshes ?? []) if (now(m)) this.tell(m, true), m.cast && this.tell(m.cast, false);
      if (now(K?.caster)) this.tell(K!.caster!, false);
    }
    if (this.flats && [...this.kinds.values()].every((k) => !k.meshes[2]?.list.length || now(k.meshes[2]))) this.tellFlat(this.flats);
  }
  /** Who stands there goes with the `k`th clearing. Which kinds those are. */
  private mark(at: [number, number, number][], k: number) {
    const kinds = new Set<number>();
    for (const [x, z, r] of at)
      for (let i = Math.floor((x - r) / TILE); i <= Math.floor((x + r) / TILE); i++)
        for (let j = Math.floor((z - r) / TILE); j <= Math.floor((z + r) / TILE); j++)
          for (const q of this.tiles.get(i * 4096 + j) ?? []) if (this.told[q * TOLD + 3] < 1 && Math.abs(this.T[q * 6] - x) < r && Math.abs(this.T[q * 6 + 2] - z) < r) (this.told[q * TOLD + 3] += k + 1), kinds.add(this.told[q * TOLD + 8]);
    return kinds;
  }
  /** What has been cleared, but for what is still going. */
  private bare() {
    const soft = new Set(this.going.flatMap((g) => (g && !g.gone ? g.at : [])));
    return this.cleared.filter((c) => !soft.has(c));
  }
  left?: () => void;
  private going: ({ at: [number, number, number][]; gone: boolean } | undefined)[] = Array(CLEARS).fill(undefined);
  private leaving = { value: new THREE.Vector4() };
  /** Let them go on going, `by` of the way (each frame that is drawn). */
  leave(by: number) {
    this.going.forEach((g, k) => {
      if (!g) return;
      // (gone, but still in what was chosen before that: not to be seen, till all is chosen anew)
      if (g.gone) return void (!this.again && !this.job && (this.going[k] = undefined));
      const v = Math.min(1, this.leaving.value.getComponent(k) + by);
      this.leaving.value.setComponent(k, v);
      if (v < 1) return;
      g.gone = true;
      this.clear(g.at);
      this.left?.();
    });
  }
  private clear(at: [number, number, number][]) {
    let any = false;
    for (const [x, z, r] of at)
      for (let i = Math.floor((x - r) / TILE); i <= Math.floor((x + r) / TILE); i++)
        for (let j = Math.floor((z - r) / TILE); j <= Math.floor((z + r) / TILE); j++) {
          const key = i * 4096 + j,
            l = this.tiles.get(key),
            kept = l?.filter((q) => Math.abs(this.T[q * 6] - x) >= r || Math.abs(this.T[q * 6 + 2] - z) >= r);
          if (l && kept!.length < l.length) this.tiles.set(key, kept!), (any = true);
        }
    // (a little at a time: what is built there comes in slowly)
    if (any) (this.again = true), (this.job = undefined);
  }
  /** These are the trees now. */
  plant(o: Stand) {
    this.T = o.trees;
    this.tiles = o.tiles;
    this.told = o.told;
    this.highs.clear();
    // (it was made ready over some frames: what was cleared in between is cleared in it too, or a village had its trees back; and what was going goes on)
    this.clear(this.bare());
    this.going.forEach((g, k) => g && !g.gone && this.mark(g.at, k));
    // (they stand where they stood: what was chosen of them is drawn on while it is chosen anew)
    this.again = true;
    this.job = undefined;
  }
  /** All that stands within `r` m of a place in the world: where, how tall, how wide (m). */
  standing = (x: number, z: number, r: number, f: (x: number, z: number, h: number, wide: number) => void) => {
    for (let i = Math.floor((x - r) / TILE); i <= Math.floor((x + r) / TILE); i++)
      for (let j = Math.floor((z - r) / TILE); j <= Math.floor((z + r) / TILE); j++)
        for (const q of this.tiles.get(i * 4096 + j) ?? []) {
          const a = this.T[q * 6],
            b = this.T[q * 6 + 2],
            wide = wideOf(this.T[q * 6 + 4]),
            h = this.told[q * TOLD] / wide;
          if (Math.abs(a - x) < r && Math.abs(b - z) < r && h > 0.2) f(a, b, h, Math.min(2.5, 0.3 * h * wide));
        }
  };
  private ox = 0;
  private oz = 0;
  /** More shapes can throw a far shadow than could when this was last looked at. */
  cast = false;
  /** All within `r` m that are at least `tall` (m), and are seen at all, as the shadows beyond the sharp ones need them: a few kinds at a time, which are given to be drawn. `fine`: by their middle versions, where there are any. */
  *shades(cam: { x: number; z: number }, r: number, box: Box, tall = 0, fine = false): Generator<THREE.Mesh[]> {
    const { T, told, ox, oz } = this,
      // (only what stands in the box the picture is taken of, or reaches into it: the square round us holds half as much again. `right` lies level)
      { m, right, up, half } = box,
      across = (x: number, z: number) => (x - ox - m.x) * right.x + (oz - z - m.z) * right.z,
      along = (x: number, y: number, z: number) => (x - ox - m.x) * up.x + (y - m.y) * up.y + (oz - z - m.z) * up.z,
      by = new Map<number, number[]>();
    let n = 0;
    for (const [key, list] of this.tiles) {
      const tx = Math.floor(key / 4096 + 1e-9),
        cx = (tx + 0.5) * TILE - ox - cam.x,
        cz = (key - tx * 4096 + 0.5) * TILE - oz - cam.z;
      if (Math.abs(cx) > r + TILE || Math.abs(cz) > r + TILE) continue;
      if (!this.allCast && Math.abs(across((tx + 0.5) * TILE, (key - tx * 4096 + 0.5) * TILE)) > half + TILE * 0.71 + 60) continue;
      for (const q of list) {
        const [x, y, z] = [T[q * 6], T[q * 6 + 1], T[q * 6 + 2]],
          k = this.kinds.get(told[q * TOLD + 8]);
        if (!k) continue;
        const high = told[q * TOLD],
          wide = k.wide * high,
          v = along(x, y, z);
        if (!this.allCast && (Math.abs(across(x, z)) > half + wide || v + up.y * k.root * high > half + wide || v + up.y * k.top * high < -half - wide)) continue;
        if (this.low) {
          const h = told[q * TOLD];
          if (h < tall || Math.hypot(T[q * 6] - ox - cam.x, T[q * 6 + 2] - oz - cam.z) > this.reach[2] * told[q * TOLD + 4] * seenBy(h) * 0.9) continue;
        }
        (by.get(told[q * TOLD + 8]) ?? by.set(told[q * TOLD + 8], []).get(told[q * TOLD + 8])!).push(q);
      }
      if ((n += list.length) > 2500) (n = 0), yield [];
    }
    let out: THREE.Mesh[] = [];
    for (const [id, k] of this.kinds) {
      const L = by.get(id),
        s = (fine && k.shade1) || k.shade;
      if (!s || !L) continue;
      s.g.instanceCount = L.length;
      if (L.length > s.count) {
        s.count = Math.ceil(L.length * 1.5) + 24;
        grew(s.g);
        for (const n of ["stand", "turn"]) s.g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(s.count * 4), 4).setUsage(THREE.DynamicDrawUsage));
      }
      const [A, B] = ["stand", "turn"].map((n) => s.g.getAttribute(n).array as Float32Array);
      L.forEach((q, o) => {
        const t = q * TOLD,
          a = o * 4;
        (A[a] = T[q * 6] - ox), (A[a + 1] = T[q * 6 + 1]), (A[a + 2] = oz - T[q * 6 + 2]), (A[a + 3] = told[t]);
        (B[a] = told[t + 1]), (B[a + 1] = told[t + 2]);
      });
      for (const n of ["stand", "turn"]) s.g.getAttribute(n).needsUpdate = true;
      out.push(s.mesh);
      // (some 400 thousand triangles at a time, or as many trees as are told to the card in a moment)
      if ((n += Math.max(L.length, (L.length * (s.g.index!.count / 3)) / 600)) > 700) (n = 0), yield out, (out = []);
    }
    yield out;
  }
  /** Tell the card where the trees of a list stand. */
  private tell(m: { mesh: THREE.Mesh; g: THREE.InstancedBufferGeometry; count: number; list: number[]; shown?: number[] }, hue: boolean, shown?: number[]) {
    m.shown = shown;
    const { T, told, ox, oz } = this,
      L = shown ?? m.list,
      n = L.length;
    m.g.instanceCount = n;
    m.mesh.visible = n > 0;
    if (!n) return;
    if (n > m.count) {
      m.count = Math.ceil(n * 1.6) + 24;
      grew(m.g);
      for (const [name, c] of [["stand", 4], ["turn", 4], ["hue", 3]] as const) if (hue || c === 4) m.g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(m.count * c), c).setUsage(THREE.DynamicDrawUsage));
    }
    const at = [m.g.getAttribute("stand"), m.g.getAttribute("turn"), ...(hue ? [m.g.getAttribute("hue")] : [])] as THREE.InstancedBufferAttribute[],
      [A, B, C] = at.map((a) => a.array as Float32Array);
    for (let o = 0; o < n; o++) {
      const q = L[o],
        t = q * TOLD,
        a = o * 4,
        c = o * 3;
      (A[a] = T[q * 6] - ox), (A[a + 1] = T[q * 6 + 1]), (A[a + 2] = oz - T[q * 6 + 2]), (A[a + 3] = told[t]);
      (B[a] = told[t + 1]), (B[a + 1] = told[t + 2]), (B[a + 2] = told[t + 3]), (B[a + 3] = told[t + 4]);
      if (hue) (C[c] = told[t + 5]), (C[c + 1] = told[t + 6]), (C[c + 2] = told[t + 7]);
    }
    for (const x of at) {
      x.clearUpdateRanges();
      x.addUpdateRange(0, n * x.itemSize);
      x.needsUpdate = true;
    }
  }
  /** Of what is chosen draw only what the camera's own four sides let in, whoever looks (`undefined`: all of it). The lists are chosen for a camera that may turn by six degrees and walk 8 to 24 m before they are asked for
   * again, and of the giant forest's trees that were drawn a third stood outside the picture. The card is told anew only when one comes in that it was not told of, or when many have gone; and then of all that
   * are nearly in, so that this is seldom. Nothing is seen of it: a thing counts by all it can reach, the wind in it. */
  trim(cam: THREE.PerspectiveCamera | undefined) {
    const { T, told, ox, oz } = this;
    if (cam) {
      this.sees.setFromProjectionMatrix(this.look.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      // (its two sides, its floor and its ceiling; how far each looks to the side, for what is wide)
      this.sees.planes.slice(0, 4).forEach((p, i) => this.sides.set([p.normal.x, p.normal.y, p.normal.z, p.constant, Math.hypot(p.normal.x, p.normal.z)], i * 5));
    }
    const S = this.sides,
      E = cam?.position;
    for (const k of this.kinds.values())
      for (const m of k.meshes) {
        if (!m?.list.length || m.of !== T || this.asPictures.has(k)) continue;
        const all = m.list.length,
          had = m.shown?.length ?? all;
        if (!E) {
          if (m.shown) this.tell(m, true);
          continue;
        }
        const now = this.told1;
        let lost = false,
          n = 0;
        // (each of the list: outside, 0; nearly in, 1; in, 2)
        for (let o = 0, s = 0; o < all; o++) {
          const q = m.list[o],
            t = q * TOLD,
            h = told[t],
            x = T[q * 6] - ox,
            y = T[q * 6 + 1],
            z = oz - T[q * 6 + 2],
            w = (k.wide + 0.1) * h + 0.3,
            low = y + k.root * h - 0.3,
            high = y + (k.top + 0.1) * h + 0.3,
            // (nearly: a turn of a degree, or a step or two)
            more = this.room.m + this.room.far * (Math.abs(x - E.x) + Math.abs(z - E.z));
          let by = 1e9;
          for (let i = 0; i < 20; i += 5) by = Math.min(by, S[i] * x + S[i + 1] * (S[i + 1] > 0 ? high : low) + S[i + 2] * z + S[i + 3] + S[i + 4] * w);
          const is = by >= 0 ? 2 : by >= -more ? 1 : 0;
          now[o] = is;
          if (is) n++;
          // (`shown` is a part of the list, in its order)
          if (m.shown) {
            if (m.shown[s] === q) s++;
            else if (is === 2) lost = true;
          }
        }
        if (lost || n < this.room.keep * had - 1 || (!n && had)) this.tell(m, true, n === all ? undefined : m.list.filter((_, o) => now[o]));
      }
  }
  /** How far beside the picture is `nearly in` (m, and for each metre from us), and of how much of them there must be left for the card not to be told anew. (To try.) */
  room = { m: 1.5, far: 0.02, keep: 0.93 };
  private sees = new THREE.Frustum();
  private look = new THREE.Matrix4();
  private sides = new Float64Array(20);
  private told1: number[] = [];
  /** Whether a kind has its pictures; if it has not, and is to be seen, they are taken. */
  private pictured(k: Kind) {
    const of = k.meshes[this.low ? 1 : 2];
    if (!k.card && of && k.meshes[2].list.length) k.card = this.cards!.pics.take(of.g, { seen: () => k.meshes[2].list.length + k.meshes[2].next.length > 0, lost: () => void (k.card = undefined) });
    return !!k.card;
  }
  /** And of all that are drawn as pictures. */
  private tellFlat(c: Cards) {
    const { T, told, ox, oz } = this,
      of = [...this.kinds.entries()].filter(([, k]) => k.card && k.meshes[2]?.list.length);
    c.tell(of.reduce((n, [, k]) => n + k.meshes[2].list.length, 0), (stand, card, how, turn, hue) => {
      let o = 0;
      for (const [id, k] of of) {
        const s = k.card!,
          still = isStill(Math.floor(id / this.seeds));
        for (const q of k.meshes[2].list) {
          const t = q * TOLD,
            a = o * 4,
            b = o * 3,
            c2 = o * 2;
          (stand[a] = T[q * 6] - ox), (stand[a + 1] = T[q * 6 + 1]), (stand[a + 2] = oz - T[q * 6 + 2]), (stand[a + 3] = told[t]);
          (card[a] = s.u), (card[a + 1] = s.v), (card[a + 2] = s.wide), (card[a + 3] = s.low);
          (how[b] = s.high), (how[b + 1] = told[t + 4]), (how[b + 2] = 2 * Math.floor(told[t + 3]) + (still ? 0 : 0.001 + (told[t + 3] % 1)));
          (turn[c2] = told[t + 1]), (turn[c2 + 1] = told[t + 2]);
          (hue[b] = told[t + 5]), (hue[b + 1] = told[t + 6]), (hue[b + 2] = told[t + 7]);
          o++;
        }
      }
    });
    this.asPictures = new Set(of.map(([, k]) => k));
    for (const k of this.asPictures) (k.meshes[2].g.instanceCount = 0), (k.meshes[2].mesh.visible = false);
  }
  /** The way to the sun (Light.dir). */
  sun = new THREE.Vector3(0, 1, 0);
  /** The highest top in a tile. */
  private high(key: number, list: number[]) {
    let h = this.highs.get(key);
    if (h === undefined) this.highs.set(key, (h = list.reduce((a, q) => Math.max(a, this.T[q * 6 + 1] + this.told[q * TOLD]), -1e9) + 2));
    return h;
  }
  private highs = new Map<number, number>();
  /** For a check: throw shadows with all that stands in the square and round it, whether any of it is seen or not. */
  allCast = false;
  /** For a check: choose again as it was chosen last, from the same place, but leave out nothing for being hidden. */
  all(half: number) {
    const c = { ...this.was };
    this.was.x = 1e9;
    this.job = undefined;
    this.see(c, half);
  }
  /** For a check: go on drawing what was chosen, wherever the camera goes. */
  held = false;
  /** How high (above the sea) the tallest tree within `r` m of a place in the world stands; 0: none. */
  crowns = (x: number, z: number, r: number) => {
    let top = 0;
    const R = r + 4;
    for (let i = Math.floor((x - R) / TILE); i <= Math.floor((x + R) / TILE); i++)
      for (let j = Math.floor((z - R) / TILE); j <= Math.floor((z + R) / TILE); j++)
        for (const q of this.tiles.get(i * 4096 + j) ?? []) {
          const m = r + roomOf(this.T[q * 6 + 4]);
          if (Math.abs(this.T[q * 6] - x) < m && Math.abs(this.T[q * 6 + 2] - z) < m) top = Math.max(top, this.T[q * 6 + 1] + this.told[q * TOLD]);
        }
    return top;
  };
  /** The choosing under way. */
  private job?: Generator<void>;
  /** From where that was chosen which is drawn now, and that which is being chosen. */
  private made = { x: 1e9, z: 0 };
  private from1 = { x: 1e9, z: 0 };
  /** Where we were when last asked; how far we may go before what is chosen no longer serves (m): further when we take long strides. */
  private last1 = { x: 1e9, z: 0, yaw: 0 };
  private slack = 8;
  /** Whether what is drawn was chosen from so far back that it must be chosen anew in this frame. At 30x trees were chosen nearly every frame, and never bushes in the same one: theirs grew old, and
   * one that had come near by then was in neither list (`walk.mjs stays`). */
  late(cam: { x: number; z: number }) {
    const step = Math.hypot(cam.x - this.last1.x, cam.z - this.last1.z);
    return Math.hypot(cam.x - this.made.x, cam.z - this.made.z) + (step < 60 ? step : 0) > this.slack - 1;
  }
  /** Whether the view was turned quickly since the frame before. */
  swift = false;
  /** To be chosen anew, wherever we are; a little at a time will do. */
  again = false;
  /** How many things in view had no shape yet when it was last chosen. */
  lacks = 0;
  /** Choose what is drawn for a camera (from the origin; `yaw` from north toward east). True if it had to choose anew. `most`: the time it may take of this
   * frame (ms); it goes on in the next, and what was chosen before is drawn meanwhile. */
  see(cam: { x: number; y: number; z: number; yaw: number }, half: number, horizon?: Horizon, most = Infinity) {
    const w = this.was;
    if (this.held) return false;
    if (this.late(cam)) most = Infinity;
    const step = Math.hypot(cam.x - this.last1.x, cam.z - this.last1.z);
    if (step < 60) this.slack = Math.max(8, Math.min(24, 5 + 3.2 * step));
    // (and where the view is turned quickly, in this very frame: spread over some, a drag of the mouse brought bushes and trees 60 points high into the picture some frames late. The speed session, 2026-12-24)
    const round = (a: number) => Math.abs(Math.atan2(Math.sin(cam.yaw - a), Math.cos(cam.yaw - a)));
    this.swift = round(this.last1.yaw) > 0.025;
    if (this.swift || (this.job && round(w.yaw) > 0.04)) most = Infinity;
    (this.last1.x = cam.x), (this.last1.z = cam.z), (this.last1.yaw = cam.yaw);
    const gone = Math.hypot(cam.x - w.x, cam.z - w.z);
    // (what is chosen serves for 8 m. Or up: from higher we see over what hid them)
    if (!this.job && (this.again || gone > (most < Infinity ? 5.2 : 7) || Math.abs(cam.y - w.y) > RISE * 0.8 || Math.abs(Math.atan2(Math.sin(cam.yaw - w.yaw), Math.cos(cam.yaw - w.yaw))) > 0.1)) {
      // (nothing chosen yet, or we have come from elsewhere: at once)
      if (gone > 60) most = Infinity;
      Object.assign(w, cam);
      this.again = false;
      this.from1 = { x: cam.x, z: cam.z };
      this.job = this.choose({ ...cam }, half, horizon);
    } else if (!this.job) return false;
    else if (gone > 1.6) most = Infinity;
    const until = most < Infinity ? performance.now() + most : Infinity;
    do if (this.job.next().done) return (this.job = undefined), (this.made = this.from1), true;
    while (until === Infinity || performance.now() < until);
    return true;
  }
  private *choose(cam: { x: number; y: number; z: number; yaw: number }, half: number, horizon?: Horizon): Generator<void> {
    const { reach, T, told, ox, oz } = this,
      drawn = [0, 0, 0],
      fx = Math.sin(cam.yaw),
      fz = Math.cos(cam.yaw),
      tan = Math.tan(Math.min(1.4, half + 0.2)),
      near: [number, number][] = [],
      // (as far as the largest is seen)
      farthest = this.low ? reach[2] * 1.8 * 1.13 : reach[2],
      far2 = farthest ** 2,
      // What throws a sharp shadow is what stands in the square the sun sees (Light.follow), however far off and wherever its shadow falls.
      // So: how far across it a thing stands, and how far up it. (`sx`, `sz`: toward the sun, over the ground.)
      sun = this.sun.clone(),
      flat = Math.hypot(sun.x, sun.z) || 1,
      sx = sun.x / flat,
      sz = -sun.z / flat,
      about = reach[1] * 1.25 + 70,
      level = SHARP.level,
      // Which way a shadow goes, on from us and to the side; and whether it comes into view on its way over the ground: into the wedge we may see before this is asked again, and some way round it.
      // (However far it goes: where the land falls away it is longer. What is never seen was a tenth to a half of all that was drawn for the sun: `walk.mjs casters`.)
      gf = -(sx * fx + sz * fz),
      gl = -(sx * fz - sz * fx),
      falls = (f: number, l: number, wide: number) => {
        let a = 0,
          b = SHARP.half * 4;
        const back = f + 18 + wide,
          room = (f + 18) * tan + 26 + wide * 1.5;
        for (const [c, d] of [[back, gf], [room - l, gf * tan - gl], [room + l, gf * tan + gl]]) {
          if (d > 0) a = Math.max(a, -c / d);
          else if (d < 0) b = Math.min(b, -c / d);
          else if (c < 0) return false;
        }
        return a <= b;
      };
    const flats = this.flats,
      plain = !!flats && this.low;
    for (const k of this.kinds.values()) {
      for (const m of k.meshes) if (m) (m.next = []), m.cast && (m.cast.next = []);
      if (k.caster) k.caster.next = [];
    }
    let n = 0,
      lack = 0;
    for (const [key, list] of this.tiles) {
      const tx = Math.floor(key / 4096 + 1e-9),
        cx = tx * TILE + TILE / 2 - ox - cam.x,
        cz = (key - tx * 4096) * TILE + TILE / 2 - oz - cam.z,
        d = cx * fx + cz * fz,
        l = Math.abs(cx * fz - cz * fx);
      // in view? Behind a hill, with the tallest tree there is? Near enough for a shadow?
      const by = Math.hypot(cx, cz) < about,
        shown = d > -90 - SPARE.back && d < farthest + TILE && l < Math.max(0, d + SPARE.back) * tan + 120 && !horizon?.hides(cx, cz, TILE * 0.71, this.high(key, list), 0.13);
      if (!shown && !by) continue;
      for (const q of list) {
        const ex = T[q * 6] - ox - cam.x,
          ez = T[q * 6 + 2] - oz - cam.z,
          e2 = ex * ex + ez * ez;
        if (e2 > far2) continue;
        const e = Math.sqrt(e2),
          j = told[q * TOLD + 4],
          size = this.low ? seenBy(told[q * TOLD]) : 1,
          k = this.kinds.get(told[q * TOLD + 8]);
        if (!k || (this.low && e > reach[2] * j * size + this.slack)) continue;
        if (this.leaves && e < 100) near.push([e, q * 6]);
        // in view, or near enough to be when we have gone on a little?
        const f = ex * fx + ez * fz,
          l = ex * fz - ez * fx,
          seen = shown && f > -18 - SPARE.back && Math.abs(l) < Math.max(0, f + SPARE.back) * tan + 26,
          dx = ex - fx * SHARP.ahead,
          dz = ez - fz * SHARP.ahead,
          foot = flat * (T[q * 6 + 1] - level) - sun.y * (dx * sx + dz * sz),
          // (as far as we may go, and turn, before this is asked again; and its own width)
          wide = k.wide * told[q * TOLD],
          edge = SHARP.half + (this.allCast ? 32 : Math.min(32, this.slack + 14 + wide)),
          casts = by && Math.abs(dx * sz - dz * sx) < edge && foot + flat * k.root * told[q * TOLD] < edge && foot + flat * k.top * told[q * TOLD] > -edge && (this.allCast || falls(f, l, wide));
        if (casts && (!plain || e < LOW_CASTS + 8)) k.caster?.next.push(q);
        // (in both lists where it goes over, and as far as we may walk before this is asked again)
        for (let lod = 0; lod < (this.whole ? 2 : 3); lod++) {
          if (reach.forced !== undefined ? lod !== reach.forced : (lod && e < reach[lod - 1] * j * this.over[lod - 1][0] - this.slack) || (lod < 2 && !(this.whole && lod) && e > reach[lod] * j * this.over[lod][1] + this.slack)) continue;
          const m: Kind["meshes"][number] | undefined = k.meshes[lod];
          // (asked for well before: `wanted`. For a check, how many in view are not there yet, that should be seen in full)
          if (!m && seen && (!lod || e > reach[lod - 1] * j * this.over[lod - 1][1]) && (lod === 2 || e < reach[lod] * j * this.over[lod][0])) lack++;
          if (!m) continue;
          if (seen) m.next.push(q), drawn[lod]++;
          // (till that one is there it throws its own)
          if (casts && !plain && !k.caster) m.cast?.next.push(q);
        }
      }
      if ((n += list.length + 4) > 160) (n = 0), yield;
    }
    this.leaves?.from(near.sort((a, b) => a[0] - b[0]).map((n) => n[1]), T, ox, oz);
    yield;
    // (all of one kind goes over in one frame, in whichever version: then none is there twice, or not at all)
    for (const k of this.kinds.values()) {
      let any = 0;
      for (const m of k.meshes) {
        if (!m) continue;
        any += m.next.length + m.list.length;
        (m.list = m.next), (m.next = []), (m.of = T);
        // (pictures are told all together, below, and only then are the shapes gone that they stand for. Taking them is work for a frame: one kind in each)
        const had = !!k.card;
        if (!(flats && m === k.meshes[2] && this.pictured(k))) this.tell(m, true);
        else if (!had) any += 200;
        if (m.cast) (any += m.cast.next.length), (m.cast.list = m.cast.next), (m.cast.next = []), this.tell(m.cast, false);
      }
      if (k.caster) (any += k.caster.next.length + k.caster.list.length), (k.caster.list = k.caster.next), (k.caster.next = []), (k.caster.of = T), this.tell(k.caster, false);
      if ((n += any) > 160) (n = 0), yield;
    }
    if (flats) flats.pics.done(), this.tellFlat(flats);
    this.drawn = drawn;
    this.lacks = lack;
  }
}

/** A sort of tuft: every one of it is gone by its own distance, somewhere between `near` and `to` (m), so that the grass thins out evenly
 * and no edge walks along with us; tiles of `size` m with `per` tufts, blades to a tuft, pieces to a blade. The fewer reach the further. */
interface Ring { near: number; to: number; size: number; per: number; blades: number; seg: number; wide: number; tall: number }
const RINGS: Ring[] = [
  // (all of these are up before we come within 18 m: when they came up from 36 m to 7, a walk of 3 m changed 2 to 3% of a meadow's picture, and that was the "dome" round us in the
  // grass, whatever the blades' shading; now 0 to 0.7%, for a third more of them and no more time on an RTX 3060)
  // (and the dense ones from 60 m on: within 30 m there are seven times as many blades as beyond, and when they all came up between 36 and 18 m, a second at the owner's pace, that was "a bit brighter (maybe
  // fuller?) in a circle as I walk", 2026-12-25: 5 to 10% of a flower meadow's picture changed in that second, now 0.5 to 5)
  { near: 30, to: 60, size: 4, per: 118, blades: 14, seg: 4, wide: 0.32, tall: 0.6 },
  { near: 30, to: 96, size: 8, per: 125, blades: 8, seg: 3, wide: 0.5, tall: 0.62 },
  { near: 70, to: 235, size: 24, per: 160, blades: 6, seg: 2, wide: 1.2, tall: 0.66 },
];
/** How dark a blade is at its foot and how light at its tip, of the colour of its ground, close by and far off: so chosen that a meadow is as light as its ground alone would be; less so where it stands
 * thin, and its feet would be seen (`walk.mjs grass` says how far off that is). The difference is small: it was twice as large (0.42 and
 * 1.25 close by), and as it all came between 34 and 8 m, that was seen as shading that "grows in detail in a dome around where I'm standing" (the owner, 2026-12-24). And how much a blade's lean turns it to or from the sun; from where to where it goes over (m). */
export const BLADE = { value: new THREE.Vector4(0.6, 0.78, 1.18, 1.12) },
  LEAN = { value: new THREE.Vector4(0.25, 8, 34, 0) };
const COLS = 512, // (texels to a row of the tufts' picture)
  /** A tile's tufts in so many shares, by how far off they are gone: the far tiles ask for the last shares only. */
  SHARES = 6;
/** The map of how tall grass may be round us: so many metres a side, a point a metre. */
const LEE = 256;
/** So many places at once where the grass is kept short. */
const MOWN = 16;
export class Grass {
  group = new THREE.Group();
  private rings: {
    o: Ring;
    tiles: THREE.DataTexture;
    rows: number;
    to: THREE.WebGLRenderTarget;
    mesh: THREE.Mesh;
    g: THREE.InstancedBufferGeometry;
    last: string;
    /** From where to where it comes up (`RINGS`), and at which part of that each is as tall as it gets. */
    comes: THREE.Vector3;
    /** Its tufts that are drawn just now, by number (`pick`); the shares of tiles it has, those first that nothing is known of yet; and what is known of each share: where every tuft of it stands, and how tall it could be at most. */
    pick: THREE.InstancedBufferAttribute;
    /** The same as a picture; what the sun gives each (`shine`); and what it is drawn with, without that and with it. */
    picks: THREE.DataTexture;
    sun: THREE.WebGLRenderTarget;
    sorts: [THREE.Material, THREE.Material | undefined];
    other: () => THREE.Material;
    has: number[];
    known: Map<number, Float32Array>;
    /** What has been asked of the card about them, and not been answered yet. */
    asked?: { of: number[]; rows: number; sync: WebGLSync; epoch: number };
    buffer?: WebGLBuffer;
    anew: boolean;
  }[];
  private place: Pass;
  tufts = 0;
  /** Round where it grows: us. (Held still by a check, to see what its growing changes.) */
  at = { value: new THREE.Vector3() };
  /** Whom its blades turn to: us. (For a check that looks on from behind us, whoever looks: turned to us, they stood edge on to it as we passed them, which nobody sees.) */
  eye = { value: EYE.value };
  held = false;
  /** As the wood's: how fine a picture it is for. In a smaller one the tufts thin out nearer by, and blades are as wide as there a brush's mark is. */
  private fine = { value: 1 };
  setFine(f: number) {
    // (not all the way: the grain of a meadow shows further than its blades do)
    f = f ** 0.3;
    if (Math.abs(f - this.fine.value) < 0.015) return;
    this.fine.value = f;
    this.again();
  }
  /** Where the grass is short: x, z in the world, how far round (m), by how much. */
  mow(l: [number, number, number, number][]) {
    const key = (q: ArrayLike<number>) => `${q[0]} ${q[1]} ${q[2]}`,
      now = new Set(l.map(key));
    for (const m of this.short) if (!now.has(key(m.at))) m.to = 0;
    for (const q of l) {
      const m = this.short.find((m) => key(m.at) === key(q));
      if (m) m.to = q[3];
      else this.short.push({ at: [q[0], q[1], q[2]], is: this.slow ? 0 : q[3], to: q[3] });
    }
    this.again();
  }
  /** Where it is kept short: how much, and how much it is to be. */
  private short: { at: [number, number, number]; is: number; to: number }[] = [];
  /** Let it grow, or be kept shorter, a little. True while it does. */
  private grows(x: number, z: number) {
    const now = performance.now(),
      dt = this.slow ? Math.min(0.1, (now - this.then) / 1000) : 1e9;
    this.then = now;
    let busy = this.leeIn < 1 || this.redo;
    this.redo = false;
    this.leeIn = Math.min(1, this.leeIn + dt / 2.5);
    for (const m of this.short) if (m.is !== m.to) (busy = true), (m.is += Math.max(-dt / 4, Math.min(dt / 4, m.to - m.is)));
    // (the nearest have the places there are: farms up to 1800 m off had them all, and two foxes 20 m off stood in high grass)
    const far = (m: { at: [number, number, number] }) => Math.hypot(m.at[0] - x, m.at[1] - z) - m.at[2];
    this.short = this.short.filter((m) => m.is > 0 || m.to > 0).sort((a, b) => far(a) - far(b));
    (this.place.m.uniforms.mown.value as THREE.Vector4[]).forEach((v, i) => (this.short[i] ? v.set(...this.short[i].at, this.short[i].is) : v.set(0, 0, 1, 0)));
    this.place.m.uniforms.leeIn.value = this.leeIn;
    return busy;
  }
  /** What stands low round a place of the world, and how tall it is (Wood.standing). */
  about?: (x: number, z: number, r: number, f: (x: number, z: number, h: number, wide: number) => void) => void;
  /** How tall the grass may be at each metre round us (0 to 254 cm; 255: as it likes): short about stones and bushes. As it grows up near us it covered all that was lower, which had
   * stood in plain view from further off (the owner, 2026-12-23: "sometimes disappearing when I get close"). */
  private lee = Object.assign(new THREE.DataTexture(new Uint8Array(LEE * LEE * 2).fill(255), LEE, LEE, THREE.RGFormat, THREE.UnsignedByteType), { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true });
  /** (Beside it, in the second channel, how tall it might be before: it grows into the one from the other, over some seconds. At once, a whole patch changed its height every 20 m, or when a house was built.) */
  private leeAt = { x: 1e9, z: 1e9 };
  private leeOf = { x0: 1e9, z0: 1e9 };
  private leeIn = 1;
  /** Take time over it. (A check that stands still has it done by `settle`.) */
  slow = false;
  private then = 0;
  private redo = false;
  /** For a check that stands still: as tall as it will be, now. */
  settle() {
    if (this.leeIn >= 1 && this.short.every((m) => m.is === m.to)) return;
    this.leeIn = 1;
    for (const m of this.short) m.is = m.to;
    this.redo = true;
  }
  /** What stands low has changed: ask anew how tall the grass may be. */
  fresh() {
    this.leeAt.x = 1e9;
  }
  /** `cam`: from the origin; `ox`, `oz`: the origin in the world. */
  private lees(cam: { x: number; z: number }, ox: number, oz: number) {
    const x0 = Math.round(cam.x + ox) - LEE / 2,
      z0 = Math.round(cam.z + oz) - LEE / 2,
      D = this.lee.image.data as Uint8Array,
      d = new Uint8Array(LEE * LEE).fill(255),
      // (as it is just now, moved to where the new one lies; beyond that nothing was asked of the grass)
      was = new Uint8Array(LEE * LEE).fill(255),
      [mx, mz] = [x0 - this.leeOf.x0, z0 - this.leeOf.z0];
    if (Math.abs(mx) < LEE && Math.abs(mz) < LEE)
      for (let j = Math.max(0, -mz); j < Math.min(LEE, LEE - mz); j++)
        for (let i = Math.max(0, -mx); i < Math.min(LEE, LEE - mx); i++) {
          const k = ((j + mz) * LEE + i + mx) * 2;
          was[j * LEE + i] = D[k + 1] + (D[k] - D[k + 1]) * this.leeIn;
        }
    const known = this.leeOf.x0 < 1e8 && Math.abs(mx) < LEE && Math.abs(mz) < LEE;
    this.leeOf = { x0, z0 };
    this.leeAt = { x: cam.x + ox, z: cam.z + oz };
    this.about?.(cam.x + ox, cam.z + oz, LEE / 2 - 4, (x, z, h, wide) => {
      // (lower than half of it at its foot, and up again over some metres: we look down on it at a slant)
      const foot = 34 * h,
        r = 0.4 + wide,
        R = Math.min(9, r + (110 - foot) / 17);
      if (foot > 105) return;
      const i0 = Math.max(0, Math.floor(x - x0 - R)),
        i1 = Math.min(LEE - 1, Math.ceil(x - x0 + R)),
        j1 = Math.min(LEE - 1, Math.ceil(z - z0 + R));
      for (let j = Math.max(0, Math.floor(z - z0 - R)); j <= j1; j++) {
        // (not Math.hypot: that took nine times as long, some 20 ms of one frame in the giant forest)
        const b = (j + 0.5 + z0 - z) ** 2;
        for (let i = i0; i <= i1; i++) {
          const a = i + 0.5 + x0 - x,
            v = foot + 17 * Math.max(0, Math.sqrt(a * a + b) - r),
            k = j * LEE + i;
          if (v < d[k]) d[k] = v;
        }
      }
    });
    for (let k = 0; k < d.length; k++) (D[k * 2] = d[k]), (D[k * 2 + 1] = known ? was[k] : d[k]);
    this.leeIn = known && this.slow ? 0 : 1;
    this.lee.needsUpdate = true;
    (this.place.m.uniforms.leeAt.value as THREE.Vector3).set(x0, z0, 1 / LEE);
  }
  /** `share`: how many of the tufts to grow (1 all). (A phone has as many as a wall, that bend in as many pieces: in two pieces they missed the pale heads, and a meadow was darker.) */
  constructor(share = 1) {
    this.place = new Pass(
      `uniform highp sampler2D tiles; uniform vec4 ring; uniform float per, tallest; uniform highp sampler2D lee; uniform vec3 leeAt; uniform float leeIn; uniform vec4 mown[${MOWN}]; ${READ} ${VN3} ${groundShader.code}
      layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; layout(location = 2) out vec4 o2;
      float rnd(vec2 c, float s) { c = mod(c, 1021.0); return fract(sin(dot(c, vec2(127.1, 311.7)) + s * 74.7) * 43758.5453); }
      void main(){ int id = int(gl_FragCoord.y) * ${COLS} + int(gl_FragCoord.x), tile = id / int(per); vec3 t3 = texelFetch(tiles, ivec2(tile & 255, tile >> 8), 0).rgb; int k = id - tile * int(per) + int(t3.z) * int(per); vec2 t = t3.xy, c = mod(t + world.xy / ring.z, 971.0) * 41.0 + vec2(float(k % 40), float(k / 40));
        vec2 p = (t + vec2(rnd(c, 1.0), rnd(c, 2.0))) * ring.z; float e = 0.7, h = landH(p), sx = (landH(p + vec2(e, 0.0)) - landH(p - vec2(e, 0.0))) / (2.0 * e), sz = (landH(p + vec2(0.0, e)) - landH(p - vec2(0.0, e))) / (2.0 * e), grass, wet;
        vec3 col = groundAt(p, 10.0, vec3(0.3), grass, wet); int b = landOf(texelFetch(k0, ivec2(floor((p - g0.xy) / g0.z + 0.5)), 0).rg * 255.0 + 0.5); vec4 how = biome(b == 255 ? 0 : b, 3);
        vec2 wp = p + world.xy; vec4 oS, oH; float oL; ownAt(p, oS, oH, oL); /* (of the colour the ground has there: where that is pure, blades with straw and pale heads among them were seen to come up) */ vec3 d = drifts(col, wp); float heads = seeding(wp) * smoothstep(0.4, 0.8, grass) * (1.0 - oH.y); /* (without its pale heads, they are on the blades; and as much of all that as the ground has: less under trees) */ d = mix(col, d, grass * (1.0 - oH.y)); d *= 0.86 + 0.28 * vn3(vec3(wp / 60.0, 3.0));
        float steep = length(vec2(sx, sz)), here = within(g0, p) && wet < 0.05 && steep < 0.8 ? smoothstep(0.35, 0.7, grass + 0.25 * (rnd(c, 3.0) - 0.5)) * mix(0.35, 1.0, how.w) : 0.0;
        // (none in a field's water nor on the bare earth beside it; and on its rim they stand as high as that is, rims.ts)
        if (within(g0, p) && texelFetch(n0, ivec2(floor((p - g0.xy) / g0.z + 0.5)), 0).b > 0.002) { float pd = poolAt(p); if (pd > -8.0) { here *= 1.0 - smoothstep(-0.95, -0.6, pd + 0.3 * (rnd(c, 9.0) - 0.5)); h += 0.19 * smoothstep(-2.5, -0.3, pd); } }
        float tall = tallest * (0.5 + 0.8 * vn3(vec3(wp / 9.0, 6.0))) * mix(0.55, 1.35, clamp(how.x + 0.3 * how.y, 0.0, 1.0)) * mix(0.72, 1.0, grass);
        float free = here * tall;
        // (kept short: grazed, hoed, trodden)
        for (int i = 0; i < ${MOWN}; i++) if (mown[i].w > 0.0) tall *= 1.0 - mown[i].w * (1.0 - smoothstep(0.72, 1.0, distance(wp, mown[i].xy) / mown[i].z + 0.14 * (rnd(c, 7.0) - 0.5)));
        // (lower than what stands in it: a blade grows to some 1.35 of this)
        { vec2 q = (wp - leeAt.xy) * leeAt.z; if (all(greaterThan(q, vec2(0.0))) && all(lessThan(q, vec2(1.0)))) { vec2 may = texture(lee, q).rg * 2.55, low = min(vec2(tall), mix(vec2(tall), may / 1.35 * (0.85 + 0.3 * rnd(c, 8.0)), step(may, vec2(2.5)))); tall = mix(low.y, low.x, leeIn); } }
        // (and how tall it could be if nothing kept it short, for Grass.choose)
        o0 = vec4(p.x, h, -p.y, here * tall); o1 = vec4(sx, -sz, heads, floor(1000.0 * (float(k) + 0.5) / (per * float(${SHARES}))) + min(0.9999, rnd(c, 4.0))); o2 = vec4(d, free); }`,
      { ...LAND, ...groundShader.uniforms, rough: { value: null }, tiles: { value: null }, ring: { value: new THREE.Vector4() }, per: { value: 1 }, tallest: { value: 1 }, mown: { value: Array.from({ length: MOWN }, () => new THREE.Vector4()) }, lee: { value: null }, leeAt: { value: new THREE.Vector3(0, 0, 1) }, leeIn: { value: 1 } },
      { glslVersion: THREE.GLSL3 },
    );
    this.rings = RINGS.map((r0, i) => {
      const o = { ...r0, per: Math.max(1, Math.round((r0.per * share) / SHARES)), wide: r0.wide * (share < 1 ? 1.3 : 1), thick: share < 1 ? 0.026 : 0.019 },
        // (room for all that may be asked for. A check that looks on from behind asks for the nearest ring all round, 1906: with room for 1282 strips of it came and went as we walked, in `onward` only)
        most = Math.ceil(((Math.PI * o.to * o.to) / (o.size * o.size)) * SHARES * (i ? 0.8 : 1.25)) + 60,
        rows = Math.ceil((most * o.per) / COLS),
        t = new THREE.DataTexture(new Float32Array(256 * Math.ceil(most / 256) * 4), 256, Math.ceil(most / 256), THREE.RGBAFormat, THREE.FloatType),
        to = new THREE.WebGLRenderTarget(COLS, rows, { count: 3, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }),
        g = blades(o, i),
        // (between how many metres its tufts begin to come up, each at its own; and at which part of that each is as tall as it gets)
        comes = new THREE.Vector3(o.near, o.to, i ? 0.62 : 0.6),
        pick = new THREE.InstancedBufferAttribute(new Float32Array(rows * COLS), 1).setUsage(THREE.DynamicDrawUsage),
        // (the same list as a picture, and what the sun gives each tuft of it: at its foot and at its tips)
        picks = Object.assign(new THREE.DataTexture(pick.array as Float32Array<ArrayBuffer>, COLS, rows, THREE.RedFormat, THREE.FloatType), { needsUpdate: true }),
        sun = new THREE.WebGLRenderTarget(COLS, rows, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }),
        made = (once: boolean) => flowing(g, {
          lit: once ? (m) => lit(m, undefined, "vSun") : lit,
          shadow: false, // (only the nearest could, and then a dark disc would walk along with us: blades are dark at the foot instead)
          leafy: "vGrass",
          uniforms: { eyeAt: this.eye, ...GUSTS, bladeA: BLADE, bladeB: LEAN, fine: this.fine, growAt: this.at, comes: { value: comes }, t0: { value: to.textures[0] }, t1: { value: to.textures[1] }, t2: { value: to.textures[2] }, sunT: { value: sun.texture } },
          decl: `${once ? "varying vec2 vSun; uniform highp sampler2D sunT;" : ""} attribute vec3 blade; attribute float pick; uniform vec4 bladeA, bladeB; uniform vec3 comes; uniform highp sampler2D t0, t1, t2; uniform vec3 eyeAt, growAt; uniform float fine; varying float vGrass; ivec2 mine() { int i = int(pick + 0.5); return ivec2(i % ${COLS}, i / ${COLS}); }
            ${NEARBY} float gHere = -1.0; // (the gust at this tuft, once asked)
            ${HEADED} float grown(vec2 at, float rank) { float mine = fine * mix(comes.x, comes.y, rank); return 1.0 - smoothstep(comes.z * mine, mine, distance(at, growAt.xz)); }`,
          pose: `vec4 tuft = texelFetch(t0, mine(), 0), more = texelFetch(t1, mine(), 0); float grow = grown(tuft.xz, floor(more.w) * 0.001); more.w = fract(more.w);
            float hh = tuft.w * grow; if (hh < 0.02) { p = vec3(0.0, -1e5, 0.0); vGrass = 0.0; return; }
            float c = cos(more.w * 6.2832), s = sin(more.w * 6.2832), v = blade.y, id = fract(blade.z + more.w * 7.13); vec2 at = mat2(c, s, -s, c) * position.xy;
            vec3 r = vec3(tuft.x + at.x, tuft.y + dot(at, more.xy) - 0.03, tuft.z + at.y); float plume = step(position.z + 0.02, more.z), h = hh * (0.55 + 0.7 * id) * (1.0 + 0.3 * plume);
            float g = gHere < 0.0 ? gustsAt(tuft.xz).x : gHere, fl = id * 40.0 + more.w * 90.0; vec2 rest = vec2(cos(id * 91.0), sin(id * 91.0)) * (0.28 + 0.25 * fract(id * 13.0));
            vec2 b = rest * (1.0 - 0.6 * min(g, 1.0)) + blow * g * (1.5 + 0.5 * plume) + vec2(-blow.y, blow.x) * 0.16 * g * sin(T * 7.0 + fl) + blow * 0.12 * g * sin(T * 11.0 + fl * 1.7);
            float th = max(length(b), 0.02); vec2 d = b / th; float ang = th * v, along = h * (1.0 - cos(ang)) / th, up = h * sin(ang) / th;
            vec3 q = r + vec3(d.x * along, up, d.y * along), tan1 = vec3(d.x * sin(ang), cos(ang), d.y * sin(ang)), toEye = normalize(eyeAt - q), side = normalize(cross(tan1, toEye) + 0.001);
            float far = distance(eyeAt, q), wide = max(${o.thick.toFixed(4)}, far * 0.0021 / fine) * // (about as wide as a brush's mark: so the grass covers the ground, and more of it coming up does not show)
              (plume > 0.5 ? mix(0.6, 1.15, smoothstep(0.45, 0.65, v)) : 1.0 - 0.55 * v);
            p = q + side * blade.x * wide; n = normalize(vec3(-more.x, 1.0, -more.y) + bladeB.x * vec3(-d.x * sin(ang), 0.0, -d.y * sin(ang))); a = r + vec3(0.0, h * v, 0.0); vGrass = mix(0.2, 1.0, smoothstep(0.0, 0.8, v));`,
          tint: `{ vec4 tuft = texelFetch(t0, mine(), 0), more = texelFetch(t1, mine(), 0); float rank = floor(more.w) * 0.001; more.w = fract(more.w); vec3 hue = texelFetch(t2, mine(), 0).rgb; float thin = clamp(log(max(distance(tuft.xz, growAt.xz) / fine, 1.0) / bladeB.y) / log(bladeB.z / bladeB.y), 0.0, 1.0), v = blade.y, plume = step(position.z + 0.02, more.z), g = gHere = max(0.0, gustsAt(tuft.xz).x); vec3 c = hue * (0.84 + 0.32 * fract(blade.z * 7.7 + more.w)) * mix(mix(bladeA.x, bladeA.y, thin), mix(bladeA.z, bladeA.w, thin), smoothstep(0.0, 0.85, v)); c = mix(c, 1.12 * headed(hue), plume * smoothstep(0.4, 0.7, v) * 0.42); c *= 1.0 + 0.5 * (g - 0.45 * gust) * (0.4 + 0.9 * v); /* (we see more of their light tips than of their feet, but for those right before us: a meadow was 2 to 7% lighter than its ground from 11 to 50 m off, and that disc walked along. With twice this it was up to 6% darker: ring.js) */ { float off = distance(tuft.xz, growAt.xz) / fine; c *= 1.0 - 0.1 * smoothstep(4.0, 16.0, off) * (1.0 - 0.35 * smoothstep(20.0, 34.0, off)) * (1.0 - smoothstep(46.0, 75.0, off)); } vColor.rgb = mix(hue, c, smoothstep(0.05, 0.9, grown(tuft.xz, rank)));${once ? ` vec4 lit4 = texelFetch(sunT, ivec2(gl_InstanceID % ${COLS}, gl_InstanceID / ${COLS}), 0); vSun = mix(lit4.xy, lit4.zw, clamp(v * grown(tuft.xz, rank) * (0.55 + 0.7 * fract(blade.z + more.w * 7.13)) / 1.2, 0.0, 1.0));` : ""} } // (a tuft comes up in the colour of the ground it stands on)`,
        }),
        mesh = made(false);
      delete mesh.userData.moves; // (it stands where it stands)
      g.setAttribute("pick", pick);
      this.group.add(mesh);
      return { o, comes, tiles: t, rows, to, mesh, g, last: "", pick, picks, sun, sorts: [mesh.material as THREE.Material, undefined as THREE.Material | undefined], other: () => made(true).material as THREE.Material, has: [], known: new Map<number, Float32Array>(), anew: true };
    });
  }
  /** `eye`: the camera, if only what it lets in is to be drawn. */
  see(r: THREE.WebGLRenderer, cam: { x: number; z: number; yaw: number }, half: number, noise: THREE.Texture, grassy: (x: number, z: number, s: number) => boolean, eye?: THREE.PerspectiveCamera) {
    const fx = Math.sin(cam.yaw),
      fz = Math.cos(cam.yaw),
      tan = Math.tan(Math.min(1.4, half + 0.16));
    this.tufts = 0;
    const w = LAND.world.value;
    this.place.m.uniforms.lee.value = this.lee;
    // (one growing at a time. Asked anew half way, it set out from the limits half way between the two, where a blade shorter than one of them had long begun to go down: up it went again at once. Unless we are
    // so far on that hardly any of it lies round us)
    if (Math.hypot(cam.x + w.x - this.leeAt.x, cam.z + w.y - this.leeAt.z) > 20 && (this.leeIn >= 1 || Math.hypot(cam.x + w.x - this.leeOf.x0 - LEE / 2, cam.z + w.y - this.leeOf.z0 - LEE / 2) > LEE / 4)) this.lees(cam, w.x, w.y);
    // (while it grows into other heights, the same tufts are told theirs again)
    const grows = this.grows(cam.x + w.x, cam.z + w.y);
    if (!this.held) this.at.value.copy(EYE.value);
    for (const R of this.rings) {
      const { size, per } = R.o,
        near = R.o.near * this.fine.value,
        to = R.o.to * this.fine.value,
        d = R.tiles.image.data as unknown as Float32Array,
        c0 = Math.floor(cam.x / size),
        r0 = Math.floor(cam.z / size),
        key = `${c0} ${r0} ${Math.round(cam.yaw / 0.07)}`;
      if (key === R.last) {
        if (grows) this.stand(r, R, noise);
        continue;
      }
      R.last = key;
      const n = Math.ceil(to / size) + 1,
        most = Math.floor(R.pick.count / per),
        news: number[] = [],
        olds: number[] = [];
      let k = 0;
      for (let i = -n; i <= n; i++)
        for (let j = -n; j <= n; j++) {
          const x = (c0 + i + 0.5) * size - cam.x,
            z = (r0 + j + 0.5) * size - cam.z,
            e = Math.hypot(x, z),
            f = x * fx + z * fz;
          if (e > to + size || f < -size * 1.5 - SPARE.back || Math.abs(x * fz - z * fx) > Math.max(0, f + SPARE.back) * tan + size * 1.8 || !grassy((c0 + i) * size, (r0 + j) * size, size)) continue;
          // (every tuft of a share is gone by its share's end; we may go a tile's length before this is asked again)
          const least = Math.max(0, e - size * 0.71 - size * 1.5);
          for (let q = SHARES - 1; q >= 0 && k < most; q--) {
            if (near + ((to - near) * (q + 1)) / SHARES < least) break;
            const key = ((c0 + i + 5e4) * 1e5 + r0 + j + 5e4) * SHARES + q;
            (R.known.has(key) ? olds : news).push(key);
            k++;
          }
        }
      R.has = news.concat(olds);
      R.has.forEach((key, i) => {
        const t = Math.floor(key / SHARES),
          c = Math.floor(t / 1e5);
        (d[i * 4] = c - 5e4), (d[i * 4 + 1] = t - c * 1e5 - 5e4), (d[i * 4 + 2] = key % SHARES);
      });
      // (what lies behind us is forgotten when it has grown to be much)
      if (R.known.size > 3 * most) {
        const has = new Set(R.has);
        for (const key of R.known.keys()) if (!has.has(key)) R.known.delete(key);
      }
      R.anew = true;
      R.tiles.needsUpdate = true;
      this.stand(r, R, noise);
    }
    this.choose(r, eye);
    r.setRenderTarget(null);
  }
  /** Of all the tufts that are told where they stand draw only those that are up, and in the picture. In the giant forest that is a quarter of them (the others stand on bare ground, have thinned out where they are, or
   * are beside the picture), and the card went through all their blades: 3.3 million triangles in every country with grass. Where they stand only the card knows, and it is asked once for each share of a tile; it
   * answers a frame or two later, and until then all of that share are drawn. So nothing is seen of it. */
  private choose(r: THREE.WebGLRenderer, eye?: THREE.PerspectiveCamera) {
    const gl = r.getContext() as WebGL2RenderingContext,
      at = this.at.value,
      was = this.chose,
      f = this.fine.value;
    // (as they were, until we have gone a metre, or turned by two degrees)
    let moved = !was.at || was.at.distanceTo(at) > 1 || !!eye !== !!was.eye;
    if (eye && !moved) moved = was.from.distanceTo(eye.position) > 1 || was.turn.angleTo(eye.quaternion) > 0.035 || !was.lens.equals(eye.projectionMatrix);
    if (moved) {
      (was.at ??= new THREE.Vector3()).copy(at), (was.eye = eye);
      if (eye) {
        was.from.copy(eye.position), was.turn.copy(eye.quaternion), was.lens.copy(eye.projectionMatrix);
        was.sees.setFromProjectionMatrix(was.look.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse));
        was.sees.planes.slice(0, 4).forEach((p, i) => was.sides.set([p.normal.x, p.normal.y, p.normal.z, p.constant], i * 4));
      }
    }
    const S = was.sides;
    for (const R of this.rings) {
      const { per, near, to, wide } = R.o,
        q = R.asked;
      if (q && gl.clientWaitSync(q.sync, 0, 0) !== gl.TIMEOUT_EXPIRED) {
        gl.deleteSync(q.sync);
        R.asked = undefined;
        if (q.epoch === this.epoch) {
          const n = q.rows * COLS * 4,
            a = new Float32Array(2 * n);
          gl.bindBuffer(gl.PIXEL_PACK_BUFFER, R.buffer!);
          gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, a);
          gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
          q.of.forEach((key, i) => {
            const o = a.slice(i * per * 4, (i + 1) * per * 4);
            for (let j = 0; j < per; j++) o[j * 4 + 3] = a[n + (i * per + j) * 4 + 3];
            R.known.set(key, o);
          });
          R.anew = true;
        }
      }
      if (!R.asked) {
        // (they stand first)
        let n = 0;
        while (n < R.has.length && !R.known.has(R.has[n])) n++;
        if (n) {
          const rows = Math.ceil((n * per) / COLS),
            size = rows * COLS * 16;
          R.buffer ??= gl.createBuffer()!;
          r.setRenderTarget(R.to);
          gl.bindBuffer(gl.PIXEL_PACK_BUFFER, R.buffer);
          gl.bufferData(gl.PIXEL_PACK_BUFFER, 2 * size, gl.STREAM_READ);
          gl.readBuffer(gl.COLOR_ATTACHMENT0);
          gl.readPixels(0, 0, COLS, rows, gl.RGBA, gl.FLOAT, 0);
          gl.readBuffer(gl.COLOR_ATTACHMENT2);
          gl.readPixels(0, 0, COLS, rows, gl.RGBA, gl.FLOAT, size);
          gl.readBuffer(gl.COLOR_ATTACHMENT0);
          gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
          R.asked = { of: R.has.slice(0, n), rows, sync: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)!, epoch: this.epoch };
          gl.flush();
        }
      }
      if (moved || R.anew) {
        const P = R.pick.array as Float32Array,
          late = R.comes.z,
          D = this.offs.length < P.length ? (this.offs = new Uint8Array(P.length)) : this.offs;
        let n = 0;
        R.has.forEach((key, i) => {
          const a = R.known.get(key),
            o = i * per,
            first = (key % SHARES) * per;
          if (!a) {
            for (let j = 0; j < per; j++) (D[n] = 255), (P[n++] = o + j);
            return;
          }
          for (let j = 0; j < per; j++) {
            const h = a[j * 4 + 3];
            if (h < 0.02) continue;
            // (as the blades themselves have it, `grown`; and a metre of ours to spare)
            const x = a[j * 4],
              y = a[j * 4 + 1],
              z = a[j * 4 + 2],
              d = Math.sqrt((x - at.x) ** 2 + (z - at.z) ** 2),
              mine = f * (near + ((to - near) * (first + j + 0.5)) / (per * SHARES)) + 0.5,
              s = Math.min(1, Math.max(0, (d - 1.5 - late * mine) / (mine - late * mine)));
            if (h * (1 - s * s * (3 - 2 * s)) < 0.02) continue;
            if (eye) {
              // (all it can reach, blown about, as wide as its blades are drawn; and two degrees to spare)
              const more = wide + 1.7 * h + 1.5 + d * (0.037 + 0.0025 / f);
              if (S[0] * x + S[1] * y + S[2] * z + S[3] < -more || S[4] * x + S[5] * y + S[6] * z + S[7] < -more || S[8] * x + S[9] * y + S[10] * z + S[11] < -more || S[12] * x + S[13] * y + S[14] * z + S[15] < -more) continue;
            }
            (D[n] = Math.min(254, 16 * Math.sqrt(d))), (P[n++] = o + j);
          }
        });
        if (this.nearFirst) {
          const at = new Uint32Array(257), had = P.slice(0, n);
          for (let i = 0; i < n; i++) at[D[i] + 1]++;
          for (let i = 0; i < 256; i++) at[i + 1] += at[i];
          for (let i = 0; i < n; i++) P[at[D[i]]++] = had[i];
        }
        R.g.instanceCount = n;
        if (this.once) R.picks.needsUpdate = true;
        R.pick.clearUpdateRanges();
        R.pick.addUpdateRange(0, n);
        R.pick.needsUpdate = true;
        R.anew = false;
      }
      this.tufts += R.g.instanceCount;
    }
  }
  /** What the sun gives a tuft past hills, clouds and what stands far off is worked out once for each (at its foot and at its tips), not at each point of each blade; only the sharp shadows are still asked for there. */
  private once = false;
  single(on: boolean) {
    this.once = on;
    if (on) this.anew();
    for (const R of this.rings) R.mesh.material = on ? (R.sorts[1] ??= R.other()) : R.sorts[0];
  }
  private rays?: Pass;
  /** For this picture: after the far shadows have been drawn, and before the grass is. */
  shine(r: THREE.WebGLRenderer, eye: THREE.Vector3) {
    if (!this.once) return;
    const p = (this.rays ??= new Pass(`uniform highp sampler2D picks, tufts; ${SUNLIT.code} layout(location = 0) out vec4 o0;
      void main(){ int i = int(texelFetch(picks, ivec2(gl_FragCoord.xy), 0).r + 0.5); vec4 t = texelFetch(tufts, ivec2(i % ${COLS}, i / ${COLS}), 0); o0 = vec4(sunlit(t.xyz), sunlit(t.xyz + vec3(0.0, 1.2 * t.w, 0.0))); }`, { ...SUNLIT.uniforms(), picks: { value: null }, tufts: { value: null } }, { glslVersion: THREE.GLSL3 }));
    const u = p.m.uniforms, to = r.getRenderTarget(), dirty = r.shadowMap.needsUpdate, clear = r.autoClear;
    r.shadowMap.needsUpdate = r.autoClear = false;
    u.sunEye.value.copy(eye);
    for (const R of this.rings) {
      const n = Math.ceil(R.g.instanceCount / COLS);
      if (!n) continue;
      (u.picks.value = R.picks), (u.tufts.value = R.to.textures[0]);
      R.sun.viewport.set(0, 0, COLS, n);
      p.run(r, R.sun);
    }
    r.setRenderTarget(to);
    (r.shadowMap.needsUpdate = dirty), (r.autoClear = clear);
  }
  /** Those nearest to us are drawn first, so that most of what they hide need not be lit: a third less to light, and the same picture. (Not yet: first what it is worth on the owner's phone, tester/thrift.js; so with `single`, and with `Posed.byPoint`.) */
  nearFirst = false;
  /** For whom they were last chosen. */
  private chose = { at: undefined as THREE.Vector3 | undefined, eye: undefined as THREE.PerspectiveCamera | undefined, from: new THREE.Vector3(), turn: new THREE.Quaternion(), lens: new THREE.Matrix4(), look: new THREE.Matrix4(), sees: new THREE.Frustum(), sides: new Float64Array(16) };
  /** How far off each of them is, in 255 steps. */
  private offs = new Uint8Array(0);
  /** Counts up whenever what is known of the tufts holds no more. */
  private epoch = 0;
  /** Where each tuft of a ring stands, and how tall: worked out by the card, for the tiles it has. */
  private stand(r: THREE.WebGLRenderer, R: Grass["rings"][number], noise: THREE.Texture) {
    const u = this.place.m.uniforms;
    u.tiles.value = R.tiles;
    u.ring.value.set(0, R.o.to * this.fine.value, R.o.size, 0);
    u.per.value = R.o.per;
    u.tallest.value = R.o.tall;
    u.rough.value = noise;
    this.place.run(r, R.to);
  }
  /** Choose them all once more. */
  anew() {
    for (const R of this.rings) R.anew = true;
  }
  /** The land has changed under it. */
  again() {
    this.leeAt.x = 1e9;
    this.epoch++;
    for (const R of this.rings) (R.last = ""), R.known.clear();
  }
}
function blades(o: Ring, seed: number) {
  const R = rng(seed + 1),
    g = new THREE.InstancedBufferGeometry(),
    blade: number[] = [],
    root: number[] = [],
    idx: number[] = [];
  for (let b = 0; b < o.blades; b++) {
    const r = Math.sqrt(R()) * o.wide,
      a = R() * 6.2832,
      id = R();
    for (let i = 0; i <= o.seg; i++)
      for (const side of i === o.seg ? [0] : [-1, 1]) {
        blade.push(side, i / o.seg, id);
        root.push(Math.cos(a) * r, Math.sin(a) * r, (b % 5) / 5);
      }
    const v = b * (2 * o.seg + 1);
    for (let i = 0; i < o.seg - 1; i++) idx.push(v + 2 * i, v + 2 * i + 1, v + 2 * i + 3, v + 2 * i, v + 2 * i + 3, v + 2 * i + 2);
    idx.push(v + 2 * o.seg - 2, v + 2 * o.seg - 1, v + 2 * o.seg);
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(root, 3));
  g.setAttribute("blade", new THREE.Float32BufferAttribute(blade, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(root.length).fill(1), 3));
  g.setIndex(idx);
  return g;
}
