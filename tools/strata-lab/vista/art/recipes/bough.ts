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
  palmbark: ["#1c1614", "#3a2e28", "#5a4a3c", "#7a6852", "#9a866a", "#b8a484"].map(hex3), // grey-tan
  fernbark: ["#120d0c", "#231915", "#36271e", "#4a3728", "#5f4832", "#755a3e"].map(hex3), // dark fibre
  baobark: ["#1f171b", "#3e2f31", "#5f4b48", "#836a60", "#a58a7a", "#c4aa96"].map(hex3), // pinkish grey, smooth
  bone: ["#1e1c20", "#3c3838", "#5e5852", "#827a6e", "#a69c8a", "#c6bca6"].map(hex3), // dead wood, weathered
  stemgreen: ["#141c0e", "#28381a", "#3f5524", "#5a7330", "#78913e", "#98ad52"].map(hex3), // a banana's stem
  sagestem: ["#2c3428", "#404c38", "#58664c", "#707e60", "#8a9874", "#a6b28c"].map(hex3), // a herb's grey-green stalk
  thornbark: ["#1c1818", "#3a3230", "#5c504a", "#80736a", "#a2968a", "#c2b8aa"].map(hex3), // pale, sun-bleached
  darktwig: ["#120e10", "#241a1c", "#3a2a28", "#524036", "#6c5848", "#88735c"].map(hex3), // wiry and near black
  cane: ["#1c0f16", "#3a1c28", "#5c2c36", "#7e4444", "#a06456", "#c08a72"].map(hex3), // a bramble's red-purple cane
};

type Bough = { x: number; y: number; z: number; w: number; h: number; tilt: number; s: number };
/** A frond: a rib that leaves a point at an angle and bends over, lined with leaflets (a palm's,
 * a fern's), or one broad blade (a banana's); or a fan or rosette of blades about a point. */
type Frond = {
  x: number;
  y: number;
  ang: number; // its heading where it starts, from straight up (to the right: positive)
  len: number;
  droop: number; // how far its heading turns toward the ground along it (a stalk: how far it sags at its end, as a share of its length)
  z: number;
  leaf: number; // a leaflet's length, in design pixels
  shape: "palm" | "fern" | "blade" | "fan" | "spike" | "sword" | "heart" | "stalk"; // stalk: a bare leaf stalk, a line from its start as far as `len`
  span?: number; // a fan's or rosette's spread, in radians
  wood?: boolean; // dead: drawn in the bark's tones
  gap?: number; // leaflets this far apart (design px, at least two pixels), with air between: a comb
  bare?: number; // a fern frond: this share of its rib, from where it starts, is bare stalk, and the frond is broadest two fifths of the way along (a lance, not a triangle)
};
/** A flower head: a small ragged dot of petals, lit from the upper left. */
type Bloom = { x: number; y: number; r: number; onLeaf?: boolean; sq?: number }; // sq: its height over its width (a flat head: less than 1)
type Seg = { a: P2; b: P2; ra: number; rb: number; s0: number; z: number; root?: boolean; side?: boolean; bias?: number };
// (bias: this limb is one of several side by side that make one great trunk, and stands this far
// across it, -1 its left edge .. 1 its right. It is then lit as a swelling on that trunk's round,
// not as a post on its own: left to themselves, a row of posts each has a lit and a dark side
// and the trunk they make has none.)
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
  marks?: "birch" | "pine" | "rings" | "boots" | "shag" | "sheath" | "dead" | "smooth" | "bao";
  barkLight?: number; // how light the bark gets (default 0.72)
  dab?: "leaf" | "broad" | "needle" | "fine"; // the shape of a leaf mark (default "leaf")
  shadeDeep?: number; // how many tones a bough's cast shade takes off (default 2)
  dripWide?: boolean; // hanging strings two leaves wide
  grad?: number; // how much of a leaf's tone comes from its place in its bough (default 1). Less for boughs that stand upright: there it makes streaks
  holes?: number; // the biggest shut-in gap that is filled, in design pixels of area (default 45; a dense spire: more)
  lift?: number; // 0..1: how much light reaches the crown's lower and far parts anyway (tall narrow trees)
  side?: number; // a column lit from its side: how strongly its light runs from the sun's side to the far one (about 1)
  column?: number; // 0..1: how much of the crown's light still depends on height (default 1). A tall column is lit as a cylinder, by its side, or its lower half is all in shade
  bloom?: string; // its flowers' colour, if it has any (Vista may give its own)
  leafy?: boolean; // no wood shows: stems are drawn as leaves in deep shade (moss)
  open?: boolean; // its wood stands clear of its leaves: no crown shade on it (a flower stalk)
  comb?: boolean; // its leaflets stand apart: one-pixel gaps between leaves are not closed (a fern)
  hem?: boolean; // a mound: its lower edge ends raggedly at the ground, not cut along the picture's bottom
  thin?: boolean; // drawn small, only some of its flowers are drawn, so their share of the bush stays what it is drawn big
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
  frond: (f: Frond) => void;
  bloom: (x: number, y: number, r: number, onLeaf?: boolean, sq?: number) => void;
  variant: number;
  roots: (foot: P2, tw: number, spread?: number) => void;
};

const LOOKS: Record<string, Look> = {
  oak: { leaf: "#4a7428", bark: "timber", aspect: 1.6, sprigs: [4, 4, 2.5, 6], drips: [3, 3, 2, 5], under: 0.38, air: true },
  pine: { leaf: "#2f4a2c", bark: "pinebark", aspect: 1.25, sprigs: [5, 4, 3, 6.5], drips: [1, 2, 2, 4], under: 0.3, air: true, barkLight: 0.76, marks: "pine", dab: "needle", lift: 0.26 },
  spruce: { leaf: "#24402f", bark: "timber", aspect: 0.95, sprigs: [2, 2, 2, 4], drips: [2, 2, 2, 4], under: 0.45, air: false, dab: "needle", lift: 0.3, barkLight: 0.55, holes: 40 },
  birch: { leaf: "#86a23e", bark: "birchbark", aspect: 1.1, sprigs: [1, 2, 2, 4], drips: [4, 4, 4, 9], under: 0.45, air: true, marks: "birch", barkLight: 1.05, dab: "fine", holes: 6 },
  beech: { leaf: "#3f6f2c", bark: "beechbark", aspect: 1.4, sprigs: [3, 3, 2.5, 5], drips: [3, 3, 2, 5], under: 0.35, air: true, barkLight: 0.78 },
  maple: { leaf: "#5a8a2e", bark: "greybark", aspect: 1.45, sprigs: [4, 4, 3, 6], drips: [2, 3, 2, 4], under: 0.38, air: true, dab: "broad" },
  fir: { leaf: "#2a4a38", bark: "greybark", aspect: 0.8, sprigs: [2, 2, 2, 4], drips: [1, 2, 2, 3], under: 0.35, air: false, dab: "needle", lift: 0.3, barkLight: 0.55, holes: 40 },
  larch: { leaf: "#7a9a40", bark: "timber", aspect: 1.0, sprigs: [2, 2, 2, 5], drips: [2, 2, 2, 4], under: 0.42, air: false, dab: "fine", lift: 0.25, holes: 30 },
  cypress: { leaf: "#2c4a34", bark: "greybark", aspect: 0.6, sprigs: [1, 2, 1.5, 3], drips: [0, 1, 1, 2], under: 0.4, air: false, up: true, shadeDeep: 1, lift: 0.1, side: 1, grad: 0.6, barkLight: 0.7, holes: 90 },
  juniper: { leaf: "#3a5a40", bark: "greybark", aspect: 1.15, sprigs: [3, 3, 2.5, 5], drips: [0, 1, 2, 3], under: 0.4, air: true, up: true, marks: "shag", dab: "fine", lift: 0.12 },
  acacia: { leaf: "#6a8a3a", bark: "timber", aspect: 1.9, sprigs: [2, 3, 2, 4], drips: [1, 2, 2, 3], under: 0.3, air: true, dab: "fine" },
  "stone-pine": { leaf: "#3a5a30", bark: "pinebark", aspect: 1.5, sprigs: [4, 4, 3, 6], drips: [1, 2, 2, 4], under: 0.3, air: true, barkLight: 0.76, marks: "pine", dab: "needle", lift: 0.3 },
  olive: { leaf: "#7a8a5a", bark: "greybark", aspect: 1.4, sprigs: [3, 3, 2.5, 5], drips: [2, 3, 2, 4], under: 0.38, air: true, dab: "fine" },
  willow: { leaf: "#7a9a3a", bark: "greybark", aspect: 1.5, sprigs: [1, 2, 2, 4], drips: [12, 7, 14, 34], under: 0.5, air: true, dab: "fine", dripWide: true, holes: 130 },
  poplar: { leaf: "#5e8a30", bark: "greybark", aspect: 0.75, sprigs: [3, 3, 2.5, 5], drips: [0, 1, 2, 3], under: 0.4, air: false, up: true, shadeDeep: 1, lift: 0.08, side: 1, grad: 0.6, barkLight: 0.8, holes: 90 },
  // (Bushes: the same boughs, on many thin stems from one foot.)
  shrub: { leaf: "#4d7a30", bark: "greybark", aspect: 2.0, sprigs: [3, 3, 2.5, 5], drips: [2, 2, 2, 4], under: 0.42, air: false, holes: 60, barkLight: 0.5 },
  shrub2: { leaf: "#4d7a30", bark: "greybark", aspect: 1.6, sprigs: [4, 3, 3, 6], drips: [1, 2, 2, 3], under: 0.36, air: false, dab: "fine", holes: 40, barkLight: 0.5 },
  // (Bush species, 17 Dec: each its own build, leaf and colours. See BUILD.)
  gorse: { leaf: "#38562a", bark: "greybark", aspect: 2.1, sprigs: [6, 4, 3.5, 8], drips: [0, 1, 1, 2], under: 0.3, air: false, up: true, dab: "needle", holes: 60, lift: 0.34, bloom: "#f2c81c", barkLight: 0.5, thin: true },
  mastic: { leaf: "#46592f", bark: "cane", aspect: 2.4, sprigs: [2, 2, 2, 4], drips: [0, 1, 1, 2], under: 0.3, air: false, dab: "fine", holes: 30, lift: 0.3, bloom: "#b4322a", shadeDeep: 1, barkLight: 0.6, thin: true },
  lavender: { leaf: "#8d9b84", bark: "sagestem", aspect: 2.2, sprigs: [3, 3, 2, 4], drips: [0, 1, 1, 2], under: 0.3, air: false, up: true, dab: "fine", holes: 60, lift: 0.3, bloom: "#8a6ad0", shadeDeep: 1, open: true, barkLight: 0.9},
  rabbitbrush: { leaf: "#869468", bark: "sagestem", aspect: 1.9, sprigs: [3, 3, 2, 5], drips: [0, 1, 1, 2], under: 0.36, air: false, up: true, dab: "fine", holes: 40, lift: 0.2, bloom: "#ecc22c", shadeDeep: 2, barkLight: 0.8, thin: true },
  thornbush: { leaf: "#74865a", bark: "thornbark", aspect: 2.0, sprigs: [1, 2, 1.5, 3], drips: [0, 1, 1, 2], under: 0.25, air: true, dab: "fine", holes: 6, lift: 0.3, barkLight: 0.9 },
  "dwarf-birch": { leaf: "#607e38", bark: "darktwig", aspect: 2.6, sprigs: [2, 2, 2, 4], drips: [0, 1, 1, 2], under: 0.3, air: true, up: true, holes: 18, lift: 0.25, barkLight: 0.7 },
  "mountain-pine": { leaf: "#2c4e38", bark: "pinebark", aspect: 2.3, sprigs: [5, 4, 2, 3.5], drips: [0, 1, 1, 2], under: 0.3, air: false, up: true, holes: 70, barkLight: 0.76, marks: "pine", dab: "needle", lift: 0.2, shadeDeep: 2 },
  bramble: { leaf: "#33582a", bark: "cane", aspect: 2.5, sprigs: [2, 3, 2, 4.5], drips: [1, 2, 2, 3.5], under: 0.35, air: false, holes: 140, bloom: "#d9bfc9", barkLight: 0.8, thin: true },
  lantana: { leaf: "#4c8636", bark: "greybark", aspect: 2.0, sprigs: [3, 3, 2.5, 5], drips: [1, 2, 2, 3], under: 0.4, air: false, dab: "broad", holes: 60, bloom: "#f2743c", barkLight: 0.5, thin: true },
  aroid: { leaf: "#3f8a3a", bark: "stemgreen", aspect: 2.2, sprigs: [0, 0, 1, 1], drips: [0, 0, 1, 1], under: 0.3, air: false, lift: 0.3, barkLight: 0.85 },
  // (Kinds built of fronds, or of wood alone.)
  palm: { leaf: "#4f7f2f", bark: "palmbark", aspect: 1.3, sprigs: [0, 0, 1, 1], drips: [0, 0, 1, 1], under: 0.3, air: false, marks: "rings", barkLight: 0.8, lift: 0.25 },
  "fan-palm": { leaf: "#5a8236", bark: "palmbark", aspect: 1.0, sprigs: [0, 0, 1, 1], drips: [0, 0, 1, 1], under: 0.3, air: false, marks: "boots", barkLight: 0.8, lift: 0.45 },
  "tree-fern": { leaf: "#4f8a34", bark: "fernbark", aspect: 1.6, sprigs: [0, 0, 1, 1], drips: [0, 0, 1, 1], under: 0.3, air: false, marks: "shag", barkLight: 1.0, lift: 0.2, comb: true, holes: 3 },
  banana: { leaf: "#6a9a34", bark: "stemgreen", aspect: 1.6, sprigs: [0, 0, 1, 1], drips: [0, 0, 1, 1], under: 0.3, air: false, marks: "sheath", barkLight: 0.85, lift: 0.2 },
  baobab: { leaf: "#5a7a30", bark: "baobark", aspect: 1.3, sprigs: [2, 2, 2, 4], drips: [1, 2, 2, 3], under: 0.42, air: true, barkLight: 0.8, marks: "bao" },
  "joshua-tree": { leaf: "#6a7a3a", bark: "greybark", aspect: 1.3, sprigs: [0, 0, 1, 1], drips: [0, 0, 1, 1], under: 0.3, air: false, marks: "shag", barkLight: 0.8, lift: 0.4, holes: 5 },
  snag: { leaf: "#4a5a30", bark: "bone", aspect: 1.1, sprigs: [0, 0, 1, 1], drips: [0, 0, 1, 1], under: 0.3, air: false, marks: "dead", barkLight: 0.95 },
  // (Low plants: the same boughs and fronds, with no trunk.)
  heather: { leaf: "#7a4a6a", bark: "greybark", aspect: 2.7, sprigs: [5, 4, 3, 6], drips: [0, 1, 1, 2], under: 0.3, air: false, up: true, dab: "fine", holes: 60, lift: 0.3, shadeDeep: 1, hem: true },
  sage: { leaf: "#8a9a80", bark: "greybark", aspect: 2.3, sprigs: [3, 3, 2, 5], drips: [1, 2, 2, 3], under: 0.36, air: false, dab: "fine", holes: 40, lift: 0.3, barkLight: 0.8, shadeDeep: 1 },
  moss: { leaf: "#5f8a34", bark: "greybark", aspect: 3.5, sprigs: [1, 2, 1, 2.5], drips: [0, 0, 1, 1], under: 0.2, air: false, dab: "fine", holes: 200, lift: 0.3, leafy: true, shadeDeep: 1, hem: true },
  cushion: { leaf: "#5f8a34", bark: "greybark", aspect: 2.7, sprigs: [1, 1, 1, 2], drips: [0, 0, 1, 1], under: 0.2, air: false, dab: "fine", holes: 200, lift: 0.3, leafy: true, bloom: "#e87aa8", shadeDeep: 1, hem: true },
  fern: { leaf: "#4a8a34", bark: "fernbark", aspect: 2.0, sprigs: [0, 0, 1, 1], drips: [0, 0, 1, 1], under: 0.3, air: false, lift: 0.3, comb: true },
  fern2: { leaf: "#4a8a34", bark: "fernbark", aspect: 2.4, sprigs: [0, 0, 1, 1], drips: [0, 0, 1, 1], under: 0.3, air: false, lift: 0.3, comb: true },
  rosette: { leaf: "#5a8a72", bark: "stemgreen", aspect: 2.1, sprigs: [0, 0, 1, 1], drips: [0, 0, 1, 1], under: 0.3, air: false, lift: 0.35, bloom: "#f0ead0", open: true, barkLight: 0.8 },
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
    roots?: number;
  },
) {
  const tw = (p.tw[0] + p.tw[1] * R()) * H,
    lean = (R() - 0.5) * p.lean * H,
    foot: P2 = [cx - lean * 0.2, H * 0.95],
    top: P2 = [cx + lean, H * p.top],
    ctl: P2 = [cx + lean * (p.lean > 0.06 ? -0.4 : 0.3), H * 0.5];
  roots(foot, tw, p.roots ?? 0.3);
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
 * A column of plumes: a stem with long sprays of leaf swept steeply up along it, each a plume that
 * starts low against the stem and ends in a point of its own, the lower ones lying over the feet
 * of those above like the feathers of a shut wing. The outline is their points, stepping in to
 * the top; between two plumes there is a cleft in shade.
 * (18 Dec, the owner on the juniper, and so on the cypress and poplar built like it: "they look
 * like weird green mass on a stick". They were thirty small sprays laid along a stem: no one of
 * them could be seen, so the crown was a texture with an outline, and the bare foot of the stem
 * was the stick. A column tree is made of a few big upright parts, and those are what is drawn.)
 */
// A column tree (cypress, poplar), built as the fir is: tiers up a leader, a bough either side of
// it and one in front, each a clump with its own light top and shaded underside. What makes it a
// column and not a cone: the tiers follow a spindle (narrow at the foot, widest a third of the
// way up, a point on top) and every bough is swept upward, its outer end the higher, so each one
// lies over the foot of the one above like a scale.
// (18 Dec, the owner on the build before this, rows of thin upright tufts: "Make it look nicer".
// Thin upright tufts are lit along their length, which the painter turns into speckle; a bough
// that lies across the light, as on every tree he has approved, gets a top and an underside.)
function spire(
  { R, H, curve, at, bough }: Kit,
  p: { foot: P2; top: P2; ctl: P2; tw: number; girth: number; from: number; rows: number; up: [number, number]; thick: [number, number]; peak: number; base: number; fuller: number },
) {
  curve(p.foot, p.ctl, p.top, 8, p.tw, p.tw * 0.15, -9, H * 0.05);
  // (Half its width at each height.)
  const half = (t: number) => p.girth * Math.pow(Math.sin(Math.PI * Math.pow(p.base + (0.97 - p.base) * t, p.peak)), 0.85);
  // (No bough's upper end stands above the leader's tip: the tip is the top of the tree at every
  // size. Left to themselves the upswept boughs near the top overtop it by an amount that
  // changes from one size to the next, and the tree gets shorter as it comes nearer.)
  // (Drawn very small, the top two pixels are the tip's alone: a point, not a bar's flat end.)
  const under = (y: number, rise: number) => Math.max(y, p.top[1] + 0.012 * H + rise + (H < 26 ? 2 : 0));
  for (let i = 0; i < p.rows; i++) {
    const t = i / (p.rows - 1),
      o = at(p.foot, p.ctl, p.top, p.from + (0.9 - p.from) * (t + (i ? 0.25 * (R() - 0.5) / p.rows : 0))),
      hw = Math.max(half(t), 1.2),
      hh = Math.max((p.thick[0] + p.thick[1] * R()) * H * (0.75 + 0.25 * (hw / p.girth)), 1.3);
    for (const sd of [-1, 1]) {
      const up = p.up[0] + p.up[1] * R(),
        full = sd === p.fuller ? 1.12 : 0.95,
        // (Its length is what reaches the outline: half the width, along a slant.)
        w = Math.max((hw * full * (0.56 + 0.1 * R())) / Math.cos(up), hh),
        bx = o[0] + sd * hw * full * 0.46,
        by = under(o[1] - Math.sin(up) * w * 0.55 + (R() - 0.5) * 0.012 * H, Math.sin(up) * w),
        z = (1 - t) * 0.6 + (R() - 0.5) * 0.5;
      bough(bx, by, z, -sd * up, w, hh * (0.85 + 0.3 * R()));
      if (H >= 48 && t < 0.7) curve([o[0], o[1] + 0.01 * H], [(o[0] + bx) / 2, o[1]], [bx, by], 2, p.tw * 0.3, p.tw * 0.12, z - 0.05);
    }
    // (One in front of the leader, standing a little straighter: without it the stem is a stripe.)
    const fx = o[0] + (R() - 0.5) * hw * 0.3, fs = R() < 0.5 ? -1 : 1, ft = 0.5 + 0.4 * R(), fw = Math.max(hw * 0.6, hh);
    bough(fx, under(o[1] - hh * 1.2, Math.sin(ft) * fw), (1 - t) * 0.6 + 0.6, fs * ft, fw, hh);
  }
  // (The tip: a sprig standing on the leader's end, and never under two pixels long and a pixel
  // and a half thick, or it comes and goes from one size to the next and the tree's height with it.)
  const tipW = Math.max(0.05 * H, p.girth * 0.5, 2.2);
  // (Drawn very small the tip is one pixel wide, or the tree is a bar with a flat top.)
  bough(p.top[0], p.top[1] + tipW * 0.75, 0.9, -1.5, tipW, Math.max(p.thick[0] * H * 0.7, H < 26 ? 0.9 : 1.5));
}

function plumes(
  { R, H, curve, at, bough }: Kit,
  p: { foot: P2; top: P2; ctl: P2; tw: number; girth: number; n: number; from: number; long: [number, number]; thick: [number, number]; lean: [number, number]; fuller: number; z: number; limbs?: boolean },
) {
  curve(p.foot, p.ctl, p.top, 8, p.tw, p.tw * 0.12, -9, H * 0.05);
  // (Leafy to the ground: one stout plume up the front of its foot, over the stem, so the stem is
  // not a stripe between the lowest plumes.)
  if (p.from < 0.05) {
    const L0 = (0.24 + 0.06 * R()) * H;
    bough(p.foot[0] + (R() - 0.5) * p.girth * 0.3, p.foot[1] - L0 * 0.36, p.z + 1.6, -1.5 * (R() < 0.5 ? -1 : 1), L0, Math.max(p.girth * 0.85, p.tw * 2, 2));
  }
  for (let i = 0; i < p.n; i++) {
    const t = (i + 0.6 * R()) / p.n, // 0 the lowest plume .. 1 the highest
      sd = i % 3 === 2 ? 0 : i % 3 === 1 ? 1 : -1, // left, right, and one up the front
      o = at(p.foot, p.ctl, p.top, p.from + (0.96 - p.from) * t),
      // (It swells quickly from its foot and draws slowly to the point.)
      half = p.girth * Math.pow(Math.sin(Math.PI * Math.pow(0.05 + 0.93 * t, 0.62)), 0.8) * (sd === p.fuller ? 1.12 : 0.9),
      L = Math.min((p.long[0] + p.long[1] * R()) * H * (1 - 0.45 * t), (o[1] - p.top[1]) * 1.05 + 0.04 * H),
      a = sd * (p.lean[0] + p.lean[1] * R()) * (1 - 0.5 * t), // its lean out from upright
      // (The lowest stand close in and start below where they leave the stem, so their feet run
      // together into the ground and are not three legs with the stem between.)
      low = t < 0.28 && p.from < 0.05,
      mx = o[0] + sd * (low ? Math.max(half, p.girth * 0.5) * 0.3 : half * (0.5 + 0.25 * R())) + Math.sin(a) * L * (low ? 0 : 0.2),
      my = o[1] - L * (low ? 0.34 : 0.5),
      z = p.z + (sd === 0 ? 0.5 : 0) + (1 - t) * 0.9 + (R() - 0.5) * 0.2;
    if (p.limbs && sd && H >= 48) curve([o[0], o[1] + 0.03 * H], [o[0] + sd * half * 0.5, o[1]], [mx, my + L * 0.3], 3, p.tw * 0.34, p.tw * 0.14, -5);
    bough(mx, my, z, -(Math.PI / 2 - Math.abs(a)) * (sd || (R() < 0.5 ? -1 : 1)), L, Math.max((p.thick[0] + p.thick[1] * R()) * H * (0.7 + 0.5 * (half / (p.girth || 1))), 1.4));
  }
  // (The point: stout enough to survive the shrink to small sizes, or the tree's height would jump.)
  bough(p.top[0], p.top[1] + 0.03 * H, p.z + 0.2, -1.5, Math.max(0.06 * H, p.girth * 0.6), Math.max(p.thick[0] * H * 0.9, 1.3));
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
    big = 0.88 + 0.24 * R(), // this tree's reach
    props: P2[] = []; // where on the limbs a bough can stand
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
    if (p.mid) {
      const mx = mid[0] + (R() - 0.5) * 0.05 * H,
        my = level(mid[0], mid[1] - 0.05 * H);
      bough(mx, my, z + 0.3 * (R() - 0.3), p.tilt * sd, W1() * 0.9, H1() * 0.9);
      // (Under a flat roof this bough lies far above its limb: a twig goes up to it, steeply. The
      // owner, of the acacia without them: "Leaves floating above branch".)
      if (p.flat) curve(mid, [mid[0] + (mx - mid[0]) * 0.3, (mid[1] + my) / 2], [mx, my + 0.012 * H], 3, tw * 0.3, tw * 0.17, z - 0.05);
    }
    props.push(end, mid);
    // (Under a flat roof the limbs stand bare against the sky their whole length: stouter to the
    // end, or they break into dashes when the tree is small.)
    curve(o, ctl, end, 5, tw * ((p.limbW ?? 0.6) - 0.2 * up), tw * (p.flat ? 0.3 : 0.26), z - 0.05);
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
  props.push(tip);
  for (let i = 0; i < nT; i++) {
    const x0 = tip[0] + ((i + 0.5) / nT - 0.5) * p.topSpread * H + (R() - 0.5) * 0.06 * H,
      // (A roof bough stays near a limb that can carry it, and stands on a twig from it.)
      prop = props.reduce((a, b) => (Math.abs(b[0] - x0) < Math.abs(a[0] - x0) ? b : a)),
      x = p.flat ? clamp(x0, prop[0] - 0.09 * H, prop[0] + 0.09 * H) : x0,
      y = level(x, tip[1] - (0.1 + 0.08 * R()) * H + Math.abs(x - tip[0]) * 0.3);
    bough(x, y, 0.2 + 0.8 * R(), ((x - tip[0]) / (0.4 * H)) * p.tilt, W1() * 1.05, H1() * 1.05);
    if (p.flat && prop[1] > y + 0.03 * H) curve(prop, [prop[0] + (x - prop[0]) * 0.3, (prop[1] + y) / 2], [x, y + 0.015 * H], 3, tw * 0.28, tw * 0.16, -0.9);
    // (Under a flat roof a twig from the tip would run level like a wire: there the roof's own
    // overlapping boughs join it to the limbs.)
    if (!p.flat) curve(tip, [(tip[0] + x) / 2, Math.max(tip[1], y + 0.04 * H)], [x, y + 0.035 * H], 3, tw * 0.3, tw * 0.14, -0.9);
  }
}

/**
 * A bush: thin stems fanning from one foot to the points of a low dome, a bough on the end of
 * each and one along it; boughs over the top, and low ones in front, down to the ground, so it
 * sits and does not stand on legs.
 */
function bushy(
  { R, H, cx: cx0, curve, bough }: Kit,
  p: { stems: [number, number]; wide: [number, number]; tall: [number, number]; n: [number, number]; w: [number, number]; rmin?: number; tw?: number; sit?: boolean; flat?: number; fill?: number; twigs?: boolean; spread?: number; tilt?: number; jit?: number; core?: boolean; ground?: number; rag?: number },
  at: { dx: number; s: number } = { dx: 0, s: 1 },
) {
  const cx = cx0 + at.dx * H,
    rmin = p.rmin ?? 0.18,
    G = p.ground ?? 0.9, // how far down the picture its leaves come (a bush shut to the ground: lower)
    tw = (0.016 + 0.004 * R()) * H * (p.tw ?? 1),
    // (`rag`: its lowest leaves end at uneven heights, some a little short of the ground: the
    // bottom of a bush is not ruled.)
    rg = () => (p.rag ? p.rag * R() * R() : 0),
    wide = (p.wide[0] + p.wide[1] * R()) * H * at.s,
    tall = (p.tall[0] + p.tall[1] * R()) * H * at.s,
    foot: P2 = [cx, H * 0.95],
    // (A point on the dome: an angle from straight up, and how far out from the foot.)
    on = (a: number, r: number): P2 => [cx + Math.sin(a) * wide * r, foot[1] - Math.cos(a) * tall * r];
  // Stems: thin, fanning from the foot, seen low down where the leaves part.
  const ns = p.stems[0] + Math.floor(R() * (p.stems[1] + 1));
  for (let i = 0; i < ns; i++) {
    const a = ((i + 0.5 * R()) / ns - 0.5) * 2 * 1.25,
      end = on(a, 0.5 + 0.25 * R());
    curve([foot[0] + Math.sin(a) * tw * 2, foot[1] + tw], [cx + Math.sin(a) * wide * 0.25, foot[1] - tall * 0.4], end, 5, tw * 0.8, tw * 0.25, -1);
  }
  // Sprays: many small boughs over the dome, each lying along it (level on top, dipping more and
  // more toward the sides), the outer and upper ones behind, those low in the middle in front.
  // No two at one level: rows of level pads are a stack of pancakes, not a bush.
  const n = p.n[0] + Math.floor(R() * (p.n[1] + 1));
  for (let i = 0; i < n; i++) {
    // (All through the dome, not only on its skin: a bush is full, and its stems show only in
    // glimpses near the foot.)
    const a = ((i + R()) / n - 0.5) * 2 * (p.spread ?? 1.42),
      r = i % 3 === 0 ? 0.75 + 0.25 * R() : rmin + (0.98 - rmin) * R(),
      q = on(a, r),
      w = (p.w[0] + p.w[1] * R()) * H * (0.8 + 0.3 * r);
    bough(q[0], Math.min(q[1], H * (G - rg())), 1 - r + 0.4 * (R() - 0.5), a * (p.tilt ?? 0.5) + (R() - 0.5) * (p.jit ?? 0.3), w, w * (0.42 + 0.14 * R()) * (p.flat ?? 1));
    // (Each on a twig of its own from the foot: a spray that only leans on its neighbours is a
    // loose piece at some heights, and is dropped there.)
    if (p.twigs !== false) curve([foot[0] + Math.sin(a) * tw * 2, foot[1] + tw], [cx + Math.sin(a) * wide * r * 0.3, foot[1] - tall * r * 0.45], [q[0], Math.min(q[1], H * G)], 4, tw * 0.45, tw * 0.22, -1);
  }
  // (A mound's body: broad boughs deep inside, in shade, so the sprays lie on something solid and
  // no daylight or stem shows between them.)
  // (In three rings out from the foot, and a row along the ground: no arch of daylight under it.)
  if (p.fill) {
    // (`core`: only the two inner rings and no row on the ground, so the middle is solid while
    // the rim keeps its air and the stems still show at the foot.)
    for (const [r, k] of p.core ? [[0.3, 0.6], [0.55, 1]] : [[0.3, 0.6], [0.55, 1], [0.78, 1.5]]) {
      const m = Math.max(2, Math.round(p.fill * k));
      for (let i = 0; i < m; i++) {
        const a = ((i + 0.5) / m - 0.5) * 2 * (p.spread ?? 1.42) * 0.92,
          q = on(a, r);
        bough(q[0], Math.min(q[1], H * (G - 0.03)), -3 - r, a * 0.45, (wide * r * 2.4) / m + 0.04 * H, tall * 0.2);
      }
    }
    if (p.sit !== false && !p.core) for (let i = 0; i < 4; i++) bough(cx + ((i + 0.5) / 4 - 0.5) * 2 * wide * 0.8, H * (G - 0.01 - rg()), -2.5, 0, wide * 0.3, tall * 0.14);
  }
  // (And where the outermost sprays meet the ground, one each side lying on it: the bush sits.)
  if (p.sit !== false) for (const sd of [-1, 1]) bough(cx + sd * wide * (0.8 + 0.12 * R()), H * (G - 0.01 + 0.02 * R()), 0.6, sd * 0.35, (p.w[0] + p.w[1] * R()) * H, (p.w[0] + p.w[1] * R()) * H * 0.45);
}

/**
 * Flowers (or berries) along the tops of the boughs laid since `i0`: on a `share` of the boughs
 * that face the viewer, m[0] and up to m[1] more on each, of radius r[0] and up to r[1] more
 * (design px). `up`: how far up the bough they sit (1: along its top; less: in among its leaves).
 */
function onTops(k: Kit, i0: number, share: number, m: [number, number], r: [number, number], up = 1, pick?: (b: Bough) => boolean, tight = false) {
  const { R, H } = k;
  for (let i = i0; i < k.boughs.length; i++) {
    const b = k.boughs[i];
    if (b.z < -1 || (pick && !pick(b)) || R() > share) continue;
    const l0 = (R() - 0.5) * 1.4 * b.w,
      u = H / 128;
    for (let j = 0, n = m[0] + Math.floor(R() * (m[1] + 1)); j < n; j++) {
      // (`tight`: all in one bunch, a berry's width apart.)
      const lx = tight ? l0 + (R() - 0.5) * 5 * u : (R() - 0.5) * 1.7 * b.w,
        ly = tight ? b.h * 0.25 * up + (R() - 0.5) * 3.5 * u : b.h * (0.2 + 0.5 * R()) * up;
      k.bloom(b.x + lx * Math.cos(b.tilt) + ly * Math.sin(b.tilt), b.y + lx * Math.sin(b.tilt) - ly * Math.cos(b.tilt), ((r[0] + r[1] * R()) * H) / 128, true);
    }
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
  spruce: (k) => conical(k, { roots: 0.7, tw: [0.032, 0.006], tiers: [8, 5], reach: [0.17, 0.12], taper: 0.85, droop: [0.36, 0.16], thick: [0.03, 0.024], front: 1, top: 0.085, tuft: [0.026, 0.034], lean: 0.04 }),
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
    forked(k, { tw: [0.034, 0.007], lean: [0.02, 0.05], fork: [0.66, 0.05], tip: [0.25, 0.05], limbs: [6, 2], angle: [1.25, 0.4], len: [0.25, 0.1], lenUp: 0.45, rise: 0.7, ctl: [0.55, 0.3, 0], w: [0.1, 0.05], h: [0.05, 0.025], tilt: 0.3, mid: true, twig: true, tops: [3, 2], topSpread: 0.42, roots: 1, sway: 1.0 }),

  // A birch: a slender white trunk in a slow S; thin limbs sweeping up and arching over; small
  // boughs at their ends with long strings of leaves hanging from them.
  birch({ R, H, cx, curve, at, bough, roots, variant }) {
    // (Which way it leans goes by its number among the kind's drawings, half each way. By lot,
    // four of the six the world uses leaned right, and since every tree of a kind is one of
    // those drawings, a birch wood all leaned one way. And less of a lean: it stood 20 degrees
    // off upright low down.)
    const tw = (0.023 + 0.004 * R()) * H,
      lean = (R() < 2 && variant % 2 ? -1 : 1) * (0.02 + 0.035 * R()) * H,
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
      // (Leaves in front of the stem too, at every other limb: a white stem bare to the top is a
      // flagpole with a crown behind it.)
      if (i % 2 === 0 || tt > 0.6) bough(o[0] + (R() - 0.5) * 0.03 * H, o[1] - 0.03 * H, 0.75 + 0.2 * R(), (R() - 0.5) * 0.3, w * 0.75, (0.03 + 0.015 * R()) * H);
    }
    bough(top[0], top[1] - 0.01 * H, 0.9, (R() - 0.5) * 0.3, (0.055 + 0.03 * R()) * H, (0.035 + 0.02 * R()) * H);
  },

  // A Lombardy poplar: one straight leader; short limbs all the way up it, every one swept steeply
  // upward close to the trunk, each a leafy clump that lies over the foot of the one above. The
  // crown is a spindle: narrow at the foot, widest a third of the way up, a point on top.
  poplar(k) {
    const { R, H, cx, roots } = k,
      tw = (0.019 + 0.004 * R()) * H,
      lean = (R() - 0.5) * 0.07 * H,
      foot: P2 = [cx - lean * 0.3, H * 0.95],
      top: P2 = [cx + lean * 0.7, (0.06 + 0.12 * R()) * H],
      ctl: P2 = [cx + lean * 0.6, H * 0.5];
    // (A small solid base and no side roots: wide roots made a tent under so narrow a tree, and
    // with none the foot was two pixels wide at some sizes and dropped out as the tree came near.
    // Never under a pixel and a quarter, which is what holds it; no wider than that needs, or it is a pot.)
    roots(foot, Math.max(tw * 0.95, 1.25), 0.3);
    // A short length of clean trunk, then tufts all the way up, swept up and a little out.
    spire(k, { foot, top, ctl, tw: tw * 0.95, girth: (0.085 + 0.03 * R()) * H, from: 0.06 + 0.03 * R(), rows: 12 + Math.floor(R() * 3), up: [0.8, 0.16], thick: [0.03, 0.012], peak: 0.6, base: 0.08, fuller: R() < 0.5 ? -1 : 1 });
  },

  // An Italian cypress: one flame, very narrow and dense, dark, on a hand of bare stem.
  cypress(k) {
    const { R, H, cx, roots } = k,
      tw = (0.02 + 0.004 * R()) * H,
      lean = (R() - 0.5) * 0.05 * H,
      foot: P2 = [cx - lean * 0.3, H * 0.95];
    // (A small solid base and no side roots: wide roots made a tent under so narrow a tree, and
    // with none the foot was two pixels wide at some sizes and dropped out as the tree came near.
    // Never under a pixel and a quarter, which is what holds it; no wider than that needs, or it is a pot.)
    roots(foot, Math.max(tw * 0.95, 1.25), 0.3);
    spire(k, { foot, top: [cx + lean * 0.7, (0.04 + 0.12 * R() * R()) * H], ctl: [cx + lean * 0.6, H * 0.5], tw: tw * 0.75, girth: Math.max((0.054 + 0.02 * R()) * H, 1.5), from: 0.04 + 0.015 * R(), rows: 15 + Math.floor(R() * 3), up: [1.0, 0.16], thick: [0.026, 0.008], peak: 0.66, base: 0.17, fuller: R() < 0.5 ? -1 : 1 });
  },

  // A juniper: an old tree of dry hills. A short, thick, twisted trunk in shreddy bark, dividing
  // low into limbs that climb steeply; on them dense dark tufts, standing up, the highest making
  // a ragged point; the wood shows between the tufts.
  // (18 Dec, the owner: "All trees like this are weakest: they look like weird green mass on a
  // stick." It was a cone of small sprays on a stem, like the cypress, and told from it only by
  // colour. A juniper's character is its wood, so it is built as the olive is, on its limbs.)
  juniper: (k) =>
    forked(k, { tw: [0.042, 0.012], lean: [0.03, 0.07], fork: [0.72, 0.06], tip: [0.2, 0.08], limbs: [4, 2], angle: [0.95, 0.25], len: [0.2, 0.12], lenUp: 0.45, rise: 1.0, ctl: [0.5, 0.3, 0.02], w: [0.06, 0.035], h: [0.05, 0.022], tilt: 0.1, mid: true, twig: true, tops: [3, 2], topSpread: 0.26, roots: 1.1, sway: 1.5, limbW: 0.55 }),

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

  // A shrub: a low wide mound. And a second, taller and more open, of finer leaves.
  // (Both have a body of deep boughs behind the sprays in their middle, as the mounds have; the
  // rim keeps its air and the stems show at the foot. Without it the ground shows between the
  // twigs under the arch, and in the world the shrub reads as a hollow shell. Taken by the owner
  // on 16 Dec: "You can fix the shrubs".)
  shrub: (k) => bushy(k, { stems: [5, 2], wide: [0.78, 0.2], tall: [0.78, 0.1], n: [30, 8], w: [0.14, 0.06], fill: 4, core: true }),
  shrub2: (k) => bushy(k, { stems: [5, 3], wide: [0.5, 0.12], tall: [0.8, 0.1], n: [26, 8], w: [0.11, 0.05], fill: 3, core: true }),

  // A coconut palm: a slim ringed trunk in one long curve, a little swollen at the foot; at its top
  // a head of long fronds, the upper ones standing, the lower ones arching over and hanging, and
  // under the head a few nuts.
  palm({ R, H, cx, curve, roots, frond }) {
    const tw = (0.02 + 0.004 * R()) * H,
      lean = (R() < 0.5 ? -1 : 1) * (0.05 + 0.13 * R()) * H,
      foot: P2 = [cx - lean * 0.55, H * 0.95],
      top: P2 = [cx + lean * 0.45, (0.32 + 0.05 * R()) * H];
    roots(foot, tw * 1.3, 0.2);
    curve(foot, [cx - lean * 0.5, H * 0.55], top, 9, tw * 1.25, tw * 0.8, -9, H * 0.05);
    for (let i = 0, m = 2 + Math.floor(R() * 3); i < m; i++) {
      const nx = top[0] + (i - (m - 1) / 2) * tw * 1.2,
        ny = top[1] + (0.02 + 0.012 * R()) * H;
      curve([nx, ny], [nx, ny], [nx + 0.2, ny + 0.2], 1, tw * 0.66, tw * 0.66, -1);
    }
    const n = 8 + Math.floor(R() * 3);
    for (let i = 0; i < n; i++) {
      // (From the far left round over the top to the far right. Long, narrow and well apart: the
      // sky between its fronds is half of what makes a palm.)
      const ang = (i / (n - 1) - 0.5) * 2 * 2.0 + (R() - 0.5) * 0.3,
        low = Math.min(1, Math.abs(ang) / 2.0);
      frond({ x: top[0] + Math.sin(ang) * tw, y: top[1] + 0.01 * H, ang: ang * 0.72, len: (0.35 + 0.1 * R()) * H * (1 - 0.12 * low), droop: Math.min(0.75 + 0.9 * low + 0.35 * R(), 2.85 - Math.abs(ang * 0.72)), z: (i % 2 ? 0.5 : -0.5) * (0.4 + R()), leaf: 4.5 + 1.5 * R(), shape: "palm" });
    }
    // (One or two young fronds standing in the middle, in front.)
    for (let i = 0, m = 1 + Math.floor(R() * 2); i < m; i++) frond({ x: top[0], y: top[1], ang: (R() - 0.5) * 0.8, len: (0.24 + 0.06 * R()) * H, droop: 0.4 + 0.4 * R(), z: 0.9, leaf: 4, shape: "palm" });
  },

  // A fan palm: a stout straight trunk in a lattice of old leaf bases; a round head of big stiff
  // fans, each a pleated wedge with a fingered rim; those low on the head hang; under it a beard
  // of dead fans, straw-pale, against the trunk.
  "fan-palm"({ R, H, cx, curve, roots, frond }) {
    const tw = (0.026 + 0.004 * R()) * H,
      lean = (R() - 0.5) * 0.1 * H,
      foot: P2 = [cx - lean * 0.5, H * 0.95],
      top: P2 = [cx + lean * 0.5, (0.36 + 0.05 * R()) * H];
    roots(foot, tw * 1.25, 0.6);
    // (A slow bend, stouter at the foot: a straight even post is a pole.)
    curve(foot, [cx + lean * 1.4, H * 0.62], top, 7, tw * 1.35, tw * 0.8, -9, H * 0.05);
    // (The beard first, behind everything, narrow, close down the trunk.)
    for (let i = 0, m = 3 + Math.floor(R() * 2); i < m; i++)
      frond({ x: top[0] + (i - (m - 1) / 2) * tw * 0.5, y: top[1] + 0.01 * H, ang: Math.PI + (i - (m - 1) / 2) * 0.22 + (R() - 0.5) * 0.15, len: (0.08 + 0.05 * R()) * H, droop: 0, z: -0.9, leaf: 0, shape: "fan", span: 0.45 + 0.2 * R(), wood: true });
    // (18 Dec: the long-stalked fans were moved in front on pale stalks to mend "floating fans";
    // the owner: "The pale stalks look worse, revert to original". This is the original.)
    // A round head: a ring of fans behind on longer stalks, dimmer, and a ring in front on short
    // ones, each turned the way its stalk goes, those low on the head hanging. Small enough and
    // far enough apart that each is seen whole, as the owner asked (a dozen bigger ones ran
    // together into a mop); each is pleated, with a fingered rim, and the stalks are stout.
    const n = 10 + Math.floor(R() * 2);
    for (let i = 0; i < n; i++) {
      const ang = ((i + 0.5 * (R() - 0.5)) / (n - 1) - 0.5) * 2 * 2.3,
        outer = i % 2 === 0,
        pl = (outer ? 0.16 + 0.03 * R() : 0.07 + 0.025 * R()) * H, // its stalk
        hx = top[0] + Math.sin(ang) * pl,
        hy = top[1] - Math.cos(ang) * pl * 0.9 - 0.01 * H;
      curve(top, [(top[0] + hx) / 2, (top[1] + hy) / 2 - 0.02 * H], [hx, hy], 3, tw * 0.3, tw * 0.2, -1);
      frond({ x: hx, y: hy, ang: ang * 0.9, len: (0.09 + 0.02 * R()) * H, droop: 0, z: (outer ? -0.5 : 0.4) + 0.2 * R(), leaf: 0, shape: "fan", span: 2.0 + 0.35 * R() });
    }
    frond({ x: top[0] + (R() - 0.5) * 0.03 * H, y: top[1] - 0.05 * H, ang: (R() - 0.5) * 0.4, len: 0.08 * H, droop: 0, z: 0.95, leaf: 0, shape: "fan", span: 2.3 });
  },

  // A tree fern: a thick fibrous trunk; from its top long fronds arching out level and dipping at
  // their ends, each a long triangle of leaflets either side of a pale rib; young ones standing in
  // the heart, old dead ones hanging brown against the trunk.
  "tree-fern"({ R, H, cx, curve, roots, frond }) {
    const tw = (0.036 + 0.008 * R()) * H,
      lean = (R() - 0.5) * 0.12 * H,
      foot: P2 = [cx - lean * 0.5, H * 0.95],
      top: P2 = [cx + lean * 0.5, (0.5 + 0.07 * R()) * H];
    roots(foot, tw * 1.2, 0.55);
    curve(foot, [cx - lean * 0.2, H * 0.7], top, 6, tw * 1.25, tw * 0.9, -9, H * 0.05);
    for (let i = 0, m = 2 + Math.floor(R() * 3); i < m; i++) {
      const sd = i % 2 ? 1 : -1;
      // (Old fronds: a short skirt hanging close down the trunk under the head. Longer, and
      // standing out to the sides, they are two brown things that nobody can name.)
      frond({ x: top[0] + sd * tw * 0.45, y: top[1] + 0.02 * H, ang: sd * (2.9 + 0.15 * R()), len: (0.05 + 0.04 * R()) * H, droop: 0.1, z: -0.1, leaf: 2, shape: "fern", wood: true });
    }
    // (18 Dec, the owner, on two redraws of this head: "Leaves overlap a lot and there's a weird
    // green mass in the center", then "Fern bush was fine, not sure what the struggle is here".
    // So the head is the fern bush he approved (`ferny`, with the fern's own numbers at the size
    // of this head), set on the trunk: fronds from one point, the middle ones standing and the
    // outer ones arching over and down past the trunk top, light and dark by turns so that each
    // is seen, and two young ones standing in front. The earlier heads were level fronds in a
    // flat disc, whose leaflets all hung straight down like a comb.)
    // (18 Dec, later, the owner on that head: "Nevermind the leaves do need stalks. Keep trying".
    // So each frond stands on a bare stalk for the first fifth of its length: the heart of the
    // head is stalks with sky between them, and the leaf begins clear of the trunk.)
    const hf = (0.44 + 0.04 * R()) * H, // the head's height, as the fern bush's own
      n = 8 + Math.floor(R() * 4),
      spread = 1.3;
    for (let i = 0; i < n; i++) {
      const ang = ((i + 0.6 * (R() - 0.5)) / (n - 1) - 0.5) * 2 * spread,
        out = Math.abs(ang) / spread;
      frond({ x: top[0] + Math.sin(ang) * tw * 0.45, y: top[1] + 0.012 * H - Math.cos(ang) * 0.01 * H, ang: ang * 0.72, len: (0.92 + 0.2 * R()) * hf * (1 - 0.12 * out), droop: Math.min(0.7 + 0.4 * R() + 0.85 * out, 2.9 - Math.abs(ang * 0.72)), z: (i % 2 ? 0.5 : -0.5) * (0.4 + R()), leaf: 6.5 + 2 * R(), shape: "fern", gap: 2.4, bare: 0.2 + 0.06 * R() });
    }
    for (let i = 0; i < 2; i++) frond({ x: top[0] + (R() - 0.5) * tw * 0.5, y: top[1] + 0.01 * H, ang: (R() - 0.5) * 0.7, len: (0.4 + 0.15 * R()) * hf, droop: 0.35 + 0.3 * R(), z: 0.9, leaf: 4, shape: "fern", gap: 2.4 });
  },

  // A banana: a thick green stem of wrapped leaf stalks, the stalks parting at its top; huge
  // paddle leaves ribbed across, the young ones standing, the old ones bent over, their edges
  // torn by the wind.
  banana({ R, H, cx, curve, roots, frond }) {
    const tw = (0.036 + 0.007 * R()) * H,
      lean = (R() - 0.5) * 0.08 * H,
      foot: P2 = [cx - lean * 0.5, H * 0.95],
      top: P2 = [cx + lean * 0.5, (0.52 + 0.06 * R()) * H];
    roots(foot, tw * 1.1, 0.3);
    curve(foot, [cx, H * 0.75], top, 5, tw * 1.15, tw * 0.85, -9, H * 0.05);
    const n = 6 + Math.floor(R() * 3);
    for (let i = 0; i < n; i++) {
      const ang = (i / (n - 1) - 0.5) * 2 * 1.7 + (R() - 0.5) * 0.3,
        low = Math.min(1, Math.abs(ang) / 1.7),
        sx = top[0] + Math.sin(ang) * tw * 0.8,
        sy = top[1] - Math.cos(ang * 0.6) * 0.06 * H;
      curve(top, [(top[0] + sx) / 2, top[1] - 0.03 * H], [sx, sy], 2, tw * 0.55, tw * 0.28, -1);
      // (Some stand, some arch, an old one hangs folded down the stem: no two alike.)
      const hang = low > 0.75 && R() < 0.6;
      frond({ x: sx, y: sy, ang: ang * (hang ? 1.05 : 0.75), len: (0.28 + 0.14 * R()) * H, droop: Math.min(hang ? 1.5 : 0.25 + 0.9 * low * R() + 0.6 * R() * R(), 2.9 - Math.abs(ang * (hang ? 1.05 : 0.75))), z: (i % 2 ? 0.5 : -0.5) * (0.3 + R()), leaf: 4.5 + 3 * R(), shape: "blade" });
    }
    // (The newest leaf, standing, still half furled.)
    frond({ x: top[0], y: top[1] - 0.04 * H, ang: (R() - 0.5) * 0.3, len: 0.28 * H, droop: 0.12, z: 0.9, leaf: 3.5, shape: "blade" });
  },

  // A baobab: a vast trunk that is several great stems grown into one, each a swelling running up
  // it from a flared foot, so the trunk is fluted; at the shoulder each stem leaves the others and
  // goes on as a thick limb, bending out with an elbow and dividing; small layered tufts of leaves
  // at their ends. Its skin is smooth, wrinkled across like an elephant's.
  // (18 Dec, the owner: "in general trunk is the weak part, it needs more detail and bit more
  // realism. Joining with the branches looks abrupt." It was one smooth bottle with the limbs
  // starting behind its top. Now no limb is joined on: each is the upper part of a stem that
  // starts at the ground.)
  baobab({ R, H, cx, curve, at, bough, segs }) {
    const tw = (0.1 + 0.022 * R()) * H, // half the trunk's width at its belly
      lean = (R() - 0.5) * 0.04 * H,
      footY = H * 0.965,
      shY = (0.46 + 0.05 * R()) * H, // where the middle stems part
      n = 3 + Math.floor(R() * 2), // stems
      // (The outer stems first and the middle ones last, so the middle of the trunk lies on top.)
      ks = Array.from({ length: n }, (_, k) => k).sort((p, q) => Math.abs(q - (n - 1) / 2) - Math.abs(p - (n - 1) / 2) || p - q);
    let li = 0;
    for (const k of ks) {
      const f = (k / (n - 1) - 0.5) * 2 + (R() - 0.5) * 0.16, // where it stands across the trunk, -1 .. 1
        af = Math.abs(f),
        from = segs.length,
        rr = tw * (0.6 + 0.1 * R()) * (1 - 0.14 * af),
        // (The trunk's foot is round, seen a little from above: its sides meet the ground higher
        // in the picture than its middle. Level right across, it is sawn off.)
        foot: P2 = [cx + f * tw * 0.8, footY - af * af * 0.012 * H],
        belly: P2 = [cx + lean * 0.45 + f * tw * (0.7 + 0.08 * R()), footY - (footY - shY) * (0.5 + 0.1 * R())],
        // (The outer stems part lower down: the trunk has sloping shoulders, not a flat top.)
        sh: P2 = [cx + lean + f * tw * 0.56, shY + af * (0.05 + 0.03 * R()) * H];
      // The stem: flared at the foot, fullest at the belly, drawing in to the shoulder.
      curve(foot, [cx + f * tw * 0.6, foot[1] - (foot[1] - belly[1]) * 0.3], belly, 14, rr * 1.08, rr, -9, H * 0.05);
      curve(belly, [belly[0] + f * tw * 0.04, (belly[1] + sh[1]) / 2], sh, 12, rr, rr * 0.72, -9, H * 0.05 + (footY - belly[1]));
      for (let i = from; i < segs.length; i++) segs[i].bias = clamp(f, -1, 1) * 0.8;
      // The limbs it becomes (the middle stems divide in two): on up, out, and round an elbow,
      // thinning all the way.
      const m = af < 0.6 || n === 3 ? 2 : 1;
      for (let j = 0; j < m; j++, li++) {
        const ang = clamp(f * 1.05 + (m > 1 ? (j - 0.5) * (0.75 + 0.3 * R()) : 0) + (R() - 0.5) * 0.25, -1.35, 1.35),
          w0 = rr * (m > 1 ? 0.5 : 0.64),
          len = (0.2 + 0.1 * R()) * H * (1 - 0.12 * Math.abs(ang)),
          mid: P2 = [sh[0] + Math.sin(ang) * len * 0.6, sh[1] - Math.cos(ang) * len * 0.45 - 0.05 * H],
          a2 = ang * 0.45 + (R() - 0.5) * 0.7,
          end: P2 = [mid[0] + Math.sin(a2) * len * 0.5, mid[1] - Math.cos(a2) * len * 0.5],
          z = li % 2 ? 0.4 : -0.4,
          tilt = (R() - 0.5) * 0.3,
          c1: P2 = [sh[0] + Math.sin(ang) * len * 0.12, sh[1] - 0.06 * H];
        curve(sh, c1, mid, 4, w0, w0 * 0.45, z);
        curve(mid, [mid[0] + Math.sin(a2) * len * 0.15, mid[1] - len * 0.3], end, 3, w0 * 0.45, w0 * 0.18, z);
        // (And a fork at the elbow, the other way: limbs that divide, not fingers.)
        {
          const a3 = a2 - Math.sign(a2 || 1) * (0.7 + 0.4 * R()),
            e3: P2 = [mid[0] + Math.sin(a3) * len * 0.4, mid[1] - Math.cos(a3) * len * 0.4];
          curve(mid, [(mid[0] + e3[0]) / 2, mid[1] - len * 0.2], e3, 3, w0 * 0.33, w0 * 0.15, z);
          bough(e3[0], e3[1] - 0.02 * H, z - 0.1, (R() - 0.5) * 0.3, (0.05 + 0.03 * R()) * H, (0.028 + 0.012 * R()) * H);
        }
        bough(end[0], end[1] - 0.025 * H, z, tilt, (0.07 + 0.035 * R()) * H, (0.038 + 0.016 * R()) * H);
        bough(end[0] + (R() - 0.5) * 0.08 * H, end[1] - 0.065 * H, z + 0.1, tilt, (0.055 + 0.03 * R()) * H, (0.032 + 0.014 * R()) * H);
        if (R() < 0.7) {
          const q = at(sh, c1, mid, 0.8),
            tx = q[0] + (R() - 0.5) * 0.12 * H,
            ty = q[1] - (0.08 + 0.05 * R()) * H;
          curve(q, [(q[0] + tx) / 2, q[1] - 0.03 * H], [tx, ty], 2, w0 * 0.36, w0 * 0.2, z);
          bough(tx, ty - 0.02 * H, z + 0.2, (R() - 0.5) * 0.3, (0.055 + 0.03 * R()) * H, (0.03 + 0.014 * R()) * H);
        }
      }
    }
    // A root either side, out along the ground and down into it.
    for (const sd of [-1, 1]) {
      const a: P2 = [cx + sd * tw * 0.95, H * 0.925],
        m: P2 = [cx + sd * tw * (1.5 + 0.2 * R()), H * 0.962],
        b: P2 = [cx + sd * tw * (1.9 + 0.4 * R()), H + tw * 0.1];
      segs.push({ a, b: m, ra: tw * 0.36, rb: tw * 0.22, s0: 0, z: -9, root: true, side: true });
      segs.push({ a: m, b, ra: tw * 0.22, rb: tw * 0.1, s0: 0, z: -9, root: true, side: true });
    }
  },

  // A Joshua tree: a shaggy trunk forking into thick arms that go out, turn up and fork again; on
  // the end of each a ball of bayonets pointing every way, dark at its heart, pale at the points.
  // (18 Dec: this is the first drawing the owner saw, put back on his word: "First version with
  // smaller heads was better". Two later tries are in the history: bigger balls at af2afd7, and at
  // c4ee0f4 more arms with heads that point along their arm over a skirt of dead leaves.)
  "joshua-tree"({ R, H, cx, curve, roots, frond }) {
    const tw = (0.038 + 0.008 * R()) * H,
      lean = (R() - 0.5) * 0.08 * H,
      foot: P2 = [cx - lean * 0.5, H * 0.95],
      fork: P2 = [cx + lean * 0.5, (0.52 + 0.1 * R()) * H];
    roots(foot, tw * 1.1, 0.5);
    curve(foot, [cx - lean * 0.3, H * 0.75], fork, 5, tw * 1.2, tw, -9, H * 0.05);
    const arm = (o: P2, ang: number, len: number, w: number, depth: number, z: number) => {
      const a2 = ang * (0.25 + 0.3 * R()), // it turns up
        mid: P2 = [o[0] + Math.sin(ang) * len * 0.55, o[1] - Math.cos(ang) * len * 0.5],
        end: P2 = [mid[0] + Math.sin(a2) * len * 0.5, mid[1] - Math.cos(a2) * len * 0.55];
      curve(o, mid, end, 4, w, w * 0.8, z);
      if (depth > 0 && R() < 0.75) {
        const sp = 0.55 + 0.4 * R();
        arm(end, a2 - sp, len * (0.6 + 0.2 * R()), w * 0.8, depth - 1, z - 0.1);
        arm(end, a2 + sp * (0.7 + 0.5 * R()), len * (0.6 + 0.2 * R()), w * 0.8, depth - 1, z + 0.1);
      } else frond({ x: end[0] + Math.sin(a2) * 0.02 * H, y: end[1] - Math.cos(a2) * 0.02 * H, ang: a2, len: (0.07 + 0.025 * R()) * H, droop: 0, z: z + 0.5, leaf: 0, shape: "spike", span: 5.3 + 0.6 * R() });
    };
    const n = 2 + Math.floor(R() * 2);
    for (let i = 0; i < n; i++) arm(fork, ((i + 0.5) / n - 0.5) * 2 * 0.95 + (R() - 0.5) * 0.3, (0.21 + 0.08 * R()) * H, tw * 0.85, 1 + (R() < 0.4 ? 1 : 0), i % 2 ? 0.3 : -0.3);
  },

  // A snag: a dead tree, bleached and cracked. Its top is broken off in splinters; its limbs are
  // angular, each with an elbow and a stub, some broken off short.
  snag({ R, H, cx, curve, at, roots }) {
    const tw = (0.038 + 0.01 * R()) * H,
      lean = (R() < 0.5 ? -1 : 1) * (0.04 + 0.1 * R()) * H,
      foot: P2 = [cx - lean * 0.5, H * 0.95],
      top: P2 = [cx + lean * 0.5, (0.1 + 0.14 * R()) * H],
      ctl: P2 = [cx - lean * 0.9, H * 0.5];
    roots(foot, tw, 1.2);
    curve(foot, ctl, top, 9, tw * 1.3, tw * 0.6, -9, H * 0.05);
    for (let i = 0, m = 3 + Math.floor(R() * 2); i < m; i++) curve(top, [top[0] + (i - 1) * tw * 0.3, top[1] - 0.02 * H], [top[0] + ((i + 0.5) / m - 0.5) * tw * 1.1, top[1] - (0.03 + 0.06 * R()) * H], 2, tw * 0.3, tw * 0.16, -8);
    const n = 4 + Math.floor(R() * 3);
    let sd = R() < 0.5 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      if (R() < 0.8) sd = -sd;
      const t = 0.3 + (0.6 * (i + R() * 0.6)) / n,
        o = at(foot, ctl, top, t),
        a = sd * (0.8 + 0.9 * R()), // some level, some sagging
        broken = R() < 0.3,
        len = (0.18 + 0.14 * R()) * H * (1.25 - 0.6 * t),
        e1: P2 = [o[0] + Math.sin(a) * len * 0.5, o[1] - Math.cos(a) * len * 0.5],
        kink = (R() < 0.5 ? -1 : 1) * (0.45 + 0.5 * R()),
        a2 = clamp(Math.abs(a + sd * kink), 0.15, 2.1) * sd,
        end: P2 = [e1[0] + Math.sin(a2) * len * 0.5, e1[1] - Math.cos(a2) * len * 0.5],
        w = tw * (0.68 - 0.28 * t);
      curve(o, [(o[0] + e1[0]) / 2, (o[1] + e1[1]) / 2 + 0.012 * H], e1, 3, w, w * 0.62, -5);
      if (broken) continue;
      curve(e1, [(e1[0] + end[0]) / 2 - sd * 0.008 * H, (e1[1] + end[1]) / 2], end, 3, w * 0.6, w * 0.3, -5);
      // (A stub where it turns: the limb that once went on.)
      curve(e1, e1, [e1[0] + Math.sin(a) * len * 0.14, e1[1] - Math.cos(a) * len * 0.14], 1, w * 0.5, w * 0.36, -5);
      if (R() < 0.7) {
        const m: P2 = [(e1[0] + end[0]) / 2, (e1[1] + end[1]) / 2],
          b = a2 + (R() < 0.5 ? -1 : 1) * (0.6 + 0.4 * R()),
          l2 = len * (0.18 + 0.15 * R());
        curve(m, m, [m[0] + Math.sin(b) * l2, m[1] - Math.cos(b) * l2], 2, w * 0.4, w * 0.24, -5);
      }
    }
  },

  // Heather: a low mat, two or three mounds of unequal size run together, of fine upright sprigs.
  heather(k) {
    const { R } = k,
      side = R() < 0.5 ? -1 : 1,
      p = { stems: [0, 0] as [number, number], wide: [0.6, 0.12] as [number, number], tall: [0.8, 0.08] as [number, number], n: [40, 8] as [number, number], w: [0.075, 0.035] as [number, number], flat: 1.2, fill: 4, twigs: false, tilt: 0.6, jit: 1.1 };
    bushy(k, p, { dx: -side * (0.14 + 0.1 * R()), s: 1 });
    bushy(k, { ...p, n: [24, 6], fill: 3 }, { dx: side * (0.42 + 0.1 * R()), s: 0.62 + 0.14 * R() });
    if (R() < 0.6) bushy(k, { ...p, n: [16, 4], fill: 2 }, { dx: -side * (0.62 + 0.08 * R()), s: 0.42 + 0.12 * R() });
  },
  // Sagebrush: stout grey stems fanning from one foot, bare below, each ending in a spray of
  // silver leaves; the sprays close into a ragged cap, wider than it is tall.
  sage: (k) => bushy(k, { stems: [5, 2], wide: [0.62, 0.14], tall: [0.64, 0.08], n: [34, 6], w: [0.1, 0.05], rmin: 0.3, tw: 1.5, sit: false, fill: 4, twigs: false, spread: 1.4 }),
  // ---- Bush species (17 Dec) ----
  // Gorse: a dark spiny bush of upright shoots of many heights standing out of a low body; the
  // yellow flower packed along the upper part of the shoots.
  gorse(k) {
    const { R, H, cx, curve, at, bough, bloom, variant } = k,
      u = H / 128,
      wide = 0.56 + 0.1 * R(),
      lean = (R() - 0.5) * 0.24,
      // (How much of it is in flower: the three drawings differ, from a blaze to a few candles.)
      share = [1, 0.8, 0.6][variant % 3];
    // (Its foot: a low dark body of the same spiny leaf, shut to the ground, that the shoots
    // stand out of. None of them comes from the ground on a bare leg.)
    bushy(k, { stems: [0, 0], wide: [wide * 0.92, 0], tall: [0.4 + 0.06 * R(), 0], n: [22, 5], w: [0.06, 0.03], flat: 1.3, rmin: 0.25, fill: 4, twigs: false, tilt: 0.5, jit: 0.7, spread: 1.35, ground: 0.935, rag: 0.04 });
    const n = 13 + Math.floor(R() * 4);
    for (let i = 0; i < n; i++) {
      // (Two ranks: the back one tall, the front one about half its height and in front of it,
      // so the bush is spires at the top and solid below. No two of a height.)
      const front = i % 3 === 1,
        a = ((i + 0.5 + 0.7 * (R() - 0.5)) / n - 0.5) * 2,
        out = Math.abs(a),
        p0: P2 = [cx + a * wide * 0.62 * H, H * (0.95 - (front ? 0.1 + 0.1 * R() : 0.2 + 0.14 * R()) * (1 - 0.5 * out))],
        len = (front ? 0.3 + 0.2 * R() : 0.48 + 0.3 * R()) * H * (1 - 0.6 * out * out),
        ang = a * 0.8 + lean + (R() - 0.5) * 0.22,
        bow = (R() - 0.5) * 0.12 * len,
        p1: P2 = [p0[0] + Math.sin(ang) * len, p0[1] - Math.cos(ang) * len],
        c: P2 = [(p0[0] + p1[0]) / 2 + bow, (p0[1] + p1[1]) / 2],
        z = front ? 0.5 + 0.3 * R() : -0.6 + 0.4 * R(),
        w0 = (0.062 + 0.02 * R()) * H * (front ? 0.9 : 1),
        fl = R() < share,
        t0 = 0.22 + 0.3 * R();
      curve(p0, c, at(p0, c, p1, 0.85), 4, 0.9 * u, 0.5 * u, z - 0.05);
      // (The shoot: short spiny sprays close up its length, each a little smaller than the one
      // under it, the last a point.)
      const m = Math.max(4, Math.round(len / (0.045 * H)));
      for (let j = 0; j <= m; j++) {
        const t = j / m,
          q = at(p0, c, p1, t),
          w = w0 * (1 - 0.62 * t);
        bough(q[0] + (j % 2 ? 1 : -1) * w * 0.22 * (j < m ? 1 : 0), q[1], z + 0.01 * j, ang * 0.5 + (j % 2 ? 0.35 : -0.35), w, w * (0.62 + 0.2 * R()));
      }
      // (Flower: a knot of small blossoms on each spray of the shoot's upper part, the knots
      // smaller toward the point and leaf between them. 18 Dec: it was packed along the shoot as
      // thick as the shoot, which drew a yellow bar laid on the bush; the owner sent it back.
      // A shoot not in full flower still carries a few.)
      for (let j = 0; j <= m; j++) {
        const t = j / m;
        if (t < t0) continue;
        const q = at(p0, c, p1, t),
          w = w0 * (1 - 0.62 * t),
          nf = Math.round((5 + 4 * R()) * (fl ? 1 : 0.25) * (0.55 + 0.45 * (1 - t)));
        for (let f = 0; f < nf; f++) bloom(q[0] + (j % 2 ? 1 : -1) * w * 0.3 + (R() - 0.5) * 1.15 * w, q[1] - w * 0.2 + (R() - 0.5) * 0.6 * w, (1.5 + 0.9 * R()) * u);
      }
    }
  },
  // Mastic: an old evergreen, wider than tall: a dense dark roof of small leathery leaves that
  // comes down to the ground at its sides, and under its middle, in shade, the short crooked
  // stems that carry it; red berries in a few tight bunches.
  mastic(k) {
    const { R, H, cx, curve, bough, bloom, variant } = k,
      u = H / 128,
      side = R() < 0.5 ? -1 : 1,
      // (18 Dec, the owner: "Is it supposed to be this lopsided? If not fix." It was not: the dome
      // stood a tenth of its height off its foot with one low mound at one side only, so one side
      // swept to the ground and the other hung open. Now the dome sits over its stems and has a
      // low mound at each side, the one a little bigger than the other.)
      dx = -side * 0.02 * R(),
      wide = 0.74 + 0.1 * R(),
      tall = 0.84 + 0.06 * R(),
      tw = (0.02 + 0.005 * R()) * H,
      x0 = cx + dx * H,
      on = (a: number, r: number): P2 => [x0 + Math.sin(a) * wide * H * r, H * 0.95 - Math.cos(a) * tall * H * r],
      i0 = k.boughs.length;
    // (Stems: four to six from a foot a hand wide, crooked, forking once, into the roof.)
    for (let i = 0, ns = 4 + Math.floor(R() * 3); i < ns; i++) {
      const a = ((i + 0.5 + 0.4 * (R() - 0.5)) / ns - 0.5) * 2 * 0.95,
        foot: P2 = [x0 + a * 0.1 * H, H * 0.95 + tw],
        elbow = on(a * 0.8 + (R() - 0.5) * 0.3, 0.22 + 0.08 * R()),
        end = on(a + (R() - 0.5) * 0.2, 0.5 + 0.1 * R());
      curve(foot, [foot[0] + (R() - 0.5) * 0.06 * H, (foot[1] + elbow[1]) / 2], elbow, 4, tw * (1.1 - 0.2 * Math.abs(a)), tw * 0.75, -6 + 0.1 * i);
      curve(elbow, [(elbow[0] + end[0]) / 2 + (R() - 0.5) * 0.08 * H, (elbow[1] + end[1]) / 2], end, 4, tw * 0.75, tw * 0.4, -6 + 0.1 * i);
      const e2 = on(a * 0.5 + (R() - 0.5) * 0.5, 0.5 + 0.1 * R());
      curve(elbow, [(elbow[0] + e2[0]) / 2, (elbow[1] + e2[1]) / 2 + 0.02 * H], e2, 3, tw * 0.6, tw * 0.35, -6 + 0.1 * i);
    }
    // (The roof: sprays in three shells, the outer in front at the sides and coming to the
    // ground there, the inner behind and in shade; none below a third of its height in the
    // middle, where the stems show. Tilted every way: no one arc repeated.)
    // (Behind them a solid body in shade, in two rings, so no daylight shows through the roof:
    // it is dense, with one dark hollow low in the middle.)
    for (const [r, m] of [[0.56, 7], [0.78, 10]] as const)
      for (let i = 0; i < m; i++) {
        const a = ((i + 0.5) / m - 0.5) * 2 * 1.42,
          q = on(a, r);
        bough(q[0], Math.min(q[1], H * 0.9), -3 - r, a * 0.45, (wide * H * r * 2.6) / m + 0.04 * H, tall * H * 0.17);
      }
    const n = 58 + Math.floor(R() * 8);
    for (let i = 0; i < n; i++) {
      const a = ((i + R()) / n - 0.5) * 2 * 1.5,
        out = Math.abs(a) / 1.5,
        shell = i % 3,
        r = shell === 0 ? 0.88 + 0.12 * R() : shell === 1 ? 0.66 + 0.18 * R() : Math.max(0.44 + 0.16 * R(), out * 0.9),
        q = on(a, r),
        w = (0.07 + 0.04 * R()) * H * (0.8 + 0.3 * r);
      bough(q[0], Math.min(q[1], H * (0.93 - 0.03 * R() * R())), (shell === 2 ? -1.2 : 1 - r) + 0.4 * (R() - 0.5), a * 0.5 + (R() - 0.5) * 0.9, w, w * (0.55 + 0.2 * R()));
    }
    // (A lower mound grown into each side, the one on `side` the bigger.)
    // (Close in: set wide apart they left the stems standing in a cave between two hedges, which
    // is what two blind reviewers saw. The stems show in a narrow dark hollow.)
    for (const [sd, sz] of [[side, 1], [-side, 0.8 + 0.1 * R()]] as const)
      bushy(k, { stems: [0, 0], wide: [(0.32 + 0.06 * R()) * sz, 0], tall: [(0.44 + 0.1 * R()) * sz, 0], n: [Math.round(15 * sz), 4], w: [0.1, 0.045], rmin: 0.2, fill: 4, twigs: false, jit: 0.9, ground: 0.935, rag: 0.035 }, { dx: dx + sd * (wide * (sd === side ? 0.5 : 0.6) + 0.05 * R()), s: 1 });
    // (Berries: a few bunches, each a dozen close together on a spray that faces the viewer.)
    const want = [7, 5, 3][variant % 3] + Math.floor(R() * 2),
      sites: P2[] = [];
    for (let tries = 0; tries < 200 && sites.length < want; tries++) {
      const b = k.boughs[i0 + Math.floor(R() * (k.boughs.length - i0))];
      if (b.z < -0.6 || sites.some((h) => Math.hypot(h[0] - b.x, h[1] - b.y) < 26 * u)) continue;
      sites.push([b.x, b.y]);
      const bx = b.x + (R() - 0.5) * b.w,
        by = b.y - b.h * 0.1;
      for (let j = 0, m = 8 + Math.floor(R() * 5); j < m; j++) {
        const ang = R() * Math.PI * 2,
          d = Math.sqrt(R()) * 3.6 * u;
        bloom(bx + Math.cos(ang) * d * 1.2, by + Math.sin(ang) * d * 0.75, (0.85 + 0.35 * R()) * u, true);
      }
    }
  },
  // Lavender: a low grey-green cushion, and standing out of it all over, on bare thin stalks of
  // many lengths, its spikes of purple flower: more flower than leaf.
  lavender(k) {
    const { R, H, cx, curve, at, bloom, variant } = k,
      u = H / 128,
      wide = 0.6 + 0.1 * R(),
      tall = 0.36 + 0.05 * R(),
      on = (a: number, r: number): P2 => [cx + Math.sin(a) * wide * H * r, H * 0.95 - Math.cos(a) * tall * H * r];
    bushy(k, { stems: [0, 0], wide: [wide, 0], tall: [tall, 0], n: [38, 8], w: [0.07, 0.03], flat: 1.1, fill: 5, twigs: false, tilt: 0.6, jit: 0.9, rag: 0.03 });
    const n = [36, 26, 17][variant % 3] + Math.floor(R() * 6);
    for (let i = 0; i < n; i++) {
      // (Most from the cushion's shoulders, leaning out a little; every third from nearer its
      // middle, standing. No two of a length; each bows a little, outward, under its flower.)
      const inner = i % 3 === 1,
        a = ((i + R()) / n - 0.5) * 2 * 1.2,
        out = Math.abs(a) / 1.2,
        p0 = on(a, inner ? 0.2 + 0.35 * R() : 0.6 + 0.3 * R()),
        len = (0.26 + 0.42 * R() * R() + (inner ? 0.12 : 0)) * H * (1 - 0.35 * out),
        ang = a * (inner ? 0.35 : 0.6) + (R() - 0.5) * 0.35,
        bow = (0.05 + 0.1 * R()) * len * (a < 0 ? -1 : 1),
        p1: P2 = [p0[0] + Math.sin(ang) * len + bow, p0[1] - Math.cos(ang) * len],
        c: P2 = [p0[0] + Math.sin(ang) * len * 0.5 - bow * 0.3, p0[1] - Math.cos(ang) * len * 0.55],
        z = i % 3 === 0 ? -0.5 : 0.6,
        t0 = 0.5 + 0.12 * R();
      // (The stalk stops where its flower starts: seen through the flower it is a burnt match.)
      curve(p0, at(p0, c, p1, t0 * 0.5), at(p0, c, p1, t0), 4, 0.55 * u, 0.45 * u, z);
      // (The spike: whorls of flower up the last part of the stalk, touching, thickest at its middle.)
      // (Close enough to touch at every size: whorls apart are beads on a wire, and at some sizes
      // loose pieces, which are dropped, so the spike would end short there.)
      for (let j = 0, m = Math.max(9, Math.ceil(((1 - t0) * len) / (1.3 * u))); j < m; j++) {
        const sp = j / (m - 1),
          q = at(p0, c, p1, t0 + (1 - t0) * sp);
        bloom(q[0] + (R() - 0.5) * 0.5 * u, q[1], (0.95 + 0.8 * Math.sin(Math.PI * (0.1 + 0.78 * sp))) * u);
      }
    }
  },
  // Rabbitbrush: a broom of many slender pale stems from one narrow foot, bare below and close
  // with narrow leaf above, ending on a dome; a flat head of yellow flower on the ends of the stems.
  rabbitbrush(k) {
    // (18 Dec: the third build. The two before were stems from one foot with leaf up them, which
    // two pairs of blind reviewers saw as a whisk on a handle with a flat pale speckle for leaf.
    // This one has a body: a full round dome of grey-green sprays with light and shade, shut to
    // the ground (stems at its foot read as stray marks, twice), fine upright shoot ends bristling round its top, and the
    // flower where the plant carries it: flat-topped heads of many florets massed over the top
    // of the dome, thinning down its shoulders, bigger and smaller, some run together.)
    const { R, H, cx, bough, bloom, variant } = k,
      u = H / 128,
      wide = 0.5 + 0.08 * R(),
      tall = 0.7 + 0.1 * R(),
      lean = (R() - 0.5) * 0.1,
      share = [0.95, 0.72, 0.5][variant % 3],
      on = (a: number, r: number): P2 => [cx + (Math.sin(a) * wide * r + lean * r) * H, H * 0.95 - Math.cos(a) * tall * H * r];
    bushy(k, { stems: [0, 0], wide: [wide * 0.96, 0], tall: [tall * 0.95, 0], n: [34, 6], w: [0.07, 0.03], rmin: 0.3, fill: 5, twigs: false, tilt: 0.5, jit: 0.8, ground: 0.93, rag: 0.05 }, { dx: lean * 0.5, s: 1 });
    const n = 26 + Math.floor(R() * 5);
    for (let i = 0; i < n; i++) {
      // (Shoot ends: on the outline and, every second, on the face of the dome, in front.)
      const face = i % 2 === 1,
        a = ((i + 0.5 + 0.6 * (R() - 0.5)) / n - 0.5) * 2 * 1.15,
        out = Math.abs(a) / 1.15,
        q = on(a * (face ? 0.8 : 1), face ? 0.4 + 0.45 * R() : 0.93 + 0.09 * R()),
        w = (0.045 + 0.02 * R()) * H,
        tl = a * 0.55 + (R() - 0.5) * 0.3;
      bough(q[0], q[1] - w * 0.3, face ? 0.8 : 0.2 - 0.4 * out, tl >= 0 ? -Math.PI / 2 + tl : Math.PI / 2 + tl, w, Math.max(0.017 * H, 1.3));
      if (R() > share * (face ? 0.8 : 1) * (1 - 0.55 * out * out)) continue;
      // (A head: a low dome of florets, flat underneath, tilted with its shoot.)
      const hw = (2.6 + 3.6 * R() * R()) * u * (face ? 0.85 : 1),
        hx = q[0] + Math.sin(tl) * w * 0.9,
        hy = q[1] - w * 0.3 - Math.cos(tl) * w * 0.9;
      for (let j = 0, m = Math.round(6 + (hw / u) * 2.4); j < m; j++) {
        const fx = (R() - 0.5) * 2,
          fy = R();
        bloom(hx + fx * hw, hy - fy * (1 - fx * fx) * hw * 0.75 + fx * Math.sin(tl) * hw * 0.5, (1.15 + 0.7 * R()) * u);
      }
    }
  },
  // A thornbush: many thin pale crooked stems from a wide foot, forking low, opening like a vase
  // to a flat roof of small leaves much wider than it is tall, with sprays down its flanks to
  // half its height; thorns off the stems; daylight through its middle.
  thornbush(k) {
    const { R, H, cx, curve, at, bough } = k,
      u = H / 128,
      tw = (0.0095 + 0.003 * R()) * H,
      roof = (0.3 + 0.05 * R()) * H,
      ns = 7 + Math.floor(R() * 4),
      thorns = (p0: P2, c: P2, p1: P2, z: number) => {
        for (let t = 0.12 + 0.1 * R(); t < 0.95; t += 0.11 + 0.09 * R()) {
          const q = at(p0, c, p1, t),
            sd = R() < 0.5 ? -1 : 1;
          curve(q, q, [q[0] + sd * (2.2 + 1.2 * R()) * u, q[1] - (1 + 1.5 * R()) * u], 1, 0.5 * u, 0.4 * u, z);
        }
      },
      W1 = () => (0.085 + 0.05 * R()) * H,
      H1 = () => (0.028 + 0.012 * R()) * H,
      // (A spray on a twig of its own: the twig a hair behind its spray, so it is seen to carry it.)
      spray = (o: P2, te: P2, z: number, k: number) => {
        const m: P2 = [(o[0] + te[0]) / 2, (o[1] + te[1]) / 2 - 0.02 * H];
        curve(o, m, te, 3, Math.max(tw * 0.5, 0.75 * u), Math.max(tw * 0.3, 0.6 * u), z - 0.05);
        thorns(o, m, te, z - 0.06);
        bough(te[0], te[1] - 0.01 * H, z, ((te[0] - cx) / H) * 0.2, W1() * k, H1());
      };
    for (let i = 0; i < ns; i++) {
      const a = ((i + 0.5 + 0.5 * (R() - 0.5)) / ns - 0.5) * 2,
        out = Math.abs(a),
        foot: P2 = [cx + a * 0.17 * H, H * 0.95 + tw],
        end: P2 = [cx + a * (0.66 + 0.12 * R()) * H, roof + out * out * 0.2 * H + (R() - 0.5) * 0.06 * H],
        // (The elbow low: it forks near the ground, as a bush does, not at head height.)
        elbow: P2 = [cx + a * H * (0.22 + 0.14 * R()) + (R() - 0.5) * 0.1 * H, foot[1] - (foot[1] - end[1]) * (0.26 + 0.16 * R())],
        c1: P2 = [foot[0] + (R() - 0.5) * 0.08 * H, (foot[1] + elbow[1]) / 2],
        c2: P2 = [(elbow[0] + end[0]) / 2 + (R() - 0.5) * 0.14 * H, (elbow[1] + end[1]) / 2 - 0.05 * H],
        z = (i % 2 ? 0.5 : -0.5) * (0.4 + 0.6 * R());
      curve(foot, c1, elbow, 4, tw * (1.2 - 0.3 * out), tw * 0.85, -6 + 0.1 * i);
      curve(elbow, c2, end, 5, tw * 0.85, tw * 0.4, -6 + 0.1 * i);
      thorns(foot, c1, elbow, -5.5);
      thorns(elbow, c2, end, -5.5);
      bough(end[0], end[1] - 0.012 * H, z, a * 0.12, W1(), H1());
      // (A second limb from the elbow, the other way: the fork.)
      const end2: P2 = [elbow[0] + (R() - 0.5) * 0.36 * H - a * 0.1 * H, roof + (0.02 + 0.12 * R()) * H],
        c3: P2 = [(elbow[0] + end2[0]) / 2 + (R() - 0.5) * 0.08 * H, (elbow[1] + end2[1]) / 2];
      curve(elbow, c3, end2, 4, tw * 0.7, tw * 0.35, -6 + 0.1 * i);
      thorns(elbow, c3, end2, -5.5);
      bough(end2[0], end2[1] - 0.012 * H, z + 0.2, 0, W1(), H1());
      for (let j = 0, m = 4 + Math.floor(R() * 2); j < m; j++) {
        // (Twigs to the roof, and every other one to a lower spray under it.)
        const low = j % 2 === 1,
          o = at(elbow, c2, end, low ? 0.05 + 0.4 * R() : 0.2 + 0.6 * R()),
          te: P2 = [o[0] + (R() - 0.5) * 0.3 * H, roof + (low ? 0.08 + 0.16 * R() : (R() - 0.4) * 0.07) * H + out * out * 0.12 * H];
        if (te[1] > o[1] - 0.02 * H) te[1] = o[1] - 0.02 * H;
        spray(o, te, z + (R() - 0.5) * 0.8, low ? 0.75 : 0.9);
      }
      // (Low sprays: the outer stems carry them down their outer side, the inner ones in among
      // the stems, so it is leafy to below half its height and is a bush, not a tree on legs.)
      for (let j = 0, m = 2 + Math.floor(R() * 2); j < m; j++) {
        const o = at(elbow, c2, end, 0.02 + 0.5 * R()),
          te: P2 = [o[0] + (out > 0.45 ? Math.sign(a) * (0.08 + 0.14 * R()) : (R() - 0.5) * 0.24) * H, Math.min(o[1] - 0.02 * H, H * (0.5 + 0.2 * R()))];
        spray(o, te, 0.7 + 0.2 * R(), 0.85);
      }
      // (And one from the stem under the elbow, lower still.)
      if (R() < 0.7) {
        const o = at(foot, c1, elbow, 0.55 + 0.4 * R()),
          te: P2 = [o[0] + (R() < 0.5 ? -1 : 1) * (0.06 + 0.1 * R()) * H, Math.min(o[1] - 0.03 * H, H * (0.62 + 0.14 * R()))];
        spray(o, te, 0.8, 0.8);
      }
    }
  },
  // Dwarf birch: a low open shrub, wider than tall: dark wiry branches spread from the foot and
  // turn up, crooked, with short twigs each side; small round leaves in little bunches on the
  // twigs, the ground seen between.
  "dwarf-birch"(k) {
    const { R, H, cx, curve, at, bough } = k,
      u = H / 128,
      tw = (0.011 + 0.003 * R()) * H,
      ns = 7 + Math.floor(R() * 3),
      lean = (R() - 0.5) * 0.3,
      // (A few small round leaves on a twig's end, and the twig a hair behind them.)
      tuft = (q: P2, z: number, k1 = 1) => {
        const w = (0.04 + 0.016 * R()) * H * k1;
        bough(q[0], q[1] - 0.006 * H, z, (R() - 0.5) * 0.5, w, w * (0.62 + 0.14 * R()));
      };
    for (let i = 0; i < ns; i++) {
      // (Each branch out from the foot and low, then turning up: crooked, in two or three
      // bends. The outer ones lie along the ground before they rise.)
      const a = ((i + 0.5 + 0.5 * (R() - 0.5)) / ns - 0.5) * 2,
        out = Math.abs(a),
        foot: P2 = [cx + a * 0.34 * H, H * 0.95 + tw],
        end: P2 = [cx + (a * (0.84 + 0.16 * R()) + lean * (1 - out)) * H, H * (0.2 + 0.4 * out * out + 0.16 * R())],
        elbow: P2 = [cx + (a * (0.62 + 0.1 * R()) + (R() - 0.5) * 0.14) * H, H * (0.95 - (0.1 + 0.2 * R()) * (1 - 0.6 * out))],
        c1: P2 = [(foot[0] + elbow[0]) / 2 + (R() - 0.5) * 0.06 * H, Math.min(H * 0.95, (foot[1] + elbow[1]) / 2 + 0.05 * H * out)],
        c2: P2 = [elbow[0] + (end[0] - elbow[0]) * (0.7 - 0.3 * out) + (R() - 0.5) * 0.1 * H, elbow[1] + (end[1] - elbow[1]) * (0.25 + 0.3 * out)],
        z = (i % 2 ? 0.5 : -0.5) * (0.4 + 0.6 * R());
      curve(foot, c1, elbow, 5, tw * (1.2 - 0.3 * out), tw * 0.8, -6 + 0.1 * i);
      curve(elbow, c2, end, 6, tw * 0.8, tw * 0.4, -6 + 0.1 * i);
      tuft(end, z);
      // (Twigs: by turns each side all along the branch, short, each bent once, each with leaf
      // at its end and one tuft half way; longer low down, where they reach up into the gaps.)
      for (let t = 0.12 + 0.08 * R(), j = 0; t < 0.97; t += 0.1 + 0.05 * R(), j++) {
        const o = at(elbow, c2, end, t),
          sd = (j % 2 ? 1 : -1) * (a < 0 ? -1 : 1),
          len = (0.2 - 0.1 * t + 0.08 * R()) * H,
          ang = a * 0.5 + sd * (0.5 + 0.4 * R()),
          te: P2 = [o[0] + Math.sin(ang) * len, Math.max(H * 0.06, o[1] - Math.abs(Math.cos(ang)) * len - 0.02 * H)],
          m: P2 = [(o[0] + te[0]) / 2 + sd * 0.03 * H, (o[1] + te[1]) / 2 + 0.015 * H],
          zz = z + (R() - 0.5) * 0.8;
        curve(o, m, te, 3, Math.max(tw * 0.5, 0.7 * u), Math.max(tw * 0.3, 0.55 * u), zz - 0.05);
        tuft(te, zz);
        tuft(at(o, m, te, 0.5 + 0.15 * R()), zz + 0.02, 0.8);
      }
      // (And on the lower branch, twigs straight up into the bush's middle.)
      for (let j = 0, m2 = 2 + Math.floor(R() * 2); j < m2; j++) {
        const o = at(foot, c1, elbow, 0.35 + 0.6 * R()),
          te: P2 = [o[0] + (R() - 0.5) * 0.16 * H, o[1] - (0.12 + 0.22 * R()) * H * (1 - 0.4 * out)],
          m: P2 = [(o[0] + te[0]) / 2 + (R() - 0.5) * 0.05 * H, (o[1] + te[1]) / 2];
        curve(o, m, te, 3, Math.max(tw * 0.5, 0.7 * u), Math.max(tw * 0.3, 0.55 * u), 0.6);
        tuft(te, 0.7 + 0.2 * R());
        tuft(at(o, m, te, 0.55), 0.65, 0.8);
      }
    }
  },
  // A mountain pine: a pine that never makes a trunk. Several stout stems lean out from one foot
  // and curve up, in red-brown bark that shows between the needles; on them level pads of dark
  // needles in tiers, as the pine tree has, the lowest sweeping the ground at the sides. Wider
  // than tall, with sky between its stems.
  "mountain-pine"(k) {
    // (18 Dec, the fourth build. The third was a mound of forty small sprays: too dark it was mud
    // with black gashes, lighter it melted into its ground, and either way nothing in it could be
    // told from anything else. A dwarf pine is a dome of a dozen or so great tufts, each the
    // brush of needles on a branch end: so it is built of few, large, round clumps in three rows,
    // back to front, each with its own light top and shaded underside, over a dark mass that
    // shuts it to the ground. No stems show and nothing stands up out of it.)
    const { R, H, cx, bough } = k,
      side = R() < 0.5 ? -1 : 1,
      wide = 0.6 + 0.1 * R(),
      tall = 0.6 + 0.1 * R(),
      dx = -side * (0.05 + 0.04 * R()),
      on = (d: number, a: number, r: number, s = 1): P2 => [cx + d * H + Math.sin(a) * wide * H * r * s, H * 0.95 - Math.cos(a) * tall * H * r * s],
      mounds: [number, number][] = [[dx, 1], [dx + side * wide * (0.56 + 0.06 * R()), 0.58 + 0.1 * R()]];
    for (const [d, s1] of mounds) {
      // (The dark mass: the old mound, a little smaller, pushed back into shade.)
      const b0 = k.boughs.length;
      bushy(k, { stems: [0, 0], wide: [wide * 0.92, 0], tall: [tall * 0.9, 0], n: [Math.round(22 * s1), 4], w: [0.1, 0.04], rmin: 0.25, fill: 5, twigs: false, tilt: 0.4, jit: 0.8, ground: 0.935, rag: 0.05 }, { dx: d, s: s1 });
      for (let i = b0; i < k.boughs.length; i++) k.boughs[i].z = -1.6 - 0.001 * i;
      // (The tufts: a back row round the top, a middle row, a front row low down; each row's
      // tufts overlap their neighbours and the row behind.)
      // (And a skirt along the ground, in front of all: without it the dark mass is a black band there.)
      for (const [row, r, n, z] of [[0, 0.86, 6, 0.1], [1, 0.6, 5, 0.5], [2, 0.34, 4, 0.9], [3, 0, 4, 1.3]] as const) {
        const m = Math.max(2, Math.round(n * (0.6 + 0.4 * s1)));
        for (let i = 0; i < m; i++) {
          const a = ((i + 0.5 + 0.5 * (R() - 0.5)) / m - 0.5) * 2 * (row === 0 ? 1.15 : row === 1 ? 1.2 : 1.3),
            q: P2 = row === 3 ? [cx + d * H + a * 0.6 * wide * H * s1, H * 0.9] : on(d, a, r * (0.94 + 0.12 * R()), s1),
            w = (0.125 + 0.035 * R()) * H * (0.75 + 0.25 * s1) * (row >= 2 ? 1.15 : 1),
            h = (0.1 + 0.03 * R()) * H * (0.8 + 0.2 * s1) * (row === 3 ? 0.8 : 1);
          bough(q[0], Math.min(q[1], H * 0.9 - h * 0.25), z + 0.2 * R() - 0.25 * Math.abs(a), a * 0.3 + (R() - 0.5) * 0.2, w, h);
        }
      }
    }
  },
  // A bramble: a low thicket, wider than tall, and standing out of it long canes that rise, arch
  // over and hang their tips, leaves in ones and twos along them with the cane seen between;
  // small pale flowers in bunches toward the ends of the canes.
  bramble(k) {
    const { R, H, cx, curve, at, bough, bloom, variant } = k,
      u = H / 128,
      side = R() < 0.5 ? -1 : 1,
      wide = 0.6 + 0.1 * R(),
      tall = 0.4 + 0.08 * R(),
      flowers = [0.75, 0.5, 0.3][variant % 3],
      i0 = k.boughs.length,
      bunch = (x: number, y: number) => {
        for (let j = 0, m = 4 + Math.floor(R() * 4); j < m; j++) bloom(x + (R() - 0.5) * 6.5 * u, y + (R() - 0.5) * 4.5 * u, (1.5 + 0.7 * R()) * u);
      };
    // (The thicket: two heaps of different heights run together, shut to the ground.)
    bushy(k, { stems: [0, 0], wide: [wide, 0], tall: [tall, 0], n: [40, 8], w: [0.065, 0.035], rmin: 0.25, fill: 6, twigs: false, tilt: 0.5, jit: 1.0, ground: 0.935, rag: 0.04 }, { dx: -side * 0.06, s: 1 });
    bushy(k, { stems: [0, 0], wide: [wide * 0.6, 0], tall: [tall * (0.55 + 0.2 * R()), 0], n: [18, 5], w: [0.062, 0.034], rmin: 0.25, fill: 4, twigs: false, tilt: 0.5, jit: 1.0, ground: 0.935, rag: 0.04 }, { dx: side * (wide * 0.62 + 0.06 * R()), s: 1 });
    // (Flower on the heaps too, on sprays that face the viewer: not only along the top.)
    for (let tries = 0, got = 0, want = Math.round(9 * flowers); tries < 80 && got < want; tries++) {
      const b = k.boughs[i0 + Math.floor(R() * (k.boughs.length - i0))];
      if (b.z < 0) continue;
      bunch(b.x + (R() - 0.5) * b.w, b.y - b.h * 0.3);
      got++;
    }
    const nc = 6 + Math.floor(R() * 2);
    for (let i = 0; i < nc; i++) {
      // (Each from in the thicket: up, over in a long low arch, and its tip hanging beyond the
      // thicket's edge or over its flank, short of the ground. They start all across it and go
      // both ways, crossing; no two tops at one height.)
      const sd = i % 2 ? 1 : -1,
        long = i < 2 ? 1 : 0.5 + 0.5 * R(),
        p0: P2 = [cx + (-side * 0.06 + (-sd * 0.25 + (i < 2 ? 0.1 : 0.6) * (R() - 0.3) * sd) * wide) * H, H * (0.95 - tall * (0.5 + 0.3 * R()))],
        span = sd * (0.7 + 0.3 * R()) * wide * H * long,
        top = H * (0.95 - tall - (0.02 + 0.11 * R()) * (0.4 + 0.6 * long)),
        p1: P2 = [p0[0] + span, Math.min(H * 0.84, top + (0.14 + 0.22 * R()) * H * long)],
        c: P2 = [p0[0] + span * (0.45 + 0.15 * R()), 2 * top - 0.5 * (p0[1] + p1[1])],
        z = i % 3 === 2 ? -0.5 : 0.8 + 0.05 * i;
      curve(p0, c, p1, 14, 1.7 * u, 0.9 * u, z > 0 ? 3 : -1);
      for (let t = 0.14 + 0.05 * R(), j = 0; t < 1.05; t += (0.075 + 0.035 * R()) / long, j++) {
        const tt = Math.min(1, t),
          q = at(p0, c, p1, tt),
          q2 = at(p0, c, p1, Math.min(1, tt + 0.05)),
          slope = Math.atan2(q2[1] - q[1], Math.abs(q2[0] - q[0]) + 1e-6) * Math.sign(q2[0] - q[0] || 1),
          w = (0.036 + 0.018 * R()) * H * (1 - 0.25 * tt),
          h = w * (0.6 + 0.15 * R());
        // (By turns over and under the cane and clear of it, so the cane is seen running
        // between its leaves.)
        // (19 Dec: three in four hang under it and one stands over. By turns over and under, the
        // cane showed only in bits between them: short sticks that joined nothing.)
        const ov = j % 4 === 2 ? -1 : 1;
        bough(q[0], q[1] + ov * (h * 0.8 + 0.5 * u), z + 0.1 * R(), slope * 0.6 + (j % 2 ? 0.35 : -0.35), w, h);
        if (tt > 0.5 && R() < flowers) bunch(q[0] + (R() - 0.5) * 3 * u, q[1] + ov * (h * 0.8 + 0.5 * u) - 1.5 * u);
      }
    }
  },
  // Lantana: a sprawling bush of broad leaves, a tall mound and a lower one, with long leafy
  // shoots reaching out of it up and to the sides; on the ends of the shoots, in pairs, flat
  // round heads of orange flower, each a disc of many small florets.
  lantana(k) {
    const { R, H, cx, curve, at, bough, bloom, variant } = k,
      u = H / 128,
      side = R() < 0.5 ? -1 : 1,
      dx = -side * (0.1 + 0.08 * R()),
      wide = 0.5 + 0.08 * R(),
      tall = 0.68 + 0.08 * R(),
      x0 = cx + dx * H,
      // (A head: florets packed in a disc wider than tall, domed a little.)
      head = (x: number, y: number, r: number) => {
        for (let j = 0, m = Math.round(7 + r * r * 1.1); j < m; j++) {
          const ang = R() * Math.PI * 2,
            d = Math.sqrt(R());
          bloom(x + Math.cos(ang) * d * r, y + Math.sin(ang) * d * r * 0.55 - (1 - d) * 0.3 * r, (0.9 + 0.4 * R()) * u);
        }
      };
    bushy(k, { stems: [0, 0], wide: [wide, 0], tall: [tall, 0], n: [26, 6], w: [0.11, 0.05], fill: 4, twigs: false, jit: 0.8, ground: 0.935, rag: 0.04 }, { dx, s: 1 });
    bushy(k, { stems: [0, 0], wide: [wide * (0.6 + 0.15 * R()), 0], tall: [tall * (0.45 + 0.2 * R()), 0], n: [14, 4], w: [0.1, 0.045], fill: 3, twigs: false, jit: 0.8, ground: 0.935, rag: 0.04 }, { dx: dx + side * (wide * 0.85 + 0.08 * R()), s: 1 });
    const ns = [8, 6, 5][variant % 3] + Math.floor(R() * 2);
    for (let i = 0; i < ns; i++) {
      // (Shoots: from in the mound, out past its edge by a quarter of its height or more, each
      // bowing a little under its flower. Spread round it unevenly; no two of a length.)
      const a = ((i + 0.5 + 0.8 * (R() - 0.5)) / ns - 0.5) * 2 * 1.25,
        p0: P2 = [x0 + Math.sin(a) * wide * H * 0.6, H * 0.95 - Math.cos(a) * tall * H * 0.6],
        len = (0.26 + 0.24 * R()) * H + 0.4 * (1 - Math.cos(a)) * wide * H * 0.5,
        ang = a * 0.95 + (R() - 0.5) * 0.3,
        p1: P2 = [p0[0] + Math.sin(ang) * len, Math.min(H * 0.86, p0[1] - Math.cos(ang) * len + 0.04 * H * Math.abs(Math.sin(ang)))],
        c: P2 = [p0[0] + Math.sin(ang) * len * 0.55, p0[1] - Math.cos(ang) * len * 0.62 - 0.03 * H],
        z = i % 3 === 0 ? -0.4 : 0.7 + 0.05 * i;
      curve(p0, c, at(p0, c, p1, 0.94), 5, 0.95 * u, 0.6 * u, z - 0.05);
      // (Leaves in pairs up the shoot, one each side, smaller toward its end.)
      for (let t = 0.3, j = 0; t < 0.9; t += 0.2, j++) {
        const q = at(p0, c, p1, t),
          w = (0.055 + 0.02 * R()) * H * (1.1 - 0.4 * t),
          nx = Math.cos(ang),
          ny = Math.sin(ang);
        for (const sd of [-1, 1]) bough(q[0] + sd * nx * w * 0.8, q[1] + sd * ny * w * 0.8, z + 0.02 * j, ang * 0.3 + sd * 0.5, w, w * (0.55 + 0.1 * R()));
      }
      // (The heads: two side by side at the shoot's end, one smaller, a small leaf under them.)
      const r1 = (4.2 + 1.4 * R()) * u;
      bough(p1[0], p1[1] + 0.012 * H, z + 0.1, ang * 0.3, 0.05 * H, 0.026 * H);
      head(p1[0] - Math.cos(ang) * r1 * 0.7, p1[1] - 0.02 * H - Math.sin(ang) * r1 * 0.5, r1);
      if (R() < 0.75) head(p1[0] + Math.cos(ang) * r1 * 0.9, p1[1] - 0.012 * H + Math.sin(ang) * r1 * 0.6, r1 * (0.6 + 0.2 * R()));
    }
  },
  // An aroid (elephant's ear): a clump of long stalks from a foot a hand wide, each carrying
  // one great heart-shaped leaf that hangs point down; the middle leaves stand higher, the outer
  // lean out; small young leaves low at the foot.
  aroid(k) {
    const { R, H, cx, curve, frond } = k,
      u = H / 128,
      foot: P2 = [cx, H * 0.95],
      n = 7 + Math.floor(R() * 3);
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5 + 0.5 * (R() - 0.5)) / n - 0.5) * 2 * 1.0,
        out = Math.abs(a),
        plen = (0.5 + 0.3 * R()) * H * (1 - 0.3 * out),
        top: P2 = [cx + Math.sin(a) * plen * 0.95, foot[1] - Math.cos(a * 0.8) * plen],
        c: P2 = [cx + Math.sin(a) * plen * 0.2, foot[1] - plen * 0.62],
        z = (i % 2 ? 0.5 : -0.5) * (0.3 + R()),
        sd = a === 0 ? 1 : Math.sign(a) * (out < 0.25 && R() < 0.5 ? -1 : 1);
      curve([foot[0] + a * 22 * u, foot[1] + 2 * u], [c[0] + a * 12 * u, c[1]], top, 6, 1.8 * u, 1.1 * u, z > 0 ? 1 + 0.01 * i : -1 + 0.01 * i);
      frond({ x: top[0], y: top[1], ang: sd * (1.9 + 0.7 * R() - 0.5 * out), len: (0.3 + 0.12 * R()) * H, droop: 0.15 + 0.3 * R(), z, leaf: 13 + 5 * R(), shape: "heart" });
    }
    // (Young leaves low at the foot, each side and in front: short stalks, small blades. The clump
    // has a base, and does not stand on a point.)
    for (let i = 0, m = 3 + Math.floor(R() * 2); i < m; i++) {
      const sd = i % 2 ? 1 : -1,
        x = cx + sd * (0.06 + 0.22 * R()) * H,
        top: P2 = [x, H * (0.62 + 0.16 * R())];
      curve([foot[0] + sd * (10 + 14 * R()) * u, foot[1] + 2 * u], [(foot[0] + x) / 2 + sd * 6 * u, H * 0.8], top, 4, 1.5 * u, 0.9 * u, 2);
      frond({ x: top[0], y: top[1], ang: sd * (2.3 + 0.6 * R()), len: (0.17 + 0.07 * R()) * H, droop: 0.1, z: 0.95, leaf: 9 + 4 * R(), shape: "heart" });
    }
  },
  // Moss: one long low mat of three humps, tight and fine, no stem to be seen.
  moss(k) {
    const { R } = k,
      p = { stems: [0, 0] as [number, number], wide: [0.72, 0.16] as [number, number], tall: [0.78, 0.1] as [number, number], n: [60, 12] as [number, number], w: [0.05, 0.03] as [number, number], flat: 1.1, fill: 4, twigs: false, tilt: 0.6, jit: 1.1 };
    bushy(k, p, { dx: (R() - 0.5) * 0.3, s: 1 });
    bushy(k, p, { dx: -(0.72 + 0.12 * R()), s: 0.55 + 0.25 * R() });
    bushy(k, p, { dx: 0.72 + 0.12 * R(), s: 0.55 + 0.25 * R() });
  },
  // A cushion plant: one tight dome, and small flowers scattered over its top.
  cushion(k) {
    const { R, H, cx, bloom } = k,
      wide = 1.02 + 0.14 * R(),
      tall = 0.82 + 0.05 * R();
    bushy(k, { stems: [0, 0], wide: [wide, 0], tall: [tall, 0], n: [110, 20], w: [0.05, 0.025], flat: 1.1, fill: 6, twigs: false, tilt: 0.6, jit: 1.1 });
    // (In drifts of a few together, most on the lit side: scattered singly they are confetti.)
    for (let g = 0, ng = 6 + Math.floor(R() * 4); g < ng; g++) {
      // (All over the dome, more toward the light; each drift close enough to run together into
      // a patch of blossom.)
      const a0 = (R() - 0.56) * 2 * 1.1,
        r0 = 0.5 + 0.45 * R();
      for (let i = 0, n = 5 + Math.floor(R() * 5); i < n; i++) {
        const a = a0 + (R() - 0.5) * 0.2,
          r = r0 + (R() - 0.5) * 0.1;
        bloom(cx + Math.sin(a) * wide * H * r, H * 0.95 - Math.cos(a) * tall * H * r, ((2.2 + 1.1 * R()) * H) / 128, true);
      }
    }
  },
  // A fern: a shuttlecock of fronds from one foot, the outer ones arching over to the ground, a
  // few young ones standing in the middle. And a second, lower, of fewer, broader fronds.
  fern: (k) => ferny(k, { n: [8, 3], spread: 1.25, len: [0.8, 0.2], droop: [0.5, 0.4], leaf: [13, 4], young: 2 }),
  fern2: (k) => ferny(k, { n: [5, 2], spread: 1.4, len: [0.95, 0.25], droop: [0.8, 0.4], leaf: [19, 5], young: 1 }),
  // A rosette (an agave, a yucca): stiff blades fanning from the ground, the outer ones lying
  // nearly flat, the inner ones standing. The last drawing of the kind is in flower: a tall stalk
  // from its heart with a head of pale bells (and the leaves under half its height).
  rosette({ R, H, cx, frond, curve, bloom, variant }) {
    const spike = variant === 2,
      LH = spike ? H * 0.45 : H,
      u = H / 128,
      foot: P2 = [cx, H * 0.95],
      n = 11 + Math.floor(R() * 5);
    for (let i = 0; i < n; i++) {
      const ang = ((i + 0.5 * (R() - 0.5)) / (n - 1) - 0.5) * 2 * 1.5,
        out = Math.abs(ang) / 1.5;
      frond({ x: foot[0] + Math.sin(ang) * LH * 0.03, y: foot[1] - Math.cos(ang) * LH * 0.02, ang, len: LH * (0.74 + 0.22 * R()) * (1 - 0.1 * out), droop: (0.05 + 0.3 * R()) * out, z: (i % 2 ? 0.45 : -0.5) * (0.3 + R()) + (1 - out) * 0.15, leaf: ((12 + 5 * R()) * LH) / H, shape: "sword" });
    }
    // (Short ones in front, pointing at the viewer: the heart is full, not a fan cut from card.)
    for (let i = 0, m = 2 + Math.floor(R() * 2); i < m; i++) frond({ x: foot[0] + (i - (m - 1) / 2) * LH * 0.06, y: foot[1], ang: (i - (m - 1) / 2) * 0.55 + (R() - 0.5) * 0.3, len: LH * (0.32 + 0.14 * R()), droop: 0, z: 0.9, leaf: ((11 + 3 * R()) * LH) / H, shape: "sword" });
    if (!spike) return;
    const lean = (R() - 0.5) * 0.08 * H,
      top: P2 = [cx + lean, H * 0.05],
      mid: P2 = [cx + lean * 0.2, H * 0.5];
    curve(foot, mid, top, 8, 1.7 * u, 1.0 * u, -1);
    // The head: bells on short stalks all round the stem, most where the head is widest.
    for (let i = 0, m = 46 + Math.floor(R() * 14); i < m; i++) {
      const t = (i + R()) / m,
        q = [top[0] + (mid[0] - top[0]) * t * 0.72, top[1] + (mid[1] - top[1]) * t * 0.8],
        wd = H * 0.075 * Math.pow(Math.sin(Math.PI * clamp(0.06 + 0.9 * t)), 0.7),
        dx = (R() - 0.5) * 2 * wd;
      if (Math.abs(dx) > 3 * u) curve([q[0], q[1] + 2 * u], [q[0] + dx * 0.5, q[1] + 0.5 * u], [q[0] + dx, q[1]], 2, 0.6 * u, 0.5 * u, -1);
      bloom(q[0] + dx, q[1] + (R() - 0.5) * 2 * u, (1.7 + 0.9 * R()) * u);
    }
  },
};

/** Fronds from one foot on the ground: a fern. */
function ferny({ R, H, cx, frond }: Kit, p: { n: [number, number]; spread: number; len: [number, number]; droop: [number, number]; leaf: [number, number]; young: number }) {
  const u = H / 128,
    foot: P2 = [cx, H * 0.96],
    n = p.n[0] + Math.floor(R() * (p.n[1] + 1));
  for (let i = 0; i < n; i++) {
    const ang = ((i + 0.6 * (R() - 0.5)) / (n - 1) - 0.5) * 2 * p.spread,
      out = Math.abs(ang) / p.spread;
    frond({ x: foot[0] + Math.sin(ang) * 2.5 * u, y: foot[1] - Math.cos(ang) * u, ang: ang * 0.72, len: (p.len[0] + p.len[1] * R()) * H * (1 - 0.12 * out), droop: Math.min(p.droop[0] + p.droop[1] * R() + 0.55 * out, 2.5 - Math.abs(ang * 0.72)), z: (i % 2 ? 0.5 : -0.5) * (0.4 + R()), leaf: p.leaf[0] + p.leaf[1] * R(), shape: "fern", gap: 2.4 });
  }
  for (let i = 0; i < p.young; i++) frond({ x: foot[0] + (R() - 0.5) * 4 * u, y: foot[1], ang: (R() - 0.5) * 0.7, len: (0.4 + 0.15 * R()) * H, droop: 0.35 + 0.3 * R(), z: 0.9, leaf: p.leaf[0] * 0.6, shape: "fern", gap: 2.4 });
}

export const BOUGH_KINDS = Object.keys(LOOKS);
/** Changes to kinds the owner has already approved, drawn only when switched on (the studio does,
 * to show them on the review page). An approved kind's drawing does not change until the owner
 * takes the change; then its switch goes, and the change becomes the drawing. */
export const PROPOSED: Record<string, boolean> = {};

export function boughTree(H: number, seed: number, species = "oak", o: { leaf?: string; variant?: number } = {}): Img {
  const look = LOOKS[species],
    R = rng(seed + species.length * 101),
    W = Math.round(H * look.aspect),
    cx = W / 2,
    u1 = H / 128, // one "design pixel": everything is sized for a 128 px tree and scales from it
    // (Proposed, `fineNear`: above 256 px the marks (leaf dabs, needles, bark grain) keep the size
    // they have at 256 px, two pixels, and there are more of them; the masses, limbs and outline
    // keep their form. Without it a 1024 px tree is the 256 px one with marks four times the size.)
    um = PROPOSED.fineNear && u1 > 2 ? 2 : u1,
    fine = um < u1,
    shade = new Uint8Array(W * H), // 0 = empty, else 1 + index
    kind = new Uint8Array(W * H), // 1 leaf, 2 wood
    owner = new Int16Array(W * H).fill(-1);

  // ---------- structure ----------
  const segs: Seg[] = [],
    boughs: Bough[] = [],
    fronds: Frond[] = [],
    blooms: Bloom[] = [];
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
    segs.push({ a: [foot[0], H + tw], b: foot, ra: tw * (1.15 + 0.25 * spread), rb: tw * 1.15, s0: 0, z: -9, root: true });
    // (Roots: one or two a side, each its own length and angle; no two feet the same.)
    if (spread >= 0.5)
      for (const sd of [-1, 1])
        for (let k = 0, nr = 1 + (spread >= 0.9 && R() < 0.45 ? 1 : 0); k < nr; k++)
        {
          // (Out along the ground and then down into it, narrowing: a root, not a wedge.)
          const reach = tw * (1.2 + (0.6 + 1.2 * R()) * spread * (k ? 0.6 : 1)),
            a: P2 = [foot[0] + sd * tw * 0.35, H * (0.93 + 0.015 * k)],
            m: P2 = [foot[0] + sd * (tw * 0.5 + reach * 0.55), H * (0.962 + 0.01 * R())],
            b: P2 = [foot[0] + sd * (tw * 0.5 + reach), H + tw * 0.3];
          segs.push({ a, b: m, ra: tw * (0.62 - 0.15 * k), rb: tw * 0.42, s0: 0, z: -9 + 0.01 * k, root: true, side: true });
          segs.push({ a: m, b, ra: tw * 0.42, rb: tw * 0.2, s0: 0, z: -9 + 0.01 * k, root: true, side: true });
        }
  };
  const bough = (x: number, y: number, z: number, tilt: number, w: number, h: number) => void boughs.push({ x, y, z, w, h, tilt, s: R() * 50 });
  const frond = (f: Frond) => void fronds.push({ ...f });
  const bloom = (x: number, y: number, r: number, onLeaf = false, sq = 1) => void blooms.push({ x, y, r, onLeaf, sq });
  BUILD[species]({ R, H, W, cx, segs, boughs, curve, at, bough, frond, roots, bloom, variant: o.variant ?? 0 });
  /** A frond's rib: points half a design pixel apart, each with its heading. */
  const ribOf = (f: Frond) => {
    const pts: { x: number; y: number; a: number; t: number }[] = [],
      ds = 0.5 * u1,
      n = Math.max(2, Math.ceil(f.len / ds)),
      sg = f.ang >= 0 ? 1 : -1;
    let x = f.x,
      y = f.y;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        a = f.ang + sg * f.droop * Math.pow(t, 1.5);
      pts.push({ x, y, a, t });
      x += Math.sin(a) * ds;
      y -= Math.cos(a) * ds;
    }
    return pts;
  };
  /** A frond's reach: [left, top, right, bottom]. */
  const frondBox = (f: Frond): [number, number, number, number] => {
    if (f.shape === "fan" || f.shape === "spike") return [f.x - f.len, f.y - f.len, f.x + f.len, f.y + f.len];
    const pts = ribOf(f),
      m = f.leaf * u1 * 0.8;
    return [Math.min(...pts.map((p) => p.x)) - m, Math.min(...pts.map((p) => p.y)) - m, Math.max(...pts.map((p) => p.x)) + m, Math.max(...pts.map((p) => p.y)) + m];
  };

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
  const upright = new Set<Bough>();
  {
    // (A bough stood on end, as a column tree's plumes are, reaches up by its length, not its
    // thickness. Till 18 Dec it was measured by its thickness, so a cypress's top ran out of the
    // picture and was cut off flat.)
    for (const b of boughs) if (Math.abs(b.tilt) > 1.3) upright.add(b);
    const F = H * 0.95,
      leafTop = Math.min(...boughs.map((b) => b.y - (upright.has(b) ? b.w * Math.abs(Math.sin(b.tilt)) * 1.02 : b.h * 1.1) - look.sprigs[3] * u1 * 0.6), ...fronds.filter((f) => !f.wood).map((f) => frondBox(f)[1]), ...blooms.map((q) => q.y - q.r)),
      // (A tree with no leaves stands as tall as its wood.)
      topNow = Number.isFinite(leafTop) ? leafTop : Math.min(...segs.map((g) => Math.min(g.a[1] - g.ra, g.b[1] - g.rb))),
      k = clamp((F - 5 * u1) / (F - topNow), 0.8, 1.35),
      sx = (x: number) => footX + (x - footX) * k,
      sy = (y: number) => F - (F - y) * k;
    for (const b of boughs) (b.x = sx(b.x)), (b.y = sy(b.y)), (b.w *= k), (b.h *= k);
    for (const f of fronds) (f.x = sx(f.x)), (f.y = sy(f.y)), (f.len *= k), (f.leaf *= k);
    for (const q of blooms) (q.x = sx(q.x)), (q.y = sy(q.y)), (q.r *= k);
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
    b.y = Math.max(b.y, (upright.has(b) ? b.w * Math.abs(Math.sin(b.tilt)) : b.h) + (upright.has(b) ? 3 : 7) * u1);
    b.x = clamp(b.x, b.w + 6 * u1, W - b.w - 6 * u1);
  }

  // The crown as a whole, for its light.
  const fb = fronds.filter((f) => !f.wood).map(frondBox),
    x0 = Math.min(...boughs.map((b) => b.x - b.w), ...fb.map((q) => q[0])),
    x1 = Math.max(...boughs.map((b) => b.x + b.w), ...fb.map((q) => q[2])),
    y0 = Math.min(...boughs.map((b) => b.y - b.h), ...fb.map((q) => q[1])),
    // (Fronds that hang do not carry the crown's shade down the trunk with them.)
    y1 = Math.max(...boughs.map((b) => b.y + b.h), ...fronds.filter((f) => !f.wood).map((f) => f.y + f.len * 0.05)),
    C: P2 = [(x0 + x1) / 2, (y0 + y1) / 2],
    CR: P2 = [(x1 - x0) / 2, (y1 - y0) / 2];
  const crownLight = (x: number, y: number) => {
    const gx = (x - C[0]) / CR[0],
      gy = (y - C[1]) / CR[1];
    const gv = gy * (look.column ?? 1);
    // (A column lit from its side: a plain run from light on the sun's side to shade on the far
    // one, a little lighter toward the top. Lit as a ball or as a cylinder its light never got
    // past the middle tones, and each bough's own light and shade, which is stronger, made the
    // only pattern: dark patches wherever boughs happened to fall, and no lit side at all.)
    const c = look.side ? clamp(0.56 - look.side * 0.5 * gx - 0.1 * gy) : clamp((dot(norm([gx, gv, Math.sqrt(Math.max(0.05, 1 - Math.min(1, gx * gx + gv * gv)))]), SUN) + 0.35) / 1.3);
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
  // (Kept on the bough itself, with the sine and cosine of its tilt: looked up, not worked out, for
  // every pixel. Same numbers, so the same drawing.)
  type Tab = { top: Float32Array; bot: Float32Array; n: number; tilt: number; ct: number; st: number };
  const tableOf = (b: Bough): Tab => {
    let t = (b as Bough & { tab?: Tab }).tab;
    if (!t) {
      const n = Math.ceil(b.w * 6) + 2;
      t = { top: new Float32Array(n), bot: new Float32Array(n), n, tilt: b.tilt, ct: Math.cos(b.tilt), st: Math.sin(b.tilt) };
      for (let k = 0; k < n; k++) {
        const p = profile0(b, ((k / (n - 1)) * 2 - 1) * b.w);
        t.top[k] = p.top;
        t.bot[k] = p.bot;
      }
      (b as Bough & { tab?: Tab }).tab = t;
    }
    if (t.tilt !== b.tilt) (t.tilt = b.tilt), (t.ct = Math.cos(b.tilt)), (t.st = Math.sin(b.tilt));
    return t;
  };
  const profile = (b: Bough, lx: number) => {
    const t = tableOf(b),
      k = Math.round((clamp(lx / b.w, -1, 1) * 0.5 + 0.5) * (t.n - 1));
    return { top: t.top[k], bot: t.bot[k] };
  };
  /** The picture point for a point given along a bough and up from its middle. */
  const world = (b: Bough, lx: number, ly: number): P2 => [b.x + lx * Math.cos(b.tilt) + ly * Math.sin(b.tilt), b.y + lx * Math.sin(b.tilt) - ly * Math.cos(b.tilt)];
  /** Where a point sits in a bough: along it (-1..1), and from its underside (0) to its top (1). */
  const place = (b: Bough, x: number, y: number) => {
    const t = tableOf(b),
      dx = x - b.x,
      dy = y - b.y,
      ct = t.ct,
      st = t.st,
      lx = dx * ct + dy * st,
      ly = dx * st - dy * ct, // up is positive
      k = Math.round((clamp(lx / b.w, -1, 1) * 0.5 + 0.5) * (t.n - 1)),
      top = t.top[k],
      bot = t.bot[k];
    return { u: lx / b.w, f: (ly - bot) / Math.max(0.5, top - bot), in: Math.abs(lx) < b.w && ly < top && ly > bot };
  };

  // ---------- painting ----------
  const N = 6,
    WN = 6;
  /** A leaf's tone (0 darkest .. 5): how lit the crown is there, and how far up its bough it sits. */
  const GRAD = look.grad ?? 1;
  const leafTone = (c: number, f: number, back: number) => 0.6 + 1.4 * c - back + (0.95 + 2.25 * c) * (GRAD * Math.pow(clamp(f), 0.7) + (1 - GRAD) * 0.55);
  // A leaf mark's shapes, for leaves hanging to the left and to the right (made once, not per leaf).
  const stampsFor = (sd: number): number[][][] =>
        // A broad leaf is a small block; a needle spray is a thin stroke, level or slanting down
        // and out; fine foliage is single pixels and pairs.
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
                ];
  const STAMPS = [stampsFor(-1), stampsFor(1)];
  const paintBough = (b: Bough, bi: number) => {
    const m = Math.ceil(Math.max(b.w, b.h) + 4 * u1),
      // (Boughs on the far side of the crown sit a little in its shade; the body of a mound, deep in it.)
      back = b.z < -1.5 ? 1.0 : b.z < -0.2 ? 0.12 : 0,
      // (A number 0..1 for the two-mark cell a pixel is in.)
      cell = (x: number, y: number, k: number) => {
        const n = Math.sin(Math.floor(x / (2 * um)) * 127.1 + Math.floor(y / (2 * um)) * 311.7 + k * 74.7 + bi) * 43758.5453;
        return n - Math.floor(n);
      };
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
        // (Fine: the dark's edge and tone are broken into bits two marks wide. Smooth, it shows
        // between the small marks as a felt pad with a drawn outline.)
        const jx = fine ? (cell(x, y, 1) - 0.5) * 1.3 * u1 : 0,
          jy = fine ? (cell(x, y, 2) - 0.5) * 1.3 * u1 : 0,
          p = place(b, x + 0.5 + jx, y + 0.5 + jy);
        if (!p.in) continue;
        const i = y * W + x;
        shade[i] = 1 + clamp(Math.round(leafTone(crownLight(x + 0.5, y + 0.5), p.f, back) - 0.8 + (fine ? (cell(x, y, 3) - 0.5) * 0.9 : 0)), 0, N - 1);
        kind[i] = 1;
        owner[i] = bi;
      }
    // Its leaves: small dabs, thick toward the top and thinning toward the underside, brighter as
    // they climb. Laid from the underside up, so the upper ones overlap.
    // (Drawn small, a leaf mark is one pixel, and they need be no closer than the pixels are.)
    const small = u1 < 0.6,
      g = Math.max(0.85, (look.dab === "fine" ? 1.7 : look.dab === "broad" ? 2.7 : 2.3) * u1),
      bs = Math.max(1, Math.round(u1)),
      fs = Math.max(1, Math.round(um)), // a fine mark's pixel size
      perCell = Math.round(((u1 * u1) / (um * um)) * 0.7),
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
    // (A sprig's leaves touch along it. With gaps between them its end is a loose piece at some
    // heights and not at others, and loose pieces are dropped: the outline changed with the size.)
    const step = (len: number) => 1 / Math.max(1, Math.round(len / (1.0 * u1)));
    // (Sprigs and hanging leaves are the bough's outline: they come from the bough's own random
    // numbers, the same at every height the tree is drawn at. Drawn from the shared run, which
    // the leaf marks use up at a rate that depends on the size, the tree had another outline at
    // each height, and jumped where one drawing hands over to the next.)
    const Rb = rng(seed * 7919 + bi * 104729 + 17);
    // Sprigs: twig ends standing out of the bough's top and ends, a few leaves on each. They break
    // its outline into points, so no bough is a smooth pad.
    const nS = look.sprigs[0] + Math.floor(Rb() * (look.sprigs[1] + 1));
    for (let k = 0; k < nS; k++) {
      const lx = (Rb() < 0.5 ? -1 : 1) * (0.25 + 0.75 * Math.sqrt(Rb())) * b.w * 0.95,
        pr = profile(b, lx),
        ang = (lx / b.w) * 1.1 + (Rb() - 0.5) * 0.6, // leaning outward
        len = (look.sprigs[2] + (look.sprigs[3] - look.sprigs[2]) * Rb()) * u1;
      for (let t = 0; t <= 1.001; t += step(len)) {
        const [wx, wy] = world(b, lx + Math.sin(ang) * len * t, pr.top - 0.5 * u1 + Math.cos(ang) * len * t);
        dabs.push({ x: wx, y: wy, f: 1 - 0.25 * t, u: lx / b.w });
      }
    }
    // Drips: leaves hanging below the underside, so it is a fringe and not a cut edge. They hang
    // straight down whatever the bough's tilt.
    const nD = look.drips[0] + Math.floor(Rb() * (look.drips[1] + 1));
    for (let k = 0; k < nD; k++) {
      const lx = (Rb() * 2 - 1) * b.w * 0.85,
        [sx, sy] = world(b, lx, profile(b, lx).bot),
        // (A willow's long strands are the crown's hem. High in the crown they are short: there
        // they would hang in the open sky as a slab with straight sides.)
        reach = look.dripWide ? 0.3 + 0.7 * clamp((b.y - y0) / Math.max(1, y1 - y0) / 0.75) : 1,
        len = (look.drips[2] + (look.drips[3] - look.drips[2]) * Rb()) * u1 * reach,
        // (A curtain is strands, each a little lighter or darker than the next: not one flat sheet.)
        own = look.dripWide ? (Rb() - 0.5) * 0.3 : 0,
        // (Each strand hangs a little off the plumb, its own way: a row of them is not a wall.)
        sway = look.dripWide ? (Rb() - 0.5) * 0.3 * len + (lx / b.w) * 0.1 * len : 0,
        ph = Rb() * 6;
      let n = 0;
      for (let t = 0; t <= 1.001; t += step(len), n++) {
        const dx = sx + Math.sin(t * 3 + k) * 0.6 * u1 + sway * t * t;
        // (Leaves hanging under an ordinary bough pass behind the wood; a willow's curtain hangs in front.)
        if (!look.dripWide) {
          // (Each hanging string a little lighter or darker than the next: side by side in one
          // tone they are a flat slab with square ends.)
          dabs.unshift({ x: dx, y: sy + len * t, f: 0.5 + (vn(lx * 7.3 + b.s) - 0.5) * 0.7 - 0.25 * t, u: lx / b.w, drip: true });
          continue;
        }
        // A willow's strand: light where it leaves the bough, dim at its end, two leaves wide and
        // then one, with a narrow leaf standing off it now to one side, now the other.
        // (Not darker and darker down its length: a curtain shaded top to bottom is a gradient
        // with a flat band at its foot. Each strand keeps about one tone, its own.)
        // (Proposed, `willowDeep`: every third strand hangs deeper in the curtain, in its shade.
        // Tried on 16 Dec and withdrawn: in the world it did not lift the far-off veil. Kept as a
        // switch so the owner can see the two side by side.)
        const f = 0.62 + own * 2.2 - 0.22 * t - (PROPOSED.willowDeep && (k + bi) % 3 === 0 ? 0.36 : 0);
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
        stamps = d.u >= 0 ? STAMPS[1] : STAMPS[0],
        stamp0 = stamps[Math.floor(R() * stamps.length)],
        stamp = small ? stamp0.slice(0, u1 < 0.3 || R() < 0.6 ? 1 : 2) : stamp0,
        v = 1 + clamp(Math.round(tone), 0, N - 1);
      if (fine) {
        // Fine: each mark of the 256 px drawing is a tuft of small ones, where it was and about
        // its tone: lit along its top, dim at its foot, ragged all round, the layer under it
        // showing between them. So the crown keeps the 256 px drawing's clumps and is not even stipple.
        const rows = 1 + Math.max(...stamp.map((c) => c[1]));
        for (const [ox, oy] of stamp)
          for (let q = 0; q < perCell; q++) {
            const rx = R() * 1.3 - 0.15,
              ry = R() * 1.3 - 0.15,
              fv = 1 + clamp(Math.round(tone + 0.75 - (1.5 * (oy + ry)) / rows + (R() - 0.5) * 0.7), 0, N - 1),
              x0 = Math.round(d.x + (ox + rx) * bs),
              y0 = Math.round(d.y + (oy + ry) * vy * bs),
              tall = R() < 0.5 ? 2 : 1;
            for (let by = 0; by < fs * tall; by++)
              for (let bx = 0; bx < fs; bx++) {
                const xi = x0 + bx + (by >= fs ? sd : 0),
                  yi = y0 + by;
                if (xi < 0 || yi < 0 || xi >= W || yi >= H || (d.drip && kind[yi * W + xi] === 2)) continue;
                shade[yi * W + xi] = fv;
                kind[yi * W + xi] = 1;
                owner[yi * W + xi] = bi;
              }
          }
        continue;
      }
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
  // A frond: its rib, and leaflets down both sides of it. The side toward the sun is light and
  // overlaps the other, which hangs and dims toward its tips; fronds on the far side of the head
  // are dimmer throughout. Leaflets are single strokes a design pixel wide, so the frond's edge is
  // their ends: a comb, not a contour.
  const BS = Math.max(1, Math.round(u1)),
    shadedBy = new Int16Array(W * H).fill(-1);
  const paintFrond = (f: Frond, fi: number) => {
    // (First its shade on the fronds behind it, a little down and to the right: one tone. That,
    // and not an outline, is what tells one frond from the next where they overlap.)
    if (!f.wood) frondMarks(f, fi, true);
    frondMarks(f, fi, false);
  };
  const frondMarks = (f: Frond, fi: number, cast: boolean) => {
    const back = f.z < -0.2 ? (f.shape === "fan" ? 0.55 : 0.9) : 0,
      own = boughs.length + fi,
      put = (x: number, y: number, tone: number) => {
        const xi = Math.round(x + (cast ? 1.5 * u1 : 0)),
          yi = Math.round(y + (cast ? 2.5 * u1 : 0)),
          v = f.wood ? 1 + clamp(Math.round(tone * 0.85 + 0.9), 0, WN - 1) : 1 + clamp(Math.round(tone), 0, N - 1);
        for (let by = 0; by < BS; by++)
          for (let bx = 0; bx < BS; bx++) {
            const X = xi + bx,
              Y = yi + by;
            if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
            const i = Y * W + X;
            if (cast) {
              if (kind[i] === 1 && owner[i] !== own && shadedBy[i] !== own) (shade[i] = Math.max(1, shade[i] - 1)), (shadedBy[i] = own);
              continue;
            }
            shade[i] = v;
            kind[i] = f.wood ? 2 : 1;
            owner[i] = f.wood ? -1 : own;
          }
      },
      stroke = (x: number, y: number, vx: number, vy: number, L: number, tone: (s: number) => number, sag = 0) => {
        // (A small drawing has many samples to a pixel, and the last one on a pixel is the one that
        // shows: only that one is worked out. The drawing is the same, made in a fraction of the time.)
        const n = Math.max(1, Math.round(L / (0.7 * u1))),
          ox = cast ? 1.5 * u1 : 0,
          oy = cast ? 2.5 * u1 : 0;
        let nx = Math.round(x + ox),
          ny = Math.round(y + oy);
        for (let k = 0; k <= n; k++) {
          const s = k / n,
            px = nx,
            py = ny;
          if (k < n) {
            const s1 = (k + 1) / n;
            nx = Math.round(x + vx * L * s1 + ox);
            ny = Math.round(y + vy * L * s1 + sag * s1 * s1 * L + oy);
            if (nx === px && ny === py) continue;
          }
          put(x + vx * L * s, y + vy * L * s + sag * s * s * L, cast ? 0 : tone(s));
        }
      };
    if (f.shape === "stalk") {
      // A bare leaf stalk: a pale line, its underside a tone or two down where there is room for
      // one. It casts its line of shade on the leaves behind it like any frond.
      const vx = Math.sin(f.ang),
        vy = -Math.cos(f.ang),
        c = crownLight(f.x + vx * f.len * 0.5, f.y + vy * f.len * 0.5);
      if (BS > 1 || u1 >= 0.75) stroke(f.x, f.y + Math.max(1, BS), vx, vy, f.len, () => leafTone(c, 0.3, back), f.droop);
      stroke(f.x, f.y, vx, vy, f.len, (t) => leafTone(c, 0.72 + 0.2 * t, back), f.droop);
      return;
    }
    if (f.shape === "fan" || f.shape === "spike") {
      // Blades about a point: those that stand are lit, those that lie level or hang are dimmer;
      // every third is a fold in shade. A fan's side blades droop at their tips; bayonets do not.
      const span = f.span ?? 2.6,
        fan = f.shape === "fan",
        // (A fan is a filled sector: its blades touch at the rim. Bayonets stand apart.)
        n = Math.max(5, Math.round((span * f.len) / ((fan ? 0.9 : 3.2) * u1))),
        ks = Array.from({ length: n }, (_, k) => k).sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2));
      for (const k of ks) {
        // A fan's rim is fingers: its blades step long, shorter, short, shorter, and the short
        // one lies in a fold, a tone down. No blade is random: hairs make a fan a mop.
        const th = f.ang + (k / (n - 1) - 0.5) * span + (fan ? 0 : (R() - 0.5) * 0.05),
          // (Each pleat of a fan is three blades: a lit one, the next a little shorter, and a short
          // one down in the fold, in shade. So the fan has ribs out from its heart and its rim is
          // fingers. Evenly lit with an even rim it is a paper cut-out.)
          L = f.len * (fan ? [1, 0.9, 0.74][k % 3] : (0.85 + 0.15 * R()) * (k % 2 ? 1 : 0.86)),
          vx = Math.sin(th),
          vy = -Math.cos(th),
          c = crownLight(f.x + vx * L * 0.6, f.y + vy * L * 0.6),
          base = (fan ? 0.7 + 0.2 * -vy - (k % 3 === 2 ? 0.5 : k % 3 === 1 ? 0.14 : 0) : 0.5 + 0.4 * -vy - (k % 3 === 0 ? 0.2 : 0)) - 0.15 * vx;
        stroke(f.x, f.y, vx, vy, L, (s) => leafTone(c, clamp(fan ? base : base - 0.3 + 0.55 * s), back) - (s < (fan ? 0.3 : 0.15) ? 0.9 : 0), fan ? 0.35 * Math.abs(vx) : 0);
      }
      return;
    }
    if (f.shape === "sword") {
      // A stiff blade: broadest a quarter of the way along, drawn out to a thorn. Two faces either
      // side of its keel, the one toward the sun light, the other in shade; a pale line along the
      // lit edge; dark where it leaves the heart of the plant.
      const pts = ribOf(f),
        wmax = f.leaf * u1 * 0.5;
      for (const p of pts) {
        const wd = wmax * Math.min(1, 0.55 + 1.8 * p.t) * Math.pow(1 - p.t, 0.7),
          px = Math.cos(p.a),
          py = Math.sin(p.a),
          c = crownLight(p.x, p.y),
          m = Math.round(wd / (0.6 * u1));
        for (let j = -m; j <= m; j++) {
          const sgn = m ? j / m : 0,
            lit = sgn * (px * SUN[0] + py * SUN[1]) > 0,
            edge = Math.abs(j) === m && m > 1,
            ft = p.t > 0.955 ? 0.02 : (lit || m === 0 ? (edge ? 1.05 : 0.86 - 0.12 * Math.abs(sgn)) : 0.26 - 0.12 * Math.abs(sgn)) - (p.t < 0.16 ? 0.34 * (1 - p.t / 0.16) + 0.1 : 0) + (j === 0 && m > 1 ? -0.14 : 0);
          put(p.x + px * sgn * wd, p.y + py * sgn * wd, leafTone(c, clamp(ft), back));
        }
      }
      return;
    }
    const pts = ribOf(f),
      heart = f.shape === "heart",
      stepN = f.shape === "blade" || heart ? 1 : 2,
      // (A banana leaf's tears: a leaflet's width missing here and there, a dark fold before it.)
      torn = pts.map((p) => f.shape === "blade" && p.t > 0.15 && R() < 0.035);
    const pitch = f.gap ? Math.max(2, Math.round(f.gap * u1)) : 0;
    for (const pass of [0, 1])
      for (let i = 0, j = 0; i < pts.length; i += stepN, j++) {
        // (A comb: one leaflet a pixel wide every `pitch` pixels along the rib.)
        // (Wherever the rib passes another `pitch` pixels. Asked instead whether the pixel it had
        // reached was a multiple of the pitch, a big drawing, whose steps along the rib are longer
        // than a pixel, stepped over most of them and its fronds were fish bones.)
        if (pitch && i > 0 && Math.floor(((i - stepN) * 0.5 * u1) / pitch) === Math.floor((i * 0.5 * u1) / pitch)) continue;
        const p = pts[i],
          tx = Math.sin(p.a),
          ty = -Math.cos(p.a),
          c = crownLight(p.x, p.y);
        for (const side of [-1, 1]) {
          const px = Math.cos(p.a) * side,
            py = Math.sin(p.a) * side,
            lit = px * SUN[0] + py * SUN[1] > 0;
          if ((pass === 1) !== lit) continue;
          let vx: number, vy: number, L: number, tone: (s: number) => number;
          if (f.shape === "palm") {
            const rhythm = j % 3 === 0 ? -0.5 : 0;
            vx = tx * 0.55 + px * 0.85;
            vy = ty * 0.55 + py * 0.85 + (lit ? 0.15 : 0.55);
            L = f.leaf * u1 * Math.pow(Math.sin(Math.PI * clamp(0.1 + 0.9 * p.t)), 0.5) * (1 - 0.4 * p.t) * (0.75 + 0.5 * R());
            tone = (s) => leafTone(c, lit ? 0.95 - 0.3 * s : 0.6 - 0.5 * s, back) + rhythm;
          } else if (f.shape === "fern") {
            // (No regular light-dark beat along it: that is a weave. Every so often a leaflet is
            // short, so the edge is ragged; the two sides differ in tone, either side of the rib.)
            // (A comb's leaflets by their place, not from the run of random numbers: how many are
            // drawn changes with the size, and the frond must not.)
            const h1 = f.gap ? vn(p.t * 211.3 + fi * 17.7 + side * 5.1) : R(),
              short = (f.gap ? vn(p.t * 97.1 + fi * 3.3 + side * 9.2) < 0.3 : h1 < 0.22) ? 0.6 : 1;
            vx = tx * 0.25 + px;
            vy = ty * 0.25 + py + (lit ? 0.05 : 0.25);
            // (A frond with a bare stalk is a lance: nothing on the stalk, broadening to two
            // fifths of the way along, then drawing out to the tip. Fronds that are broadest
            // where they start run together into one mass round the head they all leave from.)
            const wide = f.bare ? Math.pow(clamp((p.t - f.bare) / 0.24), 0.7) * (p.t < 0.42 ? 1 : Math.pow((1 - p.t) / 0.58, 0.8)) : Math.pow(1 - p.t, 0.75) * Math.min(1, p.t / 0.07);
            L = f.leaf * u1 * wide * (0.85 + 0.3 * (f.gap ? h1 : R())) * short;
            tone = (s) => leafTone(c, lit ? 0.92 - 0.25 * s : 0.5 - 0.35 * s, back);
          } else if (heart) {
            // An elephant's-ear leaf: two round lobes swept back past the stalk, broadest a
            // quarter of the way along, drawn out to a drip tip. Smooth and glossy: a band of
            // shine along the lit half, pale veins fanning from the stalk, a dark far half.
            const back0 = p.t < 0.2 ? 1 - p.t / 0.2 : 0,
              vein = i % 9 === 4 ? 0.55 : 0,
              wp = p.t < 0.2 ? 0.8 + 0.2 * Math.sin((Math.PI / 2) * (p.t / 0.2)) : Math.pow(Math.cos((Math.PI / 2) * ((p.t - 0.2) / 0.8)), 0.85);
            vx = tx * (0.12 - 1.5 * back0) + px;
            vy = ty * (0.12 - 1.5 * back0) + py + (lit ? 0 : 0.1);
            L = f.leaf * u1 * wp * (1 + 0.5 * back0) * (0.97 + 0.04 * R());
            // (Its face has a grain: bands between the veins a part of a tone apart, so it is a
            // leaf's skin and not a flat fill.)
            const grain = (vn(i * 0.31 + fi * 7.7 + side * 2.3) - 0.5) * 0.9;
            tone = (s) => leafTone(c, lit ? 0.8 - 0.1 * s : 0.42 - 0.14 * s, back) + vein * (s < 0.85 ? 1 : 0) + (lit && s > 0.32 && s < 0.6 ? 0.75 : 0) - (s > 0.93 ? 0.5 : 0) + grain + (vn(i * 1.7 + s * 23.1 + fi) - 0.5) * 0.5;
          } else {
            // (Ribbed across: every few pixels along it a vein from the midrib to the edge, a tone
            // down. Torn: a notch in the edge here and there. The edge itself a little uneven.)
            const gap = torn[i] || torn[i - 1] || torn[i - 2],
              vein = i % 5 === 0 ? -0.55 : 0;
            vx = tx * 0.15 + px;
            vy = ty * 0.15 + py + (lit ? 0 : 0.12);
            // (The surface is ribbed in bands a few leaflets wide, each its own tone: not a gradient.)
            const rib = (vn(i * 0.23 + f.x * 0.37 + side) - 0.5) * 1.5;
            L = f.leaf * u1 * Math.pow(Math.sin(Math.PI * clamp(0.03 + 0.97 * p.t)), 0.55) * (gap ? 0.4 : 1) * (0.94 + 0.08 * R());
            tone = (s) => leafTone(c, lit ? 0.92 - 0.12 * s : 0.52 - 0.12 * s, back) + vein + rib;
          }
          const l = Math.hypot(vx, vy) || 1;
          stroke(p.x, p.y, vx / l, vy / l, L, tone);
        }
      }
    for (const p of pts) {
      if (p.t > 0.92) break;
      put(p.x, p.y, leafTone(crownLight(p.x, p.y), 1.05, back) + (f.shape === "blade" || heart ? 0.8 : f.shape === "fern" ? (f.gap ? -1.6 : 0.5) : 0));
    }
  };
  const sideRoot = new Uint8Array(W * H);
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
          ub = S.bias === undefined ? u : clamp(u * 0.42 + S.bias * 0.9, -0.99, 0.99),
          n = norm([-uy * ub, ux * ub, Math.sqrt(Math.max(0, 1 - ub * ub))]),
          along = (S.s0 + len * t) / u1,
          thick = r > 2.2 * u1,
          // Within the crown the wood is in its shade. The shade's edge falls across the trunk on a
          // slant, lower on the side away from the sun, and ragged: a level edge reads as a box.
          edge = y1 + ox * 0.55 + (vn((x / u1) * 0.45 + seed * 1.7) - 0.5) * 5 * u1,
          inside = y + 0.5 < edge && !look.open ? (look.marks === "birch" ? 0.1 : 0.22) : 0,
          l0 = clamp((dot(n, SUN) + 0.35) / 1.3) * (look.barkLight ?? 0.72) - inside,
          // (A thin white stem has no room for a shade side: all dark, it is a black line in the crown.)
          l1 = look.marks === "birch" && !thick ? Math.max(l0, 0.6) : l0,
          // (A root lies low, in the trunk's own shade.)
          l = S.side ? l1 * 0.78 : l1;
        let mark = 0;
        if (look.marks === "birch") {
          // White bark: short dark dashes across it, and rough black bark toward the foot.
          const dash = thick && vn(along * 0.85 + seed * 3) > 0.7 && Math.abs(u - (vn(along * 0.31 + 7) - 0.5) * 1.6) < 0.45;
          if (dash) mark = -2.6;
          // (Patches, with white still showing between them: a foot, not a black spike.)
          // (On the trunk only: a limb's first pixels are not the tree's foot.)
          const low = S.root ? 1 : thick ? clamp(1 - along / (22 * (0.6 + 0.8 * vn(seed * 5)))) : 0;
          if (low > 0 && vn(along * 0.42 + u * 2.3 + seed) < 0.25 + 0.45 * low) mark = Math.min(mark, -1.8 - 1.2 * vn(along * 0.9 + u * 4));
        } else if (look.marks === "pine" && (thick || S.root)) {
          // Plates of bark with dark seams; grey-brown low on the trunk, the orange only higher up.
          const seam = Math.abs(Math.sin(along * 0.33 + Math.sin(u * 2.3 + seed) * 1.6)) < 0.16 || Math.abs(Math.sin(u * 2.6 + along * 0.07 + seed)) < 0.13;
          mark = (seam ? -1.4 : 0) - 1.2 * clamp(1 - along / 55);
        } else if (look.marks === "rings" && thick) {
          // A palm's trunk: a dark ring every few pixels up it, a lighter band above each.
          const q = (((along + u * 0.8) % 4.2) + 4.2) % 4.2;
          mark = q < 1 ? -1.2 : q < 2 ? 0.4 : 0;
        } else if (look.marks === "boots" && thick) {
          // Old leaf bases: a lattice of dark lines crossing both ways.
          mark = Math.abs(Math.sin(along * 0.75 + u * 2.4)) < 0.22 || Math.abs(Math.sin(along * 0.75 - u * 2.4)) < 0.22 ? -1.2 : 0;
        } else if (look.marks === "shag" && r > 1.2 * u1) {
          // Shag: dark flecks and pale ones, short, lying down the stem.
          const g = vn(along * 1.1 + u * 4.3 + seed);
          mark = g < 0.3 ? -1.3 : g > 0.75 ? 0.6 : 0;
        } else if (look.marks === "sheath" && thick) {
          // Wrapped leaf stalks: long slanting seams up the stem, one lip of each in the light.
          const q = Math.sin(along * 0.16 + u * 1.5 + seed);
          mark = Math.abs(q) < 0.12 ? -1.2 : q > 0.75 ? 0.5 : 0;
        } else if (look.marks === "dead" && r > 1.2 * u1) {
          // Dead wood: deep cracks along it.
          const g0 = Math.sin(u * 3.1 + along * 0.13 + seed + 1.5 * Math.sin(along * 0.07));
          mark = Math.abs(g0) < 0.22 ? -1.6 : g0 > 0.8 ? 0.5 : 0;
        } else if (look.marks === "bao" && r > 1.7 * u1) {
          // A baobab's skin: smooth and tight, with short wrinkles across it like an elephant's
          // (each a dark line with the lip under it in the light, broken along its run, and no
          // two rows level), a paler patch here and there where old bark has come away, and a
          // long shallow fold or two running up it.
          const ph = (S.bias ?? 0) * 9.3 + seed,
            q = along / 6.5 + 0.3 * vn(u * 1.2 + ph * 1.7) + 0.35 * vn(along * 0.05 + ph),
            fr = q - Math.floor(q),
            row = Math.floor(q),
            fold = Math.abs(Math.sin(u * 2.1 + along * 0.035 + ph + 0.7 * Math.sin(along * 0.05))) < 0.07,
            // (More of them where the skin is gathered: at the foot and under the shoulder.)
            open = vn(row * 7.3 + u * 1.9 + ph * 0.7) > 0.52 - 0.2 * clamp(1 - along / 26);
          mark = open && fr < 0.17 ? -1.1 : open && fr < 0.34 ? 0.55 : fold ? -0.9 : 0;
          // (Where one stem's flank turns under the next, a crease; its other flank catches the light.)
          if (S.bias !== undefined) mark += u > 0.8 ? -1.2 : u > 0.6 ? -0.5 : u < -0.82 ? 0.5 : 0;
        } else if (look.marks === "smooth" && thick) {
          // Smooth bark: a few long shallow folds, nothing else.
          const g0 = Math.sin(u * 2.6 + along * 0.05 + seed + 0.8 * Math.sin(along * 0.06));
          mark = Math.abs(g0) < 0.09 ? -1 : 0;
        } else if (thick) {
          // The grain runs along the limb and winds slowly round it: dark furrows, a lit ridge by each.
          const g0 = Math.sin(u * 3.4 + along * 0.2 + seed + 1.2 * Math.sin(along * 0.09));
          mark = Math.abs(g0) < 0.2 ? -1.1 : g0 > 0.78 ? 0.5 : 0;
          if (S.root && t < 0.5 && Math.abs(Math.sin(u * 4.5 + seed)) < 0.25) mark -= 1.1;
        }
        // (Fine: a second, finer grain between the furrows, at the size the furrows have at 256 px.)
        if (fine && thick) {
          const gf = vn(along * (u1 / um) * 0.5 + u * 9 + seed * 2.3);
          if (mark > -1) mark += gf < 0.2 ? -0.7 : gf > 0.84 ? 0.4 : 0;
        }
        shade[y * W + x] = 1 + clamp(Math.round(0.4 + l * (WN - 1.2) + mark), 0, WN - 1);
        kind[y * W + x] = 2;
        owner[y * W + x] = -1;
        if (S.side) sideRoot[y * W + x] = 1;
      }
  };
  // Back to front: the trunk, then each limb just before the bough it carries.
  // (All the wood goes behind all the leaves and shows only in the gaps. A limb drawn across
  // foliage reads as a line on top of it, or as a loose fragment where a nearer bough cuts it.)
  const order: ({ z: number; bi: number } | { z: number; fi: number } | { z: number; seg: Seg })[] = [...boughs.map((b, bi) => ({ z: b.z, bi })), ...fronds.map((f, fi) => ({ z: f.z, fi })), ...segs.map((seg) => ({ z: Math.min(seg.z, -5), seg }))];
  order.sort((a, b) => a.z - b.z);
  // (Wood from thin to thick: a limb's blunt start is covered by the trunk it leaves, not laid on it.)
  for (const g of [...segs].sort((a, b) => Math.max(a.ra, a.rb) - Math.max(b.ra, b.rb))) paintSeg(g);
  // A root is solid to the ground: under its curve there is wood in shade, never daylight. (An
  // arc with sky under it is a hoop, and the tree stands on wire.)
  // (The body of it a tone under the root's lightest, two at the ground: filled with the darkest
  // tone it is a black arch, and reads as a hole all the same.)
  for (let x = 0; x < W; x++) {
    let top = 0,
      y0 = 0;
    for (let y = Math.floor(H * 0.9); y < H; y++) {
      const i = y * W + x;
      if (sideRoot[i]) {
        if (!top) y0 = y;
        top = Math.max(top, shade[i]);
      } else if (top && !shade[i]) (shade[i] = Math.max(1, top - (y > (y0 + H) / 2 ? 2 : 1))), (kind[i] = 2), (owner[i] = -1);
    }
  }
  for (const o of order) {
    if ("bi" in o) paintBough(boughs[o.bi], o.bi);
    else if ("fi" in o) paintFrond(fronds[o.fi], o.fi);
  }

  if (look.leafy) for (let i = 0; i < W * H; i++) if (kind[i] === 2) (kind[i] = 1), (shade[i] = Math.min(shade[i], 2)), (owner[i] = 0);

  // No pinholes: a single bare, wood or near-black pixel ringed on all four sides by lighter leaves
  // reads as an error, not as a gap. It takes the darkest of its neighbours' tones.
  // (Twice, and with three sides enough for a bare or wood pixel: holes two pixels wide close too.)
  for (let pass = 0; pass < (look.comb ? 0 : 2 * Math.max(1, Math.round(um))); pass++)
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
  // (Only for a willow's curtain: under other trees the few hanging leaves are told apart by the
  // sky between them, and closed up they are flat blocks.)
  if (look.dripWide) {
    const maxW = Math.max(1, Math.round(1.5 * u1));
    for (let y = 1; y < H; y++)
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        if (kind[i] !== 0 || kind[i - 1] !== 1) continue;
        let x1 = x;
        while (x1 < W - 1 && kind[y * W + x1] === 0 && x1 - x < maxW) x1++;
        if (kind[y * W + x1] !== 1) continue;
        // (Only while both strands run on below: near their ends they part, and the hem is
        // strands of their own lengths, not square tabs.)
        const yb = Math.min(H - 1, y + Math.round(4 * u1));
        if (kind[yb * W + x - 1] !== 1 || kind[yb * W + x1] !== 1) continue;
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
      maxHole = Math.round((look.holes ?? 45) * u1 * u1);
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
  // Flowers: each a small ragged dot, lit from the upper left, its heart a tone down when it is
  // big enough to have one.
  blooms.forEach((q, qi) => {
    // (A flower is never less than a pixel. Drawn small, a bush with all its flowers is a blob of
    // their colour: there, only as many are drawn as keep their share of it.)
    if (look.thin && q.r < 0.56) {
      const h = Math.sin(qi * 91.7 + seed * 3.3) * 43758.5453;
      if (h - Math.floor(h) > Math.PI * q.r * q.r) return;
    }
    const r = Math.max(0.6, q.r),
      big = r > 2.4;
    for (let y = Math.floor(q.y - r); y <= Math.ceil(q.y + r); y++)
      for (let x = Math.floor(q.x - r); x <= Math.ceil(q.x + r); x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const dx = (x + 0.5 - q.x) / r,
          dy = (y + 0.5 - q.y) / (r * (q.sq ?? 1)),
          d = Math.hypot(dx, dy),
          i = y * W + x,
          centre = x === Math.floor(q.x) && y === Math.floor(q.y);
        if (!centre && d > 0.72 + 0.4 * vn(x * 12.9898 + y * 78.233 + qi * 3.1)) continue;
        if (q.onLeaf && kind[i] !== 1 && kind[i] !== 3) continue;
        const side = -dx * 0.6 - dy * 0.8;
        shade[i] = big && d < 0.3 ? 3 : side > 0.2 ? 6 : side > -0.35 ? 5 : 4;
        kind[i] = 3;
        owner[i] = -1;
      }
  });
  if (look.side) {
    // A column's light, as one form (19 Dec). Each bough is painted with its own light top and
    // dark underside and lays its shade on the next; on a narrow column of small upswept boughs
    // that is blotches at random and no lit side, whatever light the crown is given (eight blind
    // reviewers, four drawings). So when all is painted, a leaf's tone is taken again: mostly
    // from where it stands across the column at its height (light on the sun's side, a core of
    // shade past the middle, a little light back at the far edge), and what the boughs made
    // of it is kept at under half strength, as texture.
    const x0 = new Int32Array(H).fill(W), x1 = new Int32Array(H).fill(-1);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (kind[y * W + x] === 1) { if (x < x0[y]) x0[y] = x; x1[y] = x; }
    const span = Math.max(1, Math.round(3 * u1));
    for (let y = 0; y < H; y++) {
      let a = W, b = -1;
      for (let yy = Math.max(0, y - span); yy <= Math.min(H - 1, y + span); yy++) if (x1[yy] >= 0) { a = Math.min(a, x0[yy]); b = Math.max(b, x1[yy]); }
      if (b < 0) continue;
      const mid = (a + b + 1) / 2, half = Math.max(1, (b - a + 1) / 2);
      for (let x = x0[y]; x <= x1[y]; x++) {
        const i = y * W + x;
        if (kind[i] !== 1) continue;
        const g = clamp((x + 0.5 - mid) / half, -1, 1),
          // (0 darkest .. 5: brightest a third of the way in from the sun's side.)
          form = 4.3 - 2.9 * clamp((g + 0.45) / 1.0) - 0.9 * clamp((-0.45 - g) / 0.55) + 0.7 * clamp((g - 0.72) / 0.28) - 0.5 * (y / H - 0.5);
        shade[i] = 1 + clamp(Math.round(form * look.side + (1 - look.side) * (shade[i] - 1) + look.side * 0.42 * (shade[i] - 1 - 2.6)), 0, N - 1);
      }
    }
  }
  if (look.hem)
    for (let x = 0; x < W; x++) {
      // (On the ground along nearly all its length, with a notch up here and there. A fringe that
      // mostly stops short of the ground leaves the mound hovering over it.)
      const yb = H * 0.95 + 2 * u1 - Math.max(0, vn(x / (2.5 * u1) + seed * 3.1) - 0.62) * 9 * u1;
      for (let y = Math.max(0, Math.ceil(yb)); y < H; y++) (shade[y * W + x] = 0), (kind[y * W + x] = 0);
      // (And a column that stops a little short of the ground is carried down to it, in shade.)
      let low = -1;
      for (let y = Math.min(H - 1, Math.ceil(yb) - 1); y >= H * 0.95 - 9 * u1 && y >= 0; y--) if (shade[y * W + x]) { low = y; break; }
      if (low >= 0) for (let y = low + 1; y < Math.ceil(yb) && y < H; y++) (shade[y * W + x] = Math.max(1, shade[low * W + x] - 1)), (kind[y * W + x] = 1), (owner[y * W + x] = owner[low * W + x]);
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
  const ramps: Record<number, number[][]> = { [M.LEAF]: rampHex(o.leaf ?? LEAF_HEX[species] ?? look.leaf), [M.WOOD]: BARKS[look.bark] };
  if (look.bloom) ramps[M.FLOWER] = rampHex(look.bloom);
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
      const m = kind[i] === 2 ? M.WOOD : kind[i] === 3 ? M.FLOWER : M.LEAF,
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
