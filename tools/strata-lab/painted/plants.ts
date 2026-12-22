// What grows on the painted land. The wood: Vista's trees (few of them), each drawn in one of three versions by how far off
// it stands. The grass: placed by the card itself, on the world's own cells, wherever the ground is grassy; a small picture
// holds a texel for every tuft in view, worked out again when the camera has moved on, and the blades read theirs from it.
import * as THREE from "three";
import { hash2 } from "../vista/common";
import { rng } from "../concept/models/mesh";
import { flowing, EYE } from "../concept/stage/flow";
import { VN3 } from "../concept/stage/wind";
import { Pass, lit } from "./air";
import { LAND, READ, groundShader } from "./ground";
import type { Grown } from "./trees";

/** The light on a tree, and where it is left out while it dissolves. */
function fading<M extends THREE.Material>(m: M): M {
  lit(m);
  const was = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r);
    // (more of the sky's light gets into a crown than the stage lets in: without it a tree in the shade is black)
    const less = "reflectedLight.indirectDiffuse *= mix(0.3, 1.0, vOpen);";
    if (!sh.fragmentShader.includes(less)) throw new Error("the stage's leaves are lit another way now");
    sh.fragmentShader = sh.fragmentShader.replace(less, "reflectedLight.indirectDiffuse *= mix(1.1, 2.1, vOpen);").replace("void main() {", "varying vec2 vFade;\nvoid main() { float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (grain >= vFade.x || grain < vFade.y) discard;");
  };
  return m;
}
/** How far (m) a tree is drawn near, middling and far. */
export const REACH: [number, number, number] & { forced?: number } = [72, 260, 1700];
/** A version goes over into the next between these parts of its reach. */
const OVER = [0.92, 1.08];
export const SEEDS = 6;
const TILE = 64;

/** A tree goes over from one version to the next by dissolving, over some metres: both are drawn there, each in the places of the
 * screen the other leaves out. `band`: from where to where (m) this version comes in, and goes out; each tree a little nearer or
 * further (`turn.w`). The brushes close over the grain of it. */
const TREE = {
  decl: `attribute vec4 stand, turn; attribute vec3 hue, more; uniform vec4 band; uniform vec3 eyeAt; varying vec2 vFade;`,
  pose: `{ float d = distance(stand.xz, eyeAt.xz), j = band.w > 1400.0 ? 1.0 : turn.w; vFade = vec2(band.y > 0.0 ? smoothstep(band.x, band.y, d / turn.w) : 1.0, smoothstep(band.z, band.w, d / j)); }
    vec3 v = vec3(turn.x * position.x + turn.y * position.z, position.y, -turn.y * position.x + turn.x * position.z) * stand.w; n = vec3(turn.x * normal.x + turn.y * normal.z, normal.y, -turn.y * normal.x + turn.x * normal.z);
    float g = gustAt(stand.xz, T), s = stand.w, k = turn.z * 40.0; vec3 sway = vec3(blow.x, -0.1, blow.y) * (0.035 * s * g * (0.7 + 0.3 * sin(T * 1.7 + k))) + more.x * 0.011 * s * (0.3 + g) * vec3(sin(T * 3.9 + k + v.y * 1.1 + v.x), 0.7 * sin(T * 3.1 + k + v.z), sin(T * 4.4 + k * 2.0 + v.x * 0.9));
    a = stand.xyz + v; p = a + sway * more.y;`,
};
/** Writes how far from the sun things stand (Light's far shadows). */
const SHADE = new THREE.ShaderMaterial({ side: THREE.DoubleSide, blending: THREE.NoBlending, vertexShader: "attribute vec4 stand, turn; varying float z; void main(){ vec3 v = vec3(turn.x * position.x + turn.y * position.z, position.y, -turn.y * position.x + turn.x * position.z) * stand.w + stand.xyz; gl_Position = projectionMatrix * viewMatrix * vec4(v, 1.0); z = gl_Position.z * 0.5 + 0.5; }", fragmentShader: "varying float z; void main(){ gl_FragColor = vec4(z, 0.0, 0.0, 1.0); }" });
interface Kind {
  meshes: { mesh: THREE.Mesh; shade: THREE.Mesh; g: THREE.InstancedBufferGeometry; count: number }[];
}
/** The wood of the fine grid: x, y, z (north), height, kind, variant for each tree, as the workers give them. */
export class Wood {
  group = new THREE.Group();
  private kinds = new Map<number, Kind>();
  private tiles = new Map<number, number[]>();
  private T: Float32Array = new Float32Array(0);
  private cap = 0;
  private was = { x: 1e9, z: 0, yaw: 0 };
  drawn = [0, 0, 0];
  constructor(private casters: THREE.Scene) {}
  /** The kinds of tree that stand here. */
  static kindsIn(trees: Float32Array) {
    const s = new Set<number>();
    for (let i = 4; i < trees.length; i += 6) s.add(trees[i]);
    return [...s];
  }
  /** A version of a tree has been made (\`lod\` 0 near, 1, 2 far). */
  add(kind: number, seed: number, lod: number, m: Grown) {
    const id = kind * SEEDS + seed,
      k = this.kinds.get(id) ?? { meshes: [] },
      g = new THREE.InstancedBufferGeometry();
    this.kinds.set(id, k);
    g.setAttribute("position", new THREE.BufferAttribute(m.pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(m.nor, 3));
    g.setAttribute("color", new THREE.BufferAttribute(m.col, 3));
    g.setAttribute("more", new THREE.BufferAttribute(m.more, 3));
    g.setIndex(new THREE.BufferAttribute(m.idx, 1));
    const [a, b] = [lod ? REACH[lod - 1] : 0, REACH[lod]],
      band = lod < 2 ? [a * OVER[0], a * OVER[1], b * OVER[0], b * OVER[1]] : [a * OVER[0], a * OVER[1], b * 0.84, b * 0.98],
      mesh = flowing(g, { ...TREE, leafy: "more.z", tint: "vColor.rgb = color * mix(vec3(1.0), hue, more.x);", lit: fading, shadow: lod < 2, uniforms: { band: { value: new THREE.Vector4(...band) }, eyeAt: EYE } });
    if (lod) delete mesh.userData.moves; // (far off, nothing the brushes could follow)
    const shade = new THREE.Mesh(g, SHADE);
    shade.frustumCulled = false;
    k.meshes[lod] = { mesh, shade, g, count: 0 };
    this.group.add(mesh);
    this.casters.add(shade);
    return mesh;
  }
  /** The origin is here now. */
  from(ox: number, oz: number) {
    this.ox = ox;
    this.oz = oz;
    this.was.x = 1e9;
  }
  has = (kind: number) => this.kinds.has(kind * SEEDS);
  /** Trees (places in the world) by the tile they stand on: some milliseconds' work, for a frame of its own. */
  static sorted(trees: Float32Array) {
    const tiles = new Map<number, number[]>();
    for (let i = 0; i < trees.length; i += 6) {
      const key = Math.floor(trees[i] / TILE) * 4096 + Math.floor(trees[i + 2] / TILE);
      (tiles.get(key) ?? tiles.set(key, []).get(key)!).push(i);
    }
    return { trees, tiles };
  }
  /** These are the trees now. */
  plant(o: { trees: Float32Array; tiles: Map<number, number[]> }) {
    this.T = o.trees;
    this.tiles = o.tiles;
    this.was.x = 1e9;
  }
  private ox = 0;
  private oz = 0;
  /** For a check: go on drawing what was chosen, wherever the camera goes. */
  held = false;
  /** Choose what is drawn for a camera (from the origin; \`yaw\` from north toward east). */
  see(cam: { x: number; z: number; yaw: number }, half: number) {
    const w = this.was;
    if (this.held) return;
    if (Math.hypot(cam.x - w.x, cam.z - w.z) < 7 && Math.abs(Math.atan2(Math.sin(cam.yaw - w.yaw), Math.cos(cam.yaw - w.yaw))) < 0.1) return;
    Object.assign(w, cam);
    const fx = Math.sin(cam.yaw),
      fz = Math.cos(cam.yaw),
      tan = Math.tan(Math.min(1.4, half + 0.2)),
      T = this.T,
      lists = new Map<Kind["meshes"][number], number[]>();
    this.drawn = [0, 0, 0];
    for (const [key, list] of this.tiles) {
      const tx = Math.floor(key / 4096 + 1e-9),
        cx = tx * TILE + TILE / 2 - this.ox - cam.x,
        cz = (key - tx * 4096) * TILE + TILE / 2 - this.oz - cam.z,
        d = cx * fx + cz * fz,
        l = Math.abs(cx * fz - cz * fx);
      if (d < -90 || d > REACH[2] + TILE || l > Math.max(0, d) * tan + 120) continue;
      for (const i of list) {
        const ex = T[i] - this.ox - cam.x,
          ez = T[i + 2] - this.oz - cam.z,
          e = Math.hypot(ex, ez);
        if (e > REACH[2] || e < 2.5) continue;
        // (each has its own line, a little nearer or further, so a wood does not change in a ring)
        const j = 0.88 + 0.24 * hash2(Math.floor(T[i]), Math.floor(T[i + 2]), 5),
          k = this.kinds.get(T[i + 4] * SEEDS + (T[i + 5] % SEEDS));
        if (!k) continue;
        // (in both lists where it goes over, and as far as we may walk before this is asked again)
        for (let lod = 0; lod < 3; lod++) {
          if (REACH.forced !== undefined ? lod !== REACH.forced : (lod && e < REACH[lod - 1] * j * OVER[0] - 8) || (lod < 2 && e > REACH[lod] * j * OVER[1] + 8)) continue;
          const m = k.meshes[lod];
          (lists.get(m) ?? lists.set(m, []).get(m)!).push(i);
          this.drawn[lod]++;
        }
      }
    }
    for (const k of this.kinds.values())
      for (const m of k.meshes) {
        if (!m) continue;
        const L = lists.get(m) ?? [];
        m.g.instanceCount = L.length;
        m.mesh.visible = m.shade.visible = L.length > 0;
        if (!L.length) continue;
        if (L.length > m.count) {
          m.count = Math.ceil(L.length * 1.5) + 8;
          for (const [n, c] of [["stand", 4], ["turn", 4], ["hue", 3]] as const) m.g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(m.count * c), c).setUsage(THREE.DynamicDrawUsage));
        }
        const A = m.g.getAttribute("stand").array as Float32Array,
          B = m.g.getAttribute("turn").array as Float32Array,
          C = m.g.getAttribute("hue").array as Float32Array;
        L.forEach((i, o) => {
          const x = T[i],
            z = T[i + 2],
            c = Math.floor(x),
            r = Math.floor(z),
            a = hash2(c, r, 6) * 6.2832,
            t = hash2(c, r, 7),
            warm = hash2(c, r, 8);
          A.set([x - this.ox, T[i + 1], -(z - this.oz), T[i + 3] * (0.62 + 0.3 * hash2(c, r, 9))], o * 4);
          B.set([Math.cos(a), Math.sin(a), t, 0.88 + 0.24 * hash2(c, r, 5)], o * 4);
          C.set([0.78 + 0.44 * warm, 0.84 + 0.24 * t, 0.8 + 0.25 * (1 - warm)], o * 3);
        });
        for (const n of ["stand", "turn", "hue"]) m.g.getAttribute(n).needsUpdate = true;
      }
  }
}

/** A ring of grass: from and to (m), tiles of \`size\` m with \`per\` tufts, blades to a tuft, pieces to a blade. */
interface Ring { from: number; to: number; size: number; per: number; blades: number; seg: number; wide: number; thick: number; tall: number }
const RINGS: Ring[] = [
  { from: 0, to: 24, size: 4, per: 130, blades: 14, seg: 4, wide: 0.32, thick: 0.012, tall: 0.6 },
  { from: 19, to: 78, size: 8, per: 144, blades: 8, seg: 3, wide: 0.5, thick: 0.02, tall: 0.62 },
  { from: 66, to: 230, size: 24, per: 196, blades: 6, seg: 2, wide: 1.2, thick: 0.03, tall: 0.66 },
];
const COLS = 512; // (texels to a row of the tufts' picture)
export class Grass {
  group = new THREE.Group();
  private rings: { o: Ring; tiles: THREE.DataTexture; rows: number; to: THREE.WebGLRenderTarget; mesh: THREE.Mesh; g: THREE.InstancedBufferGeometry; last: string }[];
  private place: Pass;
  tufts = 0;
  /** `share`: how many of the tufts to grow (1 all). */
  constructor(share = 1) {
    this.place = new Pass(
      `uniform highp sampler2D tiles; uniform vec4 ring; uniform float per, tallest; ${READ} ${VN3} ${groundShader.code}
      layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; layout(location = 2) out vec4 o2;
      float rnd(vec2 c, float s) { c = mod(c, 1021.0); return fract(sin(dot(c, vec2(127.1, 311.7)) + s * 74.7) * 43758.5453); }
      void main(){ int id = int(gl_FragCoord.y) * ${COLS} + int(gl_FragCoord.x), tile = id / int(per), k = id - tile * int(per); vec2 t = texelFetch(tiles, ivec2(tile & 255, tile >> 8), 0).rg, c = mod(t + world.xy / ring.z, 971.0) * 41.0 + vec2(float(k % 40), float(k / 40));
        vec2 p = (t + vec2(rnd(c, 1.0), rnd(c, 2.0))) * ring.z; float e = 0.7, h = landH(p), sx = (landH(p + vec2(e, 0.0)) - landH(p - vec2(e, 0.0))) / (2.0 * e), sz = (landH(p + vec2(0.0, e)) - landH(p - vec2(0.0, e))) / (2.0 * e), grass, wet;
        vec3 col = groundAt(p, 10.0, vec3(0.3), grass, wet); int b = int(texelFetch(k0, ivec2(floor((p - g0.xy) / g0.z + 0.5)), 0).g * 255.0 + 0.5); vec4 how = biome(b == 255 ? 0 : b, 3);
        vec2 wp = p + world.xy; vec3 d = drifts(col, wp); d *= 0.86 + 0.28 * vn3(vec3(wp / 60.0, 3.0));
        float steep = length(vec2(sx, sz)), here = within(g0, p) && wet < 0.05 && steep < 0.8 ? smoothstep(0.35, 0.7, grass + 0.25 * (rnd(c, 3.0) - 0.5)) * mix(0.35, 1.0, how.w) : 0.0;
        float tall = tallest * (0.5 + 0.8 * vn3(vec3(wp / 9.0, 6.0))) * mix(0.55, 1.35, clamp(how.x + 0.3 * how.y, 0.0, 1.0)) * mix(0.72, 1.0, grass);
        o0 = vec4(p.x, h, -p.y, here * tall); o1 = vec4(sx, -sz, 0.62 * max(0.0, vn3(vec3(wp.x / 13.0, wp.y / 10.0, 5.0)) * 1.7 - 0.72) * how.w, rnd(c, 4.0)); o2 = vec4(d, 1.0); }`,
      { ...LAND, ...groundShader.uniforms, rough: { value: null }, tiles: { value: null }, ring: { value: new THREE.Vector4() }, per: { value: 1 }, tallest: { value: 1 } },
      { glslVersion: THREE.GLSL3 },
    );
    this.rings = RINGS.map((r0, i) => {
      const o = { ...r0, per: Math.round(r0.per * share), wide: r0.wide * (share < 1 ? 1.3 : 1), thick: r0.thick * (share < 1 ? 1.5 : 1) },
        most = Math.ceil(((Math.PI * o.to * o.to) / (o.size * o.size)) * 0.42) + 60,
        rows = Math.ceil((most * o.per) / COLS),
        t = new THREE.DataTexture(new Float32Array(256 * Math.ceil(most / 256) * 4), 256, Math.ceil(most / 256), THREE.RGBAFormat, THREE.FloatType),
        to = new THREE.WebGLRenderTarget(COLS, rows, { count: 3, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }),
        g = blades(o, i),
        mesh = flowing(g, {
          lit,
          shadow: i === 0,
          leafy: "vGrass",
          uniforms: { eyeAt: EYE, t0: { value: to.textures[0] }, t1: { value: to.textures[1] }, t2: { value: to.textures[2] } },
          decl: `attribute vec3 blade; uniform highp sampler2D t0, t1, t2; uniform vec3 eyeAt; varying float vGrass; ivec2 mine() { return ivec2(gl_InstanceID % ${COLS}, gl_InstanceID / ${COLS}); }`,
          pose: `vec4 tuft = texelFetch(t0, mine(), 0), more = texelFetch(t1, mine(), 0); float d0 = distance(tuft.xz, eyeAt.xz), grow = smoothstep(${(o.from - 1).toFixed(1)}, ${(o.from + 6).toFixed(1)}, d0 + 4.0 * more.w) * (1.0 - smoothstep(${(o.to * 0.8).toFixed(1)}, ${o.to.toFixed(1)}, d0 + ${(o.to * 0.1).toFixed(1)} * more.w)); ${o.from ? "" : "grow = 1.0 - smoothstep(" + (o.to * 0.8).toFixed(1) + ", " + o.to.toFixed(1) + ", d0 + 3.0 * more.w);"}
            float hh = tuft.w * grow; if (hh < 0.02) { p = vec3(0.0, -1e5, 0.0); vGrass = 0.0; return; }
            float c = cos(more.w * 6.2832), s = sin(more.w * 6.2832), v = blade.y, id = fract(blade.z + more.w * 7.13); vec2 at = mat2(c, s, -s, c) * position.xy;
            vec3 r = vec3(tuft.x + at.x, tuft.y + dot(at, more.xy) - 0.03, tuft.z + at.y); float plume = step(position.z + 0.02, more.z), h = hh * (0.55 + 0.7 * id) * (1.0 + 0.3 * plume);
            float g = gustAt(r.xz, T), fl = id * 40.0 + more.w * 90.0; vec2 rest = vec2(cos(id * 91.0), sin(id * 91.0)) * (0.28 + 0.25 * fract(id * 13.0));
            vec2 b = rest * (1.0 - 0.6 * min(g, 1.0)) + blow * g * (1.5 + 0.5 * plume) + vec2(-blow.y, blow.x) * 0.16 * g * sin(T * 7.0 + fl) + blow * 0.12 * g * sin(T * 11.0 + fl * 1.7);
            float th = max(length(b), 0.02); vec2 d = b / th; float ang = th * v, along = h * (1.0 - cos(ang)) / th, up = h * sin(ang) / th;
            vec3 q = r + vec3(d.x * along, up, d.y * along), tan1 = vec3(d.x * sin(ang), cos(ang), d.y * sin(ang)), toEye = normalize(eyeAt - q), side = normalize(cross(tan1, toEye) + 0.001);
            float far = distance(eyeAt, q), wide = max(${o.thick.toFixed(4)}, far * 0.0011) * (plume > 0.5 ? mix(0.6, 1.15, smoothstep(0.45, 0.65, v)) : 1.0 - 0.55 * v);
            p = q + side * blade.x * wide; n = normalize(vec3(-d.x * 0.35 * sin(ang), 1.0, -d.y * 0.35 * sin(ang)) + 0.3 * toEye); a = r + vec3(0.0, h * v, 0.0); vGrass = mix(0.2, 1.0, smoothstep(0.0, 0.8, v));`,
          tint: `{ vec4 tuft = texelFetch(t0, mine(), 0), more = texelFetch(t1, mine(), 0); vec3 hue = texelFetch(t2, mine(), 0).rgb; float v = blade.y, plume = step(position.z + 0.02, more.z), g = gustAt(tuft.xz, windT); vec3 c = hue * (0.82 + 0.4 * fract(blade.z * 7.7 + more.w)); c = mix(c * 0.42, c * 1.15, smoothstep(0.0, 0.85, v)); c = mix(c, vec3(0.5, 0.41, 0.29), plume * smoothstep(0.4, 0.7, v) * 0.75); vColor.rgb = c * (0.74 + 0.66 * v * smoothstep(0.25, 0.95, g)); }`,
        });
      if (i === 2) delete mesh.userData.moves; // (too far off for the brushes to follow)
      this.group.add(mesh);
      return { o, tiles: t, rows, to, mesh, g, last: "" };
    });
  }
  see(r: THREE.WebGLRenderer, cam: { x: number; z: number; yaw: number }, half: number, noise: THREE.Texture) {
    const fx = Math.sin(cam.yaw),
      fz = Math.cos(cam.yaw),
      tan = Math.tan(Math.min(1.4, half + 0.16));
    this.tufts = 0;
    for (const R of this.rings) {
      const { size, to, from, per } = R.o,
        d = R.tiles.image.data as unknown as Float32Array,
        c0 = Math.floor(cam.x / size),
        r0 = Math.floor(cam.z / size),
        key = `${c0} ${r0} ${Math.round(cam.yaw / 0.07)}`;
      if (key === R.last) {
        this.tufts += R.g.instanceCount;
        continue;
      }
      R.last = key;
      const n = Math.ceil(to / size) + 1,
        most = d.length / 4;
      let k = 0;
      for (let i = -n; i <= n; i++)
        for (let j = -n; j <= n; j++) {
          const x = (c0 + i + 0.5) * size - cam.x,
            z = (r0 + j + 0.5) * size - cam.z,
            e = Math.hypot(x, z),
            f = x * fx + z * fz;
          if (e > to + size || e < from - size * 1.5 || f < -size * 1.5 || Math.abs(x * fz - z * fx) > Math.max(0, f) * tan + size * 1.8 || k >= most) continue;
          d[k * 4] = c0 + i;
          d[k * 4 + 1] = r0 + j;
          k++;
        }
      R.tiles.needsUpdate = true;
      const u = this.place.m.uniforms;
      u.tiles.value = R.tiles;
      u.ring.value.set(from, to, size, 0);
      u.per.value = per;
      u.tallest.value = R.o.tall;
      u.rough.value = noise;
      this.place.run(r, R.to);
      R.g.instanceCount = k * per;
      this.tufts += k * per;
    }
    r.setRenderTarget(null);
  }
  /** The land has changed under it. */
  again() {
    for (const R of this.rings) R.last = "";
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
