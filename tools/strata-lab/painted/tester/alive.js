// A question for walk.mjs ask: how much lives round about, all along a day? For a change to who comes and where (herds.ts), old against new: a cure that empties the land is none. Comes to places KM apart as by the bar, walks ten seconds at 6x, and counts who is within 120 m, by kind; and which files (caravans, sledges) stand and wait.
// Five minutes in software for a day. (The clock goes on by hand: without a picture it stands.)
const KMS = typeof KM === "undefined" ? [1.5, 4.5, 7.5, 10.5, 13.5, 16.5, 19.5, 22.5, 25.5, 28.5, 31.5, 34.5, 37.5] : KM;
const rest = (t = 0) => new Promise((f) => setTimeout(f, t)), out = [], all = {}; let sum = 0, n = 0, none = 0;
for (const km of KMS) {
  if (km * 1000 > P.long() - 300) continue; P.walk(false, 6); P.eye.up = 1.7; void P.seek(km * 1000); const t0 = performance.now(); let there = false;
  while (performance.now() - t0 < 60000) { await rest(5); if (P.ready() && P.aim() === undefined && Math.abs(P.where().day - km * 1000) < 250) { there = true; break; } }
  if (!there) { out.push(`${km} km: not there`); continue; }
  P.walk(true, 6); for (let k = 0; k < 300; k++) { P.step(1 / 30); P.set({ time: P.time() + 1 / 30 }); if (k % 5 === 0) await rest(); }
  const t = P.time(), q = P.where(), here = {}, us = new Set((P.herds.party ?? []).map((m) => m.kind)); let c = 0, wait = 0;
  for (const h of P.herds.all) for (const a of h.herd.animals) { const m = a.at(t); if (us.has(h.kind) || Math.hypot(m.x - q.x, m.z - q.z) > 120) continue; c++; here[h.kind] = (here[h.kind] ?? 0) + 1; if (h.herd.gait && h.herd.gait.k < 0.1) wait++; }
  P.walk(false); sum += c; n++; if (!c) none++; for (const k in here) all[k] = (all[k] ?? 0) + here[k]; out.push(`${km} km: ${c} (${Object.entries(here).map(([k, v]) => `${k} ${v}`).join(", ")})${wait ? `, ${wait} wait` : ""}`);
}
return `${(sum / n).toFixed(1)} within 120 m on average at ${n} places, nobody at ${none}; ${Object.keys(all).length} kinds\n` + out.join("\n");
