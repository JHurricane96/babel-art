// A sled that has stopped on the ice: its load lashed under a cloth, its dogs lying in their harness in the snow, some with their noses
// under their tails, some looking about. Seeds 0 to 5; the sled lies along x, its bow to +x. No faces.
import { Mesh, UP, add, along, clamp, cross, hex, lerp, mix, mul, norm, rng, smooth, sub, tone, type V3 } from "./mesh";
import { skins, type Ring } from "./beast-kit";
import { TAU } from "./painted";
import { breaks, quad, sheet, stick, timber, yard, type Yard } from "./painted-homes";
import { chunk, h1, habitOf, mottle } from "./painted-kit";
import type { Model } from "./types";

export const SLED_BUDGET: Record<string, number[]> = { dogsled: [800, 4500, 11000] };
const SNOW = hex("#e6ebef"),
  ASH = hex("#a58a66"),
  LINE = hex("#6f6253"),
  RED = hex("#cc4a36"),
  OCHRE = hex("#e0aa4a"),
  BLUE = hex("#5c94c8"),
  CREAM = hex("#efe6d2"),
  HIDE = hex("#b58a5c");
/** Back, side and pale parts. */
const COATS: [V3, V3, V3][] = [
  [hex("#474b52"), hex("#868a8f"), hex("#e2ded4")],
  [hex("#8a5a37"), hex("#c08a5a"), hex("#ecdfc8")],
  [hex("#7f7d7a"), hex("#aeaba4"), hex("#e6e2d9")],
  [hex("#c9b896"), hex("#ddd0b6"), hex("#f0e8d8")],
  [hex("#2b2c31"), hex("#5d5f64"), hex("#d0cbc1")],
];

/** One dog, 0.95 m from chest to rump, lying at `at`, turned by `yaw`: `up` it has its head up, else it is curled round. */
function dog(Y: Yard, at: [number, number], yaw: number, up: boolean, id: number, band: V3) {
  const [dark, side, pale] = COATS[Math.floor(h1(id * 3.7) * COATS.length) % COATS.length],
    [c, s] = [Math.cos(yaw), Math.sin(yaw)],
    P = (x: number, y: number, z: number): V3 => [at[0] + x * c + z * s, y, at[1] - x * s + z * c],
    D = (x: number, y: number, z: number): V3 => sub(P(x, y, z), P(0, 0, 0)),
    fine = Y.detail - 1;
  if (fine < 0) {
    // from afar: a back, and a head or none
    chunk(Y.m, P(0, 0.17, 0), up ? [0.36 * Math.abs(c) + 0.2, 0.19, 0.36 * Math.abs(s) + 0.2] : [0.36, 0.19, 0.36], id, mix(side, pale, 0.3), true);
    if (up) chunk(Y.m, P(0.42, 0.42, 0), [0.14, 0.19, 0.14], id + 5, side, true);
    return;
  }
  const R = rng(id * 7 + 3),
    { hull, rod, lock } = skins(Y.m, [], R, fine),
    round = [7, 9][fine],
    coat = (_t: number, u: number, own: V3) => mix(mix(own, dark, 0.95 * smooth(0.1, 0.55, u + 0.14 * Math.sin(_t * 31 + id))), pale, 0.85 * smooth(-0.15, -0.6, u)),
    ears = (H: (x: number, y: number, z: number) => V3) => { for (const f of [1, -1]) rod([H(-0.02, 0.055, 0.045 * f), H(-0.035, 0.1, 0.055 * f), H(-0.035, 0.15, 0.052 * f)], [0.036, 0.026, 0.003], (i) => tone(dark, i ? 1 : 1.25), 0, 4); };
  if (up) {
    const rings: Ring[] = ([[-0.46, 0.17, 0.05, 0.06, 0.07], [-0.38, 0.17, 0.13, 0.13, 0.14], [-0.18, 0.18, 0.165, 0.15, 0.17], [0.05, 0.19, 0.155, 0.14, 0.17], [0.24, 0.21, 0.16, 0.15, 0.18], [0.36, 0.25, 0.125, 0.12, 0.16]] as const).map(([x, y, w, u, d]) => ({ c: P(x, y, 0), u: D(0, 1, 0), s: D(0, 0, 1), w, up: u, down: d, col: side }));
    // the neck comes up out of the chest, thick with fur
    const turn = 0.9 * (h1(id * 5.1) - 0.5),
      lift = 0.05 * h1(id * 2.9),
      neck: Ring[] = ([[0.28, 0.29, 0.14, 0.13, 0.14], [0.37, 0.39 + 0.5 * lift, 0.13, 0.12, 0.13], [0.42, 0.48 + lift, 0.105, 0.095, 0.1]] as const).map(([x, y, w, u, d]) => ({ c: P(x, y, 0), u: D(-0.75, 0.66, 0), s: D(0, 0, 1), w, up: u, down: d, col: side })),
      [ct, st] = [Math.cos(turn), Math.sin(turn)],
      H = (x: number, y: number, z: number): V3 => P(0.45 + x * ct + z * st, 0.53 + lift + y - 0.12 * Math.max(0, x), -x * st + z * ct),
      head: Ring[] = ([[-0.09, 0, 0.05, 0.05, 0.05], [-0.03, 0.01, 0.09, 0.078, 0.08], [0.05, 0, 0.078, 0.06, 0.066], [0.1, -0.015, 0.046, 0.038, 0.042], [0.165, -0.022, 0.036, 0.028, 0.034], [0.188, -0.018, 0.017, 0.015, 0.017]] as const).map(([x, y, w, u, d], i) => ({ c: H(x, y, 0), u: norm(sub(H(0, 1, 0), H(0, 0, 0))), s: norm(sub(H(0, 0, 1), H(0, 0, 0))), w, up: u, down: d, col: i > 4 ? hex("#222223") : i > 2 ? pale : side }));
    hull(rings, round, coat, fine + 1);
    hull(neck, round, (t, u, own) => coat(t, u, own), 1);
    hull(head, round, (t, u, own) => (t > 0.9 ? own : mix(mix(own, dark, 0.9 * smooth(0.05, 0.6, u) * smooth(0.75, 0.5, t)), pale, 0.9 * smooth(0, -0.4, u))), 1);
    ears(H);
    for (const f of [1, -1]) {
      rod([P(0.24, 0.17, 0.1 * f), P(0.33, 0.06, 0.11 * f), P(0.52, 0.04, 0.09 * f), P(0.62, 0.035, 0.09 * f)], [0.06, 0.045, 0.034, 0.038], (i) => (i ? pale : side));
      rod([P(-0.36, 0.17, 0.09 * f), P(-0.2, 0.18, 0.15 * f), P(-0.08, 0.09, 0.18 * f), P(-0.18, 0.045, 0.2 * f), P(0.02, 0.035, 0.2 * f)], [0.09, 0.105, 0.06, 0.036, 0.034], (i) => (i > 2 ? pale : mix(side, dark, 0.3)));
    }
    rod([P(-0.43, 0.2, 0), P(-0.55, 0.16, 0.08), P(-0.52, 0.08, 0.24), P(-0.34, 0.07, 0.33), P(-0.2, 0.06, 0.34)], [0.04, 0.06, 0.07, 0.06, 0.01], (i) => (i > 2 ? pale : dark));
    // its harness, over the shoulders and round behind the legs
    if (fine) for (const [x, k] of [[0.13, 1.06], [0.29, 1.08]]) rod(Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (i / 8) * 1.1 - 0.05 * Math.PI; return P(x, 0.2 + Math.sin(a) * 0.15 * k, Math.cos(a) * 0.16 * k); }), Array(9).fill(0.014), band, 0, 3);
    for (let i = 0; i < 13 * fine; i++) { const t = R(), a = (R() - 0.5) * 2.6; lock(P(lerp(0.2, 0.36, t), lerp(0.28, 0.42, t) + 0.09 * Math.cos(a), 0.12 * Math.sin(a)), D(-0.5, -0.75, 0.55 * Math.sin(a)), 0.13, 0.03, mix(dark, side, R())); }
    return;
  }
  // curled: its spine goes round, its nose comes back to its hocks and the tail lies over it
  const turn = h1(id * 9.1) > 0.5 ? 1 : -1,
    ring = (a: number, q: number, y: number): V3 => P(Math.cos(a) * q, y, turn * Math.sin(a) * q),
    rings: Ring[] = ([[0, 0.22, 0.13, 0.07, 0.06, 0.08], [0.35, 0.21, 0.155, 0.165, 0.13, 0.14], [1, 0.195, 0.165, 0.19, 0.15, 0.15], [1.8, 0.185, 0.165, 0.185, 0.145, 0.15], [2.6, 0.195, 0.17, 0.185, 0.16, 0.16], [3.3, 0.21, 0.165, 0.165, 0.145, 0.15], [3.9, 0.23, 0.15, 0.13, 0.115, 0.13]] as const).map(([a, q, y, w, u, d]) => ({ c: ring(a, q, y), u: [0, 1, 0], s: norm(sub(ring(a, q + 1, y), ring(a, q, y))), w, up: u, down: d, col: side })),
    H = (x: number, y: number, z: number): V3 => { const o = ring(4.35, 0.25, 0.15), t = norm(sub(ring(4.6, 0.23, 0.13), ring(4.1, 0.27, 0.15))), n: V3 = [-t[2], 0, t[0]]; return add(add(o, mul(t, x)), add(mul(n, z), [0, y, 0])); },
    head: Ring[] = ([[-0.1, 0.01, 0.07, 0.07, 0.08], [-0.02, 0.01, 0.088, 0.075, 0.08], [0.07, 0, 0.07, 0.055, 0.06], [0.13, -0.02, 0.044, 0.036, 0.04], [0.21, -0.03, 0.03, 0.024, 0.03]] as const).map(([x, y, w, u, d], i) => ({ c: H(x, y, 0), u: [0, 1, 0], s: norm(sub(H(0, 0, 1), H(0, 0, 0))), w, up: u, down: d, col: i > 2 ? pale : side }));
  // (the snow it has lain in lies on it too)
  const snowy = h1(id * 6.3) < 0.4 ? 0.55 : 0;
  hull(rings, round, (t, u, own) => mix(coat(t, u, own), SNOW, snowy * smooth(0.5, 0.95, u + 0.2 * Math.sin(t * 40))), fine + 1);
  hull(head, round, (t, u, own) => mix(own, dark, 0.85 * smooth(0, 0.6, u) * smooth(0.8, 0.5, t)), 1);
  ears(H);
  rod([ring(-0.1, 0.27, 0.15), ring(-0.45, 0.33, 0.12), ring(-0.95, 0.36, 0.1), ring(-1.5, 0.35, 0.1), ring(-1.95, 0.32, 0.12)], [0.05, 0.07, 0.078, 0.065, 0.012], (i) => (i > 2 ? pale : mix(dark, side, 0.25)));
  for (let i = 0; i < 12 * fine; i++) { const a = 1 + 3 * R(), q = 0.14 + 0.2 * R(); lock(ring(a, q, 0.27 - 0.25 * Math.abs(q - 0.23)), norm(sub(ring(a - 0.6, q + 0.03, 0.02), ring(a, q, 0.13))), 0.12, 0.028, mix(dark, side, R())); }
  if (fine) rod(Array.from({ length: 7 }, (_, i) => { const w = lerp(-1.2, 1.2, i / 6); return ring(2.75, 0.23 + Math.sin(w) * 0.165, 0.165 + Math.cos(w) * 0.168); }), Array(7).fill(0.014), band, 0, 3);
}

type Lay = (x: number, y: number, z: number) => V3;
interface Load { cloth: V3; stripe?: V3; high: number; from: number; to: number; empty?: boolean; /** No snow lies on it: it is on its way. */ clean?: boolean }
/** The sled: two runners that turn up in front, posts, a floor of slats, a bow to push it by behind; `L` long. */
export function sled(Y: Yard, P: Lay, L: number, load: Load, id: number) {
  const d = Y.detail,
    way = (x: number, y: number, z: number): V3 => sub(P(x, y, z), P(0, 0, 0)),
    [h, w] = [0.34, 0.31],
    run = (x: number) => 0.035 + 0.55 * smooth(0.32 * L, 0.62 * L, x) ** 1.6 + 0.05 * smooth(-0.35 * L, -0.5 * L, x);
  for (const f of [1, -1]) {
    const xs = breaks(-0.5 * L, 0.6 * L, [0.6, 0.3, 0.16][d] * (L / 3), [0.32 * L]);
    for (let i = 0; i + 1 < xs.length; i++) timber(Y, P(xs[i], run(xs[i]), w * f), P(xs[i + 1], run(xs[i + 1]), w * f), 0.06, 0.07, tone(ASH, 0.95), way(0, 1, 0));
    timber(Y, P(-0.48 * L, h, w * 0.95 * f), P(0.56 * L, h + 0.13, w * 0.8 * f), 0.05, 0.05, ASH, way(0, 1, 0));
    for (let i = 0; i < (d ? 5 : 3); i++) { const x = lerp(-0.42, 0.3, i / (d ? 4 : 2)) * L; stick(Y, P(x, 0.04, w * f), P(x + 0.03, h, w * 0.94 * f), 0.024, 0.02, ASH); }
    // the bow behind
    stick(Y, P(-0.3 * L, h, w * 0.9 * f), P(-0.47 * L, 0.95, w * 0.75 * f), 0.022, 0.022, ASH), stick(Y, P(-0.47 * L, h, w * 0.92 * f), P(-0.47 * L, 0.95, w * 0.75 * f), 0.022, 0.022, ASH);
  }
  stick(Y, P(-0.47 * L, 0.95, -w * 0.8), P(-0.47 * L, 0.95, w * 0.8), 0.024, 0.024, tone(ASH, 0.85));
  stick(Y, P(0.6 * L, run(0.6 * L), -w), P(0.6 * L, run(0.6 * L), w), 0.03, 0.03, ASH);
  const slats = [3, 7, 11][d];
  for (let i = 0; i < slats; i++) { const x = lerp(-0.47, 0.46, (i + 0.5) / slats) * L; timber(Y, P(x, h + 0.04 + 0.06 * (x / L + 0.4), -w), P(x, h + 0.04 + 0.06 * (x / L + 0.4), w), [0.24, 0.13, 0.12][d] * (L / 3.2), 0.025, tone(ASH, 0.9 + 0.25 * h1(i + id)), way(0, 1, 0)); }
  if (load.empty) return;
  // the load: boxes and sacks one feels through the cloth, lashed down
  const [a, b] = [load.from * L, load.to * L],
    lumps = Array.from({ length: 4 }, (_, i) => 0.72 + 0.42 * h1(id * 3 + i * 5)),
    top = (u: number) => { const q = clamp(u) * 3, i = Math.min(2, Math.floor(q)); return load.high * lerp(lumps[i], lumps[i + 1], smooth(0.3, 0.7, q - i)) * (0.25 + 0.75 * smooth(0, 0.09, u) * smooth(1, 0.88, u)); },
    ropes = Array.from({ length: d ? 5 : 0 }, (_, i) => 0.12 + 0.19 * i),
    pinch = (u: number) => ropes.reduce((s, r) => s + 0.045 * Math.max(0, 1 - Math.abs(u - r) / 0.035), 0),
    over = (u: number, v: number, off = 0): V3 => {
      const t = (v - 0.5) * 2,
        box = Math.abs(t) < 0.55 ? 1 : 1 - ((Math.abs(t) - 0.55) / 0.45) ** 2.2,
        k = 1 - pinch(u) * 0.8;
      return P(lerp(a, b, u), h + 0.06 + (top(u) * box + off) * k, (0.36 * Math.sign(t) * Math.min(1, Math.abs(t) / 0.62) + off * t) * k);
    };
  sheet(Y.m, breaks(0, 1, [0.17, 0.06, 0.025][d], ropes), breaks(0, 1, [0.25, 0.125, 0.07][d]), over, (_u, v) => way(0, 0.6, v - 0.5), (p, u, v) => {
    const n = 1 - Math.abs(v - 0.5) * 2;
    return mix(tone(load.stripe && Math.abs(u - 0.5) < 0.1 ? load.stripe : load.cloth, mottle(p, 0.35, id) * (1 - 0.18 * Math.min(1, pinch(u) * 18))), SNOW, load.clean ? 0 : 0.75 * smooth(0.62, 0.95, n + 0.25 * Math.sin(u * 23 + id)) * (d ? 1 : 0.6));
  });
  for (const u of [0, 1]) quad(Y.m, breaks(0, 1, [0.25, 0.25, 0.1][d]).map((v) => over(u, v)), way(u ? 1 : -1, 0.2, 0), tone(load.cloth, 0.8));
  for (const u of ropes) for (const vs = breaks(0, 1, d === 2 ? 0.1 : 0.2); vs.length > 1; vs.shift()) stick(Y, over(u, vs[0], 0.012), over(u, vs[1], 0.012), 0.013, 0.013, LINE, { sides: 3 });
}
/** Snowshoes, a pair, stuck in the snow by their tails. */
function shoes(Y: Yard, x: number, z: number) {
  if (Y.detail) for (const f of [0, 1]) {
    const c = (a: number): V3 => { const y = Math.cos(a), n = 0.15 * Math.sin(a) * (y < 0 ? 1 + 0.75 * y : 1); return [x + 0.24 * f + n, 0.62 + 0.5 * y + 0.06 * f, z + 0.1 * f + 0.12 * y]; },
      n = [0, 8, 14][Y.detail];
    for (let i = 0; i < n; i++) stick(Y, c((i / n) * TAU), c(((i + 1) / n) * TAU), 0.018, 0.018, ASH, { sides: 3 });
    for (let i = 1; i < 6; i++) { const a = 0.45 + i * 0.38; stick(Y, c(a), c(-a), 0.008, 0.008, HIDE, { sides: 3 }); }
    stick(Y, c(Math.PI), [x + 0.24 * f, -0.2, z + 0.1 * f - 0.16], 0.02, 0.014, ASH, { sides: 3 });
  }
}
/** A flag on a staff: it streams to +z. */
function flag(Y: Yard, x: number, z: number, h: number, long: number, cs: V3[]) {
  stick(Y, [x, -0.3, z], [x, h, z], 0.028, 0.018, ASH);
  sheet(Y.leaf, breaks(0, 1, [0.5, 0.2, 0.09][Y.detail]), [0, 0.5, 1], (u, v) => [x + 0.08 * Math.sin(u * 5 + 1) * u, h - 0.05 - (0.36 - 0.2 * u) * v - 0.16 * u * u, z + u * long], () => [1, 0, 0], (_p, u) => cs[Math.floor(u * 2.99) % cs.length], { wind: (u) => 0.75 * u });
}

const dogsled: Model = (seed, P0) => {
  const Y = yard(seed, P0),
    habit = habitOf(seed),
    d = Y.detail,
    flat = (x0: number, z0: number, yaw: number): Lay => (x, y, z) => [x0 + x * Math.cos(yaw) + z * Math.sin(yaw), y, z0 - x * Math.sin(yaw) + z * Math.cos(yaw)],
    band = [RED, BLUE, OCHRE, RED, OCHRE, BLUE][habit],
    cord = (a: V3, b: V3) => { if (d) stick(Y, a, b, 0.012, 0.012, LINE, { sides: 3 }); },
    /** Dogs along a line that goes from the sled's bow, in pairs, and one before them. */
    team = (from: V3, step: V3, pairs: number, id: number) => {
      let last = from;
      for (let i = 0; i <= pairs; i++) {
        const q = add(add(from, mul(step, i + 0.75)), [0, 0.02 - from[1], 0.12 * Math.sin(i * 2 + id)]);
        cord(last, q), (last = q);
        for (const f of i < pairs ? [1, -1] : [0]) {
          const e = (k: number) => h1(id * 3 + i * 7 + f * 2 + k * 1.7 + Y.ph),
            c: V3 = [q[0] + 0.35 * (e(1) - 0.5), 0, q[2] + f * (0.62 + 0.22 * e(2))];
          dog(Y, [c[0], c[2]], (e(3) - 0.5) * 1.9 + (e(4) < 0.25 ? Math.PI : 0), e(5) < (i === pairs ? 1 : 0.42), Math.floor(id * 31 + i * 7 + f * 3 + seed * 13 + 40), band);
          cord(q, [c[0], 0.2, c[2]]);
        }
      }
    },
    /** Or each on a line of its own, spread out before it. */
    fan = (from: V3, n: number, id: number, wide: number, far: [number, number], mid = 0) => {
      for (let i = 0; i < n; i++) {
        const a = mid + (n > 1 ? i / (n - 1) - 0.5 : 0) * wide,
          e = (k: number) => h1(id * 5 + i * 7 + k * 2.3 + Y.ph),
          q = lerp(...far, e(1)),
          c: V3 = [from[0] + Math.cos(a) * q, 0.05, from[2] + Math.sin(a) * q],
          m: V3 = add(mix(from, c, 0.5), [0, -0.5 * from[1] + 0.03, 0.18 * (e(6) - 0.5)]);
        dog(Y, [c[0], c[2]], e(2) * TAU, e(3) < 0.4, Math.floor(id * 37 + i * 11 + seed * 13 + 40), band);
        cord(from, m), cord(m, [c[0], 0.18, c[2]]);
      }
    },
    bundle = (c: V3, r: V3, id: number, col: V3) => chunk(Y.m, c, r, id, col, d < 2);
  if (habit === 0) {
    sled(Y, flat(-2.7, 0, 0), 3.4, { cloth: RED, stripe: CREAM, high: 0.52, from: -0.36, to: 0.4 }, 3);
    team([-0.65, 0.4, 0], [1.25, 0, 0], 3, 1);
    shoes(Y, -4, 1.1);
  } else if (habit === 1) {
    // on its side against the wind, and a cloth from it to the ground: someone slept here
    const P: Lay = (x, y, z) => [x - 0.6, 0.36 - z * 0.98, -0.9 + y];
    sled(Y, P, 3.2, { cloth: BLUE, high: 0, from: 0, to: 0, empty: true }, 5);
    const roof = (u: number, v: number, o = 0): V3 => [lerp(-1.85, 0.75, u) + 0.12 * (v - 0.5) * (u - 0.5), 0.72 * (1 - v) + 0.02 + o - 0.12 * Math.sin(Math.PI * v) * (0.5 + 0.5 * Math.abs(Math.sin(u * 9.4))), -0.85 + 1.75 * v];
    for (const f of [1, -1]) sheet(Y.m, breaks(0, 1, [0.33, 0.1, 0.05][d]), breaks(0, 1, [0.5, 0.2, 0.1][d]), (u, v) => roof(u, v, f > 0 ? 0 : -0.03), () => [0, f, 0.2 * f], (p, u, v) => mix(tone(Math.abs(u - 0.5) < 0.16 ? CREAM : BLUE, mottle(p, 0.5, 5) * (f > 0 ? 1 : 0.6)), SNOW, f > 0 ? 0.7 * smooth(0.65, 1, v) : 0));
    bundle([1.6, 0.24, -0.3], [0.42, 0.28, 0.32], 3, OCHRE), bundle([2.1, 0.18, 0.35], [0.3, 0.2, 0.26], 8, HIDE), bundle([-2.4, 0.2, 0.2], [0.34, 0.24, 0.3], 5, RED);
    fan([1.1, 0.3, -0.7], 7, 2, 2.5, [1.9, 3.4], 0.62);
    shoes(Y, -2.9, -0.7), flag(Y, -2.05, -0.95, 2.1, 1.0, [OCHRE, BLUE, OCHRE]);
  } else if (habit === 2) {
    // stood on end, so that it is found again; the load by it under its cloth
    const P: Lay = (x, y, z) => [-0.3 - y * 0.985 + (x + 1.75) * 0.16, (x + 1.55) * 0.985 + y * 0.16, z];
    sled(Y, P, 3.4, { cloth: RED, high: 0, from: 0, to: 0, empty: true }, 7);
    sheet(Y.m, breaks(0, 1, [0.25, 0.1, 0.05][d]), breaks(0, 1, [0.25, 0.1, 0.05][d]), (u, v) => { const [a, b] = [(u - 0.5) * 2, (v - 0.5) * 2], k = Math.max(0, (1 - Math.abs(a) ** 2.6) * (1 - Math.abs(b) ** 2.6)); return [1.3 + a * 1.15, 0.85 * k ** 0.6 * (0.85 + 0.2 * Math.sin(a * 5 + 1) + 0.14 * Math.sin(b * 6)) - 0.12, 0.1 + b * 0.75]; }, () => UP, (p, u, v) => mix(tone(OCHRE, mottle(p, 0.4, 7)), SNOW, 0.7 * smooth(0.3, 0.9, Math.sin(u * 9) * Math.sin(v * 7 + 1))));
    for (let i = 0; i < 7; i++) { const a = [0.35, 1.15, 1.9, 2.8, 3.8, 4.7, 5.6][i] + 0.2 * (h1(i + Y.ph) - 0.5), q = [2.6, 1.9, 1.7, 2.2, 2.3, 1.9, 2.3][i]; dog(Y, [0.3 + Math.cos(a) * q, Math.sin(a) * q * 0.9], h1(i * 3 + Y.ph) * TAU, i % 3 === 1, Math.floor(seed * 13 + i * 9 + 11), band); }
    shoes(Y, 0.1, -0.9);
  } else if (habit === 3) {
    // a tent, and the sled drawn up to it
    const at: V3 = [-2.3, 0, -0.5],
      n = 4,
      foot = (i: number, k = 1): V3 => { const a = ((i + 0.5) / n) * TAU + 0.12; return add(at, [Math.cos(a) * 1.55 * k, 0, Math.sin(a) * 1.55 * k]); },
      top = add(at, [0, 2.65, 0]);
    for (let i = 0; i < n; i++) {
      const [a, b] = [foot(i), foot((i + 1) % n)],
        o = norm(sub(mix(a, b, 0.5), at)),
        p = (u: number, v: number): V3 => along(add(mix(mix(a, b, u), mix(top, [mix(a, b, u)[0], 2.65, mix(a, b, u)[2]], 0.05), v), [0, -0.05 * (1 - v), 0]), o, -0.13 * Math.sin(Math.PI * u) * Math.sin(Math.PI * clamp(v * 1.1)) ** 0.8);
      sheet(Y.m, breaks(0, 1, [0.5, 0.2, 0.1][d]), breaks(0, 1, [0.5, 0.17, 0.08][d], [0.03, 0.13, 0.71, 0.74]), p, () => o, (q, u, v) => mix(tone(v > 0.72 ? CREAM : HIDE, mottle(q, 0.6, i) * (1 - 0.1 * smooth(0.4, 0, Math.min(u, 1 - u)))), SNOW, 0.9 * smooth(0.14, 0.02, v + 0.03 * Math.sin(u * 13 + i))));
      stick(Y, foot(i, 1.02), add(top, mul(sub(top, foot(i, 0.9)), 0.13)), 0.03, 0.022, ASH);
      if (d) stick(Y, mix(foot(i), top, 0.62), along(foot(i, 1), norm(sub(foot(i), at)), 1.1), 0.01, 0.01, LINE, { sides: 3 });
      // the snow heaped on its skirts holds it down
      if (d) for (let j = 0; j < 4; j++) bundle(along(mix(a, b, (j + 0.5) / 4), o, 0.1), [0.3, 0.12, 0.22], i * 5 + j, SNOW);
      // its way in: a round sleeve, tied shut
      if (!i && d) sheet(Y.m, breaks(0, TAU, TAU / (d === 2 ? 14 : 8)), breaks(0, 1, 0.34), (u, v) => { const c = along(add(mix(a, b, 0.5), [0, 0.5, 0]), o, -0.12 + 0.55 * v - 0.1 * v * v), sd = norm(cross(o, UP)), q = 0.42 * (1 - 0.75 * smooth(0.55, 1, v)); return add(add(c, mul(sd, Math.cos(u) * q)), [0, Math.sin(u) * q - 0.12 * v, 0]); }, (u) => add(mul(norm(cross(o, UP)), Math.cos(u)), [0, Math.sin(u), 0]), (_q, _u, v) => tone(OCHRE, 0.95 - 0.3 * v));
    }
    sled(Y, flat(1.6, 0.9, 0.25), 3.1, { cloth: BLUE, high: 0.42, from: -0.36, to: 0.36 }, 9);
    fan([3.4, 0.45, 0.45], 6, 3, 2.7, [1.3, 2.4], 0.1);
    shoes(Y, -0.5, -1.6);
  } else if (habit === 4) {
    // two, one drawn up by the other
    sled(Y, flat(-2.6, -1.15, 0.05), 3.3, { cloth: OCHRE, stripe: RED, high: 0.55, from: -0.36, to: 0.4 }, 11), sled(Y, flat(-1.9, 1.5, -0.12), 3, { cloth: BLUE, high: 0.4, from: -0.36, to: 0.36 }, 13);
    team([-0.6, 0.4, -1.25], [1.15, 0, -0.06], 2, 4), team([-0.1, 0.4, 1.75], [1.15, 0, 0.16], 1, 7);
    flag(Y, -4.45, 0.3, 2.9, 1.2, [RED, RED, RED]);
  } else {
    // one that sails when the wind is behind it
    const P = flat(-1.7, 0, 0),
      foot = P(0.55, 0.3, 0),
      mast = P(0.62, 3.1, 0);
    sled(Y, P, 3.8, { cloth: HIDE, high: 0.4, from: -0.36, to: 0.3 }, 15);
    stick(Y, foot, mast, 0.045, 0.03, ASH), stick(Y, P(0.66, 2.95, -1.05), P(0.66, 2.88, 1.05), 0.032, 0.032, ASH), stick(Y, P(0.66, 1.02, -1), P(0.66, 0.98, 1), 0.028, 0.028, ASH);
    for (const f of [1, -1]) sheet(Y.m, breaks(-1, 1, [0.5, 0.25, 0.1][d]), breaks(0, 1, [0.5, 0.25, 0.1][d]), (u, v) => P(0.7 + 0.34 * (1 - u * u) * Math.sin(Math.PI * clamp(v * 0.94 + 0.06)) + 0.012 * f, lerp(2.9, 1.02, v) - 0.05 * u, u * lerp(1, 0.94, v)), () => [f, 0, 0], (p, _u, v) => tone(Math.abs(v - 0.5) < 0.17 ? RED : CREAM, mottle(p, 0.5, 3) * (f > 0 ? 1 : 0.94)), { open: () => 0.95 });
    for (const f of [1, -1]) cord(mix(foot, mast, 0.96), P(-1.5, 0.36, 0.3 * f)), cord(P(0.66, 1, f), P(-1.2, 0.4, 0.3 * f));
    team([0.55, 0.45, 0], [1.2, 0, 0.05], 2, 9);
  }
  const k = P0.h === undefined ? 0.96 + 0.1 * h1(seed * 2.3) : Number(P0.h) / [1.1, 2.1, 3.3, 3, 2.9, 3.1][habit];
  return [Y.m, Y.leaf].filter((m: Mesh) => m.tris > 0).map((m) => {
    const o = m.done();
    // small things on a white plain have its light all round them: turned a little up, they do not go dark on the side away from the sun
    // (by less than a whole, so that none is turned over: see Mesh.done)
    const n = o.normals!;
    for (let i = 0; i < n.length; i += 3) n.set(norm([n[i], n[i + 1] + 0.9, n[i + 2]]), i);
    o.open?.forEach((x, i) => (o.open![i] = 0.45 + 0.55 * x));
    for (let i = 0; i < o.positions.length; i++) o.positions[i] *= k;
    return o;
  });
};
export const SLEDS: Record<string, Model> = { dogsled };
