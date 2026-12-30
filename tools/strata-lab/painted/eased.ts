// Where the road is steeper than anybody walks, and is no climb, the land is eased under it: a river's bank is cut back, a gully filled, half of each, till one goes up and down there at an easy slope. The way is sought round such places
// (../vista/journey.ts), but now and then there is none: on 29 December 2026 it went 21 m down into a gully and up again within 35 m, through a stream of lava at its bottom; and what is lower than 4.4 m counts for no wall there. Whoever walks
// is drawn upright, and went up and down it as in a lift (`walk.mjs steep`). (A rule for the way itself, to go round those too, was tried and led it 4 km further on two days of thirteen, and over a worse place on one: 2026-12-26.)
// Once, when the day's file is made (worlds.mjs); the land cuts it as it cuts the climbs (../vista/bench.ts).
import { beside } from "../vista/bench";
import { pointAt } from "../vista/journey";
import { G, ground, land } from "../vista/land";
import { footing } from "./decks";
import { REGIONS } from "./regions";
import { type Road, metreOf } from "./road";
import type { Spot } from "./survey";

/** From where on it is too steep (m up for each m, over three metres; `steep` looks for 0.7), and what is made of it. */
const TOO = 0.66, GRADE = 0.45,
  /** So far to each side of such a place it may be changed (m), and how wide the strip is (half; people walk up to 4.1 m beside the way). */
  FAR = 70, HALF = 3.8,
  /** What changes the land by less than this (m) is left as it is. */
  LEAST = 0.6,
  /** Where the land under the road was made for it by hand, with walls and drops beside it: there only on open ground. And on top of the islands not at all. */
  MADE = ["Glowing caves", "Great canyon"], ALOFT = "Floating islands";
/** As far as one can walk: to the bar's end, two kilometres past the day's last place. */
export function eased(R: Road, places: Spot[]): [number, number, number, number][][] {
  const L = land(), end = Math.floor(Math.min(R.at[R.at.length - 1], places.length ? metreOf(R, places[places.length - 1].at + 2000) + FAR : 1e9)) - 1, at = (m: number) => pointAt(R.way, R.at, m), out: [number, number, number, number][][] = [],
    // (how high one goes there, on the water where there is some, and whether there is)
    high = new Float64Array(end + 1), wet = new Uint8Array(end + 1), bad = new Uint8Array(end + 1),
    aside = (m: number, d: number) => { const [x, z] = at(m), [a, b] = at(Math.max(0, m - 2.5)), [c, e] = at(Math.min(end, m + 2.5)), l = Math.hypot(c - a, e - b) || 1; return [x + ((e - b) / l) * d, z - ((c - a) / l) * d] as const; };
  for (const d of [-3.4, 3.4, 0]) {
    const tread = new Float64Array(end + 1);
    for (let m = 0; m <= end; m++) { const [x, z] = aside(m, d), h = ground(x, z); high[m] = G.lava ? h : Math.max(h, G.level); wet[m] = !G.lava && G.level > h ? 1 : 0; tread[m] = footing(R, m, x, z, high[m]); }
    for (let m = 3; m <= end; m++) if (Math.abs(tread[m] - tread[m - 3]) > 3 * TOO) bad[m - 1] = bad[m - 2] = 1;
  }
  const mine = (m: number) => { const [x, z] = at(m), k = L.region ? L.region[Math.floor(L.n - z / L.cell) * L.n + Math.floor(x / L.cell)] : 0, name = k ? REGIONS[k - 1].name : ""; return name !== ALOFT && !(MADE.includes(name) && [-20, -14, -8, 8, 14, 20].some((d) => { const v = ground(...aside(m, d)) - high[m]; return v > 6 || v < -10; })) && !R.climbs?.some((c) => m > c.from - 20 && m < c.to + 20) && !R.decks?.some((d) => m > d.from - 30 && m < d.to + 30); };
  for (let m = 1; m < end; m++) {
    if (!bad[m] || !mine(m)) continue;
    let to = m; for (let k = m; k <= Math.min(end, to + 25); k++) if (bad[k]) to = k;
    // (what goes no steeper from any place near by lies between two bounds: so far filled up, and so far cut down. Halfway between them half of it is; but by water nothing is filled, the bank goes down to it as it is)
    const a = Math.max(1, m - FAR), b = Math.min(end - 1, to + FAR), n = b - a + 1, up = high.slice(a, b + 1), low = high.slice(a, b + 1);
    for (let i = 1; i < n; i++) (up[i] = Math.max(up[i], up[i - 1] - GRADE)), (low[i] = Math.min(low[i], low[i - 1] + GRADE));
    for (let i = n - 2; i >= 0; i--) (up[i] = Math.max(up[i], up[i + 1] - GRADE)), (low[i] = Math.min(low[i], low[i + 1] + GRADE));
    // (over a stream of lava as high as it stands beside the strip, too, for it runs down across it)
    const dry = low.map((_, i) => { let y = -1e9; for (let d = -9; d <= 9; d += 1.5) { const h = ground(...aside(a + i, d)); if (G.lava && G.level > h) y = Math.max(y, G.level + 0.5 - beside(Math.max(0, Math.abs(d) - HALF))); } return y; });
    for (let i = 1; i < n; i++) dry[i] = Math.max(dry[i], dry[i - 1] - GRADE);
    for (let i = n - 2; i >= 0; i--) dry[i] = Math.max(dry[i], dry[i + 1] - GRADE);
    const by = wet.subarray(a, b + 1).some(Boolean), line = Array.from(up, (u, i) => Math.max(dry[i], by ? low[i] : (u + low[i]) / 2)), soft = line.map((_, i) => { let s = 0, w = 0; for (let k = -4; k <= 4; k++) if (i + k >= 0 && i + k < n) (s += (5 - Math.abs(k)) * line[i + k]), (w += 5 - Math.abs(k)); return s / w; });
    // from where to where it is another than the land is: from the bad place outward, till for some metres it is not
    const other = (i: number) => Math.abs(soft[i] - high[a + i]) > 0.12, reach = (from: number, by: 1 | -1) => { let i = from, last = from; for (; i >= 0 && i < n && Math.abs(i - last) < 5; i += by) if (other(i)) last = i; return Math.max(0, Math.min(n - 1, last + 6 * by)); },
      from = reach(m - a, -1), till = reach(to - a, 1);
    if (!soft.some((y, i) => i >= from && i <= till && Math.abs(y - high[a + i]) > LEAST)) { m = to + 1; continue; }
    let path: [number, number, number, number][] = [];
    const done = () => { if (path.length > 1) out.push(path); path = []; };
    for (let i = from; ; i = Math.min(till, i + 4)) {
      const [x, z] = at(a + i), w = HALF * Math.min(1, (3 + Math.min(i - from, till - i)) / 9);
      if (wet[a + i] || !mine(a + i)) done();
      else {
        // (never below water that stands beside it)
        let y = soft[i]; for (const d of [-13, -9, -5, 5, 9, 13]) { const [p, q] = aside(a + i, d), h = ground(p, q); if (!G.lava && G.level > h && y < G.level + 0.4) y = Math.max(y, Math.min(high[a + i], G.level + 0.4)); }
        path.push([Math.round(x * 16) / 16, Math.round(z * 16) / 16, Math.round(y * 50) / 50, Math.round(w * 10) / 10]);
      }
      if (i >= till) break;
    }
    done();
    // (the next one near by begins from what has been made here)
    for (let i = from; i <= till; i++) if (!wet[a + i]) high[a + i] = soft[i];
    m = to + 1;
  }
  return out;
}
