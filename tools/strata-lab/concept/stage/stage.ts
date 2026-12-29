// The stage (README.md): one-off concept pictures. A scene is code: a ground, a sky, air, water,
// lamps, and things built or taken from the models. This draws it: sunlight with shadows, light
// through leaves, water that reflects, air that thickens with distance and toward the ground,
// shafts of light, a glow round bright things, and a grade.
import * as THREE from "three";
import type { MeshData } from "../models/types";
import { MODELS } from "../models/index";
import { Styler, twoTone, type Look } from "./looks";
import { AIR, GUST, HUES, SWAY, VN3, bend } from "./wind";
import { EYE, moves, type Live } from "./flow";
import { STORM, StormSky, type Storm } from "./storm";
import { BODY, BODYSHADE, VEIL, StormBody, type Body } from "./stormbody";

export type V3 = [number, number, number];
export interface Put {
  at?: V3;
  /** Degrees about y. */
  turn?: number;
  scale?: number | V3;
  /** Degrees about x and z. */
  lean?: [number, number];
  /** Multiplies its colours ("#rrggbb"). */
  tint?: string;
  /** Things with a tag are counted: the render prints how many pixels of each tag show. */
  tag?: string;
  /** False: casts no shadow (far things that would shade the whole stage). */
  shadow?: boolean;
  /** How much further than usual the wind bends it (1). */
  sway?: number;
  /** It is a tree: all of it sways from its foot (wind.ts, `leaning`), and its bark has ridges and moss (how much, 0 to 1). */
  tree?: { moss?: number };
}
/** Colours are sRGB everywhere: "#rrggbb", or three numbers 0 to 1. Metres; y up. */
export interface Stage {
  name: string;
  /** `fov` is vertical, in degrees. */
  camera: { at: V3; look: V3; fov: number; /** Nothing is nearer than this (m; 0.15). Larger, where far things have fine parts set close together (a window on its wall, 500 m off, flickers at 0.15). */ near?: number; /** Nothing farther than this is seen (m; 6000). */ far?: number };
  /** `az`: where the sun stands, degrees, 0 toward -z, 90 toward +x. `reach`: shadows are cast over a
   * square of twice this round `centre` (smaller is sharper). */
  sun: { az: number; el: number; color: string; power: number; reach: number; centre?: V3; disc?: number;
    /** Clouds that pass over: the sun comes through in patches about `size` metres across, over `cover` (0 to 1) less
     * of the land, going by at `speed` metres a second; within `clear` ([x, z, metres]) it mostly shines. */
    patches?: { size: number; cover: number; speed: number; clear?: V3; seed?: number };
    /** Sun let in through gaps in walls that are not built (a gorge's): it reaches only these places, up to 6, given where
     * they lie at height 0 (middle x and z, half sizes along and across, degrees turned, how soft the edge is in metres),
     * and slants up from there toward the sun. `rest`: how much gets in elsewhere (0).
     * `above`: between these two heights it is let in everywhere (the crowns of a wood are in the sun, its floor is not). */
    gates?: { at: [number, number, number, number, number, number][]; rest?: number; above?: [number, number] } };
  sky: { /** A thunderstorm that stands in the world and goes over it, with the clouds round it. */ body?: Body; top: string; low: string; glow?: string; glowPower?: number; clouds?: number; cloudColor?: string; cloudShade?: string; stars?: number; /** Heaped clouds standing on the horizon: how high they reach (0.5 is about 30 degrees). */ heaps?: number; /** Which stretch of heaps (any number). */ heapsAt?: number; /** A thunderstorm (storm.ts). */ storm?: Storm; /** Northern lights: how bright by the second, and their colours, low and high. */ aurora?: { power: number | ((t: number) => number); low?: string; high?: string }; /** The Milky Way: how bright (0; about 1). */ galaxy?: number };
  ambient: { sky: string; ground: string; power: number };
  /** `density` per metre at height `base`, falling by e every `fall` metres up; `glow`, its colour
   * toward the sun; `start`, metres of clear air before it; `shafts`, light it scatters (about 0.01);
   * `spread`, how much of that shows away from the sun (0.12); `focus`, how tightly `glow` keeps to the sun
   * (5); `skyAir`, metres of air before the sky (3000); `skyLit`, how much of the shafts shows on the sky (1). */
  air: { color: string; glow?: string; density: number; base?: number; fall?: number; start?: number; shafts?: number; spread?: number; focus?: number; skyAir?: number; skyLit?: number; /** How much of the air lies in front of the sky (1; less for a clear day). */ sky?: number };
  /** Soft light with no shadows, from the direction it comes from (like `sun`). */
  fills?: { az: number; el: number; color: string; power: number }[];
  /** Water wherever the ground is below `level`. */
  water?: { level: number; shallow: string; deep: string; ripple?: number; size?: number; /** Points along a side of the water's mesh (420). More, where many small waters have edges to be seen from far. */ mesh?: number; /** How far off (m) stands what the water shows. For waters at other levels than `level`, whose mirror is false otherwise; `level` is then the lowest of them. */ mirrors?: number; foam?: number; /** Whitecaps, 0 to 1. */ caps?: number; /** More than 1: a finer mesh near the camera, for a sea to the horizon (2 to 3). */ grade?: number; /** Its level by place, for water in steps (mirrors are true only at `level`). */ at?: (x: number, z: number) => number;
    /** It runs: metres a second along x and z, and how broken with foam it is at a place (0 to 1). */ river?: { v: [number, number]; white?: (x: number, z: number) => number };
    /** A pool or a lake is never quite still: how much the wind ruffles it (1: it follows the gusts), and how many rings spread on it (0 to 1). */ breeze?: number; rings?: number; /** Clear water that runs: how deep one sees into it (m; about where two thirds of the ground's light is lost), and how much of the net of light the sun throws on its ground shows (0 to 1). */ clear?: number; net?: number; /** Something heavy went into it: a swell runs out from there (up to 24; `hard`: 1 is a giant's foot). */ swells?: { at: [number, number]; t: number; hard: number }[] };
  ground: { /** How much grass far off lightens where a gust lays it over (0; about 0.5). */ sheen?: number;
    /** What is finer than the ground's mesh, in lines of shader: ripples in sand, cracks in ice. Each is given P (the place), D (metres from the camera), `vn` and `fbm`; `colour` changes c (linear), `bump` changes N (which way it
     * faces, in the world), `glow` adds to e (light of its own). `decl`: functions of its own. */
    paint?: { decl?: string; colour?: string; bump?: string; glow?: string; uniforms?: Record<string, { value: unknown }> }; y: (x: number, z: number) => number; colour: (x: number, z: number, y: number, slope: number) => V3 | string; far?: number; grain?: number;
    /** Where the land needs a finer mesh (cliffs far off): from, to, metres from the camera, and the step. */
    fine?: [number, number, number];
    /** Made farther round on both sides than the camera sees at the start (radians), for one that turns. */
    wide?: number;
    /** Rock in level beds wherever the ground is steep: their colours, and how thick each is (m). */
    beds?: { colours: string[]; thick: number; from?: number; /** How far off they still show (m). */ reach?: number; /** Rough rock: no even joints; beds that swell and pinch out, upright flutes, and dark streaks where water runs down. */ wild?: boolean } };
  /** `by`: where it is and how strong at `t` seconds (a fire flickers, a lantern is carried). */
  lamps?: { at: V3; color: string; power: number; reach?: number; by?: (t: number) => { at?: V3; power: number } }[];
  /** How far bright things glow (1 is usual) and how dark corners get (1 is usual). */
  bloom?: number;
  ao?: number;
  grade?: { /** How far the paint's colour wanders between warm and cool (1). */ hues?: number; exposure?: number; contrast?: number; saturation?: number; shadows?: string; lights?: string; vignette?: number };
  build: (s: Cast) => void;
  /** What moves: made again for every frame of a film, `t` seconds in (a still has it at 0). */
  moving?: (s: Cast, t: number) => void;
  /** What moves on the graphics card (flow.ts): made once. */
  flows?: (s: Cast) => Live[];
  /** Lightning: how bright it is at `t` seconds (0 none), and where it comes from. */
  flash?: { at: (t: number) => number; az: number; el: number; color: string; power: number; /** Where in the storm (km from the camera). */ inside?: (t: number) => V3 };
  /** A film of it: how long, where the camera is at `t` seconds, and how hard the wind blows (0 to 1). The
   * land is made for where the camera starts, so it may walk some metres, not leave. */
  film?: { secs: number; /** The light of the moment: how strong the sky's light is (1), how the eye adapts (1), and the colour of the air and of the sky (all as they are, if not said). */ light?: (t: number) => { /** How strong the sun is, of what it is (1). */ sun?: number; ambient?: number; exposure?: number; air?: string | V3; /** How thick the air is, for what it is (1). */ thick?: number; /** How much of the air lies before the sky (sky). */ veil?: number; top?: string | V3; low?: string | V3 }; /** Slow motion: what second it is for all that moves (not the camera), `t` seconds into the film. */ clock?: (t: number) => number; camera: (t: number) => { at: V3; look: V3 }; /** (Or by the second.) */ wind?: number | ((t: number) => number); /** Which way it blows (x, z; +x and a little +z if not given). */ blow?: [number, number] };
}

const deg = Math.PI / 180;
export const rgb = (c: V3 | string): V3 => (typeof c === "string" ? [parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255] : c);
const lin1 = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
export const lin = (c: V3 | string) => {
  const [r, g, b] = rgb(c);
  return new THREE.Color(lin1(r), lin1(g), lin1(b));
};

type Part = { pos: Float32Array; nor: Float32Array; col: Float32Array; open: Float32Array; wind: Float32Array; tree?: [number, number, number, number]; idx: Uint32Array };
/** A model with a stride (or a wingbeat: `phase`, 0 to 1) in the pose it has at any moment, on a curve through
 * the four nearest of `POSES` made once: making it anew for every frame takes longer than drawing the frame. */
const POSES = 16,
  poses = new Map<string, MeshData[]>();
export function posed(name: string, seed: number, params: Record<string, number | string>): MeshData | MeshData[] {
  const { phase, ...rest } = params,
    key = `${name}|${seed}|${JSON.stringify(rest)}`,
    at = (i: number) => {
      const j = ((i % POSES) + POSES) % POSES,
        k = `${key}|${j}`;
      let m = poses.get(k);
      if (!m) poses.set(k, (m = [MODELS[name](seed, { ...rest, phase: j / POSES })].flat().map((d) => ({ ...d, positions: Float32Array.from(d.positions), normals: d.normals && Float32Array.from(d.normals), colors: Float32Array.from(d.colors) }))));
      return m;
    },
    u = Number(phase) * POSES,
    i0 = Math.floor(u),
    f = u - i0;
  if (f < 1e-6) return at(i0);
  const m = [-1, 0, 1, 2].map((k) => at(i0 + k)),
    w = [f * (-0.5 + f * (1 - 0.5 * f)), 1 + f * f * (-2.5 + 1.5 * f), f * (0.5 + f * (2 - 1.5 * f)), f * f * (-0.5 + 0.5 * f)],
    curve = (of: (d: MeshData) => ArrayLike<number>, j: number) => {
      const [a, b, c, d] = m.map((x) => of(x[j])),
        o = new Float32Array(a.length);
      for (let i = 0; i < o.length; i++) o[i] = w[0] * a[i] + w[1] * b[i] + w[2] * c[i] + w[3] * d[i];
      return o;
    };
  // (a model whose number of points changes with its pose cannot be blended)
  if (m.some((x) => x.length !== m[1].length || x.some((d, j) => d.positions.length !== m[1][j].positions.length || !d.normals !== !m[1][j].normals))) return MODELS[name](seed, params);
  return m[1].map((d, j) => ({ ...d, positions: curve((x) => x.positions, j), normals: d.normals && curve((x) => x.normals!, j) }));
}
const KINDS = ["solid", "bark", "foliage", "emissive", "water", "pool", "beam"] as const;
/** What stands on the stage. Everything is copied in where it is put, so no two things need share a
 * shape: give each its own seed. */
export class Cast {
  parts = new Map<string, Part[]>();
  tris = 0;
  constructor(
    public stage: Stage,
    /** The ground's height. */
    public ground: (x: number, z: number) => number,
    /** For a film: strides are blended from poses made once. */
    private film = false,
  ) {}
  /** Distance from the camera (for choosing detail). */
  dist(x: number, z: number, y = this.ground(x, z)) {
    const c = this.stage.camera.at;
    return Math.hypot(x - c[0], y - c[1], z - c[2]);
  }
  /** One of the artist's models (../models/README.md), stood on the ground unless `at` has its own y. */
  model(name: string, seed: number, params: Record<string, number | string>, p: Omit<Put, "at"> & { x: number; z: number; y?: number }) {
    if (!MODELS[name]) throw new Error(`no model "${name}"`);
    this.add(this.film && params.phase !== undefined ? posed(name, seed, params) : MODELS[name](seed, params), { ...p, at: [p.x, p.y ?? this.ground(p.x, p.z), p.z] });
  }
  add(data: MeshData | MeshData[], p: Put = {}) {
    const m = new THREE.Matrix4(),
      sc = p.scale ?? 1,
      s = typeof sc === "number" ? ([sc, sc, sc] as V3) : sc,
      e = new THREE.Euler((p.lean?.[0] ?? 0) * deg, (p.turn ?? 0) * deg, (p.lean?.[1] ?? 0) * deg, "YXZ");
    m.compose(new THREE.Vector3(...(p.at ?? [0, 0, 0])), new THREE.Quaternion().setFromEuler(e), new THREE.Vector3(...s));
    const nm = new THREE.Matrix3().getNormalMatrix(m).elements,
      e4 = m.elements,
      t = rgb(p.tint ?? "#ffffff");
    // (a tree's height, in whole metres: how mossy it is goes along as the part after the point)
    let high = 0;
    if (p.tree) for (const d of Array.isArray(data) ? data : [data]) for (let i = 1; i < d.positions.length; i += 3) high = Math.max(high, Math.ceil(d.positions[i] * s[1]));
    for (const d of Array.isArray(data) ? data : [data]) {
      const n = d.positions.length / 3;
      if (!n) continue;
      const pos = new Float32Array(n * 3),
        nor = new Float32Array(n * 3),
        col = new Float32Array(n * 3),
        src = d.positions,
        dn = d.normals,
        o = d.open,
        wind = new Float32Array(n);
      if (d.wind) {
        // a tall tree's top swings a third of a metre, a pot plant's leaf a centimetre or two
        let lo = Infinity,
          hi = -Infinity;
        for (let i = 1; i < n * 3; i += 3) (lo = Math.min(lo, d.positions[i])), (hi = Math.max(hi, d.positions[i]));
        const metres = Math.min(0.35, 0.045 * (hi - lo) * s[1]) * (p.sway ?? 1);
        for (let i = 0; i < n; i++) wind[i] = d.wind[i] * metres;
      }
      for (let i = 0; i < n * 3; i += 3) {
        const x = src[i],
          y = src[i + 1],
          z = src[i + 2];
        pos[i] = e4[0] * x + e4[4] * y + e4[8] * z + e4[12];
        pos[i + 1] = e4[1] * x + e4[5] * y + e4[9] * z + e4[13];
        pos[i + 2] = e4[2] * x + e4[6] * y + e4[10] * z + e4[14];
        if (dn) {
          const a = dn[i],
            b = dn[i + 1],
            c = dn[i + 2],
            nx = nm[0] * a + nm[3] * b + nm[6] * c,
            ny = nm[1] * a + nm[4] * b + nm[7] * c,
            nz = nm[2] * a + nm[5] * b + nm[8] * c,
            l = Math.hypot(nx, ny, nz) || 1;
          nor[i] = nx / l;
          nor[i + 1] = ny / l;
          nor[i + 2] = nz / l;
        }
        for (let k = 0; k < 3; k++) col[i + k] = lin1(Math.min(1, d.colors[i + k] * t[k]));
      }
      let idx: Uint32Array<ArrayBuffer> = d.indices ? Uint32Array.from(d.indices) : Uint32Array.from({ length: n }, (_, i) => i);
      if (!dn) {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        g.setIndex(new THREE.BufferAttribute(idx, 1));
        g.computeVertexNormals();
        nor.set(g.getAttribute("normal").array as Float32Array);
        idx = Uint32Array.from(g.index!.array);
      }
      const key = `${d.kind ?? "solid"}|${p.tag ?? ""}|${p.shadow === false ? "n" : ""}`;
      let list = this.parts.get(key);
      if (!list) this.parts.set(key, (list = []));
      list.push({ pos, nor, col, open: o ? Float32Array.from(o) : new Float32Array(n).fill(1), wind, idx, tree: high ? [e4[12], e4[14], high + 0.45 * Math.min(0.99, Math.max(0, p.tree?.moss ?? 0.5)), e4[13]] : undefined });
      this.tris += idx.length / 3;
    }
  }
}
function merged(parts: Part[]) {
  let nv = 0,
    ni = 0;
  for (const p of parts) (nv += p.pos.length / 3), (ni += p.idx.length);
  const pos = new Float32Array(nv * 3),
    nor = new Float32Array(nv * 3),
    col = new Float32Array(nv * 3),
    open = new Float32Array(nv),
    wind = new Float32Array(nv),
    tree = parts.some((p) => p.tree) ? new Float32Array(nv * 4) : undefined,
    idx = new Uint32Array(ni);
  let v = 0,
    i = 0;
  for (const p of parts) {
    pos.set(p.pos, v * 3);
    nor.set(p.nor, v * 3);
    col.set(p.col, v * 3);
    open.set(p.open, v);
    wind.set(p.wind, v);
    if (tree && p.tree) for (let k = 0; k < p.wind.length; k++) tree.set(p.tree, (v + k) * 4);
    for (let k = 0; k < p.idx.length; k++) idx[i + k] = p.idx[k] + v;
    v += p.pos.length / 3;
    i += p.idx.length;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setAttribute("open", new THREE.BufferAttribute(open, 1));
  g.setAttribute("wind", new THREE.BufferAttribute(wind, 1));
  if (tree) g.setAttribute("tree", new THREE.BufferAttribute(tree, 4));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

const swap = (src: string, a: string, b: string) => {
  if (!src.includes(a)) throw new Error(`three's shader has no "${a.slice(0, 50)}"`);
  return src.replace(a, b);
};
const NOISE = `
float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= 0.5; } return s; }
`;
/** Sun through passing clouds, on any of three's Lambert materials (`sun.patches`). */
function none3() { const t = new THREE.Data3DTexture(new Uint8Array([0, 255, 255, 0]), 1, 1, 1); t.needsUpdate = true; return t; }
const SKYLIGHT = { clouds: { value: new THREE.Vector4() }, clear: { value: new THREE.Vector4() }, bodyT: { value: none3() as THREE.Texture }, bodyF: { value: new THREE.Vector4() }, bodyLo: { value: new THREE.Vector3() }, bodyBig: { value: new THREE.Vector3(1, 1, 1) }, bodySun: { value: new THREE.Vector3(0, 1, 0) }, bodyLeak: { value: new THREE.Vector2() } };
/** The gaps the sun comes in by (`sun.gates`). */
const GATES = { gateA: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, gateB: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, gateN: { value: 0 }, gateRest: { value: 0 }, gateTop: { value: new THREE.Vector2(1e5, 2e5) }, gateSun: { value: new THREE.Vector2() } };
export const GATE = `uniform vec4 gateA[6], gateB[6]; uniform int gateN; uniform float gateRest; uniform vec2 gateSun, gateTop;
float gateAt(vec3 p){ if (gateN == 0) return 1.0; vec2 q = p.xz - gateSun * p.y; q += 0.9 * vec2(sin(q.y * 0.9 + 0.6 * q.x), sin(q.x * 0.7 - 0.4 * q.y)) + 0.35 * vec2(sin(q.y * 2.7), sin(q.x * 3.1)); float m = 0.0;
  for (int i = 0; i < gateN; i++) { vec2 d = q - gateA[i].xy; d = abs(vec2(d.x * gateB[i].x + d.y * gateB[i].y, d.y * gateB[i].x - d.x * gateB[i].y)) - gateA[i].zw; m = max(m, 1.0 - smoothstep(-gateB[i].z, gateB[i].z, max(d.x, d.y))); }
  return mix(gateRest, 1.0, max(m, smoothstep(gateTop.x, gateTop.y, p.y))); }`;
const PATCH = `uniform vec4 clouds, clear; ${GATE} ${BODYSHADE}
float sunAt(vec2 p){ if (clouds.x <= 0.0) return 1.0; vec2 q = (p - blow * windT * clouds.z) / clouds.x; float c = 0.64 * vn3(vec3(q, clouds.w)) + 0.36 * vn3(vec3(q * 2.3 + 7.0, clouds.w + 4.0 + windT * 0.02));
  c += clear.w * exp(-dot(p - clear.xy, p - clear.xy) / (clear.z * clear.z)); return mix(0.05, 1.0, smoothstep(clouds.y - 0.07, clouds.y + 0.09, c)); }`;
export function lit<M extends THREE.Material>(m: M): M {
  const was = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r);
    Object.assign(sh.uniforms, AIR, SKYLIGHT, GATES);
    const sun = "directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]";
    sh.fragmentShader = swap(swap(sh.fragmentShader, "#define LAMBERT", `#define LAMBERT\n${sh.fragmentShader.includes("float gustAt") ? "" : GUST}\n${PATCH}`), "#include <lights_fragment_begin>", swap(THREE.ShaderChunk.lights_fragment_begin, sun, `{ vec3 sunP = cameraPosition - transpose( mat3( viewMatrix ) ) * vViewPosition; directLight.color *= sunAt( sunP.xz ) * gateAt( sunP ) * throughBody( sunP ); }\n\t\t${sun}`));
  };
  return m;
}
/** Leaves: lit by the normals the model gives on both faces, soft round the edge of the light, bright
 * when the sun is behind them; less of the sky's light deep in a crown (`open`). */
export function leafMaterial(open?: string) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    let f = sh.fragmentShader;
    f = swap(f, "#include <normal_fragment_begin>", swap(THREE.ShaderChunk.normal_fragment_begin, "gl_FrontFacing ? 1.0 : - 1.0", "1.0"));
    f = swap(
      f,
      "#include <lights_lambert_pars_fragment>",
      swap(
        THREE.ShaderChunk.lights_lambert_pars_fragment,
        "float dotNL = saturate( dot( geometryNormal, directLight.direction ) );",
        `float rawNL = dot( geometryNormal, directLight.direction );
         float thru = pow( saturate( dot( geometryViewDir, -directLight.direction ) ), 3.0 );
         float dotNL = saturate( rawNL * 0.85 + 0.15 ) + 0.28 * saturate( - rawNL ) + 0.55 * thru * vOpen;`,
      ),
    );
    f = swap(f, "#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= mix(0.3, 1.0, vOpen);");
    sh.fragmentShader = "varying float vOpen;\n" + f;
    sh.vertexShader = `${open ? "" : "attribute float open;"} varying float vOpen;\n` + swap(sh.vertexShader, "#include <project_vertex>", `#include <project_vertex>\nvOpen = ${open ?? "open"};`);
  };
  return m;
}
/** Bark: the model's own colour, and on a tree (`Put.tree`) ridges that run up it, lichen, and moss at its foot and on what faces up. */
function barkMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = "varying vec3 vBark, vBarkN; varying vec4 vTree;\n" + swap(sh.vertexShader, "#include <begin_vertex>", "#include <begin_vertex>\nvBark = position; vBarkN = normal; vTree = tree;");
    sh.fragmentShader = "varying vec3 vBark, vBarkN; varying vec4 vTree;\n" + swap(sh.fragmentShader, "#include <color_fragment>", `#include <color_fragment>
      if (vTree.z > 0.0) { vec3 q = vBark, n = normalize(vBarkN); float h = q.y - vTree.w, moss = fract(vTree.z) / 0.45, wob = 1.2 * vn3(vec3(q.xz * 1.3, q.y * 0.7));
        float ridge = abs(vn3(vec3(q.xz * 7.0 + wob, q.y * 0.9)) - 0.5) * 2.0, fine = abs(vn3(vec3(q.xz * 17.0 + wob, q.y * 2.3 + 5.0)) - 0.5) * 2.0, patch1 = vn3(q * vec3(1.7, 0.8, 1.7) + 9.0);
        diffuseColor.rgb *= mix(0.22, 1.35, smoothstep(0.05, 0.42, 0.65 * ridge + 0.35 * fine)) * (0.8 + 0.4 * patch1);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.39, 0.33), 0.5 * smoothstep(0.66, 0.78, vn3(q * vec3(3.1, 2.2, 3.1) + 21.0)));
        float green = moss * smoothstep(0.35, 0.75, 0.62 * exp(-max(h, 0.0) / 1.9) + 0.5 * max(n.y, 0.0) + 0.35 * max(0.0, -n.z) + 0.55 * (vn3(q * vec3(2.3, 1.6, 2.3) + 3.0) - 0.4));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.105, 0.155, 0.045) * (0.6 + 0.9 * vn3(q * 9.0)), 0.88 * green); }`);
  };
  return m;
}
const painted = (f: string, p?: Stage["ground"]["paint"]) => {
  if (p?.bump) f = swap(f, "#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n{ vec3 P = vP, N = normalize(vN); float D = distance(vP, eyeW); ${p.bump} normal = normalize(mat3(viewMatrix) * N); }`);
  if (p?.glow) f = swap(f, "#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n{ vec3 P = vP, N = normalize(vN), e = vec3(0.0); float D = distance(vP, eyeW); ${p.glow} totalEmissiveRadiance += e; }`);
  return f;
};
/** The ground, with grain finer than its vertices. */
function groundMaterial(grain: number, eye: V3, beds?: Stage["ground"]["beds"], sheen = 0, paint?: Stage["ground"]["paint"]) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.eyeW = { value: new THREE.Vector3(...eye) };
    sh.vertexShader = "varying vec3 vP, vN;\n" + swap(sh.vertexShader, "#include <begin_vertex>", "#include <begin_vertex>\nvP = position; vN = normal;");
    if (paint?.uniforms) Object.assign(sh.uniforms, paint.uniforms);
    if (beds) sh.uniforms.bedC = { value: beds.colours.map((c) => lin(c)) };
    sh.fragmentShader =
      `varying vec3 vP, vN; uniform vec3 eyeW; ${sheen ? GUST : ""} ${beds ? `uniform vec3 bedC[${beds.colours.length}];` : ""}\n${NOISE}\n${paint?.decl ?? ""}\n` +
      swap(
        painted(sh.fragmentShader, paint),
        "#include <color_fragment>",
        `#include <color_fragment>
        float steep = 1.0 - normalize(vN).y;
        ${
          beds
            ? `{ float along = vP.x * 0.7 + vP.z * 0.7, side = smoothstep(${(beds.from ?? 0.22).toFixed(3)}, ${((beds.from ?? 0.22) + 0.16).toFixed(3)}, steep + 0.12 * (vn(vP.xz * 0.9) - 0.5));
          ${beds.wild ? `float al = dot(vP.xz, normalize(vec2(-vN.z, vN.x) + 1e-4)); vec2 fl = vec2(vP.x * 0.9 + vP.z * 0.9, vP.x * 0.9 - vP.z * 0.9);
          float big = fbm(vec2(along * 0.045, vP.y * 0.05) + 3.0), yw = vP.y / ${beds.thick.toFixed(3)} + 1.5 * big + 0.35 * vn(vec2(along * 0.22, vP.y * 0.3)) + 200.0, bw = floor(yw), fw = fract(yw);
          vec3 lo = bedC[int(mod(bw * 7.0 + floor(h21(vec2(bw, 3.0)) * 5.0), ${beds.colours.length.toFixed(1)}))], hi = bedC[int(mod((bw + 1.0) * 7.0 + floor(h21(vec2(bw + 1.0, 3.0)) * 5.0), ${beds.colours.length.toFixed(1)}))];
          vec3 wild = mix(lo, hi, smoothstep(0.55, 1.0, fw)) * (0.8 + 0.42 * fbm(vec2(along * 0.35, vP.y * 0.22) + 9.0));
          float crack = smoothstep(0.62, 0.8, vn(vec2(along * 0.13 + 2.0, vP.y * 0.03 + bw))) * smoothstep(0.86, 0.98, fw); wild *= 1.0 - 0.6 * crack; wild *= 1.0 - 0.42 * smoothstep(0.9, 0.985, fw) * smoothstep(0.25, 0.6, vn(vec2(along * 0.07, bw * 3.1)));
          float flute = vn(vec2(along * 0.55, vP.y * 0.05 + 4.0)) * 0.6 + 0.4 * vn(vec2(along * 1.5, vP.y * 0.09)); wild *= 0.82 + 0.36 * flute;
          float run1 = smoothstep(0.56, 0.78, vn(vec2(along * 0.3 + 0.12 * sin(vP.y * 0.4), vP.y * 0.018 + 11.0))) * smoothstep(0.35, 0.7, vn(vec2(along * 1.1, vP.y * 0.03 + 5.0))); wild *= mix(vec3(1.0), vec3(0.48, 0.5, 0.53), 0.75 * run1);` : ""}
          float yy = vP.y / ${beds.thick.toFixed(3)} + 1.3 * vn(vec2(along * 0.09, vP.y * 0.08)) + 0.25 * vn(vec2(along * 0.6, vP.y * 0.7)) + 200.0, bi = floor(yy), bf = fract(yy);
          int k = int(mod(bi * 7.0 + floor(h21(vec2(bi, 3.0)) * 5.0), ${beds.colours.length.toFixed(1)}));
          vec3 rock = bedC[k] * (0.82 + 0.36 * vn(vec2(along * 1.7, vP.y * 5.0))) * (1.0 - 0.45 * smoothstep(0.82, 1.0, bf)) * (1.0 - 0.3 * step(0.86, vn(vec2(along * 1.1 + bi * 5.0, bi))));
          ${beds.wild ? "rock = wild;" : ""}
          diffuseColor.rgb = mix(diffuseColor.rgb, rock, side * (1.0 - smoothstep(${(beds.reach ?? 220).toFixed(1)}, ${((beds.reach ?? 220) * 1.9).toFixed(1)}, distance(vP, eyeW)))); }`
            : ""
        }
        { float d = distance(vP, eyeW); vec2 q = mat2(0.8, 0.6, -0.6, 0.8) * vP.xz;
          float near = 1.0 - smoothstep(20.0, 160.0, d), fine = 1.0 - smoothstep(5.0, 30.0, d);
          near *= 1.0 - smoothstep(0.2, 0.5, steep); fine *= 1.0 - smoothstep(0.2, 0.5, steep);
          float v = 1.0 + ${grain.toFixed(3)} * (near * ((vn(q * 1.3) - 0.5) * 0.5 + (vn(q * 4.7 + 9.0) - 0.5) * 0.4) + fine * ((vn(q * 13.0 + 3.0) - 0.5) * 0.45 + (vn(q * 37.0 + 17.0) - 0.5) * 0.45));
          diffuseColor.rgb *= max(v, 0.15);
          ${sheen ? `diffuseColor.rgb *= 1.0 + ${sheen.toFixed(3)} * (gustAt(vP.xz, windT) - 0.45 * gust) * smoothstep(6.0, 45.0, d) * (1.0 - smoothstep(0.25, 0.5, steep));` : ""} }
        ${paint?.colour ? `{ vec3 P = vP, N = normalize(vN), c = diffuseColor.rgb; float D = distance(vP, eyeW); ${paint.colour} diffuseColor.rgb = max(c, vec3(0.0)); }` : ""}`,
      );
  };
  return m;
}
/** The ground mesh: rings round the camera's foot, closer together near it. */
function groundMesh(s: Stage, w: number, h: number) {
  const { at, look, fov } = s.camera,
    yaw = Math.atan2(look[0] - at[0], look[2] - at[2]),
    half = Math.min(Math.PI, Math.atan(Math.tan((fov * deg) / 2) * (w / h)) + 0.35 + (s.ground.wide ?? 0)),
    far = s.ground.far ?? 900,
    cols = 760,
    r0 = 0.6,
    radii = [r0],
    grow = (far / r0) ** (1 / 519) - 1;
  while (radii[radii.length - 1] < far) {
    const r = radii[radii.length - 1],
      f = s.ground.fine;
    radii.push(r + (f && r > f[0] && r < f[1] ? Math.min(r * grow, f[2]) : r * grow));
  }
  const rows = radii.length,
    pos = new Float32Array(rows * cols * 3),
    col = new Float32Array(rows * cols * 3),
    idx: number[] = [];
  for (let j = 0; j < rows; j++) {
    const r = radii[j];
    for (let i = 0; i < cols; i++) {
      const a = yaw - half + (2 * half * i) / (cols - 1),
        x = at[0] + Math.sin(a) * r - Math.sin(yaw) * 2,
        z = at[2] + Math.cos(a) * r - Math.cos(yaw) * 2,
        y = s.ground.y(x, z),
        e = Math.max(0.25, r * 0.01),
        slope = Math.hypot(s.ground.y(x + e, z) - s.ground.y(x - e, z), s.ground.y(x, z + e) - s.ground.y(x, z - e)) / (2 * e),
        c = rgb(s.ground.colour(x, z, y, slope)),
        k = (j * cols + i) * 3;
      pos.set([x, y, z], k);
      col.set([lin1(c[0]), lin1(c[1]), lin1(c[2])], k);
      if (i && j) {
        const p = j * cols + i;
        idx.push(p - cols - 1, p - cols, p - 1, p - cols, p, p - 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // (Seen from above, whichever way the rings came out.)
  const n = g.getAttribute("normal") as THREE.BufferAttribute;
  if (n.getY(Math.floor(rows / 2) * cols + 5) < 0) {
    for (let k = 0; k < idx.length; k += 3) [idx[k], idx[k + 1]] = [idx[k + 1], idx[k]];
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  return g;
}
const NORTH = { auP: { value: 0 } };
/** Northern lights: curtains that hang along winding bands high over the land, brightest at their lower edge, in rays that run
 * along them. Looked at in layers, from the lower edge up. */
const AURORA = `uniform float auP, windT; uniform vec3 auL, auH;
vec3 aurora(vec3 r){ if (auP <= 0.0 || r.y < 0.02) return vec3(0.0); vec3 sum = vec3(0.0); float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  for (int i = 0; i < 30; i++) { float a = (float(i) + jit) / 30.0; vec2 p = r.xz / (r.y + 0.07) * (1.0 + 0.95 * a);
    float w = 1.15 * vn(p * 0.33 + vec2(windT * 0.05, 3.0)) + 0.42 * vn(p * 0.95 + vec2(4.0, windT * 0.09)), g = p.y * 0.42 + 0.13 * p.x + w * 1.5 + windT * 0.012 + 0.3, n = floor(g), d = abs(fract(g) - 0.5) * 2.0;
    float band = (1.0 - smoothstep(0.0, 0.1, d)) + 0.16 * (1.0 - smoothstep(0.0, 0.42, d)), along = p.x + 1.6 * w, rays = 0.1 + 1.9 * pow(vn(vec2(along * 6.5 + n * 9.0, windT * 0.35)), 2.2) * (0.35 + 1.3 * vn(vec2(along * 21.0, windT * 0.6 + n))), here = smoothstep(0.28, 0.66, vn(vec2(p.x * 0.3 + n * 5.3, windT * 0.07 + n)));
    sum += band * rays * here * smoothstep(0.0, 0.07, a) * exp(-a * 3.0) * mix(auL, auH, smoothstep(0.04, 0.62, a)); }
  sum *= auP * 0.42 * smoothstep(0.02, 0.2, r.y); return sum / (1.0 + 0.55 * max(sum.r, max(sum.g, sum.b))); }`;
function skyMaterial(s: Stage, sunDir: THREE.Vector3, storm?: StormSky, body?: StormBody) {
  const k = s.sky;
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: lin(k.top) }, low: { value: lin(k.low) }, glow: { value: lin(k.glow ?? k.low) }, gp: { value: k.glowPower ?? 1 },
      sd: { value: sunDir }, cl: { value: k.clouds ?? 0 }, cc: { value: lin(k.cloudColor ?? "#ffffff") }, cs: { value: lin(k.cloudShade ?? k.low) },
      hp: { value: k.heaps ?? 0 }, ha: { value: k.heapsAt ?? 11 }, st: { value: k.stars ?? 0 }, gal: { value: k.galaxy ?? 0 }, disc: { value: s.sun.disc ?? 0 }, dc: { value: lin(s.sun.color) },
      ...storm?.uniforms, ...body?.uniforms,
      ...(k.aurora ? { ...NORTH, windT: AIR.windT, auL: { value: lin(k.aurora.low ?? "#4fe8a0") }, auH: { value: lin(k.aurora.high ?? "#8a5ae0") } } : {}),
    },
    vertexShader: "varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }",
    fragmentShader: `varying vec3 d; uniform vec3 top, low, glow, sd, cc, cs, dc; uniform float gp, cl, st, gal, disc, hp, ha; ${NOISE} ${storm ? STORM : ""} ${body ? BODY : ""} ${k.aurora ? AURORA : ""}
      float puff(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { vec2 g = floor(p), f = p - g; float m = 1.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)); vec2 c = o + 0.15 + 0.7 * vec2(h21(g + o), h21(g + o + 37.0)) - f; m = min(m, dot(c, c)); } s += a * (1.0 - m); p = mat2(1.7, 1.1, -1.1, 1.7) * p + 4.1; a *= 0.47; } return s; }
      float heap(vec2 p){ float h = hp * (0.12 + 1.5 * smoothstep(0.42, 0.78, fbm(vec2(p.x * 1.9 + ha, 3.7)))); float u = p.y / h; return (1.0 - u * u) * 0.55 + 0.75 * (puff(vec2(p.x * 7.0, p.y * 9.0)) - 0.78) - 0.1; }
      void main(){ vec3 r = normalize(d); float y = max(r.y, 0.0), mu = max(dot(r, sd), 0.0);
        vec3 c = mix(low, top, pow(smoothstep(0.0, 0.75, y), 0.7));
        c += glow * gp * (0.55 * pow(mu, 6.0) + 0.7 * pow(mu, 40.0)) * (1.0 - 0.5 * y);
        if (st > 0.0) { vec2 q = vec2(atan(r.x, r.z) * 90.0, r.y * 120.0); float h = h21(floor(q)); vec2 f = fract(q) - 0.5; c += st * step(0.985, h) * smoothstep(0.22, 0.0, length(f)) * smoothstep(0.05, 0.4, y) * vec3(0.9, 0.95, 1.0); }
        if (gal > 0.0) { // a band across the sky, thicker toward one end, with dark lanes in it and stars thick along it
          vec3 pole = vec3(0.807, 0.489, 0.331); float off = dot(r, pole), lane = fbm(r.xy * 4.2 + r.z * 2.0), wide = 0.1 + 0.06 * fbm(r.xz * 2.0 + 5.0), o1 = (off + 0.05 * (lane - 0.5)) / wide, b = exp(-o1 * o1), rift = smoothstep(0.42, 0.66, fbm(r.xy * 7.0 + r.z * 3.0 + 9.0)) * exp(-off * off / 0.0056);
          c += gal * smoothstep(0.03, 0.3, y) * b * (0.15 + 1.7 * lane * lane) * (1.0 - 0.85 * rift) * mix(vec3(0.045, 0.06, 0.13), vec3(0.15, 0.125, 0.16), lane);
          vec2 q = vec2(atan(r.x, r.z) * 150.0, r.y * 190.0); float h = h21(floor(q) + 3.0); vec2 f = fract(q) - 0.5 - 0.3 * (vec2(h21(floor(q) + 9.0), h21(floor(q) + 17.0)) - 0.5); c += gal * step(0.955 - 0.05 * b, h) * smoothstep(0.24, 0.0, length(f)) * smoothstep(0.04, 0.3, y) * (0.25 + 0.75 * b) * 0.55 * vec3(0.95, 0.95, 1.0); }
        if (cl > 0.0) { vec2 q = r.xz / (r.y + 0.12); float n = fbm(q * 0.9 + 3.0), m = fbm(q * 0.9 + 3.0 + sd.xz * 0.12);
          float a = smoothstep(1.0 - cl, 1.0 - cl + 0.28, n) * smoothstep(0.0, 0.14, r.y);
          c = mix(c, mix(cs, cc, clamp(0.5 + 3.0 * (n - m) + 0.4 * pow(mu, 4.0), 0.0, 1.0)), a * 0.9); }
        if (hp > 0.0 && r.y < hp * 1.9) { vec2 p = vec2(atan(r.x, -r.z), r.y), sp = normalize(vec2(sin(atan(sd.x, -sd.z) - p.x) * 1.2, sd.y - p.y + 0.15));
          float d0 = heap(p), a = smoothstep(0.0, 0.07, d0) * smoothstep(0.015, 0.05, r.y + 0.02 * fbm(p * 9.0));
          if (a > 0.0) { float lit = clamp(0.44 + 3.2 * (d0 - heap(p + sp * 0.022)) + 1.8 * (d0 - heap(p + sp * 0.07)), 0.0, 1.0);
            vec3 k = mix(cs, cc * 1.05, lit); k = mix(k, low, 0.55 * smoothstep(0.22, 0.0, r.y)); c = mix(c, k, a * 0.96); } }
        if (disc > 0.0) c += dc * 6.0 * smoothstep(cos(disc * 1.15 * 0.01745), cos(disc * 0.01745), dot(r, sd));
        ${storm ? "c = stormy(r, c);" : ""} ${body ? "c = bodied(r, c);" : ""}
        ${k.aurora ? "c += aurora(r);" : ""}
        gl_FragColor = vec4(c, 1.0); }`,
  });
}
function waterMesh(s: Stage, refl: THREE.Texture, reflM: THREE.Matrix4, sunDir: THREE.Vector3) {
  const wa = s.water!,
    size = wa.size ?? 260,
    n = wa.mesh ?? 420,
    { at, look } = s.camera,
    f = new THREE.Vector2(look[0] - at[0], look[2] - at[2]).normalize(),
    cx = at[0] + f.x * size * 0.42,
    cz = at[2] + f.y * size * 0.42,
    gr = wa.grade ?? 1,
    mx = at[0] + f.x * 30,
    mz = at[2] + f.y * 30,
    step = (i: number) => {
      const u = (i / (n - 1)) * 2 - 1;
      return Math.sign(u) * Math.abs(u) ** gr * size * 0.5;
    },
    pos: number[] = [],
    dep: number[] = [],
    white: number[] = [],
    idx: number[] = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = gr > 1 ? mx + step(i) : cx + (i / (n - 1) - 0.5) * size,
        z = gr > 1 ? mz + step(j) : cz + (j / (n - 1) - 0.5) * size;
      const lv = wa.at?.(x, z) ?? wa.level;
      pos.push(x, lv, z);
      dep.push(lv - s.ground.y(x, z));
      white.push(wa.river?.white?.(x, z) ?? 0);
    }
  for (let j = 1; j < n; j++)
    for (let i = 1; i < n; i++) {
      const p = j * n + i,
        q = [p, p - 1, p - n, p - n - 1];
      if (q.every((k) => dep[k] < -0.05) || Math.abs(pos[p * 3 + 1] - pos[(p - n - 1) * 3 + 1]) > 0.4 || Math.abs(pos[(p - 1) * 3 + 1] - pos[(p - n) * 3 + 1]) > 0.4) continue;
      idx.push(p - n - 1, p - 1, p - n, p - n, p - 1, p);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("dep", new THREE.Float32BufferAttribute(dep, 1));
  g.setAttribute("white", new THREE.Float32BufferAttribute(white, 1));
  g.setIndex(idx);
  const amb = lin(s.ambient.sky).multiplyScalar(s.ambient.power).add(lin(s.sun.color).multiplyScalar(s.sun.power * Math.sin(s.sun.el * deg) * 0.6)).multiplyScalar(1 / Math.PI);
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    side: THREE.DoubleSide,
    uniforms: { refl: { value: refl }, rm: { value: reflM }, sh: { value: lin(wa.shallow).multiply(amb) }, de: { value: lin(wa.deep).multiply(amb) }, caps: { value: wa.caps ?? 0 }, rip: { value: wa.ripple ?? 0.4 }, eye: { value: new THREE.Vector3(...at) }, sd: { value: sunDir }, sc: { value: lin(s.sun.color) }, foam: { value: wa.foam ?? 0.5 }, fc: { value: new THREE.Color(1, 1, 1).multiply(amb) } },
    vertexShader: "attribute float dep; varying float vd; varying vec3 vP; void main(){ vd = dep; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D refl; uniform mat4 rm; uniform vec3 sh, de, eye, sd, sc, fc; uniform float rip, foam, caps; varying float vd; varying vec3 vP; ${NOISE}
      void main(){ if (vd < 0.0) discard; vec3 v = vP - eye; float L = length(v); v /= L;
        float fade = 1.0 / (1.0 + L * 0.03);
        vec2 q = vP.xz; vec2 g = vec2(vn(q * vec2(1.1, 2.6)) - 0.5 + 0.5 * (vn(q * vec2(3.7, 7.1) + 5.0) - 0.5), vn(q * vec2(1.3, 2.4) + 40.0) - 0.5 + 0.5 * (vn(q * vec2(3.1, 6.7) + 25.0) - 0.5)) * rip;
        vec4 p = rm * vec4(vP, 1.0); vec2 uv = p.xy / p.w * 0.5 + 0.5 + g * vec2(0.03, 0.07) * (0.4 + fade);
        vec3 R = texture2D(refl, clamp(uv, 0.001, 0.999)).rgb; float fr = 0.12 + 0.88 * pow(1.0 - max(-v.y, 0.0), 3.0);
        vec3 body = mix(sh, de, smoothstep(0.0, 1.6, vd));
        vec3 n = normalize(vec3(g.x * 0.5, 1.0, g.y * 0.5)); float spec = pow(max(dot(reflect(v, n), sd), 0.0), 240.0);
        vec3 c = mix(body, R, fr) + sc * spec * 3.0;
        float edge = smoothstep(0.10, 0.02, vd + 0.05 * (vn(q * 6.0) - 0.5)); c = mix(c, fc, edge * foam);
        if (caps > 0.0) { vec2 w = vec2(q.x * 0.55 + q.y * 0.83, q.x * 0.83 - q.y * 0.55); float k = smoothstep(0.8 - 0.12 * caps, 0.86, vn(w * vec2(0.5, 0.17)) * 0.6 + 0.4 * vn(w * vec2(1.3, 0.5) + 9.0)) * smoothstep(0.42, 0.62, vn(w * vec2(5.0, 2.2))); c = mix(c, fc, k * 0.85 * smoothstep(0.8, 2.5, vd) * smoothstep(22.0, 60.0, L)); }
        gl_FragColor = vec4(c, clamp(max(smoothstep(0.0, 0.5, vd) * 0.6 + 0.4, fr), 0.0, 1.0)); }`,
  });
  const alive = !!(wa.river || wa.breeze || wa.rings || wa.swells);
  if (alive) running(m, s, wa.river?.v ?? [0, 0]);
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  // (the water on the picture is not the water that was there a frame ago: brushes and steadying go along with it)
  if (wa.river && Math.hypot(...wa.river.v) > 0.2) mesh.userData.moves = moves(`${GUST} void at(bool was, out vec3 p, out vec3 a){ vec3 v = vec3(${wa.river.v[0].toFixed(3)}, 0.0, ${wa.river.v[1].toFixed(3)}); a = position - v * windT; p = was ? position - v * (windT - wasT) : position; }`, AIR);
  return mesh;
}
/** Water that runs: its waves and foam go with it, the sun that reaches it lights it. */
function running(m: THREE.ShaderMaterial, s: Stage, v: [number, number]) {
  const sp = Math.hypot(...v) || 1,
    amb = lin(s.ambient.sky).multiplyScalar(s.ambient.power / Math.PI),
    sun = lin(s.sun.color).multiplyScalar((s.sun.power * Math.sin(s.sun.el * deg)) / Math.PI);
  Object.assign(m.uniforms, AIR, GATES, { breeze: { value: s.water!.breeze ?? 0 }, rings: { value: s.water!.rings ?? 0 }, clearly: { value: new THREE.Vector2(s.water!.clear ?? 0, s.water!.net ?? 0) }, run: { value: new THREE.Vector4(v[0] / sp || 1, v[1] / sp, Math.hypot(...v), 0) }, amb: { value: amb }, sunL: { value: sun }, sh: { value: lin(s.water!.shallow) }, de: { value: lin(s.water!.deep) } });
  const SW = (s.water!.swells ?? []).slice(0, 24);
  m.uniforms.swells = { value: Array.from({ length: Math.max(1, SW.length) }, (_, i) => (SW[i] ? new THREE.Vector4(...SW[i].at, SW[i].t, SW[i].hard) : new THREE.Vector4(0, 0, 1e6, 0))) };
  m.vertexShader = "attribute float dep, white; varying float vd, vw; varying vec3 vP; void main(){ vd = dep; vw = white; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
  m.fragmentShader = `uniform sampler2D refl; uniform mat4 rm; uniform vec3 sh, de, eye, sd, sc, amb, sunL; uniform vec4 run; uniform vec2 clearly; uniform float rip, foam, breeze, rings; varying float vd, vw; varying vec3 vP; ${GUST} ${NOISE} ${GATE}
    // wavelets the wind drives, long ones and short, each a little aslant, and none as straight as a line: their slope
    vec2 ruffled(vec2 p, float g){ vec2 s = vec2(0.0); float k = 1.5, a = 0.12; for (int i = 0; i < 6; i++) { float f = float(i), an = 1.1 * sin(f * 2.4 + 0.6); vec2 d = mat2(cos(an), sin(an), -sin(an), cos(an)) * blow; float ph = dot(d, p) * k - sqrt(9.8 * k) * 0.62 * windT + 5.0 * vn3(vec3(p * 0.42 * (1.0 + 0.4 * f), f * 3.0 + windT * 0.13)); s += d * cos(ph) * a * mix(0.35, 1.0, clamp(g * 1.4 - 0.12 * f, 0.0, 1.0)); k *= 1.72; a *= 0.86; } return s; }
    // rings, where something small touched it: one now and then in every square, wider and fainter
    vec2 ringed(vec2 p){ vec2 s = vec2(0.0), c0 = floor(p / 2.2); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 c = c0 + vec2(float(i), float(j)); float id = h21(c + 3.7), u = windT / (4.2 + 2.0 * id) + id * 9.0, n = floor(u), f = u - n; if (h21(c + n * 1.37 + 11.0) > rings) continue; vec2 d = p - (c + 0.2 + 0.6 * vec2(h21(c + n * 2.1), h21(c + n * 3.3 + 5.0))) * 2.2; float r = length(d), w = r - 1.9 * f; s += d / max(r, 0.02) * sin(w * 17.0) * exp(-w * w * 22.0) * (1.0 - f) * (1.0 - f) * 0.5; } return s; }
    ${SW.length ? `uniform vec4 swells[${SW.length}];
    // the swell that runs out from where something heavy went in: a few long waves, lower the farther they are
    vec2 swelled(vec2 p){ vec2 s = vec2(0.0); for (int i = 0; i < ${SW.length}; i++) { float age = windT - swells[i].z; if (age <= 0.0 || age > 9.0) continue; vec2 d = p - swells[i].xy; float r = length(d), w = r - 2.3 * age, wide = 1.1 + 0.55 * age; s += d / max(r, 0.3) * sin(2.1 * r - 4.6 * age) * exp(-w * w / (wide * wide)) * swells[i].w * exp(-0.22 * age) / (1.0 + 0.06 * r) * smoothstep(0.0, 0.25, age); } return s; }` : ""}
    // along the run and across it, carried by it
    vec2 on(vec2 p, float pace){ vec2 q = p - run.xy * run.z * pace * windT; return vec2(dot(q, run.xy), dot(q, vec2(-run.y, run.x))); }
    float wave(vec2 p){ vec2 a = on(p, 1.0), b = on(p, 0.45), c = on(p, 0.12); return 0.5 * vn(a * vec2(0.55, 1.5)) + 0.32 * vn(b * vec2(1.5, 2.9) + 7.0) + 0.3 * vw * vn(c * vec2(1.1, 0.8) + 19.0) + 0.16 * vn(a * vec2(3.2, 6.5) + 3.0); }
    void main(){ if (vd < 0.0) discard; vec3 v = vP - eye; float L = length(v); v /= L; float fade = 1.0 / (1.0 + L * 0.025), e = 0.05 + 0.004 * L;
      float w0 = wave(vP.xz); vec2 g = vec2(wave(vP.xz + vec2(e, 0.0)) - w0, wave(vP.xz + vec2(0.0, e)) - w0) / e * rip * (0.45 + 1.2 * vw);
      if (breeze > 0.0) { float gu = gustAt(vP.xz, windT); vec2 r = ruffled(vP.xz, gu) * breeze * (0.45 + 1.5 * gu) / (1.0 + 0.0009 * L * L); g += r * 2.2; w0 += 1.5 * dot(r, blow); } if (rings > 0.0) { vec2 r = ringed(vP.xz); g += r * 1.6; w0 += 0.5 * r.x; }
      ${SW.length ? "{ vec2 r = swelled(vP.xz); g += 0.85 * r; w0 += 0.3 * (r.x + r.y); }" : ""}
      vec4 p = rm * vec4(vP + ${(s.water!.mirrors ?? 0).toFixed(1)} * reflect(normalize(vP - eye), vec3(0.0, 1.0, 0.0)), 1.0); vec2 uv = p.xy / p.w * 0.5 + 0.5 + clamp(g, -1.5, 1.5) * vec2(0.035, 0.09) * (0.35 + fade);
      vec3 R = vec3(0.0); for (int i = -2; i <= 2; i++) R += 0.2 * texture2D(refl, clamp(uv + vec2(0.0, 0.012 * float(i) * (0.4 + fade)) * (0.6 + 0.8 * w0), 0.001, 0.999)).rgb; vec3 n = normalize(vec3(-g.x * 0.6, 1.0, -g.y * 0.6)); float fr = 0.05 + 0.8 * pow(1.0 - clamp(dot(-v, n), 0.0, 1.0), 4.0);
      float lit = gateAt(vP); vec3 light = amb + sunL * lit;
      vec3 body = mix(sh, de, smoothstep(0.05, 1.1, vd)) * light * (0.72 + 0.6 * w0);
      vec3 c = mix(body, R, fr); c += sc * lit * 2.2 * pow(max(dot(reflect(v, n), sd), 0.0), 60.0);
      // foam: in long drifts, thick where the water breaks, and along the stones
      vec2 a = on(vP.xz, 0.9), b = on(vP.xz, 0.35); float f = 0.55 * vn(a * vec2(0.5, 1.3) + 0.8 * vn(b * 0.7)) + 0.3 * vn(a * vec2(1.4, 3.6) + 5.0) + 0.15 * vn(a * vec2(4.0, 9.0) + 2.0);
      float edge = smoothstep(0.16, 0.0, vd - 0.1 * (vn(b * 3.0) - 0.5)), lace = abs(vn(a * vec2(1.1, 2.0) + 1.3 * vn(b * 1.9) + 30.0) - 0.5) + 0.7 * abs(vn(a * vec2(2.6, 4.4) + 50.0) - 0.5), k = smoothstep(0.0, 0.16, f - mix(0.9, 0.36, clamp(vw + 0.45 * edge, 0.0, 1.0))) * smoothstep(0.34, 0.1, lace) * foam;
      if (clearly.x > 0.0) { // what is seen through it, less the deeper it lies; and the light that its waves gather on its ground, in a net that shifts
        float T = exp(-vd / clearly.x) * (1.0 - fr), kk = clamp(k, 0.0, 0.94); vec2 q = vP.xz * 1.5 + 0.35 * g; float n1 = vn3(vec3(q, windT * 0.42)), n2 = vn3(vec3(q * 1.7 + 9.0, windT * 0.5 + 4.0)), net = pow(1.0 - abs(2.0 * n1 - 1.0), 7.0) + 0.7 * pow(1.0 - abs(2.0 * n2 - 1.0), 8.0);
        vec3 s = body * (1.0 - exp(-vd / clearly.x)) * (1.0 - fr) + R * fr + sc * lit * 2.2 * pow(max(dot(reflect(v, n), sd), 0.0), 60.0) + T * clearly.y * net * smoothstep(0.03, 0.25, vd) * sunL * lit * vec3(0.3, 0.29, 0.2);
        float a1 = 1.0 - T * (1.0 - kk); s = mix(s, vec3(0.93, 0.97, 1.0) * light * (0.8 + 0.4 * w0), kk); gl_FragColor = vec4(s / max(a1, 0.02), a1); return; }
      c = mix(c, vec3(0.93, 0.97, 1.0) * light * (0.8 + 0.4 * w0), clamp(k, 0.0, 0.94));
      gl_FragColor = vec4(c, clamp(max(smoothstep(0.0, 0.22, vd) * 0.62 + 0.3, max(fr, k)), 0.0, 1.0)); }`;
}
const FLAT_VERT = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
function pass(frag: string, uniforms: Record<string, { value: unknown }>) {
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: FLAT_VERT, fragmentShader: frag }),
    q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m),
    s = new THREE.Scene();
  q.frustumCulled = false;
  s.add(q);
  return { scene: s, m };
}

/** The parts of a frame that can be left out, to see what each costs. */
export interface Parts {
  /** Draw the shadows again (they are always drawn the first time). */
  shadows?: boolean;
  /** Draw what the water mirrors again. */
  mirror?: boolean;
}
/** A stage, built and ready to draw: once for a still, or again and again (live.ts). The land and the
 * grass are made for where the camera starts, so it can sway a little but not walk off. */
export function openStage(s: Stage, canvas: HTMLCanvasElement, w: number, h: number, ss: number, still = true) {
  const t0 = performance.now();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: still, powerPreference: "high-performance" });
  renderer.info.autoReset = false;
  renderer.setSize(w, h, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  HUES.value = s.grade?.hues ?? 1;
  const az = s.sun.az * deg,
    el = s.sun.el * deg,
    sunDir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)),
    cam = new THREE.PerspectiveCamera(s.camera.fov, w / h, s.camera.near ?? 0.15, s.camera.far ?? 6000);
  cam.position.set(...s.camera.at);
  cam.lookAt(...s.camera.look);
  cam.updateMatrixWorld();
  const world = new THREE.Scene();
  const hemi = new THREE.HemisphereLight(lin(s.ambient.sky), lin(s.ambient.ground), s.ambient.power);
  world.add(hemi);
  const reach = s.sun.reach,
    centre = new THREE.Vector3(...(s.sun.centre ?? s.camera.look)),
    sun = new THREE.DirectionalLight(lin(s.sun.color), s.sun.power);
  sun.position.copy(centre).addScaledVector(sunDir, 1200);
  sun.target.position.copy(centre);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 100, far: 2600 });
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = reach / 1300;
  sun.shadow.radius = 1.6;
  world.add(sun, sun.target);
  for (const f of s.fills ?? []) {
    const d = new THREE.DirectionalLight(lin(f.color), f.power);
    d.position.set(Math.sin(f.az * deg) * Math.cos(f.el * deg), Math.sin(f.el * deg), -Math.cos(f.az * deg) * Math.cos(f.el * deg)).multiplyScalar(100).add(centre);
    d.target.position.copy(centre);
    world.add(d, d.target);
  }
  const burning = (s.lamps ?? []).map((l) => {
    const p = new THREE.PointLight(lin(l.color), l.power, l.reach ?? 40, 2);
    p.position.set(...l.at);
    world.add(p);
    return (t: number) => {
      const b = l.by?.(t);
      if (b) (p.intensity = b.power), b.at && p.position.set(...b.at);
    };
  });
  const pa = s.sun.patches;
  SKYLIGHT.clouds.value.set(pa?.size ?? 0, pa?.cover ?? 0, pa?.speed ?? 0, pa?.seed ?? 2.5);
  SKYLIGHT.clear.value.set(...(pa?.clear ?? [0, 0, 1]), pa?.clear ? 0.6 : 0);
  const gt = s.sun.gates;
  GATES.gateN.value = gt?.at.length ?? 0;
  GATES.gateRest.value = gt?.rest ?? 0;
  GATES.gateTop.value.set(...(gt?.above ?? [1e5, 2e5]));
  GATES.gateSun.value.set(sunDir.x / sunDir.y, sunDir.z / sunDir.y);
  gt?.at.forEach(([x, z, a, b, turn, soft], i) => (GATES.gateA.value[i].set(x, z, a, b), GATES.gateB.value[i].set(Math.cos(turn * deg), Math.sin(turn * deg), soft, 0)));
  if (s.film?.blow) AIR.blow.value.set(...s.film.blow).normalize();
  const bolt = s.flash && new THREE.DirectionalLight(lin(s.flash.color), 0);
  if (bolt) {
    const a = s.flash!.az * deg,
      e = s.flash!.el * deg;
    bolt.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).multiplyScalar(100).add(centre);
    bolt.target.position.copy(centre);
    world.add(bolt, bolt.target);
  }
  const land = new THREE.Mesh(groundMesh(s, w, h), lit(groundMaterial(s.ground.grain ?? 1, s.camera.at, s.ground.beds, s.ground.sheen, s.ground.paint)));
  land.receiveShadow = land.castShadow = true;
  land.frustumCulled = false;
  world.add(land);
  const cast = new Cast(s, s.ground.y);
  s.build(cast);
  if (still) s.moving?.(cast, 0);
  const mats: Record<(typeof KINDS)[number], THREE.Material> = {
      solid: bend(lit(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))),
      bark: bend(lit(barkMaterial())),
      foliage: bend(lit(leafMaterial())),
      emissive: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, color: new THREE.Color(5, 5, 5) }),
      water: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
      pool: new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, specular: 0x334455, shininess: 60 }),
      // light in the air: added to what is behind it, so black is nothing
      beam: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    },
    tagged: Record<string, THREE.Mesh[]> = {};
  const swayed = moves(`${SWAY} void at(bool was, out vec3 p, out vec3 a){ a = position; p = a + sway(a, was ? wasT : windT); }`, AIR),
    dark = still ? undefined : bend(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide })),
    stand = (c: Cast) => {
      const made: THREE.Mesh[] = [];
      for (const [key, parts] of c.parts) {
        const [kind, tag, dim] = key.split("|") as [(typeof KINDS)[number], string, string],
          mesh = new THREE.Mesh(merged(parts), mats[kind]);
        mesh.castShadow = !dim && kind !== "emissive" && kind !== "water" && kind !== "beam";
        mesh.receiveShadow = kind !== "emissive";
        mesh.frustumCulled = false;
        if (dark) mesh.customDepthMaterial = dark;
        if (parts.some((p) => p.tree || p.wind.some((v) => v > 0))) mesh.userData.moves = swayed;
        world.add(mesh);
        made.push(mesh);
        if (kind === "beam") mesh.renderOrder = 5;
        if (tag && still) (tagged[tag] ??= []).push(mesh);
      }
      return made;
    };
  stand(cast);
  cast.parts.clear();
  const live = s.flows?.(new Cast(s, s.ground.y)) ?? [];
  for (const l of live) world.add(...l.meshes);
  const clock = s.film?.clock ?? ((t: number) => t);
  let sky: THREE.Mesh | undefined = undefined as THREE.Mesh | undefined;
  const set = (now: number, ago: number) => {
    const t = clock(now),
      back = t - clock(now - ago);
    AIR.pace.value = ago > 0 ? back / ago : 1;
    AIR.windT.value = t;
    AIR.wasT.value = t - back;
    AIR.gust.value = typeof s.film?.wind === "function" ? s.film.wind(now) : (s.film?.wind ?? 0);
    EYE.value.copy(cam.position);
    for (const l of live) l.tick?.(t, back, cam.position);
    for (const b of burning) b(t);
    if (s.sky.aurora) NORTH.auP.value = typeof s.sky.aurora.power === "number" ? s.sky.aurora.power : s.sky.aurora.power(t);
    const now1 = s.film?.light?.(t), su = (sky?.material as THREE.ShaderMaterial | undefined)?.uniforms;
    if (now1) { hemi.intensity = s.ambient.power * (now1.ambient ?? 1); sun.intensity = s.sun.power * (now1.sun ?? 1); if (su) { if (now1.top) su.top.value.copy(lin(now1.top)); if (now1.low) su.low.value.copy(lin(now1.low)); } }
    const f = s.flash?.at(t) ?? 0;
    if (bolt) bolt.intensity = f * s.flash!.power;
    storm?.draw(renderer, t, f, s.flash?.inside?.(t));
    if (body) (cam.aspect = w / h), cam.updateProjectionMatrix(), body.draw(renderer, cam, t, w, h, now1?.ambient ?? 1);
  };
  const storm = s.sky.storm && new StormSky(s.sky.storm, sunDir, lin), body = s.sky.body && new StormBody(s.sky.body, sunDir);
  if (body) for (const [k, v] of Object.entries(body.shadow)) SKYLIGHT[k as "bodyT"].value = v.value;
  else SKYLIGHT.bodyF.value.w = 0;
  sky = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), skyMaterial(s, sunDir, storm, body));
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  world.add(sky);
  if (live.length || s.flash || storm || s.sky.aurora || burning.length) set(0, 1 / 30);
  const half = { type: THREE.HalfFloatType } as const,
    flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    look = new THREE.Vector3(...s.camera.look),
    reflM = new THREE.Matrix4(),
    fog = new THREE.FogExp2(0, s.air.density * 0.8),
    above = s.water ? [new THREE.Plane(new THREE.Vector3(0, 1, 0), -s.water.level + 0.02)] : [],
    water = s.water && waterMesh(s, new THREE.Texture(), reflM, sunDir);
  fog.color.copy(lin(s.air.color));
  if (water) world.add(water);
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const pipe = (w: number, h: number) => pipeline(renderer, { s, world, cam, sun, sunDir, look, reflM, fog, above, water, flat, half, body }, w, h, ss);
  let moved: THREE.Mesh[] = [],
    last: number | undefined;
  /** Set the stage as it is `t` seconds into its film. */
  const go = (t: number) => {
    const f = s.film?.camera(t);
    if (f) {
      cam.position.set(...f.at);
      look.set(...f.look);
      cam.lookAt(look);
      cam.updateMatrixWorld();
    }
    set(t, last === undefined || last >= t || t - last > 0.5 ? 1 / 30 : t - last);
    last = t;
    for (const m of moved) world.remove(m), m.geometry.dispose();
    const c = new Cast(s, s.ground.y, true);
    s.moving?.(c, clock(t));
    moved = stand(c);
  };
  return { renderer, world, cam, look, sky, mats, tagged, tris: cast.tris + live.reduce((n, l) => n + l.meshes.reduce((k, m) => k + ((m.geometry.index?.count ?? 0) / 3) * ((m.geometry as THREE.InstancedBufferGeometry).instanceCount ?? 1), 0), 0), pipe, go, set, ms: performance.now() - t0 };
}
interface Kit {
  s: Stage;
  world: THREE.Scene;
  cam: THREE.PerspectiveCamera;
  sun: THREE.DirectionalLight;
  sunDir: THREE.Vector3;
  look: THREE.Vector3;
  reflM: THREE.Matrix4;
  fog: THREE.FogExp2;
  above: THREE.Plane[];
  water?: THREE.Mesh;
  flat: THREE.OrthographicCamera;
  half: { type: typeof THREE.HalfFloatType };
  body?: StormBody;
}
/** Everything one frame of a given size needs. The last step (shade, air, shafts, glow, grade) is made
 * after the first drawing, since it reads the shadows. */
function pipeline(renderer: THREE.WebGLRenderer, { s, world, cam, sun, sunDir, look, reflM, fog, above, water, flat, half, body }: Kit, w: number, h: number, ss: number) {
  const W = Math.round(w * ss),
    H = Math.round(h * ss),
    made: { dispose(): void }[] = [],
    target = (w: number, h: number, o: THREE.RenderTargetOptions) => {
      const t = new THREE.WebGLRenderTarget(w, h, o);
      made.push(t);
      return t;
    },
    main = target(W, H, { ...half, samples: ss > 1 ? 0 : 4, depthTexture: new THREE.DepthTexture(W, H, THREE.FloatType) }),
    rt = water && target(Math.round(w * Math.min(ss, 1)), Math.round(h * Math.min(ss, 1)), { ...half, samples: 4 }),
    rc = cam.clone();
  cam.aspect = rc.aspect = w / h;
  cam.updateProjectionMatrix();
  rc.updateProjectionMatrix();
  if (water) (water.material as THREE.ShaderMaterial).uniforms.refl.value = rt!.texture;
  const mirror = () => {
    // What the water mirrors: the scene from the eye's reflection, with only what stands above it.
    const L = s.water!.level;
    rc.position.set(cam.position.x, 2 * L - cam.position.y, cam.position.z);
    rc.up.set(0, -1, 0);
    rc.lookAt(look.x, 2 * L - look.y, look.z);
    rc.updateMatrixWorld();
    renderer.clippingPlanes = above;
    world.fog = fog;
    water!.visible = false;
    const out = world.children.filter((o) => o.visible && o.userData.unmirrored);
    for (const o of out) o.visible = false;
    renderer.setRenderTarget(rt!);
    renderer.render(world, rc);
    renderer.clippingPlanes = [];
    world.fog = null;
    water!.visible = true;
    for (const o of out) o.visible = true;
    reflM.multiplyMatrices(rc.projectionMatrix, rc.matrixWorldInverse);
  };
  // The glow round bright things: what is over white, blurred at three sizes.
  const blurs: THREE.Texture[] = [],
    glow: (() => void)[] = [];
  let src: THREE.Texture = main.texture;
  for (const [k, div] of [[0, 4], [1, 10], [2, 24]] as const) {
    const bw = Math.ceil(w / div),
      bh = Math.ceil(h / div),
      a = target(bw, bh, half),
      b = target(bw, bh, half),
      cut = pass(`uniform sampler2D t; uniform vec2 px; uniform float th; varying vec2 vUv; void main(){ vec3 c = vec3(0.0); for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) c += min(texture2D(t, vUv + vec2(i, j) * px * 0.2).rgb, vec3(12.0)); c /= 25.0; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * max(0.0, l - th) / max(l, 1e-3), 1.0); }`, { t: { value: src }, px: { value: new THREE.Vector2(1 / bw, 1 / bh) }, th: { value: k === 0 ? 1.0 : 0 } }),
      blur = pass(`uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec3 c = vec3(0.0); float s = 0.0; for (int i = -8; i <= 8; i++) { float g = exp(-float(i * i) / 24.0); c += g * texture2D(t, vUv + d * float(i)).rgb; s += g; } gl_FragColor = vec4(c / s, 1.0); }`, { t: { value: null }, d: { value: new THREE.Vector2() } });
    glow.push(() => {
      renderer.setRenderTarget(a);
      renderer.render(cut.scene, flat);
      for (const [from, to, d] of [[a, b, new THREE.Vector2(1 / bw, 0)], [b, a, new THREE.Vector2(0, 1 / bh)]] as const) {
        blur.m.uniforms.t.value = from.texture;
        blur.m.uniforms.d.value = d;
        renderer.setRenderTarget(to);
        renderer.render(blur.scene, flat);
      }
    });
    blurs.push(a.texture);
    src = a.texture;
  }
  const g = s.grade ?? {},
    air = s.air,
    reach = s.sun.reach,
    inv = new THREE.Matrix4();
  const finish = () => pass(
    `#include <common>
    #include <packing>
    ${s.sun.gates ? `${GATE} float g1(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); } float vn3g(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(g1(i), g1(i+vec2(1,0)), f.x), mix(g1(i+vec2(0,1)), g1(i+vec2(1,1)), f.x), f.y); }` : ""} uniform sampler2D img, dep, shm, b0, b1, b2; uniform mat4 shM, inv, proj; uniform vec3 eye, sd, sc, ac, ag, gs, gl; uniform vec2 px;
    uniform float focus, skyAir, spread, skyLit, asky, dens, base, fall, start, k, far, bloom, ao, expo, con, sat, vig; varying vec2 vUv;
    ${body ? `${VN3} ${VEIL(body.o.base)}` : ""}
    vec3 at(vec2 uv){ vec4 p = inv * vec4(uv * 2.0 - 1.0, texture2D(dep, uv).r * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
    void main(){
      float D = texture2D(dep, vUv).r; bool sky = D >= 1.0;
      vec3 c = texture2D(img, vUv).rgb, p = at(vUv), ray = p - eye; float len = length(ray); ray /= len; if (sky) len = skyAir;
      float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      if (ao > 0.0 && !sky && len < 400.0) {
        vec3 px1 = at(vUv + vec2(px.x, 0.0)) - p, px2 = p - at(vUv - vec2(px.x, 0.0)), py1 = at(vUv + vec2(0.0, px.y)) - p, py2 = p - at(vUv - vec2(0.0, px.y));
        vec3 n = normalize(cross(dot(px1, px1) < dot(px2, px2) ? px1 : px2, dot(py1, py1) < dot(py2, py2) ? py1 : py2));
        float occ = 0.0; const int N = 18;
        for (int i = 0; i < N; i++) {
          float f = (float(i) + jit) / float(N), a = float(i) * 2.399963 + jit * 6.2831, R = 0.25 + 3.2 * f * f;
          vec2 o = vec2(cos(a), sin(a)) * R * proj[1][1] * 0.5 / len; o.x *= px.x / px.y;
          vec3 q = at(vUv + o) - p; float dd = dot(q, q);
          occ += max(0.0, dot(q, n) - 0.03 * sqrt(dd) - 0.002 * len) / (sqrt(dd) + 1e-3) * smoothstep(R * 2.2, R * 0.6, sqrt(dd));
        }
        c *= pow(clamp(1.0 - 1.35 * occ / float(N), 0.0, 1.0), 1.4 * ao);
      }
      float mu = max(dot(ray, sd), 0.0), L = max(0.0, len - start), dy = ray.y * L / fall, od = dens * exp(-(eye.y + ray.y * min(start, len) - base) / fall) * L * (abs(dy) < 1e-3 ? 1.0 : (1.0 - exp(-dy)) / dy);
      if (sky) od *= asky;
      vec3 fog = mix(ac, ag, 0.75 * pow(mu, focus) + 0.15 * mu);
      c = mix(fog, c, exp(-min(od, 30.0)));
      ${body ? "{ vec4 vl = veil(eye, ray, sky ? 9500.0 : length(p - eye), jit); c = c * vl.a + vl.rgb; }" : ""}
      if (k > 0.0) {
        // (through gaps, whose shafts are broad, fewer looks do: the brushes smooth out what is left)
        float lit = 0.0, ml = min(len, far * 1.3); const int N = ${s.sun.gates ? 22 : 64};
        for (int i = 0; i < N; i++) {
          float t = (float(i) + jit) / float(N); t = t * t * ml; vec3 w = eye + ray * t;
          vec4 q = shM * vec4(w, 1.0); vec3 u = q.xyz / q.w;
          float on = (u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) ? 0.0 : step(u.z - 0.0003, unpackRGBAToDepth(texture2D(shm, u.xy)));
          ${s.sun.gates ? "{ on *= gateAt(w); vec2 q = w.xz - gateSun * w.y; on *= 0.12 + 1.5 * smoothstep(0.42, 0.72, 0.6 * vn3g(q * 0.42) + 0.4 * vn3g(q * 1.1 + 9.0)); }" : ""}
          lit += on * 2.0 * sqrt(t / max(ml, 1e-3)) * ml / float(N) * exp(-t / (far * 0.8)) * exp(-max(0.0, w.y - base) / (fall * 2.0));
        }
        if (sky) lit *= skyLit;
        c += sc * lit * k * (spread + 1.7 * pow(mu, focus));
      }
      c += bloom * (0.5 * texture2D(b0, vUv).rgb + 0.45 * texture2D(b1, vUv).rgb + 0.5 * texture2D(b2, vUv).rgb);
      c *= expo; c = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);
      float y = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(y), c, sat); c *= mix(gs, gl, smoothstep(0.0, 0.7, y));
      c = pow(max(c, 0.0), vec3(1.0 / 2.2)); c = mix(vec3(0.5), c, con);
      vec2 v = vUv - 0.5; c *= 1.0 - vig * smoothstep(0.25, 0.85, length(v * vec2(1.0, 0.9)));
      gl_FragColor = vec4(c + (jit - 0.5) / 255.0, 1.0);
    }`,
    {
      ...(s.sun.gates ? GATES : {}), ...(body ? { ...body.veil, rough: AIR.rough } : {}), img: { value: main.texture }, dep: { value: main.depthTexture }, shm: { value: sun.shadow.map!.texture }, b0: { value: blurs[0] }, b1: { value: blurs[1] }, b2: { value: blurs[2] },
      shM: { value: sun.shadow.matrix }, inv: { value: inv }, proj: { value: cam.projectionMatrix },
      eye: { value: cam.position }, sd: { value: sunDir }, sc: { value: lin(s.sun.color) }, ac: { value: lin(air.color) }, ag: { value: lin(air.glow ?? air.color) }, px: { value: new THREE.Vector2(1 / W, 1 / H) },
      gs: { value: lin(g.shadows ?? "#ffffff") }, gl: { value: lin(g.lights ?? "#ffffff") },
      focus: { value: air.focus ?? 5 }, skyAir: { value: air.skyAir ?? 3000 }, spread: { value: air.spread ?? 0.12 }, skyLit: { value: air.skyLit ?? 1 }, asky: { value: air.sky ?? 1 }, dens: { value: air.density }, base: { value: air.base ?? 0 }, fall: { value: air.fall ?? 60 }, start: { value: air.start ?? 0 }, k: { value: air.shafts ?? 0 }, far: { value: reach },
      bloom: { value: s.bloom ?? 1 }, ao: { value: s.ao ?? 1 }, expo: { value: g.exposure ?? 1 }, con: { value: g.contrast ?? 1.05 }, sat: { value: g.saturation ?? 1.1 }, vig: { value: g.vignette ?? 0.25 },
    },
  );
  // Drawn at the full size, then brought down to the picture's.
  const out = target(W, H, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }),
    copy = pass(`uniform sampler2D t; uniform vec2 px; varying vec2 vUv; void main(){ vec3 c = vec3(0.0); ${ss > 1 ? "for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) c += 0.25 * texture2D(t, vUv + (vec2(i, j) - 0.5) * px).rgb;" : "c = texture2D(t, vUv).rgb;"} gl_FragColor = vec4(c, 1.0); }`, { t: { value: out.texture }, px: { value: new THREE.Vector2(1 / W, 1 / H) } });
  let last: ReturnType<typeof pass> | null = null,
    drawn = false;
  return {
    out,
    depth: main.depthTexture!,
    /** Draw one frame. Leave a part out and the frame keeps what that part last drew. */
    frame(o: Parts = { shadows: true, mirror: true }) {
      cam.updateMatrixWorld();
      inv.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
      if (o.shadows) renderer.shadowMap.needsUpdate = true;
      if (water) (water.material as THREE.ShaderMaterial).uniforms.eye.value.copy(cam.position);
      if (water && (o.mirror || !drawn)) mirror();
      renderer.setRenderTarget(main);
      renderer.render(world, cam);
      for (const f of glow) f();
      renderer.setRenderTarget(out);
      last ??= finish();
      const li = s.film?.light?.(AIR.windT.value);
      if (li) { last.m.uniforms.expo.value = (g.exposure ?? 1) * (li.exposure ?? 1); if (li.air) last.m.uniforms.ac.value.copy(lin(li.air)); last.m.uniforms.dens.value = s.air.density * (li.thick ?? 1); last.m.uniforms.asky.value = li.veil ?? s.air.sky ?? 1; }
      renderer.render(last.scene, flat);
      renderer.setRenderTarget(null);
      renderer.render(copy.scene, flat);
      drawn = true;
    },
    /** What the last step does: shade in the corners, and shafts of light, each on or off. */
    shade(ao: boolean, shafts: boolean) {
      if (!last) return;
      last.m.uniforms.ao.value = ao ? (s.ao ?? 1) : 0;
      last.m.uniforms.k.value = shafts ? (air.shafts ?? 0) : 0;
    },
    dispose: () => made.forEach((t) => t.dispose()),
  };
}

/** How the stage is set for each style: less glow and corner shade where lines and flat colour do that work. */
export const SETS: Record<Look, (s: Stage) => Stage> = {
  clean: (s) => s,
  ink: (s) => ({ ...s, bloom: (s.bloom ?? 1) * 0.25, ao: (s.ao ?? 1) * 0.35, ground: { ...s.ground, grain: 0.25 }, ambient: { ...s.ambient, power: s.ambient.power * 1.25 }, grade: { ...s.grade, saturation: (s.grade?.saturation ?? 1.1) * 1.05, vignette: 0.08 } }),
  paint: (s) => ({ ...s, ao: (s.ao ?? 1) * 0.8 }),
  pixel: (s) => ({ ...s, grade: { ...s.grade, saturation: (s.grade?.saturation ?? 1.1) * 1.06, vignette: 0.1 } }),
};
/** A big pixel's side, for a picture w wide. */
const bigPixel = (w: number) => Math.max(2, Math.round(w / 480));

export function renderStage(s0: Stage, w: number, h: number, ss0: number, look: Look = "clean") {
  if (look === "ink") twoTone();
  const s = SETS[look](s0),
    big = look === "pixel" ? bigPixel(w) : 1,
    ss = look === "pixel" ? 1 / big : ss0;
  const canvas = document.getElementById("c") as HTMLCanvasElement,
    { renderer, world, cam, sky, mats, tagged, tris, pipe, ms } = openStage(s, canvas, w, h, ss),
    t1 = performance.now();
  const p = pipe(w, h);
  p.frame();
  const style = look === "clean" ? null : skyClear(new Styler(look, w, h)),
    png = style ? style.draw({ renderer, world, cam, mats, sky, img: p.out.texture, depth: p.depth, W: p.out.width, H: p.out.height }) : canvas.toDataURL("image/png"),
    t2 = performance.now(),
    shows: Record<string, number> = {},
    tags = Object.keys(tagged);
  if (tags.length) {
    // How much of each tagged thing shows: everything drawn flat, each tag in its own colour.
    const black = new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide }),
      idt = new THREE.WebGLRenderTarget(w, h);
    world.traverse((o) => o instanceof THREE.Mesh && (o === sky || o.material === mats.beam ? (o.visible = false) : (o.material = black)));
    tags.forEach((t, i) => tagged[t].forEach((o) => (o.material = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB((i + 1) / 255, 0, 0, THREE.LinearSRGBColorSpace), side: THREE.DoubleSide }))));
    renderer.setRenderTarget(idt);
    renderer.render(world, cam);
    const px = new Uint8Array(w * h * 4);
    renderer.readRenderTargetPixels(idt, 0, 0, w, h, px);
    for (const t of tags) shows[t] = 0;
    for (let i = 0; i < px.length; i += 4) if (px[i]) shows[tags[px[i] - 1]]++;
  }
  return { png, tris, shows, ms: { build: ms, draw: t2 - t1 } };
}

/** A film of a stage: built once, then drawn frame by frame. */
export function openFilm(s0: Stage, w: number, h: number, ss: number, look: Look, steady: number, smear = 0) {
  if (look === "ink") twoTone();
  const canvas = document.getElementById("c") as HTMLCanvasElement,
    o = openStage(SETS[look](s0), canvas, w, h, ss, false),
    p = o.pipe(w, h),
    style = skyClear(new Styler(look, w, h, steady, smear)),
    gl = o.renderer.getContext() as WebGL2RenderingContext,
    x = gl.getExtension("WEBGL_debug_renderer_info"),
    size = w * h * 4,
    held = [0, 1].map(() => {
      const b = gl.createBuffer()!;
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b);
      gl.bufferData(gl.PIXEL_PACK_BUFFER, size, gl.STREAM_READ);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      return b;
    });
  o.go(0);
  return {
    r: o.renderer,
    go: o.go,
    ms: o.ms,
    tris: o.tris,
    gpu: String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)),
    secs: s0.film?.secs ?? 6,
    /** Draw frames `a` to `b` and send each one's pixels (RGBA, bottom row first) to `to` + its number. While
     * the card draws one frame, the next is set. `lead` frames before `a` are drawn and thrown away, for the
     * steadying to settle; under 0: so many seconds of the scene's own time, for the wet paint. Gives the flicker, measured now and then: how much the picture changes by itself,
     * a frame against the last one moved to where the camera now is; as drawn, and steadied. */
    async run(a: number, b: number, lead: number, fps: number, from: number, to: string) {
      if (lead < 0) { // (so many seconds of the scene's own time, and at least enough for the steadying)
        const clock = s0.film?.clock ?? ((t: number) => t), end = clock(from + a / fps), need = -lead;
        for (lead = steady > 0 ? Math.ceil(Math.log(0.04) / Math.log(steady)) : 1; lead < 5 * fps && end - clock(from + (a - lead) / fps) < need - 1e-6; ) lead++;
      }
      const flicker: [number, number][] = [],
        going = new Set<Promise<unknown>>(),
        ms = { set: 0, draw: 0, wait: 0 },
        take = async (i: number) => {
          const px = new Uint8Array(size);
          gl.bindBuffer(gl.PIXEL_PACK_BUFFER, held[i & 1]);
          gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, px);
          gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
          const g: Promise<unknown> = fetch(to + i, { method: "POST", body: px }).finally(() => going.delete(g));
          going.add(g);
          while (going.size > 2) await Promise.race(going);
        };
      const every = Math.max(1, Math.min(8, Math.floor((b - a) / 6)));
      for (let i = a - lead; i < b; i++) {
        const t0 = performance.now();
        o.go(from + i / fps);
        const t1 = performance.now(),
          n = i - a + lead;
        p.frame();
        style.draw({ renderer: o.renderer, world: o.world, cam: o.cam, mats: o.mats, sky: o.sky, img: p.out.texture, depth: p.depth, W: p.out.width, H: p.out.height }, { png: false, flicker: n > 0 && n % every === 0 ? true : "keep" });
        if (n > 0 && n % every === 0) flicker.push(style.flicker);
        if (i >= a) {
          gl.bindBuffer(gl.PIXEL_PACK_BUFFER, held[i & 1]);
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0);
          gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
          gl.flush();
        }
        const t2 = performance.now();
        if (i > a) await take(i - 1);
        else await new Promise((r) => setTimeout(r));
        ms.set += t1 - t0;
        ms.draw += t2 - t1;
        ms.wait += performance.now() - t2;
      }
      await take(b - 1);
      await Promise.all(going);
      return { flicker, ms };
    },
  };
}

/** No pale line in the sky along ridges and crowns (looks.ts); films before 2026-12-23, 20:00 have it. */
export function skyClear(s: Styler) {
  s.clear = true;
  return s;
}

/** A stage drawn live, to time it (live.mjs): the camera, the wind and all that flows (flow.ts) move; what a scene
 * makes anew for every frame (`moving`) stands. */
export function openLive(s0: Stage, look: Look, steady = 0.75, smear = 0) {
  if (look === "ink") twoTone();
  const canvas = document.getElementById("c") as HTMLCanvasElement,
    s = SETS[look](s0),
    o = openStage(s, canvas, 1600, 900, 1, false),
    gl = o.renderer.getContext(),
    x = gl.getExtension("WEBGL_debug_renderer_info"),
    px = new Uint8Array(4);
  o.renderer.debug.checkShaderErrors = false;
  o.go(0);
  const move = (t: number) => {
    const f = s.film?.camera(t);
    if (f) o.cam.position.set(...f.at), o.look.set(...f.look), o.cam.lookAt(o.look), o.cam.updateMatrixWorld();
    o.set(t, 1 / 60);
  };
  return {
    tris: o.tris,
    gpu: String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)),
    /** Milliseconds a frame takes at this size, flat out: all of it, then with one part left out. */
    time(w: number, h: number, spend: number) {
      o.renderer.setSize(w, h, false);
      const p = o.pipe(w, h),
        style = skyClear(new Styler(look, w, h, steady, smear)),
        done = () => o.renderer.readRenderTargetPixels(p.out, 0, 0, 1, 1, px),
        one = (t: number, way: string) => {
          move(t);
          p.shade(way !== "air", way !== "air");
          p.frame({ shadows: way !== "shadows", mirror: true });
          if (way !== "style") style.draw({ renderer: o.renderer, world: o.world, cam: o.cam, mats: o.mats, sky: o.sky, img: p.out.texture, depth: p.depth, W: p.out.width, H: p.out.height }, { png: false, flicker: false });
        },
        ms: Record<string, number> = {};
      for (const way of ["all", "style", "shadows", "air"]) {
        one(0, way), one(0.03, way), done();
        const all: number[] = [];
        let n = 1,
          spent = 0,
          t = 0;
        while (spent < spend || all.length < 3) {
          const t0 = performance.now();
          for (let i = 0; i < n; i++) one((t = (t + 1 / 60) % 8), way);
          done();
          const d = performance.now() - t0;
          all.push(d / n), (spent += d);
          n = Math.max(1, Math.min(60, Math.round(120 / (d / n))));
        }
        ms[way] = all.sort((a, b) => a - b)[all.length >> 1];
      }
      p.dispose();
      return ms;
    },
  };
}
