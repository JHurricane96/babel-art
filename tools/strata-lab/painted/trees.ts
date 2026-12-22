// Trees for the painted page: the artist's painted ones (../concept/models/painted-kinds.ts) for the kinds they have made,
// and light stand-ins for the rest. The brushwork wants masses, so
// a crown is a few closed clumps with a dark underside and a broken edge, not leaves. Each tree has three versions made
// from the same clumps, so its outline stays as it comes nearer. All are 1 tall and scaled when they are planted.
import { TREE_KINDS } from "../vista/common";
import { PAINTED } from "../concept/models/painted-kinds";
import { type V3, add, along, clamp, cross, hex, lerp, mix, norm, rng, smooth, sub, tone } from "../concept/models/mesh";

type Form = "round" | "cone" | "column" | "pads" | "umbrella" | "weep" | "palm" | "fern" | "baobab" | "spikes" | "bare";
interface Shape {
  form: Form;
  /** The crown's half width, and where it begins, as shares of the height. */
  wide: number;
  from: number;
  clumps: number;
  girth: number;
  lean?: number;
}
const SHAPE: Record<string, Shape> = {
  oak: { form: "round", wide: 0.5, from: 0.3, clumps: 11, girth: 0.05 },
  beech: { form: "round", wide: 0.36, from: 0.26, clumps: 11, girth: 0.034 },
  maple: { form: "round", wide: 0.38, from: 0.28, clumps: 9, girth: 0.034 },
  birch: { form: "weep", wide: 0.2, from: 0.3, clumps: 9, girth: 0.016, lean: 0.05 },
  spruce: { form: "cone", wide: 0.19, from: 0.07, clumps: 9, girth: 0.02 },
  fir: { form: "cone", wide: 0.2, from: 0.1, clumps: 8, girth: 0.022 },
  larch: { form: "cone", wide: 0.18, from: 0.16, clumps: 8, girth: 0.018 },
  pine: { form: "pads", wide: 0.3, from: 0.5, clumps: 7, girth: 0.024, lean: 0.12 },
  "stone-pine": { form: "umbrella", wide: 0.48, from: 0.66, clumps: 7, girth: 0.03, lean: 0.06 },
  acacia: { form: "umbrella", wide: 0.72, from: 0.6, clumps: 8, girth: 0.03, lean: 0.1 },
  poplar: { form: "column", wide: 0.1, from: 0.08, clumps: 7, girth: 0.02 },
  cypress: { form: "column", wide: 0.075, from: 0.04, clumps: 6, girth: 0.018 },
  juniper: { form: "column", wide: 0.24, from: 0.05, clumps: 5, girth: 0.05, lean: 0.12 },
  willow: { form: "weep", wide: 0.5, from: 0.2, clumps: 12, girth: 0.06, lean: 0.08 },
  olive: { form: "round", wide: 0.5, from: 0.32, clumps: 8, girth: 0.09, lean: 0.12 },
  palm: { form: "palm", wide: 0.32, from: 0.86, clumps: 11, girth: 0.02, lean: 0.16 },
  "fan-palm": { form: "palm", wide: 0.2, from: 0.84, clumps: 12, girth: 0.03, lean: 0.03 },
  "tree-fern": { form: "fern", wide: 0.5, from: 0.7, clumps: 12, girth: 0.045, lean: 0.06 },
  banana: { form: "fern", wide: 0.42, from: 0.5, clumps: 8, girth: 0.05 },
  baobab: { form: "baobab", wide: 0.42, from: 0.66, clumps: 9, girth: 0.15 },
  "joshua-tree": { form: "spikes", wide: 0.34, from: 0.45, clumps: 8, girth: 0.05 },
  snag: { form: "bare", wide: 0.2, from: 0.4, clumps: 6, girth: 0.035, lean: 0.08 },
};

export interface Grown {
  pos: Float32Array;
  nor: Float32Array;
  col: Float32Array;
  /** Leaf (1) or bark (0); how far the wind moves it (0 to 1); how open to the sky it is. */
  more: Float32Array;
  idx: Uint32Array;
}
const srgb = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

/** A ball of triangles, each split `n` times. */
const balls = new Map<number, { v: V3[]; f: [number, number, number][] }>();
function ball(n: number) {
  let b = balls.get(n);
  if (b) return b;
  const t = (1 + Math.sqrt(5)) / 2,
    v: V3[] = ([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]] as V3[]).map(norm);
  let f: [number, number, number][] = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let k = 0; k < n; k++) {
    const seen = new Map<number, number>(),
      half = (a: number, c: number) => {
        const key = Math.min(a, c) * 65536 + Math.max(a, c);
        let i = seen.get(key);
        if (i === undefined) (i = v.length), v.push(norm(add(v[a], v[c]))), seen.set(key, i);
        return i;
      };
    f = f.flatMap(([a, c, d]) => {
      const x = half(a, c), y = half(c, d), z = half(d, a);
      return [[a, x, z], [c, y, x], [d, z, y], [x, y, z]] as [number, number, number][];
    });
  }
  balls.set(n, (b = { v, f }));
  return b;
}
/** Smooth noise in space, 0 to 1. */
function rough(x: number, y: number, z: number, s: number) {
  const h = (i: number, j: number, k: number) => {
      const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7 + s * 53.3) * 43758.5453;
      return v - Math.floor(v);
    },
    [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)],
    e = (t: number) => t * t * (3 - 2 * t),
    [u, v, w] = [e(x - i), e(y - j), e(z - k)],
    l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(l(l(h(i, j, k), h(i + 1, j, k), u), l(h(i, j + 1, k), h(i + 1, j + 1, k), u), v), l(l(h(i, j, k + 1), h(i + 1, j, k + 1), u), l(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v), w);
}

/** One of the artist's, brought to a height of 1 and to one mesh. */
function theirs(name: string, seed: number, lod: number): Grown {
  const made = [PAINTED[name](seed, { detail: 2 - lod })].flat(),
    n = made.reduce((a, d) => a + d.positions.length / 3, 0),
    top = made.reduce((a, d) => d.positions.reduce((b, y, i) => (i % 3 === 1 ? Math.max(b, y) : b), a), 0.01),
    o: Grown = { pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), col: new Float32Array(n * 3), more: new Float32Array(n * 3), idx: new Uint32Array(made.reduce((a, d) => a + (d.indices?.length ?? d.positions.length / 3), 0)) };
  let v = 0,
    t = 0;
  for (const d of made) {
    const k = d.positions.length / 3,
      leaf = d.kind === "foliage" ? 1 : 0;
    for (let i = 0; i < k * 3; i++) (o.pos[v * 3 + i] = d.positions[i] / top), (o.nor[v * 3 + i] = d.normals![i]), (o.col[v * 3 + i] = srgb(clamp(d.colors[i])));
    for (let i = 0; i < k; i++) o.more.set([leaf, d.wind?.[i] ?? 0, d.open?.[i] ?? 1], (v + i) * 3);
    const m = d.indices?.length ?? k;
    for (let i = 0; i < m; i++) o.idx[t + i] = (d.indices ? d.indices[i] : i) + v;
    v += k;
    t += m;
  }
  return o;
}

export function grown(kind: number, seed: number, lod: number): Grown {
  if (PAINTED[TREE_KINDS[kind].name]) return theirs(TREE_KINDS[kind].name, seed, lod);
  const T = TREE_KINDS[kind],
    S = SHAPE[T.name] ?? SHAPE.oak,
    R = rng(kind * 100 + seed + 1),
    pos: number[] = [],
    nor: number[] = [],
    col: number[] = [],
    more: number[] = [],
    idx: number[] = [],
    // (duller than the species' own green: a warm sun brings it back)
    leaf = tone(mix(hex(T.leaf), [0.21, 0.24, 0.17], 0.42), 0.8),
    bark = hex(T.bark),
    dark = mix(leaf, [0.035, 0.07, 0.085], 0.62),
    light = mix(tone(leaf, 1.3), [0.55, 0.52, 0.3], 0.2),
    v = (p: V3, n: V3, c: V3, part: number, wind: number, open: number) => {
      pos.push(...p), nor.push(...n), col.push(srgb(clamp(c[0])), srgb(clamp(c[1])), srgb(clamp(c[2]))), more.push(part, wind, open);
      return pos.length / 3 - 1;
    },
    windAt = (y: number) => clamp(y) ** 2;
  /** A tapering limb through points. */
  const limb = (p: V3[], r0: number, r1: number, c: V3 = bark) => {
    const k = [7, 5, 3][lod],
      pts = lod === 2 ? [p[0], p[p.length - 1]] : p,
      rows: number[][] = [];
    pts.forEach((q, i) => {
      const t = norm(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)])),
        a = norm(cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
        b = cross(t, a),
        r = lerp(r0, r1, i / (pts.length - 1)) * (i === 0 && q[1] < 0.02 ? 1.5 : 1);
      rows.push(Array.from({ length: k }, (_, j) => {
        const an = (j / k) * 6.2832,
          n = along([0, 0, 0], a, Math.cos(an), b, Math.sin(an));
        return v(along(q, n, r), n, tone(c, 0.82 + 0.3 * rough(q[0] * 20 + j, q[1] * 14, j, seed)), 0, windAt(q[1]), 0.75);
      }));
    });
    for (let i = 1; i < rows.length; i++) for (let j = 0; j < k; j++) idx.push(rows[i - 1][j], rows[i][j], rows[i - 1][(j + 1) % k], rows[i - 1][(j + 1) % k], rows[i][j], rows[i][(j + 1) % k]);
  };
  const heart: V3 = [0, (S.from + 1) / 2, 0];
  /** A clump of leaves: a ball pushed out and in, flat and dark below, its edge broken. */
  const clump = (c: V3, r: V3, id: number, flat = 0.55, ragged = 0.5) => {
    const b = ball([2, 1, 0][lod]),
      at: number[] = [];
    for (const d of b.v) {
      const big = rough(d[0] * 1.6 + id * 7, d[1] * 1.6, d[2] * 1.6, seed) - 0.5,
        small = lod < 2 ? rough(d[0] * 3.7 + id * 3, d[1] * 3.7, d[2] * 3.7, seed + 5) - 0.5 : 0,
        k = 1 + ragged * 1.2 * big + ragged * 0.9 * small,
        dn: V3 = [d[0], d[1] < 0 ? d[1] * flat : d[1], d[2]],
        p: V3 = [c[0] + dn[0] * r[0] * k, c[1] + dn[1] * r[1] * k, c[2] + dn[2] * r[2] * k],
        out = norm(sub(p, heart)),
        n = norm(along(norm([d[0] / r[0], d[1] / r[1], d[2] / r[2]]), out, 0.45, [0, 1, 0], 0.12)),
        up = clamp(0.5 + 0.5 * d[1]),
        t = clamp(0.18 + 0.72 * up + 0.5 * small + 0.4 * big);
      at.push(v(p, n, t < 0.5 ? mix(dark, leaf, t * 2) : mix(leaf, light, t * 2 - 1), 1, windAt(p[1]), clamp(0.2 + 0.8 * up)));
    }
    for (const [i, j, k] of b.f) idx.push(at[i], at[j], at[k]);
    // near by, sprays of leaves stand out of it
    if (lod < 2)
      for (let i = 0; i < (lod ? 9 : 64); i++) {
        const a = R() * 6.2832,
          y = R() * 1.7 - 0.7,
          h = Math.sqrt(Math.max(0, 1 - y * y)),
          d: V3 = [Math.cos(a) * h, y, Math.sin(a) * h],
          k = 0.98 + ragged * 1.2 * (rough(d[0] * 1.6 + id * 7, d[1] * 1.6, d[2] * 1.6, seed) - 0.5),
          q: V3 = [c[0] + d[0] * r[0] * k, c[1] + (d[1] < 0 ? d[1] * flat : d[1]) * r[1] * k, c[2] + d[2] * r[2] * k],
          s = (lod ? 0.62 : 0.34) * Math.min(r[0], r[1] * 1.6) * (0.5 + 0.9 * R()),
          u = norm(cross(d, [R() - 0.5, R() - 0.5, R() - 0.5])),
          n = norm(along(d, [0, 1, 0], 0.35)),
          t = clamp(0.35 + 0.5 * d[1] + 0.4 * R()),
          cc = t < 0.5 ? mix(dark, leaf, t * 2) : mix(leaf, light, t * 2 - 1),
          tip = along(q, d, s * 0.9, u, s * (R() - 0.5)),
          x = v(along(q, u, s * 0.5, d, -s * 0.2), n, cc, 1, windAt(q[1]), 0.8), y2 = v(along(q, u, -s * 0.5, d, -s * 0.2), n, cc, 1, windAt(q[1]), 0.8), z = v(tip, n, tone(cc, 1.1), 1, windAt(q[1]) + 0.05, 1);
        idx.push(x, y2, z);
      }
  };
  const bend = (S.lean ?? 0.03) * (0.4 + 1.2 * R()),
    way = R() * 6.2832,
    mid = (y: number): V3 => [Math.cos(way) * bend * y * y + 0.02 * Math.sin(y * 7 + seed), y, Math.sin(way) * bend * y * y + 0.02 * Math.cos(y * 6 + seed)],
    stem = (top: number, r1 = 0.3) => limb(Array.from({ length: 6 }, (_, i) => mid((i / 5) * top - (i ? 0 : 0.03))), S.girth, S.girth * r1),
    n = lod === 2 ? Math.ceil(S.clumps * 0.62) : S.clumps;
  // (far off some clumps go; which ones, and how big the rest are, keeps the outline)
  const grow = lod === 2 ? 1.16 : 1;
  switch (S.form) {
    case "cone": {
      // boughs in uneven whorls, each a pointed sheet that droops and lifts a little at its tip, over a dark inside
      stem(0.97, 0.1);
      const whorls = [19, 11, 5][lod],
        per = [9, 6, 5][lod];
      for (let i = 0; i < whorls; i++) {
        const u = (i + 0.5 * R()) / whorls,
          y0 = lerp(S.from, 0.97, u ** 0.9),
          r = (S.wide * (1 - u) ** 0.8 + 0.016) * (0.78 + 0.44 * R()) * (lod === 2 ? 1.1 : 1),
          turn = R() * 6.2832,
          gap = ((1 - S.from) / whorls) * (lod === 2 ? 1.9 : 1.7);
        for (let k = 0; k < per; k++) {
          const a = turn + ((k + 0.35 * (R() - 0.5)) / per) * 6.2832,
            L = r * (0.7 + 0.5 * R()),
            c = mid(y0),
            d: V3 = [Math.cos(a), 0, Math.sin(a)],
            side: V3 = [-d[2], 0, d[0]],
            droop = L * (0.42 + 0.3 * R()) * (1.15 - 0.6 * u),
            w = L * Math.sin(Math.PI / per) * (lod === 2 ? 1.25 : 1.05),
            top = along(c, [0, 1, 0], gap * 0.55),
            belly = along(along(c, d, L * 0.6), [0, 1, 0], -droop * 0.55),
            tip = along(along(c, d, L), [0, 1, 0], -droop * 0.8),
            out = (n0: V3) => norm(along(n0, d, 0.75)),
            deep = tone(dark, 0.62 + 0.3 * u),
            mid1 = mix(dark, leaf, 0.35 + 0.5 * R()),
            end = mix(leaf, light, 0.25 + 0.5 * R()),
            A = v(top, out([0, 1, 0]), deep, 1, windAt(y0) * 0.6, 0.35),
            B1 = v(along(belly, side, w, [0, 1, 0], -droop * 0.3), out(norm(along([0, 0.8, 0], side, 0.7))), tone(mid1, 0.82), 1, windAt(y0), 0.55),
            C1 = v(along(belly, [0, 1, 0], droop * 0.14), out([0, 1, 0]), mid1, 1, windAt(y0), 0.8),
            D = v(along(belly, side, -w, [0, 1, 0], -droop * 0.3), out(norm(along([0, 0.8, 0], side, -0.7))), tone(mid1, 0.82), 1, windAt(y0), 0.55),
            E = v(tip, out([0, 0.8, 0]), end, 1, windAt(y0) + 0.05, 1);
          idx.push(A, C1, B1, A, D, C1, B1, C1, E, C1, D, E);
        }
      }
      break;
    }
    case "column":
      stem(0.9, 0.2);
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n,
          y = lerp(S.from, 0.97, u),
          w = S.wide * Math.sin(Math.PI * lerp(0.2, 0.93, u)) ** 0.7 * (0.85 + 0.3 * R()),
          c = mid(y);
        clump([c[0] + (R() - 0.5) * w * 0.5, y, c[2] + (R() - 0.5) * w * 0.5], [w * grow, ((1 - S.from) / n) * 1.05 * grow, w * grow], i, 0.9, 0.4);
      }
      break;
    case "pads":
    case "umbrella": {
      const flat = S.form === "umbrella";
      stem(flat ? S.from + 0.08 : 0.92, 0.35);
      for (let i = 0; i < n; i++) {
        const u = i / Math.max(1, n - 1),
          a = i * 2.4 + seed,
          y = flat ? lerp(0.86, 0.95, R()) - 0.06 * u : lerp(0.97, S.from, u ** 0.9),
          out = flat ? S.wide * Math.sqrt(u) * 0.72 : i === 0 ? 0 : S.wide * (0.45 + 0.5 * R()),
          m = mid(flat ? S.from : y - 0.1),
          c: V3 = [m[0] + Math.cos(a) * out, y, m[2] + Math.sin(a) * out],
          w = (flat ? S.wide * 0.42 : S.wide * lerp(0.62, 0.9, u)) * (0.85 + 0.35 * R()) * grow;
        limb([m, along(mix(m, c, 0.5), [0, 1, 0], flat ? 0.05 : -0.01), along(c, [0, 1, 0], -w * 0.12)], S.girth * 0.42, S.girth * 0.14);
        clump(c, [w, w * (flat ? 0.26 : 0.36), w], i, 0.4, 0.36);
      }
      break;
    }
    case "weep": {
      stem(0.85, 0.2);
      for (let i = 0; i < n; i++) {
        const a = i * 2.4 + seed,
          u = i / n,
          y = lerp(0.93, S.from + 0.18, u ** 1.1),
          out = S.wide * (i === 0 ? 0 : 0.35 + 0.55 * R()) * (0.5 + 0.7 * u),
          m = mid(y),
          c: V3 = [m[0] + Math.cos(a) * out, y, m[2] + Math.sin(a) * out],
          w = S.wide * (0.38 + 0.2 * R()) * grow;
        if (i) limb([mid(y - 0.12), along(mix(mid(y - 0.05), c, 0.6), [0, 1, 0], 0.05), c], S.girth * 0.36, S.girth * 0.1);
        clump(c, [w, w * (S.wide > 0.3 ? 1.05 : 1.25), w], i, 1.25, 0.42);
      }
      break;
    }
    case "palm":
    case "fern": {
      const fern = S.form === "fern";
      stem(S.from, 0.75);
      const top = mid(S.from),
        fronds = lod === 2 ? 7 : S.clumps + 3;
      for (let i = 0; i < fronds; i++) {
        const a = (i / fronds) * 6.2832 + R() * 0.4,
          L = S.wide * (0.8 + 0.4 * R()),
          rise = (fern ? 0.45 : 0.5) * (0.2 + 0.9 * R()),
          seg = [5, 3, 2][lod],
          side: V3 = [-Math.sin(a), 0, Math.cos(a)];
        let last: number[] = [];
        for (let k = 0; k <= seg; k++) {
          const u = k / seg,
            p: V3 = [top[0] + Math.cos(a) * L * u, top[1] + L * (rise * u * 1.6 - (0.6 + rise) * u * u), top[2] + Math.sin(a) * L * u],
            w = L * (fern ? 0.2 : 0.17) * Math.sin(Math.PI * clamp(0.12 + 0.83 * u)) * (T.name === "banana" ? 1.5 : 1),
            cc = mix(dark, light, clamp(0.3 + 0.5 * u + 0.3 * (R() - 0.5))),
            row = [v(along(p, side, w, [0, 1, 0], -w * 0.5), norm(along([0, 1, 0], side, 0.5)), cc, 1, u * 0.9 + 0.1, 0.85), v(p, [0, 1, 0], tone(cc, 1.15), 1, u * 0.9 + 0.1, 0.9), v(along(p, side, -w, [0, 1, 0], -w * 0.5), norm(along([0, 1, 0], side, -0.5)), cc, 1, u * 0.9 + 0.1, 0.85)];
          if (k) for (const [x, y] of [[0, 1], [1, 2]]) idx.push(last[x], row[x], last[y], last[y], row[x], row[y]);
          last = row;
        }
      }
      break;
    }
    case "spikes":
    case "bare":
    case "baobab": {
      const S0 = S.form;
      stem(S0 === "bare" ? 0.95 : S.from + 0.06, S0 === "baobab" ? 0.8 : S0 === "bare" ? 0.15 : 0.7);
      for (let i = 0; i < n; i++) {
        const a = i * 2.4 + seed,
          y = S0 === "bare" ? lerp(S.from, 0.85, i / n) : S.from,
          m = mid(y),
          L = S.wide * (0.6 + 0.6 * R()),
          c: V3 = [m[0] + Math.cos(a) * L, Math.min(0.97, y + L * (S0 === "bare" ? 0.5 : 0.35 + 0.8 * R())), m[2] + Math.sin(a) * L];
        limb([m, along(mix(m, c, 0.5), [0, 1, 0], -0.03), c], S.girth * (S0 === "baobab" ? 0.4 : 0.45), S.girth * (S0 === "spikes" ? 0.4 : 0.12));
        if (S0 === "bare") continue;
        const w = S.wide * (S0 === "spikes" ? 0.34 : 0.4) * (0.8 + 0.4 * R()) * grow;
        clump(c, [w, w * (S0 === "spikes" ? 1 : 0.6), w], i, 0.8, S0 === "spikes" ? 0.8 : 0.4);
      }
      break;
    }
    default: {
      stem(S.from + 0.25, 0.5);
      for (let i = 0; i < n; i++) {
        const u = i / n,
          a = i * 2.4 + seed * 1.7,
          y = lerp(0.88, S.from + 0.12, u ** 0.85),
          bulge = Math.sin(Math.PI * clamp((y - S.from) / (1.04 - S.from))) ** 0.6,
          out = i === 0 ? 0 : S.wide * bulge * (0.5 + 0.28 * R()),
          m = mid(y),
          c: V3 = [m[0] + Math.cos(a) * out, y + (R() - 0.5) * 0.06, m[2] + Math.sin(a) * out],
          w = S.wide * (0.42 + 0.16 * R()) * grow;
        if (i % 2 || lod < 1) limb([mid(S.from + 0.05), along(mix(mid(S.from + 0.12), c, 0.55), [0, 1, 0], 0.02), c], S.girth * 0.45, S.girth * 0.12);
        clump(c, [w, w * 0.72, w], i);
      }
    }
  }
  void smooth;
  return { pos: Float32Array.from(pos), nor: Float32Array.from(nor), col: Float32Array.from(col), more: Float32Array.from(more), idx: Uint32Array.from(idx) };
}
