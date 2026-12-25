// A gorge cut into the land after the road is found, straight across it (2026-12-25, for the fallen giant one walks over: ../painted/crossing). The land asks for it at every point, as for the climb's path
// (bench.ts), so that all that stands on the ground, and the water, know of it. Where it lies is found by `gorgeAt`.
import { hash2, smooth, vnoise } from "./common";

/** Its middle on the road, which way the road goes there, how high both rims are there, how deep it is (m), and a die for its bends. */
export interface Gorge { x: number; z: number; dx: number; dz: number; rim: number; deep: number; die: number }
/** How far across it is cut to the bottom: metres from its middle, and what share of its depth. Upright below, crumbled at the rim; 30 m from rim to rim, and more than half as deep all along the middle 16. */
const WALL: [number, number][] = [[0, 1], [4.5, 0.97], [6.5, 0.74], [8.3, 0.5], [11, 0.18], [13.5, 0.03], [15, 0]],
  /** So far to either side of the road it is as deep as there; and there it has run out into the wood's floor (m). */
  LONG = 130,
  OUT = 290;
const share = (q: number) => { for (let i = 1; i < WALL.length; i++) if (q < WALL[i][0]) { const [a, p] = WALL[i - 1], [b, r] = WALL[i]; return p + ((r - p) * (q - a)) / (b - a); } return 0; };
export class Cut {
  /** The water at its bottom, as last asked for (m; -1e9: none). */
  level = -1e9;
  constructor(readonly g: Gorge) {}
  near = (x: number, z: number) => Math.abs(x - this.g.x) < OUT + 60 && Math.abs(z - this.g.z) < OUT + 60;
  /** The ground there, which was `h` without it. */
  height(x: number, z: number, h: number): number {
    const { g } = this, ox = x - g.x, oz = z - g.z, u = ox * g.dx + oz * g.dz, v = ox * g.dz - oz * g.dx, far = Math.abs(v);
    this.level = -1e9;
    if (far > OUT) return h;
    // (straight across the road, winding away from it, and wider there)
    const bend = (13 * Math.sin(v / 34 + 6.28 * hash2(g.die, 1, 871)) + 34 * Math.sin(v / 88 + 6.28 * hash2(g.die, 2, 871))) * smooth(16, 110, far),
      rough = 1.5 * (vnoise(x / 4.5, z / 4.5, 872) - 0.5) + 6 * (vnoise(x / 15, z / 15, 873) - 0.5) * smooth(9, 28, far),
      q = Math.max(0, (Math.abs(u - bend) + rough * smooth(3, 9, Math.abs(u - bend))) / (1 + 0.45 * smooth(20, 90, far))),
      // (both its rims by the road are level, and as high as each other)
      even = smooth(13, 5, far) * smooth(48, 32, Math.abs(u)),
      top = h + (g.rim - h) * even,
      floor = g.rim - g.deep + g.deep * smooth(LONG, OUT, far) + 1.1 * (vnoise(x / 6, z / 6, 874) - 0.5);
    if (q < 9 && far < LONG + 20) this.level = g.rim - g.deep + 0.75;
    return floor < top ? top + (floor - top) * share(q) : top;
  }
}
/** A road as this needs it: its points, and the metre of each. */
interface Road { way: [number, number][]; at: number[] }
/** Where on the road a gorge fits best: `fits` says whether a place may have it (the country, the climb, the views); the rims should be as level as the land has them, the road straight, and the road nowhere else near it. */
export function gorgeAt(R: Road, ground: (x: number, z: number) => number, wet: (x: number, z: number) => boolean, fits: (s: number, x: number, z: number) => boolean, deep = 20): Gorge | undefined {
  const at = (s: number) => { let a = 0, b = R.at.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (R.at[m] <= s) a = m; else b = m; } const t = (s - R.at[a]) / (R.at[b] - R.at[a] || 1); return [R.way[a][0] + (R.way[b][0] - R.way[a][0]) * t, R.way[a][1] + (R.way[b][1] - R.way[a][1]) * t] as [number, number]; },
    end = R.at[R.at.length - 1];
  let best: Gorge | undefined, least = 6;
  for (let s = 80; s < end - 80; s += 12) {
    const [x, z] = at(s);
    if (!fits(s, x, z)) continue;
    const [ax, az] = at(s - 34), [bx, bz] = at(s + 34), l = Math.hypot(bx - ax, bz - az);
    // (straight for 68 m)
    if (l < 66.8) continue;
    const dx = (bx - ax) / l, dz = (bz - az) / l, hs: number[] = [];
    let ok = true;
    for (let u = -34; u <= 34 && ok; u += 4) for (const v of [-6, -2.5, 2.5, 6]) { const px = x + dx * u + dz * v, pz = z + dz * u - dx * v; if (wet(px, pz)) { ok = false; break; } if (Math.abs(u) >= 16) hs.push(ground(px, pz)); }
    if (!ok) continue;
    const lo = Math.min(...hs), hi = Math.max(...hs), rim = hs.reduce((a, h) => a + h, 0) / hs.length;
    if (hi - lo >= least) continue;
    // (the road does not come back to it)
    for (let i = 0; i < R.way.length && ok; i += 2) { if (Math.abs(R.at[i] - s) < 60) continue; const ox = R.way[i][0] - x, oz = R.way[i][1] - z; if (Math.abs(ox * dx + oz * dz) < 85 && Math.abs(ox * dz - oz * dx) < OUT) ok = false; }
    if (ok) (least = hi - lo), (best = { x, z, dx, dz, rim, deep, die: Math.floor(Math.abs(x * 7 + z * 3)) % 9973 });
  }
  return best;
}
