// A broadleaf tree: a trunk flared at the foot, dividing into limbs that each carry a lobe of leaf
// clusters, all lit together as one crown (form.group), so the light agrees from clump to clump.
// Each seed makes its own tree: how high it forks, how many limbs, the crown's width and lean, where
// every lobe sits. The direction (style.ts) sets how full, slender and ragged it is.
import { M } from "../../../../../engine/strata/world";
import { Form, type V3, rng } from "../kit";
import { plates } from "../marks";
import { rampHex } from "../palette";
import { style } from "../style";
import { cluster, limb, unitFor } from "./common";

export function broadleaf(H: number, seed: number, o: { leaf?: string; wood?: string } = {}) {
  const S = style(),
    { open, slender, round } = S.shape,
    R = rng(seed * 7 + 3),
    f = Form.forHeight(H, 1.15),
    u = unitFor(H),
    wide = (0.9 + 0.3 * R()) / slender,
    lean = (R() - 0.5) * 0.1 * H,
    forkY = H * (0.26 + 0.14 * R()) * (S.key === "b" ? 1.1 : 1),
    fork: V3 = [lean * 0.6, forkY, 0],
    c: V3 = [lean, H * 0.64, 0],
    r: V3 = [0.36 * H * wide, 0.33 * H, 0.3 * H * wide],
    crown = f.group(c, [r[0] * 1.05, r[1] * 1.05, r[2]], S.key === "b" ? 0.2 : S.key === "c" ? 0.45 : 0.3, 0.55);
  // Trunk, its foot flared by two short roots.
  const tr = H * (S.key === "c" ? 0.032 : 0.042) * (0.9 + 0.2 * R());
  limb(f, [0, 0, 0], fork, tr * 1.1, tr * 0.75, 0.02);
  f.tube([-tr * 1.35, 0, tr * 0.3], [-tr * 0.2, H * 0.045, 0], tr * 0.42, tr * 0.75, M.WOOD);
  f.tube([tr * 1.3, 0, -tr * 0.2], [tr * 0.2, H * 0.035, 0], tr * 0.38, tr * 0.7, M.WOOD);
  // Lobes over the crown: more and smaller when open; none low under the middle.
  const n = Math.round((S.key === "b" ? 6 : 7) + 4 * open + R() * 3),
    lobes: V3[] = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + R() * 0.6,
      rad = 0.55 + 0.4 * Math.sqrt(R()),
      x = c[0] + Math.cos(a) * r[0] * rad,
      y = c[1] + Math.max(-0.45, Math.sin(a)) * r[1] * rad * 0.95,
      z = (R() - 0.4) * r[2] * 1.1;
    lobes.push([x, y, z]);
  }
  // A lobe at the top centre and one in front, so the crown is never hollow.
  lobes.push([c[0] + (R() - 0.5) * r[0] * 0.3, c[1] + r[1] * 0.55, 0], [c[0], c[1] - r[1] * 0.05, r[2] * 0.55]);
  // Limbs from the fork to each lobe (bowed upward), thinner as they go.
  for (const L of lobes) {
    const end: V3 = [L[0] * 0.85 + fork[0] * 0.15, L[1] - H * 0.03, L[2] * 0.6];
    limb(f, fork, end, tr * 0.55, tr * 0.2, 0.12 + 0.1 * R());
  }
  // The leaf clusters of each lobe.
  const rs = H * (S.key === "c" ? 0.05 : S.key === "b" ? 0.075 : 0.065),
    per = S.key === "c" ? 4 : S.key === "b" ? 3 : 5;
  lobes.forEach((L, k) => cluster(f, L, per + Math.floor(R() * 2), rs * (0.85 + 0.3 * R()), H * 0.08 * (1 + open * 0.4), crown, seed * 101 + k, { ragged: S.key === "b" ? 0.28 : 0.14, flat: 0.8 + 0.1 * round, bumps: u * (S.key === "b" ? 4 : 3), tufts: S.key === "b" ? 1 : 2 }));
  return f.draw(
    { [M.WOOD]: rampHex(o.wood ?? "#6a5242"), [M.LEAF]: rampHex(o.leaf ?? "#5f8a3a") },
    { seed, unit: u, marks: { [M.WOOD]: plates(M.WOOD, u) }, shadows: Math.round(H * 0.2) },
  );
}
