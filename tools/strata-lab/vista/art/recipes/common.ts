// Pieces the recipes share: the mark unit, branching wood, clusters of leaf blobs.
import { M } from "../../../../../engine/strata/world";
import { type Form, type V3, rng } from "../kit";

/** The width of marks (lips, shadows, rims, ink) in a drawing H px tall: big drawings are shrunk by
 * whole rows and columns, so their marks are drawn in proportion, a pixel at 64 px. */
export const unitFor = (H: number) => Math.max(1, Math.round(H / 64));
export const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** A limb from a to b bowed upward by `bow` (a share of its length) in two tubes, tapering. */
export function limb(f: Form, a: V3, b: V3, ra: number, rb: number, bow: number, m: number = M.WOOD) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
    mid = lerp3(a, b, 0.45);
  mid[1] += bow * L;
  const rm = (ra + rb) / 2;
  f.tube(a, mid, ra, rm, m);
  f.tube(mid, b, rm, rb, m);
}

/** A cluster of `n` blobs of radius about r, within `spread` of c, lit with group g. */
export function cluster(
  f: Form,
  c: V3,
  n: number,
  r: number,
  spread: number,
  g: number,
  seed: number,
  o: { ragged?: number; flat?: number; m?: number; bumps?: number; tufts?: number } = {},
) {
  const R = rng(seed);
  for (let k = 0; k < n; k++) {
    // The first at the centre; the rest around it, the upper ones a little bigger.
    const a = R() * Math.PI * 2,
      d = k === 0 ? 0 : spread * (0.45 + 0.55 * Math.sqrt(R())),
      x = c[0] + Math.cos(a) * d,
      y = c[1] + Math.sin(a) * d * 0.75,
      z = c[2] + (R() - 0.3) * spread * 0.8,
      rr = r * (0.75 + 0.4 * R()) * (1 + 0.15 * Math.sin(a));
    f.blob([x, y, z], [rr * 1.12, rr * (o.flat ?? 0.88), rr], o.m ?? M.LEAF, { group: g, ragged: o.ragged ?? 0.12, seed: seed * 31 + k, bumps: o.bumps });
    // Tufts on its front and upper side: smaller clusters on the cluster, each with its own lip.
    for (let t = 0; t < (o.tufts ?? 0); t++) {
      const ta = Math.PI * (0.15 + 0.9 * R()),
        tr = rr * (0.38 + 0.12 * R()),
        td = rr * (0.35 + 0.45 * R());
      f.blob([x + Math.cos(ta) * td, y + Math.sin(ta) * td * 0.8, z + rr * 0.55], [tr * 1.15, tr * 0.85, tr * 0.8], o.m ?? M.LEAF, { group: g, ragged: 0.1, seed: seed * 53 + k * 7 + t, bumps: o.bumps });
    }
  }
}
