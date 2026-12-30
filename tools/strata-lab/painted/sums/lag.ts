// @ts-nocheck (runs in Node, whose types this project does not have)
// Whatever one does with the pace and the space bar: do the three stay before us? They are played through by arithmetic with the page's own rules (party.ts, shots.ts `Apart`): pauses, 1x, and 30x for a moment and back. Behind us is a fault, and so is a walk that crawls because it waits for them.
// (The owner, 2026-12-26: after 30x the walk went on at a crawl and looked back at the three for as long as it took. `--old`: as it was; that has to fail.)
//   npx tsx tools/strata-lab/painted/sums/lag.ts DAY.bin [KM ...] [--old]      (some seconds)
import { pointAt } from "../../vista/journey"; import { G, ground, onTop } from "../../vista/land"; import { openDay } from "./opened"; import { dayOf, goes, comes } from "../road"; import { footing } from "../decks"; import { stride } from "../glide"; import { Party } from "../party"; import { Apart } from "../shots";
const args = process.argv.slice(2).filter((v) => !v.startsWith("--")), old = process.argv.includes("--old"), f = args[0], { road: R } = openDay(f), all = R.at.at(-1), onWay = (s) => pointAt(R.way, R.at, Math.max(0, Math.min(all, s))), H = (x, z) => Math.max(onTop(() => ground(x, z)), G.level);
const metre = (d) => { let a = 0, b = all; while (b - a > 0.5) { const m = (a + b) / 2; dayOf(R, m) < d ? (a = m) : (b = m); } return a; }; let a = 0, bad = 0;
const DT = 1 / 30, asked = { narrow: () => 1, rope: () => 0, stones: () => undefined, tread: H };
const run = (name, script) => {
  let along = a, going = 0, t = 100, them = new Party(onWay), worst = 99, back = 0, crawl = 0, gone = 0, apart = new Apart(), was = false;
  for (const [secs, pace, on] of script) for (let k = 0; k < secs / DT; k++) {
    t += DT; if (!old && on && apart.step(DT, going, was ? them.mid() - along : 9)) them.land(); if (!old && !on && apart.away) (apart.away = false), them.land(); const party = pace < 20 && (old || !apart.away); if (pace < 20 && !party) gone += DT; was = party;
    if (on) { const most = 1.35 * pace, v = goes(R, along, stride((x, z) => footing(R, along, x, z, H(x, z)), onWay, along, going, most), most) * (party ? them.wait(along, going) : 1); going += (v - going) * (1 - Math.exp(-DT / 0.8)); along += going * DT; if (party) them.step(t, DT, along, going, all, asked); }
    else { going = 0; if (party) them.step(t, DT, along, 0, all, asked); }
    if (!party) continue; const m = them.mid() - along; worst = Math.min(worst, m); if (m < 0) back += DT; if (on && going < 0.3 * 1.35 * pace && k > 90) crawl += DT;
  }
  const ok = back < 0.1 && crawl < 1 && gone < 4; if (!ok) bad++;
  console.log(`${ok ? "ok  " : "BAD "} ${name}: ${worst.toFixed(1)} m before us at the nearest; ${back.toFixed(1)} s behind us, ${crawl.toFixed(1)} s at a crawl, ${gone.toFixed(1)} s not there`);
};
for (const km of args.length > 1 ? args.slice(1).map(Number) : [2, 14]) {
  a = metre(km * 1000); console.log(`from ${km} km`);
  run("6x", [[40, 6, 1]]); run("6x, a stop of 6 s, 6x", [[15, 6, 1], [6, 6, 0], [40, 6, 1]]); run("6x, a stop of 1 s, 6x", [[15, 6, 1], [1, 6, 0], [40, 6, 1]]); run("6x, 1x, 6x", [[15, 6, 1], [15, 1, 1], [40, 6, 1]]); run("3x, 1x", [[15, 3, 1], [30, 1, 1]]);
  for (const s of [0.4, 0.8, 1.2, 1.6, 2, 3, 6]) for (const p of [6, 1]) run(`${p}x, 30x for ${s} s, ${p}x`, [[15, p, 1], [s, 30, 1], [40, p, 1]]);
  run("30x, stop, 6x", [[4, 30, 1], [3, 30, 0], [2, 6, 0], [40, 6, 1]]); run("30x, a stop of 0.5 s, 6x", [[4, 30, 1], [0.5, 6, 0], [40, 6, 1]]);
}
process.exit(bad ? 1 : 0);
