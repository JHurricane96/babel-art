// The painted land's cats: one body told by its measures (`Shape`) and its coat, from the lion to the caracal. Built and posed as
// the others are (beast-kit.ts). What makes a cat of them all: a long low trunk that bends, hind legs a little higher than the
// fore, shoulders that stand in the line of the back, a round short head with a deep muzzle, soft broad paws, a tail that hangs in a curve and turns up.
import { hex, clamp, lerp, mix, norm, rng, smooth, sub, tone, type V3 } from "./mesh";
import { each, limbed, measured, type Build, type Dab, type Kit, type Leg, type Slice } from "./beast-kit";

const DEG = Math.PI / 180,
  h1 = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/** All in shares of its height at the shoulder, or of a lioness's own (1). */
interface Shape {
  /** Height at the shoulder (m). */
  tall: number;
  /** From the point of the shoulder to the rump. */
  long: number;
  /** Depth of its chest, thickness of trunk, of legs, size of paws; how much of its height is leg. */
  deep: number;
  wide: number;
  bone: number;
  paw: number;
  leg: number;
  /** How much higher its rump stands than a lioness's. */
  rump?: number;
  neck: [long: number, thick: number];
  head: [size: number, muzzle: number];
  /** Ears: how high, how wide, pointed (0 to 1), and a tuft on them (shares of the ear). */
  ear: [number, number, number, number];
  tail: { long: number; thick: number; tuft?: number };
  carry?: Partial<Build["carry"]>;
  walk?: Partial<Build["walk"]>;
  run?: Partial<Build["run"]>;
}
interface Coat {
  coat: V3;
  under: V3;
  /** Its back, the backs of its ears, the tail's tip. */
  back: V3;
  ear: V3;
  tip: V3;
  nose?: V3;
  /** How low round its body the pale of its belly begins and is whole (-1 right under). */
  low?: [number, number];
  /** From where to where round it the dark of its back comes in (0.45, 1), and how much of it there is (0.7). */
  ridge?: [number, number, number];
  /** Its markings, laid on the skin as dabs of paint; `S` its height, `b` the body they are for. */
  marks?: (b: Build, S: number) => Build["dabs"];
  /** Rings round the tail: how far apart (shares of its height), and how dark. */
  rings?: [number, number];
  /** Another ring of the neck than the measures give (the mane's body). */
  ruff?: (u: (v: number) => number) => Slice[];
  shag?: number;
  more?: (k: Kit, m: (v: number) => number) => void;
}
const MARKED: Build["round"] = [[60, 14, -28, -70], [72, 42, 12, -16, -44, -76], [82, 63, 44, 26, 8, -10, -28, -47, -66, -83]],
  ROUND: Build["round"] = [[60, 14, -28, -70], [72, 42, 12, -16, -44, -76], [80, 56, 34, 12, -10, -32, -56, -80]];

export function cat(s: Shape, c: Coat): Build {
  const S = s.tall,
    L = s.long * S,
    u = (v: number) => v * S,
    rump = s.rump ?? 0,
    D = s.deep / 0.42,
    W = s.wide,
    // x along it (shares of its length), its top line, its under line, half width
    line: [number, number, number, number][] = [
      [-0.5, 0.84 + rump, 0.74, 0.03],
      [-0.475, 0.89 + rump, 0.68, 0.088],
      [-0.41, 0.935 + rump, 0.62, 0.132],
      [-0.31, 0.955 + rump, 0.605, 0.15],
      [-0.2, 0.945 + rump * 0.7, 0.625, 0.142],
      [-0.09, 0.925 + rump * 0.35, 0.615, 0.143],
      [0.02, 0.92, 0.59, 0.152],
      [0.13, 0.935, 0.57, 0.16],
      [0.23, 0.965, 0.56, 0.158],
      [0.31, 1, 0.565, 0.132],
      [0.39, 0.975, 0.585, 0.118],
      [0.46, 0.92, 0.63, 0.09],
      [0.5, 0.86, 0.7, 0.035],
    ],
    floor = (y: number) => 0.97 - (0.97 - y) * lerp(1, D, smooth(0.8, 0.62, y)),
    trunk = line.map(([x, hi, lo, w]): Slice => {
      const b = floor(lo),
        y = lerp(b, hi, 0.54);
      return [x * L, u(y), u(w * W), u(hi - y), u(y - b)];
    }),
    legs = s.leg,
    bone = (r: [number, number][], paw: number): [number, number][] => r.map(([a, d], i): [number, number] => (i > 4 ? [u(a * paw), u(d * paw)] : i > 1 ? [u(a * s.bone), u(d * s.bone)] : [u(a * lerp(1, s.bone, 0.6) * lerp(1, W, 0.5)), u(d * lerp(1, s.bone, 0.6))])),
    foot = mix(c.coat, c.under, 0.55),
    hip = 0.745 + rump,
    hind: Leg = { at: [-0.335 * L, u(hip)], z: u(0.095 * W), len: [0.262, 0.285, 0.2, 0.1].map((v) => u((v * hip) / 0.745)) as Leg["len"], r: bone([[0.098, 0.18], [0.075, 0.11], [0.041, 0.056], [0.037, 0.043], [0.045, 0.05], [0.058, 0.072]], s.paw), low: foot, hoof: foot, hock: -26, lean: 1.55, soft: true },
    fore: Leg = { at: [0.31 * L, u(0.685 * lerp(1, legs, 0.5))], z: u(0.092 * W), len: [0.235, 0.29, 0.14, 0.09].map((v) => u(v * lerp(1, legs, 0.5))) as Leg["len"], r: bone([[0.085, 0.155], [0.066, 0.088], [0.048, 0.054], [0.045, 0.048], [0.052, 0.056], [0.063, 0.076]], s.paw), low: foot, hoof: foot, lean: 1.55, soft: true, blade: u(0.045) },
    [nl, nt] = s.neck,
    [hs, mz] = s.head,
    muzzle = mix(c.coat, c.under, 0.6),
    nose = c.nose ?? hex("#3a2c28"),
    h = (v: number) => u(v * hs),
    head: Slice[] = [
      [-0.085, -0.005, 0.06, 0.06, 0.07],
      [-0.03, 0.012, 0.098, 0.082, 0.1],
      [0.04, 0.02, 0.113, 0.085, 0.117],
      [0.098, 0.014, 0.104, 0.076, 0.118],
      [0.142, -0.005, 0.086, 0.064, 0.108, mix(c.coat, muzzle, 0.15)],
      [0.188, -0.017, 0.074, 0.058, 0.098, mix(c.coat, muzzle, 0.45)],
      [0.236, -0.025, 0.07, 0.052, 0.092, mix(c.coat, muzzle, 0.7)],
      [0.262, -0.031, 0.062, 0.042, 0.08, muzzle],
      [0.274, -0.033, 0.047, 0.031, 0.064, muzzle],
      [0.283, -0.035, 0.026, 0.018, 0.038, muzzle],
    ].map(([f, y, w, a, d, col]) => [h((f as number) > 0.1 ? lerp(0.1, f as number, mz) : (f as number)), h(y as number), h(w as number), h(a as number), h(d as number), (col as V3 | undefined) ?? c.coat]),
    tl = u(s.tail.long),
    tt = u(s.tail.thick);
  const b: Build = {
    melt: u(0.1),
    maned: !!c.ruff,
    coat: c.coat,
    under: c.under,
    pale: c.low ?? [-0.3, -0.8],
    fine: [1, 2, c.marks ? 4 : 3],
    round: c.marks ? MARKED : ROUND,
    trunk,
    shag: c.shag ? () => u(c.shag!) : undefined,
    mark: (_x, up, own) => mix(own, c.back, (c.ridge?.[2] ?? 0.7) * smooth(c.ridge?.[0] ?? 0.45, c.ridge?.[1] ?? 1, up)),
    nape: (t, up, own) => (c.ruff ? tone(mix(T.mane, T.maneDark, smooth(0.95, 0.35, t)), 0.92 + 0.1 * Math.sin(t * 19 + up * 7)) : mix(own, c.back, (c.ridge?.[2] ?? 0.6) * smooth(c.ridge?.[0] ?? 0.45, c.ridge?.[1] ?? 1, up) * smooth(1.2, 0.8, t))),
    // pale cheeks and chin, the forehead as its back
    face: (f, up, own) => {
      const o = mix(mix(own, c.under, 0.85 * smooth(-0.15, -0.6, up) * smooth(h(0.0), h(0.1), f)), c.back, (c.ridge ? 0.8 * c.ridge[2] : 0.45) * smooth(0.3, 0.9, up) * smooth(h(0.2), h(0.08), f));
      // the nose: dark, on the upper half of the muzzle's end
      return mix(o, nose, smooth(h(lerp(0.1, 0.24, mz)), h(lerp(0.1, 0.256, mz)), f) * smooth(0.45, 0.8, up));
    },
    hind,
    fore,
    neck: {
      at: [0.38 * L, u(0.83)],
      long: u(nl),
      lie: 14,
      r: c.ruff?.(u) ?? [[-0.25, 0, 0.1, 0.13, 0.185], [0.15, 0, 0.108, 0.125, 0.165], [0.6, 0, 0.1, 0.104, 0.135], [1, 0, 0.09, 0.088, 0.105]].map(([t, o, w, a, d]): Slice => [t, u(o), u(w * nt), u(a * nt), u(d * nt)]),
    },
    head,
    // (it does not graze: it stands with its head low, before its shoulders, and looks)
    carry: { walk: [2, -10], run: [4, -8], look: [32, -6], graze: -20, stoop: 3, feed: [-20, -12], tug: 2, ...s.carry },
    walk: { stride: u(1.02 * lerp(1, s.long / 1.35, 0.5)), lift: u(0.09 + 0.06 * Math.max(0, s.paw - 1)), seconds: 1.15 * Math.sqrt(S), fold: [0.3, 0.5], ...s.walk },
    run: { stride: u(3.1), lift: u(0.26), seconds: 0.5 * S ** 0.4, rock: 8, rise: u(0.08), bow: 25, ...s.run },
    tall: u(0.01),
    crouch: u(0.1),
    lies: "sphinx",
    limber: 36,
    tail: { at: [trunk[1][0], trunk[1][1] + trunk[1][3] * 0.45], long: tl, r: [[0, tt], [0.99, 0.68 * tt], [1, 0.27 * tt]] },
    more(k) {
      // ears: round shells, open to the front, dark behind
      const [eh, ew, sharp, tuft] = s.ear;
      for (const z of [1, -1]) {
        const J = [2, 4, 6][k.detail],
          I = [1, 2, 3][k.detail],
          hold = (v: number) => [h(lerp(0.045 + 0.02 * sharp, -0.06 - 0.02 * sharp, v)), h(lerp(0.078, 0.05, v)), h(lerp(0.028, 0.098, v))],
          rows = Array.from({ length: J + 1 }, (_, j) => {
            const v = j / J,
              [f, up, o] = hold(v),
              // how far up it reaches at v across it: a round ear's rim, or a pointed one's
              rim = lerp(Math.sqrt(Math.max(0.06, 1 - (2 * v - 1) ** 2)), 1 - 0.9 * Math.abs(2 * v - 1) ** 1.35, sharp);
            return Array.from({ length: I + 1 }, (_, i) => {
              const t = i / I,
                y = h(eh) * Math.max(0.12, rim) * t,
                spread = lerp(1, lerp(1 + (ew - 1) * 0.6, 0.45, sharp), t);
              return k.H(f - 0.3 * y - h(0.03) * Math.sin(Math.PI * v), up + y, (o + (v - 0.5) * h(0.07) * (spread * ew - 1) + 0.32 * y) * z);
            });
          });
        k.sheet(rows, h(0.014), (out, _d, face) => (face * z > 0 ? mix(c.under, c.coat, 0.4 + 0.4 * out) : mix(c.coat, c.ear, smooth(0.15, 0.55, out))));
        if (tuft) k.rod([rows[J >> 1][I], k.H(h(-0.05 - 0.36 * eh), h(0.066 + eh * (1 + tuft * 0.6)), h(0.066 + 0.34 * eh) * z), k.H(h(-0.07 - 0.42 * eh), h(0.066 + eh * (1 + tuft)), h(0.066 + 0.36 * eh) * z)], [h(0.014), h(0.011), h(0.002)], c.ear, h(0.02), 3);
      }
      longTail(k, [trunk[1][0], trunk[1][1] + trunk[1][3] * 0.45], tl, tt, c, s.tail.tuft ? u(s.tail.tuft) : 0, S);
      c.more?.(k, u);
    },
  };
  return c.marks ? { ...b, dabs: c.marks(b, S) } : b;
}
/** A cat's tail: down from the rump, a long curve, its end turned up; streaming behind when it runs; along the ground when it lies. */
function longTail(k: Kit, at: [number, number], long: number, thick: number, c: Coat, tuft: number, S: number) {
  const n = long < 0.35 * S ? [2, 3, 5][k.detail] : [5, 9, 18][k.detail],
    up = clamp(k.pose.tail, 0, 1),
    side = k.pose.tail < 0.5 ? k.pose.tail : 0.25 * (k.pose.tail - 0.75),
    pts: V3[] = [k.B(at[0], at[1])],
    r = (t: number) => thick * (1 - 0.32 * t) * (t > 0.999 ? 0.4 : 1),
    short = long < 0.35 * S;
  for (let i = 1; i <= n; i++) {
    const t = (i - 0.5) / n,
      // (the longer it is, the farther out it is held)
      hangs = lerp(48, 13 + 42 * clamp(long / S - 0.86, 0, 0.6), smooth(0, 0.3, t)) + (short ? 20 : 88 * smooth(0.62, 1.02, t)),
      flies = 74 + 16 * Math.sin(3.6 * t) + 14 * t,
      a = lerp(hangs, flies, up) * DEG,
      q = pts[i - 1],
      l = long / n,
      z = q[2] + side * 4 * l * smooth(0.1, 1, t),
      y = q[1] - Math.cos(a) * l,
      lowest = r(i / n) + 0.01;
    // (where the ground is in its way it lies along it)
    pts.push(y > lowest ? [q[0] - Math.sin(a) * l, y, z] : [q[0] - Math.sqrt(Math.max(0, l * l - Math.max(0, q[1] - lowest) ** 2)), Math.max(lowest, Math.min(q[1], lowest)), z + 0.35 * l * smooth(0.3, 1, t)]);
  }
  k.rod(pts, pts.map((_, i) => r(i / n)), (i) => {
    const t = i / n,
      own = mix(mix(c.coat, c.back, c.ridge?.[2] ?? 0.35), c.tip, smooth(0.84, 0.93, t));
    return c.rings && t < 0.86 ? mix(own, c.tip, c.rings[1] * smooth(-0.1, 0.5, Math.sin((t * long * 2 * Math.PI) / (c.rings[0] * S)))) : own;
  }, long * 0.35, [5, 6, 8][k.detail]);
  if (tuft)
    each([4, 9, 20][k.detail], (t, i) => {
      const q = pts[n - (i % 2)],
        d = norm(sub(pts[n], pts[n - 1]));
      k.lock(q, [d[0] + 0.7 * (h1(i) - 0.5), d[1] + 0.7 * (h1(i + 3) - 0.5), d[2] + 0.7 * (h1(i + 5) - 0.5)], tuft * (0.75 + 0.5 * t), tuft * [0.3, 0.24, 0.17][k.detail], tone(c.tip, 0.85 + 0.3 * k.R()), long * 0.35);
    });
}

// ---- Markings: dabs of paint on the skin (beast-kit.ts, `Dab`), the same on it in every pose.
type Place = Pick<Dab, "part" | "leg" | "t" | "a"> & { long: number; r: number; n: number };
/** Places over the skin about `gap` (m) apart, none closer than that allows: over the trunk, the neck, the brow, and down the legs to where `low` says. */
function places(b: Build, gap: number, o: { neck?: number; leg?: number; head?: number; low?: number } = {}): Place[] {
  const R = rng(5),
    out: Place[] = [],
    over = (part: Dab["part"], [long, girth]: [number, (t: number) => number], t0: number, t1: number, g: number, a0: number, a1: number, leg?: number) => {
      const pts: [number, number, number][] = [],
        area = long * (t1 - t0) * girth((t0 + t1) / 2) * (a1 - a0) * DEG;
      for (let i = 0; i < (area / (g * g)) * 14; i++) {
        const t = lerp(t0, t1, R()),
          a = lerp(a0, a1, R()),
          r = girth(t);
        if (pts.some(([q, e]) => { const d = Math.abs(a - e) % 360; return Math.hypot((t - q) * long, Math.min(d, 360 - d) * DEG * r) < g * 0.9; })) continue;
        pts.push([t, a, r]), out.push({ part, leg, t, a, long, r, n: out.length });
      }
    };
  over("trunk", measured(b.trunk, b.trunk[b.trunk.length - 1][0] - b.trunk[0][0]), 0.06, 0.95, gap, -75, 255);
  over("neck", measured(b.neck.r, (b.neck.r[b.neck.r.length - 1][0] - b.neck.r[0][0]) * b.neck.long), 0.22, 0.98, gap * (o.neck ?? 0.8), -50, 230);
  if (o.head !== 0) over("head", measured(b.head, b.head[b.head.length - 1][0] - b.head[0][0]), 0.12, 0.42, gap * (o.head ?? 0.42), 5, 175);
  for (const leg of [0, 1, 2, 3]) over("leg", limbed(leg < 2 ? b.hind : b.fore), 0.12, o.low ?? 0.72, gap * (o.leg ?? 0.72), -180, 180, leg);
  return out;
}
/** Solid spots, `size` (share of the gap between them). */
export const solid = (gap: number, size: number, dark: V3, o: Parameters<typeof places>[2] = {}, soft = 0): Coat["marks"] => (b, S) => {
  const at = places(b, gap * S, o),
    dab = (p: Place, detail: number): Dab => {
      const small = p.part === "leg" ? (o.leg ?? 0.72) * lerp(1, 0.75, p.t) : p.part === "head" ? (o.head ?? 0.42) : p.part === "neck" ? (o.neck ?? 0.8) : 1,
        g = gap * S * size * small * (0.8 + 0.4 * h1(p.n)),
        // (a diamond covers less than a round spot: it is given more)
        k = detail > 1 ? 1 : 1.2;
      return { ...p, along: g * 0.55 * k, round: g * 0.3 * (h1(p.n + 3) - 0.5), wide: g * 0.44 * k, pieces: detail > 1 ? 4 : 2, col: tone(mix(dark, b.coat, soft + (detail ? 0 : 0.2)), 0.9 + 0.3 * h1(p.n + 7)) };
    };
  return [at.filter((_, i) => i % 2 === 0).map((p) => { const d = dab(p, 0); return { ...d, along: d.along * 1.2, wide: d.wide * 1.2 }; }), at.map((p) => dab(p, 1)), at.map((p) => dab(p, 2))];
};
/** Rosettes on the body (broken rings of a few dabs about a warmer middle; `dot`: with a spot in it), solid spots elsewhere. */
const rosettes = (gap: number, dark: V3, warm: V3, o: Parameters<typeof places>[2] & { dot?: boolean; soft?: number; ring?: number } = {}): Coat["marks"] => (b, S) => {
  const at = places(b, gap * S, o),
    plain = solid(gap, 0.62, dark, o, o.soft)!(b, S)!,
    open = (p: Place) => p.part === "trunk" && p.a > -48 && p.a < 228 && p.t < 0.93,
    rest = (d: Dab) => !(d.part === "trunk" && d.a > -48 && d.a < 228 && d.t < 0.93),
    ring = (p: Place, detail: number): Dab[] => {
      const g = gap * S * 0.4 * (o.ring ?? 1) * (0.86 + 0.28 * h1(p.n)),
        n = detail > 1 ? 3 + Math.floor(h1(p.n + 1) * 1.6) : 3,
        col = tone(mix(dark, b.coat, o.soft ?? 0), 0.9 + 0.3 * h1(p.n + 7)),
        turn = h1(p.n + 2) * 6.28,
        off = (x: number, y: number) => ({ part: p.part, leg: p.leg, t: p.t + x / p.long, a: p.a + y / p.r / DEG });
      if (!detail) return [{ ...off(0, 0), along: g * 1.15, round: 0, wide: g * 0.9, pieces: 2, col: mix(mix(dark, b.coat, o.soft ?? 0), b.coat, 0.42) }];
      const out: Dab[] = [{ ...off(0, 0), along: g * 0.85, round: 0, wide: g * 0.8, pieces: detail > 1 ? 4 : 2, col: mix(warm, b.coat, 0.35) }];
      for (let i = 0; i < n; i++) {
        const q = turn + ((i + 0.24 * (h1(p.n + i) - 0.5)) / n) * 6.28,
          half = (g * 2.5) / n;
        out.push({ ...off(Math.cos(q) * g * 0.8, Math.sin(q) * g * 0.8), along: -Math.sin(q) * half, round: Math.cos(q) * half, wide: g * (detail > 1 ? 0.24 : 0.27), bend: -g * (detail > 1 ? 0.34 : 0.12), pieces: detail > 1 ? 5 : 2, col, over: 1 });
      }
      if (o.dot && detail > 1 && p.n % 3) out.push({ ...off(g * 0.1, 0), along: g * 0.24, round: 0, wide: g * 0.18, pieces: 2, col, over: 1 });
      return out;
    };
  return [0, 1, 2].map((d) => [...plain[d].filter(rest), ...at.filter(open).flatMap((p) => ring(p, d))]) as Build["dabs"];
};
/** The tiger's stripes: strokes that run down from its back, lean, fork, stop half way; bars round its legs, a few over its brow. */
const stripes = (dark: V3): Coat["marks"] => (b, S) =>
  [0, 1, 2].map((detail) => {
    const out: Dab[] = [],
      P = [3, 4, 6][detail],
      fat = [1.5, 1.15, 1][detail],
      long = b.trunk[b.trunk.length - 1][0] - b.trunk[0][0],
      r = measured(b.trunk, long)[1],
      put = (d: Dab) => out.push(d),
      N = 15;
    for (let i = 0; i < N; i++)
      for (const side of [0, 1]) {
        const n = i * 2 + side,
          t = lerp(0.1, 0.92, (i + 0.35 * (h1(n) - 0.5) + 0.3 * side) / (N - 1)),
          from = 90 - 4,
          to = lerp(-15, -62, h1(n + 11)),
          cut = h1(n + 5) < 0.4 ? lerp(20, 45, h1(n + 6)) : undefined,
          line = (a: number, z: number, x: number, w: number, lean: number) => put({ part: "trunk", t: t + x / long, a: side ? 180 - (a + z) / 2 : (a + z) / 2, along: lean * S, round: (((a - z) / 2) * DEG * r(t)) * (side ? -1 : 1), wide: w * S * fat, bend: 0.03 * S * (h1(n + 8) - 0.5) * (side ? -1 : 1), pieces: P, col: tone(dark, 0.9 + 0.3 * h1(n + 9)) });
        if (cut === undefined) line(from, to, 0, 0.0185, 0.03 * (h1(n + 2) - 0.2));
        else line(from, cut + 6, 0, 0.018, 0.02), line(cut - 4, to - 6, 0.03 * S, 0.016, 0.025);
        // the second leg of a fork
        if (detail && h1(n + 13) > 0.45) line(from - 24, lerp(20, -30, h1(n + 14)), 0.036 * S, 0.0105, 0.04);
        if (detail && h1(n + 15) > 0.5) line(-52, -88, 0.02 * S, 0.012, 0.0);
      }
    for (let leg = 0; leg < 4; leg++) {
      const hind = leg < 2,
        q = limbed(hind ? b.hind : b.fore)[1],
        bars = hind ? 9 : 6;
      for (let i = 0; i < bars; i++) {
        const t = lerp(hind ? 0.1 : 0.22, 0.68, i / (bars - 1)),
          n = leg * 20 + i;
        for (const a of hind || i > 2 ? [90, 270] : [90]) put({ part: "leg", leg, t: t + 0.012 * (h1(n + a) - 0.5), a: a + 24 * (h1(n) - 0.5), along: 0.022 * S * (h1(n + 4) - 0.5), round: q(t) * lerp(0.9, 1.25, h1(n + 1)), wide: S * lerp(0.0125, 0.009, i / bars) * fat, pieces: Math.max(3, P - 2), col: dark });
      }
    }
    for (const side of [0, 1])
      for (const [t, a, l, w] of [[0.3, 70, 0.03, 0.008], [0.4, 64, 0.03, 0.007], [0.2, 40, 0.05, 0.01], [0.32, 0, 0.055, 0.0095], [0.2, -12, 0.06, 0.011]] as const) if (detail) put({ part: "head", t, a: side ? 180 - a : a, along: 0.008 * S, round: l * S * (side ? -1 : 1), wide: w * S, pieces: 3, col: dark });
    for (const side of [0, 1]) for (let i = 0; i < 5; i++) put({ part: "neck", t: lerp(0.3, 0.92, i / 4), a: side ? 180 - 34 : 34, along: 0.02 * S, round: 0.1 * S * lerp(0.7, 1.1, h1(i + 31 + side)) * (side ? -1 : 1), wide: 0.013 * S * fat, pieces: P, col: dark });
    return out;
  }) as Build["dabs"];

// ---- The kinds.
const T = {
    lion: hex("#94795a"), mane: hex("#6b4a32"), maneDark: hex("#33271f"),
    tiger: hex("#935f39"), tigerBack: hex("#7d5031"), white: hex("#cdc4b4"), black: hex("#28211e"),
    leopard: hex("#a88c62"), leopardBack: hex("#957848"), jaguar: hex("#a67f4b"), jaguarBack: hex("#8f6a3b"),
    cheetah: hex("#c6b18a"), cheetahBack: hex("#6e4a26"), snow: hex("#a5a199"), snowBack: hex("#8f8b84"), snowDark: hex("#4b4744"),
    puma: hex("#b0977a"), pumaBack: hex("#4a3226"), lynx: hex("#8b7a68"), lynxBack: hex("#6f6154"), caracal: hex("#8a5f42"), caracalBack: hex("#77503a"),
  },
  LIONESS: Shape = { tall: 1.02, long: 1.36, deep: 0.42, wide: 1, bone: 1, paw: 1, leg: 1, neck: [0.32, 1], head: [1.12, 0.92], ear: [0.075, 1.1, 0, 0], tail: { long: 0.86, thick: 0.03, tuft: 0.11 } },
  // (tawny, paler beneath, the back darkening softly: seen in the golden grass, whose very colour they had; tried in the page, 2026-12-29. A harder edge read no better, and was an antelope's)
  LIONCOAT: Coat = { coat: hex("#a98f69"), under: hex("#e2d8c3"), back: hex("#5a3d24"), ear: T.maneDark, tip: T.maneDark, low: [-0.05, -0.45], ridge: [0.1, 0.85, 0.72] },
  /** The mane's body: a ruff that frames the face, tawny there, darkening back to the shoulder, deepest on the throat. */
  ruff = (u: (v: number) => number): Slice[] =>
    ([[-0.42, 0, 0.1, 0.11, 0.2, T.maneDark], [-0.18, -0.02, 0.175, 0.172, 0.32, T.maneDark], [0.2, -0.02, 0.196, 0.185, 0.335, T.maneDark], [0.58, -0.015, 0.19, 0.178, 0.29, mix(T.maneDark, T.mane, 0.6)], [0.86, 0, 0.172, 0.158, 0.225, T.mane], [1.04, 0.005, 0.145, 0.13, 0.17, mix(T.mane, T.lion, 0.45)]] as Slice[]).map(([t, o, w, a, d, col]) => [t, u(o), u(w), u(a), u(d), col]),
  /** And its locks, lying back and down over that. */
  mane = (k: Kit, u: (v: number) => number) => {
    const n = [16, 36, 80][k.detail];
    each(n, (_, i) => {
      // round the neck by the golden angle, from behind the ears (t 0) to the shoulder (1)
      const t = (i + 0.5) / n,
        a = i * 2.39996,
        [ca, sa] = [Math.cos(a), Math.sin(a)],
        s = lerp(1.02, -0.2, t),
        wide = u(lerp(0.142, 0.192, smooth(0, 0.4, t))),
        high = u(sa > 0 ? lerp(0.128, 0.182, smooth(0, 0.5, t)) : lerp(0.165, 0.325, smooth(0, 0.6, t))),
        root = k.N(s, high * sa * 0.93, wide * ca * 0.93),
        away = sub(k.N(s - 0.42, high * sa * 1.18 - u(0.05), wide * ca * 1.2), root),
        col = mix(mix(T.lion, T.mane, 0.5 + 0.5 * smooth(0, 0.22, t)), T.maneDark, 0.9 * smooth(0.2, 0.7, t));
      k.lock(root, away, u(lerp(0.13, 0.2, t) * (0.85 + 0.3 * k.R())), u([0.09, 0.062, 0.044][k.detail]), tone(col, 0.88 + 0.26 * h1(i)), u(0.07), 0.3);
    });
    // round the face, short and tawny, standing out from the cheeks and the brow
    each([5, 11, 22][k.detail], (t, i) => {
      const a = lerp(-245, 65, t) * DEG,
        [ca, sa] = [Math.cos(a), Math.sin(a)],
        root = k.H(u(-0.012), u(0.02 + (sa > 0 ? 0.088 : 0.125) * sa), u(0.122 * ca));
      k.lock(root, sub(k.H(u(-0.16), u(0.02 + (sa > 0 ? 0.17 : 0.26) * sa), u(0.235 * ca)), root), u(0.125 + 0.03 * h1(i)), u([0.1, 0.066, 0.042][k.detail]), tone(mix(T.lion, T.mane, 0.45 + 0.35 * h1(i + 2)), 0.95 + 0.15 * h1(i + 5)), u(0.04), 0.2);
    });
    // under its chest, and at its elbows
    each([4, 10, 22][k.detail], (t, i) => k.lock(k.on(u(lerp(0.2, 0.62, t)), -0.88, i % 2 ? 1 : -1, -0.01), [-0.35, -1, (i % 2 ? 1 : -1) * 0.15], u(0.14 + 0.05 * k.R()), u([0.07, 0.048, 0.034][k.detail]), tone(T.maneDark, 0.9 + 0.4 * k.R()), u(0.08)));
  };
export const KINDS: Record<string, [Shape, Coat]> = {
  // a fifth heavier than she is, high and deep in front
  lion: [{ ...LIONESS, tall: 1.18, deep: 0.45, wide: 1.1, bone: 1.1, paw: 1.08, neck: [0.32, 1.24], head: [1.18, 0.98], carry: { walk: [6, -14], look: [34, -12] } }, { ...LIONCOAT, ruff, more: mane }],
  lioness: [LIONESS, LIONCOAT],
  // half a year old: all head, ears and paws
  "lion-cub": [{ ...LIONESS, tall: 0.44, long: 1.22, deep: 0.47, bone: 1.25, paw: 1.4, neck: [0.27, 1.08], head: [1.48, 0.7], ear: [0.085, 1.25, 0, 0], tail: { long: 0.72, thick: 0.034, tuft: 0.05 } }, { ...LIONCOAT, coat: mix(LIONCOAT.coat, LIONCOAT.under, 0.15) }],
  tiger: [
    { ...LIONESS, tall: 1.0, long: 1.52, deep: 0.45, wide: 1.1, bone: 1.12, paw: 1.08, neck: [0.32, 1.16], head: [1.2, 0.88], ear: [0.068, 1.05, 0, 0], tail: { long: 0.98, thick: 0.038 } },
    {
      coat: T.tiger, under: T.white, back: T.tigerBack, ear: T.black, tip: T.black,
      rings: [0.115, 0.95],
      marks: stripes(T.black),
    },
  ],
  leopard: [
    { ...LIONESS, tall: 0.66, long: 1.55, deep: 0.43, bone: 1.02, paw: 1.08, neck: [0.32, 1.02], head: [1.12, 0.84], ear: [0.068, 1.05, 0, 0], tail: { long: 1.25, thick: 0.042 } },
    { coat: T.leopard, under: T.white, back: T.leopardBack, ear: T.black, tip: T.black, rings: [0.11, 0.8], marks: rosettes(0.128, T.black, hex("#94713f")) },
  ],
  jaguar: [
    { ...LIONESS, tall: 0.72, long: 1.5, deep: 0.49, wide: 1.16, bone: 1.2, paw: 1.18, leg: 0.96, neck: [0.29, 1.26], head: [1.34, 0.84], ear: [0.058, 1.05, 0, 0], tail: { long: 0.84, thick: 0.044 } },
    { coat: T.jaguar, under: T.white, back: T.jaguarBack, ear: T.black, tip: T.black, rings: [0.13, 0.85], marks: rosettes(0.165, T.black, hex("#93683a"), { dot: true, neck: 0.62, leg: 0.5, head: 0.3 }) },
  ],
  "snow-leopard": [
    { ...LIONESS, tall: 0.6, long: 1.6, deep: 0.45, wide: 1.1, bone: 1.15, paw: 1.4, rump: 0.02, neck: [0.31, 1.1], head: [1.12, 0.7], ear: [0.055, 1.1, 0, 0], tail: { long: 1.5, thick: 0.078 } },
    { coat: T.snow, under: hex("#c9c5bc"), back: T.snowBack, ear: T.snowDark, tip: T.snowDark, shag: 0.012, rings: [0.2, 0.7], marks: rosettes(0.18, T.snowDark, hex("#8c8882"), { neck: 0.7, leg: 0.6, head: 0.3, soft: 0.12 }) },
  ],
  puma: [
    { ...LIONESS, tall: 0.7, long: 1.5, deep: 0.4, wide: 0.98, bone: 1.02, paw: 1.12, rump: 0.035, neck: [0.33, 0.96], head: [0.98, 0.76], ear: [0.075, 1, 0.15, 0], tail: { long: 1.12, thick: 0.05 } },
    // (pale, its back darker by a line: seen on red rock and in its shade, where the brown one was lost; tried in the page, 2026-12-29)
    { coat: T.puma, under: hex("#dfd4c1"), back: T.pumaBack, ear: T.black, tip: T.black, low: [-0.05, -0.45], ridge: [0.42, 0.66, 0.46] },
  ],
  // the one that is a runner: long thin legs, a deep narrow chest, a waist, a small round head
  cheetah: [
    { ...LIONESS, tall: 0.82, long: 1.28, deep: 0.4, wide: 0.8, bone: 0.8, paw: 0.82, leg: 1.04, neck: [0.34, 0.8], head: [0.88, 0.62], ear: [0.062, 1.1, 0, 0], tail: { long: 0.92, thick: 0.036 }, carry: { walk: [14, -16], run: [6, -10], look: [48, -14] }, run: { stride: 0.82 * 4.2, seconds: 0.36, bow: 30, rock: 7 } },
    {
      coat: T.cheetah, under: hex("#e8dfcd"), back: T.cheetahBack, ear: T.black, tip: T.white, low: [-0.05, -0.45], ridge: [0.22, 0.6, 0.9], rings: [0.12, 0.8], marks: solid(0.073, 0.62, T.black, { neck: 0.8, leg: 0.8, head: 0.5, low: 0.7 }),
      // the dark line from eye to muzzle
      more: (k, u) => [1, -1].forEach((z) => k.rod([k.H(u(0.115), u(0.018), u(0.066 * z)), k.H(u(0.145), u(-0.018), u(0.056 * z)), k.H(u(0.175), u(-0.046), u(0.043 * z))], [u(0.006), u(0.009), u(0.005)], T.black)),
    },
  ],
  lynx: [
    { ...LIONESS, tall: 0.64, long: 1.16, deep: 0.38, wide: 0.98, bone: 1.12, paw: 1.5, rump: 0.05, neck: [0.28, 1.08], head: [1.04, 0.66], ear: [0.115, 1, 1, 0.55], tail: { long: 0.24, thick: 0.05 }, carry: { walk: [10, -16], look: [44, -12] } },
    {
      coat: T.lynx, under: hex("#b6aa9a"), back: T.lynxBack, ear: T.black, tip: T.black, shag: 0.012, marks: solid(0.105, 0.5, hex("#4c4038"), { neck: 0.9, leg: 0.7, head: 0.5, low: 0.68 }, 0.3),
      // the ruff that hangs from its cheeks, two points under the chin
      more: (k, u) => [1, -1].forEach((z) => each([4, 9, 20][k.detail], (t, i) => k.lock(k.H(u(lerp(-0.03, 0.075, t)), u(-0.03 - 0.03 * h1(i)), u(0.095 * z)), sub(k.H(u(-0.07 - 0.03 * h1(i + 3)), u(-0.24), u(0.13 * z)), k.H(0, 0)), u(0.13 + 0.05 * Math.sin(Math.PI * t)), u([0.05, 0.034, 0.024][k.detail]), mix(hex("#b6aa9a"), i % 4 ? T.lynx : T.black, 0.4 + 0.4 * k.R()), u(0.03)))),
    },
  ],
  caracal: [
    { ...LIONESS, tall: 0.47, long: 1.24, deep: 0.38, wide: 0.92, bone: 0.98, paw: 1.15, rump: 0.045, neck: [0.32, 0.92], head: [1.04, 0.7], ear: [0.155, 0.95, 1, 0.5], tail: { long: 0.5, thick: 0.04 }, carry: { walk: [12, -16], look: [46, -12] } },
    { coat: T.caracal, under: hex("#c0a78c"), back: T.caracalBack, ear: T.black, tip: T.caracalBack },
  ],
};
export const CATS: Record<string, Build> = Object.fromEntries(Object.entries(KINDS).map(([name, [s, c]]) => [name, cat(s, c)]));
