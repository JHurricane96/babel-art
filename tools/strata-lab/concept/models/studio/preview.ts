// A check on the models, not the concept rig: a small software renderer in Node (no browser, no
// GPU) that puts models on rolling ground under one sun with cast shadows and haze, so that a
// model is looked at in a frame from its first hour. The rig (../../rig) makes the real pictures.
//
//   npx tsx tools/strata-lab/concept/models/studio/preview.ts OUT.png [--view=row|near|portrait|gait|ground|sky|grove|hill]
//       [--models=spruce,fir,birch,alder] [--seed=1] [--detail=2] [--sun=az,el] [--w=1280 --h=720]
//       [--ss=2] [--wind=0] [--crowd=0.3] [--ages=0.08,0.3,0.6,1]
//
//   row    each model at several ages, side by side, with a 1.8 m post for scale
//   near   small things (ferns, logs, shrubs) from standing height a few steps away
//   grove  a mixed stand seen from its edge at eye height (near trees at detail 2, far at 0)
//   hill   several hundred far trees on a slope, all at detail 0

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { MODELS, TREES, type MeshData } from "../index";
import { Mesh, type V3, UP, clamp, cross, dot, hex, lerp, mix, norm, rng, sub, bounds } from "../mesh";

const args = process.argv.slice(2);
const opt = (k: string, d: string) => (args.find((a) => a.startsWith(`--${k}=`)) ?? `--${k}=${d}`).split("=")[1];
const out = args.find((a) => !a.startsWith("--")) ?? "/tmp/concept-preview.png";
const VIEW = opt("view", "row"),
  NAMES = opt("models", TREES.join(",")).split(","),
  SEED = +opt("seed", "1"),
  DETAIL = +opt("detail", "2"),
  W0 = +opt("w", "1280"),
  H0 = +opt("h", "720"),
  SS = +opt("ss", "2"),
  WIND = +opt("wind", "0"),
  SEASON = opt("season", ""),
  // --params=coat:red,pack:1 goes to every model made
  EXTRA: Record<string, string | number> = Object.fromEntries(
    opt("params", "")
      .split(",")
      .filter(Boolean)
      .map((kv) => kv.split(":"))
      .map(([k, v]) => [k, v !== "" && !isNaN(Number(v)) ? Number(v) : v]),
  ),
  CROWD = +opt("crowd", "0.3"),
  AGES = opt("ages", "0.08,0.3,0.6,1").split(",").map(Number),
  [SUN_AZ, SUN_EL] = opt("sun", VIEW === "hill" ? "200,18" : "215,24").split(",").map(Number);

type Inst = { meshes: MeshData[]; x: number; y: number; z: number; scale: number; turn: number };

// ------------------------------------------------------------ the scene
const ground = (x: number, z: number) =>
  0.7 * Math.sin(x * 0.05 + 1) * Math.cos(z * 0.043) + 0.25 * Math.sin(x * 0.21) * Math.sin(z * 0.17 + 2) + (VIEW === "hill" ? 0.32 * Math.max(0, z) + 6 * Math.sin(x * 0.012) : 0);

const insts: Inst[] = [];
const trunks: [number, number][] = [];
let eye: V3, look: V3, fov: number, shadowHalf: number, far: number;
const t0 = Date.now();
let made = 0,
  madeTris = 0;
const make = (name: string, seed: number, params: Record<string, number | string>): MeshData[] => {
  const r = MODELS[name](seed, { ...params, ...(SEASON ? { season: SEASON } : {}), ...EXTRA }),
    ms = Array.isArray(r) ? r : [r];
  made++;
  for (const m of ms) madeTris += (m.indices?.length ?? m.positions.length / 3) / 3;
  return ms;
};

if (VIEW === "row") {
  let x = 0;
  const gap = 3;
  let tallest = 0;
  for (const name of NAMES)
    for (const [i, age] of AGES.entries()) {
      const tops = opt("tops", "").split(",").filter(Boolean),
        extra: Record<string, string> = tops.length ? { top: tops[i % tops.length] } : {};
      const ms = make(name, SEED + i * 17, { age, crowd: CROWD, detail: DETAIL, ...extra });
      const [lo, hi] = bounds(ms);
      x += -lo[0] + gap * 0.5;
      insts.push({ meshes: ms, x, y: ground(x, 0), z: 0, scale: 1, turn: 0 });
      trunks.push([x, 0]);
      x += hi[0] + gap * 0.5;
      tallest = Math.max(tallest, hi[1]);
    }
  // a post the height of a person
  const post = new Mesh("solid");
  const c = hex("#c8452e");
  const q = (a: V3, b: V3, cc: V3, d: V3, n: V3) => post.quad(post.v(a, c, n), post.v(b, c, n), post.v(cc, c, n), post.v(d, c, n));
  q([-0.2, 0, 0.12], [0.2, 0, 0.12], [0.2, 1.8, 0.12], [-0.2, 1.8, 0.12], [0, 0, 1]);
  q([0.2, 0, 0.12], [0.2, 0, -0.12], [0.2, 1.8, -0.12], [0.2, 1.8, 0.12], [1, 0, 0]);
  q([-0.2, 0, -0.12], [-0.2, 0, 0.12], [-0.2, 1.8, 0.12], [-0.2, 1.8, -0.12], [-1, 0, 0]);
  insts.push({ meshes: [post.done()], x: -1.5, y: ground(-1.5, 3), z: 3, scale: 1, turn: 0 });
  fov = 32;
  const dist = Math.max(x / 2 / Math.tan(((fov * W0) / H0 / 2) * (Math.PI / 180)) / 0.94, tallest / 2 / Math.tan((fov / 2) * (Math.PI / 180)) / 0.8);
  eye = [x / 2, tallest * 0.42, dist];
  look = [x / 2, tallest * 0.46, 0];
  shadowHalf = Math.max(x * 0.6, tallest);
  far = dist * 3;
} else if (VIEW === "near") {
  // small things, from standing height a few steps away
  const R = rng(SEED);
  const n = NAMES.length * 2;
  for (let i = 0; i < n; i++) {
    const name = NAMES[i % NAMES.length],
      x = ((i + 0.5) / n - 0.5) * 13 + (R() - 0.5),
      z = -5.5 - (i % 2) * 3.5 - R() * 1.5;
    const kinds = opt("rocks", "").split(",").filter(Boolean),
      extra: Record<string, string | number> = kinds.length ? { rock: kinds[Math.floor(i / 2) % kinds.length] } : {};
    if (opt("size", "")) extra.size = Number(opt("size", "")) * (name === "outcrop" || name === "scree" ? 2.2 : 1);
    insts.push({ meshes: make(name, SEED * 10 + i, name === "shrub" ? { detail: DETAIL, size: 0.2 + 0.6 * R() } : { detail: DETAIL, age: 0.5, ...extra }), x, y: ground(x, z), z, scale: 1, turn: R() * 6.283 });
  }
  eye = [0, ground(0, 3) + 1.7, 3];
  look = [0, 0.5, -7];
  fov = 52;
  shadowHalf = 16;
  far = 70;
} else if (VIEW === "gait") {
  // one animal through a stride, or in each of its ways of standing: side on, like a film strip
  const gaits = opt("gaits", "stand,alert,graze,walk,trot,gallop").split(","),
    frames = Number(opt("frames", "1")),
    sexes = opt("sex", "hind").split(",");
  const n = gaits.length * frames,
    sz = +opt("size", "1"); // the animal's size against a deer's: the strip closes in on a small one
  for (let i = 0; i < n; i++) {
    const g = gaits[Math.floor(i / frames)],
      x = (i - (n - 1) / 2) * 2.6 * sz;
    insts.push({ meshes: make(NAMES[0], SEED, { detail: DETAIL, gait: g, phase: frames > 1 ? (i % frames) / frames : 0.1, sex: sexes[Math.floor(i / frames) % sexes.length] }), x, y: ground(x, 0), z: 0, scale: 1, turn: +opt("turn", "0") });
  }
  const span = n * 2.6 * sz;
  eye = [span * 0.1, Math.max(ground(0, 0), ground(span * 0.1, span * 1.25 + 4 * sz)) + 1.5 * sz, span * 1.25 + 4 * sz];
  look = [0, ground(0, 0) + 0.75 * sz, 0];
  fov = 13;
  shadowHalf = span * 0.6 + 4;
  far = span * 2 + 30;
} else if (VIEW === "portrait") {
  // one tree, from a standing person's eye some steps off: is it a subject for a picture?
  const d = +opt("dist", "14");
  insts.push({ meshes: make(NAMES[0], SEED, { detail: DETAIL, age: AGES[0], crowd: CROWD }), x: 0, y: ground(0, 0), z: 0, scale: 1, turn: +opt("turn", "0") });
  eye = [d * 0.35, ground(d * 0.35, d) + 1.7, d];
  look = [0, ground(0, 0) + +opt("lookup", "4.5"), 0];
  fov = 62;
  shadowHalf = 24;
  far = 300;
} else if (VIEW === "ground") {
  // small things on the ground, in a row, from a standing person's eye
  const n = NAMES.length;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 2.3;
    insts.push({ meshes: make(NAMES[i], SEED + i, { detail: DETAIL }), x, y: ground(x, 0), z: 0, scale: 1, turn: i * 1.3 });
  }
  eye = [0.3, ground(0, 0) + 1.5, 2 + n * 0.55];
  look = [0, ground(0, 0) + 0.1, 0];
  fov = 36;
  shadowHalf = n * 1.4 + 3;
  far = 60;
} else if (VIEW === "sky") {
  // things that float, seen from the ground under them
  const n = Number(opt("n", "2"));
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 75,
      z = -110 - (i % 2) * 40;
    insts.push({ meshes: make(NAMES[i % NAMES.length], SEED + i, { detail: DETAIL, rock: opt("rocks", "granite").split(",")[i % opt("rocks", "granite").split(",").length], fall: i % 2 }), x, y: 75 + (i % 2) * 18, z, scale: 1, turn: 0 });
  }
  eye = [0, ground(0, 20) + 1.7, 20];
  look = [0, 48, -110];
  fov = 55;
  shadowHalf = 110;
  far = 500;
} else if (VIEW === "grove") {
  const R = rng(SEED);
  const pts: [number, number][] = [];
  for (let tries = 0; tries < 4000 && pts.length < 70; tries++) {
    const px = (R() - 0.5) * 90,
      pz = -6 - R() * 80;
    // a clearing in front of the camera, and a gap further in for the light to fall through
    if (Math.hypot(px, pz + 2) < 9 || Math.hypot(px - 10, pz + 34) < 8) continue;
    if (pts.some((p) => Math.hypot(p[0] - px, p[1] - pz) < 3.2 + 2.5 * R())) continue;
    pts.push([px, pz]);
  }
  eye = [0, ground(0, 6) + 1.7, 6];
  look = [1, ground(0, 6) + 5.5, -20];
  for (const [i, [px, pz]] of pts.entries()) {
    const d = Math.hypot(px - eye[0], pz - eye[2]),
      name = NAMES[Math.floor(R() * NAMES.length)],
      edge = clamp(1 - d / 30),
      age = clamp(0.18 + 0.85 * Math.pow(R(), 0.8)),
      ms = make(name, SEED * 100 + i, { age, crowd: clamp(CROWD + 0.5 - 0.5 * edge), detail: d < 28 ? 2 : d < 55 ? 1 : 0 });
    insts.push({ meshes: ms, x: px, y: ground(px, pz), z: pz, scale: 1, turn: R() * 6.283 });
    trunks.push([px, pz]);
  }
  // the floor of the wood: dead wood, ferns in drifts, shrubs, saplings
  if (opt("floor", "1") === "1") {
    const put = (name: string, x: number, z: number, params: Record<string, number | string>, seed: number) => {
      if (trunks.some((t) => Math.hypot(t[0] - x, t[1] - z) < 0.7)) return;
      const d = Math.hypot(x - eye[0], z - eye[2]);
      insts.push({ meshes: make(name, seed, { ...params, detail: d < 18 ? 2 : d < 40 ? 1 : 0 }), x, y: ground(x, z), z, scale: 1, turn: R() * 6.283 });
    };
    for (let c = 0; c < 9; c++) {
      const cx = (R() - 0.5) * 60,
        cz = -2 - R() * 50,
        n = 5 + Math.floor(R() * 9);
      for (let i = 0; i < n; i++) put("fern", cx + (R() - 0.5) * 7, cz + (R() - 0.5) * 7, {}, SEED * 1000 + c * 50 + i);
    }
    for (let i = 0; i < 16; i++) put("shrub", (R() - 0.5) * 70, -3 - R() * 55, { size: R() }, SEED * 2000 + i);
    for (let i = 0; i < 5; i++) put("log", (R() - 0.5) * 40, -4 - R() * 35, {}, SEED * 3000 + i);
    for (let i = 0; i < 6; i++) put("stump", (R() - 0.5) * 50, -3 - R() * 40, {}, SEED * 4000 + i);
    for (let i = 0; i < 4; i++) put("snag", (R() - 0.5) * 60, -8 - R() * 45, { age: 0.4 + 0.6 * R() }, SEED * 5000 + i);
    for (let i = 0; i < 14; i++) put(NAMES[Math.floor(R() * NAMES.length)], (R() - 0.5) * 60, -4 - R() * 50, { age: 0.03 + 0.1 * R(), crowd: 0.2 }, SEED * 6000 + i);
  }
  fov = 55;
  shadowHalf = 60;
  far = 220;
} else {
  const R = rng(SEED);
  for (let i = 0; i < 520; i++) {
    const px = (R() - 0.5) * 420,
      pz = R() * 260,
      name = NAMES[Math.floor(R() * NAMES.length)];
    if (R() < 0.12 * (1 + Math.sin(px * 0.03))) continue;
    insts.push({ meshes: make(name, SEED * 100 + i, { age: 0.25 + 0.75 * R(), crowd: 0.6, detail: 0 }), x: px, y: ground(px, pz), z: pz, scale: 1, turn: R() * 6.283 });
    trunks.push([px, pz]);
  }
  eye = [0, 70, -230];
  look = [0, 45, 120];
  fov = 38;
  shadowHalf = 300;
  far = 900;
}
const tModels = Date.now() - t0;

// the ground: turf in the open, litter under the trees
{
  const g = new Mesh("solid");
  const half = VIEW === "hill" ? 320 : VIEW === "grove" ? 130 : Math.max(60, far * 0.5),
    cell = VIEW === "hill" ? 6 : 1.5,
    cx = Math.round(look[0] / cell) * cell,
    cz = Math.round((VIEW === "hill" ? 110 : look[2]) / cell) * cell,
    n = Math.ceil((half * 2) / cell);
  const turf = hex("#6f8a3e"),
    turf2 = hex("#8a9a48"),
    litter = hex("#5e4a34");
  const Rg = rng(7);
  const noise = new Float32Array((n + 1) * (n + 1)).map(() => Rg());
  const ids: number[] = [];
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const x = cx - half + i * cell,
        z = cz - half + j * cell,
        y = ground(x, z);
      let near = 1e9;
      for (const t of trunks) near = Math.min(near, Math.hypot(t[0] - x, t[1] - z));
      const shade = VIEW === "row" ? 0 : clamp(1.15 - near / 5),
        c = mix(mix(turf, turf2, noise[j * (n + 1) + i]), litter, shade * 0.85);
      const e = 0.5,
        nn = norm([ground(x - e, z) - ground(x + e, z), 2 * e, ground(x, z - e) - ground(x, z + e)]);
      ids.push(g.v([x, y, z], c, nn, 0, 1));
    }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const a = ids[j * (n + 1) + i];
      g.quad(a, a + n + 1, a + n + 2, a + 1);
    }
  insts.push({ meshes: [g.done()], x: 0, y: 0, z: 0, scale: 1, turn: 0 });
}

// ------------------------------------------------------------ one soup of triangles, in the world
const srgb = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
let nv = 0,
  nt = 0;
for (const it of insts)
  for (const m of it.meshes) {
    nv += m.positions.length / 3;
    nt += (m.indices?.length ?? m.positions.length / 3) / 3;
  }
const cap = nv + nt * 2 + 16; // room for the vertices that clipping adds
const wp = new Float32Array(cap * 3),
  wc = new Float32Array(cap * 3),
  wn = new Float32Array(cap * 3),
  wo = new Float32Array(cap),
  wk = new Uint8Array(cap);
let tri = new Uint32Array((nt * 2 + 16) * 3);
{
  let v = 0,
    t = 0;
  for (const it of insts)
    for (const m of it.meshes) {
      const c = Math.cos(it.turn),
        s = Math.sin(it.turn),
        n = m.positions.length / 3,
        fol = m.kind === "foliage" ? 1 : 0;
      for (let i = 0; i < n; i++) {
        let x = m.positions[i * 3] * it.scale,
          y = m.positions[i * 3 + 1] * it.scale,
          z = m.positions[i * 3 + 2] * it.scale;
        const w = m.wind ? m.wind[i] : 0;
        x += WIND * w * w * 1.6; // a steady gust, to see that nothing tears where limbs join
        y -= WIND * w * w * 0.25;
        wp[(v + i) * 3] = x * c - z * s + it.x;
        wp[(v + i) * 3 + 1] = y + it.y;
        wp[(v + i) * 3 + 2] = x * s + z * c + it.z;
        const nx = m.normals ? m.normals[i * 3] : 0,
          ny = m.normals ? m.normals[i * 3 + 1] : 1,
          nz = m.normals ? m.normals[i * 3 + 2] : 0;
        wn[(v + i) * 3] = nx * c - nz * s;
        wn[(v + i) * 3 + 1] = ny;
        wn[(v + i) * 3 + 2] = nx * s + nz * c;
        for (let k = 0; k < 3; k++) wc[(v + i) * 3 + k] = srgb(m.colors[i * 3 + k]);
        wo[v + i] = m.open ? m.open[i] : 1;
        wk[v + i] = fol;
      }
      const ni = m.indices ? m.indices.length : n;
      for (let i = 0; i < ni; i++) tri[t++] = v + (m.indices ? m.indices[i] : i);
      v += n;
    }
  nv = v;
  nt = t / 3;
}

// ------------------------------------------------------------ the sun's view: who shades whom
const saz = (SUN_AZ * Math.PI) / 180,
  sel = (SUN_EL * Math.PI) / 180;
const SUN: V3 = norm([Math.cos(sel) * Math.cos(saz), Math.sin(sel), Math.cos(sel) * Math.sin(saz)]);
const sx = norm(cross(UP, SUN)),
  sy = cross(SUN, sx);
const SM = 3072;
const smap = new Float32Array(SM * SM).fill(-1e9);
const sc: V3 = VIEW === "hill" ? [0, 30, 110] : look;
const sU = (p0: number, p1: number, p2: number) => (((p0 - sc[0]) * sx[0] + (p1 - sc[1]) * sx[1] + (p2 - sc[2]) * sx[2]) / shadowHalf) * 0.5 * SM + SM / 2;
const sV = (p0: number, p1: number, p2: number) => (((p0 - sc[0]) * sy[0] + (p1 - sc[1]) * sy[1] + (p2 - sc[2]) * sy[2]) / shadowHalf) * 0.5 * SM + SM / 2;
const sD = (p0: number, p1: number, p2: number) => p0 * SUN[0] + p1 * SUN[1] + p2 * SUN[2];
const tShadow0 = Date.now();
for (let t = 0; t < nt; t++) {
  const a = tri[t * 3] * 3,
    b = tri[t * 3 + 1] * 3,
    c = tri[t * 3 + 2] * 3;
  const x0 = sU(wp[a], wp[a + 1], wp[a + 2]),
    y0 = sV(wp[a], wp[a + 1], wp[a + 2]),
    d0 = sD(wp[a], wp[a + 1], wp[a + 2]);
  const x1 = sU(wp[b], wp[b + 1], wp[b + 2]),
    y1 = sV(wp[b], wp[b + 1], wp[b + 2]),
    d1 = sD(wp[b], wp[b + 1], wp[b + 2]);
  const x2 = sU(wp[c], wp[c + 1], wp[c + 2]),
    y2 = sV(wp[c], wp[c + 1], wp[c + 2]),
    d2 = sD(wp[c], wp[c + 1], wp[c + 2]);
  const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
  if (Math.abs(area) < 1e-9) continue;
  const minx = Math.max(0, Math.floor(Math.min(x0, x1, x2))),
    maxx = Math.min(SM - 1, Math.ceil(Math.max(x0, x1, x2))),
    miny = Math.max(0, Math.floor(Math.min(y0, y1, y2))),
    maxy = Math.min(SM - 1, Math.ceil(Math.max(y0, y1, y2)));
  for (let y = miny; y <= maxy; y++)
    for (let x = minx; x <= maxx; x++) {
      const px = x + 0.5,
        py = y + 0.5;
      const w0 = ((x1 - px) * (y2 - py) - (x2 - px) * (y1 - py)) / area,
        w1 = ((x2 - px) * (y0 - py) - (x0 - px) * (y2 - py)) / area,
        w2 = 1 - w0 - w1;
      if (w0 < 0 || w1 < 0 || w2 < 0) continue;
      const d = w0 * d0 + w1 * d1 + w2 * d2,
        o = y * SM + x;
      if (d > smap[o]) smap[o] = d;
    }
}
const tShadow = Date.now() - tShadow0;
function lit(p0: number, p1: number, p2: number, bias: number): number {
  const u = sU(p0, p1, p2),
    v = sV(p0, p1, p2),
    d = sD(p0, p1, p2) + bias;
  if (u < 2 || v < 2 || u > SM - 3 || v > SM - 3) return 1;
  let s = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += d >= smap[((v + j) | 0) * SM + ((u + i) | 0)] ? 1 : 0;
  return s / 9;
}

// ------------------------------------------------------------ the camera's view
const W = W0 * SS,
  H = H0 * SS;
const fwd = norm(sub(look, eye)),
  right = norm(cross(fwd, UP)),
  upv = cross(right, fwd),
  focal = H / 2 / Math.tan((fov * Math.PI) / 360),
  NEAR = 0.3;
// clip against the near plane, adding vertices where a triangle crosses it
const depthOf = (i: number) => (wp[i * 3] - eye[0]) * fwd[0] + (wp[i * 3 + 1] - eye[1]) * fwd[1] + (wp[i * 3 + 2] - eye[2]) * fwd[2];
{
  let t2 = nt;
  const cut = (a: number, b: number): number => {
    const da = depthOf(a),
      db = depthOf(b),
      f = (NEAR - da) / (db - da),
      i = nv++;
    for (let k = 0; k < 3; k++) {
      wp[i * 3 + k] = lerp(wp[a * 3 + k], wp[b * 3 + k], f);
      wc[i * 3 + k] = lerp(wc[a * 3 + k], wc[b * 3 + k], f);
      wn[i * 3 + k] = lerp(wn[a * 3 + k], wn[b * 3 + k], f);
    }
    wo[i] = lerp(wo[a], wo[b], f);
    wk[i] = wk[a];
    return i;
  };
  for (let t = 0; t < nt; t++) {
    const v = [tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]],
      inside = v.map((i) => depthOf(i) > NEAR),
      n = inside.filter(Boolean).length;
    if (n === 3) continue;
    if (n === 0) {
      tri[t * 3] = tri[t * 3 + 1] = tri[t * 3 + 2] = 0;
      continue;
    }
    if (nv + 2 >= cap || (t2 + 1) * 3 >= tri.length) {
      tri[t * 3] = tri[t * 3 + 1] = tri[t * 3 + 2] = 0;
      continue;
    }
    if (n === 1) {
      const k = inside.indexOf(true),
        a = v[k],
        b = v[(k + 1) % 3],
        c = v[(k + 2) % 3];
      tri[t * 3] = a;
      tri[t * 3 + 1] = cut(a, b);
      tri[t * 3 + 2] = cut(a, c);
    } else {
      const k = inside.indexOf(false),
        a = v[k],
        b = v[(k + 1) % 3],
        c = v[(k + 2) % 3],
        ab = cut(b, a),
        ac = cut(c, a);
      tri[t * 3] = ab;
      tri[t * 3 + 1] = b;
      tri[t * 3 + 2] = c;
      tri[t2 * 3] = ab;
      tri[t2 * 3 + 1] = c;
      tri[t2 * 3 + 2] = ac;
      t2++;
    }
  }
  nt = t2;
}
const px = new Float32Array(nv),
  py = new Float32Array(nv),
  pz = new Float32Array(nv);
for (let i = 0; i < nv; i++) {
  const x = wp[i * 3] - eye[0],
    y = wp[i * 3 + 1] - eye[1],
    z = wp[i * 3 + 2] - eye[2],
    d = x * fwd[0] + y * fwd[1] + z * fwd[2];
  pz[i] = d;
  if (d > NEAR * 0.5) {
    px[i] = W / 2 + ((x * right[0] + y * right[1] + z * right[2]) / d) * focal;
    py[i] = H / 2 - ((x * upv[0] + y * upv[1] + z * upv[2]) / d) * focal;
  }
}
const zb = new Float32Array(W * H).fill(1e9),
  ib = new Int32Array(W * H).fill(-1),
  b0 = new Float32Array(W * H),
  b1 = new Float32Array(W * H);
const tRaster0 = Date.now();
for (let t = 0; t < nt; t++) {
  const a = tri[t * 3],
    b = tri[t * 3 + 1],
    c = tri[t * 3 + 2];
  if (a === b) continue;
  const za = pz[a],
    zb_ = pz[b],
    zc = pz[c];
  if (za < NEAR * 0.9 || zb_ < NEAR * 0.9 || zc < NEAR * 0.9) continue;
  const x0 = px[a],
    y0 = py[a],
    x1 = px[b],
    y1 = py[b],
    x2 = px[c],
    y2 = py[c];
  const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
  if (Math.abs(area) < 1e-9) continue;
  const minx = Math.max(0, Math.floor(Math.min(x0, x1, x2))),
    maxx = Math.min(W - 1, Math.ceil(Math.max(x0, x1, x2))),
    miny = Math.max(0, Math.floor(Math.min(y0, y1, y2))),
    maxy = Math.min(H - 1, Math.ceil(Math.max(y0, y1, y2)));
  if (minx > maxx || miny > maxy) continue;
  const ia = 1 / za,
    ibb = 1 / zb_,
    ic = 1 / zc;
  for (let y = miny; y <= maxy; y++)
    for (let x = minx; x <= maxx; x++) {
      const fx = x + 0.5,
        fy = y + 0.5;
      const w0 = ((x1 - fx) * (y2 - fy) - (x2 - fx) * (y1 - fy)) / area,
        w1 = ((x2 - fx) * (y0 - fy) - (x0 - fx) * (y2 - fy)) / area,
        w2 = 1 - w0 - w1;
      if (w0 < 0 || w1 < 0 || w2 < 0) continue;
      const iz = w0 * ia + w1 * ibb + w2 * ic,
        z = 1 / iz,
        o = y * W + x;
      if (z < zb[o]) {
        zb[o] = z;
        ib[o] = t;
        b0[o] = (w0 * ia) / iz;
        b1[o] = (w1 * ibb) / iz;
      }
    }
}
const tRaster = Date.now() - tRaster0;

// ------------------------------------------------------------ light
const evening = SUN_EL < 30;
const sunCol: V3 = evening ? [3.4, 2.5, 1.5] : [3.0, 2.9, 2.6],
  skyCol: V3 = evening ? [0.42, 0.52, 0.78] : [0.5, 0.66, 0.95],
  bounce: V3 = [0.2, 0.2, 0.12],
  hazeCol: V3 = evening ? [0.86, 0.74, 0.62] : [0.72, 0.82, 0.95],
  hazeK = VIEW === "hill" ? 0.0016 : VIEW === "sky" ? 0.0012 : VIEW === "row" ? 0.22 / far : 0.006;
const img = new Float32Array(W * H * 3);
const tShade0 = Date.now();
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const o = y * W + x,
      t = ib[o];
    // the ray through this pixel, for the sky and the haze
    const rx = (x + 0.5 - W / 2) / focal,
      ry = -(y + 0.5 - H / 2) / focal,
      rd = norm([fwd[0] + right[0] * rx + upv[0] * ry, fwd[1] + right[1] * rx + upv[1] * ry, fwd[2] + right[2] * rx + upv[2] * ry]);
    const toSun = Math.max(0, dot(rd, SUN)),
      up = clamp(rd[1] * 2.2 + 0.08),
      sky: V3 = [
        lerp(hazeCol[0], skyCol[0] * 0.9, up) + Math.pow(toSun, 24) * 0.5,
        lerp(hazeCol[1], skyCol[1] * 0.9, up) + Math.pow(toSun, 24) * 0.4,
        lerp(hazeCol[2], skyCol[2] * 0.95, up) + Math.pow(toSun, 24) * 0.25,
      ];
    if (t < 0) {
      img[o * 3] = sky[0];
      img[o * 3 + 1] = sky[1];
      img[o * 3 + 2] = sky[2];
      continue;
    }
    const a = tri[t * 3],
      b = tri[t * 3 + 1],
      c = tri[t * 3 + 2],
      u = b0[o],
      v = b1[o],
      w = 1 - u - v;
    const P = (arr: Float32Array, k: number) => u * arr[a * 3 + k] + v * arr[b * 3 + k] + w * arr[c * 3 + k];
    const p: V3 = [P(wp, 0), P(wp, 1), P(wp, 2)];
    let n = norm([P(wn, 0), P(wn, 1), P(wn, 2)]);
    const fol = wk[a] === 1;
    const view = norm(sub(eye, p));
    // the triangle's own facing, for sheets seen from behind
    const e1: V3 = [wp[b * 3] - wp[a * 3], wp[b * 3 + 1] - wp[a * 3 + 1], wp[b * 3 + 2] - wp[a * 3 + 2]],
      e2: V3 = [wp[c * 3] - wp[a * 3], wp[c * 3 + 1] - wp[a * 3 + 1], wp[c * 3 + 2] - wp[a * 3 + 2]];
    const gn = norm(cross(e1, e2));
    if (!fol && dot(n, view) < 0 && dot(gn, n) * dot(gn, view) < 0) n = [-n[0], -n[1], -n[2]];
    const open = u * wo[a] + v * wo[b] + w * wo[c];
    const nl = dot(n, SUN),
      sh = lit(p[0], p[1], p[2], fol ? 0.35 : 0.12 + 0.3 * (1 - Math.abs(nl)));
    // leaves let some light through, so a crown against the sun glows instead of going black
    const direct = Math.max(0, nl) + (fol ? 0.3 * Math.max(0, -nl) + 0.12 : 0),
      hemi = 0.5 + 0.5 * n[1],
      amb = 0.45 + 0.55 * open;
    for (let k = 0; k < 3; k++) {
      const alb = u * wc[a * 3 + k] + v * wc[b * 3 + k] + w * wc[c * 3 + k];
      let col = alb * (sunCol[k] * direct * sh + lerp(bounce[k], skyCol[k], hemi) * amb * 1.15);
      const fog = 1 - Math.exp(-zb[o] * hazeK);
      col = lerp(col, hazeCol[k] * (0.85 + 0.5 * Math.pow(toSun, 6)), fog);
      img[o * 3 + k] = col;
    }
  }
const tShade = Date.now() - tShade0;

// ------------------------------------------------------------ down to the picture
const rgba = new Uint8Array(W0 * H0 * 4);
const curve = (c: number) => {
  const x = c * 0.85,
    m = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14); // a filmic shoulder: bright stays coloured
  return Math.round(255 * Math.pow(clamp(m), 1 / 2.2));
};
for (let y = 0; y < H0; y++)
  for (let x = 0; x < W0; x++) {
    let r = 0,
      g = 0,
      b = 0;
    for (let j = 0; j < SS; j++)
      for (let i = 0; i < SS; i++) {
        const o = ((y * SS + j) * W + x * SS + i) * 3;
        r += img[o];
        g += img[o + 1];
        b += img[o + 2];
      }
    const o = (y * W0 + x) * 4,
      k = 1 / (SS * SS);
    rgba[o] = curve(r * k);
    rgba[o + 1] = curve(g * k);
    rgba[o + 2] = curve(b * k);
    rgba[o + 3] = 255;
  }

function png(path: string, w: number, h: number, data: Uint8Array) {
  const crcT = new Uint32Array(256).map((_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf: Buffer) => {
    let c = 0xffffffff;
    for (const x of buf) c = crcT[(c ^ x) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, d: Buffer) => {
    const l = Buffer.alloc(4),
      td = Buffer.concat([Buffer.from(type), d]),
      c = Buffer.alloc(4);
    l.writeUInt32BE(d.length);
    c.writeUInt32BE(crc(td));
    return Buffer.concat([l, td, c]);
  };
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) Buffer.from(data.buffer, y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  const ih = Buffer.alloc(13);
  ih.writeUInt32BE(w, 0);
  ih.writeUInt32BE(h, 4);
  ih[8] = 8;
  ih[9] = 6;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
}
png(out, W0, H0, rgba);
console.log(`${out}: ${made} models, ${Math.round(madeTris)} triangles in them (${tModels} ms to make); shadows ${tShadow} ms, raster ${tRaster} ms, light ${tShade} ms`);
