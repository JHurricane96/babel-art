// Where the edge of a floating island runs. Asked by both who make one: the land on its top (up to this line) and the rock beneath it (from this line down, painted-isles.ts).
// Sums only, nothing from elsewhere: it is asked for every point of the land near an island, in the worker and in Node.

export interface Isle {
  /** How far out the edge is at an angle (m); the place there is x = cos(a) rim(a), z = sin(a) rim(a), about the island's middle. */
  rim: (a: number) => number;
  /** How high the edge is there, about 0, its mean (m). */
  high: (a: number) => number;
  /** How far down the rock hangs below 0 (m). */
  deep: number;
  /** Which of the four: 0 a broad slab, 1 a long keel, 2 two masses joined at the top, 3 a tall narrow block. */
  kind: number;
  /** Which way its long side lies (an angle). */
  turn: number;
  /** Its flat sides: which way each looks, and how far out it stands. */
  sides: [number, number][];
  /** Where the edge is bitten in: at which angle, how deep (share), how narrow (more is narrower). */
  bites: [number, number, number][];
}
const TAU = Math.PI * 2, h = (x: number) => (((Math.sin(x * 91.7 + 1.9) * 43758.5453) % 1) + 1) % 1;

/** An island by its seed and its mean breadth (m, 90 to 260; the tall block looks right from 50 to 120). Make it once for each island and keep it. */
export function isle(seed: number, size: number): Isle {
  const s = Math.floor(seed), kind = ((s % 4) + 4) % 4, q = (k: number) => h(s * 3.17 + k * 1.31), n = [9, 9, 10, 6][kind], long = [1.25, 2, 1.75, 1.12][kind], turn = q(1) * TAU,
    // flat sides about an ellipse, none as far from the next as another
    sides = Array.from({ length: n }, (_, i): [number, number] => {
      const a = ((i + 0.55 * (q(10 + i) - 0.5)) / n) * TAU, d = Math.hypot(Math.cos(a) * long, Math.sin(a) / long) * (0.9 + 0.2 * q(30 + i));
      return [a, d];
    }),
    bites: [number, number, number][] = kind === 2 ? [[1.45 + 0.2 * q(50), 0.36, 9], [4.75 + 0.2 * q(51), 0.42, 7]] : kind === 1 ? [[0.9 + 0.7 * q(50), 0.16, 30], [2.1 + 0.6 * q(52), 0.1, 60], [3.8 + 0.7 * q(51), 0.17, 24], [5.2 + 0.6 * q(53), 0.09, 70]] : [[0.4 + 0.9 * q(50), 0.17, 28], [2 + 0.8 * q(52), 0.1, 60], [3.4 + 0.9 * q(51), 0.13, 45], [5.1 + 0.8 * q(53), 0.08, 80]],
    P = [q(60) * TAU, q(61) * TAU, q(62) * TAU, q(63) * TAU, q(64) * TAU];
  const shape = (a: number) => {
    let k = 0;
    for (const [w, d] of sides) { const c = Math.cos(a - w) / d; if (c > 0) k += c ** 24; }
    let r = k ** (-1 / 24);
    for (const [w, d, e] of bites) r *= 1 - d * Math.exp(e * (Math.cos(a - w) - 1));
    return r * (1 + 0.022 * Math.sin(5 * a + P[0]) + 0.016 * Math.sin(9 * a + P[1]) + 0.009 * Math.sin(14 * a + P[2]));
  };
  // its mean breadth is the one asked for (as a disc of the same ground)
  let ground = 0;
  for (let i = 0; i < 96; i++) ground += shape((i / 96) * TAU) ** 2 / 96;
  const k = size / 2 / Math.sqrt(ground);
  for (const o of sides) o[0] += turn;
  for (const o of bites) o[0] += turn;
  return { kind, turn, sides, bites, deep: size * [0.5, 0.62, 0.66, 1.35][kind], rim: (a) => k * shape(a), high: (a) => size * (0.016 * Math.sin(a + P[3]) + 0.008 * Math.sin(3 * a + P[4]) + 0.004 * Math.sin(7 * a + P[0])) };
}

/** An island whose edge is handed over: `rim` and `high` (m) at equal angles from 0 on round, joined by a curve through them; the rest by its seed. */
export function isleOf(seed: number, rim: readonly number[], high: readonly number[]): Isle {
  const round = (v: readonly number[]) => (a: number) => { const n = v.length, x = ((((a / TAU) % 1) + 1) % 1) * n, i = Math.floor(x), t = x - i, [p, q, r, s] = [-1, 0, 1, 2].map((k) => v[(i + k + n) % n]); return q + 0.5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p))); };
  // its mean breadth, and which way it is long
  let ground = 0, xx = 0, zz = 0, xz = 0;
  rim.forEach((r, i) => { const a = (i / rim.length) * TAU, [c, s] = [Math.cos(a), Math.sin(a)]; (ground += r * r / rim.length), (xx += r ** 4 * c * c), (zz += r ** 4 * s * s), (xz += r ** 4 * c * s); });
  const size = 2 * Math.sqrt(ground), I = isle(seed, size);
  return { ...I, turn: 0.5 * Math.atan2(2 * xz, xx - zz), sides: [], bites: [], rim: round(rim), high: round(high.length ? high : [0]) };
}
