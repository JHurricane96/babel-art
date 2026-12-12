// Trees made of simple forms and good materials: a crown of a few overlapping ellipsoids (or a cone
// for a conifer) wearing a foliage material, on a tapered trunk wearing bark. The shapes stay plain;
// the detail is the materials (see materials.ts), lit by one sun.
//
//   npx tsx tools/strata-lab/vista/art/studio/mtrees.ts OUT.png [--h=96] [--scale=4]
import { png } from "../../harness/lib.mjs";
import { MATS, RAMPS, SUN, type V3, cells, dot, hex, norm, value3 } from "./materials";

type Prim =
  | { k: "ell"; c: V3; r: V3; mat: string; leafy?: boolean }
  | { k: "cone"; x: number; y0: number; y1: number; r0: number; mat: string; tiers?: number }
  | { k: "trunk"; x0: number; x1: number; y0: number; y1: number; r0: number; r1: number; mat: string };

const rng = (seed: number) => {
  let s = seed * 9301 + 49297;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
};

/** An oak: a short, stout trunk under a broad crown of a big mass and lumps round its upper rim. */
export function oak(H: number, seed: number): Prim[] {
  const R = rng(seed),
    lean = (R() - 0.5) * 0.12 * H,
    cy = (0.56 + 0.08 * R()) * H,
    rx = (0.34 + 0.14 * R()) * H,
    ry = (0.24 + 0.08 * R()) * H,
    tw = (0.06 + 0.025 * R()) * H,
    fork = cy - ry * 0.75,
    prims: Prim[] = [{ k: "trunk", x0: 0, x1: lean, y0: 0, y1: fork, r0: tw, r1: tw * 0.75, mat: "bark" }];
  // The trunk forks into two or three limbs that climb into the crown.
  const limbs = 2 + Math.floor(R() * 2);
  for (let i = 0; i < limbs; i++) {
    const a = (i / (limbs - 1) - 0.5) * 1.3 + (R() - 0.5) * 0.3;
    prims.push({ k: "trunk", x0: lean, x1: lean + Math.sin(a) * rx * 0.55, y0: fork - tw * 0.3, y1: fork + ry * 0.9, r0: tw * 0.62, r1: tw * 0.3, mat: "bark" });
  }
  prims.push({ k: "ell", c: [lean, cy, 0], r: [rx, ry, rx * 0.8], mat: "foliage", leafy: true });
  const n = 4 + Math.floor(R() * 4);
  for (let i = 0; i < n; i++) {
    // Lumps round the upper rim and sides, uneven in size and spacing: no two crowns alike.
    const a = Math.PI * (-0.1 + 1.2 * (i + R() * 0.8) / n),
      s = (0.3 + 0.35 * R()) * ry;
    prims.push({ k: "ell", c: [lean + Math.cos(a) * rx * 0.72, cy + Math.sin(a) * ry * 0.72, (R() - 0.3) * rx * 0.3], r: [s * 1.25, s, s * 1.1], mat: "foliage", leafy: true });
  }
  return prims;
}

/** A spruce: a narrow cone, its edge drooping in tiers, on a short trunk. */
export function spruce(H: number, seed: number): Prim[] {
  const R = rng(seed);
  return [
    { k: "trunk", x0: 0, x1: 0, y0: 0, y1: 0.2 * H, r0: 0.035 * H, r1: 0.025 * H, mat: "bark" },
    { k: "cone", x: 0, y0: 0.07 * H, y1: H, r0: (0.24 + 0.04 * R()) * H, mat: "needles", tiers: 6 + Math.floor(R() * 3) },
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
          const t = Math.sqrt(1 - Math.min(1, u * u + v * v)),
            z = P.c[2] + P.r[2] * t;
          if (z > best) (best = z), (n = norm([u / P.r[0], v / P.r[1], t / P.r[2]])), (hit = idx);
        } else if (P.k === "cone") {
          if (py < P.y0 || py > P.y1) return;
          const f = (P.y1 - py) / (P.y1 - P.y0);
          // Tiers: the edge drooping out and back up again, wandering a little.
          const tier = P.tiers ? ((f * P.tiers + 0.3 * value3(px * 0.2, py * 0.1, 0, seed)) % 1) : 1,
            // (Each tier's edge reaching out at its foot, tucked in under the tier above.)
            r = P.r0 * f * (0.68 + 0.32 * tier ** 0.7) * (0.92 + 0.16 * value3(px * 0.5, py * 0.5, 1, seed));
          if (Math.abs(px - P.x) >= r) return;
          const dx = px - P.x,
            z = Math.sqrt(r * r - dx * dx);
          // Each tier: its upper face turned to the sky (lit), its drooping foot turned down (dark).
          const up = tier < 0.65 ? 0.9 : tier < 0.85 ? 0.1 : -0.9;
          if (z > best) (best = z), (n = norm([dx / r, P.r0 / (P.y1 - P.y0) + up, z / r])), (hit = idx);
        } else {
          if (py < P.y0 || py > P.y1) return;
          const f = (py - P.y0) / (P.y1 - P.y0),
            cx = P.x0 + (P.x1 - P.x0) * f,
            // A flared foot.
            r = (P.r0 + (P.r1 - P.r0) * f) * (1 + 0.35 * Math.max(0, 1 - f * 8) ** 2),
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
      const tex = P.mat === "foliage" ? 0.6 : 1;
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
      }
      shade[y * W + x] = Math.max(1, Math.min(7, Math.round(l * 6.2 + m.nudge * amt + 0.5)));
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
  return { shade: res, which };
}

if (process.argv[1]?.endsWith("mtrees.ts")) {
  const args = process.argv.slice(2),
    outFile = args.find((a) => !a.startsWith("--")) ?? "/tmp/mtrees.png",
    H = Number(args.find((a) => a.startsWith("--h="))?.split("=")[1] ?? 96),
    S = Number(args.find((a) => a.startsWith("--scale="))?.split("=")[1] ?? 4),
    trees = [oak(H, 1), oak(H, 2), oak(H, 3), spruce(H, 1), spruce(H, 2)],
    cw = Math.round(H * 1.0) + 4,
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
