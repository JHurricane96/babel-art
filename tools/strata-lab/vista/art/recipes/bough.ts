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
  pinebark: ["#1c0f10", "#38191a", "#59291b", "#7f4020", "#a55c2b", "#c98744"].map(hex3), // red-orange
  birchbark: ["#1b191f", "#46444b", "#817f85", "#b3b1b1", "#d9d6cf", "#efece2"].map(hex3), // chalk white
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
  dab?: "leaf" | "needle" | "fine"; // the shape of a leaf mark (default "leaf")
  shadeDeep?: number; // how many tones a bough's cast shade takes off (default 2)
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
  spruce: { leaf: "#24402f", bark: "timber", aspect: 0.95, sprigs: [1, 2, 2, 4], drips: [4, 4, 2.5, 6], under: 0.5, air: false, dab: "needle", lift: 0.3 },
  birch: { leaf: "#86a23e", bark: "birchbark", aspect: 1.1, sprigs: [1, 2, 2, 4], drips: [6, 5, 5, 12], under: 0.45, air: true, marks: "birch", barkLight: 1.05, dab: "fine" },
  poplar: { leaf: "#5e8a30", bark: "timber", aspect: 0.75, sprigs: [2, 2, 4, 8], drips: [0, 1, 2, 3], under: 0.4, air: false, up: true, shadeDeep: 1, lift: 0.2 },
};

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
  spruce({ R, H, cx, curve, at, bough, roots }) {
    const tw = (0.026 + 0.005 * R()) * H,
      lean = (R() - 0.5) * 0.04 * H,
      foot: P2 = [cx, H * 0.95],
      top: P2 = [cx + lean, H * 0.085],
      ctl: P2 = [cx + lean * 0.3, H * 0.5];
    roots(foot, tw, 0.3);
    curve(foot, ctl, top, 10, tw * 1.1, tw * 0.12, -9, H * 0.05);
    const n = 8 + Math.floor(R() * 5),
      reach = (0.17 + 0.12 * R()) * H;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), // 0 the lowest tier, 1 the highest
        y = H * (0.86 - 0.7 * t),
        o = at(foot, ctl, top, clamp((H * 0.95 - y) / (H * 0.865))),
        // (The lowest tier a little short of the line, never flaring into a bell.)
        half = (0.035 * H + reach * Math.pow(1 - t, 0.85)) * (0.9 + 0.2 * R()) * (i === 0 ? 0.88 : 1),
        hh = (0.03 + 0.024 * (1 - t)) * H;
      for (const sd of [-1, 1]) {
        const w = half * (0.55 + 0.15 * R()),
          bx = o[0] + sd * half * 0.55,
          by = y + (R() - 0.5) * 0.025 * H,
          z = (R() - 0.5) * 0.7;
        bough(bx, by, z, sd * (0.36 + 0.16 * R()), w, hh * (0.85 + 0.3 * R()));
        curve([o[0], y - 0.015 * H], [o[0] + sd * half * 0.3, y - 0.02 * H], [bx + sd * w * 0.4, by], 3, tw * 0.3, tw * 0.12, z - 0.05);
      }
      bough(o[0] + (R() - 0.5) * half * 0.35, y - 0.014 * H, 0.75 + 0.2 * R(), (R() - 0.5) * 0.3, half * (0.4 + 0.12 * R()), hh);
    }
    // (The tip: a small upright tuft over the leader's end.)
    bough(top[0], top[1] + 0.012 * H, 0.95, (R() - 0.5) * 0.2, 0.026 * H, 0.034 * H);
  },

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
      girth = (0.06 + 0.06 * R()) * H,
      base = 0.9 + 0.035 * R(), // how low the leaves start: nearly at the ground
      fuller = R() < 0.5 ? -1 : 1; // the side that carries more
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5 * R()) / n,
        y = H * (base - (base - top[1] / H - 0.06) * t),
        o = at(foot, ctl, top, clamp((H * 0.95 - y) / (H * 0.95 - top[1]))),
        // (A spindle: it swells quickly from the foot and draws slowly to the point.)
        sd = i % 2 ? 1 : -1,
        half = 0.012 * H + girth * Math.pow(Math.sin(Math.PI * Math.pow(0.04 + 0.94 * t, 0.7)), 0.75) * (0.75 + 0.5 * R()) * (sd === fuller ? 1.15 : 0.85),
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
    return (look.lift ?? 0) + (1 - (look.lift ?? 0)) * c;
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
      back = b.z < -0.2 ? 0.22 : 0; // boughs on the far side of the crown sit in its shade
    // Its shade on whatever is already there below it (other boughs, the wood): this, and not a
    // highlight, is what separates one layer from the next.
    for (let y = Math.floor(b.y - m); y <= b.y + m + b.h * 1.2; y++)
      for (let x = Math.floor(b.x - m); x <= b.x + m + 3 * u1; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const i = y * W + x;
        if (!shade[i] || owner[i] === bi || place(b, x + 0.5, y + 0.5).in) continue;
        const k = Math.min(look.shadeDeep ?? 2, (place(b, x + 0.5 - 1 * u1, y + 0.5 - b.h * 0.5).in ? 1 : 0) + (place(b, x + 0.5 - 2 * u1, y + 0.5 - b.h * 1.0).in ? 1 : 0));
        // (One tone; two only on lit leaves right under a bough. Six shades leave no room for more.)
        if (k) shade[i] = Math.max(1, shade[i] - (k === 2 && shade[i] >= 5 ? 2 : 1));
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
    const g = (look.dab === "fine" ? 1.7 : 2.3) * u1,
      bs = Math.max(1, Math.round(u1)),
      dabs: { x: number; y: number; f: number; u: number }[] = [];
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
        len = (look.drips[2] + (look.drips[3] - look.drips[2]) * R()) * u1;
      for (let t = 0; t <= 1.001; t += step(len)) dabs.unshift({ x: sx + Math.sin(t * 3 + k) * 0.6 * u1, y: sy + len * t, f: 0.5 - 0.25 * t, u: lx / b.w });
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
              : [
                  [[0, 0], [1, 0]],
                  [[0, 0], [0, 1]],
                  [[0, 0], [1, 0], [0, 1]],
                  [[0, 0], [1, 0], [1, 1]],
                  [[0, 0], [sd, 1]],
                  [[0, 0], [sd, 1], [sd, 2]],
                  [[0, 0], [1, 0], [sd > 0 ? 1 : 0, 1]],
                ],
        stamp = stamps[Math.floor(R() * stamps.length)],
        v = 1 + clamp(Math.round(tone), 0, N - 1);
      for (const [ox, oy] of stamp)
        for (let by = 0; by < bs; by++)
          for (let bx = 0; bx < bs; bx++) {
            const xi = Math.round(d.x) + ox * bs + bx,
              yi = Math.round(d.y) + oy * vy * bs + by;
            if (xi < 0 || yi < 0 || xi >= W || yi >= H) continue;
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
          inside = y + 0.5 < y1 ? 0.22 : 0, // within the crown the wood is in its shade
          l = clamp((dot(n, SUN) + 0.35) / 1.3) * (look.barkLight ?? 0.72) - inside;
        let mark = 0;
        if (look.marks === "birch") {
          // White bark: short dark dashes across it, and rough black bark toward the foot.
          const dash = vn(along * 0.85 + seed * 3) > 0.7 && Math.abs(u - (vn(along * 0.31 + 7) - 0.5) * 1.6) < 0.45;
          if (dash) mark = -2.6;
          // (Patches, with white still showing between them: a foot, not a black spike.)
          const low = S.root ? 1 : clamp(1 - along / (22 * (0.6 + 0.8 * vn(seed * 5))));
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
  for (const o of order) "seg" in o ? paintSeg(o.seg) : paintBough(boughs[o.bi], o.bi);

  // No pinholes: a single bare, wood or near-black pixel ringed on all four sides by lighter leaves
  // reads as an error, not as a gap. It takes the darkest of its neighbours' tones.
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x,
        nb = [i - 1, i + 1, i - W, i + W];
      if (!nb.every((k) => kind[k] === 1)) continue;
      const lo = Math.min(...nb.map((k) => shade[k]));
      if (kind[i] !== 1 || shade[i] < lo - 1) (shade[i] = Math.max(1, lo - (kind[i] === 1 ? 1 : 0))), (kind[i] = 1), (owner[i] = owner[nb[0]]);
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
