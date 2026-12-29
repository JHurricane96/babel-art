// @ts-nocheck (runs in Node, whose types this project does not have)
// How alike is a land on two days (docs/strata-lands-anew.md)? By its ground: height over the way at 1160 places (s from 200 to 4800 m in steps of 40, 30 to 300 m to both sides), the correlation of every two days it comes. And by its great
// things: how far each stands from where one of its kind stood on the days before (m along the way).
//   npx tsx painted/sums/alike.ts DAY DAY ... [--worlds=OUT: made there by worlds.mjs, else made now] [--land=Great canyon]
// Two numbers for the ground. `raw`: the heights as they are. `own`: with what every such day has at that distance taken out (a canyon falls away on one side and is level on the other, whatever else it does: that alone makes `raw` high). The first is
// what was measured on 29 December 2026 (canyon 0.999, caves 0.998, sea cliffs 0.99, pass 0.98, islands 0.92); both are said, for either alone misleads.
import { ground } from "../../vista/land";
import { marksHere, marksOf } from "../marks";
import { BYWAY, placed, told } from "../regions";
import { madeDays, openDay } from "./opened";
const args = process.argv.slice(2), days = args.filter((a) => /^\d{8}$/.test(a)), opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3), D = [30, 60, 120, 200, 300].flatMap((d) => [-d, d]), S = Array.from({ length: 116 }, (_, i) => 200 + 40 * i),
  files = opt("worlds") ? days : await madeDays(days), seen = new Map();
days.forEach((day, i) => {
  opt("worlds") ? openDay(opt("worlds"), day) : openDay(files[i]);
  for (const land of Object.keys(BYWAY)) {
    if ((opt("land") ?? land) !== land || !placed(land, 0, 0)) continue;
    const at = (s, d) => { const o = placed(land, s, d); return ground(o.x, o.z); }, h = S.flatMap((s) => { const y = at(s, 0); return D.map((d) => at(s, d) - y); }),
      things = marksHere().filter((n) => n.startsWith(`${land}/`)).flatMap((n) => { const l = marksOf(n), a = l[0]; return a ? [{ kind: a.model, s: told(land, a.x, a.z)[0] }] : []; });
    seen.set(land, [...(seen.get(land) ?? []), { day, h, things }]);
  }
});
const corr = (a, b) => { const n = a.length, ma = a.reduce((x, y) => x + y) / n, mb = b.reduce((x, y) => x + y) / n; let ab = 0, aa = 0, bb = 0; a.forEach((v, i) => { ab += (v - ma) * (b[i] - mb); aa += (v - ma) ** 2; bb += (b[i] - mb) ** 2; }); return ab / Math.sqrt(aa * bb); }, mid = (l) => l.reduce((a, b) => a + b, 0) / l.length;
for (const [land, l] of seen) {
  if (l.length < 2) { console.log(`${land}: only on ${l[0].day}`); continue; }
  const common = D.map((_, k) => mid(l.flatMap((o) => S.map((_, i) => o.h[i * D.length + k])))), own = l.map((o) => o.h.map((v, i) => v - common[i % D.length])), raw = [], less = [];
  for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) raw.push([corr(l[i].h, l[j].h), `${l[j].day}/${l[i].day}`]), less.push([corr(own[i], own[j]), `${l[j].day}/${l[i].day}`]);
  const say = (q) => { q.sort((a, b) => b[0] - a[0]); return `${mid(q.map((v) => v[0])).toFixed(3)} on the mean, ${q[0][0].toFixed(3)} at most (${q[0][1]}), ${q[q.length - 1][0].toFixed(3)} at least`; };
  console.log(`${land}, ${l.length} days\n  ground, raw: ${say(raw)}\n  ground, own: ${say(less)}`);
  const near = l.flatMap((o, i) => o.things.flatMap((t) => { const m = l.slice(Math.max(0, i - 3), i).flatMap((q) => q.things.filter((u) => u.kind === t.kind).map((u) => Math.abs(u.s - t.s))); return m.length ? [[Math.min(...m), t.kind, o.day]] : []; }));
  if (near.length) console.log(`  things that stand within 150 m of where one of their kind stood the last three times: ${near.filter((q) => q[0] < 150).length} of ${near.length}${near.some((q) => q[0] < 150) ? ` (${[...new Set(near.filter((q) => q[0] < 150).map((q) => q[1]))].join(", ")})` : ""}`);
}
