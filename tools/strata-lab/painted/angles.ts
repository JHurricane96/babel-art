// Where the camera sees the party from elsewhere than behind them (party.ts, `Escort`): each angle belongs to a place, for what is to be seen there, and never to a clock. The way there and back is slow, by time, and nothing is ever cut. (The owner, 2026-12-25:
// "I think the camera work in general needs some polish"; the lead's first round of angles.) Arithmetic only.
import type { Road } from "./road";
import { placed } from "./regions";

/** One angle: from where to where along the road (m, of the party's middle); where the camera is meanwhile: metres on from their middle, metres to the right, metres over the way; how much of the look is at them (0: ahead, as on the walk), how far that is tipped up
 * from them and turned to the right of them (radians), and how near the ground it may come. */
export interface Angle { from: number; to: number; on: number; right: number; up: number; look: number; tip: number; turn: number; least: number; /** To whichever side it is already (`right` is then how far, `turn` as if that were the right). */ either?: boolean }
/** The same by its country: metres along the way through it, and `right` and `turn` to the side it calls its own (newlands.ts, `d`). */
interface At extends Angle { land: string }
const deg = Math.PI / 180;
export const ANGLES: readonly At[] = [
  // low and close beside them on the ridge, with the land open behind them
  { land: "Floating islands", from: 1610, to: 1760, on: 4, right: -4.6, up: 1.5, look: 1, tip: 4 * deg, turn: 0, least: 1.2 },
  // far off and small, under the great island's mountain
  { land: "Floating islands", from: 2050, to: 2300, on: -14, right: -58, up: 9, look: 1, tip: 14.5 * deg, turn: -10 * deg, least: 2.4 },
  // from ahead and above, where they gather on the large stone
  { land: "Floating islands", from: 3642, to: 3728, on: 12, right: 11, up: 6.4, look: 1, tip: 4 * deg, turn: 0, least: 2.4, either: true },
];
/** Those of a day's road. */
export function anglesOn(R: Road): Angle[] {
  const out: Angle[] = [], near = (x: number, z: number) => { let best = 1e9, at = 0; for (let i = 0; i < R.way.length; i++) { const e = Math.hypot(R.way[i][0] - x, R.way[i][1] - z); if (e < best) (best = e), (at = R.at[i]); } return [at, best]; };
  for (const { land, ...a } of ANGLES) {
    const p = placed(land, a.from, 0), q = placed(land, a.to, 0);
    if (!p || !q) continue;
    const [from, d0] = near(p.x, p.z), [to, d1] = near(q.x, q.z);
    // (the road leaves a country's own way where it must)
    if (d0 > 25 || d1 > 25 || to - from < 0.6 * (a.to - a.from) || to - from > 1.6 * (a.to - a.from)) continue;
    out.push({ ...a, from, to, right: a.right * p.side, turn: a.turn * p.side });
  }
  return out;
}
