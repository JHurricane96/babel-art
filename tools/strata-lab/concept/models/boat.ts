// Boats, planked strake by strake with the planks lapped, so each throws a line of shadow. The bow
// faces +x and the keel stands on y = 0: pulled up on a beach as it is, or afloat with `y` lowered
// by the draught (see the README).

import { Mesh, type V3, UP, add, along, clamp, cross, dot, hex, lerp, mix, mul, norm, rng, smooth, sub, tone } from "./mesh";
import { type Site, beam, box, face, finish, pick, pole, site } from "./build";
import { num } from "./tree";
import type { MeshData, Model } from "./types";

type Hull = {
  L: number;
  half: (t: number) => number; // half the beam, stern (0) to bow (1)
  keel: (t: number) => number;
  sheer: (t: number) => number;
  full: number; // how square the section is: 0.75 round, 0.35 flat-bottomed
  rake: number; // how far the stem leans out, per metre of height
  col: (q: number, k: number) => V3; // by height round the section and by strake
  inside: V3;
};

const PAINTS = ["#3f5560", "#5b3a33", "#46543f", "#7a7466", "#2f3a42", "#7d6a42"].map(hex),
  WOOD = ["#7d6a52", "#8a765c", "#6e5e4a", "#91806a"].map(hex);

const at = (h: Hull, t: number, q: number, sd: number, inset = 0): V3 => {
  const a = (q * Math.PI) / 2,
    b = Math.max(0, h.half(t) - inset),
    k = h.keel(t) + inset,
    y = k + (h.sheer(t) - k) * (1 - Math.cos(a));
  return [(t - 0.5) * h.L + h.rake * y * smooth(0.6, 1, t), y, sd * b * Math.pow(Math.sin(a), h.full)];
};

function hull(S: Site, h: Hull) {
  const { m, R, detail } = S,
    M = [6, 12, 26][detail],
    N = [3, 5, h.L > 6 ? 11 : 8][detail],
    ts = Array.from({ length: M + 1 }, (_, i) => i / M),
    lap = 0.022;
  for (const sd of [-1, 1]) {
    for (let k = 0; k < N; k++) {
      const base = h.col((k + 0.5) / N, k),
        q0 = k / N,
        q1 = (k + 1) / N,
        // planks are butted along their length, each its own piece of wood
        butt = Array.from({ length: 4 }, () => 0.9 + 0.2 * R()),
        cut = R();
      for (let i = 0; i < M; i++) {
        const A = at(h, ts[i], q0, sd),
          B = at(h, ts[i + 1], q0, sd),
          C = at(h, ts[i + 1], q1, sd),
          D = at(h, ts[i], q1, sd);
        let n = norm(cross(sub(C, A), sub(D, B)));
        if (dot(n, [0, -0.3, sd]) < 0) n = mul(n, -1);
        const o = detail > 0 && k > 0 ? lap : 0,
          c = tone(base, butt[Math.floor((ts[i] + cut) * 2) % 4] * (0.97 + 0.06 * R())),
          a2 = along(A, n, o),
          b2 = along(B, n, o);
        face(m, [a2, b2, C, D], n, [tone(c, 1.05), tone(c, 1.05), tone(c, 0.92), tone(c, 0.92)]);
        if (o) face(m, [A, B, b2, a2], norm(along([0, -1, 0], n, 0.3)), tone(c, 0.45));
        // the inside
        const w = 0.045;
        face(m, [at(h, ts[i], q0, sd, w), at(h, ts[i + 1], q0, sd, w), at(h, ts[i + 1], q1, sd, w), at(h, ts[i], q1, sd, w)], mul(n, -1), tone(h.inside, (0.6 + 0.4 * q1) * butt[(k + i) % 4]));
      }
    }
    // the rubbing strake and the gunwale
    for (let i = 0; i < M; i++) {
      const a = at(h, ts[i], 1, sd),
        b = at(h, ts[i + 1], 1, sd);
      beam(m, along(a, UP, 0.015), along(b, UP, 0.015), 0.085, 0.05, tone(mix(h.inside, hex("#8f8674"), 0.4), 0.9 + 0.2 * R()));
      if (detail > 0) beam(m, along(a, UP, -0.1, [0, 0, sd], 0.03), along(b, UP, -0.1, [0, 0, sd], 0.03), 0.04, 0.05, tone(h.inside, 0.8));
    }
    // ribs
    if (detail > 0) {
      const n = Math.round(h.L / (detail === 2 ? 0.42 : 0.9));
      for (let i = 1; i < n; i++) {
        const t = i / n,
          st = detail === 2 ? 5 : 3;
        if (h.half(t) < 0.15) continue;
        for (let j = 1; j < st; j++) beam(m, at(h, t, j / st, sd, 0.06), at(h, t, (j + 1) / st, sd, 0.06), 0.045, 0.045, tone(h.inside, 0.75 + 0.2 * R()), [1, 0, 0]);
      }
    }
  }
  // the transom, where the stern is square
  if (h.half(0) > 0.1) {
    for (let k = 0; k < N; k++) {
      const c = tone(h.col((k + 0.5) / N, k), 0.88 + 0.2 * R());
      face(m, [at(h, 0, k / N, -1), at(h, 0, k / N, 1), at(h, 0, (k + 1) / N, 1), at(h, 0, (k + 1) / N, -1)], [-1, 0, 0], c);
      face(m, [-1, 1, 1, -1].map((s, i) => add(at(h, 0, (k + (i > 1 ? 1 : 0)) / N, s, 0.02), [0.05, 0, 0])), [1, 0, 0], tone(h.inside, 0.8));
    }
    beam(m, at(h, 0, 1, -1), at(h, 0, 1, 1), 0.07, 0.07, tone(h.inside, 0.95));
  }
  // keel and stem
  for (let i = 0; i < M; i++) beam(m, along(at(h, ts[i], 0, 1), UP, -0.02), along(at(h, ts[i + 1], 0, 1), UP, -0.02), 0.07, 0.11, tone(h.inside, 0.45));
  if (h.half(1) < 0.1) for (let j = 0; j < 5; j++) beam(m, along(at(h, 1, j / 5, 1), [1, 0, 0], 0.02), along(at(h, 1, (j + 1) / 5, 1), [1, 0, 0], 0.02, UP, j === 4 ? 0.14 : 0), 0.08, 0.12, tone(h.inside, 0.7), [1, 0, 0]);
  if (h.half(0) < 0.1) for (let j = 0; j < 5; j++) beam(m, along(at(h, 0, j / 5, 1), [-1, 0, 0], 0.02), along(at(h, 0, (j + 1) / 5, 1), [-1, 0, 0], 0.02, UP, j === 4 ? 0.12 : 0), 0.08, 0.12, tone(h.inside, 0.7), [1, 0, 0]);
}

/** A board from side to side at height y. */
function thwart(S: Site, h: Hull, t: number, y: number, w: number, c: V3) {
  const q = (Math.acos(clamp(1 - (y - h.keel(t)) / (h.sheer(t) - h.keel(t)))) * 2) / Math.PI,
    z = Math.min(at(h, t - w / 2 / h.L, q, 1, 0.07)[2], at(h, t + w / 2 / h.L, q, 1, 0.07)[2]);
  box(S.m, [(t - 0.5) * h.L, y, 0], [w / 2, 0, 0], [0, 0.02, 0], [0, 0, z], tone(c, 0.9 + 0.2 * S.R()));
}

/** Boards laid lengthwise between two stations at height y (a floor or a deck; `camber` lifts the middle). */
function deck(S: Site, h: Hull, t0: number, t1: number, y: (t: number) => number, c: V3, camber = 0) {
  const n = S.detail === 2 ? 11 : 5,
    k = S.detail === 2 ? 8 : 4;
  for (let i = 0; i < k; i++) {
    const ta = lerp(t0, t1, i / k),
      tb = lerp(t0, t1, (i + 1) / k),
      hw = (t: number) => {
        const q = (Math.acos(clamp(1 - (y(t) - h.keel(t)) / (h.sheer(t) - h.keel(t)))) * 2) / Math.PI;
        return at(h, t, q, 1, 0.05)[2];
      },
      p = (t: number, u: number): V3 => [(t - 0.5) * h.L + h.rake * y(t) * smooth(0.6, 1, t), y(t) + camber * (1 - u * u), u * hw(t)];
    for (let j = 0; j < n; j++) {
      const u0 = (j / n) * 2 - 1 + 0.008,
        u1 = ((j + 1) / n) * 2 - 1 - 0.008;
      face(S.m, [p(ta, u0), p(tb, u0), p(tb, u1), p(ta, u1)], UP, tone(c, 0.84 + 0.32 * (((j * 7919) % 13) / 13)));
    }
  }
}

/** A lug sail: a yard slung on the mast and a tan sail below it, set or stowed along the yard. */
function lug(S: Site, cloth: Mesh, x: number, y0: number, H: number, chord: number, set: boolean, col: V3, side: number) {
  const { m, R, detail } = S,
    lean = 0.035,
    top: V3 = [x - H * lean, y0 + H, 0],
    foot: V3 = [x, y0, 0],
    M = (h: number): V3 => along(foot, sub(top, foot), h);
  pole(m, foot, top, 0.028 + H * 0.009, 0.035, tone(WOOD[1], 0.95), detail === 2 ? 8 : 5);
  if (!set) {
    // stowed: the yard lowered, the sail rolled along it and tied
    const a: V3 = [x + chord * 0.33, y0 + 0.95, 0.12],
      b: V3 = [x - chord * 0.72, y0 + 1.25, 0.12],
      n = detail === 2 ? 14 : 5;
    pole(m, along(a, UP, 0.14), along(b, UP, 0.14), 0.04, 0.03, WOOD[1], 6);
    for (let i = 0; i < n; i++) {
      const p = add(a, mul(sub(b, a), i / n)),
        q = add(a, mul(sub(b, a), (i + 1) / n)),
        r = (u: number) => 0.05 + 0.1 * Math.pow(Math.sin(Math.PI * clamp(0.08 + 0.88 * u)), 0.5) * (i % 3 === 0 ? 0.82 : 1);
      pole(m, along(p, UP, 0.015 * R()), along(q, UP, 0.015 * R()), r(i / n), r((i + 1) / n), tone(col, 0.85 + 0.25 * R()), detail === 2 ? 7 : 5);
      if (detail === 2 && i % 3 === 1) pole(m, along(p, sub(b, a), -0.004), along(p, sub(b, a), 0.004), 0.155, 0.155, hex("#a08d66"), 7);
    }
    return;
  }
  const throat = along(M(0.78), [1, 0, 0], chord * 0.27),
    peak = along(M(1), [1, 0, 0], -chord * 0.62, UP, H * 0.1),
    tack: V3 = [x + chord * 0.33, y0 + 0.55, 0],
    clew: V3 = [x - chord * 0.86, y0 + 0.85, side * chord * 0.3],
    nx = [3, 6, 14][detail],
    ny = [2, 5, 10][detail],
    P = (u: number, v: number): V3 => {
      const a = add(tack, mul(sub(clew, tack), u)),
        b = add(throat, mul(sub(peak, throat), u)),
        p = add(a, mul(sub(b, a), v)),
        belly = chord * 0.17 * Math.sin(Math.PI * Math.pow(u, 0.7)) * Math.pow(Math.sin(Math.PI * clamp(0.1 + 0.85 * (1 - v))), 0.7);
      return [p[0], p[1] - 0.12 * Math.sin(Math.PI * u) * (1 - v), p[2] + side * (belly + 0.07)];
    },
    panels = Array.from({ length: 12 }, () => 0.86 + 0.26 * R()),
    patch = [Math.floor(R() * nx), Math.floor(R() * ny * 0.7)];
  pole(m, along(throat, sub(throat, peak), 0.05, [0, 0, side], 0.05), along(peak, sub(peak, throat), 0.04, [0, 0, side], 0.05), 0.045, 0.03, WOOD[1], detail === 2 ? 8 : 5);
  for (const f of [1, -1])
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        const ps = [P(i / nx, j / ny), P((i + 1) / nx, j / ny), P((i + 1) / nx, (j + 1) / ny), P(i / nx, (j + 1) / ny)],
          n0 = norm(cross(sub(ps[2], ps[0]), sub(ps[3], ps[1]))),
          n = mul(n0, n0[2] * side * f > 0 ? 1 : -1),
          c = i === patch[0] && j === patch[1] && detail === 2 ? mix(col, hex("#9a8a6a"), 0.6) : tone(col, panels[Math.floor(i / 2) % 12] * (0.9 + 0.16 * (j / ny)));
        const id = ps.map((p, q) => cloth.v(along(p, n, 0.004), detail === 2 && (q === 0 || q === 3) && i % 2 === 0 ? tone(c, 0.8) : c, n, 0.12, 1));
        cloth.quad(id[0], id[1], id[2], id[3]);
      }
  // reef points, sheet
  if (detail === 2) for (const v of [0.2, 0.36]) for (let i = 1; i < 9; i++) { const p = P(i / 9, v); pole(m, along(p, [0, 0, side], 0.02), along(p, [0, 0, side], 0.05, UP, -0.22), 0.009, 0.006, hex("#b5a582"), 3); }
  if (detail > 0) pole(m, clew, [x - chord * 1.02, y0 + 0.05, side * 0.35], 0.012, 0.012, hex("#a08d66"), 4);
}

/**
 * A boat. `kind` (by seed if not given):
 * "skiff", a rowing boat of about 4 m with a square stern, oars shipped (draught 0.2);
 * "lugger", a half-decked fishing boat of about 9 m, sharp at both ends, two masts (draught 0.6);
 * "punt", a flat-bottomed working boat of about 6 m with square ends (draught 0.15).
 * `sail` "set" or "stowed" (lugger); `turned` 1 lays a skiff keel up, as on a beach in winter.
 */
export const boat: Model = (seed, P): MeshData[] => {
  const R = rng(seed + 877),
    detail = clamp(Math.round(num(P, "detail", 1)), 0, 2),
    r = Array.from({ length: 12 }, () => R()),
    kinds = ["skiff", "lugger", "punt"],
    kind = typeof P.kind === "string" && kinds.includes(P.kind) ? P.kind : kinds[Math.floor(r[0] * 3)],
    S = site(seed, R, detail, 0),
    paint = PAINTS[Math.floor(r[1] * PAINTS.length)],
    band = PAINTS[Math.floor(r[2] * PAINTS.length)],
    tar = hex("#2d2a27"),
    weed = hex("#454a33"),
    wood = WOOD[Math.floor(r[3] * WOOD.length)],
    cloth = new Mesh("foliage", true),
    rope = hex("#a08d66");

  if (kind === "skiff") {
    const L = 3.9 + 0.7 * r[4],
      B = 0.76 + 0.08 * r[5],
      h: Hull = {
        L, full: 0.72, rake: 0.32, inside: wood,
        half: (t) => B * (t < 0.42 ? lerp(0.7, 1, smooth(0, 0.42, t)) : Math.pow(Math.max(0, 1 - Math.pow((t - 0.42) / 0.58, 2.3)), 0.8)),
        keel: (t) => 0.07 + 0.1 * Math.pow(Math.abs(t - 0.45) * 2, 3),
        sheer: (t) => 0.62 + 0.3 * Math.pow(Math.max(0, t - 0.35) / 0.65, 2) + 0.08 * Math.pow(Math.max(0, 0.35 - t) / 0.35, 2),
        col: (q, k) => (q > 0.86 ? band : q > 0.42 ? tone(mix(paint, wood, 0.25 * ((k * 5) % 3) * 0.5), 1) : mix(tar, weed, 0.35)),
      };
    hull(S, h);
    if (detail > 0) {
      deck(S, h, 0.06, 0.8, () => 0.2, tone(wood, 0.8));
      for (const t of [0.1, 0.4, 0.66]) thwart(S, h, t, 0.44, 0.24, wood);
      // oars shipped along the thwarts, rowlocks, a baler and a coil of rope
      if (!num(P, "turned", 0)) for (const sd of [-1, 1]) {
        const a: V3 = [-L * 0.44, 0.52, sd * 0.2],
          b: V3 = [L * 0.27, 0.5, sd * 0.3];
        pole(S.m, a, b, 0.024, 0.024, tone(WOOD[3], 1.05), 5);
        box(S.m, along(a, [-1, 0, 0], 0.2, UP, 0.005), [0.3, -0.006, 0], [0, 0.012, 0], [0, 0, 0.06], tone(WOOD[3], 0.95));
        for (const e of [-0.04, 0.04]) beam(S.m, [e - L * 0.02, h.sheer(0.48), sd * h.half(0.48)], [e - L * 0.02, h.sheer(0.48) + 0.1, sd * h.half(0.48)], 0.02, 0.03, tone(wood, 0.6), [1, 0, 0]);
      }
      if (!num(P, "turned", 0)) coil(S, [L * 0.3, 0.22, 0], 0.15, rope);
    }
    const out = finish(S);
    if (!num(P, "turned", 0)) return out;
    // keel up: turned over and set back on the ground
    for (const m of out) {
      let lo = 1e9;
      for (let i = 1; i < m.positions.length; i += 3) lo = Math.min(lo, -m.positions[i]);
      for (let i = 0; i < m.positions.length; i += 3) {
        m.positions[i + 1] = -m.positions[i + 1] - lo;
        m.positions[i + 2] = -m.positions[i + 2];
        if (m.normals) ((m.normals[i + 1] = -m.normals[i + 1]), (m.normals[i + 2] = -m.normals[i + 2]));
      }
    }
    return out;
  }

  if (kind === "punt") {
    const L = 5.6 + 0.9 * r[4],
      B = 0.85,
      h: Hull = {
        L, full: 0.28, rake: 0.1, inside: wood,
        half: (t) => B * (0.72 + 0.28 * Math.pow(Math.sin(Math.PI * clamp(0.12 + 0.8 * t)), 0.7)) * (t > 0.999 ? 1 : 1),
        keel: (t) => 0.07 + 0.36 * Math.pow(smooth(0.68, 1.06, t), 1.4) + 0.22 * Math.pow(smooth(0.2, -0.05, t), 1.4),
        sheer: (t) => 0.55 + 0.1 * Math.pow(Math.abs(t - 0.45) * 2, 2),
        col: (q) => (q > 0.8 ? mix(paint, hex("#7f7a71"), 0.45) : mix(tar, wood, 0.18)),
      };
    hull(S, h);
    // the square bow
    for (let k = 0; k < 4; k++) face(S.m, [at(h, 1, k / 4, -1), at(h, 1, k / 4, 1), at(h, 1, (k + 1) / 4, 1), at(h, 1, (k + 1) / 4, -1)], [1, 0, 0], tone(h.col((k + 0.5) / 4, k), 0.9 + 0.2 * R()));
    beam(S.m, at(h, 1, 1, -1), at(h, 1, 1, 1), 0.1, 0.08, tone(wood, 0.95));
    if (detail > 0) {
      deck(S, h, 0.03, 0.84, () => 0.16, tone(wood, 0.78));
      deck(S, h, 0.86, 0.995, (t) => h.sheer(t) - 0.03, wood);
      for (const t of [0.1, 0.55]) thwart(S, h, t, 0.42, 0.26, wood);
      pole(S.m, [-L * 0.48, 0.66, 0.5], [L * 0.52, 0.62, 0.42], 0.024, 0.02, WOOD[3], 5); // the pole
      coil(S, [L * 0.42, h.sheer(0.92), -0.2], 0.17, rope);
      for (let i = 0; i < 3; i++) basket(S, [-L * 0.2 + i * 0.52, 0.17, (i % 2 ? 1 : -1) * 0.22], 0.2, 0.3);
    }
    return finish(S);
  }

  const L = 8.6 + 1.2 * r[4],
    B = 1.4 + 0.12 * r[5],
    set = P.sail === "set" || (P.sail !== "stowed" && r[6] < 0.4),
    tan = pick(R, ["#5f443a", "#574038", "#6a4d40", "#7d725c"].map(hex)),
    side = r[7] < 0.5 ? 1 : -1,
    h: Hull = {
      L, full: 0.74, rake: 0.1, inside: wood,
      half: (t) => B * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t - 0.46) / (t < 0.46 ? 0.46 : 0.54), 2.5)), 0.72),
      keel: (t) => 0.07 + 0.12 * t,
      sheer: (t) => 1.42 + 0.62 * Math.pow(Math.max(0, t - 0.35) / 0.65, 2) + 0.3 * Math.pow(Math.max(0, 0.35 - t) / 0.35, 2),
      col: (q, k) => (q > 0.9 ? band : q > 0.62 ? mix(paint, tar, 0.12 * (k % 2)) : q > 0.5 ? mix(tar, hex("#a89f8c"), 0.5) : mix(tar, weed, 0.25)),
    };
  hull(S, h);
  if (detail > 0) {
    const dy = (t: number) => h.sheer(t) - 0.24;
    deck(S, h, 0.6, 0.985, dy, tone(wood, 1.05), 0.06);
    deck(S, h, 0.02, 0.17, dy, tone(wood, 1.05), 0.04);
    deck(S, h, 0.17, 0.6, () => 0.52, tone(wood, 0.72));
    // the bulkheads under the ends of the decks, and side decks
    for (const [t, s] of [[0.6, -1], [0.17, 1]] as const) {
      const n = detail === 2 ? 9 : 4;
      for (let i = 0; i < n; i++) {
        const u0 = (i / n) * 2 - 1,
          u1 = ((i + 1) / n) * 2 - 1,
          w = h.half(t) * 0.94;
        // each board stops where the planking curves under it
        const foot = (u: number) => {
            const q = Math.asin(clamp(Math.pow((Math.abs(u) * w + 0.05) / h.half(t), 1 / h.full)));
            return Math.max(0.5, h.keel(t) + (h.sheer(t) - h.keel(t)) * (1 - Math.cos(q)) + 0.05);
          },
          X = (t - 0.5) * L;
        face(S.m, [[X, foot(u0), u0 * w], [X, foot(u1), u1 * w], [X, dy(t) + 0.04, u1 * w], [X, dy(t) + 0.04, u0 * w]], [s, 0, 0], tone(wood, 0.62 + 0.2 * R()));
      }
    }
    for (const t of [0.28, 0.42]) thwart(S, h, t, 0.98, 0.28, wood);
    // hatch, bitts, a coil, the nets heaped amidships, a basket or two
    box(S.m, [L * 0.19, dy(0.69) + 0.14, 0], [0.42, 0, 0], [0, 0.1, 0], [0, 0, 0.38], tone(paint, 0.9));
    for (let i = -2; i <= 2; i++) box(S.m, [L * 0.19, dy(0.69) + 0.255, i * 0.155], [0.45, 0, 0], [0, 0.016, 0], [0, 0, 0.072], tone(wood, 0.85 + 0.3 * R()));
    beam(S.m, [L * 0.4, dy(0.9), 0], [L * 0.4, dy(0.9) + 0.42, 0], 0.13, 0.13, tone(wood, 0.6), [1, 0, 0]);
    coil(S, [L * 0.33, dy(0.83) + 0.06, 0.3], 0.2, rope);
    basket(S, [-L * 0.03, 0.54, 0.6], 0.24, 0.34);
    basket(S, [-L * 0.09, 0.54, -0.55], 0.22, 0.3);
    // the rudder and its tiller
    beam(S.m, [-L / 2 - 0.2, 0.15, 0], [-L / 2 - 0.12, h.sheer(0) + 0.12, 0], 0.06, 0.34, tone(tar, 1.3), [1, 0, 0]);
    beam(S.m, [-L / 2 - 0.1, h.sheer(0) + 0.12, 0], [-L / 2 + 1.0, h.sheer(0) + 0.22, 0.06], 0.05, 0.06, wood);
  }
  const fy = h.sheer(0.7) - 0.24;
  lug(S, cloth, L * 0.11, detail ? 0.55 : fy, 6.3 + 0.7 * r[8], L * 0.42, set, tan, side);
  lug(S, cloth, -L * 0.37, h.sheer(0.13) - 0.24, 3.7 + 0.4 * r[9], L * 0.23, set, tone(tan, 0.94), side);
  if (detail > 0) {
    const mh = 0.55 + (6.3 + 0.7 * r[8]) * 0.93;
    for (const sd of [-1, 1]) pole(S.m, [L * 0.11 - 0.75, h.sheer(0.53), sd * h.half(0.53)], [L * 0.11 - 0.2, mh, 0], 0.014, 0.012, hex("#5c5140"), 4);
    pole(S.m, at(h, 0.99, 1, 1), [L * 0.11 - 0.2, mh, 0], 0.014, 0.012, hex("#5c5140"), 4);
  }
  return finish(S, cloth.pos.length ? [cloth.done()] : []);
};

/** A coil of rope lying flat. */
export function coil(S: Site, c: V3, r: number, col: V3) {
  if (S.detail === 0) return;
  const n = S.detail === 2 ? 44 : 12,
    turns = S.detail === 2 ? 4 : 1,
    p = (i: number): V3 => {
      const a = (i / n) * turns * 6.283,
        k = r * (1 - 0.16 * ((i / n) * turns % 2));
      return [c[0] + Math.cos(a) * k, c[1] + 0.02 + 0.022 * (i / n) * turns, c[2] + Math.sin(a) * k];
    };
  for (let i = 0; i < n; i++) pole(S.m, p(i), p(i + 1), S.detail === 2 ? 0.018 : 0.045, S.detail === 2 ? 0.018 : 0.045, tone(col, 0.8 + 0.3 * S.R()), 4);
}

/** A round wicker basket, woven in bands over stakes. */
export function basket(S: Site, c: V3, r: number, h: number, full = true) {
  const col = hex("#8a7350"),
    n = S.detail === 2 ? 14 : 7,
    k = S.detail === 2 ? 7 : 2,
    p = (i: number, j: number, o = 0): V3 => {
      const a = (i / n) * 6.283,
        q = r * (0.78 + 0.22 * (j / k)) + o;
      return [c[0] + Math.cos(a) * q, c[1] + (h * j) / k, c[2] + Math.sin(a) * q];
    };
  for (let j = 0; j < k; j++)
    for (let i = 0; i < n; i++) {
      const o = (i + j) % 2 ? 0.012 : 0, // over one stake, under the next
        a = ((i + 0.5) / n) * 6.283,
        out: V3 = norm([Math.cos(a), 0.1, Math.sin(a)]),
        cc = tone(col, (o ? 1.08 : 0.8) * (0.9 + 0.2 * S.R()));
      face(S.m, [p(i, j, o), p(i + 1, j, o), p(i + 1, j + 1, o), p(i, j + 1, o)], out, cc);
      if (!full) face(S.m, [p(i, j, -0.01), p(i + 1, j, -0.01), p(i + 1, j + 1, -0.01), p(i, j + 1, -0.01)], mul(out, -1), tone(cc, 0.6));
    }
  for (let i = 0; i < n; i++) beam(S.m, p(i, k), p(i + 1, k), 0.035, 0.035, tone(col, 0.95));
  if (!full) return;
  // the catch: small silver fish lying every way
  const m = S.detail === 2 ? 26 : 6;
  for (let i = 0; i < m; i++) {
    const a = S.R() * 6.283,
      q = Math.sqrt(S.R()) * r * 0.8,
      f = S.R() * 6.283,
      l = S.detail === 2 ? 0.09 : 0.15,
      d: V3 = [Math.cos(f) * l, 0.02 * (S.R() - 0.5), Math.sin(f) * l],
      s: V3 = [-Math.sin(f) * l * 0.26, 0, Math.cos(f) * l * 0.26],
      o: V3 = [c[0] + Math.cos(a) * q, c[1] + h * 0.93 + 0.05 * (1 - q / r) + 0.02 * S.R(), c[2] + Math.sin(a) * q],
      cc = mix(hex("#8c979c"), hex("#4d5a63"), S.R());
    face(S.m, [add(o, d), add(o, s), sub(o, d), sub(o, s)], norm([S.R() - 0.5, 1, S.R() - 0.5]), [cc, tone(cc, 1.25), cc, tone(cc, 0.7)]);
  }
}
