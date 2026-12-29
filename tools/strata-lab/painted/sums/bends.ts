// @ts-nocheck (runs in Node, whose types this project does not have)
// Do the three get round every sharp bend of the road? One of them, on the inner side of a bend of 60 degrees, went round and round a place; we waited, and the walk crawled for as long as one looked on (the tester, 27 December 2026: great canyon of 31 December, 6.6 km, at 1x). By arithmetic:
// before every bend of more than 25 degrees within 4 m they are set down, and walk through it at 1x, 1.5x and 6x with the page's own rules. How far does each of the three fall behind where they should be? More than 5 m at 1x and 1.5x, 9 at 6x, is a fault; and so is a walk that comes down to a third of
// its pace.   npx tsx tools/strata-lab/painted/sums/bends.ts DAY.bin ... [--part=0/4]      (under a minute a day)
import { pointAt } from "../../vista/journey"; import { G, ground, onTop } from "../../vista/land"; import { openDay } from "./opened"; import { dayOf, goes } from "../road"; import { footing, roomOn } from "../decks"; import { stride } from "../glide"; import { Party } from "../party";
const args = process.argv.slice(2).filter((v) => !v.startsWith("--")), [part, parts] = ((process.argv.find((v) => v.startsWith("--part=")) ?? "--part=0/1").slice(7)).split("/").map(Number), DT = 1 / 30; let bad = 0;
for (const f of args) {
  const { road: R } = openDay(f), all = R.at.at(-1), onWay = (s) => pointAt(R.way, R.at, Math.max(0, Math.min(all, s))), kept = new Map(), at2 = (i, j) => { const k = i * 1e6 + j; let h = kept.get(k); if (h === undefined) kept.set(k, (h = Math.max(onTop(() => ground(i * 2, j * 2)), G.level))); return h; }, H = (x, z) => { const i = Math.floor(x / 2), j = Math.floor(z / 2), u = x / 2 - i, v = z / 2 - j; return (at2(i, j) * (1 - u) + at2(i + 1, j) * u) * (1 - v) + (at2(i, j + 1) * (1 - u) + at2(i + 1, j + 1) * u) * v; };
  const az = (a, b) => { const [ax, az1] = onWay(a), [bx, bz] = onWay(b); return Math.atan2(bx - ax, bz - az1); }, bends = [];
  for (let s = 60; s < all - 80; s += 2) { const t = az(s, s + 3) - az(s - 3, s), b = Math.abs(Math.atan2(Math.sin(t), Math.cos(t))) * 180 / Math.PI; if (b > 25) { const l = bends.at(-1); if (l && s - l.s < 8) { if (b > l.b) (l.b = b), (l.s = s); } else bends.push({ s, b }); } }
  const asked = { narrow: (s) => roomOn(R, s), rope: () => 0, stones: () => undefined, tread: H }, hits = []; let worst = 0, where = "", runs = 0;
  for (const [nth, { s, b }] of bends.entries()) if (nth % parts === part) for (const pace of [1, 1.5, 6]) {
    if ((R.decks ?? []).some((d) => d.kind === "stones" && s > d.from - 90 && s < d.to + 60)) continue;
    let along = Math.max(5, s - 30), going = 1.35 * pace * 0.8, t = 100, behind = 0, slow = 0; const them = new Party(onWay); runs++;
    for (let k = 0; k < 90 / DT && along < s + 25; k++) { t += DT; const most = 1.35 * pace, own = goes(R, along, stride((x, z) => footing(R, along, x, z, H(x, z)), onWay, along, going, most), most), wait = them.wait(along, going); going += (own * wait - going) * (1 - Math.exp(-DT / 0.8)); along += going * DT; them.step(t, DT, along, going, all, asked);
      if (wait < 0.34) slow += DT; if (k > 60) them.all.forEach((o, i) => (behind = Math.max(behind, them.s - [0, 2.1, 4.7][i] - o.g.s * o.size))); }
    if (behind > worst) (worst = behind), (where = `${(dayOf(R, s) / 1000).toFixed(3)} km, ${b.toFixed(0)} degrees, ${pace}x`); if (behind > (pace > 2 ? 9 : 5) || slow > 3) hits.push(`${(dayOf(R, s) / 1000).toFixed(3)} km (${b.toFixed(0)}°) ${pace}x: ${behind.toFixed(0)} m behind`);
  }
  if (hits.length) bad++; console.log(`${hits.length ? "BAD " : "ok  "} ${f.slice(-12, -4)}: ${bends.length} sharp bends, ${runs} walks; one of them ${worst.toFixed(1)} m behind at the most (${where})${hits.length ? `; ${hits.length} times too far: ${hits.slice(0, 8).join("; ")}` : ""}`);
}
process.exit(bad ? 1 : 0);
