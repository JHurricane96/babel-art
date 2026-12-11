// A leaf study, before any tree is built from leaves: single leaves at sizes and angles, then twigs
// carrying clusters of them. If one leaf does not read as a leaf, no crown made of them will.
//
//   npx tsx tools/strata-lab/vista/art/studio/leaves.ts OUT.png [--scale=10]
import { png } from "../../harness/lib.mjs";

const args = process.argv.slice(2),
  outFile = args.find((a) => !a.startsWith("--")) ?? "/tmp/leaves.png",
  scale = Number(args.find((a) => a.startsWith("--scale="))?.split("=")[1] ?? 10);

// A green ramp, darkest to lightest: shadows toward blue-green, lights toward yellow.
const LEAF = ["#1c3328", "#284a30", "#3a6434", "#527e37", "#71993c", "#98b54e", "#c2cf6e"].map(hex);
const BARK = ["#2b211c", "#4a3a2e", "#6b5541", "#8b7352"].map(hex);
const BG = hex("#c4cbbb");

function hex(c: string): [number, number, number] {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

class Canvas {
  col: Int16Array; // ramp index + 1 for leaf (1..7), 100 + index for bark, 0 empty
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.col = new Int16Array(w * h);
  }
  set(x: number, y: number, v: number) {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.col[y * this.w + x] = v;
  }
  get(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.col[y * this.w + x] : 0;
  }
  rgba() {
    const out = new Uint8ClampedArray(this.w * this.h * 4);
    for (let i = 0; i < this.col.length; i++) {
      const v = this.col[i],
        c = v === 0 ? BG : v >= 100 ? BARK[v - 100] : LEAF[v - 1];
      out.set([c[0], c[1], c[2], 255], i * 4);
    }
    return out;
  }
}

/** The light comes from the upper left (screen y down). */
const LIGHT = norm2([-0.7, -0.7]);
function norm2([x, y]: [number, number]): [number, number] {
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
}

/**
 * One leaf: a pointed oval from its stalk at (x0, y0) along angle `a` (radians, screen y down),
 * `len` px long. Pixels are taken where the shape covers the pixel centre. The half toward the light
 * is lit, the other half in shade, split along the midrib; the rim on the shaded side is darker, the
 * rim toward the light catches it. `tone` shifts it all (leaves deeper in the crown are darker).
 * Returns the pixels it set, so a cast shadow can be laid after.
 */
function leaf(cv: Canvas, x0: number, y0: number, a: number, len: number, tone = 0) {
  const d: [number, number] = [Math.cos(a), Math.sin(a)],
    n: [number, number] = [-d[1], d[0]],
    wid = len * 0.48,
    // Which side of the midrib faces the light.
    litSide = Math.sign(n[0] * LIGHT[0] + n[1] * LIGHT[1]) || 1,
    inside = (px: number, py: number) => {
      const rx = px - x0,
        ry = py - y0,
        u = (rx * d[0] + ry * d[1]) / len,
        v = rx * n[0] + ry * n[1];
      if (u < 0 || u > 1) return null;
      // Widest a little past the middle; pointed at the tip, narrowing to the stalk.
      const half = 0.5 * wid * Math.sin(Math.PI * Math.pow(u, 0.85)) ** 0.75;
      return Math.abs(v) <= half ? { u, v, half } : null;
    },
    xs = [x0 - len - 2, x0 + len + 2],
    ys = [y0 - len - 2, y0 + len + 2],
    got: [number, number][] = [];
  for (let y = Math.floor(ys[0]); y <= ys[1]; y++)
    for (let x = Math.floor(xs[0]); x <= xs[1]; x++) {
      const p = inside(x + 0.5, y + 0.5);
      if (!p) continue;
      const lit = Math.sign(p.v) === litSide;
      // Rim: a pixel with a 4-neighbour outside the leaf.
      const rim = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([dx, dy]) => !inside(x + dx + 0.5, y + dy + 0.5));
      let t = lit ? 4 : 3;
      if (rim) t = lit ? (len >= 7 ? 5 : 4) : 2;
      // The midrib: on the leaf's axis, between stalk and tip, a shade under the lit half.
      if (len >= 7 && Math.abs(p.v) < 0.55 && p.u > 0.12 && p.u < 0.8) t = 3;
      cv.set(x, y, Math.max(1, Math.min(7, t + 1 + tone)));
      got.push([x, y]);
    }
  // The stalk: a pixel or two back from the base.
  // (Stepped from the leaf's first pixel, so it joins it: no gap between stalk and blade.)
  for (let s = 0.5; s <= (len >= 9 ? 2 : 1.2); s += 0.5) {
    const x = Math.floor(x0 + 0.5 - d[0] * s),
      y = Math.floor(y0 + 0.5 - d[1] * s);
    if (!cv.get(x, y)) cv.set(x, y, Math.max(1, 2 + tone));
  }
  return got;
}

/** A twig from (x, y) along `a`, `len` px, bark coloured, lit on its upper side. */
function twig(cv: Canvas, x: number, y: number, a: number, len: number) {
  for (let s = 0; s <= len; s++) {
    const px = Math.round(x + Math.cos(a) * s),
      py = Math.round(y + Math.sin(a) * s);
    cv.set(px, py, 102);
  }
}

/** A twig carrying leaves on alternate sides, fanning out and forward, and one at its tip. Leaves
 * nearer the tip are drawn last (on top); each lays a one-pixel shadow on what lies below it. */
function cluster(cv: Canvas, x: number, y: number, a: number, len: number, leafLen: number, seed: number) {
  let r = seed;
  const rnd = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  twig(cv, x, y, a, len);
  const n = Math.max(3, Math.round(len / (leafLen * 0.45)));
  for (let k = 1; k <= n; k++) {
    const s = (k / n) * len,
      bx = x + Math.cos(a) * s,
      by = y + Math.sin(a) * s,
      side = k % 2 ? 1 : -1,
      la = a + side * (0.7 + 0.35 * rnd()) * (k === n ? 0.15 : 1),
      ll = leafLen * (k === n ? 1.1 : 0.8 + 0.3 * rnd()),
      tone = k < n / 2 ? -1 : 0;
    const got = leaf(cv, bx, by, la, ll, tone);
    // Its shadow, down and right, on leaves already there (not on itself, not on empty sky).
    const mine = new Set(got.map(([px, py]) => px * 10000 + py));
    for (const [px, py] of got) {
      const sx = px + 1,
        sy = py + 1,
        v = cv.get(sx, sy);
      if (v > 0 && v < 100 && !mine.has(sx * 10000 + sy)) cv.set(sx, sy, Math.max(1, v - 1));
    }
  }
}

const cv = new Canvas(150, 92);
// Row 1: single leaves, 5, 7, 9 and 11 px long, at eight angles.
const sizes = [5, 7, 9, 11];
sizes.forEach((len, row) => {
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 - Math.PI / 2;
    leaf(cv, 8 + k * 17, 8 + row * 13, a, len);
  }
});
// Row 2: twigs with clusters, three sizes, pointing different ways.
cluster(cv, 6, 80, -0.6, 26, 9, 3);
cluster(cv, 56, 84, -1.2, 22, 7, 7);
cluster(cv, 92, 70, -0.15, 30, 11, 11);
cluster(cv, 130, 86, -2.0, 18, 7, 5);
console.log(png(outFile, cv.w, cv.h, cv.rgba(), scale));
