// @ts-nocheck (runs in Node, whose types this project does not have)
// The scenes a day's plan asks for (wild/plan.ts), each played where it is planned, on that day's land: is there such a scene, are there bodies for its cast, does the place suit it, and does it run through? No trees here (they are the page's). `npx tsx sums/planned.ts DAY.bin [--most=30: so many of them are played] [--only=NAME] [--list] [--all: also what the page would not play yet] [--wet: of the scenes in water, how many stand in it, every 4 s from its beginning; the camera is there at `best`]`
import { openDay } from "./opened";
import { wild } from "../wild/plan";
import { SCENES } from "../wild/scenes";
import { BUILDS } from "../wild/builds";
import { ground } from "../wild/range";
import { G } from "../../vista/land";
const args = process.argv.slice(2), opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, file = args.find((a) => !a.startsWith("--")), most = Number(opt("most", 30)), only = opt("only"), t0 = performance.now();
const D = openDay(file), w = wild(D.land, D.road, D.long, { bodies: args.includes("--all") }), P = w.scouted.planned, tally = {}, add = (k, what) => ((tally[k] ??= {}), (tally[k][what] = (tally[k][what] ?? 0) + 1));
const pts = []; for (let s = 0; s < D.road.at.at(-1); s += 25) pts.push(w.range.at(s));
const deep = (x, z) => { const y = ground(x, z); return G.level > y ? G.level - y : 0; }, place = { height: (x, z) => { const y = ground(x, z); return G.level > y ? G.level : y; }, deep, /* (as the page has it, herds.ts: no water is free) */ free: (x, z) => deep(x, z) <= 0, road: (x, z) => { let d = 1e9; for (const [a, b] of pts) d = Math.min(d, Math.hypot(a - x, b - z)); return d; } }; let n = 0, bad = 0;
const CLIPPED = /peacock|peahen|flamingo|heron|egret|vulture|eagle|crane/;
if (args.includes("--wet")) {
  for (const p of P) {
    const S = SCENES[p.scene]; if (!["bathing", "wade and feed", "swim", "wallow", "strike"].includes(p.scene) || (only && p.scene !== only) || !S || p.cast.some((c) => !BUILDS[c[0]] && !CLIPPED.test(c[0])) || !S.needs(p, place)) continue;
    const sc = S.make(p, place, 0), row = []; for (let i = 1; i < 32 * 15; i++) { const now = i / 15; if (i === 30) sc.begin(now); sc.live(now); if (i >= 30 && (i - 30) % 60 === 0) row.push(sc.animals.filter((a) => { const m = a.at(now); return place.deep(m.x, m.z) > 0.12; }).length); }
    console.log(`${(p.s / 1000).toFixed(2)} km ${p.scene}: ${p.cast.map((c) => `${c[1]} ${c[0]}`).join(" + ")}: in water ${row.join(" ")} of ${sc.animals.length}; best at ${S.best} s`);
  }
  process.exit(0);
}
for (const p of P) {
  const label = `${p.scene}: ${p.cast.map((c) => c[0]).join("+")}`; if (only && p.scene !== only) continue; const S = SCENES[p.scene]; if (!S) { add(label, "no such scene"); continue; } const without = p.cast.filter((c) => !BUILDS[c[0]] && !CLIPPED.test(c[0])); if (without.length) { add(label, `no body for ${without.map((c) => c[0]).join()}`); continue; }
  const fit = S.needs(p, place); if (!fit) { add(label, "the place does not suit it"); continue; } add(label, fit > 0.6 ? "fits" : "fits badly"); if (n++ >= most || args.includes("--list")) continue;
  try { const sc = S.make(p, place, 0); let was = sc.animals.map((a) => a.at(0)), jump = 0, up = 0; for (let i = 1; i < (3 + (sc.long ?? 40)) * 15; i++) { const now = i / 15; if (i === 30) sc.begin(now); sc.live(now); const M = sc.animals.map((a) => a.at(now)); M.forEach((m, k) => { jump = Math.max(jump, Math.hypot(m.x - was[k].x, m.z - was[k].z) * 15); if (m.bones) up = Math.max(up, Math.abs(m.y - place.height(m.x, m.z) + Math.max(0, place.deep(m.x, m.z)))); if (![m.x, m.z, m.y].every(Number.isFinite)) jump = 1e9; }); was = M; } if (jump > 19 || up > 2.2) { bad++; console.log(`NO  ${label} at ${p.s} m: fastest ${jump.toFixed(1)} m/s, off the ground by up to ${up.toFixed(1)} m; ${sc.story?.() ?? ""}`); } else add(label, "ran through"); } catch (e) { bad++; console.log(`NO  ${label} at ${p.s} m: ${e.message}`); }
}
for (const [k, v] of Object.entries(tally).sort()) console.log(`${k}  ${Object.entries(v).map(([a, b]) => `${b} ${a}`).join(", ")}`); console.log(`${P.length} planned, ${n} fit; ${((performance.now() - t0) / 1000).toFixed(0)} s`); process.exit(bad ? 1 : 0);
