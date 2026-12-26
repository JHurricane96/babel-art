// @ts-nocheck (runs in Node, whose types this project does not have)
// Is the camera ever thrown up or down on the walk? The whole road of a day at a pace, frame by frame, with the very code the page looks ahead, strides and glides with (glide.ts), over the ground as the page has it:
// a point every 2 m, straight between. A jolt is a frame in which its climb changes by more than 5 cm from the last.
// And does the view turn as a head does? A jerk is a frame in which it turns by JERK degrees a second faster or slower than in the last. (It is said, too, where it goes round the other way than the road: no fault where that runs back beside itself within a metre or two and passes one on either side. Without what the walk looks round for by itself, `lean`, which has a spring of its own.)
// `walk.mjs jolts` runs it, and fails; --blind: the look ahead and the turning as they were till 2026-12-25.
import { pointAt } from "../../vista/journey";
import { G, ground, onTop } from "../../vista/land";
import { GAZE, Gaze, Glide, LOOK, glance, groundAhead, outlook, stride, trodden } from "../glide";
import { footing } from "../decks";
import { comes, dayOf, goes } from "../road";
import { openDay } from "./opened";
const UP = 4.6, DT = 1 / 30, SIDE = 64, DEG = 180 / Math.PI;
/** (The spring's own hardest pull is 2 degrees a second in a frame.) */
export const JERK = 2.5;
/** The turning as it was. */
function before(g, x, z, y, H, onWay, along) {
  const [tx, tz] = onWay(along + 90), u = tx - x, v = tz - z, d = Math.hypot(u, v), w = 0.9;
  if (d <= 20) return;
  g.v += (w * w * Math.atan2(Math.sin(Math.atan2(u, v) - g.yaw), Math.cos(Math.atan2(u, v) - g.yaw)) - 2 * w * g.v) * DT; g.v = Math.max(-0.22, Math.min(0.22, g.v));
  g.w += (w * w * (Math.max(-0.26, Math.min(0.2, 0.6 * Math.atan2(H(tx, tz) + 4 - y, d) - 0.02)) - g.pitch) - 2 * w * g.w) * DT;
  g.yaw += g.v * DT; g.pitch += g.w * DT;
}
/** The ground as the page reads it: the lattice's points, each asked for once. */
function lattice() {
  const tiles = new Map(), at = (i, j) => { const k = Math.floor(i / SIDE) * 1e5 + Math.floor(j / SIDE); let t = tiles.get(k); if (!t) tiles.set(k, (t = new Float32Array(SIDE * SIDE).fill(NaN))); const o = (j & (SIDE - 1)) * SIDE + (i & (SIDE - 1)); if (t[o] !== t[o]) { const h = onTop(() => ground(i * 2, j * 2)); t[o] = Math.max(h, G.level); } return t[o]; };
  return (x, z) => { const i = Math.floor(x / 2), j = Math.floor(z / 2), u = x / 2 - i, v = z / 2 - j; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
}
export function jolts(file, paces, blind = false, starts = 1) {
  const { road: R } = openDay(file), H = lattice(), way = R.way, at = R.at, end = at[at.length - 1], onWay = (s) => pointAt(way, at, Math.max(0, Math.min(at[at.length - 1], s))), out = [];
  // (whether a ridge throws it up hangs on where the looks ahead happen to fall: 11.804 km of 20261224 did from three starts and not from a fourth, the tester. So from several, some metres apart)
  for (const pace of paces) for (let k = 0; k < starts; k++) {
    const from = 2.3 * k;
    const most = 1.35 * pace, g = new Glide(), under = (s) => (x, z) => footing(R, s, x, z, H(x, z)), behind = (s) => comes(R, s), stridden = (s, v) => goes(R, s, stride(under(s), onWay, s, v, most), most), tread = (x, z, s) => trodden(under(s), x, z) + UP;
    let along = from, going = 0, [x, z] = onWay(from), y1, y2, n = 0, over = 1e9, step = 0;
    const found = [], jerks = [], gaze = new Gaze(); let turned = 0, tipped = 0, hard = 0, v0 = 0, w0 = 0, p0, head, laps = 0; const against = [];
    gaze.yaw = glance(x, z, (m) => onWay(from + m)).yaw;
    while (along < end - 45) {
      // (as `walk` and `pose` in main.ts)
      const v = stridden(along, going), [px, pz] = onWay(along);
      going += (v - going) * (1 - Math.exp(-DT / 0.8)); along += going * DT;
      const off = Math.hypot(px - x, pz - z), k = off > 0 ? Math.min(off * (1 - Math.exp(-DT / behind(along))), Math.max(20, v * 3) * DT) / off : 0;
      x += (px - x) * k; z += (pz - z) * k;
      const ahead = blind ? Array.from({ length: Math.round(outlook(going) / LOOK) }, (_, i) => { const s = along + going * (LOOK * (i + 1) - 0.5); return tread(...onWay(s), s); }) : groundAhead({ along, going, x, z }, end, onWay, stridden, tread, behind),
        y = g.step(DT, tread(x, z, along), under(along)(x, z) + 1.7, going, ahead);
      if (++n > 30) { const j = y - 2 * y1 + y2, last = found[found.length - 1]; over = Math.min(over, y - under(along)(x, z)); step = Math.max(step, Math.abs(y - y1)); if (Math.abs(j) > 0.05) { if (last && n - last.n < 30) { if (Math.abs(j) > Math.abs(last.j)) (last.j = j), (last.s = along); last.n = n; } else found.push({ n, j, s: along }); } }
      // (and where it looks, as `walk` has it)
      if (blind) before(gaze, x, z, y1 ?? y, H, onWay, along);
      else {
        const { yaw, far, round } = glance(x, z, (m) => onWay(Math.min(end, along + m))), [tx, tz] = onWay(Math.min(end, along + GAZE[0]));
        gaze.step(DT, yaw, Math.max(-0.26, Math.min(0.2, 0.6 * Math.atan2(under(Math.min(end, along + GAZE[0]))(tx, tz) + 4 - (y1 ?? y), Math.max(20, Math.hypot(tx - x, tz - z))) - 0.02)), far, round);
      }
      const v1 = p0 ? ((gaze.yaw - p0[0]) / DT) * DEG : 0, w1 = p0 ? ((gaze.pitch - p0[1]) / DT) * DEG : 0;
      if (n > 60) { const j = Math.max(Math.abs(v1 - v0), Math.abs(w1 - w0)), last = jerks[jerks.length - 1]; turned = Math.max(turned, Math.abs(v1)); tipped = Math.max(tipped, Math.abs(w1)); hard = Math.max(hard, j); if (j > JERK) { if (last && n - last.n < 30) { if (j > last.j) (last.j = j), (last.s = along); last.n = n; } else jerks.push({ n, j, s: along }); } }
      // (a whole turn more or less than the road made: it went round the other way)
      if (off > 0) { const h = Math.atan2(px - x, pz - z); head = head === undefined ? gaze.yaw : head + Math.atan2(Math.sin(h - head), Math.cos(h - head)); const l = Math.round((gaze.yaw - head) / 2 / Math.PI); if (l !== laps && Math.abs(gaze.yaw - head - l * 2 * Math.PI) < 1) against.push(dayOf(R, along) / 1000), (laps = l); }
      p0 = [gaze.yaw, gaze.pitch]; v0 = v1; w0 = w1;
      y2 = y1; y1 = y;
    }
    out.push({ pace, from, km: (along - from) / 1000, over, step, turned, tipped, hard, against, jerks: jerks.map((q) => ({ way: q.s / 1000, day: dayOf(R, q.s) / 1000, by: q.j })), found: found.map((q) => ({ way: q.s / 1000, day: dayOf(R, q.s) / 1000, cm: q.j * 100 })) });
  }
  return out;
}
