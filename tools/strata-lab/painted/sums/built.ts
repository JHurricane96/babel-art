// @ts-nocheck (runs in Node, whose types this project does not have)
// Is all that is planned for a day built (sites.ts)? What is not: a model nobody knows, or a place that finds no room when it is made though it did when it was planned. And what takes longest, and has the most triangles.
//   npx tsx painted/sums/built.ts DAY.bin [part of the name]
import { clearOf, stretch } from "../road";
import { site } from "../sites";
import { openDay } from "./opened";
const [file, only] = process.argv.slice(2), { road: R, plots } = openDay(file), l = plots.filter((q) => !only || (q.as ?? q.kind).includes(only)), bad = [], all = [];
for (const q of l) { const t = performance.now(); let it, why = "no room"; try { it = site(stretch(R, q.s), q.seed, q.as, false, q.nth, clearOf(R, q.s)); } catch (e) { why = String(e.message ?? e); } if (!it) bad.push(`${(q.s / 1000).toFixed(2)} km ${q.as ?? q.kind}: ${why}`); else all.push([performance.now() - t, it.near.idx.length / 3, q.as ?? q.kind]); }
const top = (k) => [...all].sort((a, b) => b[k] - a[k]).slice(0, 3).map((o) => `${o[2].slice(0, 40)} ${k ? `${(o[1] / 1000).toFixed(0)}k` : `${o[0].toFixed(0)} ms`}`).join(", ");
console.log(`${bad.length ? "BAD" : "ok "} ${file.slice(-12, -4)}: ${all.length} of ${l.length} built${bad.length ? `; not: ${bad.join(" | ")}` : ""}; longest ${top(0)}; most triangles ${top(1)}`);
if (bad.length) process.exitCode = 1;
