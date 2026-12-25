// The painted trees that are neither broad crowns nor spires: umbrellas, columns, palms and other tufts on a stem,
// giants, and dead wood. Six habits to a kind, as in painted-kinds.ts.
import { UP, add, along, at, cross, hex, lerp, mix, mul, norm, smooth, sub, tone, type Limb, type V3 } from "./mesh";
import { DEG, TAU, azel, ball, type Grow, type Grower, type Style } from "./painted";
import { antler, barky, broad, column, toward } from "./painted-forms";

function stonePine(g: Grow, habit: number): Style {
  const { h } = g,
    H = [
      { spread: 0.44, fork: 0.6, stems: 1, side: 0.05, lean: 0.03, dome: 0.16, n: 6 }, // the umbrella
      { spread: 0.42, fork: 0.62, stems: 1, side: 0.4, lean: 0.2, dome: 0.14, n: 5 }, // leaning from the sea
      { spread: 0.36, fork: 0.42, stems: 1, side: 0.05, lean: 0.02, dome: 0.3, n: 6 }, // young: still a ball
      { spread: 0.5, fork: 0.34, stems: 2, side: 0.1, lean: 0.03, dome: 0.15, n: 6 }, // two boles, one roof
      { spread: 0.52, fork: 0.54, stems: 1, side: 0.2, lean: 0.06, dome: 0.1, n: 7, old: 1 }, // old and wide, its roof in pieces
      { spread: 0.3, fork: 0.72, stems: 1, side: 0.1, lean: 0.05, dome: 0.13, n: 5 }, // tall, from among others
    ][habit] as { spread: number; fork: number; stems: number; side: number; lean: number; dome: number; n: number; old?: number },
    S = H.spread * h,
    to = g.r(0, TAU),
    r0 = h * 0.027,
    shift = mul(azel(to, 0), H.lean * h * 1.3),
    boles: Limb[] = [],
    arms: Limb[] = [];
  for (let i = 0; i < H.stems; i++) {
    const d = azel(to + 0.6 + (i / H.stems) * TAU, 0),
      e = add(mul(shift, 0.75), add(mul(d, H.stems > 1 ? S * 0.3 : 0), [0, h * (H.stems > 1 ? 0.6 : H.fork), 0]));
    boles.push(g.trunk([H.stems > 1 ? mul(d, r0) : [0, 0, 0], add(mul(e, 0.5), [g.r(-0.025, 0.025) * h, 0, g.r(-0.025, 0.025) * h]), e], r0 * (H.stems > 1 ? 0.8 : 1), r0 * 0.66, { flare: 0.35 }));
  }
  // ribs of the umbrella, up and out from the head of the bole
  for (let i = 0; i < H.n; i++) {
    const az = to + ((i + g.r(-0.2, 0.2)) / H.n) * TAU,
      e = add(shift, add(mul(azel(az, 0), S * g.r(0.5, 0.68)), [0, h * (0.93 - H.dome * 0.75), 0]));
    arms.push(g.limb(boles[i % boles.length], i < boles.length ? 0.99 : g.r(0.86, 0.97), e, { r: r0 * 0.46, end: r0 * 0.12, along: 0.8, up: 0.1, crook: 0.04 }));
  }
  const puffs: [number, number][] = [[to, 0]];
  for (let i = 0; i < 6; i++) puffs.push([to + ((i + g.r(-0.2, 0.2)) / 6) * TAU, g.r(0.42, 0.55)]);
  for (let i = 0; i < 11; i++) if (!H.old || g.R() > 0.25) puffs.push([to + 0.2 + ((i + g.r(-0.25, 0.25)) / 11) * TAU, g.r(0.82, 0.98)]);
  for (const [az, rr] of puffs) {
    const out = azel(az, 0),
      R = S * lerp(0.36, 0.27, rr) * g.j(0.16) * (H.spread < 0.4 ? 1.22 : 1),
      c = add(shift, add(mul(out, S * rr * 0.86 * toward(az, to, H.side * 0.4)), [0, h * (0.93 - H.dome * 1.1 * rr ** 2.2) + g.r(-0.012, 0.012) * h, 0]));
    g.hold(g.mass(c, R, { up: norm(add(UP, mul(out, 0.5 * rr * (0.4 + 2 * H.dome)))), out, long: 1.1, high: H.spread < 0.4 ? 0.7 : 0.52, under: 0.2, hang: 0.06, shade: g.r(-0.5, 0.7), rough: 0.2 }), { r: r0 * 0.14, from: arms, up: 0.2 });
  }
  if (H.dome > 0.2)
    for (let i = 0; i < 10; i++) {
      // the lower half of a young one's ball
      const out = azel(to + (i / 10) * TAU, 0);
      g.hold(g.mass(add(mul(out, S * (i % 2 ? 0.5 : 0.7)), [0, h * (i % 2 ? 0.76 : 0.6), 0]), S * 0.32, { up: norm(add(UP, mul(out, 0.7))), out, high: 0.5, under: 0.3, hang: 0.1, shade: g.r(-0.9, -0.1) }), { r: r0 * 0.14, from: boles });
    }
  if (H.old) antler(g, boles[0], 0.8, add(mul(azel(to + 2, 0), S * 0.5), [0, h * 0.62, 0]), r0 * 0.24);
  return {
    leaf: ["#16241a", "#304a2c", "#526b3a", "#7f8d50"],
    bark: barky(["#5a3f31", "#87604a", "#a07a5e"]),
    deep: 0.87,
    dab: 0.5,
    wide: 0.42,
    body: 0.78,
    lift: 0.55,
    droop: -0.15,
    stray: 0.4,
    twist: 1.1,
    rim: 0.55,
    relief: 0.16,
    arms: 4,
    layered: 2.2,
    puff: [0.2, 0.02],
    lumps: 8,
    hem: 0.16,
    whole: 0.4,
  };
}

function cypress(g: Grow, habit: number): Style {
  column(
    g,
    [
      { spread: 0.07, first: 0.04, lean: 0.01, fat: 0.35, gaps: 0 }, // a candle
      { spread: 0.11, first: 0.05, lean: 0.015, fat: 0.4, gaps: 0.02 }, // stout and full
      { spread: 0.085, first: 0.03, lean: 0.015, fat: 0.36, gaps: 0.03, twin: 1 }, // two points
      { spread: 0.12, first: 0.18, lean: 0.03, fat: 0.6, gaps: 0.16, dead: 1 }, // very old: bare below, gaps, a dead tip
      { spread: 0.085, first: 0.06, lean: 0.07, fat: 0.45, gaps: 0.03 }, // leaning
      { spread: 0.095, first: 0.1, lean: 0.01, fat: 0.55, gaps: 0.02 }, // a spindle, widest above its middle
    ][habit],
    { girth: 0.02, n: 32, foot: 0.7, size: 1.12, long: 2.3, high: 0.5 },
  );
  return {
    leaf: ["#111d14", "#243a25", "#3e5532", "#64744a"],
    bark: barky(["#4c4136", "#6b5d4e", "#807262"]),
    full: 1.06,
    deep: 0.9,
    dab: 0.62,
    wide: 0.3,
    body: 0.86,
    rim: 0.55,
    lift: 0.3,
    droop: -0.9,
    stray: 0.2,
    twist: 1,
    form: 0.24,
    hem: 0.12,
    puff: [0.16, 0.3],
    bodies: 0.62,
    lumps: 8,
    whole: 0.35,
  };
}

function juniper(g: Grow, habit: number): Style {
  if (habit === 0 || habit === 4)
    // a cone, close to the ground; an egg
    column(
      g,
      habit ? { spread: 0.24, first: 0.02, lean: 0.03, fat: 0.45, gaps: 0.04 } : { spread: 0.16, first: 0.02, lean: 0.03, fat: 0.25, gaps: 0.05 },
      { girth: 0.028, n: 26, foot: 0.72, size: 1.1, long: 1.7, high: 0.6 },
    );
  else
    broad(
      g,
      [
        { spread: 0, first: 0, fork: 1, lean: 0, side: 0, n: 0, girth: 0 },
        { spread: 0.44, first: 0.14, fork: 0.5, lean: 0.28, side: 0.7, n: 7, girth: 0.06, dead: 2 }, // combed over by the wind, half of it bare wood
        { spread: 0.62, first: 0.02, fork: 0.3, lean: 0.05, side: 0.3, n: 9, girth: 0.05 }, // low and sprawling
        { spread: 0.4, first: 0.1, fork: 0.2, lean: 0.06, side: 0.2, n: 8, girth: 0.075, twin: 1, dead: 1 }, // old, two twisted stems
        { spread: 0, first: 0, fork: 1, lean: 0, side: 0, n: 0, girth: 0 },
        { spread: 0.34, first: 0.06, fork: 0.6, lean: 0.12, side: 0.3, n: 9, girth: 0.05 }, // a leaning bush of a tree
      ][habit],
      { high: 0.72, under: 0.4, hang: 0.12, rough: 0.28, tilt: 0.3, long: 1.05, size: 0.95, crook: 0.13, flare: 0.45 },
    );
  return {
    leaf: ["#18261f", "#32483a", "#546a52", "#83906c"],
    accent: "#7f8a86",
    bark: barky(["#5a463a", "#7d6656", "#a08c7a"]),
    deep: 0.76,
    dab: 0.26,
    wide: 0.42,
    body: 0.78,
    rim: 0.55,
    lift: 0.6,
    droop: -0.5,
    stray: 0.4,
    twist: 1.1,
    relief: 0.3,
    bodies: 0.6,
    hem: 0.24,
    arms: habit % 4 ? 3 : 0,
    puff: habit % 4 ? [0.12, 0.08] : [0.24, 0.42],
    lumps: 8,
  };
}

function olive(g: Grow, habit: number): Style {
  broad(
    g,
    [
      { spread: 0.5, first: 0.26, fork: 0.34, lean: 0.05, side: 0.1, n: 9, girth: 0.07 }, // a grove tree, pruned open
      { spread: 0.5, first: 0.22, fork: 0.22, lean: 0.05, side: 0.15, n: 10, girth: 0.09, twin: 1 }, // old: its bole split in two
      { spread: 0.46, first: 0.28, fork: 0.42, lean: 0.24, side: 0.45, n: 8, girth: 0.065 }, // leaning
      { spread: 0.56, first: 0.24, fork: 0.28, lean: 0.03, side: 0.2, n: 7, girth: 0.105 }, // ancient: a great twisted butt under a small crown
      { spread: 0.38, first: 0.3, fork: 0.5, lean: 0.04, side: 0.1, n: 8, girth: 0.05 }, // young and upright
      { spread: 0.52, first: 0.2, fork: 0.3, lean: 0.12, side: 0.5, n: 8, girth: 0.08, dead: 1 }, // one side gone
    ][habit],
    { high: 0.66, under: 0.3, hang: 0.24, rough: 0.34, tilt: 0.4, long: 1, size: 0.82, crook: 0.11, flare: 0.4 },
  );
  return {
    leaf: ["#2b3626", "#515f42", "#7c8766", "#abb092"],
    accent: "#a3aa94",
    bark: barky(["#4c453a", "#6d6453", "#8b816c"]),
    full: 1.05,
    deep: 1.15,
    dab: 0.32,
    wide: 0.4,
    body: 0.62,
    rim: 0.62,
    lift: 0.35,
    droop: 0.2,
    stray: 0.6,
    twist: 1.3,
    relief: 0.42,
    bodies: 0.56,
    hem: 0.36,
    lumps: 9,
    layered: 1.2,
    arms: 4,
  };
}

/** Rings up a stem, where old leaves were. */
const ringed =
  (cs: string[], every: number) =>
  (p: V3, u: number, k: number, n: number): V3 =>
    tone(barky(cs)(p, u, k, n), Math.sin((p[1] / every) * TAU + k * 0.4) > 0.55 ? 0.8 : 1.03);

function palm(g: Grow, habit: number): Style {
  const { h } = g,
    H = [
      { lean: 0.05, bend: 0.03, stems: 1, n: 21, L: 0.27, low: -52, girth: 0.0135 }, // upright, a full crown
      { lean: 0.34, bend: 0.16, stems: 1, n: 18, L: 0.28, low: -45, girth: 0.0125 }, // leaning out, its head turned up
      { lean: 0.03, bend: 0.01, stems: 1, n: 26, L: 0.34, low: -58, girth: 0.024 }, // a date palm: stout, crowded
      { lean: 0.12, bend: -0.05, stems: 1, n: 15, L: 0.21, low: -40, girth: 0.0105 }, // very tall and thin, a small head
      { lean: 0.16, bend: 0.06, stems: 2, n: 14, L: 0.25, low: -48, girth: 0.012 }, // two from one foot, apart
      { lean: 0.2, bend: 0.1, stems: 1, n: 17, L: 0.28, low: -50, girth: 0.0135, wind: 1 }, // its fronds all blown one way
    ][habit] as { lean: number; bend: number; stems: number; n: number; L: number; low: number; girth: number; wind?: number },
    to = g.r(0, TAU);
  for (let st = 0; st < H.stems; st++) {
    const hh = h * (st ? 0.74 : 1),
      d = azel(to + st * 2.6, 0),
      len = H.L * h * (st ? 0.9 : 1),
      top: V3 = add(mul(d, H.lean * hh), [0, hh - len * 0.42, 0]),
      foot = mul(d, st || H.stems > 1 ? h * 0.012 : 0),
      l = g.trunk([foot, add(mix(foot, top, 0.36), mul(d, H.bend * hh)), add(mix(foot, top, 0.7), mul(d, H.bend * hh * 0.7)), top], h * H.girth, h * H.girth * 0.66, { flare: 0.7, taper: 0.5, n: 13 }),
      head = at(l, 1).p;
    for (let i = 0; i < H.n; i++) {
      // round the bud by the golden angle: the newest stand up, the oldest hang
      const u = (i + 0.5) / H.n,
        el = lerp(78, H.low, u ** 0.85) * DEG + g.r(-0.09, 0.09),
        az = to + i * 2.39996 + g.r(-0.15, 0.15);
      let dir = azel(az, el);
      if (H.wind) dir = norm(add(dir, mul(d, 0.75)));
      g.frond("feather", add(head, mul(dir, h * H.girth * 0.5)), dir, len * lerp(0.8, 1, Math.sin(u * Math.PI)) * g.j(0.08), { half: len * 0.17, bow: lerp(0.35, 0.62, 1 - Math.abs(u - 0.4)) * g.j(0.2), fold: lerp(0.35, 1, u) * g.j(0.2), stalk: 0.1, shade: lerp(0.8, -0.7, u) + g.r(-0.3, 0.3), dead: u > 0.93 });
    }
    // what the crown sits in: sheaths, and fruit in their shade
    g.mass(add(head, [0, h * 0.003, 0]), h * H.girth * 1.7, { high: 1.1, under: 1.3, hang: 0, shade: -1, dabs: 0.4, wind: 0.2, rough: 0.15 });
  }
  return {
    leaf: ["#1f3318", "#3f5d28", "#678038", "#9ba45a"],
    dead: ["#40352a", "#65553a", "#86744e", "#a08f6a"],
    bark: ringed(["#5f5444", "#80735e", "#9a8c74"], 0.42),
    dab: 0.4,
    wide: 0.3,
    lumps: 0,
    bodies: 0.02,
  };
}

function fanPalm(g: Grow, habit: number): Style {
  const { h } = g,
    H = [
      { lean: 0.03, stems: 1, n: 30, L: 0.2, skirt: 0.1, girth: 0.026 }, // a round head on a stout post
      { lean: 0.02, stems: 1, n: 28, L: 0.19, skirt: 0.5, girth: 0.024 }, // never trimmed: its dead leaves hang down half of it
      { lean: 0.12, stems: 1, n: 24, L: 0.15, skirt: 0.06, girth: 0.016 }, // tall and slim, with a curve in it
      { lean: 0.2, stems: 3, n: 15, L: 0.2, skirt: 0.05, girth: 0.018 }, // a clump of three
      { lean: 0.3, stems: 1, n: 26, L: 0.2, skirt: 0.12, girth: 0.024 }, // leaning
      { lean: 0.02, stems: 1, n: 32, L: 0.27, skirt: 0.22, girth: 0.036 }, // short and thick, its head too big for it
    ][habit],
    to = g.r(0, TAU);
  for (let st = 0; st < H.stems; st++) {
    const hh = h * [1, 0.72, 0.52][st],
      d = azel(to + st * 2.2, 0),
      len = H.L * h * (st ? 0.9 : 1),
      foot = mul(d, H.stems > 1 ? h * 0.02 : 0),
      top: V3 = add(mul(d, H.lean * hh), [0, hh - len * 0.8, 0]),
      l = g.trunk([foot, add(mix(foot, top, 0.4), mul(d, H.lean * hh * 0.22)), top], h * H.girth, h * H.girth * 0.74, { flare: 0.4, taper: 0.7 }),
      head = at(l, 1).p;
    for (let i = 0; i < H.n; i++) {
      const u = (i + 0.5) / H.n,
        dir = azel(to + i * 2.39996 + g.r(-0.12, 0.12), lerp(84, -38, u ** 0.9) * DEG + g.r(-0.08, 0.08));
      g.frond("fan", add(head, mul(dir, h * H.girth * 0.5)), dir, len * g.j(0.1), { half: 0, bow: lerp(0.12, 0.4, u), fold: lerp(0.9, 0.5, u), stalk: 0.42, shade: lerp(0.8, -0.8, u) + g.r(-0.35, 0.35) });
    }
    // the skirt: dead leaves folded down against the stem
    const m = Math.round(H.skirt * 34);
    for (let i = 0; i < m; i++) {
      const u = (i + 0.5) / m,
        p = at(l, 1 - H.skirt * u).p,
        out = azel(i * 2.39996 + to, -62 * DEG);
      g.frond("fan", p, out, len * lerp(0.86, 0.6, u) * g.j(0.12), { half: 0, bow: 0.32, fold: 1.1, stalk: 0.24, shade: lerp(0.3, -0.7, u) + g.r(-0.4, 0.4), dead: true });
    }
    // (and what shuts out the sky behind its leaves)
    g.mass(head, len * 0.36, { high: 1.1, under: 0.9, hang: 0, shade: -1.1, dabs: 0.4, wind: 0.2, rough: 0.15 });
  }
  return {
    leaf: ["#1f3320", "#40602f", "#688240", "#9ca866"],
    dead: ["#40352a", "#63543d", "#82724f", "#9c8c69"],
    bark: ringed(["#5b4d3d", "#7a6a55", "#92816a"], 0.36),
    dab: 0.4,
    wide: 0.3,
    lumps: 0,
    bodies: 0.02,
  };
}

function treeFern(g: Grow, habit: number): Style {
  const { h } = g,
    H = [
      { lean: 0.05, stems: 1, n: 17, L: 0.42, rise: 62, girth: 0.022, old: 2 }, // a parasol
      { lean: 0.3, stems: 1, n: 15, L: 0.4, rise: 60, girth: 0.022, old: 1 }, // leaning out, its head level
      { lean: 0.04, stems: 1, n: 16, L: 0.62, rise: 70, girth: 0.04, old: 0 }, // short: nearly all crown
      { lean: 0.14, stems: 2, n: 12, L: 0.4, rise: 60, girth: 0.022, old: 1 }, // two together
      { lean: 0.08, stems: 1, n: 14, L: 0.33, rise: 52, girth: 0.017, old: 2 }, // tall and thin, a flat head
      { lean: 0.1, stems: 1, n: 16, L: 0.45, rise: 72, girth: 0.028, old: 7 }, // a vase, brown fronds hung about its neck
    ][habit],
    to = g.r(0, TAU);
  for (let st = 0; st < H.stems; st++) {
    const hh = h * (st ? 0.68 : 1),
      d = azel(to + st * 2.8, 0),
      len = H.L * h * (st ? 0.9 : 1),
      foot = mul(d, H.stems > 1 ? h * 0.03 : 0),
      top: V3 = add(mul(d, H.lean * hh), [0, hh - len * 0.36, 0]),
      l = g.trunk([foot, add(mix(foot, top, 0.45), mul(d, H.lean * hh * 0.25)), top], h * H.girth, h * H.girth * 0.8, { flare: 0.8, taper: 0.7 }),
      head = at(l, 1).p;
    for (let i = 0; i < H.n + H.old; i++) {
      const old = i >= H.n,
        u = old ? 1 : (i + 0.5) / H.n,
        dir = azel(to + i * 2.39996 + g.r(-0.12, 0.12), (old ? -76 : lerp(H.rise, 14, u)) * DEG + g.r(-0.07, 0.07));
      g.frond("feather", add(head, mul(dir, h * H.girth * 0.5)), dir, len * (old ? 0.55 : 1) * g.j(0.08), { half: len * 0.17, bow: (old ? 0.3 : lerp(0.75, 0.55, u)) * g.j(0.12), fold: old ? 1 : 0.25 * g.j(0.3), stalk: 0.09, shade: old ? -0.9 : lerp(0.7, -0.5, u) + g.r(-0.35, 0.35), dead: old });
    }
    g.mass(add(head, [0, h * 0.006, 0]), h * H.girth * 1.25, { high: 1, under: 1.4, hang: 0, shade: -1.2, dabs: 0.5, wind: 0.2, rough: 0.2 });
  }
  return {
    leaf: ["#1a3316", "#376026", "#5d8436", "#94aa55"],
    dead: ["#3d2a1a", "#664a2c", "#87683f", "#9f8052"],
    bark: barky(["#2c221a", "#473729", "#5d4a38"]),
    relief: 0.3,
    dab: 0.2,
    wide: 0.3,
    lumps: 0,
    bodies: 0.02,
  };
}

function banana(g: Grow, habit: number): Style {
  const { h } = g,
    clumps: number[][] = [
      [1, 0.7, 0.45], // a clump: mother, daughter, sucker
      [1], // one alone
      [1, 0.92], // two of a height
      [1, 0.8, 0.62, 0.4], // a thicket
      [1, 0.34], // leaning with the weight of its fruit
      [1, 0.75, 0.6], // torn to ribbons by the wind
    ],
    to = g.r(0, TAU);
  clumps[habit].forEach((k, st) => {
    const hh = h * k,
      d = azel(to + st * 2.3, 0),
      len = hh * 0.52,
      foot = mul(d, st ? h * 0.13 : 0),
      lean = habit === 4 && !st ? 0.26 : 0.08,
      top: V3 = add(add(foot, mul(d, lean * hh)), [0, hh * 0.6, 0]),
      l = g.trunk([foot, add(mix(foot, top, 0.5), mul(d, -0.012 * hh)), top], hh * 0.034, hh * 0.018, { flare: 0.35, n: 7 }),
      head = at(l, 1).p,
      n = Math.round(lerp(6, 10, k)) - (clumps[habit].length > 3 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.4) / n,
        old = i === n - 1 && k > 0.6 && habit !== 1 && habit !== 2;
      g.frond("paddle", head, azel(to + st + i * 2.39996 + g.r(-0.2, 0.2), (old ? -72 : lerp(80, 24, u)) * DEG), len * (old ? 0.7 : lerp(0.85, 1.05, u)) * g.j(0.1), { half: len * (habit === 5 ? 0.17 : 0.2) * g.j(0.12), bow: (old ? 0.3 : lerp(0.3, 0.75, u)) * g.j(0.15), fold: old ? 1.15 : lerp(0.45, 0.7, u) * g.j(0.3), stalk: 0.14, shade: old ? -0.9 : lerp(0.7, -0.4, u) + g.r(-0.3, 0.3), dead: old });
    }
  });
  return {
    leaf: ["#24401a", "#4a7028", "#769338", "#a9b45c"],
    dead: ["#4a3820", "#7a6036", "#9d8450", "#b39c68"],
    bark: (p, u, k, n) => mix(barky(["#5b5a32", "#7b7a42", "#8f8a55"])(p, u, k, n), hex("#5a4428"), 0.7 * n * n),
    dab: 0.3,
    wide: 0.4,
  };
}

function baobab(g: Grow, habit: number): Style {
  const { h } = g,
    H = [
      { girth: 0.115, r1: 0.62, fork: 0.56, spread: 0.46, n: 8, bush: 1, side: 0.05, lean: 0.01 }, // the great barrel
      { girth: 0.125, r1: 0.4, fork: 0.62, spread: 0.34, n: 7, bush: 1, side: 0.05, lean: 0.02 }, // a bottle: drawn in at the neck
      { girth: 0.085, r1: 0.6, fork: 0.5, spread: 0.46, n: 9, bush: 1, side: 0.1, lean: 0.02, twin: 1 }, // two boles grown together
      { girth: 0.11, r1: 0.6, fork: 0.54, spread: 0.44, n: 9, bush: 0.3, side: 0.1, lean: 0.03 }, // the dry season: nearly bare
      { girth: 0.17, r1: 0.6, fork: 0.42, spread: 0.6, n: 9, bush: 1, side: 0.1, lean: 0.01 }, // squat, as wide as it is high
      { girth: 0.09, r1: 0.55, fork: 0.66, spread: 0.36, n: 6, bush: 0.9, side: 0.5, lean: 0.07 }, // tall, its limbs mostly to one side
    ][habit] as { girth: number; r1: number; fork: number; spread: number; n: number; bush: number; side: number; lean: number; twin?: number },
    S = H.spread * h,
    to = g.r(0, TAU),
    r0 = H.girth * h,
    boles: Limb[] = [];
  for (let i = 0; i < (H.twin ? 2 : 1); i++) {
    const d = azel(to + i * Math.PI, 0),
      foot = mul(d, H.twin ? r0 * 0.72 : 0),
      top: V3 = add(add(foot, mul(d, (H.lean + (H.twin ? 0.06 : 0)) * h)), [0, h * H.fork * (i ? 0.88 : 1), 0]);
    boles.push(g.trunk([foot, add(mix(foot, top, 0.5), mul(d, -0.01 * h)), top], r0, r0 * H.r1, { flare: 0.12, taper: habit === 1 ? 3.4 : 2.6, n: 10 }));
  }
  for (let i = 0; i < H.n; i++) {
    // thick, short of reach, and tapering at once, like roots in the air
    const u = (i + 0.5) / H.n,
      az = to + i * 2.4 + g.r(-0.25, 0.25),
      out = azel(az, 0),
      bole = boles[i % boles.length],
      e = add(add(at(bole, 1).p, mul(out, S * lerp(0.82, 0.3, u) * toward(az, to, H.side) * g.j(0.14))), [0, h * lerp(0.1, 0.36, u ** 0.8) * ((1 - H.fork) / 0.44) * g.j(0.12), 0]),
      l = g.limb(bole, lerp(0.84, 0.99, u), e, { r: r0 * lerp(0.4, 0.34, u), end: r0 * 0.07, along: 0.35, up: 0.55, crook: 0.09 }),
      side = cross(UP, out);
    for (let k = 0; k < 3; k++) {
      const from = [0.98, 0.74, 0.55][k],
        b = at(l, from),
        a = k === 0 ? 0 : (k === 1 ? 1 : -1) * g.r(0.6, 1.1),
        dir = norm(add(add(mul(out, Math.cos(a)), mul(side, Math.sin(a))), [0, g.r(0.3, 0.9), 0])),
        tip = add(b.p, mul(dir, S * g.r(0.14, 0.26)));
      if (k) g.limb(l, from, tip, { r: r0 * 0.12, end: r0 * 0.03, level: 2, crook: 0.14, n: 4 });
      if (g.R() < H.bush) g.hold(g.mass(tip, S * g.r(0.17, 0.26), { up: norm(add(UP, mul(dir, 0.3))), out: dir, long: 1.15, high: 0.5, under: 0.22, hang: 0.14, shade: g.r(-0.7, 0.7), rough: 0.34 }), { r: r0 * 0.06, from: [l] });
      else for (let q = 0; q < 2; q++) g.limb(l, from, add(tip, mul(ball(g.R), S * 0.16)), { r: r0 * 0.06, end: 0.03, level: 2, n: 3, crook: 0.14 });
    }
  }
  return {
    leaf: ["#24331a", "#465c28", "#6d7d37", "#999c57"],
    // grey, with a flush of copper, folded like hide
    bark: (p, u, k, n) => mix(barky(["#5f564c", "#81766a", "#9b8f80"])(p, u, k, n), hex("#8a5f4a"), 0.2 * (0.5 + 0.5 * Math.sin(k * 1.9 + p[1] * 0.5)) * (1 - 0.5 * u)),
    deep: 1.45,
    dab: 0.42,
    wide: 0.6,
    body: 0.7,
    rim: 0.62,
    lift: 0.35,
    droop: 0.1,
    stray: 0.5,
    relief: 0.13,
    arms: 6,
    sides: 5,
    lumps: 8,
    puff: [0.1, 0],
    hem: 0.44,
    bodies: 0.5,
    layered: 1.6,
  };
}

function joshuaTree(g: Grow, habit: number): Style {
  const { h } = g,
    H = [
      { fork: 0.34, deep: 3, open: 0.75, lean: 0.03, girth: 0.05 }, // a candelabrum
      { fork: 0.5, deep: 2, open: 0.6, lean: 0.12, girth: 0.045 }, // tall in the leg
      { fork: 0.2, deep: 3, open: 1, lean: 0.04, girth: 0.055 }, // low and wide, its arms bent every way
      { fork: 0.95, deep: 0, open: 0, lean: 0.08, girth: 0.05 }, // young: one shaggy post
      { fork: 0.4, deep: 2, open: 0.95, lean: 0.24, girth: 0.05 }, // leaning hard
      { fork: 0.3, deep: 4, open: 0.62, lean: 0.03, girth: 0.065 }, // very old, crowded with heads
    ][habit],
    to = g.r(0, TAU),
    r0 = H.girth * h,
    lean = azel(to, 0),
    top: V3 = add(mul(lean, H.lean * h), [0, H.fork * h * 0.94, 0]),
    trunk = g.trunk([[0, 0, 0], add(mul(top, 0.5), [g.r(-0.03, 0.03) * h, 0, g.r(-0.03, 0.03) * h]), top], r0, r0 * 0.62, { flare: 0.45, n: 8 }),
    // a head: daggers standing out all round the end of an arm
    head = (p: V3, d: V3, k: number) => g.mass(along(p, d, h * 0.02), h * 0.082 * k * g.j(0.16), { up: norm(add(d, [0, 0.25, 0])), long: 1, high: 1.15, under: 0.8, hang: 0, shade: g.r(-0.5, 0.7), rough: 0.14, wind: 0.2 }),
    grow = (from: Limb, s: number, p: V3, d: V3, L: number, r: number, left: number) => {
      const n = left === H.deep ? 3 : g.R() < 0.75 ? 2 : 1,
        turn = g.r(0, TAU);
      for (let i = 0; i < n; i++) {
        const a = turn + (i / n) * TAU,
          dir = norm(add(add(mul(d, 1), mul(azel(a, 0), H.open * g.r(0.7, 1.15))), [0, 0.28, 0])),
          e = along(p, dir, L * g.j(0.22)),
          l = g.limb(from, s, e, { r, end: r * 0.8, along: 0.3, up: 0.5, crook: 0.07, n: 4, level: 1 });
        if (left > 1 && e[1] < h * 0.92) grow(l, 0.98, e, norm(sub(at(l, 1).p, at(l, 0.8).p)), L * 0.78, r * 0.86, left - 1);
        else head(e, norm(sub(at(l, 1).p, at(l, 0.8).p)), g.r(0.85, 1.15));
      }
    };
  if (H.deep) grow(trunk, 0.98, top, norm([lean[0] * 0.2, 1, lean[2] * 0.2]), h * (1 - H.fork) * [0, 0.8, 0.5, 0.36, 0.29][H.deep], r0 * 0.6, H.deep);
  else {
    head(top, UP, 1.7);
    // old leaves hang all down a young one
    for (let i = 0; i < 4; i++) g.mass(at(trunk, 0.86 - i * 0.17).p, r0 * lerp(2.1, 1.5, i / 3), { high: 1.2, under: 1.4, hang: 0.4, shade: -0.5 - 0.3 * i, warm: 1.5, dabs: 0.8, rough: 0.15, wind: 0.1 });
    antler(g, trunk, 0.6, add(at(trunk, 0.6).p, [h * 0.12, h * 0.1, 0]), r0 * 0.3);
  }
  return {
    leaf: ["#232c1b", "#475532", "#6d7848", "#9a9d6c"],
    accent: "#6b583a",
    bark: barky(["#4b3f33", "#6b5b4a", "#857460"]),
    dab: 0.36,
    sprig: 0,
    wide: 0.2,
    body: 0.6,
    rim: 0.4,
    lift: 1.5,
    droop: 0,
    stray: 0.3,
    twist: 1.5,
    relief: 0.34,
    arms: 10,
    stout: 1,
    puff: H.deep ? [0.34, 0.22] : [0.12, -0.18],
    hem: 0.16,
    lumps: 5,
    whole: 0.25,
  };
}

function snag(g: Grow, habit: number): Style {
  const { h } = g,
    H = [
      { n: 8, top: 0.96, lean: 0.03, girth: 0.03, reach: 0.2, low: 0.35 }, // a spire of stubs
      { n: 5, top: 0.62, lean: 0.04, girth: 0.042, reach: 0.34, low: 0.3 }, // broken off, with great arms left
      { n: 3, top: 0.98, lean: 0.12, girth: 0.03, reach: 0.12, low: 0.5 }, // a leaning pole
      { n: 7, top: 0.7, lean: 0.03, girth: 0.036, reach: 0.4, low: 0.4, fork: 1 }, // it forked when it was alive
      { n: 9, top: 0.92, lean: 0.06, girth: 0.034, reach: 0.3, low: 0.28 }, // wide and tangled
      { n: 2, top: 0.95, lean: 0.02, girth: 0.055, reach: 0.12, low: 0.6 }, // a thick hollow stump of a tree
    ][habit] as { n: number; top: number; lean: number; girth: number; reach: number; low: number; fork?: number },
    to = g.r(0, TAU),
    d = azel(to, 0),
    r0 = H.girth * h,
    top: V3 = add(mul(d, H.lean * h), [0, H.top * h * 0.94, 0]),
    trunk = g.trunk([[0, 0, 0], add(mul(top, 0.35), [g.r(-0.02, 0.02) * h, 0, g.r(-0.02, 0.02) * h]), add(mul(top, 0.7), [g.r(-0.02, 0.02) * h, 0, g.r(-0.02, 0.02) * h]), top], r0, r0 * (H.top < 0.9 || habit === 5 ? 0.62 : 0.3), { flare: 0.75, taper: 0.8 });
  // torn, not sawn: splinters stand up round the break
  for (let i = 0; i < 4; i++) {
    const a = azel(to + i * 1.7, 0),
      q = at(trunk, 0.97);
    g.limb(trunk, 0.93, add(q.p, add(mul(a, q.r * 0.75), [0, h * 0.06 * (i ? g.r(0.3, 0.8) : 1), 0])), { r: q.r * 0.55, end: 0.02, along: 1, up: 0.6, crook: 0.02, n: 2, level: i < 2 ? 1 : 2 });
  }
  const limbs: Limb[] = [];
  for (let i = 0; i < H.n; i++) {
    const u = (i + 0.5) / H.n,
      s = lerp(H.low, 0.93, u),
      b = at(trunk, s),
      az = to + i * 2.4 + g.r(-0.4, 0.4),
      L = h * H.reach * lerp(1, 0.4, u) * g.r(0.6, 1.2),
      el = H.fork && i < 2 ? 1 : g.r(0.05, 0.6),
      l = g.limb(trunk, s, along(b.p, azel(az, el), H.fork && i < 2 ? h * 0.42 : L), { r: r0 * (H.fork && i < 2 ? 0.6 : lerp(0.34, 0.2, u)), end: H.fork && i < 2 ? r0 * 0.12 : r0 * 0.06, along: 0.2, up: 0.5, crook: 0.12, level: 1 });
    limbs.push(l);
    for (let k = 0; k < 2; k++) {
      const q = at(l, 0.5 + 0.3 * k);
      if (g.R() < 0.8) g.limb(l, 0.5 + 0.3 * k, along(q.p, norm(add(q.t, mul(ball(g.R), 1.1))), L * g.r(0.25, 0.5)), { r: r0 * 0.11, end: 0.015, level: 2, n: 3, crook: 0.12 });
    }
  }
  // what lives on it: moss on its foot and along the tops of its limbs
  for (let i = 0; i < 3; i++) {
    const a = azel(to + 2 + i * 0.9, 0);
    g.mass(add(mul(a, r0 * 1.25), [0, h * g.r(0.012, 0.06), 0]), r0 * g.r(0.7, 1), { up: norm(add(a, [0, 0.8, 0])), high: 0.4, under: 0.5, hang: 0.3, shade: g.r(-0.6, 0.4), wind: 0, rough: 0.35 });
  }
  for (const l of limbs.slice(0, 3)) g.mass(at(l, 0.35).p, r0 * 0.5, { out: at(l, 0.35).t, long: 1.7, high: 0.6, under: 0.3, hang: 0.9, shade: g.r(-0.4, 0.4), wind: 0.1, rough: 0.35 });
  return {
    leaf: ["#222a18", "#414b28", "#626a37", "#878a55"],
    // silver where the bark has gone, dark where it clings
    bark: (p, u, k, n) => mix(barky(["#6d675d", "#8c857a", "#a59d90"])(p, u, k, n), hex("#463b30"), smooth(0.45, 0.75, 0.5 + 0.5 * Math.sin(k * 1.3 + p[1] * 0.8) - 0.4 * u)),
    dab: 0.2,
    sprig: 0,
    wide: 0.6,
    body: 0.85,
    relief: 0.3,
    arms: 9,
    stout: 1,
    lumps: 0,
    sides: 5,
    bodies: 0.1,
  };
}

/** A pine that grows out of the edge of a drop, +x out over the air: its trunk goes out before it goes up, roots hold on down the rock, and its needles lie in flat pads one over another with sky between them,
 * most of them on the side away from the wind. Its height is from the turf; it reaches out about as far. */
function cliffPine(g: Grow, habit: number): Style {
  const { h } = g,
    H = [
      // out, up, and back over itself
      { stems: [[[0, 0], [0.2, 0.09], [0.44, 0.27], [0.53, 0.52], [0.45, 0.74], [0.52, 0.9]]], pads: [[0.9, 0.5, 0.12, 0.27], [0.16, 0.6, -0.1, 0.2], [0.78, 0.72, -0.22, 0.23], [0.32, 0.83, 0.16, 0.2], [0.56, 0.95, 0, 0.24], [0.62, 0.36, 0.3, 0.17]] },
      // low, far out over the air
      { stems: [[[0, 0], [0.26, 0.07], [0.62, 0.15], [0.95, 0.33], [1.16, 0.52]]], pads: [[1.34, 0.56, 0.05, 0.3], [1.02, 0.62, -0.24, 0.25], [0.74, 0.46, 0.26, 0.24], [1.22, 0.4, 0.34, 0.2], [0.46, 0.38, -0.2, 0.19], [1.5, 0.42, -0.2, 0.18]] },
      // two trunks from one root, one out and one up
      { stems: [[[0, 0], [0.26, 0.11], [0.58, 0.3], [0.74, 0.55]], [[0, 0], [0.03, 0.3], [-0.05, 0.6], [0.06, 0.9]]], pads: [[0.9, 0.6, 0.1, 0.26], [0.62, 0.5, -0.24, 0.2], [1.08, 0.45, -0.1, 0.19], [0.14, 0.95, 0.02, 0.25], [0.3, 0.76, 0.18, 0.2], [-0.2, 0.7, -0.08, 0.17]] },
      // old: its top is bare, what lives is lower
      { stems: [[[0, 0], [0.18, 0.12], [0.37, 0.38], [0.33, 0.68], [0.41, 0.84]]], pads: [[0.8, 0.44, -0.08, 0.27], [0.62, 0.62, 0.24, 0.23], [0.12, 0.6, -0.16, 0.18], [0.72, 0.8, -0.1, 0.22], [1.02, 0.34, 0.16, 0.18]] },
      // upright, all of it blown to one side
      { stems: [[[0, 0], [0.05, 0.22], [0.13, 0.52], [0.1, 0.78], [0.16, 0.95]]], pads: [[0.5, 0.42, 0.08, 0.25], [0.46, 0.6, -0.16, 0.22], [0.42, 0.77, 0.1, 0.2], [0.28, 0.97, 0, 0.2], [0.72, 0.54, -0.02, 0.18], [0.24, 0.32, 0.22, 0.15]] },
      // an arch, its end hanging
      { stems: [[[0, 0], [0.16, 0.26], [0.46, 0.52], [0.84, 0.54], [1.1, 0.34]]], pads: [[1.24, 0.34, 0.04, 0.25], [0.98, 0.64, -0.16, 0.24], [0.62, 0.74, 0.14, 0.25], [0.3, 0.58, -0.18, 0.18], [0.86, 0.4, 0.3, 0.18]] },
    ][habit] as { stems: number[][][]; pads: number[][] },
    flip = g.R() < 0.5 ? -1 : 1, r0 = h * (H.stems.length > 1 ? 0.03 : 0.037), boles: Limb[] = [];
  for (const [i, st] of H.stems.entries()) boles.push(g.trunk(st.map(([x, y], j): V3 => [x * h - (j ? 0 : 0.03 * h), y * h - (j ? 0 : 0.02 * h), j ? (g.r(-0.045, 0.045) + (i ? -0.05 : 0.02) * j * 0.4) * h : 0]), r0 * (i ? 0.8 : 1), r0 * 0.3, { flare: 0.5, n: 16 }));
  // roots that go back along the turf, and over the edge and down the rock
  for (const [x, y, z, r] of [[0.075, -0.17, 0.05, 0.5], [0.05, -0.11, -0.085, 0.42], [0.085, -0.07, -0.03, 0.34], [-0.24, -0.035, 0.08, 0.66], [-0.17, -0.035, -0.13, 0.56], [-0.02, -0.035, 0.19, 0.46], [0.02, -0.04, -0.2, 0.4]]) g.limb(boles[0], x > 0 ? 0.03 : 0.07, [x * h * g.j(0.2), y * h * g.j(0.15), z * h * flip], { r: r0 * r, end: r0 * 0.1, up: y < -0.05 ? -0.9 : -0.55, along: x > 0 ? 0.9 : 0, crook: 0.1, level: 2, root: true, n: 8 });
  for (const [x, y, z, r] of H.pads) {
    // (each pad is two or three clumps of unlike size, level, a little higher where it is held)
    const c: V3 = [x * h + g.r(-0.02, 0.02) * h, y * h + g.r(-0.015, 0.015) * h, z * h * flip], out = norm([x - 0.25, 0, z * flip]), many = r > 0.21 ? 3 : 2;
    const arm = g.hold({ ...g.mass(c, r * h * 0.72, { up: norm(add(UP, mul(out, 0.12))), out, long: 1.25, high: 0.34, under: 0.1, hang: 0.04, shade: g.r(-0.3, 0.6), rough: 0.26 }) }, { r: r0 * 0.36, level: 1, from: boles, up: 0.12, n: 9 });
    for (let i = 1; i < many; i++) { const a = g.r(0.5, 1.1) * (i % 2 ? 1 : -1), d = add(mul(out, Math.cos(a)), mul([-out[2], 0, out[0]], Math.sin(a) * 1.3)); g.hold(g.mass(add(c, add(mul(d, r * h * g.r(0.62, 0.85)), [0, g.r(-0.05, 0.015) * h, 0])), r * h * g.r(0.44, 0.58), { up: norm(add(UP, mul(d, 0.2))), out: d, long: 1.2, high: 0.32, under: 0.1, hang: 0.05, shade: g.r(-0.5, 0.4), rough: 0.26 }), { r: r0 * 0.16, from: [arm], up: 0.1, n: 6 }); }
  }
  return {
    leaf: ["#15231c", "#2b4430", "#4b673d", "#83935a"], bark: barky(["#55392d", "#805843", "#a57d60"]), deep: 0.87, needles: true, dab: 0.46, wide: 0.24, body: 0.8, lift: 0.5, droop: -0.1, stray: 0.4, twist: 1.1, rim: 0.55, relief: 0.2, arms: 5, layered: 2.2, puff: [0.16, 0.02], lumps: 6, hem: 0.16, whole: 0.4,
  };
}

export const ODD: Record<string, [Grower, [number, number]]> = {
  "stone-pine": [stonePine, [10, 18]],
  "cliff-pine": [cliffPine, [6, 11]],
  palm: [palm, [10, 20]],
  "fan-palm": [fanPalm, [8, 16]],
  juniper: [juniper, [3, 7]],
  cypress: [cypress, [12, 22]],
  olive: [olive, [4, 8]],
  baobab: [baobab, [10, 18]],
  "joshua-tree": [joshuaTree, [4, 9]],
  "tree-fern": [treeFern, [3, 7]],
  banana: [banana, [3, 6]],
  snag: [snag, [8, 18]],
};
