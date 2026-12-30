// What stands about in a hill city's street: a lantern on its bracket, pots of herbs and lemon
// trees, a market stall, a wall fountain, a handcart. Things that belong to a wall have it at x = 0
// and come out along +x.

import { Mesh, type V3, UP, add, along, clamp, cross, hex, lerp, mix, mul, norm, rng, smooth, sub, tone } from "./mesh";
import { DAMP, type Site, beam, box, drift, face, finish, pick, pole, site } from "./build";
import { HERB, JARS, PALE, awning, blob, lathe } from "./town";
import { basket } from "./boat";
import { leafAt, num, type Leafage } from "./tree";
import type { MeshData, Model, Params } from "./types";

const IRON = hex("#2a2826"),
  WOOD = ["#6d6353", "#7c7160", "#5d5447", "#857a68"].map(hex),
  CLAY = ["#97604a", "#a36c52", "#86543f", "#a98265", "#8d6a55"].map(hex),
  CLOTH = ["#7d3f38", "#8c7440", "#48606c", "#5f6a48", "#a8987c", "#6b4a5c"].map(hex);
const start = (seed: number, P: Params, k: number): Site => {
  const R = rng(seed + k);
  return site(seed, R, clamp(Math.round(num(P, "detail", 1)), 0, 2), clamp(num(P, "lit", 1)));
};
const whole = (S: Site, ...more: Mesh[]): MeshData[] => finish(S, more.filter((q) => q.pos.length).map((q) => q.done()));

/** A bar bent through points, as a smith bends it. */
const bent = (m: Mesh, ps: V3[], r: number, c: V3, n: number) => {
  for (let i = 1; i < ps.length; i++) pole(m, ps[i - 1], ps[i], r, r, c, n);
};
/** A scroll: from radius r0 in to r1 over `turns`, starting at angle a0, in the plane z = 0. */
const scroll = (c: V3, r0: number, r1: number, a0: number, turns: number, n: number): V3[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + turns * 6.2832 * (i / n),
      r = lerp(r0, r1, i / n);
    return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2]];
  });

/**
 * A street lantern on an iron bracket. The origin is where the bracket meets the wall; it reaches
 * 0.55 to 0.85 m out along +x, and the lantern hangs below or stands above by seed. `lit` 0 puts it
 * out.
 */
export const lamp: Model = (seed, P) => {
  const S = start(seed, P, 3301),
    { m, glow, R, detail } = S,
    L = 0.55 + 0.3 * R(),
    style = Math.floor(R() * 3),
    sides = pick(R, [4, 4, 6]),
    stands = R() < 0.4,
    n = detail === 2 ? 6 : 4,
    fine = detail === 2,
    k = 0.9 + 0.3 * R(),
    lit = S.lit > 0;
  box(m, [0.01, -0.13, 0], [0.012, 0, 0], [0, 0.2, 0], [0, 0, 0.026], IRON);
  if (fine) for (const y of [0.07, -0.33]) lathe2(m, [0, y, 0], [[0.04, 0], [0.04, 0.02], [0.001, 0.024]], IRON, 10);
  if (fine) for (const y of [0.07, -0.33]) blob(m, [0.03, y, 0], 0.013, tone(IRON, 1.3), 5);
  pole(m, [0, 0, 0], [L, 0, 0], 0.014, 0.012, IRON, n);
  if (style === 0) {
    // a strut that ends in a scroll at each end
    bent(m, [[0.02, -0.3, 0], [L * 0.3, -0.24, 0], [L * 0.62, -0.1, 0], [L * 0.78, -0.012, 0]], 0.01, IRON, n);
    if (detail > 0) bent(m, scroll([L * 0.24, -0.1, 0], 0.088, 0.02, 1.57, -1.4, fine ? 18 : 7), 0.008, IRON, fine ? 4 : 3);
  } else if (style === 1) {
    // one long S
    const q = fine ? 14 : 6;
    bent(m, Array.from({ length: q + 1 }, (_, i) => [0.02 + L * 0.8 * (i / q), -0.3 + 0.29 * (i / q) + 0.055 * Math.sin((i / q) * 6.283), 0] as V3), 0.011, IRON, n);
  } else {
    pole(m, [0.02, -0.31, 0], [L * 0.7, -0.01, 0], 0.011, 0.011, IRON, n);
    if (detail > 0) for (const x of [0.25, 0.45]) pole(m, [L * x, 0, 0], [L * x, -0.31 + (0.3 * (L * x - 0.02)) / (L * 0.7 - 0.02), 0], 0.007, 0.007, IRON, 3);
  }
  if (detail > 0) bent(m, scroll([L + 0.005, 0.045, 0], 0.045, 0.012, -1.57, 1.1, fine ? 12 : 5), 0.008, IRON, 3);
  // the lantern: a frame that widens upward, a vented cap, a ring
  const lx = L * 0.93,
    h = 0.27 * k,
    r0 = 0.062 * k,
    r1 = 0.108 * k,
    y0 = stands ? 0.07 : -0.13 - 0.2 * k - h + 0.06,
    at = (i: number, r: number, y: number): V3 => {
      const a = ((i + 0.5) / sides) * 6.2832;
      return [lx + Math.cos(a) * r, y0 + y, Math.sin(a) * r];
    };
  for (let i = 0; i < sides; i++) {
    const am = ((i + 1) / sides) * 6.2832,
      out: V3 = norm([Math.cos(am), -0.12, Math.sin(am)]);
    pole(m, at(i, r0, 0), at(i, r1, h), 0.0065, 0.0065, IRON, 3);
    pole(m, at(i, r0, 0), at(i + 1, r0, 0), 0.0075, 0.0075, IRON, 3);
    pole(m, at(i, r1, h), at(i + 1, r1, h), 0.0085, 0.0085, IRON, 3);
    // horn panes: the flame shows through as a bright heart in a dim one
    const g = fine ? 6 : 2;
    for (let p = 0; p < g; p++)
      for (let q = 0; q < g; q++) {
        const Q = (u: number, v: number): V3 => mix(at(i, lerp(r0, r1, v) * 0.97, v * h), at(i + 1, lerp(r0, r1, v) * 0.97, v * h), u),
          cc = (u: number, v: number): V3 => {
            const f = Math.exp(-Math.pow((u - 0.5) / 0.26, 2) - Math.pow((v - 0.4) / (v > 0.4 ? 0.3 : 0.2), 2));
            return mix(mix(hex("#6e3f1c"), hex("#c98a48"), clamp(f * 1.6)), hex("#ffe2ae"), clamp(f * 2 - 1));
          },
          c4: [number, number][] = [[p / g, q / g], [(p + 1) / g, q / g], [(p + 1) / g, (q + 1) / g], [p / g, (q + 1) / g]];
        face(lit ? glow : m, c4.map(([u, v]) => Q(u, v)), out, lit ? c4.map(([u, v]) => cc(u, v)) : tone(hex("#59564a"), 0.8 + 0.4 * (q / g)));
      }
    const ap: V3 = [lx, y0 + h + 0.085 * k, 0],
      [e0, e1] = [at(i, r1 * 1.24, h - 0.004), at(i + 1, r1 * 1.24, h - 0.004)];
    face(m, [e0, e1, ap], norm([Math.cos(am), 0.9, Math.sin(am)]), tone(IRON, 1.25));
    face(m, [e0, e1, [lx, y0 + h, 0]], [0, -1, 0], tone(IRON, 0.6));
    face(m, [at(i, r0, 0), at(i + 1, r0, 0), [lx, y0 - 0.012, 0]], [0, -1, 0], IRON);
  }
  const cap = y0 + h + 0.07 * k;
  lathe(m, [lx, cap, 0], [[0.03 * k, 0], [0.034 * k, 0.03], [0.05 * k, 0.034], [0.02 * k, 0.065], [0.008, 0.075]], IRON, fine ? 8 : 5);
  if (stands) pole(m, [lx, 0, 0], [lx, y0, 0], 0.014, 0.022, IRON, n);
  else {
    // hung by links from the bracket
    const links = fine ? 4 : 1;
    for (let i = 0; i < links; i++) {
      const [ya, yb] = [lerp(-0.005, cap + 0.07, i / links), lerp(-0.005, cap + 0.07, (i + 1) / links)];
      if (!fine) pole(m, [lx, ya, 0], [lx, yb, 0], 0.006, 0.006, IRON, 3);
      else for (const s of [-1, 1]) {
        const o: V3 = i % 2 ? [0.011 * s, 0, 0] : [0, 0, 0.011 * s];
        bent(m, [[lx, ya, 0], add([lx, lerp(ya, yb, 0.25), 0], o), add([lx, lerp(ya, yb, 0.75), 0], o), [lx, yb, 0]], 0.0038, tone(IRON, 1.2), 3);
      }
    }
  }
  return whole(S);
};

/** Leaves along a shoot, that bends up from `a` along `d`: returns its tip. */
function shoot(S: Site, lv: Mesh, a: V3, d: V3, l: number, G: Leafage, size: number, n: number, slim: number, up = 0.25, stem = hex("#5d5a3c")): V3 {
  const { m, R, detail } = S,
    seg = detail === 2 ? 4 : 2;
  let p = a,
    q = norm(d);
  for (let i = 0; i < seg; i++) {
    q = norm(along(q, UP, up * (R() - 0.2), [R() - 0.5, 0, R() - 0.5], 0.25));
    const e = along(p, q, l / seg);
    pole(m, p, e, 0.006 * (1 - (i / seg) * 0.6), 0.006 * (1 - ((i + 1) / seg) * 0.6), stem, 3);
    for (let k = 0; k < n / seg; k++) {
      const t = (i + R()) / seg,
        c = mix(p, e, t * seg - i),
        s = norm(cross(q, [R() - 0.5, R() - 0.5, R() - 0.5]));
      leafAt(lv, R, along(c, s, size * 0.5), norm(along(s, UP, 0.7)), size * (0.75 + 0.5 * R()), 0.1, G, 0.12 + 0.2 * t, 0.35 + 0.65 * t, 0.25 + 0.7 * t, slim);
    }
    p = e;
  }
  return p;
}

const SAGE: Leafage = { top: hex("#7c8670"), mid: hex("#616c58"), under: hex("#454e3f"), pale: hex("#959c84") },
  CITRUS: Leafage = { top: hex("#4c6034"), mid: hex("#36492a"), under: hex("#22301c"), pale: hex("#667542") },
  BASIL: Leafage = { top: hex("#5d7038"), mid: hex("#465a2c"), under: hex("#2d3d20"), pale: hex("#76844a") };

/** What grows in a pot whose earth is at `c`, `r` across the mouth. */
function plant(S: Site, lv: Mesh, c: V3, r: number, kind: string) {
  const { m, R, detail } = S,
    fine = detail === 2,
    big = fine ? 1 : 2.1,
    many = fine ? 1 : 0.24,
    turn = (a: number, o: number, y: number): V3 => norm([Math.cos(a) * o, y, Math.sin(a) * o]);
  if (kind === "lemon") {
    // a short clean stem, a fork, and an open crown with the fruit hung under it
    const h = r * (2.6 + 1.2 * R()),
      lean: V3 = [0.12 * (R() - 0.5), 1, 0.12 * (R() - 0.5)],
      top = along(c, lean, h),
      bark = hex("#6b6350");
    pole(m, c, along(c, lean, h * 0.55), 0.028, 0.022, bark, fine ? 7 : 4);
    pole(m, along(c, lean, h * 0.55), top, 0.022, 0.019, bark, fine ? 7 : 4);
    if (fine) for (let i = 0; i < 1; i++) pole(m, along(c, [0.05, 0, 0.03], 1), along(top, UP, 0.05), 0.008, 0.007, tone(WOOD[1], 1.1), 4); // its stake
    const limbs = fine ? 8 : 5;
    for (let i = 0; i < limbs; i++) {
      const a = (i / limbs) * 6.283 + 0.6 * R(),
        l = r * (1.0 + 0.5 * R()),
        e = i === limbs - 1 ? along(top, turn(a, 0.15, 1), l * 1.15) : along(top, turn(a, 1, i % 2 ? 1.2 + 0.7 * R() : 0.35 + 0.4 * R()), l * (i % 2 ? 1 : 0.85));
      pole(m, top, e, 0.014, 0.008, bark, fine ? 5 : 3);
      const tw = fine ? 6 : 3;
      for (let j = 0; j < tw; j++) {
        const f = mix(top, e, 0.45 + 0.55 * ((j + 1) / tw)),
          t = shoot(S, lv, f, turn(a + (R() - 0.5) * 2.4, 1, 0.1 + 0.9 * R()), r * (0.7 + 0.5 * R()), CITRUS, 0.075 * big, fine ? 14 : 5, 0.85, 0.3, bark);
        if (R() < 0.27) {
          const y = along(mix(f, t, 0.6), UP, -0.055);
          blob(m, y, fine ? 0.025 : 0.04, tone(pick(R, ["#b49a3c", "#a8973f", "#8f9142"].map(hex)), 0.9 + 0.2 * R()), fine ? 7 : 4, [0.92, 1.3, 0.92]);
        }
      }
    }
  } else if (kind === "aloe") {
    const n = fine ? 22 : 9;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        t = i / n,
        d = turn(a, 1, 0.35 + 1.9 * t),
        l = r * (1.9 - 0.5 * t) * (0.85 + 0.3 * R()),
        side = norm(cross(d, UP)),
        gc = mix(hex("#5f7060"), hex("#7f8a6a"), R());
      let p = along(c, d, r * 0.15);
      const seg = fine ? 5 : 2;
      for (let k = 0; k < seg; k++) {
        const w = (u: number) => 0.13 * r * 2 * (1 - Math.pow(u, 1.7)) + 0.003,
          e = along(p, along(d, UP, -0.55 * (k / seg) * (1 - t)), l / seg),
          nn = norm(along(UP, d, -0.4)),
          [w0, w1] = [w(k / seg), w((k + 1) / seg)],
          c0 = tone(gc, 0.75 + 0.35 * (k / seg));
        // a leaf with a keel: two faces
        for (const s of [-1, 1]) face(m, [along(p, UP, -w0 * 0.3), along(e, UP, -w1 * 0.3), along(e, side, s * w1), along(p, side, s * w0)], norm(along(nn, side, -s * 0.5)), [tone(c0, 0.8), tone(c0, 0.86), tone(c0, 1.15), tone(c0, 1.1)]);
        p = e;
      }
    }
  } else if (kind === "lavender") {
    const n = Math.round(46 * many + 3),
      fl = pick(R, ["#6f6488", "#7a6a90", "#64608a"].map(hex));
    for (let i = 0; i < n; i++) {
      const a = R() * 6.283,
        o = Math.sqrt(R()),
        b: V3 = [c[0] + Math.cos(a) * o * r * 0.6, c[1], c[2] + Math.sin(a) * o * r * 0.6],
        t = shoot(S, lv, b, turn(a, 0.55 * o + 0.08, 1), r * (1.1 + 0.5 * R()), SAGE, 0.05 * big, fine ? 9 : 5, 0.45);
      const d = turn(a, 0.35 * o, 1),
        e = along(t, d, r * 0.55);
      pole(m, t, e, 0.0035, 0.0035, hex("#6c755a"), 3);
      for (let k = 0; k < (fine ? 7 : 2); k++) leafAt(lv, R, along(e, d, (k - 3) * 0.014), turn(R() * 6.283, 1, 0.3), 0.026 * big, 0, { top: tone(fl, 1.2), mid: fl, under: tone(fl, 0.7), pale: tone(fl, 1.4) }, 0.35, 1, 0.4 + 0.08 * k, 1.6);
    }
  } else {
    // basil, sage or a geranium that hangs over its rim
    const trail = kind === "trailing",
      G = kind === "sage" ? SAGE : kind === "basil" ? BASIL : HERB,
      n = Math.round((trail ? 34 : 40) * many + 4),
      fl = pick(R, ["#9c3b30", "#b0626e", "#b8a88c", "#a8622f"].map(hex));
    for (let i = 0; i < n; i++) {
      const a = R() * 6.283,
        o = Math.sqrt(R()),
        b: V3 = [c[0] + Math.cos(a) * o * r * 0.65, c[1], c[2] + Math.sin(a) * o * r * 0.65],
        t = shoot(S, lv, b, turn(a, trail ? 1.1 : 0.8 * o + 0.1, trail ? 0.75 : 1), r * (1.0 + 0.7 * R()) * (trail ? 1.15 : 1 - 0.3 * o), G, (kind === "sage" ? 0.055 : 0.062) * big, fine ? 13 : 6, kind === "sage" ? 0.7 : 1.35, trail ? -0.55 : 0.25);
      if (trail && R() < 0.55) for (let k = 0; k < (fine ? 7 : 2); k++) leafAt(lv, R, along(t, [R() - 0.5, R() * 0.7, R() - 0.5], 0.06), turn(a, 1, 0.8), 0.034 * big, 0, { top: tone(fl, 1.2), mid: fl, under: tone(fl, 0.65), pale: tone(fl, 1.3) }, 0.3, 1, 0.4 + 0.6 * R(), 1.7);
    }
  }
}

/** Clay pots by a door or on a step, each with something growing in it. `n` how many, 1 to 7. */
export const pots: Model = (seed, P) => {
  const S = start(seed, P, 3401),
    { m, R, detail } = S,
    lv = new Mesh("foliage"),
    n = clamp(Math.round(num(P, "n", 3)), 1, 9),
    kinds = ["lemon", "trailing", "lavender", "basil", "sage", "aloe"],
    at = Math.floor(R() * 6),
    put: { x: number; z: number; r: number }[] = [];
  for (let i = 0; i < n; i++) {
    const kind = i === 0 && R() < 0.6 ? "lemon" : kinds[(at + i * 5 + Math.floor(R() * 2)) % 6],
      r = kind === "lemon" ? 0.21 + 0.05 * R() : 0.1 + 0.1 * R();
    // the big ones stand at the back; none stands in another
    let x = 0,
      z = 0;
    for (let k = 0; k < 40; k++) {
      z = (R() - 0.5) * (0.5 + 0.36 * n) * (i ? 1 : 0.3);
      x = (i ? 0.05 + 0.34 * R() * Math.min(1, n / 3) : 0) + (r < 0.15 ? 0.12 : 0);
      if (put.every((q) => Math.hypot(q.x - x, q.z - z) > (q.r + r) * 1.12)) break;
    }
    put.push({ x, z, r });
    const col = tone(pick(R, CLAY), 0.86 + 0.26 * R()),
      h = r * (1.55 + 0.4 * R()),
      waist = R() < 0.3,
      sq = detail === 2 ? 18 : 8,
      prof: [number, number][] = waist
        ? [[0.62, 0], [0.7, 0.06], [0.52, 0.16], [0.8, 0.45], [0.95, 0.78], [1.06, 0.84], [1.06, 0.98], [0.93, 0.98], [0.86, 0.86], [0, 0.86]]
        : [[0.66, 0], [0.8, 0.4], [0.93, 0.76], [1.04, 0.77], [1.07, 0.97], [0.95, 0.98], [0.89, 0.86], [0, 0.86]];
    lathe(m, [x, 0, z], prof.map(([a, b]) => [a * r, b * h]), col, sq, 0.12);
    // lime has come through the clay, and the foot is damp
    if (detail === 2) for (let q = 0; q < 9; q++) {
      const a = R() * 6.283,
        y = h * (0.1 + 0.55 * R()),
        rr = r * lerp(0.68, 0.9, y / h) + 0.002,
        w = 0.06 + 0.1 * R(),
        g = (u: number, v: number): V3 => [x + Math.cos(a + u) * rr * (1 + 0.16 * v), y + v * h * 0.5 * r, z + Math.sin(a + u) * rr * (1 + 0.16 * v)];
      if (!waist) face(m, [g(-w, -0.2), g(w, -0.25), g(w * 0.6, 0.3), g(-w * 0.7, 0.22)], norm([Math.cos(a), -0.1, Math.sin(a)]), mix(col, hex("#b9ab95"), 0.35));
    }
    lathe(m, [x, h * 0.87, z], [[r * 0.9, 0], [0.001, 0.012]], hex("#3f342a"), sq);
    if (detail === 0) blob(m, [x, h + r * 1.1, z], r * 1.15, HERB.mid, 6);
    else plant(S, lv, [x, h * 0.87, z], r, kind);
  }
  return whole(S, lv);
};

/**
 * A full sack lying down: slack cloth, sewn flat across both ends, so its corners stick out. `u` is
 * half its length and `v` half its width, as vectors; `h` half its height.
 */
function sack(S: Site, c: V3, u: V3, v: V3, h: number, col: V3) {
  const { m, detail } = S,
    k = S.R() * 50,
    [nt, na] = [[4, 6], [6, 8], [14, 18]][detail],
    up = norm(cross(v, u)),
    y = up[1] < 0 ? mul(up, -1) : up,
    P = (i: number, j: number): V3 => {
      const t = (i / nt) * 2 - 1,
        a = (j / na) * 6.2832,
        [ca, sa] = [Math.cos(a), Math.sin(a)],
        hh = h * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 3.2)), 0.6) + 0.006,
        // the grain settles: flat below, and lumpy
        lump = 1 + 0.16 * (drift(k, t * 1.6, a * 0.9) - 0.5),
        crease = 1 - 0.05 * Math.abs(Math.sin(a * 4 + k)) * Math.pow(Math.abs(t), 3);
      return along(along(along(c, u, t * (1 - 0.04 * ca * ca)), v, Math.sign(ca) * Math.pow(Math.abs(ca), 0.75) * (0.86 + 0.14 * (1 - t * t)) * lump * crease), y, (sa < 0 ? 0.72 : 1) * Math.sign(sa) * Math.pow(Math.abs(sa), 0.85) * hh * lump);
    },
    id: number[][] = [];
  for (let i = 0; i <= nt; i++) id.push(Array.from({ length: na }, (_, j) => {
    const p = P(i, j),
      n = norm(cross(sub(P(Math.min(nt, i + 1), j), P(Math.max(0, i - 1), j)), sub(P(i, j + 1), P(i, j - 1)))),
      out = sub(p, along(c, u, (i / nt) * 2 - 1));
    return m.v(p, tone(col, 0.9 + 0.16 * drift(k + 3, i * 0.7, j * 0.6) - (i === 0 || i === nt ? 0.2 : 0)), n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? mul(n, -1) : n, 0, 1);
  }));
  for (let i = 1; i <= nt; i++) for (let j = 0; j < na; j++) m.quad(id[i - 1][j], id[i - 1][(j + 1) % na], id[i][(j + 1) % na], id[i][j]);
}

/** Wares for a basket or a board: `kind` by name, heaped in a round of radius r. */
function heap(S: Site, c: V3, r: number, kind: string) {
  const { m, R, detail } = S,
    fine = detail === 2;
  if (detail === 0) return blob(m, along(c, UP, 0.02), r * 0.95, pick(R, ["#a05c34", "#8f3c30", "#74803f", "#ae8e48", "#9a6c40"].map(hex)), 5, [1, 0.6, 1]);
  if (kind === "spice") {
    // a cone of ground spice, with its scoop
    lathe(m, c, [[r * 0.95, 0], [r * 0.6, r * 0.36], [r * 0.25, r * 0.7], [0.004, r * 0.84]], pick(R, ["#9a5a2c", "#a8843c", "#7a3426", "#6f6a3c", "#8a6a4a"].map(hex)), fine ? 16 : 7, 0.12);
    if (fine) box(m, along(c, [0.3, 1, 0.2], r * 0.55), [0.05, 0.025, 0.02], [-0.004, 0.012, 0], [0.01, 0, -0.02], WOOD[3]);
    return;
  }
  const g = kind === "cheese" ? 0.13 : kind === "loaf" ? 0.062 : fine ? 0.038 : 0.075,
    col = kind === "cheese" ? hex("#b39a62") : kind === "loaf" ? hex("#9a6c40") : pick(R, ["#a05c34", "#8f3c30", "#74803f", "#ae8e48", "#5f3d46", "#c0b08a", "#6a774c"].map(hex));
  if (kind === "cheese") {
    for (let i = 0; i < 3; i++) lathe(m, along(c, UP, i * 0.075), [[r * 0.72, 0], [r * 0.78, 0.02], [r * 0.78, 0.055], [r * 0.7, 0.072], [0.001, 0.072]], tone(col, 0.8 + 0.3 * R()), fine ? 16 : 7, 0.05);
    return;
  }
  for (let k = 0; k < (kind === "loaf" ? 2 : 3); k++) {
    const rr = r * (1 - 0.27 * k),
      n = Math.max(1, Math.round((3.1 * rr * rr) / (g * g * 4)));
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + k,
        q = Math.sqrt((i + 0.5) / n) * (rr - g * 0.6);
      if (k === 0 && kind !== "loaf" && q < r * 0.42) continue; // under the rest
      blob(m, [c[0] + Math.cos(a) * q, c[1] + g * (0.6 + (kind === "loaf" ? 1.1 : 1.3) * k) - 0.9 * g * k * Math.pow(q / r, 2), c[2] + Math.sin(a) * q], g * (0.92 + 0.16 * R()), tone(col, 0.78 + 0.4 * R()), fine ? 6 : 4, kind === "loaf" ? (R() < 0.5 ? [1.7, 0.85, 1] : [1, 0.85, 1.7]) : [1, 0.96, 1]);
    }
  }
}

/** A market stall: boards on trestles under a striped canvas, 3 m along z, facing +x. */
export const stall: Model = (seed, P) => {
  const S = start(seed, P, 3501),
    { m, R, detail } = S,
    cloth = new Mesh("foliage", true),
    lv = new Mesh("foliage"),
    fine = detail === 2,
    L = num(P, "long", 3),
    back = -0.75,
    front = 0.62,
    hb = 2.5 + 0.2 * R(),
    fall = 0.38 + 0.12 * R(),
    [c1, c2] = [pick(R, ["#8a4c3e", "#5a6e60", "#586876", "#a07c4c", "#7d5a4a"].map(hex)), hex("#bfb397")],
    plain = R() < 0.3,
    trade = pick(R, ["fruit", "spice", "bread", "pottery", "flowers"]),
    wood = () => tone(pick(R, WOOD), 0.84 + 0.3 * R());
  // four poles, two rails, a brace or two
  for (const z of [-L / 2 + 0.06, L / 2 - 0.06]) {
    pole(m, [back, 0, z], [back + 0.02, hb + 0.06, z], 0.038, 0.032, wood(), fine ? 8 : 5);
    pole(m, [front, 0, z], [front, hb - fall * 0.92 - 0.02, z], 0.036, 0.03, wood(), fine ? 8 : 5);
    pole(m, [back, hb - 0.02, z], [front + 0.1, hb - fall * 0.95 - 0.02, z], 0.024, 0.024, wood(), 5);
    if (detail > 0) pole(m, [back + 0.02, 1.55, z], [back + 0.55, hb - 0.2, z], 0.018, 0.018, wood(), 4);
    if (fine) for (const [x, y] of [[back, hb - 0.03], [front, hb - fall * 0.93 - 0.09]]) for (let q = 0; q < 3; q++) pole(m, [x, y + q * 0.022, z - 0.045], [x, y + q * 0.022 + 0.008, z + 0.045], 0.043, 0.043, tone(hex("#a08d66"), 0.8 + 0.2 * R()), 7);
  }
  if (detail === 0) face(m, [[back, hb, -L / 2], [front + 0.2, hb - fall, -L / 2], [front + 0.2, hb - fall, L / 2], [back, hb, L / 2]], norm([fall, 1.4, 0]), mix(c1, c2, 0.5));
  else awning(S, cloth, (s, y, o = 0) => [back - 0.07 + o, y, s], [0, 0, 1], [1, 0, 0], -L / 2 - 0.1, L / 2 + 0.1, hb + 0.05, front - back + 0.28, fall, plain ? c2 : c1, c2, false);
  // the counter: boards on two trestles, with a cloth hung over the front
  const y = 0.84,
    nb = fine ? 5 : 2;
  for (let i = 0; i < nb; i++) {
    const x = lerp(-0.42, 0.5, (i + 0.5) / nb);
    box(m, [x, y, 0.02 * (R() - 0.5)], [0.46 / nb - 0.004, 0, 0], [0, 0.018, 0], [0, 0.004 * (R() - 0.5), L / 2 - 0.12 + 0.05 * R()], wood());
  }
  for (const z of [-L / 2 + 0.5, L / 2 - 0.5]) {
    beam(m, [-0.42, y - 0.05, z], [0.48, y - 0.05, z], 0.07, 0.07, wood());
    for (const x of [-0.36, 0.42]) for (const s of [-1, 1]) beam(m, [x, 0, z + s * 0.22], [x, y - 0.06, z + s * 0.03], 0.045, 0.055, wood());
    if (detail > 0) beam(m, [-0.36, 0.3, z], [0.42, 0.3, z], 0.035, 0.05, wood());
  }
  const drape = pick(R, CLOTH),
    folds = fine ? 90 : detail === 1 ? 14 : 2;
  for (let i = 0; i < folds; i++) {
    const [z0, z1] = [lerp(-L / 2 + 0.14, L / 2 - 0.14, i / folds), lerp(-L / 2 + 0.14, L / 2 - 0.14, (i + 1) / folds)],
      w = (z: number, v: number) => 0.525 + v * (0.02 * Math.sin(z * 13 + seed) + 0.009 * Math.sin(z * 29)),
      hem = (z: number) => 0.3 + 0.05 * Math.sin(z * 3 + seed),
      sl = (w(z1, 1) - w(z0, 1)) / (z1 - z0),
      nn = norm([1, 0.05, -sl]);
    for (const [k, v0, v1] of [[1, 0, 1], [-1, 0, 1]] as const) face(m, [[w(z0, v1), hem(z0), z0], [w(z1, v1), hem(z1), z1], [w(z1, v0), y + 0.02, z1], [w(z0, v0), y + 0.02, z0]], mul(nn, k), tone(drape, k > 0 ? 1.12 : 0.6));
  }
  // what is for sale
  if (trade === "pottery" || trade === "flowers")
    for (let z = -L / 2 + 0.3; z < L / 2 - 0.2; ) {
      const r = 0.07 + 0.07 * R(),
        x = 0.05 + 0.5 * (R() - 0.5),
        c = tone(pick(R, trade === "flowers" ? CLAY : ["#9a5f46", "#a9714f", "#8d8470", "#5f6d66", "#56646e"].map(hex)), 0.85 + 0.25 * R());
      z += r;
      if (trade === "pottery") lathe(m, [x, y + 0.018, z], pick(R, JARS).map(([a, b]) => [a * r, b * r]), c, fine ? 14 : detail === 1 ? 6 : 4, 0.08);
      else {
        lathe(m, [x, y + 0.018, z], [[0.7 * r, 0], [r, 1.5 * r], [0.85 * r, 1.45 * r], [0, 1.4 * r]], c, fine ? 12 : detail === 1 ? 6 : 4, 0.08);
        if (detail > 0) plant(S, lv, [x, y + 0.018 + 1.4 * r, z], r, pick(R, ["trailing", "lavender", "basil", "sage"]));
      }
      z += r + (trade === "flowers" ? 0.06 : 0.03);
    }
  else
    for (let z = -L / 2 + 0.36, i = 0; z < L / 2 - 0.25; i++) {
      const r = 0.17 + 0.05 * R(),
        kind = trade === "bread" ? (R() < 0.7 ? "loaf" : "cheese") : trade === "spice" ? (R() < 0.8 ? "spice" : "fruit") : "fruit";
      z += r * 0.95;
      if (z + r > L / 2 - 0.14) break;
      for (const x of [-0.2, 0.26]) {
        const c: V3 = [x + 0.04 * (R() - 0.5), y + 0.018, z + 0.05 * (R() - 0.5)];
        if (kind === "cheese") heap(S, c, r, kind);
        else {
          if (detail > 0) basket(S, c, r, 0.13, false);
          else lathe(m, c, [[r * 0.8, 0], [r, 0.13]], hex("#7d6848"), 5);
          if (detail > 0) lathe(m, along(c, UP, 0.09), [[r * 0.93, 0], [0.001, 0.01]], hex("#4a3e2e"), fine ? 14 : 7);
          heap(S, along(c, UP, 0.1), r * 0.88, x < 0 && R() < 0.3 ? "fruit" : kind);
        }
      }
      z += r * 0.95 + 0.04;
    }
  // a sack and a spare basket on the ground beside it
  const e = (R() < 0.5 ? -1 : 1) * (L / 2 - 0.32);
  sack(S, [back + 0.3, 0.09, e], [0.06, 0, 0.34], [0.2, 0, -0.035], 0.12, hex("#7f735c"));
  if (detail > 0) {
    sack(S, [back + 0.3, 0.25, e + 0.03], [-0.05, 0, 0.33], [0.19, 0, 0.03], 0.11, hex("#8b7e66"));
    basket(S, [front + 0.02, 0, -e * 0.62], 0.2, 0.24, false);
    heap(S, [front + 0.02, 0.16, -e * 0.62], 0.17, "fruit");
  }
  return whole(S, cloth, lv);
};

/** A stone basin on a wall with a spout above it. Its back is the wall, at x = 0; about 1.1 m deep. */
export const fountain: Model = (seed, P) => {
  const S = start(seed, P, 3601),
    { m, R, detail } = S,
    water = new Mesh("water"),
    fine = detail === 2,
    W = num(P, "wide", 1.5 + 0.7 * R()),
    round = R() < 0.55,
    crown = pick(R, ["arch", "gable", "flat"]),
    H = 2.0 + 0.5 * R(),
    rim = 0.62 + 0.1 * R(),
    D = 0.72 + 0.15 * R(),
    spouts = W > 1.95 ? 2 : 1,
    base = pick(R, PALE),
    st = (c = base) => tone(mix(c, pick(R, PALE), 0.35), 0.9 + 0.2 * R()),
    // green where it is always wet: below each spout, at the foot, along the water
    wet = (c: V3, y: number, z: number, x = 0) => mix(c, mix(DAMP, hex("#3f4a33"), 0.4), clamp(0.75 * Math.exp(-Math.pow(y / 0.28, 2)) + (x < 0.2 ? 0.6 * Math.exp(-Math.pow(((Math.abs(z) - (spouts > 1 ? W / 4 : 0)) / 0.22), 2)) * (y > rim && y < rim + 0.62 ? 1 : 0) : 0)) * (0.5 + 0.6 * drift(seed + 9, z / 0.3 + x, y / 0.2)));
  // the slab behind, in courses of dressed stone
  const top = (z: number) => H + (crown === "arch" ? 0.42 * W * Math.sqrt(Math.max(0, 1 - Math.pow(z / (W / 2), 2))) : crown === "gable" ? 0.5 * (W / 2 - Math.abs(z)) : 0),
    rows = fine ? 7 : 4;
  for (let j = 0; j < rows; j++) {
    const [y0, y1] = [(j / rows) * H, ((j + 1) / rows) * H],
      cut = j % 2 ? [-W / 2, -W / 6, W / 6, W / 2] : [-W / 2, 0, W / 2];
    for (let i = 1; i < cut.length; i++) {
      const c = st(),
        g = 0.005;
      const o = 0.16 + 0.012 * R(),
        [za, zb] = [cut[i - 1] + g, cut[i] - g];
      box(m, [o / 2 - 0.002, (y0 + y1) / 2, (za + zb) / 2], [o / 2 - 0.002, 0, 0], [0, (y1 - y0) / 2 - g, 0], [0, 0, (zb - za) / 2], tone(c, 0.9));
      const [ny, nz] = fine ? [5, Math.max(4, Math.round((zb - za) / 0.07))] : [1, 2],
        worn = (y: number, z: number): V3 => {
          const streak = drift(seed + 13, z / 0.09, y / 1.4) * smooth(0.25, 0.9, y / H);
          return wet(mix(tone(c, 0.92 + 0.16 * drift(seed + 11, z / 0.22, y / 0.18)), hex("#77736a"), 0.42 * streak), y, z);
        };
      for (let a = 0; a < ny; a++) for (let b = 0; b < nz; b++) {
        const q = [[a, b], [a, b + 1], [a + 1, b + 1], [a + 1, b]].map(([p, r]): V3 => [o, lerp(y0 + g, y1 - g, p / ny), lerp(za, zb, r / nz)]);
        face(m, q, [1, 0, 0], q.map((p) => worn(p[1], p[2])));
      }
    }
  }
  if (crown !== "flat") {
    const n = fine ? 18 : 6;
    for (let i = 0; i < n; i++) {
      const [z0, z1] = [lerp(-W / 2, W / 2, i / n), lerp(-W / 2, W / 2, (i + 1) / n)],
        c = tone(base, 0.98);
      face(m, [[0.16, H, z0], [0.16, H, z1], [0.16, top(z1), z1], [0.16, top(z0), z0]], [1, 0, 0], c);
      const nn = norm([0, z1 - z0, -(top(z1) - top(z0))]);
      box(m, [0.1, (top(z0) + top(z1)) / 2 + 0.03, (z0 + z1) / 2], [0.13, 0, 0], mul(nn, 0.035), mul(sub([0, top(z1), z1], [0, top(z0), z0]), 0.5), st());
    }
    // a shell cut in the stone under it
    if (detail > 0) {
      const q = fine ? 11 : 5,
        cy = H + 0.04,
        r = Math.min(0.2 * W, (top(0) - H) * 0.8);
      for (let i = 0; i < q; i++) {
        const a = Math.PI * ((i + 0.5) / q),
          t: V3 = [0.17, cy + Math.sin(a) * r, Math.cos(a) * r];
        pole(m, [0.165, cy, 0], t, 0.008, (r * 1.45) / q, tone(base, 0.95 + 0.14 * R()), fine ? 7 : 4);
      }
    }
  }
  box(m, [0.11, H - 0.02, 0], [0.13, 0, 0], [0, 0.05, 0], [0, 0, W / 2 + 0.05], tone(base, 1.05));
  // the basin: its outline goes from the wall round to the wall
  const nb = round ? (fine ? 26 : 10) : 3,
    line = (o: number): V3[] => (round ? Array.from({ length: nb + 1 }, (_, i) => { const a = -Math.PI / 2 + Math.PI * (i / nb); return [0.12 + Math.cos(a) * (D + o), 0, Math.sin(a) * (W / 2 + 0.06 + o)] as V3; }) : [[0.12, 0, -W / 2 - 0.06 - o], [0.12 + D + o, 0, -W / 2 - 0.06 - o], [0.12 + D + o, 0, W / 2 + 0.06 + o], [0.12, 0, W / 2 + 0.06 + o]]),
    prof: [number, number][] = [[0.1, 0], [0.1, 0.1], [0.0, 0.15], [-0.03, 0.3], [0.0, rim - 0.16], [0.07, rim - 0.1], [0.08, rim - 0.02], [0.05, rim], [-0.09, rim], [-0.11, rim - 0.03], [-0.12, rim - 0.3]],
    lines = prof.map(([o, y]) => {
      const l = line(o);
      // long sides are cut up, so that the damp and the wear can show
      const out: V3[] = [];
      for (let i = 0; i < l.length; i++) {
        if (i) for (let k = 1, q = round ? 1 : fine ? 8 : 2; k <= q; k++) out.push([...mix(l[i - 1], l[i], k / q)] as V3);
        else out.push(l[i]);
      }
      return out.map((p) => [p[0], y - (y === rim ? 0.02 * Math.exp(-Math.pow(p[2] / 0.25, 2)) : 0), p[2]] as V3);
    }),
    joint = round ? Math.max(2, Math.round(nb / 6)) : fine ? 8 : 2;
  for (let j = 1; j < lines.length; j++)
    for (let i = 1; i < lines[0].length; i++) {
      const q = [lines[j - 1][i - 1], lines[j - 1][i], lines[j][i], lines[j][i - 1]],
        t = norm(sub(q[1], q[0])),
        u = norm(sub(q[3], q[0])),
        nn = norm(cross(t, u)),
        o = clamp(j < 8 ? 1 : -1, -1, 1),
        mid = mul(add(q[0], q[2]), 0.5),
        want: V3 = j === 8 ? UP : norm([(mid[0] - 0.12) * o, 0.001, mid[2] * o]),
        n = nn[0] * want[0] + nn[1] * want[1] + nn[2] * want[2] < 0 ? mul(nn, -1) : nn,
        c = tone(base, (0.93 + 0.12 * drift(seed + 5, Math.floor(i / joint) * 3.7, 1)) * (j >= 9 ? 0.6 : 1));
      face(m, q, n, q.map((p) => wet(j >= 9 ? mix(c, hex("#4a5540"), 0.5) : c, p[1], p[2], p[0])));
    }
  // the water in it, and what falls
  const wy = rim - 0.09,
    pool = lines[9].map((p) => [p[0], wy, p[2]] as V3),
    hub: V3 = [0.12 + D * 0.4, wy, 0],
    wc = hex("#5f7a78");
  for (let i = 1; i < pool.length; i++) face(water, [hub, pool[i - 1], pool[i]], UP, [tone(wc, 1.1), tone(wc, 0.75), tone(wc, 0.75)]);
  face(m, [[0.1, 0.32, -W / 2], [0.1 + D * 0.8, 0.32, -W / 2], [0.1 + D * 0.8, 0.32, W / 2], [0.1, 0.32, W / 2]], UP, hex("#3f4a42"));
  for (const z of spouts > 1 ? [-W / 4, W / 4] : [0]) {
    const sy = rim + 0.55;
    // a rosette of leaves cut in a round boss, and a bronze pipe
    lathe2(m, [0.16, sy, z], [[0.17, 0], [0.17, 0.035], [0.155, 0.045], [0.145, 0.03], [0.05, 0.03], [0.045, 0.06], [0.001, 0.07]], tone(base, 1.0), fine ? 24 : 8);
    if (fine) for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283, P3 = (r: number, x: number): V3 => [x, sy + Math.sin(a) * r, z + Math.cos(a) * r], c = tone(base, 0.96 + 0.1 * R()); pole(m, P3(0.045, 0.192), P3(0.1, 0.2), 0.01, 0.028, c, 7); pole(m, P3(0.1, 0.2), P3(0.142, 0.19), 0.028, 0.004, c, 7); }
    const bronze = hex("#5c6a58");
    bent(m, [[0.18, sy, z], [0.3, sy + 0.012, z], [0.37, sy - 0.012, z], [0.4, sy - 0.05, z]], 0.021, bronze, fine ? 8 : 5);
    pole(m, [0.4, sy - 0.05, z], [0.402, sy - 0.066, z], 0.027, 0.027, tone(bronze, 1.2), fine ? 8 : 5);
    // the stream: it narrows as it falls, then breaks up
    const q = fine ? 14 : 5,
      P2 = (t: number): V3 => [0.402 + 0.09 * t, lerp(sy - 0.06, wy, t * t * 0.75 + t * 0.25), z];
    for (let i = 0; i < q; i++) pole(water, P2(i / q), P2((i + 1) / q), 0.021 - 0.007 * (i / q), 0.021 - 0.007 * ((i + 1) / q), mix(hex("#a9bdbd"), hex("#dfe9e6"), 0.25 + 0.6 * (i / q) + 0.12 * R()), fine ? 6 : 4);
    if (fine) for (let i = 0; i < 26; i++) {
      const a = R() * 6.283,
        r = 0.03 + 0.1 * R() * R();
      blob(water, [0.492 + Math.cos(a) * r, wy + 0.05 * R() * (1 - r * 5), z + Math.sin(a) * r], 0.005 + 0.007 * R(), hex("#dfe9e6"), 4);
    }
    // rings on the pool
    if (fine) for (const [r0, r1, k] of [[0.05, 0.075, 1.6], [0.12, 0.135, 1.35], [0.2, 0.21, 1.2]]) for (let i = 0; i < 20; i++) {
      const [a, b] = [(i / 20) * 6.283, ((i + 1) / 20) * 6.283],
        g = (an: number, r: number): V3 => [0.492 + Math.cos(an) * r, wy + 0.004, z + Math.sin(an) * r];
      face(water, [g(a, r0), g(b, r0), g(b, r1), g(a, r1)], UP, tone(wc, k));
    }
  }
  // a jar left to fill, or a pail
  if (detail > 0) {
    const s = R() < 0.5 ? -1 : 1;
    if (R() < 0.6) lathe(m, [0.42 + 0.2 * R(), 0, s * (W / 2 + 0.36)], JARS[0].map(([a, b]) => [a * 0.17, b * 0.19]), tone(pick(R, CLAY), 0.95), fine ? 16 : 7, 0.1);
    else {
      const c: V3 = [0.5, 0, s * (W / 2 + 0.34)];
      lathe(m, c, [[0.115, 0], [0.145, 0.24], [0.13, 0.24], [0.105, 0.03], [0, 0.03]], WOOD[0], fine ? 14 : 7, 0.4);
      for (const y of [0.05, 0.19]) lathe(m, along(c, UP, y), [[0.121 + 0.125 * y, 0], [0.125 + 0.125 * y, 0.022]], IRON, fine ? 14 : 7);
      bent(m, Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (i / 8); return [c[0], 0.22 + 0.16 * Math.sin(a), c[2] + 0.145 * Math.cos(a)] as V3; }), 0.006, IRON, 4);
    }
  }
  return whole(S, water);
};

/** `lathe`, turned to face +x. */
function lathe2(m: Mesh, c: V3, prof: [number, number][], col: V3, n: number) {
  const t = new Mesh("solid");
  lathe(t, [0, 0, 0], prof, col, n);
  const q = t.done(),
    id: number[] = [];
  for (let i = 0; i < q.positions.length; i += 3) id.push(m.v([c[0] + q.positions[i + 1], c[1] + q.positions[i], c[2] - q.positions[i + 2]], [q.colors[i], q.colors[i + 1], q.colors[i + 2]], [q.normals![i + 1], q.normals![i], -q.normals![i + 2]], 0, 1));
  for (let i = 0; i < q.indices!.length; i += 3) m.tri(id[q.indices![i]], id[q.indices![i + 2]], id[q.indices![i + 1]]);
}

/** A spoked wheel in the plane across `z`: felloes, an iron tyre, a turned hub. */
function wheel(S: Site, c: V3, r: number, lean: number, wood: V3) {
  const { m, R, detail } = S,
    fine = detail === 2,
    n = fine ? 30 : detail === 1 ? 14 : 8,
    ax = norm([0, lean, 1]),
    e2 = norm(cross(ax, [1, 0, 0])),
    P = (a: number, q: number, o: number): V3 => along(along(c, [1, 0, 0], Math.cos(a) * q, e2, Math.sin(a) * q), ax, o),
    w = 0.028;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * 6.2832, ((i + 1) / n) * 6.2832],
      rad = (k: number): V3 => norm(sub(P((a + b) / 2, 1, 0), c)).map((x) => x * k) as V3,
      cc = tone(wood, 0.86 + 0.2 * drift(S.seed + 3, Math.floor((i / n) * 6) * 2.3, 1) + (Math.floor((i / n) * 6) !== Math.floor(((i + 1) / n) * 6) ? -0.2 : 0));
    face(m, [P(a, r, -w), P(b, r, -w), P(b, r, w), P(a, r, w)], rad(1), tone(IRON, 1.5));
    if (detail === 0) continue;
    face(m, [P(a, r - 0.075, -w), P(b, r - 0.075, -w), P(b, r - 0.075, w), P(a, r - 0.075, w)], rad(-1), tone(cc, 0.7));
    for (const s of [-1, 1]) {
      face(m, [P(a, r - 0.075, s * w), P(b, r - 0.075, s * w), P(b, r - 0.012, s * w), P(a, r - 0.012, s * w)], mul(ax, s), cc);
      face(m, [P(a, r - 0.012, s * w), P(b, r - 0.012, s * w), P(b, r, s * w), P(a, r, s * w)], mul(ax, s), tone(IRON, 1.3));
    }
  }
  const sp = detail === 0 ? 6 : 10,
    a0 = R();
  for (let i = 0; i < sp; i++) {
    const a = a0 + (i / sp) * 6.2832;
    beam(m, P(a, 0.05, 0), P(a, r - 0.07, 0), 0.026, 0.036, tone(wood, 0.9 + 0.2 * R()), ax);
  }
  pole(m, along(c, ax, -0.1), c, 0.05, 0.072, tone(wood, 0.8), fine ? 12 : 6);
  pole(m, c, along(c, ax, 0.1), 0.072, 0.05, tone(wood, 0.85), fine ? 12 : 6);
  if (detail > 0) for (const o of [-0.085, 0.07]) pole(m, along(c, ax, o), along(c, ax, o + 0.016), 0.062, 0.062, tone(IRON, 1.4), fine ? 12 : 6);
}

/** A two-wheeled handcart, its shafts toward +x. The seed loads it, and rests it level or tipped. */
export const handcart: Model = (seed, P) => {
  const S = start(seed, P, 3701),
    { m, R, detail } = S,
    fine = detail === 2,
    lv = new Mesh("foliage"),
    r = 0.46 + 0.1 * R(),
    tip = R() < 0.45 ? -0.22 - 0.06 * R() : 0, // shafts on the ground
    L = 1.35 + 0.25 * R(),
    W = 0.86,
    paint = R() < 0.4 ? tone(pick(R, ["#56707a", "#6b7a5c", "#8a5a42"].map(hex)), 0.9) : pick(R, WOOD),
    load = typeof P.load === "string" ? P.load : pick(R, ["sacks", "barrels", "crates", "hay", "none"]),
    ex = norm([Math.cos(tip), Math.sin(tip), 0]),
    ey: V3 = [-ex[1], ex[0], 0],
    // the bed's own frame: x along the shafts, y up from the axle
    B = (x: number, y: number, z: number): V3 => along(along([0, r, z], ex, x), ey, y),
    slat = (a: V3, b: V3, w: number, t: number, c: V3) => beam(m, B(...a), B(...b), w, t, c, ey),
    wd = () => tone(mix(pick(R, WOOD), paint, 0.25), 0.82 + 0.32 * R());
  for (const s of [-1, 1]) wheel(S, [0, r, s * (W / 2 + 0.13)], r, 0.03 * s, paint);
  pole(m, [0, r, -W / 2 - 0.2], [0, r, W / 2 + 0.2], 0.028, 0.028, tone(IRON, 1.3), fine ? 8 : 5);
  // the shafts run the whole length under the bed
  const reach = tip ? Math.min(L / 2 + 1.35, (r + 0.045) / Math.sin(-tip)) : L / 2 + 1.15,
    sh = 0.095;
  for (const s of [-1, 1]) {
    slat([-L / 2, sh, s * (W / 2 - 0.12)], [L / 2, sh, s * (W / 2 - 0.12)], 0.06, 0.075, tone(paint, 0.9));
    slat([L / 2, sh, s * (W / 2 - 0.12)], [reach * 0.98, tip ? 0.02 : sh + 0.05, s * (W / 2 - 0.16)], 0.045, 0.05, tone(paint, 0.95));
    if (!tip) pole(m, B(L / 2 + 0.05, sh, s * (W / 2 - 0.12)), [L / 2 + 0.1, 0, s * (W / 2 - 0.1)], 0.026, 0.022, tone(paint, 0.8), fine ? 7 : 4); // props
  }
  slat([reach * 0.9, tip ? 0.03 : sh + 0.045, -W / 2 + 0.14], [reach * 0.9, tip ? 0.03 : sh + 0.045, W / 2 - 0.14], 0.035, 0.035, tone(paint, 0.85));
  // floor boards, and slatted sides on stakes
  const nf = fine ? 9 : 4;
  for (let i = 0; i < nf; i++) slat([lerp(-L / 2, L / 2, (i + 0.5) / nf), sh + 0.05, -W / 2 + 0.02], [lerp(-L / 2, L / 2, (i + 0.5) / nf), sh + 0.05, W / 2 - 0.02], L / nf - 0.012, 0.022, wd());
  const hs = 0.34,
    fy = sh + 0.06;
  for (const s of [-1, 1]) {
    for (const q of detail > 0 ? [0.12, 0.26] : [0.2]) slat([-L / 2 - 0.02, fy + q * 1.1, s * (W / 2 + q * 0.12)], [L / 2 + 0.02, fy + q * 1.1, s * (W / 2 + q * 0.12)], detail > 0 ? 0.02 : 0.03, detail > 0 ? 0.095 : 0.24, wd());
    for (const x of [-L / 2 + 0.08, 0, L / 2 - 0.08]) slat([x, fy - 0.02, s * (W / 2 + 0.018)], [x, fy + hs, s * (W / 2 + 0.065)], 0.045, 0.03, tone(paint, 0.8));
  }
  for (const e of [-1, 1]) for (const q of detail > 0 ? [0.12, 0.26] : [0.2]) slat([e * (L / 2 + 0.01), fy + q * 1.1, -W / 2 - 0.02], [e * (L / 2 + 0.01), fy + q * 1.1, W / 2 + 0.02], 0.095, 0.02, wd());
  const y0 = fy + 0.01;
  if (load === "sacks")
    for (let i = 0; i < 7; i++) {
      // laid across the bed, two high, the last one along the top
      const row = i < 4 ? 0 : i < 6 ? 1 : 2,
        x = row === 0 ? lerp(-L / 2 + 0.2, L / 2 - 0.2, i / 3) : row === 1 ? (i - 4.5) * 0.44 : 0.04,
        tw = (R() - 0.5) * 0.24 + (row === 2 ? 1.2 : 0),
        u = norm(along([0, 0, 1], ex, tw));
      sack(S, B(x + 0.03 * (R() - 0.5), y0 + 0.105 + 0.165 * row, 0.05 * (R() - 0.5)), mul(u, 0.37 + 0.03 * R()), mul(norm(cross(u, ey)), 0.19), 0.115, tone(pick(R, ["#7f735c", "#8b7e66", "#746a55", "#857250"].map(hex)), 0.9 + 0.2 * R()));
    }
  else if (load === "barrels")
    for (const x of [-0.36, 0.1, 0.5].filter((q) => q < L / 2 - 0.12)) {
      const rr = 0.2 + 0.02 * R(),
        c = B(x, y0, 0.12 * (R() - 0.5)),
        wdd = tone(pick(R, WOOD), 0.95),
        h = 0.52 + 0.08 * R();
      lathe(m, c, [[rr * 0.84, 0], [rr * 0.96, h * 0.25], [rr, h * 0.5], [rr * 0.96, h * 0.75], [rr * 0.84, h], [rr * 0.78, h], [rr * 0.78, h - 0.03], [0, h - 0.03]], wdd, fine ? 18 : detail === 1 ? 8 : 5, 0.45);
      if (detail > 0) for (const q of [0.1, 0.3, 0.7, 0.9]) lathe(m, along(c, UP, h * q - 0.014), [[rr * (0.845 + 0.165 * Math.sin(Math.PI * q)), 0], [rr * (0.855 + 0.165 * Math.sin(Math.PI * q)), 0.028]], tone(IRON, 1.4), fine ? 18 : 8);
    }
  else if (load === "crates")
    for (let i = 0; i < 4; i++) {
      const up = i === 3 ? 1 : 0,
        [x, z] = [[-0.4, 0], [0.08, -0.16], [0.42, 0.14], [-0.2, 0.02]][i],
        [a, b, h] = [0.2, up ? 0.24 : i ? 0.2 : 0.33, 0.15],
        cy = y0 + h + 0.31 * up,
        tw = (R() - 0.5) * 0.3,
        u = norm(along(ex, [0, 0, 1], tw)),
        v = norm(cross(u, ey)),
        c = B(x, cy, z);
      box(m, c, mul(u, a - 0.02), mul(ey, h - 0.01), mul(v, b - 0.02), hex("#4d4437"));
      for (let q = 0; q < 3; q++) for (const s of [-1, 1]) {
        const hy = -h + (q + 0.5) * ((2 * h) / 3);
        box(m, along(along(c, ey, hy), u, s * a), mul(u, 0.011), mul(ey, h / 3 - 0.008), mul(v, b), wd());
        box(m, along(along(c, ey, hy), v, s * b), mul(u, a), mul(ey, h / 3 - 0.008), mul(v, 0.011), wd());
        box(m, along(along(c, ey, h), u, (q - 1) * a * 0.64), mul(u, a * 0.3), mul(ey, 0.011), mul(v, b), wd());
      }
    }
  else if (load === "hay" && detail > 0) {
    // forked up loose: stalks that lie every way, longer at the edges
    const n = fine ? 2600 : 320;
    lathe(m, B(0, y0, 0), [[0.5, 0], [0.47, 0.24], [0.28, 0.46], [0.01, 0.52]], hex("#6e6240"), 9);
    for (let i = 0; i < n; i++) {
      const a = R() * 6.283,
        q = Math.pow(R(), 0.5),
        h = 0.62 * (1 - q * q * 0.62) + 0.07 * (R() - 0.5),
        c = B(Math.cos(a) * q * (L / 2 + 0.04), y0 + h, Math.sin(a) * q * (W / 2 + 0.08)),
        f = R() * 6.283,
        d = norm([Math.cos(f), -0.5 * q + 0.7 * (R() - 0.5), Math.sin(f)]),
        s = norm(cross(d, UP)),
        l = (fine ? 0.1 : 0.17) * (0.7 + 0.8 * R()),
        w = fine ? 0.0042 : 0.013,
        cc = tone(pick(R, ["#8f8050", "#a08e58", "#7c7048", "#97884f"].map(hex)), 0.75 + 0.4 * R());
      face(m, [along(c, d, -l), along(along(c, s, w), UP, 0.01), along(c, d, l), along(along(c, s, -w), UP, 0.01)], norm(along(UP, [Math.cos(a), 0, Math.sin(a)], q)), cc);
    }
    pole(m, B(-0.3, y0 + 0.4, 0.1), B(0.6, y0 + 1.0, -0.12), 0.016, 0.014, tone(WOOD[1], 1), 6); // the fork's handle
  }
  return whole(S, lv);
};
