// @ts-nocheck (runs in Node, whose types this project does not have)
// The animals on their skeleton (wild/four.ts, body.ts), steered at random and set to every act: does a standing foot stay where it is and reach the ground, does no foot go under it, does nothing jump from one step to the next? `npx tsx sums/four.ts [KIND ...]`
import { FAR_BEASTS } from "../../concept/models/painted-beasts-far";
import { GREAT_BEASTS } from "../../concept/models/painted-beasts-great";
import { WASTE_BEASTS } from "../../concept/models/painted-beasts-waste";
import { rng } from "../../concept/models/mesh";
import { Body, TICK } from "../wild/body";
import { BONES } from "../wild/rig";
const ALL = { ...FAR_BEASTS, ...GREAT_BEASTS, ...WASTE_BEASTS }, names = process.argv.slice(2), clock = performance.now(); let bad = 0, steps = 0;
const hill = (x, z) => 0.5 * Math.sin(x * 0.11) + 0.4 * Math.cos(z * 0.13 + 1);
for (const name of names.length ? names : ["wolf", "caribou", "muskox"]) for (const how of ["steered", "acts", "falls"]) {
  const R = rng(name.length * 7 + how.length), b = new Body(name, ALL[name], 1.4, 0, 0, 0, hill, 3), L = b.four.rig.leg, G = 9.81; b.start(); let was, was2, worst = [0, ""], over = 0, short = [0, ""], under = [0, ""], fast = 0, next = 0; const acts = ["goes", "grazes", "looks", "stalks", "charges", "howls", "feeds", "pants", "sniffs"], seen = new Map();
  for (let i = 0; i < 60 * (how === "falls" ? 8 : 40); i++) {
    const t = i * TICK; if (t >= next) { next = t + 1 + 3 * R(); if (how === "steered") b.go(R() < 0.25 ? 0 : R() * 1.35 * b.runs, b.yaw + (R() - 0.5) * 3); else if (how === "acts") { const k = Math.floor(t / 4) % (acts.length + 3); if (k < acts.length) { b.rest(false); b.is = acts[k]; b.eyes = R() < 0.5 ? { x: b.x + 9 * (R() - 0.5), z: b.z + 9 * (R() - 0.5) } : undefined; b.go(R() < 0.5 ? 0 : b.walks * 0.6, b.yaw + (R() - 0.5)); } else if (k === acts.length) (b.is = "goes"), b.rest(true); else (b.rest(false), (b.is = "goes"), b.go(b.runs, b.yaw), b.leap(4, 0.9)); } else { b.go(b.runs, b.yaw + 0.3 * (R() - 0.5)); } } if (how === "falls" && i === 200) b.fall(1);
    b.step(); steps++; const J = b.four.bones(), a = b.four.at, p = J.map((q) => { const s = Math.sin(a.yaw), c = Math.cos(a.yaw); return [a.x + s * q.p[0] + c * q.p[2], a.y + q.p[1], a.z + c * q.p[0] - s * q.p[2]]; }), feet = [0, 1, 2, 3].map((k) => { const q = J[8 + k * 4 + 3], l = k < 2 ? b.b.hind : b.b.fore, e = [q.p[0] - q.r[1][0] * l.len[3], q.p[1] - q.r[1][1] * l.len[3], q.p[2] - q.r[1][2] * l.len[3]], s = Math.sin(a.yaw), c = Math.cos(a.yaw); return [a.x + s * e[0] + c * e[2], a.y + e[1], a.z + c * e[0] - s * e[2]]; });
    const what = `${b.busy ?? b.is} at ${t.toFixed(2)} s, ${b.v.toFixed(1)} m/s`;
    b.four.feet.forEach((f, k) => { const d = Math.hypot(feet[k][0] - f.x[0], feet[k][1] - f.y[0], feet[k][2] - f.z[0]); if (f.down && !f.held && d > short[0]) short = [d, `${BONES[8 + k * 4]} ${what}`]; const g = hill(feet[k][0] * 1.4, feet[k][2] * 1.4) / 1.4 - feet[k][1]; if (g > under[0]) under = [g, `${BONES[8 + k * 4]} ${what}`]; });
    // (a push so hard that nothing living makes it: how far a joint is from where it would be if it went on as it did. A foot that is swung forward at a gallop is pushed hard indeed, so what is allowed goes by the speed)
    if (was2) p.forEach((q, k) => { const d = Math.hypot(...q.map((x, e) => x - 2 * was[k][e] + was2[k][e])) / L; const most = 0.055 + (0.024 * b.four.v) / Math.sqrt(L); if (d / most > over) (over = d / most), (worst = [d, `${BONES[k]} ${what}`]); const m = seen.get(BONES[k]) ?? 0; if (d > m) seen.set(BONES[k], d); });
    (was2 = was), (was = p); fast = Math.max(fast, b.v);
  }
  const no = over > 1 || short[0] > 0.06 * L || under[0] > 0.05 * L; if (no) bad++;
  console.log(`${no ? "NO " : "ok "} ${name} ${how}: sharpest push on a joint ${(100 * over).toFixed(0)} % of what is allowed at its speed (${(100 * worst[0]).toFixed(1)} % of a leg in a step, ${worst[1]}); standing foot off by ${(100 * short[0]).toFixed(1)} cm (${short[1]}); under the ground ${(100 * under[0]).toFixed(1)} cm (${under[1]}); up to ${fast.toFixed(1)} m/s`);
}
console.log(`${steps} steps, ${((performance.now() - clock) / steps).toFixed(3)} ms each with its bones twice`); process.exit(bad ? 1 : 0);
