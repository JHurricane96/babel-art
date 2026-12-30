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
}
export interface Build {
  coat: V3;
  under: V3;
  trunk: Slice[];
  /** Another colour at a place on the trunk (x, and how high round it, -1 to 1). */
  mark?: (x: number, up: number, own: V3) => V3;
  /** The same for its neck (0 to 1 along it) and its legs (0 to 1 down them). */
  nape?: (s: number, up: number, own: V3) => V3;
  limb?: (t: number, own: V3, up: number) => V3;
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
  run: { stride: number; lift: number; seconds: number; /** It never gallops: this is its walk, faster. */ amble?: boolean; /** Degrees it rocks, metres it rises, degrees its back bows. */ rock: number; rise: number; bow: number };
  /** Metres its body is higher when it stands than when it walks, and lower when it feeds at the ground. */
  tall?: number;
  crouch?: number;
  /** It lies with its legs folded under it where the others graze, chewing; `raise` is its getting up, hind end first. */
  rests?: boolean;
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
  lock: (root: V3, way: V3, long: number, thick: number, c: V3, swing?: number, fall?: number) => void;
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
      rise: g.rise * Math.cos(w - 0.9 * TAU) - 0.045 * leg,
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
  return { pitch: lerp(down.pitch, 0.6, t), rise: lerp(down.rise, b.tall ?? 0, t), bow: lerp(2, 0, t), neck: lerp(down.neck, b.carry.look[0], t), nose: lerp(down.nose, b.carry.look[1], late), turn: 0, tail: 0, feed: 1 - t, bring: 0, feet };
}
/** Lying, its legs folded (`u` below 0), or getting up from it: the hind end first, on its knees, then the fore. */
function resting(b: Build, u: number, w: number): Pose {
  const { hind: h, fore: f } = b,
    leg = h.at[1],
    sink = Math.min(...b.trunk.map(([, y, , , down]) => y - down)) - 0.012 * leg,
    wide = (x: number) => Math.max(...b.trunk.filter(([q]) => Math.abs(q - x) < 0.35 * leg).map((q) => q[2])),
    up = Math.max(0, u),
    back = smooth(0.05, 0.6, up),
    front = smooth(0.34, 0.95, up),
    [hy, fy] = [-sink * (1 - back), -sink * (1 - front)],
    // each foot is put down before there is weight on it
    puts = [smooth(0.02, 0.3, up), smooth(0.06, 0.36, up), smooth(0.34, 0.58, up), smooth(0.42, 0.68, up)],
    // the elbow back, the forearm along the ground, the foot under it again
    kneel = (() => {
      const [a, B, c, d] = f.len,
        r = 1.15 * f.r[4][1],
        h = f.at[1] - sink - r,
        ey = Math.max(0, h - 0.96 * a),
        ex = -Math.sqrt(Math.max(0, a * a - (h - ey) ** 2)),
        // (the knee is on the ground, and the shin lies back along the forearm)
        along = Math.max(0.06 * B, B - c) / B;
      // (0.8: the shoulder goes a fifth of the way with the foot)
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
        lean: lerp(i < 2 ? 90 : -90, stand, e),
        fold: i < 2 ? lerp((30 - (l.hock ?? -22)) / 20, 0, back) : lerp(kneel.fold, 0.62 * (1 - front), e), // (the knee goes up and forward as the foot is put down)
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
    neck: b.carry.look[0] - 9 * (1 - done) + act([0, 0, 0, 6, 7, 7, 0, 0, -3, -3, 0, 0]) - 10 * Math.sin(Math.PI * back) * (1 - front),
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
  };
  const tubes = (pts: V3[], rs: number[], c: (i: number) => V3, sides: number, along: (i: number) => number, stiff = false) => {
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
              return m.v(add(q, n, rs[i]), c(i), norm(n));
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
export function build(b: Build, p: Pose, detail: number): Posed {
  const m = new Mesh("solid", true),
    flow: number[] = [],
    R = rng(11),
    F = frame(b, p),
    sk = skins(m, flow, R, detail),
    { hull, seen, SIDES, FINE } = sk;
  let short = 0;
  // darker along the back's shaded underside, and the belly's own colour under it
  const [p0, p1] = b.pale ?? [-0.35, -0.72],
    skin = (up: number, own: V3, pale: number) => mix(own, b.under, pale * smooth(p0, p1, up));
  hull(
    b.trunk.map(([x, y, w, up, down, col]): Ring => {
      const a = F.leanAt(x);
      return { c: F.B(x, y), u: [-Math.sin(a), Math.cos(a), 0], s: [0, 0, 1], w, up, down, col: col ?? b.coat };
    }),
    b.round?.[detail] ?? SIDES,
    (t, up, own) => {
      const c = skin(up, own, 1),
        i = Math.min(b.trunk.length - 2, Math.floor(t * (b.trunk.length - 1)));
      return b.mark ? b.mark(lerp(b.trunk[i][0], b.trunk[i + 1][0], t * (b.trunk.length - 1) - i), up, c) : c;
    },
    (b.fine ?? [1, 2, 4])[detail],
    b.shag && detail ? (t) => b.shag!(lerp(b.trunk[0][0], b.trunk[b.trunk.length - 1][0], t)) * (detail > 1 ? 1 : 0.7) : undefined,
  );
  hull(
    b.neck.r.map(([s, off, w, up, down, col]): Ring => {
      const q = F.onNeck(s);
      return { c: add(q.c, q.ax[1], off), u: q.ax[1], s: q.ax[2], w, up, down, col: col ?? b.coat };
    }),
    SIDES,
    (t, up, own) => {
      const c = skin(up, own, 0.6),
        i = Math.min(b.neck.r.length - 2, Math.floor(t * (b.neck.r.length - 1)));
      return b.nape ? b.nape(lerp(b.neck.r[i][0], b.neck.r[i + 1][0], t * (b.neck.r.length - 1) - i), up, c) : c;
    },
    b.nape ? (b.fine ?? [1, 2, 4])[detail] : FINE,
    b.shag && detail ? () => b.shag!(b.neck.at[0]) * (detail > 1 ? 1 : 0.7) : undefined,
  );
  hull(
    b.head.map(([f, off, w, up, down, col]): Ring => ({ c: F.H(f, off), u: F.hx[1], s: F.hx[2], w, up, down, col: col ?? b.coat })),
    Math.max(6, SIDES - 3),
    (t, up, own) => {
      const i = Math.min(b.head.length - 2, Math.floor(t * (b.head.length - 1)));
      return b.face && detail ? b.face(lerp(b.head[i][0], b.head[i + 1][0], t * (b.head.length - 1) - i), up, own) : own;
    },
    b.face ? [1, 3, 6][detail] : FINE,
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
      sole = (raw.lean - 40) * DEG * (l.lean === undefined ? (f.y > 0 ? 0.9 : 0.35) : 0.6 * smooth(0, 0.07 * l.at[1], f.y));
    hull(
      [
        ring(upper, 0, [mus[0] * 0.5, mus[1] * 0.55], b.coat),
        ring(P(0), 0, mus, b.coat),
        ring(mix(P(0), P(1), 0.55), 0, half(mus, r1, 1.04), b.coat),
        ring(P(1), 1, r1, b.coat),
        ring(mix(P(1), P(2), 0.5), 1, half(r1, r2, 0.92), mix(b.coat, l.low, 0.2), true),
        ring(P(2), 2, r2, knee),
        ring(mix(P(2), P(3), 0.35), 2, r3, l.low, true),
        ring(mix(P(2), P(3), 0.75), 2, r3, l.low, true),
        ring(P(3), 3, r4, l.low),
        ring(mix(P(3), P(4), 0.55), 3, half(r4, r5, 0.88), l.low, l.lean === undefined),
        { ...ring(add(P(4), norm(sub(P(3), P(4))), r5[1] * 0.45), 4, r5, l.hoof), u: [Math.cos(sole * 0.8 + 0.08), Math.sin(sole * 0.8 + 0.08), 0] },
        { ...ring(P(4), 4, [r5[0] * 0.92, r5[1] * 0.92], l.hoof), u: [Math.cos(sole), Math.sin(sole), 0] },
      ],
      [5, 7, 10][detail],
      // (far off there are too few rings for bars on a leg: it has the colour they come to)
      (t, up, own) => (!b.limb ? own : detail ? b.limb(t, own, up) : ([0, 1, 2].map((c) => [0, 1, 2, 3, 4, 5].reduce((v, i) => v + b.limb!(t + (i - 2.5) * 0.023, own, up)[c] / 6, 0)) as V3)),
      b.limb ? [1, 3, 4][detail] : detail ? 2 : 1,
    );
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
  // what hangs lower than the ground when it lies (a tail, an udder, a beard) is spread out on it
  if (b.rests) for (let i = 1; i < P.length; i += 3) if (P[i] < 0.03) P[i] = 0.03 * Math.exp((P[i] - 0.03) / 0.09);
  return { mesh, flow: Float32Array.from(flow), short };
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
