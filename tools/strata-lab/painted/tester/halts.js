// A question for walk.mjs ask (put by run.mjs, which sets O): does the view, while it turns, stop dead and go on? Walks from each of `at` (km) for `secs` at `pace`, nothing drawn, and tells every place where the view turned by more than `least`
// degrees a second and in the next frame hardly at all, or the other way about (it turns by a spring: that takes it half a second and more)
const o = { at: [4.6], secs: 40, pace: 30, least: 4, ...O }, out = [], rest = () => new Promise((f) => setTimeout(f, 0)), deg = 180 / Math.PI;
for (const a of o.at) { void P.seek(a * 1000); for (let k = 0; k < 60000; k++) { await new Promise((f) => setTimeout(f, 5)); if (P.ready() && P.aim() === undefined && Math.abs(P.where().day - a * 1000) < 200) break; }
  P.quiet(true); P.walk(true, o.pace); const r = []; for (let k = 0; k < 30 * o.secs; k++) { P.step(1 / 30); P.pose(1 / 30); r.push([P.where().day / 1000, P.eye.yaw * deg]); if (k % 3 === 0 || P.busy()) await rest(); } P.walk(false);
  const v = r.map((q, i) => (i ? (((((q[1] - r[i - 1][1] + 180) % 360) + 360) % 360) - 180) * 30 : 0)), hits = []; for (let i = 2; i < v.length; i++) if (Math.abs(v[i] - v[i - 1]) > o.least) hits.push(`${r[i][0].toFixed(4)} km, ${(i / 30).toFixed(2)} s: ${v[i - 1].toFixed(1)} to ${v[i].toFixed(1)} degrees a second`);
  out.push(`${a} km, ${o.pace}x, to ${r.at(-1)[0].toFixed(2)} km: ${hits.length} sudden${hits.length ? `\n   ${hits.slice(0, 12).join("\n   ")}` : ""}`); }
return out.join("\n");
