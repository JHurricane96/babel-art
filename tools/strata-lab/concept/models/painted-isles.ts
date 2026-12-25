// What hangs beneath a floating island: from the line where the land on its top ends (isle.ts) down. Broken out of a wall of level beds, and the beds still run through all of it at one height.
import { Mesh, add, clamp, cross, hex, lerp, mix, mul, smooth, sub, tone, tube, type V3 } from "./mesh";
import { facet, h1, mottle, r_ } from "./painted-kit";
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
const BODY = [[0, 1], [0.06, 0.985], [0.16, 0.95], [0.3, 0.84], [0.5, 0.63], [0.7, 0.41], [0.86, 0.23], [0.95, 0.13], [1, 0.07], [1.2, 0.01]], ARCH = [[0, 1], [0.08, 0.985], [0.25, 0.9], [0.5, 0.66], [0.75, 0.4], [0.92, 0.2], [1, 0.1], [1.2, 0.01]], BLUNT = [[0, 1], [0.1, 0.96], [0.28, 0.8], [0.48, 0.6], [0.68, 0.44], [0.85, 0.3], [1, 0.13], [1.2, 0.01]], SPUR = [[0, 1.12], [0.3, 0.92], [0.55, 0.68], [0.76, 0.42], [0.9, 0.24], [1, 0.11], [1.2, 0.01]],
  line = (ps: number[][], t: number) => { for (let i = 1; i < ps.length; i++) if (t <= ps[i][0]) return lerp(ps[i - 1][1], ps[i][1], clamp((t - ps[i - 1][0]) / (ps[i][0] - ps[i - 1][0]))); return ps[ps.length - 1][1]; };
/** The beds of the great wall they were broken out of: light ones that stand out, dark ones that the weather takes first. */
const LIGHT = ["#d2b8a0", "#c8a994", "#dfcab2", "#ccb09a", "#bf9f8e"].map(hex), DIM = ["#7a6167", "#8a6c6b", "#6e5a62", "#937470"].map(hex), DARK = hex("#7d5b54"), STREAK = hex("#6d5652"), MOSS = hex("#66794a"), SHADE = hex("#7d7093"), ROOT = hex("#6e5443"), WATER = hex("#e6eff0"), WET = hex("#5d5a58");
/** The same number for the same place, 0 to 1, softly from one to the next. */
const at3 = (i: number, j: number, k: number) => h1(i * 1.37 + j * 57.31 + k * 113.77),
  soft3 = (x: number, y: number, z: number) => { const [i, j, k] = [x, y, z].map(Math.floor), [u, v, w] = [x - i, y - j, z - k].map((t) => t * t * (3 - 2 * t)); let s = 0; for (let c = 0; c < 8; c++) s += (c & 1 ? u : 1 - u) * (c & 2 ? v : 1 - v) * (c & 4 ? w : 1 - w) * at3(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2)); return s; };
interface Bed { a: number; b: number; c: V3; hard: number; /** Its number in the finest version, by which its look is chosen. */ i: number }
/** Beds from the top down, uneven: packs of thin ones between thick ones, light and dark by turns as a rule. From afar only `few` of the `n` are told apart: the thinnest go into the neighbour most like them, so that the others stay where they are. */
function bedsOf(ph: number, top: number, end: number, n: number, few = n): Bed[] {
  const w = Array.from({ length: n }, (_, i) => (0.3 + 1.7 * h1(i * 5.3 + ph) ** 2) * (0.62 + (0.8 * i) / n)), all = w.reduce((a, b) => a + b, 0), out: Bed[] = [];
  let y = top, light = true;
  w.forEach((t, i) => { const d = ((top - end) * t) / all, k = h1(i * 2.7 + ph * 3); out.push({ b: y, a: (y -= d), c: mix(light ? LIGHT[Math.floor(k * 5)] : DIM[Math.floor(k * 4)], light ? DIM[1] : LIGHT[4], 0.25 * h1(i * 9.1 + ph)), hard: light ? 0.55 + 0.45 * k : 0.35 * k, i }); if (h1(i * 7.7 + ph) < 0.8) light = !light; });
  while (out.length > few) {
    let k = 1; const thick = (b: Bed) => b.b - b.a; out.forEach((b, i) => { if (i && thick(b) < thick(out[k])) k = i; });
    const unlike = (b?: Bed) => (b ? Math.abs(b.c[0] - out[k].c[0]) + 0.02 * (thick(b) / (top - end)) : 9), j = unlike(out[k - 1]) < unlike(out[k + 1]) ? k - 1 : k + 1, [p, q] = [out[Math.min(j, k)], out[Math.max(j, k)]], w = thick(q) / (thick(p) + thick(q)), more = w > 0.5 ? q : p;
    out.splice(Math.min(j, k), 2, { b: p.b, a: q.a, c: mix(p.c, q.c, w), hard: lerp(p.hard, q.hard, w), i: more.i });
  }
  return out;
}
interface Mass {
  /** Points round it: how many. */ n: number;
  /** Its outline at the top: a place for each angle (x, z), and which way is out. */ rim: (a: number) => [number, number];
  /** Where it all runs to. */ tip: [number, number];
  /** How high its upper end is, at an angle; how far down it goes (both m, y up). */ top: (a: number) => number; end: number;
  shape: number[][]; beds: Bed[];
  /** How many masses stand side by side round it, each with an end of its own. */ lobes: number;
  /** Which way (angle) the lobes that go deepest hang. */ deep: number;
  ph: number; u: number; rows: number;
  skin: (p: V3, own: V3, up: number) => V3; open: (p: V3, up: number) => number;
}
/** Rock that hangs: its outline above drawn together evenly to a point below, cloven from top to bottom, each part broken off at a depth of its own, the beds running through all of it as ledges. */
function hang(m: Mesh, o: Mass) {
  const { ph, u, lobes: L } = o, from = Array.from({ length: L }, (_, k) => ((k + 0.62 * (h1(k * 3.9 + ph) - 0.5)) / L) * TAU + ph),
    lobe = (a: number) => { const x = ((((a - from[0]) / TAU) % 1) + 1) % 1; let k = L - 1; while (k > 0 && ((((from[k] - from[0]) / TAU) % 1) + 1) % 1 > x) k--; const b = (((from[k] - from[0]) / TAU) % 1 + 1) % 1, e = k + 1 < L ? (((from[k + 1] - from[0]) / TAU) % 1 + 1) % 1 : 1; return { k, t: (2 * (x - b)) / (e - b) - 1, wide: e - b }; },
    // (a point stands at each cleft; the rest are spread between)
    A = [...from.map((a) => ((a % TAU) + TAU) % TAU), ...Array.from({ length: Math.max(4, o.n - L) }, (_, k) => ((k + 0.5 * h1(k * 3.3 + ph)) / Math.max(4, o.n - L)) * TAU)].sort((a, b) => a - b), N = A.length,
    G = A.map((a) => { const l = lobe(a), mid = from[l.k] + l.wide * Math.PI, toward = 0.5 + 0.5 * Math.cos(mid - o.deep), e = lerp(0.42 + 0.46 * h1(l.k * 8.3 + ph), 1, toward ** 4) * (1 - 0.26 * l.t * l.t); return { a, l, e, x: o.rim(a), c: Math.cos(a), s: Math.sin(a), top: o.top(a) }; }),
    mean = (o.beds[0].b - o.beds[o.beds.length - 1].a) / o.beds.length, across = (b: Bed, i: number) => { const t = ((b.b - b.a) / mean) * (b.a < 0.45 * o.end ? 0.6 : 1); return o.rows > 2 ? (t > 1.5 ? [0, 0.12, 0.42, 0.52, 0.76, 0.98] : t > 0.6 ? [0, 0.22, 0.6, 0.97] : [0, 0.35, 0.96]) : o.rows > 1 ? (t > 1 ? [0, 0.4, 0.85] : [0, 0.7]) : [0]; }, H = -o.end,
    point = (k: number, y: number, bed: number, q: number): V3 => {
      // (its clefts lean and wander on their way down, and its points with them: straight ones made a woven basket of it)
      const g = G[k], down = clamp((g.top - y) / (g.top + H)), turn = 0.62 * smooth(0, 0.22, down) * (soft3(g.a * 1.1 + ph, y / (52 * u), 3.3) - 0.5) + 0.12 * smooth(0, 0.1, down) * (soft3(g.a * 4 + ph, y / (15 * u), 8.1) - 0.5), a = g.a + turn, C = Math.cos(a), S = Math.sin(a), edge = turn ? o.rim(a) : g.x, f = Math.max(line(o.shape, down / g.e), 0.46 * line(o.shape, down)), [X, Z] = [lerp(o.tip[0], edge[0], f), lerp(o.tip[1], edge[1], f)], r = Math.hypot(X - o.tip[0], Z - o.tip[1]), B = o.beds[bed], id = B.i, room = clamp(r / (16 * u)),
        // the cleft between two masses, deepest half way down; it wanders
        cleft = Math.exp(-((((1 - Math.abs(g.l.t)) * g.l.wide * r * TAU) / (5.5 * u)) ** 2)) * (0.35 + 0.65 * smooth(0, 0.25, down)) * (0.5 + 0.8 * h1(g.l.k * 4.1 + ph)) * smooth(0.22, 0.5, soft3(g.l.k * 5.3 + (g.l.t > 0 ? 5.3 : 0) + ph, down * 3.4, 6.1)),
        lobeOut = 0.07 * r * (1 - g.l.t ** 4) * (0.5 + h1(g.l.k * 6.1 + ph)) * smooth(0.02, 0.2, down),
        // blocks along a bed: few, broad, each a step further out or in than the next, one in ten gone; most beds run on whole
        along = (g.a * (7 + 13 * h1(id * 3.1 + ph))) / TAU + ph, b1 = h1(Math.floor(along) * 5.7 + id * 13.1 + ph), chip = (b1 < 0.12 ? -5.5 : 2.4 * (b1 - 0.5)) * u * (0.4 + B.hard) * smooth(0.35, 0.6, h1(id * 7.7 + ph)),
        ledge = (B.hard - 0.45) * 5.2 * u * (0.5 + h1(id * 4.9 + g.l.k * 2.3 + ph)), belly = B.hard > 0.5 ? (q <= 0 ? -0.7 : q > 0.4 && q < 0.45 && o.rows > 2 ? -1.1 * h1(id * 6.3 + g.l.k * 1.7 + ph) : 0.45) : 1.6 * q - 0.8,
        big = 7 * u * (soft3(X / (34 * u) + ph, y / (46 * u), Z / (34 * u)) - 0.5), small = 4.6 * u * (soft3(X / (8 * u) + ph, y / (6 * u), Z / (8 * u)) - 0.5) + 0.6 * u * (h1(k * 5.3 + id * 9.7 + q * 31 + ph) - 0.5),
        d = room * (ledge + chip + belly * u + big * smooth(0, 0.12, down) + small + lobeOut) - 0.2 * Math.min(r, 34 * u) * cleft * smooth(0, 0.06, down);
      // (never out over the edge above it)
      const at: [number, number] = [X + C * Math.min(d, 0.5 * u + (0.05 + down) * 14 * u), Z + S * Math.min(d, 0.5 * u + (0.05 + down) * 14 * u)];
      return [at[0], y, at[1]];
    },
    // where a bed ends is not the same height all round
    level = (i: number, k: number) => { if (i <= 0) return G[k].top; const b = o.beds[i - 1], id = o.beds[Math.min(i, o.beds.length - 1)].i, t = i < o.beds.length ? Math.min(b.b - b.a, o.beds[i].b - o.beds[i].a) : b.b - b.a, g = G[k]; return Math.min(G[k].top - 0.02 * id, b.a + t * (0.2 * (h1(g.l.k * 3.7 + id * 2.1 + ph) - 0.5) + 0.34 * (soft3(g.a * 2.6 + ph, id * 3.3, 1.7) - 0.5))); };
  const rows: { p: V3[]; i: number }[] = [];
  o.beds.forEach((b, i) => { for (const q of across(b, i)) rows.push({ i, p: G.map((_, k) => point(k, lerp(level(i, k), level(i + 1, k), q), i, o.rows > 1 ? q : 0.5)) }); });
  const last = rows[rows.length - 1].p, end: V3 = [o.tip[0], o.end * 1.012, o.tip[1]];
  // one bed is one face that bends: its light runs on from point to point, sideways and down, and breaks only at its upper and lower edge, and where a block has broken out
  const face = rows.slice(1).map((b, j) => G.map((g, k): V3 => {
    const a = rows[j], q = (k + 1) % N, w = cross(sub(a.p[q], b.p[k]), sub(b.p[q], a.p[k])), l = Math.hypot(...w); if (l < 1e-6) return [0, 0, 0];
    const n = mul(w, 1 / l); if (Math.abs(n[1]) >= 0.98) return [0, Math.hypot(b.p[k][0] - o.tip[0], b.p[k][2] - o.tip[1]) > Math.hypot(a.p[k][0] - o.tip[0], a.p[k][2] - o.tip[1]) ? 1 : -1, 0];
    return n[0] * g.c + n[2] * g.s + 0.001 * n[1] < 0 ? mul(n, -1) : n;
  })), same = (j: number, i: number) => j >= 0 && j + 1 < rows.length && rows[j].i === rows[j + 1].i && rows[j].i === i;
  for (let j = 0; j + 1 < rows.length; j++) for (let k = 0; k < N; k++) {
    const q = (k + 1) % N, a = rows[j], b = rows[j + 1], own = face[j][k]; if (!own[0] && !own[1] && !own[2]) continue;
    const B = o.beds[b.i], deep = 1 - 0.3 * Math.exp(-((1 - Math.abs(G[k].l.t)) * 9)), bed = a.i === b.i,
      // (the faces that meet at a corner of this one, those of the same bed that look nearly the same way)
      bend = (dj: number, dk: number): V3 => { let n = own; for (const [x, y] of [[0, dk], [dj, 0], [dj, dk]]) { if (x && !(bed && same(j + x, a.i))) continue; const f = face[j + x][(k + y + N) % N]; if (f[0] * own[0] + f[1] * own[1] + f[2] * own[2] > 0.45) n = add(n, f); } return mul(n, 1 / Math.hypot(...n)); },
      ids = ([[a.p[k], -1, -1, k], [a.p[q], -1, 1, q], [b.p[q], 1, 1, q], [b.p[k], 1, -1, k]] as [V3, number, number, number][]).map(([p, dj, dk, at]) => {
        const n = bend(dj, dk), g = G[at], light = 0.88 + 0.24 * soft3(g.a * 3.1 + ph + B.i * 1.7, p[1] / (3 * u) + B.i * 5.1, 4.4);
        return m.v(p, tone(o.skin(p, B.c, n[1]), light * (0.86 + 0.14 * deep)), n, 0, o.open(p, n[1]) * deep);
      });
    m.quad(ids[0], ids[1], ids[2], ids[3]);
  }
  for (let k = 0; k < N; k++) facet(m, [last[k], last[(k + 1) % N], end], [G[k].c, -0.5, G[k].s], (p) => o.skin(p, o.beds[o.beds.length - 1].c, -0.4), 0.7);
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

const islebody: Model = (seed, P) => {
  const detail = clamp(Math.round(Number(P.detail ?? 2)), 0, 2), kind = ((Math.floor(seed) % 4) + 4) % 4, list = (v: unknown) => String(v ?? "").split(",").filter(Boolean).map(Number), own = list(P.rim),
    // (its edge may be handed over: `rim` and `high`, numbers with commas between; then its breadth is theirs)
    size = own.length > 7 ? 2 * Math.sqrt(own.reduce((t, r) => t + r * r, 0) / own.length) : Number(P.size ?? [200, 170, 220, 90][kind]), I = own.length > 7 ? isleOf(seed, own, list(P.high)) : isle(seed, size), D = Number(P.deep ?? I.deep), u = size / 200, ph = seed * 2.3 + 0.9,
    m = new Mesh("solid", true), turf = P.turf ? hex(String(P.turf)) : MOSS, C = Math.cos(I.turn), S = Math.sin(I.turn),
    // (the edge at 360 angles: it is asked often here)
    E = Array.from({ length: 361 }, (_, i) => I.rim((i / 360) * TAU)), rim = (a: number) => { const x = ((((a / TAU) % 1) + 1) % 1) * 360, i = Math.floor(x); return lerp(E[i], E[i + 1], x - i); },
    // where the spring leaves the rock
    spout = I.turn + [2.2, 1.35, 5.4, 3.9][kind] + 0.3 * (h1(ph * 7) - 0.5), big = Math.max(u, 0.45),
    skin = (p: V3, own: V3, up: number): V3 => {
      const a = Math.atan2(p[2], p[0]), y = p[1] / D, d = Math.atan2(Math.sin(a - spout), Math.cos(a - spout)) * Math.hypot(p[0], p[2]),
        streak = smooth(0.4, 0.95, 0.5 + 0.5 * Math.sin(a * 23 + 1.5 * Math.sin(y * 9 + ph)) * Math.sin(a * 11 + ph)) * smooth(-0.75, -0.05, y);
      let c = mix(own, STREAK, 0.34 * streak * (up > 0.5 ? 0 : 1));
      // moss where light and wet come: on what looks up, thick near the edge, none far down; and in patches down from the edge
      const near = p[1] - I.high(a), low = 6 * big + 22 * big * soft3(a * 5 + ph, 0.5, 7.7) ** 2;
      c = mix(c, tone(turf, 0.82), 0.85 * smooth(0.2, 0.6, up) * smooth(-0.55, -0.08, y) + 0.7 * smooth(-low, -0.3 * low, near) * smooth(0.35, 0.65, soft3(p[0] / (7 * big) + ph, p[1] / (12 * big), p[2] / (7 * big))) * (up > -0.4 ? 1 : 0));
      c = mix(c, SHADE, 0.32 * smooth(-0.15, -0.8, up));
      c = mix(c, WET, 0.6 * smooth(5 * u, 1.5 * u, Math.abs(d)) * smooth(-0.42, -0.1, y));
      return tone(c, mottle(p, 9 * u, ph));
    },
    open = (p: V3, up: number) => (up < -0.4 ? 0.62 : 0.95 - 0.12 * smooth(0, -D, p[1])),
    // (the shares above were set for an edge of ours: beneath another edge each keeps its share of the way out to it)
    ours = own.length > 7 ? isle(seed, size) : undefined, half = size / 2,
    spurs = SPURS[kind].map((s) => { const a = Math.atan2(s.at[1], s.at[0]), f = ours ? lerp(1, rim(a + I.turn) / ours.rim(a + ours.turn), smooth(0, 0.3, Math.hypot(...s.at))) : 1, x = s.at[0] * f * half, z = s.at[1] * f * half; return { ...s, r: s.r * clamp(f, 0.72, 1.1) * half, x: x * C - z * S, z: x * S + z * C }; });

  // ---- the turf over the edge: a lip of uneven depth, then the rock
  const N = [60, 96, 130][detail], thick = (a: number) => big * (0.7 + 2.6 * soft3(a * 14 + ph, 1.1, 2.2) ** 2), lipRows = [(a: number): [number, number] => [-1.5, I.high(a) - 0.6], (a: number): [number, number] => [0.5 + 0.7 * soft3(a * 23 + ph, 5.5, 2.2), I.high(a) - 0.35], (a: number): [number, number] => [0.3 + 0.8 * soft3(a * 23 + ph, 5.5, 2.2), I.high(a) - 0.4 - thick(a)], (a: number): [number, number] => [-1.4 * big, I.high(a) - 0.5 - thick(a)]].slice(0, detail ? 4 : 2);
  const lip = lipRows.map((f) => Array.from({ length: N }, (_, k): V3 => { const a = (k / N) * TAU, [o, y] = f(a), r = I.rim(a) + o; return [Math.cos(a) * r, y, Math.sin(a) * r]; }));
  for (let j = 0; j + 1 < lip.length; j++) for (let k = 0; k < N; k++) { const q = (k + 1) % N, a = ((k + 0.5) / N) * TAU; facet(m, [lip[j][k], lip[j][q], lip[j + 1][q], lip[j + 1][k]], j === 0 ? [0, 1, 0] : j === 1 ? [Math.cos(a), 0.4, Math.sin(a)] : [0, -1, 0], (p) => tone(j === 2 ? mix(ROOT, turf, 0.35) : mix(turf, ROOT, 0.3 * +(j === 1) * h1(k * 3.1 + ph)), (j === 1 ? 0.88 : 1) * (0.88 + 0.24 * h1(k * 1.7 + ph))), j === 2 ? 0.5 : 0.95, 0.4); }

  // ---- the rock itself, and what it runs out into besides its deepest point
  const beds = bedsOf(ph, -0.4 * big, -D, 24, [12, 19, 24][detail]), first = spurs[0], tipOf = (s: { x: number; z: number }): [number, number] => [s.x, s.z], two = kind === 2;
  hang(m, { n: [34, 68, 90][detail], lobes: 11, rows: [1, 2, 3][detail], ph, u: big, tip: two ? [0, 0] : tipOf(first), deep: Math.atan2(first.z, first.x), end: two ? -0.44 * D : -D, top: (a) => I.high(a) - 0.5 - (detail ? 0.55 * thick(a) : 0), rim: (a) => { const r = I.rim(a) - 0.7 * big; return [Math.cos(a) * r, Math.sin(a) * r]; }, shape: two ? ARCH : BODY, beds: two ? beds.filter((b) => b.b > -0.44 * D) : beds, skin, open });
  spurs.forEach((s, n) => {
    if (!n && !two) return;
    // (it stands out of the slope of the rock, no higher than that)
    const top = -0.1 * D, end = -D * s.to, w = I.turn + 0.8 * (h1(n * 3.7 + ph) - 0.5), rest = beds.filter((b) => b.b > end && b.a < top).map((b) => ({ ...b, b: Math.min(b.b, top), a: Math.max(b.a, end) })), inside = 0.93;
    hang(m, { n: [9, 18, 22][detail], lobes: 4, rows: [1, 1, 2][detail], ph: ph + n * 5.3, u: big * 0.8, tip: [s.x + 0.12 * s.r * Math.cos(n * 2 + ph), s.z + 0.12 * s.r * Math.sin(n * 2 + ph)], deep: n * 2.4 + ph, end, top: () => top, shape: SPUR, beds: rest, skin, open,
      rim: (a) => {
        const c = Math.cos(a - w), t = Math.sin(a - w) / (s.flat ?? 0.9); let r = s.r / Math.hypot(c, t); const far = (r: number) => { const X = s.x + Math.cos(a) * r, Z = s.z + Math.sin(a) * r; return Math.hypot(X, Z) - inside * rim(Math.atan2(Z, X)); };
        if (far(r) > 0) { let lo = 0, hi = r; for (let i = 0; i < 9; i++) { const c = (lo + hi) / 2; far(c) > 0 ? (hi = c) : (lo = c); } r = Math.max(lo, 0.06 * half); }
        return [s.x + Math.cos(a) * r, s.z + Math.sin(a) * r];
      } });
  });

  // it settled askew when it broke out: its beds dip to one side (not the edge, which the land above keeps)
  const dip = [0.075 * Math.cos(ph * 2), 0.075 * Math.sin(ph * 2)];
  for (let i = 0; i < m.pos.length; i += 3) m.pos[i + 1] += (dip[0] * m.pos[i] + dip[1] * m.pos[i + 2]) * smooth(-0.035 * size, -0.12 * size, m.pos[i + 1]);

  // ---- roots over the edge, in a few places, and the spring
  // (and green: curtains of it over the upper beds, thick in the middle, a few long strands; none like the next)
  if (detail) for (let g = 0, C1 = detail === 2 ? 15 : 9; g < C1; g++) {
    const a0 = ((g + 0.8 * h1(g * 3.7 + ph)) / C1) * TAU + ph, wide = big * (5 + 13 * h1(g * 5.1 + ph)), long = big * (4 + 15 * h1(g * 7.9 + ph) ** 2), n = detail === 2 ? 5 + Math.round(wide / big) : 5;
    for (let i = 0; i < n; i++) {
      const x = (2 * (i + 0.6 * h1(i * 3.1 + g * 7 + ph))) / n - 1, a = a0 + (x * wide) / rim(a0), l = long * (1 - 0.75 * x * x) * (0.35 + 0.9 * h1(i * 5.9 + g * 3.3 + ph) ** 1.5), w = (wide / n) * (0.7 + 0.8 * h1(i * 2.3 + g)) * (detail === 2 ? 1 : 1.3), y = I.high(a) - 0.45, r = I.rim(a) + 0.9 + 0.7 * h1(i * 9.7 + g + ph), sway = 0.12 * l * (h1(i * 4.3 + g * 1.9) - 0.5),
        out: V3 = [Math.cos(a), 0, Math.sin(a)], at = (o: number, h: number, d = 0): V3 => [out[0] * (r + d) - out[2] * o, y - h, out[2] * (r + d) + out[0] * o], c = tone(mix(turf, MOSS, 0.6 * h1(i * 1.7 + g * 2.9)), 0.72 + 0.4 * h1(i * 8.3 + g * 1.3 + ph)), low = tone(c, 0.8), put = (ps: V3[]) => facet(m, ps, add(out, [0, 0.35, 0]), (p) => mix(c, low, clamp((y - p[1]) / l)), 0.9, 0.6);
      const mid = 0.45 + 0.2 * h1(i * 6.7 + g); put([at(-0.5 * w, 0), at(0.5 * w, 0), at(0.36 * w + 0.4 * sway, mid * l, 0.25), at(-0.36 * w + 0.4 * sway, mid * l, 0.25)]), put([at(-0.36 * w + 0.4 * sway, mid * l, 0.25), at(0.36 * w + 0.4 * sway, mid * l, 0.25), at(sway, l, -0.2)]);
    }
  }
  if (detail) for (let g = 0; g < 4; g++) {
    const a0 = spout + 0.9 + g * 1.45 + 0.5 * h1(g * 3.3 + ph);
    for (let i = 0, n = detail === 2 ? 5 : 2; i < n; i++) {
      const a = a0 + (0.035 * (i - 2) + 0.02 * h1(i * 5 + g)) / Math.max(0.5, u), r = I.rim(a), y = I.high(a), l = u * (8 + 20 * h1(i * 7.3 + g * 3 + ph) ** 1.6), w = u * (0.35 + 0.35 * h1(i * 3.7 + g)), s = detail === 2 ? 7 : 3;
      const p = Array.from({ length: s + 1 }, (_, j): V3 => { const q = j / s, b = a + (0.02 * Math.sin(q * 5 + i * 2 + g) * q) / Math.max(0.5, u), o = j === 0 ? 0.6 : 2.2 + u * (0.3 + 1.6 * q * h1(i + g * 3)); return [Math.cos(b) * (r + o), y - 0.5 - w - l * q ** 1.25, Math.sin(b) * (r + o)]; });
      tube(m, { p, r: p.map((_, j) => lerp(w, 0.01, (j / s) ** 0.8)), w: p.map(() => 0) }, 3, (j, k) => tone(j < 2 ? mix(ROOT, turf, 0.3) : ROOT, 0.85 + 0.25 * h1(j * 3 + k * 5 + i)), { open: 0.85 });
    }
  }
  if (detail) {
    const r = I.rim(spout), y0 = I.high(spout) - 0.03 * size, out: V3 = [Math.cos(spout), 0, Math.sin(spout)], side: V3 = [-out[2], 0, out[0]], put = (o: number, y: number, w: number): V3 => add([out[0] * o, y, out[2] * o], [side[0] * w, 0, side[2] * w]);
    for (let i = 0, n = detail === 2 ? 6 : 3; i < n; i++) {
      const w = u * 1.1 * (i - (n - 1) / 2) * (detail === 2 ? 0.55 : 1), l = D * r_(() => h1(i * 6.1 + ph), 0.3, 0.62), s = detail === 2 ? 10 : 5, p = Array.from({ length: s + 1 }, (_, j): V3 => { const q = j / s; return put(r - 5 * u + u * 9 * (1 - (1 - q) ** 4) + u * 1.5 * q, y0 - l * q ** 1.7, w * (1 + 1.6 * q) + 0.5 * u * Math.sin(q * 7 + i * 2) * q); });
      tube(m, { p, r: p.map((_, j) => u * lerp(1.05, 0.06, (j / s) ** 1.3)), w: p.map(() => 0) }, 4, (j, k) => tone(mix(WATER, hex("#bcd0d6"), h1(j * 2.3 + k + i)), 1), { open: 1 });
    }
  }
  return m.done();
};
export const ISLES_BUDGET: Record<string, number[]> = { islebody: [1400, 8000, 24000] };
export const ISLES: Record<string, Model> = { islebody };
