// The flooded forest, made to be painted: the great low tree that stands on its roots over the water, planks on posts, a flat
// boat and who goes in it, a bed of lotus. In all of them y 0 is the water's surface; what stands on the bottom goes 2.5 m under it.
import { Mesh, UP, add, along, at, clamp, hex, len, lerp, mix, mul, norm, rng, smooth, sub, tone, tube, type Limb, type V3 } from "./mesh";
import { DEG, TAU, azel, draw, plan, ramp, type Grow, type Plan, type Style } from "./painted";
import { barky, broad } from "./painted-forms";
import { bloom, floating, pad } from "./painted-cover";
import { breaks, built, quad, sheet, stick, timber, turned, yard, type Yard } from "./painted-homes";
import { colours, curve, dab, detailOf, h1, habitOf, mottle, r_ } from "./painted-kit";
import type { MeshData, Model, Params } from "./types";

const DEEP = 2.5;

// ------------------------------------------------------------ the tree on its roots

/** Where its roots meet and its trunk begins, a share of its height. */
export const KNOT = [0.36, 0.33, 0.39, 0.35, 0.32, 0.37];
/** How high the six habits stand to each other: not one level roof over the water. */
const HIGH = [1, 0.86, 1.24, 1.06, 1.1, 0.78];
export function rootwood(g: Grow, habit: number, half = false): Style {
  const as = [
      { spread: 0.6, first: 0.5, fork: 0.68, lean: 0.03, side: 0.15, n: 8, girth: 0.05 },
      { spread: 0.72, first: 0.48, fork: 0.6, lean: 0.06, side: 0.25, n: 9, girth: 0.056 }, // a roof
      { spread: 0.5, first: 0.54, fork: 0.74, lean: 0.03, side: 0.1, n: 7, girth: 0.046 }, // taller
      { spread: 0.66, first: 0.5, fork: 0.62, lean: 0.03, side: 0.2, n: 9, girth: 0.054, twin: 1 },
      { spread: 0.62, first: 0.48, fork: 0.64, lean: 0.12, side: 0.45, n: 7, girth: 0.05 }, // leaning over the channel
      { spread: 0.58, first: 0.52, fork: 0.68, lean: 0.04, side: 0.2, n: 8, girth: 0.05, dead: 1 },
    ][habit];
  broad(
    g,
    // (half grown: slimmer and more upright, on fewer boughs, its crown still open)
    half ? { ...as, spread: as.spread * 0.8, fork: as.fork + 0.06, n: as.n - 3, girth: as.girth * 0.78, twin: 0, dead: 0 } : as,
    { high: 0.6, under: 0.26, hang: 0.2, rough: 0.28, tilt: 0.26, long: 1.15, size: 1.2, crook: 0.14, flare: 0 },
  );
  // the trunk begins where its roots meet, and ends below in a blunt point among them
  const l = g.wood[0].l,
    y = KNOT[habit] * g.h,
    j = l.p.findIndex((p) => p[1] > y * 1.08),
    k = (y - l.p[j - 1][1]) / (l.p[j][1] - l.p[j - 1][1]),
    p = mix(l.p[j - 1], l.p[j], k),
    r = l.r[j];
  l.p.splice(0, j, add(p, [0, -1.5 * r, 0]), add(p, [0, -0.7 * r, 0]), p), l.r.splice(0, j, 0.25 * r, 0.85 * r, 1.12 * r), l.w.splice(0, j, 0, 0, 0);
  return {
    leaf: half ? ["#213a24", "#3f6a31", "#6a9244", "#a5b963"] : ["#1d3322", "#345a2e", "#577d3d", "#93a75a"],
    spray: { long: half ? 0.44 : 0.58, wide: 0.8, slant: 0.25 },
    accent: "#b3a653",
    bark: barky(["#3b3429", "#5f5444", "#7f725e"]),
    dab: 0.34,
    wide: 0.5,
    lift: 0.5,
    droop: 0.05,
    stray: 0.45,
    rim: 0.55,
    relief: 0.1,
    arms: 5,
    layered: 1.8,
    lumps: 9,
    puff: [0.12, 0.02],
    hem: 0.34,
    whole: 0.35,
    stout: 1.2,
  };
}
interface Root { ps: V3[]; r0: number; r1: number; k: number; rank: number }
/** Its roots, the same ones in every version. The trunk parts into a few thick legs, twisted round each other; from them and from the trunk crooked ones go out, each to its own
 *  height and width, thinner and thinner, forked, some of them into one another; and thin ones hang straight down. */
function rooted(p: Plan, seed: number): Root[] {
  const R = rng(seed * 613 + 21), { h } = p, habit = habitOf(seed), stem = p.wood[0].l, at0 = Math.max(0, stem.p.findIndex((q) => q[1] >= KNOT[habit] * h - 0.02)), knot = stem.p[at0], thick = Math.max(...stem.r.slice(0, at0 + 3)), out: Root[] = [],
    n = [13, 16, 11, 15, 14, 12][habit], wide = [0.42, 0.52, 0.34, 0.46, 0.45, 0.4][habit] * h, legs = [4, 5, 3, 5, 4, 4][habit], to = R() * TAU;
  for (let i = 0; i < legs; i++) {
    const a = to + (i / legs) * TAU + r_(R, -0.35, 0.35), turn = r_(R, 0.5, 1.1), foot = thick * r_(R, 1.5, 3.4), r = thick * r_(R, 0.46, 0.74), on = (b: number, d: number, y: number): V3 => { const q = azel(b, 0); return [knot[0] + q[0] * d, y, knot[2] + q[2] * d]; };
    out.push({ ps: [on(a, thick * 0.3, knot[1] + 0.5 * thick), on(a + 0.3 * turn, thick * 0.62, knot[1] * 0.74), on(a + 0.7 * turn, thick * r_(R, 0.75, 1.1), knot[1] * 0.42), on(a + turn, lerp(thick, foot, 0.62), knot[1] * 0.12), on(a + turn, foot, -DEEP)], r0: r, r1: r * r_(R, 0.4, 0.6), k: i, rank: 0 });
  }
  for (let i = 0; i < n; i++) {
    const u = (i * 0.618 + 0.2) % 1, a = to + i * 2.39996 + r_(R, -0.3, 0.3), q = azel(a, 0), side = azel(a + Math.PI / 2, 0), y0 = lerp(0.42 * knot[1], knot[1] + 0.05 * h, u), d = wide * lerp(0.3, 1, u) * r_(R, 0.8, 1.18), slant = i % 4 === 1, r = h * lerp(0.0085, 0.024, R() ** 1.4),
      on = (f: number, y: number, off: number): V3 => add(along([knot[0] * (1 - f), y, knot[2] * (1 - f)], q, d * f), mul(side, off * d));
const pow = r_(R, 1.7, slant ? 2 : 3.2), y = (f: number) => y0 * (1 - (f / 1.12) ** pow) * r_(R, 0.93, 1.07);
    out.push({ ps: [along([knot[0], y0, knot[2]], q, thick * 0.35), on(0.3, y(0.3), r_(R, -0.08, 0.08)), on(0.64, y(0.64), r_(R, -0.15, 0.15)), on(0.92, y(0.92), r_(R, -0.12, 0.12)), on(r_(R, 1.1, 1.24), -DEEP, r_(R, -0.14, 0.14))], r0: r, r1: r * r_(R, 0.3, 0.48), k: 10 + i, rank: 1 });
  }
  const stilts = out.filter((o) => o.rank === 1);
  stilts.forEach((o, i) => {
    const kids = o.r0 > 0.0165 * h ? 2 : i % 3 === 2 ? 0 : 1;
    for (let c = 0; c < kids; c++) {
      const s = r_(R, 0.24, 0.42) + 0.2 * c, b = curve(o.ps, s), foot = o.ps[4], a = Math.atan2(foot[2], foot[0]) + (c ? -1 : 1) * (R() < 0.5 ? 1 : -1) * r_(R, 0.22, 0.55), d = Math.hypot(foot[0], foot[2]) * r_(R, 0.6, 1.12), r = lerp(o.r0, o.r1, s) * r_(R, 0.55, 0.78), other = stilts[(i + 3 + 2 * c) % n],
        // (now and then into another root, and the two are one from there)
        end: V3 = (i + c) % 4 === 0 ? curve(other.ps, r_(R, 0.62, 0.8)) : [Math.cos(a) * d, -DEEP, Math.sin(a) * d], joined = end[1] > 0, m = mix(b, end, 0.5);
      // (it runs on downwards, or there is none)
      if (joined && (len(sub(end, b)) > 0.3 * h || end[1] > 0.7 * b[1] || Math.hypot(end[0] - b[0], end[2] - b[2]) > 1.5 * (b[1] - end[1]))) continue;
      out.push({ ps: [b, add(mix(b, end, 0.3), [r_(R, -0.012, 0.012) * h, (joined ? 0.06 : 0.16) * (b[1] - end[1]), r_(R, -0.012, 0.012) * h]), add(mix(b, end, 0.68), [r_(R, -0.012, 0.012) * h, (joined ? 0.06 : 0.17) * (b[1] - end[1]), r_(R, -0.012, 0.012) * h]), end], r0: r, r1: r * (joined ? 0.8 : r_(R, 0.35, 0.55)), k: 40 + i * 2 + c, rank: 2 });
    }
    for (let c = 0; c < (i % 2 ? 1 : 2); c++) {
      const b = curve(o.ps, r_(R, 0.2, 0.56)), low = R() < 0.6 ? -DEEP : b[1] * r_(R, 0.2, 0.6), sway = 0.012 * h, r = r_(R, 0.018, 0.042);
      out.push({ ps: [b, [b[0] + r_(R, -sway, sway), lerp(b[1], Math.max(low, 0), 0.5), b[2] + r_(R, -sway, sway)], [b[0] + r_(R, -sway, sway) * 2, low, b[2] + r_(R, -sway, sway) * 2]], r0: r, r1: r * 0.45, k: 80 + i * 2 + c, rank: 3 });
    }
  });
  return out;
}
/** Those roots drawn: of the trunk's own bark, wet and dark at the water with green over it, moss along their backs, hair where they are wet; and creepers let down from the crown, each a stem with its leaves on it. */
function arches(p: Plan, detail: number, seed: number): MeshData[] {
  const { h } = p, m = new Mesh("bark"), fol = new Mesh("foliage"), cs = colours("#211d18", "#3c342b", "#574c3e"), weed = hex("#3d4a27"), moss = colours("#38461f", "#66743a"), mud = hex("#1d1b15"), all = rooted(p, seed), hair = colours("#241f17", "#4a4a2c");
  for (const o of all) {
    if (o.rank > [1, 1, 3][detail]) continue;
    if (!detail) {
      // far off a root is one bent stroke, broad side to whoever looks along the water, and the next one across it
      const [a, b, c] = [0, 0.5, 0.86].map((t) => curve(o.ps, t)), out = norm([c[0] - a[0], 0, c[2] - a[2]]), side: V3 = o.k % 2 ? UP : [-out[2], 0, out[0]], w = o.r0 * (o.rank ? 2.6 : 3), n = norm(along(out, UP, 0.5)), col = (y: number) => ramp(cs, 0.25 + 0.25 * h1(o.k * 3.3) + 0.3 * clamp(y / (0.3 * h)));
      if (o.rank && o.k % 3 === 0) continue;
      const v = [m.v(along(a, side, w / 2), col(a[1]), n, 0, 0.7), m.v(along(a, side, -w / 2), col(a[1]), n, 0, 0.7), m.v(along(b, side, w * 0.4), col(b[1]), n, 0, 0.7), m.v(along(b, side, -w * 0.4), col(b[1]), n, 0, 0.7), m.v(c[1] > 0 ? [c[0], -0.3, c[2]] : c, mud, n, 0, 0.6)];
      m.tri(v[0], v[1], v[2]), m.tri(v[1], v[3], v[2]), m.tri(v[2], v[3], v[4]);
      continue;
    }
    const seg = [[3, 3, 7], [4, 4, 9], [3, 3, 5], [2, 2, 3]][o.rank][detail], sides = [[4, 4, 7], [3, 3, 4], [3, 3, 3], [3, 3, 3]][o.rank][detail], l: Limb = { p: [], r: [], w: [] }, e = (a: number) => h1(o.k * 3.7 + a * 1.9 + seed);
    for (let i = 0; i <= seg; i++) {
      const s = i / seg, c = curve(o.ps, s), crook = detail && o.rank < 3 ? 0.55 * o.r0 * Math.sin(s * (9 + 5 * e(1)) + o.k) * Math.sin(Math.PI * s) : 0;
      l.p.push([c[0] + crook * Math.cos(o.k * 2.1), c[1] + 0.6 * crook * Math.cos(s * 14 + o.k), c[2] + crook * Math.sin(o.k * 2.1)]), l.w.push(0);
      // thick where it leaves the other, thinner and thinner, with knots in it
      l.r.push(lerp(o.r0, o.r1, s ** 0.75) * (1 + (o.rank === 1 ? 0.5 : o.rank === 2 ? 0.12 : 0) * smooth(0.16, 0, s)) * (1 + 0.16 * Math.sin(s * 11 + o.k * 1.7) * (o.rank < 3 ? 1 : 0)) * [1.45, 1.12, 1][detail]);
    }
    tube(m, l, sides, (i, k, x) => {
      const c = l.p[i], up = clamp((x[1] - c[1]) / Math.max(0.01, l.r[i])), v = 0.4 + 0.5 * (h1(k * 5.3 + o.k * 1.3) - 0.5) + 0.3 * (h1(i * 3.1 + k * 7.7 + o.k) - 0.5) + 0.1 * clamp(x[1] / (0.3 * h)), damp = smooth(1.5, 0.2, x[1] + 0.35 * Math.sin(k * 2.3 + o.k)), own = ramp(cs, v - 0.2 * damp);
      const green = Math.max(0.62 * damp * (0.4 + 0.6 * h1(i + k * 3 + o.k)), up > 0.35 && o.rank < 3 ? 0.75 * smooth(0.45, 0.7, 0.5 + 0.5 * Math.sin(x[0] * 1.9 + x[2] * 2.3 + o.k)) * smooth(0.28 * h, 0.05 * h, x[1]) : 0);
      return mix(mix(own, mix(weed, ramp(moss, v), up), green), mud, 0.8 * smooth(0.28, 0.02, x[1]));
    }, { open: 0.8, relief: o.rank < 3 && detail ? (i, k) => 1 + 0.2 * Math.cos(((k / sides) * 2 + i * 0.09) * TAU + o.k) + 0.16 * (h1(k * 5.3 + o.k) - 0.5) + 0.1 * (h1(k * 3.1 + i * 7.9 + o.k) - 0.5) : undefined });
    if (detail < 2) continue;
    // root hair: from what is wet, and from the end of what hangs in the air
    const tip = o.ps[o.ps.length - 1], many = o.rank === 3 ? (tip[1] > 0 ? 4 : 0) : o.rank === 0 ? 5 : 3;
    for (let j = 0; j < many; j++) {
      let s = 0.94; if (o.rank < 3) { const y = 0.12 + 0.85 * e(j + 5); s = 0.5; for (let a = 0.3, b = 1, q = 0; q < 12; q++) (s = (a + b) / 2), curve(o.ps, s)[1] > y ? (a = s) : (b = s); }
      const c = at(l, s), g = azel(j * 2.4 + o.k, 0), f = along(c.p, g, 0.75 * c.r), L = Math.min(f[1] + 0.02, 0.16 + 0.34 * e(j + 9));
      if (L > 0.08) dab(m, f, along(f, UP, -L, g, 0.05), azel(j * 2.4 + o.k + 1.57, 0), 0.05, norm(along(g, UP, 0.3)), hair[0], hair[1], 0, 0, 0.7);
    }
  }
  // creepers from the under side of the crown: none to the water
  if (detail === 2) {
    const limbs = p.wood.filter((w) => w.level === 1), cg = colours("#2c4426", "#557338", "#8ea04f"), cane = hex("#4a4a2c");
    for (let i = 0, count = 9; i < count && limbs.length; i++) {
      const w = limbs[i % limbs.length], b = at(w.l, 0.42 + 0.5 * h1(i * 3.1 + seed)), L = Math.min(b.p[1] - 1.6, h * (0.14 + 0.2 * h1(i * 1.7 + seed))), sway: V3 = mul(azel(i * 2.4, 0), 0.03 * h), ps: V3[] = [along(b.p, UP, -0.5 * b.r), add(along(b.p, UP, -0.5 * L), sway), along(b.p, UP, -L)], k = detail === 2 ? 8 : 4;
      if (L < 0.8) continue;
      // its stem, to be seen all the way
      tube(m, { p: Array.from({ length: k + 1 }, (_, j) => curve(ps, j / k)), r: Array.from({ length: k + 1 }, (_, j) => lerp(detail === 2 ? 0.022 : 0.034, detail === 2 ? 0.01 : 0.02, j / k)), w: Array.from({ length: k + 1 }, (_, j) => 0.25 + (0.5 * j) / k) }, 3, () => cane, { open: 0.7 });
      const leaves = Math.round(L * (detail === 2 ? 5 : 2));
      for (let j = 0; j < leaves; j++) {
        const s = 0.12 + (0.88 * (j + 0.5 * h1(i + j * 3.3))) / leaves, e = curve(ps, s), a = j * 2.39996 + i, d = norm(along(azel(a, 0), UP, -0.75 + 0.5 * h1(j * 1.7 + i))), l = (detail === 2 ? 0.26 : 0.4) * (0.75 + 0.5 * h1(j * 3 + i));
        dab(fol, e, along(e, d, l), azel(a + 1.57, 0), l * 0.62, norm(along(azel(a, 0), UP, 0.9)), cg[0], cg[1 + (j % 2)], 0.25 + 0.5 * s, 0.4 + 0.5 * s, 0.8);
      }
    }
  }
  return [m.done(), fol.done()];
}

// ------------------------------------------------------------ planks on posts

/** A walk of planks along x, `span` long (6), `high` over the water (0.7), rising `rise` from end to end: the next goes on where it ends. */
const boardwalk: Model = (seed, P) => {
  const Y = yard(seed, P),
    habit = habitOf(seed),
    L = Number(P.span ?? 6),
    H = Number(P.high ?? 0.7),
    rise = Number(P.rise ?? 0),
    wide = Number(P.wide ?? 1.5),
    grey = hex(["#837868", "#776c5d", "#8d8270", "#7d7262", "#867b6a", "#716859"][habit]),
    post = hex("#5c5245"),
    wet = hex("#3a3a2e"),
    y = (x: number) => H + rise * (x / L),
    n = Math.round(L / [1.0, 0.44, 0.23][Y.detail]),
    stout = [1.35, 1.1, 1][Y.detail];
  // two beams under them
  for (const z of [-0.33, 0.33]) timber(Y, [-L / 2, y(-L / 2) - 0.13, z * wide], [L / 2, y(L / 2) - 0.13, z * wide], 0.11, 0.14, tone(grey, 0.72));
  for (let i = 0; i < n; i++) {
    const e = (q: number) => h1(i * 3.3 + q * 1.7 + Y.ph),
      x = lerp(-L / 2, L / 2, (i + 0.5) / n),
      off = 0.1 * (e(1) - 0.5),
      skew = 0.025 * (e(2) - 0.5);
    // one here and there is new, one is short
    const short = Y.detail && e(6) > 0.93 ? 0.3 : 0,
      c = e(7) > 0.9 ? mix(grey, hex("#b09a72"), 0.6) : tone(mix(grey, hex("#9c937f"), 0.45 * e(5)), 0.86 + 0.26 * e(8));
    timber(Y, [x - skew, y(x) - 0.03 + 0.016 * (e(3) - 0.5), -wide / 2 + off + short], [x + skew, y(x) - 0.03 + 0.016 * (e(4) - 0.5), wide / 2 + off], (L / n) * [1, 0.92, 0.9][Y.detail], 0.055, c);
  }
  // posts in pairs, that stand out over the planks; no two of a height
  const pairs = Math.max(1, Math.round(L / 3));
  for (let i = 0; i < pairs; i++) {
    const x = lerp(-L / 2, L / 2, (i + 0.5) / pairs);
    for (const s of [-1, 1]) {
      const e = h1(i * 5.1 + s * 2.3 + Y.ph),
        z = s * (wide / 2 + 0.07),
        lean = 0.1 * (e - 0.5),
        up = [0.42, 0.95, 0.3, 0.55, 0.95, 0.38][habit] * (0.75 + 0.5 * e),
        foot: V3 = [x + lean * 0.6, -DEEP, z + s * 0.12],
        mark: V3 = [x, 0.18, z],
        head: V3 = [x + lean, y(x) + up, z + s * 0.02];
      stick(Y, foot, mark, 0.09 * stout, 0.088 * stout, wet), stick(Y, mark, head, 0.088 * stout, 0.075 * stout, tone(post, 0.9 + 0.25 * e), { cut: hex("#8d8069") });
    }
    timber(Y, [x + 0.09, y(x) - 0.26, -wide / 2 - 0.2], [x + 0.09, y(x) - 0.26, wide / 2 + 0.2], 0.08, 0.12, tone(post, 0.95));
  }
  // a rope from post to post, on the high ones
  if (habit === 1 || habit === 4) {
    const xs = Array.from({ length: pairs + 1 }, (_, i) => lerp(-L / 2, L / 2, (i - 0.5 + 0.5) / pairs)),
      top = (x: number) => y(x) + 0.82,
      s = habit === 1 ? 1 : -1;
    for (let i = 0; i < pairs; i++) {
      const [a, b] = [xs[i], xs[i + 1]], k = [2, 4, 8][Y.detail];
      // (it hangs lowest where two pieces meet, half way between their posts)
      const f = (t: number): V3 => { const x = lerp(a, b, t); return [x, top(x) - 0.17 * (0.5 + 0.5 * Math.cos(t * TAU)), s * (wide / 2 + 0.07)]; };
      for (let q = 0; q < k; q++) stick(Y, f(q / k), f((q + 1) / k), 0.02 * stout, 0.02 * stout, hex("#94855f"));
    }
  }
  return built(Y, [0, 0], 0);
};

// ------------------------------------------------------------ the flat boat

const SKINS = colours("#6d5241", "#8a6a52", "#5a4336");
interface Who { at: V3; to: number; tall: number; wear: V3; sits?: boolean; hat?: boolean; reach?: V3; bow?: number }
/** Someone in a hooded cloak or a straw hat, standing or sitting, facing `to`; `reach` where their hands are. */
function hooded(Y: Yard, w: Who) {
  const n = [5, 8, 13][Y.detail],
    f = azel(w.to, 0),
    side = azel(w.to + Math.PI / 2, 0),
    H = w.sits ? w.tall * 0.56 : w.tall,
    lean = (w.bow ?? 0.06) * H,
    cs = [tone(w.wear, 0.66), w.wear, tone(mix(w.wear, hex("#e2d3b0"), 0.12), 1.12)],
    prof: [number, number][] = w.sits ? [[0.34, 0], [0.36, 0.14], [0.27, 0.36], [0.23, 0.62], [0.2, 0.74], [0.09, 0.82]] : [[0.27, 0], [0.25, 0.2], [0.21, 0.5], [0.2, 0.7], [0.18, 0.79], [0.08, 0.845]],
    body = (u: number, v: number): V3 => {
      const [r, y] = [0, 1].map((e) => curve(prof.map((q): V3 => [q[0], q[1], 0]), v)[e]),
        // folds, deep at the hem and gone at the shoulders
        fold = 1 + (Y.detail ? 0.13 : 0.05) * (1 - smooth(0.45, 0.8, y)) * Math.sin(u * 7 + Y.ph),
        q = add(mul(f, Math.cos(u) * r * 0.86 * fold), mul(side, Math.sin(u) * r * fold));
      return add(add(w.at, q), add([0, y * H, 0], mul(f, lean * y * y)));
    };
  sheet(Y.m, breaks(0, TAU, TAU / (n * (Y.detail === 2 ? 2 : 1))), breaks(0, 1, [0.34, 0.17, 0.09][Y.detail]), body, (u, v) => norm(add(add(mul(f, Math.cos(u)), mul(side, Math.sin(u))), [0, 0.3 * v, 0])), (p, u, v) => tone(ramp(cs, 0.5 + 0.4 * Math.sin(u * 7 + Y.ph) * (1 - v) + 0.25 * (v - 0.4)), mottle(p, 0.3, Y.ph)));
  const head = add(add(w.at, [0, 0.9 * H + (w.sits ? 0.06 : 0), 0]), mul(f, lean * 0.95));
  // a hood with a dark opening, or a head under a hat; no face
  turned(Y, add(head, mul(f, 0.035)), [[0.07, -0.12], [0.092, -0.02], [0.08, 0.09], [0.02, 0.12]], [4, 6, 9][Y.detail], () => SKINS[Math.floor(3 * h1(w.at[0] * 7 + w.tall * 13))]);
  if (w.hat) turned(Y, add(head, [0, 0.07, 0]), [[0.27, -0.03], [0.25, 0], [0.13, 0.08], [0.01, 0.17]], n, (p) => tone(hex("#b7a06a"), mottle(p, 0.2, 2)));
  else {
    const hood = (u: number, v: number): V3 => {
      const a = lerp(0.62, TAU - 0.62, u), r = lerp(0.15, 0.03, smooth(0.45, 1, v)) + 0.02 * Math.sin(v * 3);
      return add(head, add(add(mul(f, Math.cos(a) * r - 0.02 - 0.05 * smooth(0.5, 1, v)), mul(side, Math.sin(a) * r * 0.9)), [0, lerp(-0.17, 0.19, v), 0]));
    };
    sheet(Y.m, breaks(0, 1, [0.25, 0.17, 0.09][Y.detail]), breaks(0, 1, [0.5, 0.34, 0.2][Y.detail]), hood, (u) => norm(add(mul(f, Math.cos(lerp(0.62, TAU - 0.62, u))), mul(side, Math.sin(lerp(0.62, TAU - 0.62, u))))), (_p, _u, v) => ramp(cs, 0.45 + 0.4 * v));
  }
  if (w.reach) for (const s of [-1, 1]) {
    const sh = add(add(w.at, [0, 0.76 * H, 0]), add(mul(side, s * 0.17), mul(f, lean * 0.7))), hand = add(w.reach, [0, s * 0.2, 0]), el = add(mix(sh, hand, 0.5), add([0, -0.12, 0], mul(side, s * 0.08)));
    stick(Y, sh, el, 0.075, 0.066, w.wear), stick(Y, el, hand, 0.066, 0.05, tone(w.wear, 1.06), { cut: SKINS[1] });
    if (Y.detail === 2) turned(Y, hand, [[0.03, -0.05], [0.04, 0], [0.02, 0.05]], 5, () => SKINS[1]);
  }
}
/** The boat itself, y 0 the water: how long and how wide it is. */
export function flatHull(Y: Yard, habit: number, P: Params): { L: number; W: number } {
  const L = [5.8, 5.2, 6.4, 5.4, 5, 6.2][habit],
    W = [1.32, 1.24, 1.46, 1.2, 1.18, 1.5][habit],
    paint = hex(String(P.tint ?? ["#8a6a3c", "#6f5a44", "#7d5a3a", "#6a6252", "#8d7a4a", "#5f5a4c"][habit])),
    band = hex(["#c2a13c", "#a0522f", "#4f7a72", "#94815a", "#a8762c", "#8f3f32"][habit]),
    wood = colours("#5b4b3a", "#7f6a50", "#a38c6c"),
    // t from stern (0) to bow (1)
    half = (t: number) => (W / 2) * (1 - 0.62 * Math.abs(2 * t - 1) ** 3.2) * (1 - 0.5 * smooth(0.94, 1, Math.abs(2 * t - 1))),
    rail = (t: number) => 0.3 + 0.4 * Math.abs(2 * t - 1) ** 3 + (t > 0.5 ? 0.1 * (2 * t - 1) ** 4 : 0),
    floor = (t: number) => -0.13 + 0.36 * Math.abs(2 * t - 1) ** 5,
    side = (t: number, q: number, s: number, inn = 0): V3 => [(t - 0.5) * L * (1 + 0.05 * q), lerp(floor(t), rail(t), q) + inn * (1 - q) * 2.6, s * (half(t) * lerp(0.72, 1, clamp(q) ** 0.7) - inn)],
    ts = breaks(0, 1, [0.17, 0.09, 0.05][Y.detail]),
    N = [2, 3, 4][Y.detail];
  for (const s of [-1, 1]) {
    for (let j = 0; j < N; j++) {
      const own = j === N - 1 ? band : paint, lap = Y.detail && j ? 0.015 : 0;
      sheet(Y.m, ts, [j / N, (j + 1) / N], (t, q) => along(side(t, q, s), [0, -0.2, s], q < j / N + 1e-6 ? lap : 0), (t) => norm([(2 * t - 1) * 0.5, -0.2, s]), (p, t) => mix(tone(own, (0.88 + 0.2 * h1(j * 3.3 + Math.floor(t * 4 + j * 0.4))) * mottle(p, 0.4, Y.ph)), hex("#3c4030"), 0.6 * (1 - smooth(0.02, 0.13, p[1]))));
    }
    sheet(Y.m, ts, [0, 0.5, 1], (t, q) => side(lerp(0.012, 0.988, t), q, s, 0.045), () => [0, 0.5, -s], (p, t) => tone(wood[1], (0.62 + 0.4 * smooth(-0.05, 0.4, p[1])) * (0.93 + 0.14 * h1(Math.floor(t * 9)))), { open: () => 0.7 });
    for (let i = 0, n = [4, 8, 16][Y.detail]; i < n; i++) timber(Y, side(i / n, 1, s), side((i + 1) / n, 1, s), 0.085, 0.05, tone(wood[2], 0.95 + 0.1 * h1(i)));
  }
  // its bottom boards, over the water; its two ends; thwarts
  const inner = (t: number, s: number): V3 => { const p = side(t, 0, s, 0.045); return [p[0], Math.max(p[1], 0.035), p[2]]; };
  for (let i = 0; i + 1 < ts.length; i++) quad(Y.m, [inner(ts[i], -1), inner(ts[i + 1], -1), inner(ts[i + 1], 1), inner(ts[i], 1)], UP, tone(wood[0], 0.86 + 0.2 * h1(i * 2.3)), 0.6);
  for (const t of [0, 1]) quad(Y.m, [side(t, 0, -1), side(t, 1, -1), side(t, 1, 1), side(t, 0, 1)], [2 * t - 1, 0.1, 0], tone(band, 0.9)), timber(Y, add(side(t, 1, -1), [0, 0.02, 0]), add(side(t, 1, 1), [0, 0.02, 0]), 0.12, 0.07, wood[2]);
  for (const t of [0.2, 0.5, 0.78]) { const p = side(t, 0.72, 1, 0.04); timber(Y, p, [p[0], p[1], -p[2]], 0.24, 0.045, tone(wood[2], 0.94)); }
  return { L, W };
}
/** A flat boat for still water, 5 to 6.4 m long along x, its bow to +x: turned-up ends, three thwarts. `crew: 0` nobody aboard. */
const flatboat: Model = (seed, P) => {
  const Y = yard(seed, P),
    habit = habitOf(seed),
    crew = Number(P.crew ?? 1),
    { L, W } = flatHull(Y, habit, P);
  const X = (t: number) => (t - 0.5) * L,
    pole = (a: V3, b: V3) => stick(Y, a, b, [0.034, 0.028, 0.024][Y.detail], [0.034, 0.028, 0.02][Y.detail], hex("#a3905f")),
    basket = (x: number, z: number, r: number, full: V3) => {
      turned(Y, [x, 0.04, z], [[r * 0.75, 0], [r, r * 0.8], [r * 1.02, r * 1.25], [r * 0.8, r * 1.2]], [5, 8, 12][Y.detail], (p, t) => tone(hex("#94794c"), (0.78 + 0.3 * t) * mottle(p, 0.12, x)));
      turned(Y, [x, 0.04 + r * 1.05, z], [[r * 0.94, 0], [r * 0.7, r * 0.28], [0.01, r * 0.42]], [5, 7, 10][Y.detail], (p) => tone(full, mottle(p, 0.12, z)));
    },
    heads = (x0: number, x1: number, n: number, own: V3, tip: V3) => { // lotus, laid across it: leaves under, flowers on them
      for (let i = 0; i < n; i++) { const x = lerp(x0, x1, h1(i * 1.7 + Y.ph)), z = (h1(i * 2.9 + Y.ph) - 0.5) * W * 0.62; pad(Y.leaf, [x, 0.3 + 0.12 * h1(i), z], 0.24 + 0.08 * h1(i * 3), norm([h1(i * 5) - 0.5, 1.6, h1(i * 7) - 0.5]), i * 1.9, [5, 7, 10][Y.detail], 0.1, false, colours("#26402a", "#486c40", "#7c9a56", "#a9b56c"), 0.5 + 0.3 * (h1(i * 9) - 0.5), 0.04, 0, Y.detail === 2); }
      for (let i = 0; i < Math.ceil(n * 0.7); i++) bloom(Y.leaf, [lerp(x0, x1, h1(i * 3.7 + 1 + Y.ph)), 0.44 + 0.1 * h1(i * 2), (h1(i * 4.9 + Y.ph) - 0.5) * W * 0.55], norm([h1(i) - 0.5, 1.1, h1(i * 3) - 0.5]), 0.13, Y.detail, own, tip, i, 0);
    },
    /** Who poles it: at the stern, the pole down behind. */
    poler = (wear: V3, tall: number, s: number, hat = false) => { const a: V3 = [X(0.11), 0.24, -0.06 * s], hand: V3 = [X(0.11) + 0.27, 1.34, 0.3 * s]; hooded(Y, { at: a, to: 0.25 * s, tall, wear, hat, reach: hand, bow: 0.1 }); pole(along(hand, norm([0.2, 1, -0.06 * s]), 1.15), [X(0.11) - 0.42, -DEEP, 0.72 * s]); };
  if (habit === 0) crew ? poler(hex("#a3271d"), 1.72, 1) : pole([X(0.08), 0.42, 0.2], [X(0.92), 0.5, -0.12]);
  if (habit === 1) {
    if (crew) hooded(Y, { at: [X(0.24), 0.28, 0], to: 0.1, tall: 1.68, wear: hex("#b08a2a"), sits: true, reach: [X(0.24) + 0.4, 0.62, 0.1], bow: 0.16 });
    heads(X(0.42), X(0.74), [4, 7, 12][Y.detail], hex("#d3b0b0"), hex("#b85c7c")), pole([X(0.05), 0.46, 0.28], [X(0.9), 0.52, 0.3]);
  }
  if (habit === 2) {
    if (crew) poler(hex("#3f5f86"), 1.76, -1, true), hooded(Y, { at: [X(0.6), 0.28, 0.05], to: -0.3, tall: 1.6, wear: hex("#8a3f5c"), sits: true });
    basket(X(0.4), 0.18, 0.24, hex("#7a8f45")), basket(X(0.36), -0.3, 0.2, hex("#b5582c"));
  }
  if (habit === 3) pole([X(0.06), 0.48, -0.22], [X(0.94), 0.56, 0.18]), turned(Y, [X(0.36), 0.04, 0.12], [[0.26, 0], [0.28, 0.07], [0.2, 0.14], [0.03, 0.13]], [5, 7, 11][Y.detail], (p) => tone(hex("#9a8a63"), mottle(p, 0.1, 1)));
  if (habit === 4) {
    if (crew) hooded(Y, { at: [X(0.42), 0.05, 0], to: 0.5, tall: 1.66, wear: hex("#5a7a3a"), hat: true, reach: [X(0.42) + 0.36, 1.02, 0.34], bow: 0.12 });
    pole(crew ? [X(0.42) + 0.1, 1.28, 0.05] : [X(0.1), 0.46, 0.2], crew ? [X(0.42) + 2.5, 1.7, 1.9] : [X(0.92), 0.52, 0.1]), basket(X(0.24), 0.1, 0.23, hex("#8d8f86")), basket(X(0.7), -0.1, 0.19, hex("#8d8f86"));
  }
  if (habit === 5) {
    if (crew) poler(hex("#5c4a78"), 1.7, 1);
    for (let i = 0; i < [3, 5, 6][Y.detail]; i++) basket(X(0.34 + 0.1 * i), (i % 2 ? 1 : -1) * 0.24, 0.23 + 0.04 * h1(i), hex(["#b5582c", "#7a8f45", "#c2a13c", "#7d5a78", "#94a35c", "#a8402c"][i]));
  }
  return built(Y, [0, 0], 0);
};

// ------------------------------------------------------------ a bed of lotus

/** Lotus as it covers a pool: broad leaves lying on the water and held over it, open flowers between, 6 to 9 m across. */
const lotusbed: Model = (seed, P) => {
  const detail = detailOf(P),
    habit = habitOf(seed),
    ph = h1(seed * 1.7 + 3) * 50,
    wide = Number(P.wide ?? [7.5, 6.4, 8.6, 7, 9, 6][habit]) / 2,
    m = new Mesh("foliage"),
    green = colours("#234029", "#3f6b3c", "#74954c", "#b2ba62"),
    old = colours("#5a4a26", "#8f7a35", "#b59a48", "#cdb765"),
    most = Math.round(56 * (wide / 3.7) ** 1.5),
    n = Math.round([0.5, 0.75, 1][detail] * most),
    N = [5, 8, 12][detail],
    // (the big ones first: farther off the small ones are left out, and the others drawn a little larger)
    ps = floating(n, wide, (i) => lerp(0.66, 0.24, (i / most) ** 0.8) * (0.85 + 0.3 * h1(i * 2.1 + ph)), ph),
    [own, tip] = [["#e2c4c4", "#c0527c"], ["#ece2d4", "#f3ecdf"], ["#dcb2b8", "#a83c74"], ["#e6cfc6", "#cf7c94"], ["#ece2d4", "#e6b9c2"], ["#d9a9b6", "#9c3f7c"]][habit].map(hex);
  ps.forEach((o, i) => {
    // two in five are held up on a stalk, dished; the rest lie, some with a rim turned up
    const up = h1(i * 3.9 + ph) < 0.4 ? 0.16 + 0.5 * h1(i * 5.7 + ph) : 0,
      a = i * 2.4 + ph,
      tilt = up ? 0.12 + 0.3 * h1(i * 2.7) : 0.015,
      c: V3 = add(o.c, [0, up || 0.012 + 0.0008 * i, 0]),
      young = h1(i * 5.1 + ph);
    if (up && detail) dab(m, [o.c[0], -0.05, o.c[2]], c, azel(a, 0), 0.05, azel(a + 1.57, 0.3), green[0], green[1], 0, 0.4 * up, 0.6);
    pad(m, c, o.r * [1.4, 1.12, 1][detail], norm(add(UP, mul(azel(a, 0), tilt))), i * 1.9, N, up ? 0.22 : i % 5 === 1 ? 0.12 : 0.025, false, young > 0.9 ? old : green, 0.5 + 0.5 * (h1(i * 2.3 + ph) - 0.45), up ? 0.06 : 0.02, up ? 0.35 * up : 0, detail === 2);
  });
  for (let i = 0, k = [5, 9, 13][detail]; i < k; i++) {
    const o = ps[(i * 5 + 2) % ps.length],
      a = ph + i * 2.4,
      b: V3 = along(o.c, azel(a, 0), o.r * 1.05),
      y = 0.22 + 0.5 * h1(i * 1.9 + ph),
      top: V3 = add(b, [0.03, y, 0]);
    dab(m, [b[0], -0.05, b[2]], top, azel(a, 0), 0.045, azel(a + 1.57, 0.3), green[0], green[2], 0, 0.4 * y, 0.7);
    bloom(m, top, norm(add(UP, mul(azel(a, 0), 0.25))), (0.24 + 0.1 * h1(i + ph)) * [1.15, 1.05, 1][detail], detail, own, tip, i * 1.3, 0.4 * y);
  }
  return m.done();
};

// ------------------------------------------------------------

export const FLOOD_BUDGET: Record<string, number[]> = { rootwood: [150, 2000, 12000], halfwood: [150, 1700, 10000], flamewood: [165, 2180, 14500], boardwalk: [260, 520, 900], flatboat: [900, 2400, 6000], lotusbed: [420, 1400, 5200] };
export const FLOOD_GROWN: Record<string, [(g: Grow, habit: number) => Style, [number, number]]> = { rootwood: [(g, b) => rootwood(g, b), [12, 16]], halfwood: [(g, b) => rootwood(g, b, true), [6.4, 8.2]] };
const kept = new Map<string, Plan>();
/** What has fallen from a tree in flower and lies on the water: loose lines and curls of petals, thickest under the crown, carried off to one side. */
function fallen(p: Plan, detail: number, seed: number, cs: V3[]): MeshData {
  const m = new Mesh("bark"), wide = Math.max(...p.masses.map((c) => Math.hypot(c.c[0], c.c[2]) + c.rx)), way = seed * 1.7, n = [21, 270, 1260][detail], size = [0.55, 0.15, 0.07][detail];
  for (let i = 0; i < n; i++) {
    // (in some twelve drifts, each a bent line of them)
    const line = i % (detail ? 13 : 7), e = (k: number) => h1(i * 3.71 + k * 1.93 + seed), a0 = line * 2.39996 + seed, d0 = wide * (0.2 + 0.6 * h1(line * 7.3 + seed)), s = (e(1) - 0.5) * 2, c: V3 = add(mul(azel(a0, 0), d0), mul(azel(way, 0), 0.2 * wide)),
      a1 = way + 0.9 * Math.sin(line * 1.9), L = wide * lerp(0.12, 0.3, h1(line * 3.1 + seed)), b = add(add(c, mul(azel(a1 + 0.8 * s, 0), L * s)), mul(azel(a1 + Math.PI / 2, 0), (e(2) + e(3) - 1) * (detail ? 0.6 : 0.2) * (1.4 - Math.abs(s)))),
      a = TAU * e(4), w = size * (0.7 + 0.7 * e(5)), col = tone(ramp(cs, 0.1 + 0.6 * e(6)), 0.86), y = 0.03 + 0.02 * e(7), // (wet, they are darker than on the tree)
       at0 = (q: number, k: number): V3 => [b[0] + Math.cos(q) * w * k, y + 0.012 * k * (e(8) - 0.3), b[2] + Math.sin(q) * w * k];
    // (near by with a round end, from further off a mere fleck)
    const round = ([[[0, 1], [2.2, 0.6], [-2.2, 0.6]], [[0, 1], [2.2, 0.6], [-2.2, 0.6]], i % 3 ? [[0, 1], [1.2, 0.74], [Math.PI, 0.7], [-1.2, 0.74]] : [[0.42, 1], [1.5, 0.78], [Math.PI, 0.8], [-1.5, 0.78], [-0.42, 1]]] as [number, number][][])[detail].map(([q, k]) => m.v(at0(a + q, k), col, UP, 0, 1));
    for (let j = 1; j + 1 < round.length; j++) m.tri(round[0], round[j + 1], round[j]);
  }
  return m.done();
}
/** The same tree in flower: one in ten of them. Orange to red, and two of the six cream. */
const FLOWERS = [["#a8401f", "#d9602c", "#f08a4c", "#f9b277"], ["#a34a22", "#e07434", "#f39a58", "#fbc48c"], ["#a99a78", "#ddd0ae", "#f3ead2", "#fffaf0"], ["#94301f", "#cf4a2a", "#ea6a3c", "#f59a68"], ["#a8481f", "#e27030", "#f29550", "#fbbd80"], ["#ab9470", "#e2cba4", "#f6e6c8", "#fff8ea"]];
export const FLOOD: Record<string, Model> = {
  flamewood: (seed, P) => FLOOD.rootwood(seed, { ...P, inflower: "1" }),
  // (half grown: the same bark, roots and leaf at 6 to 9 m)
  halfwood: (seed, P) => FLOOD.rootwood(seed, { ...P, half: "1" }),
  rootwood: (seed, P) => {
    const half = !!P.half, key = `${Math.floor(seed)}|${P.h ?? ""}|${half}`, tall = half ? [6.4, 8.2] : [12, 16],
      detail = detailOf(P);
    let p = kept.get(key);
    if (!p) {
      p = plan((g, habit) => rootwood(g, habit, half), [tall[0] * HIGH[habitOf(seed)], tall[1] * HIGH[habitOf(seed)]], seed, P.h === undefined ? undefined : Number(P.h));
      if (kept.size > 17) kept.delete(kept.keys().next().value!);
      kept.set(key, p);
    }
    // (its leaves get what its roots leave)
    const cs = P.inflower ? FLOWERS[habitOf(seed)] : null, roots = arches(p, detail, Math.floor(seed));
    if (cs) roots.push(fallen(p, detail, Math.floor(seed), cs.map(hex)));
    const left = FLOOD_BUDGET[cs ? "flamewood" : half ? "halfwood" : "rootwood"][detail] - roots.reduce((a, m) => a + m.indices!.length / 3, 0);
    return [...draw({ ...p, style: cs ? { ...p.style, bloom: { share: 0.62, cs } } : p.style, budget: [left, left, left] }, detail), ...roots].filter((m) => m.indices!.length);
  },
  boardwalk,
  flatboat,
  lotusbed,
};
