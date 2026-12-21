// Trees for the entry scene: each kind has its own build, each tree its own seed.
import { Mesh, tube, rng, hex, add, sub, mul, norm, mix, lerp, clamp, tone, blob, grow, n3, poly, cross, TAU, type V3, type Limb, type MeshData } from "./kit";

export type Pal = [V3, V3, V3];
const P = (a: string, b: string, c: string): Pal => [hex(a), hex(b), hex(c)];
export const PAL = {
  oak: P("#2c5a2e", "#4f8c34", "#9cc044"),
  deep: P("#1d4a3c", "#2e6e4a", "#62a25c"),
  lime: P("#4c7e2a", "#8ab432", "#d2dc52"),
  olive: P("#4e6034", "#7d9148", "#b9c274"),
  gold: P("#b0701c", "#e4a422", "#f8d648"),
  amber: P("#9a4a16", "#dc7a1e", "#f6b23a"),
  red: P("#74201a", "#c23c1e", "#f07a2a"),
  rose: P("#b85c84", "#ee96b2", "#ffd8e2"),
  teal: P("#10362f", "#1c5446", "#3f8062"),
  blue: P("#173c44", "#256066", "#55958a"),
  willow: P("#5c7a2c", "#98b43c", "#d6dc6c"),
  plum: P("#4a2450", "#7c3a78", "#c070a8"),
};
export const BARK = { brown: hex("#5a4030"), grey: hex("#6c6a62"), dark: hex("#3a2c26"), red: hex("#9a5434"), white: hex("#e8e4d8"), pale: hex("#a89c88"), ash: hex("#8a8478") };
const ramp = (p: Pal, t: number) => (t < 0.5 ? mix(p[0], p[1], t * 2) : mix(p[1], p[2], t * 2 - 1));

type Crown = { pal: Pal; nc: V3; rnd: () => number; lvl?: number; rough?: number; facet?: number; flatten?: number; leafy?: number };
/** One leaf: a diamond from p along dir. */
export function leafCard(f: Mesh, p: V3, dir: V3, L: number, Wd: number, c0: V3, c1: V3, n: V3) {
  const d = norm(dir), sd = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), mid = add(p, mul(d, L * 0.45)), tip = add(p, mul(d, L));
  const a = f.v(p, c0, n, 0.8, 0.9), b = f.v(add(mid, mul(sd, Wd)), c1, n, 1, 1), c = f.v(tip, c1, n, 1, 1), e = f.v(add(mid, mul(sd, -Wd)), c0, n, 1, 1);
  f.quad(a, b, c, e);
}
function leafBlob(f: Mesh, c: V3, r: V3 | number, k: Crown) {
  const shift = (k.rnd() - 0.5) * 0.3, j = k.rnd() * 100;
  if (k.leafy) {
    const R: V3 = typeof r === "number" ? [r, r, r] : r, rnd = k.rnd;
    for (let i = 0; i < k.leafy; i++) {
      let u: V3;
      do u = [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1]; while (u[0] * u[0] + u[1] * u[1] + u[2] * u[2] > 1);
      const p: V3 = [c[0] + u[0] * R[0], c[1] + u[1] * R[1], c[2] + u[2] * R[2]], t = clamp(u[1] * 0.4 + 0.5 + shift + (rnd() - 0.5) * 0.5);
      leafCard(f, p, [(rnd() - 0.5) * 1.2, -0.9 + rnd() * 0.8, (rnd() - 0.5) * 1.2], 0.2 + rnd() * 0.14, 0.075 + rnd() * 0.04, ramp(k.pal, t * 0.8), ramp(k.pal, clamp(t + 0.2)), norm([u[0], u[1] + 0.8, u[2]]));
    }
    return;
  }
  blob(f, c, r, (u, p) => ramp(k.pal, clamp(u[1] * 0.42 + 0.5 + shift + (n3(p[0] * 0.9, p[1] * 0.9, p[2] * 0.9, j) - 0.5) * 0.4)), {
    seed: j, rough: k.rough ?? 0.24, freq: 1.7, lvl: k.lvl ?? 2, facet: k.facet ?? 0.45, nc: k.nc, nb: 0.55, flat: k.flatten ?? 0.6, turn: k.rnd() * 6,
    open: (u) => clamp(0.4 + 0.6 * (u[1] * 0.5 + 0.5)), wind: 0.6,
  });
  const R3: V3 = typeof r === "number" ? [r, r, r] : r;
  if (R3[0] > 0.5) flakes(f, c, R3, Math.round(40 + 55 * Math.min(4, R3[0])), (t) => ramp(k.pal, clamp(t + shift)), k.nc, k.rnd, k.flatten ?? 0.6);
}
/** Small leaf points standing off a crown's surface, so its edge is leaves and not a balloon. */
export function flakes(f: Mesh, c: V3, R: V3, n: number, col: (t: number) => V3, nc: V3, rnd: () => number, flat = 0.6, seed = 0, rough = 0.24) {
  for (let i = 0; i < n; i++) {
    let u: V3;
    do u = [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1]; while (u[0] * u[0] + u[1] * u[1] + u[2] * u[2] > 1 || u[0] * u[0] + u[1] * u[1] + u[2] * u[2] < 0.05);
    u = norm(u);
    if (u[1] < -flat * 0.8) continue;
    const d = 0.93, p: V3 = [c[0] + u[0] * R[0] * d, c[1] + u[1] * R[1] * d, c[2] + u[2] * R[2] * d], s = Math.min(0.34, 0.07 * (R[0] + R[2])) * (0.6 + rnd() * 0.8);
    const t1 = norm(cross(u, [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5])), tip = add(p, add(mul(u, s * 1.6), [0, -s * (0.3 + rnd() * 1.0), 0])), nn = norm(add(norm(sub(p, nc)), [0, 0.4, 0])), t = clamp(u[1] * 0.42 + 0.5 + (rnd() - 0.5) * 0.3);
    const a = f.v(add(p, mul(t1, s)), col(t * 0.85), nn, 0.8, 0.8), b = f.v(add(p, mul(t1, -s)), col(t * 0.85), nn, 0.8, 0.8), e = f.v(tip, col(clamp(t + 0.18)), nn, 1, 1);
    f.tri(a, b, e);
  }
}
function flare(l: Limb, k = 0.9, h = 0.7) {
  for (let i = 0; i < l.p.length; i++) l.r[i] *= 1 + k * Math.exp(-Math.max(0, l.p[i][1]) / h);
  return l;
}
const barkCol = (base: V3, seed: number, moss = 0.3) => (_i: number, _k: number, p: V3): V3 => {
  const n = n3(p[0] * 2.3, p[1] * 0.7, p[2] * 2.3, seed), m = n3(p[0] * 0.9, p[1] * 0.5, p[2] * 0.9, seed + 9);
  let c = tone(base, 0.78 + 0.45 * n);
  if (m < moss && p[1] < 5) c = mix(c, hex("#5f7a34"), 0.75 * clamp((moss - m) * 6) * clamp(1 - p[1] / 5));
  return c;
};
const dirOf = (az: number, el: number): V3 => [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)];
const end = (l: Limb) => l.p[l.p.length - 1];
const out = (b: Mesh, f: Mesh): MeshData[] => [b.done(), f.done()];

export type TreeOpt = { leafy?: number; h?: number; spread?: number; pal?: Pal; bark?: V3; r?: number; lean?: number; limbs?: number; blobR?: number; flatness?: number; trunk?: number; moss?: number; stems?: number; fall?: number };

/** A broad tree: a stout stem, forking limbs, a crown of clouds. */
export function broadleaf(seed: number, o: TreeOpt = {}): MeshData[] {
  const rnd = rng(seed), b = new Mesh("bark"), f = new Mesh("foliage", true);
  const h = o.h ?? 14, spread = o.spread ?? h * 0.45, r = o.r ?? h * 0.032, tf = o.trunk ?? 0.42, pal = o.pal ?? PAL.oak, col = barkCol(o.bark ?? BARK.brown, seed, o.moss ?? 0.35);
  const la = rnd() * TAU, lean = o.lean ?? 0.08;
  const trunk = flare(grow(rnd, [0, -0.6, 0], [Math.cos(la) * lean, 1, Math.sin(la) * lean], h * tf + 0.6, r, r * 0.72, 7, { wob: 0.12, bend: [-Math.cos(la) * lean, 0.2, -Math.sin(la) * lean] }));
  tube(b, trunk, 8, col, { lobes: (i) => (i < 2 ? 0.28 - i * 0.12 : 0) });
  const top = end(trunk), nc: V3 = [top[0], top[1] + h * 0.12, top[2]], K: Crown = { pal, nc, rnd, flatten: 0.55 };
  const nl = o.limbs ?? 3 + Math.floor(rnd() * 3), bR = o.blobR ?? h * 0.2, fl = o.flatness ?? 0.72, a0 = rnd() * TAU;
  for (let i = 0; i < nl; i++) {
    const az = a0 + (i / nl) * TAU + (rnd() - 0.5) * 0.7, el = 0.35 + rnd() * 0.6, L = spread * (0.55 + rnd() * 0.5);
    const start = trunk.p[trunk.p.length - 1 - (i % 2)];
    const l = grow(rnd, start, dirOf(az, el), L, r * 0.5, r * 0.14, 5, { bend: [0, 0.5, 0], wob: 0.25 });
    tube(b, l, 6, col);
    const R = bR * (0.75 + rnd() * 0.5);
    leafBlob(f, add(end(l), [0, R * 0.25, 0]), [R, R * fl, R], K);
    if (rnd() < 0.75) {
      const m = l.p[2 + Math.floor(rnd() * 2)], l2 = grow(rnd, m, dirOf(az + (rnd() < 0.5 ? 1 : -1) * (0.6 + rnd() * 0.5), el * 0.6 + 0.15), L * 0.6, r * 0.28, r * 0.08, 4, { bend: [0, 0.4, 0], wob: 0.25 });
      tube(b, l2, 5, col);
      const R2 = bR * (0.5 + rnd() * 0.4);
      leafBlob(f, add(end(l2), [0, R2 * 0.2, 0]), [R2, R2 * fl, R2], K);
    }
  }
  const lt = grow(rnd, top, [(rnd() - 0.5) * 0.4, 1, (rnd() - 0.5) * 0.4], h * (1 - tf) * 0.55, r * 0.55, r * 0.15, 4, { wob: 0.2 });
  tube(b, lt, 6, col);
  const RT = bR * (0.9 + rnd() * 0.35);
  leafBlob(f, add(end(lt), [0, RT * 0.2, 0]), [RT, RT * fl, RT], K);
  return out(b, f);
}

/** A tall pine: a long bare stem, warm above, and flat pads of needles at the top. */
export function pine(seed: number, o: TreeOpt = {}): MeshData[] {
  const rnd = rng(seed), b = new Mesh("bark"), f = new Mesh("foliage", true);
  const h = o.h ?? 22, r = o.r ?? h * 0.02, pal = o.pal ?? PAL.blue, la = rnd() * TAU, lean = o.lean ?? 0.1, base = o.bark ?? BARK.red;
  const trunk = flare(grow(rnd, [0, -0.6, 0], [Math.cos(la) * lean, 1, Math.sin(la) * lean], h + 0.6, r, r * 0.3, 10, { wob: 0.1, bend: [-Math.cos(la) * lean * 1.4, 0, -Math.sin(la) * lean * 1.4] }), 0.6);
  tube(b, trunk, 7, (_i, _k, p) => tone(mix(hex("#5c4a40"), base, clamp((p[1] - h * 0.2) / (h * 0.35))), 0.8 + 0.4 * n3(p[0] * 3, p[1] * 0.8, p[2] * 3, seed)));
  const top = end(trunk), K: Crown = { pal, nc: [top[0], h * 0.55, top[2]], rnd, flatten: 0.35, rough: 0.3 };
  const nl = o.limbs ?? 5 + Math.floor(rnd() * 4), a0 = rnd() * TAU;
  for (let i = 0; i < nl; i++) {
    const s = 0.58 + (0.4 * i) / nl + rnd() * 0.04, k = Math.min(trunk.p.length - 2, Math.floor(s * 10)), st = mix(trunk.p[k], trunk.p[k + 1], s * 10 - k);
    const az = a0 + i * 2.4 + (rnd() - 0.5) * 0.6, L = h * (0.1 + 0.14 * rnd()) * (1.25 - (s - 0.58)), l = grow(rnd, st, dirOf(az, 0.1 + rnd() * 0.3), L, r * 0.35, r * 0.1, 4, { bend: [0, 0.35, 0], wob: 0.3 });
    tube(b, l, 5, () => tone(base, 0.8));
    const R = L * (0.62 + rnd() * 0.3);
    leafBlob(f, add(end(l), [0, R * 0.1, 0]), [R, R * (0.26 + rnd() * 0.1), R * (0.75 + rnd() * 0.3)], K);
  }
  const R = h * 0.11;
  leafBlob(f, add(top, [0, 0.3, 0]), [R, R * 0.4, R], K);
  // a couple of dead stubs lower down
  for (let i = 0; i < 3; i++) {
    const k = 3 + i, az = rnd() * TAU;
    tube(b, grow(rnd, trunk.p[k], dirOf(az, 0.1), 0.8 + rnd() * 1.2, r * 0.18, 0.03, 2, { wob: 0.3 }), 4, () => hex("#6a5a4c"));
  }
  return out(b, f);
}

/** A fir of stacked, ragged skirts. */
export function conifer(seed: number, o: TreeOpt = {}): MeshData[] {
  const rnd = rng(seed), b = new Mesh("bark"), f = new Mesh("foliage", true);
  const h = o.h ?? 18, r = o.r ?? h * 0.02, pal = o.pal ?? PAL.teal, R0 = o.spread ?? h * 0.2, bare = o.trunk ?? 0.2;
  const trunk = flare(grow(rnd, [0, -0.6, 0], [0, 1, 0], h * 0.97 + 0.6, r, 0.03, 6, { wob: 0.03 }), 0.5);
  tube(b, trunk, 6, barkCol(o.bark ?? BARK.dark, seed, 0.2));
  const tiers = Math.round(h / 1.9), sides = 9;
  for (let t = 0; t < tiers; t++) {
    const u = t / (tiers - 1), y = h * (bare + (1 - bare) * u * 0.97), R = R0 * (1 - u * 0.86) * (0.85 + rnd() * 0.3), th = (h * (1 - bare)) / tiers * 1.7, tw = rnd() * 6;
    const ring: V3[] = [], tips: number[] = [];
    for (let k = 0; k < sides; k++) {
      const a = tw + (k / sides) * TAU, rr = R * (0.7 + rnd() * 0.55), dy = -R * (0.25 + rnd() * 0.35);
      ring.push([Math.cos(a) * rr, y + dy, Math.sin(a) * rr]);
      tips.push(rr / R);
    }
    const apex: V3 = [0, y + th, 0], under: V3 = [0, y - R * 0.1, 0];
    for (let k = 0; k < sides; k++) {
      const A = ring[k], B = ring[(k + 1) % sides], sh = rnd() * 0.3;
      const n = norm(mix(norm(cross(sub(B, A), sub(apex, A))), norm([A[0] + B[0], R * 1.2, A[2] + B[2]]), 0.5));
      const nn: V3 = n[1] < 0 ? mul(n, -1) : n;
      const ia = f.v(A, ramp(pal, clamp(0.55 + sh + 0.3 * u)), nn, 0.7, 1), ib = f.v(B, ramp(pal, clamp(0.5 + sh + 0.3 * u)), nn, 0.7, 1), ic = f.v(apex, ramp(pal, 0.12 + sh * 0.5), nn, 0.2, 0.6);
      f.tri(ia, ib, ic);
      const dn: V3 = [0, -1, 0], ja = f.v(A, tone(pal[0], 0.7), dn, 0.7, 0.3), jb = f.v(B, tone(pal[0], 0.7), dn, 0.7, 0.3), jc = f.v(under, tone(pal[0], 0.55), dn, 0.2, 0.2);
      f.tri(ja, jb, jc);
    }
  }
  return out(b, f);
}

/** A birch: thin white stems, a loose crown of small clouds. */
export function birch(seed: number, o: TreeOpt = {}): MeshData[] {
  const rnd = rng(seed), b = new Mesh("bark"), f = new Mesh("foliage", true);
  const h = o.h ?? 13, pal = o.pal ?? PAL.gold, stems = o.stems ?? 1 + Math.floor(rnd() * 3), a0 = rnd() * TAU;
  for (let s = 0; s < stems; s++) {
    const az = a0 + (s / stems) * TAU + rnd() * 0.5, lean = stems > 1 ? 0.14 + rnd() * 0.14 : (o.lean ?? 0.08), hh = h * (0.8 + rnd() * 0.3), r = (o.r ?? 0.17) * (0.8 + rnd() * 0.4);
    const trunk = flare(grow(rnd, [Math.cos(az) * 0.2, -0.6, Math.sin(az) * 0.2], [Math.cos(az) * lean, 1, Math.sin(az) * lean], hh + 0.6, r, 0.04, 9, { wob: 0.1, bend: [-Math.cos(az) * lean * 0.6, 0, -Math.sin(az) * lean * 0.6] }), 0.5, 0.4);
    tube(b, trunk, 6, (i, k, p) => (n3(p[0] * 9, p[1] * 2.2, p[2] * 9, seed + s) > 0.7 - (p[1] < 1.5 ? 0.25 : 0) ? hex("#2e2a28") : tone(o.bark ?? BARK.white, 0.9 + 0.12 * n3(p[0], p[1] * 3, p[2], 3))));
    const top = end(trunk), K: Crown = { pal, nc: [top[0], hh * 0.7, top[2]], rnd, lvl: 2, rough: 0.3, facet: 0.5, flatten: 0.7, leafy: o.leafy };
    const nb = 11 + Math.floor(rnd() * 5);
    for (let i = 0; i < nb; i++) {
      const u = 0.45 + (0.55 * i) / nb, k = Math.min(trunk.p.length - 2, Math.floor(u * 9)), st = trunk.p[k], a = rnd() * TAU, L = hh * (0.08 + 0.14 * rnd()) * (1.3 - u);
      const l = grow(rnd, st, dirOf(a, 0.5 + rnd() * 0.4), L, 0.05, 0.02, 3, { bend: [0, -0.5, 0], wob: 0.3 });
      tube(b, l, 4, () => hex("#3a3230"));
      const R = hh * (0.04 + rnd() * 0.035);
      leafBlob(f, end(l), [R * 1.25, R * 0.8, R * 1.25], K);
    }
    leafBlob(f, add(top, [0, -0.2, 0]), hh * 0.07, K);
  }
  return out(b, f);
}

/** A willow: a leaning stem, limbs that arch over, curtains that hang to the water. */
export function willow(seed: number, o: TreeOpt = {}): MeshData[] {
  const rnd = rng(seed), b = new Mesh("bark"), f = new Mesh("foliage", true);
  const h = o.h ?? 10, r = o.r ?? 0.55, pal = o.pal ?? PAL.willow, la = o.lean !== undefined ? 0 : rnd() * TAU, lean = o.lean ?? 0.25, col = barkCol(o.bark ?? hex("#4c4034"), seed, 0.5);
  const trunk = flare(grow(rnd, [0, -0.6, 0], [Math.cos(la) * lean, 1, Math.sin(la) * lean], h * 0.5 + 0.6, r, r * 0.7, 6, { wob: 0.2 }), 0.8);
  tube(b, trunk, 8, col, { lobes: (i) => (i < 2 ? 0.25 : 0) });
  const top = end(trunk), K: Crown = { pal, nc: [top[0], h * 0.6, top[2]], rnd, flatten: 0.4, rough: 0.3 };
  const nl = o.limbs ?? 7, a0 = rnd() * TAU, fall = o.fall ?? 1;
  for (let i = 0; i < nl; i++) {
    const az = a0 + (i / nl) * TAU + (rnd() - 0.5) * 0.5, L = h * (0.55 + rnd() * 0.35);
    const l = grow(rnd, top, dirOf(az, 0.9 + rnd() * 0.3), L, r * 0.4, 0.05, 7, { bend: [Math.cos(az) * 0.9, -1.5, Math.sin(az) * 0.9], wob: 0.2 });
    tube(b, l, 5, col);
    for (let j = 2; j < l.p.length; j++) {
      const p = l.p[j], R = h * (0.085 + rnd() * 0.04);
      if (j % 2 === 0) leafBlob(f, add(p, [0, R * 0.3, 0]), [R * 1.2, R * 0.7, R * 1.2], K);
      const ns = 30;
      for (let s = 0; s < ns; s++) {
        const q = add(p, [(rnd() - 0.5) * R * 2.2, R * 0.1, (rnd() - 0.5) * R * 2.2]), Ls = Math.min(q[1] - 0.15, (2.5 + rnd() * 5.5) * fall * (h / 10)), w = 0.045 + rnd() * 0.06;
        if (Ls < 0.5) continue;
        const od = norm([q[0] - top[0], 0.5, q[2] - top[2]]), side = norm(cross(od, [0, 1, 0])), sway: V3 = [(rnd() - 0.5) * 0.5, 0, (rnd() - 0.5) * 0.5];
        const sh = rnd() * 0.3, seg = 4;
        let prev: [number, number] | null = null;
        for (let t = 0; t <= seg; t++) {
          const u = t / seg, c = add(add(q, [0, -Ls * u, 0]), mul(sway, u * u)), ww = w * (1 - u * 0.6), colr = ramp(pal, clamp(0.3 + sh + u * 0.45));
          const ia = f.v(add(c, mul(side, ww)), colr, od, 0.5 + u * 0.5, 0.5 + 0.5 * u), ib = f.v(add(c, mul(side, -ww)), colr, od, 0.5 + u * 0.5, 0.5 + 0.5 * u);
          if (prev) f.quad(prev[0], prev[1], ib, ia);
          prev = [ia, ib];
        }
      }
    }
  }
  return out(b, f);
}

/** A poplar: a tall flame. */
export function poplar(seed: number, o: TreeOpt = {}): MeshData[] {
  const rnd = rng(seed), b = new Mesh("bark"), f = new Mesh("foliage", true);
  const h = o.h ?? 20, r = o.r ?? h * 0.016, pal = o.pal ?? PAL.lime;
  const trunk = flare(grow(rnd, [0, -0.6, 0], [0, 1, 0], h * 0.9 + 0.6, r, 0.05, 6, { wob: 0.05 }), 0.5);
  tube(b, trunk, 6, barkCol(o.bark ?? BARK.ash, seed, 0.2));
  const K: Crown = { pal, nc: [0, h * 0.4, 0], rnd, flatten: 0.8, rough: 0.28, facet: 0.5 }, n = 5, W = o.spread ?? h * 0.085;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), y = h * (0.3 + 0.62 * u), w = W * (0.75 + 0.6 * Math.sin(Math.PI * (0.25 + u * 0.7))) * (0.9 + rnd() * 0.25);
    leafBlob(f, [(rnd() - 0.5) * W * 0.5, y, (rnd() - 0.5) * W * 0.5], [w, h * 0.13, w], K);
  }
  return out(b, f);
}

/** A dead tree, bare and crooked. */
export function snag(seed: number, o: TreeOpt = {}): MeshData[] {
  const rnd = rng(seed), b = new Mesh("bark"), f = new Mesh("foliage", true);
  const h = o.h ?? 11, r = o.r ?? 0.4, base = o.bark ?? hex("#9a9284"), col = (_i: number, _k: number, p: V3) => tone(base, 0.75 + 0.4 * n3(p[0] * 2, p[1], p[2] * 2, seed));
  const trunk = flare(grow(rnd, [0, -0.6, 0], [0.1, 1, 0.05], h + 0.6, r, r * 0.3, 8, { wob: 0.22 }), 0.7);
  tube(b, trunk, 7, col);
  for (let i = 0; i < 6; i++) {
    const k = 3 + (i % 5), az = rnd() * TAU, L = h * (0.15 + rnd() * 0.22);
    const l = grow(rnd, trunk.p[k], dirOf(az, 0.3 + rnd() * 0.5), L, trunk.r[k] * 0.5, 0.03, 4, { wob: 0.6, bend: [0, 0.5, 0] });
    tube(b, l, 5, col);
    if (rnd() < 0.6) tube(b, grow(rnd, l.p[2], dirOf(az + 1, 0.6), L * 0.5, 0.05, 0.02, 3, { wob: 0.5 }), 4, col);
  }
  return out(b, f);
}

/** A bush: a few clouds on the ground; `fall` > 0 dots it with flowers of that many per cloud. */
export function bush(seed: number, o: TreeOpt & { flower?: V3 } = {}): MeshData[] {
  const rnd = rng(seed), f = new Mesh("foliage", true), s = new Mesh("foliage", true), pal = o.pal ?? PAL.oak, size = o.h ?? 1.4, n = o.limbs ?? 2 + Math.floor(rnd() * 3);
  const K: Crown = { pal, nc: [0, -size * 0.3, 0], rnd, lvl: 1, facet: 0.5, flatten: 0.5, rough: 0.3 };
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU, d = i ? size * (0.4 + rnd() * 0.5) : 0, R = size * (0.5 + rnd() * 0.4), c: V3 = [Math.cos(a) * d, R * 0.45, Math.sin(a) * d];
    leafBlob(f, c, [R, R * 0.75, R], K);
    if (o.flower)
      for (let k = 0; k < 9; k++) {
        const u = norm([rnd() - 0.5, rnd() * 0.9 + 0.1, rnd() - 0.5]), p = add(c, [u[0] * R * 1.02, u[1] * R * 0.78, u[2] * R * 1.02]);
        blob(s, p, 0.07 + rnd() * 0.05, () => o.flower!, { lvl: 0, facet: 0.3, rough: 0 });
      }
  }
  return [f.done(), s.done()];
}
export { ramp };

/** A hanging bough with single leaves, to frame a picture: it runs along +x and droops. */
export function spray(seed: number, o: { pal?: Pal; L?: number; twigs?: number } = {}): MeshData[] {
  const rnd = rng(seed), b = new Mesh("bark"), f = new Mesh("foliage", true), pal = o.pal ?? PAL.lime, L = o.L ?? 3.6;
  const main = grow(rnd, [0, 0, 0], [1, 0.15, 0], L, 0.06, 0.012, 8, { bend: [0, -0.9, 0], wob: 0.25 });
  tube(b, main, 5, () => hex("#3a2c26"));
  const leaves = (l: Limb) => {
    for (let i = 1; i < l.p.length; i++)
      for (let k = 0; k < 5; k++) {
        const p = mix(l.p[i - 1], l.p[i], rnd()), t = rnd();
        leafCard(f, p, [(rnd() - 0.5) * 1.6, -0.75 + rnd() * 0.9, (rnd() - 0.5) * 1.6], 0.17 + rnd() * 0.12, 0.06 + rnd() * 0.035, ramp(pal, t * 0.7), ramp(pal, clamp(t + 0.3)), norm([rnd() - 0.5, 1, rnd() - 0.5]));
      }
  };
  leaves(main);
  const nt = o.twigs ?? 9;
  for (let i = 0; i < nt; i++) {
    const k = 1 + Math.floor(rnd() * 7), sgn = i % 2 ? 1 : -1;
    const l = grow(rnd, main.p[k], [0.6, -0.1 - rnd() * 0.4, sgn * (0.5 + rnd() * 0.6)], L * (0.25 + rnd() * 0.25), 0.02, 0.006, 5, { bend: [0, -1.1, 0], wob: 0.3 });
    tube(b, l, 4, () => hex("#3a2c26"));
    leaves(l);
  }
  return out(b, f);
}
