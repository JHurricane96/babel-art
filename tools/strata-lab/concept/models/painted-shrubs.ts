// Shrubs made to be painted, by Vista's names (`BUSH_KINDS`, and heather and fern). Two ways of growing:
//
//   twigs    lobes of leafy twigs round a dark inside: on stems of their own for the tall kinds, on the ground for the low
//   leaves   a few big leaves from the ground: fern, palmetto, aroid, rosette (drawn as the palms are, painted.ts)
//
// `SHRUBS.hazel(seed, { detail, h, season })`: detail 2 near, 1 middle, 0 far. Seeds 0 to 5 are six habits, as for the trees.
import { Mesh, UP, add, along, at, clamp, cross, hex, lerp, mix, mul, norm, rng, sub, tone, tube, type Limb, type V3 } from "./mesh";
import { DEG, Grow, TAU, azel, painted, ramp, type Grower } from "./painted";
import { barky } from "./painted-forms";
import type { MeshData, Model } from "./types";

/** Triangles, far, middle and near: for shrubs over about 2 m, and for the low ones, which are many. */
export const TALL = [90, 500, 6400],
  LOW = [40, 220, 1500],
  /** Those that are a few big leaves. */
  LEAVES = [70, 340, 1900];

/** Leaf tones from deep shade to full light, round the colour the kind has in the world. */
export const leaves = (c: string, top = "#a9a765"): string[] => {
  const own = hex(c),
    out = [mix(tone(own, 0.42), hex("#17231f"), 0.3), tone(own, 0.72), own, mix(tone(own, 1.22), hex(top), 0.4)];
  return out.map((v) => "#" + v.map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join(""));
};

// ------------------------------------------------------------ twigs

/** A round of twigs: where they set out from, its middle, and how far it reaches (level, up). */
interface Lobe {
  from: V3;
  c: V3;
  r: number;
  up: number;
  shade: number;
}
export interface Twiggy {
  h: [number, number];
  /** Stems from one foot, for the tall; without them its lobes lie on the ground. */
  stems?: number;
  lobes: number;
  /** How far the plant stands out, how wide a lobe is and how high (all shares of its height). */
  spread: number;
  size: number;
  high?: number;
  /** The shape its lobes make: 0 a flat top, 1 a cone. How low the lowest are. */
  fall: number;
  low?: number;
  /** (0: no wood of it shows, as in the middle of a thicket.) */
  girth?: number;
  /** Bare dead stems that stand out of it. */
  dead?: number;
  blown?: number;
  /** Twigs: how upright (0 every way, 1 a brush), how far they come over again, how many leaves each, from how far up. */
  brush?: number;
  droop?: number;
  per?: number;
  bare?: number;
  /** A leaf: its length (a share of a lobe's reach), its width (a share of that), and how far it stands off its twig. */
  leaf: number;
  wide: number;
  off?: number;
  leaves: string[];
  autumn?: string[];
  /** Far off: how big its lobes are drawn, and how much lighter, where a kind does not come out even. */
  far?: [number, number];
  /** And how broad its strokes are in the middle distance (1). */
  mid?: number;
  bark?: string[];
  /** Near by, how far out in a tall kind's lobe its shaded inside goes (0.5). */
  core?: number;
  /** Flowers or berries: their colours, on how many of the twigs, and how: up a twig's end, flat on it, or here and there. */
  /** `far`: how much of its colour the whole plant has from far off (0.36 of `on`). */
  bloom?: { form: "spike" | "head" | "dots"; c: [string, string]; on: number; far?: number };
  /** Its six habits and its triangles, where a kind has its own; for the low, how much of it is died back on one side (0 to 1),
   *  and whether it has died out in its middle. */
  six?: Partial<Twiggy>[];
  most?: number[];
  half?: number;
  ring?: number;
}
/** Six plants of one kind: as it is mostly, broad, blown, close, broken open and old, many-headed. */
const HABITS: ((t: Twiggy) => Partial<Twiggy>)[] = [
  () => ({}),
  (t) => ({ spread: t.spread * 1.28, fall: t.fall * 0.7, lobes: t.lobes + 1 }),
  (t) => ({ blown: 0.62, spread: t.spread * 1.1, fall: t.fall * 0.85 }),
  (t) => ({ spread: t.spread * 0.92, lobes: Math.max(2, t.lobes - 1), brush: Math.min(1, (t.brush ?? 0) + 0.15) }),
  (t) => ({ dead: (t.dead ?? 0) + 2, lobes: Math.max(2, t.lobes - 2), spread: t.spread * 1.12 }),
  (t) => ({ lobes: t.lobes + 3, size: t.size * 0.86, fall: Math.min(1, t.fall * 1.3 + 0.05) }),
];
/** Where its stems go and its lobes hang. */
function frame(T: Twiggy, H: number, R: () => number): { wood: { l: Limb; level: number }[]; lobes: Lobe[] } {
  const g = new Grow(R, H),
    to = g.r(0, TAU),
    wind = mul(azel(to, 0), (T.blown ?? 0) * H * 0.35),
    high = T.high ?? 1,
    lobes: Lobe[] = [],
    girth = (T.girth ?? 0.014) * H,
    n = T.lobes;
  if (!T.stems) {
    g.trunk([[0, 0, 0], [0, 0.1 * H, 0], [0, 0.2 * H, 0]], girth * 1.6, girth, { flare: 0.2, n: 2 });
    for (let i = 0; i < n; i++) {
      const u = i / n,
        k = 1 - T.fall * 0.6 * u - (i ? 0.16 * R() : 0),
        r = T.size * H * (i ? g.r(0.78, 1.05) : 1.05),
        reach = Math.max(0, T.spread * H - 0.7 * r),
        d = T.ring ? reach * g.r(0.72, 1) : i ? reach * Math.sqrt(u) * g.j(0.15) : 0,
        turn = to + i * 2.39996 + g.r(-0.3, 0.3),
        p = add(mul(azel(T.half ? to + (turn - to - TAU * Math.round((turn - to) / TAU)) * (1 - 0.5 * T.half) : turn, 0), d), mul(wind, i ? 0.8 : 0.3));
      lobes.push({ from: [p[0], 0, p[2]], c: [p[0], 0.06 * H, p[2]], r, up: k * H * 0.94, shade: g.r(-0.8, 0.8) });
    }
    // what has died back: bare, forked, standing out of it (all on one side, where half of it is dead)
    for (let i = 0; i < (T.dead ?? 0); i++) {
      const a = to + (T.half ? Math.PI + g.r(-1.3, 1.3) : i * 2.39996 + 0.9),
        q = T.spread * H * (T.half ? g.r(0.15, 0.6) : g.r(0.1, 0.55)),
        out = azel(a, 0),
        foot = mul(out, q * 0.5),
        // (no higher than its leaves: a bare stick above a bush is all one sees of it)
        up = H * g.r(0.5, 0.84),
        l = g.trunk([foot, add(mul(out, q * 0.85), [g.r(-0.05, 0.05) * H, up * 0.5, g.r(-0.05, 0.05) * H]), add(mul(out, q * 1.3 + 0.08 * H), [g.r(-0.1, 0.1) * H, up, g.r(-0.1, 0.1) * H])], girth * g.r(0.7, 1.1), girth * 0.3, { flare: 0.1, n: 5, level: 1 });
      for (let k = 0; k < 4; k++) {
        const s2 = 0.42 + 0.15 * k,
          b = at(l, s2),
          t = azel(a + (k % 2 ? 1 : -1) * g.r(0.5, 1.3), g.r(0.3, 1));
        g.limb(l, s2, along(b.p, t, H * g.r(0.12, 0.24) * (1.1 - 0.15 * k)), { r: girth * 0.36, level: k < 2 ? 1 : 2, n: 3 });
      }
    }
    return { wood: g.wood, lobes };
  }
  const stem = (i: number, end: V3, r: number): Limb => {
    const out = norm([end[0] || 0.01, 0, end[2]]),
      foot = mul(out, i ? 0.045 * H * g.r(0.6, 1.2) : 0),
      m = mix(foot, end, 0.5);
    // they rise first and lean after
    return g.trunk([foot, [lerp(foot[0], m[0], 0.55) + g.r(-0.02, 0.02) * H, m[1], lerp(foot[2], m[2], 0.55) + g.r(-0.02, 0.02) * H], end], r, r * 0.35, { flare: 0.25, n: 5, level: i ? 1 : 0 });
  };
  const stems: Limb[] = [],
    low = T.low ?? 0.3,
    size = T.size * H,
    top = H * (1 - T.size * high * 1.02);
  // the lobes first, on a dome, no two level; then a stem to each of the highest and a branch to the others
  for (let i = 0; i < n; i++) {
    const u = (i + 0.3 * R()) / n,
      a = to + i * 2.39996 + g.r(-0.35, 0.35),
      // big ones and small, and every so often one that stands out of the round
      proud = i % 4 === 2 ? 1 : 0,
      r = size * (i ? (proud ? g.r(0.6, 0.8) : g.r(0.78, 1.32)) : g.r(0.7, 0.95)),
      // rings of the dome: from its top, out and down
      out = Math.max(0, T.spread * H - 0.75 * r) * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.5) * (i ? g.j(0.2) + 0.32 * proud : 0.45),
      y = lerp(top, lerp(top, low * H, 0.35 + 0.65 * T.fall), u ** 1.15) + g.r(-0.07, 0.07) * H,
      p = mul(azel(a, 0), out),
      c: V3 = add([p[0], Math.max(r * high * 0.5, y), p[2]], mul(wind, clamp(y / H)));
    lobes.push({ from: along(c, UP, -r * high * 0.55), c, r, up: r * high, shade: g.r(-0.8, 0.8) });
  }
  const order = [...lobes].sort((p, q) => q.c[1] - p.c[1]);
  order.forEach((b, i) => {
    if (i < T.stems!) return void stems.push(stem(i, b.c, girth * (i ? g.r(0.6, 0.95) : 1)));
    const l = stems.reduce((x, y) => {
        const d = (q: Limb) => Math.hypot(at(q, 0.6).p[0] - b.c[0], at(q, 0.6).p[2] - b.c[2]);
        return d(y) < d(x) ? y : x;
      }),
      s = clamp((0.62 * b.c[1]) / Math.max(0.1, at(l, 1).p[1]), 0.12, 0.8);
    g.limb(l, s, b.c, { r: girth * 0.5, level: 2, n: 4, up: 0.3 });
  });
  for (let i = 0; i < (T.dead ?? 0); i++) {
    const a = to + 1 + i * 2.6,
      l = stem(9, add(mul(azel(a, 0), T.spread * H * g.r(0.4, 0.9)), [0, H * g.r(0.6, 0.85), 0]), girth * 0.7);
    for (let k = 0; k < 2; k++) {
      const b = at(l, 0.6 + 0.2 * k);
      g.limb(l, 0.6 + 0.2 * k, along(b.p, norm([Math.cos(a + 2 * k), 0.9, Math.sin(a + 2 * k)]), H * g.r(0.08, 0.15)), { r: girth * 0.35, level: 2, n: 2 });
    }
  }
  return { wood: g.wood, lobes };
}
/** Lobes gathered into at most `n`: far off. */
function fewer(ls: Lobe[], n: number): Lobe[] {
  let out = ls.map((l) => ({ ...l, w: l.r * l.r }));
  while (out.length > n) {
    let best = 1e9,
      at2 = [0, 1];
    for (let i = 0; i < out.length; i++)
      for (let j = 0; j < i; j++) {
        const d = Math.hypot(...sub(out[i].c, out[j].c)) * (out[i].r + out[j].r);
        if (d < best) (best = d), (at2 = [i, j]);
      }
    const [p, q] = [out[at2[0]], out[at2[1]]],
      span = (e: number, r: (l: Lobe) => number) => [Math.min(p.c[e] - r(p), q.c[e] - r(q)), Math.max(p.c[e] + r(p), q.c[e] + r(q))],
      [x, y, z] = [span(0, (l) => l.r), span(1, (l) => l.up), span(2, (l) => l.r)],
      ground = p.c[1] < 0.5 * p.up && q.c[1] < 0.5 * q.up,
      m = { from: p.from, c: [(x[0] + x[1]) / 2, ground ? Math.min(p.c[1], q.c[1]) : (y[0] + y[1]) / 2, (z[0] + z[1]) / 2] as V3, r: 0.48 * Math.sqrt((x[1] - x[0]) * (z[1] - z[0])), up: ground ? Math.max(p.up, q.up) : 0.48 * (y[1] - y[0]), shade: (p.shade + q.shade) / 2, w: p.w + q.w };
    out = [...out.filter((_, i) => i !== at2[0] && i !== at2[1]), m];
  }
  return out;
}
export const twigs =
  (base: Twiggy): Model =>
  (seed, P) => {
    const asked = Math.round(clamp(Number(P.detail ?? 1), 0, 2)),
      // (a kind with triangles of its own is drawn far off as in the middle distance, only with fewer strokes: its edge stays broken)
      detail = base.six ? Math.max(1, asked) : asked,
      habit = ((Math.floor(seed) % 6) + 6) % 6,
      T: Twiggy = { ...base, ...(base.six ? base.six[habit] : HABITS[habit](base)) },
      R0 = rng(Math.floor(seed) * 6301 + 77),
      own = lerp(base.h[0], base.h[1], 0.15 + 0.7 * R0()),
      H = Number(P.h ?? own),
      { wood: limbs, lobes } = frame(T, H, R0),
      R = rng(Math.floor(seed) * 131 + detail),
      budget = (T.most ?? (T.stems ? TALL : LOW))[asked],
      season = P.season === "autumn" ? 0.85 : Number(P.season ?? 0) || 0,
      turned = T.autumn?.map(hex),
      cols = T.leaves.map(hex).map((c, i) => (turned ? mix(c, turned[i], clamp(season * 1.15)) : c)),
      bloom = T.bloom?.c.map(hex),
      barks = barky(T.bark ?? ["#3a2f24", "#584a39", "#6f614b"]),
      wood = new Mesh("bark"),
      fol = new Mesh("foliage"),
      W = Math.max(...lobes.map((l) => Math.hypot(l.c[0], l.c[2]) + l.r)),
      hi = Math.max(...lobes.map((l) => l.c[1] + l.up)),
      lo = Math.min(...lobes.map((l) => Math.max(0, l.c[1] - l.up)));

    // its wood
    const bare = T.dead ?? 0,
      shown = T.girth === 0 ? [] : detail === 2 ? limbs : limbs.filter((w, i) => (T.stems || (bare && detail) ? w.level < 2 : i === 0 || (bare && w.level < 2 && i % 3 === 1))).slice(0, detail ? (asked ? 99 : 7) : 2 + (T.stems ? (bare ? 1 : 0) : Math.min(6, bare)));
    for (const w of shown) {
      const [sides, segs] = detail === 2 ? [w.level < 2 ? 5 : 3, w.level < 2 ? 5 : 3] : detail ? [3, 2] : [3, 1],
        l: Limb = { p: [], r: [], w: [] };
      for (let i = 0; i <= segs; i++) {
        const b = at(w.l, (i / segs) ** (w.level < 2 ? 1.3 : 1));
        l.p.push(b.p), l.r.push(b.r * [1.5, 1.15, 1][detail]), l.w.push(b.w);
      }
      tube(wood, l, sides, (i, k, p) => barks(p, 0, k, Math.abs(Math.sin(k * 5.3 + i * 2.1 + w.l.r[0] * 900))), { open: 0.7 });
    }

    // its leaves. How light, and which way they face: by where they are on their lobe, and it on the plant
    const height = (y: number) => clamp((y - lo) / (hi - lo)),
      value = (l: Lobe, p: V3, d: V3, out: number) => 0.22 * out + 0.36 * (0.5 + 0.5 * d[1]) + 0.18 * height(p[1]) + 0.11 * l.shade + [T.far?.[1] ?? (T.stems ? 0.03 : -0.02), 0.02, 0][detail],
      face = (p: V3, d: V3): V3 => norm(add(mul(d, 0.7), add([(0.5 * p[0]) / W, 0.3 + 0.3 * height(p[1]), (0.5 * p[2]) / W], [0, 0, 0]))),
      v = (p: V3, c: V3, n: V3, out: number) => fol.v(p, c, n, clamp(p[1] / H) * 0.9 * clamp(0.3 + 0.7 * out), clamp(0.28 + 0.45 * out + 0.27 * height(p[1]))),
      stroke = (a: V3, b: V3, w: number, side: V3, n: V3, ca: V3, cb: V3, out: number) => {
        const m = mix(a, b, 0.4);
        fol.tri(v(along(m, side, w / 2), ca, norm(add(n, mul(side, 0.35))), out), v(b, cb, n, out), v(along(a, side, -w / 2), ca, norm(add(n, mul(side, -0.35))), out));
      };
    const few = detail ? (asked ? lobes : fewer(lobes, 3)) : fewer(lobes, Math.max(1, Math.floor((budget - wood.tris) / (T.stems ? 20 : 17))));
    // a leaf drawn whole: widest nearer its foot, folded a little along its middle, so that its halves take the light apart
    const leaf = (p: V3, e: V3, w: number, sd: V3, fn: V3, [ca, cb, cc]: V3[], out: number) => {
      const q = along(mix(p, e, 0.36), fn, 0.12 * Math.hypot(...sub(e, p))),
        foot = v(p, ca, fn, out),
        end = v(e, cc, fn, out);
      fol.tri(foot, v(along(q, sd, w / 2), cb, norm(add(fn, mul(sd, 0.45))), out), end);
      fol.tri(foot, end, v(along(q, sd, -w / 2), mix(cb, ca, 0.4), norm(add(fn, mul(sd, -0.45))), out));
    };
    for (const l of few) {
      if (detail > 1 && (T.stems || (T.six && T.core))) {
        // its inside near by: big leaves in deep shade, one over the other, for what is seen between the twigs
        const n = 32,
          k = T.core ?? 0.5;
        for (let i = 0; i < n; i++) {
          const az = i * 2.39996 + l.shade * 9,
            el = Math.asin(lerp(0.97, -0.75, (i + 0.5) / n)),
            d = azel(az, el),
            at0 = (q: number, a: number, e: number): V3 => {
              const o = azel(az + a, el + e);
              return [l.c[0] + o[0] * l.r * q, Math.max(0.03, l.c[1] + o[1] * l.up * q), l.c[2] + o[2] * l.r * q];
            },
            turn = i * 1.9 + l.shade * 5,
            [ca, ce] = [0.33 * Math.cos(turn), 0.33 * Math.sin(turn)],
            p = at0(k * 0.86, -ca, -ce),
            e = at0(k * (1.02 + 0.14 * (i % 3)), ca, ce),
            x = (T.six ? 0.14 : 0.03) + 0.13 * (0.5 + 0.5 * d[1]) + 0.05 * l.shade + 0.05 * (i % 3);
          leaf(p, e, l.r * k * 0.72, norm(cross(d, norm(sub(e, p)))), face(p, d), [ramp(cols, x), ramp(cols, x + 0.05), ramp(cols, x + 0.1)], 0.12);
        }
        continue;
      }
      // its inside, dark: far off, all of it
      const n = [5, 5, 6][detail],
        ground = l.c[1] < 0.5 * l.up,
        k = T.six ? [0, asked ? 0.5 : 0.72, 0.3][detail] : [T.far?.[0] ?? (ground ? 0.9 : 1.13), ground ? 0.6 : 0.72, 0.4][detail],
        a0 = l.shade * 9,
        put = (d: V3, q: number, out: number) => {
          const p: V3 = [l.c[0] + d[0] * l.r * q, Math.max(0.03, l.c[1] + d[1] * l.up * q), l.c[2] + d[2] * l.r * q],
            x = detail ? (ground ? 0.17 : 0.1) + 0.16 * (0.5 + 0.5 * d[1]) + 0.06 * l.shade : value(l, p, d, 0.75) + (out - 0.5) * 0.1,
            c = ramp(cols, x);
          return v(p, bloom && !detail && d[1] > 0.2 && T.bloom!.form !== "dots" ? mix(c, mix(bloom[0], bloom[1], 0.7), T.bloom!.far ?? 0.36 * T.bloom!.on) : c, face(p, d), detail ? 0.1 : 0.7);
        },
        ringAt = (el: number, turn: number, rag: number) => Array.from({ length: n }, (_, i) => put(azel(a0 + ((i + turn) / n) * TAU, el), k * (1 + rag * (i % 2 ? 1 : -1) * (0.6 + 0.4 * Math.sin(i * 5 + a0))), i % 2)),
        apex = put(norm([0.15 * Math.cos(a0), 1, 0.15 * Math.sin(a0)]), k, 1),
        // (in the middle distance the strokes make its shape, and this only shuts out the light)
        mid = detail === 1 ? [] : ringAt(ground ? 0.75 : 0.5, 0, detail ? 0 : 0.17),
        rim = ringAt(ground ? -0.12 : detail === 1 ? -0.2 : detail ? -0.5 : -0.75, 0.5, detail ? 0 : 0.26);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        if (mid.length) fol.tri(apex, mid[i], mid[j]), fol.tri(mid[i], rim[i], mid[j]), fol.tri(mid[j], rim[i], rim[j]);
        else fol.tri(apex, rim[i], rim[j]);
      }
      if (!ground) for (let i = 1; i < n - 1; i++) fol.tri(rim[0], rim[i + 1], rim[i]);
    }
    const per = T.per ?? 8,
      // a big leaf is drawn as one, widest in its middle; a small one is a stroke
      whole = !!T.stems && T.leaf * T.wide > 0.2,
      each = detail === 2 ? 1 + per * (whole ? 2 : 1) + (T.bloom ? T.bloom.on * (T.bloom.form === "dots" ? 1 : 3) : 0) : 1,
      // (far off its lobes are all there is)
      left = detail ? Math.floor((budget - fol.tris - wood.tris) / each) : 0,
      share = few.map((l) => l.r * (l.r + l.up)),
      all = share.reduce((x, y) => x + y, 0);
    few.forEach((l, li) => {
      const n = Math.floor((left * share[li]) / all),
        ground = l.c[1] < 0.5 * l.up,
        // the fewer they are, the broader
        fat = detail === 2 ? Math.sqrt(24 / Math.max(6, n)) : (T.mid ?? 1) * (T.stems ? 1.95 : 1.65) * Math.sqrt(30 / Math.max(6, n)),
        L = (0.5 * l.r + 0.5 * Math.min(l.up, l.r * 1.5)) * T.leaf * (detail > 1 && T.stems ? 0.86 : 1),
        // leaves finer than a stroke of the brush make a haze: one in four is a whole tuft of them
        fine = detail > 1 && !!T.stems && !whole;
      for (let i = 0; i < n && fol.tris + wood.tris + (detail === 2 ? each + 3 : 1) <= budget; i++) {
        const u = (i + 0.5) / n,
          e0 = Math.asin(ground ? lerp(0.99, 0.02, u ** 0.86) : lerp(0.99, -0.55, u)),
          el = lerp(e0, Math.PI / 2, 0.6 * (T.brush ?? 0) * (1 - 0.85 * u)),
          az = i * 2.39996 + l.shade * 20 + 0.4 * (R() - 0.5),
          d = azel(az, el),
          // most end about even; here and there a shoot of this year goes on past the rest
          shoot = R() < (T.stems ? 0.15 : 0.08) && d[1] > -0.1,
          // (as one stroke, a shoot that goes on past the rest would hang in the air)
          far = shoot ? (detail < 2 ? 1 : 1.12) + (detail < 2 ? 0.12 : 0.2) * R() : 0.8 + 0.3 * R(),
          tip: V3 = [l.c[0] + d[0] * l.r * far, l.c[1] + d[1] * l.up * far, l.c[2] + d[2] * l.r * far],
          droop = T.droop ?? 0.06,
          on = (s: number): V3 => {
            const p = mix(l.from, tip, s);
            return [p[0], Math.max(0.03, p[1] + l.up * (Math.sin(Math.PI * Math.min(1, s)) * (0.08 + droop) - droop * s * s * (1.2 - d[1]))), p[2]];
          },
          has = !!bloom && R() < T.bloom!.on,
          side = norm(cross(Math.abs(d[1]) > 0.95 ? azel(az, 0) : UP, d)),
          nn = face(tip, d),
          wob = 0.11 * (R() - 0.5),
          col = (s: number, dv = 0) => ramp(cols, value(l, on(s), d, s) + wob + dv);
        if (detail < 2) {
          // one stroke, laid out from its middle or along its edge
          const w = L * fat * lerp(1, T.wide * 1.5, 0.6),
            k = i % 3,
            s0 = [0.5, 0.35, 0.62][k],
            a = on(s0),
            b = along(on([1.05, 0.86, 0.98][k]), side, [0, 0.9, -0.9][k] * w),
            x = (s0 + 1) / 2;
          stroke(a, b, w, k ? cross(d, side) : side, nn, has && detail === 1 && T.bloom!.far ? mix(col(x - 0.15, -0.05), bloom![0], 0.6) : col(x - 0.15, -0.05), has && T.bloom!.form !== "dots" ? mix(bloom![0], bloom![1], 0.3 + 0.6 * R()) : col(x + 0.2, 0.04), 0.85);
          continue;
        }
        const end = has && T.bloom!.form === "spike" ? 0.72 : 0.98;
        stroke(on(0.15), on(1), H * 0.009 + L * 0.05, side, nn, ramp(cols, 0.1), col(1, -0.1), 0.5);
        for (let k = 0; k < per; k++) {
          const s = lerp(T.bare ?? 0.34, end, (k + 0.7 * R()) / (per - 0.3)),
            p = on(s),
            t = norm(sub(on(Math.min(1, s + 0.08)), on(s - 0.08))),
            a = i + k * 2.39996,
            o = norm(add(mul(side, Math.cos(a)), mul(cross(t, side), Math.sin(a)))),
            big = fine && (i + k) % 4 === 1 ? 1.75 : 1,
            e = along(p, t, L * 0.7 * big, o, L * (T.off ?? 0.6) * (big > 1 ? 1.3 : 1)),
            x = 0.1 * (R() - 0.5);
          if (whole) {
            leaf(p, e, L * T.wide * fat * (0.85 + 0.3 * R()), norm(cross(o, t)), norm(add(nn, mul(o, 0.3))), [col(s, x - 0.1), col(s, x + 0.02), col(s, x + 0.1)], s);
            continue;
          }
          stroke(p, e, L * T.wide * fat * big * (0.85 + 0.3 * R()), norm(cross(o, t)), norm(add(nn, mul(o, 0.3))), col(s, x - 0.09), col(s, x + 0.1), s);
        }
        if (!has) continue;
        const t = norm(sub(on(1), on(0.8)));
        if (T.bloom!.form === "dots") {
          const p = on(0.7 + 0.25 * R());
          stroke(p, along(p, side, L * 0.45, t, L * 0.3), L * 0.42, t, nn, bloom![0], bloom![1], 1);
        } else
          for (let k = 0; k < 3; k++) {
            const o = norm(add(mul(side, Math.cos(i + k * 2.1)), mul(cross(t, side), Math.sin(i + k * 2.1)))),
              c = mix(bloom![0], bloom![1], 0.15 + 0.85 * R());
            if (T.bloom!.form === "spike") {
              const p = on(0.72 + 0.1 * k);
              stroke(p, along(p, t, Math.min(l.up * 0.2, L * 1.05), o, L * 0.3), L * 0.5, norm(cross(t, o)), nn, mix(c, bloom![0], 0.4), c, 1);
            } else {
              const p = on(1);
              stroke(along(p, o, -L * 0.2), along(p, o, L * 0.6, UP, L * 0.14), L * 0.5, norm(cross(UP, o)), norm(add(nn, UP)), c, mix(c, bloom![1], 0.5), 1);
            }
          }
      }
    });
    return [wood.done(), fol.done()] as MeshData[];
  };

// ------------------------------------------------------------ big leaves from the ground

/** A stock hidden in its own leaves, for a plant whose leaves come out of the ground. */
const stock = (g: Grow, r: number) => at(g.trunk([[0, 0, 0], [0, g.h * 0.03, 0], [0, g.h * 0.06, 0]], r, r * 0.8, { flare: 0.1, n: 2 }), 1).p;
type Kind = [h: [number, number], budget: number[], grow: Grower];
const LEAFY: Record<string, Kind> = {
  fern: [
    [0.5, 1.2],
    LEAVES,
    (g, habit) => {
      const crowns = [1, 2, 1, 3, 1, 2][habit],
        to = g.r(0, TAU);
      stock(g, 0.03 * g.h);
      for (let c = 0; c < crowns; c++) {
        const foot = c ? mul(azel(to + c * 2.2, 0), g.h * g.r(0.5, 0.75)) : ([0, 0, 0] as V3),
          n = Math.round([11, 7, 8, 6, 13, 8][habit] * (c ? 0.85 : 1)),
          len = g.h * [1.2, 1.1, 1.25, 1, 1.15, 1.15][habit] * (c ? 0.8 : 1);
        for (let i = 0; i < n; i++) {
          // the young ones upright in the middle, the old laid out round them
          const u = (i + 0.5) / n,
            old = habit === 4 && i > n - 4;
          g.frond("feather", add(foot, [0, 0.02, 0]), azel(to + c + i * 2.39996 + g.r(-0.2, 0.2), lerp(habit === 2 ? 84 : 78, old ? 12 : 34, u) * DEG), len * g.j(0.14) * lerp(0.95, 0.85, u), { half: len * 0.19, bow: lerp(0.5, 0.75, u) * g.j(0.15), fold: 0.2, stalk: 0.2, shade: lerp(0.6, -0.4, u) + g.r(-0.35, 0.35), dead: old });
        }
      }
      return { leaf: leaves("#4f7a34", "#b3b85c"), dead: ["#4a2f1a", "#7a4e28", "#9c6c38", "#b58a4e"], bark: barky(["#33271c", "#4c3a29"]), dab: 0.1, wide: 0.3, lumps: 0 };
    },
  ],
  palmetto: [
    [1, 2.5],
    LEAVES,
    (g, habit) => {
      const n = [16, 13, 18, 14, 15, 20][habit],
        to = g.r(0, TAU),
        head = stock(g, 0.05 * g.h);
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n,
          out = azel(to + i * 2.39996 + g.r(-0.2, 0.2), lerp(82, habit === 1 ? 6 : 20, u ** 0.9) * DEG),
          old = i > n - 1 - [2, 1, 3, 1, 5, 2][habit];
        g.frond("fan", add(head, mul(out, 0.03 * g.h)), out, g.h * lerp(1.02, 0.85, u) * g.j(0.14), { half: 0, bow: lerp(0.15, 0.4, u), fold: 0.6, stalk: 0.56, shade: lerp(0.7, -0.5, u) + g.r(-0.3, 0.3), dead: old });
      }
      return { leaf: leaves("#4f7440", "#a8b070"), dead: ["#4a3d2c", "#76644a", "#97835e", "#ab9a74"], bark: barky(["#3a2d20", "#5c4a36"]), dab: 0.2, wide: 0.3, lumps: 0 };
    },
  ],
  aroid: [
    [0.8, 1.8],
    LEAVES,
    (g, habit) => {
      const n = [8, 6, 9, 7, 10, 7][habit],
        to = g.r(0, TAU),
        head = stock(g, 0.05 * g.h);
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n;
        // arrow-shaped, on long stalks, hanging from where the stalk ends
        g.frond("paddle", head, azel(to + i * 2.39996 + g.r(-0.25, 0.25), lerp(80, habit === 1 ? 22 : 36, u) * DEG), g.h * lerp(1.18, 0.9, u) * g.j(0.12), { half: g.h * g.r(0.17, 0.23), bow: lerp(0.45, 0.75, u) * g.j(0.12), fold: 0.35 * g.j(0.4), stalk: 0.48, shade: lerp(0.7, -0.5, u) + g.r(-0.3, 0.3), dead: habit === 3 && i === n - 1 });
      }
      return { leaf: leaves("#3f7a3a", "#a3b860"), dead: ["#5a4a24", "#8a7436", "#a88f48", "#bba660"], bark: barky(["#2f3a22", "#4a5a30"]), dab: 0.2, wide: 0.3, lumps: 0 };
    },
  ],
  rosette: [
    [0.4, 1],
    LEAVES,
    (g, habit) => {
      const n = [24, 20, 28, 18, 26, 22][habit],
        to = g.r(0, TAU),
        head = stock(g, 0.08 * g.h);
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n;
        // thick, pointed, stiff: an agave's or a yucca's
        g.frond("paddle", add(head, [0, 0.04 * g.h * (1 - u), 0]), azel(to + i * 2.39996 + g.r(-0.08, 0.08), lerp(86, habit === 2 ? 4 : 16, u ** 0.85) * DEG), g.h * lerp(0.98, 0.9, u) * g.j(0.08), { half: g.h * [0.085, 0.1, 0.05, 0.11, 0.07, 0.085][habit], bow: 0.06 + 0.1 * u, fold: 0.75, stalk: 0.01, shade: lerp(0.5, -0.4, u) + g.r(-0.3, 0.3), dead: habit === 4 && i > n - 7 });
      }
      return { leaf: leaves("#6f8068", "#b4b48c"), dead: ["#4f4230", "#7c694c", "#9c8864", "#b09f7c"], bark: barky(["#3d3226", "#5c4e3c"]), dab: 0.15, wide: 0.3, lumps: 0 };
    },
  ],
};

// ------------------------------------------------------------ the kinds

const RED = ["#451612", "#86281c", "#a8432a", "#bd6b42"];
const TWIGS: Record<string, Twiggy> = {
  // tall, on their stems
  hazel: { h: [2, 5], stems: 7, lobes: 13, spread: 0.56, size: 0.19, fall: 1, low: 0.06, core: 0.52, leaf: 0.4, wide: 0.52, leaves: leaves("#58752f"), bark: ["#4a3f33", "#6b5c49", "#85755c"], autumn: ["#4a3512", "#8a6a1e", "#b8962e", "#cdb45a"] },
  holly: { h: [2, 5], stems: 2, lobes: 17, spread: 0.56, size: 0.19, high: 1.05, fall: 1, low: 0.04, girth: 0.02, leaf: 0.34, wide: 0.55, off: 0.8, leaves: leaves("#2f4a2b", "#7d9468"), bark: ["#4c4a40", "#6c695a"], bloom: { form: "dots", c: ["#8e2018", "#b5372a"], on: 0.2 } },
  hawthorn: { h: [2, 4.5], mid: 1.14, stems: 3, lobes: 16, spread: 0.6, size: 0.185, fall: 1, low: 0.05, girth: 0.02, core: 0.6, leaf: 0.32, wide: 0.6, off: 0.75, leaves: leaves("#4b662f"), bloom: { form: "dots", c: ["#7a2418", "#a03a28"], on: 0.22 } },
  alder: { h: [2, 4], far: [1.05, 0.03], mid: 1.04, stems: 6, lobes: 14, spread: 0.62, size: 0.19, fall: 1, low: 0.06, brush: 0.2, core: 0.52, leaf: 0.38, wide: 0.58, leaves: leaves("#3f5c2e"), bark: ["#3b3732", "#57524a", "#6b655a"] },
  // (a bush, not a small acacia: leaves down to the grass, or in long grass its crown floats; six outlines, since it stands in dozens)
  thornbush: {
    h: [1.5, 3.5], most: [150, 560, 5600], lobes: 9, spread: 0.92, size: 0.46, fall: 0.62, brush: 0.12, bare: 0.12, dead: 3, girth: 0.02, core: 0.72, mid: 1.05, leaf: 0.2, wide: 0.5, off: 0.8,
    leaves: leaves("#66714a", "#b3a866"), bark: ["#4b4036", "#7d6f5f", "#aa9d89"],
    six: [
      // a broad dome with shoulders
      {},
      // old, one side dead: silver thorns against the sky
      { mid: 1.5, lobes: 6, spread: 0.8, size: 0.44, fall: 0.7, half: 1, dead: 14, leaves: leaves("#7d8064", "#bdb487") },
      // a tall clump of straight wands, drawn together
      { lobes: 6, spread: 0.8, size: 0.38, fall: 0.5, brush: 0.7, per: 11, bare: 0.2, dead: 4, core: 0.6, leaf: 0.2, wide: 0.42, off: 0.5, leaves: leaves("#747f48", "#c0b566") },
      // in flower, two heads of unlike height
      { lobes: 7, spread: 0.86, size: 0.5, fall: 0.95, dead: 1, leaves: leaves("#5c6a45", "#a8a060"), bloom: { form: "head", c: ["#a9842c", "#d8b850"], on: 0.24 } },
      // laid over by the wind
      { lobes: 9, spread: 0.95, size: 0.42, fall: 0.8, blown: 1.35, dead: 5, leaves: leaves("#77704a", "#b9a162") },
      // a thicket: low, wide, uneven
      { mid: 1.4, lobes: 14, spread: 1.5, size: 0.42, fall: 0.3, dead: 6, leaves: leaves("#56643f", "#9d9a5c") },
    ],
  },
  mastic: { h: [1, 2.5], far: [1, 0], stems: 4, lobes: 14, spread: 0.6, size: 0.24, fall: 1, low: 0.05, girth: 0.016, leaf: 0.27, wide: 0.5, leaves: leaves("#465a30", "#8f9a56"), bloom: { form: "dots", c: ["#6e2a1e", "#96402c"], on: 0.14 } },
  oleander: { h: [1.5, 3.5], far: [1.1, 0.01], mid: 1.18, stems: 8, lobes: 14, spread: 0.6, size: 0.205, high: 1.1, fall: 1, low: 0.06, girth: 0.01, brush: 0.4, leaf: 0.5, wide: 0.24, off: 0.45, leaves: leaves("#54694a", "#a3aa7a"), bloom: { form: "head", c: ["#b0526a", "#d298a0"], on: 0.28 } },
  "mountain-pine": { h: [1, 2.5], mid: 1.02, far: [0.9, -0.08], stems: 6, lobes: 13, spread: 0.85, size: 0.21, high: 1.1, fall: 1, low: 0.06, girth: 0.022, brush: 0.65, leaf: 0.4, wide: 0.16, off: 0.45, per: 10, leaves: ["#14241d", "#2a4632", "#435f45", "#74855a"], bark: ["#3d3129", "#5c4a3d", "#75604e"] },
  // low and leafy
  gorse: { h: [0.6, 1.8], far: [0.88, 0], mid: 0.94, lobes: 5, spread: 0.7, size: 0.4, fall: 0.5, brush: 0.4, leaf: 0.2, wide: 0.24, off: 0.8, leaves: leaves("#40592f", "#8a9450"), bloom: { form: "spike", c: ["#a87c1c", "#d3a62e"], on: 0.6 } },
  creosote: { h: [1, 2.2], lobes: 4, spread: 0.6, size: 0.38, fall: 0.35, brush: 0.7, bare: 0.5, per: 10, leaf: 0.18, wide: 0.5, off: 0.7, leaves: leaves("#6a7238", "#b5ac5a"), bark: ["#2f2a24", "#4c443a"] },
  "willow-scrub": { h: [0.6, 2], lobes: 4, spread: 0.7, size: 0.42, fall: 0.5, brush: 0.55, leaf: 0.3, wide: 0.26, off: 0.45, leaves: leaves("#66785a", "#aab088"), bark: ["#5a4630", "#7d6440"] },
  "juniper-shrub": { h: [0.5, 1.5], far: [0.86, -0.08], mid: 0.9, lobes: 5, spread: 0.9, size: 0.48, fall: 0.75, brush: 0.3, leaf: 0.22, wide: 0.32, off: 0.4, leaves: leaves("#4a6050", "#8f9c78"), bark: ["#4c3a2c", "#6f5642"] },
  "dwarf-birch": { h: [0.3, 1], lobes: 5, spread: 1.05, size: 0.55, fall: 0.6, brush: 0.2, leaf: 0.18, wide: 0.8, off: 0.75, leaves: leaves("#5c7436"), autumn: ["#4a1c12", "#8a3a1a", "#b0602a", "#c48a44"], bark: ["#3c2c22", "#5c4434"] },
  bilberry: { h: [0.15, 0.4], lobes: 5, spread: 1.9, size: 0.95, fall: 0.5, brush: 0.3, leaf: 0.2, wide: 0.6, off: 0.7, leaves: leaves("#4d6334"), autumn: RED },
  "alpine-rose": { h: [0.4, 0.9], lobes: 5, spread: 1.05, size: 0.56, fall: 0.6, leaf: 0.22, wide: 0.45, off: 0.75, leaves: leaves("#3f5832"), bloom: { form: "head", c: ["#8c2a48", "#c25a74"], on: 0.4 } },
  "wild-rose": { h: [0.8, 2], far: [0.92, -0.07], mid: 1.15, lobes: 3, spread: 0.85, size: 0.6, fall: 0.35, droop: 0.35, per: 13, leaf: 0.15, wide: 0.65, off: 0.8, bare: 0.2, leaves: leaves("#4f6a36"), bark: ["#4a3a26", "#5e6236"], bloom: { form: "head", c: ["#c98a90", "#dcb6b4"], on: 0.3 } },
  bramble: { h: [0.5, 1.3], lobes: 4, spread: 1.4, size: 0.85, fall: 0.35, droop: 0.42, per: 12, leaf: 0.16, wide: 0.75, off: 0.8, bare: 0.2, leaves: leaves("#3a5a2d"), bark: ["#4c2a2a", "#6a4238"], bloom: { form: "head", c: ["#b8aeb0", "#dcd4cf"], on: 0.16 } },
  lantana: { h: [0.8, 1.8], lobes: 5, spread: 0.85, size: 0.48, fall: 0.5, droop: 0.15, leaf: 0.2, wide: 0.62, off: 0.8, leaves: leaves("#4c7a36"), bloom: { form: "head", c: ["#b8482e", "#d69a3c"], on: 0.36 } },
  // low brushes
  heather: { h: [0.25, 0.6], far: [0.84, -0.05], mid: 0.94, lobes: 4, spread: 1.25, size: 0.75, fall: 0.4, brush: 0.5, leaf: 0.17, wide: 0.3, off: 0.35, leaves: leaves("#5a6640", "#968e68"), bark: ["#4a372c", "#5c473a"], bloom: { form: "spike", c: ["#84547c", "#b98db0"], on: 0.85 } },
  lavender: { h: [0.3, 0.7], far: [0.98, -0.13], mid: 1.2, lobes: 3, spread: 0.8, size: 0.6, fall: 0.3, brush: 0.75, leaf: 0.24, wide: 0.2, off: 0.3, leaves: leaves("#7c8a72", "#a8ad92"), bloom: { form: "spike", c: ["#5a4c86", "#8b7cb4"], on: 0.65, far: 0.58 } },
  sage: { h: [0.5, 1.3], lobes: 4, spread: 0.7, size: 0.44, fall: 0.45, brush: 0.5, leaf: 0.25, wide: 0.38, off: 0.42, leaves: leaves("#76836e", "#b0b299"), bark: ["#54483c", "#6c5e4e"], bloom: { form: "spike", c: ["#8c8660", "#a9a27a"], on: 0.15 } },
  rabbitbrush: { h: [0.5, 1.3], far: [0.86, -0.05], mid: 0.92, lobes: 4, spread: 0.66, size: 0.42, fall: 0.35, brush: 0.75, leaf: 0.26, wide: 0.18, off: 0.28, leaves: leaves("#7a8660", "#b0ae7c"), bloom: { form: "head", c: ["#a98324", "#cfae44"], on: 0.75 } },
  saltbush: { h: [0.3, 1], lobes: 5, spread: 0.95, size: 0.55, fall: 0.55, brush: 0.2, leaf: 0.22, wide: 0.5, off: 0.6, leaves: leaves("#838c80", "#b6b5a4") },
  brittlebush: { h: [0.4, 0.9], lobes: 4, spread: 0.8, size: 0.6, fall: 0.35, brush: 0.4, leaf: 0.23, wide: 0.5, off: 0.5, leaves: leaves("#8c937c", "#bcb99c"), bloom: { form: "head", c: ["#b98f22", "#d9b740"], on: 0.4 } },
};

/** The most triangles a shrub may have, far, middle and near. */
export const shrubBudget = (name: string) => LEAFY[name]?.[1] ?? TWIGS[name]?.most ?? (TWIGS[name]?.stems ? TALL : LOW);
/** `SHRUBS.hazel(seed, { detail, h, season })`. */
export const SHRUBS: Record<string, Model> = {
  ...Object.fromEntries(Object.entries(TWIGS).map(([name, t]) => [name, twigs(t)])),
  ...Object.fromEntries(Object.entries(LEAFY).map(([name, [h, budget, grow]]) => [name, painted(grow, h, budget)])),
};
