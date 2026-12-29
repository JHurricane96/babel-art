// Calves with bodies of their own, where a mother made smaller will not do: a great head and a short trunk without tusks; a neck not yet
// grown; a nose without a horn; spots on a fawn, a red coat on a bison's calf, brown stripes on a zebra's foal. (young() in painted-young.ts;
// the other maker's are in painted-calves-more.ts.) Metres; no eyes, no mouths.
import { clamp, hex, lerp, mix, smooth, tone, type V3 } from "./mesh";
import { add, each, ears, tail, type Build, type Dab, type Kit, type Slice } from "./beast-kit";
import { young } from "./painted-young";

const h1 = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const DEG = Math.PI / 180,
  /** The same rings in another coat; the last `n` of a head in the color of its nose. */
  all = (r: Slice[], c: V3, nose?: V3, n = 2) => r.map((s, i): Slice => [s[0], s[1], s[2], s[3], s[4], nose && i >= r.length - n ? nose : c]),
  /** Short hair that stands off it along a line: fluff. */
  fluff = (k: Kit, n: number[], at: (t: number, i: number) => V3, way: V3, long: number, thick: number, c: V3) => each(n[k.detail], (t, i) => k.lock(at(t, i), [way[0] + 0.5 * (h1(i) - 0.5), way[1], way[2] + 0.8 * (h1(i + 3) - 0.5)], long * (0.7 + 0.6 * k.R()), thick * [1.7, 1.25, 1][k.detail], tone(c, 0.85 + 0.3 * k.R()), 0.01)),
  /** A broad ear like a leaf out from the side of the head, hollow in front. */
  leaf = (k: Kit, f: number, up: number, z: number, long: number, wide: number, c: V3, inner: V3, rise = 0.35) => {
    for (const s of [1, -1]) {
      const J = [2, 4, 6][k.detail];
      k.sheet(Array.from({ length: J + 1 }, (_, j) => { const v = j / J, w = wide * Math.sin(Math.PI * lerp(0.16, 0.985, v)) ** 0.8, x = f - long * 0.42 * v, y = up + long * rise * v, o = (z + long * 0.84 * v) * s; return [k.H(x - w * 0.35, y - w * 0.85, o), k.H(x - w * 0.5, y, o + 0.1 * long * s), k.H(x + w * 0.35, y + w * 0.85, o)]; }), 0.012, (_o, _d, face) => (face > 0 ? inner : c), 0.05);
    }
  };

// ---- The elephant's: 1.2 m, round, brown with the dust it has rolled in, a fuzz on its crown and its back; its trunk hardly longer than its foreleg, and never still.
const EC = { coat: hex("#77685f"), dark: hex("#564b47"), dust: hex("#8f7a68"), nail: hex("#8d8378") };
function elephant(m: Build): Build {
  const K = 0.43, c = young(m, K, { legs: 1.02, slim: 0.95, big: 1.2, short: 0.86 }, {}), g = K * 1.2, wrinkle = (own: V3, n: number) => tone(own, 1 + 0.05 * Math.sin(n) + 0.03 * Math.sin(n * 2.7 + 1));
  return {
    ...c,
    melt: 0.13,
    coat: EC.coat,
    under: tone(EC.coat, 0.82),
    // (its back is high in the middle, its belly round)
    trunk: all(c.trunk, EC.coat).map((s): Slice => [s[0] * 0.94, s[1], s[2] * 1.06, s[3] * (1 + 0.06 * Math.cos(s[0] * 2.4)), s[4] * 1.04, s[5]]),
    mark: (x, up, own) => mix(wrinkle(own, x * 29 + 3 * up), EC.dust, 0.65 * smooth(0, 0.9, up + 0.14 * Math.sin(x * 15))),
    nape: (s, up, own) => mix(own, EC.dust, 0.5 * smooth(0.2, 0.9, up) * smooth(1.2, 0.2, s)),
    limb: (t, own) => wrinkle(own, t * 40),
    hind: { ...c.hind, low: tone(EC.coat, 0.86), hoof: EC.nail },
    fore: { ...c.fore, low: tone(EC.coat, 0.86), hoof: EC.nail },
    neck: { ...c.neck, long: c.neck.long * 0.8, r: all(c.neck.r, EC.coat) },
    head: all(c.head, EC.coat).map((s, i): Slice => [s[0], s[1] + 0.02, s[2], s[3] * (i > 0 && i < 4 ? 1.12 : 1), s[4], s[5]]),
    carry: { walk: [14, -50], run: [22, -34], look: [26, -40], graze: -58, stoop: 1, feed: [0, -60], tug: 5 },
    more(k) {
      const n = [6, 9, 14][k.detail], p = k.pose, long = 0.7, sway = 13 * Math.sin((p.tail / 0.1) * 1.3 + 0.6) * (1 - p.feed), t = p.turn * 1.3 * DEG, pts: V3[] = [k.H(0.69 * K * 1.03, 0.01)], r = [0.11];
      for (let i = 1; i <= n; i++) {
        const s = i / n, q = pts[i - 1], hang = lerp(p.nose - 2, -84 + sway, smooth(0, 0.4, s)) + (70 + sway) * smooth(0.6, 1, s), feed = lerp(p.nose, -70, smooth(0, 0.3, s)) + 96 * smooth(0.66, 1, s), a = lerp(hang, feed, p.feed) * DEG, rad = lerp(0.1, 0.034, s ** 0.7);
        pts.push([q[0] + (Math.cos(a) * Math.cos(t) * long) / n, Math.max(rad, q[1] + (Math.sin(a) * long) / n), q[2] + (Math.cos(a) * Math.sin(t) * long) / n]), r.push(rad);
      }
      k.rod(pts, r, (i) => wrinkle(mix(EC.coat, EC.dark, 0.3 * (i / n)), i * 2.2), 0.05, [5, 7, 10][k.detail]);
      const flap = (0.2 + 0.24 * Math.sin((p.tail / 0.1) * 1.4)) * (p.tail < 0.3 ? 1 : 1.6), rim = [[0.2, 0.3], [0.6, 0.36], [0.88, 0.14], [0.9, -0.2], [0.72, -0.52], [0.46, -0.78], [0.2, -0.88], [0.08, -0.6]], J = [4, 6, 9][k.detail], I = [2, 3, 4][k.detail];
      for (const s of [1, -1])
        k.sheet(Array.from({ length: J + 1 }, (_, j) => {
          const v = j / J, q = v * (rim.length - 1), i0 = Math.min(rim.length - 2, Math.floor(q)), e = [0, 1].map((c) => lerp(rim[i0][c], rim[i0 + 1][c], q - i0) * g), h = k.H(lerp(-0.22, 0.14, v) * g, (lerp(0.24, -0.1, v) + 0.03) * g, lerp(0.34, 0.4, v) * s * g);
          return Array.from({ length: I + 1 }, (_, i): V3 => { const o = i / I, b = e[0] * o; return [h[0] - b * Math.cos(0.55 + flap), h[1] + e[1] * o ** 0.9, h[2] + (b * Math.sin(0.55 + flap) + 0.05 * Math.sin(Math.PI * o) + 0.02 * o * Math.sin(v * 13)) * s]; });
        }), 0.024, (o, d) => tone(mix(EC.coat, hex("#8a6f62"), 0.2 + 0.4 * o), 0.96 + 0.08 * Math.sin(d * 17 + o * 5)), 0.1);
      fluff(k, [5, 16, 46], (t, i) => k.H(lerp(-0.24, 0.3, t) * g, (0.36 - 0.55 * (t - 0.4) ** 2) * g, 0.3 * (h1(i * 1.7) - 0.5) * g), [-0.2, 1, 0], 0.055, 0.011, hex("#6d4a34"));
      tail(k, -1.34 * K, 2.38 * K, 0.42, 0.017, EC.coat, EC.dark, 0.8, 0.08);
    },
  };
}

// ---- The giraffe's: near 2.4 m to its brow, most of it leg; a short thick neck, knobs with a black tuft for horns, a fuzzy mane, large ears.
const GC = { pale: hex("#b3a48b"), patch: hex("#7a563b"), dark: hex("#3b2d26"), mane: hex("#6b4a35"), nose: hex("#6b5d50") };
function giraffe(m: Build): Build {
  const K = 0.52, c = young(m, K, { legs: 1.1, slim: 0.86, big: 1.24, short: 0.8 }, {});
  return {
    ...c,
    coat: GC.pale,
    under: c.under,
    trunk: all(c.trunk, GC.pale).map((s): Slice => [s[0] * 0.9, s[1], s[2], s[3], s[4], s[5]]),
    hind: { ...c.hind, at: [c.hind.at[0] * 0.9, c.hind.at[1]] },
    fore: { ...c.fore, at: [c.fore.at[0] * 0.9, c.fore.at[1]] },
    // (the same net as its mother's: patches of a size with its body)
    mark: (x, up, own, d) => m.mark!(x / K, up, own, d),
    neck: { ...c.neck, at: [c.neck.at[0] * 0.9, c.neck.at[1]], long: c.neck.long * 0.74, r: all(c.neck.r, GC.pale).map((s): Slice => [s[0], s[1], s[2] * 1.12, s[3] * 1.05, s[4] * 1.02, s[5]]) },
    nape: (s, up, own, d) => m.nape!(s * 0.8, up, own, d),
    head: c.head.map((s, i): Slice => [s[0], s[1], s[2], s[3], s[4], i > 4 ? GC.nose : i > 1 ? mix(GC.pale, GC.patch, 0.35) : GC.pale]),
    carry: { walk: [60, -26], run: [48, -16], look: [76, -18], graze: 0, stoop: 0, feed: [50, -14], tug: 8 },
    more(k) {
      for (const s of [1, -1]) {
        k.rod([k.H(0.0, 0.07, 0.035 * s), k.H(-0.025, 0.115, 0.042 * s), k.H(-0.035, 0.145, 0.044 * s)], [0.02, 0.018, 0.015], GC.patch);
        each([2, 5, 10][k.detail], (_t, i) => k.lock(k.H(-0.035, 0.135, 0.044 * s), [0.7 * (h1(i) - 0.5), 1, 0.7 * (h1(i + 5) - 0.5)], 0.05, [0.028, 0.02, 0.014][k.detail], GC.dark, 0.005));
      }
      leaf(k, -0.03, 0.045, 0.055, 0.17, 0.042, GC.pale, tone(GC.pale, 0.78), 0.3);
      each([7, 18, 36][k.detail], (t, i) => { const s = lerp(0, 1.03, t); k.lock(k.N(s, lerp(0.12, 0.062, smooth(0, 0.6, s)), 0.01 * (h1(i) - 0.5)), add(k.N(s - 0.1, 0.2), k.N(s, 0), -1), 0.085 + 0.02 * k.R(), [0.06, 0.036, 0.024][k.detail], tone(GC.mane, 0.85 + 0.35 * k.R()), 0.01); });
      tail(k, -0.87 * K, 2.2 * K + 0.1, 0.42, 0.014, GC.pale, GC.dark, 0.6, 0.15);
    },
  };
}

// ---- The rhino's: 0.95 m, smooth, a straight brow with a bump where the horn will be, ears too large for it.
const RC = { coat: hex("#857a71"), dark: hex("#5f5751"), mud: hex("#97836c") };
function rhino(m: Build): Build {
  const K = 0.52, c = young(m, K, { legs: 1.1, slim: 0.88, big: 1.06, short: 0.8 }, {});
  return {
    ...c,
    melt: 0.09,
    coat: RC.coat,
    under: RC.dark,
    trunk: all(c.trunk, RC.coat).map((s): Slice => [s[0] * 0.92, s[1], s[2], s[3], s[4], s[5]]),
    mark: (x, up, own, d) => m.mark!(x / K, up, own, d),
    hind: { ...c.hind, at: [c.hind.at[0] * 0.92, c.hind.at[1]], low: RC.dark },
    fore: { ...c.fore, at: [c.fore.at[0] * 0.92, c.fore.at[1]], low: RC.dark },
    // (no hump over its neck yet)
    neck: { ...c.neck, at: [c.neck.at[0] * 0.92, c.neck.at[1] + 0.03], r: all(c.neck.r, RC.coat).map((s): Slice => [s[0], s[1], s[2] * 0.94, s[3] * 0.8, s[4] * 0.9, s[5]]) },
    head: all(c.head, RC.coat, tone(RC.dark, 1.05)),
    carry: { walk: [2, -42], run: [8, -28], look: [20, -24], graze: -62, stoop: 3, tug: 6 },
    more(k) {
      k.rod([k.H(0.25, 0.0), k.H(0.268, 0.035), k.H(0.28, 0.062)], [0.055, 0.044, 0.016], mix(RC.coat, RC.dark, 0.6));
      leaf(k, -0.03, 0.085, 0.06, 0.15, 0.056, RC.coat, tone(RC.coat, 0.8), 0.55);
      tail(k, -1.17 * K, 1.42 * K + 0.07, 0.3, 0.015, RC.coat, RC.dark, 0.7, 0.07);
    },
  };
}

// ---- The hippo's: 0.6 m, a rosy keg on four posts, its muzzle not broad yet.
const HC = { coat: hex("#7d6964"), pink: hex("#ab8577"), dark: hex("#594b4a") };
function hippo(m: Build): Build {
  const K = 0.45, c = young(m, K, { legs: 1.1, slim: 0.93, big: 1.06, short: 0.78 }, {});
  return {
    ...c,
    melt: 0.08,
    coat: HC.coat,
    under: HC.pink,
    trunk: all(c.trunk, HC.coat).map((s): Slice => [s[0] * 0.9, s[1], s[2], s[3], s[4], s[5]]),
    mark: (x, up, own, d) => m.mark!(x / K, up, own, d),
    face: (s, up, own) => mix(own, HC.pink, 0.6 * smooth(0, -0.6, up) + 0.35 * smooth(0.15, 0.27, s)),
    hind: { ...c.hind, at: [c.hind.at[0] * 0.9, c.hind.at[1]], low: HC.dark },
    fore: { ...c.fore, at: [c.fore.at[0] * 0.9, c.fore.at[1]], low: HC.dark },
    neck: { ...c.neck, at: [c.neck.at[0] * 0.9, c.neck.at[1]], r: all(c.neck.r, HC.coat) },
    head: all(c.head, HC.coat).map((s, i): Slice => [s[0], s[1], s[2] * (i > 3 ? 0.84 : 1), s[3] * (i > 3 ? 0.9 : 1.06), s[4] * (i > 3 ? 0.82 : 1), s[5]]),
    carry: { walk: [4, -22], run: [10, -12], look: [24, -8], graze: -50, stoop: 3, tug: 5 },
    more(k) {
      leaf(k, -0.03, 0.08, 0.075, 0.07, 0.03, HC.coat, HC.pink, 0.7);
      for (const s of [1, -1]) k.rod([k.H(0.01, 0.08, 0.07 * s), k.H(0.045, 0.108, 0.073 * s), k.H(0.085, 0.08, 0.066 * s)], [0.022, 0.027, 0.014], HC.coat), k.rod([k.H(0.2, 0.05, 0.05 * s), k.H(0.24, 0.062, 0.052 * s), k.H(0.27, 0.035, 0.046 * s)], [0.016, 0.024, 0.014], HC.pink);
      tail(k, -1.22 * K, 1.2 * K + 0.04, 0.14, 0.018, HC.coat, HC.dark, 0.8, 0.03);
    },
  };
}

// ---- The hind's fawn: 0.7 m, chestnut, pale spots in rows along its back and scattered down its side; thin legs, great ears.
const FC = { coat: hex("#755443"), back: hex("#573d30"), under: hex("#bda88d"), spot: hex("#d8c8a9"), leg: hex("#7f6450"), nose: hex("#33291f") };
function fawn(m: Build): Build {
  const K = 0.58, c = young(m, K, { legs: 1.14, slim: 0.76, big: 1.16, short: 0.76 }, {}),
    spots = (detail: number): Dab[] => {
      const out: Dab[] = [];
      for (const s of [1, -1]) for (const [row, a, n] of [[0, 71, 10], [1, 50, 9], [2, 30, 8], [3, 10, 6]]) for (let i = 0; i < n; i++) {
        const id = i * 3.7 + row * 17 + (s > 0 ? 0 : 91), t = 0.1 + ((i + 0.5 + (row > 1 ? 0.7 : 0.25) * (h1(id) - 0.5)) / n) * (row === 3 ? 0.62 : 0.78), g = 0.0125 + 0.006 * h1(id + 1); if (!detail && i % 2) continue;
        out.push({ part: "trunk", t, a: 90 - s * (90 - a - (row > 1 ? 9 : 3) * (h1(id + 2) - 0.5)), along: g * (detail ? 1.2 : 1.8), round: 0.004 * (h1(id + 4) - 0.5), wide: g * (detail ? 0.8 : 1.2), pieces: detail > 1 ? 4 : 2, col: tone(mix(FC.spot, FC.coat, detail ? 0.08 : 0.3), 0.94 + 0.12 * h1(id + 5)) });
      }
      return out;
    };
  return {
    ...c,
    coat: FC.coat,
    under: FC.under,
    pale: [-0.35, -0.8],
    dabs: [spots(0), spots(1), spots(2)],
    trunk: all(c.trunk, FC.coat).map((s, i): Slice => [s[0], s[1], s[2], s[3], s[4], i < 1 ? FC.under : s[5]]),
    mark: (_x, up, own) => mix(own, FC.back, 0.65 * smooth(0.8, 0.99, up)),
    hind: { ...c.hind, low: FC.leg },
    fore: { ...c.fore, low: FC.leg },
    neck: { ...c.neck, long: c.neck.long * 0.86, r: all(c.neck.r, FC.coat) },
    head: all(c.head, mix(FC.coat, FC.back, 0.15), FC.nose, 2),
    more(k) {
      leaf(k, -0.018, 0.028, 0.026, 0.155, 0.032, FC.coat, tone(FC.under, 0.85), 0.36);
      tail(k, -0.72 * K, 1.12 * K + 0.06, 0.085, 0.013, FC.under, FC.under, 0.2, 0.035);
    },
  };
}

// ---- The bison's calf: 0.85 m, red as a fox, straight in the back: no hump, no cape, no beard, no horns.
const BC = { coat: hex("#7c553d"), pale: hex("#96745a"), back: hex("#624331"), dark: hex("#4a3427"), hoof: hex("#2a2320") };
function bison(m: Build): Build {
  const K = 0.52, c = young(m, K, { legs: 1.2, slim: 0.82, big: 0.98, short: 0.82 }, {}), up = [0.07, 0.19, 0.27, 0.27, 0.29, 0.33, 0.35, 0.33, 0.25, 0.13], low = [0.09, 0.22, 0.33, 0.37, 0.42, 0.44, 0.44, 0.4, 0.31, 0.18];
  return {
    ...c,
    coat: BC.coat,
    under: BC.pale,
    trunk: c.trunk.map((s, i): Slice => [s[0] * 0.92, s[1] + 0.02, s[2] * 0.94, up[i] * K, low[i] * K, BC.coat]),
    shag: () => 0.007,
    mark: (_x, u, own) => mix(own, BC.back, 0.55 * smooth(0.6, 0.97, u)),
    hind: { ...c.hind, at: [c.hind.at[0] * 0.92, c.hind.at[1]], low: BC.pale, hoof: BC.hoof },
    fore: { ...c.fore, at: [c.fore.at[0] * 0.92, c.fore.at[1]], low: BC.pale, hoof: BC.hoof },
    neck: { ...c.neck, at: [c.neck.at[0] * 0.92, c.neck.at[1] + 0.035], lie: 14, r: all(c.neck.r, BC.coat).map((s): Slice => [s[0], s[1], s[2] * 0.8, s[3] * 0.8, s[4] * 0.78, s[5]]) },
    head: all(c.head, BC.coat, BC.dark, 2).map((s): Slice => [s[0], s[1], s[2] * 0.86, s[3] * 0.86, s[4] * 0.86, s[5]]),
    carry: { walk: [10, -44], run: [12, -34], look: [30, -30], graze: -72, stoop: 3 },
    more(k) {
      ears(k, -0.03, 0.045, 0.075, 0.12, 0.028, BC.back, 0.2);
      fluff(k, [3, 9, 24], (t) => k.H(-0.05 + 0.09 * k.R(), 0.095, 0.13 * (t - 0.5)), [0.3, 1, 0], 0.05, 0.02, BC.back);
      fluff(k, [4, 12, 34], (t) => k.N(lerp(0, 0.95, t), 0.8 * K * 0.82 * lerp(0.29, 0.23, t), 0.05 * (k.R() - 0.5)), [-0.4, 1, 0], 0.045, 0.02, BC.back);
      tail(k, -1.0 * K, 1.3 * K + 0.1, 0.32, 0.015, BC.coat, BC.back, 0.6, 0.09);
    },
  };
}

// ---- The zebra's foal: nearly as high on its legs as its mother, short in the body; brown stripes in a woolly coat, a mane that runs on down its back.
const ZC = { pale: hex("#b3a58f"), bar: hex("#6b4a35"), dark: hex("#3d2d26") };
function zebra(m: Build): Build {
  const K = 0.62, c = young(m, K, { legs: 1.22, slim: 0.78, big: 1.12, short: 0.78 }, {}),
    // (as many bars as its mother: they grow with it)
    bars = (n: number, own: V3, k = 1) => mix(own, ZC.bar, 0.86 * k * smooth(-0.12, 0.34, Math.sin(n + 0.4 * Math.sin(n * 0.37))));
  return {
    ...c,
    coat: ZC.pale,
    under: tone(ZC.pale, 1.05),
    trunk: all(c.trunk, ZC.pale).map((s): Slice => [s[0] * 0.86, s[1], s[2], s[3], s[4], s[5]]),
    shag: () => 0.006,
    mark: (x, up, own) => { const X = x / K / 0.86; return bars((X + 0.12 * up * smooth(0, -0.6, X) - 0.2 * up * smooth(-0.2, -0.8, X)) * 35, own, smooth(-1, -0.6, up)); },
    nape: (s, _up, own) => bars(s * 20 + 1, own),
    limb: (t, own) => (t < 0.93 ? bars(t * 58 - 1.6, own, 0.9 - 0.45 * smooth(0.5, 0.9, t)) : own),
    face: (s, up, own) => mix(bars((s / K - 0.035 * up) * 82, ZC.pale, 0.85), own, smooth(0.13, 0.21, s)),
    hind: { ...c.hind, at: [c.hind.at[0] * 0.86, c.hind.at[1]], low: tone(ZC.pale, 0.94) },
    fore: { ...c.fore, at: [c.fore.at[0] * 0.86, c.fore.at[1]], low: tone(ZC.pale, 0.94) },
    neck: { ...c.neck, at: [c.neck.at[0] * 0.86, c.neck.at[1]], long: c.neck.long * 0.86, r: all(c.neck.r, ZC.pale) },
    head: c.head.map((s, i): Slice => [s[0], s[1], s[2], s[3], s[4], i > 4 ? ZC.dark : mix(ZC.pale, ZC.bar, 0.1 + 0.16 * i)]),
    more(k) {
      ears(k, -0.02, 0.055, 0.03, 0.125, 0.026, mix(ZC.pale, ZC.bar, 0.4), -0.32);
      each([8, 15, 32][k.detail], (t) => { const s = lerp(0.02, 1.06, t); k.lock(k.N(s, lerp(0.085, 0.055, clamp(s)), 0.012 * (k.R() - 0.5)), add(k.N(s - 0.16, 0.24), k.N(s, 0), -1), 0.075 + 0.025 * k.R(), [0.05, 0.034, 0.022][k.detail], bars(s * 20 + 1, tone(ZC.pale, 0.95)), 0.02); });
      fluff(k, [4, 8, 16], (t, i) => k.on(lerp(0.3, -0.42, t), 0.995, i % 2 ? 1 : -1, -0.004), [-0.7, 0.8, 0], 0.035, 0.018, ZC.bar);
      tail(k, -0.83 * 0.86 * K, 1.2 * K + 0.12, 0.34, 0.013, tone(ZC.pale, 0.9), ZC.bar, 0.35, 0.1);
    },
  };
}

/** The young of these, from their mothers' builds, by the names the herds use (`KIND-calf`). */
export const calves = (S: Record<string, Build>): Record<string, Build> => ({ "elephant-calf": elephant(S.elephant), "giraffe-calf": giraffe(S.giraffe), "rhino-calf": rhino(S.rhino), "hippo-calf": hippo(S.hippo), "hind-calf": fawn(S.hind), "bison-calf": bison(S.bison), "zebra-calf": zebra(S.zebra) });
