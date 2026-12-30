// The trees on the floating islands: what each island's kind promises (newlands.ts, `IsleKind`), and not what the country grows on the whole. Each island's are found once, by its number and in its own measure, so that every
// laying of the land has the same ones.
import { TREE_KINDS, hash2, vnoise } from "../vista/common";
import { type Top } from "../vista/aloft";
import { marksHere, marksOf } from "./marks";

const kind = (n: string) => TREE_KINDS.findIndex((t) => t.name === n);
interface Sort { of: string; h: [number, number] }
interface Rule {
  sorts: Sort[];
  /** So many (on an island of 80 m from its middle to its edge; more on a larger one), no nearer to each other than this, and to the way (m). */
  many: number;
  apart: number;
  off: number;
  /** In rows: so far from one to the next, and from tree to tree. */
  rows?: [number, number];
  /** Only by the water's edge; or only round the island's marks, so near. */
  shore?: boolean;
  near?: number;
}
const RULES: Record<string, Rule> = {
  wood: { sorts: [{ of: "birch", h: [11, 16] }, { of: "birch", h: [10, 15] }, { of: "stone-pine", h: [11, 16] }], many: 38, apart: 5.5, off: 8 },
  orchard: { sorts: [{ of: "olive", h: [4.2, 6] }], many: 16, apart: 6, off: 12, rows: [9, 7.5] },
  meadow: { sorts: [{ of: "oak", h: [12, 16] }], many: 2, apart: 25, off: 20 },
  lake: { sorts: [{ of: "willow", h: [8, 11] }], many: 4, apart: 11, off: 12, shore: true },
  rock: { sorts: [{ of: "stone-pine", h: [8, 10] }], many: 1, apart: 9, off: 12 },
  ridge: { sorts: [{ of: "stone-pine", h: [7, 10] }], many: 5, apart: 14, off: 9 },
  // (woods on the mountain's flanks, a tree by each house below)
  great: { sorts: [{ of: "birch", h: [10, 15] }, { of: "stone-pine", h: [11, 17] }, { of: "stone-pine", h: [9, 14] }, { of: "oak", h: [11, 15] }], many: 120, apart: 6.5, off: 16 },
  gardens: { sorts: [{ of: "olive", h: [4.2, 6] }, { of: "olive", h: [4, 5.6] }, { of: "cypress", h: [9, 13] }], many: 80, apart: 6, off: 12, rows: [10, 8] },
  ruin: { sorts: [{ of: "cypress", h: [9, 14] }], many: 6, apart: 4.5, off: 9, near: 24 },
};
const kept = new WeakMap<Top, number[]>();
/** All of an island's, six numbers each: x, its foot's height, z, how tall (m), kind, which one of it. */
export function grove(t: Top, k: number): number[] {
  const had = kept.get(t);
  if (had) return had;
  const out: number[] = [], R = RULES[t.kind], r = t.reach;
  kept.set(t, out);
  if (!R) return out;
  const marks = marksHere().flatMap((n) => marksOf(n) ?? []).filter((m) => Math.hypot(m.x - t.x, m.z - t.z) < r + 20),
    want = Math.max(1, Math.round(R.many * Math.min(1.6, R.many > 8 ? ((r / 80) ** 2) : 1))),
    /** How high the ground is there, or nothing if none can stand there. */
    fits = (x: number, z: number, h: number) => {
      if (t.inside(x, z) < 3 + 0.22 * h) return undefined;
      const { h: y, level } = t.ground(x, z), wet = (a: number, d: number) => { const q = t.ground(x + Math.cos(a) * d, z + Math.sin(a) * d); return q.level > q.h; };
      if (level > y || (t.trodden && Math.abs(t.local(x, z)[1]) < R.off)) return undefined;
      const round = [0, 1, 2, 3].map((i) => t.ground(x + 1.5 * Math.cos(i * 1.5708), z + 1.5 * Math.sin(i * 1.5708)).h);
      if (Math.max(...round) - Math.min(...round) > (R.shore ? 2 : 1.1)) return undefined;
      if (R.shore && ![0, 1, 2, 3, 4, 5, 6, 7].some((i) => wet(i * 0.7854, 5))) return undefined;
      if (marks.some((m) => Math.hypot(m.x - x, m.z - z) < m.r + 1.5 + 0.2 * h)) return undefined;
      if (R.near && marks.length && !marks.some((m) => Math.hypot(m.x - x, m.z - z) < m.r + R.near!)) return undefined;
      for (let i = 0; i < out.length; i += 6) if (Math.hypot(out[i] - x, out[i + 2] - z) < R.apart) return undefined;
      return Math.min(y, ...round) - 0.05;
    },
    put = (x: number, z: number, n: number) => {
      const s = R.sorts[Math.floor(hash2(k, n, 961) * R.sorts.length * 0.999)], h = s.h[0] + (s.h[1] - s.h[0]) * hash2(k, n, 962), y = fits(x, z, h);
      if (y !== undefined) out.push(x, y, z, h, kind(s.of), Math.floor(hash2(k, n, 963) * 97));
    };
  if (R.rows) {
    // (rows along the way's direction, here and there one missing, more to the middle of the island)
    const [w, l] = R.rows, places: [number, number, number][] = [];
    for (let i = -Math.ceil(r / l); i <= r / l; i++) for (let j = -Math.ceil(r / w); j <= r / w; j++) places.push([(i + (j & 1 ? 0.5 : 0) + 0.3 * (hash2(i + 500, j + 500 * k, 964) - 0.5)) * l, (j + 0.25 * (hash2(i + 500, j + 500 * k, 965) - 0.5)) * w, (i + 200) * 400 + j + 200]);
    const [ux, uz] = t.along;
    // (what stands together is chosen from one side of the island, not one here and one there)
    const a = 6.283 * hash2(k, 1, 966), full = places.map(([u, v, n]) => ({ u, v, n, w: Math.hypot(u - 0.42 * r * Math.cos(a), v - 0.2 * r * Math.sin(a)) + 9 * hash2(n, k, 967) })).sort((p, q) => p.w - q.w);
    for (const { u, v, n } of full) if (out.length / 6 < want && hash2(n, k, 968) > 0.14) put(t.x + u * ux + v * uz, t.z + u * uz - v * ux, n);
    return out;
  }
  for (let n = 0; n < 900 && out.length / 6 < want; n++) {
    const a = 6.2832 * hash2(k, n, 969), d = Math.sqrt(hash2(k, n, 970)) * r, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d;
    // (a wood has thick places and clearings)
    if (R.many > 20 && vnoise(x / 21, z / 21, 971) < 0.36) continue;
    put(x, z, n);
  }
  return out;
}
