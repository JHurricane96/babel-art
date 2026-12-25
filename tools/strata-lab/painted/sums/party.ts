// @ts-nocheck (runs in Node, whose types this project does not have)
// The camera that goes with the party (party.ts), over the whole road of a day at a pace, by arithmetic, with the page's own code over the page's own ground: is it ever thrown about, does it ever come near the land, and how long are the four in
// the picture? And does it go through anything that is built, or through an island's rock, which nobody has asked of its place beside the way (`near`: the least it keeps from any of their faces)? Trees are not asked (they are not known here).  `walk.mjs party` runs it.
import { pointAt } from "../../vista/journey";
import { G, ground, onTop } from "../../vista/land";
import { footing, onStones } from "../decks";
import { GAZE, Gaze, Glide, LOOK, glance, groundAhead, outlook, stride, trodden } from "../glide";
import { anglesOn } from "../angles";
import { Escort, Party, held } from "../party";
import { opensTo } from "../regions";
import { clearOf, comes, dayOf, goes, stretch } from "../road";
import { site } from "../sites";
import { openDay } from "./opened";
const DT = 1 / 30, UP = 4.6, DEG = 180 / Math.PI, turned = (a) => Math.atan2(Math.sin(a), Math.cos(a)), smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How far a place is from a triangle. */
function off(p, a, b, c) {
  const sub = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap), to = (q) => Math.hypot(...sub(p, q)), on = (o, d, t) => [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];
  if (d1 <= 0 && d2 <= 0) return to(a);
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return to(b);
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return to(on(a, ab, d1 / (d1 - d3 || 1e-9)));
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return to(c);
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return to(on(a, ac, d2 / (d2 - d6 || 1e-9)));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return to(on(b, sub(c, b), (d4 - d3) / (d4 - d3 + d5 - d6 || 1e-9)));
  const k = 1 / (va + vb + vc || 1e-9), v = vb * k, w = vc * k; return to([a[0] + ab[0] * v + ac[0] * w, a[1] + ab[1] * v + ac[1] * w, a[2] + ab[2] * v + ac[2] * w]);
}
/** What of all that is built the camera's places (x, y, z, metre of the road) come nearest to, and how near. */
function nearest(R, plots, track) {
  const said = [];
  for (const q of plots) {
    const l = track.filter(([x, , z]) => Math.hypot(x - q.x, z - q.z) < q.r + 40); if (!l.length) continue;
    const it = site(stretch(R, q.s), q.seed, q.as, false, q.nth, clearOf(R, q.s)); if (!it?.near.pos.length) continue;
    const P = it.near.pos, I = it.near.idx, pts = l.map(([x, y, z, m]) => [x - it.x, y - it.y, -(z - it.z), m]), lo = [0, 1, 2].map((k) => Math.min(...pts.map((p) => p[k])) - 4), hi = [0, 1, 2].map((k) => Math.max(...pts.map((p) => p[k])) + 4);
    let best = 1e9, at = 0;
    for (let i = 0; i < I.length; i += 3) {
      const v = [0, 1, 2].map((k) => [P[I[i + k] * 3], P[I[i + k] * 3 + 1], P[I[i + k] * 3 + 2]]), a = [0, 1, 2].map((k) => Math.min(v[0][k], v[1][k], v[2][k])), b = [0, 1, 2].map((k) => Math.max(v[0][k], v[1][k], v[2][k]));
      if ([0, 1, 2].some((k) => a[k] > hi[k] || b[k] < lo[k])) continue;
      for (const p of pts) { if ([0, 1, 2].some((k) => a[k] > p[k] + Math.min(best, 4) || b[k] < p[k] - Math.min(best, 4))) continue; const d = off(p, ...v); if (d < best) (best = d), (at = p[3]); }
    }
    if (best < 4) said.push({ of: q.as ?? q.kind, near: best, day: dayOf(R, at) / 1000 });
  }
  return said.sort((a, b) => a.near - b.near);
}
export function party(file, paces, from = 0, to = 1e9, /** The camera asks nobody how much room there is: that has to fail. */ blind = false) {
  const { road: R, plots } = openDay(file); R.decks = R.decks?.map(onStones);
  const gaps = (R.decks ?? []).filter((d) => d.kind === "stones").map((d) => { const a = d.stones.all, [ax, az] = a[0], [bx, bz] = a[a.length - 1], long = (bx - ax) ** 2 + (bz - az) ** 2; return { from: d.from, to: d.to, l: a.map(([x, z, y, r]) => ({ x, z, y, r, s: d.from + (d.to - d.from) * (((x - ax) * (bx - ax) + (z - az) * (bz - az)) / long) })) }; }), stonesAt = (s) => gaps.find((q) => s > q.from - 40 && s < q.to + 45)?.l;
  const all = R.at[R.at.length - 1], onWay = (s) => pointAt(R.way, R.at, Math.max(0, Math.min(all, s))), kept = new Map(), out = [],
    at = (i, j) => { const k = i * 1e6 + j; let h = kept.get(k); if (h === undefined) kept.set(k, (h = Math.max(onTop(() => ground(i * 2, j * 2)), G.level))); return h; },
    H = (x, z) => { const i = Math.floor(x / 2), j = Math.floor(z / 2), u = x / 2 - i, v = z / 2 - j; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
  const old = new Map((openDay(file).road.decks ?? []).filter((d) => d.stones).map((d) => [d.site, d.stones.site])); for (const q of plots) if (old.has(q.as)) q.as = old.get(q.as);
  const angles = blind ? [] : anglesOn(R);
  for (const pace of paces) {
    const track = [];
    const most = 1.35 * pace, under = (s) => (x, z) => footing(R, s, x, z, H(x, z)), stridden = (s, v) => goes(R, s, stride(under(s), onWay, s, v, most), most), behind = (s) => comes(R, s), tread = (x, z, s) => trodden(under(s), x, z) + UP,
      glide = new Glide(), gaze = new Gaze(), them = new Party(onWay), escort = new Escort(), end = Math.min(all - 60, to);
    let along = from, going = 0, [x, z] = onWay(from), n = 0, was, v0, seen = 0, low = 1e9, lowAt = 0, fast = 0, y = under(from)(x, z) + UP, beside = 0; const jolts = [], lost = [], hidden = []; let asked1 = 0, hid = 0;
    gaze.yaw = glance(x, z, (m) => onWay(from + m)).yaw;
    const free = (m, side, far) => { if (blind) return far; const [ax, az] = onWay(m - 6), [bx, bz] = onWay(m + 6), [cx, cz] = onWay(m), l = Math.hypot(bx - ax, bz - az) || 1, h = Math.max(under(m)(cx, cz) + 3, y - 1); let r = 0; for (let d = 1.5; d <= far; d += 1.5) { if (H(cx + ((bz - az) / l) * side * d, cz - ((bx - ax) / l) * side * d) > h - 2.6) break; r = d; } return r; };
    // (as `top` in main.ts; trees are not known here)
    const top = (on, right, least) => { const s = along + on, [ax, az] = onWay(s - 40), [bx, bz] = onWay(s + 40), [px, pz] = onWay(s), l = Math.hypot(bx - ax, bz - az) || 1; return H(px + ((bz - az) / l) * right, pz - ((bx - ax) / l) * right) + least - tread(...onWay(along), along) + UP; };
    while (along < end) {
      const v = stridden(along, going), [px, pz] = onWay(along); going += (v - going) * (1 - Math.exp(-DT / 0.8)); along += going * DT; n++;
      const off = Math.hypot(px - x, pz - z), k = off > 0 ? Math.min(off * (1 - Math.exp(-DT / behind(along))), Math.max(20, v * 3) * DT) / off : 0; x += (px - x) * k; z += (pz - z) * k;
      them.step(n * DT, DT, along, going, all, stonesAt); escort.step(DT, along, them.mid(stonesAt), going, R.decks, free, (d) => opensTo(d.line[d.line.length >> 1][0], d.line[d.line.length >> 1][1]), angles, top);
      const [ox, oz] = escort.over(DT, onWay, along), cx = x + ox, cz = z + oz, base = glide.step(DT, tread(x, z, along), under(along)(x, z) + 1.7, going, groundAhead({ along, going, x, z }, end, onWay, stridden, tread, behind)); y = base + escort.up;
      const h = H(cx, cz), wide = Math.hypot(ox, oz) > 0.5; if (wide) y = Math.max(y, h + escort.least);
      const mid = them.mid(stonesAt), [mx, mz] = onWay(mid), d = Math.hypot(mx - cx, mz - cz), az = Math.atan2(mx - cx, mz - cz), lo = Math.atan2(under(them.mid(stonesAt))(mx, mz) + 1.2 - y, d), { yaw } = glance(x, z, (m) => onWay(Math.min(all, along + m))), b = escort.beside, look = held(escort, az, lo, d, yaw, 0, 0.42);
      gaze.step(DT, look.yaw, look.pitch, GAZE[0], () => 0, 0.22 + 0.22 * b * smooth(2, 7, going));
      if (n < 60) { was = undefined; continue; }
      // (does the land hide them? asked of the first, the middle and the last)
      if (n % 5 === 0) { asked1++; const behind1 = [-3, 0, 3].filter((m) => { const [ax, az1] = onWay(mid + m), a = under(mid + m)(ax, az1) + 1.2; for (let t = 0.1; t < 0.95; t += 0.05) if (H(cx + (ax - cx) * t, cz + (az1 - cz) * t) > y + (a - y) * t) return true; return false; }).length; if (behind1 > 1) { hid++; const l = hidden[hidden.length - 1]; if (l && along - l[1] < 60) l[1] = along; else hidden.push([along, along]); } }
      const e = turned(az - gaze.yaw), up1 = lo - gaze.pitch; if (Math.abs(e) < 0.6 && Math.abs(up1) < 0.36) seen++; else if (!lost.length || along - lost[lost.length - 1][1] > 60) lost.push([along, along]); else lost[lost.length - 1][1] = along;
      if (b > 0.3) beside += DT; if (wide && y - h - escort.least + 1.9 < low) (low = y - h - escort.least + 1.9), (lowAt = along);
      if (wide) { const l = track[track.length - 1]; if (!l || Math.hypot(cx - l[0], y - l[1], cz - l[2]) > 0.7) track.push([cx, y, cz, along]); }
      const p = [cx, y, cz]; if (was) { const w = p.map((q, i) => (q - was[i]) / DT), j = v0 ? Math.hypot(...w.map((q, i) => q - v0[i])) : 0; fast = Math.max(fast, Math.hypot(...w)); if (j > 1.6) { const l = jolts[jolts.length - 1]; if (l && along - l.s < 20) l.j = Math.max(l.j, j); else jolts.push({ s: along, j }); } v0 = w; } was = p;
      if (globalThis.TRACE && n % 15 === 0) globalThis.TRACE.push([pace, dayOf(R, along) / 1000, escort.right, escort.on, e * DEG, d, y - h, gaze.pitch * DEG]);
    }
    out.push({ touches: nearest(R, plots, track), pace, km: (along - from) / 1000, seen: seen / (n - 60), hid: hid / Math.max(1, asked1), hidden: hidden.map((q) => ({ day: dayOf(R, q[0]) / 1000, long: q[1] - q[0] })), beside, low, lowAt: dayOf(R, lowAt) / 1000, fast, jolts: jolts.map((q) => ({ day: dayOf(R, q.s) / 1000, by: q.j })), lost: lost.map((q) => dayOf(R, q[0]) / 1000) });
  }
  return out;
}
