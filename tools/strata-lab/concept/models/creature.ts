// Animals. A creature is posed by rule, not drawn in one stance: `gait` says what it is doing and
// `phase` (0 to 1) where it is in the stride, so a rig that wants it to move asks for it again each
// frame with the phase run on. Feet are placed first and the legs solved to reach them, so a foot
// on the ground stays on the ground through its stride.

import { Mesh, type Limb, type V3, UP, along, clamp, cross, hex, lerp, mix, norm, rng, smooth, sub, tone, tube } from "./mesh";
import { hash, num } from "./tree";
import type { MeshData, Model, Params } from "./types";

export type Ring = { c: V3; w: number; h: number; col?: V3 };

let FINE = 1;
/** Every model that lofts says how fine before it starts: at detail 2 parts are rounded. */
export const setFine = (detail: number) => {
  FINE = detail >= 2 ? 3 : 1;
};

/**
 * A coat: small pointed cards scattered over a body, lying along `flow` and lifted a little off the
 * skin. Each takes the colour of the skin under it, so markings carry through, and the body's
 * normal, so the coat is lit as the body is; what they add is an edge that is not a smooth line.
 * `keep` scales the length at a place (under 0.3, none grows there).
 */
export function coatOf(src: MeshData, seed: number, o: { n: number; len: number; slim?: number; flow?: V3; lift?: number; keep?: (p: V3, c: V3) => number; tip?: number }): MeshData {
  const P = src.positions,
    N = src.normals!,
    Cc = src.colors,
    X = src.indices!,
    R = rng(seed + 911),
    f = new Mesh("foliage", true),
    nt = X.length / 3,
    cum = new Float64Array(nt),
    at = (A: ArrayLike<number>, i: number): V3 => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]];
  let area = 0;
  for (let t = 0; t < nt; t++) {
    const a = at(P, X[t * 3]);
    const e = cross(sub(at(P, X[t * 3 + 1]), a), sub(at(P, X[t * 3 + 2]), a));
    area += Math.hypot(e[0], e[1], e[2]) / 2;
    cum[t] = area;
  }
  const flow = o.flow ?? [-1, -0.35, 0],
    slim = o.slim ?? 0.3,
    lift = o.lift ?? 0.16;
  for (let i = 0; i < o.n; i++) {
    const w = R() * area;
    let lo = 0,
      hi = nt - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < w) lo = mid + 1;
      else hi = mid;
    }
    let u = R(),
      v = R();
    if (u + v > 1) (u = 1 - u), (v = 1 - v);
    const [ia, ib, ic] = [X[lo * 3], X[lo * 3 + 1], X[lo * 3 + 2]],
      bl = (A: ArrayLike<number>): V3 => [0, 1, 2].map((x) => A[ia * 3 + x] * (1 - u - v) + A[ib * 3 + x] * u + A[ic * 3 + x] * v) as V3,
      p = bl(P),
      n = norm(bl(N)),
      // the way the surface itself faces: a hair laid by the smooth normal would run into the body
      fa = at(P, ia),
      g0 = norm(cross(sub(at(P, ib), fa), sub(at(P, ic), fa))),
      sg = g0[0] * n[0] + g0[1] * n[1] + g0[2] * n[2] < 0 ? -1 : 1,
      g: V3 = [g0[0] * sg, g0[1] * sg, g0[2] * sg],
      c = bl(Cc),
      j1 = R(),
      j2 = R(),
      k = o.keep ? o.keep(p, c) : 1;
    if (k < 0.3) continue;
    const dn = flow[0] * g[0] + flow[1] * g[1] + flow[2] * g[2];
    let d: V3 = [flow[0] - g[0] * dn, flow[1] - g[1] * dn, flow[2] - g[2] * dn];
    if (Math.hypot(d[0], d[1], d[2]) < 0.15) d = cross(g, [0, 0, 1]);
    d = norm(along(norm(d), g, lift, [0, 1, 0], (j2 - 0.5) * 0.3));
    const L = o.len * k * (0.65 + 0.7 * j1),
      sd = norm(cross(d, g)),
      mid = along(p, d, L * 0.45, g, L * 0.04),
      // close in tone to the skin: a light tip on every hair would read as speckle
      shade = 0.95 + 0.09 * j2,
      a0 = f.v(along(p, g, -0.002), tone(c, 0.93 * shade), n, 0, 1),
      a1 = f.v(along(mid, sd, L * slim * 0.5), tone(c, shade), n, 0, 1),
      a2 = f.v(along(p, d, L, g, -L * 0.08), tone(c, (o.tip ?? 1.03) * shade), n, 0, 1),
      a3 = f.v(along(mid, sd, -L * slim * 0.5), tone(c, shade), n, 0, 1);
    f.tri(a0, a1, a2);
    f.tri(a0, a2, a3);
  }
  return f.done();
}

/**
 * A body part: rings of an oval section along a path, closed at both ends. `ref` is the way a
 * ring's height points (up for a trunk or a neck, forward for a leg); its width is across.
 * `colour` gets the ring, the place round it (0 at the side, a quarter at the top, three quarters
 * underneath) and the ring's own colour.
 */
export function loft(m: Mesh, given: Ring[], sides: number, ref: V3, colour: (i: number, a: number, c: V3) => V3, fallback: V3) {
  // drawn fine, a part is rounded: rings are put between the rings given, on a curve through them
  let rings = given,
    from = given.map((_, i) => i);
  if (FINE > 1 && given.length >= 3) {
    rings = [];
    from = [];
    const G = (i: number) => given[clamp(i, 0, given.length - 1)],
      cr = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t),
      size = (a: number, b: number, c: number, d: number, t: number) => clamp(cr(a, b, c, d, t), Math.min(b, c) * 0.9, Math.max(b, c) * 1.06);
    for (let i = 0; i < given.length - 1; i++)
      for (let j = 0; j < FINE; j++) {
        const t = j / FINE,
          [a, b, c, d] = [G(i - 1), G(i), G(i + 1), G(i + 2)];
        rings.push({ c: [0, 1, 2].map((x) => cr(a.c[x], b.c[x], c.c[x], d.c[x], t)) as V3, w: size(a.w, b.w, c.w, d.w, t), h: size(a.h, b.h, c.h, d.h, t), col: t < 0.5 ? b.col : c.col });
        from.push(t < 0.5 ? i : i + 1);
      }
    rings.push(given[given.length - 1]);
    from.push(given.length - 1);
    sides = Math.round(sides * 1.6);
  }
  const rows: number[][] = [];
  for (let i = 0; i < rings.length; i++) {
    const r = rings[i],
      t = norm(sub(rings[Math.min(rings.length - 1, i + 1)].c, rings[Math.max(0, i - 1)].c)),
      S = norm(cross(t, ref)),
      U = norm(cross(S, t)),
      row: number[] = [];
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * 6.283,
        ca = Math.cos(a),
        sa = Math.sin(a);
      row.push(m.v(along(r.c, S, r.w * ca, U, r.h * sa), colour(from[i], k / sides, r.col ?? fallback), norm(along([0, 0, 0], S, ca / Math.max(0.01, r.w), U, sa / Math.max(0.01, r.h))), 0, 1));
    }
    rows.push(row);
  }
  for (let i = 1; i < rows.length; i++) for (let k = 0; k < sides; k++) m.quad(rows[i - 1][k], rows[i - 1][(k + 1) % sides], rows[i][(k + 1) % sides], rows[i][k]);
  for (const [i, dir] of [
    [0, -1],
    [rings.length - 1, 1],
  ]) {
    const r = rings[i],
      t = norm(sub(rings[Math.min(rings.length - 1, i + 1)].c, rings[Math.max(0, i - 1)].c)),
      c = m.v(r.c, colour(from[i], 0.25, r.col ?? fallback), [t[0] * dir, t[1] * dir, t[2] * dir], 0, 1);
    for (let k = 0; k < sides; k++) m.tri(c, rows[i][k], rows[i][(k + 1) % sides]);
  }
}

/** The middle joint of a two-part limb from `a` toward `t`, bent forward (+1) or back (-1); and where its end gets to. */
export function reach(a: [number, number], t: [number, number], l1: number, l2: number, bend: number): { mid: [number, number]; end: [number, number] } {
  let dx = t[0] - a[0],
    dy = t[1] - a[1],
    d = Math.hypot(dx, dy);
  const most = (l1 + l2) * 0.995,
    least = Math.abs(l1 - l2) + 0.02,
    k = d > most ? most / d : d < least ? least / Math.max(1e-6, d) : 1;
  dx *= k;
  dy *= k;
  d *= k;
  const u = (l1 * l1 - l2 * l2 + d * d) / (2 * d),
    h = Math.sqrt(Math.max(0, l1 * l1 - u * u));
  return { mid: [a[0] + (dx * u) / d + (bend * h * -dy) / d, a[1] + (dy * u) / d + (bend * h * dx) / d], end: [a[0] + dx, a[1] + dy] };
}

type Gait = { duty: number; stride: number; lift: number; off: [number, number, number, number]; bob: number; pitch: number; head: [number, number]; nose: number; pivot?: [number, number]; drop?: number };
// leg order: left hind, right hind, left fore, right fore
const GAITS: Record<string, Gait> = {
  stand: { duty: 1, stride: 0, lift: 0, off: [0, 0, 0, 0], bob: 0, pitch: 0, head: [0.33, 0.46], nose: -0.3 },
  alert: { duty: 1, stride: 0, lift: 0, off: [0, 0, 0, 0], bob: 0, pitch: 0, head: [0.24, 0.62], nose: -0.12 },
  graze: { duty: 1, stride: 0, lift: 0, off: [0, 0, 0, 0], bob: 0, pitch: -0.03, head: [0.34, -0.62], nose: -1.2 },
  walk: { duty: 0.64, stride: 0.62, lift: 0.1, off: [0, 0.5, 0.25, 0.75], bob: 0.012, pitch: 0.01, head: [0.4, 0.38], nose: -0.35 },
  trot: { duty: 0.46, stride: 0.95, lift: 0.16, off: [0, 0.5, 0.5, 0], bob: 0.03, pitch: 0.015, head: [0.42, 0.48], nose: -0.3 },
  gallop: { duty: 0.3, stride: 1.5, lift: 0.3, off: [0, 0.12, 0.5, 0.62], bob: 0.1, pitch: 0.13, head: [0.47, 0.27], nose: -0.2 },
  // on its haunches: the body turned up about the hips, which are down by the ground
  sit: { duty: 1, stride: 0, lift: 0, off: [0, 0, 0, 0], bob: 0, pitch: 0.72, head: [0.3, 0.14], nose: -1.0, pivot: [-0.44, 0.98], drop: 0.5 },
};

/**
 * A four-legged animal as a deer re-proportioned: the same skeleton and the same gaits, with the
 * body, legs, neck, head, ears and tail scaled each on its own. All 1 is the deer.
 */
type Kind = {
  deer?: boolean;
  scale: number;
  young?: number; // a young one's size over a grown one's
  youngCoat?: string;
  long: number; // body length
  wide: number;
  deep: number;
  leg: number; // how high the belly is carried
  hind?: number; // hind legs longer than fore (a hare)
  limb: number; // leg thickness
  neck: number; // how far the head is carried from the chest
  neckThick: number;
  head: number;
  headW: number;
  snout: number; // 1 a deer's fine muzzle; more is blunter
  hump?: number; // a boar's high shoulder
  rumpSize?: number; // and its narrow hindquarters
  ear: number;
  earW: number;
  earOut?: number; // 0 upright, 1 out to the sides
  earBack?: number; // laid back along the neck
  fur?: { n?: number; len?: number }; // a thicker or a longer coat than a deer's
  earSolid?: string; // ears with a width from every side, and the colour of their backs
  bib?: boolean; // white cheeks, throat and chest
  socks?: boolean; // legs dark from the knee down
  tail: { len: number; fat?: number; bushy?: boolean; tip?: string; up?: Record<string, number> };
  coat: [string, string];
  belly: string;
  bellyMix?: number;
  rump: string;
  dark: string;
  gait?: string; // what it does if not told
  poses?: Record<string, Partial<Gait>>;
  pattern?: (a: number, c: V3, young: boolean) => V3; // round the body: 0 a side, a quarter the back
  extra?: (o: { m: Mesh; H: (f: number, up?: number, z?: number) => V3; k: number; detail: number; young: boolean }) => void;
};
const DEER: Kind = { deer: true, scale: 1, long: 1, wide: 1, deep: 1, leg: 1, limb: 1, neck: 1, neckThick: 1, head: 1, headW: 1, snout: 1, ear: 1, earW: 1, tail: { len: 0.15 }, coat: ["#7f6450", "#6b5648"], belly: "#cdb99a", rump: "#e6d7b6", dark: "#3a2c24" };

/**
 * A deer. `sex` is "hind", "stag" (antlers, a heavier neck) or "fawn" (small, spotted); `gait` is
 * "stand", "alert", "graze", "walk", "trot" or "gallop"; `phase` runs 0 to 1 through a stride (or,
 * standing, through a slow look round). About 1.2 m at the shoulder, facing +x.
 */
function quad(seed: number, P: Params, K: Kind): MeshData[] {
  const R = rng(seed),
    detail = clamp(Math.round(num(P, "detail", 1)), 0, 2),
    sex = K.deer ? (typeof P.sex === "string" ? P.sex : R() < 0.3 ? "stag" : "hind") : "adult",
    young = !K.deer && Number(P.young) > 0,
    gaitName = typeof P.gait === "string" && GAITS[P.gait] ? P.gait : (K.gait ?? "stand"),
    G: Gait = { ...GAITS[gaitName], ...(K.poses?.[gaitName] ?? {}) },
    ph = ((num(P, "phase", R()) % 1) + 1) % 1,
    k = K.scale * (young ? (K.young ?? 0.4) : 1) * (sex === "stag" ? 1.12 : sex === "fawn" ? 0.55 : 1) * (0.94 + 0.12 * R()),
    m = new Mesh("solid"),
    hard = new Mesh("solid"); // antlers, tusks and ears: no long coat grows on them
  const sides = [5, 8, 12][detail];
  setFine(detail);
  const coat = tone(mix(hex((young && K.youngCoat) || K.coat[0]), hex((young && K.youngCoat) || K.coat[1]), R()), 0.92 + 0.16 * R()),
    belly = mix(coat, hex(K.belly), K.bellyMix ?? 0.6),
    rump = hex(K.rump),
    dark = mix(coat, hex(K.dark), 0.6),
    hoof = hex("#2a231e"),
    bone = hex("#cdbb96");
  const moving = G.stride > 0,
    w2 = ph * 6.283;
  // the body's own motion: it rises and falls with the stride, and in a gallop it rocks
  const bob = moving ? G.bob * Math.cos(2 * w2 + 0.6) * (G.pitch > 0.1 ? 0 : 1) + (G.pitch > 0.1 ? G.bob * Math.sin(w2 + 2.2) : 0) : 0,
    pitch = moving ? G.pitch * Math.sin(w2 + 0.4) * (G.pitch > 0.1 ? 1 : 0.5) : G.pitch;
  const cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  /** Body space (x forward, y up, z to the left) to the model's, at the model's scale. */
  const [pvx, pvy] = G.pivot ?? [0, 1],
    drop = G.drop ?? 0,
    // legs and body are scaled apart: below the belly line by `leg`, above it by `deep`
    yMap = (y: number) => (y <= 0.78 ? y * K.leg : 0.78 * K.leg + (y - 0.78) * K.deep),
    ls = yMap(0.98) / 0.98;
  const B = (x: number, y: number, z = 0): V3 => [(pvx + (x - pvx) * cp - (y - pvy) * sp) * K.long * k, yMap(pvy + (x - pvx) * sp + (y - pvy) * cp + bob - drop) * k, z * K.wide * k];

  const shade = (c: V3) => (_i: number, a: number, own: V3) => {
    const under = smooth(0.6, 0.72, a) * smooth(0.9, 0.78, a);
    return mix(own ?? c, belly, under * 0.85);
  };
  // the trunk, rump to chest
  const trunk: Ring[] = [
    { c: B(-0.74, 1.1), w: 0.04, h: 0.07, col: rump },
    { c: B(-0.66, 1.08), w: 0.14, h: 0.17, col: mix(coat, rump, 0.6) },
    { c: B(-0.5, 1.04), w: 0.2, h: 0.24 },
    { c: B(-0.3, 1.01), w: 0.2, h: 0.24 },
    { c: B(-0.08, 0.99), w: 0.2, h: 0.235 },
    { c: B(0.15, 0.965), w: 0.21, h: 0.27 },
    { c: B(0.38, 0.97), w: 0.2, h: 0.29 },
    { c: B(0.54, 1.02), w: 0.15, h: 0.24 },
    { c: B(0.64, 1.06), w: 0.07, h: 0.13 },
  ].map((r, i) => {
    // a high shoulder lifts the back there, and leaves the belly where it was; a narrow rump tapers behind
    const hump = i >= 4 && i <= 7 ? (K.hump ?? 1) : 1,
      rump = i <= 3 ? (K.rumpSize ?? 1) : 1,
      h = r.h * K.deep * hump * rump * k;
    return { ...r, c: [r.c[0], r.c[1] + (h - r.h * K.deep * k) * 0.9, r.c[2]] as V3, w: r.w * K.wide * rump * k, h };
  });
  const sh0 = shade(coat),
    pat = K.pattern;
  loft(m, detail === 0 ? trunk.filter((_, i) => i % 2 === 0) : trunk, sides, UP, pat ? (i, a, own) => pat(a, sh0(i, a, own), young) : sh0, coat);

  // the neck and head: where the head is says what the animal is doing
  const look = moving ? 0 : Math.sin(w2) * 0.5,
    nb: [number, number] = [0.52, 1.14],
    hb: [number, number] = [nb[0] + G.head[0] * K.neck + (moving ? 0.02 * Math.cos(2 * w2) : 0), nb[1] + G.head[1] * K.neck + (moving ? 0.02 * Math.sin(2 * w2 + 1) : 0)],
    stag = sex === "stag",
    nw = stag ? 1.3 : 1;
  const neck: Ring[] = [],
    // with the head down the neck leaves lower on the chest, and its upper side faces forward: with
    // the upright neck's own way of facing it would turn over on itself at the shoulder
    down = G.head[1] < -0.3,
    ns: [number, number] = down ? [nb[0] - 0.06, nb[1] - 0.09] : nb;
  for (let i = 0; i <= 4; i++) {
    const t = i / 4,
      // a curve that leaves the chest going forward and comes to the head from below
      cx = lerp(lerp(ns[0], nb[0] + 0.16, t), lerp(nb[0] + 0.16, hb[0], t), t),
      cy = lerp(lerp(ns[1], lerp(ns[1], hb[1], 0.35), t), lerp(lerp(ns[1], hb[1], 0.35), hb[1], t), t);
    neck.push({ c: B(cx, cy, look * 0.1 * t * t), w: lerp(0.105, 0.062, t) * nw * K.neckThick * K.wide * k, h: lerp(0.17, 0.085, t) * nw * K.neckThick * K.deep * k, col: stag ? mix(coat, dark, 0.35 * (1 - t)) : undefined });
  }
  // it starts inside the chest, so that with the head down no open end stands up at the shoulder
  neck.unshift({ c: B(ns[0] - 0.2, ns[1] + (down ? -0.02 : -0.1)), w: neck[0].w * 0.7, h: neck[0].h * 0.6 });
  // a bib: the pale of the belly comes well up the sides of the throat and the face
  const front = K.bib ? (_i: number, a: number, own: V3) => mix(own ?? coat, hex(K.belly), smooth(0.49, 0.56, a) * smooth(1.01, 0.94, a)) : shade(coat);
  loft(m, neck, sides, down ? [0.5, 0.86, 0] : [-0.5, 0.86, 0], front, coat);
  const hd: [number, number] = [Math.cos(G.nose), Math.sin(G.nose)],
    H = (f: number, up = 0, z = 0): V3 => B(hb[0] + (hd[0] * f - hd[1] * up) * K.head, hb[1] + (hd[1] * f + hd[0] * up) * K.head, (z + look * (0.1 + f * 0.5)) * K.head * K.headW);
  const head: Ring[] = [
    { c: H(-0.07, 0.01), w: 0.05, h: 0.06 },
    { c: H(0.0, 0.02), w: 0.075, h: 0.085 },
    { c: H(0.1, 0.0), w: 0.068, h: 0.075 },
    { c: H(0.2, -0.02), w: 0.045, h: 0.05 },
    { c: H(0.29, -0.03), w: 0.036, h: 0.04, col: mix(coat, dark, 0.4) },
    { c: H(0.32, -0.03), w: 0.022, h: 0.026, col: hoof },
  ].map((r, i) => ({ ...r, w: r.w * K.head * K.headW * (i >= 3 ? K.snout : 1) * k, h: r.h * K.head * (i >= 3 ? K.snout : 1) * k }));
  loft(m, head, Math.max(5, sides - 2), [-hd[1], hd[0], 0], front, coat);
  // ears: forward when it listens, out to the sides when it feeds
  for (const sd of [-1, 1]) {
    const base = H(-0.02, 0.075, sd * 0.05),
      out = K.earOut ?? (gaitName === "alert" ? 0.25 : gaitName === "gallop" ? 0.2 : 0.75),
      tip = along(base, norm(sub(H(-0.1 - (K.earBack ?? 0), 0.3, sd * (0.1 + out * 0.25)), base)), 0.16 * K.ear * k),
      a = along(base, norm(sub(H(0.06, 0.1, sd * 0.06), base)), 0.035 * K.earW * k),
      b = along(base, norm(sub(H(-0.08, 0.1, sd * 0.06), base)), 0.035 * K.earW * k),
      n: V3 = [0.3, 0.3, sd],
      inner = mix(belly, hex("#d8a89a"), 0.4);
    if (K.earSolid) {
      // a cone with a width from every side: pale in the cup, which faces forward, dark behind
      const fw = norm(sub(H(0.1, 0, 0), H(0, 0, 0))),
        backC = young ? tone(coat, 0.8) : hex(K.earSolid),
        w = 0.03 * K.earW * k,
        mid = lerp3(base, tip, 0.42);
      loft(hard, [{ c: base, w, h: w * 0.62 }, { c: [mid[0], mid[1], mid[2] + sd * w * 0.25], w: w * 0.86, h: w * 0.5 }, { c: tip, w: w * 0.1, h: w * 0.08, col: backC }], 6, fw, (_i, a2, own) => (own !== coat ? own : a2 > 0.08 && a2 < 0.42 ? inner : backC), coat);
      continue;
    }
    hard.tri(hard.v(a, coat, norm(n), 0, 1), hard.v(b, coat, norm(n), 0, 1), hard.v(tip, dark, norm(n), 0, 1));
    const inN = norm([1, 0.2, -sd * 0.3]),
      clear = 0.004 * K.ear * k; // the inner face stands just clear of the outer, so the two do not fight
    hard.tri(hard.v(along(a, inN, clear), inner, inN, 0, 1), hard.v(along(tip, inN, clear), inner, inN, 0, 1), hard.v(along(b, inN, clear), inner, inN, 0, 1));
  }
  // the tail: a deer's is pale underneath and goes up when it runs; a fox's is a brush
  {
    const T = K.tail,
      up = T.up?.[gaitName] ?? T.up?.stand ?? (gaitName === "gallop" ? 0.9 : gaitName === "alert" ? 0.4 : -0.7),
      a = B(-0.74, 1.14),
      b = along(a, [-Math.cos(up), Math.sin(up), 0], T.len * k),
      f = (T.fat ?? 1) * k,
      tip = hex(T.tip ?? "#ffffff");
    if (T.bushy) loft(m, [{ c: a, w: 0.035 * k, h: 0.035 * k }, { c: lerp3(a, b, 0.3), w: 0.085 * f, h: 0.085 * f }, { c: lerp3(a, b, 0.7), w: 0.1 * f, h: 0.1 * f }, { c: lerp3(a, b, 0.8), w: 0.092 * f, h: 0.092 * f, col: tip }, { c: lerp3(a, b, 0.93), w: 0.06 * f, h: 0.06 * f, col: tip }, { c: b, w: 0.015 * k, h: 0.015 * k, col: tip }], Math.max(5, sides - 3), [0.2, 1, 0], (_i, _t, own) => own, coat);
    else loft(m, [{ c: a, w: 0.03 * f, h: 0.03 * f }, { c: lerp3(a, b, 0.5), w: 0.04 * f, h: 0.02 * f }, { c: b, w: 0.012 * f, h: 0.01 * f }], 5, [1, 0.2, 0], (_i, t) => (t > 0.5 ? rump : dark), dark);
  }

  // the legs: each foot is put where the stride has it, then the leg is solved to it
  const legs = [
    { hind: true, z: 0.115, off: G.off[0] },
    { hind: true, z: -0.115, off: G.off[1] },
    { hind: false, z: 0.1, off: G.off[2] },
    { hind: false, z: -0.1, off: G.off[3] },
  ];
  for (const [li, leg] of legs.entries()) {
    const p = (ph + leg.off) % 1,
      top3 = leg.hind ? B(-0.44, 0.98, leg.z) : B(0.4, 0.9, leg.z),
      top: [number, number] = [top3[0] / k, top3[1] / k],
      sitting = !!G.pivot,
      x0 = sitting ? top[0] + (leg.hind ? 0.24 : 0.02) * K.long : (leg.hind ? -0.5 : 0.41) * K.long + (moving ? 0 : (hash(seed, li, 2) - 0.5) * 0.1 * K.long + (gaitName === "graze" && !leg.hind ? (leg.z > 0 ? 0.12 : -0.08) * K.long : 0)),
      [l1, l2, l3] = (leg.hind ? [0.3, 0.36, 0.43] : [0.25, 0.31, 0.37]).map((l) => l * ls * (leg.hind ? (K.hind ?? 1) : 1)),
      stride = G.stride * K.long;
    let fx = x0,
      fy = 0,
      fold = sitting && leg.hind ? 1.25 : leg.hind ? 0.12 : 0.02; // the cannon's lean: the foot ahead of the joint above it
    if (moving) {
      if (p < G.duty) fx = x0 + stride * (0.5 - p / G.duty);
      else {
        const s = (p - G.duty) / (1 - G.duty),
          e = s * s * (3 - 2 * s);
        fx = x0 + stride * (-0.5 + e);
        fy = G.lift * ls * Math.sin(Math.PI * s) * (leg.hind ? 0.8 : 1);
        fold -= (leg.hind ? 0.8 : 1.15) * Math.sin(Math.PI * Math.min(1, s * 1.15)) * Math.min(1, G.lift / 0.16 + 0.3);
      }
      fold += leg.hind ? 0.25 * ((fx - x0) / Math.max(0.3 * K.long, stride)) : 0.15 * ((fx - x0) / Math.max(0.3 * K.long, stride));
    }
    const dir: [number, number] = [Math.sin(fold), -Math.cos(fold)],
      want: [number, number] = [fx - dir[0] * l3, fy + 0.0 - dir[1] * l3],
      r = reach(top, want, l1, l2, leg.hind ? 1 : -1),
      foot: [number, number] = [r.end[0] + dir[0] * l3, Math.max(0, r.end[1] + dir[1] * l3)],
      J = (q: [number, number]): V3 => [q[0] * k, q[1] * k, leg.z * K.wide * k],
      between = (a: [number, number], b: [number, number], t: number): [number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
    const up = leg.hind ? [0.085, 0.15] : [0.065, 0.1],
      rings: Ring[] = [
        { c: J(between(top, r.mid, -0.25)), w: up[0] * 0.8, h: up[1] * 0.8 },
        { c: J(top), w: up[0], h: up[1] },
        { c: J(between(top, r.mid, 0.6)), w: up[0] * 0.72, h: up[1] * 0.7 },
        { c: J(r.mid), w: 0.05, h: leg.hind ? 0.075 : 0.06 },
        { c: J(between(r.mid, r.end, 0.6)), w: 0.034, h: leg.hind ? 0.05 : 0.04 },
        { c: J(r.end), w: 0.03, h: 0.036, col: mix(coat, dark, 0.3) },
        { c: J(between(r.end, foot, 0.5)), w: 0.02, h: 0.024, col: mix(coat, dark, 0.6) },
        { c: J(between(r.end, foot, 0.86)), w: 0.024, h: 0.03, col: dark },
        { c: J(between(r.end, foot, 0.93)), w: 0.027, h: 0.036, col: hoof },
        { c: J(foot), w: 0.024, h: 0.034, col: hoof },
      ].map((q, qi) => ({ ...q, ...(K.socks && qi >= 3 ? { col: mix(hex(K.dark), coat, qi === 3 ? 0.45 : 0.08) } : {}), w: q.w * K.limb * k, h: q.h * K.limb * k }));
    loft(m, detail === 0 ? rings.filter((_, i) => i % 2 === 1) : rings, Math.max(4, sides - 4), [1, 0, 0], (_i, _a, own) => own, coat);
  }

  // a stag's antlers: a beam that sweeps back and up, with tines forward
  if (stag && detail > 0) {
    const pts = Math.round(3 + 2 * R());
    for (const sd of [-1, 1]) {
      const beam: V3[] = [];
      for (let i = 0; i <= 5; i++) {
        const t = i / 5;
        beam.push(H(-0.04 - 0.34 * t + 0.16 * t * t, 0.08 + 0.62 * t - 0.1 * t * t, sd * (0.045 + 0.3 * Math.sin(t * 1.9))));
      }
      const l: Limb = { p: beam, r: beam.map((_, i) => lerp(0.02, 0.008, i / 5) * k), w: beam.map(() => 0) };
      tube(hard, l, detail === 2 ? 5 : 3, (i) => mix(tone(bone, 0.7), bone, i / 5), { open: 1 });
      for (let i = 0; i < pts; i++) {
        const t = 0.08 + (0.8 * i) / pts,
          a = lerp3(beam[Math.floor(t * 5)], beam[Math.min(5, Math.floor(t * 5) + 1)], (t * 5) % 1),
          len = (0.2 - 0.02 * i) * k,
          b = along(a, norm(sub(H(0.3, 0.45 + 0.15 * i, sd * (0.1 + 0.05 * i)), H(0, 0.1, 0))), len);
        tube(hard, { p: [a, lerp3(a, along(b, UP, -0.03 * k), 0.5), b], r: [0.014 * k, 0.01 * k, 0.004 * k], w: [0, 0, 0] }, 3, (ii) => mix(tone(bone, 0.8), bone, ii / 2), { open: 1 });
      }
    }
  }
  // a fawn's spots
  if (sex === "fawn" && detail > 0) {
    const spot = hex("#efe6cf");
    for (let i = 0; i < 26; i++) {
      const x = -0.55 + 0.95 * R(),
        up = 0.08 + 0.14 * R(),
        sd = R() < 0.5 ? -1 : 1,
        c = B(x, 1.0 + up, sd * 0.205 * Math.sqrt(Math.max(0.05, 1 - (up / 0.26) ** 2))),
        s = 0.018 * k,
        n: V3 = [0, 0.4, sd];
      m.quad(m.v(along(c, [1, 0, 0], -s), spot, norm(n), 0, 1), m.v(along(c, UP, -s), spot, norm(n), 0, 1), m.v(along(c, [1, 0, 0], s), spot, norm(n), 0, 1), m.v(along(c, UP, s), spot, norm(n), 0, 1));
    }
  }
  K.extra?.({ m: hard, H, k, detail, young });
  // the coat: longest on the body, short on the face, none on the lower legs
  const skin = m.done(),
    out: MeshData[] = [skin];
  if (detail > 0) {
    const knee = 0.5 * yMap(0.78) * k,
      nose = H(0.2, 0, 0);
    out.push(
      coatOf(skin, seed, {
        n: Math.round([0, 800, 6500][detail] * (K.fur?.n ?? 1) * (young ? 0.4 : 1)),
        len: [0, 0.075, 0.05][detail] * (K.fur?.len ?? 1) * k * (0.6 + 0.4 * K.long),
        slim: [0, 0.4, 0.24][detail],
        keep: (p) => smooth(0.5, 1.1, p[1] / knee) * (0.45 + 0.55 * smooth(0.05 * k, 0.3 * k, Math.hypot(p[0] - nose[0], p[1] - nose[1], p[2] - nose[2]))),
      }),
    );
  }
  if (hard.pos.length) out.push(hard.done());
  return out;
}

const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/**
 * A deer. `sex` is "hind", "stag" (antlers, a heavier neck) or "fawn" (small, spotted); `gait` is
 * "stand", "alert", "graze", "walk", "trot" or "gallop"; `phase` runs 0 to 1 through a stride (or,
 * standing, through a slow look round). About 1.2 m at the shoulder, facing +x.
 */
export const deer: Model = (seed, P) => quad(seed, P, DEER);

// A red fox: long and low, a sharp face, big upright ears, black legs, and a brush with a white tip.
// Drawn larger than life where it tells: the head a fifth bigger, clear ears, a thick brush,
// a white bib and black socks, so that it can be named from its outline at sixty pixels.
const FOX: Kind = {
  scale: 0.5,
  long: 0.9,
  wide: 0.78,
  deep: 0.72,
  leg: 0.58,
  limb: 1.3,
  neck: 0.6,
  neckThick: 1.3,
  head: 1.22,
  headW: 1.3,
  snout: 0.8,
  ear: 1.6,
  earW: 1.9,
  earOut: 0.5,
  earSolid: "#1c1714",
  bib: true,
  socks: true,
  tail: { len: 0.7, fat: 1.45, bushy: true, tip: "#f4efe4", up: { stand: -0.7, alert: -0.5, graze: -0.55, walk: -0.4, trot: -0.15, gallop: 0.1, sit: -0.1 } },
  coat: ["#8c5536", "#7a4830"],
  belly: "#efe8dc",
  bellyMix: 0.85,
  rump: "#8c5536",
  dark: "#1c1714",
  poses: { stand: { head: [0.36, 0.3], nose: -0.2 }, alert: { head: [0.3, 0.5], nose: -0.05 }, graze: { head: [0.42, -0.5], nose: -0.9 }, sit: { head: [0.3, 0.16], nose: -0.92 } },
};
/** A fox. `gait` "stand", "alert", "graze" (nose to the ground), "walk", "trot", "gallop" or "sit"; `phase` 0 to 1. About 0.4 m at the shoulder. */
export const fox: Model = (seed, P) => quad(seed, P, FOX);

/**
 * A hare, about 0.5 m long. It is not a small deer, so it has a body of its own: a round back over
 * long folded hind legs, short forelegs, a round head, long black-tipped ears, a white scut.
 * `gait` is "stand" (crouched), "alert" (up on its haunches), "graze", or "walk" and "gallop"
 * (bounds; `phase` 0 to 1 is one bound, from gathered to stretched out in the air and back).
 */
export const hare: Model = (seed, P): MeshData[] => {
  const R = rng(seed + 77),
    detail = clamp(Math.round(num(P, "detail", 1)), 0, 2),
    sides = [6, 8, 12][detail],
    g = typeof P.gait === "string" ? P.gait : "stand",
    ph = ((num(P, "phase", 0) % 1) + 1) % 1,
    k = 0.92 + 0.16 * R();
  const coat = tone(mix(hex("#927b5c"), hex("#7c6a52"), R()), 0.94 + 0.12 * R()),
    belly = hex("#e6dccb"),
    dark = hex("#2a221c"),
    white = hex("#f2ece0");
  setFine(detail);
  const m = new Mesh("solid"),
    bare = new Mesh("solid"); // the ears: no coat on them
  const run = g === "gallop" || g === "walk",
    amp = g === "walk" ? 0.45 : 1,
    s = run ? 0.5 - 0.5 * Math.cos(ph * 6.283) : 0, // 0 gathered on the ground, 1 stretched out in the air
    up = g === "alert" || g === "sit",
    pitch = up ? 1.0 : run ? lerp(-0.2, 0.08, s) * amp : g === "graze" ? -0.1 : 0,
    stretch = 1 + 0.22 * s * amp,
    hip: [number, number] = [-0.1, 0.095 + (run ? 0.1 * amp * s : 0)],
    cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  const X2 = (u: number, v: number): [number, number] => [hip[0] + u * stretch * cp - v * sp, hip[1] + u * stretch * sp + v * cp],
    V = (q: [number, number], z = 0): V3 => [q[0] * k, q[1] * k, z * k],
    under = (c: V3) => (_i: number, a: number, own: V3) => mix(own ?? c, belly, smooth(0.6, 0.72, a) * smooth(0.9, 0.78, a) * 0.85);
  const body: Ring[] = (
    [
      [-0.085, 0.0, 0.02, 0.025],
      [-0.04, 0.02, 0.05, 0.06],
      [0.05, 0.04, 0.056, 0.068],
      [0.15, 0.03, 0.05, 0.06],
      [0.23, 0.02, 0.042, 0.05],
      [0.28, 0.03, 0.03, 0.036],
    ] as number[][]
  ).map(([u, v, w, h]) => ({ c: V(X2(u, v)), w: w * k, h: h * k }));
  loft(m, body, sides, [-sp, cp, 0], under(coat), coat);
  // the scut
  {
    const a = X2(-0.1, 0.005),
      b = X2(-0.15, 0.04);
    loft(m, [{ c: V(a), w: 0.02 * k, h: 0.02 * k }, { c: V([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), w: 0.036 * k, h: 0.036 * k }, { c: V(b), w: 0.016 * k, h: 0.016 * k }], 6, [-sp, cp, 0], (_i, a2) => (!up && a2 > 0.15 && a2 < 0.35 ? dark : white), white);
  }
  // the head, and where it looks
  const N = X2(0.28, 0.035),
    hOff: [number, number] = up ? [0.03, 0.062] : g === "graze" ? [0.06, -0.045] : [0.05, 0.04],
    hs = 1.18, // the head and ears are a little larger than life: they are what names it from far off
    hc: [number, number] = [N[0] + hOff[0], N[1] + hOff[1]],
    na = up ? -0.08 : g === "graze" ? -0.9 : run ? 0.05 : -0.08,
    hd: [number, number] = [Math.cos(na), Math.sin(na)],
    hu: [number, number] = [-hd[1], hd[0]],
    Hp = (f: number, u2 = 0, z = 0): V3 => V([hc[0] + (hd[0] * f + hu[0] * u2) * hs, hc[1] + (hd[1] * f + hu[1] * u2) * hs], z * hs);
  // the neck, short, but it joins the head to the body in every pose
  {
    const n0 = X2(0.2, 0.025),
      n1: [number, number] = [hc[0] - hd[0] * 0.022 * hs, hc[1] - hd[1] * 0.022 * hs - (up ? 0.012 : 0)];
    loft(m, [{ c: V(n0), w: 0.036 * k, h: 0.042 * k }, { c: V([lerp(n0[0], n1[0], 0.55), lerp(n0[1], n1[1], 0.55)]), w: 0.034 * k, h: 0.038 * k }, { c: V(n1), w: 0.027 * k, h: 0.03 * k }], sides, up ? [-1, 0, 0] : [0, 1, 0], under(coat), coat);
  }
  loft(
    m,
    [
      { c: Hp(-0.04), w: 0.02, h: 0.022 },
      { c: Hp(0), w: 0.03, h: 0.034 },
      { c: Hp(0.035, -0.002), w: 0.026, h: 0.028 },
      { c: Hp(0.062, -0.006), w: 0.016, h: 0.017 },
      { c: Hp(0.076, -0.008), w: 0.007, h: 0.007, col: dark },
    ].map((r) => ({ ...r, w: r.w * hs * k, h: r.h * hs * k })),
    Math.max(6, sides - 2),
    [hu[0], hu[1], 0],
    under(coat),
    coat,
  );
  // the ears: up when it listens, laid back when it runs
  const back = up ? 0.12 : g === "graze" ? 0.85 : run ? lerp(0.9, 1.3, s) : 0.45 + 0.2 * R();
  for (const sd of [-1, 1]) {
    const ea = na + Math.PI / 2 + back,
      ed: [number, number] = [Math.cos(ea), Math.sin(ea)],
      prof = [0.008, 0.015, 0.0175, 0.013, 0.004],
      rings: Ring[] = prof.map((h, i) => {
        const t = i / (prof.length - 1),
          q = Hp(-0.012, 0.028, sd * (0.017 + 0.02 * t * (up ? 1.5 : 1)));
        return { c: [q[0] + ed[0] * 0.2 * t * k, q[1] + ed[1] * 0.2 * t * k, q[2]] as V3, w: h * 0.62 * k, h: h * k, col: t > 0.55 ? dark : mix(coat, hex("#c9a58f"), 0.25) };
      });
    loft(bare, rings, 6, [ed[1], -ed[0], 0], (_i, _a, own) => own, coat);
  }
  // hind legs: the long foot is put down first, and the leg folded to it
  for (const sd of [-1, 1]) {
    const hj: [number, number] = X2(-0.01, -0.005),
      gathered: [number, number] = [hj[0] + 0.17, 0.02],
      out: [number, number] = [hj[0] - 0.21, hj[1] - 0.03],
      heel: [number, number] = run ? [lerp(gathered[0], out[0], s), Math.max(0.02, lerp(gathered[1], out[1], s))] : [hip[0] - 0.005, 0.02],
      fa = run ? lerp(0, 2.7, s) : 0,
      toe: [number, number] = [heel[0] + Math.cos(fa) * 0.1, Math.max(0.008, heel[1] - 0.012 - Math.sin(fa) * 0.03)],
      r = reach(hj, heel, 0.105, 0.115, 1),
      // sitting up, the haunches spread: that is what shows either side from behind
      z = sd * (up ? 0.066 : 0.05),
      fat = up ? 1.35 : 1,
      mid2 = (a: [number, number], b: [number, number], t: number): [number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
    loft(
      m,
      [
        { c: V(mid2(hj, r.mid, -0.15), z * 0.8), w: 0.016 * fat, h: 0.028 * fat },
        { c: V(mid2(hj, r.mid, 0.25), z), w: 0.022 * fat, h: 0.04 * fat },
        { c: V(mid2(hj, r.mid, 0.7), z), w: 0.018 * fat, h: 0.028 * fat },
        { c: V(r.mid, z), w: 0.013, h: 0.018 },
        { c: V(mid2(r.mid, r.end, 0.6), z), w: 0.01, h: 0.012 },
        { c: V(r.end, z), w: 0.009, h: 0.01 },
        { c: V(mid2(r.end, toe, 0.5), z), w: 0.009, h: 0.007 },
        { c: V(toe, z), w: 0.008, h: 0.005, col: mix(coat, belly, 0.4) },
      ].map((q) => ({ ...q, w: q.w * k, h: q.h * k })),
      Math.max(5, sides - 3),
      [1, 0, 0],
      (_i, _a, own) => own,
      coat,
    );
  }
  // forelegs: short and straight
  for (const sd of [-1, 1]) {
    const sj: [number, number] = X2(0.235, -0.015),
      paw: [number, number] = up ? [sj[0] + 0.045, sj[1] - 0.085] : run ? [sj[0] + lerp(-0.05, 0.12, s), Math.max(0.008, sj[1] + lerp(-0.11, -0.05, s))] : [sj[0] + 0.02 + sd * 0.012, 0.008],
      r = reach(sj, paw, 0.06, 0.07, -1),
      z = sd * 0.03;
    loft(
      m,
      [
        { c: V(sj, z), w: 0.013, h: 0.016 },
        { c: V(r.mid, z), w: 0.01, h: 0.011 },
        { c: V(r.end, z), w: 0.008, h: 0.008 },
        { c: V([r.end[0] + 0.014, Math.max(0.006, r.end[1] - 0.004)], z), w: 0.007, h: 0.005 },
      ].map((q) => ({ ...q, w: q.w * k, h: q.h * k })),
      5,
      [1, 0, 0],
      (_i, _a, own) => own,
      coat,
    );
  }
  const skin = m.done();
  if (detail === 0) return [skin, bare.done()];
  return [skin, bare.done(), coatOf(skin, seed, { n: [0, 500, 3200][detail], len: [0, 0.034, 0.022][detail] * k, slim: [0, 0.42, 0.32][detail], flow: up ? [-0.5, -1, 0] : [-1, -0.3, 0], keep: (p) => smooth(0.02, 0.07, p[1]) })];
};

// A wild boar: a wedge. A huge head carried low with no neck to speak of, a high shoulder, a narrow
// rump, short legs. The young are pale with stripes along them.
const BOAR: Kind = {
  scale: 1.02,
  young: 0.36,
  youngCoat: "#86633f",
  long: 0.95,
  wide: 1.1,
  deep: 1,
  leg: 0.56,
  limb: 1.5,
  neck: 0.45,
  neckThick: 1.55,
  head: 1.75,
  headW: 0.95,
  snout: 1.2,
  hump: 1.32,
  rumpSize: 0.8,
  ear: 0.75,
  earW: 1.5,
  earOut: 0.4,
  earSolid: "#191512",
  tail: { len: 0.24, fat: 0.6, up: { stand: -1.2, gallop: 0.9 } },
  coat: ["#4b4038", "#3a322c"],
  belly: "#3a322c",
  bellyMix: 0.5,
  rump: "#3a322c",
  dark: "#191512",
  poses: { stand: { head: [0.45, -0.35], nose: -0.45 }, alert: { head: [0.48, -0.1], nose: -0.2 }, graze: { head: [0.42, -0.9], nose: -0.95 }, walk: { head: [0.45, -0.4], nose: -0.48 }, trot: { head: [0.47, -0.3], nose: -0.35 }, gallop: { head: [0.5, -0.2], nose: -0.22 } },
  pattern: (a, c, young) => (young && a < 0.5 && Math.sin(a * 6.283 * 5) > 0.3 ? hex("#d3bd92") : c),
  extra: ({ m, H, k, detail, young }) => {
    if (young || detail === 0) return;
    const ivory = hex("#e6dcc0");
    for (const sd of [-1, 1]) tube(m, { p: [H(0.2, -0.03, sd * 0.035), H(0.235, 0.0, sd * 0.05), H(0.225, 0.05, sd * 0.055)], r: [0.012 * k, 0.009 * k, 0.003 * k], w: [0, 0, 0] }, 3, () => ivory, { open: 1 });
  },
};
/** A wild boar. `gait` "stand", "alert", "graze" (rooting), "walk", "trot" or "gallop"; `phase` 0 to 1; `young` 1 for a striped piglet. About 0.9 m at the shoulder. */
export const boar: Model = (seed, P) => quad(seed, P, BOAR);
