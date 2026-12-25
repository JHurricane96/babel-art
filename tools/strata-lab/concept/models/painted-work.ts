// What people work with round a hamlet: a windmill, a water mill, a beehive-shaped store, walls about the fields, a sailing boat.
// Built with the dwellings' kit (painted-homes.ts). What turns (a mill's sails, a wheel) is drawn standing still in its place, and can be
// had by itself, about the origin, to be turned: `windsails` and `millwheel`; `turning` says where it goes and about what.
import { UP, add, along, cross, hex, lerp, mix, mul, norm, rng, smooth, sub, tone, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import { breaks, built, place, quad, round, sheet, stick, timber, turned, walled, yard, type Hole, type Way, type Yard } from "./painted-homes";
import { chunk, colours, dab, h1, habitOf, mottle, r_ } from "./painted-kit";
import { tufts } from "./painted-wayside";
import type { MeshData, Model, Params } from "./types";

const DEG = Math.PI / 180,
  /** All of it `k` times as big (what is under the ground too). */
  scaled = (parts: MeshData[], k: number) => (k === 1 ? parts : parts.map((d) => { for (let i = 0; i < d.positions.length; i++) d.positions[i] *= k; return d; })),
  ringWay = (r: number, cx = 0, cz = 0): Way => ({ L: TAU * r, corners: [], at: (s) => ({ p: [cx + Math.cos(s / r) * r, 0, cz + Math.sin(s / r) * r], n: azel(s / r, 0) }) }),
  STRAW = colours("#6d6049", "#8d7e62", "#a69877"),
  GREY = colours("#5d5954", "#77726b", "#918b82");

/** A wall's colour: limewash or mud, mottled, streaked, dirty along the ground, worn through to the stone in places. */
const washed = (Y: Yard, base: V3, stone: V3, worn = 0.5) => {
  const bare = (p: V3) => smooth(0.66 - 0.35 * worn, 0.86 - 0.35 * worn, 0.5 + 0.5 * Math.sin(p[0] * 1.3 + p[1] * 0.9 + Y.ph) * Math.sin(p[2] * 1.5 - p[1] * 1.2 + Y.ph * 1.7) + 0.16 * Math.sin(p[0] * 4.1 + p[2] * 3.7 + p[1] * 3.1));
  return { bare, col: (p: V3): V3 => mix(mix(tone(base, mottle(p, 1.2, Y.ph) * (0.97 + 0.05 * Math.sin(p[0] * 7 + p[2] * 9))), stone, 0.75 * bare(p)), tone(stone, 0.7), 0.6 * (1 - smooth(0, 0.7, p[1]))) };
};
/** The stones that show where the wash has gone: faces let into the wall. `at` a place on it, `n` which way it looks there. */
function showing(Y: Yard, count: number, L: number, H: number, at: (s: number, y: number) => { p: V3; n: V3 }, bare: (p: V3) => number, c: V3, no: (s: number, y: number) => boolean = () => false) {
  if (Y.detail < 1) return;
  const row = Y.detail > 1 ? 0.27 : 0.42;
  for (let i = 0; i < count * (Y.detail > 1 ? 1 : 0.35); i++) {
    const j = Math.floor(h1(i * 3.7 + Y.ph) * (H / row)),
      w = row * (0.7 + 0.8 * h1(i * 5.3)),
      s = h1(i * 7.9 + Y.ph) * L,
      y = (j + 0.5) * row,
      { p, n } = at(s, y);
    if (no(s, y) || bare(p) < 0.35 || [-1, 1].some((k) => { const m = at(s + k * w * 1.15, y).n; return m[0] * n[0] + m[2] * n[2] < 0.93; })) continue;
    const d = norm(cross(UP, n)),
      h = row * 0.42,
      e = (k: number) => 0.8 + 0.35 * h1(i * 2.3 + k * 4.1),
      q = (a: number, b: number, k: number): V3 => along(along(along(p, d, a * w * e(k)), UP, b * h * e(k + 4)), n, 0.025);
    quad(Y.m, [q(-1, -1, 0), q(1, -1, 1), q(1, 1, 2), q(-1, 1, 3)], norm(add(n, [0.2 * (e(9) - 1), 0.3 * (e(10) - 0.9), 0.2 * (e(11) - 1)])), tone(c, 0.86 + 0.32 * h1(i * 9.1)));
  }
}
/** A squared stone: `o` the way its face looks, `half` how deep, high and wide it is each way; no two corners alike. */
function slab(Y: Yard, c: V3, o: V3, half: V3, col: V3, id: number, worn = 0.16) {
  const d = norm(cross(UP, o)),
    P = (x: number, u: number, v: number): V3 => { const q = h1(x * 3.1 + u * 7.3 + v * 13.7 + id * 1.9 + Y.ph); return along(along(along(c, o, x * half[0] * (1 - worn * q)), UP, u * half[1] * (1 - worn * 1.2 * h1(q * 37))), d, v * half[2] * (1 - worn * h1(q * 91))); },
    e = (k: number) => h1(id * 3.3 + k * 5.1);
  quad(Y.m, [P(1, -1, -1), P(1, -1, 1), P(1, 1, 1), P(1, 1, -1)], norm(along(along(o, UP, 0.12 + 0.3 * (e(1) - 0.5)), d, 0.35 * (e(2) - 0.5))), tone(col, 0.95 + 0.1 * e(3)));
  quad(Y.m, [P(-1, 1, -1), P(1, 1, -1), P(1, 1, 1), P(-1, 1, 1)], UP, tone(col, 1.1));
  if (Y.detail) for (const v of [-1, 1]) quad(Y.m, [P(-1, -1, v), P(1, -1, v), P(1, 1, v), P(-1, 1, v)], mul(d, v), tone(col, 0.78), 0.55);
  if (Y.detail > 1) quad(Y.m, [P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)], [0, -1, 0], tone(col, 0.6), 0.4);
}
/** A stone that has ground its last, leaned against the wall at angle `a` of a round of radius `r`, or on the wall that looks to `o` at `foot`. */
function grindstone(Y: Yard, foot: V3, o0: V3, R: number, col: V3) {
  if (!Y.detail) return;
  const n = [0, 9, 16][Y.detail],
    o = norm(along(o0, UP, 0.3)),
    s = norm(cross(UP, o)),
    u = norm(cross(o, s)),
    c = along(foot, UP, R * 0.9),
    rim = (q: number, r: number) => Array.from({ length: n }, (_, i) => along(along(along(c, s, Math.cos((i / n) * TAU) * r), u, Math.sin((i / n) * TAU) * r), o, q)),
    [a, b, e] = [rim(0, R), rim(0.15, R), rim(0.155, R * 0.17)];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; quad(Y.m, [a[i], a[j], b[j], b[i]], sub(mix(a[i], a[j], 0.5), c), tone(col, 0.85)); quad(Y.m, [e[i], e[j], b[j], b[i]], o, tone(col, 0.94 + 0.12 * h1(i * 3.7))); }
  quad(Y.m, e, o, hex("#35322e"));
}
/** Slates, tiles or shingles in rows from the ridge (v 0) to the eaves (1), each its own shade, each row lying over the next. */
function slates(Y: Yard, at: (u: number, v: number) => V3, n: V3, rows: number, cols: number, thick: number, cs: V3[], id: number) {
  for (let j = 0; j < rows; j++) {
    const [v0, v1] = [j / rows, (j + 1) / rows + (j + 1 < rows ? 0.02 : 0)],
      off = j % 2 ? 0.5 : 0;
    for (let i = 0; i < cols + (off ? 1 : 0); i++) {
      const [u0, u1] = [Math.max(0, (i - off) / cols), Math.min(1, (i + 1 - off) / cols)],
        e = h1(i * 3.3 + j * 7.7 + id + Y.ph),
        c = tone(ramp(cs, 0.15 + 0.7 * e), 0.95 + 0.1 * h1(i + j * 3)),
        q = (u: number, v: number, o: number) => along(at(u, v), n, o),
        drop = v1 + (j + 1 < rows ? 0.012 * (h1(i * 5 + j + id) - 0.5) : 0),
        t = thick * (0.85 + 0.4 * e);
      quad(Y.m, [q(u0, v0, 0), q(u1, v0, 0), q(u1, drop, t), q(u0, drop, t)], n, [tone(c, 1.04), tone(c, 1.04), tone(c, 0.94), tone(c, 0.94)]);
      if (Y.detail) quad(Y.m, [q(u0, drop, t), q(u1, drop, t), q(u1, drop, -0.02), q(u0, drop, -0.02)], norm(sub(at(0.5, 1), at(0.5, 0))), tone(c, 0.5), 0.5);
    }
  }
}
/** A round roof of straw about `c`: a cone, its layers hanging one over the other, ragged at the hem. */
export function thatched(Y: Yard, c: V3, r: number, tall: number, cs = STRAW, knot = true) {
  const n = [8, 12, 20][Y.detail],
    prof = (t: number) => lerp(0.05, r, (1 - t) ** 0.9),
    straw = (p: V3, t: number) => tone(ramp(cs, 0.42 + 0.2 * Math.sin(Math.atan2(p[2] - c[2], p[0] - c[0]) * 9 + Y.ph) + 0.15 * t), (0.86 + 0.16 * ((t * 4) % 1)) * mottle(p, 0.8, Y.ph));
  turned(Y, c, [0, 0.25, 0.5, 0.75, 1].map((t): [number, number] => [prof(t) * (Y.detail ? 1 : 1.05), t * tall - (Y.detail || t ? 0 : 0.1 * tall)]), n, straw);
  // (its under side, dark)
  quad(Y.m, Array.from({ length: n }, (_, i) => along(c, azel((i / n) * TAU, 0), r * 0.99)), [0, -1, 0], hex("#3a3328"), 0.3);
  const layers = [1, 3, 5][Y.detail],
    per = [0, 30, 58][Y.detail];
  for (let j = 0; j < layers; j++)
    for (let i = 0; i < per * (1 - 0.13 * j); i++) {
      const t = j / layers,
        a = ((i + 0.6 * h1(i * 3.1 + j * 7)) / (per * (1 - 0.13 * j))) * TAU,
        up = t + 0.13 + 0.05 * h1(i + j * 3),
        out = norm(along(mul(azel(a, 0), tall), UP, r)),
        p = along(add(c, [Math.cos(a) * prof(up), up * tall, Math.sin(a) * prof(up)]), out, 0.03),
        low = t - 0.05 - 0.05 * h1(i * 5 + j),
        q = along(add(c, [Math.cos(a) * (prof(Math.max(0, low)) + 0.05), low * tall, Math.sin(a) * (prof(Math.max(0, low)) + 0.05)]), out, 0.05),
        k = straw(p, h1(i * 7 + j));
      dab(Y.m, p, q, azel(a + Math.PI / 2, 0), ((TAU * prof(t)) / per) * 2.1, out, tone(k, 0.95), tone(k, 1.12), 0, 0, 0.85);
    }
  if (knot) stick(Y, add(c, [0, tall * 0.95, 0]), add(c, [0.02, tall * 1.1, 0.02]), 0.09, 0.05, tone(cs[0], 0.95));
}
/** Upright boards from `a` to `b`, from y0 to `top(u)`, looking to `n`. */
export function boards(Y: Yard, a: V3, b: V3, y0: number, top: (u: number) => number, n: V3, count: number, cs: V3[], o: { gap?: number } = {}) {
  for (let i = 0; i < count; i++) {
    const [u, v] = [i / count, (i + 1) / count],
      g = Y.detail === 2 ? (o.gap ?? 0.008) : 0,
      c = tone(ramp(cs, 0.1 + 0.8 * h1(i * 3.7 + a[0] * 2 + a[2] + Y.ph)), 0.94 + 0.1 * h1(i * 7.1)),
      P = (w: number, y: number, k: number): V3 => along(add(mix(a, b, w), [0, y, 0]), norm(sub(b, a)), k);
    quad(Y.m, [P(u, y0, g), P(v, y0, -g), P(v, top(v), -g), P(u, top(u), g)], n, [tone(c, 0.74), tone(c, 0.74), c, c]);
  }
}
export const dark = (Y: Yard, q: V3[], n: V3, s: number) => {
  // a window laid on a wall that is not pierced for it
  if (h1(s * 3.7 + Y.ph) < Y.lit) { const g = q.map((x, i) => Y.glow.v(x, hex(i < 2 ? "#a8622a" : "#cf8a42"), n, 0, 1)); Y.glow.quad(g[0], g[1], g[2], g[3]); }
  else quad(Y.m, q, n, colours("#201f20", "#201f20", "#3a3b3e", "#3a3b3e"), 0.5);
};

// ------------------------------------------------------------ the windmill

interface Mill {
  kind: "tower" | "island" | "post" | "smock";
  /** Height of the wall, its radius at the foot and at the top. */
  H: number;
  r0: number;
  r1: number;
  /** Where the sails' middle is, how long an arm, how far the axle looks up (degrees), how many arms; how it stands. */
  hub: [number, number];
  R: number;
  tilt: number;
  arms: number;
  at: number;
  wash: string;
  cloth: string;
  /** Sails taken in, all but a part (0 to 1); arms broken off short. */
  furled?: number;
  broken?: number[];
}
const MILLS: Mill[] = [
  { kind: "tower", H: 7, r0: 2.75, r1: 1.95, hub: [2.95, 7.75], R: 5.7, tilt: 8, arms: 4, at: 0.45, wash: "#a09888", cloth: "#a59a84" },
  { kind: "island", H: 4.7, r0: 2.5, r1: 2.3, hub: [3.1, 5.15], R: 4.3, tilt: 6, arms: 10, at: 0.1, wash: "#aeaaa2", cloth: "#b0a792" },
  { kind: "post", H: 6.1, r0: 1.6, r1: 1.35, hub: [2.45, 5.55], R: 4.9, tilt: 7, arms: 4, at: 0.7, wash: "#6d6357", cloth: "#9b8c74" },
  { kind: "tower", H: 6.1, r0: 2.6, r1: 2, hub: [2.95, 6.8], R: 5.2, tilt: 8, arms: 4, at: 0.2, wash: "#8c8376", cloth: "#8d816c", furled: 1, broken: [2] },
  { kind: "smock", H: 7.9, r0: 2.95, r1: 1.7, hub: [2.75, 8.6], R: 6, tilt: 8, arms: 4, at: 0.95, wash: "#615d58", cloth: "#94613f" },
  { kind: "island", H: 5.2, r0: 2.45, r1: 2.2, hub: [3, 5.65], R: 4.4, tilt: 6, arms: 8, at: 0.3, wash: "#a08d74", cloth: "#a8977a", furled: 0.4 },
];
const millTop = (M: Mill) => M.hub[1] + M.R;
/** The sails about `c`, their axle looking along `ax`, turned by `turn` (radians). */
function sails(Y: Yard, M: Mill, c: V3, ax: V3, turn: number) {
  const U = norm(cross([0, 0, 1], ax)),
    P = (phi: number, r: number, s = 0, o = 0): V3 => {
      const d = along(mul(U, Math.cos(phi)), [0, 0, 1], Math.sin(phi)),
        t = along(mul(U, -Math.sin(phi)), [0, 0, 1], Math.cos(phi));
      return along(along(along(c, d, r), t, s), ax, o);
    },
    wood = hex("#6b5b4a"),
    cloth = hex(M.cloth),
    { R } = M,
    /** Both faces of a cloth. */
    spread = (us: number[], vs: number[], at: (u: number, v: number) => V3, col: (p: V3, u: number, v: number) => V3) => {
      for (const f of [1, -1]) sheet(Y.m, us, vs, (u, v) => along(at(u, v), ax, 0.012 * f), () => mul(ax, f), (p, u, v) => tone(col(p, u, v), f > 0 ? 1 : 0.86));
    };
  stick(Y, along(c, ax, -0.1), along(c, ax, 0.35), 0.3, 0.24, tone(wood, 0.8), { sides: [5, 7, 10][Y.detail], cut: tone(wood, 1.2) });
  if (M.kind === "island") {
    // poles, a three-cornered cloth on each, its loose corner tied to the next pole
    const step = TAU / M.arms;
    for (let i = 0; i < M.arms; i++) {
      const a = turn + i * step,
        e = h1(i * 3.3 + Y.ph),
        rolled = e < (M.furled ?? 0.12);
      stick(Y, P(a, 0, 0, 0.12), P(a, R, 0, 0.12), 0.06, 0.035, tone(wood, 0.9 + 0.2 * e));
      if (rolled) stick(Y, P(a, R * 0.32, 0.03, 0.16), P(a, R * 0.93, 0.02, 0.14), 0.06, 0.11, tone(cloth, 0.95), { sides: [4, 5, 7][Y.detail] });
      else {
        const [A, B, C] = [P(a, R * 0.2, 0, 0.13), P(a, R * 0.96, 0, 0.13), P(a + step * 0.86, R * 0.63, 0, 0.42)];
        spread(breaks(0, 1, [1, 0.34, 0.17][Y.detail]), breaks(0, 1, [1, 0.5, 0.25][Y.detail]), (u, v) => along(mix(mix(A, B, u), C, v), ax, 0.34 * Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 0.8)) * (1 - v)), (p, u) => tone(mix(cloth, hex("#7f6f5a"), h1(i * 7 + 1) * 0.35 + (h1(Math.floor(u * 5) + i * 3) < 0.12 ? 0.35 : 0)), mottle(p, 0.9, i)));
      }
      // the line from tip to tip, and from each tip to the spar before them
      if (Y.detail) stick(Y, P(a, R * 0.98, 0, 0.12), P(a + step, R * 0.98, 0, 0.12), 0.014, 0.014, hex("#5b5145"), { sides: 3 });
      if (Y.detail) stick(Y, P(a, R * 0.97, 0, 0.12), along(c, ax, 1.75), 0.011, 0.011, hex("#5b5145"), { sides: 3 });
    }
    stick(Y, c, along(c, ax, 1.8), 0.08, 0.04, tone(wood, 0.95));
    return;
  }
  for (let i = 0; i < M.arms; i++) {
    const a = turn + (i * TAU) / M.arms,
      gone = M.broken?.includes(i),
      L = gone ? R * 0.42 : R,
      w = R * 0.19,
      // more set to the wind near the axle than at the tip
      set = (r: number) => lerp(0.42, 0.1, r / R),
      q = (r: number, s: number, o = 0) => P(a, r, s, 0.1 + o - s * set(r)),
      e = (k: number) => h1(i * 5.1 + k * 2.7 + Y.ph);
    timber(Y, P(a, 0, 0, 0.1), P(a, L * 0.6, 0, 0.1), 0.21, 0.21, wood, ax);
    timber(Y, P(a, L * 0.3, 0, 0.14), P(a, L, 0, 0.14), 0.13, 0.13, tone(wood, 1.08), ax);
    if (gone) continue;
    const n = [0, 7, 15][Y.detail],
      r0 = R * 0.2;
    // bars across, laths along
    for (let k = 0; k < n; k++) { const r = lerp(r0, R * 0.985, k / (n - 1)); if (M.furled === 1 && e(k + 9) < 0.18) continue; stick(Y, q(r, -0.03 * R), q(r, w * (M.furled === 1 ? 0.75 + 0.28 * e(k) : 1.02)), 0.026, 0.024, tone(wood, 0.95 + 0.25 * e(k)), { sides: Y.detail > 1 ? 4 : 3 }); }
    if (Y.detail) for (const s of Y.detail > 1 ? [0.34, 0.68, 1] : [1]) stick(Y, q(r0, w * s), q(R * 0.985, w * s), 0.022, 0.022, tone(wood, 1.1), { sides: 3 });
    // the board before it, and the cloth over the bars
    const from = M.furled === 1 ? 1 : M.furled ? 0.5 : 0.93,
      c0 = tone(cloth, 0.92 + 0.14 * e(1));
    if (M.furled !== 1) {
      spread([0, 1], [0, 1], (u, v) => q(lerp(r0, R * 0.985, u), -lerp(0.004, 0.04, v) * R, 0.03), () => tone(wood, 1.2));
      spread(breaks(0, 1, [0.5, 0.25, 0.09][Y.detail]), breaks(0, 1, [1, 0.5, 0.25][Y.detail]), (u, v) => q(lerp(r0 + 0.03 * R, R * from, u), w * v, 0.05 + 0.05 * Math.sin(u * 3 * Math.PI) ** 2 * Math.sin(v * Math.PI)), (p, u, v) => tone(mix(c0, hex("#6d6151"), 0.3 * (1 - smooth(0, 0.25, v)) + (h1(Math.floor(u * 6) * 3 + Math.floor(v * 2) + i * 7) < 0.1 ? 0.25 : 0)), mottle(p, 1, i + Y.ph)));
    } else if (Y.detail) stick(Y, q(r0 * 1.2, 0.02, 0.08), q(R * 0.7, 0.02, 0.08), 0.1, 0.06, c0, { sides: 5 });
    else spread([0, 1], [0, 1], (u, v) => q(lerp(r0, R * 0.96, u), w * 0.42 * v, 0.02), () => tone(wood, 1.1));
  }
}
const axle = (M: Mill): V3 => [Math.cos(M.tilt * DEG), Math.sin(M.tilt * DEG), 0];
const windmill: Model = (seed, P) => {
  const Y = yard(seed, P),
    M = MILLS[habitOf(seed)],
    k = P.h === undefined ? 1 : Number(P.h) / millTop(M),
    { H, r0, r1 } = M,
    base = hex(String(P.earth ?? M.wash)),
    stone = hex("#77716a"),
    wood = hex("#65584a"),
    ax = axle(M),
    hub: V3 = [M.hub[0], M.hub[1], 0],
    door = hex(["#5d4c3c", "#4f6068", "#5a4c3e", "#5c5147", "#594d44", "#6b4c38"][habitOf(seed)]),
    /** A round tower of stone, drawn in toward its top. */
    tower = (holes: Hole[]) => {
      const W = ringWay(r0),
        lean = (_s: number, y: number) => ((r0 - r1) * Math.min(H, Math.max(-0.2, y))) / H,
        { bare, col } = washed(Y, base, stone, M.kind === "island" ? 0.3 : M.furled === 1 ? 0.95 : 0.7);
      walled(Y, W, holes, -0.15, () => H, lean, col, { step: [2.2, 1.15, 0.6][Y.detail], deep: 0.28, wood });
      showing(Y, 420, W.L, H, (s, y) => { const { p, n } = W.at(s); return { p: add([p[0], y, p[2]], mul(n, -lean(s, y))), n }; }, bare, tone(stone, 1.08), (s, y) => holes.some((h) => Math.abs(s - h.s) < h.w / 2 + 0.4 && y > h.y - 0.3 && y < h.y + h.h + 0.4));
    },
    A = (deg: number) => deg * DEG * r0;
  let turn = M.at;
  if (M.kind === "tower") {
    tower([{ s: A(90), y: 0.05, w: 1.1, h: 2, door }, { s: A(38), y: 3.3, w: 0.6, h: 0.85 }, { s: A(150), y: 4.5, w: 0.55, h: 0.8 }, { s: A(262), y: 2.6, w: 0.6, h: 0.85 }, { s: A(320), y: 4.6, w: 0.5, h: 0.75 }]);
    // a cap of boards that turns on the wall's head, and the pole that turns it, down to the ground behind
    const cs = colours("#4c443c", "#625749", "#7a6d5b");
    turned(Y, [0, H, 0], [[r1 + 0.02, -0.12], [r1 + 0.26, -0.02], [r1 + 0.24, 0.3], [r1 * 0.93, 1.15], [r1 * 0.55, 1.85], [0.04, 2.2]], [9, 14, 26][Y.detail], (p) => tone(ramp(cs, 0.15 + 0.7 * h1(Math.floor((Math.atan2(p[2], p[0]) / TAU) * 26) * 3.1 + Y.ph)), 0.95 + 0.12 * smooth(H, H + 2, p[1])));
    stick(Y, [0, H + 2.05, 0], [0, H + 2.75, 0], 0.06, 0.025, wood);
    stick(Y, [0.4, M.hub[1] - 0.36, 0], hub, 0.2, 0.2, tone(wood, 0.8));
    const foot: V3 = [-r0 - 2.9, 0.1, 0];
    for (const z of [-0.8, 0.8]) stick(Y, [-r1 * 0.7, H + 0.25, z], foot, 0.085, 0.075, tone(wood, 1.05));
    if (Y.detail) stick(Y, [foot[0], -0.3, 0], [foot[0], 1.1, 0], 0.12, 0.1, tone(wood, 0.9));
  } else if (M.kind === "island") {
    tower([{ s: A(90), y: 0.05, w: 1, h: 1.85, door }, { s: A(35), y: 2.6, w: 0.5, h: 0.6 }, { s: A(150), y: 2.7, w: 0.5, h: 0.6 }, { s: A(230), y: 1.6, w: 0.5, h: 0.6 }, { s: A(305), y: 2.8, w: 0.5, h: 0.6 }]);
    thatched(Y, [0, H - 0.12, 0], r1 + 0.42, 2.15);
    stick(Y, [0.2, M.hub[1] - 0.3, 0], hub, 0.14, 0.14, tone(wood, 0.8));
  } else if (M.kind === "smock") {
    // eight sides of lapped boards on a foot of stone
    const foot = 1.5,
      rad = (y: number) => lerp(r0, r1, y / H),
      cs = [tone(base, 0.8), base, tone(base, 1.3)],
      W = ringWay(r0 + 0.12),
      { bare, col } = washed(Y, hex("#8a8378"), stone, 0.9),
      holes: Hole[] = [{ s: 90 * DEG * (r0 + 0.12), y: -0.05, w: 1.1, h: 1.42, door }],
      corner = (i: number, y: number): V3 => { const a = ((i + 0.5) / 8) * TAU, r = rad(y); return [Math.cos(a) * r, y, Math.sin(a) * r]; };
    walled(Y, W, holes, -0.15, () => foot, () => 0, col, { step: [2.4, 1.3, 0.62][Y.detail], deep: 0.25, wood });
    showing(Y, 150, W.L, foot, (s, y) => { const { p, n } = W.at(s); return { p: [p[0], y, p[2]], n }; }, bare, tone(stone, 1.08), (s) => Math.abs(s - holes[0].s) < 0.9);
    quad(Y.m, Array.from({ length: 12 }, (_, i) => add(W.at((i / 12) * W.L).p, [0, foot, 0])), UP, tone(stone, 1.1));
    const rows = [3, 9, 22][Y.detail];
    for (let i = 0; i < 8; i++) {
      const n = azel(((i + 1) / 8) * TAU, 0.13);
      for (let j = 0; j < rows; j++) {
        const [y0, y1] = [lerp(foot, H, j / rows), lerp(foot, H, (j + 1) / rows)],
          c = tone(ramp(cs, 0.15 + 0.7 * h1(i * 7.3 + j * 3.1 + Y.ph)), 1),
          lap = Y.detail ? 0.035 : 0,
          [a, b, d, e] = [along(corner(i, y0), n, lap), along(corner(i + 1, y0), n, lap), corner(i + 1, y1), corner(i, y1)];
        quad(Y.m, [a, b, d, e], n, [tone(c, 0.92), tone(c, 0.92), tone(c, 1.05), tone(c, 1.05)]);
        if (Y.detail > 1) quad(Y.m, [a, b, corner(i + 1, y0), corner(i, y0)], [0, -1, 0], tone(c, 0.5), 0.5);
      }
      if (Y.detail) stick(Y, corner(i, foot), corner(i, H), 0.075, 0.07, tone(base, 1.25), { sides: 4 });
      if (i % 2 === 1 || i === 0) {
        const y = [3.2, 5, 0, 3.4, 0, 5.1, 0, 3.6][i],
          m = along(mix(corner(i, y), corner(i + 1, y), 0.5), n, 0.05),
          d = norm(cross(UP, n)),
          u = norm(cross(n, d));
        dark(Y, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => along(m, d, s * 0.3, u, t * 0.42)), n, i);
        if (Y.detail) { for (const s of [-1, 1]) timber(Y, along(m, d, s * 0.34, u, -0.5), along(m, d, s * 0.34, u, 0.5), 0.07, 0.06, hex("#9a9184"), n); for (const t of [-1, 1]) timber(Y, along(m, d, -0.4, u, t * 0.47), along(m, d, 0.4, u, t * 0.47), 0.07, 0.07, hex("#9a9184"), n); }
      }
    }
    turned(Y, [0, H, 0], [[r1 - 0.02, -0.1], [r1 + 0.3, 0], [r1 + 0.26, 0.32], [r1 * 0.98, 1.15], [r1 * 0.6, 1.8], [0.05, 2.1]], [8, 14, 24][Y.detail], (p) => tone(ramp(cs, 0.1 + 0.6 * h1(Math.floor((Math.atan2(p[2], p[0]) / TAU) * 24) * 3.1)), 0.9 + 0.15 * smooth(H, H + 2, p[1])));
    stick(Y, [0.4, M.hub[1] - 0.33, 0], hub, 0.2, 0.2, tone(wood, 0.8));
    const back: V3 = [-r0 - 3.2, 0.1, 0];
    for (const z of [-0.7, 0.7]) stick(Y, [-r1 * 0.7, H + 0.3, z], back, 0.085, 0.075, tone(wood, 1.05));
    if (Y.detail) stick(Y, [back[0], -0.3, 0], [back[0], 1.1, 0], 0.12, 0.1, tone(wood, 0.9));
  } else {
    // a house of boards on one great post, which stands in a trestle; a ladder and a tail pole behind
    const [y0, y1, X, Z] = [2.15, H, r0, r1],
      cs = [tone(base, 0.82), base, tone(base, 1.28)],
      ridge = y1 + 1.35,
      nb = [3, 6, 13][Y.detail];
    for (const d of [0, 1]) {
      const q = (t: number, y: number): V3 => (d ? [t, y, 0] : [0, y, t]);
      timber(Y, q(-2.5, 0.42 - d * 0.02), q(2.5, 0.42 - d * 0.02), 0.32, 0.32, tone(wood, 0.95));
      for (const s of [-1, 1]) timber(Y, q(s * 2.3, 0.5), q(s * 0.28, 1.95), 0.24, 0.22, wood), chunk(Y.m, q(s * 2.35, 0.08), [0.45, 0.28, 0.45], d * 3 + s, stone, Y.detail < 2);
    }
    stick(Y, [0, 0.4, 0], [0, y0 + 0.1, 0], 0.36, 0.32, tone(wood, 1.05), { sides: [5, 8, 12][Y.detail] });
    const c = (x: number, z: number): V3 => [x * X, 0, z * Z],
      gable = (u: number) => y1 + (ridge - y1) * (1 - Math.abs(2 * u - 1));
    boards(Y, c(1, -1), c(1, 1), y0, gable, [1, 0, 0], nb + (nb % 2), cs), boards(Y, c(-1, -1), c(-1, 1), y0, gable, [-1, 0, 0], nb + (nb % 2), cs);
    for (const s of [-1, 1]) boards(Y, c(-1, s), c(1, s), y0, () => y1, [0, 0, s], nb + 1, cs);
    quad(Y.m, [c(-1, -1), c(1, -1), c(1, 1), c(-1, 1)].map((p) => add(p, [0, y0, 0])), [0, -1, 0], tone(base, 0.5), 0.3);
    for (const s of [-1, 1]) slates(Y, (u, v) => [lerp(-X - 0.25, X + 0.3, u), lerp(ridge + 0.05, y1 - 0.12, v), s * lerp(0, Z + 0.2, v)], norm([0, Z, s * (ridge - y1)]), [1, 4, 8][Y.detail], [3, 6, 12][Y.detail], 0.04, GREY, s * 7);
    if (Y.detail) {
      timber(Y, [-X - 0.27, ridge + 0.08, 0], [X + 0.32, ridge + 0.08, 0], 0.16, 0.1, tone(base, 0.95));
      for (const x of [-1, 1]) for (const z of [-1, 1]) timber(Y, add(c(x, z), [0, y0 - 0.05, 0]), add(c(x, z), [0, y1, 0]), 0.16, 0.16, tone(base, 0.85), [1, 0, 0]);
    }
    for (const s of [-1, 1]) dark(Y, [[-0.3, 3.8], [0.3, 3.8], [0.3, 4.5], [-0.3, 4.5]].map(([x, y]): V3 => [x, y, s * (Z + 0.02)]), [0, 0, s], s + 3);
    // the way in, at the back
    const step: V3 = [-X - 2.2, 0, 0];
    dark(Y, [[-0.42, y0 + 0.1], [0.42, y0 + 0.1], [0.42, y0 + 1.9], [-0.42, y0 + 1.9]].map(([z, y]): V3 => [-X - 0.02, y, z]), [-1, 0, 0], 9);
    for (const z of [-0.45, 0.45]) timber(Y, add(step, [0, 0, z]), [-X, y0 + 0.12, z], 0.08, 0.17, tone(wood, 1.05));
    for (let i = 0, n = [0, 5, 9][Y.detail]; i < n; i++) { const t = (i + 0.7) / n; timber(Y, [lerp(step[0], -X, t), (y0 + 0.12) * t, -0.45], [lerp(step[0], -X, t), (y0 + 0.12) * t, 0.45], 0.2, 0.045, tone(wood, 1.15)); }
    stick(Y, [-X, y0 + 0.4, -0.75], [-X - 4.3, 0.75, -0.75], 0.11, 0.08, tone(wood, 0.98));
    if (Y.detail) stick(Y, [-X - 4.2, -0.2, -0.75], [-X - 4.2, 0.85, -0.75], 0.09, 0.08, wood);
    stick(Y, [0.6, M.hub[1] - 0.22, 0], hub, 0.2, 0.2, tone(wood, 0.8));
  }
  if (Number(P.sails ?? 1)) sails(Y, M, hub, ax, turn);
  // a stone it once ground with, against the wall; sacks by the door
  if (M.kind !== "post") { const a = [2.3, 0.5, 0, 2.6, 0.9, 2.2][habitOf(seed)], r = r0 + (M.kind === "smock" ? 0.16 : 0.04); grindstone(Y, mul(azel(a, 0), r), azel(a, 0), 0.52, tone(stone, 0.95)); }
  tufts(Y, Array.from({ length: 7 }, (_, i) => mul(azel(i * 0.9 + 0.3, 0), (M.kind === "post" ? 2.1 : r0) + 0.15)), 0.3);
  return scaled(built(Y), k);
};
const windsails: Model = (seed, P) => {
  const Y = yard(seed, P),
    M = MILLS[habitOf(seed)];
  sails(Y, M, [0, 0, 0], [1, 0, 0], M.at);
  return scaled(built(Y, [0, 0], 0), P.h === undefined ? 1 : Number(P.h) / millTop(M));
};

// ------------------------------------------------------------ the water mill

interface Wheeled { X: number; Z: number; H: number; rise: number; R: number; wide: number; wash: string; roof: "slate" | "straw" | "tile" | "shingle"; wood?: 1; upper?: 1 }
const WHEELED: Wheeled[] = [
  { X: 3.2, Z: 2.5, H: 2.9, rise: 2, R: 1.75, wide: 0.9, wash: "#8c867c", roof: "slate" },
  { X: 2.8, Z: 2.3, H: 2.5, rise: 2.5, R: 1.6, wide: 0.85, wash: "#a09889", roof: "straw" },
  { X: 3, Z: 2.4, H: 3, rise: 1.9, R: 1.9, wide: 0.9, wash: "#7a6d5d", roof: "shingle", wood: 1 },
  { X: 2, Z: 1.8, H: 2.1, rise: 1.5, R: 1.2, wide: 0.65, wash: "#7c776f", roof: "slate" },
  { X: 3.3, Z: 2.7, H: 4.5, rise: 1.9, R: 2.1, wide: 1, wash: "#968e80", roof: "slate", upper: 1 },
  { X: 3, Z: 2.5, H: 3, rise: 1.2, R: 1.7, wide: 0.9, wash: "#aba292", roof: "tile" },
];
/** How high the axle is over the ground it stands on: its boards go 0.35 m into the water, whose surface is `water` (-0.4). */
const axleY = (M: Wheeled, P: Params) => Number(P.water ?? -0.4) + M.R - 0.35;
/** The wheel about `c`, its axle along x: two rims, arms, boards between. */
function wheel(Y: Yard, M: Wheeled, c: V3, turn: number) {
  const { R, wide } = M,
    wood = hex("#74665a"),
    wet = hex("#55543f"),
    n = [10, 14, 24][Y.detail],
    at = (a: number, r: number, x: number): V3 => [c[0] + x, c[1] + Math.sin(a) * r, c[2] + Math.cos(a) * r],
    col = (i: number, r: number) => mix(tone(wood, 0.85 + 0.35 * h1(i * 3.7 + Y.ph)), wet, 0.45 * smooth(0.6 * R, R, r));
  for (const s of [-1, 1]) {
    const x = (s * wide) / 2;
    for (const f of Y.detail ? [1, -1] : [s])
      for (let i = 0; i < n; i++) {
        const [a, b] = [turn + (i / n) * TAU, turn + ((i + 1) / n) * TAU];
        quad(Y.m, [at(a, R * 0.79, x + 0.03 * f), at(b, R * 0.79, x + 0.03 * f), at(b, R * 0.97, x + 0.03 * f), at(a, R * 0.97, x + 0.03 * f)], [f, 0, 0], col(i * 2 + s, R * 0.85));
      }
    for (let i = 0; i < 6; i++) { const a = turn + (i / 6) * TAU + 0.1; timber(Y, at(a, 0.1, x), at(a, R * 0.82, x), 0.12, 0.1, tone(wood, 0.95 + 0.15 * h1(i)), [1, 0, 0]); }
  }
  const boards = [10, 14, 20][Y.detail];
  for (let i = 0; i < boards; i++) {
    const a = turn + (i / boards) * TAU,
      t: V3 = [0, Math.cos(a), -Math.sin(a)],
      e = 0.8 + 0.4 * h1(i * 5.3 + Y.ph),
      k = tone(mix(wood, wet, 0.5), e);
    for (const f of [1, -1]) quad(Y.m, [at(a, R * 0.76, -wide / 2), at(a, R * 0.76, wide / 2), at(a, R, wide / 2), at(a, R, -wide / 2)].map((p) => along(p, t, 0.02 * f)), mul(t, f), [tone(k, 0.8), tone(k, 0.8), k, k], 0.75);
  }
  stick(Y, [c[0] - wide / 2 - 0.55, c[1], c[2]], [c[0] + wide / 2 + 0.5, c[1], c[2]], 0.15, 0.15, tone(wood, 0.9), { sides: [5, 7, 10][Y.detail], cut: tone(wood, 1.4) });
}
const watermill: Model = (seed, P) => {
  const Y = yard(seed, P),
    habit = habitOf(seed),
    M = WHEELED[habit],
    { X, Z, H, rise } = M,
    k = P.h === undefined ? 1 : Number(P.h) / (H + rise),
    base = hex(String(P.earth ?? M.wash)),
    stone = hex("#736e67"),
    wood = hex("#5f5245"),
    door = hex(["#4f5a55", "#6a5440", "#5a4b3c", "#5b5349", "#6d4a3a", "#49606b"][habit]),
    W0 = round(0, 0, X, Z, 0.07),
    // (its gables come to a point over the middle of the two short walls)
    W: Way = { ...W0, corners: [...W0.corners, W0.L / 2, W0.L] },
    top = (s: number) => { const { p, n } = W.at(s); return H + (Math.abs(n[0]) > 0.9 ? rise * (1 - Math.abs(p[2]) / Z) : 0); },
    { bare, col } = washed(Y, base, stone, M.wood ? 0.2 : [0.95, 0.5, 0, 1, 0.8, 0.35][habit]),
    foot = M.wood ? 1.1 : 0,
    planks = colours("#55493d", "#6d5f50", "#887865"),
    ay = axleY(M, P),
    holes: Hole[] = [
      { s: place(W0, "+z", 0.35 * X), y: 0.05, w: 1, h: 1.85, door },
      { s: place(W0, "+z", -0.45 * X), y: 1.05, w: 0.7, h: 0.75 },
      { s: place(W0, "-z", 0.2 * X), y: 1.1, w: 0.7, h: 0.75 },
      { s: place(W0, "-x", 0.3 * Z), y: 1.05, w: 0.6, h: 0.7 },
      ...(M.upper ? [-0.45, 0.35].map((t): Hole => ({ s: place(W0, "+z", t * X), y: 3.05, w: 0.65, h: 0.75 })) : []),
      ...(M.upper ? [{ s: place(W0, "-z", 0.1), y: 3.05, w: 0.65, h: 0.75 }] : []),
    ];
  walled(Y, W, holes, -0.15, top, () => 0, (p) => (M.wood && p[1] > foot ? tone(ramp(planks, 0.15 + 0.7 * h1(Math.floor((p[0] + p[2]) * 3.1) * 3.7 + Y.ph)), mottle(p, 0.8, Y.ph)) : col(p)), { step: [2.2, 1.1, 0.55][Y.detail], deep: 0.24, wood });
  showing(Y, M.wood ? 90 : 420, W.L, M.wood ? foot : H, (s, y) => { const { p, n } = W.at(s); return { p: [p[0], y, p[2]], n }; }, bare, tone(stone, 1.1), (s, y) => holes.some((h) => Math.abs(s - h.s) < h.w / 2 + 0.45 && y > h.y - 0.3 && y < h.y + h.h + 0.4));
  if (Y.detail && M.wood)
    for (const h of [-1, 1]) for (let i = 0, n = Y.detail > 1 ? 13 : 7; i < n; i++) { const x = lerp(-X, X, (i + 0.5) / n); if (holes.some((o) => Math.abs(W.at(o.s).p[0] - x) < o.w / 2 + 0.08 && W.at(o.s).n[2] * h > 0.9)) continue; timber(Y, [x, foot, h * (Z + 0.02)], [x, H - 0.05, h * (Z + 0.02)], 0.085, 0.05, tone(planks[1], 0.9 + 0.3 * h1(i)), [0, 0, h]); }
  if (Y.detail && M.wood) for (const h of [-1, 1]) { const d = W.at(holes[0].s).p[0]; for (const [a, b] of h > 0 ? [[-X - 0.05, d - 0.55], [d + 0.55, X + 0.05]] : [[-X - 0.05, X + 0.05]]) timber(Y, [a, foot, h * (Z + 0.04)], [b, foot, h * (Z + 0.04)], 0.12, 0.2, tone(wood, 1), [0, 0, h]); timber(Y, [h * (X + 0.04), foot, -Z], [h * (X + 0.04), foot, Z], 0.12, 0.2, tone(wood, 1), [h, 0, 0]); }
  // the roof: its ridge along x, its slopes over the long walls
  const over = 0.42,
    end = 0.35,
    pitch = rise / Z,
    slope = (s: number) => ({
      at: (u: number, v: number): V3 => { const z = lerp(0, Z + over, v); return [lerp(-X - end, X + end, u), H + rise + 0.09 - z * pitch - 0.05 * Math.sin(u * Math.PI) * (1 - v), s * z]; },
      n: norm([0, 1, s * pitch]),
    });
  for (const s of [-1, 1]) {
    const { at, n } = slope(s);
    quad(Y.m, [at(0, 0), at(1, 0), at(1, 1), at(0, 1)].map((p) => along(p, n, -0.1)), mul(n, -1), tone(wood, 0.6), 0.3);
    if (M.roof === "straw") {
      const st = [0.5, 0.2, 0.09][Y.detail],
        thick = 0.26,
        c = (p: V3, v: number) => tone(ramp(STRAW, 0.4 + 0.25 * Math.sin(p[0] * 2.1 + Y.ph) * Math.sin(p[2] * 3 + 1)), (0.88 + 0.14 * ((v * 4) % 1)) * mottle(p, 0.9, Y.ph));
      sheet(Y.m, breaks(0, 1, st), breaks(0, 1, st * 1.8), (u, v) => along(at(u, v), n, thick * (1 - 0.3 * v)), () => n, (p, _u, v) => c(p, v));
      quad(Y.m, [along(at(0, 1), n, thick * 0.7), along(at(1, 1), n, thick * 0.7), at(1, 1), at(0, 1)], norm([0, -0.4, s]), tone(STRAW[0], 0.75), 0.6);
      for (const u of [0, 1]) quad(Y.m, [along(at(u, 0), n, thick), along(at(u, 1), n, thick * 0.7), at(u, 1), at(u, 0)], [u ? 1 : -1, 0, 0], tone(STRAW[0], 0.9), 0.7);
      for (let i = 0, N = [0, 110, 520][Y.detail]; i < N; i++) {
        const [a, b, e] = [h1(i * 1.7 + s), h1(i * 2.9 + s * 3), h1(i * 4.3)],
          v = i % 4 ? b * 0.9 : 0.9,
          p = along(at(a, v), n, thick * (1 - 0.3 * v) + 0.01),
          q = along(at(a + 0.02 * (e - 0.5), v + 0.12 + 0.05 * e), n, thick * (1 - 0.3 * v) + 0.045);
        dab(Y.m, p, q, [1, 0, 0], [0.5, 0.22, 0.11][Y.detail], n, tone(c(p, v), 0.94), tone(c(p, v), 1.16 + 0.1 * e), 0, 0, 0.9);
      }
    } else {
      const cs = M.roof === "slate" ? colours("#50545a", "#696c6f", "#85837f") : M.roof === "tile" ? colours("#64493f", "#785a4d", "#8d7263") : GREY;
      slates(Y, at, n, [2, 5, M.roof === "tile" ? 9 : 10][Y.detail], [4, 9, 19][Y.detail], M.roof === "tile" ? 0.07 : 0.045, cs, s * 5);
      for (const u of [0, 1]) quad(Y.m, [at(u, 0), at(u, 1), along(at(u, 1), n, -0.12), along(at(u, 0), n, -0.12)], [u ? 1 : -1, 0, 0], tone(wood, 1.1));
    }
  }
  const crest = H + rise + (M.roof === "straw" ? 0.36 : 0.12);
  if (M.roof === "straw") stick(Y, [-X - end, crest - 0.02, 0], [X + end, crest - 0.02, 0], 0.17, 0.17, tone(STRAW[0], 1.02), { sides: [4, 6, 9][Y.detail], cut: tone(STRAW[0], 0.9) });
  else for (let i = 0, n = [1, 5, 13][Y.detail]; i < n; i++) timber(Y, [lerp(-X - end, X + end, i / n), crest, 0], [lerp(-X - end, X + end, (i + 1) / n) - 0.01, crest, 0], 0.26, 0.1, tone(M.roof === "tile" ? hex("#74584c") : hex("#6c6d6e"), 0.88 + 0.28 * h1(i * 3.3)));
  // the wheel in the stream along its gable, the pier that carries the far end of its axle, the sill of stones it stands on
  const c: V3 = [X + 0.4 + M.wide / 2, ay, 0],
    out = c[0] + M.wide / 2 + 0.42;
  // (apart from the house, whose foot is let down into the ground: the wheel stays round)
  const own = yard(seed, P);
  if (Number(P.wheel ?? 1)) wheel(own, M, c, 0.2);
  for (const z of [-1, 1]) timber(Y, [out, -0.9, z * 0.75], [out, ay - 0.05, z * 0.1], 0.18, 0.18, tone(wood, 0.95), [1, 0, 0]);
  timber(Y, [out, ay - 0.17, -0.36], [out, ay - 0.17, 0.36], 0.24, 0.16, tone(wood, 1.05));
  for (let i = 0, n = [5, 9, 17][Y.detail]; i < n; i++) { const e = h1(i * 3.1 + Y.ph); chunk(Y.m, [X + 0.1 + 0.12 * e, -0.28 - 0.1 * h1(i), lerp(-Z - 0.3, Z + 0.3, (i + 0.5) / n)], [0.3, 0.34, ((Z + 0.3) / n) * 1.15], i + seed * 7, tone(stone, 0.75 + 0.3 * e), Y.detail < 2); }
  // a chimney, sacks, a stone that has ground its last
  if (!M.wood && habit !== 3) { const y1 = H + rise + 0.75; const y0 = H + rise * 0.7; for (let j = 0, rows = [1, 4, 7][Y.detail]; j < rows; j++) for (const [x, z] of Y.detail ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const w = Y.detail ? 0.16 : 0.32, hh = (y1 - y0) / rows / 2; slab(Y, [-X + 0.45 + x * (0.32 - w), y0 + (2 * j + 1) * hh, z * (0.32 - w)], [x, 0, z], [w, hh * (Y.detail ? 0.94 : 1), 0.33], tone(stone, 0.88 + 0.3 * h1(x * 3 + z * 5 + j * 3)), j * 7 + x * 3 + z * 5 + seed, 0.08); } quad(Y.m, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]): V3 => [-X + 0.45 + x * 0.2, y1 + 0.01, z * 0.2]), UP, hex("#2b2826")); }
  const by = 0.35 * X - 0.95;
  if (Y.detail && habit % 2 === 0)
    for (let i = 0; i < [3, 0, 2, 0, 4][habit]; i++) {
      const [e, f] = [h1(i * 5.3 + Y.ph), h1(i * 7.7 + Y.ph)],
        q = 0.85 + 0.3 * e;
      turned(Y, [by - 0.5 * i - 0.12 * f - (i > 2 ? -0.75 : 0), 0, Z + 0.34 + 0.1 * e + (i > 2 ? 0.45 : 0)], [[0.23 * q, 0], [0.28 * q, 0.12], [0.27 * q, 0.34], [0.2 * q, 0.5 * q], [0.07, 0.58 * q], [0.12, 0.66 * q]], Y.detail > 1 ? 9 : 5, (p) => tone(hex("#7a705f"), (0.8 + 0.25 * smooth(0, 0.5, p[1])) * (0.9 + 0.2 * f) * mottle(p, 0.25, i)));
    }
  else if (habit !== 5) grindstone(Y, [by - 0.4, 0, Z + 0.03], [0, 0, 1], 0.5, tone(stone, 0.95));
  tufts(Y, [-0.9, -0.5, 0.1, 0.6, 0.9].flatMap((t) => [[t * X, 0, Z + 0.12] as V3, [t * X, 0, -Z - 0.12] as V3]), 0.3);
  return scaled([...built(Y), ...built(own, [0, 0], 0)], k);
};
const millwheel: Model = (seed, P) => {
  const Y = yard(seed, P),
    M = WHEELED[habitOf(seed)];
  wheel(Y, M, [0, 0, 0], 0.2);
  return scaled(built(Y, [0, 0], 0), P.h === undefined ? 1 : Number(P.h) / (M.H + M.rise));
};
/** Where a mill's turning part goes (m from the mill's foot, in its own directions), about what axis, how far it reaches; draw the mill with `sails: 0` or `wheel: 0` then. */
export function turning(name: "windmill" | "watermill", seed: number, P: Params = {}): { at: V3; axis: V3; r: number } {
  if (name === "windmill") { const M = MILLS[habitOf(seed)], k = P.h === undefined ? 1 : Number(P.h) / millTop(M); return { at: [M.hub[0] * k, M.hub[1] * k, 0], axis: axle(M), r: M.R * k }; }
  const M = WHEELED[habitOf(seed)], k = P.h === undefined ? 1 : Number(P.h) / (M.H + M.rise);
  return { at: [(M.X + 0.4 + M.wide / 2) * k, axleY(M, P) * k, 0], axis: [1, 0, 0], r: M.R * k };
}

// ------------------------------------------------------------ the store

const beehive: Model = (seed, P) => {
  const Y = yard(seed, P),
    habit = habitOf(seed),
    H0 = [3.7, 3.4, 2.7, 3.5, 2.5, 4.4][habit],
    k = P.h === undefined ? 1 : Number(P.h) / H0,
    earth = hex(String(P.earth ?? "#8a7c6e")),
    stone = colours("#66625c", "#7f7a72", "#989186"),
    wood = hex("#695a49"),
    door = hex(["#6b5440", "#5a5d58", "#5c4d3f", "#6f5a42", "#574b40", "#5f5143"][habit]),
    /** Mud on a round plan, drawing in to a point like a hive. */
    hive = (cx: number, cz: number, r: number, h: number, face: number, o: { pegs?: number; shut?: boolean } = {}) => {
      const W = ringWay(r, cx, cz),
        prof = (y: number) => r * Math.max(0.04, 1 - Math.max(0, y / h) ** 1.75 * 0.96),
        { col } = washed(Y, mix(earth, hex("#ab9a85"), 0.25), tone(earth, 0.72), 0.25),
        // hands have smoothed it in rings; a new coat over an old one half way up
        c = (p: V3) => tone(mix(col(p), hex("#b3a48f"), 0.25 * smooth(0.45 * h, 0.52 * h, p[1] + 0.12 * Math.sin(p[0] * 5 + p[2] * 4))), 1 + 0.035 * Math.sin(p[1] * 21 + Math.sin(p[0] * 3 + p[2] * 4)));
      walled(Y, W, [{ s: face * r, y: 0.06, w: 0.78, h: Math.min(1.35, h * 0.4), door: o.shut ? door : undefined }], -0.12, () => h * 0.93, (_s, y) => r - prof(y), c, { step: [0.95, 0.6, 0.34][Y.detail], deep: 0.24, wood });
      turned(Y, [cx, h * 0.92, cz], [[prof(h * 0.92) + 0.03, 0], [prof(h * 0.92) * 0.9 + 0.04, 0.09], [0.1, 0.17], [0.02, 0.22]], [5, 7, 11][Y.detail], () => tone(earth, 0.86));
      // chaff in the mud, and where it has cracked
      if (Y.detail > 1)
        for (let i = 0; i < 210 * r; i++) {
          const [a, u, v] = [h1(i * 3.7 + Y.ph) * TAU, h1(i * 5.9 + Y.ph), h1(i * 8.3)],
            y = h * 0.9 * u,
            q = (b: number, z: number): V3 => [cx + Math.cos(b) * (prof(z) + 0.012), z, cz + Math.sin(b) * (prof(z) + 0.012)],
            crack = i % 7 === 0;
          if (Math.abs(Math.atan2(Math.sin(a - face), Math.cos(a - face))) * r < 0.6 && y < 1.6) continue;
          if (crack) { let p = q(a, y); for (let j = 1; j < 4; j++) { const n = q(a + (0.1 * (h1(i + j * 3) - 0.5)) / Math.max(0.3, prof(y) / r), y - 0.13 * j); dab(Y.m, p, n, azel(a + Math.PI / 2, 0), 0.022, azel(a, 0.4), tone(earth, 0.62), tone(earth, 0.66), 0, 0, 0.7); p = n; } }
          else dab(Y.m, q(a, y), q(a + (0.09 * (v - 0.5)) / Math.max(0.2, prof(y)), y + 0.09 * (h1(i * 2.1) - 0.5)), azel(a + 1.2, 0.8), 0.016, azel(a, 0.4), v > 0.5 ? hex("#b7a785") : tone(earth, 0.78), v > 0.5 ? hex("#a8987a") : tone(earth, 0.8), 0, 0, 0.9);
        }
      // a low bench of mud round its foot, where the rain splashes
      if (Y.detail) sheet(Y.m, breaks(face + 0.46 / r, face + TAU - 0.46 / r, [0.5, 0.42, 0.24][Y.detail]), [0, 0.5, 1], (a, v) => { const q = r + (0.17 + 0.05 * Math.sin(a * 5 + cx) + 0.03 * Math.sin(a * 13)) * (1 - v * v), y = [-0.1, 0.13, 0.24][Math.round(v * 2)] + 0.03 * Math.sin(a * 7 + cz); return [cx + Math.cos(a) * q, y, cz + Math.sin(a) * q]; }, (a) => azel(a, 0.6), (p, _a, v) => tone(earth, (v > 0.9 ? 0.86 : 0.74) * mottle(p, 0.6, Y.ph)));
      // pegs left in it to climb by, in rings
      for (let j = 0; j < (o.pegs ?? 0); j++)
        for (let i = 0, n = [0, 6, 8][Y.detail]; i < n; i++) {
          const a = ((i + 0.5 * (j % 2)) / n) * TAU + 0.35,
            y = h * (0.26 + 0.15 * j),
            q: V3 = [cx + Math.cos(a) * prof(y), y, cz + Math.sin(a) * prof(y)];
          if (Math.abs(Math.atan2(Math.sin(a - face), Math.cos(a - face))) < 0.45 && y < 1.9) continue;
          stick(Y, along(q, azel(a, 0), -0.05), along(q, azel(a, 0.12), 0.26), 0.045, 0.035, wood, { cut: tone(wood, 1.4) });
        }
    },
    /** Stones laid in rings, each ring a little in over the last. */
    corbelled = (cx: number, cz: number, r: number, h: number, face: number) => {
      const rows = [4, 8, 14][Y.detail],
        prof = (t: number) => r * (1 - 0.9 * Math.max(0, t) ** 2.1),
        gap = (a: number, y: number) => Math.abs(Math.atan2(Math.sin(a - face), Math.cos(a - face))) * r < 0.48 && y < h * 0.46;
      if (Y.detail) turned(Y, [cx, 0, cz], [0, 0.34, 0.67, 0.98].map((t): [number, number] => [prof(t) * 0.9, t * h - (t ? 0 : 0.05)]), [7, 10, 14][Y.detail], () => hex("#38352f"));
      // (from afar, its rings only)
      else for (let j = 0; j < 7; j++) for (let i = 0; i < 11; i++) { const c = tone(ramp(stone, 0.15 + 0.6 * h1(i * 3.1 + j * 7.3 + Y.ph)), 0.86 + 0.08 * (j / 7)), at = (k: number, t: number): V3 => [cx + Math.cos((k / 11) * TAU) * prof(t) * 1.02, t * h, cz + Math.sin((k / 11) * TAU) * prof(t) * 1.02]; quad(Y.m, [at(i, j / 7), at(i + 1, j / 7), at(i + 1, (j + 1) / 7), at(i, (j + 1) / 7)], azel(((i + 0.5) / 11) * TAU, 0.3), c); }
      for (let j = 0; j < (Y.detail ? rows : 0); j++) {
        const t = (j + 0.45) / rows,
          R1 = prof(t),
          n = Math.max(3, Math.round((TAU * R1) / [1.05, 0.72, 0.5][Y.detail]));
        for (let i = 0; i < n; i++) {
          const e = (q: number) => h1(i * 3.3 + j * 7.9 + q * 2.1 + cx * 3 + Y.ph),
            a = ((i + 0.5 * (j % 2) + 0.25 * (e(1) - 0.5)) / n) * TAU,
            w = ((TAU * R1) / n) * 0.58;
          if (gap(a, t * h)) continue;
          slab(Y, [cx + Math.cos(a) * (R1 * 0.93 - 0.05), t * h, cz + Math.sin(a) * (R1 * 0.93 - 0.05)], azel(a + 0.12 * (e(6) - 0.5), 0), [0.24 + 0.1 * (e(2) - 0.4), (h / rows) * (0.5 + 0.06 * e(7)), w * (0.86 + 0.14 * e(3))], tone(mix(ramp(stone, e(4)), hex("#70725a"), 0.35 * smooth(0.6, 0.9, e(5))), 0.94 + 0.1 * t - 0.14 * (1 - smooth(0, 0.2, t))), i + j * 29 + cx * 7 + seed, Y.detail ? 0.2 : 0.08);
        }
      }
      // the way in: two uprights and the stone over them
      const f = azel(face, 0),
        s = azel(face + Math.PI / 2, 0),
        at = (u: number, y: number, o: number): V3 => add([cx, y, cz], add(mul(f, r * 0.92 + o), mul(s, u)));
      quad(Y.m, [at(-0.42, 0, -0.06), at(0.42, 0, -0.06), at(0.38, h * 0.44, -0.12), at(-0.38, h * 0.44, -0.12)], f, colours("#1f1d1b", "#1f1d1b", "#2f2c29", "#2f2c29"), 0.3);
      slab(Y, at(0, h * 0.5, -0.12), f, [0.26, 0.1, 0.62], stone[2], seed + cz * 3, 0.1);
      chunk(Y.m, [cx, h, cz], [0.34, 0.12, 0.34], seed + 5 + cx, stone[2], Y.detail < 2);
    };
  if (habit === 0) hive(0, 0, 1.75, H0, 0, { shut: true });
  else if (habit === 1) hive(-0.2, -1.35, 1.5, H0, 0.1, { shut: true }), hive(0.1, 1.45, 1.3, H0 * 0.84, -0.15), hive(-2.35, 0.3, 1.25, H0 * 0.78, 3);
  else if (habit === 5) hive(0, 0, 1.7, H0, 0, { pegs: 5, shut: true });
  else if (habit === 2) corbelled(0, 0, 1.75, H0, 0);
  else if (habit === 4) corbelled(-0.1, -1.1, 1.5, H0, 0), corbelled(-0.2, 1.55, 1.15, H0 * 0.78, 0.2);
  else {
    // woven of rods and daubed, up on stones out of the reach of mice, under a hat of straw
    const y0 = 0.62,
      y1 = 2.25;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; chunk(Y.m, [Math.cos(a) * 0.95, 0.2, Math.sin(a) * 0.95], [0.2, 0.36, 0.2], i + seed, stone[i % 3], Y.detail < 2); }
    for (let i = 0, n = [3, 5, 9][Y.detail]; i < n; i++) { const x = lerp(-1.05, 1.05, (i + 0.5) / n), z = Math.sqrt(1.25 ** 2 - x * x); stick(Y, [x, y0 - 0.06, -z], [x, y0 - 0.06, z], [0.14, 0.1, 0.075][Y.detail], [0.14, 0.1, 0.075][Y.detail], tone(wood, 0.85 + 0.3 * h1(i)), { cut: tone(wood, 1.35) }); }
    const rows = [2, 7, 15][Y.detail],
      cols = [9, 14, 26][Y.detail],
      wall = (a: number, t: number, o = 0): V3 => { const r = 1.02 + 0.16 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.75) + o; return [Math.cos(a) * r, lerp(y0, y1 + 0.1, t), Math.sin(a) * r]; };
    // (rod by rod, over one upright and under the next)
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const [a, b] = [(i / cols) * TAU, ((i + 1) / cols) * TAU],
          up = (i + j) % 2,
          o = Y.detail > 1 ? 0.018 * up : 0,
          mud = smooth(0.42, 0.62, 0.5 + 0.5 * Math.sin(a * 2 + (j / rows) * 4 + Y.ph)),
          c = mix(tone(hex("#75654f"), (Y.detail ? (up ? 1.1 : 0.84) : 0.97) * (0.9 + 0.2 * h1(j * 3.1 + i * 7.7 + Y.ph))), tone(earth, 0.95 + 0.08 * h1(i + j * 5)), 0.8 * mud);
        quad(Y.m, [wall(a, j / rows, o), wall(b, j / rows, o), wall(b, (j + 1) / rows, o), wall(a, (j + 1) / rows, o)], azel((a + b) / 2, 0), [tone(c, 0.86), tone(c, 0.86), tone(c, 1.04), tone(c, 1.04)]);
      }
    if (Y.detail) for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * TAU; for (let j = 0; j < 3; j++) { const q = (t: number): V3 => { const r = 1.03 + 0.17 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.75); return [Math.cos(a) * r, lerp(y0, y1, t), Math.sin(a) * r]; }; stick(Y, q(j / 3), q((j + 1) / 3), 0.03, 0.03, tone(wood, 1.1), { sides: 3 }); } }
    // its hatch, high up, and a notched pole to reach it by
    const hatch = (z: number, y: number, o = 0): V3 => [1.17 + o, y, z];
    for (const [c, w, o] of [[tone(door, 0.7), 0.36, 0.015], [door, 0.29, 0.035]] as [V3, number, number][]) quad(Y.m, [hatch(-w, 1.36 - w * 0.2, o), hatch(w, 1.36 - w * 0.2, o), hatch(w, 1.86 + w * 0.2, o - 0.03), hatch(-w, 1.86 + w * 0.2, o - 0.03)], [1, 0.1, 0], c);
    if (Y.detail) stick(Y, [2.05, 0, 0.35], [1.24, 1.5, 0.28], 0.09, 0.075, tone(wood, 1.12), { sides: 5, cut: tone(wood, 1.4) });
    thatched(Y, [0, y1 - 0.1, 0], 1.66, H0 - y1 + 0.02);
  }
  tufts(Y, Array.from({ length: 6 }, (_, i) => mul(azel(i * 1.05 + 0.6, 0), [1.85, 2.6, 1.9, 1.25, 2.4, 1.8][habit])), 0.24);
  return scaled(built(Y), k);
};

// ------------------------------------------------------------ walls about the fields

/** Dry stone along z: `span` m long (6), `h` high; `rise` how much higher its +z end stands than its -z end. One runs on into the next. `hold`: it holds up ground behind it (-x) as high as its top. */
function laid(seed: number, P: Params, hold: boolean) {
  const Y = yard(seed, P),
    habit = habitOf(seed),
    R = rng(seed * 419 + 3),
    L = Number(P.span ?? 6),
    H = P.h === undefined ? (hold ? [1.1, 0.9, 1.35, 1, 1.2, 0.95] : [1, 0.85, 1.1, 0.95, 0.75, 1.05])[habit] * r_(R, 0.96, 1.04) : Number(P.h),
    rise = Number(P.rise ?? 0),
    tint = hex(String(P.tint ?? ["#7d7a74", "#867d70", "#777a78", "#8a8072", "#74746a", "#807a70"][habit])),
    cs = [tone(tint, 0.76), tint, tone(tint, 1.24)],
    moss = hex("#606544"),
    [b0, b1] = hold ? [0.34, 0.2] : [0.34, 0.2],
    // it leans in as it goes up; one that holds a bank leans back on it
    mid = (y: number) => (hold ? -0.24 * (y / H) : 0),
    half = (y: number) => lerp(b0, b1, y / H),
    // a place where it has come down
    slip = habit === 4 || habit === 2 ? 0.5 * L * (h1(Y.ph) - 0.5) : 99,
    topAt = (z: number) => H * (1 - (habit === 4 ? 0.62 : 0.4) * smooth(1.15, 0.15, Math.abs(z - slip))) * (1 + 0.03 * Math.sin(z * 2.1 + Y.ph)),
    rows = [2, 3, 5][Y.detail],
    size = [1.5, 0.78, 0.44][Y.detail];
  // the heart of it, dark in the joints
  const ends = breaks(-L / 2, L / 2, [L / 6, 0.75, 0.6][Y.detail]),
    inner = Y.detail ? 0.82 : 1,
    joint = Y.detail ? tone(tint, 0.46) : tone(tint, 0.8),
    // (from afar, as high as the stones on top of it)
    far = Y.detail || hold || habit === 4 ? 0 : habit === 1 || habit === 5 ? 0.19 : 0.06;
  for (const s of hold ? [1] : [1, -1]) sheet(Y.m, ends, [0, 1], (z, v) => { const y = lerp(-0.1, (topAt(z) + far) * (Y.detail ? 0.94 : 1), v); return [mid(y) + s * half(Math.max(0, y)) * inner, y, z]; }, () => [s, 0.2, 0], (p, z, v) => (Y.detail ? joint : tone(ramp(cs, 0.3 + 0.4 * h1(Math.round(z * 2) + v * 5 + s)), v ? 0.84 : 0.62)));
  sheet(Y.m, ends, [0, 1], (z, v) => { const y = (topAt(z) + far) * (Y.detail ? 0.94 : 1); return [mid(y) + lerp(-1, 1, v) * half(y) * (hold ? 1.3 : 1), y, z]; }, () => UP, () => (Y.detail ? joint : mix(tone(tint, 1.05), moss, 0.3)));
  if (Y.detail)
    for (let j = 0; j < rows; j++) {
      const n = Math.round(L / size);
      for (let i = 0; i < n; i++) {
        const e = (q: number) => h1(i * 3.7 + j * 9.1 + q * 2.3 + seed * 5.3),
          // where one stone stops and the next begins
          cut = (k: number) => k + (j % 2 ? 0.25 : -0.25) + 0.62 * (h1((((k % n) + n) % n) * 5.9 + j * 3.3 + seed) - 0.5),
          [z0, z1] = [cut(i), cut(i + 1)].map((k) => -L / 2 + (k / n) * L),
          z = (z0 + z1) / 2,
          hh = H / rows,
          y = (j + 0.5) * hh + (j ? 0.16 * hh * Math.sin(z * 1.7 + j * 1.3 + Y.ph) : 0);
        if (y + hh * 0.3 > topAt(z)) continue;
        const c = tone(mix(ramp(cs, e(2)), moss, 0.4 * smooth(0.55, 1, e(3)) * (j / rows)), 1 - 0.18 * (1 - smooth(0, 0.35, y))),
          w = (z1 - z0) * 0.5 - 0.004 - 0.012 * e(4),
          t = half(y) * (0.98 + 0.1 * e(5)),
          h = hh * (0.46 + 0.09 * e(6)),
          m = mid(y),
          // a stone right through the wall: squared, no two corners alike
          P8 = (x: number, u: number, v: number): V3 => { const q = h1(x * 3 + u * 7 + v * 13 + i * 1.9 + j * 5.7 + seed); return [m + x * t * (1 - 0.14 * q) + (u > 0 ? mid(hh * 0.3) : 0), y + u * h * (1 - 0.22 * q), z + v * w * (1 - 0.16 * h1(q * 91))]; };
        for (const s of hold ? [1] : [1, -1]) quad(Y.m, [P8(s, -1, -1), P8(s, -1, 1), P8(s, 1, 1), P8(s, 1, -1)], norm([s, 0.15 + 0.3 * (e(7) - 0.5), 0.35 * (e(8) - 0.5)]), tone(c, 0.95 + 0.1 * e(9)));
        quad(Y.m, [P8(-1, 1, -1), P8(1, 1, -1), P8(1, 1, 1), P8(-1, 1, 1)], UP, tone(c, 1.12));
        if (Y.detail > 1) for (const v of [-1, 1]) quad(Y.m, [P8(-1, -1, v), P8(1, -1, v), P8(1, 1, v), P8(-1, 1, v)], [0, 0, v], tone(c, 0.7), 0.5);
      }
    }
  // what lies on top: stones on edge, or flat ones; and what has fallen, about its foot
  if (Y.detail && !hold && habit !== 4)
    for (let i = 0, n = Math.round(L / [1, 0.62, habit === 1 || habit === 5 ? 0.24 : 0.5][Y.detail]); i < n; i++) {
      const z = -L / 2 + ((i + 0.5) / n) * L,
        e = h1(i * 5.1 + seed);
      if (topAt(z) < H * 0.965) continue;
      const edge = habit === 1 || habit === 5;
      chunk(Y.m, [0, topAt(z) + (edge ? 0.09 : 0.03), z], edge ? [0.2, 0.15 + 0.05 * e, (L / n) * 0.55] : [0.25, 0.075, (L / n) * 0.58], i * 3 + seed * 11, tone(ramp(cs, h1(i * 7.3)), 1.08), Y.detail < 2);
    }
  if (slip < 90 && Y.detail) for (let i = 0; i < (Y.detail > 1 ? 13 : 6); i++) { const e = (q: number) => h1(i * 3.9 + q * 4.7 + seed), r = 0.1 + 0.11 * e(1); chunk(Y.m, [(hold || i % 3 ? 1 : -1) * (0.4 + 0.75 * e(2)), r * 0.4, slip + 1.5 * (e(3) - 0.5)], [r * 1.2, r * 0.8, r], i + seed * 17, ramp(cs, e(4)), Y.detail < 2); }
  if (habit === 3 && !hold && Y.detail) for (const [y, s] of [[0.3, 1], [0.62, 1], [0.3, -1], [0.62, -1]]) chunk(Y.m, [s * (half(y) + 0.12), y, 0.3 * (y > 0.5 ? 1 : -1) * s], [0.24, 0.06, 0.17], y * 9 + s, tone(tint, 1.15), Y.detail < 2); // steps let into it, to climb over by
  // grass along its foot, and over the lip of a bank
  tufts(Y, Array.from({ length: Math.round(L * 1.3) }, (_, i): V3 => { const z = lerp(-L / 2, L / 2, (i + 0.5) / Math.round(L * 1.3)); return hold && i % 2 ? [mid(H) - 0.05, topAt(z) * (Y.detail ? 0.92 : 0.98), z] : [(i % 4 < 2 || hold ? 1 : -1) * (b0 + 0.05), 0, z]; }), 0.26);
  const parts = built(Y);
  if (rise) for (const d of parts) for (let i = 0; i < d.positions.length; i += 3) d.positions[i + 1] += (rise * d.positions[i + 2]) / L;
  return parts;
}

// ------------------------------------------------------------ the sailing boat

const sailboat: Model = (seed, P) => {
  const Y = yard(seed, P),
    habit = habitOf(seed),
    B = [
      { L: 6.6, W: 2, mast: 5.6, rig: "lug", sail: "#b9785c", hull: "#4f5a5e" },
      { L: 7.6, W: 2.1, mast: 4.6, rig: "lateen", sail: "#d8cdb4", hull: "#6b5642" },
      { L: 8, W: 2.2, mast: 6, rig: "square", sail: "#cdbb98", hull: "#55483b" },
      { L: 6, W: 1.9, mast: 5, rig: "furled", sail: "#9c907b", hull: "#5b6660" },
      { L: 7, W: 2.2, mast: 6.1, rig: "gaff", sail: "#c98f5e", hull: "#43474a" },
      { L: 5.4, W: 1.7, mast: 4.4, rig: "lug", sail: "#dccfae", hull: "#74604a" },
    ][habit],
    k = P.h === undefined ? 1 : Number(P.h) / (B.mast + 0.35),
    { L, W } = B,
    paint = hex(String(P.tint ?? B.hull)),
    wood = colours("#6a5946", "#83705a", "#9c8a70"),
    cloth = hex(B.sail),
    // t from stern (0) to bow (1); q round the side from the keel (0) to the rail (1)
    beam = (t: number) => (W / 2) * Math.max(0.02, (1 - Math.max(0, (t - 0.42) / 0.58) ** 2.3) * (0.62 + 0.38 * smooth(0, 0.4, t))),
    rail = (t: number) => 0.52 + 0.5 * Math.max(0, t - 0.35) ** 2 * 2.2 + 0.32 * Math.max(0, 0.35 - t) ** 2 * 3,
    keel = (t: number) => -0.42 + 0.3 * smooth(0.82, 1, t) + 0.12 * smooth(0.14, 0, t),
    side = (t: number, q: number, s: number, inn = 0): V3 => {
      const a = (q * Math.PI) / 2,
        y = lerp(keel(t), rail(t), 1 - Math.max(0, Math.cos(a)) ** 1.15);
      return [(t - 0.5) * L + 0.55 * smooth(0.7, 1, t) * (y + 0.4), y + inn * 0.6 * (1 - q), s * Math.max(0, beam(t) * Math.max(0, Math.sin(a)) ** 0.62 - inn)];
    },
    ts = breaks(0, 1, [0.17, 0.1, 0.055][Y.detail]),
    N = [2, 4, 7][Y.detail],
    strake = (j: number) => (j === N ? 1 : (j / (N - 1)) * 0.87);
  for (const s of [-1, 1]) {
    // strake by strake, each lapping the one below
    for (let j = 0; j < N; j++) {
      const [q0, q1] = [strake(j), strake(j + 1)],
        own = j === N - 1 ? mix(wood[1], paint, 0.35) : paint,
        lap = Y.detail && j ? 0.02 : 0;
      sheet(Y.m, ts, [q0, q1], (t, q) => { const p = side(t, q, s); return q < q0 + 1e-6 && lap ? along(p, [0, -0.3, s], lap) : p; }, (t) => norm([(t - 0.5) * 0.7, -0.25, s]), (p, t, q) => tone(mix(tone(own, (0.9 + 0.18 * h1(j * 3.3 + Math.floor(t * 3 + j * 0.37) * 5.1 + Y.ph)) * (q > q0 + 1e-6 ? 1.04 : 0.86)), hex("#3d4238"), 0.7 * (1 - smooth(-0.12, 0.1, p[1]))), mottle(p, 0.7, Y.ph)));
    }
    sheet(Y.m, breaks(0, 1, [0.25, 0.125, 0.08][Y.detail]), [0, 0.45, 1], (t, q) => side(lerp(0.015, 0.985, t), q, s, 0.05), () => [0, 0.6, -s], (p, t) => tone(wood[0], (0.72 + 0.3 * smooth(-0.3, 0.5, p[1])) * (0.94 + 0.12 * h1(Math.floor(t * 12)))), { open: () => 0.6 });
    // the rail
    for (let i = 0, n = [3, 8, 16][Y.detail]; i < n; i++) timber(Y, add(side(i / n, 1, s), [0, 0.02, 0]), add(side((i + 1) / n, 1, s), [0, 0.02, 0]), 0.09, 0.06, tone(wood[2], 0.92));
  }
  // stem, stern board, thwarts, rudder and tiller
  const end = [0, 0.35, 0.7, 1].map((q) => side(0, q, 1)),
    [, , , st] = end;
  for (let i = 0; i < 3; i++) quad(Y.m, [end[i], end[i + 1], mul([end[i + 1][0], end[i + 1][1], -end[i + 1][2]], 1), [end[i][0], end[i][1], -end[i][2]]], [-1, 0, 0], tone(paint, 0.86 + 0.08 * i));
  timber(Y, [side(1, 0.2, 1)[0] - 0.02, keel(1) - 0.05, 0], [side(1, 1, 1)[0] + 0.06, rail(1) + 0.2, 0], 0.1, 0.13, wood[1], [1, 0, 0]);
  for (const t of [0.16, 0.4, 0.62]) { const p = side(t, 0.78, 1, 0.04); timber(Y, p, [p[0], p[1], -p[2]], 0.24, 0.05, tone(wood[2], 0.95)); }
  timber(Y, [st[0] - 0.06, -0.55, 0], [st[0] - 0.02, st[1] + 0.12, 0], 0.05, 0.36, tone(wood[1], 0.85), [1, 0, 0]);
  timber(Y, [st[0] - 0.12, st[1] + 0.14, 0], [st[0] + 0.95, st[1] + 0.24, 0.12], 0.06, 0.06, wood[2]);
  // the mast, its spars and its sail: the wind comes over the stern quarter, the belly to +x and +z
  const mx = B.rig === "gaff" || B.rig === "lug" ? 0.13 * L : 0.06 * L,
    foot: V3 = [mx, -0.2, 0],
    head: V3 = [mx - 0.05, B.mast, 0],
    sheetOf = (c: V3[], belly: V3, us: number, vs: number, o: { tri?: boolean } = {}) => {
      // corners: tack, clew, peak, throat (fore low, aft low, aft high, fore high)
      const at = (u: number, v: number): V3 => { const p = mix(mix(c[0], c[1], u), mix(c[3], c[2], u), v), b = Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.05)) * Math.sin(Math.PI * (0.12 + 0.76 * v)) * (o.tri ? 1 - 0.5 * v : 1); return add(p, mul(belly, b)); };
      // cut in cloths, each a little its own; stained low, a patch or two
      const cloths = Y.detail ? 6 : 1,
        per = Math.max(1, Math.round(us / cloths) + (Y.detail > 1 ? 1 : 0));
      for (const f of [1, -1])
        for (let j = 0; j < cloths; j++) {
          const own = tone(cloth, Y.detail ? 0.92 + 0.15 * h1(j * 3.7 + Y.ph) : 0.99),
            patch = Math.floor(h1(j * 5.3 + Y.ph) * vs * 3.2);
          sheet(Y.leaf, breaks(j / cloths, (j + 1) / cloths, 1 / cloths / (Y.detail ? per : us)), breaks(0, 1, 1 / vs), (u, v) => along(at(u, v), norm(belly), 0.012 * f), () => norm(add(mul(norm(belly), f), [0, 0.75, 0])) /* (light comes through cloth: seen against the sun it was black) */, (p, u, v) => tone(mix(mix(own, hex("#5f5448"), 0.32 * (1 - smooth(0, 0.3, v))), hex("#8a8071"), Math.round(v * vs) === patch ? 0.45 : 0), mottle(p, 1.3, Y.ph) * (f > 0 ? 1 : 0.88) * (Y.detail > 1 && (Math.abs(u * cloths - j) < 1e-6) ? 0.86 : 1)), { wind: (u, v) => 0.05 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v) });
        }
      // the ropes sewn in its edges, and the reef points
      if (Y.detail) { const e = (a: [number, number], b: [number, number], n: number) => { for (let i = 0; i < n; i++) stick(Y, at(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)), at(lerp(a[0], b[0], (i + 1) / n), lerp(a[1], b[1], (i + 1) / n)), 0.016, 0.016, tone(cloth, 0.7), { sides: 3 }); }; const n = Y.detail > 1 ? 6 : 3; e([1, 0], [1, 1], n), e([0, 0], [1, 0], n); }
      if (Y.detail > 1) for (const v of [0.18, 0.34]) for (let i = 0; i < 7; i++) { const p = at((i + 0.5) / 7, v); for (const f of [1, -1]) dab(Y.leaf, along(p, norm(belly), 0.03 * f), add(along(p, norm(belly), 0.05 * f), [0.02, -0.2, 0]), [1, 0, 0], 0.02, mul(norm(belly), f), tone(cloth, 0.6), tone(cloth, 0.7), 0.02, 0.05); }
      return at;
    },
    rope = (a: V3, b: V3) => Y.detail && stick(Y, a, b, 0.012, 0.012, hex("#5d5346"), { sides: 3 }),
    spar = (a: V3, b: V3, r = 0.05) => stick(Y, a, b, r, r * 0.7, wood[1], { sides: [3, 5, 7][Y.detail] }),
    [us, vs] = [[2, 5, 9][Y.detail], [2, 5, 10][Y.detail]],
    M = B.mast;
  stick(Y, foot, head, 0.085, 0.05, tone(wood[1], 0.95), { sides: [4, 6, 9][Y.detail], cut: wood[2] });
  if (B.rig === "lug") {
    const c: V3[] = [[mx + 0.55, 0.95, 0.12], [-0.36 * L, 1.0, 0.75], [mx - 0.42 * L, M + 0.25, 0.7], [mx + 0.5, M - 1.15, 0.12]];
    sheetOf(c, [0.12, 0, 0.62], us, vs), spar(along(c[3], norm(sub(c[3], c[2])), 0.2), along(c[2], norm(sub(c[2], c[3])), 0.2)), rope(c[1], [st[0] + 0.3, st[1], 0.3]), rope(c[0], [mx + 0.9, 0.5, 0]);
  } else if (B.rig === "lateen") {
    // one long yard, low before the mast and high behind, a three-cornered sail under it
    const lo: V3 = [0.44 * L, 0.95, 0.1],
      hi: V3 = [-0.42 * L, M + 1.75, 0.45],
      cl: V3 = [-0.36 * L, 0.95, 0.95];
    sheetOf([lo, cl, hi, mix(lo, hi, 0.03)], [0.1, 0.05, 0.75], us, vs, { tri: true }), spar(along(lo, norm(sub(lo, hi)), 0.35), along(hi, norm(sub(hi, lo)), 0.3), 0.06), rope(cl, [st[0] + 0.3, st[1], 0.3]), rope(lo, [0.47 * L, rail(0.97), 0]);
  } else if (B.rig === "square") {
    const y0 = 1.35,
      y1 = M - 0.35,
      c: V3[] = [[mx + 0.35, y0, -1.75], [mx + 0.35, y0, 1.75], [mx + 0.12, y1, 1.6], [mx + 0.12, y1, -1.6]];
    sheetOf(c, [0.75, 0.05, 0], us, vs), spar([mx + 0.1, y1 + 0.04, -1.85], [mx + 0.1, y1 + 0.04, 1.85], 0.055);
    for (const s of [-1, 1]) rope(c[s > 0 ? 1 : 0], [-0.3 * L, rail(0.2), s * beam(0.2)]);
  } else if (B.rig === "gaff") {
    const c: V3[] = [[mx - 0.08, 1.05, 0.05], [-0.42 * L, 1.1, 0.7], [mx - 0.34 * L, M - 0.05, 0.6], [mx - 0.08, M - 1.7, 0.05]];
    sheetOf(c, [0.05, 0, 0.5], us, vs), spar(c[3], along(c[2], norm(sub(c[2], c[3])), 0.2)), spar([mx, 0.98, 0], [-0.44 * L, 1.02, 0.72], 0.045);
    sheetOf([[0.58 * L, 0.95, 0], [mx + 0.25, 1.0, 0.5], [mx + 0.02, M - 1.3, 0.02], [mx + 0.05, M - 1.25, 0]], [0.06, 0, 0.32], Math.max(2, us - 3), Math.max(2, vs - 3), { tri: true });
    spar([0.4 * L, 0.72, 0], [0.62 * L, 0.98, 0], 0.05), rope(c[1], [st[0] + 0.3, st[1], 0.3]);
  } else {
    // sail and yard laid along the boat, rolled up and tied
    const [a, b]: V3[] = [[0.3 * L, 1.0, 0.16], [-0.36 * L, 0.95, 0.1]];
    for (let i = 0, n = [3, 6, 11][Y.detail]; i < n; i++) stick(Y, mix(a, b, i / n), mix(a, b, (i + 1) / n), 0.12 + 0.05 * h1(i * 3 + Y.ph), 0.12 + 0.05 * h1((i + 1) * 3 + Y.ph), tone(cloth, 0.9 + 0.15 * h1(i)), { sides: [4, 6, 9][Y.detail] });
    spar(along(a, [1, 0, 0], 0.4), along(b, [-1, 0, 0], 0.4), 0.05);
    // (on two crutches)
    for (const x of [0.2 * L, -0.28 * L]) stick(Y, [x, 0.1, 0.13], [x, 0.9, 0.13], 0.04, 0.04, wood[0]);
  }
  rope([mx - 0.04, M - 0.15, 0], [0.5 * L + 0.4, rail(1) + 0.1, 0]);
  for (const s of [-1, 1]) rope([mx - 0.04, M - 0.3, 0], add(side(0.44, 1, s), [0, 0.02, 0]));
  // who steers: a cloak and a wide hat, looking ahead
  if (Number(P.crew ?? (B.rig === "furled" ? 0 : 1))) {
    const c: V3 = [(0.13 - 0.5) * L + 0.1, 0.3, -0.12],
      cloak = hex(["#454b52", "#5c4540", "#484d4a", "#555555", "#4d5058", "#544840"][habit]),
      n = [5, 7, 12][Y.detail];
    turned(Y, c, [[0.3, 0], [0.27, 0.22], [0.25, 0.5], [0.22, 0.63], [0.12, 0.72], [0.07, 0.77]], n, (p) => tone(cloak, (0.85 + 0.25 * smooth(0.2, 1.1, p[1])) * mottle(p, 0.35, Y.ph)));
    turned(Y, add(c, [0.03, 0.76, 0]), [[0.09, 0], [0.105, 0.1], [0.1, 0.16]], n, () => hex("#6d5645"));
    turned(Y, add(c, [0.02, 0.9, 0]), [[0.23, -0.02], [0.22, 0.02], [0.115, 0.05], [0.1, 0.13], [0.01, 0.15]], n, (p) => tone(hex("#5f564a"), mottle(p, 0.3, 1)));
    if (Y.detail) stick(Y, add(c, [0.12, 0.56, 0.16]), [st[0] + 0.85, st[1] + 0.26, 0.11], 0.065, 0.045, cloak);
  }
  // a basket and a coil of net amidships
  if (Y.detail) {
    turned(Y, [0.02 * L, 0.02, 0.3], [[0.2, 0], [0.26, 0.2], [0.27, 0.36], [0.2, 0.33]], Y.detail > 1 ? 11 : 6, (p) => tone(hex("#86714f"), 0.8 + 0.3 * smooth(0, 0.4, p[1])));
    for (let i = 0; i < 3; i++) turned(Y, [-0.12 * L + 0.02 * i, 0.02 + 0.09 * i, -0.28], [[0.32 - 0.05 * i, 0], [0.34 - 0.05 * i, 0.06], [0.22 - 0.05 * i, 0.11], [0.02, 0.1]], Y.detail > 1 ? 11 : 6, (p) => tone(hex("#66644f"), mottle(p, 0.2, i)));
  }
  return scaled(built(Y, [0, 0], 0), k);
};

export const WORK_BUDGET: Record<string, number[]> = { windmill: [900, 2600, 6500], windsails: [330, 1000, 2600], watermill: [850, 2300, 6200], millwheel: [260, 560, 900], beehive: [420, 1700, 5200], fieldwall: [60, 460, 2300], terrace: [40, 360, 1800], sailboat: [420, 1300, 4200] };
/** What people work with. */
export const WORK: Record<string, Model> = { windmill, windsails, watermill, millwheel, beehive, fieldwall: (seed, P) => laid(seed, P, false), terrace: (seed, P) => laid(seed, P, true), sailboat };
