// Town houses of a hill city, to stand wall to wall along a steep street: pale plaster that has come
// off its stone in places, dressed stone round the openings, louvred shutters, half-round clay
// tiles. What differs by seed is what a street is made of: how many storeys and how tall each, the
// rhythm of the windows, the gable, and one or two things of its own (a balcony, a loggia, a vine,
// a hoist, a painted band, flowers on a sill).

import { Mesh, type V3, UP, add, along, clamp, cross, hex, lerp, mix, mul, norm, rng, smooth, sub, tone } from "./mesh";
import { DAMP, type Site, beam, box, courses, drift, face, finish, pick, pole, ridge, site } from "./build";
import { hash, leafAt, num, type Leafage } from "./tree";
import type { MeshData, Model, Params } from "./types";

export const PALE = ["#b9ad96", "#a99e8a", "#c4b89f", "#9f9583", "#b3a58c"].map(hex), // the city's stone
  PLASTERS = ["#d8c8a4", "#cfae78", "#cf9f86", "#d9cdb4", "#c98f6c", "#c9b48c", "#b9a590"].map(hex),
  CLAY = ["#97604a", "#8a543f", "#a36c52", "#7d5040", "#a98265", "#74564a"].map(hex),
  PAINT = ["#4f6b5c", "#56707a", "#6b4c3a", "#7d8a84", "#7a4338", "#3f5a4a", "#8a7a5a"].map(hex),
  WOOD = ["#655a4b", "#746a5a", "#544a3f"].map(hex),
  IRON = hex("#2a2826"),
  PL = 0.07; // the plaster stands this proud of the stone it covers

/** One face of a building: a place `s` along it and `y` up, `o` out from it. */
type Wall = { at: (s: number, y: number, o?: number) => V3; d: V3; out: V3; w: number };
const wallOf = (p0: V3, d: V3, out: V3, w: number): Wall => ({ at: (s, y, o = 0) => along([p0[0], 0, p0[2]], d, s, UP, y, out, o), d, out, w });

type Hole = {
  s: number;
  y: number;
  w: number;
  h: number;
  kind: "window" | "french" | "door" | "shop" | "loggia" | "blind" | "loft";
  rise?: number; // of the arch over it, part of h
  frame?: "stone" | "hood" | "plain";
  shut?: "open" | "ajar" | "closed";
  flowers?: boolean;
};

/** The height of the arch's underside at s, for a hole with a rise. */
const arch = (h: Hole, s: number) => h.y + h.h - (h.rise ?? 0) * (1 - Math.sqrt(clamp(1 - Math.pow((s - h.s) / (h.w / 2), 2))));

/** Keep the part of a face where `g` is above zero; also where the cut runs. */
function split(ps: V3[], g: number[]): { yes: V3[]; no: V3[]; cut: V3[] } {
  const yes: V3[] = [],
    no: V3[] = [],
    cut: V3[] = [];
  for (let i = 0; i < ps.length; i++) {
    const j = (i + 1) % ps.length;
    (g[i] > 0 ? yes : no).push(ps[i]);
    if (g[i] > 0 !== g[j] > 0) {
      const c = mix(ps[i], ps[j], g[i] / (g[i] - g[j]));
      yes.push(c);
      no.push(c);
      cut.push(c);
    }
  }
  return { yes, no, cut };
}
const fan = (m: Mesh, ps: V3[], n: V3, c: (p: V3) => V3) => {
  if (ps.length < 3) return;
  const id = ps.map((p) => m.v(p, c(p), n, 0, 1));
  for (let i = 2; i < id.length; i++) m.tri(id[0], id[i - 1], id[i]);
};

/**
 * A plastered wall between y0 and `top`. Where the plaster has fallen, its broken edge shows and
 * the stones behind it. `cuts` are breaks in the top line; `bare` 0 to 1 is how much has gone.
 */
function render(S: Site, F: Wall, y0: number, top: (s: number) => number, cuts: number[], col: V3, holes: Hole[], bare: number, step: number, ground: number) {
  const { m, detail, seed } = S,
    { at, d, out, w } = F,
    hi = Math.max(...[0, w, w / 2, ...cuts].map((s) => Math.max(top(clamp(s - 1e-4, 0, w)), top(clamp(s + 1e-4, 0, w))))),
    lines = (xs: number[], st: number) => {
      const a = [...new Set(xs.map((x) => Math.round(x * 1e4) / 1e4))].sort((p, q) => p - q),
        r = [a[0]];
      for (let i = 1; i < a.length; i++) for (let k = 1, n = Math.max(1, Math.round((a[i] - a[i - 1]) / st)); k <= n; k++) r.push(lerp(a[i - 1], a[i], k / n));
      return r;
    },
    xs = lines([0, w, ...cuts, ...holes.flatMap((h) => [h.s - h.w / 2, h.s + h.w / 2])].filter((x) => x >= 0 && x <= w), step),
    ys = lines([y0, hi, ...holes.flatMap((h) => [h.y, h.y + h.h])].filter((y) => y >= y0 && y <= hi), step * 1.25),
    Rp = rng(seed + 83 + Math.round(out[0] * 7 + out[2] * 11 + y0 * 5)),
    sills = holes.filter((h) => h.kind === "window" && h.y > y0 + 0.4),
    // it falls where the wet gets in: at the foot, under a sill, at a corner, below the eaves
    patches = Array.from({ length: detail === 0 ? 0 : Math.round(bare * (1.2 + (w * (hi - y0)) / 7)) }, () => {
      const [q, u, v] = [Rp(), Rp(), Rp()],
        r = 0.32 + 0.75 * Rp() * Rp() + 0.25 * bare;
      if (q < 0.42) return { s: u * w, y: Math.max(y0, ground) + 0.5 * v, r: r * 1.25 };
      if (q < 0.68 && sills.length) {
        const h = sills[Math.floor(u * sills.length)];
        return { s: h.s + (v < 0.5 ? -1 : 1) * h.w * 0.5, y: h.y - 0.25, r: r * 0.85 };
      }
      return q < 0.86 ? { s: v < 0.5 ? 0 : w, y: lerp(y0, hi, u), r } : { s: u * w, y: hi - 0.2, r: r * 0.8 };
    }),
    /** Above zero, the plaster is still there. */
    sound = (s: number, y: number) => {
      let g = 1;
      for (const p of patches) g = Math.min(g, Math.hypot((s - p.s) / 1.2, (y - p.y) / 0.9) - p.r + 0.62 * p.r * (drift(seed + 61, s / 0.42, y / 0.36) - 0.42));
      return g;
    },
    grey = mix(col, hex("#69655d"), 0.62),
    pale = mix(col, hex("#e4dcc8"), 0.45),
    colour = (s: number, y: number): V3 => {
      let c = mix(col, pale, 0.75 * smooth(0.55, 0.8, drift(seed + 41, s / 1.9, y / 2.3)));
      c = mix(c, tone(col, 0.86), 0.8 * smooth(0.58, 0.72, drift(seed + 43, s / 1.3 + 9, y / 1.1))); // patched with a newer mix
      // rain runs down from the eaves and from the ends of the sills
      let wet = 0.55 * smooth(1.6, 0, hi - y) * drift(seed + 47, s / 0.16, y / 3);
      for (const h of holes) if (h.kind !== "door" && h.kind !== "shop" && y < h.y) wet = Math.max(wet, 0.8 * Math.exp(-(h.y - y) / 0.75) * smooth(h.w / 2 + 0.22, h.w / 2 - 0.05, Math.abs(s - h.s)) * (0.35 + 0.65 * drift(seed + 53, s / 0.13, y / 4)));
      c = mix(c, grey, wet);
      c = mix(c, DAMP, 0.42 * smooth(1.3, 0, y - ground) * (0.35 + 0.65 * drift(seed + 59, s / 0.7, 2)));
      return tone(c, 0.94 + 0.1 * drift(seed + 57, s / 0.5, y / 0.5));
    },
    sOf = (p: V3) => (p[0] - at(0, 0)[0]) * d[0] + (p[2] - at(0, 0)[2]) * d[2],
    cp = (p: V3) => colour(sOf(p), p[1]),
    edge = tone(col, 1.12);
  let gone = false;
  for (let i = 1; i < xs.length; i++)
    for (let j = 1; j < ys.length; j++) {
      const [a, b, ya, yb] = [xs[i - 1], xs[i], ys[j - 1], ys[j]],
        ms = (a + b) / 2,
        my = (ya + yb) / 2;
      if (holes.some((h) => ms > h.s - h.w / 2 && ms < h.s + h.w / 2 && my > h.y && my < h.y + h.h)) continue;
      const [ta, tb] = [top(a + 1e-4), top(b - 1e-4)];
      if (Math.max(ta, tb) <= ya) continue;
      let ps = [at(a, ya, PL), at(b, ya, PL), at(b, yb, PL), at(a, yb, PL)];
      if (Math.min(ta, tb) < yb) ps = split(ps, [ta - ya + 1e-6, tb - ya + 1e-6, tb - yb, ta - yb]).yes;
      if (ps.length < 3) continue;
      const g = ps.map((p) => sound(sOf(p), p[1]));
      if (g.every((x) => x > 0)) {
        fan(m, ps, out, cp);
        continue;
      }
      gone = true;
      const r = split(ps, g);
      fan(m, r.yes, out, cp);
      fan(m, r.no.map((p) => along(p, out, -PL + 0.004)), out, () => hex("#5f594e"));
      if (r.cut.length === 2) {
        const [p, q] = r.cut,
          n = norm(along([0, 0, 0], norm(cross(sub(q, p), out)), 1, out, 0.4));
        face(m, [p, q, along(q, out, -PL), along(p, out, -PL)], n, [edge, edge, tone(col, 0.75), tone(col, 0.75)]);
      }
    }
  if (gone && detail > 0) courses(S, at, d, out, w, y0, (s) => top(clamp(s, 1e-3, w - 1e-3)), PALE, holes, (c) => tone(c, 0.93), { keep: (s, y, r) => sound(s, y) < 0.05 + r * 0.4, relief: 0.75 });
  // hairlines, that start at the corners of the openings and wander off
  if (detail === 2 && step < 0.3)
    for (const h of holes)
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
        if (Rp() > 0.13 + 0.2 * bare) continue;
        let [s, y, a] = [h.s + (sx * h.w) / 2 + sx * 0.12, sy < 0 ? h.y - 0.1 : h.y + h.h + 0.16, Math.atan2(sy, sx * 0.7)];
        const n = 5 + Math.floor(9 * Rp());
        for (let i = 0; i < n; i++) {
          a += (Rp() - 0.5) * 1.1;
          const l = 0.07 + 0.1 * Rp(),
            [s1, y1] = [s + Math.cos(a) * l, y + Math.sin(a) * l],
            q = 0.008 * (1 - i / n) + 0.0025;
          if (s1 < 0.05 || s1 > w - 0.05 || y1 < y0 || y1 > top(s1) - 0.1 || sound(s1, y1) < 0.08 || holes.some((o) => Math.abs(s1 - o.s) < o.w / 2 + 0.05 && y1 > o.y - 0.05 && y1 < o.y + o.h + 0.05)) break;
          const [nx, ny] = [-Math.sin(a) * q, Math.cos(a) * q];
          face(m, [at(s - nx, y - ny, PL + 0.004), at(s1 - nx * 0.8, y1 - ny * 0.8, PL + 0.004), at(s1 + nx * 0.8, y1 + ny * 0.8, PL + 0.004), at(s + nx, y + ny, PL + 0.004)], out, tone(colour(s, y), 0.55));
          [s, y] = [s1, y1];
        }
      }
}

/** Everything in and round an opening. */
function opening(S: Site, F: Wall, h: Hole, col: V3, stone: V3, wood: V3, paint: V3, leaves: Mesh, deep = 0.24) {
  const { m, glow, R, detail, seed } = S,
    { at, d, out } = F,
    [a, b, y0, y1] = [h.s - h.w / 2, h.s + h.w / 2, h.y, h.y + h.h],
    rise = h.rise ?? 0,
    spring = y1 - rise,
    lit = hash(seed + 17, Math.round(h.s * 10), Math.round(h.y * 10 + out[0] * 3 + out[2] * 5)) < S.lit;
  if (detail === 0) {
    const c = h.kind === "door" || h.kind === "loft" ? tone(wood, 0.8) : h.kind === "blind" ? tone(col, 0.85) : hex("#2a3036");
    if (lit && h.kind !== "door" && h.kind !== "blind" && h.kind !== "loft") face(glow, [at(a, y0, PL + 0.03), at(b, y0, PL + 0.03), at(b, y1, PL + 0.03), at(a, y1, PL + 0.03)], out, hex("#b8763a"));
    else face(m, [at(a, y0, PL + 0.02), at(b, y0, PL + 0.02), at(b, y1, PL + 0.02), at(a, y1, PL + 0.02)], out, c);
    if (h.shut === "open") for (const s of [-1, 1]) face(m, [at(h.s + (s * h.w) / 2, y0, PL + 0.02), at(h.s + s * h.w, y0, PL + 0.02), at(h.s + s * h.w, y1, PL + 0.02), at(h.s + (s * h.w) / 2, y1, PL + 0.02)], out, paint);
    return;
  }
  const n = rise ? (detail === 2 ? 10 : 5) : 1,
    inside = tone(mix(col, stone, 0.4), 0.8),
    dk = h.kind === "blind" ? 0.09 : h.kind === "shop" ? 1.9 : h.kind === "loggia" ? 1.25 : deep;
  // the wall's own thickness, seen in the opening; and the wall between the arch and the square cut for it
  for (const [s, k] of [[a, 1], [b, -1]] as const) face(m, [at(s, y0, PL), at(s, spring, PL), at(s, spring, -dk), at(s, y0, -dk)], mul(d, k), [inside, inside, tone(inside, 0.55), tone(inside, 0.55)]);
  face(m, [at(a, y0, PL), at(b, y0, PL), at(b, y0, -dk), at(a, y0, -dk)], UP, [tone(stone, 0.95), tone(stone, 0.95), tone(stone, 0.5), tone(stone, 0.5)]);
  for (let i = 0; i < n; i++) {
    // points nearer the springing are closer, where the curve is steep
    const q = (t: number) => h.s - (h.w / 2) * Math.cos(Math.PI * t),
      [s0, s1] = rise ? [q(i / n), q((i + 1) / n)] : [a, b],
      [ya, yb] = [arch(h, s0), arch(h, s1)];
    face(m, [at(s0, ya, PL), at(s1, yb, PL), at(s1, yb, -dk), at(s0, ya, -dk)], norm(along([0, -1, 0], d, clamp((ya - yb) / Math.max(0.01, s1 - s0), -2, 2))), [tone(inside, 0.85), tone(inside, 0.85), tone(inside, 0.42), tone(inside, 0.42)]);
    if (rise) face(m, [at(s0, ya, PL), at(s1, yb, PL), at(s1, y1, PL), at(s0, y1, PL)], out, tone(col, 0.98));
  }

  const slab = (s: number, y: number, ws: number, hs: number, o0: number, o1: number, c: V3) => box(m, at(s, y, (o0 + o1) / 2), mul(d, ws / 2), mul(UP, hs / 2), mul(out, (o1 - o0) / 2), c),
    st = () => tone(pick(R, [stone, ...PALE]), 0.92 + 0.18 * R());
  // dressed stone: jambs, and a lintel or the ring of an arch
  if (h.frame !== "plain" && h.kind !== "blind" && h.kind !== "loft") {
    const big = h.kind === "door" || h.kind === "shop",
      jw = big ? 0.24 : 0.15,
      nj = detail === 2 ? Math.max(2, Math.round((spring - y0) / (big ? 0.42 : 0.36))) : 1;
    for (const sd of [-1, 1])
      for (let i = 0; i < nj; i++) {
        const long = i % 2 ? 0.07 : 0,
          hh = (spring - y0) / nj;
        slab(h.s + sd * (h.w / 2 + (jw + long) / 2 - 0.012), y0 + (i + 0.5) * hh, jw + long, hh - (detail === 2 ? 0.012 : 0), 0, PL + 0.03 + 0.008 * R(), st());
      }
    if (rise) {
      const nv = detail === 2 ? (big ? 11 : 9) : 5;
      for (let i = 0; i < nv; i++) {
        const t0 = Math.PI * (i / nv + 0.006),
          t1 = Math.PI * ((i + 1) / nv - 0.006),
          key = i === (nv - 1) / 2,
          rr = jw + (key ? 0.09 : 0.02),
          P = (t: number, r: number, o: number) => at(h.s - (h.w / 2 + r) * Math.cos(t), spring + (rise + r) * Math.sin(t), o),
          o = PL + (key ? 0.075 : 0.035 + 0.008 * R()),
          c = st(),
          tm = (t0 + t1) / 2;
        face(m, [P(t0, -0.012, o), P(t1, -0.012, o), P(t1, rr, o), P(t0, rr, o)], out, c);
        face(m, [P(t0, -0.012, o), P(t1, -0.012, o), P(t1, -0.012, 0), P(t0, -0.012, 0)], norm(along([0, 0, 0], d, Math.cos(tm), UP, -Math.sin(tm))), tone(c, 0.66));
        face(m, [P(t0, rr, o), P(t1, rr, o), P(t1, rr, 0), P(t0, rr, 0)], norm(along([0, 0, 0], d, -Math.cos(tm), UP, Math.sin(tm))), tone(c, 1.05));
        for (const t of [t0, t1]) face(m, [P(t, -0.012, o), P(t, rr, o), P(t, rr, 0), P(t, -0.012, 0)], norm(along([0, 0, 0], d, (t === t0 ? -1 : 1) * Math.sin(t), UP, (t === t0 ? -1 : 1) * Math.cos(t))), tone(c, 0.72));
      }
    } else {
      slab(h.s, y1 + jw / 2 - 0.01, h.w + 2 * jw + 0.12, jw + 0.02, 0, PL + 0.045, st());
      if (h.frame === "hood") {
        slab(h.s, y1 + jw + 0.07, h.w + 2 * jw + 0.12, 0.1, 0, PL + 0.1, st());
        slab(h.s, y1 + jw + 0.15, h.w + 2 * jw + 0.28, 0.06, 0, PL + 0.2, tone(st(), 1.05));
      }
    }
  }

  if (h.kind === "blind") {
    // walled up long ago
    face(m, [at(a, y0, -0.02), at(b, y0, -0.02), at(b, y1, -0.02), at(a, y1, -0.02)], out, [tone(col, 0.72), tone(col, 0.72), tone(col, 0.86), tone(col, 0.86)]);
    slab(h.s, y0 - 0.035, h.w + 0.2, 0.07, 0, PL + 0.07, st());
    return;
  }
  if (h.kind === "loggia") return arcade(S, F, h, col, stone);
  if (h.kind === "shop") return shop(S, F, h, col, wood, lit || S.lit > 0);

  const o = -deep;
  if (h.kind === "door" || h.kind === "loft") {
    // two leaves of boards with a rail, nails and a ring
    const nb = detail === 2 ? Math.max(4, Math.round(h.w / 0.15)) : 2;
    for (let i = 0; i < nb; i++) {
      const s0 = lerp(a, b, i / nb),
        s1 = lerp(a, b, (i + 1) / nb),
        c = tone(paint, 0.8 + 0.3 * R());
      box(m, at((s0 + s1) / 2, (y0 + y1) / 2, o + 0.03 + 0.006 * R()), mul(d, (s1 - s0) / 2 - 0.004), mul(UP, h.h / 2), mul(out, 0.022), mix(c, WOOD[0], 0.25 * R()));
    }
    if (detail === 2) {
      for (const q of [0.12, 0.46, 0.8]) {
        slab(h.s, lerp(y0, spring, q), h.w, 0.11, o + 0.05, o + 0.075, tone(paint, 0.68));
        for (let i = 0; i < nb * 2; i++) slab(lerp(a, b, (i + 0.5) / (nb * 2)), lerp(y0, spring, q), 0.022, 0.022, o + 0.07, o + 0.085, IRON);
      }
      slab(h.s, (y0 + y1) / 2, 0.03, h.h, o + 0.05, o + 0.085, tone(paint, 0.55));
      slab(h.s + 0.13, y0 + 1.02, 0.03, 0.12, o + 0.07, o + 0.12, IRON);
    }
    return;
  }

  // a window: glass, a casement, bars
  if (lit) {
    const gx = detail === 2 ? 6 : 2,
      gy = detail === 2 ? 6 : 3,
      cg = (u: number, v: number) => mix(hex("#2e1b10"), hex("#9a5f2c"), Math.exp(-Math.pow((u - 0.5) / 0.36, 2) - Math.pow((v - 0.42) / 0.38, 2)));
    for (let i = 0; i < gx; i++) for (let j = 0; j < gy; j++) face(glow, [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([p, q]) => at(lerp(a, b, p / gx), lerp(y0, y1, q / gy), o)), out, [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([p, q]) => cg(p / gx, q / gy)));
  } else face(m, [at(a, y0, o), at(b, y0, o), at(b, y1, o), at(a, y1, o)], norm(along(out, UP, 0.1)), [hex("#171c20"), hex("#1c2227"), hex("#46545c"), hex("#333f46")]);
  const bar = (s0: number, ya: number, s1: number, yb: number, t: number) => beam(m, at(s0, ya, o + 0.025), at(s1, yb, o + 0.025), t, 0.05, tone(wood, 0.9 + 0.2 * R()), out);
  bar(h.s, y0, h.s, y1, 0.06);
  if (detail === 2) {
    for (const s of [a + 0.03, b - 0.03]) bar(s, y0, s, spring + rise * 0.3, 0.06);
    for (const q of h.h > 1.4 ? [0.03, 0.36, 0.7, 0.97] : [0.04, 0.5, 0.96]) bar(a, lerp(y0, y1, q), b, lerp(y0, y1, q), q > 0.1 && q < 0.9 ? 0.03 : 0.06);
  }
  if (h.kind === "window") slab(h.s, y0 - 0.04, h.w + 0.34, 0.08, 0, PL + 0.13, st());
  if (h.shut) {
    for (const sd of [-1, 1]) {
      const lw = h.w / 2 - 0.01,
        th = h.shut === "closed" ? 0.02 + 0.05 * R() : h.shut === "ajar" ? 1.55 + 0.5 * R() : R() < 0.15 ? 2.3 : 2.95 + 0.12 * R(),
        hinge = at(h.s + (sd * h.w) / 2, 0, PL + 0.05),
        u = norm(along([0, 0, 0], d, -sd * Math.cos(th), out, Math.sin(th))),
        q = norm(cross(u, UP)),
        c = tone(paint, 0.9 + 0.2 * R()),
        X = (x: number, y: number, z: number): V3 => along([hinge[0], y, hinge[2]], u, x, q, z);
      if (detail === 1) {
        box(m, X(lw / 2, (y0 + spring) / 2, 0), mul(u, lw / 2), mul(UP, (spring - y0) / 2), mul(q, 0.02), c);
        continue;
      }
      for (const x of [0.03, lw - 0.03]) box(m, X(x, (y0 + spring) / 2, 0), mul(u, 0.03), mul(UP, (spring - y0) / 2), mul(q, 0.02), c);
      for (const v of [0.02, 0.5, 0.98]) box(m, X(lw / 2, lerp(y0 + 0.03, spring - 0.03, v), 0), mul(u, lw / 2 - 0.05), mul(UP, 0.04), mul(q, 0.018), tone(c, 0.95));
      const ns = Math.round((spring - y0) / 0.075);
      for (let i = 1; i < ns; i++) {
        if (Math.abs(i / ns - 0.5) < 0.05 || R() < 0.02) continue; // the middle rail; and a slat is missing here and there
        const y = lerp(y0, spring, i / ns),
          e = tone(c, 0.88 + 0.2 * R());
        face(m, [X(0.05, y - 0.026, 0.018), X(lw - 0.05, y - 0.026, 0.018), X(lw - 0.05, y + 0.03, -0.018), X(0.05, y + 0.03, -0.018)], norm(along(q, UP, 0.8)), e);
        face(m, [X(0.05, y - 0.028, 0.016), X(lw - 0.05, y - 0.028, 0.016), X(lw - 0.05, y + 0.028, -0.02), X(0.05, y + 0.028, -0.02)], norm(along(mul(q, -1), UP, -0.8)), tone(e, 0.7));
      }
    }
  }
  if (h.flowers) flowers(S, leaves, at(h.s, y0 + 0.09, PL + 0.11), d, out, h.w * 0.8);
}

export const HERB: Leafage = { top: hex("#53663a"), mid: hex("#3d502d"), under: hex("#28381f"), pale: hex("#6d7a48") };

/** A trough of flowers on a sill or a rail, hanging a little over it. */
function flowers(S: Site, leaves: Mesh, c: V3, d: V3, out: V3, w: number) {
  const { m, R, detail } = S,
    bloom = pick(R, ["#b0402f", "#c26a7a", "#d8c9b0", "#c98a3a", "#8a5a86"].map(hex));
  box(m, c, mul(d, w / 2), [0, 0.08, 0], mul(out, 0.08), hex("#8a5a45"));
  const n = detail === 2 ? Math.round(170 * w) : Math.round(26 * w);
  for (let i = 0; i < n; i++) {
    const s = (R() - 0.5) * w * 1.08,
      h = R(),
      o = (R() - 0.35) * 0.3,
      p = along(along(c, d, s, UP, 0.08 + 0.2 * h * (1 - Math.max(0, o) * 2.2) - Math.max(0, o) * 0.55, out, o), out, 0),
      nn = norm(along(out, UP, 0.8, d, R() - 0.5));
    if (i % 5 === 0) leafAt(leaves, R, along(p, out, 0.03), nn, detail === 2 ? 0.055 : 0.1, 0.1, { top: tone(bloom, 1.15), mid: bloom, under: tone(bloom, 0.7), pale: tone(bloom, 1.25) }, 0.2, 1, undefined, 1.6);
    else leafAt(leaves, R, p, nn, detail === 2 ? 0.075 : 0.15, 0.3, HERB, 0.2, 0.8, 0.3 + 0.6 * h);
  }
}

/** An open gallery: columns and arches in front of a shaded room. */
function arcade(S: Site, F: Wall, h: Hole, col: V3, stone: V3) {
  const { m, R, detail } = S,
    { at, d, out } = F,
    n = Math.max(2, Math.round(h.w / 1.25)),
    bw = h.w / n,
    [a, y0, y1] = [h.s - h.w / 2, h.y, h.y + h.h],
    r = Math.min(bw / 2 - 0.09, 0.62),
    spring = y1 - 0.12 - r,
    back = tone(col, 0.6);
  face(m, [at(a, y0 - 0.9, -1.25), at(a + h.w, y0 - 0.9, -1.25), at(a + h.w, y1, -1.25), at(a, y1, -1.25)], out, [tone(back, 0.8), tone(back, 0.8), tone(back, 0.62), tone(back, 0.62)]);
  if (detail === 2) {
    // a door at the back, and the beams of its ceiling
    face(m, [at(h.s - 0.4, y0 - 0.9, -1.24), at(h.s + 0.4, y0 - 0.9, -1.24), at(h.s + 0.4, y0 + 0.95, -1.24), at(h.s - 0.4, y0 + 0.95, -1.24)], out, tone(WOOD[0], 0.5));
    for (let s = a + 0.2; s < a + h.w; s += 0.45) beam(m, at(s, y1 - 0.06, 0), at(s, y1 - 0.06, -1.2), 0.1, 0.12, tone(WOOD[1], 0.55));
  }
  for (let i = 0; i < n; i++) {
    const c = a + (i + 0.5) * bw,
      k = detail === 2 ? 10 : 5,
      e = (t: number): [number, number] => [c - r * Math.cos(Math.PI * t), spring + r * Math.sin(Math.PI * t)];
    for (let j = 0; j < k; j++) {
      const [p, q] = [e(j / k), e((j + 1) / k)],
        cc = tone(col, 0.97);
      face(m, [at(p[0], p[1], PL), at(q[0], q[1], PL), at(q[0], y1, PL), at(p[0], y1, PL)], out, cc);
      face(m, [at(p[0], p[1], PL), at(q[0], q[1], PL), at(q[0], q[1], -0.16), at(p[0], p[1], -0.16)], norm(along([0, 0, 0], d, Math.cos((Math.PI * (j + 0.5)) / k), UP, -Math.sin((Math.PI * (j + 0.5)) / k))), tone(stone, 0.72));
    }
    for (const [s0, s1] of [[c - bw / 2, c - r], [c + r, c + bw / 2]]) face(m, [at(s0, spring, PL), at(s1, spring, PL), at(s1, y1, PL), at(s0, y1, PL)], out, tone(col, 0.97));
  }
  for (let i = 0; i <= n; i++) {
    const s = clamp(a + i * bw, a + 0.09, a + h.w - 0.09),
      c = tone(stone, 0.95 + 0.12 * R());
    pole(m, at(s, y0, -0.045), at(s, spring - 0.12, -0.045), 0.085, 0.072, c, detail === 2 ? 10 : 6);
    box(m, at(s, y0 + 0.04, -0.045), mul(d, 0.11), mul(UP, 0.05), mul(out, 0.11), c);
    box(m, at(s, spring - 0.06, -0.045), mul(d, 0.12), mul(UP, 0.065), mul(out, 0.115), tone(c, 1.05));
  }
  box(m, at(h.s, y0 - 0.02, -0.03), mul(d, h.w / 2 + 0.06), mul(UP, 0.05), mul(out, 0.17), tone(stone, 1.04));
}

export const blob = (m: Mesh, c: V3, r: number, col: V3, n = 6, sq: V3 = [1, 1, 1]) => {
  // a rounded thing: fruit, a jar's belly, a sack
  const rows = [-0.9, -0.35, 0.35, 0.9].map((v) => {
    const q = Math.sqrt(1 - v * v * 0.95);
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * 6.283,
        k: V3 = norm([Math.cos(a) * q, v, Math.sin(a) * q]);
      return m.v([c[0] + Math.cos(a) * q * r * sq[0], c[1] + v * r * sq[1], c[2] + Math.sin(a) * q * r * sq[2]], tone(col, 0.82 + 0.2 * (v + 1)), k, 0, 1);
    });
  });
  for (let j = 1; j < 4; j++) for (let i = 0; i < n; i++) m.quad(rows[j - 1][i], rows[j - 1][(i + 1) % n], rows[j][(i + 1) % n], rows[j][i]);
  for (let i = 2; i < n; i++) m.tri(rows[3][0], rows[3][i - 1], rows[3][i]);
};

/** A turned thing, from its profile of radii and heights: a jar, a pot, a basin. */
export function lathe(m: Mesh, c: V3, prof: [number, number][], col: V3, n: number, wear = 0) {
  const rows = prof.map(([r, y], j) => {
    const [p, q] = [prof[Math.max(0, j - 1)], prof[Math.min(prof.length - 1, j + 1)]],
      [dr, dy] = [q[0] - p[0], q[1] - p[1]],
      l = Math.hypot(dr, dy) || 1;
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * 6.2832;
      return m.v([c[0] + Math.cos(a) * r, c[1] + y, c[2] + Math.sin(a) * r], tone(col, 0.94 + wear * (hash(i, j, prof.length) - 0.5)), norm([(Math.cos(a) * dy) / l, -dr / l, (Math.sin(a) * dy) / l]), 0, 1);
    });
  });
  for (let j = 1; j < rows.length; j++) for (let i = 0; i < n; i++) m.quad(rows[j - 1][i], rows[j - 1][(i + 1) % n], rows[j][(i + 1) % n], rows[j][i]);
}
export const JARS: [number, number][][] = [
  [[0.55, 0], [0.8, 0.25], [1, 0.75], [0.9, 1.25], [0.5, 1.6], [0.42, 1.75], [0.56, 1.86], [0.4, 1.86], [0.3, 1.6]],
  [[0.45, 0], [0.75, 0.5], [0.98, 1.2], [0.8, 1.75], [0.55, 2.0], [0.7, 2.12], [0.5, 2.12], [0.4, 1.8]],
  [[0.6, 0], [0.8, 0.6], [0.98, 1.15], [1.08, 1.15], [1.08, 1.32], [0.94, 1.32], [0.86, 0.95], [0, 0.95]],
];

/** A shop behind its arch: a dim room with shelves, and trays of goods at the front. */
function shop(S: Site, F: Wall, h: Hole, col: V3, wood: V3, lit: boolean) {
  const { m, glow, R, detail } = S,
    { at, d, out } = F,
    seed = S.seed,
    [a, b, y0, y1] = [h.s - h.w / 2, h.s + h.w / 2, h.y, h.y + h.h],
    back = tone(mix(col, WOOD[2], 0.5), 0.4),
    ware = ["#a4573a", "#8a6a4a", "#5f6f6a", "#b08a55", "#74484a", "#9a9a86"].map(hex);
  face(m, [at(a, y0, -1.9), at(b, y0, -1.9), at(b, y1, -1.9), at(a, y1, -1.9)], out, [back, back, tone(back, 0.5), tone(back, 0.5)]);
  // shelves of jars and rolled cloth
  for (const q of [0.38, 0.58, 0.76]) {
    const y = lerp(y0, y1, q);
    box(m, at(h.s, y, -1.7), mul(d, h.w / 2 - 0.1), mul(UP, 0.02), mul(out, 0.16), tone(wood, 0.6));
    const n = detail === 2 ? Math.round(h.w / 0.24) : 3;
    for (let i = 0; i < n; i++) if (R() < 0.82) blob(m, at(lerp(a + 0.22, b - 0.22, (i + 0.5) / n), y + 0.11 + 0.02 * R(), -1.62), 0.085 + 0.03 * R(), tone(pick(R, ware), 0.7), detail === 2 ? 7 : 4);
  }
  // each trade sets out its own at the front
  const trade = ["fruit", "pots", "cloth", "bread"][Math.floor(4 * hash(seed + 37, 2, 5))];
  if (trade === "pots")
    for (let row = 0; row < 2; row++) {
      if (row) box(m, at(h.s, y0 + 0.24, -0.95), mul(d, h.w / 2 - 0.15), mul(UP, 0.24), mul(out, 0.22), tone(wood, 0.8));
      for (let s = a + 0.22; s < b - 0.12; ) {
        const rr = (row ? 0.1 : 0.13) + 0.1 * R(),
          jar = pick(R, JARS);
        s += rr;
        if (s + rr > b - 0.05) break;
        lathe(m, at(s, y0 + (row ? 0.48 : 0), (row ? -0.95 : -0.42) + 0.14 * (R() - 0.5)), jar.map(([x, y]) => [x * rr, y * rr * (0.9 + 0.12 * row)]), tone(pick(R, ["#9a5f46", "#a9714f", "#7f523f", "#8d8470", "#5f6d66"].map(hex)), 0.85 + 0.25 * R()), detail === 2 ? 14 : 6, 0.1);
        s += rr + 0.04;
      }
    }
  // trays, tipped toward the street
  const nt = Math.max(2, Math.round((h.w - 0.3) / 0.62));
  for (let i = 0; i < nt && trade !== "pots"; i++) {
    const s = lerp(a + 0.15, b - 0.15, (i + 0.5) / nt),
      tw = (h.w - 0.3) / nt - 0.05,
      c = pick(R, ["#a05c34", "#8f3c30", "#74803f", "#ae8e48", "#5f3d46", "#9c7a52", "#6a774c", "#c0b08a"].map(hex)),
      up = norm(along(UP, out, 0.45)),
      fw = norm(cross(d, up)),
      f = mul(fw, fw[1] < 0 ? 1 : -1),
      T = (x: number, z: number, y = 0): V3 => along(along(at(s, y0 + 0.82, -0.12), d, x, f, z), up, y);
    box(m, T(0, 0), mul(d, tw / 2), mul(up, 0.035), mul(f, 0.36), tone(wood, 0.85 + 0.2 * R()));
    for (const z of [-0.36, 0.36]) box(m, T(0, z, 0.05), mul(d, tw / 2), mul(up, 0.07), mul(f, 0.015), tone(wood, 1.02));
    for (const x of [-tw / 2, tw / 2]) box(m, T(x, 0, 0.05), mul(d, 0.015), mul(up, 0.07), mul(f, 0.36), tone(wood, 0.95));
    if (trade === "bread") {
      // loaves, long and round, laid as they came from the oven
      const long = R() < 0.5,
        crust = pick(R, ["#9a6a3c", "#86582f", "#a87c4a"].map(hex));
      for (let x = -tw / 2 + 0.1; x < tw / 2 - 0.05; x += long ? 0.115 : 0.19) for (const z of long ? [-0.17, 0.17] : [-0.24, -0.04, 0.16, 0.3]) blob(m, T(x + 0.02 * (R() - 0.5), z, 0.09), long ? 0.06 : 0.095, tone(crust, 0.8 + 0.35 * R()), detail === 2 ? 8 : 4, long ? [2.6, 0.95, 0.95] : [1, 0.72, 1]);
    } else if (trade === "cloth") {
      // bolts of cloth, stacked
      for (let k = 0; k < 3; k++) for (let x = -tw / 2 + 0.08 + 0.05 * (k % 2); x < tw / 2 - 0.05; x += 0.125) {
        const cc = tone(pick(R, ["#7d3f38", "#8c7440", "#48606c", "#5f6a48", "#a8987c", "#6b4a5c", "#8a5c3c"].map(hex)), 0.85 + 0.3 * R());
        pole(m, T(x, -0.34, 0.08 + 0.105 * k), T(x, 0.34 + 0.06 * R(), 0.08 + 0.105 * k), 0.056, 0.056, cc, detail === 2 ? 8 : 4);
        if (detail === 2) pole(m, T(x, 0.3, 0.08 + 0.105 * k), T(x, 0.43, 0.08 + 0.105 * k), 0.016, 0.016, tone(wood, 1.1), 5);
      }
    } else {
      const g = detail === 2 ? 0.095 : 0.2;
      for (let k = 0; k < (detail === 2 ? 2 : 1); k++) for (let x = -tw / 2 + (g / 2) * (1 + k) + 0.02; x < tw / 2 - g / 3 - (k * g) / 2; x += g) for (let z = -0.3 + k * 0.09; z < 0.33 - k * 0.09; z += g) if (!k || R() < 0.75) blob(m, T(x + 0.03 * (R() - 0.5), z + 0.03 * (R() - 0.5), 0.075 + 0.07 * k + 0.015 * R()), g * 0.5, tone(c, 0.78 + 0.4 * R()), detail === 2 ? 5 : 4);
    }
    for (const x of [-tw / 2 + 0.05, tw / 2 - 0.05]) box(m, at(s + x, y0 + 0.36, -0.12), mul(d, 0.025), mul(UP, 0.4), mul(out, 0.025), tone(wood, 0.6));
  }
  // things hung from the arch
  if (detail === 2 && trade === "cloth")
    for (const q of [0.12, 0.86]) {
      // a length hung out on each side, in folds
      const s0 = lerp(a, b, q) - 0.2,
        c = tone(pick(R, ["#7d3f38", "#8c7440", "#48606c", "#a8987c"].map(hex)), 0.95),
        hh = arch(h, clamp(lerp(a, b, q), a + 0.1, b - 0.1)) - y0,
        f = (u: number) => 0.035 * Math.sin(u * 21) + 0.02 * Math.sin(u * 9 + 1);
      for (let i = 0; i < 14; i++) {
        const [u, v] = [i / 14, (i + 1) / 14],
          sl = (f(v) - f(u)) * 14 * 2.5;
        for (const k of [1, -1]) face(m, [at(s0 + 0.4 * u, y0 + hh * 0.3, -0.28 + f(u) * 1.3), at(s0 + 0.4 * v, y0 + hh * 0.3, -0.28 + f(v) * 1.3), at(s0 + 0.4 * v, y0 + hh, -0.28 + f(v) * 0.6), at(s0 + 0.4 * u, y0 + hh, -0.28 + f(u) * 0.6)], mul(norm(along(out, d, -sl)), k), tone(c, (0.9 + 0.2 * clamp(0.5 - sl)) * (k > 0 ? 1 : 0.7)));
      }
    }
  else if (detail === 2 && trade !== "pots")
    for (let i = 0; i < 5; i++) {
      const s = lerp(a + 0.3, b - 0.3, (i + 0.5 * R()) / 5),
        top = arch(h, s),
        l = 0.12 + 0.2 * R(),
        c = pick(R, ["#b06a42", "#c2b48f", "#8a9a5a", "#7a4a3a"].map(hex));
      pole(m, at(s, top, -0.35), at(s, top - l, -0.35), 0.006, 0.006, IRON, 3);
      for (let k = 0; k < 3; k++) blob(m, at(s, top - l - 0.07 - k * 0.09, -0.35), 0.07 - 0.012 * k, tone(c, 0.7 + 0.2 * R()), 6);
    }
  if (lit && S.lit > 0) {
    const s = lerp(a, b, 0.35 + 0.3 * R());
    box(m, at(s, arch(h, s) - 0.42, -1.0), mul(d, 0.1), mul(UP, 0.015), mul(out, 0.1), IRON);
    box(glow, at(s, arch(h, s) - 0.55, -1.0), mul(d, 0.065), mul(UP, 0.1), mul(out, 0.065), hex("#e09a48"));
    // the wall behind takes its light
    face(glow, [at(s - 0.7, y0 + 1.0, -1.88), at(s + 0.7, y0 + 1.0, -1.88), at(s + 0.6, y1 - 0.5, -1.88), at(s - 0.6, y1 - 0.5, -1.88)], out, hex("#3a2210"));
  }
}

/** A canvas awning on iron arms: it sags between its ribs, and its edge hangs in scallops. */
export function awning(S: Site, cloth: Mesh, at: Wall["at"], d: V3, out: V3, s0: number, s1: number, y: number, reach: number, fall: number, col: V3, col2: V3, arms = true) {
  const { m, detail } = S,
    ribs = Math.max(2, Math.round((s1 - s0) / 1.1)),
    nx = detail === 2 ? ribs * 8 : ribs * 2,
    nz = detail === 2 ? 8 : 2,
    P = (u: number, v: number): V3 => at(lerp(s0, s1, u), y - fall * v - (0.07 * Math.sin(Math.PI * ((u * ribs) % 1)) + 0.03) * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.1)), PL + reach * v),
    n = norm(along(UP, out, fall / reach)),
    stripe = (u: number) => (Math.floor((u * nx) / (detail === 2 ? 2 : 1)) % 2 ? col : col2); // whole cells, so that all are one width
  const put = (ps: V3[], nn: V3, c: V3, w: number[]) => {
    for (const k of [1, -1]) {
      const id = ps.map((p, i) => cloth.v(along(p, nn, 0.004 * k), tone(c, k > 0 ? 1 : 0.72), mul(nn, k), w[i], 1));
      cloth.quad(id[0], id[1], id[2], id[3]);
    }
  };
  for (let i = 0; i < nx; i++) {
    const [u0, u1] = [i / nx, (i + 1) / nx];
    for (let j = 0; j < nz; j++) put([P(u0, j / nz), P(u1, j / nz), P(u1, (j + 1) / nz), P(u0, (j + 1) / nz)], n, tone(stripe((u0 + u1) / 2), 1.04 - 0.1 * (j / nz)), [j / nz, j / nz, (j + 1) / nz, (j + 1) / nz].map((v) => 0.1 * v));
    // the edge hangs in a round scallop to each stripe
    const drop = (u: number) => 0.13 + 0.08 * Math.sqrt(Math.abs(Math.sin((Math.PI * u * nx) / (detail === 2 ? 2 : 1)))),
      sub = detail === 2 ? 3 : 1;
    for (let k = 0; k < sub; k++) {
      const [a, b] = [lerp(u0, u1, k / sub), lerp(u0, u1, (k + 1) / sub)],
        [p, q] = [P(a, 1), P(b, 1)];
      put([along(p, UP, -drop(a)), along(q, UP, -drop(b)), q, p], out, tone(stripe((u0 + u1) / 2), 0.94), [0.4, 0.4, 0.1, 0.1]);
    }
  }
  pole(m, along(P(0, 1), UP, -0.01), along(P(1, 1), UP, -0.01), 0.018, 0.018, IRON, 5);
  if (arms) for (const u of [0.02, 0.98]) {
    pole(m, along(at(lerp(s0, s1, u), y - fall - 0.55, PL), out, 0), along(P(u, 1), UP, -0.01), 0.014, 0.014, IRON, 4);
    pole(m, at(lerp(s0, s1, u), y, PL), along(P(u, 1), UP, -0.01), 0.014, 0.014, IRON, 4);
  }
}

/**
 * One slope of half-round clay tiles, laid in columns from the eave up: covers over channels, each
 * tile a little askew and none quite the same red. `e0` a bottom corner, `u` along the eave for `L`,
 * `v` up the slope for `H`.
 */
export function clay(S: Site, e0: V3, u: V3, L: number, v: V3, H: number, cols: V3[], moss: number, sag = 0.03) {
  const { m, R, detail, seed } = S;
  let n = norm(cross(u, v));
  if (n[1] < 0) n = mul(n, -1);
  const at = (s: number, t: number, o = 0): V3 => along(along(e0, u, s, v, t, n, o), UP, -sag * Math.sin(Math.PI * clamp(s / L)) * (0.3 + 0.7 * clamp(t / H))),
    tint = (s: number, t: number) => {
      const g = moss * smooth(0.5, 0.85, 0.7 * drift(seed + 31, s / 1.2, t / 1.0) + 0.3 * drift(seed + 37, s / 0.3, t / 0.3) + 0.12 * (1 - t / H)),
        sun = 0.9 + 0.2 * drift(seed + 39, s / 1.6, t / 1.3);
      return (c: V3) => tone(mix(c, hex("#6b6a48"), g), sun);
    };
  if (detail === 0) {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) face(m, [at((i / 3) * L, (j / 2) * H), at(((i + 1) / 3) * L, (j / 2) * H), at(((i + 1) / 3) * L, ((j + 1) / 2) * H), at((i / 3) * L, ((j + 1) / 2) * H)], n, tone(tint((i / 3) * L, (j / 2) * H)(pick(R, cols)), 0.9));
    return;
  }
  face(m, [at(0, 0, -0.03), at(L, 0, -0.03), at(L, H, -0.03), at(0, H, -0.03)], mul(n, -1), tone(cols[0], 0.32));
  const big = detail === 2 ? 1 : 2.1,
    nc = Math.max(3, Math.round(L / (0.205 * big))),
    cw = L / nc,
    nr = Math.max(2, Math.round(H / (0.34 * big))),
    rh = H / nr,
    seg = detail === 2 ? 4 : 2;
  for (let i = 0; i < nc; i++)
    for (let j = 0; j < nr; j++) {
      const t0 = j * rh - (j ? 0 : 0.06),
        t1 = Math.min(H, (j + 1) * rh + rh * 0.16),
        paint = tint(i * cw, t0),
        ch = paint(tone(pick(R, cols), 0.62 + 0.12 * R()));
      // the channel between two covers
      face(m, [at(i * cw, t0, 0.012), at((i + 1) * cw, t0, 0.012), at((i + 1) * cw, t1, 0), at(i * cw, t1, 0)], n, [ch, ch, tone(ch, 0.8), tone(ch, 0.8)]);
      const c = paint(tone(pick(R, cols), 0.86 + 0.28 * R())),
        x = (i + 0.5) * cw + 0.012 * big * (R() - 0.5),
        sk = 0.014 * big * (R() - 0.5),
        dn = R() < 0.03 ? -0.06 * big : 0.018 * big * (R() - 0.5),
        r0 = cw * 0.42,
        r1 = cw * 0.34,
        lift = 0.03 * big,
        row = (t: number, r: number, o: number, dx: number, k: number) =>
          Array.from({ length: seg + 1 }, (_, q) => {
            const a = Math.PI * (q / seg),
              nn = norm(along([0, 0, 0], u, -Math.cos(a), n, Math.sin(a) + 0.02));
            return m.v(along(at(x + dx, t, o), u, -Math.cos(a) * r, n, Math.sin(a) * r * 0.86), tone(c, k * (0.9 + 0.12 * Math.sin(a))), nn, 0, 1);
          }),
        A = row(t0 + dn, r0, lift, sk, 1.04),
        B = row(t1, r1, 0.004, -sk, 0.86);
      for (let q = 0; q < seg; q++) m.quad(A[q], A[q + 1], B[q + 1], B[q]);
      // its mouth, dark
      if (detail === 2 || j === 0) {
        const f = mul(v, -1),
          dk = tone(c, 0.4),
          id = Array.from({ length: seg + 1 }, (_, q) => m.v(along(at(x + sk, t0 + dn, lift), u, -Math.cos(Math.PI * (q / seg)) * r0, n, Math.sin(Math.PI * (q / seg)) * r0 * 0.86), q === 0 || q === seg ? dk : tone(c, 0.72), f, 0, 1));
        for (let q = 1; q < seg; q++) m.tri(id[0], id[q], id[q + 1]);
      }
    }
}

/** A creeper that climbs a wall from (s, y0), leaving the openings clear. */
function vine(S: Site, F: Wall, leaves: Mesh, s0: number, y0: number, H: number, holes: Hole[], shown: (s: number, y: number) => number) {
  const { m, R, detail } = S,
    { at, d, out } = F,
    turn = R() < 0.35,
    G: Leafage = turn ? { top: hex("#7d4a36"), mid: hex("#653c2f"), under: hex("#40302a"), pale: hex("#8f6d42") } : { top: hex("#4f6138"), mid: hex("#3a4d2d"), under: hex("#26351f"), pale: hex("#6b7644") },
    shut = (s: number, y: number, e: number) => holes.some((h) => Math.abs(s - h.s) < h.w / 2 + e && y > h.y - e && y < h.y + h.h + e),
    bark = hex("#5a4a3a"),
    sizes = detail === 2 ? 0.135 : 0.3,
    per = detail === 2 ? 13 : 4;
  type Tip = { s: number; y: number; a: number; r: number; n: number };
  const tips: Tip[] = Array.from({ length: detail === 2 ? 3 : 2 }, (_, i) => ({ s: s0 + 0.06 * i, y: y0, a: 1.57 + (i - 1) * 0.12, r: 0.035 - 0.006 * i, n: 0 }));
  let left = detail === 2 ? 260 : 90;
  while (tips.length && left > 0) {
    const t = tips.shift()!;
    left--;
    const L = 0.3,
      a = t.a + (R() - 0.5) * 0.55 + 0.12 * (1.57 - t.a),
      s = t.s + Math.cos(a) * L,
      y = t.y + Math.sin(a) * L;
    if (s < 0.12 || s > F.w - 0.12 || y > H || y < y0) continue;
    if (shut(s, y, 0.1)) {
      // turn aside at a window
      if (t.n < 40) tips.push({ ...t, a: t.a + (R() < 0.5 ? -0.8 : 0.8), n: t.n + 6 });
      continue;
    }
    pole(m, at(t.s, t.y, shown(t.s, t.y) + 0.02), at(s, y, shown(s, y) + 0.02), t.r, t.r * 0.94, tone(bark, 0.9 + 0.2 * R()), detail === 2 ? 5 : 3);
    const k = t.y - y0 < 0.9 ? 0.25 : 1;
    for (let i = 0; i < per * k; i++) {
      const q = R(),
        ps = lerp(t.s, s, q) + (R() - 0.5) * 0.42,
        py = lerp(t.y, y, q) + (R() - 0.5) * 0.34;
      if (shut(ps, py, 0.02) || ps < 0.04 || ps > F.w - 0.04 || py > H + 0.15 || py < y0 + 0.12) continue;
      const o = 0.03 + 0.17 * R();
      leafAt(leaves, R, at(ps, py, shown(ps, py) + o), norm(along(out, UP, 0.35 + 0.4 * R(), d, (R() - 0.5) * 0.9)), sizes * (0.7 + 0.6 * R()), 0.55, G, 0.18, 0.5 + 0.5 * (o / 0.2), clamp(o / 0.2 + 0.1), 1.25);
    }
    tips.push({ s, y, a, r: Math.max(0.006, t.r * 0.93), n: t.n + 1 });
    if (R() < 0.34 && t.y - y0 > 0.8) tips.push({ s, y, a: a + (R() < 0.5 ? -1 : 1) * (0.6 + 0.7 * R()), r: Math.max(0.006, t.r * 0.6), n: t.n + 1 });
  }
}

/** An iron rail: uprights between two bars, along straight runs from corner to corner. */
function railing(S: Site, ps: V3[], h: number) {
  const { m, detail } = S;
  for (let i = 1; i < ps.length; i++) {
    const [a, b] = [ps[i - 1], ps[i]],
      L = Math.hypot(...sub(b, a)),
      n = Math.max(1, Math.round(L / (detail === 2 ? 0.115 : 0.4)));
    for (const y of [0.06, h]) beam(m, along(a, UP, y), along(b, UP, y), 0.028, y === h ? 0.035 : 0.022, IRON);
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const p = mix(a, b, k / n);
      pole(m, along(p, UP, 0.06), along(p, UP, h), 0.009, 0.009, IRON, 3);
      if (detail === 2 && k % 2) box(m, along(p, UP, h * 0.55), [0.018, 0, 0], [0, 0.028, 0], [0, 0, 0.018], tone(IRON, 1.15));
    }
  }
}

/**
 * A town house, to stand in a row. The origin is the middle of the foot of its front wall; the front
 * faces +x and runs along z; the house goes back to x = -`deep`, and its foot down to 2.5 m below,
 * for a steep street. `wide` 4 to 7 (exact: nothing of the walls passes it); `deep` 6; `floors` 2 to
 * 4; `gable` "front" or "side" (which way the street sees the roof); `shop` 1 opens the ground floor
 * as an arch with an awning; `jut` 1 brings the upper floors forward on brackets; `wall` the
 * plaster's colour; `lit` 0 to 1, the share of windows with a light in them. All but `lit` by seed if
 * not given. `townFlues` gives its chimney tops.
 */
export const townhouse: Model = (seed, P) => raise(seed, P).out;
export const townFlues = (seed: number, P: Params): V3[] => raise(seed, { ...P, detail: 0 }).flues;

function raise(seed: number, P: Params): { out: MeshData[]; flues: V3[] } {
  const R0 = rng(seed + 2203),
    r = Array.from({ length: 40 }, () => R0()), // what the house is, the same at every detail
    detail = clamp(Math.round(num(P, "detail", 1)), 0, 2),
    S = site(seed, rng(seed + 2207), detail, clamp(num(P, "lit", 0))),
    { m, R } = S,
    leaves = new Mesh("foliage", true),
    cloth = new Mesh("foliage", true),
    W = clamp(num(P, "wide", 4 + 3 * r[0]), 2.5, 12),
    D = num(P, "deep", 6),
    floors = clamp(Math.round(num(P, "floors", 2 + Math.floor(r[1] * 2.99))), 1, 5),
    gable = P.gable === "front" || P.gable === "side" ? P.gable : r[2] < 0.42 ? "front" : "side",
    isShop = num(P, "shop", r[3] < 0.3 ? 1 : 0) > 0,
    J = num(P, "jut", r[4] < 0.35 ? 1 : 0) > 0 && floors > 1 ? 0.42 + 0.2 * r[5] : 0,
    col = typeof P.wall === "string" && P.wall.startsWith("#") ? hex(P.wall) : tone(PLASTERS[Math.floor(r[6] * PLASTERS.length)], 0.92 + 0.14 * r[7]),
    stone = PALE[Math.floor(r[8] * PALE.length)],
    paint = tone(PAINT[Math.floor(r[9] * PAINT.length)], 0.9 + 0.25 * r[10]),
    wood = WOOD[Math.floor(r[11] * WOOD.length)],
    bare = clamp(0.12 + 0.75 * r[12] * r[12]),
    moss = 0.15 + 0.5 * r[13],
    foot = -2.5;
  // the storeys, each lower than the one under it
  const tall = 0.92 + 0.18 * r[14],
    G = (isShop ? 3.45 : 3.05 + 0.45 * r[15]) * tall,
    ys = [0, G];
  for (let i = 1; i < floors; i++) ys.push(ys[i] + [3.25, 2.95, 2.6, 2.4][Math.min(3, i - 1)] * tall * (0.95 + 0.1 * r[16 + i]));
  const H = ys[floors] + 0.15, // the eave
    pitch = gable === "front" ? 0.85 + 0.35 * r[20] : 0.5 + 0.16 * r[20],
    parapet = gable === "front" ? (r[21] < 0.36 ? "plain" : r[21] < 0.7 ? "steps" : "curves") : "none",
    rough = r[22] < 0.55, // the ground floor bare stone, or plastered to the plinth with quoins
    Fz = (x: number, s = 0): V3 => [x, 0, -W / 2 + s],
    low = wallOf(Fz(0), [0, 0, 1], [1, 0, 0], W),
    high = wallOf(Fz(J), [0, 0, 1], [1, 0, 0], W);

  // ---- The openings of the front.
  const down: Hole[] = [],
    up: Hole[] = [],
    side = r[23] < 0.5 ? 1 : -1,
    flip = (s: number) => (side > 0 ? s : W - s);
  if (isShop) {
    const door = W > 4.7,
      aw = clamp(W - 1.0 - (door ? 1.55 : 0), 2, 3.7);
    down.push({ s: flip(0.5 + aw / 2), y: 0.12, w: aw, h: Math.min(2.75, G - 0.45), kind: "shop", rise: 0.35 + 0.5 * r[24], frame: "stone" });
    if (door) down.push({ s: flip(W - 1.0), y: 0.2, w: 0.92, h: 2.3, kind: "door", rise: 0.46, frame: "stone" });
  } else {
    const cart = r[24] < 0.28 && W > 4.8,
      dw = cart ? 1.9 : 1.0 + 0.15 * r[25],
      ds = flip(cart ? 1.6 : [1.05, W / 2, 1.2][Math.floor(r[26] * 3)]);
    down.push({ s: ds, y: cart ? 0.06 : 0.3, w: dw, h: cart ? 2.6 : 2.25, kind: "door", rise: r[27] < 0.75 || cart ? dw / 2 : 0, frame: r[27] < 0.75 || cart ? "stone" : "hood" });
    // small high windows, barred, beside it
    for (const s of [0.95, W / 2, W - 0.95]) if (Math.abs(s - ds) > dw / 2 + 0.85 && !down.some((h) => Math.abs(h.s - s) < 1.3)) down.push({ s, y: 1.35, w: 0.7, h: 0.95, kind: "window", rise: r[28] < 0.4 ? 0.3 : 0, frame: "stone" });
  }
  const nb = clamp(Math.round((W - 0.5) / (1.45 + 0.55 * r[29])), 2, 4),
    pair = nb === 4 || (nb === 2 && r[30] < 0.35),
    bays = Array.from({ length: nb }, (_, i) => {
      const s = 0.25 + ((i + 0.5) / nb) * (W - 0.5);
      return pair ? s + (i < nb / 2 ? 1 : -1) * (i === 0 || i === nb - 1 ? -0.08 : 0.16) * (nb === 2 ? -1.2 : 1) : s;
    }),
    top = floors - 1,
    loggia = floors > 2 && parapet !== "curves" && r[31] < 0.34,
    noble = r[32] < 0.4 ? "arch" : r[32] < 0.7 ? "hood" : "stone",
    balcony = floors > 1 && !J && r[33] < 0.5,
    bb = Math.floor(r[34] * nb),
    shut = r[35] < 0.82,
    gapMin = Math.min(...bays.slice(1).map((s, i) => s - bays[i]), 99);
  for (let f = 1; f < floors; f++) {
    const y = ys[f],
      room = ys[f + 1] - y;
    if (loggia && f === top) {
      up.push({ s: W / 2, y: y + 0.95, w: W - 1.0, h: room - 1.25, kind: "loggia", frame: "plain" });
      continue;
    }
    const first = f === 1,
      small = f === top && f > 1,
      ww = (small ? 0.72 : 0.84) + 0.16 * r[36],
      wh = small ? Math.min(1.05, room - 1.45) : first ? Math.min(1.85, room - 1.3) : Math.min(1.5, room - 1.25);
    bays.forEach((s, i) => {
      const q = hash(seed + 7, f, i),
        arched = (first && noble === "arch") || (small && r[37] < 0.4);
      if (first && balcony && i === bb) return up.push({ s, y: y + 0.12, w: Math.max(0.95, ww), h: Math.min(2.3, room - 0.6), kind: "french", rise: noble === "arch" ? 0.45 : 0, frame: noble === "arch" ? "stone" : "hood", shut: noble === "arch" ? undefined : "open" });
      if (!first && q < 0.09) return up.push({ s, y: y + 0.85, w: ww, h: wh, kind: "blind" });
      const fits = gapMin > ww * 2 + 0.12 && Math.min(s, W - s) > ww + 0.02,
        p = hash(seed + 11, f, i);
      up.push({ s, y: y + 0.85, w: ww, h: wh, kind: "window", rise: arched ? ww / 2 : 0, frame: first && noble === "hood" ? "hood" : small && r[38] < 0.5 ? "plain" : "stone", shut: !shut || arched ? undefined : p < 0.2 ? "closed" : fits && p < 0.88 ? "open" : "ajar", flowers: hash(seed + 13, 4, 4) < 0.34 && hash(seed + 13, f, i) < 0.5 });
    });
  }

  // ---- The gable's line, and what is in it.
  const peak = H + (pitch * W) / 2,
    tops: { line: (s: number) => number; cuts: number[] } =
      gable === "side"
        ? { line: () => H, cuts: [] }
        : parapet === "steps"
          ? (() => {
              const n = 4,
                sw = (W - 0.9) / 2 / n;
              return { line: (s: number) => H + 0.35 + (pitch * W * 0.5 + 0.1) * (Math.min(n, Math.floor(Math.min(s, W - s) / sw)) / n), cuts: Array.from({ length: 2 * n }, (_, i) => (i < n ? (i + 1) * sw : W - (i - n + 1) * sw)) };
            })()
          : parapet === "curves"
            ? {
                line: (s: number) => {
                  // shoulders that sweep up to a round head
                  const x = Math.abs(s - W / 2) / (W / 2),
                    hh = peak - H + 0.35;
                  return H + 0.3 + (x < 0.36 ? hh * (0.68 + 0.32 * Math.sqrt(1 - Math.pow(x / 0.36, 2))) : hh * 0.62 * Math.pow(1 - (x - 0.36) / 0.64, 1.9) + 0.02);
                },
                cuts: ((n: number) => [...Array.from({ length: n }, (_, i) => (W * (i + 1)) / (n + 1)), W * 0.32, W * 0.68])([8, 14, 26][detail]),
              }
            : { line: (s: number) => H + pitch * (W / 2 - Math.abs(s - W / 2)), cuts: [W / 2] };
  const attic = gable === "front" && !loggia,
    hoist = attic && r[39] < 0.45;
  if (gable === "front") up.push(hoist ? { s: W / 2, y: H - 0.05, w: 0.95, h: Math.min(1.5, peak - H - 0.6), kind: "loft", frame: "plain" } : { s: W / 2, y: H + 0.2, w: 0.62, h: Math.min(0.9, (peak - H) * 0.5), kind: "window", rise: 0.31, frame: "stone" });

  // ---- The walls.
  const fine = [9, 0.8, 0.2][detail],
    coarse = [9, 1.5, 0.65][detail],
    hs = (a: Hole[]) => (detail === 0 ? [] : a),
    damp = (c: V3, y: number, s: number) => mix(c, DAMP, 0.5 * smooth(1.0, -0.2, y) * (0.4 + 0.6 * drift(seed + 3, s / 0.6, 1)));
  // the sides and the back are little seen, and get less
  /** Bare stone from y0 to y1. */
  const S1: Site = { ...S, detail: Math.min(1, detail) },
    masonry = (F: Wall, y0: number, y1: number, holes: Hole[], c = PALE, Q = S) => {
    const xs = [0, F.w, ...holes.flatMap((h) => [h.s - h.w / 2, h.s + h.w / 2])].sort((a, b) => a - b),
      bed = detail === 0 ? tone(c[0], 0.85) : hex("#6b6558");
    for (let i = 1; i < xs.length; i++) {
      let y = y0;
      const [a, b] = [xs[i - 1], xs[i]];
      if (b - a < 0.005) continue;
      for (const h of [...holes.filter((q) => q.s > a && q.s < b), { y: y1, h: 0 }]) {
        if (h.y > y) face(m, [F.at(a, y), F.at(b, y), F.at(b, h.y), F.at(a, h.y)], F.out, bed);
        y = h.y + h.h;
      }
    }
    if (detail > 0) courses(Q, F.at, F.d, F.out, F.w, y0, () => y1, c, holes, damp, { size: 1.25 });
  };
  if (detail < 2 && !J && !rough) {
    masonry(low, foot, 0.55, hs(down.filter((h) => h.y < 0.55)).map((h) => ({ ...h, h: 0.55 - h.y })));
  } else masonry(low, foot, rough ? G : 0.55, hs(rough ? down : down.filter((h) => h.y < 0.55).map((h) => ({ ...h, h: 0.55 - h.y }))));
  if (rough) render(S, high, G, tops.line, tops.cuts, col, hs(up), bare, fine, J ? -9 : -3);
  else if (J) {
    render(S, low, 0.55, () => G, [], col, hs(down).map((h) => (h.y < 0.55 ? { ...h, y: 0.55, h: h.h - (0.55 - h.y) } : h)), bare, fine, 0.4);
    render(S, high, G, tops.line, tops.cuts, col, hs(up), bare, fine, -9);
  } else render(S, high, 0.55, tops.line, tops.cuts, col, hs([...down.map((h) => (h.y < 0.55 ? { ...h, y: 0.55, h: h.h - (0.55 - h.y) } : h)), ...up]), bare, fine, 0.4);
  for (const h of down) opening(S, low, h, rough ? tone(stone, 0.9) : col, stone, wood, paint, leaves, h.kind === "door" ? 0.3 : 0.24);
  for (const h of up) opening(S, high, h, col, stone, wood, paint, leaves);
  // the sides, seen where a neighbour is lower, and the back
  const mid = J / 2 - D / 2,
    roofAt = (x: number) => (gable === "side" ? H + pitch * ((D + J) / 2 - Math.abs(x - mid)) : H),
    dull = tone(col, 0.94);
  for (const sd of [-1, 1]) {
    const F = wallOf([-D, 0, (sd * W) / 2 - sd * PL], [1, 0, 0], [0, 0, sd], D);
    masonry(F, foot, 0, [], PALE, S1);
    const w2 = D + J,
      U = { ...F, w: w2 };
    if (J) {
      render(S, F, 0, () => G, [], dull, [], bare * 0.6, coarse, 0);
      render(S, U, G, (s) => roofAt(s - D), gable === "side" ? [w2 / 2] : [], dull, [], bare * 0.6, coarse, -9);
    } else render(S, U, 0, (s) => roofAt(s - D), gable === "side" ? [w2 / 2] : [], dull, [], bare * 0.6, coarse, 0);
  }
  {
    const B = wallOf([-D, 0, -W / 2], [0, 0, 1], [-1, 0, 0], W),
      bh: Hole[] = [];
    for (let f = 1; f < floors; f++) for (const s of [W * 0.28, W * 0.72]) bh.push({ s, y: ys[f] + 0.9, w: 0.75, h: 1.05, kind: "window", frame: "plain" });
    masonry(B, foot, 0, [], PALE, S1);
    render(S1, B, 0, gable === "side" ? () => H : (s) => H + pitch * (W / 2 - Math.abs(s - W / 2)), gable === "side" ? [] : [W / 2], dull, hs(bh), bare * 0.6, coarse, 0);
    for (const h of bh) opening(S1, B, h, col, stone, wood, paint, leaves);
  }

  // ---- Stone trim: quoins, a course between the floors, the cornice.
  const blockAt = (F: Wall, s: number, y: number, w: number, h: number, o0: number, o1: number, c: V3) => box(m, F.at(s, y, (o0 + o1) / 2), mul(F.d, w / 2), mul(UP, h / 2), mul(F.out, (o1 - o0) / 2), c),
    band = (F: Wall, y: number, h: number, o: number, c: V3) => {
      const n = detail === 2 ? Math.round(W / 0.75) : 1;
      for (let i = 0; i < n; i++) blockAt(F, ((i + 0.5) / n) * W, y, W / n - (n > 1 ? 0.007 : 0), h, 0, o, tone(c, 0.92 + 0.16 * R()));
    };
  if (detail > 0) {
    if (r[8] < 0.7) {
      const q0 = J ? G : rough ? G : 0.55,
        hq = 0.34 * (detail === 2 ? 1 : 2);
      for (let y = q0, i = 0; y < H - 0.3; y += hq, i++) for (const e of [0, 1]) {
        const w = i % 2 ? 0.46 : 0.3;
        blockAt(high, e ? W - w / 2 : w / 2, y + hq / 2, w, hq - 0.014, 0, PL + 0.03 + 0.01 * R(), tone(pick(R, PALE), 0.95 + 0.15 * R()));
      }
    }
    if (!J) band(high, G, 0.16, PL + 0.07, tone(stone, 1.03));
    if (floors > 2 && r[14] < 0.5) band(high, ys[2], 0.09, PL + 0.05, tone(stone, 1.03));
    // a painted band under the eaves: diamonds in two colours, half worn away
    if (gable === "side" && r[39] > 0.62 && !loggia) {
      const n = Math.round(W / 0.42),
        [p, q] = [mix(paint, col, 0.35), mix(hex("#8f4a35"), col, 0.35)],
        y = H - 0.5;
      for (let i = 0; i < n; i++) {
        const s = ((i + 0.5) / n) * W,
          a = W / n / 2 - 0.012,
          o = PL + 0.006,
          c = mix(i % 2 ? p : q, col, 0.7 * smooth(0.35, 0.8, drift(seed + 81, s / 0.8, 1)));
        face(m, [high.at(s - a, y, o), high.at(s, y - 0.17, o), high.at(s + a, y, o), high.at(s, y + 0.17, o)], high.out, c);
      }
      for (const e of [-0.22, 0.22]) face(m, [high.at(0, y + e - 0.02, PL + 0.006), high.at(W, y + e - 0.02, PL + 0.006), high.at(W, y + e + 0.02, PL + 0.006), high.at(0, y + e + 0.02, PL + 0.006)], high.out, mix(p, col, 0.3));
    }
  }
  if (gable === "side") {
    band(high, H - 0.08, 0.13, PL + 0.1, tone(stone, 1.05));
    if (detail > 0) band(high, H + 0.03, 0.1, PL + 0.2, tone(stone, 1.08));
    if (detail === 2) for (let s = 0.12; s < W; s += 0.24) blockAt(high, s, H - 0.19, 0.11, 0.1, 0, PL + 0.09, tone(stone, 0.95 + 0.1 * R()));
  }

  // ---- Where the upper floors come forward.
  if (J) {
    face(m, [[0, G, -W / 2], [J + PL, G, -W / 2], [J + PL, G, W / 2], [0, G, W / 2]], [0, -1, 0], tone(wood, 0.4));
    const timber = r[5] < 0.5,
      n = Math.max(3, Math.round(W / (timber ? 0.72 : 1.15)));
    for (let i = 0; i < n; i++) {
      const z = -W / 2 + ((i + 0.5) / n) * W;
      if (timber) {
        beam(m, [-0.1, G - 0.09, z], [J + PL + 0.07, G - 0.09, z], 0.15, 0.18, tone(wood, 0.8 + 0.2 * R()));
        if (detail > 0) beam(m, [0.03, G - 0.75, z], [J - 0.02, G - 0.17, z], 0.11, 0.12, tone(wood, 0.75));
      } else for (let k = 0; k < (detail === 2 ? 3 : 1); k++) box(m, [(J * (1 - k * 0.28)) / 2, G - 0.1 - k * 0.19, z], [(J * (1 - k * 0.28)) / 2 + 0.02, 0, 0], [0, detail === 2 ? 0.092 : 0.2, 0], [0, 0, 0.14 - 0.012 * k], tone(stone, 0.95 + 0.12 * R()));
    }
    beam(m, [J + PL - 0.02, G + 0.04, -W / 2], [J + PL - 0.02, G + 0.04, W / 2], 0.14, 0.2, timber ? tone(wood, 0.85) : tone(stone, 0.98));
  }

  // ---- The step at the door, worn in the middle.
  for (const h of down.filter((q) => q.kind !== "window")) {
    const w = h.w + (h.kind === "shop" ? 0.1 : 0.7),
      n = h.y > 0.25 ? 2 : 1,
      z = -W / 2 + h.s;
    for (let k = 0; k < n; k++) {
      const hy = (h.y * (n - k)) / n,
        x1 = 0.12 + (k + 1) * 0.3,
        ww = w / 2 + k * 0.16,
        c = tone(pick(R, PALE), 0.95 + 0.1 * R()),
        nz = detail === 2 ? 10 : 2,
        dip = (u: number) => -0.035 * Math.exp(-Math.pow((u - 0.5) / 0.2, 2)) * (h.kind === "door" ? 1 : 0.3);
      for (let i = 0; i < nz; i++) {
        const [u0, u1] = [i / nz, (i + 1) / nz],
          [z0, z1] = [lerp(z - ww, z + ww, u0), lerp(z - ww, z + ww, u1)],
          [a, b] = [hy + dip(u0), hy + dip(u1)];
        face(m, [[-0.02, a, z0], [-0.02, b, z1], [x1, b, z1], [x1, a, z0]], UP, [tone(c, 1.02), tone(c, 1.02), tone(c, 1.1), tone(c, 1.1)]);
        face(m, [[x1, foot, z0], [x1, foot, z1], [x1, b, z1], [x1, a, z0]], [1, 0, 0], tone(c, 0.88));
      }
      for (const s of [-1, 1]) face(m, [[-0.02, foot, z + s * ww], [x1, foot, z + s * ww], [x1, hy, z + s * ww], [-0.02, hy, z + s * ww]], [0, 0, s], tone(c, 0.8));
    }
  }
  if (detail === 2)
    for (const h of down.filter((q) => q.kind === "window")) {
      // iron bars over the low windows
      for (let i = 1; i < 5; i++) pole(m, low.at(h.s - h.w / 2 + (i / 5) * h.w, h.y, 0.02), low.at(h.s - h.w / 2 + (i / 5) * h.w, h.y + h.h, 0.02), 0.01, 0.01, IRON, 4);
      for (const q of [0.33, 0.66]) pole(m, low.at(h.s - h.w / 2, h.y + q * h.h, 0.02), low.at(h.s + h.w / 2, h.y + q * h.h, 0.02), 0.008, 0.008, IRON, 4);
    }

  // ---- What this house has of its own.
  const sh = down.find((h) => h.kind === "shop");
  if (sh) {
    const c = pick(rng(seed + 5), ["#8a4c3e", "#a07c4c", "#5a6e60", "#586876", "#7d5a4a", "#6f6a58"].map(hex));
    awning(S, cloth, low.at, low.d, low.out, sh.s - sh.w / 2 - 0.12, sh.s + sh.w / 2 + 0.12, sh.y + sh.h + 0.16, 1.35, 0.52, c, hex("#bfb397"));
  }
  const fr = up.find((h) => h.kind === "french");
  if (fr) {
    const w = Math.min(fr.w + 1.0, 2 * Math.min(fr.s, W - fr.s) - 0.1),
      y = fr.y,
      dp = 0.78;
    blockAt(high, fr.s, y - 0.07, w, 0.13, 0, PL + dp, tone(stone, 1.03));
    if (detail === 2) blockAt(high, fr.s, y - 0.16, w - 0.12, 0.06, 0, PL + dp - 0.07, tone(stone, 0.92));
    for (const e of w > 1.7 ? [-0.36, 0, 0.36] : [-0.32, 0.32]) for (let k = 0; k < (detail === 2 ? 3 : 1); k++) blockAt(high, fr.s + e * w, y - 0.24 - k * 0.12, 0.13, 0.12, 0, PL + (dp - 0.12) * (1 - k * 0.32), tone(stone, 0.9 + 0.12 * R()));
    if (detail > 0) {
      const q = (s: number, o: number) => high.at(fr.s + s, y, PL + o);
      railing(S, [q(-w / 2 + 0.05, 0), q(-w / 2 + 0.05, dp - 0.05), q(w / 2 - 0.05, dp - 0.05), q(w / 2 - 0.05, 0)], 0.95);
      if (r[36] < 0.6) flowers(S, leaves, along(q(-w * 0.22, dp + 0.05), UP, 0.78), high.d, high.out, w * 0.4);
    }
  }
  if (hoist && detail > 0) {
    const y = H - 0.05 + Math.min(1.5, peak - H - 0.6) + 0.2;
    beam(m, high.at(W / 2, y, -0.3), high.at(W / 2, y, 1.0), 0.13, 0.17, tone(wood, 0.8));
    beam(m, high.at(W / 2, y - 0.55, PL), high.at(W / 2, y - 0.06, 0.65), 0.08, 0.08, tone(wood, 0.75));
    blockAt(high, W / 2, y - 0.2, 0.09, 0.22, 0.8, 0.95, IRON);
    pole(m, high.at(W / 2, y - 0.3, 0.93), high.at(W / 2, ys[1] + 0.4, 0.93), 0.014, 0.014, hex("#a08d66"), 4);
    pole(m, high.at(W / 2, y - 0.3, 0.82), high.at(W / 2 + 0.05, ys[1] + 0.9, 0.82), 0.014, 0.014, hex("#a08d66"), 4);
    box(m, high.at(W / 2, ys[1] + 0.3, 0.93), [0.012, 0, 0], [0, 0.09, 0], [0, 0, 0.035], IRON);
  }
  if (hash(seed + 19, 1, 1) < 0.42 && detail > 0) {
    const room = J ? G - 0.2 : H - 0.25,
      s0 = down.some((h) => h.kind !== "window" && flip(h.s) < W / 2) ? flip(W - 0.35) : flip(0.35);
    vine(S, J ? low : { ...high }, leaves, s0, 0, room * (0.7 + 0.3 * hash(seed + 23, 1, 1)), [...down, ...(J ? [] : up)].map((h) => (h.kind === "shop" ? { ...h, h: h.h + 0.7 } : h.shut === "open" ? { ...h, w: h.w * 1.9 } : h)), (_s, y) => (y < G && rough ? 0.05 : PL));
  }

  // ---- The roof.
  if (gable === "side") {
    const ov = 0.42,
      run = (D + J) / 2,
      rise = pitch,
      len = Math.hypot(run + ov, (run + ov) * rise),
      y = H - ov * rise + 0.09;
    for (const sd of [1, -1]) {
      const e: V3 = [mid + sd * (run + ov), y, -W / 2],
        v = norm([-sd, rise, 0]);
      clay(S, e, [0, 0, 1], W, v, len, CLAY, moss);
      if (detail > 0 && sd > 0) {
        const n = Math.round(W / (detail === 2 ? 0.42 : 1));
        for (let i = 0; i < n; i++) beam(m, along([e[0] - 0.03, e[1] - 0.09, -W / 2 + ((i + 0.5) / n) * W], v, 0), along([e[0] - 0.03, e[1] - 0.09, -W / 2 + ((i + 0.5) / n) * W], v, 0.6), 0.075, 0.1, tone(wood, 0.75 + 0.2 * R()));
      }
    }
    const ry = y + (run + ov) * rise;
    if (detail > 0) ridge(S, [mid, ry + 0.02, -W / 2], [mid, ry + 0.02, W / 2], 0.03, CLAY[0], 0.12);
    // a dormer
    if (!loggia && hash(seed + 29, 1, 1) < 0.4 && W > 4.4) {
      const c = W * (0.35 + 0.3 * hash(seed + 31, 1, 1)),
        x0 = mid + run - 0.75,
        w = 1.25,
        yb = H + rise * 0.75,
        h = 1.15,
        F = wallOf([x0, 0, -W / 2 + c - w / 2], [0, 0, 1], [1, 0, 0], w),
        hole: Hole = { s: w / 2, y: yb + 0.32, w: 0.62, h: 0.8, kind: "window", frame: "plain" };
      render(S, F, yb - 0.1, (s) => yb + h + 0.4 * (w / 2 - Math.abs(s - w / 2)), [w / 2], col, hs([hole]), 0, coarse, -9);
      opening(S, F, hole, col, stone, wood, paint, leaves, 0.12);
      const back = (yy: number) => x0 - (yy - yb) / rise;
      for (const sd of [-1, 1]) {
        const z = -W / 2 + c + (sd * w) / 2;
        fan(m, [[x0 + PL, yb - 0.05, z], [x0 + PL, yb + h, z], [back(yb + h), yb + h, z]], [0, 0, sd], () => tone(col, 0.9));
        const len2 = Math.hypot(w / 2 + 0.12, 0.4 * (w / 2 + 0.12));
        clay(S, [back(yb + h + 0.3) - 0.15, yb + h + 0.05 - 0.4 * 0.12, -W / 2 + c + sd * (w / 2 + 0.12)], [1, 0, 0], x0 + PL + 0.16 - back(yb + h + 0.3) + 0.15, norm([0, 0.4, -sd]), len2, CLAY, moss, 0);
      }
    }
  } else {
    const wallTop = parapet !== "plain",
      x1 = J + (wallTop ? -0.22 : 0.42),
      x0 = -D - 0.25,
      len = Math.hypot(W / 2, (W / 2) * pitch);
    for (const sd of [-1, 1]) {
      const v = norm([0, pitch, -sd]);
      clay(S, [x0, H + 0.06, (sd * W) / 2], [1, 0, 0], x1 - x0, v, len, CLAY, moss);
      if (!wallTop && detail > 0) {
        beam(m, along([x1 - 0.02, H - 0.02, (sd * W) / 2], v, 0), along([x1 - 0.02, H - 0.02, (sd * W) / 2], v, len), 0.05, 0.2, tone(wood, 0.85));
        for (const q of [0.08, 0.5, 0.92]) beam(m, along([J - 0.1, H - 0.03, (sd * W) / 2], v, len * q), along([x1 - 0.05, H - 0.03, (sd * W) / 2], v, len * q), 0.12, 0.13, tone(wood, 0.7));
      }
    }
    if (detail > 0) ridge(S, [x0, peak + 0.09, 0], [x1, peak + 0.09, 0], 0.03, CLAY[0], 0.12);
    if (wallTop) {
      // the wall goes up past the roof: its back, and the stones that cap it
      const cs = [0, ...tops.cuts, W].sort((a, b) => a - b),
        th = 0.3;
      for (let i = 1; i < cs.length; i++) {
        const [a, b] = [cs[i - 1], cs[i]];
        if (b - a < 0.004) continue;
        const [ya, yb] = [tops.line(a + 1e-4), tops.line(b - 1e-4)],
          p = high.at(a, ya),
          q = high.at(b, yb),
          n = norm([0, b - a, -(yb - ya)]);
        face(m, [high.at(a, H - 0.3, -th), high.at(b, H - 0.3, -th), high.at(b, yb, -th), high.at(a, ya, -th)], [-1, 0, 0], tone(col, 0.85));
        const c = mul(add(p, q), 0.5);
        box(m, add(c, [-th / 2 + 0.05, 0.04, 0]), [th / 2 + 0.11, 0, 0], mul(n, 0.045), mul(sub(q, p), 0.5 + (parapet === "steps" ? 0.05 / Math.max(0.1, b - a) : 0.01)), tone(pick(R, PALE), 0.98 + 0.14 * R()));
        if (parapet === "steps" && i > 1) {
          const z = high.at(a, 0)[2],
            y0 = tops.line(a - 1e-3);
          face(m, [[J + PL, Math.min(y0, ya), z], [J - th, Math.min(y0, ya), z], [J - th, Math.max(y0, ya), z], [J + PL, Math.max(y0, ya), z]], [0, 0, ya > y0 ? -1 : 1], tone(col, 0.9));
        }
      }
      if (parapet === "curves" && detail > 0) blob(m, high.at(W / 2, tops.line(W / 2) + 0.24, -th / 2 + 0.05), 0.17, tone(stone, 1.05), detail === 2 ? 12 : 6);
    }
  }

  // ---- Chimneys, each with a little roof of its own.
  const nc = r[13] < 0.35 ? 2 : 1;
  for (let i = 0; i < nc; i++) {
    const z = (i ? -1 : 1) * side * (W / 2 - 0.55),
      x = gable === "side" ? mid - 0.7 - 0.5 * r[24] : -D * (0.3 + 0.35 * i) - 0.4 * r[24],
      under = gable === "side" ? roofAt(x) : H + pitch * 0.55,
      y1 = (gable === "side" ? H + (pitch * (D + J)) / 2 : under) + 0.75 + 0.5 * r[25 + i],
      w = 0.3 + 0.08 * r[26 + i];
    box(m, [x, (under + y1) / 2 - 0.2, z], [w, 0, 0], [0, (y1 - under) / 2 + 0.2, 0], [0, 0, 0.26], tone(col, 0.93));
    S.flues.push([x, y1 + 0.3, z]);
    if (detail === 0) continue;
    box(m, [x, y1 + 0.03, z], [w + 0.06, 0, 0], [0, 0.045, 0], [0, 0, 0.32], tone(stone, 1.0));
    for (const a of [-1, 1]) for (const b of [-1, 1]) box(m, [x + a * (w - 0.05), y1 + 0.18, z + b * 0.2], [0.05, 0, 0], [0, 0.12, 0], [0, 0, 0.05], tone(col, 0.85));
    for (const s of [-1, 1]) box(m, [x, y1 + 0.375, z + s * 0.16], [w + 0.1, 0, 0], norm([0, 0.9, s * 0.45]).map((q) => q * 0.022) as V3, mul(norm([0, -0.45 * s, 0.9]), 0.2), tone(pick(R, CLAY), 0.95 + 0.15 * R()));
  }

  return { out: finish(S, [leaves, cloth].filter((q) => q.pos.length).map((q) => q.done())), flues: S.flues };
}
