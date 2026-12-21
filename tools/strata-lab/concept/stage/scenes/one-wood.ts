// The four answers to the flat forest in one land, seen from four points along a day's walk: small
// trees far apart (everywhere), ground that is never flat for long (the scarp and its gorge), a place
// people made (the hollow oak), and something alive in it (the strider in the flooded wood).
//
//   shoot.mjs scenes/one-wood.ts OUT.png --view=over | mist | meadow | home
//
// North is -z. The flooded lowland runs east and west between a bluff (south) and the scarp (north).
import type { Cast, Stage, V3 } from "../stage";
import { KINDS, ball, bird, box, grass, leaf, leaves, tree } from "../kit";
import { hollowOak, ropeBridge, strider, tallTree } from "../places";
import { Mesh, clamp, hex, lerp, mix, norm, rng, smooth, tone, tube } from "../../models/mesh";
import { vnoise } from "../../../vista/common";

// ---- The land.
const n01 = (x: number, z: number, k: number) => vnoise(x + 1000, z + 1000, k);
const ridge = (x: number, z: number, k: number) => 1 - Math.abs(2 * n01(x, z, k) - 1);
/** Mountains: ridges on ridges, the small ones only where the big ones are high. */
const peaks = (x: number, z: number, k: number) => {
  let s = 0,
    a = 0.55,
    w = 1,
    f = 1;
  for (let i = 0; i < 6; i++) {
    const r = ridge(x * f, z * f, k + i) ** 2 * w;
    s += a * r;
    w = clamp(r * 1.7);
    a *= 0.5;
    f *= 2.07;
  }
  return s;
};
/** The gorge: its middle line, its floor in steps, its half width. */
const mid = (z: number) => 4 + 9 * Math.sin(z / 37 + 2.2) + 0.03 * z;
const STEPS: [number, number][] = [[999, -1.1], [-66, 7.5], [-98, 16], [-134, 24], [-176, 31]];
const floorAt = (z: number) => {
  let f = STEPS[0][1];
  for (let i = 1; i < STEPS.length; i++) f = lerp(f, STEPS[i][1], smooth(STEPS[i][0] + 0.9, STEPS[i][0] - 0.9, z));
  return f;
};
const poolAt = (z: number) => STEPS.reduce((b, [a, f]) => (z < a - 0.95 ? f - 0.35 : b), 0);
const run = (z: number) => mid(z) + 1.6 * Math.sin(z / 11);
const half = (z: number) => 9 + 4 * n01(z / 14, 3, 4) + 7 * smooth(-100, -58, z);
const scarp = (x: number) => -58 - 9 * Math.sin(x / 41 + 1) - 14 * (n01(x / 26, 1, 5) - 0.5);
const bluff = (x: number) => 86 + 9 * Math.sin(x / 23 + 0.4) - 15 * smooth(6, 34, x) + 13 * smooth(-4, -30, x);
const OAK = { x: 47, z: -62, y: 15.5 };
const BEAST = { x: -27, z: 2 };
const top = (x: number, z: number) => 33 + (n01(x / 38, z / 38, 1) - 0.5) * 8 + (n01(x / 10, z / 10, 2) - 0.5) * 0.9 + 0.035 * Math.max(0, -60 - z);
const isles = (x: number, z: number) => (0.62 * n01(x / 13, z / 17, 11) + 0.38 * n01(x / 4.2, z / 5.4, 12) - 0.55) * 2.3;
const ledge = (k: number, x: number, z: number) => 1.5 + k * 6.2 + 8 * (n01(k * 7 + x / 23, z / 11, 20 + k) - 0.5) + 2.6 * (n01(x / 4, z / 4, 24 + k) - 0.5);
const steps = (d: number, x: number, z: number) => [0.26, 0.24, 0.24, 0.26].reduce((s, h, k) => s + h * smooth(ledge(k, x, z) - 0.9, ledge(k, x, z) + 0.9, d), 0);
const y = (x: number, z: number): number => {
  const far = smooth(-250, -480, z) + smooth(170, 380, z) + smooth(170, 420, Math.abs(x)) * 0.8;
  let g = 0;
  if (far < 1) {
    const gorge = Math.abs(x - mid(z)) - half(z),
      d = z < scarp(x) + 1 ? Math.min(scarp(x) - z, gorge) : scarp(x) - z,
      inGorge = smooth(26, 8, gorge);
    // the lowland, half under water; firm under the strider's feet
    let low = isles(x, z) + 5 * smooth(120, 260, Math.abs(x));
    low = lerp(low, -0.3, 0.9 * smooth(13, 8, Math.hypot((x - BEAST.x) / 1.4, z - BEAST.z)));
    // (open water in front of the gorge, where the stream comes in)
    low = lerp(low, -1.2, 0.95 * smooth(1.1, 0.6, Math.hypot((x - 8 + 0.2 * (z + 40)) / 24, (z + 22) / 38)));
    const f = lerp(low, floorAt(z), smooth(-58, -64, z) * inGorge),
      stream = z < -60 ? -1.1 * smooth(3.4 + 1.2 * n01(z / 6, 9, 15), 1, Math.abs(x - run(z))) * smooth(-62, -68, z) : 0;
    g = f + stream * smooth(2, -2, gorge) + steps(d, x, z) * (top(x, z) - f);
    // the oak's shelf, a headland over the water
    const o = Math.hypot(x - OAK.x, (z - OAK.z) * 1.05) + 9 * (n01(x / 13, z / 13, 30) - 0.5) + 2.4 * (n01(x / 3.6, z / 3.6, 32) - 0.5),
      brow = OAK.y + 1.2 * Math.exp(-(((x - OAK.x) ** 2 + (z - OAK.z) ** 2) / 60)) + 0.5 * (n01(x / 6, z / 6, 31) - 0.5);
    g = lerp(g, brow, 0.3 * smooth(29, 27, o + 3 * Math.sin(x / 7)) + 0.26 * smooth(24.6, 23, o - 2 * Math.sin(x / 5 + 2)) + 0.44 * smooth(20.2, 18.4, o));
    // the bluff on the south side
    const e = z - bluff(x);
    if (e > -14) g = lerp(g, 18 + 2.4 * (n01(x / 22, z / 22, 33) - 0.5) + 0.05 * Math.max(0, e), 0.45 * smooth(-9, -7, e + 3 * (n01(x / 5, z / 5, 34) - 0.5)) + 0.55 * smooth(-1.4, 0.8, e));
  }
  if (far <= 0) return g;
  const south = smooth(-500, 700, z),
    r = Math.hypot(x, z),
    roll = lerp(34, 14, south) + 16 * (n01(x / 95, z / 95, 40) - 0.4),
    out = roll + smooth(650, 1400, r) * lerp(150, 90, south) * peaks(x / 900 + 2.2, z / 900, 50) + smooth(1500, 2500, r) * lerp(560, 330, south) * peaks(x / 1500 + 0.62, z / 1500, 60);
  return lerp(g, out, clamp(far));
};

// ---- The path: over the bluff, across the lowland on boards, up to the oak, and away over the top.
const spline = (c: [number, number][], n = 14) => {
  const out: [number, number][] = [];
  for (let i = 0; i < c.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const g = (o: number) => c[clamp(i + o, 0, c.length - 1)],
        t = j / n,
        f = (k: number) => 0.5 * (2 * g(0)[k] + (g(1)[k] - g(-1)[k]) * t + (2 * g(-1)[k] - 5 * g(0)[k] + 4 * g(1)[k] - g(2)[k]) * t * t + (3 * g(0)[k] - g(-1)[k] - 3 * g(1)[k] + g(2)[k]) * t ** 3);
      out.push([f(0), f(1)]);
    }
  return out;
};
const BLUFF_PATH = spline([[-44, 122], [-26, 110], [-10, 102], [5, 95], [17, 86], [20, 73]]),
  BOARDS = spline([[20, 70], [16, 58], [4, 44], [-3, 28], [4, 10], [18, -6], [30, -22], [36, -36]]),
  SHELF_PATH = spline([[41, -46], [41.5, -49], [44, -52], [47.5, -53.5]]),
  HIGH_PATH = spline([[62, -84], [54, -108], [58, -132], [40, -152], [22, -170], [26, -200], [10, -240]]);
const near = (l: [number, number][], x: number, z: number) => l.reduce((b, [a, c]) => Math.min(b, Math.hypot(x - a, z - c)), 1e9);
const trod = (x: number, z: number) => (z > 66 ? near(BLUFF_PATH, x, z) : z < -78 ? near(HIGH_PATH, x, z) : z < -40 ? near(SHELF_PATH, x, z) : 1e9);
/** Kept clear, so that the strider can be seen from the bluff. */
const sight = (x: number, z: number) => Math.abs(x - lerp(-10, BEAST.x, (122 - z) / (122 - BEAST.z))) - (z > 60 ? 9 : 17);
const steep = (x: number, z: number) => Math.hypot(y(x + 0.8, z) - y(x - 0.8, z), y(x, z + 0.8) - y(x, z - 0.8)) / 1.6;

// ---- What grows: kinds in loose company, far apart. One list for the whole land, whatever the view.
type Plant = { kind: string; x: number; z: number; h: number; seed: number; r: number };
const FRESH: Record<string, string[]> = { oak: ["#33561f", "#5d8a2c", "#93b040", "#c4cc5c"], beech: ["#4a7a28", "#7aa838", "#b0cc50", "#dce480"], birch: ["#7a9a2c", "#a8c040", "#d0d860", "#ecec94"], larch: ["#3e6438", "#5f8848", "#86a458", "#b4c078"], rowan: ["#3f6a24", "#6f9434", "#a0b444", "#ccc85c"] };
const freshAt = (x: number, z: number) => n01(x / 60, z / 60, 70) > 0.56;
const TALL: [number, number, number][] = [];
const plants: Plant[] = [];
{
  const R = rng(83),
    names = ["oak", "maple", "larch", "birch", "pine", "blue", "beech", "cherry", "rowan", "poplar", "willow", "dead"],
    weight = [1.1, 1.4, 1.2, 1.5, 1.3, 1.1, 1.2, 0.55, 1.1, 0.8, 0.35, 0.25];
  // (The flooded wood's tall trees: west and east, leaving the middle open.)
  for (let k = 0; k < 3000 && TALL.length < 74; k++) {
    const x = -190 + 380 * R(),
      z = -44 + 108 * R();
    if ((x > -58 && x < 62) || z > bluff(x) - 26 || z < scarp(x) + 12 || (sight(x, z) < 0 && z > -30) || (x < -40 && x > -120 && z > 4 && z < 52) || TALL.some(([a, b]) => Math.hypot(a - x, b - z) < 11)) continue;
    TALL.push([x, z, 20 + 9 * R()]);
  }
  for (const [x, z, h] of [[-60, -30, 27], [58, 34, 23], [62, 4, 25]] as [number, number, number][]) TALL.push([x, z, h]);
  for (let k = 0; k < 26000 && plants.length < 760; k++) {
    const x = -210 + 420 * R(),
      z = 165 - 425 * R();
    const inLow = z < bluff(x) - 12 && z > scarp(x) + 2;
    if (inLow && R() > 0.25) continue;
    const h = y(x, z);
    if (steep(x, z) > 0.62 || h < 0.35 || trod(x, z) < 3.4) continue;
    if (Math.hypot(x - OAK.x, z - OAK.z) < 21 || Math.hypot(x - BEAST.x, z - BEAST.z) < 24) continue;
    if ((inLow && near(BOARDS, x, z) < 4) || (sight(x, z) < 0 && z > -20) || (z > bluff(x) - 2 && x > -22 && x < 22)) continue;
    if (z < -60 && Math.abs(x - run(z)) < 5.5 && h < top(x, z) - 6) continue;
    const gap = 8.5 + 7 * n01(x / 34, z / 34, 71);
    if (plants.some((p) => Math.abs(p.x - x) < gap && Math.hypot(p.x - x, p.z - z) < gap)) continue;
    let best = 0,
      bv = -1;
    names.forEach((_, i) => {
      const v = (n01(x / 40 + i * 17.3, z / 40 - i * 9.1, 80 + i) + 0.4 * R()) * weight[i] ** 0.5;
      if (v > bv) (bv = v), (best = i);
    });
    const K = KINDS[names[best]];
    plants.push({ kind: names[best], x, z, h: lerp(K.h[0], K.h[1], R()) * lerp(0.6, 0.98, R()), seed: k, r: 0 });
  }
  for (const p of plants) p.r = KINDS[p.kind].spread * p.h * 1.7 + 0.8;
}
// (Plants by place, for the colour they shed.)
const cells = new Map<string, Plant[]>();
for (const p of plants) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
  const k = `${Math.floor(p.x / 12) + i},${Math.floor(p.z / 12) + j}`;
  cells.set(k, [...(cells.get(k) ?? []), p]);
}
const shed = (p: Plant): V3 => mix(hex((freshAt(p.x, p.z) && FRESH[p.kind] ? FRESH[p.kind] : KINDS[p.kind].leaf)[2]), hex((freshAt(p.x, p.z) && FRESH[p.kind] ? FRESH[p.kind] : KINDS[p.kind].leaf)[1]), 0.35);

/** The grass of the high meadows, in drifts: close turf, tall straw gone to seed, rusty sedge, dark
 * damp hollows. `c` its colour, `h` its height, `k` how far it is from plain turf. */
const DRIFTS: [string, number][] = [["#7f9a44", 0.2], ["#d6b878", 0.72], ["#b8794a", 0.5], ["#4e7446", 0.34]];
/** The straw's number is picked so that it stands to either side of the ordinary stretch, not in front. */
const SEEDS = [0, 2297, 132, 133];
const drift = (x: number, z: number): { c: V3; h: number; k: number } => {
  let c: V3 = hex(DRIFTS[0][0]), h = DRIFTS[0][1], k = 0;
  const high = smooth(-100, -112, z);
  for (let i = 1; i < DRIFTS.length; i++) {
    const w = high * smooth(0.54, 0.66, n01(x / 11 + 0.25 * z / 11, z / 7, SEEDS[i]));
    c = mix(c, hex(DRIFTS[i][0]), w); h = lerp(h, DRIFTS[i][1], w); k = Math.max(k, w);
  }
  return { c, h, k: high * (0.45 + 0.55 * k) };
};
const colour = (x: number, z: number, h: number, slope: number): V3 => {
  const r = Math.hypot(x, z);
  if (r > 560) {
    const snow = smooth(105, 165, h + 60 * n01(x / 90, z / 90, 90)) * smooth(1.05, 0.62, slope),
      rock = mix(hex("#7a6e78"), hex("#a08a80"), n01(x / 130, h / 22, 91)),
      low = mix(mix(hex("#748c50"), hex("#a89c50"), n01(x / 70, z / 70, 92)), hex("#8a6a48"), 0.5 * smooth(0.5, 0.75, n01(x / 40, z / 40, 93)));
    return mix(mix(low, rock, Math.max(smooth(0.35, 0.75, slope), smooth(60, 110, h))), hex("#fafaff"), snow);
  }
  const q = n01(x / 4, z / 4, 94),
    lowland = h < 4 && z > -64;
  let c = mix(mix(hex("#84983e"), hex("#b49c46"), smooth(0.32, 0.7, n01(x / 15, z / 15, 95))), hex("#54803c"), 0.75 * smooth(0.48, 0.72, n01(x / 27, z / 27, 96)));
  if (lowland) c = mix(mix(mix(hex("#5f8a38"), hex("#93a040"), q), hex("#b8703a"), 0.6 * smooth(0.52, 0.72, n01(x / 9, z / 9, 97))), hex("#c08ab0"), 0.45 * smooth(0.6, 0.72, n01(x / 8 + 40, z / 8, 99)));
  const g = drift(x, z);
  if (g.k > 0) c = mix(c, tone(g.c, 0.86), 0.7 * g.k);
  c = tone(c, 0.92 + 0.16 * q);
  for (const p of cells.get(`${Math.floor(x / 12)},${Math.floor(z / 12)}`) ?? []) {
    if (p.kind === "dead") continue;
    const d = Math.hypot(x - p.x - 0.6, z - p.z - 0.5),
      ever = p.kind === "pine" || p.kind === "blue";
    if (d < p.r) c = mix(c, ever ? hex("#6a5a3a") : shed(p), (ever ? 0.45 : 0.62) * smooth(p.r, p.r * 0.45, d + (q - 0.5) * p.r * 0.8) * (0.5 + 0.5 * smooth(0.3, 0.5, n01(x / 0.9, z / 0.9, 98) + 0.35 * (1 - d / p.r))));
  }
  if (Math.hypot(x - OAK.x, z - OAK.z) < 17) c = mix(c, hex("#b4703a"), 0.6 * smooth(15, 5, Math.hypot(x - OAK.x, z - OAK.z) + 5 * (q - 0.5)));
  c = mix(c, hex("#dcc08c"), 0.9 * smooth(1.5, 0.8, trod(x, z) + (q - 0.5) * 0.8));
  const w = z < -62 ? poolAt(z) : 0;
  if (h < w + 0.2 && (z > -62 || Math.abs(x - run(z)) < 9)) c = mix(c, hex(h < w - 0.4 ? "#4c5e50" : "#5c5c3e"), 0.75);
  return c;
};

// ---- What stands in it.
function furnish(s: Cast, o: { grass: { x: [number, number]; z: [number, number]; n: number; reach: number }; dusk?: boolean; extra?: (s: Cast, R: () => number) => void }) {
  const R = rng(19),
    { at, look, fov } = s.stage.camera,
    yaw = Math.atan2(look[0] - at[0], look[2] - at[2]),
    wide = Math.atan(Math.tan((fov * Math.PI) / 360) * 1.54);
  /** Whether a thing `r` across there could be in the picture, or throw a shadow into it. */
  const seen = (x: number, z: number, r = 6) => {
    const d = Math.hypot(x - at[0], z - at[2]);
    let a = Math.atan2(x - at[0], z - at[2]) - yaw;
    a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
    return d < r + 14 || a < wide + Math.atan(r / d) + (d < 90 ? 0.25 : 0.05);
  };
  let n = 0;
  for (const p of plants) {
    if (!seen(p.x, p.z)) continue;
    const d = s.dist(p.x, p.z);
    if (d < 3.5) continue;
    n++;
    s.add(tree(KINDS[p.kind], p.seed, d, { h: p.h, leaf: freshAt(p.x, p.z) ? FRESH[p.kind] : undefined }), { at: [p.x, s.ground(p.x, p.z) - 0.12, p.z], tag: "trees" });
  }
  TALL.forEach(([x, z, h], i) => seen(x, z, 9) && tallTree(s, { x, z }, rng(400 + i), { h, r: 0.5 + 0.024 * h * (0.6 + 0.8 * n01(x, z, 5)) }));
  // Leaves shed under the trees near the camera.
  const fall = new Mesh("foliage", true);
  for (const p of plants) {
    const d = s.dist(p.x, p.z);
    if (d > 80 || p.kind === "dead" || p.kind === "pine" || p.kind === "blue" || !seen(p.x, p.z)) continue;
    const K = (freshAt(p.x, p.z) && FRESH[p.kind] ? FRESH[p.kind] : KINDS[p.kind].leaf).map(hex);
    for (let k = 0; k < 900 * (1 - d / 90); k++) {
      const a = R() * 6.283,
        r = p.r * 1.3 * Math.sqrt(R()),
        x = p.x + Math.cos(a) * r,
        z = p.z + Math.sin(a) * r;
      leaf(fall, [x, s.ground(x, z) + 0.04, z], norm([R() - 0.5, 1.6, R() - 0.5]), [0, 1, 0], Math.max(0.06, d * 0.002), K[1 + Math.floor(R() * (K.length - 1))], 1, R, 0.7);
    }
  }
  s.add(fall.done());
  grass(s, 3, o.grass.n, o.grass, (x, z, q) => {
    const h = y(x, z);
    if (steep(x, z) > 0.6 || trod(x, z) < 1.1 || h < (z > -62 ? 0.02 : poolAt(z) + 0.05)) return null;
    const reed = z > -62 && h < 0.5 && q() < 0.6,
      m = n01(x / 9, z / 9, 101),
      g = drift(x, z);
    return { c: mix(mix(colour(x, z, h, 0), hex(reed ? "#c4b468" : "#b8bc58"), 0.32), g.c, 0.8 * g.k), h: reed ? 0.95 : lerp(0.16 + 0.36 * n01(x / 6, z / 6, 102), g.h * (0.7 + 0.6 * q()), g.k), dense: reed ? 1 : 0.3 + 0.7 * n01(x / 8, z / 8, 103), flower: m > 0.6 && q() < 0.5 ? (n01(x / 30, z / 30, 104) > 0.5 ? "#b080d8" : "#f4a0b8") : m < 0.36 && q() < 0.45 ? "#fff4dc" : undefined };
  }, o.grass.reach);
  // Reeds and low bushes on the islets, drawn larger the farther they are.
  const low = new Mesh("foliage", true);
  for (let k = 0; k < 5200; k++) {
    const x = -130 + 260 * R(),
      z = -50 + 125 * R(),
      h = y(x, z);
    if (z > bluff(x) - 9 || z < scarp(x) + 1 || h < -0.12 || h > 3 || !seen(x, z, 2) || near(BOARDS, x, z) < 1.6 || n01(x / 6, z / 6, 105) < 0.42) continue;
    const d = s.dist(x, z);
    if (h < 0.3 || R() < 0.25) {
      const c = mix(hex("#a8a84c"), hex("#d8b85c"), R()),
        w = Math.max(0.03, d * 0.0011);
      for (let b = 0; b < 7; b++) {
        const a = R() * 6.283,
          rr = 0.5 * R(),
          H = 0.9 + 0.9 * R(),
          px = x + Math.cos(a) * rr,
          pz = z + Math.sin(a) * rr,
          n: V3 = norm([Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4]);
        low.tri(low.v([px - w, h - 0.1, pz], tone(c, 0.6), n), low.v([px + w, h - 0.1, pz], tone(c, 0.6), n), low.v([px + Math.cos(a) * 0.35, h + H, pz + Math.sin(a) * 0.35], tone(c, 1.05), n));
      }
    } else if (R() < 0.16) {
      const rr = 0.5 + 0.7 * R();
      leaves(low, [x, h + rr * 0.4, z], [rr * 1.2, rr * 0.7, rr * 1.2], { size: Math.max(0.11, d * 0.0032), cols: (n01(x / 12, z / 12, 106) > 0.5 ? ["#3c6428", "#6a9434", "#a8bc4c"] : ["#8a3c20", "#c86a2c", "#eca848"]).map(hex), R, cover: 0.9 });
    }
  }
  s.add(low.done(), { tag: "reeds" });
  // The oak, and who lives by it.
  if (seen(OAK.x, OAK.z, 20)) {
    const oak = hollowOak(s, { x: OAK.x, z: OAK.z, scale: 1.3 }, rng(77));
    void oak;
  }
  if (seen(BEAST.x, BEAST.z, 18)) strider(s, { x: BEAST.x, z: BEAST.z, turn: 180, scale: 1.15 }, rng(31));
  // The falls: threads of water at each step, and a white foot.
  const f = new Mesh("solid", true);
  for (let i = 1; i < STEPS.length; i++) {
    const [z0, lo] = STEPS[i],
      foot = i > 1 ? STEPS[i - 1][1] - 0.35 : 0,
      hi = lo - 0.35,
      cx = run(z0);
    if (!seen(cx, z0, 6)) continue;
    for (let k = 0; k < 420; k++) {
      const u = (R() + R() - 1) * 1.05,
        w = 3.6,
        x = cx + u * w,
        out = 0.4 + 1.5 * R() * (1 - u * u),
        ww = 0.02 + 0.09 * R(),
        c = mix(hex("#a4cede"), hex("#ffffff"), R() ** 0.6),
        a0 = R() < 0.6 ? 0 : 0.6 * R(),
        a1 = R() < 0.6 ? 1 : a0 + (1 - a0) * (0.4 + 0.6 * R());
      let prev: number[] | null = null;
      for (let j = 0; j <= 7; j++) {
        const t = lerp(a0, a1, j / 7),
          yy = hi + 0.08 - (hi - foot) * t * t,
          zz = z0 - 0.9 + (1.4 + out * 1.7) * t,
          xx = x + u * 0.9 * t + 0.12 * Math.sin(t * 9 + k),
          fan = ww * (0.6 + 1.3 * t),
          a = f.v([xx - fan, yy, zz], c, norm([0, 0.5, 1])),
          b = f.v([xx + fan, yy, zz], c, norm([0, 0.5, 1]));
        if (prev) f.quad(prev[0], prev[1], b, a);
        prev = [a, b];
      }
    }
    for (let k = 0; k < 260; k++) {
      const a = R() * 6.283,
        r = 4 * Math.sqrt(R());
      ball(f, [cx + Math.cos(a) * r * 1.4, foot + 0.9 * (1 - r / 4) * R(), z0 + 2.6 + Math.sin(a) * r * 0.75], 0.12 + 0.3 * R() * (1 - r / 6), hex("#ffffff"), 6);
    }
  }
  s.add(f.done(), { tag: "falls" });
  // The boardwalk over the lowland, lamps along it, and a stair up to the oak.
  const wood = new Mesh("solid"),
    lit = new Mesh("emissive");
  const lamp = (x: number, h: number, z: number, k = 1) => {
    tube(wood, { p: [[x, h - 1.4, z], [x, h + 1.9 * k, z]], r: [0.07, 0.055], w: [0, 0] }, 6, () => hex("#5a442e"));
    ball(lit, [x, h + 2.05 * k, z], [0.17 * k, 0.21 * k, 0.17 * k], hex("#ffb850"), 8);
  };
  let len = 0;
  for (let i = 0; i < BOARDS.length - 1; i++) {
    const [ax, az] = BOARDS[i],
      [bx, bz] = BOARDS[i + 1],
      L = Math.hypot(bx - ax, bz - az),
      t = Math.atan2(-(bz - az), bx - ax);
    for (let u = 0; u < L; u += 0.5) {
      const x = lerp(ax, bx, u / L),
        z = lerp(az, bz, u / L),
        h = Math.max(0.75, s.ground(x, z) + 0.12);
      if (R() > 0.03) box(wood, [x, h, z], [0.42, 0.09, 2.2 + 0.2 * R()], tone(hex("#a8855c"), 0.75 + 0.45 * R()), t + (R() - 0.5) * 0.07);
      const e = len + u;
      if (Math.floor(e / 3) !== Math.floor((e - 0.5) / 3)) for (const sg of [1, -1]) tube(wood, { p: [[x + Math.sin(t) * sg, h - 2, z + Math.cos(t) * sg], [x + Math.sin(t) * sg, h + 0.25, z + Math.cos(t) * sg]], r: [0.1, 0.09], w: [0, 0] }, 6, () => hex("#6a5038"));
      if (Math.floor(e / 13) !== Math.floor((e - 0.5) / 13)) lamp(x + Math.sin(t) * 1.15, h, z + Math.cos(t) * 1.15, 1.15);
    }
    len += L;
  }
  const [fx, fz] = BOARDS[BOARDS.length - 1],
    flights: V3[] = [[fx, 0.75, fz], [44, 5.6, -36.2], [36, 10.6, -39], [40.6, OAK.y + 0.6, -45]];
  for (let i = 0; i < flights.length - 1; i++) {
    const a = flights[i],
      b = flights[i + 1],
      m = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.34);
    for (let k = 0; k <= m; k++) box(wood, [lerp(a[0], b[0], k / m), lerp(a[1], b[1], k / m), lerp(a[2], b[2], k / m)], [0.4, 0.14, 1.5], tone(hex("#a8855c"), 0.8 + 0.35 * R()), Math.atan2(-(b[2] - a[2]), b[0] - a[0]));
    tube(wood, { p: [[a[0], a[1] + 1, a[2] + 0.75], [b[0], b[1] + 1, b[2] + 0.75]], r: [0.05, 0.05], w: [0, 0] }, 5, () => hex("#c0a070"));
    for (let k = 0; k <= 3; k++) tube(wood, { p: [[lerp(a[0], b[0], k / 3), lerp(a[1], b[1], k / 3) - 3.2, lerp(a[2], b[2], k / 3) + 0.75], [lerp(a[0], b[0], k / 3), lerp(a[1], b[1], k / 3) + 1, lerp(a[2], b[2], k / 3) + 0.75]], r: [0.1, 0.06], w: [0, 0] }, 6, () => hex("#6a5038"));
    lamp(b[0], b[1], b[2] + 0.75, 1.1);
  }
  s.add([wood.done(), lit.done()], { tag: "boardwalk" });
  if (seen((SPAN[0][0] + SPAN[1][0]) / 2, SPAN[0][2], 16)) ropeBridge(s, SPAN[0], SPAN[1], 2.4, R);
  // Cabins on ledges, a few, lit.
  const cab = new Mesh("solid"),
    glow = new Mesh("emissive"),
    homes: [number, number][] = [];
  for (let k = 0; k < 9000 && homes.length < 7; k++) {
    const x = -70 + 170 * R(),
      z = -58 - 80 * R(),
      h = y(x, z);
    if (h < 6 || h > 40 || steep(x, z) > 0.22 || steep(x + 2.4, z) > 0.35 || steep(x - 2.4, z) > 0.35 || steep(x, z + 2) > 0.35 || trod(x, z) < 9 || Math.hypot(x - 66, z + 112) < 45 || homes.some(([a, b]) => Math.hypot(a - x, b - z) < 15) || Math.hypot(x - OAK.x, z - OAK.z) < 17 || Math.abs(x - run(z)) < 6 || plants.some((p) => Math.hypot(p.x - x, p.z - z) < 3.6)) continue;
    homes.push([x, z]);
    const w = 3.6 + 1.2 * R(),
      roof = hex(["#c0482e", "#a83a3a", "#cc6a34", "#8a4a5a"][Math.floor(R() * 4)]);
    box(cab, [x, h + 1.1, z], [w, 3, 3.2], hex("#e4d2b0"), 0);
    for (const e of [1, -1]) {
      const nn = norm([0, 1, e]),
        v = ([[-0.6, 2.5, 2.05], [0.6, 2.5, 2.05], [0.6, 4.5, 0], [-0.6, 4.5, 0]] as V3[]).map((p, i) => cab.v([x + p[0] * w, h + p[1], z + e * p[2]], tone(roof, i < 2 ? 0.85 : 1.05), nn));
      cab.quad(v[0], v[1], v[2], v[3]);
      cab.tri(...([[x + e * w * 0.5, h + 2.5, z + 1.6], [x + e * w * 0.5, h + 2.5, z - 1.6], [x + e * w * 0.5, h + 4.25, z]].map((p) => cab.v(p as V3, hex("#d8c4a0"), [e, 0, 0])) as [number, number, number]));
    }
    box(glow, [x - w * 0.22, h + 1.5, z + 1.62], [0.75, 0.9, 0.06], hex("#ffb850"), 0);
    box(cab, [x + w * 0.2, h + 1.0, z + 1.62], [0.8, 1.8, 0.08], hex("#6a4a34"), 0);
    box(cab, [x + w * 0.3, h + 4.4, z - 0.6], [0.55, 1.7, 0.55], hex("#8a7a70"), 0);
  }
  s.add([cab.done(), glow.done()], { tag: "cabins" });
  // Stones in the sky over the high country.
  ([[70, 118, -400, 30], [128, 142, -470, 17], [22, 128, -500, 13], [-150, 122, -430, 20]] as [number, number, number, number][]).forEach(([x, h, z, r], i) => seen(x, z, 40) && s.model("skystone", i + 2, { size: r, rock: "limestone", trees: 1, fall: i ? 0 : 1, detail: 2 }, { x, z, y: h - 40, tag: "floating rocks" }));
  o.extra?.(s, R);
}
/** The rope bridge over the gorge: where its ends stand. */
const SPAN: [V3, V3] = (() => {
  const z = -106,
    L = 31,
    edge = (sg: number) => {
      for (let d = 5; d < 60; d += 0.4) if (y(mid(z) + sg * d, z) > L) return mid(z) + sg * (d + 1);
      return mid(z) + sg * 22;
    },
    a = edge(-1),
    b = edge(1);
  return [[a, y(a, z) + 0.15, z], [b, y(b, z) + 0.15, z]];
})();
const party = ["#d0402a", "#2f6ea0", "#e6aa2e", "#54844a"];
const WHO = (k: number, coat: string) => ({ gait: "walk", cloak: 1, phase: [0.05, 0.55, 0.3, 0.8][k], coat, pack: 1, staff: k % 3 === 0 ? 1 : 0, lantern: k === 1 ? 1 : 0, head: ["hood", "hat", "hood", "hat"][k] });
/** Walkers in a file along a line of points, from its `i`th, facing along it. */
const file = (s: Cast, l: [number, number][], i: number, gap: number, o: { scale?: number; back?: boolean; on?: (x: number, z: number) => number; n?: number }) => {
  party.slice(0, o.n ?? 4).forEach((cloak, k) => {
    const a = l[clamp(i - k * gap, 1, l.length - 2)],
      b = l[clamp(i - k * gap + 1, 2, l.length - 1)],
      t = (Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / Math.PI;
    s.model("walker", k + 1, WHO(k, cloak), { x: a[0], z: a[1], y: o.on?.(a[0], a[1]), turn: o.back ? t + 180 : t, scale: o.scale ?? 1.35, tag: "walkers" });
  });
};
const boards = (x: number, z: number) => Math.max(0.75, y(x, z) + 0.12) + 0.05;
const flock = (s: Cast, R: () => number, n: number, c: V3, spread: V3, col = "#ffffff", span = 1.5) => {
  for (let k = 0; k < n; k++) s.add(bird(col, span, Math.sin(k * 1.9) * 0.9), { at: [c[0] + (R() - 0.5) * spread[0], c[1] + (R() - 0.5) * spread[1], c[2] + (R() - 0.5) * spread[2]], turn: 150 + 40 * R(), lean: [20 * (R() - 0.5), 0], tag: "birds" });
};

const base = {
  water: { level: 0, at: (_: number, z: number) => (z < -62 ? poolAt(z) : 0), shallow: "#6aa89c", deep: "#1e5058", ripple: 0.3, size: 420, foam: 0.35 },
  ground: { y, colour, far: 3600, grain: 0.85, beds: { colours: ["#c0916a", "#a8705a", "#d2ac84", "#93695a", "#bc8a6e", "#dcc09c"], thick: 1.1, reach: 460 } },
};
const views: Record<string, () => Stage> = {
  /** Late afternoon, from over the bluff: all of it at once. */
  over: () => ({
    name: "One wood: over it all",
    camera: { at: [-10, 29, 122], look: [6, 11, -40], fov: 40 },
    sun: { az: 280, el: 17, color: "#ffc884", power: 6.4, reach: 165, centre: [4, 8, -10] },
    sky: { top: "#3f86cc", low: "#b8d4ee", glow: "#ffdca8", glowPower: 0.4, clouds: 0.5, cloudColor: "#fff4e4", cloudShade: "#c0b4cc" },
    ambient: { sky: "#94b8f0", ground: "#80704e", power: 1.7 },
    air: { color: "#a8c4e4", glow: "#ffe6bc", density: 0.0062, base: 0, fall: 6, start: 60, shafts: 0.0014, sky: 0.12 },
    ...base,
    ground: { ...base.ground, fine: [90, 330, 0.8] },
    grade: { exposure: 1.0, saturation: 1.16, contrast: 1.07, shadows: "#ecf0ff", lights: "#fff9ee", vignette: 0.24 },
    bloom: 0.85,
    build: (s) => furnish(s, {
      grass: { x: [-60, 60], z: [70, 118], n: 60000, reach: 70 },
      extra: (s, R) => {
        file(s, BLUFF_PATH, 43, 3, { scale: 1.45 });
        flock(s, R, 18, [10, 17, -10], [34, 10, 50]);
        s.add(tree(KINDS.maple, 71, 20, { h: 7.6 }), { at: [-20.3, s.ground(-20.3, 101) - 0.1, 101], tag: "trees" });
        ([["fox", -8.6, 97.6, 10], ["hare", -14.2, 98.6, 200], ["hare", -12.6, 97.2, 150]] as [string, number, number, number][]).forEach(([a, x, z, t], i) => s.model(a, i + 1, { gait: a === "fox" ? "trot" : ["", "alert", "gallop"][i], phase: 0.3 }, { x, z, turn: t, scale: 2.1, tag: a }));
        ([[-8, 42, "stag", "alert", 330], [-11.5, 38, "hind", "graze", 20], [-14.5, 42, "hind", "walk", 60], [-10, 46, "fawn", "stand", 200], [-17, 36, "hind", "graze", 140]] as [number, number, string, string, number][]).forEach(([x, z, sex, gait, turn], i) => s.model("deer", i, { sex, gait, phase: 0.2 * i, detail: 1 }, { x, z, y: Math.max(-0.2, s.ground(x, z)), turn, scale: 1.5, tag: "deer" }));
      },
    }),
  }),
  /** Daybreak, from the head of the gorge: over the rope bridge and down to the mist. */
  mist: () => ({
    name: "One wood: down into the mist",
    camera: { at: [3, 41.5, -141], look: [-9, 25, -40], fov: 48 },
    sun: { az: 164, el: 13, color: "#ffc07c", power: 5.8, disc: 1.5, reach: 150, centre: [-8, 10, -40] },
    sky: { top: "#3f78c0", low: "#f2c4a0", glow: "#ffc880", glowPower: 0.75, clouds: 0.62, cloudColor: "#fff0d8", cloudShade: "#a890b4" },
    ambient: { sky: "#94b0e8", ground: "#786858", power: 1.6 },
    air: { color: "#a4bcd8", glow: "#ffdcac", density: 0.05, base: 0, fall: 5.2, start: 25, shafts: 0.0022, sky: 0.12 },
    ...base,
    ground: { ...base.ground, fine: [70, 300, 0.9] },
    grade: { exposure: 1.0, saturation: 1.14, contrast: 1.07, shadows: "#e6ecff", lights: "#fff6e8", vignette: 0.3 },
    bloom: 0.9,
    build: (s) => furnish(s, {
      grass: { x: [-60, 60], z: [-142, -60], n: 60000, reach: 80 },
      extra: (s, R) => {
        const [a, b] = SPAN;
        party.forEach((cloak, k) => {
          const u = [0.75, 0.675, 0.6, 0.36][k];
          s.model("walker", k + 1, { ...WHO(k, cloak), ...(k === 2 ? { gait: "stand" } : {}) }, { x: lerp(a[0], b[0], u), z: a[2], y: lerp(a[1], b[1], u) - 2.4 * 4 * u * (1 - u) + 0.05, turn: k === 2 ? -70 : 0, scale: 1.4, tag: "walkers" });
        });
        flock(s, R, 22, [-8, 22, -50], [40, 12, 50]);
      },
    }),
  }),
  /** Morning, on foot, in a stretch with nothing special in it. */
  meadow: () => ({
    name: "One wood: an ordinary stretch",
    camera: { at: [66, y(66, -112) + 2.1, -112], look: [38, y(40, -160) + 2.6, -160], fov: 46 },
    sun: { az: 62, el: 26, color: "#ffe0a8", power: 5.8, reach: 75, centre: [45, 34, -145] },
    sky: { top: "#4a90d4", low: "#bcdaf2", glow: "#fff0c8", glowPower: 0.4, clouds: 0.5, cloudColor: "#ffffff", cloudShade: "#b8c6de" },
    ambient: { sky: "#9cc0f4", ground: "#7c7450", power: 1.7 },
    air: { color: "#b4d0ea", glow: "#fff0cc", density: 0.0032, base: 34, fall: 14, start: 18, shafts: 0.0024, sky: 0.15 },
    ...base,
    grade: { exposure: 1.0, saturation: 1.16, contrast: 1.07, shadows: "#ecf2ff", lights: "#fffaf0", vignette: 0.26 },
    bloom: 0.85,
    build: (s) => furnish(s, {
      grass: { x: [-10, 90], z: [-210, -106], n: 170000, reach: 80 },
      extra: (s, R) => {
        file(s, HIGH_PATH, 40, 4, { scale: 1.3 });
        const [cx, cz] = s.stage.camera.at.filter((_, i) => i !== 1),
          a0 = Math.atan2(38 - cx, -160 - cz),
          /** So far along the view and so far to its right. */
          to = (d: number, r: number): [number, number] => [cx + Math.sin(a0) * d - Math.cos(a0) * r, cz + Math.cos(a0) * d + Math.sin(a0) * r],
          face = (deg: number) => (-(a0 * 180) / Math.PI + 90) * -1 + deg;
        ([["fox", 9.5, 3.7, 128, 1.6], ["hare", 7.6, -2.5, 62, 1.7], ["hare", 6.7, -3.7, 60, 1.7], ["boar", 24, 9.5, 125, 1.3], ["boar", 25.5, 11.6, 190, 0.7], ["boar", 26.5, 10.4, 160, 0.7], ["boar", 24.6, 12.6, 200, 0.7]] as [string, number, number, number, number][]).forEach(([a, d, r, t, k], i) => {
          const [x, z] = to(d, r);
          s.model(a, i + 1, { gait: ["alert", "alert", "stand", "graze", "walk", "stand", "graze"][i], phase: 0.2 * i, ...(a === "boar" && k < 1 ? { young: 1 } : {}) }, { x, z, turn: face(t), scale: a === "boar" && k < 1 ? 1.2 : k, tag: a });
        });
        ([["stag", "alert", 30, -9, 40], ["hind", "graze", 33, -12, 10], ["hind", "walk", 28, -13, -20], ["fawn", "stand", 29.5, -10.8, 90]] as [string, string, number, number, number][]).forEach(([sex, gait, d, r, t], i) => {
          const [x, z] = to(d, r);
          s.model("deer", i, { sex, gait, phase: 0.2 * i, detail: 2 }, { x, z, turn: face(t), scale: 1.15, tag: "deer" });
        });
        const [lx, lz] = to(9.6, -1.6);
        s.model("log", 4, { length: 5.5, girth: 0.34, roots: 0, detail: 2 }, { x: lx, z: lz, turn: face(118), tag: "log" });
        for (let k = 0; k < 26; k++) {
          const [x, z] = to(6 + 12 * R(), (R() - 0.5) * 13);
          s.model("fern", k, { size: 0.4 + 0.4 * R(), season: R() * 0.8, detail: 2 }, { x, z, turn: 360 * R() });
        }
        for (let k = 0; k < 16; k++) {
          const [x, z] = to(5 + 7 * R(), (R() - 0.5) * 8);
          s.add(bird(["#f8c040", "#f4f0ff", "#f08050", "#8cb8f8"][k % 4], 0.13, 0.7 * Math.sin(k * 2.3)), { at: [x, s.ground(x, z) + 0.5 + 0.9 * R(), z], turn: 360 * R(), tag: "butterflies" });
        }
        flock(s, R, 14, [30, 48, -170], [40, 8, 40], "#4a4038", 1.6);
      },
    }),
  }),
  /** Sundown, from beside the oak, out over the water. */
  home: () => ({
    name: "One wood: home before dark",
    camera: { at: [70, 21.5, -57], look: [13, 14.6, -36], fov: 46 },
    sun: { az: 243, el: 5, color: "#ff9456", power: 4.6, reach: 110, centre: [20, 12, -30] },
    sky: { top: "#24407c", low: "#f88c68", glow: "#ffb468", glowPower: 0.7, clouds: 0.6, cloudColor: "#ffa070", cloudShade: "#5c5490", stars: 0.4 },
    ambient: { sky: "#7c94d8", ground: "#544858", power: 1.6 },
    air: { color: "#6c80b0", glow: "#ffaa78", density: 0.014, base: 0, fall: 7, start: 20, shafts: 0.002, sky: 0.12 },
    lamps: [{ at: [48, 20, -55], color: "#ffa850", power: 160, reach: 34 }, { at: [40, 23, -58], color: "#ffa850", power: 90, reach: 26 }],
    ...base,
    grade: { exposure: 1.1, saturation: 1.14, contrast: 1.06, shadows: "#e2e8ff", lights: "#fff4e6", vignette: 0.36 },
    bloom: 1.1,
    build: (s) => furnish(s, {
      grass: { x: [28, 96], z: [-84, -36], n: 92000, reach: 60 },
      extra: (s) => file(s, SHELF_PATH, 36, 8, { scale: 1.35 }),
    }),
  }),
};
export default (v: string): Stage => (views[v || "over"] ?? (() => { throw new Error(`no view "${v}" (${Object.keys(views).join(", ")})`); }))();
void leaves;
