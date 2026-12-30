// Trees as meshes, grown by rule: a trunk, limbs set on it the way the species sets them, and
// foliage hung on the limbs. Two families so far: conifers that keep one stem to the tip (spruce,
// fir) and slender broadleaves (birch, alder).
//
// Parameters every tree takes:
//   age     0 to 1: sapling, pole, grown, old. Height, girth, how much of the stem is bare, and
//           how the top is shaped all follow from it. Default 0.6.
//   crowd   0 to 1: grown in the open (0: low wide crown) or in a stand (1: a long bare stem and a
//           small high crown, dead stubs below it). Default 0.3.
//   detail  0, 1 or 2: far, middle, near. The same seed gives the same tree at each. Default 1.

import type { MeshData, Model, Params } from "./types";
import { Mesh, type Limb, type V3, UP, along, at, clamp, cross, hex, lerp, limbLength, mix, mul, norm, rng, smooth, sub, tone, tube } from "./mesh";

export const num = (p: Params, k: string, d: number) => (p[k] === undefined || p[k] === "" ? d : Number(p[k]));
export const DOWN: V3 = [0, -1, 0];
/** Height for age: fast when young, slow when old. */
export const growth = (age: number) => (1 - Math.exp(-3.2 * age)) / (1 - Math.exp(-3.2));
export const jit = (c: V3, R: () => number, k: number): V3 => tone(c, 1 + (R() - 0.5) * 2 * k);
export const flat = (az: number): V3 => [Math.cos(az), 0, Math.sin(az)];

// ---------------------------------------------------------------- stems

export type Stem = { pos: (t: number) => V3; rad: (t: number) => number; wind: (t: number) => number; H: number; r0: number };

export function stem(R: () => number, H: number, r0: number, o: { lean: number; wob: number; taper: number; sway: number; leanTo?: number }): Stem {
  const lv = flat(o.leanTo ?? R() * 6.283),
    a = flat(R() * 6.283),
    b = flat(R() * 6.283),
    p1 = R() * 6.283,
    p2 = R() * 6.283;
  return {
    H,
    r0,
    pos: (t) =>
      along(
        [0, H * t, 0],
        lv,
        H * o.lean * Math.pow(Math.max(0, t), 1.6),
        a,
        H * o.wob * Math.sin(1.3 * Math.PI * t + p1) * t,
        b,
        H * o.wob * 0.5 * Math.sin(2.9 * Math.PI * t + p2) * t,
      ),
    rad: (t) => r0 * Math.pow(Math.max(0, 1 - t), o.taper) + 0.012,
    wind: (t) => o.sway * t * t,
  };
}

/** The stem as a limb for `tube`, with roots that go under the ground so nothing floats on a slope. */
export function stemLimb(s: Stem, ts: number[]): Limb {
  const flare = clamp(0.02 * s.H, 0.08, 0.6);
  const l: Limb = { p: [[0, -Math.max(0.4, flare * 1.5), 0]], r: [s.r0 * 1.75], w: [0] };
  l.p.push([0, 0, 0]);
  l.r.push(s.r0 * 1.42);
  l.w.push(0);
  const p = s.pos(flare / s.H);
  l.p.push(p);
  l.r.push(s.r0 * 1.1);
  l.w.push(0);
  for (const t of ts) {
    if (t * s.H <= flare * 1.6) continue;
    l.p.push(s.pos(t));
    l.r.push(s.rad(t));
    l.w.push(s.wind(t));
  }
  return l;
}

export function branch(
  R: () => number,
  base: V3,
  az: number,
  el0: number,
  L: number,
  o: { bend: number; tipUp: number; curl: number; r0: number; r1: number; w0: number; flex: number; segs: number; floor?: number },
): Limb {
  const l: Limb = { p: [base], r: [o.r0], w: [o.w0] };
  let p = base,
    a = az;
  for (let i = 1; i <= o.segs; i++) {
    const s = i / o.segs,
      sm = (i - 0.5) / o.segs,
      el = el0 + o.bend * sm + o.tipUp * smooth(0.5, 1, sm);
    a += o.curl / o.segs;
    p = along(p, [Math.cos(el) * Math.cos(a), Math.sin(el), Math.cos(el) * Math.sin(a)], L / o.segs);
    // a low bough comes to rest on the ground; it does not go through it
    if (o.floor !== undefined && p[1] < o.floor) p = [p[0], o.floor, p[2]];
    l.p.push(p);
    l.r.push(lerp(o.r0, o.r1, Math.pow(s, 0.8)));
    l.w.push(clamp(o.w0 + o.flex * (0.12 + 0.88 * Math.pow(s, 1.4))));
  }
  return l;
}

// ---------------------------------------------------------------- bark

export const hash = (a: number, b: number, c: number) => {
  const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return x - Math.floor(x);
};

export type BarkKind = "plates" | "smooth" | "paper" | "fissured";

/**
 * A stem's surface: its colour in plates, streaks or patches the way the species' bark breaks up,
 * lichen higher up, moss on one side of the foot, and a little relief so the light catches it.
 * In a wood seen from eye height the stems are most of the picture.
 */
export function barkLook(kind: BarkKind, seed: number, H: number, base: V3, sides: number) {
  const plateH = kind === "plates" ? 0.45 : kind === "fissured" ? 1.1 : 0.8,
    mossTo = 0.5 + 1.6 * hash(seed, 1, 2),
    mossAz = hash(seed, 3, 4) * 6.283,
    moss = hex("#5d6e32"),
    lichen = hex(kind === "paper" ? "#cfcbb8" : "#8f947a"),
    amp = { plates: 0.14, smooth: 0.05, paper: 0.03, fissured: 0.13 }[kind],
    bump = { plates: 0.07, smooth: 0.025, paper: 0.015, fissured: 0.08 }[kind];
  const cell = (k: number, y: number) => {
    const row = Math.floor(y / plateH + hash(seed, k, 9) * 5);
    return hash(seed + row, k, 17);
  };
  return {
    colour: (c: V3, k: number, p: V3): V3 => {
      const h = cell(k, p[1]),
        streak = kind === "fissured" ? (k % 2 ? -0.1 : 0.06) : 0;
      let out = tone(c, 1 + (h - 0.5) * 2 * amp + streak);
      if (p[1] > 1.2 && hash(seed + 7, k, Math.floor(p[1] / 0.6)) < (kind === "smooth" ? 0.22 : 0.1)) out = mix(out, lichen, 0.45);
      const a = (k / sides) * 6.283,
        facing = 0.5 + 0.5 * Math.cos(a - mossAz),
        m = (1 - smooth(mossTo * 0.3, mossTo * (0.6 + 0.8 * facing), p[1])) * (0.35 + 0.65 * facing);
      if (m > 0) out = mix(out, moss, clamp(m) * 0.75);
      return out;
    },
    relief: (_i: number, k: number, p: V3) => 1 + (cell(k, p[1]) - 0.5) * 2 * bump * smooth(0.02, 0.3, p[1]) * smooth(H * 0.95, H * 0.5, p[1]),
  };
}

/** Where the stem's rings go: close together in the part seen from the ground, wider above. */
export function stemRings(H: number, detail: number, upTo: number): number[] {
  if (detail < 2) return Array.from({ length: [5, 9][detail] }, (_, i) => Math.pow((i + 1) / [5, 9][detail], 1.1));
  const ts: number[] = [];
  let y = 0.5;
  while (y < H) {
    ts.push(y / H);
    y += y < Math.max(6, upTo * H) ? 0.5 : Math.max(0.9, H * 0.05);
  }
  ts.push(1);
  return ts;
}

// ---------------------------------------------------------------- conifer foliage

type Greens = { inner: V3; mid: V3; tip: V3 };
const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

/**
 * A conifer bough: the limb's needles as a flat spray, widest a third of the way out and running
 * to a point, with side shoots that hang (spruce) or lie level (fir). `blades` is the number of
 * side shoots a side; with 0 the spray is one folded sheet, for far trees.
 */
function spray(
  m: Mesh,
  R: () => number,
  l: Limb,
  s0: number,
  o: { half: number; blades: number; droop: number; c: Greens; axis: V3; open: number },
) {
  const L = limbLength(l);
  const fr = (s: number) => {
    const q = at(l, s),
      S = norm(cross(q.t, UP)),
      U = cross(S, q.t);
    return { ...q, S, U };
  };
  const wid = (u: number) => o.half * L * (u < 0.3 ? 0.55 + 0.45 * (u / 0.3) : Math.max(0.1, 1 - Math.pow((u - 0.3) / 0.7, 1.7)));
  // light falls on a bough from above and from outside the tree: the normal says so, so that a
  // tree shades as one form and not as a hundred facets
  const nrm = (p: V3, face: V3): V3 => {
    const out = norm([p[0] - o.axis[0], 0, p[2] - o.axis[2]]);
    return norm(along(mul(UP, 0.55), out, 0.6, face[1] < 0 ? mul(face, -1) : face, 0.35));
  };
  const colAt = (u: number) => (u < 0.5 ? mix(o.c.inner, o.c.mid, u / 0.5) : mix(o.c.mid, o.c.tip, (u - 0.5) / 0.5));
  const opn = (u: number) => o.open * lerp(0.45, 1, u);

  if (o.blades <= 0) {
    const us = [0, 0.3, 0.7];
    let prev: number[] | null = null,
      prevP: [V3, V3] | null = null;
    for (const u of us) {
      const f = fr(s0 + (1 - s0) * u),
        w = wid(u),
        c = jit(colAt(u * 0.8), R, 0.06),
        ce = jit(colAt(Math.min(1, u * 0.8 + 0.35)), R, 0.06),
        drop = w * Math.tan(Math.min(1.2, o.droop * 0.8 + 0.25));
      const lp = along(f.p, f.S, -w, UP, -drop),
        rp = along(f.p, f.S, w, UP, -drop),
        mp = along(f.p, f.U, 0.02 * L);
      const row = [m.v(lp, ce, nrm(lp, along(UP, f.S, -0.6)), f.w + 0.1, opn(u)), m.v(mp, c, nrm(mp, UP), f.w, opn(u)), m.v(rp, ce, nrm(rp, along(UP, f.S, 0.6)), f.w + 0.1, opn(u))];
      if (prev && prevP) {
        m.quad(prev[0], prev[1], row[1], row[0]);
        m.quad(prev[1], prev[2], row[2], row[1]);
        // a tooth on each edge, so the outline is a bough's and not a leaf's
        for (const sd of [0, 1]) {
          const a = prevP[sd],
            b = sd ? rp : lp,
            ap = along(lerp3(a, b, 0.5), f.S, (sd ? 1 : -1) * w * 0.5, UP, -drop * 0.7 - 0.05 * L, f.t, -0.04 * L);
          m.tri(prev[sd * 2], row[sd * 2], m.v(ap, ce, nrm(ap, along(UP, f.S, sd ? 0.6 : -0.6)), clamp(f.w + 0.15), opn(u)));
        }
      }
      prev = row;
      prevP = [lp, rp];
    }
    const e = fr(1),
      tp = along(e.p, e.t, 0.05 * L),
      ti = m.v(tp, jit(o.c.tip, R, 0.06), nrm(tp, UP), clamp(e.w + 0.1), o.open);
    m.tri(prev![0], prev![1], ti);
    m.tri(prev![1], prev![2], ti);
    return;
  }

  // the ridge: a narrow roof along the limb
  const nb = o.blades;
  let prev: number[] | null = null;
  for (let i = 0; i <= nb; i++) {
    const u = i / nb,
      f = fr(s0 + (1 - s0) * u),
      rw = Math.max(0.03, 0.22 * wid(u)),
      c = jit(colAt(u * 0.7), R, 0.05);
    const lp = along(f.p, f.S, -rw, UP, -rw * 0.45),
      rp = along(f.p, f.S, rw, UP, -rw * 0.45),
      mp = along(f.p, f.U, 0.012 * L);
    const row = [m.v(lp, c, nrm(lp, along(UP, f.S, -0.5)), f.w, opn(u) * 0.9), m.v(mp, c, nrm(mp, UP), f.w, opn(u)), m.v(rp, c, nrm(rp, along(UP, f.S, 0.5)), f.w, opn(u) * 0.9)];
    if (prev) {
      m.quad(prev[0], prev[1], row[1], row[0]);
      m.quad(prev[1], prev[2], row[2], row[1]);
    }
    prev = row;
  }
  // side shoots, each a tapering blade with its twigs: the twigs hang in a spruce and lie level,
  // to both sides, in a fir. Near the camera a bough has to read as needles, not as paper leaves.
  const ns = clamp(Math.round((L * (1 - s0)) / 0.27), 4, 11);
  for (let i = 0; i < ns; i++)
    for (const sd of [-1, 1]) {
      const u = clamp((i + 0.2 + 0.6 * R()) / ns),
        f = fr(s0 + (1 - s0) * u),
        ell = wid(u) * (0.8 + 0.4 * R()),
        dr = o.droop * (0.3 + 0.3 * R()),
        tip = along(f.p, f.t, 0.55 * ell, f.S, sd * ell * Math.cos(dr), UP, -ell * Math.sin(dr)),
        ax = sub(tip, f.p),
        axn = norm(ax),
        perp = norm(cross(axn, f.U)),
        bw = 0.05 * ell + 0.02,
        cb = jit(colAt(u * 0.5), R, 0.06),
        cm = jit(colAt(0.45 + u * 0.3), R, 0.07);
      const b1 = m.v(along(f.p, f.t, -bw), cb, nrm(f.p, f.U), f.w, opn(u) * 0.8),
        b2 = m.v(along(f.p, f.t, bw), cb, nrm(f.p, f.U), f.w, opn(u) * 0.8),
        tt = m.v(tip, jit(o.c.tip, R, 0.07), nrm(tip, f.U), clamp(f.w + 0.15), o.open);
      m.tri(b1, b2, tt);
      const K = clamp(Math.round(ell / 0.19), 2, 4);
      for (let k = 0; k < K; k++) {
        const v = (k + 0.3 + 0.4 * R()) / K,
          q = along(f.p, ax, v),
          hw = (0.34 / K) * ell,
          d2 = Math.min(1.45, o.droop * (0.9 + 0.5 * R()) + 0.05),
          len = ell * (0.3 + 0.3 * R()) * (1 - 0.45 * v) + 0.04,
          apex = along(q, perp, (k % 2 ? 1 : -1) * len * Math.cos(d2), UP, -len * Math.sin(d2), axn, 0.3 * len),
          fa = norm(cross(axn, sub(apex, q))),
          w = clamp(f.w + 0.08 + 0.07 * v);
        m.tri(m.v(along(q, axn, -hw), cm, nrm(q, fa), w, opn(u)), m.v(along(q, axn, hw), cm, nrm(q, fa), w, opn(u)), m.v(apex, jit(mix(o.c.mid, o.c.tip, 0.7), R, 0.08), nrm(apex, fa), clamp(w + 0.1), o.open));
      }
    }
  // the end shoot
  {
    const f = fr(0.88),
      e = fr(1),
      w = Math.max(0.05, 0.6 * wid(0.85)),
      tip = along(e.p, e.t, 0.07 * L);
    const b = m.v(f.p, jit(o.c.mid, R, 0.05), nrm(f.p, UP), f.w, o.open),
      a = m.v(along(e.p, e.S, -w, UP, -w * 0.3), jit(o.c.tip, R, 0.06), nrm(e.p, along(UP, e.S, -0.5)), e.w, o.open),
      c = m.v(along(e.p, e.S, w, UP, -w * 0.3), jit(o.c.tip, R, 0.06), nrm(e.p, along(UP, e.S, 0.5)), e.w, o.open),
      t = m.v(tip, jit(o.c.tip, R, 0.06), nrm(tip, UP), clamp(e.w + 0.1), o.open);
    m.quad(b, a, t, c);
  }
}

type Conifer = {
  height: number; // metres, full grown
  girth: [number, number]; // stem radius over height: young, old
  clear: [number, number]; // share of the stem that is bare: open grown, in a stand
  reach: [number, number]; // longest bough over height: open grown, in a stand
  shape: (u: number, age: number) => number; // bough length up the crown (u: 0 base, 1 top)
  el: [number, number]; // how a bough leaves the stem, radians above level: lowest, highest
  bend: number; // sag along the bough
  tipUp: number; // the upturned end
  half: number; // spray half-width over bough length
  droop: number; // how the side shoots hang, radians
  leaf: string;
  fresh: string; // new growth at the tips
  autumn?: [string, string]; // a larch turns: needles, tips
  skirt?: number; // 0: no skirt of old needles under the tiers (a larch is light all through)
  bark: [string, string]; // young, old
  lean: number;
  tiers: number; // how close the tiers stand: 1 is a spruce's
  barkKind: BarkKind;
};

function conifer(seed: number, P: Params, S: Conifer): MeshData[] {
  const R = rng(seed),
    Rf = rng(seed * 7919 + 13),
    Rc = rng(seed * 104729 + 71);
  const age = clamp(num(P, "age", 0.6), 0.02, 1),
    crowd = clamp(num(P, "crowd", 0.3)),
    detail = clamp(Math.round(num(P, "detail", 1)), 0, 2);
  // The tree's character, by seed unless the scene says: what has happened to its top, how full
  // its crown is, how wide, how its boughs hang, whether it leans. One species in a stand is not
  // one tree copied: this is where the difference comes from.
  const cTop = Rc(),
    cVig = Rc(),
    cWide = Rc(),
    cLean = Rc(),
    cHang = Rc(),
    cAt = Rc(),
    old = smooth(0.25, 0.7, age);
  const topKind = typeof P.top === "string" ? P.top : cTop < 0.1 * old ? "broken" : cTop < 0.2 * old ? "dead" : cTop < 0.32 * old ? "fork" : "whole",
    vigour = clamp(num(P, "vigour", 1 - 0.6 * Math.pow(cVig, 2.2) * (0.35 + 0.65 * crowd)), 0.3, 1),
    wide = lerp(0.8, 1.22, cWide),
    hang = (cHang - 0.5) * 0.3;
  const H = S.height * growth(age) * (0.9 + 0.2 * R()),
    r0 = H * lerp(S.girth[0], S.girth[1], age) * (0.9 + 0.2 * R());
  const st = stem(R, H, r0, { lean: S.lean * (0.3 + R()) + (cLean > 0.85 ? 0.03 + 0.3 * (cLean - 0.85) : 0), wob: 0.004 + 0.006 * R(), taper: 1.05, sway: 0.16 });
  const bark = new Mesh("bark"),
    fol = new Mesh("foliage");
  const [leaf0, fresh0] = leafOf(P, Rc, [S.leaf, S.fresh], S.autumn),
    leaf = jit(leaf0, Rc, 0.05),
    greens: Greens = { inner: tone(leaf, 0.74), mid: leaf, tip: mix(leaf, fresh0, 0.55) };
  const barkC = mix(hex(S.bark[0]), hex(S.bark[1]), smooth(0.2, 0.9, age)),
    deadC = mix(barkC, hex("#8f8a7e"), 0.55);

  const clear = clamp(lerp(S.clear[0], S.clear[1], crowd) * (0.45 + 0.55 * smooth(0.05, 0.6, age)) + (R() - 0.5) * 0.06, 0.02, 0.8),
    reach = lerp(S.reach[0], S.reach[1], crowd) * (0.9 + 0.2 * R()) * lerp(1.3, 1, smooth(0, 0.5, age)) * wide,
    tiers = Math.round(lerp(10, 30, age) * S.tiers),
    az0 = R() * 6.283,
    asym = 0.08 + 0.2 * R() + 0.1 * crowd;
  const Rb = rng(seed + 5);
  // where the stem ends (a snapped top), and where its living part ends (a dead top)
  const tEnd = topKind === "broken" ? 0.6 + 0.24 * cAt : 1,
    tLive = topKind === "dead" ? 0.7 + 0.18 * cAt : tEnd,
    tFork = 0.5 + 0.25 * cAt;

  // the stem
  {
    const sides = [5, 7, 12][detail],
      look = barkLook(S.barkKind, seed, H, [0, 0, 0], sides),
      ts = stemRings(H, detail, clear + 0.1).filter((t) => t < tEnd - 0.01);
    if (tEnd < 1) ts.push(tEnd);
    const sl = stemLimb(st, ts),
      yDead = tLive < tEnd ? tLive * H : Infinity,
      wood = hex("#b89a72");
    tube(
      bark,
      sl,
      sides,
      (_i, k, p) => {
        const c = look.colour(mix(tone(barkC, 0.82), barkC, smooth(0, 0.12 * H, p[1])), k, p);
        return p[1] > yDead ? mix(c, jit(deadC, Rb, 0.08), smooth(yDead, yDead + 0.05 * H, p[1])) : c;
      },
      {
        lobes: (i) => (i <= 1 ? 0.2 : i === 2 ? 0.06 : 0),
        open: 0.8,
        relief: detail === 2 ? look.relief : undefined,
        capColour: tEnd < 1 ? tone(wood, 0.7) : undefined,
        capRim: tEnd < 1 ? wood : undefined,
      },
    );
    if (tEnd < 1) {
      // the break: splinters standing on the snapped end
      const c = st.pos(tEnd),
        rr = st.rad(tEnd),
        n = detail === 0 ? 1 : 4;
      for (let i = 0; i < n; i++) {
        const a = Rb() * 6.283,
          q = along(c, flat(a), rr * 0.6),
          hh = rr * (1.5 + 3.5 * Rb());
        tube(bark, { p: [along(q, UP, -rr * 0.3), along(q, UP, hh * 0.5), along(q, UP, hh)], r: [rr * 0.35, rr * 0.22, 0.004], w: [st.wind(tEnd), st.wind(tEnd), st.wind(tEnd)] }, 3, (ii) => (ii === 2 ? wood : tone(wood, 0.8)), { open: 1 });
      }
    }
  }

  // near: every bough with its side shoots and their twigs. Middle: every bough as one toothed
  // sheet, so the outline keeps its tiers. Far: every third tier, wide.
  const tStep = [3, 1, 1][detail],
    blades = [0, 0, 6][detail],
    half = S.half * [1.6, 1.05, 1][detail];

  /** A crown on a stem (the tree's, or a second leader's): tiers of boughs from t0 to t1. */
  const crownOn = (s: Stem, t0: number, t1: number, n: number, Lref: number, uMax: number, salt: number) => {
    for (let j = 0; j < n; j++) {
      const nbr = 5 + Math.floor(R() * 3),
        tierAz = R() * 6.283,
        keepTier = (n - 1 - j) % tStep === 0,
        tierU = clamp((j + 0.35) / n),
        tierT = t0 + (t1 * 0.965 - t0) * (1 - Math.pow(1 - tierU, 1.22));
      const rim: { az: number; p: V3; L: number; w: number }[] = [];
      for (let k = 0; k < nbr; k++) {
        const u = clamp((j + 0.7 * R()) / n),
          t = t0 + (t1 * 0.965 - t0) * (1 - Math.pow(1 - u, 1.22)),
          az = tierAz + (k / nbr) * 6.283 + (R() - 0.5) * 0.5,
          side = 1 + asym * Math.cos(az - az0),
          L = Math.max(Math.min(0.25, 0.1 + 0.02 * H), Lref * S.shape(u * uMax, age) * (0.8 + 0.4 * R()) * side),
          el = lerp(S.el[0], S.el[1], Math.pow(u * uMax, 0.8)) + (R() - 0.5) * 0.16 + hang * (1 - u),
          gap = R() < 0.03 + 0.07 * age + 0.5 * (1 - vigour),
          curl = (R() - 0.5) * 0.5;
        const base = s.pos(t),
          lb = branch(R, base, az, el, L, {
            bend: S.bend * (1 - 0.6 * u),
            tipUp: S.tipUp * (1 - 0.7 * u),
            curl,
            r0: Math.min(s.rad(t) * 0.5, 0.012 + L * 0.02),
            r1: 0.006,
            w0: s.wind(t),
            flex: 0.75,
            segs: detail === 0 ? 3 : 5,
            floor: Math.min(0.35, 0.04 * H),
          });
        if (!keepTier) continue;
        // the skirt is narrow low in the crown, where it is seen from below and where a wide one
        // would shut out the sun
        const q = at(lb, lerp(0.34, 0.66, smooth(0.1, 0.6, tierU)));
        if (!gap) rim.push({ az, p: q.p, L, w: q.w });
        if (gap || (detail === 0 && k % 2 === 1)) continue;
        if (detail > 0) tube(bark, lb, detail === 2 ? 4 : 3, () => jit(tone(barkC, 0.85), Rb, 0.1), { open: 0.5 });
        spray(fol, Rf, lb, 0.14, { half, blades, droop: S.droop * (1 - 0.5 * u), c: greens, axis: base, open: lerp(0.7, 1, u) });
      }
      // under the boughs of a tier, the older needles nearer the stem: a ragged skirt that closes
      // the crown, so the stem is seen in glimpses and not as a pole with fins. A thin crown has
      // fewer of them.
      if ((S.skirt ?? 1) > 0 && rim.length >= 3 && hash(seed + salt, j, 5) < (vigour - 0.35) / 0.45 && !(detail === 2 && j < 2)) {
        rim.sort((a, b) => a.az - b.az);
        const c = s.pos(tierT + 0.012),
          hub = fol.v(c, greens.inner, UP, s.wind(tierT), 0.3),
          deep = S.droop * 0.25 + (tStep - 1) * 0.3,
          ring: number[] = [];
        for (let k = 0; k < rim.length; k++) {
          const a = rim[k],
            b = rim[(k + 1) % rim.length],
            out = norm([a.p[0] - c[0], 0, a.p[2] - c[2]]),
            pa = along(a.p, UP, -a.L * (0.06 + deep * 0.5)),
            azm = a.az + (((b.az - a.az + 6.283) % 6.283) || 6.283) / 2,
            rm = 0.36 * (a.L + b.L) * 0.5,
            pm = along([c[0], Math.min(a.p[1], b.p[1]) - rm * (0.35 + deep), c[2]], flat(azm), rm);
          ring.push(fol.v(pa, jit(mix(greens.inner, greens.mid, 0.45), Rf, 0.06), norm(along(mul(UP, 0.55), out, 0.6)), a.w, 0.55));
          ring.push(fol.v(pm, jit(greens.inner, Rf, 0.06), norm(along(mul(UP, 0.4), flat(azm), 0.6)), a.w * 0.6, 0.4));
        }
        for (let k = 0; k < ring.length; k++) fol.tri(hub, ring[k], ring[(k + 1) % ring.length]);
        // its edge is ragged, in hanging points, so that close by it is foliage and not a sheet
        if (detail > 0)
          for (let k = 0; k < rim.length; k++) {
            const a = rim[k],
              b = rim[(k + 1) % rim.length],
              azm = a.az + (((b.az - a.az + 6.283) % 6.283) || 6.283) / 2,
              rm = 0.36 * (a.L + b.L) * 0.5;
            for (const [i0, i1, az] of [[2 * k, 2 * k + 1, lerp(a.az, azm, 0.5)], [2 * k + 1, (2 * k + 2) % ring.length, azm + (azm - a.az) * 0.5]] as [number, number, number][]) {
              const p0 = [fol.pos[ring[i0] * 3], fol.pos[ring[i0] * 3 + 1], fol.pos[ring[i0] * 3 + 2]] as V3,
                p1 = [fol.pos[ring[i1] * 3], fol.pos[ring[i1] * 3 + 1], fol.pos[ring[i1] * 3 + 2]] as V3,
                ap = along(lerp3(p0, p1, 0.5), flat(az), rm * (0.3 + 0.3 * Rf()), UP, -rm * (0.25 + 0.35 * Rf()) * (0.4 + S.droop));
              fol.tri(ring[i0], ring[i1], fol.v(ap, jit(greens.mid, Rf, 0.07), norm(along(mul(UP, 0.5), flat(az), 0.6)), clamp(a.w + 0.1), 0.6));
            }
          }
      }
    }
  };

  /** The growing tip of a stem: the leader in needles over a ring of short shoots that reach up. */
  const tipOn = (s: Stem) => {
    const r = clamp(0.0035 * H, 0.012, 0.045),
      lead: Limb = { p: [s.pos(0.95), s.pos(0.98), along(s.pos(1), UP, 0.008 * H)], r: [r, r * 0.7, 0.004], w: [s.wind(0.95), s.wind(0.98), clamp(s.wind(1) + 0.05)] };
    tube(fol, lead, 4, () => jit(greens.mid, Rf, 0.06), { open: 1 });
    const n = detail === 0 ? 3 : 5;
    for (let k = 0; k < n; k++) {
      const az = (k / n) * 6.283 + R() * 0.8,
        t = 0.962 + 0.014 * R(),
        base = s.pos(t),
        lb = branch(R, base, az, 0.7 + 0.3 * R(), clamp(0.02 * H, 0.14, 0.42) * (0.7 + 0.6 * R()), { bend: -0.1, tipUp: 0.25, curl: 0, r0: 0.008, r1: 0.004, w0: s.wind(t), flex: 0.6, segs: 3 });
      spray(fol, Rf, lb, 0.05, { half: 0.3, blades: 0, droop: 0.2, c: greens, axis: base, open: 1 });
    }
  };

  /** A second leader: a bough that turned up and became a stem of its own. */
  const leaderFrom = (t0: number, az: number, len: number, out: number): Stem => {
    const b = st.pos(t0),
      d = flat(az),
      rb = st.rad(t0) * 0.6;
    return {
      H: len,
      r0: rb,
      pos: (t) => along(b, d, out * len * (1 - Math.exp(-4 * t)), UP, len * t),
      rad: (t) => rb * Math.pow(Math.max(0, 1 - t), 1.05) + 0.008,
      wind: (t) => clamp(st.wind(t0) + 0.3 * t * t),
    };
  };
  const leaderStem = (s: Stem) => {
    const n = detail === 0 ? 4 : 8,
      l: Limb = { p: [], r: [], w: [] };
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * 0.96;
      l.p.push(s.pos(t));
      l.r.push(s.rad(t));
      l.w.push(s.wind(t));
    }
    tube(bark, l, detail === 2 ? 6 : 4, () => jit(tone(barkC, 0.9), Rb, 0.08), { open: 0.6 });
  };

  const Lref = H * reach;
  crownOn(st, clear, tLive, tiers, Lref, topKind === "broken" ? 0.78 : topKind === "dead" ? 0.88 : 1, 0);
  if (topKind === "whole" || topKind === "fork") tipOn(st);
  if (topKind === "fork") {
    const s2 = leaderFrom(tFork, R() * 6.283, (1 - tFork) * H * (0.7 + 0.25 * R()), 0.16 + 0.12 * R());
    leaderStem(s2);
    crownOn(s2, 0.1, 1, Math.max(3, Math.round(tiers * (1 - tFork) * 0.8)), Lref * (1 - tFork) * 1.05, 1, 1);
    tipOn(s2);
  }
  if (topKind === "broken") {
    // a bough under the break has turned up to take the leader's place
    const s2 = leaderFrom(tEnd - 0.04, R() * 6.283, H * (0.07 + 0.07 * R()), 0.22);
    leaderStem(s2);
    crownOn(s2, 0.1, 1, Math.max(4, Math.round(tiers * 0.2)), Lref * 0.34, 1, 2);
    tipOn(s2);
  }
  if (topKind === "dead" && detail > 0) {
    // the dead top keeps the stubs of its boughs
    const n = Math.round((1 - tLive) * H * 1.1) + 3;
    for (let i = 0; i < n; i++) {
      const t = lerp(tLive, 0.97, R()),
        base = st.pos(t),
        L = Lref * S.shape(0.85, age) * (0.4 + 1.2 * R()) * (1.2 - t),
        lb = branch(R, base, R() * 6.283, 0.1 + (R() - 0.5) * 0.5, Math.max(0.2, L), { bend: -0.2 * R(), tipUp: 0, curl: (R() - 0.5) * 0.6, r0: Math.min(st.rad(t) * 0.4, 0.03), r1: 0.006, w0: st.wind(t), flex: 0.1, segs: 3 });
      tube(bark, lb, 3, () => jit(deadC, Rb, 0.1), { open: 1 });
    }
  }

  // below the crown, a tree in a stand keeps the boughs it has shaded out: bare, grey, longer
  // toward the crown, short stubs low down
  if (detail > 0 && clear > 0.12 && age > 0.15) {
    const n = Math.min(40, Math.round((clear - 0.06) * H * 1.7 * (0.4 + crowd)));
    for (let i = 0; i < n; i++) {
      const f = Math.pow(R(), 0.6),
        t = lerp(0.06, clear, f),
        base = st.pos(t),
        L = Math.max(0.25, Lref * S.shape(0, age) * lerp(0.06, 0.7, Math.pow(f, 2)) * (0.5 + 0.8 * R())),
        az = R() * 6.283,
        lb = branch(R, base, az, S.el[0] * 0.7 * f + (R() - 0.5) * 0.4, L, { bend: S.bend * 0.8 * R(), tipUp: 0, curl: (R() - 0.5) * 0.6, r0: Math.min(st.rad(t) * 0.3, 0.018 + L * 0.014), r1: 0.008, w0: st.wind(t), flex: 0.08, segs: 4, floor: 0.3 });
      tube(bark, lb, 3, () => jit(deadC, Rb, 0.12), { open: 0.7 });
      const twigs = L > 1 ? 2 + Math.floor(R() * 3) : 0;
      for (let k = 0; k < twigs; k++) {
        const q = at(lb, 0.35 + 0.6 * R()),
          tw = branch(R, q.p, az + (R() < 0.5 ? -1 : 1) * (0.7 + 0.5 * R()), -0.5 * R(), L * (0.15 + 0.2 * R()), { bend: -0.3, tipUp: 0, curl: 0, r0: 0.008, r1: 0.003, w0: q.w, flex: 0.05, segs: 2, floor: 0.3 });
        if (detail === 2) tube(bark, tw, 3, () => jit(deadC, Rb, 0.12), { open: 0.8 });
      }
    }
  }
  return [bark.done(detail === 2), fol.done()];
}

// ---------------------------------------------------------------- broadleaf foliage

export type Leafage = { top: V3; mid: V3; under: V3; pale: V3 };

/**
 * A pad of leaves: a low dome, wider than deep, ragged at the rim, its edge hanging. The mass of a
 * broadleaf crown is these, set along the limbs with air between them.
 */
export function pad(
  m: Mesh,
  R: () => number,
  c: V3,
  fwd: V3,
  a: number,
  b: number,
  h: number,
  o: { droop: number; col: Leafage; crown: V3; wind: number; open: number; leaves: number; leaf: number; hang: number; sides?: number },
) {
  const F = norm([fwd[0], fwd[1] * 0.5, fwd[2]]),
    S = norm(cross(UP, F)),
    U = norm(cross(F, S));
  const n = o.sides ?? 7,
    core = along(c, U, -h * 0.8);
  const nrm = (p: V3): V3 => norm(along(mul(norm(sub(p, core)), 0.6), norm(sub(p, o.crown)), 0.4, UP, 0.15));
  const top = along(c, U, h * (0.85 + 0.3 * R()), F, (R() - 0.5) * a * 0.3);
  const iTop = m.v(top, jit(o.col.top, R, 0.06), nrm(top), o.wind, o.open);
  const r1: number[] = [],
    r2: number[] = [];
  const ph = R() * 6.283;
  for (let k = 0; k < n; k++) {
    const th = ph + (k / n) * 6.283,
      q = 0.55 * (0.8 + 0.4 * R()),
      p = along(c, F, a * q * Math.cos(th), S, b * q * Math.sin(th), U, h * 0.62 * (0.75 + 0.5 * R()));
    r1.push(m.v(p, jit(mix(o.col.top, o.col.mid, 0.5), R, 0.07), nrm(p), o.wind, o.open));
  }
  for (let k = 0; k < n; k++) {
    const th = ph + ((k + 0.5) / n) * 6.283,
      q = 0.75 + 0.5 * R(),
      p = along(c, F, a * q * Math.cos(th), S, b * q * Math.sin(th), UP, -o.droop * h * (0.3 + 1.0 * R()));
    r2.push(m.v(p, jit(o.col.mid, R, 0.08), nrm(p), clamp(o.wind + 0.08), o.open));
  }
  const bot = along(c, U, -h * 0.3),
    iBot = m.v(bot, o.col.under, [0, -1, 0], o.wind, o.open * 0.5);
  for (let k = 0; k < n; k++) {
    const k1 = (k + 1) % n;
    m.tri(iTop, r1[k], r1[k1]);
    m.tri(r1[k], r2[k], r1[k1]);
    m.tri(r1[k1], r2[k], r2[k1]);
    m.tri(r2[k], iBot, r2[k1]);
  }
  // leaves standing proud of the pad: what makes its edge a leafy one
  for (let i = 0; i < o.leaves; i++) {
    const th = R() * 6.283,
      q = 0.3 + 0.85 * Math.sqrt(R()),
      rim = q > 0.95,
      p = along(c, F, a * q * Math.cos(th), S, b * q * Math.sin(th), U, h * Math.max(0, 1 - q * q) * 0.9 + 0.03 - (rim ? o.droop * h * R() : 0));
    leafAt(m, R, p, nrm(p), o.leaf * (0.75 + 0.5 * R()), o.hang, o.col, clamp(o.wind + 0.12), o.open);
  }
}

/**
 * A tuft of leaves with air in it: small leaves over the shell of a low dome, lighter on top and
 * darker under, and no sheet behind them. Near the camera a crown is made of these, so that it
 * reads as leaves and the sky shows through.
 */
export function tuft(m: Mesh, R: () => number, c: V3, fwd: V3, a: number, b: number, h: number, o: { n: number; leaf: number; hang: number; droop: number; col: Leafage; crown: V3; wind: number; open: number; slim?: number }) {
  const F = norm([fwd[0], fwd[1] * 0.5, fwd[2]]),
    S = norm(cross(UP, F)),
    U = norm(cross(F, S)),
    core = along(c, U, -h * 0.8);
  for (let i = 0; i < o.n; i++) {
    const th = R() * 6.283,
      z = R() * 1.6 - 0.6,
      rr = Math.sqrt(Math.max(0.05, 1 - z * z)),
      q = 0.5 + 0.5 * Math.sqrt(R()),
      p = along(along(c, F, a * q * rr * Math.cos(th), S, b * q * rr * Math.sin(th), U, h * q * (z < 0 ? z * 0.6 : z)), UP, z < 0.15 ? -o.droop * h * R() * 0.6 : 0),
      n = norm(along(mul(norm(sub(p, core)), 0.6), norm(sub(p, o.crown)), 0.4, UP, 0.15)),
      up = clamp(0.5 + 0.5 * z);
    leafAt(m, R, p, n, o.leaf * (0.75 + 0.5 * R()), o.hang, o.col, clamp(o.wind + 0.1), o.open * lerp(0.6, 1, up), clamp(up + (R() - 0.5) * 0.4), o.slim ?? 1);
  }
}

/** One leaf (a spray of leaves, at this size): a four-cornered blade. `hang` 0 lies on the surface, 1 hangs point down. */
/**
 * The leaf colour for the season. `leaf` "#rrggbb" wins; `season` "autumn" (or 0 to 1) turns the
 * tree toward its autumn colours, each tree by its own amount, as they do.
 */
export function leafOf(P: Params, Rc: () => number, summer: [string, string], autumn?: [string, string]): [V3, V3] {
  if (typeof P.leaf === "string" && P.leaf.startsWith("#")) {
    const c = hex(P.leaf);
    return [c, mix(c, hex("#fff2b8"), 0.35)];
  }
  const s = P.season === "autumn" ? 1 : typeof P.season === "number" ? clamp(P.season) : 0;
  if (!s || !autumn) return [hex(summer[0]), hex(summer[1])];
  const a = clamp(s * (0.62 + 0.6 * Rc()));
  return [mix(hex(summer[0]), hex(autumn[0]), a), mix(hex(summer[1]), hex(autumn[1]), a)];
}
export function leafAt(m: Mesh, R: () => number, p: V3, n: V3, size: number, hang: number, col: Leafage, wind: number, open: number, shade?: number, slim = 1) {
  const rnd = norm([R() - 0.5, R() - 0.5, R() - 0.5]);
  const lie = norm(cross(n, rnd)),
    e1 = norm(along(mul(lie, 1 - hang), DOWN, hang, rnd, 0.25)),
    e2 = norm(cross(e1, norm(along(n, rnd, 0.5))));
  const c = R() < 0.1 ? col.pale : jit(shade === undefined ? mix(col.mid, col.top, R()) : shade < 0.5 ? mix(col.under, col.mid, shade / 0.5) : mix(col.mid, col.top, (shade - 0.5) / 0.5), R, 0.08),
    ct = tone(c, 1.06);
  const a = m.v(along(p, e1, -size * 0.45), c, n, wind, open),
    b = m.v(along(p, e2, size * 0.3 * slim), c, n, wind, open),
    d = m.v(along(p, e1, size * 0.55), ct, n, clamp(wind + 0.05), open),
    e = m.v(along(p, e2, -size * 0.3 * slim), c, n, wind, open);
  m.quad(a, b, d, e);
}

/** A hanging twig with its leaves, as a birch's outer crown is made of. */
export function strand(
  fol: Mesh,
  bark: Mesh | null,
  R: () => number,
  start: V3,
  out: V3,
  L: number,
  w0: number,
  o: { col: Leafage; crown: V3; twig: V3; leaf: number; gap: number; open: number; fall: number },
) {
  const l: Limb = { p: [start], r: [0.013], w: [w0] };
  let d = norm(along(mul(out, 0.8), UP, 0.3)),
    p = start;
  const n = 4;
  for (let i = 1; i <= n; i++) {
    d = norm(mix(d, DOWN, o.fall));
    p = along(p, d, L / n);
    if (p[1] < 1.0) p = [p[0], 1.0 + 0.2 * R(), p[2]];
    l.p.push(p);
    l.r.push(lerp(0.013, 0.004, i / n));
    l.w.push(clamp(w0 + (1 - w0) * (0.35 + 0.65 * (i / n))));
  }
  if (bark) tube(bark, { p: [l.p[0], l.p[2], l.p[4]], r: [l.r[0], l.r[2], l.r[4]], w: [l.w[0], l.w[2], l.w[4]] }, 3, () => o.twig, { open: 0.8 });
  const count = Math.max(2, Math.round(L / o.gap));
  for (let i = 0; i < count; i++) {
    const s = (i + 0.3 + 0.6 * R()) / count,
      q = at(l, s),
      pp = along(q.p, [R() - 0.5, (R() - 0.5) * 0.5, R() - 0.5], o.leaf * 0.5),
      nn = norm(along(mul(norm(sub(pp, o.crown)), 0.75), UP, 0.35));
    leafAt(fol, R, pp, nn, o.leaf * (0.8 + 0.4 * R()), 0.75, o.col, q.w, o.open);
  }
}

type Broadleaf = {
  kind: "birch" | "alder";
  height: number;
  girth: [number, number];
  clear: [number, number];
  reach: [number, number];
  limbs: [number, number]; // how many: young, old
  shape: (u: number, age: number) => number;
  el: [number, number];
  bend: [number, number]; // young, old (negative: arching over)
  leaf: string;
  light: string; // the upper leaves, in the sun's way
  bark: [string, string];
  twig: string;
  lean: number;
  wob: number;
};

function broadleaf(seed: number, P: Params, S: Broadleaf, into?: { bark: Mesh; fol: Mesh; leanTo: number; lean: number; scale: number; limbs: number }): MeshData[] {
  const R = rng(seed),
    Rf = rng(seed * 7919 + 13),
    Rb = rng(seed + 5);
  const age = clamp(num(P, "age", 0.6), 0.02, 1),
    crowd = clamp(num(P, "crowd", 0.3)),
    detail = clamp(Math.round(num(P, "detail", 1)), 0, 2);
  const H = S.height * growth(age) * (0.88 + 0.24 * R()) * (into?.scale ?? 1),
    r0 = H * lerp(S.girth[0], S.girth[1], age) * (0.9 + 0.2 * R());
  const st = stem(R, H, r0, { lean: into ? into.lean : S.lean * (0.2 + R()), wob: S.wob * (0.5 + R()), taper: 0.9, sway: 0.22, leanTo: into?.leanTo });
  const bark = into?.bark ?? new Mesh("bark"),
    fol = into?.fol ?? new Mesh("foliage");
  // the tree's character, by seed: how full its crown is, how wide, its own green
  const Rc = rng(seed * 104729 + 71),
    vigour = clamp(num(P, "vigour", 1 - 0.5 * Math.pow(Rc(), 2.2)), 0.3, 1),
    wide = lerp(0.82, 1.2, Rc());
  const [leaf0, light0] = leafOf(P, Rc, [S.leaf, S.light], S.kind === "birch" ? ["#d2a82a", "#f0d24a"] : ["#7d7a30", "#a89a40"]),
    leaf = jit(leaf0, Rc, 0.05),
    col: Leafage = { top: mix(leaf, light0, 0.6), mid: leaf, under: tone(leaf, 0.7), pale: mix(leaf, hex("#c9d6a0"), 0.55) };
  const barkC = mix(hex(S.bark[0]), hex(S.bark[1]), smooth(0.25, 0.95, age)),
    twig = hex(S.twig);

  const clear = clamp(lerp(S.clear[0], S.clear[1], crowd) * (0.45 + 0.55 * age) + (R() - 0.5) * 0.06, 0.05, 0.8),
    reach = lerp(S.reach[0], S.reach[1], crowd) * (0.9 + 0.2 * R()) * wide,
    nLimb = Math.round(lerp(S.limbs[0], S.limbs[1], age) * (into?.limbs ?? 1)),
    az0 = R() * 6.283,
    asym = 0.1 + 0.25 * R() + 0.15 * crowd,
    crown = st.pos((clear + 1) / 2);

  // the stem, with a birch's black marks cut into it as rings of their own
  const sides = [5, 7, 12][detail];
  const ts: number[] = stemRings(H, detail, clear + 0.1);
  const look = barkLook(S.kind === "birch" ? "paper" : "fissured", seed, H, [0, 0, 0], sides);
  const marks: { t0: number; t1: number; k0: number; kn: number }[] = [];
  if (S.kind === "birch" && detail > 0) {
    const n = Math.round((detail === 2 ? 0.55 : 0.3) * H * (0.6 + 0.8 * age));
    for (let i = 0; i < n; i++) {
      const t0 = lerp(0.04, 0.8, R()),
        hgt = (0.05 + 0.1 * R()) / H;
      marks.push({ t0, t1: t0 + hgt, k0: Math.floor(R() * sides), kn: 1 + Math.floor(R() * Math.max(2, sides * 0.3)) });
      const e = 0.012 / H;
      ts.push(t0 - e, t0, t0 + hgt, t0 + hgt + e);
    }
    ts.sort((a, b) => a - b);
  }
  const sl = stemLimb(st, ts);
  const dark = hex("#2c2a28"),
    rough = hex("#3d3833"),
    roughTo = S.kind === "birch" ? smooth(0.45, 1, age) * 0.11 * H : 0;
  tube(
    bark,
    sl,
    sides,
    (_i, k, p) => {
      const t = p[1] / H;
      let c = mix(tone(barkC, 0.86), barkC, smooth(0, 0.1 * H, p[1]));
      if (roughTo > 0) c = mix(rough, c, smooth(roughTo * (0.6 + 0.4 * ((k * 7) % 3) * 0.5), roughTo * 1.3, p[1]));
      c = look.colour(c, k, p);
      for (const mk of marks) if (t >= mk.t0 - 1e-6 && t <= mk.t1 + 1e-6 && (k - mk.k0 + sides) % sides < mk.kn) c = dark;
      return c;
    },
    { lobes: (i) => (i <= 1 ? 0.16 : i === 2 ? 0.05 : 0), open: 0.85, relief: detail === 2 ? look.relief : undefined },
  );

  const ends: { p: V3; t: V3; w: number; L: number; u: number; k: number }[] = [];
  const birch = S.kind === "birch";
  for (let i = 0; i < nLimb; i++) {
    const u = clamp((i + 0.2 + 0.6 * R()) / nLimb),
      t = clear + (0.96 - clear) * Math.pow(u, 0.9),
      az = i * 2.39996 + (R() - 0.5) * 0.7,
      side = 1 + asym * Math.cos(az - az0),
      L = Math.max(0.3, H * reach * S.shape(u, age) * (0.75 + 0.5 * R()) * side),
      el = lerp(S.el[0], S.el[1], u) + (R() - 0.5) * 0.25,
      bend = lerp(S.bend[0], S.bend[1], age) * (1 - 0.5 * u) * (0.6 + 0.8 * R()),
      curl = (R() - 0.5) * 0.9,
      nSub = 3 + Math.floor(R() * 3),
      subs = Array.from({ length: nSub }, (_, j) => ({ s: 0.28 + (0.62 * (j + R())) / nSub, sd: (j % 2 ? 1 : -1) * (0.6 + 0.6 * R()), up: 0.05 + 0.35 * R(), k: 0.75 + 0.5 * R() }));
    if (detail === 0 && i % (into ? 3 : 2) !== 0 && nLimb > 6) continue;
    const base = st.pos(t),
      lb = branch(R, base, az, el, L, { bend, tipUp: 0, curl, r0: Math.min(st.rad(t) * 0.55, 0.012 + L * 0.016), r1: 0.008, w0: st.wind(t), flex: 0.6, segs: detail === 0 ? 3 : 5, floor: 0.5 });
    const limbC = birch ? mix(barkC, twig, 0.25) : tone(barkC, 0.9);
    if (detail > 0) {
      const nseg = lb.p.length - 1;
      tube(bark, lb, detail === 2 ? 5 : 3, (ii) => jit(mix(limbC, twig, smooth(0.2, 0.9, ii / nseg)), Rb, 0.06), { open: 0.7 });
    }
    const e = at(lb, 1);
    ends.push({ p: e.p, t: e.t, w: e.w, L, u, k: 1 });
    for (const [j, sb] of subs.entries()) {
      const q = at(lb, sb.s),
        a2 = Math.atan2(q.t[2], q.t[0]) + sb.sd,
        L2 = (L * (1 - sb.s) * 0.9 + 0.25 * L) * sb.k,
        l2 = branch(R, q.p, a2, Math.asin(clamp(q.t[1], -1, 1)) + sb.up, L2, { bend: bend * 0.7, tipUp: 0, curl: (R() - 0.5) * 0.6, r0: Math.min(q.r * 0.7, 0.03), r1: 0.006, w0: q.w, flex: 0.5, segs: 3, floor: 0.5 });
      if (detail < 2 && j % 2 === 1) continue;
      if (detail === 2) tube(bark, l2, 3, () => jit(twig, Rb, 0.08), { open: 0.7 });
      const e2 = at(l2, 1);
      ends.push({ p: e2.p, t: e2.t, w: e2.w, L: L2 + 0.4 * L, u, k: 0.85 });
      if (detail === 2 && !birch && j % 2 === 0) {
        const m2 = at(l2, 0.5);
        ends.push({ p: along(m2.p, UP, 0.1), t: m2.t, w: m2.w, L: L2 + 0.3 * L, u, k: 0.7 });
      }
      if (birch && detail > 0) hangFrom(l2, L2, u, 0.2, 0.5);
    }
    if (birch && detail > 0) hangFrom(lb, L, u, 0.25, 1);
    // leaves along the limb, not only at its end (a birch has its hanging twigs there)
    for (const sv of birch ? (detail === 0 ? [0.7] : []) : detail === 2 ? [0.42, 0.62, 0.82] : detail === 1 ? [0.7] : []) {
      const q = at(lb, sv);
      ends.push({ p: along(q.p, UP, 0.12), t: q.t, w: q.w, L: L * 0.9, u, k: 0.85 });
    }
  }
  // the stem's own top
  {
    const e = st.pos(0.985);
    ends.push({ p: e, t: UP, w: st.wind(1), L: H * 0.1, u: 1, k: 1 });
  }
  for (const e of ends) leafPad(e.p, e.t, e.L, e.w, e.u, e.k);

  function leafPad(p: V3, t: V3, L: number, w: number, u: number, k: number) {
    const a = (birch ? clamp(0.38 + 0.11 * L, 0.38, 1.2) : clamp(0.62 + 0.2 * L, 0.6, 2.3)) * k * [1.9, 1.4, 1][detail],
      opn = lerp(0.7, 1, u),
      c = along(p, UP, birch ? -0.1 * a : 0.05 * a),
      fwd = Math.abs(t[1]) > 0.95 ? flat(Rf() * 6.283) : t,
      b = a * (0.72 + 0.25 * Rf());
    if (Rf() > vigour + 0.25 * u) return;
    if (detail > 0) {
      // near and middle: leaves, and in an alder a dark heart behind them; no sheet. In the middle
      // distance the leaves are fewer and larger.
      const near = detail === 2;
      // a birch is airy, but not empty: older, darker leaves further in
      if (birch) tuft(fol, Rf, along(c, UP, 0.12 * a), fwd, a * 0.75, b * 0.75, a * 0.4, { n: near ? clamp(Math.round(16 * a * a), 5, 16) : clamp(Math.round(5 * a * a), 3, 7), leaf: 0.2 * (near ? 2.1 : 3.3), hang: 0.5, droop: 1, col: { top: col.mid, mid: tone(col.mid, 0.72), under: tone(col.mid, 0.55), pale: col.mid }, crown, wind: clamp(w + 0.05), open: opn * 0.55 });
      if (!birch) pad(fol, Rf, c, fwd, a * 0.6, b * 0.6, a * 0.3, { droop: 0.4, col: { ...col, top: col.mid, mid: col.under }, crown, wind: clamp(w + 0.05), open: opn * 0.7, leaves: 0, leaf: 0, hang: 0, sides: near ? 6 : 5 });
      tuft(fol, Rf, c, fwd, a, b, a * (birch ? 0.55 : 0.5), {
        n: near ? clamp(Math.round((birch ? 66 : 20) * a * a), 12, birch ? 50 : 40) : clamp(Math.round((birch ? 13 : 6) * a * a), 7, birch ? 20 : 16),
        leaf: (birch ? 0.2 : 0.3) * (near ? 1 : 1.9),
        hang: birch ? 0.65 : 0.2,
        droop: birch ? 1.3 : 0.5,
        col,
        crown,
        wind: clamp(w + 0.05),
        open: opn,
      });
      return;
    }
    // far off: the same tuft in a few big leaves, so that the crown keeps its colour and its
    // broken edge when the tree comes nearer
    tuft(fol, Rf, c, fwd, a, b, a * (birch ? 0.55 : 0.5), { n: birch ? clamp(Math.round(3 * a * a), 6, 14) : clamp(Math.round(2.2 * a * a), 5, 11), leaf: clamp(a * 0.85, 0.7, 2.4), hang: birch ? 0.65 : 0.2, droop: birch ? 1.3 : 0.5, col, crown, wind: clamp(w + 0.05), open: opn });
  }
  function hangFrom(l: Limb, L: number, u: number, from: number, rate: number) {
    const n = Math.max(1, Math.round((detail === 2 ? 1.0 : 0.5) * rate * (1.6 + L * 1.3) * (0.4 + 0.6 * vigour)));
    for (let i = 0; i < n; i++) {
      const s = lerp(from, 1, (i + Rf()) / n),
        q = at(l, s),
        sd = Rf() < 0.5 ? -1 : 1,
        out = norm(along([q.t[0], 0, q.t[2]], cross(q.t, UP), sd * (0.3 + 0.8 * Rf()))),
        Ls = Math.min(q.p[1] - 1.2, (0.5 + (0.6 + 2.2 * age) * Rf()) * Math.min(1, H / 12));
      if (Ls < 0.3) continue;
      strand(fol, detail === 2 ? bark : null, Rf, q.p, out, Ls, q.w, { col, crown, twig, leaf: detail === 2 ? 0.22 : 0.4, gap: detail === 2 ? 0.2 : 0.42, open: lerp(0.7, 1, u), fall: 0.3 + 0.25 * age });
    }
  }
  return into ? [] : [bark.done(detail === 2), fol.done()];
}

// ---------------------------------------------------------------- the species

const SPRUCE: Conifer = {
  height: 36,
  girth: [0.0075, 0.0135],
  clear: [0.05, 0.6],
  reach: [0.21, 0.13],
  shape: (u) => Math.pow(1 - u, 0.8) * (0.62 + 0.38 * smooth(0, 0.16, u)) + 0.03,
  el: [-0.42, 0.5],
  bend: -0.3,
  tipUp: 0.55,
  half: 0.36,
  droop: 0.95,
  leaf: "#24402f",
  fresh: "#4d7040",
  bark: ["#6a5345", "#5c5048"],
  lean: 0.015,
  tiers: 1,
  barkKind: "plates",
};

const FIR: Conifer = {
  height: 40,
  girth: [0.0075, 0.014],
  clear: [0.08, 0.62],
  reach: [0.155, 0.1],
  // an old fir stops climbing and its top spreads: the "stork's nest"
  shape: (u, age) => Math.max(Math.pow(1 - u, 0.6) * (0.7 + 0.3 * smooth(0, 0.12, u)), 0.34 * smooth(0.7, 1, age) * smooth(0.78, 0.95, u)) + 0.02,
  el: [-0.1, 0.38],
  bend: -0.06,
  tipUp: 0.14,
  half: 0.4,
  droop: 0.08,
  leaf: "#274a3a",
  fresh: "#4a7a52",
  bark: ["#8c8d86", "#6f6b64"],
  lean: 0.01,
  tiers: 1.2,
  barkKind: "smooth",
};

const BIRCH: Broadleaf = {
  kind: "birch",
  height: 23,
  girth: [0.0055, 0.0095],
  clear: [0.25, 0.6],
  reach: [0.22, 0.14],
  limbs: [12, 30],
  shape: (u) => Math.pow(Math.sin(Math.PI * Math.pow(0.1 + 0.88 * u, 0.85)), 0.7) * 0.9 + 0.1,
  el: [0.45, 1.05],
  bend: [-0.3, -1.15],
  leaf: "#6f9434",
  light: "#9dbb47",
  bark: ["#e4dfd2", "#ebe7dc"],
  twig: "#4a3936",
  lean: 0.05,
  wob: 0.012,
};

const ALDER: Broadleaf = {
  kind: "alder",
  height: 22,
  girth: [0.0065, 0.0115],
  clear: [0.14, 0.5],
  reach: [0.2, 0.13],
  limbs: [14, 32],
  // a young alder is a cone like a conifer; an old one rounds off
  shape: (u, age) => lerp(Math.pow(1 - u, 0.75) * 0.95 + 0.08, Math.pow(Math.sin(Math.PI * Math.pow(0.12 + 0.85 * u, 0.8)), 0.6), smooth(0.35, 0.9, age)),
  el: [0.3, 0.9],
  bend: [-0.15, -0.45],
  leaf: "#3c5e33",
  light: "#5a7c3c",
  bark: ["#5c5846", "#463f38"],
  twig: "#3a302a",
  lean: 0.03,
  wob: 0.006,
};

// A larch is built as a spruce is, but it is light: thin boughs, pale soft needles that turn gold
// and fall.
const LARCH: Conifer = {
  ...SPRUCE,
  height: 34,
  clear: [0.1, 0.55],
  reach: [0.2, 0.13],
  shape: (u) => Math.pow(1 - u, 0.9) * (0.55 + 0.45 * smooth(0, 0.2, u)) + 0.03,
  el: [-0.25, 0.45],
  bend: -0.22,
  tipUp: 0.3,
  half: 0.2,
  droop: 1.25,
  skirt: 0,
  leaf: "#5f8c3a",
  fresh: "#94b550",
  autumn: ["#c8962a", "#ecc546"],
  bark: ["#7c5c4a", "#684a3e"],
  lean: 0.02,
  tiers: 0.72,
};
export const larch: Model = (seed, P) => conifer(seed, P, LARCH);
export const spruce: Model = (seed, P) => conifer(seed, P, SPRUCE);
export const fir: Model = (seed, P) => conifer(seed, P, FIR);
export const birch: Model = (seed, P) => broadleaf(seed, P, BIRCH);

/** An alder, which by water often stands as two or three stems from one stool: `stems` 1 to 3 (default by seed). */
export const alder: Model = (seed, P) => {
  const R = rng(seed + 99),
    stems = clamp(Math.round(num(P, "stems", R() < 0.45 ? 1 : R() < 0.7 ? 2 : 3)), 1, 3);
  if (stems === 1) return broadleaf(seed, P, ALDER);
  const bark = new Mesh("bark"),
    fol = new Mesh("foliage"),
    a0 = R() * 6.283;
  for (let i = 0; i < stems; i++)
    broadleaf(seed + i * 101, P, ALDER, { bark, fol, leanTo: a0 + (i / stems) * 6.283 + (R() - 0.5) * 0.6, lean: 0.1 + 0.1 * R(), scale: i === 0 ? 1 : 0.7 + 0.25 * R(), limbs: stems === 2 ? 0.65 : 0.5 });
  return [bark.done(clamp(Math.round(num(P, "detail", 1)), 0, 2) === 2), fol.done()];
};
