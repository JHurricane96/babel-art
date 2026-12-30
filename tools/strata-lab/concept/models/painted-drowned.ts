// What the dunes have covered and let go again: a drowned city (domes sunk to their shoulders, two slim towers, the top of a gate, a tomb,
// an arcade going under, the tops of towers) and rock that the wind has carved. Both are sculpted (`painted-sculpt.ts`): worn, broken, sand in them.
//
// `LANDS.drownedcity(seed, { detail, h })`, `LANDS.windrock(seed, { detail, h, tint })`: detail 2 near, 1 middle, 0 far; seeds 0 to 5.
// They stand deep in the sand, about the origin, their best side to +z.
import { Mesh, UP, add, along, clamp, cross, dot, hex, lerp, mix, mul, norm, rng, smooth, sub, tone, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import { colours, curve, detailOf, h1, habitOf, mottle, pleated, r_, tall } from "./painted-kit";
import { frame } from "./painted-rocks";
import { bone, carve, chips, crate, cups, drift, egg, join, wedge, type Field } from "./painted-sculpt";
import type { Model } from "./types";

export const DROWNED_BUDGET: Record<string, number[]> = { drownedcity: [800, 3000, 13500], windrock: [420, 1700, 8500] };
const SAND = hex("#b98a58"),
  STONE = colours("#6f5f52", "#9a8876", "#bda994", "#d6c7b3", "#e6dccc"),
  /** What is left of its colours: glazed brick and tile, gold, red. */
  BLUE = colours("#1f5a72", "#2f7f92", "#52a5a8", "#86c3bb"),
  GOLD = hex("#c99a45"),
  RED = hex("#a2503a");

/** Stained by the sand it stands in, more where it is hollow. */
const stained = (c: V3, p: V3, H: number, ph: number, open: number) =>
  mix(tone(c, mottle(p, 1.3, ph) * (0.72 + 0.28 * open)), SAND, clamp(0.6 * (1 - smooth(-0.02 * H, 0.13 * H, p[1] + 0.04 * H * drift(mul(p, 3 / H), 7))) + 0.25 * (1 - open)));
/** Set in courses: which stone a place is in, a number of its own, 0 to 1. */
const course = (x: number, y: number, long: number, high: number) => {
  const j = Math.floor(y / high);
  return h1(j * 7.7 + Math.floor(x / long + (j % 2 ? 0.5 : 0)) * 3.1);
};

// ------------------------------------------------------------ the city

interface Piece {
  h: [number, number];
  /** Half its size along x and z (shares of its height), with what stands about it. */
  half: [number, number];
  make: (H: number, R: () => number, ph: number, detail: number) => { f: Field; look: (p: V3, n: V3, open: number) => V3; more?: (m: Mesh) => void; share?: number };
}
const boxOf = (c: V3, r: V3, f = frame(0, 0, 0), worn = 0.12) => (p: V3) => crate(p, c, r, f, worn);
/** An opening through a wall that lies along x: `w` half as wide, its arch springing at `y`. */
const through = (p: V3, x: number, w: number, y: number, point = 1) => {
  const a = Math.abs(p[0] - x),
    b = Math.max(0, p[1] - y) / point;
  return w - Math.hypot(a, b);
};
/** An arch that comes to a point, cut through a wall along x: `w` half as wide, springing at `y`. Over 0 inside it. */
const pointed = (p: V3, x: number, w: number, y: number) => {
  const a = Math.abs(p[0] - x),
    b = Math.max(0, p[1] - y);
  return b > 0 ? (1.5 * w - Math.hypot(a + 0.5 * w, b)) : w - a;
};
/** How wide a dome is at a height (shares of its radius): full a little above its foot, then in to a point. */
const swell = (y: number) => curve([[0.96, 0, 0], [1, 0.16, 0], [0.99, 0.34, 0], [0.92, 0.53, 0], [0.76, 0.73, 0], [0.5, 0.92, 0], [0.22, 1.08, 0], [0.03, 1.2, 0]], clamp(y / 1.2))[0];
/** A ribbed dome of radius `r` on a drum with eight sides that goes `down` under it, a gilt point on it; `q` in its own place, y up from the dome's foot. */
const cupola = (q: V3, r: number, down: number, point = true) => {
  const rr = Math.hypot(q[0], q[2]),
    w = Math.atan2(q[2], q[0]),
    y = q[1] / r,
    side = ((w / TAU) * 8 + 16.5) % 1,
    flat = (rr * Math.cos(((side - 0.5) * TAU) / 8)) / r;
  let d = y > 1.19 ? Math.hypot(rr, q[1] - 1.19 * r) : Math.max(-q[1], (rr - swell(y) * r + 0.03 * r * Math.abs(Math.sin(w * 8))) * 0.75);
  // the drum, a blind arch in each side of it, a cornice over them
  let e = Math.max(flat - 0.9, y - 0.02, -down / r - y);
  const u = Math.abs(side - 0.5) * 0.76,
    b = Math.max(0, y + 0.3);
  e = Math.max(e, -Math.max((b > 0 ? Math.hypot(u + 0.08, b) - 0.25 : u - 0.17), 0.83 - flat));
  e = Math.min(e, Math.max(flat - 0.97, Math.abs(y + 0.03) - 0.035));
  d = Math.min(d, e * r);
  if (point) d = Math.min(d, bone(q, [0, 1.12 * r, 0], [0, 1.4 * r, 0], 0.03 * r, 0.012 * r), egg(q, [0, 1.28 * r, 0], [0.055 * r, 0.05 * r, 0.055 * r]));
  return d;
};
/** The colours of a dome and its drum: blue where the glaze is left, laid in courses. */
const glazed = (q: V3, r: number, lost: number, own: V3[] = BLUE): V3 => {
  const w = Math.atan2(q[2], q[0]),
    y = q[1] / r,
    e = course(w * r + 40 * r, q[1] + 9 * r, 0.14 * r, 0.09 * r),
    rib = Math.abs(Math.sin(w * 8));
  if (y > 1.13) return GOLD;
  if (y < -0.07) return y > -0.13 ? GOLD : ramp(STONE, 0.5 + 0.35 * e);
  // (what has gone has gone course by course, lowest first)
  if (lost + 0.25 * (e - 0.5) > 0.3 + 0.25 * y) return ramp(STONE, 0.35 + 0.35 * e);
  if (y < 0.02 || Math.abs(y - 0.13) < 0.025) return GOLD;
  return tone(ramp(own, 0.2 + 0.4 * e + 0.25 * rib), 0.9 + 0.14 * rib);
};
/** A slim round tower, in shares of its height: a gallery on corbels, a lantern with four openings, a small dome. */
const slim = (t: number) => (t < 0.7 ? lerp(0.105, 0.074, clamp(t / 0.7)) : t < 0.75 ? lerp(0.074, 0.12, (t - 0.7) / 0.05) : t < 0.785 ? 0.122 : t < 0.9 ? 0.064 : t < 0.92 ? 0.08 : 0.07 * swell(((t - 0.92) / 0.07) * 0.98));
const tower = (q: V3, H: number, whole = true) => {
  const t = q[1] / H,
    rr = Math.hypot(q[0], q[2]);
  if (t > 1) return Math.max(rr - 0.007 * H, q[1] - 1.045 * H);
  let d = rr - slim(t) * H;
  // the lantern's four openings, dark; the gallery hollow behind its wall while it stands
  if (t > 0.79 && t < 0.9) d = Math.max(d, -Math.max(Math.min(Math.abs(q[0]), Math.abs(q[2])) - 0.026 * H, Math.abs(q[1] - 0.842 * H) - 0.038 * H, 0.036 * H - rr));
  if (whole && t > 0.72) d = Math.max(d, -Math.max(Math.abs(rr - 0.09 * H) - 0.018 * H, 0.768 * H - q[1], q[1] - 0.79 * H));
  return d * 0.7;
};
/** Bands of blue tile round a tower, brick set in lozenges between them. */
const banded = (q: V3, H: number, lost: number): V3 => {
  const t = q[1] / H,
    w = Math.atan2(q[2], q[0]);
  if (t > 1) return GOLD;
  const e = course(w * 0.09 * H + 9 * H, q[1] + 9 * H, 0.05 * H, 0.03 * H);
  if (t > 0.925) return ramp(BLUE, 0.35 + 0.5 * e);
  if (t > 0.8 && t < 0.89 && Math.hypot(q[0], q[2]) < 0.052 * H) return hex("#3b2f2b");
  const blue = [[0.14, 0.022], [0.33, 0.04], [0.5, 0.018], [0.655, 0.035], [0.775, 0.012]].some(([m, h]) => Math.abs(t - m) < h),
    edge = [[0.14, 0.03], [0.33, 0.05], [0.5, 0.026], [0.655, 0.045]].some(([m, h]) => Math.abs(t - m) < h);
  if (blue && lost < 0.32) return ramp(BLUE, 0.15 + 0.7 * e);
  if (edge) return STONE[4];
  return tone(ramp(STONE, 0.5 + 0.25 * e), Math.sin(w * 5 + t * 62) * Math.sin(w * 5 - t * 62) > 0 ? 1.04 : 0.88);
};
/** What is off a place that stands at `c`, turned by `f`, in its own directions. */
const within = (p: V3, c: V3, f: V3[]): V3 => { const d = sub(p, c); return [dot(d, f[0]), dot(d, f[1]), dot(d, f[2])]; };
const CITY: Piece[] = [
  // the domes of a great house, sunk to their shoulders
  {
    h: [7, 8.5],
    half: [1.42, 0.85],
    make: (H, R, ph, detail) => {
      const D = ([[-0.12, 0.2, -0.05, 0.6, 0.05, 1.2], [0.86, 0.03, 0.34, 0.33, 0.1, 0.4], [-0.98, -0.02, 0.22, 0.37, 0.16, 2.9]] as number[][]).map(([x, y, z, r, dip, way], i) => ({ c: mul([x, y, z] as V3, H), r: r * H, f: frame(i * 0.9 + r_(R, 0, 0.4), dip, way) }));
      const of = (p: V3) => {
        let best = 0,
          d = 99;
        D.forEach((e, i) => { const q = len3(p, e.c) - e.r; if (q < d) (d = q), (best = i); });
        return best;
      };
      return {
        f: (p) => {
          let d = Math.min(...D.map((e, i) => cupola(within(p, e.c, e.f), e.r, 0.5 * H, i < 2)));
          // the roof they stand on shows between them
          d = Math.min(d, crate(p, [-0.05 * H, -0.14 * H, 0], [0.8 * H, 0.16 * H, 0.52 * H], frame(0.1, 0.04, 0.6), 0.02 * H));
          return detail ? d + 0.009 * H * chips(mul(p, 7 / H), 5) * (p[1] < 0.85 * H ? 1 : 0.2) : d;
        },
        look: (p, n, open) => {
          const i = of(p),
            q = within(p, D[i].c, D[i].f);
          if (Math.hypot(q[0], q[2]) > 1.02 * D[i].r) return stained(ramp(STONE, 0.45 + 0.3 * course(p[0] + 9 * H, p[2] + 9 * H, 0.14 * H, 0.1 * H)), p, H, ph, open);
          return stained(glazed(q, D[i].r, drift(mul(p, 3.4 / H), 3) + 0.35 * drift(mul(p, 9 / H), 8) + [0, 0.1, 0.25][i], i === 1 ? colours("#8a5a34", "#b98444", "#d6ad68", "#ecd29a") : BLUE), p, H, ph, open);
        },
      };
    },
  },
  // two slim towers: one leans, the other has snapped, and the top of it lies in the sand
  {
    h: [10, 12],
    half: [0.62, 0.55],
    make: (H, R, ph, detail) => {
      const fell = 0.3,
        L = frame(fell + Math.PI / 2, Math.PI / 2 + 0.03, fell),
        T: { c: V3; f: V3[]; lo: number; hi: number }[] = [
          { c: [-0.2 * H, -0.02 * H, -0.08 * H], f: frame(0.4, 0.13 + r_(R, 0, 0.05), Math.PI + 0.5), lo: -0.2, hi: 2 },
          { c: [0.34 * H, -0.06 * H, -0.2 * H], f: frame(1.2, 0.05, 2), lo: -0.2, hi: 0.34 },
          { c: along([0.08 * H, 0.06 * H, 0.3 * H], L[1], -0.72 * H), f: L, lo: 0.4, hi: 2 },
        ],
        one = (p: V3, t: (typeof T)[0], k: number) => {
          const q = within(p, t.c, t.f),
            rough = 0.04 * H * chips(mul(q, 8 / H), k + 3);
          return Math.max(tower(q, H, k < 2), t.lo * H - q[1] + (t.lo > 0 ? rough + 0.5 * q[0] : 0), q[1] - t.hi * H + (t.hi < 1 ? rough + 0.5 * q[2] : 0));
        };
      return {
        f: (p) => {
          let d = Math.min(...T.map((t, k) => one(p, t, k)));
          for (let k = 0; k < 4; k++) {
            const e = (j: number) => h1(k * 5.1 + j * 1.7 + ph);
            d = Math.min(d, crate(p, [(0.02 + 0.42 * e(1)) * H, 0, (0.02 + 0.16 * e(2)) * H], [(0.03 + 0.03 * e(3)) * H, 0.03 * H, 0.035 * H], frame(e(4) * 6, 0.5 * e(5), e(6) * 6), 0.008 * H));
          }
          return detail ? d + 0.006 * H * chips(mul(p, 9 / H), 5) : d;
        },
        look: (p, _n, open) => {
          let k = 0,
            best = 99;
          T.forEach((t, i) => { const d = one(p, t, i); if (d < best) (best = d), (k = i); });
          return stained(banded(within(p, T[k].c, T[k].f), H, drift(mul(p, 5 / H), 3) + 0.3 * drift(mul(p, 12 / H), 8)), p, H, ph, open);
        },
      };
    },
  },
  // the top of a gate: its arch and its battlements, still blue; the way through it is full of sand
  {
    h: [6.5, 8],
    half: [1.28, 0.5],
    make: (H, R, ph, detail) => {
      const f0 = frame(0, 0.07, r_(R, 0.2, 0.7)),
        [ax, ay, az] = f0,
        into = (p: V3): V3 => [dot(p, ax) + 0.0, dot(p, ay), dot(p, az)],
        crown = (q: V3, x0: number, x1: number, top: number, deep: number) => {
          // stepped battlements
          const t = 0.21 * H,
            u = (q[0] - x0) / t - Math.floor((q[0] - x0) / t),
            k = Math.floor((q[0] - x0) / t),
            gone = h1(k * 3.7 + x0 + ph) < 0.2;
          if (q[0] < x0 || q[0] > x1) return 99;
          const a = Math.abs(u - 0.5) * t,
            high = gone ? 0.02 * H : a < 0.045 * H ? 0.15 * H : a < 0.078 * H ? 0.09 * H : 0;
          return Math.max(q[1] - top - high, Math.abs(q[2]) - deep, top - 0.05 * H - q[1]);
        };
      return {
        f: (p0) => {
          const p = into(p0);
          let d = boxOf([0, 0.15 * H, 0], [0.72 * H, 0.6 * H, 0.15 * H], undefined, 0.02 * H)(p);
          d = Math.min(d, boxOf([-0.78 * H, 0.2 * H, 0.02 * H], [0.27 * H, 0.66 * H, 0.25 * H], undefined, 0.025 * H)(p));
          // the other tower has lost its corner
          let b = boxOf([0.78 * H, 0.18 * H, 0.02 * H], [0.27 * H, 0.64 * H, 0.25 * H], undefined, 0.025 * H)(p);
          b = wedge(b, dot(p, norm([0.8, 0.75, 0.25])) - 0.93 * H, 0.01 * H);
          d = Math.min(d, b, crown(p, -1.05 * H, -0.51 * H, 0.86 * H, 0.25 * H), crown(p, -0.5 * H, 0.52 * H, 0.75 * H, 0.15 * H), p[0] < 0.86 * H ? crown(p, 0.52 * H, 0.86 * H, 0.82 * H, 0.24 * H) : 99);
          // the arch, stepped back twice
          d = wedge(d, through(p, 0, 0.27 * H, 0.2 * H, 1.15), 0.01 * H);
          if (p[2] > 0) d = Math.max(d, Math.min(through(p, 0, 0.33 * H, 0.2 * H, 1.15), p[2] - 0.11 * H));
          d += detail ? 0.012 * H * chips(mul(p, 6 / H), 5) + 0.012 * H * smooth(0.25, 0.7, drift(mul(p, 3.2 / H), 3)) : 0;
          return d;
        },
        look: (p0, n, open) => {
          const p = into(p0);
          const e = course(p[0] + p[2] + 9 * H, p[1], 0.12 * H, 0.06 * H),
            lost = drift(mul(p, 3.4 / H), 3) + 0.35 * drift(mul(p, 9 / H), 8) + 0.25 * (1 - smooth(0.05 * H, 0.35 * H, p[1])),
            band = Math.abs(p[1] - 0.62 * H) < 0.028 * H || Math.abs(p[1] - 0.8 * H) < 0.02 * H,
            round = Math.abs(through(p, 0, 0.33 * H, 0.2 * H, 1.15) + 0.035 * H) < 0.03 * H && p[1] > 0,
            beast = Math.abs(p[1] - 0.45 * H) < 0.055 * H && Math.sin((p[0] / H) * 21 + 1) > 0.2 && Math.abs(p[0]) > 0.5 * H,
            glaze = band || round ? GOLD : beast ? mix(GOLD, STONE[4], 0.5) : ramp(BLUE, 0.15 + 0.6 * e);
          return stained(lost + 0.3 * (e - 0.5) > 0.22 + 0.2 * smooth(0.3 * H, 0.75 * H, p[1]) || Math.abs(n[1]) > 0.7 || p[2] < -0.05 * H ? tone(ramp(STONE, 0.35 + 0.4 * e), 0.98) : glaze, p0, H, ph, open);
        },
      };
    },
  },
  // a tomb: a dome on its drum on a square house, broken in on one side; its tower leans by it
  {
    h: [8.5, 10.5],
    half: [1.02, 0.66],
    make: (H, R, ph, detail) => {
      const r = 0.4 * H,
        c: V3 = [-0.24 * H, 0.42 * H, 0],
        f = frame(0.35, 0.05, 0.8),
        t0: V3 = [0.62 * H, -0.12 * H, 0.1 * H],
        tf = frame(0.5, 0.12 + r_(R, 0, 0.04), 0.3),
        tall = 0.98 * H,
        hole: V3 = [0.42 * r, 0.55 * r, 0.82 * r];
      return {
        f: (p) => {
          const q = within(p, c, f),
            g = sub(q, hole),
            // where it fell in, its edge broken: one sees into the dark of it
            gap = 0.36 * r * (1 + 0.5 * drift(mul(p, 6 / H), 2) + 0.35 * drift(mul(p, 15 / H), 3)) - Math.hypot(g[0], g[1] * 0.85, g[2] * 0.42);
          let d = wedge(cupola(q, r, 0.3 * H), gap, 0.004 * H);
          // the house under it, a tall blind arch in each side, its corner gone
          let e = crate(q, [0, -0.62 * H, 0], [0.45 * H, 0.42 * H, 0.45 * H], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], 0.015 * H);
          const a = Math.abs(q[0]) > Math.abs(q[2]) ? q[2] : q[0],
            b = Math.max(Math.abs(q[0]), Math.abs(q[2]));
          e = Math.max(e, -Math.max(-pointed([a, q[1], 0], 0, 0.2 * H, -0.5 * H), 0.39 * H - b));
          e = wedge(e, dot(q, norm([-0.7, 0.6, 0.6])) - 0.26 * H, 0.01 * H);
          d = Math.min(d, e, tower(within(p, t0, tf), tall));
          return detail ? d + 0.008 * H * chips(mul(p, 8 / H), 5) * (p[1] < 0.9 * H ? 1 : 0.2) : d;
        },
        look: (p, n, open) => {
          const q = within(p, c, f),
            t = within(p, t0, tf);
          if (Math.hypot(t[0], t[2]) < 0.15 * H) return stained(banded(t, tall, drift(mul(p, 5 / H), 3)), p, H, ph, open);
          const lost = drift(mul(p, 3.6 / H), 3) + 0.35 * drift(mul(p, 10 / H), 8);
          if (q[1] > -0.2 * H) return q[1] > 0 && cupola(q, r, 0.3 * H) < -0.06 * r ? mix(hex("#3b2f2b"), SAND, 0.4 * smooth(0.3, 0.9, n[1])) : stained(glazed(q, r, lost), p, H, ph, open);
          const a = Math.abs(q[0]) > Math.abs(q[2]) ? q[2] : q[0],
            k = pointed([a, q[1], 0], 0, 0.2 * H, -0.5 * H),
            e = course(a + 9 * H, p[1], 0.1 * H, 0.055 * H);
          return stained(k > -0.05 * H && k < 0 && lost < 0.3 ? BLUE[2] : k > 0 ? ramp(BLUE, 0.1 + 0.4 * e) : ramp(STONE, 0.45 + 0.35 * e), p, H, ph, open);
        },
      };
    },
  },
  // a long arcade of pointed arches, tiled over them once: it dips, and one end has gone under; one arch has fallen
  {
    h: [8, 9.5],
    half: [1.75, 0.42],
    make: (H, R, ph, detail) => {
      const gap = 0.56 * H,
        x0 = -1.32 * H,
        w = 0.205 * H,
        spring = 0.4 * H,
        wind = r_(R, 0.1, 0.16),
        // (the whole of it has tipped; and it bends a little on its way)
        dip = 0.17,
        into = (p: V3): V3 => {
          const x = p[0] - x0,
            z = p[2] - wind * H * Math.sin((p[0] / H) * 1.1);
          return [x0 + x * Math.cos(dip) - p[1] * Math.sin(dip), p[1] * Math.cos(dip) + x * Math.sin(dip), z];
        };
      return {
        f: (p0) => {
          const p = into(p0);
          let d = boxOf([0.02 * H, 0.38 * H, 0], [1.6 * H, 0.54 * H, 0.1 * H], undefined, 0.015 * H)(p);
          // the wall is set back over each arch in a tall frame; a cornice above
          for (let i = 0; i < 5; i++) {
            const x = x0 + (0.35 + i) * gap;
            if (Math.abs(p[0] - x) < 0.24 * H && p[2] > 0) d = Math.max(d, -Math.max(Math.abs(p[0] - x) - 0.235 * H, p[1] - 0.82 * H, 0.075 * H - p[2]));
            d = wedge(d, pointed(p, x, w, spring), 0.006 * H);
          }
          d = Math.min(d, boxOf([0.02 * H, 0.92 * H, 0], [1.61 * H, 0.03 * H, 0.13 * H], undefined, 0.01 * H)(p));
          // the third has fallen
          const g = p[0] - (x0 + 2.36 * gap);
          d = Math.max(d, 0.23 * H * (1 + 0.5 * drift(mul(p, 6 / H), 2)) - Math.hypot(g, Math.max(0, 0.72 * H - p[1])));
          for (let k = 0; k < 5; k++) {
            const e = (j: number) => h1(k * 5.1 + j * 1.7 + ph);
            d = Math.min(d, crate(p0, [x0 + 2.36 * gap + (e(1) - 0.5) * 0.6 * H, 0.02 * H, (e(2) - 0.35) * 0.6 * H], [0.09 * H * (0.6 + e(3)), 0.06 * H, 0.07 * H], frame(e(4) * 6, 0.5 * e(5), e(6) * 6), 0.01 * H));
          }
          if (detail) d += 0.009 * H * chips(mul(p, 6 / H), 5) + 0.006 * H * smooth(0.2, 0.8, drift(mul(p, 4 / H), 6));
          return d;
        },
        look: (p0, n, open) => {
          const p = into(p0),
            e = course(p[0] + 9 * H, p[1] + 9 * H, 0.1 * H, 0.055 * H),
            i = clamp(Math.round((p[0] - x0) / gap - 0.35), 0, 4),
            x = x0 + (0.35 + i) * gap,
            k = pointed(p, x, w, spring),
            lost = drift(mul(p, 3.2 / H), 3) + 0.35 * drift(mul(p, 9 / H), 8) + 0.3 * (e - 0.5),
            in_ = Math.abs(p[0] - x) < 0.225 * H && p[1] < 0.81 * H && p[1] > spring;
          if (lost > 0.3 || n[1] > 0.7 || p[2] < -0.05 * H) return stained(ramp(STONE, 0.4 + 0.42 * e), p0, H, ph, open);
          return stained(in_ ? (k > -0.035 * H ? GOLD : ramp(BLUE, 0.15 + 0.6 * e)) : Math.abs(p[1] - 0.86 * H) < 0.02 * H ? BLUE[1] : ramp(STONE, 0.5 + 0.35 * e), p0, H, ph, open);
        },
      };
    },
  },
  // the tops of a town: flat roofs, small windows, a stair that leads down into the sand
  {
    h: [6.5, 8.5],
    half: [1.25, 0.85],
    make: (H, R, ph, detail) => {
      const T = [[-0.62, 0.36, -0.1, 0.2, 0.62, 0.2, 0.2, 0.07, 2.4], [-0.1, 0.1, 0.1, 0.3, 0.42, 0.24, -0.1, 0.05, 0.4], [0.42, 0.24, -0.22, 0.21, 0.5, 0.21, 0.35, 0.1, 5.5], [0.88, 0.0, 0.16, 0.24, 0.3, 0.2, -0.3, 0.12, 0.8], [-0.95, -0.05, 0.36, 0.22, 0.24, 0.2, 0.5, 0.09, 3]].map(([x, y, z, a, b, c, yaw, dip, way]) => ({
          c: mul([x, y, z] as V3, H),
          r: mul([a, b, c] as V3, H),
          f: frame(yaw + r_(R, -0.1, 0.1), dip, way),
        })),
        local = (p: V3, t: (typeof T)[0]): V3 => { const q = sub(p, t.c); return [dot(q, t.f[0]), dot(q, t.f[1]), dot(q, t.f[2])]; },
        /** Its windows: small, high up, two or three to a side. */
        window = (q: V3, t: (typeof T)[0], i: number) => {
          let w = 99;
          for (const [e, o] of [[0, 2], [2, 0]]) {
            const n = Math.max(1, Math.round(t.r[e] / (0.1 * H))),
              step = (2 * t.r[e]) / n,
              u = ((q[e] + t.r[e]) % step) - step / 2,
              k = Math.floor((q[e] + t.r[e]) / step);
            if (h1(k * 3 + e * 7 + i * 5 + ph) < 0.12) continue;
            w = Math.min(w, Math.max(Math.abs(u) - 0.03 * H, Math.abs(q[1] - t.r[1] + 0.2 * H) - 0.055 * H, t.r[o] - 0.06 * H - Math.abs(q[o])));
          }
          return w;
        };
      return {
        f: (p) => {
          let d = 99;
          T.forEach((t, i) => {
            const q = local(p, t);
            let e = crate(q, [0, 0, 0], t.r, [[1, 0, 0], [0, 1, 0], [0, 0, 1]], 0.02 * H);
            // a parapet round a sunken roof
            e = Math.max(e, -crate(q, [0, t.r[1], 0], [t.r[0] - 0.035 * H, 0.06 * H, t.r[2] - 0.035 * H], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], 0.005 * H));
            if (detail) e = Math.max(e, -window(q, t, i));
            // what has fallen off its corner
            if (i % 2 === 0) e = Math.max(e, 0.17 * H * (1 + 0.6 * drift(mul(p, 7 / H), 2)) - len3(q, [t.r[0] * (i ? 1 : -1), t.r[1], t.r[2]]));
            d = Math.min(d, e);
          });
          // the ends of roof beams, and a dome like half an egg on the widest
          const w = local(p, T[1]);
          d = Math.min(d, Math.max(egg(w, [-0.1 * H, 0.42 * H, 0], [0.13 * H, 0.15 * H, 0.13 * H]), 0.4 * H - w[1]));
          // the stair, against the widest: step under step
          const s = Math.floor((w[0] + 0.26 * H) / (0.055 * H));
          if (w[0] > -0.28 * H && w[0] < 0.32 * H) d = Math.min(d, Math.max(w[1] - (0.42 - 0.055 * s) * H, Math.abs(w[2] - 0.31 * H) - 0.08 * H, -0.5 * H - w[1]) * 0.7);
          if (detail) d += 0.01 * H * chips(mul(p, 7 / H), 5);
          return d;
        },
        look: (p, n, open) => {
          let i = 0,
            best = 99;
          T.forEach((t, k) => { const e = crate(p, t.c, t.r, t.f, 0); if (e < best) (best = e), (i = k); });
          const q = local(p, T[i]),
            t = T[i],
            deep = window(q, t, i) < 0.012 * H && best < -0.008 * H,
            band = Math.abs(q[1] - t.r[1] + 0.075 * H) < 0.02 * H,
            own = [STONE[4], hex("#d9b9a0"), STONE[3], hex("#cfa58c"), STONE[4]][i];
          if (deep) return hex("#4a3a33");
          return stained(band && drift(mul(p, 5 / H), 4) < 0.25 ? BLUE[1] : mix(own, STONE[1], 0.25 + 0.25 * drift(mul(p, 4 / H), 6)), p, H, ph, open);
        },
      };
    },
  },
];
const len3 = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const drownedcity: Model = (seed, P) => {
  const R = rng(Math.floor(seed) * 919 + 17),
    detail = detailOf(P),
    C = CITY[habitOf(seed)],
    H = tall(P, R, ...C.h),
    ph = Math.floor(R() * 90),
    m = new Mesh("solid"),
    { f, look, more, share } = C.make(H, R, ph, detail);
  more?.(m);
  // (the same without its small work)
  const R2 = rng(Math.floor(seed) * 919 + 17),
    rough = (tall(P, R2, ...C.h), R2(), C.make(H, R2, ph, 0).f);
  const most = (DROWNED_BUDGET.drownedcity[detail] - m.tris) * (share ? 0.9 : 0.96);
  carve(m, f, [-C.half[0] * H, -0.2 * H, -C.half[1] * H], [C.half[0] * H, 1.12 * H, C.half[1] * H], most, { soft: [0.2, 0.3, 0.35][detail], play: 0.07, shut: 0.12 * H, loose: !!more, rough, look: (p, n, _t, open) => look(p, n, open) });
  return [m.done()];
};

// ------------------------------------------------------------ rock the wind has carved

/** Its lumps: middle and half sizes of an egg, or the two ends of a neck and how thick; what is cut out; the way its beds lie. Shares of its height. */
const WINDS: { h: [number, number]; half: [number, number]; eggs: number[][]; necks: number[][]; holes: number[][]; dip: [number, number] }[] = [
  // a cap on a thin foot
  { h: [5.5, 7.5], half: [0.85, 0.65], eggs: [[0.12, 0.82, 0, 0.62, 0.15, 0.42], [-0.22, 0.68, 0.05, 0.4, 0.2, 0.3], [0.02, 0.5, 0, 0.26, 0.18, 0.22], [-0.08, -0.1, 0, 0.36, 0.2, 0.3]], necks: [[-0.12, -0.35, 0, -0.03, 0.72, 0, 0.21, 0.15]], holes: [], dip: [0.1, 0.4] },
  // an anvil: a long beak to leeward
  { h: [6.5, 9], half: [1.15, 0.5], eggs: [[0.12, 0.83, 0, 0.86, 0.14, 0.26], [-0.3, 0.72, 0, 0.36, 0.24, 0.29], [-0.3, -0.1, 0, 0.36, 0.2, 0.28]], necks: [[-0.36, -0.35, 0, -0.24, 0.7, 0, 0.19, 0.17]], holes: [], dip: [0.2, 3.1] },
  // a long keel, its head to the wind
  { h: [4.5, 6], half: [1.75, 0.6], eggs: [[-0.75, 0.62, 0, 0.62, 0.34, 0.3], [0.1, 0.42, 0, 0.95, 0.3, 0.27], [0.95, 0.16, 0, 0.7, 0.2, 0.2], [0.1, -0.1, 0, 1.35, 0.2, 0.34]], necks: [[-0.5, -0.35, 0, -0.6, 0.6, 0, 0.26, 0.2]], holes: [[-1.35, 0.02, 0, 0.6, 0.32, 0.6]], dip: [0.2, 0] },
  // the wind has gone right through
  { h: [6, 8], half: [1, 0.5], eggs: [[-0.42, 0.72, 0, 0.42, 0.26, 0.25], [0.25, 0.8, 0, 0.55, 0.17, 0.22], [-0.44, -0.1, 0, 0.4, 0.2, 0.32], [0.62, -0.1, 0, 0.2, 0.18, 0.22]], necks: [[-0.45, -0.35, 0, -0.42, 0.7, 0, 0.24, 0.24], [0.62, -0.35, 0.02, 0.55, 0.75, 0, 0.09, 0.14]], holes: [[0.14, 0.38, 0, 0.3, 0.27, 0.8]], dip: [0.12, 3.1] },
  // blades, one behind the other, all laid the same way
  { h: [7, 9.5], half: [0.95, 0.6], eggs: [[-0.05, -0.12, 0, 0.72, 0.26, 0.32]], necks: [[-0.5, -0.35, 0.1, -0.28, 0.62, 0.06, 0.17, 0.07], [-0.1, -0.35, -0.05, 0.16, 0.93, -0.05, 0.2, 0.06], [0.35, -0.35, 0.05, 0.62, 0.5, 0.03, 0.15, 0.07]], holes: [], dip: [0.34, 0.2] },
  // a table on two legs
  { h: [5, 6.5], half: [1.2, 0.7], eggs: [[0, 0.84, 0, 0.98, 0.15, 0.5], [0.3, 0.72, 0, 0.5, 0.13, 0.36], [-0.38, -0.1, 0.05, 0.26, 0.2, 0.28], [0.34, -0.1, -0.04, 0.36, 0.2, 0.32]], necks: [[-0.38, -0.35, 0.05, -0.42, 0.8, 0, 0.14, 0.17], [0.34, -0.35, -0.04, 0.36, 0.75, 0, 0.22, 0.2]], holes: [], dip: [0.06, 2] },
];
const windrock: Model = (seed, P) => {
  const R = rng(Math.floor(seed) * 1213 + 5),
    detail = detailOf(P),
    W = WINDS[habitOf(seed)],
    H = tall(P, R, ...W.h),
    ph = Math.floor(R() * 90),
    tint = hex(String(P.tint ?? "#c08d6c")),
    beds = [mix(tint, hex("#4c3440"), 0.7), mix(tint, hex("#7c4444"), 0.55), tint, mix(tint, hex("#d8b498"), 0.6), mix(tint, hex("#efe2cf"), 0.85)],
    up = norm(add(UP, mul(azel(W.dip[1], 0), W.dip[0]))),
    v = (a: number[], i = 0): V3 => mul([a[i], a[i + 1], a[i + 2]], H),
    /** Which bed a place is in: they lie aslant, and sweep up in curves where one dune lay over another. */
    bed = (p: V3) => {
      const a = dot(p, up) / H,
        pack = Math.floor(a * 3.1 + 0.35 * drift(mul(p, 1.4 / H), 3) + ph);
      return a + 0.16 * (h1(pack * 3.3) - 0.5) * Math.sin((p[0] / H) * 2.2 + pack * 1.9);
    },
    f: Field = (p) => {
      let d = 99;
      for (const n of W.necks) {
        // (a blade is thin across the wind)
        const q: V3 = habitOf(seed) === 4 ? [p[0] * 0.62 + 0.38 * lerp(n[0], n[3], clamp(p[1] / (n[4] * H))) * H, p[1], p[2] * 1.15] : p;
        d = join(d, bone(q, v(n), v(n, 3), n[6] * H, n[7] * H), 0.1 * H);
      }
      for (const e of W.eggs) d = join(d, egg(p, v(e), v(e, 3)), (e[1] < 0 ? 0.16 : 0.07) * H);
      for (const e of W.holes) d = wedge(d, -egg(p, v(e), v(e, 3)), 0.06 * H);
      if (Math.abs(d) > 0.12 * H) return d;
      const s = bed(p),
        // blown sand flies low: it wears the foot smooth, and the soft beds back
        high = smooth(0.08, 0.35, p[1] / H),
        ledge = drift([ph, s * 13, 1], 2),
        // hard beds stand out square, soft ones are eaten back under them
        soft = Math.sign(ledge) * Math.abs(ledge) ** 0.45 + 0.7 * drift([ph, s * 34, 5], 4);
      return d + H * high * (0.026 * (habitOf(seed) === 4 ? 0.5 : 1) * soft + 0.05 * chips(mul(p, 2.6 / H), 9) + (detail ? 0.022 * chips(mul(p, 5.5 / H), 6) : 0) + (detail > 1 ? 0.009 * smooth(0.3, 0.8, drift(mul(p, 3 / H), 8)) * (1 - cups([(p[0] * 9) / H, (p[1] * 14) / H, (p[2] * 9) / H], 3)) : 0));
    },
    m = new Mesh("solid");
  carve(m, f, [-W.half[0] * H, -0.22 * H, -W.half[1] * H], [W.half[0] * H, 1.12 * H, W.half[1] * H], DROWNED_BUDGET.windrock[detail] * 0.97, {
    soft: [0.3, 0.45, 0.5][detail],
    play: 0.06,
    shut: 0.16 * H,
    look: (p, n, _t, open) => {
      const s = bed(p),
        x = 0.5 - 0.55 * drift([ph, s * 13, 1], 2) + 0.4 * drift([ph, s * 29, 5], 4);
      return mix(tone(ramp(beds, clamp(x)), mottle(p, 1.2, ph) * (0.7 + 0.3 * open)), SAND, clamp(0.55 * (1 - smooth(-0.02 * H, 0.12 * H, p[1])) + 0.3 * smooth(0.75, 0.95, n[1])));
    },
  });
  return [m.done()];
};

export const DROWNED: Record<string, Model> = { drownedcity, windrock };
