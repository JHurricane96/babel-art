// The great light of the sea cliffs (`lighttower`): a tower of 9 to 11 m to its fire, with a door, slits up its wall and a gallery on corbels. The small lights are `firetower` (painted-headland.ts).
import { UP, add, along, clamp, hex, lerp, mix, mul, norm, rng, smooth, tone, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import { drawn } from "./painted-cold";
import { basket, beam, raised, salted, type Opening, type Skin } from "./painted-headland";
import { built, quad, sheet, stick, timber, woodpile, yard } from "./painted-homes";
import { colours, h1, mottle } from "./painted-kit";
import { block, frame, type Block } from "./painted-rocks";
import { tufts } from "./painted-wayside";
import type { Model, Params } from "./types";

const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
const WOOD = colours("#4a4238", "#6d6358", "#94897a"),
  PALE = colours("#6d6a63", "#8f8a7e", "#b1aa99"),
  LIME = colours("#b9b2a0", "#d2cbba", "#e2dccd"),
  IRON = colours("#2e2b2b", "#4a4240", "#7a4f39"),
  RUST = hex("#9a6a44"),
  GREEN = hex("#7c8064"),
  ROPE = hex("#a2957a"),
  CUT = hex("#a08a66"),
  DARK = hex("#1f1b1a"),
  four = (seed: number) => ((Math.floor(seed) % 4) + 4) % 4,
  LAMP = colours("#d98a3a", "#f3b45e", "#ffd98f");
/** How high the wall goes (to the gallery's floor, or to its brim). */
const HIGH = [8.3, 7.7, 8.9, 8.8],
  FIRE = [HIGH[0] + 2.0, HIGH[1] + 1.3, HIGH[2] + 1.3];
/** Where the fire of a `lighttower` burns, in its own frame. Seed 3 is a ruin and stays cold. */
export const lightFire = (seed: number, _P: Params = {}): V3 | undefined => (four(seed) < 3 ? [0, FIRE[four(seed)], 0] : undefined);

/** Limewash over the stone: gone at the foot and where the rain drives, rust under the irons, green where it stays wet. */
const limed = (ph: number, H: number, fire: V3 = [0, -9, 0]): Skin => {
  const bare = salted(ph, fire, 1.2);
  return (p, n, shut, k, b) => {
    const a = Math.atan2(p[2], p[0]), t = b?.tint ?? h1(k), run = h1(Math.round(a * 6.5) * 3.7 + ph), wet = 0.5 + 0.5 * Math.cos(a - Math.PI), c = tone(ramp(LIME, 0.35 + 0.5 * t + 0.1 * n[1] - (shut ? 0.35 : 0)), mottle(p, 0.35, ph));
    const worn = clamp(smooth(1.5, 0.1, p[1] + 1.1 * (t - 0.5)) + 0.75 * smooth(0.62, 0.95, h1(t * 91) * 0.55 + 0.6 * wet * h1(t * 37)));
    let o = mix(c, RUST, 0.5 * (run > 0.62 ? smooth(H - 0.5 - 3.2 * run, H - 0.3, p[1]) * smooth(H + 0.1, H - 0.2, p[1]) : 0));
    o = mix(o, GREEN, 0.35 * smooth(3.2, 0.2, p[1]) * (0.3 + 0.7 * wet));
    return mix(o, bare(p, n, shut, k, b), worn);
  };
};

const lighttower: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, habit = four(seed), square = habit === 0 || habit === 3, H = HIGH[habit], R = rng(Math.floor(seed) * 71 + 23), blocks: Block[] = [], feet: V3[] = [], fire = lightFire(seed), lit = Y.lit > 0.02 && !!fire;
  const r = [(y: number) => lerp(1.82, 1.14, clamp(y / H) ** 0.8), (y: number) => lerp(1.78, 1.08, clamp(y / H) ** 0.7), (y: number) => lerp(1.72, 1.22, clamp(y / H) ** 0.8), (y: number) => lerp(1.92, 1.36, clamp(y / H) ** 0.85)][habit];
  const bare = salted(Y.ph, fire ?? [0, -9, 0], 1.7), white = limed(Y.ph, H, fire), skin: Skin = habit === 1 ? (p, n, shut, k, b) => (D && p[1] < H - 0.65 && Math.hypot(p[0], p[2]) < r(p[1]) - 0.005 ? bare : D ? white : (...q: Parameters<Skin>) => tone(white(...q), 1.1))(p, n, shut, k, b) : habit < 3 ? bare : (p, n, shut, k, b) => {
    // (inside, the ruin's wall is dark with damp, darkest where a floor lay)
    const c = bare(p, n, shut, k, b), y = p[1]; return y > 2.4 && Math.max(Math.abs(p[0]), Math.abs(p[2])) < r(y) - 0.3 ? mix(tone(c, Math.abs(y - 5.9) < 0.28 ? 0.5 : 0.74), GREEN, 0.3 * smooth(6, 3.2, y)) : c;
  };
  /** `out` from the middle toward `way`, `s` along the wall there. */
  const at = (way: number, out: number, s: number, y: number): V3 => { const u = azel(way, 0); return [u[0] * out - u[2] * s, y, u[2] * out + u[0] * s]; };
  /** One dressed stone: half its depth, height and width. */
  const stone = (way: number, out: number, s: number, y: number, h: V3, o: { skew?: number; tint?: number; dip?: number; } = {}) => { const v = square ? way : way + s / Math.max(out, 0.3); blocks.push(block(R, square ? at(way, out, s, y) : at(v, out, 0, y), h, frame(v, o.dip ?? 0.015, R() * TAU), { skew: o.skew ?? 0.045, corners: D === 2 ? 2 : D, bite: 0.88, worn: D ? 0.1 : 0.04, tint: o.tint ?? 0.55 + 0.45 * R() })); };
  const door: Opening = habit === 2 ? { way: 0, a: -0.45, b: 0.4, y0: -0.3, y1: 1.85 } : { way: 0, a: -0.5, b: 0.46, y0: -0.3, y1: 2.05 };
  // slits light the stair inside: one turn of them up the wall
  const slits: Opening[] = ([[[1, 3.1, 0.35], [0, 4.6, -0.3], [3, 5.6, 0.2], [2, 6.4, 0], [0, 6.75, 0.25]], [[0.32, 3.5, 0], [1.75, 2.9, 0], [6.15, 5.55, 0], [4.7, 4.6, 0], [3, 5.6, 0]], [[1.1, 3.3, 0], [6.1, 4.1, 0], [4.7, 2.7, 0], [3.1, 4.4, 0]], [[1, 3.1, 0.3], [3, 4.8, -0.2], [0, 4.1, 0.1]]][habit] as [number, number, number][]).map(([w, y, s]) => ({ way: square ? (w * Math.PI) / 2 : w, a: s - 0.115, b: s + 0.115, y0: y, y1: y + 0.8 }));
  const broken = (p: V3) => { const u = (p[0] * 0.31 + p[2] * 0.95) / 1.65; return lerp(H, 3.3, smooth(-0.55, 0.75, u + 0.1 * Math.sin(p[0] * 3.1 + p[2] * 2.3))) - 0.55 * h1(Math.round(p[0] * 1.7) * 3 + Math.round(p[2] * 1.7) * 7 + Y.ph); };
  raised(R, Y, blocks, skin, { H, r: habit === 1 && D ? (y) => r(y) - 0.1 : r, round: !square, holes: [door, ...slits], stone: habit ? [1.2, 1.2] : [1.28, 1.36], grade: (y) => lerp(habit ? 1.3 : 1.22, 0.62, clamp(y / H)), sunk: habit === 3 ? 1.15 : habit === 2 ? 1 : undefined, dark: habit === 1 ? hex("#8d8676") : undefined, top: habit === 3 ? broken : habit === 2 ? (p) => (Math.abs(Math.atan2(p[2], p[0]) - 1.45) < 0.3 ? H - 0.86 : H) : undefined });

  // limewash, put on thick year after year: the stones only swell under it. Bare at the foot, and where a piece of it has come off
  if (habit === 1 && D) {
    const off: V3[] = [[2.9, 3.6, 0.75], [3.6, 5.9, 0.5], [0.95, 2.1, 0.42], [5.3, 4.4, 0.34], [1.7, 6.3, 0.3], [4.4, 1.7, 0.6]], wob = (a: number, y: number) => 0.5 * Math.sin(a * 5.1 + y * 2.3 + Y.ph) + 0.3 * Math.sin(a * 11.3 - y * 4.7) + 0.2 * Math.sin(a * 23 + y * 9.1), way = (a: number) => a - TAU * Math.round(a / TAU);
    /** Over 0: bare. In metres, about. */
    const gone = (a: number, y: number) => Math.max(0.5 + 0.35 * wob(a, 0) - 0.12 * Math.cos(a) - y, ...off.map(([w, h, k]) => k * (1 + 0.45 * wob(a * 1.7, y * 1.7)) - Math.hypot(way(a - w) * r(y), (y - h) * 1.25)));
    const open = (a: number, y: number, m: number) => [door, ...slits].some((g) => { const s = way(a - g.way) * r(y); return s > g.a - m && s < g.b + m && y > g.y0 - m && y < g.y1 + m; });
    // (stones that nothing shows of are not drawn)
    const seen = blocks.filter((b) => { const a = Math.atan2(b.c[2], b.c[0]); return [-0.5, 0, 0.5].some((s) => [-0.3, 0, 0.3].some((y) => gone(a + s / r(b.c[1]), b.c[1] + y) > -0.08 || open(a + s / r(b.c[1]), b.c[1] + y, 0.1))); }); blocks.splice(0, blocks.length, ...seen);
    const nu = [0, 26, 84][D], nv = [0, 20, 70][D];
    sheet(Y.m, steps(0, TAU, nu), steps(0, H - 0.1, nv), (a, y) => { const q = r(clamp(y, 0, H)) + 0.012 + 0.016 * Math.sin(a * 3 + y * 1.1 + Y.ph) * Math.sin(y * 1.7 - a * 2) + 0.007 * Math.sin(y * 7.3 + 2 * Math.sin(a * 4)) * Math.sin(a * 8 + 1.7 * Math.sin(y * 3.1)) - 0.04 * smooth(-0.18, 0.02, gone(a, y)); return [Math.cos(a) * q, y, Math.sin(a) * q]; }, (a) => [Math.cos(a), 0, Math.sin(a)], (p, a, y) => {
      const run = h1((Math.round(a * 7) % 44) * 3.7 + Y.ph), wet = 0.5 - 0.5 * Math.cos(a), edge = smooth(-0.28, 0, gone(a, y)); let c = tone(ramp(LIME, 0.72 + 0.16 * wob(a * 0.8, y * 0.6)), mottle(p, 0.35, Y.ph) * (0.975 + 0.05 * h1(Math.round(a * 14) * 1.9 + Math.floor(y * 1.3 + run) * 5.3)));
      c = mix(c, RUST, 0.42 * (run > 0.66 ? smooth(H - 0.4 - 3.6 * run, H - 0.4, y) : 0)); c = mix(c, GREEN, 0.4 * smooth(2.6, 0.2, y) * (0.35 + 0.65 * wet)); return mix(c, PALE[0], 0.4 * edge);
    }, { skip: (a, y) => gone(a, y) > 0 || open(a, y, 0.02) });
  }

  // the door: a step before it, planks set back in the wall, two iron bands and a ring, a long stone over it
  const w0 = r(1), mid = (door.a + door.b) / 2, half = (door.b - door.a) / 2;
  if (D) {
    stone(0, r(door.y1) - 0.2, mid, door.y1 + 0.17, [0.3, 0.17, half + 0.32], { tint: 0.9 }), stone(0, r(0) + 0.28, mid, 0.05, [0.4, 0.1, half + 0.22], { tint: 0.75 });
    const n = D === 2 ? 6 : 3; quad(Y.m, [at(0, w0 - 0.21, door.a - 0.1, 0), at(0, w0 - 0.21, door.b + 0.1, 0), at(0, w0 - 0.3, door.b + 0.1, door.y1 + 0.05), at(0, w0 - 0.3, door.a - 0.1, door.y1 + 0.05)], [1, 0, 0], DARK, 0.4);
    if (habit !== 3) {
      for (let i = 0; i < n; i++) { const s = lerp(door.a, door.b, (i + 0.5) / n); timber(Y, at(0, w0 - 0.13, s, 0.12), at(0, w0 - 0.2, s, door.y1 - 0.02 - 0.03 * h1(i)), (2 * half) / n - 0.012, 0.05, tone(ramp(WOOD, 0.15 + 0.6 * h1(i * 5.3 + Y.ph)), 0.95), [1, 0, 0]); }
      if (D === 2) { for (const y of [0.5, 1.5]) timber(Y, at(0, w0 - 0.095 - 0.03 * y, door.a + 0.03, y), at(0, w0 - 0.095 - 0.03 * y, door.b - 0.1, y), 0.08, 0.016, IRON[1], [1, 0, 0]); stick(Y, at(0, w0 - 0.08, door.b - 0.14, 1.12), at(0, w0 - 0.05, door.b - 0.14, 0.98), 0.018, 0.018, IRON[1], { sides: 4 }); }
    } else { const a = at(0, w0 - 0.05, door.a + 0.1, 0.05); for (let i = 0; i < 3; i++) timber(Y, add(a, [0.35 + 0.05 * i, 0, 0.02 + 0.15 * i]), at(0, w0 - 0.2, door.a + 0.12 + 0.15 * i, 1.6 - 0.35 * i), 0.14, 0.04, tone(WOOD[1], 0.8 + 0.2 * h1(i)), [1, 0, 0]); }
  } else quad(Y.m, [at(0, w0 + 0.07, door.a, 0), at(0, w0 + 0.07, door.b, 0), at(0, w0 - 0.05, door.b, door.y1), at(0, w0 - 0.05, door.a, door.y1)], [1, 0, 0], tone(WOOD[0], 0.7));
  for (const g of slits) {
    const y = (g.y0 + g.y1) / 2, o = r(y), s = (g.a + g.b) / 2;
    if (habit === 3 && broken(at(g.way, o, s, 0)) < g.y1 + 0.5) continue;
    if (D) stone(g.way, o - 0.17, s, g.y1 + 0.1, [0.24, 0.1, 0.38], { tint: 0.85 }), stone(g.way, o - 0.15, s, g.y0 - 0.06, [0.26, 0.07, 0.32], { tint: 0.7 });
    // someone keeps the fire: a lamp on the stair
    const back = D ? (lit ? -0.16 : -0.19) : 0.06, e = D ? 0.05 : 0; quad(lit ? Y.glow : Y.m, [at(g.way, o + back, g.a - e, g.y0 - e), at(g.way, o + back, g.b + e, g.y0 - e), at(g.way, o + back - 0.04, g.b + e, g.y1 + e), at(g.way, o + back - 0.04, g.a - e, g.y1 + e)], azel(g.way, 0), lit ? [LAMP[0], LAMP[0], LAMP[2], LAMP[1]] : DARK, 0.4);
  }

  // what has lost the stone under it has fallen too
  if (habit === 3) { const kept: Block[] = []; for (const b of [...blocks].sort((p, q) => p.c[1] - q.c[1])) if (b.c[1] < 2.9 || kept.some((k) => b.c[1] - k.c[1] > 0.12 && b.c[1] - k.c[1] < [9, 1.2, 0.75][D] && Math.hypot(b.c[0] - k.c[0], b.c[2] - k.c[2]) < [9, 0.85, 0.5][D])) kept.push(b); blocks.splice(0, blocks.length, ...kept); }

  /** A floor that stands out over the wall, `out` m wide of it, on two courses of corbels. */
  const gallery = (y: number, out: number) => {
    const q = r(H) + out, n = square ? [1, 3, 4][D] : [8, 12, 16][D], ways = square ? [0, 1, 2, 3].map((i) => (i * Math.PI) / 2) : steps(0, TAU, n).slice(0, n);
    for (const [j, w] of ways.entries()) for (let i = 0; i < (square ? n : 1); i++) {
      const L = square ? 2 * q - (D ? ((j % 2) * 0.9) : 0) : (TAU * q) / n, s = square ? ((i + 0.5) / n - 0.5) * L : 0;
      stone(w, q - 0.42, s, y - 0.08, [0.46, 0.085, square ? (L / n / 2) * 0.985 : (L / 2) * 0.99], { skew: 0.02, tint: 0.6 + 0.4 * h1(i * 3.7 + j * 5.1) });
      if (D) { const f = square ? ((i + 0.5) / n - 0.5) * 2 * (r(H) - 0.12) : 0; stone(w + (square ? 0 : Math.PI / n), r(H) + out * 0.3 - 0.12, f, y - 0.29, [out * 0.3 + 0.24, 0.12, 0.14], { tint: 0.5 + 0.4 * h1(i + j) }), stone(w + (square ? 0 : Math.PI / n), r(H) + out * 0.1 - 0.14, f, y - 0.52, [out * 0.12 + 0.2, 0.11, 0.12], { tint: 0.4 + 0.4 * h1(i * 7 + j) }); }
    }
    sheet(Y.m, square ? steps(-1, 1, [1, 2, 4][D]) : steps(0, TAU, [8, 12, 18][D]), square ? steps(-1, 1, [1, 2, 4][D]) : [0, 1], (u, v) => (square ? [u * (q - 0.5), y - 0.02, v * (q - 0.5)] : [Math.cos(u) * (q - 0.4) * (1 - v), y - 0.02, Math.sin(u) * (q - 0.4) * (1 - v)]), () => UP, (p) => skin(p, [0, 0.4, 0], false, Math.round(p[0] * 2) + 5 * Math.round(p[2] * 2)));
    return q;
  };
  /** A rail round it, posts and two bars; `gap` a side with none. */
  const rail = (y: number, q: number, h: number, c: V3[], w: number) => {
    const n = square ? [4, 8, 8][D] : [6, 10, 12][D], post = (i: number): V3 => { if (!square) return at((i / n) * TAU + 0.2, q, 0, y); const t = ((((i % n) + n) % n) / n) * 4, s = Math.floor(t), f = t - s; return at((s * Math.PI) / 2, q, (f - 0.5) * 2 * q, y); };
    for (let i = 0; i < n; i++) { const a = post(i), b = post(i + 1), k = 0.2 + 0.6 * h1(i * 3.1 + Y.ph); stick(Y, add(a, [0, -0.12, 0]), add(a, [0, h * (0.97 + 0.06 * h1(i * 7)), 0]), w, w * 0.9, ramp(c, k), D === 2 ? { cut: ramp(c, 1) } : {}); for (const t of D ? [0.5, 0.92] : [0.9]) stick(Y, add(a, [0, h * (t + 0.02 * (h1(i + t) - 0.5)), 0]), add(b, [0, h * (t + 0.02 * (h1(i + 1 + t) - 0.5)), 0]), w * 0.7, w * 0.7, ramp(c, k + 0.1), { sides: [3, 3, 5][D] }); }
  };
  const ring = (d: number, n: number) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU, q = square ? d / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) : d; if (Math.abs(Math.sin(a)) * q < 0.8 && Math.cos(a) > 0) continue; feet.push([Math.cos(a) * q, 0, Math.sin(a) * q]); } };
  const loose = (n: number, from: number, way: number, wide: number, big = 1) => { for (let i = 0; i < n; i++) { const a = way + wide * (h1(i * 3.3 + Y.ph) - 0.5), d = from + 1.6 * h1(i * 5.1) ** 1.5, k = big * (0.6 + 0.8 * h1(i * 7.7)); blocks.push(block(R, [Math.cos(a) * d, 0.08 * k, Math.sin(a) * d], [0.28 * k, 0.17 * k, 0.21 * k], frame(a * 5 + i, 0.3, i), { skew: 0.13, corners: D ? 2 : 0, worn: 0.15, tint: R() })); } };

  const deck = (y: number, q: number) => sheet(Y.m, steps(0, TAU, [6, 9, 16][D]), [0, 1], (u, v) => [Math.cos(u) * q * (1 - v), y, Math.sin(u) * q * (1 - v)], () => UP, (p) => skin(p, [0, 0.4, 0], false, Math.round(p[0] * 3) + 5 * Math.round(p[2] * 3)));

  if (habit === 0) {
    const q = gallery(H, 0.55); rail(H, q - 0.1, 0.95, WOOD, 0.045);
    // the fire on a drum of its own, clear of the rail
    raised(R, Y, blocks, skin, { foot: H, H: H + 0.95, r: () => 0.6, round: true, stone: [0.9, 0.85] }), deck(H + 0.93, 0.54), stick(Y, [0, H + 0.8, 0], [0, fire![1] - 0.7, 0], 0.09, 0.07, IRON[1]), basket(Y, [0, fire![1] - 0.75, 0], 0.62, 0.85);
    // wood for it goes up on a rope, over an arm that swings out
    const way = Math.PI / 2, s = 0.7, a = at(way, q - 0.12, s, H - 0.05), b = at(way, q - 0.12, s, H + 1.75), e = at(way, q + 0.85, s, H + 1.95); beam(Y, a, b, 0.13, 3, [1, 0, 0]), beam(Y, at(way, q - 0.6, s, H + 1.62), e, 0.11, 4), beam(Y, at(way, q - 0.12, s, H + 0.95), at(way, q + 0.45, s, H + 1.8), 0.08, 5);
    const hang = at(way, q + 0.75, s, 4.35), top = at(way, q + 0.75, s, H + 1.8); stick(Y, top, add(hang, [0, 0.95, 0]), 0.022, 0.022, ROPE, { sides: 3 });
    if (D) {
      stick(Y, add(top, [-0.04, -0.06, 0]), add(top, [0.04, -0.06, 0]), 0.1, 0.1, WOOD[1], { sides: 8, cut: WOOD[2] });
      const g = at(way, q + 0.1, s + 0.25, 0.7); for (let i = 0, p = add(top, [0, -0.05, -0.08]); i < 6; i++) { const t = (i + 1) / 6, n = add(mix(add(top, [0, -0.05, -0.08]), g, t), [0, -0.5 * Math.sin(Math.PI * t), 0]); stick(Y, p, n, 0.018, 0.018, ROPE, { sides: 3 }), (p = n); } stick(Y, add(g, [0, -0.8, 0.05]), add(g, [0, 0.1, 0]), 0.05, 0.045, WOOD[0], { cut: CUT });
      for (let i = 0; i < 4; i++) { const o = azel(i * 1.571 + 0.4, 0); stick(Y, add(hang, [0, 0.95, 0]), add(hang, [o[0] * 0.4, 0.42, o[2] * 0.4]), 0.014, 0.014, ROPE, { sides: 3 }); }
    }
    // a basket of split wood
    sheet(Y.m, steps(0, TAU, [5, 8, 16][D]), steps(0, 1, [1, 2, 6][D]), (u, v) => [hang[0] + Math.cos(u) * lerp(0.3, 0.42, clamp(v) ** 0.6), hang[1] + 0.46 * v, hang[2] + Math.sin(u) * lerp(0.3, 0.42, clamp(v) ** 0.6)], (u) => [Math.cos(u), 0, Math.sin(u)], (_p, u, v) => tone(hex("#9a7f55"), 0.75 + 0.35 * h1(Math.round(u * 5) * 3 + Math.round(v * 6) * 7) + (Math.round(u * 2.55) + Math.round(v * 6)) % 2 * 0.12)), quad(Y.m, steps(0, TAU, 6).slice(0, 6).map((u): V3 => [hang[0] + Math.cos(u) * 0.3, hang[1], hang[2] + Math.sin(u) * 0.3]), [0, -1, 0], tone(hex("#9a7f55"), 0.8));
    for (let i = 0; i < [2, 5, 11][D]; i++) { const o = azel(i * 2.4, 0), k = 0.28 * Math.sqrt((i + 0.4) / 11); stick(Y, add(hang, [o[0] * k, 0.1, o[2] * k]), add(hang, [o[0] * k * 1.25, 0.62 + 0.16 * h1(i * 3.3), o[2] * k * 1.25]), 0.058, 0.052, WOOD[i % 3], { sides: D === 2 ? 5 : 3, cut: CUT }); }
    // the lean-to: slabs on two posts, the winter's wood dry under it
    const z0 = -r(1.2), z1 = z0 - 1.75; for (const x of [-1.35, 1.3]) stick(Y, [x, -0.15, z1 + 0.15], [x, 1.62, z1 + 0.15], 0.075, 0.065, WOOD[1]); beam(Y, [-1.55, 1.66, z1 + 0.15], [1.5, 1.66, z1 + 0.15], 0.12, 9);
    if (D) for (const x of [-1.35, 0, 1.3]) beam(Y, [x, 1.72, z1 - 0.05], [x, 2.56, z0 + 0.12], 0.09, 12 + x);
    for (let j = 0; j < (D ? 3 : 1); j++) for (let i = 0; i < [1, 3, 5][D]; i++) { const n = [1, 3, 5][D], t = D ? (j + 0.5) / 3 : 0.5, w = 3.15 / n; blocks.push(block(R, [-1.6 + w * (i + 0.5), lerp(1.76, 2.62, t) + 0.03 * j, lerp(z1 - 0.12, z0 + 0.12, t)], [D ? 0.4 : 1.05, 0.05, (w / 2) * 0.99], frame(-Math.PI / 2 + 0.06 * (h1(i * 3 + j * 7) - 0.5), 0.43 + 0.05 * h1(i + j * 5), -Math.PI / 2), { skew: 0.05, corners: D === 2 ? 2 : 0, worn: 0.12, tint: h1(i * 5 + j * 3 + 1) })); }
    if (D) woodpile(Y, [-1.2, 0, z0 - 0.55], [1, 0, 0], [0, 0, -1], 2.35, 1.35, WOOD[1]); else quad(Y.m, [[-1.2, 0, z0 - 0.7], [1.2, 0, z0 - 0.7], [1.2, 1.3, z0 - 0.7], [-1.2, 1.3, z0 - 0.7]], [0, 0, -1], tone(CUT, 0.8));
    loose(D ? 7 : 0, 2.2, 0.8, 0.9), ring(1.96, 22);
  } else if (habit === 1) {
    const q = gallery(H, 0.5); rail(H, q - 0.08, 0.9, IRON, 0.026);
    // a stone lantern: a low ring, six piers, a cap in steps, a vane on it
    raised(R, Y, blocks, skin, { foot: H, H: H + 0.42, r: () => 0.9, round: true, stone: [0.9, 0.9] }), deck(H + 0.38, 0.82);
    const c = H + 1.72, n = [6, 6, 6][D]; for (let i = 0; i < n; i++) { const w = (i / n) * TAU + 0.52; for (const k of D === 2 ? [0, 1, 2] : [1]) stone(w, 0.76, 0, H + 0.42 + (D === 2 ? 0.215 * (2 * k + 1) : 0.645), [0.13 + 0.01 * (k % 2), D === 2 ? 0.213 : 0.64, 0.14 + 0.012 * (k % 2)], { tint: 0.6 + 0.4 * h1(i * 3 + k) }); }
    for (let i = 0; i < [6, 10, 12][D]; i++) { const m = [6, 10, 12][D]; stone((i / m) * TAU, 0.74, 0, c + 0.08, [0.24, 0.095, ((TAU * 0.87) / m / 2) * 1.02], { skew: 0.03 }); }
    sheet(Y.m, steps(0, TAU, [6, 10, 20][D]), steps(0, 1, [3, 7, 7][D]), (u, v) => { const K: [number, number][] = [[1.05, 0.16], [1.03, 0.26], [0.79, 0.46], [0.77, 0.55], [0.47, 0.82], [0.44, 0.9], [0.1, 1.08], [0.01, 1.1]], f = clamp(v) * 7, i = Math.min(6, Math.floor(f)); return [Math.cos(u) * lerp(K[i][0], K[i + 1][0], f - i), c + lerp(K[i][1], K[i + 1][1], f - i), Math.sin(u) * lerp(K[i][0], K[i + 1][0], f - i)]; }, (u) => [Math.cos(u), 0.5, Math.sin(u)], (p) => skin([p[0], p[1], p[2]], [0, 0.4, 0], false, Math.round(Math.atan2(p[2], p[0]) * 3) * 5 + Math.round(p[1] * 4)), { flat: true });
    sheet(Y.m, steps(0, TAU, [6, 10, 12][D]), [0, 1], (u, v) => [Math.cos(u) * lerp(1.05, 0.55, v), c + 0.165, Math.sin(u) * lerp(1.05, 0.55, v)], () => [0, -1, 0], () => (lit ? mix(LIME[0], LAMP[0], 0.6) : tone(LIME[0], 0.6)));
    stick(Y, [0, c + 1.02, 0], [0, c + 1.95, 0], 0.03, 0.018, IRON[1]); quad(Y.m, [[-0.34, c + 1.72, 0.05], [0.12, c + 1.6, -0.02], [0.62, c + 1.66, -0.09], [0.62, c + 1.86, -0.09], [0.12, c + 1.84, -0.02]], [0, 0, 1], [IRON[1], IRON[2], IRON[2], IRON[1], IRON[2]]);
    basket(Y, [0, fire![1] - 0.7, 0], 0.5, 0.6);
    // two casks of pitch and a bench in the sun
    for (const [i, [w, d]] of [[-0.62, 2.2], [-0.95, 2.28]].entries()) { const b = at(w, d, 0, 0), h = 0.82 - 0.1 * i; sheet(Y.m, steps(0, TAU, [5, 8, 14][D]), steps(0, 1, [1, 3, 6][D]), (u, v) => { const k = 0.27 + 0.06 * Math.sin(Math.PI * clamp(v)); return [b[0] + Math.cos(u) * k, h * v, b[2] + Math.sin(u) * k]; }, (u) => [Math.cos(u), 0, Math.sin(u)], (_p, u, v) => (Math.abs(v - 0.17) < 0.09 || Math.abs(v - 0.83) < 0.09 ? IRON[1] : tone(ramp(WOOD, 0.3 + 0.5 * h1(Math.round(u * 2.2) * 3.1 + i)), 1)), { flat: D === 2 }), quad(Y.m, steps(0, TAU, 8).slice(0, 8).map((u): V3 => [b[0] + Math.cos(u) * 0.27, h - 0.03, b[2] + Math.sin(u) * 0.27]), UP, i ? tone(DARK, 1.2) : WOOD[2]); }
    if (D) { const w = 0.62; stone(w, 2.12, 0, 0.44, [0.24, 0.06, 0.72], { tint: 0.95 }); for (const s of [-0.5, 0.5]) stone(w, 2.12, s, 0.17, [0.18, 0.2, 0.12], { tint: 0.5 }); }
    loose(D ? 6 : 0, 2.1, 1.9, 1.1), ring(1.9, 22);
  } else if (habit === 2) {
    const y0 = H - 0.86, a0 = 0.78, turns = 6.95, way = (t: number) => a0 + turns * t, up = (t: number) => lerp(0.16, y0 - 0.02, t);
    deck(y0, r(H) - 0.3);
    // the stair goes once round it, slabs let into the wall, a rope along its outer side
    if (D) { const n = 37; for (let i = 0; i < n; i++) { const t = i / (n - 1), w = way(t), o = r(up(t)); blocks.push(block(R, at(w, o + 0.27, 0, up(t) - 0.06), [0.6, 0.085, 0.27 + 0.03 * h1(i * 3)], frame(w, 0.025, R() * TAU), { skew: 0.05, corners: D === 2 ? 2 : 1, worn: 0.12, tint: 0.5 + 0.5 * R() })); }
      const pin = (i: number) => { const t = i / 36, w = way(t); return at(w, r(up(t)) + 0.78, 0, up(t)); }; for (let i = 2; i < n; i += 4) { const a = pin(i), b = pin(Math.min(36, i + 4)); stick(Y, a, add(a, [0, 0.92, 0]), 0.022, 0.018, IRON[1], { sides: 4 }); if (i + 4 < n) for (let k = 0, p = add(a, [0, 0.88, 0]); k < (D === 2 ? 4 : 2); k++) { const t = (k + 1) / (D === 2 ? 4 : 2), m = add(pinAt(i + 4 * t), [0, 0.88 - 0.13 * Math.sin(Math.PI * t), 0]); stick(Y, p, m, 0.018, 0.018, ROPE, { sides: 3 }), (p = m); } void b; }
      function pinAt(i: number) { return pin(i); } }
    else sheet(Y.m, steps(0, 1, 22), [0, 1], (t, v) => { const o = r(up(t)); return at(way(t), o - 0.05 + 0.85 * v, 0, up(t)); }, () => UP, () => PALE[2]), sheet(Y.m, steps(0, 1, 22), [0, 1], (t, v) => { const o = r(up(t)); return at(way(t), o + 0.8 - 0.85 * v, 0, up(t) - 0.15 * v - 0.12); }, () => [0, -1, 0], () => tone(PALE[0], 0.7));
    raised(R, Y, blocks, skin, { foot: y0, H: H + 0.45, r: () => 0.55, round: true, stone: [0.95, 0.85] }), deck(H + 0.42, 0.5), basket(Y, [0, fire![1] - 0.75, 0], 0.66, 0.85);
    const w = -0.95, p = at(w, r(0) + 0.5, -0.95, 0); if (D) woodpile(Y, p, norm(add(at(w, 0, 1, 0), [0, 0, 0])), azel(w, 0), 1.7, 0.95, WOOD[1]);
    loose(D ? 8 : 0, 2.1, 2.6, 1.8), ring(1.86, 22);
  } else {
    // its side to the sea has come down. Inside: the marks of two floors, stubs of their beams, its own fall grown over
    const q = (y: number) => r(y) - 0.42, fill = (x: number, z: number) => clamp(3.55 - 0.42 * (x * 0.31 + z * 0.95) + 0.12 * Math.sin(x * 4 + z * 3), 2.6, 4.4);
    sheet(Y.m, steps(-1, 1, [2, 5, 10][D]), steps(-1, 1, [2, 5, 10][D]), (u, v) => [u * 1.5, fill(u * 1.5, v * 1.5), v * 1.5], () => UP, (p) => tone(mix(hex("#4f5236"), hex("#7c7a50"), 0.5 + 0.5 * Math.sin(p[0] * 3.7 + p[2] * 2.9)), mottle(p, 0.4, 2)));
    if (D) for (let i = 0; i < 3; i++) { const z = -0.95 + 0.62 * i, L = [0.95, 0.4, 1.5][i], a: V3 = [-q(5.9) - 0.15, 5.95, z]; stick(Y, a, add(a, [L, -0.05 * i, 0.03]), 0.1, 0.085, WOOD[i % 2], { cut: tone(CUT, 0.7), sides: 5 }); }
    if (D) { stick(Y, [-0.8, 3.9, -0.95], [0.5, 4.7, 1.6], 0.11, 0.09, WOOD[1], { cut: tone(CUT, 0.7) }); for (let i = 0; i < [0, 6, 16][D]; i++) { const x = 2.2 * (h1(i * 3.9) - 0.5), z = 2.2 * (h1(i * 6.1) - 0.5), k = 0.7 + 0.8 * h1(i * 2.7); blocks.push(block(R, [x, fill(x, z) + 0.05, z], [0.3 * k, 0.17 * k, 0.22 * k], frame(i * 2, 0.35, 0.7), { skew: 0.13, corners: 2, worn: 0.14, tint: R() })), feet.push([x + 0.3, fill(x, z) - 0.02, z]); } }
    // the heap below the breach, and what is left of the basket on it
    const mid = 1.25, up = (a: number, d: number) => 1.25 * smooth(2.1, 0, d - 1.45) * smooth(0.95, 0.2, Math.abs(a - mid)) - 0.03;
    sheet(Y.m, steps(mid - 1, mid + 1, [3, 6, 12][D]), steps(1.45, 3.8, [2, 4, 8][D]), (a, d) => [Math.cos(a) * d, up(a, d) + 0.05 * Math.sin(a * 9 + d * 5) * (up(a, d) > 0.05 ? 1 : 0), Math.sin(a) * d], () => UP, (p) => tone(mix(hex("#4f5236"), hex("#77744c"), 0.5 + 0.5 * Math.sin(p[0] * 4 + p[2] * 3)), mottle(p, 0.4, 2)));
    for (let i = 0; i < [5, 22, 44][D]; i++) { const a = mid + 1.5 * (h1(i * 3.3) - 0.5), d = 1.8 + 2 * h1(i * 5.1) ** 1.3, k = (0.8 + 0.9 * h1(i * 7.7)) * (D ? 1 : 1.7); blocks.push(block(R, [Math.cos(a) * d, Math.max(0, up(a, d)) + 0.1 * k, Math.sin(a) * d], [0.34 * k, 0.2 * k, 0.25 * k], frame(a * 5 + i, 0.4 * h1(i * 2), i), { skew: 0.11, corners: D ? 2 : 0, worn: 0.13, tint: R() })); if (i % 2) feet.push([Math.cos(a) * d + 0.3, Math.max(0, up(a, d)) - 0.02, Math.sin(a) * d + 0.1]); }
    const b = 0.72, d = 3.1; basket(Y, [Math.cos(b) * d, 0.42, Math.sin(b) * d], 0.6, 0.85, false, norm([0.8, 0.28, 0.5]));
    ring(2.06, 20);
  }
  if (blocks.length) drawn(Y.m, blocks, D, 5, Y.ph, { cuts: [[[1, 0, 0], 1.1, 1], [[0, 1, 0], 0.9, 2], [[0, 0, 1], 1.1, 3]], turn: 0.04, round: D === 2, at: skin });
  tufts(Y, feet, 0.26);
  return built(Y);
};
export const LIGHT_BUDGET: Record<string, number[]> = { lighttower: [700, 4200, 37000] };
export const LIGHTS: Record<string, Model> = { lighttower };
