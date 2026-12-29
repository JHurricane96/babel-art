// A question for walk.mjs ask: does anything throw on the walk, in a step or in a picture? (On 29 December dust over land not laid yet stopped the page with an error inside `draw`; every check of ours stepped without drawing, or caught nothing. The lead, 2026-12-29.)
// `const O = { from: 0, to: 14 }` before it (km of the day's bar). At 6x, everything on, in steps of a twelfth of a second, a picture every `each` steps. Told: every different error once, with where; what the console said; how far it came. Small and --lite will do: it is about errors, not looks.
const o = { from: 0, to: 14, pace: 6, each: 14, most: 1500, ...(typeof O === "undefined" ? {} : O) }, rest = (n = 0) => new Promise((r) => setTimeout(r, n)), said = new Map(), t0 = performance.now(), km = () => (P.where().day / 1000).toFixed(2);
const note = (w, e) => { const t = `${w}: ${String(e?.message ?? e).slice(0, 160)}`; const q = said.get(t); if (q) q.n++; else said.set(t, { n: 1, at: km(), stack: String(e?.stack ?? "").split("\n").slice(1, 3).join(" ").replace(/file:\S*:(\d+:\d+)/g, "$1").slice(0, 200) }); };
window.addEventListener("error", (e) => note("page", e.error ?? e.message)); window.addEventListener("unhandledrejection", (e) => note("promise", e.reason)); const cry = console.error; console.error = (...a) => (note("console", a.map(String).join(" ")), cry(...a));
P.walk(false, o.pace); void P.seek(o.from * 1000); for (let k = 0; performance.now() - t0 < 150000; k++) { await rest(5); if (k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - o.from * 1000) < 300) break; }
P.walk(true, o.pace); let was = -1, still = 0, n = 0;
for (let k = 0; P.where().day < o.to * 1000 && performance.now() - t0 < o.most * 1000; k++) {
  try { P.step(1 / 12), P.set({ time: P.time() + 1 / 12 }); } catch (e) { note("step", e); }
  if (k % 3 === 0) await rest(); if (k % o.each === 0) try { P.draw(o.each / 12), n++; } catch (e) { note("draw", e); }
  if (k % 600 === 599) { const d = P.where().day; if (d - was < 1 && ++still > 3) { /* (at the end of the bar there is nowhere to go) */ if (d < o.to * 1000 - 60) note("walk", "stands still"); break; } else if (d - was >= 1) still = 0; was = d; }
}
return `${said.size ? "BAD" : "ok "} ${o.from} to ${km()} km at ${o.pace}x, ${n} pictures, ${((performance.now() - t0) / 1000).toFixed(0)} s: ${said.size ? [...said].map(([t, q]) => `\n   ${q.n} times, first at ${q.at} km: ${t} | ${q.stack}`).join("") : "nothing threw"}`;
