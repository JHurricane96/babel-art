// An example recipe: a rock as a flat-faced block (planes cut round an ellipsoid), set a little into
// the ground, with grain at a fixed size. A starting point to show the kit, not a finished drawing.
import { M } from "../../../../../engine/strata/world";
import { Form, type V3, norm, rng } from "../kit";
import { grain } from "../marks";
import { rampHex } from "../palette";

export function rock(H: number, seed: number, o: { color?: string; wide?: number } = {}) {
  const R = rng(seed),
    f = Form.forHeight(H, 1.8),
    rx = H * (0.7 + 0.25 * R()) * (o.wide ?? 1),
    ry = H * 0.55,
    rz = H * 0.6,
    cy = H * 0.45,
    planes: { n: V3; d: number }[] = [];
  for (let k = 0; k < 14; k++) {
    const u = R() * 1.6 - 0.6,
      t = R() * Math.PI * 2,
      s = Math.sqrt(Math.max(0, 1 - u * u)),
      n = norm([s * Math.cos(t), u, s * Math.sin(t)]),
      reach = Math.hypot(n[0] * rx, n[1] * ry, n[2] * rz) * (0.82 + 0.16 * R());
    planes.push({ n, d: reach + n[1] * cy });
  }
  // A flat bottom just below the foot.
  planes.push({ n: [0, -1, 0], d: 0.02 * H });
  f.block(planes, M.ROCK);
  return f.draw({ [M.ROCK]: rampHex(o.color ?? "#8c7e70") }, { seed, marks: { [M.ROCK]: grain(M.ROCK) } });
}
