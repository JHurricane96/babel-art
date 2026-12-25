// @ts-nocheck (runs in Node, whose types this project does not have)
// The party over the stones that hang in the air (party.ts), by arithmetic, with the page's own code: does everybody leap from stone to stone and stand on them between, does nobody come through another, turn like a top or go backward; and when we
// stop or change our pace, wherever they are just then, is nobody left in the air or put elsewhere in one frame? `walk.mjs leaps`; --blind: as it was before they were told of the stones, to see that it can fail.
import { pointAt } from "../../vista/journey";
import { onStones } from "../decks";
import { PARTY, Party } from "../party";
import { ACT } from "../poses";
import { dayOf } from "../road";
import { openDay } from "./opened";
const DT = 1 / 30, names = Object.fromEntries(Object.entries(ACT).map(([k, v]) => [v, k])), who = PARTY.map((o) => o.kind.slice(6)), smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, turned = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function leaps(file: string, { blind = false } = {}) {
  const { road: R } = openDay(file), at = (s) => pointAt(R.way, R.at, Math.max(0, s)), out = [];
  for (const d of (R.decks ?? []).map(onStones).filter((q) => q.stones)) {
    const all = d.stones.all, [ax, az] = all[0], [bx, bz] = all[all.length - 1], long = (bx - ax) ** 2 + (bz - az) ** 2,
      // (as `stonesAt` in main.ts has them)
      l = all.map(([x, z, y, r]) => ({ x, z, y, r, s: d.from + (d.to - d.from) * (((x - ax) * (bx - ax) + (z - az) * (bz - az)) / long) })),
      asked = { narrow: (s) => smooth((Math.max(d.from - s, s - d.to) - 10) / 14), rope: () => 0, stones: (s) => (s > d.from - 40 && s < d.to + 45 ? l : undefined) }, told = blind ? undefined : asked.stones, km = (dayOf(R, d.mid) / 1000).toFixed(2);
    // over all of it at one pace
    for (const v of [1.15, 3, 6]) {
      const p = new Party(at), r = { km, what: `at ${v} m/s`, near: 9, turn: 0, back: 0, off: 0, fast: 0, acts: {} };
      let t = 0, was;
      for (let us = d.from - 60; us < d.to + 40; us += v * DT) {
        t += DT; p.step(t, DT, us, v, 1e9, told);
        const M = PARTY.map((_, i) => p.one(i, t, asked));
        M.forEach((m, i) => {
          for (let j = 0; j < i; j++) r.near = Math.min(r.near, Math.hypot(m.x - M[j].x, m.z - M[j].z));
          const act = names[m.to && m.to[2] > 0.5 ? m.to[0] : m.clip]; if (!["walk", "run", "leap"].includes(act)) r.acts[`${who[i]} ${act}`] = (r.acts[`${who[i]} ${act}`] ?? 0) + DT;
          if (m.y !== undefined && m.clip !== ACT.leap && !(m.to && m.to[0] === ACT.leap)) r.off = Math.max(r.off, Math.min(...l.map((q) => Math.hypot(m.x - q.x, m.z - q.z) - q.r)));
          if (!was) return;
          r.turn = Math.max(r.turn, Math.abs(turned(Math.atan2(m.dx, m.dz) - Math.atan2(was[i].dx, was[i].dz))) * 57.3 / DT);
          r.fast = Math.max(r.fast, Math.hypot(m.x - was[i].x, m.z - was[i].z) / DT);
          if ((m.x - was[i].x) * m.dx + (m.z - was[i].z) * m.dz < -0.002) r.back++;
        });
        was = M;
      }
      r.bad = r.near < 0.9 || r.off > 0.05 || r.back > 0 || r.turn > (v < 2 ? 200 : 400) || r.fast > Math.max(9, 5 * v);
      out.push(r);
    }
    // and from one pace to another, wherever they are
    for (const [v0, v1] of [[1.15, 0], [6, 0], [1.15, 6], [6, 1.15], [0, 1.15], [0, 0]]) {
      const r = { km, what: v0 ? `from ${v0} to ${v1} m/s` : `put there standing${v1 ? `, then on at ${v1} m/s` : ""}`, places: 0, air: 0, fast: 0 };
      for (let from = d.from - 22; from < d.to - 10; from += 1.7) {
        const p = new Party(at); let t = 0, us = from - 6 * v0, was; r.places++;
        for (let k = 0; k < 480; k++) {
          const v = k * DT < (v0 ? 6 : 2) ? v0 : v1; us += v * DT; t += DT; p.step(t, DT, us, v, 1e9, told);
          const M = PARTY.map((_, i) => p.one(i, t, asked));
          if (was) M.forEach((m, i) => (r.fast = Math.max(r.fast, Math.hypot(m.x - was[i].x, m.z - was[i].z) / DT)));
          if (!v1 && k === 479) r.air += M.filter((m) => m.clip === ACT.leap).length;
          was = M;
        }
      }
      // (who has just begun to run dashes for a frame or two)
      r.bad = r.air > 0 || r.fast > (Math.max(v0, v1) < 2 ? 12 : v1 > v0 ? 55 : 36);
      out.push(r);
    }
  }
  return out;
}
