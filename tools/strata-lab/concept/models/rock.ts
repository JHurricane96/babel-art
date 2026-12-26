// Rocks, by what they are made of, and the rocks that float.
//
// A rock is a lump with flat faces cut into it. What it is made of says how: granite weathers
// round with few faces, sandstone and limestone break along their beds and joints into blocks and
// ledges, basalt is dark and angular, shale comes apart in plates. The beds show as bands of
// colour, moss takes the faces that look up, and the foot is dark where it meets the ground.

import { Mesh, type V3, UP, along, clamp, cross, dot, hex, lerp, mix, mul, norm, rng, smooth, sub, tone } from "./mesh";
import { looseRock } from "./painted-isles";
import { birch, hash, jit, num, spruce } from "./tree";
import type { MeshData, Model, Params } from "./types";

type Stone = {
  base: string;
  warm: string; // what it varies toward, in patches and from bed to bed
  band: number; // how strongly the beds show in colour
  bedH: number; // a bed's thickness, metres
  cuts: [number, number]; // flat faces: fewest, most
  bedded: number; // 0 breaks any way, 1 along beds and joints only
  round: number; // how lumpy between the faces
  squash: number; // a boulder's height over its width
  moss: number; // how readily moss takes
};

export const STONES: Record<string, Stone> = {
  granite: { base: "#8f8a84", warm: "#a3948a", band: 0, bedH: 1, cuts: [3, 6], bedded: 0.2, round: 0.16, squash: 0.75, moss: 0.6 },
  sandstone: { base: "#b28a62", warm: "#a06a48", band: 0.5, bedH: 0.35, cuts: [5, 8], bedded: 0.85, round: 0.1, squash: 0.55, moss: 0.35 },
  limestone: { base: "#c4bfae", warm: "#aaa695", band: 0.25, bedH: 0.5, cuts: [6, 10], bedded: 0.9, round: 0.07, squash: 0.6, moss: 0.5 },
  basalt: { base: "#4c4b4f", warm: "#5a4f48", band: 0, bedH: 1, cuts: [8, 13], bedded: 0.5, round: 0.06, squash: 0.8, moss: 0.45 },
  shale: { base: "#625e5c", warm: "#6e6258", band: 0.35, bedH: 0.12, cuts: [6, 10], bedded: 1, round: 0.05, squash: 0.35, moss: 0.3 },
};
const stoneOf = (P: Params): Stone => STONES[typeof P.rock === "string" ? P.rock : "granite"] ?? STONES.granite;

const MOSS = hex("#5f7a35"),
  LICHEN = hex("#b5bba2"),
  SOIL = hex("#5a4b3a");

// ---------------------------------------------------------------- a ball of triangles

type Ball = { v: V3[]; t: [number, number, number][] };
const BALLS: Ball[] = [];
function ball(level: number): Ball {
  if (BALLS[level]) return BALLS[level];
  if (level === 0) {
    const g = (1 + Math.sqrt(5)) / 2,
      v: V3[] = (
        [
          [-1, g, 0],
          [1, g, 0],
          [-1, -g, 0],
          [1, -g, 0],
          [0, -1, g],
          [0, 1, g],
          [0, -1, -g],
          [0, 1, -g],
          [g, 0, -1],
          [g, 0, 1],
          [-g, 0, -1],
          [-g, 0, 1],
        ] as V3[]
      ).map(norm),
      t: [number, number, number][] = [
        [0, 11, 5],
        [0, 5, 1],
        [0, 1, 7],
        [0, 7, 10],
        [0, 10, 11],
        [1, 5, 9],
        [5, 11, 4],
        [11, 10, 2],
        [10, 7, 6],
        [7, 1, 8],
        [3, 9, 4],
        [3, 4, 2],
        [3, 2, 6],
        [3, 6, 8],
        [3, 8, 9],
        [4, 9, 5],
        [2, 4, 11],
        [6, 2, 10],
        [8, 6, 7],
        [9, 8, 1],
      ];
    return (BALLS[0] = { v, t });
  }
  const b = ball(level - 1),
    v = b.v.slice(),
    t: [number, number, number][] = [],
    mids = new Map<number, number>();
  const mid = (i: number, j: number) => {
    const k = i < j ? i * 100000 + j : j * 100000 + i;
    let m = mids.get(k);
    if (m === undefined) {
      m = v.length;
      v.push(norm([v[i][0] + v[j][0], v[i][1] + v[j][1], v[i][2] + v[j][2]]));
      mids.set(k, m);
    }
    return m;
  };
  for (const [a, c, d] of b.t) {
    const ac = mid(a, c),
      cd = mid(c, d),
      da = mid(d, a);
    t.push([a, ac, da], [c, cd, ac], [d, da, cd], [ac, cd, da]);
  }
  return (BALLS[level] = { v, t });
}

/** A flat-faced triangle with its own corners, so the light breaks on every edge. */
function facet(m: Mesh, a: V3, b: V3, c: V3, col: V3, out: V3, open: number, wind = 0) {
  let n = norm(cross(sub(b, a), sub(c, a)));
  if (dot(n, out) < 0) n = mul(n, -1);
  m.tri(m.v(a, col, n, wind, open), m.v(b, col, n, wind, open), m.v(c, col, n, wind, open));
  return n;
}

// ---------------------------------------------------------------- one stone

type LumpOpts = {
  level: number;
  bed: V3; // the normal of the beds, shared by the stones of one outcrop
  yaw: number;
  moss: number; // 0 none, 1 as much as the stone takes
  foot: number; // the height of the ground under it, for the dark foot
  up?: boolean; // a hanging stone: its flat faces look down, no dark foot
};

/** A stone at `c` with half-sizes `rad`: lumps, then flat faces cut along the beds and joints. */
function lump(m: Mesh, seed: number, c: V3, rad: V3, S: Stone, o: LumpOpts) {
  const R = rng(seed * 2654435 + 17);
  const waves = Array.from({ length: 5 }, (_, i) => ({ k: mul(norm([R() - 0.5, R() - 0.5, R() - 0.5]), 1.2 + 2.6 * R()), p: R() * 6.283, a: S.round / (1 + i * 0.5) }));
  const j1 = norm(cross(o.bed, [0.3, 0.1, 0.9])),
    j2 = cross(o.bed, j1);
  const nCuts = Math.round(lerp(S.cuts[0], S.cuts[1], R())),
    cuts = Array.from({ length: nCuts }, () => {
      if (R() < S.bedded) {
        if (R() < 0.4) return { n: mul(o.bed, R() < 0.5 ? 1 : -1), h: 0.42 + 0.36 * R() };
        const a = R() * 6.283;
        return { n: norm(along(mul(j1, Math.cos(a)), j2, Math.sin(a), o.bed, (R() - 0.5) * 0.3)), h: 0.5 + 0.38 * R() };
      }
      return { n: norm([R() - 0.5, R() - 0.5, R() - 0.5]), h: 0.62 + 0.3 * R() };
    });
  const cy = Math.cos(o.yaw),
    sy = Math.sin(o.yaw);
  const b = ball(o.level),
    pts = b.v.map((d) => {
      let r = 1;
      for (const w of waves) r += w.a * Math.cos(dot(w.k, d) + w.p);
      let p = mul(d, r);
      for (const k of cuts) {
        const s = dot(p, k.n);
        if (s > k.h) p = mul(p, k.h / s);
      }
      const x = p[0] * rad[0],
        z = p[2] * rad[2];
      return [c[0] + x * cy - z * sy, c[1] + p[1] * rad[1], c[2] + x * sy + z * cy] as V3;
    });
  const base = hex(S.base),
    warm = hex(S.warm),
    pk = mul(norm([R() - 0.5, 0.2, R() - 0.5]), 2.2 / Math.max(rad[0], rad[2])),
    pp = R() * 6.283,
    hgt = Math.max(0.3, rad[1] * 2);
  for (const [i0, i1, i2] of b.t) {
    const A = pts[i0],
      B = pts[i1],
      C = pts[i2],
      g: V3 = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3, (A[2] + B[2] + C[2]) / 3];
    let n = norm(cross(sub(B, A), sub(C, A)));
    if (dot(n, sub(g, c)) < 0) n = mul(n, -1);
    const bedI = Math.floor(dot(g, o.bed) / S.bedH + seed * 0.37),
      patch = 0.5 + 0.5 * Math.cos(dot(g, pk) + pp);
    let col = mix(base, warm, clamp(patch * 0.6 + (hash(seed, bedI, 7) - 0.3) * S.band));
    col = tone(col, 1 + (hash(seed, bedI, 3) - 0.5) * 0.5 * S.band + (hash(i0, i1, i2) - 0.5) * 0.04);
    const h = g[1] - o.foot;
    if (!o.up) col = mix(col, SOIL, 0.6 * (1 - smooth(0, 0.12 * hgt + 0.05, h)));
    const q = hash(seed + 11, Math.floor(g[0] * 1.7), Math.floor(g[2] * 1.7));
    if (n[1] > 0.5 && q < S.moss * o.moss * smooth(0.5, 0.9, n[1]) * 1.6) col = mix(col, jit(MOSS, R, 0.1), 0.85);
    else if (n[1] > -0.2) col = mix(col, LICHEN, 0.4 * smooth(0.62, 0.8, 0.5 + 0.5 * Math.cos(dot(g, mul(pk, 2.3)) + pp * 1.7) * Math.cos(g[1] * 2.1 / hgt + pp)));
    facet(m, A, B, C, col, n, o.up ? lerp(0.4, 0.7, clamp(0.5 + 0.5 * n[1])) : lerp(0.5, 1, smooth(0, 0.3 * hgt, h)));
  }
}

const tiltOf = (R: () => number, most: number): V3 => {
  const a = R() * 6.283,
    t = most * R();
  return norm([Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)]);
};

// ---------------------------------------------------------------- rocks on the ground

/**
 * A rock. `rock` is what it is made of (granite, sandstone, limestone, basalt, shale), `form` is
 * "boulder", "slab", "outcrop" (ledges of one tilted bed, with rubble at the foot) or "scree"
 * (small stones scattered), `size` is metres across, `moss` 0 to 1.
 */
const rockOf =
  (form0: string): Model =>
  (seed, P) => {
    const R = rng(seed),
      S = stoneOf(P),
      detail = clamp(Math.round(num(P, "detail", 1)), 0, 2),
      form = typeof P.form === "string" ? P.form : form0,
      moss = clamp(num(P, "moss", 0.5)),
      m = new Mesh("solid");
    if (form === "scree") {
      const size = num(P, "size", 4 + 5 * R()),
        n = Math.round((8 + 14 * R()) * [0.5, 1, 1][detail]),
        bed = tiltOf(R, 0.3);
      for (let i = 0; i < n; i++) {
        const a = R() * 6.283,
          d = (size / 2) * Math.sqrt(R()),
          s = (0.12 + 0.32 * R() * R()) * Math.min(1.5, size / 5);
        lump(m, seed * 97 + i, [d * Math.cos(a), s * S.squash * 0.35, d * Math.sin(a)], [s, s * S.squash * (0.7 + 0.5 * R()), s * (0.6 + 0.4 * R())], S, { level: detail === 2 ? 1 : 0, bed, yaw: R() * 6.283, moss: moss * 0.6, foot: 0 });
      }
      return m.done();
    }
    if (form === "outcrop") {
      const size = num(P, "size", 5 + 6 * R()),
        bed = tiltOf(R, 0.15 + 0.4 * R()),
        strike = norm(cross(bed, UP).some((x) => Math.abs(x) > 1e-3) ? cross(bed, UP) : [1, 0, 0]),
        n = 4 + Math.floor(R() * 4);
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1),
          s = (size / 2) * lerp(0.62, 0.2, Math.pow(k, 0.8)) * (0.85 + 0.3 * R()),
          off = (i === 0 ? 0 : (R() - 0.5) * size * 0.75),
          back = (R() - 0.5) * size * 0.3,
          hgt = s * S.squash * (0.9 + 0.5 * R());
        lump(m, seed * 131 + i, [strike[0] * off + strike[2] * back, hgt * (0.35 + 0.3 * R()), strike[2] * off - strike[0] * back], [s, hgt, s * (0.55 + 0.35 * R())], S, { level: [1, 2, i < 2 ? 3 : 2][detail], bed, yaw: Math.atan2(strike[2], strike[0]) + (R() - 0.5) * 0.4, moss, foot: 0 });
      }
      const rub = detail === 0 ? 0 : 4 + Math.floor(R() * 6);
      for (let i = 0; i < rub; i++) {
        const a = R() * 6.283,
          d = size * (0.3 + 0.35 * R()),
          s = 0.15 + 0.3 * R();
        lump(m, seed * 173 + i, [d * Math.cos(a), s * 0.3, d * Math.sin(a)], [s, s * S.squash, s * 0.8], S, { level: 0, bed, yaw: R() * 6.283, moss: moss * 0.5, foot: 0 });
      }
      return m.done();
    }
    const size = num(P, "size", 0.6 + 1.8 * R() * R()),
      slab = form === "slab",
      r = size / 2,
      hgt = r * (slab ? 0.22 + 0.1 * R() : S.squash * (0.8 + 0.4 * R()));
    lump(m, seed, [0, hgt * (slab ? 0.6 : 0.55 - 0.25 * R()), 0], [r, hgt, r * (slab ? 0.6 + 0.25 * R() : 0.7 + 0.3 * R())], S, { level: [1, 2, 3][detail], bed: tiltOf(R, slab ? 0.12 : 0.3), yaw: R() * 6.283, moss, foot: 0 });
    return m.done();
  };

export const rock = rockOf("boulder"),
  slab = rockOf("slab"),
  outcrop = rockOf("outcrop"),
  scree = rockOf("scree");

// ---------------------------------------------------------------- the rocks that float

/** A copy of a mesh, turned about the upright and moved. */
function placed(d: MeshData, x: number, y: number, z: number, yaw: number): MeshData {
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    pos = new Float32Array(d.positions.length),
    nor = d.normals ? new Float32Array(d.normals.length) : undefined;
  for (let i = 0; i < pos.length; i += 3) {
    pos[i] = x + d.positions[i] * c - d.positions[i + 2] * s;
    pos[i + 1] = y + d.positions[i + 1];
    pos[i + 2] = z + d.positions[i] * s + d.positions[i + 2] * c;
    if (nor && d.normals) {
      nor[i] = d.normals[i] * c - d.normals[i + 2] * s;
      nor[i + 1] = d.normals[i + 1];
      nor[i + 2] = d.normals[i] * s + d.normals[i + 2] * c;
    }
  }
  return { ...d, positions: pos, normals: nor };
}

/**
 * A rock that floats: a piece of country torn loose, turf and a few trees on top, its underside
 * tapering in ledges to hanging points, roots and creepers trailing from the rim, and smaller
 * pieces adrift round it. Its top is at the origin and the rest hangs below; `size` is the top's
 * radius in metres (22 by default), `rock` what it is made of, `trees` 0 leaves the top bare, and
 * `fall` 1 lets a stream run off the rim.
 */
export const skystone: Model = (seed, P) => {
  const R = rng(seed),
    S = stoneOf(P),
    detail = clamp(Math.round(num(P, "detail", 1)), 0, 2),
    size = num(P, "size", 22),
    m = new Mesh("solid"),
    fol = new Mesh("foliage", true),
    water = new Mesh("water");
  const nT = [12, 18, 28][detail],
    K = [6, 9, 14][detail],
    D = size * (1.5 + 0.7 * R()),
    ph = [R() * 6.283, R() * 6.283, R() * 6.283, R() * 6.283],
    drift: V3 = [(R() - 0.5) * size * 0.7, 0, (R() - 0.5) * size * 0.7];
  // the rim, seen from above: not a circle
  const rim = (th: number) => size * (0.8 + 0.12 * Math.cos(2 * th + ph[0]) + 0.08 * Math.cos(3 * th + ph[1]) + 0.05 * Math.cos(5 * th + ph[2]));
  const topY = (x: number, z: number) => {
    const q = Math.hypot(x, z) / size;
    return size * (0.07 * (1 - q * q) + 0.02 * Math.cos(x * 0.31 + ph[1]) * Math.cos(z * 0.27 + ph[2]));
  };
  const grass = hex("#6f8f3e"),
    grass2 = hex("#8a9a44"),
    base = hex(S.base),
    warm = hex(S.warm);

  // the top: turf, thinning to soil and stone at the rim
  {
    const fr = detail === 0 ? [0.45, 1] : [0.3, 0.6, 0.85, 1],
      ids: number[][] = [];
    const centre = m.v([0, topY(0, 0), 0], grass, UP, 0, 1);
    for (const f of fr) {
      const row: number[] = [];
      for (let i = 0; i < nT; i++) {
        const th = (i / nT) * 6.283,
          r = rim(th) * f,
          x = r * Math.cos(th),
          z = r * Math.sin(th),
          c = mix(mix(grass, grass2, hash(seed, i, Math.round(f * 10))), SOIL, f === 1 ? 0.45 : 0);
        row.push(m.v([x, topY(x, z), z], jit(c, R, 0.06), norm([x * 0.1 / size, 1, z * 0.1 / size]), 0, 1));
      }
      ids.push(row);
    }
    for (let i = 0; i < nT; i++) m.tri(centre, ids[0][(i + 1) % nT], ids[0][i]);
    for (let j = 1; j < ids.length; j++) for (let i = 0; i < nT; i++) m.quad(ids[j - 1][i], ids[j - 1][(i + 1) % nT], ids[j][(i + 1) % nT], ids[j][i]);
  }

  // the underside: ledges of the country's own beds, narrowing to one or two hanging points
  const bedH = size * 0.085;
  const under = (i: number, k: number): V3 => {
    const th = (i / nT) * 6.283,
      f = k / K,
      y = -D * Math.pow(f, 1.15),
      prof = f < 0.07 ? 1 + 0.05 * Math.sin((Math.PI * f) / 0.07) : Math.pow(1 - Math.pow((f - 0.07) / 0.93, 1.3), 0.9),
      // ledges: the radius steps in and out from bed to bed
      step = 1 + 0.09 * (hash(seed, Math.floor(-y / bedH), 21) - 0.5) * 2 * smooth(0.03, 0.2, f),
      flute = 1 + 0.13 * Math.cos(3 * th + ph[3] + f * 4) * smooth(0.05, 0.4, f),
      fin = 1 + 0.4 * smooth(0.4, 0.9, f) * Math.cos(2 * th + ph[0]),
      rough = 1 + (hash(seed + 3, i, k) - 0.5) * 0.14 * (k === 0 ? 0 : 1),
      r = k === 0 ? rim(th) : rim(th) * prof * step * flute * fin * rough,
      x = r * Math.cos(th) + drift[0] * f * f,
      z = r * Math.sin(th) + drift[2] * f * f;
    return [x, k === 0 ? topY(r * Math.cos(th), r * Math.sin(th)) : y, z];
  };
  // (`isle`: beside the floating islands it is of their rock)
  const isle = num(P, "isle", 0) > 0;
  const own = isle ? looseRock(seed, { size, deep: D, detail, tip: [drift[0], drift[2]], rim, high: (a) => topY(rim(a) * Math.cos(a), rim(a) * Math.sin(a)) }) : undefined;
  for (let k = 0; k < (isle ? 0 : K); k++)
    for (let i = 0; i < nT; i++) {
      const i1 = (i + 1) % nT,
        a = under(i, k),
        b = under(i1, k),
        c = under(i1, k + 1),
        d = under(i, k + 1),
        f = (k + 0.5) / K,
        axis: V3 = [drift[0] * f * f, (a[1] + d[1]) / 2, drift[2] * f * f];
      for (const [p, q, r] of k === K - 1 ? [[a, b, c] as V3[]] : [[a, b, c] as V3[], [a, c, d] as V3[]]) {
        const g: V3 = [(p[0] + q[0] + r[0]) / 3, (p[1] + q[1] + r[1]) / 3, (p[2] + q[2] + r[2]) / 3],
          bedI = Math.floor(-g[1] / bedH),
          patch = 0.5 + 0.5 * Math.cos(g[0] * 0.2 + g[2] * 0.17 + ph[1]);
        let col = mix(base, warm, clamp(patch * 0.6 + (hash(seed, bedI, 7) - 0.3) * (S.band + 0.25)));
        col = tone(col, 1 + (hash(seed, bedI, 3) - 0.5) * 0.4 * (S.band + 0.3) + (hash(i, k, bedI) - 0.5) * 0.08);
        // under the turf, a band of soil with roots in it
        col = mix(col, SOIL, 1 - smooth(0.0, 0.06 * D, -g[1]));
        const n = facet(m, p, q, r, col, sub(g, axis), lerp(0.85, 0.45, smooth(0, 0.5, f)));
        if (n[1] > 0.35 && hash(seed + 9, i, k) < 0.6) {
          // a ledge that looks up carries moss
          const ci = m.col.length - 9;
          for (let e = 0; e < 3; e++) {
            const mc = mix([m.col[ci + e * 3], m.col[ci + e * 3 + 1], m.col[ci + e * 3 + 2]], MOSS, 0.7);
            m.col[ci + e * 3] = mc[0];
            m.col[ci + e * 3 + 1] = mc[1];
            m.col[ci + e * 3 + 2] = mc[2];
          }
        }
      }
    }

  // blocks that hang under it, and pieces adrift round it
  const bed = tiltOf(R, 0.12);
  const nHang = isle ? 0 : [2, 4, 6][detail];
  for (let i = 0; i < nHang; i++) {
    const th = R() * 6.283,
      d = size * (0.2 + 0.4 * R()),
      w = size * (0.07 + 0.08 * R()),
      h = w * (1.6 + 1.6 * R());
    lump(m, seed * 53 + i, [d * Math.cos(th) + drift[0] * 0.1, -D * (0.32 + 0.2 * R()) - h * 0.3, d * Math.sin(th) + drift[2] * 0.1], [w, h, w * (0.7 + 0.3 * R())], S, { level: detail === 2 ? 2 : 1, bed, yaw: R() * 6.283, moss: 0, foot: 0, up: true });
  }
  const nDrift = isle ? 0 : [3, 5, 8][detail];
  for (let i = 0; i < nDrift; i++) {
    const th = R() * 6.283,
      d = size * (1.0 + 0.7 * R()),
      w = size * (0.035 + 0.1 * R() * R()),
      y = -size * (0.05 + 1.3 * R());
    lump(m, seed * 71 + i, [d * Math.cos(th), y, d * Math.sin(th)], [w, w * (0.7 + 0.8 * R()), w * (0.7 + 0.3 * R())], S, { level: detail === 2 ? 2 : 1, bed, yaw: R() * 6.283, moss: 1.6, foot: y - w * 3, up: false });
  }

  // turf hanging over the rim, and roots and creepers trailing from it: these move in the wind
  {
    const n = nT * 2,
      dark = hex("#4a6a30"),
      vine = hex("#3f5f2e");
    for (let i = 0; i < n; i++) {
      const th0 = (i / n) * 6.283,
        th1 = ((i + 1) / n) * 6.283,
        thm = (th0 + th1) / 2,
        p = (th: number, k: number): V3 => {
          const r = rim(th) * k;
          return [r * Math.cos(th), topY(r * Math.cos(th), r * Math.sin(th)) + 0.02 * size, r * Math.sin(th)];
        },
        out: V3 = [Math.cos(thm), 0, Math.sin(thm)],
        a = p(th0, 0.985),
        b = p(th1, 0.985),
        drop = size * (0.03 + 0.07 * R()),
        tip = along(p(thm, 1.03), UP, -drop),
        nn = norm(along(mul(UP, 0.6), out, 0.6));
      fol.tri(fol.v(a, jit(grass, R, 0.08), nn, 0.1, 1), fol.v(b, jit(grass, R, 0.08), nn, 0.1, 1), fol.v(tip, jit(dark, R, 0.08), nn, 0.5, 0.8));
    }
    const nv = [5, 12, 22][detail];
    for (let i = 0; i < nv; i++) {
      const th = R() * 6.283,
        out: V3 = [Math.cos(th), 0, Math.sin(th)],
        side: V3 = [-Math.sin(th), 0, Math.cos(th)],
        r = rim(th) * 1.02,
        L = size * (0.12 + 0.5 * R() * R()),
        w = size * 0.012 * (0.7 + 0.8 * R()),
        segs = detail === 0 ? 2 : 4;
      let prev: [number, number] | null = null;
      const sway = (R() - 0.5) * 0.25;
      for (let s = 0; s <= segs; s++) {
        const k = s / segs,
          c = along([r * Math.cos(th), topY(r * Math.cos(th), r * Math.sin(th)) - L * k, r * Math.sin(th)], side, sway * L * k * k, out, -0.04 * L * Math.sin(k * 3)),
          ww = w * (1 - 0.7 * k),
          col = jit(mix(vine, grass, k * 0.6), R, 0.08),
          wd = clamp(0.15 + 0.85 * k);
        const row: [number, number] = [fol.v(along(c, side, -ww), col, out, wd, 0.9), fol.v(along(c, side, ww), col, out, wd, 0.9)];
        if (prev) fol.quad(prev[0], prev[1], row[1], row[0]);
        prev = row;
      }
    }
  }

  // a stream off the rim, thinning as it falls
  if (num(P, "fall", 0) > 0) {
    const th = R() * 6.283,
      out: V3 = [Math.cos(th), 0, Math.sin(th)],
      side: V3 = [-Math.sin(th), 0, Math.cos(th)],
      r = rim(th),
      top: V3 = [r * Math.cos(th), topY(r * Math.cos(th), r * Math.sin(th)) + 0.01 * size, r * Math.sin(th)],
      w0 = size * 0.06,
      L = size * 3.2,
      white = hex("#dfeaf0"),
      blue = hex("#a9c8d8");
    let prev: [number, number] | null = null;
    for (let s = 0; s <= 8; s++) {
      const k = s / 8,
        c = along(top, out, size * 0.12 * Math.sqrt(k) + (s === 0 ? -0.08 * size : 0), UP, -L * k * k),
        ww = w0 * (1 - 0.6 * k) + 0.02,
        col = mix(blue, white, smooth(0, 0.3, k)),
        row: [number, number] = [water.v(along(c, side, -ww), col, out, clamp(k * 0.5), 1), water.v(along(c, side, ww), col, out, clamp(k * 0.5), 1)];
      if (prev) water.quad(prev[0], prev[1], row[1], row[0]);
      prev = row;
    }
  }

  const out: MeshData[] = [m.done(), fol.done()];
  if (own) out.push(own.done());
  if (water.pos.length) out.push(water.done());
  // a few trees that came up with it
  if (num(P, "trees", 1) > 0) {
    const n = 3 + Math.floor(R() * 4);
    for (let i = 0; i < n; i++) {
      const th = R() * 6.283,
        d = size * 0.55 * Math.sqrt(R()),
        x = d * Math.cos(th),
        z = d * Math.sin(th),
        tree = (R() < 0.7 ? spruce : birch)(seed * 31 + i, { age: 0.07 + 0.25 * R() * Math.min(1, size / 22), crowd: 0.1, detail: detail === 2 ? 1 : 0 });
      for (const t of Array.isArray(tree) ? tree : [tree]) out.push(placed(t, x, topY(x, z) - 0.1, z, R() * 6.283));
    }
  }
  return out;
};
