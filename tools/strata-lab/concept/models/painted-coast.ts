// The sea cliffs, made to be painted: needles of chalk that stand in the sea, and an arch at the end of a headland. y 0 is the water's
// surface; they go 3 m under it. Their stone is that of the wall they broke from: `tint` where it is not chalk.
import { Mesh, UP, add, along, clamp, hex, lerp, mix, mul, rng, smooth, tone, type V3 } from "./mesh";
import { TAU, azel } from "./painted";
import { wornwall, type Skin } from "./painted-dry";
import { chunk, detailOf, facet, h1, habitOf, mottle, r_, tall, type Rand } from "./painted-kit";
import type { Model } from "./types";

const DEEP = 3,
  /** The line of flint between two beds, then chalk from the greyest to the whitest: a shade under the pictures' own, or the sun takes every shape out of it. */
  CHALK = ["#a59c8a", "#d3cec0", "#e2ddcf", "#ece7da", "#f2eee3"].map(hex),
  WEED = [hex("#2f3626"), hex("#56653a"), hex("#7f8a52")],
  TURF = [hex("#6f8a46"), hex("#8ba353"), hex("#b0b26c")];
export const stoneOf = (tint?: unknown): V3[] => (tint === undefined ? CHALK : [mix(hex(String(tint)), hex("#4c4a44"), 0.4), tone(hex(String(tint)), 0.88), tone(hex(String(tint)), 0.97), hex(String(tint)), mix(hex(String(tint)), [1, 1, 1], 0.3)]);

/** Stone over the sea: cracks down it, what the rain has washed from the turf, green where the tide comes, black at the water; turf where it is level at the top. */
const seaworn =
  (H: number, ph: number, turf: number, crack: V3): Skin =>
  (p, own, up) => {
    const [x, y, z] = p,
      a = x * 0.43 + z * 0.61,
      wave = Math.sin(x * 0.37 + ph) + Math.sin(z * 0.41 + ph * 1.7),
      // upright cracks: narrow, some long, some short
      line = Math.sin(a * 1.9 + 0.7 * Math.sin(y * 0.11 + ph) + ph) * Math.sin(a * 0.83 + ph * 2.3),
      wash = smooth(0.35, 0.95, Math.sin(a * 1.27 + ph * 3.1)) * smooth(H * 0.45, H, y);
    let c = up ? own : mix(own, crack, 0.55 * smooth(0.45, 0.9, line) + 0.14 * smooth(0.1, -0.6, wave));
    c = mix(c, hex("#b3a27c"), 0.4 * wash * (up ? 0 : 1));
    if (up > 0 && y > turf) c = mix(TURF[1], wave > 0 ? TURF[2] : TURF[0], 0.6 * Math.abs(Math.sin(a * 2.3 + ph)));
    else if (up > 0) c = mix(c, TURF[0], 0.4 * smooth(6, 12, y));
    c = mix(c, WEED[1], 0.9 * smooth(5 + 0.8 * wave, 2 + 0.6 * wave, y));
    c = mix(c, WEED[2], 0.4 * smooth(5.5, 4, y) * smooth(2.4, 4, y) * clamp(wave));
    c = mix(c, WEED[0], 0.85 * smooth(2 + 0.4 * wave, 0.4, y));
    return tone(c, 0.5 + 0.5 * mottle(p, 7, ph));
  };
/** What has fallen lies in the water about the foot, dark with weed. */
function fallen(m: Mesh, detail: number, R: Rand, n: number, spot: (i: number) => V3, s: number, cs: V3[]) {
  for (let i = 0; i < [Math.ceil(n / 4), Math.ceil(n / 2), n][detail]; i++) {
    const p = spot(i),
      q = s * r_(R, 0.4, 1) * (i % 5 ? 1 : 1.7);
    chunk(m, [p[0], q * 0.12, p[2]], [q, q * r_(R, 0.55, 0.85), q * r_(R, 0.7, 1.1)], i * 3.7 + s * 13, mix(cs[2], WEED[i % 3 ? 1 : 0], r_(R, 0.45, 0.95)), !detail);
  }
}
/** One needle: a stem with upright ribs about it, as chalk stands, each rib broken off at a height of its own; beds of it lie level, with a thin dark line of flint between them.
 * `c`: where it stands; `h`, `r`: how high and how thick; `slim`: what is left of its thickness at its top; `way`, `lean`: where it leans, and how far (m). */
function needle(m: Mesh, detail: number, R: Rand, c: V3, h: number, r: number, slim: number, way: number, lean: number, skin: Skin, cs: V3[], ph: number) {
  const n = 6 + Math.floor(R() * 3),
    ribs = Array.from({ length: n }, (_, i) => ({ a: ((i + 0.55 * (R() - 0.5)) / n) * TAU, out: r_(R, 0.3, 0.6), top: i ? r_(R, 0.42, 1.02) : 1.1 })),
    N = n * [2, 3, 6][detail],
    // sides fall on the ribs and in the gullies between them, at every distance
    az = Array.from({ length: N }, (_, k) => {
      const per = N / n,
        i = Math.floor(k / per),
        t = (k % per) / per,
        a = ribs[i].a,
        b = i + 1 < n ? ribs[i + 1].a : ribs[0].a + TAU;
      return { a: lerp(a, b, t), i, j: (i + 1) % n, t };
    }),
    axis = (y: number): V3 => along(along(c, azel(way, 0), lean * clamp(y / h) ** 1.5), azel(ph, 0), 0.07 * r * Math.sin((y / h) * 5 + ph)),
    turf = slim > 0.65,
    wide = (y: number, k: number) => {
      const { a, i, j, t } = az[k],
        u = clamp(y / h),
        core = lerp(0.66, slim * 0.68, u ** 1.2) * (turf ? 1 : 1 - 0.62 * smooth(0.84, 1, u)) + 0.04 * Math.sin(3 * a + 5 * u + ph),
        rib = (q: number, w: number) => ribs[q].out * w ** 1.3 * (1 - smooth(ribs[q].top - 0.09, ribs[q].top + 0.02, u)) * lerp(1, 0.75, u),
        // a shelf at the water that the sea has cut, and worn in just over it
        foot = 0.14 * smooth(1, 0.2, y) - 0.08 * smooth(1.7, 0, Math.abs(y - 2));
      return r * [1.05, 1.02, 1][detail] * (core + rib(i, 1 - t) + rib(j, t) + foot);
    },
    // the beds
    thick = [h / 6, h / 13, 2.7][detail],
    ys: { y: number; bed: number; seam: boolean }[] = [];
  for (let y = -DEEP, b = 0; y < h - 0.3 * thick; b++) {
    const top = Math.min(h, y < 0 ? 0 : y < 2.4 && detail ? 2.4 : y < 5 ? 5 : y + thick * r_(R, 0.7, 1.35));
    ys.push({ y, bed: b, seam: false });
    if (detail === 2 && y > 5 && top - y > 1.6) ys.push({ y: lerp(y, top, 0.5), bed: b, seam: false });
    if (detail && top > 5 && top < h - 1) ys.push({ y: top - (detail === 2 ? 0.24 : 0.4), bed: b, seam: true });
    y = top;
  }
  ys.push({ y: h, bed: 99, seam: false });
  const ring = (e: { y: number; bed: number; seam: boolean }): V3[] =>
      az.map(({ a }, k) => {
        const q = axis(e.y),
          w = wide(e.y, k) * (1 + (detail === 2 ? 0.05 * (h1(k * 3.7 + e.bed * 5.1 + ph) - 0.5) + (e.seam ? -0.012 : 0) : 0));
        return [q[0] + Math.cos(a) * w, e.y + (e.y > 6 && detail === 2 ? 0.5 * (h1(k * 1.9 + e.bed) - 0.5) : 0), q[2] + Math.sin(a) * w];
      }),
    rings = ys.map(ring);
  for (let j = 0; j + 1 < ys.length; j++) {
    const own = ys[j].seam ? cs[0] : cs[1 + Math.floor(3.99 * h1(ys[j].bed * 3.3 + ph))],
      mid = axis((ys[j].y + ys[j + 1].y) / 2);
    for (let k = 0; k < N; k++) {
      const q = (k + 1) % N,
        gully = Math.min(1, 2 * Math.min(az[k].t + 0.5 * (n / N), 1 - az[k].t - 0.5 * (n / N))),
        // (the flint is a broken line)
        broken = ys[j].seam && h1(k * 2.3 + ys[j].bed * 1.7) < 0.4 ? cs[2] : own,
        ps = [rings[j][k], rings[j + 1][k], rings[j + 1][q], rings[j][q]],
        out: V3 = [(ps[0][0] + ps[2][0]) / 2 - mid[0], 0, (ps[0][2] + ps[2][2]) / 2 - mid[2]];
      facet(m, ps, out, (p) => tone(skin(p, broken, 0), 0.97 + 0.05 * h1(k * 3.1 + ys[j].bed * 7.3)), 0.95 - 0.35 * gully, 0.25);
    }
  }
  const last = rings[rings.length - 1],
    peak = along(mul(last.reduce(add), 1 / N), UP, turf ? 0.05 * r : 0.12 * r);
  for (let k = 0; k < N; k++) facet(m, [last[k], last[(k + 1) % N], peak], UP, (p) => skin([p[0], h, p[2]], cs[3], 1), 1, 0.3);
}

/** Needles: each is one, or a few grown together. Where one stands (x, z), how high, how thick, how much thinner at its top, how far it leans; shares of the height. */
const NEEDLES: number[][][] = [
  [[0, 0, 1, 0.22, 0.8, 0.02], [-0.2, 0.05, 0.55, 0.13, 0.5, 0.02]], // broad, turf on its top
  [[0, 0, 1, 0.14, 0.32, 0.05], [0.14, 0.03, 0.38, 0.1, 0.5, 0.02]], // a needle, and what is left of another at its foot
  [[-0.17, 0, 1, 0.14, 0.42, 0.05], [0.2, 0.04, 0.68, 0.12, 0.42, 0.04]], // two that were one
  [[-0.24, 0.02, 0.6, 0.12, 0.5, 0.02], [-0.03, 0, 1, 0.17, 0.5, 0.02], [0.2, 0.02, 0.8, 0.14, 0.5, 0.02]], // a fin, seen thin from its end
  [[0, 0, 1, 0.46, 0.9, 0.01], [0.5, 0.1, 0.62, 0.2, 0.6, 0.02]], // low and broad
  [[-0.06, 0, 1, 0.14, 0.34, 0.03], [0.11, 0.03, 0.8, 0.11, 0.36, 0.05]], // split from its top down
];
const seastack: Model = (seed, P) => {
  const detail = detailOf(P),
    habit = habitOf(seed),
    R = rng(Math.floor(seed) * 3907 + 53),
    H = tall(P, R, ...([[38, 48], [44, 60], [36, 50], [34, 46], [20, 26], [42, 56]][habit] as [number, number])),
    cs = stoneOf(P.tint),
    m = new Mesh("solid"),
    turn = R() * 0.6 - 0.3;
  NEEDLES[habit].forEach(([x, z, k, r, slim, lean], i) => {
    const h = H * k,
      ph = seed * 2.3 + i * 1.9 + 0.4,
      own = rng(Math.floor(seed) * 911 + i * 37 + 5);
    needle(m, detail, own, [H * (x * Math.cos(turn) + z * Math.sin(turn)), 0, H * (z * Math.cos(turn) - x * Math.sin(turn))], h, H * r, slim, ph * 2, lean * H, seaworn(h, ph, slim > 0.65 ? h * 0.97 : 1e9, tone(cs[0], 0.95)), cs, ph);
  });
  const foot = H * (habit === 4 ? 0.5 : habit === 3 ? 0.36 : 0.27);
  fallen(m, detail, R, 13, (i) => mul(azel(i * 2.39996 + seed, 0), foot * r_(R, 0.75, 1.15)), H * 0.03 + 0.6, cs);
  return m.done();
};

/** Arches: how long over their height, how thick, their openings. The end at -x goes into the wall; the other stands in the sea. `free: 1`: it stands in the water by itself, a piece of coast the sea has left,
 * worn at both ends: so it is seen from the rim, where one that is set into a headland is hidden by it. */
const ARCHES = [
  { W: 1.75, deep: 0.2, open: [[0.1, 0.25, -0.2, 0.62, 2.1]] }, // wide and round
  { W: 1.5, deep: 0.17, open: [[0.14, 0.2, -0.2, 0.72, 2.5]] }, // a high gate
  { W: 2.2, deep: 0.18, open: [[-0.05, 0.17, -0.2, 0.6, 2.2], [0.3, 0.09, -0.2, 0.36, 2]] }, // a great one and a small one
  { W: 1.9, deep: 0.24, open: [[0.1, 0.26, -0.2, 0.5, 2.6]] }, // low, a roof of turf over it
  { W: 1.6, deep: 0.16, open: [[0.13, 0.24, -0.2, 0.76, 2.2]] }, // nearly through: thin over the water
  { W: 1.7, deep: 0.21, open: [[0.06, 0.22, -0.2, 0.66, 2.8]] },
];
const seaarch: Model = (seed, P) => {
  const detail = detailOf(P),
    habit = habitOf(seed),
    R = rng(Math.floor(seed) * 2789 + 71),
    free = Number(P.free ?? 0) > 0,
    H = tall(P, R, ...((free ? [42, 50] : [32, 42]) as [number, number])),
    cs = stoneOf(P.tint),
    m = new Mesh("solid"),
    ph = seed * 2.1 + 1,
    { W: long, deep, open } = ARCHES[habit],
    W = long * H;
  wornwall(m, detail, R, {
    H,
    W,
    deep: deep * H,
    open,
    cs,
    ph,
    // steep at the sea's end, worn back over its foot, broken away at its shoulder; the other end stays whole
    end: (y, s) => {
      const t = clamp(y / H);
      if (s < 0 && free) return -W * (0.46 - 0.07 * t - 0.12 * smooth(0.35, 1, t) + 0.014 * Math.sin(t * 9 + ph * 1.7)) - 0.06 * H * Math.exp(-Math.max(0, y) / (0.05 * H));
      return s < 0 ? -W * 0.5 : W * (0.5 - 0.05 * t - 0.09 * smooth(0.55, 1, t) + 0.012 * Math.sin(t * 11 + ph)) + 0.05 * H * Math.exp(-Math.max(0, y) / (0.05 * H));
    },
    skin: seaworn(H, ph, H * 0.93, tone(cs[0], 0.95)),
  });
  // no headland has a level top: it goes up and down, and the beds under it with it
  for (let i = 0; i < m.pos.length; i += 3) {
    const u = m.pos[i] / H;
    m.pos[i + 1] += H * (0.045 * Math.sin(u * 2.7 + ph) + 0.022 * Math.sin(u * 7.3 + ph * 2) - 0.07 * smooth(0.3, 0.9, u) - (free ? 0.09 * smooth(0.25, 0.8, -u) : 0)) * smooth(0.5, 1, m.pos[i + 1] / H);
  }
  const sea = open[open.length - 1];
  fallen(m, detail, R, 16, (i) => (i % 3 ? [W * (0.42 + 0.14 * R()), 0, H * deep * r_(R, -1.5, 1.5)] : [W * (sea[0] + sea[1] * r_(R, -0.9, 0.9)), 0, H * deep * (i % 2 ? 1 : -1) * r_(R, 0.8, 1.5)]), H * 0.05, cs);
  return m.done();
};

export const COAST_BUDGET: Record<string, number[]> = { seastack: [720, 3400, 9000], seaarch: [420, 1400, 8000] };
export const COAST: Record<string, Model> = { seastack, seaarch };
