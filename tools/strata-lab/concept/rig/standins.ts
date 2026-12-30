// Grey-box stand-ins: simple shapes in roughly the right size and colour, until the artist's
// models (../models/) replace them by name.
import type { MeshData, Model } from "./types";

type V = [number, number, number];
/** A growing mesh: positions, colours, wind weights and triangles. */
class Build {
  p: number[] = [];
  c: number[] = [];
  w: number[] = [];
  i: number[] = [];
  vert(v: V, col: V, wind = 0) {
    this.p.push(...v);
    this.c.push(...col);
    this.w.push(wind);
    return this.p.length / 3 - 1;
  }
  tri(a: number, b: number, c: number) {
    this.i.push(a, b, c);
  }
  /** A ring-swept shape about y: radii at heights, `seg` sides. */
  lathe(rings: [number, number][], col: V | ((y: number) => V), seg = 10, wind = (_: number) => 0, at: V = [0, 0, 0]) {
    const base = this.p.length / 3;
    for (const [y, r] of rings)
      for (let s = 0; s < seg; s++) {
        const a = (s / seg) * Math.PI * 2;
        this.vert([at[0] + Math.cos(a) * r, at[1] + y, at[2] + Math.sin(a) * r], typeof col === "function" ? col(y) : col, wind(y));
      }
    for (let k = 0; k < rings.length - 1; k++)
      for (let s = 0; s < seg; s++) {
        const a = base + k * seg + s,
          b = base + k * seg + ((s + 1) % seg),
          c = a + seg,
          d = b + seg;
        this.tri(a, c, b);
        this.tri(b, c, d);
      }
  }
  /** An ellipsoid. */
  blob(at: V, r: V, col: V, wind = 0, seg = 10) {
    const rings: [number, number][] = [];
    for (let k = 0; k <= 6; k++) {
      const t = (k / 6) * Math.PI;
      rings.push([-Math.cos(t), Math.sin(t)]);
    }
    const base = this.p.length / 3;
    for (const [y, rr] of rings)
      for (let s = 0; s < seg; s++) {
        const a = (s / seg) * Math.PI * 2;
        this.vert([at[0] + Math.cos(a) * rr * r[0], at[1] + y * r[1], at[2] + Math.sin(a) * rr * r[2]], col, wind);
      }
    for (let k = 0; k < rings.length - 1; k++)
      for (let s = 0; s < seg; s++) {
        const a = base + k * seg + s,
          b = base + k * seg + ((s + 1) % seg);
        this.tri(a, a + seg, b);
        this.tri(b, a + seg, b + seg);
      }
  }
  /** A box from corner a to corner b. */
  box(a: V, b: V, col: V) {
    const base = this.p.length / 3,
      v = (x: number, y: number, z: number) => this.vert([x ? b[0] : a[0], y ? b[1] : a[1], z ? b[2] : a[2]], col);
    // (Separate vertices per face, so faces shade flat.)
    const faces = [
      [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]],
      [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]],
      [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]],
      [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]],
      [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]],
      [[0, 0, 1], [0, 0, 0], [1, 0, 0], [1, 0, 1]],
    ];
    for (const f of faces) {
      const q = f.map(([x, y, z]) => v(x, y, z));
      this.tri(q[0], q[1], q[2]);
      this.tri(q[0], q[2], q[3]);
    }
    void base;
  }
  /** A gable roof over the box from a to b (ridge along x), `h` high. */
  roof(a: V, b: V, h: number, col: V) {
    const zm = (a[2] + b[2]) / 2,
      o = 0.4,
      x0 = a[0] - o,
      x1 = b[0] + o,
      z0 = a[2] - o,
      z1 = b[2] + o,
      y = b[1],
      q = (x: number, yy: number, z: number) => this.vert([x, yy, z], col);
    for (const [zs, ze] of [
      [z0, zm],
      [z1, zm],
    ]) {
      const p0 = q(x0, y, zs),
        p1 = q(x1, y, zs),
        p2 = q(x1, y + h, ze),
        p3 = q(x0, y + h, ze);
      this.tri(p0, p2, p1);
      this.tri(p0, p3, p2);
      this.tri(p0, p1, p2);
      this.tri(p0, p2, p3);
    }
    for (const x of [a[0], b[0]]) {
      const p0 = q(x, y, a[2]),
        p1 = q(x, y, b[2]),
        p2 = q(x, y + h, zm);
      this.tri(p0, p1, p2);
      this.tri(p0, p2, p1);
    }
  }
  done(kind: MeshData["kind"] = "solid"): MeshData {
    return { positions: Float32Array.from(this.p), colors: Float32Array.from(this.c), wind: Float32Array.from(this.w), indices: Uint32Array.from(this.i), kind };
  }
}
const hex = (h: string): V => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

/** A conifer, 1 m tall (scaled to its height): a bare trunk to about a third of its height, and a
 * narrow stack of cones above (a spruce's crown is about a quarter as wide as it is tall). */
const conifer: Model = () => {
  const t = new Build(),
    b = new Build(),
    leaf = hex("#ffffff");
  t.lathe([[0, 0.016], [0.9, 0.006]], hex("#4a3a2c"), 6);
  for (let k = 0; k < 5; k++) {
    const y0 = 0.3 + k * 0.13,
      r = 0.13 - k * 0.022;
    b.lathe([[y0, r], [y0 + 0.24 - k * 0.02, 0.0]], leaf, 8, (y) => y, [0, 0, 0]);
  }
  return [t.done("bark"), b.done("foliage")];
};
/** A broadleaf tree, 1 m tall: a trunk and a few crown blobs. */
const broadleaf: Model = (seed) => {
  const t = new Build(),
    b = new Build(),
    leaf = hex("#ffffff"),
    r = (k: number) => ((Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1;
  t.lathe([[0, 0.05], [0.45, 0.035]], hex("#5a4532"), 6);
  b.blob([0, 0.62, 0], [0.3, 0.26, 0.3], leaf, 0.8);
  for (let k = 0; k < 3; k++) b.blob([(r(k) - 0.5) * 0.35, 0.55 + r(k + 5) * 0.2, (r(k + 9) - 0.5) * 0.35], [0.18, 0.16, 0.18], leaf, 1);
  return [t.done("bark"), b.done("foliage")];
};
/** A birch, 1 m tall: a white trunk and a narrow crown. */
const birch: Model = () => {
  const t = new Build(),
    b = new Build();
  t.lathe([[0, 0.025], [0.6, 0.018]], hex("#e8e4dc"), 6);
  b.blob([0, 0.66, 0], [0.16, 0.3, 0.16], hex("#ffffff"), 0.9);
  return [t.done("bark"), b.done("foliage")];
};
/** A house, about 8 x 6 m: walls, a roof, a chimney. */
const house: Model = (seed) => {
  const b = new Build(),
    w = 7 + (seed % 3),
    d = 5 + ((seed >> 2) % 2);
  b.box([-w / 2, 0, -d / 2], [w / 2, 3.2, d / 2], hex("#b49a76"));
  b.roof([-w / 2, 0, -d / 2], [w / 2, 3.2, d / 2], 2.6, hex("#6e4636"));
  b.box([w / 4, 3.2, -d / 4], [w / 4 + 0.8, 6.2, -d / 4 + 0.8], hex("#7a7470"));
  return b.done();
};
/** A plank bridge, 30 m along x. */
const bridge: Model = () => {
  const b = new Build();
  b.box([-15, -0.4, -1.6], [15, 0, 1.6], hex("#6a5440"));
  for (const z of [-1.5, 1.5]) b.box([-15, 0, z - 0.1], [15, 1, z + 0.1], hex("#5a4636"));
  return b.done();
};
/** A deer, 1.5 m at the head: a body, a neck and head, four legs. */
const deer: Model = () => {
  const b = new Build(),
    coat = hex("#8e5c3c");
  b.blob([0, 0.95, 0], [0.55, 0.26, 0.24], coat);
  b.lathe([[0, 0.1], [0.5, 0.06]], coat, 6, () => 0, [0.5, 1.0, 0]);
  b.blob([0.62, 1.45, 0], [0.16, 0.1, 0.09], coat);
  for (const [x, z] of [
    [0.4, 0.12],
    [0.4, -0.12],
    [-0.4, 0.12],
    [-0.4, -0.12],
  ])
    b.lathe([[0, 0.04], [0.85, 0.05]], hex("#6a442c"), 5, () => 0, [x, 0, z]);
  b.blob([-0.56, 0.95, 0], [0.08, 0.14, 0.15], hex("#e0d2b4"));
  return b.done();
};
/** A walker, 1.75 m: legs, a coat, a head, a pack. */
const person: Model = (seed) => {
  const b = new Build(),
    coats = ["#a84a3a", "#3a6aa8", "#c8a03a", "#4a7a44"],
    coat = hex(coats[seed % 4]);
  for (const z of [0.1, -0.1]) b.lathe([[0, 0.07], [0.85, 0.08]], hex("#3a3430"), 6, () => 0, [0, 0, z]);
  b.lathe([[0.8, 0.22], [1.45, 0.2]], coat, 8);
  b.blob([0, 1.6, 0], [0.12, 0.14, 0.12], hex("#d8b494"));
  b.box([-0.42, 0.9, -0.18], [-0.18, 1.45, 0.18], hex("#6a5a44"));
  return b.done();
};
/** A rock floating in the sky: an upturned cone of stone under a grassy top. */
const skystone: Model = (seed) => {
  const b = new Build(),
    r = (k: number) => ((Math.sin(seed * 3.1 + k * 7.7) * 43758.5453) % 1 + 1) % 1,
    rings: [number, number][] = [];
  for (let k = 0; k <= 8; k++) rings.push([-k * 6, 22 * (1 - (k / 8) ** 1.4) + r(k) * 3]);
  b.lathe(rings.reverse(), (y) => (y > -3 ? hex("#6f8f3e") : hex("#8a8076")), 12);
  b.lathe([[0, 22.5], [0.5, 0]], hex("#6f8f3e"), 12);
  return b.done();
};
/** A bird in flight, 1 m across. */
const bird: Model = () => {
  const b = new Build(),
    c = hex("#2a2622"),
    a = b.vert([0, 0, 0], c),
    l = b.vert([-0.2, 0.12, 0.5], c),
    r = b.vert([-0.2, 0.12, -0.5], c),
    t = b.vert([-0.35, 0, 0], c);
  b.tri(a, l, t);
  b.tri(a, t, l);
  b.tri(a, r, t);
  b.tri(a, t, r);
  return b.done();
};
/** A grey boulder about 1 m. */
const rock: Model = () => {
  const b = new Build();
  b.blob([0, 0.35, 0], [0.6, 0.45, 0.5], hex("#8a8680"), 0, 7);
  return b.done();
};

export const STANDINS: Record<string, Model> = { conifer, broadleaf, birch, house, bridge, deer, person, skystone, bird, rock };
