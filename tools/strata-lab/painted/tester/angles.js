// A question for walk.mjs ask (put by run.mjs, which sets O): where does the camera look as one walks, with everything on (herds, houses, birds: what turns the head)? From each place so many seconds at a pace: the share of the time it looks ahead, a little aside, to the side and back; the
// longest look to the side while one goes; whether the three are ever behind; and each viewpoint, with a picture as it holds. (The owner, 2026-12-26: mostly behind them looking ahead; to the side only now and then, and at viewpoints, "pan and hold".)
const o = { at: [2, 11, 23], pace: 6, secs: 90, pics: 3, /** After so many seconds, 30x for two seconds, and back. */ rush: 0, /** The next viewpoint counts from the start (for pictures: begin some 150 m before it). */ eager: false, ...O }, rest = () => new Promise((f) => setTimeout(f, 0)), out = [], c = document.getElementById("view"), t1 = (a) => Math.atan2(Math.sin(a), Math.cos(a)), D = 180 / Math.PI;
let bad = 0;
for (const [i, km] of o.at.entries()) {
  await go(km); if (o.eager) P.vistas.quiet = 99; P.walk(true, o.pace); const DT = 1 / 30, n = { ahead: 0, some: 0, side: 0, back: 0 }, seen = []; let all = 0, run = 0, long = 0, longAt = 0, still = 0, stops = 0, behind = 0, slow = 0, shot = 0;
  for (let k = 0; k < o.secs / DT; k++) {
    if (o.rush && k === Math.round(o.rush / DT)) P.walk(true, 30); if (o.rush && k === Math.round((o.rush + 2) / DT)) P.walk(true, o.pace);
    P.quiet(true); P.step(DT); P.draw(DT); P.quiet(false); if (k % 3 === 0 || P.busy()) await rest();
    if (k < 90) continue;
    const w = P.walker(), [ax, az] = w.at(w.along + 4), [bx, bz] = w.at(w.along + 16), off = Math.abs(t1(P.eye.yaw - Math.atan2(bx - ax, bz - az))) * D, m = P.party.mid() - w.along;
    if (m < 0 && P.herds.party) behind += DT;
    if (w.going > 1) { all++; n[off < 25 ? "ahead" : off < 50 ? "some" : off < 100 ? "side" : "back"]++; run = off > 50 ? run + DT : 0; if (run > long) (long = run), (longAt = P.where().day / 1000); still = 0; if (o.pace > 2 && w.going < 2) slow += DT; }
    else if ((still += DT) > 0.1) { if (still < 0.1 + 1.5 * DT) stops++, (shot = 0); if (!shot && still > 8.5) { shot = 1; seen.push(`${(P.where().day / 1000).toFixed(2)} km, ${P.party.look ? "a viewpoint" : "it waits for land"}, turned ${off.toFixed(0)} degrees`); if (seen.length <= o.pics) { P.draw(0); const q = document.createElement("canvas"); q.width = 1600; q.height = Math.round((1600 * c.height) / c.width); q.getContext("2d").drawImage(c, 0, 0, q.width, q.height); window.pictures[`angles${i}-${seen.length}`] = q.toDataURL("image/jpeg", 0.85).split(",")[1]; } } }
  }
  P.walk(false); const pc = (v) => `${((100 * v) / Math.max(1, all)).toFixed(0)}%`, ok = !n.back && !behind && long < 14 && n.side / Math.max(1, all) < 0.12; if (!ok) bad++;
  out.push(`${ok ? "ok  " : "BAD "} from ${km} km, ${o.pace}x for ${o.secs} s: ahead ${pc(n.ahead)}, a little aside ${pc(n.some)}, to the side ${pc(n.side)} (${long.toFixed(0)} s in one go, ${longAt.toFixed(2)} km), back ${pc(n.back)}; they are behind us ${behind.toFixed(1)} s, at a crawl ${slow.toFixed(1)} s; ${stops} stops${seen.map((q) => `, ${q}`).join("")}`);
}
return out.join("\n");
