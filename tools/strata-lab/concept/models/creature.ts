// Animals. A creature is posed by rule, not drawn in one stance: `gait` says what it is doing and
// `phase` (0 to 1) where it is in the stride, so a rig that wants it to move asks for it again each
// frame with the phase run on. Feet are placed first and the legs solved to reach them, so a foot
// on the ground stays on the ground through its stride.

import { Mesh, type Limb, type V3, UP, along, clamp, cross, hex, lerp, mix, norm, rng, smooth, sub, tone, tube } from "./mesh";
import { hash, num } from "./tree";
import type { MeshData, Model } from "./types";

export type Ring = { c: V3; w: number; h: number; col?: V3 };

/**
 * A body part: rings of an oval section along a path, closed at both ends. `ref` is the way a
 * ring's height points (up for a trunk or a neck, forward for a leg); its width is across.
 * `colour` gets the ring, the place round it (0 at the side, a quarter at the top, three quarters
 * underneath) and the ring's own colour.
 */
export function loft(m: Mesh, rings: Ring[], sides: number, ref: V3, colour: (i: number, a: number, c: V3) => V3, fallback: V3) {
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
      row.push(m.v(along(r.c, S, r.w * ca, U, r.h * sa), colour(i, k / sides, r.col ?? fallback), norm(along([0, 0, 0], S, ca / Math.max(0.01, r.w), U, sa / Math.max(0.01, r.h))), 0, 1));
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
      c = m.v(r.c, colour(i, 0.25, r.col ?? fallback), [t[0] * dir, t[1] * dir, t[2] * dir], 0, 1);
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

type Gait = { duty: number; stride: number; lift: number; off: [number, number, number, number]; bob: number; pitch: number; head: [number, number]; nose: number };
// leg order: left hind, right hind, left fore, right fore
const GAITS: Record<string, Gait> = {
  stand: { duty: 1, stride: 0, lift: 0, off: [0, 0, 0, 0], bob: 0, pitch: 0, head: [0.33, 0.46], nose: -0.3 },
  alert: { duty: 1, stride: 0, lift: 0, off: [0, 0, 0, 0], bob: 0, pitch: 0, head: [0.24, 0.62], nose: -0.12 },
  graze: { duty: 1, stride: 0, lift: 0, off: [0, 0, 0, 0], bob: 0, pitch: -0.03, head: [0.34, -0.62], nose: -1.2 },
  walk: { duty: 0.64, stride: 0.62, lift: 0.1, off: [0, 0.5, 0.25, 0.75], bob: 0.012, pitch: 0.01, head: [0.4, 0.38], nose: -0.35 },
  trot: { duty: 0.46, stride: 0.95, lift: 0.16, off: [0, 0.5, 0.5, 0], bob: 0.03, pitch: 0.015, head: [0.42, 0.48], nose: -0.3 },
  gallop: { duty: 0.3, stride: 1.5, lift: 0.3, off: [0, 0.12, 0.5, 0.62], bob: 0.1, pitch: 0.13, head: [0.47, 0.27], nose: -0.2 },
};

/**
 * A deer. `sex` is "hind", "stag" (antlers, a heavier neck) or "fawn" (small, spotted); `gait` is
 * "stand", "alert", "graze", "walk", "trot" or "gallop"; `phase` runs 0 to 1 through a stride (or,
 * standing, through a slow look round). About 1.2 m at the shoulder, facing +x.
 */
export const deer: Model = (seed, P): MeshData[] => {
  const R = rng(seed),
    detail = clamp(Math.round(num(P, "detail", 1)), 0, 2),
    sex = typeof P.sex === "string" ? P.sex : R() < 0.3 ? "stag" : "hind",
    G = GAITS[typeof P.gait === "string" ? P.gait : "stand"] ?? GAITS.stand,
    ph = ((num(P, "phase", R()) % 1) + 1) % 1,
    k = (sex === "stag" ? 1.12 : sex === "fawn" ? 0.55 : 1) * (0.94 + 0.12 * R()),
    m = new Mesh("solid");
  const sides = [5, 8, 12][detail];
  const coat = tone(mix(hex("#9b6a45"), hex("#7d5a44"), R()), 0.92 + 0.16 * R()),
    belly = mix(coat, hex("#d9c2a0"), 0.6),
    rump = hex("#e6d7b6"),
    dark = mix(coat, hex("#3a2c24"), 0.6),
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
  const B = (x: number, y: number, z = 0): V3 => [(x * cp - (y - 1) * sp) * k, ((x * sp + (y - 1) * cp) + 1 + bob) * k, z * k];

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
  ].map((r) => ({ ...r, w: r.w * k, h: r.h * k }));
  loft(m, detail === 0 ? trunk.filter((_, i) => i % 2 === 0) : trunk, sides, UP, shade(coat), coat);

  // the neck and head: where the head is says what the animal is doing
  const look = moving ? 0 : Math.sin(w2) * 0.5,
    nb: [number, number] = [0.52, 1.14],
    hb: [number, number] = [nb[0] + G.head[0] + (moving ? 0.02 * Math.cos(2 * w2) : 0), nb[1] + G.head[1] + (moving ? 0.02 * Math.sin(2 * w2 + 1) : 0)],
    stag = sex === "stag",
    nw = stag ? 1.3 : 1;
  const neck: Ring[] = [];
  for (let i = 0; i <= 4; i++) {
    const t = i / 4,
      // a curve that leaves the chest going forward and comes to the head from below
      cx = lerp(lerp(nb[0], nb[0] + 0.16, t), lerp(nb[0] + 0.16, hb[0], t), t),
      cy = lerp(lerp(nb[1], lerp(nb[1], hb[1], 0.35), t), lerp(lerp(nb[1], hb[1], 0.35), hb[1], t), t);
    neck.push({ c: B(cx, cy, look * 0.1 * t * t), w: lerp(0.105, 0.062, t) * nw * k, h: lerp(0.17, 0.085, t) * nw * k, col: stag ? mix(coat, dark, 0.35 * (1 - t)) : undefined });
  }
  loft(m, neck, sides, [-0.5, 0.86, 0], shade(coat), coat);
  const hd: [number, number] = [Math.cos(G.nose), Math.sin(G.nose)],
    H = (f: number, up = 0, z = 0): V3 => B(hb[0] + hd[0] * f - hd[1] * up, hb[1] + hd[1] * f + hd[0] * up, z + look * (0.1 + f * 0.5));
  const head: Ring[] = [
    { c: H(-0.07, 0.01), w: 0.05, h: 0.06 },
    { c: H(0.0, 0.02), w: 0.075, h: 0.085 },
    { c: H(0.1, 0.0), w: 0.068, h: 0.075 },
    { c: H(0.2, -0.02), w: 0.045, h: 0.05 },
    { c: H(0.29, -0.03), w: 0.036, h: 0.04, col: mix(coat, dark, 0.4) },
    { c: H(0.32, -0.03), w: 0.022, h: 0.026, col: hoof },
  ].map((r) => ({ ...r, w: r.w * k, h: r.h * k }));
  loft(m, head, Math.max(5, sides - 2), [-hd[1], hd[0], 0], shade(coat), coat);
  // ears: forward when it listens, out to the sides when it feeds
  for (const sd of [-1, 1]) {
    const base = H(-0.02, 0.075, sd * 0.05),
      out = G === GAITS.alert ? 0.25 : G === GAITS.gallop ? 0.2 : 0.75,
      tip = along(base, norm(sub(H(-0.1, 0.3, sd * (0.1 + out * 0.25)), base)), 0.16 * k),
      a = along(base, norm(sub(H(0.06, 0.1, sd * 0.06), base)), 0.035 * k),
      b = along(base, norm(sub(H(-0.08, 0.1, sd * 0.06), base)), 0.035 * k),
      n: V3 = [0.3, 0.3, sd],
      inner = mix(belly, hex("#d8a89a"), 0.4);
    m.tri(m.v(a, coat, norm(n), 0, 1), m.v(b, coat, norm(n), 0, 1), m.v(tip, dark, norm(n), 0, 1));
    m.tri(m.v(a, inner, norm([1, 0.2, -sd * 0.3]), 0, 1), m.v(tip, inner, norm([1, 0.2, -sd * 0.3]), 0, 1), m.v(b, inner, norm([1, 0.2, -sd * 0.3]), 0, 1));
  }
  // the tail, pale underneath; it goes up when the animal runs
  {
    const up = G === GAITS.gallop ? 0.9 : G === GAITS.alert ? 0.4 : -0.7,
      a = B(-0.74, 1.14),
      b = along(a, [-Math.cos(up) * cp, Math.sin(up), 0], 0.15 * k);
    loft(m, [{ c: a, w: 0.03 * k, h: 0.03 * k }, { c: lerp3(a, b, 0.5), w: 0.04 * k, h: 0.02 * k }, { c: b, w: 0.012 * k, h: 0.01 * k }], 5, [1, 0.2, 0], (_i, t) => (t > 0.5 ? rump : dark), dark);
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
      x0 = (leg.hind ? -0.5 : 0.41) + (moving ? 0 : (hash(seed, li, 2) - 0.5) * 0.1 + (G === GAITS.graze && !leg.hind ? (leg.z > 0 ? 0.12 : -0.08) : 0)),
      [l1, l2, l3] = leg.hind ? [0.3, 0.36, 0.43] : [0.25, 0.31, 0.37];
    let fx = x0,
      fy = 0,
      fold = leg.hind ? 0.12 : 0.02; // the cannon's lean: the foot ahead of the joint above it
    if (moving) {
      if (p < G.duty) fx = x0 + G.stride * (0.5 - p / G.duty);
      else {
        const s = (p - G.duty) / (1 - G.duty),
          e = s * s * (3 - 2 * s);
        fx = x0 + G.stride * (-0.5 + e);
        fy = G.lift * Math.sin(Math.PI * s) * (leg.hind ? 0.8 : 1);
        fold -= (leg.hind ? 0.8 : 1.15) * Math.sin(Math.PI * Math.min(1, s * 1.15)) * Math.min(1, G.lift / 0.16 + 0.3);
      }
      fold += leg.hind ? 0.25 * ((fx - x0) / Math.max(0.3, G.stride)) : 0.15 * ((fx - x0) / Math.max(0.3, G.stride));
    }
    const dir: [number, number] = [Math.sin(fold), -Math.cos(fold)],
      want: [number, number] = [fx - dir[0] * l3, fy + 0.0 - dir[1] * l3],
      r = reach(top, want, l1, l2, leg.hind ? 1 : -1),
      foot: [number, number] = [r.end[0] + dir[0] * l3, Math.max(0, r.end[1] + dir[1] * l3)],
      J = (q: [number, number]): V3 => [q[0] * k, q[1] * k, leg.z * k],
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
      ].map((q) => ({ ...q, w: q.w * k, h: q.h * k }));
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
      tube(m, l, detail === 2 ? 5 : 3, (i) => mix(tone(bone, 0.7), bone, i / 5), { open: 1 });
      for (let i = 0; i < pts; i++) {
        const t = 0.08 + (0.8 * i) / pts,
          a = lerp3(beam[Math.floor(t * 5)], beam[Math.min(5, Math.floor(t * 5) + 1)], (t * 5) % 1),
          len = (0.2 - 0.02 * i) * k,
          b = along(a, norm(sub(H(0.3, 0.45 + 0.15 * i, sd * (0.1 + 0.05 * i)), H(0, 0.1, 0))), len);
        tube(m, { p: [a, lerp3(a, along(b, UP, -0.03 * k), 0.5), b], r: [0.014 * k, 0.01 * k, 0.004 * k], w: [0, 0, 0] }, 3, (ii) => mix(tone(bone, 0.8), bone, ii / 2), { open: 1 });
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
  return [m.done()];
};

const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
