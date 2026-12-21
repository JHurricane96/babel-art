// Broadleaf trees with a spreading crown: oak, maple, beech, willow, poplar.
//
// These do not keep one stem to the top the way a spruce or a birch does. The trunk gives out
// into a few great limbs, each limb forks and forks again, and the leaves sit at the ends, so the
// crown is a dome held up by a frame you can see into. The species differ in how wide the forks
// open, whether the limbs climb or reach out level, how far up the trunk holds, how gnarled the
// wood is, and whether the twigs hang.

import { Mesh, type Limb, type V3, UP, along, at, clamp, cross, hex, lerp, mix, mul, norm, rng, smooth, sub, tone, tube } from "./mesh";
import { type Leafage, barkLook, branch, flat, growth, jit, num, stem, stemLimb, stemRings, strand, tuft, type BarkKind } from "./tree";
import type { MeshData, Model, Params } from "./types";

type Spread = {
  height: number; // metres, full grown
  girth: [number, number]; // trunk radius over height: young, old
  clear: [number, number]; // share of the height below the first limb: open grown, in a stand
  hold: number; // how far up the rest the trunk holds before it gives out into limbs (0 to 1)
  limbs: [number, number]; // great limbs: fewest, most
  reach: [number, number]; // a great limb's length over height: open grown, in a stand
  el: [number, number]; // how the limbs leave the trunk, radians above level: lowest, highest
  fork: number; // how wide a fork opens, radians
  ratio: number; // a fork's length over its parent's
  up: number; // how hard the wood turns back toward the light
  gnarl: number; // how crooked it grows
  sag: number; // how the long limbs droop along their length
  leaf: string;
  light: string;
  leafSize: number; // metres, a spray of leaves near the camera
  flatness: number; // a tuft's height over its width: beech lies in layers, oak is round
  hang: number; // 0 leaves stand out, 1 they hang
  weep: number; // hanging twigs, as a willow's: metres at full age
  bark: [string, string];
  barkKind: BarkKind;
  twig: string;
  depth: number; // how many times a limb forks
  side: number; // shoots from the side of a great limb
};

type End = { p: V3; t: V3; w: number };

function spreading(seed: number, P: Params, S: Spread): MeshData[] {
  const R = rng(seed),
    Rf = rng(seed * 7919 + 13),
    Rb = rng(seed + 5),
    Rc = rng(seed * 104729 + 71);
  const age = clamp(num(P, "age", 0.6), 0.02, 1),
    crowd = clamp(num(P, "crowd", 0.3)),
    detail = clamp(Math.round(num(P, "detail", 1)), 0, 2);
  // the tree's character, by seed
  const vigour = clamp(num(P, "vigour", 1 - 0.45 * Math.pow(Rc(), 2.2)), 0.3, 1),
    wide = lerp(0.85, 1.2, Rc()),
    leaf = jit(hex(S.leaf), Rc, 0.05),
    col: Leafage = { top: mix(leaf, hex(S.light), 0.6), mid: leaf, under: tone(leaf, 0.58), pale: mix(leaf, hex("#c9d6a0"), 0.5) },
    heart: Leafage = { top: tone(leaf, 0.72), mid: tone(leaf, 0.56), under: tone(leaf, 0.45), pale: leaf };
  const H = S.height * growth(age) * (0.88 + 0.24 * R()),
    r0 = H * lerp(S.girth[0], S.girth[1], age) * (0.9 + 0.2 * R()),
    clear = clamp(lerp(S.clear[0], S.clear[1], crowd) * (0.6 + 0.4 * age) + (R() - 0.5) * 0.05, 0.06, 0.7),
    top = clamp(clear + (1 - clear) * S.hold, clear + 0.04, 0.97),
    // the trunk is the lower part of a taller stem, so that it is still stout where it forks
    part = 0.5 + 0.42 * S.hold,
    st = stem(R, (top * H) / part, r0, { lean: 0.02 * (0.2 + R()) + (Rc() > 0.85 ? 0.05 : 0), wob: 0.004 + 0.012 * S.gnarl * R(), taper: 0.9, sway: 0.2 }),
    T = (t: number) => (t / top) * part; // a share of the tree's height, as a place on that stem
  const bark = new Mesh("bark"),
    fol = new Mesh("foliage");
  const barkC = mix(hex(S.bark[0]), hex(S.bark[1]), smooth(0.25, 0.95, age)),
    twig = hex(S.twig),
    crownC = along(st.pos(T(top)), UP, (H - top * H) * 0.3),
    reach = lerp(S.reach[0], S.reach[1], crowd) * wide * lerp(1.25, 1, smooth(0, 0.5, age));

  // the trunk
  {
    const sides = [5, 8, 12][detail],
      look = barkLook(S.barkKind, seed, H, [0, 0, 0], sides),
      ts = stemRings(top * H, detail, clear).map((t) => t * part);
    tube(bark, stemLimb(st, ts), sides, (_i, k, p) => look.colour(mix(tone(barkC, 0.84), barkC, smooth(0, 0.1 * H, p[1])), k, p), {
      lobes: (i) => (i <= 1 ? 0.2 + 0.25 * S.gnarl : i === 2 ? 0.08 : 0),
      open: 0.85,
      relief: detail === 2 ? look.relief : undefined,
    });
  }

  const DEPTH = S.depth,
    tubeTo = [1, 2, 4][detail], // how deep the wood is drawn
    leavesAt = Math.min(DEPTH, [DEPTH === 3 ? 1 : 2, 3, 4][detail]), // the forks whose ends are gathered into one mass of leaves
    heartAt = Math.max(1, [1, 2, 3][detail] - (4 - DEPTH)),
    leafR = 0.35 + 0.05 * H, // a spray's reach beyond the twig it sits on
    thin = lerp(1, 0.46, smooth(0.4, 1, age)) * (S.weep > 0 ? 0.6 : 1); // old trees have many more sprays, so fewer leaves in each
  const tubeSides = (d: number) => (detail === 2 ? [0, 6, 5, 4, 3][d] : detail === 1 ? [0, 4, 3, 3, 3][d] : 3);

  const leaves = (ends: End[], depth: number) => {
    if (!ends.length || Rf() > vigour + 0.3) return;
    const c: V3 = [0, 0, 0];
    for (const e of ends) for (let i = 0; i < 3; i++) c[i] += e.p[i] / ends.length;
    let a = 0;
    for (const e of ends) a = Math.max(a, Math.hypot(e.p[0] - c[0], e.p[1] - c[1], e.p[2] - c[2]));
    const w = ends.reduce((s, e) => s + e.w, 0) / ends.length,
      out = sub(c, crownC),
      fwd = Math.hypot(out[0], out[2]) < 0.05 ? flat(Rf() * 6.283) : norm([out[0], 0, out[2]]),
      u = clamp((c[1] - clear * H) / Math.max(1, H - clear * H)),
      opn = lerp(0.6, 1, u);
    if (detail === 0) {
      // far off: the same sprays, as a few big leaves, so that the crown keeps its colour and its
      // broken edge when the tree comes nearer and the real sprays take over
      const r = a + 1.5 * leafR;
      tuft(fol, Rf, c, fwd, r, r * (0.8 + 0.2 * Rf()), r * (0.25 + 0.75 * S.flatness), { n: clamp(Math.round(1.2 * r * r), 5, 12), leaf: clamp(r * 0.8, 1, 2.8), hang: S.hang, droop: 0.5 + S.hang, col, crown: crownC, wind: clamp(w + 0.05), open: opn });
      return;
    }
    const near = detail === 2,
      r = a + (near ? 1 : 1.25) * leafR;
    tuft(fol, Rf, c, fwd, r, r * (0.8 + 0.2 * Rf()), r * S.flatness, {
      n: near ? clamp(Math.round(15 * thin * r * r), 8, 30) : clamp(Math.round((DEPTH === 3 ? 4 : 6) * r * r), 5, 16),
      leaf: S.leafSize * (near ? 1 : 1.9),
      hang: S.hang,
      droop: 0.5 + S.hang,
      col,
      crown: crownC,
      wind: clamp(w + 0.05),
      open: opn,
    });
    // a willow's twigs hang from the ends
    if (S.weep > 0)
      for (const [ei, e] of ends.entries()) {
        const n = near ? 1 + (ei % 2) * (age < 0.6 ? 1 : 0) : ei % 2;
        for (let i = 0; i < n; i++) {
          const L = Math.min(e.p[1] - 1.4, S.weep * (0.4 + 0.6 * age) * (0.5 + 0.8 * Rf()));
          if (L < 0.4) continue;
          strand(fol, near ? bark : null, Rf, e.p, norm(along([e.t[0], 0, e.t[2]], flat(Rf() * 6.283), 0.6)), L, e.w, { col, crown: crownC, twig, leaf: S.leafSize * (near ? 1.1 : 1.8), gap: near ? 0.3 : 0.5, open: opn, fall: 0.5 });
        }
      }
  };
  // between the sprays at the twig ends, the leaves further in: fewer, and in shade. They close
  // the crown without a solid shape behind it.
  const heartOf = (ends: End[]) => {
    if (ends.length < 2) return;
    const c: V3 = [0, 0, 0];
    for (const e of ends) for (let i = 0; i < 3; i++) c[i] += e.p[i] / ends.length;
    let a = 0;
    for (const e of ends) a = Math.max(a, Math.hypot(e.p[0] - c[0], e.p[1] - c[1], e.p[2] - c[2]));
    const out = sub(c, crownC),
      r = a + 0.3 * leafR,
      near = detail === 2;
    tuft(fol, Rf, along(c, UP, -0.2 * leafR), Math.hypot(out[0], out[2]) < 0.05 ? [1, 0, 0] : norm([out[0], 0, out[2]]), r, r * 0.9, r * (0.3 + 0.5 * S.flatness), {
      n: detail === 0 ? clamp(Math.round(0.5 * r * r), 4, 9) : near ? clamp(Math.round(8 * thin * r * r), 6, 36) : clamp(Math.round(3 * r * r), 4, 16),
      leaf: detail === 0 ? clamp(r * 0.8, 1.2, 3) : S.leafSize * (near ? 1.25 : 2.3),
      hang: S.hang,
      droop: 0.4,
      col: heart,
      crown: crownC,
      wind: clamp(ends[0].w * 0.8),
      open: 0.5,
    });
  };

  /** One limb and all that grows from it. Returns the ends its leaves sit on. */
  const grow = (base: V3, dir: V3, len: number, rad: number, depth: number, w0: number): End[] => {
    const az = Math.atan2(dir[2], dir[0]),
      el = Math.asin(clamp(dir[1], -1, 1)),
      lb = branch(R, base, az, el, len, {
        bend: S.sag * (depth === 1 ? 1 : 0.4) * (0.5 + R()) + S.up * 0.5 * (depth > 1 ? 1 : 0.3),
        tipUp: S.up * (0.3 + 0.5 * R()) * (S.weep > 0 && depth >= 3 ? -0.5 : 1),
        curl: (R() - 0.5) * 1.6 * S.gnarl,
        r0: rad,
        r1: Math.max(0.006, rad * 0.62),
        w0,
        flex: 0.24,
        segs: depth <= 2 ? 4 : 3,
        floor: 1.2,
      });
    if (depth <= tubeTo) {
      const n = lb.p.length - 1,
        c0 = depth === 1 ? barkC : mix(barkC, twig, 0.3 * (depth - 1));
      tube(bark, lb, tubeSides(depth), (i) => jit(mix(c0, twig, depth >= 3 ? smooth(0.2, 1, i / n) * 0.6 : 0), Rb, 0.06), { open: 0.75 });
    }
    const e = at(lb, 1);
    let ends: End[] = [];
    if (depth >= DEPTH) {
      // leaves at the end, and part way along the twig
      const q = at(lb, 0.5);
      ends = [
        { p: e.p, t: e.t, w: e.w },
        { p: along(q.p, UP, 0.15 * leafR), t: q.t, w: q.w },
      ];
    }
    else {
      const kids = 2 + (R() < 0.6 ? 1 : 0),
        spin = R() * 6.283,
        s1 = norm(cross(e.t, Math.abs(e.t[1]) > 0.9 ? [1, 0, 0] : UP)),
        s2 = cross(e.t, s1);
      for (let i = 0; i < kids; i++) {
        const a = spin + (i / kids) * 6.283 + (R() - 0.5) * 0.8,
          open = S.fork * (0.55 + 0.7 * R()),
          d = norm(along(mul(e.t, Math.cos(open)), s1, Math.sin(open) * Math.cos(a), s2, Math.sin(open) * Math.sin(a)));
        ends.push(...grow(e.p, norm(along(d, UP, S.up * 0.35)), len * S.ratio * (0.8 + 0.4 * R()), Math.max(0.006, rad * 0.62 * 0.8), depth + 1, e.w));
      }
      // and from the side, part way along
      const nSide = depth === 1 ? S.side : depth === 2 ? 2 : 1;
      for (let sdn = 0; sdn < nSide; sdn++) {
        if (R() > 0.8) continue;
        const q = at(lb, lerp(0.3, 0.85, (sdn + R()) / nSide)),
          a = R() * 6.283,
          open = S.fork * (0.9 + 0.5 * R()),
          d = norm(along(mul(q.t, Math.cos(open)), s1, Math.sin(open) * Math.cos(a), s2, Math.sin(open) * Math.sin(a)));
        ends.push(...grow(q.p, norm(along(d, UP, S.up * 0.3)), len * S.ratio * 0.75 * (0.8 + 0.4 * R()), Math.max(0.006, q.r * 0.55), depth + 1, q.w));
      }
    }
    if (depth === heartAt) heartOf(ends);
    if (depth === leavesAt) leaves(ends, depth);
    return ends;
  };

  const nLimb = Math.round(lerp(S.limbs[0], S.limbs[1], smooth(0.1, 0.8, age)));
  for (let i = 0; i < nLimb; i++) {
    const u = nLimb === 1 ? 0.5 : i / (nLimb - 1),
      t = lerp(clear, top, Math.pow(u, 0.85)) * (0.97 + 0.06 * R()),
      az = i * 2.39996 + (R() - 0.5) * 0.6,
      el = lerp(S.el[0], S.el[1], u) + (R() - 0.5) * 0.2,
      L = H * reach * lerp(1, 0.6, u * S.hold) * (0.8 + 0.4 * R()),
      tt = Math.min(T(t), part * 0.995);
    grow(st.pos(tt), [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)], Math.max(0.5, L), Math.max(0.01, st.rad(tt) * 0.55), 1, st.wind(tt));
  }
  // the trunk's own end carries on as a limb
  grow(st.pos(part), norm(along(UP, flat(R() * 6.283), 0.25)), Math.max(0.5, (H - top * H) * 0.42), Math.max(0.012, st.rad(part) * 0.85), 1, st.wind(part));
  return [bark.done(detail === 2), fol.done()];
}

const OAK: Spread = {
  height: 25,
  girth: [0.014, 0.027],
  clear: [0.14, 0.45],
  hold: 0.25,
  limbs: [4, 7],
  reach: [0.2, 0.14],
  el: [0.25, 1.0],
  fork: 0.75,
  ratio: 0.68,
  up: 0.25,
  gnarl: 0.8,
  sag: -0.12,
  leaf: "#4a7428",
  light: "#86a23e",
  leafSize: 0.28,
  flatness: 0.6,
  hang: 0.15,
  weep: 0,
  bark: ["#6b5a4a", "#564a40"],
  barkKind: "fissured",
  twig: "#4a3d33",
  depth: 4,
  side: 2,
};
const MAPLE: Spread = { ...OAK, height: 21, girth: [0.011, 0.02], clear: [0.18, 0.5], hold: 0.4, limbs: [4, 7], reach: [0.17, 0.12], el: [0.55, 1.15], fork: 0.55, ratio: 0.7, up: 0.45, gnarl: 0.35, sag: 0, leaf: "#527c2a", light: "#93b848", leafSize: 0.3, flatness: 0.55, bark: ["#7a7166", "#5e554c"], barkKind: "plates" };
const BEECH: Spread = { ...OAK, height: 30, girth: [0.011, 0.021], clear: [0.2, 0.55], hold: 0.55, limbs: [4, 7], reach: [0.18, 0.12], el: [0.3, 1.1], fork: 0.5, ratio: 0.72, up: 0.3, gnarl: 0.3, sag: -0.1, leaf: "#55842c", light: "#93b646", leafSize: 0.26, flatness: 0.34, hang: 0.1, bark: ["#96988f", "#85867f"], barkKind: "smooth", twig: "#5a5650" };
const WILLOW: Spread = { ...OAK, height: 18, girth: [0.018, 0.034], clear: [0.1, 0.28], hold: 0.15, limbs: [3, 5], reach: [0.21, 0.16], el: [0.4, 1.0], fork: 0.7, ratio: 0.68, up: 0.1, gnarl: 0.6, sag: -0.3, leaf: "#789a40", light: "#a9c060", leafSize: 0.2, flatness: 0.45, hang: 0.85, weep: 5.5, bark: ["#6a5c4a", "#55493c"], twig: "#8a8a4a" };
const POPLAR: Spread = { ...OAK, height: 27, girth: [0.009, 0.016], clear: [0.06, 0.3], hold: 0.92, limbs: [7, 12], reach: [0.27, 0.2], el: [1.18, 1.38], fork: 0.4, ratio: 0.3, up: 0.9, gnarl: 0.2, sag: 0, leaf: "#5e8a30", light: "#95b84a", leafSize: 0.2, flatness: 0.8, hang: 0.3, bark: ["#8f8c80", "#6b665c"], barkKind: "fissured", twig: "#6a6a55", depth: 3, side: 4 };

export const oak: Model = (seed, P) => spreading(seed, P, OAK),
  maple: Model = (seed, P) => spreading(seed, P, MAPLE),
  beech: Model = (seed, P) => spreading(seed, P, BEECH),
  willow: Model = (seed, P) => spreading(seed, P, WILLOW),
  poplar: Model = (seed, P) => spreading(seed, P, POPLAR);
