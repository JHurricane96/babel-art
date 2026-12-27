// @ts-nocheck (runs in Node, whose types this project does not have)
// Does the road go up or down a wall anywhere? Whoever walks on it is drawn upright, and goes up that wall as in a lift (the owner, of the pass, 2026-12-26: "people seem to walk vertically"). By arithmetic, over the whole road of a day,
// on the way itself and where people walk beside it: every stretch on which one climbs or falls by more than `most` metres for each metre of the way, taken over three metres, so that a step at a bridge's end is none. `walk.mjs steep` runs it.
import { pointAt } from "../../vista/journey";
import { G, ground, onTop } from "../../vista/land";
import { footing, roomOn, shoulder } from "../decks";
import { dayOf, metreOf } from "../road";
import { openDay } from "./opened";
export function steep(file, most = 0.7, lanes = [0, 2.8, 4.1, -2.8, -4.1]) {
  const { road: R, spots } = openDay(file), H = (x, z) => Math.max(onTop(() => ground(x, z)), G.level), at = (m) => pointAt(R.way, R.at, m), /* (as far as one can walk: the bar's end) */ end = Math.min(R.at[R.at.length - 1], metreOf(R, spots[spots.length - 1].at + 2000)), kept = new Map(), found = [], OVER = 6, last = lanes.map(() => []);
  let worst = 0, where = 0;
  for (let m = 3; m < end - 3; m += 0.5) {
    const [ax, az] = at(m - 2.5), [bx, bz] = at(m + 2.5), [cx, cz] = at(m), l = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / l, uz = (bz - az) / l;
    lanes.forEach((d, i) => {
      // (as herds.ts has them, `Wayfarer`)
      const side = d ? d * Math.min(roomOn(R, m), shoulder(at, H, kept, m, Math.sign(d))) : 0, x = (ax + bx + 2 * cx) / 4 + uz * side, z = (az + bz + 2 * cz) / 4 - ux * side, y = footing(R, m, x, z, H(x, z)), q = last[i];
      q.push([x, y, z]); if (q.length <= OVER) return; const [x0, y0, z0] = q.shift(), g = Math.abs(y - y0) / Math.max(0.5, Math.hypot(x - x0, z - z0));
      if (g > worst) (worst = g), (where = dayOf(R, m) / 1000);
      if (g < most) return;
      const f = found.find((o) => m - o.to < 12); if (f) (f.to = m), (f.most = Math.max(f.most, g)), f.low = Math.min(f.low, y, y0), f.high = Math.max(f.high, y, y0); else found.push({ from: m - OVER / 2, to: m, most: g, low: Math.min(y, y0), high: Math.max(y, y0) });
    });
  }
  return { km: end / 1000, worst, where, found: found.map((o) => ({ km: dayOf(R, o.from) / 1000, long: o.to - o.from, most: o.most, high: o.high - o.low })) };
}
