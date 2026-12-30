// @ts-nocheck (runs in Node, whose types this project does not have)
// The day's road by arithmetic, no page (road.ts): is every kind of thing built as often, and as far from the next, as when each walk had a way of its own, and are the lanes from the places no harder to walk?
//   node worlds.mjs OUT --days=10 && npx tsx painted/sums/roads.ts OUT 20261223 20261224 ...
import { hash2 } from "../../vista/common";
import { type Journey, cumulativeOf, pointAt, refine, steepest, walls } from "../../vista/journey";
import { G, ground } from "../../vista/land";
import { openDay } from "./opened";
import { dayOf, lead, stretch } from "../road";
import { site } from "../sites";

type Way = [number, number][];
const [dir, ...days] = process.argv.slice(2),
  KINDS = ["hamlet", "lone", "wayside", "great", "boats", "skystone"],
  FAR = 900;
interface Built {
  kind: string;
  gap?: number;
}
/** The first 900 m of a walk: the steepest over 16 m, the sharpest turn over 48 m (degrees), and how far it goes through water deeper than 0.4 m. */
function judge(w: Way) {
  const at = cumulativeOf(w),
    n = Math.min(FAR, at[at.length - 1]),
    p = (s: number) => pointAt(w, at, s),
    h: number[] = [];
  let steep = 0,
    turn = 0,
    wet = 0;
  for (let s = 0; s <= n; s += 4) {
    const g = ground(...p(s));
    if (G.level - g > 0.4) wet += 4;
    h.push(Math.max(g, G.level));
  }
  for (let i = 4; i < h.length; i++) steep = Math.max(steep, Math.abs(h[i] - h[i - 4]) / 16);
  for (let s = 0; s + 48 < n; s += 8) {
    const [a, b, c] = [p(s), p(s + 24), p(s + 48)],
      q = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
    turn = Math.max(turn, (Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) * 180) / Math.PI);
  }
  return { steep, turn, wet };
}
/** Spots where the road goes over a wall, and the highest there is. */
const over: string[] = [];
const now: Built[] = [],
  was: Built[] = [],
  lanes: { now: ReturnType<typeof judge>; was: ReturnType<typeof judge> }[] = [];
for (const day of days) {
  const { journey: j, end, spots, road: R, plots: P } = openDay(dir, day);
  if (!R || !P) throw new Error(`${day} has no road in its file`);
  const w = walls(R.way, undefined, 5),
    u = R.spurs.flatMap((l) => (l ? [...walls(l.on, undefined, 5), ...walls(l.back, undefined, 5)] : []));
  over.push(`${day}: ${w.length} on the road, ${steepest(R.way).toFixed(0)} m the highest${w.length ? `, by ${[...new Set(w.map((q) => { let b = 0; R.way.forEach((v, i) => Math.hypot(v[0] - q[0], v[1] - q[1]) < Math.hypot(R.way[b][0] - q[0], R.way[b][1] - q[1]) && (b = i)); return `${(dayOf(R, R.at[b]) / 1000).toFixed(1)} km`; }))].join(", ")}` : ""}; ${u.length} on the lanes`);
  P.forEach((q, i) => now.push({ kind: q.kind, gap: i ? q.s - P[i - 1].s : undefined }));
  // (as it was: one after another from where one came to, whatever stood in the way)
  for (const from of [0, 6000]) {
    let s = from + 160 + 200 * hash2(Math.floor(pointAt(R.way, R.at, from)[0]), 1, 827),
      nth = 0,
      last: number | undefined;
    while (s + 80 < R.at[R.at.length - 1]) {
      const [x, z] = pointAt(R.way, R.at, s),
        seed = 1 + (Math.floor(Math.abs(x * 3.1 + z * 1.7)) % 60000),
        it = site(stretch(R, s), seed, undefined, true, nth);
      if (it) {
        was.push({ kind: it.kind, gap: last === undefined ? undefined : s - last });
        last = s;
        if (it.kind === "great") nth++;
        s += 260 + 420 * hash2(seed, 2, 827);
      } else s += 90;
    }
  }
  spots.forEach((p, i) => {
    const to = Math.min(end, p.at + 2500),
      own = refine(j as Journey, p.x, p.z, to, 0.45) ?? refine(j as Journey, p.x, p.z, to, 0.45, true),
      l = lead(R, p, R.spurs[i]);
    if (own) lanes.push({ was: judge(own), now: judge(l.way.slice(l.wayAt.findIndex((s) => s >= l.past - 1e-6))) });
  });
}
const say = (l: Built[]) => {
  const g = l.flatMap((b) => (b.gap === undefined ? [] : [b.gap])).sort((a, b) => a - b);
  return `${l.length}, every ${(g.reduce((a, b) => a + b, 0) / g.length).toFixed(0)} m (half ${g[g.length >> 1].toFixed(0)}): ${KINDS.map((k) => {
    const p = l.filter((b) => b.kind === k).length / l.length;
    return `${k} ${(100 * p).toFixed(1)}% (+-${(100 * Math.sqrt((p * (1 - p)) / l.length)).toFixed(1)})`;
  }).join(", ")}`;
};
console.log(`${days.length} days\nbuilt, as it was: ${say(was)}\nbuilt, now:       ${say(now)}`);
for (const k of ["was", "now"] as const) {
  const n = (f: (l: ReturnType<typeof judge>) => boolean) => lanes.filter((l) => f(l[k])).length;
  console.log(`the first ${FAR} m from ${lanes.length} places, ${k === "was" ? "as it was" : "now      "}: steeper than 0.6 in ${n((l) => l.steep > 0.6)}, a turn over 60 degrees in ${n((l) => l.turn > 60)}, over 90 in ${n((l) => l.turn > 90)}, through water in ${n((l) => l.wet > 0)}`);
}
console.log(`over walls (5 m and more within 12):\n  ${over.join("\n  ")}`);
