// @ts-nocheck (runs in Node, whose types this project does not have)
// Is the camera ever thrown up or down on the walk? The whole road of a day at a pace, frame by frame, with the very code the page looks ahead, strides and glides with (glide.ts), over the ground as the page has it:
// a point every 2 m, straight between. A jolt is a frame in which its climb changes by more than 5 cm from the last. `walk.mjs jolts` runs it, and fails; --blind: the look ahead as it was till 2026-12-25.
import { pointAt } from "../../vista/journey";
import { G, ground } from "../../vista/land";
import { Glide, LOOK, groundAhead, outlook, stride, trodden } from "../glide";
import { footing } from "../decks";
import { comes, dayOf, goes } from "../road";
import { openDay } from "./opened";
const UP = 4.6, DT = 1 / 30, SIDE = 64;
/** The ground as the page reads it: the lattice's points, each asked for once. */
function lattice() {
  const tiles = new Map(), at = (i, j) => { const k = Math.floor(i / SIDE) * 1e5 + Math.floor(j / SIDE); let t = tiles.get(k); if (!t) tiles.set(k, (t = new Float32Array(SIDE * SIDE).fill(NaN))); const o = (j & (SIDE - 1)) * SIDE + (i & (SIDE - 1)); if (t[o] !== t[o]) { const h = ground(i * 2, j * 2); t[o] = Math.max(h, G.level); } return t[o]; };
  return (x, z) => { const i = Math.floor(x / 2), j = Math.floor(z / 2), u = x / 2 - i, v = z / 2 - j; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
}
export function jolts(file, paces, blind = false, starts = 1) {
  const { road: R } = openDay(file), H = lattice(), way = R.way, at = R.at, end = at[at.length - 1], onWay = (s) => pointAt(way, at, Math.max(0, Math.min(at[at.length - 1], s))), out = [];
  // (whether a ridge throws it up hangs on where the looks ahead happen to fall: 11.804 km of 20261224 did from three starts and not from a fourth, the tester. So from several, some metres apart)
  for (const pace of paces) for (let k = 0; k < starts; k++) {
    const from = 2.3 * k;
    const most = 1.35 * pace, g = new Glide(), under = (s) => (x, z) => footing(R, s, x, z, H(x, z)), behind = (s) => comes(R, s), stridden = (s, v) => goes(R, s, stride(under(s), onWay, s, v, most), most), tread = (x, z, s) => trodden(under(s), x, z) + UP;
    let along = from, going = 0, [x, z] = onWay(from), y1, y2, n = 0, over = 1e9, step = 0;
    const found = [];
    while (along < end - 45) {
      // (as `walk` and `pose` in main.ts)
      const v = stridden(along, going), [px, pz] = onWay(along);
      going += (v - going) * (1 - Math.exp(-DT / 0.8)); along += going * DT;
      const off = Math.hypot(px - x, pz - z), k = off > 0 ? Math.min(off * (1 - Math.exp(-DT / behind(along))), Math.max(20, v * 3) * DT) / off : 0;
      x += (px - x) * k; z += (pz - z) * k;
      const ahead = blind ? Array.from({ length: Math.round(outlook(going) / LOOK) }, (_, i) => { const s = along + going * (LOOK * (i + 1) - 0.5); return tread(...onWay(s), s); }) : groundAhead({ along, going, x, z }, end, onWay, stridden, tread, behind),
        y = g.step(DT, tread(x, z, along), under(along)(x, z) + 1.7, going, ahead);
      if (++n > 30) { const j = y - 2 * y1 + y2, last = found[found.length - 1]; over = Math.min(over, y - under(along)(x, z)); step = Math.max(step, Math.abs(y - y1)); if (Math.abs(j) > 0.05) { if (last && n - last.n < 30) { if (Math.abs(j) > Math.abs(last.j)) (last.j = j), (last.s = along); last.n = n; } else found.push({ n, j, s: along }); } }
      y2 = y1; y1 = y;
    }
    out.push({ pace, from, km: (along - from) / 1000, over, step, found: found.map((q) => ({ way: q.s / 1000, day: dayOf(R, q.s) / 1000, cm: q.j * 100 })) });
  }
  return out;
}
