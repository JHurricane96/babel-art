// Trees made to be painted. The painted look turns single leaves into specks, and what it draws well
// is masses: a lit top, a dark inside, a broken edge. So a tree here is a plan, made once from its
// seed: its wood, and the masses of leaves its branches hold up. It is drawn from that plan near,
// middle and far, so that it keeps one outline as the camera comes nearer.
//
//   detail 3  close   to about 14 m    at most 34,000            as near, in finer strokes: for the few one walks right by
//   detail 2  near    to about 40 m    at most 12,000 triangles  every mass, parted into sprigs on their twigs: a broadleaf's small dark cores, its leaves strokes round them
//   detail 1  middle  to about 200 m   at most 1,300             the same masses, a broadleaf's again a dark core with strokes round it; hidden wood left out
//   detail 0  far     beyond           at most   150             the masses gathered into a few
//
// The kinds themselves are in painted-kinds.ts.
import { Mesh, UP, add, along, at, bounds, clamp, cross, dot, hex, len, lerp, mix, mul, norm, rng, smooth, sub, tone, tube, type Limb, type V3 } from "./mesh";
import type { MeshData, Model } from "./types";

export type Rand = () => number;
export const TAU = Math.PI * 2,
  DEG = Math.PI / 180;
/** The most triangles of a tree: far, middle, near, and close, for the few one walks right by. */
export const PAINT_BUDGET = [150, 1300, 12000, 34000];

/** A mass of leaves: a dome over a rim, its underside in shade. It stands on `up`, and is longest along `out`. */
export interface Mass {
  c: V3;
  up: V3;
  out: V3;
  /** Half its length along `out`, half its width across. */
  rx: number;
  rz: number;
  /** How far it rises above its rim, and goes below it. */
  top: number;
  under: number;
  /** How far its rim hangs down (m). */
  hang: number;
  /** Lighter or darker than the rest (-1 to 1), and how much of the accent colour is in it (0 to 1). */
  shade: number;
  warm: number;
  /** How uneven its rim is. */
  rough: number;
  /** Its share of the dabs (1), and how far the wind moves it (0 to 1). */
  dabs: number;
  wind: number;
  /** Its own number, for the shape of its rim. */
  id: number;
}
/** A leaf big enough to be painted by itself: a palm's, a fern's, a banana's. */
export interface Frond {
  /** "feather": teeth down both sides of a rib. "fan": blades spread from the end of a stalk. "paddle": broad, and torn. */
  form: "feather" | "fan" | "paddle";
  /** Where it leaves the stem, which way it sets out, how long it is, and half its width (m). */
  b: V3;
  d: V3;
  L: number;
  half: number;
  /** How far it bows over by its end, and how far its two halves fold down (shares of its length and its width). */
  bow: number;
  fold: number;
  /** Bare stalk, as a share of its length. */
  stalk: number;
  shade: number;
  /** Dead: it takes the colours of `Style.dead`. */
  dead: boolean;
  id: number;
}
/** Wood: a limb, and how soon it is left out farther off (0 the trunk, 1 limbs, 2 branches, 3 twigs). */
export interface Wood {
  l: Limb;
  level: number;
}
export interface Style {
  /** Leaf colours from deep shade to full light, and one that turns up among them. */
  leaf: string[];
  accent?: string;
  /** The same in autumn, for a kind that turns. */
  autumn?: string[];
  /** Dead fronds, dark to light. */
  dead?: string[];
  /** Bark at a place: `u` 0 to 1 up the tree, `k` round it. */
  bark: (p: V3, u: number, k: number, n: number) => V3;
  /** A dab of leaves near by: its length (m) and its width as a share of that. */
  dab: number;
  wide: number;
  /** Which way dabs lie: out from the surface, down, astray, and how far they are turned about their length. */
  lift?: number;
  droop?: number;
  stray?: number;
  twist?: number;
  /** The share of dabs that stand on the rim. */
  rim?: number;
  /** How the masses are gathered far off: by where they are, or by height (trees in tiers). */
  far?: "space" | "tiers";
  /** For crowns in flat layers: how much more a step up counts than a step aside when masses are gathered (1). */
  layered?: number;
  lumps?: number;
  /** How much a mass is lit as part of the whole crown and not as its own dome (0 to 1). */
  whole?: number;
  /** How much lighter the top of a mass is than its rim (0.18). */
  form?: number;
  /** Relief of the bark near by. */
  relief?: number;
  /** The share of the triangles that are bodies, and not dabs, in the middle distance (0.58). */
  bodies?: number;
  /** How much of a mass is body near by, and how much the dabs that stand out of it (0.86). */
  body?: number;
  /** Lighter (or darker) far off and in the middle distance, where a kind's tones do not come out even: `[far, middle]`. */
  pale?: [number, number];
  /** Farther off, with fewer dabs, a mass is drawn this much thicker and wider to cover as much. */
  puff?: [number, number];
  /** Farther off, how ragged the hem of a mass is: every other point of its rim hangs lower and stands
   * farther out (0.25). Without it a mass is a loaf. */
  hem?: number;
  /** Near by, how far across (half, m) the sprigs are that a mass is parted into (1.05 dabs); 0 leaves it whole. */
  sprig?: number;
  /** Near by, the crown is built as it grows: twigs in every mass, twiglets on them, and on those sprays of leaves, so long (m) and so wide beside that, each one stroke (sprays.ts cuts them into leaves as one comes near). */
  spray?: { long: number; wide: number; /** In the middle distance, how much of their slant up or down they keep (1): less for a crown of level pads, or they stand up out of it like spikes. */ slant?: number };
  /** A crown of sprays in flower: such a share of those on top and outside, in these colours from dark to light, some masses full of them and others hardly. */
  bloom?: { share: number; cs: string[] };
  /** Near by, how far in the gaps between the leaves of a sprig go (0.58): less for needles, which are cut to the twig. */
  cut?: number;
  /** Near by, how far its sprigs spread (1): more where the crown would be thinner than from afar. */
  full?: number;
  /** In the middle distance, its own most triangles (PAINT_BUDGET): fewer for what stands in woods by the thousand. */
  middle?: number;
  /** In the middle distance, how many leaves deep it is beside how it is near by (1). */
  deep?: number;
  /** In the middle distance, how far out the core of a mass goes at the least (0.7 of the way to its rim). What hangs in strands needs a small one, or its plate shows between them. */
  core?: number;
  /** Near by its sprigs are needles, not leaves: dark twigs, and narrow strokes over them. */
  needles?: boolean;
  /** Its masses are curtains, open below: a willow's. */
  veil?: boolean;
  /** How many limbs are drawn far off, where a crown stands on limbs and not on its trunk (0). */
  arms?: number;
  /** How many times its own thickness a thin trunk may have far off (1.8; 1.2 under fronds), where it would be too thin to see:
   *  less where the trunk is much of the tree, or it would be seen to swell. */
  stout?: number;
  /** How many sides its trunk has far off (3): more where the trunk is most of the tree. */
  sides?: number;
}
export interface Plan {
  h: number;
  wood: Wood[];
  masses: Mass[];
  fronds: Frond[];
  style: Style;
  /** Its own most triangles, far, middle and near, where it is not a tree (PAINT_BUDGET). */
  budget?: number[];
}

export const ramp = (cs: V3[], t: number): V3 => {
  const x = clamp(t) * (cs.length - 1),
    i = Math.min(cs.length - 2, Math.floor(x));
  return mix(cs[i], cs[i + 1], x - i);
};
export const azel = (az: number, el: number): V3 => [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)];
export const ball = (R: Rand): V3 => {
  const y = R() * 2 - 1,
    a = R() * TAU,
    r = Math.sqrt(1 - y * y);
  return [Math.cos(a) * r, y, Math.sin(a) * r];
};
const h1 = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
/** v with what lies along n taken out, one long. */
const flat = (v: V3, n: V3): V3 => {
  const f = sub(v, mul(n, dot(v, n)));
  return len(f) < 1e-4 ? norm(cross(n, Math.abs(n[0]) < 0.8 ? [1, 0, 0] : [0, 0, 1])) : norm(f);
};

// ------------------------------------------------------------ growing one

export class Grow {
  wood: Wood[] = [];
  masses: Mass[] = [];
  fronds: Frond[] = [];
  constructor(
    public R: Rand,
    public h: number,
  ) {}
  r = (a: number, b: number) => a + (b - a) * this.R();
  /** Give or take a share: `j(0.2)` is 0.8 to 1.2. */
  j = (k: number) => 1 + (this.R() * 2 - 1) * k;

  /** A trunk through the points given (the first at the ground), `r0` thick at breast height and `r1` at its top. */
  trunk(ps: V3[], r0: number, r1: number, o: { flare?: number; n?: number; taper?: number; level?: number } = {}): Limb {
    const n = o.n ?? 11,
      l: Limb = { p: [], r: [], w: [] };
    for (let i = 0; i <= n; i++) {
      // rings closer together at the foot, where it flares
      const s = (i / n) ** 1.35,
        p = curve(ps, s);
      // the thicker, the deeper: on a slope, or leaning, no edge of its foot may show
      if (i === 0) p[1] = -Math.max(0.35, r0 * 1.1);
      l.p.push(p);
      l.r.push(lerp(r0, r1, s ** (o.taper ?? 0.9)) * (1 + (o.flare ?? 0.8) * Math.exp(-Math.max(0, p[1]) / (r0 * 1.05))));
      // (a leaning trunk's ring reaches lower on one side)
      l.w.push(p[1] <= Math.max(0.3, 0.9 * l.r[i]) ? 0 : 0.25 * clamp(p[1] / this.h) ** 1.6);
    }
    this.wood.push({ l, level: o.level ?? 0 });
    return l;
  }
  /** A limb from a place on another to `to`: it leaves along its parent, then turns (`up` lifts its end, less than 0 lowers it). */
  limb(from: Limb, s: number, to: V3, o: { r?: number; end?: number; up?: number; along?: number; crook?: number; level?: number; n?: number; /** A root: it may go under the ground (over an edge and down), and the wind does not move it. */ root?: boolean } = {}): Limb {
    const { R } = this,
      b = at(from, s),
      d = sub(to, b.p),
      L = len(d),
      dir = norm(d),
      t0 = norm(add(mul(b.t, o.along ?? 0.55), dir)),
      t1 = norm(add(dir, [0, o.up ?? 0.3, 0])),
      p1 = along(b.p, t0, L * 0.36),
      p2 = along(to, t1, -L * 0.34),
      n = o.n ?? 6,
      r0 = Math.min(o.r ?? b.r * 0.62, b.r * 0.92),
      r1 = o.end ?? Math.max(Math.min(0.012, 0.005 * this.h), r0 * 0.28),
      ck = (o.crook ?? 0.05) * L,
      a = flat(ball(R), dir),
      c = cross(dir, a),
      f1 = R() * TAU,
      f2 = R() * TAU,
      l: Limb = { p: [], r: [], w: [] };
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        q = 1 - u,
        env = Math.sin(u * Math.PI) ** 0.7,
        p: V3 = [0, 1, 2].map((e) => q ** 3 * b.p[e] + 3 * q * q * u * p1[e] + 3 * q * u * u * p2[e] + u ** 3 * to[e]) as V3;
      const q3 = along(p, a, ck * env * Math.sin(u * 7 + f1), c, ck * env * Math.sin(u * 9.5 + f2));
      // a low bough rests on the ground, it does not go into it
      l.p.push(o.root ? q3 : [q3[0], Math.max(Math.min(0.08, 0.06 * this.h), q3[1]), q3[2]]);
      l.r.push(lerp(r0, r1, u ** 0.8));
      l.w.push(o.root ? 0 : b.w + (0.75 - b.w) * u * u);
    }
    this.wood.push({ l, level: o.level ?? 1 });
    return l;
  }
  /** A mass of leaves. `r` is its size across; the rest are shares of it. */
  mass(c: V3, r: number, o: Partial<Pick<Mass, "up" | "out" | "shade" | "warm" | "rough" | "dabs" | "wind" | "hang">> & { long?: number; high?: number; under?: number } = {}): Mass {
    const { R } = this,
      up = norm(o.up ?? UP),
      m: Mass = {
        c,
        up,
        out: flat(o.out ?? ball(R), up),
        rx: r * (o.long ?? 1),
        rz: r,
        top: r * (o.high ?? 0.5),
        under: r * (o.under ?? 0.22),
        hang: r * (o.hang ?? 0.1),
        shade: o.shade ?? R() * 2 - 1,
        warm: o.warm ?? 0,
        rough: o.rough ?? 0.2,
        dabs: o.dabs ?? 1,
        wind: o.wind ?? 0.55,
        id: Math.floor(R() * 1e6),
      };
    this.masses.push(m);
    return m;
  }
  frond(form: Frond["form"], b: V3, d: V3, L: number, o: Partial<Omit<Frond, "form" | "b" | "d" | "L">> = {}): Frond {
    const q: Frond = { form, b, d: norm(d), L, half: L * 0.14, bow: 0.4, fold: 0.5, stalk: 0.12, shade: this.R() * 2 - 1, dead: false, id: Math.floor(this.R() * 1e6), ...o };
    this.fronds.push(q);
    return q;
  }
  /** A branch to a mass from the wood it would have grown from: near by, below it, and pointing its way. */
  hold(m: Mass, o: { r?: number; level?: number; from?: Limb[]; up?: number; n?: number } = {}): Limb {
    const to = along(m.c, m.up, -m.under * 0.2);
    let best = 1e9,
      on = this.wood[0].l,
      s = 0.5;
    for (const l of o.from ?? this.wood.filter((w) => w.level < 2).map((w) => w.l))
      for (let i = 2; i < 10; i++) {
        const b = at(l, i / 10),
          d = sub(to, b.p),
          L = len(d),
          cost = L * (1.35 - 0.6 * dot(norm(d), b.t)) + Math.max(0, b.p[1] - to[1]) * 0.8;
        if (cost < best) (best = cost), (on = l), (s = i / 10);
      }
    return this.limb(on, s, to, { r: o.r, level: o.level ?? 2, n: o.n ?? 4, up: o.up ?? 0.35, crook: 0.06 });
  }
}
/** A smooth curve through points, s from 0 to 1. */
function curve(ps: V3[], s: number): V3 {
  const x = clamp(s) * (ps.length - 1),
    i = Math.min(ps.length - 2, Math.floor(x)),
    f = x - i,
    q = (k: number) => ps[clamp(k, 0, ps.length - 1)],
    [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)];
  return [0, 1, 2].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * f + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * f * f + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * f ** 3)) as V3;
}

// ------------------------------------------------------------ drawing one

/** A point of a mass's surface: `a` round it, `t` from its middle (0) to its rim (1). Its rim is ragged and its
 * top lumpy, in a way of its own, the same at every distance. */
function surface(m: Mass, a: number, t: number): V3 {
  const k = m.id,
    rag = 1 + m.rough * (0.6 * Math.sin(2 * a + k) + 0.55 * Math.sin(3 * a + k * 1.7) + 0.45 * Math.sin(5 * a + k * 2.3)) * t,
    x = Math.cos(a) * t,
    z = Math.sin(a) * t,
    lump = m.rough * 0.42 * (Math.sin(x * 4.3 + k * 1.3) * Math.sin(z * 4.9 + k * 0.7) + 0.6 * Math.sin(x * 7.1 - z * 4.2 + k)),
    side = cross(m.up, m.out),
    p = along(m.c, m.out, x * m.rx * rag, side, z * m.rz * rag, m.up, m.top * (Math.sqrt(Math.max(0, 1 - t * t)) * (1 + lump) + lump * 0.3));
  p[1] -= m.hang * t * t * (1 + 0.5 * Math.sin(3 * a + k));
  return p;
}
/** Which way it faces there: rounder than it is (or a flat mass has no light side), and turned by its lumps. */
function facing(m: Mass, a: number, t: number): V3 {
  const r = Math.sqrt(m.rx * m.rz),
    side = cross(m.up, m.out),
    n = norm(along([0, 0, 0], m.out, (Math.cos(a) * t) / m.rx, side, (Math.sin(a) * t) / m.rz, m.up, (Math.sqrt(Math.max(0, 1 - t * t)) + 0.12) / Math.max(m.top, r * 0.6))),
    q = Math.min(t, 0.86),
    e = 0.12,
    u = sub(surface(m, a, q + e), surface(m, a, Math.max(0, q - e))),
    v = sub(surface(m, a + e / Math.max(0.3, q), q), surface(m, a - e / Math.max(0.3, q), q)),
    g = norm(cross(v, u));
  return norm(add(n, mul(dot(g, m.up) < 0 ? mul(g, -1) : g, 0.8)));
}
const area = (m: Mass) => (m.rx + m.top * 0.6 + m.hang * 0.4) * (m.rz + m.top * 0.6 + m.hang * 0.4);

/** Near by, a mass is a few sprigs of leaves round its middle, with gaps between. (One dome has a flat underside, and
 * from below that is what there is to see: a slab.) They keep within its outline. */
function sprigs(m: Mass, n: number): Mass[] {
  if (n < 2) return [m];
  const r = Math.sqrt(m.rx * m.rz),
    deep = m.top + m.under;
  return Array.from({ length: n }, (_, i) => {
    const j = (q: number) => h1(m.id * 0.0137 + i * 7.31 + q),
      a = (i * 0.381966 + 0.08 * (j(1) - 0.5) + h1(m.id)) * TAU,
      t = i ? 0.74 * Math.sqrt((i + 0.4 * j(2)) / (n - 0.6)) : 0.06,
      p = surface(m, a, t),
      size = (0.98 / Math.sqrt(n + 0.5)) * (0.84 + 0.32 * j(3)),
      out = sub(surface(m, a, 1), surface(m, a, 0.4)),
      up = norm(add(m.up, mul(facing(m, a, t), i ? 0.6 : 0))),
      rx = Math.hypot(Math.cos(a) * m.rx, Math.sin(a) * m.rz) * size * 1.15;
    return {
      ...m,
      // some higher, some lower
      c: along(p, m.up, -m.top * 0.5 - deep * 0.34 * (j(4) - 0.35)),
      up,
      out: flat(out, up),
      rx,
      rz: r * size * 0.92,
      top: m.top * (0.42 + 0.2 * j(5)),
      under: Math.max(m.under * 0.6, 0.16 * r * size),
      hang: m.hang * 0.6 + 0.16 * rx,
      shade: clamp(m.shade * 0.6 + 1.1 * (j(6) - 0.5), -1, 1),
      warm: m.warm * (0.6 + 0.8 * j(7)),
      rough: Math.min(0.4, m.rough + 0.08),
      id: Math.floor(j(8) * 1e6),
    };
  });
}

/** Masses gathered into `n`: far off, a few that keep the outline of the many. */
function gather(ms: Mass[], n: number, by: "space" | "tiers", layered = 1): Mass[] {
  if (ms.length <= n) return ms;
  const key = (m: Mass): V3 => (by === "tiers" ? [0, m.c[1], 0] : [m.c[0], m.c[1] * layered, m.c[2]]),
    // from the masses farthest apart, so that what stands out of the crown is kept
    seeds: V3[] = [key(ms.reduce((a, b) => (b.c[1] > a.c[1] ? b : a)))];
  while (seeds.length < n) {
    let far = -1,
      pick = ms[0];
    for (const m of ms) {
      const d = Math.min(...seeds.map((s) => len(sub(s, key(m))))) * Math.sqrt(m.rx + m.rz);
      if (d > far) (far = d), (pick = m);
    }
    seeds.push(key(pick));
  }
  let groups: Mass[][] = [];
  for (let it = 0; it < 8; it++) {
    groups = seeds.map(() => []);
    for (const m of ms) groups[seeds.reduce((b, s, i) => (len(sub(s, key(m))) < len(sub(seeds[b], key(m))) ? i : b), 0)].push(m);
    groups.forEach((g, i) => {
      if (!g.length) return;
      const w = g.map((m) => m.rx * m.rz),
        W = w.reduce((a, b) => a + b, 0);
      seeds[i] = [0, 1, 2].map((e) => g.reduce((s, m, j) => s + key(m)[e] * w[j], 0) / W) as V3;
    });
  }
  const made: Lump[] = groups.filter((g) => g.length).map((g) => (g.length === 1 ? { ...g[0] } : lump(g)));
  if (by === "tiers") {
    // each tier reaches up into the one above
    made.sort((a, b) => a.c[1] - b.c[1]);
    for (let i = 0; i + 1 < made.length; i++) made[i].top = Math.max(made[i].top, made[i + 1].c[1] - made[i].c[1] + 0.35 * made[i + 1].top), (made[i].spire = true);
    made[made.length - 1].spire = true;
  }
  return made;
}
/** One mass where several were. What it is drawn from is kept, to draw its rim where theirs were. */
type Lump = Mass & { of?: Mass[]; spire?: boolean };
function lump(g: Mass[]): Lump {
  const w = g.map((m) => m.rx * m.rz),
    W = w.reduce((a, b) => a + b, 0),
    avg = (f: (m: Mass) => number) => g.reduce((s, m, i) => s + f(m) * w[i], 0) / W,
    c = [0, 1, 2].map((e) => avg((m) => m.c[e])) as V3,
    top = Math.max(...g.map((m) => m.c[1] + m.top * m.up[1])),
    low = Math.min(...g.map((m) => m.c[1] - m.hang - m.under * 0.3)),
    // it stands on the middle of what it is made of
    y = lerp(low, top, 0.36),
    r = Math.sqrt(W / g.length) * 1.5;
  return { c: [c[0], y, c[2]], up: UP, out: [1, 0, 0], rx: r, rz: r, top: top - y, under: (y - low) * 0.9, hang: 0, shade: avg((m) => m.shade), warm: avg((m) => m.warm), rough: 0, dabs: 1, wind: avg((m) => m.wind), id: g[0].id, of: g };
}
/** How far a mass reaches from `c` along `d` (level): 0 if it is not that way. */
function reach(m: Mass, c: V3, d: V3): number {
  let far = 0;
  const side: V3 = [-d[2], 0, d[0]];
  for (let k = 0; k < 14; k++) {
    const q = sub(surface(m, (k / 14) * TAU, 1), c),
      off = Math.abs(dot(q, side)),
      go = dot(q, d);
    // what lies well to the side counts for less
    if (go > 0) far = Math.max(far, go - off * 0.55);
  }
  return far;
}

/** Masses that would seem to float: none of the crown touches them, and no limb a painter would draw leads there. */
export function loose(plan: Plan): Mass[] {
  const near = (p: V3, m: Mass) => {
    const q = sub(p, m.c),
      side = cross(m.up, m.out),
      y = dot(q, m.up);
    return Math.hypot(dot(q, m.out) / m.rx, dot(q, side) / m.rz, y > 0 ? y / m.top : y / (m.under + m.hang + 0.2 * m.rz)) < 0.86;
  };
  return plan.masses.filter((m) => {
    const rim = Array.from({ length: 12 }, (_, k) => surface(m, (k / 12) * TAU, 0.9)).concat([along(m.c, m.up, m.top * 0.8), along(m.c, m.up, -m.under)]);
    if (plan.masses.some((o) => o !== m && o.rz > m.rz * 0.8 && rim.some((p) => near(p, o)))) return false;
    return !plan.wood.some((w) => w.level < 3 && w.l.r[0] > 0.0022 * plan.h && Array.from({ length: 24 }, (_, i) => at(w.l, (i + 1) / 24).p).some((p) => near(p, m)));
  });
}

/** Fronds: near by a rib with teeth down both sides (or blades, or torn panels), far off a bent kite each. */
function fronds(plan: Plan, detail: number, fol: Mesh, R: Rand) {
  const st = plan.style,
    live = st.leaf.map(hex),
    dead = (st.dead ?? st.leaf).map(hex);
  // far off, how many triangles there are for each
  const each = Math.floor(((plan.budget?.[0] ?? 150) * 0.96 - (plan.budget ? 8 : 24) * Math.max(1, plan.wood.filter((w) => w.level === 0).length)) / Math.max(1, plan.fronds.length));
  for (const q of plan.fronds) {
    const side = Math.abs(q.d[1]) > 0.97 ? norm(cross(azel(h1(q.id) * TAU, 0), q.d)) : norm(cross(q.d, UP)),
      // it sets out along d and its weight bows it over; it grows no longer for that
      axis = (u: number): V3 => {
        const s = q.L * u * (1 - 0.22 * q.bow * u);
        return add(along(q.b, q.d, s), [0, -q.bow * q.L * u * u * 0.8, 0]);
      },
      dir = (u: number) => norm(sub(axis(Math.min(1, u + 0.04)), axis(Math.max(0, u - 0.04)))),
      face = (u: number): V3 => {
        const n = norm(cross(side, dir(u)));
        return n[1] < 0 && q.d[1] > -0.2 ? mul(n, -1) : n;
      },
      cols = q.dead ? dead : live,
      put = (p: V3, u: number, k: number, dv: number) => {
        const n = face(u);
        // each half is turned a little its own way, so that one is lighter than the other
        return fol.v(p, ramp(cols, 0.36 + [0.06, 0, 0][detail] + 0.26 * u + 0.12 * q.shade + dv + 0.1 * (R() - 0.5)), norm(add(add(n, mul(side, 0.45 * k)), [0, 0.15, 0])), clamp(0.35 + 0.65 * u * u), clamp(0.45 + 0.5 * u + 0.1 * q.shade));
      },
      off = (u: number, k: number, w: number, lead = 0): V3 => along(axis(u), side, k * w * Math.cos(q.fold), face(u), -w * Math.sin(q.fold), dir(u), lead);
    if (detail > 0 && q.stalk > 0.05) {
      const w = q.L * 0.011;
      fol.tri(put(along(axis(0), side, w), 0, 0, 0.05), put(along(axis(0), side, -w), 0, 0, -0.1), put(axis(q.stalk + 0.06), 0, 0, 0.1));
      if (detail === 2 && q.form !== "feather") fol.tri(put(along(axis(0), face(0), w), 0, 0, 0.05), put(along(axis(0), face(0), -w), 0, 0, -0.1), put(axis(q.stalk + 0.06), 0, 0, 0.1));
    }
    if (q.form === "fan") {
      // blades from the end of the stalk, more than half way round, the middle ones longest
      const n = [each < 4 ? 1 : 2, plan.fronds.length > 40 ? 4 : 5, 13][detail],
        c = axis(q.stalk),
        t = dir(q.stalk),
        nn = face(q.stalk),
        r = q.L * (1 - q.stalk) * (n === 1 ? 1.25 : n === 2 ? 1.1 : 1),
        wide = 1.95,
        tip = (a: number, k: number): V3 => along(c, t, Math.cos(a) * r * k, side, Math.sin(a) * r * k, nn, -q.fold * r * k * 0.35 * Math.abs(Math.sin(a)));
      for (let i = 0; i < n; i++) {
        const a = lerp(-wide, wide, (i + 0.5) / n),
          half = n > 1 ? (wide / n) * (detail === 2 ? 0.94 : 1) : 1.35,
          far = 1 - 0.22 * (a / wide) ** 2 - 0.1 * h1(q.id + i),
          v = (i % 2 ? 0.07 : -0.05) - 0.06 * Math.abs(a / wide),
          e = tip(a, far);
        e[1] -= q.bow * r * 0.4 * (0.6 + 0.6 * h1(q.id + i * 3.1));
        const [o, x, y, z] = [put(c, 0.1, 0, -0.2), put(tip(a - half, 0.62 * far), 0.6, Math.sin(a), v - 0.05), put(tip(a + half, 0.62 * far), 0.6, Math.sin(a), v), put(e, 1, Math.sin(a), v + 0.1)];
        fol.tri(o, x, y), fol.tri(x, z, y);
      }
      continue;
    }
    if (detail === 0) {
      // a kite, bent at its widest
      const wide = !plan.budget ? 1.4 : each > 3 ? 1 : 2;
      const [b, l, r, e] = [put(axis(q.stalk * 0.6), 0.1, 0, -0.1), put(off(0.5, -1, q.half * wide), 0.5, -1, 0), put(off(0.5, 1, q.half * wide), 0.5, 1, 0.04), put(axis(0.97), 0.95, 0, 0.05)];
      if (each > 3) {
        // room for its rib too: a roof, not a flat kite, or it is gone when seen from its side
        const m = put(axis(0.5), 0.5, 0, 0.06);
        fol.tri(b, l, m), fol.tri(l, e, m), fol.tri(b, m, r), fol.tri(m, e, r);
      } else fol.tri(b, l, r), fol.tri(l, e, r);
      continue;
    }
    // (a small plant has fewer triangles for each)
    const mid = plan.budget && clamp(Math.floor((plan.budget[1] * 0.93 / plan.fronds.length - 3) / (q.form === "paddle" ? 4 : 6)), 2, 5);
    const n = mid && detail === 1 ? mid : q.form === "paddle" ? [0, 4, 8][detail] : [0, plan.fronds.length > 25 ? 4 : 5, Math.max(8, Math.min(18, Math.floor(4200 / plan.fronds.length / 6)))][detail],
      s = (i: number) => lerp(q.stalk, 0.98, i / n),
      w = (u: number) => {
        const x = clamp((u - q.stalk) / (1 - q.stalk));
        return q.half * (q.form === "paddle" ? Math.sin(Math.PI * clamp(0.1 + 0.86 * x)) ** 0.55 : Math.sin(Math.PI * clamp(0.13 + 0.83 * x ** 0.85)) ** 0.8);
      };
    for (const k of [-1, 1])
      for (let i = 0; i < n; i++) {
        const [u0, u1] = [s(i), s(i + 1)],
          um = (u0 + u1) / 2,
          j = h1(q.id + i * 7.3 + k),
          v = 0.05 * k + 0.1 * (j - 0.5);
        if (q.form === "paddle") {
          // panels between the tears, each hanging by its own amount
          const wj = w(um) * (0.86 + 0.2 * j),
            tear = detail === 2 ? (u1 - u0) * 0.12 : 0,
            [a, b, c, d] = [put(axis(u0), u0, k, v + 0.12), put(axis(u1), u1, k, v + 0.12), put(off(u1 - tear, k, wj, q.L * 0.02), u1, k, v), put(off(u0 + tear, k, wj * 0.98, q.L * 0.03 * j), u0, k, v - 0.06)];
          fol.quad(a, b, c, d);
        } else {
          // a strip along the rib, and a tooth that points outward and on
          const wt = w(um) * (0.84 + 0.3 * j),
            inner = 0.42,
            [a, b, c, d, e] = [
              put(axis(u0), u0, k, v - 0.08),
              put(axis(u1), u1, k, v - 0.02),
              put(off(u1, k, wt * inner), u1, k, v),
              put(off(u0, k, wt * inner), u0, k, v - 0.05),
              put(off(um, k, wt, w(um) * 0.55), clamp(um + 0.15), k, v + 0.1),
            ];
          fol.quad(a, b, c, d), fol.tri(d, c, e);
        }
      }
    if (q.form === "feather") {
      const u = 0.9;
      fol.tri(put(off(u, -1, w(u) * 0.4), u, -1, 0), put(off(u, 1, w(u) * 0.4), u, 1, 0), put(axis(1.04), 1, 0, 0.12));
    }
  }
}

/** `season`: 0 in full leaf to 1 when the last of it has turned. */
export function draw(plan: Plan, level: number, season = 0): MeshData[] {
  const { style: st, h } = plan,
    most = plan.budget ?? PAINT_BUDGET,
    // (what has a budget of its own has no close version)
    close = level > 2 && !plan.budget,
    detail = Math.min(2, level),
    budget = ((detail === 1 && !plan.budget && st.middle) || most[close ? 3 : detail]) * 0.985,
    // a shrub: its stems are thin, and there are several
    small = !!plan.budget,
    R = rng(plan.masses.length * 31 + Math.round(h * 1000) + detail),
    wood = new Mesh("bark"),
    fol = new Mesh("foliage"),
    cols = st.leaf.map(hex),
    accent = st.accent ? hex(st.accent) : cols[cols.length - 1],
    /** Near by, the size of a stroke by how high up it is (m): small where one walks past it, larger where nobody comes near. */
    fine = (y: number) => (detail < 2 || small ? 1 : st.needles ? clamp((close ? 0.42 : 0.72) + (y - 1.5) / 14, 0.42, 1.9) : close ? clamp(0.36 + (y - 1.5) / 22, 0.36, 0.95) : clamp(0.66 + (y - 1.5) / 20, 0.66, 1.35)),
    turned = st.autumn?.map(hex),
    // a broadleaf: each sprig a small dark core, and its leaves strokes round it (a core with leaves of its own is a sheet as wide as a door).
    // In the middle distance the same with whole masses, and strokes as large as it takes: no plate among them that is larger than the rest.
    // A conifer in tiers is drawn that way too in the middle distance (spruce, fir, larch): as plates it had a hard edge that broke up as one came near
    tiers = detail === 1 && !small && st.far === "tiers",
    leafy = !small && !plan.fronds.length && (tiers || (detail > 0 && !st.needles && st.sprig !== 0));

  // ---- wood
  const resample = (l: Limb, n: number, low: number): Limb => {
    if (n >= l.p.length - 1) return l;
    const o: Limb = { p: [], r: [], w: [] };
    for (let i = 0; i <= n; i++) {
      const b = at(l, (i / n) ** low);
      o.p.push(b.p), o.r.push(b.r), o.w.push(b.w);
    }
    return o;
  };
  const NEAR = st.spray
    ? [
        [9, 14],
        [5, 9],
        [3, 5],
        [3, 2],
      ]
    : small
      ? [
          [5, 5],
          [4, 4],
          [3, 2],
          [3, 1],
        ]
      : [
          [11, 99],
          [6, 6],
          // (many branches: plainer, for the leaves' sake)
          leafy && plan.masses.length > 44 ? [3, 3] : [4, 3],
          [3, 2],
        ],
    MID = small
      ? [
          [3, 3],
          [3, 2],
        ]
      : [
          [5, 6],
          [3, 3],
          [3, 1],
        ],
    // far off, the trunk and the few limbs that carry the crown up from it
    boles = plan.wood.filter((w) => w.level === 0),
    few = [...plan.wood].filter((w) => w.level === 1).sort((a, b) => b.l.r[0] * len(sub(b.l.p[b.l.p.length - 1], b.l.p[0])) - a.l.r[0] * len(sub(a.l.p[a.l.p.length - 1], a.l.p[0]))).slice(0, st.arms ?? 0);
  // in the middle distance a full crown hides its small branches, and shows only as many of its limbs, the thickest
  // first, as leave room for the leaves
  const full = detail === 1 && plan.masses.length > 40,
    room = full ? Math.max(3, Math.floor((Math.max(240, budget - (plan.masses.length * 8) / 0.84) - boles.length * 60) / 12)) : 0,
    limbs = full ? plan.wood.filter((w) => w.level === 1).sort((a, b) => b.l.r[0] - a.l.r[0]).slice(0, room) : [];
  /** Far off, where the twigs that carry the leaves are left out, a limb goes up into the leaves itself, or it would end in the air below them. */
  const intoLeaves = (l: Limb): Limb => {
    const e = l.p[l.p.length - 1],
      over = plan.masses.filter((m) => m.c[1] > e[1]).sort((a, b) => len(sub(a.c, e)) - len(sub(b.c, e)))[0];
    if (!over || len(sub(over.c, e)) > 0.35 * h) return l;
    return { ...l, p: [...l.p.slice(0, -1), mix(e, over.c, 0.9)] };
  };
  const drawn = st.spray && detail === 1 ? boles.map((w) => resample(w.l, MID[0][1], 1.4)) : [],
    /** A limb from the trunk as it is drawn here, with fewer bends than it has. */
    onTrunk = (l: Limb): Limb => {
      let best = 1e9,
        to = l.p[0];
      for (const b of drawn)
        for (let k = 0; k <= 60; k++) {
          const q = at(b, k / 60).p,
            d = len(sub(q, l.p[0]));
          if (d < best) (best = d), (to = q);
        }
      return { ...l, p: [to, ...l.p.slice(1)] };
    };
  for (const w of full ? [...boles, ...limbs] : detail ? plan.wood : [...boles, ...few]) {
    const [sides, segs] = detail === 2 ? (NEAR[w.level] ?? [0, 0]) : detail === 1 ? (full && w.level ? [3, 2] : (MID[w.level] ?? [0, 0])) : [w.level ? 3 : (st.sides ?? 3), w.level || small ? 1 : plan.fronds.length ? (boles.length > 1 ? 2 : 4) : boles.length > 1 ? 1 : 2];
    if (!sides) continue;
    const l = resample(w.level === 1 && !detail ? intoLeaves(w.l) : w.level && drawn.length ? onTrunk(w.l) : w.l, segs, w.level ? 1 : detail ? 1.4 : plan.fronds.length ? 1.3 : 2.2),
      // (far off a thin trunk is stouter than it is: under a pixel wide it would go, and leave the crown afloat)
      least = small ? 0 : Math.min(w.level ? 0.23 : 0.41, 0.045 * h),
      swell = st.stout ?? (plan.fronds.length ? 1.2 : 1.8),
      // (and the limbs that hold a flat crown up, thinner still, keep their thickness to the end)
      own = (r: number) => (w.level && !st.stout ? Math.max(r, 0.8 * l.r[0]) : r) * swell,
      // (in the middle distance too: against a bright sky a branch under a hand wide is gone, and the crown hangs in the air)
      hand = st.arms && w.level && !small ? Math.min(w.level > 1 ? 0.07 : 0.15, (w.level > 1 ? 0.007 : 0.0135) * h) : 0,
      thin = detail < 2 ? { ...l, r: l.r.map((r) => (detail ? Math.max(r * 1.06, hand) : 1.15 * Math.max(r, Math.min(own(r), least)))) } : l,
      rel = st.relief ?? 0;
    tube(wood, thin, sides, (_, k, p) => st.bark(p, clamp(p[1] / h), k, h1(k * 3.1 + Math.floor(p[1] * 2.7) * 7.7 + w.level)), {
      lobes: w.level === 0 ? (i) => (i < 3 ? [0.3, 0.16, 0.06][i] : 0) : undefined,
      relief: detail === 2 && w.level === 0 && rel ? (i, k, p) => 1 + rel * (h1(k * 5.3) - 0.5) + rel * 0.6 * (h1(k * 5.3 + i * 1.9 + p[1]) - 0.5) : undefined,
      open: 0.8,
    });
  }

  // ---- leaves
  fronds(plan, detail, fol, R);
  /** The nearest place on its limbs, as they are drawn. */
  const onWood = (p: V3): V3 => {
    let best = 1e9,
      to = p;
    for (const w of detail === 2 ? plan.wood : full ? limbs : plan.wood.filter((w) => w.level < 3))
      if (w.level && w.l.r[0] > 0.0022 * h)
        for (let k = 4; k <= 24; k++) {
          const q = at(w.l, k / 24).p,
            d = len(sub(q, p));
          if (d < best) (best = d), (to = q);
        }
    return to;
  };
  const sprig = st.sprig ?? (st.needles ? 0.8 : 1.05) * st.dab,
    // (a crown of sprays is built the same way farther off, of fewer and larger ones)
    sprayed = !!st.spray && detail < 2,
    parts = plan.masses.map((m) => ((detail === 2 || sprayed) && sprig > 0 ? Math.round(clamp((m.rx * m.rz) / (sprig * fine(m.c[1])) ** 2, 1, leafy ? 60 : close ? 34 : st.needles ? 22 : 14)) : 1)),
    // (no more than leave the greater part of the triangles to the leaves)
    share = st.spray && detail ? 0.98 : small ? 0.58 : leafy ? 0.3 : close ? 0.34 : st.needles ? 0.52 : 0.5,
    spread = Math.min(1, ((budget - wood.tris - fol.tris) * share) / ((sprayed ? 5.5 : st.spray && detail === 2 ? 45 : leafy ? 18 : st.needles ? 26 : 30) * parts.reduce((s, n) => s + n, 0) + 1)),
    all = detail === 2 || (sprayed && detail) ? plan.masses.flatMap((m, i) => {
      const n = parts[i] < 2 ? 1 : Math.max(sprayed ? 2 : 3, Math.round(parts[i] * spread)),
        ms = sprigs(m, n),
        from = st.spray ? onWood(along(m.c, m.up, -m.under * 0.4)) : along(m.c, m.up, -m.under * 0.4),
        r = small ? 0.004 * h : Math.min(0.05, 0.0022 * h);
      if (n > 1)
        for (const q of ms) {
          const to = along(q.c, q.up, -q.under * 0.8);
          // (not in what lies on the ground)
          if (Math.min(to[1], from[1]) < Math.min(0.3, 0.15 * h)) continue;
          if (sprayed) {
            // (one stroke)
            const k = st.bark(mix(from, to, 0.5), clamp(from[1] / h), 1, h1(q.id));
            const x = mul(norm(cross(sub(to, from), [Math.cos(q.id), 0.2, Math.sin(q.id)])), 0.065),
              n = norm(add(q.up, [0.3 * Math.cos(q.id), 0, 0.3 * Math.sin(q.id)]));
            wood.tri(wood.v(add(from, x), k, n, m.wind, 0.7), wood.v(to, k, n, m.wind, 0.7), wood.v(sub(from, x), k, n, m.wind, 0.7));
            continue;
          }
          if (st.spray) {
            // (to a point: three triangles)
            tube(wood, { p: [from, to], r: [1.5 * r, 0.03], w: [m.wind, m.wind] }, 3, (_, k, p) => st.bark(p, clamp(p[1] / h), k, h1(k + q.id)), { open: 0.7 });
            continue;
          }
          tube(wood, { p: [from, to], r: [r, r * 0.4], w: [m.wind, m.wind] }, 3, (_, k, p) => st.bark(p, clamp(p[1] / h), k, h1(k + q.id)), { open: 0.7 });
        }
      return ms;
    }) : plan.masses;
  // (what sits between big fronds is too small to see far off, and so is moss)
  if (!all.length || (detail === 0 && st.lumps === 0 && !sprayed)) return [wood.done(detail === 2 && !!st.relief), fol.done()];
  const lo = Math.min(...all.map((m) => m.c[1] - m.hang - m.under)),
    hi = Math.max(...all.map((m) => m.c[1] + m.top)),
    W = all.reduce((s, m) => s + m.rx * m.rz, 0),
    heart = [0, 1, 2].map((e) => all.reduce((s, m) => s + m.c[e] * m.rx * m.rz, 0) / W) as V3,
    wide = Math.max(...all.map((m) => Math.hypot(m.c[0] - heart[0], m.c[2] - heart[2]) + m.rz));
  heart[1] = lerp(lo, hi, 0.35);
  const whole = st.whole ?? 0.45,
    // (plain bodies come out lighter than ones broken up by dabs)
    base = 0.45 + [-0.065, -0.045, 0][detail] + (st.pale?.[detail] ?? 0),
    lit = (n: V3, p: V3): V3 => {
      const q = sub(p, heart),
        o = norm([q[0] / wide, (q[1] / (hi - lo)) * 1.4, q[2] / wide]);
      return norm(add(add(mul(n, 1 - whole), mul(o, whole)), [0, 0.12, 0]));
    },
    /** How light it is painted: the top of a mass, the top of the crown, and the outside of it. */
    value = (m: Mass, p: V3, t: number) => {
      const y = clamp((p[1] - lo) / (hi - lo)),
        out = clamp(Math.hypot(p[0] - heart[0], p[2] - heart[2]) / wide);
      return base + 0.2 * (y - 0.5) + (st.form ?? 0.18) * (0.5 - t) + 0.13 * m.shade + 0.14 * (out - 0.6);
    },
    open = (p: V3, t: number) => clamp(0.5 + 0.3 * clamp((p[1] - lo) / (hi - lo)) + 0.35 * clamp(Math.hypot(p[0] - heart[0], p[2] - heart[2]) / wide) - 0.12 * t),
    colour = (m: Mass, v: number): V3 => {
      const c = mix(ramp(cols, v), accent, m.warm * 0.5);
      // it turns from the top and the outside, and each mass at its own time
      return turned && season > 0 ? mix(c, ramp(turned, v), clamp(season * 2.2 - 0.9 * h1(m.id * 0.37) - 0.3 * (1 - clamp((m.c[1] - lo) / (hi - lo))))) : c;
    },
    blown = st.bloom ? st.bloom.cs.map(hex) : null,
    /** How far one spray is of the flowers' colour, up there and in the light. Near by it is one or the other; farther off, where a spray stands for many, a mass is it as a whole, more or less: single ones would look like leaves metres long. */
    petals = (m: Mass, low: boolean, t: number, u: number) => { const much = !blown || low ? 0 : clamp(st.bloom!.share * lerp(1.55, 0.2, h1(m.id * 0.73 + 5)) * lerp(0.75, 1.2, t)); return detail === 2 ? +(u < much) : smooth(0.12, 0.72, much); },
    left = budget - wood.tris - fol.tris,
    // in the middle distance every mass of the near version is there, drawn with ten triangles, if they fit (eight, if
    // that is what it takes): gathered into fewer, they are smooth lumps with corners
    plain = detail !== 1 ? 0 : all.length * 10 <= left * 0.74 ? 6 : all.length * 8 <= left * 0.92 ? 5 : 0,
    ms: Lump[] = leafy ? all : detail === 0 ? gather(all, Math.min(st.lumps ?? 9, Math.floor((left * 0.97) / 14)), st.far ?? "space", st.layered) : detail === 1 && !plan.fronds.length && !plain ? gather(all, Math.min(56, Math.floor((left * (st.bodies ?? 0.58)) / 14)), "space", st.layered) : all,
    // a mass is a cap over a rim: at the least three points up on its crown, six round its rim, and its
    // underside, 14 triangles; near by, a middle and two rings
    n = detail === 2 ? (ms.length > 120 ? 5 : ms.length > 44 ? 6 : 8) : plain || 6;
  if (sprayed) {
    // farther off: straight from each twig its sprays, all round, fewer and as much larger, so that they cover as much sky
    const count = budget - wood.tris - fol.tris,
      many = count / all.length,
      broad = st.spray!.wide * (detail && st.spray!.slant !== undefined ? 1.4 : 1),
      L0 = Math.sqrt((SPRAYED[detail] * plan.masses.reduce((s, m) => s + m.rx * m.rz, 0) ** 0.6) / (count * broad * 0.5));
    let owed = 0;
    for (const m of all) {
      const foot = along(m.c, m.up, -m.under * 0.8),
        k0 = h1(m.id) * TAU,
        n = Math.floor((owed += many));
      owed -= n;
      for (let i = 0; i < n; i++) {
        const e = (q: number) => h1(m.id * 0.0171 + i * 5.13 + q * 1.71),
          a = k0 + i * 2.39996 + 0.5 * (e(1) - 0.5),
          low = i % 3 === 2,
          t = low ? 1 : Math.sqrt((i + 0.35) / n),
          s0 = surface(m, a, t),
          f = low ? norm(add(facing(m, a, 1), [0, 0.25, 0])) : facing(m, a, t),
          to = sub(low ? along(s0, m.up, -m.under * (0.8 + 0.9 * e(3))) : s0, foot),
          // (far off each lies over its mass, flat as the crown is)
          go = norm([to[0], (detail ? (st.spray!.slant ?? 1) : 0.3) * to[1], to[2]]),
          b = detail ? along(along(foot, m.up, -0.7 * m.under * e(5)), go, 0.12 * e(5)) : along(along(m.c, m.up, (0.7 * e(5) - 0.2) * m.top), go, -0.45 * L0),
          w0 = norm(cross(go, f)),
          tw = 1.3 * (e(6) - 0.5),
          x = add(mul(w0, Math.cos(tw)), mul(cross(go, w0), Math.sin(tw))),
          L = L0 * (0.74 + 0.5 * e(2)),
          tip = add(along(b, go, L), [0, -(st.droop ?? 0.15) * L * 0.5, 0]),
          nn = lit(norm(add(f, mul(go, 0.4))), tip),
          v = value(m, tip, t) + (low ? -0.16 : 0) + 0.26 * (e(7) - 0.5),
          o = open(tip, t),
          half = L * broad * 0.5,
          own = petals(m, low, t, e(10)),
          cc = (dv: number) => tone(own ? mix(colour(m, v + dv), ramp(blown!, clamp(v + 0.2 + dv)), own * clamp(0.72 + (detail === 2 ? 2 : 1) * dv)) : colour(m, v + dv), 0.94 + 0.12 * e(8));
        fol.stroke(fol.v(along(b, x, half), cc(-0.13), norm(add(nn, mul(x, 0.3))), m.wind, o * 0.7), fol.v(tip, cc(0.13), nn, clamp(m.wind + 0.4), o), fol.v(along(b, x, -half), cc(-0.17), norm(add(nn, mul(x, -0.3))), m.wind, o * 0.7), Math.floor(e(9) * 63));
      }
    }
    return [wood.done(), fol.done()];
  }
  if (st.spray && detail === 2) {
    // as it grows: from the end of each sprig's twig some twiglets, and along each its sprays of leaves, by turns to either side and one at the end. Every foot is on a twiglet
    const every = Math.floor((budget - wood.tris - fol.tris) / all.length),
      many = Math.max(3, Math.round(every / 8.5)),
      on = Math.max(3, Math.min(9, Math.floor(every / many) - 2)),
      twig = mix(st.bark([0, h * 0.7, 0], 0.7, 1, 0.5), cols[1], 0.35);
    for (const m of all) {
      const foot = along(m.c, m.up, -m.under * 0.8),
        k0 = h1(m.id) * TAU;
      for (let i = 0; i < many; i++) {
        const e = (q: number) => h1(m.id * 0.0171 + i * 5.13 + q * 1.71),
          a = k0 + i * 2.39996 + 0.5 * (e(1) - 0.5),
          low = i % 3 === 2,
          t = low ? 0.55 + 0.5 * e(2) : Math.sqrt((i + 0.35) / many) * (0.86 + 0.3 * e(2)),
          s0 = surface(m, a, Math.min(1, t)),
          end = low ? along(mix(m.c, s0, 1.05), m.up, -m.under * (0.6 + 0.9 * e(3))) : mix(m.c, s0, 0.86 + 0.34 * e(3)),
          go = norm(sub(end, foot)),
          f = low ? norm(add(facing(m, a, 1), [0, 0.25, 0])) : facing(m, a, Math.min(1, t)),
          side = norm(cross(go, f)),
          lone = (low ? -0.16 : 0) + 0.24 * (e(4) - 0.5),
          w = 0.034 + 0.01 * e(5),
          c = tone(twig, 0.8 + 0.4 * e(6));
        // (two blades across each other, and a little beyond the last leaf's foot: one alone was gone when seen from its edge, and the leaves on it hung in the air)
        const tipped = along(end, go, 0.18 * len(sub(end, foot))), across = norm(cross(side, go));
        for (const x of [side, across]) fol.tri(fol.v(along(foot, x, w), c, f, m.wind, 0.6), fol.v(tipped, c, f, clamp(m.wind + 0.3), 0.7), fol.v(along(foot, x, -w), c, f, m.wind, 0.6));
        for (let j = 0; j < on; j++) {
          const last = j === on - 1,
            q = (n: number) => h1(m.id * 0.0113 + i * 3.37 + j * 7.91 + n * 2.17),
            s = last ? 0.97 : 0.24 + (0.74 * (j + 0.6 * q(1))) / (on - 1),
            b = mix(foot, end, s),
            L = st.spray!.long * (last ? 1.1 : lerp(1.12, 0.8, s)) * (0.76 + 0.48 * q(2)),
            k = (j % 2 ? 1 : -1) * (last ? 0.1 : 0.62 + 0.45 * q(3)),
            // (they spread out and lie rather than stand, but for one here and there: all of them upright they are a crown of flames)
            d1 = add(add(go, mul(side, k)), add(mul(f, 0.5 * (q(4) - 0.35)), [0, -(st.droop ?? 0.15) - 0.16 * q(5), 0])),
            out = sub(b, m.c),
            far = Math.hypot(out[0], out[2]) + 0.01,
            d = norm(add([d1[0], d1[1] * lerp(0.28, 0.8, q(10) ** 3), d1[2]], mul([out[0] / far, 0, out[2] / far], 0.45))),
            w0 = norm(cross(d, f)),
            tw = 1.5 * (q(6) - 0.5),
            x = add(mul(w0, Math.cos(tw)), mul(cross(d, w0), Math.sin(tw))),
            tip = along(b, d, L),
            nn = lit(norm(add(f, mul(d, 0.4))), tip),
            // dark within, light at the ends
            v = value(m, tip, low ? 1 : t) + lone + 0.12 * (q(7) - 0.5) + 0.16 * (s - 0.62),
            o = clamp(open(tip, low ? 1 : t) * lerp(0.62, 1, s)),
            half = L * st.spray!.wide * 0.5,
            own = petals(m, low, t, 0.35 * e(8) + 0.65 * q(11)),
            cc = (dv: number) => tone(own ? mix(colour(m, v + dv), ramp(blown!, clamp(v + 0.2 + dv)), own * clamp(0.72 + (detail === 2 ? 2 : 1) * dv)) : colour(m, v + dv), 0.94 + 0.12 * q(8));
          fol.stroke(fol.v(along(b, x, half), cc(-0.13), norm(add(nn, mul(x, 0.3))), m.wind, o * 0.7), fol.v(tip, cc(0.13), nn, clamp(m.wind + 0.4), o), fol.v(along(b, x, -half), cc(-0.17), norm(add(nn, mul(x, -0.3))), m.wind, o * 0.7), Math.floor(q(9) * 63));
        }
      }
    }
    return [wood.done(!!st.relief), fol.done()];
  }
  const [thick, broad] = detail === 2 ? [1, 1] : detail === 1 ? [1 + (st.puff?.[0] ?? 0.3) * 0.5, 1 + (st.puff?.[1] ?? 0.06) * 0.5] : [1 + (st.puff?.[0] ?? 0.3), 1 + (st.puff?.[1] ?? 0.06)],
    body = st.body ?? 0.86,
    hem = st.hem ?? 0.25,
    // near by, what a willow has for its strands, and how much curtain there is to share it
    hung = detail === 2 && st.veil && !small && !leafy ? (budget - wood.tris) * 0.72 : 0,
    veils = ms.reduce((s, m) => s + m.hang * (m.rx + m.rz), 0);
  /** In the middle distance: the place on a mass's core that is nearest under a stroke at that angle, so far out (0 to 1). */
  const cores = new Map<Lump, (a: number, t: number) => V3>();
  for (const m of ms) {
    const k0 = h1(m.id) * TAU,
      peak: V3 = m.of ? (([t]) => [lerp(m.c[0], t.c[0], 0.5), t.c[1] + t.top * 0.93, lerp(m.c[2], t.c[2], 0.5)] as V3)([...m.of].sort((x, y) => y.c[1] + y.top - x.c[1] - x.top)) : along(m.c, m.up, m.top),
      stood: V3 = m.spire ? [m.c[0], m.c[1] + m.top, m.c[2]] : peak,
      at0 = (a: number, t: number): [V3, V3] => {
        if (!m.of) return [surface(m, a, t), facing(m, a, t)];
        const d: V3 = [Math.cos(a), 0, Math.sin(a)],
          f = Math.max(...m.of.map((o) => reach(o, m.c, d)), m.rx * 0.35) * 0.98,
          near = m.of.reduce((b, o) => (dot(sub(o.c, m.c), d) > dot(sub(b.c, m.c), d) ? o : b)),
          y = lerp(0, near.c[1] - near.hang * 0.6 - m.c[1], 0.6);
        return [add([lerp(m.c[0], stood[0], 1 - t), m.c[1], lerp(m.c[2], stood[2], 1 - t)], [d[0] * f * t, lerp(stood[1] - m.c[1], y, t ** (m.spire ? 1.1 : 2.6)), d[2] * f * t]), norm([d[0] * t, 1.15 - 0.8 * t, d[2] * t])];
      },
      put = (p: V3, t: number, nn: V3, dv = 0, w = m.wind) => fol.v(p, colour(m, value(m, p, t) + dv + 0.16 * (R() - 0.5)), lit(nn, p), w, open(p, t)),
      ring = (n: number, t0: number, turn: number, inset: number, dv: number) =>
        Array.from({ length: n }, (_, k) => {
          // the crown of a mass farther off: three points, none level with another
          const t = n === 3 && !m.spire ? t0 * (0.45 + 0.85 * h1(m.id + k * 7.7)) : t0;
          const [p, f] = at0(k0 + ((k + turn + 0.4 * (h1(m.id + k * 3.3 + t) - 0.5)) / n) * TAU, t);
          if (detail < 2 && !m.spire) {
            // thicker: its crown up, its rim down and out
            const q = sub(p, m.c),
              v = dot(q, m.up);
            if (t < 0.9) return put(add(along(m.c, m.up, v * thick), mul(sub(q, mul(m.up, v)), broad)), t, f, dv);
            const odd = (k % 2 ? 1 : -1) * hem * (0.6 + 0.8 * h1(m.id + k * 5.1)),
              r = add(along(m.c, m.up, v - m.under * 0.55 * thick - m.top * (thick - 1) * 0.4), mul(sub(q, mul(m.up, v)), broad * (1 + odd * 0.45)));
            r[1] -= odd * (m.top + m.hang) * 0.9;
            return put(r, t, f, dv);
          }
          // near by, its rim runs in and out, so that no straight edge shows under the strokes
          const torn = t0 === 1 ? inset * (1 + (k % 2 ? 0.16 : -0.2) * (0.5 + h1(m.id + k * 5.1))) : inset;
          return put(inset < 1 ? mix(m.c, p, torn) : p, t, f, dv);
        });
    let rim: number[];
    if (detail === 1 && plain && st.veil && m.hang > 0.3 * m.rz) {
      // farther off a curtain is a cap and long slips, half of them in shade
      const cap = put(along(m.c, m.up, m.top * 0.9), 0, m.up, 0.02),
        a0 = ring(5, 0.72, 0, 1, -0.06),
        n = Math.max(7, Math.round(((left * 0.94 - 5 * ms.length) * m.hang * (m.rx + m.rz)) / ms.reduce((s, o) => s + o.hang * (o.rx + o.rz), 0))),
        bare = { ...m, hang: 0 };
      for (let k = 0; k < 5; k++) fol.tri(cap, a0[k], a0[(k + 1) % 5]);
      for (let i = 0; i < n; i++) {
        const e = (q: number) => h1(m.id * 0.013 + i * 3.71 + q * 1.93),
          back = i % 5 === 1,
          a = ((i + 0.5 * e(1)) / n) * TAU + k0,
          t = back ? 0.5 : 0.62 + 0.4 * e(2),
          p0 = surface(bare, a, t),
          go = flat(sub(surface(bare, a, 1), surface(bare, a, 0.6)), UP),
          side = norm(along(cross(UP, go), go, 0.9 * (e(5) - 0.5))),
          D = m.hang * (0.5 + 0.5 * t * t) * (0.75 + 0.5 * e(3)) * (1 + 0.3 * Math.sin(3 * a + m.id)),
          w = Math.max(0.16, ((m.rx + m.rz) * 2.9) / n) * (0.8 + 0.5 * e(4)) * 0.62,
          v0 = back ? -0.2 : 0.16 * (e(6) - 0.4),
          lean = e(8) < 0.5 ? -1 : 1,
          q = [along(p0, side, -w * lean * 0.8, UP, 0.5 * w), add(along(p0, side, w * lean * 1.1, go, 0.05 * m.rz), [0, -(0.22 + 0.2 * e(9)) * D, 0]), add(along(p0, go, 0.12 * m.rz, side, w * (e(7) - 0.5)), [0, -D, 0])].map((p, k) => fol.v(p, colour(m, value(m, p0, t) + v0 + [-0.08, 0.02, 0.05][k]), lit(norm(along(go, UP, 0.35, side, [-0.4, 0.4, 0][k])), p), clamp(m.wind * (k === 2 ? 1 : 0.4)), back ? 0.55 : open(p, t)));
        fol.tri(q[0], q[2], q[1]);
      }
      continue;
    }
    if (hung && m.hang > 0.3 * m.rz) {
      // a curtain near by: a dark core, and strands over it from the top of the dome, out along it and down; dark ones behind them
      const cap = put(along(m.c, m.up, m.top * 0.5), 0, m.up, -0.26),
        a0 = ring(7, 0.42, 0, 0.66, -0.28),
        b0 = ring(7, 0.68, 0.5, 0.76, -0.32);
      for (let k = 0; k < 7; k++) fol.tri(cap, a0[k], a0[(k + 1) % 7]), fol.tri(a0[k], b0[k], a0[(k + 1) % 7]), fol.tri(a0[(k + 1) % 7], b0[k], b0[(k + 1) % 7]);
      const bare = { ...m, hang: 0 },
        each = (hung * m.hang * (m.rx + m.rz)) / veils,
        n = Math.max(8, Math.floor(each / 17.5)),
        thin = fine(m.c[1] - m.hang * 0.6);
      for (let i = 0; i < n * 1.6; i++) {
        const back = i >= n,
          e = (q: number) => h1(m.id * 0.013 + i * 3.71 + q * 1.93),
          a = (i * 0.381966 + 0.04 * e(1)) * TAU + k0,
          // where it leaves the dome's top, and where it falls from: some reach the rim, some hang short of it
          t0 = back ? 0.45 : 0.04 + 0.62 * e(9),
          t = back ? 0.4 + 0.45 * e(2) : Math.max(t0 + 0.12, 0.5 + 0.5 * Math.sqrt(e(2))),
          go = flat(sub(surface(bare, a, 1), surface(bare, a, 0.6)), UP),
          side = cross(UP, go),
          p0 = surface(bare, a, t),
          D = m.hang * (0.5 + 0.5 * t * t) * (0.72 + 0.5 * e(3)) * (1 + 0.3 * Math.sin(3 * a + m.id)),
          over = back ? 0 : len(sub(p0, surface(bare, a, t0))) * 1.08,
          turn = over / (over + D),
          off = 0.03 * m.rz * (0.4 + e(8)),
          // along the dome, then it sets out a little, and falls
          at1 = (s: number): V3 => {
            if (s < turn) return add(surface(bare, a, lerp(t0, t, s / turn)), mul(m.up, off));
            const x = (s - turn) / (1 - turn);
            return add(along(p0, go, 0.1 * m.rz * Math.sin(Math.min(1, x * 2.2) * 1.57) * (1.2 - t), side, 0.05 * D * Math.sin(x * 2.6 + e(4) * 6) * x, m.up, off * (1 - x)), [0, -D * x, 0]);
          },
          w = (back ? 0.1 : 0.042) * (0.7 + 0.6 * e(5)) * (back ? 1 : thin) * Math.min(1.3, 0.5 + 0.15 * D),
          tw = norm(along(side, go, 1.4 * (e(6) - 0.5))),
          v0 = back ? value(m, p0, t) - 0.2 + 0.1 * (e(7) - 0.5) : 0.24 * (e(7) - 0.45),
          // on the dome it lies flat and faces up; hanging, it faces out
          lies = (s: number) => clamp(1 - (s - turn * 0.75) / 0.18) * (over ? 1 : 0),
          light = (s: number, p: V3, k: number) => lit(norm(along(mul(go, lerp(1, 0.3, lies(s))), UP, lerp(0.35, 1, lies(s)), tw, 0.5 * k)), p),
          tone1 = (s: number, p: V3) => (back ? v0 : value(m, p, s < turn ? lerp(t0, t, s / turn) : t) + v0),
          v = (s: number, k: number, dv: number) => {
            const p = along(at1(s), lies(s) > 0.5 ? side : tw, k * w);
            return fol.v(p, colour(m, tone1(s, p) + dv), light(s, p, k), clamp(m.wind * (0.25 + 0.85 * s)), back ? 0.5 : open(p, t) * (0.8 + 0.2 * s));
          },
          // its points: two on the dome if it lies there for long
          [s1, s2] = back || turn < 0.12 ? [0.36, 0.7] : [Math.min(0.5, turn * 0.6), clamp(turn + 0.25 * (1 - turn), 0.45, 0.8)],
          [q0, q1, q2, q3, q4] = [v(0, 0, -0.1), v(s1, -1, -0.05), v(s1, 1, 0.04), v(s2, -0.8, 0), v(s2, 0.8, 0.08)];
        fol.tri(q0, q1, q2), fol.quad(q1, q3, q4, q2), fol.tri(q3, v(1, 0, 0.12), q4);
        if (back) continue;
        // its leaves: narrow, by turns to either side, pointing on along it
        const leaves = Math.max(6, Math.round(10 / Math.sqrt(thin)));
        for (let j = 0; j < leaves; j++) {
          const s = (j + 0.3 + 0.5 * h1(i + j * 2.7)) / leaves,
            k = j % 2 ? 1 : -1,
            L = 0.44 * (0.75 + 0.5 * h1(i * 1.3 + j)) * Math.sqrt(thin),
            b = at1(s * 0.96),
            on = norm(sub(at1(Math.min(1, s * 0.96 + 0.05)), b)),
            flatly = lies(s),
            d = norm(add(add(mul(flatly > 0.5 ? side : tw, k * (0.34 + 0.3 * h1(j + i * 5.1)) * (1 + 0.6 * flatly)), mul(go, 0.5 * (h1(j * 3.3 + i) - 0.4) * (1 - flatly))), on)),
            x = norm(cross(d, flatly > 0.5 ? m.up : go)),
            dv = 0.12 * k + 0.16 * (h1(j * 7.1 + i) - 0.5) + 0.08 * s,
            nn = light(s, b, 0.8 * k),
            tone0 = tone1(s, b) + dv,
            half = L * (0.085 + 0.05 * flatly),
            o = open(b, t);
          fol.tri(fol.v(along(b, x, half), colour(m, tone0 - 0.08), nn, clamp(m.wind * (0.25 + 0.85 * s)), o * 0.85), fol.v(along(b, d, L), colour(m, tone0 + 0.1), nn, clamp(m.wind * (0.35 + 0.95 * s)), o), fol.v(along(b, x, -half), colour(m, tone0 - 0.08), nn, clamp(m.wind * (0.25 + 0.85 * s)), o * 0.85));
        }
      }
      continue;
    }
    if (leafy && !(tiers && m.spire)) {
      // a core: six corners, none level with the next, dark above and darker below
      const T = detail === 2 ? 6 : 4,
        at1 = (k: number) => k0 + ((k + 0.6 * (h1(m.id * 0.17 + (k % T) * 3.9) - 0.5)) / T) * TAU,
        pts = Array.from({ length: T }, (_, k) => {
          const [p, nn] = at0(at1(k), 1),
            q = mix(m.c, p, ((detail === 2 ? 0.36 : (st.core ?? 0.7)) + 0.26 * h1(m.id * 0.31 + k * 5.7)) * (st.full ?? 1));
          return [q, nn] as [V3, V3];
        }),
        over = pts.map(([q, nn]) => put(q, 0.8, nn, -0.14)),
        below = pts.map(([q]) => fol.v(q, colour(m, 0.3 + 0.1 * m.shade), norm(add(mul(m.up, -0.6), mul(norm(sub(q, m.c)), 0.6))), m.wind, 0.75)),
        hub = put(along(m.c, m.up, m.top * 0.7), 0, m.up, -0.1),
        foot = fol.v(along(m.c, m.up, -m.under * 0.7), colour(m, 0.24 + 0.1 * m.shade), mul(m.up, -1), m.wind, 0.7);
      if (detail === 1)
        cores.set(m, (a, t) => {
          const x = (((a - at1(0)) % TAU) + TAU) % TAU;
          let k = 0;
          while (k < T - 1 && at1(k + 1) - at1(0) <= x) k++;
          const a0 = at1(k) - at1(0),
            a1 = (k === T - 1 ? TAU : at1(k + 1) - at1(0)),
            u = clamp((x - a0) / (a1 - a0)),
            q = mix(pts[k][0], pts[(k + 1) % T][0], u),
            // (how far out its edge is there, of the way to the rim)
            f = len(sub(q, m.c)) / Math.max(1e-3, len(sub(surface(m, a, 1), m.c)));
          return mix(along(m.c, m.up, m.top * 0.6), q, Math.min(0.92, t / Math.max(0.05, f)));
        });
      for (let k = 0; k < T; k++) fol.tri(hub, over[k], over[(k + 1) % T]);
      if (T > 4) for (let k = 0; k < T; k++) fol.tri(foot, below[(k + 1) % T], below[k]);
      else fol.tri(below[0], below[2], below[1]), fol.tri(below[0], below[3], below[2]);
      continue;
    }
    if (detail === 2 && ms.length > plan.masses.length) {
      // a sprig: leaves round its middle, long and short by turns, and under them a darker layer turned by half a leaf
      const T = st.needles ? 7 : 6,
        cut = st.cut ?? 0.58,
        layer = (turn: number, wide: number, drop: number, under: boolean) => {
          const mid = along(m.c, m.up, under ? -m.under * 0.5 : m.top * 0.9),
            v = (p: V3, t: number, nn: V3, dv: number) =>
              under ? fol.v(p, colour(m, (st.needles ? 0.34 : 0.3) + 0.1 * m.shade + dv), norm(add(mul(m.up, -0.5), mul(norm(sub(p, m.c)), 0.7))), m.wind, 0.8 + 0.2 * t) : put(p, t, nn, dv),
            hub = v(mid, 0, m.up, under ? -0.12 : -0.05),
            pts = Array.from({ length: T * 2 }, (_, k) => {
              const long = k % 2,
                e = h1(m.id * 0.31 + k * 5.7 + turn),
                e1 = h1(m.id * 0.17 + k * 3.9 + turn),
                a = k0 + ((k + turn + 0.7 * (e1 - 0.5)) / (T * 2)) * TAU,
                [p, nn] = at0(a, 1),
                q = mix(mid, p, wide * (long ? 0.9 + 0.32 * e : cut + 0.16 * e));
              q[1] -= long ? drop * (0.2 + e) : 0;
              return v(q, long ? 1 : 0.6, nn, (long ? 0.1 : -0.12) - (small ? 0 : 0.1) + (under ? 0.34 : 0.24) * (e1 - 0.5));
            });
          pts.forEach((p, k) => fol.tri(hub, p, pts[(k + 1) % pts.length]));
        },
        d0 = 0.22 * m.rz;
      // (of needles within reach there is only the darker one: the strokes over it are the needles)
      if (!st.needles || m.c[1] > 7) layer(0, st.full ?? 1, d0, false);
      layer(1, st.needles ? 1.06 : 0.94 * (st.full ?? 1), d0 * (st.needles ? 0.8 : 1.5), true);
      continue;
    }
    if (detail === 2) {
      const apex = put(along(m.c, m.up, m.top * (body + 0.08)), 0, m.up, -0.08),
        a = n > 5 ? ring(n, 0.62, 0, body + 0.07, -0.1) : [];
      rim = ring(n, 1, 0, body, -0.16);
      if (n < 6) for (let k = 0; k < n; k++) fol.tri(apex, rim[k], rim[(k + 1) % n]);
      else for (let k = 0; k < n; k++) fol.tri(apex, a[k], a[(k + 1) % n]), fol.quad(a[k], a[(k + 1) % n], rim[(k + 1) % n], rim[k]);
    } else {
      const cap = plain ? [put(along(m.c, m.up, m.top * 0.94), 0, m.up, 0.05)] : ring(3, m.spire ? 0.16 : 0.5, 0, 1, 0.03);
      rim = ring(n, 1, 0.25, 1, -0.05);
      if (plain) for (let k = 0; k < n; k++) fol.tri(cap[0], rim[k], rim[(k + 1) % n]);
      else fol.tri(cap[0], cap[1], cap[2]);
      for (let k = 0, c = 0; k < n && !plain; k++) {
        // walk round: a step on the rim, and one on the cap when it is due
        const k1 = (k + 1) % n,
          due = Math.round(((k + 1) * 3) / n);
        fol.tri(cap[c % 3], rim[k], rim[k1]);
        if (due > c) fol.tri(cap[c % 3], rim[k1], cap[(c + 1) % 3]), (c = due);
      }
    }
    // the underside, in shade
    const dark = (i: number, v: number, o: number, p: V3 = [fol.pos[i * 3], fol.pos[i * 3 + 1], fol.pos[i * 3 + 2]]) => fol.v(p, colour(m, v + 0.06 * m.shade), norm(add(mul(m.up, -0.75), mul(norm(sub(p, m.c)), 0.5))), m.wind, o),
      // (a curtain's inside is its own leaves seen from behind: lighter, and up out of the way)
      edge = rim.map((i) => (st.veil ? dark(i, 0.34, 0.6, mix([fol.pos[i * 3], fol.pos[i * 3 + 1], fol.pos[i * 3 + 2]], along(m.c, m.up, -m.under), 0.4)) : dark(i, detail === 2 ? 0.3 + 0.16 * (h1(i * 1.7) - 0.5) : 0.24, detail === 2 ? 0.85 : 0.6)));
    if (detail === 2) {
      const base = dark(0, 0.16, 0.5, along(m.c, m.up, -m.under));
      for (let k = 0; k < n; k++) fol.tri(base, edge[(k + 1) % n], edge[k]);
    } else for (let k = 1; k < n - 1; k++) fol.tri(edge[0], edge[k + 1], edge[k]);
  }

  // ---- dabs: a leaf-shaped stroke each, laid along the mass from its crown to its rim, as thatch lies
  const // near by, how large its strokes are beside each other: finer below, where one looks up into it, and all as large as covers it
    grain = (m: Mass) => (leafy ? lerp(0.82, 1.15, clamp((m.c[1] - lo) / (hi - lo))) : fine(m.c[1] - m.hang * 0.4)),
    bulk = ms.reduce((s, m) => s + (area(m) * m.dabs) / grain(m) ** 2, 0),
    cover = leafy ? Math.sqrt((ms.reduce((s, m) => s + area(m) * m.dabs, 0) * (detail === 2 ? 2.2 : 2.05 * (st.deep ?? 1)) * (st.full ?? 1) ** 3) / (Math.max(1, budget - wood.tris - fol.tris) * 0.5 * st.wide)) : 0,
    size = leafy ? clamp(cover, 0.45 * st.dab, (detail === 2 ? 1.75 : 6) * st.dab) : st.dab * [4.2, 1.5, sprig ? (small ? 0.66 : close ? 0.72 : 0.64) : 1][detail],
    // near by, a needle tree's strokes are twigs of needles: narrow
    wideOf = st.wide * (st.needles && detail === 2 ? 0.92 : leafy ? 0.86 : 1),
    // no more than would lie five deep: a little moss does not need six thousand triangles
    spare = Math.min(Math.floor(budget - wood.tris - fol.tris), Math.ceil((bulk * 5) / (size * size * wideOf * 0.5)));
  let owed = 0;
  for (const m of ms) {
    const own = size * grain(m);
    owed += (spare * area(m) * m.dabs) / grain(m) ** 2 / bulk;
    const n = Math.floor(owed);
    owed -= n;
    for (let i = 0; i < n; i++) {
      const cap = hung && m.hang > 0.3 * m.rz,
        onRim = R() < (cap ? 0 : detail === 0 ? 1 : leafy ? 0.42 : detail === 1 ? 0.88 : st.needles ? 0.4 : (st.rim ?? 0.5)),
        droop = (st.droop ?? 0.15) * (tiers ? 0.5 : st.needles && detail === 2 ? 0.5 : 1),
        a = ((i * 0.618034 + h1(m.id)) % 1) * TAU + (R() - 0.5) * 0.5,
        // near by, some hang from the underside, which is what is seen from below
        below = (detail === 2 || leafy) && !onRim && R() < (st.needles ? 0.4 : leafy ? (detail === 2 ? 0.68 : 0.45) : sprig ? 0.62 : 0.2),
        L = Math.min(own * (leafy ? 0.76 + 0.46 * R() : 0.7 + 0.65 * R()), (leafy && detail === 1 && !tiers ? 1.6 : 0.95) * Math.max(m.rx, m.rz, leafy ? 0.7 * m.hang : 0)),
        // near by, its foot stays by the body, or it is a leaf in the air
        hold = detail === 2 || leafy ? Math.min(1, body + (0.5 * L) / Math.max(m.rx, m.rz, m.hang)) : 1,
        t = onRim ? hold * (tiers ? 0.8 + 0.16 * R() : st.needles && detail === 2 ? 0.66 + 0.2 * R() : 0.86 + 0.14 * R()) : detail === 2 || leafy ? 0.04 + 0.8 * Math.sqrt(R()) : 0.2 + 0.62 * Math.sqrt(R());
      let p: V3, f: V3, go: V3;
      if (m.of) {
        // gathered masses: the dabs stand on what they were gathered from
        const o = m.of[Math.floor(R() * m.of.length)];
        (p = surface(o, a, t)), (f = facing(o, a, t)), (go = norm(sub(surface(o, a, 1), surface(o, a, 0.7))));
      } else (p = surface(m, a, t)), (f = facing(m, a, t)), (go = norm(sub(surface(m, a, Math.min(1, t + 0.12)), surface(m, a, Math.min(1, t + 0.12) - 0.12))));
      if (below) {
        const e = surface(m, a, leafy ? 1 : 0.86);
        p = mix(along(m.c, m.up, -m.under * (leafy ? 1 : 0.9)), e, t);
        f = norm(add(mul(m.up, -0.9), mul(go, 0.5)));
        go = norm(add(mul(go, 0.7), [0, -0.5, 0]));
      }
      const d = norm(add(add(add(go, mul(f, (st.lift ?? 0.25) * (onRim ? 0.6 : 1.2))), mul(ball(R), st.stray ?? 0.35)), [0, -droop, 0])),
        w0 = flat(cross(d, f), d),
        tw = (R() * 2 - 1) * (st.twist ?? (onRim ? 1.1 : 0.45)),
        w = add(mul(w0, Math.cos(tw)), mul(cross(d, w0), Math.sin(tw))),
        // its broad end is in the mass, so that only the stroke shows
        b = along(p, d, -L * (onRim ? 0.45 : 0.25), f, -L * (onRim ? 0.05 : 0.12)),
        tip = along(b, d, L);
      tip[1] -= droop * L * 0.25;
      const on = cores.get(m);
      if (on) {
        // its foot is on what carries it, or it is a leaf in the air; its tip stays
        const e = sub(below ? along(m.c, m.up, -m.under * 0.5) : on(a, clamp(t - (0.45 * L) / Math.max(m.rx, m.rz))), b);
        const far = Math.max(0, 1 - (0.25 * L) / Math.max(1e-3, len(e)));
        for (const k of [0, 1, 2]) b[k] += e[k] * far;
      }
      const v = (below ? (st.needles ? 0.5 : 0.42) + 0.12 * m.shade : value(m, p, t)) + (detail === 2 ? 0.3 : 0.2) * (R() - 0.5) + (st.needles && detail === 2 ? 0.14 : 0),
        nn = lit(f, p),
        g = clamp(m.wind + 0.4),
        o = below ? 0.95 : open(p, t),
        c = (dv: number) => tone(colour(m, v + dv), 0.95 + 0.1 * R()),
        half = L * wideOf * (st.needles && detail === 2 && p[1] > 7 ? 0.68 : 0.5);
      fol.tri(
        fol.v(along(b, w, half), c(-0.12), norm(add(nn, mul(w, 0.35))), m.wind, o * 0.8),
        fol.v(tip, c(0.16), nn, g, Math.min(1, o + 0.12)),
        fol.v(along(b, w, -half), c(-0.16), norm(add(nn, mul(w, -0.35))), m.wind, o * 0.8),
      );
    }
  }
  return [wood.done(detail === 2 && !!st.relief), fol.done()];
}

/** The same limb through the same ends, its corners rounded off. */
const supple = (l: Limb, n: number): Limb => {
  let p = l.p;
  for (let k = 0; k < 2 && p.length > 2; k++) p = p.map((q, i) => (i && i < p.length - 1 ? add(mul(q, 0.5), mul(add(p[i - 1], p[i + 1]), 0.25)) : q));
  const f: Limb = { p, r: l.r, w: l.w }, N = p.length - 1, o: Limb = { p: [], r: [], w: [] };
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * N, a = Math.min(N - 1, Math.floor(x)), t = x - a, q = (k: number) => p[clamp(k, 0, N)], b = at(f, i / n);
    o.p.push([0, 1, 2].map((e) => 0.5 * (2 * q(a)[e] + (q(a + 1)[e] - q(a - 1)[e]) * t + (2 * q(a - 1)[e] - 5 * q(a)[e] + 4 * q(a + 1)[e] - q(a + 2)[e]) * t * t + (3 * q(a)[e] - q(a - 1)[e] - 3 * q(a + 1)[e] + q(a + 2)[e]) * t ** 3)) as V3), o.r.push(b.r), o.w.push(b.w);
  }
  return o;
};
/** Its limbs without elbows, and what grows on a limb still on it. */
function eased(p: Plan) {
  const was = new Map(p.wood.map((w) => [w, w.l]));
  for (const w of [...p.wood].sort((a, b) => a.level - b.level)) {
    const own = was.get(w)!,
      l = supple(own, [18, 13, 8, 4][Math.min(3, w.level)]),
      s0 = own.p[0];
    let best = 1e9,
      to = s0;
    if (w.level)
      for (const o of p.wood)
        if (o.level < w.level)
          for (let k = 0; k <= 40; k++) {
            const q = at(was.get(o)!, k / 40),
              d = len(sub(q.p, s0)) - q.r;
            if (d < best) (best = d), (to = at(o.l, k / 40).p);
          }
    const by = sub(to, l.p[0]),
      n = l.p.length - 1;
    w.l = w.level ? { ...l, p: l.p.map((q, i) => along(q, by, (1 - i / n) ** 2)) } : l;
  }
}
/** How much leaf a crown of sprays has in the far and the middle version, to the width of its masses. */
const SPRAYED = [28, 29];
export type Grower = (g: Grow, habit: number) => Style;
/** The plan of one tree. `seed` 0 to 5 are six different trees by design; past that, more of the same six habits. */
export function plan(grow: Grower, height: [number, number], seed: number, h?: number): Plan {
  const R = rng(Math.floor(seed) * 7919 + 101),
    habit = ((Math.floor(seed) % 6) + 6) % 6,
    // (the height is taken from the seed even when one is given: the rest of the tree must not change with it)
    own = lerp(height[0], height[1], 0.15 + 0.7 * R()),
    g = new Grow(R, h ?? own),
    style = grow(g, habit);
  const p: Plan = { h: g.h, wood: g.wood, masses: g.masses, fronds: g.fronds, style };
  if (style.spray) eased(p);
  // a mass that would seem to float is drawn in toward the wood near by, and grown a little, until it does not
  for (let i = 0; i < 20; i++) {
    const free = loose(p);
    if (!free.length) break;
    for (const m of free) {
      let to = m.c,
        best = 1e9;
      for (const w of p.wood)
        if (w.level < 3 && w.l.r[0] > 0.0022 * p.h)
          for (let k = 1; k <= 12; k++) {
            const q = at(w.l, k / 12).p,
              d = len(sub(q, m.c));
            if (d < best) (best = d), (to = q);
          }
      m.c = mix(m.c, to, 0.1);
      for (const k of ["rx", "rz", "top", "under"] as const) m[k] *= 1.03;
    }
  }
  return p;
}
/** A model from a way of growing: the same seed is the same tree at every detail. */
export const painted = (grow: Grower, height: [number, number], budget?: number[]): Model => {
  // the last few plans are kept: its three versions are mostly asked for together
  const kept = new Map<string, Plan>();
  return (seed, params) => {
    const key = `${Math.floor(seed)}|${params.h ?? ""}`;
    let p = kept.get(key);
    if (!p) {
      p = { ...plan(grow, height, seed, params.h === undefined ? undefined : Number(params.h)), budget };
      if (kept.size > 11) kept.delete(kept.keys().next().value!);
      kept.set(key, p);
    }
    return draw(p, clamp(Math.round(Number(params.detail ?? 1)), 0, 3), params.season === "autumn" ? 0.85 : Number(params.season ?? 0) || 0);
  };
};
export { bounds, smooth };
