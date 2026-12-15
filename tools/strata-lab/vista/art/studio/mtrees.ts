// Trees made of simple forms and good materials: a crown of a few overlapping ellipsoids (or a cone
// for a conifer) wearing a foliage material, on a tapered trunk wearing bark. The shapes stay plain;
// the detail is the materials (see materials.ts), lit by one sun.
//
//   npx tsx tools/strata-lab/vista/art/studio/mtrees.ts OUT.png [--h=96] [--scale=4]
import { png } from "../../harness/lib.mjs";
import { MATS, RAMPS, SUN, type V3, cells, dot, hex, norm, value3 } from "./materials";

// Individual trees a little warmer or cooler than others.
MATS.foliageWarm = MATS.foliage;
MATS.foliageCool = MATS.foliage;
RAMPS.foliageWarm = ["#13232d", "#1d3b37", "#2d5438", "#486e37", "#6a8a38", "#93a647", "#c2c370"];
RAMPS.foliageCool = ["#0b1f33", "#11343f", "#1b4c45", "#2f6745", "#4c8145", "#719c4e", "#a2ba72"];
// Other species' leaves: the same clumps, their own colour, some finer.
const finer = (k: number) => (p: V3, n: V3, s: number) => MATS.foliage([p[0] * k, p[1] * k, p[2] * k], n, s);
MATS.foliageLight = finer(1.5); // birch, poplar: small leaves, fine and light
MATS.foliageDeep = MATS.foliage; // beech
MATS.foliagePine = finer(1.3);
MATS.foliagePoplar = finer(0.95); // small leaves, darker than a birch's
RAMPS.foliagePoplar = ["#0f2230", "#183a3b", "#25543d", "#3b6e3d", "#5a883f", "#80a24a", "#adbd6d"]; // pine: needle tufts
// (Pine needles: cooler and bluer than any broadleaf.)
RAMPS.foliagePine = ["#0a1c2a", "#10303a", "#184640", "#255c48", "#387352", "#558c5f", "#7fa878"];
// (Oak: deep, a little olive.)
RAMPS.foliageOak = ["#101f24", "#18332f", "#244a31", "#365f2f", "#4f7631", "#718f3c", "#9aa95e"];
MATS.foliageOak = MATS.foliage;

type Prim =
  | { k: "ell"; c: V3; r: V3; mat: string; leafy?: boolean }
  // A spray: a shelf of leaves on a twig, reaching out to one side, drooping at its tip, its edge in
  // tufts; lit on top, dark underneath. `env` is the crown it belongs to, for the crown's own light.
  | { k: "pad"; b: V3; side: number; L: number; h: number; rise: number; droop: number; mat: string; env: { c: V3; r: V3 }; lobe?: { c: V3; r: V3 }; ew?: number }
  // The crown's dark inside, seen through the gaps between sprays.
  | { k: "core"; c: V3; r: V3; mat: string }
  | { k: "cone"; x: number; y0: number; y1: number; r0: number; mat: string; tiers?: number }
  | { k: "trunk"; x0: number; x1: number; y0: number; y1: number; r0: number; r1: number; mat: string; flare?: number };

const rng = (seed: number) => {
  let s = seed * 9301 + 49297;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
};

/** A spruce: a narrow cone, its edge drooping in tiers, on a short trunk. */
export function spruce(H: number, seed: number): Prim[] {
  const R = rng(seed);
  // (No two alike: some slim, some broad, some shorter; the lowest tiers set higher on some.)
  return [
    { k: "trunk", x0: 0, x1: 0, y0: 0, y1: (0.15 + 0.12 * R()) * H, r0: 0.035 * H, r1: 0.025 * H, mat: "bark", flare: 0.5 },
    { k: "cone", x: 0, y0: (0.05 + 0.1 * R()) * H, y1: (0.85 + 0.15 * R()) * H, r0: (0.17 + 0.15 * R()) * H, mat: "needles", tiers: 5 + Math.floor(R() * 6) },
  ];
}

type Crown = {
  c: V3; // centre of the crown
  r: V3; // its half-sizes
  n: number; // sprays
  L: [number, number]; // spray length range
  h: [number, number]; // spray thickness range
  rise: number; // how a spray climbs as it reaches out (negative: hangs)
  droop: number; // how its tip falls
  mat: string;
  bark: string;
  tx: number; // trunk top
  fork: number;
  tw: number; // trunk radius at the fork
  limbs: number;
  core?: boolean;
  spread?: number; // 0..1: how much the sprays reach out of the envelope
  skew?: number; // -1..1: one side of the crown reaching further than the other
  cross?: number; // 0..1: how far from the axis sprays may still point either way
  limbW?: number; // limb thickness, times tw
  envW?: number; // how much the crown's own volume sets a spray's light (default 0.55)
  flame?: boolean; // a flame-shaped envelope: widest a third of the way up, tapering to a point
  lobes?: boolean; // group the sprays into big clumps, one at each limb's end and one on top
};

/** A crown of sprays: limbs from the fork, twigs from the limbs, a spray on each twig. */
function padCrown(R: () => number, o: Crown): Prim[] {
  const prims: Prim[] = [],
    env = { c: o.c, r: o.r };
  // Limbs: from the fork up and out to points half way to the crown's edge.
  const tips: V3[] = [];
  for (let i = 0; i < o.limbs; i++) {
    const t = o.limbs === 1 ? 0.5 : i / (o.limbs - 1),
      a = Math.PI * (0.92 - 0.84 * t) + (R() - 0.5) * 0.3,
      d = 0.55 + 0.25 * R(),
      tip: V3 = [o.c[0] + Math.cos(a) * o.r[0] * d, o.c[1] + Math.sin(a) * o.r[1] * d, (R() - 0.5) * o.r[2] * 0.4];
    tips.push(tip);
    prims.push({ k: "trunk", x0: o.tx, x1: tip[0], y0: o.fork - o.tw * R(), y1: tip[1], r0: o.tw * 0.6 * (o.limbW ?? 1), r1: o.tw * 0.28 * (o.limbW ?? 1), mat: o.bark });
  }
  // Clumps: one round each limb's end, one crowning the top; each lit as its own mass, with shade
  // between them.
  const lobes: { c: V3; r: V3 }[] = [];
  if (o.lobes) {
    for (const t of tips) {
      // (Pulled in toward the middle so clumps overlap into one crown and stay inside its outline.)
      const k = 0.5 + 0.15 * R(),
        cx = o.c[0] + (t[0] - o.c[0]) * 0.72,
        cy = o.c[1] + (t[1] - o.c[1]) * 0.72;
      lobes.push({ c: [cx, cy, t[2] + o.r[2] * 0.2], r: [o.r[0] * k, o.r[1] * k * 1.05, o.r[2] * k] });
    }
    const k = 0.5 + 0.1 * R();
    lobes.push({ c: [o.c[0] + (R() - 0.5) * o.r[0] * 0.3, o.c[1] + o.r[1] * 0.35, o.r[2] * 0.25], r: [o.r[0] * k, o.r[1] * k, o.r[2] * k] });
  }
  // (No dark slab inside: the middle is filled by more sprays further back, in the crown's shade.)
  const back = o.core ? Math.round(o.n * 0.45) : 0,
    nFront = Math.round(o.n * (lobes.length ? 1.3 : 1));
  // Sprays: scattered through the envelope, each reaching outward from the middle, on a twig from
  // the nearest limb tip.
  for (let i = 0; i < nFront + back; i++) {
    const inner = i >= nFront,
      lobe = !inner && lobes.length ? lobes[Math.floor(R() * lobes.length)] : undefined,
      E = lobe ?? env,
      a = Math.PI * 2 * R(),
      rr = inner ? 0.75 * Math.sqrt(R()) : Math.sqrt(R()),
      vy = Math.sin(a) * rr,
      flameW = o.flame ? Math.min(1, (vy + 1) / 0.55) * ((1 - vy) / 1.35) ** 0.85 * 1.15 : 1,
      x = E.c[0] + Math.cos(a) * E.r[0] * rr * flameW * (1 + (lobe ? 0 : (o.skew ?? 0)) * Math.sign(Math.cos(a))),
      y = E.c[1] + vy * E.r[1],
      side = Math.abs(x - E.c[0]) < E.r[0] * (o.cross ?? 0.12) * R() * 2 ? (R() < 0.5 ? -1 : 1) : Math.sign(x - E.c[0]),
      // (Sprays at the rim are shorter and hang more: the outline tucks under, no shards stick out.)
      rim = Math.max(0, (rr - 0.7) / 0.3),
      L = (o.L[0] + (o.L[1] - o.L[0]) * R()) * (0.75 + 0.4 * rr) * (1 - 0.4 * rim),
      h = o.h[0] + (o.h[1] - o.h[0]) * R(),
      // (The spray's middle sits on the sampled point: its base is half a length back toward the trunk.)
      bx = x - side * L * (0.55 - 0.35 * (o.spread ?? 0.5)),
      // (Outer sprays in front, inner ones behind: the crown is round.)
      z = inner ? -o.r[2] * (0.3 + 0.4 * R()) : (lobe ? lobe.c[2] : 0) + E.r[2] * (Math.sqrt(Math.max(0, 1 - rr * rr)) * (R() < 0.75 ? 1 : -0.6) + (R() - 0.5) * 0.3),
      b: V3 = [bx, y, z];
    let near = tips[0];
    for (const t of tips) if (Math.hypot(t[0] - bx, t[1] - y) < Math.hypot(near[0] - bx, near[1] - y)) near = t;
    // (Twigs inside the crown read as wire: only the lowest sprays, out below the mass, show theirs.)
    if (!inner && y < o.c[1] - o.r[1] * 0.45) {
      prims.push({ k: "trunk", x0: near[0], x1: bx, y0: Math.min(near[1], y), y1: Math.max(near[1], y) + 0.01, r0: o.tw * 0.18, r1: o.tw * 0.12, mat: o.bark });
      // (A trunk prim runs bottom to top; flip the ends when the twig climbs downward.)
      if (near[1] > y) {
        const tw = prims[prims.length - 1] as Extract<Prim, { k: "trunk" }>;
        [tw.x0, tw.x1] = [bx, near[0]];
      }
    }
    prims.push({ k: "pad", b, side, L, h, rise: o.rise + (R() - 0.5) * 0.2, droop: o.droop * (0.7 + 0.6 * R()) * (1 + 0.8 * rim), mat: o.mat, env, lobe, ew: o.envW });
  }
  return prims;
}

/** An oak: a short, stout trunk; heavy limbs reaching out more than up; a broad crown of wide, level sprays. */
export function oak(H: number, seed: number): Prim[] {
  const R = rng(seed),
    lean = (R() - 0.5) * 0.12 * H,
    tw = (0.065 + 0.025 * R()) * H,
    fork = (0.26 + 0.08 * R()) * H,
    rx = (0.4 + 0.12 * R()) * H,
    ry = (0.26 + 0.06 * R()) * H,
    cy = fork + ry * (0.95 + 0.2 * R()),
    tint = ["foliageOak", "foliageOak", "foliageWarm"][Math.floor(R() * 3)];
  return [
    { k: "trunk", x0: 0, x1: lean, y0: 0, y1: fork + tw, r0: tw, r1: tw * 0.7, mat: "bark", flare: 0.7 },
    ...padCrown(R, { c: [lean, cy, 0], r: [rx, ry, rx * 0.7], n: 80 + Math.floor(R() * 20), L: [0.12 * H, 0.2 * H], h: [0.035 * H, 0.055 * H], rise: 0.1, droop: 0.35, mat: tint, bark: "bark", tx: lean, fork, tw: tw * 0.8, limbs: 3 + Math.floor(R() * 2), core: true, spread: 0.6, skew: (R() - 0.5) * 0.4, lobes: true }),
  ];
}

/** A birch: a slender white trunk (often two), an open crown of small sprays hanging from fine twigs. */
export function birch(H: number, seed: number): Prim[] {
  const R = rng(seed),
    lean = (R() - 0.5) * 0.2 * H,
    tw = (0.038 + 0.012 * R()) * H,
    fork = (0.28 + 0.18 * R()) * H,
    ry = ((0.95 - fork / H) / 2) * (0.92 + 0.08 * R()) * H,
    rx = (0.16 + 0.11 * R()) * H,
    prims: Prim[] = [{ k: "trunk", x0: 0, x1: lean, y0: 0, y1: fork + ry * 1.7, r0: tw, r1: tw * 0.3, mat: "birch", flare: 0.6 }];
  // (Birches often grow in twos from one foot: a thinner stem leaning away, with its own crown.)
  if (R() < 0.5) {
    const l2 = -Math.sign(lean || 1) * (0.12 + 0.1 * R()) * H,
      top2 = (0.7 + 0.15 * R()) * H;
    prims.push({ k: "trunk", x0: tw * 0.3, x1: l2, y0: 0, y1: top2, r0: tw * 0.75, r1: tw * 0.3, mat: "birch" });
    prims.push(...padCrown(R, { c: [l2 * 0.85, top2 - ry * 0.55, -rx * 0.3], r: [rx * 0.6, ry * 0.6, rx * 0.5], n: 35, L: [0.06 * H, 0.1 * H], h: [0.02 * H, 0.03 * H], rise: -0.05, droop: 0.6, mat: "foliageLight", bark: "birch", tx: l2 * 0.6, fork: top2 * 0.6, tw: tw * 0.6, limbs: 2, core: true, spread: 0.8 }));
  }
  prims.push(...padCrown(R, { c: [lean, fork + ry * 1.3, 0], r: [rx, ry, rx * 0.7], n: Math.round((70 + 30 * R()) * (rx / (0.22 * H))), L: [0.07 * H, 0.11 * H], h: [0.022 * H, 0.032 * H], rise: -0.05 - 0.15 * R(), droop: 0.45 + 0.4 * R(), mat: "foliageLight", bark: "birch", tx: lean * 0.6, fork, tw: tw * 0.8, limbs: 3, core: true, spread: 0.8, skew: (R() - 0.5) * 0.6, lobes: true, limbW: 1.4 }));
  return prims;
}

/** A beech: a smooth grey trunk; a tall, dense, domed crown of layered sprays, the lowest sweeping down. */
export function beech(H: number, seed: number): Prim[] {
  const R = rng(seed),
    tw = (0.042 + 0.012 * R()) * H,
    fork = (0.26 + 0.08 * R()) * H,
    // (Three habits: tall and domed, wide and spreading, or with long sweeping lower boughs.)
    habit = Math.floor(R() * 2),
    rx = [0.25, 0.42, 0.34][habit] * (0.92 + 0.16 * R()) * H,
    ry = [0.37, 0.25, 0.31][habit] * (0.92 + 0.16 * R()) * H,
    off = (R() - 0.5) * 0.12 * H;
  return [
    { k: "trunk", x0: 0, x1: off, y0: 0, y1: fork + tw, r0: tw, r1: tw * 0.7, mat: "beech", flare: 0.65 },
    ...padCrown(R, { c: [off, Math.min(fork + ry * (habit === 2 ? 0.85 : 1.05), 0.95 * H - ry), 0], r: [rx, ry, rx * 0.7], n: Math.round((90 + 20 * R()) * Math.sqrt((rx * ry) / (0.1 * H * H))), L: [0.11 * H, 0.17 * H], h: [0.03 * H, 0.045 * H], rise: habit === 2 ? -0.15 : 0.02, droop: habit === 2 ? 1.0 : 0.5, mat: "foliageDeep", bark: "beech", tx: off, fork, tw: tw * 0.8, limbs: 3 + Math.floor(R() * 3), core: true, spread: 0.5, skew: (R() - 0.5) * 0.6, lobes: true }),
  ];
}

/** A Scots pine: a tall bare trunk, orange up high, bending once; a few flat sprays high up on limbs. */
export function pine(H: number, seed: number): Prim[] {
  const R = rng(seed),
    lean = (R() < 0.5 ? -1 : 1) * (0.06 + 0.14 * R()) * H,
    tw = (0.035 + 0.012 * R()) * H,
    top = (0.86 + 0.12 * R()) * H,
    kneeY = (0.35 + 0.2 * R()) * H,
    kneeX = -lean * (0.2 + 0.3 * R()),
    prims: Prim[] = [
      { k: "trunk", x0: 0, x1: kneeX, y0: 0, y1: kneeY + tw, r0: tw * 1.1, r1: tw * 0.8, mat: "pine", flare: 0.6 },
      { k: "trunk", x0: kneeX, x1: lean, y0: kneeY, y1: top - 0.1 * H, r0: tw * 0.78, r1: tw * 0.32, mat: "pine" },
    ];
  // Two to four flat shelves, each a cluster of sprays round a limb tip.
  const shelves = 3 + Math.floor(R() * 3),
    start = R() < 0.5 ? 0 : 1;
  for (let i = 0; i < shelves; i++) {
    const t = shelves === 1 ? 1 : i / (shelves - 1),
      y = top - 0.06 * H - (1 - t) * (0.13 + 0.05 * R()) * H * (shelves - 1),
      along = y < kneeY ? (kneeX * y) / kneeY : kneeX + ((lean - kneeX) * (y - kneeY)) / (top - 0.1 * H - kneeY),
      side = i === shelves - 1 ? 0 : (i + start) % 2 ? 1 : -1,
      w = (0.09 + 0.05 * R() + 0.05 * t) * H,
      cx = along + side * (0.08 + 0.08 * R()) * H,
      // (A bough from the trunk out to the shelf, rising: seen under it.)
      sy = w * (0.36 + 0.12 * R()),
      by = y - sy - (0.06 + 0.06 * R()) * H,
      bAlong = by < kneeY ? (kneeX * by) / kneeY : kneeX + ((lean - kneeX) * (by - kneeY)) / (top - 0.1 * H - kneeY);
    if (side) prims.push({ k: "trunk", x0: bAlong, x1: cx, y0: by, y1: y, r0: tw * 0.6, r1: tw * 0.4, mat: "pine" });
    // (Each shelf a low cushion, not a plate: domed on top, its sprays drooping at the rim.)
    prims.push(...padCrown(R, { c: [cx, y, 0], r: [w, sy, w * 0.6], n: 26 + Math.floor(R() * 8), L: [0.06 * H, 0.1 * H], h: [0.026 * H, 0.036 * H], rise: 0.1, droop: 0.45, mat: "foliagePine", bark: "pine", tx: cx, fork: y - 0.03 * H, tw: tw * 0.55, limbs: 3, core: true, spread: 0.55, skew: (R() - 0.5) * 0.5, limbW: 0.001 }));
  }
  return prims;
}

/** A Lombardy poplar: a narrow flame of short sprays sweeping upward, close to the trunk. */
export function poplar(H: number, seed: number): Prim[] {
  const R = rng(seed),
    tw = (0.035 + 0.01 * R()) * H,
    rx = (0.12 + 0.05 * R()) * H,
    ry = (0.36 + 0.05 * R()) * H,
    lean = (R() - 0.5) * 0.08 * H;
  return [
    { k: "trunk", x0: 0, x1: lean * 0.4, y0: 0, y1: 0.4 * H, r0: tw, r1: tw * 0.6, mat: "bark", flare: 0.5 },
    ...padCrown(R, { c: [lean * 0.5, 0.95 * H - ry, 0], r: [rx, ry, rx * 1.1], n: Math.round((170 + 30 * R()) * (rx / (0.11 * H))), L: [0.045 * H, 0.07 * H], h: [0.03 * H, 0.04 * H], rise: 0.9, droop: 0.2, flame: true, mat: "foliagePoplar", bark: "bark", tx: 0, fork: 0.2 * H, tw: tw * 0.7, limbs: 4, core: false, spread: 0.2, cross: 1.5, limbW: 0.001, envW: 0.8, skew: (R() - 0.5) * 0.4 }),
  ];
}

/** Light a scene of forms in its materials; returns shade indices and which material each pixel is. */
export function draw(prims: Prim[], W: number, Hh: number, seed: number) {
  const shade = new Uint8Array(W * Hh),
    which = new Int16Array(W * Hh).fill(-1),
    ox = W / 2;
  for (let y = 0; y < Hh; y++)
    for (let x = 0; x < W; x++) {
      const px = x + 0.5 - ox,
        py = Hh - (y + 0.5);
      let best = -1e9,
        n: V3 = [0, 0, 1],
        hit = -1;
      prims.forEach((P, idx) => {
        if (P.k === "ell") {
          const u = (px - P.c[0]) / P.r[0],
            v = (py - P.c[1]) / P.r[1];
          let e = u * u + v * v;
          // A leafy edge: the outline wanders by leaf clusters, not a smooth curve.
          if (P.leafy) {
            const c = cells([px / 6, py / 5.5, 0], seed + idx);
            e += (c.f1 - 0.35) * 0.35 * Math.min(1, e * 1.2);
          }
          if (e >= 1) return;
          // Now and then the sky through the crown, near its rim.
          if (P.leafy && e > 0.55 && e < 0.9) {
            const hc = cells([px / 5, py / 5, 7], seed + idx * 3);
            if (hc.id > 0.88 && hc.f1 < 0.32) return;
          }
          const t = Math.sqrt(1 - Math.min(1, u * u + v * v)),
            z = P.c[2] + P.r[2] * t;
          if (z > best) (best = z), (n = norm([u / P.r[0], v / P.r[1], t / P.r[2]])), (hit = idx);
        } else if (P.k === "pad") {
          const sx = (px - P.b[0]) * P.side,
            ty = py - P.b[1];
          if (sx < -P.h * 0.4 || sx > P.L * 1.3) return;
          const q = Math.max(0, sx) / P.L,
            t = ty - (sx * P.rise - P.droop * P.L * q * q),
            sd = seed + idx * 13;
          // A ragged tip: the spray's reach varies across it, in fingers.
          const tipL = P.L * (0.78 + 0.4 * value3(t / 2.6, 3.3, 9, sd));
          if (sx > tipL) return;
          const qq = Math.min(1, Math.max(0, sx) / tipL),
            prof = Math.sin(Math.PI * (0.14 + 0.86 * qq)) ** 0.55,
            // Its edges in tufts, pointing out along the spray, and hanging below it.
            top = P.h * prof * (0.75 + 0.6 * value3(sx / 3.2, t / 6, 3, sd)),
            bot = P.h * 0.6 * prof * (0.55 + 0.9 * value3(sx / 2.8, t / 5, 5, sd));
          if (t > top || t < -bot) return;
          const f = (t + bot) / (top + bot),
            bulge = Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2)),
            z = P.b[2] + P.h * 0.8 * bulge;
          // Its top turned to the sky, its hanging underside turned down, its tip turned out.
          const ny = f > 0.55 ? 0.6 : f > 0.3 ? 0.05 : -1.3;
          if (z > best) (best = z), (n = norm([0.45 * P.side * qq, ny, 0.55 + 0.5 * bulge])), (hit = idx);
        } else if (P.k === "core") {
          const u = (px - P.c[0]) / P.r[0],
            v = (py - P.c[1]) / P.r[1],
            e = u * u + v * v + (value3(px / 3, py / 3, 4, seed) - 0.5) * 0.3;
          if (e >= 1) return;
          const z = P.c[2] + P.r[2] * Math.sqrt(Math.max(0, 1 - e));
          if (z > best) (best = z), (n = norm([u, v, 1])), (hit = idx);
        } else if (P.k === "cone") {
          if (py < P.y0 || py > P.y1) return;
          const f = (P.y1 - py) / (P.y1 - P.y0);
          // Tiers: the edge drooping out and back up again, wandering a little.
          const tier = P.tiers ? ((f * P.tiers + 0.3 * value3(px * 0.2, py * 0.1, 0, seed) + 0.35 * value3(Math.floor(f * P.tiers) * 7.7, 0, 3, seed)) % 1) : 1,
            // (Each tier's edge reaching out at its foot, tucked in under the tier above.)
            // (Each tier its own reach on each side: a spruce is never a ruled cone.)
            ti = Math.floor(f * (P.tiers ?? 1)),
            reachT = 0.75 + 0.45 * value3(ti * 3.1, Math.sign(px - P.x) * 5, 2, seed),
            r = P.r0 * f * (0.68 + 0.32 * tier ** 0.7) * reachT * (0.94 + 0.12 * value3(px * 0.5, py * 0.5, 1, seed));
          if (Math.abs(px - P.x) >= r) return;
          const dx = px - P.x,
            z = Math.sqrt(r * r - dx * dx);
          // Each tier: its upper face turned to the sky (lit), its drooping foot turned down (dark).
          const up = tier < 0.65 ? 0.3 : tier < 0.82 ? 0 : -1.6;
          if (z > best) (best = z), (n = norm([dx / r, P.r0 / (P.y1 - P.y0) + up, z / r])), (hit = idx);
        } else {
          if (py < P.y0 || py > P.y1) return;
          const f = (py - P.y0) / (P.y1 - P.y0),
            cx = P.x0 + (P.x1 - P.x0) * f,
            // A flared foot.
            r = (P.r0 + (P.r1 - P.r0) * f) * (1 + (P.flare ?? 0) * Math.max(0, 1 - (py - P.y0) / (P.r0 * 2.2)) ** 2),
            dx = px - cx;
          if (Math.abs(dx) >= r) return;
          const z = Math.sqrt(r * r - dx * dx) - 1000 * 0;
          // (A trunk is behind the foliage it enters.)
          const zz = z - 0.6 * r;
          if (zz > best) (best = zz), (n = norm([dx / r, 0, z / r])), (hit = idx);
        }
      });
      if (hit < 0) continue;
      const P = prims[hit],
        p: V3 = [px, py, best],
        m = MATS[P.mat](p, n, seed + hit),
        wrap = (d: number) => Math.pow(Math.max(0, (d + 0.35) / 1.35), 1.2),
        form = 0.22 + 0.78 * wrap(dot(n, SUN)),
        amt = 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, Math.max(0, form))),
        relief = 0.22 + 0.78 * wrap(dot(m.n, SUN));
      // Foliage: the masses' light first, the clusters' texture second.
      const tex = P.mat.startsWith("foliage") ? 0.6 : 1;
      let l = form + (relief - form) * amt * tex - m.ao * 0.28 * amt * tex;
      // A spray takes the light of the crown it is part of as much as its own: one mass, not a heap.
      if (P.k === "pad") {
        const E = P.env,
          u = (px - E.c[0]) / E.r[0],
          v = (py - E.c[1]) / E.r[1],
          w = Math.sqrt(Math.max(0, 1 - u * u - v * v)),
          en = norm([u / E.r[0], v / E.r[1], w / E.r[2]]),
          cf = 0.22 + 0.78 * wrap(dot(en, SUN));
        if (P.lobe) {
          const Lb = P.lobe,
            lu = (px - Lb.c[0]) / Lb.r[0],
            lv = (py - Lb.c[1]) / Lb.r[1],
            lw = Math.sqrt(Math.max(0, 1 - lu * lu - lv * lv)),
            lf = 0.22 + 0.78 * wrap(dot(norm([lu / Lb.r[0], lv / Lb.r[1], lw / Lb.r[2]]), SUN)),
            // (Where a clump meets the next, deep in the crease: shade.)
            crease = Math.max(0, Math.min(1, (lu * lu + lv * lv - 0.55) / 0.45));
          l = 0.2 * l + 0.55 * lf + 0.25 * cf - 0.26 * crease * (lv < 0.3 ? 1 : 0.4);
        } else l = (1 - (P.ew ?? 0.55)) * l + (P.ew ?? 0.55) * cf;
        // (Sprays deep in the crown, behind others, in its shade.)
        l -= 0.3 * Math.max(0, Math.min(1, -P.b[2] / (E.r[2] * 0.6)));
      }
      // The crown's inside: deep shade, barely any texture.
      if (P.k === "core") l = 0.2 + 0.16 * form;
      // The crown's underside, out of the sun and shaded by the crown above it.
      if (P.k === "ell") {
        const v = (py - P.c[1]) / P.r[1];
        if (v < -0.2) l -= 0.1 * Math.min(1, (-0.2 - v) / 0.6);
      }
      // The crown's shade on the trunk under it.
      if (P.k === "trunk") {
        // (Wood is round: its lit side and its shadow side split clearly.)
        l = 0.5 + (l - 0.5) * 1.35;
        const crown = prims.find((q) => q.k === "ell" || q.k === "cone" || q.k === "core" || q.k === "pad");
        const under = !crown ? 1e9 : crown.k === "ell" || crown.k === "core" ? crown.c[1] - crown.r[1] : crown.k === "cone" ? crown.y0 : crown.env.c[1] - crown.env.r[1];
        const reach = 0.18 * Hh;
        // (A pine's crown is thin and high: its upper trunk stays lit, the orange showing.)
        const dim = P.mat === "pine" ? 0.12 : 0.4;
        if (py > under - reach) l -= dim * Math.min(1, (py - (under - reach)) / reach);
        // Limbs inside the crown: in its deep shade, seen as dark shapes, not pale wire.
        if (!P.flare && P.y0 > 0 && P.mat !== "pine") l -= 0.25 * Math.min(1, Math.max(0, (py - under) / (0.08 * Hh)));
        // The foot, in the grass and its own shadow.
        if (P.flare) l -= 0.22 * Math.max(0, 1 - py / (P.r0 * 1.6));
      }
      // (Foliage clumps: their three tones hold everywhere but in the deepest shade.)
      // (The inside still leafy, just deep in shade: its clumps faint, not a flat hole.)
      const nudge = P.k === "core" ? Math.min(0, m.nudge) * 0.7 + Math.max(0, m.nudge) * 0.5 : P.mat.startsWith("foliage") ? m.nudge * (form < 0.35 ? 0.5 : 1) * (P.k === "pad" ? 0.6 : 1) : m.nudge * amt;
      shade[y * W + x] = Math.max(1, Math.min(7, Math.round(l * 6.2 + nudge + 0.5)));
      which[y * W + x] = hit;
    }
  // A clean outline: foliage edge pixels hanging on by one side go; notches one pixel wide fill in.
  for (let pass = 0; pass < 2; pass++) {
    const prev = shade.slice(),
      prevW = which.slice();
    for (let y = 1; y < Hh - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x,
          nb = [i - 1, i + 1, i - W, i + W],
          on = nb.filter((j) => prev[j]).length;
        if (prev[i] && prevW[i] >= 0 && prims[prevW[i]].k === "pad" && on <= 1) (shade[i] = 0), (which[i] = -1);
        else if (!prev[i] && on >= 3) {
          const j = nb.find((j) => prev[j] && prevW[j] >= 0 && prims[prevW[j]].k === "pad");
          if (j !== undefined) (shade[i] = prev[j]), (which[i] = prevW[j]);
        }
      }
  }
  // Lone pixels take their neighbours' shade.
  const res = shade.slice();
  for (let y = 1; y < Hh - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (!shade[i]) continue;
      const nb = [shade[i - 1], shade[i + 1], shade[i - W], shade[i + W]];
      if (nb.some((v) => !v) || nb.some((v) => v === shade[i])) continue;
      const counts = new Map<number, number>();
      for (const v of nb) counts.set(v, (counts.get(v) ?? 0) + 1);
      const [b, k] = [...counts].sort((a, c) => c[1] - a[1])[0];
      if (k >= 3) res[i] = b;
    }
  // Leaves: clusters, not speckle. A leaf pixel whose shade appears nowhere else among its eight
  // neighbours (of the same material) takes the shade most of them have.
  const out = res.slice();
  for (let y = 1; y < Hh - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (!res[i] || which[i] < 0 || !prims[which[i]].mat.startsWith("foliage")) continue;
      const counts = new Map<number, number>();
      let same = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const j = i + dy * W + dx;
          if (!res[j] || which[j] < 0 || prims[which[j]].mat !== prims[which[i]].mat) continue;
          if (res[j] === res[i]) same++;
          counts.set(res[j], (counts.get(res[j]) ?? 0) + 1);
        }
      if (same > 0 || !counts.size) continue;
      const [b, k] = [...counts].sort((a, c) => c[1] - a[1])[0];
      if (k >= 4) out[i] = b;
    }
  // Specks: a pixel whose material differs from at least 7 of its 8 neighbours, which share one
  // material, becomes that material (bark glimpsed through leaves reads as a stray dot).
  for (let y = 1; y < Hh - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (!out[i] || which[i] < 0) continue;
      const counts = new Map<string, number[]>();
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const j = i + dy * W + dx;
          if ((!dx && !dy) || !out[j] || which[j] < 0) continue;
          const m = prims[which[j]].mat;
          if (m === prims[which[i]].mat) continue;
          (counts.get(m) ?? counts.set(m, []).get(m)!).push(j);
        }
      for (const js of counts.values())
        if (js.length >= 7) {
          out[i] = out[js[0]];
          which[i] = which[js[0]];
        }
    }
  // One piece: any bit of foliage not joined to the tree (8-connected) is dropped, never left floating.
  const comp = new Int32Array(W * Hh).fill(-1),
    sizes: number[] = [];
  for (let i0 = 0; i0 < W * Hh; i0++) {
    if (!out[i0] || comp[i0] >= 0) continue;
    const id = sizes.length,
      stack = [i0];
    comp[i0] = id;
    let n = 0;
    while (stack.length) {
      const i = stack.pop()!,
        x = i % W,
        y = (i - x) / W;
      n++;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx,
            yy = y + dy,
            j = yy * W + xx;
          if (xx < 0 || yy < 0 || xx >= W || yy >= Hh || !out[j] || comp[j] >= 0) continue;
          comp[j] = id;
          stack.push(j);
        }
    }
    sizes.push(n);
  }
  const main = sizes.indexOf(Math.max(...sizes));
  for (let i = 0; i < W * Hh; i++) if (out[i] && comp[i] !== main) (out[i] = 0), (which[i] = -1);
  return { shade: out, which };
}

if (process.argv[1]?.endsWith("mtrees.ts")) {
  const args = process.argv.slice(2),
    outFile = args.find((a) => !a.startsWith("--")) ?? "/tmp/mtrees.png",
    H = Number(args.find((a) => a.startsWith("--h="))?.split("=")[1] ?? 96),
    S = Number(args.find((a) => a.startsWith("--scale="))?.split("=")[1] ?? 4),
    set = args.find((a) => a.startsWith("--set="))?.split("=")[1] ?? "species",
    trees =
      set === "species"
        ? [oak(H, 2), birch(H, 1), beech(H, 1), pine(H, 1), poplar(H, 1), spruce(H, 2)]
        : set === "more"
          ? [birch(H, 2), birch(H, 3), beech(H, 2), beech(H, 3), pine(H, 2), pine(H, 3), poplar(H, 2)]
          : [oak(H, 1), oak(H, 2), oak(H, 3), spruce(H, 1), spruce(H, 2), spruce(H, 5)],
    cw = Math.round(H * 1.6) + 4,
    ch = H + 6,
    W1 = cw * trees.length,
    Wt = W1 + 8 + W1 * S,
    Ht = ch * S,
    img = new Uint8ClampedArray(Wt * Ht * 4),
    bg = hex("#c4cbbb");
  for (let i = 0; i < Wt * Ht; i++) img.set([...bg, 255], i * 4);
  trees.forEach((prims, t) => {
    const { shade, which } = draw(prims, cw, ch - 2, 11 + t);
    for (let y = 0; y < ch - 2; y++)
      for (let x = 0; x < cw; x++) {
        const v = shade[y * cw + x];
        if (!v) continue;
        const c = [...hex(RAMPS[prims[which[y * cw + x]].mat][v - 1]), 255];
        img.set(c, (y * Wt + t * cw + x) * 4);
        for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) img.set(c, ((y * S + dy) * Wt + W1 + 8 + (t * cw + x) * S + dx) * 4);
      }
  });
  console.log(png(outFile, Wt, Ht, img, 1));
}
