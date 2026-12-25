// The films that are played (acts/*.js) as storyboards, all in one go: node acts/board.mjs OUT.js [names...] writes a script for `walk.mjs ask --js=OUT.js` that plays each without drawing and draws nine moments of it, on one sheet a film. The first line of an act says where it is (km of the day), how long (s), and what happens.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url)), [out, ...names] = process.argv.slice(2), rig = readFileSync(join(here, "rig.js"), "utf8"), N = 9,
  acts = (names.length ? names : readdirSync(here).filter((f) => f.endsWith(".js") && !["rig.js", "look.js", "town.look.js"].includes(f)).map((f) => f.slice(0, -3))).map((name) => { const text = readFileSync(join(here, `${name}.js`), "utf8"), [, at, secs] = text.match(/^\/\/ ([\d.]+) ([\d.]+) /); return { name, at: Number(at), secs: Number(secs), text: `${rig}\n${text}` }; });
writeFileSync(out, `const out = [], rest = () => new Promise((r) => setTimeout(r, 3)), own = P.step, still = async () => { while (P.busy()) { own(0); await rest(); } }, Fn = Object.getPrototypeOf(async () => {}).constructor;
for (const a of ${JSON.stringify(acts)}) { try {
  await P.stand(a.at * 1000); await still(); P.walk(true, 1); const play = await new Fn("P", a.text)(P); let t = -5, us, far = 0, was, fast = 0; const sheet = document.createElement("canvas"), g = sheet.getContext("2d"); sheet.width = 1440; sheet.height = 810; const n = Math.round((a.secs + 5) * 30), at = Array.from({ length: ${N} }, (_, i) => 150 + Math.round(((n - 151) * i) / ${N - 1}));
  for (let k = 0; k <= n; k++) {
    if (us) Object.assign(P.eye, us); own(1 / 30); t += 1 / 30; const e = P.eye, c = play(t, 1 / 30); us = { x: e.x, z: e.z, yaw: e.yaw, pitch: e.pitch }; c ? P.be({ further: 2.4, going: 1.35, ...c }) : P.be();
    if (c && was && t > 0) { const v = Math.hypot(c.x - was.x, c.y - was.y, c.z - was.z) * 30, w = Math.abs(Math.atan2(Math.sin(c.yaw - was.yaw), Math.cos(c.yaw - was.yaw))) * 30; far = Math.max(far, w); fast = Math.max(fast, v); } was = c;
    const i = at.indexOf(k); if (i >= 0 || at.includes(k + 1) || at.includes(k + 2)) { await still(); P.draw(1 / 30); } else { P.set({ time: P.time() + 1 / 30 }); if (k % 6 === 0) P.pose(1 / 30); } if (i >= 0) g.drawImage(document.getElementById("view"), (i % 3) * 480, Math.floor(i / 3) * 270, 480, 270); if (k % 20 === 0) await rest();
  }
  window.pictures[a.name] = sheet.toDataURL("image/png").split(",")[1];
  out.push(a.name + ": camera at most " + fast.toFixed(1) + " m/s, turning at most " + (far * 57.3).toFixed(0) + " degrees a second; ends at " + (P.day() / 1000).toFixed(2) + " km");
} catch (e) { out.push(a.name + ": " + (e?.stack ?? e)); } P.be(); P.step = own; delete P.party.step; P.party.staged = false; P.party.look = undefined; P.party.resting = false; }
return out.join("\\n");`);
