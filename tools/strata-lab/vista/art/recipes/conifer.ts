// A conifer: a spire of drooping tiers, each tier a row of needle clusters, all lit together as one
// cone, so each tier's lip catches the light and throws a shadow on the tier below. Each seed: its
// own height to width, number of tiers, droop and gaps. The direction sets how slender and full.
import { M } from "../../../../../engine/strata/world";
import { Form, type V3, rng } from "../kit";
import { rampHex } from "../palette";
import { style } from "../style";
import { type BarkKind, barkMarks, barkTex } from "./bark";
import { cluster, limb, unitFor } from "./common";

/** Conifers by species: how wide, how many tiers, how far the tiers droop (spruce) or lift at the
 * tips (fir), how open (larch: thin tiers on bare branches). */
export interface Cone {
  wide: number;
  tiers: number;
  droop: number;
  lift: number;
  open: number;
  bark: BarkKind;
  leaf: string;
  wood: string;
}
export const CONES: Record<string, Cone> = {
  spruce: { wide: 0.22, tiers: 10, droop: 1.1, lift: 0, open: 0, bark: "plates", leaf: "#24402f", wood: "#4a3a2e" },
  fir: { wide: 0.18, tiers: 12, droop: 0.3, lift: 0.3, open: 0, bark: "smooth", leaf: "#2a4a3a", wood: "#4a3a30" },
  larch: { wide: 0.2, tiers: 11, droop: 0.7, lift: 0, open: 0.6, bark: "furrow", leaf: "#6a9a3c", wood: "#6a4a36" },
};

export function conifer(H: number, seed: number, o: { species?: string; leaf?: string; wood?: string } = {}) {
  const S = style(),
    sp = CONES[o.species ?? "spruce"] ?? CONES.spruce,
    { slender } = S.shape,
    open = Math.min(1, S.shape.open + sp.open),
    R = rng(seed * 13 + 5),
    f = Form.forHeight(H, 1.1),
    u = unitFor(H),
    W = (H * (sp.wide * (0.85 + 0.35 * R()))) / slender,
    base = H * (0.07 + 0.04 * R()),
    cone = f.group([0, H * 0.5, 0], [W * 1.05, H * 0.55, W], S.key === "b" ? 0.25 : 0.4, 0.5),
    tr = H * 0.028;
  f.minR = u * 1.5;
  f.tube([0, 0, 0], [0, H * 0.5, 0], tr, tr * 0.5, M.WOOD);
  // The leader: the stem goes on, thinning, right up to the tip (which it holds).
  f.tube([-tr * 1.5, 0, 0], [0, H * 0.05, 0], tr * 0.4, tr * 0.7, M.WOOD);
  // Each seed its own profile (straight-sided, or full in the middle), lean of the leader, and a
  // side that grew fuller (more light there once).
  const shape = 0.75 + 0.4 * R(),
    fuller = (R() - 0.5) * 0.5,
    leader = (R() - 0.5) * H * 0.04;
  const tiers = Math.round(sp.tiers + (S.key === "b" ? 2 : 0) + R() * 3 - open * 2),
    gap = (H * 0.9 - base) / tiers,
    bumps = u * (S.key === "b" ? 4.5 : 4),
    depth = S.key === "b" ? 0.45 : 0.4;
  for (let t = 0; t < tiers; t++) {
    const k = t / (tiers - 1),
      y = base + (H * 0.92 - base) * k ** 0.95,
      w = W * (1 - k) ** shape * (0.75 + 0.5 * R()) + H * 0.02,
      droop = gap * sp.droop * (0.9 + 0.5 * R()) * (1 - k * 0.5),
      // (Tiers thick enough to overlap the next: thin ones, gaps between, break into stripes when shrunk.)
      th = gap * (sp.lift ? 1.05 : S.key === "c" ? 0.8 : 0.9),
      // Clusters along the tier, from the trunk out to each side, hanging lower toward the tips.
      // (Clusters spaced by their own width, so the tips never stand apart.)
      m = Math.max(1, Math.ceil(w / (th * 1.05)));
    // Open species: the branch itself, out to the tier's tips, and some tiers thin.
    // Open species: the branch, along the same droop the tufts follow, so every tuft hangs on it.
    if (sp.open && y > H * 0.14)
      for (const sd of [-1, 1])
        for (let q = 0; q < 4; q++) {
          const s0 = q / 4,
            s1 = (q + 1) / 4,
            at = (t: number): V3 => [sd * t * w, y - droop * t ** 1.6 + gap * sp.lift * t ** 3, 0];
          // (Stopping short of the last tuft: no bare branch end past the green.)
          f.tube(at(s0 * 0.85), at(s1 * 0.85), tr * (0.4 - 0.25 * s0), tr * (0.4 - 0.25 * s1), M.WOOD);
        }
    for (let side = -1; side <= 1; side += 2)
      for (let j = 0; j <= m; j++) {
        // (Never the last: a branch's tip always carries a tuft, so no bare tips.)
        if (sp.open && j > 0 && j < m && R() < sp.open * 0.3) continue;
        // (No tufts where an open species has no branch to hang them on.)
        if (sp.open && y <= H * 0.14 && j > 0) continue;
        if (j === 0 && side > 0) continue;
        const s = j / m,
          x = side * s * w * (1 + side * fuller) + (R() - 0.5) * gap * 0.3 + leader * k * k,
          z = Math.sqrt(Math.max(0, 1 - s * s)) * w * 0.55 + (R() - 0.5) * w * 0.25,
          dy = -droop * s ** 1.6 + gap * sp.lift * s ** 3,
          rr = th * (0.85 + 0.3 * R()) * (1 - 0.25 * s);
        if (sp.open)
          // Open species: soft tufts hung on the branch itself (see below), not solid shelves.
          for (let q = 0; q < 3; q++)
            f.blob([side * s * w + (q - 1) * rr * 0.35, y + dy - rr * 0.25 * q, z * 0.4], [rr * 0.8, rr * 0.55, rr * 0.6], M.LEAF, { group: cone, ragged: 0.2, seed: seed * 7 + t * 31 + j * 5 + q, bumps: bumps * 0.7, bumpDepth: depth });
        else f.blob([x, y + dy, z], [rr * 1.45, rr * 0.8, rr], M.LEAF, { group: cone, ragged: 0.15, seed: seed * 7 + t * 31 + j * 2 + side, bumps, bumpDepth: depth });
      }
  }
  for (let q = 0; q < 4; q++) {
    const a = 0.5 + 0.12 * q,
      b = a + 0.12;
    f.tube([leader * a * a, H * a, 0], [leader * b * b, H * Math.min(0.97, b), 0], tr * (0.5 - 0.1 * q), tr * (0.4 - 0.1 * q), M.WOOD);
  }
  // The tip.
  // (Set down into the top tier: a tip on a bare neck of trunk comes and goes when shrunk.)
  f.blob([leader, H * 0.94, W * 0.05], [H * 0.038, H * 0.065, H * 0.035], M.LEAF, { group: cone });
  return f.draw(
    { [M.WOOD]: rampHex(o.wood ?? sp.wood), [M.LEAF]: rampHex(o.leaf ?? sp.leaf) },
    {
      seed,
      unit: u,
      smooth: [M.LEAF],
      marks: { [M.WOOD]: barkMarks(sp.bark, u, H) },
      shadows: Math.round(H * 0.12),
      tex: { [M.WOOD]: barkTex(sp.bark), [M.LEAF]: [{ scale: [5, 3], amp: 0.04, oct: 2 }] },
      tone: { [M.LEAF]: 0.05 },
      cavity: { [M.WOOD]: 1, [M.LEAF]: 1 },
      contact: [3, 0.12],
    },
  );
}

/** A pine: a tall bare trunk of orange plates, a few side limbs, and a flat-topped, broken crown of
 * needle clumps held out on its limbs, each seed its own height of crown and lean. */
export function pine(H: number, seed: number, o: { leaf?: string; wood?: string } = {}) {
  const S = style(),
    R = rng(seed * 17 + 3),
    f = Form.forHeight(H, 1.4),
    u = unitFor(H),
    lean = (R() - 0.5) * 0.12 * H,
    tr = H * 0.03 * (0.85 + 0.3 * R()),
    crownBase = H * (0.45 + 0.2 * R()),
    top: V3 = [lean, H * 0.9, 0],
    g = f.group([lean, (crownBase + H) / 2, 0], [H * 0.3, (H - crownBase) / 2 + H * 0.05, H * 0.25], 0.35, 0.5);
  f.minR = u * 1.5;
  // The trunk, a slight bend, roots.
  limb(f, [0, 0, 0], top, tr * 1.1, tr * 0.45, 0.02 * (R() - 0.5));
  for (const s of [-1, 1]) f.tube([s * tr * 1.3, 0, 0], [s * tr * 0.1, H * 0.035, 0], tr * 0.4, tr * 0.7, M.WOOD);
  // Limbs out to the clumps: up and out, some long; the clumps flat-topped and wide.
  const n = 7 + Math.floor(R() * 5);
  for (let k = 0; k < n; k++) {
    const t = k / (n - 1),
      y = crownBase + (H * 0.88 - crownBase) * t,
      sd = k % 2 ? 1 : -1,
      reach = H * (0.08 + 0.16 * (1 - t * 0.6) * R() + 0.04),
      at: V3 = [lean * (y / H), y, 0],
      // (Kept below the crown's top clump, so the pine has one top, not several near-equal peaks.)
      end: V3 = [at[0] + sd * reach, Math.min(H * 0.8, y + H * (0.03 + 0.05 * R())), (R() - 0.5) * H * 0.1];
    limb(f, at, end, tr * 0.4, tr * 0.15, 0.15);
    cluster(f, [end[0], end[1] + H * 0.02, end[2]], 5 + Math.floor(R() * 3), H * 0.06, H * 0.075, g, seed * 13 + k, { flat: 0.55, bumps: u * 2.5, tufts: S.key === "b" ? 0 : 1, ragged: 0.2 });
  }
  // A dark core of needles behind the crown, so gaps between clumps show foliage, not sky.
  f.blob([lean * 0.8, (crownBase + H) / 2 + H * 0.05, -H * 0.06], [H * 0.16, (H - crownBase) * 0.33, H * 0.06], M.LEAF, { group: g, ragged: 0.25, seed: seed * 3, bumps: u * 4, bumpDepth: 0.4 });
  cluster(f, [top[0], top[1] - H * 0.01, 0], 7, H * 0.075, H * 0.06, g, seed * 29, { flat: 0.55, bumps: u * 2.5, tufts: 1, ragged: 0.2 });
  return f.draw(
    { [M.WOOD]: rampHex(o.wood ?? "#9a6040"), [M.LEAF]: rampHex(o.leaf ?? "#2f4a2c") },
    {
      seed,
      unit: u,
      smooth: [M.LEAF],
      marks: { [M.WOOD]: barkMarks("plates", u, H) },
      shadows: Math.round(H * 0.15),
      tex: { [M.WOOD]: barkTex("plates") },
      tone: { [M.LEAF]: 0.05 },
      cavity: { [M.WOOD]: 1 },
      contact: [3, 0.12],
    },
  );
}
