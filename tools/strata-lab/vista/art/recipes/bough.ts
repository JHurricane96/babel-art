// Trees with no balls in them. (Every earlier study built the crown from round lumps and shaded each
// like a ball: a head of broccoli. These have a different building block.)
//
//   boughs   The crown is a stack of flat, irregular layers of leaves, each on its own limb or twig:
//            broken on top, ragged underneath. No layer is shaded as a round thing. A layer is read
//            by its lit top, its dark underside, and the shade it casts on the layer below.
//   light    One light over the whole crown decides how bright a bough can get; within a bough the
//            light simply climbs from its underside to its top.
//   texture  Small leaf dabs of two to four pixels. Tones meet by scatter (light dabs thinning out
//            over the dark), never along a smooth contour; the same dabs serrate every edge.
//   shape    Limbs leave a leader at different heights and show between the layers, with air
//            between them. A species is a way of arranging limbs and boughs, a leaf ramp and a bark.
//
// The contract (see ../README.md): draw(H, seed) gives the sprite H px tall, in index mode as
// material x 8 + shade (1..6) with the bough's number in green (so autumn turns bough by bough),
// or in colour for the studio. Vista draws a tree once at 256 px and shrinks it by whole rows and
// columns, so everything is sized in "design pixels" of H / 128: at 256 px a leaf dab is a 2 x 2
// block, and the drawing shown at 128 px is the design itself.
import { M } from "../../../../../engine/strata/world";
import { type Img, isIndexMode, useRamps } from "../../draw";
import { LEAF_HEX } from "../../trees";
import { rampHex } from "../palette";

type V3 = [number, number, number];
type P2 = [number, number];
const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rng = (seed: number) => {
  // (Scrambled first: small neighbouring seeds must not start out alike, or every tree leans one way.)
  let s = (Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ (seed << 13)) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** Smooth noise along a line, 0..1. */
const vn = (x: number) => {
  const i = Math.floor(x),
    f = x - i,
    h = (n: number) => {
      const s = Math.sin(n * 127.1 + 31.7) * 43758.5453;
      return s - Math.floor(s);
    },
    t = f * f * (3 - 2 * f);
  return h(i) * (1 - t) + h(i + 1) * t;
};

// Screen space: x right, y DOWN, z toward the viewer. The sun is high, to the left, a little in front.
const SUN = norm([-0.45, -0.75, 0.48]);

const hex3 = (h: string) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
// Barks, six tones each, dark to light. (Leaves take their species' colour from Vista, through
// palette.ts; wood is ours.)
export const BARKS: Record<string, number[][]> = {
  timber: ["#160c13", "#2e1920", "#472a29", "#62402f", "#7e5637", "#9b6d42"].map(hex3), // plum in shade, warm in light
  pinebark: ["#1c0f10", "#38191a", "#59291b", "#7a4024", "#9b5b34", "#b98050"].map(hex3), // red-brown
  birchbark: ["#1b191f", "#46444b", "#817f85", "#b3b1b1", "#d9d6cf", "#efece2"].map(hex3), // chalk white
  beechbark: ["#1a1c1e", "#33383a", "#4f5653", "#6e756c", "#8f9486", "#b0b3a0"].map(hex3), // smooth grey, a little green
  greybark: ["#17131a", "#2c2529", "#463a38", "#615248", "#7d6c5a", "#9a8870"].map(hex3), // grey-brown
};

type Bough = { x: number; y: number; z: number; w: number; h: number; tilt: number; s: number };
type Seg = { a: P2; b: P2; ra: number; rb: number; s0: number; z: number; root?: boolean };
/** What a species gives the painter, besides its limbs and boughs. */
type Look = {
  leaf: string; // the leaf colour when Vista gives none (the studio)
  bark: string;
  aspect: number; // picture width over height
  sprigs: [number, number, number, number]; // at least, up to this many more; length from, to (design px)
  drips: [number, number, number, number]; // the same, for leaves hanging under a bough
  under: number; // how deep a bough's underside hangs, as a share of its height
  air: boolean; // ease overlapping boughs apart
  up?: boolean; // leaves point up, not down (poplar)
  marks?: "birch" | "pine";
  barkLight?: number; // how light the bark gets (default 0.72)
  dab?: "leaf" | "broad" | "needle" | "fine"; // the shape of a leaf mark (default "leaf")
  shadeDeep?: number; // how many tones a bough's cast shade takes off (default 2)
  dripWide?: boolean; // hanging strings two leaves wide
  holes?: number; // the biggest shut-in gap that is filled, in design pixels of area (default 20; a dense spire: more)
  lift?: number; // 0..1: how much light reaches the crown's lower and far parts anyway (tall narrow trees)
};
type Kit = {
  R: () => number;
  H: number;
  W: number;
  cx: number;
  segs: Seg[];
  boughs: Bough[];
  curve: (p0: P2, c: P2, p1: P2, n: number, r0: number, r1: number, z: number, s0?: number) => void;
  at: (p0: P2, c: P2, p1: P2, t: number) => P2;
  bough: (x: number, y: number, z: number, tilt: number, w: number, h: number) => void;
  roots: (foot: P2, tw: number, spread?: number) => void;
};

const LOOKS: Record<string, Look> = {
  oak: { leaf: "#4a7428", bark: "timber", aspect: 1.6, sprigs: [4, 4, 2.5, 6], drips: [3, 3, 2, 5], under: 0.38, air: true },
  pine: { leaf: "#2f4a2c", bark: "pinebark", aspect: 1.25, sprigs: [5, 4, 3, 6.5], drips: [1, 2, 2, 4], under: 0.3, air: true, barkLight: 0.76, marks: "pine", dab: "needle" },
  spruce: { leaf: "#24402f", bark: "timber", aspect: 0.95, sprigs: [1, 2, 2, 4], drips: [4, 4, 2.5, 6], under: 0.5, air: false, dab: "needle", lift: 0.3, holes: 40 },
  birch: { leaf: "#86a23e", bark: "birchbark", aspect: 1.1, sprigs: [1, 2, 2, 4], drips: [6, 5, 5, 12], under: 0.45, air: true, marks: "birch", barkLight: 1.05, dab: "fine" },
  beech: { leaf: "#3f6f2c", bark: "beechbark", aspect: 1.4, sprigs: [3, 3, 2.5, 5], drips: [3, 3, 2, 5], under: 0.35, air: true, barkLight: 0.78 },
  maple: { leaf: "#5a8a2e", bark: "greybark", aspect: 1.25, sprigs: [4, 4, 3, 6], drips: [2, 3, 2, 4], under: 0.38, air: true, dab: "broad" },
  fir: { leaf: "#2a4a38", bark: "greybark", aspect: 0.8, sprigs: [2, 2, 2, 4], drips: [1, 2, 2, 3], under: 0.35, air: false, dab: "needle", lift: 0.3, barkLight: 0.55, holes: 40 },
  larch: { leaf: "#7a9a40", bark: "timber", aspect: 1.0, sprigs: [1, 2, 2, 4], drips: [4, 3, 3, 7], under: 0.5, air: false, dab: "fine", lift: 0.25, holes: 70 },
  cypress: { leaf: "#2c4a34", bark: "greybark", aspect: 0.55, sprigs: [1, 2, 3, 6], drips: [0, 1, 2, 3], under: 0.4, air: false, up: true, shadeDeep: 1, lift: 0.08, dab: "fine", holes: 90 },
  juniper: { leaf: "#3a5a40", bark: "greybark", aspect: 1.0, sprigs: [2, 2, 3, 6], drips: [0, 1, 2, 3], under: 0.4, air: false, up: true, shadeDeep: 1, lift: 0.08, dab: "fine" },
  acacia: { leaf: "#6a8a3a", bark: "timber", aspect: 1.9, sprigs: [2, 3, 2, 4], drips: [1, 2, 2, 3], under: 0.3, air: true, dab: "fine" },
  "stone-pine": { leaf: "#3a5a30", bark: "pinebark", aspect: 1.5, sprigs: [4, 4, 3, 6], drips: [1, 2, 2, 4], under: 0.3, air: true, barkLight: 0.76, marks: "pine", dab: "needle" },
  olive: { leaf: "#7a8a5a", bark: "greybark", aspect: 1.4, sprigs: [3, 3, 2.5, 5], drips: [2, 3, 2, 4], under: 0.38, air: true, dab: "fine" },
  willow: { leaf: "#7a9a3a", bark: "greybark", aspect: 1.5, sprigs: [1, 2, 2, 4], drips: [12, 7, 14, 34], under: 0.5, air: true, dab: "fine", dripWide: true, holes: 36 },
  poplar: { leaf: "#5e8a30", bark: "timber", aspect: 0.75, sprigs: [2, 2, 4, 8], drips: [0, 1, 2, 3], under: 0.4, air: false, up: true, shadeDeep: 1, lift: 0.2, holes: 90 },
};

/**
 * A conical tree: one leader from the ground to its tip, and tiers of boughs up it, a left and a
 * right on each and now and then one in front over the trunk. Ranges are [least, how much more].
 */
function conical(
  { R, H, cx, curve, at, bough, roots }: Kit,
  p: {
    tw: [number, number]; // trunk half-width
    tiers: [number, number];
    reach: [number, number]; // how far the lowest tier reaches
    taper: number; // 1: a straight-sided cone; less: it holds its width higher
    droop: [number, number]; // a bough's tilt, outer end down (negative: turned up)
    thick: [number, number]; // a bough's height at the top of the tree, and how much more at the foot
    front: number; // one bough in front of the trunk every this many tiers
    top: number; // where the leader ends
    tuft: [number, number]; // the tip's own tuft: half-width and height
    lean: number;
  },
) {
  const tw = (p.tw[0] + p.tw[1] * R()) * H,
    lean = (R() - 0.5) * p.lean * H,
    foot: P2 = [cx - lean * 0.2, H * 0.95],
    top: P2 = [cx + lean, H * p.top],
    ctl: P2 = [cx + lean * (p.lean > 0.06 ? -0.4 : 0.3), H * 0.5];
  roots(foot, tw, 0.3);
  curve(foot, ctl, top, 10, tw * 1.1, tw * 0.12, -9, H * 0.05);
  const n = p.tiers[0] + Math.floor(R() * (p.tiers[1] + 1)),
    reach = (p.reach[0] + p.reach[1] * R()) * H,
    span = 0.86 - p.top - 0.075;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), // 0 the lowest tier, 1 the highest
      y = H * (0.86 - span * t) + (i ? (R() - 0.5) * 0.035 * H : 0),
      o = at(foot, ctl, top, clamp((H * 0.95 - y) / (H * (0.95 - p.top)))),
      // (The lowest tier a little short of the line, never flaring into a bell.)
      half = (0.035 * H + reach * Math.pow(1 - t, p.taper)) * (0.9 + 0.2 * R()) * (i === 0 ? 0.88 : 1),
      hh = (p.thick[0] + p.thick[1] * (1 - t)) * H;
    for (const sd of [-1, 1]) {
      const w = half * (0.55 + 0.15 * R()),
        bx = o[0] + sd * half * 0.55,
        by = y + (R() - 0.5) * 0.025 * H,
        z = (R() - 0.5) * 0.7;
      const tiltOf = p.droop[0] + p.droop[1] * R();
      bough(bx, by, z, sd * tiltOf, w, hh * (0.85 + 0.3 * R()));
      // (Its limb runs along the bough's own line, inside it: seen between tiers it would be a crossbar.)
      const ys = by + (o[0] - bx) * Math.tan(sd * tiltOf);
      curve([o[0], ys], [(o[0] + bx) / 2, (ys + by) / 2], [bx, by], 2, tw * 0.22, tw * 0.1, z - 0.05);
    }
    if (i % p.front === 0) bough(o[0] + (R() - 0.5) * half * 0.3, y - 0.014 * H, 0.75 + 0.2 * R(), (R() - 0.5) * 0.3, half * (0.5 + 0.12 * R()), hh * 1.1);
  }
  // (The tip: a small upright tuft over the leader's end.)
  bough(top[0], top[1] + 0.012 * H, 0.95, (R() - 0.5) * 0.2, p.tuft[0] * H, p.tuft[1] * H);
}

/**
 * A flame: a stem with short sprays swept steeply up along it, close in. A spindle, narrow at the
 * foot, widest part-way up, a point on top. (The poplar's block; cypress and juniper are made of it.)
 */
function flame(
  { R, H, curve, at, bough }: Kit,
  p: { foot: P2; top: P2; ctl: P2; tw: number; girth: number; n: number; bare: number; skip: number; steep: [number, number]; len: [number, number]; thick: [number, number]; fuller: number; z: number },
) {
  curve(p.foot, p.ctl, p.top, 8, p.tw, p.tw * 0.12, -9, H * 0.05);
  for (let i = 0; i < p.n; i++) {
    const t = (i + 0.5 * R()) / p.n,
      o = at(p.foot, p.ctl, p.top, p.bare + (1 - p.bare) * t * 0.97),
      sd = i % 2 ? 1 : -1,
      // (It swells quickly from its foot and draws slowly to the point.)
      half = 0.01 * H + p.girth * Math.pow(Math.sin(Math.PI * Math.pow(0.04 + 0.94 * t, 0.7)), 0.75) * (0.75 + 0.5 * R()) * (sd === p.fuller ? 1.15 : 0.85),
      w = (p.len[0] + p.len[1] * R()) * H * (0.6 + 0.5 * (half / (0.1 * H))),
      bx = o[0] + sd * half * 0.55,
      by = o[1] - w * 0.45,
      z = p.z + (R() - 0.5) * 1.0;
    if (R() < p.skip) continue;
    bough(bx, by, z, -sd * (p.steep[0] + p.steep[1] * R()), w, (p.thick[0] + p.thick[1] * R()) * H);
    if (i % 2 === 0) bough(o[0] + (R() - 0.5) * half * 0.5, o[1] - w * 0.5, p.z + 0.7 + 0.25 * R(), -1.45 + (R() - 0.5) * 0.3, w * 0.9, (p.thick[0] + p.thick[1] * R()) * H * 0.9);
  }
  // (The point: stout enough to survive the shrink to small sizes, or the tree's height would jump.)
  bough(p.top[0], p.top[1] + 0.015 * H, p.z + 0.95, -1.5, Math.max(0.035 * H, p.girth * 0.55), p.thick[0] * H * 1.3);
}

/**
 * A tree that forks: a trunk to a fork, a leader on from it, limbs leaving the leader at different
 * heights with a bough at the end of each, one along it and one on a twig, and boughs over the
 * leader's tip. Ranges are [least, how much more]. (What the oak does, with everything adjustable.)
 */
function forked(
  { R, H, cx, curve, at, bough, roots }: Kit,
  p: {
    tw: [number, number];
    lean: [number, number];
    fork: [number, number]; // how far down the picture the trunk divides
    tip: [number, number]; // where the leader ends
    limbs: [number, number];
    angle: [number, number]; // a limb's angle from straight up: the lowest limb, the highest
    len: [number, number];
    lenUp: number; // how much shorter the highest limbs are
    rise: number; // how much of a limb's climb it keeps (less: flatter)
    ctl: [number, number, number]; // the limb's bend: out, up (shares of its reach) and an extra lift
    w: [number, number];
    h: [number, number];
    tilt: number; // a bough's droop at its outer end
    mid: boolean;
    twig: boolean;
    tops: [number, number];
    topSpread: number;
    cover?: boolean; // a bough in front of the leader where each limb leaves it (a dense crown hides its stem)
    flat?: [number, number]; // every bough at one level (and how much they stray): an umbrella
    roots?: number;
    sway?: number; // how far the trunk swings out before the fork
    limbW?: number;
  },
) {
  const tw = (p.tw[0] + p.tw[1] * R()) * H,
    lean = (R() < 0.5 ? -1 : 1) * (p.lean[0] + p.lean[1] * R()) * H,
    foot: P2 = [cx - lean * 0.6, H * 0.94],
    fork: P2 = [cx + lean * 0.4, (p.fork[0] + p.fork[1] * R()) * H],
    tip: P2 = [cx + lean * 0.1 + (R() - 0.5) * 0.06 * H, (p.tip[0] + p.tip[1] * R()) * H],
    bend: P2 = [fork[0] - lean * 1.1, (fork[1] + tip[1]) / 2],
    W1 = () => (p.w[0] + p.w[1] * R()) * H,
    H1 = () => (p.h[0] + p.h[1] * R()) * H,
    // (An umbrella's boughs all lie near one level, a little lower toward its edge.)
    level = (x: number, y: number) => (p.flat ? (p.flat[0] + (R() - 0.5) * p.flat[1]) * H + Math.abs(x - tip[0]) * 0.08 : y);
  roots(foot, tw, p.roots ?? 1);
  curve(foot, [cx + lean * (p.sway ?? 1), (foot[1] + fork[1]) / 2 + 0.04 * H], fork, 6, tw * 1.25, tw * 0.9, -9, H * 0.06);
  curve(fork, bend, tip, 5, tw * 0.9, tw * 0.3, -8, H * 0.4);
  const n = p.limbs[0] + Math.floor(R() * (p.limbs[1] + 1)),
    big = 0.88 + 0.24 * R(); // this tree's reach
  let sd = R() < 0.5 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    // (Mostly side to side up the leader, but not by rule: a strict alternation is a fishbone.)
    if (R() < 0.8) sd = -sd;
    const up = (i + 0.6 * R()) / n,
      o = at(fork, bend, tip, up * 0.85),
      a = sd * (p.angle[0] + (p.angle[1] - p.angle[0]) * up + (R() - 0.5) * 0.4),
      len = (p.len[0] + p.len[1] * R()) * H * (1 - p.lenUp * up) * big,
      ex = o[0] + Math.sin(a) * len,
      end: P2 = [ex, level(ex, o[1] - Math.cos(a) * len * p.rise - 0.03 * H) + (p.flat ? 0.03 * H : 0)],
      ctl: P2 = [o[0] + Math.sin(a) * len * p.ctl[0], Math.min(o[1], o[1] - Math.cos(a) * len * p.ctl[1] - p.ctl[2] * H)],
      z = (i % 2 ? 0.6 : -0.6) * (0.4 + 0.6 * R());
    bough(end[0], end[1] - 0.02 * H, z, p.tilt * sd + (R() - 0.5) * 0.15, W1(), H1());
    const mid = at(o, ctl, end, 0.6);
    if (p.mid) bough(mid[0] + (R() - 0.5) * 0.05 * H, level(mid[0], mid[1] - 0.05 * H), z + 0.3 * (R() - 0.3), p.tilt * sd, W1() * 0.9, H1() * 0.9);
    // (Under a flat roof the limbs stand bare against the sky their whole length: stouter to the
    // end, or they break into dashes when the tree is small.)
    curve(o, ctl, end, 5, tw * ((p.limbW ?? 0.6) - 0.2 * up), tw * (p.flat ? 0.4 : 0.26), z - 0.05);
    if (p.cover && i > 0) bough(o[0] + sd * 0.02 * H, o[1] - 0.045 * H, 0.6 + 0.3 * R(), p.tilt * sd * 0.5, W1() * 0.8, H1() * 0.9);
    if (p.twig) {
      const b = a + (R() < 0.5 ? -1 : 1) * (0.5 + 0.5 * R()),
        t2 = (0.1 + 0.07 * R()) * H,
        tx = mid[0] + Math.sin(b) * t2,
        te: P2 = [tx, level(tx, mid[1] - Math.cos(b) * t2 * 0.8 - 0.02 * H) + (p.flat ? 0.03 * H : 0)],
        tz = z + (R() - 0.5) * 0.6;
      bough(te[0], te[1] - 0.015 * H, tz, p.tilt * Math.sign(Math.sin(b)), W1() * 0.8, H1() * 0.8);
      curve(mid, [(mid[0] + te[0]) / 2, Math.min(mid[1], te[1]) - 0.01 * H], te, 3, tw * (p.flat ? 0.36 : 0.26), tw * (p.flat ? 0.3 : 0.15), Math.min(z, tz) - 0.05);
    }
  }
  const nT = p.tops[0] + Math.floor(R() * (p.tops[1] + 1));
  for (let i = 0; i < nT; i++) {
    const x = tip[0] + ((i + 0.5) / nT - 0.5) * p.topSpread * H + (R() - 0.5) * 0.06 * H,
      y = level(x, tip[1] - (0.1 + 0.08 * R()) * H + Math.abs(x - tip[0]) * 0.3);
    bough(x, y, 0.2 + 0.8 * R(), ((x - tip[0]) / (0.4 * H)) * p.tilt, W1() * 1.05, H1() * 1.05);
    // (Under a flat roof a twig from the tip would run level like a wire: there the roof's own
    // overlapping boughs join it to the limbs.)
    if (!p.flat) curve(tip, [(tip[0] + x) / 2, Math.max(tip[1], y + 0.04 * H)], [x, y + 0.035 * H], 3, tw * 0.3, tw * 0.14, -0.9);
  }
}

/** How each species arranges its trunk, limbs and boughs. */
const BUILD: Record<string, (k: Kit) => void> = {
  // An oak: a stout leaning trunk carrying on up as a bending leader; heavy limbs, the lowest
  // longest and flattest; broad boughs at their ends, along them and on twigs; a wide crown.
  oak({ R, H, cx, curve, at, bough, roots }) {
    const tw = (0.029 + 0.007 * R()) * H, // slim: a thick stalk under a crown is a vegetable
      lean = (R() < 0.5 ? -1 : 1) * (0.02 + 0.07 * R()) * H,
      foot: P2 = [cx - lean * 0.6, H * 0.94],
      fork: P2 = [cx + lean * 0.4, (0.66 + 0.07 * R()) * H],
      tip: P2 = [cx + lean * 0.1 + (R() - 0.5) * 0.06 * H, (0.36 + 0.05 * R()) * H],
      bend: P2 = [fork[0] - lean * 1.1, (fork[1] + tip[1]) / 2],
      W1 = () => (0.105 + 0.07 * R()) * H,
      H1 = () => (0.05 + 0.03 * R()) * H;
    roots(foot, tw);
    curve(foot, [cx + lean, H * 0.84], fork, 6, tw * 1.25, tw * 0.9, -9, H * 0.06);
    curve(fork, bend, tip, 5, tw * 0.9, tw * 0.3, -8, H * 0.4);
    const nL = 5 + Math.floor(R() * 3),
      first = R() < 0.5 ? 0 : 1; // which side the lowest limb is on
    for (let i = 0; i < nL; i++) {
      const up = (i + 0.3 * R()) / nL, // 0 at the fork, toward 1 at the leader's tip
        o = at(fork, bend, tip, up * 0.85),
        a = ((i + first) % 2 ? 1 : -1) * (1.3 - 0.8 * up + (R() - 0.5) * 0.3), // from straight up: left is negative
        len = (0.26 + 0.16 * R()) * H * (1 - 0.45 * up),
        end: P2 = [o[0] + Math.sin(a) * len, o[1] - Math.cos(a) * len * 0.8 - 0.05 * H],
        ctl: P2 = [o[0] + Math.sin(a) * len * 0.55, o[1] - Math.cos(a) * len * 0.2 - 0.01 * H],
        z = (i % 2 ? 0.6 : -0.6) * (0.4 + 0.6 * R()),
        tl = (s: number) => 0.3 * Math.sin(a) * s + (R() - 0.5) * 0.15;
      bough(end[0], end[1] - 0.02 * H, z, tl(1), W1(), H1());
      const mid = at(o, ctl, end, 0.6);
      bough(mid[0] + (R() - 0.5) * 0.05 * H, mid[1] - 0.05 * H, z + 0.3 * (R() - 0.3), tl(1), W1() * 0.9, H1() * 0.9);
      curve(o, ctl, end, 5, tw * (0.6 - 0.2 * up), tw * 0.2, z - 0.05);
      const b = a + (R() < 0.5 ? -1 : 1) * (0.5 + 0.5 * R()),
        t2 = (0.1 + 0.07 * R()) * H,
        te: P2 = [mid[0] + Math.sin(b) * t2, mid[1] - Math.cos(b) * t2 * 0.8 - 0.02 * H],
        tz = z + (R() - 0.5) * 0.6;
      bough(te[0], te[1] - 0.015 * H, tz, 0.3 * Math.sin(b), W1() * 0.8, H1() * 0.8);
      curve(mid, [(mid[0] + te[0]) / 2, mid[1] - 0.01 * H], te, 3, tw * 0.26, tw * 0.15, Math.min(z, tz) - 0.05);
    }
    const nT = 3 + Math.floor(R() * 2);
    for (let i = 0; i < nT; i++) {
      const x = tip[0] + ((i + 0.5) / nT - 0.5) * 0.4 * H + (R() - 0.5) * 0.06 * H,
        y = tip[1] - (0.1 + 0.08 * R()) * H + Math.abs(x - tip[0]) * 0.3;
      bough(x, y, 0.2 + 0.8 * R(), ((x - tip[0]) / (0.4 * H)) * 0.3, W1() * 1.05, H1() * 1.05);
      curve(tip, [(tip[0] + x) / 2, tip[1] - 0.04 * H], [x, y + 0.02 * H], 3, tw * 0.3, tw * 0.14, -0.9);
    }
  },

  // A Scots pine: a tall bare trunk, red-orange, bending once; short limbs only near the top, each
  // sagging and then turning up into a wide, thin plate of needles.
  pine({ R, H, cx, curve, at, bough, roots }) {
    const tw = (0.03 + 0.006 * R()) * H,
      lean = (R() < 0.5 ? -1 : 1) * (0.03 + 0.06 * R()) * H,
      foot: P2 = [cx - lean * 0.5, H * 0.94],
      top: P2 = [cx + lean * 0.6, (0.13 + 0.04 * R()) * H],
      knee: P2 = [cx + lean * 1.3, H * 0.55];
    roots(foot, tw, 0.8);
    curve(foot, knee, top, 10, tw * 1.2, tw * 0.32, -9, H * 0.06);
    const n = 4 + Math.floor(R() * 4),
      first = R() < 0.5 ? 0 : 1;
    for (let i = 0; i < n; i++) {
      const tt = (i + 0.4 * R()) / n, // 0 at the lowest limb, toward 1 at the top
        o = at(foot, knee, top, 0.52 + 0.43 * tt),
        a = ((i + first) % 2 ? 1 : -1) * (1.25 - 0.5 * tt + (R() - 0.5) * 0.2),
        len = (0.15 + 0.14 * R()) * H * (1 - 0.45 * tt),
        end: P2 = [o[0] + Math.sin(a) * len, o[1] - Math.cos(a) * len * 0.55 - (0.01 + 0.05 * R()) * H],
        ctl: P2 = [o[0] + Math.sin(a) * len * (0.35 + 0.3 * R()), o[1] + (R() - 0.3) * 0.03 * H],
        z = (i % 2 ? 0.6 : -0.6) * (0.4 + 0.6 * R()),
        w = (0.11 + 0.06 * R()) * H * (1 - 0.3 * tt);
      bough(end[0], end[1] - 0.012 * H, z, 0.12 * Math.sin(a) + (R() - 0.5) * 0.12, w, (0.04 + 0.02 * R()) * H);
      const mid = at(o, ctl, end, 0.55);
      bough(mid[0], mid[1] - 0.045 * H, z - 0.25, 0.1 * Math.sin(a), w * 0.7, (0.035 + 0.015 * R()) * H);
      curve(o, ctl, end, 5, tw * (0.62 - 0.2 * tt), tw * 0.16, z - 0.05);
    }
    bough(top[0] + (R() - 0.5) * 0.03 * H, top[1] - 0.02 * H, 0.9, (R() - 0.5) * 0.2, (0.1 + 0.04 * R()) * H, (0.045 + 0.02 * R()) * H);
  },

  // A spruce: one straight leader to a point; tier on tier of boughs drooping outward, widest at
  // the foot, each tier a left, a right and one in front over the trunk.
  spruce: (k) => conical(k, { tw: [0.026, 0.005], tiers: [8, 5], reach: [0.17, 0.12], taper: 0.85, droop: [0.36, 0.16], thick: [0.03, 0.024], front: 1, top: 0.085, tuft: [0.026, 0.034], lean: 0.04 }),
  // A fir: narrower and neater than a spruce; its tiers level, their tips turned a little up; it
  // holds its width higher and ends in a blunt top.
  fir: (k) => conical(k, { tw: [0.03, 0.006], tiers: [10, 4], reach: [0.12, 0.07], taper: 0.65, droop: [-0.12, 0.34], thick: [0.042, 0.024], front: 1, top: 0.07, tuft: [0.028, 0.03], lean: 0.05 }),
  // A larch: open and thin. Few tiers, far apart, long and hanging, with strings of fine needles
  // under them; the trunk shows between the tiers, and the tip nods.
  larch: (k) => conical(k, { tw: [0.024, 0.005], tiers: [9, 3], reach: [0.19, 0.07], taper: 1.0, droop: [0.42, 0.2], thick: [0.022, 0.012], front: 1, top: 0.07, tuft: [0.022, 0.03], lean: 0.1 }),

  // A beech: a smooth grey trunk, nearly straight, carrying on as a leader almost to the top; many
  // limbs, level low down and rising higher up, each arching over; wide thin boughs in tiers,
  // the lowest sweeping down at their ends. A tall dome.
  beech({ R, H, cx, curve, at, bough, roots }) {
    const tw = (0.036 + 0.008 * R()) * H,
      lean = (R() < 0.5 ? -1 : 1) * (0.01 + 0.04 * R()) * H,
      foot: P2 = [cx - lean * 0.5, H * 0.94],
      fork: P2 = [cx + lean * 0.3, (0.66 + 0.07 * R()) * H],
      tip: P2 = [cx + lean + (R() - 0.5) * 0.05 * H, (0.19 + 0.06 * R()) * H],
      bend: P2 = [fork[0] + (R() - 0.5) * 0.07 * H, (fork[1] + tip[1]) / 2];
    roots(foot, tw, 0.9);
    curve(foot, [cx, H * 0.84], fork, 5, tw * 1.2, tw * 0.95, -9, H * 0.06);
    curve(fork, bend, tip, 6, tw * 0.95, tw * 0.25, -8, H * 0.3);
    const n = 9 + Math.floor(R() * 3);
    let sd = R() < 0.5 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      if (R() < 0.8) sd = -sd;
      const up = (i + 0.6 * R()) / n,
        o = at(fork, bend, tip, up * 0.92),
        a = sd * (1.45 - 0.75 * up + (R() - 0.5) * 0.3),
        // (A dome: the limbs longest a third of the way up.)
        len = (0.19 + 0.15 * Math.sin(Math.PI * (0.22 + 0.6 * up))) * H * (0.88 + 0.24 * R()),
        end: P2 = [o[0] + Math.sin(a) * len, o[1] - Math.cos(a) * len * 0.7 + 0.03 * H * (1 - up)],
        ctl: P2 = [o[0] + Math.sin(a) * len * 0.5, o[1] - Math.cos(a) * len * 0.5 - 0.035 * H],
        z = (i % 2 ? 0.6 : -0.6) * (0.4 + 0.6 * R()),
        w = (0.1 + 0.06 * R()) * H;
      bough(end[0], end[1] - 0.012 * H, z, sd * (0.3 + 0.12 * R()), w, (0.05 + 0.025 * R()) * H);
      const mid = at(o, ctl, end, 0.5),
        near = at(o, ctl, end, 0.18);
      bough(mid[0], mid[1] - 0.03 * H, z + 0.3 * (R() - 0.3), sd * 0.15, w * 0.95, (0.05 + 0.025 * R()) * H);
      // (One close in, in front of the leader: a beech shows little of its trunk inside the crown.)
      if (i > 2) bough(near[0] - sd * 0.02 * H, near[1] - 0.035 * H, 0.5 + 0.4 * R(), sd * 0.1, w * 0.8, (0.045 + 0.02 * R()) * H);
      curve(o, ctl, end, 5, tw * (0.5 - 0.18 * up), tw * 0.15, z - 0.05);
    }
    for (let i = 0; i < 2; i++) bough(tip[0] + (i - 0.5) * 0.09 * H + (R() - 0.5) * 0.03 * H, tip[1] + (R() - 0.3) * 0.03 * H, 0.5 + 0.4 * R(), (i - 0.5) * 0.4, (0.07 + 0.03 * R()) * H, (0.04 + 0.02 * R()) * H);
  },

  // A maple: a short trunk and a tall leader hidden in leaves; many limbs sweeping up; a full crown,
  // taller than it is wide, of thick big-leaved boughs. (The oak is wide and open and shows its
  // limbs; the maple is tall and full and hides them.)
  maple: (k) =>
    forked(k, { tw: [0.032, 0.007], lean: [0.01, 0.04], fork: [0.76, 0.04], tip: [0.2, 0.05], limbs: [8, 3], angle: [1.05, 0.3], len: [0.2, 0.08], lenUp: 0.4, rise: 0.85, ctl: [0.6, 0.3, 0], w: [0.09, 0.05], h: [0.06, 0.03], tilt: 0.25, mid: true, twig: true, tops: [2, 2], topSpread: 0.25, roots: 1, sway: 0.5, cover: true }),

  // A birch: a slender white trunk in a slow S; thin limbs sweeping up and arching over; small
  // boughs at their ends with long strings of leaves hanging from them.
  birch({ R, H, cx, curve, at, bough, roots }) {
    const tw = (0.019 + 0.004 * R()) * H,
      lean = (R() < 0.5 ? -1 : 1) * (0.04 + 0.05 * R()) * H,
      foot: P2 = [cx - lean * 0.5, H * 0.95],
      top: P2 = [cx + lean * 0.5, (0.1 + 0.04 * R()) * H],
      knee: P2 = [cx + lean * 1.1, H * 0.55];
    roots(foot, tw, 0.55);
    curve(foot, knee, top, 10, tw * 1.15, tw * 0.25, -9, H * 0.05);
    const n = 6 + Math.floor(R() * 4),
      first = R() < 0.5 ? 0 : 1;
    for (let i = 0; i < n; i++) {
      const tt = (i + 0.4 * R()) / n,
        o = at(foot, knee, top, 0.42 + 0.53 * tt),
        a = ((i + first) % 2 ? 1 : -1) * (0.95 - 0.4 * tt + (R() - 0.5) * 0.25),
        len = (0.17 + 0.08 * R()) * H * (1 - 0.45 * tt),
        end: P2 = [o[0] + Math.sin(a) * len, o[1] - Math.cos(a) * len * 0.75],
        ctl: P2 = [o[0] + Math.sin(a) * len * 0.35, o[1] - Math.cos(a) * len * 0.65],
        z = (i % 2 ? 0.6 : -0.6) * (0.4 + 0.6 * R()),
        w = (0.06 + 0.04 * R()) * H;
      bough(end[0], end[1] - 0.005 * H, z, 0.4 * Math.sign(a) + (R() - 0.5) * 0.15, w, (0.035 + 0.02 * R()) * H);
      const mid = at(o, ctl, end, 0.6);
      bough(mid[0], mid[1] - 0.03 * H, z - 0.2, 0.25 * Math.sign(a), w * 0.8, (0.03 + 0.015 * R()) * H);
      curve(o, ctl, end, 5, tw * 0.42, tw * 0.16, z - 0.05);
    }
    bough(top[0], top[1] - 0.01 * H, 0.9, (R() - 0.5) * 0.3, (0.055 + 0.03 * R()) * H, (0.035 + 0.02 * R()) * H);
  },

  // A Lombardy poplar: one straight leader; short limbs all the way up it, every one swept steeply
  // upward close to the trunk. The boughs are long thin sprays standing nearly upright, so the crown
  // is a spindle of upward streaks: narrow at the foot, widest a third of the way up, a point on top.
  poplar({ R, H, cx, curve, at, bough, roots }) {
    const tw = (0.02 + 0.004 * R()) * H,
      lean = (R() - 0.5) * 0.07 * H,
      foot: P2 = [cx - lean * 0.3, H * 0.95],
      top: P2 = [cx + lean * 0.7, (0.06 + 0.12 * R()) * H],
      ctl: P2 = [cx + lean * 0.6, H * 0.5];
    roots(foot, tw, 0.25);
    curve(foot, ctl, top, 10, tw * 1.2, tw * 0.12, -9, H * 0.05);
    const n = 22 + Math.floor(R() * 8),
      girth = (0.072 + 0.06 * R()) * H,
      base = 0.87 + 0.035 * R(), // how low the leaves start: nearly at the ground
      fuller = R() < 0.5 ? -1 : 1; // the side that carries more
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5 * R()) / n,
        y = H * (base - (base - top[1] / H - 0.06) * t),
        o = at(foot, ctl, top, clamp((H * 0.95 - y) / (H * 0.95 - top[1]))),
        // (A spindle: it swells quickly from the foot and draws slowly to the point.)
        sd = i % 2 ? 1 : -1,
        half = 0.018 * H + girth * Math.pow(Math.sin(Math.PI * Math.pow(0.04 + 0.94 * t, 0.7)), 0.75) * (0.75 + 0.5 * R()) * (sd === fuller ? 1.15 : 0.85),
        w = (0.05 + 0.035 * R()) * H * (0.6 + 0.5 * (half / (0.1 * H))), // its length, standing up
        steep = 1.12 + 0.22 * R(),
        bx = o[0] + sd * half * 0.55,
        by = y - w * 0.45,
        z = (R() - 0.5) * 1.2;
      if (R() < 0.1) continue; // (a spray missing: a notch in the outline)
      bough(bx, by, z, -sd * steep, w, (0.022 + 0.012 * R()) * H);
      curve([o[0], y + 0.02 * H], [o[0] + sd * half * 0.3, y], [bx, by + w * 0.3], 3, tw * 0.32, tw * 0.12, z < 0 ? -5 : z - 0.05);
      // (And every so often one up the middle, in front: the trunk shows in glimpses, not as a stripe.)
      if (i % 2 === 0) bough(o[0] + (R() - 0.5) * half * 0.5, y - w * 0.5, 0.7 + 0.25 * R(), -1.45 + (R() - 0.5) * 0.3, w * 0.9, (0.02 + 0.01 * R()) * H);
    }
    // (The point: stout enough to survive the shrink to small sizes, or the tree's height would jump.)
    bough(top[0], top[1] + 0.02 * H, 0.95, -1.5, Math.max(0.04 * H, girth * 0.5), 0.028 * H);
    // Often a second stem beside the first, shorter, with its own point: two spires, not one column.
    if (R() < 0.55) {
      const s2 = -fuller,
        f2: P2 = [foot[0] + s2 * 0.02 * H, H * 0.9],
        t2: P2 = [top[0] + s2 * (0.07 + 0.04 * R()) * H, top[1] + (0.2 + 0.2 * R()) * H],
        c2: P2 = [f2[0] + s2 * 0.05 * H, (f2[1] + t2[1]) / 2];
      curve(f2, c2, t2, 6, tw * 0.6, tw * 0.1, -9);
      const m = 9 + Math.floor(R() * 5);
      for (let i = 0; i < m; i++) {
        const t = (i + 0.5 * R()) / m,
          o = at(f2, c2, t2, 0.15 + 0.85 * t),
          half = 0.008 * H + girth * 0.45 * Math.pow(Math.sin(Math.PI * Math.pow(0.05 + 0.93 * t, 0.7)), 0.75),
          sd = i % 2 ? 1 : -1,
          w = (0.04 + 0.025 * R()) * H;
        bough(o[0] + sd * half * 0.55, o[1] - w * 0.4, -0.3 + (R() - 0.5) * 0.4, -sd * (1.15 + 0.2 * R()), w, (0.02 + 0.01 * R()) * H);
      }
      bough(t2[0], t2[1], 0.2, -1.5, 0.035 * H, 0.015 * H);
    }
    // The point: one last spray straight up from the leader's tip.
    bough(top[0], top[1] + 0.01 * H, 0.95, -1.5, 0.045 * H, 0.018 * H);
  },

  // An Italian cypress: one flame, very narrow and dense, dark, leafy to the ground.
  cypress(k) {
    const { R, H, cx, roots } = k,
      tw = (0.02 + 0.004 * R()) * H,
      lean = (R() - 0.5) * 0.05 * H,
      foot: P2 = [cx - lean * 0.3, H * 0.95];
    roots(foot, tw, 0.2);
    flame(k, { foot, top: [cx + lean * 0.7, (0.04 + 0.2 * R() * R()) * H], ctl: [cx + lean * 0.6, H * 0.5], tw: tw * 1.2, girth: (0.045 + 0.035 * R()) * H, n: 28 + Math.floor(R() * 8), bare: 0.1, skip: 0.03, steep: [1.25, 0.15], len: [0.05, 0.03], thick: [0.022, 0.012], fuller: R() < 0.5 ? -1 : 1, z: 0 });
  },

  // A juniper: two or three flames of different heights leaning apart from one twisted foot, the
  // wood bare and showing low down.
  juniper(k) {
    const { R, H, cx, roots } = k,
      tw = (0.026 + 0.006 * R()) * H,
      n = 2 + Math.floor(R() * 2),
      side = R() < 0.5 ? -1 : 1;
    roots([cx, H * 0.95], tw, 0.3);
    for (let i = 0; i < n; i++) {
      // (The tallest first, upright; the others shorter, leaning further out to either side.)
      const out = i === 0 ? side * 0.03 : (i % 2 ? -side : side) * (0.12 + 0.1 * R()),
        topY = i === 0 ? 0.08 + 0.08 * R() : 0.3 + 0.25 * R(),
        foot: P2 = [cx + out * 0.12 * H, H * 0.95],
        top: P2 = [cx + out * H, topY * H],
        // (Out early and then up: an arc that keeps to its own side.)
        ctl: P2 = [cx + out * H * (0.75 + 0.2 * R()), H * (0.72 + 0.08 * R())];
      flame(k, { foot, top, ctl, tw: tw * (i ? 0.8 : 1.15), girth: (0.06 + 0.04 * R()) * H * (i ? 0.8 : 1), n: Math.round((16 + 6 * R()) * (1 - topY)), bare: 0.2 + 0.12 * R(), skip: 0.08, steep: [1.0, 0.3], len: [0.05, 0.035], thick: [0.026, 0.014], fuller: out > 0 ? 1 : -1, z: i ? -0.4 : 0.2 });
    }
  },

  // An umbrella acacia: a leaning trunk dividing into a few limbs that spread up and out to one
  // level, and there a wide, thin, flat roof of fine leaves; open underneath.
  acacia: (k) =>
    forked(k, { tw: [0.028, 0.006], lean: [0.03, 0.07], fork: [0.58, 0.08], tip: [0.32, 0.05], limbs: [4, 2], angle: [1.2, 0.55], len: [0.36, 0.12], lenUp: 0.3, rise: 0.8, ctl: [0.4, 0.45, 0], w: [0.17, 0.08], h: [0.045, 0.02], tilt: 0.06, mid: true, twig: false, tops: [4, 2], topSpread: 0.8, flat: [0.2, 0.05], roots: 0.9, limbW: 0.72 }),

  // A stone pine: a tall bare red trunk; limbs fanning from high up into a wide, shallow dome,
  // flat underneath: an umbrella of needles.
  "stone-pine": (k) =>
    forked(k, { tw: [0.03, 0.006], lean: [0.02, 0.05], fork: [0.36, 0.06], tip: [0.15, 0.04], limbs: [5, 2], angle: [1.0, 0.3], len: [0.27, 0.08], lenUp: 0.35, rise: 0.5, ctl: [0.5, 0.2, 0], w: [0.11, 0.06], h: [0.05, 0.025], tilt: 0.12, mid: true, twig: false, tops: [3, 2], topSpread: 0.42, roots: 0.8, sway: 0.6 }),

  // An olive: a short, thick, twisted trunk; many small limbs; a loose, airy crown of small boughs
  // of fine grey-green leaves.
  olive: (k) =>
    forked(k, { tw: [0.04, 0.01], lean: [0.03, 0.06], fork: [0.72, 0.05], tip: [0.42, 0.06], limbs: [4, 2], angle: [1.25, 0.35], len: [0.2, 0.16], lenUp: 0.3, rise: 0.8, ctl: [0.55, 0.25, 0.01], w: [0.07, 0.04], h: [0.04, 0.02], tilt: 0.2, mid: true, twig: true, tops: [3, 2], topSpread: 0.36, roots: 1.2, sway: 1.7, limbW: 0.5 }),

  // A weeping willow: a stout leaning trunk; limbs that rise and arch over; small boughs along
  // their tops, and from every bough long strings of narrow leaves hanging nearly to the ground.
  willow: (k) =>
    forked(k, { tw: [0.036, 0.008], lean: [0.03, 0.06], fork: [0.6, 0.06], tip: [0.3, 0.05], limbs: [5, 2], angle: [1.1, 0.45], len: [0.3, 0.1], lenUp: 0.3, rise: 0.6, ctl: [0.45, 1.0, 0.03], w: [0.09, 0.05], h: [0.035, 0.02], tilt: 0.35, mid: true, twig: true, tops: [3, 2], topSpread: 0.4, roots: 1, cover: true }),
};

export const BOUGH_KINDS = Object.keys(LOOKS);

export function boughTree(H: number, seed: number, species = "oak", o: { leaf?: string } = {}): Img {
  const look = LOOKS[species],
    R = rng(seed + species.length * 101),
    W = Math.round(H * look.aspect),
    cx = W / 2,
    u1 = H / 128, // one "design pixel": everything is sized for a 128 px tree and scales from it
    shade = new Uint8Array(W * H), // 0 = empty, else 1 + index
    kind = new Uint8Array(W * H), // 1 leaf, 2 wood
    owner = new Int16Array(W * H).fill(-1);

  // ---------- structure ----------
  const segs: Seg[] = [],
    boughs: Bough[] = [];
  const at = (p0: P2, c: P2, p1: P2, t: number): P2 => [(1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * c[0] + t * t * p1[0], (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * c[1] + t * t * p1[1]];
  const curve = (p0: P2, c: P2, p1: P2, n: number, r0: number, r1: number, z: number, s0 = 0) => {
    let prev = p0,
      s = s0;
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        q = at(p0, c, p1, t);
      segs.push({ a: prev, b: q, ra: r0 + (r1 - r0) * ((i - 1) / n), rb: r0 + (r1 - r0) * t, s0: s, z });
      s += Math.hypot(q[0] - prev[0], q[1] - prev[1]);
      prev = q;
    }
  };
  let footX = cx;
  const roots = (foot: P2, tw: number, spread = 1) => {
    footX = foot[0];
    segs.push({ a: [foot[0], H + tw], b: foot, ra: tw * (1.2 + 0.6 * spread), rb: tw * 1.15, s0: 0, z: -9, root: true });
    // (Roots: one or two a side, each its own length and angle; no two feet the same.)
    if (spread >= 0.5)
      for (const sd of [-1, 1])
        for (let k = 0, nr = 1 + (spread >= 0.9 && R() < 0.45 ? 1 : 0); k < nr; k++)
        segs.push({ a: [foot[0] + sd * tw * 0.4, H * (0.945 + 0.015 * k)], b: [foot[0] + sd * tw * (1.2 + (0.8 + 1.6 * R()) * spread * (k ? 0.6 : 1)), H + tw * (0.1 + 0.4 * R())], ra: tw * (0.85 - 0.25 * k), rb: tw * 0.35, s0: 0, z: -9 + 0.01 * k, root: true });
  };
  const bough = (x: number, y: number, z: number, tilt: number, w: number, h: number) => void boughs.push({ x, y, z, w, h, tilt, s: R() * 50 });
  BUILD[species]({ R, H, W, cx, segs, boughs, curve, at, bough, roots });

  // Air between the layers: two boughs lying nearly on top of each other are eased apart, one up
  // and one down, so the crown keeps gaps to the sky and never closes into one solid dome.
  if (look.air)
    for (let pass = 0; pass < 4; pass++)
      for (let i = 0; i < boughs.length; i++)
        for (let j = i + 1; j < boughs.length; j++) {
          const p = boughs[i],
            q = boughs[j],
            dx = Math.abs(p.x - q.x) / ((p.w + q.w) * 0.5),
            dy = (p.y - q.y) / ((p.h + q.h) * 0.75);
          if (dx > 0.9 || Math.abs(dy) > 1) continue;
          const push = (1 - Math.abs(dy)) * (1 - dx / 0.9) * 0.5 * (p.h + q.h) * 0.5 * (dy >= 0 ? 1 : -1);
          p.y += push;
          q.y -= push;
        }
  // Stand the full height: Vista asks for a tree H tall, so the whole tree (limbs, boughs, widths)
  // is scaled about its foot until its top is a few pixels under the picture's top edge.
  {
    const F = H * 0.95,
      topNow = Math.min(...boughs.map((b) => b.y - b.h * 1.1 - look.sprigs[3] * u1 * 0.6)),
      k = clamp((F - 5 * u1) / (F - topNow), 0.8, 1.35),
      sx = (x: number) => footX + (x - footX) * k,
      sy = (y: number) => F - (F - y) * k;
    for (const b of boughs) (b.x = sx(b.x)), (b.y = sy(b.y)), (b.w *= k), (b.h *= k);
    for (const g of segs) {
      // (The foot itself stays as it is: roots run below the picture's bottom edge.)
      g.a = [sx(g.a[0]), g.a[1] > F ? g.a[1] : sy(g.a[1])];
      g.b = [sx(g.b[0]), g.b[1] > F ? g.b[1] : sy(g.b[1])];
      g.ra *= k;
      g.rb *= k;
    }
  }
  // Keep the crown in the picture.
  for (const b of boughs) {
    b.y = Math.max(b.y, b.h + 7 * u1);
    b.x = clamp(b.x, b.w + 6 * u1, W - b.w - 6 * u1);
  }

  // The crown as a whole, for its light.
  const x0 = Math.min(...boughs.map((b) => b.x - b.w)),
    x1 = Math.max(...boughs.map((b) => b.x + b.w)),
    y0 = Math.min(...boughs.map((b) => b.y - b.h)),
    y1 = Math.max(...boughs.map((b) => b.y + b.h)),
    C: P2 = [(x0 + x1) / 2, (y0 + y1) / 2],
    CR: P2 = [(x1 - x0) / 2, (y1 - y0) / 2];
  const crownLight = (x: number, y: number) => {
    const gx = (x - C[0]) / CR[0],
      gy = (y - C[1]) / CR[1];
    const c = clamp((dot(norm([gx, gy, Math.sqrt(Math.max(0.05, 1 - Math.min(1, gx * gx + gy * gy)))]), SUN) + 0.35) / 1.3);
    // (A floor under it: a bough on the shade side is dimmer, never a dark patch that reads as a
    // hole or another tree.)
    const lift = look.lift ?? 0.12;
    return lift + (1 - lift) * c;
  };

  // ---------- a bough's shape ----------
  /** A bough's top and underside at a place along it (worked out). */
  const profile0 = (b: Bough, lx: number) => {
    const q = clamp(Math.abs(lx) / b.w);
    return {
      // (Flat across the middle and broken into small rises: never one smooth arch.)
      top: b.h * Math.pow(1 - q * q * q, 0.5) * (0.55 + 0.4 * vn(lx / (b.w * 0.5) + b.s) + 0.3 * vn(lx / (b.w * 0.17) + b.s + 4)),
      bot: -b.h * look.under * Math.pow(1 - q * q, 0.4) * (0.5 + 0.9 * vn(lx / (b.w * 0.28) + b.s + 9)),
    };
  };
  // (The same from a table per bough, a third of a pixel apart: this is asked for every pixel.)
  const tables = new Map<Bough, { top: Float32Array; bot: Float32Array; n: number }>();
  const profile = (b: Bough, lx: number) => {
    let t = tables.get(b);
    if (!t) {
      const n = Math.ceil(b.w * 6) + 2;
      t = { top: new Float32Array(n), bot: new Float32Array(n), n };
      for (let k = 0; k < n; k++) {
        const p = profile0(b, ((k / (n - 1)) * 2 - 1) * b.w);
        t.top[k] = p.top;
        t.bot[k] = p.bot;
      }
      tables.set(b, t);
    }
    const k = Math.round((clamp(lx / b.w, -1, 1) * 0.5 + 0.5) * (t.n - 1));
    return { top: t.top[k], bot: t.bot[k] };
  };
  /** The picture point for a point given along a bough and up from its middle. */
  const world = (b: Bough, lx: number, ly: number): P2 => [b.x + lx * Math.cos(b.tilt) + ly * Math.sin(b.tilt), b.y + lx * Math.sin(b.tilt) - ly * Math.cos(b.tilt)];
  /** Where a point sits in a bough: along it (-1..1), and from its underside (0) to its top (1). */
  const place = (b: Bough, x: number, y: number) => {
    const dx = x - b.x,
      dy = y - b.y,
      ct = Math.cos(b.tilt),
      st = Math.sin(b.tilt),
      lx = dx * ct + dy * st,
      ly = dx * st - dy * ct, // up is positive
      { top, bot } = profile(b, lx);
    return { u: lx / b.w, f: (ly - bot) / Math.max(0.5, top - bot), in: Math.abs(lx) < b.w && ly < top && ly > bot };
  };

  // ---------- painting ----------
  const N = 6,
    WN = 6;
  /** A leaf's tone (0 darkest .. 5): how lit the crown is there, and how far up its bough it sits. */
  const leafTone = (c: number, f: number, back: number) => 0.6 + 1.4 * c - back + (0.95 + 2.25 * c) * Math.pow(clamp(f), 0.7);
  const paintBough = (b: Bough, bi: number) => {
    const m = Math.ceil(Math.max(b.w, b.h) + 4 * u1),
      back = b.z < -0.2 ? 0.12 : 0; // boughs on the far side of the crown sit a little in its shade
    // Its shade on whatever is already there below it (other boughs, the wood): this, and not a
    // highlight, is what separates one layer from the next.
    for (let y = Math.floor(b.y - m); y <= b.y + m + b.h * 1.2; y++)
      for (let x = Math.floor(b.x - m); x <= b.x + m + 3 * u1; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const i = y * W + x;
        if (!shade[i] || owner[i] === bi || place(b, x + 0.5, y + 0.5).in) continue;
        const k = Math.min(look.shadeDeep ?? 2, (place(b, x + 0.5 - 1 * u1, y + 0.5 - b.h * 0.5).in ? 1 : 0) + (place(b, x + 0.5 - 2 * u1, y + 0.5 - b.h * 1.0).in ? 1 : 0));
        // (One tone; two only on lit leaves right under a bough. Six shades leave no room for more.)
        // (On wood, only right under the bough: a trunk seen between tiers must not become a ladder.)
        if (k && (kind[i] === 1 || k === 2)) shade[i] = Math.max(1, shade[i] - (kind[i] === 1 && k === 2 && shade[i] >= 5 ? 2 : 1));
      }
    // Its dark: the underside and the gaps between its leaves. It climbs with the leaves, a tone
    // or so under them: between lit leaves the gaps are dim, not black (black holes in the light
    // read as speckle).
    for (let y = Math.floor(b.y - m); y <= b.y + m; y++)
      for (let x = Math.floor(b.x - m); x <= b.x + m; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const p = place(b, x + 0.5, y + 0.5);
        if (!p.in) continue;
        const i = y * W + x;
        shade[i] = 1 + clamp(Math.round(leafTone(crownLight(x + 0.5, y + 0.5), p.f, back) - 0.8), 0, N - 1);
        kind[i] = 1;
        owner[i] = bi;
      }
    // Its leaves: small dabs, thick toward the top and thinning toward the underside, brighter as
    // they climb. Laid from the underside up, so the upper ones overlap.
    // (Drawn small, a leaf mark is one pixel, and they need be no closer than the pixels are.)
    const small = u1 < 0.6,
      g = Math.max(0.85, (look.dab === "fine" ? 1.7 : look.dab === "broad" ? 2.7 : 2.3) * u1),
      bs = Math.max(1, Math.round(u1)),
      dabs: { x: number; y: number; f: number; u: number; drip?: boolean }[] = [];
    for (let y = b.y - m; y <= b.y + m; y += g)
      for (let x = b.x - m; x <= b.x + m; x += g) {
        const px = x + (R() - 0.5) * g,
          py = y + (R() - 0.5) * g,
          p = place(b, px, py);
        if (Math.abs(p.u) > 1.06 || p.f < -0.12 || p.f > 1.18) continue;
        if (R() > clamp((p.f + 0.12) / 0.3)) continue;
        dabs.push({ x: px, y: py, f: p.f, u: p.u });
      }
    dabs.sort((p, q) => p.f - q.f);
    const step = (len: number) => 1 / Math.max(1, Math.round(len / (1.6 * u1)));
    // Sprigs: twig ends standing out of the bough's top and ends, a few leaves on each. They break
    // its outline into points, so no bough is a smooth pad.
    const nS = look.sprigs[0] + Math.floor(R() * (look.sprigs[1] + 1));
    for (let k = 0; k < nS; k++) {
      const lx = (R() < 0.5 ? -1 : 1) * (0.25 + 0.75 * Math.sqrt(R())) * b.w * 0.95,
        pr = profile(b, lx),
        ang = (lx / b.w) * 1.1 + (R() - 0.5) * 0.6, // leaning outward
        len = (look.sprigs[2] + (look.sprigs[3] - look.sprigs[2]) * R()) * u1;
      for (let t = 0; t <= 1.001; t += step(len)) {
        const [wx, wy] = world(b, lx + Math.sin(ang) * len * t, pr.top - 0.5 * u1 + Math.cos(ang) * len * t);
        dabs.push({ x: wx, y: wy, f: 1 - 0.25 * t, u: lx / b.w });
      }
    }
    // Drips: leaves hanging below the underside, so it is a fringe and not a cut edge. They hang
    // straight down whatever the bough's tilt.
    const nD = look.drips[0] + Math.floor(R() * (look.drips[1] + 1));
    for (let k = 0; k < nD; k++) {
      const lx = (R() * 2 - 1) * b.w * 0.85,
        [sx, sy] = world(b, lx, profile(b, lx).bot),
        // (A willow's long strands are the crown's hem. High in the crown they are short: there
        // they would hang in the open sky as a slab with straight sides.)
        reach = look.dripWide ? 0.3 + 0.7 * clamp((b.y - y0) / Math.max(1, y1 - y0) / 0.75) : 1,
        len = (look.drips[2] + (look.drips[3] - look.drips[2]) * R()) * u1 * reach,
        // (A curtain is strands, each a little lighter or darker than the next: not one flat sheet.)
        own = look.dripWide ? (R() - 0.5) * 0.3 : 0,
        // (Each strand hangs a little off the plumb, its own way: a row of them is not a wall.)
        sway = look.dripWide ? (R() - 0.5) * 0.3 * len + (lx / b.w) * 0.1 * len : 0,
        ph = R() * 6;
      let n = 0;
      for (let t = 0; t <= 1.001; t += step(len), n++) {
        const dx = sx + Math.sin(t * 3 + k) * 0.6 * u1 + sway * t * t;
        // (Leaves hanging under an ordinary bough pass behind the wood; a willow's curtain hangs in front.)
        if (!look.dripWide) {
          dabs.unshift({ x: dx, y: sy + len * t, f: 0.5 - 0.25 * t, u: lx / b.w, drip: true });
          continue;
        }
        // A willow's strand: light where it leaves the bough, dim at its end, two leaves wide and
        // then one, with a narrow leaf standing off it now to one side, now the other.
        const f = 0.72 + own - 0.62 * t;
        dabs.unshift({ x: dx, y: sy + len * t, f, u: lx / b.w });
        if (t < 0.75) dabs.unshift({ x: dx + u1, y: sy + len * t, f: f - 0.1, u: lx / b.w });
        if (t < 0.35) dabs.unshift({ x: dx - u1, y: sy + len * t, f: f + 0.05, u: lx / b.w });
        if ((n + Math.floor(ph)) % 3 === 0) dabs.unshift({ x: dx + (n % 2 ? 2 : -1) * u1, y: sy + len * t - u1, f: f + 0.18, u: lx / b.w });
      }
    }
    for (const d of dabs) {
      const // (Leaves vary most where the light is; the underside is quiet.)
        tone = leafTone(crownLight(d.x, d.y), d.f, back) + (R() - 0.5) * (0.15 + 0.35 * clamp(d.f)),
        sd = d.u >= 0 ? 1 : -1, // leaves hang outward
        vy = look.up ? -1 : 1,
        // A broad leaf is a small block; a needle spray is a thin stroke, level or slanting down
        // and out; fine foliage is single pixels and pairs.
        stamps =
          look.dab === "needle"
            ? [
                [[0, 0], [1, 0], [2, 0]],
                [[0, 0], [sd, 0], [2 * sd, 1]],
                [[0, 0], [sd, 1], [2 * sd, 1]],
                [[0, 0], [1, 0]],
                [[0, 0], [sd, 1]],
              ]
            : look.dab === "fine"
              ? [[[0, 0]], [[0, 0]], [[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [sd, 1]]]
              : look.dab === "broad"
                ? [
                    [[0, 0], [1, 0], [0, 1], [1, 1]],
                    [[0, 0], [1, 0], [0, 1]],
                    [[0, 0], [1, 0], [1, 1], [2, 1]],
                    [[0, 0], [1, 0], [0, 1], [sd, 2]],
                    [[0, 0], [1, 0], [1, 1]],
                  ]
              : [
                  [[0, 0], [1, 0]],
                  [[0, 0], [0, 1]],
                  [[0, 0], [1, 0], [0, 1]],
                  [[0, 0], [1, 0], [1, 1]],
                  [[0, 0], [sd, 1]],
                  [[0, 0], [sd, 1], [sd, 2]],
                  [[0, 0], [1, 0], [sd > 0 ? 1 : 0, 1]],
                ],
        stamp0 = stamps[Math.floor(R() * stamps.length)],
        stamp = small ? stamp0.slice(0, u1 < 0.3 || R() < 0.6 ? 1 : 2) : stamp0,
        v = 1 + clamp(Math.round(tone), 0, N - 1);
      for (const [ox, oy] of stamp)
        for (let by = 0; by < bs; by++)
          for (let bx = 0; bx < bs; bx++) {
            const xi = Math.round(d.x) + ox * bs + bx,
              yi = Math.round(d.y) + oy * vy * bs + by;
            if (xi < 0 || yi < 0 || xi >= W || yi >= H || (d.drip && kind[yi * W + xi] === 2)) continue;
            shade[yi * W + xi] = v;
            kind[yi * W + xi] = 1;
            owner[yi * W + xi] = bi;
          }
    }
  };
  const paintSeg = (S: Seg) => {
    const ax = S.a[0],
      ay = S.a[1],
      bx = S.b[0],
      by = S.b[1],
      len = Math.hypot(bx - ax, by - ay) || 1,
      ux = (bx - ax) / len,
      uy = (by - ay) / len,
      rm = Math.max(S.ra, S.rb) + 1;
    for (let y = Math.floor(Math.min(ay, by) - rm); y <= Math.max(ay, by) + rm; y++)
      for (let x = Math.floor(Math.min(ax, bx) - rm); x <= Math.max(ax, bx) + rm; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const px = x + 0.5 - ax,
          py = y + 0.5 - ay,
          t = clamp((px * ux + py * uy) / len),
          r = Math.max(0.6, S.ra + (S.rb - S.ra) * t),
          ox = px - ux * len * t,
          oy = py - uy * len * t,
          d = Math.hypot(ox, oy);
        if (d >= r) continue;
        const u = (ox * -uy + oy * ux) / r,
          n = norm([-uy * u, ux * u, Math.sqrt(Math.max(0, 1 - u * u))]),
          along = (S.s0 + len * t) / u1,
          thick = r > 2.2 * u1,
          // Within the crown the wood is in its shade. The shade's edge falls across the trunk on a
          // slant, lower on the side away from the sun, and ragged: a level edge reads as a box.
          edge = y1 + ox * 0.55 + (vn((x / u1) * 0.45 + seed * 1.7) - 0.5) * 5 * u1,
          inside = y + 0.5 < edge ? (look.marks === "birch" ? 0.1 : 0.22) : 0,
          l0 = clamp((dot(n, SUN) + 0.35) / 1.3) * (look.barkLight ?? 0.72) - inside,
          // (A thin white stem has no room for a shade side: all dark, it is a black line in the crown.)
          l = look.marks === "birch" && !thick ? Math.max(l0, 0.6) : l0;
        let mark = 0;
        if (look.marks === "birch") {
          // White bark: short dark dashes across it, and rough black bark toward the foot.
          const dash = thick && vn(along * 0.85 + seed * 3) > 0.7 && Math.abs(u - (vn(along * 0.31 + 7) - 0.5) * 1.6) < 0.45;
          if (dash) mark = -2.6;
          // (Patches, with white still showing between them: a foot, not a black spike.)
          // (On the trunk only: a limb's first pixels are not the tree's foot.)
          const low = S.root ? 1 : thick ? clamp(1 - along / (22 * (0.6 + 0.8 * vn(seed * 5)))) : 0;
          if (low > 0 && vn(along * 0.42 + u * 2.3 + seed) < 0.25 + 0.45 * low) mark = Math.min(mark, -1.8 - 1.2 * vn(along * 0.9 + u * 4));
        } else if (look.marks === "pine" && thick) {
          // Plates of bark with dark seams; grey-brown low on the trunk, the orange only higher up.
          const seam = Math.abs(Math.sin(along * 0.33 + Math.sin(u * 2.3 + seed) * 1.6)) < 0.16 || Math.abs(Math.sin(u * 2.6 + along * 0.07 + seed)) < 0.13;
          mark = (seam ? -1.4 : 0) - 1.2 * clamp(1 - along / 55);
        } else if (thick) {
          // The grain runs along the limb and winds slowly round it: dark furrows, a lit ridge by each.
          const g0 = Math.sin(u * 3.4 + along * 0.2 + seed + 1.2 * Math.sin(along * 0.09));
          mark = Math.abs(g0) < 0.2 ? -1.1 : g0 > 0.78 ? 0.5 : 0;
          if (S.root && t < 0.5 && Math.abs(Math.sin(u * 4.5 + seed)) < 0.25) mark -= 1.1;
        }
        shade[y * W + x] = 1 + clamp(Math.round(0.4 + l * (WN - 1.2) + mark), 0, WN - 1);
        kind[y * W + x] = 2;
        owner[y * W + x] = -1;
      }
  };
  // Back to front: the trunk, then each limb just before the bough it carries.
  // (All the wood goes behind all the leaves and shows only in the gaps. A limb drawn across
  // foliage reads as a line on top of it, or as a loose fragment where a nearer bough cuts it.)
  const order: ({ z: number; bi: number } | { z: number; seg: Seg })[] = [...boughs.map((b, bi) => ({ z: b.z, bi })), ...segs.map((seg) => ({ z: Math.min(seg.z, -5), seg }))];
  order.sort((a, b) => a.z - b.z);
  // (Wood from thin to thick: a limb's blunt start is covered by the trunk it leaves, not laid on it.)
  for (const g of [...segs].sort((a, b) => Math.max(a.ra, a.rb) - Math.max(b.ra, b.rb))) paintSeg(g);
  for (const o of order) if (!("seg" in o)) paintBough(boughs[o.bi], o.bi);

  // No pinholes: a single bare, wood or near-black pixel ringed on all four sides by lighter leaves
  // reads as an error, not as a gap. It takes the darkest of its neighbours' tones.
  // (Twice, and with three sides enough for a bare or wood pixel: holes two pixels wide close too.)
  for (let pass = 0; pass < 2 * Math.max(1, Math.round(u1)); pass++)
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        let n = 0,
          lo = 9,
          from = -1;
        if (kind[i - 1] === 1) n++, (from = i - 1), (lo = shade[i - 1]);
        if (kind[i + 1] === 1) n++, (from = from < 0 ? i + 1 : from), (lo = Math.min(lo, shade[i + 1]));
        if (kind[i - W] === 1) n++, (from = from < 0 ? i - W : from), (lo = Math.min(lo, shade[i - W]));
        if (kind[i + W] === 1) n++, (from = from < 0 ? i + W : from), (lo = Math.min(lo, shade[i + W]));
        if (n < (kind[i] === 1 ? 4 : 3)) continue;
        if (kind[i] !== 1 || shade[i] < lo - 1) (shade[i] = Math.max(1, lo - (kind[i] === 1 ? 1 : 0))), (kind[i] = 1), (owner[i] = owner[from]);
      }
  // No slits: a gap one design pixel wide between leaves to its left and right, closed above, is
  // filled on down (to where one side ends). Strings of leaves hanging side by side are then a
  // curtain with a ragged hem, not a comb with sky between its teeth.
  {
    const maxW = Math.max(1, Math.round(1.5 * u1));
    for (let y = 1; y < H; y++)
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        if (kind[i] !== 0 || kind[i - 1] !== 1) continue;
        let x1 = x;
        while (x1 < W - 1 && kind[y * W + x1] === 0 && x1 - x < maxW) x1++;
        if (kind[y * W + x1] !== 1) continue;
        let shut = true;
        for (let xx = x; xx < x1; xx++) if (kind[(y - 1) * W + xx] !== 1) shut = false;
        if (!shut) continue;
        const lo = Math.min(shade[i - 1], shade[y * W + x1]);
        for (let xx = x; xx < x1; xx++) (shade[y * W + xx] = lo), (kind[y * W + xx] = 1), (owner[y * W + xx] = owner[i - 1]);
      }
  }
  // Small holes too: a patch of sky or wood of a few pixels, shut in by leaves on every side, is
  // filled with the darkest leaf tone round it. (Bigger gaps stay: they show sky and limbs.)
  {
    const seen = new Uint8Array(W * H),
      maxHole = Math.round((look.holes ?? 20) * u1 * u1);
    // (First, crumbs of wood: a few pixels of limb showing between leaves, or at their edge, are specks.)
    for (let i0 = 0; i0 < W * H; i0++) {
      if (kind[i0] !== 2 || seen[i0]) continue;
      const cells = [i0];
      seen[i0] = 1;
      let lo = 9,
        own = -1;
      for (let c = 0; c < cells.length; c++) {
        const i = cells[c],
          x = i % W,
          y = (i - x) / W;
        if (x === 0 || y === 0 || x === W - 1 || y === H - 1) continue;
        for (const j of [i - 1, i + 1, i - W, i + W]) {
          if (kind[j] === 1) {
            if (shade[j] < lo) (lo = shade[j]), (own = owner[j]);
          } else if (kind[j] === 2 && !seen[j]) (seen[j] = 1), cells.push(j);
        }
      }
      if (cells.length > 5 * u1 * u1 || lo > 8) continue;
      for (const i of cells) (shade[i] = lo), (kind[i] = 1), (owner[i] = own);
    }
    seen.fill(0);
    for (let i0 = 0; i0 < W * H; i0++) {
      if (kind[i0] === 1 || seen[i0]) continue;
      const cells = [i0];
      seen[i0] = 1;
      let open = false,
        lo = 9,
        own = -1;
      for (let c = 0; c < cells.length; c++) {
        const i = cells[c],
          x = i % W,
          y = (i - x) / W;
        if (x === 0 || y === 0 || x === W - 1 || y === H - 1) {
          open = true;
          continue;
        }
        for (const j of [i - 1, i + 1, i - W, i + W]) {
          if (kind[j] === 1) {
            if (shade[j] < lo) (lo = shade[j]), (own = owner[j]);
          } else if (!seen[j]) (seen[j] = 1), cells.push(j);
        }
      }
      if (open || cells.length > maxHole || lo > 8) continue;
      // (A bigger gap takes a tone above the darkest round it: filled black it is a dark square.)
      const v = cells.length > 6 * u1 * u1 ? Math.min(lo + 1, 6) : lo;
      for (const i of cells) (shade[i] = v), (kind[i] = 1), (owner[i] = own);
    }
  }
  // One piece: anything not joined to the tree is dropped.
  const comp = new Int32Array(W * H).fill(-1),
    sizes: number[] = [];
  for (let i0 = 0; i0 < W * H; i0++) {
    if (!shade[i0] || comp[i0] >= 0) continue;
    const id = sizes.length,
      stack = [i0];
    comp[i0] = id;
    let n = 0;
    while (stack.length) {
      const i = stack.pop()!,
        x = i % W,
        y = (i - x) / W;
      n++;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx,
            yy = y + dy,
            j = yy * W + xx;
          if (xx < 0 || yy < 0 || xx >= W || yy >= H || !shade[j] || comp[j] >= 0) continue;
          comp[j] = id;
          stack.push(j);
        }
    }
    sizes.push(n);
  }
  const main = sizes.indexOf(Math.max(...sizes));
  for (let i = 0; i < W * H; i++) if (shade[i] && comp[i] !== main) (shade[i] = 0), (kind[i] = 0);

  // ---------- the image ----------
  const ramps = { [M.LEAF]: rampHex(o.leaf ?? LEAF_HEX[species] ?? look.leaf), [M.WOOD]: BARKS[look.bark] };
  useRamps(ramps);
  let bx0 = W,
    by0 = H,
    bx1 = -1,
    by1 = -1;
  for (let i = 0; i < W * H; i++)
    if (shade[i]) {
      const x = i % W,
        y = (i - x) / W;
      if (x < bx0) bx0 = x;
      if (x > bx1) bx1 = x;
      if (y < by0) by0 = y;
      if (y > by1) by1 = y;
    }
  if (bx1 < 0) return { w: 1, h: 1, ax: 0, ay: 1, data: new Uint8ClampedArray(4) };
  const w = bx1 - bx0 + 1,
    h = by1 - by0 + 1,
    data = new Uint8ClampedArray(w * h * 4),
    index = isIndexMode();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y + by0) * W + x + bx0;
      if (!shade[i]) continue;
      const m = kind[i] === 2 ? M.WOOD : M.LEAF,
        q = (y * w + x) * 4;
      if (index) {
        data[q] = m * 8 + shade[i];
        data[q + 1] = m === M.LEAF ? ((owner[i] + 1) * 37) & 255 : 0;
        data[q + 3] = 255;
      } else {
        const c = ramps[m][shade[i] - 1];
        data.set([c[0] * 255, c[1] * 255, c[2] * 255, 255], q);
      }
    }
  return { w, h, ax: Math.round(footX) - bx0, ay: h, data };
}
