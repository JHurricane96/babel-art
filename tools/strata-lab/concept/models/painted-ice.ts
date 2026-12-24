// What stands on the blue ice: an arch that melting has worn through a berg, spires, a fall frozen as it came over an edge.
// (The ice has its colours bluer and duller than it shows them: the light on it is warm, and deepens every blue.)
import { Mesh, add, clamp, cross, dot, hex, len, lerp, mix, mul, norm, rng, smooth, tone, type V3 } from "./mesh";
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

/** One icicle, from the place it hangs at. */
function icicle(m: Mesh, top: V3, long: number, r: number, detail: number, turn: number) {
  const k = [3, 3, 5][detail],
    foot = add(top, [0, -long, 0]),
    base = Array.from({ length: k }, (_, j) => azel((j / k) * TAU + turn, 0)),
    a = base.map((d) => m.v(add(top, add(mul(d, r), [0, 0.12, 0])), mix(ICE[3], THIN, 0.5), norm([d[0], 0.5, d[2]]), 0, 0.8)),
    b = base.map((d) => m.v(add(mix(top, foot, 0.45), mul(d, r * 0.62)), THIN, norm([d[0], 0.6, d[2]]), 0, 0.95)),
    t = m.v(foot, hex("#e6f3f4"), [0, 1, 0], 0, 1);
  for (let j = 0; j < k; j++) {
    const q = (j + 1) % k;
    if (detail > 1) m.quad(a[j], a[q], b[q], b[j]), m.tri(b[j], b[q], t);
    else m.tri(a[j], a[q], t);
  }
}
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
      d += H * ((0.075 - 0.035 * smooth(0.55, 0.8, q[1])) * chips([q[0] * 3.1, q[1] * 2.3, q[2] * 3.1], s) + (detail ? 0.011 * chips([q[0] * 4.4, q[1] * 3.2, q[2] * 4.4], s + 9) + 0.004 * (cups([q[0] * 9, q[1] * 6, q[2] * 9], s) - 0.2) : 0.003) - [0.014, 0.004, 0][detail] + 0.007 * drift([0, q[1] * 17 + drift(mul(q, 3), s + 4), ph], s));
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
    if (top && field(from) > 0) icicle(m, top, H * (0.02 + 0.2 * e(3) ** 4) * [1.6, 1.2, 1][detail], 0.012 * H * (0.4 + 0.8 * e(3)) * [1.7, 1.2, 1][detail], detail, e(5));
  }
  return m.done();
};

// ------------------------------------------------------------ spires

const CLEAR = hex("#69b4dc"),
  WHITE = hex("#eef2f3");
/** One spire: its foot along x and z, its height, how far its tip leans over (x, z), how thick; all in shares of the tallest. `flat`: how thin it is the other way. */
type Spire = [number, number, number, number, number, number, number?];
const SPIRES: { h: [number, number]; of: Spire[]; low: [number, number, number]; fallen?: boolean }[] = [
  // all leaning one way, as the sun has left them
  { h: [8, 10], of: [[0, 0, 1, 0.3, 0.06, 0.125, 0.6], [-0.34, 0.12, 0.76, 0.24, 0.04, 0.1, 0.55], [0.33, -0.1, 0.62, 0.2, 0.05, 0.09, 0.6], [0.12, 0.3, 0.46, 0.16, 0.03, 0.08, 0.6], [-0.18, -0.26, 0.55, 0.18, 0.04, 0.085, 0.55], [0.6, 0.14, 0.36, 0.13, 0.02, 0.07, 0.6], [-0.66, -0.04, 0.4, 0.13, 0.03, 0.075, 0.6]], low: [9, 0.85, 0.3] },
  // one, and what stands about its foot
  { h: [11, 13], of: [[0, 0, 1, 0.09, -0.03, 0.12, 0.8], [-0.15, 0.06, 0.5, -0.07, 0.03, 0.08], [0.17, 0.04, 0.38, 0.1, 0.02, 0.075], [0.03, -0.16, 0.42, 0.02, -0.08, 0.07]], low: [12, 0.42, -0.5] },
  // a crown, open in the middle
  { h: [6.5, 8.5], of: Array.from({ length: 8 }, (_, i): Spire => { const a = i * 0.785 + 0.3 * h1(i), y = [1, 0.62, 0.85, 0.5, 0.9, 0.42, 0.72, 0.55][i]; return [Math.cos(a) * 0.4, Math.sin(a) * 0.36, y, Math.cos(a) * 0.3 * y, Math.sin(a) * 0.28 * y, 0.07 + 0.045 * y, 0.65]; }), low: [7, 0.8, -0.4] },
  // blades in a row
  { h: [8.5, 11], of: [[-0.72, 0.02, 0.34, -0.1, 0, 0.1, 0.4], [-0.46, -0.03, 0.62, -0.07, 0.04, 0.13, 0.36], [-0.14, 0.03, 1, 0.05, -0.04, 0.17, 0.34], [0.2, -0.02, 0.8, 0.12, 0.05, 0.15, 0.36], [0.5, 0.04, 0.5, 0.06, -0.05, 0.11, 0.4], [0.75, 0, 0.27, 0.1, 0.02, 0.08, 0.5]], low: [8, 0.95, 0.2] },
  // two that lean over one another
  { h: [9, 11], of: [[-0.4, 0.05, 1, 0.5, -0.05, 0.13, 0.7], [0.42, -0.06, 0.86, -0.44, 0.05, 0.12, 0.7], [-0.6, -0.1, 0.4, -0.1, -0.03, 0.08], [0.64, 0.08, 0.48, 0.12, 0.05, 0.085], [0.02, -0.3, 0.32, -0.03, -0.08, 0.075]], low: [8, 0.85, -0.3] },
  // the greatest has broken, and its top lies by it
  { h: [6, 7.5], of: [[-0.1, 0, 1.75, 0.2, 0.05, 0.24, 0.8], [-0.62, 0.1, 0.72, -0.12, 0.02, 0.12, 0.7], [-0.42, -0.34, 0.5, -0.06, -0.1, 0.1], [0.22, -0.38, 0.62, 0.08, -0.1, 0.11, 0.7]], low: [8, 0.95, -0.2], fallen: true },
];
/** One spire, in flat faces: from `a` along `d` (m), `r` thick at its foot, `flat` as thin the other way; broken off at `end` of its length. */
function spire(m: Mesh, a: V3, d: V3, r: number, flat: number, turn: number, id: number, detail: number, end = 1) {
  const l = len(d),
    ax = mul(d, 1 / l),
    e = (k: number) => h1(id * 3.7 + k * 1.31),
    corners = [4, 5, 6][detail] + (detail && e(1) > 0.5 ? 1 : 0),
    // (near by each side has a second face, or a flute)
    n = corners * (detail > 1 ? 2 : 1),
    u = norm(cross(ax, Math.abs(ax[1]) > 0.95 ? [Math.sin(turn), 0, Math.cos(turn)] : [0, 1, 0])),
    w = cross(u, ax),
    spin = Math.abs(ax[1]) > 0.95 ? 0 : turn,
    rows = [3, 7, 12][detail],
    /** Where a place on it is: which corner, how far up. */
    at = (j: number, i: number): { p: V3; t: number } => {
      const q = j / (n / corners),
        c = Math.floor(q),
        t0 = (i / rows) * end,
        // (its breaks do not go round it level)
        t = clamp(i === rows ? end + (end < 1 ? (end < 0.8 ? 0.16 : 0.02) * Math.sin((j / n) * TAU + e(2) * 6) : 0) : t0 + (i ? (0.7 / rows) * (h1(id + c * 5 + i * 3) - 0.5) : 0)),
        th = ((c + 0.35 * (h1(id * 2 + (c % corners) * 7) - 0.5)) / corners) * TAU,
        next = ((c + 1 + 0.35 * (h1(id * 2 + ((c + 1) % corners) * 7) - 0.5)) / corners) * TAU,
        own = (k: number, x: number) => {
          // (a slab has come away here and there, and left a shoulder)
          const q = k % corners,
            slab = 0.34 * h1(id * 1.7 + q * 5) * smooth(-0.035, 0.035, x - 0.22 - 0.5 * h1(id * 2.3 + q * 9)) + 0.2 * h1(id * 4.1 + q * 3) * smooth(-0.03, 0.03, x - 0.62 - 0.2 * h1(id + q * 7)),
            g = r * ((1 - x) ** 0.7 * (1 - slab) + 0.22 * (1 - x) ** 9) * (0.86 + 0.28 * h1(id + (k % corners) * 11)) * (1 + 0.16 * (h1(id * 5 + (k % corners) * 3 + i * 7) - 0.5) * Math.min(1, detail)),
            f = k === c ? th : next;
          return [Math.cos(f + spin) * g, Math.sin(f + spin) * g * flat];
        },
        A = own(c, t),
        B = own(c + 1, t),
        m0 = q - c,
        g = m0 ? 1 - 0.16 * h1(id + c * 13) - 0.1 * h1(id + c * 5 + i * 11) : 1,
        x = (A[0] + (B[0] - A[0]) * m0) * g,
        y = (A[1] + (B[1] - A[1]) * m0) * g;
      return { p: add(add(a, mul(ax, t * l)), add(mul(u, x), mul(w, y))), t };
    },
    face = (ps: { p: V3; t: number }[], k: number, out: V3) => {
      let q = cross(add(ps[1].p, mul(ps[0].p, -1)), add(ps[2].p, mul(ps[0].p, -1)));
      if (len(q) < 1e-9) q = out;
      q = norm(dot(q, out) < 0 ? mul(q, -1) : q);
      const line = 0.5 + 0.34 * (h1(id + k * 9) - 0.5),
        // (the light that goes into it comes out on every side)
        glow = (t: number): V3 => norm(add(q, [0, 0.45 + 0.5 * t, 0])),
        ids = ps.map(({ p, t }) => {
          const c = mix(ramp(ICE, clamp(0.05 + 1.1 * t + 0.3 * (h1(id + k * 5) - 0.5))), CLEAR, 0.75 * (1 - smooth(0.05, 0.6, t)));
          return m.v(p, tone(mix(c, WHITE, 0.95 * smooth(line - 0.2, line + 0.26, t + 0.2 * q[1])), 0.97 + 0.07 * h1(id * 3 + k * 7 + Math.floor(t * 5))), glow(t), 0, 0.62 + 0.38 * smooth(0, 0.35, t));
        });
      for (let i = 1; i + 1 < ids.length; i++) m.tri(ids[0], ids[i], ids[i + 1]);
    };
  for (let j = 0; j < n; j++) {
    const mid = ((j + 0.5) / n) * TAU,
      out = add(mul(u, Math.cos(mid + spin)), mul(w, Math.sin(mid + spin)));
    // (its foot goes under the snow)
    const f0 = at(j, 0),
      f1 = at((j + 1) % n, 0),
      under = (q: { p: V3; t: number }) => ({ p: add(q.p, mul(ax, -0.7 / Math.max(0.35, ax[1]))), t: 0 });
    if (ax[1] > 0.3) face([under(f0), under(f1), f1, f0], j, out);
    for (let i = 0; i < rows; i++) face(i + 1 === rows && end === 1 ? [at(j, i), at((j + 1) % n, i), at(j, rows)] : [at(j, i), at((j + 1) % n, i), at((j + 1) % n, i + 1), at(j, i + 1)], j, out);
  }
  if (end < 1) {
    const rim = Array.from({ length: n }, (_, j) => ({ ...at(j, rows), t: end > 0.8 ? 0.8 : 0.05 }));
    face(rim, 40, ax);
  }
  if (ax[1] <= 0.3) face(Array.from({ length: n }, (_, j) => ({ ...at(j, 0), t: 0.1 })), 41, mul(ax, -1));
}
const icespires: Model = (seed, P) => {
  const R = rng(Math.floor(seed) * 677 + 19),
    detail = detailOf(P),
    habit = habitOf(seed),
    A = SPIRES[habit],
    H = tall(P, R, ...A.h),
    m = new Mesh("solid"),
    [n, wide, out] = A.low;
  A.of.forEach(([x, z, y, dx, dz, r, flat], i) => spire(m, mul([x + r_(R, -0.02, 0.02), 0, z], H), mul([dx + r_(R, -0.03, 0.03), y, dz + r_(R, -0.03, 0.03)], H), r * H, flat ?? 0.85, habit === 3 ? 0.15 * (R() - 0.5) : 0.6 * (R() - 0.5), Math.floor(seed) * 17 + i, detail, A.fallen && !i ? 0.44 : y > 0.3 ? 0.95 + 0.03 * R() : 1));
  if (A.fallen) spire(m, mul([0.28, 0.07, 0.3], H), mul([0.78, -0.045, 0.2], H), 0.15 * H, 0.8, 0.4, Math.floor(seed) * 17 + 90, detail);
  // knee high, about them: leaning as the great ones do, all together or away from the middle
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + r_(R, -0.3, 0.3),
      d = wide * r_(R, 0.6, 1.1),
      y = r_(R, 0.06, 0.22);
    if (detail || i % 2) spire(m, mul([Math.cos(a) * d, 0, Math.sin(a) * d * 0.62], H), mul(out > 0 ? [out * y, y, 0.05 * y] : [-out * y * Math.cos(a), y, -out * y * Math.sin(a)], H), (0.02 + 0.17 * y) * H * (detail ? 1 : 1.25), 0.75, R() * 3, Math.floor(seed) * 17 + 30 + i, Math.max(0, detail - (y < 0.13 ? 1 : 0)));
    else R();
  }
  return m.done();
};

// ------------------------------------------------------------ a frozen fall

/** Falls hang from the front edge of a wall of ice, all in shares of its height: the wall's blocks (middle, half sizes); each strand: where along, from how high, down to where, how thick at top and foot, how far out it hangs (top, foot). */
const FALLS: { h: [number, number]; wide: number; wall: number[][]; of: number[][]; teeth: number }[] = [
  // a broad curtain
  { h: [8, 10], wide: 0.72, wall: [[0, 0.4, -0.2, 0.72, 0.58, 0.18]], of: [[-0.5, 0.96, 0, 0.07, 0.11, 0, 0.09], [-0.34, 0.97, 0, 0.09, 0.08, 0.01, 0.06], [-0.17, 0.98, 0, 0.1, 0.13, 0.02, 0.1], [0.02, 0.98, 0, 0.12, 0.15, 0.03, 0.12], [0.2, 0.98, 0, 0.09, 0.09, 0.01, 0.07], [0.36, 0.97, 0, 0.08, 0.12, 0.01, 0.09], [0.53, 0.95, 0.3, 0.06, 0.03, 0, 0.04]], teeth: 1 },
  // one pillar, clear of the wall
  { h: [10, 12], wide: 0.46, wall: [[0, 0.36, -0.28, 0.44, 0.52, 0.14], [0.02, 0.87, -0.14, 0.46, 0.11, 0.28]], of: [[0.02, 0.93, 0, 0.1, 0.16, 0.1, 0.1], [-0.05, 0.92, 0.12, 0.06, 0.05, 0.09, 0.08], [0.1, 0.92, 0.36, 0.05, 0.02, 0.1, 0.1], [-0.2, 0.86, 0.58, 0.05, 0.012, 0.08, 0.08], [0.27, 0.86, 0.5, 0.05, 0.012, 0.08, 0.08], [-0.32, 0.86, 0.68, 0.04, 0.01, 0.07, 0.07]], teeth: 1 },
  // in two steps
  { h: [9, 11.5], wide: 0.6, wall: [[0.05, 0.46, -0.32, 0.56, 0.52, 0.16], [-0.03, 0.18, -0.06, 0.62, 0.3, 0.16]], of: [[-0.24, 0.96, 0.44, 0.07, 0.09, -0.15, -0.08], [-0.08, 0.97, 0.44, 0.1, 0.13, -0.14, -0.05], [0.1, 0.97, 0.44, 0.08, 0.1, -0.15, -0.08], [0.27, 0.95, 0.6, 0.05, 0.02, -0.15, -0.13], [-0.4, 0.47, 0, 0.06, 0.09, 0.1, 0.15], [-0.22, 0.47, 0, 0.09, 0.12, 0.11, 0.18], [0, 0.48, 0, 0.1, 0.11, 0.12, 0.19], [0.2, 0.47, 0, 0.08, 0.13, 0.11, 0.17], [0.4, 0.46, 0.14, 0.05, 0.02, 0.1, 0.11]], teeth: 0.6 },
  // it does not reach the ground, but for one strand
  { h: [9, 11], wide: 0.74, wall: [[0, 0.34, -0.3, 0.7, 0.5, 0.12], [0, 0.88, -0.16, 0.74, 0.1, 0.27]], of: [[-0.58, 0.88, 0.62, 0.06, 0.012, 0.08, 0.08], [-0.44, 0.9, 0.42, 0.075, 0.014, 0.09, 0.09], [-0.3, 0.9, 0.55, 0.07, 0.013, 0.09, 0.09], [-0.16, 0.92, 0.26, 0.085, 0.016, 0.1, 0.1], [0, 0.92, 0, 0.1, 0.07, 0.1, 0.1], [0.15, 0.92, 0.34, 0.08, 0.015, 0.1, 0.1], [0.3, 0.9, 0.5, 0.07, 0.013, 0.09, 0.09], [0.44, 0.9, 0.3, 0.075, 0.015, 0.09, 0.09], [0.59, 0.88, 0.6, 0.06, 0.012, 0.08, 0.08], [0, 0, -0.1, 0.17, 0.2, 0.1, 0.1]], teeth: 1.6 },
  // the pipes of an organ
  { h: [8, 10], wide: 0.86, wall: [[-0.2, 0.42, -0.19, 0.62, 0.58, 0.17], [0.55, 0.34, -0.18, 0.32, 0.5, 0.17]], of: Array.from({ length: 13 }, (_, i) => { const x = -0.76 + i * 0.125 + 0.03 * h1(i), y = x > 0.36 ? 0.82 : 0.98, r = 0.05 + 0.03 * h1(i + 3); return [x, y, h1(i + 9) < 0.2 ? 0.25 : 0, r * 0.85, r * (h1(i + 9) < 0.2 ? 0.4 : 1.35), 0, 0.05 + 0.03 * h1(i + 5)]; }), teeth: 0.7 },
  // pillars before a hollow
  { h: [8.5, 10.5], wide: 0.76, wall: [[0, 0.4, -0.36, 0.72, 0.56, 0.08], [0, 0.9, -0.16, 0.76, 0.09, 0.28], [-0.68, 0.4, -0.2, 0.1, 0.52, 0.2], [0.7, 0.36, -0.2, 0.09, 0.48, 0.2]], of: [[-0.46, 0.9, 0, 0.07, 0.09, 0.08, 0.09], [-0.22, 0.92, 0, 0.09, 0.1, 0.09, 0.1], [-0.12, 0.92, 0.2, 0.05, 0.03, 0.09, 0.09], [0.1, 0.92, 0, 0.1, 0.13, 0.09, 0.11], [0.3, 0.92, 0.45, 0.06, 0.013, 0.09, 0.09], [0.44, 0.9, 0, 0.08, 0.09, 0.08, 0.1], [0.58, 0.9, 0.55, 0.05, 0.012, 0.08, 0.08]], teeth: 1.4 },
];
const FALL = colours("#5fa6c6", "#8cc6d8", "#bfe0e4", "#e0eeec", "#f4f7f3");
const icefall: Model = (seed, P) => {
  const R = rng(Math.floor(seed) * 821 + 7),
    detail = detailOf(P),
    A = FALLS[habitOf(seed)],
    H = tall(P, R, ...A.h),
    ph = R() * 9,
    s = Math.floor(R() * 900),
    walls = A.wall.map(([x, y, z, a, b, c]) => ({ c: mul([x, y, z], H), r: mul([a, b, c], H), f: frame(r_(R, -0.03, 0.03), 0.02, R() * TAU) })),
    // it goes down to both sides, one further than the other, in broken corners
    ends = [-1, 1].map((f) => { const n = norm([f, r_(R, 0.35, 1), r_(R, 0.1, 0.35)]); return { n, d: dot(n, [f * A.wide * r_(R, 0.92, 1.04), r_(R, 0.5, 0.85), 0]) * H }; }),
    crest = { n: norm([r_(R, -0.12, 0.12), 1, 0]), d: H * r_(R, 0.98, 1.01) },
    wall: Field = (p) => {
      let d = 99;
      for (const b of walls) d = join(d, crate(p, b.c, b.r, b.f, 0.05 * H), 0.05 * H);
      for (const c of [...ends, crest]) d = wedge(d, dot(p, c.n) - c.d, 0.04 * H);
      return d;
    },
    // It stands alone more often than not, so it has run down behind and over both ends as well. The wall is felt for from
    // outside, in shares of its height; a strand is as those in front, with which way is out of it, and where its foot is along.
    Q = rng(Math.floor(seed) * 577 + 41),
    feel = (from: V3, d: V3) => { const p = meet(wall, mul(from, H), d, 1.4 * H); return p && mul(p, 1 / H); },
    round = [...Array.from({ length: Math.round(A.wide * 11) }, (_, i, n = Math.round(A.wide * 11)) => [0, (lerp(-0.88, 0.88, (i + 0.5) / n) + r_(Q, -0.05, 0.05)) * A.wide]), ...[-1, 1].flatMap((f) => [0.16, 0.42, 0.7].map((z) => [f, z]))].flatMap(([end, x]) => {
      const deep = [Math.min(...A.wall.map((b) => b[2] - b[5])), Math.max(...A.wall.map((b) => b[2] + b[5]))],
        back = end ? lerp(deep[0], deep[1], x + r_(Q, -0.06, 0.06)) : 0,
        at = (y: number) => (end ? feel([end * (A.wide + 0.3), y, back], [-end, 0, 0]) : feel([x, y, -0.9], [0, 0, 1])),
        [thick, long, foot] = [r_(Q, 0.05, 0.095) * (end ? 0.85 : 1), r_(Q, 0.25, 0.75), Q() < 0.62];
      let y = 1.02,
        t: V3 | undefined;
      while (!t && y > 0.2) t = at((y -= 0.03));
      const low = foot ? 0 : y * (1 - long),
        b = at(Math.max(0.06, low + 0.04));
      return t && b && Q() < 0.86 ? [[t[0], y, low, thick, foot ? thick * r_(Q, 1.1, 1.6) : 0.014, t[2], b[2], end ? 0 : -1, b[0]]] : [];
    }),
    strands = [...A.of, ...round].flatMap(([x, y0, y1, r0, r1, z0, z1, o = 1, x1 = x]) => {
      const X = x + r_(R, -0.02, 0.02),
        over = x1 - x,
        foot = y1 <= 0,
        main = { a: mul([X, y0 - 0.05, z0 - 0.07 * o], H), b: mul([X + over + r_(R, -0.015, 0.015), foot ? -0.06 : y1, z1], H), r0: 0.7 * r0 * H, r1: r1 * H, foot };
      if (r0 < 0.045 || y0 < 0.1) return [main];
      // what ran down over it later, and froze on the way: each strand its own length, one over another like tiles
      return [main, ...Array.from({ length: 5 }, (_, j) => {
        const f = (j % 2 ? 1 : -1) * (0.35 + 0.18 * j) * r0,
          top = j < 3 ? y0 - 0.04 : lerp(y0, Math.max(0, y1), r_(R, 0.3, 0.5)),
          long = (top - Math.max(0, y1)) * r_(R, 0.35, 0.85),
          t = (y0 - top) / (y0 - Math.max(0, y1)),
          out = lerp(z0, z1, t) + o * lerp(r0, r1, t) * r_(R, 0.35, 0.7),
          mid = X + f + over * t;
        return { a: mul([mid, top, j < 3 ? z0 - 0.03 * o : out - 0.03 * o], H), b: mul([mid + (over * long) / y0 + r_(R, -0.01, 0.01), top - long, out + 0.02 * o], H), r0: r0 * r_(R, 0.4, 0.6) * H, r1: 0.012 * H, foot: false };
      })];
    }),
    fall: Field = (p) => {
      let d = 99;
      for (const q of strands) {
        // (most of them are nowhere near)
        if (p[1] > q.a[1] + 0.2 * H || p[1] < q.b[1] - 0.2 * H || p[2] > Math.max(q.a[2], q.b[2]) + 0.4 * H || p[2] < Math.min(q.a[2], q.b[2]) - 0.4 * H) continue;
        const y = clamp((q.a[1] - p[1]) / (q.a[1] - q.b[1])),
          // out over the edge, down, and wide again where it has splashed
          c = mix(q.a, q.b, y),
          r = q.r0 + (q.r1 - q.r0) * y + (q.foot ? 0.05 * H * smooth(0.8, 1, y) ** 2 : 0),
          dx = p[0] - c[0],
          dz = (p[2] - c[2]) * 1.15;
        if (Math.abs(dx) > r + 0.2 * H || Math.abs(dz) > r + 0.2 * H) continue;
        const over = Math.max(0, p[1] - q.a[1], q.b[1] - p[1]);
        d = join(d, Math.hypot(Math.max(0, Math.hypot(dx, dz) - r), over) + Math.min(0, Math.hypot(dx, dz) - r), 0.035 * H);
      }
      return d;
    },
    body: Field = (p) => join(wall(p), fall(p), 0.05 * H),
    field: Field = (p) => {
      const w = wall(p),
        f = fall(p),
        d = join(w, f, 0.05 * H);
      if (Math.abs(d) > 0.12 * H) return d;
      const q = mul(p, 1 / H),
        k = smooth(-0.02 * H, 0.03 * H, w - f);
      // the wall in broken faces; the fall in strings, side by side, with a knot in them here and there
      return d + H * ((1 - k) * (0.032 * chips([q[0] * 4, q[1] * 3.4, q[2] * 4], s) + (detail ? 0.005 * chips([q[0] * 9, q[1] * 7, q[2] * 9], s + 5) : 0)) + k * (0.016 * drift([q[0] * 21, q[1] * 1.6, q[2] * 21], s + 3) + 0.007 * drift([q[0] * 8, q[1] * 9, q[2] * 8], s + 7) + (detail > 1 ? 0.007 * drift([q[0] * 48, q[1] * 3, q[2] * 48], s + 8) : 0)));
    },
    m = new Mesh("solid"),
    base = icy(H, ph, detail),
    skin: Skin = {
      ...base,
      rough: body,
      shut: 0.1 * H,
      dim: 0.18,
      // (the strands are full of light, right down to their ends)
      lean: (p, n, thick) => norm(add(base.lean!(p, n, thick), [0, 1.1 * smooth(-0.015 * H, 0.03 * H, wall(p) - fall(p)), 0])),
      look: (p, n, thick, open, k) => {
        const w = smooth(-0.015 * H, 0.03 * H, wall(p) - fall(p)),
          q = mul(p, 1 / H),
          string = drift([q[0] * 26, q[1] * 1.4, q[2] * 26], s + 3),
          c = ramp(FALL, clamp(0.44 + 0.6 * string + 0.25 * drift([q[0] * 60, q[1] * 3, q[2] * 60], s + 9) - 0.8 * (1 - open) + 0.2 * smooth(0.5, 1, q[1])));
        return mix(mix(tone(base.look(p, n, thick, open, k), 0.93), c, w), SNOW, smooth(0.5, 0.75, n[1]) * smooth(0.02, 0.1, q[1]));
      },
    },
    back = (Math.min(...A.wall.map(([, , z, , , c]) => z - c)) - 0.2) * H,
    lo: V3 = [-(A.wide + 0.22) * H, -0.7, back],
    hi: V3 = [(A.wide + 0.22) * H, 1.1 * H, 0.42 * H],
    n = Math.round([6, 26, 80][detail] * A.teeth);
  carve(m, field, lo, hi, ICE_BUDGET.icefall[detail] - n * [1, 3, 15][detail] - 10, skin);
  // teeth along its edge and between the strands
  for (let i = 0; i < n; i++) {
    const e = (k: number) => h1(i * 3.1 + k * 1.7 + ph),
      from: V3 = [(e(1) - 0.5) * 1.86 * A.wide * H, 0.62 * H, (e(2) * 0.16 - 0.04) * H],
      top = field(from) > 0 && meet(field, from, [0, 1, 0], 0.4 * H);
    if (top && body(add(top, [0, 0.03 * H, 0])) < -0.012 * H) icicle(m, top, H * (0.03 + 0.24 * e(3) ** 3) * [1.5, 1.2, 1][detail], 0.011 * H * (0.5 + 0.8 * e(3)) * [1.7, 1.3, 1][detail], detail, e(5));
  }
  return m.done();
};

export const ICE_BUDGET: Record<string, number[]> = { icearch: [620, 2600, 13000], icespires: [600, 2300, 11000], icefall: [620, 2700, 13000] };
export const ICE_THINGS: Record<string, Model> = { icearch, icespires, icefall };
