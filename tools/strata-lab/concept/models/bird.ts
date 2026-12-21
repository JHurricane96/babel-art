// Birds. Like the animals, a bird is posed by rule: `gait` says what it is doing and `phase` (0 to
// 1) where it is in a wingbeat or a step. A bird that stands has its feet at the origin; one that
// flies has its body there, and the rig says how high.

import { Mesh, type Limb, type V3, UP, along, clamp, hex, lerp, mix, norm, rng, smooth, tone, tube } from "./mesh";
import { hash, num } from "./tree";
import { coatOf, loft, reach, setFine, type Ring } from "./creature";
import type { MeshData, Model } from "./types";

/**
 * A spread wing: flat, two faces, coverts in front and the long flight feathers behind. It bends
 * at the wrist: `ang` is how far the inner and the outer half are raised.
 */
function wing(m: Mesh, root: V3, sd: number, span: number, chord: number[], lead: number[], ang: [number, number], top: V3, flight: V3, under: V3) {
  const n = chord.length - 1,
    L: V3[] = [],
    M: V3[] = [],
    T: V3[] = [],
    N: V3[] = [];
  let y = root[1],
    z = root[2];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      a = lerp(ang[0], ang[1], smooth(0.25, 0.7, t));
    if (i > 0) {
      y += (Math.sin(a) * span) / n;
      z += (sd * Math.cos(a) * span) / n;
    }
    const x = root[0] + lead[i];
    L.push([x, y, z]);
    M.push([x - chord[i] * 0.42, y + 0.02 * chord[i] * (1 - t), z]);
    T.push([x - chord[i], y, z]);
    N.push(norm([0.05, Math.cos(a), -sd * Math.sin(a)]));
  }
  for (const face of [1, -1]) {
    const row = (pts: V3[], c: (i: number) => V3) => pts.map((p, i) => m.v(face === 1 ? p : [p[0], p[1] - 0.006, p[2]], c(i), face === 1 ? N[i] : [-N[i][0], -N[i][1], -N[i][2]], 0, 1)),
      barred = (i: number) => tone(flight, i % 2 ? 1 : 0.86),
      l = row(L, () => (face === 1 ? top : under)),
      m1 = row(M, (i) => (face === 1 ? tone(top, 0.92) : under)),
      m2 = row(M, (i) => (face === 1 ? barred(i) : mix(under, flight, 0.35))),
      t = row(T, (i) => (face === 1 ? tone(barred(i), 0.85) : mix(under, flight, 0.6)));
    for (let i = 0; i < n; i++) {
      m.quad(l[i], m1[i], m1[i + 1], l[i + 1]);
      m.quad(m2[i], t[i], t[i + 1], m2[i + 1]);
    }
  }
}

/**
 * A grey heron, about 0.95 m standing. `gait` is "stand" (upright, the neck in an S), "stalk" (it
 * wades, neck out and low; `phase` 0 to 1 is two steps, 0.3 m each) or "fly" (neck folded back,
 * legs trailing, broad wings; `phase` is a wingbeat). `white` 1 makes it an egret. Faces +x.
 */
export const heron: Model = (seed, P): MeshData[] => {
  const R = rng(seed + 53),
    detail = clamp(Math.round(num(P, "detail", 1)), 0, 2),
    sides = [5, 7, 10][detail],
    k = 0.94 + 0.12 * R(),
    g = typeof P.gait === "string" ? P.gait : "stand",
    fly = g === "fly",
    stalk = g === "stalk" || g === "walk",
    ph = ((num(P, "phase", 0) % 1) + 1) % 1,
    w2 = ph * 6.283,
    egret = num(P, "white", 0) > 0;
  const grey = egret ? hex("#eeeeea") : tone(hex("#8d98a1"), 0.94 + 0.12 * R()),
    pale = egret ? hex("#ffffff") : hex("#d9dcd8"),
    neckC = egret ? hex("#f4f4f0") : hex("#e6e6e0"),
    black = egret ? hex("#dcdcd6") : hex("#24272c"),
    flightC = egret ? hex("#e2e2dc") : hex("#353a42"),
    bill = hex(egret ? "#e0b030" : "#d9a23a"),
    legC = hex(egret ? "#2a2a28" : "#8a7d4e");
  setFine(detail);
  const m = new Mesh("solid"),
    wingC = tone(grey, 0.9);
  const th = fly ? 0.04 : stalk ? 0.24 : 0.62,
    hip: [number, number] = fly ? [0, 0] : [0, stalk ? 0.46 + 0.008 * Math.cos(2 * w2) : 0.5],
    ct = Math.cos(th),
    st = Math.sin(th),
    X2 = (u: number, v: number): [number, number] => [hip[0] + u * ct - v * st, hip[1] + u * st + v * ct],
    V = (q: [number, number], z = 0): V3 => [q[0] * k, q[1] * k, z * k],
    bodyUp: V3 = [-st, ct, 0];
  const body: Ring[] = (
    [
      [-0.3, 0.04, 0.012, 0.012],
      [-0.2, 0.055, 0.04, 0.032],
      [-0.08, 0.06, 0.07, 0.068],
      [0.04, 0.065, 0.078, 0.08],
      [0.14, 0.07, 0.062, 0.068],
      [0.2, 0.08, 0.035, 0.04],
    ] as number[][]
  ).map(([u, v, w, h]) => ({ c: V(X2(u, v)), w: w * k, h: h * k }));
  loft(m, detail === 0 ? body.filter((_, i) => i !== 1) : body, sides, bodyUp, (_i, a, own) => mix(own ?? grey, pale, smooth(0.58, 0.72, a) * smooth(0.92, 0.78, a)), grey);

  // the neck: an S when it stands, out when it hunts, folded back on the shoulders when it flies
  const n0 = X2(0.2, 0.085),
    hd: [number, number] = fly ? [n0[0] + 0.13, n0[1] + 0.05] : stalk ? [n0[0] + 0.3, n0[1] + 0.12 + 0.015 * Math.sin(2 * w2)] : [n0[0] + 0.06, n0[1] + 0.3],
    c1: [number, number] = fly ? [n0[0] + 0.17, n0[1] - 0.08] : stalk ? [n0[0] + 0.1, n0[1]] : [n0[0] + 0.14, n0[1] + 0.09],
    c2: [number, number] = fly ? [hd[0] - 0.17, hd[1] + 0.04] : stalk ? [hd[0] - 0.12, hd[1] - 0.06] : [hd[0] - 0.12, hd[1] - 0.17],
    nSeg = detail === 0 ? 5 : 9,
    neck: Limb = { p: [], r: [], w: [] };
  for (let i = 0; i <= nSeg; i++) {
    const t = i / nSeg,
      a = (1 - t) ** 3,
      b = 3 * (1 - t) ** 2 * t,
      c = 3 * (1 - t) * t * t,
      d = t ** 3;
    neck.p.push(V([a * n0[0] + b * c1[0] + c * c2[0] + d * hd[0], a * n0[1] + b * c1[1] + c * c2[1] + d * hd[1]]));
    neck.r.push(lerp(0.032, 0.016, Math.pow(t, 0.6)) * k);
    neck.w.push(0);
  }
  tube(m, neck, Math.max(5, sides - 2), (i) => mix(grey, neckC, smooth(0, 0.25, i / nSeg)), { open: 1 });

  // the head and the dagger of a bill
  const na = fly ? -0.05 : stalk ? -0.45 : -0.12,
    dir: [number, number] = [Math.cos(na), Math.sin(na)],
    upv: [number, number] = [-dir[1], dir[0]],
    Hp = (f: number, u = 0, z = 0): V3 => V([hd[0] + dir[0] * f + upv[0] * u, hd[1] + dir[1] * f + upv[1] * u], z);
  loft(
    m,
    [
      { c: Hp(-0.045), w: 0.008, h: 0.01 },
      { c: Hp(-0.012), w: 0.021, h: 0.024 },
      { c: Hp(0.025), w: 0.02, h: 0.022 },
      { c: Hp(0.055, -0.003), w: 0.012, h: 0.013 },
      { c: Hp(0.06, -0.004), w: 0.0105, h: 0.012, col: bill },
      { c: Hp(0.13, -0.006), w: 0.006, h: 0.007, col: bill },
      { c: Hp(0.205, -0.008), w: 0.0015, h: 0.0015, col: tone(bill, 0.8) },
    ].map((r) => ({ ...r, w: r.w * k, h: r.h * k })),
    Math.max(5, sides - 2),
    [upv[0], upv[1], 0],
    // a black stripe over the eye
    (i, a, own) => (own !== neckC ? own : mix(neckC, black, i <= 3 ? smooth(0.03, 0.1, a) * smooth(0.47, 0.4, a) * (a < 0.18 || a > 0.32 ? 1 : 0.15) : 0)),
    neckC,
  );
  if (!egret && detail > 0) tube(m, { p: [Hp(-0.02, 0.02), Hp(-0.09, 0.012), Hp(-0.17, -0.015)], r: [0.006 * k, 0.004 * k, 0.0015 * k], w: [0, 0, 0] }, 3, () => black, { open: 1 });

  // the legs
  for (const sd of [-1, 1]) {
    const hj: [number, number] = [hip[0] - 0.01, hip[1] + 0.02];
    let foot: [number, number] = [0.01 - sd * 0.025, 0.012];
    if (fly) foot = [hip[0] - 0.5, hip[1] - 0.035];
    else if (stalk) {
      const p = (ph + (sd > 0 ? 0 : 0.5)) % 1,
        duty = 0.65;
      if (p < duty) foot = [lerp(0.15, -0.15, p / duty), 0.012];
      else {
        const s = (p - duty) / (1 - duty),
          e = s * s * (3 - 2 * s);
        foot = [lerp(-0.15, 0.15, e), 0.012 + 0.15 * Math.sin(Math.PI * s)];
      }
    }
    const r = reach(hj, foot, 0.22, 0.3, -1),
      z = sd * 0.035,
      mid2 = (a: [number, number], b: [number, number], t: number): [number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)],
      pts = [hj, mid2(hj, r.mid, 0.5), r.mid, mid2(r.mid, r.end, 0.5), r.end];
    tube(m, { p: pts.map((q) => V(q, z)), r: [0.022, 0.014, 0.009, 0.007, 0.007].map((q) => q * k), w: pts.map(() => 0) }, detail === 2 ? 5 : 4, (i) => (i < 2 ? grey : legC), { open: 1 });
    if (detail > 0) {
      const lifted = r.end[1] > 0.03 || fly,
        toes: [number, number, number][] = fly ? [[-1, -0.1, 0], [-1, -0.1, 0.3], [-1, -0.1, -0.3]] : lifted ? [[0.6, -0.8, 0], [0.5, -0.8, 0.35], [0.5, -0.8, -0.35]] : [[1, 0, 0], [0.82, 0, 0.55], [0.82, 0, -0.55], [-1, 0, 0]];
      for (const [ti, d] of toes.entries()) {
        const a = V(r.end, z),
          len = (ti === 3 ? 0.035 : 0.075) * k,
          b = along(a, norm(d as V3), len);
        tube(m, { p: [a, [b[0], lifted ? b[1] : 0.005 * k, b[2]]], r: [0.005 * k, 0.003 * k], w: [0, 0] }, 3, () => legC, { open: 1 });
      }
    }
  }

  // the wings
  for (const sd of [-1, 1]) {
    if (fly) wing(m, V(X2(0.15, 0.1), sd * 0.05), sd, 0.84 * k, [0.25, 0.28, 0.27, 0.23, 0.12].map((c) => c * k), [0, 0.02, 0.03, 0.0, -0.08].map((c) => c * k), [0.1 + 0.4 * Math.sin(w2), 0.05 + 0.55 * Math.sin(w2 - 0.8)], grey, flightC, mix(grey, pale, 0.4));
    else if (detail > 0)
      loft(
        m,
        [
          { c: V(X2(0.14, 0.1), sd * 0.062), w: 0.012, h: 0.03, col: black },
          { c: V(X2(0.02, 0.078), sd * 0.08), w: 0.014, h: 0.06 },
          { c: V(X2(-0.14, 0.05), sd * 0.062), w: 0.012, h: 0.05 },
          { c: V(X2(-0.29, 0.022), sd * 0.02), w: 0.008, h: 0.016, col: flightC },
        ].map((r) => ({ ...r, w: r.w * k, h: r.h * k })),
        6,
        bodyUp,
        (_i, a, own) => (own !== wingC ? own : mix(wingC, flightC, smooth(0.6, 0.8, a) * 0.8)),
        wingC,
      );
  }
  const skin = m.done();
  if (detail === 0) return [skin];
  // feathers: broad short cards, lying back
  return [skin, coatOf(skin, seed, { n: [0, 260, 1700][detail], len: [0, 0.06, 0.042][detail] * k, slim: 0.55, lift: 0.1, flow: fly ? [-1, 0, 0] : [-0.45, -1, 0], keep: (p) => (fly ? smooth(-0.34 * k, -0.24 * k, p[0]) : smooth(0.42, 0.52, p[1])) * (Math.hypot(p[0] - hd[0] * k, p[1] - hd[1] * k) < 0.3 * k && (p[0] - hd[0] * k) * dir[0] + (p[1] - hd[1] * k) * dir[1] > -0.02 * k ? 0 : 1) })];
};

/**
 * A tawny owl, about 0.38 m. `gait` is "perch" (upright; its feet are at the origin, so stand it on
 * a branch or a post) or "fly" (broad round wings; `phase` is a wingbeat). `look` -1 to 1 turns the
 * head a quarter turn either way, which an owl does. Faces +x.
 */
export const owl: Model = (seed, P): MeshData[] => {
  const R = rng(seed + 31),
    detail = clamp(Math.round(num(P, "detail", 1)), 0, 2),
    sides = [6, 8, 12][detail],
    k = 0.92 + 0.16 * R(),
    fly = P.gait === "fly",
    ph = ((num(P, "phase", 0) % 1) + 1) % 1,
    w2 = ph * 6.283,
    look = clamp(typeof P.look === "number" ? P.look : 0, -1, 1) * 1.5;
  const brown = tone(mix(hex("#7a5a3a"), hex("#8a6744"), R()), 0.94 + 0.12 * R()),
    cream = hex("#e2d2b0"),
    darkb = hex("#3e2c1e"),
    disc = hex("#dcc7a4"),
    beak = hex("#b9ad7a"),
    wingB = tone(brown, 0.8);
  setFine(detail);
  const m = new Mesh("solid");
  // the bird's own frame (u from feet to head, f to its front, z to its side) to the model's
  const M = (u: number, f: number, z = 0): V3 => (fly ? [(u - 0.2) * k, -f * k, z * k] : [f * k, u * k, z * k]),
    ref: V3 = fly ? [0, -1, 0] : [1, 0, 0],
    plumage = (i: number, a: number, own?: V3): V3 => {
      if (own && own !== brown) return own;
      const front = smooth(0.1, 0.19, a) * smooth(0.4, 0.31, a),
        streak = hash(seed, Math.round(a * 48), 3) > 0.55,
        back = mix(brown, hash(seed, Math.round(a * 30), i) > 0.6 ? cream : darkb, 0.32 * hash(seed, i, Math.round(a * 30) + 9));
      return mix(back, streak ? mix(cream, brown, 0.75) : cream, front);
    };
  const body: Ring[] = (
    [
      [0.0, -0.012, 0.03, 0.034],
      [0.05, 0, 0.064, 0.064],
      [0.13, 0.005, 0.08, 0.08],
      [0.21, 0.005, 0.075, 0.072],
      [0.27, 0, 0.06, 0.058],
    ] as number[][]
  ).map(([u, f, w, h]) => ({ c: M(u, f), w: w * k, h: h * k }));
  loft(m, body, sides, ref, plumage, brown);
  // the tail
  loft(m, [{ c: M(0.05, -0.05), w: 0.03 * k, h: 0.012 * k }, { c: M(0.0, -0.066), w: 0.04 * k, h: 0.008 * k }, { c: M(-0.045, -0.072), w: 0.036 * k, h: 0.005 * k, col: darkb }], 5, ref, (i, _a, own) => (own !== brown ? own : tone(brown, i % 2 ? 0.8 : 1)), brown);

  // the head: big, round, and it turns
  const hc: V3 = fly ? [0.135 * k, 0.012 * k, 0] : M(0.318, 0.004),
    F: V3 = [Math.cos(look), 0, -Math.sin(look)],
    Sd: V3 = [Math.sin(look), 0, Math.cos(look)],
    at3 = (f: number, s: number, u: number): V3 => [hc[0] + (F[0] * f + Sd[0] * s) * k, hc[1] + u * k, hc[2] + (F[2] * f + Sd[2] * s) * k];
  loft(
    m,
    (
      [
        [-0.064, 0.03],
        [-0.035, 0.066],
        [0, 0.078],
        [0.036, 0.068],
        [0.064, 0.03],
      ] as number[][]
    ).map(([u, r]) => ({ c: at3(0, 0, u), w: r * 1.06 * k, h: r * k })),
    sides,
    F,
    (i, a) => plumage(i + 5, a),
    brown,
  );
  // the face: a pale disc with a dark rim and a small bill, and no eyes (the owner's rule: no faces)
  {
    const n = detail === 0 ? 8 : 12,
      c = m.v(at3(0.09, 0, -0.004), disc, F, 0, 1),
      rim: number[] = [];
    for (let i = 0; i < n; i++) {
      const t = (i / n) * 6.283,
        // a little heart: drawn in at the top and the chin
        rr = 0.064 * (1 - 0.14 * Math.pow(Math.abs(Math.sin(t)), 6) * (Math.sin(t) > 0 ? 1 : 0.4));
      rim.push(m.v(at3(0.057, Math.cos(t) * rr, Math.sin(t) * rr * 1.02), mix(disc, darkb, 0.62), norm([F[0] + Sd[0] * Math.cos(t) * 0.5, Math.sin(t) * 0.5, F[2] + Sd[2] * Math.cos(t) * 0.5]), 0, 1));
    }
    for (let i = 0; i < n; i++) m.tri(c, rim[i], rim[(i + 1) % n]);
    m.tri(m.v(at3(0.088, -0.008, 0.002), beak, F, 0, 1), m.v(at3(0.088, 0.008, 0.002), beak, F, 0, 1), m.v(at3(0.098, 0, -0.028), tone(beak, 0.8), F, 0, 1));
  }

  for (const sd of [-1, 1]) {
    if (fly) wing(m, [0.03 * k, 0.03 * k, sd * 0.06 * k], sd, 0.44 * k, [0.17, 0.2, 0.2, 0.18, 0.1].map((c) => c * k), [0, 0.02, 0.02, -0.01, -0.06].map((c) => c * k), [0.1 + 0.45 * Math.sin(w2), 0.05 + 0.6 * Math.sin(w2 - 0.8)], brown, tone(brown, 0.62), mix(cream, brown, 0.3));
    else {
      // folded wings, barred, and the feet that hold on
      if (detail > 0)
        loft(
          m,
          [
            { c: M(0.245, -0.012, sd * 0.062), w: 0.012, h: 0.035 },
            { c: M(0.16, -0.022, sd * 0.078), w: 0.014, h: 0.055 },
            { c: M(0.08, -0.04, sd * 0.066), w: 0.012, h: 0.042 },
            { c: M(0.0, -0.058, sd * 0.035), w: 0.008, h: 0.014, col: darkb },
          ].map((r) => ({ ...r, w: r.w * k, h: r.h * k })),
          6,
          ref,
          (i, a, own) => (own !== wingB ? own : mix(wingB, cream, hash(seed, i, Math.round(a * 12)) > 0.72 ? 0.5 : 0)),
          wingB,
        );
      loft(m, [{ c: [0.0, 0.03 * k, sd * 0.028 * k], w: 0.016 * k, h: 0.016 * k, col: cream }, { c: [0.012 * k, 0.008 * k, sd * 0.028 * k], w: 0.014 * k, h: 0.012 * k, col: hex("#8a8270") }, { c: [0.03 * k, 0.0, sd * 0.028 * k], w: 0.008 * k, h: 0.006 * k, col: hex("#3a3630") }], 5, [1, 0, 0], (_i, _a, own) => own, cream);
    }
  }
  const skin = m.done();
  if (detail === 0) return [skin];
  // feathers: broad short cards, lying back
  return [skin, coatOf(skin, seed, { n: [0, 260, 1700][detail], len: [0, 0.045, 0.03][detail] * k, slim: 0.55, lift: 0.1, flow: fly ? [-1, 0, 0] : [-0.45, -1, 0], keep: (p) => (!fly && p[1] < 0.05 * k ? 0 : 1) * (Math.hypot(p[0] - hc[0] - F[0] * 0.08 * k, p[1] - hc[1], p[2] - hc[2] - F[2] * 0.08 * k) < 0.075 * k ? 0 : 1) })];
};
