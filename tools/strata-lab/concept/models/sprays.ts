// Sprays: what one leaf stroke of a crown is when one stands near it. A crown of 20 m can have some twelve thousand strokes near by, each about half a metre; as plain triangles
// they are shards of glass from 10 m. So each is cut into the leaves of a spray, a hand long, light and dark, by a small picture that is made here once (no file, nothing to load).
//
// A stroke is a triangle: left and right at its foot, and its tip (`Mesh.stroke`, `MeshData.cut`). In the picture `u` runs from its left (0) to its right (1) and `v` from its foot (0)
// to its tip (1), so the triangle fills the cell but for the corners beside its tip. Channel 0: how far inside a leaf (128 is its edge, more is within, a tenth of the stroke's length
// is 127 steps); channel 1: how light (128 is as painted, 0 to 2 times).
import { clamp, rng } from "./mesh";

/** How many sprays the picture holds side by side, and how many points each is wide and high. */
export const SPRAYS = 8,
  SPRAY_SIZE = 64;
/** Half the width of a stroke at its foot, in its own lengths, that the leaves are drawn for (a narrower one has narrower leaves). */
const HALF = 0.4;

interface Leaf { x: number; y: number; dx: number; dy: number; l: number; w: number; tone: number }
const cache = new Map<number, Leaf[]>();
/** The leaves of spray `n`: pairs up a stem, each to its own angle and size, and one at the end; none leaves the triangle. */
function leaves(n: number): Leaf[] {
  const kept = cache.get(n);
  if (kept) return kept;
  const R = rng(n * 977 + 5),
    out: Leaf[] = [],
    put = (y: number, a: number, l: number, w: number, tone: number, x = 0) => {
      const dx = Math.sin(a), dy = Math.cos(a);
      // (its tip stays in the triangle: |x| < HALF (1 - y))
      let k = l;
      for (let i = 0; i < 24 && Math.abs(x + dx * k) > HALF * (1 - (y + dy * k)) * 0.985; i++) k *= 0.93;
      if (k > 0.1) out.push({ x, y, dx, dy, l: k, w: w * Math.min(1, (k / l) ** 0.5), tone });
    };
  const n0 = 4, first = R() < 0.5 ? 1 : -1;
  // behind, darker, those that fill between the others
  for (let i = 0; i < n0; i++) for (const s of [-1, 1]) if (R() < 0.85) put(0.02 + i * 0.19 + 0.09 * R(), s * (0.2 + 0.5 * R()), 0.22 + 0.09 * R(), 0.055 + 0.012 * R(), 0.62 + 0.18 * R());
  // before them, by turns to either side, no two alike
  for (let i = 0; i < n0 * 2; i++) put(0.03 + (i + 0.7 * R()) * 0.083, (i % 2 ? first : -first) * (0.5 + 0.85 * R()), 0.21 + 0.16 * R(), 0.05 + 0.024 * R(), 0.84 + 0.44 * R());
  put(0.58 + 0.06 * R(), 0.3 * (R() - 0.5), 0.34, 0.058, 1.05 + 0.2 * R());
  cache.set(n, out);
  return out;
}
/** Spray `n` at a place in its cell (0 to 1 both ways): how far inside a leaf (its own lengths; under 0 between them), and how light (1: as painted). */
export function sprayAt(n: number, u: number, v: number): [number, number] {
  const x = (u * 2 - 1) * HALF;
  // the stem the leaves are on
  let best = 0.008 + 0.006 * (1 - v) - Math.abs(x) - Math.max(0, v - 0.66),
    light = 0.62;
  for (const f of leaves(n)) {
    const px = x - f.x, py = v - f.y,
      s = (px * f.dx + py * f.dy) / f.l,
      t = px * f.dy - py * f.dx,
      // an oval leaf with a point: widest a little below its middle
      half = s <= 0 || s >= 1 ? 0 : f.w * Math.sin(Math.PI * s ** 0.82) ** 0.75,
      d = s <= 0 ? -Math.hypot(s * f.l, t) : s >= 1 ? -Math.hypot((s - 1) * f.l, t) : half - Math.abs(t);
    if (d > 0) {
      // over what lies behind it; its two halves catch the light otherwise, and it is dark where it begins
      best = Math.max(best, d);
      light = f.tone * (t > 0 ? 1.09 : 0.9) * (0.78 + 0.34 * Math.min(1, s * 1.6)) * (d < 0.007 ? 0.8 : 1);
    } else best = Math.max(best, d);
  }
  return [best, light];
}
interface Level { width: number; height: number; data: Uint8Array<ArrayBuffer> }
/** The picture, and the smaller ones it is drawn by from further off: `SPRAYS` cells side by side, two channels a point, rows from the foot up. Every smaller one is brought to cover
 * as much as the first, or a crown grew thinner (or thicker) as one went away from it. */
export function sprayPicture(size = SPRAY_SIZE): Level[] {
  const out: Level[] = [],
    first = new Float32Array(size * SPRAYS * size * 2);
  for (let n = 0; n < SPRAYS; n++)
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const [d, l] = sprayAt(n, (x + 0.5) / size, (y + 0.5) / size), i = (y * size * SPRAYS + n * size + x) * 2;
        first[i] = clamp(0.5 + d * 5), first[i + 1] = clamp(l / 2);
      }
  // (only what is within the triangle counts)
  const within = (w: number, h: number, i: number) => { const x = i % w, y = Math.floor(i / w), c = w / SPRAYS; return c < 1 || Math.abs((((x % c) + 0.5) / c) * 2 - 1) <= 1 - (y + 0.5) / h; },
    values = (a: Float32Array, w: number, h: number) => { const v: number[] = []; for (let i = 0; i < w * h; i++) if (within(w, h, i)) v.push(a[i * 2]); return v.sort((p, q) => q - p); },
    share = (() => { const v = values(first, size * SPRAYS, size); return v.filter((q) => q >= 0.5).length / v.length; })();
  for (let a = first, w = size * SPRAYS, h = size; ; ) {
    const v = values(a, w, h), edge = v[Math.min(v.length - 1, Math.round(share * v.length))], data = new Uint8Array(w * h * 2);
    for (let i = 0; i < w * h; i++) (data[i * 2] = Math.round(255 * clamp(a[i * 2] - edge + 0.5))), (data[i * 2 + 1] = Math.round(255 * a[i * 2 + 1]));
    out.push({ width: w, height: h, data });
    if (w === 1 && h === 1) return out;
    const W = Math.max(1, w >> 1), H = Math.max(1, h >> 1), b = new Float32Array(W * H * 2), sx = w > 1 ? 2 : 1, sy = h > 1 ? 2 : 1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const e of [0, 1]) { let t = 0; for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) t += a[((y * sy + j) * w + x * sx + i) * 2 + e]; b[(y * W + x) * 2 + e] = t / sx / sy; }
    (a = b), (w = W), (h = H);
  }
}
