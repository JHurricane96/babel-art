// @ts-nocheck (runs in Node, whose types this project does not have)
// Does a cloak come through the hood that lies on it? `npx tsx motion/collar.ts [without]`: the three walk and run in gusts for a while; how much of the cloth's threads down from the collar lies outside the hood's collar where that covers them, behind (on the shoulders the cloak lies over it, as it is drawn).
// (The owner, 2026-12-26, of the film along the fjord: "I can see the cape clipping through at the neck when fluttering".) `without`: as it was before, to see that it can fail.
import { PARTY, Party } from "../party";
import { MEN } from "../../concept/models/travellers";
import { girth } from "../../concept/models/cloaks";
import { Cloth, breeze } from "./cloth";
import { cutOf, hemOf } from "./skin";
import { BODY } from "./stride";
const without = process.argv.includes("without"), D = 1 / 30; let bad = 0;
for (const [pace, wind] of [[1.35, 1.6], [3.6, 1]]) {
  const p = new Party((s) => [0, s]), asked = { narrow: () => 1, rope: () => 0, stones: () => undefined, tread: () => 0 }, names = PARTY.map((o) => o.kind), cuts = names.map((n) => { const c = cutOf(n, MEN[n].broad); if (without) c.lid = undefined; return c; }); p.wind = wind; p.all.forEach((o, i) => (o.cloth = new Cloth(cuts[i], o.size, i + 1)));
  const /* (how far off the coat the hood is: a collar; one that hangs on the back is as thick as a hand is broad) */ lies = names.map((n) => (MEN[n].has.hood.up ? 0.04 : 0.1)), seen = names.map(() => ({ out: 0, all: 0, most: 0, when: 0 }));
  for (let t = 0; t < 30; t += D) {
    p.step(t, D, 20 + pace * t, pace, 1e9, asked); if (t < 2) continue;
    p.all.forEach((o, i) => {
      const q = o.w.pose(t), L = o.cloth.at(t, q), c = cuts[i], J = q.chest, r = seen[i], N = c.cols; let here = 0;
      for (let k = 0; k + N < c.cols * c.rows; k++) if (!(c.held.includes(k) && c.held.includes(k + N))) for (let e = 0; e < 1; e += 0.25) {
        const v = [0, 1, 2].map((x) => L[k * 3 + x] + (L[(k + N) * 3 + x] - L[k * 3 + x]) * e - J.p[x]), [lx, ly, lz] = [0, 1, 2].map((x) => v[0] * J.r[x][0] + v[1] * J.r[x][1] + v[2] * J.r[x][2]), h = ly + BODY.chest; if (h < 0.25 || h > 0.53) continue;
        const [m, d, w] = girth(h), b = MEN[names[i]].broad, a = Math.atan2(lz / (w * b), (lx - m) / d); if (Math.abs(a) < (lies[i] > 0.05 ? 2.6 : 2.2) || h < hemOf(names[i], a) + 0.004) continue; const off = Math.hypot(lx - m, lz) - 1 / Math.hypot(Math.cos(Math.atan2(lz, lx - m)) / d, Math.sin(Math.atan2(lz, lx - m)) / (w * b)); r.all++; if (off > lies[i] && off < lies[i] + 0.05) r.out++, here++;
      }
      if (here > r.most) (r.most = here), (r.when = t);
    });
  }
  seen.forEach((r, i) => { const s = (100 * r.out) / Math.max(1, r.all), no = s > 2 && r.most > 2; if (no) bad++; console.log(`${no ? "BAD " : "ok  "} ${names[i]} at ${pace} m/s: ${s.toFixed(2)} % of the cloth under the hood lies outside it (${r.most} places at once at most, ${r.when.toFixed(2)} s)`); });
}
process.exit(bad ? 1 : 0);
