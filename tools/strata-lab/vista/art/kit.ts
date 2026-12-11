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
import { type Light, type V3, norm } from "./kit-light";
import { style } from "./style";

export { type V3, type Light, norm } from "./kit-light";
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The light of the direction in force (style.ts): from the upper left. */
export const LIGHT = (): Light => style().light;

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
  /** A scalloped edge: bumps about this many px across (leafy tufts), and how deep (share of a bump). */
  bumps?: number;
  bumpDepth?: number;
  /** Drawn this far behind where it is (px): which pieces cover which, without bending its shape or
   * its light (a limb kept behind the leaves it passes among). */
  behind?: number;
}

/** atan2 to within about 0.01 radians, a good deal faster. */
function atan2(y: number, x: number) {
  const ax = Math.abs(x),
    ay = Math.abs(y),
    a = Math.min(ax, ay) / (Math.max(ax, ay) || 1),
    s = a * a;
  let r = ((-0.0464964749 * s + 0.15931422) * s - 0.327622764) * s * a + a;
  if (ay > ax) r = 1.57079637 - r;
  if (x < 0) r = 3.14159274 - r;
  return y < 0 ? -r : r;
}
const DIRS4 = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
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

/** Grain on a material: value noise (fbm) of cells `scale` units across (x, y), moving the light by
 * up to `amp` before it is cut into shades. */
export interface Tex {
  scale: [number, number];
  amp: number;
  oct?: number;
  seed?: number;
}
export interface DrawOpts {
  light?: Light;
  marks?: Record<number, Mark>;
  seed?: number;
  /** Cast shadows: how far (px) to look toward the light. */
  shadows?: number;
  /** How wide (px) a gap between occluders must be to let light through (0: any gap). A crown's
   * shadows then fall as whole shapes, not streaked with light along every thin gap. */
  shadowWide?: number;
  /** Only these materials take cast shadows (default all). */
  shadowOn?: number[];
  /** Width of marks in px (big drawings: unitFor(H)). */
  unit?: number;
  /** Materials whose pieces get the cluster marks (default leaves). */
  clusters?: number[];
  lift?: Record<number, number>;
  tex?: Record<number, Tex[]>;
  /** Each piece or face moved by up to this much light, by material. */
  tone?: Record<number, number>;
  /** Crevices darkened by up to this many shades, by material. */
  cavity?: Record<number, number>;
  /** Materials whose face edges catch the light. */
  ridges?: number[];
  /** Materials whose outline is smoothed of spikes and necks narrower than 2 units first. */
  smooth?: number[];
  /** A mark laid on after everything else but the rim and ink (leaf marks). */
  after?: Mark;
  /** Darker toward the ground: [height in units, light taken at the foot]. */
  contact?: [number, number];
}
/** Smooth value noise in [0, 1]. */
export function noise(x: number, y: number, s: number) {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    fx = x - xi,
    fy = y - yi,
    sx = fx * fx * (3 - 2 * fx),
    sy = fy * fy * (3 - 2 * fy),
    a = hash(xi, yi, s),
    b = hash(xi + 1, yi, s),
    c = hash(xi, yi + 1, s),
    d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
/** Noise in octaves (each half the size, half the weight), in [0, 1]. */
export function fbm(x: number, y: number, s: number, oct = 2) {
  let v = 0,
    w = 0,
    k = 1;
  for (let o = 0; o < oct; o++, k *= 0.5) {
    v += noise(x / k, y / k, s + o * 101) * k;
    w += k;
  }
  return v / w;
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
  /** Which flat face of a block a pixel shows (-1: not a block). */
  readonly facet: Int32Array;
  /** A per-pixel light offset a recipe may add before the light is cut into shades (a dent, a scar). */
  readonly bump: Float32Array;
  readonly groups: Group[] = [];
  private pieces = 0;
  /** The thinnest a tube may be (px): limbs thinner than this break apart when a big drawing is
   * shrunk by whole rows and columns. */
  minR = 0;
  /** How many pieces have been drawn (the next piece's number). */
  get count() {
    return this.pieces;
  }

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
    this.facet = new Int32Array(w * h).fill(-1);
    this.bump = new Float32Array(w * h);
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
  put(i: number, z: number, nx: number, ny: number, nz: number, m: number, g: number, p: number, f = -1) {
    if (z <= this.z[i]) return;
    this.facet[i] = f;
    this.bump[i] = 0;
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
      nb = o.bumps ? Math.max(3, Math.round((Math.PI * (r[0] + r[1])) / o.bumps)) : 0,
      bd = o.bumps ? Math.min(0.35, ((o.bumpDepth ?? 0.5) * o.bumps) / (r[0] + r[1])) : 0,
      edge = (a: number) =>
        (1 + rag * (0.5 * Math.sin(3 * a + ph[0]) + 0.3 * Math.sin(5 * a + ph[1]) + 0.2 * Math.sin(9 * a + ph[2]))) * (nb ? 1 - bd * (1 - Math.abs(Math.sin((nb * a) / 2 + ph[0]))) : 1);
    const kmax2 = (1 + rag) ** 2,
      // (The edge round the angle, looked up: finding it for every pixel was most of the cost.)
      table = Float32Array.from({ length: 512 }, (_, j) => edge((j / 511) * 2 * Math.PI - Math.PI));
    this.box(c[0] - r[0] * (1 + rag), c[0] + r[0] * (1 + rag), c[1] - r[1] * (1 + rag), c[1] + r[1] * (1 + rag), (x, y, i) => {
      const dx = (x - c[0]) / r[0],
        dy = (y - c[1]) / r[1],
        d2 = dx * dx + dy * dy;
      // (Outside the farthest the edge can wander: no need to find it.)
      if (d2 > kmax2) return;
      const k = table[Math.round(((atan2(dy, dx) + Math.PI) / (2 * Math.PI)) * 511)],
        q = 1 - d2 / (k * k);
      if (q < 0) return;
      const dz = Math.sqrt(q),
        ax = dx / r[0],
        ay = dy / r[1],
        az = dz / r[2],
        l = Math.hypot(ax, ay, az) || 1,
        z = c[2] + r[2] * dz;
      if (z <= this.z[i]) return;
      this.put(i, z, ax / l, ay / l, az / l, m, o.group ?? -1, p);
    });
    return p;
  }
  /** A tube from a to b, radius ra at a and rb at b. */
  tube(a: V3, b: V3, ra: number, rb: number, m: number, o: PieceOpts = {}) {
    ra = Math.max(ra, this.minR);
    rb = Math.max(rb, this.minR);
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
      this.put(i, a[2] + (b[2] - a[2]) * t + hz - (o.behind ?? 0), dx / r, dy / r, hz / r, m, o.group ?? -1, p);
    });
    return p;
  }
  /**
   * A ribbed tube (a cactus stem) from a to b, radius ra to rb, rounded at both ends, with `ribs`
   * ribs all round it: each rib a rounded ridge (its normal turned across it, so one side catches
   * the light and the other falls away) and a groove between ribs set back by `depth` of the
   * radius. Returns, for marks, a function giving the rib coordinate (-0.5 to 0.5, 0 on a crest)
   * and the place along the tube (px from a) of a pixel it drew, or null.
   */
  ribbed(a: V3, b: V3, ra: number, rb: number, ribs: number, m: number, o: PieceOpts & { depth?: number; twist?: number } = {}) {
    const p = this.pieces++,
      ex = b[0] - a[0],
      ey = b[1] - a[1],
      L = Math.hypot(ex, ey) || 1e-6,
      ax = ex / L,
      ay = ey / L,
      // The perpendicular across the tube on screen (pointing right of the axis).
      px = ay,
      py = -ax,
      depth = o.depth ?? 0.12,
      R = Math.max(ra, rb),
      info = new Map<number, [number, number]>();
    this.box(Math.min(a[0], b[0]) - R, Math.max(a[0], b[0]) + R, Math.min(a[1], b[1]) - R, Math.max(a[1], b[1]) + R, (x, y, i) => {
      const along = (x - a[0]) * ax + (y - a[1]) * ay,
        t = Math.min(1, Math.max(0, along / L)),
        r = ra + (rb - ra) * t,
        d = (x - a[0]) * px + (y - a[1]) * py,
        over = along < 0 ? along : along > L ? along - L : 0,
        d2 = d * d + over * over;
      if (d2 > r * r) return;
      // Round the tube: the angle across it, and (at the ends) the angle over the cap.
      const ac = Math.sqrt(Math.max(0, r * r - over * over)),
        th = Math.asin(Math.max(-1, Math.min(1, d / (ac || 1e-6)))),
        be = Math.asin(Math.max(-1, Math.min(1, over / r))),
        phase = ((th / Math.PI + 0.5) * ribs) / 2 + (o.twist ?? 0),
        q = phase - Math.floor(phase) - 0.5,
        // Rounded ribs: the surface turns across each, steeply near the groove.
        tilt = -Math.sin(Math.PI * 2 * q) * 0.55 - Math.sign(q) * Math.max(0, Math.abs(q) - 0.36) * 4,
        tn = th + tilt,
        cb = Math.cos(be),
        nx = px * Math.sin(tn) * cb + ax * Math.sin(be),
        ny = py * Math.sin(tn) * cb + ay * Math.sin(be),
        nz = Math.cos(tn) * cb,
        groove = (1 - Math.cos(Math.PI * 2 * q)) / 2,
        z = a[2] + (b[2] - a[2]) * t + Math.sqrt(Math.max(0, r * r - d2)) * (1 - depth * groove);
      if (z <= this.z[i]) return;
      this.put(i, z, nx, ny, nz, m, o.group ?? -1, p);
      // The groove's floor in shadow whichever way it faces.
      this.bump[i] = groove > 0.82 ? -0.2 : groove > 0.6 ? -0.07 : 0;
      info.set(i, [q, along]);
    });
    return (i: number) => (this.piece[i] === p ? (info.get(i) ?? null) : null);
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
  block(planes: { n: V3; d: number }[], m: number, o: PieceOpts & { bounds?: [number, number, number, number] } = {}) {
    const p = this.pieces++,
      // (The whole form: a block's reach is not known until it is cut.)
      ext = 0;
    void ext;
    const [bx0, bx1, by0, by1] = o.bounds ?? [-this.ox, this.w - this.ox - 1, this.oy - this.h, this.oy - 1];
    this.box(bx0, bx1, by0, by1, (x, y, i) => {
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
      this.put(i, hi, fn[0], fn[1], fn[2], m, o.group ?? -1, p, p * 64 + face);
    });
    return p;
  }

  /** Take away everything drawn below height y (a stone sunk in the ground). */
  cutBelow(y: number) {
    for (let i = 0; i < this.mat.length; i++)
      if (this.mat[i] && this.xy(i)[1] < y) {
        this.mat[i] = 0;
        this.z[i] = -Infinity;
        this.piece[i] = -1;
        this.grp[i] = -1;
      }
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
  shadowed(i: number, light: Light, reach: number, wide = 0) {
    const [x, y] = this.xy(i),
      z = this.z[i],
      L = light.dir,
      // (Across the light's path on screen.)
      l = Math.hypot(L[0], L[1]) || 1,
      px = -L[1] / l,
      py = L[0] / l;
    for (const o of wide ? [-wide / 2, 0, wide / 2] : [0])
      for (let s = 1.5; s < reach; s += 1) {
        const j = this.at(x + L[0] * s + px * o, y + L[1] * s + py * o);
        if (j < 0) break;
        if (this.piece[j] !== this.piece[i] && this.z[j] > z + L[2] * s + 1) return true;
      }
    return false;
  }

  /**
   * Light it and make the image. Each pixel's light (ambient by how open it is, direct by how it
   * faces the light, less in shadow) is cut into shades 1 (darkest) to 6 at the direction's bands;
   * then the marks, by material; then the direction's cluster marks (a lit lip on each cluster's
   * edge toward the light, a shadow under the cluster above), its rim and its outline, `unit` px
   * wide (draw big drawings with a wider unit, so the marks survive being shrunk); then lone pixels
   * take their neighbours' shade. `aux` gives the image's second channel (default: for leaves, which
   * piece; for rock, how much it faces up, for moss and snow).
   */
  draw(ramps: Record<number, number[][]>, o: DrawOpts = {}): Img {
    const S = style(),
      light = o.light ?? S.light,
      N = this.w * this.h,
      shade = new Uint8Array(N),
      reach = o.shadows ?? 0,
      bands = S.bands,
      u = Math.max(1, o.unit ?? 1),
      seed = o.seed ?? 1;
    if (o.smooth) this.smoothEdges(new Set(o.smooth), Math.max(1, Math.round(u)));
    for (let i = 0; i < N; i++) {
      const m = this.mat[i];
      if (!m) continue;
      const n = this.litNormal(i),
        open = this.openness(i),
        lit = Math.max(0, dot(n, light.dir)) * (reach && (!o.shadowOn || o.shadowOn.includes(m)) && this.shadowed(i, light, reach, o.shadowWide ?? 0) ? 0.3 : 1);
      let v = light.ambient * open + light.direct * lit * (0.55 + 0.45 * open) + (o.lift?.[m] ?? 0) + this.bump[i];
      // The material's own grain, shaped before the light is cut, so its tones form clusters.
      const [x, y] = this.xy(i);
      for (const t of o.tex?.[m] ?? []) v += t.amp * (fbm(x / (t.scale[0] * u), y / (t.scale[1] * u), seed + (t.seed ?? 0), t.oct ?? 2) - 0.5) * 2;
      // Each piece (a clump, a stone) or flat face a little lighter or darker than its neighbours.
      const tone = o.tone?.[m];
      if (tone) v += tone * (hash(this.facet[i] >= 0 ? this.facet[i] : this.piece[i], 17, seed) - 0.5) * 2;
      // Darker where it meets the ground.
      if (o.contact) v -= o.contact[1] * Math.max(0, 1 - y / (o.contact[0] * u));
      let k = 1;
      while (k < 6 && v >= bands[k - 1]) k++;
      shade[i] = k;
    }
    for (const mark of Object.values(o.marks ?? {})) mark(this, shade, light, seed);
    if (o.cavity) this.cavity(shade, u, o.cavity);
    if (o.ridges) this.ridges(shade, light, u, new Set(o.ridges));
    this.clusterMarks(shade, light, u, new Set(o.clusters ?? [M.LEAF]));
    this.clean(shade);
    // Marks laid on last (leaf marks): after the clean, which would take away their single lit pixels.
    if (o.after) o.after(this, shade, light, seed);
    if (S.rim) this.rimLight(shade, light, u, S.rim);
    if (S.outline === "ink") this.ink(shade, light, u);
    return this.image(shade, ramps);
  }
  /** Crevices: a pixel with nearer surfaces close round it on several sides (between stones, in a
   * groove, where a limb leaves the trunk) a shade or two darker, by material. */
  cavity(shade: Uint8Array, u: number, by: Record<number, number>) {
    const out = shade.slice(),
      w = this.w,
      h = this.h,
      // Sixteen samples: eight directions at 1.5 and 3 units, as whole-pixel offsets.
      offs: [number, number, number][] = [];
    for (const d of [1.5 * u, 3 * u]) for (let k = 0; k < 8; k++) offs.push([Math.round(Math.cos((k * Math.PI) / 4) * d), Math.round(Math.sin((k * Math.PI) / 4) * d), d * 0.7]);
    for (let i = 0; i < shade.length; i++) {
      const k = by[this.mat[i]];
      if (!k) continue;
      const x = i % w,
        y = (i - x) / w,
        zi = this.z[i];
      let occ = 0;
      for (const [dx, dy, lim] of offs) {
        const X = x + dx,
          Y = y + dy;
        if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const j = Y * w + X;
        if (this.mat[j] && this.z[j] - zi > lim) occ++;
      }
      const drop = occ >= 9 ? 2 : occ >= 5 ? 1 : 0;
      if (drop) out[i] = Math.max(1, shade[i] - Math.min(k, drop));
    }
    shade.set(out);
  }
  /** Smooth the outline of these materials: take away anything narrower than about 2r px that
   * sticks out (an opening: erode by r, grow back by r). A spike or a thin neck a pixel or two wide
   * comes and goes when a big drawing is shrunk by whole rows and columns, so the sprite seems to
   * jump in height or shed specks. */
  smoothEdges(mats: Set<number>, r: number) {
    const w = this.w,
      h = this.h,
      N = w * h,
      disc: [number, number][] = [];
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.5) disc.push([x, y]);
    // Kept centres: every pixel of the disc round them drawn (any material).
    const core = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      if (!mats.has(this.mat[i])) continue;
      const x = i % w,
        y = (i - x) / w;
      let full = true;
      for (const [dx, dy] of disc) {
        const X = x + dx,
          Y = y + dy;
        if (X < 0 || Y < 0 || X >= w || Y >= h || !this.mat[Y * w + X]) {
          full = false;
          break;
        }
      }
      if (full) core[i] = 1;
    }
    // Grown back: a pixel of these materials stays if a kept centre lies within r of it.
    const keep = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      if (!core[i]) continue;
      const x = i % w,
        y = (i - x) / w;
      for (const [dx, dy] of disc) {
        const X = x + dx,
          Y = y + dy;
        if (X >= 0 && Y >= 0 && X < w && Y < h) keep[Y * w + X] = 1;
      }
    }
    for (let i = 0; i < N; i++)
      if (mats.has(this.mat[i]) && !keep[i]) {
        this.mat[i] = 0;
        this.z[i] = -Infinity;
        this.piece[i] = -1;
        this.grp[i] = -1;
        this.facet[i] = -1;
      }
  }
  /** Ridges: where two flat faces meet, the edge of the one turned more to the light a shade lighter
   * for a unit's width (the way a stone's edges catch the light). */
  ridges(shade: Uint8Array, light: Light, u: number, mats: Set<number>) {
    const out = shade.slice(),
      w = this.w,
      h = this.h,
      L = light.dir,
      lam = new Float32Array(shade.length);
    for (let i = 0; i < shade.length; i++) if (this.facet[i] >= 0) lam[i] = this.n[i * 3] * L[0] + this.n[i * 3 + 1] * L[1] + this.n[i * 3 + 2] * L[2];
    for (let i = 0; i < shade.length; i++) {
      const f = this.facet[i];
      if (f < 0 || !mats.has(this.mat[i]) || shade[i] < 2) continue;
      const x = i % w,
        y = (i - x) / w;
      let hit = false;
      for (let s = 1; s <= u && !hit; s++)
        for (const [dx, dy] of DIRS4) {
          const X = x + dx * s,
            Y = y + dy * s;
          if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
          const j = Y * w + X;
          if (this.facet[j] >= 0 && this.facet[j] !== f && this.piece[j] === this.piece[i] && lam[i] > lam[j] + 0.18) {
            hit = true;
            break;
          }
        }
      // (Broken along its length, as a worn edge catches the light here and there.)
      if (hit) {
        const [fx, fy] = this.xy(i);
        if (noise(fx / (4 * u), fy / (4 * u), f) > 0.38) out[i] = Math.min(6, shade[i] + 1);
      }
    }
    shade.set(out);
  }
  /** The pixel `s` px from pixel i along (dx, dy) on screen (dy down), or -1. */
  step(i: number, dx: number, dy: number, s: number) {
    const x = (i % this.w) + Math.round(dx * s),
      y = Math.floor(i / this.w) + Math.round(dy * s);
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? -1 : y * this.w + x;
  }
  /** Cluster marks on the materials given: where the next pixel toward the light belongs to another
   * piece standing in front, a shadow `under` shades deep and 1.5 units wide; where it belongs to
   * another piece behind (or nothing, for the direction's rim), a lit lip a unit wide. */
  clusterMarks(shade: Uint8Array, light: Light, u: number, mats: Set<number>) {
    const S = style(),
      L = norm([light.dir[0], light.dir[1], 0]),
      dx = L[0],
      dy = -L[1],
      out = shade.slice(),
      underW = S.outline === "ink" ? u : Math.ceil(u * 1.5);
    for (let i = 0; i < shade.length; i++) {
      if (!mats.has(this.mat[i])) continue;
      const p = this.piece[i];
      let done = false;
      if (S.under)
        for (let s = 1; s <= underW && !done; s++) {
          const j = this.step(i, dx, dy, s);
          if (j >= 0 && this.mat[j] && this.piece[j] !== p && this.z[j] > this.z[i]) {
            out[i] = Math.max(1, shade[i] - S.under);
            done = true;
          }
        }
      if (done || !S.lip || shade[i] < 3) continue;
      for (let s = 1; s <= u; s++) {
        const j = this.step(i, dx, dy, s);
        if (j >= 0 && this.mat[j] && this.piece[j] !== p && this.z[j] < this.z[i]) {
          out[i] = Math.min(6, shade[i] + S.lip);
          break;
        }
      }
    }
    shade.set(out);
  }
  /** Is pixel j empty (outside the image counts)? */
  empty(j: number) {
    return j < 0 || !this.mat[j];
  }
  /** A lit rim, `u` px wide, along the silhouette where it faces the light. */
  rimLight(shade: Uint8Array, light: Light, u: number, add: number) {
    const L = norm([light.dir[0], light.dir[1], 0]),
      out = shade.slice();
    for (let i = 0; i < shade.length; i++) {
      // (Not wood: limbs seen against the sky under a crown would glow.)
      if (!this.mat[i] || this.mat[i] === M.WOOD || shade[i] < 3) continue;
      for (let s = 1; s <= u; s++)
        if (this.empty(this.step(i, L[0], -L[1], s))) {
          out[i] = Math.min(6, shade[i] + add);
          break;
        }
    }
    shade.set(out);
  }
  /** The ink line: the silhouette `u` px wide, darkest on the side away from the light, and on the
   * side toward it two shades down from what it was. */
  ink(shade: Uint8Array, light: Light, u: number) {
    const L = norm([light.dir[0], light.dir[1], 0]),
      out = shade.slice(),
      dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
    for (let i = 0; i < shade.length; i++) {
      if (!this.mat[i]) continue;
      let edge = 0;
      for (const [dx, dy] of dirs)
        for (let s = 1; s <= u; s++)
          if (this.empty(this.step(i, dx, dy, s))) {
            // Facing away from the light (or down): the dark side.
            const away = dx * L[0] - dy * L[1] < 0.2;
            edge = Math.max(edge, away ? 2 : 1);
            break;
          }
      if (edge === 2) out[i] = 1;
      else if (edge === 1) out[i] = Math.max(1, Math.min(shade[i] - 2, 3));
    }
    shade.set(out);
  }
  /** Lone pixels (all four neighbours of its material share another shade) take that shade. */
  clean(shade: Uint8Array) {
    const w = this.w,
      out = shade.slice(),
      nb = [0, 0, 0, 0];
    for (let i = 0; i < shade.length; i++) {
      const m = this.mat[i];
      if (!m) continue;
      let n = 0;
      for (const j of [i - 1, i + 1, i - w, i + w]) if (j >= 0 && j < shade.length && this.mat[j] === m) nb[n++] = j;
      if (n < 3) continue;
      const s = shade[nb[0]];
      let same = s !== shade[i];
      for (let k = 1; k < n && same; k++) same = shade[nb[k]] === s;
      if (same) out[i] = s;
    }
    shade.set(out);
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
