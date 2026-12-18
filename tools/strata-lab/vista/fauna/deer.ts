// Deer, drawn with the sprite artist's kit (art/kit.ts): a small 3D form of blobs and tubes, lit
// from the upper left and cut into six shades, as the trees and rocks of the style in force are.
// This is the engine's stand-in until the artist draws animals (docs/strata-fauna.md); it lives
// outside art/ so the artist's folder stays theirs.
//
// The deer is built in metres in its own frame (X forward, Y up, Z to its side), posed (a stride
// of the walk or the run, grazing, standing), turned to a facing and drawn H px tall for WORLD_H
// metres, so every pose of a deer is drawn at the same scale.
import { M } from "../../../../engine/strata/world";
import type { Img } from "../draw";
import { Form, type V3 } from "../art/kit";
import { rampHex } from "../art/palette";

/** What a slot's height stands for: a doe's head, standing. */
export const DEER_H = 1.5;
/** The poses and how many frames each has. */
export const DEER_POSES = [
  ["walk", 4],
  ["run", 4],
  ["graze", 1],
  ["stand", 1],
] as const;
export type DeerPose = (typeof DEER_POSES)[number][0];
/** The facings, as the angle the deer is turned toward the viewer from side-on (to the right):
 * side, three-quarters toward, three-quarters away. Facing left is the same drawing mirrored. A deer
 * coming straight on or going straight away is drawn three-quarters: seen end on it is a post on
 * four sticks, and small, a line a pixel wide that broke up. */
export const DEER_FACINGS = [0, 40, -40];
/** Kinds of deer: a hind (no antlers) and a stag. */
export const DEER_KINDS = ["hind", "stag"] as const;
export type DeerKind = (typeof DEER_KINDS)[number];

const COAT = M.SOIL,
  PALE = M.SAND,
  DARK = M.ROCK,
  ANTLER = M.WOOD,
  MANE = M.GRAVEL;

type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;

interface Leg {
  /** Its top (shoulder or hip), forward and up, and its side (+ the side toward the viewer, side-on). */
  top: P2;
  side: number;
  front: boolean;
  /** Segments: length and angle from straight down (+ forward), at rest. */
  seg: [number, number][];
  /** Radius at the top of each segment, and at the hoof. */
  r: number[];
}
const LEGS = (): Leg[] => {
  const out: Leg[] = [];
  for (const side of [1, -1]) {
    out.push({ top: [0.42, 0.9], side, front: true, seg: [[0.27, 0.02], [0.3, 0.04], [0.33, 0.0]], r: [0.075, 0.045, 0.034, 0.028] });
    out.push({ top: [-0.43, 0.93], side, front: false, seg: [[0.3, rad(28)], [0.3, rad(-38)], [0.4, rad(-2)]], r: [0.1, 0.06, 0.034, 0.028] });
  }
  return out;
};
/** Where a leg's joints are: swung by `swing` (radians, + forward) about its top, the lower joints
 * folded by `fold` (0 to 1, a leg lifted and brought forward). */
function legJoints(L: Leg, swing: number, fold: number): P2[] {
  const pts: P2[] = [[...L.top]];
  let [x, y] = L.top;
  L.seg.forEach(([len, a0], k) => {
    let a = a0 + swing;
    // A front leg folds at the knee (the lower leg turns back); a hind leg at the hock (the cannon
    // turns back and up).
    if (L.front) a += k === 1 ? fold * 0.35 : k === 2 ? -fold * 1.5 : 0;
    else a += k === 1 ? -fold * 0.45 : k === 2 ? -fold * 0.9 : 0;
    x += Math.sin(a) * len;
    y -= Math.cos(a) * len;
    pts.push([x, y]);
  });
  return pts;
}

/** Each leg's swing and fold for a pose and frame, and how high the body is lifted off the ground,
 * how far its front is pitched down (radians) and the neck's angle up from level. */
function gait(pose: DeerPose, frame: number) {
  const legs = LEGS(),
    swing: number[] = [],
    fold: number[] = [],
    stance: boolean[] = [];
  let lift = 0,
    pitch = 0,
    neck = 52,
    snout = -38;
  if (pose === "walk") {
    // The walk: hind, fore, hind, fore on alternate sides, each foot down for most of the stride.
    const phase = [0.25, 0.0, 0.75, 0.5];
    legs.forEach((_, i) => {
      const p = (frame / 4 + phase[i]) % 1,
        down = p < 0.62;
      stance.push(down);
      swing.push(down ? 0.24 - (0.48 * p) / 0.62 : -0.24 + 0.48 * (0.5 - 0.5 * Math.cos((Math.PI * (p - 0.62)) / 0.38)));
      fold.push(down ? 0 : Math.sin((Math.PI * (p - 0.62)) / 0.38) * 0.5);
    });
    neck = 48 + (frame % 2) * 3;
  } else if (pose === "run") {
    // A bounding run: stretched out in the air (fore legs reaching forward, hind legs back), landing
    // on the fore legs, gathered (hind legs forward under the body), and pushing off the hind legs.
    // Each leg folds as it swings forward.
    const phase = [0, 0, 0.07, 0.07],
      t = frame / 4;
    legs.forEach((L, i) => {
      const p = (t + phase[i]) % 1,
        c = Math.cos(2 * Math.PI * p),
        sn = Math.sin(2 * Math.PI * p);
      stance.push(false);
      swing.push(L.front ? 0.6 * c : -0.6 * c);
      fold.push((L.front ? Math.max(0, -sn) : Math.max(0, sn)) * 0.85 + 0.1);
    });
    lift = [0.14, 0.03, 0.08, 0.03][frame];
    pitch = [-0.03, 0.07, 0.02, -0.06][frame];
    neck = 30 + [0, 5, 3, -2][frame];
    snout = -22;
  } else {
    legs.forEach((L) => {
      stance.push(true);
      swing.push(pose === "graze" && L.front ? 0.08 : 0);
      fold.push(0);
    });
    if (pose === "graze") (neck = -70), (snout = -100), (pitch = 0.05);
    else (neck = 66), (snout = -28);
  }
  return { legs, swing, fold, stance, lift, pitch, neck: rad(neck), snout: rad(snout) };
}

/** A deer drawn H px tall (for DEER_H metres), in a pose and frame, turned to a facing (index into
 * DEER_FACINGS). In index mode as Vista asks; in colour for sheets. */
export function deer(H: number, kind: DeerKind, pose: DeerPose, frame: number, facing: number): Img {
  const stag = kind === "stag",
    k = stag ? 1.1 : 1,
    s = (H / DEER_H) * k,
    a = rad(DEER_FACINGS[facing]),
    ca = Math.cos(a),
    sa = Math.sin(a),
    W = Math.ceil(H * 1.9) + 12,
    Hh = Math.ceil(H * (stag ? 1.75 : 1.35)) + 10,
    g = gait(pose, frame);
  // The thinnest a limb may be: a pixel across at any size, so legs never break into dots.
  const MIN_R = 0.55;
  // The body's pitch about its middle, then turned to the facing: deer frame (metres) to pixels.
  const cp = Math.cos(g.pitch),
    sp = Math.sin(g.pitch);
  let drop = 0;
  const at = (X: number, Y: number, Z: number): V3 => {
    const x0 = X * cp + (Y - 0.9) * sp,
      y0 = 0.9 + (Y - 0.9) * cp - X * sp + g.lift - drop;
    return [s * (x0 * ca - Z * sa), s * y0, s * (x0 * sa + Z * ca)];
  };
  // Legs first, to know how far the body sits down when a stride angles them.
  const joints = g.legs.map((L, i) => legJoints(L, g.swing[i], g.fold[i]));
  if (pose !== "run") drop = Math.min(...joints.filter((_, i) => g.stance[i]).map((j) => j[j.length - 1][1])) - 0.0;
  // The pieces are gathered first and drawn once the whole is known (see below).
  type Op = { blob: boolean; a: V3; b: V3; r: V3; ra: number; rb: number; m: number; g?: number; far?: boolean };
  const ops: Op[] = [];
  // A blob in the deer's frame: an ellipsoid long along X, its outline turned to the facing.
  const blob = (c: V3, r: V3, m: number, g?: number) => {
    const rx = Math.hypot(r[0] * ca, r[2] * sa),
      rz = Math.hypot(r[0] * sa, r[2] * ca),
      p = at(c[0], c[1], c[2]);
    ops.push({ blob: true, a: p, b: p, r: [s * rx, s * r[1], s * rz], ra: 0, rb: 0, m, g });
  };
  const tube = (p: V3, q: V3, ra: number, rb: number, m: number, g?: number) => ops.push({ blob: false, a: at(...p), b: at(...q), r: [0, 0, 0], ra: s * ra, rb: s * rb, m, g });
  // The far side's legs are in the body's shade.
  g.legs.forEach((L, i) => {
    const z = L.side * 0.11,
      pts = joints[i],
      first = ops.length;
    for (let j = 0; j < pts.length - 1; j++) tube([pts[j][0], pts[j][1], z], [pts[j + 1][0], pts[j + 1][1], z], L.r[j], L.r[j + 1], COAT);
    // The hoof.
    const h = pts[pts.length - 1];
    tube([h[0] - 0.01, h[1] + 0.05, z], [h[0] + 0.03, h[1] + 0.012, z], 0.03, 0.028, DARK);
    // (On the far side of the body as it is turned.)
    if (L.top[0] * sa + z * ca < 0) for (let p = first; p < ops.length; p++) ops[p].far = true;
  });
  // The body: one smooth trunk from haunch to chest (its back nearly level), a deep chest and a
  // round haunch inside it, lit as one.
  const bodyC = at(0, 0.9, 0),
    bodyR: V3 = [s * Math.hypot(0.66 * ca, 0.22 * sa), s * 0.3, s * Math.hypot(0.66 * sa, 0.22 * ca)],
    body = 0;
  tube([-0.34, 0.93, 0], [0.3, 0.92, 0], 0.255, 0.25, COAT, body);
  blob([0.3, 0.86, 0], [0.27, 0.29, 0.2], COAT, body);
  blob([-0.36, 0.9, 0], [0.27, 0.28, 0.2], COAT, body);
  // The pale rump, wide enough to read as one patch from behind, and the pale tail on it.
  blob([-0.56, 0.94, 0], [0.07, 0.14, 0.15], PALE);
  tube([-0.6, 1.03, 0], [-0.64, 0.94, 0], 0.028, 0.025, PALE);
  // The neck, from the shoulders, and the head on it.
  const nb: P2 = [0.5, 1.0],
    nl = g.neck < 0 ? 0.5 : 0.44,
    ne: P2 = [nb[0] + Math.cos(g.neck) * nl, nb[1] + Math.sin(g.neck) * nl];
  tube([nb[0] - 0.08, nb[1] - 0.06, 0], [ne[0], ne[1], 0], stag ? 0.2 : 0.17, 0.1, stag ? MANE : COAT);
  const hc: P2 = [ne[0] + Math.cos(g.snout + Math.PI / 2) * 0.02, ne[1] + Math.sin(g.snout + Math.PI / 2) * 0.02],
    tip: P2 = [hc[0] + Math.cos(g.snout) * 0.25, hc[1] + Math.sin(g.snout) * 0.25];
  blob([hc[0], hc[1], 0], [0.1, 0.09, 0.08], COAT);
  tube([hc[0], hc[1], 0], [tip[0], tip[1], 0], 0.075, 0.045, COAT);
  tube([tip[0] - Math.cos(g.snout) * 0.03, tip[1] - Math.sin(g.snout) * 0.03, 0], [tip[0], tip[1], 0], 0.045, 0.04, DARK);
  // The eye, and the ears up and back from the crown.
  const up = g.snout + Math.PI / 2,
    rot = (fwd: number, upw: number): P2 => [hc[0] + Math.cos(g.snout) * fwd + Math.cos(up) * upw, hc[1] + Math.sin(g.snout) * fwd + Math.sin(up) * upw];
  for (const side of [1, -1]) {
    const e = rot(0.06, 0.04);
    blob([e[0], e[1], side * 0.07], [0.02, 0.02, 0.02], DARK);
    const b = rot(-0.04, 0.07),
      t = rot(-0.11, 0.16);
    tube([b[0], b[1], side * 0.05], [t[0], t[1], side * 0.13], 0.03, 0.04, COAT);
  }
  if (stag) {
    // Antlers: a beam curving up and back from the crown, a brow tine forward, and a crown of points.
    // (Muzzle down, grazing, they would turn with the head to lie along the ground ahead of it, a
    // stick, or loose dots when small: they tip no further than with the muzzle 50 degrees down, a
    // rack rising ahead of the lowered head.)
    const sa = Math.max(g.snout, rad(-50)),
      ua = sa + Math.PI / 2,
      rot = (fwd: number, upw: number): P2 => [hc[0] + Math.cos(sa) * fwd + Math.cos(ua) * upw, hc[1] + Math.sin(sa) * fwd + Math.sin(ua) * upw];
    for (const side of [1, -1]) {
      const beam: [number, number, number][] = [
          [-0.0, 0.0, 0.05],
          [-0.1, 0.22, 0.17],
          [-0.1, 0.44, 0.26],
          [-0.02, 0.6, 0.27],
        ],
        P = beam.map(([fw, u, z]) => [...rot(-0.02 + fw, 0.08 + u), side * z] as V3);
      for (let j = 0; j < P.length - 1; j++) tube(P[j], P[j + 1], 0.04 - j * 0.007, 0.033 - j * 0.007, ANTLER);
      const tine = (from: number, fw: number, u: number) => {
        const q = P[from],
          d = rot(fw, u),
          o = rot(0, 0);
        tube(q, [q[0] + d[0] - o[0], q[1] + d[1] - o[1], q[2]], 0.025, 0.016, ANTLER);
      };
      tine(0, 0.16, 0.08);
      tine(1, 0.14, 0.06);
      tine(3, 0.06, 0.12);
      tine(3, -0.08, 0.1);
    }
  }
  // Moved by under a pixel so it stands as many rows tall as its height in pixels, rounded, at
  // every size. Drawn as they came, a hoof or an ear tip fell on a row or between two, so its height
  // wandered a row either way from size to size, and where one drawing hands over to the next
  // (Vista shrinks each to the next size down) it jumped 3 rows. Its lowest row stays where it is
  // (on the ground), its top moved by up to half a pixel each way.
  const R = (r: number) => Math.max(0.5, MIN_R, r);
  let lo = Infinity,
    hi = -Infinity,
    hx = 0;
  for (const o of ops) {
    const ends: [V3, number][] = o.blob ? [[o.a, o.r[1]]] : [[o.a, R(o.ra)], [o.b, R(o.rb)]];
    for (const [p, r] of ends) {
      lo = Math.min(lo, p[1] - r);
      if (p[1] + r > hi) (hi = p[1] + r), (hx = p[0]);
    }
  }
  const want = Math.round(hi - lo),
    k0 = Math.ceil(lo - 0.5),
    fill = (dx: number, q: number) => {
      const f = new Form(W, Hh, Math.floor(W / 2), Hh - 3),
        dy = k0 + q - lo,
        mv = (p: V3): V3 => [p[0] + dx, p[1] + dy, p[2]];
      f.minR = MIN_R;
      f.group(mv(bodyC), bodyR, 0.3, 0.15);
      const far = new Set<number>();
      for (const o of ops) {
        const p = o.blob ? f.blob(mv(o.a), o.r, o.m, { group: o.g }) : f.tube(mv(o.a), mv(o.b), o.ra, o.rb, o.m, { group: o.g });
        if (o.far) far.add(p);
      }
      let y0 = f.h,
        y1 = -1;
      for (let i = 0; i < f.w * f.h; i++)
        if (f.mat[i]) {
          const y = Math.floor(i / f.w);
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      return { f, far, rows: y1 - y0 + 1 };
    };
  const dxTop = Math.round(hx - 0.5) + 0.5 - hx;
  let best: ReturnType<typeof fill> | null = null;
  search: for (const dx of [dxTop, dxTop + 0.5])
    for (const q of [0, 0.2, -0.2, 0.4, -0.4]) {
      const t = fill(dx, q);
      if (!best || Math.abs(t.rows - want) < Math.abs(best.rows - want)) best = t;
      if (t.rows === want) break search;
    }
  const { f, far } = best!;
  for (let i = 0; i < f.w * f.h; i++) if (far.has(f.piece[i])) f.bump[i] = -0.14;
  const u = Math.max(1, Math.round(H / 64)),
    ramps: Record<number, number[][]> = {
      [COAT]: rampHex(stag ? "#83553a" : "#8e5c3c"),
      [PALE]: rampHex("#cdb892"),
      [DARK]: rampHex("#2e2723"),
      [ANTLER]: rampHex("#a8916e"),
      [MANE]: rampHex("#664330"),
    };
  const im = f.draw(ramps, { clusters: [], unit: u, tex: { [COAT]: [{ scale: [3, 1.6], amp: 0.05, seed: 3 }] } });
  // Mid-bound, all four hooves off the ground: clear rows down to the ground, so the drawing still
  // holds its foot (as every sprite's does).
  if (im.ay > im.h) {
    const data = new Uint8ClampedArray(im.w * im.ay * 4);
    data.set(im.data);
    return { ...im, h: im.ay, data };
  }
  return im;
}

/** The slot names of every deer drawing: `deer KIND POSE FRAME FACING`. */
export function deerSlots(): { name: string; draw: (H: number) => Img }[] {
  const out: { name: string; draw: (H: number) => Img }[] = [];
  for (const kind of DEER_KINDS)
    for (const [pose, n] of DEER_POSES)
      for (let fr = 0; fr < n; fr++) for (let fc = 0; fc < DEER_FACINGS.length; fc++) out.push({ name: `deer ${kind} ${pose} ${fr} ${fc}`, draw: (H) => deer(H, kind, pose, fr, fc) });
  return out;
}
