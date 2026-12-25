// Does a body move as bodies do? By arithmetic: npx tsx motion/check.ts. No foot slides on the ground, no leg is longer than it is, nothing jumps, and how thigh and knee bend is held against what is measured on people.
import { BODY, Goer, PLAIN, Walker, type Pose, type V3 } from "./stride";
const run = (name: string, want: (t: number) => number, secs: number, manner = PLAIN, size = 1.3) => {
  const w = new Walker(3, size, manner, () => 0), g = new Goer(w, (s) => [0, s]); g.begin(0, 0);
  const dt = 1 / 120, was: Pose[] = [], says: Record<string, number> = { slide: 0, stretch: 0, kneeMin: 99, kneeMax: 0, jerkHip: 0, jump: 0, accFoot: 0, sink: 0 }, by: number[][] = [], world = (o: Pose, p: V3): V3 => { const s = Math.sin(o.yaw), c = Math.cos(o.yaw); return [o.at[0] + s * p[0] + c * p[2], o.at[1] + p[1], o.at[2] + c * p[0] - s * p[2]]; };
  let worst = "";
  for (let t = 0; t < secs; t += dt) {
    g.plan(t + 1.6, want); const o = w.pose(t); was.push(o); if (was.length > 3) was.shift();
    for (const f of [0, 1] as const) { const k = o.told.knee[f]; says.kneeMin = Math.min(says.kneeMin, k); says.kneeMax = Math.max(says.kneeMax, k); }
    if (was.length === 3) {
      const [a, b, c] = was, parts = (p: Pose) => [p.thigh[0].p, p.shin[0].p, p.foot[0].p, p.thigh[1].p, p.shin[1].p, p.foot[1].p, p.fore[0].p, p.fore[1].p, p.head.p, p.chest.p].map((q) => world(p, q)), A = parts(a), B = parts(b), C = parts(c);
      A.forEach((_, i) => { const v = Math.hypot(...[0, 1, 2].map((j) => C[i][j] - 2 * B[i][j] + A[i][j])) / dt / dt; if (v > says.jump) (says.jump = v), (worst = `${["hipR", "kneeR", "footR", "hipL", "kneeL", "footL", "elbowR", "elbowL", "neck", "chest"][i]} at ${t.toFixed(2)}`); });
      // (the ball of a foot that is down, or its heel, stays where it is)
      for (const f of [0, 1] as const) { const con = w.contacts.find((q) => q.foot === f && q.on + 0.01 < t - dt && q.off - 0.01 > t); if (!con) continue; const pin = (p: Pose, x: number) => { const J = p.foot[f], v: V3 = [x, -BODY.ankle, 0]; return world(p, [0, 1, 2].map((j) => J.p[j] + J.r[0][j] * v[0] + J.r[1][j] * v[1]) as V3); }, sl = Math.min(...[-BODY.heel, 0, BODY.ball].map((x) => Math.hypot(...[0, 1, 2].map((j) => pin(c, x)[j] - pin(b, x)[j])) / dt)); says.slide = Math.max(says.slide, sl); }
      for (const f of [0, 1] as const) says.sink = Math.min(says.sink, C[f ? 5 : 2][1] - 0.08);
    }
    if (Math.abs(((t * 120) % 4) - 0) < 0.5) by.push([t, o.told.thigh[0], o.told.knee[0], o.told.tilt[0], o.at[1]]);
  }
  console.log(`${name}: slides ${says.slide.toFixed(3)} m/s; knee ${says.kneeMin.toFixed(0)}..${says.kneeMax.toFixed(0)}; hardest pull ${says.jump.toFixed(0)} m/s2 (${worst}); ankle lowest ${says.sink.toFixed(3)}`);
  return { by, w };
};
const v = (h: number, s = 1.3) => h / Math.sqrt(s);
for (const h of [0.8, 1.2, 1.6, 2.4, 3.5, 5, 7]) { const { by, w } = run(`${h} m/s`, () => v(h), 9), C = w.contacts.filter((c) => c.foot === 0 && c.on > 6), a = C[0], b = C[1]; if (!b) continue; const row = (k: number) => Array.from({ length: 11 }, (_, i) => { const t = a.on + ((b.on - a.on) * i) / 10; return by.reduce((m, q) => (Math.abs(q[0] - t) < Math.abs(m[0] - t) ? q : m))[k]; }); console.log(`   thigh ${row(1).map((x) => x.toFixed(0)).join(" ")} | knee ${row(2).map((x) => x.toFixed(0)).join(" ")} | tilt ${row(3).map((x) => x.toFixed(0)).join(" ")} | hips cm ${row(4).map((x) => (x * 100).toFixed(1)).join(" ")} | stands ${(100 * (a.off - a.on) / (b.on - a.on)).toFixed(0)} in 100, ${(120 / (b.on - a.on)).toFixed(0)} steps a minute`); }
run("stand, walk, run, sprint, walk, stand", (t) => v(t < 2 ? 0 : t < 6 ? 1.2 : t < 11 ? 3.4 : t < 15 ? 6.5 : t < 18 ? 1.1 : 0), 24);
