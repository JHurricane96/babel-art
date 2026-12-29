// @ts-nocheck (runs in Node, whose types this project does not have)
// Writes the question that has the page draw a day's land from its best places (../acts/land.look.js), by the day's layout and with what only its file tells: at which metre of the day each part of it lies.
//   npx tsx painted/sums/views.ts DAY.bin OUT.js [--land="Great canyon"] [--views='[["name", s, d, h, s, d, h], ...]': else the great view and some others]     (in the canyon `d` goes toward the gorge)
import { readFileSync, writeFileSync } from "node:fs";
import { pointAt } from "../../vista/journey";
import { CAVE, caveLine } from "../caves";
import { CAN, handAt, rimAt } from "../lands/canyon";
import { COAST, PASS, SKY, coastEdge, fjordAt } from "../newlands";
import { placed } from "../regions";
import { dayOf } from "../road";
import { openDay } from "./opened";
const opt = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, [file, out] = process.argv.slice(2), land = opt("land", "Great canyon"), { road: R } = openDay(file), end = R.at[R.at.length - 1], pts = []; if (!placed(land, 0, 0)) throw new Error(`no ${land} on this day`);
for (let m = 0; m < end; m += 10) pts.push([m, ...pointAt(R.way, R.at, m)]);
const KM = []; for (let s = -100; s <= 5100; s += 25) { const o = placed(land, s, 0); KM.push([s, Math.round(dayOf(R, pts.reduce((a, b) => (Math.hypot(b[1] - o.x, b[2] - o.z) < Math.hypot(a[1] - o.x, a[2] - o.z) ? b : a))[0]))]); }
const GREAT = {
  "Great canyon": () => { const C = CAN, l = [], g = C.crossing; if (g) l.push(["crossing", g.at - g.gap - 53, 46, g.kind === "bridge" ? 24 : 30, g.pillar ? g.at + 10 : g.at + g.gap + 12, 2, -16]); if (C.bend) l.push(["bend", C.bend.at - 95, rimAt(C.bend.at) - 14, 40, C.bend.at + 15, rimAt(C.bend.at) + C.bend.out + 40, -36]); if (C.town) l.push(["town", C.town.at - 105, 2, 9, C.town.at + 10, -4, 4]); if (C.spring) l.push(["spring", C.spring.at - 95, 4, 22, C.spring.at + 6, -70, 6]); if (C.cave) l.push(["cave", C.cave.at - 190, 6, 12, C.cave.at, C.cave.rim - 50, 8]); l.sort((a, b) => (b[0] === C.great) - (a[0] === C.great)); return l; },
  "Floating islands": () => { const C = SKY, [, , g, t, , h] = C.isles, [a, b] = C.bridges[0], /* (from the edge one comes from, before the bridge to it: over a gap the land is the valley) */ to = (k) => C.bridges[C.order.indexOf(k)][0] - 9; return [["first", a - 50, 3, 9, b + 60, 0, 4], ["great", to(2), 3, 38, g.s + 60, 150, 40], ["gardens", to(5), 3, 34, h.s, -90, 20], ["temple", t.s - 30, 3, 8, t.s + 90, 0, 4]]; },
  "Sea cliffs": () => { const C = COAST, [p, q] = C.sand, l = Array.from({ length: 200 }, (_, i) => 260 + 22 * i).filter((s) => fjordAt(s) < C.from - 200 && (s < p - 560 || s > q + 560) && Math.abs(s - C.cleft) > 220).reduce((a, b) => (coastEdge(b) < coastEdge(a) ? b : a)); return [["wall", l, 6, 7, l + 170, coastEdge(l + 170) + 30, -10], ["foot", p + 60, 30, 6, C.isle[0], C.isle[1], 20], ["cleft", C.cleft - 70, 12, 14, C.cleft + 6, 90, 4], ...(C.fjord ? [["fjord", C.fjord > 0 ? C.from + 220 : 5000 - C.from - 220, 4, 8, C.fjord > 0 ? C.from + 700 : 5000 - C.from - 700, 260, 60]] : [])]; },
  "High pass": () => { const C = PASS, g = C.lakes[C.lakes.length - 1]; return [["up", C.top - 520, 3, 7, C.top, 0, 60], ["over", C.over + 46, 3 * C.side, 9, g[0], g[1], 0], ...(C.over > C.top ? [["basin", C.top + 60, 2, 8, C.over, 0, 30]] : [])]; },
  "Glowing caves": () => { const C = CAVE, h = C.great; return [["hall", h.from + 26, caveLine(h.from + 26), 6, C.mid, C.hd, 9], ["back", h.to - 60, caveLine(h.to - 60), 9, C.mid - 40, C.hd, 8], ["mouth", C.mouth - 130, 2, 6, C.mouth, 0, 20], ...C.halls.filter((q) => q !== h).map((q) => ["small", q.from + 6, caveLine(q.from + 6), 5.5, q.to, caveLine(q.to), 6])]; },
};
const all = opt("views") ? JSON.parse(opt("views")) : GREAT[land](), VIEWS = (opt("only") ? all.slice(0, +opt("only")) : all).map((v) => (land === "Great canyon" ? [v[0], v[1], v[2] * handAt(v[1]), v[3], v[4], v[5] * handAt(v[4]), v[6]] : v));
writeFileSync(out, `const LAND = ${JSON.stringify(land)}, KM = ${JSON.stringify(KM)}, VIEWS = ${JSON.stringify(VIEWS)};\n${readFileSync(new URL("../acts/land.look.js", import.meta.url), "utf8")}`);
console.log(VIEWS.map((v) => v[0]).join(", "));
