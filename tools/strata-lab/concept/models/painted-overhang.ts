// Houses that hang out over the edge of a floating island (`edgehouse`), and washing on a line from one to the next (`washline`). A third of such
// a house stands on the turf, the rest over the air, on beams that go back into the island and on long struts that lean on the rock below. One sees
// them from a bridge or from a stone some way off, so their under side is their face. y 0 is the turf, x 0 the edge, +x out over the air; what
// holds them goes 1 to 2 m into the rock behind x 0. Made with the mountain hamlet's carpentry (painted-timber.ts), so that both belong together.
// No two alike windows side by side over a door or a gallery: that is a face. On each something moves in the wind.
import { UP, add, along, clamp, cross, hex, lerp, mix, mul, norm, smooth, sub, tone, type V3 } from "./mesh";
import { TAU, ramp } from "./painted";
import { breaks, built, quad, sheet, stick, timber, turned, yard, type Hole, type Yard } from "./painted-homes";
import { colours, h1 } from "./painted-kit";
import { DOORS, ROOFS, STONE, TRIM, WALLS, carpenter } from "./painted-timber";
import type { MeshData, Model, Params } from "./types";

const ROPE = hex("#a99a7c"),
  WICKER = colours("#6d5a3c", "#9c8456", "#b89f6c"),
  PAPER = hex("#c2ae86"),
  /** What hangs on a line: undyed linen, and the three or four dyes a village has. */
  LINEN = ["#d8cfba", "#c9bda2", "#e0d8c6"].map(hex),
  DYED = ["#8f4a3a", "#4f6a7c", "#b58a48", "#6d7a55", "#7c5a68"].map(hex),
  five = (seed: number) => ((Math.floor(seed) % 5) + 5) % 5;

// ------------------------------------------------------------ cloth

interface Piece {
  /** Its middle along the line (0 to 1), how wide, how far down (m). */
  u: number;
  w: number;
  h: number;
  c: V3;
  band?: V3;
  /** A shirt, hung up by its hem: its sleeves hang down. */
  shirt?: boolean;
}
/** What hangs on the line `at(u)`, `L` long; `out` the side the wind takes it to. Still where it is pegged, loose at its hem. */
function hung(Y: Yard, at: (u: number) => V3, L: number, out: V3, pieces: Piece[]) {
  const D = Y.detail;
  pieces.forEach((q, n) => {
    const e = h1(n * 7.3 + Y.ph),
      cloth = (u0: number, u1: number, y0: number, y1: number, nu: number, nv: number, c: V3, band?: V3, aside = 0) =>
        sheet(Y.leaf, breaks(u0, u1, (u1 - u0) / nu), breaks(0, 1, 1 / nv), (u, v0) => {
          const v = clamp(v0), y = lerp(y0, y1, v), t = y / q.h, s = (u - q.u) * L,
            // (it sags between its pegs; its folds are deeper toward the hem; the wind lifts it a little even at rest)
            fold = Math.sin(s * 7.5 + e * 9) * (0.015 + 0.05 * t) + Math.sin(s * 3.1 + e * 5) * 0.05 * t;
          return add(add(at(clamp(u + aside * v ** 0.7)), mul(out, fold + (0.1 + 0.16 * e) * q.h * t ** 1.6)), [0, -y - 0.025 * (1 - Math.min(1, t)) * Math.sin(clamp((u - u0) / (u1 - u0)) * Math.PI * 2) ** 2 + 0.05 * t * t * Math.sin(s * 5 + e * 7), 0]);
        }, () => out, (_p, u, v) => {
          const b = band && ((v > 0.72 && v < 0.8) || (v > 0.86 && v < 0.94)) ? 1 : 0;
          return tone(mix(c, band ?? c, b), 0.92 + 0.1 * Math.sin((u - q.u) * L * 7.5 + e * 9 + 0.8));
        }, { wind: (_u, v) => 0.85 * clamp(lerp(y0, y1, clamp(v)) / q.h) ** 1.3 }),
      [a, b] = [q.u - q.w / 2 / L, q.u + q.w / 2 / L];
    cloth(a, b, 0, q.h, [2, 4, Math.max(5, Math.round(q.w * 9))][D], [1, 4, 9][D], q.c, D === 2 ? q.band : undefined);
    // (its shoulders are at the lower corners: the sleeves go out from there and hang)
    if (q.shirt && D) for (const [x, k, e2] of [[a, -1, 1], [b, 1, 0.9]]) { const w = 0.17 / L; cloth(k < 0 ? x : x - w, k < 0 ? x + w : x, q.h * 0.8, q.h + 0.36 * e2, 2, D === 2 ? 5 : 2, tone(q.c, 0.93), undefined, (k * 0.13) / L); }
    // the pegs
    if (D === 2) for (const u of [a + 0.03 / L, b - 0.03 / L]) { const p = at(clamp(u)); stick(Y, add(p, [0, 0.035, 0]), add(p, [0, -0.07, 0]), 0.014, 0.01, hex("#b7a07a"), { sides: 3 }); }
  });
}
/** A line that sags between a and b. */
const slack = (a: V3, b: V3, sag: number) => (u: number): V3 => add(mix(a, b, u), [0, -4 * sag * u * (1 - u), 0]);
function cord(Y: Yard, at: (u: number) => V3, n: number, r: number, c = ROPE) {
  for (let i = 0; i < n; i++) stick(Y, at(i / n), at((i + 1) / n), r, r, c, { sides: 3 });
}
/** A long narrow cloth from a pole's top, blown to +z, split at its end. */
function pennant(Y: Yard, a: V3, L: number, w: number, c: V3, c2: V3) {
  const D = Y.detail, n = [3, 6, 14][D];
  for (const s of D ? [1, -1] : [0]) sheet(Y.leaf, breaks(0, 1, 1 / n), [0, 1], (u0, v) => {
    const u = clamp(u0), half = s ? w * lerp(0.5, 0.36, u) : w * lerp(1, 0.5, u), split = s ? 0.05 * w * smooth(0.55, 1, u) * 3 : 0;
    return add(a, [0.16 * u * L * 0.3 * Math.sin(u * 8 + Y.ph), -L * (0.1 * u + 0.16 * u * u) + 0.05 * L * Math.sin(u * 7) * u + (s ? s * (split + half * clamp(v)) : (clamp(v) - 0.5) * half), L * 0.95 * u]);
  }, () => [1, 0.2, 0], (_p, u) => tone(mix(c, c2, u > 0.34 && u < 0.46 ? 1 : 0), 0.94 + 0.12 * Math.sin(u * 8 + Y.ph + 1)), { wind: (u) => 0.9 * clamp(u) });
}

// ------------------------------------------------------------ the houses

type Side = "out" | "back" | "lo" | "hi";
type Opening = [Hole, { shutters?: number; box?: boolean; deep?: number }?];
interface Room {
  x: [number, number];
  z: [number, number];
  /** Its floor; how high its walls and its ridge are over it (no `t`: something else lies on it). */
  y: number;
  h: number;
  t?: number;
  ridge?: "x" | "z";
  wall: number;
  lie?: boolean;
  holes?: Partial<Record<Side, Opening[]>>;
  without?: Side[];
  /** How far its roof runs out over its two ends (the lesser x or z first), and over its sides. */
  ends?: [number, number];
  over?: number;
}

function hang(seed: number, P: Params): { out: MeshData[]; flue?: V3 } {
  const Y = yard(seed, P), D = Y.detail, habit = five(seed), more = Math.floor(Math.abs(seed) / 5), k = more % 2 ? -1 : 1,
    trim = TRIM[(habit + more) % 3], red = ROOFS[(habit + 2 * more) % 3], door = hex(DOORS[(habit * 2 + 3 * more) % 6]), dye = (i: number) => DYED[(i + habit + 2 * more) % 5],
    p = (x: number, y: number, z: number): V3 => [x, y, k * z],
    d = (x: number, y: number, z: number) => norm(p(x, y, z)),
    stone = (i: number, q: V3) => tone(mix(ramp(STONE, 0.1 + 0.8 * h1(i * 3.7 + Y.ph)), hex("#56603a"), 0.35 * (1 - smooth(-0.3, 0.6, q[1])) * h1(i * 5.1)), 0.85),
    win = (s: number, y: number, w = 0.7, h = 0.92): Hole => ({ s, y, w, h }),
    way = (s: number, y: number, w = 0.92, h = 1.84): Hole => ({ s, y, w, h, door }),
    W = (i: number, q = 1) => tone(trim, q * (0.92 + 0.2 * h1(i * 3.7 + Y.ph)));
  Y.leaf.aloft = true;

  const trade = (r: Pick<Room, "x" | "z" | "ridge" | "wall" | "lie">) => {
    const [cx, cz] = [(r.x[0] + r.x[1]) / 2, (r.z[0] + r.z[1]) / 2], X = r.ridge !== "z";
    return carpenter(Y, { U: (l, y, w) => (X ? p(cx + l, y, cz + w) : p(cx + w, y, cz + l)), dir: (l, y, w) => (X ? d(l, y, w) : d(w, y, l)), skin: WALLS[(r.wall + more) % 3], red, trim, door, snow: 0, lie: r.lie, stone });
  };
  const sides = (r: Pick<Room, "x" | "z">): Record<Side, [V3, V3, V3]> => ({
    out: [p(r.x[1], 0, r.z[0]), p(r.x[1], 0, r.z[1]), d(1, 0, 0)],
    back: [p(r.x[0], 0, r.z[0]), p(r.x[0], 0, r.z[1]), d(-1, 0, 0)],
    lo: [p(r.x[0], 0, r.z[0]), p(r.x[1], 0, r.z[0]), d(0, 0, -1)],
    hi: [p(r.x[0], 0, r.z[1]), p(r.x[1], 0, r.z[1]), d(0, 0, 1)],
  });
  const room = (r: Room) => {
    const C = trade(r), X = r.ridge !== "z", S = sides(r), H = r.y + r.h, T = r.t === undefined ? H : r.y + r.t,
      [L, wide] = X ? [r.x[1] - r.x[0], r.z[1] - r.z[0]] : [r.z[1] - r.z[0], r.x[1] - r.x[0]];
    (Object.keys(S) as Side[]).forEach((side) => {
      if (r.without?.includes(side)) return;
      const [a, b, n] = S[side], hs = r.holes?.[side] ?? [], gable = r.t !== undefined && (side === "out" || side === "back") === X, len = Math.hypot(b[0] - a[0], b[2] - a[2]), q = C.on(a, b, n);
      C.clad(a, b, n, r.y, H, hs.map((x) => x[0]), gable ? [len / 2, T] : undefined);
      for (const [h, o] of hs) C.fill(a, b, n, h, o);
      // the sill, the beam at the eaves, the corners
      if (!D) return;
      let s = -0.06;
      for (const g of [...hs.map((x) => x[0]).filter((h) => h.door), null]) { const e = g ? g.s - g.w / 2 - 0.1 : len + 0.06; timber(Y, q(s, r.y + 0.02, 0.05), q(e, r.y + 0.02, 0.05), 0.16, 0.2, trim); if (g) s = g.s + g.w / 2 + 0.1; }
      if (gable || r.t === undefined) timber(Y, q(-0.04, H, 0.05), q(len + 0.04, H, 0.05), 0.12, 0.17, trim);
      for (const e of [0.06, len - 0.06]) timber(Y, q(e, r.y + 0.1, 0.045), q(e, H + (gable ? 0.1 : 0.2), 0.045), 0.15, 0.04, tone(trim, 1.12), n);
    });
    if (r.t === undefined) return C;
    const steep = (T - H) / (wide / 2), o = r.over ?? 0.6, w1 = wide / 2 - 0.12, yb = T + 0.12 - steep * w1, line: [number, number][] = [[0, T + 0.12], [w1, yb], [wide / 2 + o, yb - steep * 0.5 * (o + 0.12)]],
      [e0, e1] = r.ends ?? [0.5, 0.6];
    C.roofed(-L / 2 - e0, L / 2 + e1, line, line, undefined, undefined, 0.09, habit * 7), C.ridgeCap(-L / 2 - e0, L / 2 + e1, T + 0.12);
    return C;
  };
  /** A roof that leans on a wall: from the line a-b down to the line A-B. */
  const lean = (a: V3, b: V3, A: V3, B: V3, r: Room, id: number) => {
    const C = trade(r), at = (u: number, t: number): V3 => add(mix(mix(a, b, u), mix(A, B, u), t), [0, -0.06 * Math.sin(Math.PI * u) - 0.1 * t * (1 - t), 0]), n = norm(cross(sub(b, a), sub(A, a))), up = mul(n, n[1] < 0 ? -1 : 1), w = norm(sub(b, a));
    C.shingled(at, UP, Math.hypot(...sub(A, a)), Math.hypot(...sub(b, a)), id);
    quad(Y.m, [at(0, 0), at(1, 0), at(1, 1), at(0, 1)].map((q) => along(q, up, -0.09)), mul(up, -1), tone(trim, 0.6), 0.35);
    for (const [u, s] of [[0, -1], [1, 1]]) quad(Y.m, [at(u, 0), at(u, 1), add(at(u, 1), [0, -0.2, 0]), add(at(u, 0), [0, -0.2, 0])].map((q) => along(q, w, s * 0.02)), mul(w, s), tone(trim, 1.2));
    if (D === 2) for (let i = 1; i < 6; i++) timber(Y, along(at(i / 6, 0.5), up, -0.13), along(at(i / 6, 0.985), up, -0.13), 0.09, 0.1, tone(trim, 1.1), up);
  };

  // ------------------------------------------------------------ what one sees from below
  /** A floor: beams that go back into the island, the joists over them, the boards. `trap` (x, z): a hatch in it stands open. */
  const floor = (x: [number, number], z: [number, number], y: number, beams: number[], o: { back?: number; trap?: [number, number]; top?: boolean; far?: number } = {}) => {
    const seen = Math.max(x[0], -0.6), N = Math.max(2, Math.round((x[1] - seen) / [2.4, 1.1, 0.62][D])), n = Math.max(2, Math.round((z[1] - z[0]) / [2, 0.6, 0.27][D]));
    beams.forEach((b, i) => timber(Y, p(o.back ?? -2.2, y - 0.33, b), p(x[1] + (o.far ?? 0.22) + 0.22 * h1(i * 5.1 + y), y - 0.33, b), 0.2, 0.26, W(i, 0.95)));
    for (let i = 0; i <= N; i++) { const e = lerp(seen, x[1] - 0.08, i / N); timber(Y, p(e, y - 0.13, z[0] - 0.1 - 0.08 * h1(i * 3)), p(e, y - 0.13, z[1] + 0.1 + 0.08 * h1(i * 7)), 0.11, 0.14, W(i + 9, 1.05)); }
    const hole = o.trap && ((s: number, t: number) => Math.abs(s - o.trap![0]) < 0.42 && Math.abs(t - o.trap![1]) < 0.4);
    for (let i = 0; i < n; i++) {
      const [z0, z1] = [lerp(z[0], z[1], i / n), lerp(z[0], z[1], (i + 1) / n)], c = W(i * 3 + 1, 1.18), gap = D === 2 ? 0.012 : 0,
        runs: [number, number][] = hole && D && hole(o.trap![0], (z0 + z1) / 2) ? [[seen, o.trap![0] - 0.42], [o.trap![0] + 0.42, x[1]]] : [[seen, x[1]]];
      for (const [a, b] of runs) {
        quad(Y.m, [p(a, y - 0.05, z0 + gap), p(b, y - 0.05, z0 + gap), p(b, y - 0.05, z1 - gap), p(a, y - 0.05, z1 - gap)], [0, -1, 0], [tone(c, 0.75), tone(c, 1.05), tone(c, 1.05), tone(c, 0.75)], 0.5);
        if (o.top) quad(Y.m, [p(a, y, z0 + gap), p(b, y, z0 + gap), p(b, y, z1 - gap), p(a, y, z1 - gap)], UP, tone(c, 1.25));
      }
    }
    // what is over the cracks: the dark, or the room's own light
    if (D === 2 && !o.top) {
      const cells: [number, number][] = o.trap ? [[seen, o.trap[0] - 0.46], [o.trap[0] + 0.46, x[1]]] : [[seen, x[1]]];
      for (const [a, b] of cells) { const R = [p(a, y - 0.03, z[0]), p(b, y - 0.03, z[0]), p(b, y - 0.03, z[1]), p(a, y - 0.03, z[1])]; if (Y.lit > 0.02) { const g = R.map((q) => Y.glow.v(q, hex("#7a4a20"), [0, -1, 0], 0, 1)); Y.glow.quad(g[0], g[1], g[2], g[3]); } else quad(Y.m, R, [0, -1, 0], hex("#1a1715"), 0.3); }
    }
    // the edge of the boards
    quad(Y.m, [p(x[1], y - 0.06, z[0]), p(x[1], y - 0.06, z[1]), p(x[1], y, z[1]), p(x[1], y, z[0])], d(1, 0, 0), tone(trim, 1.25));
    for (const [e, s] of [[z[0], -1], [z[1], 1]]) quad(Y.m, [p(seen, y - 0.06, e), p(x[1], y - 0.06, e), p(x[1], y, e), p(seen, y, e)], d(0, 0, s), tone(trim, 1.2));
    if (!o.trap || !D) return;
    // the hatch: the room's light in it, its lid hanging down
    const [s, t] = o.trap, R = [p(s - 0.42, y - 0.01, t - 0.4), p(s + 0.42, y - 0.01, t - 0.4), p(s + 0.42, y - 0.01, t + 0.4), p(s - 0.42, y - 0.01, t + 0.4)];
    if (Y.lit > 0.02) { const g = R.map((q) => Y.glow.v(q, hex("#c98a44"), [0, -1, 0], 0, 1)); Y.glow.quad(g[0], g[1], g[2], g[3]); } else quad(Y.m, R, [0, -1, 0], hex("#1c1a18"), 0.3);
    for (const [a, b] of [[R[0], R[1]], [R[1], R[2]], [R[2], R[3]], [R[3], R[0]]]) timber(Y, add(a, [0, -0.06, 0]), add(b, [0, -0.06, 0]), 0.09, 0.09, tone(trim, 1.35));
    for (let i = 0; i < 3; i++) { const [a, b] = [lerp(-0.38, 0.38, i / 3), lerp(-0.38, 0.38, (i + 1) / 3) - 0.015], f = (u: number, y1: number): V3 => p(s + u, y - 0.08 - y1, t + 0.42 + 0.12 * y1); for (const e of [-1, 1]) quad(Y.m, [f(a, 0), f(b, 0), f(b, 0.78), f(a, 0.78)].map((q) => along(q, d(0, 0, 1), e * 0.02)), d(0, 0.1, e), W(i + 21, 1.3)); }
  };
  /** A strut from the rock at `foot` to the beam at `top`: hewn (0), a crooked trunk (1), two poles lashed together (2). */
  const prop = (top: V3, foot: V3, kind: number, id: number) => {
    const w = 0.19 + 0.05 * h1(id * 3.1), dir = norm(sub(top, foot)), side = norm(cross(dir, UP));
    if (kind === 0) timber(Y, foot, top, w, w * 1.1, W(id + 31, 1.05));
    if (kind === 1) {
      const n = [2, 4, 7][D], at = (t: number): V3 => along(along(mix(foot, top, t), side, 0.2 * Math.sin(t * 5.3 + id) * Math.sin(t * Math.PI)), norm(cross(side, dir)), 0.16 * Math.sin(t * 3.1 + id * 2) * Math.sin(t * Math.PI));
      for (let i = 0; i < n; i++) stick(Y, at(i / n), at((i + 1) / n), lerp(0.16, 0.105, i / n), lerp(0.16, 0.105, (i + 1) / n), W(id + 41, 1.0), { sides: [4, 5, 8][D] });
      if (D === 2) for (const t of [0.36, 0.63]) { const q = at(t); stick(Y, q, along(along(q, side, 0.3 * (id % 2 ? 1 : -1)), UP, 0.12), 0.055, 0.035, W(id + 43, 1.05), { sides: 5, cut: tone(trim, 2) }); }
    }
    if (kind === 2) {
      for (const s of [-1, 1]) stick(Y, along(foot, side, 0.1 * s), along(top, side, 0.085 * s), 0.1, 0.075, W(id + 51 + s, 1.08), { sides: [3, 5, 7][D] });
      if (D) for (const t of [0.3, 0.62, 0.86]) for (let i = 0; i < (D === 2 ? 4 : 1); i++) { const q = along(mix(foot, top, t), dir, i * 0.045); stick(Y, q, along(q, dir, D === 2 ? 0.04 : 0.16), 0.2, 0.2, tone(ROPE, 0.8 + 0.1 * (i % 2)), { sides: [4, 6, 10][D] }); }
    }
    // the block it bears against, under the beam
    if (D) timber(Y, add(top, [-0.34, -0.02, 0]), add(top, [0.26, -0.02, 0]), 0.24, 0.14, W(id + 61, 1.2));
  };
  const brace = (a: V3, b: V3, id: number) => timber(Y, a, b, 0.11, 0.13, W(id + 71, 1.1));
  const rail = (a: V3, b: V3, o: V3, h = 0.95) => {
    const len = Math.hypot(...sub(b, a)), dir = norm(sub(b, a)), n = Math.max(1, Math.round(len / 1.35)), m = Math.round(len / [1.4, 0.45, 0.24][D]);
    timber(Y, along(add(a, [0, h, 0]), dir, -0.1), along(add(b, [0, h, 0]), dir, 0.1), 0.1, 0.075, W(id(a), 1.3));
    for (let i = 0; i <= n; i++) { const q = mix(a, b, i / n); timber(Y, add(q, [0, -0.2, 0]), add(q, [0, h + (i % n ? 0 : 0.1), 0]), 0.09, 0.09, W(i + 3, 1.1), o); }
    if (D) timber(Y, add(a, [0, 0.16, 0]), add(b, [0, 0.16, 0]), 0.05, 0.06, W(7, 1.1));
    for (let i = 0; i < m; i++) { const q = mix(a, b, (i + 0.5) / m); if (D) stick(Y, add(q, [0, 0.1, 0]), add(q, [0, h, 0]), 0.022, 0.02, W(i + 17, 1.25), { sides: 3 }); }
  };
  const id = (a: V3) => Math.round(a[0] * 7 + a[1] * 5);
  /** A lantern on a cord: `drop` down from `a`. */
  const lamp = (a: V3, drop: number, r = 0.15) => {
    const c = add(a, [0, -drop, 0]), n = [4, 6, 8][D], R = (y: number, q: number) => Array.from({ length: n }, (_, i): V3 => [c[0] + Math.cos((i / n) * TAU) * q, c[1] + y, c[2] + Math.sin((i / n) * TAU) * q]), [A, B, C] = [R(-0.42, r * 0.7), R(-0.24, r * 1.08), R(-0.06, r * 0.75)];
    cord(Y, (u) => mix(a, c, u), 1, [0.02, 0.013, 0.01][D]);
    for (const [L, U] of [[A, B], [B, C]]) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, o = norm(sub(mix(L[i], U[j], 0.5), [c[0], (L[i][1] + U[j][1]) / 2, c[2]]));
      if (Y.lit > 0.02) { const g = [L[i], L[j], U[j], U[i]].map((q, e) => Y.glow.v(q, hex(e < 2 ? "#d99446" : "#e8b46a"), o, 0, 1)); Y.glow.quad(g[0], g[1], g[2], g[3]); } else quad(Y.m, [L[i], L[j], U[j], U[i]], o, tone(PAPER, 0.92 + 0.1 * (i % 2)));
    }
    quad(Y.m, A, [0, -1, 0], tone(trim, 0.8), 0.6);
    if (D) turned(Y, add(c, [0, -0.07, 0]), [[r * 1.15, 0], [r * 0.6, 0.07], [0.01, 0.1]], n, () => tone(trim, 0.9));
  };
  /** A basket on its rope, `drop` below `a`, and what is in it. */
  const basket = (a: V3, drop: number, i: number) => {
    const c = add(a, [0, -drop, 0]), n = [5, 8, 12][D], R = 0.33, at = (u: number, v: number): V3 => { const r = R * (0.72 + 0.28 * clamp(v) ** 0.6); return [c[0] + Math.cos(u) * r, c[1] - 0.55 + 0.42 * clamp(v), c[2] + Math.sin(u) * r]; };
    cord(Y, (u) => mix(a, add(c, [0, 0.35, 0]), u), 1, [0.024, 0.016, 0.013][D]);
    for (let j = 0; j < 3; j++) cord(Y, (u) => mix(add(c, [0, 0.35, 0]), at((j / 3) * TAU, 1), u), 1, [0.02, 0.012, 0.009][D]);
    sheet(Y.m, breaks(0, TAU, TAU / n), D === 2 ? [0, 0.25, 0.5, 0.75, 1] : [0, 1], at, (u) => [Math.cos(u), -0.2, Math.sin(u)], (_q, u, v) => ramp(WICKER, clamp(0.3 + 0.4 * v + (D === 2 ? 0.22 * Math.sin(u * 24 + Math.round(v * 4) * Math.PI) : 0))));
    quad(Y.m, breaks(0, TAU, TAU / n).slice(0, n).map((u) => at(u, 0)), [0, -1, 0], WICKER[0], 0.6);
    // (loaves, turnips, a cloth over them)
    for (let j = 0; j < [2, 4, 7][D]; j++) turned(Y, add(c, [0.17 * Math.cos(j * 2.4), -0.21, 0.17 * Math.sin(j * 2.4)]), [[0.02, 0], [0.11, 0.05], [0.09, 0.14], [0.01, 0.18]], [4, 5, 7][D], () => hex(["#a8743c", "#b99a6a", "#8c5b45", "#93a05a"][(j + i) % 4]));
  };
  const ladder = (a: V3, b: V3, side: V3, soft = false) => {
    const L = Math.hypot(...sub(b, a)), n = Math.round(L / [0.9, 0.42, 0.3][D]);
    for (const s of [-0.22, 0.22]) soft ? cord(Y, (u) => along(mix(a, b, u), side, s), 1, 0.014) : stick(Y, along(a, side, s), along(b, side, s), 0.045, 0.04, W(5, 1.4));
    for (let i = 0; i < n; i++) stick(Y, along(mix(a, b, (i + 0.5) / n), side, -0.24), along(mix(a, b, (i + 0.5) / n), side, 0.24), 0.026, 0.026, W(i + 77, 1.5), { sides: 3 });
  };
  const pole = (a: V3, b: V3, L: number, i: number) => { stick(Y, a, b, 0.05, 0.028, W(i, 1.3)); pennant(Y, add(b, [0, -0.12, 0.02]), L, 0.34, dye(i), LINEN[0]); };
  /** The foot wall of the part on the turf, from x0 to where the edge falls away. */
  const footing = (r: Room) => { const C = trade(r), S = sides({ x: [r.x[0], -0.75], z: r.z }); for (const s of ["back", "lo", "hi"] as Side[]) C.masonry(...S[s], 0, r.y, []); };
  const step = (x: number, z: number, y: number) => { if (y > 0.3) timber(Y, p(x - 0.32, 0.1, z - 0.62), p(x - 0.32, 0.1, z + 0.62), 0.5, 0.26, STONE[2]); };

  let flue: V3 | undefined;
  if (habit === 0) {
    // narrow and tall, its gable to the air: a beam out of the gable, a basket on its long rope
    const r: Room = { x: [-1.9, 3.2], z: [-1.45, 1.45], y: 0.45, h: 2.65, t: 5.25, wall: 0, ends: [0.45, 0.95], holes: { back: [[way(1.0, 0.47)]], out: [[win(0.98, 1.3, 0.82, 1.12), { shutters: 1, box: true }], [win(1.8, 3.72, 0.5, 0.7)]], lo: [[win(3.7, 1.45, 0.62, 0.9), { shutters: 2 }]], hi: [[win(2.6, 1.6, 0.7, 0.85)]] } };
    footing(r), step(-1.9, -0.45, 0.45), floor(r.x, r.z, r.y, [-1.2, 0.15, 1.2], { trap: [1.35, 0.72] });
    const C = room(r);
    flue = C.chimney(-1.3, -0.3, 4.3, 6.55, 0.3);
    prop(p(2.95, -0.03, -1.2), p(-1.4, -5.6, -0.9), 0, 1), prop(p(2.75, -0.03, 1.2), p(-1.5, -4.7, 1.35), 1, 2), prop(p(1.5, -0.03, 0.15), p(-1.2, -2.7, 0.1), 2, 3);
    brace(p(1.05, -2.4, -1.09), p(1.1, -1.95, 1.22), 1);
    timber(Y, p(2.6, 5.42, 0), p(4.75, 5.5, 0.05), 0.17, 0.2, W(3, 1.15)), brace(p(3.22, 4.7, 0), p(4.05, 5.4, 0.03), 2);
    if (D) turned(Y, p(4.6, 5.24, 0.05), [[0.05, 0], [0.12, 0.05], [0.05, 0.12]], [4, 6, 10][D], () => tone(trim, 0.7));
    basket(p(4.6, 5.3, 0.05), 8.6, 0), lamp(p(2.5, 0.1, -0.55), 0.75);
    pole(p(-1.5, 5.4, 0.1), p(-1.55, 7.9, 0.16), 2.3, 1);
  }
  if (habit === 1) {
    // two storeys, the upper one wider than the lower, with a gallery and its washing out over the air
    const a: Room = { x: [-2.0, 2.3], z: [-1.5, 1.4], y: 0.4, h: 2.35, wall: 1, lie: true, holes: { back: [[way(1.95, 0.42)]], out: [[win(0.85, 1.25, 0.62, 0.8)]], hi: [[win(3.1, 1.2, 0.8, 0.9), { shutters: -1 }]] } },
      b: Room = { x: [-1.5, 3.5], z: [-2.35, 2.1], y: 2.95, h: 2.15, t: 5.4, ridge: "z", wall: 0, over: 0.75, ends: [0.55, 0.6], holes: { out: [[way(1.0, 2.97)], [win(3.45, 3.75, 0.8, 0.95), { shutters: -1 }]], lo: [[win(3.4, 3.7, 0.66, 0.9), { shutters: 2 }], [win(2.2, 5.6, 0.5, 0.72)]], hi: [[win(1.7, 3.6, 0.85, 1.0), { box: true }]], back: [[win(3.3, 3.75, 0.6, 0.8)]] } };
    footing(a), step(-2.0, 0.45, 0.4), floor(a.x, a.z, a.y, [-1.2, 1.1], { trap: [1.2, -0.3] }), room(a);
    floor([-1.5, 4.45], [-2.35, 2.1], b.y, [-2.05, 0.6, 1.85], { back: -1.6, top: true, far: 0.1 });
    const C = room(b);
    flue = C.chimney(-0.9, -1.1, 6.1, 8.9, 0.33);
    for (const [z, x] of [[-2.05, 0.4], [1.85, 0.9]]) brace(p(x, 1.3, z < 0 ? -1.52 : 1.42), p(x + 0.1, 2.55, z), 3 + x);
    for (const z of [-1.05, 0.9]) brace(p(2.33, 1.55, z), p(3.3, 2.7, z + 0.05), 5 + z);
    prop(p(4.1, 2.46, -2.05), p(-1.3, -6.4, -1.5), 0, 4), prop(p(3.9, 2.46, 0.6), p(-1.5, -5.1, 0.5), 1, 5), prop(p(2.0, -0.08, 1.1), p(-1.2, -3.3, 1.5), 2, 6), prop(p(1.9, -0.08, -1.2), p(-1.0, -2.6, -1.0), 0, 7);
    rail(p(4.4, 2.95, -2.3), p(4.4, 2.95, 0.55), d(1, 0, 0)), rail(p(3.55, 2.95, -2.3), p(4.4, 2.95, -2.3), d(0, 0, -1)), rail(p(3.55, 2.95, 0.55), p(4.4, 2.95, 0.55), d(0, 0, 1));
    for (const z of [-2.15, 0.4]) stick(Y, p(4.2, 2.86, z), p(5.5, 3.0, z - 0.03), 0.045, 0.035, W(3 + z, 1.4));
    const line = slack(p(5.42, 2.98, -2.18), p(5.42, 2.98, 0.37), 0.12); cord(Y, line, [2, 5, 9][D], [0.018, 0.01, 0.008][D]);
    hung(Y, line, 2.55, [1, 0, 0], [{ u: 0.22, w: 0.85, h: 1.35, c: LINEN[0], band: dye(0) }, { u: 0.55, w: 0.55, h: 0.7, c: dye(1), shirt: true }, { u: 0.83, w: 0.62, h: 1.0, c: LINEN[1] }]);
    lamp(p(3.9, 2.7, 1.5), 0.5);
  }
  if (habit === 2) {
    // two grown together, one half a storey and more below the other, a stair between them
    const a: Room = { x: [-2.1, 2.3], z: [0.6, 3.75], y: 0.5, h: 2.4, t: 5.15, wall: 2, lie: true, ends: [0.45, 0.8], holes: { back: [[way(1.95, 0.52)]], out: [[win(2.1, 1.5, 0.75, 1.0), { shutters: -1 }]], hi: [[win(2.9, 1.5, 0.66, 0.9), { shutters: 1, box: true }]], lo: [[win(3.6, 1.55, 0.5, 0.7)]] } },
      b: Room = { x: [-0.4, 4.2], z: [-3.95, -0.75], y: -2.05, h: 2.2, t: 4.75, ridge: "z", wall: 1, over: 0.55, holes: { out: [[win(1.15, -1.15, 0.9, 0.95), { shutters: 1 }]], hi: [[way(3.4, -2.03, 0.88, 1.78)]], lo: [[win(3.2, -1.2, 0.62, 0.85), { box: true }], [win(2.35, 0.75, 0.46, 0.62)]] } };
    footing(a), step(-2.1, 2.55, 0.5), floor(a.x, a.z, a.y, [0.9, 3.45]), room(a);
    floor([-0.4, 4.2], b.z, b.y, [-3.6, -2.2, -1.0], { trap: [2.2, -2.7] });
    const C = room(b);
    flue = C.chimney(-0.6, -0.9, 1.5, 4.0, 0.3);
    // the landing at the lower one's door, the stair down to it from the turf
    floor([2.35, 3.85], [-0.75, 0.5], b.y, [], { top: true });
    const [t, f] = [p(-0.55, 0.12, -0.12), p(2.4, -2.05, -0.12)], N = [4, 7, 11][D];
    for (const s of [-0.48, 0.48]) timber(Y, along(add(t, [-0.3, 0, 0]), [0, 0, 1], s), along(add(f, [0.1, 0.05, 0]), [0, 0, 1], s), 0.07, 0.26, W(4 + s, 1.05));
    for (let i = 0; i < N; i++) { const q = add(mix(t, f, (i + 0.4) / N), [0, 0.12, 0]); timber(Y, along(q, [0, 0, 1], -0.47), along(q, [0, 0, 1], 0.47), (2.95 / N) * 0.92, 0.05, W(i + 5, 1.4)); }
    rail(p(3.8, b.y, -0.7), p(3.8, b.y, 0.45), d(1, 0, 0)), rail(p(2.5, b.y, 0.45), p(3.8, b.y, 0.45), d(0, 0, 1));
    prop(p(2.0, 0.02, 0.9), p(-1.4, -4.4, 1.1), 1, 1), prop(p(2.05, 0.02, 3.45), p(-1.3, -3.6, 3.0), 0, 2), prop(p(4.0, -2.55, -3.6), p(-1.5, -7.9, -3.0), 0, 3), prop(p(3.9, -2.55, -1.0), p(-1.4, -6.9, -0.7), 2, 4), prop(p(2.2, -2.55, -2.2), p(-1.1, -5.2, -2.4), 1, 5);
    brace(p(1.6, -5.0, -3.3), p(1.65, -4.65, -0.85), 6);
    // washing across the gap, from the one's gable to a pole on the other's corner
    stick(Y, p(4.28, -1.9, -3.75), p(4.45, 2.35, -3.8), 0.05, 0.035, W(8, 1.35));
    const [A, B] = [p(2.42, 2.95, 0.75), p(4.44, 2.2, -3.8)], line = slack(A, B, 0.25), L = Math.hypot(...sub(A, B)); cord(Y, line, [3, 7, 14][D], [0.018, 0.01, 0.008][D]);
    hung(Y, line, L, d(1, 0, 0.35), [{ u: 0.2, w: 0.95, h: 1.2, c: LINEN[2], band: dye(2) }, { u: 0.44, w: 0.5, h: 0.65, c: dye(0), shirt: true }, { u: 0.62, w: 0.4, h: 0.85, c: dye(3) }, { u: 0.8, w: 0.8, h: 1.05, c: LINEN[1] }]);
    lamp(p(1.7, 0.2, 2.1), 0.7), basket(p(2.2, -2.0, -2.7), 3.4, 1);
  }
  if (habit === 3) {
    // no house: a floor over the clouds, a roof on six posts, a bench; its struts spread from one foot
    const r: Room = { x: [-1.0, 3.5], z: [-1.95, 1.95], y: 0.35, h: 2.45, t: 4.3, ridge: "z", wall: 1, lie: true, over: 0.7, ends: [0.55, 0.55], without: ["out", "back", "lo", "hi"] }, H = r.y + r.h, T = r.y + r.t!;
    floor(r.x, r.z, r.y, [-1.6, 0, 1.6], { top: true });
    const C = room(r), S = sides(r);
    for (const s of ["lo", "hi"] as Side[]) C.clad(...S[s], H + 0.05, H + 0.05, [], [2.25, T]);
    for (const x of [-0.85, 1.35, 3.35]) for (const z of [-1.8, 1.8]) { timber(Y, p(x, x < 0 ? -1.2 : r.y - 0.1, z), p(x, H, z), 0.17, 0.17, W(x * 3 + z, 1.1), d(1, 0, 0)); if (D) for (const e of [-1, 1]) if (x + e * 0.6 > -1 && x + e * 0.6 < 3.5) brace(p(x, H - 0.65, z), p(x + e * 0.6, H - 0.08, z), x + z + e); }
    for (const z of [-1.8, 1.8]) timber(Y, p(-1.2, H + 0.02, z), p(3.75, H + 0.02, z), 0.17, 0.2, W(z, 1.05));
    for (const x of [-0.85, 1.35, 3.35]) timber(Y, p(x, H + 0.04, -2.2), p(x, H + 0.04, 2.2), 0.16, 0.18, W(x + 7, 1.0));
    rail(p(3.4, r.y, -1.8), p(3.4, r.y, 1.8), d(1, 0, 0)), rail(p(0.2, r.y, -1.8), p(3.4, r.y, -1.8), d(0, 0, -1)), rail(p(-0.8, r.y, 1.8), p(3.4, r.y, 1.8), d(0, 0, 1));
    for (const [a, b] of [[p(2.75, 0.8, -1.35), p(2.75, 0.8, 0.95)], [p(0.6, 0.78, 1.35), p(2.2, 0.78, 1.35)]]) { timber(Y, a, b, 0.38, 0.07, W(11, 1.5)); for (const t of [0.1, 0.9]) timber(Y, add(mix(a, b, t), [0, -0.45, 0]), add(mix(a, b, t), [0, -0.03, 0]), 0.28, 0.08, W(12, 1.3), norm(sub(b, a))); }
    const foot = p(-1.3, -5.3, 0.25);
    prop(p(3.2, -0.13, -1.6), foot, 0, 1), prop(p(3.05, -0.13, 1.6), add(foot, [0, 0.25, 0]), 0, 2), prop(p(1.7, -0.13, 0), add(foot, [0, 0.8, 0]), 1, 3);
    brace(p(1.15, -2.37, -0.75), p(1.1, -2.25, 1.02), 4);
    step(-1.0, 0, 0.35), lamp(p(1.35, H - 0.05, -0.5), 0.45, 0.19);
    // strips that people have tied to its beam, and a long one on a pole
    const line = slack(p(3.5, H - 0.12, -1.75), p(3.5, H - 0.12, 1.75), 0.1); cord(Y, line, [2, 5, 10][D], [0.016, 0.01, 0.008][D]);
    hung(Y, line, 3.5, [1, 0, 0], [0.06, 0.15, 0.22, 0.34, 0.41, 0.55, 0.61, 0.72, 0.84, 0.93].filter((_, i) => D || i % 3 === 0).map((u, i) => ({ u, w: D ? 0.14 : 0.3, h: 0.35 + 0.4 * h1(i * 5.3 + Y.ph), c: i % 3 === 1 ? LINEN[0] : dye(i) })));
    pole(p(3.4, 1.2, 1.92), p(3.75, 4.9, 2.35), 3.0, 2);
  }
  if (habit === 4) {
    // it goes down over the edge: a small room on the turf, a larger one hung below it, a third below that
    const a: Room = { x: [-2.0, 1.6], z: [-1.35, 1.35], y: 0.4, h: 2.35, t: 4.7, wall: 0, ends: [0.45, 0.7], holes: { back: [[way(0.95, 0.42)]], out: [[win(1.75, 1.75, 0.55, 0.75)]], lo: [[win(2.6, 1.4, 0.7, 0.9), { shutters: 2 }]] } },
      b: Room = { x: [-1.0, 3.4], z: [-1.75, 1.75], y: -2.6, h: 2.9, wall: 2, lie: true }, c: Room = { x: [-1.1, 2.5], z: [0.3, 3.1], y: -5.0, h: 2.05, wall: 1 };
    footing(a), step(-2.0, -0.4, 0.4), room(a);
    const C = trade(b), y1 = 0.2, y0 = 1.42;
    // the second room: under a roof that leans on the first
    for (const s of ["lo", "hi"] as Side[]) {
      const [q, , n] = sides(b)[s], z = s === "lo" ? b.z[0] : b.z[1], [m, e] = [p(1.6, 0, z), p(3.4, 0, z)], h: Hole = s === "lo" ? win(0.95, -1.75, 0.8, 1.0) : win(0.6, -1.3, 0.5, 0.7);
      C.clad(q, m, n, b.y, 0.3, []), C.clad(m, e, n, b.y, y1, [h], [0, y0]), C.fill(m, e, n, h, s === "lo" ? { shutters: 1, box: true } : {});
      quad(Y.m, [p(-1, 0.3, z), p(1.6, 0.3, z), p(1.6, 0.42, Math.sign(z) * 1.35), p(-1, 0.42, Math.sign(z) * 1.35)], UP, tone(trim, 1.3));
      if (D) { const o = C.on(m, e, n); timber(Y, o(-2.6, b.y, 0.05), o(1.86, b.y, 0.05), 0.16, 0.2, trim), timber(Y, o(1.74, b.y, 0.045), o(1.74, y1, 0.045), 0.15, 0.04, tone(trim, 1.12), n), timber(Y, o(0, b.y, 0.045), o(0, y0, 0.045), 0.15, 0.04, tone(trim, 1.12), n), timber(Y, o(-2.6, 0.24, 0.05), o(0, 0.24, 0.05), 0.12, 0.17, trim); }
    }
    const [q, e, n] = sides(b).out, hs: Opening[] = [[win(1.2, -1.7, 0.7, 0.95), { shutters: -1 }], [win(2.6, -1.25, 0.95, 0.75)]];
    C.clad(q, e, n, b.y, y1, hs.map((h) => h[0])); for (const [h, o] of hs) C.fill(q, e, n, h, o);
    if (D) { const o = C.on(q, e, n); timber(Y, o(-0.06, b.y, 0.05), o(3.56, b.y, 0.05), 0.16, 0.2, trim); for (const s of [0.06, 3.44]) timber(Y, o(s, b.y, 0.045), o(s, y1, 0.045), 0.15, 0.04, tone(trim, 1.12), n); }
    lean(p(1.58, 1.5, -2.2), p(1.58, 1.5, 2.25), p(4.0, -0.12, -2.2), p(4.0, -0.12, 2.25), b, 50);
    floor(b.x, b.z, b.y, [-1.45, 0.1, 1.45], { back: -1.9 });
    // the third: under the second, a step to the side of it, its own roof over what stands out
    const E = trade(c), S = sides(c), [H, zi] = [c.y + c.h, 1.75];
    E.clad(...S.lo, c.y, H, []);
    { const h = win(1.9, -4.62, 0.8, 0.68); E.clad(...S.hi, c.y, -3.55, [h]), E.fill(...S.hi, h, { shutters: -1 }); }
    { const [o1, o2, no] = S.out, m = p(2.5, 0, zi), h = way(0.75, -4.98, 0.85, 1.74); E.clad(o1, m, no, c.y, H, [h]), E.fill(o1, m, no, h), E.clad(m, o2, no, c.y, -3.55, [], [0, H + 0.02]); if (D) { const o = E.on(o1, o2, no); for (const [s, y] of [[0.06, H], [1.45, H], [2.74, -3.55]]) timber(Y, o(s, c.y, 0.045), o(s, y, 0.045), 0.15, 0.04, tone(trim, 1.12), no); } }
    lean(p(-0.9, -2.75, zi - 0.1), p(3.05, -2.75, zi - 0.1), p(-0.9, -3.95, 3.65), p(3.05, -3.95, 3.65), c, 60);
    floor([-1.1, 3.5], c.z, c.y, [0.6, 2.8], { back: -1.9, top: true, trap: [1.2, 1.7], far: 0.1 });
    rail(p(3.42, c.y, 0.35), p(3.42, c.y, 3.05), d(1, 0, 0)), rail(p(2.55, c.y, 0.35), p(3.42, c.y, 0.35), d(0, 0, -1)), rail(p(2.55, c.y, 3.05), p(3.42, c.y, 3.05), d(0, 0, 1));
    flue = trade(a).chimney(-0.9, 0.35, 4.0, 5.9, 0.28);
    prop(p(3.15, -3.08, -1.45), p(-1.4, -8.0, -1.0), 1, 1), prop(p(3.1, -5.48, 0.6), p(-1.5, -9.4, 0.7), 0, 2), prop(p(3.0, -5.48, 2.8), p(-1.4, -8.6, 2.3), 2, 3);
    ladder(p(1.2, c.y - 0.05, 1.7), p(1.32, c.y - 4.2, 1.72), [0, 0, 1], true);
    // sheets out of the second room's window, over the gallery's rail; a lamp under its corner
    const line = slack(p(3.5, -0.75, -1.65), p(3.95, -1.6, 3.2), 0.1); stick(Y, p(3.42, c.y, 3.05), p(3.97, -1.5, 3.22), 0.045, 0.035, W(9, 1.35)), cord(Y, line, [3, 6, 12][D], [0.018, 0.01, 0.008][D]);
    hung(Y, line, 4.9, [1, 0, 0], [{ u: 0.62, w: 0.9, h: 1.25, c: LINEN[0], band: dye(1) }, { u: 0.84, w: 0.52, h: 0.68, c: dye(2), shirt: true }]);
    lamp(p(2.9, -2.95, -0.7), 0.6);
  }
  return { out: built(Y, [0, 0], 0), flue };
}

/** Where the smoke comes out of an `edgehouse`, in its own frame; none from the open one (seed 3 of five). */
export const edgeFlue = (seed: number, P: Params = {}): V3 | undefined => hang(seed, { ...P, detail: 0 }).flue;

/** Washing on a line along x: y 0 its two ends, everything hangs below; `span` (9), `sag` (0.05 of it). Four lots of it. */
const washline: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, L = Number(P.span ?? 9), habit = ((Math.floor(seed) % 4) + 4) % 4, line = slack([-L / 2, 0, 0], [L / 2, 0, 0], Number(P.sag ?? 0.05) * L);
  Y.leaf.aloft = true;
  cord(Y, line, [3, 8, 18][D], [0.018, 0.01, 0.008][D]);
  const lot: Piece[] = [], dye = (i: number) => DYED[(i + habit) % 5];
  // (never two alike side by side, a gap here and there where something has been taken in already)
  for (let s = 0.35 + 0.3 * h1(Y.ph), i = 0; s < L - 0.6; i++) {
    const e = h1(i * 3.7 + habit * 11), kind = (i * 3 + habit) % 5, w = [0.95, 0.5, 0.36, 1.25, 0.6][kind] * (0.88 + 0.24 * h1(i * 5.9 + Y.ph));
    if (s + w > L - 0.3) break;
    if (!(i % 4 === 2 && e > 0.4)) lot.push({ u: (s + w / 2) / L, w, h: [1.25, 0.66, 0.95, 1.05, 0.7][kind] * (0.9 + 0.2 * e), c: kind === 0 || kind === 3 ? LINEN[i % 3] : dye(i), band: kind === 0 ? dye(i + 2) : undefined, shirt: kind === 1 });
    s += w + (kind === 1 || (i * 3 + 3 + habit) % 5 === 1 ? 0.24 : 0.09) + 0.35 * e * e;
  }
  hung(Y, line, L, [0, 0, 1], lot);
  return built(Y, [0, 0], 0);
};
/** Small cloths on a line along x, for a gate, a pass or between two roofs: y 0 its two ends; `span` (16), `sag` (0.07 of it). */
const flagline: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, L = Number(P.span ?? 16), habit = ((Math.floor(seed) % 3) + 3) % 3, line = slack([-L / 2, 0, 0], [L / 2, 0, 0], Number(P.sag ?? 0.07) * L), n = Math.round(L / [0.9, 0.46, 0.46][D]);
  Y.leaf.aloft = true;
  cord(Y, line, [4, 10, 24][D], [0.018, 0.01, 0.008][D]);
  hung(Y, line, L, [0, 0, 1], Array.from({ length: n }, (_, i): Piece => ({ u: (i + 0.5 + 0.35 * (h1(i * 3.3 + Y.ph) - 0.5)) / n, w: (D ? 0.27 : 0.5) * (0.85 + 0.3 * h1(i * 7.7)), h: [0.38, 0.5, 0.32][habit] * (0.7 + 0.6 * h1(i * 5.1 + Y.ph)), c: mix([LINEN[0], DYED[0], DYED[1], DYED[2], DYED[3]][(i * 2 + habit) % 5], LINEN[1], 0.15 + 0.35 * h1(i * 9.1)) })).filter((_, i) => h1(i * 13.7 + Y.ph) > 0.1));
  return built(Y, [0, 0], 0);
};

export const OVERHANG_BUDGET: Record<string, number[]> = { edgehouse: [720, 3300, 10500], washline: [100, 420, 1500], flagline: [120, 1300, 4200] };
export const OVERHANG: Record<string, Model> = { edgehouse: (seed, P) => hang(seed, P).out, washline, flagline };
