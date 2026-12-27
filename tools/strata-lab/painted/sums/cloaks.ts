// @ts-nocheck (runs in Node, whose types this project does not have)
// The cloaks reckoned ahead by a worker (cloth.ts, `ahead`), an answer coming one picture later, against those reckoned at once: `npx tsx sums/cloaks.ts`. How far apart the two lie in the picture (cm, in the body's own frame), how far a point goes from
// picture to picture against its body in both (what comes late would hang still and then jump), how often a picture has no answer yet, and what is left of the work for the page itself. The pace changes, they are put elsewhere once, and once a check steps by hand.
import { Cloth, sewn } from "../motion/cloth";
import { cutOf } from "../motion/skin";
import { PARTY, Party } from "../party";
const way = (s) => [s, 6 * Math.sin(s / 40)], asked = { tread: (x, z) => 0.6 * Math.sin(x / 9) + 0.3 * Math.sin(z / 5), narrow: () => 1, rope: () => 0, stones: () => undefined };
let bad = 0;
// (how they lie is never the same twice: a flutter goes its own way after the least difference. So much apart are two that are both reckoned at once, at 60 and at 30 pictures a second)
const calm = (dt) => { const p = new Party(way), l = []; for (const o of PARTY) p.dress(o.kind, cutOf(o.kind)); for (let k = 0; k < 30 / dt; k++) { p.step(10 + k * dt, dt, 1.4 * k * dt, 1.4, 1e6, asked); if (Math.abs((k * dt * 30) % 1) < 0.01) l.push(p.all.map((o) => Array.from(o.moment(10 + k * dt).cloth))); } return l; };
{ const a = calm(1 / 60), b = calm(1 / 30), d = []; for (let k = 60; k < b.length; k++) b[k].forEach((o, i) => { let s = 0; for (let q = 0; q < o.length; q += 3) s += Math.hypot(o[q] - a[k][i][q], o[q + 1] - a[k][i][q + 1], o[q + 2] - a[k][i][q + 2]); d.push((300 * s) / o.length); }); d.sort((x, y) => x - y); console.log(`both at once, at 60 and at 30 a second: apart ${d[d.length >> 1].toFixed(1)} cm in the middle, ${d[Math.floor(d.length * 0.99)].toFixed(1)} in 99 of 100`); }
let top = 0;
for (const fps of [60, 30, 18, 14, 8]) {
  const dt = Math.min(0.1, 1 / fps), run = (apart) => {
    const p = new Party(way), post = []; for (const o of PARTY) p.dress(o.kind, cutOf(o.kind)); let us = 0, ms = 0, late = 0; const lies = [], most = [];
    for (let k = 0; k < 40 / dt; k++) {
      const t = 10 + k * dt, pace = [1.4, 4.2, 0, 2][Math.floor(t / 10) % 4]; if (Math.abs(t - 32) < dt / 2) us += 500; us += pace * dt;
      for (const e of post.splice(0)) p.sewn(sewn(e)); /* (the last picture's errands are done) */
      const a = performance.now(); if (apart && !(k > 25 / dt && k < 26 / dt)) p.sew = (e) => post.push(structuredClone(e)); p.step(t, dt, us, pace, 1e6, asked); p.sew = undefined; const m = p.all.map((o) => o.moment(t)); ms += performance.now() - a;
      if (apart) late += p.all.filter((o) => o.cloth.known < t - 1e-4).length; lies.push(m.map((q) => Array.from(q.cloth)));
    }
    return { lies, ms: ms / 40, late };
  };
  const A = run(false), B = run(true), goes = (l) => { const d = []; for (let k = 1; k < l.length; k++) l[k].forEach((c, i) => { let m = 0; for (let q = 0; q < c.length; q += 3) m = Math.max(m, Math.hypot(c[q] - l[k - 1][i][q], c[q + 1] - l[k - 1][i][q + 1], c[q + 2] - l[k - 1][i][q + 2])); d.push(m); }); return d.sort((x, y) => x - y); }, at = (d, q) => (100 * d[Math.floor((d.length - 1) * q)]).toFixed(1);
  const off = []; A.lies.forEach((c, k) => c.forEach((o, i) => { let s = 0; for (let q = 0; q < o.length; q += 3) s += Math.hypot(o[q] - B.lies[k][i][q], o[q + 1] - B.lies[k][i][q + 1], o[q + 2] - B.lies[k][i][q + 2]); off.push((3 * s) / o.length); })); off.sort((x, y) => x - y); const a = goes(A.lies), b = goes(B.lies);
  console.log(`${fps} a second: apart ${at(off, 0.5)} cm in the middle, ${at(off, 0.99)} in 99 of 100; from picture to picture ${at(a, 0.5)}, ${at(a, 0.99)}, at most ${at(a, 1)} at once, ${at(b, 0.5)}, ${at(b, 0.99)}, at most ${at(b, 1)} ahead; ${B.late} of ${3 * B.lies.length} without an answer; the page's work ${A.ms.toFixed(0)} and ${B.ms.toFixed(0)} ms a second`);
  // (the greatest of a whole run is a matter of chance, 59 to 71 cm for the very same: held against the greatest of all of them so far)
  top = Math.max(top, a[a.length - 1]); if (b[b.length - 1] > 1.35 * top || b[Math.floor(b.length * 0.99)] > 1.25 * a[Math.floor(a.length * 0.99)]) bad++;
}
if (bad) console.log("  jumps"), process.exit(1);
