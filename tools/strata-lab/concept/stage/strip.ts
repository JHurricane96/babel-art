// An animal's act as one picture, in a second: it is drawn from the side every so often on the outline of the ground it goes over, without the
// stage. For seeing whether a movement flows and feet are where they should be, long before a film. Gives the bytes of a .ppm picture.
// `flows` measures the same in numbers.
import type { Shape } from "./beasts";
type P3 = [number, number, number];
export interface Strip {
  /** Its points at a moment (in its own frame), its size, where it is and which way it faces. */
  shape: (t: number) => Shape;
  size: number;
  root: (t: number) => { p: P3; go: P3; up?: P3 };
  times: number[];
  /** Height of the ground at a place of the picture's left-to-right, and what part of the world is shown (left, right, foot, m). */
  ground: (x: number) => number;
  view: [number, number, number];
  /** The picture's size, and rows of it, each its share of the times one above another. */
  w: number;
  h: number;
  rows?: number;
  /** Left to right and up in the picture from a place in the world (x and y). */
  see?: (p: P3) => [number, number, number];
}
export function strip(o: Strip): Uint8Array {
  const rows = o.rows ?? 1, W = o.w, H = o.h * rows, img = new Uint8Array(W * H * 3).fill(236), see = o.see ?? ((p) => [p[0], p[1], p[2]]), [x0, x1, y0] = o.view, k = W / (x1 - x0);
  o.times.forEach((t, n) => {
    const row = n % rows, base = (row + 1) * o.h, s = o.shape(t), { p, go, up = [0, 1, 0] } = o.root(t), depth = new Float32Array(W * o.h).fill(-1e9),
      Z: P3 = [go[1] * up[2] - go[2] * up[1], go[2] * up[0] - go[0] * up[2], go[0] * up[1] - go[1] * up[0]], zl = Math.hypot(...Z), z = Z.map((v) => v / zl), Y = [z[1] * go[2] - z[2] * go[1], z[2] * go[0] - z[0] * go[2], z[0] * go[1] - z[1] * go[0]],
      q: number[][] = [];
    for (let i = 0; i < s.p.length; i += 3) { const v = [s.p[i] * o.size, s.p[i + 1] * o.size, s.p[i + 2] * o.size], w: P3 = [0, 1, 2].map((e) => p[e] + go[e] * v[0] + Y[e] * v[1] + z[e] * v[2]) as P3, a = see(w); q.push([(a[0] - x0) * k, base - (a[1] - y0) * k, a[2]]); }
    for (let i = 0; i < s.i.length; i += 3) {
      const [a, b, c] = [q[s.i[i]], q[s.i[i + 1]], q[s.i[i + 2]]], D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (Math.abs(D) < 1e-6) continue;
      const j = s.i[i] * 3, light = 0.55 + 0.45 * Math.max(0, s.n[j + 1] * 0.8 + 0.3), col = [0, 1, 2].map((e) => Math.min(255, 255 * (s.c[j + e] * light) ** (1 / 2.2)));
      for (let y = Math.max(base - o.h, Math.floor(Math.min(a[1], b[1], c[1]))); y <= Math.min(base - 1, Math.ceil(Math.max(a[1], b[1], c[1]))); y++) for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))); x <= Math.min(W - 1, Math.ceil(Math.max(a[0], b[0], c[0]))); x++) {
        const u = ((x + 0.5 - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y + 0.5 - a[1])) / D, v = ((b[0] - a[0]) * (y + 0.5 - a[1]) - (x + 0.5 - a[0]) * (b[1] - a[1])) / D;
        if (u < -0.02 || v < -0.02 || u + v > 1.02) continue;
        const d = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]), at = (y - base + o.h) * W + x;
        if (d > depth[at]) (depth[at] = d), col.forEach((e, m) => (img[(y * W + x) * 3 + m] = e));
      }
    }
  });
  for (let r = 0; r < rows; r++) for (let x = 0; x < W; x++) { const g = (r + 1) * o.h - (o.ground(x0 + x / k) - y0) * k; for (let y = Math.max(r * o.h, Math.round(g)); y < Math.min((r + 1) * o.h, Math.round(g) + 7); y++) img.set([150, 90, 70], (y * W + x) * 3); }
  const head = new TextEncoder().encode(`P6 ${W} ${H} 255\n`), out = new Uint8Array(head.length + img.length);
  out.set(head), out.set(img, head.length);
  return out;
}
/** How smoothly it goes: the hardest jerk of any point of it (how far a point is, a moment later, from where its last two moments would have had it: m, at `fps`), when and where on it;
 * and the same for its body alone. Over about 0.05 m at 60 a second the eye sees a snap. */
export function flows(o: { shape: (t: number) => Shape; size: number; root: Strip["root"]; from: number; to: number; fps?: number }) {
  const dt = 1 / (o.fps ?? 60), rows: { t: number; most: number; at: number; mean: number }[] = [];
  let a: Float32Array | undefined, b: Float32Array | undefined;
  for (let t = o.from; t <= o.to; t += dt) {
    const s = o.shape(t), { p, go, up = [0, 1, 0] } = o.root(t), n = s.p.length / 3, c = new Float32Array(s.p.length), zx = go[1] * up[2] - go[2] * up[1], zy = go[2] * up[0] - go[0] * up[2], zz = go[0] * up[1] - go[1] * up[0], l = Math.hypot(zx, zy, zz) || 1, Z = [zx / l, zy / l, zz / l], Y = [Z[1] * go[2] - Z[2] * go[1], Z[2] * go[0] - Z[0] * go[2], Z[0] * go[1] - Z[1] * go[0]];
    for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) c[i * 3 + e] = p[e] + o.size * (go[e] * s.p[i * 3] + Y[e] * s.p[i * 3 + 1] + Z[e] * s.p[i * 3 + 2]);
    if (a && b) { let most = 0, at = 0, sum = 0; for (let i = 0; i < n; i++) { const d = Math.hypot(...[0, 1, 2].map((e) => c[i * 3 + e] - 2 * b![i * 3 + e] + a![i * 3 + e])); sum += d; if (d > most) (most = d), (at = i); } rows.push({ t: t - dt, most, at, mean: sum / n }); }
    (a = b), (b = c);
  }
  return rows;
}
