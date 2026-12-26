// @ts-nocheck (runs in Node, whose types this project does not have)
// The party over the stones that hang in the air (party.ts), by arithmetic, with the page's own code: does every foot come down on a stone or on the ground, does nobody come through another, turn like a top or go backward; and when we
// stop or change our pace, wherever they are just then, is nobody left in the air or put elsewhere in one frame? `walk.mjs leaps`; --blind: nobody tells them of the stones, to see that it can fail.
import { pointAt } from "../../vista/journey";
import { deckMost, onStones } from "../decks";
import { laid, reach, solid } from "../leapstones";
import { PARTY, Party } from "../party";
import { dayOf } from "../road";
import { openDay } from "./opened";
const DT = 1 / 30, smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, turned = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** `only`: [which part, of how many], to share the work out. */
export function leaps(file: string, { blind = false, only = [0, 1] } = {}) {
  let nth = 0; const mine = () => nth++ % only[1] === only[0];
  const { road: R } = openDay(file), at = (s) => pointAt(R.way, R.at, Math.max(0, s)), out = [];
  for (const d of (R.decks ?? []).map(onStones).filter((q) => q.stones)) {
    const all = d.stones.all, /* (the stones as they are drawn) */ L = laid(all.slice(1, -1)), broad = (i, x, z) => { const l = Math.hypot(x, z); return i && i < all.length - 1 ? solid(L[i - 1], x / l, z / l, true) : 1.5; }, [ax, az] = all[0], [bx, bz] = all[all.length - 1], long = (bx - ax) ** 2 + (bz - az) ** 2,
      // (as `stonesAt` in main.ts has them)
      l = all.map(([x, z, y, r]) => ({ x, z, y, r, s: d.from + (d.to - d.from) * (((x - ax) * (bx - ax) + (z - az) * (bz - az)) / long) })),
      asked = { narrow: (s) => smooth((Math.max(d.from - s, s - d.to) - 10) / 14), rope: () => 0, stones: (s) => (!blind && s > d.from - 40 && s < d.to + 45 ? l : undefined), tread: (x, z) => ((x - ax) * (bx - ax) + (z - az) * (bz - az) > long / 2 ? all[all.length - 1][2] : all[0][2]) }, km = (dayOf(R, d.mid) / 1000).toFixed(2), u = [(bx - ax) / Math.sqrt(long), (bz - az) / Math.sqrt(long)],
      // (how far beside the nearest stone a foot comes down; before the first and after the last there is ground)
      beside = (x, z) => { const f = (x - ax) * u[0] + (z - az) * u[1]; return f < all[0][3] || f > Math.sqrt(long) - all[all.length - 1][3] ? 0 : Math.max(0, Math.min(...L.map((q) => Math.hypot(x - q.x, z - q.z) - reach(q, x - q.x, z - q.z)))); },
      feet = (p, r) => p.all.forEach((o) => { for (const c of o.w.contacts) { const k = beside(c.x * o.size, c.z * o.size); if (k > r.off) (r.off = k), (r.where = `${((c.x * o.size - ax) * u[0] + (c.z * o.size - az) * u[1]).toFixed(1)} m on`); } });
    // is there air between them, and no more than one can leap? (27 December's lay one in the other: that land is laid shorter on most days, and they were not)
    if (mine()) { const air = all.slice(1).map((q, i) => Math.hypot(q[0] - all[i][0], q[1] - all[i][1]) - broad(i, q[0] - all[i][0], q[1] - all[i][1]) - broad(i + 1, all[i][0] - q[0], all[i][1] - q[1])), least = Math.min(...air), most = Math.max(...air); out.push({ km, what: `${all.length - 2} stones, ${least.toFixed(2)} to ${most.toFixed(2)} m of air between them`, near: 9, turn: 0, back: 0, off: 0, fast: 0, behind: 0, stood: 0, bad: least < 0.65 || most > 2.5 }); }
    // over all of it at one pace
    for (const v of [1.15, 3, 6]) {
      if (!mine()) continue;
      const p = new Party(at), r = { km, what: `at ${v} m/s`, near: 9, turn: 0, back: 0, off: 0, fast: 0, behind: 0, stood: 0 };
      let t = 0, was;
      for (let us = d.from - 60, u; us < d.to + 40; us += u * DT) {
        // (we go no faster over the stones than the page has us)
        u = (us > d.from - 22 && us < d.to ? deckMost(d, v) : v) * p.wait(us, v); t += DT; p.step(t, DT, us, u, 1e9, asked); feet(p, r);
        const M = PARTY.map((_, i) => p.one(i, t)); r.behind = Math.max(r.behind, Math.abs(p.s - p.mid() - 3)); if (p.all.some((o) => o.g.still)) r.stood += DT;
        M.forEach((m, i) => {
          for (let j = 0; j < i; j++) r.near = Math.min(r.near, Math.hypot(m.x - M[j].x, m.z - M[j].z));
          if (!was) return;
          r.turn = Math.max(r.turn, Math.abs(turned(Math.atan2(m.dx, m.dz) - Math.atan2(was[i].dx, was[i].dz))) * 57.3 / DT);
          r.fast = Math.max(r.fast, Math.hypot(m.x - was[i].x, m.z - was[i].z) / DT);
          if ((m.x - was[i].x) * m.dx + (m.z - was[i].z) * m.dz < -0.04) r.back++;
        });
        was = M;
      }
      // (side by side on a stone their shoulders all but touch; and whoever jumps from standing goes back into the knees first)
      r.bad = r.near < 0.5 || r.off > 0.06 || r.back > 14 || r.turn > (v < 2 ? 200 : 400) || r.fast > Math.max(7.5, 2.2 * v);
      out.push(r);
    }
    // and from one pace to another, wherever they are
    for (const [v0, v1] of [[1.15, 0], [6, 0], [1.15, 6], [6, 1.15], [0, 1.15], [0, 0]]) {
      if (!mine()) continue;
      const r = { km, what: v0 ? `from ${v0} to ${v1} m/s` : `put there standing${v1 ? `, then on at ${v1} m/s` : ""}`, places: 0, off: 0, going: 0, fast: 0 };
      for (let from = d.from - 22; from < d.to - 10; from += 3.4) {
        const p = new Party(at); let t = 0, us = from - 6 * v0, was; r.places++;
        const long = !v1 ? 780 : 480;
        for (let k = 0; k < long; k++) {
          const v2 = k * DT < (v0 ? 6 : 2) ? v0 : v1, v = v2 > 0.3 && us > d.from - 22 && us < d.to ? deckMost(d, v2) : v2; /* (and we wait for them, as the page does) */ us += v * p.wait(us, v) * DT; t += DT; p.step(t, DT, us, v, 1e9, asked); feet(p, r);
          const M = PARTY.map((_, i) => p.one(i, t));
          if (was) M.forEach((m, i) => (r.fast = Math.max(r.fast, Math.hypot(m.x - was[i].x, m.z - was[i].z) / DT)));
          if (!v1 && k === long - 1) p.all.forEach((o, i) => { if (!o.g.still) r.going++, (r.goes = `${(r.goes ? `${r.goes}; ` : "")}the ${["first", "second", "third"][i]} at ${(o.g.s * o.size - d.from).toFixed(1)} m on, v ${o.g.v.toFixed(1)}, the first belongs at ${(p.s - d.from).toFixed(1)}`); });
          was = M;
        }
      }
      r.bad = r.off > 0.06 || r.going > 0 || r.fast > (Math.max(v0, v1) < 2 ? 8 : 14);
      out.push(r);
    }
  }
  return out;
}
