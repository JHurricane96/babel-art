// The flat forest, thinned ten times over: small trees far apart, each one its own, standing in a
// pool of its own fallen colour. Late autumn afternoon from a low hill's height.
import type { Stage, V3 } from "../stage";
import { rgb } from "../stage";
import { KINDS, animals, bird, box, cone, grass, loft, tree, walker, ball, onSphere, leaf } from "../kit";
import { Mesh, clamp, hex, lerp, mix, norm, rng, smooth, tone, tube } from "../../models/mesh";
import { vnoise } from "../../../vista/common";

// A stream winding from the back to the front left, with two pools.
const course: [number, number, number][] = [[62, -190, 3], [30, -150, 3.4], [44, -112, 3], [14, -84, 5], [-14, -66, 9], [-6, -42, 3], [12, -24, 3], [6, -4, 5], [-16, 8, 8], [-34, 16, 4], [-60, 30, 4]];
const line: V3[] = [];
for (let i = 0; i < course.length - 1; i++)
  for (let j = 0; j < 10; j++) {
    const g = (o: number) => course[clamp(i + o, 0, course.length - 1)],
      t = j / 10,
      f = (k: number) => 0.5 * (2 * g(0)[k] + (g(1)[k] - g(-1)[k]) * t + (2 * g(-1)[k] - 5 * g(0)[k] + 4 * g(1)[k] - g(2)[k]) * t * t + (3 * g(0)[k] - g(-1)[k] - 3 * g(1)[k] + g(2)[k]) * t ** 3);
    line.push([f(0), f(2), f(1)]);
  }
/** Metres outside the stream's bank (negative in it). */
const bank = (x: number, z: number) => {
  let b = 1e9;
  for (const [a, w, c] of line) b = Math.min(b, Math.hypot(x - a, z - c) - w * 0.62);
  return b;
};
// The path: from the right front, over the stream, away to the stones.
const path: [number, number][] = [[46, 30], [34, 16], [27, 4], [22, -12], [12, -30], [-10, -46], [-34, -62], [-42, -88], [-30, -120], [-8, -150]];
const trail: [number, number][] = [];
for (let i = 0; i < path.length - 1; i++)
  for (let j = 0; j < 12; j++) {
    const g = (o: number) => path[clamp(i + o, 0, path.length - 1)],
      t = j / 12,
      f = (k: number) => 0.5 * (2 * g(0)[k] + (g(1)[k] - g(-1)[k]) * t + (2 * g(-1)[k] - 5 * g(0)[k] + 4 * g(1)[k] - g(2)[k]) * t * t + (3 * g(0)[k] - g(-1)[k] - 3 * g(1)[k] + g(2)[k]) * t ** 3);
    trail.push([f(0), f(1)]);
  }
const offPath = (x: number, z: number) => Math.min(...trail.map(([a, b]) => Math.hypot(x - a, z - b)));

/** Sharp-ridged noise, 0 to 1. */
const ridge = (x: number, z: number, k: number) => 1 - Math.abs(2 * vnoise(x, z, k) - 1);
const raw = (x: number, z: number) =>
  Math.max(-0.15, 0.7 + (vnoise(x / 34, z / 34, 1) - 0.5) * 3.2 + (vnoise(x / 9, z / 9, 2) - 0.5) * 0.5) +
  20 * smooth(190, 420, -z) * vnoise(x / 120, z / 160, 5) +
  // (mountains, far off)
  smooth(700, 1300, -z) * (4 + 34 * ridge(x / 330 + 3, z / 900, 14) ** 2 + 10 * ridge(x / 90, z / 130, 15)) +
  smooth(1500, 2200, -z) * (6 + 95 * ridge(x / 520 + 7.3, z / 1300, 16) ** 2 + 34 * ridge(x / 170, z / 260, 17));
const y = (x: number, z: number) => {
  if (z < -230 || Math.abs(x) > 110) return raw(x, z);
  const b = bank(x, z);
  return lerp(-1.5, raw(x, z) * smooth(0, 9, b) + 0.25 * smooth(0, 2, b), smooth(-2.6, 1.2, b));
};

type Plant = { kind: string; x: number; z: number; h: number; seed: number };
const plants: Plant[] = [];
{
  const R = rng(41),
    names = ["oak", "maple", "larch", "birch", "pine", "blue", "beech", "cherry", "rowan", "poplar", "willow", "dead"],
    weight = [1, 1.5, 1.6, 1.8, 1.3, 1.2, 1.2, 0.5, 1.2, 0.6, 0, 0.35];
  // (Placed first: those the picture leans on.)
  const set: [string, number, number, number][] = [["maple", -21, -2, 6.6], ["willow", -26, -62, 8], ["willow", 1, 13, 5.4], ["oak", 31, -20, 9], ["pine", 40, -2, 11], ["birch", -34, -14, 9], ["birch", -37.5, -17, 7.5], ["birch", -33, -19.5, 10], ["cherry", 10, -58, 6], ["larch", -48, -34, 12], ["blue", 19, -40, 8], ["beech", -10, -26, 10]];
  for (const [kind, x, z, h] of set) plants.push({ kind, x, z, h, seed: plants.length + 100 });
  for (let k = 0; k < 4000 && plants.length < 135; k++) {
    const d = 20 + 260 * Math.sqrt(R()),
      a = (R() - 0.5) * 1.5,
      x = Math.sin(a) * d,
      z = 44 - Math.cos(a) * d,
      far = -z;
    if (far < -14 || bank(x, z) < 2.2 || offPath(x, z) < (far < 30 ? 6.5 : 3.4)) continue;
    const gap = lerp(10, 8, smooth(60, 160, far)) + 5 * vnoise(x / 30, z / 30, 9);
    if (plants.some((p) => Math.hypot(p.x - x, p.z - z) < gap)) continue;
    // Kinds keep loose company: a noise field for each, the strongest wins.
    let best = 0,
      bv = -1;
    names.forEach((_, i) => {
      const v = (vnoise(x / 42 + i * 17.3, z / 42 - i * 9.1, 20 + i) + 0.35 * R()) * weight[i] ** 0.5 * (weight[i] ? 1 : 0);
      if (v > bv) (bv = v), (best = i);
    });
    const K = KINDS[names[best]];
    plants.push({ kind: names[best], x, z, h: lerp(K.h[0], K.h[1], R()) * lerp(0.62, 0.95, R()), seed: k });
  }
}
const pool = plants.filter((p) => p.kind !== "dead").map((p) => ({ x: p.x + 0.8, z: p.z + 0.6, r: KINDS[p.kind].spread * p.h * 1.75 + 0.8, c: mix(hex(KINDS[p.kind].leaf[2]), hex(KINDS[p.kind].leaf[1]), 0.35), evergreen: ["pine", "blue"].includes(p.kind) }));

const colour = (x: number, z: number, h: number): V3 => {
  if (z < -700) return mix(mix(hex("#7d8a5c"), hex("#8a8696"), smooth(20, 60, h)), hex("#f8f8fe"), smooth(62, 84, h + 26 * vnoise(x / 50, z / 50, 18)));
  const n = vnoise(x / 13, z / 13, 7),
    q = vnoise(x / 4, z / 4, 8);
  let c = mix(mix(hex("#8f9440"), hex("#b79a48"), smooth(0.35, 0.7, n)), hex("#5f7c40"), 0.6 * smooth(0.55, 0.8, vnoise(x / 22, z / 22, 11)));
  c = tone(c, 0.92 + 0.16 * q);
  for (const p of pool) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.r) c = mix(c, p.evergreen ? hex("#6a5a3a") : p.c, (p.evergreen ? 0.5 : 0.62) * smooth(p.r, p.r * 0.5, d + (q - 0.5) * p.r * 0.8) * (0.45 + 0.55 * smooth(0.3, 0.5, vnoise(x / 0.9, z / 0.9, 40) + 0.35 * (1 - d / p.r))));
  }
  if (z > -200) {
    const o = offPath(x, z) + (q - 0.5) * 0.9;
    c = mix(c, hex("#d8bc88"), 0.9 * smooth(1.7, 0.9, o));
    const b = Math.abs(x) < 110 ? bank(x, z) : 99;
    c = mix(c, hex("#6b6a48"), smooth(1.6, 0.2, b));
    if (h < -0.75) c = hex("#5a6a58");
  }
  return c;
};

const scene: Stage = {
  name: "Ten times fewer",
  camera: { at: [4, 17, 44], look: [-1, 2.4, -30], fov: 33 },
  sun: { az: 306, el: 25, color: "#ffc67c", power: 6.2, reach: 120, centre: [0, 0, -55] },
  sky: { top: "#3f7fc4", low: "#b4d2f0", glow: "#ffd8a8", glowPower: 0.25, clouds: 0.42, cloudColor: "#fff4e2", cloudShade: "#d2b4b8" },
  ambient: { sky: "#8fb0f0", ground: "#8a6a48", power: 1.6 },
  air: { color: "#9dbbe8", glow: "#f6d8c0", density: 0.00105, fall: 90, start: 60, shafts: 0.0004, sky: 0.12 },
  water: { level: -0.55, shallow: "#6f9a92", deep: "#24505e", ripple: 0.35, size: 330, foam: 0.35 },
  ground: { y, colour, far: 2600, grain: 0.8 },
  lamps: [{ at: [-26.5, 0.9, -27], color: "#ff9a40", power: 30, reach: 16 }],
  grade: { exposure: 1.0, saturation: 1.16, contrast: 1.08, shadows: "#eef0ff", lights: "#fff8ec", vignette: 0.2 },
  bloom: 0.8,
  build(s) {
    const R = rng(5);
    for (const p of plants) s.add(tree(KINDS[p.kind], p.seed, s.dist(p.x, p.z), { h: p.h }), { at: [p.x, s.ground(p.x, p.z), p.z] });
    // Fallen leaves, thick under each crown.
    const fall = new Mesh("foliage", true);
    for (const p of pool) {
      if (p.evergreen) continue;
      const d = s.dist(p.x, p.z);
      if (d > 130) continue;
      const K = KINDS[plants[pool.indexOf(p)]?.kind ?? "maple"].leaf.map(hex);
      for (let k = 0; k < 1100 * (1 - d / 150); k++) {
        const a = R() * 6.283,
          r = p.r * 1.35 * Math.sqrt(R()),
          x = p.x + Math.cos(a) * r,
          z = p.z + Math.sin(a) * r;
        if (bank(x, z) < 0) continue;
        leaf(fall, [x, s.ground(x, z) + 0.04, z], norm([R() - 0.5, 1.6, R() - 0.5]), [0, 1, 0], Math.max(0.09, d * 0.0021), K[1 + Math.floor(R() * (K.length - 1))] ?? K[0], 1, R, 0.7);
      }
    }
    s.add(fall.done());
    grass(s, 3, 60000, { x: [-70, 70], z: [-90, 36] }, (x, z, q) => {
      const b = bank(x, z),
        o = offPath(x, z);
      if (b < 0.1 || o < 1.3) return null;
      const reed = b < 1.6 && q() < 0.6,
        m = vnoise(x / 11, z / 11, 30);
      return { c: mix(colour(x, z, 1), hex(reed ? "#c4b468" : "#c0b050"), 0.35), h: reed ? 0.85 : 0.2 + 0.35 * vnoise(x / 7, z / 7, 31), dense: reed ? 1 : 0.25 + 0.75 * vnoise(x / 9, z / 9, 33), flower: m > 0.62 && q() < 0.5 ? "#a878d0" : m < 0.34 && q() < 0.45 ? "#fff4dc" : undefined };
    }, 120);
    // The walkers, on the path toward the footbridge.
    // (Along the path from the bridge's near end, facing on.)
    const start = trail.reduce((b, [a, c], i) => (Math.hypot(a - 18.6, c + 19.6) < Math.hypot(trail[b][0] - 18.6, trail[b][1] + 19.6) ? i : b), 0);
    ["#c23a24", "#2e6a94", "#e0a42c", "#4c7a44"].forEach((cloak, i) => {
      const [x, z] = trail[start - i * 3],
        [nx, nz] = trail[start - i * 3 + 2];
      s.add(walker(i, { cloak, staff: i % 3 === 0, step: i % 2 ? 0.24 : -0.2 }), { at: [x, s.ground(x, z), z], turn: (Math.atan2(-(nz - z), nx - x) * 180) / Math.PI, scale: 1.5, tag: "walkers" });
    });
    // A boat coming down the stream, a lantern at its bow.
    const boat = new Mesh("solid"),
      hull: number[][] = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 5 - 1,
        w = 0.62 * (1 - Math.abs(u) ** 2.4) + 0.02,
        lift = 0.34 * u * u;
      hull.push([[-1, 0.42], [-0.72, 0.08], [0, -0.08], [0.72, 0.08], [1, 0.42]].map(([a, h]) => boat.v([u * 2.2, h + lift, a * w], tone(hex("#7a4a30"), h > 0.3 ? 1.25 : 0.9), norm([0, 0.4, a || 0.01]))));
    }
    for (let i = 0; i < 10; i++) for (let k = 0; k < 4; k++) boat.quad(hull[i][k], hull[i + 1][k], hull[i + 1][k + 1], hull[i][k + 1]);
    tube(boat, { p: [[-0.2, 0.9, 0.3], [-0.9, 0.2, 1.5]], r: [0.035, 0.03], w: [0, 0] }, 5, () => hex("#c0a070"));
    const bow = new Mesh("emissive");
    ball(bow, [1.95, 1.05, 0], 0.13, hex("#ffc050"), 8);
    tube(boat, { p: [[2.0, 0.6, 0], [2.0, 1.35, 0]], r: [0.03, 0.02], w: [0, 0] }, 5, () => hex("#4a3a2c"));
    const place = { at: [-5.4, -0.52, 2.6] as V3, turn: 31, scale: 1.45, tag: "boat" };
    s.add([boat.done(), bow.done()], place);
    s.add(walker(12, { cloak: "#3f8a86", pack: false, step: 0.02 }), { ...place, at: [-6.2, -0.75, 3.1], scale: [1.4, 1.15, 1.4] });
    // The footbridge.
    const w = new Mesh("solid"),
      bx = 13.2,
      bz = -27.6,
      by = Math.max(s.ground(18, -22), s.ground(8, -33)) + 0.5,
      dir = Math.atan2(-(-33 + 22), -10);
    for (let k = -11; k <= 11; k++) {
      const u = k / 11,
        yy = 0.75 * (1 - u * u);
      box(w, [u * 6.4, yy, 0], [0.5, 0.12, 2.1], tone(hex("#94714c"), 0.85 + 0.3 * R()));
      if (k % 4 === 0) for (const e of [1, -1]) box(w, [u * 6.4, yy + 0.55, e * 1], [0.13, 1.1, 0.13], hex("#6e5238"));
    }
    for (const e of [1, -1]) tube(w, { p: Array.from({ length: 13 }, (_, i) => [((i - 6) / 6) * 6.2, 0.75 * (1 - ((i - 6) / 6) ** 2) + 1.05, e] as V3), r: Array(13).fill(0.055), w: Array(13).fill(0) }, 6, () => hex("#7e6044"));
    s.add(w.done(), { at: [bx, by - 0.35, bz], turn: (dir * 180) / Math.PI, tag: "footbridge" });
    // A camp by the stream: a tent, a fire, a line of cloth.
    const tent = new Mesh("solid"),
      P = (a: V3, b: V3, c: V3, col: V3, n: V3) => tent.tri(tent.v(a, col, n), tent.v(b, tone(col, 0.92), n), tent.v(c, col, n)),
      red = hex("#c8683a"),
      cream = hex("#ecdcb8");
    for (const e of [1, -1]) {
      for (let k = 0; k < 6; k++) {
        const x0 = -1.8 + k * 0.6,
          c = k % 2 ? red : cream;
        P([x0, 2.1, 0], [x0 + 0.6, 2.1, 0], [x0, 0, e * 1.5], c, norm([0, 0.6, e]));
        P([x0 + 0.6, 2.1, 0], [x0 + 0.6, 0, e * 1.5], [x0, 0, e * 1.5], c, norm([0, 0.6, e]));
      }
      P([-1.8, 2.1, 0], [-1.8, 0, 1.5], [-1.8, 0, -1.5], tone(red, 0.7), [-1, 0, 0]);
    }
    s.add(tent.done(), { at: [-30, s.ground(-30, -29), -29], turn: -30, scale: 1.45, tag: "camp" });
    const fire = new Mesh("emissive");
    cone(fire, [0, 0.05, 0], 0.3, [0.05, 0.95, 0], hex("#ff9a30"));
    cone(fire, [0.16, 0.05, 0.1], 0.18, [0.22, 0.6, 0.1], hex("#ffd070"));
    s.add(fire.done(), { at: [-26.5, s.ground(-26.5, -27), -27], tag: "camp" });
    s.add(walker(8, { cloak: "#6a4a7a", pack: false, step: 0.02 }), { at: [-24.8, s.ground(-24.8, -26.2) - 0.3, -26.2], turn: 155, scale: [1.45, 1.2, 1.45], tag: "camp" });
    // A ring of old stones on the far side, one fallen.
    const st = new Mesh("solid");
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * 6.283 + 0.2,
        x = -36 + Math.cos(a) * 8,
        z = -98 + Math.sin(a) * 8,
        h = 3.2 + 1.8 * R(),
        g = s.ground(x, z);
      if (k === 2) box(st, [x, g + 0.5, z], [h, 1, 1.5], hex("#9a9688"), a, 0.05);
      else tube(st, { p: [[x, g - 0.5, z], [x + 0.1, g + h * 0.6, z], [x + 0.25 * R(), g + h, z]], r: [1.05, 0.9, 0.62], w: [0, 0, 0] }, 6, (_, q) => tone(hex("#a8a496"), 0.85 + 0.05 * q), { capColour: hex("#8a9058") });
    }
    s.add(st.done(true), { tag: "stones" });
    // (Above the middle of the ring, three more, which nothing holds up.)
    const lit = new Mesh("emissive");
    ([[0, 15, 0, 3.4], [6.5, 19.5, -4, 1.9], [-6.5, 21, 3, 1.4]] as [number, number, number, number][]).forEach(([a, b, c, r], i) => s.model("skystone", i + 3, { size: r, rock: "limestone", trees: 0, detail: 2 }, { x: -36 + a, z: -98 + c, y: b, tag: "stones" }));
    s.add(tree(KINDS.maple, 71, 90, { h: 6.5 }), { at: [-36, 14.8, -98], tag: "stones" });
    s.add(tree(KINDS.larch, 72, 90, { h: 4 }), { at: [-29.5, 19.3, -102], tag: "stones" });
    ball(lit, [-36, s.ground(-36, -98) + 0.35, -98], [1.1, 0.12, 1.1], hex("#9adfe8"), 12);
    s.add(lit.done(), { tag: "stones" });
    // Deer coming down to drink, hares on the grass, a fox by the oak, herons in the shallows.
    const herd: [number, number, string, string, number][] = [[-19, -47, "stag", "alert", 300], [-23, -52, "hind", "graze", 340], [-15.5, -51, "hind", "walk", 250], [-27, -48, "hind", "graze", 200], [-21, -56, "fawn", "stand", 280], [-30, -54, "hind", "alert", 320]];
    herd.forEach(([x, z, sex, gait, turn], i) => s.model("deer", i, { sex, gait, phase: i * 0.13, detail: 2 }, { x, z, turn, scale: 1.5, tag: "deer" }));
    ([["heron", -13.5, 9.2, 20, 1.8], ["heron", -10.5, -61, 200, 1.7], ["fox", 16.5, 9.5, 165, 1.8], ["hare", 11.5, 5, 20, 1.9], ["hare", 13.4, 3.6, 140, 1.9], ["boar", 24, -44, 200, 1.5], ["boar", 26.8, -45, 175, 0.75], ["boar", 27.6, -47, 190, 0.75], ["boar", 25.4, -48, 220, 0.75]] as [string, number, number, number, number][]).forEach(([a, x, z, turn, sc], i) => s.add(animals[a](i), { at: [x, Math.max(s.ground(x, z), a === "heron" ? -0.75 : -9), z], turn, scale: sc, tag: a }));
    for (let k = 0; k < 17; k++) {
      const u = (k + 1) >> 1,
        e = k % 2 ? 1 : -1;
      s.add(bird("#4a4038", 1.9, Math.sin(k * 2.3)), { at: [-16 + u * 1.9 + R() * 0.5, 14.5 + R() * 0.6, -34 - u * 1.5 * (e > 0 ? 1 : -0.3) - R()], turn: 160, tag: "geese" });
    }
    void onSphere, loft, ball, rgb;
  },
};
export default scene;
