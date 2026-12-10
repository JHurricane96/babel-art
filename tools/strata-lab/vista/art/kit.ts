// The art kit: a sprite made as a small 3D form and drawn as pixel art.
//
// A recipe builds a form out of simple pieces (blobs, tubes, flat-faced blocks, discs), each of a
// material. The kit draws it the way a pixel artist would light it: every pixel gets the surface
// it shows (its depth and the way it faces), pieces can be lit together as one volume (a crown as a
// whole, not clump by clump), and the light is cut into a material's six shades. Marks (leaves,
// bark, grain) are then laid on at a fixed size in pixels, so detail stays crisp whatever the size,
// and lone pixels are cleaned up.
//
// Coordinates are pixels at the size being drawn: x to the right, y up from the foot (the point the
// sprite stands on), z toward the viewer. The engine asks for a drawing at a height in pixels; a
// recipe scales its form to that height and leaves marks alone.
import { M } from "../../../../engine/strata/world";
import { type Img, isIndexMode, useRamps } from "../draw";

export type V3 = [number, number, number];
export const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The light: where it comes from (toward it, in the sprite's space), and how much is ambient and
 * how much direct. Sprites are drawn lit from the upper left; the engine mirrors them when the
 * sun is on the other side. */
export interface Light {
  dir: V3;
  ambient: number;
  direct: number;
}
export const LIGHT: Light = { dir: norm([-0.6, 0.65, 0.45]), ambient: 0.32, direct: 0.78 };

/** Pieces lit together as one volume: an envelope (centre and radii) whose shape gives the light,
 * how much each piece's own shape shows through (0: none, 1: only its own), and how much darker the
 * inside gets (where a piece lies deep under the envelope's surface). */
export interface Group {
  c: V3;
  r: V3;
  own: number;
  inside: number;
}
export interface PieceOpts {
  /** Lit with this group (form.group). */
  group?: number;
  /** A ragged outline: how far the edge wanders (a share of the radius), and its seed. */
  ragged?: number;
  seed?: number;
}

/** A seeded hash in [0, 1) of integers. */
export function hash(x: number, y: number, s: number) {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(s | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
/** A small seeded random number generator. */
export function rng(seed: number) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A mark: changes shades over pixels of its material, after the light (see marks.ts). */
export type Mark = (f: Form, shade: Uint8Array, light: Light, seed: number) => void;

export class Form {
  readonly w: number;
  readonly h: number;
  /** The foot: its column, and the row just below the lowest. */
  readonly ox: number;
  readonly oy: number;
  readonly z: Float32Array;
  readonly n: Float32Array;
  readonly mat: Uint8Array;
  readonly grp: Int16Array;
  readonly piece: Int32Array;
  readonly groups: Group[] = [];
  private pieces = 0;

  /** A form for a sprite up to `w` x `h` pixels, standing at column `ox`, row `oy` (the row below
   * its lowest pixel). */
  constructor(w: number, h: number, ox = Math.floor(w / 2), oy = h - 2) {
    this.w = w;
    this.h = h;
    this.ox = ox;
    this.oy = oy;
    this.z = new Float32Array(w * h).fill(-Infinity);
    this.n = new Float32Array(w * h * 3);
    this.mat = new Uint8Array(w * h);
    this.grp = new Int16Array(w * h).fill(-1);
    this.piece = new Int32Array(w * h).fill(-1);
  }
  /** A form big enough for something H px tall and up to `wide` times as wide. */
  static forHeight(H: number, wide = 1.2) {
    const w = Math.ceil(H * wide) + 8,
      h = Math.ceil(H * 1.1) + 8;
    return new Form(w, h, Math.floor(w / 2), h - 3);
  }
  /** The pixel (column, row) whose centre is at (x, y), or -1 outside. */
  at(x: number, y: number) {
    const c = this.ox + Math.floor(x),
      r = this.oy - 1 - Math.floor(y);
    return c < 0 || r < 0 || c >= this.w || r >= this.h ? -1 : r * this.w + c;
  }
  /** The centre (x, y) of pixel i. */
  xy(i: number): [number, number] {
    return [(i % this.w) - this.ox + 0.5, this.oy - 1 - Math.floor(i / this.w) + 0.5];
  }
  group(c: V3, r: V3, own = 0.35, inside = 0.5) {
    this.groups.push({ c, r, own, inside });
    return this.groups.length - 1;
  }
  private put(i: number, z: number, nx: number, ny: number, nz: number, m: number, g: number, p: number) {
    if (z <= this.z[i]) return;
    this.z[i] = z;
    this.n[i * 3] = nx;
    this.n[i * 3 + 1] = ny;
    this.n[i * 3 + 2] = nz;
    this.mat[i] = m;
    this.grp[i] = g;
    this.piece[i] = p;
  }
  private box(x0: number, x1: number, y0: number, y1: number, f: (x: number, y: number, i: number) => void) {
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++)
      for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
        const i = this.at(x + 0.5, y + 0.5);
        if (i >= 0) f(x + 0.5, y + 0.5, i);
      }
  }
  /** An ellipsoid (radii r), its edge ragged if asked. */
  blob(c: V3, r: V3, m: number, o: PieceOpts = {}) {
    const p = this.pieces++,
      rag = o.ragged ?? 0,
      ph = [0, 1, 2].map((k) => hash(p, k, o.seed ?? 7) * 6.283),
      edge = (a: number) => 1 + rag * (0.5 * Math.sin(3 * a + ph[0]) + 0.3 * Math.sin(5 * a + ph[1]) + 0.2 * Math.sin(9 * a + ph[2]));
    this.box(c[0] - r[0] * (1 + rag), c[0] + r[0] * (1 + rag), c[1] - r[1] * (1 + rag), c[1] + r[1] * (1 + rag), (x, y, i) => {
      const dx = (x - c[0]) / r[0],
        dy = (y - c[1]) / r[1],
        k = edge(Math.atan2(dy, dx)),
        q = 1 - (dx * dx + dy * dy) / (k * k);
      if (q < 0) return;
      const dz = Math.sqrt(q),
        [nx, ny, nz] = norm([dx / r[0], dy / r[1], dz / r[2]]);
      this.put(i, c[2] + r[2] * dz, nx, ny, nz, m, o.group ?? -1, p);
    });
    return p;
  }
  /** A tube from a to b, radius ra at a and rb at b. */
  tube(a: V3, b: V3, ra: number, rb: number, m: number, o: PieceOpts = {}) {
    const p = this.pieces++,
      ex = b[0] - a[0],
      ey = b[1] - a[1],
      L2 = ex * ex + ey * ey || 1e-6,
      R = Math.max(ra, rb);
    this.box(Math.min(a[0], b[0]) - R, Math.max(a[0], b[0]) + R, Math.min(a[1], b[1]) - R, Math.max(a[1], b[1]) + R, (x, y, i) => {
      const t = Math.min(1, Math.max(0, ((x - a[0]) * ex + (y - a[1]) * ey) / L2)),
        cx = a[0] + ex * t,
        cy = a[1] + ey * t,
        r = Math.max(0.5, ra + (rb - ra) * t),
        dx = x - cx,
        dy = y - cy,
        d2 = dx * dx + dy * dy;
      if (d2 > r * r) return;
      const hz = Math.sqrt(r * r - d2);
      this.put(i, a[2] + (b[2] - a[2]) * t + hz, dx / r, dy / r, hz / r, m, o.group ?? -1, p);
    });
    return p;
  }
  /** A flat disc of radius r at c, facing `facing` (a flower head, a pad). */
  disc(c: V3, r: number, facing: V3, m: number, o: PieceOpts = {}) {
    const p = this.pieces++,
      [nx, ny, nz] = norm(facing);
    this.box(c[0] - r, c[0] + r, c[1] - r, c[1] + r, (x, y, i) => {
      if ((x - c[0]) ** 2 + (y - c[1]) ** 2 > r * r) return;
      this.put(i, c[2], nx, ny, nz, m, o.group ?? -1, p);
    });
    return p;
  }
  /** A convex block: the space inside every plane (n . p <= d), its faces flat (a rock). */
  block(planes: { n: V3; d: number }[], m: number, o: PieceOpts = {}) {
    const p = this.pieces++,
      ext = Math.max(...planes.map((q) => Math.abs(q.d))) * 1.6;
    this.box(-ext, ext, -ext, ext, (x, y, i) => {
      let hi = Infinity,
        lo = -Infinity,
        face = -1;
      for (let k = 0; k < planes.length; k++) {
        const { n, d } = planes[k],
          rest = d - n[0] * x - n[1] * y;
        if (Math.abs(n[2]) < 1e-6) {
          if (rest < 0) return;
        } else if (n[2] > 0) {
          if (rest / n[2] < hi) (hi = rest / n[2]), (face = k);
        } else lo = Math.max(lo, rest / n[2]);
      }
      if (hi < lo || face < 0) return;
      const fn = planes[face].n;
      this.put(i, hi, fn[0], fn[1], fn[2], m, o.group ?? -1, p);
    });
    return p;
  }

  /** The normal a pixel is lit by: its own, turned toward its group's envelope. */
  litNormal(i: number): V3 {
    const own: V3 = [this.n[i * 3], this.n[i * 3 + 1], this.n[i * 3 + 2]],
      g = this.grp[i];
    if (g < 0) return own;
    const G = this.groups[g],
      [x, y] = this.xy(i),
      ex = (x - G.c[0]) / G.r[0],
      ey = (y - G.c[1]) / G.r[1],
      q = Math.max(0, 1 - ex * ex - ey * ey),
      env = norm([ex / G.r[0], ey / G.r[1], Math.sqrt(q) / G.r[2]]);
    return norm([env[0] + (own[0] - env[0]) * G.own, env[1] + (own[1] - env[1]) * G.own, env[2] + (own[2] - env[2]) * G.own]);
  }
  /** How open a pixel is (1) or how deep under its group's surface (toward 1 - inside). */
  openness(i: number) {
    const g = this.grp[i];
    if (g < 0) return 1;
    const G = this.groups[g],
      [x, y] = this.xy(i),
      ex = (x - G.c[0]) / G.r[0],
      ey = (y - G.c[1]) / G.r[1],
      front = G.c[2] + G.r[2] * Math.sqrt(Math.max(0, 1 - ex * ex - ey * ey)),
      depth = Math.min(1, Math.max(0, (front - this.z[i]) / G.r[2]));
    return 1 - G.inside * depth;
  }
  /** Is pixel i in another piece's shadow? Marches toward the light over the depths drawn. */
  shadowed(i: number, light: Light, reach: number) {
    const [x, y] = this.xy(i),
      z = this.z[i],
      L = light.dir;
    for (let s = 1.5; s < reach; s += 1) {
      const j = this.at(x + L[0] * s, y + L[1] * s);
      if (j < 0) return false;
      if (this.piece[j] !== this.piece[i] && this.z[j] > z + L[2] * s + 1) return true;
    }
    return false;
  }

  /**
   * Light it and make the image. Each pixel's light (ambient by how open it is, direct by how it
   * faces the light, less in shadow) is cut into shades 1 (darkest) to 6; then the marks, by
   * material; then lone pixels take their neighbours' shade. `aux` gives the image's second channel
   * (default: for leaves, which piece; for rock, how much it faces up, for moss and snow).
   */
  draw(ramps: Record<number, number[][]>, o: { light?: Light; marks?: Record<number, Mark>; seed?: number; shadows?: number; outline?: boolean } = {}): Img {
    const light = o.light ?? LIGHT,
      N = this.w * this.h,
      shade = new Uint8Array(N),
      reach = o.shadows ?? 0;
    for (let i = 0; i < N; i++) {
      if (!this.mat[i]) continue;
      const n = this.litNormal(i),
        open = this.openness(i),
        lit = Math.max(0, dot(n, light.dir)) * (reach && this.shadowed(i, light, reach) ? 0.3 : 1),
        v = light.ambient * open + light.direct * lit * (0.55 + 0.45 * open);
      shade[i] = 1 + Math.min(5, Math.max(0, Math.floor(v * 6)));
    }
    for (const [m, mark] of Object.entries(o.marks ?? {})) {
      void m;
      mark(this, shade, light, o.seed ?? 1);
    }
    this.clean(shade);
    if (o.outline) this.outline(shade, light);
    return this.image(shade, ramps);
  }
  /** Lone pixels (all four neighbours of its material share another shade) take that shade. */
  clean(shade: Uint8Array) {
    const w = this.w,
      out = shade.slice();
    for (let i = 0; i < shade.length; i++) {
      if (!this.mat[i]) continue;
      const nb = [i - 1, i + 1, i - w, i + w].filter((j) => j >= 0 && j < shade.length && this.mat[j] === this.mat[i]);
      if (nb.length < 3) continue;
      const s = shade[nb[0]];
      if (s !== shade[i] && nb.every((j) => shade[j] === s)) out[i] = s;
    }
    shade.set(out);
  }
  /** The edge on the side away from the light a shade darker. */
  outline(shade: Uint8Array, light: Light) {
    const w = this.w;
    for (let i = 0; i < shade.length; i++) {
      if (!this.mat[i]) continue;
      const x = i % w;
      const away = [
        [x > 0 ? i - 1 : -1, -1, 0],
        [x < w - 1 ? i + 1 : -1, 1, 0],
        [i - w, 0, 1],
        [i + w, 0, -1],
      ].some(([j, dx, dy]) => (j < 0 || j >= shade.length || !this.mat[j]) && dx * light.dir[0] + dy * light.dir[1] < 0);
      if (away) shade[i] = Math.max(1, shade[i] - 1);
    }
  }
  /** Crop to what was drawn: in materials and shades (index mode: red material x 8 + shade, green
   * the second channel) or in colour. */
  image(shade: Uint8Array, ramps: Record<number, number[][]>): Img {
    useRamps(ramps);
    let x0 = this.w,
      y0 = this.h,
      x1 = -1,
      y1 = -1;
    for (let i = 0; i < shade.length; i++)
      if (this.mat[i]) {
        const x = i % this.w,
          y = Math.floor(i / this.w);
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
    if (x1 < 0) return { w: 1, h: 1, ax: 0, ay: 1, data: new Uint8ClampedArray(4) };
    const w = x1 - x0 + 1,
      h = y1 - y0 + 1,
      data = new Uint8ClampedArray(w * h * 4),
      index = isIndexMode();
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y + y0) * this.w + x + x0,
          m = this.mat[i];
        if (!m) continue;
        const o = (y * w + x) * 4;
        if (index) {
          data[o] = m * 8 + shade[i];
          data[o + 1] = m === M.ROCK ? Math.round(Math.max(0, this.n[i * 3 + 1]) * 255) : m === M.LEAF ? (this.piece[i] * 37) & 255 : 0;
          data[o + 3] = 255;
          continue;
        }
        const c = (ramps[m] ?? Object.values(ramps)[0])[shade[i] - 1];
        data.set([c[0] * 255, c[1] * 255, c[2] * 255, 255], o);
      }
    return { w, h, ax: this.ox - x0, ay: this.oy - y0, data };
  }
}
