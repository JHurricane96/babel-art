// The mountain that has come apart: one snow mountain in ten great pieces and some small ones, with sky between them, still in its old outline. The same beds run through all of them, as in the islands beside it (concept/models/
// painted-isles.ts, whose `hang` makes the rock under each piece); above, each is what the mountain was there: cliffs with ledges between them, meadow below, snow above. One river: from the snow over the edge of a high piece, down
// the steps of the next, through the air onto the meadow of the third and over its edge into the clouds. Trees and houses stand on the ground that is there, and are asked for nowhere else.
// Seen from the way, 800 m off and further, and never from behind. x to the side, y up from the height of the way at the islands' edge, z toward the way.
// (The first, of 25 December 2026, was a rough stand-in after the concept session's `apart`; the owner, 27 December: "Waterfalls are not good, I can see trees floating, buildings don't look great, etc.")
import { type V3, Mesh, clamp, cross, hex, lerp, mix, norm, rng, smooth, sub, tone, tube } from "../concept/models/mesh";
import { type Bed, DIM, LIGHT, hang } from "../concept/models/painted-isles";
import { facet, h1 } from "../concept/models/painted-kit";
import type { MeshData, Model, Params } from "../concept/models/types";
import { type Sheet, running } from "./running";

const TAU = 2 * Math.PI, CLOUD = -120,
  /** The same number for the same place, 0 to 1, softly from one to the next (without a sine: it is asked half a million times). */
  bits = (i: number, j: number, k: number) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; },
  soft3 = (x: number, y: number, z: number) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = x - i, b = y - j, c = z - k, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), w = c * c * (3 - 2 * c), row = (m: number, n: number) => { const p = bits(i, m, n); return p + (bits(i + 1, m, n) - p) * u; }, e = row(j, k), f = row(j, k + 1), g = e + (row(j + 1, k) - e) * v, h = f + (row(j + 1, k + 1) - f) * v; return g + (h - g) * w; },
  table = (ps: number[][], t: number) => { for (let i = 1; i < ps.length; i++) if (t <= ps[i][0]) return lerp(ps[i - 1][1], ps[i][1], clamp((t - ps[i - 1][0]) / (ps[i][0] - ps[i - 1][0]))); return ps[ps.length - 1][1]; };

// ---- the whole mountain, before it broke
/** How far out it goes at a height: a broad foot, a meadow round it at 50, a shelf at 200, and a horn. */
const PROFILE = [[-170, 352], [-40, 338], [30, 318], [46, 304], [62, 240], [112, 212], [172, 182], [190, 170], [206, 134], [262, 112], [300, 98], [330, 80], [385, 49], [440, 20], [474, 4]],
  /** Its ridges (angle, how far they stand out). */
  RIDGES = [[1.28, 0.2], [2.36, 0.24], [0.2, 0.26], [3.35, 0.2], [4.4, 0.2], [5.5, 0.2]],
  turned = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)),
  /** The beds of all of it, from the top down, uneven, light and dark by turns as a rule. */
  BEDS: Bed[] = (() => {
    const out: Bed[] = []; let y = 476, light = true;
    for (let i = 0; y > -176; i++) {
      const k = h1(i * 2.7 + 1.9), q = h1(i * 5.3 + 0.7), d = y > 190 ? (light ? 6 + 24 * q ** 2 : 14 + 20 * q) : light ? 8 + 25 * q ** 1.8 : 6 + 14 * q ** 1.3, c = mix(light ? LIGHT[Math.floor(k * 5)] : DIM[Math.floor(k * 4)], light ? DIM[1] : LIGHT[4], 0.25 * h1(i * 9.1));
      out.push({ b: y, a: (y -= d), c, hard: light ? 0.55 + 0.45 * k : 0.35 * k, i }); if (h1(i * 7.7 + 4) < 0.86) light = !light;
    }
    return out;
  })(),
  /** Where bed `b`'s cliff stands, seen from the middle at an angle: bays and noses of its own, so that its ledge is broad here and gone there. */
  sharp = (b: Bed, a: number) => {
    const y = (b.a + b.b) / 2, R = table(PROFILE, y), high = smooth(120, 330, y); let s = 0;
    for (const [w, k] of RIDGES) s = Math.max(s, k * (1 + 0.9 * high) * Math.max(0, 1 - Math.abs(turned(a - w)) / 0.46) ** 0.9);
    const c = Math.cos(a), t = Math.sin(a);
    return R * (0.93 + s) + (0.3 + 0.7 * smooth(20, 150, R)) * (62 * (soft3(c * R * 0.017 + 9, y / 210, t * R * 0.017 + 5) - 0.5) + 24 * (soft3(c * R * 0.045 + 3, b.i * 0.9, t * R * 0.045) - 0.5) + 7 * (h1(Math.floor((a * R) / 17 + b.i * 0.41) * 2.9 + b.i * 1.7) - 0.5));
  },
  /** (worked out once for every bed, at 720 angles) */
  known = new Map<number, Float32Array>(),
  edge = (b: Bed, a: number) => { let l = known.get(b.i); if (!l) known.set(b.i, (l = Float32Array.from({ length: 720 }, (_, i) => sharp(b, (i / 720) * TAU)))); const x = ((((a / TAU) % 1) + 1) % 1) * 720, i = Math.floor(x); return lerp(l[i % 720], l[(i + 1) % 720], x - i); };

// ---- its pieces
interface Piece {
  /** Where it was (its middle, seen from above), at what height it is broadest, how high it goes, how far down its rock hangs. */ x: number; z: number; rim: number; top: number; low: number;
  /** Where it has gone. */ to: V3; tier: number; /** Where its lowest point hangs, from its middle. */ tip: [number, number]; /** How it settled: how much its beds rise to the side and toward us (m a metre). */ dip: [number, number];
}
const P_ = (tier: number, x: number, z: number, rim: number, top: number, low: number, to: V3, tip: [number, number], dip: [number, number]): Piece => ({ tier, x, z, rim, top, low, to, tip, dip }),
  PIECES: Piece[] = [
    P_(0, -262, 40, 30, 92, -112, [-78, -10, 16], [30, 10], [0.05, -0.02]), P_(0, -112, 205, 40, 104, -100, [-40, -30, 52], [-26, -20], [-0.035, -0.02]), P_(0, 92, 220, 34, 88, -120, [30, -20, 60], [24, -26], [0.03, -0.05]), P_(0, 246, 84, 44, 126, -96, [80, -34, 24], [-34, 0], [-0.06, -0.02]),
    P_(1, -122, 26, 104, 226, 26, [-66, 44, 10], [24, 0], [0.07, 0]), P_(1, 8, 128, 96, 184, 26, [2, 34, 40], [-18, -14], [-0.03, -0.05]), P_(1, 126, 14, 112, 216, 38, [74, 62, 6], [-20, 6], [-0.06, 0.02]),
    P_(2, -46, 18, 212, 300, 156, [-30, 122, 6], [12, 0], [0.15, 0.03]), P_(2, 54, 40, 198, 262, 138, [36, 98, 18], [-14, -6], [-0.13, -0.06]),
    P_(3, 4, 4, 298, 470, 252, [6, 188, 2], [8, -4], [-0.2, -0.06]),
  ],
  /** What each tier leaves out in its middle: that lies behind the others, and there is sky. */
  HOLE: (V3 | undefined)[] = [[0, 0, 6], [0, 0, -70], undefined, undefined];
/** How far a piece reaches from (x, z) at angle `a`, in bed `b`: to the mountain's own side, or to where it broke from its neighbours. The cracks open a little upward; along them each bed stands a little further out or in, in blocks. */
function reach(p: Piece, k: number, b: Bed, x: number, z: number, a: number): number {
  const c = Math.cos(a), s = Math.sin(a), y = (b.a + b.b) / 2, inside = (r: number) => { const X = x + c * r, Z = z + s * r; return edge(b, Math.atan2(Z, X)) - Math.hypot(X, Z); };
  let r = 0; if (inside(0) <= 0) return 0;
  while (r < 420 && inside(r + 14) > 0) r += 14;
  let hi = r + 14; for (let i = 0; i < 4; i++) { const q = (r + hi) / 2; inside(q) > 0 ? (r = q) : (hi = q); }
  const wall = (X: number, Z: number) => {
    const u = p.x - X, v = p.z - Z, l = Math.hypot(u, v), n = [-u / l, -v / l], far = (((X + p.x) / 2 - x) * n[0] + ((Z + p.z) / 2 - z) * n[1]) - 1 - 0.1 * Math.max(0, y - p.rim), cs = c * n[0] + s * n[1]; if (cs <= 0.02) return;
    const q = far / cs, along = (x + c * q) * n[1] - (z + s * q) * n[0], w = q - (13 * (soft3(along / 34 + k, y / 60, 2.2) - 0.35) + 5 * (h1(Math.floor(along / 15 + b.i * 0.37) * 3.7 + b.i * 1.3) - 0.5) + 5 * (0.5 - b.hard)) / Math.max(0.5, cs);
    if (w < r) r = Math.max(2, w);
  };
  PIECES.forEach((q, j) => { if (j !== k && q.tier === p.tier) wall(q.x, q.z); });
  const h = HOLE[p.tier]; if (h) wall(h[0], h[2]);
  return r;
}

// ---- its ground: every patch of it on which something can stand, so that nothing is ever put where there is none
interface Patch { q: V3[]; /** Which piece. */ k: number; /** How high it was on the whole mountain. */ y: number; up: number; /** How near its outer side is to the edge (0: at it), and how broad the ledge is (m). */ out: number; wide: number }
const TURF = ["#a3b45c", "#8fa552", "#b9b86a"].map(hex), SNOW = hex("#f4f6fc"), SCREE = hex("#a8988c"), COOL = hex("#a59aa6"), STAIN = hex("#6d5652"), GLOOM = hex("#5a5068"),
  snowy = (p: V3) => smooth(150, 205, p[1] + 60 * (soft3(p[0] / 40, 7.7, p[2] / 40) - 0.5)),
  /** How much snow holds on a face that looks up so far: on all but the steepest, and there rock comes through in places. */
  white = (p: V3, up: number) => smooth(0.2, 0.42, up) * smooth(150, 230, p[1]) * smooth(0.2, 0.34, soft3((p[0] + 0.5 * p[1]) / 24, p[1] / 34 + 4, p[2] / 24)),
  /** What lies on a ledge: turf, higher up scree, then snow. */
  lies = (p: V3, up: number): V3 => {
    const w = soft3(p[0] / 13, 3.3, p[2] / 13), s = snowy(p), g = mix(TURF[0], w > 0.5 ? TURF[1] : TURF[2], Math.abs(2 * w - 1)), stony = Math.max(smooth(110, 165, p[1] + 40 * (w - 0.5)), smooth(0.8, 0.6, up));
    return mix(mix(g, SCREE, 0.85 * stony), SNOW, s);
  },
  /** The rock's own colour, a little cooler high up; what looks up on it carries what lies there. */
  skin = (p: V3, own: V3, up: number): V3 => {
    const c = mix(mix(own, COOL, 0.3 * smooth(150, 330, p[1])), STAIN, 0.3 * smooth(0.55, 0.85, soft3(p[0] / 9, p[1] / 80, p[2] / 9)) * (up > 0.4 ? 0 : 1)), k = Math.max(smooth(0.35, 0.7, up), white(p, up));
    return tone(mix(mix(c, lies(p, up), k * (p[1] > 0 ? 1 : 0.5)), GLOOM, 0.3 * smooth(-0.15, -0.8, up)), 0.9 + 0.2 * soft3(p[0] / 21, p[1] / 14, p[2] / 21));
  };

export const cloven: Model = (_s, P: Params) => {
  const fine = Number(P.detail ?? 1) > 0, rock = new Mesh("solid", true), ground: Patch[] = [], brims: V3[][] = [];
  PIECES.forEach((p, k) => {
    const from = rock.pos.length, first = ground.length, big = p.tier === 0 ? 1 : [1, 0.85, 0.7, 0.62][p.tier], rimBed = BEDS.find((b) => b.a <= p.rim)!, below = BEDS.filter((b) => b.a < p.rim && b.b > p.low).map((b) => ({ ...b, b: Math.min(b.b, p.rim), a: Math.max(b.a, p.low) })),
      R: number[] = [], N = 72, rimOf = (a: number) => { const x = ((((a / TAU) % 1) + 1) % 1) * N, i = Math.floor(x); return lerp(R[i % N], R[(i + 1) % N], x - i); }; for (let i = 0; i < N; i++) R.push(reach(p, k, rimBed, p.x, p.z, (i / N) * TAU));
    // the rock beneath: as an island's
    const n = Math.round((fine ? [84, 74, 58, 52] : [24, 22, 18, 16])[p.tier]), end = p.low, few = fine ? below : below.filter((_, i) => i % 2 === 0).map((b, i, l) => ({ ...b, a: l[i + 1]?.b ?? end })),
      hung = hang(rock, { n, lobes: 7, rows: fine ? 2 : 1, ph: k * 2.3 + 0.7, u: 2.1 * big, tip: [p.x + p.tip[0], p.z + p.tip[1]], deep: Math.atan2(p.tip[1], p.tip[0]) + 0.5, end, top: () => p.rim, rim: (a) => { const r = rimOf(a); return [p.x + Math.cos(a) * r, p.z + Math.sin(a) * r]; }, shape: p.tier ? [[0, 1], [0.4, 0.98], [0.62, 0.9], [0.8, 0.72], [0.93, 0.46], [1, 0.26], [1.2, 0.05]] : [[0, 1], [0.35, 0.99], [0.52, 0.93], [0.68, 0.8], [0.82, 0.6], [0.93, 0.36], [1, 0.18], [1.2, 0.04]], beds: few, skin: (q, own, up) => skin(q, own, q[1] > 130 ? Math.min(up, 0.2) : up), open: (_q, up) => (up < -0.4 ? 0.62 : 0.94) });
    // what stands on it: cliffs and ledges, as high as this piece of the mountain goes
    const A = hung.A, M = A.length, level = (y: number, a: number, j: number) => y + 2.6 * (soft3(Math.cos(a) * 4 + k, j * 2.3, Math.sin(a) * 4) - 0.5);
    let ring = hung.rows[0], x = p.x, z = p.z, last = Infinity;
    /** A band from one ring to the next. `b`: the bed it is the face of; none: a ledge. */
    const band = (lo: V3[], hi: V3[], b?: Bed) => {
      const face = lo.map((q, i) => { const j = (i + 1) % M, n = cross(sub(hi[i], lo[j]), sub(hi[j], q)), l = Math.hypot(...n); return (l < 1e-5 ? [0, 1, 0] : [n[0] / l, n[1] / l, n[2] / l]) as V3; });
      for (let i = 0; i < M; i++) {
        const j = (i + 1) % M, f = face[i], soft = (g: V3): V3 => (f[0] * g[0] + f[1] * g[1] + f[2] * g[2] > 0.5 ? norm([f[0] * 1.4 + g[0], f[1] * 1.4 + g[1], f[2] * 1.4 + g[2]]) : f), l = soft(face[(i + M - 1) % M]), r = soft(face[j]), q = [lo[i], lo[j], hi[j], hi[i]], wide = Math.hypot(q[3][0] - q[0][0], q[3][2] - q[0][2]);
        if (Math.hypot(...sub(q[0], q[1])) < 0.05 && Math.hypot(...sub(q[3], q[2])) < 0.05) continue;
        const flat = !b && f[1] > 0.62, snow = b && b.hard < 0.5 && q[0][1] > 180, block = b ? Math.floor(i / 2.2 + b.i * 0.41) : 0, up = snow ? Math.max(f[1], 0.42) : f[1], own = b && !snow ? 0.88 + 0.24 * h1(block * 3.1 + b.i * 1.9 + k) : 1, split = (e: number) => (b && !snow && e % 3 === 0 && Math.floor((i - 1) / 2.2 + b.i * 0.41) !== block ? 0.76 : 1), c = (w: V3) => (b ? tone(skin(w, b.c, up), own) : flat ? tone(lies(w, f[1]), 0.92 + 0.16 * soft3(w[0] / 9, 5.5, w[2] / 9)) : skin(w, DIM[(k + i) % 4], f[1])), lit = (w: V3, n: V3): V3 => { const s = b ? white(w, up) : 0; return s > 0.05 ? norm([n[0], n[1] + 1.5 * s, n[2]]) : n; }, v = q.map((w, e) => rock.v(w, tone(c(w), split(e)), lit(w, e === 0 || e === 3 ? l : r), 0, b && !snow ? 0.93 : 1));
        rock.quad(v[0], v[1], v[2], v[3]);
        if (flat || (p.tier === 2 && f[1] > 0.2)) ground.push({ q, k, y: q[0][1], up: f[1], out: 0, wide });
      }
    };
    const above = BEDS.filter((b) => b.a >= p.rim - 4 && b.b <= p.top + 8).reverse(), lean = p.tier === 3 ? 0.14 : 0;
    const step = (to: V3[], rows: number) => { const from = ring; for (let r = 1; r <= rows; r++) { const u = r / rows, next = from.map((q, i): V3 => { const w = mix(q, to[i], u); return [w[0], w[1] + (r < rows ? 2.4 * (soft3(w[0] / 17, 1.1, w[2] / 17) - 0.5) : 0), w[2]]; }); band(ring, next); ring = next; } };
    for (const [j, b] of above.entries()) {
      // (its middle goes with the mountain's side, inward as it rises)
      let r = A.map((a) => reach(p, k, b, x, z, a)); if (r.some((q) => q <= 0)) break;
      const mx = r.reduce((s, q, i) => s + Math.cos(A[i]) * q, 0) / M, mz = r.reduce((s, q, i) => s + Math.sin(A[i]) * q, 0) / M; x += 0.8 * mx, z += 0.8 * mz; r = A.map((a) => reach(p, k, b, x, z, a));
      const mean = r.reduce((s, q) => s + q, 0) / M; if (r.some((q) => q <= 0) || mean < (p.tier === 3 ? 13 : 5)) break;
      // (high up no bed stands out over the snow below it)
      if (j && b.a > 190) r = r.map((q, i) => Math.max(2, Math.min(q, Math.hypot(ring[i][0] - x - lean * (b.a - p.rim), ring[i][2] - z) + (p.tier === 3 ? -0.6 : 3 * h1(b.i * 3.1) - 0.6))));
      const h = b.b - b.a, high = smooth(150, 230, b.a), back = b.hard < 0.5 ? high : 0, tilt = lean * (b.a - p.rim), at = (i: number, y: number, inward: number): V3 => { const q = Math.max(1.5, r[i] - inward); return [x + tilt + Math.cos(A[i]) * q, y, z + Math.sin(A[i]) * q]; },
        foot = A.map((a, i) => at(i, level(b.a, a, b.i), 0)), brow = A.map((a, i) => at(i, level(lerp(b.a, b.b, b.hard > 0.5 ? 0.82 - 0.2 * high : lerp(0.66, 0.96, back)), a, b.i + 0.5), (b.hard > 0.5 ? 0.06 + 0.12 * high : lerp(0.16, 0.52, back)) * h));
      step(foot, fine && last - mean > 22 ? 4 : 1); {
        // (a face of snow has hollows and ribs of its own: some rows between its foot and its brow)
        const rows = fine && back > 0.5 ? Math.min(3, Math.round(h / 10) + 1) : 1; let was = foot;
        for (let e = 1; e <= rows; e++) { const to = e === rows ? brow : foot.map((q, i): V3 => { const w = mix(q, brow[i], e / rows), o = 3.4 * (soft3(w[0] / 17 + 4, w[1] / 14, w[2] / 17) - 0.6); return [w[0] + Math.cos(A[i]) * o, w[1] + 4 * (soft3(w[0] / 14, 8.8 + e, w[2] / 14) - 0.5), w[2] + Math.sin(A[i]) * o]; }); band(was, to, b); was = to; }
      }
      ring = brow; last = mean;
    }
    // its top: a shelf that rises a little toward where the rest of the mountain was; the horn ends in a point
    const [cx, cz] = [ring.reduce((s, q) => s + q[0], 0) / M, ring.reduce((s, q) => s + q[2], 0) / M], y0 = ring.reduce((s, q) => s + q[1], 0) / M, wide = ring.reduce((s, q) => s + Math.hypot(q[0] - cx, q[2] - cz), 0) / M, rise = p.tier === 3 ? 1.9 * wide : 0.2 * wide, base = ring;
    for (const f of fine && wide > 20 ? [0.86, 0.66, 0.42, 0.18, 0] : [0.5, 0]) { const next = base.map((q): V3 => { const X = lerp(cx, q[0], f), Z = lerp(cz, q[2], f); return [X, lerp(y0, q[1], f) + rise * (1 - f ** 1.3) + (p.tier === 3 ? 0 : 0.16 * (1 - f) * (cz - Z)) + (f && p.tier < 3 ? 5 * (soft3(X / 26, 9.9, Z / 26) - 0.5) : 0), Z]; }); band(ring, next); ring = next; }
    const gone = (q: V3): V3 => [q[0] + p.to[0], q[1] + p.to[1] + p.dip[0] * (q[0] - p.x) + p.dip[1] * (q[2] - p.z), q[2] + p.to[2]];
    for (let i = from; i < rock.pos.length; i += 3) [rock.pos[i], rock.pos[i + 1], rock.pos[i + 2]] = gone([rock.pos[i], rock.pos[i + 1], rock.pos[i + 2]]);
    for (const g of ground.slice(first)) g.q = g.q.map(gone); brims.push(hung.rows[0].map(gone));
  });

  /** How high the ground of piece `k` lies at a place, and which way it falls; undefined where there is none (a cliff, or the air). */
  const CELL = 16, squares = new Map<number, { a: V3; b: V3; c: V3; g: Patch; d: number }[]>(), square = (k: number, x: number, z: number) => k + 10 * (Math.floor(x / CELL) + 100 + 200 * (Math.floor(z / CELL) + 100)),
    at = (k: number, x: number, z: number): { y: number; g: Patch } | undefined => {
      let y = -1e9, on: Patch | undefined;
      for (const t of squares.get(square(k, x, z)) ?? []) { const u = ((t.b[2] - t.c[2]) * (x - t.c[0]) + (t.c[0] - t.b[0]) * (z - t.c[2])) / t.d, v = ((t.c[2] - t.a[2]) * (x - t.c[0]) + (t.a[0] - t.c[0]) * (z - t.c[2])) / t.d; if (u < 0 || v < 0 || u + v > 1) continue; const h = u * t.a[1] + v * t.b[1] + (1 - u - v) * t.c[1]; if (h > y) (y = h), (on = t.g); }
      return on && { y, g: on };
    };
  for (const g of ground) for (const [a, b, c] of [[g.q[0], g.q[1], g.q[2]], [g.q[0], g.q[2], g.q[3]]]) {
    const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(d) < 1e-6) continue; const t = { a, b, c, g, d }, [x0, x1, z0, z1] = [Math.min(a[0], b[0], c[0]), Math.max(a[0], b[0], c[0]), Math.min(a[2], b[2], c[2]), Math.max(a[2], b[2], c[2])].map((v) => Math.floor(v / CELL));
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const q = square(g.k, (i + 0.5) * CELL, (j + 0.5) * CELL), l = squares.get(q); l ? l.push(t) : squares.set(q, [t]); }
  }

  // ---- the river: it springs from the snow of a high piece and follows the ground, over every ledge, as far as that goes
  const runs: Sheet[] = [], wet: [number, number][] = [], sheet = (l: { p: V3; w: number; far: number; k?: number }[], side: [number, number], cols = 4) => {
      const dir: V3 = [side[0], 0, side[1]];
      runs.push({ wide: l[0].w / 2.4, far: (q) => l[Math.round(q * (l.length - 1))].far, to: [-0.2 * dir[2], 0.5, 0.85], p: l.map(({ p, w, k }) => Array.from({ length: cols + 1 }, (_, e): V3 => { const u = (e / cols - 0.5) * w, x = p[0] + dir[0] * u, z = p[2] + dir[2] * u; return [x, k === undefined ? p[1] : Math.max(p[1], (at(k, x, z)?.y ?? -1e9) + 0.5), z]; })) });
    },
    /** No tree or house stands before a fall: one is to see where it comes down. */
    clear = (x: number, z: number) => { for (const d of [10, 20, 30]) wet.push([x, z + d]); },
    /** Through the air, as what runs falls: from `a` to `b`. */
    fall = (a: V3, b: V3, w0: number, w1: number, far0: number, far1: number, n: number) => Array.from({ length: n + 1 }, (_, j) => { const u = (j / n) ** 0.8; return { p: [lerp(a[0], b[0], u ** 0.55), lerp(a[1], b[1], u * u), lerp(a[2], b[2], u ** 0.55)] as V3, w: lerp(w0, w1, u), far: lerp(far0, far1, u) }; }),
    /** Over the ground of piece `k` from a place in a direction, till it has left it; gives where. */
    course = (k: number, from: [number, number], az: number, w: number): { p: V3; out: [number, number] } | undefined => {
      const out: [number, number] = [Math.cos(az), Math.sin(az)], side: [number, number] = [-out[1], out[0]], l: { p: V3; w: number; far: number; k?: number }[] = []; let last: V3 | undefined, gap = 0;
      for (let t = 0; t < 260 && gap < 34; t += 2.5) {
        const m = 5 * Math.sin(t / 15 + k) * smooth(0, 14, t), x = from[0] + out[0] * t + side[0] * m, z = from[1] + out[1] * t + side[1] * m, g = at(k, x, z); if (!g || (last && g.y > last[1] + 4)) { gap += 2.5; continue; }
        gap = 0; const p: V3 = [x, g.y + 0.7, z]; wet.push([x, z]);
        // (where it lands it is white, and broader)
        const white = l.length < 6 ? 0.3 * (1 - l.length / 6) : 0;
        if (last && last[1] - p[1] > 5) { const h = last[1] - p[1]; clear(x, z); l.push(...fall(last, p, w, w * 1.25, 0.06, 0.2 + 0.0015 * h, Math.max(3, Math.round(h / 7))).slice(1)); } else l.push({ p, w: w * (1 + 1.6 * white), far: 0.02 + white, k });
        last = p;
      }
      // (and out past the brim, whose rock stands out a little under it, before it falls)
      if (last) { const c = last, over = brims[k].reduce((m, q) => { const X = q[0] - c[0], Z = q[2] - c[2]; return Math.abs(X * side[0] + Z * side[1]) < 9 ? Math.max(m, X * out[0] + Z * out[1]) : m; }, 0) + 4; for (const u of [0.5, 1]) l.push({ p: [c[0] + out[0] * over * u, c[1] - 0.35 * over * u * u, c[2] + out[1] * over * u], w, far: 0.05 }); last = l[l.length - 1].p; sheet(l, side); }
      return last && { p: last, out };
    },
    /** From where it leaves one piece down onto the next. */
    plunge = (a: { p: V3; out: [number, number] }, k: number, w: number): [number, number] | undefined => { for (let d = 11; d < 60; d += 3) { const x = a.p[0] + a.out[0] * d, z = a.p[2] + a.out[1] * d, g = at(k, x, z); if (g) { clear(x, z); const h = a.p[1] - g.y; sheet(fall(a.p, [x, g.y + 0.6, z], w, w * 1.5, 0.05, 0.16 + 0.0016 * h, fine ? Math.round(h / 8) + 3 : 5), [-a.out[1], a.out[0]]); return [x, z]; } } return undefined; };
  {
    const one = course(8, [PIECES[8].x + 24, PIECES[8].z + 28], 1.75, 7), a = one && plunge(one, 5, 7), two = a && course(5, a, 1.35, 9), b = two && plunge(two, 2, 9), three = b && course(2, b, 1.2, 10);
    if (three) { const e = three.p; sheet(fall(e, [e[0] + three.out[0] * 26, CLOUD - 14, e[2] + three.out[1] * 26], 11, 24, 0.05, 0.75, fine ? 18 : 6), [-three.out[1], three.out[0]]); }
    if (P.say) console.log("river", { one, a, two, b, three });
  }

  // ---- who lives there: a village by the river, a few farms, a monastery on a cliff, and bridges from each piece of the foot to the next
  const H = new Mesh("solid", true), lit = new Mesh("emissive", true), built: { x: number; z: number; r: number }[] = [], R = rng(9), WALL = ["#f3e6d0", "#ead8bc", "#e8dcc8"].map(hex), WOOD = ["#8a5f45", "#77503c", "#94694a"].map(hex), ROOF = ["#c26a4c", "#ad5a45", "#cc8060", "#94706a"].map(hex),
    /** A house with a gable: `l` along its ridge, `w` across, walls `h` high, its ridge `peak` above them; its lower part plaster, its upper wood. It stands in the slope: its walls go down as far as the ground does. */
    house = (c: V3, az: number, l: number, w: number, h: number, peak: number, wall: V3, wood: V3 | undefined, roof: V3, deep = 7) => {
      const u: V3 = [Math.cos(az), 0, Math.sin(az)], v: V3 = [-u[2], 0, u[0]], pt = (a: number, y: number, b: number): V3 => [c[0] + u[0] * a * l * 0.5 + v[0] * b * w * 0.5, c[1] + y, c[2] + u[2] * a * l * 0.5 + v[2] * b * w * 0.5], mid = wood ? 0.45 * h : h;
      for (const [a0, b0, a1, b1, n] of [[-1, 1, 1, 1, v], [1, -1, -1, -1, [-v[0], 0, -v[2]]], [1, 1, 1, -1, u], [-1, -1, -1, 1, [-u[0], 0, -u[2]]]] as [number, number, number, number, V3][]) {
        facet(H, [pt(a0, -deep, b0), pt(a1, -deep, b1), pt(a1, mid, b1), pt(a0, mid, b0)], n, wall); if (wood) facet(H, [pt(a0, mid, b0), pt(a1, mid, b1), pt(a1, h, b1), pt(a0, h, b0)], n, wood);
        // (a window or two on the sides one can see)
        if (n[2] > 0.3) for (const q of l > 13 && a0 !== a1 ? [0.27, 0.68] : [0.5]) { const o = 0.12, W = (e: number, y: number): V3 => { const s = pt(lerp(a0, a1, e), y, lerp(b0, b1, e)); return [s[0] + n[0] * o, s[1], s[2] + n[2] * o]; }, d = 1.1 / (a0 === a1 ? w : l); facet(lit, [W(q - d, 0.5 * h), W(q + d, 0.5 * h), W(q + d, 0.5 * h + 2.6), W(q - d, 0.5 * h + 2.6)], n, hex("#5c4a3c")); }
      }
      for (const a of [-1, 1]) facet(H, [pt(a, h, -1), pt(a, h, 1), pt(a, h + peak, 0)], [u[0] * a, 0, u[2] * a], wood ?? wall);
      for (const b of [-1, 1]) facet(H, [pt(-1.14, h - 0.24 * peak, b * 1.24), pt(1.14, h - 0.24 * peak, b * 1.24), pt(1.14, h + peak, 0), pt(-1.14, h + peak, 0)], [v[0] * b * peak, 0.5 * w, v[2] * b * peak], roof);
      built.push({ x: c[0], z: c[2], r: 0.6 * Math.max(l, w) });
    },
    tower = (c: V3, az: number, w: number, h: number, peak: number, wall: V3, roof: V3, deep = 5) => {
      const pt = (e: number, r: number, y: number): V3 => [c[0] + Math.cos(az + (e * TAU) / 4) * r, c[1] + y, c[2] + Math.sin(az + (e * TAU) / 4) * r], r = w * 0.707;
      for (let e = 0; e < 4; e++) { const n: V3 = [Math.cos(az + ((e + 0.5) * TAU) / 4), 0, Math.sin(az + ((e + 0.5) * TAU) / 4)]; facet(H, [pt(e, r, -deep), pt(e + 1, r, -deep), pt(e + 1, r * 0.95, h), pt(e, r * 0.95, h)], n, wall); facet(H, [pt(e, r * 1.18, h - 0.5), pt(e + 1, r * 1.18, h - 0.5), [c[0], c[1] + h + peak, c[2]]], [n[0], w / peak, n[2]], roof); if (n[2] > 0.3) facet(lit, [pt(e + 0.4, r * 0.98, h * 0.8), pt(e + 0.6, r * 0.98, h * 0.8), pt(e + 0.6, r * 0.98, h * 0.8 + 3), pt(e + 0.4, r * 0.98, h * 0.8 + 3)], n, hex("#5c4a3c")); }
      built.push({ x: c[0], z: c[2], r: w });
    },
    /** The most level place of piece `k` near one that is asked for: with room for `r` round it on that same ground, clear of water and of what is built. */
    room = (k: number, x: number, z: number, r: number, far: number, gap = 1.5, high = -1e9): { p: V3; az: number } | undefined => {
      let best = 1e9, got: { p: V3; az: number } | undefined;
      for (let i = 0; i < 260; i++) {
        const d = far * Math.sqrt(i / 260), a = i * 2.4, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, m = at(k, X, Z); if (!m || m.g.up < 0.62 || built.some((b) => Math.hypot(b.x - X, b.z - Z) < b.r + r + gap) || wet.some(([u, v]) => Math.hypot(u - X, v - Z) < r + 8)) continue;
        const s = [at(k, X + r, Z), at(k, X - r, Z), at(k, X, Z + r), at(k, X, Z - r)].map((q) => q?.y); if (s.some((y) => y === undefined)) continue; const [e, w, n, o] = s as number[], steep = Math.hypot(e - w, n - o) / (2 * r), rough = Math.max(...(s as number[])) - Math.min(...(s as number[])); if (steep > 0.42) continue;
        if (m.g.y < high) continue; const cost = d + 60 * steep + 2 * rough; if (cost < best) (best = cost), (got = { p: [X, m.y, Z], az: Math.atan2(o - n, w - e) });
      }
      return got;
    },
    farm = (k: number, x: number, z: number, far: number, big = 1) => { const l = (13 + 6 * R()) * big, w = (9.5 + 2 * R()) * big, g = room(k, x, z, 0.64 * l + 1, far, 0.5); if (g) house(g.p, g.az + (R() < 0.7 ? Math.PI / 2 : 0) + 0.3 * (R() - 0.5), l, w, (6 + 2.5 * R()) * big, (4.6 + 1.6 * R()) * big, WALL[Math.floor(R() * 3)], R() < 0.75 ? WOOD[Math.floor(R() * 3)] : undefined, ROOF[Math.floor(R() * 4)]); return g; };
  const say = (what: string, o: unknown) => P.say && console.log(what, o);
  {
    // (the middle of the village: where the river has come down on the meadow, on its right bank as one sees it)
    const m: [number, number] = [PIECES[2].x + PIECES[2].to[0] + 34, PIECES[2].z + PIECES[2].to[2] + 62], c = room(2, m[0], m[1], 11, 60);
    if (c) { house(c.p, 0.12, 24, 12, 11, 9, WALL[0], undefined, ROOF[1]); const t = c.p[0] - 16, y = at(2, t, c.p[2])?.y ?? c.p[1]; tower([t, y, c.p[2]], Math.PI / 4 + 0.12, 8, 25, 15, WALL[0], ROOF[1]); for (let i = 0; i < 16; i++) farm(2, c.p[0], c.p[2], 105); }
    for (const [x, z, n] of [[42, 62, 3], [-46, 52, 1], [10, -30, 2]]) for (let i = 0; i < n; i++) farm(1, PIECES[1].x + PIECES[1].to[0] + x, PIECES[1].z + PIECES[1].to[2] + z, 50);
    for (let i = 0; i < 4; i++) farm(3, PIECES[3].x + PIECES[3].to[0] - 10, PIECES[3].z + PIECES[3].to[2] + 40, 90);
    for (let i = 0; i < 3; i++) farm(0, PIECES[0].x + PIECES[0].to[0] + 10, PIECES[0].z + PIECES[0].to[2] + 40, 90);
    // (the monastery: on the front edge of the right shoulder, against the sky)
    const q = room(6, PIECES[6].x + PIECES[6].to[0] + 90, PIECES[6].z + PIECES[6].to[2] + 40, 11, 90, 0, 150);
    if (q) { const [x, y, z] = q.p; house([x, y, z], 0.1, 30, 14, 15, 9, WALL[0], undefined, ROOF[1], 12); tower([x + 19, y, z + 1], Math.PI / 4 + 0.1, 10, 31, 13, WALL[2], ROOF[1], 21); house([x - 21, y - 1, z + 2], 0.1, 14, 11, 9, 6, WALL[1], undefined, ROOF[2], 12); }
    say("houses", { village: c, monastery: q, all: built.length });
  }
  // (the bridges: where two edges lie nearest one another and about as high; rope, planks, and a post at each end)
  const rims = PIECES.slice(0, 4).map((_, k) => { const l: V3[] = []; for (const g of ground) if (g.k === k && g.y < PIECES[k].rim + 9) l.push(mix(mix(g.q[0], g.q[1], 0.5), mix(g.q[3], g.q[2], 0.5), Math.min(0.5, 3 / Math.max(1, g.wide)))); return l.filter((p) => !wet.some(([u, v]) => Math.abs(u - p[0]) < 12 && Math.abs(v - p[2]) < 12)); }), roads: [V3, number][] = [];
  for (const [i, j] of [[0, 1], [1, 2], [2, 3]]) {
    let best = 1e9, A: V3 | undefined, B: V3 | undefined; for (const a of rims[i]) for (const b of rims[j]) { const c = Math.hypot(a[0] - b[0], a[2] - b[2]) + 4 * Math.abs(a[1] - b[1]) - 0.25 * Math.min(a[2], b[2]); if (c < best) (best = c), (A = a), (B = b); }
    if (!A || !B) continue; roads.push([A, i], [B, j]); say("bridge", { A, B, long: Math.hypot(...sub(A, B)) });
    const n = fine ? 16 : 6, L = Math.hypot(B[0] - A[0], B[2] - A[2]), s: [number, number] = [-(B[2] - A[2]) / L, (B[0] - A[0]) / L], line = (up: number, aside: number, sag: number) => Array.from({ length: n + 1 }, (_, q): V3 => { const u = q / n; return [lerp(A![0], B![0], u) + s[0] * aside, lerp(A![1], B![1], u) + up - sag * L * 4 * u * (1 - u), lerp(A![2], B![2], u) + s[1] * aside]; }), WAY = hex("#b08a5e"), ROPE = hex("#5c4436");
    const l = line(0.7, -1.7, 0.07), r = line(0.7, 1.7, 0.07); for (let q = 0; q < n; q++) for (const up of [1, -1]) facet(H, [l[q], r[q], r[q + 1], l[q + 1]].map((p): V3 => [p[0], p[1] + 0.25 * up, p[2]]), [0, up, 0], tone(WAY, up > 0 ? 0.9 + 0.2 * h1(q * 3.3 + i) : 0.55));
    for (const e of [-1.7, 1.7]) { tube(H, { p: line(4.4, e, 0.055), r: Array(n + 1).fill(0.42), w: Array(n + 1).fill(0) }, 3, () => ROPE); for (const c of [A, B]) tube(H, { p: [[c[0] + s[0] * e, c[1] - 1, c[2] + s[1] * e], [c[0] + s[0] * e, c[1] + 6.4, c[2] + s[1] * e]], r: [0.75, 0.6], w: [0, 0] }, 4, () => ROPE); }
    built.push({ x: A[0], z: A[2], r: 5 }, { x: B[0], z: B[2], r: 5 });
  }

  // ---- woods: spruces in stands with clearings, up to where the snow begins, each with its foot on ground that bears it
  const T = new Mesh("solid", true), Q = rng(21), DARK = ["#4a6c42", "#3f6040", "#587848", "#44664c"].map(hex); let trees = 0;
  for (const g of ground) {
    if (g.y > 172 || g.up < 0.8 || g.wide < 6) continue;
    const [a, b, c, d] = g.q, area = 0.5 * Math.hypot(...cross(sub(c, a), sub(d, b))), x0 = (a[0] + c[0]) / 2, z0 = (a[2] + c[2]) / 2, narrow = g.wide < 26, wood = narrow ? smooth(0.5, 0.62, soft3(x0 / 24 + 3, g.k * 3.3 + g.y / 9, z0 / 24)) : smooth(0.44, 0.6, soft3(x0 / 46 + 3, g.k * 3.3, z0 / 46)), thick = ((narrow ? 0.0004 : 0.001) + (narrow ? 0.034 : 0.021) * wood) * smooth(172, 118, g.y) * (fine ? 1 : 0.3), n = Math.floor(area * thick + Q());
    for (let i = 0; i < n; i++) {
      const v = lerp(Math.min(0.45, 4 / g.wide), 0.94, Q()), u = Q(), p = u > v ? mix(a, mix(b, c, v / u), u) : mix(a, mix(d, c, u / v), v), y = p[1];
      if (built.some((q) => Math.hypot(q.x - p[0], q.z - p[2]) < q.r + 4) || wet.some(([s, t]) => Math.hypot(s - p[0], t - p[2]) < 9)) continue;
      const h = (8 + 12 * Q() ** 1.4) * (0.75 + 0.25 * wood) * smooth(230, 100, g.y), r = h * (0.17 + 0.05 * Q()); if ([[r, 0], [-r, 0], [0, r], [0, -r]].some(([X, Z]) => (at(g.k, p[0] + X, p[2] + Z)?.y ?? -1e9) < y - 3)) continue;
      const t = tone(DARK[Math.floor(Q() * 4)], 0.85 + 0.35 * Q()), w = Q() * TAU, sides = fine ? 5 : 4; trees++;
      // (two skirts and a tip, one over the other: from here a spruce is no more; the lower one's hem goes into the ground)
      for (const [y0, y1, q, k] of fine ? [[-0.05, 0.62, 1, 0.82], [0.36, 1, 0.7, 1.12]] : [[-0.05, 1, 0.95, 1]]) for (let e = 0; e < sides; e++) { const s0 = w + (e / sides) * TAU, s1 = w + ((e + 1) / sides) * TAU, m = (s0 + s1) / 2, P0: V3 = [p[0] + Math.cos(s0) * r * q, y + h * y0, p[2] + Math.sin(s0) * r * q], P1: V3 = [p[0] + Math.cos(s1) * r * q, y + h * y0, p[2] + Math.sin(s1) * r * q], o: V3 = norm([Math.cos(m), 0.45, Math.sin(m)]), v0 = T.v(P0, tone(t, 0.72 * k), o), v1 = T.v(P1, tone(t, 0.72 * k), o), v2 = T.v([p[0], y + h * y1, p[2]], tone(t, 1.15 * k), o); T.tri(v0, v2, v1); }
    }
  }
  say("trees", trees);

  // ---- the small pieces that came off with the great ones and hang in the cracks between them
  const S = new Mesh("solid", true);
  /** A broken block: some beds of rock, longer one way, fallen askew; a few splinters by it. */
  const shard = (i: number, x: number, y: number, z: number, r: number) => {
    const h = (q: number) => h1(i * 7.7 + q * 3.1 + 0.3), n = fine && r > 4 ? 7 : 5, az = TAU * h(1), over = (0.25 + 0.65 * h(2)) * (h(3) < 0.5 ? -1 : 1), long = 1.15 + 0.5 * h(4), tall = 0.55 + 0.5 * h(5), foot = 0.45 + 0.35 * h(6),
      turn = (a: number, u: number, c: number): V3 => { const X = a * Math.cos(over) - u * Math.sin(over), Y = a * Math.sin(over) + u * Math.cos(over); return [x + r * (X * Math.cos(az) - c * Math.sin(az)), y + r * Y, z + r * (X * Math.sin(az) + c * Math.cos(az))]; },
      ring = (e: number, u: number, w: number): V3[] => Array.from({ length: n }, (_, k) => { const a = ((k + 0.6 * h(k + 20)) / n) * TAU, q = w * (0.7 + 0.45 * h(k + 40)) * (0.86 + 0.28 * h(k * 3 + e * 11 + 60)); return turn(Math.cos(a) * q * long, tall * (u + 0.22 * (h(k * 5 + 90) - 0.5)), Math.sin(a) * q / long); }),
      rows = [ring(0, 1, 0.8), ring(1, 0.35, 1), ring(2, 0.3, 0.9), ring(3, -0.35, lerp(0.95, foot, 0.35)), ring(4, -0.4, lerp(0.85, foot, 0.4)), ring(5, -1, foot)], b0 = Math.floor(40 * h(7)), mid = (l: V3[]): V3 => [0, 1, 2].map((q) => l.reduce((t, p) => t + p[q], 0) / n) as V3, was = (w: V3): V3 => [w[0], w[1] * 0.72, w[2]], c = mid(rows[2]), t = mid(rows[0]), d = mid(rows[5]),
      side = (q: V3[], own: V3) => { const m = mix(mix(q[0], q[1], 0.5), q[2], 0.4), o = sub(m, c), f = norm(cross(sub(q[1], q[0]), sub(q[2], q[0]))), up = f[1] * (f[0] * o[0] + f[1] * o[1] + f[2] * o[2] < 0 ? -1 : 1); facet(S, q, o, (w) => (up > 0.6 ? lies(was(w), up) : skin(was(w), own, Math.min(up, 0.2)))); };
    rows.slice(1).forEach((l, e) => l.forEach((p, k) => { const q = (k + 1) % n; side([rows[e][k], rows[e][q], l[q], p], BEDS[(b0 + (e >> 1)) % BEDS.length].c); }));
    for (let k = 0; k < n; k++) side([rows[0][k], rows[0][(k + 1) % n], t], BEDS[b0 % BEDS.length].c), side([rows[5][k], rows[5][(k + 1) % n], d], DIM[1]);
  };
  // (where the cracks are, a great one and what broke off it)
  for (const [i, [x, y, z, r, more]] of ([[4, -30, 322, 13, 2], [-14, 262, 112, 11, 3], [22, 372, 96, 8, 2], [-168, 322, 92, 10, 2], [176, 372, 86, 9, 1], [-272, 116, 146, 14, 2], [338, 112, 128, 12, 3], [-398, -34, 118, 10, 1], [430, -58, 128, 11, 2]] as const).entries()) {
    shard(i, x, y, z, r); for (let q = 0; q < more; q++) { const h = (e: number) => h1(i * 5.3 + q * 13.7 + e * 2.9), a = TAU * h(1), d = r * (1.7 + 1.2 * h(2)); shard(i * 9 + q + 20, x + Math.cos(a) * d, y + (h(3) - 0.6) * 2.4 * r, z + Math.sin(a) * d * 0.6, r * (0.2 + 0.3 * h(4))); }
  }
  return [rock.done(), S.done(), T.done(), H.done(), lit.done(), running(runs)] satisfies MeshData[];
};
