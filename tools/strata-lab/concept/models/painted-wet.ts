// Wet and hot countries, made to be painted: bamboo, mangroves on their stilts, the giant that stands over the forest, and the
// big-leaved plants under it. Crowns are grown as the painted trees are (painted.ts); what no other tree has is added here:
// buttresses, stilt roots, creepers, bracts.
import { Mesh, UP, add, along, at, clamp, cross, hex, lerp, mix, mul, norm, rng, smooth, tone, tube, type Limb, type V3 } from "./mesh";
import { DEG, TAU, azel, draw, plan, ramp, type Grow, type Grower, type Plan, type Style } from "./painted";
import { barky, broad } from "./painted-forms";
import { across, colours, curve, dab, detailOf, h1, habitOf, r_ } from "./painted-kit";
import type { MeshData, Model } from "./types";

// ------------------------------------------------------------ bamboo

/** A clump of canes from one foot, arching out under the weight of their own leaves. */
function bamboo(g: Grow, habit: number): Style {
  const { h } = g,
    n = [22, 16, 28, 20, 12, 24][habit],
    wide = [0.3, 0.2, 0.42, 0.34, 0.24, 0.36][habit],
    foot = [0.07, 0.05, 0.1, 0.12, 0.05, 0.08][habit] * h,
    to = g.r(0, TAU),
    blown = habit === 3 ? 0.16 : 0.03;
  for (let i = 0; i < n; i++) {
    const u = Math.sqrt((i + 0.3) / n),
      a = to + i * 2.39996 + g.r(-0.25, 0.25),
      q = azel(a, 0),
      f = mul(q, foot * u * g.r(0.7, 1.1)),
      L = h * lerp(1, 0.72, u ** 2) * g.r(0.88, 1.02),
      out = wide * h * u * g.r(0.75, 1.15),
      w = mul(azel(to, 0), blown * h),
      // straight for half its height, and then it goes over
      ps: V3[] = [f, along([f[0], L * 0.36, f[2]], q, out * 0.16, w, 0.1), along([f[0], L * 0.76, f[2]], q, out * 0.5, w, 0.45), along([f[0], L * lerp(0.98, 0.8, u), f[2]], q, out * 1.12, w, 1)],
      r0 = 0.0062 * h * g.r(0.8, 1.15),
      l = g.trunk(ps, r0, r0 * 0.3, { flare: 0, n: 7, level: i < 5 ? 0 : 1 });
  }
  const gold = habit === 1 || habit === 4;
  return {
    leaf: ["#24351d", "#475f2c", "#718a42", "#a6ae62"],
    accent: "#b3a765",
    // smooth, a pale ring at every joint, bleached on one side
    bark: (p, _u, k, m) => mix(ramp(gold ? colours("#67603f", "#8b835a", "#a69d72") : colours("#3c4a2a", "#5f7040", "#8a9258"), 0.45 + 0.35 * Math.sin(k * 2.1) + 0.3 * (m - 0.5)), hex("#b9b490"), 0.55 * smooth(0.86, 1, Math.sin((p[1] / h) * 74))),
    dab: 0.3,
    wide: 0.3,
    stout: 1.5,
  };
}
/** Its leaves: narrow blades that hang from side shoots in sprays, all along the upper half of every cane, thinning to its tip. */
function blades(p: Plan, detail: number, seed: number): MeshData[] {
  const m = new Mesh("foliage"),
    { h } = p,
    cs = colours("#22331b", "#40582a", "#69823e", "#a0a85e"),
    gold = hex("#b3a765"),
    // the same sprays at every distance, each in its place: only the blades grow fewer and broader
    sprays = 10,
    each = [1, 5, 24][detail],
    long = h * [0.125, 0.076, 0.052][detail],
    wide = h * [0.062, 0.028, 0.0115][detail],
    mid: V3 = [0, h * 0.62, 0];
  p.wood.forEach((w, i) => {
    for (let k = 0; k < sprays; k++) {
      const e = (n: number) => h1(i * 17.3 + k * 5.1 + n * 1.7 + seed * 3.3),
        s = lerp(0.44, 0.99, (k + e(1)) / sprays),
        b = at(w.l, s),
        a = i * 2.4 + k * 2.39996 + e(2),
        side = azel(a, 0),
        // side shoots are longest a little above the middle of the crown
        reach = h * 0.1 * Math.sin(clamp((s - 0.36) / 0.64) * 2.75) * (0.6 + 0.7 * e(3)),
        shade = 0.42 + 0.3 * (e(4) - 0.5) + 0.35 * (s - 0.72),
        own = mix(ramp(cs, shade), gold, e(5) > 0.86 ? 0.5 : 0);
      for (let j = 0; j < each; j++) {
        const u = each === 1 ? 0.5 : (j + 0.5) / each,
          f = (n: number) => h1(i * 7.7 + k * 13.1 + j * 3.9 + n * 2.3 + seed),
          // few blades are spread evenly, or some sprays would be a single lump and others a hole
          q = azel(a + ((detail === 1 ? ((j * 2) % each + 0.5 + 0.5 * (f(1) - 0.5)) / each : f(1)) - 0.5) * 2.4 * (1 - 0.4 * u), 0),
          c = along(b.p, side, reach * u, UP, reach * (0.3 * u - 0.75 * u * u)),
          c1 = along(c, q, reach * 0.16 * f(2)),
          // out and over, and down
          d = norm(along(mul(q, 0.75), UP, -0.35 - 0.95 * f(3) - 0.3 * u)),
          len = long * (0.7 + 0.6 * f(4)),
          n = norm(add(add(norm(along(c1, mid, -1)), mul(UP, 0.55)), mul(q, 0.35))),
          inner = clamp(Math.hypot(c1[0], c1[2]) / (0.22 * h)),
          lit = 0.72 + 0.34 * inner;
        dab(m, detail ? c1 : along(c1, d, -len * 0.45), along(c1, d, detail ? len : len * 0.6), across(d, f(5) * 3), wide * (0.8 + 0.4 * f(6)), n, tone(mix(own, cs[0], 0.35), lit), tone(mix(own, cs[3], 0.25 + 0.3 * f(7)), lit), 0.35 + 0.4 * s, 0.5 + 0.5 * s, 0.45 + 0.45 * inner);
      }
    }
  });
  return [m.done()];
}

// ------------------------------------------------------------ mangrove

function mangrove(g: Grow, habit: number): Style {
  broad(
    g,
    [
      { spread: 0.5, first: 0.42, fork: 0.74, lean: 0.05, side: 0.2, n: 7, girth: 0.026 },
      { spread: 0.6, first: 0.4, fork: 0.6, lean: 0.1, side: 0.25, n: 8, girth: 0.03 }, // leaning over the water
      { spread: 0.4, first: 0.46, fork: 0.82, lean: 0.03, side: 0.1, n: 6, girth: 0.024 }, // tall and thin
      { spread: 0.7, first: 0.4, fork: 0.54, lean: 0.04, side: 0.2, n: 9, girth: 0.032, twin: 1 }, // old, two stems, wide
      { spread: 0.46, first: 0.44, fork: 0.68, lean: 0.22, side: 0.6, n: 6, girth: 0.026 },
      { spread: 0.56, first: 0.42, fork: 0.66, lean: 0.06, side: 0.3, n: 8, girth: 0.028, dead: 1 },
    ][habit],
    { high: 0.5, under: 0.24, hang: 0.16, rough: 0.28, tilt: 0.3, long: 1.15, size: 0.98, crook: 0.12, flare: 0.05 },
  );
  return {
    leaf: ["#1b2e1f", "#33502f", "#557044", "#8a9a5c"],
    bark: barky(["#4a4038", "#6f6256", "#8f8374"]),
    dab: 0.2,
    wide: 0.5,
    lift: 0.6,
    droop: 0,
    stray: 0.45,
    rim: 0.55,
    relief: 0.14,
    arms: 4,
    layered: 1.5,
    lumps: 8,
    puff: [0.12, 0.02],
    hem: 0.3,
    whole: 0.3,
    stout: 1.8,
  };
}
/** Its stilts: roots that leave the stem at all heights, arch out and go into the mud, some of them forked; and rods let down from the limbs. */
function stilts(p: Plan, detail: number, seed: number): MeshData[] {
  const R = rng(seed * 577 + 9),
    { h } = p,
    m = new Mesh("bark"),
    stem = p.wood[0].l,
    n = [14, 12, 11, 18, 12, 15][habitOf(seed)],
    cs = colours("#3b332c", "#665a4d", "#8d8070"),
    mud = hex("#38332a"),
    way = R() * TAU,
    root = (a: V3, b: V3, c: V3, r0: number, r1: number, k: number) => {
      const seg = [3, 4, 7][detail],
        l: Limb = { p: [], r: [], w: [] };
      for (let i = 0; i <= seg; i++) {
        const s = i / seg,
          q = 1 - s,
          x: V3 = [0, 1, 2].map((e) => q * q * a[e] + 2 * q * s * b[e] + s * s * c[e]) as V3;
        l.p.push(x), l.r.push(lerp(r0, r1, s) * [2.1, 1.3, 1][detail]), l.w.push(0);
      }
      // wet and dark where the tide comes, and a pale line of salt over it
      tube(m, l, [3, 3, 5][detail], (i, j, x) => mix(mix(ramp(cs, 0.5 + 0.3 * Math.sin(j * 2 + k) + 0.25 * (h1(i * 3 + j + k) - 0.5)), hex("#9a917c"), 0.4 * smooth(0.16, 0.1, Math.abs(x[1] - 0.11 * h) / (0.1 * h))), mud, 0.8 * (1 - smooth(0.02 * h, 0.085 * h, x[1]))), { open: 0.8 });
    };
  for (let i = 0; i < n; i++) {
    const u = (i + R() * 0.6) / n,
      a = way + i * 2.39996 + r_(R, -0.3, 0.3),
      q = azel(a, 0),
      // the higher it leaves, the farther out it lands
      b = at(stem, lerp(0.06, [0.44, 0.4, 0.38, 0.42, 0.42, 0.42][habitOf(seed)], u) / 0.7),
      d = h * lerp(0.1, 0.36, u ** 0.8) * r_(R, 0.85, 1.15),
      land: V3 = along([b.p[0], -0.12 * h, b.p[2]], q, d),
      r = 0.0105 * h * r_(R, 0.8, 1.2),
      knee: V3 = along([b.p[0], b.p[1] * 1.02 + 0.02 * h, b.p[2]], q, d * 0.86);
    if (!detail && i % 2 && i < n - 4) continue;
    root(along(b.p, q, -b.r * 0.4), knee, land, r * 1.1, r * 0.8, i);
    if (detail && i % 3 !== 1) {
      const a2 = a + (R() < 0.5 ? 1 : -1) * r_(R, 0.4, 0.9),
        s = r_(R, 0.4, 0.62),
        k = 1 - s,
        from: V3 = [0, 1, 2].map((e) => k * k * b.p[e] + 2 * k * s * knee[e] + s * s * land[e]) as V3;
      root(from, along([from[0], from[1] * 0.8, from[2]], azel(a2, 0), d * 0.26), along([from[0], -0.12 * h, from[2]], azel(a2, 0), d * 0.34), r * 0.75, r * 0.6, i + 40);
    }
  }
  if (detail)
    for (const [i, w] of p.wood.filter((w) => w.level === 1).slice(0, 3).entries()) {
      const b = at(w.l, 0.55 + 0.2 * h1(i + seed));
      root(b.p, along(mix(b.p, [b.p[0], 0, b.p[2]], 0.5), azel(i * 2 + seed, 0), 0.07 * h), [b.p[0] + 0.02 * h, i % 2 ? b.p[1] * 0.45 : -0.12 * h, b.p[2]], 0.004 * h, i % 2 ? 0.002 * h : 0.005 * h, i + 80);
    }
  return [m.done()];
}

// ------------------------------------------------------------ the giant

function kapok(g: Grow, habit: number): Style {
  broad(
    g,
    [
      { spread: 0.42, first: 0.52, fork: 0.72, lean: 0.01, side: 0.1, n: 7, girth: 0.03 },
      { spread: 0.34, first: 0.58, fork: 0.78, lean: 0.02, side: 0.2, n: 6, girth: 0.027 }, // tall
      { spread: 0.52, first: 0.48, fork: 0.64, lean: 0.01, side: 0.15, n: 8, girth: 0.034 }, // a roof over everything
      { spread: 0.44, first: 0.5, fork: 0.7, lean: 0.03, side: 0.5, n: 7, girth: 0.031 }, // one side lost to a storm
      { spread: 0.38, first: 0.6, fork: 0.74, lean: 0.03, side: 0.1, n: 8, girth: 0.033 },
      { spread: 0.46, first: 0.52, fork: 0.74, lean: 0.01, side: 0.2, n: 7, girth: 0.03, dead: 2 },
    ][habit],
    { high: 0.56, under: 0.22, hang: 0.16, rough: 0.28, tilt: 0.32, long: 1.2, size: 1.08, crook: 0.08, flare: 0.25 },
  );
  return {
    leaf: ["#1c2f1b", "#365229", "#5b753a", "#8f9d55"],
    accent: "#a39b52",
    bark: barky(["#625e52", "#86806f", "#a59d88"]),
    dab: 0.5,
    wide: 0.5,
    lift: 0.45,
    droop: 0.1,
    stray: 0.45,
    rim: 0.6,
    relief: 0.08,
    arms: 6,
    layered: 2,
    lumps: 9,
    puff: [0.12, 0.02],
    hem: 0.34,
    whole: 0.35,
    stout: 1.25,
  };
}
/** Its buttresses, thin walls of wood standing out from the foot; and creepers: hung from the limbs in curtains, and one as thick as an arm up the trunk. */
function giant(p: Plan, detail: number, seed: number): MeshData[] {
  const R = rng(seed * 769 + 5),
    { h } = p,
    stem = p.wood[0].l,
    bark = new Mesh("bark"),
    fol = new Mesh("foliage"),
    cs = colours("#5a564a", "#827c6b", "#a29a85"),
    moss = hex("#5a6338"),
    n = [6, 5, 7, 6, 5, 7][habitOf(seed)],
    way = R() * TAU,
    rows = [2, 4, 9][detail],
    parts = [1, 1, 3][detail],
    r0 = at(stem, 0.12).r;
  for (let i = 0; i < n; i++) {
    const a = way + ((i + r_(R, -0.22, 0.22)) / n) * TAU,
      up = h * r_(R, 0.16, 0.27),
      out = h * r_(R, 0.075, 0.125),
      ph = R() * 9,
      thick = 0.0042 * h,
      /** `t` up it (0 the ground), `q` from the trunk (0) to its edge (1), on the side `s`. */
      on = (t: number, q: number, s: number): V3 => {
        const y = lerp(-0.03 * h, up, t),
          edge = r0 * 0.75 + out * (1 - clamp(t)) ** 2.1,
          d = lerp(r0 * 0.5, edge, q),
          // it winds a little as it runs out
          aa = a + (0.34 * Math.sin(q * 2.2 + ph) - 0.34 * Math.sin(ph)) * (1 - t) * (d / (r0 + out)),
          c = azel(aa, 0),
          k = azel(aa + Math.PI / 2, 0);
        return along([0, y, 0], c, d, k, s * thick * (1 + 2.2 * (1 - q) ** 2 + 0.8 * (1 - t)));
      },
      col = (x: V3, t: number, q: number, e: number): V3 => tone(mix(ramp(cs, 0.5 + 0.28 * Math.sin(q * 9 + ph + e) + 0.2 * (h1(t * 31 + q * 17 + i) - 0.5)), moss, (0.55 * (1 - smooth(0, 0.6, t)) + 0.1) * (0.5 + 0.5 * Math.sin(x[1] * 1.3 + q * 5 + ph))), 0.8 + 0.2 * smooth(0, 0.35, t));
    for (const s of [-1, 1]) {
      const nn = mul(azel(a + Math.PI / 2, 0), s),
        V = Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: parts + 1 }, (_, k) => {
          const t = (j / rows) ** 1.3,
            q = k / parts,
            x = on(t, q, s);
          return bark.v(x, col(x, t, q, s), norm(add(nn, mul(azel(a, 0.2), 0.5 * q))), 0, 0.6 + 0.4 * q);
        }));
      for (let j = 0; j < rows; j++) for (let k = 0; k < parts; k++) bark.quad(V[j][k], V[j + 1][k], V[j + 1][k + 1], V[j][k + 1]);
    }
    // its edge, in the light
    if (detail) {
      const E = Array.from({ length: rows + 1 }, (_, j) => [-1, 1].map((s) => {
        const t = (j / rows) ** 1.3;
        return bark.v(on(t, 1, s), tone(ramp(cs, 0.72), 0.88 + 0.2 * h1(j + i * 3)), norm(add(azel(a, 0), mul(UP, 0.7))), 0, 1);
      }));
      for (let j = 0; j < rows; j++) bark.quad(E[j][0], E[j + 1][0], E[j + 1][1], E[j][1]);
    }
  }
  const vine = colours("#232c18", "#3d4a26", "#5d6c38", "#83904e"),
    limbs = p.wood.filter((w) => w.level === 1 && w.l.r[0] > 0.004 * h),
    strands = [9, 30, 74][detail];
  for (let i = 0; i < strands && limbs.length; i++) {
    const l = limbs[i % limbs.length].l,
      // several hang together
      s = lerp(0.3, 0.92, (h1((i % limbs.length) * 3.1 + Math.floor(i / limbs.length / 3) * 7.7 + seed) + 0.12 * h1(i * 1.7)) / 1.12),
      b = at(l, s),
      L = Math.min(b.p[1] - 0.04 * h, h * lerp(0.07, 0.34, h1(i * 5.3 + seed) ** 1.8)),
      a = i * 2.4,
      side = azel(a, 0),
      w = h * [0.017, 0.0068, 0.0026][detail] * (0.7 + 0.6 * h1(i)),
      wind = (t: number) => 0.2 + 0.55 * t,
      pt = (t: number): V3 => along([b.p[0], b.p[1] - L * t, b.p[2]], side, 0.03 * L * Math.sin(t * 4 + i)),
      own = 0.15 + 0.35 * h1(i * 7.7),
      segs = [1, 2, 4][detail];
    for (let k = 0; k < segs; k++) {
      const [t0, t1] = [k / segs, (k + 1) / segs],
        v = (t: number, e: number) => fol.v(along(pt(t), side, (e * w) / 2), ramp(vine, own + 0.1 * t), norm(add(azel(a + 1.57, 0), mul(side, e * 0.6))), wind(t), 0.7);
      if (k === segs - 1) fol.tri(v(t0, -1), v(t1, 0), v(t0, 1));
      else fol.quad(v(t0, -1), v(t1, -1), v(t1, 1), v(t0, 1));
    }
    const leaves = [0, 5, 15][detail];
    for (let k = 0; k < leaves; k++) {
      const t = 0.12 + 0.86 * ((k + h1(i + k * 3)) / leaves),
        q = azel(a + k * 2.4, -0.5),
        c = pt(t),
        len = h * [0.034, 0.02, 0.0135][detail] * (0.7 + 0.6 * h1(k * 3 + i));
      dab(fol, c, along(c, q, len), across(q, a + k), len * 0.75, norm(add(q, mul(UP, 1.2))), ramp(vine, own + 0.15), ramp(vine, own + 0.5 + 0.2 * h1(k)), wind(t), wind(t) + 0.1, 0.8);
    }
  }
  if (detail === 2) {
    const turn = 1.6 + R(),
      l: Limb = { p: [], r: [], w: [] };
    for (let i = 0; i <= 22; i++) {
      const s = lerp(0.02, 0.93, i / 22),
        b = at(stem, s);
      l.p.push(along(b.p, azel(way + 0.5 + s * turn * TAU, 0), b.r * 1.04 + 0.002 * h)), l.r.push(0.0038 * h), l.w.push(0);
    }
    tube(bark, l, 5, (i, k) => ramp(vine, 0.2 + 0.3 * h1(i + k * 3)), { open: 0.9 });
  }
  return [bark.done(), fol.done()];
}

// ------------------------------------------------------------ under the giants

/** Great paddle leaves on long stalks from the ground: heliconia and its kin. */
function heliconia(g: Grow, habit: number): Style {
  const { h } = g,
    n = [13, 9, 17, 12, 8, 15][habit],
    wide = [0.09, 0.06, 0.16, 0.1, 0.05, 0.13][habit] * h,
    to = g.r(0, TAU);
  for (let i = 0; i < n; i++) {
    const u = Math.sqrt((i + 0.3) / n),
      a = to + i * 2.39996 + g.r(-0.3, 0.3),
      q = azel(a, 0),
      foot = mul(q, wide * u),
      L = h * lerp(1.04, 0.72, u ** 1.4) * g.r(0.86, 1.06),
      old = habit !== 1 && i === n - 1;
    g.frond("paddle", foot, azel(a, lerp(84, old ? 58 : 56, u) * DEG), L * (old ? 0.8 : 1), { half: L * [0.14, 0.16, 0.13, 0.18, 0.16, 0.14][habit] * g.j(0.12), bow: (old ? 1 : lerp(0.12, 0.42, u)) * g.j(0.2), fold: lerp(0.35, 0.75, u) * g.j(0.3), stalk: lerp(0.42, 0.34, u), shade: lerp(0.6, -0.5, u) + g.r(-0.35, 0.35), dead: old });
  }
  g.trunk([[0, 0, 0], [0, h * 0.03, 0], [0, h * 0.06, 0]], h * 0.024, h * 0.014, { flare: 0.4, n: 3 });
  return {
    leaf: ["#1f3a1d", "#3f632b", "#6b883b", "#a3ad5e"],
    dead: ["#4a3a22", "#7a6438", "#9c8652", "#b49f6c"],
    bark: barky(["#4c5a30", "#6a7a40", "#8a9455"]),
    dab: 0.2,
    wide: 0.4,
  };
}
/** Its flowers: a stalk of bracts like a string of claws, red and gold, hanging or held up. */
function bracts(p: Plan, detail: number, seed: number): MeshData[] {
  const m = new Mesh("foliage"),
    { h } = p;
  if (!detail) {
    // from far off no flowers, but the stalks its leaves stand on
    for (const f of p.fronds) {
      const side = across(f.d, 0),
        e = along(f.b, f.d, f.L * (f.stalk + 0.1));
      m.tri(m.v(along(f.b, side, -0.022 * h), hex("#33502a"), azel(f.id, 0.6), 0, 0.5), m.v(along(f.b, side, 0.022 * h), hex("#33502a"), azel(f.id, 0.6), 0, 0.5), m.v(e, hex("#5d7a38"), azel(f.id, 0.6), 0.2, 0.7));
    }
    return [m.done()];
  }
  const habit = habitOf(seed),
    R = rng(seed * 331 + 3),
    n = [4, 3, 5, 2, 3, 4][habit],
    hang = habit % 2 === 0,
    cs = colours(...(habit % 3 === 2 ? ["#7a5230", "#a07a42", "#b0985a"] : ["#6e3a34", "#8c5044", "#a88058"]));
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + R() * 6,
      q = azel(a, 0),
      b: V3 = along([0, 0.05 * h, 0], q, 0.05 * h),
      top = along([0, h * r_(R, 0.5, 0.68), 0], q, h * r_(R, 0.12, 0.2)),
      L = h * r_(R, 0.2, 0.3),
      end = hang ? along(top, q, L * 0.35, UP, -L) : along(top, q, L * 0.35, UP, L * 0.9),
      ps = [b, along(mix(b, top, 0.6), q, -0.02 * h), top, end],
      side = across(q, a);
    dab(m, b, top, side, 0.014 * h, q, hex("#3f5a2c"), hex("#6b8040"), 0, 0.3, 0.6);
    const k = detail === 2 ? 9 : 4;
    for (let j = 0; j < k; j++) {
      const t = (j + 0.4) / k,
        c = curve(ps, lerp(0.66, 1, t)),
        // to one side and the other by turns
        d = norm(along(mul(side, j % 2 ? 1 : -1), q, 0.35, UP, hang ? 0.15 : 0.7)),
        len = L * lerp(0.42, 0.2, t) * (detail === 2 ? 1 : 1.5);
      dab(m, along(c, UP, -len * 0.12), along(c, d, len), norm(cross(d, q)), len * 0.5, norm(add(q, mul(UP, 0.5))), cs[0], cs[1 + (j % 2)], 0.35, 0.5, 0.9);
    }
  }
  return [m.done()];
}

// ------------------------------------------------------------

type Extra = (p: Plan, detail: number, seed: number) => MeshData[];
/** How each grows, how tall (m), its most triangles, and what is added to its crown. */
const KINDS: Record<string, { grow: Grower; h: [number, number]; budget: number[]; own?: number[]; more?: Extra }> = {
  bamboo: { grow: bamboo, h: [6, 12], budget: [420, 2100, 12000], more: blades },
  mangrove: { grow: mangrove, h: [4, 9], budget: [390, 2200, 14500], more: stilts },
  kapok: { grow: kapok, h: [25, 40], budget: [260, 1800, 15500], more: giant },
  heliconia: { grow: heliconia, h: [1.6, 3.6], budget: [120, 480, 2600], own: [100, 420, 2400], more: bracts },
};
export const wetBudget = (name: string): number[] => KINDS[name]?.budget;
/** For the check that no mass of leaves floats. */
export const WET_GROWN: Record<string, [Grower, [number, number]]> = Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, [v.grow, v.h]]));

export const WET: Record<string, Model> = Object.fromEntries(
  Object.entries(KINDS).map(([name, K]): [string, Model] => {
    const kept = new Map<string, Plan>();
    return [
      name,
      (seed, P) => {
        const key = `${Math.floor(seed)}|${P.h ?? ""}`,
          detail = detailOf(P);
        let p = kept.get(key);
        if (!p) {
          p = { ...plan(K.grow, K.h, seed, P.h === undefined ? undefined : Number(P.h)), budget: K.own };
          if (kept.size > 11) kept.delete(kept.keys().next().value!);
          kept.set(key, p);
        }
        return [...draw(p, detail), ...(K.more?.(p, detail, Math.floor(seed)) ?? [])].filter((m) => m.indices!.length);
      },
    ];
  }),
);

