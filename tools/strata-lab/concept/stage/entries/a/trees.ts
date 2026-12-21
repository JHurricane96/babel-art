// Trees for this picture. Each kind has its own way of standing; a seed gives the one tree.
import { Buf, type Foliage, type Puff, type Rnd, type V3, TAU, add, along, clamp, clumps, col, curve, curve1, jit, leaf, len, lerp, mix, mul, n3, norm, pick, pipe, ramp, rng, smooth, strand, sub, vnoise } from "./kit";
import type { MeshData } from "../../../models/types";

const cs = (...h: string[]) => h.map(col);
export const LEAVES = {
  moss: cs("#24401f", "#48702a", "#7d9a34", "#b9bf4e"),
  deep: cs("#17332a", "#285541", "#4b7d4a", "#8aa552"),
  teal: cs("#163839", "#25605a", "#4a8b74", "#96b98a"),
  gold: cs("#7a4a14", "#c07f1c", "#e8ae34", "#f8dc72"),
  amber: cs("#6e2f12", "#b8561c", "#e58a2c", "#f7c25a"),
  crimson: cs("#4d1320", "#96222a", "#cf4632", "#f08a4a"),
  wine: cs("#33132a", "#67223f", "#a23a4e", "#d97a68"),
  lime: cs("#4a5c1c", "#8a9a28", "#c9cc48", "#eef08a"),
  willow: cs("#34451f", "#667a2c", "#9fa544", "#d3cf74"),
  blush: cs("#8a3a48", "#cf6a72", "#f09c94", "#fdd8c0"),
  grey: cs("#4c5a48", "#76866a", "#a3b08c", "#cfd6b4"),
};
export type Leaf = keyof typeof LEAVES;

type Bark = { a: V3; b: V3; moss?: number; rough?: number; marks?: "birch" | "scale" | "smooth" };
const BARKS = {
  oak: { a: col("#43362c"), b: col("#8d7860"), moss: 0.62, rough: 0.13 },
  beech: { a: col("#6d6f68"), b: col("#a3a294"), moss: 0.6, rough: 0.04, marks: "smooth" },
  birch: { a: col("#e9e3d3"), b: col("#f6f1e4"), moss: 0.12, rough: 0.03, marks: "birch" },
  pine: { a: col("#7a4326"), b: col("#c67b48"), moss: 0.15, rough: 0.09, marks: "scale" },
  dark: { a: col("#2f2a2b"), b: col("#5c5250"), moss: 0.5, rough: 0.1 },
  silver: { a: col("#8d8678"), b: col("#cfc6b2"), moss: 0.1, rough: 0.08 },
} satisfies Record<string, Bark>;
export type BarkName = keyof typeof BARKS;

const barkColour = (bk: Bark, seed: number, foot: number) => (t: number, a: number, p: V3, n: V3) => {
  const w = Math.abs(((a * 2) % 2) - 1); // (round the trunk and back, so that no seam shows)
  let c = mix(bk.a, bk.b, clamp(0.15 + 0.55 * vnoise(w * 26 + seed, p[1] * 0.6, seed) + 0.45 * vnoise(w * 60 + seed, p[1] * 1.6 + t, seed + 3)));
  if (bk.marks === "birch") {
    const m = vnoise(a * 5 + seed, p[1] * 5.5, seed + 2);
    c = mix(c, col("#2b2624"), smooth(0.7, 0.76, m) * 0.9);
    c = mix(c, col("#4a4038"), smooth(1.1, 0.1, p[1] - foot) * 0.75);
  } else if (bk.marks === "scale") c = mix(c, mul(bk.a, 0.62), smooth(0.5, 0.35, vnoise(a * 9, p[1] * 2.4, seed + 4)));
  const m = (bk.moss ?? 0) * smooth(0.45, 0.75, n3(p, 0.9, seed) + 0.35 * smooth(3.5, 0, p[1] - foot) + 0.25 * n[1]);
  return mix(c, mix(col("#46602a"), col("#8a9c3c"), n3(p, 3, seed + 1)), m);
};

export type Spec = {
  h: number; // where the trunk ends
  r: number; // girth at breast height (radius)
  bark: BarkName;
  lean?: V3; // how far the top is off the foot
  bend?: number;
  flare?: number; // roots
  bare?: number; // the share of the trunk with no limbs
  limbs: number;
  reach: number; // limb length
  rise: number; // 1 up, 0 level, negative down
  forks?: number;
  puff: V3; // size of a clump
  crown?: "round" | "dome" | "column" | "fan" | "flat" | "tiers";
  leaves: Foliage;
  weep?: number; // length of hanging strands
  stems?: number;
  detail?: number;
  bareEnds?: number; // share of limb ends with no leaves
  ivy?: number;
  /** Some of the crown has turned: this colour, on this share of it. */
  turned?: [V3[], number];
};
/** The last trunk grown: its middle line and radii (for what is built on it). */
export const last: { tr: V3[]; rad: number[] } = { tr: [], rad: [] };
/** A broadleaf by rule: a trunk with a bend in it, limbs, forks, and a clump at every end. */
export function broad(seed: number, s: Spec): MeshData[] {
  const r = rng(seed * 7919 + 13),
    wood = new Buf("bark"),
    fol = new Buf("foliage"),
    q = s.detail ?? 1,
    puffs: Puff[] = [],
    ends: { p: V3; d: V3 }[] = [];
  // a clump is a few of different sizes, so that no edge is a circle
  const r2 = rng(seed + 501);
  const cloud = (c: V3, z: V3) => {
    const own = s.turned && r2() < s.turned[1] ? s.turned[0] : undefined;
    puffs.push({ c, r: [z[0] * 0.78, z[1] * 0.85, z[2] * 0.78], cs: own });
    const n = 3 + Math.floor(r() * 3),
      a0 = r() * TAU;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * TAU + jit(r, 0.4),
        k = 0.36 + 0.3 * r(),
        o = 0.62 + 0.3 * r();
      puffs.push({ c: add(c, [Math.cos(a) * z[0] * o, z[1] * jit(r, 0.55), Math.sin(a) * z[2] * o]), r: [z[0] * k, z[1] * k * 1.05, z[2] * k], cs: own ?? (s.turned && r2() < s.turned[1] * 0.7 ? s.turned[0] : undefined) });
    }
  };
  const stems = s.stems ?? 1;
  for (let st = 0; st < stems; st++) {
    const sa = r() * TAU + (st / stems) * TAU,
      off = stems > 1 ? 0.35 + s.r : 0,
      foot: V3 = [Math.cos(sa) * off, 0, Math.sin(sa) * off],
      splay = stems > 1 ? 0.16 : 0,
      h = s.h * (stems > 1 ? 0.75 + 0.35 * r() : 1),
      ln = add(s.lean ?? [0, 0, 0], [Math.cos(sa) * splay * h, 0, Math.sin(sa) * splay * h]),
      bd = s.bend ?? 0.05,
      b1 = r() * TAU,
      pts: V3[] = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      pts.push([foot[0] + ln[0] * t ** 1.5 + Math.sin(t * 5 + b1) * bd * h * t * 0.6, -0.5 + (h + 0.5) * t, foot[2] + ln[2] * t ** 1.5 + Math.cos(t * 4.3 + b1 * 2) * bd * h * t * 0.6]);
    }
    const tr = curve(pts, 5),
      rad = tr.map((_, i) => {
        const t = i / (tr.length - 1);
        return s.r * (1 - 0.68 * t) * (1 + (s.flare ?? 0.8) * Math.exp(-t * h * 1.1));
      }),
      lob = 4 + Math.floor(r() * 3),
      ph = r() * TAU,
      bk = BARKS[s.bark] as Bark;
    last.tr = tr;
    last.rad = rad;
    pipe(wood, tr, rad, Math.round((s.r > 1.5 ? 84 : s.r > 0.5 ? 30 : 14) * (0.5 + 0.5 * q)), barkColour(bk, seed % 97, 0), {
      relief: (t, a, p) => 1 + (s.flare ?? 0.8) * 0.42 * Math.exp(-Math.max(0, p[1]) * 1.0) * Math.cos(a * TAU * lob + ph) + (bk.rough ?? 0.05) * (0.65 * vnoise(Math.abs(((a * 2) % 2) - 1) * (s.r > 1.5 ? 26 : 11) + seed, p[1] * 0.6, seed) + 0.35 * vnoise(Math.abs(((a * 2) % 2) - 1) * (s.r > 1.5 ? 60 : 23) + seed, p[1] * 1.6, seed + 3) - 0.5) * 2 * (q > 0.6 ? 1 : 0),
    });
    const n = Math.max(3, Math.round(s.limbs / stems)),
      bare = s.bare ?? 0.4;
    let az = r() * TAU;
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 1 : i / (n - 1),
        t = lerp(bare, 0.97, u ** 0.85),
        ti = t * (tr.length - 1),
        p0 = mix(tr[Math.floor(ti)], tr[Math.min(tr.length - 1, Math.floor(ti) + 1)], ti % 1),
        r0 = rad[Math.floor(ti)];
      az += 2.4 + jit(r, 0.5);
      const shape = s.crown ?? "round",
        long = shape === "round" ? 0.55 + 0.75 * Math.sin(Math.PI * clamp(0.12 + 0.85 * u)) : shape === "dome" ? 1.15 - 0.55 * u : shape === "column" ? 0.6 + 0.4 * Math.sin(Math.PI * u) : shape === "fan" ? 0.5 + 0.7 * u : shape === "flat" ? 0.55 + 0.6 * u : 1.2 - 0.95 * u,
        L = s.reach * long * (0.8 + 0.4 * r()),
        rise = s.rise + (shape === "round" ? 0.75 * (u - 0.35) : shape === "fan" ? 0.35 * u : 0) + jit(r, 0.12),
        d: V3 = norm([Math.cos(az), rise, Math.sin(az)]),
        mid = along(p0, d, L * 0.5, [0, 1, 0], -L * 0.07),
        end = along(p0, d, L, [0, 1, 0], s.weep ? -L * 0.05 : L * 0.12),
        lr = Math.min(r0 * 0.62, 0.05 + L * 0.045),
        lp = curve([p0, add(mid, [jit(r, L * 0.06), jit(r, L * 0.05), jit(r, L * 0.06)]), end], 5);
      pipe(wood, lp, lp.map((_, k) => lr * (1 - 0.75 * (k / (lp.length - 1)))), q > 0.6 ? 8 : 5, barkColour(bk, seed % 89, -9));
      const put = (p: V3, k: number, dd: V3) => {
        ends.push({ p, d: dd });
        if (r() < (s.bareEnds ?? 0)) return;
        const z = k * (0.8 + 0.45 * r());
        cloud(along(p, [0, 1, 0], s.puff[1] * 0.12), mul(s.puff, z));
      };
      put(end, 1, d);
      for (let f = 0; f < (s.forks ?? 2); f++) {
        const bt = 0.42 + 0.45 * r(),
          bp = lp[Math.round(bt * (lp.length - 1))],
          a2 = az + (f % 2 ? 1 : -1) * (0.5 + 0.5 * r()),
          d2 = norm([Math.cos(a2), rise + 0.12 + jit(r, 0.35), Math.sin(a2)]),
          L2 = L * (0.38 + 0.3 * r()),
          e2 = along(bp, d2, L2);
        pipe(wood, curve([bp, along(bp, d2, L2 * 0.5, [0, 1, 0], -L2 * 0.05), e2], 3), curve1([lr * 0.5, lr * 0.34, lr * 0.12], 3), 5, barkColour(bk, seed % 83, -9));
        put(e2, 0.78, d2);
      }
    }
    if (s.crown !== "flat" && !(s.bareEnds! > 0.6)) cloud(along(tr[tr.length - 1], [0, 1, 0], s.puff[1] * 0.25), s.puff);
    if (s.ivy) {
      // ivy up one side of the trunk
      const ia = r() * TAU;
      for (let i = 0; i < 1500 * s.ivy; i++) {
        const t = r() ** 1.5 * 0.7,
          j = t * (tr.length - 1),
          c = mix(tr[Math.floor(j)], tr[Math.floor(j) + 1], j % 1),
          a = ia + Math.sin(c[1] * 1.3) * 0.5 + jit(r, 0.9 * (1 - t) + 0.25),
          d: V3 = [Math.cos(a), 0, Math.sin(a)];
        leaf(fol, along(c, d, rad[Math.floor(j)] * (1.02 + 0.08 * r())), norm([d[0] * 0.4 + jit(r, 0.6), -0.7 + jit(r, 0.5), d[2] * 0.4 + jit(r, 0.6)]), norm([d[0], 0.35, d[2]]), 0.17, 0.15, ramp(LEAVES.deep, 0.25 + 0.6 * r()), 0.8);
      }
    }
  }
  clumps(fol, puffs, { ...s.leaves, per: s.leaves.per * q * q, leaf: s.leaves.leaf / Math.sqrt(Math.max(0.35, q)) }, r);
  if (s.weep)
    for (const pf of puffs) {
      const n = Math.round(34 * pf.r[0] * q);
      for (let i = 0; i < n; i++) {
        const a = r() * TAU,
          h = Math.sqrt(r()),
          p: V3 = [pf.c[0] + Math.cos(a) * pf.r[0] * h, pf.c[1] - pf.r[1] * 0.3 * (1 - h), pf.c[2] + Math.sin(a) * pf.r[2] * h],
          L = Math.min(p[1] - 0.25, s.weep * (0.45 + 0.75 * r()) * (0.6 + 0.4 * h));
        if (L > 0.3) strand(fol, p, L, norm([Math.cos(a), 0.4, Math.sin(a)]), s.leaves.cs, r, s.leaves.leaf * 1.1, s.leaves.leaf * 0.62, 0.3, [Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05]);
      }
    }
  void len, sub, pick;
  return [wood.done(), fol.done()];
}

/** Conifers in tiers: skirts of drooping sprays round a straight stem. */
export function tiered(seed: number, o: { h: number; r: number; w: number; bare?: number; tiers: number; cs: V3[]; droop?: number; gap?: number; bark?: BarkName; detail?: number; spray?: number; top?: number }): MeshData[] {
  const r = rng(seed * 104729 + 5),
    wood = new Buf("bark"),
    fol = new Buf("foliage"),
    q = o.detail ?? 1,
    bk = BARKS[o.bark ?? "dark"] as Bark,
    lean: V3 = [jit(r, 0.03) * o.h, 0, jit(r, 0.03) * o.h],
    tr = curve([[0, -0.5, 0], [lean[0] * 0.3, o.h * 0.33, lean[2] * 0.3], [lean[0] * 0.7, o.h * 0.66, lean[2] * 0.7], [lean[0], o.h, lean[2]]] as V3[], 6);
  pipe(wood, tr, tr.map((_, i) => Math.max(0.03, o.r * (1 - 0.95 * (i / (tr.length - 1))) * (1 + 0.7 * Math.exp(-(i / (tr.length - 1)) * o.h * 1.2)))), 12, barkColour(bk, seed % 79, 0));
  const y0 = o.h * (o.bare ?? 0.2);
  for (let t = 0; t < o.tiers; t++) {
    const u = (t + 0.5 * r()) / o.tiers,
      y = lerp(y0, o.h * 0.97, u ** 0.92),
      R = o.w * (1 - u) ** 0.8 * (0.85 + 0.3 * r()) + 0.22,
      n = Math.max(5, Math.round((7 + 6 * (1 - u)) * (0.7 + 0.3 * q))),
      a0 = r() * TAU,
      cx = lean[0] * (y / o.h),
      cz = lean[2] * (y / o.h);
    for (let i = 0; i < n; i++) {
      if (r() < (o.gap ?? 0.08)) continue;
      const a = a0 + (i / n) * TAU + jit(r, 0.18),
        L = R * (0.72 + 0.5 * r()),
        dr = (o.droop ?? 0.35) * (1.15 - 0.7 * u),
        d: V3 = [Math.cos(a), 0, Math.sin(a)],
        P = (s: number): V3 => [cx + d[0] * L * s, y - L * dr * (Math.sin(s * 2.1) * 0.9 - 0.32 * s * s) + 0.1 * L * s, cz + d[2] * L * s],
        m = Math.ceil((L / 0.2) * (0.4 + 0.6 * q));
      if (q > 0.6) pipe(wood, [P(0), P(0.35), P(0.75)], [0.05 + 0.012 * L, 0.035, 0.012], 4, () => mul(bk.a, 0.9));
      for (let k = 1; k <= m; k++) {
        const s = k / m,
          p = P(s),
          w = 0.34 * L * Math.sin(Math.PI * clamp(0.16 + 0.8 * s)) + 0.1;
        for (let z = 0; z < (o.spray ?? 5); z++) {
          const sd = (z % 2 ? 1 : -1) * (0.35 + 0.65 * r()),
            dir = norm([d[0] * 0.55 - d[2] * sd, -0.28 - 0.3 * r(), d[2] * 0.55 + d[0] * sd]),
            nn = norm([d[0] * 0.55 + jit(r, 0.15), 0.75, d[2] * 0.55 + jit(r, 0.15)]);
          leaf(fol, p, dir, nn, w * (0.75 + 0.5 * r()) * 1.1, 0.16 + w * 0.16, ramp(o.cs, 0.16 + 0.5 * s + 0.18 * u + jit(r, 0.16)), clamp(0.25 + 0.75 * s), 1.2);
        }
      }
    }
  }
  return [wood.done(), fol.done()];
}

/** A pine with a crooked stem and flat pads, each its own level. */
export function padPine(seed: number, o: { h: number; r: number; pads: number; w: number; cs: V3[]; lean?: V3; detail?: number }): MeshData[] {
  const r = rng(seed * 31337 + 3),
    wood = new Buf("bark"),
    fol = new Buf("foliage"),
    bk = BARKS.pine as Bark,
    q = o.detail ?? 1,
    ln = o.lean ?? [0, 0, 0],
    ph = r() * TAU,
    tr = curve([0, 1, 2, 3, 4, 5].map((i) => {
      const t = i / 5;
      return [ln[0] * t + Math.sin(t * 5.2 + ph) * o.h * 0.055, -0.5 + (o.h + 0.5) * t, ln[2] * t + Math.cos(t * 4.1 + ph) * o.h * 0.045] as V3;
    }), 6);
  pipe(wood, tr, tr.map((_, i) => o.r * (1 - 0.7 * (i / (tr.length - 1))) * (1 + 0.6 * Math.exp(-(i / (tr.length - 1)) * o.h))), 14, barkColour(bk, seed % 71, 0), { relief: (_t, a, p) => 1 + 0.08 * (vnoise(a * 12, p[1] * 1.6, seed) - 0.5) * 2 });
  const puffs: Puff[] = [];
  let az = r() * TAU;
  for (let i = 0; i < o.pads; i++) {
    const u = i / Math.max(1, o.pads - 1),
      t = lerp(0.48, 1, u ** 0.8),
      p0 = tr[Math.round(t * (tr.length - 1))];
    az += 2.4 + jit(r, 0.6);
    const L = o.w * (1.05 - 0.75 * u) * (0.75 + 0.5 * r()),
      e: V3 = [p0[0] + Math.cos(az) * L, p0[1] + 0.12 * L + 0.3, p0[2] + Math.sin(az) * L];
    if (u < 0.97) pipe(wood, curve([p0, along(mix(p0, e, 0.5), [0, 1, 0], -0.12 * L), e], 4), curve1([o.r * 0.42, o.r * 0.26, 0.05], 4), 7, barkColour(bk, seed % 67, -9));
    const w = o.w * (0.52 + 0.16 * r()) * (1.05 - 0.3 * u);
    puffs.push({ c: [e[0], e[1] + 0.25, e[2]], r: [w, w * 0.3, w * 0.86] });
    puffs.push({ c: [e[0] + jit(r, w * 0.6), e[1] + 0.25 + w * 0.2, e[2] + jit(r, w * 0.6)], r: [w * 0.6, w * 0.26, w * 0.55] });
  }
  clumps(fol, puffs, { cs: o.cs, leaf: 0.3 / Math.sqrt(q), slim: 0.22, per: 46 * q, droop: -0.4, core: 0.78, up: 0.35 }, r);
  return [wood.done(), fol.done()];
}

/** A dead tree: silver, forked, bare. */
export function bones(seed: number, o: { h: number; r: number; limbs?: number }): MeshData[] {
  const r = rng(seed * 6151 + 9),
    wood = new Buf("bark"),
    bk = BARKS.silver as Bark;
  const grow = (p: V3, d: V3, L: number, rad: number, depth: number) => {
    const ps: V3[] = [p];
    let q = p,
      dd = d;
    for (let i = 0; i < 4; i++) {
      dd = norm([dd[0] + jit(r, 0.28), dd[1] + 0.06 + jit(r, 0.12), dd[2] + jit(r, 0.28)]);
      q = along(q, dd, L / 4);
      ps.push(q);
    }
    const c = curve(ps, 3),
      e = depth ? 0.5 : 0.05;
    pipe(wood, c, c.map((_, i) => rad * lerp(1, e, i / (c.length - 1)) * (depth === 3 ? 1 + 0.9 * Math.exp(-Math.max(0, c[i][1]) * 1.4) : 1)), depth > 1 ? 14 : 6, barkColour(bk, seed % 61, 0), depth > 1 ? { relief: (_t, a, x) => 1 + 0.12 * (vnoise(a * 14, x[1] * 0.6, seed) - 0.5) * 2 } : {});
    if (!depth) return;
    const n = depth === 3 ? (o.limbs ?? 5) : 2 + Math.floor(r() * 2);
    for (let i = 0; i < n; i++) {
      const at = c[Math.round(lerp(0.45, 1, (i + r() * 0.5) / n) * (c.length - 1))],
        a = r() * TAU;
      grow(at, norm([Math.cos(a) * 0.9 + dd[0] * 0.5, 0.35 + 0.5 * r(), Math.sin(a) * 0.9 + dd[2] * 0.5]), L * (0.42 + 0.22 * r()), rad * 0.42, depth - 1);
    }
  };
  grow([0, -0.4, 0], [0, 1, 0], o.h * 0.75, o.r, 3);
  return [wood.done()];
}
