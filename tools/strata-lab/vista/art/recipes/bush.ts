// A bush: a low dome of leaf lobes on a few stems, lit together as one mound, each lobe of tufts
// with its lip and the shadow under it. Each seed: its own width, height and lobes.
import { M } from "../../../../../engine/strata/world";
import { Form, type V3, rng } from "../kit";
import { rampHex } from "../palette";
import { style } from "../style";
import { cluster, limb, unitFor } from "./common";

export function bush(H: number, seed: number, o: { leaf?: string; wood?: string } = {}) {
  const S = style(),
    { open, slender } = S.shape,
    R = rng(seed * 11 + 9),
    f = Form.forHeight(H, 3.2),
    u = unitFor(H),
    wide = (0.75 + 0.25 * R()) / slender,
    c: V3 = [0, H * 0.5, 0],
    r: V3 = [H * wide, H * 0.5, H * 0.6 * wide],
    g = f.group(c, [r[0] * 1.05, r[1] * 1.05, r[2]], S.key === "b" ? 0.25 : 0.35, 0.6);
  // A few stems from the foot, seen low where the leaves open.
  for (let k = 0; k < 4; k++) limb(f, [(k - 1.5) * H * 0.06, 0, 0], [(k - 1.5) * H * 0.22, H * 0.28, (R() - 0.5) * H * 0.2], H * 0.03, H * 0.012, 0.1);
  const n = Math.round(6 + 3 * R() + 2 * open),
    rs = H * (S.key === "c" ? 0.17 : S.key === "b" ? 0.24 : 0.21);
  for (let k = 0; k < n; k++) {
    // Over the dome: lower and wider at the sides, one on top.
    const a = Math.PI * (0.08 + 0.84 * ((k + 0.5) / n)) + (R() - 0.5) * 0.3,
      d = 0.6 + 0.3 * R(),
      p: V3 = [c[0] + Math.cos(a) * r[0] * d, H * 0.02 + Math.sin(a) * r[1] * d * 1.3, (R() - 0.3) * r[2] * 0.8];
    cluster(f, p, 3 + Math.floor(R() * 2), rs * (0.8 + 0.35 * R()), rs * 1.1, g, seed * 17 + k, { ragged: S.key === "b" ? 0.25 : 0.12, bumps: u * (S.key === "b" ? 4 : 3), tufts: S.key === "b" ? 1 : 2 });
  }
  // The body: clusters filling the middle in front, so nothing shows through it.
  for (let k = 0; k < 3; k++) cluster(f, [(k - 1) * r[0] * 0.4, H * (0.3 + 0.08 * R()), r[2] * 0.35], 3, H * 0.22, H * 0.17, g, seed * 23 + k, { ragged: S.key === "b" ? 0.25 : 0.12, bumps: u * (S.key === "b" ? 4 : 3), tufts: 1 });
  // Low lobes in front, down to the ground, so it sits rather than stands.
  const low = Math.max(rs, H * 0.2);
  for (let k = 0; k < 5; k++) cluster(f, [(k - 2) * r[0] * 0.36 + (R() - 0.5) * low * 0.3, low * 0.45, r[2] * 0.5], 2, low * 0.75, low * 0.6, g, seed * 19 + k, { ragged: S.key === "b" ? 0.25 : 0.12, bumps: u * (S.key === "b" ? 4 : 3), tufts: 1 });
  f.cutBelow(0);
  return f.draw({ [M.WOOD]: rampHex(o.wood ?? "#5e4c3c"), [M.LEAF]: rampHex(o.leaf ?? "#4d7a30") }, { seed, unit: u, smooth: [M.LEAF], tone: { [M.LEAF]: 0.05 }, cavity: { [M.WOOD]: 1 }, contact: [3, 0.12] });
}
