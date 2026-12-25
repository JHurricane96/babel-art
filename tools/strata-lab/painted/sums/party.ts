// @ts-nocheck (runs in Node, whose types this project does not have)
// The camera that goes with the party (party.ts), over the whole road of a day at a pace, by arithmetic, with the page's own code over the page's own ground: is it ever thrown about, does it ever come near the land, and how long are the four in
// the picture? Trees are not asked (they are not known here).  `walk.mjs party` runs it.
import { pointAt } from "../../vista/journey";
import { G, ground, onTop } from "../../vista/land";
import { footing, onStones } from "../decks";
import { GAZE, Gaze, Glide, LOOK, glance, groundAhead, outlook, stride, trodden } from "../glide";
import { Escort, Party } from "../party";
import { opensTo } from "../regions";
import { alongOf, comes, dayOf, goes, markOf } from "../road";
import { openDay } from "./opened";
const DT = 1 / 30, UP = 4.6, DEG = 180 / Math.PI, turned = (a) => Math.atan2(Math.sin(a), Math.cos(a)), smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function party(file, paces, from = 0, to = 1e9) {
  const { road: R } = openDay(file); R.decks = R.decks?.map(onStones);
  const gaps = (R.decks ?? []).filter((d) => d.kind === "stones").map((d) => { const a = d.stones.all, [ax, az] = a[0], [bx, bz] = a[a.length - 1], long = (bx - ax) ** 2 + (bz - az) ** 2; return { from: d.from, to: d.to, l: a.map(([x, z, y, r]) => ({ x, z, y, r, s: d.from + (d.to - d.from) * (((x - ax) * (bx - ax) + (z - az) * (bz - az)) / long) })) }; }), stonesAt = (s) => gaps.find((q) => s > q.from - 40 && s < q.to + 45)?.l;
  const all = R.at[R.at.length - 1], onWay = (s) => pointAt(R.way, R.at, Math.max(0, Math.min(all, s))), kept = new Map(), out = [],
    at = (i, j) => { const k = i * 1e6 + j; let h = kept.get(k); if (h === undefined) kept.set(k, (h = Math.max(onTop(() => ground(i * 2, j * 2)), G.level))); return h; },
    H = (x, z) => { const i = Math.floor(x / 2), j = Math.floor(z / 2), u = x / 2 - i, v = z / 2 - j; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
  for (const pace of paces) {
    const most = 1.35 * pace, under = (s) => (x, z) => footing(R, s, x, z, H(x, z)), stridden = (s, v) => goes(R, s, stride(under(s), onWay, s, v, most), most), behind = (s) => comes(R, s), tread = (x, z, s) => trodden(under(s), x, z) + UP,
      glide = new Glide(), gaze = new Gaze(), them = new Party(onWay), escort = new Escort(), end = Math.min(all - 60, to);
    let along = from, going = 0, [x, z] = onWay(from), n = 0, was, v0, seen = 0, low = 1e9, lowAt = 0, fast = 0, y = under(from)(x, z) + UP, beside = 0; const jolts = [], lost = [];
    gaze.yaw = glance(x, z, (m) => onWay(from + m)).yaw;
    const free = (m, side, far) => { const [ax, az] = onWay(m - 6), [bx, bz] = onWay(m + 6), [cx, cz] = onWay(m), l = Math.hypot(bx - ax, bz - az) || 1, h = Math.max(under(m)(cx, cz) + 3, y - 1); let r = 0; for (let d = 1.5; d <= far; d += 1.5) { if (H(cx + ((bz - az) / l) * side * d, cz - ((bx - ax) / l) * side * d) > h - 1.5) break; r = d; } return r; };
    while (along < end) {
      const v = stridden(along, going), [px, pz] = onWay(along); going += (v - going) * (1 - Math.exp(-DT / 0.8)); along += going * DT; n++;
      const off = Math.hypot(px - x, pz - z), k = off > 0 ? Math.min(off * (1 - Math.exp(-DT / behind(along))), Math.max(20, v * 3) * DT) / off : 0; x += (px - x) * k; z += (pz - z) * k;
      them.step(n * DT, DT, along, going, all); escort.step(DT, along, them.mid(stonesAt), going, R.decks, free, (d) => opensTo(d.line[d.line.length >> 1][0], d.line[d.line.length >> 1][1]));
      const [ox, oz] = escort.over(DT, onWay, along), cx = x + ox, cz = z + oz, base = glide.step(DT, tread(x, z, along), under(along)(x, z) + 1.7, going, groundAhead({ along, going, x, z }, end, onWay, stridden, tread, behind)); y = base + escort.up;
      const h = H(cx, cz), wide = Math.hypot(ox, oz) > 0.5; if (wide) y = Math.max(y, h + 1.9);
      const mid = them.mid(stonesAt), [mx, mz] = onWay(mid), d = Math.hypot(mx - cx, mz - cz), az = Math.atan2(mx - cx, mz - cz), lo = Math.atan2(under(them.mid(stonesAt))(mx, mz) + 1.2 - y, d), { yaw } = glance(x, z, (m) => onWay(Math.min(all, along + m))), b = escort.beside, back = az + Math.max(-0.42, Math.min(0.42, turned(yaw - az)));
      gaze.step(DT, back + turned(az - back) * b, Math.min(0, lo + 0.26) * (1 - b) + Math.max(-0.5, lo + 0.06) * b, GAZE[0], () => 0, 0.22 + 0.22 * b * smooth(2, 7, going));
      if (n < 60) { was = undefined; continue; }
      const e = turned(az - gaze.yaw); if (Math.abs(e) < 0.6) seen++; else if (!lost.length || along - lost[lost.length - 1][1] > 60) lost.push([along, along]); else lost[lost.length - 1][1] = along;
      if (b > 0.3) beside += DT; if (wide && y - h < low) (low = y - h), (lowAt = along);
      const p = [cx, y, cz]; if (was) { const w = p.map((q, i) => (q - was[i]) / DT), j = v0 ? Math.hypot(...w.map((q, i) => q - v0[i])) : 0; fast = Math.max(fast, Math.hypot(...w)); if (j > 1.6) { const l = jolts[jolts.length - 1]; if (l && along - l.s < 20) l.j = Math.max(l.j, j); else jolts.push({ s: along, j }); } v0 = w; } was = p;
      if (globalThis.TRACE && n % 15 === 0) globalThis.TRACE.push([pace, dayOf(R, along) / 1000, escort.right, escort.on, e * DEG, d, y - h, gaze.pitch * DEG]);
    }
    out.push({ pace, km: (along - from) / 1000, seen: seen / (n - 60), beside, low, lowAt: dayOf(R, lowAt) / 1000, fast, jolts: jolts.map((q) => ({ day: dayOf(R, q.s) / 1000, by: q.j })), lost: lost.map((q) => dayOf(R, q[0]) / 1000) });
  }
  return out;
}
