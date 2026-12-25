// What stands at one place in a new country and nowhere else: the arch at a headland, the ring of stones, the beast's bones in the canyon's wall. The countries laid along the way (regions.ts, `BYWAY`)
// know where they want them: `s` metres into the land (0 to 5000), `d` metres to the side its sea or gorge lies on. The road takes them up among all that is built (road.ts, `plots`).
import { G, ground } from "../vista/land";
import type { Params } from "../concept/models/types";
import { CANYON, COAST, FLOOD, MOOR, coastEdge, rimAt } from "./newlands";
import { type Placed, placed } from "./regions";

/** One piece: how it is turned: its x goes on along the way, or out to the side (as `d` does), and so far round from there (radians); whether its foot is on the ground or at the water; and how much higher or lower. */
interface Piece { model: string; seed?: number; params?: Params; s: number; d: number; to?: "on" | "out"; round?: number; at?: "ground" | "water" | "rim"; up?: number; size?: number; afloat?: boolean }
const ring = (n: number, r: number, s: number, d: number, p: (i: number) => Partial<Piece>): Piece[] => Array.from({ length: n }, (_, i) => ({ model: "menhir", s: s + r * Math.cos((i * 6.2832) / n), d: d + r * Math.sin((i * 6.2832) / n), round: (i * 6.2832) / n, ...p(i) }));
/** The headland within so many metres of a place along the coast, where the cliff stands out furthest. */
const headland = (s: number) => { let best = s; for (let k = s - 230; k <= s + 230; k += 10) if (coastEdge(k) > coastEdge(best)) best = k; return best; };
const stack = (s: number, off: number, seed: number, h: number): Piece => ({ model: "seastack", seed, params: { h }, s, d: coastEdge(s) + off, at: "water", round: seed });
const MARKS: Record<string, () => Piece[][]> = {
  "Sea cliffs": () => {
    const h1 = headland(800), h2 = headland(1950);
    return [
      [{ model: "seaarch", seed: 1, s: h1, d: coastEdge(h1) - 5, to: "out", at: "water" }],
      [stack(h1 - 260, 95, 0, 48), stack(h1 - 205, 150, 1, 30)],
      [stack(h2 + 40, 70, 2, 55), stack(h2 + 95, 120, 3, 36), stack(h2 - 20, 160, 4, 25)],
      // (the island one can walk to)
      [{ model: "ruin", seed: 2, s: COAST.isle[0], d: COAST.isle[1], size: 1.5 }, { model: "standing", seed: 1, s: COAST.isle[0] - 22, d: COAST.isle[1] - 9 }],
      // (boats that the sea has left lying)
      [{ model: "sailboat", seed: 1, s: 3090, d: 46, round: 0.6, up: -0.5 }, { model: "sailboat", seed: 4, s: 3132, d: 72, round: 2.1, up: -0.5 }],
    ];
  },
  "Great canyon": () => [
    // (its wall's face lies 1.5 m behind its middle; one sees it from the bench)
    [{ model: "giantbones", seed: 0, s: 2760, d: -15, up: -0.4 }],
    // (from the rim over to a piece of the plain that was left standing: newlands.ts, `CANYON.lookout`)
    [{ model: "ropebridge", seed: 0, params: { span: CANYON.lookout[2] }, s: CANYON.lookout[0], d: rimAt(CANYON.lookout[0]) + CANYON.lookout[2] / 2 - 2, to: "out", at: "rim" }, { model: "cairn", seed: 2, s: CANYON.lookout[0] + 7, d: rimAt(CANYON.lookout[0]) + CANYON.lookout[2] + CANYON.lookout[1] - 4 }],
  ],
  "Misty moor": () => [
    [...ring(9, 13.5, MOOR.ring[0], MOOR.ring[1], (i) => ({ seed: i % 6, params: { h: 3.4 + ((i * 7) % 5) * 0.4 } })), { model: "trilithon", seed: 1, s: MOOR.ring[0], d: MOOR.ring[1], round: 0.5 }],
    // (two rows of stones that lead to it)
    Array.from({ length: 12 }, (_, i) => ({ model: "menhir", seed: (i * 5) % 6, params: { h: 2 + ((i * 3) % 4) * 0.3 }, s: 1390 + 24 * (i >> 1), d: i % 2 ? 8 : -8, round: i })),
    [{ model: "ruin", seed: 0, s: MOOR.castle[0] - 6, d: MOOR.castle[1], size: 2.2 }, { model: "ruin", seed: 3, s: MOOR.castle[0] + 13, d: MOOR.castle[1] + 6, size: 1.7, round: 1.4 }],
    [{ model: "plankbridge", seed: 1, params: { span: 13 }, s: MOOR.brook, d: 0, up: 0, at: "water", size: 1 }],
  ],
  "Flooded forest": () => [
    [{ model: "ruin", seed: 4, s: FLOOD.stair[0], d: FLOOD.stair[1], size: 1.6 }],
    [{ model: "flatboat", seed: 0, s: 2060, d: 34, at: "water", round: 0.5, afloat: true }, { model: "flatboat", seed: 2, s: 2110, d: 58, at: "water", round: 2, afloat: true }],
    [{ model: "flatboat", seed: 1, s: 2560, d: 40, at: "water", round: 1.1, afloat: true }],
    [{ model: "lotusbed", seed: 0, s: 2300, d: 22, at: "water" }, { model: "lotusbed", seed: 1, s: 2326, d: 31, at: "water" }, { model: "lotusbed", seed: 2, s: 2350, d: 20, at: "water" }],
  ],
};
export interface Stood { model: string; seed: number; params: Params; x: number; y: number; z: number; fx: number; fz: number; size: number; afloat?: boolean; r: number }
/** A group of them as it stands, by its name ("Sea cliffs/0"). */
export function marksOf(name: string): Stood[] | undefined {
  const [land, nth] = name.split("/"),
    l = MARKS[land]?.()[Number(nth)];
  return l?.flatMap((p) => {
    const o = placed(land, p.s, p.d);
    if (!o) return [];
    const [ax, az] = p.to === "out" ? o.out : o.on,
      // (what is told by the side has its other side where that is mirrored: seen from the way it is the same)
      t = (p.round ?? 0) * o.side, c = Math.cos(t), s = Math.sin(t), k = p.to === "out" ? 1 : o.side,
      h = ground(o.x, o.z), rim = p.at === "rim" ? ground(...((q: Placed) => [q.x, q.z] as [number, number])(placed(land, p.s, 0)!)) : 0,
      y = p.at === "water" ? (G.level > -1e8 ? G.level : h) : p.at === "rim" ? rim : h;
    return [{ model: p.model, seed: p.seed ?? 0, params: p.params ?? {}, x: o.x, y: y + (p.up ?? 0), z: o.z, fx: k * (ax * c - az * s), fz: k * (ax * s + az * c), size: p.size ?? 1, afloat: p.afloat, r: REACH[p.model] ?? 4 }];
  });
}
/** How far they reach (m): nothing else is built there, and nothing grows. */
const REACH: Record<string, number> = { seaarch: 30, seastack: 14, giantbones: 30, ropebridge: 20, menhir: 1.6, trilithon: 3, ruin: 9, sailboat: 5, flatboat: 4, lotusbed: 6, plankbridge: 7 };
/** All there are in this day, by name. */
export const marksHere = (): string[] => Object.entries(MARKS).flatMap(([land, l]) => (placed(land, 0, 0) ? l().map((_, i) => `${land}/${i}`) : []));
