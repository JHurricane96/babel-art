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
MATS.foliagePoplar = finer(1.6); // small leaves, darker than a birch's
RAMPS.foliagePoplar = ["#0f2230", "#183a3b", "#25543d", "#3b6e3d", "#5a883f", "#80a24a", "#adbd6d"]; // pine: needle tufts
RAMPS.foliagePine = RAMPS.needles;

type Prim =
  | { k: "ell"; c: V3; r: V3; mat: string; leafy?: boolean }
  | { k: "cone"; x: number; y0: number; y1: number; r0: number; mat: string; tiers?: number }
  | { k: "trunk"; x0: number; x1: number; y0: number; y1: number; r0: number; r1: number; mat: string; flare?: number };

const rng = (seed: number) => {
  let s = seed * 9301 + 49297;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
};

/** An oak: a short, stout trunk under a broad crown of a big mass and lumps round its upper rim. */
export function oak(H: number, seed: number): Prim[] {
  const R = rng(seed),
    // (No two alike in build: lean, how low the crown sits, how wide, how thick the trunk.)
    lean = (R() - 0.5) * 0.22 * H,
    // (An oak: short and stout, the crown wider than the tree is tall, low on the trunk.)
    cy = (0.46 + 0.12 * R()) * H,
    rx = (0.34 + 0.2 * R()) * H,
    ry = (0.26 + 0.1 * R()) * H,
    tw = (0.06 + 0.035 * R()) * H,
    fork = cy - ry * (0.55 + 0.3 * R()),
    tint = ["foliage", "foliageWarm", "foliageCool"][Math.floor(R() * 3)],
    prims: Prim[] = [{ k: "trunk", x0: 0, x1: lean, y0: 0, y1: fork, r0: tw, r1: tw * 0.66, mat: "bark", flare: 0.7 }];
  // The crown: three to five big clusters round the top of the trunk, overlapping but with gaps,
  // each its own volume; a limb from the fork to each, seen in the gaps between them.
  const n = 3 + Math.floor(R() * 3),
    clusters: { c: V3; r: number }[] = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1),
      // (Spread round from one side, down a little lower on the sides, so the underside is ragged.)
      a = Math.PI * (1.05 - 1.1 * t) + (R() - 0.5) * 0.45,
      d = 0.55 + 0.2 * R(),
      // (Big enough to overlap its neighbours: a crown, not balls on sticks.)
      r = (0.5 + 0.16 * R()) * ry * (i === Math.floor(n / 2) ? 1.2 : 1) * (n <= 3 ? 1.12 : 1);
    clusters.push({ c: [lean + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d * 0.9 - ry * 0.1, (R() - 0.5) * rx * 0.4], r });
  }
  // Each limb leaves the trunk at its own height (lower for the outer ones), thicker for a bigger
  // cluster, tapering as it climbs.
  for (const k of clusters) {
    const out = Math.abs(k.c[0] - lean) / rx,
      y0 = fork - tw * (0.2 + 1.6 * out * R()),
      f = Math.max(0, Math.min(1, y0 / fork));
    prims.push({ k: "trunk", x0: lean * f, x1: k.c[0], y0, y1: k.c[1], r0: tw * (0.35 + 0.5 * (k.r / ry)), r1: tw * 0.22, mat: "bark" });
  }
  for (const k of clusters) {
    prims.push({ k: "ell", c: k.c, r: [k.r * 1.3, k.r, k.r * 1.1], mat: tint, leafy: true });
    // Two smaller lumps on its rim, so its outline isn't one smooth oval.
    for (let j = 0; j < 2; j++) {
      const a = R() * Math.PI * 2,
        s2 = k.r * (0.45 + 0.2 * R());
      prims.push({ k: "ell", c: [k.c[0] + Math.cos(a) * k.r * 0.95, k.c[1] + Math.sin(a) * k.r * 0.7, k.c[2] + k.r * 0.2], r: [s2 * 1.2, s2, s2], mat: tint, leafy: true });
    }
  }
  return prims;
}

/** A spruce: a narrow cone, its edge drooping in tiers, on a short trunk. */
export function spruce(H: number, seed: number): Prim[] {
  const R = rng(seed);
  // (No two alike: some slim, some broad, some shorter; the lowest tiers set higher on some.)
  return [
    { k: "trunk", x0: 0, x1: 0, y0: 0, y1: (0.15 + 0.12 * R()) * H, r0: 0.035 * H, r1: 0.025 * H, mat: "bark", flare: 0.5 },
    { k: "cone", x: 0, y0: (0.05 + 0.1 * R()) * H, y1: (0.85 + 0.15 * R()) * H, r0: (0.17 + 0.15 * R()) * H, mat: "needles", tiers: 5 + Math.floor(R() * 6) },
  ];
}

/** Crown clusters joined by limbs to a trunk: shared by the broadleaves. */
function crown(prims: Prim[], R: () => number, o: { tx: number; fork: number; tw: number; ks: { c: V3; r: V3 }[]; mat: string; lumps: number; bark: string }) {
  for (const k of o.ks) {
    const y0 = o.fork - o.tw * (0.2 + 1.4 * R()) * Math.min(1, Math.abs(k.c[0] - o.tx) / (o.tw * 4));
    prims.push({ k: "trunk", x0: o.tx, x1: k.c[0], y0, y1: k.c[1], r0: o.tw * 0.55, r1: o.tw * 0.2, mat: o.bark });
  }
  for (const k of o.ks) {
    prims.push({ k: "ell", c: k.c, r: k.r, mat: o.mat, leafy: true });
    for (let j = 0; j < o.lumps; j++) {
      const a = R() * Math.PI * 2,
        s2 = k.r[1] * (0.45 + 0.2 * R());
      prims.push({ k: "ell", c: [k.c[0] + Math.cos(a) * k.r[0] * 0.8, k.c[1] + Math.sin(a) * k.r[1] * 0.75, k.c[2] + k.r[2] * 0.2], r: [s2 * 1.2, s2, s2], mat: o.mat, leafy: true });
    }
  }
}

/** A birch: a slender white trunk, slightly leaning, under a light, loose, open crown of small clumps. */
export function birch(H: number, seed: number): Prim[] {
  const R = rng(seed),
    lean = (R() - 0.5) * 0.16 * H,
    tw = (0.028 + 0.01 * R()) * H,
    top = (0.94 + 0.05 * R()) * H,
    base = (0.3 + 0.1 * R()) * H,
    prims: Prim[] = [{ k: "trunk", x0: 0, x1: lean, y0: 0, y1: top - 0.08 * H, r0: tw, r1: tw * 0.35, mat: "birch", flare: 0.4 }],
    ks: { c: V3; r: V3 }[] = [];
  // Many small clumps up a narrow oval, loosely: the sky shows between them.
  const n = 10 + Math.floor(R() * 5);
  for (let i = 0; i < n; i++) {
    const t = (i + R() * 0.8) / n,
      y = base + (top - base) * (0.12 + 0.76 * t),
      half = Math.sin(Math.PI * (0.15 + 0.85 * t)) * (0.2 + 0.05 * R()) * H,
      x = lean * (y / top) + (R() < 0.5 + Math.sign(lean) * 0.2 ? 1 : -1) * half * (0.3 + 0.75 * R()),
      r = (0.055 + 0.035 * R()) * H;
    // (Birch twigs hang: each clump a little longer than tall, drooping at its outer end.)
    ks.push({ c: [x, y, (R() - 0.5) * 0.15 * H], r: [r * 1.35, r * 0.85, r] });
  }
  crown(prims, R, { tx: lean * 0.5, fork: base + 0.05 * H, tw: tw * 0.9, ks, mat: "foliageLight", lumps: 0, bark: "birch" });
  return prims;
}

/** A beech: a smooth grey trunk, taller than an oak's, under a tall, dense, rounded crown. */
export function beech(H: number, seed: number): Prim[] {
  const R = rng(seed),
    tw = (0.042 + 0.012 * R()) * H,
    fork = (0.3 + 0.06 * R()) * H,
    cy = (0.56 + 0.1 * R()) * H,
    rx = (0.24 + 0.18 * R()) * H,
    ry = (0.28 + 0.1 * R()) * H,
    prims: Prim[] = [{ k: "trunk", x0: 0, x1: 0, y0: 0, y1: fork + 0.05 * H, r0: tw, r1: tw * 0.7, mat: "beech", flare: 0.35 }],
    ks: { c: V3; r: V3 }[] = [];
  // A big mass and clusters round it, close together: one crown, its outline lumpy, not puffs.
  const off = (R() - 0.5) * 0.12 * H;
  ks.push({ c: [off, cy, 0], r: [rx * 0.8, ry * 0.8, rx * 0.6] });
  const n = 5 + Math.floor(R() * 3);
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (1.12 - 1.24 * (i / (n - 1))) + (R() - 0.5) * 0.3,
      r = (0.36 + 0.1 * R()) * ry;
    ks.push({ c: [off + Math.cos(a) * rx * (0.5 + 0.25 * R()), cy + Math.sin(a) * ry * (0.45 + 0.3 * R()) - 0.04 * H, rx * 0.15], r: [r * 1.2, r, r] });
  }
  crown(prims, R, { tx: 0, fork, tw, ks, mat: "foliageDeep", lumps: 1, bark: "beech" });
  return prims;
}

/** A Scots pine: a tall bare trunk, orange up high, under a high, flat-topped crown of a few flat shelves. */
export function pine(H: number, seed: number): Prim[] {
  const R = rng(seed),
    lean = (R() < 0.5 ? -1 : 1) * (0.06 + 0.14 * R()) * H,
    tw = (0.035 + 0.012 * R()) * H,
    top = (0.86 + 0.12 * R()) * H,
    base = (0.45 + 0.17 * R()) * H,
    // (A pine's trunk is never ruled straight: it bends once, part way up.)
    kneeY = (0.35 + 0.2 * R()) * H,
    kneeX = -lean * (0.2 + 0.3 * R()),
    prims: Prim[] = [
      { k: "trunk", x0: 0, x1: kneeX, y0: 0, y1: kneeY + tw, r0: tw, r1: tw * 0.8, mat: "pine", flare: 0.5 },
      { k: "trunk", x0: kneeX, x1: lean, y0: kneeY, y1: top - 0.1 * H, r0: tw * 0.8, r1: tw * 0.5, mat: "pine" },
    ],
    ks: { c: V3; r: V3 }[] = [];
  const along = (y: number) => (y < kneeY ? (kneeX * y) / kneeY : kneeX + ((lean - kneeX) * (y - kneeY)) / (top - 0.1 * H - kneeY));
  // Flat shelves, each off to one side of the trunk, the top one widest and flattest.
  const n = 2 + Math.floor(R() * 3);
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 1 : i / (n - 1),
      y = base + (top - base - 0.06 * H) * t,
      w = (0.13 + 0.07 * R() + 0.06 * t) * H,
      side = i === n - 1 ? Math.sign(lean) * 0.05 * H : (R() < 0.5 ? 1 : -1) * (0.1 + 0.12 * R()) * H;
    ks.push({ c: [Math.min(Math.max(along(y), -1e9), 1e9) + side, y, (R() - 0.5) * 0.1 * H], r: [w, w * (0.36 + 0.1 * R()), w * 0.7] });
  }
  // Each pad on its own limb from the trunk below it, climbing out.
  for (const k of ks) {
    const y0 = k.c[1] - 0.06 * H;
    prims.push({ k: "trunk", x0: along(y0), x1: k.c[0], y0, y1: k.c[1] - k.r[1] * 0.3, r0: tw * 0.45, r1: tw * 0.25, mat: "pine" });
  }
  for (const k of ks) {
    prims.push({ k: "ell", c: k.c, r: k.r, mat: "foliagePine", leafy: true });
    for (let j = 0; j < 2; j++) {
      const a = R() * Math.PI * 2,
        s2 = k.r[1] * (0.6 + 0.2 * R());
      prims.push({ k: "ell", c: [k.c[0] + Math.cos(a) * k.r[0] * 0.7, k.c[1] + Math.sin(a) * k.r[1] * 0.5, k.c[2] + k.r[2] * 0.2], r: [s2 * 1.6, s2, s2], mat: "foliagePine", leafy: true });
    }
  }
  return prims;
}

/** A Lombardy poplar: a narrow column of upswept clumps, bottom to top. */
export function poplar(H: number, seed: number): Prim[] {
  const R = rng(seed),
    tw = (0.035 + 0.01 * R()) * H,
    w = (0.11 + 0.04 * R()) * H,
    prims: Prim[] = [{ k: "trunk", x0: 0, x1: 0, y0: 0, y1: 0.4 * H, r0: tw, r1: tw * 0.6, mat: "bark", flare: 0.5 }],
    ks: { c: V3; r: V3 }[] = [];
  const n = 11 + Math.floor(R() * 4);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1),
      y = (0.2 + 0.7 * t) * H,
      // (A flame: widest a third of the way up, tapering to a point.)
      half = w * Math.min(1, (t + 0.25) / 0.55) * (1 - t) ** 0.7 * 1.2 + 0.015 * H,
      r = half * (0.55 + 0.25 * R());
    ks.push({ c: [(i % 2 ? 1 : -1) * half * (0.25 + 0.3 * R()), y, (R() - 0.5) * w * 0.3], r: [r, r * 1.9, r] });
  }
  crown(prims, R, { tx: 0, fork: 0.25 * H, tw: tw * 0.7, ks, mat: "foliagePoplar", lumps: 1, bark: "bark" });
  return prims;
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
        } else if (P.k === "cone") {
          if (py < P.y0 || py > P.y1) return;
          const f = (P.y1 - py) / (P.y1 - P.y0);
          // Tiers: the edge drooping out and back up again, wandering a little.
          const tier = P.tiers ? ((f * P.tiers + 0.3 * value3(px * 0.2, py * 0.1, 0, seed) + 0.35 * value3(Math.floor(f * P.tiers) * 7.7, 0, 3, seed)) % 1) : 1,
            // (Each tier's edge reaching out at its foot, tucked in under the tier above.)
            // (Each tier its own reach on each side: a spruce is never a ruled cone.)
            ti = Math.floor(f * (P.tiers ?? 1)),
            reachT = 0.82 + 0.3 * value3(ti * 3.1, Math.sign(px - P.x) * 5, 2, seed),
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
      // The crown's underside, out of the sun and shaded by the crown above it.
      if (P.k === "ell") {
        const v = (py - P.c[1]) / P.r[1];
        if (v < -0.2) l -= 0.1 * Math.min(1, (-0.2 - v) / 0.6);
      }
      // The crown's shade on the trunk under it.
      if (P.k === "trunk") {
        const crown = prims.find((q) => q.k === "ell" || q.k === "cone");
        const under = crown ? (crown.k === "ell" ? crown.c[1] - crown.r[1] : crown.y0) : 1e9;
        const reach = 0.18 * Hh;
        if (py > under - reach) l -= 0.4 * Math.min(1, (py - (under - reach)) / reach);
        // The foot, in the grass and its own shadow.
        if (P.flare) l -= 0.22 * Math.max(0, 1 - py / (P.r0 * 1.6));
      }
      // (Foliage clumps: their three tones hold everywhere but in the deepest shade.)
      const nudge = P.mat.startsWith("foliage") ? m.nudge * (form < 0.35 ? 0.5 : 1) : m.nudge * amt;
      shade[y * W + x] = Math.max(1, Math.min(7, Math.round(l * 6.2 + nudge + 0.5)));
      which[y * W + x] = hit;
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
