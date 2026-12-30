// The other trees of the flooded forest, made to be painted, beside the one on its roots (painted-flood.ts): the tall one that stands out over the rest, the young ones,
// the dead one with a nest, and the one that has fallen over the water and grows on. In all of them y 0 is the water's surface; what stands on the bottom goes 2.5 m under it.
import { Mesh, UP, add, along, at, clamp, cross, hex, len, lerp, mix, mul, norm, rng, smooth, sub, tone, tube, type Limb, type V3 } from "./mesh";
import { TAU, azel, ball, draw, plan, ramp, type Grow, type Plan, type Style } from "./painted";
import { barky } from "./painted-forms";
import { colours, curve, dab, detailOf, h1, habitOf, r_ } from "./painted-kit";
import type { MeshData, Model } from "./types";

const DEEP = 2.5;
/** The wood is wet and dark where it stands in the water, and green a little way over it. */
const wet = (c: V3, p: V3, k: number): V3 => {
  // (the ring at the bottom is never seen: dark, it would darken all of a trunk that has only a few)
  const y = p[1] < -1 ? 1.3 : p[1] + 0.3 * Math.sin(k * 2.3 + p[0]);
  return mix(mix(c, hex("#4a5330"), 0.6 * smooth(1.7, 0.5, y) * (0.4 + 0.6 * h1(k * 3.1 + Math.floor(p[1] * 2)))), hex("#1d1b15"), 0.8 * smooth(0.35, 0.02, y));
};
/** A trunk that comes up out of the water: its foot goes down to the bottom, and swells by `k` over the lowest `up` metres. */
function footed(l: Limb, k: number, up: number) {
  l.p[0] = [l.p[0][0], -DEEP, l.p[0][2]];
  l.p.forEach((p, i) => (l.r[i] *= 1 + k * Math.exp(-((Math.max(0, p[1]) / up) ** 1.4))));
}

// ------------------------------------------------------------ the tall one

/** One flat piece of its crown: how high, how far out it goes and how wide it is (shares of the tree's height), to which side, of how many plates. */
interface Tier { y: number; s: number; n: number; off?: number; az?: number; on?: number }
const TALL: { high: number; lean: number; bend: number; fork?: number; tiers: Tier[]; dead?: number }[] = [
  { high: 1, lean: 0.02, bend: 0.012, tiers: [{ y: 0.94, s: 0.26, n: 8 }] }, // one bole, one wide thin roof
  { high: 0.86, lean: 0.1, bend: 0.03, tiers: [{ y: 0.95, s: 0.2, n: 6, off: 0.05 }, { y: 0.76, s: 0.22, n: 6, off: 0.15, az: 0.3 }] }, // leaning, two roofs to one side
  { high: 0.94, lean: 0.01, bend: 0.015, fork: 0.5, tiers: [{ y: 0.95, s: 0.2, n: 6, off: 0.12, on: 0 }, { y: 0.78, s: 0.17, n: 5, off: 0.17, az: Math.PI, on: 1 }] }, // two stems
  { high: 1.16, lean: 0.02, bend: 0.02, tiers: [{ y: 0.97, s: 0.1, n: 4 }, { y: 0.87, s: 0.12, n: 4, off: 0.12, az: 0.4 }, { y: 0.75, s: 0.13, n: 4, off: 0.15, az: 2.9 }, { y: 0.62, s: 0.1, n: 3, off: 0.13, az: 5.2 }] }, // the tallest: small roofs, one over another
  { high: 0.9, lean: 0.03, bend: 0.02, dead: 2, tiers: [{ y: 0.92, s: 0.18, n: 5, off: 0.12, az: 0.2 }, { y: 0.8, s: 0.2, n: 6, off: 0.16, az: 2.4 }] }, // old: half its crown gone, bare arms where it was
  { high: 0.8, lean: 0.16, bend: 0.075, tiers: [{ y: 0.94, s: 0.27, n: 8, off: 0.05 }] }, // bent twice on its way up
];
function tallwood(g: Grow, habit: number): Style {
  const { h } = g, H = TALL[habit], to = g.r(0, TAU), lean = azel(to, 0), side = azel(to + 1.5, 0), r0 = 0.024 * h,
    on = (y: number, k: number): V3 => add([0, y * h, 0], add(mul(lean, H.lean * h * y ** 1.3), mul(side, k * H.bend * h)));
  const bole = g.trunk([[0, 0, 0], on(0.22, 1), on(0.46, -0.7), on(0.7, 0.8), on(H.fork ? H.fork + 0.02 : 0.9, 0)], r0, r0 * (H.fork ? 0.8 : 0.5), { flare: 0, n: 14 });
  if (H.fork) { bole.p.splice(0, bole.p.length); bole.r.splice(0, bole.r.length); bole.w.splice(0, bole.w.length); const ps = [on(0, 0), on(H.fork * 0.35, 1), on(H.fork * 0.7, -0.5), on(H.fork, 0)]; for (let i = 0; i <= 12; i++) { const s = (i / 12) ** 1.3; bole.p.push(curve(ps, s)), bole.r.push(lerp(r0, r0 * 0.82, s)), bole.w.push(0.25 * clamp(curve(ps, s)[1] / h) ** 1.6); } }
  footed(bole, 1.15, 0.075 * h);
  const heads = H.fork ? H.tiers.map((t) => g.limb(bole, 0.97, add(on(t.y - 0.05, 0), mul(azel(to + (t.az ?? 0), 0), (t.off ?? 0) * h)), { r: r0 * 0.66, end: r0 * 0.3, along: 0.7, up: 1.3, crook: 0.05, level: 0, n: 9 })) : [bole];
  for (const t of H.tiers) {
    const stem = heads[t.on ?? 0], mid = add(on(t.y, 0), mul(azel(to + (t.az ?? 0), 0), (t.off ?? 0) * h)), arms: Limb[] = [], S = 1.14 * t.s * h, from = clamp((t.y - 0.1) / 0.9, 0.5, 0.97), turn = g.r(0, TAU);
    // limbs that go up and out like the ribs of an umbrella, with a thin roof of leaves over them, in plates
    const n = Math.max(2, Math.round(t.n * 0.75)), far = (t.off ?? 0) > 0 && !H.fork;
    const root = far ? g.limb(stem, from, add(mid, [0, -0.045 * h, 0]), { r: r0 * 0.5, end: r0 * 0.24, along: 0.5, up: 0.5, crook: 0.07, n: 7 }) : stem;
    for (let i = 0; i < n; i++) {
      const az = turn + ((i + g.r(-0.2, 0.2)) / n) * TAU, e = add(mid, add(mul(azel(az, 0), S * g.r(0.5, 0.72)), [0, -S * g.r(0.1, 0.2), 0]));
      arms.push(g.limb(root, far ? g.r(0.55, 0.96) : H.fork ? g.r(0.72, 0.98) : g.r(from, 0.99), e, { r: r0 * 0.3, end: r0 * 0.1, along: 0.5, up: 0.25, crook: 0.07, level: far ? 2 : 1 }));
    }
    for (let i = 0; i < t.n + 1; i++) {
      const az = turn + 0.4 + (i / t.n) * TAU + g.r(-0.3, 0.3), rho = i === t.n ? 0 : S * g.r(0.56, 0.84), out = azel(az, 0), R = S * (i === t.n ? 0.42 : g.r(0.3, 0.46)),
        c = add(mid, add(mul(out, rho), [0, -0.36 * S * (rho / S) ** 2 + g.r(-0.07, 0.07) * S, 0]));
      g.hold(g.mass(c, R, { up: norm(along(UP, out, 0.2)), out, long: g.r(1.15, 1.5), high: 0.5, under: 0.16, hang: 0.14, shade: g.r(-0.5, 0.6), rough: 0.34 }), { r: r0 * 0.1, from: arms, up: 0.3 });
      if (i < t.n && g.R() < 0.6) { const r = R * g.r(0.34, 0.5), a = az + g.r(-0.5, 0.5); g.hold(g.mass(add(c, add(mul(azel(a, 0), R * 1.15), [0, -0.12 * R, 0])), r, { out: azel(a, 0), long: 1.4, high: 0.34, under: 0.1, shade: g.r(0, 0.7), rough: 0.36 }), { r: r0 * 0.07, from: arms }); }
    }
  }
  // (and a second storey under the roof, in its shade and nearer the stem: with the roof alone it was a plate on a pole from far off)
  for (const t of H.tiers) {
    const stem = heads[t.on ?? 0], mid = add(on(t.y, 0), mul(azel(to + (t.az ?? 0), 0), (t.off ?? 0) * h)), S = 1.14 * t.s * h, turn = g.r(0, TAU), n = Math.max(2, Math.round(t.n * 0.6));
    if ((t.off ?? 0) > 0 && !H.fork) continue;
    for (let i = 0; i < n; i++) { const out = azel(turn + ((i + g.r(-0.25, 0.25)) / n) * TAU, 0), c = add(mid, add(mul(out, S * g.r(0.34, 0.6)), [0, -S * g.r(0.42, 0.7), 0])); g.hold(g.mass(c, S * g.r(0.2, 0.31), { out, long: 1.3, high: 0.55, under: 0.2, shade: g.r(0.3, 1), rough: 0.36 }), { r: r0 * 0.12, from: [stem], up: 0.4 }); }
  }
  // stubs of limbs it has lost on its way up, and what is bare in its crown
  for (let i = 0; i < 3 + (H.dead ?? 0); i++) { const s = i < 3 ? g.r(0.45, 0.72) : 0.74 + 0.12 * (i - 3), b = at(bole, s), big = i >= 3; if (H.fork && i) break; g.limb(bole, s, along(b.p, azel(to + 2 + i * 2.2, big ? 0.7 : 0.25), h * (big ? 0.17 : g.r(0.02, 0.045))), { r: r0 * (big ? 0.3 : 0.2), end: r0 * (big ? 0.05 : 0.1), along: 0.2, up: 0.5, crook: 0.12, level: big ? 1 : 2 }); }
  const bark = barky(["#7d7466", "#a69b88", "#cbc1ae"]);
  return { leaf: ["#1b381d", "#33602a", "#547f35", "#7d9a48"], accent: "#8f9443", spray: { long: 0.72, wide: 0.72 }, bark: (p, u, k, n) => wet(bark(p, u, k, n), p, k), dab: 0.42, wide: 0.5, lift: 0.6, droop: 0, stray: 0.4, rim: 0.6, relief: 0.07, arms: 5, layered: 2.6, lumps: 9, puff: [0.1, 0.02], hem: 0.32, whole: 0.3, stout: 1.05, pale: [0.94, 0.97] };
}
/** Where a stem is so high up. */
const stemAt = (l: Limb, y: number): V3 => { let j = 1; while (j < l.p.length - 1 && l.p[j][1] < y) j++; const p = l.p[j - 1], q = l.p[j]; return mix(p, q, clamp((y - p[1]) / Math.max(1e-3, q[1] - p[1]))); };
/** What holds a tree up in the mud: ridges that come out of the trunk and run down and away from it, each into the water by itself. `up`, `out`: how high they begin (m) and how far
 *  out they go, in thicknesses of the trunk (`r0`). */
function ridges(m: Mesh, p: Plan, detail: number, R: () => number, o: { n: number; r0: number; up: [number, number]; out: [number, number]; thick: [number, number]; cs: V3[] }) {
  const stem = p.wood[0].l, to = R() * TAU, { n, r0, cs } = o;
  for (let i = 0; i < n; i++) {
    const a = to + ((i + r_(R, -0.25, 0.25)) / n) * TAU, up = r_(R, ...o.up), d = r0 * r_(R, ...o.out), wind = r_(R, -0.35, 0.35), k = 0.86 + 0.28 * R(), thick = r0 * r_(R, ...o.thick),
      on = (y: number, q: number, w: number): V3 => { const b = stemAt(stem, Math.max(0, y)), e = azel(a + w, 0); return [b[0] + e[0] * q, y, b[2] + e[2] * q]; },
      ps = [on(up, r0 * 0.5, 0), on(up * 0.62, r0 * 0.98, wind * 0.2), on(up * 0.3, lerp(r0, d, 0.36), wind * 0.6), on(0.25, d * 0.86, wind), on(-DEEP, d * 1.25, wind * 1.2)];
    if (!detail) { if (i % 2) continue; const s: V3 = azel(a + Math.PI / 2, 0), P = [0, 0.4, 0.75].map((t) => curve(ps, t)), nn = norm(add(azel(a + 1.2, 0), [0, 0.4, 0])), q = (x: V3, w: number, y: number) => m.v(along(x, s, w), wet(tone(cs[1], k), [x[0], y, x[2]], i), nn, 0, 0.7), v = [q(P[0], 0, 3), q(P[1], thick * 1.6, 1.5), q(P[1], -thick * 1.6, 1.5), q([P[2][0], -0.2, P[2][2]], 0, 0)]; m.tri(v[0], v[1], v[2]), m.tri(v[1], v[3], v[2]); continue; }
    const seg = [0, 4, 10][detail], sides = [0, 4, 7][detail], l: Limb = { p: [], r: [], w: [] };
    for (let j = 0; j <= seg; j++) { const t = j / seg; l.p.push(curve(ps, t)), l.r.push(thick * lerp(1, 0.62, t) * (0.35 + 0.65 * smooth(0, 0.3, t))), l.w.push(0); }
    tube(m, l, sides, (j, q, x) => wet(tone(ramp(cs, 0.45 + 0.4 * (h1(q * 5.3 + i) - 0.5) + 0.3 * (h1(j * 3.1 + q * 7.7 + i) - 0.5)), k), x, q + i), { open: 0.75, relief: detail === 2 ? (j, q) => 1 + 0.14 * Math.cos(q * 2.7 + i) + 0.12 * (h1(q * 3.1 + j * 7.9 + i) - 0.5) : undefined });
  }
}
function buttresses(p: Plan, detail: number, seed: number): MeshData[] {
  const m = new Mesh("bark"), { h } = p;
  ridges(m, p, detail, rng(seed * 401 + 3), { n: [7, 6, 8, 7, 9, 6][habitOf(seed)], r0: 0.024 * h, up: [0.08 * h, 0.19 * h], out: [2.6, 4.4], thick: [0.34, 0.56], cs: colours("#6f6759", "#a0957f", "#cabfa9") });
  return [m.done()];
}

// ------------------------------------------------------------ the young ones

/** Each stem: where it stands, how tall it is, how far it leans out, and to which side (shares of the tallest one's height). */
const YOUNG: [x: number, z: number, h: number, lean: number, az: number][][] = [
  [[0, 0, 1, 0.08, 1], [0.34, 0.2, 0.62, 0.16, 0.4], [-0.3, 0.26, 0.78, 0.12, 2.6]],
  [[-0.72, 0.1, 0.42, 0.1, 3], [-0.4, 0, 0.62, 0.06, 2], [-0.02, -0.08, 0.84, 0.05, 1], [0.38, 0.03, 1, 0.1, 0.2], [0.74, 0.18, 0.7, 0.2, 0.1]], // in a line, taller and taller
  [[0, 0, 1, 0.05, 2], [0.12, 0.08, 0.86, 0.5, 0.2]], // two from one foot, one hanging far out over the water
  [[0, 0, 1, 0.05, 0], [0.16, 0.1, 0.9, 0.12, 0.6], [-0.16, 0.08, 0.94, 0.14, 2.7], [0.04, -0.18, 0.82, 0.16, 4.7], [-0.1, 0.24, 0.72, 0.2, 1.8], [0.22, -0.1, 0.66, 0.22, 5.6]], // a tuft
  [[0, 0, 1, 0.12, 4], [0.5, 0.3, 0.3, 0.1, 1], [-0.42, 0.34, 0.24, 0.1, 2], [0.3, -0.42, 0.34, 0.1, 5], [-0.52, -0.2, 0.28, 0.1, 3]], // one, and its seedlings round it
  [[0.12, 0, 0.9, 0.42, 0], [-0.06, 0.12, 1, 0.34, 2.2], [-0.06, -0.12, 0.82, 0.46, 4.1], [0, 0.02, 0.7, 0.1, 1]], // spread like the fingers of a fan
];
function youngwood(g: Grow, habit: number): Style {
  const { h } = g;
  for (const [x, z, k, lean, az] of YOUNG[habit]) {
    const H = h * k, r = 0.0125 * H + 0.012, d = azel(az, 0), b: V3 = [x * h, 0, z * h], on = (y: number, w = 0): V3 => add(b, add(mul(d, lean * H * y ** 1.5 + w * 0.02 * H), [0, y * H, 0])),
      l = g.trunk([on(0), on(0.33, 1), on(0.66, -1), on(0.97)], r, r * 0.35, { flare: 0, n: 7 });
    l.p[0] = [l.p[0][0], 0.1 * H, l.p[0][2]], l.r[0] = r * 1.2;
    const n = Math.round(3 + 3 * k), turn = g.r(0, TAU);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, a = turn + i * 2.4, out = azel(a, 0), y = lerp(0.52, 0.99, u ** 0.8), reach = H * lerp(0.17, 0.04, u) * g.r(0.8, 1.25), R = H * lerp(0.13, 0.1, u) * g.r(0.85, 1.15);
      g.hold(g.mass(add(on(y), add(mul(out, reach), [0, 0.03 * H, 0])), R, { up: norm(along(UP, out, 0.3)), out, long: 1.25, high: 0.6, under: 0.2, hang: 0.1, shade: g.r(-0.4, 0.7), rough: 0.36 }), { r: r * 0.4, from: [l], up: 0.4 });
    }
  }
  // (bark and leaf of the great ones they grow into, a little fresher)
  const bark = barky(["#3b3429", "#5f5444", "#7f725e"]);
  return { leaf: ["#264125", "#497436", "#7a9f49", "#b3c46a"], accent: "#c2ad55", spray: { long: 0.3, wide: 0.8 }, bark: (p, u, k, n) => wet(bark(p, u, k, n), p, k), dab: 0.24, wide: 0.55, lift: 0.6, droop: 0, stray: 0.5, rim: 0.6, relief: 0.05, arms: 0, lumps: 8, puff: [0.34, 0.06], hem: 0.34, whole: 0.25, stout: 1.6 };
}
/** They stand on thin legs, as the old ones do. */
function legs(p: Plan, detail: number, seed: number): MeshData[] {
  const R = rng(seed * 577 + 9), { h } = p, m = new Mesh("bark"), cs = colours("#211d18", "#3c342b", "#574c3e");
  YOUNG[habitOf(seed)].forEach(([x, z, k], s) => {
    const H = h * k, n = Math.round(4 + 4 * k), to = R() * TAU, c: V3 = [x * h, 0, z * h];
    for (let i = 0; i < n; i++) {
      const a = to + ((i + r_(R, -0.3, 0.3)) / n) * TAU, y = H * r_(R, 0.1, 0.27), d = H * r_(R, 0.07, 0.17), r = 0.007 * H + 0.01, o = azel(a, 0), f = (q: number, yy: number): V3 => [c[0] + o[0] * q, yy, c[2] + o[2] * q], ps = [f(0, y), f(d * 0.5, y * 0.86), f(d * 0.92, y * 0.3), f(d * 1.1, -DEEP * 0.5)];
      if (!detail) { if (i % 3 || s > 2) continue; const e = azel(a + 1.57, 0), P = [0, 0.45, 0.8].map((t) => curve(ps, t)), v = [m.v(P[0], cs[1], UP, 0, 0.7), m.v(along(P[1], e, r * 2.4), cs[0], UP, 0, 0.7), m.v(along(P[1], e, -r * 2.4), cs[0], UP, 0, 0.7), m.v([P[2][0], -0.2, P[2][2]], cs[0], UP, 0, 0.7)]; m.tri(v[0], v[1], v[2]), m.tri(v[1], v[3], v[2]); continue; }
      const seg = [0, 3, 6][detail], l: Limb = { p: [], r: [], w: [] }; for (let j = 0; j <= seg; j++) l.p.push(curve(ps, j / seg)), l.r.push(r * lerp(1.2, 0.7, j / seg) * (detail === 1 ? 1.25 : 1)), l.w.push(0);
      tube(m, l, detail === 2 ? 5 : 3, (j, q, v) => wet(ramp(cs, 0.35 + 0.5 * h1(j * 3.1 + q * 7.7 + i)), v, q + i), { open: 0.8 });
    }
  });
  return [m.done()];
}

// ------------------------------------------------------------ the dead one

const DEAD: { top: number; lean: number; girth: number; arms: [s: number, az: number, el: number, L: number][]; nest?: [arm: number, s: number] }[] = [
  { top: 0.74, lean: 0.05, girth: 0.04, arms: [[0.72, 0.3, 0.95, 0.46], [0.56, 2.6, 0.6, 0.27], [0.86, 4.4, 0.5, 0.16]], nest: [0, 0.5] }, // broken off, one great arm that goes up past the break, a nest on it
  { top: 1, lean: 0.14, girth: 0.026, arms: [[0.5, 1, 0.1, 0.1], [0.62, 3.6, 0.2, 0.16], [0.74, 5.4, 0.15, 0.12], [0.84, 2.2, 0.3, 0.1]] }, // a leaning pole with stubs
  { top: 0.4, lean: 0.03, girth: 0.036, arms: [[0.95, 0.2, 1.05, 0.62], [0.9, 2.5, 0.75, 0.5], [0.82, 4.3, 0.5, 0.3], [0.5, 5.6, 0.1, 0.14]], nest: [0, 0.6] }, // it parted low into three, each its own length
  { top: 0.52, lean: 0.06, girth: 0.07, arms: [[0.6, 2, 0.5, 0.2], [0.8, 4.6, 0.7, 0.14]] }, // a thick hollow one, torn off low
  { top: 0.8, lean: 0.52, girth: 0.034, arms: [[0.5, 0.2, 0.5, 0.26], [0.64, 5.7, 0.2, 0.3], [0.76, 0.6, -0.1, 0.28], [0.88, 5.9, 0.1, 0.2]] }, // bowed over the water, its arms hanging out to one side
  { top: 0.92, lean: 0.05, girth: 0.032, arms: [[0.4, 0, 0.1, 0.26], [0.47, 2.4, 0.2, 0.38], [0.6, 4.6, 0.15, 0.2], [0.68, 1.1, 0.3, 0.3], [0.8, 3.3, 0.3, 0.13], [0.9, 5.4, 0.5, 0.16]], nest: [1, 0.62] }, // wide, all its arms level: where the cormorants dry their wings
];
function deadwood(g: Grow, habit: number): Style {
  const { h } = g, H = DEAD[habit], to = g.r(0, TAU), d = azel(to, 0), r0 = H.girth * h, on = (y: number): V3 => add(mul(d, H.lean * h * y ** 1.8), [g.r(-0.015, 0.015) * h, y * H.top * h, g.r(-0.015, 0.015) * h]),
    trunk = g.trunk([[0, 0, 0], on(0.34), on(0.68), on(1)], r0, r0 * (H.top < 0.8 ? 0.62 : 0.24), { flare: 0, n: 11 });
  footed(trunk, 0.75, 0.05 * h);
  for (let i = 0; i < 4; i++) { const a = azel(to + i * 1.7, 0), q = at(trunk, 0.97); g.limb(trunk, 0.93, add(q.p, add(mul(a, q.r * 0.75), [0, h * 0.075 * (i ? g.r(0.25, 0.8) : 1), 0])), { r: q.r * 0.55, end: 0.015, along: 1, up: 0.6, crook: 0.02, n: 2, level: i < 2 ? 1 : 2 }); }
  H.arms.forEach(([s, az, el, L]) => {
    const b = at(trunk, s), l = g.limb(trunk, s, along(b.p, azel(to + az, el), L * h), { r: r0 * clamp(1.5 * L + 0.12, 0.2, 0.64), end: r0 * 0.07, along: 0.25, up: el > 0.6 ? 0.7 : 0.3, crook: 0.11, level: 1, n: 9 });
    const kids = L > 0.24 ? 4 : 2;
    for (let k = 0; k < kids; k++) { const s1 = lerp(0.36, 0.86, (k + 0.4) / kids), q = at(l, s1), LL = L * h * g.r(0.2, 0.42) * (1.2 - s1), t = g.limb(l, s1, along(q.p, norm(add(q.t, add(mul(ball(g.R), 0.9), [0, 0.35, 0]))), LL), { r: r0 * 0.12, end: 0.012, level: 2, n: 4, crook: 0.14 }); if (LL > 0.05 * h) { const e = at(t, 0.5); g.limb(t, 0.5, along(e.p, norm(add(e.t, mul(ball(g.R), 1))), LL * 0.5), { r: r0 * 0.05, end: 0.008, level: 3, n: 3, crook: 0.14 }); } }
  });
  const bare = barky(["#7c7468", "#a59c8e", "#cfc7b9"]);
  return { leaf: ["#2a3219", "#4c5729", "#727b3a", "#9a9c58"], bark: (p, u, k, n) => wet(mix(bare(p, u, k, n), hex("#51463a"), 0.85 * smooth(0.55, 0.85, 0.5 + 0.5 * Math.sin(k * 1.3 + p[1] * 0.6) - 0.5 * u)), p, k), dab: 0.18, spray: { long: 0.3, wide: 0.8 }, wide: 0.6, relief: 0.16, arms: 4, stout: 1.4, sides: 4 };
}
/** A nest of sticks in it, and the roots that hold it still. */
function nested(p: Plan, detail: number, seed: number): MeshData[] {
  const H = DEAD[habitOf(seed)], R = rng(seed * 331 + 17), m = new Mesh("bark"), stem = p.wood[0].l, { h } = p, r0 = H.girth * h, cs = colours("#463b2f", "#7d725f", "#b0a591"), limbs = p.wood.filter((w) => w.level === 1).slice(2).map((w) => w.l);
  ridges(m, p, detail, R, { n: 5 + (seed % 4), r0, up: [2.2 * r0, 5 * r0], out: [1.9, 3], thick: [0.32, 0.5], cs });
  // bark that is still on it hangs down in strips; and holes where birds have nested
  if (detail) {
    for (let i = 0; i < [0, 5, 16][detail]; i++) { const s = r_(R, 0.3, 0.92), q = at(stem, s), a = R() * TAU, o = azel(a, 0), f = along(q.p, o, q.r * 1.03), L = Math.min(f[1] - 0.3, r0 * r_(R, 1.6, 5)); if (L < 0.2) continue; const e = along(f, UP, -L, o, R() < 0.3 ? r0 * 0.5 : r0 * 0.06); dab(m, f, e, azel(a + 1.57, 0), r0 * r_(R, 0.12, 0.26), norm(along(o, UP, 0.2)), hex("#85776a"), hex(R() < 0.5 ? "#6b5c4b" : "#94867a"), 0, 0.05, 0.7); }
    for (let i = 0; i < 3; i++) { const q = at(stem, 0.5 + 0.13 * i), a = R() * TAU, o = azel(a, 0), f = along(q.p, o, q.r * 1.05), e = q.r * r_(R, 0.22, 0.34); dab(m, along(f, UP, -e), along(f, UP, e), azel(a + 1.57, 0), e * 1.2, o, hex("#1c1712"), hex("#2b231b"), 0, 0, 0.3); }
  }
  if (H.nest) {
    const [arm, s] = H.nest, b = arm < 0 ? at(stem, 1) : at(limbs[arm] ?? stem, s), c: V3 = along(b.p, UP, b.r * 0.6 + 0.16), W = 0.62 + 0.012 * h, sticks = colours("#4c3f2f", "#6d5c45", "#94836a");
    // a flat heap: far off a dark cap, near by its sticks, laid across one another and sticking out
    for (let j = 0; j < [2, 5, 8][detail]; j++) { const N = [5, 8, 12][detail], y = lerp(-0.22, 0.22, j / Math.max(1, [2, 5, 8][detail] - 1)), w = W * (0.62 + 0.36 * Math.sin(((y + 0.3) / 0.6) * 2.4)); if (j === 0 || detail === 0) { const v0 = m.v([c[0], c[1] + y, c[2]], sticks[0], j ? UP : [0, -1, 0], 0, 0.3), ring = Array.from({ length: N }, (_, k) => m.v([c[0] + Math.cos((k / N) * TAU) * w, c[1] + y + (j ? 0 : 0.12), c[2] + Math.sin((k / N) * TAU) * w], ramp(sticks, 0.3 + 0.4 * h1(k + j)), norm([Math.cos((k / N) * TAU), j ? 0.6 : -0.4, Math.sin((k / N) * TAU)]), 0, 0.6)); for (let k = 0; k < N; k++) j ? m.tri(v0, ring[(k + 1) % N], ring[k]) : m.tri(v0, ring[k], ring[(k + 1) % N]); } }
    if (!detail) { const N = 5, P = (k: number, y: number, w: number): V3 => [c[0] + Math.cos((k / N) * TAU) * w, c[1] + y, c[2] + Math.sin((k / N) * TAU) * w]; for (let k = 0; k < N; k++) { const nn = azel(((k + 0.5) / N) * TAU, 0), v = [P(k, -0.1, W * 0.7), P(k + 1, -0.1, W * 0.7), P(k + 1, 0.22, W * 0.94), P(k, 0.22, W * 0.94)].map((x, q) => m.v(x, sticks[q > 1 ? 1 : 0], nn, 0, 0.6)); m.quad(v[0], v[3], v[2], v[1]); } }
    const many = [0, 26, 120][detail];
    for (let i = 0; i < many; i++) { const a = R() * TAU, y = -0.2 + 0.46 * R(), w = W * (0.6 + 0.36 * Math.sin(((y + 0.3) / 0.6) * 2.4)), o = azel(a, 0), t = azel(a + 1.57 + r_(R, -0.6, 0.6), r_(R, -0.22, 0.22)), L = W * r_(R, 0.5, 1), q: V3 = [c[0] + o[0] * w, c[1] + y, c[2] + o[2] * w], th = detail === 2 ? 0.028 : 0.06; dab(m, along(q, t, -L / 2), along(q, t, L / 2), norm(cross(t, o)), th, norm(along(o, UP, 0.4)), sticks[Math.floor(R() * 3)], sticks[1 + Math.floor(R() * 2)], 0, 0, 0.8); }
  }
  return [m.done()];
}

// ------------------------------------------------------------ the fallen one

/** How it lies: its length, how high its middle is over the water, how it bends, and where along it young stems stand and how tall they are (m). */
const FELL: { L: number; arch: number; bend: number; r: number; young: [s: number, h: number, side: number][]; dip: number }[] = [
  { L: 18, arch: 0.7, bend: 1.2, r: 0.72, dip: -1.1, young: [[0.24, 3.4, 0], [0.42, 5.8, 0.2], [0.58, 4.2, -0.2], [0.74, 6.8, 0.1], [0.9, 4.4, 0]] },
  { L: 15, arch: 0.3, bend: -1.6, r: 0.82, dip: -1.1, young: [[0.3, 7.6, 0], [0.52, 2.6, 0.3]] }, // one of its limbs has become a tree
  { L: 20, arch: 1.9, bend: 0.8, r: 0.66, dip: -1.3, young: [[0.36, 2.4, 0.2], [0.48, 3, -0.2], [0.6, 2.2, 0]] }, // a bridge high over the water
  { L: 16, arch: 0.4, bend: 2.2, r: 0.74, dip: 1.5, young: [[0.5, 3.2, 0], [0.8, 4.8, 0.3], [0.97, 6.2, 0]] }, // its head has turned up again
  { L: 17, arch: 0.2, bend: 0.5, r: 0.94, dip: -0.9, young: [[0.2, 1.8, 0.3], [0.33, 2.8, -0.3], [0.46, 2, 0.2], [0.6, 3.2, 0], [0.7, 2.2, -0.3]] }, // thick and old, sunk in to its middle
  { L: 19, arch: 0.9, bend: -0.9, r: 0.62, dip: -0.5, young: [[0.66, 6, 0], [0.82, 7.4, 0.2], [0.94, 5.2, -0.2]] }, // all that grows on it is at its head
];
function fallenwood(g: Grow, habit: number): Style {
  const H = FELL[habit], k = g.h / 9, L = H.L * k, l: Limb = { p: [], r: [], w: [] }, n = 13;
  for (let i = 0; i <= n; i++) { const s = i / n; l.p.push([(s - 0.5) * L, k * (0.55 * H.r + H.arch * Math.sin(s * Math.PI * 0.95) + H.dip * s ** 3 + 0.1 * Math.sin(s * 9 + habit)), k * (H.bend * Math.sin(s * Math.PI) + 0.24 * Math.sin(s * 8 + habit))]), l.r.push(k * H.r * lerp(1, H.dip > 1 ? 0.2 : 0.34, s) * (1 + 0.35 * Math.exp(-s * 16))), l.w.push(0); }
  g.wood.push({ l, level: 0 });
  // stumps of limbs on it, and dead ones that go down into the water
  for (let i = 0; i < 6; i++) { const s = 0.42 + 0.1 * i, b = at(l, s), down = i % 3 === 0, a = azel((i % 2 ? 1 : -1) * (1.57 - 0.6), down ? -0.5 : g.r(0.1, 0.6)); g.limb(l, s, along(b.p, a, k * (down ? 3 : g.r(0.7, 2.4))), { r: b.r * 0.42, end: b.r * (down ? 0.14 : 0.08), along: 0.3, up: down ? -0.6 : 0.3, crook: 0.1, level: down ? 1 : 2 }); }
  // its own crown, dead: limbs that spread from its head, some down into the water, some up out of it
  const end = at(l, 1), side = norm(cross(end.t, UP));
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + habit, s = lerp(0.8, 0.995, i / 6), b = at(l, s), d = norm(add(mul(end.t, 1.1), add(mul(side, 0.8 * Math.cos(a)), mul(UP, 0.62 * Math.sin(a) + 0.12)))), LL = k * g.r(1.8, 3.6), q = g.limb(l, s, along(b.p, d, LL), { r: b.r * g.r(0.4, 0.62), end: 0.02, along: 0.5, up: 0.25, crook: 0.1, level: 2, n: 7 });
    for (let j = 0; j < 3; j++) { const c = at(q, 0.35 + 0.2 * j); g.limb(q, 0.35 + 0.2 * j, along(c.p, norm(add(c.t, mul(ball(g.R), 0.9))), LL * g.r(0.2, 0.4)), { r: c.r * 0.6, end: 0.01, level: 3, n: 3, crook: 0.12 }); }
  }
  for (const [s, hh, sd] of H.young) {
    const b = at(l, s), H1 = hh * k, r = 0.017 * H1 + 0.02, a = azel(g.r(0, TAU), 0), foot = along(b.p, UP, b.r * 0.5, [0, 0, 1], sd * b.r), on = (y: number, w = 0): V3 => add(foot, add(mul(a, (0.1 * y ** 1.6 + 0.025 * w) * H1), [0, y * H1, 0])), st: Limb = { p: [], r: [], w: [] };
    for (let i = 0; i <= 8; i++) { const u = i / 8; st.p.push(curve([on(0), on(0.33, 1), on(0.66, -1), on(0.98)], u)), st.r.push(r * lerp(1.3, 0.3, u ** 0.7)), st.w.push(0.3 * u * u); }
    g.wood.push({ l: st, level: 1 });
    const N = Math.round(4 + 0.9 * hh), turn = g.r(0, TAU);
    for (let i = 0; i < N; i++) { const u = (i + 0.5) / N, o = azel(turn + i * 2.4, 0), R = H1 * lerp(0.17, 0.1, u) * g.r(0.85, 1.2), rho = H1 * lerp(0.2, 0.03, u) * g.r(0.8, 1.25); g.hold(g.mass(add(on(lerp(0.46, 1, u ** 0.85)), mul(o, rho)), R, { up: norm(along(UP, o, 0.3)), out: o, long: 1.2, high: 0.55, under: 0.22, hang: 0.14, shade: g.r(-0.5, 0.6), rough: 0.34 }), { r: r * 0.45, from: [st], up: 0.35 }); }
  }
  // (all of that is dead and lies still)
  for (const w of g.wood) if (w.l.p.some((p) => p[1] < 0.3)) w.l.w = w.l.w.map(() => 0);
  // ferns along its back
  for (let i = 0; i < 7; i++) { const s = 0.1 + 0.8 * ((i + g.r(0.1, 0.9)) / 7), b = at(l, s); for (let j = 0; j < 5; j++) g.frond("feather", along(b.p, UP, b.r * 0.86), azel(j * 1.26 + i, 0.75), k * g.r(0.7, 1.15), { bow: 0.55, half: k * 0.13, stalk: 0.08 }); }
  const bark = barky(["#4c4437", "#706653", "#958973"]);
  return { leaf: ["#22401f", "#447031", "#769845", "#b0c068"], accent: "#c0a850", spray: { long: 0.42, wide: 0.78 }, bark: (p, _u, q, n) => wet(bark(p, 0.2, q, n), p, q), dab: 0.3, wide: 0.5, lift: 0.5, droop: 0.05, stray: 0.45, rim: 0.55, relief: 0.1, arms: 6, lumps: 8, puff: [0.12, 0.02], hem: 0.34, whole: 0.25, stout: 1 };
}
/** Its roots, torn out of the bottom and standing up in the air with the earth still in them; and moss all along its back. */
function torn(p: Plan, detail: number, seed: number): MeshData[] {
  const R = rng(seed * 733 + 1), k = p.h / 9, H = FELL[habitOf(seed)], l = p.wood[0].l, m = new Mesh("bark"), fol = new Mesh("foliage"), b = at(l, 0), W = k * H.r * 3.1, earth = colours("#30251c", "#574636", "#7f6b52"), c: V3 = [b.p[0], b.p[1] + 0.18 * W, b.p[2]], N = [7, 12, 20][detail],
    P = (u: number, a: number, d: number): V3 => [c[0] - u, c[1] + Math.sin(a) * d, c[2] + Math.cos(a) * d];
  // the plate of earth: broken at its rim, hollow toward the trunk
  const rim = Array.from({ length: N }, (_, i) => W * (0.62 + 0.3 * h1(i * 3.1 + seed) + 0.1 * Math.sin(i * 2.1))), ring = (u: number, f: number, dark: number, nx: number) => rim.map((r, i) => { const a = (i / N) * TAU, x = P(u + 0.12 * k * (h1(i * 7.7 + u) - 0.5), a, r * f); return m.v(x, wet(tone(ramp(earth, 0.35 + 0.5 * h1(i * 5.1 + f * 9)), dark), x, i), norm([nx, Math.sin(a), Math.cos(a)]), 0, 0.7); });
  const bands = [ring(-0.5 * k, 0.4, 0.8, 0.9), ring(0.05 * k, 0.94, 0.95, 0.5), ring(0.4 * k, 1, 1, -0.4), ...(detail ? [ring(0.62 * k, 0.62, 1.1, -1.1)] : [])], mid = m.v(P(0.72 * k, 0, 0), earth[1], [-1, 0, 0], 0, 0.7);
  for (let j = 0; j + 1 < bands.length; j++) for (let i = 0; i < N; i++) m.quad(bands[j][i], bands[j][(i + 1) % N], bands[j + 1][(i + 1) % N], bands[j + 1][i]);
  const last = bands[bands.length - 1]; for (let i = 0; i < N; i++) m.tri(last[i], last[(i + 1) % N], mid);
  if (detail) for (let i = 0; i < [0, 6, 46][detail]; i++) { const a = R() * TAU, d = W * 0.86 * Math.sqrt(R()), q = P(k * (0.42 + 0.34 * (1 - d / W) + 0.06 * R()), a, d), e = k * r_(R, 0.12, 0.34); if (q[1] < 0.2) continue; const o = norm([-1, 0.5 * Math.sin(a), 0.5 * Math.cos(a)]), t = azel(R() * TAU, 0), side = norm(cross(o, [0, Math.cos(i), Math.sin(i)])); dab(m, along(q, side, -e), along(q, side, e, o, 0.08 * k + 0.02 * t[0]), norm(cross(o, side)), e * r_(R, 0.7, 1.1), norm(add(o, mul(side, 0.5 * (R() - 0.5)))), earth[Math.floor(R() * 2)], i % 6 ? earth[1 + (i % 2)] : hex("#8d8878"), 0, 0, 0.75); }
  // roots out of it, on all sides: thick at the plate, crooked, broken off
  const roots = [6, 9, 26][detail];
  for (let i = 0; i < roots; i++) {
    const a = ((i + r_(R, -0.3, 0.3)) / roots) * TAU * (i % 2 ? 1 : 1.0001) + 0.3, d = W * r_(R, 0.95, 1.5), u = k * r_(R, -0.1, 0.9), turn = r_(R, -0.4, 0.4), ps = [P(0.1 * k, a, W * 0.42), P(0.45 * k, a, W * 0.75), P(0.3 * k + u * 0.5, a + turn * 0.5, lerp(W * 0.75, d, 0.6)), P(u, a + turn, d)], r = k * r_(R, 0.07, 0.17);
    if (!detail) { const s: V3 = norm(cross(sub(ps[3], ps[0]), [1, 0, 0])), v = [m.v(along(ps[1], s, r * 1.7), earth[1], norm([-1, 0.3, 0]), 0, 0.8), m.v(along(ps[1], s, -r * 1.7), earth[0], norm([-1, 0.3, 0]), 0, 0.8), m.v(ps[3], earth[2], norm([-1, 0.3, 0]), 0, 0.8)]; m.tri(v[0], v[1], v[2]); continue; }
    const seg = detail === 2 ? 6 : 2, L: Limb = { p: [], r: [], w: [] }; for (let j = 0; j <= seg; j++) L.p.push(add(curve(ps, j / seg), mul(ball(R), j && detail === 2 ? 0.05 * k : 0))), L.r.push(r * lerp(1, 0.22, j / seg)), L.w.push(0);
    tube(m, L, detail === 2 ? 5 : 3, (j, q, x) => wet(ramp(earth, 0.5 + 0.7 * (h1(j * 3.3 + q * 5.1 + i) - 0.5) + 0.25 * (j / seg)), x, q), { open: 0.85 });
    if (detail === 2) for (let j = 0; j < 2; j++) { const e = at(L, r_(R, 0.45, 0.85)), dd = norm(add(e.t, mul(ball(R), 0.9))); tube(m, { p: [e.p, along(e.p, dd, 0.3 * k), along(e.p, dd, 0.55 * k, UP, -0.1 * k)], r: [r * 0.4, r * 0.24, 0.008], w: [0, 0, 0] }, 3, () => earth[1 + (j % 2)], { open: 0.85 }); }
  }
  // moss: strokes that lie along its back and hang over its sides, longer where it is thick
  const cs = colours("#2f3f1b", "#566a2c", "#8b9a48"), many = [0, 44, 620][detail];
  for (let i = 0; i < many; i++) { const s = 0.03 + 0.93 * R(), q = at(l, s), e = r_(R, -1, 1) * 1.45, sd: V3 = norm(cross(q.t, UP)), out = norm(add(mul(UP, Math.cos(e)), mul(sd, Math.sin(e)))), f = along(q.p, out, q.r * 1.02), down = norm(add(mul(sd, Math.sign(e) * Math.cos(e)), [0, -Math.abs(Math.sin(e)) - 0.05, 0])), lay = Math.abs(e) > 0.9 || i % 3 ? down : q.t, LL = (detail === 2 ? 0.26 : 0.8) * k * r_(R, 0.7, 1.4) * (Math.abs(e) > 1.1 ? 1.4 : 1); if (f[1] < 0.12) continue;
    const z = 0.5 + 0.4 * Math.cos(e) + 0.4 * (R() - 0.5); dab(fol, f, along(f, lay, LL, out, 0.03 * k), norm(cross(lay, out)), LL * 0.42, norm(along(out, UP, 0.4)), ramp(cs, z - 0.25), ramp(cs, z), 0, 0.03, 0.85); }
  return [m.done(), fol.done()];
}

// ------------------------------------------------------------

export const FLOODWOOD_BUDGET: Record<string, number[]> = { tallwood: [150, 1300, 12000], youngwood: [150, 1300, 9000], deadwood: [150, 900, 5000], fallenwood: [150, 1300, 12000] };
type Kind = (g: Grow, habit: number) => Style;
const OF: Record<string, { grow: Kind; h: (habit: number) => [number, number]; more: (p: Plan, detail: number, seed: number) => MeshData[] }> = {
  tallwood: { grow: tallwood, h: (b) => [31 * TALL[b].high, 35 * TALL[b].high], more: buttresses },
  youngwood: { grow: youngwood, h: (b) => [3.6 * [1, 1.05, 0.95, 0.9, 1.3, 1][b], 4.4 * [1, 1.05, 0.95, 0.9, 1.3, 1][b]], more: legs },
  deadwood: { grow: deadwood, h: (b) => [14 * [1.05, 1.2, 1.1, 0.9, 0.95, 1][b], 17 * [1.05, 1.2, 1.1, 0.9, 0.95, 1][b]], more: nested },
  // (of a height of 9 it has its own measures)
  fallenwood: { grow: fallenwood, h: () => [8.4, 9.7], more: torn },
};
export const FLOODWOOD_GROWN = Object.fromEntries(Object.entries(OF).filter(([k]) => k !== "fallenwood").map(([k, o]) => [k, [o.grow, o.h(0)] as [Kind, [number, number]]]));
const kept = new Map<string, Plan>();
export const FLOODWOOD: Record<string, Model> = Object.fromEntries(
  Object.entries(OF).map(([name, o]) => [name, ((seed, P) => {
    const s = Math.floor(seed), key = `${name}|${s}|${P.h ?? ""}`, detail = detailOf(P);
    let p = kept.get(key);
    if (!p) { p = plan(o.grow, o.h(habitOf(s)), s, P.h === undefined ? undefined : Number(P.h)); if (kept.size > 23) kept.delete(kept.keys().next().value!); kept.set(key, p); }
    // (its leaves get what the rest leaves)
    const rest = o.more(p, detail, s), left = FLOODWOOD_BUDGET[name][detail] - (name === "fallenwood" ? [0, 30, 0][detail] : 0) - rest.reduce((a, m) => a + m.indices!.length / 3, 0);
    // (far off a trunk is two pieces long: with its foot as thick as it is it would be a cone all the way up, and the ridges show the foot)
    const thin = (l: Limb): Limb => { const own = at(l, 0.3).r * 1.12; return { ...l, r: l.r.map((r) => Math.min(r, own)) }; }, fell = name === "fallenwood", wood = fell ? p.wood.filter((w, i) => detail === 2 || w.level < 2 || (detail === 1 && w.level === 2 && (w.l.w[w.l.w.length - 1] > 0 || i % 2 === 0))) : detail ? p.wood : p.wood.map((w) => (w.level ? w : { ...w, l: thin(w.l) }));
    return [...draw({ ...p, wood, fronds: detail === 2 ? p.fronds : detail ? p.fronds.filter((_, i) => i % 5 < 2) : [], budget: [left, left, left] }, detail), ...rest].filter((m) => m.indices!.length);
  }) as Model]),
);
