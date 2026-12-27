// @ts-nocheck (runs in Node, whose types this project does not have)
// Does one look at what one goes by? The whole road of a day at a pace, by arithmetic, with the page's own gaze (glide.ts) and what it looks at (looks.ts), over the page's own ground. Of what is built or floats by the road
// (herds and people come and go, and are left out): how many things one goes by near enough, how many one has had well inside the picture for three seconds, and how long one looks straight ahead without a break.
// `walk.mjs looks` runs it; --blind: straight ahead only.
import { pointAt } from "../../vista/journey";
import { G, ground, onTop, tops } from "../../vista/land";
import { GAZE, Gaze, glance, stride } from "../glide";
import { Looks, overDeck, worthOf } from "../looks";
import { look, score } from "../survey";
import { footing } from "../decks";
import { comes, dayOf, goes } from "../road";
import { opensTo } from "../regions";
import { openDay } from "./opened";
const DT = 1 / 30, DEG = 180 / Math.PI, turned = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function looks(file, paces, blind = false, to = 1e9) {
  const { road: R, plots } = openDay(file), end = Math.min(R.at[R.at.length - 1] - 100, to), onWay = (s) => pointAt(R.way, R.at, Math.max(0, Math.min(R.at[R.at.length - 1], s))), kept = new Map(),
    H = (x, z) => { const i = Math.round(x / 4), j = Math.round(z / 4), k = i * 1e6 + j; let h = kept.get(k); if (h === undefined) { h = onTop(() => ground(i * 4, j * 4)); kept.set(k, (h = Math.max(h, G.level))); } return h; },
    things = plots.map((q) => { const [worth, far] = worthOf(q.kind), k = q.kind === "isle" ? Number(q.as.split(":")[1]) : -1; return { id: `${q.kind}:${Math.round(q.x)}:${Math.round(q.z)}`, x: q.x, z: q.z, y: q.kind === "isle" ? tops()[k].ground(q.x, q.z).h - 45 : H(q.x, q.z) + (q.kind === "skystone" ? 60 : 5), worth, far, near: Math.max(12, 0.8 * (q.r ?? 8)), r: q.r ?? 8, kind: q.kind }; }), out = [];
  for (const pace of paces) {
    const most = 1.35 * pace, gaze = new Gaze(), eyes = new Looks(); let along = 0, going = 0, [x, z] = onWay(0), now = 0, n = 0, ahead = 0, longest = 0, where = 0, off = 0, hard = 0, v0 = 0, w0 = 0; const near = new Map(), had = new Map();
    gaze.yaw = glance(x, z, (m) => onWay(m)).yaw; eyes.land();
    while (along < end) {
      const under = (s) => (a, b) => footing(R, s, a, b, H(a, b)), v = n % 5 ? undefined : goes(R, along, stride(under(along), onWay, along, going, most), most); var want = v ?? want; going += (want - going) * (1 - Math.exp(-DT / 0.8)); along += going * DT; now += DT; eyes.now = now; n++;
      const [px, pz] = onWay(along), k = 1 - Math.exp(-DT / comes(R, along)); x += (px - x) * k; z += (pz - z) * k;
      const y = under(along)(x, z) + 4.6, { yaw, far, round } = glance(x, z, (m) => onWay(along + m)), me = { x, y, z, az: yaw, v: going }, side = blind ? 0 : opensTo(x, z), d = blind ? undefined : R.decks?.map((d) => overDeck(d, along, going, opensTo)).find((o) => o), here = things.filter((t) => Math.abs(t.x - x) < 1100 && Math.abs(t.z - z) < 1100 && !(t.kind === "isle" && Math.hypot(t.x - x, t.z - z) < t.r + 20)),
        sees = (s) => { for (let i = 1; i < 16; i++) if (H(x + ((s.x - x) * i) / 16, z + ((s.z - z) * i) / 16) > y + ((s.y + 2 - y) * i) / 16) return false; return true; };
      if (!blind && !d && n % 15 === 0) eyes.choose(me, here, sees, (o) => score(look(H, x, z, yaw + o, 9000)), side); if (d) (eyes.at = undefined), (eyes.last = now);
      const q = eyes.where(me); if (d) gaze.step(DT, yaw + d.off, -d.down, GAZE[0], () => 0); else if (q) gaze.step(DT, q.yaw, q.pitch ?? 0, GAZE[0], () => 0); else gaze.step(DT, yaw, 0, far, round);
      if (n > 60) hard = Math.max(hard, Math.abs(gaze.v - v0) * DEG, Math.abs(gaze.w - w0) * DEG); v0 = gaze.v; w0 = gaze.w;
      if (n % 15) continue;
      if (globalThis.TRACE) globalThis.TRACE.push([pace, dayOf(R, along) / 1000, turned(gaze.yaw - yaw) * DEG, gaze.pitch * DEG, d ? "bridge" : eyes.at ? (eyes.at.s?.kind ?? (eyes.at.down ? "edge" : "land")) : ""]);
      if (Math.abs(turned(gaze.yaw - yaw)) < 0.2) { ahead += 0.5; if (ahead > longest) (longest = ahead), (where = along); } else (ahead = 0), (off += 0.5);
      for (const t of here) { const e = Math.hypot(t.x - x, t.z - z); if (e > Math.min(t.far, 60 + 2.5 * t.r + 100) || t.worth < 1) continue; if (!near.get(t.id) && sees(t)) near.set(t.id, t); const b = Math.atan2(t.x - x, t.z - z); if (e > 6 && Math.abs(turned(b - yaw)) > 0.45 && Math.abs(turned(b - gaze.yaw)) < 0.42) had.set(t.id, (had.get(t.id) ?? 0) + 0.5); }
    }
    const missed = [...near.values()].filter((t) => (had.get(t.id) ?? 0) < 3);
    out.push({ pace, km: along / 1000, near: near.size, missed: missed.length, share: off / now, longest, where: dayOf(R, where) / 1000, hard, minutes: now / 60, what: missed.map((t) => t.kind) });
  }
  return out;
}
