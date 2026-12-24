// Cold countries, made to be painted: broken blocks of glacier ice, firs the wind has laid over, conifers under snow, and boulders
// grown over with lichen. The ice and the boulders are cut from solid blocks, as the rocks are (painted-rocks.ts).
import { Mesh, UP, add, along, clamp, cross, dot, hex, len, lerp, mix, mul, norm, rng, smooth, sub, tone, type V3 } from "./mesh";
import { TAU, azel, draw, plan, ramp, type Grow, type Grower, type Plan, type Style } from "./painted";
import { barky } from "./painted-forms";
import { GROWN } from "./painted-kinds";
import { colours, detailOf, h1, habitOf, mottle, r_, tall } from "./painted-kit";
import { block, cells, frame, shape, type Block, type Cuts, type Face } from "./painted-rocks";
import type { MeshData, Model } from "./types";

// ------------------------------------------------------------ blocks, and what lies on their faces

const middle = (ps: V3[]) => mul(ps.reduce(add), 1 / ps.length),
  within = (p: V3, b: Block, by: number) => b.planes.every(([n, d]) => dot(n, p) < d - by),
  area = (f: Face) => len(f.p.slice(1, -1).reduce((s, x, i) => add(s, cross(sub(x, f.p[0]), sub(f.p[i + 2], f.p[0]))), [0, 0, 0] as V3)) / 2;
/** What is left of a flat shape that lies on a face, inside the face's edges. */
function clipped(f: Face, ps: V3[]): V3[] {
  const c = middle(f.p);
  let out = ps;
  f.p.forEach((a, i) => {
    const b = f.p[(i + 1) % f.p.length];
    let n = norm(cross(sub(b, a), f.n));
    if (dot(n, sub(c, a)) > 0) n = mul(n, -1);
    const o: V3[] = [];
    out.forEach((p, k) => {
      const q = out[(k + 1) % out.length],
        dp = dot(n, sub(p, a)),
        dq = dot(n, sub(q, a));
      if (dp <= 0) o.push(p);
      if (dp * dq < 0) o.push(mix(p, q, dp / (dp - dq)));
    });
    out = o;
  });
  return out;
}
const fan = (m: Mesh, i: number[]) => {
  for (let k = 1; k + 1 < i.length; k++) m.tri(i[0], i[k], i[k + 1]);
};
interface Skin {
  /** The colour at a place on a face that looks to `n`. `shut`: it looks into another block close by. */
  at: (p: V3, n: V3, shut: boolean, k: number, b: Block) => V3;
  /** How big the pieces are that faces are broken into near by, and along what. */
  cuts: Cuts;
  /** Its edges are worn round, in the middle distance too. */
  round?: boolean;
  /** How far each piece is turned from its face. */
  turn: number;
  /** What lies on the faces besides. */
  on?: (f: Face, b: Block, shut: boolean) => void;
}
/** Blocks drawn at a level: near by their edges are worn and their faces in pieces; farther off they are as they broke. */
export function drawn(m: Mesh, blocks: Block[], detail: number, h: number, ph: number, S: Skin) {
  const floor: [V3, number] = [[0, -1, 0], 0.1 * h];
  // (far off, with its edges left sharp, a worn block would be bigger than it is near by)
  const back = S.round && !detail ? 0.08 : 0;
  for (const b of blocks) {
    for (const f of shape({ ...b, planes: [...b.planes.map(([n, d]): [V3, number] => [n, d - back * b.r * (Math.abs(n[1]) > 0.7 ? 0.4 : 1)]), floor] }, [2, S.round ? 1 : 2, 1][detail])) {
      if (f.n[1] < -0.8 || Math.max(...f.p.map((p) => p[1])) < 0) continue;
      const c = middle(f.p);
      if (blocks.some((o) => o !== b && f.p.every((p) => within(p, o, 0.001 * h)))) continue;
      const shut = blocks.some((o) => o !== b && within(along(c, f.n, 0.09 * h), o, -0.01 * h)),
        parts = detail === 2 && !f.edge ? cells(f, S.cuts).map((x) => ({ p: x.p, k: x.k * 31 + x.j })) : [{ p: f.p, k: 0 }];
      for (const { p, k } of parts) {
        const e = [h1(k * 1.3 + ph), h1(k * 2.9 + ph), h1(k * 4.7 + ph)],
          n = norm(add(f.n, mul([e[0] - 0.5, e[1] - 0.5, e[2] - 0.5], 2 * S.turn)));
        fan(m, p.map((x) => m.v(x, tone(S.at(x, f.n, shut, k, b), detail === 2 ? 0.965 + 0.07 * e[1] : 1), n, 0, (shut ? 0.45 : 0.95) - 0.25 * (1 - smooth(0, 0.2 * h, x[1])))));
      }
      S.on?.(f, b, shut);
    }
  }
}

// ------------------------------------------------------------ ice

/** Blocks of a broken glacier, by habit: middle, half sizes, turned, tipped by, tipped toward; all as shares of its height. */
const ICE: number[][][] = [
  [[-0.16, 0, 0.2, 0.52, 0.22, 0.2, 0.08, 3], [0.29, 0.06, 0.19, 0.37, 0.24, 0.05, 0.13, 0.2], [0.02, 0.34, 0.12, 0.13, 0.1, 0.8, 0.4, 1.5]], // a tower split from its neighbour
  [[-0.16, 0, 0.36, 0.48, 0.34, 0.25, 0.05, 1], [0.36, 0.03, 0.12, 0.44, 0.33, 0.22, 0.09, 0.2], [0.58, 0.05, 0.08, 0.3, 0.26, 0.3, 0.2, 0.2]], // a broad one, slices falling from its side
  [[-0.56, 0.02, 0.1, 0.3, 0.3, 0.1, 0.2, 3.1], [-0.3, 0, 0.1, 0.46, 0.36, 0, 0.1, 3.1], [-0.04, -0.03, 0.11, 0.51, 0.4, -0.05, 0.03, 0], [0.24, 0, 0.1, 0.42, 0.34, 0.06, 0.12, 0], [0.5, 0.04, 0.09, 0.27, 0.28, 0.1, 0.24, 0]], // fins, side by side
  [[-0.1, 0, 0.3, 0.46, 0.28, 0.5, 0.3, 0.8], [0.42, 0.2, 0.26, 0.22, 0.24, 1.1, 0.35, 0.4], [-0.5, 0.18, 0.22, 0.2, 0.26, 0.2, 0.45, 2.6], [0.2, -0.34, 0.22, 0.24, 0.18, 0.9, 0.5, 4.6], [0.05, 0.44, 0.14, 0.12, 0.13, 0.4, 0.3, 1.6]], // a tumble
  [[0, 0, 0.15, 0.54, 0.16, 0.4, 0.05, 2], [-0.24, 0.06, 0.12, 0.29, 0.15, 0.3, 0.16, 3], [0.2, -0.14, 0.13, 0.2, 0.12, 0.7, 0.24, 5.4]], // a needle
  [[-0.08, 0, 0.3, 0.32, 0.3, 0.1, 0.06, 3], [0.06, 0.02, 0.38, 0.23, 0.28, 0.2, 0.17, 0.1, 0.72], [-0.52, 0.1, 0.13, 0.17, 0.2, 0.6, 0.3, 3]], // one that hangs over
];
const serac: Model = (seed, P) => {
  const R = rng(seed * 613 + 17),
    detail = detailOf(P),
    h = tall(P, R, 3, 8),
    ph = R() * 9,
    blocks = ICE[habitOf(seed)].flatMap(([x, z, a, b, c, yaw, dip, way, y], i) => {
      const f = frame(yaw + r_(R, -0.12, 0.12), dip, way),
        at: V3 = mul([x * 1.08, y ?? b - 0.07, z], h),
        cut = (p: V3, q: V3, corners: number) => block(R, p, mul(q, h), f, { skew: 0.13, corners, bite: 0.84, worn: 0.14, tint: R() }),
        out = [cut(at, [a, b, c], i ? 5 : 7)];
      // its top has broken off at a slant
      const n = norm(along(UP, azel(r_(R, 0, TAU), 0), r_(R, 0.35, 0.75)));
      out[0].planes.push([n, dot(n, at) + (Math.abs(dot(n, f[0])) * a + Math.abs(dot(n, f[1])) * b + Math.abs(dot(n, f[2])) * c) * h * r_(R, 0.7, 0.84)]);
      // where a piece has come away from its side, the step it left
      if (b > 0.28 && y === undefined)
        for (const s of i ? [R() < 0.5 ? -1 : 1] : [-1, 1]) {
          const low = r_(R, 0.12, 0.34) * b * 2,
            across = R() < 0.5;
          out.push(cut(add(at, add(mul(f[across ? 0 : 2], s * h * (across ? a : c) * r_(R, 0.5, 0.75)), [0, -0.5 * low * h, 0])), across ? [a * 0.6, b - low / 2, c * r_(R, 0.6, 0.9)] : [a * r_(R, 0.6, 0.9), b - low / 2, c * 0.6], 4));
        }
      return out;
    }),
    m = new Mesh("solid"),
    // (bluer than ice is: the light on it is warm)
    ice = colours("#2a5480", "#4a7ba8", "#739fc4", "#9bbcd6", "#bdd2e3"),
    snow = hex("#e2e8ef"),
    blue = hex("#1f4f86"),
    layer = norm([0.12, 1, 0.08]);
  drawn(m, blocks, detail, h, ph, {
    cuts: [[layer, 0.075 * h, ph], [norm(cross(layer, azel(ph, 0))), 0.42 * h, ph + 1], [norm(cross(layer, azel(ph + 1.57, 0))), 0.5 * h, ph + 2]],
    turn: 0.05,
    at: (p, n, shut, _k, b) => {
      const y = p[1] / h,
        // the years it fell in, one over the other
        year = 0.5 * Math.sin((dot(layer, p) / h) * 27 + b.tint * 5) + 0.3 * Math.sin((dot(layer, p) / h) * 61 + ph),
        deep = 0.56 + 0.15 * year + 0.24 * smooth(0, 0.8, y) - (shut ? 0.55 : 0) + 0.3 * Math.min(0, n[1]) - 0.2 * (1 - smooth(0, 0.16, y)),
        c = ramp(ice, deep * mottle(p, 0.35 * h, ph));
      return mix(c, snow, 0.95 * smooth(0.45, 0.72, n[1] + 0.06 * Math.sin(p[0] * 3 + p[2] * 4)));
    },
    on: (f, b, shut) => {
      // cracks, blue inside: down its walls, wandering, forked near by
      const size = Math.sqrt(area(f));
      if (shut || f.edge || f.n[1] > 0.45 || size < 0.3 * h) return;
      const c = middle(f.p),
        up = norm(sub(UP, mul(f.n, f.n[1]))),
        u = cross(f.n, up),
        n = detail ? (size > 0.55 * h ? 3 : 2) : 1;
      for (let i = 0; i < n; i++) {
        const e = (k: number) => h1(i * 5.1 + k * 2.3 + b.tint * 91 + f.n[0] * 7),
          x0 = (e(1) - 0.5) * 0.62 * size,
          w = h * [0.03, 0.02, 0.017][detail] * (0.7 + 0.8 * e(2)) * (i ? 0.7 : 1),
          top = i % 2 ? 0.1 * size : 0.75 * size,
          foot = i % 2 ? -0.75 * size : -size * (0.05 + 0.4 * e(3)),
          steps = [2, 3, 6][detail],
          mid = (t: number) => x0 + 0.1 * size * (Math.sin(t * 5 + e(4) * 9) + 0.6 * Math.sin(t * 13 + e(5) * 9)),
          at = (t: number, s: number) => add(along(c, f.n, 0.004 * h * [3, 2, 1][detail]), add(mul(up, lerp(top, foot, t)), mul(u, mid(t) + s * w * (i % 2 ? 0.25 + t : 1.05 - t))));
        for (let k = 0; k < steps; k++) {
          const q = clipped(f, [at(k / steps, -1), at((k + 1) / steps, -1), at((k + 1) / steps, 1), at(k / steps, 1)].map((p) => sub(p, mul(f.n, dot(f.n, sub(p, f.p[0]))))));
          if (q.length > 2) fan(m, q.map((p) => m.v(along(p, f.n, 0.004 * h * [3, 2, 1][detail]), mix(blue, ice[1], 0.35 * e(6) + 0.2 * (p[1] / h)), f.n, 0, 0.6)));
        }
      }
    },
  });
  // what has drifted against its foot
  const n = [7, 12, 22][detail],
    rows = [2, 3, 5][detail],
    rim = (a: number, k: number) => Math.max(...blocks.map((b) => (b.c[1] > 0.6 * h ? 0 : Math.max(0, b.c[0] * Math.cos(a) + b.c[2] * Math.sin(a)) + Math.max(...[0, 1, 2].map(() => b.r)) * 0.62))) * k,
    V = Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU,
        t = j / rows,
        d = rim(a, lerp(0.55, 1.18, t)) * (1 + 0.08 * Math.sin(a * 3 + ph)),
        y = h * (0.13 + 0.07 * Math.sin(a * 2 + ph) + 0.03 * Math.sin(a * 5 + ph * 2)) * (1 - t) ** 1.5 - 0.035 * h * t;
      return m.v([Math.cos(a) * d, y, Math.sin(a) * d], tone(mix(snow, ice[3], 0.25 + 0.2 * Math.sin(a * 3 + t * 5 + ph)), 1), norm([Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35]), 0, 0.9);
    }));
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) m.quad(V[j][i], V[j][(i + 1) % n], V[j + 1][(i + 1) % n], V[j + 1][i]);
  return m.done();
};

// ------------------------------------------------------------ boulders under lichen

const lichenBoulder: Model = (seed, P) => {
  const R = rng(seed * 449 + 23),
    detail = detailOf(P),
    h = tall(P, R, 0.9, 2.4),
    ph = R() * 9,
    habit = habitOf(seed),
    one = (x: number, y: number, z: number, a: number, b: number, c: number, yaw: number, dip = 0.08, corners = 10) => block(R, mul([x, y, z], h), mul([a, b, c], h), frame(yaw, dip, R() * TAU), { skew: 0.22, corners, bite: 0.76, worn: 0.28, tint: R() }),
    blocks: Block[] = [
      () => [one(0, 0.42, 0, 0.7, 0.52, 0.55, 0.3)], // one
      () => [one(-0.36, 0.42, 0, 0.34, 0.52, 0.5, 0.1, 0.05), one(0.4, 0.38, 0.03, 0.36, 0.48, 0.5, 0.06, 0.07)], // frost has split it
      () => [one(-0.1, 0.42, 0, 0.55, 0.52, 0.5, 0.4), one(0.66, 0.2, 0.2, 0.34, 0.3, 0.36, 1)], // with a smaller by it
      () => [one(0, 0.36, 0, 1, 0.5, 0.75, 0.2, 0.03, 9)], // broad and flat
      () => [one(0, 0.58, 0, 0.66, 0.42, 0.52, 0.5, 0.1), one(-0.32, 0.05, 0.16, 0.2, 0.17, 0.2, 0.2), one(0.32, 0.05, 0.12, 0.19, 0.17, 0.2, 0.9), one(0.02, 0.05, -0.28, 0.2, 0.17, 0.18, 1.5)], // the ice set it down on three stones
      () => [one(0, 0.42, 0, 0.48, 0.52, 0.46, 0.7), one(0.62, 0.26, -0.18, 0.32, 0.34, 0.3, 0.2), one(-0.5, 0.16, 0.34, 0.26, 0.24, 0.28, 1.2)],
    ][habit](),
    m = new Mesh("solid"),
    stone = hex(String(P.tint ?? "#6c6e74")),
    dark = mix(stone, hex("#4a4a4c"), 0.7),
    pale = mix(stone, hex("#a6a49d"), 0.6),
    earth = hex(String(P.earth ?? "#4f4a3c")),
    grown = colours("#8d9488", "#80835e", "#979b99", "#87654a"),
    moss = hex("#56603a"),
    grain = norm([0.3, 1, 0.2]),
    // it grows in colonies, each of one kind: a wide one and smaller ones run together round it
    colonies = blocks.flatMap((b, i) =>
      Array.from({ length: b.r > 0.4 * h ? 5 : b.r > 0.25 * h ? 2 : 0 }, (_, j) => {
        const e = (k: number) => h1(i * 9.1 + j * 3.7 + k * 1.3 + ph),
          az = ph + j * 2.4 + 0.8 * e(1),
          el = lerp(0.05, 1.25, e(2)),
          wide = b.r * lerp(0.3, 0.52, e(3)) * (j ? 1 : 1.2),
          col = grown[j === 3 && e(4) < 0.75 ? 3 : Math.floor(e(5) * 3)];
        return Array.from({ length: [2, 5, 20][detail] }, (_, k) => {
          const q = (n: number) => h1(i * 5.3 + j * 11.7 + k * 2.9 + n * 1.7 + ph),
            dir = azel(az + (k ? (q(1) - 0.5) * (k < 5 ? 2.6 : 4.4) * (wide / b.r) : 0), el + (k ? (q(2) - 0.5) * (k < 5 ? 1.9 : 3.2) * (wide / b.r) : 0)),
            t = Math.min(...b.planes.map(([n, d]) => (dot(n, dir) > 0.05 ? (d - dot(n, b.c)) / dot(n, dir) : 1e9)));
          return { c: along(b.c, dir, t), r: wide * (k ? lerp(k < 5 ? 0.28 : 0.07, k < 5 ? 0.5 : 0.24, q(3)) : 0.62), col, of: b, id: j * 3 + k * 0.1 };
        });
      }).flat(),
    );
  drawn(m, blocks, detail, h, ph, {
    cuts: [[grain, 0.25 * h, ph], [norm(cross(grain, azel(ph, 0))), 0.27 * h, ph + 1], [norm(cross(grain, azel(ph + 1.57, 0))), 0.31 * h, ph + 2]],
    turn: 0.1,
    round: true,
    at: (p, n, shut, k) => {
      const low = 1 - smooth(0, 0.3 * h, p[1]);
      let c = ramp([dark, stone, pale], 0.5 + 0.12 * (h1(k * 1.7) - 0.5) + 0.12 * n[1] - (shut ? 0.35 : 0));
      c = mix(c, moss, 0.75 * low * smooth(0.3, 0.7, 0.5 + 0.5 * Math.sin(p[0] * 3.1 + p[2] * 2.3 + ph)));
      return mix(tone(c, mottle(p, 0.5 * h, ph)), earth, 0.4 * low);
    },
    on: (f, b, shut) => {
      if (shut) return;
      const u = norm(cross(f.n, Math.abs(f.n[1]) < 0.9 ? UP : [1, 0, 0])),
        v = cross(f.n, u),
        sides = [5, 7, 11][detail];
      for (const { c, r, col, of, id } of colonies) {
        if (of !== b) continue;
        // where the ball it fills comes through this face
        const d = dot(f.n, sub(c, f.p[0])),
          w = Math.sqrt(Math.max(0, r * r - d * d));
        if (w < 0.25 * r) continue;
        const o = along(c, f.n, -d),
          q = clipped(f, Array.from({ length: sides }, (_, k) => { const t = (k / sides) * TAU, x = w * (1 + 0.16 * Math.sin(t * 2 + id) + 0.12 * Math.sin(t * 3 + id * 2.3)); return add(o, add(mul(u, Math.cos(t) * x), mul(v, Math.sin(t) * x))); }));
        if (q.length > 2) fan(m, q.map((p) => m.v(along(p, f.n, h * [0.012, 0.007, 0.003][detail] * (1 + 0.06 * id)), mix(tone(col, mottle(p, 0.5 * h, ph)), earth, 0.35 * (1 - smooth(0, 0.3 * h, p[1]))), f.n, 0, 0.95)));
      }
    },
  });
  return m.done();
};

// ------------------------------------------------------------ snow on what grows

const SNOW = hex("#e2e8ef"),
  SHADE = hex("#a6bad2");
/** Any tree or bush under snow: what of it looks up is white. `k`: how much has fallen (0 to 1). */
export function snowed(parts: MeshData[], k = 1): MeshData[] {
  return parts.map((q) => {
    if (!q.normals || q.kind === "emissive") return q;
    const colors = q.colors.slice();
    for (let i = 0; i < colors.length; i += 3) {
      const [x, y, z] = [q.positions[i], q.positions[i + 1], q.positions[i + 2]],
        up = q.normals[i + 1] + 0.22 * Math.sin(x * 2.1 + y * 1.3) * Math.sin(z * 2.4 - y * 0.9),
        w = 0.96 * Math.min(1, k) * smooth(q.kind === "bark" ? 0.5 : 0.62 - 0.5 * k, q.kind === "bark" ? 0.9 : 1.02 - 0.45 * k, up),
        s = mix(SHADE, SNOW, smooth(0.35, 0.9, up));
      for (let e = 0; e < 3; e++) colors[i + e] = lerp(colors[i + e], s[e], w);
    }
    return { ...q, colors };
  });
}
/** Snow lying on its boughs: a pad on every mass of leaves, thick in the middle, hanging a little over its rim. */
function pads(p: Plan, detail: number): MeshData {
  // (from far off its boughs are one shape: `snowed` whitens that)
  const m = new Mesh("foliage"),
    tops = p.masses.filter((q) => q.shade > -1.5 && q.up[1] > 0.3).sort((a, b) => b.rx * b.rz - a.rx * a.rz),
    n = detail === 2 ? 9 : tops.length > 68 ? 4 : 5;
  for (const q of tops) {
    const side = norm(cross(q.up, q.out)),
      over = q.top * 0.5 + 0.05 * q.rx,
      e = (k: number) => h1(q.id * 0.37 + k * 1.9),
      c = along(along(q.c, q.up, q.top * 0.62), q.out, q.rx * 0.06),
      rim = (k: number, r: number, y: number, open: number) => Array.from({ length: n }, (_, i) => {
        const t = ((i + 0.3 * e(i + k)) / n) * TAU,
          w = r * (0.78 + 0.4 * e(i * 3 + 7)),
          d = add(mul(q.out, Math.cos(t) * q.rx * w), mul(side, Math.sin(t) * q.rz * w));
        return m.v(along(add(c, d), q.up, y), y < 0 ? SHADE : SNOW, norm(add(q.up, mul(norm(d), y < 0 ? 0.9 : 0.35))), q.wind * 0.7, open);
      }),
      lo = rim(1, 0.74, -q.top * 0.4, 0.8),
      hi = rim(2, 0.45, over * 0.55, 1),
      top = m.v(along(c, q.up, over * 0.8), SNOW, q.up, q.wind * 0.7, 1);
    for (let i = 0; i < n; i++) m.quad(lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i]);
    for (let i = 0; i < n; i++) m.tri(hi[i], hi[(i + 1) % n], top);
  }
  return m.done();
}

// ------------------------------------------------------------ firs the wind has laid over

/** The wind comes from -x: a mat close to the ground, rising behind its own shelter, and stems over it with boughs on their lee side only. */
function krummholz(g: Grow, habit: number): Style {
  const { h } = g,
    H = [
      { long: 1.5, wide: 0.9, mat: 0.42, flags: [[0.1, 1, 0.24]] }, // one flag over its mat
      { long: 2.4, wide: 1.5, mat: 0.86, flags: [] }, // a mat and nothing over it
      { long: 2, wide: 1, mat: 0.36, flags: [[-0.35, 0.78, 0.3], [0.12, 1, 0.24], [0.6, 0.9, 0.22]] }, // three in a row
      { long: 1.1, wide: 0.7, mat: 0.24, flags: [[-0.1, 1, 0.55]] }, // an old one, bowed over
      { long: 1.8, wide: 1.1, mat: 0.5, flags: [[0, 1, 0.2, 1], [0.5, 0.8, 0.28]] }, // one stem has died
      { long: 1.7, wide: 1.2, mat: 0.46, flags: [[0.3, 0.9, 0.36], [0.05, 1, 0.3]] },
    ][habit] as { long: number; wide: number; mat: number; flags: number[][] };
  // the mat: its back to the wind, highest behind
  const roots = g.trunk([[-0.32 * H.long * h, -0.02 * h, 0], [0, 0.07 * h, 0.03 * h], [0.4 * H.long * h, 0.14 * h, -0.03 * h]], 0.035 * h, 0.012 * h, { flare: 0, n: 4 }),
    n = Math.round(8 + 6 * H.long * H.wide * 0.6);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n,
      x = lerp(-0.5, 0.5, u) + g.r(-0.05, 0.05),
      z = (((i * 0.618) % 1) - 0.5) * (1 - 0.5 * Math.abs(x)),
      y = H.mat * h * (0.2 + 0.72 * smooth(-0.55, 0.3, x)) * (1 - 0.9 * z * z) * g.j(0.12),
      r = h * H.long * g.r(0.13, 0.19) * (H.long > 2 ? 0.86 : 1);
    g.hold(g.mass([x * H.long * h, y * 0.62, z * H.wide * h], r, { up: norm([-0.55 + 0.4 * u, 1, z * 0.5]), out: norm([1, 0.16, z * 0.6]), long: 1.5, high: Math.min(0.75, (0.45 * y) / r + 0.14), under: Math.min(0.5, (0.55 * y) / r), hang: 0.12, shade: g.r(-0.8, 0.7), rough: 0.26, wind: 0.35 }), { r: 0.01 * h, from: [roots] });
  }
  for (const [x, k, lean, dead] of H.flags) {
    const top = h * k,
      z = g.r(-0.12, 0.12) * H.wide * h,
      st = g.trunk([[x * h * 0.7, 0, z], [x * h * 0.7 + lean * top * 0.25, top * 0.5, z + g.r(-0.03, 0.03) * h], [x * h * 0.7 + lean * top, top * 0.97, z]], 0.034 * h, 0.007 * h, { flare: 0.5, n: 6 }),
      m = dead ? 3 : 9;
    for (let i = 0; i < m; i++) {
      const s = lerp(H.mat * 0.75, 0.97, (i + 0.4) / m),
        b = at_(st, s),
        L = h * lerp(0.42, 0.13, ((i + 0.4) / m) ** 1.1) * g.j(0.2),
        a = g.r(-0.75, 0.75);
      if (dead) g.limb(st, s, along(b, norm([1, 0.2, a]), L * 0.6), { r: 0.009 * h, end: 0.002 * h, n: 3, level: 2, crook: 0.1 });
      else g.hold(g.mass(along(b, norm([1, 0.05 + 0.12 * s, a * 0.8]), L * 0.52), L * 0.56, { out: norm([1, 0.1, a]), up: norm([-0.12, 1, 0]), long: 1.55, high: 0.5, under: 0.16, hang: 0.24, shade: g.r(-0.7, 0.8), rough: 0.26, wind: 0.5 }), { r: 0.008 * h, from: [st] });
      // on the side of the wind, stubs
      if (i % 2 === 0) g.limb(st, s, along(b, norm([-1, g.r(-0.1, 0.3), g.r(-0.6, 0.6)]), h * g.r(0.04, 0.09)), { r: 0.007 * h, end: 0.002 * h, n: 2, level: 3, crook: 0.05 });
    }
  }
  return {
    leaf: ["#1c2c25", "#39523f", "#5d7859", "#8f9e78"],
    bark: barky(["#57504a", "#7f776d", "#a29a8d"]),
    dab: 0.13 * Math.max(1, h * 0.55),
    wide: 0.34,
    body: 0.74,
    hem: 0.4,
    lift: 0.3,
    droop: 0.15,
    stray: 0.35,
    rim: 0.66,
    relief: 0.03,
    form: 0.26,
    puff: [0.08, -0.04],
    bodies: 0.6,
    lumps: 8,
    whole: 0.35,
  };
}
const at_ = (l: { p: V3[] }, s: number): V3 => {
  const x = clamp(s) * (l.p.length - 1),
    i = Math.min(l.p.length - 2, Math.floor(x));
  return mix(l.p[i], l.p[i + 1], x - i);
};

// ------------------------------------------------------------

/** Those that are grown: how, how tall (m), the most triangles, their own share of them, and how deep in snow. */
const KINDS: Record<string, { grow: Grower; h: [number, number]; budget: number[]; own?: number[]; snow?: number }> = {
  krummholz: { grow: krummholz, h: [1, 2.6], budget: [130, 700, 4200], own: [110, 640, 4000] },
  "snow-spruce": { grow: GROWN.spruce[0], h: GROWN.spruce[1], budget: [160, 3250, 15000], snow: 0.7 },
  "snow-fir": { grow: GROWN.fir[0], h: GROWN.fir[1], budget: [160, 3250, 15000], snow: 0.75 },
  "snow-pine": { grow: GROWN.pine[0], h: GROWN.pine[1], budget: [160, 3250, 15000], snow: 0.7 },
};
const SOLID: Record<string, { model: Model; budget: number[] }> = {
  serac: { model: serac, budget: [380, 700, 3400] },
  "lichen-boulder": { model: lichenBoulder, budget: [230, 700, 3800] },
};
export const coldBudget = (name: string): number[] => KINDS[name]?.budget ?? SOLID[name]?.budget;
export const COLD_GROWN: Record<string, [Grower, [number, number]]> = Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, [v.grow, v.h]]));

export const COLD: Record<string, Model> = {
  ...Object.fromEntries(Object.entries(SOLID).map(([k, v]) => [k, v.model])),
  ...Object.fromEntries(
    Object.entries(KINDS).map(([name, K]): [string, Model] => {
      const kept = new Map<string, Plan>();
      return [
        name,
        (seed, P) => {
          const key = `${Math.floor(seed)}|${P.h ?? ""}`,
            detail = detailOf(P);
          let p = kept.get(key);
          if (!p) {
            p = { ...plan(K.grow, K.h, seed, P.h === undefined ? undefined : Number(P.h)), budget: K.own };
            if (kept.size > 11) kept.delete(kept.keys().next().value!);
            kept.set(key, p);
          }
          const parts = draw(p, detail);
          return !K.snow ? parts : detail ? [...snowed(parts, K.snow), pads(p, detail)] : snowed(parts, K.snow + 0.38);
        },
      ];
    }),
  ),
};
