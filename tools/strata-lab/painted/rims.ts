// The edges of the rice's fields near us, as the concept session drew them (its recipes/rice-edge.md): the rim one walks on, the slope down into the water, the shore at the foot of the next bank. The land's own points lie 2 m
// apart and know nothing of all that. So the line where the water ends is followed all round each field, and the ground on both sides of it is laid along that line as it really is: a band some two metres wide. It is painted as the
// land is (ground.ts), which leaves out what lies under it, and it grows out of the flat land as one comes nearer, so that nothing of it comes at once. Made by the workers, square by square.
import { G, ground } from "../vista/land";
import { fieldFine } from "./regions";

export interface Rim { pos: Float32Array; nor: Int8Array; idx: Uint32Array }
/** How far inside the edge of a field's water a place lies (m, 7 at most, below 0: outside). */
const inside = (x: number, z: number) => { ground(x, z); return Math.max(-4, Math.min(7, G.shore < -99 ? -4 : G.shore)); };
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
    IN = fine ? [1, 0.21, 0.04] : [1, 0.14], OUT = !fine ? [0, 0.09, 0.19, 0.42, 0.7, 1] : [0, 0.058, 0.12, 0.185, 0.27, 0.385, 0.52, 0.71, 1], K = IN.length + OUT.length,
    where: number[][] = [],
    dips: number[] = [],
    /** Which way is in, at a place of the line. */
    way = (x: number, z: number) => { const gx = inside(x + 0.2, z) - inside(x - 0.2, z), gz = inside(x, z + 0.2) - inside(x, z - 0.2), l = Math.hypot(gx, gz) || 1; return [gx / l, gz / l]; },
    /** The band's points across the line at one place of it. Each is known by the side of the square it lies on, which two squares share: so the band has no seams. */
    across = (key: number, x: number, z: number, dir = way(x, z)) => {
      const had = known.get(key);
      if (had !== undefined) return had;
      const [ux, uz] = dir, a = pos.length / 3;
      // (out over the rim and down the bank beyond; or up on to the foot of the next: whichever of them it is, the ground says. Not so far from the line, but to where the field is so far off: the land is let down under the
      // band by that. Round an outer corner it is further to there, and a pit was left; in an inner one another piece of the line is nearer from the middle of the bend on, and beyond that the band's pieces crossed each other and
      // lay there face down: black corners on the banks)
      const along = (side: number, most: number, shares: number[]) => {
        const ms = [0], vs = [0], step = most / 9, bent = side > 0 ? 0.25 : 0.94, deep = (m: number) => side * inside(x + side * m * ux, z + side * m * uz);
        let end = 0, rise = 0;
        for (let k = 1; k < 40 && !end && vs[k - 1] < most; k++) {
          const v = deep(k * step), was = vs[k - 1], from = ms[k - 1], r = (v - was) / step;
          // (over the crest it goes on more gently, or down. In the water, which is level, pieces may cross: there it goes on to the very middle)
          if (r > bent * rise && r > 0.05) (rise = Math.max(rise, Math.min(1, r))), ms.push(k * step), vs.push(v);
          else {
            let lo = 0, hi = step;
            for (let q = 0; q < 5; q++) { const m = (lo + hi) / 2; deep(from + m) - was > (bent + 0.01) * (rise || 1) * m ? (lo = m) : (hi = m); }
            (end = from + lo + 0.02), ms.push(from + lo), vs.push(deep(from + lo));
          }
        }
        end ||= ms[ms.length - 1];
        return shares.map((q) => { const t = q * most; let k = 1; while (k < vs.length && vs[k] < t) k++; return side * (k < vs.length ? ms[k - 1] + ((t - vs[k - 1]) / (vs[k] - vs[k - 1])) * (ms[k] - ms[k - 1]) : end); });
      };
      const at = [...along(1, 5.8, IN), ...along(-1, 3.8, OUT)], far = -inside(x + at[K - 1] * ux, z + at[K - 1] * uz);
      // (its outer border dips under the land; but not where two pieces of it meet, nor in the water: a step of 3 cm there was a line along the shore. There it goes on for two triangles of the land: as far as one with a point on the bank reaches, and one more, over which the land stops giving way; or to where it meets the band from the other shore)
      dips[a / K] = 0.2 * Math.max(0, Math.min(1, (far - 3.4) / 0.3));
      for (const [k, m] of at.entries()) {
        const px = x + m * ux, pz = z + m * uz, h = high(px, pz), sx = (high(px + 0.08, pz) - h) / 0.08, sz = (high(px, pz + 0.08) - h) / 0.08, s = Math.hypot(sx, 1, sz) / 127,
          // (and its slope gives way to the land's own there, which is taken over 2 m: side by side they were a stripe along the bank)
          w = k === K - 1 ? 1 - dips[a / K] / 0.2 : 1;
        pos.push(px - mx, h - (k === K - 1 ? dips[a / K] : 0), pz - mz), nor.push(Math.round((-sx / s) * w), Math.round(w / s), Math.round((-sz / s) * w), 0);
      }
      known.set(key, a), (where[a / K] = [x, z, ux, uz]);
      return a;
    },
    /** On to the line, from close by. */
    onto = (x: number, z: number) => { for (let k = 0; k < 3; k++) { const v = inside(x, z), gx = (inside(x + 0.2, z) - inside(x - 0.2, z)) / 0.4, gz = (inside(x, z + 0.2) - inside(x, z - 0.2)) / 0.4, g = Math.max(0.3, gx * gx + gz * gz); (x -= (gx * v) / g), (z -= (gz * v) / g); } return [x, z]; },
    off = fine ? 0.012 : 0.03,
    /** The band from one place of the line to the next; with another in between where the line bends there, or the ground is not as a straight piece would have it (a step of the hill that meets the field). */
    lay = (a: number, b: number, deep: number) => {
      const [x, z, ux, uz] = where[a / K], [X, Z, vx, vz] = where[b / K];
      // (round a corner: a fan of them, for at the tip of a narrow field it is far to where the band ends)
      if (deep < 7 && ux * vx + uz * vz < 0.9 && Math.hypot(X - x, Z - z) < 0.3) {
        const wx = ux + vx, wz = uz + vz, l = Math.hypot(wx, wz);
        if (l > 0.05) { const m = across(-1 - pos.length, (x + X) / 2, (z + Z) / 2, [wx / l, wz / l]); lay(a, m, deep + 1), lay(m, b, deep + 1); return; }
      }
      if (deep < 4 && Math.hypot(X - x, Z - z) > 0.12) {
        const cx = (x + X) / 2, cz = (z + Z) / 2, [px, pz] = onto(cx, cz);
        let far = Math.hypot(px - cx, pz - cz);
        if (far > 0.45 * Math.hypot(X - x, Z - z)) far = 0;
        else for (let j = 1; j < K && far < off; j++) { const A = (a + j) * 3, B = (b + j) * 3, dip = j === K - 1 ? (dips[a / K] + dips[b / K]) / 2 : 0; far = Math.max(far, 0.15 * Math.abs((pos[A + 1] + pos[B + 1]) / 2 + dip - high((pos[A] + pos[B]) / 2 + mx, (pos[A + 2] + pos[B + 2]) / 2 + mz))); }
        if (far > off) { const m = across(-1 - pos.length, px, pz); lay(a, m, deep + 1), lay(m, b, deep + 1); return; }
      }
      // (its front upward, whichever way round the line was met)
      const l = (a + IN.length) * 3, up = (X - x) * (pos[l + 5] - pos[l + 2]) - (Z - z) * (pos[l + 3] - pos[l]) > 0;
      for (let j = 0; j + 1 < K; j++) {
        const A = a + j, B = b + j;
        up ? idx.push(A, B, A + 1, B, B + 1, A + 1) : idx.push(A, A + 1, B, B, A + 1, B + 1);
      }
    };
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      const o = r * (n + 1) + c, q = [d[o], d[o + 1], d[o + n + 2], d[o + n + 1]], cut: [number, number, number][] = [];
      for (let e = 0; e < 4; e++) {
        const a = q[e], b = q[(e + 1) % 4];
        if (a > 0 === b > 0 || Math.abs(a - b) > 3 * cell) continue;
        // (where the line itself crosses the side: so a square with fewer points along meets its neighbour)
        const to = (f: number) => [[f, 0], [1, f], [1 - f, 1], [0, 1 - f]][e];
        let lo = 0, hi = 1, vl = a, vh = b;
        for (let k = 0; k < 7; k++) { const f = k % 3 === 2 ? (lo + hi) / 2 : lo + ((hi - lo) * vl) / (vl - vh), [u, v] = to(f), w = inside(x0 + (c + u) * cell, z0 + (r + v) * cell) || 1e-6; w > 0 === vl > 0 ? ((lo = f), (vl = w)) : ((hi = f), (vh = w)); }
        const [u, v] = to(lo + ((hi - lo) * vl) / (vl - vh));
        // (each side of a cell has a number of its own: along east two of them, along north the other)
        cut.push([(e === 0 ? o : e === 1 ? o + 1 : e === 2 ? o + n + 1 : o) * 2 + (e % 2), x0 + (c + u) * cell, z0 + (r + v) * cell]);
      }
      for (let k = 0; k + 1 < cut.length; k += 2) lay(across(...cut[k]), across(...cut[k + 1]), 0);
    }
  return idx.length ? { pos: Float32Array.from(pos), nor: Int8Array.from(nor), idx: Uint32Array.from(idx) } : undefined;
}
