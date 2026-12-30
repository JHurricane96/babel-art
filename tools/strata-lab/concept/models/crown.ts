// Broadleaf trees with a spreading crown: oak, maple, beech, willow, poplar.
//
// These do not keep one stem to the top the way a spruce or a birch does. The trunk gives out
// into a few great limbs, each limb forks and forks again, and the leaves sit at the ends, so the
// crown is a dome held up by a frame you can see into. The species differ in how wide the forks
// open, whether the limbs climb or reach out level, how far up the trunk holds, how gnarled the
// wood is, and whether the twigs hang.

import { Mesh, type Limb, type V3, UP, along, at, clamp, cross, hex, lerp, mix, mul, norm, rng, smooth, sub, tone, tube } from "./mesh";
import { type Leafage, barkLook, branch, flat, growth, hash, jit, leafAt, leafOf, num, stem, stemLimb, stemRings, strand, tuft, type BarkKind } from "./tree";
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
  autumn: [string, string]; // what the leaves turn to: leaf, light
  barkHigh?: string; // a Scots pine's upper stem and limbs
  lean?: number;
  slim?: number; // needles: a leaf's width over a broad leaf's
  berry?: string;
  ancient?: boolean; // a veteran: a hollow bole, moss, dead limbs standing out of the crown
};

const MOSS: Leafage = { top: hex("#8fab3e"), mid: hex("#62842f"), under: hex("#415c27"), pale: hex("#aebb55") },
  DEAD = hex("#a79d8d");

type End = { p: V3; t: V3; w: number };

function spreading(seed: number, P: Params, S: Spread): MeshData[] {
  const R = rng(seed),
    Rf = rng(seed * 7919 + 13),
    Rb = rng(seed + 5),
    Rc = rng(seed * 104729 + 71);
  const ancient = !!S.ancient,
    age = ancient ? 1 : clamp(num(P, "age", 0.6), 0.02, 1),
    crowd = ancient ? 0 : clamp(num(P, "crowd", 0.3)),
    detail = clamp(Math.round(num(P, "detail", 1)), 0, 2);
  // the tree's character, by seed
  const vigour = clamp(num(P, "vigour", 1 - 0.45 * Math.pow(Rc(), 2.2)), 0.3, 1),
    wide = lerp(0.85, 1.2, Rc()),
    [leaf0, light0] = leafOf(P, Rc, [S.leaf, S.light], S.autumn),
    leaf = jit(leaf0, Rc, 0.05),
    col: Leafage = { top: mix(leaf, light0, 0.6), mid: leaf, under: tone(leaf, 0.58), pale: mix(leaf, hex("#c9d6a0"), 0.5) },
    heart: Leafage = { top: tone(leaf, 0.72), mid: tone(leaf, 0.56), under: tone(leaf, 0.45), pale: leaf },
    core: Leafage = { top: tone(leaf, 0.56), mid: tone(leaf, 0.44), under: tone(leaf, 0.34), pale: tone(leaf, 0.66) };
  const H = S.height * growth(age) * (0.88 + 0.24 * R()),
    r0 = H * lerp(S.girth[0], S.girth[1], age) * (0.9 + 0.2 * R()),
    clear = clamp(lerp(S.clear[0], S.clear[1], crowd) * (0.6 + 0.4 * age) + (R() - 0.5) * 0.05, 0.06, 0.7),
    top = clamp(clear + (1 - clear) * S.hold, clear + 0.04, 0.97),
    // the trunk is the lower part of a taller stem, so that it is still stout where it forks
    part = 0.5 + 0.42 * S.hold,
    st = stem(R, (top * H) / part, r0, { lean: 0.02 * (0.2 + R()) + (Rc() > 0.85 ? 0.05 : 0) + (S.lean ? S.lean * (0.4 + 0.8 * Rc()) : 0), wob: 0.004 + 0.012 * S.gnarl * R(), taper: 0.9, sway: 0.2 }),
    T = (t: number) => (t / top) * part; // a share of the tree's height, as a place on that stem
  const bark = new Mesh("bark"),
    fol = new Mesh("foliage");
  const barkC = mix(hex(S.bark[0]), hex(S.bark[1]), smooth(0.25, 0.95, age)),
    twig = hex(S.twig),
    high = S.barkHigh ? hex(S.barkHigh) : null,
    crownC = along(st.pos(T(top)), UP, (H - top * H) * 0.3),
    reach = lerp(S.reach[0], S.reach[1], crowd) * wide * lerp(1.25, 1, smooth(0, 0.5, age));

  // the trunk
  {
    const sides = ancient ? [7, 14, 24][detail] : [5, 8, 12][detail],
      look = barkLook(S.barkKind, seed, H, [0, 0, 0], sides),
      ts = stemRings(top * H, detail, clear).map((t) => t * part);
    // a veteran's hollow faces +x, the way the model faces
    const k0 = Math.round(0.75 * sides) % sides,
      wide = sides >= 20 ? 1 : 0,
      hollowTop = 1.9 + 0.8 * (ancient ? Rc() : 0),
      nb = 5 + (seed % 3),
      ph = seed * 1.7,
      burrs: number[][] = ancient ? Array.from({ length: 4 }, () => [Rc() * 6.283, 0.8 + 2.6 * Rc(), 0.25 + 0.3 * Rc()]) : [];
    const off = (k: number) => Math.min((k - k0 + sides) % sides, (k0 - k + sides) % sides),
      inHollow = (k: number, y: number) => off(k) <= wide && y > 0.1 && y < hollowTop - off(k) * 0.45;
    const trunkColour = (_i: number, k: number, p: V3): V3 => {
      let c = look.colour(mix(tone(barkC, 0.84), barkC, smooth(0, 0.1 * H, p[1])), k, p);
      if (high) c = mix(c, look.colour(high, k, p), smooth(0.28 * H, 0.5 * H, p[1]));
      if (ancient) {
        const dk = off(k),
          a = (k / sides) * 6.283;
        // dark in the flutes between the roots, moss up the foot away from the hollow, then the hollow
        c = tone(c, 0.78 + 0.3 * Math.pow(Math.max(0, Math.sin(a * nb + ph)), 2) * (1 - smooth(0.1, 2.4, p[1])) + 0.22 * smooth(0.1, 2.4, p[1]));
        // old oak bark: deep furrows between ridges
        c = tone(c, k % 2 ? 0.62 : 1.08);
        const patch = smooth(0.35, 0.7, hash(seed + 3, Math.floor(k / 2), Math.floor(p[1] / 0.7)) + 0.35 * (1 - smooth(0, 1.2, p[1])));
        c = mix(c, jit(hex("#4d6a2b"), Rb, 0.07), 0.8 * patch * (1 - smooth(0.4, 2.6, p[1])) * (dk > sides / 4 ? 1 : 0.35));
        if (inHollow(k, p[1])) c = hex("#120d0a");
        else if (dk <= wide + 1 && p[1] < hollowTop + 0.5) c = mix(c, hex("#2e221a"), 0.6);
      }
      return c;
    };
    // the bole of a veteran: roots like buttresses, slow spiralling flutes, burrs, and the hollow pushed in
    const bole = (i: number, k: number, p: V3) => {
      const a = (k / sides) * 6.283,
        y = p[1];
      let f = look.relief(i, k, p) + 0.3 * Math.pow(Math.max(0, Math.sin(a * nb + ph)), 2) * (1 - smooth(0.1, 2.4, y)) + 0.07 * Math.sin(a * 3 + y * 1.3 + ph) + 0.04 * Math.sin(a * 9 - y * 2.2);
      for (const [ba, by, bs] of burrs) {
        let da = Math.abs(a - ba);
        if (da > Math.PI) da = 6.283 - da;
        f += 0.2 * Math.exp(-(da * da) / (bs * bs) - ((y - by) * (y - by)) / (bs * bs * 2.5));
      }
      f += k % 2 ? -0.035 : 0.03;
      if (inHollow(k, y)) f -= 0.36;
      return f;
    };
    tube(bark, stemLimb(st, ts), sides, trunkColour, {
      lobes: (i) => (ancient ? 0 : i <= 1 ? 0.2 + 0.25 * S.gnarl : i === 2 ? 0.08 : 0),
      open: 0.85,
      relief: ancient ? bole : detail === 2 ? look.relief : undefined,
    });
  }

  const DEPTH = S.depth,
    tubeTo = [1, 2, 4][detail], // how deep the wood is drawn
    leavesAt = Math.min(DEPTH, [DEPTH === 3 ? 1 : 2, 3, 4][detail]), // the forks whose ends are gathered into one mass of leaves
    heartAt = Math.max(1, [1, 2, 3][detail] - (4 - DEPTH)),
    coreAt = Math.max(1, heartAt - 1),
    needles = !!S.slim && S.slim < 0.32,
    leafR = 0.35 + 0.05 * H, // a spray's reach beyond the twig it sits on
    thin = (ancient ? 0.72 : lerp(1, 0.6, smooth(0.4, 1, age))) * (S.weep > 0 ? 0.6 : 1); // old trees have many more sprays, so fewer leaves in each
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
      tuft(fol, Rf, c, fwd, r, r * (0.8 + 0.2 * Rf()), r * (0.25 + 0.75 * S.flatness), { slim: needles ? 0.6 : 1, n: clamp(Math.round(1.2 * r * r), 5, 12), leaf: clamp(r * 0.8, 1, 2.8), hang: S.hang, droop: 0.5 + S.hang, col, crown: crownC, wind: clamp(w + 0.05), open: opn });
      return;
    }
    const near = detail === 2,
      r = a + (near ? 1 : 1.25) * leafR;
    tuft(fol, Rf, c, fwd, r, r * (0.8 + 0.2 * Rf()), r * S.flatness, {
      slim: S.slim,
      n: Math.round((needles ? 1.7 : 1) * (near ? (ancient ? clamp(Math.round(40 * r * r), 24, 96) : clamp(Math.round(26 * thin * r * r), 12, 54)) : clamp(Math.round((DEPTH === 3 ? 4 : 6) * r * r), 5, 16))),
      leaf: S.leafSize * (near ? (ancient ? 0.62 : 1) : 1.9),
      hang: S.hang,
      droop: 0.5 + S.hang,
      col,
      crown: crownC,
      wind: clamp(w + 0.05),
      open: opn,
    });
    // a rowan's berries: a red bunch under the leaves
    if (S.berry && Rf() < 0.55) {
      const b = hex(S.berry),
        red: Leafage = { top: tone(b, 1.15), mid: b, under: tone(b, 0.7), pale: tone(b, 1.25) };
      tuft(fol, Rf, along(c, UP, -0.25 * r), fwd, r * 0.3, r * 0.3, r * 0.2, { n: near ? 7 : 3, leaf: near ? 0.07 : 0.14, hang: 0.5, droop: 1, col: red, crown: crownC, wind: clamp(w + 0.05), open: opn });
    }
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
      slim: detail === 0 ? 1 : S.slim,
      n: detail === 0 ? clamp(Math.round(0.5 * r * r), 4, 9) : near ? (ancient ? clamp(Math.round(18 * r * r), 12, 80) : clamp(Math.round(11 * r * r), 8, 44)) : clamp(Math.round(4.5 * r * r), 5, 18),
      leaf: detail === 0 ? clamp(r * 0.8, 1.2, 3) : S.leafSize * (near ? (ancient ? 0.75 : 1.9) : 2.9),
      hang: S.hang,
      droop: 0.4,
      col: heart,
      crown: crownC,
      wind: clamp(ends[0].w * 0.8),
      open: 0.5,
    });
  };

  // and deepest in, round the limbs, the crown's own shade: a few large dark leaves. This is what
  // gives the crown a mass and an outline against the sky; the sprays outside it carry the light.
  const coreOf = (ends: End[]) => {
    if (ends.length < 2 || detail === 0) return;
    const c: V3 = [0, 0, 0];
    for (const e of ends) for (let i = 0; i < 3; i++) c[i] += e.p[i] / ends.length;
    let a = 0;
    for (const e of ends) a = Math.max(a, Math.hypot(e.p[0] - c[0], e.p[1] - c[1], e.p[2] - c[2]));
    const out = sub(c, crownC),
      r = a * 0.62 + 0.15 * leafR,
      big = S.leafSize * (detail === 2 ? 2.5 : 3.6);
    tuft(fol, Rf, along(c, UP, -0.15 * r), Math.hypot(out[0], out[2]) < 0.05 ? [1, 0, 0] : norm([out[0], 0, out[2]]), r, r * 0.9, r * (0.35 + 0.45 * S.flatness), {
      slim: needles ? 0.5 : S.slim,
      n: detail === 2 ? clamp(Math.round(5 * r * r), 6, 40) : clamp(Math.round(2.4 * r * r), 4, 16),
      leaf: big,
      hang: S.hang,
      droop: 0.4,
      col: core,
      crown: crownC,
      wind: clamp(ends[0].w * 0.7),
      open: 0.35,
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
        c0 = high ?? (depth === 1 ? barkC : mix(barkC, twig, 0.3 * (depth - 1)));
      tube(bark, lb, tubeSides(depth), (i) => jit(mix(c0, twig, depth >= 3 ? smooth(0.2, 1, i / n) * 0.6 : 0), Rb, 0.06), { open: 0.75 });
    }
    // on a veteran, moss along the tops of the great limbs
    if (ancient && depth <= 2 && detail > 0) {
      const nM = Math.round(len / (detail === 2 ? 0.1 : 0.3));
      for (let i = 0; i < nM; i++) {
        const q = at(lb, (i + Rf()) / nM);
        if (q.t[1] > 0.75) continue;
        const sd = norm(cross(q.t, UP)),
          b = (Rf() - 0.5) * 3.6,
          o = norm(along(mul(UP, Math.cos(b)), sd, Math.sin(b)));
        leafAt(fol, Rf, along(q.p, o, q.r * 0.92), o, (detail === 2 ? 0.2 : 0.34) * (0.7 + 0.6 * Rf()), 0, MOSS, 0, 0.7, clamp(0.5 + 0.5 * Math.cos(b) + (Rf() - 0.5) * 0.4));
      }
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
    if (depth === coreAt) coreOf(ends);
    if (depth === leavesAt) leaves(ends, depth);
    return ends;
  };

  const nLimb = Math.round(lerp(S.limbs[0], S.limbs[1], smooth(0.1, 0.8, age)));
  for (let i = 0; i < nLimb; i++) {
    const u = nLimb === 1 ? 0.5 : i / (nLimb - 1),
      t = lerp(clear, top, Math.pow(u, 0.85)) * (0.97 + 0.06 * R()),
      az0 = i * 2.39996 + (R() - 0.5) * 0.6,
      // a veteran keeps its low limbs clear of its face, where the hollow is
      az = ancient && u < 0.65 && Math.cos(az0) > 0.7 ? az0 + (Math.sin(az0) >= 0 ? 0.95 : -0.95) : az0,
      el = lerp(S.el[0], S.el[1], u) + (R() - 0.5) * 0.2,
      L = H * reach * lerp(1, 0.6, u * S.hold) * (0.8 + 0.4 * R()),
      tt = Math.min(T(t), part * 0.995);
    grow(st.pos(tt), [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)], Math.max(0.5, L), Math.max(0.01, st.rad(tt) * 0.55), 1, st.wind(tt));
  }
  // a veteran is "stag-headed": dead limbs stand bare out of the crown
  if (ancient)
    for (let i = 0, n = 2 + (Rc() < 0.5 ? 1 : 0); i < n; i++) {
      const az = Rc() * 6.283,
        tt = part * (0.7 + 0.3 * Rc()),
        lb = branch(R, st.pos(tt), az, 0.75 + 0.45 * Rc(), H * (0.32 + 0.2 * Rc()), { bend: 0.1, tipUp: 0.2, curl: (Rc() - 0.5) * 2, r0: st.rad(tt) * 0.3, r1: 0.03, w0: st.wind(tt), flex: 0.1, segs: 4, floor: 1.2 });
      tube(bark, lb, Math.max(3, tubeSides(1)), () => jit(DEAD, Rb, 0.06), { open: 0.95 });
      const q = at(lb, 0.5 + 0.2 * Rc()),
        l2 = branch(R, q.p, az + (Rc() < 0.5 ? 1.1 : -1.1), 0.8, H * 0.12, { bend: 0, tipUp: 0.2, curl: 0, r0: q.r * 0.6, r1: 0.02, w0: q.w, flex: 0.1, segs: 3, floor: 1.2 });
      tube(bark, l2, 3, () => jit(DEAD, Rb, 0.06), { open: 0.95 });
    }
  // the trunk's own end carries on as a limb
  grow(st.pos(part), norm(along(UP, flat(R() * 6.283), 0.25)), Math.max(0.5, (H - top * H) * 0.42), Math.max(0.012, st.rad(part) * 0.85), 1, st.wind(part));
  return [bark.done(detail === 2 || ancient), fol.done()];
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
  autumn: ["#9c6a2a", "#c4903c"],
  slim: 0.72,
};
const MAPLE: Spread = { ...OAK, height: 21, girth: [0.011, 0.02], clear: [0.18, 0.5], hold: 0.4, limbs: [4, 7], reach: [0.17, 0.12], el: [0.55, 1.15], fork: 0.55, ratio: 0.7, up: 0.45, gnarl: 0.35, sag: 0, leaf: "#527c2a", light: "#93b848", leafSize: 0.3, flatness: 0.55, bark: ["#7a7166", "#5e554c"], barkKind: "plates", autumn: ["#c8472a", "#ec8a32"], slim: 1 };
const BEECH: Spread = { ...OAK, height: 30, girth: [0.011, 0.021], clear: [0.2, 0.55], hold: 0.55, limbs: [4, 7], reach: [0.18, 0.12], el: [0.3, 1.1], fork: 0.5, ratio: 0.72, up: 0.3, gnarl: 0.3, sag: -0.1, leaf: "#55842c", light: "#93b646", leafSize: 0.26, flatness: 0.34, hang: 0.1, bark: ["#96988f", "#85867f"], barkKind: "smooth", twig: "#5a5650", autumn: ["#b9722a", "#e0aa3c"], slim: 0.62 };
const WILLOW: Spread = { ...OAK, height: 18, girth: [0.018, 0.034], clear: [0.1, 0.28], hold: 0.15, limbs: [3, 5], reach: [0.21, 0.16], el: [0.4, 1.0], fork: 0.7, ratio: 0.68, up: 0.1, gnarl: 0.6, sag: -0.3, leaf: "#789a40", light: "#a9c060", leafSize: 0.2, flatness: 0.45, hang: 0.85, weep: 5.5, bark: ["#6a5c4a", "#55493c"], twig: "#8a8a4a", autumn: ["#b9a83a", "#dccb52"], slim: 0.34 };
const POPLAR: Spread = { ...OAK, height: 27, girth: [0.009, 0.016], clear: [0.06, 0.3], hold: 0.92, limbs: [7, 12], reach: [0.27, 0.2], el: [1.18, 1.38], fork: 0.4, ratio: 0.3, up: 0.9, gnarl: 0.2, sag: 0, leaf: "#5e8a30", light: "#95b84a", leafSize: 0.2, flatness: 0.8, hang: 0.3, bark: ["#8f8c80", "#6b665c"], barkKind: "fissured", twig: "#6a6a55", depth: 3, side: 4, autumn: ["#d0a428", "#eecb44"], slim: 0.9 };
// A rowan: a small light tree, feathery leaves, red berries, and red itself in autumn.
const ROWAN: Spread = { ...OAK, height: 6.5, girth: [0.012, 0.02], clear: [0.2, 0.38], hold: 0.45, limbs: [3, 5], reach: [0.3, 0.22], el: [0.6, 1.15], fork: 0.5, ratio: 0.7, up: 0.4, gnarl: 0.4, sag: 0, leaf: "#5a8a34", light: "#90b54a", leafSize: 0.2, flatness: 0.5, hang: 0.3, bark: ["#8c867a", "#716c62"], barkKind: "smooth", twig: "#5a4a40", depth: 3, side: 2, autumn: ["#c5432a", "#ea8236"], berry: "#c7261c", slim: 0.42 };
// A Scots pine: a tall bare stem, grey and plated below and orange above, leaning, and a few
// crooked limbs near the top that carry flat clouds of needles.
const PINE: Spread = { ...OAK, height: 27, girth: [0.011, 0.019], clear: [0.45, 0.68], hold: 0.55, limbs: [3, 6], reach: [0.2, 0.14], el: [0.15, 0.9], fork: 0.65, ratio: 0.66, up: 0.35, gnarl: 0.9, sag: -0.05, leaf: "#3b5a3c", light: "#6e8d58", leafSize: 0.38, flatness: 0.28, hang: 0, bark: ["#7b6759", "#6a5a50"], barkKind: "plates", twig: "#b5683a", side: 1, autumn: ["#3b5a3c", "#6e8d58"], barkHigh: "#c8743c", lean: 0.1, slim: 0.3 };
// A veteran oak: the one tree a picture can be about. A huge short bole, hollow and mossed, great
// limbs reaching out low and level, and dead limbs standing out of the top.
const ANCIENT: Spread = { ...OAK, height: 15, girth: [0.062, 0.07], clear: [0.13, 0.13], hold: 0.12, limbs: [6, 8], reach: [0.3, 0.3], el: [0.02, 1.0], fork: 0.8, ratio: 0.62, up: 0.3, gnarl: 1, sag: -0.2, ancient: true };

export const oak: Model = (seed, P) => spreading(seed, P, OAK),
  maple: Model = (seed, P) => spreading(seed, P, MAPLE),
  beech: Model = (seed, P) => spreading(seed, P, BEECH),
  willow: Model = (seed, P) => spreading(seed, P, WILLOW),
  poplar: Model = (seed, P) => spreading(seed, P, POPLAR),
  rowan: Model = (seed, P) => spreading(seed, P, ROWAN),
  pine: Model = (seed, P) => spreading(seed, P, PINE),
  ancientOak: Model = (seed, P) => spreading(seed, P, ANCIENT);
