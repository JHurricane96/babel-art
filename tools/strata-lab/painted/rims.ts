// The edges of the rice's fields near us, as the concept session drew them (its recipes/rice-edge.md): the rim one walks on, the slope down into the water, the shore at the foot of the next bank. The land's own points lie 2 m
// apart and know nothing of all that. So the line where the water ends is followed all round each field, and the ground on both sides of it is laid along that line as it really is: a band some two metres wide. It is painted as the
// land is (ground.ts), which leaves out what lies under it, and it grows out of the flat land as one comes nearer, so that nothing of it comes at once. Made by the workers, square by square.
import { G, ground } from "../vista/land";
import { fieldFine } from "./regions";

export interface Rim { pos: Float32Array; nor: Int8Array; idx: Uint32Array }
/** How far inside the edge of a field's water a place lies (m, 4 at most, below 0: outside). */
const inside = (x: number, z: number) => { ground(x, z); return Math.max(-4, Math.min(4, G.shore < -99 ? -4 : G.shore)); };
/** And how high the ground really is there; or the water, where that stands over it. */
const high = (x: number, z: number) => { const h = ground(x, z), top = G.shore > 0 ? G.level : -1e9; return Math.max(top, h + fieldFine()); };
/** All of it in a square of the land (x0, z0: its south-west corner; `size` m), told from its middle; undefined: no field there. `cell`: how far apart the line is looked for (m). */
export function rimIn(x0: number, z0: number, size: number, cell: number, fine = true): Rim | undefined {
  const n = Math.round(size / cell), d = new Float32Array((n + 1) ** 2);
  let least = 9, most = -9;
  for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) { const v = inside(x0 + c * cell, z0 + r * cell); (d[r * (n + 1) + c] = v || 1e-6), (least = Math.min(least, v)), (most = Math.max(most, v)); }
  if (least > 0 || most < 0) return undefined;
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], known = new Map<number, number>(), mx = x0 + size / 2, mz = z0 + size / 2,
    /** From in the water outward: shares of how far the band goes to that side. */
    IN = fine ? [1, 0.2] : [1], OUT = !fine ? [0, 0.12, 0.27, 0.6, 1] : [0, 0.07, 0.14, 0.21, 0.28, 0.4, 0.53, 0.66, 0.82, 1], K = IN.length + OUT.length,
    /** The band's points across the line at one place of it. Each is known by the side of the square it lies on, which two squares share: so the band has no seams. */
    across = (key: number, x: number, z: number) => {
      const had = known.get(key);
      if (had !== undefined) return had;
      // (on to the line itself, and which way is in)
      let gx = 0, gz = 0;
      for (let k = 0; k < 2; k++) {
        const v = inside(x, z);
        (gx = (inside(x + 0.2, z) - inside(x - 0.2, z)) / 0.4), (gz = (inside(x, z + 0.2) - inside(x, z - 0.2)) / 0.4);
        const g = gx * gx + gz * gz || 1;
        (x -= (gx * v) / Math.max(0.3, g)), (z -= (gz * v) / Math.max(0.3, g));
      }
      const l = Math.hypot(gx, gz) || 1, ux = gx / l, uz = gz / l, a = pos.length / 3,
        // (out over the rim and down the bank beyond; or up on to the foot of the next: whichever of them it is, the ground says)
        out = 2.7;
      for (const [k, m] of [...IN.map((q) => 1.2 * q), ...OUT.map((q) => -out * q)].entries()) {
        const px = x + m * ux, pz = z + m * uz, h = high(px, pz), sx = (high(px + 0.08, pz) - h) / 0.08, sz = (high(px, pz + 0.08) - h) / 0.08, s = Math.hypot(sx, 1, sz);
        // (its two borders dip under the land)
        pos.push(px - mx, h - (k === K - 1 ? 0.2 : k ? 0 : 0.03), pz - mz), nor.push(Math.round((-sx / s) * 127), Math.round((1 / s) * 127), Math.round((-sz / s) * 127), 0);
      }
      known.set(key, a);
      return a;
    };
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      const o = r * (n + 1) + c, q = [d[o], d[o + 1], d[o + n + 2], d[o + n + 1]], cut: [number, number, number][] = [];
      for (let e = 0; e < 4; e++) {
        const a = q[e], b = q[(e + 1) % 4];
        if (a > 0 === b > 0 || Math.abs(a - b) > 3 * cell) continue;
        const f = a / (a - b), [u, v] = [[f, 0], [1, f], [1 - f, 1], [0, 1 - f]][e];
        // (each side of a cell has a number of its own: along east two of them, along north the other)
        cut.push([(e === 0 ? o : e === 1 ? o + 1 : e === 2 ? o + n + 1 : o) * 2 + (e % 2), x0 + (c + u) * cell, z0 + (r + v) * cell]);
      }
      for (let k = 0; k + 1 < cut.length; k += 2) {
        const a = across(...cut[k]), b = across(...cut[k + 1]);
        for (let j = 0; j + 1 < K; j++) {
          // (its front upward, whichever way round the line was met)
          const A = a + j, B = b + j, up = (pos[B * 3] - pos[A * 3]) * (pos[A * 3 + 5] - pos[A * 3 + 2]) - (pos[B * 3 + 2] - pos[A * 3 + 2]) * (pos[A * 3 + 3] - pos[A * 3]) > 0;
          up ? idx.push(A, B, A + 1, B, B + 1, A + 1) : idx.push(A, A + 1, B, B, A + 1, B + 1);
        }
      }
    }
  return idx.length ? { pos: Float32Array.from(pos), nor: Int8Array.from(nor), idx: Uint32Array.from(idx) } : undefined;
}
