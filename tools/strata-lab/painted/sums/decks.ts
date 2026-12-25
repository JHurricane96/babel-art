// @ts-nocheck (runs in Node, whose types this project does not have)
// Is every deck of a day (decks.ts: what the road goes over that is not the land) walked as it should be? By arithmetic, with the page's own code: at each pace, from several places before it, and set down right on
// it, the eye keeps to its middle, at its own height over it, no faster than it allows and without a jolt; people walk on it one behind the other and step up on to it and down again; and it lies on both its banks.
// `walk.mjs decks` runs it, and fails; --blind: as if nobody asked for the deck.
import { cumulativeOf, pointAt } from "../../vista/journey";
import { G, ground, onTop } from "../../vista/land";
import { deckMost, footing, roomOn, treads } from "../decks";
import { Glide, groundAhead, stride, trodden } from "../glide";
import { alongOf, comes, dayOf, goes, held, lead, spur } from "../road";
import { openDay } from "./opened";
const DT = 1 / 30, UP = 4.6;
export function decks(file, paces, blind = false) {
  const { road: R } = openDay(file), end = R.at[R.at.length - 1], onWay = (s) => pointAt(R.way, R.at, Math.max(0, Math.min(end, s))), kept = new Map();
  // (the page's lattice: a point every 2 m, straight between)
  const at = (i, j) => { const k = i * 1e6 + j; let h = kept.get(k); if (h === undefined) { h = onTop(() => ground(i * 2, j * 2)); kept.set(k, (h = Math.max(h, G.level))); } return h; },
    H = (x, z) => { const i = Math.floor(x / 2), j = Math.floor(z / 2), u = x / 2 - i, v = z / 2 - j; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
  return (R.decks ?? []).map((d) => {
    const L = d.line, cum = cumulativeOf(L.map((p) => [p[0], p[1]])), long = cum[cum.length - 1], said = [], say = (ok, text) => said.push([ok, text]),
      /** Where a place lies by it: along, beside, and how high it is there. */
      by = (x, z) => { let best = { v: 1e9, u: 0, y: 0 }; for (let i = 1; i < L.length; i++) { const [ax, az, ay] = L[i - 1], [bx, bz, b] = L[i], l = cum[i] - cum[i - 1], t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (l * l))), v = Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z); if (v < best.v) best = { v, u: cum[i - 1] + l * t, y: ay + (b - ay) * t }; } return best; };
    for (const pace of paces) for (const start of [-500, -497.7, -320, -90, d.mid - d.from]) {
      const under = (s) => (x, z) => footing(blind ? undefined : R, s, x, z, H(x, z)), str = (s, v) => goes(R, s, stride(under(s), onWay, s, v, 1.35 * pace), 1.35 * pace), tread = (x, z, s) => trodden(under(s), x, z) + UP, g = new Glide();
      let along = Math.max(0, d.from + start), going = 0, [x, z] = onWay(along), t = 0, on = 0, off = 0, lo = 1e9, hi = -1e9, fast = 0, jolt = 0, y1, y2, n = 0;
      while (along < d.to + 90 && t < 900) {
        const v = str(along, going), [px, pz] = onWay(along); going += (v - going) * (1 - Math.exp(-DT / 0.8)); along += going * DT;
        const q = Math.hypot(px - x, pz - z), k = q > 0 ? Math.min(q * (1 - Math.exp(-DT / comes(R, along))), Math.max(20, v * 3) * DT) / q : 0; x += (px - x) * k; z += (pz - z) * k; t += DT;
        const y = g.step(DT, tread(x, z, along), under(along)(x, z) + 1.7, going, groundAhead({ along, going, x, z }, end, onWay, str, tread, (s) => comes(R, s)));
        if (++n > 5) jolt = Math.max(jolt, Math.abs(y - 2 * y1 + y2)); y2 = y1; y1 = y;
        const w = by(x, z); if (w.v < 15 && w.u > 0 && w.u < long) { on += DT; off = Math.max(off, w.v); lo = Math.min(lo, y - w.y); hi = Math.max(hi, y - w.y); fast = Math.max(fast, going); }
      }
      const ok = on > 0 && off < 0.6 * d.half && lo > 1.7 && hi < 9 && fast < 1.05 * deckMost(d, 1.35 * pace) + 0.1 && jolt < 0.05;
      say(ok, `${pace}x, ${start < 0 ? `from ${-start} m before it` : "set down on it"}: ${on.toFixed(1)} s on it, at most ${fast.toFixed(1)} m/s and ${off.toFixed(2)} m from its middle, the eye ${lo.toFixed(1)} to ${hi.toFixed(1)} m over it, no jolt over ${(100 * jolt).toFixed(1)} cm`);
    }
    // whoever begins at a place beside the road before it goes over it, and whoever comes back from beyond (nearer than 100 m no view of the day lies: `gorgeAt`, worlds.mjs)
    { const missed = []; for (const o of [-900, -500, -350, -250, -120, 120, 250, 350, 500, 900]) { const s = (o < 0 ? d.from : d.to) + o; if (s < 200 || s > end - 200 || held(R).some(([a, b]) => s > a - 100 && s < b + 100)) continue; const [ax, az] = onWay(s - 5), [bx, bz] = onWay(s + 5), l = Math.hypot(bx - ax, bz - az) || 1, side = [1, -1].map((k) => [(ax + bx) / 2 + ((bz - az) / l) * 30 * k, (az + bz) / 2 - ((bx - ax) / l) * 30 * k]).find(([x, z]) => (ground(x, z), G.level < ground(x, z)));
        if (!side) continue; const p = { x: side[0], z: side[1], at: dayOf(R, s) }, u = spur(R, p); if (!u) continue; const led = lead(R, p, u), [mx, mz] = onWay(d.mid), k = alongOf(led.stones, d.mid), [x, z] = pointAt(led.way, led.wayAt, k + led.past), off = Math.hypot(x - mx, z - mz);
        // (where the lane says that one is in the middle of it, one is there; and on the side one goes to)
        if (off > 9 || k > 0 !== o < 0) missed.push(`${o} m (${off.toFixed(0)} m)`); }
      say(!missed.length, missed.length ? `missed by whoever begins at a place beside the road ${missed.join(", ")} from it: their lane goes past it, or does not know that it is on it` : "nobody misses it who begins at a place beside the road up to 900 m before or beyond it"); }
    // people (herds.ts, `Wayfarer`): a step at a time from one bank to the other
    { let most = 0, wide = 0, sunk = 0, was; for (let s = d.from - 12; s <= d.to + 12; s += 0.25) { const [ax, az] = onWay(s - 2.5), [bx, bz] = onWay(s + 2.5), [cx, cz] = onWay(s), l = Math.hypot(bx - ax, bz - az) || 1, side = 3.4 * roomOn(R, s), x = (ax + bx + 2 * cx) / 4 + ((bz - az) / l) * side, z = (az + bz + 2 * cz) / 4 - ((bx - ax) / l) * side, y = treads(blind ? undefined : R, x, z, H(x, z)), w = by(x, z);
      if (was !== undefined) most = Math.max(most, Math.abs(y - was)); was = y; if (s > d.from + 3 && s < d.to - 3) (wide = Math.max(wide, w.v)), (sunk = Math.max(sunk, w.y - y)); }
      say(wide < d.half && sunk < 0.02 && most < 0.25, `people walk on it, at most ${wide.toFixed(2)} m from its middle, ${(100 * sunk).toFixed(0)} cm in it, and no step of theirs (25 cm) goes up or down by more than ${(100 * most).toFixed(0)} cm`); }
    const [A, B] = [L[0], L[L.length - 1]], gap = Math.min(...Array.from({ length: 40 }, (_, i) => { const [x, z] = pointAt(L.map((p) => [p[0], p[1]]), cum, (long * i) / 39); return ground(x, z); }));
    const lies = [A, B].map(([x, z, y]) => onTop(() => ground(x, z)) - y); say(lies.every((o) => o > -1.4 && o < 1.4), `it lies on both banks: the land there is ${lies.map((o) => `${o > 0 ? "+" : ""}${o.toFixed(1)}`).join(" and ")} m off its ends, and ${(Math.min(A[2], B[2]) - gap).toFixed(0)} m lower under it`);
    return { kind: d.kind, km: dayOf(R, d.from) / 1000, long, said };
  });
}
