// The concept rig's page (README.md): a scene file in, a lit frame out. Bundled with three.js, the
// Atlas and Vista's land rules by render.mjs, and run in Chromium.
import * as THREE from "three";
import { ROCKS, generateWorld } from "../../../../engine/strata/world2d";
import { BIOMES as BIOME_DEFS } from "../../../../engine/strata/biomes";
import { G, GK, biomeAt, ground, groundKind, kindOf, landFromWorld, rockAt, setLand } from "../../vista/land";
import { treeAtCell } from "../../vista/grids";
import { KIND, LITHOLOGY_OF_ROCK, TREE_KINDS, hash2, vnoise } from "../../vista/common";
import { STANDINS } from "./standins";
import { MODELS } from "../models/index";
import type { Group, Instance, MeshData, Scene } from "./types";

const deg = Math.PI / 180;
const col = (h: string) => new THREE.Color(h);
const mix = (a: string, b: string, t: number) => col(a).lerp(col(b), t);

// ---- The land -----------------------------------------------------------------------------------
/** Where the scene is drawn from: positions are handed to the GPU relative to the camera's spot (the
 * world's own, tens of km, lose centimetres in 32-bit floats). */
let OX = 0,
  OZ = 0,
  /** How far trees are drawn (m): nearer, woods show their floor; beyond, the canopy from above. */
  treeFar = 3000;
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Small rises and hollows in the ground round the camera (the land's own heights are smooth at
 * this scale): up to about 0.4 m, gone by 75 m out. */
function hummock(x: number, z: number) {
  const f = 1 - smoothstep(45, 75, Math.hypot(x - OX, z - OZ));
  return f <= 0 ? 0 : f * ((vnoise(x / 7, z / 7, 61) - 0.5) * 0.7 + (vnoise(x / 2.3, z / 2.3, 62) - 0.5) * 0.22);
}
const floorY = (x: number, z: number) => ground(x, z) + hummock(x, z);
let worldKey = "";
function makeWorld(seed: number, n: number) {
  const key = `${seed}:${n}`;
  if (key === worldKey) return;
  setLand(landFromWorld(generateWorld(seed, { n })));
  worldKey = key;
}
/** The ground's colour, from what the land is there (Vista's ground kinds) and its biome's colours. */
function groundColour(x: number, z: number, h: number, slope: number, out: THREE.Color) {
  const b = biomeAt(x, z),
    L = BIOME_DEFS[b],
    k = groundKind(x, z, h, slope, b)[0];
  let c: THREE.Color;
  if (k === KIND.SNOW) c = col("#eef2f5");
  else if (k === KIND.ROCK) c = mix("#857f78", L.earth, 0.15);
  else if (k === KIND.SCREE) c = mix("#a49d93", L.earth, 0.2);
  else if (k === KIND.SAND || k === KIND.SHORE) c = col("#c8b688");
  else if (k === KIND.FOREST || k === KIND.CONIFER) {
    // Woods: their floor where trees are drawn (needle or leaf litter, moss in patches), the
    // canopy's colour beyond. (The canopy's colour for a floor reflects 1 to 4% of the light: a
    // sunlit gap stayed black.)
    const fir = k === KIND.CONIFER,
      moss = smoothstep(0.42, 0.68, vnoise(x / 6, z / 6, 7));
    c = mix(fir ? "#7a5c40" : "#86683f", fir ? "#6d7d38" : "#7c8a44", moss * 0.85);
    c.lerp(fir ? mix(L.leaf, "#1c2c22", 0.55) : mix(L.leaf, "#2a3420", 0.45), smoothstep(treeFar * 0.6, treeFar, Math.hypot(x - OX, z - OZ)));
  }
  else if (k === KIND.ALPINE) c = mix(L.grass, "#a8a56e", 0.35);
  else if (k === KIND.PATH) c = col("#9a8466");
  else if (k === KIND.RIVER || k === KIND.LAKE) c = col(L.earth);
  else c = col(L.grass);
  // (Patches a little lighter and darker, as ground is.)
  const v = 0.9 + 0.2 * vnoise(x / 60, z / 60, 3) + 0.06 * (vnoise(x / 9, z / 9, 4) - 0.5);
  out.copy(c).multiplyScalar(v);
}
/** A square of land centred on (cx, cz), `size` m across, a vertex every `step` m; and its water.
 * `hole`: leave out quads wholly inside this square (the finer land drawn there). `drop`: lowered
 * by this much (a coarse ring under a fine middle). */
function landGrid(cx: number, cz: number, size: number, step: number, hole?: number, drop = 0) {
  const n = Math.round(size / step) + 1,
    x0 = cx - size / 2,
    z0 = cz - size / 2,
    H = new Float32Array(n * n),
    W = new Float32Array(n * n),
    wet = new Uint8Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = x0 + i * step,
        z = z0 + j * step,
        h = ground(x, z) + (step < 2 ? hummock(x, z) : 0),
        k = j * n + i;
      H[k] = h - drop;
      wet[k] = G.level > h ? 1 : 0;
      W[k] = wet[k] ? G.level - drop : h - drop - 3;
    }
  const pos = new Float32Array(n * n * 3),
    cols = new Float32Array(n * n * 3),
    wpos = new Float32Array(n * n * 3),
    c = new THREE.Color();
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i,
        x = x0 + i * step,
        z = z0 + j * step,
        hx = (H[j * n + Math.min(n - 1, i + 1)] - H[j * n + Math.max(0, i - 1)]) / (2 * step),
        hz = (H[Math.min(n - 1, j + 1) * n + i] - H[Math.max(0, j - 1) * n + i]) / (2 * step);
      pos.set([x - OX, H[k], z - OZ], k * 3);
      wpos.set([x - OX, W[k], z - OZ], k * 3);
      groundColour(x, z, H[k] + drop, Math.hypot(hx, hz), c);
      cols.set([c.r, c.g, c.b], k * 3);
    }
  const idx: number[] = [],
    widx: number[] = [],
    inHole = (x: number, z: number) => hole !== undefined && Math.abs(x - cx) < hole / 2 && Math.abs(z - cz) < hole / 2;
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i,
        b = a + 1,
        cc = a + n,
        d = cc + 1;
      if (hole !== undefined && inHole(x0 + i * step, z0 + j * step) && inHole(x0 + (i + 1) * step, z0 + (j + 1) * step)) continue;
      idx.push(a, cc, b, b, cc, d);
      if (wet[a] || wet[b] || wet[cc] || wet[d]) widx.push(a, cc, b, b, cc, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const w = new THREE.BufferGeometry();
  w.setAttribute("position", new THREE.BufferAttribute(wpos, 3));
  w.setIndex(widx);
  w.computeVertexNormals();
  return { land: g, water: w };
}

// ---- Models -----------------------------------------------------------------------------------------
const meshCache = new Map<string, { geom: THREE.BufferGeometry; kind: string }[]>();
/** A model's meshes as geometries (the artist's if there is one by the name, else the stand-in). */
function modelGeoms(name: string, seed = 0, params: Record<string, number | string> = {}) {
  const key = `${name}:${seed}:${JSON.stringify(params)}`;
  let out = meshCache.get(key);
  if (out) return out;
  const m = MODELS[name] ?? STANDINS[name];
  if (!m) throw new Error(`no model "${name}"`);
  const made = m(seed, params),
    list: MeshData[] = Array.isArray(made) ? made : [made];
  out = list.map((d) => {
    const g = new THREE.BufferGeometry(),
      lin = new Float32Array(d.colors.length);
    // (Models give sRGB colours; the renderer lights in linear.)
    for (let k = 0; k < lin.length; k++) {
      const c = d.colors[k];
      lin[k] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }
    g.setAttribute("position", new THREE.BufferAttribute(d.positions, 3));
    g.setAttribute("color", new THREE.BufferAttribute(lin, 3));
    if (d.indices) g.setIndex(new THREE.BufferAttribute(d.indices, 1));
    const open = (d as MeshData & { open?: Float32Array }).open;
    if (open) g.setAttribute("open", new THREE.BufferAttribute(open, 1));
    if (d.normals) g.setAttribute("normal", new THREE.BufferAttribute(d.normals, 3));
    else g.computeVertexNormals();
    return { geom: g, kind: d.kind ?? "solid" };
  });
  meshCache.set(key, out);
  return out;
}
type Things = Map<string, { name: string; seed: number; params: Record<string, number | string>; items: Placed[]; tag: string }>;
type Placed = { x: number; y: number; z: number; scale: number; turn: number; lean: [number, number]; tint: THREE.Color; near?: number };
/** Everything placed, by model (and seed): drawn as instanced meshes, foliage tinted per instance. */
/** Foliage, lit by the crown normals the artist gives (three flips a back face's normal, which
 * turned half of every crown dark), with a little light let through from behind, and less of the
 * sky's light deep in the crown (the `open` channel). */
function foliageMaterial(open: boolean) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    const swap = (src: string, a: string, b: string) => {
      if (!src.includes(a)) throw new Error(`three's shader has no "${a.slice(0, 50)}"`);
      return src.replace(a, b);
    };
    let f = sh.fragmentShader;
    f = swap(f, "#include <normal_fragment_begin>", swap(THREE.ShaderChunk.normal_fragment_begin, "gl_FrontFacing ? 1.0 : - 1.0", "1.0"));
    f = swap(f, "#include <lights_lambert_pars_fragment>", swap(THREE.ShaderChunk.lights_lambert_pars_fragment, "float dotNL = saturate( dot( geometryNormal, directLight.direction ) );", "float rawNL = dot( geometryNormal, directLight.direction ); float dotNL = saturate( rawNL ) + 0.3 * saturate( - rawNL ) + 0.08;"));
    if (open) {
      f = "varying float vOpen;\n" + swap(f, "#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= mix(0.4, 1.0, vOpen);");
      sh.vertexShader = "attribute float open; varying float vOpen;\n" + swap(sh.vertexShader, "#include <begin_vertex>", "#include <begin_vertex>\nvOpen = open;");
    }
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => `foliage${open}`;
  return m;
}
/** The ground, with the detail its vertices are too far apart to hold: litter, needles and moss in
 * woods, a mottle elsewhere, fading out by 140 m. */
function landMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = "varying vec3 vP;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position;");
    sh.fragmentShader =
      `varying vec3 vP;
      float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
      ` +
      sh.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        { float d = length(vP.xz), near = 1.0 - smoothstep(30.0, 140.0, d), fine = 1.0 - smoothstep(6.0, 28.0, d);
          vec2 q = mat2(0.8, 0.6, -0.6, 0.8) * vP.xz;
          float a = vn(q * 1.3), b = vn(q * 4.7 + 9.0), c = vn(q * 13.0 + 3.0), e = vn(q * 37.0 + 17.0);
          float v = 1.0 + near * ((a - 0.5) * 0.45 + (b - 0.5) * 0.4) + fine * ((c - 0.5) * 0.45 + (e - 0.5) * 0.5);
          diffuseColor.rgb *= max(v, 0.15); }`,
      );
  };
  return m;
}
function instanced(by: Things, scene3: THREE.Scene) {
  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    white = new THREE.Color(1, 1, 1);
  for (const { name, seed, params, items, tag } of by.values())
    for (const { geom, kind } of modelGeoms(name, seed, params)) {
      if (!items.length) continue;
      const mat = kind === "foliage" ? foliageMaterial(!!geom.getAttribute("open")) : new THREE.MeshLambertMaterial({ vertexColors: true, ...(kind === "water" ? { transparent: true, opacity: 0.8, side: THREE.DoubleSide } : {}) }),
        mesh = new THREE.InstancedMesh(geom, mat, items.length);
      mesh.userData.tag = tag;
      mesh.frustumCulled = false;
      items.forEach((it, i) => {
        e.set(it.lean[0] * deg, it.turn * deg, it.lean[1] * deg);
        q.setFromEuler(e);
        m4.compose(new THREE.Vector3(it.x - OX, it.y, it.z - OZ), q, new THREE.Vector3(it.scale, it.scale, it.scale));
        mesh.setMatrixAt(i, m4);
        mesh.setColorAt(i, kind === "foliage" ? it.tint : white);
      });
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene3.add(mesh);
    }
}

// ---- The scene ----------------------------------------------------------------------------------------
function place(by: Things, inst: Instance & { near?: number }, tag = "") {
  const seed = inst.seed ?? 0,
    key = `${tag}|${inst.model}:${seed}:${JSON.stringify(inst.params ?? {})}`;
  let e = by.get(key);
  if (!e) by.set(key, (e = { name: inst.model, seed, params: inst.params ?? {}, items: [], tag }));
  e.items.push({
    near: (inst as Instance & { near?: number }).near,
    x: inst.x,
    z: inst.z,
    y: inst.y ?? floorY(inst.x, inst.z),
    scale: inst.scale ?? 1,
    turn: inst.turn ?? 0,
    lean: inst.lean ?? [0, 0],
    tint: inst.tint ? col(inst.tint) : new THREE.Color(1, 1, 1),
  });
}
/** A group's instances, placed by rule. */
function groupInstances(g: Group): Instance[] {
  const out: Instance[] = [],
    n = g.n ?? 8,
    R = g.radius ?? 40,
    r = (k: number, s: number) => hash2(k, s, g.seed ?? 1);
  if (g.kind === "village")
    for (let k = 0, tries = 0; out.length < n && tries < n * 20; tries++, k++) {
      const a = r(k, 1) * Math.PI * 2,
        d = R * Math.sqrt(r(k, 2)),
        x = g.x + Math.cos(a) * d,
        z = g.z + Math.sin(a) * d,
        h = ground(x, z);
      if (G.level > h - 0.5 || G.river - G.rw < 6) continue;
      const sl = Math.hypot(ground(x + 4, z) - ground(x - 4, z), ground(x, z + 4) - ground(x, z - 4)) / 8;
      if (sl > 0.3 || out.some((o) => Math.hypot(o.x - x, o.z - z) < 13)) continue;
      out.push({ model: "house", x, z, y: h - 0.3, turn: Math.round(r(k, 3) * 4) * 90 + (r(k, 4) - 0.5) * 20, seed: Math.floor(r(k, 5) * 64) });
    }
  else if (g.kind === "herd")
    for (let k = 0; k < n; k++) {
      const a = r(k, 1) * Math.PI * 2,
        d = R * Math.sqrt(r(k, 2));
      // Mostly heads down; one in four up and looking at the camera's side; one stag, a fawn or two.
      const x = g.x + Math.cos(a) * d,
        z = g.z + Math.sin(a) * d,
        q = r(k, 5),
        gait = q < 0.25 ? "alert" : q < 0.72 ? "graze" : q < 0.86 ? "stand" : "walk",
        turn = gait === "alert" ? Math.atan2(z - OZ, OX - x) / deg + (r(k, 6) - 0.5) * 50 : r(k, 3) * 360;
      out.push({ model: "deer", x, z, turn, scale: 0.92 + 0.16 * r(k, 4), seed: k, params: { sex: k === 0 ? "stag" : r(k, 7) < 0.2 ? "fawn" : "hind", gait, phase: Math.round(r(k, 8) * 8) / 8, detail: 2 } });
    }
  else if (g.kind === "flock")
    for (let k = 0; k < n; k++) {
      const x = g.x + (r(k, 1) - 0.5) * R,
        z = g.z + (r(k, 2) - 0.5) * R;
      out.push({ model: "bird", x, z, y: ground(g.x, g.z) + (g.y ?? 60) + (r(k, 3) - 0.5) * 12, turn: (g.heading ?? 0) - 90, scale: 1.2 });
    }
  else if (g.kind === "party") {
    const hd = (g.heading ?? 0) * deg;
    for (let k = 0; k < 4; k++) out.push({ model: "person", x: g.x - Math.sin(hd) * k * 2.6, z: g.z - Math.cos(hd) * k * 2.6, turn: -(g.heading ?? 0) + 90, seed: k });
  } else if (g.kind === "gap") {
    // A gap in a wood: saplings and poles round its edge and in it, ferns in drifts on its floor.
    const sp = String((g as Group & { species?: string }).species ?? "spruce");
    for (let k = 0; k < n; k++) {
      const a = r(k, 1) * Math.PI * 2,
        d = R * (0.5 + 0.55 * Math.sqrt(r(k, 2)));
      out.push({ model: sp, x: g.x + Math.cos(a) * d, z: g.z + Math.sin(a) * d, seed: k, turn: r(k, 3) * 360, params: { age: 0.03 + 0.13 * r(k, 4) ** 1.6, crowd: 0.2, detail: 2 } });
    }
    out.push(...ferns(g, R * 0.8, 4 + Math.floor(n / 3)));
  } else if (g.kind === "floor") {
    // The floor of a wood round a point: a snag, logs, stumps, shrubs, ferns in drifts.
    const at = (k: number, s: number) => {
      const a = r(k, s) * Math.PI * 2,
        d = R * (0.25 + 0.75 * Math.sqrt(r(k, s + 1)));
      return { x: g.x + Math.cos(a) * d, z: g.z + Math.sin(a) * d };
    };
    for (let k = 0; k < 2; k++) out.push({ model: "snag", ...at(k, 10), seed: k, turn: r(k, 12) * 360, params: { age: 0.6 + 0.3 * r(k, 13), broken: 0.3 + 0.5 * r(k, 14), detail: 2 } });
    for (let k = 0; k < 3; k++) out.push({ model: "log", ...at(k, 20), seed: k, turn: r(k, 22) * 360, params: { length: 8 + 14 * r(k, 23), girth: 0.2 + 0.25 * r(k, 24), roots: r(k, 25) < 0.4 ? 1 : 0, detail: 2 } });
    for (let k = 0; k < 3; k++) out.push({ model: "stump", ...at(k, 30), seed: k, turn: r(k, 32) * 360, params: { girth: 0.25 + 0.25 * r(k, 33), height: 0.3 + 0.8 * r(k, 34), cut: 0, detail: 2 } });
    for (let k = 0; k < 4; k++) out.push({ model: "shrub", ...at(k, 40), seed: k, turn: r(k, 42) * 360, params: { size: 0.2 + 0.5 * r(k, 43), leaf: "#4f6a34", detail: 1 } });
    out.push(...ferns(g, R, 6 + Math.floor(n / 2)));
  } else if (g.kind === "skystone")
    for (let k = 0; k < n; k++) {
      const s = k === 0 ? 1 : 0.25 + 0.3 * r(k, 1),
        a = r(k, 2) * Math.PI * 2,
        size = g.radius ?? 60,
        d = k === 0 ? 0 : size * (1.7 + 2.4 * r(k, 3));
      out.push({ model: "skystone", x: g.x + Math.cos(a) * d, z: g.z + Math.sin(a) * d, y: ground(g.x, g.z) + (g.y ?? 600) + (k ? (r(k, 4) - 0.45) * size * 1.6 : 0), seed: k, params: { size: size * s, fall: k === 0 ? 1 : 0, rock: lithology(g.x, g.z), detail: 2 } });
    }
  return out;
}
/** Variants of an artist's tree model: for a height, the age whose tree is nearest it in height
 * (an old tree scaled down is not a young one), scaled by up to 15% to match; six seeds each. */
const AGES = [0.12, 0.3, 0.5, 0.7, 0.9],
  variantH = new Map<string, number>();
function treeVariant(name: string, h: number, crowd: number, detail: number, slot: number) {
  let best = { age: AGES[0], h: 1 },
    bd = Infinity;
  for (const age of AGES) {
    const key = `${name}:${slot}:${age}:${crowd}`;
    let vh = variantH.get(key);
    if (vh === undefined) {
      // (Its height, from the far detail: quick to make, the same tree.)
      let top = 0;
      for (const { geom } of modelGeoms(name, slot, { age, crowd, detail: 0 })) {
        geom.computeBoundingBox();
        top = Math.max(top, geom.boundingBox!.max.y);
      }
      variantH.set(key, (vh = top));
    }
    const dd = Math.abs(Math.log(h / vh));
    if (dd < bd) (bd = dd), (best = { age, h: vh });
  }
  return { seed: slot, params: { age: best.age, crowd, detail }, scale: Math.max(0.85, Math.min(1.15, h / best.h)) };
}
/** Ferns in drifts of 5 to 12 round a point, `drifts` of them within `R`. */
function ferns(g: Group, R: number, drifts: number): Instance[] {
  const out: Instance[] = [],
    r = (k: number, s: number) => hash2(k, s, (g.seed ?? 1) + 77);
  for (let j = 0; j < drifts; j++) {
    const a = r(j, 1) * Math.PI * 2,
      d = R * Math.sqrt(r(j, 2)),
      cx = g.x + Math.cos(a) * d,
      cz = g.z + Math.sin(a) * d,
      m = 5 + Math.floor(r(j, 3) * 8);
    for (let k = 0; k < m; k++) {
      const b = r(j * 31 + k, 4) * Math.PI * 2,
        e = 2.5 * Math.sqrt(r(j * 31 + k, 5));
      out.push({ model: "fern", x: cx + Math.cos(b) * e, z: cz + Math.sin(b) * e, seed: k % 4, turn: r(j * 31 + k, 6) * 360, params: { size: 0.5 + 0.5 * r(j * 31 + k, 7), season: 0.1 * r(j, 8), detail: Math.hypot(cx - OX, cz - OZ) < 18 ? 2 : 1 } });
    }
  }
  return out;
}
/** What the bedrock is made of at a point, as the artist's rocks name it. */
const lithology = (x: number, z: number) => LITHOLOGY_OF_ROCK[ROCKS[rockAt(x, z)].name] ?? "granite";
/** Rocks where the land is rocky (outcrops and scree on rock and scree, a boulder here and there on
 * grass), of their own bedrock, in the camera's view out to 900 m. */
function scatterRocks(sc: Scene, by: Things) {
  const cx = sc.camera.x,
    cz = sc.camera.z,
    yaw = sc.camera.yaw * deg,
    half = (sc.camera.fov * deg * 1.6) / 2 + 0.1,
    cell = 7,
    far = 900;
  let n = 0;
  for (let j = Math.floor((cz - far) / cell); j <= (cz + far) / cell; j++)
    for (let i = Math.floor((cx - far) / cell); i <= (cx + far) / cell; i++) {
      const x = (i + 0.1 + 0.8 * hash2(i, j, 81)) * cell,
        z = (j + 0.1 + 0.8 * hash2(i, j, 82)) * cell,
        d = Math.hypot(x - cx, z - cz),
        a = Math.atan2(x - cx, z - cz) - yaw,
        p = hash2(i, j, 83);
      if (p > 0.4 || d > far || d < 7 || Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > half) continue;
      const h = ground(x, z);
      if (G.level > h) continue;
      const slope = Math.hypot(ground(x + 3, z) - ground(x - 3, z), ground(x, z + 3) - ground(x, z - 3)) / 6,
        k = groundKind(x, z, h, slope, biomeAt(x, z))[0],
        rocky = k === KIND.ROCK || k === KIND.SCREE;
      if (p > (rocky ? 0.4 : k === KIND.SHORE ? 0.12 : 0.012)) continue;
      const q = hash2(i, j, 84),
        model = !rocky ? "rock" : k === KIND.SCREE ? (q < 0.6 ? "scree" : "rock") : q < 0.45 ? "outcrop" : q < 0.7 ? "slab" : "rock",
        size = model === "outcrop" ? 5 + 5 * hash2(i, j, 85) : 0.7 + 2.6 * hash2(i, j, 85) ** 2;
      place(by, { model, x, z, turn: hash2(i, j, 86) * 360, seed: Math.floor(q * 64) % 6, params: { rock: lithology(x, z), size: Math.round(size), moss: rocky ? 0.1 : 0.5, detail: d < 60 ? 2 : d < 300 ? 1 : 0 } }, "rocks");
      n++;
    }
  return n;
}
/** Trees by Vista's own rule (treeAtCell) in the camera's view: every 2 m cell out to `near`, every
 * other one out to `far` (drawn a little larger, so the woods keep their look). */
function scatterTrees(sc: Scene, by: Things) {
  const near = sc.trees?.near ?? 1200,
    far = sc.trees?.far ?? 3000,
    cx = sc.camera.x,
    cz = sc.camera.z,
    yaw = sc.camera.yaw * deg,
    half = (sc.camera.fov * deg * 1.6) / 2 + 0.15,
    gaps = (sc.groups ?? []).filter((g) => g.kind === "gap"),
    cell = 2,
    tint = new THREE.Color();
  let n = 0;
  for (let wr = Math.floor((cz - far) / cell); wr <= (cz + far) / cell; wr++)
    for (let wc = Math.floor((cx - far) / cell); wc <= (cx + far) / cell; wc++) {
      const x = wc * cell,
        z = wr * cell,
        dx = x - cx,
        dz = z - cz,
        d = Math.hypot(dx, dz);
      if (d > far || d < (sc.trees?.clear ?? 3)) continue;
      if (gaps.some((g) => Math.hypot(x - g.x, z - g.z) < (g.radius ?? 15))) continue;
      const step = d < near ? 1 : 2;
      if (step > 1 && (wc % 2 || wr % 2)) continue;
      if (hash2(wc, wr, 11) >= 0.24) continue;
      const ang = Math.atan2(dx, dz) - yaw;
      if (Math.abs(Math.atan2(Math.sin(ang), Math.cos(ang))) > half) continue;
      const gh = ground(x, z);
      if (G.level > gh) continue;
      const shore = G.river - G.rw < 4,
        slope = Math.hypot(ground(x + cell, z) - ground(x - cell, z), ground(x, z + cell) - ground(x, z - cell)) / (2 * cell);
      if (slope > 0.9) continue;
      const b = biomeAt(x, z),
        k = shore ? KIND.SHORE : kindOf(x, z, gh, slope, b),
        t = treeAtCell(wc, wr, x, z, gh, slope, b, k, shore ? 0 : GK.forest, shore ? 0 : GK.edge, cell);
      if (!t) continue;
      const wood = k === KIND.FOREST || k === KIND.CONIFER,
        wild = wood ? (sc.trees?.wild ?? 0) : 0;
      // (Gaps where the canopy has come down, a few trees across.)
      if (wild && vnoise(x / 16, z / 16, 71) > 1 - 0.24 * wild) continue;
      const kind = TREE_KINDS[t[4]],
        nm = (wood && sc.trees?.only) || kind.name,
        v = hash2(wc, wr, 31),
        turn = hash2(wc, wr, 32) * 360,
        lean: [number, number] = [(hash2(wc, wr, 33) - 0.5) * 4, (hash2(wc, wr, 34) - 0.5) * 4];
      if (MODELS[nm]) {
        // The artist's model of the species: its age from the height the land gives the tree, its
        // crowding from whether it stands in the wood or at an edge, its detail by distance.
        const crowd = (k === KIND.FOREST || k === KIND.CONIFER) && GK.forest > 0.5 ? 0.8 : 0.25,
          detail = d < 40 ? 2 : d < 250 ? 1 : 0,
          // Younger trees in patches (where a gap opened once and grew back) and here and there.
          patch = smoothstep(0.5, 0.72, vnoise(x / 24, z / 24, 72)),
          young = wood && hash2(wc, wr, 35) < Math.max(sc.trees?.mixed ?? 0, wild * (0.12 + 0.75 * patch)),
          pick = treeVariant(nm, young ? t[3] * (0.2 + 0.5 * hash2(wc, wr, 36)) : t[3], crowd, detail, Math.floor(v * 16));
        // (A few percent dead and still standing.)
        if (wild && /spruce|fir/.test(nm) && hash2(wc, wr, 37) < 0.035 * wild) place(by, { model: "snag", x: t[0], z: t[2], y: floorY(t[0], t[2]), seed: Math.floor(v * 8), turn, params: { age: 0.6, broken: 0.35 + 0.5 * Math.round(hash2(wc, wr, 38) * 3) / 3, detail: Math.min(detail, 1) } });
        else place(by, { model: nm, x: t[0], z: t[2], y: floorY(t[0], t[2]) - 0.1, scale: pick.scale, turn, lean, seed: pick.seed, params: pick.params, near: d });
      } else {
        const model = /spruce|fir|pine|larch|juniper|cypress/.test(nm) ? "conifer" : /birch|aspen/.test(nm) ? "birch" : "broadleaf";
        tint.set(kind.leaf).multiplyScalar(0.82 + 0.36 * v);
        place(by, { model, x: t[0], z: t[2], y: t[1], scale: t[3] * (step > 1 ? 1.15 : 1), turn, lean, tint: `#${tint.getHexString()}` });
      }
      n++;
    }
  return n;
}
/** A sky dome: the horizon colour rising to the zenith's, and a glow round the sun. */
function sky(sc: Scene, sunDir: THREE.Vector3) {
  const g = new THREE.SphereGeometry(90000, 32, 16),
    m = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { zen: { value: col(sc.sky?.zenith ?? "#5f86c4") }, hor: { value: col(sc.sky?.horizon ?? "#e8c9a8") }, sun: { value: sunDir }, glow: { value: col(sc.sun.color ?? "#ffd9a8") } },
      vertexShader: "varying vec3 vd; void main(){ vd = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader:
        "uniform vec3 zen, hor, sun, glow; varying vec3 vd; void main(){ float t = pow(clamp(vd.y, 0.0, 1.0), 0.55); vec3 c = mix(hor, zen, t); float s = max(dot(normalize(vd), normalize(sun)), 0.0); c += glow * (pow(s, 64.0) * 0.6 + pow(s, 900.0) * 3.0); gl_FragColor = vec4(c, 1.0); }",
    });
  return new THREE.Mesh(g, m);
}
/** The last pass: the linear frame, plus light scattered in the air on its way to the eye (marched
 * through the sun's shadow map, so gaps in a canopy throw shafts), then tone and colour. */
function finishPass(sc: Scene, sun: THREE.DirectionalLight, cam: THREE.PerspectiveCamera, sunDir: THREE.Vector3, target: THREE.WebGLRenderTarget) {
  const m = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        img: { value: target.texture },
        dep: { value: target.depthTexture },
        shm: { value: null as THREE.Texture | null },
        shM: { value: sun.shadow.matrix },
        inv: { value: new THREE.Matrix4() },
        eye: { value: cam.position },
        sd: { value: sunDir },
        sc: { value: col(sc.sun.color ?? "#ffd9a8") },
        k: { value: sc.sun.shafts ?? 0 },
        far: { value: sc.sun.reach ?? 1300 },
      },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `#include <common>
      #include <packing>
      uniform sampler2D img, dep, shm; uniform mat4 shM, inv; uniform vec3 eye, sd, sc; uniform float k, far; varying vec2 vUv;
      void main(){
        vec3 c = texture2D(img, vUv).rgb;
        if (k > 0.0) {
          vec4 p = inv * vec4(vUv * 2.0 - 1.0, texture2D(dep, vUv).r * 2.0 - 1.0, 1.0);
          vec3 ray = p.xyz / p.w - eye; float len = min(length(ray), far * 0.9); ray = normalize(ray);
          float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), lit = 0.0;
          const int N = 56;
          for (int i = 0; i < N; i++) {
            float t = (float(i) + jit) / float(N); t = t * t * len;
            vec4 q = shM * vec4(eye + ray * t, 1.0); vec3 u = q.xyz / q.w;
            float on = (u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) ? 0.0 : step(u.z - 0.0002, unpackRGBAToDepth(texture2D(shm, u.xy)));
            lit += on * 2.0 * sqrt(t / max(len, 1e-3)) * len / float(N) * exp(-t / (far * 0.6));
          }
          float mu = max(dot(ray, sd), 0.0);
          c += sc * lit * k * (0.14 + 1.9 * pow(mu, 5.0));
        }
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
    q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m),
    s = new THREE.Scene();
  q.frustumCulled = false;
  s.add(q);
  return { scene: s, material: m };
}
async function render(sc: Scene, w: number, h: number) {
  const t0 = performance.now();
  makeWorld(sc.world.seed, sc.world.n ?? 512);
  const tw = performance.now();
  const canvas = document.getElementById("c") as HTMLCanvasElement,
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(w, h, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = sc.exposure ?? 1.35;
  OX = sc.camera.x;
  OZ = sc.camera.z;
  treeFar = sc.trees?.far ?? 3000;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const s3 = new THREE.Scene(),
    horizon = col(sc.sky?.horizon ?? "#e8c9a8");
  s3.fog = new THREE.FogExp2(horizon, sc.sky?.haze ?? 4.5e-5);
  // The camera.
  const C = sc.camera,
    cy = ground(C.x, C.z) + C.up,
    cam = new THREE.PerspectiveCamera(C.fov, w / h, 1, 120000),
    yaw = C.yaw * deg,
    pitch = C.pitch * deg;
  cam.position.set(0, cy, 0);
  cam.lookAt(Math.sin(yaw) * Math.cos(pitch), cy + Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  // The sun and the sky.
  const az = sc.sun.azimuth * deg,
    el = sc.sun.elevation * deg,
    sunDir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  const dome = sky(sc, sunDir);
  dome.position.copy(cam.position);
  s3.add(dome);
  const sun = new THREE.DirectionalLight(col(sc.sun.color ?? "#ffd9a8"), sc.sun.intensity ?? 3.2),
    reach = sc.sun.reach ?? 1300,
    look = new THREE.Vector3(Math.sin(yaw) * reach * 0.54, cy, Math.cos(yaw) * reach * 0.54);
  look.y = ground(look.x + OX, look.z + OZ);
  sun.position.copy(look).addScaledVector(sunDir, 6000);
  sun.target.position.copy(look);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 100, far: 14000 });
  sun.shadow.bias = -0.0004 * Math.min(1, reach / 1300);
  sun.shadow.normalBias = (1.5 * reach) / 1300;
  s3.add(sun, sun.target);
  s3.add(new THREE.HemisphereLight(col(sc.sky?.zenith ?? "#8fb0e0").lerp(col(sc.sky?.horizon ?? "#e8c9a8"), 0.35).lerp(new THREE.Color(0.55, 0.55, 0.55), 0.35), col(sc.sky?.bounce ?? "#6a5a40"), sc.sky?.light ?? 1.3));
  // The land: fine round the camera, coarse out to the far hills.
  const patch = landGrid(C.x, C.z, 160, 0.5),
    fine = landGrid(C.x, C.z, 7000, 8, 144),
    coarse = landGrid(C.x, C.z, 70000, 140, 7000 - 280, 1.5),
    landMat = landMaterial(),
    waterMat = new THREE.MeshPhongMaterial({ color: col("#4f7f9a"), specular: col("#cfe0f0"), shininess: 80, transparent: true, opacity: 0.88 });
  for (const part of [patch, fine, coarse]) {
    const L = new THREE.Mesh(part.land, landMat);
    L.receiveShadow = true;
    L.castShadow = part !== coarse;
    s3.add(L, new THREE.Mesh(part.water, waterMat));
  }
  const tl = performance.now();
  // Trees, groups and set pieces.
  const by = new Map() as Things,
    nTrees = scatterTrees(sc, by);
  // The dozen nearest of the artist's trees, each a tree of its own at full detail.
  const near: { key: string; i: number; d: number }[] = [];
  for (const [key, e] of by) if (MODELS[e.name]) e.items.forEach((it, i) => it.near !== undefined && near.push({ key, i, d: it.near }));
  near.sort((a, b) => a.d - b.d);
  const take = new Set(near.slice(0, 12).map((q) => `${q.key}#${q.i}`));
  for (const [key, e] of [...by]) {
    if (!MODELS[e.name]) continue;
    const keep: Placed[] = [];
    e.items.forEach((it, i) => {
      if (!take.has(`${key}#${i}`)) return keep.push(it);
      const seed = 100 + i + Math.floor(it.x * 7 + it.z * 13) % 1000;
      place(by, { model: e.name, x: it.x, z: it.z, y: it.y, scale: it.scale, turn: it.turn, lean: it.lean, seed, params: { ...e.params, detail: 2 } });
    });
    e.items = keep;
  }
  // (Nothing tall within 9 m of the camera: up close a sapling's boughs fill the frame. Ferns may.)
  const tall = (m: string) => m !== "fern" && m !== "person" && m !== "bird" && m !== "skystone" && m !== "house" && m !== "bridge";
  const tags = (sc.groups ?? []).map((g, i) => `${g.kind} ${i + 1}`);
  if (scatterRocks(sc, by)) tags.push("rocks");
  (sc.groups ?? []).forEach((g, gi) => {
    for (const i of groupInstances(g)) if (!tall(i.model) || Math.hypot(i.x - C.x, i.z - C.z) > 9) place(by, i, tags[gi]);
  });
  for (const i of sc.instances ?? []) place(by, i, "instances");
  if (sc.instances?.length) tags.push("instances");
  instanced(by, s3);
  const tt = performance.now();
  const target = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType) }),
    last = finishPass(sc, sun, cam, sunDir, target),
    flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    draw = () => {
      renderer.setRenderTarget(target);
      renderer.render(s3, cam);
      renderer.setRenderTarget(null);
      last.material.uniforms.shm.value = sun.shadow.map!.texture;
      last.material.uniforms.inv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
      renderer.render(last.scene, flat);
    };
  draw();
  const png = canvas.toDataURL("image/png"),
    tr = performance.now();
  // What shows of each group: the frame drawn again without it (the shadows left as they were), and
  // the pixels that change counted. A group that shows none is out of the frame, or hidden.
  const gl = renderer.getContext(),
    read = () => {
      const px = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return px;
    },
    shows: Record<string, number> = {};
  renderer.shadowMap.autoUpdate = false;
  last.material.uniforms.k.value = 0;
  draw();
  const whole = read();
  for (const tag of tags) {
    const of = s3.children.filter((o) => o.userData.tag === tag);
    for (const o of of) o.visible = false;
    draw();
    const px = read();
    let n = 0;
    for (let i = 0; i < px.length; i += 4) if (Math.abs(px[i] - whole[i]) + Math.abs(px[i + 1] - whole[i + 1]) + Math.abs(px[i + 2] - whole[i + 2]) > 12) n++;
    shows[tag] = n;
    for (const o of of) o.visible = true;
  }
  return { png, ms: { world: tw - t0, land: tl - tw, things: tt - tl, render: tr - tt }, trees: nTrees, shows };
}
(window as unknown as { rig: unknown }).rig = { render };
