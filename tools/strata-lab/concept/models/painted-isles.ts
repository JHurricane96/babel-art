// What hangs beneath a floating island: from the line where the land on its top ends (isle.ts) down. Broken out of a wall of level beds, and the beds still run through all of it at one height.
import { Mesh, UP, add, along, clamp, cross, hex, lerp, mix, mul, norm, smooth, sub, tone, tube, type V3 } from "./mesh";
import { type Seep, type Wall, hangings } from "./painted-hanging";
import { facet, h1, mottle } from "./painted-kit";
import { isle, isleOf } from "./isle";
import type { Model } from "./types";

const TAU = Math.PI * 2;
/** What the rock runs out into besides its deepest point: where each hangs (shares of half the island's breadth, along its long side and across), how thick, how far down it goes (share of the whole). The first is the deepest point itself. */
interface Spur { at: [number, number]; r: number; to: number; flat?: number }
const SPURS: Spur[][] = [
  // broad: deepest off to one side
  [{ at: [0.4, 0.06], r: 0.5, to: 1 }, { at: [-0.5, -0.12], r: 0.5, to: 0.66 }, { at: [0, 0.46], r: 0.34, to: 0.5 }, { at: [0.98, -0.1], r: 0.3, to: 0.46 }],
  // a keel, deepest toward one end
  [{ at: [-0.45, 0], r: 0.5, to: 1, flat: 0.8 }, { at: [0.35, -0.02], r: 0.46, to: 0.7, flat: 0.75 }, { at: [1, 0.03], r: 0.36, to: 0.44, flat: 0.8 }, { at: [-1.1, -0.04], r: 0.34, to: 0.52, flat: 0.8 }],
  // two masses that hold together only above
  [{ at: [-0.62, 0], r: 0.6, to: 1 }, { at: [0.66, 0.02], r: 0.56, to: 0.72 }, { at: [-0.95, 0.24], r: 0.3, to: 0.5 }, { at: [1.02, -0.18], r: 0.28, to: 0.42 }],
  // tall and narrow
  [{ at: [-0.05, 0.02], r: 0.5, to: 1 }, { at: [0.45, 0.3], r: 0.42, to: 0.6 }, { at: [-0.5, -0.32], r: 0.4, to: 0.74 }],
];
/** How wide it still is (share of the edge above) at a share of the way down. */
const BODY = [[0, 1], [0.06, 0.985], [0.16, 0.95], [0.3, 0.84], [0.5, 0.63], [0.7, 0.42], [0.86, 0.265], [0.95, 0.175], [1, 0.11], [1.2, 0.01]], ARCH = [[0, 1], [0.08, 0.985], [0.25, 0.9], [0.5, 0.66], [0.75, 0.4], [0.92, 0.2], [1, 0.1], [1.2, 0.01]], SLAB = [[0, 1], [0.1, 0.99], [0.32, 0.968], [0.52, 0.93], [0.7, 0.87], [0.86, 0.78], [1, 0.62], [1.3, 0.3]], BLOCK = [[0, 1], [0.3, 1.02], [0.52, 0.95], [0.7, 0.8], [0.86, 0.56], [0.96, 0.32], [1, 0.2], [1.2, 0.05]], BLUNT = [[0, 1], [0.1, 0.96], [0.28, 0.8], [0.48, 0.6], [0.68, 0.44], [0.85, 0.3], [1, 0.13], [1.2, 0.01]], SPUR = [[0, 1.12], [0.3, 0.98], [0.55, 0.82], [0.76, 0.62], [0.9, 0.42], [1, 0.22], [1.2, 0.04]],
  line = (ps: number[][], t: number) => { for (let i = 1; i < ps.length; i++) if (t <= ps[i][0]) return lerp(ps[i - 1][1], ps[i][1], clamp((t - ps[i - 1][0]) / (ps[i][0] - ps[i - 1][0]))); return ps[ps.length - 1][1]; };
/** The beds of the great wall they were broken out of: light ones that stand out, dark ones that the weather takes first. */
export const LIGHT = ["#d2b8a0", "#c8a994", "#dfcab2", "#ccb09a", "#bf9f8e"].map(hex), DIM = ["#7a6167", "#8a6c6b", "#6e5a62", "#937470"].map(hex), DARK = hex("#7d5b54"), STREAK = hex("#6d5652"), MOSS = hex("#66794a"), SHADE = hex("#7d7093"), ROOT = hex("#6e5443");
/** The same number for the same place, 0 to 1, softly from one to the next. */
export const at3 = (i: number, j: number, k: number) => h1(i * 1.37 + j * 57.31 + k * 113.77),
  // (written out, and a corner is kept: a rock asks it for each of its points, some of them in one square, and twenty islands took fifteen seconds)
  soft3 = (x: number, y: number, z: number) => {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), q = ((Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791)) >>> 0) % 1021, o = q * 11;
    if (CUBES[o] !== i || CUBES[o + 1] !== j || CUBES[o + 2] !== k) { (CUBES[o] = i), (CUBES[o + 1] = j), (CUBES[o + 2] = k); for (let c = 0; c < 8; c++) CUBES[o + 3 + c] = at3(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2)); }
    const a = x - i, b = y - j, d = z - k, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), w = d * d * (3 - 2 * d);
    let s = 0;
    for (let c = 0; c < 8; c++) s += (c & 1 ? u : 1 - u) * (c & 2 ? v : 1 - v) * (c & 4 ? w : 1 - w) * CUBES[o + 3 + c];
    return s;
  };
const CUBES = new Float64Array(1021 * 11).fill(NaN);
export interface Bed { a: number; b: number; c: V3; hard: number; /** Its number in the finest version, by which its look is chosen. */ i: number }
/** Beds from the top down, uneven: packs of thin ones between thick ones, light and dark by turns as a rule. From afar only `few` of the `n` are told apart: the thinnest go into the neighbour most like them, so that the others stay where they are. */
function bedsOf(ph: number, top: number, end: number, n: number, few = n, even = false): Bed[] {
  const w = Array.from({ length: n }, (_, i) => (even ? 0.55 + 1.25 * h1(i * 5.3 + ph) ** 1.6 : 0.3 + 1.7 * h1(i * 5.3 + ph) ** 2) * (0.62 + (0.8 * i) / n)), all = w.reduce((a, b) => a + b, 0), out: Bed[] = [];
  let y = top, light = true;
  w.forEach((t, i) => { const d = ((top - end) * t) / all, k = h1(i * 2.7 + ph * 3); out.push({ b: y, a: (y -= d), c: mix(light ? LIGHT[Math.floor(k * 5)] : DIM[Math.floor(k * 4)], light ? DIM[1] : LIGHT[4], 0.25 * h1(i * 9.1 + ph)), hard: light ? 0.55 + 0.45 * k : 0.35 * k, i }); if (h1(i * 7.7 + ph) < 0.8) light = !light; });
  while (out.length > few) {
    let k = 1; const thick = (b: Bed) => b.b - b.a; out.forEach((b, i) => { if (i && thick(b) < thick(out[k])) k = i; });
    const unlike = (b?: Bed) => (b ? Math.abs(b.c[0] - out[k].c[0]) + 0.02 * (thick(b) / (top - end)) : 9), j = unlike(out[k - 1]) < unlike(out[k + 1]) ? k - 1 : k + 1, [p, q] = [out[Math.min(j, k)], out[Math.max(j, k)]], w = thick(q) / (thick(p) + thick(q)), more = w > 0.5 ? q : p;
    out.splice(Math.min(j, k), 2, { b: p.b, a: q.a, c: mix(p.c, q.c, w), hard: lerp(p.hard, q.hard, w), i: more.i });
  }
  return out;
}
export interface Mass {
  /** Points round it: how many. */ n: number;
  /** Its outline at the top: a place for each angle (x, z), and which way is out. */ rim: (a: number) => [number, number];
  /** Where it all runs to. */ tip: [number, number];
  /** How high its upper end is, at an angle; how far down it goes (both m, y up). */ top: (a: number) => number; end: number;
  shape: number[][]; beds: Bed[];
  /** How many masses stand side by side round it, each with an end of its own. */ lobes: number;
  /** Which way (angle) the lobes that go deepest hang. */ deep: number;
  ph: number; u: number; rows: number;
  skin: (p: V3, own: V3, up: number) => V3; open: (p: V3, up: number) => number;
  /** For an outline measured along itself instead of by its angle: how long it is (m), and which way is out of it at a share of that (still told as an angle). `k`: how many times the outline of an island 200 m wide that is. */ len?: number; k?: number; out?: (a: number) => [number, number];
  /** How deep its clefts may go in (m times five). */ cut?: number;
}
/** What a mass came to: its columns (angles, rising) and its rows from the top down, for what grows on it. */
export interface Hung { A: number[]; rows: V3[][] }
/** Rock that hangs: its outline above drawn together evenly to a point below, cloven from top to bottom, each part broken off at a depth of its own, the beds running through all of it as ledges. */
export function hang(m: Mesh, o: Mass): Hung {
  const { ph, u, lobes: L, len, k: K = 1 } = o, out = o.out ?? ((a: number): [number, number] => [Math.cos(a), Math.sin(a)]), from = Array.from({ length: L }, (_, k) => ((k + 0.62 * (h1(k * 3.9 + ph) - 0.5)) / L) * TAU + ph),
    lobe = (a: number) => { const x = ((((a - from[0]) / TAU) % 1) + 1) % 1; let k = L - 1; while (k > 0 && ((((from[k] - from[0]) / TAU) % 1) + 1) % 1 > x) k--; const b = (((from[k] - from[0]) / TAU) % 1 + 1) % 1, e = k + 1 < L ? (((from[k + 1] - from[0]) / TAU) % 1 + 1) % 1 : 1; return { k, t: (2 * (x - b)) / (e - b) - 1, wide: e - b }; },
    // (a point stands at each cleft; the rest are spread between)
    A = [...from.map((a) => ((a % TAU) + TAU) % TAU), ...Array.from({ length: Math.max(4, o.n - L) }, (_, k) => ((k + 0.5 * h1(k * 3.3 + ph)) / Math.max(4, o.n - L)) * TAU)].sort((a, b) => a - b), N = A.length,
    G = A.map((a) => { const l = lobe(a), mid = from[l.k] + l.wide * Math.PI, q = o.rim(mid), toward = 0.5 + 0.5 * Math.cos((len ? Math.atan2(q[1], q[0]) : mid) - o.deep), e = lerp(0.42 + 0.46 * h1(l.k * 8.3 + ph), 1, len ? 0.4 * toward ** 4 : toward ** 4) * (1 - 0.26 * l.t * l.t), x = o.rim(a), [c, s] = out(a); return { a, l, e, x, c, s, top: o.top(a), R: Math.hypot(x[0] - o.tip[0], x[1] - o.tip[1]) || 1 }; }),
    mean = (o.beds[0].b - o.beds[o.beds.length - 1].a) / o.beds.length, across = (b: Bed, i: number) => { const t = ((b.b - b.a) / mean) * (b.a < 0.45 * o.end ? 0.6 : 1); return o.rows > 2 ? (t > 1.5 ? [0, 0.12, 0.42, 0.52, 0.76, 0.98] : t > 0.6 ? [0, 0.22, 0.6, 0.97] : [0, 0.35, 0.96]) : o.rows > 1 ? (t > 1 ? [0, 0.4, 0.85] : [0, 0.7]) : [0]; }, H = -o.end,
    point = (k: number, y: number, bed: number, q: number): V3 => {
      // (its clefts lean and wander on their way down, and its points with them: straight ones made a woven basket of it)
      const g = G[k], down = clamp((g.top - y) / (g.top + H)), turn = (0.62 * smooth(0, 0.22, down) * (soft3(g.a * 1.1 * K + ph, y / (52 * u), 3.3) - 0.5) + 0.12 * smooth(0, 0.1, down) * (soft3(g.a * 4 * K + ph, y / (15 * u), 8.1) - 0.5)) / K, a = g.a + turn, [C, S] = out(a), edge = turn ? o.rim(a) : g.x, f = Math.max(line(o.shape, down / g.e), 0.46 * line(o.shape, down)), [X, Z] = [lerp(o.tip[0], edge[0], f), lerp(o.tip[1], edge[1], f)], r = Math.hypot(X - o.tip[0], Z - o.tip[1]), B = o.beds[bed], id = B.i, room = clamp(r / (16 * u)),
        // the cleft between two masses, deepest half way down; it wanders
        cleft = Math.exp(-((((1 - Math.abs(g.l.t)) * g.l.wide * (len ? (len * r) / g.R : r * TAU)) / (5.5 * u)) ** 2)) * (0.35 + 0.65 * smooth(0, 0.25, down)) * (0.5 + 0.8 * h1(g.l.k * 4.1 + ph)) * smooth(0.22, 0.5, soft3(g.l.k * 5.3 + (g.l.t > 0 ? 5.3 : 0) + ph, down * 3.4, 6.1)),
        lobeOut = 0.07 * (len ? Math.min(r, 110) : r) * (1 - g.l.t ** 4) * (0.5 + h1(g.l.k * 6.1 + ph)) * smooth(0.02, 0.2, down),
        // blocks along a bed: few, broad, each a step further out or in than the next, one in ten gone; most beds run on whole
        block = (g.a * K * (7 + 13 * h1(id * 3.1 + ph))) / TAU + ph, b1 = h1(Math.floor(block) * 5.7 + id * 13.1 + ph), chip = (b1 < 0.12 ? -5.5 : 2.4 * (b1 - 0.5)) * u * (0.4 + B.hard) * smooth(0.35, 0.6, h1(id * 7.7 + ph)),
        ledge = (B.hard - 0.45) * 5.2 * u * (0.5 + h1(id * 4.9 + g.l.k * 2.3 + ph)), belly = B.hard > 0.5 ? (q <= 0 ? -0.7 : q > 0.4 && q < 0.45 && o.rows > 2 ? -1.1 * h1(id * 6.3 + g.l.k * 1.7 + ph) : 0.45) : 1.6 * q - 0.8,
        big = 7 * u * (soft3(X / (34 * u) + ph, y / (46 * u), Z / (34 * u)) - 0.5), small = 4.6 * u * (soft3(X / (8 * u) + ph, y / (6 * u), Z / (8 * u)) - 0.5) + 0.6 * u * (h1(k * 5.3 + id * 9.7 + q * 31 + ph) - 0.5),
        d = (room * (ledge + chip + belly * u + big * smooth(0, 0.12, down) + small + lobeOut) - 0.2 * Math.min(r, o.cut ? o.cut * (0.45 + 0.55 * h1(g.l.k * 2.9 + ph)) : 34 * u) * cleft * smooth(0, 0.06, down)) * (len ? smooth(0, 3.5, g.top - y) : 1);
      // (never out over the edge above it)
      const at: [number, number] = [X + C * Math.min(d, 0.5 * u + (0.05 + down) * 14 * u), Z + S * Math.min(d, 0.5 * u + (0.05 + down) * 14 * u)];
      return [at[0], y, at[1]];
    },
    // where a bed ends is not the same height all round
    level = (i: number, k: number) => { if (i <= 0) return G[k].top; const b = o.beds[i - 1], id = o.beds[Math.min(i, o.beds.length - 1)].i, t = i < o.beds.length ? Math.min(b.b - b.a, o.beds[i].b - o.beds[i].a) : b.b - b.a, g = G[k]; return Math.min(G[k].top - (len ? 0 : 0.02 * id), b.a + t * (0.2 * (h1(g.l.k * 3.7 + id * 2.1 + ph) - 0.5) + 0.34 * (soft3(g.a * 2.6 * K + ph, id * 3.3, 1.7) - 0.5))); };
  const rows: { p: V3[]; i: number }[] = [];
  o.beds.forEach((b, i) => { for (const q of across(b, i)) rows.push({ i, p: G.map((_, k) => point(k, lerp(level(i, k), level(i + 1, k), q), i, o.rows > 1 ? q : 0.5)) }); });
  const last = rows[rows.length - 1].p, end: V3 = [o.tip[0], o.end * 1.012, o.tip[1]];
  // one bed is one face that bends: its light runs on from point to point, sideways and down, and breaks only at its upper and lower edge, and where a block has broken out
  const face = rows.slice(1).map((b, j) => G.map((g, k): V3 => {
    const a = rows[j], q = (k + 1) % N, w = cross(sub(a.p[q], b.p[k]), sub(b.p[q], a.p[k])), l = Math.hypot(...w); if (l < (len ? 0.05 : 1e-6)) return [0, 0, 0];
    const n = mul(w, 1 / l); if (Math.abs(n[1]) >= 0.98) return [0, Math.hypot(b.p[k][0] - o.tip[0], b.p[k][2] - o.tip[1]) > Math.hypot(a.p[k][0] - o.tip[0], a.p[k][2] - o.tip[1]) ? 1 : -1, 0];
    return n[0] * g.c + n[2] * g.s + 0.001 * n[1] < 0 ? mul(n, -1) : n;
  })), same = (j: number, i: number) => j >= 0 && j + 1 < rows.length && rows[j].i === rows[j + 1].i && rows[j].i === i;
  for (let j = 0; j + 1 < rows.length; j++) for (let k = 0; k < N; k++) {
    const q = (k + 1) % N, a = rows[j], b = rows[j + 1], own = face[j][k]; if (!own[0] && !own[1] && !own[2]) continue;
    const B = o.beds[b.i], deep = 1 - 0.3 * Math.exp(-((1 - Math.abs(G[k].l.t)) * 9)), bed = a.i === b.i,
      // (the faces that meet at a corner of this one, those of the same bed that look nearly the same way)
      bend = (dj: number, dk: number): V3 => { let n = own; for (const [x, y] of [[0, dk], [dj, 0], [dj, dk]]) { if (x && !(bed && same(j + x, a.i))) continue; const f = face[j + x][(k + y + N) % N]; if (f[0] * own[0] + f[1] * own[1] + f[2] * own[2] > 0.45) n = add(n, f); } return mul(n, 1 / Math.hypot(...n)); },
      ids = ([[a.p[k], -1, -1, k], [a.p[q], -1, 1, q], [b.p[q], 1, 1, q], [b.p[k], 1, -1, k]] as [V3, number, number, number][]).map(([p, dj, dk, at]) => {
        const n = bend(dj, dk), g = G[at], light = 0.88 + 0.24 * soft3(g.a * 3.1 * K + ph + B.i * 1.7, p[1] / (3 * u) + B.i * 5.1, 4.4);
        return m.v(p, tone(o.skin(p, B.c, n[1]), light * (0.86 + 0.14 * deep)), n, 0, o.open(p, n[1]) * deep);
      });
    m.quad(ids[0], ids[1], ids[2], ids[3]);
  }
  for (let k = 0; k < N; k++) facet(m, [last[k], last[(k + 1) % N], end], [G[k].c, -0.5, G[k].s], (p) => o.skin(p, o.beds[o.beds.length - 1].c, -0.4), 0.7);
  return { A, rows: rows.map((w) => w.p) };
}

/** The same rock for a small one that hangs beside the islands (rock.ts, `skystone` with `isle`): broken out of the same wall, so its beds are fewer. */
export function looseRock(seed: number, o: { size: number; deep: number; detail: number; tip: [number, number]; rim: (a: number) => number; high: (a: number) => number }): Mesh {
  const { size, detail } = o, ph = seed * 1.9 + 0.4, u = size / 44, m = new Mesh("solid", true);
  const skin = (p: V3, own: V3, up: number): V3 => {
    const a = Math.atan2(p[2], p[0]), near = p[1] - o.high(a), low = size * (0.06 + 0.3 * soft3(a * 3 + ph, 0.5, 7.7) ** 2);
    let c = mix(own, MOSS, 0.8 * smooth(0.2, 0.6, up) * smooth(-0.6, -0.1, p[1] / o.deep) + 0.75 * smooth(-low, -0.3 * low, near) * smooth(0.3, 0.6, soft3(p[0] / (0.16 * size) + ph, p[1] / (0.25 * size), p[2] / (0.16 * size))) * (up > -0.4 ? 1 : 0));
    c = mix(c, ROOT, 0.7 * smooth(-0.07 * size, -0.02 * size, near));
    return tone(mix(c, SHADE, 0.32 * smooth(-0.15, -0.8, up)), mottle(p, 9 * u, ph));
  };
  hang(m, { n: [12, 22, 36][detail], lobes: 5, rows: [1, 2, 3][detail], ph, u, tip: o.tip, deep: Math.atan2(o.tip[1], o.tip[0]), end: -o.deep, top: o.high, rim: (a) => [Math.cos(a) * o.rim(a), Math.sin(a) * o.rim(a)], shape: BLUNT, beds: bedsOf(ph, -0.02 * size, -o.deep, 15, [7, 11, 15][detail]), skin, open: (_p, up) => (up < -0.4 ? 0.62 : 0.92) });
  return m;
}

/** An island's edge, measured along itself: its corners, and how long it is (m). `a` runs once round, 0 to a whole turn, by the way along it. */
interface Edge { P: V3[]; len: number; at: (a: number) => { x: number; y: number; z: number; n: [number, number] }; /** By the angle seen from the middle: how far out, how high. */ rim: (a: number) => number; high: (a: number) => number }
function edgeOf(P: V3[]): Edge {
  const n = P.length, far = [0], N: [number, number][] = [], turn = P.map((p) => Math.atan2(p[2], p[0]));
  P.forEach((p, i) => { const q = P[(i + 1) % n], o = P[(i + n - 1) % n], [u, v] = [q[2] - o[2], o[0] - q[0]], l = Math.hypot(u, v) || 1; far.push(far[i] + Math.hypot(q[0] - p[0], q[2] - p[2])); N.push([u / l, v / l]); });
  const len = far[n], find = (l: number[], x: number) => { let [a, b] = [0, l.length - 1]; while (b - a > 1) { const c = (a + b) >> 1; l[c] > x ? (b = c) : (a = c); } return a; },
    // (its corners stand in order of their angle, the first at the least)
    first = turn.indexOf(Math.min(...turn)), order = P.map((_, i) => (first + i) % n), T = order.map((i) => turn[i]), polar = (f: (p: V3) => number) => (a: number) => { const x = Math.atan2(Math.sin(a), Math.cos(a)), i = x < T[0] ? n - 1 : (T[n - 1] <= x ? n - 1 : find([...T], x)), j = (i + 1) % n, a0 = T[i] - (x < T[0] ? TAU : 0), a1 = T[j] + (x >= T[0] && !j ? TAU : 0); return lerp(f(P[order[i]]), f(P[order[j]]), a1 > a0 ? clamp((x - a0) / (a1 - a0)) : 0); },
    table = (f: (a: number) => number) => { const all = Array.from({ length: 1441 }, (_, i) => f((i / 1440) * TAU)); return (a: number) => { const x = ((((a / TAU) % 1) + 1) % 1) * 1440, i = Math.floor(x); return lerp(all[i], all[i + 1], x - i); }; };
  return { P, len, rim: table(polar((p) => Math.hypot(p[0], p[2]))), high: table(polar((p) => p[1])), at: (a) => { const s = ((((a / TAU) % 1) + 1) % 1) * len, i = Math.min(n - 1, find(far, s)), j = (i + 1) % n, t = (s - far[i]) / (far[i + 1] - far[i] || 1), [p, q] = [P[i], P[j]], c = [lerp(N[i][0], N[j][0], t), lerp(N[i][1], N[j][1], t)], l = Math.hypot(c[0], c[1]) || 1; return { x: lerp(p[0], q[0], t), y: lerp(p[1], q[1], t), z: lerp(p[2], q[2], t), n: [c[0] / l, c[1] / l] }; } };
}
/** Beneath an island too broad for one point: many, near one another as mountains are, no two as deep. Where each hangs (m), how thick it is above, how far down it goes (share of the whole); the first is the deepest. */
/** `way`: it is no cone but a ridge that runs inward from the wall this way. */
interface Point extends Spur { way?: [number, number] }
function peaksOf(E: Edge, size: number, deep: number, ph: number): Point[] {
  const far = (x: number, z: number) => { let d = 1e9; for (const p of E.P) d = Math.min(d, Math.hypot(p[0] - x, p[2] - z)); return d; }, gap = clamp(0.27 * size, 58, 128), all: { x: number; z: number; d: number; w: number }[] = [], out: Point[] = [];
  for (let i = 0; i < 48; i++) for (let j = 0; j < 9; j++) { const a = ((i + 0.6 * h1(i * 3.7 + j * 9.1 + ph)) / 48) * TAU, r = E.rim(a) * (0.04 + 0.1 * j), x = Math.cos(a) * r, z = Math.sin(a) * r, d = far(x, z); if (d > 9) all.push({ x, z, d, w: d * (0.7 + 0.6 * h1(i * 7.1 + j * 3.3 + ph)) }); }
  // the inner ones: first where there is most rock, off the middle, then always the place farthest from those there are
  const near = (x: number, z: number) => out.reduce((d, s) => Math.min(d, Math.hypot(s.at[0] - x, s.at[1] - z)), 1e9);
  all.sort((p, q) => q.w - p.w);
  for (let k = 0; k < 9; k++) {
    let best = all[0], much = k ? 0 : 1;
    if (k) for (const p of all) { const e = Math.min(near(p.x, p.z), 1.7 * gap) * (0.4 + Math.min(1, p.d / (0.5 * gap))); if (near(p.x, p.z) > gap * 0.92 && e > much) (much = e), (best = p); }
    if (!much) break;
    out.push({ at: [best.x, best.z], r: Math.min(gap * (k ? 0.62 + 0.5 * h1(k * 5.9 + ph) : 1.25), 1.7 * best.d + 20), to: k ? [0.8, 0.66][k - 1] ?? 0.34 + 0.3 * h1(k * 4.3 + ph) : 1 });
  }
  // (none so thin that it is an icicle)
  for (const p of out) p.to = Math.min(p.to, 0.24 + (1.9 * p.r) / deep);
  // and along the edge, where the wall itself runs out into points: broad ones, not much deeper than that; some near each other, then none for a while
  for (let s = 40 * h1(ph), k = 0; s < E.len - 30; k++) {
    const r = 30 + 34 * h1(k * 7.7 + ph) ** 1.4, e = E.at((s / E.len) * TAU), d = 0.5 * r + 6, x = e.x - e.n[0] * d, z = e.z - e.n[1] * d;
    if (out.length < 22) out.push({ at: [x, z], r, to: clamp((r * (1.05 + 0.95 * h1(k * 3.1 + ph)) - e.y) / deep, 0.2, 0.7), way: e.n });
    s += r + 34 + 170 * h1(k * 5.3 + ph) ** 1.6;
  }
  return out;
}

/** A blade of grass from its foot up `p`, `w` half as broad at the foot: three-sided and closed. (The page turns the light of what is seen from behind round, and flat blades were black there: thorns against the sky, the
 * concept session, 2026-12-25.) It is lit as the turf is it grows from (`nl`), darker at the foot, paler toward the tip. */
function blade(m: Mesh, p: V3[], w: number, side: V3, nl: V3, c: V3, wind: number, foot = 0.8, tip = 1.22) {
  const n = p.length - 1, way = norm(sub(p[n], p[0])), face = norm(cross(way, side));
  let was: number[] | undefined;
  const from = m.idx.length;
  p.forEach((v, i) => {
    const f = i / n, t = tone(c, lerp(foot, tip, f ** 0.8)), W = w * (1 - 0.45 * f);
    if (i === n) { const top = m.v(v, t, nl, wind, 1); for (let k = 0; k < 3; k++) m.tri(was![k], was![(k + 1) % 3], top); return; }
    const x = [along(v, side, -W), along(v, side, W), along(v, face, 0.8 * W)].map((q) => m.v(q, t, nl, wind * f * f, 0.8 + 0.2 * f));
    if (was) for (let k = 0; k < 3; k++) m.quad(was[k], was[(k + 1) % 3], x[(k + 1) % 3], x[k]);
    was = x;
  });
  for (let t = from; t < m.idx.length; t += 3) m.wound.add(t);
}

/** The turf's edge where one walks close by it, between the corners `Q` where `fine`: earth in a rounded, crumbled lip under the grass, grass that stands along it and hangs over it blade by blade, thin roots below.
 * `rows`: the plainer lip's own points (from the edge itself, down and back in), which it follows, and meets at both ends of a stretch. */
function fringe(m: Mesh, o: { Q: V3[]; n: V3[]; rows: V3[][]; fine: boolean[]; turf: V3; ph: number }) {
  const { Q, rows, fine, turf, ph } = o, N = Q.length, STRAW = hex("#a39a5c"), EARTH = [hex("#4a3a2c"), hex("#6d5641"), hex("#8b7256")],
    soft = (p: V3, w: number, j: number) => soft3(p[0] / w + ph, p[1] / w + j * 3.7 + ph, p[2] / w),
    // (its rows: which of the plain ones, and how far on to the next)
    R: [number, number][] = [[0, 0], [0, 0.45], [0, 0.9], [1, 0.35], [1, 0.75], [2, 0.12], [2, 0.5], [2, 1]];
  let last: number[] | undefined;
  for (let k = 0; k < N; k++) {
    if (!fine[k]) { last = undefined; continue; }
    const q = (k + 1) % N, [a, b] = [Q[k], Q[q]], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.ceil(L / 0.42)),
      n0 = (u: number) => norm(mix(o.n[k], o.n[q], u)),
      column = (u: number, own: number) => {
        const out = n0(u), sag = smooth(0.35, 0.8, soft(mix(a, b, u), 1.7, 5));
        return R.map(([i, f], j) => {
          const r = mix(mix(rows[i][k], rows[i][q], u), mix(rows[i + 1][k], rows[i + 1][q], u), f), g = own * Math.sin((Math.PI * j) / (R.length - 1));
          // (rounded where the plain one has corners; clods, and here and there it has sagged)
          const p = add(add(r, mul(out, g * (0.12 + 0.5 * (soft(r, 0.8, j) - 0.45) + 0.16 * (h1(r[0] * 7.1 + r[2] * 5.3 + j) - 0.5)))), [0, -g * (0.5 * sag + 0.35 * (soft(r, 0.6, 9) - 0.5)), 0]), low = j / (R.length - 1);
          const grass = mix(mix(turf, MOSS, 0.5 * soft(p, 1.4, 7)), STRAW, 0.35 * smooth(0.55, 0.8, soft(p, 0.9, 12))), soil = mix(mix(EARTH[0], EARTH[1], soft(p, 0.5, 14)), EARTH[2], 0.7 * smooth(0.55, 0.75, soft(p, 0.35, 15)));
          return m.v(p, mix(tone(grass, 0.9 - 0.25 * low), tone(soil, 1.05 - 0.5 * smooth(0.6, 1, low)), smooth(0.16, 0.42, low + 0.22 * (soft(p, 0.55, 16) - 0.5))), norm(add(out, [0, lerp(1.4, -0.9, low), 0])), 0, lerp(0.95, 0.55, low));
        });
      };
    last ??= column(0, fine[(k + N - 1) % N] ? 1 : 0);
    for (let i = 1; i <= n; i++) { const c = column(i / n, i < n || fine[q] ? 1 : 0); for (let j = 0; j + 1 < c.length; j++) m.quad(last[j], last[j + 1], c[j + 1], c[j]); last = c; }
    // grass: in tufts of unlike size, some standing up along the edge, most leaning out and over it
    for (let s = 0.4 * h1(k * 3.7 + ph), i = 0; s < L; i++) {
      const e = (x: number) => h1(k * 5.3 + i * 7.9 + x * 3.1 + ph), u = s / L, out = n0(u), side: V3 = [-out[2], 0, out[0]], big = 0.6 + 0.85 * e(1) ** 1.5, c = mix(mix(turf, MOSS, 0.6 * e(2)), STRAW, 0.5 * e(3) ** 3), root = add(add(mix(a, b, u), mul(out, -0.12 + 0.42 * e(4))), [0, -0.02, 0]);
      for (let g = 0, G1 = 4 + Math.round(4 * e(5)); g < G1; g++) {
        const f = (x: number) => h1(k * 5.3 + i * 7.9 + g * 13.1 + x * 3.7 + ph), stands = f(1) < 0.3, l = big * (stands ? 0.22 + 0.26 * f(2) : 0.4 + 0.5 * f(2)), fan = (g / Math.max(1, G1 - 1) - 0.5) * 1.3 + 0.4 * (f(3) - 0.5), way = norm(add(out, mul(side, fan))), foot = along(root, side, 0.12 * fan + 0.05 * (f(4) - 0.5)),
          p = stands ? [foot, along(along(foot, UP, 0.62 * l), way, 0.12 * l), along(along(foot, UP, 0.95 * l), way, 0.45 * l)] : (f(7) < 0.35 ? [0, 0.3, 0.62, 1] : [0, 0.42, 1]).map((t) => along(along(foot, UP, l * (0.3 * t - 1.1 * t * t)), way, 0.72 * l * (1 - (1 - t) ** 1.7)));
        blade(m, p, 0.011 + 0.01 * f(5), norm(add(side, mul(out, -fan * 0.6))), norm(add(mul(way, 0.3), [0, 1, 0])), tone(c, 0.9 + 0.26 * f(6)), 0.3);
      }
      s += 0.14 + 0.26 * e(6);
    }
    // in the bare earth below: small stones, half out of it, and roots, thin, some forked, no two of a length
    const lower = (u: number, f: number) => mix(mix(rows[1][k], rows[1][q], u), mix(rows[2][k], rows[2][q], u), f);
    for (let i = 0; i < Math.round(L * 1.3); i++) {
      const e = (x: number) => h1(k * 7.7 + i * 3.9 + x * 5.1 + ph); if (e(9) < 0.35) continue;
      const u = e(1), out = n0(u), side: V3 = [-out[2], 0, out[0]], w = 0.05 + 0.13 * e(3) ** 2.5, at = along(lower(u, 0.1 + 0.55 * e(2)), out, 0.12), c = tone(mix(DIM[Math.floor(4 * e(4))], LIGHT[Math.floor(5 * e(4))], 0.45), 0.8), R1 = [0, 1, 2, 3, 4].map((j) => add(add(at, mul(side, w * Math.cos(j * 1.257 + e(5)) * (1 + 0.5 * h1(j + i)))), [0, 0.7 * w * Math.sin(j * 1.257 + e(5)), 0]) as V3), top = along(at, out, 0.7 * w);
      R1.forEach((v, j) => { const g = R1[(j + 1) % 5], nn = norm(add(mul(norm(sub(mix(v, g, 0.5), at)), 0.9), out)), t = tone(c, 0.86 + 0.24 * clamp(0.5 + nn[1])); m.tri(m.v(v, t, nn, 0, 0.7), m.v(g, t, nn, 0, 0.7), m.v(top, tone(t, 1.06), nn, 0, 1)); });
    }
    for (let i = 0; i < Math.round(L * 2.2); i++) {
      const e = (x: number) => h1(k * 9.7 + i * 6.1 + x * 4.3 + ph), u = e(1), out = n0(u), side: V3 = [-out[2], 0, out[0]], r = lower(u, 0.15 + 0.85 * e(2)), l = 0.2 + 1.25 * e(3) ** 2.4, x = 0.9 * (e(4) - 0.5), c = tone(mix(ROOT, EARTH[1], 0.6 * e(7)), 0.75 + 0.3 * e(8)), w = 0.009 + 0.012 * e(6), P = (t: number): V3 => along(along(along(r, UP, -l * t), out, 0.05 + 0.13 * Math.sin(2.6 * t) * e(5) - 0.08 * (1 - t)), side, l * (x * t * t + 0.07 * Math.sin(t * 6 + 6 * e(9)) * t));
      blade(m, [0, 0.3, 0.65, 1].map(P), w, side, out, c, 0.1, 1, 1.12);
      if (l > 0.6) blade(m, [0.4, 0.7, 0.95].map((t) => along(P(t), side, (t - 0.4) * l * (x > 0 ? -0.55 : 0.55))), 0.7 * w, side, out, c, 0.1, 1, 1.12);
    }
  }
}
/** The underside of a broad island, one surface: mountains upside down whose ridges run into each other, the beds stepping down round them. `low`: how deep it goes at a place; `step`: how far its corners stand apart (m). A place where a bed ends is a line of equal depth; there the bed's face stands, a hard one further out, and the next begins. */
function range(m: Mesh, o: { E: Edge; step: number; ph: number; peaks: Spur[]; low: (x: number, z: number) => number; hidden: (x: number, z: number) => number; beds: Bed[]; skin: Mass["skin"]; open: Mass["open"] }) {
  const { E, step: g, ph, beds } = o, R = Math.max(...E.P.map((p) => Math.hypot(p[0], p[2]))) + g, n = Math.ceil(R / g), nz = Math.ceil(R / (0.866 * g)), W = 2 * n + 1, H = 2 * nz + 1, id = (i: number, j: number) => j * W + i;
  const X: number[] = [], Z: number[] = [], Y: number[] = [], inside: boolean[] = [], T: number[][] = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const e = (q: number) => h1(i * 3.7 + j * 11.3 + q + ph) - 0.5; X.push((i - n + (j & 1 ? 0.5 : 0) + 0.42 * e(1)) * g); Z.push((j - nz + 0.42 * e(2)) * 0.866 * g); }
  // (each point of it has a corner of its own, or it is cut off blunt)
  for (const p of o.peaks) { let b = 0, d = 1e9; X.forEach((x, k) => { const c = Math.hypot(x - p.at[0], Z[k] - p.at[1]); if (c < d) (d = c), (b = k); }); X[b] = p.at[0]; Z[b] = p.at[1]; }
  X.forEach((x, k) => { const a = Math.atan2(Z[k], x); inside.push(Math.hypot(x, Z[k]) < E.rim(a) - 5); Y.push(inside[k] ? o.low(x, Z[k]) : 0); });
  for (let j = 0; j + 1 < H; j++) for (let i = 0; i + 1 < W; i++) for (const t of j & 1 ? [[id(i, j), id(i + 1, j + 1), id(i, j + 1)], [id(i, j), id(i + 1, j), id(i + 1, j + 1)]] : [[id(i, j), id(i + 1, j), id(i, j + 1)], [id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)]]) T.push(t);
  // finer toward each point, for it narrows; where fine and coarse meet, the fine one keeps to the coarse one's line
  const fine = T.map((t) => t.every((k) => inside[k]) && o.peaks.some((p) => { const c = [0, 1].map((q) => t.reduce((s, k) => s + (q ? Z : X)[k], 0) / 3); return Math.hypot(c[0] - p.at[0], c[1] - p.at[1]) < 0.42 * p.r; })), by = new Map<string, number>(), key = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);
  T.forEach((t, q) => t.forEach((k, e) => { const w = key(k, t[(e + 1) % 3]); by.set(w, (by.get(w) ?? 0) + (fine[q] ? 1 : 16)); }));
  const middle = new Map<string, number>(), mid = (a: number, b: number) => { const w = key(a, b); let k = middle.get(w); if (k === undefined) { k = X.length; const x = (X[a] + X[b]) / 2, z = (Z[a] + Z[b]) / 2; X.push(x); Z.push(z); inside.push(true); Y.push((by.get(w) ?? 0) < 16 ? o.low(x, z) : (Y[a] + Y[b]) / 2); middle.set(w, k); } return k; };
  const T2 = T.flatMap((t, q) => { if (!fine[q]) { const e = t.map((k, i) => ((by.get(key(k, t[(i + 1) % 3])) ?? 0) % 16 ? 1 : 0)); if (!e[0] && !e[1] && !e[2]) return [t]; // (its neighbour is fine: it is cut to that one's corners)
      const all: number[] = []; t.forEach((k, i) => { all.push(k); if (e[i]) all.push(mid(k, t[(i + 1) % 3])); }); const at = all.indexOf(t.find((k, i) => !e[(i + 2) % 3] || !e[i]) ?? t[0]), ring = [...all.slice(at), ...all.slice(0, at)]; if (e[0] && e[1] && e[2]) { const [a, b, c] = t, [u, v, w] = [mid(a, b), mid(b, c), mid(c, a)]; return [[a, u, w], [u, b, v], [w, v, c], [u, v, w]]; }
      const first = ring.findIndex((k) => !t.includes(k)), fan = [...ring.slice(first), ...ring.slice(0, first)], out: number[][] = []; for (let i = 1; i + 1 < fan.length; i++) out.push([fan[0], fan[i], fan[i + 1]]); return out; }
    const [a, b, c] = t, [u, v, w] = [mid(a, b), mid(b, c), mid(c, a)]; return [[a, u, w], [u, b, v], [w, v, c], [u, v, w]]; });
  // its margin lies up inside the wall
  const kept = T2.filter((t) => t.every((k) => inside[k]) || (t.forEach((k) => { if (inside[k]) Y[k] = o.hidden(X[k], Z[k]); }), false)), GX = new Float32Array(X.length), GZ = new Float32Array(X.length);
  for (const [a, b, c] of kept) { const [x1, z1, y1, x2, z2, y2] = [X[b] - X[a], Z[b] - Z[a], Y[b] - Y[a], X[c] - X[a], Z[c] - Z[a], Y[c] - Y[a]], q = x1 * z2 - x2 * z1 || 1e-6, [u, v] = [(y1 * z2 - y2 * z1) / q, (x1 * y2 - x2 * y1) / q]; for (const k of [a, b, c]) (GX[k] += u / 6), (GZ[k] += v / 6); }
  const L = beds.map((b) => -b.a), top = -beds[0].b, cut = (p: C, q: C, h: number): C => { const t = (h - p.h) / (q.h - p.h); return { x: lerp(p.x, q.x, t), z: lerp(p.z, q.z, t), h, gx: lerp(p.gx, q.gx, t), gz: lerp(p.gz, q.gz, t) }; };
  type C = { x: number; z: number; h: number; gx: number; gz: number };
  /** Few beds stand out as a ledge with a face of its own; the others are a band across the broken slope. How much of a bed's height is slope: */
  const stands = beds.map((b, i) => b.hard > 0.5 && h1(b.i * 4.7 + ph) < 0.55 && i > 0 && i + 1 < beds.length), 
    // (toward a point no ledge goes round it any more: it would be a button on its end)
    blunt = (p: C) => { let d = 9; for (const q of o.peaks) d = Math.min(d, Math.hypot(p.x - q.at[0], p.z - q.at[1]) / q.r); return smooth(0.2, 0.42, d); }, aslant = (i: number, p: C) => (stands[i] ? lerp(1, 0.18, blunt(p)) : 1);
  /** The face of bed `i` at a place: how far out it stands at its upper and its lower edge. */
  const at = (p: C, i: number, lower: boolean): { p: V3; n: V3 } => {
    const s = Math.hypot(p.gx, p.gz) || 1, [u, v] = [-p.gx / s, -p.gz / s], B = beds[i], thick = B.b - B.a, room = clamp((0.5 * thick) / s, 0.6, 6), b1 = h1(Math.floor(p.x / 15 + 0.4 * i) * 5.7 + Math.floor(p.z / 15) * 3.3 + B.i * 13.1 + ph), e = stands[i] ? room * blunt(p) * (0.75 + (b1 < 0.18 ? -1 : 0.7 * (b1 - 0.5)) - (lower ? 0.25 : 0)) : room * 0.9 * (b1 - 0.5), y = lower ? -L[i] : -lerp(i ? L[i - 1] : top, L[i], aslant(i, p));
    return { p: [p.x + u * e, y + (lower || !stands[i] ? 0.3 : 0.15) * thick * (soft3(p.x / 13 + ph, i * 3.1, p.z / 13) - 0.5), p.z + v * e], n: [u, 0, v] };
  };
  for (const t of kept) {
    const c = t.map((k): C => ({ x: X[k], z: Z[k], h: Math.max(top + 0.01, Y[k]), gx: GX[k], gz: GZ[k] })), [e1, e2] = [1, 2].map((k): V3 => [c[k].x - c[0].x, -(c[k].h - c[0].h), c[k].z - c[0].z]), f0 = norm(cross(e1, e2)), flat = f0[1] > 0 ? mul(f0, -1) : f0, lo = Math.min(...c.map((p) => p.h)), hi = Math.max(...c.map((p) => p.h));
    for (let i = 0; i < beds.length; i++) {
      const a = i ? L[i - 1] : top, b = i + 1 < beds.length ? L[i] : 1e9, B = beds[i]; if (hi <= a || lo > b) continue;
      // the part of this corner between two lines of depth: a step that looks down
      let poly: [C, number][] = c.map((p) => [p, 0]);
      for (const [h, sign] of [[a, 1], [b, -1]]) { const out: [C, number][] = []; poly.forEach(([p, w], k) => { const [q, w1] = poly[(k + 1) % poly.length], P1 = sign * (p.h - h) >= 0, Q1 = sign * (q.h - h) >= 0; if (P1) out.push([p, w]); if (P1 !== Q1) out.push([cut(p, q, h), sign]); void w1; }); poly = out; }
      if (poly.length < 3) continue;
      const under = i ? beds[i - 1] : B, V = poly.map(([p, w]) => (w > 0 && i ? at(p, i - 1, true).p : w < 0 ? at(p, i, false).p : ([p.x, -lerp(a, Math.min(p.h, b > 1e8 ? p.h : b), i + 1 < beds.length ? aslant(i, p) : 1), p.z] as V3))), own = stands[i] ? tone(mix(under.c, B.c, 0.5), 0.85) : B.c, ids = V.map((p, k) => { const q = poly[k][0], n = stands[i] ? norm([-0.6 * q.gx, -1, -0.6 * q.gz]) : norm(add(mul(norm([-q.gx, -1, -q.gz]), 0.55), mul(flat, 0.45))), light = 0.88 + 0.24 * soft3(p[0] / 15 + ph, B.i * 5.1, p[2] / 15); return m.v(p, tone(o.skin(p, own, stands[i] ? -0.5 : 0.2 * n[1]), light), n, 0, stands[i] ? 0.7 : 0.9); });
      for (let k = 1; k + 1 < ids.length; k++) m.tri(ids[0], ids[k], ids[k + 1]);
      // and where this bed ends, its face
      const line = poly.filter(([, w]) => w < 0).map(([p]) => p);
      if (line.length > 1 && stands[i]) { const [p, q] = line, f = ([[p, false], [q, false], [q, true], [p, true]] as [C, boolean][]).map(([x, l]) => { const e = at(x, i, l), light = 0.86 + 0.28 * soft3(x.x / 17 + ph, i * 5.1 + (l ? 0.4 : 0), x.z / 17); return m.v(e.p, tone(o.skin(e.p, B.c, 0), light), e.n, 0, o.open(e.p, 0) * (l ? 1 : 0.86)); }); m.quad(f[0], f[1], f[2], f[3]); }
    }
  }
}

const islebody: Model = (seed, P) => {
  const detail = clamp(Math.round(Number(P.detail ?? 2)), 0, 2), kind = ((Math.floor(seed) % 4) + 4) % 4, list = (v: unknown) => String(v ?? "").split(",").filter(Boolean).map(Number), told = list(P.edge), own = list(P.rim), ph = seed * 2.3 + 0.9,
    // its edge may be handed over: `edge`, its corners (x, y, z, x, y, z ...; m, about its middle, in order of their angle), or `rim` and `high` at equal angles. Then its breadth is theirs
    size0 = Number(P.size ?? [200, 170, 220, 90][kind]), I0 = told.length > 23 ? undefined : own.length > 7 ? isleOf(seed, own, list(P.high)) : isle(seed, size0),
    round = own.length > 7 ? 720 : Math.round(clamp(1.1 * size0, 60, 720)),
    E = edgeOf(I0 ? Array.from({ length: round }, (_, i): V3 => { const a = (i / round) * TAU, r = I0.rim(a); return [Math.cos(a) * r, I0.high(a), Math.sin(a) * r]; }) : Array.from({ length: Math.floor(told.length / 3) }, (_, i): V3 => [told[i * 3], told[i * 3 + 1], told[i * 3 + 2]])),
    given = told.length > 23 || own.length > 7, area = E.P.reduce((t, p, i) => { const q = E.P[(i + 1) % E.P.length]; return t + 0.5 * (p[0] * q[2] - q[0] * p[2]); }, 0), size = given ? 2 * Math.sqrt(area / Math.PI) : size0,
    // (which way it is long)
    lie = (() => { let xx = 0, zz = 0, xz = 0; for (let i = 0; i < 360; i++) { const a = (i / 360) * TAU, r4 = E.rim(a) ** 4; (xx += r4 * Math.cos(a) ** 2), (zz += r4 * Math.sin(a) ** 2), (xz += r4 * Math.cos(a) * Math.sin(a)); } return 0.5 * Math.atan2(2 * xz, xx - zz); })(),
    ours = isle(seed, size), turn = given ? lie : ours.turn, D = Number(P.deep ?? ours.deep), broad = E.len > 740, half = size / 2,
    // (all its measures are in metres, those of an island 200 m wide; only a smaller one has smaller ones)
    big = clamp(size / 200, 0.45, 1), K = E.len / 628, m = new Mesh("solid", true), turf = P.turf ? hex(String(P.turf)) : MOSS, C = Math.cos(turn), S = Math.sin(turn), highest = Math.max(...E.P.map((p) => p[1])),
    skin = (p: V3, own: V3, up: number): V3 => {
      const a = Math.atan2(p[2], p[0]), y = p[1] / D;
      let c = mix(own, STREAK, 0.34 * smooth(0.52, 0.86, soft3(p[0] / (6 * big) + ph, p[1] / (75 * big), p[2] / (6 * big))) * smooth(-0.75, -0.05, y) * (up > 0.5 ? 0 : 1));
      // moss where light and wet come: on what looks up, thick near the edge, none far down; and in patches down from the edge
      const near = p[1] - E.high(a), low = 6 * big + 22 * big * soft3(p[0] / (22 * big) + ph, 0.5, p[2] / (22 * big)) ** 2;
      c = mix(c, tone(mix(turf, MOSS, 0.65), 0.86), 0.62 * smooth(0.2, 0.6, up) * smooth(-0.55, -0.08, y) * (0.35 + 0.65 * smooth(0.3, 0.6, soft3(p[0] / 5 + ph, 9.1, p[2] / 5))) + 0.55 * smooth(-low, -0.3 * low, near) * smooth(0.35, 0.65, soft3(p[0] / (7 * big) + ph, p[1] / (12 * big), p[2] / (7 * big))) * (up > -0.4 ? 1 : 0));
      // (what looks down lies in shade: violet, but as dark as it is there, or it looks like the sky seen through a gap)
      c = mix(c, tone(SHADE, 0.72), 0.34 * smooth(-0.15, -0.8, up));
      return tone(c, mottle(p, 9 * big, ph));
    },
    open = (p: V3, up: number) => (up < -0.4 ? 0.62 : 0.95 - 0.12 * smooth(0, -D, p[1]));

  // ---- the turf over the edge: a lip of uneven depth, from the very corners of the land above; then the rock
  const soft = (p: V3, w: number, j: number) => soft3(p[0] / w + ph, j * 3.7 + ph, p[2] / w), thickAt = (p: V3) => big * (0.6 + 1.5 * soft(p, 7, 1) ** 1.5 + 1.6 * soft(p, 2.6, 2) ** 2),
    every = detail ? 1 : Math.max(1, Math.round(E.P.length / 60)), Q = E.P.map((_, i) => i).filter((i) => i % every === 0).map((i) => { const p = E.P[i], a = E.P[(i + E.P.length - every) % E.P.length], b = E.P[(i + every) % E.P.length], [u, v] = [b[2] - a[2], a[0] - b[0]], l = Math.hypot(u, v) || 1; return { p, n: [u / l, 0, v / l] as V3, t: thickAt(p), o: 0.35 + 0.75 * soft(p, 3.1, 3) }; }),
    // (each row: how far out, how far down, its light, how much earth is in it, which way it looks)
    // (the first lies inside, under the land: from afar one sees a plainer, lower top, and would look in between)
    rowsOf = detail === 2 ? [[-3, 9, 0.9, 0, 1], [0, 0, 0.95, 0, 1], [0.45, 0.3, 0.9, 0.05, 0.5], [0.3, 1, 0.68, 0.35, -0.1], [-1.9, 1.1, 0.42, 0.8, -0.9]] : detail ? [[-3, 9, 0.9, 0, 1], [0, 0, 0.95, 0, 0.8], [0.4, 0.5, 0.85, 0.1, 0.2], [-1.4, 1.1, 0.5, 0.6, -0.6]] : [[-7, 9, 0.9, 0, 1], [0, 0, 0.95, 0, 0.6], [0.1, 1, 0.75, 0.3, 0]],
    ids = rowsOf.map(([o, d, l, e, up], j) => Q.map((q) => { const out = o > 0 ? o * (0.6 + 1.1 * q.o) : o, down = d > 8 ? (detail === 2 ? 2.2 : 4.5) : d * (0.2 + q.t), p: V3 = [q.p[0] + q.n[0] * out, q.p[1] - down, q.p[2] + q.n[2] * out]; return m.v(p, tone(mix(mix(turf, MOSS, 0.5 * soft(p, 5, 7 + j)), ROOT, e), l * (0.84 + 0.32 * soft(p, 1.9, 11 + 2 * j))), norm(add(q.n, [0, 1.3 * up, 0])), 0, d > 1 && d < 8 ? 0.6 : 0.95); }));
  // (`near`: for each corner of `edge`, 1 where one walks close by it: there the turf's edge is drawn blade by blade)
  const close = detail === 2 ? list(P.near) : [], fine = Q.map((_, k) => close[k] === 1 && close[(k + 1) % Q.length] === 1);
  for (let j = 0; j + 1 < ids.length; j++) for (let k = 0; k < Q.length; k++) { if (fine[k] && j) continue; const q = (k + 1) % Q.length; m.quad(ids[j][k], ids[j + 1][k], ids[j + 1][q], ids[j][q]); }
  if (fine.some(Boolean)) fringe(m, { Q: Q.map((q) => q.p), n: Q.map((q) => q.n), rows: ids.slice(1).map((r) => r.map((i): V3 => [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]])), fine, turf, ph });
  // ---- the rock itself, and what it runs out into besides its deepest point
  const thick = (a: number) => { const e = E.at(a); return thickAt([e.x, e.y, e.z]); }, wall = { len: E.len, k: K, out: (a: number) => E.at(a).n, rim: (a: number): [number, number] => { const e = E.at(a), o = 0.7 * big; return [e.x - e.n[0] * o, e.z - e.n[1] * o]; }, top: (a: number) => E.at(a).y - 0.45 - (detail ? 0.55 * thick(a) : 0) },
    /** An outline about a place, kept so far inside the edge. */
    about = (s: { x: number; z: number; r: number; flat?: number }, w: number, inside: (rim: number) => number) => (a: number): [number, number] => {
      const c = Math.cos(a - w), t = Math.sin(a - w) / (s.flat ?? 0.9); let r = s.r / Math.hypot(c, t); const far = (r: number) => { const X = s.x + Math.cos(a) * r, Z = s.z + Math.sin(a) * r; return Math.hypot(X, Z) - inside(E.rim(Math.atan2(Z, X))); };
      if (far(r) > 0) { let lo = 0, hi = r; for (let i = 0; i < 9; i++) { const c = (lo + hi) / 2; far(c) > 0 ? (hi = c) : (lo = c); } r = Math.max(lo, Math.min(0.06 * half, 5)); }
      return [s.x + Math.cos(a) * r, s.z + Math.sin(a) * r];
    }, count = broad ? Math.round((highest + D) / 7) : 24, beds = bedsOf(ph, broad ? highest - 0.4 : -0.4 * big, -D, count, [Math.min(count, 12), Math.min(count, broad ? 22 : 19), count][detail], broad);
  // (the land it carries may lie far lower inside than at its edge: nothing of the rock comes up through it. `land`: how far from one to the next, how many each way from the middle, then the least height in each square, row by row)
  const [cell, reach, ...lies] = list(P.land), under = (x: number, z: number, r: number) => { if (!lies.length) return 1e9; let y = 1e9; const n = 2 * reach + 1, k = Math.ceil(r / cell), i = Math.round(x / cell) + reach, j = Math.round(z / cell) + reach; for (let v = Math.max(0, j - k); v <= Math.min(n - 1, j + k); v++) for (let u = Math.max(0, i - k); u <= Math.min(n - 1, i + k); u++) y = Math.min(y, lies[v * n + u]); return y - 2; };
  let hung: Hung;
  if (broad) {
    const end = -clamp(0.44 * D, 45, 112), bottom = beds.filter((b) => b.b > end), points = peaksOf(E, size, D, ph), coarse = bedsOf(ph, highest - 0.4, -D, count, [8, 14, 27][detail], true);
    bottom[bottom.length - 1] = { ...bottom[bottom.length - 1], a: Math.min(end, bottom[bottom.length - 1].b - 2) };
    // (where the lowest of it runs together: under the most rock, and nobody sees it there for the points before it)
    hung = hang(m, { ...wall, n: Math.round(E.len / [26, 14, 6.4][detail]), lobes: Math.round(E.len / (detail ? 46 : 80)), rows: [1, 1, 2][detail], ph, u: 1, cut: 85, tip: [0.35 * points[0].at[0], 0.35 * points[0].at[1]], deep: Math.atan2(points[0].at[1], points[0].at[0]), end, shape: SLAB, beds: bottom, skin, open });
    
    const ridge = (x: number, z: number, w: number, k: number) => 1 - Math.abs(2 * soft3(x / w + ph, k, z / w) - 1), far = (x: number, z: number) => { let d = 1e9; for (const p of E.P) { const q = (p[0] - x) ** 2 + (p[2] - z) ** 2; if (q < d) d = q; } return Math.sqrt(d); };
    const step = [size / 9, clamp(size / 12, 20, 36), clamp(size / 32, 12, 14)][detail];
    range(m, { E, step, ph, peaks: points, hidden: (x, z) => Math.max(0.12 * D, -under(x, z, step)), beds: coarse, skin, open, low: (x0, z0) => {
      const x = x0 + 26 * (soft3(x0 / 48 + ph, 1.3, z0 / 48) - 0.5), z = z0 + 26 * (soft3(x0 / 48 + ph, 7.9, z0 / 48) - 0.5), base = D * (0.08 + 0.2 * soft3(x / 85 + ph, 4.1, z / 85));
      let h = base, tip = 9;
      for (const [k, q] of points.entries()) { const u = x0 - q.at[0], v = z0 - q.at[1], d = (q.way ? Math.hypot(u * q.way[1] - v * q.way[0], 0.42 * (u * q.way[0] + v * q.way[1])) : Math.hypot(u, v)) / q.r, a = Math.atan2(v, u), t = d * (1 - 0.75 * (ridge(5 + 1.7 * Math.cos(a), 5 + 1.7 * Math.sin(a), 1, k * 3.1) - 0.55) * smooth(0, 0.3, d)); tip = Math.min(tip, d); if (t < 1) h = Math.max(h, base + (D * q.to - base) * (1 - t) ** (q.way ? 1.1 : 1.45)); }
      const up = smooth(0.12 * D, 0.3 * D, h) * smooth(0, 0.35, tip);
      h += up * D * (0.24 * (ridge(x, z, 74, 2.2) - 0.65) + 0.17 * (ridge(x, z, 33, 8.8) - 0.65));
      return Math.max(-under(x0, z0, step), lerp(0.1 * D, Math.max(h, 0.1 * D), smooth(3, 34, far(x0, z0) - 22 * (1 - ridge(x0, z0, 36, 5.5)))));
    } });
  } else {
    const list = SPURS[kind].map((s) => { const a = Math.atan2(s.at[1], s.at[0]), f = given ? lerp(1, E.rim(a + turn) / ours.rim(a + ours.turn), smooth(0, 0.3, Math.hypot(...s.at))) : 1, x = s.at[0] * f * half, z = s.at[1] * f * half; return { ...s, r: s.r * clamp(f, 0.72, 1.1) * half, x: x * C - z * S, z: x * S + z * C }; }), first = list[0], two = kind === 2;
    hung = hang(m, { ...wall, n: [34, 68, clamp(Math.round(E.len / 4.6), 70, 150)][detail], lobes: Math.round(11 * Math.max(1, K)), rows: [1, 2, 3][detail], ph, u: big, tip: two ? [0, 0] : [first.x, first.z], deep: Math.atan2(first.z, first.x), end: two ? -0.44 * D : -D, shape: two ? ARCH : BODY, beds: two ? beds.filter((b) => b.b > -0.44 * D) : beds, skin, open });
    list.forEach((s, n) => {
      if (!n && !two) return;
      // (it stands out of the slope of the rock, no higher than that)
      // (and ends not long after the body has left it: as deep again as it is thick, or it is a fang)
      const free = BODY.find(([, w]) => w < Math.hypot(...s.at))?.[0] ?? 1, top = -0.1 * D, end = -D * (two ? s.to : Math.max(0.2, Math.min(s.to, free + (1.5 * s.r) / D))), w = turn + 0.8 * (h1(n * 3.7 + ph) - 0.5), rest = beds.filter((b) => b.b > end && b.a < top).map((b) => ({ ...b, b: Math.min(b.b, top), a: Math.max(b.a, end) }));
      hang(m, { n: [9, 18, 22][detail], lobes: 4, rows: [1, 1, 2][detail], ph: ph + n * 5.3, u: big * 0.8, tip: [s.x + 0.12 * s.r * Math.cos(n * 2 + ph), s.z + 0.12 * s.r * Math.sin(n * 2 + ph)], deep: n * 2.4 + ph, end, top: () => top, shape: SPUR, beds: rest, skin, open, rim: about(s, w, (rim) => 0.93 * rim) });
    });
  }
  // it settled askew when it broke out: its beds dip to one side (not the edge, which the land above keeps)
  const aslant = broad ? 0.045 : 0.075, dip = [aslant * Math.cos(ph * 2), aslant * Math.sin(ph * 2)], [d0, d1] = broad ? [-26, -75] : [-0.035 * size, -0.12 * size];
  for (let i = 0; i < m.pos.length; i += 3) m.pos[i + 1] += (dip[0] * m.pos[i] + dip[1] * m.pos[i + 2]) * smooth(d0, d1, m.pos[i + 1]);
  if (lies.length) for (let i = 0; i < m.pos.length; i += 3) { const [x, y, z] = m.pos.slice(i, i + 3); const d = E.rim(Math.atan2(z, x)) - Math.hypot(x, z); if (d > 2.1) m.pos[i + 1] = Math.min(y, under(x, z, cell)); else if (detail < 2 && d > 0.5) m.pos[i + 1] = Math.min(y, Math.max(under(x, z, 0), y - 3)); }

  // ---- what grows over the edge: turf in tufts all along it, curtains of green in places, roots
  if (detail) {
    /** The wall as it came out, for what hangs on it: `u` m along the edge, `y` m up. */
    const W: Wall = (u, y) => {
      const a = ((((u / E.len) % 1) + 1) % 1) * TAU, e = E.at(a), t = thickAt([e.x, e.y, e.z]), n: V3 = [e.n[0], 0, e.n[1]], lip: V3 = [e.x + 0.6 * n[0], y, e.z + 0.6 * n[2]], s = smooth(e.y - 0.5 - 0.7 * t, e.y - 1.1 - 1.1 * t, y);
      if (s <= 0) return { p: lip, n };
      const A = hung.A; let i = 0, j = A.length; while (i < j) { const c = (i + j) >> 1; A[c] > a ? (j = c) : (i = c + 1); }
      const [k0, k1] = [(i - 1 + A.length) % A.length, i % A.length], a0 = A[k0] - (i ? 0 : TAU), a1 = A[k1] + (i < A.length ? 0 : TAU), col = (k: number) => { let [p, q] = [0, hung.rows.length - 1]; while (q - p > 1) { const c = (p + q) >> 1; hung.rows[c][k][1] > y ? (p = c) : (q = c); } const [f, g] = [hung.rows[p][k], hung.rows[q][k]]; return mix(f, g, clamp((f[1] - y) / Math.max(1e-6, f[1] - g[1]))); }, r = mix(col(k0), col(k1), clamp((a - a0) / Math.max(1e-6, a1 - a0)));
      return { p: mix(lip, [r[0], y, r[2]], s), n };
    };
    const closeBy = (u: number) => { if (!fine.some(Boolean)) return false; const e = E.at((((u / E.len) % 1) + 1) % 1 * TAU); let b = 0, d = 1e9; for (let i = 0; i < Q.length; i++) { const c = (Q[i].p[0] - e.x) ** 2 + (Q[i].p[2] - e.z) ** 2; if (c < d) (d = c), (b = i); } return fine[b]; };
    // the turf's own fringe: narrow tufts, two or three together, a step or less apart
    if (detail === 2) { const far = [0]; E.P.forEach((p, i) => { const q = E.P[(i + 1) % E.P.length]; far.push(far[i] + Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])); });
      for (let s = 0, i = 0, k = 0; s < E.len; i++) {
        const e = (q: number) => h1(i * 3.71 + q * 7.9 + ph), a = (s / E.len) * TAU, at = E.at(a), n: V3 = [at.n[0], 0, at.n[1]], side: V3 = [-n[2], 0, n[0]], t = thickAt([at.x, at.y, at.z]);
        while (k + 1 < Q.length && far[k + 1] <= s) k++;
        if (!(every === 1 && fine[k])) for (let b = 0; b < 2 + (e(1) > 0.6 ? 1 : 0); b++) {
          const g = (q: number) => h1(i * 5.13 + b * 17.7 + q * 7.9 + ph), low = g(1) < 0.45, foot = add(add([at.x, at.y - (low ? 0.35 * t : -0.02), at.z], mul(n, low ? 0.45 : 0.3)), mul(side, 0.7 * (g(9) - 0.5))), l = 0.5 + 1.0 * g(3) ** 2, w = 0.09 + 0.14 * g(4), tip = add(foot, add([0, -l, 0], add(mul(n, 0.3 * l), mul(side, 0.7 * l * (g(5) - 0.5))))), c = mix(mix(turf, MOSS, 0.55 * e(6)), hex("#a39a5c"), 0.45 * g(7) ** 2), nl = norm(add(n, [0, 0.9, 0]));
          m.stroke(m.v(along(foot, side, -w), tone(c, 0.8), nl, 0.1, 0.8), m.v(tip, tone(c, 0.94 + 0.2 * g(8)), nl, 0.3, 1), m.v(along(foot, side, w), tone(c, 0.8), nl, 0.1, 0.8), i + b);
        }
        s += 0.4 + 0.5 * e(9);
      }
    }
    const seeps: Seep[] = [];
    for (let s = 20 * h1(ph * 3), i = 0; s < E.len - 8; i++) { const e = (q: number) => h1(i * 5.3 + q * 3.1 + ph), w = big * (6 + 17 * e(1) ** 1.3), long = big * (3.5 + 11 * e(2) ** 1.8); if (e(3) < 0.8) seeps.push({ from: s, to: Math.min(E.len - 1, s + w), y: (u) => E.at((u / E.len) * TAU).y - 0.35, long: () => long }); s += w + big * (8 + 46 * e(4) ** 1.8); }
    // (thick in the middle and thin at both ends)
    const full = (u: number) => { const q = seeps.find((s) => u >= s.from && u <= s.to); return q ? 0.18 + 0.72 * Math.sin((Math.PI * (u - q.from)) / (q.to - q.from)) ** 0.8 : 0.2; };
    if (detail === 2) hangings(m, W, seeps, { seed: seed + 3, detail: (u: number) => (closeBy(u) ? 3 : broad ? 0 : 1), full: (u: number) => (broad ? 0.72 : 1) * full(u), sunk: 0.5 });
    // (from afar the same green, a few broad strokes)
    else seeps.forEach((q, g) => { for (let u = q.from, i = 0; u < q.to; i++) { const e = (k: number) => h1(i * 4.3 + g * 9.1 + k * 3.7 + ph), a = W(u, q.y(u)), y = q.y(u) + 0.3, l = q.long!(u) * (0.35 + 0.65 * Math.sin((Math.PI * (u - q.from)) / (q.to - q.from))) * (0.6 + 0.6 * e(1)), w = big * (1.1 + 1.1 * e(2)), side: V3 = [-a.n[2], 0, a.n[0]], foot: V3 = [a.p[0] + 0.5 * a.n[0], y, a.p[2] + 0.5 * a.n[2]], b = W(u, y - l), c = tone(mix(turf, MOSS, 0.5 + 0.4 * e(3)), 0.62 + 0.3 * e(4)); m.stroke(m.v(along(foot, side, -w), c, a.n, 0.05, 0.8), m.v([b.p[0] + 0.7 * a.n[0], y - l, b.p[2] + 0.7 * a.n[2]], tone(c, 1.15), a.n, 0.15, 1), m.v(along(foot, side, w), c, a.n, 0.05, 0.8), i); u += big * (1.1 + 1.6 * e(5)); } });
  // roots, a few together
    for (let g = 0, G1 = Math.round(5 * Math.max(1, K)); g < G1; g++) for (let i = 0, n = detail === 2 ? 5 : 2; i < n; i++) {
      const u0 = ((g + 0.7 * h1(g * 3.3 + ph)) / G1) * E.len + 2.2 * (i - 2) + 1.6 * h1(i * 5 + g), l = big * (4 + 13 * h1(i * 7.3 + g * 3 + ph) ** 1.7), w = big * (0.16 + 0.22 * h1(i * 3.7 + g)), by = detail === 2 && closeBy(u0), s = by ? 16 : detail === 2 ? 7 : 3, y0 = E.at((u0 / E.len) * TAU).y - 0.6;
      const p = Array.from({ length: s + 1 }, (_, j): V3 => { const q = j / s, y = y0 - l * q ** 1.25, r = W(u0 + 1.6 * Math.sin(q * 5 + i * 2 + g) * q, y); return along(r.p, r.n, j ? 0.25 + w + 0.9 * q * h1(i + g * 3) : -0.9); });
      // (its first point lies in the earth: it comes out of it, and has no end to be seen. Close by it bends, and has no elbows)
      if (by) for (let t = 0; t < 2; t++) for (let j = 2; j < s; j++) p[j] = mix(p[j], mix(p[j - 1], p[j + 1], 0.5), 0.6);
      tube(m, { p, r: p.map((_, j) => lerp(w, 0.012, (j / s) ** 0.8)), w: p.map(() => 0) }, by ? 6 : 3, (j, k) => tone(j < 2 ? mix(ROOT, turf, 0.3) : ROOT, 0.85 + 0.25 * h1(j * 3 + k * 5 + i)), { open: 0.85 });
    }
  }
  return m.done();
};
/** Stones that float between the islands, one leap apart: eight, no two of a size (m across, along the way and beside it), how deep, and whether turf still lies on them. */
const STONES = [[3.6, 3.1, 2.3, 1], [2.6, 2.2, 1.9, 0], [1.9, 1.6, 1, 0], [4.1, 2.9, 1.7, 1], [2.3, 2.6, 2.9, 1], [3.1, 2.1, 1.35, 0], [1.6, 1.7, 1.5, 1], [2.9, 3.4, 2.9, 0]];
/** One of them: its top, at y 0, level enough to land on (within 5 cm); the way goes along x. */
const leapstone: Model = (seed, P) => {
  const detail = clamp(Math.round(Number(P.detail ?? 2)), 0, 2), k = ((Math.floor(seed) % 8) + 8) % 8, [long, wide, deep, green] = STONES[k], ph = seed * 3.7 + 1.3, u = 0.02 * (long + wide) * 0.5 + 0.012, m = new Mesh("solid", true), turf = P.turf ? hex(String(P.turf)) : MOSS, TURF = mix(turf, MOSS, 0.35), flat = norm([0.03 * (h1(ph) - 0.5), 1, 0.05 * (h1(ph + 2) - 0.5)]);
  // broken, not cut: five to seven sides, some straight, and a corner or two gone
  const sides = 5 + Math.floor(3 * h1(ph + 4)), S = Array.from({ length: sides }, (_, i) => ({ a: ((i + 0.55 * (h1(i * 3.1 + ph) - 0.5)) / sides) * TAU, d: 0.86 + 0.2 * h1(i * 5.7 + ph) })), rim = (a: number) => { let q = 1.12; for (const s of S) { const c = Math.cos(a - s.a); if (c > 0.05) q = Math.min(q, s.d / c); } q *= 1 + 0.05 * (soft3(Math.cos(a) * 3 + ph, 1.1, Math.sin(a) * 3) - 0.5) + 0.03 * (h1(Math.round(a * 9) * 1.3 + ph) - 0.5); return q / Math.hypot(Math.cos(a) / (long / 2), Math.sin(a) / (wide / 2)); },
    lie = (x: number, z: number) => -0.5 * (flat[0] * x + flat[2] * z) + 0.05 * (soft3(x / 0.7 + ph, 3.3, z / 0.7) - 0.5), cap = green ? 0.17 : 0;
  const skin = (p: V3, own: V3, up: number): V3 => {
    let c = mix(own, STREAK, 0.4 * smooth(0.55, 0.85, soft3(p[0] / 0.5 + ph, p[1] / 3, p[2] / 0.5)));
    c = mix(c, MOSS, (green ? 0.6 : 0.3) * smooth(0.25, 0.7, up) + (green ? 0.6 : 0.12) * smooth(-0.9, -0.1, p[1]) * smooth(0.45, 0.7, soft3(p[0] / 0.6 + ph, p[1] / 0.9, p[2] / 0.6)));
    if (green) c = mix(c, ROOT, 0.6 * smooth(-0.45, -0.2, p[1]));
    return tone(mix(c, SHADE, 0.3 * smooth(-0.15, -0.8, up)), mottle(p, 0.7, ph));
  }, edge = (a: number): [number, number] => { const r = rim(a) * (green ? 0.955 : 1); return [Math.cos(a) * r, Math.sin(a) * r]; }, high = (a: number) => { const [x, z] = edge(a); return lie(x, z) - cap; };
  hang(m, { n: [9, 16, 30][detail], lobes: [2, 3, 4][detail], rows: [1, 2, 3][detail], ph, u, tip: [0.5 * long * (h1(ph + 7) - 0.5), 0.5 * wide * (h1(ph + 8) - 0.5)], deep: TAU * h1(ph + 9), end: -deep, top: high, rim: edge, shape: deep > 1.2 * long ? BLUNT : BLOCK, beds: bedsOf(ph, -cap - 0.02, -deep, clamp(Math.round(deep / 0.4), 3, 8), [3, 4, 8][detail], true), skin, open: (_p, up) => (up < -0.4 ? 0.6 : 0.92) });
  // its top: rings from the middle out, worn where they land
  const n = [9, 16, 30][detail], rings = [1, 2, 5][detail], at = (a: number, q: number): V3 => { const r = rim(a) * q, x = Math.cos(a) * r, z = Math.sin(a) * r, over = green ? smooth(0.86, 1, q) : 0; return [x, lie(x, z) - 0.09 * over + (green ? 0 : 0.012 * (h1(Math.round(x * 3) * 3.1 + Math.round(z * 3) * 7.7 + ph) - 0.5)), z]; },
    look = (p: V3, q: number): V3 => {
      const worn = smooth(0.75, 0.2, Math.hypot(p[0] / long, p[2] / wide) * 2 + 0.7 * (soft3(p[0] / 0.4 + ph, 5.5, p[2] / 0.4) - 0.5));
      if (green) return tone(mix(mix(TURF, hex("#a39a5c"), 0.5 * soft3(p[0] / 0.35 + ph, 2.2, p[2] / 0.35)), hex("#9c8660"), 0.55 * worn), 0.86 + 0.3 * h1(p[0] * 13 + p[2] * 7 + ph));
      const lichen = smooth(0.56, 0.72, soft3(p[0] / 0.33 + ph, 8.8, p[2] / 0.33)); return tone(mix(mix(LIGHT[k % 5], hex("#aba79a"), 0.45), lichen > 0.5 && q < 0.97 ? hex("#b9b38c") : MOSS, 0.4 * lichen * (1 - worn)), 0.84 + 0.26 * soft3(p[0] / 0.25 + ph, 1.7, p[2] / 0.25) + 0.06 * worn);
    }, mid = m.v([0, lie(0, 0), 0], look([0, 0, 0], 0), [0, 1, 0]), id = Array.from({ length: rings }, (_, j) => Array.from({ length: n }, (_, i) => { const q = (j + 1) / rings, p = at((i / n) * TAU, q); return m.v(p, look(p, q), norm(rings > 1 ? [0.25 * smooth(0.8, 1, q) * p[0], 1, 0.25 * smooth(0.8, 1, q) * p[2]] : [0, 1, 0])); }));
  for (let j = 0; j < rings; j++) for (let i = 0; i < n; i++) { const q = (i + 1) % n; j ? m.quad(id[j - 1][i], id[j - 1][q], id[j][q], id[j][i]) : m.tri(mid, id[0][q], id[0][i]); }
  // the turf's own edge, thicker here, thinner there, or the edge of the bare stone, down to the rock
  const low = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, p = at(a, 1), t = green ? 0.1 + 0.16 * h1(i * 3.3 + ph) : 0.05, [x, z] = edge(a); return [m.v([p[0] * 1.012, p[1] - t, p[2] * 1.012], green ? tone(mix(TURF, ROOT, 0.5), 0.78) : tone(LIGHT[k % 5], 0.85), norm([p[0], -0.1, p[2]]), 0, 0.8), m.v([x * 0.97, p[1] - t - 0.03, z * 0.97], tone(ROOT, 0.6), norm([p[0], -1, p[2]]), 0, 0.5)]; });
  for (let i = 0; i < n; i++) { const q = (i + 1) % n; m.quad(id[rings - 1][i], id[rings - 1][q], low[q][0], low[i][0]); m.quad(low[i][0], low[q][0], low[q][1], low[i][1]); }
  // grass, most at the edge and hanging over it; in the bare ones a tuft or two out of a crack; and roots
  // (they are laid half as large again and more in the page, so the blades are fine: tufts of six to ten, no two alike)
  const tufts = Math.round([0, 11, 46][detail] * (green ? 1 : 0.1) * ((long + wide) / 6)), crack = TAU * h1(ph + 5);
  for (let i = 0; i < tufts; i++) {
    const e = (q: number) => h1(i * 4.7 + q * 3.3 + ph), a = green ? TAU * ((i + 0.9 * e(1)) / tufts) * 3 : crack + (i % 2 ? 2.4 : 0) + 0.5 * (e(1) - 0.5), over = e(2) < 0.6, root = at(a, over ? 0.965 : 0.6 + 0.35 * e(3)), big = 0.7 + 0.8 * e(4) ** 1.6, c = mix(mix(TURF, MOSS, 0.5 * e(9)), hex("#b5a765"), 0.45 * e(8) ** 3), n1 = detail === 2 ? 6 + Math.floor(5 * e(10)) : 3;
    for (let g = 0; g < n1; g++) {
      const f = (q: number) => h1(i * 4.7 + g * 11.3 + q * 5.1 + ph), b = a + 1.5 * ((g + 0.5) / n1 - 0.5) + 0.5 * (f(1) - 0.5), way: V3 = [Math.cos(b), 0, Math.sin(b)], side: V3 = [-way[2], 0, way[0]], p = add(root, [0.1 * (f(2) - 0.5), -0.01, 0.1 * (f(3) - 0.5)]), l = big * (over ? 0.15 + 0.13 * f(4) : 0.09 + 0.12 * f(4)), hangs = over && f(5) < 0.65,
        path: V3[] = hangs ? [p, along(along(p, way, 0.5 * l), UP, 0.1 * l), along(along(p, way, 0.85 * l), UP, -0.6 * l)] : [p, along(along(p, way, 0.12 * l), UP, 0.6 * l), along(along(p, way, (0.3 + 0.4 * f(6)) * l), UP, l)];
      blade(m, detail === 2 && (hangs || f(7) < 0.5) ? path : [path[0], path[2]], detail === 2 ? 0.0065 + 0.005 * f(8) : 0.014, side, norm(add(mul(way, 0.22), UP)), tone(c, 0.9 + 0.26 * f(9)), 0.5);
    }
  }
  if (detail && green) for (let i = 0; i < 3 * detail; i++) { const a = TAU * h1(i * 5.1 + ph), l = Math.min(0.55 * deep, 0.25 + 0.6 * h1(i * 2.7 + ph) ** 2), s = detail === 2 ? 5 : 2, [x, z] = edge(a), y = high(a), p = Array.from({ length: s + 1 }, (_, j): V3 => { const q = j / s, b = a + 0.25 * Math.sin(q * 5 + i) * q; return [x * 1.04 + 0.04 * (b - a), y - l * q, z * 1.04 + 0.12 * (b - a)]; }); tube(m, { p, r: p.map((_, j) => lerp(0.022, 0.004, j / s)), w: p.map((_, j) => 0.3 * (j / s)) }, 3, (j, q) => tone(ROOT, 0.8 + 0.3 * h1(j * 3 + q * 5 + i)), { open: 0.85 }); }
  return m.done();
};
export const ISLES_BUDGET: Record<string, number[]> = { islebody: [2600, 9000, 66000], leapstone: [140, 760, 5200] };
export const ISLES: Record<string, Model> = { islebody, leapstone };
