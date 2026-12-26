// How near do the travellers' steps come to what is measured on adults? `npx tsx motion/norm.ts`. Every stride they take is held against the published curves (after Winter, Perry and Novacheck: the thigh's lean and the knee's bend over a stride, every 5 % of it from one landing of the heel to the next).
// (The owner, 2026-12-26: "they look like humanoid robots as their knees remain bent". The recordings then had 17 to 35 degrees in a knee that should be all but straight; no other check had seen it.)
import { ADULT } from "./adult";
import { PEOPLE } from "./check";
import { Walker } from "./body";
import { Goer } from "./goer";
const rms = (a: number[], b: number[]) => Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / a.length);
export function strides(own: string, seed: number, human: number, secs = 40, size = 1.31) {
  const w = new Walker(seed, size, () => 0), g = new Goer(w, PEOPLE, (s) => [0, s], own), v = human / w.slow, dt = 1 / 60, T: number[] = [], K: number[][] = [[], []], H: number[][] = [[], []], Y: number[] = [], land: number[][] = [[], []]; g.begin(0, 0, v);
  const seen = new Set<string>(); for (let t = 0; t < secs; t += dt) { g.plan(t + 0.03, () => v); const o = w.pose(t); T.push(t); Y.push(o.at[1]); for (const f of [0, 1]) (K[f].push(o.told.knee[f]), H[f].push(o.told.thigh[f])); for (const c of w.contacts) { const k = `${c.foot}${c.nr}`; if (c.on <= t && !seen.has(k)) seen.add(k), land[c.foot].push(c.on); } w.forget(t - 1); }
  const at = (L: number[], t: number) => { const i = Math.min(L.length - 2, Math.max(0, t / dt)), k = Math.floor(i); return L[k] + (L[k + 1] - L[k]) * (i - k); }, all: { knee: number[]; thigh: number[]; T: number }[] = [];
  for (const f of [0, 1]) for (let i = 1; i < land[f].length; i++) { const a = land[f][i - 1], b = land[f][i]; if (a < 6 || b > secs - 1) continue; const q = Array.from({ length: 20 }, (_, j) => a + ((b - a) * j) / 20); all.push({ knee: q.map((t) => at(K[f], t)), thigh: q.map((t) => at(H[f], t)), T: b - a }); }
  const mean = (k: "knee" | "thigh") => Array.from({ length: 20 }, (_, j) => all.reduce((s, e) => s + e[k][j], 0) / all.length); return { n: all.length, knee: mean("knee"), thigh: mean("thigh"), T: all.reduce((s, e) => s + e.T, 0) / all.length, bob: (Math.max(...Y.slice(600)) - Math.min(...Y.slice(600))) * 100 };
}
if (process.argv[1]?.endsWith("norm.ts")) for (const [kind, speeds] of [["walk", [1.05, 1.3]], ["run", [2.7, 3.3]]] as const) {
  const A = ADULT[kind]; console.log(`${kind}: knee of adults ${A.knee.join(" ")}`);
  for (const h of speeds) for (const [own, seed] of [["r", 3], ["o", 4], ["b", 5]] as const) { const s = strides(own, seed, h), k = rms(s.knee, A.knee), t = rms(s.thigh, A.thigh); console.log(`${k < (kind === "walk" ? 8 : 14) && Math.min(...s.knee) < (kind === "walk" ? 9 : 24) ? "ok  " : "BAD "} ${own} ${h} m/s: ${s.knee.map((v) => v.toFixed(0)).join(" ")}  off by ${k.toFixed(1)}, thigh by ${t.toFixed(1)} degrees; a stride ${s.T.toFixed(2)} s, ${s.n} of them, up and down ${s.bob.toFixed(1)} cm`); }
}
