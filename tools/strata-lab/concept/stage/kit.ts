// Things to stand on the stage: trees in many shapes, grasses, walkers, lamps, small animals. Each
// call grows its own; nothing is copied.
import type { MeshData } from "../models/types";
import { Mesh, add, along, at as limbAt, clamp, cross, dot, hex, lerp, mix, mul, norm, rng, smooth, sub, tone, tube } from "../models/mesh";
import type { Limb, V3 } from "../models/mesh";
import type { Cast } from "./stage";
import { rgb } from "./stage";

const TAU = Math.PI * 2,
  deg = Math.PI / 180;
type Rand = () => number;
/** A colour along a list of them, t from 0 to 1. */
export const ramp = (cs: V3[], t: number): V3 => {
  const x = clamp(t) * (cs.length - 1),
    i = Math.min(cs.length - 2, Math.floor(x));
  return cs.length === 1 ? cs[0] : mix(cs[i], cs[i + 1], x - i);
};
export const onSphere = (R: Rand): V3 => {
  const y = R() * 2 - 1,
    a = R() * TAU,
    r = Math.sqrt(1 - y * y);
  return [Math.cos(a) * r, y, Math.sin(a) * r];
};
const azel = (az: number, el: number): V3 => [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)];

/** One leaf (or a spray of them, far off): a lozenge about p, `size` long, facing n, lit as `lit`. */
export function leaf(m: Mesh, p: V3, n: V3, lit: V3, size: number, c: V3, open: number, R: Rand, wide = 0.55) {
  const l = norm(cross(n, onSphere(R))),
    w = cross(n, l),
    a = m.v(along(p, l, size), c, lit, 1, open),
    b = m.v(along(p, w, size * wide), c, lit, 1, open),
    d = m.v(along(p, l, -size), tone(c, 0.9), lit, 1, open),
    e = m.v(along(p, w, -size * wide), c, lit, 1, open);
  m.quad(a, b, d, e);
}
/** A mass of leaves: an ellipsoid of lozenges round a dark core. Lit partly as its own ball, partly
 * as part of the crown about `heart`. */
export function leaves(m: Mesh, c: V3, r: V3, o: { size: number; cols: V3[]; R: Rand; heart?: V3; cover?: number; accent?: V3; accentShare?: number; top?: number; low?: number }) {
  const { R, size } = o,
    area = 4 * Math.PI * ((r[0] * r[1]) ** 1.6 / 3 + (r[0] * r[2]) ** 1.6 / 3 + (r[1] * r[2]) ** 1.6 / 3) ** (1 / 1.6),
    n = Math.ceil((area / (1.1 * size * size)) * (o.cover ?? 1.15)),
    heart = o.heart ?? c,
    lo = o.low ?? c[1] - r[1],
    hi = o.top ?? c[1] + r[1];
  // the core
  const core: number[][] = [],
    dark = tone(o.cols[0], 0.75);
  for (let j = 0; j <= 5; j++) {
    const ring: number[] = [],
      t = (j / 5) * Math.PI;
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * TAU,
        d: V3 = [Math.sin(t) * Math.cos(a), -Math.cos(t), Math.sin(t) * Math.sin(a)];
      ring.push(m.v([c[0] + d[0] * r[0] * 0.74, c[1] + d[1] * r[1] * 0.7, c[2] + d[2] * r[2] * 0.74], dark, d, 0.8, 0.25));
    }
    core.push(ring);
  }
  for (let j = 0; j < 5; j++) for (let k = 0; k < 9; k++) m.quad(core[j][k], core[j][(k + 1) % 9], core[j + 1][(k + 1) % 9], core[j + 1][k]);
  for (let i = 0; i < n; i++) {
    const d = onSphere(R),
      q = 1 - 0.3 * R() ** 2 + 0.1 * R(),
      p: V3 = [c[0] + d[0] * r[0] * q, c[1] + d[1] * r[1] * q, c[2] + d[2] * r[2] * q],
      out = norm([d[0] / r[0], d[1] / r[1], d[2] / r[2]]),
      lit = norm(add(add(mul(out, 0.6), mul(norm(sub(p, heart)), 0.6)), [0, 0.2, 0])),
      face = norm(add(out, mul(onSphere(R), 0.8))),
      h = clamp((p[1] - lo) / Math.max(0.1, hi - lo)),
      cc = o.accent && R() < (o.accentShare ?? 0.1) ? o.accent : ramp(o.cols, 0.18 + 0.4 * h + 0.25 * (d[1] * 0.5 + 0.5) + (R() - 0.5) * 0.4);
    leaf(m, p, face, lit, size * (0.7 + 0.6 * R()), tone(cc, 0.92 + 0.16 * R()), clamp(0.45 + 0.55 * h * 0.6 + 0.35 * (d[1] * 0.5 + 0.5)), R);
  }
}

export interface Kind {
  /** Height (m), low to high. */
  h: [number, number];
  /** Trunk radius as a share of the height. */
  girth: number;
  bark: string[];
  /** Crown radius and where it starts, as shares of the height. */
  spread: number;
  first: number;
  form: "round" | "layers" | "cone" | "column" | "weep" | "pads" | "bare";
  limbs: number;
  crook: number;
  lean: number;
  /** Leaf colours, dark to light, and one that turns up among them. */
  leaf: string[];
  accent?: string;
  accentShare?: number;
  size?: number;
  stems?: number;
}
export const KINDS: Record<string, Kind> = {
  oak: { h: [7, 10], girth: 0.055, bark: ["#4a3b2c", "#6e5a42", "#7f7a4a"], spread: 0.55, first: 0.3, form: "round", limbs: 9, crook: 1, lean: 5, leaf: ["#2f4420", "#55702a", "#8a9c3a", "#b8b84a"], accent: "#c89a3a", accentShare: 0.05 },
  beech: { h: [9, 13], girth: 0.036, bark: ["#7b7a72", "#a3a196"], spread: 0.4, first: 0.28, form: "layers", limbs: 14, crook: 0.4, lean: 3, leaf: ["#7a3a18", "#b8641e", "#dc8f2c", "#f0b850"] },
  maple: { h: [5, 7.5], girth: 0.034, bark: ["#4e4038", "#75645a"], spread: 0.42, first: 0.3, form: "round", limbs: 10, crook: 0.6, lean: 5, leaf: ["#7a1a14", "#b52a1c", "#dc4a26", "#f2803a"], accent: "#f6b048", accentShare: 0.08 },
  birch: { h: [8, 12], girth: 0.016, bark: ["#efeae0", "#d8d2c6", "#efeae0", "#3a3430"], spread: 0.2, first: 0.35, form: "weep", limbs: 12, crook: 0.5, lean: 7, leaf: ["#a8841c", "#d8b02c", "#f0d050", "#f8e688"], size: 0.1 },
  willow: { h: [6, 8.5], girth: 0.06, bark: ["#5a4c3a", "#7e6e54"], spread: 0.55, first: 0.4, form: "weep", limbs: 12, crook: 1, lean: 10, leaf: ["#5a7238", "#86a04a", "#b4c468", "#d6dc8c"], size: 0.11 },
  pine: { h: [9, 14], girth: 0.026, bark: ["#5a4234", "#a05c34", "#cc7a40"], spread: 0.3, first: 0.62, form: "pads", limbs: 8, crook: 1.1, lean: 9, leaf: ["#1e3c30", "#2f5a44", "#4a7a56", "#6c9464"], size: 0.12 },
  larch: { h: [9, 14], girth: 0.02, bark: ["#5c4436", "#7c5c46"], spread: 0.2, first: 0.12, form: "cone", limbs: 60, crook: 0.2, lean: 2, leaf: ["#9a6a14", "#d09420", "#ecb83a", "#f8d870"], size: 0.12 },
  poplar: { h: [11, 15], girth: 0.018, bark: ["#6e6a5c", "#94907e"], spread: 0.11, first: 0.1, form: "column", limbs: 22, crook: 0.15, lean: 2, leaf: ["#5e7a26", "#90a838", "#c4cc54", "#e8e07c"] },
  cherry: { h: [4.5, 6.5], girth: 0.04, bark: ["#4a3434", "#7a5650"], spread: 0.55, first: 0.3, form: "round", limbs: 8, crook: 1.1, lean: 8, leaf: ["#b86a8a", "#e09ab4", "#f4c4d2", "#fff0f2"], size: 0.13 },
  rowan: { h: [4, 6], girth: 0.024, bark: ["#6a6258", "#8a8478"], spread: 0.36, first: 0.28, form: "round", limbs: 8, crook: 0.6, lean: 6, leaf: ["#4a5a24", "#7c8a34", "#b48a30", "#d8a040"], accent: "#e0301c", accentShare: 0.16, stems: 3 },
  blue: { h: [6, 10], girth: 0.018, bark: ["#4a443e", "#6a625a"], spread: 0.24, first: 0.04, form: "cone", limbs: 70, crook: 0.1, lean: 1, leaf: ["#24444a", "#3e6a70", "#6a969a", "#9cc0bc"], size: 0.13 },
  dead: { h: [6, 10], girth: 0.04, bark: ["#8a8278", "#b4aca0"], spread: 0.42, first: 0.3, form: "bare", limbs: 9, crook: 1.4, lean: 8, leaf: ["#000000"] },
};

/** A tree of a kind. `dist`: metres from the camera (leaves are made coarser far off). */
export function tree(k: Kind, seed: number, dist = 30, o: { h?: number; leaf?: string[]; full?: number } = {}): MeshData[] {
  const R = rng(seed * 7919 + 13),
    wood = new Mesh("bark"),
    fol = new Mesh("foliage"),
    h = o.h ?? lerp(k.h[0], k.h[1], R()),
    bark = k.bark.map(hex),
    shift = (R() - 0.5) * 0.24,
    cols = (o.leaf ?? k.leaf).map((c) => tone(hex(c), 1 + shift)),
    accent = k.accent ? hex(k.accent) : undefined,
    size = Math.max(dist < 26 ? Math.min(k.size ?? 0.16, 0.055 + dist * 0.0042) : k.size ?? 0.16, dist * 0.0032),
    sides = dist < 30 ? 14 : dist < 80 ? 9 : 6,
    spread = k.spread * h * (0.85 + 0.35 * R()),
    girth = k.girth * h * (0.85 + 0.4 * R()),
    stems = k.stems ? 1 + Math.floor(R() * k.stems) : 1,
    full = o.full ?? 0.85 + 0.3 * R();
  const barkAt = (i: number, side: number, p: V3): V3 => {
    const n = Math.sin(side * 5.1 + p[1] * 1.7 + seed) * 0.5 + Math.sin(p[1] * 6.3 + side * 2.1) * 0.3;
    if (k === KINDS.birch) return Math.sin(p[1] * 9.1 + side * 1.9 + Math.sin(p[1] * 3.3) * 4) > 0.8 ? bark[3] : ramp(bark.slice(0, 2), 0.5 + n * 0.5);
    if (k === KINDS.pine) return ramp(bark, smooth(0.15, 0.6, p[1] / h) + n * 0.15);
    return tone(ramp(bark, 0.45 + n * 0.5), 0.95 + 0.1 * R());
  };
  for (let st = 0; st < stems; st++) {
    const leanAz = R() * TAU,
      lean = (k.lean * (0.3 + R()) + (stems > 1 ? 14 : 0)) * deg,
      top = h * (k.form === "round" ? 0.72 : k.form === "weep" && k.spread > 0.4 ? 0.7 : 0.97) * (st ? 0.7 + 0.25 * R() : 1),
      N = 12,
      T: Limb = { p: [], r: [], w: [] },
      wa = R() * TAU,
      wb = R() * TAU;
    for (let i = 0; i <= N; i++) {
      const s = i / N,
        y = s * top,
        off = Math.tan(lean) * y * (1 - 0.35 * s),
        c = k.crook * h * 0.028 * smooth(0, 0.3, s);
      T.p.push([Math.cos(leanAz) * off + Math.sin(s * 5 + wa) * c, y - (i ? 0 : 0.4), Math.sin(leanAz) * off + Math.sin(s * 6.3 + wb) * c]);
      T.r.push(((girth / Math.sqrt(stems)) * (1 - s) ** 0.75 + 0.012 * h * 0.3) * (1 + 0.9 * Math.exp((-s * h) / (girth * 2.2))));
      T.w.push(0.2 * s);
    }
    tube(wood, T, sides, barkAt, { lobes: (i) => (i < 3 ? 0.28 - i * 0.1 : 0) });
    const heart: V3 = [T.p[N][0] * 0.8, h * lerp(k.first, 1, 0.45), T.p[N][2] * 0.8],
      low = h * k.first * 0.9,
      M = Math.round((k.limbs / Math.sqrt(stems)) * (0.8 + 0.4 * R()));
    for (let i = 0; i < M; i++) {
      const t = (i + 0.3 + 0.5 * R()) / M,
        s = k.form === "round" ? lerp(k.first, 0.98, t ** 0.9) / 0.98 : lerp(k.first, 0.97, t),
        b = limbAt(T, s),
        az = i * 2.4 + (R() - 0.5) * 1.2,
        prof = { round: 0.75 + 0.35 * Math.sin(t * 2.6), layers: (1 - t * 0.75) * (0.7 + 0.5 * R()), cone: (1 - t) ** 0.85 + 0.06, column: 0.7 + 0.3 * Math.sin(t * 3), weep: 0.9 - 0.35 * t, pads: 0.6 + 0.6 * R(), bare: 0.9 - 0.5 * t }[k.form],
        L = spread * prof * (0.85 + 0.3 * R()),
        el = { round: lerp(18, 75, t), layers: lerp(12, 38, t), cone: lerp(-14, 24, t), column: 62, weep: lerp(35, 70, t), pads: lerp(8, 45, t), bare: lerp(20, 60, t) }[k.form] * deg + (R() - 0.5) * 0.3,
        bend = { round: 0.25, layers: -0.12, cone: 0.2, column: 0.3, weep: -0.9, pads: 0.35, bare: 0.3 }[k.form],
        n = 6,
        l: Limb = { p: [b.p], r: [b.r * (k.form === "cone" ? 0.3 : 0.62)], w: [b.w] };
      let dir = azel(az, el),
        p = b.p;
      for (let j = 1; j <= n; j++) {
        dir = norm(add(dir, add([0, bend / n, 0], mul(onSphere(R), 0.16 * k.crook))));
        p = add(p, mul(dir, L / n));
        l.p.push(p);
        l.r.push(Math.max(0.008, l.r[0] * (1 - j / n) ** 0.8 + 0.006));
        l.w.push(0.2 + (0.6 * j) / n);
      }
      if (k.form !== "cone" || dist < 40) tube(wood, l, Math.max(4, sides - 5), barkAt);
      if (k.form === "bare") {
        for (let j = 0; j < 4; j++) {
          const q = limbAt(l, 0.35 + 0.18 * j + 0.1 * R()),
            tw: Limb = { p: [q.p], r: [q.r * 0.6], w: [0.4] };
          let d = norm(add(q.t, mul(onSphere(R), 0.9))),
            pp = q.p;
          for (let e = 1; e < 5; e++) {
            d = norm(add(d, add(mul(onSphere(R), 0.35), [0, 0.12, 0])));
            pp = add(pp, mul(d, (L * 0.4) / 4));
            tw.p.push(pp);
            tw.r.push(Math.max(0.006, tw.r[0] * (1 - e / 4)));
            tw.w.push(0.6);
          }
          tube(wood, tw, 4, barkAt);
        }
        continue;
      }
      const put = (c: V3, r: V3, cover = 1.1) => leaves(fol, c, r, { size, cols, R, heart, cover: cover * full, accent, accentShare: k.accentShare, low, top: h });
      if (k.form === "round") {
        const br = spread * 0.36 * (0.75 + 0.5 * R());
        put(add(p, [0, br * 0.15, 0]), [br, br * 0.72, br]);
        for (let j = 0; j < 2; j++) {
          const q = limbAt(l, 0.5 + 0.3 * R()).p,
            d = onSphere(R),
            r2 = br * (0.5 + 0.35 * R());
          put([q[0] + d[0] * br * 0.7, q[1] + Math.abs(d[1]) * br * 0.7, q[2] + d[2] * br * 0.7], [r2, r2 * 0.7, r2]);
        }
      } else if (k.form === "layers" || k.form === "pads") {
        const br = (k.form === "pads" ? spread * 0.5 : L * 0.52) * (0.75 + 0.5 * R()),
          q = limbAt(l, k.form === "pads" ? 0.95 : 0.62).p,
          f = k.form === "pads" ? 0.34 : 0.2;
        put(q, [br, br * f, br * (0.7 + 0.3 * R())]);
        if (k.form === "pads" || L > spread * 0.6) put(add(limbAt(l, 1).p, [0, br * 0.1, 0]), [br * 0.6, br * f * 0.7, br * 0.6]);
      } else if (k.form === "column") {
        const br = spread * 0.55 * (0.65 + 0.7 * R());
        put(limbAt(l, 0.6 + 0.4 * R()).p, [br, br * (1.6 + 1.1 * R()), br]);
      } else if (k.form === "cone") {
        // sprays along a bough, drooping at the edges
        const cnt = Math.ceil(((L * L * 2.6) / (size * size)) * 0.62 * full);
        for (let j = 0; j < cnt; j++) {
          const u = 0.12 + 0.88 * Math.sqrt(R()),
            q = limbAt(l, u),
            side = (R() - 0.5) * L * 0.95 * (1.2 - u),
            sd = norm(cross(q.t, [0, 1, 0])),
            pp: V3 = [q.p[0] + sd[0] * side, q.p[1] - Math.abs(side) * 0.35 - R() * 0.12, q.p[2] + sd[2] * side],
            lit = norm(add(mul(norm([pp[0] - heart[0], 0, pp[2] - heart[2]]), 0.8), [0, 0.65, 0]));
          leaf(fol, pp, norm(add([0, 1, 0], mul(onSphere(R), 0.7))), lit, size * (0.8 + 0.6 * R()), ramp(cols, 0.1 + 0.65 * u + 0.35 * (R() - 0.3)), 0.35 + 0.65 * u, R, 0.45);
        }
      } else {
        // hanging hair of leaves
        const strands = Math.ceil(lerp(16, 5, clamp(dist / 120)) * (k.spread > 0.4 ? 2.2 : 1) * full);
        for (let j = 0; j < strands; j++) {
          const q = limbAt(l, 0.3 + 0.7 * R()),
            a = R() * TAU,
            rr = spread * 0.16 * R(),
            x = q.p[0] + Math.cos(a) * rr,
            z = q.p[2] + Math.sin(a) * rr,
            len = Math.min(q.p[1] - 0.35, h * (k.spread > 0.4 ? 0.42 : 0.17) * (0.5 + 0.8 * R())),
            c = ramp(cols, 0.2 + 0.7 * R()),
            step = size * 1.05;
          for (let y = 0; y < len; y += step) {
            const f = y / len,
              pp: V3 = [x + Math.sin(f * 2 + a) * 0.12 + (R() - 0.5) * size * 1.6, q.p[1] - y + 0.1, z + Math.cos(f * 2 + a) * 0.12 + (R() - 0.5) * size * 1.6],
              lit = norm(add(mul(norm([pp[0] - heart[0], (pp[1] - heart[1]) * 0.6, pp[2] - heart[2]]), 1), [0, 0.35, 0]));
            leaf(fol, pp, norm([Math.cos(a) + (R() - 0.5), 0.3, Math.sin(a) + (R() - 0.5)]), lit, size * (1.25 - 0.4 * f), tone(mix(c, cols[cols.length - 1], f * 0.35), 0.9 + 0.2 * R()), 0.55 + 0.45 * f, R, 0.4);
          }
        }
      }
    }
  }
  return [wood.done(dist < 30), fol.done()];
}

/** Grass over a stretch of ground, in tufts of a few blades, coloured by `colour` (or none there).
 * Denser and finer near the camera. `flower`: a colour for a head on it, now and then. */
export function grass(s: Cast, seed: number, n: number, area: { x: [number, number]; z: [number, number] }, at: (x: number, z: number, R: Rand) => { c: V3 | string; h: number; flower?: string; dense?: number } | null, reach = 90) {
  const R = rng(seed),
    m = new Mesh("foliage", true),
    cam = s.stage.camera.at;
  for (let i = 0; i < n; i++) {
    const x = lerp(area.x[0], area.x[1], R()),
      z = lerp(area.z[0], area.z[1], R()),
      d = Math.hypot(x - cam[0], z - cam[2]);
    if (R() > (1 - d / reach) ** 1.3 || d > reach) continue;
    const g = at(x, z, R);
    if (!g || R() > (g.dense ?? 1)) continue;
    const y = s.ground(x, z),
      c = rgb(g.c as V3),
      w = Math.max(0.018, d * 0.0011),
      blades = d < 14 ? 6 : 4;
    for (let b = 0; b < blades; b++) {
      const a = R() * TAU,
        hh = g.h * (0.55 + 0.7 * R()),
        ox = Math.cos(a) * 0.09,
        oz = Math.sin(a) * 0.09,
        bend = hh * (0.2 + 0.4 * R()),
        fa = R() * TAU,
        wx = Math.cos(fa) * w,
        wz = Math.sin(fa) * w,
        nn = norm([Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35]),
        c1 = tone(c, 0.85 + 0.35 * R()),
        root = tone(c, 0.7),
        p0 = m.v([x + ox - wx, y - 0.02, z + oz - wz], root, nn, 0, 0.5),
        p1 = m.v([x + ox + wx, y - 0.02, z + oz + wz], root, nn, 0, 0.5),
        p2 = m.v([x + ox * 2 + Math.cos(a) * bend, y + hh, z + oz * 2 + Math.sin(a) * bend], tone(c1, 1.12), nn, 1, 1);
      m.tri(p0, p1, p2);
    }
    if (g.flower) {
      const p: V3 = [x, y + g.h * (0.9 + 0.4 * R()), z],
        r = Math.max(0.03, d * 0.0015) * (0.8 + 0.5 * R()),
        fc = tone(rgb(g.flower), 0.9 + 0.2 * R());
      if (d < 22) {
        // (petals round a middle)
        const u = norm(add([0, 0.9, 0.5], mul(onSphere(R), 0.5))),
          e = norm(cross(u, [1, 0, 0.1])),
          f = cross(u, e),
          mid = m.v(p, hex("#f0d070"), [0, 1, 0], 1, 1);
        for (let q = 0; q < 5; q++) {
          const at2 = (a: number, k: number) => m.v(along(p, e, Math.cos(a) * r * k, f, Math.sin(a) * r * k), fc, [0, 1, 0], 1, 1),
            a = (q / 5) * TAU;
          m.quad(mid, at2(a - 0.45, 0.8), at2(a, 1.25), at2(a + 0.45, 0.8));
        }
      } else
      for (let q = 0; q < 4; q++) leaf(m, add(p, mul(onSphere(R), q * 0.16)), norm(add([0, 0.8, 0.4], mul(onSphere(R), 0.6))), [0, 1, 0], r, fc, 1, R, 0.8);
    }
  }
  s.add(m.done());
}

/** A smooth body along a line of points with a radius at each (its height over its width in `tall`). */
export function loft(m: Mesh, pts: [number, number, number, number][], c: (s: number, k: number, up: number) => V3, sides = 10) {
  const n = pts.length,
    fine: V3[] = [],
    rad: number[] = [];
  // (Catmull-Rom through the points.)
  for (let i = 0; i < n - 1; i++)
    for (let j = 0; j < 4; j++) {
      const t = j / 4,
        g = (o: number) => pts[clamp(i + o, 0, n - 1)],
        f = (k: number) => 0.5 * (2 * g(0)[k] + (g(1)[k] - g(-1)[k]) * t + (2 * g(-1)[k] - 5 * g(0)[k] + 4 * g(1)[k] - g(2)[k]) * t * t + (3 * g(0)[k] - g(-1)[k] - 3 * g(1)[k] + g(2)[k]) * t ** 3);
      fine.push([f(0), f(1), f(2)]);
      rad.push(Math.max(0.004, f(3)));
    }
  fine.push([pts[n - 1][0], pts[n - 1][1], pts[n - 1][2]]);
  rad.push(pts[n - 1][3]);
  const N = fine.length;
  tube(m, { p: fine, r: rad, w: fine.map(() => 0) }, sides, (i, k, p) => c(i / (N - 1), k, p[1] - fine[i][1]), { capStart: true });
}
/** A cone from a to b. */
export function cone(m: Mesh, a: V3, r: number, b: V3, c: V3, sides = 7) {
  tube(m, { p: [a, b], r: [r, 0.001], w: [0, 0] }, sides, () => c);
}
/** A ball (or egg). */
export function ball(m: Mesh, c: V3, r: V3 | number, col: V3 | ((d: V3) => V3), seg = 10) {
  const q = typeof r === "number" ? ([r, r, r] as V3) : r,
    rows = Math.max(5, Math.round(seg * 0.7)),
    ids: number[][] = [];
  for (let j = 0; j <= rows; j++) {
    const t = (j / rows) * Math.PI,
      ring: number[] = [];
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * TAU,
        d: V3 = [Math.sin(t) * Math.cos(a), -Math.cos(t), Math.sin(t) * Math.sin(a)];
      ring.push(m.v([c[0] + d[0] * q[0], c[1] + d[1] * q[1], c[2] + d[2] * q[2]], typeof col === "function" ? col(d) : col, norm([d[0] / q[0], d[1] / q[1], d[2] / q[2]])));
    }
    ids.push(ring);
  }
  for (let j = 0; j < rows; j++) for (let k = 0; k < seg; k++) m.quad(ids[j][k], ids[j][(k + 1) % seg], ids[j + 1][(k + 1) % seg], ids[j + 1][k]);
}
/** A box about c, turned about y. */
export function box(m: Mesh, c: V3, s: V3, col: V3, turn = 0, tilt = 0) {
  const ca = Math.cos(turn),
    sa = Math.sin(turn),
    ct = Math.cos(tilt),
    st = Math.sin(tilt),
    w = (v: V3): V3 => {
      const x = v[0] * ct - v[1] * st,
        y = v[0] * st + v[1] * ct;
      return [x * ca + v[2] * sa, y, -x * sa + v[2] * ca];
    };
  for (const [n, u, v] of [
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    [[-1, 0, 0], [0, 1, 0], [0, 0, 1]],
    [[0, 1, 0], [1, 0, 0], [0, 0, 1]],
    [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
    [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
    [[0, 0, -1], [1, 0, 0], [0, 1, 0]],
  ] as V3[][]) {
    const f = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => m.v(add(c, w([((n[0] + u[0] * a + v[0] * b) * s[0]) / 2, ((n[1] + u[1] * a + v[1] * b) * s[1]) / 2, ((n[2] + u[2] * a + v[2] * b) * s[2]) / 2])), col, w(n)));
    m.quad(f[0], f[1], f[2], f[3]);
  }
}

/** A walker in a hooded cloak, 1.75 m, facing +x. `light`: a lantern held out. */
export function walker(seed: number, o: { cloak: string; pack?: boolean; staff?: boolean; light?: boolean; step?: number; look?: number } = { cloak: "#a8402c" }): MeshData[] {
  const R = rng(seed + 5),
    m = new Mesh("solid"),
    c = hex(o.cloak),
    dark = tone(c, 0.62),
    leather = hex("#5e4430"),
    st = o.step ?? 0.24,
    seg = 18,
    out: MeshData[] = [];
  for (const [z, x] of [[0.09, st], [-0.09, -st]]) {
    loft(m, [[x * 0.3, 0.75, z, 0.085], [x * 0.8, 0.4, z, 0.07], [x, 0.09, z, 0.06], [x + 0.02, 0.04, z, 0.06]], () => hex("#3a3029"), 7);
    ball(m, [x + 0.06, 0.05, z], [0.13, 0.06, 0.065], hex("#2c2420"), 8);
  }
  // the cloak: a bell with folds, swung back
  const rings: number[][] = [],
    prof: [number, number, number][] = [[0.3, 0.36, -0.1], [0.55, 0.31, -0.07], [0.85, 0.26, -0.03], [1.1, 0.235, 0], [1.3, 0.21, 0.01], [1.42, 0.13, 0.02], [1.48, 0.09, 0.03]];
  prof.forEach(([y, r, dx], j) => {
    const ring: number[] = [];
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * TAU,
        f = 1 + (0.16 * Math.sin(a * 5 + seed) + 0.07 * Math.sin(a * 9)) * Math.max(0, 1 - j / 4),
        x = Math.cos(a) * r * f * (Math.cos(a) < 0 ? 1.12 : 0.95) + dx,
        z = Math.sin(a) * r * f;
      ring.push(m.v([x, y + (j === 0 ? 0.05 * Math.sin(a * 3 + seed) : 0), z], mix(dark, c, clamp(0.35 + j * 0.16 + 0.35 * Math.sin(a * 5 + seed))), norm([Math.cos(a), 0.25, Math.sin(a)])));
    }
    rings.push(ring);
  });
  for (let j = 0; j < rings.length - 1; j++) for (let k = 0; k < seg; k++) m.quad(rings[j][k], rings[j][(k + 1) % seg], rings[j + 1][(k + 1) % seg], rings[j + 1][k]);
  // the hood, its point falling back, and a face in its shade
  const up = o.look ?? 0;
  loft(m, [[0.13, 1.6 + up * 0.05, 0, 0.115], [0.04, 1.62, 0, 0.165], [-0.06, 1.64, 0, 0.15], [-0.16, 1.6, 0, 0.08], [-0.26, 1.5, 0, 0.02]], (s) => mix(c, dark, s * 0.6), 12);
  ball(m, [0.13, 1.59 + up * 0.05, 0], [0.07, 0.1, 0.085], hex("#c99a78"), 10);
  if (o.pack !== false) {
    ball(m, [-0.33, 1.08, 0], [0.16, 0.27, 0.2], (d) => tone(leather, 0.85 + 0.25 * d[1]), 12);
    tube(m, { p: [[-0.31, 1.42, -0.26], [-0.31, 1.42, 0.26]], r: [0.085, 0.085], w: [0, 0] }, 10, () => hex(["#b8a06a", "#7a8a9a", "#a06848", "#8a9458"][Math.floor(R() * 4)]), { capStart: true });
  }
  if (o.staff) tube(m, { p: [[0.42, 0, -0.26], [0.36, 1.0, -0.24], [0.33, 1.9, -0.25]], r: [0.016, 0.018, 0.022], w: [0, 0, 0] }, 6, () => hex("#6e5236"), { capStart: true });
  if (o.staff || o.light) loft(m, [[0.05, 1.28, o.staff ? -0.18 : 0.18, 0.06], [0.22, 1.12, o.staff ? -0.24 : 0.24, 0.05], [0.37, 1.16, o.staff ? -0.24 : 0.24, 0.035]], () => dark, 7);
  if (o.light) {
    const e = new Mesh("emissive");
    ball(e, [0.4, 0.97, 0.24], [0.055, 0.075, 0.055], hex("#ffb84a"), 8);
    out.push(e.done());
    cone(m, [0.4, 1.06, 0.24], 0.075, [0.4, 1.14, 0.24], hex("#3a3028"));
  }
  out.push(m.done());
  return out;
}

/** A bird on the wing, facing +x, wings raised by `beat` (-1 to 1). */
export function bird(c: string, span: number, beat: number): MeshData {
  const m = new Mesh("solid"),
    k = hex(c),
    u: V3 = [0, 1, 0];
  loft(m, [[-0.2 * span, 0, 0, 0.012 * span], [-0.05 * span, 0, 0, 0.05 * span], [0.1 * span, 0.01 * span, 0, 0.04 * span], [0.2 * span, 0.02 * span, 0, 0.012 * span]], () => k, 7);
  for (const z of [1, -1]) {
    const p = [m.v([0.08 * span, 0.02 * span, 0], k, u), m.v([-0.08 * span, 0.02 * span, 0], k, u), m.v([0.1 * span, 0.16 * span * beat, 0.24 * span * z], k, u), m.v([-0.05 * span, 0.15 * span * beat, 0.26 * span * z], k, u), m.v([-0.02 * span, 0.12 * span * beat, 0.5 * span * z], tone(k, 0.8), u)];
    m.quad(p[0], p[2], p[3], p[1]);
    m.tri(p[2], p[4], p[3]);
  }
  return m.done();
}

/** Small animals, facing +x, about life size. */
export const animals: Record<string, (seed: number) => MeshData[]> = {
  fox() {
    const m = new Mesh("solid"),
      red = hex("#c8602a"),
      white = hex("#f0e6d8"),
      black = hex("#2a201c");
    loft(m, [[-0.32, 0.36, 0, 0.09], [-0.15, 0.38, 0, 0.115], [0.1, 0.38, 0, 0.12], [0.26, 0.42, 0, 0.1], [0.38, 0.54, 0, 0.075], [0.46, 0.6, 0, 0.085], [0.54, 0.58, 0, 0.06], [0.66, 0.54, 0, 0.018]], (s, _, up) => (up < -0.03 && s > 0.45 ? white : red), 12);
    loft(m, [[-0.3, 0.38, 0, 0.04], [-0.48, 0.3, 0, 0.09], [-0.7, 0.24, 0.02, 0.1], [-0.88, 0.27, 0.04, 0.05], [-0.96, 0.3, 0.05, 0.008]], (s) => (s > 0.72 ? white : red), 10);
    for (const [x, z, f] of [[0.24, 0.07, 0.05], [0.22, -0.07, -0.05], [-0.24, 0.07, -0.06], [-0.22, -0.07, 0.04]]) loft(m, [[x, 0.36, z, 0.05], [x + f * 0.5, 0.2, z, 0.028], [x + f, 0.03, z, 0.022]], (s) => (s > 0.45 ? black : red), 7);
    for (const z of [0.05, -0.05]) cone(m, [0.44, 0.66, z], 0.035, [0.43, 0.77, z * 1.3], black);
    ball(m, [0.67, 0.54, 0], 0.018, black, 6);
    return [m.done()];
  },
  hare() {
    const m = new Mesh("solid"),
      c = hex("#a08258"),
      pale = hex("#e8dcc4");
    loft(m, [[-0.2, 0.17, 0, 0.07], [-0.1, 0.2, 0, 0.115], [0.04, 0.24, 0, 0.1], [0.14, 0.36, 0, 0.07], [0.21, 0.43, 0, 0.066], [0.3, 0.41, 0, 0.025]], (_, __, up) => (up < -0.05 ? pale : c), 10);
    for (const z of [0.03, -0.03]) loft(m, [[0.18, 0.47, z, 0.018], [0.13, 0.6, z * 1.8, 0.028], [0.1, 0.72, z * 2, 0.008]], (s) => (s > 0.8 ? hex("#3a2c20") : c), 6);
    for (const z of [0.06, -0.06]) (loft(m, [[-0.1, 0.12, z, 0.07], [0.02, 0.03, z, 0.03]], () => c, 6), loft(m, [[0.1, 0.24, z, 0.03], [0.13, 0.02, z, 0.02]], () => c, 6));
    ball(m, [-0.24, 0.2, 0], 0.045, pale, 7);
    return [m.done()];
  },
  owl() {
    const m = new Mesh("solid"),
      c = hex("#b8a488"),
      pale = hex("#efe6d4");
    loft(m, [[0, 0, 0, 0.04], [0, 0.12, 0, 0.12], [0.01, 0.26, 0, 0.13], [0.02, 0.4, 0, 0.12], [0.02, 0.48, 0, 0.06]], (_, k) => (k % 12 < 3 || k % 12 > 9 ? pale : c), 12);
    const e = new Mesh("emissive");
    for (const z of [0.05, -0.05]) (ball(m, [0.1, 0.4, z], [0.035, 0.055, 0.055], pale, 8), ball(e, [0.135, 0.4, z], 0.018, hex("#c88a20"), 6));
    cone(m, [0.12, 0.37, 0], 0.014, [0.155, 0.34, 0], hex("#3a3024"));
    return [m.done(), e.done()];
  },
  heron() {
    const m = new Mesh("solid"),
      g = hex("#8c9aa6"),
      pale = hex("#e8ebe8"),
      dark = hex("#2c3640");
    loft(m, [[-0.42, 0.72, 0, 0.02], [-0.24, 0.78, 0, 0.09], [0, 0.88, 0, 0.12], [0.14, 0.98, 0, 0.075], [0.2, 1.1, 0, 0.04], [0.12, 1.22, 0, 0.032], [0.18, 1.36, 0, 0.032], [0.27, 1.4, 0, 0.042], [0.36, 1.39, 0, 0.018], [0.56, 1.36, 0, 0.005]], (s) => (s < 0.42 ? g : s < 0.86 ? pale : hex("#d8a040")), 10);
    loft(m, [[0.26, 1.43, 0, 0.018], [0.12, 1.44, 0, 0.012], [0.0, 1.38, 0, 0.004]], () => dark, 5);
    for (const [z, x] of [[0.04, 0.05], [-0.04, -0.03]]) loft(m, [[0, 0.8, z, 0.022], [x * 0.2, 0.42, z, 0.013], [x, 0, z, 0.012]], () => hex("#a08850"), 5);
    return [m.done()];
  },
  boar() {
    const m = new Mesh("solid"),
      c = hex("#4a3c34");
    loft(m, [[-0.55, 0.62, 0, 0.12], [-0.3, 0.64, 0, 0.24], [0, 0.68, 0, 0.27], [0.28, 0.72, 0, 0.27], [0.5, 0.62, 0, 0.19], [0.68, 0.5, 0, 0.11], [0.84, 0.42, 0, 0.065]], (s, _, up) => tone(c, up > 0.15 ? 0.7 : 1.1 - s * 0.1), 12);
    for (const [x, z] of [[0.3, 0.13], [0.36, -0.13], [-0.36, 0.13], [-0.42, -0.13]]) loft(m, [[x, 0.55, z, 0.09], [x + 0.02, 0.28, z, 0.045], [x, 0.02, z, 0.035]], () => tone(c, 0.75), 7);
    for (const z of [0.1, -0.1]) (cone(m, [0.46, 0.76, z], 0.05, [0.42, 0.92, z * 1.3], tone(c, 0.7)), cone(m, [0.74, 0.42, z * 0.7], 0.014, [0.78, 0.53, z * 0.9], hex("#e8e0d0")));
    return [m.done()];
  },
};
void dot;
