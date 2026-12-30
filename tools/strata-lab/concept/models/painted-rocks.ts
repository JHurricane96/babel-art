// Rocks made to be painted. A painted rock is its planes: a light top, a side in the light, a side out of it, and the
// dark where it is split. So each is built of solid blocks, cut flat, that lie as their stone breaks: granite in
// joint blocks worn round, sandstone and limestone in beds, basalt in columns, shale in plates that lean. Nothing is a
// lump: every step and gap is one its stone would have.
//
//   ROCKS["outcrop-granite"](seed, { detail })    roles and stones by Vista's names (ROCK_KINDS, LITHOLOGIES)
//
// One plan from the seed, drawn three ways: near with worn edges and its own rubble, middle, and far with only its
// biggest blocks.
import { Mesh, UP, add, along, clamp, cross, dot, hex, len, lerp, mix, mul, norm, rng, smooth, sub, tone, type V3 } from "./mesh";
import type { MeshData, Model } from "./types";
import { TAU, azel, ball, type Rand } from "./painted";

export const ROCK_ROLES = { stone: 0.4, boulder: 1.3, slab: 0.55, rubble: 0.65, erratic: 2.4, outcrop: 3.6 } as const;
export type Role = keyof typeof ROCK_ROLES;
/** The most triangles, far, middle and near: more for the roles that are many blocks. */
export const rockBudget = (role: string, detail: number) => [40, 180, 1300][detail] * (role === "outcrop" ? 3 : role === "rubble" ? (detail ? 2 : 4) : role === "erratic" ? 2 : 1);

/** Everything on the near side of it: n . p <= d. */
export type Plane = [V3, number];
export interface Block {
  planes: Plane[];
  /** A point inside, and about how far it reaches from there. */
  c: V3;
  r: number;
  /** How far its edges are worn back (m). */
  worn: number;
  /** Which of the stone's colours it leans to, 0 to 1. */
  tint: number;
  /** Corners that have come away: left out when triangles run short. */
  chips?: Plane[];
  /** What it is a part of: from afar, one shape. */
  mass?: number;
  /** Which way its layers lie, and how thick they are (m): near by they show on its broken sides. */
  grain?: [V3, number];
  /** Lies about the foot: near by only. */
  loose?: boolean;
  /** A thin plate against a thicker one: from far off, not drawn. */
  thin?: boolean;
}
export interface Face {
  n: V3;
  p: V3[];
  edge: boolean;
}

/** What is left of a big cube once every plane has cut it. */
function hull(b: Block, planes: Plane[], sharp: number): Face[] {
  const S = b.r * 6,
    q = (x: number, y: number, z: number): V3 => [b.c[0] + x * S, b.c[1] + y * S, b.c[2] + z * S];
  let faces: Face[] = [0, 1, 2].flatMap((e) =>
    [-1, 1].map((s) => {
      const n: V3 = [0, 0, 0];
      n[e] = s;
      return { n, edge: false, p: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const o: V3 = [0, 0, 0]; o[e] = s; o[(e + 1) % 3] = u; o[(e + 2) % 3] = v; return q(...o); }) };
    }),
  );
  planes.forEach(([n, d], i) => {
    const cut: V3[] = [],
      next: Face[] = [];
    for (const f of faces) {
      const o: V3[] = [];
      f.p.forEach((a, k) => {
        const e = f.p[(k + 1) % f.p.length],
          da = dot(n, a) - d,
          de = dot(n, e) - d;
        if (da <= 0) o.push(a);
        if (da * de < 0) {
          const x = mix(a, e, da / (da - de));
          o.push(x), cut.push(x);
        }
      });
      if (o.length > 2) next.push({ ...f, p: o });
    }
    if (cut.length > 2) {
      const m = mul(cut.reduce(add), 1 / cut.length),
        u = norm(cross(n, Math.abs(n[1]) < 0.9 ? UP : [1, 0, 0])),
        v = cross(n, u),
        ring = cut.map((p) => ({ p, a: Math.atan2(dot(sub(p, m), v), dot(sub(p, m), u)) })).sort((x, y) => x.a - y.a),
        p = ring.filter((x, k) => len(sub(x.p, ring[(k + 1) % ring.length].p)) > 1e-4 * b.r).map((x) => x.p);
      if (p.length > 2) next.push({ n, p, edge: i >= sharp });
    }
    faces = next;
  });
  return faces;
}
/** How a block may be drawn, the finest first: worn and its faces broken up, worn, as it broke, without its chips. */
const PLAINEST = 3;
/** Its planes, and then one along every edge, to wear it back. */
export function shape(b: Block, level: number): Face[] {
  const planes = level < PLAINEST ? [...b.planes, ...(b.chips ?? [])] : b.planes,
    faces = hull(b, planes, planes.length);
  if (level > 1 || b.worn <= 0) return faces;
  const key = (p: V3) => p.map((x) => Math.round((x / b.r) * 500)).join(),
    seen = new Map<string, V3>(),
    more: Plane[] = [];
  for (const f of faces)
    f.p.forEach((a, k) => {
      const e = f.p[(k + 1) % f.p.length],
        id = [key(a), key(e)].sort().join("|"),
        o = seen.get(id);
      if (!o) return void seen.set(id, f.n);
      const L = len(sub(a, e));
      if (dot(o, f.n) > 0.85 || L < b.r * 0.12) return;
      const n = norm(add(o, f.n)),
        j = Math.abs(Math.sin(a[0] * 91 + e[1] * 57 + a[2] * 33));
      more.push([n, dot(n, mix(a, e, 0.5)) - b.worn * (0.5 + 1.1 * j) * Math.min(1, L / b.r)]);
    });
  return hull(b, [...planes, ...more], planes.length);
}
/** One shape round several blocks, of about `most` triangles: a box, then whichever of their own faces takes the most off it. */
function wrap(blocks: Block[], floor: Plane, most: number): { b: Block; faces: Face[] } {
  const main = blocks.reduce((a, b) => (!!a.thin !== !!b.thin ? (a.thin ? b : a) : b.r > a.r ? b : a));
  if (blocks.filter((b) => !b.thin).length <= 1 && main.worn < 0.05 * main.r) {
    // a plate or a plain block is cheap as it is
    // (of a thick one and a thin against it, the thick; with those of its broken corners there is room for, the ones that take most away)
    const chips = main.chips ?? [],
      size = (fs: Face[]) => fs.reduce((q, f) => q + len(f.p.slice(1, -1).reduce((v, x, i) => add(v, cross(sub(x, f.p[0]), sub(f.p[i + 2], f.p[0]))), [0, 0, 0] as V3)), 0),
      tries = Array.from({ length: 1 << Math.min(3, chips.length) }, (_, on) => {
        const kept = chips.filter((_, i) => on & (1 << i)),
          // (a little smaller for each corner that is not shown gone)
          k = 1 - 0.045 * (chips.length - kept.length),
          b: Block = { ...main, planes: [...main.planes.map(([n, d]): Plane => [n, lerp(dot(n, main.c), d, k)]), floor, ...kept], chips: undefined },
          faces = shape(b, PLAINEST);
        return { b, faces, seen: faces.filter(shows) };
      }).filter((t) => t.seen.length && cost(t.seen, 2) <= most);
    if (tries.length) return tries.reduce((p, q) => (size(q.seen) < size(p.seen) ? q : p));
  }
  const pts = blocks.flatMap((b) => shape({ ...b, planes: [...b.planes, floor] }, 1).flatMap((f) => f.p)),
    c = mul(pts.reduce(add, [0, 0, 0]), 1 / pts.length),
    r = Math.max(...pts.map((p) => len(sub(p, c)))),
    reach = (n: V3): Plane => [n, Math.max(...pts.map((p) => dot(n, p))) - 0.045 * r],
    side = main.planes.map(([n]) => n).filter((n) => Math.abs(n[1]) < 0.9),
    x = norm([side[0][0], 0, side[0][2]]),
    z = cross(UP, x),
    ways = [...main.planes.map(([n]) => n), ...Array.from({ length: 24 }, (_, i) => azel((i / 12) * TAU, i < 12 ? 0.05 : 0.8))].filter((n) => n[1] > -0.3).map(reach),
    b: Block = { planes: [floor, ...[UP, x, z, mul(x, -1), mul(z, -1)].map(reach)], c, r, worn: 0, tint: blocks.reduce((s, q) => s + q.tint, 0) / blocks.length };
  let faces = hull(b, b.planes, 99);
  for (let k = 0; k < 14; k++) {
    const p = faces.flatMap((f) => f.p),
      over = ways.map(([n, d]) => Math.max(...p.map((q) => dot(n, q))) - d),
      i = over.indexOf(Math.max(...over));
    if (over[i] < 0.03 * r) break;
    const next = hull(b, [...b.planes, ways[i]], 99);
    if (cost(next.filter(shows), 2) > most) break;
    b.planes.push(ways[i]), (faces = next);
  }
  return { b, faces };
}
/** Not its underside, and not under the ground. */
const shows = (f: Face) => f.n[1] > -0.75 && Math.max(...f.p.map((p) => p[1])) > 0;
/** What a broken face is made of: the layers it breaks along (or any three ways, where it has none), and across them. */
export type Cuts = [n: V3, step: number, odd: number][];
/** A polygon parted by unevenly spaced planes: each piece, and which layer it is of. The planes are the same all round the rock. */
function parted(p0: V3[], [n, step, odd]: Cuts[0]): { p: V3[]; k: number }[] {
  const at = p0.map((p) => dot(n, p)),
    hi = Math.max(...at),
    edge = (k: number) => (k + 0.36 * Math.sin(k * 5.1 + odd)) * step,
    out: { p: V3[]; k: number }[] = [];
  let p = p0;
  for (let k = Math.floor(Math.min(...at) / step) - 1; edge(k) < hi && p.length > 2; k++) {
    const d = edge(k + 1),
      low: V3[] = [],
      up: V3[] = [];
    p.forEach((a, i) => {
      const e = p[(i + 1) % p.length],
        da = dot(n, a) - d,
        de = dot(n, e) - d;
      (da <= 0 ? low : up).push(a);
      if (da * de < 0) {
        const x = mix(a, e, da / (da - de));
        low.push(x), up.push(x);
      }
    });
    if (low.length > 2) out.push({ p: low, k });
    p = up;
  }
  return out;
}
export const cells = (f: Face, cuts: Cuts) => parted(f.p, cuts[0]).flatMap((x) => parted(x.p, cuts[1]).flatMap((y) => parted(y.p, cuts[2]).map((z) => ({ p: z.p, k: x.k, j: y.k * 7 + z.k }))));
/** How many triangles they come to: at level 0 every face is broken up. */
const cost = (faces: Face[], level: number, cuts?: Cuts) => faces.reduce((s, f) => s + (level === 0 && cuts ? cells(f, cuts).reduce((q, x) => q + x.p.length - 2, 0) : f.p.length - 2), 0);

// ------------------------------------------------------------ how each stone breaks

interface Stone {
  /** Its colour, what it weathers to, and what grows on its top. */
  base: string;
  warm: string;
  grows: string;
  /** How far the beds differ, and how much grows. */
  bands: number;
  lichen: number;
  /** How far its faces are broken in and out (a share of its height). */
  rough: number;
  build: (R: Rand, h: number, role: Role) => Block[];
}
const r_ = (R: Rand, a: number, b: number) => a + (b - a) * R();
/** A frame: along the strike, up through the beds, and across. */
export type Frame = [V3, V3, V3];
export const frame = (yaw: number, dip: number, way: number): Frame => {
  const up = norm(add(mul(UP, Math.cos(dip)), mul(azel(way, 0), Math.sin(dip)))),
    x = norm(sub(azel(yaw, 0), mul(up, dot(azel(yaw, 0), up))));
  return [x, up, cross(x, up)];
};
/** A joint block: six sides, a little out of true, and corners broken off. */
export function block(R: Rand, c: V3, half: V3, f: Frame, o: { skew?: number; corners?: number; bite?: number; worn?: number; tint?: number; mass?: number } = {}): Block {
  const planes: Plane[] = [],
    skew = o.skew ?? 0.12,
    reach = (n: V3) => Math.abs(dot(n, f[0])) * half[0] + Math.abs(dot(n, f[1])) * half[1] + Math.abs(dot(n, f[2])) * half[2];
  for (let e = 0; e < 3; e++)
    for (const s of [-1, 1]) {
      const n = norm(add(mul(f[e], s), mul(ball(R), e === 1 && s < 0 ? skew * 0.3 : skew)));
      planes.push([n, dot(n, c) + half[e] * r_(R, 0.9, 1.05)]);
    }
  for (let i = 0; i < (o.corners ?? 4); i++) {
    // upper corners weather first
    const n = norm(add(add(mul(f[0], R() < 0.5 ? -1 : 1), mul(f[2], (R() < 0.5 ? -1 : 1) * r_(R, 0.3, 1.2))), mul(f[1], r_(R, -0.1, 1.2))));
    planes.push([n, dot(n, c) + reach(n) * r_(R, (o.bite ?? 0.74) - 0.08, (o.bite ?? 0.74) + 0.08)]);
  }
  return { planes, c, r: Math.max(...half), worn: (o.worn ?? 0.1) * Math.min(...half), tint: o.tint ?? R(), mass: o.mass };
}
/**
 * One mass of bedded stone, from its lowest bed: a cliff on one side, flush but for the soft beds, which the weather has
 * taken back a little, and steps on the other. `joints`: into how many blocks a bed breaks along its length, at most.
 */
function beds(R: Rand, foot: V3, wide: number, long: number, tall: number, f: Frame, o: { thick: [number, number]; back: number; steps?: number; joints?: number; sides?: number; worn?: number; mass?: number; grain?: number }): Block[] {
  const n = o.sides ?? 6,
    a0 = R() * TAU,
    cliff = R() * TAU,
    sides = Array.from({ length: n }, (_, k) => {
      const a = a0 + ((k + r_(R, -0.24, 0.24)) / n) * TAU;
      return { n: norm(add(add(mul(f[0], Math.cos(a) / long), mul(f[2], Math.sin(a) / wide)), mul(f[1], r_(R, 0, 0.06) / wide))), d: r_(R, 0.8, 1.06), step: (0.5 - 0.5 * Math.cos(a - cliff)) ** 1.5 };
    }),
    out: Block[] = [];
  for (let y = -0.3 * tall, k = 0; y < tall * 0.97 && k < 24; k++) {
    let t = r_(R, ...o.thick) * tall * (k % 2 ? 0.55 : 1.15);
    if (tall - y - t < 0.12 * tall) t = tall - y;
    const soft = k % 2 === 1,
      up = clamp(y / tall),
      c = along(foot, f[1], y + t / 2),
      planes: Plane[] = [
        [f[1], dot(f[1], c) + t / 2],
        [mul(f[1], -1), -dot(f[1], c) + t / 2 + 0.03 * tall],
        ...sides.map(({ n: w0, d, step }): Plane => {
          const w = norm(add(w0, mul(ball(R), 0.11))),
            reach = Math.hypot(dot(w, f[0]) * long, dot(w, f[2]) * wide),
            broken = r_(R, 0.9, 1.04) - (soft ? o.back : 0) - (step > 0.4 ? r_(R, 0, 0.12) : 0);
          return [w, dot(w, foot) + reach * d * (1 - (o.steps ?? 0.45) * step * up) * broken + dot(w, sub(c, foot))];
        }),
      ],
      tint = soft ? r_(R, 0.55, 1) : r_(R, 0, 0.5),
      worn = (o.worn ?? 0.1) * t * (soft ? 1.5 : 1),
      cuts = soft ? 0 : Math.floor(R() * (o.joints ?? 1));
    // the joints, upright and not in line from bed to bed
    let from = -1.1;
    for (let j = 0; j <= cuts; j++) {
      const to = j === cuts ? 1.1 : lerp(from, 1.1, 1 / (cuts + 1 - j)) + r_(R, -0.2, 0.2),
        gap = 0.012 * tall,
        w = norm(add(f[0], mul(f[2], r_(R, -0.12, 0.12)))),
        at = dot(w, c),
        mid = along(c, f[0], ((from + to) / 2) * long),
        // where a corner has come away
        chips = Array.from({ length: soft ? 0 : 2 + Math.floor(R() * 2) }, (): Plane => {
          const e = norm(add(add(mul(f[0], (R() < 0.5 ? -1 : 1) * r_(R, 0.3, 1)), mul(f[2], (R() < 0.5 ? -1 : 1) * r_(R, 0.3, 1))), mul(f[1], r_(R, 0, 0.9)))),
            reach = Math.abs(dot(e, f[0])) * ((to - from) / 2) * long + Math.abs(dot(e, f[2])) * wide + Math.abs(dot(e, f[1])) * (t / 2);
          return [e, dot(e, mid) + reach * r_(R, 0.68, 0.88)];
        });
      out.push({ chips, mass: o.mass ?? 0, grain: [f[1], o.grain ?? 0.055 * tall], planes: [...planes, [w, at + to * long - (j === cuts ? 0 : gap)], [mul(w, -1), -at - from * long - (j ? gap : 0)]], c: mid, r: Math.max(wide, long) / (cuts ? 1.4 : 1), worn, tint: clamp(tint + r_(R, -0.12, 0.12)) });
      from = to;
    }
    y += t;
  }
  return out;
}
/** A loose piece of bedded stone: one broken block, its beds only lines on it; and now and then the end of it, split off. */
function piece(R: Rand, h: number, half: V3, f: Frame, sunk: number, split: number): Block[] {
  const o = { corners: 8, bite: 0.8, skew: 0.17, worn: 0.17 },
    lined = (b: Block, i: number): Block => ({ ...b, grain: [f[1], 0.13 * h], mass: i }),
    c: V3 = [0, sunk, 0];
  if (R() > split) return [lined(block(R, c, half, f, o), 0)];
  const k = r_(R, 0.6, 0.74),
    gap = 0.05 * h,
    small: V3 = [half[0] * (1 - k), half[1] * r_(R, 0.7, 0.9), half[2] * r_(R, 0.7, 0.92)];
  return [
    lined(block(R, along(c, f[0], -half[0] * (1 - k) - gap), [half[0] * k, half[1], half[2]], f, o), 0),
    lined(block(R, along([0, sunk - 0.12 * h, 0], f[0], half[0] * k + gap), small, frame(R() * 0.5 + Math.atan2(f[0][2], f[0][0]), r_(R, 0.12, 0.3), R() * TAU), o), 1),
  ];
}
/** A column of `n` sides, its top broken off at a slant. */
function column(R: Rand, foot: V3, r: number, L: number, dir: V3, turn: number, n = 6): Block {
  const u = norm(cross(dir, Math.abs(dir[1]) < 0.9 ? UP : [1, 0, 0])),
    v = cross(dir, u),
    c = along(foot, dir, L / 2),
    top = norm(add(dir, mul(ball(R), 0.22)));
  return {
    c,
    r: Math.max(L / 2, r),
    worn: r * 0.07,
    tint: R(),
    planes: [
      [top, dot(top, along(foot, dir, L))],
      [mul(dir, -1), -dot(dir, foot)],
      ...Array.from({ length: n }, (_, k): Plane => {
        const w = add(mul(u, Math.cos(turn + (k / n) * TAU)), mul(v, Math.sin(turn + (k / n) * TAU)));
        return [w, dot(w, c) + r * r_(R, 0.94, 1.02)];
      }),
    ],
  };
}
/** Pieces round a foot, in the place `put` gives each, big ones first. */
const heap = (R: Rand, n: number, h: number, put: (c: V3, s: number, i: number) => Block[]) =>
  Array.from({ length: n }, (_, i) => {
    const s = h * lerp(0.62, 0.26, i / n) * r_(R, 0.85, 1.15),
      a = i * 2.4 + R(),
      d = i ? h * r_(R, 0.55, 1.5) * Math.sqrt(i / n) * 1.25 : 0;
    return put([Math.cos(a) * d, s * 0.28, Math.sin(a) * d], s, i);
  }).flat();

const STONE: Record<string, Stone> = {
  granite: {
    base: "#7c828a",
    warm: "#7b756f",
    grows: "#7f8558",
    bands: 0.45,
    lichen: 0.6,
    rough: 0.02,
    build(R, h, role) {
      const yaw = R() * TAU,
        f = frame(yaw, r_(R, 0, 0.14), R() * TAU),
        round = { worn: 0.3, corners: 6, bite: 0.76 };
      if (role === "outcrop") {
        // a tor: joint blocks stacked where they weathered, the joints between them opened by frost
        const out: Block[] = [],
          n = 2 + Math.floor(R() * 2),
          tallest = Math.floor(R() * n);
        let x = -0.42 * h * n;
        for (let i = 0; i < n; i++) {
          const w = h * r_(R, 0.36, 0.52),
            deep = h * r_(R, 0.34, 0.5),
            tall = h * (i === tallest ? 1 : r_(R, 0.45, 0.8)),
            k = tall > 0.7 * h ? 3 : 2;
          x += w;
          let y = -0.25 * h;
          for (let j = 0; j < k; j++) {
            const t = ((tall + 0.25 * h) / k) * r_(R, 0.85, 1.15),
              s = 1 - 0.13 * j,
              at = along([0, y + t / 2, 0], f[0], x + (j ? r_(R, -0.12, 0.12) * w : 0), f[2], r_(R, -0.12, 0.12) * h);
            // (each sits a little into the one it lies on)
            out.push(block(R, at, [w * s * r_(R, 0.9, 1.05), t / 2 + 0.03 * h, deep * s * r_(R, 0.88, 1.05)], frame(yaw + r_(R, -0.12, 0.12), r_(R, 0, 0.08), R() * TAU), { ...round, mass: i }));
            y += t;
          }
          x += w + h * r_(R, 0.02, 0.05);
        }
        return out;
      }
      if (role === "rubble") return heap(R, 7, h, (c, s) => [block(R, c, [s * 0.75, s * 0.55, s * 0.6], frame(R() * TAU, r_(R, 0, 0.5), R() * TAU), { ...round, worn: 0.2 })]);
      if (role === "slab") return [block(R, [0, h * 0.35, 0], [h * r_(R, 1.5, 2.1), h * 0.55, h * r_(R, 1, 1.5)], f, { ...round, worn: 0.35 })];
      const w = h * r_(R, 0.62, 0.95),
        d = h * r_(R, 0.55, 0.8);
      if (role !== "stone" && R() < 0.4) {
        // split by frost, one half fallen a little away
        const gap = h * 0.05,
          k = r_(R, 0.42, 0.6);
        return [
          block(R, along([0, h * 0.32, 0], f[0], -w * (1 - k) - gap), [w * k, h * 0.7, d], f, round),
          block(R, along([0, h * 0.2, 0], f[0], w * k + gap), [w * (1 - k), h * 0.62, d * 0.92], frame(yaw, 0.24, yaw), round),
        ];
      }
      return [block(R, [0, h * 0.3, 0], [w, h * 0.72, d], frame(yaw, r_(R, 0, 0.3), R() * TAU), round)];
    },
  },
  sandstone: {
    base: "#8a8379",
    warm: "#7f6a5e",
    grows: "#8a8460",
    bands: 0.9,
    lichen: 0.4,
    rough: 0.022,
    build(R, h, role) {
      const yaw = R() * TAU,
        way = R() * TAU,
        o = { thick: [0.1, 0.26] as [number, number], back: 0.06, joints: 1, worn: 0.13 };
      if (role === "outcrop") {
        const f = frame(yaw, r_(R, 0.03, 0.16), way);
        return [
          ...beds(R, [0, 0, 0], h * r_(R, 0.8, 1), h * r_(R, 1.2, 1.7), h, f, { ...o, sides: 8, joints: 3.4 }),
          // what has come off its face
          ...beds(R, along([0, 0, 0], f[2], h * 1.2, f[0], h * r_(R, -0.5, 0.5)), h * 0.26, h * 0.36, h * 0.24, frame(yaw + 1, 0.35, way + 2), { ...o, thick: [0.4, 0.6], sides: 5, mass: 1 }),
        ];
      }
      if (role === "rubble") return heap(R, 7, h, (c, s) => [block(R, c, [s * 0.85, s * 0.48, s * 0.62], frame(R() * TAU, r_(R, 0.05, 0.6), R() * TAU), { worn: 0.16, corners: 4, bite: 0.8, skew: 0.18 })]);
      if (role === "slab") return piece(R, h, [h * r_(R, 1.7, 2.3), h * 0.6, h * r_(R, 1.1, 1.5)], frame(yaw, r_(R, 0.04, 0.2), way), h * 0.3, 0.35);
      if (role === "stone") return [block(R, [0, h * 0.22, 0], [h * r_(R, 0.7, 1.1), h * 0.6, h * r_(R, 0.5, 0.75)], frame(yaw, r_(R, 0, 0.3), way), { corners: 4, bite: 0.78, worn: 0.16 })];
      return piece(R, h, [h * r_(R, 0.75, 1.1), h * 0.74, h * r_(R, 0.6, 0.85)], frame(yaw, r_(R, 0.05, 0.4), way), h * 0.27, 0.3);
    },
  },
  limestone: {
    base: "#8f9597",
    warm: "#7f8484",
    grows: "#8c9068",
    bands: 0.5,
    lichen: 0.5,
    rough: 0.022,
    build(R, h, role) {
      const yaw = R() * TAU,
        way = R() * TAU,
        o = { thick: [0.17, 0.32] as [number, number], back: 0.035, joints: 1, worn: 0.16 };
      if (role === "outcrop") {
        // a step of pavement: tall blocks side by side, with the rain's gaps between them
        const f = frame(yaw, r_(R, 0, 0.1), way),
          out: Block[] = [];
        let x = -h * 1.3;
        for (let i = 0; i < 4; i++) {
          const w = h * r_(R, 0.24, 0.42);
          x += w;
          out.push(...beds(R, along([0, 0, 0], f[0], x, f[2], h * r_(R, -0.12, 0.12)), h * r_(R, 0.6, 0.8), w * 1.08, h * (i === 1 ? 1 : r_(R, 0.72, 0.95)), f, { ...o, sides: 5, steps: 0.25, mass: i }));
          x += w + h * 0.03;
        }
        return out;
      }
      if (role === "rubble") return heap(R, 7, h, (c, s) => [block(R, c, [s * 0.8, s * 0.42, s * 0.6], frame(R() * TAU, r_(R, 0, 0.6), R() * TAU), { worn: 0.14, corners: 3, bite: 0.82 })]);
      if (role === "slab") return piece(R, h, [h * r_(R, 1.6, 2.2), h * 0.6, h * r_(R, 1.1, 1.6)], frame(yaw, r_(R, 0, 0.14), way), h * 0.3, 0.35);
      if (role === "stone") return [block(R, [0, h * 0.22, 0], [h * r_(R, 0.7, 1.1), h * 0.6, h * r_(R, 0.5, 0.75)], frame(yaw, r_(R, 0, 0.3), way), { corners: 4, bite: 0.78, worn: 0.16 })];
      return piece(R, h, [h * r_(R, 0.7, 1), h * 0.74, h * r_(R, 0.6, 0.85)], frame(yaw, r_(R, 0, 0.3), way), h * 0.27, 0.3);
    },
  },
  basalt: {
    base: "#55545a",
    warm: "#65554b",
    grows: "#7d8060",
    bands: 0.4,
    lichen: 0.4,
    rough: 0.007,
    build(R, h, role) {
      const yaw = R() * TAU,
        lean = norm(add(UP, mul(azel(R() * TAU, 0), r_(R, 0.03, 0.22))));
      if (role === "outcrop" || role === "erratic") {
        // columns side by side, stepping down from the tallest
        const r = h * (role === "outcrop" ? 0.15 : 0.2),
          out: { b: Block; d: number }[] = [],
          fall = azel(yaw, 0),
          wide = role === "outcrop" ? 3 : 1;
        for (let i = -wide; i <= wide; i++)
          for (let j = -2; j <= 2; j++) {
            const p: V3 = [(i + (j & 1) * 0.5) * r * 2.02, 0, j * r * 1.75],
              d = Math.hypot(p[0] / (wide + 0.4), p[2] / 1.9) / r / 2;
            if (d > 1 - 0.25 * R()) continue;
            const L = h * clamp(1 - 0.24 * Math.floor(2.2 * d + 1.1 * (dot(p, fall) / (h * 0.6)) + 0.9 * R()), 0.14, 1);
            out.push({ b: { ...column(R, along(p, lean, -0.3 * h), r, L + 0.3 * h, lean, Math.PI / 6), mass: Math.round((i + wide) / (wide > 1 ? 1.7 : 1)) * 2 + (L > 0.6 * h ? 1 : 0) }, d });
          }
        return out.sort((a, b) => a.d - b.d).map((x) => x.b);
      }
      if (role === "rubble")
        // lengths of column, lying as they fell
        return heap(R, 7, h, (c, s) => {
          const a = R() * TAU,
            dir = norm([Math.cos(a), r_(R, -0.1, 0.35), Math.sin(a)]);
          return [column(R, along([c[0], s * 0.3, c[2]], dir, -s * 0.8), s * 0.46, s * 1.6, dir, R() * TAU, 5 + Math.floor(R() * 2))];
        });
      if (role === "slab") return [block(R, [0, h * 0.3, 0], [h * r_(R, 1.3, 1.8), h * 0.6, h * r_(R, 1, 1.3)], frame(yaw, r_(R, 0, 0.16), R() * TAU), { corners: 5, bite: 0.8, worn: 0.08 })];
      return [block(R, [0, h * 0.3, 0], [h * r_(R, 0.6, 0.85), h * 0.72, h * r_(R, 0.55, 0.75)], frame(yaw, r_(R, 0.05, 0.4), R() * TAU), { corners: 9, bite: 0.7, worn: 0.07, skew: 0.24 })];
    },
  },
  shale: {
    base: "#5d646e",
    warm: "#686662",
    grows: "#80805e",
    bands: 0.8,
    lichen: 0.25,
    rough: 0.01,
    build(R, h, role) {
      const yaw = R() * TAU,
        plates = (n: number, foot: V3, tall: number, long: number, dip: number, way: number): Block[] => {
          // plates on edge, each broken off where it broke
          const f = frame(way + Math.PI / 2, dip, way);
          let x = 0;
          const total = n * 0.15 * tall;
          return Array.from({ length: n }, (_, i) => {
            const t = tall * (i % 3 === 1 ? r_(R, 0.05, 0.09) : r_(R, 0.12, 0.27)),
              mid = 1 - Math.abs((2 * (i + 0.5)) / n - 1) ** 1.6,
              up = tall * (0.4 + 0.65 * mid) * (i % 3 === 1 ? r_(R, 0.6, 0.85) : r_(R, 0.8, 1.06)),
              L = long * (0.6 + 0.4 * mid) * r_(R, 0.86, 1.08),
              c = along(add(foot, along([0, 0, 0], f[0], long * r_(R, -0.12, 0.12))), f[1], x + t / 2 - total / 2),
              across = f[2][1] > 0 ? f[2] : mul(f[2], -1),
              snap = norm(add(across, mul(f[0], r_(R, -0.55, 0.55)))),
              snap2 = norm(add(across, mul(f[0], r_(R, -1.4, 1.4)))),
              // no face of it quite true, and its corners gone
              off = (n: V3) => norm(add(n, mul(ball(R), 0.13))),
              [n1, n2, n3, n4] = [f[1], mul(f[1], -1), f[0], mul(f[0], -1)].map(off),
              chips = Array.from({ length: 3 }, (_, k): Plane => {
                const e = norm(add(add(mul(f[0], k % 2 ? 1 : -1), mul(across, r_(R, 0.4, 1.5))), mul(f[1], r_(R, -1.2, 1.2))));
                return [e, dot(e, c) + (Math.abs(dot(e, f[0])) * L + Math.abs(dot(e, across)) * up + Math.abs(dot(e, f[1])) * t * 0.5) * r_(R, 0.66, 0.9)];
              });
            x += t;
            return {
              c: along(c, across, up * 0.2),
              r: Math.max(L, up),
              worn: t * 0.16,
              tint: R(),
              chips,
              grain: [f[1], 0.075 * tall],
              // (each thin one goes with the thick one after it)
              mass: Math.floor((i * 2 + 1) / 3),
              thin: i % 3 === 1,
              planes: [
                [n1, dot(n1, c) + t * 0.6],
                [n2, dot(n2, c) + t * 0.6],
                [n3, dot(n3, c) + L],
                [n4, dot(n4, c) + L],
                [snap, dot(snap, c) + up],
                [snap2, dot(snap2, c) + up * 1.12],
                [mul(across, -1), -dot(across, c) + tall],
              ],
            };
          });
        };
      if (role === "outcrop") return plates(11, [0, 0, 0], h, h * 0.8, r_(R, 0.75, 1.15), yaw);
      if (role === "erratic") return plates(7, [0, 0, 0], h, h * 0.62, r_(R, 0.6, 1.1), yaw);
      if (role === "boulder") return plates(6, [0, 0, 0], h, h * 0.75, r_(R, 0.45, 1), yaw);
      const flake = (c: V3, s: number, dip: number) => block(R, c, [s, s * 0.17, s * r_(R, 0.6, 0.85)], frame(R() * TAU, dip, R() * TAU), { corners: 3, bite: 0.8, worn: 0.1, skew: 0.05 });
      if (role === "rubble") return heap(R, 9, h, (c, s) => [flake([c[0], s * 0.2, c[2]], s * 1.15, r_(R, 0.05, 0.75))]);
      if (role === "slab") return [flake([0, h * 0.15, 0], h * 2, 0.06), flake([h * 0.3, h * 0.55, h * 0.1], h * 1.5, 0.12)];
      return [flake([0, h * 0.2, 0], h * 1.1, 0.25), flake([h * 0.12, h * 0.42, 0], h * 0.85, 0.4)];
    },
  },
};

// ------------------------------------------------------------ drawing one

/** Without the blocks that neither reach the ground nor lie against one that does. */
function resting(plan: Block[], h: number): Block[] {
  const at = plan.map((b) => shape(b, 2).flatMap((f) => [...f.p, mul(f.p.reduce(add), 1 / f.p.length)])),
    held = at.map((p) => p.length > 0 && Math.min(...p.map((q) => q[1])) < 0),
    by = (p: V3, b: Block) => b.planes.every(([n, d]) => dot(n, p) < d + 0.012 * h);
  for (let go = true; go; ) {
    go = false;
    for (let i = 0; i < plan.length; i++)
      if (!held[i] && plan.some((o, j) => held[j] && (at[i].some((p) => by(p, o)) || at[j].some((p) => by(p, plan[i]))))) held[i] = go = true;
  }
  return plan.filter((_, i) => held[i]);
}
/** What it is made of, and how tall it stands (m). */
function rockPlan(role: Role, stone: string, seed: number, tall?: number) {
  const R = rng(seed * 7919 + role.length * 131 + stone.length * 17 + 5),
    h = tall ?? ROCK_ROLES[role] * r_(R, 0.75, 1.25);
  const plan = resting(STONE[stone].build(R, h, role), h).map((b, i) => ({ ...b, mass: b.mass ?? 100 + i })),
    all = plan.flatMap((b) => shape(b, 2).flatMap((f) => f.p)).filter((p) => p[1] > -0.02 * h),
    mid = (e: number) => (Math.min(...all.map((p) => p[e])) + Math.max(...all.map((p) => p[e]))) / 2,
    to: V3 = [-mid(0), 0, -mid(2)],
    move = ([n, d]: Plane): Plane => [n, d + dot(n, to)];
  // it stands in the middle of its place
  return { R, h, plan: plan.map((b): Block => ({ ...b, c: add(b.c, to), planes: b.planes.map(move), chips: b.chips?.map(move) })) };
}
/**
 * `h`: about how tall it stands (m). `tint`: its own colour, if the land has one for it ("#rrggbb"). `moss`: 0 to 1, how much of its top
 * is grown over. `earth`: what the ground has left on its foot.
 */
export const rockModel =
  (role: Role, stone: string): Model =>
  (seed, P) => {
    const S = STONE[stone],
      detail = Math.round(clamp(Number(P.detail ?? 1), 0, 2)),
      { R, h, plan } = rockPlan(role, stone, seed, P.h === undefined ? undefined : Number(P.h)),
      base = hex(String(P.tint ?? S.base)),
      warm = P.tint ? mix(base, hex(S.warm), 0.45) : hex(S.warm),
      grows = hex(S.grows),
      earth = hex(String(P.earth ?? "#5a4c38")),
      moss = Number(P.moss ?? S.lichen),
      wide = Math.max(...plan.map((b) => Math.hypot(b.c[0], b.c[2]) + b.r * 0.7)),
      ph = seed * 1.7,
      // how it breaks: along its beds, and across them; or three ways, where it has none
      grain = plan.find((b) => b.grain)?.grain,
      n0 = grain?.[0] ?? norm([0.3, 1, 0.2]),
      n1 = norm(cross(n0, azel(ph, 0.1))),
      n2 = cross(n0, n1),
      bit = grain ? 0.34 : 0.3,
      cuts: Cuts = [
        [n0, grain?.[1] ?? 0.27 * h, ph],
        [n1, bit * h, ph + 1],
        [n2, bit * h * 1.2, ph + 2],
      ],
      rough = h * S.rough,
      /** Where a place on it really is: broken in and out, the soft layers worn back. */
      worn = (p: V3): V3 => {
        const q = mul(p, 5.2 / h),
          w = (a: number, b: number, c: number) => Math.sin(q[0] * a + q[1] * b + ph) * Math.sin(q[2] * a - q[1] * c + ph * 1.7),
          t = dot(n0, p) / h,
          ledge = grain ? 0.8 * Math.sin(t * 31 + ph) + 0.6 * Math.sin(t * 53 + 1) : 0,
          out = norm([p[0], 0, p[2]]);
        return add(p, [rough * (w(1, 0.6, 0.9) + 0.6 * w(2.3, 1.7, 1.1) + ledge * out[0]), rough * 0.45 * w(1.4, 0.3, 0.8), rough * (w(0.9, 1.1, 0.5) + 0.6 * w(2.1, 0.8, 1.9) + ledge * out[2])]);
      },
      patch = (p: V3, k: number) => 0.5 + 0.5 * Math.sin((p[0] * 1.9 + p[1] * 1.1) * k + ph) * Math.sin((p[2] * 2.3 - p[1] * 1.7) * k + ph * 1.3 + p[0] * k * 0.6);
    // what has come off it, about its foot: near by only
    if (detail === 2 && role !== "stone" && role !== "rubble")
      for (let i = 0; i < 7; i++) {
        const a = ph + i * 2.4 + 0.6 * R(),
          s = h * r_(R, 0.05, 0.13),
          d = wide * r_(R, 0.7, 1);
        plan.push({ ...block(R, [Math.cos(a) * d, s * 0.25, Math.sin(a) * d], [s, s * (stone === "shale" ? 0.25 : 0.6), s * 0.75], frame(R() * TAU, r_(R, 0, 0.5), R() * TAU), { corners: 2, worn: 0, mass: 1000 + i }), loose: true });
      }
    const m = new Mesh("solid"),
      budget = rockBudget(role, detail),
      floor: Plane = [[0, -1, 0], 0.12 + 0.05 * h],
      inside = (p: V3, b: Block, by: number) => [...b.planes, ...(b.chips ?? [])].every(([n, d]) => dot(n, p) < d - by),
      size = (b: Block) => b.r ** 2 * (b.loose ? 0.01 : 1),
      masses = [...new Set(plan.map((b) => b.mass))].map((id) => plan.filter((b) => b.mass === id)).sort((a, b) => size(a[0]) * a.length - size(b[0]) * b.length),
      drawn = (group: Block[], level: number) => group.map((b) => ({ b, level, faces: shape({ ...b, planes: [...b.planes, floor] }, level).filter(shows) }));
    type Part = { b: Block; level: number; faces: Face[] };
    let parts: Part[][],
      spent = 0;
    const spend = () => (spent = parts.flat().reduce((s, p) => s + cost(p.faces, p.level, cuts), 0));
    if (detail === 0) {
      // from afar each mass is one shape, the biggest first
      const each = Math.max(12, budget / masses.length);
      parts = [];
      for (const g of [...masses].reverse()) {
        const { b, faces } = wrap(g, floor, each),
          seen = faces.filter(shows);
        if (spent + cost(seen, 2) <= budget) parts.push([{ b, level: 2, faces: seen }]);
        spend();
      }
    } else {
      // as fine as its triangles allow: the least of it is made plainer first, and nothing of it is left out
      const from = detail === 2 ? 0 : 1;
      parts = masses.map((g) => drawn(g, g[0].loose ? PLAINEST : from));
      spend();
      for (let level = from + 1; level <= PLAINEST + 1 && spent > budget; level++)
        for (let i = 0; i < masses.length && spent > budget; i++) {
          if (masses[i][0].loose) continue;
          const w = level > PLAINEST ? wrap(masses[i], floor, 40) : undefined;
          parts[i] = w ? [{ b: w.b, level: 2, faces: w.faces.filter(shows) }] : drawn(masses[i], level);
          spend();
        }
    }
    const shown = parts.flat().map((p) => p.b);
    for (const { b, level, faces } of parts.flat()) {
      const fine = level === 0,
        seen = faces.filter((f) => !shown.some((o) => o !== b && !o.loose && f.p.every((p) => inside(p, o, 0.0005 * h + (level < 2 ? 0.5 * o.worn + rough : 0)))));
      const own = mix(base, warm, S.bands * b.tint);
      for (const f of seen) {
        const mid = mul(f.p.reduce(add), 1 / f.p.length),
          // a joint: the side of it that looks into the next block, close by
          shut = shown.some((o) => o !== b && !o.loose && inside(along(mid, f.n, 0.07 * h), o, -0.02 * h)),
          flat = smooth(0.55, 0.9, f.n[1]),
          hue = 0.94 + 0.12 * patch(mid, 3.1),
          v = (p: V3, light = 1, stain = 0, n = f.n) => {
            const low = 1 - smooth(0, 0.28 * Math.min(1.6, h), p[1]);
            let c = mix(own, warm, 0.35 * patch(p, 1.3 / Math.max(0.5, h * 0.4)));
            if (stain) c = mix(c, warm, stain);
            c = mix(c, grows, moss * (0.35 * smooth(-0.1, 0.5, f.n[1]) + 0.65 * flat) * smooth(0.35, 0.75, patch(p, 2.2 / Math.max(0.4, h * 0.5))));
            c = mix(c, earth, 0.45 * low);
            return m.v(detail && !b.loose ? worn(p) : p, tone(c, light * hue * (f.edge ? 1.05 : 1) * (shut ? 0.8 : 1) * (1 - 0.18 * low)), n, 0, clamp((shut ? 0.55 : 0.95) - 0.4 * low));
          };
        if (fine) {
          for (const { p, k, j } of cells(f, cuts)) {
            // harder and softer layers; and each piece broken off at a slant of its own
            const t = 0.5 + 0.5 * Math.sin(k * 2.7 + ph) * Math.sin(k * 1.3 + 2),
              e = Math.abs(Math.sin(j * 12.9 + k * 7.7 + ph)),
              q = p.map(worn),
              turn = q.slice(1, -1).reduce((s, x, i) => add(s, cross(sub(x, q[0]), sub(q[i + 2], q[0]))), [0, 0, 0] as V3);
            if (len(turn) < 1e-9) continue;
            const flatOf = norm(turn),
              nn = norm(add(mul(flatOf, dot(flatOf, f.n) < 0 ? -1.2 : 1.2), f.n)),
              i = p.map((x) => v(x, (grain ? 0.93 + 0.1 * t : 1) * (0.95 + 0.1 * e), grain ? 0.6 * S.bands * (1 - t) : 0.25 * e, nn));
            for (let c = 1; c < i.length - 1; c++) m.tri(i[0], i[c], i[c + 1]);
          }
        } else {
          const i = f.p.map((p) => v(p));
          for (let k = 1; k < i.length - 1; k++) m.tri(i[0], i[k], i[k + 1]);
        }
      }
    }
    return m.done() as MeshData;
  };

/** `ROCKS["boulder-granite"]`: every role in every stone. */
export const ROCKS: Record<string, Model> = Object.fromEntries((Object.keys(ROCK_ROLES) as Role[]).flatMap((role) => Object.keys(STONE).map((stone) => [`${role}-${stone}`, rockModel(role, stone)])));
