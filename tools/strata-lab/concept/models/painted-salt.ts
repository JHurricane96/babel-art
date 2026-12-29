// The mirror flats: a slender tower of cut salt with its stair wound round the outside, to be seen from afar and again in the water (`salttower`); heaps raked together (`saltheaps`),
// blocks cut and stacked (`saltblocks`), and the two-wheeled cart they go home on (`saltcart`). All makers with measures. What stands in the water goes on below it.
import { UP, add, along, clamp, cross, hex, lerp, mix, mul, norm, rng, smooth, sub, tone, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import { built, quad, sheet, stick, timber, yard, type Yard } from "./painted-homes";
import { chunk, colours, dab, h1, mottle, r_ } from "./painted-kit";
import type { Model, Params } from "./types";

const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)),
  num = (v: unknown, or: number) => (v === undefined ? or : Number(v)),
  SALT = colours("#b9b3ae", "#dcd6cd", "#f1ece2"),
  ROSE = colours("#c79f94", "#dbbcae", "#ecd8cb"),
  GREY = colours("#87837f", "#a7a29b", "#c4beb4"),
  WOOD = colours("#5b4e42", "#85776a", "#aca092"),
  CLOTH = ["#a8432f", "#c98f35", "#3f6076", "#7a4a63", "#5d6b46"].map(hex);

// ------------------------------------------------------------ the tower

/** The measures of one: how high, how thick, its plan (4, 6, 8 sides or round), how it narrows, how its stair winds, what is on top, a second one beside it with a bridge, lived in or left. */
export function towerPlan(seed: number, P: Params = {}) {
  const R = rng(Math.floor(seed) * 9973 + 41), h = num(P.h, r_(R, 19, 38)), kind0 = Math.floor(R() * 2) + Math.floor(seed) * 3, sides = Math.round(num(P.sides, [4, 20, 6, 8][kind0 % 4])), r0 = h * r_(R, 0.062, 0.088), left = num(P.left, R() < 0.35 ? 1 : 0) > 0.5, top = Math.floor(num(P.top, (Math.floor(seed) + Math.floor(R() * 1.4)) % 3)), way = R() < 0.5 ? -1 : 1, taper = r_(R, 0.42, 0.68), belly = r_(R, -0.12, 0.2), turns = num(P.turns, r_(R, 2.2, 4.6)), rose = R() ** 2, two = num(P.two, R() < 0.35 ? 1 : 0) > 0.5, lean = left ? r_(R, 0.015, 0.05) : 0, yaw = R() * TAU, gap = h * r_(R, 0.2, 0.32);
  /** How thick at a height (a share). */
  const rings = Array.from({ length: Math.floor(num(P.rings, 0.5 + R() * 2.4)) }, (_, i) => clamp(0.34 + 0.3 * i + r_(R, -0.08, 0.08))), eaten = r_(R, 0.13, 0.26);
  const r = (t: number) => r0 * (lerp(1, taper, clamp(t)) + belly * Math.sin(Math.PI * clamp(t) * 1.15) * 0.5 + 0.35 * smooth(0.09, 0.03, t) - rings.reduce((q, g) => q + 0.1 * smooth(g - 0.004, g + 0.004, t), 0) - (0.35 + eaten) * Math.exp(-(((t * h - 0.75) / 0.85) ** 2)));
  /** Rooms of boards hung on the wall: where (a share of the height), how broad, how deep. */
  const huts = Array.from({ length: left ? 0 : Math.round(num(P.huts, 0.6 + R() * 2.2)) }, (_, i) => ({ t: clamp(0.24 + 0.27 * i + r_(R, -0.05, 0.09)), w: r_(R, 1.9, 3.1), d: r_(R, 1.5, 2.3), off: r_(R, -0.5, 0.5), id: R() * 9 })).filter((q) => rings.every((g) => q.t * h + 4 < g * h || q.t * h > g * h + 0.4));
  return { rings, huts, h, sides, r0, r, left, top, way, turns, rose, two, lean, yaw, gap, h2: h * r_(R, 0.45, 0.68), ph: R() * 9, R };
}
/** Where its light burns, high up; and how far it reaches from its middle. */
export const towerLight = (seed: number, P: Params = {}): V3 | undefined => { const S = towerPlan(seed, P); return S.left ? undefined : [S.lean * S.h * Math.cos(S.yaw), S.h + 1.4, S.lean * S.h * Math.sin(S.yaw)]; };
export const towerFoot = (seed: number, P: Params = {}) => { const S = towerPlan(seed, P); return { r: S.two ? S.gap + S.r0 : S.r0 * 1.8, h: S.h + 3 }; };

const salttower: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, S = towerPlan(seed, P), { h, left, R } = S, lit = left ? 0 : Y.lit;
  shaft(Y, S, [0, 0, 0], h, S.r, S.turns, lit, 0);
  if (S.two) {
    const u = azel(S.yaw + 1.2, 0), c = mul(u, S.gap), k = S.h2 / h; shaft(Y, S, c, S.h2, (t) => S.r(t * 0.9) * lerp(1, k, 0.45), S.turns * k, lit, 5);
    // a bridge of rope and boards from the one to the other, hung a little
    const y = S.h2 * 0.93, a = along([0, y + 0.3, 0], u, S.r(y / h) * 0.98), b = along(add(c, [0, y, 0]), u, -S.r(0.9) * 0.8), side: V3 = [-u[2], 0, u[0]], n = [4, 10, 26][D], at = (t: number, s: number, up: number): V3 => along(add(mix(a, b, t), [0, up - 0.07 * S.gap * 4 * t * (1 - t), 0]), side, s);
    if (left) for (const s of [-0.4, 0.4]) stick(Y, at(0, s, 0.8), add(a, [u[0] * 0.5, -h * 0.16, u[2] * 0.5 + s]), 0.03, 0.02, WOOD[1]); else for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; timber(Y, at(t, -0.45, 0), at(t, 0.45, 0), (S.gap / n) * 0.8, 0.05, ramp(WOOD, h1(i * 3.3)), UP); for (const s of [-0.45, 0.45]) { stick(Y, at(i / n, s, 0.95), at((i + 1) / n, s, 0.95), 0.025, 0.025, WOOD[2], { sides: 3 }); if (D && i % 3 === 0) stick(Y, at(t, s, 0), at(t, s, 0.95), 0.015, 0.015, WOOD[1], { sides: 3 }); } }
  }
  // the crust the water leaves round it: thin, pale, lobed at its edge
  sheet(Y.m, steps(0, TAU, [12, 26, 60][D]), [0, 0.5, 0.8, 1, 1.1], (a, t) => { const q = S.r0 * lerp(0.7, 1.75 + 0.3 * Math.sin(a * 3 + S.ph * 3) + 0.2 * Math.sin(a * 7 + S.ph) + 0.1 * Math.sin(a * 13 + S.ph * 2), t); return [Math.cos(a) * q, t > 1 ? -0.8 : 0.26 * (1 - t * t) + 0.05 + 0.04 * Math.sin(a * 17 + t * 8) * (1 - t), Math.sin(a) * q]; }, () => UP, (p, a, t) => tone(mix(ramp(SALT, 0.95 - 0.5 * t), mix(ROSE[1], GREY[1], 0.4), 0.5 * smooth(0.5, 1, t + 0.15 * Math.sin(a * 5 + S.ph))), mottle(p, 1.4, S.ph)));
  // blocks that have come down, or were never used, half sunk in the crust at its foot
  for (let i = 0, n = [3, 7, 12][D] * (left ? 2 : 1); i < n; i++) { const a = R() * TAU, d = S.r0 * r_(R, 1.35, left ? 3.4 : 2.3), s = r_(R, 0.3, 0.7), u = azel(R() * TAU, r_(R, -0.12, 0.12)), c: V3 = [Math.cos(a) * d, s * 0.2, Math.sin(a) * d]; timber(Y, along(c, u, -s), along(c, u, s), s * 0.95, s * 0.85, ramp(GREY, 0.4 + 0.6 * R())); }
  return built(Y, [0, 0], 2);
};
/** One tower: courses of blocks, a stair of slabs let into it, doors, slits, and its head. */
function shaft(Y: Yard, S: ReturnType<typeof towerPlan>, c: V3, h: number, rad: (t: number) => number, turns: number, lit: number, id: number) {
  const D = Y.detail, { sides, left, way, ph, rose, lean, yaw } = S, off = sides < 10 ? Math.PI / sides : 0, N = sides < 10 ? sides * [1, 2, 3][D] : [10, 18, 30][D];
  /** Out from the middle at an angle and a height: flat sides between corners, or round. */
  const out = (a: number, y: number, more = 0): V3 => { const t = y / h, q = sides < 10 ? Math.cos(Math.PI / sides) / Math.cos(((((a - off) % (TAU / sides)) + TAU / sides) % (TAU / sides)) - Math.PI / sides) : 1, r = rad(t) * q + more; return [c[0] + lean * y * Math.cos(yaw) + Math.cos(a) * r, y, c[2] + lean * y * Math.sin(yaw) + Math.sin(a) * r]; };
  /** Broken off, if it was left: in steps, lower on one side. */
  const ends = (a: number) => (left ? h * (0.97 - 0.13 * smooth(-0.3, 0.9, Math.cos(a - yaw)) - 0.05 * h1(Math.floor((a / TAU) * 14) + id)) : h);
  const row = [h / 9, 0.95, 0.5][D], rows = Math.round(h / row), col = (a: number, y: number, j: number, k: number): V3 => {
    const e = h1(j * 3.7 + k * 7.9 + id), band = smooth(0.35, 0.8, 0.5 + 0.5 * Math.sin(y * 0.55 + ph + 0.5 * Math.sin(y * 0.21 + id))) * (0.25 + 0.75 * rose), own = mix(ramp(SALT, 0.4 + 0.5 * e), ramp(ROSE, 0.3 + 0.6 * e), 0.75 * band), wet = smooth(2.6, 0.1, y + 0.7 * Math.sin(a * 3 + ph));
    return tone(mix(mix(own, GREY[1], (left ? 0.45 : 0.16) * (0.4 + h1(k * 1.9 + j))), GREY[0], 0.55 * wet), mottle([a * 3, y, 0], 1.6, ph));
  };
  const A = (k: number) => off + (k / N) * TAU;
  for (let j = -3; j < rows; j++) for (let k = 0; k < N; k++) {
    const [y0, y1] = [(j / rows) * h, ((j + 1) / rows) * h], [a, b] = [A(k), A(k + 1)], mid = (a + b) / 2, e = ends(mid); if (y0 > e - 0.05) continue;
    const out1 = D ? 0.05 * (h1(j * 1.9 + k * 5.3 + id) - 0.5) : 0, bond = D && sides >= 10 && j % 2 ? 0.5 * (TAU / N) : 0, ps = [out(a + bond, y0, out1), out(b + bond, y0, out1), out(b + bond, Math.min(y1, e), out1 - 0.01), out(a + bond, Math.min(y1, e), out1 - 0.01)], n = norm(sub(mix(ps[0], ps[2], 0.5), [c[0] + lean * y0 * Math.cos(yaw), mix(ps[0], ps[2], 0.5)[1] - 0.03 * h, c[2] + lean * y0 * Math.sin(yaw)])), q = col(mid, (y0 + y1) / 2, j, k);
    const door = !D ? false : slit(mid, (y0 + y1) / 2); quad(Y.m, ps, n, door ? tone(GREY[0], 0.32) : [tone(q, 0.93), tone(q, 0.95), tone(q, 1.03), tone(q, 1.03)], door ? 0.3 : 0.92);
    if (left && D && y1 >= e - 0.05) quad(Y.m, [ps[3], ps[2], out(b + bond, e, -0.8), out(a + bond, e, -0.8)], UP, tone(q, 1.05), 1);
  }
  /** Slits that light the stair's wall, up it as it winds. */
  function slit(a: number, y: number) { const t = y / h; for (let i = 1; i < 6; i++) { const y0 = (h * (i + 0.3)) / 6.4, w = ph + i * 2.1; if (Math.abs(y - y0) < 0.55 && Math.abs(Math.atan2(Math.sin(a - w), Math.cos(a - w))) * rad(t) < 0.3) return true; } return false; }
  if (left) sheet(Y.m, steps(0, TAU, 8), [0, 1], (a, v) => { const q = out(a, h * 0.8, -0.45); return v ? [q[0], h * 0.97, q[2]] : [c[0] + lean * h * Math.cos(yaw), h * 0.8, c[2] + lean * h * Math.sin(yaw)]; }, () => UP, () => GREY[0], { open: () => 0.4 });
  // the stair: slabs let into the wall, one after another round it; a cord to hold on to
  const rise = [0.8, 0.4, 0.27][D], m = Math.round((h * (left ? 0.8 : 0.985)) / rise), a0 = yaw + id, sweep = (i: number) => a0 + way * TAU * turns * ((i / m) ** 0.92); let prev: V3 | undefined;
  for (let i = 0; i < m; i++) {
    if (left && h1(i * 7.1 + id) < 0.16) { prev = undefined; continue; }
    const y = ((i + 1) / m) * h * (left ? 0.8 : 0.985), a = sweep(i), b = sweep(i + 1.12), wide = Math.min(1.05, 0.42 * rad(y / h) + 0.25), p = [out(a, y, -0.05), out(b, y, -0.05), out(b, y, wide), out(a, y, wide)], q = tone(ramp(SALT, 0.35 + 0.5 * h1(i * 3.1 + id)), 0.98), t: V3 = [-Math.sin(a) * way, 0, Math.cos(a) * way], u = azel((a + b) / 2, 0), dn = (v: V3): V3 => add(v, [0, -(D ? 0.26 : 0.6), 0]);
    quad(Y.m, p, UP, tone(q, 1.04), 1); quad(Y.m, [p[3], p[2], dn(p[2]), dn(p[3])], u, tone(q, 0.9), 0.9); quad(Y.m, [p[0], p[3], dn(p[3]), dn(p[0])], mul(t, -1), tone(q, 0.84), 0.8); if (D) quad(Y.m, [p[1], p[2], dn(p[2]), dn(p[1])], t, tone(q, 0.8), 0.6), quad(Y.m, p.map(dn), [0, -1, 0], tone(GREY[0], 0.85), 0.35);
    if (!left && D && i % (D === 2 ? 4 : 5) === 0) { const f = add(mix(p[2], p[3], 0.5), [0, 0, 0]), g = along(add(f, [0, 0.95, 0]), u, -0.03); stick(Y, f, g, 0.028, 0.022, WOOD[1], { sides: 3 }); if (prev) { const s = mix(prev, g, 0.5); s[1] -= 0.09; stick(Y, prev, s, 0.014, 0.014, WOOD[2], { sides: 3 }), stick(Y, s, g, 0.014, 0.014, WOOD[2], { sides: 3 }); } prev = g; }
  }
  // the door at its foot, dark, a slab over it
  const dw = yaw + id - way * 0.9, du = azel(dw, 0), dt: V3 = [-du[2], 0, du[0]], dp = (s: number, y: number, o: number): V3 => { const q = out(dw, Math.max(0, y)); return along(along([q[0], y, q[2]], dt, s), du, o); }; quad(Y.m, [dp(-0.5, -0.1, 0.09), dp(0.5, -0.1, 0.09), dp(0.42, 2, 0.12), dp(-0.42, 2, 0.12)], du, tone(GREY[0], 0.3), 0.3); for (const s of [-1, 1]) timber(Y, dp(s * 0.58, -0.3, 0.1), dp(s * 0.52, 2.05, 0.1), 0.24, 0.28, SALT[1], du); timber(Y, dp(-0.95, 2.18, 0.12), dp(0.95, 2.18, 0.12), 0.34, 0.34, SALT[2]);
  if (left) return;
  // rooms of boards hung on it, each half a turn from the stair, with a ladder up from the slabs below
  if (!id) S.huts.forEach((q) => {
    const y0 = q.t * h, way0 = sweep(m * clamp((y0 + 1) / (h * 0.985))) + Math.PI + 0.35 * q.off, u = azel(way0, 0), sd: V3 = [-u[2], 0, u[0]], foot = out(way0, y0), wall = Math.hypot(foot[0] - c[0] - lean * y0 * Math.cos(yaw), foot[2] - c[2] - lean * y0 * Math.sin(yaw)), mid: V3 = [c[0] + lean * y0 * Math.cos(yaw), 0, c[2] + lean * y0 * Math.sin(yaw)];
    const at = (s: number, o: number, y: number): V3 => add(along(along(mid, u, o), sd, s), [0, y, 0]), a = q.w / 2, i0 = wall * 0.55, o1 = wall + q.d, top = y0 + 2.25, n = [1, 5, 9][D], hue = 0.25 + 0.6 * h1(q.id), board = (k: number) => tone(ramp(WOOD, clamp(hue + 0.35 * (h1(k * 3.7 + q.id) - 0.5))), 0.94 + 0.12 * h1(k * 7.7 + q.id));
    const face = (p: (g: number, y: number) => V3, nn: V3, tall: (g: number) => number, k: number) => { for (let j = 0; j < n; j++) { const g0 = j / n, g1 = (j + 1) / n, e = D ? 0.05 * (h1(j * 1.9 + k) - 0.5) : 0; quad(Y.m, [p(g0, y0 - 0.12 + e), p(g1, y0 - 0.12 + e), p(g1, tall(g1)), p(g0, tall(g0))], nn, board(j + k * 11), 0.9); } };
    face((g, y) => at(lerp(-a, a, g), o1, y), u, () => top, 1); for (const g0 of [-1, 1]) face((g, y) => at(g0 * a, lerp(i0, o1, g), y), mul(sd, g0), (g) => lerp(top + 0.95, top, g), 2 + g0);
    quad(Y.m, [at(-a, i0, y0 - 0.12), at(a, i0, y0 - 0.12), at(a, o1, y0 - 0.12), at(-a, o1, y0 - 0.12)], [0, -1, 0], tone(WOOD[0], 0.8), 0.35);
    // its roof runs out from the wall, boards laid over one another, stones on them
    const rn = [1, 6, 11][D], e0 = 0.32, slope = (o: number) => top + 0.1 + 0.95 * ((o1 - o) / (o1 - i0)), rc = mix(WOOD[0], CLOTH[Math.floor(q.id) % 5], 0.35); for (let j = 0; j < rn; j++) { const s0 = lerp(-a - e0, a + e0, j / rn), s1 = lerp(-a - e0, a + e0, (j + 1) / rn), oe = o1 + e0 + (D ? 0.16 * (h1(j * 5.1 + q.id) - 0.5) : 0), up = norm(add(UP, mul(u, 0.45))), l = D && j % 2 ? 0.05 : 0, tq = 0.86 + 0.3 * h1(j * 2.3 + q.id); quad(Y.m, [at(s0, i0, slope(i0) + l), at(s1, i0, slope(i0) + l), at(s1, oe, slope(oe) + l), at(s0, oe, slope(oe) + l)], up, tone(rc, tq), 1); quad(Y.m, [at(s0, oe, slope(oe) + l), at(s1, oe, slope(oe) + l), at(s1, oe, slope(oe) + l - 0.09), at(s0, oe, slope(oe) + l - 0.09)], u, tone(rc, 0.75 * tq), 0.8); }
    quad(Y.m, [at(-a - e0, i0, slope(i0) - 0.05), at(a + e0, i0, slope(i0) - 0.05), at(a + e0, o1 + e0, slope(o1 + e0) - 0.05), at(-a - e0, o1 + e0, slope(o1 + e0) - 0.05)], [0, -1, 0], tone(WOOD[0], 0.6), 0.35);
    if (D === 2) for (let j = 0; j < 3; j++) { const s = lerp(-a, a, h1(j * 3.3 + q.id)), o = lerp(wall + 0.4, o1, h1(j * 5.9 + q.id)); chunk(Y.m, at(s, o, slope(o) + 0.1), [0.17, 0.1, 0.14], j + q.id, SALT[1], false); }
    // what it hangs on, its window, and the way up into it
    for (const s of [-1, 1]) timber(Y, at(s * a * 0.8, wall * 0.94, y0 - 1.7), at(s * a * 0.8, o1 - 0.15, y0 - 0.2), 0.17, 0.17, WOOD[0], u), timber(Y, at(s * a * 0.8, i0, y0 - 0.2), at(s * a * 0.8, o1 + 0.3, y0 - 0.2), 0.18, 0.18, WOOD[1], UP);
    const lamp = lit > 0.02, win = (f: (g: number, y: number) => V3, nn: V3) => { quad(lamp ? Y.glow : Y.m, [f(-0.36, y0 + 0.95), f(0.36, y0 + 0.95), f(0.36, y0 + 1.7), f(-0.36, y0 + 1.7)], nn, lamp ? hex("#ffc27a") : tone(WOOD[0], 0.4), lamp ? 1 : 0.4); if (D) for (const [g0, h0, g1, h1b] of [[-0.42, 0.9, 0.42, 0.9], [-0.42, 1.75, 0.42, 1.75], [-0.4, 0.9, -0.4, 1.75], [0.4, 0.9, 0.4, 1.75], [0, 0.9, 0, 1.75]]) stick(Y, f(g0, y0 + h0), f(g1, y0 + h1b), 0.04, 0.04, WOOD[2], { sides: 4 }); };
    win((g, y) => at(g + 0.3 * q.off, o1 + 0.03, y), u); win((g, y) => at((a + 0.03) * way, lerp(wall, o1, 0.55) + g, y), mul(sd, way));
    const down = (h * 0.985) / turns / 2, ls = a * 0.45 * way, lo = wall + 0.62, rung = D === 2 ? 0.32 : 0.7; if (D && down < 9) { for (const s of [-0.2, 0.2]) stick(Y, at(ls + s, lo + 0.1, y0 - down + 0.4), at(ls + s, lo, y0), 0.04, 0.035, WOOD[2], { sides: 4 }); for (let y = y0 - down + 0.8; y < y0 - 0.1; y += rung) stick(Y, at(ls - 0.2, lo + 0.05, y), at(ls + 0.2, lo + 0.05, y), 0.026, 0.026, WOOD[1], { sides: 3 }); }
  });
  // a gallery round its head, and on it an open room for the light: a cap like a bell, a flat slab on pillars, or a ring of tall teeth
  const r1 = rad(1), k = Math.max(6, sides < 10 ? sides : 8), y = h, cx: V3 = [c[0] + lean * h * Math.cos(yaw), 0, c[2] + lean * h * Math.sin(yaw)], at = (a: number, r: number, y0: number): V3 => [cx[0] + Math.cos(a) * r, y0, cx[2] + Math.sin(a) * r], ring = (prof: [number, number][], cs: V3[], n = [k, k * 2, k * 3][D]) => { for (let j = 0; j + 1 < prof.length; j++) for (let i = 0; i < n; i++) { const [a, b] = [(i / n) * TAU + off, ((i + 1) / n) * TAU + off], [[p0, h0], [p1, h1a]] = [prof[j], prof[j + 1]], up = p1 < p0 - 0.02 ? (h1a >= h0 ? 0.7 : -0.7) : p1 > p0 + 0.02 ? (h1a > h0 ? -0.6 : 0.8) : 0; quad(Y.m, [at(a, p0, h0), at(b, p0, h0), at(b, p1, h1a), at(a, p1, h1a)], norm([Math.cos((a + b) / 2), up * 1.5, Math.sin((a + b) / 2)]), tone(ramp(cs, 0.35 + 0.55 * h1(i * 3.1 + j * 5.7 + id)), up < 0 ? 0.75 : 1), up < 0 ? 0.5 : 0.95); } };
  /** A walk of slabs round it, with its rail. */
  const walk = (y: number, r1: number) => {
    ring([[r1, y - 0.7], [r1 + 0.95, y - 0.05], [r1 + 1, y + 0.18], [r1 * 0.6, y + 0.2]], SALT); const n = [6, 12, 22][D];
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU; if (D) stick(Y, at(a, r1 + 0.9, y + 0.15), at(a, r1 + 0.92, y + 1.05), 0.05, 0.045, WOOD[1], { sides: 4 }); stick(Y, at(a, r1 + 0.92, y + 1.05), at(b, r1 + 0.92, y + 1.05), 0.04, 0.04, WOOD[2], { sides: 3 }); }
  };
  walk(y, r1); ring([[r1, y + 0.19], [0, y + 0.2]], SALT); if (!id) S.rings.forEach((t) => walk(t * h, rad(t)));
  const kind = id ? 1 : S.top, rr = r1 * 0.92, H = 2.5 + 0.045 * h * (0.6 + 0.8 * h1(ph)), p = Math.max(4, Math.min(8, sides < 10 ? sides : 6));
  for (let i = 0; i < p; i++) { const a = (i / p) * TAU + off, tall = kind === 2 ? H * (0.95 + 0.75 * h1(i * 3.7 + ph)) : H; timber(Y, at(a, rr, y + 0.1), at(a, rr * (kind === 2 ? 0.86 : 0.97), y + tall), 0.34, 0.34, ramp(SALT, 0.4 + 0.5 * h1(i + ph)), azel(a, 0)); }
  if (kind === 0) ring([[rr + 0.55, y + H - 0.05], [rr + 0.5, y + H + 0.22], [rr * 0.95, y + H + 0.9], [rr * 0.62, y + H + 2.1], [0.24, y + H + 3.3], [0.15, y + H + 4.6], [0.01, y + H + 5.8]], ROSE); else if (kind === 1) ring([[0.02, y + H - 0.02], [rr + 0.75, y + H], [rr + 0.8, y + H + 0.3], [rr * 0.6, y + H + 0.42], [rr * 0.5, y + H + 0.8], [0.01, y + H + 0.85]], SALT); else ring([[rr * 1.02, y + H * 0.86], [rr * 1.12, y + H * 0.88], [rr * 1.12, y + H * 0.98], [rr * 0.85, y + H]], SALT);
  // a beam out over the walk, a rope, and what is being hauled up
  if (!id && h1(ph * 11) < 0.7) { const a = ph * 4, u = azel(a, 0), y1 = y + 2, o = r1 + 2.5, L = h * (0.25 + 0.4 * h1(ph * 13)), e = at(a, o, y1 + 0.35); stick(Y, at(a, r1 * 0.9, y1 - 0.1), e, 0.09, 0.07, WOOD[0], { sides: 5 }); stick(Y, at(a, r1 * 0.95, y + 0.4), at(a, r1 + 1.5, y1 + 0.1), 0.06, 0.05, WOOD[1], { sides: 4 }); if (D) { const b = at(a, o - 0.05, y1 + 0.3 - L); stick(Y, along(e, u, -0.05), b, 0.02, 0.02, WOOD[2], { sides: 3 }); timber(Y, add(b, [-0.4, -0.35, 0]), add(b, [0.4, -0.35, 0]), 0.55, 0.5, SALT[1]); for (const s of [-0.25, 0.25]) stick(Y, b, add(b, [s, -0.62, 0.28]), 0.015, 0.015, WOOD[2], { sides: 3 }), stick(Y, b, add(b, [s, -0.62, -0.28]), 0.015, 0.015, WOOD[2], { sides: 3 }); } }
  // the light in it; long cloths from the gallery, that the wind takes
  const g = add(cx, [0, y + 0.95, 0]), on = lit > 0.02, mm = on ? Y.glow : Y.m; sheet(mm, steps(0, TAU, [5, 8, 12][D]), steps(0, 1, [2, 4, 6][D]), (a, v) => add(g, [Math.cos(a) * 0.42 * Math.sin(Math.PI * clamp(0.1 + 0.85 * v)), 1.0 * v, Math.sin(a) * 0.42 * Math.sin(Math.PI * clamp(0.1 + 0.85 * v))]), (a) => [Math.cos(a), 0, Math.sin(a)], (_p, _a, v) => (on ? mix(hex("#ffd38a"), hex("#ff9d4a"), v) : tone(GREY[1], 0.9))); stick(Y, add(g, [0, -0.8, 0]), g, 0.25, 0.4, GREY[0]);
  for (let i = 0; i < 2 + Math.floor(2 * h1(ph * 5)); i++) { const a = ph + i * 2.3 + id, L = h * (0.1 + 0.1 * h1(i * 3 + ph)), w = 0.62, u = azel(a, 0), t: V3 = [-u[2], 0, u[0]], c0 = CLOTH[Math.floor(h1(i * 7 + ph + id) * 5)]; sheet(Y.leaf, steps(-0.5, 0.5, D === 2 ? 4 : 1), steps(0, 1, [2, 6, 14][D]), (s, v) => add(along(at(a, r1 + 1.04 + 0.35 * v * v + 0.12 * Math.sin(v * 9 + i), y + 0.1 - L * v), t, s * w * (1 - 0.25 * v) + 0.35 * v * v), [0, 0, 0]), () => u, (_p, s, v) => tone(v > 0.8 && v < 0.88 ? mix(c0, SALT[2], 0.7) : c0, 0.92 + 0.14 * Math.sin(v * 9 + i + s * 3)), { wind: (_s, v) => 0.8 * v }); }
}

// ------------------------------------------------------------ what is won here

/** Salt raked together into heaps to drain: none as high as the next, some fresh and sharp, some slumped, one begun; rakes left in them; a wet ring about each. */
const saltheaps: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, R = rng(Math.floor(seed) * 1777 + 13), n = Math.round(num(P.n, 3 + Math.floor(R() * 7))), size = num(P.size, r_(R, 0.8, 1.7)), rose = R() ** 2, spots: { c: V3; r: number }[] = [];
  for (let i = 0; i < n; i++) {
    const r = size * r_(R, 0.45, 1.15); let c: V3 = [0, 0, 0]; for (let k = 0; k < 24; k++) { const a = R() * TAU, d = Math.sqrt(R()) * size * (1.2 + 0.95 * Math.sqrt(n)); c = [Math.cos(a) * d, 0, Math.sin(a) * d]; if (spots.every((s) => Math.hypot(s.c[0] - c[0], s.c[2] - c[2]) > (s.r + r) * 1.05)) break; }
    spots.push({ c, r }); const h = r * r_(R, 0.62, 0.95), slump = R(), id = i * 3.7 + Y.ph, lean = r_(R, -0.2, 0.2), begun = R() < 0.15;
    sheet(Y.m, steps(0, TAU, [7, 13, 26][D]), steps(0, 1, [2, 5, 10][D]), (a, v0) => { const v = clamp(v0), q = r * v * (1 + 0.07 * Math.sin(3 * a + id) + 0.05 * Math.sin(7 * a + id * 2)), y = begun ? h * 0.35 * (1 - v ** 3) : h * lerp((1 - v) ** (0.95 + 0.5 * slump), 1 - v * v, 0.35 * slump); return [c[0] + Math.cos(a) * q + lean * y, y - 0.12 * smooth(0.9, 1, v) + 0.03 * r * Math.sin(a * 9 + v * 5) * v, c[2] + Math.sin(a) * q]; }, (a) => [Math.cos(a), 1, Math.sin(a)], (p, a, v) => { const run = h1(Math.round(a * 8) * 1.3 + id); return tone(mix(mix(ramp(SALT, 0.9 - 0.25 * run), ROSE[1], rose * 0.5), GREY[1], 0.6 * smooth(0.75, 1, v + 0.12 * run)), mottle(p, 0.3, id)); });
    if (D) for (let k = 0; k < [0, 4, 11][D]; k++) { const a = h1(k * 2.3 + id) * TAU, d = r * (0.95 + 0.4 * h1(k * 3.9 + id)), s = r * (0.03 + 0.06 * h1(k * 5 + id)); chunk(Y.m, [c[0] + Math.cos(a) * d, s * 0.3, c[2] + Math.sin(a) * d], [s * 1.3, s, s], k + id, SALT[1], true); }
  }
  // a rake or a shovel, stood in the last heap or lying by it
  const s = spots[Math.floor(R() * n)], a = R() * TAU, u = azel(a, 0), f = along(add(s.c, [0, 0.1, 0]), u, s.r * 0.75), t = add(along(f, u, 0.35), [0, 1.75, 0]); stick(Y, f, t, 0.03, 0.025, WOOD[1]); const w: V3 = [-u[2], 0, u[0]]; timber(Y, along(t, w, -0.36), along(t, w, 0.36), 0.07, 0.05, WOOD[0]); if (D) for (let k = 0; k < 7; k++) stick(Y, along(t, w, lerp(-0.33, 0.33, k / 6)), along(add(t, [0, 0.03, 0]), along(w, u, 9), 0.018), 0.012, 0.008, WOOD[0], { sides: 3 });
  return built(Y, [0, 0], 0.5);
};
/** Blocks sawn from the crust, their layers showing, stacked to dry: a wall begun, a row, a corner; the hole they came from beside it, full of sky. */
const saltblocks: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, R = rng(Math.floor(seed) * 2903 + 5), long = Math.round(num(P.long, 3 + R() * 6)), high = Math.round(num(P.high, 1.6 + R() * 3)), rows = R() < 0.45 ? 2 : 1, L = r_(R, 0.55, 0.75), H = 0.34, W = 0.36;
  const one = (c: V3, u: V3, id: number) => { const w: V3 = [-u[2], 0, u[0]], n = D === 2 ? 4 : 1; for (let k = 0; k < n; k++) { const y0 = -H / 2 + (H * k) / n, y1 = y0 + H / n, q = tone(n > 1 ? (k % 2 ? GREY[2] : ramp(SALT, 0.5 + 0.5 * h1(id + k))) : SALT[1], 0.96 + 0.08 * h1(id * 3 + k)), P1 = (a: number, b: number, y: number) => add(along(along(c, u, a * L * 0.48), w, b * W * 0.48), [0, y, 0]); for (const [a, b, m] of [[1, 0, u], [-1, 0, mul(u, -1)], [0, 1, w], [0, -1, mul(w, -1)]] as [number, number, V3][]) quad(Y.m, a ? [P1(a, -1, y0), P1(a, 1, y0), P1(a, 1, y1), P1(a, -1, y1)] : [P1(-1, b, y0), P1(1, b, y0), P1(1, b, y1), P1(-1, b, y1)], m, q, 0.9); if (k === n - 1) quad(Y.m, [P1(-1, -1, y1), P1(1, -1, y1), P1(1, 1, y1), P1(-1, 1, y1)], UP, tone(SALT[2], 0.97 + 0.04 * h1(id)), 1); } };
  for (let r = 0; r < rows; r++) for (let j = 0; j < high; j++) for (let i = 0; i < long; i++) { const gone = j && (h1(i * 3.1 + j * 7 + r * 5 + Y.ph) < 0.14 * j || i > long - 1 - j * h1(Y.ph + r)); if (gone) continue; one([r * 1.6 + 0.05 * (h1(i + j * 3) - 0.5), H * (j + 0.45), (i - long / 2 + 0.5 * (j % 2) + 0.25) * L * 1.02], azel(Math.PI / 2 + 0.09 * (h1(i * 5 + j) - 0.5), 0), i * 7 + j * 31 + r * 3); }
  for (let i = 0; i < 2 + Math.floor(R() * 4); i++) one([-1.1 - 1.3 * R(), H * 0.4, (R() - 0.5) * long * L], azel(R() * TAU, 0), i * 13 + 400);
  // the cut they came from: a rim of white, water in it
  const c: V3 = [-3.3 - R(), 0, r_(R, -0.6, 0.6)], cw = r_(R, 0.8, 1.3), cl = r_(R, 1.1, 2.2), nr = Math.max(4, Math.round((2 * cl) / L)), flat = (x0: number, x1: number, z0: number, z1: number, y: number, col: V3) => quad(Y.m, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], UP, col, 1);
  // (taken out block by block, row after row, some rows farther than others: its edge goes in steps; the last ones sawn stand in it, and one is half out)
  let a0 = -Math.round(cw / W), a1 = Math.round(cw / W); const rowsOf = Array.from({ length: nr }, (_, j) => { a0 += Math.floor(R() * 3) - 1, a1 += Math.floor(R() * 3) - 1; const lo = clamp(a0, -Math.round(cw / W) - 1, -1), hi = clamp(a1, 1, Math.round(cw / W) + 1), z = c[2] + (j - nr / 2) * L; flat(c[0] + lo * W - 0.13, c[0] + hi * W + 0.13, z - 0.13, z + L + 0.13, 0.02, tone(SALT[2], 0.98)); return { lo, hi, z }; });
  rowsOf.forEach(({ lo, hi, z }, j) => { const mid = Math.min(1, j / 1.5, (nr - 1 - j) / 1.5); flat(c[0] + lo * W, c[0] + hi * W, z, z + L, 0.035, mix(hex("#9cc3c1"), hex("#6f9fa8"), 0.7 * mid)); if (R() < 0.55) one([c[0] + (R() < 0.5 ? lo + 0.5 : hi - 0.5) * W, H * r_(R, 0.05, 0.35), z + L / 2], azel(Math.PI / 2 + (R() < 0.25 ? r_(R, -0.3, 0.3) : 0), 0), j * 11 + 900); });
  if (R() < 0.7) { const p: V3 = [c[0] + cw + 0.4, 0, c[2] + cl * 0.7]; stick(Y, p, add(p, [0.15, 1.35, 0.1]), 0.024, 0.02, WOOD[1]); timber(Y, add(p, [0.12, 1.35, -0.03]), add(p, [0.18, 1.35, 0.23]), 0.05, 0.05, WOOD[0]); }
  return built(Y, [0, 0], 0.4);
};
/** The cart it goes home on: two tall wheels, a bed with stakes; blocks or loose salt on it, or empty; its shafts on the ground, or up on a prop. */
const saltcart: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, R = rng(Math.floor(seed) * 4447 + 23), L = r_(R, 1.9, 2.7), W = r_(R, 1.0, 1.3), rw = r_(R, 0.55, 0.78), load = Math.floor(num(P.load, R() * 3)), up = R() < 0.4, paint = CLOTH[Math.floor(R() * 5)], tilt = up ? 0.02 : -0.2, at = (x: number, y: number, z: number): V3 => [x * Math.cos(tilt) - y * Math.sin(tilt), rw + 0.16 + x * Math.sin(tilt) + y * Math.cos(tilt), z], wc = (k: number) => tone(ramp(WOOD, 0.3 + 0.6 * h1(k * 3.1 + Y.ph)), 1);
  for (let i = 0, n = [2, 4, 7][D]; i < n; i++) { const z = lerp(-W / 2, W / 2, (i + 0.5) / n); timber(Y, at(-L / 2, 0, z), at(L / 2, 0, z), (W / n) * 0.95, 0.06, wc(i)); }
  for (const s of [-1, 1]) {
    timber(Y, at(-L / 2, -0.08, s * W * 0.42), at(L / 2 + 1.7, -0.08, s * W * 0.4), 0.09, 0.1, mix(wc(9), paint, 0.5)); for (let i = 0; i < 4; i++) stick(Y, at(lerp(-L / 2 + 0.1, L / 2 - 0.1, i / 3), 0, s * W * 0.5), at(lerp(-L / 2 + 0.05, L / 2 - 0.05, i / 3), 0.55, s * W * 0.56), 0.03, 0.025, wc(i + 20)); timber(Y, at(-L / 2, 0.5, s * W * 0.555), at(L / 2, 0.5, s * W * 0.555), 0.05, 0.08, mix(wc(12), paint, 0.6));
    // the wheel: a rim in pieces, spokes, a hub
    const c: V3 = [0, rw, s * (W / 2 + 0.2)], n = [8, 12, 22][D], P1 = (a: number, r: number, z = 0): V3 => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2] + z]; for (let i = 0; i < n; i++) { const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU], q = wc(i + 30); for (const z of [-0.035, 0.035]) quad(Y.m, [P1(a, rw, z), P1(b, rw, z), P1(b, rw * 0.86, z), P1(a, rw * 0.86, z)], [0, 0, z], q, 0.9); quad(Y.m, [P1(a, rw, -0.035), P1(b, rw, -0.035), P1(b, rw, 0.035), P1(a, rw, 0.035)], [Math.cos(a), Math.sin(a), 0], tone(q, 0.8), 0.9); if (D) quad(Y.m, [P1(a, rw * 0.86, -0.035), P1(b, rw * 0.86, -0.035), P1(b, rw * 0.86, 0.035), P1(a, rw * 0.86, 0.035)], [-Math.cos(a), -Math.sin(a), 0], tone(q, 0.7), 0.7); } for (let i = 0, k = D ? 9 : 5; i < k; i++) stick(Y, P1((i / k) * TAU, 0.05), P1((i / k) * TAU, rw * 0.88), 0.028, 0.022, mix(wc(i + 50), paint, 0.4), { sides: 3 }); stick(Y, [0, rw, c[2] - 0.1], [0, rw, c[2] + 0.1], 0.09, 0.075, WOOD[0], { cut: WOOD[2] });
  }
  stick(Y, [0, rw, -W / 2 - 0.2], [0, rw, W / 2 + 0.2], 0.05, 0.05, WOOD[0]); if (up) for (const s of [-1, 1]) stick(Y, at(L / 2 + 1.1, -0.1, s * W * 0.4), [L / 2 + 1.15, -0.15, s * W * 0.42], 0.03, 0.03, WOOD[1]);
  if (load === 1) sheet(Y.m, steps(0, TAU, [7, 12, 22][D]), steps(0, 1, [2, 4, 8][D]), (a, v) => at(Math.cos(a) * L * 0.47 * v, 0.62 * (1 - clamp(v) ** 1.7) + 0.06 + 0.03 * Math.sin(a * 7), Math.sin(a) * W * 0.48 * v), (a) => [Math.cos(a), 1, Math.sin(a)], (p, a, v) => tone(ramp(SALT, 0.85 - 0.3 * h1(Math.round(a * 7) + Math.round(v * 6) * 3)), mottle(p, 0.3, Y.ph))); else if (load === 2) for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) for (const s of [-0.5, 0.5]) { if (j && h1(i * 3 + s + Y.ph) < 0.3) continue; const c = at((i - 1) * L * 0.29, 0.2 + j * 0.31, s * W * 0.46); timber(Y, add(c, [-L * 0.135, 0, 0]), add(c, [L * 0.135, 0, 0]), W * 0.43, 0.3, ramp(SALT, 0.4 + 0.6 * h1(i + j * 5 + s))); }
  // a cloth thrown over the rail
  if (D && h1(Y.ph * 7) < 0.6) { const x = r_(R, -0.5, 0.3); sheet(Y.leaf, steps(0, 0.7, D === 2 ? 5 : 1), steps(-1, 1, D === 2 ? 8 : 4), (u, v) => add(at(x + u, 0.56 - 0.42 * Math.abs(v) ** 1.3, W * 0.555 + 0.07 * Math.sign(v) * Math.min(1, Math.abs(v) * 4) + 0.02 * Math.sin(u * 14)), [0, 0, 0]), (_u, v) => [0, 0.4, v >= 0 ? 1 : -1], (_p, u, v) => tone(paint, 0.9 + 0.12 * Math.sin(u * 14 + 1) - 0.06 * Math.abs(v)), { wind: (_u, v) => 0.3 * Math.abs(v) }); }
  void dab; void cross;
  return built(Y, [0, 0], 0.2);
};

export const SALT_BUDGET: Record<string, number[]> = { salttower: [1900, 7200, 16500], saltheaps: [340, 1800, 6500], saltblocks: [640, 650, 2100], saltcart: [420, 760, 1400] };
export const SALT_THINGS: Record<string, Model> = { salttower, saltheaps, saltblocks, saltcart };
