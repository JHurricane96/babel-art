// Houses of a fishing village: weathered and well made. Four shapes that differ in outline, each
// with its own sizes, roof, doors and windows by seed. The front, with the door, faces +x.

import { type V3, UP, add, along, clamp, hex, lerp, mix, mul, norm, rng, sub, tone } from "./mesh";
import { type Finish, type Opening, type Roofing, type Site, ROOFS, STONES, beam, box, face, finish, pick, pole, ridge, site, slope, wall } from "./build";
import { coatOf } from "./creature";
import { num } from "./tree";
import { Mesh } from "./mesh";
import type { MeshData, Model, Params } from "./types";

const TAR = ["#37322e", "#2e2b29", "#443d37", "#3b3835"].map(hex),
  GREY = ["#8d877c", "#7f7a71", "#9a9489", "#746f66"].map(hex),
  RED = ["#6f4238", "#653d35", "#7a4d42", "#5e413a"].map(hex),
  OCHRE = ["#8f8264", "#82775d", "#998c6f"].map(hex),
  PAINT = ["#4f6670", "#6d3f36", "#5a6650", "#7d7360", "#3f4a52", "#8b7a4a"].map(hex);

type Side = "front" | "back" | "left" | "right"; // left and right are the ends of the ridge
type Block = {
  o: [number, number]; // its middle on the ground
  along: "x" | "z"; // the way the ridge runs
  L: number; // along the ridge
  W: number; // across it
  y0: number;
  H: number; // the eave
  pitch: number; // rise over run
  walls: { to: number; f: Finish; out?: number }[]; // from the bottom up; `out` hangs a storey over the one below
  holes?: Partial<Record<Side, Opening[]>>;
  roof: Roofing;
  over?: number; // eaves
  gable?: number; // roof past the ends
  sag?: number;
  trim: V3;
  skip?: Side[];
};

/** A gabled block: its walls, its roof, its barge boards and rafter ends. Returns the ridge height. */
function block(S: Site, b: Block, straw: MeshData[]): number {
  const u: V3 = b.along === "x" ? [1, 0, 0] : [0, 0, 1],
    n: V3 = b.along === "x" ? [0, 0, 1] : [1, 0, 0],
    P = (s: number, t: number, y = 0): V3 => along([b.o[0], y, b.o[1]], u, s, n, t),
    ov = b.over ?? 0.35,
    og = b.gable ?? 0.28,
    sag = b.sag ?? 0.06;
  let y = b.y0,
    ex = 0;
  for (const [i, w] of b.walls.entries()) {
    ex = w.out ?? ex;
    const L = b.L + 2 * ex,
      W = b.W + 2 * ex,
      last = i === b.walls.length - 1,
      flat = () => w.to,
      peak = (s: number) => w.to + b.pitch * (W / 2 - Math.abs(s - W / 2)),
      ho = (sd: Side) => (b.holes?.[sd] ?? []).filter((h) => h.y >= y - 0.01 && h.y < w.to + (last ? 9 : 0)).map((h) => ({ ...h, s: h.s + ex })),
      sides: [Side, V3, V3, V3, number, (s: number) => number][] = [
        ["front", P(-L / 2, W / 2), u, n, L, flat],
        ["back", P(-L / 2, -W / 2), u, mul(n, -1), L, flat],
        ["right", P(L / 2, -W / 2), n, u, W, last ? peak : flat],
        ["left", P(-L / 2, -W / 2), n, mul(u, -1), W, last ? peak : flat],
      ];
    for (const [sd, p0, d, out, len, top] of sides) if (!b.skip?.includes(sd)) wall(S, p0, d, out, len, y, top, w.f, ho(sd));
    if (ex > 0 && i > 0) {
      // the underside of a storey that hangs over, and the joist ends that carry it
      face(S.m, [P(-L / 2, -W / 2, y), P(L / 2, -W / 2, y), P(L / 2, W / 2, y), P(-L / 2, W / 2, y)], [0, -1, 0], tone(b.trim, 0.35));
      if (S.detail > 0) for (let q = 0; q <= Math.round(L / 0.7); q++) for (const sd of [-1, 1]) beam(S.m, P(-L / 2 + 0.1 + (q / Math.round(L / 0.7)) * (L - 0.2), sd * (W / 2 - 0.5), y - 0.08), P(-L / 2 + 0.1 + (q / Math.round(L / 0.7)) * (L - 0.2), sd * (W / 2 + 0.06), y - 0.08), 0.12, 0.15, tone(b.trim, 0.75));
    }
    y = w.to;
  }
  const L = b.L + 2 * ex,
    hw = (b.W + 2 * ex) / 2,
    thatch = b.roof.kind === "thatch",
    up = thatch ? 0.02 : 0.07,
    run = hw + ov,
    top = b.H + b.pitch * hw + up,
    len = Math.hypot(run, run * b.pitch);
  for (const sd of [-1, 1]) {
    const e = P(-L / 2 - og, sd * run, b.H - b.pitch * ov + up),
      v = norm(along([0, 0, 0], n, -sd, UP, b.pitch));
    if (thatch) {
      straw.push(...thatched(S, e, u, L + 2 * og, v, len, sag));
      if (S.detail > 0) straw.push(...thatched(S, along(e, v, len - 0.7, u, 0.04), u, L + 2 * og - 0.08, v, 0.7, sag, 0.36, 1 - 0.7 / len));
    }
    else slope(S, e, u, L + 2 * og, v, len, b.roof, sag);
    if (S.detail === 0) continue;
    if (!thatch) {
      // rafter ends under the eave
      const k = Math.round(L / (S.detail === 2 ? 0.55 : 1.1));
      for (let q = 0; q <= k; q++) beam(S.m, along(P(lerp(-L / 2 + 0.06, L / 2 - 0.06, q / k), sd * (run - 0.03), b.H - b.pitch * (ov - 0.03) + up - 0.09), v, 0), along(P(lerp(-L / 2 + 0.06, L / 2 - 0.06, q / k), sd * (run - 0.03), b.H - b.pitch * (ov - 0.03) + up - 0.09), v, 0.62), 0.07, 0.1, tone(b.trim, 0.7 + 0.2 * S.R()));
      // barge boards at the ends
      for (const g of [-1, 1]) beam(S.m, along(P(g * (L / 2 + og - 0.01), sd * run, b.H - b.pitch * ov + up - 0.07), v, 0), along(P(g * (L / 2 + og - 0.01), sd * run, b.H - b.pitch * ov + up - 0.07), v, len), 0.04, 0.17, tone(b.trim, 0.85 + 0.2 * S.R()));
    }
  }
  if (S.detail > 0 && !thatch) ridge(S, P(-L / 2 - og, 0, top + 0.03), P(L / 2 + og, 0, top + 0.03), sag, b.roof.kind === "slate" ? hex("#6a6b6a") : b.roof.cols[0], 0.13);
  return top;
}

/** Thatch: a thick rounded slab with a coat of straw lying down the slope. */
function thatched(S: Site, e0: V3, u: V3, L: number, v: V3, H: number, sag: number, thick = 0.26, from = 0): MeshData[] {
  const m = new Mesh("solid"),
    nx = S.detail === 2 ? 14 : 5,
    ny = S.detail === 2 ? 8 : 3,
    n0 = norm([-v[0] * v[1], v[0] * v[0] + v[2] * v[2], -v[2] * v[1]]),
    cols = ROOFS.thatch.cols.map(hex),
    P = (i: number, j: number): V3 => {
      const s = i / nx,
        t = j / ny,
        round = Math.sqrt(clamp(1 - Math.pow(1 - clamp(t * 5), 2))) * Math.sqrt(clamp(1 - Math.pow(1 - clamp(Math.min(s, 1 - s) * 9), 2)));
      const o = 0.05 + thick * round + (from > 0 && j === 0 ? thick * 0.55 : 0),
        down = from > 0 && j === 0 ? 0.1 * Math.abs(Math.sin(i * 1.57)) : 0; // the ridge block is cut in scallops
      // the two slopes meet over the ridge
      return along(along(e0, u, s * L, v, t * H - down + (o * v[1] * t) / Math.hypot(v[0], v[2]), n0, o), UP, -sag * 1.6 * Math.sin(Math.PI * s) * lerp(from, 1, t));
    },
    id: number[][] = [];
  for (let i = 0; i <= nx; i++) {
    id.push([]);
    for (let j = 0; j <= ny; j++) {
      const e = j === 0 ? norm(along(n0, v, -1.2)) : i === 0 ? norm(along(n0, u, -0.8)) : i === nx ? norm(along(n0, u, 0.8)) : n0;
      id[i].push(m.v(P(i, j), tone(mix(pick(S.R, cols), hex("#5d6638"), 0.35 * S.R() * (1 - j / ny)), 0.85 + 0.25 * S.R()), e, 0, 1));
    }
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) m.quad(id[i][j], id[i + 1][j], id[i + 1][j + 1], id[i][j + 1]);
  // the cut edge at the eave and at the ends, and the underside
  const lo = (s: number, t: number): V3 => along(along(e0, u, s * L, v, t * H, n0, from > 0 ? 0.04 : -0.05), UP, -sag * 1.6 * Math.sin(Math.PI * s) * lerp(from, 1, t)),
    cut = hex("#5f5338");
  for (let i = 0; i < nx; i++) face(m, [lo(i / nx, 0), lo((i + 1) / nx, 0), P(i + 1, 0), P(i, 0)], norm(along([0, 0, 0], v, -1, n0, -0.2)), cut);
  for (const [i, sg] of [
    [0, -1],
    [nx, 1],
  ])
    for (let j = 0; j < ny; j++) face(m, [lo(i / nx, j / ny), lo(i / nx, (j + 1) / ny), P(i, j + 1), P(i, j)], mul(u, sg), cut);
  face(m, [lo(0, 0), lo(1, 0), lo(1, 1), lo(0, 1)], mul(n0, -1), tone(cut, 0.5));
  const skin = m.done();
  if (S.detail === 0) return [skin];
  if (from > 0) S.R();
  return [skin, coatOf(skin, S.seed + Math.round(e0[0] * 10), { n: S.detail === 2 ? Math.round(170 * L * H) : Math.round(26 * L * H), len: S.detail === 2 ? 0.34 : 0.6, slim: 0.085, lift: 0.07, flow: mul(v, -1), tip: 1.1 })];
}

function chimney(S: Site, x: number, z: number, y0: number, y1: number, w: number, d: number, cols: V3[]) {
  const f: Finish = { kind: "stone", cols },
    t = () => y1;
  wall(S, [x - d / 2, 0, z + w / 2], [1, 0, 0], [0, 0, 1], d, y0, t, f);
  wall(S, [x - d / 2, 0, z - w / 2], [1, 0, 0], [0, 0, -1], d, y0, t, f);
  wall(S, [x + d / 2, 0, z - w / 2], [0, 0, 1], [1, 0, 0], w, y0, t, f);
  wall(S, [x - d / 2, 0, z - w / 2], [0, 0, 1], [-1, 0, 0], w, y0, t, f);
  S.flues.push([x, y1 + 0.45, z]);
  const c = tone(cols[0], 0.9);
  box(S.m, [x, y1 + 0.05, z], [d / 2 + 0.09, 0, 0], [0, 0.06, 0], [0, 0, w / 2 + 0.09], c);
  if (S.detail > 0) for (const q of w > 0.75 ? [-0.2, 0.2] : [0]) pole(S.m, [x, y1 + 0.1, z + q], [x, y1 + 0.45, z + q], 0.13, 0.1, hex("#7d4a38"), 8);
  else box(S.m, [x, y1 + 0.25, z], [0.1, 0, 0], [0, 0.17, 0], [0, 0, 0.1], hex("#7d4a38"));
}

/** Steps up to a door, `h` high, out from a wall at (x, z) toward +x. */
function steps(S: Site, x: number, z: number, h: number, w: number) {
  const n = Math.max(1, Math.round(h / 0.19));
  for (let i = 0; i < n; i++) box(S.m, [x + (n - i) * 0.27 - 0.1, ((i + 1) * h) / n / 2, z], [0.17, 0, 0.01 * (S.R() - 0.5)], [0, ((i + 1) * h) / n / 2, 0], [0, 0, w / 2 + 0.05 * S.R()], tone(pick(S.R, STONES), 0.95 + 0.2 * S.R()));
}

/** A stair or ladder of boards from a to b, `w` wide. */
function stair(S: Site, a: V3, b: V3, w: number, col: V3, rail: boolean) {
  const d = sub(b, a),
    h = norm([d[0], 0, d[2]]),
    sd: V3 = [-h[2], 0, h[0]],
    n = Math.max(3, Math.round(d[1] / 0.21));
  for (const q of [-1, 1]) beam(S.m, along(a, sd, (q * w) / 2), along(b, sd, (q * w) / 2), 0.05, 0.2, tone(col, 0.8));
  for (let i = 1; i <= n; i++) box(S.m, along(a, d, (i - 0.4) / n), mul(h, 0.13), [0, 0.018, 0], mul(sd, w / 2), tone(col, 0.85 + 0.3 * S.R()));
  if (rail)
    for (const q of [1]) {
      const up = 0.9;
      beam(S.m, along(a, sd, (q * w) / 2, UP, up), along(b, sd, (q * w) / 2, UP, up), 0.05, 0.07, col);
      for (const t of [0.04, 0.5, 0.98]) beam(S.m, along(along(a, d, t), sd, (q * w) / 2), along(along(a, d, t), sd, (q * w) / 2, UP, up), 0.06, 0.06, tone(col, 0.9), h);
    }
}

/**
 * A house. `shape` (by seed if not given):
 * "cottage", long and low, stone, a chimney at one end, often a lean-to;
 * "netloft", tall and narrow, tarred boards over a stone foot, loft doors under a hoist, an outside stair;
 * "stilt", a boarded house on posts with a deck in front, for standing over water or a slope;
 * "inn", two storeys and a cross wing, plaster and timber hung out over a stone ground floor.
 * `roof` "tile", "slate", "shingle" or "thatch"; `lit` 0 to 1, the share of windows with a light
 * in them (a mesh of kind "emissive"); `stilts` the height of the posts, 1.7 m if not given.
 */
export const house: Model = (seed, P) => raise(seed, P).out;

/** Where the smoke comes out of the same house: the tops of its chimneys, in the house's own frame. */
export const flues = (seed: number, P: Params): V3[] => raise(seed, { ...P, detail: 0 }).flues;

function raise(seed: number, P: Params): { out: MeshData[]; flues: V3[] } {
  const R = rng(seed + 401),
    detail = clamp(Math.round(num(P, "detail", 1)), 0, 2),
    r = Array.from({ length: 16 }, () => R()),
    shapes = ["cottage", "netloft", "stilt", "inn"],
    shape = typeof P.shape === "string" && shapes.includes(P.shape) ? P.shape : shapes[Math.floor(r[0] * 4)],
    S = site(seed, R, detail, clamp(num(P, "lit", 0))),
    straw: MeshData[] = [],
    want = typeof P.roof === "string" && ROOFS[P.roof] ? P.roof : { cottage: r[1] < 0.4 ? "thatch" : "slate", netloft: r[1] < 0.5 ? "tile" : "slate", stilt: "shingle", inn: r[1] < 0.6 ? "tile" : "slate" }[shape]!,
    roof: Roofing = { kind: want as Roofing["kind"], cols: ROOFS[want].cols.map(hex), moss: 0.25 + 0.55 * r[2] },
    paint = PAINT[Math.floor(r[3] * PAINT.length)],
    trim = mix(hex("#6b6054"), hex("#8b8375"), r[4]),
    stone: Finish = { kind: "stone", cols: STONES.map((c) => mix(c, hex(r[5] < 0.5 ? "#7c8086" : "#96846a"), 0.3)) },
    win = (s: number, y: number, w = 0.75, h = 0.85, sh = false): Opening => ({ s, y, w, h, kind: "window", col: trim, shutters: sh ? paint : undefined }),
    door = (s: number, y: number, w = 0.95, h = 1.95): Opening => ({ s, y, w, h, kind: "door", col: paint }),
    loft = (s: number, y: number, w = 1.1, h = 1.5): Opening => ({ s, y, w, h, kind: "loft", col: tone(trim, 0.8) });

  if (shape === "cottage") {
    const L = 7.5 + 2.5 * r[6],
      W = 4.6 + 0.6 * r[7],
      H = 2.25 + 0.25 * r[8],
      q = r[9] < 0.5 ? 1 : -1,
      pitch = want === "thatch" ? 1.05 : 0.88,
      ds = L / 2 - q * 0.4;
    const top = block(
      S,
      {
        o: [0, 0], along: "z", L, W, y0: 0, H, pitch, walls: [{ to: H, f: stone }], roof, trim, sag: 0.1 + 0.08 * r[10],
        holes: { front: [door(ds, 0.12), win(ds - 2.2, 0.95, 0.72, 0.8, r[11] < 0.6), win(ds + 2.2, 0.95, 0.72, 0.8, r[11] < 0.6)], back: [win(L * 0.3, 1.0, 0.6, 0.7)], [q > 0 ? "left" : "right"]: [win(W / 2, H + 0.3, 0.55, 0.7)] },
        over: want === "thatch" ? 0.42 : 0.3, gable: want === "thatch" ? 0.3 : 0.18,
      },
      straw,
    );
    steps(S, W / 2, -L / 2 + ds, 0.14, 1.2);
    chimney(S, 0, q * (L / 2 - 0.4), H, top + 0.85, 0.85, 0.65, STONES);
    if (r[12] < 0.7) {
      // a lean-to at the other end, of boards
      const l = 2.1 + 0.8 * r[13],
        w = W * 0.72,
        z0 = -q * (L / 2),
        h1 = 2.2,
        h0 = 1.65,
        f: Finish = { kind: "boards", cols: r[14] < 0.5 ? TAR : GREY },
        d: V3 = [0, 0, -q];
      wall(S, [w / 2, 0, z0], d, [1, 0, 0], l, 0, (s) => lerp(h1, h0, s / l), f, [door(l * 0.5, 0.05, 0.85, 1.55)]);
      wall(S, [-w / 2, 0, z0], d, [-1, 0, 0], l, 0, (s) => lerp(h1, h0, s / l), f);
      wall(S, [-w / 2, 0, z0 - q * l], [1, 0, 0], d, w, 0, () => h0, f);
      const v = norm([0, h1 - h0, q * l]);
      slope(S, [-w / 2 - 0.2, h0 + 0.05 - ((h1 - h0) / l) * 0.3, z0 - q * (l + 0.3)], [1, 0, 0], w + 0.4, v, Math.hypot(l + 0.3, ((h1 - h0) * (l + 0.3)) / l), { kind: "shingle", cols: ROOFS.shingle.cols.map(hex), moss: roof.moss }, 0.03);
    }
  } else if (shape === "netloft") {
    const L = 6.2 + 1.2 * r[6],
      W = 4.2 + 0.5 * r[7],
      g = 2.35,
      H = 5.1 + 0.5 * r[8],
      f: Finish = { kind: "boards", cols: r[9] < 0.6 ? TAR : r[9] < 0.85 ? RED : GREY, w: 0.2 };
    // the gable faces the front
    const top = block(
      S,
      {
        o: [0, 0], along: "x", L, W, y0: 0, H, pitch: 1.3, walls: [{ to: g, f: stone }, { to: H, f, out: 0.13 }], roof, trim, over: 0.25, gable: 0.32, sag: 0.05,
        holes: { right: [door(W / 2 - 0.75, 0.06, 1.0, 1.95), win(W / 2 + 1.0, 1.0, 0.65, 0.75), loft(W / 2, g + 0.35, 1.25, 1.75), win(W / 2, H + 0.45, 0.6, 0.75)], front: [win(L * 0.3, g + 0.9, 0.65, 0.8), win(L * 0.7, g + 0.9, 0.65, 0.8)], back: [win(L * 0.5, g + 0.9, 0.65, 0.8), door(L * 0.16, g + 0.05, 0.85, 1.85)] },
      },
      straw,
    );
    // the hoist: a beam out of the gable, a block and a rope
    const hy = top - 0.55;
    beam(S.m, [L / 2 - 0.4, hy, 0], [L / 2 + 1.05, hy, 0], 0.15, 0.2, tone(trim, 0.7));
    if (detail > 0) {
      beam(S.m, [L / 2 + 0.05, hy - 0.7, 0], [L / 2 + 0.8, hy - 0.08, 0], 0.09, 0.09, tone(trim, 0.65));
      box(S.m, [L / 2 + 0.92, hy - 0.24, 0], [0.09, 0, 0], [0, 0.12, 0], [0, 0, 0.05], hex("#3a332c"));
      pole(S.m, [L / 2 + 0.98, hy - 0.3, 0], [L / 2 + 0.97, 1.5, 0.02], 0.016, 0.016, hex("#a08d66"), 4);
      pole(S.m, [L / 2 + 0.86, hy - 0.3, 0], [L / 2 + 0.62, 1.2, 0.05], 0.016, 0.016, hex("#a08d66"), 4);
    }
    // the outside stair, up the back wall to its door
    const sx = -L / 2 + L * 0.16,
      z = -W / 2 - 0.55;
    box(S.m, [sx, g + 0.0, z], [0.75, 0, 0], [0, 0.05, 0], [0, 0, 0.48], tone(trim, 0.85));
    for (const px of [-0.65, 0.65]) beam(S.m, [sx + px, 0, z - 0.4], [sx + px, g, z - 0.4], 0.11, 0.11, tone(trim, 0.7), [1, 0, 0]);
    stair(S, [sx + 0.7 + g * 1.05, 0, z], [sx + 0.7, g + 0.02, z], 0.8, trim, true);
  } else if (shape === "stilt") {
    const L = 5.6 + 1.4 * r[6],
      W = 4.4 + 0.5 * r[7],
      y = num(P, "stilts", 1.7),
      H = y + 2.35,
      f: Finish = { kind: "boards", cols: [GREY, OCHRE, RED][Math.floor(r[8] * 3)], w: 0.17 },
      deck = 1.9,
      x0 = -W / 2 - 0.15,
      x1 = W / 2 + deck,
      zz = L / 2 + 0.2;
    // posts, bearers and the boards of the deck
    const nz = Math.round(L / 1.7);
    for (let i = 0; i <= nz; i++)
      for (const x of [x0 + 0.2, 0, W / 2 - 0.05, x1 - 0.15]) {
        const z = lerp(-zz + 0.15, zz - 0.15, i / nz) + 0.06 * (R() - 0.5);
        pole(S.m, [x + 0.05 * (R() - 0.5), 0, z], [x, y - 0.12, z], 0.12, 0.1, mix(tone(trim, 0.62), hex("#4b5138"), 0.35), detail === 2 ? 8 : 5);
        if (detail > 0 && i < nz && i % 2 === 0 && x !== 0) beam(S.m, [x, 0.35 * y, z], [x, y - 0.3, lerp(-zz + 0.15, zz - 0.15, (i + 1) / nz)], 0.07, 0.1, tone(trim, 0.6));
      }
    for (const x of [x0 + 0.2, 0, W / 2 - 0.05, x1 - 0.15]) beam(S.m, [x, y - 0.14, -zz], [x, y - 0.14, zz], 0.14, 0.18, tone(trim, 0.65));
    const nb = detail === 2 ? Math.round((2 * zz) / 0.18) : detail === 1 ? Math.round((2 * zz) / 0.45) : 1;
    for (let i = 0; i < nb; i++) box(S.m, [(x0 + x1) / 2 + 0.03 * (R() - 0.5), y - 0.03, lerp(-zz, zz, (i + 0.5) / nb)], [(x1 - x0) / 2, 0, 0], [0, 0.028, 0], [0, 0, zz / nb - (nb > 1 ? 0.008 : 0)], tone(pick(R, GREY), 0.82 + 0.3 * R()));
    const top = block(S, { o: [0, 0], along: "z", L, W, y0: y, H, pitch: 0.62, walls: [{ to: H, f }], roof, trim, over: 0.5, gable: 0.4, sag: 0.07, holes: { front: [door(L * 0.36, y + 0.02), win(L * 0.7, y + 0.85, 1.0, 0.85, true)], back: [win(L * 0.5, y + 0.9)], left: [win(W * 0.5, y + 0.9)], right: [win(W * 0.5, y + 0.9)] } }, straw);
    // a rail round the deck, with the way down left open
    const px = x1 - 0.12,
      gap = zz - 1.0;
    if (detail > 0) {
      const post = (x: number, z: number) => beam(S.m, [x, y, z], [x, y + 0.95, z], 0.08, 0.08, trim, [1, 0, 0]);
      for (let i = 0; i <= 5; i++) post(px, lerp(-zz + 0.08, gap, i / 5));
      for (const h of [0.5, 0.95]) {
        beam(S.m, [px, y + h, -zz + 0.05], [px, y + h, gap], 0.06, 0.08, tone(trim, 0.95));
        beam(S.m, [px, y + h, -zz + 0.08], [W / 2 + 0.05, y + h, -zz + 0.08], 0.06, 0.08, tone(trim, 0.95));
        beam(S.m, [px, y + h, zz - 0.08], [W / 2 + 0.05, y + h, zz - 0.08], 0.06, 0.08, tone(trim, 0.95));
      }
      post(px, zz - 0.08);
    }
    stair(S, [x1 + y * 0.6, 0, zz - 0.55], [x1, y - 0.02, zz - 0.55], 0.75, trim, false);
    // an iron stovepipe
    S.flues.push([-W * 0.22, top + 0.8, -L * 0.28]);
    pole(S.m, [-W * 0.22, H + 0.4, -L * 0.28], [-W * 0.22, top + 0.6, -L * 0.28], 0.09, 0.09, hex("#3b3937"), detail === 2 ? 8 : 5);
    if (detail > 0) pole(S.m, [-W * 0.22, top + 0.66, -L * 0.28], [-W * 0.22, top + 0.78, -L * 0.28], 0.17, 0.03, hex("#33312f"), 8);
  } else {
    const L = 9.2 + 1.6 * r[6],
      W = 5.4,
      g = 2.65,
      H = 5.0,
      q = r[7] < 0.5 ? 1 : -1,
      plaster: Finish = { kind: "plaster", col: mix(hex("#b8ad95"), hex("#a99a83"), r[8]), timber: hex("#40362d") },
      wL = 3.9,
      cz = q * (L / 2 - wL / 2),
      flip = (s: number) => (q > 0 ? s : L - s);
    const top = block(S, { o: [0, 0], along: "z", L, W, y0: 0, H, pitch: 0.95, walls: [{ to: g, f: stone }, { to: H, f: plaster, out: 0.22 }], roof, trim, over: 0.3, gable: 0.25, sag: 0.09, holes: { front: [door(flip(L * 0.4), 0.1, 1.15, 2.05), win(flip(L * 0.17), 0.95, 1.1, 1.0), win(flip(L * 0.13), g + 0.75, 0.8, 0.95), win(flip(L * 0.4), g + 0.75, 0.8, 0.95)], back: [win(L * 0.25, 1.0), win(L * 0.7, 1.0), win(L * 0.3, g + 0.75), win(L * 0.7, g + 0.75)], left: [win(W / 2, 1.0), win(W / 2, g + 0.75), win(W / 2, H + 0.7, 0.55, 0.7)], right: [win(W / 2, 1.0), win(W / 2, g + 0.75), win(W / 2, H + 0.7, 0.55, 0.7)] } }, straw);
    // the cross wing, its gable to the front
    const D = 4.6;
    block(S, { o: [W / 2 + 1.5 - D / 2 + 0.6, cz], along: "x", L: D, W: wL, y0: 0, H: H + 0.15, pitch: 1.12, walls: [{ to: g, f: stone }, { to: H + 0.15, f: plaster, out: 0.22 }], roof, trim, over: 0.25, gable: 0.3, sag: 0.04, skip: ["left"], holes: { right: [win(wL / 2, 0.9, 1.5, 1.1), win(wL / 2 - 0.65, g + 0.75, 0.8, 1.0), win(wL / 2 + 0.65, g + 0.75, 0.8, 1.0), win(wL / 2, H + 0.75, 0.6, 0.75)] } }, straw);
    steps(S, W / 2, -L / 2 + flip(L * 0.4), 0.13, 1.5);
    chimney(S, -0.7, -q * (L / 2 - 0.55), H, top + 0.95, 1.0, 0.7, STONES);
    chimney(S, -1.1, q * L * 0.12, H + 0.6, top + 0.8, 0.65, 0.6, STONES);
    if (detail > 0) {
      // a sign on an iron arm, blank
      const z = -L / 2 + flip(L * 0.4) - q * 0.95,
        x = W / 2 + 0.24;
      beam(S.m, [x, g - 0.12, z], [x + 0.95, g - 0.12, z], 0.035, 0.05, hex("#23211f"));
      box(S.m, [x + 0.52, g - 0.52, z], [0.34, 0, 0], [0, 0.27, 0], [0, 0, 0.022], tone(paint, 0.9));
      for (const k of [0.24, 0.8]) beam(S.m, [x + k, g - 0.25, z], [x + k, g - 0.12, z], 0.015, 0.015, hex("#23211f"), [1, 0, 0]);
    }
  }
  return { out: finish(S, straw), flues: S.flues };
}
