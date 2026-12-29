// @ts-nocheck (runs in Node, whose types this project does not have)
// Is a place the same whoever asks, and after whatever else was asked? The page, its workers and those who make the days ask the land in different orders, and what one of them remembers must not change an answer. The land's name and height at points along the road, 0 to 300 m beside it, forwards, once more, and backwards on a land set anew.
// `npx tsx sums/asked.ts DAY.bin...` (from worlds.mjs). Other than none: something shared (WANDER, `mine`, a table) is overwritten by a question within a question.
import { openDay } from "./opened";
import { biomeAt, ground, onTop, setLand } from "../../vista/land";
import { pointAt } from "../../vista/journey";
let bad = 0;
for (const f of process.argv.slice(2)) {
  const D = openDay(f), R = D.road, pts = []; for (let s = 0; s < R.at.at(-1); s += 20) { const [x, z] = pointAt(R.way, R.at, s), [a, b] = pointAt(R.way, R.at, s + 5), t = Math.atan2(a - x, b - z); for (const o of [0, -30, 90, -300]) pts.push([x + Math.cos(t) * o, z - Math.sin(t) * o, s, o]); }
  const all = (l) => new Map(l.map((p) => [p, `${onTop(() => biomeAt(p[0], p[1]))} ${biomeAt(p[0], p[1])} ${ground(p[0], p[1]).toFixed(3)}`])), one = all(pts), two = all(pts); setLand(D.land); const back = all([...pts].reverse());
  const other = pts.filter((p) => one.get(p) !== two.get(p) || one.get(p) !== back.get(p)); bad += other.length;
  console.log(`${f.slice(-12, -4)}: ${pts.length} places, ${other.length} other when asked again or in another order${other.length ? ": " + other.slice(0, 4).map((p) => `${(p[2] / 1000).toFixed(2)} km ${p[3]} m beside it: ${one.get(p)} / ${two.get(p)} / ${back.get(p)}`).join("; ") : ""}`);
}
process.exit(bad ? 1 : 0);
