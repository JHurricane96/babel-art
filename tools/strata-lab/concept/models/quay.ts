// The small things round a fishing village that show people live there: a jetty, nets drying, washing
// on a line, crates, barrels, creels. Nets and washing are kind "foliage" with wind weights, so
// they move when the trees do.

import { Mesh, type V3, UP, add, along, clamp, cross, hex, lerp, mix, mul, norm, rng, sub, tone } from "./mesh";
import { type Site, beam, box, face, finish, pick, pole, site } from "./build";
import { basket, coil } from "./boat";
import { num } from "./tree";
import type { MeshData, Model, Params } from "./types";

const GREY = ["#8d877c", "#7f7a71", "#9a9489", "#746f66", "#83786a"].map(hex),
  ROPE = hex("#a08d66"),
  IRON = hex("#3a3633");
const start = (seed: number, P: Params, k: number): Site => {
  const R = rng(seed + k);
  return site(seed, R, clamp(Math.round(num(P, "detail", 1)), 0, 2), 0);
};

/** A jetty running out along +x from the shore. `long`, `wide`, `high` (the deck above the bed), in metres. */
export const jetty: Model = (seed, P) => {
  const S = start(seed, P, 1201),
    { m, R, detail } = S,
    L = num(P, "long", 9),
    W = num(P, "wide", 1.9),
    H = num(P, "high", 2.2),
    bays = Math.max(1, Math.round(L / 2.2)),
    wet = mix(hex("#4a453c"), hex("#454a33"), 0.5),
    sink = (x: number) => 0.05 * Math.sin(x * 0.7 + seed); // it has settled a little
  for (let i = 0; i <= bays; i++) {
    const x = 0.2 + (i / bays) * (L - 0.4);
    for (const sd of [-1, 1]) {
      const tall = i === bays || (i + (sd > 0 ? 1 : 0)) % 3 === 1 ? 0.75 : 0.06,
        a: V3 = [x + 0.07 * (R() - 0.5), 0, sd * (W / 2 + 0.05 + 0.08 * R())],
        b: V3 = [x, H + tall + 0.12 * R(), sd * (W / 2 - 0.02)],
        k = 0.45;
      // the post is dark and weedy where the water reaches
      pole(m, a, add(a, mul(sub(b, a), k)), 0.15, 0.135, wet, detail === 2 ? 9 : 5);
      pole(m, add(a, mul(sub(b, a), k)), b, 0.133, 0.115, tone(pick(R, GREY), 0.8), detail === 2 ? 9 : 5);
      if (detail === 2 && tall > 0.5) for (let q = 0; q < 3; q++) pole(m, along(b, UP, -0.36 + q * 0.035), along(b, UP, -0.33 + q * 0.035), 0.135, 0.135, tone(ROPE, 0.8 + 0.2 * R()), 9);
    }
    beam(m, [x, H - 0.17 + sink(x), -W / 2 - 0.12], [x, H - 0.17 + sink(x), W / 2 + 0.12], 0.14, 0.18, tone(GREY[3], 0.75));
    if (detail > 0) beam(m, [x, H * 0.38, -W / 2], [x, H - 0.3, W / 2], 0.07, 0.12, tone(GREY[3], 0.6));
  }
  for (const z of [-W * 0.38, 0, W * 0.38]) beam(m, [0, H - 0.06, z], [L, H - 0.06, z], 0.1, 0.1, tone(GREY[3], 0.7));
  const n = detail === 0 ? 1 : Math.round(L / (detail === 2 ? 0.2 : 0.5));
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n) * L;
    if (detail === 2 && i > 3 && R() < 0.02) continue; // one or two are gone
    const e = 0.07 * (R() - 0.5),
      tip = 0.012 * (R() - 0.5);
    box(m, [x, H + 0.02 + sink(x) + 0.008 * R(), e], [L / n / 2 - 0.009, 0, 0.012 * (R() - 0.5)], [0, 0.026, 0], [0, tip, W / 2 + 0.08 + 0.05 * R()], tone(pick(R, GREY), 0.8 + 0.34 * R()));
  }
  if (detail > 0) {
    // a ladder down at the end, a coil and a mooring rope
    const lz = -W / 2 - 0.12;
    for (const x of [L - 1.0, L - 0.58]) beam(m, [x, 0.35, lz], [x, H + 0.5, lz], 0.05, 0.06, tone(GREY[1], 0.8), [1, 0, 0]);
    for (let y = 0.55; y < H; y += 0.29) beam(m, [L - 1.0, y, lz], [L - 0.58, y, lz], 0.035, 0.04, tone(GREY[1], 0.85));
    coil(S, [L - 0.55, H + 0.05, W * 0.22], 0.19, ROPE);
  }
  return finish(S);
};

/** One strand of twine as a thin flat strip that faces out. */
function twine(m: Mesh, a: V3, b: V3, w: number, c: V3, n: V3, wa: number, wb: number) {
  const s = mul(norm(cross(sub(b, a), n)), w / 2),
    id = [m.v(sub(a, s), c, n, wa, 1), m.v(add(a, s), c, n, wa, 1), m.v(add(b, s), c, n, wb, 1), m.v(sub(b, s), c, n, wb, 1)];
  m.quad(id[0], id[1], id[2], id[3]);
}

/** Nets hung to dry on a rack of poles, along x. `long` in metres. */
export const netrack: Model = (seed, P) => {
  const S = start(seed, P, 1301),
    { m, R, detail } = S,
    L = num(P, "long", 5),
    H = 1.95,
    bays = Math.max(1, Math.round(L / 2.4)),
    net = new Mesh("foliage"),
    col = pick(R, ["#5d4a36", "#6b5a42", "#4a4a40", "#5c3f30"].map(hex)),
    wood = tone(pick(R, GREY), 0.8);
  for (let i = 0; i <= bays; i++) {
    const x = (i / bays - 0.5) * L;
    // a pair of crossed poles at each end of a bay
    pole(m, [x - 0.03, 0, -0.55], [x + 0.02, H + 0.22, 0.1], 0.05, 0.035, wood, 6);
    pole(m, [x + 0.05, 0, 0.55], [x, H + 0.2, -0.1], 0.05, 0.035, tone(wood, 0.92), 6);
    if (detail === 2) pole(m, [x - 0.035, H - 0.02, 0], [x + 0.055, H + 0.02, 0], 0.075, 0.075, ROPE, 7);
  }
  const rail = (x: number) => H + 0.06 - 0.04 * Math.sin((Math.PI * (x / L + 0.5) * bays) % Math.PI);
  for (let i = 0; i < bays; i++) pole(m, [(i / bays - 0.5) * L - 0.2, H + 0.05, 0], [((i + 1) / bays - 0.5) * L + 0.2, H + 0.07, 0], 0.045, 0.036, tone(wood, 1.05), 6);
  // the net goes over the rail and down both sides, in swags
  const cell = detail === 2 ? 0.1 : 0.26,
    nx = Math.round((L * 0.94) / cell),
    side = (sd: number, drop0: number) => {
      const ny = Math.round(drop0 / cell),
        ph = R() * 6,
        P3 = (i: number, j: number): V3 => {
          const u = i / nx,
            x = (u - 0.5) * L * 0.94,
            v = j / ny,
            low = drop0 * (0.82 + 0.18 * Math.sin(u * 9 + ph)),
            fold = 0.09 * Math.sin(u * 34 + ph) * v + 0.05 * Math.sin(u * 13 + ph * 2) * v;
          return [x + 0.05 * Math.sin(u * 21 + j * 0.3) * v, Math.max(0.06, rail(x) - low * v), sd * (0.05 + 0.24 * v) + fold];
        };
      for (let j = 0; j < ny; j++)
        for (let i = j % 2; i < nx; i += 2) {
          // diamonds: from each knot, down to the left and down to the right
          for (const di of [-1, 1]) {
            if (i + di < 0 || i + di > nx) continue;
            const a = P3(i, j),
              b = P3(i + di, j + 1);
            twine(net, a, b, detail === 2 ? 0.013 : 0.03, tone(col, 0.8 + 0.4 * R()), norm([0.2 * (R() - 0.5), 0.25, sd]), (0.5 * j) / ny, (0.5 * (j + 1)) / ny);
          }
        }
      // the foot rope with its floats
      for (let i = 0; i < nx; i++) {
        const a = P3(i, ny),
          b = P3(i + 1, ny);
        pole(m, a, b, 0.014, 0.014, ROPE, 4);
        if (i % (detail === 2 ? 5 : 3) === 2) pole(m, along(a, UP, -0.05), along(a, UP, 0.05), 0.045, 0.045, R() < 0.25 ? hex("#7a5a46") : hex("#94886f"), 7);
      }
    };
  if (detail > 0) (side(1, 1.45), side(-1, 1.15));
  else for (const sd of [-1, 1]) face(m, [[-L * 0.47, H, sd * 0.05], [L * 0.47, H, sd * 0.05], [L * 0.47, 0.6, sd * 0.28], [-L * 0.47, 0.6, sd * 0.28]], norm([0, 0.2, sd]), tone(col, 0.9));
  return finish(S, net.pos.length ? [net.done()] : []);
};

/** Washing on a line between two posts, along x. `long` in metres. */
export const washing: Model = (seed, P) => {
  const S = start(seed, P, 1401),
    { m, R, detail } = S,
    L = num(P, "long", 5.5),
    H = 2.05,
    cloth = new Mesh("foliage"),
    dyes = ["#b3ab9a", "#a89d88", "#8a8f90", "#7a5a48", "#5c6a70", "#9a8a5e", "#c0b9a8", "#6e5a5a"].map(hex),
    line = (x: number): V3 => [x, H - 0.24 * (1 - Math.pow((2 * x) / L, 2)), 0];
  for (const sd of [-1, 1]) {
    pole(m, [(sd * L) / 2 + sd * 0.05, 0, 0], [(sd * L) / 2, H + 0.12, 0], 0.055, 0.042, tone(GREY[1], 0.8), detail === 2 ? 8 : 5);
    if (detail > 0) pole(m, [(sd * L) / 2, H, 0], [(sd * L) / 2 + sd * 0.95, 0, 0.1], 0.012, 0.012, ROPE, 4);
  }
  const n = detail === 0 ? 1 : 18;
  for (let i = 0; i < n; i++) pole(m, line((i / n - 0.5) * L), line(((i + 1) / n - 0.5) * L), 0.012, 0.012, ROPE, 4);
  /** A piece of cloth hung from the line: `w0` wide at the top, `w1` at the foot, `h` long. */
  const hang = (x: number, w0: number, w1: number, h: number, c: V3, y0 = 0, x1 = x) => {
    const nx = detail === 2 ? 9 : 3,
      ny = detail === 2 ? 9 : 3,
      ph = R() * 6,
      f = 0.05 + 0.05 * R(),
      Q = (i: number, j: number): V3 => {
        const u = i / nx - 0.5,
          v = j / ny,
          px = lerp(x, x1, v) + u * lerp(w0, w1, v);
        return [px, line(px)[1] - y0 - h * v - 0.03 * Math.sin(Math.PI * (u + 0.5)) * (1 - v), f * v * Math.sin((u * w0 * 9) + ph + v * 1.2) + 0.1 * v * v];
      };
    for (const sd of [1, -1])
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < ny; j++) {
          const ps = [Q(i, j), Q(i + 1, j), Q(i + 1, j + 1), Q(i, j + 1)],
            soft = (a: number, b: number) => {
              const g = norm(cross(sub(Q(a + 0.5, b), Q(a - 0.5, b)), sub(Q(a, b + 0.5), Q(a, b - 0.5))));
              return mul(g, g[2] * sd > 0 ? 1 : -1);
            },
            ns = [soft(i, j), soft(i + 1, j), soft(i + 1, j + 1), soft(i, j + 1)],
            hem = j === ny - 1 || i === 0 || i === nx - 1 ? 0.93 : 1,
            id = ps.map((p, q) => cloth.v(along(p, ns[q], 0.003), tone(c, hem), ns[q], 0.75 * clamp((y0 + (h * (j + (q > 1 ? 1 : 0))) / ny) / 1.3), 1));
          cloth.quad(id[0], id[1], id[2], id[3]);
        }
  };
  let x = -L / 2 + 0.35;
  while (x < L / 2 - 0.5) {
    const c = tone(pick(R, dyes), 0.9 + 0.2 * R()),
      k = R(),
      room = L / 2 - 0.3 - x;
    if (k < 0.32 && room > 1.35) {
      hang(x + 0.62, 1.2, 1.18, 1.25 + 0.2 * R(), c); // a sheet
      x += 1.35;
    } else if (k < 0.66 && room > 0.95) {
      // a shirt, hung by the hem of its shoulders with the sleeves down
      hang(x + 0.42, 0.52, 0.6, 0.78, c);
      hang(x + 0.12, 0.17, 0.14, 0.56, tone(c, 0.94), 0.02, x + 0.05);
      hang(x + 0.72, 0.17, 0.14, 0.56, tone(c, 0.94), 0.02, x + 0.8);
      x += 1.0;
    } else if (k < 0.85) {
      hang(x + 0.22, 0.44, 0.42, 0.16, tone(c, 0.9)); // breeches: a waist and two legs
      hang(x + 0.11, 0.21, 0.17, 0.78, c, 0.15, x + 0.08);
      hang(x + 0.33, 0.21, 0.17, 0.78, c, 0.15, x + 0.37);
      x += 0.62;
    } else {
      hang(x + 0.18, 0.36, 0.35, 0.5, c); // a cloth
      x += 0.52;
    }
  }
  if (detail > 0) basket(S, [L * 0.12, 0, 0.75], 0.27, 0.3, false);
  return finish(S, [cloth.done()]);
};

function crate(S: Site, c: V3, w: number, h: number, d: number, turn: number, open: boolean) {
  const { m, R, detail } = S,
    a: V3 = [Math.cos(turn), 0, Math.sin(turn)],
    b: V3 = [-Math.sin(turn), 0, Math.cos(turn)],
    P = (x: number, y: number, z: number) => along(c, a, x, UP, y, b, z),
    col = tone(pick(R, [...GREY, hex("#857860"), hex("#756a57")]), 0.95),
    n = detail === 2 ? 4 : 2;
  if (detail === 0) return box(m, P(0, h / 2, 0), mul(a, w / 2), mul(UP, h / 2), mul(b, d / 2), col);
  box(m, P(0, h / 2, 0), mul(a, w / 2 - 0.03), mul(UP, h / 2 - (open ? 0.1 : 0.02)), mul(b, d / 2 - 0.03), tone(col, 0.35));
  for (let i = 0; i < n; i++) {
    const y = ((i + 0.5) / n) * h,
      hh = h / n / 2 - 0.012;
    for (const s of [-1, 1]) {
      box(m, P(0, y, s * (d / 2 - 0.01)), mul(a, w / 2), mul(UP, hh), mul(b, 0.012), tone(col, 0.8 + 0.35 * R()));
      box(m, P(s * (w / 2 - 0.01), y, 0), mul(a, 0.012), mul(UP, hh), mul(b, d / 2), tone(col, 0.8 + 0.35 * R()));
    }
    if (!open) box(m, P(0, h, ((i + 0.5) / n - 0.5) * d), mul(a, w / 2), mul(UP, 0.012), mul(b, d / n / 2 - 0.008), tone(col, 0.9 + 0.3 * R()));
  }
  for (const s of [-1, 1]) for (const t of [-1, 1]) box(m, P(s * (w / 2 - 0.05), h / 2, t * (d / 2 + 0.012)), mul(a, 0.04), mul(UP, h / 2), mul(b, 0.012), tone(col, 0.75));
}

/** A stack of slatted crates. `n` how many (1 to 6). */
export const crates: Model = (seed, P) => {
  const S = start(seed, P, 1501),
    n = clamp(Math.round(num(P, "n", 4)), 1, 6),
    spots: [number, number, number][] = [[0, 0, 0], [0.82, 0, 0.1], [0.3, 1, 0.02], [0.35, 0, 0.72], [1.45, 0, 0.5], [0.95, 1, 0.12]];
  for (let i = 0; i < n; i++) {
    const [x, up, z] = spots[i];
    crate(S, [x - 0.4, up * 0.462, z - 0.2], 0.72, 0.44, 0.52, (S.R() - 0.5) * (up ? 0.5 : 0.25) + (i === 4 ? 0.7 : 0), i === 3 || i === 4);
  }
  return finish(S);
};

/** Barrels: staves, hoops, a head set in from the rim. `n` how many stand together (1 to 4); the last may lie on its side. */
export const barrel: Model = (seed, P) => {
  const S = start(seed, P, 1601),
    { m, R, detail } = S,
    n = clamp(Math.round(num(P, "n", 1)), 1, 4),
    spots: [number, number][] = [[0, 0], [0.66, 0.12], [0.24, 0.62], [-0.72, 0.42]];
  for (let k = 0; k < n; k++) {
    const lies = k > 0 && k === n - 1 && R() < 0.6,
      H = 0.86 + 0.08 * R(),
      r0 = 0.27,
      staves = [8, 12, 18][detail],
      up = [2, 4, 8][detail],
      col = pick(R, ["#6f6252", "#645a4d", "#796c5c"].map(hex)),
      turn = R() * 6.28,
      rad = (v: number) => r0 * (1 + 0.24 * Math.sin(Math.PI * v)),
      T = (p: V3): V3 => {
        if (lies) p = [p[1] - H / 2, p[2] + rad(0.5), p[0]];
        const c = Math.cos(turn),
          s = Math.sin(turn);
        return [p[0] * c - p[2] * s + spots[k][0] * (lies ? 1.3 : 1), p[1], p[0] * s + p[2] * c + spots[k][1] * (lies ? 1.3 : 1)];
      },
      O = T([0, 0, 0]),
      N = (v: V3): V3 => norm(sub(T(v), O)),
      pt = (i: number, v: number, o = 0): V3 => {
        const a = (i / staves) * 6.283;
        return [Math.cos(a) * (rad(v) + o), v * H, Math.sin(a) * (rad(v) + o)];
      };
    for (let i = 0; i < staves; i++) {
      const c = tone(col, 0.8 + 0.35 * R()),
        a = ((i + 0.5) / staves) * 6.283,
        g = detail === 2 ? 0.05 : 0;
      for (let j = 0; j < up; j++) face(m, [pt(i + g, j / up), pt(i + 1 - g, j / up), pt(i + 1 - g, (j + 1) / up), pt(i + g, (j + 1) / up)].map(T), N([Math.cos(a), 0, Math.sin(a)]), tone(c, 0.85 + 0.2 * (j / up)));
      if (g) for (let j = 0; j < up; j++) face(m, [pt(i - g, j / up, -0.008), pt(i + g, j / up, -0.008), pt(i + g, (j + 1) / up, -0.008), pt(i - g, (j + 1) / up, -0.008)].map(T), N([Math.cos(a), 0, Math.sin(a)]), tone(col, 0.35));
      // the head, sunk below the rim
      for (const [v, s] of [[0.955, 1], [0.045, -1]]) face(m, [[0, v * H, 0] as V3, pt(i, v, -0.02), pt(i + 1, v, -0.02)].map(T), N([0, s, 0]), tone(col, 0.68 + 0.09 * (Math.floor((Math.sin(((i + 0.5) / staves) * 6.283) + 1) * 2.4) % 3)));
      face(m, [pt(i, 1), pt(i + 1, 1), pt(i + 1, 0.955, -0.025), pt(i, 0.955, -0.025)].map(T), N([-Math.cos(a) * 0.7, 0.7, -Math.sin(a) * 0.7]), tone(c, 0.7));
      if (detail > 0)
        for (const v of [0.05, 0.27, 0.68, 0.9]) face(m, [pt(i, v, 0.012), pt(i + 1, v, 0.012), pt(i + 1, v + 0.055, 0.012), pt(i, v + 0.055, 0.012)].map(T), N([Math.cos(a), 0.12, Math.sin(a)]), tone(IRON, 0.9 + 0.5 * R()));
    }
  }
  return finish(S);
};

/** Creels: half-round pots of slats and netting, in a stack. `n` how many (1 to 6). */
export const creels: Model = (seed, P) => {
  const S = start(seed, P, 1701),
    { m, R, detail } = S,
    n = clamp(Math.round(num(P, "n", 3)), 1, 6),
    net = new Mesh("foliage"),
    spots: [number, number][] = [[0, 0], [0.62, 0], [0.31, 1], [-0.62, 0], [-0.31, 1], [0, 2]],
    w = 0.27,
    l = 0.42,
    h = 0.4;
  for (let k = 0; k < n; k++) {
    const o: V3 = [spots[k][0], spots[k][1] * (h + 0.05), 0.05 * (R() - 0.5)],
      col = tone(pick(R, GREY), 0.85),
      arc = (a: number, z: number): V3 => [o[0] + Math.cos(a) * w, o[1] + 0.05 + Math.sin(a) * (h - 0.05), o[2] + z];
    for (let i = 0; i < (detail === 2 ? 5 : 2); i++) box(m, [o[0] + lerp(-w, w, detail === 2 ? i / 4 : i), o[1] + 0.025, o[2]], [0.03, 0, 0], [0, 0.02, 0], [0, 0, l], tone(col, 0.8 + 0.3 * R()));
    const st = [3, 5, 9][detail];
    for (const z of [-l, 0, l]) for (let i = 0; i < st; i++) pole(m, arc((i / st) * Math.PI, z), arc(((i + 1) / st) * Math.PI, z), 0.016, 0.016, tone(col, 0.9), 4);
    for (let i = 1; i < (detail === 2 ? 6 : 3); i++) beam(m, arc((i / (detail === 2 ? 6 : 3)) * Math.PI, -l - 0.02), arc((i / (detail === 2 ? 6 : 3)) * Math.PI, l + 0.02), 0.03, 0.02, tone(col, 0.85 + 0.3 * R()));
    if (detail === 0) continue;
    const nz = detail === 2 ? 14 : 5,
      na = detail === 2 ? 12 : 5,
      tw = tone(hex("#54452f"), 0.9 + 0.3 * R());
    for (let i = 0; i < na; i++)
      for (let j = i % 2; j <= nz; j += 2)
        for (const dj of [-1, 1]) {
          if (j + dj < 0 || j + dj > nz) continue;
          const a0 = (i / na) * Math.PI,
            a1 = ((i + 1) / na) * Math.PI;
          twine(net, arc(a0, lerp(-l, l, j / nz)), arc(a1, lerp(-l, l, (j + dj) / nz)), detail === 2 ? 0.008 : 0.018, tw, norm([Math.cos(a0), Math.sin(a0) + 0.05, 0]), 0, 0);
        }
  }
  return finish(S, net.pos.length ? [net.done()] : []);
};
