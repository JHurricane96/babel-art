// The ground of the entry scene: nearly flat, a stream that widens into a pool.
import { vnoise } from "../../../../vista/common";
import { hex, mix, clamp, type V3 } from "./kit";

export const WATER = -0.55;
// the stream's middle line: x, z, half-width
const PATH: [number, number, number][] = [[-40, -120, 2.5], [-22, -84, 2.5], [-9, -60, 2.6], [4, -42, 2.8], [-3, -27, 3.2], [-6, -12, 5], [1.5, 9, 12.5], [-15, 14, 5], [-34, 17, 4]];
/** How far from the stream, as a share of its half-width there (under 1 is in it). */
export function shore(x: number, z: number) {
  let best = 1e9;
  const wx = x + (vnoise(x / 4.3, z / 4.3, 11) - 0.5) * 3.2 + (vnoise(x / 1.3, z / 1.3, 12) - 0.5) * 0.6, wz = z + (vnoise(x / 4.3, z / 4.3, 13) - 0.5) * 3.2;
  for (let i = 0; i + 1 < PATH.length; i++) {
    const [ax, az, aw] = PATH[i], [bx, bz, bw] = PATH[i + 1], dx = bx - ax, dz = bz - az, t = clamp(((wx - ax) * dx + (wz - az) * dz) / (dx * dx + dz * dz));
    const d = Math.hypot(wx - ax - dx * t, wz - az - dz * t) / (aw + (bw - aw) * t);
    if (d < best) best = d;
  }
  return best;
}
const sm = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const ISLE: [number, number] = [7, 4];
export const MOUND: [number, number, number, number][] = [[-2.6, 27, 0.5, 20], [-10.5, -24, 0.5, 60]];
export function groundY(x: number, z: number) {
  const s = shore(x, z);
  let y = (vnoise(x / 19, z / 19, 1) - 0.5) * 0.9 + (vnoise(x / 6, z / 6, 2) - 0.5) * 0.22;
  for (const [mx, mz, h, w] of MOUND) y += h * Math.exp(-((x - mx) ** 2 + (z - mz) ** 2) / w);
  y = Math.max(y, -0.2);
  const bank = sm(1.5, 0.95, s);
  const g = y * (1 - bank) + (WATER + 0.12) * bank - 1.5 * sm(1.0, 0.45, s);
  return Math.max(g, WATER - 1.0 + 2.0 * Math.exp(-((x - ISLE[0]) ** 2 + (z - ISLE[1]) ** 2) / 38));
}
const G = { a: hex("#6f9a38"), b: hex("#8aae3e"), c: hex("#4f7c34"), litter: hex("#7c6a3c"), mud: hex("#8c7c52"), sand: hex("#b8a878"), moss: hex("#5c8a3a"), path: hex("#b49c66"), bell: hex("#6a62c4"), bed: hex("#3c5a4a"), rust: hex("#b8642a") };
export const TRAIL: [number, number][] = [[9, 44], [8, 34], [9, 27], [7.7, 22.4]];
function trail(x: number, z: number) {
  let best = 1e9;
  const wx = x + (vnoise(x / 2, z / 2, 21) - 0.5) * 1.2;
  for (let i = 0; i + 1 < TRAIL.length; i++) {
    const [ax, az] = TRAIL[i], [bx, bz] = TRAIL[i + 1], dx = bx - ax, dz = bz - az, t = clamp(((wx - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    best = Math.min(best, Math.hypot(wx - ax - dx * t, z - az - dz * t));
  }
  return best;
}
export function groundColour(x: number, z: number, y: number): V3 {
  const s = shore(x, z), n = vnoise(x / 7, z / 7, 5), n2 = vnoise(x / 2.1, z / 2.1, 6), n3 = vnoise(x / 23, z / 23, 7);
  let c = mix(mix(G.c, G.a, sm(0.25, 0.6, n)), G.b, sm(0.55, 0.85, n2) * 0.7);
  c = mix(c, G.litter, sm(0.52, 0.7, n3) * 0.75);
  // bluebells in the shade to the right
  const bl = Math.exp(-(((x - 19) / 6) ** 2 + ((z + 3) / 9) ** 2)) + Math.exp(-(((x + 20) / 8) ** 2 + ((z + 8) / 6) ** 2)) * 0.0;
  c = mix(c, G.bell, clamp((bl - 0.35 + (n2 - 0.5) * 0.5) * 3) * 0.8);
  // fallen leaves under the red tree
  const rd = Math.exp(-(((x + 27) / 6) ** 2 + ((z + 20) / 6) ** 2));
  c = mix(c, G.rust, clamp((rd - 0.3 + (n2 - 0.5) * 0.6) * 3) * 0.85);
  c = mix(c, G.path, sm(1.3, 0.5, trail(x, z)) * 0.85);
  c = mix(c, G.mud, sm(1.45, 1.12, s) * 0.8);
  c = mix(c, G.sand, sm(1.14, 1.02, s) * 0.7);
  c = mix(c, G.moss, clamp(Math.exp(-((x - ISLE[0]) ** 2 + (z - ISLE[1]) ** 2) / 38) * 2.2 - 0.6));
  if (y < WATER + 0.02) c = mix(G.sand, G.bed, sm(WATER, WATER - 0.7, y));
  return c;
}
