// How a walk and a run go at any speed: smooth curves drawn through the mean strides of real people (means.ts), so that nothing in them has a corner. Lengths in metres of a body 1.75 m tall, degrees, seconds; `p`: how far a foot is through its own stride, 0 as it lands.
import { ADULT } from "../adult";
import { BODY } from "../stride";
import { BRISK, JOG, type Mean, WALK } from "./means";
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a: number, b: number, k: number) => a + (b - a) * k, soft = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * t * (10 + t * (6 * t - 15)); }, RAD = Math.PI / 180;
/** A value with its speed and its push: x, x', x''. */
export type S3 = [number, number, number];
/** The smoothest way from one state to another in `T`, `t` into it. */
export function way(a: S3, b: S3, T: number, t: number): S3 {
  const h = b[0] - a[0] - a[1] * T - 0.5 * a[2] * T * T, v = (b[1] - a[1] - a[2] * T) * T, c = (b[2] - a[2]) * T * T, k3 = 10 * h - 4 * v + 0.5 * c, k4 = -15 * h + 7 * v - c, k5 = 6 * h - 3 * v + 0.5 * c, u = t / T, u2 = u * u, u3 = u2 * u;
  return [a[0] + a[1] * t + 0.5 * a[2] * t * t + u3 * (k3 + u * (k4 + u * k5)), a[1] + a[2] * t + (u2 * (3 * k3 + u * (4 * k4 + 5 * u * k5))) / T, a[2] + (u * (6 * k3 + u * (12 * k4 + 20 * u * k5))) / (T * T)];
}
/** What brings a value with speed and push to nothing in the time from u = 0 to 1, without a corner. */
export const fades = (u: number, x: number, v: number, a: number) => { if (u >= 1) return 0; const q = (1 - u) ** 3; return q * (x * (1 + 3 * u + 6 * u * u) + v * u * (1 + 3 * u) + 0.5 * a * u * u); };
/** Everything that makes a gait. */
export interface Gait {
  /** Seconds a stride takes, and how much of it a foot stands. */ T: number; duty: number;
  /** How far the toes are up as the heel lands, by when the foot is flat (of a stance), from when the heel rises, how steeply, and how far it is up as the toes leave. */ strike: number; flat: number; rise: number; n: number; off: number;
  /** How much of a stance the body is still behind the foot. */ before: number;
  /** Half as far as the feet stand apart; how high the hips are; their wave up and down (cosine and sine twice in a stride, and four times); how much they go ahead and back, and aside (half of it). */ wide: number; hips: number; bob: number[]; surge: number; sway: number;
  /** What the foot in the air does beside the smoothest way: ahead, up, tilt (`BUMPS` numbers each). */ air: number[];
  /** Waves of trunk and arms (means.ts). */ waves: number[][];
}
const WAVES = ["pelvisyaw", "pelvisroll", "pelvislean", "chestyaw", "chestroll", "chestlean", "Aua", "Ael", "Auo"] as const;
/** What is added to the smoothest way: nothing at both ends, not even a push. */
export const BUMPS = 5;
/** `what`: 0 ahead, 1 up, 2 tilt. */
export const bump = (s: number, c: number[], what: 0 | 1 | 2) => { if (s <= 0 || s >= 1) return 0; const e = s * (1 - s), x = 2 * s - 1, o = what * BUMPS; let y = 0; for (let i = BUMPS - 1; i >= 0; i--) y = y * x + c[o + i]; return 64 * e * e * e * y; };
/** How far the toes are bent up against a foot in the air: as they left the ground, then lightly lifted, and up for the landing. */
export const toesUp = (s: number, left: number, rate: number, strike: number) => (6 + 0.33 * strike) * 64 * (s * (1 - s)) ** 3 + (s < 0.6 ? Math.max(0, fades(s / 0.6, left, rate * 0.6, 0)) : 0) + 0.12 * strike * soft(0.5, 1, s);
/** How a standing foot tilts (toes up), `x` of the way through its stance: down from the heel, and up from the ball. */
export const tilts = (g: Pick<Gait, "strike" | "flat" | "rise" | "n" | "off">, x: number): [number, number] => [x < g.flat ? g.strike * (1 - x / g.flat) ** 3 : 0, x > g.rise ? -g.off * ((x - g.rise) / (1 - g.rise)) ** g.n : 0];
/** Where the ankle of a standing foot is, against where it is while it stands flat (ahead, up): it turns about its heel, then about the joint of the toes, which lie on the ground. */
export function rolled(heel: number, ball: number): [number, number] { const a = heel * RAD, b = ball * RAD, hx = BODY.heel, hy = BODY.ankle, bx = -BODY.ball, by = 0.069; return [hx * (Math.cos(a) - 1) - hy * Math.sin(a) + bx * (Math.cos(b) - 1) - by * Math.sin(b), hx * Math.sin(a) + hy * (Math.cos(a) - 1) + bx * Math.sin(b) + by * (Math.cos(b) - 1)]; }
/** So high at least the ankle is over the ground with a shoe that tilts like that, toes and all. */
export function clears(tilt: number, toes: number): number { const a = tilt * RAD, b = toes * RAD, c = Math.cos(a), s = Math.sin(a), joint = 0.069 * c - BODY.ball * s; return Math.max(BODY.ankle * c + BODY.heel * s, BODY.ankle * c - BODY.ball * s, joint + 0.011 * Math.cos(b), joint + 0.011 * Math.cos(b) - 0.072 * Math.sin(b)); }
/** `a`, but not under `least`, softly. */
export const above = (a: number, least: number, much: number) => { const e = 0.012, m = 0.5 * (a + least + Math.sqrt((a - least) ** 2 + e * e)); return a + (m - a) * much; };
/** A standing foot at `p`: ahead of its place, up from the ground, tilt. */
export const stands = (g: Gait, p: number): [number, number, number] => { const [h, b] = tilts(g, p / g.duty), [x, y] = rolled(h, b); return [x, BODY.ankle + y, h + b]; };
/** The same as states in time, where `rate` strides go by in a second. */
export function standsIn(g: Gait, p: number, rate: number): [S3, S3, S3] { const e = 2e-3, a = stands(g, p - e), b = stands(g, p), c = stands(g, p + e); return [0, 1, 2].map((i) => [b[i], ((c[i] - a[i]) / (2 * e)) * rate, ((c[i] - 2 * b[i] + a[i]) / (e * e)) * rate * rate]) as [S3, S3, S3]; }
const u0 = (o: { T: number }) => o.T > 1.2;
const at50 = (L: number[], p: number) => { const n = L.length, x = (((p % 1) + 1) % 1) * n, i = Math.floor(x), f = x - i, q = (k: number) => L[(i + k + n) % n]; return q(0) + 0.5 * f * (q(1) - q(-1) + f * (2 * q(-1) - 5 * q(0) + 4 * q(1) - q(2) + f * (3 * (q(0) - q(1)) + q(2) - q(-1)))); };
/** `c` so that the bumps come nearest to what is wanted at moments of the way. */
function fitted(s: number[], y: number[]): number[] {
  const N = BUMPS, A = Array.from({ length: N }, () => Array(N + 1).fill(0) as number[]); s.forEach((u, i) => { const e = u * (1 - u), x = 2 * u - 1, r = Array.from({ length: N }, (_, k) => 64 * e * e * e * x ** k); for (let a = 0; a < N; a++) { for (let b = 0; b < N; b++) A[a][b] += r[a] * r[b]; A[a][N] += r[a] * y[i]; } }); for (let a = 0; a < N; a++) A[a][a] += 2e-3;
  for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) if (b !== a) { const f = A[b][a] / A[a][a]; for (let c = a; c <= N; c++) A[b][c] -= f * A[a][c]; } return A.map((r, a) => r[N] / r[a]);
}
/** How the foot of an adult tilts over a stride at a walk (toes up; as measured, 20 moments): these recordings keep the toes down too long. */
const TILT = [20, 9, 1, 0, 0, 0, 0, -1, -4, -10, -19, -33, -50, -58, -46, -28, -12, 2, 13, 20];
/** One speed, from the mean stride nearest to it: `far` and `high` say how much farther and higher the foot swings than there, `arms` how much farther the arms. */
function drawn(m: Mean, v: number, o: Omit<Gait, "air" | "waves">, high: number, arms: number, trunk: number): Gait {
  const g: Gait = { ...o, air: [], waves: WAVES.map((k) => m[k].map((x, i) => (i ? x * (k === "Aua" ? arms : k.startsWith("A") ? 0.5 + 0.5 * arms : trunk) : x))) };
  const rate = 1 / o.T, a = standsIn(g, o.duty, rate), b = standsIn(g, 0, rate), T = (1 - o.duty) * o.T, far = v * o.T, s: number[] = [], res: number[][] = [[], [], []];
  // (a run: thigh and knee as measured on adults say where the ankle is; the recorded joggers set their feet down almost under themselves)
  const [hc, hs] = o.bob, leg = (p: number): [number, number] => { const t = at50(ADULT.run.thigh, p) * RAD, k = t - at50(ADULT.run.knee, p) * RAD; return [BODY.thigh * Math.sin(t) + BODY.shin * Math.sin(k) + far * p, o.hips + hc * Math.cos(4 * Math.PI * p) + hs * Math.sin(4 * Math.PI * p) - BODY.thigh * Math.cos(t) - BODY.shin * Math.cos(k)]; }, RUN = 0.36;
  for (let i = 1; i < 24; i++) {
    const u = i / 24, p = m.duty + u * (1 - m.duty), t = u * T, base = [way(a[0], [b[0][0] + far, b[0][1], b[0][2]], T, t)[0], way(a[1], b[1], T, t)[0], way(a[2], b[2], T, t)[0]], k = far / (m.v * m.T), before = m.Ax[0] - stands(g, 0)[0];
    // (the recorded foot, brought from its own stride's ends to ours)
    const tilt = m === JOG ? m.Ap : TILT, q1 = Math.min(1, m === JOG ? 1 : o.off / 48), ends = (L: number[], x: number, y: number) => { const l0 = q1 * at50(L, m.duty), l1 = q1 * at50(L, 1); return q1 * at50(L, p) + lerp(x - l0, y - l1, u); }, world = m.Ax.map((x, j) => x + (m.v * m.T * j) / m.Ax.length), W = (q: number) => at50(m.Ax, q) + m.v * m.T * q - before; void world;
    if (m === JOG) { const q = RUN + u * (1 - RUN), e = leg(q), e0 = leg(RUN), e1 = leg(1); s.push(u); res[0].push(e[0] + lerp(a[0][0] - e0[0], b[0][0] + far - e1[0], u) - base[0]); res[1].push((e[1] + lerp(a[1][0] - e0[1], b[1][0] - e1[1], u)) * 1 + (high - 1) * 0.25 * 16 * (u * (1 - u)) ** 2 * e[1] * 0.4 - base[1]); res[2].push(ends(tilt, a[2][0], b[2][0]) - base[2]); continue; }
    s.push(u); const w0 = W(m.duty), w1 = W(1); res[0].push(a[0][0] + ((W(p) - w0) / (w1 - w0)) * (b[0][0] + far - a[0][0]) - base[0]); const y0 = at50(m.Ay, m.duty), line = lerp(a[1][0], b[1][0], u), own = lerp(y0, m.Ay[0], u); res[1].push(line + (at50(m.Ay, p) - own) * high - base[1]); res[2].push(ends(tilt, a[2][0], b[2][0]) - base[2]); void k;
  }
  g.air = res.flatMap((y) => fitted(s, y));
  // (the shoe is longer than the foot that was recorded: as it swings by, its tip clears the ground by a finger's breadth)
  for (let n = 0; n < 30; n++) { let least = 9; for (let i = 4; i < 45; i++) { const u = i / 48, t = u * T, y = way(a[1], b[1], T, t)[0] + bump(u, g.air, 1), q = way(a[2], b[2], T, t)[0] + bump(u, g.air, 2), z = (q + toesUp(u, -a[2][0], -a[2][1] * T, g.strike)) * RAD, r = q * RAD; least = Math.min(least, y + BODY.ball * Math.sin(r) - 0.069 * Math.cos(r) + Math.min(0.072 * Math.sin(z), 0) - 0.011 * Math.cos(z)); } if (least > (u0(o) ? 0.006 : 0.01)) break; g.air[BUMPS] += 0.003; }
  return g;
}
/** A row: speed; seconds a stride takes; how much of it a foot stands; how large all of it is against the recorded stride; and then what fit.ts finds, so that the knee does what is measured on adults: how high the hips are, their wave, and how far ahead the foot lands. */
export type Row = [v: number, T: number, duty: number, k: number, hips: number, c2: number, s2: number, c4: number, s4: number, before: number];
export const WALK_ROWS: Row[] = [[0, 1.25, 0.66, 0.12, 0.928, 0, 0, 0, 0, 0.46], [0.5, 1.3, 0.645, 0.5, 0.9323, 0.0008, -0.0018, 0.0009, 0.0005, 0.4529], [0.85, 1.22, 0.625, 0.78, 0.9262, -0.0036, -0.003, 0.0001, 0.0012, 0.4301], [1.2, 1.09, 0.605, 1, 0.9194, -0.0087, -0.0022, -0.0009, 0.0012, 0.5126], [1.66, 0.94, 0.57, 1.14, 0.9111, -0.0134, 0.0098, -0.0025, 0.0028, 0.7671], [2.3, 0.8, 0.505, 1.24, 0.9171, -0.0066, 0.0191, 0.0022, 0.0045, 0.7277]],
  RUN_ROWS: Row[] = [[1.4, 0.8, 0.3983, 0.55, 0.9198, -0.0021, -0.0325, 0, 0, 0.307], [2.2, 0.765, 0.3476, 0.78, 0.9131, -0.0076, -0.0288, 0, 0, 0.296], [3, 0.735, 0.3058, 1, 0.9021, -0.0084, -0.0262, 0, 0, 0.3107], [4, 0.7, 0.2476, 1.16, 0.8897, 0, -0.025, 0, 0, 0.297], [5.2, 0.65, 0.1984, 1.32, 0.8901, 0.0037, -0.0212, 0, 0, 0.2794], [7, 0.57, 0.165, 1.45, 0.885, 0.005, -0.0162, 0, 0, 0.28]];
const walk = ([v, T, duty, k, hips, c2, s2, c4, s4, before]: Row) => drawn(v > 1.4 ? BRISK : WALK, v, { T, duty, strike: 21 * k, flat: 0.36, rise: 0.33, n: 4, off: Math.min(72, 48 * k ** (k > 1 ? 2.2 : 0.8)), before, wide: 0.05, hips, bob: [c2, s2, c4, s4], surge: 0.01 * k, sway: 0.026 * (0.4 + 0.6 * k) }, 0.15 + 0.85 * k, v > 1.4 ? 1.55 : 1.7 * k, k);
const run = ([v, T, duty, k, hips, c2, s2, c4, s4, before]: Row) => drawn(JOG, v, { T, duty, strike: 7, flat: 0.3, rise: 0.02, n: 3, off: 62 * Math.min(1.15, k ** 0.3), before, wide: 0.032, hips, bob: [c2, s2, c4, s4], surge: 0.012, sway: 0.014 }, k, 0.7 + 0.3 * k, 0.8 + 0.2 * k);
let WALKS: [number, Gait][] = [], RUNS: [number, Gait][] = [];
/** The rows into gaits (again, for whoever changes a row: fit.ts). */
export function drawAll() { (WALKS = WALK_ROWS.map((r) => [r[0], walk(r)])), (RUNS = RUN_ROWS.map((r) => [r[0], run(r)])); }
drawAll();
/** Between two gaits. */
export function between(a: Gait, b: Gait, k: number): Gait { if (k <= 0) return a; if (k >= 1) return b; const o: Record<string, unknown> = {}; for (const q of Object.keys(a) as (keyof Gait)[]) { const x = a[q], y = b[q]; o[q] = typeof x === "number" ? lerp(x, y as number, k) : q !== "waves" ? (x as number[]).map((z, i) => lerp(z, (y as number[])[i], k)) : (x as number[][]).map((l, i) => l.map((z, j) => lerp(z, (y as number[][])[i][j], k))); } return o as unknown as Gait; }
function among(L: [number, Gait][], v: number): Gait { let i = 0; while (i < L.length - 2 && v > L[i + 1][0]) i++; return between(L[i][1], L[i + 1][1], clamp((v - L[i][0]) / (L[i + 1][0] - L[i][0]))); }
/** The gait at a speed (m/s); `runs`: 0 walks, 1 runs. */
export const gait = (v: number, runs: number): Gait => (runs <= 0 ? among(WALKS, v) : runs >= 1 ? among(RUNS, v) : between(among(WALKS, v), among(RUNS, v), runs));
/** A wave (means.ts) at a moment of the stride. */
export const wave = (c: number[], p: number) => { let s = c[0]; for (let h = 1; h <= 4; h++) { const a = c[2 * h - 1], b = c[2 * h]; if (a || b) s += a * Math.cos(2 * Math.PI * h * p) + b * Math.sin(2 * Math.PI * h * p); } return s; };
