// What stands on the blue ice: an arch that melting has worn through a berg, a ship the ice has caught.
// (The ice has its colours bluer and duller than it shows them: the light on it is warm, and deepens every blue.)
import { Mesh, add, along, clamp, dot, hex, mix, mul, norm, rng, smooth, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import { colours, detailOf, h1, habitOf, r_, tall } from "./painted-kit";
import { frame } from "./painted-rocks";
import { carve, crate, chips, cups, drift, egg, join, meet, wedge, type Field, type Skin } from "./painted-sculpt";
import type { Model } from "./types";

const ICE = colours("#5c8db8", "#82adcd", "#a4c5da", "#bfd7e4", "#d5e5ed"),
  /** Where the light comes through. */
  THIN = hex("#d3f2ee"),
  SNOW = hex("#e6ebef");

/** Ice as it shows: snow where it lies level, pale and clear where it is thin, bluest low down and in its hollows, in the layers it fell in. */
const icy = (H: number, ph: number, detail: number): Skin => {
  const layer = norm([0.16, 1, 0.1]),
    clear = (thick: number) => 1 - smooth(0.08 * H, 0.42 * H, thick);
  return {
    through: 0.45 * H,
    soft: [0.6, 0.8, 0.85][detail],
    play: 0.03,
    shut: 0.16 * H,
    look: (p, n, thick, open) => {
      const y = p[1] / H,
        s = dot(layer, p) / H,
        year = 0.6 * drift([0, s * 17 + 0.5 * drift(mul(p, 3 / H), 3), ph], 4) + 0.5 * drift([0, s * 41, ph], 6),
        c = ramp(ICE, clamp(0.3 + 0.42 * smooth(0, 0.95, y) + 0.34 * year - 0.4 * (1 - open) + 0.14 * drift(mul(p, 6 / H), 5) - 0.12 * (1 - smooth(0, 0.14, y))));
      return mix(mix(c, THIN, 0.85 * clear(thick) * (0.4 + 0.6 * open)), SNOW, smooth(0.42, 0.66, n[1] + 0.14 * drift(mul(p, 1.3), 9)));
    },
    // (what lets the light through is as bright from the side that the sun is not on)
    lean: (_p, n, thick) => norm(add(n, [0, 1.3 * clear(thick), 0])),
  };
};

/** Blocks a berg is made of: middle, half sizes, turned, tipped by and toward; and what has been worn through it: middle, half the width, foot, top, how square its shoulders. Shares of its height. */
const ARCHES: { h: [number, number]; blocks: number[][]; holes: number[][]; cuts: number[][] }[] = [
  // a broad one, one leg stout and one slim
  { h: [9, 11], blocks: [[-0.56, 0.42, 0, 0.3, 0.6, 0.27, 0.1, 0.05, 3], [0.1, 0.72, 0, 0.6, 0.17, 0.12, -0.05, 0.1, 3.1], [0.58, 0.36, 0.02, 0.15, 0.5, 0.19, 0.15, 0.08, 0.1], [-0.72, 0.62, 0.05, 0.1, 0.42, 0.13, 0.6, 0.1, 2.6]], holes: [[0.13, 0.32, -0.3, 0.7, 2.3]], cuts: [[0.9, 0.55, 0.1, 0.78], [-0.5, 0.9, 0.35, 0.98]] },
  // a gate, tall and narrow
  { h: [12, 15], blocks: [[-0.27, 0.44, 0, 0.14, 0.58, 0.17, 0.2, 0.06, 0.1], [0.26, 0.4, 0.02, 0.13, 0.5, 0.18, -0.1, 0.07, 3.1], [0, 0.87, 0, 0.36, 0.12, 0.11, 0, 0.12, 3.1]], holes: [[-0.01, 0.17, -0.3, 0.77, 2.4]], cuts: [[-0.75, 0.9, 0.1, 1.06], [0.8, 0.75, -0.2, 0.86]] },
  // one that comes down from a tower to the ground in a long slope
  { h: [10, 13], blocks: [[-0.52, 0.45, 0, 0.2, 0.58, 0.22, 0.3, 0.04, 3], [0.1, 0.52, 0, 0.74, 0.12, 0.12, -0.05, 0.6, 0], [0.76, 0.08, 0.02, 0.2, 0.2, 0.2, 0.4, 0.2, 1]], holes: [[0.05, 0.35, -0.3, 0.48, 2]], cuts: [[-0.6, 0.95, 0.1, 1.0], [0.3, 0.9, 0.3, 0.92]] },
  // two openings, a great one and a small
  { h: [9, 12], blocks: [[-0.7, 0.34, 0, 0.16, 0.46, 0.2, 0.2, 0.05, 3], [-0.1, 0.5, 0.02, 0.17, 0.52, 0.22, -0.2, 0.04, 1], [0.62, 0.42, 0, 0.14, 0.56, 0.18, 0.1, 0.06, 0], [0.28, 0.78, 0, 0.4, 0.12, 0.1, 0.03, 0.08, 3.1], [-0.42, 0.55, 0, 0.34, 0.13, 0.12, 0.03, 0.34, 3.1]], holes: [[0.26, 0.23, -0.3, 0.72, 2.4], [-0.41, 0.15, -0.3, 0.45, 2.1]], cuts: [[-0.6, 0.9, 0.1, 0.94], [0.75, 0.85, 0.1, 1.02]] },
  // a low thick berg with a round eye in it
  { h: [8, 9.5], blocks: [[-0.42, 0.4, 0, 0.55, 0.52, 0.3, 0.1, 0.06, 3], [0.62, 0.42, 0.04, 0.34, 0.6, 0.28, -0.15, 0.1, 0], [0.1, 0.74, 0, 0.4, 0.16, 0.13, 0, 0.05, 1]], holes: [[0.08, 0.36, 0.03, 0.76, 2]], cuts: [[-0.75, 0.8, 0.05, 0.98], [0.75, 0.95, -0.1, 1.12], [0.1, 1, 0.5, 1]] },
  // a wave that has come to rest against a needle
  { h: [11, 14], blocks: [[-0.5, 0.26, 0, 0.3, 0.4, 0.22, 0.2, 0.36, 0], [-0.08, 0.7, 0, 0.5, 0.12, 0.13, 0, 0.36, 3.14], [0.4, 0.46, 0.02, 0.12, 0.62, 0.14, 0.4, 0.06, 2]], holes: [[0.02, 0.27, -0.3, 0.6, 1.9]], cuts: [[-0.85, 0.7, 0.1, 0.74], [0.9, 0.7, 0.1, 1.02]] },
];
const icearch: Model = (seed, P) => {
  const R = rng(Math.floor(seed) * 733 + 41),
    detail = detailOf(P),
    A = ARCHES[habitOf(seed)],
    H = tall(P, R, ...A.h),
    ph = R() * 9,
    s = Math.floor(R() * 900),
    boxes = A.blocks.map(([x, y, z, a, b, c, yaw, dip, way]) => ({ c: mul([x, y, z], H), r: mul([a, b, c], H), f: frame(yaw + r_(R, -0.08, 0.08), dip, way) })),
    cuts = A.cuts.map(([x, y, z, d]) => ({ n: norm([x, y, z]), d: d * H * r_(R, 0.96, 1.03) })),
    lean = r_(R, -0.25, 0.25),
    legs = A.blocks.filter(([, y, , , b]) => y - b < 0.05),
    heaps = legs.map(([x, , z, a, , c]) => ({ c: mul([x + r_(R, -0.4, 0.4) * a, -0.07, z + r_(R, -0.3, 0.3) * c], H), r: mul([a * r_(R, 1.35, 1.6), r_(R, 0.13, 0.19), c * r_(R, 1.4, 1.75)], H) })),
    fallen = Array.from({ length: 5 }, (_, i) => {
      const [x, , z, a, , c] = legs[i % legs.length],
        w = R() * TAU,
        q = r_(R, 0.035, 0.085);
      return { c: mul([x + Math.cos(w) * a * r_(R, 1.2, 1.7), 0.35 * q, z + Math.sin(w) * c * r_(R, 1.4, 2)], H), r: mul([q * r_(R, 0.9, 1.5), q * r_(R, 0.6, 1), q], H), f: frame(R() * 3, r_(R, 0.1, 0.5), R() * TAU) };
    }),
    /** How far a place is from the edge of an opening: more than 0 inside it. It goes through a little aslant, wider at its mouths. */
    hollow = (p: V3) =>
      Math.max(
        ...A.holes.map(([c, w, y0, y1, k]) => {
          const x = (p[0] - lean * p[2]) / H - c,
            wide = 1 + 1.1 * (p[2] / H) ** 2,
            mid = Math.max(y0, 0) === 0 ? 0 : (y0 + y1) / 2,
            u = Math.abs(x) / (w * wide),
            v = p[1] / H > mid ? (p[1] / H - mid) / (y1 * (0.96 + 0.04 * wide) - mid) : mid > 0 ? (mid - p[1] / H) / (mid - y0) : 0;
          return (1 - (u ** k + v ** k) ** (1 / k)) * Math.min(w, y1 - mid) * H;
        }),
      ),
    /** Its blocks, its cuts and its openings. */
    body: Field = (p) => {
      let d = 99;
      for (const b of boxes) d = join(d, crate(p, b.c, b.r, b.f, 0.05 * H), 0.07 * H);
      for (const c of cuts) d = wedge(d, dot(p, c.n) - c.d, 0.02 * H);
      return wedge(d, hollow(p), 0.05 * H);
    },
    field: Field = (p) => {
      let d = body(p);
      // (what is far from its skin need not be known so well)
      if (Math.abs(d) > 0.16 * H && p[1] > 0.16 * H) return d;
      // it broke in flat faces; then the melting, in hollows; its harder layers stand out a little
      const q = mul(p, 1 / H);
      d += H * ((0.075 - 0.035 * smooth(0.55, 0.8, q[1])) * chips([q[0] * 3.1, q[1] * 2.3, q[2] * 3.1], s) + (detail ? 0.026 * chips([q[0] * 5.6, q[1] * 4.2, q[2] * 5.6], s + 9) + 0.01 * (cups([q[0] * 11, q[1] * 9, q[2] * 11], s) - 0.2) : 0.003) - [0.014, 0.004, 0][detail] + 0.012 * drift([0, q[1] * 21 + drift(mul(q, 3), s + 4), ph], s));
      // snow blown against its feet, and what has come down
      for (const e of heaps) d = join(d, egg(p, e.c, e.r), 0.05 * H);
      for (const b of fallen) d = Math.min(d, crate(p, b.c, b.r, b.f, 0.02 * H));
      return d;
    },
    m = new Mesh("solid"),
    skin = { ...icy(H, ph, detail), rough: body },
    reach = Math.max(...A.blocks.map(([x, , , a, b]) => Math.abs(x) + Math.max(a * 2.1, Math.hypot(a, 0.35 * b)))) * H + 0.6,
    deep = Math.max(...A.blocks.map(([, , z, a, , c]) => Math.abs(z) + Math.max(c * 2.2, Math.hypot(0.35 * a, c)))) * H + 0.6,
    lo: V3 = [-reach, -0.7, -deep],
    hi: V3 = [reach, H * 1.12, deep];
  carve(m, field, lo, hi, ICE_BUDGET.icearch[detail] - [30, 160, 900][detail], skin);
  // icicles under the span, longest where it drips most
  const n = [5, 18, 60][detail];
  for (let i = 0; i < n; i++) {
    const [c, w, , y1] = A.holes[i % 3 === 2 ? A.holes.length - 1 : 0],
      e = (k: number) => h1(i * 3.7 + k * 1.9 + ph),
      z = (e(1) - 0.5) * 0.3 * H,
      from: V3 = [(c + w * 1.5 * (e(2) - 0.5)) * H + lean * z, 0.5 * y1 * H, z],
      top = meet(field, from, [0, 1, 0], y1 * H);
    if (!top || field(from) < 0) continue;
    const long = H * (0.02 + 0.2 * e(3) ** 4) * [1.6, 1.2, 1][detail],
      r = 0.012 * H * (0.4 + 0.8 * e(3)) * [1.7, 1.2, 1][detail],
      k = [3, 3, 5][detail],
      foot = add(top, [0, -long, 0]),
      base = Array.from({ length: k }, (_, j) => azel((j / k) * TAU + e(5), 0)),
      a = base.map((d) => m.v(add(top, add(mul(d, r), [0, 0.12, 0])), mix(ICE[3], THIN, 0.5), norm([d[0], 0.5, d[2]]), 0, 0.8)),
      b = base.map((d) => m.v(add(mix(top, foot, 0.45), mul(d, r * 0.62)), THIN, norm([d[0], 0.6, d[2]]), 0, 0.95)),
      t = m.v(foot, hex("#e6f3f4"), [0, 1, 0], 0, 1);
    for (let j = 0; j < k; j++) {
      const q = (j + 1) % k;
      if (detail > 1) m.quad(a[j], a[q], b[q], b[j]), m.tri(b[j], b[q], t);
      else m.tri(a[j], a[q], t);
    }
  }
  return m.done();
};

export const ICE_BUDGET: Record<string, number[]> = { icearch: [620, 2600, 13000] };
export const ICE_THINGS: Record<string, Model> = { icearch };
