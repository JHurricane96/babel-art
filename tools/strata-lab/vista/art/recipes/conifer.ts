// A conifer: a spire of drooping tiers, each tier a row of needle clusters, all lit together as one
// cone, so each tier's lip catches the light and throws a shadow on the tier below. Each seed: its
// own height to width, number of tiers, droop and gaps. The direction sets how slender and full.
import { M } from "../../../../../engine/strata/world";
import { Form, type V3, rng } from "../kit";
import { plates } from "../marks";
import { rampHex } from "../palette";
import { style } from "../style";
import { unitFor } from "./common";

export function conifer(H: number, seed: number, o: { leaf?: string; wood?: string } = {}) {
  const S = style(),
    { open, slender } = S.shape,
    R = rng(seed * 13 + 5),
    f = Form.forHeight(H, 1.1),
    u = unitFor(H),
    W = H * (0.2 + 0.06 * R()) / slender,
    base = H * (0.07 + 0.04 * R()),
    cone = f.group([0, H * 0.5, 0], [W * 1.05, H * 0.55, W], S.key === "b" ? 0.25 : 0.4, 0.5),
    tr = H * 0.028;
  f.tube([0, 0, 0], [0, H * 0.5, 0], tr, tr * 0.5, M.WOOD);
  f.tube([-tr * 1.5, 0, 0], [0, H * 0.05, 0], tr * 0.4, tr * 0.7, M.WOOD);
  const tiers = Math.round((S.key === "b" ? 12 : 10) + R() * 3 - open * 2),
    gap = (H * 0.9 - base) / tiers,
    bumps = u * (S.key === "b" ? 3 : 2.5),
    depth = S.key === "b" ? 0.8 : 0.55;
  for (let t = 0; t < tiers; t++) {
    const k = t / (tiers - 1),
      y = base + (H * 0.92 - base) * k ** 0.95,
      w = W * (1 - k) ** 0.92 * (0.88 + 0.24 * R()) + H * 0.02,
      droop = gap * (0.9 + 0.5 * R()) * (1 - k * 0.5),
      th = gap * (S.key === "c" ? 0.7 : 0.85),
      // Clusters along the tier, from the trunk out to each side, hanging lower toward the tips.
      // (Clusters spaced by their own width, so the tips never stand apart.)
      m = Math.max(1, Math.ceil(w / (th * 1.05)));
    for (let side = -1; side <= 1; side += 2)
      for (let j = 0; j <= m; j++) {
        if (j === 0 && side > 0) continue;
        const s = j / m,
          x = side * s * w + (R() - 0.5) * gap * 0.3,
          z = Math.sqrt(Math.max(0, 1 - s * s)) * w * 0.55 + (R() - 0.5) * w * 0.25,
          dy = -droop * s ** 1.6,
          rr = th * (0.85 + 0.3 * R()) * (1 - 0.25 * s);
        f.blob([x, y + dy, z], [rr * 1.45, rr * 0.8, rr], M.LEAF, { group: cone, ragged: S.key === "b" ? 0.22 : 0.15, seed: seed * 7 + t * 31 + j * 2 + side, bumps, bumpDepth: depth });
      }
  }
  // The tip.
  f.blob([0, H * 0.97, W * 0.05], [H * 0.02, H * 0.045, H * 0.02], M.LEAF, { group: cone });
  return f.draw(
    { [M.WOOD]: rampHex(o.wood ?? "#5a4434"), [M.LEAF]: rampHex(o.leaf ?? "#3f6a4a") },
    { seed, unit: u, marks: { [M.WOOD]: plates(M.WOOD, u) }, shadows: Math.round(H * 0.12) },
  );
}
