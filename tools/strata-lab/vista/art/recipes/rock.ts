// A rock: low and part sunk in the ground, quiet (lit softer than plants, so it never outshouts
// them). Built from flat faces cut round an ellipsoid, as stone breaks, with a smaller stone or two
// grown against it; a crack or two. The direction sets the cut: A many faces (a worn, rounded
// block), B few and bold faces, C very many (a smooth pebble). Each seed: its own outline and faces.
import { M } from "../../../../../engine/strata/world";
import { Form, type Mark, type V3, hash, norm, rng } from "../kit";
import { rampHex } from "../palette";
import { style } from "../style";
import { unitFor } from "./common";

/** Flat faces round an ellipsoid at (0, cy, z0), radii r: `n` planes plus a flat bottom. */
function stone(f: Form, R: () => number, x0: number, cy: number, z0: number, r: V3, n: number, g: number) {
  const planes: { n: V3; d: number }[] = [];
  for (let k = 0; k < n; k++) {
    // Faces turned mostly up and toward the viewer (those are the ones seen).
    // (Every face leans back at least a little: a face standing upright makes a wall at the ground.)
    const uu = 0.2 + R() * 0.85,
      t = R() * Math.PI * 2,
      s = Math.sqrt(Math.max(0, 1 - uu * uu)),
      nn = norm([s * Math.cos(t), uu, s * Math.sin(t) * 0.8 + 0.35]),
      reach = Math.hypot(nn[0] * r[0], nn[1] * r[1], nn[2] * r[2]) * (0.86 + 0.12 * R());
    planes.push({ n: nn, d: reach + nn[0] * x0 + nn[1] * cy + nn[2] * z0 });
    // Its twin at the back, so the stone is closed all round (and its outline cut by both).
    const bn: V3 = [nn[0], nn[1], -nn[2]];
    planes.push({ n: bn, d: reach + bn[0] * x0 + bn[1] * cy + bn[2] * z0 });
  }
  // A box round it at 1.2 radii, so a few bold faces never run off far, and the flat bottom.
  for (const [n0, k] of [[[1, 0.35, 0], 0], [[-1, 0.35, 0], 0], [[0, 1, 0], 1], [[0, 0.3, 1], 2], [[0, 0.3, -1], 2]] as [V3, number][]) {
    const n = norm(n0),
      reach = Math.hypot(n[0] * r[0], n[1] * r[1], n[2] * r[2]) * 1.15;
    void k;
    planes.push({ n, d: reach + n[0] * x0 + n[1] * cy + n[2] * z0 });
  }
  planes.push({ n: [0, -1, 0], d: 0 });
  f.block(planes, M.ROCK, { group: g, bounds: [x0 - r[0] * 1.6, x0 + r[0] * 1.6, -1, cy + r[1] * 1.3] });
}

/** Cracks: a few dark lines, `u` px wide, wandering down from the top. */
const cracks =
  (u: number, n: number): Mark =>
  (f, shade, _l, seed) => {
    const R = rng(seed * 41 + 3),
      cells: number[] = [];
    for (let i = 0; i < shade.length; i++) if (f.mat[i] === M.ROCK) cells.push(i);
    for (let k = 0; k < n && cells.length; k++) {
      let i = cells[Math.floor(R() * cells.length)],
        dx = R() < 0.5 ? -1 : 1;
      const len = 6 + Math.floor(R() * 8);
      for (let s = 0; s < len * u; s++) {
        if (f.mat[i] !== M.ROCK) break;
        for (let w = 0; w < u; w++) if (f.mat[i + w] === M.ROCK) shade[i + w] = Math.max(1, Math.min(shade[i + w] - 1, 3));
        if (hash(i, s, seed) < 0.35) dx = -dx;
        i += f.w + (hash(s, i, seed) < 0.5 ? dx : 0);
      }
    }
  };

export function rock(H: number, seed: number, o: { color?: string; wide?: number } = {}) {
  const S = style(),
    R = rng(seed * 19 + 1),
    f = new Form(Math.ceil(H * 4.4) + 8, Math.ceil(H * 1.4) + 8, Math.ceil(H * 2.2) + 4, Math.ceil(H * 1.4) + 5),
    u = unitFor(H),
    rx = H * (0.8 + 0.25 * R()) * (o.wide ?? 1),
    ry = H * 0.5,
    rz = H * 0.7,
    cy = H * 0.4,
    faces = S.key === "b" ? 12 : S.key === "a" ? 15 : 26,
    g = f.group([0, cy, 0], [rx, ry, rz], S.key === "c" ? 0.5 : 0.85, 0.2);
  stone(f, R, 0, cy, 0, [rx, ry, rz], faces, g);
  // A smaller stone or two against it.
  const n = R() < 0.3 ? 0 : 1 + Math.floor(R() * 2);
  for (let k = 0; k < n; k++) {
    const side = k % 2 ? 1 : -1,
      sr = rx * (0.3 + 0.15 * R());
    stone(f, R, side * rx * (0.75 + 0.2 * R()), sr * 0.45, rz * 0.35, [sr, sr * 0.7, sr * 0.8], Math.max(6, faces - 4), f.group([side * rx * 0.8, sr * 0.45, rz * 0.35], [sr, sr * 0.7, sr * 0.8], 0.85, 0.2));
  }
  f.cutBelow(0);
  const L = S.light;
  return f.draw(
    { [M.ROCK]: rampHex(o.color ?? "#8c7e70") },
    { seed, unit: u, clusters: S.key === "b" ? [] : [M.ROCK], marks: { [M.ROCK]: cracks(u, S.key === "c" ? 1 : 2) }, light: { dir: L.dir, ambient: L.ambient + 0.12, direct: L.direct * 0.72 } },
  );
}
