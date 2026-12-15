// An example recipe: a broadleaf tree. A trunk dividing into limbs, under a crown of leaf masses
// that are lit together as one volume (form.group), with leaf marks at a fixed size and the crown's
// shadow on the trunk. A starting point to show the kit, not a finished drawing.
import { M } from "../../../../../engine/strata/world";
import { Form, type V3, rng } from "../kit";
import { bark, leaves } from "../marks";
import { rampHex } from "../palette";

export function broadleaf(H: number, seed: number, o: { leaf?: string; wood?: string } = {}) {
  const R = rng(seed),
    f = Form.forHeight(H, 1.1),
    lean = (R() - 0.5) * 0.08 * H,
    top: V3 = [lean, 0.42 * H, 0],
    c: V3 = [lean * 1.3, 0.66 * H, 0],
    r: V3 = [0.4 * H * (0.85 + 0.3 * R()), 0.32 * H, 0.3 * H],
    crown = f.group(c, r, 0.3, 0.55);
  // Trunk and limbs.
  f.tube([0, 0, 0], top, 0.05 * H, 0.035 * H, M.WOOD);
  const limbs = 3 + Math.floor(R() * 3);
  for (let k = 0; k < limbs; k++) {
    const a = (k / (limbs - 1) - 0.5) * 2.2 + (R() - 0.5) * 0.4;
    f.tube(top, [c[0] + Math.sin(a) * r[0] * 0.6, c[1] + Math.cos(a) * r[1] * 0.3 - 0.05 * H, (R() - 0.5) * r[2]], 0.03 * H, 0.012 * H, M.WOOD);
  }
  // Leaf masses over the crown, deeper ones bigger.
  const n = 16 + Math.floor(R() * 8);
  for (let k = 0; k < n; k++) {
    const u = R() * 2 - 1,
      t = R() * Math.PI * 2,
      s = Math.sqrt(1 - u * u),
      d = 0.55 + 0.45 * Math.sqrt(R()),
      rr = H * (0.11 + 0.07 * R());
    f.blob([c[0] + r[0] * s * Math.cos(t) * d, c[1] + r[1] * u * d * 0.9, c[2] + r[2] * s * Math.sin(t) * d], [rr * 1.15, rr * 0.9, rr], M.LEAF, { group: crown, ragged: 0.18, seed: seed + k });
  }
  return f.draw(
    { [M.WOOD]: rampHex(o.wood ?? "#6a5040"), [M.LEAF]: rampHex(o.leaf ?? "#5f8a3a") },
    { seed, marks: { [M.LEAF]: leaves(M.LEAF, 3, 5), [M.WOOD]: bark(M.WOOD) }, shadows: Math.round(H * 0.25) },
  );
}
