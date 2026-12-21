// The concept rig's page (README.md): a scene file in, a lit frame out. Bundled with three.js, the
// Atlas and Vista's land rules by render.mjs, and run in Chromium.
import * as THREE from "three";
import { generateWorld } from "../../../../engine/strata/world2d";
import { BIOMES as BIOME_DEFS } from "../../../../engine/strata/biomes";
import { G, GK, biomeAt, ground, groundKind, kindOf, landFromWorld, setLand } from "../../vista/land";
import { treeAtCell } from "../../vista/grids";
import { KIND, TREE_KINDS, hash2, vnoise } from "../../vista/common";
import { STANDINS } from "./standins";
import { MODELS } from "../models/index";
import type { Group, Instance, MeshData, Scene } from "./types";

const deg = Math.PI / 180;
const col = (h: string) => new THREE.Color(h);
const mix = (a: string, b: string, t: number) => col(a).lerp(col(b), t);

// ---- The land -----------------------------------------------------------------------------------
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
  else if (k === KIND.FOREST) c = mix(L.leaf, "#2a3420", 0.45);
  else if (k === KIND.CONIFER) c = mix(L.leaf, "#1c2c22", 0.55);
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
        h = ground(x, z),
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
      pos.set([x, H[k], z], k * 3);
      wpos.set([x, W[k], z], k * 3);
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
    if (d.normals) g.setAttribute("normal", new THREE.BufferAttribute(d.normals, 3));
    else g.computeVertexNormals();
    return { geom: g, kind: d.kind ?? "solid" };
  });
  meshCache.set(key, out);
  return out;
}
type Placed = { x: number; y: number; z: number; scale: number; turn: number; lean: [number, number]; tint: THREE.Color; near?: number };
/** Everything placed, by model (and seed): drawn as instanced meshes, foliage tinted per instance. */
function instanced(by: Map<string, { name: string; seed: number; params: Record<string, number | string>; items: Placed[] }>, scene3: THREE.Scene) {
  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    white = new THREE.Color(1, 1, 1);
  for (const { name, seed, params, items } of by.values())
    for (const { geom, kind } of modelGeoms(name, seed, params)) {
      if (!items.length) continue;
      const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: kind === "foliage" ? THREE.DoubleSide : THREE.FrontSide }),
        mesh = new THREE.InstancedMesh(geom, mat, items.length);
      items.forEach((it, i) => {
        e.set(it.lean[0] * deg, it.turn * deg, it.lean[1] * deg);
        q.setFromEuler(e);
        m4.compose(new THREE.Vector3(it.x, it.y, it.z), q, new THREE.Vector3(it.scale, it.scale, it.scale));
        mesh.setMatrixAt(i, m4);
        mesh.setColorAt(i, kind === "foliage" ? it.tint : white);
      });
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene3.add(mesh);
    }
}

// ---- The scene ----------------------------------------------------------------------------------------
function place(by: Map<string, { name: string; seed: number; params: Record<string, number | string>; items: Placed[] }>, inst: Instance & { near?: number }) {
  const seed = inst.seed ?? 0,
    key = `${inst.model}:${seed}:${JSON.stringify(inst.params ?? {})}`;
  let e = by.get(key);
  if (!e) by.set(key, (e = { name: inst.model, seed, params: inst.params ?? {}, items: [] }));
  e.items.push({
    near: (inst as Instance & { near?: number }).near,
    x: inst.x,
    z: inst.z,
    y: inst.y ?? ground(inst.x, inst.z),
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
      out.push({ model: "deer", x: g.x + Math.cos(a) * d, z: g.z + Math.sin(a) * d, turn: r(k, 3) * 360, scale: 0.9 + 0.2 * r(k, 4) });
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
        d = R * Math.sqrt(r(k, 2)) * 1.1;
      out.push({ model: sp, x: g.x + Math.cos(a) * d, z: g.z + Math.sin(a) * d, seed: k % 6, turn: r(k, 3) * 360, params: { age: 0.04 + 0.2 * r(k, 4), crowd: 0.2, detail: 1 } });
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
        d = k === 0 ? 0 : R * (0.6 + r(k, 3));
      out.push({ model: "skystone", x: g.x + Math.cos(a) * d, z: g.z + Math.sin(a) * d, y: ground(g.x, g.z) + (g.y ?? 600) + (k ? (r(k, 4) - 0.5) * 120 : 0), scale: s * ((g.radius ?? 60) / 22), seed: k });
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
      out.push({ model: "fern", x: cx + Math.cos(b) * e, z: cz + Math.sin(b) * e, seed: k % 4, turn: r(j * 31 + k, 6) * 360, params: { size: 0.5 + 0.5 * r(j * 31 + k, 7), season: 0.1 * r(j, 8), detail: 1 } });
    }
  }
  return out;
}
/** Trees by Vista's own rule (treeAtCell) in the camera's view: every 2 m cell out to `near`, every
 * other one out to `far` (drawn a little larger, so the woods keep their look). */
function scatterTrees(sc: Scene, by: Map<string, { name: string; seed: number; params: Record<string, number | string>; items: Placed[] }>) {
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
      const kind = TREE_KINDS[t[4]],
        nm = kind.name,
        v = hash2(wc, wr, 31),
        turn = hash2(wc, wr, 32) * 360,
        lean: [number, number] = [(hash2(wc, wr, 33) - 0.5) * 4, (hash2(wc, wr, 34) - 0.5) * 4];
      if (MODELS[nm]) {
        // The artist's model of the species: its age from the height the land gives the tree, its
        // crowding from whether it stands in the wood or at an edge, its detail by distance.
        const crowd = (k === KIND.FOREST || k === KIND.CONIFER) && GK.forest > 0.5 ? 0.8 : 0.25,
          detail = d < 250 ? 1 : 0,
          young = crowd > 0.5 && hash2(wc, wr, 35) < (sc.trees?.mixed ?? 0),
          pick = treeVariant(nm, young ? t[3] * (0.25 + 0.4 * hash2(wc, wr, 36)) : t[3], crowd, detail, Math.floor(v * 6));
        place(by, { model: nm, x: t[0], z: t[2], y: t[1], scale: pick.scale, turn, lean, seed: pick.seed, params: pick.params, near: d });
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
async function render(sc: Scene, w: number, h: number) {
  const t0 = performance.now();
  makeWorld(sc.world.seed, sc.world.n ?? 512);
  const tw = performance.now();
  const canvas = document.getElementById("c") as HTMLCanvasElement,
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(w, h, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = sc.exposure ?? 1.35;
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
  cam.position.set(C.x, cy, C.z);
  cam.lookAt(C.x + Math.sin(yaw) * Math.cos(pitch), cy + Math.sin(pitch), C.z + Math.cos(yaw) * Math.cos(pitch));
  // The sun and the sky.
  const az = sc.sun.azimuth * deg,
    el = sc.sun.elevation * deg,
    sunDir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  const dome = sky(sc, sunDir);
  dome.position.copy(cam.position);
  s3.add(dome);
  const sun = new THREE.DirectionalLight(col(sc.sun.color ?? "#ffd9a8"), sc.sun.intensity ?? 3.2),
    look = new THREE.Vector3(C.x + Math.sin(yaw) * 700, cy, C.z + Math.cos(yaw) * 700);
  look.y = ground(look.x, look.z);
  sun.position.copy(look).addScaledVector(sunDir, 6000);
  sun.target.position.copy(look);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -1300, right: 1300, top: 1300, bottom: -1300, near: 100, far: 14000 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 1.5;
  s3.add(sun, sun.target);
  s3.add(new THREE.HemisphereLight(col(sc.sky?.zenith ?? "#8fb0e0"), col("#6a5a40"), 1.3));
  // The land: fine round the camera, coarse out to the far hills.
  const fine = landGrid(C.x, C.z, 7000, 8),
    coarse = landGrid(C.x, C.z, 70000, 140, 7000 - 280, 1.5),
    landMat = new THREE.MeshLambertMaterial({ vertexColors: true }),
    waterMat = new THREE.MeshPhongMaterial({ color: col("#4f7f9a"), specular: col("#cfe0f0"), shininess: 80, transparent: true, opacity: 0.88 });
  for (const part of [fine, coarse]) {
    const L = new THREE.Mesh(part.land, landMat);
    L.receiveShadow = true;
    L.castShadow = part === fine;
    s3.add(L, new THREE.Mesh(part.water, waterMat));
  }
  const tl = performance.now();
  // Trees, groups and set pieces.
  const by = new Map<string, { name: string; seed: number; params: Record<string, number | string>; items: Placed[] }>(),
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
  for (const g of sc.groups ?? []) for (const i of groupInstances(g)) if (!tall(i.model) || Math.hypot(i.x - C.x, i.z - C.z) > 9) place(by, i);
  for (const i of sc.instances ?? []) place(by, i);
  instanced(by, s3);
  const tt = performance.now();
  renderer.render(s3, cam);
  const tr = performance.now();
  return { png: canvas.toDataURL("image/png"), ms: { world: tw - t0, land: tl - tw, things: tt - tl, render: tr - tt }, trees: nTrees };
}
(window as unknown as { rig: unknown }).rig = { render };
