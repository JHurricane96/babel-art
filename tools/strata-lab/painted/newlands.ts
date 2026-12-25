// The shapes of the new lands, by the concept session (its stage/newlands.ts, 2026-12-25; recipes/four-lands.md says what is meant): how high the ground is at a place, and how high water stands there.
// Two of them go by the way: the sea and the canyon lie beside it. So a place is told by where along the way it lies and how far off it: `s` metres into the land (0 to LONG), `d` metres to its right (less than 0: left).
// Nothing within 7 m of the way is steep: it stays the way's own height, give or take a hand.
import { fbm, hash2, smooth, vnoise } from "../vista/common";

export const LONG = 5000;
export interface At { x: number; z: number; base: number; s: number; d: number }
/** Where water stands (its height), or -1e9; and the height of the ground. */
export interface Spot { h: number; level: number }
export type NewShape = (p: At) => Spot;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t, c1 = (t: number) => Math.max(0, Math.min(1, t));
/** A line through points [at, value], straight between them. */
const line = (P: [number, number][], t: number) => { if (t <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (t < P[i][0]) return lerp(P[i - 1][1], P[i][1], (t - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); return P[P.length - 1][1]; };
/** How near a place along the way is to another: 1 there, 0 from `r` metres off, smooth. */
const by = (s: number, at: number, r0: number, r: number) => smooth(r, r0, Math.abs(s - at));

// ---- Sea cliffs, with the fjord as its last stretch -------------------------------------------------------------------------------------------------------------------------
/** What lies where along it (m). */
export const COAST = { cleft: 1500, beach: 2350, sand: [2900, 3700], isle: [3300, 330], fjord: [4000, 5000], sea: -62 } as const;
/** How high the way goes over the sea. */
export const coastWay = (s: number) => line([[0, 62], [900, 70], [1500, 58], [2100, 66], [2350, 60], [2920, 2.4], [3680, 2.4], [4250, 54], [5000, 62]], s);
/** How far off the way the edge is, to the right. Bay and headland by turns, some 430 m from one to the next: in the bay the way goes 13 m from the edge, and from there one sees the white wall of the headland, which stands out by 90 to 150 m. */
export const coastEdge = (s: number) => { const t = s / 430 + 0.35 * (vnoise(s / 600, 1.5, 501) - 0.5), k = Math.floor(t), bay = 0.5 - 0.5 * Math.cos((t - k) * 6.2832), out = 90 + 60 * hash2(k, 1, 502), e = 14 + out * bay ** 1.5 + 9 * (vnoise(s / 47, 2.5, 503) - 0.5) * smooth(0.05, 0.3, bay); return lerp(lerp(e, 165, by(s, COAST.cleft, 90, 260)), 19 + 12 * vnoise(s / 130, 3.5, 502), smooth(COAST.fjord[0], COAST.fjord[0] + 300, s)); };
export const coast: NewShape = ({ x, z, base, s, d }) => {
  const sea = base + COAST.sea, W = coastWay(s), off = Math.abs(d), low = smooth(40, 6, W),
    rough = 5.5 * (vnoise(x / 17, z / 17, 503) - 0.5) + 2.4 * (vnoise(x / 6, z / 6, 504) - 0.5), bay = smooth(COAST.sand[0] - 160, COAST.sand[0] + 60, s) * smooth(COAST.sand[1] + 160, COAST.sand[1] - 60, s), e = d - coastEdge(s) + rough - 900 * smooth(0, 0.5, bay), fj = smooth(COAST.fjord[0], COAST.fjord[0] + 420, s);
  // the land's top: turf that swells, and rises inland; in the fjord a mountain stands behind it
  let h = W + smooth(7, 40, off) * (7 * (fbm(x / 170, z / 170, 505, 2) - 0.5) + 2.2 * (vnoise(x / 34, z / 34, 506) - 0.5)) + 0.05 * Math.min(300, Math.max(0, -d - 12)) * (1 - 0.6 * low);
  if (fj > 0) h += fj * 250 * smooth(26, 330, -d) * (0.55 + 0.9 * (1 - 2 * Math.abs(fbm(x / 260, z / 260, 507, 3) - 0.5)));
  // the cliff: down in some six metres, with a ledge where a soft bed has gone back; heaps at its foot, then flat rock with pools, then the sea
  const foot = 1.5 + 6 * vnoise(x / 26, z / 26, 508), top = h, ledge = top * (0.5 + 0.2 * vnoise(x / 90, z / 90, 509));
  if (e > -2 && top > foot + 3) h = e < 1.6 ? lerp(top, ledge, smooth(-2, 1.6, e)) : e < 6 ? lerp(ledge, foot, smooth(3.6, 6, e)) : h;
  const shelf = 0.5 - 1.4 * smooth(0.5, 0.75, vnoise(x / 13, z / 19, 510)) - 0.09 * Math.max(0, e - 26 - 34 * vnoise(s / 160, 5.5, 511));
  if (e >= 6 || top <= foot + 3) { const under = lerp(foot, 0.7, smooth(6, 21, e)); h = e < 6 ? h : Math.max(-11, e < 21 ? under : shelf); }
  // needles that the sea has left standing
  if (e > 20 && low < 0.5 && s < COAST.fjord[0] - 60) { const c = Math.floor(s / 190); for (let k = c - 1; k <= c + 1; k++) { if (hash2(k, 3, 512) > 0.62) continue; const ss = (k + 0.25 + 0.5 * hash2(k, 4, 512)) * 190, dd = coastEdge(ss) + 42 + 150 * hash2(k, 5, 512), r = 6 + 9 * hash2(k, 6, 512), H = W * (0.45 + 0.6 * hash2(k, 7, 512)), q = Math.hypot(s - ss, (d - dd) * 1.15) - r + 0.8 * rough; if (q < 5) h = Math.max(h, q < 0 ? H + 1.5 * (vnoise(x / 5, z / 5, 513) - 0.5) : lerp(H * 0.9, 1, smooth(0, 5, q) ** 0.6)); } }
  // the cleft: the sea comes in; its round head lies some 18 m from the way; both its walls go up in steps on which houses can stand
  { const a = s - COAST.cleft - 9 * Math.sin(d / 38), w = 12 + 0.05 * Math.max(0, d - 60) + 22 * smooth(140, 215, d), q = (d < 70 ? Math.hypot(a, d - 70) : Math.abs(a)) - w; if (d > 12 && q < 40) { const T: [number, number][] = [[0, 1.8], [6.5, 2], [9.5, 10], [16, 10.4], [19, 19], [25, 19.4], [28, 29], [33, 29.5], [38, 62]], g = q < 0 ? Math.max(-5, 1.8 + 2.2 * q) : line(T, q + 0.55 * rough + 3 * (vnoise(x / 30, z / 30, 520) - 0.5)); h = Math.min(h, g); } }
  // the bay where the sea goes out: a floor of wet sand, water in its hollows; an island one can walk to
  { const f = bay; if (f > 0) { const sand = 0.28 + 0.5 * (vnoise(x / 34, z / 15, 514) - 0.5) + 0.12 * (vnoise(x / 6, z / 3, 515) - 0.5), o = Math.hypot(s - COAST.isle[0], d - COAST.isle[1]) + 14 * (vnoise(x / 40, z / 40, 516) - 0.5), isle = 74 * smooth(82, 6, o) ** 0.85 * (1 + 0.12 * (vnoise(x / 9, z / 9, 521) - 0.5)) - 0.5, flat = Math.max(sand - 0.012 * Math.max(0, d - 620), isle); if (d > 7) h = lerp(h, flat, f * smooth(7, 34, d)); else h = lerp(h, W, f * smooth(30, 8, off)); } }
  // the fjord's other wall, some 190 m away
  if (fj > 0) { const o = d - coastEdge(s) - 190 - 60 * (vnoise(s / 300, 7.5, 517) - 0.5); if (o > -20) { const rib = 1 - 2 * Math.abs(vnoise(s / 74, o / 400, 522) - 0.5), oo = o - 46 * (1 - rib) - 16 * (1 - 2 * Math.abs(vnoise(s / 23, o / 120, 523) - 0.5)); h = Math.max(h, -11 + smooth(COAST.fjord[0] - 100, COAST.fjord[0] + 700, s) * (oo < 0 ? 0 : 400 * (1 - Math.exp(-oo / 95)) * (0.5 + 0.95 * (1 - 2 * Math.abs(fbm(x / 310, z / 310, 518, 3) - 0.5))) + 6 * (vnoise(oo / 9, s / 200, 524) - 0.5))); } }
  // the way itself
  h = lerp(h, W + 0.15 * (vnoise(x / 5, z / 5, 519) - 0.5), smooth(12, 6, off));
  return { h: sea + h, level: sea };
};
export const NEW: Record<string, NewShape> = { coast };
void c1;
