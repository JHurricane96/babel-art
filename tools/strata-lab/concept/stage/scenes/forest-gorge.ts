// The flat forest, not flat: the land falls away in steps down a gorge, so that every tree has air
// behind it and the eye can travel. Early morning, mist below.
import type { Stage, V3 } from "../stage";
import { KINDS, animals, ball, bird, box, grass, tree, walker } from "../kit";
import { Mesh, clamp, hex, lerp, mix, norm, rng, smooth, tone, tube } from "../../models/mesh";
import { vnoise } from "../../../vista/common";

/** The gorge's middle line, its floor in steps, and each step's pool. */
const mid = (z: number) => 7 * Math.sin(z / 30 + 0.6) + 0.06 * z;
const STEPS: [number, number][] = [[60, -23], [-14, -17.5], [-44, -12], [-76, -6.5], [-112, 0.5]];
const floorAt = (z: number) => {
  let f = STEPS[0][1];
  for (let i = 1; i < STEPS.length; i++) f = lerp(f, STEPS[i][1], smooth(STEPS[i][0] + 0.9, STEPS[i][0] - 0.9, z));
  return f;
};
const poolAt = (z: number) => STEPS.reduce((b, [a, f]) => (z < a - 0.95 ? f : b), STEPS[0][1]) - 0.35;
const halfWidth = (z: number) => 6.5 + 2.5 * vnoise(z / 12, 3, 4) + 0.055 * Math.max(0, -z);
/** Sharp-ridged noise, 0 to 1. */
const ridge = (x: number, z: number, k: number) => 1 - Math.abs(2 * vnoise(x, z, k) - 1);
const y = (x: number, z: number) => {
  const far = smooth(-150, -330, z),
    top = 1 + (vnoise(x / 30, z / 30, 1) - 0.5) * 5 + (vnoise(x / 8, z / 8, 2) - 0.5) * 0.7 + 0.075 * Math.max(0, -z),
    d = Math.abs(x - mid(z)) - halfWidth(z),
    f = floorAt(z),
    // ledges: each a step back from the last, its edge wandering
    e = (k: number) => 3.2 + k * 6.5 + 7.5 * (vnoise(k * 7 + (x > mid(z) ? 5 : 0), z / 9, 10 + k) - 0.5) + 2.5 * (vnoise(x / 4, z / 4, 14 + k) - 0.5) + (x > mid(z) ? 2.5 * Math.sin(z / 17 + k * 2) : -2 * Math.sin(z / 21 + k)),
    rise = [0.3, 0.32, 0.38].reduce((s, h, k) => s + h * smooth(e(k) - 1.0, e(k) + 1.0, d), 0),
    stream = -1.0 * smooth(2.6 + 1.2 * vnoise(z / 6, 9, 5), 0.6, Math.abs(x - mid(z) - 1.2 * Math.sin(z / 9))),
    basin = STEPS.slice(1).reduce((s, [a]) => s - 1.1 * smooth(5.5, 2, Math.hypot(x - mid(z) - 1.2 * Math.sin(z / 9), (z - a - 5) * 1.1)), 0),
    g = f + Math.max(-1.6, stream + basin) * smooth(1, -1.5, d) + 0.35 * vnoise(x / 3, z / 3, 6) * smooth(0, 2, Math.abs(d + 3)) + rise * (top - f),
    // beyond the gorge: a low valley, then mountains
    out = 12 + 14 * vnoise(x / 90, z / 90, 21) + smooth(600, 1300, -z) * (24 + 110 * ridge(x / 420 + 5.2, z / 1000, 22) ** 2 + 34 * ridge(x / 130, z / 200, 23)) + smooth(1500, 2300, -z) * (60 + 360 * ridge(x / 760 + 3.3, z / 1700, 24) ** 2 + 90 * ridge(x / 260, z / 420, 25));
  return lerp(g, out, far);
};
const BANDS = ["#b98d6a", "#a87860", "#c8a27c", "#94705e", "#b88a70", "#d0b08c"].map(hex);
const colour = (x: number, z: number, h: number, slope: number): V3 => {
  if (z < -420) return mix(mix(mix(hex("#7f9a5c"), hex("#a8a860"), vnoise(x / 60, z / 60, 30)), hex("#8c8aa0"), smooth(10, 90, h)), hex("#f6f6fc"), smooth(150, 215, h + 80 * vnoise(x / 60, z / 60, 31)));
  const n = vnoise(x / 5, z / 5, 7),
    grassy = mix(mix(hex("#6f9446"), hex("#a3a850"), smooth(0.3, 0.7, n)), hex("#4f7a48"), smooth(0.5, 0.8, vnoise(x / 11, z / 11, 8))),
    b = BANDS[Math.abs(Math.floor(h / 1.15 + 1.6 * vnoise(x / 9, z / 9, 9) + 60)) % BANDS.length],
    rock = tone(b, 0.86 + 0.28 * vnoise(x * 0.8 + 100, h * 2.2 + z * 0.5, 12));
  void rock;
  let c = grassy;
  if (h < poolAt(z) + 0.25 && z > -150) c = mix(c, hex("#8f8a74"), 0.85);
  if (Math.abs(x + 11.5 - 5 * Math.sin(z / 15)) < 0.9 && z > -40 && slope < 0.8) c = mix(c, hex("#d8bc90"), 0.85);
  return c;
};

const BR = { z: -27, a: 0, b: 0 };
const scene: Stage = {
  name: "Never flat",
  camera: { at: [-7, 1.2, 34], look: [2.5, -5.2, -40], fov: 47 },
  sun: { az: 300, el: 33, color: "#ffe2ae", power: 5.8, reach: 105, centre: [2, -8, -45] },
  sky: { top: "#4d94d4", low: "#a6cdf2", glow: "#ffe6b0", glowPower: 0.55, clouds: 0.5, cloudColor: "#ffffff", cloudShade: "#b4c4dc" },
  ambient: { sky: "#9cc4f4", ground: "#7a7258", power: 1.7 },
  air: { color: "#bcd6ea", glow: "#fff0c8", density: 0.0075, base: -22, fall: 9, start: 22, shafts: 0.0035, sky: 0.25 },
  water: { level: STEPS[0][1] - 0.35, at: (_, z) => poolAt(z), shallow: "#6fc0b8", deep: "#1f6a78", ripple: 0.5, size: 190, foam: 0.55 },
  ground: { y, colour, far: 3000, grain: 0.9, beds: { colours: ["#c0916a", "#a8705a", "#d2ac84", "#93695a", "#bc8a6e", "#dcc09c"], thick: 0.95 } },
  grade: { exposure: 0.98, saturation: 1.15, contrast: 1.06, shadows: "#eaf0ff", lights: "#fffaf0", vignette: 0.28 },
  bloom: 0.8,
  build(s) {
    const R = rng(12);
    // ---- Falls, one at each step: many threads of water, and a white foot.
    const f = new Mesh("solid", true);
    for (let i = 1; i < STEPS.length; i++) {
      const [z0, lo] = STEPS[i],
        up = lo - 0.35,
        hi = up,
        foot = STEPS[i - 1][1] - 0.35,
        cx = mid(z0) + 1.2 * Math.sin(z0 / 9),
        w = 2.3 + 0.25 * i;
      for (let k = 0; k < 230; k++) {
        const u = (R() - 0.5) * 2,
          x = cx + u * w,
          out = 0.5 + 0.9 * R() * (1 - u * u),
          ww = 0.018 + 0.05 * R(),
          c = mix(hex("#a8d4e4"), hex("#ffffff"), R() ** 0.6),
          start = 0.25 * R();
        let prev: number[] | null = null;
        for (let j = 0; j <= 7; j++) {
          const t = start + (1 - start) * (j / 7),
            yy = hi + 0.06 - (hi - foot + 0.1) * t * t,
            zz = z0 - 0.9 + (1.3 + out * 1.5) * t,
            a = f.v([x - ww, yy, zz], c, norm([0, 0.5, 1])),
            b = f.v([x + ww, yy, zz], c, norm([0, 0.5, 1]));
          if (prev) f.quad(prev[0], prev[1], b, a);
          prev = [a, b];
        }
      }
    }
    for (let i = 1; i < STEPS.length; i++)
      for (let k = 0; k < 170; k++) {
        const [z0] = STEPS[i],
          a = R() * 6.283,
          r = 2.9 * Math.sqrt(R()),
          x = mid(z0) + 1.2 * Math.sin(z0 / 9) + Math.cos(a) * r * 1.35,
          z = z0 + 2.0 + Math.sin(a) * r * 0.7;
        ball(f, [x, STEPS[i - 1][1] - 0.38 + 0.5 * (1 - r / 2.9) * R(), z], 0.1 + 0.2 * R(), hex("#ffffff"), 6);
      }
    s.add(f.done(), { tag: "falls" });
    // ---- Trees where there is standing room: on the floor, the ledges, the rims.
    const names = ["oak", "maple", "larch", "birch", "pine", "blue", "beech", "cherry", "rowan", "poplar", "willow"],
      put: [number, number][] = [],
      steep = (x: number, z: number) => Math.hypot(y(x + 0.8, z) - y(x - 0.8, z), y(x, z + 0.8) - y(x, z - 0.8)) / 1.6;
    const fresh: Record<string, string[]> = { oak: ["#33561f", "#5d8a2c", "#93b040", "#c4cc5c"], beech: ["#4a7a28", "#7aa838", "#b0cc50", "#dce480"], birch: ["#7a9a2c", "#a8c040", "#d0d860", "#ecec94"], larch: ["#4c7a30", "#7aa040", "#a8c058", "#d4dc84"], rowan: ["#3f6a24", "#6f9434", "#a0b444", "#ccc85c"] };
    const stand = (k: string, x: number, z: number, h: number, seed: number) => {
      put.push([x, z]);
      s.add(tree(KINDS[k], seed, s.dist(x, z), { h, leaf: vnoise(x / 25 + 9, z / 25, 40) > 0.42 ? fresh[k] : undefined }), { at: [x, s.ground(x, z) - 0.15, z], tag: "trees" });
    };
    stand("pine", 13.5, 9, 12, 1);
    stand("birch", -17.5, 12, 11, 4);
    for (let k = 0; k < 9000 && put.length < 190; k++) {
      const z = 14 - 205 * R() ** 1.15,
        x = mid(z) + (R() - 0.5) * (74 + -z * 0.5),
        d = Math.abs(x - mid(z)) - halfWidth(z);
      if (steep(x, z) > 0.6 || (d < 0 && Math.abs(x - mid(z)) < 4.5) || Math.abs(z - BR.z) < 3) continue;
      // (Nothing between the eye and the bridge, or in front of the falls.)
      const t = (34 - z) / (34 - BR.z);
      if (t < 1 && x > lerp(-7, -14, t) - 2.5 && x < lerp(-7, 17, t) + 2.5 && y(x, z) + 7 > lerp(1.2, -9, t)) continue;
      const bear = (x + 7) / (34 - z);
      if (bear > -0.04 && bear < 0.12 && z > -46) continue;
      if (Math.abs(x - mid(z)) < 7.5 && STEPS.some(([a]) => z > a && z < a + 16)) continue;
      const gap = 5.2 + 5 * vnoise(x / 16, z / 16, 41);
      if (put.some(([a, b]) => Math.hypot(a - x, b - z) < gap)) continue;
      if (z > 0 && x > -14 && x < 10) continue;
      let best = 0,
        bv = -1;
      names.forEach((n, i) => {
        const v = vnoise(x / 24 + i * 13, z / 24 + i * 5, 50 + i) + 0.45 * R() - (n === "cherry" ? 0.25 : n === "willow" && d > 0 ? 0.5 : 0);
        if (v > bv) (bv = v), (best = i);
      });
      const K = KINDS[names[best]];
      stand(names[best], x, z, lerp(K.h[0], K.h[1], R()) * (d > 14 ? 0.95 : 0.72), k + 20);
    }
    // ---- A rope bridge from ledge to ledge, sagging, with walkers on it.
    const wood = new Mesh("solid"),
      m0 = mid(BR.z),
      L = -5.5;
    const edge = (sg: number) => {
      for (let d = 4; d < 60; d += 0.4) if (y(m0 + sg * d, BR.z) > L - 0.6) return m0 + sg * (d + 0.8);
      return m0 + sg * 20;
    };
    BR.a = edge(-1);
    BR.b = edge(1);
    const ha = y(BR.a, BR.z) + 0.2,
      hb = y(BR.b, BR.z) + 0.2,
      deck = (u: number): V3 => [lerp(BR.a, BR.b, u), lerp(ha, hb, u) - 1.9 * 4 * u * (1 - u), BR.z],
      n = Math.round((BR.b - BR.a) / 0.42);
    for (let i = 0; i <= n; i++) {
      const p = deck(i / n),
        q = deck(Math.min(1, (i + 1) / n)),
        t = Math.atan2(q[1] - p[1], q[0] - p[0]);
      if (R() > 0.04) box(wood, p, [0.32, 0.07, 1.5 + 0.15 * R()], tone(hex("#a07c54"), 0.75 + 0.45 * R()), (R() - 0.5) * 0.08, i < n ? t : 0);
      if (i % 5 === 0) for (const e of [0.75, -0.75]) tube(wood, { p: [[p[0], p[1], p[2] + e], [p[0], p[1] + 1.05, p[2] + e]], r: [0.02, 0.02], w: [0, 0] }, 4, () => hex("#cbb48c"));
    }
    for (const e of [0.75, -0.75]) tube(wood, { p: Array.from({ length: 25 }, (_, i) => { const p = deck(i / 24); return [p[0], p[1] + 1.05 + 0.5 * Math.abs(i / 12 - 1) ** 4, p[2] + e] as V3; }), r: Array(25).fill(0.045), w: Array(25).fill(0) }, 5, () => hex("#cbb48c"));
    for (const [x, h] of [[BR.a, ha], [BR.b, hb]]) for (const e of [0.8, -0.8]) tube(wood, { p: [[x, h - 1, BR.z + e], [x, h + 1.9, BR.z + e]], r: [0.16, 0.12], w: [0, 0] }, 7, () => hex("#6a4c34"), { capColour: hex("#b89468") });
    s.add(wood.done(), { tag: "bridge" });
    ["#d0402a", "#2f6ea0", "#e6aa2e", "#54844a"].forEach((cloak, i) => {
      const p = deck(0.36 + i * 0.1);
      s.add(walker(i, { cloak, staff: i === 3, step: i % 2 ? 0.22 : -0.2 }), { at: [p[0], p[1] + 0.05, p[2]], turn: i === 1 ? 70 : 0, scale: 1.35, tag: "walkers" });
    });
    // ---- Cabins on the ledges, lit, with a stair of logs.
    const cab = new Mesh("solid"),
      lit = new Mesh("emissive");
    const cabins: [number, number, number][] = [];
    for (let k = 0; k < 6000 && cabins.length < 6; k++) {
      const z = -20 - 90 * R(),
        x = mid(z) + (R() < 0.5 ? -1 : 1) * (halfWidth(z) + 4 + 14 * R());
      if (steep(x, z) > 0.28 || steep(x + 2, z) > 0.4 || steep(x - 2, z) > 0.4 || cabins.some(([a, b]) => Math.hypot(a - x, b - z) < 8) || put.some(([a, b]) => Math.hypot(a - x, b - z) < 2.6)) continue;
      cabins.push([x, z, x > mid(z) ? Math.PI : 0]);
    }
    for (const [x, z, t] of cabins) {
      const g = s.ground(x, z),
        w = 3.4 + R(),
        roof = hex(["#c0482e", "#a83a3a", "#cc6a34"][Math.floor(R() * 3)]);
      box(cab, [x, g + 1.1, z], [w, 3, 3], hex("#e4d2b0"), 0);
      for (const e of [1, -1]) {
        const a: V3[] = [[x - w * 0.6, g + 2.5, z + e * 1.95], [x + w * 0.6, g + 2.5, z + e * 1.95], [x + w * 0.6, g + 4.3, z], [x - w * 0.6, g + 4.3, z]],
          nn = norm([0, 1, e]);
        cab.quad(...(a.map((p, i) => cab.v(p, tone(roof, i < 2 ? 0.85 : 1.05), nn)) as [number, number, number, number]));
      }
      for (const e of [1, -1]) cab.tri(...([[x + e * w * 0.5, g + 2.5, z + 1.5], [x + e * w * 0.5, g + 2.5, z - 1.5], [x + e * w * 0.5, g + 4.1, z]].map((p) => cab.v(p as V3, hex("#d8c4a0"), [e, 0, 0])) as [number, number, number]));
      box(lit, [x - w * 0.2, g + 1.5, z + 1.52], [0.6, 0.8, 0.06], hex("#ffb850"), 0);
      box(cab, [x + w * 0.2, g + 1.0, z + 1.52], [0.75, 1.7, 0.08], hex("#6a4a34"), 0);
      box(cab, [x + w * 0.3, g + 4.3, z - 0.6], [0.5, 1.6, 0.5], hex("#8a7a70"), 0);
      void t;
    }
    s.add([cab.done(), lit.done()], { tag: "cabins" });
    // ---- Rocks fallen to the floor, ferns, grass and flowers near the camera.
    for (let k = 0; k < 60; k++) {
      const z = 8 - 120 * R(),
        x = mid(z) + (R() - 0.5) * 2 * (halfWidth(z) + 1);
      s.model("rock", k % 7, { rock: "sandstone", size: 0.8 + 2.2 * R() ** 2, moss: 0.5, detail: 1 }, { x, z, turn: k * 57 });
    }
    grass(s, 4, 60000, { x: [-34, 34], z: [-60, 26] }, (x, z, q) => {
      if (steep(x, z) > 0.6 || y(x, z) < poolAt(z) + 0.1) return null;
      const v = vnoise(x / 5, z / 5, 35);
      return { c: mix(colour(x, z, y(x, z), 0), hex("#b8c860"), 0.3), h: 0.18 + 0.35 * vnoise(x / 4, z / 4, 31), dense: 0.4 + 0.6 * vnoise(x / 4, z / 4, 33), flower: v > 0.62 && q() < 0.4 ? "#f4a0b8" : v < 0.3 && q() < 0.3 ? "#fff6e0" : undefined };
    }, 90);
    // ---- White birds in the gorge below; deer on the floor; goats would be next; floating rocks beyond.
    for (let k = 0; k < 16; k++) s.add(bird("#ffffff", 1.5, Math.sin(k * 1.9) * 0.9), { at: [mid(-26) - 5 + 11 * R(), -11 + 6 * R(), 6 - 26 * R()], turn: 150 + 30 * R(), lean: [20 * (R() - 0.5), 0], tag: "birds" });
    const F = -23;
    ([[2.5, F, "stag", "alert", 210], [4.6, F - 3, "hind", "graze", 160], [5.6, F + 1.5, "hind", "walk", 240], [-3.6, F - 2, "fawn", "stand", 10], [-5, F, "hind", "graze", 30]] as [number, number, string, string, number][]).forEach(([dx, z, sex, gait, turn], i) => s.model("deer", i, { sex, gait, phase: 0.2 * i, detail: 2 }, { x: mid(z) + dx, z, turn, scale: 1.15, tag: "deer" }));
    s.add(animals.heron(1), { at: [mid(-20) + 2.0, poolAt(-20) - 0.3, -20], turn: 200, scale: 1.2, tag: "heron" });
    ([[52, 100, -330, 26], [104, 128, -400, 15], [6, 122, -430, 12]] as [number, number, number, number][]).forEach(([x, h, z, r], i) => {
      s.model("skystone", i + 2, { size: r, rock: "limestone", trees: 1, fall: i ? 0 : 1, detail: 2 }, { x, z, y: h - 40, tag: "floating rocks" });
    });
    void clamp;
  },
};
export default scene;
