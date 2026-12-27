// The land, drawn from Vista's three grids (../vista/grids.ts: 2 m round the place, 16 m for 32 km, 96 m for the whole world):
// square patches, finer near the camera, whose heights the vertex shader reads. What the ground is comes from the same
// grids, softened where one kind meets the next. Everything on the card is in metres from the origin O of the place
// being shown: x east, y up (above the sea), z south (three's way round; the land's own z runs north).
import { ALOFT, type Top } from "../vista/aloft";
import { net } from "./island";
import * as THREE from "three";
import { BIOMES } from "../../../engine/strata/biomes";
import { ROCKS } from "../../../engine/strata/world2d";
import { GRIDS, type GridSpec, KIND } from "../vista/common";
import { AIR, GUST } from "../concept/stage/wind";
import { floorOf, ownOf } from "./floors";
import { Once } from "./once";
import { GUSTS, NEARBY } from "./gusts";
import type { Horizon } from "./horizon";
import { BLOCK, ROOT, STEP, STEPS, WADE, farther } from "./wade";

const lin = (h: string) => new THREE.Color(h); // (three's colours are linear once parsed)
const mix = (a: string, b: string, t: number) => lin(a).lerp(lin(b), t);

/** Uniforms every shader that reads the land shares. */
export const LAND = {
  /** Clear water: what the deep looks like by white light, and how much the water here is so (climes.ts). */
  waters: { value: new THREE.Vector4(0, 0.3, 0.2, 0) },
  /** Where the bands along the fields' edges are drawn (edges.ts): round which place, and how far (m). */
  edged: { value: new THREE.Vector4(0, 0, 0, 0) },
  h0: { value: null as THREE.DataTexture | null }, h1: { value: null as THREE.DataTexture | null }, h2: { value: null as THREE.DataTexture | null },
  n0: { value: null as THREE.DataTexture | null }, n1: { value: null as THREE.DataTexture | null }, n2: { value: null as THREE.DataTexture | null },
  k0: { value: null as THREE.DataTexture | null }, k1: { value: null as THREE.DataTexture | null }, k2: { value: null as THREE.DataTexture | null },
  g0: { value: new THREE.Vector4() }, g1: { value: new THREE.Vector4() }, g2: { value: new THREE.Vector4() },
  biomes: { value: null as THREE.DataTexture | null }, rocks: { value: null as THREE.DataTexture | null },
  world: { value: new THREE.Vector3() }, // the origin in the world, and the world's size (m)
};
/** Reading the land in a shader. `p` is east and north of the origin (so z of a place in the scene is -p.y). */
export const READ = `
precision highp sampler2D;
uniform sampler2D h0, h1, h2, n0, n1, n2, k0, k1, k2, biomes, rocks; uniform vec4 g0, g1, g2; uniform vec3 world;
bool within(vec4 g, vec2 p) { vec2 f = (p - g.xy) / g.z; return all(greaterThanEqual(f, vec2(1.0))) && all(lessThan(f, vec2(g.w - 2.0))); }
float readH(sampler2D t, vec4 g, vec2 p) { vec2 f = clamp((p - g.xy) / g.z, vec2(0.0), vec2(g.w - 1.001)); ivec2 i = ivec2(floor(f)); vec2 u = f - vec2(i);
  return mix(mix(texelFetch(t, i, 0).r, texelFetch(t, i + ivec2(1, 0), 0).r, u.x), mix(texelFetch(t, i + ivec2(0, 1), 0).r, texelFetch(t, i + ivec2(1, 1), 0).r, u.x), u.y); }
/** Floating islands: the fine land tells their tops, and its cells there are marked (../vista/aloft.ts, ALOFT). Whoever draws the land itself defines BELOW, and sets "below" where it is the land under them that is meant: that is
 * told by the middle grid, wherever one of the cells round a place is an island's. */
bool aloftCell(ivec2 o) { ivec2 t = ivec2(texelFetch(k0, o, 0).rg * 255.0 + 0.5); return t.y > 127 && (t.y != 255 || t.x > 127); }
bool aloftAt(vec2 p) { ivec2 i = ivec2(floor((p - g0.xy) / g0.z)); return aloftCell(i) || aloftCell(i + ivec2(1, 0)) || aloftCell(i + ivec2(0, 1)) || aloftCell(i + ivec2(1, 1)); }
bool below = false;
#ifdef BELOW
bool fineAt(vec2 p) { return within(g0, p) && !(below && aloftAt(p)); }
#else
#define fineAt(p) within(g0, p)
#endif
float landH(vec2 p) { return fineAt(p) ? readH(h0, g0, p) : within(g1, p) ? readH(h1, g1, p) : readH(h2, g2, p); }
/** The fine land under any water: its height, and how deep the water over it stands (m; under 0: dry, by so much). */
// (a field's pool is none of that: the land itself is drawn as its water)
// Of which country the ground of a cell is, by its two bytes (255: of none, water). A field's pool is of the rice's: where it ends is told by its shore, and a bank among nothing but such cells had no country's green and was black, or the shore of another's.
int landOf(vec2 t) { return int(t.y) == 255 && int(t.x) == ${KIND.POOL} ? ${BIOMES.findIndex((b) => b.name === "Rice terraces")} : int(t.y); }
bool poolCell(ivec2 o) { return int(texelFetch(k0, o, 0).r * 255.0 + 0.5) == ${KIND.POOL}; }
bool wetCell(ivec2 o) { return int(texelFetch(k0, o, 0).g * 255.0 + 0.5) == 255 && !poolCell(o); }
/** How far (m) a place lies inside the edge of a field's pool, 4 at most (below 0: outside it); -9: no pool near. (Told at the land's points, which are 2 m apart, it is right between them to some centimetres: so the edge is a line.) */
float poolAt(vec2 p) { vec2 f = clamp((p - g0.xy) / g0.z, vec2(0.0), vec2(g0.w - 1.001)); ivec2 i = ivec2(floor(f)); vec2 u = f - vec2(i); bool any1 = false; float s = 0.0;
  for (int k = 0; k < 4; k++) { ivec2 o = i + ivec2(k & 1, k >> 1); float b = wetCell(o) ? 96.0 : texelFetch(n0, o, 0).b * 255.0; any1 = any1 || (b > 0.5 && b != 96.0); s += ((k & 1) == 1 ? u.x : 1.0 - u.x) * ((k >> 1) == 1 ? u.y : 1.0 - u.y) * (b - 128.0) / 32.0; } return any1 ? s : -9.0; }
vec2 bedAt(vec2 p) { vec2 f = clamp((p - g0.xy) / g0.z, vec2(0.0), vec2(g0.w - 1.001)); ivec2 i = ivec2(floor(f)); vec2 u = f - vec2(i); float top = -1e9, bed[4]; bool wet[4];
  for (int k = 0; k < 4; k++) { ivec2 o = i + ivec2(k & 1, k >> 1); float h = texelFetch(h0, o, 0).r; wet[k] = wetCell(o); bed[k] = h; if (wet[k]) { top = max(top, h); bed[k] = h - texelFetch(n0, o, 0).b * ${WADE.toFixed(1)}; } }
  float h = 0.0, deep = 0.0; for (int k = 0; k < 4; k++) { float w = ((k & 1) == 1 ? u.x : 1.0 - u.x) * ((k >> 1) == 1 ? u.y : 1.0 - u.y); h += w * bed[k]; deep += w * (top < -1e8 ? -9.0 : wet[k] ? top - bed[k] : min(-0.04, top - bed[k])); } return vec2(h, deep); }
/** How much of a place's weight those of the four cells round it have that are water: 1 among them, 0 where the last of them ends. (It was whether any of them is. On a bank hardly higher than the water the damp was
 * still dark at the cell's edge, and stopped there in a dead straight line: 10.735 km of 20261224, along z = 31100.) */
float wetBeside(vec2 p) { vec2 f = clamp((p - g0.xy) / g0.z, vec2(0.0), vec2(g0.w - 1.001)); ivec2 i = ivec2(floor(f)); vec2 u = f - vec2(i); return mix(mix(float(wetCell(i)), float(wetCell(i + ivec2(1, 0))), u.x), mix(float(wetCell(i + ivec2(0, 1))), float(wetCell(i + ivec2(1, 1))), u.x), u.y); }
/** The water's level at a place, or by it, within r m (-1e9: none). */
float levelBy(vec2 p, float r) { ivec2 o = ivec2(floor((p - g0.xy) / g0.z + 0.5)); if (wetCell(o)) return texelFetch(h0, o, 0).r;
  for (int k = 0; k < 16; k++) { float a = float(k) * 0.7854 + (k > 7 ? 0.39 : 0.0); ivec2 q = clamp(o + ivec2(round(vec2(cos(a), sin(a)) * r * (k > 7 ? 1.0 : 0.5) / g0.z)), ivec2(0), ivec2(int(g0.w) - 1)); if (wetCell(q)) return texelFetch(h0, q, 0).r; } return -1e9; }
vec4 landN(vec2 p) { return fineAt(p) ? textureLod(n0, ((p - g0.xy) / g0.z + 0.5) / g0.w, 0.0) : within(g1, p) ? textureLod(n1, ((p - g1.xy) / g1.z + 0.5) / g1.w, 0.0) : textureLod(n2, ((p - g2.xy) / g2.z + 0.5) / g2.w, 0.0); }
/** The biome's colours: 0 grass, 1 leaf, 2 earth; and 3, how tall its grass is, how much of it, how many flowers. */
/** (And beside them, in 7, the rocks' colours: one picture for both, for the land's shader has none to spare, limits.mjs.) */
vec4 biome(int b, int what) { return texelFetch(biomes, ivec2(what, b), 0); }`;

/** Columns of the table: 0 to 6 a biome's, 7 the rocks', 8 and 9 what is a region's own (floors.ts). */
const COLS = 10;
function tables() {
  const d = new Float32Array(COLS * 256 * 4);
  BIOMES.forEach((b, i) => {
    const earth = b.ground === "snow" ? "#e4ecf4" : b.earth;
    [b.grass, b.leaf, earth].forEach((c, j) => d.set([...lin(c).toArray(), 1], (i * COLS + j) * 4));
    d.set([Math.min(1, b.tall / 14), b.tufts, b.flowers, b.ground === "grass" || b.ground === "moss" ? 1 : b.ground === "soil" ? 0.5 : 0], (i * COLS + 3) * 4);
    // (its patches: colour and share of each; then how large they are, and how much grass grows in them)
    const [p, q] = floorOf(i);
    d.set([...lin(p[0]).toArray(), p[1]], (i * COLS + 4) * 4), d.set([...lin(q[0]).toArray(), q[1]], (i * COLS + 5) * 4), d.set([p[2], q[2], p[3], q[3]], (i * COLS + 6) * 4);
  });
  ROCKS.forEach((r, i) => d.set([...lin(r.color).toArray(), 1], (i * COLS + 7) * 4));
  BIOMES.forEach((_, i) => {
    const o = ownOf(i);
    d.set([...lin(o.stone ?? "#808080").toArray(), o.stone ? (o.share ?? 1) : 0], (i * COLS + 8) * 4), d.set([o.bare ?? 0, o.pure ?? 0, o.ripples ?? 0, o.plates ?? 0], (i * COLS + 9) * 4);
  });
  // (and once more for each country's floating islands, whose cells are marked: ../vista/aloft.ts)
  BIOMES.forEach((_, i) => [[0, 7], [8, COLS]].forEach(([a, b]) => d.copyWithin(((i + ALOFT) * COLS + a) * 4, (i * COLS + a) * 4, (i * COLS + b) * 4)));
  const t = new THREE.DataTexture(d, COLS, 256, THREE.RGBAFormat, THREE.FloatType);
  t.needsUpdate = true;
  return t;
}
/** Whether there is a film of water, as still as glass. */
const filmed = (k: number) => k === KIND.STILL || k === KIND.POOL;
/** One laying of a grid: its numbers, and the same on the card. */
export interface Laid {
  spec: GridSpec;
  heights: Float32Array;
  kinds: Uint8Array;
  nrm: Uint8Array;
  tex: [THREE.DataTexture, THREE.DataTexture, THREE.DataTexture];
  /** Of its squares of 16 x 16 cells, which have water in them. */
  pools: Uint8Array;
  /** How wrong its shape is with fewer points (wade.ts, `coarser`), for the whole grid; and the worst of the last. */
  off: Float32Array[];
  most: number;
}
/** The three grids. The fine and the middle one are laid anew as the walk goes on: each has a second laying, filled band by band
 * while the first is drawn, and then the two change places. */
/** For a check that looks on from behind us (main.ts, `watch`): keep what lies up to so many metres behind us, too. */
export const SPARE = { back: 0 };
export class Grids {
  now: Laid[];
  next: (Laid | null)[];
  private gl: WebGL2RenderingContext;
  constructor(private r: THREE.WebGLRenderer) {
    this.gl = r.getContext() as WebGL2RenderingContext;
    const make = (d: Float32Array | Uint8Array, n: number, f: THREE.PixelFormat, t: THREE.TextureDataType, l: THREE.MagnificationTextureFilter) => {
        const x = new THREE.DataTexture(d as Uint8Array<ArrayBuffer>, n, n, f, t);
        x.magFilter = l;
        x.minFilter = l;
        x.unpackAlignment = 1;
        x.needsUpdate = true;
        return x;
      },
      lay = (g: GridSpec): Laid => {
        const N = g.n * g.n,
          heights = new Float32Array(N),
          nrm = new Uint8Array(N * 4),
          kinds = new Uint8Array(N * 2);
        return { spec: { ...g }, heights, kinds, nrm, pools: new Uint8Array((g.n / BLOCK) ** 2), off: STEPS.map((k) => new Float32Array((g.n / (BLOCK * k)) ** 2)), most: 0, tex: [make(heights, g.n, THREE.RedFormat, THREE.FloatType, THREE.NearestFilter), make(nrm, g.n, THREE.RGBAFormat, THREE.UnsignedByteType, THREE.LinearFilter), make(kinds, g.n, THREE.RGFormat, THREE.UnsignedByteType, THREE.NearestFilter)] };
      };
    this.now = GRIDS.map(lay);
    this.next = [lay(GRIDS[0]), lay(GRIDS[1]), null];
    for (const l of [...this.now, ...this.next]) for (const t of l?.tex ?? []) r.initTexture(t);
    LAND.biomes.value = tables();
  }
  /** The laying being filled for a grid (the far one, the whole world, has only one). */
  back = (gi: number) => this.next[gi] ?? this.now[gi];
  /** A band a worker made goes into it, and straight on to the card. `only`: just its heights (0), slopes (1) or kinds (2), to spread it over frames. `live`: into the laying that is drawn, whose
   * place it has (a band that was sketched there, now in full): `mended` is to be said after it. */
  fill(gi: number, r0: number, r1: number, b: { h: Float32Array; nrm: Uint8Array; kind: Uint8Array; off?: Float32Array[] }, only?: number, live = false) {
    const l = live ? this.now[gi] : this.back(gi),
      n = l.spec.n,
      gl = this.gl;
    if (only !== 1 && only !== 2) b.off?.forEach((o, i) => l.off[i].set(o, (r0 / (BLOCK * STEPS[i])) * (n / (BLOCK * STEPS[i]))));
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    for (const [k, t, f, ty, d, all, per] of [[0, l.tex[0], gl.RED, gl.FLOAT, b.h, l.heights, 1], [1, l.tex[1], gl.RGBA, gl.UNSIGNED_BYTE, b.nrm, l.nrm, 4], [2, l.tex[2], gl.RG, gl.UNSIGNED_BYTE, b.kind, l.kinds, 2]] as const) {
      if (only !== undefined && k !== only) continue;
      (all as Float32Array).set(d, r0 * n * per);
      if (k === 2 && gi === 0)
        for (let r = r0; r < r1; r += BLOCK)
          for (let c = 0; c < n; c += BLOCK) {
            let got = 0;
            for (let y = 0; y < BLOCK && !got; y++) for (let x = 0; x < BLOCK && !got; x++) if (d[((r - r0 + y) * n + c + x) * 2 + 1] === 255 && d[((r - r0 + y) * n + c + x) * 2] !== KIND.POOL) got = 1;
            l.pools[(r / BLOCK) * (n / BLOCK) + c / BLOCK] = got;
          }
      this.r.state.bindTexture(gl.TEXTURE_2D, (this.r.properties.get(t) as { __webglTexture: WebGLTexture }).__webglTexture);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, r0, n, r1 - r0, f, ty, d);
    }
    this.r.state.unbindTexture();
  }
  /** Some of the land that is drawn is another now, where it lies. */
  mended(gi: 0 | 1) {
    this.tops.clear();
    this.now[gi].most = this.now[gi].off[2].reduce((a, v) => Math.max(a, v), 0);
    this.changes++;
  }
  /** A grid's next laying is whole: draw from it. */
  swap(gi: number, spec: GridSpec, /** For the far one: what a worker found out about it (`farther`); a fifth of a second's work, and to be done here if nobody has. */ world?: Float32Array[]) {
    const b = this.next[gi];
    if (b) (this.next[gi] = this.now[gi]), (this.now[gi] = b);
    this.now[gi].spec = { ...spec };
    this.tops.clear();
    if (gi < 2) this.now[gi].most = this.now[gi].off[2].reduce((a, v) => Math.max(a, v), 0);
    else this.world = world ?? farther(this.now[2].heights, spec);
    Object.assign(GRIDS[gi], spec);
    this.place();
  }
  /** The same for the far grid (`farther` in wade.ts). */
  private world: Float32Array[] = [];
  /** How wrong (m) a patch would be, from the origin at x, z and `s` metres wide, drawn as it is, in so many squares a side. */
  off = (x: number, z: number, s: number, squares = 32) => {
    const sp = s / squares,
      w = BLOCK * sp,
      /** The worst of all the blocks it lies on, of a table with `m` of them to a row. (A grid is laid in steps of 64 cells, so the larger blocks need not begin where a patch does.) */
      worst = (T: Float32Array, m: number, x0: number, z0: number) => {
        let e = 0;
        const c0 = Math.floor(x0 / w + 0.01), c1 = Math.min(m, Math.ceil((x0 + s) / w - 0.01)), r1 = Math.min(m, Math.ceil((z0 + s) / w - 0.01));
        for (let r = Math.floor(z0 / w + 0.01); r < r1; r++) for (let c = c0; c < c1; c++) if (T[r * m + c] > e) e = T[r * m + c];
        return e;
      };
    let e = 0;
    x += this.origin.x;
    z += this.origin.z;
    for (const gi of [0, 1]) {
      const { spec: g, off, most } = this.now[gi],
        W = g.cell * g.n,
        x0 = x - g.x0,
        z0 = z - g.z0;
      if (x0 >= W || z0 >= W || x0 + s <= 0 || z0 + s <= 0) continue;
      const k = STEPS.indexOf(sp / g.cell);
      if (sp <= g.cell) continue;
      if (k < 0) e = Math.max(e, most);
      else if (x0 < 0 || z0 < 0 || x0 + s > W || z0 + s > W) e = Math.max(e, most);
      else e = Math.max(e, worst(off[k], W / w, x0, z0));
    }
    if (sp >= 128) {
      const X0 = (this.now[2].spec.cell * this.now[2].spec.n) / 2 - ROOT / 2,
        T = this.world[Math.log2(sp / 128)];
      if (!T) return 1e9; // (too coarse for anything)
      e = Math.max(e, worst(T, ROOT / w, x - X0, z - X0));
    }
    return e;
  };
  /** Counts the times the land or its place in the scene has changed. */
  changes = 0;
  private tops = new Map<number, number>();
  private points = new Float64Array(81);
  /** The highest the land stands in a square (m; from the origin, `s` metres wide): from points of the grids it lies in, and what may stand up between them. */
  top = (x: number, z: number, s: number) => {
    x += this.origin.x;
    z += this.origin.z;
    // (squares of one size lie at least 32 m apart, and there are thirteen sizes)
    const key = ((Math.round(x / 32) + 8192) * 32768 + Math.round(z / 32) + 8192) * 16 + Math.log2(s / 32);
    let t = this.tops.get(key);
    if (t === undefined) {
      t = -1e9;
      const n = 8,
        H = this.points;
      for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) t = Math.max(t, (H[r * 9 + c] = this.land(x + (c / n) * s, z + (r / n) * s)));
      // (between points: as much again as the land falls and rises from one to the next)
      let step = 0;
      for (let r = 0; r <= n; r++) for (let c = 0; c < n; c++) step = Math.max(step, Math.abs(H[r * 9 + c] - H[r * 9 + c + 1]), Math.abs(H[c * 9 + r] - H[c * 9 + 9 + r]));
      t += 0.6 * step + 1;
      if (this.tops.size > 20000) this.tops.clear();
      this.tops.set(key, t);
    }
    return t;
  };
  origin = { x: 0, z: 0 };
  /** Where a grid lies from the origin, as the shaders are told. */
  at = (s: GridSpec) => new THREE.Vector4(s.x0 - this.origin.x, s.z0 - this.origin.z, s.cell, s.n);
  /** Say where everything lies from the origin (after a swap, or when the origin has moved). */
  place() {
    this.changes++;
    this.now.forEach(({ spec: s, tex }, i) => {
      const U = LAND as any;
      (U[`h${i}`].value = tex[0]), (U[`n${i}`].value = tex[1]), (U[`k${i}`].value = tex[2]);
      U[`g${i}`].value.set(s.x0 - this.origin.x, s.z0 - this.origin.z, s.cell, s.n);
    });
    LAND.world.value.x = this.origin.x;
    LAND.world.value.y = this.origin.z;
  }
  /** The world's own map of which rock lies where. */
  rock(rock: Uint8Array, n: number, cell: number) {
    const t = new THREE.DataTexture(rock as Uint8Array<ArrayBuffer>, n, n, THREE.RedFormat, THREE.UnsignedByteType);
    t.unpackAlignment = 1;
    t.needsUpdate = true;
    LAND.rocks.value = t;
    LAND.world.value.z = n * cell;
  }
  /** Whether anything grassy grows in a square of the fine land (from the origin). */
  grassy = (x: number, z: number, s: number) => {
    const { spec: g, kinds } = this.now[0],
      c0 = Math.floor((x + this.origin.x - g.x0) / g.cell) - 1,
      r0 = Math.floor((z + this.origin.z - g.z0) / g.cell) - 1,
      n = Math.ceil(s / g.cell) + 2;
    for (let r = Math.max(0, r0); r <= Math.min(g.n - 1, r0 + n); r++) for (let c = Math.max(0, c0); c <= Math.min(g.n - 1, c0 + n); c++) if (kinds[(r * g.n + c) * 2 + 1] !== 255 && kinds[(r * g.n + c) * 2] <= KIND.CONIFER) return true;
    return false;
  };
  /** Whether there is water in a square of the fine land (from the origin; or right beside it), as far as squares of 32 x 32 cells tell, or of 16 x 16. */
  wet = (x: number, z: number, s: number, squares = 32) => {
    const { spec: g, pools } = this.now[0],
      m = g.n / BLOCK,
      k = squares / BLOCK,
      at = (v: number) => Math.max(0, Math.min(m / k - 1, Math.floor(v / (g.cell * squares)))) * k;
    for (let r = at(z + this.origin.z - g.z0 - 8), r1 = at(z + this.origin.z - g.z0 + s + 8) + k; r < r1; r++) for (let c = at(x + this.origin.x - g.x0 - 8), c1 = at(x + this.origin.x - g.x0 + s + 8) + k; c < c1; c++) if (pools[r * m + c]) return true;
    return false;
  };
  /** The biome at a world place near us (255: water, or too far to say). */
  kind(x: number, z: number) {
    const { spec: g, kinds } = this.now[0],
      c = Math.floor((x - g.x0) / g.cell),
      r = Math.floor((z - g.z0) / g.cell);
    const b = c < 0 || r < 0 || c >= g.n || r >= g.n ? 255 : kinds[(r * g.n + c) * 2 + 1];
    return b === 255 ? b : b & (ALOFT - 1);
  }
  /** Whether there is only a film of water there, that one walks through (regions.ts). */
  film(x: number, z: number) {
    const { spec: g, kinds } = this.now[0],
      c = Math.floor((x - g.x0) / g.cell),
      r = Math.floor((z - g.z0) / g.cell);
    return c >= 0 && r >= 0 && c < g.n && r < g.n && filmed(kinds[(r * g.n + c) * 2]);
  }
  /** Whether that is in a field's water, by the land's nearest point: nobody who goes along the road's bank steps down into it. */
  flooded(x: number, z: number) {
    const { spec: g, kinds } = this.now[0], c = Math.round((x - g.x0) / g.cell), r = Math.round((z - g.z0) / g.cell);
    return c >= 0 && r >= 0 && c < g.n && r < g.n && kinds[(r * g.n + c) * 2] === KIND.POOL;
  }
  /** The level of the first film of water on the way from a place to the eye, as far as anybody there can be mirrored in it (undefined: none): a film lies level, all of it. */
  pool(x: number, z: number, ex: number, ez: number) {
    const { spec: g, heights, kinds } = this.now[0];
    for (let k = 0; k <= 24; k++) {
      const t = (k / 24) * 0.75,
        c = Math.floor((x + (ex - x) * t - g.x0) / g.cell),
        r = Math.floor((z + (ez - z) * t - g.z0) / g.cell);
      if (c >= 0 && r >= 0 && c < g.n && r < g.n && filmed(kinds[(r * g.n + c) * 2])) return heights[r * g.n + c];
    }
    return undefined;
  }
  /** Whether there is a field's pool in a square of the fine land (world). */
  pooled(x: number, z: number, size: number) {
    const { spec: g, kinds } = this.now[0], c0 = Math.max(0, Math.floor((x - g.x0) / g.cell) - 1), c1 = Math.min(g.n, Math.ceil((x + size - g.x0) / g.cell) + 1), r0 = Math.max(0, Math.floor((z - g.z0) / g.cell) - 1), r1 = Math.min(g.n, Math.ceil((z + size - g.z0) / g.cell) + 1);
    for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) if (kinds[(r * g.n + c) * 2] === KIND.POOL) return true;
    return false;
  }
  private anyFilm = { of: -1, is: false };
  /** Whether there is any of it on the fine land laid now. */
  filmy() {
    if (this.anyFilm.of !== this.changes) {
      const { kinds } = this.now[0];
      let is = false;
      for (let i = 0; i < kinds.length && !is; i += 2) is = filmed(kinds[i]);
      this.anyFilm = { of: this.changes, is };
    }
    return this.anyFilm.is;
  }
  /** Whether a point of the fine land is a floating island's. */
  private aloft = (kinds: Uint8Array, i: number) => kinds[i * 2 + 1] >= ALOFT && (kinds[i * 2 + 1] !== 255 || kinds[i * 2] >= ALOFT);
  /** Whether it is an island's top that lies at a world place. */
  isle(x: number, z: number) {
    const { spec: g, kinds } = this.now[0], c = Math.floor((x - g.x0) / g.cell), r = Math.floor((z - g.z0) / g.cell);
    return c >= 0 && r >= 0 && c < g.n && r < g.n && this.aloft(kinds, r * g.n + c);
  }
  /** Whether a place lies at the very edge of a floating island or beyond it, where the fine land still tells its height. */
  ledge(x: number, z: number) {
    const { spec: g, kinds } = this.now[0], c = Math.floor((x - g.x0) / g.cell), r = Math.floor((z - g.z0) / g.cell);
    if (c < 0 || r < 0 || c >= g.n - 1 || r >= g.n - 1) return false;
    return [0, 1, g.n, g.n + 1].some((o) => { const i = r * g.n + c + o; return this.aloft(kinds, i) && (kinds[i * 2] & (ALOFT - 1)) === KIND.SAND; });
  }
  /** How deep the water is at a world place near us (m, 0 on land): as the shader has it, from the nearest of the fine land's points. */
  deep(x: number, z: number) {
    const { spec: g, kinds, nrm } = this.now[0], c = Math.round((x - g.x0) / g.cell), r = Math.round((z - g.z0) / g.cell), i = r * g.n + c;
    return c < 0 || r < 0 || c >= g.n || r >= g.n || kinds[i * 2 + 1] !== 255 ? 0 : (nrm[i * 4 + 2] / 255) * WADE;
  }
  /** The same between the points, not in steps (somebody who walked in the water went up and down by what one point is deeper than the next). */
  bed(x: number, z: number) {
    const { spec: g } = this.now[0], u = (x - g.x0) / g.cell, v = (z - g.z0) / g.cell, c = Math.floor(u), r = Math.floor(v), a = u - c, b = v - r, d = (i: number, j: number) => this.deep(g.x0 + (c + i) * g.cell, g.z0 + (r + j) * g.cell);
    return (d(0, 0) * (1 - a) + d(1, 0) * a) * (1 - b) + (d(0, 1) * (1 - a) + d(1, 1) * a) * b;
  }
  /** The land's height, under a floating island if there is one. */
  land = (x: number, z: number) => this.height(x, z, true);
  /** The surface's height (m) at a world place: on a floating island, if there is one (`below`: under it). */
  height(x: number, z: number, below = false) {
    for (let gi = 0; gi < 3; gi++) {
      const { spec: g, heights: H, kinds: K } = this.now[gi],
        u = (x - g.x0) / g.cell,
        v = (z - g.z0) / g.cell;
      if (gi < 2 && (u < 1 || v < 1 || u > g.n - 3 || v > g.n - 3)) continue;
      const c = Math.max(0, Math.min(g.n - 2, Math.floor(u))),
        r = Math.max(0, Math.min(g.n - 2, Math.floor(v))),
        i = r * g.n + c;
      if (below && !gi && (this.aloft(K, i) || this.aloft(K, i + 1) || this.aloft(K, i + g.n) || this.aloft(K, i + g.n + 1))) continue;
      const a = Math.max(0, Math.min(1, u - c)),
        b = Math.max(0, Math.min(1, v - r));
      return (H[i] * (1 - a) + H[i + 1] * a) * (1 - b) + (H[i + g.n] * (1 - a) + H[i + g.n + 1] * a) * b;
    }
    return 0;
  }
}

/** A patch: N x N squares and a skirt round its edge, to hide the cracks between patches of different detail. */
function patch(N: number) {
  const v: number[] = [],
    idx: number[] = [],
    edge: number[] = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) v.push(i / N, 0, j / N);
  for (let i = 0; i <= N; i++) edge.push(i);
  for (let j = 1; j <= N; j++) edge.push(j * (N + 1) + N);
  for (let i = N - 1; i >= 0; i--) edge.push(N * (N + 1) + i);
  for (let j = N - 1; j >= 0; j--) edge.push(j * (N + 1));
  const base = v.length / 3;
  for (const e of edge) v.push(v[e * 3], 1, v[e * 3 + 2]);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i;
      idx.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1);
    }
  for (let k = 0; k < edge.length - 1; k++) idx.push(edge[k], base + k, edge[k + 1], edge[k + 1], base + k, base + k + 1);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.setIndex(idx);
  return g;
}

/** What the ground looks like where it is what: the rules, for the shader. */
const K = Object.fromEntries(Object.entries(KIND)) as Record<keyof typeof KIND, number>;
/** The colour of seed heads on grass of a colour. (Green grass has pale brown ones. Golden or red grass keeps its own hue in them: else golden plains turned brown and poppies pink as one came near.) */
export const HEADED = "vec3 headed(vec3 c) { return mix(mix(vec3(0.5, 0.41, 0.29), c * 1.7, 0.45), c * 1.06, smoothstep(0.08, 0.36, (c.r - c.g) / max(c.r, 0.001))); }";
const GROUND = `
uniform vec3 alpine, scree, snow, shore, wayC; uniform float floors, lens;
// g, l: the grass and the leaves of the biomes round about; woods: how thick the wood stands (0 to 1).
vec3 kindColour(int k, int b, vec3 stone, vec3 g, vec3 l, float woods, out float grass, out float wet) {
  vec3 e = biome(b, 2).rgb; grass = 0.0; wet = 0.0;
  if (k <= ${K.CONIFER} || k == ${K.POOL}) { grass = 1.0 - 0.4 * woods; vec3 f = mix(g * 0.8, l * 0.8, 0.4); f = mix(f, vec3(dot(f, vec3(0.3, 0.6, 0.1))) * vec3(1.05, 1.1, 0.75), 0.35); if (k == ${K.ALPINE}) { grass *= 0.8; g = mix(g, alpine, 0.35); } return mix(g, f, woods); }
  if (k == ${K.ROCK}) return stone;
  if (k == ${K.SCREE}) return mix(scree, stone, 0.5);
  if (k == ${K.SNOW}) return snow;
  if (k == ${K.RIVER} || k == ${K.LAKE} || k == ${K.STILL}) { wet = 1.0; return e * 0.6; }
  if (k == ${K.PATH}) return wayC;
  if (k == ${K.SHORE}) return mix(shore, e, 0.5);
  return e;
}
/** Where grass is in seed, and how much of it (0 to 0.6), and the colour of the heads. */
float seeding(vec2 wp) { return 0.62 * clamp(vn3(vec3(wp.x / 13.0, wp.y / 10.0, 5.0)) * 1.7 - 0.72, 0.0, 1.0); }
${HEADED}
/** Grass changes in long drifts: straw, green, rust. (Their noise sits on a square lattice, which shows as diamonds on a far slope: so it is bent.) */
vec3 drifts(vec3 c, vec2 wp) {
  vec2 w = wp + 46.0 * (vec2(vn3(vec3(wp / 71.0, 61.0)), vn3(vec3(wp / 71.0, 67.0))) - 0.5) + 17.0 * (vec2(vn3(vec3(wp / 19.0, 63.0)), vn3(vec3(wp / 19.0, 69.0))) - 0.5);
  float a = vn3(vec3(w / 31.0, 21.0)), b = vn3(vec3(w / 13.0, 22.0)), g = 0.6 * vn3(vec3(w / 90.0, 24.0)) + 0.4 * vn3(vec3(w.yx / 37.0, 28.0));
  vec3 d = mix(c, vec3(dot(c, vec3(0.4))) * vec3(1.18, 0.98, 0.52), 0.4 * smoothstep(0.42, 0.75, a)); d = mix(d, c * vec3(0.72, 0.86, 0.72), 0.6 * smoothstep(0.52, 0.76, g)); return mix(d, dot(c, vec3(0.45)) * vec3(1.35, 0.8, 0.42), 0.22 * smoothstep(0.62, 0.85, b)); }
/** The ground at a place: its colour, how grassy it is, how much of it is water. The kinds in the four cells round it, mixed; the
 * line between them wanders and frays, as a brush would leave it. */
vec3 groundAt(vec2 p, float d, vec3 stone, out float grass, out float wet) {
  vec2 w0 = p + world.xy, q = p; if (d < 260.0) q += 1.7 * (vec2(vn3(vec3(w0 * 0.33, 33.0)), vn3(vec3(w0 * 0.33, 41.0))) - 0.5) + 0.7 * (vec2(vn3(vec3(w0 * 1.7, 13.0)), vn3(vec3(w0 * 1.7, 21.0))) - 0.5);
  bool fine = fineAt(q), up = false; vec4 g = fine ? g0 : within(g1, q) ? g1 : g2; vec2 f = (q - g.xy) / g.z; if (!fine) f += (vec2(vn3(vec3(w0 / g.z * 1.3, 3.0)), vn3(vec3(w0 / g.z * 1.3, 8.0))) - 0.5) * 1.1;
  // one biome's green goes over into the next's across some tens of metres, not at a line
  vec3 gr = vec3(0.0), le = vec3(0.0); vec4 fa = vec4(0.0), fb = vec4(0.0), fz = vec4(0.0); float soft = 0.0, got = 0.0; int had = -1; vec3 gr1 = vec3(0.0), le1 = vec3(0.0); float wide = fine ? 26.0 : g.z * 1.4, turn1 = 6.2832 * vn3(vec3(w0 / wide * 0.9, 17.0));
  for (int k = 0; k < 5; k++) { float a = turn1 + float(k) * 2.5133; vec2 s = p + (k == 0 ? vec2(0.0) : vec2(cos(a), sin(a)) * wide * (0.45 + 0.75 * vn3(vec3(w0 / wide * 2.3, float(k) * 5.0)))); ivec2 o = ivec2(floor((s - g.xy) / g.z)); int b = landOf((fine ? texelFetch(k0, clamp(o, ivec2(0), ivec2(int(g0.w) - 1)), 0) : g == g1 ? texelFetch(k1, clamp(o, ivec2(0), ivec2(int(g1.w) - 1)), 0) : texelFetch(k2, clamp(o, ivec2(0), ivec2(int(g2.w) - 1)), 0)).rg * 255.0 + 0.5); /* (no colours of the land below come up on to an island, nor the other way) */ if (k == 0) up = b == 255 ? fine && aloftCell(o) : b > 127; if (b != 255 && (!fine || (b > 127) == up)) { if (b != had) { gr1 = biome(b, 0).rgb; le1 = biome(b, 1).rgb; had = b; } gr += gr1; le += le1; got += 1.0; } }
  gr /= max(got, 1.0); le /= max(got, 1.0); vec4 ln = landN(p); float woods = smoothstep(0.08, 0.7, ln.a + 0.25 * (vn3(vec3(w0 / 11.0, 27.0)) - 0.5));
  ivec2 i = ivec2(floor(f)); vec2 u = smoothstep(0.18, 0.82, f - vec2(i)); vec3 c = vec3(0.0); grass = wet = 0.0; float dry = 0.0; vec3 dc = vec3(0.0);
  int bs = 255; vec2 ts[4]; for (int k = 0; k < 4; k++) { ivec2 o = i + ivec2(k & 1, k >> 1); vec2 t = (fine ? texelFetch(k0, o, 0) : g == g1 ? texelFetch(k1, o, 0) : texelFetch(k2, clamp(o, ivec2(0), ivec2(int(g2.w) - 1)), 0)).rg * 255.0 + 0.5; ts[k] = t; if (landOf(t) != 255) bs = landOf(t); }
  // (on a narrow bank all five may lie in water: then it has the colours of the land beside it, and is not black)
  if (got < 0.5 && bs != 255) { gr = biome(bs, 0).rgb; le = biome(bs, 1).rgb; }
  // (the same kind again, as nearly everywhere, has the same colour)
  vec3 x = vec3(0.0); float a = 0.0, b = 0.0; vec2 tw = vec2(-1.0); int bw = -1;
  for (int k = 0; k < 4; k++) {
    vec2 t = ts[k]; float w = ((k & 1) == 1 ? u.x : 1.0 - u.x) * ((k >> 1) == 1 ? u.y : 1.0 - u.y); int bi = landOf(t); if (bi == 255) bi = bs == 255 ? 0 : bs;
    if (k == 0 || t != tw || bi != bw) { x = kindColour(int(t.x) & 127, bi, stone, gr, le, woods, a, b); if (fine && b > 0.5) { float a1, b1; x = kindColour(${K.SHORE}, bi, stone, gr, le, woods, a1, b1); } tw = t; bw = bi; } if (b < 0.5) { dc += x * w; dry += w; } c += x * w; grass += a * w; wet += b * w;
    int ki = int(t.x); if (b < 0.5) soft += w * (ki <= ${K.CONIFER} || ki == ${K.SAND} ? 1.0 : ki == ${K.SCREE} ? 0.75 : 0.0);
  }
  // (of one country at each place, not of several mixed: their patches are of other sizes, and mixed sizes tear the pattern where a cell ends. Its border wanders by some tens of metres, and frays)
  if (floors > 0.5 && soft > 0.01) {
    vec2 s = p + 1.7 * (q - p) + wide * (1.1 * (vec2(vn3(vec3(w0 / wide * 0.8, 51.0)), vn3(vec3(w0 / wide * 0.8, 53.0))) - 0.5) + 0.4 * (vec2(vn3(vec3(w0 / wide * 3.1, 55.0)), vn3(vec3(w0 / wide * 3.1, 57.0))) - 0.5));
    ivec2 o = ivec2(floor((s - g.xy) / g.z)); int b = landOf((fine ? texelFetch(k0, clamp(o, ivec2(0), ivec2(int(g0.w) - 1)), 0) : g == g1 ? texelFetch(k1, clamp(o, ivec2(0), ivec2(int(g1.w) - 1)), 0) : texelFetch(k2, clamp(o, ivec2(0), ivec2(int(g2.w) - 1)), 0)).rg * 255.0 + 0.5);
    if (b == 255 || (fine && (b > 127) != up)) b = bs; if (b != 255) { fa = biome(b, 4); fb = biome(b, 5); fz = biome(b, 6); }
  }
  // (not on a wall of rock: seen from above there is little of it, and from the side a patch would be a long dash)
  { vec2 nh = ln.rg * 2.0 - 1.0; soft *= 1.0 - smoothstep(0.26, 0.5, dot(nh, nh)); }
  // the country's own floor (floors.ts): two kinds of patches, whose borders wander; so far off that they would be specks, their mean
  if (soft > 0.01 && fa.a + fb.a > 0.01) {
    vec3 A = fa.rgb, B = fb.rgb; /* (the picture's own grade makes strong colours stronger: here they are earth) */ A = mix(vec3(dot(A, vec3(0.3, 0.59, 0.11))), A, 0.66); B = mix(vec3(dot(B, vec3(0.3, 0.59, 0.11))), B, 0.66); vec2 bend = 0.55 * (vec2(vn3(vec3(w0 / fz.x * 2.1, 85.0)), vn3(vec3(w0 / fz.x * 2.1, 87.0))) - 0.5);
    float na = 0.0, nb = 0.0; /* (only for a kind there is) */ if (fa.a >= 0.01) na = 0.52 * vn3(vec3(w0 / fz.x + bend, 81.0)) + 0.3 * vn3(vec3(w0 / fz.x * 2.7, 83.0)) + 0.18 * vn3(vec3(w0 / fz.x * 7.9, 84.0)); if (fb.a >= 0.01) nb = 0.52 * vn3(vec3(w0.yx / fz.y - bend, 91.0)) + 0.3 * vn3(vec3(w0 / fz.y * 2.7, 93.0)) + 0.18 * vn3(vec3(w0 / fz.y * 7.9, 94.0));
    float ma = mix(smoothstep(-0.07, 0.07, na - mix(0.7, 0.3, fa.a)), fa.a, smoothstep(150.0, 600.0, d / fz.x)) * step(0.01, fa.a), mb = mix(smoothstep(-0.07, 0.07, nb - mix(0.7, 0.3, fb.a)), fb.a, smoothstep(150.0, 600.0, d / fz.y)) * step(0.01, fb.a), sh = 0.84 + 0.32 * vn3(vec3(w0 / 3.7, 95.0));
    ma *= 0.86 * soft; mb *= 0.86 * soft; vec3 dcA = mix(mix(c, A * sh, ma), B * sh, mb); dc = mix(mix(dc, A * sh * dry, ma), B * sh * dry, mb); c = dcA; grass *= (1.0 - ma * (1.0 - fz.z)) * (1.0 - mb * (1.0 - fz.w));
  }
  return dry > 0.02 && !fine ? dc / dry : c; // (on the fine land the bed is drawn, and goes dark into the water)
}
/** Whether there is rock or scree in the cells round a place (or beside them: the borders wander by a cell). */
bool stonyAt(vec2 p) { bool fine = fineAt(p); vec4 g = fine ? g0 : within(g1, p) ? g1 : g2; ivec2 i = ivec2(floor((p - g.xy) / g.z)); for (int k = 0; k < 9; k++) { ivec2 o = clamp(i + ivec2(k % 3, k / 3) * (fine ? 2 : 1) - (fine ? 1 : 0), ivec2(0), ivec2(int(g.w) - 1)); int t = int((fine ? texelFetch(k0, o, 0) : g == g1 ? texelFetch(k1, o, 0) : texelFetch(k2, o, 0)).r * 255.0 + 0.5); if (t == ${K.ROCK} || t == ${K.SCREE}) return true; } return false; }
/** What is a region's own (floors.ts, Own): its stone and how much of it, and its habits; and how much lava there is (its cells' corners mixed). */
float glass = 0.0;
void ownAt(vec2 p, out vec4 st, out vec4 how, out float hot) { st = how = vec4(0.0); hot = glass = 0.0; bool fine = fineAt(p); vec4 g = fine ? g0 : within(g1, p) ? g1 : g2; vec2 f = (p - g.xy) / g.z; ivec2 i = ivec2(floor(f)), top = ivec2(int(g.w) - 1); vec2 u = f - vec2(i); float got = 0.0; int had = -1; vec4 st1 = vec4(0.0), how1 = vec4(0.0);
  for (int k = 0; k < 4; k++) { ivec2 o = clamp(i + ivec2(k & 1, k >> 1), ivec2(0), top); vec2 t = (fine ? texelFetch(k0, o, 0) : g == g1 ? texelFetch(k1, o, 0) : texelFetch(k2, o, 0)).rg * 255.0 + 0.5; float w = ((k & 1) == 1 ? u.x : 1.0 - u.x) * ((k >> 1) == 1 ? u.y : 1.0 - u.y); if (int(t.x) == ${K.LAVA}) hot += w; if (int(t.x) == ${K.STILL} || int(t.x) == ${K.POOL}) glass += w; int own = landOf(t); if (own != 255) { if (own != had) { st1 = biome(own, 8); how1 = biome(own, 9); had = own; } st += w * st1; how += w * how1; got += w; } }
  if (got > 0.0) { st /= got; how /= got; } }
/** Which rock lies here. The world knows it by squares of some 200 m: their borders are bent and frayed, and one goes over into the next. */
/** The great canyon's rock, by how far below its rim (m, less than 0): the same bands through both walls and all that stands between them. */
uniform float rimY;
vec3 bandsAt(float h) {
  vec3 c = mix(vec3(0.93, 0.8, 0.55), vec3(0.86, 0.66, 0.42), smoothstep(-30.0, -40.0, h));
  c = mix(c, mix(vec3(0.71, 0.47, 0.24), vec3(0.86, 0.68, 0.42), smoothstep(-46.0, -76.0, h)), smoothstep(-38.0, -45.0, h));
  c = mix(c, vec3(0.34, 0.39, 0.29), smoothstep(-78.0, -92.0, h)); c = mix(c, vec3(0.57, 0.4, 0.43), smoothstep(-118.0, -123.0, h)); // (in the shade the sky adds its blue: lilac is told as nearly rose)
 
  c = mix(c, mix(vec3(0.68, 0.42, 0.18), vec3(0.36, 0.42, 0.3), smoothstep(-200.0, -236.0, h)), smoothstep(-168.0, -190.0, h));
  c = mix(c, mix(vec3(0.53, 0.27, 0.3), vec3(0.43, 0.21, 0.24), smoothstep(-266.0, -306.0, h)), smoothstep(-240.0, -262.0, h)); return mix(c, vec3(0.13, 0.09, 0.15), smoothstep(-306.0, -326.0, h)); }
vec3 stoneAt(vec2 p) {
  ivec2 n = textureSize(rocks, 0); vec2 w = p + world.xy, f = vec2(w.x, world.z - w.y) / world.z * vec2(n) - 0.5;
  f += 1.15 * (vec2(vn3(vec3(w / 190.0, 71.0)), vn3(vec3(w / 190.0, 77.0))) - 0.5) + 0.5 * (vec2(vn3(vec3(w / 47.0, 73.0)), vn3(vec3(w / 47.0, 79.0))) - 0.5) + 0.16 * (vec2(vn3(vec3(w / 11.0, 75.0)), vn3(vec3(w / 11.0, 81.0))) - 0.5);
  ivec2 i = ivec2(floor(f)); vec2 u = smoothstep(0.3, 0.7, f - vec2(i)); vec3 c = vec3(0.0);
  for (int k = 0; k < 4; k++) { ivec2 o = clamp(i + ivec2(k & 1, k >> 1), ivec2(0), n - 1); c += ((k & 1) == 1 ? u.x : 1.0 - u.x) * ((k >> 1) == 1 ? u.y : 1.0 - u.y) * biome(int(texelFetch(rocks, o, 0).r * 255.0 + 0.5), 7).rgb; }
  return c; }`;

/** What the ground is like, for other shaders (the grass asks it for its colour). */
export const OWN = { /** How high the great canyon's rim lies. */ rimY: { value: -1e5 }, alpine: { value: lin("#a8a56e") }, scree: { value: lin("#a49d93") }, snow: { value: lin("#e9eff4") }, shore: { value: lin("#b0a48a") }, wayC: { value: lin("#9a8466") }, /** Whether each country has its own floor. */ floors: { value: 1 }, /** For a check (walk.mjs dome): what goes by how far off a place is, or how small it is in the picture, takes it for so many times as much. */ lens: { value: 1 } };
export const groundShader = { code: GROUND, uniforms: OWN };

/** The land's mesh. `near`: the camera (from the origin) and which way it looks; call `aim` each frame. `squares`: how many a side a patch has, 32 or 16. (With 16 one rough
 * place makes less of the land round it fine: some 0.6 of the triangles for the same shape, in more patches.) */
export function terrain(lit: <M extends THREE.Material>(m: M) => M, sky: Record<string, THREE.IUniform>, skyAt: string, squares = 32) {
  const g = patch(squares),
    most = squares < 32 ? 5200 : 2600,
    at = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute("patchAt", at);
  const m = new THREE.MeshLambertMaterial(),
    own = OWN;
  const swap = (s: string, a: string, b: string) => {
    if (!s.includes(a)) throw new Error(`three's shader has no ${a.slice(0, 40)}`);
    return s.replace(a, b);
  };
  const land = `attribute vec4 patchAt; attribute vec3 rimN; uniform vec4 edged; varying vec2 vP2; varying vec3 vAt; varying vec4 vRim; varying float vBed, vBelow; float gives = 0.0;
#define BELOW
${READ}
    // (patchAt.w: 1, there is water in it, or by it; 2, there is a floating island over it; 3, both; -1, it is the top of such an island, a net of points with heights of their own; -2, a band along the edge of a field, rims.ts, which grows out of the flat land)
    vec3 placed() { vec2 p = patchAt.xy + position.xz * patchAt.z; vP2 = p; vBelow = 0.0; vRim = vec4(0.0); if (patchAt.w < -1.5) { p = patchAt.xy + position.xz; vP2 = p; vBed = 1.0; float up = 1.0 - smoothstep(0.55 * edged.z, 0.95 * edged.z, distance(p, edged.xy)); vRim = vec4(rimN * up, 1.0); return vec3(p.x, mix(readH(h0, g0, p) + 0.015, position.y, up), -p.y); }
      if (patchAt.w < -0.5) { vBed = 1.0; return vec3(p.x, position.y, -p.y); }
      float sp = patchAt.z / ${squares}.0; below = patchAt.w > 1.5; vBelow = below ? 1.0 : 0.0; vBed = sp < 12.0 && fineAt(p) ? 1.0 : 0.0; float h = vBed > 0.5 ? (mod(patchAt.w, 2.0) > 0.5 ? bedAt(p).x : readH(h0, g0, p)) : sp < 90.0 && within(g1, p) ? readH(h1, g1, p) : readH(h2, g2, p);
      // (under such a band it sinks away, most at the foot of a bank, where its own points, 2 m apart, stand out over the shore. In the water it gives way no further than a triangle of its own inside where the band ends, rims.ts: that was a line in the water)
      if (vBed > 0.5 && patchAt.w < 1.5 && distance(p, edged.xy) < edged.z) { float e = poolAt(p); if (e > -8.0) gives = smoothstep(-4.0, -3.2, e) * smoothstep(2.95, 2.6, e) * (1.0 - smoothstep(0.9 * edged.z, edged.z, distance(p, edged.xy))), h -= 0.65 * smoothstep(-2.7, -1.0, e) * smoothstep(0.2, -0.5, e) * (1.0 - smoothstep(0.55 * edged.z, 0.95 * edged.z, distance(p, edged.xy))); }
      return vec3(p.x, h - position.y * (sp * 1.5 + 1.0), -p.y); }\n`;
  /** The water by us: level, over the fine land's bed; shown where that lies lower. (Further off the land's mesh is the water's surface too.) */
  const pool = `attribute vec4 patchAt; varying vec2 vP2, vRun; varying vec3 vAt; varying float vBed; ${READ}
    // which way it runs (m/s): down its own slope; a lake has none
    vec2 runs(vec2 p) { float c = levelBy(p, 4.0), e = levelBy(p + vec2(8.0, 0.0), 4.0), w = levelBy(p - vec2(8.0, 0.0), 4.0), n = levelBy(p + vec2(0.0, 8.0), 4.0), s = levelBy(p - vec2(0.0, 8.0), 4.0); if (c < -1e8) return vec2(0.0);
      if (e < -1e8) e = c; if (w < -1e8) w = c; if (n < -1e8) n = c; if (s < -1e8) s = c; vec2 g = vec2(w - e, s - n) / 16.0; float l = length(g); return l < 0.0002 ? vec2(0.0) : g / l * min(2.2, 0.45 + 9.0 * sqrt(l)) * smoothstep(0.0002, 0.0012, l); }
    vec3 placed() { vec2 p = patchAt.xy + position.xz * patchAt.z; float sp = patchAt.z / ${squares}.0; vP2 = p; vBed = sp; vRun = runs(p); return vec3(p.x, within(g0, p) ? levelBy(p, max(4.0, sp)) : -1e9, -p.y); }\n`;
  const GIVES = `
 if (gives > 0.0 && mvPosition.z < -2.0) { vec3 to = (modelMatrix * vec4(transformed, 1.0)).xyz - cameraPosition; float l = length(to), by = min(4.0, 0.7 * gives * l / max(0.05 * l, abs(to.y))); vec4 q = projectionMatrix * vec4(mvPosition.xyz * (1.0 + by / l), 1.0); gl_Position.z = q.z / q.w * gl_Position.w; }`;
  const paintAs = (m: THREE.Material, water: boolean, rim = false) => (m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, LAND, own, AIR, GUSTS, sky);
    const shape = water ? pool : land;
    sh.vertexShader = shape + swap(swap(sh.vertexShader, "#include <beginnormal_vertex>", "vec3 objectNormal = vec3(0.0, 1.0, 0.0);"), "#include <begin_vertex>", "vec3 transformed = placed(); vAt = transformed;");
    // (and it gives way to the band in depth as well, as if it lay 0.7 m lower but was seen at the same place: its triangles, 2 m long, span the hollow at the foot of a bank above the true ground, and stood out through the band as dark corners)
    if (!water) sh.vertexShader = swap(sh.vertexShader, "#include <project_vertex>", `#include <project_vertex>${GIVES}`);
    let f = sh.fragmentShader;
    // (grass lets light through and stands every way, so it is lit more evenly than bare ground: the ground it covers is too, or its colour would change where the blades begin.
    // And toward the sun its blades glow (stage.ts, `leafMaterial`: 0.55, less at their feet): without that on the ground the meadow was up to 21% lighter as far as blades stand, with the sun 8 degrees up 44%, a ring
    // that walked along: the owner, 2026-12-25. `ring.js` measures it. Only where blades grow, though: on the steep green banks of the rice there are none, and they lit up as pale stripes)
    f = swap(f, "#include <lights_lambert_pars_fragment>", swap(THREE.ShaderChunk.lights_lambert_pars_fragment, "float dotNL = saturate( dot( geometryNormal, directLight.direction ) );", "float rawNL = dot( geometryNormal, directLight.direction ), dotNL = saturate( rawNL ); dotNL = mix( mix( dotNL, dotNL * 0.85 + 0.15, grassy ), saturate( rawNL * 0.85 + 0.15 ) + 0.28 * saturate( - rawNL ) + 0.58 * pow( saturate( dot( geometryViewDir, -directLight.direction ) ), 3.0 ), bladed );"));
    f = swap(f, "#define LAMBERT", `#define LAMBERT\n${water ? "" : "#define BELOW\nvarying float vBelow; varying vec4 vRim; uniform vec4 waters, edged;"}\nfloat grassy = 0.0, bladed = 0.0;\n${GUST}\n${NEARBY}\n${READ}\n${GROUND}\n${skyAt}\nvarying vec2 vP2; varying vec3 vAt; varying float vBed; float wetness; vec3 landNormal; ${water ? "varying vec2 vRun; uniform vec4 waters;" : ""}
      /** Lava: a crust that drifts and breaks, white-hot where it is open. */
vec3 lavaAt(vec2 w) { vec2 q = w + 3.0 * (vec2(vn3(vec3(w / 9.0, 201.0)), vn3(vec3(w / 9.0, 203.0))) - 0.5); float t = windT * 0.05, a = vn3(vec3(q / 5.5 + vec2(t, 0.4 * t), 205.0 + t)), b = vn3(vec3(q / 1.7 + vec2(1.6 * t, 0.0), 207.0 + 2.0 * t)); float open = 1.0 - smoothstep(0.02, 0.24, abs(a - 0.5) + 0.22 * (b - 0.35)); return mix(vec3(0.42, 0.05, 0.008), vec3(3.6, 1.15, 0.16), open * open) * (0.75 + 0.5 * b); }
      vec2 ripples(vec2 q, float t) { return vec2(vn3(vec3(q * vec2(0.9, 1.7) + vec2(t * 0.2, 0.0), t * 0.35)) - 0.5 + 0.6 * (vn3(vec3(q * vec2(2.9, 4.7), 7.0 + t * 0.8)) - 0.5), vn3(vec3(q * vec2(1.1, 1.6) + 40.0, 3.0 + t * 0.35)) - 0.5 + 0.6 * (vn3(vec3(q * vec2(2.6, 4.4) + 9.0, t * 0.8)) - 0.5)); }
      // rings on still water, where something small has touched it (after the stage's)
      float h21(vec2 p) { p = mod(p, 1021.0); return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      vec2 ringed(vec2 p) { vec2 s = vec2(0.0), c0 = floor(p / 3.0); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 c = c0 + vec2(float(i), float(j)); float id = h21(c + 3.7), u = windT / (4.2 + 2.0 * id) + id * 9.0, n = floor(u), f = u - n; if (h21(c + n * 1.37 + 11.0) > 0.22) continue;
        vec2 e = p - (c + 0.2 + 0.6 * vec2(h21(c + n * 2.1), h21(c + n * 3.3 + 5.0))) * 3.0; float r = length(e), w = r - 2.6 * f; s += e / max(r, 0.05) * sin(w * 13.0) * exp(-w * w * 26.0) * (1.0 - f) * smoothstep(0.0, 0.08, f); } return 1.5 * s; }`);
    f = swap(
      f,
      "#include <color_fragment>",
      `${water ? "float depth = bedAt(vP2).y; if (depth <= 0.0) discard; " : "below = vBelow > 0.5; "}float d = distance(vAt, cameraPosition) * lens, grass; vec2 wp = vP2 + world.xy; vec4 nr = landN(vP2); vec2 nh = nr.rg * 2.0 - 1.0; ${water ? "" : `
      // (a wall drops within one step of the grid, which knows it as stairs: it faced now this way, now that, and in a low sun it lay in stripes like a barcode. From some way off it goes by which way it faces as a whole)
      upright = smoothstep(0.82, 0.93, length(nh)) * smoothstep(120.0, 300.0, d); if (upright > 0.0) { vec2 s8 = nh; float r8 = fineAt(vP2) ? 8.0 : 40.0; for (int k = 0; k < 12; k++) { float a8 = 2.39996 * float(k); s8 += landN(vP2 + r8 * sqrt((float(k) + 1.0) / 12.0) * vec2(cos(a8), sin(a8))).rg * 2.0 - 1.0; }
        aside = s8 / max(0.001, length(s8)); nh = mix(nh, aside * length(nh), upright); }`}
      // rock in beds, uneven, wherever it is steep; the beds bend a little and stand out by turns
      vec4 oSt, oHow; float hot; ownAt(vP2, oSt, oHow, hot); float steep = length(nh) - oHow.x, fy = 1.2 * fwidth(vAt.y) / 5.2, close = 1.0 - smoothstep(150.0, 900.0, d), edge = 0.0, bf = 0.5; vec3 beds = vec3(0.3);
      // (all that only where rock shows)
      if (steep > 0.42 || stonyAt(vP2)) { vec3 stone = mix(stoneAt(vP2), oSt.rgb, min(1.0, oSt.a)); if (oSt.a > 1.0) stone = mix(stone, bandsAt(vAt.y - rimY + 7.0 * (vn3(vec3(wp / 140.0, 71.0)) - 0.5)), oSt.a - 1.0); float yy = vAt.y + 0.05 * wp.x - 0.04 * wp.y + 9.0 * (vn3(vec3(wp / 300.0, 13.0)) - 0.5); yy += 2.2 * sin(yy / 6.3) + 1.5 * (vn3(vec3(wp / 17.0, vAt.y / 15.0)) - 0.5);
      // (near by a bed's edge is broken, crumbles, and comes and goes along its length)
      float r1 = 0.0, r2 = 0.0, r3 = 0.0; if (close > 0.0) { r1 = vn3(vec3(wp / 5.0, vAt.y / 4.0)) - 0.5; r2 = vn3(vec3(wp / 1.6 + 9.0, vAt.y / 1.3)) - 0.5; r3 = vn3(vec3(wp / 0.55 + 3.0, vAt.y / 0.5)) - 0.5; yy += close * (3.4 * r1 + 1.5 * r2 + 0.45 * r3); }
      float bed = yy / 5.2, bi = floor(bed); bf = fract(bed); float bt = mix(vn3(vec3(bi * 3.7, 5.0, 0.5)), vn3(vec3((bi + 1.0) * 3.7, 5.0, 0.5)), smoothstep(0.86, 1.0, bf)); edge = smoothstep(0.78, 0.96, bf) * (1.0 - smoothstep(0.93, 1.0, bf)) * smoothstep(0.3, 0.7, vn3(vec3(wp / 14.0, bi * 1.7)));
      beds = stone * mix(0.72, 1.28, bt) * (1.0 - mix(0.3, 0.34, close) * edge) * (0.86 + 0.3 * vn3(vec3(wp * 0.35, vAt.y * 1.4))) * (1.0 + close * (0.5 * r1 + 0.42 * r2 + 0.3 * r3));
      beds = mix(beds, stone, max(smoothstep(900.0, 4000.0, d) * 0.6, smoothstep(0.1, 0.34, fy))); // (beds too thin for a brush would be stripes)
      }
      vec3 c = groundAt(vP2, d, beds, grass, wetness);${water ? "" : `
      // (a field's pool: its rim of earth, damp toward the water. Where the land draws the water itself, further off, that ends on the same line)
      float pd = nr.b > 0.002 && fineAt(vP2) ? poolAt(vP2) : -9.0, pw = fwidth(pd); ${rim ? "if (vRim.w > 0.5 && distance(vP2, edged.xy) > edged.z) discard; " : ""}if (pd > -8.0) { float soft = max(0.02, 0.6 * pw), far1 = smoothstep(120.0, 600.0, d), k = -pd + 0.15 * (vn3(vec3(wp / 0.6, 271.0)) - 0.5) + 0.06 * (vn3(vec3(wp / 0.17, 272.0)) - 0.5);
        vec3 earth = vec3(0.296, 0.191, 0.102) * (0.85 + 0.3 * vn3(vec3(wp / 0.45, 273.0))), damp = vec3(0.112, 0.069, 0.037);
        // (grass, bare earth, damp earth, and then the water; far off all that is less than a point of the picture wide)
        float bare = 1.0 - smoothstep(${STEP.dry} - 0.18, ${STEP.dry} + 0.1, k); c = mix(c, mix(damp, earth, smoothstep(${STEP.damp} - 0.2, ${STEP.damp} + 0.1, k)), bare * (1.0 - 0.5 * far1)); grass *= 1.0 - bare; wetness = smoothstep(-soft, soft, pd); }`}

      ${water ? "" : "if (pd > -8.0) steep = min(steep, 0.2); // (steep ground is bare rock, in its colour and in how the light falls on it; but not a field's bank, which is grown over: dark wedges stood on those here and there)\n"} c = mix(c, beds, smoothstep(0.5, 0.68, steep + 0.12 * (vn3(vec3(wp * 0.4, 2.0)) - 0.5)) * (1.0 - wetness) * step(0.001, grass + 0.001)); grass *= 1.0 - smoothstep(0.45, 0.62, steep);
      // (on the canyon's slopes lies what has come down from the bed above them)
      if (oSt.a > 1.0) { float h = vAt.y - rimY; c = mix(c, bandsAt(h + 9.0 + 16.0 * (vn3(vec3(wp / 37.0, 72.0)) - 0.5)), 0.62 * (oSt.a - 1.0) * smoothstep(-6.0, -26.0, h) * (1.0 - wetness)); }
      // the grass changes in long drifts: straw, green, rust
      vec3 drift = c; if (grass > 0.0) { drift = drifts(c, wp); drift = mix(drift, headed(drift), seeding(wp)); drift = mix(drift, c, oHow.y); } // (as it looks from far off, where no blade is drawn)
      c = mix(c, drift, grass); grassy = grass * (1.0 - wetness); bladed = smoothstep(0.35, 0.7, grass) * (1.0 - smoothstep(0.02, 0.05, wetness)) * (1.0 - smoothstep(0.38, 0.55, length(nh))); // (where blades grow. They do up to a slope of 0.8, 0.625 here, plants.ts; the light ends sooner, for a bare bank lit up is seen, some blades lighter than their ground on a steep one hardly)
      float g1a = vn3(vec3(wp / 60.0, 3.0)), fine1 = 1.0 - smoothstep(40.0, 260.0, d); g1a = 0.86 + 0.28 * g1a; if (fine1 > 0.0) g1a += fine1 * (0.26 * (vn3(vec3(wp * 0.8, 7.0)) - 0.5) + 0.2 * (vn3(vec3(wp * 3.1, 9.0)) - 0.5)); c *= g1a;
      // laid over by a gust, grass shows its pale side
      if (grass > 0.0 && d < 6000.0) c *= 1.0 + 0.5 * grass * (gustsAt(vec2(vP2.x, -vP2.y)).x - 0.45 * gust) * (1.0 - smoothstep(2500.0, 6000.0, d));
      // salt dries into plates as wide as a table, with a rim pushed up between them
      if (oHow.w > 0.01 && d < 260.0) { vec2 q = wp / 2.7 + 0.5 * (vec2(vn3(vec3(wp / 4.0, 221.0)), vn3(vec3(wp / 4.0, 223.0))) - 0.5), n = floor(q); float a1 = 9.0, a2 = 9.0; for (int k = 0; k < 9; k++) { vec2 o = n + vec2(float(k % 3) - 1.0, float(k / 3) - 1.0); float e = length(o + 0.5 + 0.38 * sin(6.2832 * vec2(h21(o), h21(o + 17.0))) - q); if (e < a1) { a2 = a1; a1 = e; } else a2 = min(a2, e); }
        float rim = 1.0 - smoothstep(0.03, 0.2, a2 - a1); c = mix(c, c * mix(0.86, 1.22, rim), oHow.w * (1.0 - smoothstep(90.0, 260.0, d))); }
      // dunes are of two colours, gold to the wind and rose behind their crests, and from one stretch to the next of more
      if (oHow.z > 0.5) { float lee = dot(nh, vec2(0.82, 0.57)), k = oHow.z; c *= mix(vec3(1.0), vec3(1.0, 0.72, 0.66), 0.75 * k * smoothstep(0.42, 0.72, vn3(vec3(wp / 760.0, 227.0)))); c *= mix(vec3(1.0), vec3(0.86, 0.62, 0.74), k * smoothstep(0.1, 0.42, lee)); c *= mix(vec3(1.0), vec3(1.1, 1.05, 0.94), k * smoothstep(0.02, 0.24, -lee)); }
      // and the wind takes sand along over them: pale streams close to the ground, a metre or three wide and tens long, that snake along with the wind; always some, more where a gust goes over, each with a
      // little shade beside it, so that it lies over the sand and is not a stain in it. (They were threads of half a metre and at most 12% lighter: the brush smoothed them away, and the owner did not see any.)
      if (oHow.z > 0.5 && d < 260.0) { vec2 W = normalize(vec2(blow.x, -blow.y)); float t = windT, al = dot(wp, W), ac = dot(wp, vec2(-W.y, W.x)) + 7.0 * (vn3(vec3((al - 3.0 * t) / 31.0, dot(wp, vec2(-W.y, W.x)) / 40.0, 241.0)) - 0.5) + 1.6 * (vn3(vec3((al - 5.0 * t) / 9.0, dot(wp, vec2(-W.y, W.x)) / 11.0, 242.0)) - 0.5);
        float over = smoothstep(0.34, 0.6, vn3(vec3((al - 4.0 * t) / 70.0, ac / 26.0, 243.0)));
        #define STREAM(a) (0.58 * vn3(vec3((al - 7.0 * t) / 15.0, (a) / 1.7, 245.0 + 0.12 * t)) + 0.42 * vn3(vec3((al - 10.0 * t) / 4.5, (a) / 0.8, 247.0 + 0.3 * t)))
        // (in puffs that run along it: what is alike all along its length is not seen to move)
        float puff = smoothstep(0.3, 0.66, vn3(vec3((al - 9.0 * t) / 7.5, ac / 5.0, 249.0 + 0.2 * t)));
        float how = over * (0.55 + 0.45 * min(1.0, 1.8 * gust)) * (0.25 + 0.75 * puff) * oHow.z * smoothstep(1.5, 5.0, d) * (1.0 - smoothstep(130.0, 260.0, d)), s1 = smoothstep(0.42, 0.72, STREAM(ac)), s2 = smoothstep(0.42, 0.72, STREAM(ac + 0.8));
        c = mix(c, c * vec3(0.84, 0.8, 0.84), 0.6 * how * s2 * (1.0 - s1)); c = mix(c, c * vec3(1.32, 1.3, 1.22) + vec3(0.075, 0.06, 0.04), 0.9 * how * s1); }
      // the frozen sea: where the wind has swept the snow off one sees into it, blue, with white cracks through it
      float seeThrough = 0.0; if (oHow.w < -0.01 && steep < 0.3) { float k = min(1.0, -oHow.w); vec2 q = wp / 13.0 + 0.7 * (vec2(vn3(vec3(wp / 21.0, 231.0)), vn3(vec3(wp / 21.0, 233.0))) - 0.5), n = floor(q), own1 = n; float a1 = 9.0, a2 = 9.0; for (int i = 0; i < 9; i++) { vec2 o = n + vec2(float(i % 3) - 1.0, float(i / 3) - 1.0); float e = length(o + 0.5 + 0.42 * sin(6.2832 * vec2(h21(o + 3.0), h21(o + 29.0))) - q); if (e < a1) { a2 = a1; a1 = e; own1 = o; } else a2 = min(a2, e); }
        float crack = 1.0 - smoothstep(0.015, 0.075 + 0.0004 * d, a2 - a1), deepIce = 0.6 * vn3(vec3(wp / 61.0, 235.0)) + 0.28 * vn3(vec3(wp / 17.0, 237.0)) + 0.12 * h21(own1); seeThrough = k * smoothstep(0.5, 0.6, deepIce);
        c = mix(c, mix(vec3(0.045, 0.2, 0.34), vec3(0.12, 0.42, 0.56), h21(own1 + 7.0)) * (0.8 + 0.4 * vn3(vec3(wp / 3.0, 239.0))), 0.86 * seeThrough); c = mix(c, mix(vec3(0.24, 0.5, 0.68), vec3(0.72, 0.88, 0.95), seeThrough), k * crack * (0.45 + 0.35 * seeThrough) * (1.0 - smoothstep(300.0, 900.0, d))); }
      diffuseColor.rgb = max(c, vec3(0.002)); landNormal = normalize(vec3(nh.x, sqrt(max(0.04, 1.0 - dot(nh, nh))), -nh.y)); ${water ? "" : "if (vRim.w > 0.5) landNormal = normalize(landNormal * (1.0 - length(vRim.xyz)) + vec3(vRim.x, vRim.y, -vRim.z)); if (pd > 0.0) landNormal = normalize(mix(landNormal, vec3(0.0, 1.0, 0.0), smoothstep(0.0, 0.3, pd)));"}
      ${water ? "wetness = smoothstep(0.0, mix(0.22, 0.05, glass), depth + (0.1 - 0.07 * glass) * (vn3(vec3(wp * 1.3, windT * 0.4)) - 0.35)); landNormal = vec3(0.0, 1.0, 0.0); diffuseColor.rgb = mix(diffuseColor.rgb * mix(0.62, 0.4, smoothstep(0.0, 0.5, depth)), vec3(0.5, 0.39, 0.215) * (0.8 + 0.4 * vn3(vec3(wp * 0.9, 61.0))), waters.w * smoothstep(-0.3, -0.06, depth));" : "if (vBed > 0.5 && pd < -8.0) { wetness = 0.0; float wetBy = d < 1500.0 ? smoothstep(0.0, 0.4, wetBeside(vP2)) : 0.0; if (wetBy > 0.0) wetBy *= smoothstep(-0.35, 0.0, bedAt(vP2).y); diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.38 * wetBy), vec3(0.5, 0.39, 0.215) * (0.8 + 0.4 * vn3(vec3(wp * 0.9, 61.0))), waters.w * smoothstep(0.25, 0.85, wetBy)); /* (where the water is clear, a rim of sand: dark and damp in a tree's shade it was a row of black holes) */ }"}
      // rock faces have relief: blocks and hollows, and each bed's top a ledge that catches the light
      float rocky = close * smoothstep(0.42, 0.62, steep) * (1.0 - wetness); if (rocky > 0.0) { vec3 q = vec3(wp / 8.5, vAt.y / 2.4), e = vec3(vn3(q + 31.0), vn3(q + 47.0), vn3(q.zxy + 13.0)) - 0.5, e2 = vec3(vn3(q * 3.1 + 5.0), vn3(q * 3.1 + 23.0), vn3(q.zxy * 3.1 + 37.0)) - 0.5; landNormal = normalize(landNormal + rocky * (0.42 * e + 0.34 * e2 + vec3(0.0, 0.5 * (smoothstep(0.0, 0.16, bf) - smoothstep(0.1, 0.5, bf)) - 0.16 * edge, 0.0))); }
      // sand lies in ripples across the wind
      if (oHow.z > 0.01 && d < 160.0) { float rw = dot(wp, vec2(0.82, 0.57)) + 1.1 * (vn3(vec3(wp / 3.1, 211.0)) - 0.5) + 2.6 * (vn3(vec3(wp / 11.0, 213.0)) - 0.5); landNormal = normalize(landNormal + oHow.z * (1.0 - smoothstep(26.0, 110.0, d)) * 0.2 * smoothstep(0.3, 0.62, vn3(vec3(wp / 23.0, 217.0))) * cos(rw * 5.2) * vec3(0.82, 0.0, -0.57)); }
      if (hot > 0.3) wetness = 0.0;
      if (seeThrough > 0.01) { wetness = max(wetness, 0.5 * seeThrough); glass = max(glass, seeThrough); landNormal = normalize(mix(landNormal, vec3(0.0, 1.0, 0.0), seeThrough)); }
      if (fine1 > 0.0) landNormal = normalize(landNormal + fine1 * 0.25 * vec3(vn3(vec3(wp * 0.45, 1.0)) - 0.5, 0.0, vn3(vec3(wp * 0.45, 5.0)) - 0.5));`,
    );
    f = swap(f, "#include <normal_fragment_begin>", "float faceDirection = 1.0; vec3 normal = normalize(mat3(viewMatrix) * landNormal); vec3 nonPerturbedNormal = normal;");
    f = swap(
      f,
      "#include <opaque_fragment>",
      `if (wetness > 0.02) {
        vec3 v = normalize(vAt - cameraPosition); vec2 q = wp; float t = windT, gu = gustsAt(vec2(vP2.x, -vP2.y)).x; ${water ? `
        // it is carried along by turns, two at a time, one taking over as the other is let go
        float f0 = fract(t / 3.4), f1 = fract(t / 3.4 + 0.5); vec2 rp = mix(ripples(q - vRun * (f0 - 0.5) * 3.4, t), ripples(q - vRun * (f1 - 0.5) * 3.4 + 23.7, t), abs(2.0 * f0 - 1.0));
        if (d < 70.0) rp += ringed(wp) * (1.0 - smoothstep(30.0, 70.0, d)) * (1.0 - smoothstep(0.1, 0.6, length(vRun)));` : "vec2 rp = ripples(q, t);"}
        // a gust roughens it as it crosses
        rp *= (0.6 + 1.5 * gu) * (1.0 - 0.86 * glass);
        // (far off the ripples are too small to see one by one: long swells take over)
        rp = mix(rp, 0.7 * vec2(vn3(vec3(q * vec2(0.02, 0.09), t * 0.05)) - 0.5, vn3(vec3(q * vec2(0.024, 0.08) + 9.0, t * 0.05)) - 0.5), smoothstep(25.0, 220.0, d)) * (1.0 - 0.8 * glass);
        ${water ? "rp *= 1.0 - 0.45 * waters.w;" : ""}
        vec3 n = normalize(vec3(rp.x * 0.16, 1.0, rp.y * 0.16)), r = reflect(v, n); r.y = abs(r.y); float fr = 0.06 + 0.94 * pow(1.0 - max(dot(-v, n), 0.0), 4.0); fr = mix(fr, 0.5 + 0.5 * fr, glass);
        vec3 deep = diffuseColor.rgb * 0.35 * (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) + vec3(0.012, 0.03, 0.035);
        ${water ? `// (clear water: near the edge one sees its floor, one soft sand, for the kinds of ground under it have hard borders and some are nearly white; further out its own colour, uneven, for weed grows down there; and it gives back less of the sky, for that stands behind trees)
        vec3 over = skyAt(r); if (waters.w > 0.001) { vec3 lamp = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(diffuseColor.rgb, vec3(0.02)); float weed = vn3(vec3(wp / 9.0, 261.0)) * 0.6 + 0.4 * vn3(vec3(wp / 2.6, 263.0));
          deep = mix(deep, mix(vec3(0.27, 0.215, 0.11) * (0.75 + 0.5 * weed), waters.rgb * mix(1.15, 0.5, smoothstep(0.4, 0.66, weed)), smoothstep(0.1, 1.7, depth)) * lamp, waters.w); fr *= 1.0 - 0.45 * waters.w; over *= mix(vec3(1.0), vec3(0.72, 0.98, 0.86), waters.w); }
        vec3 w = mix(deep, over, fr);` : `// (a field's: mud one sees through it by the edge, and further in the sky's mirror)
        if (pd > -8.0) { float mud = 1.0 - smoothstep(0.1, 1.4, pd); deep = mix(deep, mix(vec3(0.112, 0.069, 0.037), vec3(0.202, 0.144, 0.073), smoothstep(0.0, 0.5, pd)) * (0.85 + 0.3 * vn3(vec3(wp / 0.7, 275.0))) * (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(diffuseColor.rgb, vec3(0.02)), mud); fr *= 1.0 - 0.85 * mud; }
        vec3 w = mix(deep, skyAt(r), fr);`}
        outgoingLight = mix(outgoingLight, w, ${water ? "wetness" : "pd > -8.0 ? wetness : smoothstep(0.35, 0.65, wetness)"}); }
      if (hot > 0.02) outgoingLight = mix(outgoingLight, lavaAt(wp), smoothstep(0.3, 0.6, hot + 0.3 * (vn3(vec3(wp * 0.7, 215.0)) - 0.5)));
      #include <opaque_fragment>`,
    );
    sh.fragmentShader = f;
  });
  paintAs(m, false);
  const mesh = new THREE.Mesh(g, lit(m)),
    // (the bands along the fields' edges, edges.ts, end at a line across them, and so throw points away. The ground does not: a phone's chip cannot leave out what is hidden of anything whose program may do that, and
    // painted all of the ground that lies behind what stands on it and behind other ground)
    rim = new THREE.MeshLambertMaterial(),
    wm = new THREE.MeshLambertMaterial(),
    wg = patch(squares),
    wat = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage);
  wg.setAttribute("patchAt", wat);
  paintAs(wm, true);
  wm.customProgramCacheKey = () => "water";
  paintAs(rim, false, true);
  rim.customProgramCacheKey = () => "rim";
  const water = new THREE.Mesh(wg, lit(wm));
  for (const o of [mesh, water]) (o.frustumCulled = false), (o.receiveShadow = true);
  // (after what stands on it, so that ground nobody sees is not painted)
  mesh.renderOrder = 7;
  water.renderOrder = 8;
  /** Choose the patches for a camera (metres from the origin; `yaw` from north toward east), none outside the view: each as coarse as it can be without its
   * shape being out by more than `tell.px` pixels, `px` of them to a radian. (By water a little finer, for its bed.) */
  const tell = { px: 1.3, drawn: 0, wanted: 0, hidden: 0, squares };
  let was = { x: 1e9, y: 0, z: 0, yaw: 0, px: 0, now: -1 };
  const aim = (cam: { x: number; y: number; z: number; yaw: number }, half: number, px: number, grids: Grids, horizon?: Horizon, fine = 1) => {
    // (as it was, until we have gone a step: there is room for that at the edges)
    if (Math.hypot(cam.x - was.x, cam.z - was.z) < 0.7 && Math.abs(cam.y - was.y) < 0.5 && Math.abs(Math.atan2(Math.sin(cam.yaw - was.yaw), Math.cos(cam.yaw - was.yaw))) < 0.02 && was.px === px * tell.px && was.now === grids.changes) return tell.drawn;
    was = { ...cam, px: px * tell.px, now: grids.changes };
    for (const { t, mesh: m, at: a } of crowns) {
      // (from the fine land, once all of it lies there; from farther off its body is seen, whose own top lies half a metre lower)
      const g = LAND.g0.value, x = t.x - grids.origin.x, z = t.z - grids.origin.z, r = t.reach + 4 * g.z;
      m.visible = x - r > g.x && z - r > g.y && x + r < g.x + g.z * g.w && z + r < g.y + g.z * g.w;
      a.setXYZW(0, x, z, 1, -1), (a.needsUpdate = true);
    }
    const out: number[] = [],
      fx = Math.sin(cam.yaw),
      fz = Math.cos(cam.yaw),
      tan = Math.tan(Math.min(1.45, half + 0.12)),
      over = (g: THREE.Vector4, x: number, z: number, s: number) => x < g.x + g.z * (g.w - 2) && x + s > g.x + g.z && z < g.y + g.z * (g.w - 2) && z + s > g.y + g.z,
      visit = (x: number, z: number, s: number) => {
        let behind = 0, left = 0, right = 0;
        for (let k = 0; k < 4; k++) {
          const ex = x + (k & 1) * s - cam.x, ez = z + (k >> 1) * s - cam.z, d = ex * fx + ez * fz + SPARE.back, l = ex * fz - ez * fx;
          if (d < -s * 0.05) behind++;
          if (l < -Math.max(d, 0) * tan - 50) left++;
          if (l > Math.max(d, 0) * tan + 50) right++;
        }
        if (behind === 4 || left === 4 || right === 4) return;
        // behind a hill?
        if (horizon && s <= 8192 && horizon.hides(x + s / 2 - cam.x, z + s / 2 - cam.z, s * 0.7072, grids.top(x, z, s))) return void tell.hidden++;
        const dist = Math.max(1, Math.hypot(Math.max(x - cam.x, 0, cam.x - x - s), Math.max(z - cam.z, 0, cam.z - z - s))),
          sp = s / squares,
          least = over(LAND.g0.value, x, z, s) ? 2 : over(LAND.g1.value, x, z, s) ? 16 : 96;
        if (sp > least && ((grids.off(x, z, s, squares) * px) / dist > tell.px || (sp <= 16 && sp / dist > 0.009 / fine && grids.wet(x, z, s, squares)))) {
          const h = s / 2;
          visit(x, z, h), visit(x + h, z, h), visit(x, z + h, h), visit(x + h, z + h, h);
        } else out.push(x, z, s, dist);
      },
      R = ROOT,
      f = LAND.g2.value;
    visit(f.x + (f.z * f.w) / 2 - R / 2, f.y + (f.z * f.w) / 2 - R / 2, R);
    const n = Math.min(most, out.length / 4),
      order = Array.from({ length: out.length / 4 }, (_, i) => i).sort((a, b) => out[a * 4 + 3] - out[b * 4 + 3]);
    for (let i = 0; i < n; i++) {
      const o = order[i] * 4,
        [x, z, s] = [out[o], out[o + 1], out[o + 2]];
      (at.array as Float32Array).set([x, z, s, (s < squares * 12 && grids.wet(x, z, s, squares) ? 1 : 0) + (crowns.some(({ t }) => x < t.x - grids.origin.x + t.reach && x + s > t.x - grids.origin.x - t.reach && z < t.z - grids.origin.z + t.reach && z + s > t.z - grids.origin.z - t.reach) ? 2 : 0)], i * 4);
    }
    g.instanceCount = n;
    at.needsUpdate = true;
    tell.wanted = out.length / 4;
    tell.drawn = n;
    let k = 0;
    for (let i = 0; i < n; i++) {
      const [x, z, s, w] = (at.array as Float32Array).subarray(i * 4, i * 4 + 4);
      if (w % 2) (wat.array as Float32Array).set([x, z, s, 0], k++ * 4);
    }
    wg.instanceCount = k;
    water.visible = k > 0;
    wat.needsUpdate = true;
    return n;
  };
  /** The tops of the floating islands: each a net of points of its own, painted as the land is. */
  const crowns: { t: Top; mesh: THREE.Mesh; at: THREE.InstancedBufferAttribute }[] = [],
    crown = (tops: Top[]) => {
      for (const c of crowns.splice(0)) mesh.remove(c.mesh), c.mesh.geometry.dispose();
      for (const t of tops) {
        // (finely where one walks; the others are never nearer than 130 m)
        const { at: p, tri, round } = net(t, t.trodden ? 2.2 : 5),
          n = p.length / 3,
          v = new Float32Array((n + round) * 3),
          g = new THREE.InstancedBufferGeometry(),
          a = new THREE.InstancedBufferAttribute(new Float32Array(4), 4);
        for (let i = 0; i < n; i++) v.set([p[i * 3], p[i * 3 + 1], -p[i * 3 + 2]], i * 3);
        // (its edge: the turf hangs down over the rock)
        for (let i = 0; i < round; i++) {
          const o = (n - round + i) * 3, j = (i + 1) % round;
          v.set([v[o] * 1.002, v[o + 1] - 0.7, v[o + 2] * 1.002], (n + i) * 3);
          tri.push(n - round + i, n - round + j, n + j, n - round + i, n + j, n + i);
        }
        g.setAttribute("position", new THREE.BufferAttribute(v, 3));
        g.setAttribute("patchAt", a);
        g.setIndex(tri);
        g.instanceCount = 1;
        const c = new THREE.Mesh(g, mesh.material);
        (c.frustumCulled = false), (c.receiveShadow = true), (c.visible = false), (c.renderOrder = 7);
        mesh.add(c);
        crowns.push({ t, mesh: c, at: a });
      }
      was.now = -1;
    };
  /** For Test speed: the same land in one flat colour, to tell what its shape costs from what its colours do. */
  let flat: THREE.ShaderMaterial | undefined;
  const painted = mesh.material;
  let now1 = painted;
  const plain = (on: boolean) => {
      flat ??= new THREE.ShaderMaterial({ uniforms: { ...LAND }, vertexShader: `${land}void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(placed(), 1.0); }`, fragmentShader: "void main() { gl_FragColor = vec4(0.16, 0.2, 0.07, 1.0); }" });
      for (const m of [mesh, ...crowns.map((c) => c.mesh)]) m.material = on ? (flat as unknown as typeof painted) : now1;
    };
  /** Its paint worked out once for each point of the picture (once.ts), or, as it was, for each triangle at each sample. */
  let once: Once | undefined, twin: THREE.MeshLambertMaterial | undefined;
  const all = () => [mesh, ...crowns.map((c) => c.mesh)],
    single = (on: boolean) => {
      if (on && !once) {
        paintAs((twin = new THREE.MeshLambertMaterial()), false);
        once = new Once(land, GIVES, { ...LAND, ...own }, lit(twin));
      }
      now1 = on ? (once!.taking as unknown as typeof painted) : painted;
      for (const m of all()) m.material = now1;
    },
    before = (r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, lights: THREE.Object3D[], w: number, h: number) => {
      if (once && mesh.visible && (mesh.material as unknown) === once.taking) once.run(r, scene, cam, all(), lights, w, h);
    };
  return { plain, single, before, mesh, rim: lit(rim), water, aim, tell, crown };
}
