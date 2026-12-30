// What the painted land's grazing animals (painted-beasts.ts) are built with: bones, posed by what their feet do: a foot on the ground
// stays where it was put while the body goes over it, and the joints above follow. A beast has clips (`CLIPS`): a walk, a
// run, grazing, and the raising of its head from the grass. Every pose of a beast has the same points in the same order at
// one detail, so the graphics card can go from one to the next (stage/horse.ts, stage/beasts.ts).
//
// Metres, facing +x, the ground at 0. Made of masses with a colour each, as the trees are: no eyes, no mouths.
import { Mesh, clamp, hex, lerp, mix, norm, rng, smooth, sub, tone, type V3 } from "./mesh";
import { reach } from "./creature";
import type { MeshData } from "./types";

const DEG = Math.PI / 180,
  TAU = Math.PI * 2;

// ---- What a beast is made of.
/** x along it, height of its middle there, half width, how far up and how far down from the middle; its colour. */
export type Slice = [number, number, number, number, number, V3?];
export interface Leg {
  /** The joint it hangs from (hip, or point of the shoulder), and how far out its foot is. */
  at: [number, number];
  z: number;
  /** Bones, from the top: thigh, shank, cannon, pastern; or upper arm, forearm, cannon, pastern. */
  len: [number, number, number, number];
  /** Half widths across the beast and along it: the muscle, at the second joint, the third, the cannon, the fetlock, the hoof. */
  r: [number, number][];
  /** The colour under the third joint, and of the hoof. */
  low: V3;
  hoof: V3;
  /** Degrees between thigh and cannon (-22): less for one that stands on columns. */
  hock?: number;
  /** How far its last bone leans, of what a hoofed foot's does (1); a paw or a column's foot also stays flat on the ground. */
  lean?: number;
  /** Knee and hock stand out as knobs, as a foal's: how much thinner the leg is close above and below them (0.8). */
  knob?: number;
  /** A paw that hangs from the wrist when it is lifted, and does not stay level. */
  soft?: boolean;
  /** How far the shoulder blade stands up over the back while this foot carries weight (m). For the skeleton. */
  blade?: number;
}
/** A dab of paint on the skin of a part: a leaf shape about a line over the skin, for a marking finer than the skin's own points. `t` along the part (0 to 1),
 * `a` round it (degrees, 0 level at its near side, 90 on top, 180 level at the far one); from there it goes `along` and `round` (m) both ways, `wide` its half width, `bend` how
 * far its middle is put aside (m); in so many pieces (2 a diamond of two triangles, each more two more). */
export interface Dab { part: "trunk" | "neck" | "head" | "leg"; /** Near and far hind, near and far fore. */ leg?: number; t: number; a: number; along: number; round: number; wide: number; bend?: number; pieces: number; col: V3; /** Laid over another: 1, 2... */ over?: number }
export interface Build {
  /** How far out from a join (m) the skin of a leg, the neck or the head still has the light and the colour of what it grows out of: no edge is seen where one goes into the other. `maned`: only its legs, its neck has a coat of its own. */
  melt?: number;
  maned?: boolean;
  /** Its middle version has the far one's few rings (and all its markings): for the small ones that stand about in numbers. */
  light?: boolean;
  /** Its spots or stripes, far, middle and near: the same in every pose. */
  dabs?: [Dab[], Dab[], Dab[]];
  coat: V3;
  under: V3;
  trunk: Slice[];
  /** Another colour at a place on the trunk (x, and how high round it, -1 to 1; and which detail it is drawn in, for a marking too fine for the far ones). */
  mark?: (x: number, up: number, own: V3, detail?: number) => V3;
  /** The same for its neck (0 to 1 along it) and its legs (0 to 1 down them). */
  nape?: (s: number, up: number, own: V3, detail?: number) => V3;
  limb?: (t: number, own: V3, up: number, detail?: number) => V3;
  /** And its head, near and in the middle (m along it from the poll). */
  face?: (s: number, up: number, own: V3) => V3;
  /** How shaggy its coat is at a place along it (m the tufts stand out). */
  shag?: (x: number) => number;
  /** How low round the body the under colour begins and is whole (-1 is right under). */
  pale?: [number, number];
  /** Where round one side of the trunk its points are (degrees up from level), for a marking with an edge; far, middle, near. */
  round?: [number[], number[], number[]];
  /** Rings put in for each one given along the trunk; far, middle, near. */
  fine?: [number, number, number];
  hind: Leg;
  fore: Leg;
  neck: { at: [number, number]; long: number; /** How it leaves the body (degrees up). */ lie: number; r: Slice[] };
  /** Along the head from the poll: x, up, half width, up, down, colour. */
  head: Slice[];
  /** Neck and nose, in degrees up from level: walking, running, looking up; and the nose when it grazes. */
  carry: { walk: [number, number]; run: [number, number]; look: [number, number]; graze: number; /** Degrees its fore end goes down to reach the grass. */ stoop: number; /** Where it holds neck and nose to feed, if not at the ground. */ feed?: [number, number]; /** How far it tugs (9 degrees). */ tug?: number };
  walk: { stride: number; lift: number; seconds: number; /** When each foot lands, and how folded each leg gets behind and in front. */ land?: number[]; fold?: [number, number] };
  run: { stride: number; lift: number; seconds: number; /** It never gallops: this is its walk, faster. */ amble?: boolean; /** Degrees it rocks, metres it rises, degrees its back bows. */ rock: number; rise: number; bow: number; /** Metres its body is higher than when it stands: one that sits low on folded legs. */ up?: number };
  /** Metres its body is higher when it stands than when it walks, and lower when it feeds at the ground. */
  tall?: number;
  crouch?: number;
  /** It lies with its legs folded under it where the others graze, chewing; `raise` is its getting up, hind end first. */
  rests?: boolean;
  /** It lies as a cat does, its forelegs stretched out before it, and gets up fore end first. */
  lies?: "sphinx";
  /** Where the others look up, it sits up on its hind legs, straight as a post, its forelegs hanging before it; how high its hips are then, of what they are standing (0.62). */
  sits?: boolean | number;
  /** A long tail (`longTail` draws it): where it begins, how long it is, and how thick at places along it (0 to 1). */
  tail?: { at: [number, number]; long: number; r: [number, number][] };
  /** Degrees its trunk can bend from end to end, sideways and up or down. */
  limber?: number;
  /** Lying down, its legs are under it, out of sight (long hair hangs over them). */
  tucks?: boolean;
  more: (k: Kit) => void;
}
interface Pose {
  pitch: number;
  rise: number;
  bow: number;
  neck: number;
  nose: number;
  turn: number;
  tail: number;
  /** How much it is feeding (0 to 1), and how far what it tore is on the way to its mouth (an elephant's trunk). */
  feed: number;
  bring: number;
  /** Near and far hind, near and far fore: toe along and up from under the joint, the pastern's lean, how folded it is. */
  feet: { x: number; y: number; lean: number; fold: number; /** How far it is put out to the side (m). */ out?: number }[];
}
export interface Ring {
  c: V3;
  /** Its up and its side. */
  u: V3;
  s: V3;
  w: number;
  up: number;
  down: number;
  col: V3;
}
/** The colour of hair seen from a step away: a lock of it (rooted a little inside the skin) starts in the colour of that skin and takes the light as the skin does that faces `out`, so that many are one coat and not so many quills; it is soft at its end. */
export type Soft = V3 & { skin: V3; out: V3 };
export const soft = (c: V3, skin: V3, out: V3): Soft => Object.assign([...c] as V3, { skin, out });
export interface Kit {
  B: (x: number, y: number, z?: number) => V3;
  /** Where its coat is: at x along the trunk, `up` round it (-1 under, 1 on top), on one side. */
  on: (x: number, up: number, side?: number, off?: number) => V3;
  N: (s: number, up: number, z?: number) => V3;
  H: (f: number, up: number, z?: number) => V3;
  pose: Pose;
  R: () => number;
  detail: number;
  /** A round thing through points, thick at each. */
  rod: (p: V3[], r: number[], c: V3 | ((i: number) => V3), swing?: number, sides?: number) => void;
  /** A thin sheet with two faces over rows of points (an ear): rows go down it, points out from where it is held. */
  sheet: (rows: V3[][], thick: number, c: (out: number, down: number, face: number) => V3, swing?: number) => void;
  /** A lock of hair: from a root, along a way it falls, so long and so thick. `swing`: how far its tip is moved by the card. */
  lock: (root: V3, way: V3, long: number, thick: number, c: V3 | Soft, swing?: number, fall?: number) => void;
}

export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/** The way a bone points that leans `a` (radians) forward of hanging straight down. */
const hang = (a: number): [number, number] => [Math.sin(a), -Math.cos(a)];

// ---- The legs' joints from where the toe is.
interface Joints {
  p: [number, number][];
  /** How far short of its place the toe came (m): nothing, if the leg is long enough. */
  short: number;
}
const toeOf = (at: [number, number], f: Pose["feet"][0], pastern: number): [number, number] => {
  const d = hang(f.lean * DEG);
  return [at[0] - d[0] * pastern, at[1] - d[1] * pastern];
};
function hindLeg(l: Leg, hip: [number, number], toe: [number, number], f: Pose["feet"][0]): Joints {
  // thigh and cannon keep one angle between them (the tendons see to it), so the two and the shank are a leg of two parts
  const [a, b, c, d] = l.len,
    k = ((l.hock ?? -22) + 20 * f.fold) * DEG,
    long = Math.sqrt(a * a + c * c + 2 * a * c * Math.cos(k)),
    off = Math.atan2(c * Math.sin(k), a + c * Math.cos(k)),
    fet = toeOf(toe, f, d),
    r = reach(hip, fet, long, b, 1),
    t = Math.atan2(r.mid[0] - hip[0], -(r.mid[1] - hip[1])) - off,
    th = hang(t),
    cn = hang(t + k),
    stifle: [number, number] = [hip[0] + th[0] * a, hip[1] + th[1] * a],
    hock: [number, number] = [r.end[0] - cn[0] * c, r.end[1] - cn[1] * c],
    end = hang(f.lean * DEG);
  return { p: [hip, stifle, hock, r.end, [r.end[0] + end[0] * d, r.end[1] + end[1] * d]], short: Math.hypot(r.end[0] - fet[0], r.end[1] - fet[1]) };
}
function foreLeg(l: Leg, top: [number, number], toe: [number, number], f: Pose["feet"][0]): Joints {
  const [a, b, c, d] = l.len,
    bend = (4 + 118 * f.fold) * DEG,
    low = Math.sqrt(b * b + c * c + 2 * b * c * Math.cos(bend)),
    fet = toeOf(toe, f, d),
    r = reach(top, fet, a, low, -1),
    // (folded flat when it lies, which `reach` does not go to)
    w = Math.acos(clamp((b * b + low * low - c * c) / (2 * b * low), -1, 1)) + Math.atan2(r.end[1] - r.mid[1], r.end[0] - r.mid[0]),
    knee = low > Math.abs(b - c) + 0.02 ? reach(r.mid, r.end, b, c, 1).mid : ([r.mid[0] + b * Math.cos(w), r.mid[1] + b * Math.sin(w)] as [number, number]),
    end = hang(f.lean * DEG);
  return { p: [top, r.mid, knee, r.end, [r.end[0] + end[0] * d, r.end[1] + end[1] * d]], short: Math.hypot(r.end[0] - fet[0], r.end[1] - fet[1]) };
}

// ---- How they move.
/** A foot through its stride, 0 when it lands: back with the ground under it, then forward through the air. */
export function step(ph0: number, duty: number, stride: number, lift: number, fold: number): Pose["feet"][0] {
  const ph = ((ph0 % 1) + 1) % 1,
    half = (stride * duty) / 2;
  if (ph < duty) {
    const s = ph / duty;
    return { x: half - 2 * half * s, y: 0, lean: 40 - 34 * smooth(0.45, 1, s), fold: 0 };
  }
  const s = (ph - duty) / (1 - duty),
    m = -stride * (1 - duty),
    // it leaves and lands going back as fast as the ground does
    x = -half * (1 + 2 * s) * (1 - s) ** 2 + m * s * (1 - s) ** 2 + half * s * s * (3 - 2 * s) + m * s * s * (s - 1),
    air = Math.sin(Math.PI * s ** 0.85);
  return { x, y: lift * air ** 1.3, lean: 6 + 34 * smooth(0.55, 1, s) - 78 * fold * Math.sin(Math.PI * s ** 0.7) ** 1.5, fold: fold * Math.sin(Math.PI * clamp(s * 1.06) ** 0.8) ** 1.4 };
}
export interface Clip {
  poses: number;
  /** Goes round and round, or is done once. */
  loop: boolean;
}
/** `raise`: from grazing (0) to looking up (1); held at its end the beast stands and looks. */
export const CLIPS: Record<"walk" | "run" | "graze" | "raise", Clip> = {
  walk: { poses: 16, loop: true },
  run: { poses: 16, loop: true },
  graze: { poses: 12, loop: true },
  raise: { poses: 10, loop: false },
};
export type ClipName = keyof typeof CLIPS;
/** What the herds ask of any beast, a bird too (`Beast` in painted-beasts.ts). */
export interface Beast4 { walk: { stride: number; seconds: number }; run: { stride: number; seconds: number }; front: number; rear: number; middle: number; head: number; top: number; budget?: number[]; /** How far under the ground some of it may be (m): a wing on its way down. */ under?: number; pose(clip: ClipName, u: number, detail: number): Posed }
/** Triangles, far, middle and near. */
export const beastBudget = [1500, 4000, 9000];
// (when each foot lands: near and far hind, near and far fore)
const WALK = { land: [0, 0.5, 0.25, 0.75], duty: 0.64 },
  RUN = { land: [0, 0.11, 0.4, 0.53], duty: 0.21 };
const STAND: [number, number][] = [
  [-0.1, 0.02],
  [0.12, 0.02],
  [0.1, 0],
  [-0.12, 0],
];
export function poseAt(b: Build, clip: ClipName, u: number): Pose {
  const w = u * TAU,
    leg = b.hind.at[1];
  if (clip === "walk") {
    const g = b.walk;
    return {
      pitch: 0.8 * Math.sin(w * 2 + 0.6),
      rise: 0.008 * leg * Math.cos(w * 2 - 0.4),
      bow: 1,
      neck: b.carry.walk[0] + 3 * Math.sin(w * 2 - 0.8),
      nose: b.carry.walk[1] + 2 * Math.sin(w * 2 - 1.4),
      turn: 0,
      tail: 0.06 * Math.sin(w),
      feed: 0,
      bring: 0,
      feet: (g.land ?? WALK.land).map((l, i) => step(u - l, WALK.duty, g.stride, g.lift * (i < 2 ? 0.8 : 1), (g.fold ?? [0.28, 0.42])[i < 2 ? 0 : 1])),
    };
  }
  if (clip === "run") {
    const g = b.run;
    if (g.amble)
      return {
        pitch: 0.5 * g.rock * Math.sin(w * 2 + 0.6),
        rise: g.rise * Math.cos(w * 2 - 0.4) - 0.02 * leg,
        bow: 1,
        neck: b.carry.run[0] + g.rock * Math.sin(w * 2 - 0.8),
        nose: b.carry.run[1] + 0.6 * g.rock * Math.sin(w * 2 - 1.4),
        turn: 0,
        tail: 0.5 + 0.1 * Math.sin(w),
        feed: 0,
        bring: 0,
        feet: (b.walk.land ?? WALK.land).map((l, i) => step(u - l, 0.5, g.stride, g.lift * (i < 2 ? 0.8 : 1), 1.3 * (b.walk.fold ?? [0.28, 0.42])[i < 2 ? 0 : 1])),
      };
    return {
      pitch: g.rock * Math.cos(w - 0.12 * TAU),
      rise: g.rise * Math.cos(w - 0.9 * TAU) - 0.045 * leg + (g.up ?? 0),
      bow: g.bow * (0.15 + Math.cos(w - 0.9 * TAU)),
      neck: b.carry.run[0] - 0.9 * g.rock * Math.cos(w - 0.2 * TAU),
      nose: b.carry.run[1] - 0.5 * g.rock * Math.cos(w - 0.26 * TAU),
      turn: 0,
      tail: 0.75 + 0.12 * Math.sin(w),
      feed: 0,
      bring: 0,
      feet: RUN.land.map((l, i) => {
        const s = step(u - l, RUN.duty, g.stride, g.lift * (i < 2 ? 0.9 : 1), i < 2 ? 0.8 : 0.95);
        return { ...s, x: s.x + (i < 2 ? 0.08 : 0.05) * leg };
      }),
    };
  }
  if (b.rests) return resting(b, clip === "raise" ? u : -1, w);
  const feet = STAND.map(([x], i) => ({ x: x * leg, y: 0, lean: i === 1 || i === 2 ? 34 : 24, fold: 0 })),
    tear = clip === "graze" ? Math.max(0, Math.sin(w * 3)) ** 2 : 0,
    down: Pose = { pitch: -b.carry.stoop, rise: (b.tall ?? -0.02 * leg) - (b.crouch ?? 0), bow: 2, neck: -60, nose: (b.carry.feed?.[1] ?? b.carry.graze) + (b.carry.tug ?? 9) * tear, turn: clip === "graze" ? 13 * Math.sin(w) : 0, tail: 0.1 * Math.sin(w * 2), feed: 1, bring: clip === "graze" ? smooth(0.48, 0.66, u) * smooth(0.99, 0.82, u) : 0, feet };
  down.neck = (b.carry.feed?.[0] ?? toGrass(b, down)) + 2.5 * tear;
  if (clip === "graze") return down;
  const t = smooth(0, 1, u),
    late = smooth(0.12, 1, u);
  if (b.sits) {
    // up on its haunches: its trunk swings up about the hips, which come down over the hind feet
    const up = 76 * smooth(0.05, 0.95, u),
      a = up * DEG,
      half = (b.fore.at[0] - b.hind.at[0]) / 2,
      mid = (b.hind.at[1] + b.fore.at[1]) / 2 + 0.1,
      // (the trunk turns about a point over its middle; `rise` puts the hips where they should be)
      hipY = b.hind.at[1] * lerp(1, b.sits === true ? 0.62 : b.sits, t),
      dy = b.hind.at[1] - mid,
      rise = hipY - (mid - half * Math.sin(a) + dy * Math.cos(a)),
      hipX = (b.hind.at[0] + b.fore.at[0]) / 2 - half * Math.cos(a) - dy * Math.sin(a) - b.hind.at[0],
      sh: [number, number] = [(b.hind.at[0] + b.fore.at[0]) / 2 + half * Math.cos(a) - (b.fore.at[1] - mid) * Math.sin(a), mid + rise + half * Math.sin(a) + (b.fore.at[1] - mid) * Math.cos(a)],
      hang = b.fore.at[1] * 0.62,
      lift = smooth(0.08, 0.5, u);
    return {
      pitch: lerp(down.pitch, up, t), rise: lerp(down.rise, rise, t), bow: 0, neck: lerp(down.neck, 78, t), nose: lerp(down.nose, 2, late), turn: 0, tail: 0, feed: 1 - t, bring: 0,
      feet: feet.map((f, i) => i < 2
        ? b.sits === true ? { ...f, x: lerp(f.x, hipX + 0.16 * leg, t), fold: 0 }
          // (right down: thigh and shin folded together, the foot flat before it, as when it lies)
          : { x: lerp(f.x, hipX + 0.62 * b.hind.len[0] + b.hind.len[3], t), y: 1.05 * b.hind.r[4][1] * smooth(0.1, 0.8, u), lean: lerp(f.lean, 90 / (b.hind.lean ?? 1), t), fold: ((30 - (b.hind.hock ?? -22)) / 20) * t, out: 0.03 * t }
        : { ...f, x: lerp(f.x, sh[0] - b.fore.at[0] + 0.3 * hang, lift), y: lerp(0, sh[1] - hang, lift), lean: lerp(f.lean, -10, lift), fold: 0.25 * lift }),
    };
  }
  return { pitch: lerp(down.pitch, 0.6, t), rise: lerp(down.rise, b.tall ?? 0, t), bow: lerp(2, 0, t), neck: lerp(down.neck, b.carry.look[0], t), nose: lerp(down.nose, b.carry.look[1], late), turn: 0, tail: 0, feed: 1 - t, bring: 0, feet };
}
/** Lying, its legs folded (`u` below 0), or getting up from it: the hind end first, on its knees, then the fore. */
function resting(b: Build, u: number, w: number): Pose {
  const { hind: h, fore: f } = b,
    leg = h.at[1],
    sink = Math.min(...b.trunk.map(([, y, , , down]) => y - down)) - 0.012 * leg,
    wide = (x: number) => Math.max(...b.trunk.filter(([q]) => Math.abs(q - x) < 0.35 * leg).map((q) => q[2])),
    up = Math.max(0, u),
    cat = b.lies === "sphinx",
    back = cat ? smooth(0.32, 0.95, up) : smooth(0.05, 0.6, up),
    front = cat ? smooth(0.05, 0.6, up) : smooth(0.34, 0.95, up),
    [hy, fy] = [-sink * (1 - back), -sink * (1 - front)],
    // each foot is put down before there is weight on it
    puts = cat ? [smooth(0.3, 0.56, up), smooth(0.38, 0.64, up), smooth(0.03, 0.3, up), smooth(0.08, 0.38, up)] : [smooth(0.02, 0.3, up), smooth(0.06, 0.36, up), smooth(0.34, 0.58, up), smooth(0.42, 0.68, up)],
    // the elbow back, the forearm along the ground, the foot under it again
    kneel = (() => {
      const [a, B, c, d] = f.len,
        r = 1.15 * f.r[4][1],
        h = f.at[1] - sink - r,
        ey = Math.max(0, h - 0.96 * a),
        ex = -Math.sqrt(Math.max(0, a * a - (h - ey) ** 2)),
        // (stretched out: the forearm along the ground before it, to the paw)
        out = ex + Math.sqrt(Math.max(0.01, (B + c) ** 2 * 0.985 - ey * ey)) + d,
        // (the knee is on the ground, and the shin lies back along the forearm)
        along = Math.max(0.06 * B, B - c) / B;
      // (0.8: the shoulder goes a fifth of the way with the foot)
      if (cat) return { x: (out - 0.03 * f.at[1]) / 0.8, y: r * 0.8, fold: 0 };
      return { x: (ex + Math.sqrt(Math.max(0.01, B * B - ey * ey)) * along - d - 0.03 * f.at[1]) / 0.8, y: r + ey * (1 - along), fold: 1.488 };
    })(),
    foot = (i: number): Pose["feet"][0] => {
      const l = i < 2 ? h : f,
        e = puts[i],
        low = i < 2 ? 1.15 * l.r[4][1] : kneel.y,
        // hind: the hock back, the foot forward beside the belly
        x = i < 2 ? 0.7 * l.len[0] + l.len[3] + 0.04 * l.at[1] : kneel.x,
        stand = i === 1 || i === 2 ? 34 : 24;
      return {
        x: lerp(x, STAND[i][0] * leg, e),
        y: e > 0.999 ? 0 : low * (1 - e) + 0.05 * leg * Math.sin(Math.PI * e),
        lean: lerp(i < 2 || cat ? 90 / (cat ? (l.lean ?? 1) : 1) : -90, stand, e),
        fold: i < 2 ? lerp((30 - (l.hock ?? -22)) / 20, 0, back) : lerp(kneel.fold, (cat ? 0.3 : 0.62) * (1 - front), e), // (the knee goes up and forward as the foot is put down)
        out: (1 - e) * Math.max(0, (b.tucks ? 0.2 : i < 2 ? 0.95 : 0.8) * wide(l.at[0] + (i < 2 ? 0.3 : 0.1) * leg) - l.z),
      };
    },
    done = smooth(0.5, 1, up),
    // (lying it chews, stops, and looks round; what is not zero is an act of half a second, as in painted-folk.ts, and 0, 2, 6, 7 and 11 are as at the start)
    act = (v: number[]) => { const x = (((u < 0 ? w / TAU : 0) % 1) + 1) * 12, i = Math.floor(x + 1e-6), t = Math.max(0, x - i); return lerp(v[i % 12], v[(i + 1) % 12], t); };
  return {
    pitch: Math.atan2(fy - hy, f.at[0] - h.at[0]) / DEG + 0.6 * done,
    rise: (hy + fy) / 2 + (b.tall ?? 0) * done,
    bow: 0,
    neck: b.carry.look[0] - 9 * (1 - done) + act([0, 0, 0, 6, 7, 7, 0, 0, -3, -3, 0, 0]) - 10 * (cat ? 0 : 1) * Math.sin(Math.PI * back) * (1 - front),
    nose: b.carry.look[1] - 3 * (1 - done) + act([0, 3, 0, 1, 0, 0, 0, 0, 3, 0, 3, 0]),
    turn: act([0, 0, 0, 24, 27, 27, 0, 0, -13, -13, -13, 0]),
    tail: u < 0 ? act([0, 0.13, 0, 0, 0, 0.1, 0, 0, 0, 0, 0.14, 0]) : 0.1 * Math.sin(Math.PI * up),
    feed: 0,
    bring: 0,
    feet: [0, 1, 2, 3].map(foot),
  };
}
/** The neck's lean (degrees) that brings the muzzle down into the grass. */
function toGrass(b: Build, p: Pose) {
  const [f, up, , , low] = b.head[b.head.length - 2];
  let a = -115,
    z = 40;
  for (let i = 0; i < 18; i++) {
    const m = (a + z) / 2,
      H = frame(b, { ...p, neck: m }).H;
    if (Math.min(H(f, up - low)[1], H(b.head[b.head.length - 1][0], up)[1]) > 0.035) z = m;
    else a = m;
  }
  return (a + z) / 2;
}

// ---- Where everything is, in a pose.
export function frame(b: Build, p: Pose) {
  const mid = (b.hind.at[0] + b.fore.at[0]) / 2,
    half = (b.fore.at[0] - b.hind.at[0]) / 2,
    back = (b.hind.at[1] + b.fore.at[1]) / 2 + 0.1,
    pt = p.pitch * DEG,
    bow = p.bow * DEG,
    leanAt = (x: number) => -bow * clamp((x - mid) / half, -1.3, 1.3) + pt,
    B = (x: number, y: number, z = 0): V3 => {
      const u = clamp((x - mid) / half, -1.3, 1.3),
        a = -bow * u,
        over = x - mid - u * half,
        lx = u * half + over * Math.cos(a) - Math.sin(a) * (y - back),
        ly = (bow * half) / 6 - (bow * half * u * u) / 2 + over * Math.sin(a) + Math.cos(a) * (y - back);
      return [mid + lx * Math.cos(pt) - ly * Math.sin(pt), back + p.rise + lx * Math.sin(pt) + ly * Math.cos(pt), z];
    };
  // the neck: it leaves the body its own way and bends to where it is carried
  const K = 12,
    root = B(b.neck.at[0], b.neck.at[1]),
    to = p.neck * DEG,
    lie = b.neck.lie * DEG + leanAt(b.neck.at[0]),
    from = lerp(lie, to, 0.3),
    line: { c: V3; a: number; t: number }[] = [{ c: root, a: from, t: 0 }];
  for (let i = 1; i <= K; i++) {
    const s = (i - 0.5) / K,
      a = lerp(from, to, smooth(0, 0.85, s)),
      t = p.turn * DEG * s,
      l = b.neck.long / K,
      q = line[i - 1].c;
    line.push({ c: [q[0] + Math.cos(a) * Math.cos(t) * l, q[1] + Math.sin(a) * l, q[2] + Math.cos(a) * Math.sin(t) * l], a: lerp(from, to, smooth(0, 0.85, i / K)), t: (p.turn * DEG * i) / K });
  }
  const axes = (a: number, t: number): [V3, V3, V3] => [
      [Math.cos(a) * Math.cos(t), Math.sin(a), Math.cos(a) * Math.sin(t)],
      [-Math.sin(a) * Math.cos(t), Math.cos(a), -Math.sin(a) * Math.sin(t)],
      [-Math.sin(t), 0, Math.cos(t)],
    ],
    onNeck = (s: number) => {
      const k = clamp(s) * K,
        i = Math.min(K - 1, Math.floor(k)),
        f = k - i,
        A = line[i],
        Z = line[i + 1],
        ax = axes(lerp(A.a, Z.a, f), lerp(A.t, Z.t, f)),
        over = (s - clamp(s)) * b.neck.long;
      return { c: add(mix(A.c, Z.c, f), ax[0], over), ax };
    },
    N = (s: number, up: number, z = 0): V3 => {
      const q = onNeck(s);
      return add(add(q.c, q.ax[1], up), q.ax[2], z);
    },
    top = onNeck(1).c,
    hx = axes(p.nose * DEG, p.turn * DEG * 1.15),
    H = (f: number, up: number, z = 0): V3 => add(add(add(top, hx[0], f), hx[1], up), hx[2], z);
  return { B, N, H, onNeck, hx, leanAt };
}

export interface Posed {
  mesh: MeshData;
  /** Two to a point: how far along something that swings it is (hair, a tail; m), and a number of that thing's own. */
  flow: Float32Array;
  /** For the points of its dabs, in order from `first`: the four points of the skin each lies on, and how much of each. */
  stuck?: { first: number; on: Uint32Array; share: Float32Array };
  /** How far short of the ground any foot came that should be on it (m). For the checks. */
  short: number;
}
/** What everything is covered with, onto one mesh: skins over rings, and rods, locks and sheets with the swing of each point. */
export function skins(m: Mesh, flow: number[], R: () => number, detail: number) {
  const SIDES = [7, 11, 16][detail],
    FINE = [1, 2, 3][detail],
    seen = (s: number, id: number) => {
      while (flow.length < (m.pos.length / 3) * 2) flow.push(s, id);
    };
  /** A skin over rings, with rings between them on a curve through them when it is drawn fine; round at both ends. */
  const hull = (given: Ring[], round: number | number[], colour: (t: number, up: number, own: V3) => V3, fine = FINE, shag: (t: number) => number = () => 0) => {
    const ring = typeof round === "number" ? Array.from({ length: round }, (_, j) => (j / round) * TAU) : [...round.map((a) => a * DEG), ...round.map((a) => Math.PI - a * DEG).reverse()],
      sides = ring.length,
      rows: number[][] = [],
      n = (given.length - 1) * fine,
      G = (i: number) => given[clamp(i, 0, given.length - 1)];
    for (let k = 0; k <= n; k++) {
      const i = Math.min(given.length - 2, Math.floor(k / fine)),
        t = k / fine - i,
        [q0, q1, q2, q3] = [G(i - 1), G(i), G(i + 1), G(i + 2)],
        cr = (a: number, e: number, c: number, d: number) => 0.5 * (2 * e + (c - a) * t + (2 * a - 5 * e + 4 * c - d) * t * t + (3 * e - a - 3 * c + d) * t * t * t),
        size = (f: (r: Ring) => number) => clamp(cr(f(q0), f(q1), f(q2), f(q3)), Math.min(f(q1), f(q2)) * 0.92, Math.max(f(q1), f(q2)) * 1.05),
        c = [0, 1, 2].map((j) => cr(q0.c[j], q1.c[j], q2.c[j], q3.c[j])) as V3,
        u = norm(mix(q1.u, q2.u, t)),
        s = norm(mix(q1.s, q2.s, t)),
        [w, up, down] = [size((r) => r.w), size((r) => r.up), size((r) => r.down)],
        own = mix(q1.col, q2.col, smooth(0.25, 0.75, t)),
        row: number[] = [];
      for (let j = 0; j < sides; j++) {
        const sa = Math.sin(ring[j]),
          ca = Math.cos(ring[j]),
          // narrower over the back than under the belly
          sh = shag(k / n),
          // tufts, hanging: long down the side and narrow along it
          tuft = sh && Math.sin(k * 2.3 + 2.1 * Math.sin(sa * 2.6 + k * 0.7)) * (0.65 + 0.35 * Math.sin(sa * 7 + k * 1.9 + (ca > 0 ? 0 : 2))),
          wd = (w + sh * tuft) * ca * (1 - 0.16 * Math.max(0, sa)),
          ht = (sa > 0 ? up + sh * tuft * 0.7 : down + sh * tuft) * sa;
        row.push(m.v(add(add(c, s, wd), u, ht), sh ? tone(colour(k / n, sa, own), 1 + 5.5 * sh * tuft) : colour(k / n, sa, own), norm(add(add([0, 0, 0], s, ca / Math.max(0.01, w)), u, sa / Math.max(0.01, sa > 0 ? up : down)))));
      }
      rows.push(row);
    }
    for (let k = 1; k < rows.length; k++) for (let j = 0; j < sides; j++) m.quad(rows[k - 1][j], rows[k - 1][(j + 1) % sides], rows[k][(j + 1) % sides], rows[k][j]);
    for (const [e, i, j] of [
      [0, 0, 1],
      [rows.length - 1, given.length - 1, given.length - 2],
    ]) {
      const c = m.v(given[i].c, colour(e ? 1 : 0, 0, given[i].col), norm(sub(given[i].c, given[j].c)));
      for (let k = 0; k < sides; k++) m.tri(c, rows[e][k], rows[e][(k + 1) % sides]);
    }
    /** Which points are its own, row by row. */
    const own = { first: rows[0][0], sides, rows: rows.length, given };
    /** The four points about a place on it, and how much of each. */
    return Object.assign((t: number, a: number): { on: number[]; share: number[] } => {
      const q = clamp(t) * n,
        k = Math.min(n - 1, Math.floor(q)),
        f = q - k,
        turn = (v: number) => ((v % TAU) + TAU) % TAU,
        down = typeof round !== "number";
      for (let j = 0; j < sides; j++) {
        const j1 = (j + 1) % sides,
          span = down ? turn(ring[j] - ring[j1]) : turn(ring[j1] - ring[j]),
          into = down ? turn(ring[j] - a) : turn(a - ring[j]);
        if (into > span + 1e-9) continue;
        const g = into / span;
        return { on: [rows[k][j], rows[k][j1], rows[k + 1][j], rows[k + 1][j1]], share: [(1 - f) * (1 - g), (1 - f) * g, f * (1 - g), f * g] };
      }
      throw new Error("no such place on a skin");
    }, own);
  };
  const tubes = (pts: V3[], rs: number[], c: (i: number) => V3, sides: number, along: (i: number) => number, stiff = false, face?: V3) => {
      const own = R(),
        // (what is thin and hard says so: it is bent as it is swung, never made thicker; ../stage/flow.ts, `PULLED`)
        id = stiff ? -0.02 : own,
        rows = pts.map((q, i) => {
          const t = norm(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)])),
            // (a frame that does not depend on the pose being this way up)
            s = norm(Math.abs(t[2]) < 0.9 ? [t[1], -t[0], 0] : [0, t[2], -t[1]]),
            e: V3 = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]],
            row = Array.from({ length: sides }, (_, k) => {
              const a = (k / sides) * TAU,
                n = add(add([0, 0, 0], s, Math.cos(a)), e, Math.sin(a));
              return m.v(add(q, n, rs[i]), c(i), norm(face ? add(face, n, 0.12) : n));
            });
          seen(along(i), id);
          return row;
        });
      for (let i = 1; i < rows.length; i++) for (let k = 0; k < sides; k++) m.quad(rows[i - 1][k], rows[i - 1][(k + 1) % sides], rows[i][(k + 1) % sides], rows[i][k]);
    };
  const parts: Pick<Kit, "rod" | "lock" | "sheet"> = {
    rod: (pts, rs, c, swing = 0, sides = [4, 5, 7][detail]) => tubes(pts, rs, typeof c === "function" ? c : () => c, sides, (i) => (swing * i) / (pts.length - 1), !swing),
    lock: (root, way, long, thick, c, swing = 0, fall = 0) => {
      const n = [2, 3, 4][detail],
        d = norm(way);
      if ("skin" in c) {
        const at = [[0, 0.5, 1], [0, 0.35, 0.72, 1], [0, 0.25, 0.52, 0.8, 1]][detail];
        return tubes(
          at.map((s) => add(add(root, d, long * s), [0, -1, 0], fall * long * s * s)),
          at.map((s) => thick * (s === 1 ? 0.24 : 1 - 0.45 * smooth(0.3, 1, s))),
          (i) => mix(c.skin, tone(c, 0.96 + 0.08 * at[i]), smooth(0, 0.55, at[i])),
          3,
          (i) => swing * at[i],
          false,
          norm(c.out),
        );
      }
      tubes(
        Array.from({ length: n + 1 }, (_, i) => {
          const s = i / n;
          return add(add(root, d, long * s), [0, -1, 0], fall * long * s * s);
        }),
        Array.from({ length: n + 1 }, (_, i) => thick * (1 - 0.94 * (i / n) ** 1.4)),
        (i) => tone(c, 0.86 + (0.3 * i) / n),
        3,
        (i) => (swing * i) / n,
      );
    },
    sheet: (rows, thick, c, swing = 0) => {
      const id = R(),
        faces: number[][][] = [],
        J = rows.length - 1,
        I = rows[0].length - 1,
        at = (j: number, i: number) => rows[clamp(j, 0, J)][clamp(i, 0, I)];
      for (const face of [1, -1]) {
        const ids = rows.map((row, j) =>
          row.map((q, i) => {
            const e = sub(at(j, i + 1), at(j, i - 1)),
              d = sub(at(j + 1, i), at(j - 1, i)),
              n = norm([e[1] * d[2] - e[2] * d[1], e[2] * d[0] - e[0] * d[2], e[0] * d[1] - e[1] * d[0]]),
              v = m.v(add(q, n, (thick / 2) * face), c(i / I, j / J, face), n.map((x) => x * face) as V3);
            seen((swing * i) / I, id);
            return v;
          }),
        );
        for (let j = 0; j < J; j++) for (let i = 0; i < I; i++) face > 0 ? m.quad(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]) : m.quad(ids[j][i], ids[j + 1][i], ids[j + 1][i + 1], ids[j][i + 1]);
        faces.push(ids);
      }
      // round its edge
      const edge: [number, number][] = [...Array.from({ length: I + 1 }, (_, i): [number, number] => [0, i]), ...Array.from({ length: J }, (_, j): [number, number] => [j + 1, I]), ...Array.from({ length: I }, (_, i): [number, number] => [J, I - 1 - i])];
      for (let e = 1; e < edge.length; e++) {
        const [a, z] = [edge[e - 1], edge[e]];
        m.quad(faces[0][z[0]][z[1]], faces[0][a[0]][a[1]], faces[1][a[0]][a[1]], faces[1][z[0]][z[1]]);
      }
    },
  };
  return { hull, seen, SIDES, FINE, ...parts };
}
/** The skin of one part takes on the light and the colour of another where it comes out of it: wholly at the join, none of it `reach` (m) farther out, nor beyond `until` (0 to 1) along it. */
function melt(mesh: MeshData, part: { first: number; sides: number; rows: number }, host: { given: Ring[] }, colour: (t: number, up: number) => V3, reach: number, until: number) {
  const P = mesh.positions,
    N = mesh.normals!,
    C = mesh.colors,
    G = host.given,
    dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (let v = part.first; v < part.first + part.sides * part.rows; v++) {
    const along = Math.floor((v - part.first) / part.sides) / (part.rows - 1);
    if (along >= until) break;
    const p: V3 = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]];
    let best = 1e9,
      n: V3 = [0, 1, 0],
      at = 0,
      high = 0;
    for (let i = 0; i < G.length - 1; i++) {
      const [a, z] = [G[i], G[i + 1]],
        way = sub(z.c, a.c),
        q0 = dot(sub(p, a.c), way) / Math.max(1e-9, dot(way, way)),
        q = clamp(q0),
        d = sub(p, mix(a.c, z.c, q)),
        u = norm(mix(a.u, z.u, q)),
        s = norm(mix(a.s, z.s, q)),
        du = dot(d, u),
        w = Math.max(1e-3, lerp(a.w, z.w, q)),
        h = Math.max(1e-3, du > 0 ? lerp(a.up, z.up, q) : lerp(a.down, z.down, q)),
        [x, y] = [dot(d, s) / w, du / h],
        r = Math.hypot(x, y),
        // how far it is from that skin; past an end of it, from there on
        far = Math.max(0, (1 - 1 / Math.max(1e-6, r)) * Math.hypot(dot(d, s), du)) + Math.abs(q0 - q) * Math.hypot(...way);
      if (far < best - 1e-9 || (far === 0 && best === 0 && q0 === q)) (best = far), (n = norm(add(add(add([0, 0, 0], s, x / w), u, y / h), way, -((x * x * (z.w - a.w)) / w + (y * y * (du > 0 ? z.up - a.up : z.down - a.down)) / h) / Math.max(1e-9, dot(way, way))))), (at = (i + q) / (G.length - 1)), (high = y / Math.max(1e-6, r));
    }
    const k = smooth(reach, 0, best) * smooth(until, until * 0.6, along);
    if (k <= 0) continue;
    const c = colour(at, high),
      m = norm(mix([N[v * 3], N[v * 3 + 1], N[v * 3 + 2]], n, k));
    for (let e = 0; e < 3; e++) (N[v * 3 + e] = m[e]), (C[v * 3 + e] = lerp(C[v * 3 + e], c[e], k));
  }
}
/** How long a part is, and how far its skin is from its middle at a place along it (m). */
export const measured = (r: Slice[], long: number): [number, (t: number) => number] => [long, (t) => {
  const q = clamp(t) * (r.length - 1),
    i = Math.min(r.length - 2, Math.floor(q)),
    half = (s: Slice) => (s[2] + (s[3] + s[4]) / 2) / 2;
  return Math.max(0.01, lerp(half(r[i]), half(r[i + 1]), q - i));
}];
export const limbed = (l: Leg): [number, (t: number) => number] => [1.35 * l.len.reduce((a, v) => a + v, 0), (t) => {
  const q = [0, 1, 1.5, 2, 2.6, 3, 3, 3, 4, 4.5, 5, 5],
    k = clamp(t) * 11,
    v = lerp(q[Math.floor(k)], q[Math.min(11, Math.ceil(k))], k % 1),
    i = Math.min(4, Math.floor(v)),
    half = (j: number) => (l.r[j][0] + l.r[j][1]) / 2;
  return lerp(half(i), half(i + 1), v - i);
}];
export function build(b: Build, p: Pose, detail: number): Posed {
  const m = new Mesh("solid", true),
    flow: number[] = [],
    R = rng(11),
    F = frame(b, p),
    // (how fine its skin is; `detail` stays what is painted on it)
    fine = b.light && detail === 1 ? 0 : detail,
    sk = skins(m, flow, R, fine),
    { hull, seen, SIDES, FINE } = sk;
  let short = 0;
  // darker along the back's shaded underside, and the belly's own colour under it
  const [p0, p1] = b.pale ?? [-0.35, -0.72],
    skin = (up: number, own: V3, pale: number) => mix(own, b.under, pale * smooth(p0, p1, up));
  const skinAt: Record<string, ReturnType<typeof hull>> = {};
  skinAt.trunk = hull(
    b.trunk.map(([x, y, w, up, down, col]): Ring => {
      const a = F.leanAt(x);
      return { c: F.B(x, y), u: [-Math.sin(a), Math.cos(a), 0], s: [0, 0, 1], w, up, down, col: col ?? b.coat };
    }),
    b.round?.[detail] ?? SIDES,
    (t, up, own) => {
      const c = skin(up, own, 1),
        i = Math.min(b.trunk.length - 2, Math.floor(t * (b.trunk.length - 1)));
      return b.mark ? b.mark(lerp(b.trunk[i][0], b.trunk[i + 1][0], t * (b.trunk.length - 1) - i), up, c, detail) : c;
    },
    (b.fine ?? [1, 2, 4])[fine],
    b.shag && detail ? (t) => b.shag!(lerp(b.trunk[0][0], b.trunk[b.trunk.length - 1][0], t)) * (detail > 1 ? 1 : 0.7) : undefined,
  );
  skinAt.neck = hull(
    b.neck.r.map(([s, off, w, up, down, col]): Ring => {
      const q = F.onNeck(s);
      return { c: add(q.c, q.ax[1], off), u: q.ax[1], s: q.ax[2], w, up, down, col: col ?? b.coat };
    }),
    SIDES,
    (t, up, own) => {
      const c = skin(up, own, 0.6),
        i = Math.min(b.neck.r.length - 2, Math.floor(t * (b.neck.r.length - 1)));
      return b.nape ? b.nape(lerp(b.neck.r[i][0], b.neck.r[i + 1][0], t * (b.neck.r.length - 1) - i), up, c, detail) : c;
    },
    b.nape ? (b.fine ?? [1, 2, 4])[fine] : FINE,
    b.shag && detail ? () => b.shag!(b.neck.at[0]) * (detail > 1 ? 1 : 0.7) : undefined,
  );
  skinAt.head = hull(
    b.head.map(([f, off, w, up, down, col]): Ring => ({ c: F.H(f, off), u: F.hx[1], s: F.hx[2], w, up, down, col: col ?? b.coat })),
    Math.max(6, SIDES - 3),
    (t, up, own) => {
      const i = Math.min(b.head.length - 2, Math.floor(t * (b.head.length - 1)));
      return b.face && detail ? b.face(lerp(b.head[i][0], b.head[i + 1][0], t * (b.head.length - 1) - i), up, own) : own;
    },
    b.face ? (fine < detail ? 2 : [1, 3, 6][detail]) : FINE,
  );
  // ---- The legs.
  for (let i = 0; i < 4; i++) {
    const hind = i < 2,
      l = hind ? b.hind : b.fore,
      side = i % 2 ? -1 : 1,
      raw = p.feet[i],
      f = { ...raw, lean: raw.lean * (l.lean ?? 1) },
      // the joint goes a little with the leg (the shoulder blade slides)
      give = (hind ? 0.06 : 0.2) * f.x,
      joint = F.B(l.at[0] + give, l.at[1]),
      toe: [number, number] = [l.at[0] + f.x + (hind ? -0.04 : 0.03) * l.at[1], f.y],
      j = (hind ? hindLeg : foreLeg)(l, [joint[0], joint[1]], toe, f);
    if (f.y === 0) short = Math.max(short, j.short);
    const zs = [0.72, 0.96, 1, 1, 1].map((k, q) => (k * l.z + (f.out ?? 0) * [0, 0.6, 1, 1, 1][q]) * side),
      P = (k: number): V3 => [j.p[k][0], j.p[k][1], zs[k]],
      ring = (c: V3, k: number, r: [number, number], col: V3, along = false): Ring => {
        // across a joint the ring stands half way between its bones; `along` a bone it stands square to it (or a folded leg would thin to a thread)
        const a = j.p[along ? k : Math.max(0, k - 1)],
          e = j.p[Math.min(4, k + 1)],
          d = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1;
        return { c, u: [-(e[1] - a[1]) / d, (e[0] - a[0]) / d, 0], s: [0, 0, 1], w: r[0], up: r[1], down: r[1], col };
      },
      upper = F.B(l.at[0] + give * 0.4 + (hind ? -0.03 : -0.05) * l.at[1], l.at[1] + (hind ? 0.09 : 0.16) * l.at[1], l.z * side * 0.42),
      [mus, r1, r2, r3, r4, r5] = l.r,
      half = (q: [number, number], z: [number, number], k = 0.94): [number, number] => [((q[0] + z[0]) / 2) * k, ((q[1] + z[1]) / 2) * k],
      knee = mix(b.coat, l.low, 0.55),
      // the sole is flat on the ground while the foot is
      sole = (raw.lean - 40) * DEG * (l.lean === undefined ? (f.y > 0 ? 0.9 : 0.35) : (l.soft ? Math.min(1.05, l.lean) : 0.6) * smooth(0, 0.07 * l.at[1], f.y));
    skinAt["leg" + i] = hull(
      [
        ring(upper, 0, [mus[0] * 0.5, mus[1] * 0.55], b.coat),
        ring(P(0), 0, mus, b.coat),
        ring(mix(P(0), P(1), 0.55), 0, half(mus, r1, 1.04), b.coat),
        ring(P(1), 1, r1, b.coat),
        // (always twelve rings: the skeleton counts them, painted/wild/rig.ts. With knobs the two next to the joint lie close to it)
        l.knob ? ring(mix(P(1), P(2), 0.8), 1, [r2[0] * l.knob * 1.06, r2[1] * l.knob * 1.06], mix(b.coat, l.low, 0.35), true) : ring(mix(P(1), P(2), 0.5), 1, half(r1, r2, 0.92), mix(b.coat, l.low, 0.2), true),
        ring(P(2), 2, r2, knee),
        l.knob ? ring(mix(P(2), P(3), 0.19), 2, [lerp(r2[0], r3[0], 0.6) * l.knob, lerp(r2[1], r3[1], 0.6) * l.knob], l.low, true) : ring(mix(P(2), P(3), 0.35), 2, r3, l.low, true),
        ring(mix(P(2), P(3), 0.75), 2, r3, l.low, true),
        ring(P(3), 3, r4, l.low),
        ring(mix(P(3), P(4), 0.55), 3, half(r4, r5, 0.88), l.low, l.lean === undefined),
        { ...ring(add(P(4), norm(sub(P(3), P(4))), r5[1] * 0.45), 4, r5, l.hoof), u: [Math.cos(sole * 0.8 + 0.08), Math.sin(sole * 0.8 + 0.08), 0] },
        { ...ring(P(4), 4, [r5[0] * 0.92, r5[1] * 0.92], l.hoof), u: [Math.cos(sole), Math.sin(sole), 0] },
      ],
      [5, 7, 10][fine],
      // (far off there are too few rings for bars on a leg: it has the colour they come to)
      (t, up, own) => (!b.limb ? own : detail ? b.limb(t, own, up, detail) : ([0, 1, 2].map((c) => [0, 1, 2, 3, 4, 5].reduce((v, i) => v + b.limb!(t + (i - 2.5) * 0.023, own, up, 0)[c] / 6, 0)) as V3)),
      b.limb ? [1, 3, 4][fine] : fine ? 2 : 1,
    );
  }
  let stuck: Posed["stuck"];
  if (b.dabs) {
    const first = m.pos.length / 3,
      on: number[] = [],
      share: number[] = [],
      thin = 0.004 * b.fore.at[1],
      size: Record<string, [number, (t: number) => number]> = {
        trunk: measured(b.trunk, b.trunk[b.trunk.length - 1][0] - b.trunk[0][0]),
        neck: measured(b.neck.r, (b.neck.r[b.neck.r.length - 1][0] - b.neck.r[0][0]) * b.neck.long),
        head: measured(b.head, b.head[b.head.length - 1][0] - b.head[0][0]),
        hind: limbed(b.hind),
        fore: limbed(b.fore),
      };
    for (const d of b.dabs[detail]) {
      const skin = skinAt[d.part === "leg" ? "leg" + d.leg : d.part],
        [long, girth] = size[d.part === "leg" ? (d.leg! < 2 ? "hind" : "fore") : d.part],
        r = girth(d.t),
        // (it goes straight from point to point, the skin round beneath it)
        lift = thin * (1 + (d.over ?? 0)) + (d.part === "leg" ? 0.1 : 0.03) * r + (d.wide ** 2 + (d.round / d.pieces) ** 2) / (2 * r),
        l = Math.hypot(d.along, d.round) || 1,
        [ax, ay] = [d.along / l, d.round / l],
        point = (s: number, w: number) => {
          // s from -1 to 1 along it, w to its side
          const x = d.along * s - ay * w,
            y = d.round * s + ax * w,
            q = skin(d.t + x / long, d.a * DEG + y / r),
            at: V3 = [0, 0, 0],
            nn: V3 = [0, 0, 0];
          q.on.forEach((v, i) => { for (let e = 0; e < 3; e++) (at[e] += q.share[i] * m.pos[v * 3 + e]), (nn[e] += q.share[i] * m.nor[v * 3 + e]); });
          on.push(...q.on), share.push(...q.share);
          const dir = norm(nn);
          return m.v(add(at, dir, lift), d.col, dir);
        };
      let was = [point(-1, 0)];
      for (let i = 1; i <= d.pieces; i++) {
        const s = (2 * i) / d.pieces - 1,
          mid = (d.bend ?? 0) * (1 - s * s),
          w = d.wide * (1 - s * s) ** 0.6 * (1 + 0.24 * Math.sin(i * 2.4 + d.t * 190 + d.a)),
          now = i === d.pieces ? [point(1, 0)] : [point(s, mid - w), point(s, mid + w)],
          // (wound so that it is seen from outside)
          put = (p: number, q: number, z: number) => (d.part === "leg" ? m.tri(p, q, z) : m.tri(p, z, q));
        if (was.length === 1 && now.length === 2) put(was[0], now[0], now[1]);
        else if (was.length === 2 && now.length === 2) put(was[0], now[0], now[1]), put(was[0], now[1], was[1]);
        else if (was.length === 2) put(was[0], now[0], was[1]);
        was = now;
      }
    }
    stuck = { first, on: Uint32Array.from(on), share: Float32Array.from(share) };
  }
  seen(0, 0);
  const on: Kit["on"] = (x, up, side = 1, off = 0) => {
      const T = b.trunk,
        i = clamp(T.findIndex((r) => r[0] > x) - 1, 0, T.length - 2),
        t = smooth(0, 1, (x - T[i][0]) / (T[i + 1][0] - T[i][0])),
        [y, w, u, d] = [1, 2, 3, 4].map((c) => lerp(T[i][c] as number, T[i + 1][c] as number, t)),
        a = Math.sqrt(Math.max(0, 1 - up * up));
      return F.B(x, y + up * ((up > 0 ? u : d) + off), (w + off) * a * (1 - 0.16 * Math.max(0, up)) * side);
    },
    kit: Kit = { ...F, on, pose: p, R, detail, ...sk };
  b.more(kit);
  seen(0, 0);
  const mesh = m.done(true),
    P = mesh.positions;
  if (b.melt) {
    const T = b.trunk,
      trunkSkin = (t: number, up: number): V3 => {
        const q = clamp(t) * (T.length - 1), i = Math.min(T.length - 2, Math.floor(q)), c = skin(up, mix(T[i][5] ?? b.coat, T[i + 1][5] ?? b.coat, smooth(0.25, 0.75, q - i)), 1);
        return b.mark ? b.mark(lerp(T[i][0], T[i + 1][0], q - i), up, c, detail) : c;
      },
      R1 = b.neck.r,
      neckSkin = (t: number, up: number): V3 => {
        const q = clamp(t) * (R1.length - 1), i = Math.min(R1.length - 2, Math.floor(q)), c = skin(up, mix(R1[i][5] ?? b.coat, R1[i + 1][5] ?? b.coat, smooth(0.25, 0.75, q - i)), 0.6);
        return b.nape ? b.nape(lerp(R1[i][0], R1[i + 1][0], q - i), up, c, detail) : c;
      };
    for (let i = 0; i < 4; i++) melt(mesh, skinAt["leg" + i], skinAt.trunk, trunkSkin, b.melt, 0.5);
    if (!b.maned) melt(mesh, skinAt.neck, skinAt.trunk, trunkSkin, b.melt, 0.8);
    if (!b.maned) melt(mesh, skinAt.head, skinAt.neck, neckSkin, 0.5 * b.melt, 0.45);
  }
  // what hangs lower than the ground when it lies (a tail, an udder, a beard) is spread out on it
  if (b.rests) for (let i = 1; i < P.length; i += 3) if (P[i] < 0.03) P[i] = 0.03 * Math.exp((P[i] - 0.03) / 0.09);
  return { mesh, flow: Float32Array.from(flow), short, stuck };
}

// ---- Parts they share.
export const each = (n: number, f: (t: number, i: number) => void) => {
  for (let i = 0; i < n; i++) f(n > 1 ? i / (n - 1) : 0.5, i);
};
/** An ear out to the side of the head. */
export const ears = (k: Kit, f: number, up: number, z: number, long: number, wide: number, c: V3, drop = 0.1) => {
  for (const s of [1, -1]) {
    const a = k.H(f, up, z * s),
      e = k.H(f - long * 0.55, up + long * (0.35 - drop), (z + long * 0.75) * s);
    k.rod([a, mix(a, e, 0.45), mix(a, e, 0.8), e], [wide * 0.5, wide, wide * 0.7, wide * 0.1], (i) => tone(c, i ? 1 : 0.8));
  }
};
/** A tail from the rump: a cord, and hair from part of the way down. `pose.tail`: 0 hangs, 1 straight out. */
export const tail = (k: Kit, x: number, y: number, long: number, thick: number, c: V3, hair: V3, from: number, tuft: number) => {
  const out = clamp(k.pose.tail, 0, 1) * 62 * DEG + 9 * DEG,
    side = k.pose.tail < 0.5 ? k.pose.tail : 0,
    root = k.B(x, y),
    at = (s: number): V3 => {
      const a = lerp(out + 0.5, out, smooth(0, 0.35, s));
      return [root[0] - Math.sin(a) * long * s, root[1] - Math.cos(a) * long * s, root[2] + side * 2.2 * long * s * s];
    };
  k.rod([at(0), at(0.3), at(0.65), at(1)], [thick * 1.3, thick, thick * 0.85, thick * 0.5], (i) => (i > 2 ? hair : c), long * 0.5);
  each([5, 9, 16][k.detail], (t) => {
    const s = lerp(from, 0.98, t),
      d = sub(at(s + 0.02), at(s));
    k.lock(at(s), add(norm(d), [0, 0, k.R() - 0.5], 0.35), tuft * (0.8 + 0.4 * k.R()), thick * 1.5, tone(hair, 0.85 + 0.3 * k.R()), long * 0.5 + tuft, 0.1);
  });
};
/** Hair down the underside of a neck, from `from` to `to` along it: it grows out of the skin all round the throat, lies partly along it and hangs, in every pose. `long` and `thick` in metres. */
export function throat(k: Kit, neck: Slice[], [from, to]: [number, number], count: number, long: number, thick: number, c: V3, skin: V3, swing = 0.08) {
  const at = (s: number) => {
    const j = clamp(neck.findIndex((r) => r[0] >= s), 1, neck.length - 1),
      [a, b] = [neck[j - 1], neck[j]],
      f = clamp((s - a[0]) / (b[0] - a[0]));
    return [1, 2, 4].map((i) => lerp(a[i] as number, b[i] as number, f));
  };
  each(count, (t, i) => {
    const s = lerp(from, to, t),
      [mid, half, down] = at(s),
      a = 1.9 * (((i * 0.618034) % 1) - 0.5),
      root = k.N(s, mid - 0.82 * down * Math.cos(a), 0.82 * half * Math.sin(a)),
      out = norm(sub(k.N(s, mid - down * Math.cos(a), half * Math.sin(a)), k.N(s, mid))),
      // down, and mostly along the skin rather than off it
      way = add([-0.08, -1, 0.3 * (k.R() - 0.5)], out, 0.75 * Math.min(0, out[1]));
    k.lock(root, way, long * (0.6 + 0.4 * Math.sin(Math.PI * (0.15 + 0.7 * t))) * (0.7 + 0.6 * k.R()), thick, soft(tone(c, 0.94 + 0.12 * k.R()), skin, out), swing, 0.05);
  });
}
