// The flooded forest, made to be painted: the great low tree that stands on its roots over the water, planks on posts, a flat
// boat and who goes in it, a bed of lotus. In all of them y 0 is the water's surface; what stands on the bottom goes 2.5 m under it.
import { Mesh, UP, add, along, at, clamp, hex, lerp, mix, mul, norm, rng, smooth, tone, tube, type Limb, type V3 } from "./mesh";
import { DEG, TAU, azel, draw, plan, ramp, type Grow, type Plan, type Style } from "./painted";
import { barky, broad } from "./painted-forms";
import { bloom, floating, pad } from "./painted-cover";
import { breaks, built, quad, sheet, stick, timber, turned, yard, type Yard } from "./painted-homes";
import { colours, curve, dab, detailOf, h1, habitOf, mottle, r_ } from "./painted-kit";
import type { MeshData, Model, Params } from "./types";

const DEEP = 2.5;

// ------------------------------------------------------------ the tree on its roots

/** Where its roots meet and its trunk begins, a share of its height. */
const KNOT = [0.36, 0.33, 0.39, 0.35, 0.32, 0.37];
export function rootwood(g: Grow, habit: number): Style {
  broad(
    g,
    [
      { spread: 0.6, first: 0.5, fork: 0.68, lean: 0.03, side: 0.15, n: 8, girth: 0.05 },
      { spread: 0.72, first: 0.48, fork: 0.6, lean: 0.06, side: 0.25, n: 9, girth: 0.056 }, // a roof
      { spread: 0.5, first: 0.54, fork: 0.74, lean: 0.03, side: 0.1, n: 7, girth: 0.046 }, // taller
      { spread: 0.66, first: 0.5, fork: 0.62, lean: 0.03, side: 0.2, n: 9, girth: 0.054, twin: 1 },
      { spread: 0.62, first: 0.48, fork: 0.64, lean: 0.12, side: 0.45, n: 7, girth: 0.05 }, // leaning over the channel
      { spread: 0.58, first: 0.52, fork: 0.68, lean: 0.04, side: 0.2, n: 8, girth: 0.05, dead: 1 },
    ][habit],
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
    leaf: ["#1d3322", "#345a2e", "#577d3d", "#93a75a"],
    accent: "#b3a653",
    bark: barky(["#6b6454", "#978d78", "#bcb199"]),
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
/** Its roots: out from the knot in high arches and down into the water, most of them forked. None comes down within 27 degrees
 *  of x, before or behind: there a boat goes through under it. And creepers, let down from the crown. */
function arches(p: Plan, detail: number, seed: number): MeshData[] {
  const R = rng(seed * 613 + 21),
    { h } = p,
    habit = habitOf(seed),
    m = new Mesh("bark"),
    fol = new Mesh("foliage"),
    stem = p.wood[0].l,
    knot = stem.p[2],
    thick = stem.r[2],
    n = [11, 13, 10, 14, 12, 11][habit],
    wide = [0.52, 0.6, 0.45, 0.56, 0.55, 0.5][habit] * h,
    cs = colours("#5f594b", "#918771", "#bdb299"),
    weed = hex("#4b5a34"),
    mud = hex("#33352a"),
    gate = 27 * DEG,
    /** An angle in the half `s`, clear of the gates. */
    clear = (s: number, u: number) => s * lerp(gate, Math.PI - gate, clamp(u)),
    root = (a: V3, b: V3, c: V3, r0: number, r1: number, k: number) => {
      const seg = [4, 6, 10][detail],
        l: Limb = { p: [], r: [], w: [] };
      for (let i = 0; i <= seg; i++) {
        const s = i / seg,
          q = 1 - s,
          x: V3 = [0, 1, 2].map((e) => q * q * a[e] + 2 * q * s * b[e] + s * s * c[e]) as V3,
          bent = detail ? 0.012 * h * Math.sin(s * 6.5 + k * 1.9) * Math.sin(Math.PI * s) : 0;
        l.p.push([x[0] + bent * Math.cos(k), x[1], x[2] + bent * Math.sin(k)]), l.w.push(0);
        // thick where it leaves, waisted, and thicker again where it stands
        l.r.push(lerp(r0, r1, s ** 0.7) * (1 + 0.18 * smooth(0.75, 1, s)) * [1.25, 1.08, 1][detail]);
      }
      // dark and weedy at the water, a pale line where it stands higher after rain, bleached above
      tube(m, l, [3, 5, 8][detail], (i, j, x) => {
        const own = ramp(cs, 0.52 + 0.26 * Math.sin(j * 2.3 + k + i * 0.4) + 0.24 * (h1(i * 3 + j * 5 + k) - 0.5) + 0.16 * clamp((x[1] - 0.12 * h) / (0.2 * h)));
        return mix(mix(mix(own, hex("#a9a084"), 0.45 * smooth(0.35, 0, Math.abs(x[1] - 1.25))), weed, 0.6 * (1 - smooth(0.35, 1.05, x[1] + 0.2 * Math.sin(j * 3 + k)))), mud, 0.75 * (1 - smooth(-0.1, 0.4, x[1])));
      }, { open: 0.85 });
    };
  for (let i = 0; i < n; i++) {
    const s = i % 2 ? 1 : -1,
      half = Math.ceil(n / 2),
      u = (Math.floor(i / 2) + 0.5 + r_(R, -0.26, 0.26)) / half,
      a = clear(s, u),
      q = azel(a, 0),
      // the higher it leaves the trunk, the farther out it comes down
      up = ((i * 0.618) % 1) * 0.9 + 0.05,
      from: V3 = add(knot, [0, lerp(-0.7 * thick, 0.09 * h, up), 0]),
      d = wide * lerp(0.5, 1.05, up) * r_(R, 0.88, 1.12),
      r = 0.0225 * h * lerp(0.7, 1.3, R()),
      foot: V3 = [q[0] * d, -DEEP, q[2] * d],
      // some sweep out flat and drop, some come down in a slant
      knee: V3 = along([from[0], from[1] * lerp(0.92, 1.16, up) * r_(R, 0.88, 1.06), from[2]], q, d * r_(R, 0.68, 0.9));
    root(along(from, q, thick * 0.25), knee, foot, r * 1.5, r * 0.82, i);
    if (detail === 0 && i % 3 === 0) continue;
    // it forks, half way out: the branch comes down beside it, or short of it
    if (i % 4 !== 3) {
      const t = r_(R, 0.34, 0.56),
        k = 1 - t,
        b: V3 = [0, 1, 2].map((e) => k * k * from[e] + 2 * k * t * knee[e] + t * t * foot[e]) as V3,
        a2 = clear(s, u + (R() < 0.5 ? 1 : -1) * r_(R, 0.12, 0.22)),
        d2 = d * r_(R, 0.72, 1.12);
      root(b, along([lerp(b[0], Math.cos(a2) * d2, 0.7), b[1] * 1.02, lerp(b[2], Math.sin(a2) * d2, 0.7)], UP, 0), [Math.cos(a2) * d2, -DEEP, Math.sin(a2) * d2], r * 0.88, r * 0.58, i + 40);
    }
    // near by: thin ones, let straight down from the arch
    if (detail === 2 && i % 2 === 0) {
      const t = r_(R, 0.3, 0.5), k = 1 - t, b: V3 = [0, 1, 2].map((e) => k * k * from[e] + 2 * k * t * knee[e] + t * t * foot[e]) as V3;
      root(b, along(b, UP, -0.3 * b[1]), [b[0] + r_(R, -0.3, 0.3), -DEEP, b[2] + r_(R, -0.3, 0.3)], r * 0.3, r * 0.24, i + 80);
    }
  }
  // creepers from the under side of the crown, some with leaves, none to the water
  if (detail) {
    const limbs = p.wood.filter((w) => w.level === 1),
      cg = colours("#2c4426", "#557338", "#8ea04f");
    for (let i = 0, count = detail === 2 ? 12 : 6; i < count && limbs.length; i++) {
      const w = limbs[i % limbs.length],
        b = at(w.l, 0.42 + 0.5 * h1(i * 3.1 + seed)),
        L = Math.min(b.p[1] - 1.6, h * (0.14 + 0.2 * h1(i * 1.7 + seed))),
        sway: V3 = mul(azel(i * 2.4, 0), 0.03 * h),
        ps: V3[] = [b.p, add(along(b.p, UP, -0.5 * L), sway), along(b.p, UP, -L)];
      const k = detail === 2 ? 9 : 4;
      for (let j = 0; j < k; j++) {
        const [c0, c1] = [curve(ps, j / k), curve(ps, (j + 1) / k)],
          side = azel(i * 1.3 + j * 0.9, 0);
        dab(fol, c0, c1, side, 0.05 + 0.03 * detail, azel(i * 1.3 + j * 0.9 + 1.57, 0.2), cg[0], cg[1], 0.3 + (0.6 * j) / k, 0.3 + (0.6 * (j + 1)) / k, 0.7);
        const e = along(c0, UP, -0.2 * h1(j + i));
        dab(fol, e, along(e, norm(along(side, UP, -0.9)), 0.34 + 0.2 * h1(j * 3 + i)), azel(i * 1.3 + j * 0.9 + 1.57, 0), 0.24, norm(along(side, UP, 0.8)), cg[0], cg[1 + (j % 2)], 0.4, 0.8, 0.8);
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

export const FLOOD_BUDGET: Record<string, number[]> = { rootwood: [760, 3400, 19000], boardwalk: [260, 520, 900], flatboat: [900, 2400, 6000], lotusbed: [420, 1400, 5200] };
export const FLOOD_GROWN = { rootwood: [rootwood, [12, 16]] as [typeof rootwood, [number, number]] };
const kept = new Map<string, Plan>();
export const FLOOD: Record<string, Model> = {
  rootwood: (seed, P) => {
    const key = `${Math.floor(seed)}|${P.h ?? ""}`,
      detail = detailOf(P);
    let p = kept.get(key);
    if (!p) {
      p = plan(rootwood, [12, 16], seed, P.h === undefined ? undefined : Number(P.h));
      if (kept.size > 11) kept.delete(kept.keys().next().value!);
      kept.set(key, p);
    }
    return [...draw(p, detail), ...arches(p, detail, Math.floor(seed))].filter((m) => m.indices!.length);
  },
  boardwalk,
  flatboat,
  lotusbed,
};
