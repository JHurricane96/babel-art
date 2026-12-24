// What the dunes have covered and let go again: a drowned city (a leaning colonnade, two needles of stone, the top of a gate, a dome,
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
const CITY: Piece[] = [
  // a colonnade: it leans, and goes under toward one end; a beam still lies over three of them, one lies broken in the sand
  {
    h: [7, 8.5],
    half: [1.35, 0.5],
    make: (H, R, ph, detail) => {
      const n = 6,
        gap = 0.42 * H,
        cols = Array.from({ length: n }, (_, i) => {
          const x = (i - 2.5) * gap,
            sunk = 0.085 * H * i + (i === 4 ? 0.28 * H : 0),
            lean = norm([0.09 + 0.035 * i + r_(R, -0.02, 0.02), 1, 0.1 + r_(R, -0.05, 0.05)]);
          return { foot: [x - lean[0] * 0.3 * H, -0.3 * H, 0] as V3, lean, top: H * (i === 4 ? 0.42 : 0.88) - (i === 4 ? 0 : sunk), whole: i !== 4, i };
        }),
        r = 0.066 * H,
        head = (c: (typeof cols)[0]) => along(c.foot, c.lean, (c.top + 0.3 * H) / c.lean[1]),
        beam = [head(cols[0]), head(cols[1]), head(cols[2])],
        fallen: V3[] = [[-0.2 * H, 0.02 * H, 0.42 * H], [0.52 * H, 0.0, 0.5 * H]];
      return {
        share: 0.42,
        // the beam, the drums that lie about, the back row's stumps
        f: (p) => {
          let d = 99;
          for (let i = 0; i < 2; i++) {
            const a = beam[i],
              b = beam[i + 1],
              u = norm(sub(b, a)),
              over = i ? 0.13 * H : 0.06 * H,
              c = add(along(mix(a, b, 0.5), u, i ? 0.05 * H : -0.02 * H), [0, 0.066 * H, 0]);
            d = Math.min(d, crate(p, c, [len3(a, b) / 2 + over * 0.5, 0.062 * H, 0.075 * H], [u, norm(cross([0, 0, 1], u)), [0, 0, 1]], 0.015 * H));
          }
          for (let k = 0; k < 3; k++) {
            const e = (j: number) => h1(k * 5.1 + j * 1.7 + ph);
            d = Math.min(d, crate(p, [(-0.75 + 0.62 * k) * H, (0.16 - 0.09 * k + 0.1 * e(1)) * H - 0.1 * H, -0.42 * H], [0.075 * H, 0.16 * H, 0.075 * H], frame(e(2), 0.08 + 0.12 * e(3), e(4) * 6), 0.06 * H));
          }
          return d + 0.02 * H * chips(mul(p, 5 / H), 3) * (detail ? 1 : 0.4);
        },
        look: (p, _n, open) => stained(tone(ramp(STONE, 0.55 + 0.3 * h1(Math.floor(p[0] / (0.4 * H)) + ph)), 1), p, H, ph, open),
        more: (m) => {
          const rows = [2, 5, 11][detail],
            ribs = [3, 7, 11][detail];
          for (const c of cols) {
            const end = head(c),
              long = len3(c.foot, end);
            // drum on drum, each a little out of line with the last
            const at = (s: number): V3 => {
              const k = Math.floor(s * 6.99);
              return add(along(c.foot, c.lean, s * long), detail === 2 ? [0.09 * r * (h1(k * 3 + c.i + ph) - 0.5), 0, 0.09 * r * (h1(k * 5 + c.i) - 0.5)] : [0, 0, 0]);
            };
            pleated(m, {
              at,
              r: (s) => r * (1.06 - 0.17 * s) * (c.whole ? 1 : s > 0.97 ? 0.86 : 1),
              rows: Array.from({ length: rows + 1 }, (_, i) => i / rows),
              ribs,
              deep: detail === 2 ? 0.085 : 0.05,
              cs: STONE.slice(1),
              mark: (col, s, _k, crest, p) => stained(tone(col, (0.93 + 0.14 * h1(Math.floor(s * 6.99) * 3.3 + c.i * 7)) * (0.88 + 0.12 * crest)), p, H, ph, 0.7 + 0.3 * crest),
            });
            if (!c.whole) {
              // broken off slantwise
              const q = Array.from({ length: 7 }, (_, i) => add(end, add(mul(azel((i / 7) * TAU, 0), r * 0.86), [0, 0.05 * H * Math.sin(i * 1.9 + ph), 0])));
              const mid = m.v(add(end, [0, 0.01 * H, 0]), STONE[3], UP, 0, 1),
                rim = q.map((p) => m.v(p, STONE[2], UP, 0, 1));
              for (let i = 0; i < 7; i++) m.tri(mid, rim[(i + 1) % 7], rim[i]);
              continue;
            }
            // its head opens like a sheaf of palm, blue and red still in the folds; a slab on it
            const base = along(end, c.lean, -0.115 * H),
              N = [5, 8, 14][detail],
              prof: [number, number][] = [[0.95, 0], [1.1, 0.25], [1.18, 0.55], [1.62, 1]],
              rings = prof.map(([q, y]) => Array.from({ length: N }, (_, i) => {
                const o = azel((i / N) * TAU + c.i, 0),
                  p = add(along(base, c.lean, y * 0.115 * H), mul(o, r * 0.9 * q));
                return m.v(p, stained(y < 0.1 ? GOLD : y < 0.9 && h1(i * 3 + c.i) > 0.35 ? (i % 2 ? BLUE[1] : RED) : STONE[3], p, H, ph, 0.9), norm(add(o, [0, 0.1 - y * 0.5, 0])), 0, 0.9 - 0.25 * y);
              }));
            for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < N; i++) m.quad(rings[j][i], rings[j][(i + 1) % N], rings[j + 1][(i + 1) % N], rings[j + 1][i]);
          }
          for (const [k, c] of fallen.entries()) {
            // a length of one that fell
            const d = azel(0.35 + 1.1 * k, -0.06);
            pleated(m, { at: (s) => along(c, d, (s - 0.5) * (k ? 0.24 : 0.5) * H), r: (s) => (s < 0.001 || s > 0.999 ? 0.001 : r * 1.02), rows: [0, 0.002, 0.5, 0.998, 1].slice(detail ? 0 : 1, detail ? 5 : 4), ribs: [3, 6, 10][detail], deep: 0.07, cs: STONE.slice(1), mark: (col, _s, _k, crest, p) => stained(col, p, H, ph, 0.6 + 0.4 * crest) });
          }
        },
      };
    },
  },
  // two needles of stone that stood before a gate: one leans, the other has snapped, and its top lies by it
  {
    h: [8.5, 10.5],
    half: [0.78, 0.48],
    make: (H, R, ph, detail) => {
      const foot: V3[] = [[-0.26 * H, -0.01 * H, -0.06 * H], [0.32 * H, -0.03 * H, -0.02 * H]],
        F = [frame(0.22 + r_(R, -0.05, 0.05), 0.12 + r_(R, 0, 0.05), Math.PI + 0.5), frame(-0.16, 0.05, 0.6)],
        // the one that fell lies on its side, a corner of it under the sand
        fell = Math.PI - 0.5,
        L = frame(fell + Math.PI / 2, Math.PI / 2 - 0.02, fell),
        lying = along([0.12 * H, 0.05 * H, 0.27 * H], L[1], -0.78 * H),
        long = 1.06 * H,
        snap = 0.4 * H,
        wide = (y: number) => (y > long - 0.12 * H ? 0.062 * H * Math.max(0, (long - y) / (0.12 * H)) : lerp(0.088 * H, 0.062 * H, y / (long - 0.12 * H))),
        put = (c: V3, f: V3[], q: V3): V3 => add(along(along(c, f[0], q[0]), f[1], q[1]), mul(f[2], q[2])),
        own = (p: V3, c: V3, f: V3[]): V3 => { const d = sub(p, c); return [dot(d, f[0]), dot(d, f[1]), dot(d, f[2])]; },
        /** One needle: `lo` to `hi` of it. */
        needle = (q: V3, lo: number, hi: number, k: number) => {
          const a = Math.abs(q[0]),
            b = Math.abs(q[2]),
            w = wide(clamp(q[1], 0, long)),
            // its edges are chipped, its faces hardly
            edge = smooth(0.55, 0.95, Math.min(a, b) / Math.max(w, 0.01));
          return Math.max(Math.max(a, b) - w + 0.01 * H * edge + 0.016 * H * edge * chips(mul(q, 9 / H), k), (lo > 0 ? lo - q[1] + 0.035 * H * chips(mul(q, 7 / H), 4) + 0.35 * q[0] : -0.2 * H - q[1]), (hi < long ? q[1] - hi + 0.035 * H * chips(mul(q, 7 / H), 4) - 0.35 * q[0] : q[1] - long)) * 0.95;
        },
        steps = (p: V3, c: V3, f: V3[]) => {
          const q = own(p, c, f);
          return Math.min(crate(q, [0, 0.02 * H, 0], [0.15 * H, 0.05 * H, 0.15 * H], frame(0, 0, 0), 0.02 * H), crate(q, [0, -0.06 * H, 0], [0.21 * H, 0.06 * H, 0.21 * H], frame(0, 0, 0), 0.02 * H)) + 0.012 * H * chips(mul(p, 6 / H), 2);
        };
      return {
        share: detail === 2 ? 0.86 : detail ? 0.86 : 1,
        f: (p) => Math.min(steps(p, foot[0], F[0]), steps(p, foot[1], F[1]), needle(own(p, foot[0], F[0]), 0, long, 3), needle(own(p, foot[1], F[1]), 0, snap, 5), needle(own(p, lying, L), 0.5 * H, long, 6)),
        look: (p, _n, open) => {
          // (gilded once, at the point)
          const y = own(p, foot[0], F[0])[1],
            z = own(p, lying, L)[1],
            tip = Math.max(p[2] < 0.12 * H && p[0] < 0 ? smooth(long - 0.13 * H, long - 0.115 * H, y) : 0, p[2] > 0.14 * H ? smooth(long - 0.13 * H, long - 0.115 * H, z) : 0),
            c = ramp(STONE, 0.5 + 0.2 * drift(mul(p, 3 / H), 9) + 0.16 * Math.sin((p[1] / H) * 21 + 2 * drift(mul(p, 2 / H), 3)));
          return mix(stained(c, p, H, ph, open), tone(GOLD, 0.9 + 0.25 * h1(Math.round(p[1] * 3))), 0.8 * tip * smooth(-0.35, 0.1, drift(mul(p, 6 / H), 5)));
        },
        more: (m) => {
          if (!detail) return;
          // what was cut in their faces, a column of signs that nobody reads now; blue is left in some
          const cell = 0.062 * H;
          for (const [c, f, lo, hi] of [[foot[0], F[0], 0.1 * H, long - 0.15 * H], [foot[1], F[1], 0.1 * H, snap - 0.09 * H], [lying, L, 0.6 * H, long - 0.15 * H]] as [V3, V3[], number, number][])
            for (const [ax, sg] of [[2, 1], [0, 1], [2, -1], [0, -1]] as [number, number][]) {
              const n = mul(f[ax], sg),
                on = (u: number, y: number): V3 => ((k) => put(c, f, ax ? [u * k, y, sg * (wide(y) + 0.002 * H)] : [sg * (wide(y) + 0.002 * H), y, u * k]))((0.85 * wide(y)) / (0.088 * H)),
                mark = (u0: number, u1: number, y0: number, y1: number, col: V3, lean = 0) => {
                  const q = [on(u0, y0), on(u1, y0), on(u1 + lean, y1), on(u0 + lean, y1)];
                  if (Math.min(...q.map((p) => p[1])) < 0.03 * H) return;
                  const i = q.map((p) => m.v(p, stained(col, p, H, ph, 1), n, 0, 0.7));
                  m.quad(i[0], i[1], i[2], i[3]);
                };
              for (let i = 0; lo + (i + 1) * cell < hi; i++) {
                const y = lo + i * cell,
                  e = Math.floor(h1(i * 3.3 + ax * 5 + sg + lo) * 6),
                  s = 0.042 * H,
                  a = h1(i * 7.1 + ax) < 0.35 ? mix(BLUE[1], STONE[1], 0.25) : tone(STONE[0], 0.95),
                  t = 0.0095 * H;
                if (detail === 1) { mark(-s * 0.8, s * 0.8, y + 0.012 * H, y + (e % 2 ? 0.028 : 0.044) * H, a); continue; }
                if (e < 2) { mark(-s, s, y + 0.008 * H, y + 0.008 * H + t, a); mark(-s, s, y + 0.03 * H, y + 0.03 * H + t, a); mark(e ? -s : s - t, e ? -s + t : s, y + 0.008 * H, y + 0.05 * H, a); }
                else if (e === 2) { mark(-t / 2, t / 2, y + 0.006 * H, y + 0.05 * H, a); mark(-s * 0.7, s * 0.7, y + 0.036 * H, y + 0.036 * H + t, a); }
                else if (e === 3) for (const k of [-1, 0, 1]) mark(k * 0.026 * H - t / 2, k * 0.026 * H + t / 2, y + 0.008 * H, y + 0.046 * H, a, 0.008 * H);
                else if (e === 4) { mark(-s, s * 0.2, y + 0.006 * H, y + 0.006 * H + t, a); mark(-s * 0.2 - t, -s * 0.2, y + 0.006 * H, y + 0.05 * H, a, 0.02 * H); mark(s * 0.4, s, y + 0.028 * H, y + 0.05 * H, a); }
                else { mark(-s * 0.55, s * 0.55, y + 0.01 * H, y + 0.044 * H, a); mark(-s * 0.55 + t, s * 0.55 - t, y + 0.01 * H + t, y + 0.044 * H - t, STONE[2]); }
              }
              // a line down each side of them
              if (detail > 1) for (const k of [-1, 1]) for (let y = lo; y + 0.12 * H < hi; y += 0.12 * H) mark(k * 0.052 * H - 0.0035 * H, k * 0.052 * H + 0.0035 * H, y, y + 0.118 * H, STONE[1]);
            }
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
          return stained(lost > 0.16 || Math.abs(n[1]) > 0.7 || p[2] < -0.05 * H ? tone(ramp(STONE, 0.35 + 0.4 * e), 0.98) : glaze, p0, H, ph, open);
        },
      };
    },
  },
  // a dome, tiled, half under and broken in on one side; the top of a slim tower leans by it
  {
    h: [8, 10],
    half: [1.02, 0.72],
    make: (H, R, ph, detail) => {
      const c: V3 = [-0.16 * H, 0, 0],
        r = 0.56 * H,
        up = norm([0.07, 1, 0.05]),
        tw = norm([0.17 + r_(R, 0, 0.05), 1, 0.05]),
        foot: V3 = [0.62 * H, -0.3 * H, 0.12 * H],
        /** How wide it is at a height (shares): full above its drum, then in to a point. */
        prof = (y: number) => (y < 0.12 ? 0.86 : y < 0.16 ? 0.95 : curve([[1, 0.16, 0], [1.05, 0.33, 0], [1.02, 0.51, 0], [0.9, 0.68, 0], [0.66, 0.85, 0], [0.3, 1.03, 0], [0.04, 1.2, 0]], clamp((y - 0.16) / 1.04))[0]),
        dome = (p: V3, thin: number) => {
          const q = sub(p, c),
            y = dot(q, up),
            a = along(q, up, -y),
            rr = Math.hypot(...a),
            w = Math.atan2(a[2], a[0]),
            rib = y > 0.16 * r && !thin ? 0.035 * r * Math.abs(Math.sin(w * 8)) : 0;
          return y > 1.19 * r ? Math.hypot(rr, y - 1.19 * r) : (rr - prof(y / r) * r + rib + thin) * 0.72;
        },
        hole: V3 = [c[0] + 0.42 * r, 0.72 * r, 0.8 * r],
        // square, with a gallery below its top; what was over that has gone
        side = frame(0.5, Math.hypot(tw[0], tw[2]), Math.atan2(tw[2], tw[0])),
        tower = (p: V3) => {
          const q = sub(p, foot),
            [x, y, z] = side.map((e) => dot(q, e)),
            t = y / H,
            w = Math.max(Math.abs(x), Math.abs(z)) / H,
            wall = w - (t > 0.8 && t < 0.86 ? 0.115 : t > 0.86 && t < 0.9 ? 0.13 : 0.085 + 0.012 * +(t > 0.66 && t < 0.69)),
            top = t - 1.02 - 0.1 * drift([x * 7 / H, 3, z * 7 / H], 5) - (0.1 * x) / (0.08 * H),
            arch = Math.min(Math.abs(x), Math.abs(z)) / H - 0.035;
          let d = Math.max(wall, top);
          // openings, one to a side, right through
          d = Math.max(d, -Math.max(arch, Math.abs(t - 0.96) - 0.035));
          if (detail) d = Math.max(d, -Math.max(arch + 0.012, Math.abs(t - 0.56) - 0.035, 0.05 - w));
          return d * H * 0.85;
        };
      return {
        f: (p) => {
          // where it fell in, its edge broken: one sees into the dark of it
          const g = sub(p, hole),
            gap = 0.33 * r * (1 + 0.55 * drift(mul(p, 6 / H), 2) + 0.35 * drift(mul(p, 15 / H), 3)) - Math.hypot(g[0], g[1] * 0.85, g[2] * 0.42);
          let d = wedge(dome(p, 0), Math.max(gap, -9), 0.004 * H);
          d = Math.min(d, bone(p, along(c, up, 1.12 * r), along(c, up, 1.42 * r), 0.03 * r, 0.012 * r), egg(p, along(c, up, 1.29 * r), [0.055 * r, 0.05 * r, 0.055 * r]), tower(p));
          if (detail) d += 0.008 * H * chips(mul(p, 8 / H), 5) * (p[1] < 0.95 * H ? 1 : 0.2);
          return d;
        },
        look: (p, n, open) => {
          const q = sub(p, c),
            y = dot(q, up) / r,
            w = Math.atan2(q[2], q[0]),
            near = Math.hypot(q[0], q[2]) < 1.15 * r,
            e = course(w * r + 40, p[1], 0.075 * H, 0.05 * H),
            inside = near && dome(p, 0) < -0.05 * r;
          if (inside) return mix(hex("#3b2f2b"), SAND, 0.45 * smooth(0.3, 0.9, n[1]) + 0.2 * e);
          const lost = drift(mul(p, 3.6 / H), 3) + 0.4 * drift(mul(p, 10 / H), 8) > 0.3;
          if (near && y > 1.1) return GOLD;
          if (near && y > 0.17) return stained(lost ? ramp(STONE, 0.3 + 0.35 * e) : mix(ramp(BLUE, 0.25 + 0.6 * e), GOLD, Math.abs(y - 0.24) < 0.03 ? 0.8 : 0), p, H, ph, open);
          const t = dot(sub(p, foot), tw) / H;
          return stained(near && y > 0.02 && y < 0.1 && Math.sin(w * 22) > 0 ? BLUE[1] : !near && (Math.abs(t - 0.74) < 0.045 || Math.abs(t - 0.42) < 0.03) ? BLUE[1] : ramp(STONE, 0.5 + 0.35 * e), p, H, ph, open);
        },
      };
    },
  },
  // an arcade that goes under: every arch lower than the last; one has fallen
  {
    h: [8, 9.5],
    half: [1.75, 0.42],
    make: (H, R, ph, detail) => {
      const slope = 0.24,
        gap = 0.56 * H,
        x0 = -1.32 * H,
        wind = r_(R, 0.1, 0.16),
        // (it bends a little on its way)
        z = (x: number) => wind * H * Math.sin((x / H) * 1.1);
      return {
        f: (p0) => {
          const p: V3 = [p0[0], p0[1] + slope * (p0[0] - x0), p0[2] - z(p0[0])];
          let d = boxOf([0.02 * H, 0.38 * H, 0], [1.6 * H, 0.52 * H, 0.1 * H], undefined, 0.015 * H)(p);
          // its cornices, above and where the arches spring
          d = Math.min(d, boxOf([0.02 * H, 0.86 * H, 0], [1.61 * H, 0.022 * H, 0.13 * H], undefined, 0.01 * H)(p), boxOf([0.02 * H, 0.94 * H, 0], [1.6 * H, 0.1 * H, 0.04 * H], undefined, 0.01 * H)(p));
          for (let i = 0; i < 5; i++) d = wedge(d, through(p, x0 + (0.35 + i) * gap, 0.195 * H, 0.52 * H), 0.006 * H);
          // piers stand out of the wall between them
          for (let i = 0; i < 6; i++) d = Math.min(d, boxOf([x0 + (i - 0.15) * gap, 0.36 * H, 0], [0.06 * H, 0.5 * H, 0.135 * H], undefined, 0.012 * H)(p));
          // the third has fallen
          const g = p[0] - (x0 + 2.36 * gap);
          d = Math.max(d, 0.23 * H * (1 + 0.5 * drift(mul(p, 6 / H), 2)) - Math.hypot(g, Math.max(0, 0.72 * H - p[1])));
          for (let k = 0; k < 5; k++) {
            const e = (j: number) => h1(k * 5.1 + j * 1.7 + ph);
            d = Math.min(d, crate(p0, [x0 + 2.36 * gap + (e(1) - 0.5) * 0.6 * H, 0.02 * H, (e(2) - 0.35) * 0.6 * H], [0.09 * H * (0.6 + e(3)), 0.06 * H, 0.07 * H], frame(e(4) * 6, 0.5 * e(5), e(6) * 6), 0.01 * H));
          }
          if (detail) d += 0.011 * H * chips(mul(p, 6 / H), 5) + 0.006 * H * smooth(0.2, 0.8, drift(mul(p, 4 / H), 6));
          return d;
        },
        look: (p0, n, open) => {
          const p: V3 = [p0[0], p0[1] + slope * (p0[0] - x0), p0[2]],
            e = course(p[0] + 9 * H, p[1], 0.15 * H, 0.075 * H);
          const i = Math.round((p[0] - x0) / gap - 0.35),
            q = through(p, x0 + (0.35 + i) * gap, 0.195 * H, 0.52 * H),
            wedges = q > -0.07 * H && p[1] > 0.52 * H;
          return stained(wedges ? (Math.sin(Math.atan2(p[1] - 0.52 * H, p[0] - (x0 + (0.35 + i) * gap)) * 11) > 0 ? mix(RED, STONE[2], 0.35) : STONE[4]) : ramp(STONE, 0.4 + 0.42 * e), p0, H, ph, open);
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
