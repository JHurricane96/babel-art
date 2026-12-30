// How the light goes over from one step to the next, without pictures: walks and says where the sky's own colours, the cloud, the haze or the light shower change by much more in one step than they do in the steps around it.
// A value that is no number counts as a leap where it begins and where it ends (on 29 December the sky's `band` was none under every shower; it says `NaN`).
// `each`: draw only every so many steps (a whole day at 30x with 4 of them).
// at: [[km, pace, seconds], ...]
const o = { at: [], by: 0.03, each: 1, ...O }, out = []; const rest = (n = 0) => new Promise((f) => setTimeout(f, n));
const num = (v, p, m) => { if (typeof v === "number") m[p] = v; else if (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)) for (let i = 0; i < 3; i++) m[p + "rgb"[i]] = parseInt(v.slice(1 + 2 * i, 3 + 2 * i), 16) / 255; else if (v && typeof v === "object") for (const k in v) num(v[k], p + "." + k, m); return m; };
for (const [km, pace = 6, secs = 60] of o.at) {
  P.walk(false); void P.seek(km * 1000); let there = false; for (let k = 0; k < 40000 && !there; k++) { await rest(5); there = k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km * 1000) < 200; }
  if (!there) { out.push(`${km} km: NOT there`); continue; }
  P.walk(true, pace); let was; const got = [], much = [];
  for (let k = 0; k < secs * 30; k++) { P.step(1 / 30); if (k % o.each) continue; P.draw(o.each / 30); const n = num(P.parts.light.weather, "", { shower: P.parts.shower.much }), d = (P.where().day / 1000).toFixed(4);
    if (was) { const j = Object.keys(n).filter((q) => Number.isFinite(n[q]) !== Number.isFinite(was[q]) || Math.abs(n[q] - was[q]) > o.by * Math.max(1, Math.abs(was[q]))); if (j.length && got.length < 12) got.push(`${d}: ${j.slice(0, 7).map((q) => `${q} ${was[q]?.toFixed(3)}>${n[q].toFixed(3)}`).join(", ")}`); }
    if (k % (60 * o.each) === 0 && P.parts.shower.much) much.push(`${d}:${P.parts.shower.much.toFixed(2)}`); was = n; if (k % (20 * o.each) === 0) await rest(0); }
  P.walk(false); out.push(`${km} km, ${pace}x, ${secs} s, to ${(P.where().day / 1000).toFixed(2)}: ${got.length} leaps\n  ${got.join("\n  ")}\n  shower ${much.join(" ")}`); }
return out.join("\n");
