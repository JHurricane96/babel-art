// How high the eye may go where rock hangs over the way: in the tunnel through the glowing caves, and in the canyon's town. The land knows nothing of either, for it has one height at a place (caves.ts, newlands.ts); the view that rises over the way by
// itself, or by hand, went up through the roof and stood in the rock for a while (the owner, 2026-12-26: "The entry had an overhead camera angle which meant we clipped through the tunnel top"). It comes down in good time before a roof, and goes up again behind it.
import { CAVE, caveLine, caveRoof } from "./caves";
import { CAN, canyonWay, townRoof } from "./lands/canyon";
import { placed, told } from "./regions";

type Height = (x: number, z: number) => number;
const EVERY = 4, /** So far below the lowest rock near by (m), in the caves and in the town: the caves' roof is drawn in coarse pieces, and hangs up to 2 m lower than all the sums round about where the hall gives way to the passage. */ CLEAR = [4, 2.2], /** The lowest within so many metres counts (m), and that is evened out: else the view would bob under every bulge. */ REACH = 28,
  /** How steeply it goes down before a roof and up behind it, m for each metre of the way: for who walks, and for who flies along at 30x; from so high it is asked for (m); and over how many metres that is rounded. */ STEEP = [0.3, 0.125], HIGH = 90, ROUND = [14, 44];
interface Roof { land: string; clear: number; from: number; to: number; /** The middle of the way there, m to the side. */ line: (s: number) => number; /** The rock's underside over a place, in the world's heights. */ at: (s: number, d: number, x: number, z: number) => number; /** How high the eye may go along the way, for each of `STEEP`: from where, and every so many metres. */ most: { from: number; y: number[] }[] }
const evened = (l: number[], k: number) => l.map((_, i) => { let sum = 0; for (let j = i - k; j <= i + k; j++) sum += l[Math.max(0, Math.min(l.length - 1, j))]; return sum / (2 * k + 1); });
const ROUND4 = [[3, 1], [-1, 3], [-3, -1], [1, -3]];
export class Roofs {
  private all: Roof[] = [];
  /** Where the caves' mountain counts its heights from (it is a model that lies on the land: the land itself knows nothing of it). */
  private caves?: number;
  constructor(ground: Height) {
    const way = placed("Glowing caves", 700, 0), T = CAN?.town, town = T && placed("Great canyon", T.at, 0);
    if (way) {
      const zero = (this.caves = ground(way.x, way.z) - 0.1);
      this.add("Glowing caves", CLEAR[0], CAVE.mouth - 40, CAVE.out + 40, caveLine, (s, d, x, z) => zero + (caveRoof(s, d, x, z)?.under ?? Infinity));
    }
    if (T && town) {
      const zero = ground(town.x, town.z) - canyonWay(T.at);
      this.add("Great canyon", CLEAR[1], T.at - T.half - 10, T.at + T.half + 10, () => 0, (s, d) => zero + (townRoof((s - T.at) * T.k, d * T.hand)?.under ?? Infinity));
    }
  }
  private add(land: string, clear: number, from: number, to: number, line: Roof["line"], at: Roof["at"]) {
    const n = Math.ceil((to - from) / EVERY) + 1, k = Math.round(REACH / EVERY),
      low = Array.from({ length: n }, (_, i) => { const s = from + i * EVERY; let y = Infinity; for (let q = -6; q <= 6; q += 2) { const p = placed(land, s, line(s) + q)!; y = Math.min(y, at(s, line(s) + q, p.x, p.z) - clear); } return y; }),
      least = low.map((_, i) => Math.min(...low.slice(Math.max(0, i - k), i + k + 1))), bottom = Math.min(...least);
    if (bottom === Infinity) return;
    const most = STEEP.map((steep, j) => {
      const by = Math.ceil(HIGH / steep / EVERY), y = Array.from({ length: n + 2 * by }, (_, i) => least[i - by] ?? Infinity);
      for (let i = 1; i < y.length; i++) y[i] = Math.min(y[i], y[i - 1] + steep * EVERY);
      for (let i = y.length - 2; i >= 0; i--) y[i] = Math.min(y[i], y[i + 1] + steep * EVERY);
      const r = Math.round(ROUND[j] / EVERY / 2);
      return { from: from - by * EVERY, y: evened(evened(y, r), r) };
    });
    this.all.push({ land, clear, from, to, line, at, most });
  }
  /** How high the eye may be at a place (the world's height): under the rock there, and the higher the further off that is. `flying`: 0 for who walks, 1 at 30x. Infinity where there is none far and wide. */
  over(x: number, z: number, flying: number): number {
    let y = Infinity;
    for (const r of this.all) {
      // (its line is told in straight pieces of 20 m, and at each corner one stands still on it for a frame: so by the mean of four places round about)
      const [s, d] = ROUND4.reduce(([a, b], [u, v]) => { const [p, q] = told(r.land, x + u, z + v)!; return [a + p / 4, b + q / 4]; }, [0, 0]),
        // (who is over the way there, not who flies along the wall beside it or walks on the rock above)
        beside = 4 * Math.max(0, Math.abs(d - r.line(s)) - 14),
        [a, b] = r.most.map((l) => { const i = (s - l.from) / EVERY, j = Math.floor(i); return i < 0 || j + 1 >= l.y.length ? Infinity : l.y[j] + (l.y[j + 1] - l.y[j]) * (i - j); });
      if (b === Infinity || beside > 700) continue;
      // (further off than the steeper of them begins, only the other tells: whoever changes from one to the other does not come by there in one step)
      y = Math.min(y, (a === Infinity ? b + (1 - flying) * 1e3 : a + (b - a) * flying) + beside, r.at(s, d, x, z) - 0.6 * r.clear);
    }
    return y;
  }
  /** How high the caves' mountain stands over a place (the world's height); -Infinity where it does not. For who asks whether the sun gets there. */
  top(x: number, z: number): number {
    if (this.caves === undefined) return -Infinity;
    const [s, d] = told("Glowing caves", x, z)!; if (s < CAVE.mouth - 8 || s > CAVE.out + 8 || Math.abs(d - caveLine(s)) > 260) return -Infinity;
    const r = caveRoof(s, d, x, z, 240); return r ? this.caves + r.top : -Infinity;
  }
  /** How far one is past the caves' way out (m; below 0: not out yet, or no caves). */
  past(x: number, z: number): number { return this.caves === undefined ? -Infinity : told("Glowing caves", x, z)![0] - CAVE.out; }
  /** Whether one is under such a roof, or comes to one within `by` metres. */
  near(x: number, z: number, by: number): boolean {
    return this.all.some((r) => { const [s, d] = told(r.land, x, z)!; return s > r.from - by && s < r.to + 10 && Math.abs(d - r.line(s)) < 200; });
  }
}
