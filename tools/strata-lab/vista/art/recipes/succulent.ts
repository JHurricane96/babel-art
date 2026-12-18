// Cacti, painted pixel by pixel (no kit forms): a saguaro, a barrel cactus, a prickly pear.
//
//   ribs    A stem is a pleated column: each rib a rounded ridge with a lit flank, a crest and a
//           groove in shade. The ribs crowd together toward the stem's edges and close over its
//           tip, which is what makes it round. A stem is never shaded as a smooth tube.
//   spines  Along every crest, pale pads at a steady spacing, staggered rib to rib; at the stem's
//           outline their spines stand out against the sky, so the outline is bristly, not cut.
//   pads    A prickly pear's joints are flat: a broad face in one tone with a lit rim on the sun
//           side and a dark one opposite, pads dotted in a lattice; each pad shades the one behind.
//
// One light, as the trees have it (high, to the left, a little in front). Six tones a material.
// Sizes are in design pixels of H / 128.
import { M } from "../../../../../engine/strata/world";
import { MatCanvas, type Img } from "../../draw";
import { rng } from "../kit";
import { rampHex } from "../palette";
import { PROPOSED } from "./bough";

type P2 = [number, number];
const SUN = (() => {
  const v = [-0.45, -0.75, 0.48],
    l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
})();
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const vn = (x: number) => {
  const i = Math.floor(x),
    f = x - i,
    h = (n: number) => {
      const s = Math.sin(n * 127.1 + 31.7) * 43758.5453;
      return s - Math.floor(s);
    },
    t = f * f * (3 - 2 * f);
  return h(i) * (1 - t) + h(i + 1) * t;
};

/** The picture being painted: material and tone per pixel, foot at (ox, oy), y down. */
export class Pic {
  m: Uint8Array;
  t: Uint8Array;
  constructor(public w: number, public h: number, public ox: number, public oy: number) {
    this.m = new Uint8Array(w * h);
    this.t = new Uint8Array(w * h);
  }
  at(x: number, y: number) {
    const X = Math.round(x) + this.ox,
      Y = Math.round(y) + this.oy;
    return X < 0 || Y < 0 || X >= this.w || Y >= this.h ? -1 : Y * this.w + X;
  }
  set(x: number, y: number, m: number, tone: number) {
    const i = this.at(x, y);
    if (i >= 0 && y <= 0) (this.m[i] = m), (this.t[i] = clamp(Math.round(tone), 1, 6));
  }
  img(ramps: Record<number, number[][]>, seed: number): Img {
    // One piece: a spine or a fruit that touches nothing is dropped.
    const comp = new Int32Array(this.m.length).fill(-1),
      sizes: number[] = [];
    for (let i0 = 0; i0 < this.m.length; i0++) {
      if (!this.m[i0] || comp[i0] >= 0) continue;
      const id = sizes.length,
        stack = [i0];
      comp[i0] = id;
      let n = 0;
      while (stack.length) {
        const i = stack.pop()!,
          x = i % this.w,
          y = (i - x) / this.w;
        n++;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const X = x + dx,
              Y = y + dy,
              j = Y * this.w + X;
            if (X < 0 || Y < 0 || X >= this.w || Y >= this.h || !this.m[j] || comp[j] >= 0) continue;
            comp[j] = id;
            stack.push(j);
          }
      }
      sizes.push(n);
    }
    const main = sizes.indexOf(Math.max(...sizes));
    for (let i = 0; i < this.m.length; i++) if (this.m[i] && comp[i] !== main) this.m[i] = 0;
    const c = new MatCanvas(this.w, this.h, this.ox, this.oy, seed);
    for (let i = 0; i < this.m.length; i++) if (this.m[i]) c.set((i % this.w) - this.ox, Math.floor(i / this.w) - this.oy, this.m[i], this.t[i]);
    return c.toImg(ramps, 0, 0);
  }
}

interface Stem {
  pts: P2[];
  rad: number[];
  ribs: number;
  phase: number;
  gap: number; // between spine pads along a rib, px
  spine: number; // how far spines stand out at the outline, px
  dim?: number; // a stem behind the others: tones down
}
/** A ribbed stem along a path. */
function paintStem(p: Pic, s: Stem, u: number) {
  const { pts, rad } = s,
    rm = Math.max(...rad) + s.spine + 2,
    x0 = Math.floor(Math.min(...pts.map((q) => q[0])) - rm),
    x1 = Math.ceil(Math.max(...pts.map((q) => q[0])) + rm),
    y0 = Math.floor(Math.min(...pts.map((q) => q[1])) - rm),
    y1 = Math.min(0, Math.ceil(Math.max(...pts.map((q) => q[1])) + rm)),
    cum: number[] = [0];
  for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      // The nearest place on the path.
      let best = 1e9,
        bo: P2 = [0, 0],
        br = 1,
        bs = 0,
        bside = 1,
        bu: P2 = [0, -1],
        end = false;
      for (let k = 0; k + 1 < pts.length; k++) {
        const ax = pts[k][0],
          ay = pts[k][1],
          dx = pts[k + 1][0] - ax,
          dy = pts[k + 1][1] - ay,
          L2 = dx * dx + dy * dy || 1,
          t = clamp(((x - ax) * dx + (y - ay) * dy) / L2),
          ox = x - ax - dx * t,
          oy = y - ay - dy * t,
          r = rad[k] + (rad[k + 1] - rad[k]) * t,
          d = Math.hypot(ox, oy) / r;
        if (d < best) {
          const L = Math.sqrt(L2);
          (best = d), (bo = [ox / r, oy / r]), (br = r), (bs = cum[k] + L * t), (bside = ox * dy - oy * dx >= 0 ? 1 : -1), (bu = [dx / L, dy / L]);
          end = (k === 0 && t === 0) || (k === pts.length - 2 && t === 1);
        }
      }
      // (Past an end of the path the stem is a dome: its ribs run on over it and meet at the tip.)
      const au = end ? clamp(bo[0] * bu[0] + bo[1] * bu[1], -1, 1) : 0,
        cphi = Math.sqrt(Math.max(1e-3, 1 - au * au)),
        cu = bo[0] * bu[1] - bo[1] * bu[0];
      // Which rib, and where across it (0.5: its crest).
      const uu = end ? clamp(cu / cphi, -1, 1) : clamp(best, 0, 1) * bside,
        th = Math.asin(uu),
        ph = (th / Math.PI) * s.ribs + s.phase,
        rib = Math.floor(ph),
        f = ph - rib,
        // (Pads along the crest, every `gap`, each rib half a step from the next.)
        sp = (bs + Math.asin(au) * br) / s.gap + (rib % 2) * 0.5,
        near = Math.abs(sp - Math.round(sp)) * s.gap;
      if (best > 1) {
        // Outside it: a spine, where a pad sits at the outline.
        if ((best - 1) * br < s.spine && near < 0.35 * u + 0.01 && Math.abs(f - 0.5) < 0.3 && p.at(x, y) >= 0 && !p.m[p.at(x, y)]) p.set(x, y, M.CAP, 4);
        continue;
      }
      const bump = Math.cos(2 * Math.PI * (f - 0.5)), // 1 on the crest, -1 in the groove
        th2 = th + Math.sin(2 * Math.PI * (f - 0.5)) * (Math.PI / s.ribs) * 1.5,
        on = best > 1e-6 ? Math.sin(Math.abs(th2)) / best : 0,
        n = end ? [bu[1] * Math.sin(th2) * cphi + bu[0] * au, -bu[0] * Math.sin(th2) * cphi + bu[1] * au, Math.cos(th2) * cphi] : [bo[0] * on, bo[1] * on, Math.cos(th2)],
        l = clamp((n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2] + 0.35) / 1.3),
        tone = 1.5 + l * 4.3 + (bump - 1) * 0.85 + (bump > 0.8 ? 0.4 : 0) - (s.dim ?? 0);
      // (A pad shows only where its rib is in the light: in shade it is lost, as it is in life.)
      if (Math.abs(f - 0.5) < 0.14 && near < 0.5 * u && tone >= 3.2) p.set(x, y, M.CAP, tone >= 4.6 ? 5 : 4);
      else p.set(x, y, M.LEAF, tone);
    }
}
/** A flower or fruit: a small round head, lit from the upper left, with an eye of another material. */
function head(p: Pic, x: number, y: number, r: number, m: number, eye = 0) {
  for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++)
    for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) {
      const d = Math.hypot(dx, dy) / r;
      if (d > 1) continue;
      const side = (-dx * 0.6 - dy * 0.8) / r;
      if (eye && d < 0.4) p.set(x + dx, y + dy, eye, 5);
      else p.set(x + dx, y + dy, m, side > 0.25 ? 6 : side > -0.3 ? 5 : side > -0.7 ? 4 : 3);
    }
}
/** The oldest part of a stem, at the ground, gone to cork: a ragged line, higher in the grooves. */
function cork(p: Pic, H: number, seed: number, u: number, tall: number) {
  for (let i = 0; i < p.m.length; i++) {
    if (p.m[i] !== M.LEAF && p.m[i] !== M.CAP) continue;
    const x = (i % p.w) - p.ox,
      y = Math.floor(i / p.w) - p.oy,
      line = H * tall * (0.45 + 0.9 * vn(x / (2.2 * u) + seed)) + (p.t[i] <= 2 ? H * tall * 0.35 : 0);
    if (-y < line) (p.m[i] = M.WOOD), (p.t[i] = clamp(p.t[i] - (vn(x * 0.9 + y * 0.37 + seed) > 0.6 ? 1 : 0), 1, 5));
  }
}
const bez = (a: P2, c: P2, b: P2, n: number): P2[] => Array.from({ length: n + 1 }, (_, k) => {
  const t = k / n;
  return [(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1]] as P2;
});

/** A saguaro: a tall pleated column, a little swollen here and there, and arms that leave it
 * through a narrow neck, swing out and turn up, each its own girth and height; some only a bud.
 * White flowers on the crown in some. Its foot gone to cork. */
export function saguaro(H: number, seed: number, o: { color?: string } = {}): Img {
  const R = rng(seed * 23 + 7),
    u = H / 128,
    W = Math.ceil(H * 0.9) + 16,
    p = new Pic(W, H + 6, Math.floor(W / 2), H + 2),
    r0 = H * (0.07 + 0.016 * R()), // (stout enough to stay a column, not a line, when it is 13 px tall)
    lean = (R() - 0.5) * 0.07 * H,
    ribs = 11 + Math.floor(R() * 4),
    top = H - r0 * 0.92 - 1,
    col: P2[] = [],
    crad: number[] = [];
  for (let k = 0; k <= 9; k++) {
    const t = k / 9;
    col.push([lean * t * t + Math.sin(t * 3 + seed) * r0 * 0.18, -top * t]);
    crad.push(r0 * (0.98 + 0.05 * Math.sin(t * 5 + seed * 1.3) - 0.1 * t * t) * (k === 0 ? 0.92 : 1));
  }
  const stems: (Stem & { front: boolean })[] = [],
    tips: P2[] = [col[9]],
    arms = R() < 0.1 ? 0 : 1 + Math.floor(R() * 4),
    used: number[] = [];
  for (let k = 0; k < arms; k++) {
    const side = (k + Math.floor(seed)) % 2 ? 1 : -1,
      at = 0.3 + 0.34 * R();
    if (used.some((v) => Math.abs(v - at) < 0.07)) continue;
    used.push(at);
    const ar = r0 * (0.58 + 0.24 * R()),
      reach = r0 * 1.1 + ar + r0 * (0.3 + 1.5 * R()),
      bud = R() < 0.2,
      rise = bud ? ar * (1.2 + 0.8 * R()) : Math.min(top * (0.93 - at), H * (0.1 + 0.3 * R())),
      c0 = col[Math.round(at * 9)],
      a: P2 = [c0[0] + side * r0 * 0.5, -top * at],
      elbow: P2 = [c0[0] + side * reach, -top * at + ar * (0.4 + 0.5 * R())],
      b: P2 = [c0[0] + side * (reach + (R() - 0.5) * r0 * 0.6), -top * at - rise],
      path = [...bez(a, elbow, [elbow[0], elbow[1] - ar * 1.4], 5), ...bez([elbow[0], elbow[1] - ar * 1.4], [(elbow[0] + b[0]) / 2 + side * ar * 0.3, (elbow[1] + b[1]) / 2], b, 5).slice(1)],
      front = R() < 0.55;
    stems.push({ pts: path, rad: path.map((_, j) => ar * (j === 0 ? 0.82 : j === 1 ? 0.9 : j === 2 ? 0.97 : 1 - 0.06 * (j / path.length))), ribs: ribs - 3, phase: R(), gap: 6.5 * u, spine: 1.3 * u, front, dim: front ? 0 : 0.7 });
    if (!bud) tips.push(b);
  }
  for (const s of stems) if (!s.front) paintStem(p, s, u);
  paintStem(p, { pts: col, rad: crad, ribs, phase: R(), gap: 6.5 * u, spine: 1.3 * u }, u);
  for (const s of stems) if (s.front) paintStem(p, s, u);
  cork(p, H, seed, u, 0.075);
  // Flowers: a ring of them on the crown, and on an arm or two.
  if (R() < 0.5)
    tips.forEach((tp, ti) => {
      if (ti && R() < 0.5) return;
      const rr = ti ? r0 * 0.55 : r0 * 0.75;
      for (let k = 0, n = 3 + Math.floor(R() * 3); k < n; k++) {
        const a = ((k + 0.5) / n - 0.5) * 2.6;
        head(p, tp[0] + Math.sin(a) * rr, tp[1] - Math.cos(a) * rr * 0.75 - r0 * 0.3, Math.max(1, 1.7 * u), M.FLOWER, M.STALK);
      }
    });
  return p.img({ [M.LEAF]: rampHex(o.color ?? "#5d7f5a"), [M.CAP]: rampHex("#ddd4b0"), [M.WOOD]: rampHex("#7a6a58"), [M.FLOWER]: rampHex("#f0ead8"), [M.STALK]: rampHex("#e0b040") }, seed);
}

/** A barrel cactus: a squat pleated globe, sunk a little in the ground, its ribs closing over a
 * woolly crown ringed with flowers; long spines, gold or red, standing out all round. */
export function barrel(H: number, seed: number): Img {
  const R = rng(seed * 29 + 11),
    u = H / 128,
    W = Math.ceil(H * 1.3) + 16,
    p = new Pic(W, H + 6, Math.floor(W / 2), H + 2),
    squat = 0.9 + 0.2 * R(), // how wide for its height
    rr = H * 0.44 * squat,
    lean = (R() - 0.5) * 0.06 * H,
    ry = H * 0.6, // (well sunk: at the ground it is still nearly its full width, not an egg on its point)
    cy = -(H - 1 - ry),
    ribs = 13 + Math.floor(R() * 5),
    phase = R(),
    gap = 7 * u,
    spine = 3 * u;
  // A globe, its ribs running pole to pole: wide across its middle, crowding at its sides and
  // closing at the crown. (Its foot is under the ground.)
  for (let y = Math.floor(cy - ry - spine); y <= 0; y++)
    for (let x = Math.floor(lean - rr - spine); x <= lean + rr + spine; x++) {
      const X = (x - lean * (1 - (y - cy + ry) / (2 * ry))) / rr,
        Y = (y - cy) / ry,
        d = Math.hypot(X, Y),
        cphi = Math.sqrt(Math.max(1e-4, 1 - Math.min(1, Y * Y))),
        lam = Math.asin(clamp(X / cphi, -1, 1)),
        ph = (lam / Math.PI) * ribs + phase,
        rib = Math.floor(ph),
        f = ph - rib,
        sp = ((Math.asin(clamp(Y, -1, 1)) + Math.PI / 2) * ry) / gap + (rib % 2) * 0.5,
        near = Math.abs(sp - Math.round(sp)) * gap;
      if (d > 1) {
        // (Not round the crown, where the ribs crowd: there the spines run together into a pale halo.)
        if ((d - 1) * rr < spine && Y > -0.72 && near < 0.4 * u + 0.01 && Math.abs(f - 0.5) < 0.35 && p.at(x, y) >= 0 && !p.m[p.at(x, y)]) p.set(x, y, M.CAP, (d - 1) * rr < spine * 0.5 ? 5 : 4);
        continue;
      }
      const bump = Math.cos(2 * Math.PI * (f - 0.5)),
        lam2 = lam + Math.sin(2 * Math.PI * (f - 0.5)) * (Math.PI / ribs) * 1.5,
        l = clamp((Math.sin(lam2) * cphi * SUN[0] + Y * SUN[1] + Math.cos(lam2) * cphi * SUN[2] + 0.35) / 1.3),
        tone = 2.0 + l * 3.9 + (bump - 1) * 0.8 + (bump > 0.8 ? 0.4 : 0);
      if (Math.abs(f - 0.5) < 0.16 && near < 0.6 * u) {
        // A pad, and its spines: a short pale stroke down either side of the crest.
        p.set(x, y, M.CAP, tone >= 3.5 ? 6 : 5);
      } else if (Math.abs(f - 0.5) < 0.34 && near < 2.2 * u && near > 0.6 * u && sp - Math.round(sp) > 0 && Math.abs(Math.abs(f - 0.5) - 0.12 - (near / gap) * 0.5) < 0.07) p.set(x, y, M.CAP, tone >= 3.5 ? 5 : 4);
      else p.set(x, y, M.LEAF, tone);
    }
  cork(p, H, seed, u, 0.05);
  // The crown: wool, and flowers round it.
  const tx = lean * 0.9,
    ty = -(H - 1) + rr * 0.06,
    red = R() < 0.5;
  for (let k = 0, n = 3 + Math.floor(R() * 4); k < n; k++) {
    const a = ((k + 0.5) / n - 0.5) * 2.4;
    head(p, tx + Math.sin(a) * rr * 0.42, ty + rr * 0.04 + Math.abs(Math.sin(a)) * rr * 0.1, Math.max(1, (2.6 + R()) * u), M.FLOWER, M.STALK);
  }
  return p.img({ [M.LEAF]: rampHex("#587f4e"), [M.CAP]: rampHex(red ? "#d89a78" : "#e6d28a"), [M.WOOD]: rampHex("#7a6a58"), [M.FLOWER]: rampHex(red ? "#e86a3a" : "#f0c838"), [M.STALK]: rampHex("#a83a2a") }, seed);
}

interface Pad {
  x: number;
  y: number;
  a: number; // its long axis, from straight up
  rl: number;
  rw: number;
  face: number; // how it is turned to the light: tones up or down
  tip: boolean;
}
/** A prickly pear: flat oval joints grown one from the rim of another, two or three deep, leaning
 * every way; pads of fine spines in a lattice on each; fruit along the top rims of the youngest. */
export function pricklypear(H: number, seed: number): Img {
  const R = rng(seed * 31 + 13),
    u = H / 128,
    pads: Pad[] = [];
  const grow = (par: Pad | null, level: number) => {
    const n = par ? (level === 1 ? 2 + Math.floor(R() * 2) : Math.floor(R() * 2.6)) : 1 + (R() < 0.45 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      let pad: Pad;
      if (!par) {
        const rl = H * (0.2 + 0.04 * R()),
          a = (k ? 1 : -1) * (0.15 + 0.5 * R()) * (n > 1 ? 1 : 0.4);
        pad = { x: (n > 1 ? (k ? 1 : -1) * H * 0.07 : 0) + Math.sin(a) * rl * 0.8, y: -Math.cos(a) * rl * 0.8, a, rl, rw: rl * (0.68 + 0.12 * R()), face: R() - 0.5, tip: false };
      } else {
        // (From a place on its parent's upper rim, heading on outward.)
        const da = ((k + 0.5) / n - 0.5) * 2 * 1.05 + (R() - 0.5) * 0.35,
          a = par.a * 0.7 + da * 0.9,
          rl = par.rl * (0.68 + 0.26 * R()),
          bx = par.x + Math.sin(par.a + da) * par.rl * 0.82,
          by = par.y - Math.cos(par.a + da) * par.rl * 0.82;
        if (Math.abs(a) > 1.2) continue; // (no joint lying out level with nothing under it)
        pad = { x: bx + Math.sin(a) * rl * 0.8, y: by - Math.cos(a) * rl * 0.8, a, rl, rw: rl * (R() < 0.25 ? 0.42 : 0.66 + 0.16 * R()), face: (R() - 0.5) * 2, tip: true };
        par.tip = false;
      }
      pads.push(pad);
      if (level < 2 + (R() < 0.4 ? 1 : 0)) grow(pad, level + 1);
    }
  };
  grow(null, 0);
  // Stand the full height, and keep inside the picture.
  const topNow = Math.min(...pads.map((q) => q.y - Math.abs(Math.cos(q.a)) * q.rl - Math.abs(Math.sin(q.a)) * q.rw)),
    k = clamp((H - 2) / -topNow, 0.6, 1.6);
  for (const q of pads) (q.x *= k), (q.y *= k), (q.rl *= k), (q.rw *= k);
  const reach = Math.max(...pads.map((q) => Math.abs(q.x) + q.rl)),
    W = 2 * Math.ceil(reach + 6 * u) + 8,
    p = new Pic(W, H + 6, Math.floor(W / 2), H + 2);
  const g = 8 * u; // the lattice of spine pads
  pads.forEach((q, qi) => {
    const sa = Math.sin(q.a),
      ca = Math.cos(q.a),
      m = Math.ceil(q.rl + 4 * u),
      shape = (x: number, y: number) => {
        const lx = (x - q.x) * sa - (y - q.y) * ca, // along, toward its tip
          ly = (x - q.x) * ca + (y - q.y) * sa,
          wide = q.rw * (0.8 + 0.2 * clamp(lx / q.rl + 0.4)) * (1 + 0.05 * Math.sin(lx / (3 * u) + qi));
        return { lx, ly, e: Math.hypot(lx / q.rl, ly / wide) };
      };
    // Its shade on the pads behind it, down and to the right.
    for (let y = Math.floor(q.y - m); y <= q.y + m; y++)
      for (let x = Math.floor(q.x - m); x <= q.x + m; x++) {
        if (shape(x, y).e > 1) continue;
        const i = p.at(x + 2 * u, y + 3 * u);
        if (i >= 0 && (p.m[i] === M.LEAF || p.m[i] === M.CAP) && shape(x + 2 * u, y + 3 * u).e > 1) (p.m[i] = M.LEAF), (p.t[i] = Math.min(p.t[i], shape(x + 0.8 * u, y + 1.2 * u).e > 1 ? 1 : 2));
      }
    for (let y = Math.floor(q.y - m); y <= q.y + m; y++)
      for (let x = Math.floor(q.x - m); x <= q.x + m; x++) {
        const { lx, ly, e } = shape(x, y),
          // (Spine pads in rows across the pad, each row half a step along from the last.)
          row = Math.round(lx / g),
          col = ly / g - (row % 2 ? 0.5 : 0),
          dot = Math.abs(lx - row * g) < 0.6 * u && Math.abs(col - Math.round(col)) * g < 0.6 * u;
        if (e > 1) {
          continue;
        }
        // A flat face, its rim turned: lit where the rim faces the sun, dark opposite.
        const ex = (x - q.x) / q.rl,
          ey = (y - q.y) / q.rl,
          // (Proposed, 18 Dec, on the owner's note that its "shading is smoother than others": the
          // face swells a little all the way across, so the light grades over the whole pad and
          // not only round its rim, and the skin is mottled in soft patches a few pixels across.)
          // (Declined by the owner, 18 Dec: "Let's go with original shading, new shading is worse". The
          // switch stays off; it is kept so that the comparison can be drawn again.)
          skin = PROPOSED.pearSkin,
          rim = skin ? Math.max(Math.pow(e, 4), 0.5 * e) : Math.pow(e, 4),
          el = Math.hypot(ex, ey) || 1,
          l = clamp(((ex / el) * rim * SUN[0] + (ey / el) * rim * SUN[1] + Math.sqrt(1 - rim * rim * 0.95) * SUN[2] + 0.35) / 1.3),
          // (Three runs of it lying three ways: two at right angles are a plaid.)
          mottle = skin ? (vn((lx * 0.8 + ly * 0.6) / (4.2 * u) + qi * 3.7) + vn((ly * 0.87 - lx * 0.5) / (3.1 * u) + qi * 9.1) + vn((lx * 0.2 - ly * 0.98) / (5.3 * u) + qi * 5.3) - 1.5) * 1.0 : 0,
          tone = 1.2 + l * 5.2 + q.face * 0.9 + (vn(lx / (5 * u) + qi * 7) - 0.5) * 0.5 + mottle;
        if (dot && e < 0.9) {
          if (tone >= 3) p.set(x, y, M.CAP, tone >= 4.5 ? 5 : 4);
          else p.set(x, y, M.LEAF, tone + 1);
        } else p.set(x, y, M.LEAF, tone - (e > 0.9 && ex * SUN[0] + ey * SUN[1] < 0 ? 0.8 : 0));
      }
  });
  // Fruit: along the top rim of some of the youngest joints.
  const yellow = R() < 0.4;
  for (const q of pads) {
    if (!q.tip || R() < 0.35) continue;
    for (let j = 0, n = 2 + Math.floor(R() * 3); j < n; j++) {
      const da = ((j + 0.5) / n - 0.5) * 1.5 + (R() - 0.5) * 0.3,
        fx = q.x + Math.sin(q.a + da) * q.rl * 0.98,
        fy = q.y - Math.cos(q.a + da) * q.rl * 0.98;
      head(p, fx + Math.sin(q.a + da) * 2 * u, fy - Math.cos(q.a + da) * 2 * u, Math.max(1, (2.6 + 0.8 * R()) * u), M.FLOWER, yellow ? M.STALK : 0);
    }
  }
  cork(p, H, seed, u, 0.05);
  return p.img({ [M.LEAF]: rampHex("#628a52"), [M.CAP]: rampHex("#e4dcb4"), [M.WOOD]: rampHex("#7a6a58"), [M.FLOWER]: rampHex(yellow ? "#f0cc40" : "#b03a5c"), [M.STALK]: rampHex("#c8702a") }, seed);
}
