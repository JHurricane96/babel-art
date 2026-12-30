// Kites on their strings, over the town on the great floating island. Where one is at a moment, `t` seconds, follows from the time alone (`Kite.pose`), so the page (painted/kites.ts), a film and a still all show the same.
// A kite stands in the wind and drifts a little; then of a sudden it dips to one side and climbs back, or is tugged twice, or goes round once, and stands again: no two gaps alike. Its nose turns to where it goes,
// the string hangs in a curve and follows from below, late, and the tail goes where the kite went a moment ago. Four sorts: six-sided, a diamond with a long tail of bows, two wings on one spine, a train of round ones. (No bird and no face
// among them: a bird on a string looks like a bird.)
// The peg is at the origin, y up; the wind blows toward +z, or as `to` says.
import { UP, add, along, clamp, cross, hex, lerp, mix, mul, norm, smooth, sub, tone, tube, type V3 } from "./mesh";
import { TAU } from "./painted";
import { built, stick, yard } from "./painted-homes";
import { h1 } from "./painted-kit";
import type { MeshData, Model } from "./types";

const RED = hex("#b23a28"), OCHRE = hex("#d6982f"), BLUE = hex("#2f6690"), CREAM = hex("#ece0c4"), DARK = hex("#3a3230"), GREEN = hex("#5d7f4a"), CORD = hex("#cfc4a8"), CANE = hex("#8d6f45"),
  noise = (x: number, k: number) => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return 2 * lerp(h1(i * 7.13 + k * 31.7), h1((i + 1) * 7.13 + k * 31.7), s) - 1; };

interface Frame { p: V3; r: V3; u: V3; n: V3 }
/** Which frame a point hangs on, where in it (m), which way it looks, how far it flutters (m), its colour. */
interface Point { f: number; at: V3; n: V3; flap: number; c: V3; open: number }

export interface Kite {
  points: number;
  index: Uint32Array;
  colors: Float32Array;
  open: Float32Array;
  /** All its points at `t` seconds. `eye`, in the same metres: from some way off the string is drawn as thick as a line can still be seen, and from 300 m not at all. */
  pose(t: number, positions: Float32Array, normals: Float32Array, eye?: V3): void;
  /** Where the kite itself is. */
  at(t: number): V3;
}
export interface KiteLook { detail?: number; /** the string (m) */ long?: number; /** as large as it is (1: 2.6 m tall) */ size?: number; /** where the wind goes: atan2(z, x) */ to?: number; /** where on the peg it is tied (m up) */ tied?: number }

export function kite(seed: number, look: KiteLook = {}): Kite {
  const D = clamp(Math.round(look.detail ?? 2), 0, 2), kind = ((Math.floor(seed) % 4) + 4) % 4, dyed = Math.floor(((seed % 12) + 12) % 12 / 4), S = look.size ?? 1.3, L = look.long ?? 42, to = look.to ?? Math.PI / 2, tied: V3 = [0, look.tied ?? 0, 0], ph = seed * 5.7 + 2.3,
    wind: V3 = [Math.cos(to), 0, Math.sin(to)], EL = (0.86 + 0.2 * (h1(ph) - 0.5)), CELL = 9.5 + 3 * h1(ph + 1),
    // ---- where it stands
    /** An act: how far it has gone aside, and down, at `x` seconds after it began: quick to go, slow to come back. */
    act = (x: number, quick: number, slow: number) => (x <= 0 ? 0 : smooth(0, quick, x) * (x < quick ? 1 : (1 + (x - quick) / slow) * Math.exp(-(x - quick) / slow))),
    where = (t: number): V3 => {
      let az = 0.13 * noise(t / 8.5, 1 + ph) + 0.03 * noise(t / 2.3, 2 + ph), el = EL + 0.06 * noise(t / 7.1, 3 + ph) + 0.012 * noise(t / 1.7, 4 + ph), side = 0, high = 0;
      const now = Math.floor(t / CELL);
      for (let i = now - 2; i <= now; i++) {
        const e = (q: number) => h1(i * 3.91 + q * 17.3 + ph), x = t - (i + 0.62 * e(1)) * CELL, what = e(2), way = e(3) < 0.5 ? -1 : 1;
        if (x <= 0 || what > 0.86) continue; // (sometimes nothing happens for a long while)
        if (what < 0.5) { const q = 1.15 + 0.5 * e(4), m = 0.6 + 0.6 * e(5); az += way * 0.23 * m * act(x, q, 1.5); el -= 0.17 * m * act(x - 0.15, q * 0.95, 1.2); }
        else if (what < 0.72) { el += 0.042 * act(x, 0.42, 0.5) + 0.055 * act(x - 1.05 - 0.4 * e(4), 0.42, 0.9); az += way * 0.06 * act(x, 0.4, 1.2); }
        else { const q = clamp(x / (2.3 + 0.5 * e(4))), a = TAU * (q * q * (3 - 2 * q) * 0.4 + 0.6 * q), R = 0.075 * L * (0.85 + 0.3 * e(5)); (side += way * R * Math.sin(a)), (high += R * (1 - Math.cos(a)) - 0.4 * R * Math.sin(Math.PI * q)); az += way * 0.05 * act(x, 1, 2.2); }
      }
      el = clamp(el, 0.32, 1.25);
      const c = Math.cos(to + az), s = Math.sin(to + az), k = L * Math.cos(el);
      return add(tied, [c * k - s * side - c * Math.sin(el) * high, L * Math.sin(el) + Math.cos(el) * high, s * k + c * side - s * Math.sin(el) * high]);
    },
    frame = (t: number): Frame => {
      const p = where(t), v = mul(sub(where(t + 0.09), where(t - 0.09)), 1 / 0.18), back = norm(sub(p, tied)), n = norm(add(mul(back, 0.62), add(mul(wind, 0.42), mul(UP, 0.1)))),
        // (its nose is up, and turns to where it goes; it trembles all the while)
        lay = (q: V3) => sub(q, mul(n, q[0] * n[0] + q[1] * n[1] + q[2] * n[2])), a = 0.045 * Math.sin(t * 7.3 + ph) + 0.05 * noise(t * 1.3, 9 + ph), u0 = norm(add(lay(UP), mul(lay(v), 0.13))), r0 = norm(cross(u0, n)), u = norm(add(mul(u0, Math.cos(a)), mul(r0, Math.sin(a))));
      return { p, u, r: norm(cross(u, n)), n };
    };

  // ---- what hangs where: the kite itself; the string; the tails
  const NS = [6, 14, 28][D], tails: { from: V3; long: number; n: number; lag: number; f0: number }[] = [], P: Point[] = [], T: number[] = [];
  let frames = 1 + NS + 1;
  const v = (f: number, at: V3, n: V3, c: V3, flap = 0, open = 1) => P.push({ f, at, n, c, flap, open }) - 1,
    // (its corners in the order its own side asks for)
    tri = (a: number, b: number, c: number) => { const [p, q, r] = [P[a], P[b], P[c]], o = cross(sub(q.at, p.at), sub(r.at, p.at)); if (P[a].f === P[b].f && P[b].f === P[c].f && o[0] * p.n[0] + o[1] * p.n[1] + o[2] * p.n[2] < 0) T.push(a, c, b); else T.push(a, b, c); },
    /** A cloth between two edges (`x0`, `x1` at the height y), in strips from one of `ys` to the next, `nx` across, its colour by strip and by place. */
    cloth = (f: number, ys: number[], x0: (y: number) => number, x1: (y: number) => number, nx: number, colour: (x: number, y: number, j: number) => V3, bend: (x: number, y: number) => number, flap: (x: number, y: number) => number) => {
      for (let j = 0; j + 1 < ys.length; j++) {
        const m = (ys[j] + ys[j + 1]) / 2, row = [ys[j], ys[j + 1]].map((y) => Array.from({ length: nx + 1 }, (_, i) => { const x = lerp(x0(y), x1(y), i / nx), e = 0.05, n = norm([-(bend(x + e, y) - bend(x - e, y)) / (2 * e), -(bend(x, y + e) - bend(x, y - e)) / (2 * e), 1]); return v(f, [x * S, y * S, bend(x, y) * S], n, colour(lerp(x0(m), x1(m), (i + 0.5) / nx), m, j), flap(x, y) * S); }));
        for (let i = 0; i < nx; i++) { tri(row[0][i], row[0][i + 1], row[1][i]); tri(row[0][i + 1], row[1][i + 1], row[1][i]); }
      }
    },
    cane = (f: number, a: V3, b: V3, w = 0.016, bow: (q: number) => number = () => 0, n = 1) => { if (!D) return; const d = norm(sub(b, a)), s: V3 = norm(cross(d, [0, 0, 1])); let was: number[] | undefined; for (let i = 0; i <= n; i++) { const q = i / n, p = add(mix(a, b, q), [0, 0, bow(q)]), now = [-1, 1].map((k) => v(f, mul(along(p, s, k * w), S), [0, 0, -1], CANE, 0, 0.9)); if (was) (tri(was[0], was[1], now[1]), tri(was[0], now[1], now[0])); was = now; } },
    /** A tail from a place on the kite: a ribbon `w` wide, or a cord with bows on it. */
    tail = (from: V3, long: number, w: number, c: (q: number) => V3, bows = 0) => {
      const n = Math.max(3, Math.round((long * [0.7, 1.6, 3][D]))), f0 = frames; tails.push({ from: mul(from, S), long: long * S, n, lag: 0.13, f0 }); frames += n + 1;
      let was: number[] | undefined;
      for (let i = 0; i <= n; i++) {
        const q = i / n, W = (bows ? 0.018 : w * (0.55 + 0.45 * smooth(0, 0.15, q)) * (1 - 0.35 * q)) * S, now = [-1, 1].map((k) => v(f0 + i, [k * W, 0, 0], [0, 0, 1], c(q)));
        if (was) (tri(was[0], was[1], now[1]), tri(was[0], now[1], now[0]));
        was = now;
        const every = Math.max(1, Math.round(n / bows)); if (bows && i && i % every === 0) { const b = w * (1.15 - 0.45 * q) * S, cc = c(q); for (const k of [-1, 1]) tri(v(f0 + i, [0, 0, 0.005], [0, 0, 1], tone(cc, 0.8)), v(f0 + i, [k * b, 0.62 * b, 0.1 * b], [0, 0, 1], cc), v(f0 + i, [k * b * 1.05, -0.5 * b, -0.1 * b], [0, 0, 1], tone(cc, 1.06))); }
      }
    };
  // the string, three-sided; its thickness is seen to in `pose`
  { let was: number[] | undefined; for (let i = 0; i <= NS; i++) { const now = [0, 1, 2].map((k) => v(1 + i, [Math.cos(k * TAU / 3), 0, Math.sin(k * TAU / 3)], [Math.cos(k * TAU / 3), 0, Math.sin(k * TAU / 3)], tone(CORD, 0.9), 0, 0.95)); if (was) for (let k = 0; k < 3; k++) { const g = (k + 1) % 3; T.push(was[k], now[k], now[g], was[k], now[g], was[g]); } was = now; } }
  const two = [[RED, OCHRE, CREAM], [BLUE, CREAM, OCHRE], [GREEN, CREAM, RED]][dyed], fine = [1, 2, 4][D];
  if (kind === 0) {
    // six-sided: taller than wide, bent back at both sides, a broad band across it and two narrow ones
    const half = (y: number) => 1.02 * (y > 0.62 ? (1.3 - y) / 0.68 : y < -0.62 ? (1.3 + y) / 0.68 : 1), bend = (x: number, y: number) => 0.17 * x * x - 0.05 * Math.cos(y * 2.4) * Math.cos(x * 1.5);
    cloth(0, [-1.3, -0.96, -0.62, -0.42, -0.3, 0.02, 0.36, 0.48, 0.62, 0.96, 1.3], (y) => -half(y) - 1e-3, (y) => half(y) + 1e-3, 2 * fine, (_, y) => (y > 0.36 && y < 0.48 ? DARK : y > -0.42 && y < -0.3 ? DARK : y > -0.3 && y < 0.36 ? two[2] : y > 0.62 || y < -0.62 ? two[0] : two[1]), bend, (x, y) => 0.035 * smooth(0.5, 1.3, Math.abs(y)) * (y < 0 ? 1.4 : 0.6));
    cane(0, [0, -1.32, -0.06], [0, 1.32, -0.06]), cane(0, [-1.04, 0.62, -0.02], [1.04, 0.62, -0.02], 0.014, (q) => 0.17 * (2.08 * (q - 0.5)) ** 2, 6), cane(0, [-1.04, -0.62, -0.02], [1.04, -0.62, -0.02], 0.014, (q) => 0.17 * (2.08 * (q - 0.5)) ** 2, 6);
    tail([-0.72, -0.8, 0.09], 3.4, 0.075, (q) => mix(two[0], two[1], smooth(0.5, 0.55, q))), tail([0.72, -0.8, 0.09], 2.7, 0.075, (q) => mix(two[0], two[1], smooth(0.5, 0.55, q)));
  } else if (kind === 1) {
    // a diamond of four cloths, light and dark by turns, and a long tail with bows
    const half = (y: number) => 1.08 * (y > 0.45 ? (1.25 - y) / 0.8 : (1.45 + y) / 1.9), bend = (x: number, y: number) => 0.2 * Math.abs(x) - 0.06 * Math.sin(Math.min(1, Math.abs(x) / 0.8) * Math.PI) * smooth(-1.4, 0, y);
    for (const k of [-1, 1]) cloth(0, [-1.45, -1.05, -0.65, -0.1, 0.45, 0.85, 1.25], () => 0, (y) => k * half(y) + k * 1e-3, fine, (_, y) => ((y > 0.45) === (k > 0) ? two[0] : two[1]), bend, (x, y) => 0.04 * smooth(-0.3, -1.4, y) + 0.02 * Math.abs(x));
    cane(0, [0, -1.47, -0.03], [0, 1.27, -0.03]), cane(0, [-1.09, 0.45, 0.17], [1.09, 0.45, 0.17], 0.014, (q) => -0.2 * (1 - Math.abs(2 * q - 1)), 2);
    tail([0, -1.45, 0], 7.6, 0.24, (q) => [two[0], two[1], two[2]][Math.floor(q * 10.99) % 3], 10);
  } else if (kind === 2) {
    // two wings on one spine, the upper far wider, both pointed at their ends (across, from tip to tip; the edges of another colour, a pale leaf in the middle)
    const N = [6, 12, 22][D], qs = D ? [-1, -0.7, -0.24, 0.24, 0.7, 1] : [-1, 0, 1];
    for (const [wide, deep, up, turn] of [[1.62, 0.46, 0.62, 0], [0.98, 0.34, -0.66, 1]]) {
      const xs = Array.from({ length: N + 1 }, (_, i) => wide * Math.sin((i / N - 0.5) * Math.PI)), high = (x: number) => deep * Math.max(0, 1 - (x / wide) ** 2) ** 0.85, bend = (x: number) => 0.09 * x * x, lot = turn ? [two[0], two[1], two[2]] : [two[1], two[0], two[2]];
      for (let j = 0; j + 1 < qs.length; j++) {
        const c = D ? lot[Math.min(j, 4 - j)] : lot[1], rows = [qs[j], qs[j + 1]].map((q) => xs.map((x) => v(0, [x * S, (up + q * high(x) * (q < 0 ? 0.8 : 1) + 0.12 * (x / wide) ** 2) * S, (bend(x) - 0.06 * (1 - q * q)) * S], norm([-0.18 * x, 0.12 * q, 1]), c, 0.03 * S * smooth(0.6, 1, Math.abs(x) / wide))));
        for (let i = 0; i < N; i++) (tri(rows[0][i], rows[0][i + 1], rows[1][i]), tri(rows[0][i + 1], rows[1][i + 1], rows[1][i]));
      }
      cane(0, [-wide, up + 0.12, 0.09 * wide * wide - 0.08], [wide, up + 0.12, 0.09 * wide * wide - 0.08], 0.014, (q) => 0.09 * wide * wide * ((2 * q - 1) ** 2 - 1), 8);
    }
    cane(0, [0, -1.3, -0.09], [0, 1.42, -0.09]);
    tail([-0.94, -0.56, 0.08], 2.3, 0.06, () => two[2]), tail([0.94, -0.56, 0.08], 1.9, 0.06, () => two[2]), tail([0, -1.28, -0.05], 3.1, 0.07, (q) => mix(two[1], two[0], smooth(0.45, 0.5, q)));
  } else {
    // a train of round ones, each on two threads to the next, smaller toward its end, with a feather of bast to either side
    const many = 9, gap = 0.82, n = [8, 12, 20][D], f0 = frames; tails.push({ from: [0, 0, 0], long: many * gap * S, n: many, lag: 0.2, f0 }); frames += many + 1;
    for (let i = 0; i <= many; i++) {
      const r = lerp(0.52, 0.26, i / many) * S, c = mix(mix(two[0], two[1], smooth(0.1, 0.55, i / many)), CREAM, 0.75 * smooth(0.6, 1, i / many)), rim = i % 2 ? two[2] : DARK, ring = (k: number, cc: V3, z: number) => Array.from({ length: n }, (_, j) => v(f0 + i, [Math.cos((j / n) * TAU) * r * k, Math.sin((j / n) * TAU) * r * k, z * r], norm([0.3 * k * Math.cos((j / n) * TAU), 0.3 * k * Math.sin((j / n) * TAU), 1]), cc, 0.01 * k));
      const mid = v(f0 + i, [0, 0, -0.14 * r], [0, 0, 1], tone(c, 1.05)), a = ring(0.8, c, -0.05), b = ring(0.8, rim, -0.05), e = ring(1, rim, 0);
      for (let j = 0; j < n; j++) { const g = (j + 1) % n; tri(mid, a[j], a[g]), tri(b[j], e[j], e[g]), tri(b[j], e[g], b[g]); }
      if (D) for (const k of [-1, 1]) { const w = 0.02 * S, x = r * 1.95; tri(v(f0 + i, [k * r * 0.95, w, 0], [0, 0, 1], CANE), v(f0 + i, [k * r * 0.95, -w, 0], [0, 0, 1], CANE), v(f0 + i, [k * x, 0.02, 0], [0, 0, 1], CANE)); tri(v(f0 + i, [k * r * 1.5, 0, 0], [0, 0, 1], two[2]), v(f0 + i, [k * x, 0.13 * S, 0], [0, 0, 1], two[2], 0.03), v(f0 + i, [k * (x + 0.1 * S), -0.09 * S, 0], [0, 0, 1], two[1], 0.03)); }
      if (i && D) for (const k of [-1, 1]) { const w = 0.006 * S, p = [v(f0 + i - 1, [k * r * 0.5, -0.86 * r, 0], [0, 0, 1], CORD), v(f0 + i - 1, [k * r * 0.5 + w * 2, -0.86 * r, 0], [0, 0, 1], CORD), v(f0 + i, [k * r * 0.5 + w * 2, 0.86 * r, 0], [0, 0, 1], CORD), v(f0 + i, [k * r * 0.5, 0.86 * r, 0], [0, 0, 1], CORD)]; tri(p[0], p[1], p[2]), tri(p[0], p[2], p[3]); }
    }
  }

  const F: Frame[] = Array.from({ length: frames }, () => ({ p: [0, 0, 0], r: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] }) as Frame), thick = new Float32Array(NS + 1);
  return {
    points: P.length, index: Uint32Array.from(T), colors: Float32Array.from(P.flatMap((p) => p.c)), open: Float32Array.from(P.map((p) => p.open)), at: where,
    pose(t, positions, normals, eye) {
      const own = (F[0] = frame(t)), tie = kind === 3 ? own.p : add(own.p, add(mul(own.u, 0.12 * S), mul(own.n, -0.55 * S)));
      // the string: straight where it is taut, hanging in a curve; what is below follows late
      for (let i = 0; i <= NS; i++) {
        const q = i / NS, k = i === NS ? tie : add(tie, mul(sub(where(t - 0.55 * (1 - q)), own.p), 1)), sag = 0.052 * L * (1 + 0.5 * noise(t / 1.9, 12 + ph)), p = add(mix(tied, k, q), [0, -4 * sag * q * (1 - q) * (1 - 0.35 * q), 0]); F[1 + i].p = p; const d = eye ? Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]) : 0; thick[i] = Math.max(0.009, 0.00055 * d) * smooth(300, 170, d);
      }
      for (let i = 0; i <= NS; i++) { const d = norm(sub(F[1 + Math.min(NS, i + 1)].p, F[1 + Math.max(0, i - 1)].p)), r = norm(cross(d, [0.31, 0.1, 0.95])); (F[1 + i].u = d), (F[1 + i].r = r), (F[1 + i].n = cross(r, d)); }
      for (const [k, T1] of tails.entries()) {
        const run = kind === 3, down = norm(add(mul(wind, run ? 0.95 : 0.72), mul(UP, run ? -0.42 : -0.7)));
        for (let i = 0; i <= T1.n; i++) {
          // (it was there a moment ago: so it goes round after the kite, and hangs down the wind the farther along the more)
          const s = (i / T1.n) * T1.long, f = i ? frame(t - s * T1.lag) : own, from = add(f.p, add(add(mul(f.r, T1.from[0]), mul(f.u, T1.from[1])), mul(f.n, T1.from[2]))), w = Math.min(1, s / 1.4), wave = 0.13 * S * w * (1 + 0.1 * s), side = norm(cross(down, UP));
          F[T1.f0 + i].p = add(add(from, mul(down, s * (run ? 0.93 : 0.86))), add(mul(side, wave * Math.sin(t * 5.2 - s * 1.35 + k * 2.1 + ph)), mul(UP, 0.7 * wave * Math.sin(t * 3.9 - s * 1.05 + k * 1.3))));
          if (run) (F[T1.f0 + i].r = f.r), (F[T1.f0 + i].u = f.u), (F[T1.f0 + i].n = f.n);
        }
        if (!run) for (let i = 0; i <= T1.n; i++) { const s = (i / T1.n) * T1.long, d = norm(sub(F[T1.f0 + Math.min(T1.n, i + 1)].p, F[T1.f0 + Math.max(0, i - 1)].p)), a = norm(cross(d, own.n)), b = cross(a, d), w = i ? 0.75 * Math.sin(s * 0.8 - t * 1.6 + k * 2) : 0, r = add(mul(a, Math.cos(w)), mul(b, Math.sin(w))); (F[T1.f0 + i].r = r), (F[T1.f0 + i].u = mul(d, -1)), (F[T1.f0 + i].n = cross(r, mul(d, -1))); }
      }
      for (let i = 0; i < P.length; i++) {
        const p = P[i], f = F[p.f], k = p.f > 0 && p.f <= NS + 1 ? thick[p.f - 1] : 1, x = p.at[0] * k, y = p.at[1] * k, z = p.at[2] * k + (p.flap ? p.flap * (Math.sin(t * 11 + p.at[0] * 3.1 + p.at[1] * 2.3 + ph) + 0.6 * Math.sin(t * 17 - p.at[1] * 4.1)) : 0), n = p.n;
        for (let a = 0; a < 3; a++) { positions[i * 3 + a] = f.p[a] + f.r[a] * x + f.u[a] * y + f.n[a] * z; normals[i * 3 + a] = f.r[a] * n[0] + f.u[a] * n[1] + f.n[a] * n[2]; }
      }
    },
  };
}

/** Where it is tied: a post that leans against the pull, with the reel on it. y 0 the ground; the string leaves it at `POST_HIGH` m. */
export const POST_HIGH = 1.32;
const kitepost: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, to = Number(P.to ?? Math.PI / 2), w: V3 = [Math.cos(to), 0, Math.sin(to)], s: V3 = [-w[2], 0, w[0]], wood = hex("#7a5f42"), foot = mul(w, 0.3), head: V3 = [0, POST_HIGH + 0.1, 0];
  stick(Y, add(foot, [0, -0.3, 0]), head, 0.062, 0.05, wood, { sides: D ? 7 : 4 });
  stick(Y, add(mul(w, -0.75), [0, -0.2, 0]), add(mul(w, -0.03), [0, 0.98, 0]), 0.04, 0.034, tone(wood, 0.86), { sides: D ? 5 : 3 });
  if (D) {
    // the reel, across the post: two rims and the string wound on it
    const hub: V3 = [0, POST_HIGH - 0.2, 0], prof = [[0.05, 0.02], [0.051, 0.14], [0.08, 0.14], [0.081, 0.08], [0.25, 0.088], [0.251, 0.14], [0.28, 0.14], [0.281, 0.018], [0.39, 0.016]];
    tube(Y.m, { p: prof.map(([x]) => along(hub, s, x)), r: prof.map(([, r]) => r), w: prof.map(() => 0) }, [5, 8, 12][D], (j) => (j === 3 || j === 4 ? CORD : tone(wood, 1.12)), { open: 0.9 });
  }
  return built(Y, [0, 0], 0);
};

const model: Model = (seed, P) => {
  const k = kite(seed, { detail: Number(P.detail ?? 2), long: Number(P.long ?? 42), size: Number(P.size ?? 1.3), to: Number(P.to ?? Math.PI / 2), tied: POST_HIGH }), positions = new Float32Array(k.points * 3), normals = new Float32Array(k.points * 3);
  k.pose(Number(P.t ?? 0), positions, normals, P.eye ? (String(P.eye).split(",").map(Number) as V3) : undefined);
  const m: MeshData = { positions, normals, colors: k.colors, open: k.open, indices: k.index, kind: "foliage" };
  return [...[kitepost(seed, P)].flat(), m];
};
export const KITE_BUDGET: Record<string, number[]> = { kite: [420, 1000, 2400], kitepost: [40, 220, 420] };
export const KITES: Record<string, Model> = { kite: model, kitepost };
