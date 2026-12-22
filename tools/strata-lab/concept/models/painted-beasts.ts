// Grazing animals for the painted land, built from their bones and posed by what their feet do: a foot on the ground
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
type Slice = [number, number, number, number, number, V3?];
interface Leg {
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
}
interface Build {
  coat: V3;
  under: V3;
  trunk: Slice[];
  /** Another colour at a place on the trunk (x, and how high round it, -1 to 1). */
  mark?: (x: number, up: number, own: V3) => V3;
  /** The same for its neck (0 to 1 along it) and its legs (0 to 1 down them). */
  nape?: (s: number, up: number, own: V3) => V3;
  limb?: (t: number, own: V3) => V3;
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
  carry: { walk: [number, number]; run: [number, number]; look: [number, number]; graze: number; /** Degrees its fore end goes down to reach the grass. */ stoop: number };
  walk: { stride: number; lift: number; seconds: number };
  run: { stride: number; lift: number; seconds: number; /** Degrees it rocks, metres it rises, degrees its back bows. */ rock: number; rise: number; bow: number };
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
  /** Near and far hind, near and far fore: toe along and up from under the joint, the pastern's lean, how folded it is. */
  feet: { x: number; y: number; lean: number; fold: number }[];
}
interface Ring {
  c: V3;
  /** Its up and its side. */
  u: V3;
  s: V3;
  w: number;
  up: number;
  down: number;
  col: V3;
}
interface Kit {
  B: (x: number, y: number, z?: number) => V3;
  N: (s: number, up: number, z?: number) => V3;
  H: (f: number, up: number, z?: number) => V3;
  pose: Pose;
  R: () => number;
  detail: number;
  /** A round thing through points, thick at each. */
  rod: (p: V3[], r: number[], c: V3 | ((i: number) => V3), swing?: number) => void;
  /** A lock of hair: from a root, along a way it falls, so long and so thick. `swing`: how far its tip is moved by the card. */
  lock: (root: V3, way: V3, long: number, thick: number, c: V3, swing?: number, fall?: number) => void;
}

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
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
    k = (-22 + 20 * f.fold) * DEG,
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
    knee = reach(r.mid, r.end, b, c, 1).mid,
    end = hang(f.lean * DEG);
  return { p: [top, r.mid, knee, r.end, [r.end[0] + end[0] * d, r.end[1] + end[1] * d]], short: Math.hypot(r.end[0] - fet[0], r.end[1] - fet[1]) };
}

// ---- How they move.
/** A foot through its stride, 0 when it lands: back with the ground under it, then forward through the air. */
function step(ph0: number, duty: number, stride: number, lift: number, fold: number): Pose["feet"][0] {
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
function poseAt(b: Build, clip: ClipName, u: number): Pose {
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
      feet: WALK.land.map((l, i) => step(u - l, WALK.duty, g.stride, g.lift * (i < 2 ? 0.8 : 1), i < 2 ? 0.28 : 0.42)),
    };
  }
  if (clip === "run") {
    const g = b.run;
    return {
      pitch: g.rock * Math.cos(w - 0.12 * TAU),
      rise: g.rise * Math.cos(w - 0.9 * TAU) - 0.045 * leg,
      bow: g.bow * (0.15 + Math.cos(w - 0.9 * TAU)),
      neck: b.carry.run[0] - 0.9 * g.rock * Math.cos(w - 0.2 * TAU),
      nose: b.carry.run[1] - 0.5 * g.rock * Math.cos(w - 0.26 * TAU),
      turn: 0,
      tail: 0.75 + 0.12 * Math.sin(w),
      feet: RUN.land.map((l, i) => {
        const s = step(u - l, RUN.duty, g.stride, g.lift * (i < 2 ? 0.9 : 1), i < 2 ? 0.8 : 0.95);
        return { ...s, x: s.x + (i < 2 ? 0.08 : 0.05) * leg };
      }),
    };
  }
  const feet = STAND.map(([x], i) => ({ x: x * leg, y: 0, lean: i === 1 || i === 2 ? 34 : 24, fold: 0 })),
    tear = clip === "graze" ? Math.max(0, Math.sin(w * 3)) ** 2 : 0,
    down: Pose = { pitch: -b.carry.stoop, rise: -0.02 * leg, bow: 2, neck: -60, nose: b.carry.graze + 9 * tear, turn: clip === "graze" ? 13 * Math.sin(w) : 0, tail: 0.1 * Math.sin(w * 2), feet };
  down.neck = toGrass(b, down) + 2.5 * tear;
  if (clip === "graze") return down;
  const t = smooth(0, 1, u),
    late = smooth(0.12, 1, u);
  return { pitch: lerp(down.pitch, 0.6, t), rise: lerp(down.rise, 0, t), bow: lerp(2, 0, t), neck: lerp(down.neck, b.carry.look[0], t), nose: lerp(down.nose, b.carry.look[1], late), turn: 0, tail: 0, feet };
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
function frame(b: Build, p: Pose) {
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
function build(b: Build, p: Pose, detail: number): Posed {
  const m = new Mesh("solid", true),
    flow: number[] = [],
    R = rng(11),
    F = frame(b, p),
    SIDES = [7, 11, 16][detail],
    FINE = [1, 2, 3][detail];
  let short = 0;
  const seen = (s: number, id: number) => {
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
      f = p.feet[i],
      // the joint goes a little with the leg (the shoulder blade slides)
      give = (hind ? 0.06 : 0.2) * f.x,
      joint = F.B(l.at[0] + give, l.at[1]),
      toe: [number, number] = [l.at[0] + f.x + (hind ? -0.04 : 0.03) * l.at[1], f.y],
      j = (hind ? hindLeg : foreLeg)(l, [joint[0], joint[1]], toe, f);
    if (f.y === 0) short = Math.max(short, j.short);
    const zs = [0.72, 0.96, 1, 1, 1].map((k) => k * l.z * side),
      P = (k: number): V3 => [j.p[k][0], j.p[k][1], zs[k]],
      ring = (c: V3, k: number, r: [number, number], col: V3): Ring => {
        // across a joint the ring stands half way between its bones
        const a = j.p[Math.max(0, k - 1)],
          e = j.p[Math.min(4, k + 1)],
          d = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1;
        return { c, u: [-(e[1] - a[1]) / d, (e[0] - a[0]) / d, 0], s: [0, 0, 1], w: r[0], up: r[1], down: r[1], col };
      },
      upper = F.B(l.at[0] + give * 0.4 + (hind ? -0.03 : -0.05) * l.at[1], l.at[1] + (hind ? 0.09 : 0.16) * l.at[1], l.z * side * 0.42),
      [mus, r1, r2, r3, r4, r5] = l.r,
      half = (q: [number, number], z: [number, number], k = 0.94): [number, number] => [((q[0] + z[0]) / 2) * k, ((q[1] + z[1]) / 2) * k],
      knee = mix(b.coat, l.low, 0.55),
      // the sole is flat on the ground while the foot is
      sole = (f.lean - 40) * DEG * (f.y > 0 ? 0.9 : 0.35);
    hull(
      [
        ring(upper, 0, [mus[0] * 0.5, mus[1] * 0.55], b.coat),
        ring(P(0), 0, mus, b.coat),
        ring(mix(P(0), P(1), 0.55), 0, half(mus, r1, 1.04), b.coat),
        ring(P(1), 1, r1, b.coat),
        ring(mix(P(1), P(2), 0.5), 1, half(r1, r2, 0.92), mix(b.coat, l.low, 0.2)),
        ring(P(2), 2, r2, knee),
        ring(mix(P(2), P(3), 0.35), 2, r3, l.low),
        ring(mix(P(2), P(3), 0.75), 2, r3, l.low),
        ring(P(3), 3, r4, l.low),
        ring(mix(P(3), P(4), 0.55), 3, half(r4, r5, 0.88), l.low),
        { ...ring(add(P(4), norm(sub(P(3), P(4))), r5[1] * 0.45), 4, r5, l.hoof), u: [Math.cos(sole * 0.8 + 0.08), Math.sin(sole * 0.8 + 0.08), 0] },
        { ...ring(P(4), 4, [r5[0] * 0.92, r5[1] * 0.92], l.hoof), u: [Math.cos(sole), Math.sin(sole), 0] },
      ],
      [5, 7, 10][detail],
      // (far off there are too few rings for bars on a leg: it has the colour they come to)
      (t, _up, own) => (!b.limb ? own : detail ? b.limb(t, own) : ([0, 1, 2].map((c) => [0, 1, 2, 3, 4, 5].reduce((v, i) => v + b.limb!(t + (i - 2.5) * 0.023, own)[c] / 6, 0)) as V3)),
      b.limb ? [1, 3, 4][detail] : detail ? 2 : 1,
    );
  }
  seen(0, 0);
  // ---- Horns, ears, hair.
  const tubes = (pts: V3[], rs: number[], c: (i: number) => V3, sides: number, along: (i: number) => number) => {
      const id = R(),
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
    },
    kit: Kit = {
      ...F,
      pose: p,
      R,
      detail,
      rod: (pts, rs, c, swing = 0) => tubes(pts, rs, typeof c === "function" ? c : () => c, [4, 5, 7][detail], (i) => (swing * i) / (pts.length - 1)),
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
    };
  b.more(kit);
  seen(0, 0);
  return { mesh: m.done(true), flow: Float32Array.from(flow), short };
}

// ---- Parts they share.
const each = (n: number, f: (t: number, i: number) => void) => {
  for (let i = 0; i < n; i++) f(n > 1 ? i / (n - 1) : 0.5, i);
};
/** An ear out to the side of the head. */
const ears = (k: Kit, f: number, up: number, z: number, long: number, wide: number, c: V3, drop = 0.1) => {
  for (const s of [1, -1]) {
    const a = k.H(f, up, z * s),
      e = k.H(f - long * 0.55, up + long * (0.35 - drop), (z + long * 0.75) * s);
    k.rod([a, mix(a, e, 0.45), mix(a, e, 0.8), e], [wide * 0.5, wide, wide * 0.7, wide * 0.1], (i) => tone(c, i ? 1 : 0.8));
  }
};
/** A tail from the rump: a cord, and hair from part of the way down. `pose.tail`: 0 hangs, 1 straight out. */
const tail = (k: Kit, x: number, y: number, long: number, thick: number, c: V3, hair: V3, from: number, tuft: number) => {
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

// ---- The steppe's: the bison, 1.8 m at the hump, tawny over the shoulder and near black at the head.
const HORN = hex("#3a332f"),
  BI = { coat: hex("#4b4039"), cape: hex("#6f6254"), dark: hex("#2f2a29"), beard: hex("#262221") };
const BISON: Build = {
  coat: BI.coat,
  under: hex("#352d2a"),
  trunk: [
    [-1.12, 1.24, 0.05, 0.07, 0.1],
    [-1.05, 1.22, 0.2, 0.2, 0.26],
    [-0.84, 1.2, 0.3, 0.28, 0.36],
    [-0.5, 1.18, 0.35, 0.33, 0.42],
    [-0.14, 1.14, 0.41, 0.46, 0.46],
    [0.16, 1.13, 0.43, 0.6, 0.5],
    [0.42, 1.13, 0.41, 0.69, 0.53],
    [0.64, 1.12, 0.36, 0.6, 0.52],
    [0.84, 1.08, 0.27, 0.43, 0.42, BI.dark],
    [1, 1.04, 0.13, 0.22, 0.24, BI.dark],
  ],
  shag: (x) => 0.004 + 0.02 * smooth(-0.3, 0, x),
  // the cape: from behind the hump, slanting forward and ragged down its side, to where the mane begins
  mark: (x, up, own) => {
    const edge = -0.16 + 0.3 * smooth(0.6, -0.7, up) + 0.05 * Math.sin(up * 17) + 0.03 * Math.sin(up * 41),
      cape = mix(tone(BI.cape, 1.06), BI.coat, 0.55 * smooth(0.2, -0.7, up));
    return mix(mix(own, cape, smooth(edge - 0.05, edge + 0.05, x)), BI.dark, Math.max(smooth(0.5, 0.78, x + 0.12 * Math.max(0, -up)), 0.85 * smooth(-0.35, -0.8, up) * smooth(-0.1, 0.3, x)));
  },
  hind: { at: [-0.8, 1.08], z: 0.2, len: [0.37, 0.4, 0.31, 0.13], r: [[0.16, 0.27], [0.115, 0.165], [0.056, 0.082], [0.044, 0.054], [0.056, 0.062], [0.07, 0.078]], low: tone(BI.dark, 1.1), hoof: hex("#1f1a18") },
  fore: { at: [0.5, 0.9], z: 0.19, len: [0.27, 0.35, 0.22, 0.12], r: [[0.15, 0.25], [0.115, 0.15], [0.07, 0.078], [0.048, 0.056], [0.058, 0.064], [0.072, 0.08]], low: BI.dark, hoof: hex("#1f1a18") },
  neck: { at: [0.62, 1.14], long: 0.56, lie: -8, r: [[-0.2, 0, 0.24, 0.3, 0.32, BI.dark], [0.2, 0, 0.3, 0.3, 0.38, BI.dark], [0.62, 0.01, 0.26, 0.26, 0.33, BI.dark], [1, 0, 0.21, 0.23, 0.26, BI.dark]] },
  head: [
    [-0.16, 0.02, 0.12, 0.16, 0.16, BI.beard],
    [-0.02, 0.04, 0.21, 0.23, 0.22, BI.beard],
    [0.14, 0.03, 0.215, 0.2, 0.21, BI.dark],
    [0.3, 0, 0.165, 0.145, 0.16, BI.dark],
    [0.44, -0.02, 0.125, 0.105, 0.115, mix(BI.dark, BI.coat, 0.4)],
    [0.54, -0.03, 0.115, 0.09, 0.09, hex("#241c1a")],
    [0.58, -0.03, 0.06, 0.05, 0.05, hex("#1d1716")],
  ],
  carry: { walk: [-22, -58], run: [-16, -46], look: [2, -40], graze: -74, stoop: 1.6 },
  walk: { stride: 1.3, lift: 0.12, seconds: 1.6 },
  run: { stride: 3.4, lift: 0.34, seconds: 0.62, rock: 6, rise: 0.06, bow: 5 },
  more(k) {
    for (const s of [1, -1]) {
      // horns: out from the brow and up
      const at = (t: number) => k.H(-0.03 - 0.03 * t, 0.12 + 0.02 * t + 0.25 * t * t, (0.17 + 0.2 * Math.sin(t * 1.9)) * s);
      k.rod([at(0), at(0.3), at(0.6), at(0.85), at(1)], [0.048, 0.043, 0.033, 0.018, 0.005], (i) => tone(HORN, i < 2 ? 1.25 : 0.8));
      // the hair of its fore legs
      each([4, 9, 18][k.detail], (t, i) => {
        const x = 0.42 + 0.2 * ((i * 0.618) % 1);
        k.lock(k.B(x, 0.88 - 0.12 * t, (0.17 + 0.09 * k.R()) * s), [-0.05 + 0.1 * k.R(), -1, 0.12 * s], 0.24 + 0.1 * k.R(), 0.05, tone(BI.dark, 0.9 + 0.3 * k.R()), 0.1);
      });
    }
    ears(k, -0.06, 0.06, 0.19, 0.15, 0.036, BI.dark, 0.35);
    // the cap between its horns, the beard, and the mane down its throat and chest
    each([4, 9, 20][k.detail], (t) => k.lock(k.H(-0.1 + 0.16 * k.R(), 0.2, 0.3 * (t - 0.5)), k.H(1, 0.35 + 0.5 * k.R(), t - 0.5).map((v, i) => v - k.H(0, 0, 0)[i]) as V3, 0.13 + 0.08 * k.R(), 0.045, tone(BI.beard, 0.9 + 0.5 * k.R()), 0.03));
    each([5, 11, 24][k.detail], (t) => k.lock(k.H(0.05 + 0.24 * k.R(), -0.13, 0.22 * (t - 0.5)), [-0.15, -1, 0.3 * (t - 0.5)], 0.17 + 0.1 * k.R(), 0.05, tone(BI.beard, 0.8 + 0.4 * k.R()), 0.22));
    each([6, 14, 30][k.detail], (t) => k.lock(k.N(lerp(-0.1, 0.95, t), lerp(-0.36, -0.2, t), 0.26 * (k.R() - 0.5)), [-0.1, -1, 0.4 * (k.R() - 0.5)], 0.2 + 0.13 * k.R(), 0.055, tone(BI.dark, 0.8 + 0.4 * k.R()), 0.16));
    // the cape's ragged edge, lying close
    each([8, 24, 60][k.detail], (t, i) => {
      const s = i % 2 ? 1 : -1,
        a = lerp(1.45, -0.5, (t + k.R() * 0.05) ** 0.9),
        up = Math.sin(a),
        x = -0.1 + 0.3 * smooth(0.6, -0.7, up) + 0.16 * (k.R() - 0.3);
      k.lock(k.B(x, 1.135 + (up > 0 ? 0.5 : 0.47) * up, 0.415 * Math.cos(a) * (1 - 0.16 * Math.max(0, up)) * s), [-1, -0.7 - 0.5 * (1 - up), 0.12 * s], 0.15 + 0.08 * k.R(), [0.06, 0.052, 0.04][k.detail], tone(mix(BI.cape, BI.coat, 0.08 + 0.45 * smooth(0.2, -0.6, up)), 0.98 + 0.16 * k.R()), 0.03, 0.15);
    });
    tail(k, -1.1, 1.32, 0.55, 0.026, BI.coat, BI.dark, 0.72, 0.17);
  },
};

// ---- The pronghorn, 0.95 m at the shoulder: buff, with white far up its flanks, white bars on its throat, short black horns.
const PG = { coat: hex("#8f7a63"), white: hex("#dcd6c8"), dark: hex("#2d2726") };
const PRONGHORN: Build = {
  coat: PG.coat,
  under: PG.white,
  pale: [-0.12, -0.3],
  round: [[60, 5, -22, -70], [66, 34, 6, -8, -22, -72], [80, 56, 32, 10, -6, -19, -40, -66, -84]],
  trunk: [
    [-0.63, 0.86, 0.03, 0.05, 0.06, PG.white],
    [-0.59, 0.86, 0.105, 0.1, 0.13, PG.white],
    [-0.47, 0.85, 0.15, 0.13, 0.17, mix(PG.coat, PG.white, 0.3)],
    [-0.25, 0.83, 0.158, 0.125, 0.16],
    [-0.02, 0.81, 0.172, 0.135, 0.2],
    [0.2, 0.81, 0.175, 0.15, 0.235],
    [0.36, 0.82, 0.15, 0.15, 0.215],
    [0.48, 0.83, 0.1, 0.11, 0.15],
    [0.55, 0.83, 0.035, 0.05, 0.06],
  ],
  nape: (s, up, own) => mix(own, PG.white, smooth(0.15, -0.15, up) * Math.max(smooth(0.09, 0.05, Math.abs(s - 0.34)), smooth(0.09, 0.05, Math.abs(s - 0.68)))),
  hind: { at: [-0.41, 0.83], z: 0.1, len: [0.24, 0.29, 0.285, 0.11], r: [[0.092, 0.16], [0.062, 0.09], [0.029, 0.044], [0.0205, 0.026], [0.026, 0.031], [0.028, 0.037]], low: mix(PG.coat, PG.white, 0.3), hoof: hex("#262120") },
  fore: { at: [0.33, 0.745], z: 0.088, len: [0.19, 0.27, 0.245, 0.105], r: [[0.075, 0.125], [0.055, 0.074], [0.027, 0.033], [0.02, 0.024], [0.025, 0.029], [0.028, 0.036]], low: mix(PG.coat, PG.white, 0.3), hoof: hex("#262120") },
  neck: { at: [0.36, 0.87], long: 0.5, lie: 30, r: [[-0.16, -0.01, 0.09, 0.09, 0.12], [0.15, 0, 0.095, 0.12, 0.135], [0.45, 0, 0.074, 0.088, 0.1], [0.75, 0, 0.061, 0.07, 0.078], [1, 0, 0.055, 0.062, 0.064]] },
  head: [
    [-0.06, 0.005, 0.036, 0.042, 0.05],
    [0, 0.014, 0.06, 0.066, 0.07],
    [0.08, 0.004, 0.06, 0.062, 0.074, mix(PG.coat, PG.white, 0.2)],
    [0.165, -0.012, 0.043, 0.044, 0.052, mix(PG.coat, PG.dark, 0.5)],
    [0.24, -0.02, 0.034, 0.032, 0.036, PG.dark],
    [0.28, -0.022, 0.028, 0.025, 0.026, PG.dark],
    [0.292, -0.022, 0.012, 0.011, 0.011, PG.dark],
  ],
  carry: { walk: [44, -30], run: [32, -20], look: [64, -18], graze: -66, stoop: 4 },
  walk: { stride: 0.9, lift: 0.09, seconds: 1.05 },
  run: { stride: 3.4, lift: 0.28, seconds: 0.42, rock: 6, rise: 0.09, bow: 12 },
  more(k) {
    for (const s of [1, -1]) {
      const at = (t: number) => k.H(0.035 - 0.02 * t - 0.09 * t ** 3, 0.05 + 0.25 * t - 0.03 * t ** 3, (0.036 + 0.05 * Math.sin(t * 2)) * s);
      k.rod([at(0), at(0.3), at(0.6), at(0.85), at(1)], [0.021, 0.022, 0.018, 0.011, 0.003], PG.dark);
      k.rod([at(0.42), add(at(0.55), sub(k.H(1, 0), k.H(0, 0)), 0.05), add(at(0.72), sub(k.H(1, 0), k.H(0, 0)), 0.07)], [0.016, 0.012, 0.002], PG.dark);
    }
    ears(k, -0.03, 0.045, 0.04, 0.15, 0.026, PG.coat, -0.05);
    // the short dark mane, and a rump of long white hair
    each([4, 9, 18][k.detail], (t) => k.lock(k.N(0.08 + 0.85 * t, lerp(0.1, 0.055, t)), sub(k.N(t - 0.4, 0.3), k.N(t, 0)), 0.075 + 0.03 * k.R(), 0.02, mix(PG.coat, PG.dark, 0.6), 0.02));
    tail(k, -0.61, 0.92, 0.13, 0.018, PG.white, PG.white, 0.2, 0.07);
  },
};

// ---- The savanna's: a gazelle, 0.9 m at the shoulder, fawn over white with a dark band between, and ringed horns.
const GZ = { coat: hex("#a08360"), white: hex("#e4ddce"), band: hex("#2f2725"), horn: hex("#2e2928") };
const GAZELLE: Build = {
  coat: GZ.coat,
  under: GZ.white,
  pale: [-0.42, -0.54],
  round: [[55, 6, -24, -36, -75], [62, 28, 2, -8, -24, -34, -74], [80, 54, 28, 4, -5, -14, -25, -33, -56, -82]],
  trunk: [
    [-0.55, 0.795, 0.025, 0.04, 0.05, GZ.white],
    [-0.52, 0.79, 0.085, 0.085, 0.11, GZ.white],
    [-0.42, 0.78, 0.125, 0.12, 0.15, mix(GZ.coat, GZ.white, 0.15)],
    [-0.22, 0.765, 0.126, 0.112, 0.12],
    [-0.02, 0.75, 0.138, 0.115, 0.165],
    [0.18, 0.745, 0.146, 0.135, 0.212],
    [0.32, 0.75, 0.13, 0.14, 0.205],
    [0.43, 0.76, 0.09, 0.1, 0.14],
    [0.49, 0.765, 0.03, 0.04, 0.06],
  ],
  mark: (x, up, own) => mix(own, GZ.band, smooth(-0.5, -0.43, up) * smooth(-0.07, -0.1, up) * smooth(-0.44, -0.3, x) * smooth(0.4, 0.28, x)),
  hind: { at: [-0.37, 0.76], z: 0.085, len: [0.215, 0.27, 0.26, 0.1], r: [[0.075, 0.135], [0.05, 0.076], [0.024, 0.038], [0.0175, 0.022], [0.022, 0.026], [0.024, 0.032]], low: mix(GZ.coat, GZ.white, 0.3), hoof: hex("#2a2220") },
  fore: { at: [0.3, 0.69], z: 0.075, len: [0.17, 0.25, 0.23, 0.095], r: [[0.06, 0.1], [0.045, 0.06], [0.023, 0.028], [0.017, 0.02], [0.021, 0.025], [0.024, 0.031]], low: mix(GZ.coat, GZ.white, 0.3), hoof: hex("#2a2220") },
  neck: { at: [0.33, 0.79], long: 0.5, lie: 32, r: [[-0.16, -0.01, 0.075, 0.075, 0.1], [0.15, 0, 0.076, 0.1, 0.115], [0.45, 0, 0.056, 0.068, 0.078], [0.75, 0, 0.046, 0.055, 0.058], [1, 0, 0.043, 0.05, 0.05]] },
  head: [
    [-0.05, 0.005, 0.03, 0.035, 0.04],
    [0.0, 0.012, 0.05, 0.055, 0.058],
    [0.07, 0.004, 0.05, 0.053, 0.062],
    [0.145, -0.012, 0.036, 0.036, 0.042, mix(GZ.coat, GZ.white, 0.45)],
    [0.21, -0.018, 0.027, 0.026, 0.028, GZ.white],
    [0.245, -0.02, 0.022, 0.02, 0.02, GZ.band],
    [0.255, -0.02, 0.01, 0.009, 0.009, GZ.band],
  ],
  carry: { walk: [48, -28], run: [38, -20], look: [70, -16], graze: -66, stoop: 4.5 },
  walk: { stride: 0.82, lift: 0.085, seconds: 1 },
  run: { stride: 3.1, lift: 0.28, seconds: 0.4, rock: 6, rise: 0.09, bow: 12 },
  more(k) {
    for (const s of [1, -1]) {
      const at = (t: number) => k.H(0.02 - 0.2 * t + 0.1 * t ** 3, 0.045 + 0.3 * t, (0.024 + 0.075 * Math.sin(t * 2.3)) * s);
      k.rod(Array.from({ length: 7 }, (_, i) => at(i / 6)), [0.0165, 0.016, 0.0145, 0.013, 0.01, 0.007, 0.002], (i) => tone(GZ.horn, i % 2 ? 1.35 : 0.85));
      // the dark line from eye to muzzle
      k.rod([k.H(0.05, 0.012, 0.045 * s), k.H(0.12, -0.004, 0.038 * s), k.H(0.19, -0.014, 0.026 * s)], [0.009, 0.011, 0.006], GZ.band);
    }
    ears(k, -0.03, 0.035, 0.035, 0.15, 0.023, mix(GZ.coat, GZ.white, 0.2), -0.12);
    tail(k, -0.54, 0.84, 0.17, 0.012, GZ.coat, GZ.band, 0.3, 0.07);
  },
};

// ---- The wildebeest, 1.35 m at the shoulder and lower behind: slate, with a black mane and face, a pale beard, dark bars at the shoulder.
const WB = { coat: hex("#665f59"), dark: hex("#2b2727"), face: hex("#262323"), beard: hex("#a39a88") };
const WILDEBEEST: Build = {
  coat: WB.coat,
  under: hex("#4a4441"),
  trunk: [
    [-0.86, 1.02, 0.04, 0.06, 0.08],
    [-0.8, 1.01, 0.14, 0.15, 0.19],
    [-0.64, 1.0, 0.195, 0.19, 0.25],
    [-0.36, 0.99, 0.205, 0.21, 0.28],
    [-0.06, 1.0, 0.225, 0.25, 0.33],
    [0.22, 1.02, 0.23, 0.315, 0.385],
    [0.42, 1.04, 0.2, 0.33, 0.38],
    [0.58, 1.04, 0.14, 0.23, 0.28],
    [0.67, 1.03, 0.05, 0.09, 0.11],
  ],
  mark: (x, up, own) => mix(own, WB.dark, 0.6 * smooth(-0.12, 0.12, x) * smooth(0.1, 0.6, Math.sin(x * 44 + 1.2 * up)) * smooth(-0.75, -0.3, up)),
  nape: (s, up, own) => mix(own, WB.dark, Math.max(0.6 * smooth(0.1, 0.6, Math.sin(s * 23 + 1)) * smooth(-0.6, 0, up), smooth(0.6, 1, s))),
  hind: { at: [-0.6, 0.985], z: 0.13, len: [0.3, 0.35, 0.33, 0.13], r: [[0.115, 0.2], [0.08, 0.12], [0.038, 0.058], [0.028, 0.034], [0.036, 0.042], [0.044, 0.054]], low: tone(WB.coat, 0.72), hoof: hex("#1f1c1b") },
  fore: { at: [0.4, 0.865], z: 0.12, len: [0.24, 0.33, 0.25, 0.12], r: [[0.1, 0.17], [0.075, 0.1], [0.038, 0.044], [0.028, 0.032], [0.036, 0.04], [0.044, 0.052]], low: tone(WB.coat, 0.72), hoof: hex("#1f1c1b") },
  neck: { at: [0.48, 1.13], long: 0.54, lie: 10, r: [[-0.16, 0, 0.12, 0.13, 0.2], [0.2, 0, 0.122, 0.17, 0.215], [0.5, 0, 0.1, 0.14, 0.165], [0.8, 0, 0.085, 0.11, 0.125], [1, 0, 0.078, 0.1, 0.105]] },
  head: [
    [-0.08, 0.01, 0.05, 0.07, 0.08, WB.dark],
    [0, 0.02, 0.09, 0.1, 0.105, WB.dark],
    [0.1, 0.01, 0.088, 0.085, 0.1, WB.face],
    [0.24, 0, 0.064, 0.072, 0.074, WB.face],
    [0.36, -0.005, 0.058, 0.06, 0.058, WB.face],
    [0.44, -0.01, 0.06, 0.05, 0.05, tone(WB.face, 0.85)],
    [0.465, -0.01, 0.03, 0.026, 0.026, tone(WB.face, 0.8)],
  ],
  carry: { walk: [6, -56], run: [0, -44], look: [30, -40], graze: -74, stoop: 2.5 },
  walk: { stride: 1.15, lift: 0.11, seconds: 1.35 },
  run: { stride: 3.3, lift: 0.3, seconds: 0.5, rock: 6, rise: 0.08, bow: 7 },
  more(k) {
    for (const s of [1, -1]) {
      // horns: out and down from a heavy boss, then up and in
      const at = (t: number) => k.H(-0.01 - 0.05 * t, 0.105 - 0.08 * Math.sin(t * 3) + 0.17 * t ** 3, (0.02 + 0.33 * Math.sin(t * 2.1)) * s);
      k.rod([0, 0.18, 0.36, 0.54, 0.72, 0.88, 1].map(at), [0.044, 0.041, 0.034, 0.028, 0.02, 0.012, 0.003], (i) => tone(hex("#4a423c"), i < 3 ? 1 : 0.75));
    }
    ears(k, -0.05, 0.03, 0.08, 0.17, 0.028, tone(WB.coat, 0.8), 0.3);
    each([7, 22, 56][k.detail], (t, i) => k.lock(k.N(lerp(-0.12, 1, t), lerp(0.13, 0.085, t), 0.035 * (i % 2 ? 1 : -1)), [-0.3 + 0.3 * k.R(), i % 4 ? -0.5 : 0.4, (i % 2 ? 1 : -1) * 0.55], 0.16 + 0.11 * k.R(), [0.05, 0.034, 0.028][k.detail], tone(WB.dark, 0.85 + 0.25 * k.R()), 0.12, 0.7));
    each([5, 13, 30][k.detail], (t) => k.lock(k.N(lerp(0.12, 1, t), lerp(-0.19, -0.09, t), 0.08 * (k.R() - 0.5)), [-0.15, -1, 0.3 * (k.R() - 0.5)], 0.17 + 0.1 * k.R(), 0.034, tone(WB.beard, 0.8 + 0.3 * k.R()), 0.16));
    tail(k, -0.85, 1.1, 0.72, 0.022, WB.coat, WB.dark, 0.35, 0.2);
  },
};

// ---- The zebra, 1.3 m at the shoulder: bold bars, upright on the shoulder and leaning over to lie along the haunch.
const ZB = { pale: hex("#aca497"), dark: hex("#2b2624") },
  bars = (phase: number, own: V3, k = 1) => mix(own, ZB.dark, k * smooth(-0.12, 0.22, Math.sin(phase)));
const ZEBRA: Build = {
  coat: ZB.pale,
  under: tone(ZB.pale, 1.06),
  fine: [3, 4, 7],
  trunk: [
    [-0.86, 1.11, 0.04, 0.06, 0.08],
    [-0.8, 1.1, 0.145, 0.16, 0.2],
    [-0.64, 1.09, 0.215, 0.225, 0.27],
    [-0.36, 1.065, 0.215, 0.2, 0.28],
    [-0.06, 1.045, 0.235, 0.21, 0.32],
    [0.22, 1.045, 0.225, 0.25, 0.335],
    [0.42, 1.06, 0.19, 0.27, 0.315],
    [0.56, 1.07, 0.13, 0.19, 0.235],
    [0.64, 1.06, 0.05, 0.08, 0.1],
  ],
  mark: (x, up, own) => bars((x + 0.12 * up * smooth(0, -0.6, x) - 0.2 * up * smooth(-0.2, -0.8, x)) * 35, own, smooth(-1, -0.72, up)),
  nape: (s, _up, own) => bars(s * 20 + 1, own),
  limb: (t, own) => (t < 0.93 ? bars(t * 62 - 1.6, own, 1 - 0.4 * smooth(0.6, 0.9, t)) : own),
  // narrow bars slanting back over the cheek, closing up into the dark nose
  face: (s, up, own) => mix(bars((s - 0.035 * up) * 92, ZB.pale, 0.95), own, smooth(0.24, 0.37, s)),
  hind: { at: [-0.62, 1.03], z: 0.13, len: [0.32, 0.37, 0.31, 0.13], r: [[0.12, 0.215], [0.083, 0.125], [0.041, 0.06], [0.03, 0.036], [0.038, 0.045], [0.046, 0.056]], low: tone(ZB.pale, 0.94), hoof: hex("#262120") },
  fore: { at: [0.4, 0.905], z: 0.12, len: [0.25, 0.35, 0.24, 0.12], r: [[0.1, 0.175], [0.074, 0.105], [0.041, 0.047], [0.03, 0.034], [0.037, 0.043], [0.046, 0.054]], low: tone(ZB.pale, 0.94), hoof: hex("#262120") },
  neck: { at: [0.46, 1.2], long: 0.58, lie: 34, r: [[-0.14, 0, 0.1, 0.12, 0.18], [0.2, 0, 0.108, 0.165, 0.185], [0.5, 0, 0.086, 0.14, 0.145], [0.8, 0, 0.068, 0.112, 0.112], [1, 0, 0.06, 0.1, 0.092]] },
  head: [
    [-0.08, 0, 0.045, 0.07, 0.07],
    [0, 0, 0.077, 0.1, 0.112, mix(ZB.pale, ZB.dark, 0.42)],
    [0.11, 0, 0.088, 0.085, 0.135, mix(ZB.pale, ZB.dark, 0.48)],
    [0.24, 0, 0.068, 0.07, 0.095, mix(ZB.pale, ZB.dark, 0.6)],
    [0.36, 0, 0.054, 0.06, 0.068, mix(ZB.pale, ZB.dark, 0.75)],
    [0.45, 0, 0.055, 0.052, 0.06, ZB.dark],
    [0.49, 0, 0.03, 0.026, 0.03, ZB.dark],
  ],
  carry: { walk: [36, -40], run: [28, -28], look: [54, -34], graze: -72, stoop: 3.5 },
  walk: { stride: 1.2, lift: 0.1, seconds: 1.3 },
  run: { stride: 3.5, lift: 0.32, seconds: 0.5, rock: 5.5, rise: 0.08, bow: 7 },
  more(k) {
    ears(k, -0.03, 0.085, 0.045, 0.16, 0.034, mix(ZB.pale, ZB.dark, 0.35), -0.32);
    // the mane stands up, barred as the neck is
    const n = [8, 18, 44][k.detail];
    each(n, (t) => {
      const s = lerp(0.02, 1.06, t);
      k.lock(k.N(s, lerp(0.12, 0.08, s), 0.012 * (k.R() - 0.5)), sub(k.N(s - 0.16, 0.4), k.N(s, 0)), 0.12 + 0.02 * k.R(), [0.05, 0.034, 0.024][k.detail], bars(s * 20 + 1, tone(ZB.pale, 0.95)), 0.02);
    });
    tail(k, -0.85, 1.24, 0.62, 0.02, tone(ZB.pale, 0.9), ZB.dark, 0.5, 0.2);
  },
};

export interface Beast {
  /** Metres it goes in one round of its walk and its run, and the seconds that takes at its own pace. */
  walk: { stride: number; seconds: number };
  run: { stride: number; seconds: number };
  /** Its nose, its rump, the height of its middle, and where its head begins (m), standing. */
  front: number;
  rear: number;
  middle: number;
  head: number;
  pose(clip: ClipName, u: number, detail: number): Posed;
}
const BUILDS: Record<string, Build> = { bison: BISON, pronghorn: PRONGHORN, gazelle: GAZELLE, wildebeest: WILDEBEEST, zebra: ZEBRA };
export const BEASTS: Record<string, Beast> = Object.fromEntries(
  Object.entries(BUILDS).map(([name, b]) => {
    const F = frame(b, poseAt(b, "walk", 0)),
      nose = F.H(b.head[b.head.length - 1][0], 0);
    return [name, { walk: b.walk, run: b.run, front: nose[0], rear: b.trunk[0][0], middle: (b.trunk[3][1] + b.trunk[4][1]) / 2, head: F.H(0, 0)[0], pose: (clip: ClipName, u: number, detail: number) => build(b, poseAt(b, clip, u), detail) }];
  }),
);
