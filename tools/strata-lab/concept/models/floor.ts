// What a wood has besides its living trees: a dead one still standing, a fallen stem, a stump,
// ferns, and the shrubs under the canopy. A flat forest with only trees in it is the dull frame;
// these are what is "going on" at eye height.
//
// All take `detail` 0, 1 or 2 like the trees.

import type { Model } from "./types";
import { Mesh, type Limb, type V3, UP, along, at, clamp, cross, hex, lerp, mix, norm, rng, smooth, tone, tube } from "./mesh";
import { type Leafage, barkLook, branch, flat, growth, hash, jit, num, pad, stem, stemLimb } from "./tree";

const WOOD = hex("#a69c8c"), // weathered, barkless
  HEART = hex("#8a6a4a"),
  SAP = hex("#cdb48a"), // a fresh break or cut
  DEADBARK = hex("#54463c");

/** A bracket fungus: a shelf standing out from dead wood. */
function bracket(m: Mesh, R: () => number, p: V3, out: V3, r: number) {
  const side = cross(UP, out),
    top = R() < 0.5 ? hex("#b9743a") : hex("#8c7a5e"),
    rimC = hex("#e6dcc0");
  const c = m.v(along(p, out, r * 0.3, UP, r * 0.16), top, UP, 0, 1),
    u = m.v(along(p, out, r * 0.2, UP, -r * 0.3), tone(rimC, 0.8), [0, -1, 0], 0, 0.6);
  const rim: number[] = [];
  const n = 5;
  for (let j = 0; j <= n; j++) {
    const a = (j / n - 0.5) * Math.PI,
      q = along(p, out, r * Math.cos(a) * (0.85 + 0.3 * R()), side, r * Math.sin(a));
    rim.push(m.v(q, rimC, norm(along(UP, out, 0.5 * Math.cos(a), side, 0.5 * Math.sin(a))), 0, 1));
  }
  for (let j = 0; j < n; j++) {
    m.tri(c, rim[j], rim[j + 1]);
    m.tri(u, rim[j + 1], rim[j]);
  }
}

/** Dead wood's surface: bark still on in patches (more of it low down), silvered wood where it has fallen. */
function deadSurface(seed: number, sides: number, H: number, bare: (p: V3) => number, kind: "plates" | "fissured" = "plates") {
  const look = barkLook(kind, seed, H, [0, 0, 0], sides);
  return {
    relief: look.relief,
    colour: (k: number, p: V3, along1: number): V3 => {
      const patch = hash(seed + 3, k, Math.floor(along1 / 1.1 + hash(seed, k, 5) * 3));
      if (patch > bare(p)) return look.colour(DEADBARK, k, p);
      const grain = hash(seed, k, Math.floor(along1 / 0.35));
      return tone(mix(WOOD, HEART, grain * 0.25), 0.9 + 0.2 * grain);
    },
  };
}

/**
 * A dead conifer still standing: the top snapped off, the bark going, the stubs of its limbs, and
 * brackets on the stem. `age` sets its size; `broken` (0.15 to 0.95) is how much of its height is left.
 */
export const snag: Model = (seed, P) => {
  const R = rng(seed),
    Rb = rng(seed + 5),
    age = clamp(num(P, "age", 0.7), 0.1, 1),
    detail = clamp(Math.round(num(P, "detail", 1)), 0, 2);
  const H = 34 * growth(age) * (0.9 + 0.2 * R()),
    r0 = H * lerp(0.008, 0.0135, age),
    st = stem(R, H, r0, { lean: 0.02 + 0.06 * R(), wob: 0.006, taper: 1.05, sway: 0.04 }),
    brk = clamp(num(P, "broken", 0.35 + 0.45 * R()), 0.15, 0.95),
    top = brk * H;
  const bark = new Mesh("bark"),
    fungi = new Mesh("solid");
  const sides = [5, 7, 12][detail];
  const ts: number[] = [];
  for (let y = 0.5; y < top; y += detail === 2 ? 0.5 : top / (detail === 1 ? 8 : 4)) ts.push(y / H);
  ts.push(brk);
  const surf = deadSurface(seed, sides, H, (p) => 0.12 + 0.8 * smooth(0.5, top * 0.8, p[1]));
  const sl = stemLimb(st, ts);
  tube(bark, sl, sides, (_i, k, p) => surf.colour(k, p, p[1]), {
    lobes: (i) => (i <= 1 ? 0.2 : i === 2 ? 0.06 : 0),
    relief: detail === 2 ? surf.relief : undefined,
    capColour: tone(HEART, 0.55),
    capRim: tone(WOOD, 0.8),
    open: 0.9,
  });
  // the break: splinters standing up from the rim
  const rt = st.rad(brk),
    ct = st.pos(brk);
  const nSh = detail === 0 ? 2 : 3 + Math.floor(R() * 3);
  for (let i = 0; i < nSh; i++) {
    const az = R() * 6.283,
      q = along(ct, flat(az), rt * 0.55),
      h = rt * (1.2 + 2.5 * R());
    const sh: Limb = { p: [along(q, UP, -rt), along(q, UP, h * 0.4), along(q, [flat(az)[0] * 0.2, 1, flat(az)[2] * 0.2], h)], r: [rt * 0.42, rt * 0.3, 0.004], w: [0, 0, 0] };
    tube(bark, sh, 4, (ii) => (ii === 2 ? mix(WOOD, SAP, 0.4) : tone(WOOD, 0.85)), { open: 1 });
  }
  // what is left of its limbs
  const nL = detail === 0 ? 3 : Math.round(3 + 9 * brk * (0.5 + R()));
  for (let i = 0; i < nL; i++) {
    const t = lerp(0.22 * brk, brk * 0.97, R()),
      L = (0.5 + 3.5 * R() * R()) * Math.min(1, H / 22),
      az = R() * 6.283,
      lb = branch(R, st.pos(t), az, -0.15 + (R() - 0.5) * 0.6, L, { bend: -0.5 * R(), tipUp: 0, curl: (R() - 0.5) * 0.8, r0: Math.min(st.rad(t) * 0.35, 0.02 + L * 0.02), r1: 0.012, w0: 0, flex: 0.05, segs: detail === 0 ? 2 : 4, floor: 0.3 });
    tube(bark, lb, detail === 2 ? 4 : 3, () => jit(WOOD, Rb, 0.1), { open: 0.9 });
    if (detail > 0 && L > 1.2 && R() < 0.6) {
      const q = at(lb, 0.4 + 0.3 * R()),
        l2 = branch(R, q.p, az + (R() < 0.5 ? -1 : 1) * (0.6 + 0.5 * R()), 0.2 * (R() - 0.5), L * (0.25 + 0.3 * R()), { bend: -0.3, tipUp: 0, curl: 0, r0: q.r * 0.7, r1: 0.008, w0: 0, flex: 0.05, segs: 2, floor: 0.3 });
      tube(bark, l2, 3, () => jit(WOOD, Rb, 0.1), { open: 0.9 });
    }
  }
  if (detail > 0) {
    const n = 2 + Math.floor(R() * 5),
      az0 = R() * 6.283;
    for (let i = 0; i < n; i++) {
      const y = 0.4 + R() * Math.min(5, top * 0.6),
        az = az0 + (R() - 0.5) * 1.2,
        out = flat(az);
      bracket(fungi, R, along(st.pos(y / H), out, st.rad(y / H) * 0.9), out, 0.1 + 0.2 * R());
    }
  }
  return [bark.done(detail === 2), fungi.done()];
};

/**
 * A fallen stem, lying along x and sunk a little into the ground: moss along its top, bark going,
 * limb stubs, brackets on its side, and (`roots`: 1, or by seed) the root plate it tore up.
 * `length` and `girth` (the radius) in metres, by seed if not given.
 */
export const log: Model = (seed, P) => {
  const R = rng(seed),
    Rb = rng(seed + 5),
    detail = clamp(Math.round(num(P, "detail", 1)), 0, 2);
  const L = num(P, "length", 5 + 7 * R()),
    r = num(P, "girth", 0.18 + 0.22 * R()),
    roots = num(P, "roots", R() < 0.5 ? 1 : 0) > 0.5;
  const bark = new Mesh("bark"),
    fungi = new Mesh("solid");
  const n = [3, 6, Math.max(8, Math.round(L / 0.6))][detail],
    sides = [6, 8, 12][detail],
    ph = R() * 6.283,
    cy = (x: number) => r * (0.55 + 0.25 * (x / L + 0.5)) + 0.05 * Math.sin(x * 0.9 + ph),
    cz = (x: number) => 0.12 * Math.sin(x * 0.5 + ph * 2),
    rad = (x: number) => r * lerp(1.08, 0.62, x / L + 0.5);
  const l: Limb = { p: [], r: [], w: [] };
  for (let i = 0; i <= n; i++) {
    const x = -L / 2 + (L * i) / n;
    l.p.push([x, cy(x), cz(x)]);
    l.r.push(rad(x));
    l.w.push(0);
  }
  const moss = hex("#465e2a"),
    surf = deadSurface(seed, sides, L, () => 0.55, "plates");
  tube(
    bark,
    l,
    sides,
    (_i, k, p) => {
      const up = (p[1] - cy(p[0])) / rad(p[0]),
        m = smooth(0.25, 0.9, up) * (hash(seed + 11, Math.floor(p[0] / 0.9), k) > 0.45 ? 1 : 0.25),
        c = surf.colour(k, p, p[0] + L);
      return mix(c, jit(moss, Rb, 0.1), clamp(m) * 0.8);
    },
    { capColour: tone(HEART, 0.7), capRim: SAP, capStart: true, relief: detail === 2 ? (i, k, p) => 1 + (hash(seed, k, Math.floor((p[0] + L) / 0.5)) - 0.5) * 0.1 : undefined, open: 0.9 },
  );
  // the root plate, at the thick end
  if (roots) {
    const c: V3 = [-L / 2, cy(-L / 2), cz(-L / 2)],
      nr = detail === 0 ? 4 : 7 + Math.floor(R() * 3),
      earth = hex("#4a3a2c");
    for (let i = 0; i < nr; i++) {
      const a = (i / nr) * 6.283 + R() * 0.5,
        dir = norm([-0.35 - 0.3 * R(), Math.sin(a), Math.cos(a)]),
        Lr = r * (2.2 + 2.2 * R());
      const rt: Limb = { p: [c, along(c, dir, Lr * 0.5, [-1, 0, 0], 0.1), along(c, dir, Lr, [(R() - 0.5) * 0.6, 0, 0], Lr * 0.4)], r: [r * 0.5, r * 0.26, 0.01], w: [0, 0, 0] };
      tube(bark, rt, detail === 2 ? 5 : 3, (ii) => (ii === 0 ? DEADBARK : jit(mix(DEADBARK, earth, 0.6), Rb, 0.1)), { open: 0.8 });
    }
  }
  if (detail > 0) {
    // limb stubs, and brackets along the side
    const ns = 2 + Math.floor(R() * 4);
    for (let i = 0; i < ns; i++) {
      const x = lerp(-L * 0.25, L * 0.45, R()),
        az = R() * 6.283,
        el = 0.5 + 0.9 * R(),
        lb = branch(R, [x, cy(x), cz(x)], az, el, 0.3 + 0.9 * R(), { bend: -0.2, tipUp: 0, curl: 0, r0: rad(x) * 0.3, r1: 0.015, w0: 0, flex: 0.03, segs: 2 });
      tube(bark, lb, 3, () => jit(WOOD, Rb, 0.1), { open: 1 });
    }
    const nf = 2 + Math.floor(R() * 6),
      sd = R() < 0.5 ? -1 : 1,
      x0 = lerp(-L * 0.3, L * 0.2, R());
    for (let i = 0; i < nf; i++) {
      const x = x0 + (R() - 0.3) * 1.6,
        out: V3 = [0, 0, sd];
      if (Math.abs(x) > L / 2 - 0.3) continue;
      bracket(fungi, R, [x, cy(x) + rad(x) * (R() - 0.3) * 0.6, cz(x) + sd * rad(x) * 0.9], out, 0.08 + 0.16 * R());
    }
  }
  return [bark.done(detail === 2), fungi.done()];
};

/** A stump: `girth` (radius) and `height` in metres; `cut` 1 for a sawn top, 0 for a broken one. */
export const stump: Model = (seed, P) => {
  const R = rng(seed),
    Rb = rng(seed + 5),
    detail = clamp(Math.round(num(P, "detail", 1)), 0, 2);
  const r = num(P, "girth", 0.22 + 0.3 * R()),
    h = num(P, "height", 0.3 + 0.7 * R()),
    cut = num(P, "cut", R() < 0.5 ? 1 : 0) > 0.5;
  const bark = new Mesh("bark");
  const sides = [6, 8, 12][detail],
    moss = hex("#587030"),
    look = barkLook("plates", seed, 20, [0, 0, 0], sides),
    mossAz = R() * 6.283;
  const l: Limb = { p: [[0, -0.4, 0], [0, 0, 0], [0, Math.min(0.2, h * 0.4), 0], [0, h * 0.75, 0], [0, h, 0]], r: [r * 1.9, r * 1.5, r * 1.15, r, r * 0.97], w: [0, 0, 0, 0, 0] };
  tube(
    bark,
    l,
    sides,
    (_i, k, p) => {
      const facing = 0.5 + 0.5 * Math.cos((k / sides) * 6.283 - mossAz),
        m = clamp(facing * 1.2 - 0.2) * (0.5 + 0.5 * smooth(0, h, p[1]));
      return mix(look.colour(DEADBARK, k, p), jit(moss, Rb, 0.08), m * 0.8);
    },
    { lobes: (i) => (i <= 1 ? 0.25 : i === 2 ? 0.1 : 0), relief: detail === 2 ? look.relief : undefined, capColour: cut ? HEART : tone(HEART, 0.5), capRim: cut ? SAP : tone(WOOD, 0.75), open: 0.9 },
  );
  if (!cut) {
    const n = detail === 0 ? 2 : 3 + Math.floor(R() * 3);
    for (let i = 0; i < n; i++) {
      const az = R() * 6.283,
        q = along([0, h, 0], flat(az), r * 0.6),
        hh = r * (0.35 + 0.9 * R());
      tube(bark, { p: [along(q, UP, -r * 0.5), along(q, UP, hh * 0.4), along(q, UP, hh)], r: [r * 0.36, r * 0.24, 0.004], w: [0, 0, 0] }, 4, (ii) => (ii === 2 ? mix(WOOD, SAP, 0.35) : tone(WOOD, 0.8)), { open: 1 });
    }
  }
  return [bark.done(detail === 2)];
};

/**
 * A fern: fronds rising from one crown and arching over, each cut into pinnae along its edge.
 * `size` is a frond's length in metres (by seed, 0.8 to 1.6); `season` 0 is summer green, 1 the
 * rust of autumn bracken.
 */
export const fern: Model = (seed, P) => {
  const R = rng(seed),
    detail = clamp(Math.round(num(P, "detail", 1)), 0, 2);
  const size = num(P, "size", 0.8 + 0.8 * R()),
    season = clamp(num(P, "season", 0));
  const fol = new Mesh("foliage");
  const green = hex("#4f7d34"),
    rust = hex("#a0652a"),
    base = mix(green, rust, season),
    light = mix(hex("#86a84a"), hex("#c98f3e"), season);
  const nF = [5, 8, 11][detail] + Math.floor(R() * 3),
    segs = [3, 5, 9][detail];
  for (let f = 0; f < nF; f++) {
    const az = f * 2.39996 + (R() - 0.5) * 0.6,
      el0 = 1.2 - 0.55 * R(),
      arch = 1.0 + 0.6 * R(),
      Lf = size * (0.7 + 0.5 * R()),
      W = Lf * (0.17 + 0.06 * R()),
      c = jit(base, R, 0.1);
    let p: V3 = along([0, 0.03, 0], flat(az), 0.03);
    let prev: number[] | null = null;
    for (let j = 0; j <= segs; j++) {
      const s = j / segs,
        el = el0 - arch * Math.pow(s, 1.25),
        t: V3 = [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)],
        S = flat(az + Math.PI / 2),
        U = norm(cross(S, t)),
        // pinnae: the edge goes in and out
        tooth = detail === 2 ? (j % 2 ? 1 : 0.62) : 0.9,
        w = W * smooth(0.04, 0.3, s) * (1 - 0.97 * Math.pow(smooth(0.4, 1, s), 1.2)) * tooth,
        col = mix(tone(c, 0.82), mix(c, light, 0.6), s),
        nn = norm(along([0, 0.5, 0], U[1] < 0 ? [-U[0], -U[1], -U[2]] : U, 0.7, flat(az), 0.25)),
        wind = 0.25 + 0.75 * s,
        up: V3 = U[1] < 0 ? [-U[0], -U[1], -U[2]] : U;
      if (j === segs) {
        const tip = fol.v(p, mix(c, light, 0.8), nn, 1, 1);
        if (prev) {
          fol.tri(prev[0], prev[1], tip);
          fol.tri(prev[1], prev[2], tip);
        }
        break;
      }
      const row = [fol.v(along(p, S, -w, up, -w * 0.3), col, nn, wind, 0.9), fol.v(along(p, up, 0.012), mix(col, light, 0.25), nn, wind, 0.8), fol.v(along(p, S, w, up, -w * 0.3), col, nn, wind, 0.9)];
      if (prev) {
        fol.quad(prev[0], prev[1], row[1], row[0]);
        fol.quad(prev[1], prev[2], row[2], row[1]);
      }
      prev = row;
      p = along(p, t, Lf / segs);
      if (p[1] < 0.05) p = [p[0], 0.05, p[2]];
    }
  }
  return [fol.done()];
};

/**
 * An understory shrub: thin stems fanning from one stool and arching out, leaves in small pads.
 * `size` 0 to 1 (0.8 m to 3.2 m tall; default 0.5); `leaf` a colour as "#rrggbb" (default a
 * hazel's green), so one recipe serves several kinds.
 */
export const shrub: Model = (seed, P) => {
  const R = rng(seed),
    Rf = rng(seed * 7919 + 13),
    Rb = rng(seed + 5),
    detail = clamp(Math.round(num(P, "detail", 1)), 0, 2);
  const size = clamp(num(P, "size", 0.5)),
    h = lerp(0.8, 3.2, size) * (0.85 + 0.3 * R()),
    leaf = hex(typeof P.leaf === "string" && P.leaf.startsWith("#") ? P.leaf : "#4f7a35"),
    col: Leafage = { top: mix(leaf, hex("#9ab850"), 0.45), mid: leaf, under: tone(leaf, 0.7), pale: mix(leaf, hex("#c9d6a0"), 0.5) },
    wood = hex("#4a3c32");
  const bark = new Mesh("bark"),
    fol = new Mesh("foliage");
  const nStem = Math.max(3, Math.round(lerp(4, 9, size) * [0.5, 0.8, 1][detail])),
    crown: V3 = [0, h * 0.55, 0];
  const leafPad = (p: V3, t: V3, w: number, k: number) => {
    const a = clamp(0.2 * h * (0.7 + 0.6 * Rf()), 0.2, 0.8) * k * [1.6, 1.25, 1][detail];
    pad(fol, Rf, p, Math.abs(t[1]) > 0.95 ? flat(Rf() * 6.283) : t, a, a * (0.75 + 0.25 * Rf()), a * 0.5, { droop: 0.6, col, crown, wind: clamp(w + 0.05), open: 0.9, leaves: [0, 3, 7][detail], leaf: [0, 0.26, 0.17][detail] * (0.7 + 0.2 * h), hang: 0.25, sides: detail === 2 ? 7 : 5 });
  };
  for (let i = 0; i < nStem; i++) {
    const az = (i / nStem) * 6.283 + (R() - 0.5) * 0.8,
      el = 1.3 - 0.5 * R(),
      L = h * (0.9 + 0.35 * R()),
      lb = branch(R, along([0, -0.1, 0], flat(az), 0.06 + 0.12 * R()), az, el, L, { bend: -(0.35 + 0.55 * R()), tipUp: 0, curl: (R() - 0.5) * 0.8, r0: 0.012 + 0.012 * h, r1: 0.004, w0: 0, flex: 0.9, segs: detail === 0 ? 2 : 4, floor: 0.15 });
    tube(bark, lb, detail === 2 ? 4 : 3, () => jit(wood, Rb, 0.1), { open: 0.7 });
    const e = at(lb, 1);
    leafPad(e.p, e.t, e.w, 1);
    const nT = detail === 0 ? 1 : 2 + Math.floor(R() * 3);
    for (let j = 0; j < nT; j++) {
      const q = at(lb, 0.35 + (0.55 * (j + R())) / nT),
        a2 = az + (j % 2 ? 1 : -1) * (0.7 + 0.6 * R()),
        L2 = L * (0.2 + 0.25 * R()),
        l2 = branch(R, q.p, a2, 0.5 + 0.5 * R(), L2, { bend: -0.5, tipUp: 0, curl: 0, r0: Math.min(q.r * 0.7, 0.012), r1: 0.003, w0: q.w, flex: 0.5, segs: 2, floor: 0.15 });
      if (detail === 2) tube(bark, l2, 3, () => jit(wood, Rb, 0.1), { open: 0.7 });
      const e2 = at(l2, 1);
      leafPad(e2.p, e2.t, e2.w, 0.85);
      if (detail === 2) leafPad(along(q.p, UP, 0.05), q.t, q.w, 0.7);
    }
  }
  return [bark.done(), fol.done()];
};
