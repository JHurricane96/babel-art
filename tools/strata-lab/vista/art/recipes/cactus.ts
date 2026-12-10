// A saguaro: a column of ribs (each a thin tube, so each rib catches its own lip of light and
// shades the groove beside it), lit together as one column, and up to four arms that turn upward.
// Each seed: its height to girth, the arms' heights, reach and lift; sometimes a crown of flowers.
import { M } from "../../../../../engine/strata/world";
import { Form, type V3, rng } from "../kit";
import { rampHex } from "../palette";
import { style } from "../style";
import { unitFor } from "./common";

/** A ribbed column from a to b (radius r), lit with group g: ribs round its front half. */
function ribbed(f: Form, a: V3, b: V3, r: number, g: number, ribs: number) {
  for (let k = 0; k < ribs; k++) {
    const t = ((k + 0.5) / ribs) * Math.PI,
      dx = Math.cos(t) * r * 0.78,
      dz = Math.sin(t) * r * 0.78,
      rr = r * (Math.PI / ribs) * 0.95;
    f.tube([a[0] + dx, a[1], a[2] + dz], [b[0] + dx, b[1], b[2] + dz], rr, rr, M.LEAF, { group: g });
  }
  f.tube(a, b, r * 0.82, r * 0.82, M.LEAF, { group: g });
}

export function saguaro(H: number, seed: number, o: { color?: string } = {}) {
  const S = style(),
    R = rng(seed * 23 + 7),
    f = Form.forHeight(H, 0.9),
    u = unitFor(H),
    r = H * (0.075 + 0.02 * R()) / S.shape.slender,
    top = H - r,
    g = f.group([0, H * 0.5, 0], [r * 1.1, H * 0.55, r], 0.55, 0.2),
    ribs = S.key === "b" ? 5 : 6;
  ribbed(f, [0, r * 0.3, 0], [0, top, 0], r, g, ribs);
  const arms = R() < 0.15 ? 0 : 1 + Math.floor(R() * 3.5);
  for (let k = 0; k < arms; k++) {
    const side = k % 2 ? 1 : -1,
      at = H * (0.3 + 0.3 * R()),
      out = r * (1.9 + 1.2 * R()),
      ar = r * (0.68 + 0.12 * R()),
      up = Math.min(top - at - ar, H * (0.15 + 0.2 * R())),
      z = (R() - 0.5) * r * 1.5,
      ag = f.group([side * out, at + up / 2, z], [ar * 1.1, up / 2 + ar, ar], 0.55, 0.2);
    // Out from the column, a rounded elbow, then up.
    f.tube([side * r * 0.5, at, z * 0.5], [side * out, at + ar * 0.6, z], ar, ar, M.LEAF, { group: ag });
    ribbed(f, [side * out, at + ar * 0.6, z], [side * out, at + ar + up, z], ar, ag, ribs - 1);
  }
  if (R() < 0.5) for (let k = -1; k <= 1; k++) f.blob([k * r * 0.45, top + r * 0.85, r * 0.3], [r * 0.25, r * 0.22, r * 0.2], M.FLOWER);
  return f.draw({ [M.LEAF]: rampHex(o.color ?? "#5a7a48"), [M.FLOWER]: rampHex("#ece6d4") }, { seed, unit: u, clusters: [M.LEAF] });
}
