// People at work together, as places: who, where and turned which way, all from a seed, so that no two days have the same crew. The page (or a scene) sets them down.
// Metres; `u` the way they work toward, `v` along the row; `turn` round the upright as three.js turns it: they face (cos turn, -sin turn) in u and v.
import { lerp, rng } from "./mesh";
import type { Params } from "./types";

export interface Hand { kind: string; u: number; v: number; turn: number; /** Where in the round of its work it begins (0 to 1). */ at: number }
const num = (v: unknown, or: number) => (v === undefined ? or : Number(v));

/** Planters in a row across a flooded terrace, all facing the same way and going backward: the row bends, somebody is a step behind, two stand close and talk, a gap is left; one brings
 * more seedlings on a yoke, and an old one or a child looks on from the bank (`bank`: how far behind them it is). */
export function planters(seed: number, P: Params = {}): Hand[] {
  const R = rng(Math.floor(seed) * 1613 + 29), n = Math.round(num(P.n, 4 + R() * 6)), bow = (R() - 0.5) * 1.6, slant = (R() - 0.5) * 0.22, gap = 1 + Math.floor(R() * (n - 2)), pair = 1 + Math.floor(R() * (n - 2)), out: Hand[] = [];
  let v = 0, last = -1;
  for (let i = 0; i < n; i++) {
    let k = Math.floor(R() * 3); if (k === last && R() < 0.8) k = (k + 1 + Math.floor(R() * 2)) % 3; last = k;
    out.push({ kind: ["folk-planter", "folk-planter-2", "folk-planter-3"][k], u: (R() - 0.5) * 0.7 - (R() < 0.15 ? 0.9 : 0), v, turn: (R() - 0.5) * 0.45, at: R() });
    v += i === pair ? 0.95 : lerp(1.25, 1.9, R()) + (i === gap ? 1.6 + R() * 1.5 : 0);
  }
  const mid = v / 2, long = v; for (const h of out) { h.v -= mid; h.u += slant * h.v + bow * (2 * h.v / long) ** 2; }
  if (R() < 0.75) out.push({ kind: R() < 0.5 ? "folk-pails" : "folk-pails-2", u: -2.4 - R() * 2, v: (R() - 0.5) * long * 0.8, turn: (R() < 0.5 ? 1 : -1) * (0.9 + R() * 0.7), at: R() });
  if (R() < 0.6 && P.bank !== undefined) out.push({ kind: ["folk-sit", "folk-child", "folk-child-2"][Math.floor(R() * 3)], u: -num(P.bank, 6), v: (R() - 0.5) * long, turn: (R() - 0.5) * 0.8, at: R() });
  return out;
}
/** Salt workers among the heaps: some rake, each toward a heap of its own (`heaps`: where they lie), one or two cut blocks, one hauls. */
export function saltcrew(seed: number, P: Params = {}, heaps: { u: number; v: number; r: number }[] = [{ u: 0, v: 0, r: 1.4 }]): Hand[] {
  const R = rng(Math.floor(seed) * 1907 + 5), n = Math.min(heaps.length * 2, Math.round(num(P.n, 2 + R() * 3))), out: Hand[] = [], free = (u: number, v: number, r: number) => heaps.every((h) => Math.hypot(h.u - u, h.v - v) > h.r + 0.7) && out.every((h) => Math.hypot(h.u - u, h.v - v) > r);
  const first = Math.floor(R() * 3);
  for (let i = 0, tries = 0; i < n && tries < 60; tries++) {
    const h = heaps[Math.floor(R() * heaps.length)], a = R() * 6.283, d = h.r + 1.15 + R() * 0.5, u = h.u + Math.cos(a) * d, v = h.v + Math.sin(a) * d; if (!free(u, v, 1.8)) continue;
    // (the board is drawn toward whoever holds it: they stand beside the heap, and face past it)
    out.push({ kind: ["folk-salt-rake", "folk-salt-rake-2", "folk-salt-rake-3"][(i + first) % 3], u, v, turn: Math.PI - a + (R() < 0.5 ? 1 : -1) * (0.5 + 0.4 * R()), at: R() }); i++;
  }
  const far = Math.max(...heaps.map((h) => Math.hypot(h.u, h.v) + h.r));
  for (let i = 0, m = R() < 0.4 ? 2 : 1, tries = 0; i < m && tries < 40; tries++) { const a = R() * 6.283, d = far + 4 + R() * 4, u = Math.cos(a) * d, v = Math.sin(a) * d; if (!free(u, v, 5.5)) continue; out.push({ kind: "folk-salt-cut", u, v, turn: R() * 6.283, at: R() }); i++; }
  return out;
}
