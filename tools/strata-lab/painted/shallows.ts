/** Where large beasts stand and lie in water, and how deep they are in it. By arithmetic alone, so that `sums/wet.ts` can ask the same.
 * (They stood on the bed wherever that was 0.42 to 1.05 m down, and a beast is laid along what it stands on: where the bank goes down steeply its rump stood high and its head was under water, its horns out of it by themselves. The owner, 2026-12-26, 31.2 km of the trial day.) */
export interface Water {
  /** Whether there is water at a place, and how deep it is (m; between the land's points, not in steps). */
  wet: (x: number, z: number) => boolean;
  deep: (x: number, z: number) => number;
}
/** How deep they are in it (m): standing, to the belly; lying, to where the ridge of the back, the head and the horns are out. Where the bed is deeper they are no deeper in it: nobody sees their feet. */
export const DEEP = { stands: 0.68, lies: 0.6 } as const;
/** Half the length of the largest, with its head put forward (m). */
const HALF = 1.7,
  round = (w: Water, x: number, z: number, r: number, least: number) => {
    for (let k = 0; k < 8; k++) {
      const a = x + Math.cos(k * 0.7854) * r, b = z + Math.sin(k * 0.7854) * r;
      if (!w.wet(a, b) || w.deep(a, b) < least) return false;
    }
    return true;
  };
/** To its belly, and all of it in the water, on a bed that is nearly level: it may walk there, and turn round. */
export const stands = (w: Water, x: number, z: number) => w.wet(x, z) && w.deep(x, z) > 0.5 && w.deep(x, z) < 1.4 && round(w, x, z, HALF, 0.42);
/** Nowhere less deep than it lies: so it lies level, whatever the bed does. */
export const lies = (w: Water, x: number, z: number) => w.wet(x, z) && w.deep(x, z) > DEEP.lies && w.deep(x, z) < 1.8 && round(w, x, z, HALF, DEEP.lies);
