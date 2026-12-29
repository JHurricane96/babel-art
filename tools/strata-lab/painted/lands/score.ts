// The score of a day's land, as in music: which scenes it has, where, and with what measures (docs/strata-lands-anew.md). What one says of a land in one sentence stays; all else is laid out from the day's number.
// A land gives `lay`, which lays one out by its rules, and `faults`, which says what is wrong with it. A layout is made good by its rules, not by choosing among many: the first of a few that has no fault is taken (measured: `sums/scores.ts`).
// Which it was lies in the day's file (`LandData.scores`), and a page without a file finds the same.
import { mulberry } from "../../vista/common";

/** A stretch with one idea: its middle and how far it reaches to both sides of that (m into the land); which side of the way it is told for (1: as the land's own, -1: the other). */
export interface Scene { name: string; at: number; half: number; hand: 1 | -1 }
/** The day's chance, one number after another. */
export class Dice {
  private next: () => number;
  constructor(seed: number) { this.next = mulberry(seed); }
  one = () => this.next();
  /** Between two numbers. */
  from = (a: number, b: number) => a + (b - a) * this.next();
  /** A whole number from a to b, both of them too. */
  whole = (a: number, b: number) => Math.floor(this.from(a, b + 1));
  chance = (p: number) => this.next() < p;
  pick = <T>(l: readonly T[]): T => l[Math.min(l.length - 1, Math.floor(this.next() * l.length))];
}
/** The day's number, one more each day. */
export const dayOf = (seed: number) => Math.round(Date.UTC(Math.floor(seed / 10000), (Math.floor(seed / 100) % 100) - 1, seed % 100) / 864e5) || seed;
/** The how-manieth time a land comes that has every third day (regions.ts, `newOnes`): what must not come twice running goes round by this, for to look back at the last three days' layouts one would have to know theirs, and so on without end. */
export const timesOf = (seed: number) => Math.floor(dayOf(seed) / 3);
export interface LandOf<S> { name: string; lay: (seed: number, go: number) => S; faults: (s: S) => string[] }
/** So many are tried at most; if all have a fault, the one with the fewest. */
export const TRIES = 12;
export function chosen<S>(l: LandOf<S>, seed: number): { go: number; score: S; faults: string[] } {
  let best: { go: number; score: S; faults: string[] } | undefined;
  for (let go = 0; go < TRIES; go++) { const score = l.lay(seed, go), faults = l.faults(score); if (!best || faults.length < best.faults.length) best = { go, score, faults }; if (!faults.length) break; }
  return best!;
}
