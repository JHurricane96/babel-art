// How the thunderstorm is made (squall.ts): what its cells are filled by. By itself, for the worker that fills them.
import type { Filling } from "../concept/stage/stormfill";
/** How low it hangs over the land and how high it goes (m), how fast it climbs (m/s), how far off all but a third of it is lost in the air (m). */
export const SHAPE: Filling & { clear: number } = { base: 620, top: 4300, climb: 13, grows: 0.01, seed: 3, clear: 15000 };
