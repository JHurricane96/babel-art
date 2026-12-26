// Does anybody ever hop? The three walk or run, stop side by side to look at something, stand, turn back and go on; seen 240 times a second: does any part of anybody go much further in one moment than just before and just after? `npx tsx motion/hops.ts`, some 20 s.
// (2026-12-26: one hopped by two centimetres while standing, seen in a film; the pulls that check.ts measures are larger than that in every step, and did not show it.)
import { Party } from "../party";
import { PEOPLE } from "./check";
const D = 1 / 240, NAMES = ["head", "hips", "elbowR", "elbowL", "kneeR", "kneeL", "footR", "footL"]; let worst = 0;
for (const [pace, side] of [[1.3, -1], [1.3, 1], [3.9, -1], [8, -1]] as const) {
  const p = new Party((s) => [0, s], PEOPLE), asked = { narrow: () => 1, rope: () => 0, stones: () => undefined, tread: () => 0 }, H: { t: number; P: number[][]; in: string }[][] = [[], [], []]; let us = 40, n = 0; const said: string[] = [];
  for (let t = 0; t < 68; ) {
    t += D; const u = t % 22, go = u > 8 && u < 16 ? 0 : pace; us += go * D; p.look = go ? undefined : { x: side < 0 ? -260 : 100, z: p.all[0].g.s * p.all[0].size + (side < 0 ? 150 : 400) }; p.step(t, D, us, go, 1e9, asked);
    p.all.forEach((o, i) => {
      const q = o.w.pose(t), c = Math.cos(q.yaw), s = Math.sin(q.yaw), h = H[i]; h.push({ t, P: [q.head, q.pelvis, q.fore[0], q.fore[1], q.shin[0], q.shin[1], q.foot[0], q.foot[1]].map(({ p: e }) => [s * e[0] + c * e[2] + q.at[0], e[1] + q.at[1], c * e[0] - s * e[2] + q.at[2]]), in: o.w.pieces.find((e) => e.t1 >= t)?.c.name ?? "" }); if (h.length > 5) h.shift(); if (h.length < 5) return;
      NAMES.forEach((name, k) => { const d = (j: number) => h[j].P[k].map((x, e) => x - h[j - 1].P[k][e]), a = d(1), b = d(2), e = d(3), hop = Math.hypot(...b.map((x, m) => x - (a[m] + e[m]) / 2)), calm = Math.hypot(...a.map((x, m) => x - e[m])); if (hop > 0.004 && hop > 2.5 * calm) n++, (worst = Math.max(worst, hop)), said.length < 6 && said.push(`the ${["first", "second", "third"][i]}'s ${name} by ${(100 * hop).toFixed(1)} cm at ${h[2].t.toFixed(2)} s (${h[2].in})`); });
    });
  }
  console.log(`${n > 2 ? "BAD " : "ok  "} at ${pace} m/s, with stops: ${n} hops${said.length ? `: ${said.join(", ")}` : ""}`);
}
